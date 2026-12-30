// MISSILES WITH LOVE, the flight: what is on the screen and what your thumbs do. The rules
// are in flysim.js, the country in world.js, the weather in layers.js, the radio in radio.js.
import { createInput } from '../../lib/input.js';
import { run } from '../../lib/loop.js';
import { touch, goFull, keepAwake, buzz, createPacer } from '../../lib/phone.js';
import MAP from './map.js?v=1';
import { createFlight, fly, pilot, nearest, at, ground } from './flysim.js?v=1';
import { LAYERS, ORDER } from './layers.js?v=1';
import { createRenderer, createWorld } from './world.js?v=1';
import { face } from './draw.js?v=1';
import { createSound } from './sound.js?v=2';
import { CUES, createRadio, nextLine, APOLOGY } from './radio.js?v=1';

const $ = (id) => document.getElementById(id), fg = $('face').getContext('2d'), mg = $('map').getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)'), snd = createSound({ cues: CUES, dir: '../audio/radio/' }), input = createInput();
const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(`missilesLove.${k}`); localStorage.setItem(`missilesLove.${k}`, v); } catch { /* private mode */ } return null; };
const q = new URLSearchParams(location.search), R = createRenderer($('c'));

let mode = 'title', F = null, W = null, layer = ORDER.includes(q.get('layer')) ? q.get('layer') : ORDER.includes(store('layer')) ? store('layer') : 'summer', T = 0, call = null, wait = 0, heard = [], radio = null, stop = 0, overAt = 0, nose = false, flip = store('flip') === '1', free = 0, hint = '', scale = 1, demo = false, replied = false;

// ── the glass and the country ──
const fit = () => { if (W) W.size(innerWidth, innerHeight, Math.min(devicePixelRatio || 1, 2) * scale); };
addEventListener('resize', fit);
function country(l) {
  layer = l; F = createFlight({ layer }); if (W) W.dispose(); W = createWorld(R, layer, F.places); W.thunder = (far) => { if (mode === 'play') snd.thunder(far); }; W.nose(false); fit(); drawMap();
}
/** the title: somebody else is flying it, over the middle of the country, for ever */
function idle() { F = createFlight({ layer }); F.mode = 'free'; const [x, z] = at(27.9, 61.1); F.x = x; F.z = z; F.y = 60; F.h = -0.7; F.v = 88; W.reset(); W.nose(false); demo = true; }
function pickSky(l) { if (l !== layer) { country(l); store('layer', l); } idle(); for (const b of $('skies').children) b.setAttribute('aria-pressed', b.dataset.l === l); const best = +store(`fly.${l}`) || 0; $('best').textContent = best ? `${LAYERS[l].line}  Best ${best}` : LAYERS[l].line; }
for (const l of ORDER) { const b = document.createElement('button'); b.type = 'button'; b.dataset.l = l; b.textContent = LAYERS[l].name; b.onclick = () => pickSky(l); $('skies').append(b); }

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
function nobody() { call = { who: 'none', t: 0, end: 2.7 }; $('call').className = 'on'; $('who').textContent = 'CONTROL'; $('say').textContent = '. . .'; }
function snow() { const g = fg; for (let y = 0; y < 168; y += 7) for (let x = 0; x < 168; x += 7) { const v = 30 + Math.random() * 90 | 0; g.fillStyle = `rgb(${v},${v + 12},${v + 22})`; g.fillRect(x, y, 7, 7); } }
function talk(dt) {
  if (call) {
    call.t += dt; let open = 0;
    if (call.k) { const c = CUES[call.k].cues; let i = -1; while (i + 1 < c.length && c[i + 1][0] <= call.t + 0.06) i++; if (i !== call.cue) { call.cue = i; if (i >= 0) $('say').textContent = c[i][1]; } const m = snd.mouth(); open = m >= 0 ? m : i >= 0 && call.t - c[i][0] < c[i][1].length * 0.06 ? 0.5 + 0.5 * Math.sin(call.t * 23) : 0; face(fg, call.who, T, open); } else snow();
    if (call.t < call.end) return;
    const was = call; call = null; $('call').className = ''; wait = 1.1;
    if (mode !== 'play') return;
    if (was.who === 'fi' && free < APOLOGY && F.mode === 'free') { nobody(); wait = 2.2; }              // he asked. nothing.
    else if (was.k && was.k.startsWith('sorry') && !replied) { replied = true; wait = 0.5; call = null; heard.unshift(['fiok', 'finoted', 'fiagain'][radio.sorry % 3]); }
    return;
  }
  radio.quiet += dt; if ((wait -= dt) > 0 || F.mode !== 'free') return;
  if (heard[0] && CUES[heard[0]]) return say(heard.shift());
  const k = nextLine(radio, free, heard); if (k || free >= APOLOGY) heard.length = 0; if (k) { say(k); if (k.startsWith('sorry')) replied = false; wait = 2; }
}

