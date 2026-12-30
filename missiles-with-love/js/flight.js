// MISSILES WITH LOVE, the flight: what is on the screen and what your thumbs do. The rules
// are in flysim.js, the country in world.js, the weather in layers.js, the radio in radio.js.
import { createInput } from '../../lib/input.js';
import { run } from '../../lib/loop.js';
import { touch, goFull, keepAwake, buzz, createPacer } from '../../lib/phone.js';
import MAP from './map.js?v=1';
import { createFlight, fly, pilot, nearest, at, ground, tree, WOOD, CLOCK } from './flysim.js?v=1';
import { LAYERS, ORDER } from './layers.js?v=1';
import { createRenderer, createWorld } from './world.js?v=1';
import { face } from './draw.js?v=1';
import { createSound } from './sound.js?v=3';
import { CUES, createRadio, nextLine, clearance, APOLOGY } from './radio.js?v=1';

const $ = (id) => document.getElementById(id), fg = $('face').getContext('2d'), mg = $('map').getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)'), snd = createSound({ cues: CUES, dir: '../audio/radio/' }), input = createInput();
const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(`missilesLove.${k}`); localStorage.setItem(`missilesLove.${k}`, v); } catch { /* private mode */ } return null; };
const q = new URLSearchParams(location.search), R = createRenderer($('c'));

let mode = 'title', F = null, W = null, layer = ORDER.includes(q.get('layer')) ? q.get('layer') : ORDER.includes(store('layer')) ? store('layer') : 'summer', T = 0, call = null, wait = 0, heard = [], radio = null, stop = 0, overAt = 0, down = 0, step = 0, next = null, number = Math.max(7, +store('number') || 7), near = 0, beat = 0, waved = 0, nose = false, flip = store('flip') === '1', free = 0, hint = '', scale = 1, replied = false;

// ── the glass and the country ──
const fit = () => { if (W) W.size(innerWidth, innerHeight, Math.min(devicePixelRatio || 1, 2) * scale); };
addEventListener('resize', fit);
function country(l) {
  layer = l; F = createFlight({ layer }); if (W) W.dispose(); W = createWorld(R, layer, F.places); W.thunder = (far) => { if (mode === 'play') snd.thunder(far); }; W.nose(false); W.map(1, true); fit(); drawMap();
}
/** the title is the map, with the next one on its pad */
function idle() { F = createFlight({ layer }); W.reset(); W.nose(false); W.map(1, true); next = null; $('launch').textContent = 'LAUNCH'; $('number').textContent = `MISSILE ${number}`; }
function pickSky(l) { if (l !== layer) { country(l); store('layer', l); } idle(); for (const b of $('skies').children) b.setAttribute('aria-pressed', b.dataset.l === l); const best = +store(`fly.${l}`) || 0; $('best').textContent = best ? `${LAYERS[l].line}  Best ${best}` : LAYERS[l].line; }
for (const l of ORDER) { const b = document.createElement('button'); b.type = 'button'; b.dataset.l = l; b.textContent = LAYERS[l].name; b.onclick = () => pickSky(l); $('skies').append(b); }

