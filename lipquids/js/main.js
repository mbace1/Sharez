// Lipquids: the loop, the hands, the glass and the pages. The rules are js/run.js; the
// river, the rider and the sound are handed one object a frame (DESIGN.md) and only read it.
import { createWorld } from './world.js?v=3';
import { createCast } from './cast.js?v=3';
import { createCourse } from './course.js?v=2';
import { rumble } from '../../lib/rumble.js';
import { createSound } from './sound.js?v=3';
import { place, laneOf, depthOf, K, narrow } from './space.js?v=3';
import { createRun, step, copy, drinkOf, DRINKS, FRUIT, GAP, SOLID, PLACES, TRICKS, FLIP, STAY } from './run.js?v=2';

export const VERSION = 'v11';
const $ = id => document.getElementById(id), body = document.body;
const get = (k, d = '') => { try { return localStorage.getItem(k) ?? d; } catch { return d; } }, put = (k, v) => { try { localStorage.setItem(k, v); } catch { /* */ } };
const args = new URLSearchParams(location.search), asked = args.get('q');
let quality = asked === 'low' || asked === 'high' ? asked : 'high';

narrow(.84);
const world = createWorld({ canvas: $('gl'), quality }), cast = createCast({ scene: world.scene, quality }), course = createCourse({ cast });
let sound; try { sound = createSound(); } catch (e) { console.warn('[lipquids] no sound', e); }

let R = null, mode = 'title', held = false, travel = 0, t = 0, last = 0, acc = 0, via = matchMedia('(pointer: coarse)').matches ? 'touch' : 'key', overAt = 0, freeze = 0, slow = 0, runs = +get('lipquids.runs', 0), best = +get('lipquids.run', 0), farthest = +get('lipquids.far', 0);
const taught = new Set(), pending = [], heardOnly = [];
const press = { left: 0, right: 0, up: 0, down: 0 }, down = new Set(); let thumbDown = false, padDown = false;

// ── what the picture is handed ──
const S = { mode, t: 0, dt: 0, wave: 1, speed: .16, travel: 0, rows: Array.from({ length: 31 }, () => ({ depth: 0, heights: new Array(9).fill(0) })), things: [], player: { lane: 4, up: 0, vz: 0, onGround: true, floating: false, input: 0, invuln: 0, boosting: false }, mult: 1, chain: 0, suds: 0, events: [], quality, want: [0, 0, 0], fly: false, marks: [], place: 0, beyond: 0, gate: null, fresh: 0 };
function rows() {              // a low swell, tied to the water
  const gap = .036, off = travel % gap, n0 = Math.floor(travel / gap);
  for (let i = 0; i < 31; i++) { const r = S.rows[i]; r.depth = i * gap + off; const k = n0 - i; for (let l = 0; l < 9; l++) r.heights[l] = .035 + .022 * Math.sin(k * .9 + l * .8) + .016 * Math.sin(k * .37 - l * 1.3); }
}
function hand(dt) {
  S.mode = mode; S.t = t; S.dt = dt; S.quality = quality; S.travel = travel; S.things.length = 0; rows();
  if (R) {
    const P = S.player, was = P.lane; P.lane = laneOf(R.x); P.input = Math.max(-1, Math.min(1, (P.lane - was) / Math.max(dt, .004) / 14)); P.up = R.y < 0 ? R.y : R.y; P.vz = R.vy; P.onGround = R.ground && R.drink !== 'cosmo'; P.grind = !!R.rail; P.duck = R.duck; if (R.trick > 0 && !(P.flip >= 0)) P.dir = R.x < R.lane * 2.5 - .05 ? 1 : R.x > R.lane * 2.5 + .05 ? -1 : R.lane < R.from ? -1 : 1; P.flip = R.trick > 0 ? 1 - R.trick / FLIP : -1; P.how = R.how; P.floating = R.drink === 'cosmo'; P.invuln = mode === 'play' && R.hits && R.safe > 0 ? R.safe : 0; P.boosting = R.drink === 'lagoon'; S.fly = R.drink === 'cosmo';
    S.speed = R.v / K; S.wave = 1 + R.place; S.place = R.place; S.beyond = R.place; S.gate = null; for (const th of R.things) if (th.kind === 'gate' && !th.gone) { const z = R.s - th.at; if (z < 0) { S.beyond = th.place; if (z > -122) S.gate = { z, place: th.place }; } else if (z < 16) S.gate = { z, place: th.place }; } S.mult = Math.min(8, R.mult); S.chain = R.run; S.suds = R.glass.length / 3;
    for (let c = 0; c < 3; c++) S.want[c] = R.glass.length === 2 && drinkOf([...R.glass, c]) !== 'shot' ? 1 : 0;
    for (const th of R.things) { const z = R.s - th.at; if (z < -60 || th.gone) continue; const lane = laneOf(th.px ?? th.lane * 2.5), depth = depthOf(z);
      if (th.kind === 'spike') S.things.push({ id: th.id, kind: 'spike', lane, depth, up: 0, size: 1.35 }); else if (th.kind === 'grime') S.things.push({ id: th.id, kind: 'crawler', lane, depth, up: 0, phase: t * 6 + th.id, size: 1.5 }); else if (th.kind === 'fizz') S.things.push({ id: th.id, kind: 'orb', lane, depth, up: th.y - .72, size: .42 }); }
  } else { S.speed = .13; S.wave = 1; S.place = S.beyond = 0; S.gate = null; S.player.flip = -1; S.player.grind = S.player.duck = false; S.fly = false; S.player.lane = 4; S.player.up = 0; S.player.onGround = true; S.player.input = 0; S.player.floating = S.player.boosting = false; S.want.fill(0); }
}

