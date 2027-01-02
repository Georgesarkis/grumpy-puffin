'use strict';
const $ = id => document.getElementById(id);
const C = { r: '#b3122b', g: '#0c6b3c', w: '#fff3da', y: '#f2b41b', p: '#ff5fa8', k: '#1b1210', b: '#38b6c9' };
// 5x7 letters, one number per column, top pixel first.
const F = {A:'7e1111117e',B:'7f49494936',C:'3e41414122',D:'7f4141221c',E:'7f49494941',F:'7f09090901',G:'3e4149497a',H:'7f0808087f',I:'00417f4100',K:'7f08142241',L:'7f40404040',M:'7f020c027f',N:'7f0408107f',O:'3e4141413e',P:'7f09090906',Q:'3e4151215e',R:'7f09192946',S:'4649494931',T:'01017f0101',U:'3f4040403f',W:'3f4038403f',Y:'0708700807',0:'3e5149453e',1:'00427f4000',2:'4261514946',3:'2141454b31',4:'1814127f10',5:'2745454539',6:'3c4a494930',7:'0171090503',8:'3649494936',9:'064949291e',' ':'0000000000'};
// Knitting patterns: each letter is a stitch, a dot is the background.
const FISH = ['...www....w.','.wwwwww..ww.','wwkwwwwwwww.','.wwwwww..ww.','...www....w.'];
const TREE = ['....y....','....g....','...ggg...','..ggpgg..','...ggg...','..ggggg..','.gygggpg.','....k....'];
const ZIG = ['y...','.y.y','..y.'], DOTS = ['w.', '.w'], HEART = ['.pp.pp..','ppppppp.','.ppppp..','..ppp...','...p....'];

let words = ['GRUMPY', 'PUFFIN'], heroPad = 0;

function lines(text, cols) {
  const out = ['']; 
  for (const w of text.split(' ')) { const t = (out.at(-1) + ' ' + w).trim(); if (t.length * 6 <= cols - 4) out[out.length - 1] = t; else out.push(w); }
  return out.filter(Boolean);
}

function knit() {
  const W = document.documentElement.clientWidth, S = W < 760 ? 7 : 10, cols = Math.ceil(W / S), cv = $('knit'), top = 6;
  const text = lines(words.join(' '), cols), textRows = text.length * 9;
  heroPad = (top + textRows + 3) * S;
  document.querySelector('header').style.height = heroPad + 'px';
  const H = Math.max(document.body.scrollHeight, innerHeight), rows = Math.ceil(H / (S * .9)) + 1, dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
  const grid = Array.from({ length: rows }, () => new Array(cols).fill('r'));
  const band = (y, pat, bg) => pat.forEach((line, i) => { const row = grid[y + i]; if (row) for (let x = 0; x < cols; x++) { const c = line[x % line.length]; row[x] = c === '.' ? bg : c; } });
  const fill = (y, n, c) => { for (let i = 0; i < n; i++) if (grid[y + i]) grid[y + i].fill(c); };
  const t0 = Math.round(top / .9), end = t0 + textRows + 1;
  fill(0, end, 'g');
  text.forEach((l, i) => { const x0 = Math.floor((cols - l.length * 6 + 1) / 2); [...l].forEach((ch, n) => { const h = F[ch] || F[' ']; for (let c = 0; c < 5; c++) { const bits = parseInt(h.substr(c * 2, 2), 16); for (let r = 0; r < 7; r++) if (bits >> r & 1) { const row = grid[t0 + i * 9 + r]; if (row) row[x0 + n * 6 + c] = i % 2 ? 'y' : 'w'; } } }); });
  let y = end;
  const set = [() => { band(y, ZIG, 'r'); y += 5; }, () => { fill(y, 7, 'b'); band(y + 1, FISH, 'b'); y += 9; }, () => { band(y, DOTS, 'r'); y += 4; }, () => { fill(y, 10, 'w'); band(y + 1, TREE, 'w'); y += 12; }, () => { band(y, ZIG, 'r'); y += 5; }, () => { fill(y, 7, 'k'); band(y + 1, HEART, 'k'); y += 10; }];
  for (let i = 0; y < rows; i++) set[i % set.length]();
  const g = cv.getContext('2d'); g.scale(dpr, dpr);
  const stamp = {};
  for (const k in C) {   // one stitch: two leaning loops that make a V
    const c = document.createElement('canvas'), a = S * dpr * 2; c.width = a; c.height = a * 1.3; const q = c.getContext('2d'); q.scale(a / 20, a / 20);
    q.fillStyle = C[k]; q.fillRect(0, 0, 20, 26); q.fillStyle = 'rgba(0,0,0,.34)'; q.fillRect(0, 0, 20, 26);
    for (const s of [1, -1]) { q.save(); q.translate(10 + s * 5, 12); q.rotate(s * .5); q.fillStyle = C[k]; q.beginPath(); q.ellipse(0, 0, 4.7, 11.5, 0, 0, 7); q.fill(); q.strokeStyle = 'rgba(255,255,255,.2)'; q.lineWidth = 1.3; q.beginPath(); q.moveTo(-1, -7); q.lineTo(-1, 6); q.stroke(); q.restore(); }
    stamp[k] = c;
  }
  for (let r = 0; r < rows; r++) for (let x = 0; x < cols; x++) g.drawImage(stamp[grid[r][x]], x * S, r * S * .9, S, S * 1.3);
}