// ── the words printed on the big map ──
const WORDS = [['RUSSIA', 33.4, 62.9, 'ru'], ['FINLAND', 28.1, 62.75, 'fi'], ['LADOGA', 31.6, 60.35, 'la'], ['EUROPE', 23.2, 59.15, 'eu'], ['SWEDEN', 18.2, 62.9, 'se']].map(([t, lon, lat, c]) => { const e = document.createElement('span'), [x, z] = at(lon, lat); e.className = c; e.textContent = t; $('words').append(e); return { e, x, z }; });
function print() { const m = W.mapped, on = m > 0.55; $('words').hidden = !on; if (!on) return; $('words').style.opacity = Math.min(1, (m - 0.55) * 3); for (const w of WORDS) { const p = W.spot(w.x, 0, w.z); w.e.hidden = !p; if (p) w.e.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -50%)`; } }

// ── the little map ──
const MX = (lon) => (lon - 18.6) / 14.6 * 184, MY = (lat) => (70.6 - lat) / 11.6 * 276, inv = ([x0, z0]) => (x, z) => [(27.5 + (x - x0) / (at(28.5, 62)[0] - x0)), 62 - (z - z0) / (at(27.5, 61)[1] - z0)], ll = inv(at(27.5, 62)); let paper = null;
function drawMap() {
  paper = document.createElement('canvas'); paper.width = 184; paper.height = 276; const g = paper.getContext('2d'), hex = (c) => `#${c.toString(16).padStart(6, '0')}`, L = LAYERS[layer].look; g.fillStyle = hex(L.sea); g.fillRect(0, 0, 184, 276);
  const lay = (rings, c) => { g.fillStyle = hex(c); for (const r of rings) { g.beginPath(); for (let i = 0; i < r.length; i += 2) g.lineTo(MX(r[i]), MY(r[i + 1])); g.fill(); } };
  for (const n of ['Norway', 'Sweden', 'Estonia']) lay(MAP[n] || [], L.other); lay(MAP.Russia, L.russia); lay(MAP.Finland, L.land); lay(MAP.lakes, L.lake);
}
const DOT = { sauna: '#ff5c8a', depot: '#ffb52e', camp: '#3f7fe0', fisher: '#1c98aa' };
function map() {
  mg.drawImage(paper, 0, 0); for (const s of F.places) { const [a, b] = ll(s.x, s.z), x = MX(a), y = MY(b); mg.fillStyle = '#14212e'; mg.beginPath(); mg.arc(x, y, s.got ? 4 : 8, 0, 7); mg.fill(); mg.fillStyle = s.got ? '#fff' : DOT[s.kind]; mg.beginPath(); mg.arc(x, y, s.got ? 2.5 : 5.5, 0, 7); mg.fill(); }
  const [a, b] = ll(F.x, F.z); mg.save(); mg.translate(Math.max(8, Math.min(176, MX(a))), Math.max(8, Math.min(268, MY(b)))); mg.rotate(F.h); mg.beginPath(); mg.moveTo(0, -15); mg.lineTo(10, 11); mg.lineTo(0, 5); mg.lineTo(-10, 11); mg.closePath(); mg.fillStyle = '#d93a2b'; mg.strokeStyle = '#fff'; mg.lineWidth = 4; mg.stroke(); mg.fill(); mg.restore();
}

// ── the radio ──
function say(k) { const c = CUES[k]; call = { k, who: c.who, t: 0, cue: -1, end: c.t }; snd.say(k); $('call').className = c.who === 'fi' ? 'on fi' : 'on'; $('who').textContent = c.who === 'fi' ? 'FINLAND' : 'CONTROL'; $('say').textContent = ''; }
function nobody() { call = { who: 'none', t: 0, end: 1.7 }; $('call').className = 'on'; $('who').textContent = 'CONTROL'; $('say').textContent = '. . .'; }
function snow() { const g = fg; for (let y = 0; y < 168; y += 7) for (let x = 0; x < 168; x += 7) { const v = 30 + Math.random() * 90 | 0; g.fillStyle = `rgb(${v},${v + 12},${v + 22})`; g.fillRect(x, y, 7, 7); } }
function talk(dt) {
  if (call) {
    call.t += dt; let open = 0;
    if (call.k) { const c = CUES[call.k].cues; let i = -1; while (i + 1 < c.length && c[i + 1][0] <= call.t + 0.06) i++; if (i !== call.cue) { call.cue = i; if (i >= 0) $('say').textContent = c[i][1]; } const m = snd.mouth(); open = m >= 0 ? m : i >= 0 && call.t - c[i][0] < c[i][1].length * 0.06 ? 0.5 + 0.5 * Math.sin(call.t * 23) : 0; face(fg, call.who, T, open); } else snow();
    if (call.t < call.end) return;
    const was = call; call = null; $('call').className = ''; wait = 0.35;
    if (mode !== 'play') return;
    if (was.who === 'fi' && free < APOLOGY && F.mode === 'free') { nobody(); wait = 0.3; }              // he asked. nothing.
    else if (was.k && was.k.startsWith('sorry') && !replied) { replied = true; wait = 0.2; heard.unshift('fiok'); }
    return;
  }
  if (F.mode !== 'free' || (wait -= dt) > 0) return;
  if (heard[0] && CUES[heard[0]]) return say(heard.shift());
  const k = nextLine(radio, free, heard); if (k || free >= APOLOGY) heard.length = 0; if (k) { say(k); if (k.startsWith('sorry')) replied = k !== 'sorry1'; }
}
/** after the clock: it lands, it is quiet, Finland says so, and the next one is cleared */
const AFTER = [
  [0.6, () => snd.quiet(layer)], [1, () => say('fifine')], [5.9, () => say('sorryshort')], [6.5, () => { W.map(1); snd.room(true); snd.air(0); }],
  [7.4, () => { number++; store('number', number); next = createFlight({ layer }); W.next = next; say(clearance(number)); snd.launch(); }],
  [8.9, () => { overAt = T; setMode('over'); if (input.device !== 'touch') $('again').focus(); }],
];
function after(dt) { down += dt; while (step < AFTER.length && down >= AFTER[step][0]) AFTER[step++][1](); if (next && next.t < CLOCK.up + 6) fly(next, dt); }