// ── words over the picture ──
const pops = $('pops'), banner = $('banner'), free = []; let P3 = null; const v3 = { x: 0, y: 0, z: 0 };
function pop(text, cls, up = 1.6) {
  if (pops.childElementCount > 6) return; P3 ||= world.camera.position.clone(); place(v3, laneOf(R ? R.x : 0), .88, (R ? R.y : 0) + up); P3.set(v3.x, v3.y, v3.z).project(world.camera);
  const n = free.pop() || document.createElement('b'); n.className = cls; n.textContent = text; n.style.left = `${Math.max(12, Math.min(88, (P3.x * .5 + .5) * 100))}%`; n.style.top = `${Math.max(18, Math.min(78, (-P3.y * .5 + .5) * 100))}%`; pops.append(n); n.onanimationend = () => { n.remove(); free.push(n); };
}
function shout(text, small = '', cls = '') { banner.innerHTML = ''; const a = document.createElement('b'), b = document.createElement('span'); a.textContent = text; b.textContent = small; banner.append(a, b); banner.className = ''; void banner.offsetWidth; banner.className = 'go ' + cls; }

const ICON = [
  '<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="#2fb81f"/><circle cx="16" cy="16" r="11.5" fill="#f6ffd8"/><g fill="#a6f52c">' + [0, 60, 120, 180, 240, 300].map(a => `<path transform="rotate(${a} 16 16)" d="M16 14 L12.4 6.6 Q16 4.6 19.6 6.6Z"/>`).join('') + '</g></svg>',
  '<svg viewBox="0 0 32 32"><path d="M9 20Q12 8 20 4M22 20Q22 10 20 4" fill="none" stroke="#58d63a" stroke-width="2.4"/><circle cx="9.5" cy="22" r="7.5" fill="#ff2350"/><circle cx="22.5" cy="23" r="7.5" fill="#ff2350"/><circle cx="7" cy="19.5" r="1.9" fill="#fff"/><circle cx="20" cy="20.5" r="1.9" fill="#fff"/></svg>',
  '<svg viewBox="0 0 32 32"><path d="M16 3 28 9V22L16 29 4 22V9Z" fill="#4fc4ff"/><path d="M16 3 28 9 16 15 4 9Z" fill="#dffaff"/><path d="M8 14v5" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></svg>'];
