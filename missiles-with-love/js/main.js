// MISSILES WITH LOVE — what is on the screen and what your thumb does. The rules are in
// sim.js, the ink in draw.js, the voice and the noises in sound.js.
import { createInput } from '../../lib/input.js';
import { run } from '../../lib/loop.js';
import { touch, goFull, keepAwake, buzz, createPacer } from '../../lib/phone.js';
import { createGame, step, tap, layout, heartsLeft, callFor, dayName, dayLine, HEARTS, LADOGA, project } from './sim.js?v=1';
import * as D from './draw.js?v=1';
import { createSound, CUES } from './sound.js?v=2';

const $ = (id) => document.getElementById(id), cv = $('c'), g = cv.getContext('2d'), fg = $('face').getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)'), snd = createSound(), input = createInput(), TAU = Math.PI * 2;
const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(`missilesLove.${k}`); localStorage.setItem(`missilesLove.${k}`, v); } catch { /* private mode */ } return null; };
const q = new URLSearchParams(location.search);

let mode = 'title', G = null, W = 360, H = 780, S = 1, ox = 0, map = null, meadow = null, mg = null, T = 0, stop = 0, shake = 0, taught = store('taught') === '1', best = +store('best') || 0;
let falls = [], puffs = [], petals = [], words = [], prints = [], trail = [], aim = null, call = null, banner = null, overAt = 0, shown = -1, wob = [0, 0, 0, 0, 0], ringNo = 0;

// ── the glass ──
function fit() {
  const iw = innerWidth, ih = innerHeight, was = H; H = Math.max(640, 360 * ih / iw); S = Math.min(devicePixelRatio || 1, 2.5) * ih / H; W = H * iw / ih; ox = (W - 360) / 2;
  cv.width = Math.round(W * S); cv.height = Math.round(H * S);
  map = D.buildMap(W, H, S); meadow = document.createElement('canvas'); meadow.width = cv.width; meadow.height = cv.height; mg = meadow.getContext('2d'); mg.setTransform(S, 0, 0, S, ox * S, 0);
  const k = H / was; for (const l of [falls, puffs, petals, words, trail, prints]) for (const o of l) { o.y *= k; if (o.to) o.to *= k; } if (aim) aim.y *= k; prints.forEach(stamp);
  if (G) layout(G, H);
}
addEventListener('resize', fit);
const stamp = (p) => { for (const f of p.f) { D.flower(mg, p.x + f[0], p.y + f[1], f[2] + 1.1, D.INK, f[4]); D.flower(mg, p.x + f[0], p.y + f[1], f[2], f[3], f[4]); } };
function plant(x, y, n) { const p = { x, y, f: Array.from({ length: n }, () => { const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * (6 + n); return [Math.cos(a) * d, Math.sin(a) * d * 0.6, 3 + Math.random() * 2.4, [D.LOVE, D.LOVE, D.RED, D.SUN, '#fff'][Math.random() * 5 | 0], Math.random() * 6]; }) }; prints.push(p); if (prints.length > 260) prints.shift(); stamp(p); }

// ── who is on the line ──
function say(k) { call = { who: 'ru', k, t: 0, cue: -1, end: CUES[k].t, reply: null }; snd.say(k); $('call').className = 'on'; $('who').textContent = 'LAUNCH CONTROL'; $('say').textContent = ''; }
const REPLIES = ['Noted.', 'OK.', 'Yes. We see it.', 'Thank you for the information.', 'No niin.', 'We have hearts.', 'Is it Tuesday already?', 'Fine.', 'The coffee was just ready.'];
function answer() { call = { who: 'fi', t: 0, end: 2.1 }; $('call').className = 'on fi'; $('who').textContent = 'FINLAND'; $('say').textContent = REPLIES[ringNo++ % REPLIES.length]; snd.sip(); }
function talk(dt) {
  if (!call) return;
  call.t += dt; let open = 0;
  if (call.who === 'ru') {
    const c = CUES[call.k].cues; let i = -1; while (i + 1 < c.length && c[i + 1][0] <= call.t + 0.06) i++;
    if (i !== call.cue) { call.cue = i; if (i >= 0) { $('say').textContent = c[i][1]; if (c[i][1] === 'Inform Finland...' || c[i][1] === 'Inform Finland.') snd.ring(); } }
    const m = snd.mouth(); open = m >= 0 ? m : i >= 0 && call.t - c[i][0] < c[i][1].length * 0.06 ? 0.5 + 0.5 * Math.sin(call.t * 23) : 0;
  } else open = call.t > 0.35 && call.t < 1.1 ? 1 : 0;
  D.face(fg, call.who, T, open);
  if (call.t >= call.end) { const k = call.who === 'ru' && call.k; call = null; if (mode === 'play' && k && k !== 'launch' && k !== 'back') answer(); else $('call').className = ''; }
}