// ── a flight ──
function start() {
  F = createFlight({ layer }); W.reset(); W.map(1, true); W.nose(nose); radio = createRadio(layer); call = null; heard = []; wait = 0; free = 0; stop = 0; replied = false; down = step = 0; next = null; beat = 0; near = 0; $('pts').className = '';
  setMode('play'); snd.hush(); snd.music(false); snd.room(true); snd.launch(); say(clearance(number)); goFull(); keepAwake(true); tell(''); $('fuel').className = '';
}
function setMode(m) { mode = m; document.body.className = `${m} fly`; $('pause').hidden = m !== 'pause'; $('over').hidden = m !== 'over' || T < overAt; if (m !== 'play') { drag = null; $('knob').hidden = true; held.clear(); } }
function pause() { if (mode !== 'play') return; setMode('pause'); snd.hush(); snd.music(false); snd.air(0); keepAwake(false); if (input.device !== 'touch') $('resume').focus(); }
function resume() { if (mode !== 'pause') return; setMode('play'); snd.music(F.mode === 'free'); keepAwake(true); if (call && call.k) snd.say(call.k, call.t); }
function menu() { snd.hush(); snd.room(false); snd.music(false); snd.air(0); call = null; $('call').className = ''; keepAwake(false); setMode('title'); pickSky(layer); if (input.device !== 'touch') $('launch').focus(); }
function tell(t) { if (t !== hint) { hint = t; $('hint').textContent = t; } }
function pop(a, b = '') { const e = $('pts'); e.className = ''; e.textContent = a; if (b) { const s = document.createElement('small'); s.textContent = b; e.append(s); } void e.offsetWidth; e.className = 'on'; }
const view = () => { nose = !nose; W.nose(nose); };