const slots = [...document.querySelectorAll('#glass i')], next = $('next'), HUD = {};
const lineEl = $('line'), num = v => Math.floor(v).toLocaleString('en-US').replace(/,/g, ' '); const text = (id, v) => { if (HUD[id] !== v) { HUD[id] = v; $(id).textContent = v; } };
function hud() {
  text('score', num(R.score)); text('mult', '×' + R.mult * (R.drink === 'house' ? 2 : 1));
  const g = R.glass.join(''); if (HUD.g !== g) { HUD.g = g; slots.forEach((n, i) => { const c = R.glass[i]; n.className = c === undefined ? '' : 'f' + c; n.innerHTML = c === undefined ? '' : ICON[c]; });
    next.innerHTML = R.glass.length === 2 ? [0, 1, 2].filter(c => drinkOf([...R.glass, c]) !== 'shot').map(c => `${ICON[c]}<span>${DRINKS[drinkOf([...R.glass, c])].name}</span>`).join('') : ''; }
  // the line: what it is worth now, and it is not yours until you come down
  const ln = R.n > 1 || R.n && R.rail ? R.n : 0; if (HUD.ln !== ln) { HUD.ln = ln; if (ln) { if (lineEl.className !== 'on') lineEl.className = 'on'; $('lx').textContent = '×' + ln; } else if (lineEl.className === 'on') lineEl.className = ''; } if (ln) text('lp', num(Math.round(R.pts) * R.mult * (R.drink === 'house' ? 2 : 1)));
  const d = R.drink || ''; if (HUD.d !== d) { HUD.d = d; body.dataset.drink = d; text('power', d ? DRINKS[d].name : ''); } if (d) $('left').style.width = `${Math.max(0, R.left / DRINKS[d].time * 100)}%`;
  const near = Math.max(0, Math.min(1, 1 - R.gap / GAP)), nq = Math.round(near * 60); if (HUD.n !== nq) { HUD.n = nq; $('man').style.left = `${nq / 60 * 74}%`; body.classList.toggle('close', R.gap < 1.05 && mode === 'play'); }
}

// ── somebody's first runs are told once what each thing wants, just before it does ──
const HOW = { touch: { up: 'SWIPE UP', down: 'SWIPE DOWN', side: 'SWIPE SIDEWAYS' }, key: { up: '↑ JUMP', down: '↓ DIVE', side: '← → MOVE' }, pad: { up: 'A · JUMP', down: 'B · DIVE', side: 'STICK · MOVE' } };
function teach() {
  if (runs > 5) return;
  if (!taught.has('flip') && R.lesson >= 4 && !R.ground && R.vy > 6 && !R.trick && !R.drink) { taught.add('flip'); return shout({ touch: 'SWIPE UP AGAIN', key: '↑ AGAIN', pad: 'A AGAIN' }[via], 'in the air: a flip', 'low'); }
  if (!taught.has('rail')) for (const th of R.things) if (th.kind === 'rail' && th.lane === R.lane && th.at - R.s < R.v * .75 && th.at - R.s > 2 && !R.drink) { taught.add('rail'); return shout(HOW[via].up, 'land on the rail', 'low'); }
  if (runs > 3) return; for (const th of R.things) { const d = th.at - R.s; if (!SOLID[th.kind] || d < 5 || d > R.v * 1.05 || th.lane !== R.lane || R.drink) continue; const all = th.wide === 3 || R.things.filter(o => o.kind === th.kind && Math.abs(o.at - th.at) < .2).length === 3;
    const w = th.kind === 'beam' ? 'down' : all || th.kind === 'grime' ? 'up' : 'side'; if (taught.has(w)) continue; taught.add(w); shout(HOW[via][w], { up: th.kind === 'grime' ? 'land on it' : 'over the glass', down: 'under the towel', side: 'round it' }[w], 'low'); return; }
}