// ── a game ──
function start() {
  G = createGame({ seed: +q.get('seed') || (Math.random() * 1e9) | 0, H }); falls = []; puffs = []; petals = []; words = []; prints = []; trail = []; call = null; banner = null; stop = shake = 0; shown = -1; ringNo = 0; mg.save(); mg.setTransform(1, 0, 0, 1, 0, 0); mg.clearRect(0, 0, meadow.width, meadow.height); mg.restore();
  setMode('play'); snd.music(true); say('launch'); day(0); goFull(); keepAwake(true);
}
function setMode(m) { mode = m; document.body.className = m; $('pause').hidden = m !== 'pause'; $('over').hidden = m !== 'over' || T < overAt; }
function pause() { if (mode !== 'play') return; setMode('pause'); snd.hush(); snd.music(false); keepAwake(false); if (input.device !== 'touch') $('resume').focus(); }
function resume() { if (mode !== 'pause') return; setMode('play'); snd.music(true); keepAwake(true); if (call && call.k) snd.say(call.k, call.t); }
function day(d) { $('day').textContent = `${dayName(d)}${d > 6 ? ` · WEEK ${1 + Math.floor(d / 7)}` : ''}`; if (!d) return; banner = 1.9; $('banner').className = 'on'; $('banner').children[0].textContent = dayName(d); $('banner').children[1].textContent = dayLine(d); snd.day(); }
function shoot(x, y) {
  if (mode !== 'play') return;
  if (tap(G, x, y)) return;
}
const word = (t, x, y, col = D.BIRCH, px = 17) => words.push({ t, x: Math.max(60 - ox, Math.min(300 + ox, x)), y, col, px, a: 0 });
const burst = (x, y, n, sp) => { for (let i = 0; i < n && petals.length < 160; i++) { const a = Math.random() * TAU, v = sp * (0.4 + Math.random()); petals.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, r: 2.4 + Math.random() * 3, a: Math.random() * 6, c: [D.LOVE, D.PALE, D.RED, '#fff'][i & 3], t: 0.5 + Math.random() * 0.4 }); } };

function happen(e) {
  const m = e.m;
  if (e.type === 'launch') { if (m.kind !== 'bit') snd.launch(); }
  else if (e.type === 'lost') { snd.lost(); word(m.kind === 'back' ? '?' : '!', m.x, m.y - 20, D.SUN, 34); for (let i = 0; i < 6; i++) puffs.push({ x: m.x, y: m.y, vx: (Math.random() - 0.5) * 60, vy: (Math.random() - 0.5) * 60, r: 4 + Math.random() * 4, t: 0, d: 0.5, c: D.INK }); if (e.first) say(callFor(G.day)); }
  else if (e.type === 'turn') { if (!call) { say('back'); } word('GOING HOME', m.x, m.y - 24, D.TEAL, 14); }
  else if (e.type === 'send') { snd.send(); buzz(8); wob[G.saunas.findIndex((s) => s.x === e.h.sx && s.y === e.h.sy)] = 1; }
  else if (e.type === 'bloom') { snd.bloom(); burst(e.b.x, e.b.y, 6, 60); }
  else if (e.type === 'early') { snd.no(); word('UNDER CONTROL, THEY SAY', e.x, e.y - 14, D.BIRCH, 13); }
  else if (e.type === 'empty') { snd.no(); word('WAIT', e.x, e.y - 14, D.PALE, 14); }
  else if (e.type === 'half') { snd.half(); word('ONE MORE', m.x, m.y - 30, D.PALE, 15); stop = 0.05; }
  else if (e.type === 'loved') {
    snd.loved(e.n); buzz(e.n > 2 ? 22 : 12); input.rumble(90, 0.3, 0.5); stop = Math.max(stop, 0.035 + Math.min(4, e.n) * 0.012); burst(m.x, m.y, 9, 110); falls.push({ id: m.id, kind: m.kind, x: m.x, y: m.y, to: m.y + 46, t: 0, size: m.kind === 'big' ? 1.5 : m.kind === 'bit' ? 0.75 : 1 });
    word(e.n > 1 ? `${e.pts}  ×${e.n}` : e.pts, m.x, m.y - 26, e.n > 1 ? D.SUN : D.BIRCH, 15 + Math.min(6, e.n) * 3); if (!taught) { taught = true; store('taught', '1'); }
  } else if (e.type === 'pity') { snd.half(); falls.push({ id: m.id, kind: m.kind, x: m.x, y: m.y, to: m.y + 46, t: 0, size: 1 }); word('IT WAS GOING HOME', m.x, m.y - 26, D.TEAL, 14); }
  else if (e.type === 'returned') { word('RETURNED  300', 300 + ox * 0.5, m.y, D.TEAL, 16); snd.built(); }
  else if (e.type === 'split') { snd.half(); word('A PART FELL OFF', m.x, m.y - 22, D.SUN, 13); }
  else if (e.type === 'built') { snd.built(); word('NEW SAUNA', e.s.x, e.s.y - 34, D.SUN, 20); burst(e.s.x, e.s.y, 14, 90); wob[G.saunas.indexOf(e.s)] = 1.4; }
  else if (e.type === 'bonus') word('ALL FOUR  500', e.x, e.y + 26, D.SUN, 16);
  else if (e.type === 'hit') { snd.hit(); buzz([40, 30, 60]); input.rumble(320, 1, 0.6); stop = 0.11; shake = 1; word('PERKELE', e.s.x, e.s.y - 30, D.RED, 24); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; puffs.push({ x: e.s.x, y: e.s.y, vx: Math.cos(a) * (50 + (i % 3) * 40), vy: Math.sin(a) * (34 + (i % 3) * 26) - 22, r: 9 + (i % 4) * 4, t: 0, d: 0.7 + (i % 3) * 0.2, c: i % 4 === 0 ? D.SUN : i % 4 === 1 ? D.RED : D.INK }); } }
  else if (e.type === 'day') day(e.day);
  else if (e.type === 'over') { overAt = T + 2; mode = 'over'; document.body.className = 'over'; say('sweden'); snd.music(false); keepAwake(false); if (G.score > best) { best = G.score; store('best', best); } $('sum').textContent = `${G.loved} missile${G.loved === 1 ? '' : 's'} loved, best chain ${G.best}\nYou got to ${dayName(G.day).toLowerCase().replace(/^./, (c) => c.toUpperCase())}${G.day > 6 ? `, week ${1 + Math.floor(G.day / 7)}` : ''}\n${G.score} points. Best ${best}.`; }
}