const DONE = { sauna: ['FLOWERS DELIVERED'], depot: ['THE AMMUNITION IS FLOWERS', 'Free boost'], camp: ['NATO SAW THE FLOWERS'], fisher: ['HE THINKS YOU ARE A PIKE'] };
function happen(e) {
  if (e.type === 'lost') { snd.lost(); buzz([30, 30, 60]); say('line'); }
  else if (e.type === 'free') { tell(input.device === 'pad' ? 'Nobody is flying this. You can.' : touch ? 'Nobody is flying this. Drag.' : 'Nobody is flying this. Arrows.'); }
  else if (e.type === 'place') {
    const s = e.s, i = F.places.indexOf(s), y = ground(s.x, s.z), n = 1 + F.friends; W.bed(i); W.burst(s.x, y + 16, s.z, s.kind === 'depot' ? 90 : 44, s.kind === 'depot' ? 85 : 48); W.burst(F.x, F.y - 4, F.z, 20, 40); W.kick(s.kind === 'depot' ? 1 : 0.45); stop = 0.05; buzz(24); input.rumble(120, 0.4, 0.6);
    if (s.kind === 'depot') { snd.works(); snd.hit(); } else { snd.loved(Math.min(8, F.got)); if (s.kind === 'sauna') snd.steam(); if (s.kind === 'fisher') snd.splash(); } const t = DONE[s.kind]; pop(`${e.pts}`, e.sneak ? 'UNDER THE RADAR, TWICE THE POINTS' : e.low ? 'THROUGH THE WASHING LINE' : `${t[0]}${n > 1 ? ` ×${n}` : ''}`); if (free > APOLOGY) heard.push(s.kind); tell('');
  } else if (e.type === 'heart') { snd.pick(); W.burst(e.h.x, e.h.y, e.h.z, 5, 22); }
  else if (e.type === 'friend') { snd.built(); pop(`×${1 + F.friends}`, 'ANOTHER ONE IS FOLLOWING YOU'); W.burst(e.m.x, e.m.y, e.m.z, 14, 40); heard.push('friend'); }
  else if (e.type === 'tree') { snd.thunk(); W.kick(0.8); W.bang(e.t.x, e.t.y + e.t.h * 0.7, e.t.z, layer === 'snow' ? 0xffffff : 0x5e8f74, 16); buzz([20, 20, 30]); input.rumble(220, 0.9, 0.4); pop('TREE', e.lost ? 'Your friend stopped to look' : ''); }
  else if (e.type === 'seen') { snd.alarm(); pop('NATO SEES YOU', 'Come in lower next time'); }
  else if (e.type === 'sweden') { pop('SWEDEN', 'Nobody informed them'); heard.push('sweden'); }
  else if (e.type === 'edge') pop('THE MAP ENDS HERE', 'Turning round');
  else if (e.type === 'land') { snd.hush(); call = null; $('call').className = ''; snd.music(false); snd.unwind(); $('pts').className = ''; snd.air(0.25, LAYERS[layer].look.fall); tell(''); down = step = 0; W.nose(false); }
  else if (e.type === 'over') {
    snd.settle(); W.burst(F.x, F.y, F.z, 40, 34); const key = `fly.${layer}`, old = +store(key) || 0, best = Math.max(old, F.score); store(key, best); keepAwake(false);
    $('sum').textContent = `Missile ${number} landed softly.\n${F.got === 1 ? 'One place' : F.got || 'No'}${F.got === 1 ? '' : ' places'} got flowers.\nMissile ${number + 1} is cleared for Europe.`; $('pointsum').textContent = `${F.score} points. ${F.score > old && old ? 'A new best.' : `Best ${best}.`}`; $('again').textContent = `LAUNCH MISSILE ${number + 1}`;
  }
}