const TRICKS_FREE = 5; let newFar = false;
const LAND = { hit: 'hurt', over: 'over', jump: 'jump', land: 'land', fizz: 'collect', fruit: 'lit', stomp: 'stomp', drink: 'cheer', dive: 'dive', near: 'near' };
function heard() {
  for (const e of R.events) {
    { const f = FEEL[e.type]?.(e); if (f) rumble.play(...f); }
    if (['trick', 'grind', 'bank', 'flip'].includes(e.type)) S.events.push({ ...e, lane: laneOf(R.x) });
    if (e.type === 'trick' && (e.n > 1 || e.how !== 'shelf')) { const el = $('lt'); el.textContent = TRICKS[e.how].name; el.className = ''; void el.offsetWidth; el.className = 'go'; }
    if (e.type === 'bank' && e.n > 1) { $('lp').textContent = num(e.points); HUD.lp = ''; lineEl.className = 'banked'; HUD.ln = 0; buzz(20); }
    if (e.type === 'house') shout('ON THE HOUSE', `a line of ${TRICKS_FREE}: here is your ${FRUIT[e.c]}`, 'd-house low');
    if (e.type === 'spill') { if (e.n > 1) { lineEl.className = 'spilled'; HUD.ln = 0; } if (e.why === 'sloppy') { S.events.push({ type: 'sloppy', lane: laneOf(R.x) }); pop('SLOPPY', 'bad'); } }
    if (e.type === 'place') { const again = Math.floor(e.place / PLACES.length); shout(PLACES[e.place % PLACES.length].name, again ? `round ${again + 1}: ${PLACES[e.place % PLACES.length].about}` : PLACES[e.place % PLACES.length].about, 'place'); if (e.place > farthest) { farthest = e.place; put('lipquids.far', farthest); newFar = true; } }
    const y = LAND[e.type]; if (e.type === 'fruit' || e.type === 'drink') heardOnly.push({ type: e.type === 'fruit' ? 'lit' : e.drink === 'shot' ? 'full' : 'wash', lane: laneOf(R.x) }); if (y && e.type !== 'fruit' && !(e.type === 'hit' && R.over)) S.events.push({ type: y, lane: laneOf(e.px ?? R.x), depth: .88, up: R.y, kind: { spike: 'spike', grime: 'crawler' }[e.kind], points: e.points, big: e.hard || e.top });
    if (e.type === 'smash') { S.events.push(e); S.events.push({ type: 'stomp', lane: laneOf(R.x), depth: .88, up: R.y, points: e.points }); }
    if (e.type === 'fruit') { cast.burst('orb', R.x, R.y + .8, -.3); buzz(8); }
    if (e.type === 'stomp') pop(`+${e.points}`, 'wash'); if (e.type === 'near') pop('close!', 'near');
    if (e.type === 'drink') { shout(DRINKS[e.drink].name, DRINKS[e.drink].say, 'd-' + e.drink); pop(`+${e.points}`, 'wash', 2.4); freeze = .07; buzz(30); }
    if (e.type === 'hit') { freeze = .1; buzz(e.soft ? 30 : 70); shout(e.soft ? 'BUMP' : R.gap < 1.05 ? "HE'S ON YOU" : 'OOF', e.lost !== undefined ? `spilled the ${FRUIT[e.lost]}` : '', 'low bad'); }
    if (e.type === 'saved') { shout('SAVED BY THE HOUSE', '', 'low'); freeze = .08; }
    if (['hit', 'fruit', 'stomp', 'land', 'drink', 'over'].includes(e.type)) world.punch({ hit: 'hurt', fruit: 'lit', drink: 'boost' }[e.type] || e.type);
    if (e.type === 'over') finish(e);
  }
}
const buzz = ms => { if (via === 'touch' && navigator.vibrate) navigator.vibrate(ms); };

// ── the pages: title, held, thrown out ──
const page = $('overlay'), title = $('big'), sub = $('sub'), tag = $('tag'), play = $('play'), again = $('again'), menu = $('menu'), stats = $('stats');
function show(which) {
  page.className = which ? 'show ' + which : ''; if (!which) return; title.innerHTML = which === 'title' ? '<span>LIP</span><span>QUIDS</span>' : which === 'held' ? 'ON HOLD' : 'THROWN OUT';
  tag.textContent = which === 'title' ? 'Surf the bar. Mix as you ride. Don\'t meet the man with the mop.' : which === 'held' ? '' : R.score >= best && R.score > 500 ? 'Your best night yet' : `Best ${Math.floor(best).toLocaleString('en-US')}`;
  sub.textContent = which === 'over' ? Math.floor(R.score).toLocaleString('en-US') : ''; stats.textContent = which === 'over' ? `${Math.round(R.s)} m · ${R.drinks} ${R.drinks === 1 ? 'drink' : 'drinks'}${R.bestLine ? ` · best line ${num(R.bestLine)}` : ''}` : '';
  $('trip').innerHTML = which === 'over' ? PLACES.map((q, i) => `<i class="${i < R.place + 1 ? 'been' : ''}">${i <= Math.max(R.place, farthest) ? q.name : '?'}</i>`).join('') + `<p>${newFar ? 'Farther than ever. ' : ''}${Math.max(1, Math.round(R.gateAt - R.t))} s more to ${PLACES[(R.place + 1) % PLACES.length].name}</p>` : '';
  play.textContent = which === 'held' ? 'GO ON' : which === 'over' ? 'AGAIN' : 'PLAY'; again.hidden = which !== 'held'; menu.hidden = which === 'title'; pick = 0; mark();
}
let pick = 0; const buttons = () => [play, again, menu, $('xmas')].filter(b => !b.hidden && b.offsetParent);
function mark() { for (const b of page.querySelectorAll('.on')) b.classList.remove('on'); if (via !== 'touch') buttons()[pick]?.classList.add('on'); }
function start(seed, only) { sound?.unlock(); R = createRun(Number(seed) || (Math.random() * 1e9) | 0, only); mode = 'play'; held = false; newFar = false; S.fresh++; lineEl.className = ''; HUD.ln = 0; travel = 0; acc = 0; freeze = 0; taught.clear(); for (const k in press) press[k] = 0; for (const k in HUD) delete HUD[k]; show(''); body.classList.remove('held'); hud(); pending.push({ type: 'start', via }); shout('HAPPY HOUR', 'three alike, or one of each'); sound?.duck(false); }
function finish(e) { mode = 'over'; overAt = t; runs++; put('lipquids.runs', runs); body.classList.remove('close'); banner.className = ''; setTimeout(() => { if (mode === 'over') { show('over'); if (R.score > best) { best = Math.floor(R.score); put('lipquids.run', best); } } }, 1250); }
function hold(on) { if (mode !== 'play' || held === on) return; held = on; body.classList.toggle('held', on); show(on ? 'held' : ''); sound?.duck(on); last = 0; if (!on) { R.safe = Math.max(R.safe, 1); for (const k in press) press[k] = 0; } }
function toTitle() { mode = 'title'; R = null; S.fresh++; lineEl.className = ''; held = false; body.classList.remove('held', 'close'); body.dataset.drink = ''; show('title'); sound?.duck(false); }
function ok() { if (page.className === '') return; if (mode === 'over' && t - overAt < 1.3) return; const b = buttons()[pick] || play; b.click(); }
play.addEventListener('click', () => { if (mode === 'play' && held) hold(false); else start(); }); again.addEventListener('click', () => start()); menu.addEventListener('click', toTitle); $('pause').addEventListener('click', () => hold(true));

