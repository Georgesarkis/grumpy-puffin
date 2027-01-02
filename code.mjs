// What a cranky reviewer notices: habits and structure in the added lines, and comments nobody answered.
const LINE = [
  ['leftover debug prints', /\bconsole\.(log|debug)\(|\bdebugger\b|\bConsole\.WriteLine\(|\bSystem\.out\.print|^\s*print\(/],
  ['TODO notes', /\b(TODO|FIXME|HACK|XXX)\b/],
  ['uses of "any"', /(:|\bas)\s*any\b/],
  ['swallowed errors', /catch\s*(\([^)]*\))?\s*\{\s*\}|except[^:]*:\s*pass\b/],
  ['silenced warnings', /eslint-disable|@ts-ignore|@ts-nocheck|# noqa|#pragma warning disable/],
  ['lines nested six levels deep', /^(\t{6,}|\s{24,})[^\s*/]/]
];
const CODE = /\.(m?[jt]sx?|cs|py|java|kt|go|rs|rb|php|swift|vue|svelte|razor|cpp|c|h)$/i;
const TEST = /(^|[/._-])(tests?|specs?|__tests__)([/._-]|$)|Tests?\.\w+$/i;
const VIEW = /\.(jsx|tsx|vue|svelte|razor|xaml)$/i;
const SQL = /\b(SELECT\s.+\sFROM|INSERT\s+INTO|DELETE\s+FROM|UPDATE\s+\w+\s+SET)\b/;
const JUNK = /(^|\/)(utils?|helpers?|misc|common|stuff|manager|temp|new)\d*\.\w+$/i;

export function smells(files) {
  const code = files.filter(f => CODE.test(f.filename)), out = [], count = {}, where = {};
  for (const f of code) for (const raw of String(f.patch ?? '').split('\n')) {
    if (raw[0] !== '+') continue;
    const l = raw.slice(1);
    for (const [name, re] of LINE) if (re.test(l)) { count[name] = (count[name] ?? 0) + 1; where[name] ??= f.filename; }
    if (VIEW.test(f.filename) && SQL.test(l) && !out.some(s => s.kind === 'sql')) out.push({ kind: 'sql', what: 'SQL inside a screen', n: 1, file: f.filename });
  }
  const big = [...code].sort((a, b) => b.additions - a.additions)[0];
  if (big?.additions > 400) out.push({ kind: 'big', what: `${big.additions} new lines in one file`, n: big.additions, file: big.filename });
  const added = code.filter(f => !TEST.test(f.filename)).reduce((n, f) => n + f.additions, 0);
  if (added > 100 && !files.some(f => TEST.test(f.filename))) out.push({ kind: 'tests', what: `${added} new lines and no tests`, n: added });
  const dirs = new Set(code.map(f => f.filename.split('/').slice(0, 2).join('/')).filter(d => d.includes('/')));
  if (dirs.size >= 6) out.push({ kind: 'spread', what: `one change across ${dirs.size} folders`, n: dirs.size });
  const junk = code.find(f => f.status === 'added' && JUNK.test(f.filename));
  if (junk) out.push({ kind: 'junk', what: 'a new junk drawer file', n: 1, file: junk.filename });
  for (const name in count) out.push({ kind: name, what: `${count[name]} ${name}`, n: count[name], file: where[name] });
  return out.slice(0, 6);
}

// Some robots use a normal account, so their names have to give them away.
const ROBOT = /(\[bot\]|[-_]bot)$|^(codecov-commenter|claassistant|googlebot|coveralls)$/i;
export const human = u => !!u && u.type !== 'Bot' && !ROBOT.test(u.login);

// Who said yes, who wants changes, and who was asked but hasn't looked yet. Each reviewer's latest verdict counts,
// and asking someone again cancels their old one. A plain comment is not a verdict.
export function verdicts(author, reviews, asked = [], teams = []) {
  const last = new Map();
  for (const r of [...reviews].sort((a, b) => Date.parse(a.submitted_at) - Date.parse(b.submitted_at)))
    if (human(r.user) && r.user.login !== author && ['APPROVED', 'CHANGES_REQUESTED', 'DISMISSED'].includes(r.state)) last.set(r.user.login, r.state);
  const pending = asked.filter(human).map(u => u.login);
  pending.forEach(n => last.delete(n));
  const said = state => [...last].filter(([, s]) => s === state).map(([n]) => n);
  return { approvedBy: said('APPROVED'), changesBy: said('CHANGES_REQUESTED'), asked: [...pending, ...teams.map(t => t.name)] };
}

// Comments by other people that came after the author's last word. Robots don't count, and "looks good" on an approval needs no answer.
export function unanswered(author, comments) {
  const real = comments.filter(c => human(c.user) && c.state !== 'APPROVED' && String(c.body ?? '').trim());
  const at = c => Date.parse(c.submitted_at ?? c.created_at) || 0;
  const lastWord = Math.max(0, ...real.filter(c => c.user.login === author).map(at));
  return real.filter(c => c.user.login !== author && at(c) > lastWord).sort((a, b) => at(a) - at(b)).map(c => ({
    by: c.user.login, days: Math.max(0, Math.floor((Date.now() - at(c)) / 864e5)), file: c.path ?? null,
    text: String(c.body).replace(/```[\s\S]*?```/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 160)
  })).filter(c => c.text).slice(0, 5);
}

const base = f => f.split('/').pop();
export function codeJab(list, seed = 0) {
  if (!list.length) return null;
  const s = list[seed % list.length], f = s.file ? base(s.file) : '';
  const say = {
    sql: `There's SQL inside ${f}. A screen. That talks to the database. My nest has better layers, and it's mud.`,
    big: `${s.n} new lines in ${f}. That's not a file, that's a landfill with an import section.`,
    tests: `${s.n} new lines, zero tests. Confident. So was the last fish I ate.`,
    spread: `One change, ${s.n} folders. That's not architecture, that's an oil spill.`,
    junk: `You made ${f}. Every codebase has a drawer of dead batteries. You added a second one.`,
    'leftover debug prints': `${s.n} debug print${s.n > 1 ? 's' : ''} left in, starting with ${f}. Very brave, debugging in public.`,
    'TODO notes': `${s.n} TODO${s.n > 1 ? 's' : ''} in ${f}. We both know you're never coming back.`,
    'uses of "any"': `"any" in ${f}. Why pay for types if you're going to shrug at them?`,
    'swallowed errors': `${f} catches an error and says nothing. I swallow fish. You swallow evidence.`,
    'silenced warnings': `You silenced a warning in ${f}. It was trying to help you. Nobody else will.`,
    'lines nested six levels deep': `${f} is nested six levels deep. I dig burrows for a living and I'd call that excessive.`
  };
  return say[s.kind];
}

export function reviewJab(list) {
  if (!list.length) return null;
  const c = list[0], more = list.length - 1;
  const wait = c.days ? `${c.days} day${c.days > 1 ? 's' : ''} ago` : 'today';
  return more ? `${c.by} and ${more} more comment${more > 1 ? 's' : ''} are still waiting. They read your code. Voluntarily. The least you can do is answer.`
    : c.days > 2 ? `${c.by} told you ${wait}. You answered with silence. I'm on ${c.by}'s side.`
    : `${c.by} wrote this ${wait}. They're right, and you know it.`;
}