// ── thumbs: the first one down steers from wherever it lands, a button is a button ──
let drag = null; const held = new Set();
$('c').addEventListener('pointerdown', (e) => { if (mode !== 'play' || drag) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; try { $('c').setPointerCapture(e.pointerId); } catch { /* it is gone already */ } const k = $('knob'); k.hidden = false; k.style.left = `${e.clientX}px`; k.style.top = `${e.clientY}px`; k.firstChild.style.transform = ''; });
addEventListener('pointermove', (e) => { if (!drag || e.pointerId !== drag.id) return; let dx = (e.clientX - drag.x) / 62, dy = (e.clientY - drag.y) / 62; const m = Math.max(1, Math.hypot(dx, dy)); drag.dx = dx / m; drag.dy = dy / m; $('knob').firstChild.style.transform = `translate(${drag.dx * 40}px, ${drag.dy * 40}px)`; });
const up = (e) => { held.delete(e.pointerId); if (!held.size) $('boost').classList.remove('on'); if (drag && e.pointerId === drag.id) { drag = null; $('knob').hidden = true; } }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
$('boost').addEventListener('pointerdown', (e) => { held.add(e.pointerId); $('boost').classList.add('on'); });
$('boost').addEventListener('contextmenu', (e) => e.preventDefault()); $('c').addEventListener('contextmenu', (e) => e.preventDefault());
$('eye').onclick = view; $('launch').onclick = start; $('again').onclick = start; $('restart').onclick = start; $('resume').onclick = resume; $('pauseBtn').onclick = pause; $('menu').onclick = menu; $('quit').onclick = menu;
const mute = () => { snd.sfx.mute(!snd.sfx.muted); $('sound').textContent = snd.sfx.muted ? 'SOUND OFF' : 'SOUND ON'; }; $('sound').onclick = mute; $('sound').textContent = snd.sfx.muted ? 'SOUND OFF' : 'SOUND ON';
const label = () => { $('flip').textContent = flip ? 'DRAG DOWN TO CLIMB' : 'DRAG UP TO CLIMB'; }; $('flip').onclick = () => { flip = !flip; store('flip', flip ? '1' : '0'); label(); }; label();
addEventListener('keydown', (e) => { if (e.repeat) return; if (e.code === 'KeyP' || e.code === 'Escape') mode === 'pause' ? resume() : pause(); if (e.code === 'KeyM') mute(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); }); addEventListener('blur', () => { held.clear(); });
const onButton = () => /^(BUTTON|A)$/.test(document.activeElement.tagName);
function walk(list) { const l = [...document.querySelectorAll(list)].filter((b) => b.getClientRects().length), d = (input.pressed('down') || input.pressed('right') ? 1 : 0) - (input.pressed('up') || input.pressed('left') ? 1 : 0); if (d) { const i = l.indexOf(document.activeElement); l[(i + d + l.length) % l.length].focus(); } if (input.device === 'pad' && input.pressed('a') && onButton()) { document.activeElement.click(); return true; } return false; }

function update(dt) {
  input.update(); T += dt; const go = input.pressed('a') || input.pressed('start');
  if (mode === 'pause') { if (input.pressed('start') && !onButton()) resume(); else if (input.device === 'pad' && input.pressed('start')) resume(); else walk('#pause button'); return; }
  if (mode === 'title') { W.update(F, dt, calm.matches); if (!walk('#title button, #title a') && go && !onButton()) start(); return; }
  if (mode === 'over') { after(dt); talk(dt); W.update(F, dt, calm.matches); if (T > overAt + 0.4 && !walk('#over button') && go && !onButton()) start(); return; }
  if (input.pressed('start')) return pause();
  if (input.pressed('x') || input.pressed('y')) view();
  const s = input.stick(), sy = drag ? drag.dy : s.y, c = { x: drag ? drag.dx : s.x, y: sy * (flip ? 1 : -1), boost: held.size > 0 || input.down('a') || input.down('rt') || input.down('rb') };
  if (stop > 0) stop -= dt; else {
    fly(F, dt, c); for (const e of [...F.events]) happen(e);
    if (F.mode === 'lost' && F.shock < 2.25 && F.shock + dt >= 2.25) { W.map(0); snd.dive(); snd.room(false); } if (F.mode === 'free' && F.t - dt < CLOCK.up + CLOCK.lost) snd.music(true);
    if (F.mode === 'launch' || F.mode === 'lost') { beat += dt; const n = Math.floor(beat / 1.35); if (n !== Math.floor((beat - dt) / 1.35) && F.shock !== 0 || beat === dt) snd.ping(F.mode === 'lost' ? 0.6 : 1); if (Math.floor(beat * 2) !== Math.floor((beat - dt) * 2)) snd.tock(); }
    if (F.mode === 'free') passing(dt);
    if (F.mode === 'free') { free += dt; if (hint && free > 4) tell(''); if (free > 9 && !F.got && !hint) tell('Take flowers to the tall lights'); }
  }
  talk(dt); if (F.mode === 'land' || F.mode === 'over') after(dt); else { snd.tick(1 + F.friends * 2); snd.air(W.mapped > 0.6 ? 0 : F.v / 88, LAYERS[layer].look.fall); }
  W.update(F, dt, calm.matches);
}

