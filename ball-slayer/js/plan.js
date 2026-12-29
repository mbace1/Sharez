// The plan page: every machine and every jackpot game, played in plain shapes.
import { Run } from './run.js?v=3';
import { GAMES, Drop } from './games.js?v=3';
import { hand, HAND } from './auto.js?v=3';
import { Flat, KIND } from './flat.js?v=3';
import { Deep } from './deep.js?v=3';
import { makeRng } from './rng.js?v=3';
import { TABLES, BALLS } from './data.js?v=3';
import { PLANS, SKILL, map } from './maps.js?v=3';

const $ = id => document.getElementById(id), num = n => Math.round(n).toLocaleString('en-US');
const HUE = [[285, 190], [160, 320], [18, 45], [230, 140], [345, 45], [265, 75], [195, 330]], MIX = ['ember', 'steel', 'volt', 'gold', 'frost', 'pearl', 'lead', 'glass'];
const flat = new Flat($('c')), S = { at: 0, game: null, kind: 'steel', cam: 'iso', auto: true, tray: 1000, seed: 11 }; flat.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
try { flat.deep = new Deep($('gl'), { low: /[?&]q=low/.test(location.search) }); flat.deep.ready.catch(e => { console.warn(e); flat.deep = null; }); } catch (e) { console.warn(e); }
let run, solo, rnd = makeRng(5).next, brain = {}, st = {}, say = { t: 0 }, charge = 0, holding = false, power = 0.62;
const P = { x: 30, y: 42, down: false, hit: false, let: false, side: undefined, sx: 0, sy: 0 }, keys = new Set();

function banner(big, small = '', secs = 1.6) { $('big').textContent = big; $('small').textContent = small; say.t = secs; $('say').classList.add('on'); }
function start(at, auto = false) {
  S.at = at; S.game = null; solo = null; S.auto = auto; flat.snap = true; flat.pops = []; st = {}; run = new Run({ seed: S.seed++ }); run.d = at; run.cup = S.kind === 'mix' ? MIX : S.kind === 'steel' ? [] : [S.kind]; run.play(); run.spun = {}; run.hotB = {}; ask(); mark(); banner(TABLES[at].name, TABLES[at].text, 3.2);
}
function play(i, auto = false) {
  const G = GAMES[i]; S.game = i; S.auto = auto; flat.snap = true; flat.pops = []; brain = {}; let stake = 0; if (G === Drop) { stake = Math.max(100, Math.floor(S.tray / 2)); S.stake = stake; }
  solo = new G(makeRng(S.seed++), G === Drop ? stake : 6); ask(); mark(); banner(G.title, G.how, 3);
}
function mark() {
  document.querySelectorAll('[data-t]').forEach(b => b.setAttribute('aria-pressed', S.game === null && +b.dataset.t === S.at)); document.querySelectorAll('[data-g]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.g === S.game));
  document.querySelectorAll('[data-k]').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === S.kind)); document.querySelectorAll('[data-c]').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === S.cam));
}
function ask(title, text, ...btns) { const a = $('ask'); a.hidden = !title; if (!title) return; $('askt').textContent = title; $('askp').textContent = text; const box = $('askb'); box.textContent = ''; for (const [label, f] of btns) { const b = document.createElement('button'); b.textContent = label; b.onclick = f; box.append(b); } }
const mine = () => { if (S.auto) { S.auto = false; if (S.game === null) start(S.at); else play(S.game); return true; } };