function update(dt) {
  input.update(); T += dt; const go = input.pressed('a') || input.pressed('start');
  if (mode === 'title') { if (go && document.activeElement.tagName !== 'BUTTON') start(); }
  else if (mode === 'pause') { if (input.pressed('start') || (input.device === 'pad' && input.pressed('a'))) resume(); return; }
  else if (mode === 'over') { if (T >= overAt && $('over').hidden) { $('over').hidden = false; if (input.device !== 'touch') $('again').focus(); } else if (T > overAt + 0.4 && go && document.activeElement.tagName !== 'BUTTON') start(); }
  else if (input.pressed('start')) return pause();
  if (mode === 'play') {
    const s = input.stick(); if (s.x || s.y) { aim ||= { x: 180, y: H * 0.6 }; aim.x = Math.max(-ox, Math.min(360 + ox, aim.x + s.x * 330 * dt)); aim.y = Math.max(20, Math.min(H - 10, aim.y + s.y * 330 * dt)); }
    if (input.pressed('a')) { aim ||= { x: 180, y: H * 0.6 }; shoot(aim.x, aim.y); }
    if (stop > 0) stop -= dt; else { const early = G.events.slice(); step(G, dt); for (const e of [...early.filter((x) => ['send', 'early', 'empty'].includes(x.type)), ...G.events]) happen(e); }
    for (const m of G.missiles) { m.puff = (m.puff || 0) - dt; if (m.puff <= 0) { m.puff = m.lost ? 0.075 : 0.13; trail.push({ x: m.x - Math.cos(m.a) * 21, y: m.y - Math.sin(m.a) * 21, t: 0, r: m.kind === 'big' ? 6 : m.kind === 'bit' ? 2.2 : 3.4 }); } }
    if (G.score !== shown) $('score').textContent = shown = G.score;
    snd.tick(G.missiles.filter((m) => m.lost).length);
  }
  if (banner && (banner -= dt) <= 0) { banner = null; $('banner').className = ''; }
  talk(dt); shake = Math.max(0, shake - dt * 2.4); wob = wob.map((w) => Math.max(0, w - dt * 5));
  for (const f of falls) { f.t += dt; f.y += 25 * dt; f.x += Math.sin(f.t * 3.2 + f.id) * 9 * dt; if (f.y >= f.to) { f.done = true; plant(f.x, f.y + 6, f.size > 1.2 ? 14 : 8); } }
  for (const p of puffs) { p.t += dt / p.d; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.95; p.vy *= 0.95; }
  for (const p of petals) { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.96; p.vy = p.vy * 0.96 + 90 * dt; p.a += 5 * dt; }
  for (const w of words) w.a += dt; for (const p of trail) p.t += dt / 1.5;
  falls = falls.filter((f) => !f.done); puffs = puffs.filter((p) => p.t < 1); petals = petals.filter((p) => p.t > 0); words = words.filter((w) => w.a < 1.15); trail = trail.filter((p) => p.t < 1);
}

