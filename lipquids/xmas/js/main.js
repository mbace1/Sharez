// PIKKUJOULUT: joins the rules to the picture and the sound, and owns the page:
// input, HUD, the title, the end card. See ../DESIGN.md.
import { createLevel, ROUNDS, LANES } from './rules.js?v=1';
import { createWorld } from './world.js?v=1';
import { createFriends } from './friends.js?v=1';
import { createCast } from './cast.js?v=1';
import { createSound } from './sound.js?v=1';
import { rumble } from '../../../lib/rumble.js';
import { place, heightAt, big } from '../../js/space.js?v=1';

const $ = id => document.getElementById(id), qs = new URLSearchParams(location.search), body = document.body;
const store = { get(k) { try { return localStorage.getItem('lipquids.xmas.' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('lipquids.xmas.' + k, v); } catch { /* this visit only */ } } };
const canvas = $('gl'), asked = qs.get('q');
let quality = asked === 'low' || asked === 'high' ? asked : 'high';
const level = createLevel({ seed: +(qs.get('seed') || 11) }), L = level.L;
const world = createWorld({ canvas, quality }), friends = createFriends({ scene: world.scene, quality, camera: world.camera }), cast = createCast({ scene: world.scene, quality });
let sound = null; try { sound = createSound(); } catch (e) { console.warn('[xmas] no sound', e); }
const resize = () => world.resize(innerWidth, innerHeight); addEventListener('resize', resize); resize();

// ── the page ─────────────────────────────────────────────────────────────────
const put = (el, v) => { if (el.textContent !== v) el.textContent = v; };
const face = { ari: $('face-ari'), markus: $('face-markus') };
let shown = '', faceAt = -1, picked = store.get('who') === 'markus' ? 'markus' : 'ari';
function hud(S) {
  put($('score'), String(L.score | 0)); put($('mult'), '×' + L.mult); $('mult').className = 'm' + L.mult; put($('count'), String(S.drinks)); put($('round'), `${ROUNDS[S.wave - 1].name}`);
  $('suds').style.width = Math.round(S.suds * 100) + '%'; $('suds').className = S.suds >= 1 ? 'full' : '';
  if (shown !== S.mode) { shown = S.mode; body.classList.remove('title', 'play', 'toast', 'end'); body.classList.add(S.mode); }
  if (S.t - faceAt > .08 || S.t < faceAt) {                    // twelve times a second is plenty for a drawing
    faceAt = S.t;
    if (S.mode === 'title') for (const who of ['ari', 'markus']) friends.portrait(who, who === picked ? .18 : 0, $('pick-' + who), S.t);
    else if (S.mode === 'play') for (const who of ['ari', 'markus']) friends.portrait(who, S.woozy, face[who], S.t);
  }
}
const free = [], v3 = { x: 0, y: 0, z: 0 }, pops = $('pops'); let P = null;
// the drinks come faster than anyone can read, so what lands together is one number, beside them
let sum = 0, sumLit = false, sumAt = -9, sumE = null;
function tally(S) {
  if (S.mode !== 'play') { sum = 0; sumAt = -9; return; }
  if (!sum || S.t - sumAt < .5) return;
  sumAt = S.t; pop(S, sumE, '+' + sum, sumLit ? 'lit' : ''); sum = 0; sumLit = false;
}
// A popup stands beside the sledge, on water that has gone by: never on the two of them, never on what is coming.
function pop(S, e, text, cls = '') {
  if (pops.childElementCount > 8 || S.mode !== 'play') return;
  P ||= world.camera.position.clone(); const low = cls !== 'wash';
  place(v3, S.player.lane, .88, heightAt(S.rows, S.player.lane, .88) + S.player.up * (S.player.up > .6 ? big.up : 1) + big.fly * 2.4 + (low ? .2 : 4)); P.set(v3.x, v3.y, v3.z).project(world.camera);
  const n = free.pop() || document.createElement('b'); n.className = cls; n.textContent = text; pops.append(n);
  const W = innerWidth, half = n.offsetWidth / 2, x = (P.x * .5 + .5) * W, y = (-P.y * .5 + .5) * innerHeight, clear = Math.min(110, W * .17) + half;
  let to = x; if (cls !== 'teach' && low) { const right = e.lane !== undefined && cls.includes('near') ? e.lane > S.player.lane : x < W * .6; to = right ? x + clear : x - clear; if (to + half > W - 8) to = x - clear; if (to - half < 8) to = x + clear; }
  const left = Math.max(half + 8, Math.min(W - half - 8, to)); let top = Math.max(innerHeight * .2, Math.min(innerHeight * .86, y + (cls === 'teach' ? innerHeight * .17 : 0)));
  for (const o of pops.children) if (o !== n && Math.abs(parseFloat(o.style.left) - left) < half + o.offsetWidth / 2 && Math.abs(parseFloat(o.style.top) - top) < 34) top += 36;      // under the one before, never on it
  n.style.left = left + 'px'; n.style.top = top + 'px';
  n.onanimationend = () => drop(n);
}
function drop(n) { n.remove(); if (free.length < 14) free.push(n); }
// the film rig holds the clock, so the page's own animations have to be walked along with it
function walk(dt) {
  for (const a of document.getAnimations()) {
    const n = a.effect.target, to = (a.currentTime || 0) + dt * 1000; a.pause();
    if (to < a.effect.getComputedTiming().endTime) a.currentTime = to; else { a.finish(); if (n.parentNode === pops) drop(n); }
  }
}
const banner = $('banner');
function shout(text, small = '', cls = '') { banner.innerHTML = ''; const a = document.createElement('b'), b = document.createElement('span'); a.textContent = text; b.textContent = small; banner.append(a, b); banner.className = cls; void banner.offsetWidth; banner.classList.add('go'); }
const TOASTS = [['KIPPIS!', 'to Ari'], ['KIPPIS!', 'to Markus'], ['CHEERS!', 'to old friends'], ['HÖLKYN KÖLKYN!', 'to whoever is buying'], ['KIPPISH!', 'to... wait, who are you?']];
const HURT = { crawler: 'BURNT!', spike: 'TART!', dart: 'CORKED!' };
const LINES = [[150, 'Practically sober. Suspicious.'], [185, 'A respectable evening. Nobody will believe you.'], [225, 'You said "one more" eleven times.'], [1e9, 'The bar would like to frame your mugs.']];

function events(S) {
  for (const e of S.events) {
    const t = e.type;
    if (t === 'near') pop(S, e, 'close!', 'near');
    else if (t === 'water') pop(S, e, 'WATER. CLEVER.', 'water');
    else if (t === 'wash') pop(S, e, '+' + e.points, 'wash');
    else if (e.points && t !== 'clink') { sum += e.points; sumLit ||= !!e.big; sumE = e; }
    if (t === 'teach') pop(S, e, { touch: 'FLICK UP!', pad: 'A!' }[e.via] || 'SPACE!', 'teach');
    if (t === 'miss') pop(S, e, 'chain lost', 'bad');
    if (t === 'hurt') pop(S, e, (HURT[e.kind] || 'OOF!') + (e.spilled ? ' \u2212' + e.spilled : ''), 'bad big');
    if (t === 'start') shout(ROUNDS[0].name, 'follow the drink that glows');
    if (t === 'surge') shout('HOLD ON', S.wave === 6 ? 'to each other' : '');
    if (t === 'clink') { const [a, b] = TOASTS[S.wave - 2] || TOASTS[0]; shout(a, e.clean ? 'not a drop spilled' : b, 'toastline'); }
    if (t === 'full') shout('FULL OF CHEER', S.player.flying ? 'keep it for the river' : 'jump: landing clears the river');
    if (t === 'wash') shout('HO HO HO!');
    if (t === 'toast' || t === 'end') { pops.textContent = ''; banner.className = ''; }
    world.punch(t);
  }
  tally(S);
  if (S.mode === 'play' && L.clock > 1.7 && L.clock < 3 && S.wave > 1 && told !== S.wave) { told = S.wave; shout(ROUNDS[S.wave - 1].name, `round ${S.wave}`); }
}
let told = 1, carded = 0, hand = 'key';                         // carded: when the card came up. hand: what they last touched it with
const other = () => (picked === 'ari' ? 'markus' : 'ari');
function card() {
  if (carded) return; carded = Math.max(.01, L.end); const best = +(store.get('best') || 0), record = L.score > best; if (record) store.set('best', String(L.score));
  put($('e-drinks'), String(L.drinks)); put($('e-chain'), String(L.best)); put($('e-spilled'), String(L.spilled)); put($('e-score'), L.score.toLocaleString('en')); put($('e-best'), record ? 'best yet' : 'best ' + best.toLocaleString('en'));
  put($('e-line'), L.spilled > 32 ? 'Half of it is on the floor. The floor had a great night.' : LINES.find(l => L.drinks < l[0])[1]); put($('swap'), other().toUpperCase() + ' IN FRONT');
  $('p-title').hidden = true; $('p-end').hidden = false; $('overlay').className = 'show end'; if (hand === 'key') $('again').focus({ preventScroll: true });
}
function begin(who, how = hand) { picked = who; store.set('who', who); mark(); wake(); document.activeElement?.blur?.(); level.start(who, how); told = 1; carded = 0; sum = 0; last = 0; steer = null; pops.textContent = ''; $('overlay').className = ''; if (held) pause(false); }
function again(who) { if (carded && L.end - carded > .7) begin(who); }           // whoever is still hammering the jump key gets to read the card
function mark() { for (const b of document.querySelectorAll('[data-who]')) b.classList.toggle('on', b.dataset.who === picked); }
function wake() { sound?.unlock(); }

// ── hands ────────────────────────────────────────────────────────────────────
let held = false, last = 0, thaw = 0, steer = null; const keys = new Set(), thumbs = new Map();
mark();
const playing = () => L.mode === 'play' || L.mode === 'toast';
function pause(on) {
  if (on === held || (on && !playing())) return;
  held = on; last = 0; if (!on) { thaw = .6; wake(); } body.classList.toggle('held', held); sound?.duck(held);
  $('pause').textContent = held ? '\u25b6' : 'II'; $('pause').setAttribute('aria-label', held ? 'Go on' : 'Pause');
}
function go(how) { hand = how; if (L.mode === 'title') begin(picked, how); else if (carded) again(picked); else if (L.mode === 'end' && L.end > 4.2) card(); }
addEventListener('keydown', e => {
  hand = 'key'; wake(); if (e.ctrlKey || e.metaKey || e.altKey) return;
  const jump = e.code === 'Space' || e.code === 'KeyW' || e.code === 'ArrowUp';
  if ((e.code === 'Space' || e.code === 'Enter') && document.activeElement?.closest?.('button, a')) { if (e.repeat) e.preventDefault(); return; }      // the button itself answers
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
  if (e.repeat || keys.has(e.code)) return; keys.add(e.code);
  if (e.code === 'KeyM') { mute(!sound?.muted); return; }
  if (held) { if (jump || ['Enter', 'KeyP', 'Escape'].includes(e.code)) pause(false); return; }
  if (e.code === 'KeyP' || e.code === 'Escape') { pause(true); return; }
  if (L.mode === 'title' && ['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(e.code)) { document.querySelector(`[data-who=${e.code === 'ArrowLeft' || e.code === 'KeyA' ? 'ari' : 'markus'}]`).focus({ preventScroll: true }); return; }
  if (jump && playing()) level.jump('key'); else if (jump || e.code === 'Enter') go('key');
});
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); thumbs.clear(); steer = null; });
addEventListener('pointerdown', e => { hand = e.pointerType === 'touch' ? 'touch' : 'key'; wake(); }, true);
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (playing()) pause(true); sound?.duck(true); } else { last = 0; sound?.duck(held); } });
for (const b of document.querySelectorAll('[data-who]')) { b.addEventListener('focus', () => { picked = b.dataset.who; mark(); }); b.addEventListener('click', () => begin(b.dataset.who)); }
$('again').addEventListener('click', () => again(picked)); $('swap').addEventListener('click', () => again(other()));
$('pause').addEventListener('click', () => { pause(!held); $('pause').blur(); });
const glass = $('touch');
glass.addEventListener('mousedown', () => { if (held) pause(false); });
glass.addEventListener('touchstart', e => {
  e.preventDefault(); if (held) { pause(false); return; }
  for (const c of e.changedTouches) {
    if ([...thumbs.values()].some(f => f.main)) { thumbs.set(c.identifier, { jumped: true }); level.jump('touch'); continue; }
    thumbs.set(c.identifier, { x: c.clientX, y: c.clientY, top: c.clientY, lane: level.player.lane, t: e.timeStamp, moved: 0, jumped: false, main: true });
  }
}, { passive: false });
glass.addEventListener('touchmove', e => {
  e.preventDefault();
  for (const c of e.changedTouches) {
    const f = thumbs.get(c.identifier); if (!f?.main) continue;
    const dx = c.clientX - f.x, dy = c.clientY - f.y, to = f.lane + dx / Math.min(64, innerWidth / 11); f.moved = Math.max(f.moved, Math.hypot(dx, dy));
    if (Math.abs(dx) > 5) steer = Math.max(0, Math.min(LANES - 1, to));
    if (to < 0 || to > LANES - 1) { f.x = c.clientX; f.lane = steer ?? f.lane; }
    if (dy < -26 && !f.jumped) { f.jumped = true; f.top = c.clientY; level.jump('touch'); }
    if (f.jumped) { f.top = Math.min(f.top, c.clientY); if (c.clientY > f.top + 12) { f.jumped = false; f.y = c.clientY; } }      // any way back down makes ready for the next
    else if (dy > 20) f.y = c.clientY - 20;
  }
}, { passive: false });
const lift = e => { e.preventDefault(); for (const c of e.changedTouches) { const f = thumbs.get(c.identifier); if (f?.main) { steer = null; if (!f.jumped && f.moved < 14 && e.timeStamp - f.t < 260) level.jump('touch'); } thumbs.delete(c.identifier); } };
glass.addEventListener('touchend', lift, { passive: false }); glass.addEventListener('touchcancel', lift, { passive: false });
const was = { a: false, start: false, x: 0 };
function pad() {
  let dir = 0, a = false, start = false;
  for (const p of navigator.getGamepads?.() || []) {                                         // whichever of them is in somebody's hands
    if (!p?.connected) continue; const ax = p.axes[0] || 0;
    dir ||= p.buttons[14]?.pressed ? -1 : p.buttons[15]?.pressed ? 1 : Math.abs(ax) > .2 ? Math.sign(ax) * Math.min(1, (Math.abs(ax) - .2) / .65) : 0;
    a ||= !!(p.buttons[0]?.pressed || p.buttons[1]?.pressed); start ||= !!p.buttons[9]?.pressed;
  }
  if (start && !was.start) pause(!held);
  if (a && !was.a) { hand = 'pad'; if (held) pause(false); else if (playing()) level.jump('pad'); else go('pad'); }
  if (L.mode === 'title' && Math.abs(dir) > .5 && Math.abs(was.x) <= .5) { picked = dir < 0 ? 'ari' : 'markus'; mark(); }
  was.a = a; was.start = start; was.x = dir; return dir;
}
function mute(m) { sound?.setMuted(m); store.set('muted', m ? '1' : ''); $('sound').setAttribute('aria-pressed', String(!m)); $('sound').textContent = m ? '♪ off' : '♪ on'; }
mute(store.get('muted') === '1');
rumble.button($('sound'));
$('sound').addEventListener('click', () => { wake(); mute(!sound?.muted); if (hand !== 'key') $('sound').blur(); });