function heard(e) {
  if (S.at === 0) flat.deep?.hear(e);
  const A = `hsl(${HUE[S.at][1]} 92% 65%)`;
  if (e.t === 'pay') { if (e.v >= 4 || run.game) flat.pop(e.x, e.y, `+${num(e.v)}`, e.v >= 100); }
  else if (e.t === 'bumper') { run.hotB[e.id] = flat.t + 0.1; flat.ring(e.x, e.y, A); } else if (e.t === 'whirl') run.spun[e.id ?? 0] = flat.t + 0.6;
  else if (e.t === 'lock') banner(`LOCKED ${e.n} OF ${e.need}`, 'It still counts for MULT', 1.2); else if (e.t === 'multi') { banner('MULTIBALL', `${e.n} balls. Shoot the machine again for the jackpot.`, 2); flat.shake = 1; }
  else if (e.t === 'pour') { banner(`JACKPOT ${num(e.v)}`, e.hot < 3 ? `${3 - e.hot} more opens the jackpot game` : '', 1.6); flat.shake = 1; } else if (e.t === 'super') { const G = run.game.constructor; brain = {}; flat.snap = true; flat.pops = []; banner(G.title, G.how, 2.4); }
  else if (e.t === 'superpaid') { flat.snap = true; banner(`${num(e.v)} BALLS`, 'Back to the table', 1.8); } else if (e.t === 'feast') banner(`FEAST ${e.n}`, 'Another V keeps it going', 1.4); else if (e.t === 'up') banner('THE TABLE FALLS UP', '', 1.6); else if (e.t === 'seal') { const q = run.aims.find(q => q.id === e.id); banner(`${q.name} BROKEN`, e.k < 5 ? `That part pays ×3. The grate offers ${num(run.offerNow)}.` : '', 2); flat.shake = 1; } else if (e.t === 'offer') banner(`${num(e.v)} FOR THE LOT`, 'Hit the grate again to sell. Leave it to hold.', 2.2); else if (e.t === 'sold') { banner(`SOLD FOR ${num(e.v)}`, 'It grows back', 1.8); flat.shake = 1; } else if (e.t === 'slay') { banner('SLAY IT', 'Sixty hits on the heart in forty seconds', 2.6); flat.shake = 1; } else if (e.t === 'slain') banner('SLAIN', '', 2); else if (e.t === 'missed') banner('IT HEALS', 'One part grows back', 1.8); else if (e.t === 'gap') banner('TOOTHLESS', 'The mouth is open', 1.2); else if (e.t === 'slayer') banner('SLAYER', 'All six letters', 1.2);
  else if (e.t === 'arc') { flat.ring(e.x, e.y, KIND.volt, 4); flat.ring(e.x2, e.y2, KIND.volt, 4); } else if (e.t === 'broke') flat.pop(e.x, e.y, 'CRACK', true); else if (e.t === 'laid') flat.pop(e.x, e.y, 'EGG', true); else if (e.t === 'splits') flat.ring(e.x, e.y, '#fff', 8);
  else if (e.t === 'raise') { if (S.auto) run.cash(); else ask('Four more balls?', `They cost ${num(run.price)} of the ${num(run.pot)} in your tray. The next four cost double.`, ['Buy four', () => { run.raise(); ask(); }], ['Keep the tray', () => { run.cash(); ask(); }]); }
  else if (e.t === 'tally') { if (S.auto) return void setTimeout(() => S.auto && S.game === null && start((S.at + 1) % 7, true), 1600); S.tray += e.pot; ask(`${num(e.pot)} balls`, `Most rolling at once: ${e.most}. Multiballs: ${e.multis}. All your balls: ${num(S.tray)}.`, ['Again', () => start(S.at)], ['Next machine', () => start((S.at + 1) % 7)], ['Tip half down THE DROP', () => play(4)]); }
}
function gameHeard(e) { if (e.t === 'pay') { flat.pop(e.x, e.y, `+${num(e.v)}`, e.v >= 60); } else if (e.t === 'brick' && e.kind === 'heart' || e.t === 'heart') { banner('THE HEART', '', 1.2); flat.shake = 1; } else if (['bump', 'gem', 'brick'].includes(e.t)) flat.ring(e.x, e.y, '#fff', 4); else if (e.t === 'out') banner('OUT', '', 0.8); }

