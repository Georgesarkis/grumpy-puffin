// Reads GitHub through the Sprites connector. The Sprite never holds a GitHub key.
// Only GET requests are made. Private repositories are always dropped, because the page is public.
import { human, smells, unanswered, verdicts } from './code.mjs';
// Newer Sprites (Sprites 2) use the first address, older ones the second. Each works only on its own kind.
const GATEWAYS = process.env.GATEWAY ? [process.env.GATEWAY] : ['http://sprite.internal/v1/gateway', 'https://api.sprites.dev/v1/gateway'];
const MAX_PRS = 12;

// The connector refuses too many calls at once, so at most four run together, and a refused call (502) gets two more tries.
let busy = 0; const queue = [];
async function get(url) {
  if (busy >= 4) await new Promise(ok => queue.push(ok)); else busy++;
  try {
    for (let left = 2; ; left--) {
      const r = await fetch(url, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(20000) });
      if (r.ok) return await r.json();
      const why = (await r.text()).slice(0, 200);
      if (r.status !== 502 || !left) throw new Error(`${r.status} from ${new URL(url).pathname}: ${why}`);
      await new Promise(ok => setTimeout(ok, 600));
    }
  } finally { if (queue.length) queue.shift()(); else busy--; }
}

// The list endpoint tells us which connectors this Sprite may use.
export function findGithub(list) {
  const seen = [];
  (function walk(x) {
    if (Array.isArray(x)) return x.forEach(walk);
    if (x && typeof x === 'object') { if (x.gateway_base_url) seen.push(x); Object.values(x).forEach(walk); }
  })(list);
  const hit = seen.find(c => String(c.gateway_base_url).includes('/github/'));
  return hit ? String(hit.gateway_base_url).replace(/\/$/, '') : null;
}

// The first gateway that answers is this Sprite's own.
async function listConnectors(gateways) {
  const failed = [];
  for (const g of gateways) {
    try { return await get(`${g}/list`); } catch (e) { failed.push(`${g}: ${e.message}`); }
  }
  throw new Error(`No connector gateway answered. ${failed.join('; ')}`);
}

export async function connect(gateways = GATEWAYS) {
  const base = process.env.GITHUB_BASE || findGithub(await listConnectors(gateways));
  if (!base) throw new Error('No GitHub connector found. Add one in the Fly dashboard: Sprites, Connectors.');
  return base;
}

const repoOk = r => /^[\w.-]+\/[\w.-]+$/.test(r);
const days = iso => Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 864e5));

export async function readPulls(base, repos = (process.env.REPOS || '').split(',').map(s => s.trim()).filter(Boolean)) {
  const bad = repos.filter(r => !repoOk(r));
  if (bad.length) throw new Error(`REPOS must look like owner/name: ${bad.join(', ')}`);
  const meta = repos.length
    ? await Promise.all(repos.map(r => get(`${base}/repos/${r}`)))
    : await get(`${base}/user/repos?visibility=public&sort=pushed&per_page=30`);
  const open = meta.filter(r => r.private === false).map(r => r.full_name);
  const lists = await Promise.all(open.map(r => get(`${base}/repos/${r}/pulls?state=open&sort=created&direction=asc&per_page=20`)));
  const oldest = lists.flatMap((l, i) => l.map(p => ({ repo: open[i], n: p.number })))
    .map((p, i) => ({ ...p, at: lists.flat()[i].created_at }))
    .sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  const prs = await Promise.all(oldest.slice(0, MAX_PRS).map(async p => {
    const at = `${base}/repos/${p.repo}/pulls/${p.n}`;
    const [d, reviews, inline, talk, files] = await Promise.all([
      get(at), get(`${at}/reviews?per_page=100`), get(`${at}/comments?per_page=100&sort=created&direction=desc`),
      get(`${base}/repos/${p.repo}/issues/${p.n}/comments?per_page=100`), get(`${at}/files?per_page=60`)
    ]);
    const author = d.user?.login;
    return {
      id: `${p.repo}#${p.n}`, repo: p.repo, number: p.n, url: d.html_url, title: String(d.title).slice(0, 140),
      age: days(d.created_at), idle: days(d.updated_at), draft: !!d.draft, added: d.additions, removed: d.deletions,
      files: d.changed_files, commits: d.commits, reviews: reviews.filter(r => human(r.user) && r.user.login !== author).length, conflict: d.mergeable_state === 'dirty',
      emptyBody: !String(d.body || '').trim(), smells: smells(files), waiting: unanswered(author, [...reviews, ...inline, ...talk]),
      ...verdicts(author, reviews, d.requested_reviewers, d.requested_teams)
    };
  }));
  return { prs, total: oldest.length };
}

// Long changes are shortened between lines and say so, otherwise the model thinks the author left the file half finished.
export function shorten(patch, max = 6000) {
  const t = String(patch ?? '');
  if (t.length <= max) return t;
  return `${t.slice(0, Math.max(t.lastIndexOf('\n', max), 0) || max)}\n[SHORTENED BY THE PUFFIN. The real file continues and is complete.]`;
}

// The puffin asks for this when a pull request looks suspicious.
export async function inspect(base, pr) {
  const [files, commits] = await Promise.all([
    get(`${base}/repos/${pr.repo}/pulls/${pr.number}/files?per_page=20`),
    get(`${base}/repos/${pr.repo}/pulls/${pr.number}/commits?per_page=15`)
  ]);
  return {
    files: files.map(f => `${f.filename} +${f.additions} -${f.deletions}`.slice(0, 120)),
    code: files.slice(0, 8).map(f => `--- ${f.filename}\n${shorten(f.patch)}`),
    commits: commits.map(c => String(c.commit.message).split('\n')[0].slice(0, 100))
  };
}
