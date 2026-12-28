// Serves the page. The first visit of a new morning wakes the Sprite, and the puffin gets to work.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { load, morning, VOICE } from './agent.mjs';
import { clips } from './voice.mjs';

const PORT = Number(process.env.PORT || 8080), EVERY = Number(process.env.EVERY_HOURS || 20) * 36e5;
const FILES = { '/': ['index.html', 'text/html; charset=utf-8'], '/page.js': ['page.js', 'text/javascript; charset=utf-8'], '/page.css': ['page.css', 'text/css; charset=utf-8'],
  ...Object.fromEntries(['calm', 'panic', 'hurt', 'eagle'].map(n => [`/art/${n}.svg`, [`art/${n}.svg`, 'image/svg+xml']])) };
let running = null, lastTry = 0, error = null;

function wake(state) {
  if (process.env.DEMO || running) return;
  const stale = !state || Date.now() - Date.parse(state.at) > EVERY;
  if (!stale || Date.now() - lastTry < 6e5) return;   // after a failure, wait 10 minutes
  lastTry = Date.now();
  running = morning().then(() => { error = null; }, e => { error = 'The puffin could not reach GitHub.'; console.error(e.message); }).finally(() => { running = null; });
}

export const server = http.createServer(async (req, res) => {
  const path = new URL(req.url, 'http://x').pathname;
  const head = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'Cache-Control': 'no-cache',
    'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self'; connect-src 'self'; media-src 'self'; base-uri 'none'; form-action 'none'" };
  try {
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405, head); return res.end(); }
    if (path === '/api/state') {
      const s = process.env.DEMO ? JSON.parse(await readFile(new URL('./demo.json', import.meta.url))) : await load();
      wake(s);
      const { memory, ...open } = s ?? {};
      res.writeHead(200, { ...head, 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ state: s ? open : null, working: !!running, error, demo: !!process.env.DEMO, voice: s ? await clips(s, VOICE) : {} }));
    }
    const clip = path.match(/^\/voice\/([0-9a-f]{16}\.wav)$/);
    if (clip) {
      const sound = await readFile(`${VOICE}/${clip[1]}`).catch(() => null);
      res.writeHead(sound ? 200 : 404, { ...head, 'Content-Type': 'audio/wav' }); return res.end(sound ?? undefined);
    }
    const f = FILES[path];
    if (!f) { res.writeHead(404, head); return res.end('Nothing here. The puffin is not surprised.'); }
    const body = await readFile(new URL(`./public/${f[0]}`, import.meta.url));
    res.writeHead(200, { ...head, 'Content-Type': f[1] }); res.end(body);
  } catch (e) { console.error(e); if (!res.headersSent) res.writeHead(500, head); res.end(); }
});
server.listen(PORT, () => console.log(`Grumpy Puffin on port ${server.address().port}`));