// ── the loop ─────────────────────────────────────────────────────────────────
let slow = 0, seen = 0;
function pace(dt) {                                             // a slow machine gets the light version, once, and keeps it
  if (asked || quality === 'low' || document.hidden || ++seen < 30) return;
  slow = slow * .96 + (dt > .024 ? .04 : 0);
  if (slow > .7) { quality = 'low'; world.setQuality('low'); friends.setQuality('low'); cast.setQuality('low'); resize(); }
}
// in the hands: glasses clink fine and light, spilled ones are heavy
const FEEL = {
  start: () => ['good'], lit: () => ['coin'], collect: () => ['tick'], clink: () => ['clash', .6], jump: () => ['lift', .8], boost: () => ['swish'], land: () => ['thud', .7], stomp: () => ['hit'], near: () => ['swish', .9], miss: () => ['soft'], hurt: () => ['hurt'],
  full: () => ['rise', .8], wash: () => ['heavy'], water: () => ['swish', 1.2], toast: () => ['good', 1.2], firework: () => ['thud', .8], surge: () => ['rise'], perfect: () => ['win'], peakjump: () => ['good', .8], wave: () => ['good'], end: () => ['win'],
};
function hands(S) { for (const e of S.events || []) { const f = FEEL[e.type]?.(e); if (f) rumble.play(...f); } }
function advance(dt, input, draw = true) {
  level.step(dt, input); const S = level.state(dt, quality);
  if (window.__xmasHold) walk(dt); events(S); hud(S); hands(S);
  if (S.mode === 'end' && S.end > 6.5 && !carded) card();
  world.update(S); cast.update(S); friends.update(S); sound?.update(S); if (draw) world.render();
}
function frame(now) {
  if (window.__xmasHold) return;                               // the film rig has the clock
  requestAnimationFrame(frame);
  const press = pad(); if (held) { last = now; return; }
  let dt = Math.min(.05, (now - (last || now)) / 1000); last = now; pace(dt);
  if (thaw > 0) { thaw -= dt; dt *= 1 - Math.max(0, thaw) * 1.2; }
  let input = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
  input = Math.max(-1, Math.min(1, input + press));
  if (steer !== null && !input) input = Math.max(-1.7, Math.min(1.7, (steer - level.player.lane) * 2.2));      // the sledge keeps up with a thumb
  advance(dt, input);
}
window.__xmas = { level, world, friends, cast, get sound() { return sound; }, begin, advance, card, pause, get quality() { return quality; } };
body.classList.add('ready'); requestAnimationFrame(frame);