function pad() {                                  // what your hand is doing, in the game's own units
  const g = solo ?? run.game, side = P.down ? P.side : keys.has('l') ? 0 : keys.has('r') ? 1 : undefined, h = { hit: P.hit, let: P.let, down: P.down, side }; P.hit = P.let = false;
  const t = g.constructor.title, kx = (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0), ky = (keys.has('u') ? 1 : 0) - (keys.has('d') ? 1 : 0);
  if (t === 'THE PLANK') { const k = Math.min(innerWidth, 700) * 0.2; if (P.down) return { ...h, x: 30 + (P.cx - P.sx) / k * 16, y: 45 - (P.cy - P.sy) / k * 22 }; if (kx || ky) return { ...h, down: true, x: 30 + kx * 13, y: 45 + ky * 18 }; return h; }
  if (kx && (t === 'THE WALL' || t === 'THE DROP')) P.x = Math.max(4, Math.min(56, P.x + kx * 1.4)); if (keys.has('f')) h.down = true; return { ...h, x: P.x, y: P.y };
}
let last = 0, idle = 0;
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; if (document.hidden || !seen) return;
  const [hue, two] = HUE[S.at], g = solo ?? run.game; if ((say.t -= dt) <= 0) $('say').classList.remove('on');
  if (solo) {
    if (say.t < 1.4 && !solo.over) { solo.update(dt, S.auto ? HAND[solo.constructor.title](solo, brain = brain.rnd ? brain : { bad: 0.25, rnd }) : pad()); for (const e of solo.drain()) gameHeard(e); if (solo.over) { const w = solo.won, i = S.game; if (S.auto) setTimeout(() => S.auto && S.game === i && play((i + 1) % 5, true), 1200); else { S.tray += w - (i === 4 ? S.stake : 0); ask(`${num(w)} balls`, i === 4 ? `You tipped in ${num(S.stake)}. All your balls: ${num(S.tray)}.` : `Straight into the tray. All your balls: ${num(S.tray)}.`, ['Again', () => play(i)], ['Next game', () => play((i + 1) % 5)], ['Back to the machines', () => start(S.at)]); } } }
    flat.low = S.auto ? 78 : 10; flat.game(solo, dt, hue, two);
  } else {
    if (run.phase === 'game') { if (say.t < 0.9) { run.update(dt, S.auto ? HAND[run.game.constructor.title](run.game, brain = brain.rnd ? brain : { bad: 0.25, rnd }) : pad()); } for (const e of run.game?.drain() ?? []) gameHeard(e); }
    else if (run.phase === 'play') { if (S.auto) hand(run, st.miss ? st : Object.assign(st, { miss: 0.12, lag: 0.03, stream: 3, rnd })); else { run.hold(0, keys.has('l') || P.l > 0); run.hold(1, keys.has('r') || P.r > 0); if (holding) charge = Math.min(1, charge + dt * 0.9); } run.update(dt); }
    for (const e of run.drain()) heard(e); flat.low = S.auto ? 78 : 10; flat.pad = [4, 2, 2, 2]; if (run.game) flat.game(run.game, dt, hue, two); else flat.table(run, { hue, two }, dt, S.cam === 'auto' ? (run.table.balls.filter(b => !b.lane).length > 3 || run.multi || !run.table.balls.length ? 'iso' : 'chase') : S.cam, holding ? charge : 0);
  }
  $('gl').hidden = !!g || S.at !== 0 || !flat.deep?.G;
  if (now - idle > 90) { idle = now; hud(g); }
}
function hud(g) {
  const v = solo ? solo.won : run.pot + (run.game?.won ?? 0), m = g ? g.balls.length : run.mult; $('tray').textContent = num(v); $('mult').textContent = `×${m}`; $('ml').textContent = g ? 'balls in play' : 'balls = pay';
  $('lock').textContent = g ? `${Math.max(0, Math.ceil(g.left))} s left` : run.multi ? `jackpot ${num(run.jack)}` : `${run.held} of ${run.need} locked`; $('fire').hidden = !!g; $('fire').textContent = run.mag ? `Fire · ${run.mag}` : 'Empty'; $('watch').hidden = !S.auto; pile(v);
  const list = g || !run.aims.length ? [] : run.aims, box = $('aims'); box.hidden = !list.length; if (list.length && box.childElementCount !== list.length) box.replaceChildren(...list.map(q => { const d = document.createElement('div'), b = document.createElement('b'), i = document.createElement('i'); b.textContent = q.name; d.append(b, i); return d; }));
  list.forEach((q, i) => { const d = box.children[i], done = run.done.includes(q.id); d.className = done ? 'done' : ''; d.lastChild.textContent = run.heart ? '' : done ? '×3' : `${Math.floor(run.goals[q.id] ?? 0)}/${q.n}`; d.style.setProperty('--k', done ? 1 : (run.goals[q.id] ?? 0) / q.n); });
  if (run.heart) $('lock').textContent = `heart ${run.heart.hp}, ${Math.ceil(run.heart.t)} s left`; else if (run.offerNow && !g) $('lock').textContent += `, grate offers ${num(run.offerNow)}`;
}
// the tray: balls you can count, and a box for every hundred
const tg = $('pile').getContext('2d'); let pw = -1, pv = -1;
function pile(v) {
  const c = $('pile'), w = c.clientWidth, h = c.clientHeight, k = Math.min(2, devicePixelRatio || 1); if (v === pv && w === pw) return; pv = v; pw = w; c.width = w * k; c.height = h * k; tg.scale(k, k); const r = 4.2, big = Math.floor(v / 1000), box = Math.floor(v / 100) % 10, n = Math.floor(v) % 100; let x = w - 4;
  const one = (cx, cy, r) => { const f = tg.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.1, cx, cy, r); f.addColorStop(0, '#fff'); f.addColorStop(0.45, '#c3cde6'); f.addColorStop(1, '#333a52'); tg.fillStyle = f; tg.beginPath(); tg.arc(cx, cy, r, 0, 7); tg.fill(); };
  for (let i = 0; i < Math.min(big, 9) + box; i++) { const gold = i < Math.min(big, 9), bw = gold ? 25 : 18, bh = gold ? 23 : 15; x -= bw + 3; if (x < w * 0.45) break; for (let j = 0; j < 4; j++) one(x + bw / 8 + j * bw / 4, h - bh - 2, bw / 8); tg.fillStyle = gold ? '#f5b61f' : '#d8344f'; tg.fillRect(x, h - bh - 1, bw, bh); tg.fillStyle = 'rgba(0,0,0,.25)'; tg.fillRect(x, h - 6, bw, 5); if (gold) { tg.fillStyle = '#2b1400'; tg.font = '800 9px Arial'; tg.textAlign = 'center'; tg.fillText('1000', x + bw / 2, h - 9); } }
  const per = Math.max(8, Math.floor(Math.min(w * 0.42, 260) / (r * 2))); for (let i = 0; i < n; i++) { const row = Math.floor(i / per); one(r + 2 + (i % per) * r * 2 + (row % 2) * r, h - r - 2 - row * r * 1.75, r); }
}

