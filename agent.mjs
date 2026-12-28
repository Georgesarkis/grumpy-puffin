// One morning: look at GitHub, remember yesterday, think, write the page.
import { readFile, writeFile, mkdir, rename } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { connect, readPulls, inspect } from './github.mjs';
import { think, shame } from './brain.mjs';
import { record } from './voice.mjs';

const DIR = process.env.DATA_DIR || new URL('./data', import.meta.url).pathname;
const FILE = `${DIR}/state.json`;
export const VOICE = `${DIR}/voice`;

export const load = async () => { try { return JSON.parse(await readFile(FILE, 'utf8')); } catch { return null; } };
const today = () => new Date().toISOString().slice(0, 10);

export function remember(prs, old, day = today()) {
  const mem = {};
  for (const p of prs) {
    const m = old?.memory?.[p.id];
    mem[p.id] = m ? { ...m, mornings: m.lastDay === day ? m.mornings : m.mornings + 1, lastDay: day } : { firstDay: day, lastDay: day, mornings: 1, said: [] };
  }
  return mem;
}

export function mood(prs, mem, victim) {
  if (!prs.length) return 'calm';
  const top = Math.max(...prs.map(shame));
  if (top < 25) return 'calm';
  if (top < 60) return 'panic';
  return mem[victim]?.mornings > 1 ? 'hurt' : 'eagle';   // first bad morning: the eagle comes. Ignore it: hospital.
}

export async function morning({ base, day } = {}) {
  const old = await load();
  base ??= await connect();
  const { prs, total } = await readPulls(base);
  const mem = remember(prs, old, day);
  // Only call a pull request finished if we saw every open one.
  const gone = prs.length === total ? (old?.prs ?? []).filter(p => !prs.some(q => q.id === p.id)).map(p => p.id) : [];
  const t = await think({ prs, mem, gone, look: p => inspect(base, p) });
  for (const p of prs) mem[p.id].said = [...mem[p.id].said, t.roasts[p.id].roast].slice(-5);
  const state = {
    at: new Date().toISOString(), by: t.by, inspected: t.inspected ?? [], speech: t.speech, victim: t.victim, mood: mood(prs, mem, t.victim), total, gone,
    prs: prs.map(p => ({ ...p, shame: shame(p), mornings: mem[p.id].mornings, ...t.roasts[p.id] })).sort((a, b) => b.shame - a.shame),
    memory: mem
  };
  await mkdir(DIR, { recursive: true });
  await writeFile(`${FILE}.tmp`, JSON.stringify(state, null, 1)); await rename(`${FILE}.tmp`, FILE);
  await record(state, VOICE);
  return state;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  morning().then(s => console.log(`${s.mood}: ${s.speech} (${s.total} open, brain: ${s.by})`), e => { console.error(e.message); process.exit(1); });
}