function lights() {
  const box = $('lights'), W = document.documentElement.clientWidth, n = Math.max(7, Math.round(W / 74)), step = W / n, col = [C.y, C.p, C.b, '#8ed13f'];
  let d = 'M0 6'; const bulbs = [];
  for (let i = 0; i < n; i++) { d += `q${step / 2} 22 ${step} 0`; bulbs.push(`<i style="left:${(i + .5) * step - 7}px;--y:15px;--c:${col[i % 4]};--d:-${i % 5 * .7}s"></i>`); }
  box.innerHTML = `<svg><path d="${d}" fill="none" stroke="${C.k}" stroke-width="4"/></svg>${bulbs.join('')}`;
}

// The puffin's own ugly sweater, drawn over its body. The bird underneath is the PuffinWatch puffin.
function dress(mood) {
  const x = [];
  for (let i = 0; i < 5; i++) x.push(`<path d="M92 ${214 + i * 13}l6-6 6 6 6-6 6 6 6-6 6 6 6-6 6 6 6-6 6 6 6-6 6 6 6-6 6 6 6-6 6 6 6-6 6 6 6-6 6 6" fill="none" stroke="${[C.y, C.w, C.p, C.w, C.y][i]}" stroke-width="4"/>`);
  $('wear').innerHTML = `<defs><clipPath id="b"><ellipse cx="150" cy="232" rx="51" ry="49"/></clipPath></defs>
  <g clip-path="url(#b)"><rect x="90" y="204" width="120" height="66" fill="${C.g}"/>${x.join('')}<rect x="90" y="266" width="120" height="16" fill="${C.r}"/><path d="M90 266h120" stroke="${C.k}" stroke-width="4"/></g>
  <circle cx="150" cy="240" r="10" fill="${C.r}" stroke="${C.k}" stroke-width="4"/>
  ${mood === 'panic' || mood === 'eagle' ? '' : `<g transform="rotate(9 150 60)"><path d="M100 48Q128-12 206 12Q190 22 204 48Z" fill="${C.r}" stroke="${C.k}" stroke-width="7" stroke-linejoin="round"/><rect x="88" y="40" width="126" height="21" rx="10" fill="${C.w}" stroke="${C.k}" stroke-width="7"/><circle cx="212" cy="16" r="14" fill="${C.w}" stroke="${C.k}" stroke-width="7"/></g>`}`;
}

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; e.textContent = text; return e; };
// A comment from another developer, sewn on first and biggest.
function note(c, jab) {
  const d = el('div', 'note', ''), q = el('blockquote', '', c.text);
  d.append(el('p', 'who', `${c.by} commented${c.file ? ' on ' + c.file.split('/').pop() : ''}:`), q, el('p', 'roast', jab));
  return d;
}
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