// ── a flight ──
function start() {
  F = createFlight({ layer }); W.reset(); W.nose(nose); demo = false; radio = createRadio(layer); call = null; heard = []; wait = 0; free = 0; stop = 0; replied = false; $('pts').className = '';
  setMode('play'); snd.music(true); snd.launch(); say('clear'); goFull(); keepAwake(true); tell(''); $('fuel').className = '';
}
function setMode(m) { mode = m; document.body.className = `${m} fly`; $('pause').hidden = m !== 'pause'; $('over').hidden = m !== 'over' || T < overAt; if (m !== 'play') { drag = null; $('knob').hidden = true; held.clear(); } }
function pause() { if (mode !== 'play') return; setMode('pause'); snd.hush(); snd.music(false); snd.air(0); keepAwake(false); if (input.device !== 'touch') $('resume').focus(); }
function resume() { if (mode !== 'pause') return; setMode('play'); snd.music(true); keepAwake(true); if (call && call.k) snd.say(call.k, call.t); }
function menu() { snd.hush(); snd.music(false); snd.air(0); call = null; $('call').className = ''; keepAwake(false); setMode('title'); pickSky(layer); if (input.device !== 'touch') $('launch').focus(); }
function tell(t) { if (t !== hint) { hint = t; $('hint').textContent = t; } }
function pop(a, b = '') { const e = $('pts'); e.className = ''; e.textContent = a; if (b) { const s = document.createElement('small'); s.textContent = b; e.append(s); } void e.offsetWidth; e.className = 'on'; }
const view = () => { nose = !nose; W.nose(nose); };

