import * as THREE from './vendor/three.module.min.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';
import { ACROSS, cladding, LAMPLIT, PLANT, TREE, WENT_OUT, OATHS, QUIET, STORY, SWORDS, TRAITS, oathsFor, remarkFor, tradesFor, traitOf, grudges, passBy, skyOf, weatherOf, ACTS, BLESSINGS, CO, HOSTS, LENGTH, MASKS, MOVES, PAIRS, PETAL_REST, ROADS, actAlong, actOf, alive as crowdCap, cleanSeed, giftOf, giftsFrom, isBoss, maskOf, muster, newSeed, offerFor, rngFrom, roadsFor, strikers, toughness } from './run.js?v=26';
import { DARK, DEPTH, FORMS, FULL, PER, ROOTS, charmOf, charmsOf, costOf, dark, feed, formOf, gives, grown, knows, mayGo, over, stoneOf, swordOf, waitsFor, worth } from './keep.js?v=26';
import { HUE, Spirits } from './spirits.js?v=26';
import { faceOf } from './faces.js?v=26';
import { Offers } from './offers.js?v=26';
import { broomOn, buildWell, Lamp, lights, planted, post, Sapling, stone } from './camp.js?v=26';
import { Wrath } from './wrath.js?v=26';
import { buzz, goFull, keepAwake, touch } from '../lib/phone.js';
import { drawing, family, glyph as padSign } from './pads.js?v=26';
import { crows, fires, souls } from './wood.js?v=26';
import { snuff, GLOWS, WHO, crawling, wade, warm, raining, setWeather, sheet, COLS, RING, VIEW, gutter, blood, breathe, cam, canvas, chips, cut, dust, fire, ground, lens, light3D, lying, mist, pacer, picture, tier, pall, petals, reduceMotion, scene, slideUp, setPhase, setView, shoot, sparks, wind } from './place.js?v=26';
import { litter, reap, smallThings } from './small.js?v=26';
import { Puppet, fallOf, loadPuppets, rehearse, showOf, told } from './puppet.js?v=26';
import { Flares, LOUD, Marks, Quakes, Seams, sickle, sickleG, Needles, Shades, Splash, Twig, Ripples } from './ink.js?v=26';
import { Score, grove } from './score.js?v=26';
import { Voices } from './voices.js?v=26';
import { buildRyu } from './ryu.js?v=26';

await loadPuppets(new URL('./models/', import.meta.url).href, light3D); rehearse(scene);

// ---------- utilities ----------
const rand = (a, b) => a + (b - a) * Math.random();
const V3 = THREE.Vector3;
const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
const turn = (cur, tgt, max) => { const d = angDiff(tgt, cur); return cur + Math.max(-max, Math.min(max, d)); };
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = u => u * u * (3 - 2 * u), beat = (u, a, b) => ease(clamp((u - a) / (b - a), 0, 1));
const _w = Array.from({ length: 7 }, () => new V3());
const HOURS = ['昼', '夕', '夜', '暁'];

// ---------- audio ----------
let AC = null, master = null, bus = null, room = null, score = null, NOISE = null, soundOn = true;
try { soundOn = localStorage.getItem('sange-sound') !== 'off'; } catch (e) {}
function setSound(on) {
  soundOn = on; try { localStorage.setItem('sange-sound', on ? 'on' : 'off'); } catch (e) {}
  if (master) master.gain.setTargetAtTime(on ? 0.8 : 0, AC.currentTime, 0.03);
  $('soundBtn').textContent = on ? 'Sound on' : 'Sound off'; $('soundBtn').setAttribute('aria-pressed', on);
}
function initAudio() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  // a night of drums, steel and roars at once: the compressor is what keeps it from clipping
  master = AC.createGain(); master.gain.value = soundOn ? 0.8 : 0; const cmp = AC.createDynamicsCompressor(); master.connect(cmp).connect(AC.destination);
  NOISE = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); const d = NOISE.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const src = AC.createBufferSource(); src.buffer = NOISE; src.loop = true;
  const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 380;
  const wg = AC.createGain(); wg.gain.value = 0.07; src.connect(lp).connect(wg).connect(master); src.start();
  const lfo = AC.createOscillator(); lfo.frequency.value = 0.07; const lg = AC.createGain(); lg.gain.value = 230; lfo.connect(lg).connect(lp.frequency); lfo.start();
  // everything that is struck in here is heard twice: once, and then from the trees
  room = grove(AC, master); bus = AC.createGain(); bus.connect(master); const send = AC.createGain(); send.gain.value = 0.22; bus.connect(send).connect(room); const away = AC.createGain(); away.connect(master); const far = AC.createGain(); far.gain.value = 0.5; away.connect(far).connect(room);
  voices = new Voices(AC, away, NOISE); score = new Score(AC, master, room, NOISE);
}
function nz(dur, type, f0, f1, q, vol, delay = 0) {
  if (!AC || !soundOn) return; const t = AC.currentTime + delay;
  const s = AC.createBufferSource(); s.buffer = NOISE; const f = AC.createBiquadFilter(); f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = AC.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.2); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(bus); s.start(t, Math.random()); s.stop(t + dur + 0.05);
}
function tone(f, dur, vol, type = 'sine', delay = 0, f1) {
  if (!AC || !soundOn) return; const t = AC.currentTime + delay;
  const o = AC.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = AC.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(bus); o.start(t); o.stop(t + dur + 0.05);
}
const SFX = {
  swing: (v = 1) => { nz(0.2, 'bandpass', 700, 3200, 1.3, 0.3 * v); nz(0.12, 'highpass', 2400, 5200, 0.8, 0.07 * v, 0.03); },
  dodge: () => { nz(0.2, 'lowpass', 1600, 300, 0.7, 0.24); nz(0.1, 'bandpass', 700, 300, 1, 0.12, 0.12); },
  light: (v = 0) => { const f = [587, 698, 784, 880, 1047][Math.min(4, v * 5 | 0)]; tone(f, 0.5, 0.035, 'sine'); tone(f * 2, 0.32, 0.016, 'triangle', 0.02); },
  home: () => { tone(3100, 0.03, 0.05, 'square'); tone(1240, 0.07, 0.06, 'triangle'); nz(0.03, 'highpass', 4200, 3000, 0.9, 0.22); },                 // the guard against the mouth of the scabbard
  out: () => { nz(0.24, 'bandpass', 2600, 7200, 3, 0.20); tone(4300, 0.5, 0.012, 'sine'); },
  clash: () => { [1320, 1987, 2710, 3530, 4410].forEach((f, i) => tone(f * rand(0.97, 1.03), 0.9 - i * 0.13, 0.07, 'triangle')); nz(0.08, 'highpass', 3000, 6000, 0.7, 0.4); },
  block: () => { [880, 1510, 2390].forEach((f, i) => tone(f * rand(0.98, 1.02), 0.5 - i * 0.1, 0.06, 'triangle')); nz(0.06, 'bandpass', 2400, 1400, 1, 0.3); },
  cut: () => { nz(0.22, 'lowpass', 3000, 320, 0.8, 0.5); tone(rand(120, 150), 0.2, 0.3, 'sine', 0, 48); },
  steel: (k = 1) => { const f = rand(0.92, 1.1), v = 0.030 + 0.045 * Math.min(1, k); [2140, 3310, 4720].forEach((h, i) => { tone(h * f, 0.42 - i * 0.1, v * (1 - i * 0.25), 'triangle'); tone(h * f * 0.98, 0.2, v * 0.6, 'triangle', rand(0.09, 0.15)); }); nz(0.04, 'highpass', 2600, 5000, 0.8, 0.12 * k); },
  knock: (k = 1) => { const f = k > 1 ? 0.45 : rand(0.9, 1.15), v = Math.min(1.6, k + 0.3); tone(310 * f, 0.09, 0.10 * v, 'triangle', 0, 170 * f); tone(240 * f, 0.08, 0.06, 'triangle', rand(0.10, 0.15), 150 * f); nz(0.07, 'bandpass', 900 * f, 420 * f, 1.4, 0.16 * v); },
  crack: () => { for (let i = 0; i < 3; i++) nz(0.018, 'bandpass', rand(1700, 2900), 1300, 6, 0.55 - i * 0.12, i * 0.028); tone(210, 0.05, 0.07, 'triangle', 0.01, 120); },
  scrape: () => { nz(0.42, 'bandpass', 3600, 6800, 7, 0.20); tone(2900, 0.5, 0.012, 'triangle', 0, 4100); },
  plop: () => { tone(420, 0.09, 0.05, 'sine', 0, 900); nz(0.12, 'bandpass', 900, 420, 1.4, 0.16, 0.02); },
  croak: () => { for (let i = 0; i < 5; i++) nz(0.030, 'bandpass', 760 + i * 24, 620, 9, 0.10, i * 0.052); },
  brush: (v = 1) => { if (v > 0) nz(0.62, 'bandpass', 2300, 3900, 0.9, 0.075 * v); },
  reed: () => nz(0.13, 'highpass', 3600, 5600, 0.7, 0.07),
  knee: () => { tone(96, 0.10, 0.05, 'sine', 0, 58); nz(0.10, 'lowpass', 380, 150, 0.8, 0.07); },
  drop: () => { tone(82, 0.16, 0.10, 'sine', 0, 44); nz(0.16, 'lowpass', 520, 160, 0.8, 0.12); },
  fell: () => { SFX.cut(); SFX.rattle(); nz(0.5, 'highpass', 5200, 2600, 0.5, 0.05, 0.05); tone(74, 0.45, 0.22, 'sine', 0.04, 36); },
  hurt: () => { nz(0.3, 'lowpass', 1400, 160, 0.7, 0.6); tone(196, 0.5, 0.16, 'sawtooth', 0, 92); tone(62, 0.6, 0.35, 'sine', 0, 30); },
  kill: () => { SFX.cut(); tone(55, 1.8, 0.25, 'sine', 0.05, 33); nz(1.6, 'lowpass', 900, 110, 0.5, 0.18, 0.1); },
  bell: () => { tone(392, 3.4, 0.07); tone(588.5, 2.8, 0.045); tone(790, 2.0, 0.025); },
  toll: () => { tone(131, 4.2, 0.16); tone(262, 3.2, 0.07); tone(349, 2.6, 0.04); nz(0.1, 'lowpass', 900, 200, 0.7, 0.25); },
  step: () => { nz(0.3, 'lowpass', 700, 200, 0.6, 0.16); tone(98, 0.8, 0.1, 'sine', 0, 60); },
  moon: () => { nz(0.4, 'bandpass', 1400, 4200, 2, 0.24); tone(880, 0.4, 0.05, 'triangle', 0, 1760); },
  thunder: () => { nz(0.16, 'highpass', 5000, 1200, 0.6, 0.5); nz(1.1, 'lowpass', 1200, 70, 0.5, 0.5, 0.04); },
  rise: () => { nz(0.7, 'lowpass', 500, 120, 0.6, 0.12); tone(70, 0.7, 0.06, 'sawtooth', 0.1, 45); },
  // a shell horn, and the same horn answering lower
  calls: () => { tone(208, 0.95, 0.10, 'sawtooth', 0, 233); tone(312, 0.9, 0.05, 'triangle', 0.03, 350); nz(0.8, 'bandpass', 420, 640, 3, 0.10); },
  sent: () => { tone(156, 0.5, 0.14, 'sawtooth', 0, 104); nz(0.3, 'bandpass', 900, 300, 1, 0.14); },
  roar: (v = 1) => { nz(1.6, 'bandpass', 300, 120, 0.8, 0.5 * v); tone(90, 1.5, 0.22 * v, 'sawtooth', 0, 55); tone(134, 1.3, 0.12 * v, 'sawtooth', 0.05, 70); },
  fire: () => { nz(1.6, 'lowpass', 2200, 600, 0.5, 0.45); nz(1.4, 'bandpass', 900, 400, 0.6, 0.25, 0.1); },
  draw: () => { tone(180, 1.0, 0.05, 'sawtooth', 0, 340); nz(0.7, 'bandpass', 900, 1600, 6, 0.05); },
  loose: () => { nz(0.16, 'bandpass', 1800, 500, 1.2, 0.35); tone(240, 0.25, 0.12, 'triangle', 0, 110); },
  slam: () => { nz(0.5, 'lowpass', 500, 60, 0.6, 0.9); tone(70, 0.6, 0.5, 'sine', 0, 28); },
  kiai: () => { tone(220, 0.5, 0.18, 'sawtooth', 0, 520); nz(0.5, 'bandpass', 700, 3600, 1.1, 0.5, 0.05); tone(60, 1.2, 0.3, 'sine', 0.12, 30); },
  smoke: () => { nz(0.35, 'lowpass', 1800, 200, 0.6, 0.3); tone(520, 0.12, 0.05, 'triangle', 0, 180); },
  boon: () => { tone(523, 1.4, 0.06); tone(784, 1.6, 0.05, 'sine', 0.12); tone(1046, 1.8, 0.035, 'sine', 0.24); },
  caw: (v = 1) => { const f = rand(560, 700); for (let i = 0; i < (Math.random() < .5 ? 2 : 3); i++) { tone(f, 0.20, 0.035 * v, 'sawtooth', i * 0.27, f * 0.74); nz(0.20, 'bandpass', f * 2.1, f * 1.5, 5, 0.16 * v, i * 0.27); } },
  wings: () => { for (let i = 0; i < 7; i++) nz(0.05, 'bandpass', rand(500, 900), 380, 1.2, 0.10 * (1 - i / 9), i * 0.055); },
  // the dead, somewhere in the fog
  moan: (v = 1) => { const f = rand(62, 96), d = rand(1.1, 2.1); tone(f, d, 0.05 * v, 'sawtooth', 0, f * rand(0.7, 1.15)); nz(d, 'bandpass', rand(380, 620), rand(260, 420), 7, 0.16 * v); },
  wind: (v = 1) => { nz(2.6, 'bandpass', 260, 620, 0.9, 0.30 * v); nz(2.0, 'bandpass', 900, 1700, 3, 0.07 * v, 0.35); },
  sigh: () => { nz(1.3, 'bandpass', 900, 380, 9, 0.22); tone(466, 1.2, 0.03, 'sine', 0, 330); },
  wail: () => { tone(520, 1.0, 0.07, 'sine', 0, 840); tone(531, 1.0, 0.05, 'sine', 0.03, 822); nz(0.9, 'bandpass', 1300, 2400, 11, 0.2); },
  ring: (v = 1) => { for (let i = 0; i < 6; i++) tone(rand(2300, 4600), rand(0.3, 0.9), 0.035 * v, 'triangle', i * 0.035); },
  rattle: () => { for (let i = 0; i < 7; i++) nz(0.035, 'bandpass', rand(1500, 3200), 1100, 5, rand(0.05, 0.16), i * rand(0.02, 0.05)); },
  bone: () => { nz(0.05, 'bandpass', 2300, 900, 3, 0.5); tone(rand(300, 420), 0.09, 0.14, 'triangle', 0.01, 170); SFX.rattle(); },
  foot: (v = 1) => { nz(0.075, 'lowpass', rand(420, 560), 150, 0.7, 0.085 * v); nz(0.05, 'bandpass', rand(1500, 2100), 900, 0.9, 0.022 * v, 0.012); },
  thud: (v = 1) => { nz(0.16, 'lowpass', 320, 60, 0.7, 0.35 * v); tone(58, 0.22, 0.22 * v, 'sine', 0, 32); },
  // the ground, going away from you and towards you
  quake: () => { nz(1.5, 'lowpass', 160, 60, 0.7, 0.9); nz(1.3, 'bandpass', 420, 130, 1.4, 0.28, 0.05); tone(44, 1.4, 0.4, 'sine', 0, 30); },
  // hemp under a weight, and small bells on the end of it
  lower: () => { for (let i = 0; i < 6; i++) nz(0.06, 'bandpass', rand(300, 520), rand(240, 380), 12, 0.20, i * rand(0.09, 0.15)); [1568, 2093, 2637].forEach((f, i) => tone(f * rand(0.99, 1.01), 1.5, 0.022, 'sine', 0.72 + i * 0.09)); },
  // one plucked string, and everything else a little further away
  read: () => { tone(587, 2.4, 0.13, 'triangle'); tone(1174, 1.4, 0.04, 'sine', 0.01); tone(293, 2.8, 0.07, 'sine', 0.02); nz(0.05, 'highpass', 4200, 6800, 0.8, 0.22); },
  raise: () => { tone(294, 1.6, 0.07); tone(440, 1.8, 0.06, 'sine', 0.15); tone(587, 2.0, 0.05, 'sine', 0.3); },
};
let heat = 0;
// the whole sky lights up, and for a moment every one of them has forgotten you
function gawk() { let n = 0; for (const e of enemies) if (!e.dead && e.state === 'fight' && !e.atk && !BOSS.has(e.kind) && e.stagger <= 0 && !(e.callT > 0 || e.ringT > 0)) { e.offT = 0.85; e.guarding = e.tok = false; e.drawT = e.showT = 0; n++; } return n; }
// the storm: a front crosses the clearing, and it takes everybody some way with it. The dead weigh less than you
const blown = () => run.sky === 'wind' && wind.s < 24 && Math.hypot(PUSH.x, PUSH.z) > 1.2;
function weather(dt) {
  if (run.sky !== 'wind' || run.phase !== 'fight') return;
  if ((run.gustT = (run.gustT ?? 3) - dt) <= 0) { run.gustT = rand(5.5, 8.5); wind.gale(VIEW.yaw + (Math.random() < 0.5 ? 1 : -1) * rand(1, 2.1), 1); SFX.wind(1.1); }
  if (!blown()) return; for (const f of [...players, ...enemies]) if (!f.dead && !f.down && f.state === 'fight' && !f.K?.poise) { const k = (f.isPlayer ? 0.10 : 0.30) * dt; f.move(PUSH.x * k, PUSH.z * k); }
  for (const a of arrows) { a.m.position.x += PUSH.x * 0.75 * dt; a.m.position.z += PUSH.z * 0.75 * dt; }
}
let voices = null, boltT = 6;
function wood(dt) {
  if (raining() > 0.8 && mode === 'play' && !paused && (boltT -= dt) <= 0) { boltT = run.sky === 'rain' ? rand(6, 10) : rand(7, 16); sheet(); if (run.sky === 'rain' && run.phase === 'fight') gawk(); if (soundOn && AC) { const far = rand(0.5, 1.7); nz(2.6, 'lowpass', 420, 60, 0.6, 0.5 / (0.6 + far), far); nz(1.4, 'lowpass', 900, 90, 0.5, 0.22 / (0.6 + far), far + 0.1); } }
  if (voices) voices.update(dt, { act: mode === 'title' ? 1 : +document.body.dataset.act || 1, calm: mode !== 'play' || !!panel || run.phase !== 'fight' || enemies.length < 2, rain: raining(), on: soundOn && !paused });
}
// ---- what is going on, for whoever plays along with it
const cue = what => { if (score && soundOn) score.cue(what, AC.currentTime); };
function drums() {
  if (!score || !soundOn || paused) return;
  const calm = mode !== 'play' || !!panel || (gameMode === 'horde' && run.phase !== 'fight'), who = dragon && !dragon.dead ? 'dragon' : run.marked && !run.marked.dead ? { lord: 'oni', master: 'master' }[run.marked.kind] || '' : '';
  heat += ((calm ? 0 : clamp(0.18 + enemies.length / 11 + (who ? 0.3 : 0), 0, 1)) - heat) * 0.03;
  score.update(AC.currentTime, { act: mode === 'title' ? 1 : +document.body.dataset.act || 1, heat, boss: who, half: who && (dragon && !dragon.dead ? dragon.storm : run.marked.woke) ? 1 : 0, calm, soft: mode !== 'title', dim: slowT > 0.12 || player && player.down });
}

// ---------- live tuning, and who the foes are ----------
const TUNE_DEF = [
  ['atkSpeed', 'Strike tempo (×, lower is faster)', 0.6, 1.6, 0.01, 1], ['reach', 'Blade reach (×)', 0.7, 1.4, 0.01, 1], ['step', 'Step into a strike (×)', 0, 2, 0.05, 1],
  ['parryWin', 'Parry window (s)', 0.08, 0.4, 0.01, 0.2], ['run', 'Run speed (m/s)', 3, 8, 0.1, 4.8],
  ['dodgeSpeed', 'Dodge speed (m/s)', 5, 20, 0.5, 14], ['dodgeTime', 'Dodge duration (s)', 0.15, 0.5, 0.01, 0.3], ['dodgeCD', 'Dodge recovery (s)', 0, 1, 0.01, 0.26],
  ['foeSpeed', 'Foe speed (×)', 0.5, 1.6, 0.05, 1], ['foeWind', 'Foe wind-up (×, higher is kinder)', 0.6, 1.8, 0.05, 1], ['strikers', 'More strikers at once', -2, 4, 1, 0]];
const TUNE = Object.fromEntries(TUNE_DEF.map(d => [d[0], d[5]]));
try { Object.assign(TUNE, JSON.parse(localStorage.getItem('sange-tune-9') || '{}')); } catch (e) {}
// how far a player's strike may step to find somebody, and how far it looks
const STEP = { cut: [2.1, 3.7], sweep: [1.5, 3.4], thrust: [3.6, 5.4] };
const HOT = 1.1;                                     // for this long after steel has met somebody, the next blow finds the next one from much further off: from one to another, and nobody walks
const PETALS = 5, LENT = 3;                           // a life, and how much more of it the tree will lend you
// Who they are. All of them are dead. `ring` is where they wait, `reach` where they
// strike from. `run` is how they walk, which is slowly; `rush` is what they do the
// moment they are let go, and it is not slow. `push` is how hard they lean on the ground to
// get there: a giant takes his time. `wind` stretches the wind-up: that
// stretch is the time you are given to read it.
const KIND = {
  zombie: { hp: 1, run: 1.4, push: 4, rush: 0, turn: 4.2, ring: 0, reach: 1.95, wind: 1.45, rest: [0.4, 1.0], atk: ['claw'], ki: 4 },
  bandit: { hp: 1, run: 1.35, push: 8, rush: 4.0, turn: 7, ring: 2.7, reach: 1.95, wind: 2.1, rest: [0.6, 1.4], atk: ['cut'], guards: 0.5, wrist: 0.45, ki: 5 },
  ronin: { hp: 2, run: 1.3, push: 7, rush: 3.5, turn: 6, ring: 2.6, reach: 2.05, wind: 2.0, rest: [0.7, 1.5], atk: ['cut', 'cut', 'sweep'], guards: true, ki: 7 },
  spear: { hp: 2, run: 1.3, push: 7, rush: 3.0, turn: 5, ring: 3.6, reach: 3.35, wind: 1.3, rest: [0.9, 1.7], atk: ['pike'], ki: 7 },
  archer: { hp: 1, run: 1.3, push: 6, turn: 5, ring: 8, reach: 14, wind: 1, rest: [2.4, 4.0], atk: [], ki: 6 },
  shinobi: { hp: 1, run: 3.4, push: 26, rush: 4.8, turn: 11, ring: 4, reach: 1.9, wind: 1.5, rest: [0.8, 1.6], atk: ['saix', 'stab'], guards: true, wrist: 0.6, ki: 8 },
  // catches the first cut in the sai and answers from behind; the second goes through
  // (his row is above) and the rest are what the wood itself sent
  glaive: { hp: 2, run: 1.3, push: 7, rush: 3.0, turn: 5, ring: 3.6, reach: 3.0, wind: 1.35, rest: [0.9, 1.7], atk: ['reap', 'reap', 'pike'], ki: 8 },
  gaki: { hp: 1, run: 2.2, push: 16, rush: 3.9, turn: 7, ring: 3.0, reach: 2.9, wind: 1.15, rest: [0.7, 1.6], atk: ['pounce'], ki: 5, mid: 0.5 },
  headless: { hp: 6, run: 0.95, push: 3.5, rush: 1.9, turn: 1.7, ring: 0, reach: 3.1, wind: 1, rest: [0.9, 1.7], atk: ['nodsweep', 'nodsweep', 'nodcut'], poise: 3, ki: 14 },
  // he hangs back and points: two of them come at once, one from each side. When he falls the rest have nobody to look at
  chief: { hp: 5, run: 1.6, push: 9, rush: 3.4, turn: 6, ring: 6.2, reach: 2.2, wind: 1.35, rest: [2.0, 3.2], atk: ['cut', 'sweep'], guards: true, ki: 14 },
  monk: { hp: 3, run: 1.3, push: 5, turn: 4, ring: 7, reach: 0, wind: 1, rest: [3.2, 5.0], atk: [], ki: 12 },
  ghost: { hp: 2, run: 1.7, push: 5, turn: 5, ring: 4.4, reach: 2.3, wind: 1, rest: [1.8, 3.0], atk: ['wail'], ki: 10 },
  troll: { club: true, hp: 16, run: 1.5, push: 3.2, turn: 2.1, ring: 0, reach: 3.5, wind: 1.55, rest: [0.9, 1.7], atk: ['smash', 'smash', 'swipe'], poise: 7, ki: 30 },
  oni: { club: true, hp: 7, run: 1.35, push: 3.6, turn: 2.6, ring: 0, reach: 2.75, wind: 1.25, rest: [0.9, 1.6], atk: ['smash', 'smash', 'swipe'], poise: 5, ki: 20 },
  lord: { club: true, hp: 48, run: 1.7, push: 3.6, rush: 2.6, turn: 2.6, ring: 0, reach: 3.3, wind: 1.65, rest: [1.2, 2.0], atk: ['smash', 'swipe'], poise: 24, ki: 40 },
  marked: { hp: 14, run: 1.7, push: 14, rush: 3.9, turn: 8, ring: 2.8, reach: 2.2, wind: 2.0, rest: [0.8, 1.6], atk: ['cut', 'sweep', 'thrust'], guards: true, poise: 6, ki: 20 },
  // two who are not in it: one sweeps, and one is only going across
  keeper: { hp: 9, run: 0.6, push: 5, turn: 2, ring: 0, reach: 0, wind: 1, rest: [1, 1], atk: [] },
  bearer: { hp: 9, run: 0.7, push: 5, turn: 2, ring: 0, reach: 0, wind: 1, rest: [1, 1], atk: [] },
  // you, as you were when you fell
  past: { hp: 11, run: 2.0, push: 16, rush: 4.2, turn: 9, ring: 2.8, reach: 2.15, wind: 1.95, rest: [0.7, 1.5], atk: ['cut', 'cut', 'sweep', 'thrust'], guards: true, poise: 6, ki: 30 },
  master: { hp: 130, run: 2.0, push: 16, rush: 4.3, turn: 9, ring: 2.8, reach: 2.7, wind: 1.9, rest: [1.0, 1.7], atk: ['cut', 'sweep', 'thrust'], guards: true, poise: 26, ki: 40 },
};

// how fast they come while they are still far off
const HASTE = { zombie: 2.6, bandit: 3.9, ronin: 3.6, spear: 3.4, glaive: 3.4, shinobi: 4.6, gaki: 4.2, chief: 3.2, oni: 2.2, troll: 2.1, headless: 1.7 };
const WIND = wind.now, PUSH = wind.push;
// ---------- fighters ----------
const ATK = {
  cut: { w: 0.26, a: 0.11, r: 0.36, reach: 2.0, arc: 0.6, lunge: 0.45 },
  sweep: { w: 0.34, a: 0.14, r: 0.42, reach: 2.1, arc: 1.25, lunge: 0.25 },
  thrust: { w: 0.28, a: 0.10, r: 0.4, reach: 2.45, arc: 0.32, lunge: 0.8 },
  claw: { w: 0.42, a: 0.14, r: 0.55, reach: 1.4, arc: 0.9, lunge: 0.85 },
  smash: { w: 0.78, a: 0.16, r: 0.95, reach: 2.6, arc: 0.8, lunge: 0.45 },
  swipe: { w: 0.72, a: 0.2, r: 0.85, reach: 2.45, arc: 1.5, lunge: 0.3 },
  kiai: { w: 0.34, a: 0.24, r: 0.55, reach: 3.3, arc: 4, lunge: 0 },
  pike: { w: 0.62, a: 0.12, r: 0.75, reach: 3.45, arc: 0.2, lunge: 0.55 },
  saix: { w: 0.32, a: 0.12, r: 0.5, reach: 1.75, arc: 0.7, lunge: 0.6 },
  stab: { w: 0.32, a: 0.2, r: 0.55, reach: 1.9, arc: 0.3, lunge: 1.0, lane: true },
  leap: { w: 0.42, a: 0.24, r: 0.8, reach: 1.7, arc: 0.45, lunge: 2.6, lane: true },
  pounce: { w: 0.62, a: 0.2, r: 0.8, reach: 1.15, arc: 0.6, lunge: 2.1, lane: true },
  reap: { w: 0.70, a: 0.22, r: 0.9, reach: 3.0, arc: 1.3, lunge: 0.35, heavy: true },
  nodsweep: { w: 1.10, a: 0.28, r: 1.15, reach: 3.0, arc: 1.75, lunge: 0.4, heavy: true },
  nodcut: { w: 1.20, a: 0.14, r: 1.25, reach: 3.2, arc: 0.24, lunge: 0.6, heavy: true, lane: true, hurt: 2 },
  wail: { w: 0.80, a: 0.18, r: 1.0, reach: 1.7, arc: 0.7, lunge: 1.1 },
  hurl: { w: 1.10, a: 0.12, r: 1.3, reach: 0, arc: 0, lunge: 0 },
};
class Fighter {
  constructor(o) {
    const kind = o.kind || 'ronin', K = KIND[kind] || KIND.ronin;
    Object.assign(this, { isPlayer: !!o.isPlayer, display: !!o.display, slot: o.slot || 0, name: o.name || '', blade: o.blade || 1, pos: new V3(o.x || 0, 0, o.z || 0), yaw: o.yaw || 0, kind, K, S: o.S || 1,
      state: 'fight', atk: null, dead: false, deadT: 0, parryT: 9, stagger: 0, stagSide: 1, flinch: 0, speedNow: 0, buffer: null, bowT: 0, running: false, bound: !!o.isPlayer,
      hp: o.isPlayer ? PETALS : K.hp, poise: K.poise || 0, openT: 0, openN: 0, fin: null, guards: !o.isPlayer && !o.clad && Math.random() < (K.guards || 0), guarding: false, guardP: K.wrist || 1, fade: 0, ringT: 0, raised: null, rock: null, guardT: 9, hold: false, steady: 0, go: new V3(), kv: new V3(), dv: new V3(), wv: new V3(), vel: new V3(),
      cd: 1, think: 0, strafe: 0, tok: false, tokT: 0, plan: [], quick: 1, seenAtk: null, wantStep: false, dashT: 0, onDone: null, busyKeys: null, busyT: 0,
      riseT: 0, riseN: 0, evT: 0, evCD: 0, evDir: 'back', evV: new V3(), evHit: null, evTot: 0.3, chain: 0, chainT: 9, spin: 0, riposteT: 0, drawT: 0, outT: 9,
      down: false, downT: 0, mercy: 0, ki: 0, killsN: 0, sp: null, cold: 1, hue: null, mail: 0, sword: SWORDS[0], iron: !!o.iron, blue: !!o.blue, clad: o.clad || 0, fall: 'front', lie: 4.5 });
    this.pup = new Puppet(scene, this);
  }
  remove() {
    if (this.gone) return; this.gone = true; this.pup.free(); if (this.rock) { scene.remove(this.rock); this.rock = null; }
    for (const o of [this.ring, this.tag, this.sign]) if (o) scene.remove(o); if (this.twig) this.twig.free();
  }
  // A dodge goes where it is pushed. `dir` picks the pose; foes only know left, right and back.
  evade(dir, wx, wz) {          // eyes: he keeps facing somebody while he goes
    if (this.dead || this.down || this.evT > 0 || this.evCD > 0) return false;
    if (this.isPlayer) { if (this.stagger > 0.12 || (this.atk && this.atk.phase === 'a')) return false; if (this.state === 'busy') { this.state = 'fight'; this.onDone = null; } else if (this.state !== 'fight') return false; this.atk = null; this.stagger = 0; this.spin = 0; }
    else if (this.atk || this.stagger > 0 || this.state !== 'fight') return false;
    this.eyes = false;
    if (wx === undefined) {
      const o = foeOf(this); let fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
      if (o && o !== this) { const l = Math.hypot(o.pos.x - this.pos.x, o.pos.z - this.pos.z) || 1; fx = (o.pos.x - this.pos.x) / l; fz = (o.pos.z - this.pos.z) / l; }
      const sd = dir === 'right' ? 1 : dir === 'left' ? -1 : 0;
      wx = sd ? -fz * sd - fx * 0.15 : -fx; wz = sd ? fx * sd - fz * 0.15 : -fz;
    } else {
      const l = Math.hypot(wx, wz) || 1; wx /= l; wz /= l;
      // with somebody close he keeps his eyes on him: which way this is, is seen from there. Nobody about, and he just goes
      const o = this.isPlayer ? watched(this) : null, was = this.yaw; if (o) this.yaw = Math.atan2(o.pos.x - this.pos.x, o.pos.z - this.pos.z);
      const d = angDiff(Math.atan2(wx, wz), this.yaw);
      dir = Math.abs(d) < 0.8 ? 'fwd' : Math.abs(d) > 2.3 ? 'back' : d > 0 ? 'left' : 'right';
      this.eyes = !!o && dir !== 'fwd'; if (o) { if (this.eyes) this.pup.turn = angDiff(was, this.yaw); else this.yaw = was; }
    }
    this.evDir = dir; this.evV.set(wx, 0, wz); this.evHit = this.isPlayer && spirits.on('dodge') ? new Set() : null;
    this.evTot = this.evT = TUNE.dodgeTime; this.evCD = TUNE.dodgeTime + TUNE.dodgeCD * (this.isPlayer ? 0.7 ** lvl('wind') * (this.sword.quick || 1) * (root('light') || 1) : 2); if (this.isPlayer) this.afterT = root('after') && root('after') + TUNE.dodgeTime; this.running = false; this.guarding = false;
    petals.stir(this.pos.x, this.pos.z, 16, wx * 9, wz * 9); mist.part(this.pos.x + wx * 0.8, this.pos.z + wz * 0.8, 1.3, 0.6, wx * 8, wz * 8);
    this.shadeT = 0; dust.emit(_w[0].set(this.pos.x, 0.06, this.pos.z), 5, 0.7, _w[1].set(-wx, 0, -wz), 0.12);
    SFX.dodge(); return true;
  }
  // the blade goes through the fog too, and the fog goes with the blade
  fan(a, sy, cy) {
    const k = (this.isPlayer ? 1 : 0.55) * (this.S || 1), x = this.pos.x, z = this.pos.z, s = a.back ? -1 : 1;
    if (!this.hush) { const n = this.isPlayer ? 5 : 3, w = a.spin ? 7 : a.type === 'sweep' ? 4 : 2; for (let i = 0; i < w; i++) { const u = a.spin ? i / w * 6.283 : this.yaw + (w > 1 ? (i / (w - 1) - 0.5) * 1.5 : 0); petals.stir(x + Math.sin(u) * 1.35, z + Math.cos(u) * 1.35, n, (Math.cos(u) * s * 0.8 + Math.sin(u) * 0.6) * 9 * k, (-Math.sin(u) * s * 0.8 + Math.cos(u) * 0.6) * 9 * k); } }
    if (a.spin) return mist.part(x, z, 2.1 * k, 0.8);
    if (a.type === 'thrust' || a.type === 'pike' || a.type === 'stab') { const tip = this.pup && this.pup.tipW; if (tip && !this.hush) a.line = needles.from(tip, this.hue ? 0.11 : this.isPlayer ? 0.065 : 0.035, this.isPlayer, this.hue); for (const d of [1.1, 2.1]) mist.part(x + sy * d, z + cy * d, 0.7 * k, 0.45, sy * 9 * k, cy * 9 * k); return; }
    if (a.type === 'wail') { for (const d of [0.7, 1.5, 2.4]) mist.part(x + sy * d, z + cy * d, 0.55 + d * 0.3, 0.8, sy * 13, cy * 13); petals.stir(x + sy, z + cy, 16, sy * 16, cy * 16); return; }
    if (a.type === 'pounce' || a.type === 'leap') { dust.emit(_w[0].set(x, 0.06, z), 7, 0.9, _w[1].set(-sy, 0, -cy), 0.2); return mist.part(x + sy * 0.6, z + cy * 0.6, 1.2, 0.6, sy * 9, cy * 9); }
    if (a.type === 'sweep') { for (const o of [-0.8, 0, 0.8]) { const u = this.yaw + o * s; mist.part(x + Math.sin(u) * 1.4, z + Math.cos(u) * 1.4, 0.9 * k, 0.4, Math.cos(u) * 7 * s * k, -Math.sin(u) * 7 * s * k); } return; }
    mist.part(x + sy * 1.2, z + cy * 1.2, 1.0 * k, 0.45, (sy * 4 + cy * 5 * s) * k, (cy * 4 - sy * 5 * s) * k);
  }
  // steel met steel, or bone: the arms take it
  kick() { this.flinch = Math.max(this.flinch, 0.45); }
  // `aim` comes from aimFor(): which way to turn, and how far to step to reach somebody
  attack(type, aim) {
    if (this.dead || this.down || this.state !== 'fight' || this.stagger > 0) return false;
    if (this.evT > 0.06) { if (this.isPlayer) this.buffer = { type, t: 0.4 }; return false; }
    if (this.atk) { if (type === 'kiai' && this.atk.type !== 'kiai' && this.atk.phase !== 'a') { this.atk = null; this.spin = 0; } else { if (type !== 'kiai') this.buffer = { type, t: 0.4 }; return false; } }
    const me = this.isPlayer, s = ATK[type], basic = type === 'cut' || type === 'sweep' || type === 'thrust';
    const mine = me && ME[type], m = me ? 0.74 * quick() * TUNE.atkSpeed * (1 - 0.1 * lvl('flow')) * (this.sword.tempo || 1) : 1, wind = me || this.display ? 1 : this.K.wind * TUNE.foeWind / this.quick * (worn1('wick') ? 1.14 : 1) * (grim('swift') ? 0.8 : 1);
    // riposte: the strike that answers a parry has no wind-up to speak of and no guard can meet it
    const rip = me && basic && this.riposteT > 0, step = aim ? aim.step : me && this.running && this.speedNow > 3 ? 2.3 : null;
    const dash = me && !rip && basic && type !== 'sweep' && step > 1.75;
    const ch = this.chain = basic && this.chainT < 0.5 ? (this.chain + 1) % 3 : 0, spin = type === 'kiai' || (type === 'sweep' && (ch === 2 || me && !!this.sword.round && !rip));
    const a = this.atk = { type, ch, spin, rip, dash: dash && !ch, phase: 'w', t: 0, T: 0, n: 0, done: new Set(), hit: false, spec: s,
      dw: s.w * m * wind * (ch ? 0.72 : 1) * (rip ? 0.6 : 1) * (dash ? 1.2 : 1), da: spin ? 0.3 : dash ? 0.17 : s.a, dr: s.r * m * (ch === 2 ? 1.25 : 1) / (me ? 1 : this.quick),
      aim: aim ? aim.yaw : null, on: aim && aim.on || (type === 'thrust' ? 0.6 : 0.84), yaw0: this.yaw, v0: me ? Math.min(6, this.evT > 0 ? 3 : Math.hypot(this.vx || 0, this.vz || 0)) : 0,
      lunge: step === null ? s.lunge * (ch === 2 ? 1.4 : 1) : step, arc: mine ? (spin ? 4 : mine[1] + (ch === 2 ? 0.25 : 0)) : s.arc, reachB: mine ? mine[0] - s.reach + (ch === 2 ? 0.3 : 0) : 0 };
    // the sword still in its scabbard: then the draw is the blow. `back`: from his left to his right
    a.iai = me && !rip && !ch && this.sheathed && this.outT < 0.1 && (type === 'cut' || type === 'sweep') && !a.dash; a.back = ch === 1 || a.iai || rip && type === 'cut'; if (me) this.sheathed = false; if (a.back && ch !== 1) this.chain = 1;          // that leaves it high on his right: what follows is the one from above
    if (me && basic) ending(this, a);
    if (me && type === 'kiai') this.mercy = Math.max(this.mercy, 0.8);                  // once the breath is drawn nothing stops it
    this.hue = me ? spirits.hue(type) || null : this.hue0 || null;
    if (rip) { this.riposteT = 0; sparks.emit(_w[0].set(this.pos.x, 1.2, this.pos.z), 10, 1.6, null, 0.8); }
    if (a.dash) petals.stir(this.pos.x, this.pos.z, 14, Math.sin(this.yaw) * 6, Math.cos(this.yaw) * 6);
    if (me && a.lunge > 0.5) this.vx = this.vz = 0;          // it is in the step now
    this.running = false; this.guarding = false;
    return true;
  }
  // a body has weight: it takes a moment to get to a pace, and it does not stop dead. `push` is how
  // hard this one can lean on the ground, in metres a second, a second
  pace(vx, vz, dt) {
    const w = this.wv, on = Math.hypot(w.x, w.z), most = (this.K.push || 8) * (Math.hypot(vx, vz) < on ? 1.7 : 1) * dt; let dx = vx - w.x, dz = vz - w.z; const l = Math.hypot(dx, dz); if (l > most) { dx *= most / l; dz *= most / l; }
    const got = this.walk((w.x + dx / 2) * dt, (w.z + dz / 2) * dt); w.x += dx; w.z += dz; this.speedNow = Math.hypot(w.x, w.z) * got;
  }
  // what is left of a run when he does something else
  coast(dt, k = 14) { const w = this.wv; if (w.x * w.x + w.z * w.z < 1e-4) { w.x = w.z = 0; return; } const e = (1 - Math.exp(-k * dt)) / k; this.move(w.x * e, w.z * e); const q = Math.exp(-k * dt); w.x *= q; w.z *= q; }
  move(dx, dz) {
    this.pos.x += dx; this.pos.z += dz;
    for (const c of COLS) {
      const ox = this.pos.x - c.x, oz = this.pos.z - c.z, d = Math.hypot(ox, oz), m = c.r + 0.3;
      if (d < m && d > 1e-4) { this.pos.x = c.x + ox / d * m; this.pos.z = c.z + oz / d * m; }
    }
    if (this.bound) { const r = Math.hypot(this.pos.x, this.pos.z); if (r > RING) { this.pos.x *= RING / r; this.pos.z *= RING / r; } }
  }
  // Walking, not thrown. Whoever walks straight into a stone goes round it, by the side he is on already, and keeps to that side until his way
  // is clear, so two stones close together do not hold him. Nobody treads air: what comes back is how much of the step he got
  walk(dx, dz) {
    const l = Math.hypot(dx, dz), P = this.pos, x = P.x, z = P.z; if (l < 1e-5) return 1; const hx = dx / l, hz = dz / l;
    const step = (a, b) => { P.set(x, P.y, z); this.move(a, b); return Math.min(1, Math.hypot(P.x - x, P.z - z) / l); }, near = k => COLS.filter(c => Math.hypot(x - c.x, z - c.z) < c.r + 0.3 + k), touch = Math.max(0.05, l), on = near(this.bend ? 0.9 : touch);
    const way = on.some(c => (c.x - x) * hx + (c.z - z) * hz > 0 && Math.abs((c.x - x) * hz - (c.z - z) * hx) < c.r + 0.29), went = step(dx, dz), left = ((P.x - x) * hz - (P.z - z) * hx) / l; if (!way) { this.bend = 0; return went; }
    if (!this.bend && ((P.x - x) * hx + (P.z - z) * hz) / l > 0.35) return went; const s = this.bend ||= left < 0 ? -1 : 1; if (left * s > 0.35) return went;
    const out = near(touch).map(c => { const d = Math.hypot(x - c.x, z - c.z) || 1; return [(x - c.x) / d, (z - c.z) / d, c]; }), rim = Math.hypot(x, z), all = this.bound && rim > RING - 0.05 ? [...out, [-x / rim, -z / rim]] : out;
    let best = null, most = -2; for (const n of out) { const tx = -s * n[1], tz = s * n[0], k = tx * hx + tz * hz; if (k > most && all.every(o => tx * o[0] + tz * o[1] > -0.05)) { most = k; best = [tx, tz, n[2]]; } }
    if (!out.length) return went; if (!best) { this.bend = -s; P.set(x, P.y, z); return 0; }
    const got = step(best[0] * l * 0.85, best[1] * l * 0.85), c = best[2], d = Math.hypot(P.x - c.x, P.z - c.z), m = c.r + 0.305; if (d > m && d < m + 0.03) { P.x = c.x + (P.x - c.x) / d * m; P.z = c.z + (P.z - c.z) / d * m; this.move(0, 0); } return got;
  }
  tick(dt) {
    if (this.kv.lengthSq() > 1e-3) { this.move(this.kv.x * dt, this.kv.z * dt); this.kv.multiplyScalar(Math.exp(-7 * dt)); }
    if (this.dead) { this.deadT += dt; return; }
    if (this.pastT > 0 && (this.pastT -= dt) <= 0) this.past = null;
    this.outT += dt; this.parryT += dt; this.guardT += dt; this.chainT += dt; this.busyT += dt;
    if (this.openT > 0) { this.openT -= dt; if (this.stagger <= 0) this.openT = 0; } if (this.fin && (!this.fin.atk || this.fin.atk.fin !== this)) this.fin = null;
    if (this.riposteT > 0) this.riposteT -= dt; if (this.afterT > 0) this.afterT -= dt; if (this.stagger > 0) this.stagger -= dt; if (this.mercy > 0) this.mercy -= dt; if (this.evCD > 0) this.evCD -= dt;
    if (this.guardT > 0.9) this.guardP = Math.min(this.isPlayer ? 1 : this.K.wrist || 1, this.guardP + dt * (this.guarding ? 0.25 : 0.6));
    if (this.down) { this.downT -= dt; this.speedNow = 0; if (this.downT <= 0) bleedOut(this); return; }
    if (this.evT > 0) {
      this.evT -= dt;
      const u = Math.max(0, this.evT / this.evTot), sp = (blown() ? 1 + clamp((PUSH.x * this.evV.x + PUSH.z * this.evV.z) * 0.09, -0.25, 0.45) : 1) * (this.isPlayer ? TUNE.dodgeSpeed * (1 + 0.06 * lvl('wind')) : this.evSp || 7) * (0.3 + 0.7 * u);
      this.move(this.evV.x * sp * dt, this.evV.z * sp * dt); this.speedNow = sp;
      if (this.evHit) shadeCut(this);
      if (this.evT <= 0 && !this.isPlayer) this.offT = 0.42;          // he lands, and has to find his feet
    }
    if (this.buffer) { this.buffer.t -= dt; if (this.buffer.t <= 0) this.buffer = null; }
    if ((this.state === 'bow' || this.state === 'busy') && this.isPlayer) { this.bowT -= dt; if (this.bowT <= 0) { const f = this.onDone; this.state = 'fight'; this.onDone = null; if (f) f(); } }
    const a = this.atk; if (!a) { this.spin = 0; if (this.buffer && this.isPlayer && this.evT <= 0.06 && this.stagger <= 0) this.again(); return; }
    if (a.phase === 'w' && this.isPlayer && drawnBack(this, a, dt)) return;
    a.t += dt; a.T += dt;
    const to = this.isPlayer && a.aim !== null ? a.aim : this.yaw, sy = Math.sin(to), cy = Math.cos(to), far = a.lunge * (this.isPlayer ? TUNE.step : 1);
    if (this.isPlayer) {                               // he brings the speed he had, is there when the steel is, and what is left of it runs out under him
      const s = stepOf(a, far), l = far * (s - (a.went || 0)); if (l) this.move(sy * l, cy * l); a.went = s;
    } else if (a.phase === 'a') {                      // the dead only once the blow has started, so that leaving the mark works
      const u = Math.min(1, a.t / a.da), s = u * (2 - u), l = far * (s - (a.went || 0)); if (l) this.move(sy * l, cy * l); a.went = s;
    }
    if (a.phase === 'w' && !a.swung && a.t >= a.dw - 0.07) { a.swung = true; if (!this.display) { this.fan(a, sy, cy); SFX.swing(this.isPlayer ? 1 : 0.5); } }          // you hear it coming
    if (a.line) { if (a.phase === 'r' || a.line.t.value > 1) a.line = null; else a.line.b.value.copy(this.pup.tipW); }          // the streak a point leaves is where the point has been
    if (this.isPlayer && !this.display && !a.bounce && (a.phase === 'a' || a.phase === 'w' && a.t > a.dw - 0.085)) { swing(this, a, dt); if (a.phase === 'w' && a.t < a.dw && crosses(a)) checkHit(this, a); if (this.atk !== a || a.bounce) return; }
    if (a.phase === 'w' && a.t >= a.dw) {
      a.phase = 'a'; a.t = 0; if (a.big) loosed(this, a); if (a.fin) decide(this, a, a.fin);
      if (this.isPlayer && a.ch === 2 && a.type === 'cut' && lvl('hare:cut')) throwCrescent(this, this.yaw, lvl('hare:cut'), true);
      if (a.type === 'hurl') throwRock(this, a);
      if (a.moon) for (const k of [-0.42, 0, 0.42]) throwCrescent(this, this.yaw + k, 1, false);
    }
    else if (a.phase === 'a') {
      if (a.spin && a.type !== 'kiai') this.spin = Math.PI * 2 * ease(Math.min(1, a.t / a.da));
      if (!this.display) checkHit(this, a);
      if (this.atk === a && a.t >= a.da) { if (this.isPlayer && a.n >= 3 && a.type !== 'kiai') deed(this, 'three'); a.phase = 'r'; a.t = 0; this.spin = 0; }
    } else if (a.phase === 'r' && (a.t >= a.dr || (this.buffer && this.isPlayer && a.t >= a.dr * (a.ch < 2 ? 0.34 : 0.6)) || (this.isPlayer && a.type !== 'kiai' && a.t >= a.dr * (a.ch < 2 ? 0.45 : 0.6) && Math.hypot(this.go.x, this.go.z) > 0.5))) {   // a queued strike cuts the recovery short: that is the chain
      this.atk = null; this.chainT = 0; this.tok = false; if (!this.isPlayer && this.K.ring && !this.plan.length) this.backT = rand(0.45, 0.9);          // and out again, before it is answered
      if (this.buffer) this.again();
    }
  }
  again() { const b = this.buffer; this.buffer = null; this.attack(b.type, this.isPlayer ? aimFor(this, b.type) : undefined); }
  visual(dt) {
    this.flinch *= Math.exp(-5 * dt); if (this.fade > 0 && !this.gone2 && !this.coming) this.fade = Math.max(0, this.fade - dt * 3.4); this.pup.update(dt, WIND);
    if (this.kind === 'troll') carryRock(this);
    if (this.dead) return;
    if (this.atk && this.atk.phase === 'a' && !this.hush && dt > 0) this.brush();
    // whoever moves faster than the eye leaves the ink of himself behind
    const quick = this.evT > this.evTot * 0.4 ? this.evV : this.atk && this.atk.dash && this.atk.phase === 'a' ? _w[4].set(Math.sin(this.yaw), 0, Math.cos(this.yaw)) : null;
    if (quick && !this.hush && this.pup.body && (this.shadeT = (this.shadeT || 0) - dt) <= 0) { this.shadeT = light3D ? 0.14 : 0.055; shades.leave(this.pup.body, quick.x * 0.4, quick.z * 0.4, this.isPlayer ? 1 : 0.7); } else if (!quick) this.shadeT = 0;
    // a foot comes down: straw on earth for a man, and the heavy ones are heard before they are seen
    if (this.pup.body.standing && this.pup.body.sole2) for (const F of this.pup.body.sole2) if (F.land) {
      F.land = false; if (this.hush) continue;
      if (this.isPlayer) { const v = Math.min(1, this.speedNow / 4.8); SFX.foot(0.45 + 0.55 * v); if (v > 0.4) petals.stir(F.at.x, F.at.z, 2, this.go.x * 3, this.go.z * 3); }
      else if (this.K.club && this.state === 'fight') { SFX.thud(this.S > 1.5 ? 1 : 0.6); shake = Math.max(shake, 0.03 * this.S); dust.emit(_w[0].set(F.at.x, 0.05, F.at.z), 3, 0.4, null, 0.1); petals.stir(F.at.x, F.at.z, 5, 0, 0); }
    }
    if (this.isPlayer) return;
    // the instant his aim is fixed, light runs down the edge: from here he cannot follow you
    const a = this.atk; if (a && a.phase === 'w' && !a.told && a.t > a.dw * 0.55) { a.told = true; if (this.pup.tipW) glint(this); const q = foeOf(this); if (q && q.pos.distanceTo(this.pos) < 5) feel(q, 'told'); }
  }
  // a blade does not only meet people: it goes through the pale grass, and it stops in a tree
  brush() {
    const a = this.atk, t = this.pup.tipW, b = this.pup.baseW; if (!t || !b || !this.pup.trail) return;
    let n = 0; for (const k of [1, 0.6]) { const x = b.x + (t.x - b.x) * k, z = b.z + (t.z - b.z) * k, y = b.y + (t.y - b.y) * k - ground(x, z); if (y > 0.1) n += reap.at(x, y, z); } if (n && !a.reaped) { a.reaped = true; SFX.reed(); }
    if (a.bark) return; const dx = t.x - b.x, dz = t.z - b.z, l = dx * dx + dz * dz || 1;
    for (const c of COLS) { if (!c.bloom) continue; const u = clamp(((c.x - b.x) * dx + (c.z - b.z) * dz) / l, 0, 1), x = b.x + dx * u, z = b.z + dz * u, q = Math.hypot(x - c.x, z - c.z); if (q > c.r + 0.06) continue;
      a.bark = true; const y = b.y + (t.y - b.y) * u, k = c.r / (q || 1), X = c.x + (x - c.x) * k, Z = c.z + (z - c.z) * k, big = this.K && this.K.club; SFX.knock(big ? 1.4 : 0.7); chips.emit(_w[3].set(X, Math.max(0.1, y - ground(X, Z)), Z), big ? 26 : 10, 1.5, null, 0.9);
      if (big || !c.shed || Math.abs(time - c.shed) > 0.7) { c.shed = time; for (let i = 0; i < (big ? 9 : 4); i++) petals.burst(c.x + rand(-1.9, 1.9) * c.bloom, rand(2.6, 4.4), c.z + rand(-1.9, 1.9) * c.bloom, big ? 14 : 9); } return; }
  }
  // ---------- what the foes do ----------
  // Everyone who is not striking keeps moving: a crowd that stands waiting for its
  // turn is scenery. `tok` is a licence to strike, and strikers() says how many
  // there are; that number is how hard the fight is.
  ai(dt) {
    const e = this; if (e.dead) return;
    if (e.sp) { spirits.tick(e, dt / (e.cold || 1)); if (e.dead) return; }
    if (e.state === 'drop') return e.fallIn(dt);
    if (e.state === 'rise') { e.riseT -= dt; e.speedNow = 0; if (e.riseT <= 0) e.state = 'fight'; return; }
    // standing in the fog, not yet sure what it heard
    if (e.state === 'lurk') { e.speedNow = 0; const q = foeOf(e); if (q) { const d = Math.hypot(q.pos.x - e.pos.x, q.pos.z - e.pos.z); e.yaw = turn(e.yaw, Math.atan2(q.pos.x - e.pos.x, q.pos.z - e.pos.z), 0.7 * dt); if ((e.riseT -= dt * (run.sky === 'fog' ? 0.3 : 1)) <= 0 || d < (run.sky === 'fog' ? 2.6 : 5) || e.hp < e.maxHp) { e.state = 'fight'; if (e.K.club) e.shows0(); else if (Math.random() < 0.5) SFX.moan(0.6); } } return; }
    if (Math.hypot(e.pos.x, e.pos.z) < RING) e.bound = true;
    const p = foeOf(e);
    if (!p) return e.stray(dt);
    const dx = p.pos.x - e.pos.x, dz = p.pos.z - e.pos.z, d = Math.max(0.01, Math.hypot(dx, dz)), fx = dx / d, fz = dz / d, face = Math.atan2(dx, dz);
    if (e.hid > 0) { e.hid -= dt; e.fade = 1; e.wv.set(0, 0, 0); e.speedNow = 0; e.tok = e.guarding = false; return; }          // the crow has him
    if (e.dashT > 0) { // a shinobi between two places
      e.dashT -= dt; e.move(e.dv.x * dt, e.dv.z * dt); e.wv.copy(e.dv).multiplyScalar(0.25); e.speedNow = 5; e.yaw = turn(e.yaw, Math.atan2(e.dv.x, e.dv.z), 14 * dt);
      if (e.dashT <= 0) dust.emit(_w[0].set(e.pos.x, 0.6, e.pos.z), 9, 0.9, null, 0.4); return;
    }
    e.cd -= dt; e.think -= dt; if (e.thirst > 0) e.thirst -= dt;
    if (e.atk && e.atk.phase === 'w' && e.atk.t < e.atk.dw * 0.4 && e.sees(p, d, face)) { e.atk = null; e.tok = false; e.guarding = true; e.cd = 0.3; return e.pace(0, 0, dt); }          // hardly begun, he can still think better of it
    // the aim is fixed for the last part of a wind-up, so leaving the mark works
    if (e.atk) { e.yaw = turn(e.yaw, face, (e.atk.phase === 'w' && e.atk.t < e.atk.dw * 0.55 ? 3.4 : 0) * dt); e.coast(dt); e.speedNow = 0; e.running = false; return; }
    if (e.stagger > 0) { e.wv.set(0, 0, 0); e.speedNow = 0; e.running = e.guarding = e.tok = false; e.plan.length = 0; e.drawT = 0; e.showT = 0; return; }
    if (e.evT > 0) return; if (e.offT > 0) { e.offT -= dt; e.guarding = e.running = false; if (e.offT <= 0 && ANSWERS.has(e.kind) && Math.random() < 0.55 && d < 3.6 && licence(e)) e.cd = 0; return e.pace(0, 0, dt); }
    if (e.avoids(p, d, face)) return;
    if (e.showT > 0) { e.yaw = turn(e.yaw, face, 2.2 * dt); e.running = e.guarding = false; return e.showing(dt); }
    if (e.enraged === 1) { e.enraged = 2; if (e.state === 'fight' && e.shows0()) return e.showing(dt); }
    if (e.state === 'enter' || e.state === 'bow') { // a duel begins with a bow
      e.yaw = turn(e.yaw, face, 5 * dt);
      if (e.state === 'enter') { const s = 1.3; e.pace(fx * s, fz * s, dt); if (d < 5.4) { e.state = 'bow'; e.bowT = 1.5; e.speedNow = 0; SFX.bell(); } }
      else { e.speedNow = 0; e.bowT -= dt; if (e.bowT <= 0) { e.state = 'fight'; e.cd = 0.5; } }
      return;
    }
    if (e.drawT < 0.85) e.yaw = turn(e.yaw, face, e.K.turn * dt);      // an archer's aim, too, is fixed before the arrow goes
    if (e.think <= 0) { e.think = rand(0.5, 1.3); e.strafe = e.place(p, d); }
    if (e.tok && (e.tokT -= dt) <= 0) { e.tok = false; e.cd = Math.max(e.cd, 0.6); }
    if (d > 2.9 && d < 9.5 && e.bound && e.state === 'fight' && !e.tok && !(e.drawT > 0 || e.ringT > 0 || e.gone2 > 0 || e.coming || e.K.club) && (e.itch = (e.itch ?? rand(1, 8)) - dt) <= 0) { e.itch = rand(6, 15); if (e.cd < 1 && enemies.length < 4) e.itch = 1; else if (enemies.reduce((n, o) => n + (o.showT > 0), 0) < 2 && e.shows0()) return e.showing(dt); }
    if (e.kind === 'archer') return e.archerAI(dt, p, d, fx, fz);
    if (e.kind === 'chief' && e.commands(dt, p, d)) return;
    if (e.kind === 'monk') return e.monkAI(dt, d, fx, fz);
    if (e.kind === 'ghost' && e.ghostAI(dt, p, d)) return;
    if ((e.kind === 'gaki' && !e.tok || e.thirst > 0) && e.starves(dt, d)) return;
    if (e.kind === 'shinobi' && e.slip(p, d)) return;
    const K = e.K, reach = K.reach, may = e.tok || (e.cd <= 0 && d < reach + 4.5 && licence(e));
    const sees = e.sees(p, d, face);
    e.guarding = e.guards && e.guardP > 0.05 && (sees || !may && d < 5);
    if (may && !sees && d < reach && Math.abs(angDiff(face, e.yaw)) < 0.45 && !e.waits(d < reach)) return e.choose(d);
    if ((e.kind === 'master' || e.kind === 'past') && may && d > 3.6 && d < 7 && e.cd <= 0 && Math.random() < 1.6 * dt) return e.lungeAt(d);
    if (e.kind === 'shinobi' && may && d > 3 && d < 4.8 && e.cd <= 0 && Math.random() < 2 * dt) { e.attack('leap'); e.wantStep = true; e.cd = rand(...K.rest) * e.rush; return; }
    if (e.kind === 'troll' && d > 5.2 && d < 13 && e.cd <= 0 && Math.random() < (e.threw ? 0.9 : 6) * dt && licence(e)) { e.attack('hurl'); e.threw = true; SFX.roar(0.25); e.cd = rand(2.4, 3.6); return; }
    const near = may || !K.ring ? reach * 0.82 : K.ring; let radial = d > (may || !K.ring ? Math.min(near + 0.3, reach * 0.94) : near + 0.3) ? 1 : d < near - 0.6 ? -0.65 : 0;
    // not his turn. He gives ground after a blow, or when the one beside him goes down; and now and then he comes half a step and thinks better of it
    if (e.backT > 0) e.backT -= dt; if (!may && K.ring && K.rush) { if ((e.itchF = (e.itchF ?? rand(2, 6)) - dt) < -0.95) e.itchF = rand(3, 8); if (e.backT > 0 || d > near + 1.6 || d < reach * 0.8) e.itchF = Math.max(e.itchF, 0.4); }
    const gives = !may && e.backT > 0 && d < near + 2, feint = !may && !gives && e.itchF < 0 ? e.itchF > -0.45 ? 1 : -1 : 0; if (gives) radial = -1; else if (feint) radial = feint;
    // let go, it covers the last few metres at a run
    e.rushing = may && !!K.rush && radial > 0 && (e.rushing || d > reach + 0.9);
    e.hastens = e.state === 'fight' && !e.rushing && !gives && !feint && radial > 0 && d > near + (e.hastens ? 0.7 : 1.5) && HASTE[e.kind] || 0;          // nobody strolls up to a fight
    const pace = (e.rushing ? K.rush : gives || feint ? Math.max(K.run, (K.rush || 0) * 0.62) : e.hastens || K.run * (d > 6 ? 1.25 : may ? 1 : 0.7)) * e.quick * TUNE.foeSpeed, side = e.strafe * (radial > 0 && d > 5 ? 0.12 : may ? e.rushing && d > reach + 1.5 ? 0.5 : 0.1 : gives || feint ? 0.25 : 0.7);          // he comes in on a curve
    const vx = (fx * radial - fz * side) * pace, vz = (fz * radial + fx * side) * pace;
    e.pace(vx, vz, dt); e.running = e.rushing || e.hastens > 2.8;
  }
  // Where he waits. They do not stand in a heap: each goes to where there is most room round you, until you are in the
  // middle of them. When there is room enough they go round with one another, now one way and now the other
  place(p, d) {
    const e = this; if (!e.K.ring || d > 8.5) return Math.random() < 0.25 ? 0 : Math.random() < 0.5 ? -1 : 1; const me = Math.atan2(e.pos.x - p.pos.x, e.pos.z - p.pos.z); let up = 6.28, down = 6.28;
    for (const o of enemies) { if (o === e || o.dead || o.lock !== p || !o.K.ring || o.state !== 'fight') continue; const x = o.pos.x - p.pos.x, z = o.pos.z - p.pos.z; if (x * x + z * z > 60) continue; const g = angDiff(Math.atan2(x, z), me), a = g < 0 ? g + 6.283 : g; up = Math.min(up, a); down = Math.min(down, 6.283 - a); }
    if (Math.min(up, down) < 1.25 && Math.abs(up - down) > 0.35) { e.think = Math.min(e.think, 0.6); return up > down ? 1 : -1; }
    return Math.random() < 0.35 ? 0 : Math.sin(time * 0.31 + p.slot * 2) > 0 ? 1 : -1;
  }
  // He sees the first of your blows coming, and is not there. Under a sweep, aside from a point, back from an edge. It is not
  // for nothing: he lands badly, and what follows finds him. One man at a time, and not every time
  avoids(p, d, face) {
    const e = this, a = p.atk, odds = NIMBLE[e.kind]; if (!odds || !a || a === e.seenAtk || a.phase !== 'w' || a.t < a.dw * 0.3 || d > 4.2) return false; e.seenAtk = a;
    if (a.ch || a.rip || a.spin || a.fin || a.flash || a.big || a.type === 'kiai' || e.clad > 0 || e.iron || e.cold > 1.2 || time < (e.windT || 0) || time < (p.missT || 0) || Math.hypot(e.pos.x, e.pos.z) > RING - 0.6) return false;
    if (Math.abs(angDiff(face, e.yaw)) > 1 || Math.abs(angDiff(a.aim ?? p.yaw, face + Math.PI)) > (a.type === 'sweep' ? 1 : 0.45) || Math.random() > odds * (0.35 + 0.65 * Math.min(1, run.stage / 6))) return false;
    const low = a.type === 'sweep' && DUCKS.has(e.kind), back = !low && (a.type === 'sweep' || a.type === 'cut' && e.kind !== 'shinobi' && Math.random() < 0.4), side = Math.random() < 0.5 ? 'left' : 'right';
    if (!e.evade(low || back ? 'back' : side)) return false; e.evTot = e.evT = 0.36; e.evSp = back ? 8.5 : 6.4; if (low) { e.evV.set(0, 0, 0); e.evDir = 'low'; }
    e.windT = time + rand(3.2, 5.5); p.missT = time + 1.7; e.tok = false; e.guardT = 0; e.cd = Math.max(e.cd, 0.5); if (!known.has('slipped')) { taught('slipped'); say('隙', 'He got out of the way. Where he lands he is open: strike again'); } return true;
  }
  // a light on the ground is worth more to it than you are, unless you are standing on it
  starves(dt, d) {
    const e = this; if ((e.fed || 0) >= SATED || d < 1.7 && !e.thirst) return false; let k = null, near = e.thirst > 0 ? 14 : 7; for (const s of souls.all) { if (!s.hang || s.pink || s.t < 0.2) continue; const q = Math.hypot(s.x - e.pos.x, s.z - e.pos.z); if (q < near) { near = q; k = s; } }
    if (!k) return false; const x = k.x - e.pos.x, z = k.z - e.pos.z, l = Math.hypot(x, z) || 1, v = near < 0.4 ? 0 : (e.K.rush || 2.6) * 0.85 * e.quick * TUNE.foeSpeed; e.yaw = turn(e.yaw, Math.atan2(x, z), 9 * dt); e.guarding = false; e.pace(x / l * v, z / l * v, dt); e.running = v > 0; return true;
  }
  // the first cut of three, and from the front: he has time to put his own in the way of it
  sees(p, d, face) { const a = p.atk; return this.guards && !this.K.poise && this.guardT > 1.5 && this.guardP > 0.05 && !!a && a.phase === 'w' && !a.ch && !a.spin && d < 3.4 && Math.abs(angDiff(face, this.yaw)) < 0.8 && Math.abs(angDiff(a.aim ?? p.yaw, face + Math.PI)) < 0.5; }
  // a dead man with time on his hands: he points at you, he puts his neck right, he bangs his spear on the ground
  shows0() { const e = this, w = showOf(e.kind); if (!w) return false; e.show = w.n; e.showT = w.T; e.shows = (e.shows || 0) + 1; e.running = false; if (e.kind === 'gaki') SFX.rattle(); else if (e.kind === 'ghost') SFX.sigh(); else if (w.n === 'Points') SFX.moan(0.5); return true; }
  // he comes to a stop first, and then does it
  showing(dt) { if (Math.hypot(this.wv.x, this.wv.z) > 0.12) return this.pace(0, 0, dt); this.wv.x = this.wv.z = 0; this.speedNow = 0; this.showT -= dt; }
  // out of the redwoods, straight down. First the needles come, and then he does
  fallIn(dt) {
    const e = this; e.speedNow = 0; const p = foeOf(e); if (p) e.yaw = turn(e.yaw, Math.atan2(p.pos.x - e.pos.x, p.pos.z - e.pos.z), 2 * dt);
    if ((e.riseT -= dt) > 0) { e.fade = 1; e.alt = DROP; if (Math.random() < 34 * dt) litter.fall(e.pos.x + rand(-0.7, 0.7), rand(4.5, 6.5), e.pos.z + rand(-0.7, 0.7), 2); return; }
    const was = e.alt; e.fade = Math.min(e.fade, 0.4); e.dropT += dt; e.alt = Math.max(0, DROP - DROP * (e.dropT / e.landT) ** 2);
    if (was > 0 && e.alt <= 0) { SFX.thud(0.9); SFX.smoke(); shake = Math.max(shake, 0.05); mist.part(e.pos.x, e.pos.z, 1.6, 0.8); dust.emit(_w[0].set(e.pos.x, 0.1, e.pos.z), 14, 1.4, null, 0.3); petals.stir(e.pos.x, e.pos.z, 30, 0, 0); litter.fall(e.pos.x, 2.6, e.pos.z, 10, 1.2); }
    if (e.dropT > e.landT + 1.05) { e.state = 'fight'; e.alt = 0; }
  }
  // nobody left. They stand about, and one after another they forget what it was, and go back into the wood
  stray(dt) {
    const e = this; e.tok = e.guarding = e.running = false; e.drawT = 0; e.ringT = 0; if (e.atk) { e.coast(dt); e.speedNow = 0; return; }
    if (e.showT > 0) return e.showing(dt);
    if ((e.strayT = (e.strayT ?? rand(0.8, 3)) - dt) <= 0) { e.off = !e.off && Math.random() < 0.75; e.strayT = e.off ? rand(4, 9) : rand(1.5, 4); e.wayTo = Math.atan2(e.pos.x, e.pos.z) + rand(-1, 1); if (!e.off && Math.random() < 0.5) e.shows0(); }
    if (!e.off || e.kind === 'ghost') return e.pace(0, 0, dt);
    e.yaw = turn(e.yaw, e.wayTo, 1.1 * dt); const v = Math.min(1.1, e.K.run * 0.42); e.pace(Math.sin(e.yaw) * v, Math.cos(e.yaw) * v, dt);
  }
  // which strike, now that one is allowed
  choose(d) {
    const e = this, K = e.K;
    if (e.plan.length) { e.attack(e.plan.shift()); if (e.plan.length) e.cd = 0; else e.cd = rand(...K.rest) * e.rush; return; }
    if (e.kind === 'shinobi') e.wantStep = true;
    let t = K.atk[Math.random() * K.atk.length | 0];
    if (['master', 'marked', 'past'].includes(e.kind) && Math.random() < 0.5) { e.plan = e.kind === 'marked' ? ['cut'] : ['sweep', 'cut']; t = 'cut'; }
    if (K.club) SFX.roar(0.3); else if (e.kind === 'gaki') SFX.rattle(); else if (e.kind === 'ghost') SFX.wail();
    e.attack(t);
    e.cd = e.plan.length ? 0 : rand(...K.rest) * e.rush;
    if (e.atk && t === 'sweep' && (e.kind === 'master' && e.woke || giftIn(e) === 'hare')) e.atk.moon = true; if (e.gifts && e.atk) { haunt(e, foeOf(e)); if (Math.random() < 0.5) e.nth = (e.nth || 0) + 1; }
  }
  // the last swordsman crosses the clearing in one step; the line on the ground says where
  lungeAt(d) { const e = this; e.attack('thrust'); if (!e.atk) return; e.atk.lunge = d + 0.6; e.atk.dw *= 1.35; e.atk.long = d + 2.2; e.cd = rand(1.2, 1.9); }
  get rush() { return (CO.rest[players.length] ?? 1) / this.quick; }
  // the shinobi strikes once and is then behind somebody else
  slip(p, d) {
    const e = this;
    if (e.wantStep && !e.atk) {
      e.wantStep = false; const live = players.filter(alive), q = live[Math.random() * live.length | 0] || p, an = q.yaw + Math.PI + rand(-0.9, 0.9);
      let tx = q.pos.x + Math.sin(an) * 3, tz = q.pos.z + Math.cos(an) * 3; const tr = Math.hypot(tx, tz); if (tr > RING - 1) { tx *= (RING - 1) / tr; tz *= (RING - 1) / tr; }
      e.dv.set(tx - e.pos.x, 0, tz - e.pos.z); const l = e.dv.length(); e.dashT = clamp(l / 13, 0.18, 0.6); e.dv.multiplyScalar(1 / Math.max(e.dashT, 0.01)); e.lock = q; e.cd = Math.max(e.cd, 0.8); e.tok = false;
      dust.emit(_w[0].set(e.pos.x, 0.6, e.pos.z), 12, 1.1, null, 0.5); SFX.smoke(); return true;
    }
    return false;
  }
  // Up goes his sword, and two who are not doing anything look at him; down it comes, and they both have leave, one on each side of you.
  // Cut him while it is up and nobody comes. With nobody left to send he fights like anybody else
  commands(dt, p, d) {
    const e = this;
    if (e.callT > 0) {
      const was = e.callT; e.callT += dt; e.coast(dt); e.speedNow = 0; e.running = e.guarding = false;
      if (was < 0.92 && e.callT >= 0.92) { SFX.sent(); const two = e.pair(p); if (two) { const o = { a: two[0], b: two[1], t: 0 }; two.forEach((q, i) => { q.tok = true; q.tokT = 3.4; q.cd = 0; q.backT = 0; q.itchF = 3; q.guarding = false; q.both = o; q.strafe = i ? -1 : 1; if (q.state === 'lurk') q.state = 'fight'; word(q, '挟'); }); } }
      if (e.callT > 1.7) { e.callT = 0; e.callCD = rand(4.2, 6.2) * e.rush; } return true;
    }
    e.callCD = (e.callCD ?? rand(1.2, 2.4)) - dt; if (e.callCD > 0 || !e.bound || d < 2.6 || d > 13 || e.tok || !e.pair(p)) return false;
    e.callT = 0.001; e.calls = (e.calls || 0) + 1; SFX.calls(); word(e, '将'); return true;
  }
  // the two who stand furthest apart round him
  pair(p) {
    const L = enemies.filter(o => o !== this && !o.dead && !o.doomed && !o.K.poise && !o.tok && !o.atk && !o.both && o.stagger <= 0 && !(o.evT > 0) && (o.state === 'fight' || o.state === 'lurk') && o.bound && PAIRS2.has(o.kind) && Math.hypot(o.pos.x - p.pos.x, o.pos.z - p.pos.z) < 9), w = L.map(o => Math.atan2(o.pos.x - p.pos.x, o.pos.z - p.pos.z));
    let best = null, wide = 0.9; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const g = Math.abs(angDiff(w[i], w[j])); if (g > wide) { wide = g; best = [L[i], L[j]]; } } return best;
  }
  // sent with somebody: he waits for the other to be near as well, and the second blow lands a moment after the first
  waits(near) {
    const o = this.both; if (!o) return false; const q = o.a === this ? o.b : o.a; if (q.dead || !o.went && q.both !== o || q.stagger > 0) { this.both = null; return false; }
    if (o.t0 === undefined) { o.t0 = time; } if (o.went) { const lands = q.atk && q.atk.phase === 'w' ? q.atk.dw - q.atk.t : 0, mine = Math.max(...this.K.atk.map(k => ATK[k].w)) * this.K.wind / this.quick; if (time - o.went < 0.1 || mine * 0.8 < lands + 0.26) return true; this.both = null; return false; }
    const p = foeOf(this), there = p && Math.hypot(q.pos.x - p.pos.x, q.pos.z - p.pos.z) < q.K.reach + 0.5; if (!there && time - o.t0 < 1.5) return near; o.went = time; this.both = null; return false;
  }
  // The monk never lifts a hand to you. He rings, twice, and at the second the ground opens:
  // reach him in between, or cut him down after, and what he called goes with him
  monkAI(dt, d, fx, fz) {
    const e = this; e.raised = (e.raised || []).filter(z => !z.dead);
    if (e.ringT > 0) {
      const was = e.ringT; e.ringT += dt; e.coast(dt); e.speedNow = 0;
      if (was < 0.66 && e.ringT >= 0.66) { SFX.ring(0.6); wave(e.pos.x, e.pos.z, 2.2, 0x9fc4ff); }
      if (was < 1.42 && e.ringT >= 1.42) { SFX.ring(1); SFX.toll(); wave(e.pos.x, e.pos.z, 5, 0x9fc4ff); for (let i = 0; i < 3; i++) { const an = e.yaw + (i - 1) * 0.8, r = rand(1.7, 2.8); e.raised.push(spawnZombie(e.pos.x + Math.sin(an) * r, e.pos.z + Math.cos(an) * r)); } }
      if (e.ringT > 2.3) { e.ringT = 0; e.cd = rand(...e.K.rest) * e.rush; }
      return;
    }
    if (e.cd <= 0 && e.bound && d < 12 && !e.raised.length && enemies.length < 18) { e.ringT = 0.001; return; }
    const radial = !e.bound || d > 8.5 ? 1 : d < 5.5 ? -1 : 0, sp = e.K.run * (radial < 0 ? 1.15 : 0.8) * TUNE.foeSpeed, side = e.strafe * 0.4;
    const vx = (fx * radial - fz * side) * sp, vz = (fz * radial + fx * side) * sp; e.pace(vx, vz, dt);
  }
  // She is only there when she wants something. Gone, nothing touches her; when she comes
  // back it is beside you, with her arms already going up, and that is the moment to cut
  ghostAI(dt, p, d) {
    const e = this;
    if (e.gone2 > 0) {
      e.gone2 -= dt; e.speedNow = 0; e.fade = Math.min(1, e.fade + dt * 2.4);
      if (e.gone2 <= 0) { const an = p.yaw + pick([-1, 1]) * rand(1.1, 2.4), r = 2.5; e.pos.set(p.pos.x + Math.sin(an) * r, 0, p.pos.z + Math.cos(an) * r); e.move(0, 0); e.yaw = Math.atan2(p.pos.x - e.pos.x, p.pos.z - e.pos.z); e.coming = true; SFX.wail(); petals.stir(e.pos.x, e.pos.z, 24, 0, 0); }
      return true;
    }
    if (e.coming) { e.fade = Math.max(0, e.fade - dt * 3.4); e.speedNow = 0; if (e.fade < 0.35) { e.coming = false; e.attack('wail'); e.cd = rand(...e.K.rest) * e.rush; } return true; }
    if (e.cd <= 0 && d < 9 && e.bound && licence(e)) { e.tokT = 4; e.gone2 = rand(0.9, 1.5); SFX.sigh(); return true; }
    return false;
  }
  // the archer holds a range and draws for a long breath. Two may draw at once
  archerAI(dt, p, d, fx, fz) {
    const e = this;
    if (e.drawT > 0) {
      e.drawT += dt; e.coast(dt); e.speedNow = 0; e.running = false;
      if (d < 2.4) { e.drawT = 0; e.cd = 1; e.evade('back'); return; }
      if (e.drawT > 1.15) { loose(e, p); e.drawT = 0; e.cd = rand(...e.K.rest) * e.rush; e.kick(0, 0.4, -1.5); }
      return;
    }
    const radial = !e.bound || d > (run.sky === 'fog' ? 6.5 : 10) ? 1 : d < 5.5 ? -1 : 0, sp = (radial < 0 ? 1.7 : 1.4) * e.quick * TUNE.foeSpeed;
    const vx = (fx * radial - fz * e.strafe * 0.5) * sp, vz = (fz * radial + fx * e.strafe * 0.5) * sp;
    e.pace(vx, vz, dt); e.running = false;
    if (e.cd <= 0 && e.bound && d < (run.sky === 'fog' ? 7 : 13) && d > 3 && enemies.filter(o => o.kind === 'archer' && o.drawT > 0).length < 2) { e.drawT = 0.001; SFX.draw(); }
  }
}
// who he is looking at when he gets out of the way: whoever is about to strike him, or else whoever is nearest
function watched(p) {
  let best = null, least = 5.2; for (const e of enemies) { if (e.dead || e.doomed || e.state !== 'fight' || e.fade > 0.6) continue; const d = Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z) - (e.atk && e.atk.phase !== 'r' ? 2 : 0) - (e.K.poise ? 0.6 : 0); if (d < least) { least = d; best = e; } }
  return best;
}
// how likely he is to see it coming, once the night is some way on; who goes under a sweep; and who strikes back from where he lands
const NIMBLE = { bandit: 0.24, ronin: 0.36, spear: 0.22, glaive: 0.22, shinobi: 0.42, gaki: 0.34, marked: 0.30, past: 0.40, master: 0.34 }, DUCKS = new Set(['bandit', 'ronin', 'marked', 'past']), ANSWERS = new Set(['ronin', 'shinobi', 'marked', 'past', 'master']);
// a licence to strike, if there is one going
function licence(e) {
  let n = 0; for (const o of enemies) if (o !== e && !o.dead && (o.tok || (o.atk && o.atk.phase !== 'r'))) n++;
  if (n >= strikeCap()) return false;
  e.tok = true; e.tokT = 2.8; return true;
}
const strikeCap = () => Math.max(1, (gameMode === 'horde' ? strikers(run.stage, players.length) + (sworn('many') ? 2 : 0) + (grim('crowd') ? 2 : 0) : 2) + TUNE.strikers);

// ---------- combat ----------
const ME = { cut: [2.35, 1.0], sweep: [2.75, 1.65], thrust: [2.9, 0.42], kiai: [3.6, 4] };   // a player's reach and half-arc, by strike
const held = {}, sworn = id => run.oath === id, lvl = id => held[id] || 0;      // what the band carries, by level: the smith's work, and the masks' gifts as 'fox:cut'
let combo = 0, comboT = 0, comboBest = 0, felled = 0;

// Where a strike goes. The stick (or the way you face) draws a line; somebody near
// that line is found, turned to and stepped up to. Nobody there: it goes where you pointed.
function aimFor(p, type) {
  const push = Math.hypot(p.go.x, p.go.z) > 0.25, want = push ? Math.atan2(p.go.x, p.go.z) : p.yaw, [most, look] = STEP[type] || [0, 4];
  const far = p.sword.reach || 1, hot = time - (p.hotT ?? -9) < HOT ? type === 'thrust' ? 1.3 : 1.85 : 1, more = hot * (1 + 0.12 * lvl('reach') + (type === 'thrust' ? 0.15 * lvl('needle') : 0));
  let best = null, bs = 1e9;
  const see = (x, z, r, o) => {
    const dx = x - p.pos.x, dz = z - p.pos.z, d = Math.max(0, Math.hypot(dx, dz) - r), off = Math.abs(angDiff(Math.atan2(dx, dz), want));
    if (d > look * more || off > (push ? 0.95 : d < 2.4 ? 3.2 : 1.7)) return;
    const s = d + off * (push ? 2.2 : 1); if (s < bs) { bs = s; best = { yaw: Math.atan2(dx, dz), d, o }; }
  };
  for (const e of enemies) if (!e.dead && e.fade < 0.5 && !(e.state === 'rise' && e.riseT > 0.6) && !(e.alt > 1.4)) see(e.pos.x, e.pos.z, (e.S - 1) * 0.6, e);
  if (dragon && !dragon.dead && dragon.head.position.y < 3) see(dragon.head.position.x, dragon.head.position.z, 0.7, dragon);
  if (p.isPlayer && panel && panel.kind !== 'road') for (const o of offers.all) if (!o.gate && !o.taken) see(o.x, o.z, 0, o);
  if (!best) return { yaw: want, step: ATK[type].lunge + (push ? (type === 'thrust' ? 2.2 : 0.35) : 0) };
  // a thrust goes through; the others stop at arm's length
  const step = type === 'thrust' ? Math.min(most * more, Math.max(1.1, best.d + 0.5)) : clamp(best.d - 1.3 * far, 0.05, most * more);
  return { yaw: best.yaw, step, on: type === 'thrust' ? clamp((best.d - 1.45 * far) / step, 0.12, 0.84) : 0.84 };          // and is at the length of a sword when the point goes in
}
// ---- what undoes them. Every kind of the dead has one thing it has no answer to. Nothing on
// screen says what: there is only the question it asks. Find it and the thing falls to one
// stroke, the rest of its kind lose their nerve for a moment, and it is written down for good.
const behind = (p, a, e) => Math.abs(angDiff(Math.atan2(p.pos.x - e.pos.x, p.pos.z - e.pos.z), e.yaw)) > 1.9, doing = (e, t, ...ph) => !!e.atk && e.atk.type === t && ph.includes(e.atk.phase);
const READ = {
  ronin: ['浪', 'The armoured dead', 'He meets every cut with his own blade. What is he not ready for?', 'Turn his blade aside, and answer', (p, a) => a.rip],
  spear: ['槍', 'The spearman', 'The point is a long way from his hands. What is behind it?', 'Once the spear has gone past, thrust along it', (p, a, e) => a.type === 'thrust' && doing(e, 'pike', 'a', 'r')],
  archer: ['弓', 'The bowman', 'He only brought so many. Would he like one back?', 'Turn the arrow, and it goes home', () => false],
  shinobi: ['忍', 'The shadow', 'Two sai catch one blade. What can they not catch?', 'Sweep. Nothing small stops the wide one', (p, a, e) => a.type === 'sweep' && e.guarding],
  glaive: ['薙', 'The gatekeeper', 'It turns in a great circle. Where are you when it has gone by?', 'Dodge through the swing, and answer', (p, a, e) => p.past === e],
  gaki: ['餓', 'The hungry one', 'It is quick on the ground. Where is it not?', 'Cut it out of the air', (p, a, e) => doing(e, 'pounce', 'a')],
  headless: ['首', 'The man without his head', 'He carries his eyes in his hand. Which way are they looking?', 'Cut him from behind', behind],
  monk: ['鐘', 'The begging monk', 'He rings twice. What is he doing in between?', 'Strike between the first ring and the second', (p, a, e) => e.ringT > 0.5 && e.ringT < 1.42],
  chief: ['将', 'The one with the banner', 'Up goes his sword, and they all look at it. What is it not guarding?', 'Strike him while his sword is in the air', (p, a, e) => e.callT > 0.1 && e.callT < 0.95],
  ghost: ['幽', 'The drowned woman', 'She is only here when she wants something. When is that?', 'Cut as she raises her arms', (p, a, e) => doing(e, 'wail', 'w')],
  oni: ['鬼', 'The oni', 'Iron is heavy. What does he do once it has landed?', 'Thrust while the club is in the ground', (p, a, e) => a.type === 'thrust' && doing(e, 'smash', 'r')],
  troll: ['山', 'The old man of the mountain', 'He has to lift the stone over his own head first', 'Strike while he holds it up', (p, a, e) => doing(e, 'hurl', 'w') && !!e.rock],
};
READ.lord = READ.oni; READ.marked = READ.master = READ.past = READ.ronin;
const KINDS = Object.keys(READ).filter(k => !['lord', 'marked', 'master', 'past'].includes(k)), pageOf = k => KINDS.find(q => READ[q] === READ[k]);
const book = { read: new Set(store('sange-read') || []), met: new Set(store('sange-met') || []) };
function meet(kind) { const k = pageOf(kind); if (k && !book.met.has(k)) { book.met.add(k); store('sange-met', [...book.met]); } }
function learn(kind) { const k = pageOf(kind); if (!k || book.read.has(k)) return; meet(kind); book.read.add(k); store('sange-read', [...book.read]); say(READ[k][0], READ[k][3]); SFX.boon(); }
const understood = (p, a, e) => !!READ[e.kind] && p.isPlayer && READ[e.kind][4](p, a, e);
function trueCut(att, e, mid, dirv, a) {
  stripped(e, dirv); const boss = ['lord', 'marked', 'master', 'past'].includes(e.kind), big = !!e.K.poise, first = !book.read.has(pageOf(e.kind)), n = boss ? power(att, a) + 2 : e.kind === 'troll' ? 7 : big ? Math.max(4, power(att, a) * 2) : e.hp;
  word(e, '見'); feel(att, 'read'); hitStop = first ? 0.13 : 0.08; if (first) slowT = Math.max(slowT, 0.25); punch = Math.max(punch, first ? 0.6 : 0.25); SFX.read(); onPaper(mid); gainKi(att, boss ? 3 : 10); att.past = null; learn(e.kind);
  for (const o of enemies) if (o !== e && !o.dead && o.kind === e.kind) { o.cd = Math.max(o.cd, 1.4); o.tok = false; if (o.atk && o.atk.phase === 'w') o.atk = null; o.kv.set(o.pos.x - att.pos.x, 0, o.pos.z - att.pos.z).normalize().multiplyScalar(2.2); }
  if (e.kind === 'troll' && e.rock) { const at = new V3(e.pos.x, 2.4, e.pos.z); dust.emit(at, 24, 1.8, null, 0.3); chips.emit(at, 40, 2.6, null, 1.4); SFX.slam(); scene.remove(e.rock); e.rock = null; }
  if (big && !boss) { e.poise = 0; e.steady = 0; }
  wound(e, n, att, { mid, dirv, push: 3, a });
}
function power(att, a) {
  let n = (a.type === 'thrust' ? 1 + lvl('needle') : a.type === 'sweep' ? 1 + lvl('heavy') : 1) + (a.ch === 2 || a.iai ? 1 : 0) + (a.rip ? 2 : 0) + (a.iai && att.sword.draw || 0) + (att.afterT > 0 ? 1 : 0);
  if (a.big) n += 2; if (lvl('unbroken') && combo >= 10) n++;
  if (lvl('last') && att.hp === 1) n *= 2;
  return n;
}
// Nobody is struck by a number: the blade goes across, and it comes to one man and then to the next. `swing` follows
// where it points, a frame ahead of the picture; `met` says whether it has got to him yet, on whichever side of the blow he
// stands. A spear is not there until its point is
const TURN = Math.PI * 2, crosses = a => a.type === 'sweep' || a.type === 'cut' && a.ch < 2 && !a.dash;
function swing(att, a, dt) {
  const P = att.pup, t = P && P.tipW, v = P && P.tipV; if (!t || !v || !crosses(a)) return;
  const b = (a.back ? -1 : 1) * angDiff(Math.atan2(t.x + v.x * dt - att.pos.x, t.z + v.z * dt - att.pos.z), att.yaw); if (a.b === undefined) a.b0 = a.b = b; else a.b += Math.max(0, angDiff(b, a.b));
}
function met(att, a, def, d) {
  if (!att.isPlayer) return a.t >= (a.type === 'pike' || a.type === 'stab' ? 0.034 : 0);
  if (a.phase === 'a' && (a.b === undefined || a.t >= a.da - 0.018)) return true;
  if (!crosses(a) || a.b === undefined || a.phase === 'w' && d > 1.95 + (def.S - 1) * 0.5) return false;
  const off = (a.back ? -1 : 1) * angDiff(Math.atan2(def.pos.x - att.pos.x, def.pos.z - att.pos.z), att.yaw), wide = Math.min(0.5, 0.24 * def.S / Math.max(0.5, d));
  return (!a.spin || off > a.b0) && off - wide <= a.b || a.spin && off + TURN - wide <= a.b;
}
function checkHit(att, a) {
  if (a.flash) return;
  if (a.type === 'smash') { if (!a.hit && a.t >= a.da * 0.6) smash(att, a); return; }
  if (a.type === 'kiai') { if (!a.hit && a.t >= a.da * 0.3) { kiaiBurst(att, a); const q = panel && offers.near(att.pos.x, att.pos.z, 4.2); if (q) ask(att, 'kiai', q.o); } return; }
  const me = att.isPlayer, reach = (a.spec.reach + a.reachB + (att.S - 1) * 0.6 + Math.max(0, me ? 0 : att.blade - 1) * 0.6) * TUNE.reach * (me ? (1 + 0.12 * lvl('reach')) * (att.sword.reach || 1) : 1);
  if (me && dragon && !dragon.dead && !a.dragonHit) dragon.tryHit(att, a, reach);
  if (me && panel && a.phase === 'a' && !a.offered) { const q = panel.kind === 'camp' ? offers.meant(att.pos.x, att.pos.z, a.aim ?? att.yaw, reach + 0.45) : offers.near(att.pos.x, att.pos.z, reach + 0.45); if (q && (q.d < 0.8 || Math.abs(angDiff(Math.atan2(q.o.x - att.pos.x, q.o.z - att.pos.z), att.yaw)) < a.arc + 0.35)) { a.offered = true; ask(att, a.type, q.o); } }
  for (const def of me ? [...enemies] : run.ward ? [...players, run.ward] : [...players]) {
    if (def.dead || def.down || a.done.has(def) || def.fade > 0.5 || (def.state === 'rise' && def.riseT > 0.6) || def.alt > 1.4) continue;
    const dx = def.pos.x - att.pos.x, dz = def.pos.z - att.pos.z, d = Math.hypot(dx, dz);
    if (d > reach + (def.S - 1) * 0.6 || (d > 0.75 && Math.abs(angDiff(Math.atan2(dx, dz), att.yaw)) > a.arc) || !met(att, a, def, d)) continue;
    a.done.add(def);
    if (me) struck(att, a, def); else blow(att, a, def);
    if (att.atk !== a || a.bounce) return;                 // steel that has been stopped goes no further
  }
  if (me) { if (a.phase === 'a' && !a.near) { a.near = true; giveGround(att, a, reach); } } else if (a.spec.heavy || att.K.club) mown(att, a, reach);
}
// ---------- one set of rules, and it holds for everybody ----------
// Steel that meets steel comes back the way it went, and the arms with it. The next one starts from there
function rebound(f, a, dr) {
  a.bt = a.phase === 'w' ? a.t - a.dw : a.t; a.bounce = true; a.phase = 'r'; a.t = 0; a.dr = dr; a.lunge = 0; a.spin = false; a.line = null; f.spin = 0; f.chain = (a.ch + 2) % 3;
}
// Nobody in a crowd is alone. Whoever is sent backwards goes into whoever is behind him, and that one loses his footing
// and what he was about to do; and he may go into the next. A man is as long lying down as he is standing up: he reaches
// two metres back, and the further it is the later he gets there
function shoves(def, dirv, v) {
  if (v < 1.6 || !dirv.lengthSq()) return; let who = null, near = def.hp <= 0 ? 2.1 : 1.6;
  for (const o of enemies) { if (o === def || o.dead || o.state !== 'fight' || o.fade > 0.5 || o.alt > 0 || o.evT > 0) continue; const dx = o.pos.x - def.pos.x, dz = o.pos.z - def.pos.z, on = dx * dirv.x + dz * dirv.z - (o.S - 1) * 0.4; if (on > 0.15 && on < near && Math.abs(dx * dirv.z - dz * dirv.x) < 0.58 * o.S) { near = on; who = o; } }
  if (who) { const d = dirv.clone(); after(0.04 + near * near * 0.055, () => bump(who, d, v * 0.72)); }
}
function bump(o, dirv, v) {
  if (o.dead || o.stagger > 0.3) return; const big = !!o.K.poise, k = 1 / (o.S * o.S * (big ? 2 : 1)); o.kv.addScaledVector(dirv, v * k); o.flinch = Math.max(o.flinch, big ? 0.4 : 0.7);
  SFX.thud(0.35); petals.stir(o.pos.x, o.pos.z, 4, dirv.x * 4, dirv.z * 4); if (big) return;
  o.hitA = ''; o.hitCh = 0; o.hitX = dirv.x; o.hitZ = dirv.z; o.stagger = Math.max(o.stagger, 0.36); o.atk = null; o.drawT = o.showT = 0; o.tok = o.guarding = false; o.plan.length = 0; o.cd = Math.max(o.cd, 0.5); shoves(o, dirv, v);
}
// What is swung without looking does not care who it was for
function mown(att, a, reach) {
  for (const o of [...enemies]) {
    if (o === att || o.dead || o.K.poise || a.done.has(o) || o.state !== 'fight' || o.fade > 0.5 || o.alt > 0) continue; const dx = o.pos.x - att.pos.x, dz = o.pos.z - att.pos.z, d = Math.hypot(dx, dz) || 1;
    if (d > reach || Math.abs(angDiff(Math.atan2(dx, dz), att.yaw)) > a.arc) continue; a.done.add(o); wound(o, 2, att, { mid: new V3(o.pos.x, (o.K.mid || 1.15) * o.S, o.pos.z), dirv: new V3(dx / d, 0, dz / d), push: 5, a });
  }
}
// It went past, and near enough to feel. Those who can still think of it take half a step back
function giveGround(att, a, reach) {
  if (a.type === 'kiai') return; for (const e of enemies) {
    if (e.dead || a.done.has(e) || e.atk || e.stagger > 0 || e.evT > 0 || e.state !== 'fight' || e.K.poise || e.kind === 'zombie' || e.kind === 'ghost') continue; const dx = e.pos.x - att.pos.x, dz = e.pos.z - att.pos.z, d = Math.hypot(dx, dz);
    if (d > reach + 1.2 || Math.abs(angDiff(Math.atan2(dx, dz), att.yaw)) > a.arc + 0.2) continue; e.kv.x += dx / d * 1.7; e.kv.z += dz / d * 1.7; e.flinch = Math.max(e.flinch, 0.35); e.showT = 0; e.cd = Math.max(e.cd, 0.3);
  }
}
// Cut a man while his arms are up and it is the hands you cut. What was in them is gone, and he comes on without it
const HELD = new Set(['ronin', 'spear', 'glaive']), BARE = { reach: 1.35, ring: 0, rush: 2.6, wind: 1.5, rest: [0.6, 1.4], atk: ['claw'], guards: false };
function disarm(e, dirv) {
  if (!e.pup.lets(dirv)) return; e.bare = true; e.stagger = Math.max(e.stagger, 0.8); e.K = { ...e.K, ...BARE }; e.guards = e.guarding = false; e.blade = 1; word(e, '落'); SFX.clash(); const from = new V3(e.pos.x, 1.45, e.pos.z); sparks.emit(from, 16, 2.2, null, 1.1); flare(from, 0.6, 0);
  for (const t of [0.12, 0.27, 0.42]) after(t, () => { const w = e.pup.dropped && e.pup.dropped[0]; if (w && !w.still && !w.stuck) { const q = w.p[1]; flare(new V3(q.x, q.y - ground(q.x, q.z), q.z), 0.42, 0); } });          // it turns over in the light on its way down

}
// a player's step into a blow, 0 to 1. `v0` is how fast he was already going. Most of it is behind him when
// the steel arrives; the rest goes with the cut
function stepOf(a, far) {
  const F = a.on, rest = a.da + 0.12, on = a.phase === 'a' ? a.t : a.da + a.t;
  if (a.phase !== 'w') { const x = Math.min(1, on / rest); return F + (1 - F) * x * (2 - x); }
  const u = Math.min(1, a.t / a.dw), m0 = clamp(a.v0 * a.dw / Math.max(0.05, F * far), 0, 2.6), m1 = Math.min(2.8, 2 * (1 - F) / rest * a.dw / F); return F * ((u * u * u - 2 * u * u + u) * m0 + (3 - 2 * u) * u * u + (u * u * u - u * u) * m1);
}
// a player's strike arrives at a foe
function struck(att, a, def) {
  if (def.evT > 0 || def.fin || def.doomed) return;
  const dx = def.pos.x - att.pos.x, dz = def.pos.z - att.pos.z, l = Math.hypot(dx, dz) || 1, dirv = new V3(dx / l, 0, dz / l), mid = new V3(def.pos.x - dirv.x * 0.25, (def.K.mid || 1.15) * def.S, def.pos.z - dirv.z * 0.25);
  const front = Math.abs(angDiff(Math.atan2(-dx, -dz), def.yaw)) < 1.2;
  if (a.flash) return; if (a.type !== 'kiai' && !a.rip && caught(att, def)) return flashOn(att, def, mid, dirv, a);
  const knew = understood(att, a, def);
  if (def.guarding && front && !a.rip && !a.spin && !a.big && !knew) {
    def.guardP -= a.type === 'sweep' ? 2 : 0.5; def.guardT = 0;
    if (def.guardP > 0) {
      flare(mid, 0.75, 0); sparks.emit(mid, 14, 1.8, null, 0.8); SFX.block(); hitStop = Math.max(hitStop, 0.04); shake = Math.max(shake, 0.05);
      def.kick(0, -0.9, -1.4); def.kv.addScaledVector(dirv, 1.6); att.kick(0, 0.8, -1.2); feel(att, 'stopped'); if (a.type !== 'sweep') { att.kv.addScaledVector(dirv, -1.5); rebound(att, a, 0.34); }
      if (def.kind === 'ronin' && !def.tok && licence(def)) def.cd = 0;          // and now it is his turn
      if (def.kind === 'shinobi') { word(def, '釵'); def.cd = 0.45; after(0.34, () => { if (!def.dead && def.stagger <= 0 && !def.atk) def.wantStep = true; }); }
      return;
    }
    def.guarding = false; def.guardT = -1.6; if (!def.K.poise) opened(def, 1.1); def.stagger = 1.1; def.hitX = def.hitZ = 0; def.stagSide = Math.random() < 0.5 ? 1 : -1; def.kv.addScaledVector(dirv, 2);
    flare(mid, 1.4); sparks.emit(mid, 34, 2.8, null, 1.4); SFX.clash(); word(def, '崩'); hitStop = Math.max(hitStop, 0.07);
    if (def.K.poise) return;                                  // a master's guard costs a strike to open
  }
  a.n++; petals.stir(def.pos.x, def.pos.z, 5, dirv.x * 5, dirv.z * 5);
  att.biteT = Math.max(att.biteT || 0, a.n === 1 ? a.ch === 2 || a.type === 'thrust' ? 0.075 : 0.055 : 0.03); def.biteT = att.biteT + 0.015; if (a.n === 1) { jolt(dx, dz, a.type === 'thrust' ? 0.075 : a.ch === 2 ? 0.1 : 0.05); feel(att, def.hp > power(att, a) ? 'cut' : 'fell'); } if (a.n > 2 || a.ch === 2) shake = Math.max(shake, Math.min(0.14, a.n * 0.025));
  counted(att, def);
  spirits.touch(def, a.type, att); if (def.dead) return;
  if (knew) return trueCut(att, def, mid, dirv, a);
  wound(def, power(att, a) + crossed(att, def, mid), att, { mid, dirv, push: a.big ? 6 : a.type === 'thrust' ? 3.4 : a.ch === 2 ? 4.6 : 2.4, a });
  if (a.big && a.type === 'sweep' && !def.dead && !def.K.poise) { opened(def, 1.5); def.atk = null; def.tok = false; }
}
// Two swords in one body, one from each of you, before it has felt the first. Nobody alone can do this
const CROSS = 0.32, pair = { cuts: 0, kiai: 0 };
function crossed(att, def, mid) {
  const m = def.cut0; def.cut0 = { by: att, at: time }; if (!m || m.by === att || time - m.at > CROSS || !alive(m.by)) return 0;
  def.cut0 = null; pair.cuts++; const big = !!def.K.poise, both = [att, m.by];
  word(def, '交'); if (!known.has('cross')) { taught('cross'); say('交', 'Two swords in one body. That is more than twice one'); }
  both.forEach((p, i) => { gainKi(p, 9); feel(p, 'read'); p.flinch = 0; const c = new THREE.Color(PCOLS[p.slot]); slash(mid, def.S * 2.1, null, { x: c.r, y: c.g, z: c.b }); after(0.05 * i, () => wave(def.pos.x, def.pos.z, 2.6 + i * 0.7, PCOLS[p.slot])); });
  sparks.emit(mid, 34, 3.2, null, 1.4); petals.burst(mid.x, mid.y, mid.z, 50); SFX.clash(); SFX.read(); hitStop = Math.max(hitStop, 0.11); shake = Math.max(shake, 0.14); punch = Math.max(punch, 0.3);
  // whoever stood by him is thrown back by it
  for (const o of enemies) { if (o === def || o.dead || o.K.poise || o.state !== 'fight' || o.fade > 0.5 || o.alt > 0) continue; const dx = o.pos.x - def.pos.x, dz = o.pos.z - def.pos.z, d = Math.hypot(dx, dz) || 1; if (d < 2.6) bump(o, new V3(dx / d, 0, dz / d), 4); }
  if (big) { worn(def, 4); return 3; } return def.hp;
}
// A chain nobody has broken makes the hand quicker: a little at ten, more at twenty-five, most at fifty. And at each of those, and every
// twenty-five after, it gives something back: a petal, and everybody near is pushed off his feet by it. Being hit ends it
const quick = () => combo >= 50 ? 0.80 : combo >= 25 ? 0.87 : combo >= 10 ? 0.93 : 1;
function surge(p) {
  if (combo >= 25) for (const q of players) if (alive(q)) heal(q, 1); feel(p, 'read'); SFX.bell(); word(p, combo >= 25 ? '花' : '閃'); wave(p.pos.x, p.pos.z, combo >= 25 ? 5 : 3.4, PCOLS[p.slot]); petals.burst(p.pos.x, 1.4, p.pos.z, 40); mist.part(p.pos.x, p.pos.z, 3, 0.9);
  const el = $('chain'); el.animate?.([{ transform: 'scale(1.7)' }, { transform: 'none' }], { duration: 420, easing: 'ease-out' });
  if (combo >= 25) for (const o of enemies) { if (o.dead || o.K.poise || o.state !== 'fight' || o.alt > 0) continue; const dx = o.pos.x - p.pos.x, dz = o.pos.z - p.pos.z, d = Math.hypot(dx, dz) || 1; if (d < 4) bump(o, new V3(dx / d, 0, dz / d), 5); }
  if (!known.has('chained')) { taught('chained'); say('閃', 'Do not let it stop: the longer the chain, the quicker your hand. At twenty-five it gives a petal back'); }
}
// what every landed strike feeds: the chain and the kiai
function counted(att, def) {
  combo++; comboT = 3; comboBest = Math.max(comboBest, combo); if (att.isPlayer) { att.hotT = time; if (combo === 10 || combo % 25 === 0) surge(att); } if (!(att.atk && att.atk.type === 'kiai')) gainKi(att, 0.6);          // a shout does not pay for the next one
}
// what comes out of them: blood, if there is any left to lose; bone and old cloth if not
function spill(f, at, n, spd, dirv, up) { if (f.isPlayer) return blood.emit(at, n, spd, dirv, up); chips.emit(at, Math.ceil(n * 0.55), spd, dirv, up); dust.emit(at, Math.ceil(n * 0.12), spd * 0.35, dirv, 0.1); }
// a foe loses `n`. Everything that can hurt one comes through here
function wound(def, n, att, { mid, dirv, push = 2, a = null } = {}) {
  if (def.dead || def.gone || def.doomed) return;
  // iron: no edge goes through it while he has his balance. But a blow is a blow
  if (def.iron && !(def.openT > 0) && !(a && a.fin === def)) { flare(mid, 0.6, 0); sparks.emit(mid, 18, 2.2, dirv, 1); SFX.block(); def.flinch = 0.6; def.kv.addScaledVector(dirv, 1.2); if (!def.told) { def.told = true; word(def, '鉄'); } worn(def, (n + 0.5) * (att && att.isPlayer && a && att.sword.wear || 1)); return; }
  // in armour: he does not stop for a cut. It has to come off him first, and the point finds its way in sooner than the edge
  if (def.clad > 0) {
    if (!(def.openT > 0) && !(a && a.fin === def)) {
      def.clad -= !a ? 0.5 : a.type === 'kiai' ? 9 : a.type === 'thrust' || a.ch === 2 ? 2 : 1; flare(mid, 0.7, 0); sparks.emit(mid, 20, 2.3, dirv, 1.1); SFX.block(); def.flinch = 0.5; def.kv.addScaledVector(dirv, 0.9);
      if (def.clad > 0) { if (a && !known.has('clad')) { taught('clad'); word(def, '鎧'); say('鎧', 'He is in armour and does not stop for a cut. Thrust, or turn his blow'); } return; }
      def.clad = 1; stripped(def, dirv); def.atk = null; def.tok = def.guarding = false; def.plan.length = 0; opened(def, 1.15); def.hitX = def.hitZ = 0; hitStop = Math.max(hitStop, 0.06); return;
    }
    stripped(def, dirv);
  }
  if (run.sky === 'fog' && def.state === 'lurk' && a && att && att.isPlayer) { n += 2; word(def, '隙'); gainKi(att, 4); }          // he had not even seen you
  if (def.offT > 0 && a && att && att.isPlayer) { n++; word(def, '隙'); def.offT = 0; }          // caught on one foot
  n += spirits.struck(def, n, a); if (att && att.isPlayer && a) push *= att.sword.push || 1;
  def.hitA = a ? a.type : ''; def.hitCh = a ? a.back ? 1 : a.ch : 0; def.hitX = dirv.x; def.hitZ = dirv.z; def.showT = 0; if (def.K.club && !def.enraged && def.hp - n <= def.maxHp / 2) def.enraged = 1;
  const way = a && att.pup && att.pup.tipV && att.pup.tipV.lengthSq() > 4 ? att.pup.tipV : null;           // the blade, as it went in
  def.hp -= n; def.flinch = 1; def.kv.addScaledVector(dirv, push / def.S); if (way) { const l = Math.hypot(way.x, way.z) || 1, k = push * 0.4 / def.S; def.kv.x += way.x / l * k; def.kv.z += way.z / l * k; }
  shoves(def, dirv, push / def.S); slash(mid, def.S * (a && att.hue ? 1.35 : 1.1), way, a && att.hue); if (def.hp > 0) bleed(def, mid, dirv, a, 0.62); spill(def, mid, 14, 1.9, dirv, 1.2); petals.burst(mid.x, mid.y, mid.z, 6);
  if (def.hp <= 0) return die(def, att, mid, dirv, a);
  SFX.cut(); SFX.bone(); def.stagSide = Math.random() < 0.5 ? 1 : -1;
  // the big ones shrug a cut off until their balance goes, and then not again for a while
  const sw = att && att.isPlayer && a ? att.sword : SWORDS[0]; if (def.K.poise) { if (!worn(def, n * (sw.wear || 1) * (att && att.isPlayer && root('weigh') || 1))) return; }
  else if (sw.opens) { opened(def, 1.1); def.hitX = def.hitZ = 0; } else def.stagger = Math.max(def.stagger, 0.45);
  if (def.ringT > 0) { def.ringT = 0; def.cd = Math.max(def.cd, 1.6); }
  if (def.callT > 0) { def.callT = 0; def.callCD = 3; }
  if (HELD.has(def.kind) && !def.bare && att && att.isPlayer && a && a.type !== 'thrust' && def.atk && def.atk.phase === 'w' && def.atk.t > def.atk.dw * 0.4) disarm(def, dirv);
  def.atk = null; def.drawT = 0; def.tok = false; def.guarding = false; def.plan.length = 0;
}
function stripped(e, dirv) { if (!e.clad) return; e.clad = 0; const at = new V3(e.pos.x, 1.25 * e.S, e.pos.z); e.pup.strip(dirv.x, dirv.z); SFX.clash(); SFX.knock(1.3); flare(at, 1.1, 0); sparks.emit(at, 34, 2.8, dirv, 1.3); word(e, '脱'); }
function shadeCut(p) {
  for (const e of [...enemies]) {
    if (e.dead || p.evHit.has(e) || Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z) > 1.15 + (e.S - 1) * 0.5) continue;
    p.evHit.add(e); spirits.touch(e, 'dodge', p); const n = lvl('crow:dodge'); if (n) { counted(p, e); wound(e, n, p, { mid: new V3(e.pos.x, 1.2, e.pos.z), dirv: new V3(0, 0, 0), push: 0 }); }
  }
}
// ---------- balance, and how it ends ----------
// Everybody stands on something. Blows wear it down, and a blow of his own that is turned wears it down most. When it is gone he is
// open, for as long as the light in him shows, to one stroke he can do nothing about. Which one is up to you:
//   straight down   those who are nobody leave twice the light. Of the strong it takes the arm: every blow of his comes slower after that
//   past him        whoever stands near him is thrown back. Of the strong it takes the legs
//   home            it goes on into the one behind. Of the strong it takes half as much again out of him
const BOSS = new Set(['lord', 'marked', 'master', 'past']), PLACE = { cut: ['腕', 'arm', 'His arm. Every blow of his comes slower now'], sweep: ['脚', 'legs', 'His legs. He will not be quick again'], thrust: ['胴', 'body', 'Through the body. That is the most there is to take'] };
function opened(e, t) { e.openT = e.openN = t; e.stagger = Math.max(e.stagger, t); }
function worn(e, n) {
  if (!e.K.poise || e.dead || e.openT > 0 || time < e.steady) return false; e.poise -= n; if (e.poise > 0) return false; for (const p of players) if (alive(p)) deed(p, 'broke');
  e.poise = e.K.poise; e.steady = time + (e.iron ? 3.2 : 7); e.stagger = 0; e.atk = null; e.tok = e.guarding = false; e.plan.length = 0; e.hitX = e.hitZ = 0; e.brokeN = (e.brokeN || 0) + 1; opened(e, BOSS.has(e.kind) ? 2.3 : 2.7); word(e, '崩'); SFX.clash(); SFX.bone();
  const at = new V3(e.pos.x, (e.K.mid || 1.15) * e.S, e.pos.z); flare(at, 1.2, 0); sparks.emit(at, 30, 2.6, null, 1.3); wave(e.pos.x, e.pos.z, 1.8 * e.S, 0xffe2b0); hitStop = Math.max(hitStop, 0.09); shake = Math.max(shake, 0.12); punch = Math.max(punch, 0.35); if (!known.has('broke')) { taught('broke'); say('崩', 'He has lost his footing. Cut, sweep or thrust: he cannot stop it'); } return true;
}
// ---------- a blow held back ----------
// Keep the button down and it stays at the top, and the breath goes into it. Let go too soon and it is the blow it always was. What it
// is then: a cut leaves the blade and goes on across the clearing; a sweep goes all the way round and nobody it meets keeps his feet;
// a thrust takes him with it, through everybody on the way. And a mask on that move has its own word to say
const HOLD_T = 0.48, HOLD_KI = 30;
function drawnBack(p, a, dt) {
  if (a.fin || a.flash || a.rip || a.let || !(a.type === 'cut' || a.type === 'sweep' || a.type === 'thrust') || p.display || a.t < a.dw * 0.6) return false;
  if (!p.input || mode !== 'play' || run.phase !== 'fight' || p.ki < HOLD_KI || a.hold > 2.2 || !downOn(p).includes(a.type)) { a.let = true; if (a.full) letGo(p, a); return false; }
  const was = a.hold || 0; a.hold = was + dt; const u = Math.min(1, a.hold / HOLD_T), at = aimFor(p, a.type); a.aim = at.yaw; a.yaw0 = p.yaw; if (!a.full) a.step = at.step;
  const g = spirits.on(a.type), tip = p.pup.tipW; if (a.hold > 0.12 && Math.random() < 30 * dt) { const v = Math.random() * 6.283, d = 1.5 + Math.random(), x = p.pos.x + Math.sin(v) * d, z = p.pos.z + Math.cos(v) * d; petals.stir(x, z, 4, -Math.sin(v) * 7 * u, -Math.cos(v) * 7 * u); if (g) spirits.puff(g.id, p.pos.x, 1.2, p.pos.z, 3, 0.9); else if (tip) sparks.emit(tip.clone(), 1, 0.7, null, 0.4); }
  if (!a.full && a.hold >= HOLD_T) { a.full = true; SFX.home(); SFX.read(); feel(p, 'ready'); wave(p.pos.x, p.pos.z, 1.7, g ? HUE[g.id] : 0xffe2b0); if (tip) flare(new V3(tip.x, tip.y - ground(tip.x, tip.z), tip.z), 0.9, 0);
    if (g && g.id === 'crow') for (const e of enemies) { if (e.dead || e.K.poise || e.state !== 'fight') continue; const dx = p.pos.x + Math.sin(p.yaw) * 1.6 - e.pos.x, dz = p.pos.z + Math.cos(p.yaw) * 1.6 - e.pos.z, d = Math.hypot(dx, dz); if (d < 6) { e.kv.x += dx * 5.5; e.kv.z += dz * 5.5; e.stagger = Math.max(e.stagger, 0.6); e.atk = null; e.tok = false; spirits.threads.put(spirits.chest(e), spirits.chest(p), HUE.crow, { w: 0.05, up: 0.2, life: 0.3 }); } } }
  p.speedNow = 0; return true;
}
function letGo(p, a) {
  const g = spirits.on(a.type); a.big = true; a.mask = g; p.ki -= g && g.id === 'deer' ? HOLD_KI / 2 : HOLD_KI; taught('held'); a.dash = false; a.iai = false; a.ch = a.type === 'cut' ? 2 : 0; p.chain = 2; p.mercy = Math.max(p.mercy, 0.45);
  if (a.type === 'sweep') { a.spin = true; a.back = false; a.da = 0.34; a.arc = 4; a.reachB += 1.0; a.lunge = 0.7; }
  else if (a.type === 'thrust') { a.dash = true; a.da = 0.2; a.lunge = 5.2; a.on = 0.12; a.arc = 0.6; a.dr *= 1.2; }
  else { a.arc += 0.35; a.reachB += 0.5; a.lunge = Math.max(a.lunge, 0.7); }
}
function loosed(p, a) {
  const g = a.mask, x = p.pos.x, z = p.pos.z, sy = Math.sin(p.yaw), cy = Math.cos(p.yaw), near = r => enemies.filter(e => !e.dead && !(e.fade > 0.5) && e.state !== 'rise' && Math.hypot(e.pos.x - x, e.pos.z - z) < r).sort((q, w) => q.pos.distanceTo(p.pos) - w.pos.distanceTo(p.pos));
  punch = Math.max(punch, 0.35); shake = Math.max(shake, 0.12); SFX.moon(); jolt(sy, cy, 0.12); feel(p, 'end'); if (a.type === 'cut') throwCrescent(p, p.yaw, 3 + lvl('hare:cut'), true, 1.7, g); if (a.type === 'sweep') { wave(x, z, 4.2, g ? HUE[g.id] : 0xffe2b0); mist.part(x, z, 4, 1); for (let i = 0; i < 14; i++) petals.stir(x + Math.sin(i * 0.45) * 2, z + Math.cos(i * 0.45) * 2, 6, Math.cos(i * 0.45) * 9, -Math.sin(i * 0.45) * 9); }
  if (!g) return; const id = g.id, lv = g.lv;
  if (id === 'fox') near(4.6).forEach(e => spirits.enter(e, 'fox', p, lv, 0)); if (id === 'crane') near(4.6).forEach(e => { spirits.enter(e, 'crane', p, lv, 0); if (!e.dead) { e.stagger = Math.max(e.stagger, e.K.poise ? 0.8 : 1.7); e.atk = null; e.tok = false; } });
  if (id === 'tiger') near(7).slice(0, 2 + lv).forEach((e, i) => after(0.08 + i * 0.09, () => { if (!e.gone) spirits.strike(e, 1 + lv, p); }));
  if (id === 'hare') after(0.42, () => { if (!alive(p)) return; SFX.moon(); for (const k of a.type === 'sweep' ? [0, 1.571, 3.142, 4.712] : [0]) throwCrescent({ pos: { x, z } }, Math.atan2(sy, cy) + k, 1 + lv, true, 1.4, null, p); });
}
// a stroke that somebody is open to is another stroke altogether
function ending(p, a) {
  let e = null, bd = 1e9; const to = a.aim ?? p.yaw; for (const o of enemies) { if (o.dead || o.fin || o.doomed || !(o.openT > 0.05) || o.fade > 0.5) continue; const dx = o.pos.x - p.pos.x, dz = o.pos.z - p.pos.z, d = Math.hypot(dx, dz) - (o.S - 1) * 0.6, off = Math.abs(angDiff(Math.atan2(dx, dz), to)); if (d < (a.type === 'thrust' ? 3.8 : 3.1) && off < 1.2 && d + off < bd) { bd = d + off; e = o; } }
  if (!e) return; const dx = e.pos.x - p.pos.x, dz = e.pos.z - p.pos.z, d = Math.max(0.2, Math.hypot(dx, dz)), big = !!e.K.poise, r = (e.S - 1) * 0.55, yaw = Math.atan2(dx, dz);
  a.fin = e; e.fin = p; a.done.add(e); a.dash = a.spin = a.iai = false; a.back = a.type === 'sweep'; a.ch = 0; p.chain = 2; a.aim = yaw; a.dw = big ? 0.30 : 0.19; a.da = a.type === 'sweep' ? 0.13 : 0.10; a.dr = big ? 1.05 : 0.72; a.on = 0.84;
  if (a.type === 'sweep') { const side = Math.min(d * 0.9, 0.62 + r), on = Math.sqrt(d * d - side * side); a.aim = yaw + Math.asin(side / d); a.lunge = on + 1.25 + r; a.on = clamp((on - 0.25) / a.lunge, 0.25, 0.84); }
  else a.lunge = clamp(d - (a.type === 'thrust' ? 1.22 : 1.5) * (1 + ((p.sword.reach || 1) - 1) * 0.8) - r, -0.6, 2.9);
  e.openT = Math.max(e.openT, a.dw + 0.4); e.stagger = Math.max(e.stagger, a.dw + 0.6); p.mercy = Math.max(p.mercy, a.dw + 0.75); if (big) { slowT = Math.max(slowT, 0.10); punch = Math.max(punch, 0.45); }
}
function decide(p, a, e) {
  if (e.dead || e.gone) return; const big = !!e.K.poise, boss = BOSS.has(e.kind), last = !boss && enemies.length === 1 && !(gameMode === 'horde' && run.queue.length), dx = e.pos.x - p.pos.x, dz = e.pos.z - p.pos.z, l = Math.hypot(dx, dz) || 1, dirv = a.type === 'sweep' ? new V3(Math.sin(a.aim), 0, Math.cos(a.aim)) : new V3(dx / l, 0, dz / l), mid = new V3(e.pos.x - dirv.x * 0.1, (e.K.mid || 1.15) * e.S, e.pos.z - dirv.z * 0.1);
  if (understood(p, a, e)) { learn(e.kind); word(e, '見'); } p.past = null; e.fin = null; e.openT = 0; a.n++; taught('end'); counted(p, e); spirits.touch(e, a.type, p); if (root('clean') && (run.ends = (run.ends || 0) + 1) % root('clean') === 0) heal(p, 1); if (e.dead) return;
  const n = boss ? power(p, a) * 2 + 2 + e.maxHp * 0.06 : big ? Math.max(7, power(p, a) * 2 + 2) : e.hp, much = Math.ceil(big && a.type === 'thrust' ? n * 1.5 : n), tip = p.pup.tipV, way = tip && tip.lengthSq() > 4 ? tip.clone() : null, wait = big ? 0.44 : last ? 0.38 : 0.24;
  slash(mid, e.S * (big ? 2.6 : 1.9), way, p.hue); flare(mid, big ? 1.15 : 0.7, 0); SFX.cut(); SFX.read(); if (big || last) onPaper(mid); hitStop = Math.max(hitStop, big ? 0.17 : 0.09); if (big || last) slowT = Math.max(slowT, big ? 0.5 : 0.35); punch = Math.max(punch, big ? 1 : last ? 0.7 : 0.35); shake = Math.max(shake, big ? 0.16 : 0.07); jolt(dirv.x, dirv.z, big ? 0.14 : 0.08); feel(p, 'end'); petals.stir(e.pos.x, e.pos.z, 12, dirv.x * 8, dirv.z * 8); mist.part(e.pos.x, e.pos.z, 1.6, 0.8, dirv.x * 6, dirv.z * 6); spill(e, mid, 10, 2.2, dirv, 1.0);
  if (a.type === 'sweep' && !boss) for (const o of enemies) { if (o === e || o.dead || o.K.poise || o.state !== 'fight' || o.fade > 0.5 || o.alt > 0) continue; const x = o.pos.x - e.pos.x, z = o.pos.z - e.pos.z, d = Math.hypot(x, z) || 1; if (d < 2.5) bump(o, new V3(x / d, 0, z / d), 3.6); }
  if (a.type === 'thrust') { let q = null, bd = 2.7; for (const o of enemies) { if (o === e || o.dead || o.state !== 'fight' || o.fade > 0.5 || o.alt > 1) continue; const x = o.pos.x - e.pos.x, z = o.pos.z - e.pos.z, on = x * dirv.x + z * dirv.z; if (on > 0.1 && on < bd && Math.abs(x * dirv.z - z * dirv.x) < 0.62 * o.S) { bd = on; q = o; } } if (q) wound(q, 2, p, { mid: new V3(q.pos.x, 1.15 * q.S, q.pos.z), dirv: dirv.clone(), push: 4, a }); }
  if (a.type === 'cut' && !big) e.lights = 2;
  // it is over, and he does not know it yet
  e.doomed = true; e.stagger = 9; p.biteT = Math.max(p.biteT || 0, big ? 0.10 : 0.05); e.biteT = wait;
  after(wait, () => {
    e.doomed = false; e.biteT = 0; e.stagger = 1.0; if (e.dead || e.gone) return; const at = new V3(e.pos.x, (e.K.mid || 1.15) * e.S, e.pos.z); if (big && !boss && e.hp <= much) e.lights = 9;
    SFX.bone(); wound(e, much, p, { mid: at, dirv, push: a.type === 'cut' ? 2.2 : 3.6, a }); if (!e.dead && big) taken(e, a.type);
    if (p.sword.quake) { wave(at.x, at.z, p.sword.quake, 0xffe2b0); SFX.slam(); shake = Math.max(shake, 0.16); dust.emit(new V3(at.x, 0.1, at.z), 16, 1.4, null, 0.3); for (const o of enemies) if (o !== e && !o.dead && o.state === 'fight' && !(o.alt > 0) && o.pos.distanceTo(e.pos) < p.sword.quake) { if (o.K.poise) worn(o, 2); else { o.atk = null; o.tok = o.guarding = false; o.plan.length = 0; opened(o, 1.3); o.hitX = o.hitZ = 0; } } }
  });
}
// what a stroke like that takes of somebody who is still standing after it. Each of them once
function taken(e, type) {
  const [k, id, what] = PLACE[type], had = e.lost ||= new Set(); word(e, k); if (had.has(id)) return; had.add(id); if (id === 'arm') e.K = { ...e.K, wind: e.K.wind * 1.18 }; if (id === 'legs') e.K = { ...e.K, run: e.K.run * 0.72, rush: (e.K.rush || 0) * 0.72, push: e.K.push * 0.8 };
  if (!known.has('at-' + id)) { taught('at-' + id); say(k, what); }
}
// ---------- one flash after another ----------
// Leave your guard down, let him begin, and be in him in the instant before his blade is in you. He has it already and does not
// know it yet. The night all but stops, and a light stands in the next one: any blow, while it burns, goes through him too, wherever
// he is. Each light is shorter than the last. When it goes out, all of them fall
const FLASH = { by: null, n: 0, t: 0, T: 0, to: null, cut: [], on: 0 }, FLASH_AT = 0.15, FLASH_T = [1.0, 0.8, 0.66, 0.55, 0.46, 0.4], FLASH_FAR = 5.6;
const caught = (p, e) => { const a = e.atk; if (!a || a.done.has(p) || a.hit || FLASH.by || a.type === 'hurl') return false; if (Math.abs(angDiff(Math.atan2(p.pos.x - e.pos.x, p.pos.z - e.pos.z), e.yaw)) > 1.1) return false; return a.phase === 'w' ? a.dw - a.t < FLASH_AT * (root('sure') ? 1.25 : 1) : a.phase === 'a'; };
function flashNext(p) {
  const push = Math.hypot(p.go.x, p.go.z) > 0.25, want = Math.atan2(p.go.x, p.go.z); let best = null, bs = 1e9;
  for (const e of enemies) { if (e.dead || e.doomed || e.fin || e.fade > 0.5 || e.state !== 'fight' || e.alt > 1.4 || e.hid > 0) continue; const dx = e.pos.x - p.pos.x, dz = e.pos.z - p.pos.z, d = Math.hypot(dx, dz); if (d > FLASH_FAR || Math.hypot(e.pos.x, e.pos.z) > RING) continue; const s = d + (push ? Math.abs(angDiff(Math.atan2(dx, dz), want)) * 2.4 : 0) + (e.atk ? -0.8 : 0); if (s < bs) { bs = s; best = e; } }
  return best;
}
function flashCut(p, e, dirv, a) {
  const F = FLASH, big = !!e.K.poise, mid = new V3(e.pos.x, (e.K.mid || 1.15) * e.S, e.pos.z), tip = p.pup.tipV, way = tip && tip.lengthSq() > 4 ? tip.clone() : null; F.n++;
  a.n++; a.done.add(e); counted(p, e); feel(p, 'read'); if (e.atk) e.atk = null; e.tok = e.guarding = false; e.plan.length = 0; e.drawT = e.showT = e.ringT = e.callT = 0; p.mercy = Math.max(p.mercy, 0.9); p.past = null;
  slash(mid, e.S * 2, way, p.hue); flare(mid, 1, 0); SFX.cut(); SFX.read(); hitStop = Math.max(hitStop, F.n === 1 ? 0.09 : 0.05); punch = Math.max(punch, F.n === 1 ? 0.35 : 0); jolt(dirv.x, dirv.z, 0.1); petals.stir(e.pos.x, e.pos.z, 14, dirv.x * 9, dirv.z * 9); mist.part(e.pos.x, e.pos.z, 1.7, 0.8, dirv.x * 7, dirv.z * 7); if (F.n === 1) { onPaper(mid); word(p, '閃'); } spirits.touch(e, a.type, p);
  if (!e.dead) { e.doomed = true; e.stagger = 9; e.hitX = dirv.x; e.hitZ = dirv.z; F.cut.push([e, dirv.clone(), a.type]); }
  // iron is as far as it goes: the strong are cut to the quick, and the light goes out in them
  F.to = big ? null : flashNext(p); F.T = F.t = F.to ? FLASH_T[Math.min(F.n, FLASH_T.length) - 1] * (players.length > 1 ? 0.7 : 1) * (known.has('flash') ? 1 : 1.6) : 0.16;
}
function flashOn(p, e, mid, dirv, a) { FLASH.by = p; FLASH.n = 0; FLASH.cut = []; flashCut(p, e, dirv, a); if (FLASH.to && !known.has('flash')) say('閃', 'Cut before he struck. Now the next one, while the light is in him'); }
// he goes, and he is there: in one step past the one with the light in him
function flashGo(p, type) {
  const F = FLASH, e = F.to; if (!e || e.dead) return flashOut(); taught('flash'); const dx = e.pos.x - p.pos.x, dz = e.pos.z - p.pos.z, d = Math.max(0.3, Math.hypot(dx, dz)), yaw = Math.atan2(dx, dz);
  p.atk = null; p.buffer = null; p.spin = 0; p.stagger = 0; p.evT = 0; p.riposteT = 0; p.guarding = p.hold = false; p.attack(type, { yaw, step: d, on: 0.6 }); const a = p.atk; if (!a) return flashOut(); if (a.fin) { a.fin.fin = null; a.fin = null; } F.again = null;
  Object.assign(a, { flash: e, ch: 0, spin: false, iai: false, dash: true, dw: 0.10, da: 0.12, dr: 0.42, lunge: (d + 0.95 + (e.S - 1) * 0.4) / TUNE.step, on: 0.55 }); F.to = null; F.t = F.T = 0.6; p.mercy = Math.max(p.mercy, 1);
}
function flashOut() {
  const F = FLASH, p = F.by, cut = F.cut, n = F.n; if (!p) return; F.by = F.to = F.again = null; F.cut = []; F.n = 0; if (n > 1) { word(p, '一二三四五六七八九十'[Math.min(n, 10) - 1]); SFX.home(); }
  cut.forEach(([e, dirv, type], i) => after(0.10 + i * 0.09, () => {
    e.doomed = false; e.stagger = 1; if (e.dead || e.gone) return; const boss = BOSS.has(e.kind), big = !!e.K.poise, at = new V3(e.pos.x, (e.K.mid || 1.15) * e.S, e.pos.z), last = i === cut.length - 1; stripped(e, dirv); SFX.bone(); if (!big) e.lights = Math.min(3, 1 + i);
    if (big) { e.stagger = 0; const open = e.openT > 0; e.openT = Math.max(e.openT, 0.01); wound(e, boss ? 3 + Math.min(4, n) : 5 + n, p, { mid: at, dirv, push: 3 }); if (!e.dead && !open) { e.openT = 0; worn(e, 4 + n); } } else wound(e, e.hp, p, { mid: at, dirv, push: 3.4, a: { type, ch: 2, done: new Set() } });
    if (last && n > 1) { onPaper(at); shake = Math.max(shake, 0.14); gainKi(p, 2 * n); }
  }));
}
function flashTick(rdt) {
  const F = FLASH, p = F.by; F.on += ((p ? 1 : 0) - F.on) * (1 - Math.exp(-14 * rdt)); if (!p) return;
  if (!alive(p) || mode !== 'play' || run.phase === 'travel') return flashOut();
  const a = p.atk, e = a && a.flash; if (e && !a.gone) { if (a.phase === 'a') { a.gone = true; if (e.dead) return flashOut(); flashCut(p, e, new V3(Math.sin(a.aim), 0, Math.cos(a.aim)), a); } return; }
  if (F.to && F.to.dead) F.to = flashNext(p); if (F.again && F.to) return flashGo(p, F.again); if ((F.t -= rdt) <= 0) flashOut();
}
// Is something nearly at him that a blade could meet?
function coming(p) {
  const ahead = (x, z) => Math.abs(angDiff(Math.atan2(x - p.pos.x, z - p.pos.z), p.yaw)) < 1.5;
  for (const e of enemies) { const a = e.atk; if (!a || e.dead || a.phase === 'r' || !ahead(e.pos.x, e.pos.z)) continue; const d = Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z) - (e.S - 1) * 0.6, left = a.phase === 'w' ? a.dw - a.t : a.done.has(p) || a.hit ? 9 : 0; if (left + (a.type === 'smash' ? a.da * 0.6 : 0) < 0.27 && d < a.spec.reach + a.lunge + 0.7) return true; }
  for (const a of arrows) { if (a.by) continue; const q = a.m.position, x = p.pos.x - q.x, z = p.pos.z - q.z, on = x * a.v.x + z * a.v.z; if (on > 0 && on < 17 * 0.27 && Math.abs(x * a.v.z - z * a.v.x) < 0.6 && ahead(q.x, q.z)) return true; }
  for (const c of crescents) { if (c.mine) continue; const q = c.m.position; if (Math.hypot(q.x - p.pos.x, q.z - p.pos.z) < 1.1 + c.sp * 0.27 && ahead(q.x, q.z)) return true; }
  return false;
}
// What they leave goes to an open hand. It comes from further off to somebody who is not busy killing, and all of it comes when there is nobody left to kill
const palms = () => players.filter(alive).map(p => { const h = p.pup.bone('handL'), at = (p.palm ||= new V3()); if (h) h.getWorldPosition(at); else at.set(p.pos.x, 1.2, p.pos.z); return { at, x: p.pos.x, z: p.pos.z, r: run.phase === 'won' ? 60 : p.atk || p.evT > 0 || p.stagger > 0 ? 1.1 : (p.guarding ? 2.2 : 3.4) * (root('far') || 1), on: () => { p.catchT = 0.42; }, take: (ki, pink, n) => { p.catchT = 0.42; p.tookT = 0; carry(n); if (ki) gainKi(p, ki * (root('far') ? 1.3 : 1)); if (pink) { heal(p, 1); SFX.boon(); } else SFX.light(p.ki / 100); feel(p, 'light'); } }; });
// And you are not the only one who wants it. A hungry ghost leaves you alone for a light on the ground, and every one it eats makes
// it bigger and harder to kill; all of it is still in there. Whoever you came for drinks what is left near him
const SATED = 3, tasted = (k, t) => { if (!known.has(k)) { taught(k); say('喰', t); } };
function mouths() {
  const all = []; if (run.phase !== 'fight') return all;
  for (const e of enemies) {
    if (e.dead || e.doomed || e.state !== 'fight' || e.stagger > 0 || e.atk && !(e.thirst > 0) || e.fade > 0.5) continue; const boss = BOSS.has(e.kind); if (!boss && (e.kind !== 'gaki' || (e.fed || 0) >= SATED)) continue;
    all.push({ x: e.pos.x, z: e.pos.z, r: e.thirst > 0 ? 3.6 : boss ? 2.6 : 1.5, at: (e.maw ||= new V3()).set(e.pos.x + Math.sin(e.yaw) * 0.3, (boss ? 1.6 : 0.8) * e.S + ground(e.pos.x, e.pos.z), e.pos.z + Math.cos(e.yaw) * 0.3), on: () => {}, take: () => boss ? drank(e) : ate(e) });
  }
  return all;
}
function ate(e) {
  if (e.dead) return; e.fed = (e.fed || 0) + 1; e.hp += 1.5; e.maxHp = Math.max(e.maxHp, e.hp); e.S *= 1.2; e.pup.body.root.scale.setScalar(e.S); e.pup.shadow.scale.multiplyScalar(1.2); e.lights = 1 + e.fed; e.hue0 ||= new V3(0.55, 1.35, 2.5).multiplyScalar(0.5); e.flinch = 0.8; word(e, '喰'); SFX.rattle(); wave(e.pos.x, e.pos.z, 1.2 + 0.4 * e.fed, 0x9fd0ff); tasted('fed', 'It eats the light you leave, and grows. Cut it, and it all comes back'); if (e.fed >= SATED) { SFX.moan(1); e.lights = SATED + 2; }
}
function drank(e) { if (e.dead) return; e.hp = Math.min(e.maxHp, e.hp + e.maxHp * (e.thirst > 0 ? 0.07 : 0.025)); if (e.K.poise) e.poise = Math.min(e.K.poise, e.poise + 1); e.flinch = 0.6; word(e, '喰'); SFX.sigh(); wave(e.pos.x, e.pos.z, 1.8, 0x9fd0ff); tasted('drank', 'He drinks the light you leave near him. Take it before he does'); }
// ---- crescents: a cut that leaves the blade. Yours pass through foes, theirs can be parried
const crescents = [], moonMats = [true, false].map(sickle);
function throwCrescent(by, yaw, n, mine, big = 1, g = null, who = by) {
  const m = new THREE.Mesh(sickleG, moonMats[mine ? 0 : 1]); m.position.set(by.pos.x + Math.sin(yaw) * 0.8, 0.95, by.pos.z + Math.cos(yaw) * 0.8); m.rotation.y = yaw; scene.add(m);
  crescents.push({ m, by: who, big, g, yaw, n, mine, t: 0, sp: mine ? 15 : 7.5, life: mine ? big > 1 ? 0.85 : 0.6 : 1.7, done: new Set() }); SFX.moon();
}
function updateCrescents(dt) {
  for (let i = crescents.length - 1; i >= 0; i--) {
    const c = crescents[i], q = c.m.position; c.t += dt; q.x += Math.sin(c.yaw) * c.sp * dt; q.z += Math.cos(c.yaw) * c.sp * dt; c.m.scale.setScalar((0.7 + Math.min(0.5, c.t * 2)) * c.big); c.m.rotation.y = c.yaw; c.m.material.uniforms.t.value = c.t;
    for (const f of c.mine ? [...enemies] : players) {
      if (f.dead || f.down || c.done.has(f) || Math.hypot(f.pos.x - q.x, f.pos.z - q.z) > 1.1 * c.big) continue;
      c.done.add(f);
      if (c.mine) { if (c.g) spirits.touch(f, 'cut', c.by); if (f.dead) continue; counted(c.by, f); wound(f, c.n, c.by, { mid: new V3(f.pos.x, 1.1, f.pos.z), dirv: new V3(Math.sin(c.yaw), 0, Math.cos(c.yaw)), push: 2.5 }); }
      else if (f.evT <= 0) { if (turned(f, q, c.by)) c.t = 9; else harm(f, 'moon', new V3(q.x - Math.sin(c.yaw), 0, q.z - Math.cos(c.yaw)), 1, c.by.kind); }
    }
    if (c.t > c.life) { scene.remove(c.m); crescents.splice(i, 1); }
  }
}
// ---- guard and parry, for anything that can be met with steel. True if it was
function turned(p, from, att) {
  if (p.atk && p.atk.phase !== 'w') return false;
  const front = Math.abs(angDiff(Math.atan2(from.x - p.pos.x, from.z - p.pos.z), p.yaw)) < 1.5, at = new V3(p.pos.x + Math.sin(p.yaw) * 0.5, 1.25, p.pos.z + Math.cos(p.yaw) * 0.5);
  if (p.stagger > 0 || p.state !== 'fight' || !front) return false;
  if (p.parryT < TUNE.parryWin * (1 + 0.25 * lvl('wrist')) * (p.sword.turn || 1) * (root('sure') || 1)) {
    flare(at, 1.75); sparks.emit(at, 44, 3.2, null, 1.5); SFX.clash(); onPaper(at); mist.part(at.x, at.z, 2.3, 0.75); for (let i = 0; i < 6; i++) petals.stir(at.x + Math.sin(i) * 0.7, at.z + Math.cos(i) * 0.7, 4, Math.sin(i) * 7, Math.cos(i) * 7); hitStop = Math.max(hitStop, 0.10); shake = Math.max(shake, 0.12); p.kick(1.2, 0.6, 0.8);
    feel(p, 'parry'); jolt(p.pos.x - from.x, p.pos.z - from.z, 0.07); p.riposteT = 1.3; p.parryT = 9; p.mercy = Math.max(p.mercy, 0.3); p.guardP = 1; gainKi(p, 14); word(p, '弾'); taught('guard');
    if (att && att.stagger !== undefined && !att.dead) { stripped(att, new V3(Math.sin(p.yaw), 0, Math.cos(p.yaw))); att.atk = null; att.plan.length = 0; att.tok = false; att.guardP = 0; att.guardT = -1; att.guarding = false; if (att.K.poise) { att.stagger = 1.5; worn(att, p.turnBy ? 5 : 4); } else { att.stagger = 0; opened(att, 1.25); } att.hitX = att.hitZ = 0; att.stagSide = 1; att.kick(-2.5, 2.4, -2); }
    deed(p, 'turned'); if (p.sword.back && att && att.K && !att.dead) { const x = att.pos.x - p.pos.x, z = att.pos.z - p.pos.z, l = Math.hypot(x, z) || 1; counted(p, att); wound(att, p.sword.back, p, { mid: new V3(att.pos.x, 1.15 * att.S, att.pos.z), dirv: new V3(x / l, 0, z / l), push: 3 }); }
    if (p.turnBy) { p.next = p.turnBy; p.nextT = 0.07; p.turnBy = null; p.turnT = 0; word(p, '返'); taught('turn'); }          // it was a stroke, and it has done half its work already
    if (sworn('open')) { wave(p.pos.x, p.pos.z, 2.8, 0xffe2b0); for (const e of [...enemies]) if (e !== att && !e.dead && e.state === 'fight' && Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z) < 2.9) { if (e.K.poise) worn(e, 2); else { e.atk = null; e.tok = e.guarding = false; e.plan.length = 0; opened(e, 1.2); e.hitX = e.hitZ = 0; } } }
    const g = spirits.on('parry'); if (g) {          // it goes through the steel into him, and into whoever is leaning on him
      wave(p.pos.x, p.pos.z, 3, HUE[g.id]); if (att && att.K) spirits.touch(att, 'parry', p);
      for (const e of [...enemies]) { if (e.dead || e === att) continue; const dx = e.pos.x - p.pos.x, dz = e.pos.z - p.pos.z, d = Math.hypot(dx, dz) || 1; if (d < 2.8) { e.kv.x += dx / d * 4; e.kv.z += dz / d * 4; spirits.touch(e, 'parry', p); } }
    }
    return true;
  }
  if (p.guarding && !sworn('open')) {
    p.guardP -= 0.34 * (p.sword.frail || 1) / (1 + 0.5 * lvl('wrist')); p.guardT = 0; flare(at, 0.7, 0); sparks.emit(at, 14, 1.7, null, 0.8); SFX.block(); feel(p, 'block'); jolt(p.pos.x - from.x, p.pos.z - from.z, 0.05); p.kick(0, -0.9, -1.4); taught('guard');
    const by = att && att.atk, hard = by && (by.spec.heavy || att.S > 1.3); if (by) { const l = Math.hypot(p.pos.x - from.x, p.pos.z - from.z) || 1, k = hard ? 3.4 : 1.5; p.kv.x += (p.pos.x - from.x) / l * k; p.kv.z += (p.pos.z - from.z) / l * k; if (!hard && !by.spec.lane) { rebound(att, by, 0.32); att.cd = Math.max(att.cd, 0.5); } }
    if (att && att.kick) { att.kick(0, 1.2, -2); att.kv.set(att.pos.x - p.pos.x, 0, att.pos.z - p.pos.z).normalize().multiplyScalar(2); }
    if (p.guardP <= 0) { p.guardP = 0; p.guarding = p.hold = false; p.guardT = -0.8; p.stagger = 0.9; p.hitX = p.hitZ = 0; p.stagSide = 1; SFX.clash(); word(p, '崩'); }
    return true;
  }
  return false;
}
// a foe's strike arrives at a player
function blow(att, a, p) {
  if (p.mercy > 0) return; if (p === run.ward) return dim(p, att);
  if (p.evT > 0) { gainKi(p, 6 + root('close')); p.past = att; p.pastT = 1.1; return; }
  if (turned(p, att.pos, att)) return;
  // two strikes at once: yours is the one that counts
  if (p.atk && p.atk.phase === 'a' && a.type !== 'swipe' && !a.spec.heavy) { const at = new V3((att.pos.x + p.pos.x) / 2, 1.2, (att.pos.z + p.pos.z) / 2); flare(at, 1.25); sparks.emit(at, 26, 2.4, null, 1.1); SFX.clash(); att.atk = null; att.tok = false; att.stagger = Math.max(att.stagger, 0.35); return; }
  if (harm(p, a.type, att.pos, a.spec.hurt, att.kind) && (att.gifts || att.mask)) haunted(att, p);
}
// ---- somebody who has what you had ----
// Yours did it to them; his does it to you. The two that come from outside are drawn on the ground first
const omens = [], OMEN_R = 1.5, OMEN_T = 1.0, giftIn = e => e.mask || (e.gifts && e.gifts.length ? e.gifts[(e.nth || 0) % e.gifts.length].split(':')[0] : '');
const omen = (id, by, x, z, o = {}) => omens.push({ id, by, x, z, t: 0, T: OMEN_T, r: OMEN_R, ...o });          // with a `yaw` it is a lane, and what comes down it is a crescent
// as he swings: what will be where you are standing now in a second
function haunt(e, p) { const id = giftIn(e); if (p && !e.mask && (id === 'fox' || id === 'tiger')) omen(id, e, p.pos.x, p.pos.z); }
const chill = (p, k = 0.6, t = 2.2) => { p.cold = k; after(t, () => { p.cold = 1; }); };
// as he lands one
function haunted(e, p) {
  const id = giftIn(e); if (!id) return; e.nth = (e.nth || 0) + 1; spirits.puff(id, p.pos.x, 1.2, p.pos.z, 20, 2.2); VOICE[id](0.8);
  if (id === 'crane') chill(p); else if (id === 'crow') p.ki = 0; else if (id === 'deer') { e.hp = Math.min(e.maxHp, e.hp + 3); spirits.puff('deer', e.pos.x, 1.3, e.pos.z, 24, 1.4); }
}
function updateOmens(dt) {
  for (let i = omens.length - 1; i >= 0; i--) {
    const o = omens[i]; if (o.by.dead) { omens.splice(i, 1); continue; } if ((o.t += dt) < 0) continue;
    if (o.yaw === undefined && Math.random() < 20 * o.r / OMEN_R * dt) { const a = rand(0, 6.283), q = o.r > 2 ? o.r * Math.sqrt(Math.random()) : 0; spirits.puff(o.id, o.x + Math.sin(a) * q, 0.4, o.z + Math.cos(a) * q, 1, 0.6, 0.9); }
    if (o.t < o.T) continue; omens.splice(i, 1); if (o.yaw !== undefined) { throwCrescent(o.by, o.yaw, 1, false); continue; }
    const at = new V3(o.x, 0.2, o.z), cold = o.id === 'crane'; if (o.id === 'tiger') spirits.bolt(o.x, o.z); else VOICE[o.id](1); spirits.puff(o.id, o.x, 0.8, o.z, cold ? 90 : 34, cold ? 5 : 3, 0.8); wave(o.x, o.z, o.r + 0.4, HUE[o.id]); if (!cold) shake = Math.max(shake, 0.18); if (o.then) o.then();
    for (const p of players) if (alive(p) && p.evT <= 0 && Math.hypot(p.pos.x - o.x, p.pos.z - o.z) < o.r) { if (cold) { if (p.mercy <= 0) { chill(p, 0.55, 2.6); word(p, '霜'); } } else if (harm(p, o.id, at, 1, o.by.kind || 'dragon') && o.id === 'crow') p.ki = 0; }
    if (!cold) for (const e of [...enemies]) if (!e.dead && e !== o.by && Math.hypot(e.pos.x - o.x, e.pos.z - o.z) < o.r) wound(e, 2, null, { mid: new V3(e.pos.x, 1, e.pos.z), dirv: new V3(), push: 0 });
  }
}
// ---- the ground on its way to you, out of the place where the club fell. Go through it; or turn it, in the instant it is there
const quakes = new Quakes(scene);
function shaken(q) {
  if (Math.random() < 0.5) { const a = rand(0, 6.283); dust.emit(_w[0].set(q.x + Math.sin(a) * q.r, 0.1, q.z + Math.cos(a) * q.r), 2, 0.7, null, 0.5); chips.emit(_w[0], 1, 0.8, null, 1.5); }
  for (const p of players) { if (!alive(p) || q.done.has(p) || Math.abs(Math.hypot(p.pos.x - q.x, p.pos.z - q.z) - q.r) > 0.4) continue; q.done.add(p); if (p.evT > 0) { gainKi(p, 5 + root('close')); continue; }
    const from = new V3(q.x, 0, q.z), was = p.guarding; p.guarding = false; const met = turned(p, from, q.by); p.guarding = was; if (!met) harm(p, 'quake', from, 1, q.by.kind); }
}
// the club lands on a place, not a person: get out of the place, or turn it with a parry
function smash(att, a) {
  a.hit = true;
  const [ox, r] = smashSpot(att), ip = new V3(att.pos.x + Math.sin(att.yaw) * ox, 0.1, att.pos.z + Math.cos(att.yaw) * ox); if ((att.woke || att.quakes) && att.kind === 'lord') { quakes.put(ip.x, ip.z, r * 0.8, 10.5, 5.6, att); SFX.quake(); }
  dust.emit(ip, 22, 1.8, null, 0.4); chips.emit(ip, 24, 2.6, null, 2.2); SFX.slam(); mist.part(ip.x, ip.z, r * 1.25, 1); for (let i = 0; i < 10; i++) { const u = i / 10 * 6.283; petals.stir(ip.x + Math.sin(u) * r * 0.6, ip.z + Math.cos(u) * r * 0.6, 4, Math.sin(u) * 10, Math.cos(u) * 10); }  shake = Math.max(shake, 0.32); hitStop = Math.max(hitStop, 0.05); wave(ip.x, ip.z, r + 0.5, 0xd8c8b0); litter.shake(ip.x, ip.z, 0.7);
  for (const p of players) {
    if (!alive(p) || p.evT > 0 || Math.hypot(p.pos.x - ip.x, p.pos.z - ip.z) > r) continue;
    const held = p.guarding; p.guarding = false;                 // no guard holds a club; only the first instant of one does
    if (turned(p, att.pos, att)) continue;
    p.guarding = held; if (harm(p, 'smash', att.pos, 2, att.kind)) p.kv.addScaledVector(new V3(p.pos.x - att.pos.x, 0, p.pos.z - att.pos.z).normalize(), 6);
  }
  for (const o of [...enemies]) { if (o === att || o.dead || o.K.poise || o.state !== 'fight' || o.fade > 0.5 || o.alt > 0) continue; const dx = o.pos.x - ip.x, dz = o.pos.z - ip.z, d = Math.hypot(dx, dz) || 1; if (d < r) wound(o, 3, att, { mid: new V3(o.pos.x, 1.1, o.pos.z), dirv: new V3(dx / d, 0, dz / d), push: 5, a }); }
}
const smashSpot = att => [1.9 * (0.5 + att.S * 0.4), 1.7 * (0.55 + att.S * 0.35)];
// kiai: one drawn-out cut that goes all the way round
function kiaiBurst(att, a) {
  feel(att, 'kiai'); a.hit = true; att.ki = 0; att.mercy = Math.max(att.mercy, 0.6);
  // two voices, one breath: it goes further, and it does both of you good
  const mate = players.find(p => p !== att && alive(p) && time - (p.kiaiAt ?? -9) < 1.4 && Math.hypot(p.pos.x - att.pos.x, p.pos.z - att.pos.z) < 7), far = mate ? 8.6 : 5.4; att.kiaiAt = mate ? -9 : time;
  if (mate) { mate.kiaiAt = -9; pair.kiai++; heal(att, 1); heal(mate, 1); word(att, '合'); for (const p of [att, mate]) wave(p.pos.x, p.pos.z, far, PCOLS[p.slot]); }
  petals.burst(att.pos.x, 1.2, att.pos.z, 160); sparks.emit(new V3(att.pos.x, 1.1, att.pos.z), 40, 4, null, 1); SFX.kiai(); cue('kiai'); mist.part(att.pos.x, att.pos.z, 4.2, 1); crows.startle(att.pos.x, att.pos.z, 14); shake = 0.4; hitStop = 0.1; slowT = Math.max(slowT, 0.35); wave(att.pos.x, att.pos.z, 5.6, 0xffd2de); punch = 1;
  if (dragon && !dragon.dead && dragon.head.position.y < 3 && dragon.head.position.distanceTo(att.pos) < 6) dragon.hurt(6, att);
  for (const e of [...enemies]) {
    if (e.dead) continue; const dx = e.pos.x - att.pos.x, dz = e.pos.z - att.pos.z, d = Math.hypot(dx, dz) || 1; if (d > far) continue;
    counted(att, e); spirits.touch(e, 'kiai', att); wound(e, 5, att, { mid: new V3(e.pos.x, 1.2, e.pos.z), dirv: new V3(dx / d, 0, dz / d), push: 7, a });
  }
  taught('kiai');
}
// What fills the breath: a little from whoever falls, more from a blow slipped, most from a blow turned. It is not for every other wave
const BREATH = 0.45, gainKi = (p, n) => { if (!p || !p.isPlayer) return; const was = p.ki; p.ki = Math.min(100, p.ki + n * (1 + 0.4 * lvl('spirit')) * (p.sword.breath || 1) * (sworn('dark') ? 2 : 1)); if (was < 100 && p.ki >= 100) { SFX.bell(); word(p, '気'); feel(p, 'ready'); } };
function turnedByMail(p, mid) {
  if (p.mail <= 0) return false;
  p.mail--; p.mercy = 0.9; p.stagger = 0.2; p.hitX = p.hitZ = 0; p.atk = null; p.kick(0, -1, -2); sparks.emit(mid, 26, 2.2, null, 1); SFX.block(); shake = Math.max(shake, 0.15); word(p, '鎧'); return true;
}
// What the hands feel. Each thing has its own beat, so a fight can be followed without
// looking: a tick as a blow aimed at you is about to come, two knocks for a parry, one long
// one for a petal lost. [phone, in ms: on, off, on…] and [pad: strong, weak, ms]
const FELT = { tick: [6, 0, 0.35, 30], told: [[9], 0, 0.22, 40], cut: [[14], 0.18, 0.32, 60], fell: [[24], 0.42, 0.3, 90], block: [[20], 0.35, 0.1, 70], stopped: [[18, 16, 8], 0.55, 0.5, 90], parry: [[14, 34, 30], 0.75, 1, 130], hurt: [[70], 1, 0.6, 260], ready: [[10, 60, 10], 0, 0.5, 160], kiai: [[60, 30, 120], 1, 1, 420], read: [[12, 70, 40], 0.3, 0.9, 200], end: [[30, 60, 90], 0.9, 0.9, 340], light: [[4], 0, 0.14, 24] };
let rumbleOn = true; try { rumbleOn = localStorage.getItem('arcadeRumble') !== 'off'; } catch (e) {}
function feel(p, what) {
  if (!p || !p.isPlayer || !p.input) return; const [ms, strong, weak, len] = FELT[what];
  if (p.input.kind !== 'pad') { if (device === 'touch') buzz(ms); return; }
  if (!rumbleOn) return;
  try { const g = navigator.getGamepads()[p.input.index]; g && g.vibrationActuator && g.vibrationActuator.playEffect('dual-rumble', { duration: len, strongMagnitude: strong, weakMagnitude: weak })?.catch?.(() => {}); } catch (e) {}
}
// a player loses `n` petals. True if the blow counted at all
function harm(p, kind, from, n = 1, by = null) {
  if (!alive(p) || p.mercy > 0) return false;
  const mid = new V3(p.pos.x, 1.15, p.pos.z), dirv = new V3(p.pos.x - from.x, 0, p.pos.z - from.z).normalize();
  if (turnedByMail(p, mid)) return true;
  feel(p, 'hurt'); p.hitX = dirv.x; p.hitZ = dirv.z; jolt(dirv.x, dirv.z, 0.2); p.lastBy = by; p.hp = Math.max(0, p.hp - n); p.mercy = 1.1; p.stagger = 0.32; p.atk = null; p.buffer = null; p.spin = 0; p.guarding = false; p.flinch = 1; p.stagSide = Math.random() < 0.5 ? 1 : -1;
  if (p.state === 'busy') { p.state = 'fight'; p.onDone = null; }
  p.kv.addScaledVector(dirv, 4); combo = 0; petals.burst(mid.x, mid.y, mid.z, 40); blood.emit(mid, 24, 1.4, dirv, 1.2); if (p.hp > 0) bleed(p, mid, dirv, null, 0.85); SFX.hurt(); shake = Math.max(shake, 0.26); flash = 0.07; drama = Math.max(drama, 0.55); hitStop = Math.max(hitStop, 0.07);
  if (p.hp <= 0) die(p, { pos: from.clone() }, mid, dirv);
  return true;
}
function heal(p, n) { if (p.dead) return; const was = p.hp; p.hp = Math.min(petalsMax(), p.hp + n); if (p.hp > was) { petals.burst(p.pos.x, 1.6, p.pos.z, 24); word(p, '花'); } }
const petalsMax = () => Math.max(1, PETALS + lvl('petal') + (run.lent || 0) + root('bloom') - (run.debt || 0) - (sworn('cup') ? 2 : 0) - (grim('bare') ? root('bloom') + 2 : grim('lean') ? 2 : 0));

const DOWN_T = 20;
const alive = p => !!p && !p.dead && !p.down;
// with a friend still standing a last petal only puts you down: they have until the ring closes to stand beside you
function goDown(p, mid, dirv) {
  Object.assign(p, { down: true, downT: DOWN_T + 8 * lvl('breath'), raiseT: 0, atk: null, buffer: null, stagger: 0, evT: 0, state: 'fight', onDone: null, running: false, guarding: false });
  spill(p, mid, 60, 2, dirv, 1.4); SFX.cut(); tone(98, 1.4, 0.2, 'sine', 0.05, 49); say('伏', `${pName(p)} is down. Stand beside them`);
}
function raise(q, by, hp = 2) {
  if (!q.down) return;
  q.down = false; q.hp = Math.min(petalsMax(), hp); q.mercy = 2.2; q.stagger = 0; petals.burst(q.pos.x, 1, q.pos.z, 50); SFX.raise(); word(q, '起');
}
function raising(dt) {
  for (const q of players) q.lifting = false;
  for (const q of players) {
    if (!q.down) continue;
    const by = players.find(o => alive(o) && !o.atk && Math.hypot(o.pos.x - q.pos.x, o.pos.z - q.pos.z) < 1.7);
    if (by) { by.lifting = true; if (by.speedNow < 0.2) by.yaw = turn(by.yaw, Math.atan2(q.pos.x - by.pos.x, q.pos.z - by.pos.z), 8 * dt); }
    q.raiseT = by ? (q.raiseT || 0) + dt : Math.max(0, (q.raiseT || 0) - dt * 0.5);
    if (q.raiseT > (lvl('breath') ? 0.8 : 1.7)) raise(q, by);
  }
}
// what he gave the tree, given back: once a night he does not stay down
function notYet(p, mid, dirv) {
  p.risen = true; p.hp = Math.min(petalsMax(), root('rise')); Object.assign(p, { mercy: 2.4, stagger: 0.75, atk: null, buffer: null, guarding: false, evT: 0 }); slowT = Math.max(slowT, 0.9); punch = 1; shake = Math.max(shake, 0.2); drama = 1; SFX.raise(); SFX.bell(); petals.burst(p.pos.x, 1, p.pos.z, 90); wave(p.pos.x, p.pos.z, 4.2, 0xffd0dc); mist.part(p.pos.x, p.pos.z, 4, 1);
  for (const e of enemies) { if (e.dead) continue; const x = e.pos.x - p.pos.x, z = e.pos.z - p.pos.z, d = Math.hypot(x, z) || 1; if (d < 4.2 && !e.K.poise && e.state === 'fight') { e.atk = null; e.tok = false; bump(e, new V3(x / d, 0, z / d), 4.5); } else if (d < 4.2) { e.kv.x += x / d * 4; e.kv.z += z / d * 4; e.atk = null; e.stagger = Math.max(e.stagger, 0.7); } }
  say('命', 'Not yet');
}
function bleedOut(p) { p.down = false; die(p, { pos: p.pos.clone() }, new V3(p.pos.x, 0.6, p.pos.z), new V3(0, 0, 1), null, true); }
// he who told them what to do is gone, and for a moment none of them knows
const PAIRS2 = new Set(['zombie', 'bandit', 'ronin', 'spear', 'glaive', 'gaki', 'shinobi']);
function lost(c) {
  let n = 0; for (const o of enemies) { if (o.dead || o.K.poise || o.kind === 'chief' || o.kind === 'monk' || Math.hypot(o.pos.x - c.pos.x, o.pos.z - c.pos.z) > 11) continue; o.both = null; o.tok = o.guarding = false; o.cd = Math.max(o.cd, rand(1.8, 3)); o.backT = rand(1.4, 2.4); o.drawT = o.showT = 0; if (o.atk && o.atk.phase === 'w') o.atk = null; o.plan.length = 0; if (n++ < 2) word(o, '怯'); }
  if (n) { SFX.sigh(); SFX.toll(); } return n;
}
function die(def, att, mid, dirv, a, final) {
  if (def.isPlayer && !final && !def.risen && root('rise')) return notYet(def, mid, dirv);
  if (def.isPlayer && !final && players.some(p => p !== def && alive(p))) return goDown(def, mid, dirv);
  const ran = def.speedNow > 1.7 || def.running && def.speedNow > 1;
  Object.assign(def, { dead: true, down: false, atk: null, deadT: 0, speedNow: 0, spin: 0, drawT: 0, running: false, guarding: false, tok: false });
  def.fell = fallOf(def, dirv.x, dirv.z, a, ran); def.lie = rand(3.8, 5.6) + (/^(Kneels|ToKnees|Topples)/.test(def.fell) ? 0.9 : 0);
  spill(def, mid, 46, 2.3, dirv, 1.7); petals.burst(mid.x, mid.y + 0.4, mid.z, 26); bleed(def, mid, dirv, a, 1.15);
  if (def.isPlayer) {
    SFX.kill(); shake = 0.3; flash = 0.35; if (!players.some(alive)) slowT = 1.1;
    if (!players.some(alive)) { for (const q of players) if (q.down) { q.down = false; q.dead = true; q.deadT = 0; } const r = runId; after(1.5, () => { if (r === runId) gameOver(); }); }
    return;
  }
  if (def === run.past && !att) def.gifts = [];          // the bell took him, not you
  removeEnemy(def); corpses.push(def); kills++; felled++; const few = def.lights || 1, m = def.K.poise ? 4 : few; for (let i = 0; i < m; i++) if (!souls.leave(def.pos.x + (m > 1 ? rand(-0.35, 0.35) : 0), def.pos.z + (m > 1 ? rand(-0.35, 0.35) : 0), Math.min(2, def.S) * (i ? 0.7 : 1), (def.hitA === 'kiai' ? 0 : BREATH) * def.K.ki * (def.K.poise ? 1 : few) / m, 0, def.rich || RICH[def.kind] || 1)) { gainKi(att && att.isPlayer ? att : players.find(alive), (def.hitA === 'kiai' ? 0 : BREATH) * def.K.ki / m); carry(def.rich || RICH[def.kind] || 1); } if (def.lights === 9) souls.leave(def.pos.x, def.pos.z, 1.3, 0, 1); if (def.kind === 'lord') for (const p of players) if (!p.dead) deed(p, 'gate'); if (def.kind === 'past' && att && !run.typed) NIGHT.self = (NIGHT.self || 0) + 1; crows.startle(def.pos.x, def.pos.z, 7);
  const last = !enemies.some(o => !o.dead) && !(gameMode === 'horde' && run.queue.length), big = ['lord', 'marked', 'master', 'past', 'troll'].includes(def.kind);
  if (big || (last && gameMode !== 'watches') || gameMode === 'duel') { slowT = big ? 1.1 : 0.45; punch = 1; hitStop = 0.1; SFX.kill(); shake = Math.max(shake, 0.2); onPaper(mid); } else SFX.fell();
  spirits.fell(def); if (def.kind === 'chief') lost(def);
  if (att && att.isPlayer) { att.killsN++; for (const o of enemies) if (!o.dead && !o.tok && !o.atk && o.K.ring && o.state === 'fight' && o.stagger <= 0 && Math.random() < 0.6 && Math.hypot(o.pos.x - def.pos.x, o.pos.z - def.pos.z) < 2.6) o.backT = rand(0.5, 0.9); }
  if (def.raised) for (const z of def.raised) if (!z.dead) after(rand(0.1, 0.7), () => { if (!z.dead) die(z, null, new V3(z.pos.x, 1, z.pos.z), new V3(0, 0, 1), { type: 'strings' }); });
  if (def.rock) { scene.remove(def.rock); def.rock = null; }
  if (def.kind === 'ghost') { def.lie = 0.35; SFX.sigh(); }
  fellIn(def);
}
// ---- a body, or what it was holding, meets the ground: and the ground knows it
told.land = (what, p, k, f) => {
  if (what === 'steel') { SFX.steel(k); if (k > 0.35) sparks.emit(new V3(p.x, p.y + 0.03, p.z), 5, 1.2, null, 0.8); petals.stir(p.x, p.z, 5, 0, 0); return; }
  if (what === 'wood') { SFX.knock(k); petals.stir(p.x, p.z, k > 1 ? 24 : 6, 0, 0); if (k > 1) { shake = Math.max(shake, 0.12); dust.emit(new V3(p.x, 0.15, p.z), 12, 1.3, null, 0.4); } return; }
  const S = f.S, big = f.K.club; petals.stir(p.x, p.z, Math.round(big ? 40 + 40 * k : 10 + 20 * k), 0, 0); mist.part(p.x, p.z, (big ? 1.7 : 0.7) + 0.5 * k, 0.3 + 0.35 * k); dust.emit(new V3(p.x, 0.12, p.z), Math.ceil((big ? 16 : 5) * k), 0.7 + 0.5 * S * k, null, 0.3);
  if (big && k > 0.4) { litter.shake(p.x, p.z, 0.9); SFX.slam(); shake = Math.max(shake, 0.14 * S * k); wave(p.x, p.z, 2.6, 0xcbb9a4); } else if (k > 0.5) SFX.drop(); else SFX.knee();
};
told.beat = (clip, i, f, pup) => {
  const x = f.pos.x, z = f.pos.z, s = Math.sin(f.yaw), c = Math.cos(f.yaw);
  if (clip === 'Broom') { SFX.brush(clamp(1 - centroid().distanceTo(f.pos) / 9, 0, 1)); petals.stir(x + s * 0.8, z + c * 0.8, 9, c * 3.4, -s * 3.4); return; }
  if (clip === 'Cracks') SFX.crack(); else if (clip === 'Stamps') { SFX.knock(0.8); SFX.thud(0.35); const X = x + s * 0.32, Z = z + c * 0.32; dust.emit(new V3(X, 0.06, Z), 4, 0.6, null, 0.15); petals.stir(X, Z, 8, 0, 0); }
  else if (clip === 'Scrape') { if (!i) SFX.scrape(); if (pup.baseW) sparks.emit(pup.baseW, 6, 1.4, null, 0.5); }
  else if (clip === 'Reels') { SFX.slam(); shake = Math.max(shake, 0.12); dust.emit(new V3(x, 0.12, z), 16, 1.1, null, 0.3); petals.stir(x, z, 50, 0, 0); mist.part(x, z, 2, 0.8); litter.shake(x, z, 0.5); }
  else if (clip === 'Roars') {      // it is only air. But there is a good deal of it
    const big = f.S > 2 ? 1 : 0.7; SFX.roar(big); shake = Math.max(shake, 0.16 * f.S / 1.5); wave(x, z, 4.2 * f.S / 1.5, 0xcbb9a4); gutter.k = 1; mist.part(x, z, 3.4, 0.9); crows.startle(x, z, 14); litter.shake(x, z, 1); for (let k = 0; k < 14; k++) { const u = k / 14 * 6.283; petals.stir(x + Math.sin(u) * 1.6, z + Math.cos(u) * 1.6, 5, Math.sin(u) * 9, Math.cos(u) * 9); }
    for (const p of players) { const dx = p.pos.x - x, dz = p.pos.z - z, d = Math.hypot(dx, dz) || 1; if (alive(p) && d < 5) { p.kv.x += dx / d * 3.2; p.kv.z += dz / d * 3.2; } }
  }
};
// the fallen lie where they fell a while, and then go to petals and ash. That also keeps the clearing clear
function updateCorpses(dt) {
  if (corpses.length > (light3D ? 7 : 11)) { const c = corpses.find(q => !q.isPlayer && q.deadT < q.lie); if (c) c.lie = Math.max(1.2, Math.min(c.lie, c.deadT)); }
  for (let i = corpses.length - 1; i >= 0; i--) {
    const c = corpses[i]; if (c.isPlayer) continue; const was = c.deadT; c.tick(dt);
    if (was < c.lie && c.deadT >= c.lie) petals.burst(c.pup.shadow.position.x, 0.35, c.pup.shadow.position.z, 22);
    if (!c.pup.rest || c.deadT >= c.lie) c.visual(dt);
    if (c.deadT > c.lie + 1.6) { c.remove(); corpses.splice(i, 1); }
  }
}

// ---------- marks: small things drawn for a moment ----------
const fresh = (n, make) => { const all = Array.from({ length: n }, make); let i = 0; return { all, next: () => all[i++ % n] }; };
const adds = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, ...GLOWS, depthWrite: false, side: THREE.DoubleSide, fog: false });
// a white line across whoever was cut
const slashGeo = new THREE.CircleGeometry(1, 4).scale(1, 0.022, 1);      // four corners: a blade of light, thick in the middle
const slashes = fresh(14, () => { const m = new THREE.Mesh(slashGeo, adds(new THREE.Color(1.5, 1.1, 0.9))); m.visible = false; m.material.depthTest = false; m.renderOrder = 5; scene.add(m); return { m, t: 1, roll: 0 }; });
// ink out of the wound, along the cut that made it
const splash = new Splash(scene, light3D ? 5 : 9), needles = new Needles(scene), shades = new Shades(scene, light3D ? 2 : 6), flares = new Flares(scene), seams = new Seams(scene), flare = (p, big, ring = 1) => flares.at(p, p.y + ground(p.x, p.z), big, ring);
function bleed(f, at, dirv, a, far = 1) {
  const cutting = a && a.type !== 'thrust' && a.type !== 'kiai', s = cutting ? a.back ? -1 : 1 : Math.random() < 0.5 ? -0.55 : 0.55, ax = _w[2].set(dirv.z * s + dirv.x * (cutting ? 0.35 : 1), 0.36, -dirv.x * s + dirv.z * (cutting ? 0.35 : 1));
  splash.at(_w[3].set(at.x, at.y + ground(at.x, at.z), at.z), ax, { red: f.isPlayer, big: far * Math.min(1.7, f.S || 1), wide: cutting ? a.type === 'sweep' ? 0.42 : 0.55 : a && a.type === 'thrust' ? 0.3 : 0.7 });
}
// A few moments are worth stopping for: for a breath there is only ink, paper and what is red.
// Never twice within two seconds, and never for anyone who asked for less movement
let paper = 9, paperAt = -9;
function onPaper(at) { if (reduceMotion.matches || mode !== 'play' || time - paperAt < 2) return; paperAt = time; paper = 0; spreadFrom(at); }
function spreadFrom(at) { _w[2].set(at.x, at.y, at.z).project(cam); lens.from.x = _w[2].x * 0.5 + 0.5; lens.from.y = _w[2].y * 0.5 + 0.5; }
const SLASH = new THREE.Vector3(1.5, 1.1, 0.9);
function slash(at, S = 1, way = null, hue = null) { const s = slashes.next(), c = hue ? [hue.x * 2.4 + .25, hue.y * 2.4 + .25, hue.z * 2.4 + .25] : [SLASH.x, SLASH.y, SLASH.z]; s.m.material.color.setRGB(...c); s.t = 0; s.roll = rand(-1.1, 1.1) + (Math.random() < 0.5 ? Math.PI : 0); s.way = way ? (s.way0 ||= new V3()).copy(way) : null; s.S = S; s.m.position.copy(at); s.m.position.y += ground(at.x, at.z); s.m.visible = true; }
// a star on the point of a blade: the last warning, and the only one that is timed
const glintGeo = (() => { const p = [], n = 8; for (let i = 0; i < n; i++) { const a = i / n * 6.283, b = (i + 1) / n * 6.283, r = k => k % 2 ? 0.09 : 1; p.push(0, 0, 0, Math.cos(a) * r(i), Math.sin(a) * r(i), 0, Math.cos(b) * r(i + 1), Math.sin(b) * r(i + 1), 0); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); return g; })();
const glints = fresh(12, () => { const m = new THREE.Mesh(glintGeo, adds(new THREE.Color(2.4, 0.62, 0.3))); m.visible = false; m.material.depthTest = false; m.renderOrder = 6; scene.add(m); return { m, t: 1 }; });
function glint(f) { const g = glints.next(); g.f = f; g.t = 0; g.m.visible = true; nz(0.09, 'highpass', 5200, 7800, 2, 0.06); }
// a ring running out along the ground
const waves = new Ripples(scene), wave = (x, z, r, color) => waves.put(x, z, r, color);
// one character over somebody's head: 弾 parried, 崩 guard broken, 気 the kiai is ready
const wordTex = {}, words = fresh(10, () => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false, depthWrite: false, fog: false })); m.visible = false; m.renderOrder = 6; scene.add(m); return { m, t: 9 }; });
document.fonts?.load('116px Yuji', '斬').then(() => { for (const k in wordTex) { wordTex[k].dispose(); delete wordTex[k]; } }, () => 0);      // anything written before the brush arrived is written again
function glyph(k, col = '#fff', halo = '#0b070c') {
  return wordTex[k + col] ||= (() => {
    const c = document.createElement('canvas'), n = 160; c.width = c.height = n; const g = c.getContext('2d'); g.font = '116px Yuji, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = halo + 'cc'; g.shadowBlur = 20; g.fillStyle = col; g.fillText(k, n / 2, n * 0.54); g.shadowBlur = 6; g.fillText(k, n / 2, n * 0.54); g.shadowBlur = 0;
    // the brush was running dry: a few hairs of it did not touch the paper
    g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(0,0,0,${rand(0.15, 0.6)})`; g.lineWidth = rand(0.6, 2.2); const y = rand(0, n), x = rand(0, n * 0.8); g.beginPath(); g.moveTo(x, y); g.lineTo(x + rand(20, 80), y - rand(4, 18)); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
}
// one word to a body, and never more than three in the air: the oldest of them has been read
function word(f, k) { let w = words.all.find(w => w.m.visible && w.f === f); if (!w) { const up = words.all.filter(w => w.m.visible).sort((a, b) => b.t - a.t); w = up.length > 2 ? up.find(w => !w.f.isPlayer) || up[0] : words.all.find(w => !w.m.visible) || words.next(); } w.f = f; w.t = 0; w.m.material.map = glyph(k, ...document.body.dataset.act === '3' ? [f.isPlayer ? '#1d100c' : '#7c1409', '#ffe9c6'] : [f.isPlayer ? '#fff4ee' : '#ffcf9a']); w.m.material.needsUpdate = true; w.m.visible = true; }
const bolts = fresh(6, () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(10 * 3), 3)); const m = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xe8f2ff, transparent: true, fog: false })); m.visible = false; m.frustumCulled = false; scene.add(m); return { m, t: 1 }; });
function bolt(at) {
  const b = bolts.next(), p = b.m.geometry.attributes.position; b.t = 0; b.m.visible = true;
  for (let i = 0; i < 10; i++) { const k = (1 - i / 9) * 0.8; p.setXYZ(i, at.x + rand(-k, k), 9 * (1 - i / 9), at.z + rand(-k, k)); }
  p.needsUpdate = true; sparks.emit(new V3(at.x, 1, at.z), 12, 2, null, 1);
}
// ---- the masks' side of it. What each of them sounds like, and the first time two of them meet
const VOICE = {
  fox: v => { nz(0.5, 'lowpass', 2400, 500, 0.6, 0.30 * v); nz(0.25, 'bandpass', 900, 1900, 1.2, 0.16 * v, 0.03); }, tiger: v => { nz(0.09, 'highpass', 5200, 1500, 0.6, 0.40 * v); nz(0.5, 'lowpass', 1300, 90, 0.5, 0.34 * v, 0.02); },
  crane: v => { [2637, 3136, 3951].forEach((f, i) => tone(f, 0.5 - i * 0.1, 0.022 * v, 'sine', i * 0.04)); nz(0.3, 'highpass', 6000, 8000, 0.7, 0.05 * v); }, hare: v => { tone(880, 0.5, 0.05 * v, 'triangle', 0, 1320); tone(1760, 0.4, 0.018 * v, 'sine', 0.05); },
  crow: v => { nz(0.22, 'bandpass', 1300, 800, 5, 0.22 * v); tone(rand(520, 600), 0.16, 0.03 * v, 'sawtooth', 0, 380); }, deer: v => { tone(659, 0.7, 0.04 * v); tone(988, 0.8, 0.028 * v, 'sine', 0.07); } };
let voiced = -9; const pairs = new Set(store('sange-pairs') || []);
const wrath = new Wrath({ omen: (id, x, z, o) => omen(id, wrath.e, x, z, o), after: (t, f) => after(t, f), foe: e => foeOf(e), puff: (...a) => spirits.puff(...a), voice: (id, v) => VOICE[id](v), knock: v => SFX.knock(Math.min(1.2, v)),
  cast: (e, t, how) => { e.show = how; e.showT = t; e.shows = (e.shows || 0) + 1; e.tok = e.running = e.guarding = false; }, thirst: e => { word(e, '命'); SFX.sigh(); }, spilt: e => { word(e, '崩'); SFX.clash(); },
  worn: (e, id, i) => { const M = maskOf(id); VOICE[id](1); SFX.boon(); spirits.puff(id, e.pos.x, 1.9, e.pos.z, 60, 2.6, 0.6); wave(e.pos.x, e.pos.z, 5, HUE[id]); e.hue0 = HUE[id]; say(M.k, `${M.name}. ${i ? 'You left this one too' : 'You walked past it'}`); },
  broken: (e, id, at) => { const p = at.clone(); cue('break'); SFX.crack(); SFX.kill(); VOICE[id](1); slash(p, 1.3, null, HUE[id]); chips.emit(p, 40, 3, null, 2); spirits.puff(id, p.x, p.y, p.z, 90, 4, 0.4); wave(e.pos.x, e.pos.z, 6, HUE[id]); hitStop = Math.max(hitStop, 0.13); slowT = Math.max(slowT, 0.5); punch = 1; shake = Math.max(shake, 0.25); e.hue0 = null; word(e, '割'); for (const q of players) if (alive(q)) gainKi(q, 25); for (let i = omens.length - 1; i >= 0; i--) if (omens[i].by === e) omens.splice(i, 1); } });
const spirits = new Spirits(scene, { held, foes: () => enemies, sky: () => run.sky, after: (t, f) => after(t, f), wound: (...a) => wound(...a), gainKi: (p, n) => gainKi(p, n), slash: (at, S, hue) => slash(at, S, null, hue),
  mend: n => { for (const p of players) if (alive(p)) heal(p, n); }, wave: (x, z, r, hue) => wave(x, z, r, hue),
  sound: (id, v) => { if (clock9 - voiced < 0.05) return; voiced = clock9; VOICE[id](v); },
  boom: (x, z, first) => { mist.part(x, z, 2.6, 1); crows.startle(x, z, 7); litter.shake(x, z, 0.6); for (let i = 0; i < 10; i++) { const u = i / 10 * 6.283; petals.stir(x + Math.sin(u), z + Math.cos(u), 5, Math.sin(u) * 9, Math.cos(u) * 9); } shake = Math.max(shake, first ? 0.2 : 0.12); if (first) { hitStop = Math.max(hitStop, 0.045); punch = Math.max(punch, 0.35); SFX.slam(); SFX.bell(); } else SFX.moon(); },
  met: (key, e, [k, name]) => { const [a, b] = key.split('+'); run.met = (run.met || 0) + 1; VOICE[a](1); VOICE[b](1); word(e, k); if (pairs.has(key)) return; pairs.add(key); store('sange-pairs', [...pairs]); say(k, `${name}. ${maskOf(a).name} and ${maskOf(b).name.replace('The', 'the')} met in one body`); } }, light3D);
// The shape of a blow, on the ground, filling as it comes. This is the whole
// warning system: if it can hurt you and you did not see one of these, that is a bug.
const marks = new Marks(scene);
function drawMarks() {
  marks.begin(); seams.begin(); for (const e of enemies) if (e === FLASH.to) seams.put(_w[6].set(e.pos.x, ground(e.pos.x, e.pos.z) + (e.K.mid || 1.15) * e.S, e.pos.z), clamp(FLASH.t / FLASH.T, 0, 1), 1.0 * e.S, clock9); else if (e.openT > 0 && !e.dead && !(e.fade > 0.5)) seams.put(_w[6].set(e.pos.x, ground(e.pos.x, e.pos.z) + (e.openN > 1.6 && !e.K.club ? 0.92 : e.K.mid || 1.15) * e.S, e.pos.z), clamp(e.openT / e.openN, 0, 1), 0.5 * e.S * (e.K.poise ? 1.2 : 0.9), time); seams.end();
  if (!sworn('dark')) for (const e of enemies) {
    if (e.dead) continue;
    const a = e.atk;
    if (e.drawT > 0.25) { marks.put(e.pos.x, e.pos.z, e.yaw, 13, undefined, clamp(e.drawT / 1.15, 0, 1), 0, 0.3); continue; }
    if (!a || a.phase === 'r' || a.type === 'hurl') continue;
    const u = a.phase === 'a' ? 1 : clamp(a.t / a.dw, 0, 1), now = a.phase === 'a' ? 1 - a.t / a.da : 0, reach = a.spec.reach + (e.S - 1) * 0.6 + Math.max(0, e.blade - 1) * 0.6 + a.lunge;
    if (a.type === 'smash') { const [ox, r] = smashSpot(e); marks.put(e.pos.x + Math.sin(e.yaw) * ox, e.pos.z + Math.cos(e.yaw) * ox, e.yaw, r, Math.PI, u, now); }
    else if (a.type === 'pike' || a.type === 'thrust' || a.spec.lane) marks.put(e.pos.x, e.pos.z, e.yaw, a.long || reach, undefined, u, now);
    else marks.put(e.pos.x, e.pos.z, e.yaw, reach, a.arc, u, now);
  }
  for (const o of omens) if (o.t >= 0) { const u = clamp(o.t / o.T, 0, 1); o.yaw === undefined ? marks.put(o.x, o.z, 0, o.r, Math.PI, u) : marks.put(o.x, o.z, o.yaw, o.r, undefined, u, 0, 1.5); }
  for (const r of rocks) marks.put(r.to.x, r.to.z, 0, ROCK_R, Math.PI, clamp(r.t / r.T, 0, 1));
  if (dragon && !dragon.dead && dragon.state === 'swoop' && dragon.aim && dragon.leg === 0) { // the dive comes down this road
    const h = dragon.head.position, dx = dragon.exit.x - h.x, dz = dragon.exit.z - h.z, l = Math.hypot(dx, dz) || 1; marks.put(h.x, h.z, Math.atan2(dx, dz), l, undefined, clamp(1 - h.distanceTo(dragon.aim) / 14, 0, 1), 0, 2.7);
  }
  if (dragon && !dragon.dead && dragon.spot && dragon.phase !== 'fly') marks.put(dragon.spot.x, dragon.spot.z, 0, 2.25, Math.PI, dragon.phase === 'warn' ? clamp(dragon.pT / 1.15, 0, 1) : 1, dragon.phase === 'warn' ? 0 : Math.max(0, 1 - dragon.pT / 1.4));
  marks.end();
}
// somebody outside the picture: a petal at the edge they will come from, and a red one,
// longer, once they have begun to swing. A narrow phone sees less than half of the clearing
const edges = Array.from({ length: 6 }, () => { const i = document.createElement('i'); $('edges').append(i); return i; }), side = new V3();
function drawEdges() {
  let n = 0;
  if (mode === 'play') for (const e of run.ward ? [run.ward, ...enemies] : enemies) {
    if (n >= edges.length) break; if (e.dead || e.state === 'lurk' || e.state === 'rise') continue;
    const hot = e.atk && e.atk.phase !== 'r' || e.drawT > 0.25; side.set(e.pos.x, ground(e.pos.x, e.pos.z) + 1.1, e.pos.z).applyMatrix4(cam.matrixWorldInverse); const back = side.z > -0.3, right = side.x > 0; let y = 0.8;
    if (!back) { side.applyMatrix4(cam.projectionMatrix); if (Math.abs(side.x) < 1.02 && side.y > -1.02) continue; y = clamp(0.5 - side.y / 2, 0.22, 0.8); }
    const d = players.reduce((m, p) => alive(p) ? Math.min(m, p.pos.distanceTo(e.pos)) : m, 99); if (d > (e === run.ward ? 40 : hot ? 14 : 7)) continue;
    const i = edges[n++]; i.className = `on${right ? ' r' : ''}${e === run.ward ? ' lit' : hot ? ' hot' : ''}`; i.style.top = (y * 100).toFixed(1) + '%';
  }
  for (; n < edges.length; n++) if (edges[n].className) edges[n].className = '';
}
function updateMarks(dt) {
  spirits.update(dt); splash.update(dt); needles.update(dt); shades.update(dt); flares.update(dt); for (const s of slashes.all) if (s.m.visible) { s.t += dt / 0.15; s.m.visible = s.t < 1; if (s.way) { const e = cam.matrixWorld.elements, x = s.way.x * e[0] + s.way.y * e[1] + s.way.z * e[2], y = s.way.x * e[4] + s.way.y * e[5] + s.way.z * e[6]; s.roll = Math.atan2(y, x); } s.m.quaternion.copy(cam.quaternion); s.m.rotateZ(s.roll); s.m.scale.set(s.S * (0.45 + s.t * 0.6), (1 - s.t) * 0.8, 1); }
  for (const g of glints.all) if (g.m.visible) { g.t += dt / 0.26; g.m.visible = g.t < 1 && !g.f.dead && !!g.f.pup.tipW; if (g.m.visible) { g.m.position.copy(g.f.pup.tipW); g.m.quaternion.copy(cam.quaternion); g.m.rotateZ(0.4 + g.t); g.m.scale.setScalar(0.21 * Math.sin(Math.PI * Math.min(1, g.t * 1.1 + 0.1))); } }
  waves.update(dt);
  for (const w of words.all) if (w.m.visible) { w.t += dt / 0.8; w.m.visible = w.t < 1; const k = Math.min(1, w.t * 9), S = w.f.S; w.m.scale.setScalar((w.f.isPlayer ? 0.62 : 0.56) * (1.35 - 0.35 * k) * clamp(cam.position.distanceTo(w.f.pos) / 7.2, 0.45, 1)); _w[0].set(1, 0, 0).applyQuaternion(cam.quaternion); w.m.position.set(w.f.pos.x + _w[0].x * 0.62 * S, ground(w.f.pos.x, w.f.pos.z) + 1.92 * S + w.t * 0.12, w.f.pos.z + _w[0].z * 0.62 * S); w.m.material.opacity = Math.min(1, (1 - w.t) * 3); }
  for (const b of bolts.all) if (b.m.visible) { b.t += dt / 0.2; b.m.visible = b.t < 1; b.m.material.opacity = 1 - b.t; }
}

// ---------- state ----------
let runId = 0, paused = false, mode = 'title', gameMode = 'horde', players = [], enemies = [], corpses = [], kills = 0, spawnT = 0, overT = 0, won = false;
let player = null; // the first player: the opening card and the results follow them
const jog = { x: 0, z: 0, vx: 0, vz: 0 };                 // the camera, pushed
function jolt(x, z, k) { const l = Math.hypot(x, z); if (l < 1e-3 || reduceMotion.matches) return; jog.vx += x / l * k * 22; jog.vz += z / l * k * 22; }
let hitStop = 0, slowT = 0, shake = 0, flash = 0, drama = 0, time = 0, punch = 0;
const PNAMES = ['一', '二', '三', '四'], PCOLS = ['#fff3ea', '#ff8f7d', '#6fe0cc', '#bba2ff'];
const pName = p => players.length > 1 ? PNAMES[p.slot] : 'You';
const timers = [], after = (t, fn) => timers.push({ t, fn, id: runId });
function runTimers(dt) { for (let i = timers.length - 1; i >= 0; i--) { const q = timers[i]; if (q.id !== runId) { timers.splice(i, 1); continue; } if ((q.t -= dt) <= 0) { timers.splice(i, 1); q.fn(); } } }
function removeEnemy(e) { const i = enemies.indexOf(e); if (i >= 0) enemies.splice(i, 1); }
function foeOf(f) {
  if (!f) return null;
  const pool = f.isPlayer ? enemies : run.ward && f.wants ? [...players, run.ward] : players; let best = null, bd = 1e9;
  for (const o of pool) { if (o.dead || o.down || o === f) continue; const d = ((o.pos.x - f.pos.x) ** 2 + (o.pos.z - f.pos.z) ** 2) * (o === run.ward ? 0.4 : 1); if (d < bd) { bd = d; best = o; } }
  // keep the current one unless somebody is clearly closer
  if (f.lock && f.lock !== best && !f.lock.dead && !f.lock.down && pool.includes(f.lock)) { const dl = (f.lock.pos.x - f.pos.x) ** 2 + (f.lock.pos.z - f.pos.z) ** 2; if (dl < bd * 1.7) best = f.lock; }
  f.lock = best; return best;
}
function centroid() { const l0 = players.filter(alive), l = l0.length ? l0 : players.filter(p => !p.dead), g = l.length ? l : players, c = new V3(); for (const p of g) c.add(p.pos); return g.length ? c.divideScalar(g.length) : c; }
function busy(p, t, done, keys) { p.state = 'busy'; p.bowT = t; p.onDone = done; p.busyKeys = keys || null; p.busyT = 0; }

const TITLES = ['Ronin', 'Wanderer', 'Masterless Blade', 'Mountain Monk', 'Executioner', 'Pilgrim', 'Swordsman', 'Exile', 'Bell Keeper'];
const PLACES = ['of the Ash Road', 'of Hollow Pine', 'of the Grey Shrine', 'of Late Snow', 'of the Fallen Gate', 'of Nine Graves', 'of the Quiet River', 'of the Cold Bell'];
const pick = a => a[Math.random() * a.length | 0];
const kn = n => { const d = '〇一二三四五六七八九'; return n < 10 ? d[n] : n < 20 ? '十' + (n % 10 ? d[n % 10] : '') : n < 100 ? d[n / 10 | 0] + '十' + (n % 10 ? d[n % 10] : '') : String(n); };
const ordinal = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }
// what the last night left behind: where you fell and what you carried, what you carried the last time you saw dawn, and who waits for you
let PAST = Object.assign({ fell: null, dawn: null, waits: '' }, store('sange-past'));
let BEST = Object.assign({ kills: 0 }, store('sange-best')), NIGHT = Object.assign({ wins: 0, far: 0, best: 0, seed: '' }, store('sange-night'));

// ---------- between two nights ----------
// You fell, or you saw dawn, and here you are under the tree again. There is nobody to fight. There is somebody sweeping, there are
// the swords that have been found, and after a while there are things you can swear. The night begins when you walk through the gate
const folk = [], WANTS = new Set(['zombie', 'bandit', 'ronin', 'spear', 'glaive', 'gaki', 'headless', 'oni']), LAMP = 5;
function folkGone() { for (const f of folk) { if (f.lamp) f.lamp.free(); f.remove(); } folk.length = 0; run.ward = null; run.lampOut = false; for (const k of ['well', 'sap']) if (run[k]) { run[k].free(); run[k] = null; } }
const nights = () => NIGHT.nights ?? (NIGHT.wins || 0) + (NIGHT.lost || 0), found = () => SWORDS.slice(0, 1 + Math.min(3, nights())), FOUND = { long: 'Found this under the leaves. It is longer than its owner was.', short: 'Another one. Short. It belonged to somebody who liked to talk while he did it.', blunt: 'And this. It has never been sharpened. He said that was the point.' };
// what is in force tonight of all that outlives a night. Nothing of it on a seed that somebody typed
const mine = () => gameMode === 'horde' && !run.typed, root = side => mine() ? gives(NIGHT.roots, side) : 0, worn1 = id => mine() && run.charm === id, grim = id => mine() && dark(run.dark || 0, id);
// what the dead leave in an open hand. It is kept however the night ends; the strong and the named leave more
const RICH = { lord: 6, master: 8, marked: 3, past: 3, troll: 2, oni: 2 }, carry = n => { if (n && gameMode === 'horde') run.souls = (run.souls || 0) + worth(n, mine() ? run.dark || 0 : 0, worn1('cord') ? 1.5 : 1); };
// a sword learns something from what is done with it
function deed(p, what, n = 1) {
  if (!mine() || run.camp || !p.sword) return; const f = formOf(p.sword); if (!f || f.deed !== what || knows(NIGHT.deeds, f)) return; (NIGHT.deeds ||= {})[f.id] = (NIGHT.deeds[f.id] || 0) + n;
  if (knows(NIGHT.deeds, f)) { store('sange-night', NIGHT); after(1.2, () => { say(f.k, 'Your sword has learned something. Turn it over, under the tree'); SFX.bell(); }); }
}
function wield(p, id) { let s = swordOf(id); if (!found().some(q => q.id === (s.of || s.id))) s = SWORDS[0]; if (s.of && !knows(NIGHT.deeds, s)) s = swordOf(s.of); p.sword = s; p.pup.arm(s); return s; }
const MISSED = ['I felt that. It was not much.', 'Mind the petals.', 'Everyone does that once.'];
// one mask only: whoever it is, he is at the end of every road
const oneFace = r => sworn('one') && run.one && maskOf(r.mask) ? { ...r, mask: run.one } : r;
function enterCamp(first) {
  const n = nights(); Object.assign(run, { road: null, phase: 'camp', camp: true, t: 0, hush: 0, shown: null, first, said: [] });
  setPhase(0, true, 0.35); document.body.dataset.act = 0; setWeather({ fall: 1.6 }, true); setView(0); crows.settle(3); souls.hue(1); souls.clear(); fires.settle(false); offers.clear(); reap.grow(); folkGone();
  players.forEach((p, i) => { const u = i - (players.length - 1) / 2; p.pos.set(u * 1.3 - 0.4, 0, 0.6); p.yaw = VIEW.yaw; p.sheath = p.sheathed = true; });
  const k = new Fighter({ kind: 'keeper', x: 2.7, z: -4.6, yaw: -0.75, name: 'The one who sweeps' }); k.home = [2.7, -4.6]; broomOn(k.pup); folk.push(k); run.keeper = k;
  // how it went; what has turned up since; and then a little more of the rest of it
  const told = NIGHT.told || 0, sw = SWORDS[Math.min(3, n)], big = grown(NIGHT.roots), tree = TREE.filter(([g]) => big >= g && g > (NIGHT.seen || 0)).pop(), keeps = f => ({ done: f });
  run.said = [{ f: k, k: '掃', name: k.name, far: 2.9, at: -1, t: 0, n: 0, lines: [{ q: remarkFor(NIGHT.by, NIGHT.saw, NIGHT.wins) }, ...n <= 3 && NIGHT.shown !== sw.id ? [{ q: FOUND[sw.id], ...keeps(() => { NIGHT.shown = sw.id; }) }] : [], ...n > 1 && !NIGHT.plant ? [{ q: PLANT, ...keeps(() => { NIGHT.plant = 1; }) }] : [], ...tree ? [{ q: tree[1], ...keeps(() => { NIGHT.seen = tree[0]; }) }] : [], ...told < STORY.length ? [{ q: STORY[told], ...keeps(() => { NIGHT.told = told + 1; }) }] : []] }];
  // whoever you have seen across knows the way here
  if (NIGHT.across) { const w = new Fighter({ kind: 'bearer', x: HERS[0], z: HERS[1], yaw: 0.9, name: 'The one with the lamp' }), lit = NIGHT.lit || 0; Object.assign(w, { lit: 1, mail: 0 }); w.lamp = new Lamp(w.pup); folk.push(w); run.said.push({ f: w, k: '灯', name: w.name, far: 2.9, at: -1, t: 0, n: 0, lines: [...NIGHT.lamp ? [{ q: NIGHT.lamp === 'out' ? WENT_OUT : ACROSS, ...keeps(() => { NIGHT.lamp = ''; }) }] : [], ...lit < LAMPLIT.length ? [{ q: LAMPLIT[lit], ...keeps(() => { NIGHT.lit = lit + 1; }) }] : NIGHT.lamp ? [] : [{ q: LAMPLIT[n % LAMPLIT.length] }]] }); }
  openCamp(); snapCamera();
}
// where everything has its place. The young tree is on the left and the stones are round the near side of it, the swords on the right, and the oaths hang on the old one
const SPOT = [[3.5, -0.9], [5.0, -1.5], [6.5, -2.1], [8.0, -2.7]], BOUGH = [[4.7, -7.1], [6.2, -6.2], [7.5, -4.9]], YOUNG = [-3.9, -4.4], POST = [-6.7, -0.7], HERS = [-7.7, 0.5], ROPE = [3.15, -8.7], ROUND = [2, 3, 1, 4, 0, 5];
const faceUp = s => { const f = formOf(s); return f && NIGHT.face?.[s.id] && knows(NIGHT.deeds, f) ? f : s; }, called = run => maskOf(waitsFor(run.charm)) && mine() ? { ...run.first, mask: waitsFor(run.charm) } : run.first;
const keepIt = () => store('sange-night', NIGHT), bank = () => { const n = Math.round(run.souls || 0); run.souls = 0; NIGHT.souls = (NIGHT.souls || 0) + n; keepIt(); return n; };          // however a night ends, and also when it does not
const unlit = d => d === DARK.length ? 'Every lantern' : `${['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'][d]} lantern${d === 1 ? '' : 's'}`;
function openCamp() {
  const n = nights(), all = found(), oaths = n > 1 ? oathsFor(n) : [], has = p => p.sword.of || p.sword.id, cards = [], list = [], alone = s => players.length === 1 && has(player) === s.id;
  // `stand` makes the thing itself, new, as it is now; `again` puts that in the place of the old one
  const add = (c, stand) => { c.i = cards.length; c.stand = () => stand(c.i); c.again = () => offers.swap(c.stand()); cards.push(c); list.push(c.stand()); return c; }, full = () => { for (const q of players) if (alive(q)) q.hp = petalsMax(); renderHeld(); drawCamp(); };
  const gate = add({ k: '夜', gate: true, name: 'Into the night', get desc() { const M = maskOf(called(run).mask); return `${M ? M.name : 'Somebody'} is waiting`; }, get hue() { return maskOf(called(run).mask)?.hex; }, mask: '', go: () => {
    closePanel(); run.next = run.first = oneFace(called(run)); run.way = Math.PI; run.phase = 'travel'; run.t = 0; run.after = 'fight'; SFX.toll(); for (const b of rngFrom(`${run.seed}/smith`).shuffle(BLESSINGS.filter(b => !b.rare && !b.coop)).slice(0, root('smith'))) bestow(b); keepIt(); } }, i => offers.gate({ x: 0, z: -9.4, yaw: Math.PI, k: '夜', mask: called(run).mask, i }));
  if (all.length > 1) all.forEach((s, j) => { const f = formOf(s), c = add({ sword: s, get now() { return faceUp(s); }, get k() { return this.now.k; }, get name() { return this.now.name; }, get desc() { return this.now.desc; }, get foot() { return this.now.price || ''; }, get mine() { return alone(s) && 'In your hand'; },
      get note() { return knows(NIGHT.deeds, f) ? '' : `It could learn something. ${f.ask(NIGHT.deeds?.[f.id] || 0)}`; }, get acts() { return [['cut', this.mine ? '' : 'Take it'], ['sweep', knows(NIGHT.deeds, f) ? 'Turn it over' : '']]; },
      go: p => { if (has(p) === s.id) return SFX.knock(0.6); const was = cards.find(c => c.sword && c.sword.id === has(p)); wield(p, faceUp(s).id); SFX.out(); SFX.home(); petals.burst(p.pos.x, 1.2, p.pos.z, 18); hitStop = Math.max(hitStop, 0.05); word(p, p.sword.k); (NIGHT.swords ||= [])[players.indexOf(p)] = p.sword.id; keepIt(); for (const q of [was, c]) if (q) q.again(); renderHeld(); drawCamp(); },
      turn: p => { if (!knows(NIGHT.deeds, f)) return SFX.knock(0.6); (NIGHT.face ||= {})[s.id] = NIGHT.face[s.id] ? 0 : 1; for (const q of players) if (has(q) === s.id) { wield(q, faceUp(s).id); (NIGHT.swords ||= [])[players.indexOf(q)] = q.sword.id; } SFX.out(); word(p, faceUp(s).k); keepIt(); renderHeld(); drawCamp(); } }, i => planted(s, { x: SPOT[j][0], z: SPOT[j][1], i, yaw: 0, taken: alone(s) })); });
  // the young tree, and as many of its stones as you have had nights
  run.sap = new Sapling(...YOUNG, grown(NIGHT.roots) / FULL);
  ROUND.slice(0, Math.min(6, 2 * n)).forEach(j => { const r = ROOTS[j], a = (j / 5 - 0.5) * 3.7, x = YOUNG[0] + Math.sin(a) * 1.75, z = YOUNG[1] + Math.cos(a) * 1.65, S = () => stoneOf(NIGHT.roots, r.id), side = (o = 0) => r.sides[S().side ^ o], says = lv => side().says(side().is[lv - 1]);
    const c = add({ k: r.k, root: r, get name() { return side().name; }, get desc() { return says(S().lv || 1); }, get note() { const s = S(); return s.lv && s.lv < DEPTH ? `Then: ${says(s.lv + 1)}` : ''; }, get level() { return S().lv; }, get acts() { const q = costOf(NIGHT.roots, r.id); return [['cut', q ? `Give it ${q}` : '', q > (NIGHT.souls || 0)], ['sweep', `Turn it over: ${side(1).name}`]]; },
      go: p => { const f = feed(NIGHT.roots, r.id, NIGHT.souls || 0); if (!f) return SFX.knock(0.6); NIGHT.roots = f.kept; NIGHT.souls = f.souls; keepIt(); c.again(); run.sap.grow(grown(f.kept) / FULL); SFX.raise(); SFX.bell(); word(p, r.k); wave(x, z, 1.6, 0xffcf8a); petals.burst(run.sap.x, 0.5 + run.sap.top * 0.6, run.sap.z, 50); sparks.emit(new V3(x, 0.4, z), 26, 1.6, null, 1); full(); },
      turn: p => { NIGHT.roots = over(NIGHT.roots, r.id); keepIt(); SFX.knock(1); dust.emit(new V3(x, 0.1, z), 8, 0.6, null, 0.1); word(p, r.k); c.again(); full(); } }, i => stone(r.k, { x, z, i, yaw: a * 0.45, lv: S().lv, most: DEPTH })); });
  oaths.forEach((o, j) => { const c = add({ k: o.k, oath: o, name: o.name, desc: o.desc, get foot() { return o.price; }, rare: true, get mine() { return run.oath === o.id && 'Sworn, for tonight'; }, get note() { return (NIGHT.kept || []).includes(o.id) ? 'It has seen dawn' : ''; }, get acts() { return [['cut', this.mine ? 'Take it back' : 'Swear it']]; },
      go: p => { const on = run.oath !== o.id; run.oath = on ? o.id : ''; run.one = on && o.id === 'one' ? maskOf(called(run).mask) ? called(run).mask : MASKS[0].id : ''; if (on) SFX.bell(); else SFX.sigh(); word(p, on ? '誓' : '止'); for (const q of offers.all) if (cards[q.i].oath) q.sworn = cards[q.i].oath.id === run.oath; full(); } }, i => offers.hung({ x: BOUGH[j][0], z: BOUGH[j][1], yaw: Math.PI - 0.35, board: o.k, slips: [], i, late: 0.3 + j * 0.14 })); });
  // what people have given you: one of them for a night
  const mineAll = charmsOf(NIGHT).map(c => ({ ...c, hue: maskOf(c.mask)?.hex || { straw: '#c8a860', wick: '#ffb45a', cord: '#c22f2c' }[c.id] })); if (mineAll.length) { let at = Math.max(0, mineAll.findIndex(c => c.id === run.charm)); const w = () => mineAll[at], c = add({ charm: true, get k() { return w().k; }, get name() { return w().name; }, get desc() { return w().desc; }, get hue() { return w().hue; }, get mine() { return run.charm === w().id && 'You are wearing it'; }, get note() { return `From ${w().from.toLowerCase()}`; }, get acts() { return [['cut', this.mine ? 'Take it off' : 'Wear it tonight'], ['sweep', mineAll.length > 1 ? 'Another' : '']]; },
      go: p => { run.charm = NIGHT.charm = run.charm === w().id ? '' : w().id; keepIt(); if (run.charm) SFX.boon(); else SFX.sigh(); word(p, w().k); c.again(); gate.again(); full(); }, turn: () => { if (mineAll.length < 2) return; at = (at + 1) % mineAll.length; SFX.knock(1.2); c.again(); drawCamp(); } }, i => post(mineAll, at, run.charm === w().id, { x: POST[0], z: POST[1], i, yaw: 0.35 })); }
  // and once you have seen a dawn: how dark
  if (NIGHT.wins) { const c = add({ k: '暗', get name() { const d = run.dark; return d ? `${unlit(d)} out` : 'All the lanterns lit'; }, get desc() { return run.dark ? `${DARK[run.dark - 1].name}. ${DARK[run.dark - 1].desc}` : 'The night as it was. Put one out, and it gets worse, and they leave more'; }, get note() { return run.dark ? `${run.dark > 1 ? 'And all that came before it. ' : ''}They leave ${Math.round(run.dark * PER * 100)}% more` : ''; }, get acts() { const d = run.dark; return [['cut', d < DARK.length ? 'Put one out' : '', d >= mayGo(NIGHT)], ['sweep', d ? 'Light one' : '']]; },
      go: p => { if (run.dark >= mayGo(NIGHT)) { SFX.knock(0.6); return say('暗', 'See a dawn from under this one first'); } set(p, 1); }, turn: p => run.dark ? set(p, -1) : SFX.knock(0.6) }, i => lights(run.dark, DARK.length, { x: ROPE[0], z: ROPE[1], i, yaw: -0.12 })); const set = (p, d) => { run.dark = NIGHT.dark = run.dark + d; keepIt(); snuff(run.dark); if (d > 0) { SFX.sigh(); SFX.toll(); } else SFX.bell(); word(p, d > 0 ? '暗' : '灯'); c.again(); full(); }; }
  hideCard(); offers.place(list, VIEW.yaw); panel = { kind: 'camp', cards, i: -1, lock: 0.4, moves: false }; $('boons').dataset.kind = 'camp'; $('boonHead').innerHTML = ''; drawCamp(); $('boons').classList.remove('hide'); renderHeld(); legend();
}
// only what you are standing at says what it is. A cut takes it, a sweep turns it over, and that is all there is to know
function drawCamp() {
  if (!panel || panel.kind !== 'camp') return; const was = panel.i; panel.i = -1;
  $('boonList').innerHTML = panel.cards.map((c, i) => { const acts = (c.acts || []).filter(a => a[1]); return `<button data-i="${i}" class="${c.rare ? 'rare' : ''}${c.mine ? ' mine' : ''}"${c.hue ? ` style="--hue:${c.hue}"` : ''}><b>${c.k}</b><span>${c.name}${c.root ? `<s>${'●'.repeat(c.level)}${'○'.repeat(DEPTH - c.level)}</s>` : ''}</span><small>${c.desc}${c.note ? `<i>${c.note}</i>` : ''}</small>${c.foot || c.mine ? `<em>${c.foot || ''}${c.mine ? `${c.foot ? '. ' : ''}<u>${c.mine}</u>` : ''}</em>` : ''}${acts.length ? `<div class="acts">${acts.map(([m, t, no]) => `<span data-act="${m}" class="${no ? 'no' : ''}"><kbd data-key="${m}">${keyFor(m)}</kbd>${t}</span>`).join('')}</div>` : ''}</button>`; }).join('');
  pointCard(was);
}
function campUpdate(dt) {
  run.t += dt; run.sap.update(dt); for (const o of offers.all) o.lit = o.sworn || panel && o.i === panel.i;
  // whoever is nearest to one of you talks. One thing at a time: it goes on while you stand there, and is picked up where it was when you come back
  let who = null; for (const s of run.said) { s.d = 99; s.to = null; for (const p of players) if (alive(p)) { const d = p.pos.distanceTo(s.f.pos); if (d < s.d) { s.d = d; s.to = p; } } s.f.lock = s.d < s.far ? s.to : null; if (s.f.lock && (!who || s.d < who.d)) who = s; if (s.f.lamp) { if (s.f.lock) s.f.yaw = turn(s.f.yaw, clamp(Math.atan2(s.to.pos.x - s.f.pos.x, s.to.pos.z - s.f.pos.z), -0.6, 2.4), 1.4 * dt); s.f.pace(0, 0, dt); } }
  if (who) { run.hush = 0; who.t += dt; if (run.shown !== who || who.at < who.lines.length - 1 && who.t > who.n) { who.at = Math.min(who.at + 1, who.lines.length - 1); speak(who, who.lines[who.at]); } }
  else if (run.shown && (run.hush += dt) > 0.9) { run.shown = null; $('boonHead').innerHTML = ''; }
  if (who && who.d < 1.9 && who.to.atk && who.to.atk.phase === 'a' && !who.to.atk.offered && !who.missed) { who.missed = true; speak(who, { q: who.f.lamp ? 'Careful. It spills.' : pick(MISSED) }); SFX.knock(0.7); }
}
function speak(s, l) { if (!l) return; s.t = 0; s.n = 2.6 + l.q.length * 0.052; run.shown = s; $('boonHead').innerHTML = `<b>${s.k}</b><q>${l.q}</q><i>${s.name}</i>`; if (l.done) { l.done(); l.done = null; keepIt(); } nz(0.5, 'bandpass', s.f.lamp ? 900 : 420, s.f.lamp ? 620 : 300, 5, 0.05); }
// ---- the one with the lamp. She crosses the clearing, and nothing you do makes her hurry
function callBearer() {
  const fx = Math.sin(VIEW.yaw), fz = Math.cos(VIEW.yaw), side = rngFrom(`${run.seed}/lamp/${run.stage}`)() < 0.5 ? -1 : 1, at = q => [fx * 1.2 - fz * q * side, fz * 1.2 + fx * q * side], [x, z] = at(-9.4), [tx, tz] = at(10.6), w = new Fighter({ kind: 'bearer', x, z, yaw: Math.atan2(tx - x, tz - z), name: 'the one with the lamp' });
  Object.assign(w, { to: [tx, tz], light: LAMP, lit: 1, mail: 0, bound: true }); w.lamp = new Lamp(w.pup); folk.push(w); run.ward = w; run.lampOut = false;
}
function dim(w, att) {
  w.light--; w.mercy = 1.4; w.lit = 0.25 + 0.75 * w.light / LAMP; w.flinch = 1; w.stagger = 0.5; w.kv.set(w.pos.x - att.pos.x, 0, w.pos.z - att.pos.z).normalize().multiplyScalar(2); SFX.bone(); SFX.sigh(); word(w, '灯', '#ffb45a'); shake = Math.max(shake, 0.08); sparks.emit(w.lamp.g.position.clone(), 26, 1.8, null, 1);
  if (w.light > 0) return; run.lampOut = true; run.ward = null; w.lit = 0; w.leaving = 0.01; if (mine()) NIGHT.lamp = 'out'; say('消', 'Her lamp is out. She goes back the way she came'); SFX.toll();
}
function wardUpdate(dt) {
  const w = run.ward; if (!w) return; const dx = w.to[0] - w.pos.x, dz = w.to[1] - w.pos.z, d = Math.hypot(dx, dz), close = enemies.some(e => !e.dead && e.state === 'fight' && e.fade < 0.5 && e.pos.distanceTo(w.pos) < 1.7), quietly = !run.queue.length && !enemies.some(e => !e.dead);
  if (d < 0.9 || Math.hypot(w.pos.x, w.pos.z) > RING - 1.2 && dx * w.pos.x + dz * w.pos.z > 0) { run.ward = null; w.leaving = 0.01; scatter(); SFX.bell(); if (mine()) { NIGHT.across = (NIGHT.across || 0) + 1; store('sange-night', NIGHT); } if (mine()) NIGHT.lamp = 'across'; say('灯', 'She is across. She never once looked round'); for (const p of players) if (alive(p)) petals.burst(p.pos.x, 1.6, p.pos.z, 30); return; }
  if (run.t < 2 || w.stagger > 0) return w.pace(0, 0, dt); const v = close ? 0 : quietly ? 1.25 : 0.62; w.yaw = turn(w.yaw, Math.atan2(dx, dz), 2 * dt); w.pace(dx / d * v, dz / d * v, dt);
}
// whoever is done here goes into the fog
function leave(dt) { for (const f of [...folk]) if (f.leaving) { f.leaving += dt * 0.5; f.lit = Math.min(f.lit, 1 - f.leaving); f.pace(Math.sin(f.yaw) * 0.6, Math.cos(f.yaw) * 0.6, dt); f.fade = Math.min(1, f.leaving); f.pup.veil = f.fade; if (f.leaving > 1) { f.lamp.free(); f.remove(); folk.splice(folk.indexOf(f), 1); } } }

// ---------- who comes ----------
// Out of the fog ahead of you: near enough to be a shape, too far to be sure of
function spawnPos(near = 8.6, far = 12) {
  const c = centroid(); let best = null, bs = -1;
  for (let i = 0; i < 9; i++) {
    const a = run.from !== null && i < 7 ? run.from + rand(-0.5, 0.5) : VIEW.yaw + rand(-1.55, 1.55), r = rand(near, far); let x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r; const l = Math.hypot(x, z), m = RING + 0.4; if (l > m) { x *= m / l; z *= m / l; }
    let d = 1e9; for (const p of players) if (!p.dead) d = Math.min(d, Math.hypot(p.pos.x - x, p.pos.z - z)); for (const e of enemies) if (Math.hypot(e.pos.x - x, e.pos.z - z) < 1.3) d *= 0.6;
    const s = Math.min(d, near) + rand(0, 0.8); if (s > bs) { bs = s; best = [x, z]; }
  }
  return [...best, Math.atan2(c.x - best[0], c.z - best[1])];
}
const ARMED = new Set(['bandit', 'ronin', 'spear', 'glaive']);
function enlist(o, more = {}) {
  const lurk = o.kind !== 'zombie' && more.state !== 'enter', plates = gameMode === 'horde' && ARMED.has(o.kind) ? cladding(run.stage, grim('clad')) : 0; if (plates && (run.plates || Math.random)() < plates) o = { ...o, clad: 1 + Math.max(1, ACTS.indexOf(actOf(run.stage))) };
  const e = new Fighter({ ...o, yaw: o.yaw + (lurk ? rand(-0.7, 0.7) : 0) }); e.opts = o; e.cd = rand(0.3, 1.2);
  if (gameMode === 'horde') e.hp += toughness(e.kind, run.stage);
  e.wants = !!run.ward && WANTS.has(e.kind) && Math.random() < 0.42; meet(e.kind); Object.assign(e, lurk ? { state: 'lurk', riseT: rand(0.2, 0.9) } : {}, more); e.maxHp = e.hp; e.riseN = e.riseT; enemies.push(e); return e;
}
const quickness = () => gameMode === 'horde' ? 1 + run.stage * (run.stage > 3 ? 0.03 : 0.024) + (run.stage > 3 ? 0.08 : 0) + (run.stage > 7 ? 0.08 : 0) : 1 + Math.min(0.3, kills * 0.012);
const at = (x, z, ...r) => { const [sx, sz, yaw] = spawnPos(...r); return x === undefined ? { x: sx, z: sz, yaw } : { x, z, yaw }; };
const spawnBandit = (x, z) => enlist({ ...at(x, z), kind: 'bandit', name: 'a hanged man' }, { quick: quickness() });
const spawnRonin = (x, z) => enlist({ ...at(x, z), kind: 'ronin', name: pick(TITLES) }, { quick: quickness() });
const spawnArcher = (x, z) => enlist({ ...at(x, z, 9.5, 12.5), kind: 'archer', name: 'a bowman' }, { quick: quickness(), cd: rand(1.2, 2.6) });
const spawnSpear = (x, z) => enlist({ ...at(x, z), kind: 'spear', blade: 1.75, name: 'a spearman' }, { quick: quickness() });
const spawnChief = (x, z) => enlist({ ...at(x, z, 10, 12.5), kind: 'chief', S: 1.08, blade: 1.1, name: 'the one with the banner' }, { quick: quickness(), riseT: rand(0.3, 0.8) });
const spawnGlaive = (x, z) => enlist({ ...at(x, z), kind: 'glaive', name: 'a gatekeeper' }, { quick: quickness() });
const spawnGaki = (x, z) => enlist({ ...at(x, z, 7.5, 11), kind: 'gaki', S: rand(0.86, 1.02), name: 'a hungry ghost' }, { quick: quickness() * rand(0.9, 1.1), riseT: rand(0.2, 1.2) });
const spawnHeadless = (x, z) => enlist({ ...at(x, z), kind: 'headless', S: 1.16, name: 'a man without his head' }, { quick: 1 + (quickness() - 1) * 0.5 });
const spawnMonk = (x, z) => enlist({ ...at(x, z, 9, 12), kind: 'monk', S: 1.04, name: 'a begging monk' }, { quick: quickness(), cd: rand(0.8, 1.8) });
function spawnGhost(x, z) { const e = enlist({ ...at(x, z, 6, 9), kind: 'ghost', name: 'a drowned woman' }, { quick: quickness(), riseT: rand(0.4, 1.2) }); SFX.sigh(); return e; }
function spawnTroll(x, z) { const e = enlist({ ...at(x, z, 10, 12.5), kind: 'troll', S: 1.85, name: 'the old man of the mountain' }, { cd: 1.2, riseT: 0.3 }); e.hp = e.maxHp = Math.round(e.hp * (1 + CO.big * (players.length - 1))); SFX.roar(0.8); shake = Math.max(shake, 0.25); return e; }
const DROP = 8.5;      // from how high up a shadow comes
function spawnShinobi(x, z) {
  const down = x === undefined && Math.random() < 0.65, e = enlist({ ...at(x, z, ...down ? [4.5, 8] : [7, 10]), kind: 'shinobi', S: 0.94, name: 'a shadow' }, { quick: quickness(), riseT: rand(0.2, 0.6), ...down && { state: 'drop', riseT: rand(0.8, 1.4), dropT: 0, landT: 0.8, alt: DROP, fade: 1, bound: true } });
  if (!down) SFX.smoke(); return e;
}
const signOver = (e, k = '仇', col = '#ff6a52') => { e.sign = new THREE.Sprite(new THREE.SpriteMaterial({ map: glyph(k, col), transparent: true, depthTest: false, depthWrite: false, fog: false })); e.sign.scale.setScalar(0.5); e.sign.renderOrder = 6; scene.add(e.sign); return e; };
const spawnMarked = (name, hp, iron = false) => signOver(enlist({ ...at(), kind: 'marked', iron, S: 1.08, blade: 1.12, name }, { quick: quickness(), hp }));
// the last of them is whoever was the last to see dawn. If that was you, he has what you had
const spawnMaster = () => { const d = run.typed ? null : PAST.dawn, e = enlist({ ...at(undefined, undefined, 9, 10), kind: 'master', S: 1.14, blade: 1.4, name: d ? 'You, who saw dawn' : 'The Last Swordsman' }, { hp: Math.round(KIND.master.hp * (1 + CO.boss * (players.length - 1))), cd: 1.4, gifts: d || null, hue0: d && d[0] ? HUE[d[0].split(':')[0]] : null }); e.pup.arm(SWORDS[1]); return e; };
// you, from last night: he stands where you fell, and has what you had
const spawnPast = (gifts = [], sword = '') => { const e = enlist({ ...at(), kind: 'past', name: 'You, last night' }, { quick: quickness(), hp: Math.round((KIND.past.hp + run.stage) * (1 + CO.big * (players.length - 1))), gifts, hue0: gifts[0] ? HUE[gifts[0].split(':')[0]] : null }); e.pup.arm(swordOf(sword)); signOver(e, '己', '#ffe9dc'); run.past = e; SFX.sigh(); SFX.bell(); return e; };
function spawnOni(x, z, boss) {
  const co = 1 + (boss ? CO.boss : 0.3) * (players.length - 1);
  const e = enlist({ ...at(x, z, 9, boss ? 10 : 12), kind: boss ? 'lord' : 'oni', S: boss ? 2.15 : 1.5, name: boss ? 'The Gate Oni' : 'an oni' }, { hp: Math.round(KIND[boss ? 'lord' : 'oni'].hp * co), cd: boss ? 2 : 1 });
  SFX.roar(boss ? 1 : 0.5); shake = Math.max(shake, 0.2); return e;
}
// On some nights there are two at the gate, and they are brothers. The red one is quick and swings wide; the blue one is slow, and the
// ground runs from under his club. Whoever is left goes for the light of the other
function spawnPair() {
  const co = 1 + CO.boss * (players.length - 1), one = (blue, u) => { const a = VIEW.yaw + u, e = enlist({ x: Math.sin(a) * 6.5, z: Math.cos(a) * 6.5, yaw: a + Math.PI, kind: 'lord', S: blue ? 1.95 : 1.75, blue, name: blue ? 'The Blue One' : 'The Red One' }, { hp: Math.round(KIND.lord.hp * 0.56 * co), cd: blue ? 3.4 : 1.6, rich: 3 }); e.K = { ...e.K, poise: 15, ...blue ? { wind: e.K.wind * 1.12, atk: ['smash', 'smash', 'swipe'] } : { run: 2.2, rush: 3.5, wind: e.K.wind * 0.9, atk: ['swipe', 'swipe', 'smash'] } }; e.poise = 15; e.quakes = blue; return e; };
  run.marked = one(false, -0.42); run.twin = one(true, 0.42); SFX.roar(1); after(0.7, () => SFX.roar(0.7)); shake = Math.max(shake, 0.2);
}
function brothers() {
  if (!run.twin || !(run.marked.dead || run.twin.dead)) return; const e = run.marked.dead ? run.twin : run.marked, lord = e.kind === 'lord'; run.twin = null; run.marked = e; if (e.dead) return;
  e.quick *= lord ? 1.12 : 1.25; e.steady = time + 5; e.stagger = 0; if (lord) e.showT = 0; else if (e.poise > 0) e.shows0(); word(e, '怒'); SFX.roar(0.8); shake = Math.max(shake, 0.2); wave(e.pos.x, e.pos.z, 4, 0xff5a40); if (lord) { e.thirst = 7; e.quakes = true; say('双', 'He goes for his brother\'s light. Be there first'); } else say('双', `${e.name} saw that`);
}
function spawnZombie(x, z) {
  if (x === undefined) {
    const c = centroid(), a = VIEW.yaw + rand(-2.3, 2.3), r = rand(3.6, 8); x = c.x + Math.sin(a) * r; z = c.z + Math.cos(a) * r;
    const rr = Math.hypot(x, z); if (rr > RING - 0.6) { x *= (RING - 0.6) / rr; z *= (RING - 0.6) / rr; }
  }
  const c = centroid(), e = enlist({ x, z, yaw: Math.atan2(c.x - x, c.z - z) + rand(-1, 1), kind: 'zombie', name: 'the restless dead' }, { quick: quickness() * rand(0.85, 1.5), bound: true, state: 'rise', riseT: rand(0.95, 1.35), cd: rand(0.2, 0.9) });
  dust.emit(new V3(x, 0.1, z), 9, 0.7, null, 0.25); chips.emit(new V3(x, 0.05, z), 8, 1, null, 1.6); SFX.rise(); fires.call(x, z); return e;
}
const SPAWN = { zombie: spawnZombie, bandit: spawnBandit, ronin: spawnRonin, spear: spawnSpear, archer: spawnArcher, shinobi: spawnShinobi, oni: spawnOni, chief: spawnChief, glaive: spawnGlaive, gaki: spawnGaki, headless: spawnHeadless, monk: spawnMonk, ghost: spawnGhost, troll: spawnTroll };

// ---------- the run: twelve stages from dusk to dawn ----------
// phase: travel (between places) → fight → won (a breath) → bless → road → travel …
const run = { seed: '', stage: 0, road: null, phase: '', t: 0, queue: [], pulse: 0, quota: 0, time: 0, marked: null, adds: 0, fade: 0, next: null, took: [], left: {}, from: null, told: false, still: 0 };
function beginRun(seed) {
  Object.assign(run, { seed: seed || newSeed(), typed: !!seed, stage: 0, road: null, queue: [], time: 0, marked: null, fade: 0, next: null, took: [], past: null, ghost: null, waits: '', spoke: {}, warned: false, met: 0, left: {}, seen: false, debt: 0, oath: '', one: '', camp: false }); spirits.sap = 0;
  // a night nobody chose begins where the last one ended: the mask you wore most is the first to find you, and
  // you are still standing where you fell. A seed that was typed in is the same night for everybody
  const first = roadsFor(run.seed, 0)[0]; if (!seed) { if (maskOf(PAST.waits)) { run.waits = PAST.waits; first.mask = PAST.waits; } if (PAST.fell && PAST.fell.gifts.length) run.ghost = PAST.fell; }
  // somebody who has fallen here before wakes up under the tree
  if (!seed && nights()) enterCamp(first); else { enterStage(first); lentWord(); }
}
const lentWord = () => { if (run.lent) after(3.4, () => { if (run.stage || run.phase !== 'fight') return; for (const p of players) if (alive(p)) petals.burst(p.pos.x, 1.6, p.pos.z, 24); say('花', run.lent > 1 ? `${['Two', 'Three'][run.lent - 2]} petals more, for the nights you fell` : 'One petal more, for the night you fell'); }); };
const traitAt = s => traitOf(run.seed, s) || (grim('names') ? rngFrom(`${run.seed}/named/${s}`).pick(['iron', 'two']) : '');
function enterStage(road) {
  const s = run.stage, act = actOf(s), R = ROADS[road.type];
  Object.assign(run, { road, phase: 'fight', t: 0, pulse: 1.6, from: null, told: false, still: 0, marked: null, half: false, adds: 6, twin: null, ward: null, queue: road.type === 'boss' || QUIET.has(road.type) ? [] : muster(run.seed, s, road, players.length), bell: 0 });
  run.quota = run.queue.length; run.plates = rngFrom(`${run.seed}/plates/${run.stage}`); setPhase(act.phase, true, actAlong(run.stage)); document.body.dataset.act = act.phase; { const w = QUIET.has(road.type) || road.type === 'boss' ? null : skyOf(run.seed, s), told = w && w.id, id = runId; run.sky = w ? w.id : ''; run.gustT = 3; setWeather(road.type === 'boss' ? weatherOf(run.seed, s) : w || {}, true); if (told) after(4.2, () => { if (id === runId && run.stage === s && run.phase === 'fight') say(w.k, w.say); }); } setView(road.view); crows.settle(isBoss(run.stage) ? 12 : 5 + run.stage % 4); souls.hue(act.phase); souls.clear(); fires.settle(act.phase === 2);
  if (dragon) { dragon.remove(); dragon = null; } for (const c of corpses) c.remove(); corpses = []; splash.clear(); shades.clear(); waves.clear(); spirits.clear(); offers.clear(); reap.grow(); folkGone();
  for (const a of [...arrows, ...rocks]) scene.remove(a.m); arrows.length = rocks.length = omens.length = 0; quakes.clear(); wrath.clear(); for (const c of crescents) scene.remove(c.m); crescents.length = 0;
  players.forEach((p, i) => {
    const u = i - (players.length - 1) / 2; p.pos.set(-Math.sin(VIEW.yaw) * 3 + Math.cos(VIEW.yaw) * u * 1.5, 0, -Math.cos(VIEW.yaw) * 3 - Math.sin(VIEW.yaw) * u * 1.5);
    p.yaw = VIEW.yaw; p.kv.set(0, 0, 0); p.mail = lvl('mail') + (worn1('straw') ? 1 : 0); p.ki = Math.max(p.ki, root('drawn')); p.mercy = Math.max(p.mercy, 1.2); p.atk = null; p.evT = 0; p.stagger = 0; p.sheath = p.sheathed = true;
  });
  snapCamera();
  if (road.type === 'boss') {
    SFX.bell(); showCard(act.k, act.bossName, act.bossHint); run.pulse = 9;
    if (act.boss === 'oni') { run.pair = run.asPair ?? (mine() && nights() > 0 && rngFrom(`${run.seed}/pair`)() < 0.5); if (run.pair) { spawnPair(); showCard('双', 'The Red One and the Blue One', 'When one falls, the other drinks what he leaves'); } else run.marked = spawnOni(undefined, undefined, true); } else if (act.boss === 'dragon') spawnDragon(); else { run.marked = spawnMaster(); const g = grudges(run.left); if (grim('faces')) for (const m of rngFrom(`${run.seed}/faces`).shuffle(MASKS)) if (g.length < 3 && !g.includes(m.id)) g.push(m.id); if (g.length) { wrath.wear(run.marked, g); after(3.2, () => { if (run.phase === 'fight' && !bossGone()) showCard('面', run.marked.name, 'He is wearing what you left behind'); }); } }
    return;
  }
  if (QUIET.has(road.type)) { run.phase = 'won'; run.t = 1.4; SFX.bell(); showCard(R.k, R.name, road.type === 'well' ? 'Full to the brim. It has not rained that much' : 'The wood is quiet here'); if (road.type === 'well') { const f = [Math.sin(VIEW.yaw), Math.cos(VIEW.yaw)], open = (a, b) => COLS.reduce((m, c) => Math.min(m, Math.hypot(c.x - a, c.z - b) - c.r), 9), spots = [[2.6, 2.5], [-2.6, 2.5], [3.4, 1.2], [-3.4, 1.2], [2.2, 4.2]].map(([q, d]) => [f[0] * d - f[1] * q, f[1] * d + f[0] * q]), at = spots.find(([a, b]) => open(a, b) > 1.7) || spots[0]; run.well = buildWell(...at, VIEW.yaw + 0.3); } return; }
  const host = HOSTS.find(h => h.id === road.host);
  if (road.type === 'bell') run.bell = 38 + s * 1.6;
  if (road.type === 'hunt') { const rng = rngFrom(`${run.seed}/name/${s}`); run.name = `${rng.pick(TITLES)} ${rng.pick(PLACES)}`; run.trait = traitAt(s); }
  if (road.type === 'lamp') callBearer();
  SFX.bell(); const tr = road.type === 'hunt' && TRAITS[run.trait]; showCard(tr ? tr.k : R.k, road.type === 'hunt' ? run.name + (tr ? ', ' + tr.name : '') : R.name, tr ? tr.hint : `${R.goal} · ${host.name}`);
}
function runUpdate(dt) {
  // He walks off into the mist until there is nothing else, and out of it somewhere further in
  if (run.phase === 'travel') {
    const out = !!run.next, sm = (a, b) => { const u = clamp((run.t - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); }; run.t += dt / (out ? 1.15 : 1.45);
    pall.k = out ? sm(0, 0.85) : 1 - sm(1.05, 1.95); run.fade = out ? sm(0.55, 0.98) : 1 - sm(1, 1.45);
    const way = out && run.way !== null && run.way !== undefined ? run.way : VIEW.yaw, w = 1.9 * (out ? sm(-0.1, 0.25) : 1 - sm(1.62, 1.98)), fx = Math.sin(way), fz = Math.cos(way);
    for (const p of players) if (alive(p)) { p.yaw += angDiff(way, p.yaw) * (1 - Math.exp(-6 * dt)); p.running = false; p.vx = p.vz = 0; p.speedNow = w; p.move(fx * w * dt, fz * w * dt); }
    if (out && run.t >= 1) { const r = run.next; run.next = null; if (run.camp) { run.camp = false; lentWord(); } else run.stage++; enterStage(r); run.phase = 'travel'; run.t = 1; run.after = QUIET.has(r.type) ? 'won' : 'fight'; for (const p of players) { p.pos.x -= Math.sin(VIEW.yaw) * 1.7; p.pos.z -= Math.cos(VIEW.yaw) * 1.7; } snapCamera(); camDist += 1.5; }
    if (run.t >= 2) { for (const p of players) p.mercy = Math.max(p.mercy, 1); run.fade = pall.k = 0; run.phase = run.after; run.t = run.phase === 'won' ? 1.4 : 0; }
    return;
  }
  if (run.phase === 'camp') return campUpdate(dt);
  run.fade = pall.k = 0; weather(dt); if (run.phase !== 'fight' && run.phase !== 'won') return;
  if (run.phase === 'won') { run.t -= dt; if (run.t <= 0) reward(); return; }
  run.time += dt; run.t += dt;
  // it stays in the scabbard until somebody is close enough to need it. Strike first, and the draw is the blow
  if (run.t > 0.7) for (const p of players) if (p.sheath && p.speedNow < 0.5 && !p.sword.home && (run.t > 7 || enemies.some(e => !e.dead && e.state !== 'rise' && e.pos.distanceTo(p.pos) < 2.5))) p.sheath = false;
  // and one of them goes home whenever he stands still
  for (const p of players) if (p.sword.home) { p.calmT = alive(p) && !p.sheath && !p.atk && !p.guarding && !p.acts.length && p.stagger <= 0 && p.evT <= 0 && p.state === 'fight' && p.speedNow < 0.2 && p.riposteT <= 0 ? (p.calmT || 0) + dt : 0; if (p.calmT > p.sword.home) { p.calmT = 0; p.sheath = true; p.sheathed = false; p.notoT = 0; } }
  const type = run.road.type, cap = crowdCap(run.stage, players.length, light3D);
  if (type === 'boss') return bossUpdate(dt);
  if (type === 'hunt' && !run.marked && run.t > 5) { const hp = (KIND.marked.hp + run.stage) * (1 + CO.big * (players.length - 1)); run.marked = spawnMarked(run.name, Math.round(hp * (run.trait === 'two' ? 0.62 : run.trait === 'iron' ? 0.8 : 1)), run.trait === 'iron'); if (run.trait === 'two') { run.twin = spawnMarked('His brother', Math.round(hp * 0.62)); run.twin.cd = 2.4; } SFX.roar(0.25); }
  // two of them: whoever is left has seen it happen
  brothers();
  if (type === 'lamp') wardUpdate(dt);
  if (type === 'bell') {
    const was = Math.ceil(run.bell / 6); run.bell -= dt; if (Math.ceil(run.bell / 6) !== was) SFX.toll();
    if (run.bell <= 0) { run.bell = 0; run.queue.length = 0; scatter(); }
  }
  if (run.ghost && run.stage >= run.ghost.at && type !== 'hunt' && run.t > 6) { const g = run.ghost; run.ghost = null; spawnPast(g.gifts, g.sword); showCard('己', 'You, last night', 'He has what you had. Take it back'); }
  // They come in handfuls: a new one as the last thins out, so there is always a next thing
  // The wind comes first, from the side they will come from. And when there are only one
  // or two left and nobody can see them, it blows toward the nearest
  run.pulse -= dt; if (enemies.filter(e => !e.dead && e.state === 'fight').length < 5) run.pulse = Math.min(run.pulse, 0.6);
  if (!run.told && run.pulse <= 1.1 && run.queue.length && enemies.length < cap) { run.told = true; run.from = VIEW.yaw + rand(-1.3, 1.3); crows.startle(Math.sin(run.from) * 8, Math.cos(run.from) * 8, 9, 2.4); wind.gale(run.from + Math.PI, 1); SFX.wind(); }
  if (!run.queue.length && enemies.length && enemies.length < 3) {
    const c = centroid(), q = enemies.reduce((a, b) => a.pos.distanceTo(c) < b.pos.distanceTo(c) ? a : b); run.still += dt;
    if (run.still > 4 && q.pos.distanceTo(c) > 5.5) { run.still = -3; wind.gale(Math.atan2(q.pos.x - c.x, q.pos.z - c.z), 0.8); SFX.wind(0.7); }
  } else run.still = 0;
  if (run.pulse <= 0 && run.queue.length && enemies.length < cap) {
    const n = Math.min(run.queue.length, cap - enemies.length, 5 + Math.floor(run.stage / 3) + players.length - 1);
    for (let i = 0; i < n; i++) after(0.05 + i * 0.16, () => { if (run.phase === 'fight' && run.queue.length && enemies.length < cap) SPAWN[run.queue.shift()](); });
    run.pulse = rand(1.5, 2.3); run.told = false;
  }
  if (type === 'bell' && !run.queue.length && run.bell > 1) run.queue = muster(run.seed, run.stage, run.road, players.length);
  if (type === 'hunt') {
    // the named one falls and it is over: nobody else comes, and whoever is left goes with them
    if (run.marked && run.marked.dead) scatter();
    else if (!run.queue.length) run.queue = muster(run.seed, run.stage, run.road, players.length);
  }
  if (run.t > 1.5 && !run.queue.length && !enemies.some(e => !e.dead) && !timers.length && (type !== 'hunt' || run.marked) && !run.ward) clearStage();
}
const bossGone = () => { const b = actOf(run.stage).boss === 'dragon' ? dragon : run.marked; return !!(b && b.dead) && !(run.twin && !run.twin.dead); };
function bossUpdate(dt) {
  brothers();
  const act = actOf(run.stage), b = run.marked;
  if (bossGone()) { scatter(); if (!enemies.some(e => !e.dead)) clearStage(3.6); return; }
  // company: it keeps the kiai and the blessings fed, and punishes staring at one thing
  const low = act.boss === 'dragon' ? dragon.hp < dragon.maxHp * 0.6 : wrath.e ? wrath.i >= wrath.ids.length : !run.twin && (run.pair && act.boss === 'oni' || b.hp < b.maxHp * 0.55), early = grim('names') && run.t > 4;
  // half-way: it gets faster, and the wood gives a petal back
  if ((low || early) && !run.half) { run.half = true; for (const p of players) if (!p.down) heal(p, act.boss === 'dragon' ? 2 : 1); if (act.boss === 'dragon') { dragon.storm = true; setWeather({ rain: 1.4, fall: 1.5 }); SFX.roar(1); shake = 0.3; say('嵐', 'The storm is hers'); } else if (act.boss === 'oni') say('震', 'The ground shakes. Go through it'); }
  if (b && (low || early) && !b.woke) { b.woke = true; b.quick = 1.22; SFX.roar(1); shake = 0.3; wave(b.pos.x, b.pos.z, 6, 0xff5a40); }
  run.adds -= dt;
  if (run.adds <= 0) { run.adds = low ? 9 : 13; const kind = act.boss === 'master' && low ? 'bandit' : 'zombie', n = (low && act.boss !== 'master' ? 3 : 2) + players.length; if (enemies.length < 7 + players.length) for (let i = 0; i < n; i++) after(i * 0.2, () => { if (run.phase === 'fight' && !bossGone()) SPAWN[kind](); }); }
}
// whoever is left when it is over goes with it
function scatter() { run.queue.length = 0; for (const e of [...enemies]) if (!e.dead && !e.leaving) { e.leaving = true; after(rand(0.05, 0.6), () => { if (!e.dead) die(e, null, new V3(e.pos.x, 1.1, e.pos.z), new V3(0, 0, 1), { type: 'strings' }); }); } }
function clearStage(t = 3) {
  if (run.phase !== 'fight') return;
  run.phase = 'won'; run.t = t; cue('won'); reviveFallen();
  for (const p of players) heal(p, (run.road.type === 'bell' ? 2 : run.stage < 8 && !grim('spare') ? 1 : 0) + (sworn('many') ? 1 : 0));
  if (run.road.type === 'boss') for (const p of players) heal(p, 99);
  for (const p of players) if (alive(p) && !p.atk && p.state === 'fight' && p.stagger <= 0) { busy(p, 1.05, null, true); p.sheath = true; p.sheathed = false; p.notoT = 0; }
  for (const p of players) petals.burst(p.pos.x, 1.6, p.pos.z, 60);
}
function reward() {
  const s = run.stage, type = run.road.type;
  if (s === LENGTH - 1) { won = true; run.phase = 'over'; gameOver(); return; }
  const coop = players.length > 1, bless = b => ({ k: b.k, name: b.name + (lvl(b.id) ? ' ' + '+'.repeat(lvl(b.id)) : ''), desc: b.desc, rare: b.rare, go: () => { bestow(b); onward(); } });
  if (type === 'shrine') {
    const more = BLESSINGS.find(b => b.id === 'petal'), one = offerFor(run.seed, s, held, { coop }).find(b => b.id !== 'petal');
    const cards = [{ ...PETAL_REST, go: () => { for (const p of players) heal(p, 99); SFX.boon(); onward(); } }];
    if (lvl('petal') < more.max) cards.push(bless(more));
    if (one) cards.push(bless(one));
    openPanel('bless', 'The shrine gives one thing', cards); return;
  }
  if (type === 'well') {
    const cards = tradesFor(run.seed, s, held, petalsMax(), { coop }).map(t => {
      const pay = () => { if (t.debt) { run.debt = (run.debt || 0) + t.debt; for (const p of players) p.hp = Math.min(p.hp, petalsMax()); } SFX.plop(); };
      if (t.gift) { const g = t.gift; return { k: g.k, mask: g.mask, stamp: g.stamp, hue: maskOf(g.mask).hex, name: g.name + (g.to > 1 ? ' ' + '+'.repeat(g.to - 1) : ''), desc: g.desc, foot: t.price, rare: true, go: () => { pay(); take(g); onward(); } }; }
      if (t.bless) return { ...bless(t.bless), foot: t.price, go: () => { pay(); bestow(t.bless); onward(); } };
      return { k: '水', name: 'Only a drink', desc: 'Two petals back', go: () => { SFX.plop(); for (const p of players) heal(p, t.heal); onward(); } };
    });
    return openPanel('bless', '<b>井</b><q>It gives back something else than went in</q><i>The well</i>', cards);
  }
  // twice as deep: for a name, for a lamp that got across, and for some of what you have sworn
  const deep = s === 0 && waitsFor(run.charm) === run.road.mask && mine() || rngFrom(`${run.seed}/kind/${s}`)() < root('deep') || type === 'hunt' || type === 'boss' || type === 'lamp' && !run.lampOut || sworn('one') || sworn('cup') && run.took.filter(id => id.includes(':')).length < 3;
  // what was yours last night, if you took it back from him; or the one who hangs at the end of this road; or, after a boss, one gift each from three of them
  let gifts = null, from = run.road.mask;
  if (run.past && run.past.dead && run.past.gifts.length) { gifts = run.past.gifts.map(id => giftOf(...id.split(':'), held, 1)).slice(0, 3); from = 'past'; run.past = null; }
  else if (type === 'boss' && sworn('one')) { from = run.one; gifts = giftsFrom(run.seed, s, from, held, { rare: true }); }
  else if (type === 'boss') { const all = rngFrom(`${run.seed}/three/${s}`).shuffle(MASKS); gifts = all.map(m => giftsFrom(run.seed, s, m.id, held, { rare: true })[0]).filter(Boolean).slice(0, 3); from = 'all'; }
  else if (maskOf(from)) gifts = giftsFrom(run.seed, s, from, held, { rare: deep || run.waits === from && !run.took.length });
  if (gifts && gifts.length) return openPanel('bless', headOf(from, gifts), gifts.map(g => ({ k: g.k, mask: g.mask, move: g.move, stamp: g.stamp, face: faceOf(g.mask), hue: maskOf(g.mask).hex, name: g.name + (g.was ? ' ' + '+'.repeat(g.to - 1) : ''), desc: g.desc, foot: footOf(g), rare: g.to > g.was + 1, go: () => { take(g); onward(); } })));
  const cards = offerFor(run.seed, s, held, { coop }).map(bless);
  if (cards.length) openPanel('bless', '<b>鍛</b><q>Hold it out. Let me see the edge.</q><i>The smith</i>', cards); else chooseRoad();
}
// who is speaking, and what they say. Never the same line twice in one night
function headOf(from, gifts) {
  if (from === 'past') return '<b>己</b><q>That was mine. I will have it back.</q><i>What you carried last night</i>';
  if (from === 'all') return '<b>主</b><q>Three of us came to look at you.</q><i>One gift, twice as deep</i>';
  const M = maskOf(from), seen = run.spoke ||= {}, n = seen[from] = (seen[from] || 0) + 1, others = MASKS.filter(m => m.id !== from && MOVES.some(v => lvl(`${m.id}:${v.id}`)));
  const line = run.waits === from && n === 1 ? 'I waited for you.' : run.left[from] ? ['So you came after all.', 'You walked past me. I had stopped counting.'][Math.min(1, run.left[from] - 1)] : others.length === 1 && !run.warned ? (run.warned = true, `You carry ${others[0].name.toLowerCase()}. Two of us cannot share one body.`) : M.says[(n - 1 + run.seed.length + run.seed.charCodeAt(0)) % M.says.length];
  return `${faceOf(from)}<q>${line}</q><i style="color:${M.hex}">${M.name} · ${M.gift}</i>`;
}
// the small print of a gift: what it takes the place of, what is special about it here, or whom it would meet
function footOf(g) {
  if (g.over) return `Takes the place of ${maskOf(g.over).name.toLowerCase()}`; if (g.own) return g.own;
  const o = MASKS.filter(m => m.id !== g.mask && MOVES.some(v => v.id !== g.move && lvl(`${m.id}:${v.id}`))); if (!o.length) return '';
  return `Meets ${o.map(m => m.name.toLowerCase()).slice(0, 2).join(' and ')}`;
}
function bestow(b) {
  held[b.id] = lvl(b.id) + 1; run.took.push(b.id); SFX.boon(); renderHeld();
  if (b.id === 'petal') for (const p of players) heal(p, 1);
  for (const p of players) if (alive(p)) petals.burst(p.pos.x, 1.4, p.pos.z, 30);
}
// a gift goes on its move, and whoever was there before is let go
function take(g) {
  for (const m of MASKS) if (m.id !== g.mask) delete held[`${m.id}:${g.move}`]; if (panel0 && panel0.kind === 'bless') for (const c of panel0.cards) if (c.mask && c.mask !== g.mask) passBy(run.left, c.mask); if (mine()) (NIGHT.worn ||= {})[g.mask] = (NIGHT.worn[g.mask] || 0) + 1; delete run.left[g.mask]; held[g.id] = g.to; run.took.push(g.id); SFX.boon(); VOICE[g.mask](0.8); renderHeld();
  for (const p of players) if (alive(p)) { spirits.puff(g.mask, p.pos.x, 1.3, p.pos.z, 40, 1.8, 0.4); wave(p.pos.x, p.pos.z, 2.6, HUE[g.mask]); }
}
const onward = () => after(0.75, () => { if (run.phase === 'bless' && !panel) chooseRoad(); });          // a moment with it in your hand
function chooseRoad() {
  const roads = roadsFor(run.seed, run.stage + 1).map(oneFace), act = actOf(run.stage + 1);
  const go = (r, way = null) => { for (const o of roads) if (o !== r && maskOf(o.mask) && o.mask !== r.mask) { passBy(run.left, o.mask); if (!run.seen) { run.seen = true; const M = maskOf(o.mask); say(M.k, `${M.name} saw which way you went`); } VOICE[o.mask](0.35); } run.next = r; run.way = way; run.phase = 'travel'; run.t = 0; run.after = 'fight'; SFX.step(); };
  if (roads.length === 1) return go(roads[0]);
  run.phase = 'road';
  openPanel('road', `${act.k} ${act.name} · choose the road`, roads.map(r => {
    const R = ROADS[r.type], host = HOSTS.find(h => h.id === r.host);
    const M = maskOf(r.mask), who = M ? `${M.name} waits there${run.left[M.id] ? ' and remembers you' : ''}` : r.mask === 'smith' ? 'The smith waits there' : '';
    return { k: R.k, mask: M ? M.id : '', road: r, face: M ? faceOf(M.id) : '', small: true, hue: M && M.hex, name: R.name + (r.type === 'hunt' && TRAITS[traitAt(run.stage + 1)] ? ', ' + TRAITS[traitAt(run.stage + 1)].name : ''), desc: host ? `${R.goal}. Ahead: ${host.name}` : R.goal, foot: [who, R.pays && (who ? `gives ${R.pays}` : `pays ${R.pays}`)].filter(Boolean).join(', '), rare: r.type === 'hunt', go: way => go(r, way) };
  }));
}
// ---- what is on offer. It hangs in the wood (offers.js) and you go and take it: strike the mask, walk
// through the gate. The slips at the edge of the glass only say what each of them is, and can be pressed as well
let panel = null, panel0 = null; const offers = new Offers();
function openPanel(kind, title, cards) {
  hideCard();
  const one = kind === 'bless' && cards.length && cards[0].move && cards.every(c => c.mask === cards[0].mask);          // one mask, and the question is which move
  panel = { kind, cards, i: -1, lock: 0.7, moves: one }; if (kind === 'bless') run.phase = 'bless';
  for (const p of players) p.stood = { x: p.pos.x, z: p.pos.z }; const c = centroid(); offers.hang(kind === 'road' ? 'road' : one ? 'moves' : 'row', cards, c, VIEW.yaw, cam.aspect < 0.8, players.filter(alive).map(p => p.pos)); SFX.lower();
  $('boonHead').innerHTML = title + `<u>${kind === 'road' ? 'Walk through a gate' : one ? 'It goes on the move you strike the mask with' : 'Strike the one you want'}</u>`; $('boons').dataset.kind = kind;
  $('boonList').innerHTML = cards.map((c, i) => `<button data-i="${i}" class="${c.rare ? 'rare' : ''}${c.mask ? ' gift' : ''}"${c.hue ? ` style="--hue:${c.hue}"` : ''}><b>${one || c.stamp ? c.stamp : c.k}</b><span>${one && device !== 'touch' ? `<kbd data-key="${c.move === 'parry' ? 'guard' : c.move}">${keyFor(c.move === 'parry' ? 'guard' : c.move)}</kbd>` : ''}${!one && c.stamp ? `${maskOf(c.mask).name}: ${c.name.toLowerCase()}` : c.name}</span><small>${c.desc}</small>${c.foot ? `<em>${c.foot}</em>` : ''}</button>`).join('');
  $('boons').classList.remove('hide'); for (const b of document.querySelectorAll('#btns button')) { const c = one && cards.find(c => (c.move === 'parry' ? 'guard' : c.move) === b.dataset.a); b.classList.toggle('ask', !!c); if (c) b.style.setProperty('--ask', c.hue); }
  legend();
}
function pointCard(i) { if (!panel || i === panel.i) return; panel.i = i; [...$('boonList').children].forEach((b, j) => { b.classList.toggle('on', j === i); b.setAttribute('aria-pressed', j === i); });
  if (panel.kind === 'camp') { const A = panel.cards[i] && panel.cards[i].acts || []; for (const b of document.querySelectorAll('#btns button')) { const a = A.find(a => a[0] === b.dataset.a && a[1] && !a[2]); b.classList.toggle('ask', !!a); b.style.setProperty('--ask', a ? '#ffd08a' : ''); } } }
function takeCard(i = panel && panel.i, by = null) {
  if (!panel || panel.lock > 0 || !panel.cards[i]) return false;
  if (panel.kind === 'camp') { const c = panel.cards[i], p = by || player; if (alive(p)) c.go(p); return true; }
  const c = panel.cards[i]; panel0 = panel; const o = offers.all.find(o => o.i === i) || offers.all[0], p = by || players.find(alive); offers.take(o, panel.kind === 'road' ? null : p); closePanel(); c.go(!o || !p ? null : by ? o.yaw : Math.atan2(o.x - p.pos.x, o.z - p.pos.z)); panel0 = null; return true;
}
function closePanel() { panel = null; $('boons').classList.add('hide'); for (const b of document.querySelectorAll('#btns .ask')) b.classList.remove('ask'); legend(); }
// somebody struck what is hanging there, with this. Is that what it came for?
function ask(p, how, o) {
  if (panel && panel.kind === 'camp' && panel.lock <= 0 && o && !o.gate) { const at = new V3(o.x, (o.still ? 0.7 : 1.35) + ground(o.x, o.z), o.z); if (!o.still) { const dx = o.x - p.pos.x, dz = o.z - p.pos.z, l = Math.hypot(dx, dz) || 1; offers.strike(o, dx / l, dz / l, 0.8); SFX.knock(0.9); } sparks.emit(at, o.still ? 14 : 0, 1.4, null, 0.6); feel(p, 'cut'); const c = panel.cards[o.i]; return how === 'sweep' && c.turn ? c.turn(p) : takeCard(o.i, p); }
  if (!panel || panel.kind !== 'bless' || !offers.down) return; const i = panel.moves ? panel.cards.findIndex(c => c.move === how) : o.i, dx = o.x - p.pos.x, dz = o.z - p.pos.z, l = Math.hypot(dx, dz) || 1;
  offers.strike(o, dx / l, dz / l, how === 'kiai' ? 1.5 : 1); const at = new V3(o.x, 1.35 + ground(o.x, o.z), o.z);
  if (i < 0) { SFX.knock(0.8); if (panel.moves) { say('否', `${maskOf(panel.cards[0].mask).name} does not want ${MOVES.find(v => v.id === how).name.toLowerCase()} tonight`); $('boonList').animate?.([{ transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'none' }], { duration: 160 }); } return; }
  panel.lock = 0; if (takeCard(i, p)) { slash(at, 0.8); chips.emit(at, 14, 2.4, null, 1); hitStop = Math.max(hitStop, 0.05); shake = Math.max(shake, 0.08); SFX.crack(); feel(p, 'cut'); }
}
// going through one with a dodge, turning it on a raised blade, or walking in under a lantern
function offering(dt) {
  offers.update(dt, players.filter(alive)); if (!panel || panel.lock > 0) return; let on = -1;
  for (const p of players) { if (!alive(p)) continue;
    if (panel.kind === 'road') { const q = offers.near(p.pos.x, p.pos.z, 3.4); if (!q) continue; on = q.o.i; if (offers.through(q.o, p.pos.x, p.pos.z) && (!p.stood || Math.hypot(p.pos.x - p.stood.x, p.pos.z - p.stood.z) > 0.7)) {          // walked, and not merely standing there when it came up
      takeCard(on, p); return; } continue; }
    if (panel.kind === 'camp') { const q = offers.meant(p.pos.x, p.pos.z, p.yaw, 2.3), g = offers.all[0], d = Math.hypot(g.x - p.pos.x, g.z - p.pos.z); if (offers.through(g, p.pos.x, p.pos.z)) { panel.cards[0].go(p); return; } if (on < 0) on = q && !q.o.gate ? q.o.i : d < 4.2 ? 0 : -1; continue; }
    const q = offers.near(p.pos.x, p.pos.z, 3.0); if (!q) continue; if (!panel.moves && on < 0) on = q.o.i; if (!panel.moves || !offers.down) continue;
    if (p.evT > 0) { if (q.d < 1.15 && !p.triedE) { p.triedE = true; ask(p, 'dodge', q.o); if (!panel) return; } } else p.triedE = false;
    if ((p.guarding || p.parryT < 0.2) && q.d < 2.3 && !p.triedG) { p.triedG = true; ask(p, 'parry', q.o); if (!panel) { SFX.clash(); return; } } else if (!p.guarding && p.parryT > 0.2) p.triedG = false;
  }
  for (const o of offers.all) o.lit = panel.moves || o.i === on; pointCard(on);
}
$('boonList').addEventListener('click', e => { const b = e.target.closest('button'), a = e.target.closest('[data-act]'); if (b) { e.stopPropagation(); const c = panel && panel.cards[+b.dataset.i]; if (c && c.turn && a && a.dataset.act === 'sweep' && alive(player)) c.turn(player); else takeCard(+b.dataset.i); } });
function renderHeld() {
  const gifts = MOVES.map(v => { const g = spirits.on(v.id); if (!g) return ''; const M = maskOf(g.id); return `<span class="gift" style="--hue:${M.hex}" title="${M.name}: ${v.name.toLowerCase()}">${v.k}${g.lv > 1 ? `<i>${g.lv}</i>` : ''}</span>`; }).join('');
  // under the thumb too: a button is the colour of what is on its move. The parry is the guard's
  for (const b of document.querySelectorAll('#btns button')) { const c = spirits.on(b.dataset.a === 'guard' ? 'parry' : b.dataset.a); b.classList.toggle('gift', !!c); b.style.setProperty('--hue', c ? maskOf(c.id).hex : ''); }
  const O = OATHS.find(o => o.id === run.oath), W = player && player.sword.id !== 'first' ? player.sword : null;
  const C = mine() && charmOf(run.charm), D = mine() && run.dark; $('held').innerHTML = (D ? `<span class="unlit" title="${unlit(D)} out">暗<i>${D}</i></span>` : '') + (C ? `<span class="charm" title="${C.name}: ${C.desc}">${C.k}</span>` : '') + (O ? `<span class="oath" title="${O.name}: ${O.price}">${O.k}</span>` : '') + (W ? `<span class="steel" title="${W.name}">${W.k}</span>` : '') + gifts + BLESSINGS.filter(b => lvl(b.id)).map(b => `<span class="${b.rare ? 'rare' : ''}" title="${b.name}">${b.k}${lvl(b.id) > 1 ? `<i>${lvl(b.id)}</i>` : ''}</span>`).join(''); legend();
}
function clearHeld() { for (const k in held) delete held[k]; closePanel(); offers.clear(); renderHeld(); }

// ---------- duel: one swordsman at a time, for as long as you last ----------
function spawnDuel() {
  const n = kills + 1, master = n % 5 === 0, [x, z, yaw] = spawnPos(9, 10);
  const e = enlist({ x, z, yaw, kind: master ? 'master' : 'marked', S: master ? 1.12 : 1, blade: master ? 1.35 : 1, name: `${master ? 'Nodachi Master' : pick(TITLES)} ${pick(PLACES)}` }, { hp: master ? 20 + n : 5 + Math.floor(n * 0.7), quick: quickness(), state: 'enter' });
  run.marked = e; showCard(`第${kn(n)}人`, e.name, n === 1 ? 'One at a time. They bow first' : master ? 'Every fifth is a master' : '');
}
// ---------- what a fall means in each mode ----------
function fellIn(e) {
  if (gameMode !== 'duel') return;
  spawnT = 2.6; if (kills % 5 === 0) { for (const p of players) heal(p, 99); setPhase((kills / 5) % 4); reviveFallen(); } else for (const p of players) heal(p, 1);
}

// ---------- the players, and the title ----------
let titleF = null, roster = [], openT = 0, openN = 0;
// The title is the game standing still: one man on the path, the lanterns behind
// him, and what is coming up it. Same bodies, same place, no film
// they stand in the fog and look at him. Nobody comes: that is the whole of it
const CROWD = [['headless', -1.6, -7.4], ['bandit', 0.35, -8.8], ['shinobi', 2.3, -6.9], ['zombie', -3.3, -8.6], ['monk', 3.9, -9.2], ['troll', -0.9, -12.2], ['ghost', 1.7, -9.6], ['gaki', -0.2, -6.6]], SIZE = { troll: 1.85, headless: 1.16, shinobi: 0.94, monk: 1.04 };
const OPENING = [[3.4, f => busy(f, 2.1, null, true)], [9.6, f => f.attack('cut')], [10.5, f => f.attack('sweep')], [14.2, f => busy(f, 2.1, null, true)]];
function opening(dt) {
  if (!titleF) {
    const hero = new Fighter({ display: true, x: 0.55, z: -3.4, yaw: 0.5 }); hero.crowd = CROWD.map(([kind, x, z]) => new Fighter({ kind, x, z, yaw: Math.atan2(0.55 - x, -3.4 - z) + rand(-0.2, 0.2), S: SIZE[kind] || 1 }));
    titleF = hero; openT = openN = 0; hero.done = () => { for (const f of [hero, ...hero.crowd]) f.remove(); titleF = null; };
  }
  const f = titleF, still = reduceMotion.matches; dt = still ? 0 : dt; openT += dt;
  while (openN < OPENING.length && OPENING[openN][0] <= openT) OPENING[openN++][1](f);
  if (openT > 18) { openT = 0; openN = 0; f.chainT = 9; }
  f.tick(dt); if (f.state === 'busy' && f.busyT > 2.1) f.state = 'fight'; f.visual(dt); f.yaw = turn(f.yaw, 0.5, 2 * dt);
  f.crowd.forEach(e => { e.speedNow = 0; e.pup.veil = 0; e.lock = f; e.visual(dt); });
  const gy = ground(0.5, -3.4), drift = still ? 0 : Math.sin(openT / 18 * Math.PI * 2 - 1.2), wide = innerWidth > 730;
  camPos.set((wide ? -0.35 : 0.5) + 0.22 * drift, 1.02 + gy + 0.06 * drift, 0.25 + 0.14 * drift); camLook.set(wide ? -0.45 : 0.5, (wide ? 1.40 : 0.75) + gy, -3.4);
}
function makeTag(slot) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glyph(PNAMES[slot], PCOLS[slot]), transparent: true, depthWrite: false, depthTest: false, fog: false })); sp.scale.setScalar(0.5); sp.renderOrder = 6; scene.add(sp); return sp;
}
const ringGeo = new THREE.RingGeometry(0.5, 0.6, 36);
function makePlayer(slot, input, x, z) {
  const f = new Fighter({ isPlayer: true, slot, x, z, yaw: VIEW.yaw });
  f.input = input; f.acts = []; f.pad = { x: 0, z: 0, guard: false }; f.hp = petalsMax(); f.maxHp = f.hp; f.tag = makeTag(slot);
  f.ring = new THREE.Mesh(ringGeo.clone(), new THREE.MeshBasicMaterial({ color: PCOLS[slot], transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 })); lying(f.ring.material, 0.035);
  f.ring.rotation.set(-Math.PI / 2, 0, 0); scene.add(f.ring); f.twig = new Twig(scene, PCOLS[slot], slot); return f;
}
function joinPlayer(input) {
  if (watchRun && (watchRun.splits.length === WATCHES.length || !players.some(alive))) return;
  if (players.length >= 4 || roster.some(r => r.kind === input.kind && r.index === input.index)) return;
  const slot = [0, 1, 2, 3].find(i => !players.some(p => p.slot === i)), c = centroid();
  roster.push(input);
  const p = makePlayer(slot, input, c.x + rand(-1.2, 1.2), c.z + rand(0.5, 1.5)); p.mercy = 1.5; p.mail = watchRun ? 1 : lvl('mail'); if (mine() && nights()) wield(p, (NIGHT.swords || [])[players.length]); players.push(p); if (panel && panel.kind === 'camp') { for (const c of panel.cards) if (c.sword) c.again(); drawCamp(); }
  SFX.bell(); say(PNAMES[slot], 'joins', PCOLS[slot]);
}
function reviveFallen() {
  for (const p of players) if (p.down) raise(p);
  const live = players.filter(p => !p.dead); if (!live.length) return;
  players.forEach((p, i) => {
    if (!p.dead) return;
    const host = live[i % live.length], np = makePlayer(p.slot, p.input, host.pos.x + rand(-1, 1), host.pos.z + rand(-1, 1));
    np.killsN = p.killsN; np.ki = p.ki * 0.5; np.mercy = 2; np.hp = Math.min(2, petalsMax()); np.mail = p.mail; np.risen = p.risen; np.sword = p.sword; np.pup.arm(p.sword);
    p.remove(); players[i] = np; word(np, '起');
  });
  player = players[0];
}
// ---------- Four Watches: a short, repeatable route through the time-of-day cycle.
// Only active encounters count; the bell, menus and rests are free.
const WATCHES = [
  { title: 'The restless', foes: [spawnZombie, spawnZombie], hint: 'One ward each. Clear the glade before dusk' },
  { title: 'Falling leaves', foes: [spawnZombie, spawnArcher], hint: 'Step off the line when the archer draws' },
  { title: 'Twin shadows', foes: [spawnSpear, spawnShinobi], hint: 'The spear owns a line. The shinobi owns your back' },
  { title: 'The last bell', foes: [spawnOni], hint: 'Leave the ground its club falls on' }
];
let watchRun = null, watchN = 0;
const watchBests = { solo: 0, band: 0 };
{ const saved = store('sange-watches') || {}; for (const k of Object.keys(watchBests)) if (Number.isFinite(saved[k]) && saved[k] > 0) watchBests[k] = saved[k]; }
function clock(t) {
  const tenths = Math.round(t * 10);
  return Math.floor(tenths / 600) + ':' + String(Math.floor(tenths / 10) % 60).padStart(2, '0') + '.' + tenths % 10;
}
const minutes = t => `${Math.floor(t / 60)}:${String(Math.floor(t) % 60).padStart(2, '0')}`;
function prepareWatch() {
  const w = watchRun, stage = WATCHES[watchN];
  w.wait = 2.4; setPhase(watchN); reviveFallen();
  for (const p of players) { p.mail = 1; p.hp = petalsMax(); }
  SFX.bell(); showCard(HOURS[watchN], stage.title, stage.hint);
}
function watchUpdate(dt, rdt) {
  const w = watchRun;
  if (w.wait > 0) {
    w.wait = Math.max(0, w.wait - rdt);
    if (w.wait) return;
    if (w.splits.length === WATCHES.length) { gameOver(); return; }
    // Keep every encounter within the clearing, facing back toward centre
    // if the band ended the previous watch at the edge.
    const c = centroid(), heading = c.length() > 2 ? Math.atan2(-c.x, -c.z) : VIEW.yaw, foes = WATCHES[watchN].foes;
    foes.forEach((spawnFoe, i) => {
      const angle = heading + (i - (foes.length - 1) / 2) * 0.8, radius = spawnFoe === spawnArcher ? 9 : 6;
      spawnFoe(c.x + Math.sin(angle) * radius, c.z + Math.cos(angle) * radius);
    });
    return;
  }
  w.elapsed += dt;
  if (enemies.length) return;
  for (const a of [...arrows, ...rocks]) scene.remove(a.m); arrows.length = rocks.length = omens.length = 0;     // nothing in the air crosses a rest
  w.splits.push(w.elapsed);
  if (w.splits.length === WATCHES.length) { SFX.bell(); w.wait = 1.3; }
  else { watchN++; prepareWatch(); }
}
function watchResults() {
  const { splits, elapsed } = watchRun;
  const cleared = splits.length === WATCHES.length, group = players.length > 1 ? 'band' : 'solo';
  const record = watchBests[group], fresh = cleared && (!record || elapsed < record);
  if (fresh) { watchBests[group] = elapsed; store('sange-watches', watchBests); }
  $('overStat').textContent = cleared ? 'Dawn breaks. All four watches held' : `Fallen at ${WATCHES[watchN].title} · ${splits.length} / 4 held`;
  $('overStat2').textContent = clock(elapsed) + ' active · ' + group + (fresh ? ' best!' : record ? ' best ' + clock(record) : '');
  $('watchSplits').innerHTML = HOURS.map((k, i) =>
    `<div><b>${k}</b>${splits[i] ? clock(splits[i] - (splits[i - 1] || 0)) : '—'}</div>`).join('');
}

// ---------- beginning and ending ----------
const askedSeed = cleanSeed(new URLSearchParams(location.search).get('seed'));
function renderBest() {
  if (selMode === 'watches') {
    const scores = Object.entries(watchBests).filter(([, t]) => t).map(([group, t]) => group + ' ' + clock(t));
    $('best').textContent = scores.length ? 'Four Watches · ' + scores.join(' · ') : 'Four short fights, against the clock';
  } else if (selMode === 'duel') $('best').textContent = BEST.kills ? `Best: ${BEST.kills} fell before you` : 'One swordsman at a time';
  else $('best').textContent = (askedSeed ? `Tonight’s seed: ${askedSeed} · ` : '') + (NIGHT.wins ? `${NIGHT.wins} ${NIGHT.wins > 1 ? 'nights' : 'night'} survived · fastest ${minutes(NIGHT.best)}` : NIGHT.far ? `Furthest: stage ${NIGHT.far} of ${LENGTH}` : 'Twelve stages, dusk to dawn');
}
function clearField() {
  for (const c of corpses) c.remove(); corpses = []; for (const p of players) p.remove(); for (const e of enemies) e.remove(); players = []; enemies = []; player = null; pall.k = run.fade = 0; $('fade').style.opacity = 0; if (run.phase === 'travel') run.phase = '';
  if (dragon) { dragon.remove(); dragon = null; } folkGone(); run.oath = ''; run.sky = ''; run.debt = 0;
  for (const a of [...arrows, ...rocks]) scene.remove(a.m); arrows.length = rocks.length = omens.length = 0; quakes.clear(); wrath.clear(); for (const c of crescents) scene.remove(c.m); crescents.length = 0;
  timers.length = 0; FLASH.by = FLASH.to = null; FLASH.cut = []; clearHeld(); drawMarks();
}
function start(input, gm) {
  if (run.souls) bank();
  if (titleF) titleF.done();
  if (gm) gameMode = gm;
  runId++; clearField(); setPause(false);
  watchRun = gameMode === 'watches' ? { elapsed: 0, wait: 0, splits: [] } : null;
  $('watchSplits').hidden = !watchRun; $('msg').classList.remove('pop'); hideCard();
  if (input) roster = [input]; if (!roster.length) roster = [{ kind: 'kb' }];
  // one petal for every night you fell since you last saw dawn. A seed that was typed in is the same night for everybody
  Object.assign(run, { phase: '', queue: [], marked: null, fade: 0, stage: 0, took: [], lent: gameMode === 'horde' && !askedSeed ? Math.min(LENT, NIGHT.lost || 0) : 0, typed: !!askedSeed, camp: false, souls: 0, ends: 0, dark: Math.min(NIGHT.dark || 0, mayGo(NIGHT)), charm: charmsOf(NIGHT).some(c => c.id === NIGHT.charm) ? NIGHT.charm : '' });
  snuff(mine() ? run.dark : 0); kills = felled = combo = comboT = comboBest = watchN = 0; hitStop = slowT = punch = overT = 0; won = false; setPhase(gameMode === 'horde' ? 1 : 0, true); setView(0);
  roster.forEach((inp, i) => { const p = makePlayer(i, inp, (i - (roster.length - 1) / 2) * 1.5, 3); if (gameMode === 'horde' && !askedSeed && nights()) wield(p, (NIGHT.swords || [])[i]); players.push(p); });
  player = players[0]; mode = 'play'; patience = 3; spawnT = gameMode === 'duel' ? 1 : 0;
  if (gameMode === 'horde') beginRun(askedSeed);
  if (watchRun) prepareWatch();
  $('title').classList.add('hide'); $('over').classList.add('hide'); $('hud').classList.add('on'); $('touch').classList.remove('title-hide'); document.body.classList.add('playing'); for (const k in hush) hush[k].sig = null; keepAwake(); snapCamera(); crane = gameMode === 'horde' && !reduceMotion.matches ? 1 : 0;
}
function gameOver() {
  mode = 'over'; overT = 0; $('overMark').innerHTML = won || watchRun && watchRun.splits.length === WATCHES.length ? '暁' : '散<span>華</span>'; if (player) { spreadFrom(player.pos); if (!won) crows.land(player.pos.x, player.pos.z); } document.body.classList.remove('playing'); setPause(false); closePanel(); hideCard(); $('touch').classList.add('title-hide'); $('tune').classList.add('hide');
  const co = players.length > 1; let line = '', waiting = ''; $('overLent').innerHTML = '';
  if (watchRun) watchResults();
  else if (gameMode === 'duel') {
    const nb = kills > BEST.kills; if (nb) { BEST = { ...BEST, kills }; store('sange-best', BEST); }
    $('overStat').textContent = `${co ? 'All fell' : 'You fell'} to the ${ordinal(kills + 1)} who came.`; $('overStat2').textContent = `${kills} fell before ${co ? 'your band' : 'you'}${nb && kills ? ' · a new best' : ''}`;
  } else {
    const s = run.stage + 1, fast = won && (!NIGHT.best || run.time < NIGHT.best), far = s > NIGHT.far;
    NIGHT = { ...NIGHT, far: Math.max(NIGHT.far, s), wins: NIGHT.wins + (won ? 1 : 0), best: fast ? run.time : NIGHT.best, seed: run.seed, lost: askedSeed ? NIGHT.lost : won ? 0 : (NIGHT.lost || 0) + 1, ...!askedSeed && { nights: nights() + 1, by: won ? '' : player && player.lastBy || '', saw: won, kept: won && run.oath ? [...new Set([...NIGHT.kept || [], run.oath])] : NIGHT.kept || [], ...won && player ? { dawns: { ...NIGHT.dawns, [player.sword.of || player.sword.id]: Math.max(NIGHT.dawns?.[player.sword.of || player.sword.id] ?? 0, run.dark || 0) } } : {} } };
    const home = bank();
    $('overStat').textContent = won ? `Dawn. The night is over.${run.dark ? ` ${unlit(run.dark)} unlit.` : ''}` : `${co ? 'All fell' : 'You fell'} at ${run.road.type === 'boss' ? actOf(run.stage).bossName : ROADS[run.road.type].name}, stage ${s} of ${LENGTH}.`;
    $('overStat2').textContent = `${kills} felled · longest chain ${comboBest} · ${minutes(run.time)}${fast ? ' · your fastest' : far && !won ? ' · further than before' : ''}`;
    if (!won && !askedSeed) { const n = Math.min(LENT, NIGHT.lost); $('overLent').innerHTML = `<span class="petals" aria-hidden="true">${'<i></i>'.repeat(n)}</span><p>${n > (run.lent || 0) ? 'The tree lends you one petal more next night' : `You begin next night with ${PETALS + n} petals`}</p>`; }
    if (home) $('overLent').innerHTML += `<p class="home"><b>魂</b> ${home} lights carried back${NIGHT.souls > home ? ` · ${NIGHT.souls} in all` : ''}</p>`;
    const gifts = Object.keys(held).filter(k => k.includes(':')).sort((a, b) => held[b] - held[a]), deepest = {}; for (const g of gifts) deepest[g.split(':')[0]] = (deepest[g.split(':')[0]] || 0) + held[g]; const waits = Object.keys(deepest).sort((a, b) => deepest[b] - deepest[a])[0] || '';
    PAST = { fell: won || !gifts.length ? null : { sword: player ? player.sword.id : '', at: Math.max(1, isBoss(run.stage) ? run.stage - 1 : run.stage), gifts }, dawn: won && gifts.length ? gifts : PAST.dawn, waits: waits || PAST.waits }; store('sange-past', PAST); waiting = waits;
    line = Object.keys(held).map(id => { const [m, v] = id.split(':'), M = v && maskOf(m), b = M ? { name: `${M.name}: ${MOVES.find(q => q.id === v).name.toLowerCase()}`, k: MOVES.find(q => q.id === v).k } : BLESSINGS.find(b => b.id === id); return `<span${M ? ` class="gift" style="--hue:${M.hex}"` : ''} title="${b.name}">${b.k}</span>`; }).join(' ') + `<small>seed ${run.seed}</small>`;
  }
  const by = !won && gameMode === 'horde' && player && player.lastBy, page = by && READ[by];
  $('overAsk').innerHTML = page ? `<b>${page[0]}</b> ${page[1]}. <i>${book.read.has(pageOf(by)) ? page[3] : page[2]}</i>` : '';
  { const M = maskOf(waiting); $('overMask').innerHTML = M ? `${faceOf(M.id)}<p><q>${won ? 'You saw it, then. Next time you will be the one at the end.' : M.fell[(NIGHT.far + kills) % M.fell.length]}</q><i>${M.name} will be waiting${won ? '' : ', and so will you'}</i></p>` : ''; }
  $('overTally').innerHTML = (co ? `<div>${players.map(p => `<b style="color:${PCOLS[p.slot]}">${PNAMES[p.slot]}</b> ${p.killsN}`).join(' · ')} felled</div>` : '') + line;
  $('over').classList.toggle('won', won || !!(watchRun && watchRun.splits.length === WATCHES.length));
  renderBest(); $('over').classList.remove('hide'); $('hud').classList.remove('on');
}
function say(g, s, col = '') {
  const m = $('msg'); $('msgG').textContent = g; $('msgG').style.color = col; $('msgS').textContent = s; m.style.animationDuration = clamp(1.1 + s.length * 0.045, 1.6, 4) + 's'; m.classList.remove('pop'); void m.offsetWidth; m.classList.add('pop');
}
let cardT = 0;
function showCard(n, t, h) { $('cardN').textContent = n; $('cardT').textContent = t; $('cardH').textContent = h; $('card').classList.remove('on'); void $('card').offsetWidth; $('card').classList.add('on'); cardT = 3; }
function hideCard() { cardT = 0; $('card').classList.remove('on'); }

// ---------- the dragon ----------
let dragon = null; const DS = 1.8;
// ---- what the troll picks up. Where it will come down is marked from the moment it leaves his hand
const rocks = [], ROCK_R = 1.75, rockGeo = (() => { const g = new THREE.IcosahedronGeometry(0.42, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.86 + 0.24 * Math.abs(Math.sin(x * 7 + y * 5) * Math.cos(z * 6 - y * 3)); p.setXYZ(i, x * k * 1.1, y * k * 0.85, z * k); } g.computeVertexNormals(); return g; })(), rockMat = new THREE.MeshStandardMaterial({ color: 0x5d5a55, roughness: 0.95, flatShading: true });
function carryRock(e) {
  const a = e.atk; if (!a || a.type !== 'hurl') { if (e.rock) { scene.remove(e.rock); e.rock = null; } return; }
  if (a.phase !== 'w' || a.t < a.dw * 0.45) return;
  if (!e.rock) { e.rock = new THREE.Mesh(rockGeo, rockMat); e.rock.castShadow = true; e.rock.scale.setScalar(e.S * 0.62); scene.add(e.rock); dust.emit(_w[0].set(e.pos.x + Math.sin(e.yaw), 0.2, e.pos.z + Math.cos(e.yaw)), 10, 0.8, null, 0.3); SFX.thud(1); }
  e.pup.bone('handL').getWorldPosition(e.rock.position); e.rock.position.x += Math.sin(e.yaw) * 0.28; e.rock.position.z += Math.cos(e.yaw) * 0.28;
}
function throwRock(e, a) {
  const m = e.rock || new THREE.Mesh(rockGeo, rockMat); if (!e.rock) { m.scale.setScalar(e.S * 0.62); m.position.set(e.pos.x, 2.6, e.pos.z); scene.add(m); } e.rock = null;
  const p = foeOf(e), to = new V3(e.pos.x + Math.sin(e.yaw) * 7, 0, e.pos.z + Math.cos(e.yaw) * 7); if (p) { to.copy(p.pos).addScaledVector(p.go, p.speedNow * 0.35); const l = Math.hypot(to.x, to.z); if (l > RING) { to.x *= RING / l; to.z *= RING / l; } }
  const o = m.position.clone(), T = clamp(Math.hypot(to.x - o.x, to.z - o.z) / 9, 0.85, 1.25); rocks.push({ m, o, to, T, t: 0, by: e }); SFX.loose();
}
function updateRocks(dt) {
  for (let i = rocks.length - 1; i >= 0; i--) {
    const r = rocks[i]; r.t += dt; const u = Math.min(1, r.t / r.T), gy = ground(r.to.x, r.to.z); r.m.position.set(r.o.x + (r.to.x - r.o.x) * u, r.o.y + (gy + 0.2 - r.o.y) * u + 4 * 2.1 * u * (1 - u), r.o.z + (r.to.z - r.o.z) * u); r.m.rotation.x += 5 * dt; r.m.rotation.z += 3 * dt;
    if (u < 1) continue;
    const at = new V3(r.to.x, 0.15, r.to.z); dust.emit(at, 24, 2, null, 0.5); chips.emit(at, 30, 3, null, 2.6); SFX.slam(); shake = Math.max(shake, 0.28); wave(at.x, at.z, ROCK_R + 0.4, 0xd8c8b0); petals.stir(at.x, at.z, 50, 0, 0); scene.remove(r.m); rocks.splice(i, 1);
    for (const p of players) { if (!alive(p) || p.evT > 0 || Math.hypot(p.pos.x - at.x, p.pos.z - at.z) > ROCK_R) continue; if (harm(p, 'rock', at, 1, 'troll')) p.kv.set(p.pos.x - at.x, 0, p.pos.z - at.z).normalize().multiplyScalar(5); }
    // it does not care whose heads it lands on
    for (const e of [...enemies]) if (!e.dead && e !== r.by && e.fade < 0.5 && Math.hypot(e.pos.x - at.x, e.pos.z - at.z) < ROCK_R) wound(e, 2, null, { mid: new V3(e.pos.x, 1, e.pos.z), dirv: new V3(e.pos.x - at.x, 0, e.pos.z - at.z).normalize(), push: 5 });
  }
}
const arrows = [], arrowGeo = mergeGeometries([new THREE.CylinderGeometry(0.006, 0.006, 0.82, 5).rotateX(Math.PI / 2), new THREE.ConeGeometry(0.016, 0.07, 4).rotateX(Math.PI / 2).translate(0, 0, 0.44), ...[0, 1, 2].map(i => new THREE.PlaneGeometry(0.045, 0.15).rotateX(Math.PI / 2).translate(0.022, 0, -0.33).rotateZ(i * 2.09))]), arrowMat = new THREE.MeshStandardMaterial({ color: 0xcfc4ae, emissive: 0x241a12, roughness: 0.8, side: THREE.DoubleSide });
function loose(e, p) {
  const o = e.pup.bone('handL').getWorldPosition(new V3()), v = new V3(Math.sin(e.yaw), 0, Math.cos(e.yaw)), m = new THREE.Mesh(arrowGeo, arrowMat);
  m.position.copy(o); m.lookAt(o.clone().add(v)); scene.add(m); arrows.push({ m, v, t: 0, from: e }); SFX.loose();
}
function updateArrows(dt) {
  for (let i = arrows.length - 1; i >= 0; i--) {
    const a = arrows[i], p = a.m.position; a.t += dt; p.addScaledVector(a.v, 17 * dt); p.y += (1.15 - p.y) * (1 - Math.exp(-3 * dt)); mist.part(p.x, p.z, 0.5, 0.16, a.v.x * 8, a.v.z * 8);
    let gone = a.t > 2.2 || COLS.some(c => Math.hypot(c.x - p.x, c.z - p.z) < c.r);
    if (!gone && !a.by) { const q = enemies.find(e => !e.dead && e !== a.from && e.state === 'fight' && e.fade < 0.5 && e.evT <= 0 && !(e.alt > 0) && Math.hypot(e.pos.x - p.x, e.pos.z - p.z) < 0.30 * e.S && p.y < 1.75 * e.S);
      if (q) { arrows.splice(i, 1); q.pup.bone(p.y > 1.3 * q.S ? 'chest' : 'spine').attach(a.m); q.flinch = Math.max(q.flinch, 0.8); chips.emit(p, 8, 1.2, a.v, 0.6); SFX.bone(); bump(q, a.v, 1.9); continue; } }          // the dead are in each other's way, and yours
    if (!gone) for (const q of a.by ? [...enemies] : players) {
      if (q.dead || q.down || Math.hypot(q.pos.x - p.x, q.pos.z - p.z) > 0.55 || q.evT > 0) continue;
      gone = true;
      if (a.by) { counted(a.by, q); if (q.kind === 'archer') { trueCut(a.by, q, p.clone(), a.v.clone(), { type: 'thrust', ch: 0 }); break; } wound(q, 3, a.by, { mid: p.clone(), dirv: a.v.clone(), push: 4 }); break; }
      if (q.mercy > 0) { gone = false; continue; }
      const ripe = q.riposteT, from = p.clone().addScaledVector(a.v, -2);
      if (q.atk && q.atk.phase === 'a') { flare(p, 0.6, 0); sparks.emit(p, 14, 2, null, 1); SFX.block(); gainKi(q, 4); }    // cut out of the air
      else if (turned(q, from, null)) { if (q.riposteT > ripe) { gone = false; a.by = q; a.t = 0; a.v.negate(); a.m.lookAt(p.clone().add(a.v)); } }   // parried: it goes home
      else harm(q, 'arrow', from, 1, 'archer');
      break;
    }
    if (gone) { scene.remove(a.m); arrows.splice(i, 1); }
  }
}
// What it looks like is in ryu.js. Here is what it does
class Dragon {
  constructor() {
    const N = this.N = 28; this.hist = []; this.radii = Array.from({ length: N }, (_, i) => 0.58 * (1 - i / (N - 1) * 0.84) * DS);
    this.hp = this.maxHp = Math.round(104 * (1 + CO.boss * (players.length - 1)));
    const y = this.look = buildRyu({ N, L: 1.65, radius: i => this.radii[i], light: light3D }); this.group = y.group; scene.add(y.group); this.segs = y.bones; this.eyeM = y.eyeM; this.jaw = y.jaw; const h = this.head = y.head; h.scale.setScalar(DS);
    this.hp0 = this.far(30, 8, 13); this.vel = new V3(0, 0, 8); this.state = 'arrive'; this.stT = 0; this.ang = 0; this.cycle = 0; this.dead = false; this.deadT = 0;
    for (let i = 0; i < N * 11 + 8; i++) this.hist.push(this.far(30 + i * 0.15, 8, 13));
    h.position.copy(this.hp0);
  }
  remove() { scene.remove(this.group); this.look.free(); }
  // a point on the far side of the arena as the camera sees it: `f` away from the viewer, `r` to the right
  far(f, r, y) { const a = VIEW.yaw; return new V3(Math.sin(a) * f - Math.cos(a) * r, y, Math.cos(a) * f + Math.sin(a) * r); }
  pickTarget() { const l = players.filter(alive); return l.length ? l[Math.random() * l.length | 0] : null; }
  setState(s) { this.state = s; this.stT = 0; this.wait = rand(2, 3.4) * (this.hp < this.maxHp / 2 ? 0.6 : 1); }
  tryHit(att, a, reach) {
    if (this.dead || this.state === 'arrive') return;
    const hp = this.head.position; if (hp.y > 3.0) return;
    const dx = hp.x - att.pos.x, dz = hp.z - att.pos.z, d = Math.hypot(dx, dz);
    if (d > reach + 0.9 || Math.abs(angDiff(Math.atan2(dx, dz), att.yaw)) > a.arc + 0.25) return;
    a.dragonHit = true; counted(att, this); const g = spirits.on(a.type); if (g) spirits.puff(g.id, this.head.position.x, 1.2, this.head.position.z, 16, 2.4, 0.5); this.hurt((power(att, a) + (g ? g.lv : 0)) * (this.state === 'rest' ? 1.5 : 1), att);
  }
  hurt(n, att) {
    if (this.dead) return;
    const at = this.head.position.clone(), dirv = new V3(at.x - att.pos.x, 0, at.z - att.pos.z).normalize();
    this.hp -= n; sparks.emit(at, 14, 2, null, 1); chips.emit(at, 22, 2, dirv, 1.4); slash(at, 1.7); SFX.cut(); hitStop = Math.max(hitStop, 0.05); shake = Math.max(shake, 0.12);
    if (this.state !== 'rest') this.vel.addScaledVector(dirv, 4); this.flinch = 1;
    if (this.hp <= 0) this.kill(att);
  }
  kill(att) {
    this.dead = true; this.deadT = 0; kills++; att.killsN++; for (let i = 0; i < 4; i++) souls.leave(clamp(this.head.position.x, -9, 9) + rand(-1.5, 1.5), clamp(this.head.position.z, -9, 9) + rand(-1.5, 1.5), 1.5, 3, 0, 6);
    const hp = this.head.position.clone();
    petals.burst(hp.x, hp.y + 0.5, hp.z, 200); chips.emit(hp, 120, 3, null, 2.4); wave(hp.x, hp.z, 8, 0xffd2de);
    SFX.kill(); SFX.roar(0.6); hitStop = 0.12; slowT = 1.3; punch = 1; shake = 0.4;
    this.fallY = this.segs.map(g => g.position.y);
  }
  update(dt) {
    const h = this.head, hp = h.position, t = (this.t = (this.t || 0) + dt);
    if (this.dead) {
      this.deadT += dt; const u = Math.min(1, this.deadT / 1.8);
      this.segs.forEach((g, i) => { g.position.y = THREE.MathUtils.lerp(this.fallY[i], this.radii[i] * 0.9, u * u); });
      hp.y = THREE.MathUtils.lerp(hp.y, 0.45, u * 0.2); this.eyeM.color.setRGB(0.05, 0.04, 0.03); this.look.update(dt, _w[1].set(0, 0, 0), 0.10, raining());
      return;
    }
    this.stT += dt; this.flinch = (this.flinch || 0) * Math.exp(-6 * dt);
    let T = null, speed = 7, look = null;
    if (this.state === 'arrive') { T = this.far(9, 0, 5.2); speed = 13; if (hp.distanceTo(T) < 5) { this.setState('circle'); SFX.roar(); } }
    else if (this.state === 'circle') {
      this.ang += dt * 0.8; T = this.far(7.5 + Math.cos(this.ang * 1.7) * 2.2, Math.sin(this.ang) * 7, 4.4 + Math.sin(t * 0.9) * 0.9);
      if (this.storm && this.stT < dt * 1.5) for (let i = 0; i < 1 + players.length; i++) after(0.4 + i * 0.7, () => { const q = this.pickTarget(); if (q && !this.dead) { const a = rand(0, 6.283), r = i % 2 ? rand(1.4, 3) : 0; omen('tiger', this, q.pos.x + Math.sin(a) * r, q.pos.z + Math.cos(a) * r); } });
      if (this.stT > this.wait + (this.storm ? 1.6 : 0)) { this.target = this.pickTarget(); if (this.target) { this.cycle++; this.setState(this.cycle % 2 ? 'breathe' : 'swoop'); this.hitSet = new Set(); SFX.roar(); } else this.stT = 0; }
    } else if (this.state === 'swoop') {
      const tp = this.target;
      if (!this.aim) { const dir = new V3(tp.pos.x - hp.x, 0, tp.pos.z - hp.z).normalize(); this.aim = tp.pos.clone().setY(1.15); this.exit = tp.pos.clone().addScaledVector(dir, 13).setY(6); this.leg = 0; }
      T = this.leg === 0 ? this.aim : this.exit; speed = 12.5;
      if (this.leg === 0 && (hp.distanceTo(this.aim) < 1.6 || this.stT > 4)) this.leg = 1;
      if (this.leg === 1 && (hp.distanceTo(this.exit) < 2 || this.stT > 7)) { this.aim = null; const q = this.storm && !this.again && this.cycle % 4 === 2 && this.pickTarget(); this.again = !!q; if (q) { this.target = q; this.stT = 0; this.hitSet = new Set(); SFX.roar(0.6); } else this.setState('circle'); }          // in the storm she comes back down the way she went
      // contact
      for (const p of players) {
        if (!alive(p) || this.hitSet.has(p)) continue;
        for (let i = 0; i < this.segs.length; i += 2) {
          const sp = i === 0 ? hp : this.segs[i].position; if (sp.y > 2.3) continue;
          if (Math.hypot(sp.x - p.pos.x, sp.z - p.pos.z) < 0.85 + this.radii[i]) { this.hitSet.add(p); harm(p, 'swoop', sp, 1, 'dragon'); break; }
        }
      }
    } else if (this.state === 'breathe') {
      const tp = this.target;
      if (!this.spot) { this.spot = tp.pos.clone().setY(0.03); const side = clamp(hp.x * -Math.cos(VIEW.yaw) + hp.z * Math.sin(VIEW.yaw), -1, 1); this.land = this.spot.clone().add(this.far(4.6, side * 3, 2.6)); const l = Math.hypot(this.land.x, this.land.z); if (l > RING - 1.5) { this.land.x *= (RING - 1.5) / l; this.land.z *= (RING - 1.5) / l; } this.phase = 'fly'; }
      T = this.land; speed = 8; look = this.spot;
      if (this.phase === 'fly' && (hp.distanceTo(this.land) < 1.2 || this.stT > 5)) { this.phase = 'warn'; this.pT = 0; }
      if (this.phase !== 'fly') {
        this.pT += dt;
        if (this.phase === 'warn') { if (this.pT > 1.15) { this.phase = 'fire'; this.pT = 0; SFX.fire(); } }
        else {
          const mouth = h.localToWorld(new V3(0, -0.2, 1.3)), dir = this.spot.clone().setY(0.3).sub(mouth).normalize();
          fire.emit(mouth, 7, 4.2, dir, 0);
          for (const p of players) if (alive(p) && !this.hitSet.has(p) && Math.hypot(p.pos.x - this.spot.x, p.pos.z - this.spot.z) < 2.2 && this.pT > 0.25) { this.hitSet.add(p); harm(p, 'fire', mouth, 1, 'dragon'); }
          if (this.pT > 1.4) { this.spot = null; this.setState('rest'); }
        }
      }
    } else if (this.state === 'rest') {
      T = new V3(hp.x + Math.sin(this.stT) * 0.05, 1.15, hp.z); speed = 2.5;
      if (this.stT > 4.2) { this.setState('circle'); SFX.roar(); }
    }
    // steer
    const want = T.clone().sub(hp); const dist = want.length();
    want.normalize().multiplyScalar(Math.min(speed, dist * 2.2));
    this.vel.lerp(want, 1 - Math.exp(-(this.state === 'swoop' ? 2.6 : 1.8) * dt));
    hp.addScaledVector(this.vel, dt);
    // follow-the-leader body
    while (hp.distanceTo(this.hist[0]) > 0.15) { const d = hp.clone().sub(this.hist[0]).normalize().multiplyScalar(0.15).add(this.hist[0]); this.hist.unshift(d); this.hist.pop(); }
    for (let i = 0; i < this.segs.length; i++) {
      const g = this.segs[i], a = this.hist[Math.min(this.hist.length - 1, 6 + i * 11)], b = this.hist[Math.min(this.hist.length - 1, 6 + i * 11 - 4)];
      g.position.copy(a); g.position.y += Math.sin(t * 2.4 - i * 0.45) * 0.12; g.lookAt(b);
    }
    // it looks where it is going; lying on the ground it looks at whoever is coming, and it turns its head no faster than something that size can
    const lk = _w[1]; if (look) lk.copy(look).setY(Math.min(hp.y, look.y + 0.5)); else if (this.state === 'rest') { const p = players.filter(alive).sort((a, b) => a.pos.distanceTo(hp) - b.pos.distanceTo(hp))[0]; p ? lk.set(p.pos.x, hp.y - 0.25 + 0.12 * Math.sin(this.stT * 1.7), p.pos.z) : lk.copy(hp).add(this.fwd || side.set(0, 0, 1)); }
    else { const v = this.vel, l = Math.hypot(v.x, v.z); if (l > 0.4) (this.fwd ||= new V3()).set(v.x, clamp(v.y, -l, l) * 0.8, v.z); lk.copy(hp).add(this.fwd || side.set(0, 0, 1)); }
    h.quaternion.copy(this.hq ||= h.quaternion.clone()); const was = this.hq.clone(); h.lookAt(lk); this.hq.copy(was.slerp(h.quaternion, 1 - Math.exp(-5 * dt))); h.quaternion.copy(this.hq); h.rotateX(-this.flinch * 0.42); h.rotateZ(this.flinch * 0.22 + 0.05 * Math.sin(t * 1.1));
    this.jaw.rotation.x = this.state === 'breathe' && this.phase === 'fire' ? 0.55 : this.state === 'rest' ? 0.30 + Math.sin(t * 2.6) * 0.09 : 0.08 + Math.sin(t * 1.3) * 0.05;
    this.eyeM.color.setRGB(9, 2.6, 0.7).multiplyScalar(this.state === 'rest' ? 0.15 : 1);
    this.look.update(dt, this.vel, this.state === 'breathe' ? this.phase === 'fire' ? 2.4 : this.phase === 'warn' ? 0.8 + this.pT * 1.2 : 0.8 : this.state === 'rest' ? 0.25 : 0.7, raining());
  }
}
function spawnDragon() {
  if (dragon) dragon.remove();
  dragon = new Dragon(); SFX.roar(); SFX.bell();
}

// ---------- input: keyboard, mouse and touch drive one player; each gamepad drives its own ----------
const keys = new Set(), inp = { tx: 0, tz: 0, guard: false, mouse: false };
const KEYMAP = { KeyJ: 'cut', KeyK: 'sweep', KeyL: 'thrust', KeyZ: 'cut', KeyX: 'sweep', KeyC: 'thrust', Space: 'guard', KeyV: 'dodge', ShiftLeft: 'dodge', ShiftRight: 'dodge', KeyG: 'kiai', KeyE: 'kiai' };
const kbPlayer = () => players.find(p => p.input.kind === 'kb');
const actions = { push(a) { const p = kbPlayer(); if (p) p.acts.push(a); } };
// What is in your hands. The glass shows that and nothing else: thumbs get a stick and six buttons, a pad gets
// its own signs and a clean picture, and whichever you pick up next takes over by itself
let device = '', fam = 'ps', fingers = 0, fingerT = -9e9;
const padsOn = () => navigator.getGamepads ? [...navigator.getGamepads()].filter(g => g && g.connected !== false) : [];
const PADOF = { cut: 2, sweep: 3, thrust: 1, dodge: 0, guard: 4, kiai: 5 };
function keyFor(move) { return device === 'pad' ? padSign(fam, PADOF[move]) : LESSON[move][device === 'touch' ? 2 : 0]; }
function hold(d, id) {
  const f = id === undefined ? fam : family(id); if (d === device && f === fam) return; device = d; fam = f;
  const B = document.body.classList; B.toggle('touch', d === 'touch'); B.toggle('pad', d === 'pad'); B.remove('tapped');
  const g = i => padSign(fam, i), say = { begin: ['Enter to begin', '', `${g(0)} to begin`], pause: ['Esc resumes', '', `${g(0)} or ${g(9)} resumes · ${g(1)} title · hold ${g(9)} to leave for SHAREZ`], over: ['Enter to replay · Esc for title', '', `${g(0)} to play again · ${g(1)} for title`] };
  for (const e of document.querySelectorAll('[data-go]')) e.innerHTML = say[e.dataset.go][d === 'touch' ? 1 : d === 'pad' ? 2 : 0];
  for (const e of document.querySelectorAll('#boonList [data-key]')) e.innerHTML = keyFor(e.dataset.key);
  padcards(); legend();
}
const DOES = () => ({ 4: ['受', 'guard', hueOn('guard')], stick: ['', 'move'], 5: ['気', 'kiai', hueOn('kiai')], 3: ['薙', 'sweep', hueOn('sweep')], 1: ['突', 'thrust', hueOn('thrust')], 2: ['斬', 'cut', hueOn('cut')], 0: ['避', 'dodge', hueOn('dodge')], 9: ['', 'pause'] });
const hueOn = m => { const g = mode === 'play' && spirits.on(m === 'guard' ? 'parry' : m); return g ? maskOf(g.id).hex : ''; };
function padcards() { for (const e of document.querySelectorAll('.padcard')) e.innerHTML = device === 'pad' ? drawing(fam, DOES()) : ''; }
// the same in small, in the corner: at dusk, when a move is new to you, and when a mask asks which move it goes on
function legend() {
  if (device !== 'pad') return; const one = panel && panel.moves;
  $('padkey').innerHTML = ['guard', 'kiai', 'sweep', 'cut', 'thrust', 'dodge'].map(m => { const c = one && panel.cards.find(c => (c.move === 'parry' ? 'guard' : c.move) === m), h = c ? c.hue : hueOn(m); return `<li data-m="${m}" class="${c ? 'ask' : one ? 'no' : ''}"${h ? ` style="--hue:${h}"` : ''}>${padSign(fam, PADOF[m])}<b>${LESSON[m][2]}</b></li>`; }).join('');
}
// a finger on the glass while a pad is in use: the way out and the pause show themselves for a moment, nothing more
let tapT = 0;
addEventListener('pointerdown', e => {
  if (e.pointerType !== 'touch') return; if (device !== 'pad' || !padsOn().length) { hold('touch'); return; }
  if (mode !== 'play') return; document.body.classList.add('tapped'); clearTimeout(tapT); tapT = setTimeout(() => document.body.classList.remove('tapped'), 4000);
}, true);
// whoever began the night with a tap and then picks the pad up is one person, not two. Unless a thumb is on the glass
function pickUp(gp) {
  const p = players[0]; if (device !== 'touch' || players.length !== 1 || p.input.kind !== 'kb' || fingers > 0 || performance.now() - fingerT < 1500) return null;
  p.input = { kind: 'pad', index: gp.index }; roster = [p.input]; inp.tx = inp.tz = 0; inp.guard = false; hold('pad', gp.id); return p;
}
addEventListener('gamepaddisconnected', e => {
  const i = e.gamepad.index, p = players.find(q => q.input.kind === 'pad' && q.input.index === i); padPrev[i] = [];
  if (p) { p.pad.x = p.pad.z = 0; p.pad.guard = false; if (touch && players.length === 1) { p.input = { kind: 'kb' }; roster = [p.input]; } if (mode === 'play' && !paused) setPause(true); }
  if (device === 'pad' && !padsOn().length) hold(touch ? 'touch' : 'kb');
});
function anyStart(input, gm) {
  initAudio(); if (input && input.kind === 'kb' && device === 'pad' && touch && padsOn().length) input = { kind: 'pad', index: padsOn()[0].index };          // tapped on the glass, with a pad in the lap
  if (mode === 'title') start(input || { kind: 'kb' }, gm || selMode);
  else if (mode === 'over' && overT > 1.2) start(null, gm);
}
let selMode = 'horde';
function setPause(on) {
  if (on && mode !== 'play') return;
  if (!on && document.activeElement?.closest('button')) document.activeElement.blur();
  if (on) { renderBook(); padcards(); } document.body.classList.toggle('playing', !on && mode === 'play'); paused = on; idle = 0; keepAwake(!on && mode === 'play'); $('pause').classList.toggle('hide', !on); $('pausePic').textContent = `picture ${5 - tier.at} of 5 · ${pacer.fps} frames a second · ${canvas.width} × ${canvas.height}`;
  document.body.classList.toggle('still', on); if (on) { still = 0; const p = players.find(alive) || players[0]; if (p) spreadFrom(p.pos); } else if (still > 0.3) paper = 0.17;
  if (on) { $('pauseSeed').textContent = gameMode === 'horde' ? `seed ${run.seed}` : ''; keys.clear(); inp.tx = inp.tz = 0; inp.guard = inp.mouse = inp.left = false; $('knob').style.transform = ''; }
  $('touch').classList.toggle('title-hide', on || mode !== 'play');
}
// what you know of them: a question for each one met, an answer for each one read
function renderBook() {
  $('carry').innerHTML = MOVES.map(v => { const g = spirits.on(v.id); if (!g) return ''; const M = maskOf(g.id); return `<li style="--hue:${M.hex}"><b>${v.k}</b>${faceOf(g.id)}<span>${M.does[g.lv - 1].replace(...v.id === 'dodge' ? ['it touches', 'you go through'] : ['', ''])}</span></li>`; }).join('');
  const met = KINDS.filter(k => book.met.has(k)); $('book').hidden = gameMode !== 'horde' || !met.length; if (!met.length) return;
  $('bookN').textContent = `${book.read.size} of ${KINDS.length} read`;
  $('bookList').innerHTML = met.map(k => { const [g, name, ask, is] = READ[k], r = book.read.has(k); return `<li class="${r ? 'read' : ''}"><b>${g}</b><span>${name}</span><small>${r ? is : ask}</small></li>`; }).join('')
    + (pairs.size ? `<li class="pairs"><span>Two in one body · ${pairs.size} of ${Object.keys(PAIRS).length}</span>${Object.entries(PAIRS).map(([k, [g, n]]) => pairs.has(k) ? `<b title="${n}: ${k.split('+').map(m => maskOf(m).name.toLowerCase()).join(' and ')}">${g}</b>` : '<b>·</b>').join('')}</li>` : '');
}
function toTitle() {
  if (run.souls) bank(); snuff(0); setPause(false); runId++; mode = 'title'; document.body.classList.remove('playing'); setPhase(1, true); setView(0); setWeather({}, true); clearField(); watchRun = null; roster = []; hideCard(); $('msg').classList.remove('pop'); renderBest(); $('fade').style.opacity = 0;
  $('title').classList.remove('hide'); $('over').classList.add('hide'); $('hud').classList.remove('on'); $('touch').classList.add('title-hide'); $('tune').classList.add('hide');
}
addEventListener('pagehide', () => { if (run.souls) bank(); });
$('resumeBtn').addEventListener('click', () => setPause(false));
$('restartBtn').addEventListener('click', () => start(null, gameMode));
$('titleBtn').addEventListener('click', toTitle);
$('againBtn').addEventListener('click', () => start(null, gameMode));
$('overTitleBtn').addEventListener('click', toTitle);
$('soundBtn').addEventListener('click', () => setSound(!soundOn));
const HOWS = ['auto', 'smooth', 'sharp']; let how = 'auto'; try { how = HOWS.find(h => h === localStorage.getItem('sange-picture')) || 'auto'; } catch { /* private mode */ }
function setPicture(h) { how = h; try { localStorage.setItem('sange-picture', h); } catch { /* private mode */ } $('picBtn').textContent = 'Picture: ' + h; picture(h); if (paused) idle = 0; }
$('picBtn').addEventListener('click', () => setPicture(HOWS[(HOWS.indexOf(how) + 1) % 3]));
// the off switch every game here shares (lib/rumble.js keeps it in the same place)
function setRumble(on) { rumbleOn = on; try { localStorage.setItem('arcadeRumble', on ? 'on' : 'off'); } catch (e) {} $('rumbleBtn').textContent = on ? 'Rumble on' : 'Rumble off'; $('rumbleBtn').setAttribute('aria-pressed', on); }
setRumble(rumbleOn);
$('rumbleBtn').addEventListener('click', () => { setRumble(!rumbleOn); for (const g of navigator.getGamepads?.() || []) if (g && rumbleOn) g.vibrationActuator?.playEffect?.('dual-rumble', { duration: 160, strongMagnitude: 0.3, weakMagnitude: 0.7 })?.catch?.(() => {}); });
const EVERY = new URLSearchParams(location.search).get('modes') === 'all';      // the horde is the game; the other two are resting
if (EVERY) document.querySelectorAll('.modeBtn').forEach(b => { b.hidden = false; }); else document.querySelector('.modes').classList.add('solo');
function pickMode(m) {
  if (!EVERY) m = 'horde';
  selMode = m;
  document.querySelectorAll('.modeBtn').forEach(b => { b.classList.toggle('on', b.dataset.m === m); b.setAttribute('aria-pressed', b.dataset.m === m); });
  renderBest();
}
addEventListener('keydown', e => {
  if (e.repeat) return;
  if (!e.target?.closest?.('button, summary') && ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if (e.code === 'KeyM') { setSound(!soundOn); return; }
  keys.add(e.code); hold('kb');
  if (mode === 'over' && e.code === 'Escape') { toTitle(); return; }
  if (e.code === 'Escape' || (e.code === 'KeyP' && mode === 'play')) { if (mode === 'play') setPause(!paused); return; }
  if (paused) { if (e.code === 'Enter') setPause(false); return; }
  if (mode === 'title') { if (e.target?.closest?.('button, summary') && (e.code==='Enter'||e.code==='Space')) return; if (e.code === 'KeyH') { pickMode('horde'); return; } if (e.code === 'KeyU') { pickMode('duel'); return; } if (e.code === 'KeyW') { pickMode('watches'); return; } if (e.code === 'Backquote' || e.key.length > 1 && !['Enter', ' ', 'Spacebar'].includes(e.key)) return; anyStart({ kind: 'kb' }); return; }
  if (mode !== 'play') { anyStart(); return; }
  initAudio();
  if (panel && /^Digit[123]$/.test(e.code)) { takeCard(+e.code[5] - 1); return; }          // for whoever would rather not walk
  if (!kbPlayer()) { if (e.code === 'Enter' || e.code === 'Space') joinPlayer({ kind: 'kb' }); return; }
  if (KEYMAP[e.code]) actions.push(KEYMAP[e.code]);
});
addEventListener('keyup', e => keys.delete(e.code)); const downOn = p => p.input.kind === 'pad' ? p.pad.on || [] : [...[...keys].map(k => KEYMAP[k]), ...inp.on ? inp.on() : [], inp.left ? 'cut' : ''];
addEventListener('blur', () => { keys.clear(); inp.mouse = inp.left = false; });
for (const id of ['title', 'over']) $(id).addEventListener('pointerdown', e => { if (!e.target.closest('button, details, a')) anyStart({ kind: 'kb' }); });
canvas.addEventListener('pointerdown', e => {
  if (mode !== 'play') return anyStart({ kind: 'kb' });
  if (e.pointerType !== 'mouse' || paused) return;
  if (e.button === 0) { actions.push('cut'); inp.left = true; } else if (e.button === 2) { actions.push('guard'); inp.mouse = true; } else if (e.button === 1) actions.push('sweep');
});
addEventListener('pointerup', e => { if (e.button === 2) inp.mouse = false; else if (e.button === 0) inp.left = false; });
canvas.addEventListener('contextmenu', e => e.preventDefault());
document.querySelectorAll('.modeBtn').forEach(b => {
  b.addEventListener('pointerdown', e => e.stopPropagation());
  b.addEventListener('click', e => { e.stopPropagation(); pickMode(b.dataset.m); anyStart({ kind: 'kb' }, b.dataset.m); });
});
{ // touch: a stick that starts wherever the left thumb lands, six buttons under the right
  const st = $('stick'), kb = $('knob'), zone = $('stickZone'); let id = null, cx = 0, cy = 0;
  const mv = e => { if (e.pointerId !== id) return; let x = (e.clientX - cx) / 46, y = (e.clientY - cy) / 46; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } inp.tx = x; inp.tz = -y; kb.style.transform = `translate(${x * 38}px,${y * 38}px)`; };
  zone.addEventListener('pointerdown', e => { if (id !== null) return; e.preventDefault(); id = e.pointerId; zone.setPointerCapture(id); fingers++; const r = zone.getBoundingClientRect(); cx = clamp(e.clientX, r.left + 60, r.right - 40); cy = clamp(e.clientY, r.top + 60, r.bottom - 60); st.style.left = cx - r.left + 'px'; st.style.top = cy - r.top + 'px'; mv(e); initAudio(); });
  zone.addEventListener('pointermove', mv);
  const up = e => { if (e.pointerId !== id) return; id = null; fingers--; fingerT = performance.now(); inp.tx = inp.tz = 0; kb.style.transform = ''; };
  zone.addEventListener('pointerup', up); zone.addEventListener('pointercancel', up);
  // each finger holds one button, and takes the next when it slides onto it: cut, roll the thumb up, sweep
  const arc = [...document.querySelectorAll('#btns button')], held = new Map(); inp.on = () => [...held.values()].map(b => b.dataset.a);
  const press = b => { const a = b.dataset.a; if (mode !== 'play' || paused) return; b.classList.add('on'); if (a === 'guard') inp.guard = true; actions.push(a); buzz(8); };
  const let_go = (id, to) => { const b = held.get(id); held.delete(id); if (to) held.set(id, to); if (b && ![...held.values()].includes(b)) { b.classList.remove('on'); if (b.dataset.a === 'guard') inp.guard = false; } };
  const over = e => arc.find(b => { const r = b.getBoundingClientRect(); return Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) < r.width * .55; });
  for (const b of arc) {
    b.addEventListener('pointerdown', e => { e.preventDefault(); initAudio(); b.setPointerCapture(e.pointerId); if (!held.has(e.pointerId)) fingers++; held.set(e.pointerId, b); press(b); });
    b.addEventListener('pointermove', e => { const was = held.get(e.pointerId); if (!was) return; const n = over(e); if (n && n !== was) { let_go(e.pointerId, n); press(n); } });
    const off = e => { if (held.has(e.pointerId)) { fingers--; fingerT = performance.now(); } let_go(e.pointerId); }; b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off);
  }
  $('pauseBtn').addEventListener('pointerdown', e => { e.preventDefault(); setPause(!paused); });
  // a browser gives the whole glass only to a finished tap
  if (touch) addEventListener('pointerup', () => goFull());
}
const padPrev = {}, PADMAP = { 0: 'dodge', 2: 'cut', 3: 'sweep', 1: 'thrust', 4: 'guard', 6: 'guard', 5: 'kiai', 7: 'kiai' };
function pollPads() {
  const pads = navigator.getGamepads ? [...navigator.getGamepads()] : [];
  for (const gp of pads) {
    if (!gp) continue;
    const prev = padPrev[gp.index] || (padPrev[gp.index] = []); let me = players.find(p => p.input.kind === 'pad' && p.input.index === gp.index);
    let x = gp.axes[0] || 0, z = -(gp.axes[1] || 0); const l = Math.hypot(x, z); if (l < 0.2) x = z = 0;
    gp.buttons.forEach((b, i) => {
      const down = b.pressed && !prev[i]; prev[i] = b.pressed; if (!down) return;
      initAudio(); if (mode === 'play' && !me) me = pickUp(gp); if (mode !== 'play' || me || device === 'pad') hold('pad', gp.id);
      if (mode === 'title') { if (i === 8 || i === 9) return; if (i === 3) pickMode('horde'); else if (i === 2) pickMode('duel'); else if (i === 1) pickMode('watches'); else if (i === 14 || i === 15) { const m = ['horde', 'duel', 'watches']; pickMode(m[(m.indexOf(selMode) + (i === 15 ? 1 : 2)) % 3]); } else anyStart({ kind: 'pad', index: gp.index }); return; }
      if (mode === 'over') { if (i === 1) toTitle(); else if (i !== 8 && i !== 9) anyStart(); return; }
      if (mode !== 'play') return;
      // a START tap is ours (pause); holding it is the shell's way home. SELECT is left to the shell entirely
      if (i === 9) { setPause(!paused); return; }
      if (paused) { if (i === 0) setPause(false); else if (i === 1) toTitle(); return; }
      if (i === 8) return;
      if (!me) { if (i === 0) joinPlayer({ kind: 'pad', index: gp.index }); return; }
      if (PADMAP[i]) me.acts.push(PADMAP[i]);
    });
    if (me) { me.pad.x = x; me.pad.z = z; me.pad.on = gp.buttons.map((b, i) => b.pressed ? PADMAP[i] : '').filter(Boolean); me.pad.guard = !!(gp.buttons[4]?.pressed || gp.buttons[6]?.pressed); if (l > 0.3) hold('pad', gp.id); }
    else if (l > 0.5 && mode === 'play' && !paused) pickUp(gp);
  }
}
// ---- what each button is for, said once, when it would help
const LESSON = { cut: ['J', 'X', '斬', 'cut'], sweep: ['K', 'Y', '薙', 'sweep, through a guard'], thrust: ['L', 'B', '突', 'thrust, across the gap'], dodge: ['Shift', 'A', '避', 'dodge out of the red'], guard: ['Space', 'LB', '受', 'guard as it lands, to turn it aside'], turn: ['J', 'X', '返', 'behind your guard, strike as his blow lands'], end: ['J', 'X', '決', ''], kiai: ['G', 'RB', '気', 'kiai: clears everything around you'], held: ['J', 'X', '溜', ''] };
const known = new Set(store('sange-known') || []);
function taught(a) { if (!known.has(a)) { known.add(a); store('sange-known', [...known]); } }

// ---------- tuning panel: a developer's tool, on the backquote key ----------
{
  const list = $('tuneList');
  const render = () => { list.innerHTML = TUNE_DEF.map(([k, label, mn, mx, st]) => `<label class="srow"><span>${label}</span><input type="range" min="${mn}" max="${mx}" step="${st}" data-t="${k}" value="${TUNE[k]}"><output id="to-${k}">${(+TUNE[k]).toFixed(2)}</output></label>`).join(''); };
  const save = () => store('sange-tune-9', TUNE), toggle = on => { $('tune').classList.toggle('hide', !on); if (on) render(); };
  list.addEventListener('input', e => { const k = e.target.dataset.t; if (!k) return; TUNE[k] = +e.target.value; $('to-' + k).textContent = TUNE[k].toFixed(2); save(); });
  $('tuneClose').addEventListener('click', () => toggle(false));
  $('tuneReset').addEventListener('click', () => { for (const d of TUNE_DEF) TUNE[d[0]] = d[5]; save(); render(); });
  $('tuneCopy').addEventListener('click', () => {
    const txt = JSON.stringify(TUNE); $('tuneOut').value = txt;
    try { navigator.clipboard.writeText(txt).then(() => { $('tuneCopy').textContent = 'Copied'; setTimeout(() => $('tuneCopy').textContent = 'Copy values', 1500); }, () => $('tuneOut').select()); } catch (e) { $('tuneOut').select(); }
  });
  addEventListener('keydown', e => { if (e.code === 'Backquote' && (mode === 'play' || mode === 'over')) toggle($('tune').classList.contains('hide')); });
}

// ---------- the player ----------
function playerControl(p, dt) {
  let mx, mz, hold;
  if (p.input.kind === 'kb') {
    mx = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) + inp.tx;
    mz = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) + inp.tz;
    hold = keys.has('Space') || inp.guard || inp.mouse;
  } else { mx = p.pad.x; mz = p.pad.z; hold = p.pad.guard; }
  if (run.phase === 'travel' && alive(p)) { p.acts.length = 0; p.guarding = false; return; }
  if (p.dead || p.down || run.phase === 'travel') { p.acts.length = 0; p.running = p.guarding = false; p.speedNow = 0; p.go.set(0, 0, 0); return; }
  const len = Math.hypot(mx, mz); if (len > 1) { mx /= len; mz /= len; }
  // up the screen is up the screen: the camera's heading, and nothing else
  const fx = Math.sin(VIEW.yaw), fz = Math.cos(VIEW.yaw); p.go.set(fx * mz - fz * mx, 0, fz * mz + fx * mx);
  if (!hold) p.hold = false;
  if (p.sheath && (p.acts.length || hold || len > 0.3 && !(p.sheathed && run.phase === 'fight'))) { if (p.acts.length && run.phase === 'won' && run.t < 2.1) run.t = Math.min(run.t, 0.25); if (!p.sheathed || run.phase === 'fight') { p.sheath = false; p.outT = 0; } }      // you may be in a hurry
  for (const a of p.acts) {
    if (a === 'dodge') { if (p.atk && p.atk.hold && p.atk.phase === 'w') { p.atk = null; p.spin = 0; } if (FLASH.by === p) flashOut(); p.evWait = 0.24; }
    else if (FLASH.by === p && FLASH.to && a !== 'kiai' && a !== 'guard') flashGo(p, a);
    else if (FLASH.by === p && p.atk && p.atk.flash && !p.atk.gone) FLASH.again = a;
    else if (a === 'guard') { p.want = 0.3; p.buffer = null; }
    else if (a === 'kiai') { if (p.ki >= 100 || panel && panel.moves && panel.cards.some(c => c.move === 'kiai') && offers.near(p.pos.x, p.pos.z, 4)) p.attack('kiai'); }
    else if (p.guarding && !p.turnBy && coming(p)) { p.turnBy = a; p.turnT = 0.36; p.parryT = -0.12; }          // behind a guard, and it is nearly here: he meets it with this
    else { if (p.state === 'busy' && !p.onDone) p.state = 'fight'; p.attack(a, p.atk || p.evT > 0.06 ? undefined : aimFor(p, a)); taught(a); }
  }
  p.acts.length = 0;
  // asked for a moment too soon, it still comes: a guard at the first instant it can, and if you are still holding by then it stays up
  if (p.want > 0) { if (p.stagger <= 0 && p.state === 'fight' && p.evT <= 0.06 && !(p.atk && p.atk.phase === 'a')) { p.atk = null; p.spin = 0; p.want = 0; p.parryT = 0; p.hold = true; } else if ((p.want -= dt) <= 0) p.want = 0; }
  if (p.turnBy && (p.stagger > 0 || p.state !== 'fight' || (p.turnT -= dt) <= 0)) { const b = p.turnBy; p.turnBy = null; if (p.stagger <= 0) p.attack(b, aimFor(p, b)); }
  if (p.nextT > 0 && (p.nextT -= dt) <= 0) p.attack(p.next, aimFor(p, p.next));
  if (p.evWait > 0) { p.evWait -= dt; if (len > 0.25 ? p.evade('fwd', p.go.x, p.go.z) : p.evade('back', -Math.sin(p.yaw), -Math.cos(p.yaw))) { p.evWait = 0; p.buffer = null; taught('dodge'); } }          // asked for a moment too soon, it still comes
  if (p.state === 'busy' && !p.onDone && len > 0.3 && p.busyT > 0.25) p.state = 'fight';      // nothing holds you to a flourish
  const still = p.atk || p.stagger > 0 || p.state !== 'fight' || p.evT > 0;
  p.guarding = (p.hold && hold || !!p.turnBy) && !still && p.guardT > -0.8 && p.guardP > 0.02;
  const top = p.guarding ? 1.7 : TUNE.run * (1 + 0.08 * lvl('wind')), k = 1 - Math.exp(-(still ? 26 : len > 0.05 ? 11 : 13) * dt);
  p.vx = (p.vx || 0) + ((still ? 0 : p.go.x * top) - (p.vx || 0)) * k; p.vz = (p.vz || 0) + ((still ? 0 : p.go.z * top) - (p.vz || 0)) * k;
  const sp = Math.hypot(p.vx, p.vz) * p.walk(p.vx * dt, p.vz * dt); if (p.evT <= 0) p.speedNow = sp;
  p.running = !still && !p.guarding && sp > 2.8;
  const e = foeOf(p), near = e && Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z) < 6 ? Math.atan2(e.pos.x - p.pos.x, e.pos.z - p.pos.z) : null;
  if (p.atk) { const a = p.atk; if (a.aim !== null && a.phase !== 'r') { const u = a.phase === 'w' ? clamp((a.t + dt) / (a.dw * 0.85), 0, 1) : 1; p.yaw = a.yaw0 + angDiff(a.aim, a.yaw0) * u * u * (3 - 2 * u); } }          // he comes round with the blade
  else if (p.evT <= 0 && p.stagger <= 0) p.yaw = turn(p.yaw, p.guarding && near !== null ? near : len > 0.2 ? Math.atan2(p.go.x, p.go.z) : near ?? p.yaw, (p.guarding ? 16 : len > 0.2 ? 15 : 5) * dt);
}
function separate() {
  const all = [...players, ...folk, ...enemies].filter(f => !f.dead && !f.down && f.state !== 'rise');
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
    const a = all[i], b = all[j], need = 0.42 * (a.S + b.S), dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, d = Math.hypot(dx, dz);
    if (d >= need || d < 1e-4 || a.atk && (a.atk.fin === b || a.atk.flash || a.atk.big && a.atk.type === 'thrust') || a.evT > 0 && a.isPlayer || b.evT > 0 && b.isPlayer) continue;
    // a player is not shoved about by a crowd, and a crowd does not stop a player
    const w = a.isPlayer === b.isPlayer ? 0.5 : a.isPlayer ? 0.12 : 0.88, k = need - d;
    a.move(-dx / d * k * w, -dz / d * k * w); b.move(dx / d * k * (1 - w), dz / d * k * (1 - w));
  }
}

// ---------- the camera ----------
// Low, close and behind the shoulder, the gate standing over the whole fight: so the far side of the clearing is fog and what is
// standing in it. It never turns during a fight, so the stick never changes its
// meaning; each stage may look a different way.
function setFov(f) { if (cam.fov !== f) { cam.fov = f; cam.updateProjectionMatrix(); } }
function snapCamera() { camFollow(0, true); }
function camFollow(dt, snap) {
  if (run.phase === 'travel' && run.next && !snap) return;                 // let him go
  const live = players.filter(p => !p.dead), g = live.length ? live : players; if (!g.length) return;
  const tall = cam.aspect < 0.8, fx = Math.sin(VIEW.yaw), fz = Math.cos(VIEW.yaw), fov = tall ? 62 : 42, wide = Math.tan(fov * Math.PI / 360) * cam.aspect;
  // the middle of all of you as the picture has it, side to side and front to back, and no further off than it takes to have each of you in it
  let s0 = 1e9, s1 = -1e9, o0 = 1e9, o1 = -1e9; for (const p of g) { const s = p.pos.x * fz - p.pos.z * fx, o = p.pos.x * fx + p.pos.z * fz; s0 = Math.min(s0, s); s1 = Math.max(s1, s); o0 = Math.min(o0, o); o1 = Math.max(o1, o); }
  const sm = (s0 + s1) / 2, om = (o0 + o1) / 2, R = (o1 - o0) / 2, c = g.length > 1 ? _c.set(sm * fz + om * fx, 0, om * fz - sm * fx) : _c.set(g[0].pos.x, 0, g[0].pos.z);
  const shown = offers.all.length && offers.kind !== 'camp' ? 1 : 0; setFov(fov); slid += ((shown ? 0.225 : 0.15) - slid) * (snap ? 1 : 1 - Math.exp(-3 * dt)); slideUp(tall && document.body.classList.contains('touch') ? +slid.toFixed(3) : 0);
  // lean a little toward whatever is close, and give ground as they close in
  let lx = 0, lz = 0, n = 0, behind = 0; for (const e of enemies) { if (e.dead) continue; const dx = e.pos.x - c.x, dz = e.pos.z - c.z, d = Math.hypot(dx, dz); if (d < 7) { lx += dx; lz += dz; n++; if (dx * fx + dz * fz < -0.5) behind++; } }
  if (n) { const m = tall ? 0.7 : 1.4; lx = clamp(lx / n * 0.3, -m, m); lz = clamp(lz / n * 0.3, -1.4, 1.4); }
  const big = run.marked && !run.marked.dead && run.marked.K.club && gameMode === 'horde' ? 1 : 0, wyrm = dragon && !dragon.dead && dragon.state !== 'arrive' ? 1 : 0, high = wyrm ? clamp((dragon.head.position.y - 1.5) / 4, 0, 1) : 0;
  if (wyrm) { const h = dragon.head.position; lx = clamp((h.x - c.x) * 0.34, -3, 3); lz = clamp((h.z - c.z) * 0.34, -3, 3); }
  // she is yours to look after: she is in the picture, or as nearly as can be
  let her = 0; if (run.ward) { const dx = run.ward.pos.x - c.x, dz = run.ward.pos.z - c.z, m = tall ? 1.1 : 1.8; lx = clamp(lx * 0.4 + dx * 0.32, -m, m); lz = clamp(lz * 0.5 + dz * 0.36, -m, m); her = Math.min(2.6, Math.hypot(dx, dz) * 0.32); }
  // one man against one man: both of them are the picture. He is never half of it, wherever he goes
  let two = 0; const him = run.marked; if (him && !him.dead && him.kind === 'master' && !shown) { const dx = him.pos.x - c.x, dz = him.pos.z - c.z, d = Math.hypot(dx, dz), on = dx * fx + dz * fz, side = Math.abs(dx * fz - dz * fx); if (d < 11) { const m = tall ? 1.2 : 2.6; lx = clamp(dx * 0.45, -m, m); lz = clamp(dz * 0.45, -m, m); two = Math.max(0, -on) * 0.55 + side * (tall ? 0.30 : 0.16); } }
  // from one flash to the next: the two of them are the picture, and it stands back to have both
  if (FLASH.by) { const q = FLASH.to || FLASH.by.atk && FLASH.by.atk.flash; two = tall ? 1.6 : 1.3; if (q) { const m = tall ? 1.3 : 2.4; lx = clamp((q.pos.x - c.x) * 0.5, -m, m); lz = clamp((q.pos.z - c.z) * 0.5, -m, m); } }
  // something is hanging there: stand back, look up at it, and never have your own hat in the way
  let back = 0; if (shown) { offers.mid(_mid); const k = offers.kind === 'road' ? (tall ? 0.24 : 0.20) : tall ? 0.30 : 0.42; back = Math.max(0, 1.6 - (_mid.x - c.x) * fx - (_mid.z - c.z) * fz) * (offers.kind === 'road' ? 1.5 : 0.8); lx = clamp((_mid.x - c.x) * k, -2, 2); lz = clamp((_mid.z - c.z) * k, -2, 2); }
  if (tall) { const on = lx * fx + lz * fz, over = on - clamp(on, -1.2, wyrm ? 1.1 : 0.35); lx -= fx * over; lz -= fz * over; }      // the thumbs have the bottom of the glass: never lean so far ahead that your feet go under them
  const near = Math.min(1.5, n * 0.14 + behind * 0.22), pitch = (tall ? 0.36 : 0.185) + near * 0.03 + big * 0.05 - high * 0.16 + shown * (tall ? 0.02 : 0.15);
  // more than one: each of you a step inside the edge, and whoever is nearest with his feet on the glass
  let all = 0; if (g.length > 1) { const ls = sm + lx * fz - lz * fx, lo = om + lx * fx + lz * fz + 1; for (const p of g) all = Math.max(all, lo - p.pos.x * fx - p.pos.z * fz + (Math.abs(p.pos.x * fz - p.pos.z * fx - ls) + (tall ? 0.9 : 1.5)) / wide); if (!tall) all = Math.max(all, (lo - o0 + 2.5) / 0.7); }
  const dist = Math.max((tall ? 6.4 : 5.9) + near + shown * (tall ? 0.6 : offers.kind === 'road' ? 1.9 : 1.1) + back + two + her + R * (tall ? 1.2 : 0.9) + big * 1.6 + wyrm * 3.6 + high * 1.6, (tall ? 2.67 : 3.4) / wide, all) * (1 - (g.length > 1 ? 0.12 : 0.24) * punch);
  look.set(c.x + lx + fx * 1.0, (tall ? 1.42 : 1.14 - (shown && innerHeight > 500 ? 0.42 : 0)) + big * 0.3 + high * 1.3 + ground(c.x, c.z), c.z + lz + fz * 1.0);
  if (snap) camLook.copy(look); else { const near = (camLook.x - look.x) * fx + (camLook.z - look.z) * fz; camLook.lerp(look, 1 - Math.exp(-((tall ? 8 : 5.5) + clamp(near, 0, 1) * 9) * dt)); }
  camDist += (dist - camDist) * (snap ? 1 : 1 - Math.exp(-(punch > 0.1 ? 9 : 2.6) * dt));
  camPos.set(camLook.x - fx * Math.cos(pitch) * camDist, camLook.y + Math.sin(pitch) * camDist, camLook.z - fz * Math.cos(pitch) * camDist);
  camPos.y = Math.max(camPos.y, ground(camPos.x, camPos.z) + 0.7);
  for (let i = 0; i < 4; i++) { const p = players[i], on = p && alive(p) ? 1 : 0; WHO[i * 4 + 3] = on; if (on) { WHO[i * 4] = p.pos.x; WHO[i * 4 + 1] = ground(p.pos.x, p.pos.z) + 1; WHO[i * 4 + 2] = p.pos.z; } }
  cut.x = camDist * Math.cos(0.2) - 2.2 - R;         // scenery nearer than this is cut away: a tree may not stand between you and yourself
}
let camDist = 7, crane = 0, slid = 0.15; const _mid = { x: 0, z: 0 }, _c = new V3();
const camPos = new V3(0, 2.5, 9), camLook = new V3(0, 1.2, 0), look = new V3();

// ---------- what is on the screen: as little as will do ----------
// Life is at your feet and a blow is on the ground, so the glass is for the picture. A
// thing is written when it changes, stays long enough to be read, and goes.
const was = {}, put = (id, v) => { if (was[id] !== v) { was[id] = v; $(id).innerHTML = v; } };
const hush = {}, quiet = (id, sig, hold, always) => { const h = hush[id] ||= { sig: null, till: 0, on: null }; if (h.sig !== sig) { h.sig = sig; h.till = clock9 + hold; } const on = !!always || clock9 < h.till; if (on !== h.on) { h.on = on; $(id).classList.toggle('quiet', !on); } };
let clock9 = 0;
const joiner = () => { const g = padsOn().find(g => !players.some(p => p.input.kind === 'pad' && p.input.index === g.index)); return g ? family(g.id) : fam; };          // the sign on the pad of whoever is not in yet
const petalRow = p => '<i class="on"></i>'.repeat(Math.max(0, p.hp)) + '<i></i>'.repeat(Math.max(0, petalsMax() - p.hp));
// at night he is dark on dark: the moon is behind him, and it finds the edge of him
function edge(dt) { const a = document.body.dataset.act, k = a === '2' ? 0.78 : a === '3' ? 0.42 : 0.36; for (const p of players) { const u = p.pup.body && p.pup.body.u.uRim.value; if (u) u.w += (k - u.w) * (1 - Math.exp(-2 * dt)); } }
function updateHud() {
  const near = panel || run.phase === 'road';
  put('party', players.map(p => `<div class="who${p.down ? ' down' : p.dead ? ' gone' : ''}${p.ki >= 100 ? ' full' : ''}" style="--c:${PCOLS[p.slot]}">${players.length > 1 ? `<b>${PNAMES[p.slot]}</b>` : ''}<span class="petals">${p.down ? `<em>伏 ${Math.ceil(p.downT)}</em>` : petalRow(p)}</span>${p.mail > 0 ? '<u>鎧</u>' : ''}</div>`).join(''));
  quiet('party', players.map(p => p.hp + (p.down ? 'd' : p.dead ? 'x' : '') + p.mail).join(), 3, near || players.some(p => p.down));
  const left = enemies.filter(e => !e.dead).length + run.queue.length, t = run.road && run.road.type; let goal = '', loud = false; const lights = Math.floor(run.camp ? NIGHT.souls || 0 : run.souls || 0), many = lights && gameMode === 'horde' && (run.camp ? nights() > 0 : run.phase !== 'fight') ? `<b class="souls">魂</b> ${lights}` : '';
  if (watchRun) { goal = `<b>${HOURS[watchN]}</b> ${watchN + 1} / 4 · ${clock(watchRun.elapsed)}`; loud = true; }
  else if (gameMode === 'duel') goal = `<b>斬</b> ${kills}`;
  else if (run.road) { goal = `<b>${ROADS[t].k}</b> ` + (run.phase !== 'fight' ? ROADS[t].name : t === 'rout' ? `${left} left` : t === 'bell' ? `${Math.ceil(run.bell)}` : t === 'lamp' ? (run.ward ? `Her lamp <b class="lamps">${'灯'.repeat(run.ward.light)}<s>${'灯'.repeat(LAMP - run.ward.light)}</s></b>` : run.lampOut ? 'Her lamp is out' : `${left} left`) : t === 'hunt' ? (run.marked ? run.name : 'They are coming') : t === 'boss' ? run.pair && isBoss(run.stage) && actOf(run.stage).boss === 'oni' ? 'The Red One and the Blue One' : actOf(run.stage).bossName : ''); loud = (t === 'bell' || t === 'lamp' && !!run.ward) && run.phase === 'fight'; }
  if (many) goal = goal ? `${goal} · ${many}` : many;
  // the count is worth saying at the start, half way, and when there are only a few
  const step = t === 'rout' && run.phase === 'fight' ? left <= 5 ? left : left <= run.quota / 2 ? 'half' : 'all' : t === 'hunt' ? !!run.marked : '';
  put('goal', cardT > 0.6 ? '' : goal); quiet('goal', `${cardT > 0.6}/${run.stage}/${run.phase}/${step}/${gameMode === 'duel' ? kills : ''}`, step === 'all' ? 5 : 2.6, loud || near);
  put('track', gameMode === 'horde' ? Array.from({ length: LENGTH }, (_, i) => `<i class="${i < run.stage ? 'done' : i === run.stage ? 'here' : ''}${isBoss(i) ? ' boss' : ''}"></i>`).join('') : ''); quiet('track', run.camp ? 'camp' : run.stage, run.camp ? 0 : 5, near && !run.camp);
  $('chain').classList.toggle('on', combo >= 5); if (combo >= 5) put('chainN', String(combo));
  const b = dragon && !dragon.dead ? { hp: dragon.hp, maxHp: dragon.maxHp } : run.twin ? { hp: Math.max(0, run.marked.hp) + Math.max(0, run.twin.hp), maxHp: run.marked.maxHp + run.twin.maxHp } : run.marked && !run.marked.dead ? run.marked : null;
  $('boss').classList.toggle('on', !!b); if (b) $('bossBar').style.width = Math.max(0, b.hp / b.maxHp * 100) + '%'; put('bossCuts', wrath.e && b === wrath.e ? wrath.ids.map((id, i) => { const n = wrath.ids.length + 1, M = maskOf(id); return `<b style="left:${100 - i / n * 100 - 50 / n}%;--hue:${M.hex}" class="${i < wrath.i || i === wrath.i && !wrath.now ? 'off' : i === wrath.i ? 'on' : ''}">${M.k}</b><s style="left:${100 - (i + 1) / n * 100}%"></s>`; }).join('') : '');
  const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean).length : 0, down = players.find(p => p.down); let hint = '', want = null;
  if (down && players.some(alive)) hint = `Stand beside <span style="color:${PCOLS[down.slot]}">${PNAMES[down.slot]}</span> to raise them`;
  else { want = lesson(); if (want) hint = want === 'end' ? `He is open: ${['cut', 'sweep', 'thrust'].map(m => `<b>${keyFor(m)}</b>`).join(' ')} ends it` : want === 'held' ? `Hold <b>${keyFor('cut')}</b> down, and let go: breath makes it bigger` : want === 'turn' ? `Hold <b>${keyFor('guard')}</b>, and <b>${keyFor('cut')}</b> as it lands` : `<b>${keyFor(want)}</b> ${LESSON[want][3]}`; }
  if (!hint && players.length < 4 && mode === 'play' && !panel && (pads > players.filter(q => q.input.kind === 'pad').length || !kbPlayer() && !touch)) hint = device === 'touch' ? '' : `<b>${padSign(joiner(), 0)}</b>${kbPlayer() || touch ? '' : ' or <b>Enter</b>'} to join`;
  if (panel || cardT > 0) hint = ''; put('prompt', hint); point(hint ? want === 'turn' || want === 'end' || want === 'held' ? 'cut' : want : null);
  if (device === 'pad') quiet('padkey', `${run.stage > 0}/${mode}`, 14, !!(panel && panel.moves) || !!want);
}
// One button at a time, at the moment it is the right one, until it has been used
function lesson() {
  const p = player; if (!p || !alive(p) || gameMode !== 'horde' || run.phase !== 'fight') return null;
  if (p.ki >= 100 && !known.has('kiai')) return 'kiai'; if (!known.has('end') && enemies.some(e => e.openT > 0.3 && Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z) < 3.4)) return 'end'; if (run.stage > 2) return null;
  let close = 99, coming = false, guarding = false, far = false; for (const e of enemies) { if (e.dead || e.state !== 'fight') continue; const d = e.pos.distanceTo(p.pos); close = Math.min(close, d); if (e.atk && e.atk.phase === 'w' && d < 4) coming = true; if (e.guarding && d < 3.4) guarding = true; if (d > 3 && d < 5) far = true; }
  if (coming && !known.has('dodge')) return 'dodge'; if (coming && !known.has('guard')) return 'guard'; if (coming && p.guarding && known.has('guard') && !known.has('turn')) return 'turn';
  if (close < 4 && !known.has('cut')) return 'cut'; if ((guarding || run.stage) && close < 3.4 && !known.has('sweep')) return 'sweep'; if (known.has('cut') && far && close > 2.6 && !known.has('thrust')) return 'thrust'; if (known.has('cut') && known.has('sweep') && p.ki >= 45 && !known.has('held')) return 'held';
  return null;
}
hold(touch ? 'touch' : 'kb');
let pointed = null, patience = 3;          // the first blow that ever comes at you takes its time, until you have stepped out of one; three seconds of that in a night
function point(a) { if (a === pointed) return; pointed = a; for (const b of document.querySelectorAll('#btns button')) b.classList.toggle('want', b.dataset.a === a); for (const b of $('padkey').children) b.classList.toggle('want', b.dataset.m === a); }

let last = performance.now();
let idle = 0, still = 0;
// the picture moves over, or up, to leave room for writing
function aside(u, lift = 0) { const e = u * u * (3 - 2 * u); slideUp(cam.aspect < 0.8 ? (document.body.classList.contains('touch') ? 0.15 : 0) + 0.05 * e : lift * e, false, cam.aspect > 1.2 ? 0.17 * e : 0); }
function loop(now) { requestAnimationFrame(loop); if (pacer.due(now)) { if (!paused) crawling(now - last); frame(now); } }
function frame(now) {
  const rdt = Math.min(0.05, (now - last) / 1000); last = now; clock9 += rdt;
  if (paused) { pollPads(); still = Math.min(1, still + rdt * 2.6); lens.paper = Math.max(lens.paper, still * still * (3 - 2 * still)); lens.bars = lens.drama = 0; if (still < 1 || !idle) aside(still); if (still < 1 || !(idle++ % 6)) shoot(now / 1000); return; }          // the night is a painting until you come back, and nothing in it moves: let the machine cool
  let ts = 1; if (mode === 'play') flashTick(hitStop > 0 ? 0 : rdt); if (hitStop > 0) { hitStop -= rdt; ts = 0.04; } else if (FLASH.by) ts = 0.05; else if (slowT > 0) { slowT -= rdt; ts = 0.3; } else if (pointed === 'dodge' && patience > 0 && players.length === 1 && mode === 'play') { patience -= rdt; ts = 0.35; }
  LOUD.value += ((pointed === 'dodge' ? 1 : 0) - LOUD.value) * (1 - Math.exp(-9 * rdt));
  const dt = rdt * ts; time += dt; drums(); wood(rdt);
  pollPads();
  if (mode === 'title') { cut.x = 0; slideUp(0); setFov(innerWidth > 730 ? 40 : 56); opening(dt); }
  else {
    if (mode === 'over') overT += rdt;
    runTimers(dt); if (panel && panel.lock > 0) panel.lock -= rdt;
    if (cardT > 0 && (cardT -= rdt) <= 0) $('card').classList.remove('on');
    for (const f of [...players, ...enemies]) { f.dtN = f === FLASH.by ? hitStop > 0 ? dt : rdt : (f.biteT > 0 ? dt * 0.06 : dt) * (f.dead ? 1 : f.cold); if (f.biteT > 0) f.biteT -= dt; }          // steel in somebody: the two of them stop for an instant, and nobody else does
    if (mode === 'play') for (const p of players) playerControl(p, p.dtN);
    if (gameMode !== 'horde' || run.phase !== 'travel') for (const e of [...enemies]) e.ai(e.dtN ?? dt);          // whoever is waiting for you waits until you are there
    for (const f of [...players, ...enemies]) f.tick(f.dtN ?? dt); for (const f of folk) f.tick(dt);
    if (dragon) dragon.update(dt);
    updateArrows(dt); updateRocks(dt); updateOmens(dt); quakes.update(dt, shaken); wrath.update(dt, time); updateCrescents(dt); if (comboT > 0 && (comboT -= dt) <= 0) combo = 0;
    raising(dt); separate(); for (const p of players) p.quiet = mode === 'play' && !p.lifting && !(dragon && !dragon.dead) && !enemies.some(e => !e.dead && Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z) < 6.5);
    for (const f of [...players, ...enemies]) f.visual(f.dtN ?? dt); for (const f of folk) { f.visual(dt); if (f.lamp) f.lamp.update(dt, f.lit, time); }
    updateCorpses(dt); souls.update(dt, [...palms(), ...mouths()]); fires.update(dt, players); crows.update(dt, [...players, ...enemies]); if (crows.up) { SFX.wings(); if (Math.random() < 0.6) SFX.caw(rand(0.4, 1)); }
    for (const p of players) {
      p.tag.visible = players.length > 1 && !p.dead; p.tag.position.set(p.pos.x, 2.3 + ground(p.pos.x, p.pos.z), p.pos.z);
      // the ring at your feet is who you are, and how much guard you have left
      if (p.sheath && p.notoT >= 1.93 && p.click !== run.stage) { p.click = run.stage; SFX.home(); feel(p, 'tick'); } if (p.drawn) { p.drawn = false; SFX.out(); }
      const held9 = p.atk && p.atk.phase === 'w' && p.atk.hold > 0.1 ? Math.min(1, p.atk.hold / HOLD_T) : 0, n = p.down ? clamp(p.downT / DOWN_T, 0, 1) : held9 || p.guardP; p.ring.visible = !p.dead && (held9 > 0 || p.down || p.guarding || p.guardP < 0.98); p.ring.position.set(p.pos.x, 0.035, p.pos.z); p.ring.geometry.setDrawRange(0, Math.max(1, Math.round(36 * n)) * 6);
      p.twig.update(rdt, p, petalsMax(), VIEW.yaw, !p.dead && !p.down && run.phase !== 'travel');
      p.ring.scale.setScalar(p.down ? 1.9 - 0.5 * Math.min(1, (p.raiseT || 0) / 1.7) : 1); p.ring.material.opacity = p.down ? 0.6 + 0.3 * Math.sin(time * 7) : p.guarding || held9 ? 1 : 0.55;
    }
    for (const e of enemies) if (e.sign) e.sign.position.set(e.pos.x, 2.5 + ground(e.pos.x, e.pos.z) + Math.sin(time * 3) * 0.05, e.pos.z);
    if (players.some(alive) && mode === 'play') {
      if (gameMode === 'duel') { if (spawnT > 0 && (spawnT -= dt) <= 0 && !enemies.length) spawnDuel(); }
      else if (watchRun) watchUpdate(dt, rdt);
      else { runUpdate(dt); leave(dt); }
    }
    offering(dt); drawMarks(); drawEdges(); camFollow(FLASH.by ? rdt * 1.5 : dt); updateMarks(dt); edge(dt); updateHud(); $('fade').style.opacity = run.phase === 'travel' ? run.fade.toFixed(2) : 0;
  }
  shake *= Math.exp(-9 * rdt); flash *= Math.exp(-7 * rdt); punch *= Math.exp(-(slowT > 0 ? 0.8 : 3) * rdt);
  drama += ((slowT > 0 || FLASH.by || (players.length && players.every(p => p.dead)) ? 1 : 0) - drama) * (1 - Math.exp(-4 * rdt));
  if (window.__camO) { camPos.fromArray(window.__camO.p); camLook.fromArray(window.__camO.l); }
  jog.vx += (-jog.x * 320 - jog.vx * 26) * rdt; jog.vz += (-jog.z * 320 - jog.vz * 26) * rdt; jog.x += jog.vx * rdt; jog.z += jog.vz * rdt; camPos.x += jog.x; camPos.z += jog.z; camLook.x += jog.x * 0.5; camLook.z += jog.z * 0.5;
  if (crane > 0) crane = mode === 'play' ? Math.max(0, crane - rdt / (player && player.atk ? 0.7 : 2.9)) : 0; const lofty = crane ** 2 * (3 - 2 * crane); camPos.y += 9.5 * lofty; camLook.y += 6.2 * lofty;
  cam.position.copy(camPos).add(_w[1].set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(shake * (reduceMotion.matches ? 0.08 : 0.34)));
  cam.lookAt(camLook); cam.updateMatrixWorld(); camPos.y -= 9.5 * lofty; camLook.y -= 6.2 * lofty; camPos.x -= jog.x; camPos.z -= jog.z; camLook.x -= jog.x * 0.5; camLook.z -= jog.z * 0.5;
  lens.drama = drama; lens.flash = flash; paper += rdt; lens.paper = paper < 0.05 ? 0.35 + paper * 13 : paper < 0.17 ? 1 : Math.max(0, 1 - (paper - 0.17) / 0.34); lens.bars = mode === 'title' ? 0.06 : mode === 'over' ? 0 : drama * 0.05;
  if (mode === 'over' && !$('over').classList.contains('won')) { const u = clamp((overT - 0.7) / 1.5, 0, 1); lens.paper = Math.max(lens.paper, u * u * (3 - 2 * u)); aside(u, 0.07); lens.drama *= 1 - u; }      // you fell: it stays on paper
  wade(mode === 'title' && titleF ? [titleF, ...titleF.crowd] : dragon && !dragon.dead && dragon.head.position.y < 3.4 ? [...players, dragon.wake ||= { pos: dragon.head.position, S: 3.4 }, ...enemies] : [...players, ...enemies], dt);
  smallThings(dt, now / 1000, players, raining(), n => SFX[n]());
  breathe(rdt, dt, now / 1000, mode === 'title' ? camLook : centroid(), camPos.distanceTo(camLook), mode === 'title'); shoot(now / 1000);
}
setPhase(1, true); setView(0); setWeather({}, true);
renderBest(); setSound(soundOn);
setFov(innerWidth > 730 ? 40 : 56); opening(0); cam.position.copy(camPos); cam.lookAt(camLook); cam.updateMatrixWorld(); await warm(); setPicture(how); last = performance.now();
requestAnimationFrame(loop);
// a seam for the console and the tests: state out, and the few things worth calling by hand
window.__sange = { get s() { return { rocks, mode, gameMode, paused, players, enemies, corpses, run, panel, offers, held, watchRun, kills, combo, won, arrows, crescents, omens, quakes, wrath, dragon, spirits, view: VIEW }; }, start, take, giftOf, spawnPast, setPause, takeCard, pointCard, spawn: SPAWN, spawnOni, spawnArcher, spawnZombie, spawnSpear, spawnShinobi, spawnRonin, spawnBandit, harm, die, raise, wound, gainKi, bestow, BLESSINGS, V3, camera: { cam, get at() { return camLook; } } };