/** treetops, roofs and other people's traffic, as they go by */
function passing(dt) {
  if ((near -= dt) > 0) return; const i = Math.floor(F.x / WOOD), j = Math.floor(F.z / WOOD);
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const t = tree(i + a, j + b); if (t && Math.hypot(t.x - F.x, t.z - F.z, Math.max(0, F.y - t.y - t.h)) < 17) { snd.pass(F.boost ? 1.2 : 0.8); near = 0.22; return; } }
  if ((waved -= 0.02) < 0 && F.y < 40) for (const s of F.places) if (s.kind === 'sauna' && s.got && Math.hypot(s.x - F.x, s.z - F.z) > 150 && Math.hypot(s.x - F.x, s.z - F.z) < 170) { snd.horn(); waved = 3; near = 0.3; return; }
}

let drawn = '', lastMap = 0;
function draw() {
  W.draw(); print(); if (mode !== 'play') return;
  const st = `${F.score}|${F.got}|${F.friends}|${F.mode}`; if (st !== drawn) { drawn = st; $('score').textContent = F.score; $('day').textContent = `${F.got} delivered${F.friends ? `, ×${1 + F.friends}` : ''}`; $('hud').className = F.mode === 'free' ? '' : 'launching'; document.body.classList.toggle('held', F.mode !== 'free'); }
  $('fuel').firstChild.style.transform = `scaleX(${F.fuel / CLOCK.free})`; $('fuel').className = F.fuel < 7 ? 'low' : '';
  if (T - lastMap > 0.12 || T < lastMap) { lastMap = T; map(); }
  const n = F.mode === 'free' && nearest(F), m = $('mark'); m.hidden = !n; if (!n) return;
  const d = Math.hypot(n.x - F.x, n.z - F.z), p = W.spot(n.x, ground(n.x, n.z) + 62, n.z), w = innerWidth, h = innerHeight, in_ = p && p.x > 40 && p.x < w - 40 && p.y > 170 && p.y < h * 0.7; let x, y, a = 180;
  if (in_) { x = p.x; y = p.y - 62; } else { const b = Math.atan2(n.x - F.x, F.z - n.z) - F.h, s2 = Math.sin(b), front = Math.cos(b) > 0; x = w / 2 + (s2 > 0 ? 1 : -1) * (w / 2 - 88) * (front ? Math.min(1, Math.abs(s2) * 2.2) : 1); y = h * 0.46; a = b * 57.3; }
  m.style.transform = `translate(${Math.max(88, Math.min(w - 88, x))}px, ${Math.max(Math.min(258, h * 0.42), y)}px)`; m.firstElementChild.style.transform = `rotate(${a}deg)`; m.children[1].textContent = n.kind === 'sauna' ? `${n.name} ${LAYERS[layer].home}` : n.name; m.children[2].textContent = n.kind === 'camp' && !n.seen && d < 700 ? 'STAY LOW' : `${(d * 0.22).toFixed(0)} km`;
}

document.fonts.load("20px 'Russo One'").catch(() => {}).then(() => {
  const pacer = createPacer({ name: 'missiles-with-love-fly', prove: true, onScale: (s) => { scale = s; fit(); } }); scale = pacer.scale; country(layer); pickSky(layer); run({ update, draw }, { due: pacer.due });
  window.__fly = { get T() { return T; }, get down() { return down; }, snd, get F() { return F; }, get W() { return W; }, get mode() { return mode; }, get call() { return call; }, get free() { return free; }, set free(v) { free = v; }, pilot, start, update, draw, view, sky: pickSky };
});
