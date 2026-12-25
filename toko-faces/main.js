// TOKO FACES — two short films of one face, with your thumb on the dial.
//
// faces-*.mp4    the same face made of ten things, one after the other
// through-*.mp4  the face blinks, a game shows through it, and you fly in
//
// Left alone it plays the first, then the second, and goes round. ◄ ► flips to
// another face and stays on it a while. A flies through the face, and lands in
// the real Toko Drop 2.0 next door on this disk.
//
// Each film comes wide and tall, picked by the shape of the glass. The
// stills-*.jpg strips (one frame of each face) stand in until a film has
// arrived, if this browser cannot play it, and for anybody who asked for less
// motion: then nothing moves by itself and ◄ ► still flips.

import { createInput } from '../lib/input.js';
import { createAudio } from '../lib/audio.js';
import { goFull } from '../lib/phone.js';

const FACES = [                         // what it is made of, and whose it is
  ['PAPER', 'THE ORIGINAL'], ['CLAY', 'THE FILMS'], ['JELLY', 'TOKO DROP'], ['BONE', 'HYPER DAGGER'], ['TRAM LINES', 'TOKO MOVE'],
  ['LIGHT', 'SUDS JACK'], ['SPRAY PAINT', 'CONCRETE'], ['SNOW', 'POWDER'], ['CARDBOARD', 'SLAY KALLIO'], ['GREEN SCREEN', 'THE GAME OF LIFE'],
];
const BEAT = 19 / 24;                   // seconds a face is on (the film has a keyframe at the start of each)
const LINGER = 5;                       // seconds it stays on a face you flipped to
const GAME = new URL('../toko-drop-2/', location.href).href;

const $ = (id) => document.getElementById(id);
const glass = $('glass'), g = glass.getContext('2d'), bar = $('bar'), name = $('name');
const input = createInput(), sfx = createAudio();
const calm = matchMedia('(prefers-reduced-motion: reduce)');

const film = (loop) => { const v = document.createElement('video'); v.muted = v.playsInline = true; v.preload = 'auto'; v.loop = loop; v.setAttribute('playsinline', ''); return v; };
const reel = { faces: film(false), through: film(false) };
const strip = new Image();
let shape = '', on = 'faces', face = 0, shown = -1, clock = 0, held = 0, landing = false, left = false, broken = false;

// ── wide or tall ──
function measure() {
  const d = Math.min(2, devicePixelRatio || 1), w = innerWidth, h = innerHeight;
  glass.width = Math.round(w * d); glass.height = Math.round(h * d);
  const now = w > h ? 'wide' : 'tall';
  if (now === shape) return;
  shape = now; broken = false;
  strip.src = `stills-${shape}.jpg`;
  if (calm.matches) return;
  for (const k of ['faces', 'through']) {
    const v = reel[k], t = v.currentTime || 0;
    v.src = `${k}-${shape}.mp4`;
    if (t) v.addEventListener('loadedmetadata', () => { v.currentTime = t; }, { once: true });
  }
  play(on);
}
for (const v of Object.values(reel)) v.addEventListener('error', () => { broken = true; if (on === 'through') arrive(); });

const stills = () => calm.matches || broken;
const ready = (v) => v.readyState >= 2 && v.videoWidth > 0;

function play(k, at) {
  on = k; const v = reel[k];
  reel[k === 'faces' ? 'through' : 'faces'].pause();
  if (at !== undefined && v.readyState) v.currentTime = at;
  const p = v.play(); if (p) p.catch(() => {});
}
reel.faces.addEventListener('ended', () => play('through', 0));
reel.through.addEventListener('ended', arrive);
function arrive() {
  if (landing) { left = true; location.href = GAME; } else { held = 0; face = 0; play('faces', 0); }
}

// ── hands ──
function flip(d) {
  if (landing) return;
  face = (face + d + FACES.length) % FACES.length; held = LINGER; clock = 0;
  sfx.beep({ freq: 330 + face * 44, dur: 0.07, vol: 0.2 });
  name.setAttribute('aria-live', 'polite');
  if (!stills()) play('faces', face * BEAT + 0.01);
}
function fly() {
  if (landing || $('fly').hidden) return;
  landing = true;
  sfx.beep({ freq: 180, to: 1400, dur: 1.1, type: 'triangle', vol: 0.25 });
  if (stills() || !ready(reel.through)) arrive(); else play('through', 0);
}
const press = (id, fn) => $(id).addEventListener('click', () => { goFull(); fn(); });
press('prev', () => flip(-1)); press('next', () => flip(1)); press('fly', fly);
// the game may not be on this disk one day: then there is no button to it
fetch(GAME, { method: 'HEAD' }).then((r) => { $('fly').hidden = !r.ok; }, () => {});

let from = null;
glass.addEventListener('pointerdown', (e) => { from = e.clientX; });
addEventListener('pointerup', (e) => { if (from === null) return; const d = e.clientX - from; from = null; goFull(); if (Math.abs(d) > 40) flip(d < 0 ? 1 : -1); });

// coming back from the game with the back button finds the page as it was left
addEventListener('pageshow', (e) => { if (e.persisted) { left = landing = false; play('faces', 0); } });
document.addEventListener('visibilitychange', () => { if (stills()) return; if (document.hidden) reel[on].pause(); else play(on); });

// ── the picture ──
function cover(src, sx, sy, sw, sh) {
  const W = glass.width, H = glass.height, k = Math.max(W / sw, H / sh);
  g.drawImage(src, sx, sy, sw, sh, (W - sw * k) / 2, (H - sh * k) / 2, sw * k, sh * k);
}
let was = performance.now(), stick = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - was) / 1000); was = now;
  input.update();
  const x = Math.sign(Math.round(input.stick().x)), step = x && x !== stick ? x : 0; stick = x;
  if (step) flip(step);
  const go = input.pressed('a') || (input.device === 'keyboard' && input.pressed('start')), at = document.activeElement;
  if (go) { if (at && at.tagName === 'BUTTON' && input.device === 'keyboard') at.click(); else fly(); }
  if (left) return;

  const v = reel[on]; held = Math.max(0, held - dt);
  if (stills() || !ready(v)) {
    // one frame of each face, turning by itself unless motion was refused
    clock += dt;
    if (broken && !calm.matches && !held && clock > BEAT * 2) { clock = 0; face = (face + 1) % FACES.length; }
    if (strip.complete && strip.naturalWidth) { const w = strip.naturalWidth / FACES.length; cover(strip, face * w, 0, w, strip.naturalHeight); }
  } else {
    if (on === 'faces' && !v.seeking) {
      const n = Math.floor(v.currentTime / BEAT + 0.001);
      if (held && n !== face) v.currentTime = face * BEAT + 0.01;      // stay on the one that was asked for
      else if (!held) face = n;                                       // 10 is the name at the end of the film
    }
    cover(v, 0, 0, v.videoWidth, v.videoHeight);
  }
  const label = on === 'faces' || stills() ? face : -1;
  if (label !== shown) {
    shown = label; const f = FACES[label];
    bar.classList.toggle('away', !f);
    if (f) { name.textContent = f[0]; const s = document.createElement('small'); s.textContent = f[1]; name.append(s); }
  }
  if (face >= FACES.length && held) face = 0;
}
addEventListener('resize', measure); measure(); requestAnimationFrame(frame);
window.__faces = { get state() { return { on, face, shape, held, landing, broken, stills: stills() }; }, flip, fly, reel, input };