function draw() {
  const sh = calm.matches ? 0 : shake * shake * 9; g.setTransform(1, 0, 0, 1, Math.sin(T * 91) * sh * S, Math.sin(T * 73) * sh * 0.5 * S);
  g.drawImage(map, 0, 0); g.drawImage(meadow, 0, 0); g.transform(S, 0, 0, S, ox * S, 0); g.lineJoin = 'round';
  const [lx, ly] = project(...LADOGA, H);
  // the plan: over Ladoga, over the Gulf, and away to the left
  if (mode === 'title' || (mode === 'play' && G.missiles.some((m) => !m.lost))) { g.strokeStyle = D.BIRCH; g.lineWidth = 2.6; g.setLineDash([8, 9]); g.lineDashOffset = -T * 26; g.beginPath(); g.moveTo(360 + ox, ly + 70 * H / 780); g.quadraticCurveTo(lx, ly - 6, lx - 60, ly + 66 * H / 780); g.quadraticCurveTo(140, H * 0.9, 62, H * 0.955); g.stroke(); g.setLineDash([]); }
  (G ? G.saunas : idle()).slice().sort((a, b) => a.y - b.y).forEach((s) => D.sauna(g, s, T, wob[(G ? G.saunas : idle()).indexOf(s)] || 0));
  for (const p of trail) { g.globalAlpha = 0.85 * (1 - p.t); g.fillStyle = '#fff'; g.beginPath(); g.arc(p.x, p.y, p.r * (0.7 + p.t * 1.3), 0, TAU); g.fill(); } g.globalAlpha = 1;
  if (G) {
    for (const m of G.missiles) { g.fillStyle = 'rgb(20 33 46 / .28)'; const k = m.r / 10; g.beginPath(); g.ellipse(m.x + 9, m.y + 25, 15 * k, 5 * k, 0, 0, TAU); g.fill(); }
    if (mode !== 'over') for (const b of G.blooms) D.bloom(g, b);
    for (const m of G.missiles) { const j = m.lost && !calm.matches ? Math.sin(T * 40 + m.id) * 0.07 : 0; D.missile(g, m.x, m.y, m.a + j, m.kind, T + m.id, { lost: m.lost && !m.home, flash: m.safe > 0.36 && m.kind === 'big', hurt: m.kind === 'big' && m.hp < 2 }); if (m.shock > 0) sparks(m); }
    // the first one ever: where to press, and that it is ahead of it
    const m = !taught && mode === 'play' && G.missiles.find((x) => x.lost); if (m && m.shock < 0.2) { const x = m.x + Math.cos(m.a) * 17, y = m.y + Math.sin(m.a) * 17, r = 27 + Math.sin(T * 7) * 5; g.strokeStyle = D.INK; g.lineWidth = 7; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); g.strokeStyle = D.LOVE; g.lineWidth = 4; g.stroke(); label(input.device === 'pad' ? `AIM, THEN ${input.glyph('a')}` : 'SEND IT A HEART', x, y + 52, 18, D.BIRCH); }
    for (const h of G.hearts) { const a = Math.atan2(h.ty - h.sy, h.tx - h.sx); g.strokeStyle = D.INK; g.lineWidth = 2; for (let i = 3; i >= 0; i--) { g.fillStyle = i ? D.PALE : D.LOVE; D.heart(g, h.x - Math.cos(a) * i * 9, h.y - Math.sin(a) * i * 9, i ? 5.4 - i : 9); g.fill(); if (!i) g.stroke(); } g.strokeStyle = D.LOVE; g.beginPath(); g.moveTo(h.tx - 6, h.ty); g.lineTo(h.tx + 6, h.ty); g.moveTo(h.tx, h.ty - 6); g.lineTo(h.tx, h.ty + 6); g.stroke(); }
  }
  for (const f of falls) D.parachute(g, f, T);
  for (const p of puffs) { const r = p.r * (0.6 + p.t) * (p.t > 0.6 ? (1 - p.t) / 0.4 : 1); g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, Math.max(0, r), 0, TAU); g.fill(); }
  for (const p of petals) { g.fillStyle = p.c; g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.beginPath(); g.ellipse(0, 0, p.r, p.r * 0.5, 0, 0, TAU); g.fill(); g.restore(); }
  for (const w of words) { const k = Math.min(1, w.a / 0.09); g.globalAlpha = Math.min(1, (1.15 - w.a) * 4); label(w.t, w.x, w.y - 16 * (1 - (1 - Math.min(1, w.a)) ** 3), w.px * (1.35 - 0.35 * k), w.col); } g.globalAlpha = 1;
  if (mode === 'play') {
    const n = heartsLeft(G); for (let i = 0; i < HEARTS; i++) { const x = 180 + (i - 1) * 46, y = H - 46 - foot(); g.strokeStyle = D.INK; g.lineWidth = 3; g.fillStyle = i < n ? D.LOVE : '#0a3340'; D.heart(g, x, y, i < n ? 15 : 12); g.fill(); g.stroke(); if (i < n) { g.fillStyle = D.PALE; D.heart(g, x - 5.5, y - 6.5, 3.2); g.fill(); } }
    if (aim && input.device !== 'touch') { g.strokeStyle = D.INK; for (const [w, c] of [[6, D.INK], [3, '#fff']]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.arc(aim.x, aim.y, 13, 0, TAU); for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(aim.x + x * 9, aim.y + y * 9); g.lineTo(aim.x + x * 19, aim.y + y * 19); } g.stroke(); } }
  }
  if (mode === 'title') { const k = (T * 0.16) % 1.35, x = 380 + ox - k * (380 + ox - lx + 60); if (k < 1) D.missile(g, x, ly + 60 * H / 780 * (1 - k) + Math.sin(T * 2) * 2, Math.PI + 0.22 - k * 0.3, 'plain', T, { size: 1.5 }); }
}
// it has just stopped answering: no heart gets through this
function sparks(m) { const n = Math.floor(T * 14) + m.id; for (const [w, c] of [[5, D.INK], [2.4, D.SUN]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let i = 0; i < 4; i++) { const a = i * 1.57 + (n * 2.4) % 6.28, r = m.r + 7; const p = (d, o) => [m.x + Math.cos(a + o) * (r + d), m.y + Math.sin(a + o) * (r + d)]; g.moveTo(...p(-3, 0)); g.lineTo(...p(3, 0.22)); g.lineTo(...p(3, -0.12)); g.lineTo(...p(10, 0.1)); } g.stroke(); } }
function label(t, x, y, px, col) { g.font = `${px}px 'Russo One', sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = Math.max(4, px * 0.28); g.strokeStyle = D.INK; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); }
let rest = null; const idle = () => (rest && rest.H === H ? rest : (rest = createGame({ H }))).saunas;
const probe = document.createElement('div'); probe.style.cssText = 'position:fixed;visibility:hidden;padding-bottom:env(safe-area-inset-bottom)'; document.body.appendChild(probe);
let footPx = 0; const foot = () => footPx * H / innerHeight; const readFoot = () => { footPx = parseFloat(getComputedStyle(probe).paddingBottom) || 0; }; addEventListener('resize', readFoot);

// ── hands ──
const at = (e) => ({ x: e.clientX * H / innerHeight - ox, y: e.clientY * H / innerHeight });
cv.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); const p = at(e); aim = e.pointerType === 'touch' ? null : p; shoot(p.x, p.y); });
cv.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') aim = at(e); });
cv.addEventListener('contextmenu', (e) => e.preventDefault());
const press = (id, f) => $(id).addEventListener('click', f), quiet = () => { $('sound').textContent = snd.sfx.muted ? 'SOUND OFF' : 'SOUND ON'; };
press('launch', start); press('again', start); press('restart', start); press('pauseBtn', pause); press('resume', resume); press('sound', () => { snd.sfx.mute(!snd.sfx.muted); quiet(); }); quiet();
addEventListener('keydown', (e) => { if (e.code === 'Escape' || e.code === 'KeyP') mode === 'pause' ? resume() : pause(); if (e.code === 'KeyM') { snd.sfx.mute(!snd.sfx.muted); quiet(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

$('best').textContent = best ? `Best ${best}` : '';
document.fonts.load("20px 'Russo One'").catch(() => {}).then(() => { readFoot(); fit(); const pacer = createPacer({ name: 'missiles-with-love' }); run({ update, draw }, { due: pacer.due }); window.__mwl = { get G() { return G; }, get mode() { return mode; }, get call() { return call; }, get H() { return H; }, get ox() { return ox; }, start, tap: shoot, touch }; });
