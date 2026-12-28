// Turns today's lines into sound files. Without VOICE_DIR, or if it fails, the page uses the browser's own voice.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readdir, rm } from 'node:fs/promises';

export const clipName = text => createHash('sha256').update(text).digest('hex').slice(0, 16) + '.wav';
// What he reads out, in the order of the page. Only the first three pull requests, or he never shuts up.
export const lines = s => [s.speech, ...s.prs.slice(0, 3).flatMap(p => [p.review, p.roast, p.code, p.order])].filter(Boolean);

export async function record(state, dir, voiceDir = process.env.VOICE_DIR, cmd = `${voiceDir}/venv/bin/python`) {
  if (!voiceDir) return false;
  await mkdir(dir, { recursive: true });
  const have = await readdir(dir), want = [...new Set(lines(state))].map(text => ({ text, file: clipName(text) }));
  const clips = want.filter(c => !have.includes(c.file));
  try {
    if (clips.length) await new Promise((ok, fail) => {
      const c = spawn(cmd, [new URL('./voice.py', import.meta.url).pathname, dir], { env: { ...process.env, VOICE_DIR: voiceDir }, stdio: ['pipe', 'ignore', 'pipe'] });
      let err = ''; c.stderr.on('data', d => err += d);
      const t = setTimeout(() => { c.kill(); fail(new Error('voice took too long')); }, 180000);
      c.on('error', e => { clearTimeout(t); fail(e); });
      c.on('close', code => { clearTimeout(t); code ? fail(new Error(err.slice(-300))) : ok(); });
      c.stdin.on('error', () => {}); c.stdin.end(JSON.stringify({ clips }));
    });
    await Promise.all(have.filter(f => !want.some(w => w.file === f)).map(f => rm(`${dir}/${f}`)));
    return true;
  } catch (e) { console.error('Voice failed, the browser will speak:', e.message); return false; }
}

// Which of today's lines have a sound file: { text: url }
export async function clips(state, dir) {
  const have = await readdir(dir).catch(() => []);
  return Object.fromEntries(lines(state).filter(t => have.includes(clipName(t))).map(t => [t, `/voice/${clipName(t)}`]));
}