function show({ state: s, working, error, demo, voice: v }) {
  hush(); voice = v || {}; $('talk').hidden = !s || !canTalk();
  if (!s) { $('speech').textContent = error ? `${error} I blame you.` : `Reading your pull requests. This will hurt.`; return; }
  $('stage').className = s.mood;
  $('bird').src = `/art/${{ calm: 'calm', panic: 'panic', eagle: 'panic', hurt: 'hurt' }[s.mood] || 'calm'}.svg`;
  $('eagle').hidden = s.mood !== 'eagle';
  dress(s.mood);
  $('speech').textContent = s.speech;
  words = s.total ? [`${s.total} OPEN`, s.total === 1 ? 'PULL REQUEST' : 'PULL REQUESTS'] : ['NOTHING', 'OPEN'];
  $('count').textContent = `Grumpy Puffin: ${plural(s.total, 'open pull request')}`;
  $('patches').replaceChildren(...s.prs.map(p => {
    const li = el('li', 'patch' + (p.id === s.victim && s.mood !== 'calm' ? ' victim' : ''), ''), h = document.createElement('h2');
    if (/^https:\/\/github\.com\//.test(p.url)) { const a = el('a', '', p.title); a.href = p.url; a.rel = 'noopener noreferrer'; h.append(a); } else h.textContent = p.title;
    li.append(h, el('p', 'facts', `${p.repo} #${p.number}, ${p.age ? plural(p.age, 'day') + ' old' : 'new today'}, ${plural(p.added + p.removed, 'line')}, ${plural(p.reviews, 'review')}`), ...(p.review ? [note(p.waiting[0], p.review)] : []), el('p', p.review ? 'jab' : 'roast', p.roast), ...(p.code ? [el('p', 'jab', p.code)] : []), el('p', 'order', p.order));
    return li;
  }));
  const more = s.total > s.prs.length ? ` Showing the ${s.prs.length} oldest.` : '', left = s.gone.length ? ` Gone since last time: ${s.gone.join(', ')}. Finally.` : '';
  $('foot').textContent = `${demo ? 'Demo with made-up pull requests. ' : ''}Last grumble: ${new Date(s.at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}.${more}${left}${working ? ' Grumbling again right now.' : ''}`;
  requestAnimationFrame(knit);
}

// He reads the page out loud, one line at a time. Sound files if we have them, otherwise the browser's own voice.
let voice = {}, turn = 0, audio = null;
const canTalk = () => Object.keys(voice).length > 0 || 'speechSynthesis' in window;
function hush() {
  turn++; audio?.pause(); audio = null; if ('speechSynthesis' in window) speechSynthesis.cancel();
  document.body.classList.remove('talking'); document.querySelectorAll('.saying').forEach(e => e.classList.remove('saying')); $('talk').textContent = 'Make him talk';
}
const play = url => new Promise((ok, fail) => { audio = new Audio(url); audio.onended = ok; audio.onerror = fail; audio.play().catch(fail); });
const browserSay = text => new Promise(ok => {
  if (!('speechSynthesis' in window)) return ok();
  const u = new SpeechSynthesisUtterance(text); u.lang = 'en-US'; u.pitch = 1.8; u.rate = 1.1; u.onend = u.onerror = ok; speechSynthesis.speak(u);
});
async function talk() {
  if (document.body.classList.contains('talking')) return hush();
  hush(); const mine = turn; document.body.classList.add('talking'); $('talk').textContent = 'Shut up, puffin';
  const parts = [$('speech'), ...[...document.querySelectorAll('.patch')].slice(0, 3).flatMap(p => [...p.querySelectorAll('.roast,.jab,.order')])];
  for (const e of parts) {
    const text = e.textContent;
    if (mine !== turn) return;
    e.classList.add('saying'); e.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
    try { if (voice[text]) await play(voice[text]); else await browserSay(text); } catch { if (mine === turn) await browserSay(text); }
    e.classList.remove('saying');
    if (mine === turn) await new Promise(ok => setTimeout(ok, 250));
  }
  if (mine === turn) hush();
}
$('talk').addEventListener('click', talk); $('puffin').addEventListener('click', talk);

let last = '';
async function tick() {
  let again = 60000;
  try { const d = window.DEMO || await (await fetch('/api/state')).json(), j = JSON.stringify(d); if (d.working) again = 3000; if (j !== last) { last = j; show(d); } } catch { again = 10000; }
  if (!window.DEMO && !document.hidden) setTimeout(tick, again); else if (!window.DEMO) document.addEventListener('visibilitychange', tick, { once: true });
}
let rs; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(() => { lights(); knit(); }, 150); });
dress('calm'); lights(); knit(); tick();