// ── hands: keys, a thumb, a pad ──
const KEY = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', Space: 'up', ArrowDown: 'down', KeyS: 'down' };
const riding = () => mode === 'play' && !held;
function ask(k) { if (riding()) press[k] = 1; else if (page.className) { if (k === 'left' || k === 'up') pick = Math.max(0, pick - 1); else pick = Math.min(buttons().length - 1, pick + 1); mark(); } }
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.repeat) { if (KEY[e.code]) e.preventDefault(); return; } via = 'key'; down.add(e.code);
  if (e.code === 'KeyM') return mute(); if (e.code === 'KeyP' || e.code === 'Escape') return hold(!held); if (e.code === 'KeyR' && mode !== 'title') return start();
  if (!riding() && (e.code === 'Space' || e.code === 'Enter')) { if (document.activeElement?.tagName === 'A') return; e.preventDefault(); return ok(); }
  if (KEY[e.code]) { e.preventDefault(); ask(KEY[e.code]); }
});
addEventListener('keyup', e => down.delete(e.code)); addEventListener('blur', () => { down.clear(); thumbDown = false; }); document.addEventListener('visibilitychange', () => { if (document.hidden) hold(true); });
// the move counts the moment the thumb has gone far enough, and one long wiggle is many moves
const pad_ = $('c'), touches = new Map();
const onT = e => { e.preventDefault(); via = 'touch'; for (const q of e.changedTouches) touches.set(q.identifier, { x: q.clientX, y: q.clientY }); };
const onM = e => { e.preventDefault(); for (const q of e.changedTouches) { const o = touches.get(q.identifier); if (!o) continue; const dx = q.clientX - o.x, dy = q.clientY - o.y, far = Math.max(22, Math.min(innerWidth, 500) * .055); if (Math.max(Math.abs(dx), Math.abs(dy)) < far) continue; const k = Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 'right' : 'left' : dy > 0 ? 'down' : 'up';
  if (k !== o.k || Math.hypot(dx, dy) > far * 2.6) { if (riding()) press[k] = 1; thumbDown = k === 'down'; o.k = k; } o.x = q.clientX; o.y = q.clientY; } };