const c = $('c'), sideOf = e => { const r = c.getBoundingClientRect(); return e.clientX - r.left < r.width / 2 ? 0 : 1; }, ptr = new Map();
const where = e => { P.cx = e.clientX; P.cy = e.clientY; const [x, y] = flat.floor(e.clientX, e.clientY); if (Number.isFinite(x + y)) { P.x = x; P.y = y; } };
c.addEventListener('pointerdown', e => { if (mine()) return; try { c.setPointerCapture(e.pointerId); } catch {} const s = sideOf(e); ptr.set(e.pointerId, s); P[s ? 'r' : 'l'] = (P[s ? 'r' : 'l'] ?? 0) + 1; where(e); P.sx = e.clientX; P.sy = e.clientY; P.side = s; P.down = P.hit = true; e.preventDefault(); });
c.addEventListener('pointermove', e => { if (solo || run.game) { where(e); if (ptr.has(e.pointerId)) P.side = sideOf(e); } });
for (const t of ['pointerup', 'pointercancel']) c.addEventListener(t, e => { const s = ptr.get(e.pointerId); if (s === undefined) return; ptr.delete(e.pointerId); P[s ? 'r' : 'l']--; if (!ptr.size) { P.down = false; P.let = true; } });
const go = on => { if (on) { if (mine()) return; holding = true; charge = 0; } else if (holding) { holding = false; power = charge < 0.12 ? 0.62 : charge; if (run.phase === 'play') run.fire(power); } };
$('fire').addEventListener('pointerdown', e => { e.preventDefault(); go(true); }); for (const t of ['pointerup', 'pointercancel', 'pointerleave']) $('fire').addEventListener(t, () => go(false));
const MAP = { ArrowLeft: 'l', KeyZ: 'l', KeyA: 'l', ArrowRight: 'r', KeyX: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', Space: 'f' }; let seen = true;
addEventListener('keydown', e => { const k = MAP[e.code]; if (!k || !seen || e.metaKey || e.ctrlKey || e.altKey) return; if (e.target.closest?.('button') && k === 'f' && e.target.id !== 'fire') return; e.preventDefault(); if (e.repeat) return; if (mine()) return; keys.add(k); if (k === 'f') go(true); });
addEventListener('keyup', e => { const k = MAP[e.code]; if (!k) return; keys.delete(k); if (k === 'f') go(false); }); addEventListener('blur', () => { keys.clear(); go(false); });
new IntersectionObserver(q => { seen = q.at(-1).isIntersecting; }).observe(c);

const chips = (el, list, f) => { for (const [v, label, attr, dot] of list) { const b = document.createElement('button'); b.dataset[attr] = v; if (dot) { const i = document.createElement('i'); i.style.background = dot; b.append(i); } b.append(label); b.onclick = () => f(v); el.append(b); } }, up = () => $('stage').scrollIntoView({ block: 'nearest' });
chips($('tables'), TABLES.map((t, i) => [i, t.name, 't']), i => { start(i); up(); }); chips($('games'), GAMES.map((G, i) => [i, G.title, 'g']), i => { play(i); up(); });
chips($('kinds'), [...Object.keys(BALLS).map(k => [k, BALLS[k].name, 'k', KIND[k]]), ['mix', 'ONE OF EACH', 'k', 'conic-gradient(#ff6a2a,#ffc52e,#a8f4ff,#5ab4ff,#ffd9ec,#ff6a2a)']], k => { S.kind = k; start(S.at); }); chips($('cams'), [['iso', 'Isometric', 'c'], ['auto', 'Moving', 'c'], ['table', 'Straight on', 'c']], k => { S.cam = k; mark(); });
document.querySelectorAll('[data-try]').forEach(b => { b.onclick = () => { const [a, i] = b.dataset.try.split('-'); a === 't' ? start(+i) : play(+i); $('stage').scrollIntoView({ behavior: flat.calm ? 'auto' : 'smooth', block: 'start' }); }; });
// the plans of the tables, drawn and written
$('plans').append(...PLANS.map((p, i) => { const a = document.createElement('article'), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; }; a.id = p.name.toLowerCase().replace(/ /g, '-'); const pic = el('div', 'map'); pic.innerHTML = map(i); const w = el('div', 'words'), ol = el('ol'); w.append(el('h3', '', p.name), el('p', 'lead', p.line), ol); for (const [n, k, t] of p.goals) { const li = el('li'), h = el('b', '', n), g = el('span', `k ${k}`, SKILL[k]); li.append(h, g, el('p', '', t)); ol.append(li); } const dl = el('dl'); for (const [k, v] of [['Multiball', p.lock], [p.end[0], p.end[1]], ['Jackpot game', p.game[0].toUpperCase() + p.game.slice(1) + '.']]) dl.append(el('dt', '', k), el('dd', '', v)); w.append(dl); if (!i) { const b = el('button', '', 'Play Jaws'); b.onclick = () => { start(0); up(); }; w.append(b); } a.append(pic, w); return a; }));
start(0, true); requestAnimationFrame(frame);
window.__plan = { S, flat, step(dt) { hand(run, st.miss ? st : Object.assign(st, { miss: 0.12, lag: 0.03, stream: 3, rnd })); run.update(dt); for (const e of run.drain()) heard(e); }, start, play, get run() { return run; }, get solo() { return solo; }, P, keys };