const DONE = { sauna: ['FLOWERS DELIVERED'], depot: ['THE AMMUNITION IS FLOWERS', 'Free boost'], camp: ['NATO SAW THE FLOWERS'], fisher: ['HE THINKS YOU ARE A PIKE', 'He shares his fuel'] };
function happen(e) {
  if (e.type === 'lost') { snd.lost(); W.bang(F.x, F.y, F.z, 0xffb52e, 18); W.kick(1); buzz([30, 30, 60]); say('line'); }
  else if (e.type === 'free') { tell(input.device === 'pad' ? 'You have the stick now' : touch ? 'Drag to fly. You are free.' : 'Arrows to fly. You are free.'); snd.built(); }
  else if (e.type === 'place') {
    const s = e.s, i = F.places.indexOf(s), y = ground(s.x, s.z), n = 1 + F.friends; W.bed(i); W.burst(s.x, y + 16, s.z, s.kind === 'depot' ? 90 : 44, s.kind === 'depot' ? 85 : 48); W.burst(F.x, F.y - 4, F.z, 20, 40); W.kick(s.kind === 'depot' ? 1 : 0.45); stop = 0.05; buzz(24); input.rumble(120, 0.4, 0.6);
    if (s.kind === 'depot') { snd.works(); snd.hit(); } else snd.loved(Math.min(8, F.got)); const t = DONE[s.kind]; pop(`${e.pts}`, e.sneak ? 'UNDER THE RADAR, TWICE THE POINTS' : e.low ? 'THROUGH THE WASHING LINE' : `${t[0]}${n > 1 ? ` ×${n}` : ''}`); if (free > APOLOGY) heard.push(s.kind); tell('');
  } else if (e.type === 'heart') { snd.pick(); W.burst(e.h.x, e.h.y, e.h.z, 5, 22); }
  else if (e.type === 'friend') { snd.built(); pop(`×${1 + F.friends}`, 'ANOTHER ONE IS FOLLOWING YOU'); W.burst(e.m.x, e.m.y, e.m.z, 14, 40); heard.push('friend'); }
  else if (e.type === 'tree') { snd.thunk(); W.kick(0.8); W.bang(e.t.x, e.t.y + e.t.h * 0.7, e.t.z, layer === 'snow' ? 0xffffff : 0x5e8f74, 16); buzz([20, 20, 30]); input.rumble(220, 0.9, 0.4); pop('TREE', e.lost ? 'Your friend stopped to look' : ''); }
  else if (e.type === 'seen') { snd.alarm(); pop('NATO SEES YOU', 'Come in lower next time'); }
  else if (e.type === 'sweden') { pop('SWEDEN', 'Nobody informed them'); heard.push('sweden'); }
  else if (e.type === 'edge') pop('THE MAP ENDS HERE', 'Turning round');
  else if (e.type === 'land') { snd.hush(); say(e.end === 'home' ? 'sorryhome' : 'sorryend'); snd.music(false); snd.half(); W.burst(F.x, F.y, F.z, 50, 40); tell(''); }
  else if (e.type === 'over') {
    overAt = T; const key = `fly.${layer}`, old = +store(key) || 0, best = Math.max(old, F.score); store(key, best); keepAwake(false); snd.air(0); $('end').textContent = F.end === 'home' ? 'RETURNED TO SENDER' : F.end === 'all' ? 'EVERYBODY GOT FLOWERS' : 'SOFT LANDING';
    $('sum').textContent = `${F.got} of ${F.places.length} places got flowers\n${F.best > 1 ? `Best flock ${F.best - 1}, ` : ''}${Math.round(F.km)} km with nobody in control\n${F.score} points. ${F.score > old && old ? 'A new best.' : `Best ${best}.`}`; setMode('over'); if (!call) say('fiend'); else heard = ['end']; if (input.device !== 'touch') $('again').focus();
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
const mute = () => { snd.sfx.muted = !snd.sfx.muted; $('sound').textContent = snd.sfx.muted ? 'SOUND OFF' : 'SOUND ON'; }; $('sound').onclick = mute;
const label = () => { $('flip').textContent = flip ? 'DRAG DOWN TO CLIMB' : 'DRAG UP TO CLIMB'; }; $('flip').onclick = () => { flip = !flip; store('flip', flip ? '1' : '0'); label(); }; label();
addEventListener('keydown', (e) => { if (e.repeat) return; if (e.code === 'KeyP' || e.code === 'Escape') mode === 'pause' ? resume() : pause(); if (e.code === 'KeyM') mute(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); }); addEventListener('blur', () => { held.clear(); });
const onButton = () => /^(BUTTON|A)$/.test(document.activeElement.tagName);
function walk(list) { const l = [...document.querySelectorAll(list)].filter((b) => b.getClientRects().length), d = (input.pressed('down') || input.pressed('right') ? 1 : 0) - (input.pressed('up') || input.pressed('left') ? 1 : 0); if (d) { const i = l.indexOf(document.activeElement); l[(i + d + l.length) % l.length].focus(); } if (input.device === 'pad' && input.pressed('a') && onButton()) { document.activeElement.click(); return true; } return false; }

function update(dt) {
  input.update(); T += dt; const go = input.pressed('a') || input.pressed('start');
  if (mode === 'pause') { if (input.pressed('start') && !onButton()) resume(); else if (input.device === 'pad' && input.pressed('start')) resume(); else walk('#pause button'); return; }
  if (mode === 'title') { if (F.mode !== 'free' || F.fuel < 5) idle(); fly(F, dt, pilot(F, { low: 46, wobble: 0.1 })); for (const e of F.events) if (e.type === 'place') { W.bed(F.places.indexOf(e.s)); W.burst(e.s.x, 20, e.s.z, 40, 48); } W.update(F, dt, calm.matches); if (!walk('#title button, #title a') && go && !onButton()) start(); return; }
  if (mode === 'over') { fly(F, dt); talk(dt); if (heard[0] === 'end' && !call) { heard = []; say('fiend'); } W.update(F, dt, calm.matches); if (T > overAt + 0.4 && !walk('#over button') && go && !onButton()) start(); return; }
  if (input.pressed('start')) return pause();
  if (input.pressed('x') || input.pressed('y')) view();
  const s = input.stick(), sy = drag ? drag.dy : s.y, c = { x: drag ? drag.dx : s.x, y: sy * (flip ? 1 : -1), boost: held.size > 0 || input.down('a') || input.down('rt') || input.down('rb') };
  if (stop > 0) stop -= dt; else {
    fly(F, dt, c); for (const e of [...F.events]) happen(e); if (mode !== 'play') return;
    if (F.mode === 'free') { free += dt; if (hint && free > 7) tell(''); if (free > 12 && !F.got && !hint) tell('Fly through a tall light, low down'); }
  }
  talk(dt); snd.tick(F.mode === 'free' ? 1 + F.friends * 2 : 0); snd.air(F.mode === 'land' ? 0.3 : F.v / 88, LAYERS[layer].look.fall);
  W.update(F, dt, calm.matches);
}

let drawn = '', lastMap = 0;
function draw() {
  W.draw(); if (mode !== 'play') return;
  const st = `${F.score}|${F.got}|${F.friends}|${F.mode}`; if (st !== drawn) { drawn = st; $('score').textContent = F.score; $('day').textContent = `${F.got} / ${F.places.length}${F.friends ? `  ×${1 + F.friends}` : ''}`; $('hud').className = F.mode === 'launch' || F.mode === 'lost' ? 'launching' : ''; }
  $('fuel').firstChild.style.transform = `scaleX(${F.fuel / 60})`; $('fuel').className = F.fuel < 9 ? 'low' : '';
  if (T - lastMap > 0.12 || T < lastMap) { lastMap = T; map(); }
  const n = F.mode === 'free' && nearest(F), m = $('mark'); m.hidden = !n; if (!n) return;
  const d = Math.hypot(n.x - F.x, n.z - F.z), p = W.spot(n.x, ground(n.x, n.z) + 62, n.z), w = innerWidth, h = innerHeight, in_ = p && p.x > 40 && p.x < w - 40 && p.y > 170 && p.y < h * 0.7; let x, y, a = 180;
  if (in_) { x = p.x; y = p.y - 62; } else { const b = Math.atan2(n.x - F.x, F.z - n.z) - F.h, s2 = Math.sin(b), front = Math.cos(b) > 0; x = w / 2 + (s2 > 0 ? 1 : -1) * (w / 2 - 88) * (front ? Math.min(1, Math.abs(s2) * 2.2) : 1); y = h * 0.46; a = b * 57.3; }
  m.style.transform = `translate(${Math.max(88, Math.min(w - 88, x))}px, ${Math.max(Math.min(258, h * 0.42), y)}px)`; m.firstElementChild.style.transform = `rotate(${a}deg)`; m.children[1].textContent = n.kind === 'sauna' ? `${n.name} ${LAYERS[layer].home}` : n.name; m.children[2].textContent = n.kind === 'camp' && !n.seen && d < 700 ? 'STAY LOW' : `${(d * 0.22).toFixed(0)} km`;
}

document.fonts.load("20px 'Russo One'").catch(() => {}).then(() => {
  const pacer = createPacer({ name: 'missiles-with-love-fly', prove: true, onScale: (s) => { scale = s; fit(); } }); scale = pacer.scale; country(layer); pickSky(layer); run({ update, draw }, { due: pacer.due });
  window.__fly = { get F() { return F; }, get W() { return W; }, get mode() { return mode; }, get call() { return call; }, get free() { return free; }, set free(v) { free = v; }, pilot, start, update, draw, view, sky: pickSky };
});