const onE = e => { e.preventDefault(); for (const q of e.changedTouches) touches.delete(q.identifier); if (!touches.size) thumbDown = false; };
pad_.addEventListener('touchstart', onT, { passive: false }); pad_.addEventListener('touchmove', onM, { passive: false }); pad_.addEventListener('touchend', onE, { passive: false }); pad_.addEventListener('touchcancel', onE, { passive: false });
const PAD = {}; function pads() {
  let g = null; for (const p of navigator.getGamepads?.() || []) if (p && p.connected) { g = p; break; } if (!g) { padDown = false; return; }
  const b = i => !!g.buttons[i]?.pressed, x = g.axes[0] || 0, y = g.axes[1] || 0, now = { left: b(14) || x < -.55, right: b(15) || x > .55, up: b(12) || y < -.65, down: b(13) || y > .65, a: b(0), b: b(1), start: b(9) };
  for (const k in now) if (now[k] && !PAD[k]) { via = 'pad'; if (k === 'start') { PAD.t = performance.now(); } else if (riding()) { if (k === 'a') press.up = 1; else if (k === 'b') press.down = 1; else press[k] = 1; } else if (k === 'a') ok(); else if (k === 'b') { if (held) hold(false); } else ask(k); }
  if (!now.start && PAD.start && performance.now() - PAD.t < 600) { if (mode === 'play') hold(!held); else ok(); } const hold_ = PAD.t; Object.assign(PAD, now); PAD.t = hold_; padDown = now.down || now.b;
}
const button = $('sound'); let muted = !!get('lipquids.muted'); const setMuted = m => { muted = m; sound?.setMuted(m); put('lipquids.muted', m ? '1' : ''); button.setAttribute('aria-pressed', String(!m)); button.textContent = m ? '♪ off' : '♪ on'; }, mute = () => setMuted(!muted); setMuted(muted); button.addEventListener('click', mute); rumble.button(button);

// ── in the hands ── what you hear, and under it the river: fine and quick, heavier up on the rails
const FEEL = {
  jump: () => ['lift', .9], land: e => [e.hard ? 'hit' : 'thud', e.top ? .6 : .9], dive: () => ['swish', 1.2], steer: () => ['tick', .7], fruit: () => ['tick', 1.1], drink: () => ['good', 1.2], dry: () => ['soft'],
  fizz: () => ['swish'], flip: () => ['swish', 1.1], trick: e => ['tap', .8 + Math.min(.6, (e.n || 0) * .1)], bank: e => ['good', .8 + Math.min(.6, (e.n || 0) * .08)], spill: () => ['thud', .8], grind: () => ['clash', .8], rise: () => ['lift', 1.2],
  near: () => ['swish', .9], smash: () => ['hit', 1.1], stomp: () => ['hit'], saved: () => ['heavy', .8], hit: e => ['hurt', e.soft ? .7 : 1.2], place: () => ['rise', .7], house: () => ['good', .8], over: () => ['lose', 1.1],
};
function hands() {
  if (mode === 'play' && R) rumble.bed(R.rail ? .2 : 0, R.rail ? .26 : R.ground ? .06 : 0);
}

// ── the clock ──
const STEP = 1 / 120, none = {};
function pace(dt) { if (asked || quality === 'low' || document.hidden || t < 1) return; slow = slow * .96 + (dt > .024 ? .04 : 0); if (slow > .7) { quality = 'low'; world.setQuality('low'); cast.setQuality('low'); resize(); } }
function advance(dt) {
  t += dt; S.events.length = 0; if (pending.length) { S.events.push(...pending); pending.length = 0; }
  if (mode === 'play' && !held) {
    if (freeze > 0) { freeze -= dt; } else {
      acc += dt; const hold_ = thumbDown || padDown || down.has('ArrowDown') || down.has('KeyS'); let first = true;
      while (acc >= STEP && mode === 'play') { acc -= STEP; const was = R.s; step(R, STEP, first ? { ...press, hold: hold_ } : hold_ ? { hold: true } : none); if (first) { for (const k in press) press[k] = 0; first = false; } travel += (R.s - was) / K; heard(); }
      if (mode === 'play') { teach(); hud(); }
    }
  } else if (!held) travel += (mode === 'over' ? .02 : .13) * dt;
}

function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.05, last ? (now - last) / 1000 : .016); last = now; pads(); pace(dt);
  if (held) { world.render(); return; } advance(dt); hand(freeze > 0 ? dt * .15 : dt); hands(); course.update(S, R); world.update(S); cast.update(S); sound?.update(heardOnly.length ? { ...S, events: S.events.concat(heardOnly) } : S); heardOnly.length = 0; world.render();
}
const resize = () => world.resize(innerWidth, innerHeight); addEventListener('resize', resize); resize();
$('gl').addEventListener('webglcontextlost', e => { e.preventDefault(); location.reload(); });
$('build').textContent = 'BUILD ' + VERSION; show('title'); body.classList.add('ready'); requestAnimationFrame(frame);
window.__lip = { get R() { return R; }, S, world, cast, course, start, hold, get mode() { return mode; }, get quality() { return quality; }, step, copy, press, sound };
