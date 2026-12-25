// audio.js — every sound is worked out here; there is not one recording. Each sound
// is printed once into memory, in the first idle moments or when it is first wanted,
// and then played at slightly different speeds. score.js is the band.
//
// Silence is the instrument. The wind, the insects, the thing under the sand and the
// band all go through one gain (`duck`), so when it holds its breath everything does.
//
//   wind, grit, insects, the hunter, the band ─ duck ─ alive ─┐
//   things that happen (fx), the canyon they ring in ─ fxDuck ┼─ muffle ─ limiter ─ master
//   the man himself, and the radio (me) ──────────────────────┘
//
// alive  shuts by itself when the game stops calling update: a pause, a menu, a hidden tab
// muffle is the inside of a dredger
//
// Most calls take an `ear`: { d: metres away, pan: -1..1 }, or 0 for right here.
// What must be heard is loud between 180 and 1100 Hz: a phone has nothing below that.

import { createAudio } from '../../lib/audio.js';
import { createScore } from './score.js';
import { clamp, lerp, smooth } from './util.js';

const N = () => Math.random() * 2 - 1, TAU = 6.283185;
const NIGHT = { pumpline: 1, holdout: 1, title: 0.6, mother: 0.35 }, WIDE = { boneyard: 0.43, quarry: 0.47, mother: 0.38 };   // where the insects are crickets; where the canyon answers late
// what a throat does to the note that comes up it
const VOWEL = { oo: [230, 480, 1650], oh: [330, 640, 1800], ah: [560, 900, 1950], rr: [340, 980, 1500], ee: [240, 1500, 2300], mm: [190, 700, 1500], eh: [430, 1350, 2050] };

export function createSfx(save) {
  const A = createAudio({ volume: 1 }), ctx = A.ctx; const nil = new Proxy({ muted: true, mute() {}, music() {}, update() {} }, { get: (t, k) => (k in t ? t[k] : () => {}) }); if (!ctx) return nil;
  const sr = 24000 /* what is printed has nothing above 12 kHz: half the work and half the memory */, gain = (v = 1, to) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  const filter = (type, f, q, to) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; if (to) b.connect(to); return b; };

  // ── the desk ──
  const soft = ctx.createWaveShaper(), limit = ctx.createDynamicsCompressor(), muffle = filter('lowpass', 20000, 0.5, limit);
  { const c = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = i / 512 - 1, a = Math.abs(x); c[i] = Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.26 * Math.tanh((a - 0.7) / 0.26)); } soft.curve = c; }   // nothing gets past 0.96
  limit.threshold.value = -5; limit.knee.value = 4; limit.ratio.value = 10; limit.attack.value = 0.002; limit.release.value = 0.16; limit.connect(soft); const all = gain(1, A.master), bare = gain(1, A.master); soft.connect(all);   // `all` shuts for total quiet; `bare` is the one thing still heard in it
  const alive = gain(0, muffle), duck = gain(1, alive), fxDuck = gain(1, muffle), fx = gain(1, fxDuck), me = gain(1, muffle), bed = gain(1, duck), mus = gain(1, duck);
  const send = gain(1), verb = ctx.createConvolver(), wet = gain(0.5, fxDuck); send.connect(verb); verb.connect(wet); const air = gain(0, send);   // the band's way into the canyon: shuts when `alive` does
  const slap = gain(1), slapT = ctx.createDelay(1), slapF = filter('lowpass', 1500, 0.4), slapB = gain(0.3); slapT.delayTime.value = 0.24; slap.connect(slapT); slapT.connect(slapF); slapF.connect(fxDuck); slapF.connect(slapB); slapB.connect(slapT);
  const vol = () => { me.gain.value = bed.gain.value = save.sfx; fx.gain.value = 0.85 * save.sfx; mus.gain.value = save.music * 0.72; }; vol();

  // ── printing, a little at a time ──
  const jobs = []; let pumping = false;
  const pump = () => { if (!jobs.length) { pumping = false; return; } pumping = true; (window.requestIdleCallback || ((f) => setTimeout(f, 30)))(() => { const j = jobs.shift(); if (j) j(); pump(); }, { timeout: 500 }); };
  const later = (f) => { jobs.push(f); if (!pumping) { pumping = true; setTimeout(pump, 0); } };
  /** a band of noise or tone out of a signal: the usual two-pole filter, one sample at a time */
  const pole = (f, q) => { const S = { a1: 0, a2: 0, a3: 0, x: 0, y: 0, lp: 0, set(f, q) { const g = Math.tan(Math.PI * Math.min(f, sr * 0.45) / sr), k = 1 / q; S.a1 = 1 / (1 + g * (g + k)); S.a2 = g * S.a1; S.a3 = g * S.a2; S.k = k; }, run(v) { const w = v - S.y, b = S.a1 * S.x + S.a2 * w; S.lp = S.y + S.a2 * S.x + S.a3 * w; S.x = 2 * b - S.x; S.y = 2 * S.lp - S.y; return b * S.k; } }; S.set(f, q); return S; };
  const line = (p, u) => { let i = 0; while (i < p.length - 2 && u > p[i + 1][0]) i++; const [a, x] = p[i], [b, y] = p[Math.min(p.length - 1, i + 1)]; return b > a ? lerp(x, y, clamp((u - a) / (b - a), 0, 1)) : x; };
  const both = (x) => 1 - (1 - x) ** 2;   // a smoothing step worth two
  const rise = (t, a) => (t < a ? Math.sin(t / a * 1.5708) : 1);
  const ring = (parts, noise, cut) => () => { let lp = 0; cut = both(cut); return (t) => { let v = 0; for (const [f, a, dec] of parts) v += a * Math.sin(TAU * f * t) * Math.exp(-t * dec); lp += (N() - lp) * cut; return v + lp * noise * Math.exp(-t * 46); }; };
  /** loose grains: sand, gravel, splinters. each: how many a second, how high, how long, how loud over time */
  const grains = (d, { rate, f0, f1, len, env, wrap }) => { const n = d.length, m = Math.ceil(rate * n / sr); for (let j = 0; j < m; j++) { const at = Math.random() * n | 0, e = env ? env(at / sr) : 1; if (e < 0.01) continue; const f = f0 * (f1 / f0) ** Math.random(), L = len * (0.4 + Math.random()) * sr | 0, a = e * (0.25 + Math.random() ** 3), w = TAU * f / sr, ph = Math.random() * 6, c = 2 * Math.cos(w); let y = Math.sin(ph), z = Math.sin(ph - w); for (let i = 0; i < L; i++) { let k = at + i; if (k >= n) { if (!wrap) break; k -= n; } const u = 1 - i / L; d[k] += y * a * u * u * (i < 12 ? i / 12 : 1); const x = c * y - z; z = y; y = x; } } return d; };
  /** a throat. pitch, mouth and loudness are lines over 0..1; rough is the flutter in it, air is breath */
  const throat = ({ secs, pitch, mouth, env, rough = 0.5, air = 0.3, drive = 2.2, flut = 24 }) => () => {
    const F = [pole(300, 5), pole(900, 6), pole(2000, 6)]; let p1 = 0, p2 = 0, p3 = 0, f = 50, jit = 0, a = 0, fl = flut; const M = mouth.map(([u, v]) => [u, VOWEL[v]]);
    return (t, i) => { if (!(i & 15)) { const u = t / secs; let j = 0; while (j < M.length - 2 && u > M[j + 1][0]) j++; const x = M[j], y = M[Math.min(M.length - 1, j + 1)], k = y[0] > x[0] ? clamp((u - x[0]) / (y[0] - x[0]), 0, 1) : 0; for (let b = 0; b < 3; b++) F[b].set(lerp(x[1][b], y[1][b], k), 4.5 + b); jit += (N() * 0.14 - jit) * 0.12; f = line(pitch, u) * (1 + jit); fl = flut * (1 + jit * 3); a = line(env, u); }
      p1 += f / sr; if (p1 > 1) p1 -= 1; p2 += f * 1.503 / sr; if (p2 > 1) p2 -= 1; p3 += fl / sr; if (p3 > 1) p3 -= 1;
      const s = ((p1 * 2 - 1) + 0.55 * (p2 * 2 - 1)) * (1 - rough * (0.5 + 0.5 * Math.sin(p3 * TAU))) + N() * air * (0.35 + p1); return Math.tanh((F[0].run(s) * 1.1 + F[1].run(s) * 0.8 + F[2].run(s) * 0.45 + F[0].lp * 0.25) * drive) * a; };
  };
  // name: [how many different ones, seconds, how it goes, what happens to the row of numbers after]
  const IN = [[0, 0], [0.06, 1], [0.7, 0.85], [1, 0]], BANK = {
    stepS: [3, 0.2, (i) => { const b = pole(1250 + i * 160, 0.9); return (t) => (Math.sin(TAU * (118 * t + 1.1 * (1 - Math.exp(-t * 60)))) * 0.8 * Math.exp(-t * 38) + b.run(N()) * 1.5 * rise(t, 0.02) * Math.exp(-t * 22)); }, (d) => grains(d, { rate: 700, f0: 900, f1: 3600, len: 0.007, env: (t) => 0.5 * rise(t, 0.03) * Math.exp(-t * 16) })],
    stomp: [2, 0.42, (i) => (t) => Math.tanh((Math.sin(TAU * (66 * t + (1.9 + i * 0.2) * (1 - Math.exp(-t * 30)))) * Math.exp(-t * 19) + 0.9 * Math.sin(TAU * (228 + i * 16) * t) * Math.exp(-t * 20) + 0.4 * Math.sin(TAU * (437 + i * 23) * t) * Math.exp(-t * 30)) * 2)],
    stepR: [3, 0.13, (i) => ring([[320 + i * 45, 0.3, 70], [910 + i * 60, 0.22, 90]], 1.2, 0.5)()], stepW: [3, 0.26, (i) => ring([[142 + i * 17, 0.6, 26], [287 + i * 12, 0.4, 32], [610, 0.12, 50]], 1.0, 0.3)()], stepM: [2, 0.4, (i) => ring([[240 + i * 20, 0.3, 16], [610, 0.24, 18], [1130, 0.12, 24], [2090, 0.05, 32]], 0.8, 0.5)()],
    swish: [2, 0.3, () => { const b = pole(1900, 0.7); return (t) => b.run(N()) * Math.sin(Math.min(1, t / 0.3) * 3.1416) ** 1.5; }], jingle: [3, 0.34, (i) => ring([[1480 + i * 170, 0.3, 22], [2210 + i * 90, 0.22, 26], [370, 0.35, 34]], 0.5, 0.5)()],
    metal: [3, 1.5, (i) => ring([[172 + i * 13, 0.42, 5], [331 + i * 9, 0.30, 6.5], [523 + i * 21, 0.24, 8], [887, 0.15, 11], [1290 + i * 40, 0.10, 14], [2210, 0.05, 19]], 0.9, 0.5)()],
    wood: [3, 0.35, (i) => ring([[190 + i * 24, 0.6, 26], [402 + i * 31, 0.35, 34], [760, 0.15, 46]], 1.1, 0.3)()], rock: [3, 0.4, (i) => ring([[118 + i * 15, 0.6, 22], [231, 0.4, 30], [520, 0.15, 48]], 1.6, 0.3)()],
    sand: [2, 0.55, () => { const b = pole(620, 0.8); return (t) => b.run(N()) * 2 * Math.exp(-t * 11) + Math.sin(TAU * (58 * t + 1.3 * (1 - Math.exp(-t * 28)))) * 0.8 * Math.exp(-t * 14); }, (d) => grains(d, { rate: 900, f0: 700, f1: 3000, len: 0.008, env: (t) => 0.3 * Math.exp(-t * 7) })],
    hide: [2, 0.5, () => { const b = pole(260, 1.2); return (t) => b.run(N()) * 2.2 * Math.exp(-t * 14) + Math.sin(TAU * (70 * t + 0.9 * (1 - Math.exp(-t * 30)))) * 0.8 * Math.exp(-t * 13); }],
    crack: [3, 0.5, () => { let lp = 0; const cl = Array.from({ length: 6 }, () => [Math.random() * 0.14, 300 + Math.random() * 900]); return (t) => { lp += (N() - lp) * 0.75; let v = lp * Math.exp(-t * 30) * 0.8; for (const [c, f] of cl) if (t > c) v += Math.sin(TAU * f * (t - c)) * Math.exp(-(t - c) * 60) * 0.5 + N() * Math.exp(-(t - c) * 130) * 0.4; return v; }; }],
    boom: [2, 2.6, (k) => { const b = pole(800, 0.6), c = pole(300, 0.8); return (t, i) => { if (!(i & 31)) { b.set(180 + 3600 * Math.exp(-t * 7), 0.6); c.set(150 + 260 * Math.exp(-t * 2.5), 0.9); } const n = N(); return Math.tanh((b.run(n) * 4.2 * Math.exp(-t * 4.2) + c.run(n) * 5 * Math.exp(-t * 1.9) + Math.sin(TAU * (31 * t + (5.5 + k) * (1 - Math.exp(-t * 11)))) * 1.7 * Math.exp(-t * 3) + n * 1.6 * Math.exp(-t * 90)) * 1.3); }; }],
    debris: [2, 1.7, () => () => 0, (d) => { grains(d, { rate: 26, f0: 180, f1: 700, len: 0.05, env: (t) => rise(t, 0.25) * Math.exp(-t * 2) }); return grains(d, { rate: 420, f0: 900, f1: 3400, len: 0.008, env: (t) => 0.35 * rise(t, 0.3) * Math.exp(-t * 2.2) }); }],
    shot: [2, 1.0, () => { let a = 0; return (t) => { a += (N() - a) * both(Math.max(0.06, 0.8 * Math.exp(-t * 18))); return Math.tanh((a * 3.4 * Math.exp(-t * 9) + N() * 1.4 * Math.exp(-t * 90) + Math.sin(TAU * (70 * t + 4 * (1 - Math.exp(-t * 40)))) * 1.2 * Math.exp(-t * 16)) * 1.3); }; }],
    spray: [2, 1.6, () => { let a = 0; return (t) => { a += (N() - a) * both(0.16 + 0.2 * Math.exp(-t * 3)); return a * 2.4 * rise(t, 0.06) * Math.exp(-t * 2.6); }; }, (d) => grains(d, { rate: 700, f0: 900, f1: 3600, len: 0.007, env: (t) => 0.4 * Math.exp(-t * 2) })],
    ping: [2, 0.7, (i) => ring([[1900 + i * 420, 0.3, 9], [3120 + i * 300, 0.2, 12], [5200, 0.06, 17]], 0.6, 0.9)()], bell: [1, 3.4, () => ring([[262, 0.3, 1.0], [523, 0.5, 1.2], [627, 0.2, 1.6], [1046, 0.28, 1.7], [1567, 0.14, 2.8], [2093, 0.08, 3.6]], 0.6, 0.7)()],
    // the ground opens: a crack, a drop and a ton of sand thrown straight up
    tear: [2, 1.5, (k) => { const b = pole(900, 0.6), c = pole(420, 1); return (t, i) => { if (!(i & 31)) { b.set(500 + 3800 * Math.exp(-t * 5), 0.6); c.set(260 + 420 * Math.exp(-t * 4), 1.1); } const n = N(); return Math.tanh((b.run(n) * 3.6 * Math.exp(-t * 3.6) + c.run(n) * 3.6 * Math.exp(-t * 3) + Math.sin(TAU * (38 * t + (4.2 + k * 0.4) * (1 - Math.exp(-t * 13)))) * 2 * Math.exp(-t * 3.4) + n * 1.8 * Math.exp(-t * 70)) * 1.5); }; }],
    pour: [2, 2.1, () => { const b = pole(1500, 0.5), c = pole(330, 0.9); return (t) => { const e = rise(t, 0.22) * Math.exp(-t * 1.7), n = N(); return (b.run(n) * 1.1 + c.run(n) * 1.5) * e; }; }, (d) => grains(d, { rate: 1900, f0: 700, f1: 3200, len: 0.009, env: (t) => 0.5 * rise(t, 0.2) * Math.exp(-t * 1.3) })],
    trickle: [2, 1.6, () => () => 0, (d) => grains(d, { rate: 95, f0: 1500, f1: 4200, len: 0.006, env: (t) => rise(t, 0.05) * Math.exp(-t * 0.9) })],
    under: [2, 0.8, (k) => { const b = pole(200, 1.4); let p = 0; return (t, i) => { const u = t / 0.8; if (!(i & 15)) b.set(140 + 900 * u * u, 1.4); p += (34 + 74 * u * u + k * 4) / sr; if (p > 1) p -= 1; return Math.tanh((b.run(N() + p * 2 - 1) * 2 + 0.5 * Math.sin(TAU * p)) * 2) * u * u * (u > 0.96 ? (1 - u) * 25 : 1); }; }],
    // what it says. It is greedy, easily fooled, and cannot hide how it feels
    roar: [3, 1.9, (i) => throat({ secs: 1.9, pitch: [[0, 58], [0.18, 112 + i * 9], [0.5, 92], [1, 38]], mouth: [[0, 'oh'], [0.16, 'ah'], [0.55, 'ah'], [1, 'oo']], env: [[0, 0], [0.04, 1], [0.6, 0.9], [1, 0]], rough: 0.62, air: 0.5, drive: 4, flut: 27 })()],
    hunts: [2, 0.8, (i) => throat({ secs: 0.8, pitch: [[0, 70], [0.3, 132 + i * 12], [1, 58]], mouth: [[0, 'rr'], [0.4, 'ah'], [1, 'oh']], env: [[0, 0], [0.08, 1], [0.5, 0.8], [1, 0]], rough: 0.75, air: 0.4, drive: 3.4, flut: 31 })()],
    asks: [2, 0.85, (i) => throat({ secs: 0.85, pitch: [[0, 74], [0.35, 66], [0.55, 80], [1, 128 + i * 14]], mouth: [[0, 'mm'], [0.5, 'oh'], [1, 'ee']], env: [[0, 0], [0.12, 0.8], [0.36, 0.25], [0.6, 1], [1, 0]], rough: 0.4, air: 0.2, drive: 2.4, flut: 19 })()],
    sulks: [2, 1.5, (i) => throat({ secs: 1.5, pitch: [[0, 108 + i * 8], [0.25, 96], [0.5, 78], [0.7, 84], [1, 44]], mouth: [[0, 'oh'], [0.3, 'rr'], [0.6, 'oo'], [1, 'mm']], env: [[0, 0], [0.08, 1], [0.45, 0.5], [0.6, 0.85], [1, 0]], rough: 0.5, air: 0.25, drive: 2.2, flut: 14 })()],
    hums: [2, 1.6, (i) => throat({ secs: 1.6, pitch: [[0, 48 + i * 5], [0.4, 56], [1, 44]], mouth: [[0, 'mm'], [0.5, 'oo'], [1, 'mm']], env: [[0, 0], [0.2, 1], [0.7, 0.7], [1, 0]], rough: 0.85, air: 0.15, drive: 2.2, flut: 17 })()],
    snarl: [3, 0.6, (i) => throat({ secs: 0.6, pitch: [[0, 84 + i * 10], [0.4, 100 - i * 6], [1, 62]], mouth: [[0, 'rr'], [0.5, i ? 'oh' : 'eh'], [1, 'rr']], env: [[0, 0], [0.15, 1], [0.6, 0.6], [1, 0]], rough: 0.8, air: 0.45, drive: 3, flut: 34 })()],
    hurts: [2, 1.15, (i) => throat({ secs: 1.15, pitch: [[0, 160], [0.12, 268 + i * 24], [0.4, 214], [0.55, 240], [1, 92]], mouth: [[0, 'ah'], [0.3, 'ee'], [0.7, 'eh'], [1, 'oh']], env: [[0, 0], [0.03, 1], [0.6, 0.8], [1, 0]], rough: 0.5, air: 0.4, drive: 3.2, flut: 38 })()],
    dies: [1, 3.2, () => throat({ secs: 3.2, pitch: [[0, 190], [0.1, 230], [0.25, 150], [0.4, 172], [0.7, 74], [1, 26]], mouth: [[0, 'ee'], [0.2, 'ah'], [0.5, 'oh'], [0.8, 'rr'], [1, 'oo']], env: [[0, 0], [0.02, 1], [0.5, 0.9], [1, 0]], rough: 0.6, air: 0.4, drive: 3, flut: 21 })()],
    burp: [2, 1.0, (i) => throat({ secs: 1.0, pitch: [[0, 62], [0.2, 94 + i * 10], [0.55, 74], [0.75, 88], [1, 54]], mouth: [[0, 'oo'], [0.25, 'ah'], [0.6, 'eh'], [1, 'oh']], env: [[0, 0], [0.05, 1], [0.7, 0.95], [1, 0]], rough: 1, air: 0.1, drive: 3.4, flut: 36 + i * 7 })()],
    gulp: [2, 0.62, () => { const b = pole(400, 7), c = pole(700, 9); return (t, i) => { if (!(i & 15)) { b.set(t < 0.24 ? 560 - 1500 * t : 190 + 700 * Math.max(0, t - 0.3), 7); c.set(t < 0.24 ? 900 - 2100 * t : 330 + 900 * Math.max(0, t - 0.3), 8); } const e = t < 0.24 ? rise(t, 0.02) * Math.exp(-t * 7) : 0.9 * rise(t - 0.24, 0.05) * Math.exp(-(t - 0.24) * 9), n = N() + (Math.random() < 0.012 ? 9 : 0); return Math.tanh((b.run(n) * 4 + c.run(n) * 2.2) * e * 1.6); }; }],
    // the man
    inn: [2, 0.62, (i) => { const a = pole(900 + i * 90, 1.6), b = pole(2300, 1.8); return (t) => { const n = N(), u = t / 0.62; return (a.run(n) + b.run(n) * 0.7) * u ** 0.7 * line(IN, u); }; }], ex: [2, 0.6, (i) => { const a = pole(560 + i * 60, 1.6), b = pole(1450, 1.8); return (t) => { const n = N(), u = t / 0.6; return (a.run(n) + b.run(n) * 0.5) * (1 - u) ** 1.3 * rise(t, 0.03); }; }],
    heart: [1, 0.42, () => (t) => { const one = (s, f, a) => (t > s ? a * Math.tanh(2.2 * (Math.sin(TAU * f * (t - s)) * Math.exp(-(t - s) * 20) + 0.45 * Math.sin(TAU * f * 3.1 * (t - s)) * Math.exp(-(t - s) * 30))) * rise(t - s, 0.006) : 0); return one(0, 62, 1) + one(0.19, 78, 0.6); }],
    // things that shake before anything can be seen
    rattle: [3, 0.75, () => () => 0, (d) => { for (let k = 0; k < 9; k++) { const at = (k * 0.075 + Math.random() * 0.03) * sr | 0, f = 260 + Math.random() * 260, a = 1 - k * 0.09; for (let i = 0; i < 2600 && at + i < d.length; i++) { const t = i / sr; d[at + i] += a * (Math.sin(TAU * f * t) * Math.exp(-t * 60) + 0.5 * Math.sin(TAU * f * 3.7 * t) * Math.exp(-t * 85) + 0.4 * N() * Math.exp(-t * 300)); } } return d; }],
    scratch: [2, 0.07, () => { const b = pole(2300, 2.2); return (t) => b.run(N()) * Math.sin(Math.min(1, t / 0.07) * 3.1416) * (0.6 + 0.4 * Math.sin(t * 1900)); }],
  }, LOOPS = {
    // the earth being torn: gravel, in lumps, three to a loop, so its speed is its gait
    gravel: [3, (d) => { const lump = (t) => 0.32 + 0.68 * (0.5 - 0.5 * Math.cos(TAU * t)) ** 2; grains(d, { rate: 230, f0: 170, f1: 620, len: 0.045, env: lump, wrap: true }); grains(d, { rate: 520, f0: 500, f1: 1500, len: 0.014, env: (t) => 0.55 * lump(t + 0.12), wrap: true }); for (let i = 0; i < d.length; i++) d[i] = Math.tanh(d[i] * 1.1); return d; }],
    brown: [3, (d) => { let l = 0; const n = d.length, m = sr * 0.25 | 0, next = () => (l = (l + 0.04 * N()) / 1.04); for (let i = 0; i < 4000; i++) next(); for (let i = 0; i < n; i++) d[i] = next(); for (let i = 0; i < m; i++) { const k = i / m; d[i] = d[i] * Math.sqrt(k) + next() * Math.sqrt(1 - k); } return d; }], white: [2, (d) => { for (let i = 0; i < d.length; i++) d[i] = N() * 0.7; return d; }],
    cicada: [6, (d) => { const b = pole(3300, 16); for (let i = 0; i < d.length; i++) { const t = i / sr, e = Math.max(0, Math.sin(TAU * t / 6)) ** 2 * 0.6 + Math.max(0, Math.sin(TAU * (t / 3 + 0.4))) ** 6 * 0.4; d[i] = b.run(N()) * (0.5 + 0.5 * Math.sin(TAU * 118 * t)) * e; } return d; }],
    cricket: [6, (d) => { const chirp = (at, f, a) => { for (let p = 0; p < 4; p++) for (let i = 0, m = sr * 0.018 | 0; i < m; i++) d[((at + p * 0.034) * sr + i | 0) % d.length] += Math.sin(TAU * f * i / sr) * Math.sin(3.1416 * i / m) * a * (0.6 + p * 0.13); }; for (let k = 0; k < 8; k++) chirp(k * 0.75 + 0.05 * Math.random(), 2900, k % 5 === 4 ? 0 : 0.8); for (let k = 0; k < 5; k++) chirp(0.4 + k * 1.2, 3450, 0.35); return d; }],
  };
  const top = (d, to = 0.95) => { let p = 1e-6; for (const v of d) { const a = v < 0 ? -v : v; if (a > p) p = a; } const k = to / p; for (let i = 0; i < d.length; i++) d[i] *= k; return d; };
  const kept = {};
  function printed(name, i) { const K = (kept[name] = kept[name] || []); if (K[i]) return K[i]; const [, secs, f, after] = BANK[name], n = Math.ceil(sr * secs), b = ctx.createBuffer(1, n, sr); let d = b.getChannelData(0); const s = f(i); for (let j = 0; j < n; j++) d[j] = s(j / sr, j); if (after) after(d); top(d); for (let j = 0, m = Math.min(n, 0.012 * sr | 0); j < m; j++) d[n - 1 - j] *= j / m; return (K[i] = b); }
  const looped = (name) => { if (!kept[name]) { const [secs, f] = LOOPS[name], b = ctx.createBuffer(1, sr * secs, sr); top(f(b.getChannelData(0)), 0.9); kept[name] = b; } return kept[name]; };
  for (const k of ['gravel', 'brown', 'white']) later(() => looped(k)); for (const k in BANK) for (let i = 0; i < BANK[k][0]; i++) later(() => printed(k, i));
  later(() => { const hz = ctx.sampleRate, n = hz * 2.2 | 0, b = ctx.createBuffer(2, n, hz); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { const t = i / hz, e = Math.exp(-t * 2.4) * (t < 0.05 ? t / 0.05 : 1) + 0.35 * Math.exp(-(((t - 0.34) / 0.05) ** 2)) + 0.2 * Math.exp(-(((t - 0.71) / 0.07) ** 2)); lp += (N() - lp) * Math.max(0.08, 0.55 - t * 0.3); d[i] = lp * e * 0.5; } } verb.buffer = b; });

  // ── playing one ──
  const last = {}, live = new Set(), MOST = 22;
  const lev = (e, k) => (e && e.d ? 1 / (1 + (e.d / k) ** 2) : 1), far = (e) => (e && e.d > 14 ? (e.d - 14) / 340 : 0);
  /** how loud, how far it carries, how fast, how much canyon · slap: the far wall answers · late: seconds from now
   *  low: no higher than this · bus · which: that one and no other */
  function play(name, e, { v = 1, k = 24, rate = 1, echo = 0.25, gap = 0.03, low = 0, late = 0, bus = fx, answer = 0, which, vary = 0.07 } = {}) {
    if (ctx.state !== 'running') return; const now = ctx.currentTime; if (last[name] && now - last[name] < gap) return; const g0 = v * lev(e, k); if (g0 < 0.012 || (live.size >= MOST && g0 < 0.5)) return; last[name] = now;
    const s = ctx.createBufferSource(), g = gain(g0), d = e && e.d ? e.d : 0, at = now + late; s.buffer = printed(name, which ?? (Math.random() * BANK[name][0]) | 0); s.playbackRate.value = rate * (1 - vary + Math.random() * 2 * vary); let n = s, o = g; const cut = Math.min(low || 16000, d > 14 ? clamp(15000 * Math.exp(-(d - 14) / 45), 700, 15000) : 16000); if (cut < 15000) { n = filter('lowpass', cut, 0.4); s.connect(n); }
    n.connect(g); if (e && e.pan && ctx.createStereoPanner) { o = ctx.createStereoPanner(); o.pan.value = clamp(e.pan, -0.85, 0.85); g.connect(o); } o.connect(bus); const sends = []; if (echo) { const w = gain(echo * (1 + Math.min(d, 60) / 60), send); o.connect(w); sends.push(w); } if (answer) { const w = gain(answer, slap); o.connect(w); sends.push(w); }
    const V = { s, g, at }; live.add(V); s.onended = () => { live.delete(V); o.disconnect(); for (const w of sends) w.disconnect(); }; s.start(at); return V;
  }
  /** stop what is sounding and forget what was going to */
  function quell(tc = 0.05) { const t = ctx.currentTime; for (const V of live) { V.g.gain.setTargetAtTime(0, t, tc); try { V.s.stop(Math.max(t, V.at) + tc * 6); } catch { /* it is over */ } } }
  function tone({ f = 200, to = null, t = 0.2, type = 'sine', v = 0.2, at = 0, a = 0.005, echo = 0, bus = fx, lp = 0, wob = 0 }) { if (ctx.state !== 'running' || v < 0.003) return; const w = ctx.currentTime + at, o = ctx.createOscillator(), g = gain(0); o.type = type; o.frequency.setValueAtTime(f, w); if (to) o.frequency.exponentialRampToValueAtTime(Math.max(1, to), w + t); if (wob) { const l = ctx.createOscillator(), lg = gain(f * 0.12); l.frequency.value = wob; l.connect(lg).connect(o.frequency); l.start(w); l.stop(w + t); } g.gain.setValueAtTime(0, w); g.gain.linearRampToValueAtTime(v, w + a); g.gain.exponentialRampToValueAtTime(0.0001, w + t); let n = o; if (lp) { n = filter('lowpass', lp, 0.7); o.connect(n); } n.connect(g).connect(bus); if (echo) g.connect(gain(echo, send)); o.start(w); o.stop(w + t + 0.05); }
  const band = createScore({ ctx, sr, out: mus, send: air, later });

  // ── what never stops: made once, and only turned up and down ──
  let net = null;
  function weave() {
    const src = (name) => { const s = ctx.createBufferSource(); s.buffer = looped(name); s.loop = true; s.start(0, Math.random()); return s; }, brown = src('brown'), white = src('white'), grav = src('gravel');
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : gain(1), back = filter('lowpass', 16000, 0.5, pan); pan.connect(duck); net = { pan, back, grav, set: new Map() }; const hung = gain(1, back);
    net.wind = gain(0, bed); net.windF = filter('bandpass', 420, 0.6, net.wind); net.moan = gain(0, bed); net.moanF = filter('bandpass', 700, 9, net.moan); net.grit = gain(0, bed); const gritF = filter('highpass', 4200, 0.4, net.grit); brown.connect(net.windF); white.connect(net.moanF); white.connect(gritF);
    net.hiss = gain(0, hung); net.hissF = filter('bandpass', 1700, 0.7, net.hiss); net.grind = gain(0, hung); net.low = gain(0, hung); net.lowF = filter('lowpass', 80, 1, net.low); white.connect(net.hissF); grav.connect(net.grind); brown.connect(net.lowF); net.bugs = gain(0, bed);
  }
  /** move a control, but only when it has somewhere to go */
  const to = (p, v, tc) => { const was = net.set.get(p); if (was !== undefined && Math.abs(v - was) <= Math.abs(was) * 0.015 + 1e-5) return; net.set.set(p, v); p.setTargetAtTime(v, ctx.currentTime, tc); };

  // ── what the ear remembers from one moment to the next ──
  const Q = { chapter: '', state: '', was: 'none', aliveT: 0, tell: null, hush: 0, after: 0, near: 0, effort: 0, breathT: 1, out: false, heartT: 0, needle: 1, bugs: 0, said: -9, mood: -9, fed: -9, up: 0, hunted: 0, long: 0, dead: '', dying: 0, step: 0, d: 999, pan: 0, held: false, low: 16000 };
  const voice = (name, o = {}, gap = 2.6) => { const t = ctx.currentTime; if (t - Q.said < gap) return; Q.said = t; play(name, { d: Q.d, pan: Q.pan }, { v: 0.62, k: 26, echo: 0.5, low: 1900, rate: Q.pitch, ...o }); };

  const S = {
    ctx, get muted() { return A.muted; }, mute(on) { A.mute(on); }, volumes: vol, still(on, secs = 0.3) { const t = ctx.currentTime; all.gain.cancelScheduledValues(t); all.gain.setValueAtTime(all.gain.value, t); all.gain.linearRampToValueAtTime(on ? 0 : 1, t + secs); }, get silent() { return all.gain.value < 0.001; },
    /** a tape recorder letting go of its button */ clack() { play('stepM', 0, { v: 0.5 * save.sfx, rate: 1.9, echo: 0, gap: 0, bus: bare }); play('stepW', 0, { v: 0.7 * save.sfx, rate: 1.5, late: 0.05, echo: 0, gap: 0, bus: bare }); },
    /** one small stone on another */ tok(k = 1) { play('rock', 0, { v: 0.5 * k * save.sfx, rate: 2.3 + (1 - k) * 0.5, echo: 0, gap: 0, bus: bare }); },
    /** print everything now instead of when there is time (tests) */
    warm() { while (jobs.length) jobs.shift()(); }, live: () => live.size,
    /** every frame: wind 0..1, how close the nearest dredger is 0..1, how much trouble 0..1, and
     *  ear: { threat, yaw, x, z, live, state, sand, speed, noise, chapter } — see G.threat in main.js */
    update(gust, near, danger, dt, ear) {
      if (ctx.state !== 'running' || !ear) return; const t = ctx.currentTime, T = ear.threat, w = T.w, act = w && w.act, d = T.d; if (!net) weave();
      if (ear.chapter !== Q.chapter) { Q.chapter = ear.chapter; S.carrier(0); S.stuck(0, 0, 0); band.chapter(ear.chapter, S.key || 40); slapT.delayTime.value = WIDE[ear.chapter] || 0.24; const kind = NIGHT[ear.chapter] ? 'cricket' : 'cicada'; later(() => { if (net.kind === kind) return; if (net.bug) net.bug.stop(); net.kind = kind; net.bug = ctx.createBufferSource(); net.bug.buffer = looped(kind); net.bug.loop = true; net.bug.connect(net.bugs); net.bug.start(); }); Q.bugs = 0; Q.effort = 0; Q.after = 0; Q.tell = null; Q.was = 'none'; }
      if (t > Q.aliveT) { Q.aliveT = t + 0.15; for (const g of [alive.gain, air.gain]) { g.cancelScheduledValues(t); g.setTargetAtTime(1, t, 0.05); g.setTargetAtTime(0, t + 0.55, 0.1); } }
      const play_ = ear.state === 'play', gone = ear.state === 'dead', size = w ? w.size || 1 : 1; Q.pitch = clamp(1 / Math.sqrt(size), 0.42, 1.5); Q.d = d; const ang = ear.yaw - T.bearing, front = Math.cos(ang); Q.pan = w ? Math.sin(ang) * clamp(d / 3, 0, 1) : 0;
      if (Q.state !== ear.state) { if (play_) { muffle.frequency.cancelScheduledValues(t); muffle.frequency.setTargetAtTime(20000, t, 0.03); if (Q.state === 'dead' || Q.state === 'wait') { quell(); Q.effort = 0.3; Q.after = 0; Q.tell = null; } } Q.state = ear.state; Q.dying = 0; }

      // it holds its breath, and so does everything. If nobody says when, the first part of every tell is silent
      if (Q.tell) { Q.tell.t += dt; if (!Q.tell.rose && Q.tell.t > 0.34 && T.hush < 0.5) { Q.tell.rose = true; const left = T.state === 'tell' && T.t < 3 ? clamp(T.t, 0.12, 1.1) : 0.45; play('under', Q.tell.e, { v: 0.15, k: 26, rate: 0.8 / left, vary: 0, echo: 0.1, gap: 0.1 }); } if (Q.tell.t > 1.6) Q.tell = null; }
      const held = Math.max(T.state === 'up' ? 0 : T.hush, Q.tell && !Q.tell.rose ? clamp(1.5 - Q.tell.e.d / 32, 0, 1) : 0) * (play_ || ear.state === 'title' ? 1 : 0); Q.hush = held; const rising = Q.tell && Q.tell.rose && Q.tell.e.d < 34 && T.state === 'tell';   // still low while it comes up, so the strike has somewhere to come from
      if (held > 0.5 && !Q.held) { play('trickle', 0, { v: 0.045, echo: 0, bus: me, gap: 0.4 }); if (play_ && Q.near > 0.3) { play('inn', 0, { v: 0.045, rate: 1.5, echo: 0, bus: me, gap: 0.2 }); Q.breathT = 0.9; } } Q.held = held > 0.5;
      to(duck.gain, (1 - 0.985 * held) * (rising ? 0.35 : 1), held > 0.5 ? 0.02 : 0.10); to(fxDuck.gain, 1 - 0.88 * held, held > 0.5 ? 0.02 : 0.008);

      // how it moves, and where: gravel for a phone, a rumble for everybody else, and the hiss of sand running off its back
      const chase = act && act.type === 'chase', up = T.state === 'up' && !chase; Q.up = T.state === 'up' ? Q.up + dt : 0; const there = w && T.state !== 'none' && T.state !== 'taken' && (!up || Q.up > 2.2) && !(Q.after > 1.6), go = w ? clamp((w.speed || 0) / 9, 0.12, 1.25) : 0;
      const kind = T.state === 'hunt' || T.state === 'tell' || chase ? 1 : T.state === 'curious' ? 0.72 : 0.5, L = there ? kind * (0.3 + 0.7 * Math.min(1, go * 1.2)) * clamp(size, 0.6, 1.7) ** 0.4 / (1 + (Math.max(0, d - 3 * size) / 15) ** 1.6) * lerp(1, 0.62, smooth(6, 22, Q.long)) : 0; Q.long = there && kind === 1 ? Q.long + dt : Math.max(0, Q.long - dt * 3);   // a long chase settles, so the strike still stands out of it
      Q.near += (clamp(1 - d / 40, 0, 1) * (there ? 1 : 0.4) - Q.near) * Math.min(1, dt * 4); to(net.grind.gain, L * 0.42, 0.08); to(net.hiss.gain, L * 0.17 * go, 0.08); to(net.low.gain, L * 0.55, 0.1); to(net.grav.playbackRate, clamp((0.62 + 0.62 * go) * Math.sqrt(Q.pitch), 0.4, 1.6), 0.15); to(net.hissF.frequency, 1100 + 1500 * go, 0.15); to(net.lowF.frequency, 58 + 60 * go * Q.pitch, 0.15);
      to(net.back.frequency, clamp(Math.max(700, 9000 * Math.exp(-d / 40)) * (front > 0 ? 1 : 1 + front * 0.72), 420, 16000), 0.08); if (net.pan.pan) to(net.pan.pan, clamp(Q.pan * 0.92, -0.92, 0.92), 0.05);

      // the desert. Insects know first; then the wind drops; a gust is worth hearing whatever is near, because it hides him
      Q.after = Math.max(0, Q.after - dt); const close = T.onYou || T.state === 'tell' ? smooth(12, 40, d) : there ? smooth(4, 30, d) * 0.5 + 0.5 : 1, calm = clamp(Q.after > 0 ? 0.12 : lerp(lerp(0.1, 1, close), 1, 0.7 * smooth(0.55, 0.85, gust)), 0, 1), slow = calm < (Q.calm ?? 1) ? 0.17 : 1.1; Q.calm = calm;
      to(net.wind.gain, (0.10 + 0.42 * gust) * calm * (0.8 + 0.2 * Math.sin(t * 0.43) * Math.sin(t * 0.171 + 1)), slow); to(net.windF.frequency, 330 + 560 * gust + 70 * Math.sin(t * 0.29), 0.6); to(net.moan.gain, (0.012 + 0.10 * gust * gust) * calm, slow); to(net.moanF.frequency, 560 + 420 * gust + 90 * Math.sin(t * 0.37) + 60 * Math.sin(t * 0.91), 0.4); to(net.grit.gain, (0.003 + 0.030 * gust) * calm, slow);
      const bugs = !w || d > 40 ? 1 : 0; Q.bugs = bugs ? Math.min(1, Q.bugs + dt / 7) : 0; to(net.bugs.gain, 0.016 * Math.max(0, Q.bugs * 2 - 1) * (1 - gust * 0.6) * (Q.chapter === 'mother' ? 0.4 : 1), bugs ? 0.5 : 0.09);

      // what it says about it
      if (play_ && w && Q.was !== T.state) {
        const from = Q.was; if (T.state === 'curious' && from === 'patrol' && t - Q.mood > 5) { Q.mood = t; voice('asks', { v: 1, k: 34, late: 0.1 }); } else if (T.state === 'hunt' && (from === 'patrol' || from === 'curious') && t - Q.mood > 2) { Q.mood = t; voice('hunts', { v: 0.75, answer: 0.25 }, 0.8); }
        else if (from === 'up' && ear.live) { if (Q.hunted && d < 11) { S.gasp(0.9); Q.effort = 1; } if (t - Q.fed > 3 && d < 46) { Q.said = -9; voice('sulks', { v: 0.72, late: 0.5 }); } } }
      if (T.state !== 'taken') Q.was = T.state; if (T.state !== 'up') Q.hunted = T.onYou; if (play_ && there && held < 0.1 && Q.after <= 0) { if (T.state === 'hunt' || chase) { if (Math.random() < dt * 0.5) voice('snarl', { v: 0.55 }, 2.4); } else if (T.state === 'patrol' && d < 55 && Math.random() < dt * 0.12) voice('hums', { v: 0.4 }, 9); }

      // the man: breath from work and from fear, held when it holds its own; his heart when he stands still and it is close
      const run = ear.speed > 3.6 ? 1 : 0; Q.effort = clamp(Q.effort + dt * (play_ ? run * 0.13 + (T.onYou ? 0.05 : 0) - 0.075 : -0.4), 0, 1);
      if (play_ && ear.live) { if (held > 0.5) Q.breathT = Math.max(Q.breathT, 0.5); else if ((Q.breathT -= dt) <= 0) { const e = Q.effort; Q.out = !Q.out; Q.breathT = (Q.out ? 1.05 : 0.95) * lerp(1.5, 0.36, e); if (e > 0.28) play(Q.out ? 'ex' : 'inn', 0, { v: 0.03 + 0.13 * e * e, rate: 0.85 + 0.5 * e, echo: 0, bus: me, gap: 0.1 }); }
        const fear = T.onYou || T.state === 'curious' ? clamp(1 - d / 24, 0, 1) * (ear.speed < 2.4 ? 1 : 0.25) : 0; if (fear > 0.12 || held > 0.5) { if ((Q.heartT -= dt) <= 0) { Q.heartT = lerp(0.85, 0.46, Math.max(fear, held)); play('heart', 0, { v: 0.07 + 0.20 * Math.max(fear, held * 0.4), echo: 0, bus: me, vary: 0.02, gap: 0.2 }); } } else Q.heartT = 0;
        // the needle scratches faster the nearer it is, so one small speaker can tell far from near. It stops when everything stops
        if (there && held < 0.1 && T.state !== 'patrol' && d < 60) { if ((Q.needle -= dt) <= 0) { Q.needle = 0.10 + 0.9 * clamp(d / 45, 0, 1) ** 1.3; play('scratch', 0, { v: 0.05, echo: 0, bus: me, vary: 0.15 }); } } else Q.needle = 0.3; }

      // the end of him. Swallowed: it goes dull, his heart, then it is pleased with itself and the band shrugs
      if (gone && !Q.dying) { Q.dying = 1; band.quiet(6); if (T.state === 'taken') { band.hold(2.6); play('gulp', 0, { v: 0.8, rate: 0.72, bus: me, echo: 0.2, gap: 0 }); muffle.frequency.setTargetAtTime(260, t + 0.12, 0.07); muffle.frequency.setTargetAtTime(20000, t + 1.15, 0.05); [0.4, 0.78, 1.08].forEach((s) => play('heart', 0, { v: 0.8, late: s, bus: me, echo: 0, gap: 0 })); play('gulp', 0, { v: 0.9, rate: 0.55, late: 0.6, bus: me, echo: 0, gap: 0 }); play('burp', 0, { v: 0.95, rate: Q.pitch * 0.95, late: 1.24, bus: me, echo: 0.5, answer: 0.3, gap: 0 }); Q.after = 3; } else Q.dead = 'dead'; }
      if (gone && T.state === 'taken') { if (Q.dying === 1) { Q.dying += dt; } else if (Q.dying < 9) { Q.dying += dt; if (Q.dying > 2.95) { Q.dying = 9; band.sting('dead'); } } } else if (Q.dead) { band.sting(Q.dead); Q.dead = ''; }

      // the band
      const hunt = T.state === 'hunt' || T.state === 'tell' || T.state === 'up', want = !(play_ || gone) || gone ? 0 : chase ? 1 : hunt && T.onYou ? 0.66 + 0.34 * clamp(1.15 - d / 30, 0, 1) : hunt && d < 90 ? 0.52 : T.state === 'curious' ? 0.33 : 0; void danger; void near;
      if (want) { Q.wantT = Math.max(Q.wantT || 0, 0) + dt; Q.keep = Math.max(want, (Q.keep || 0) - dt * 0.2); Q.rest = 2.2; } else { Q.rest = (Q.rest || 0) - dt; Q.wantT = 0; if (Q.rest <= 0 || !play_) Q.keep = 0; } band.update(t, Q.keep || 0, (play_ && (!w || d > 42)) || ear.state === 'title', dt);
    },
    music(on, key = 40) { S.key = key; quell(); if (!on) band.stop(); else Q.chapter = ''; }, hushMusic(s) { band.quiet(s); band.hold(s); },
    /** everything off, at once */
    hush() { quell(0.02); band.stop(); for (const g of [alive.gain, air.gain]) { g.cancelScheduledValues(ctx.currentTime); g.setTargetAtTime(0, ctx.currentTime, 0.02); } Q.aliveT = 0; },
    /** a boot. v: 1 a run, 0.6 a walk, 0.35 a creep. A run on sand is a drum, and it rings in the canyon: he should hear himself being heard */
    step(surface, v = 1) { const run = v > 0.9, q = v ** 1.75 * (Q.hush > 0.5 ? 0.2 : 1), e = { d: 0, pan: (Q.step ^= 1) ? 0.1 : -0.1 }; play(surface === 'sand' ? 'stepS' : surface === 'wood' ? 'stepW' : surface === 'metal' ? 'stepM' : surface === 'quick' ? 'gulp' : 'stepR', e, { v: (surface === 'sand' ? 0.40 : surface === 'metal' ? 0.32 : surface === 'wood' ? 0.55 : surface === 'quick' ? 0.24 : 0.42) * q, echo: 0.04 * v, rate: surface === 'quick' ? 1.4 : 1, bus: me }); if (run) { if (surface === 'sand') play('stomp', e, { v: 0.17 * (Q.hush > 0.5 ? 0.12 : 1), echo: 0.25, bus: me }); if (Math.random() < 0.55) play('jingle', e, { v: 0.05, echo: 0.05, bus: me, gap: 0.2 }); if (Q.step) S.cloth(0.5); } },
    land(surface, k) { play(surface === 'sand' || surface === 'quick' ? 'sand' : surface === 'wood' ? 'wood' : surface === 'metal' ? 'metal' : 'rock', 0, { v: 0.4 + 0.5 * k, echo: 0.1, rate: 0.9 }); play('stomp', 0, { v: 0.25 + 0.5 * k, rate: 0.85, echo: 0.2 }); play('jingle', 0, { v: 0.10 + 0.08 * k, echo: 0.05, bus: me }); if (k > 0.45) play('ex', 0, { v: 0.22, rate: 1.5, echo: 0, bus: me, late: 0.02 }); },
    jump() { play('stepS', 0, { v: 0.3, rate: 0.7, echo: 0, bus: me }); S.cloth(0.8); play('ex', 0, { v: 0.09, rate: 1.7, echo: 0, bus: me }); }, vault() { play('wood', 0, { v: 0.6, rate: 0.7 }); play('swish', 0, { v: 0.4, rate: 0.6 }); tone({ f: 160, to: 420, t: 0.30, type: 'triangle', v: 0.10, echo: 0.3 }); }, climb() { play('stepR', 0, { v: 0.4, rate: 0.7 }); S.cloth(0.8); play('ex', 0, { v: 0.12, rate: 1.2, echo: 0, bus: me }); }, grab(s) { play(s === 'metal' ? 'stepM' : 'stepW', 0, { v: 0.4, echo: 0.05 }); }, toss() { play('swish', 0, { v: 0.5, rate: 1.3, echo: 0 }); play('ex', 0, { v: 0.10, rate: 1.6, echo: 0, bus: me }); },
    /** he catches his breath, once */
    gasp(k = 1) { play('inn', 0, { v: 0.10 + 0.24 * k, rate: 1.55, echo: 0.04, bus: me, gap: 0.8 }); Q.breathT = Math.max(Q.breathT, 0.5); Q.out = false; }, cloth(k = 1) { play('swish', 0, { v: 0.10 * k, echo: 0, bus: me, gap: 0.12, vary: 0.2 }); },
    /** boards, wire and tin shaken by what goes by under them */
    rattle(e, k = 1) { play('rattle', e, { v: 0.55 * clamp(k, 0, 1), k: 22, echo: 0.3, gap: 0.14, rate: 0.85 + 0.35 * k, vary: 0.16 }); if (k > 0.6) play('jingle', e, { v: 0.2 * k, k: 18, rate: 0.7, gap: 0.2 }); }, pour(e, k = 1) { play('pour', e, { v: 0.6 * clamp(k, 0, 1.4), k: 34, echo: 0.2, gap: 0.3, rate: 1.1 - 0.2 * k }); },
    /** a thing hits something */
    knock(surface, e, k) { if (k < 0.06) return; play(surface === 'metal' ? 'metal' : surface === 'rock' ? 'rock' : surface === 'rubber' || surface === 'hide' ? 'hide' : surface === 'cloth' || surface === 'sand' ? 'sand' : 'wood', e, { v: clamp(k, 0.05, 1) * (surface === 'metal' ? 0.6 : 0.8), rate: 1.12 - 0.2 * k, k: 26, echo: 0.3, gap: 0.07 }); }, thud(e, k = 1, s = 'sand') { play(s, e, { v: clamp(k * 0.8, 0, 1.2), k: 34, rate: 1 / Math.sqrt(Math.max(0.6, k)), echo: 0.3, late: far(e) }); if (k > 1) { play('stomp', e, { v: 0.7, k: 34, rate: 0.6, late: far(e), answer: 0.3 }); S.pour(e, 0.6); } }, crack(e, k = 1) { play('crack', e, { v: 0.7 * k, k: 30, gap: 0.06, echo: 0.3 }); }, crash(e, k = 1) { play('crack', e, { v: 0.8 * k, k: 44, rate: 0.7, gap: 0 }); play('boom', e, { v: 0.4 * k, k: 40, rate: 1.4 }); play('wood', e, { v: 0.6, k: 40, rate: 0.6, gap: 0, answer: 0.4 }); play('debris', e, { v: 0.4 * k, k: 40, late: 0.1, gap: 0.2 }); }, rumble(e, k) { play('sand', e, { v: 0.5 * k, k: 26, rate: 0.6, gap: 0.12 }); },
    boom(e, k = 1) { const at = far(e); play('boom', e, { v: 1.15 * k, k: 80, echo: 0.6, gap: 0.05, rate: 1 / Math.sqrt(k), late: at, answer: 0.7 }); play('debris', e, { v: 0.5 * k, k: 46, late: at + 0.25, gap: 0.2 }); }, fuse(e) { play('stepS', e, { v: 0.16, rate: 2.6, k: 9, echo: 0, gap: 0.06 }); }, hiss(e) { play('spray', e, { v: 0.35, rate: 2.0, k: 20, gap: 0.1 }); },
    shot() { play('shot', 0, { v: 0.9, echo: 0.7, gap: 0, answer: 0.6 }); play('stepM', 0, { v: 0.3, rate: 1.7, echo: 0, late: 0.21, gap: 0 }); play('stepM', 0, { v: 0.3, rate: 1.4, echo: 0, late: 0.33, gap: 0 }); }, dry() { play('stepM', 0, { v: 0.35, rate: 2, echo: 0 }); }, reload() { for (let i = 0; i < 4; i++) play('stepM', 0, { v: 0.32, rate: 1.6 + 0.1 * i, echo: 0, gap: 0, late: 0.18 + i * 0.21 }); }, ping(e) { play('ping', e, { v: 0.28, k: 40 }); }, hit(s, e) { play(s === 'metal' ? 'ping' : s === 'wood' ? 'wood' : s === 'rock' ? 'rock' : 'sand', e, { v: s === 'metal' ? 0.35 : 0.6, k: 36, rate: 1.2 }); }, bell(e) { play('bell', e, { v: 0.7, k: 60, echo: 0.6, gap: 0.2, answer: 0.3 }); },
    horn(e) { for (const f of [349, 440]) tone({ f, t: 0.36, type: 'sawtooth', v: 0.16 * lev(e, 50), lp: 1500, echo: 0.6, a: 0.02 }); },
    /** the ground is about to open there: what is sucked in, and then nothing until it rises */
    swell(e, z = 1) { play('trickle', e, { v: 0.12, k: 40, rate: 0.7, gap: 0.2 }); if (!Q.tell || Q.tell.rose || e.d < Q.tell.e.d) Q.tell = { t: 0, e: { d: e.d || 0, pan: e.pan || 0 }, z, rose: false }; },
    /** the strike: the sand bursts, the throat opens, and then all of that sand comes down again */
    breach(e, z = 1) { const at = far(e), t = ctx.currentTime; if (ctx.state !== 'running' || (Q.burst && t - Q.burst < 0.3)) return; const again = Q.burst && t - Q.burst < 4 && !(Q.hunted && e.d < 8); Q.burst = t; if (net) for (const g of [duck.gain, fxDuck.gain]) { net.set.set(g, 1); g.cancelScheduledValues(t); g.setTargetAtTime(1, t, 0.004); } const s = clamp(z, 0.6, 2.4), r = 1 / Math.sqrt(s), v = 0.75 + 0.35 * Math.min(1.4, s); play('tear', e, { v: 1.5 * v, k: 24, rate: r, echo: 0.4, gap: 0, late: at, answer: 0.6 }); play('stomp', e, { v: 1.1 * v, k: 24, rate: 0.55 * r, late: at, gap: 0 }); if (again) play('snarl', e, { v: 0.7 * v, k: 30, rate: r, echo: 0.4, gap: 0, late: at + 0.1 });   // twice in a breath: it only grunts, or the roar wears out
      else play('roar', e, { v: 1.0 * v, k: 32, rate: r, echo: 0.6, gap: 0, late: at + 0.13, answer: 0.5 }); play('pour', e, { v: 0.85 * v, k: 24, rate: 0.95 * r, echo: 0.25, gap: 0, late: at + 0.5 }); if (!again) play('pour', e, { v: 0.45 * v, k: 22, rate: 0.7 * r, echo: 0.2, gap: 0, late: at + 1.1 }); if (!e || !e.d || e.d < 34) { Q.after = 2.6; band.hold(1.5); } Q.tell = null; },
    roar(e, z = 1) { Q.said = ctx.currentTime; play('roar', e, { v: 0.62, k: 60, rate: 1.12 / Math.sqrt(z), echo: 0.6, late: far(e), answer: 0.5, gap: 0.3 }); }, shriek(e, z = 1) { Q.said = ctx.currentTime; play('hurts', e, { v: 0.5, k: 55, rate: 1 / Math.sqrt(z), echo: 0.5, gap: 0.3, answer: 0.3 }); }, die(e, z = 1) { Q.said = ctx.currentTime + 3; play('dies', e, { v: 0.68, k: 70, rate: 1 / Math.sqrt(z), echo: 0.7, gap: 0.5, answer: 0.5 }); },
    /** it swallows, and has no manners. gulp(0) is a can of fuel, or the quicksand */
    gulp(e) { play('gulp', e, { v: 0.5, k: 34, rate: e && e.d ? 0.75 : 1.25 }); if (e && e.d) { const t = ctx.currentTime; if (t - Q.fed > 1.2) { Q.said = t + 1; play('burp', e, { v: 0.6, k: 34, rate: Q.pitch || 1, late: 0.95 + Math.random() * 0.4, echo: 0.6, gap: 0.5, answer: 0.35 }); } Q.fed = t; } }, spit(e) { Q.said = ctx.currentTime; play('gulp', e, { v: 0.6, rate: 1.7, k: 40 }); play('hunts', e, { v: 0.6, rate: 1.35, k: 46, late: 0.06, gap: 0.2, answer: 0.3 }); play('tear', e, { v: 0.35, rate: 1.8, k: 36, late: 0.08 }); },
    thump(e) { play('stomp', e, { v: 0.85, k: 36, rate: 0.8, echo: 0.4, late: far(e) }); play('metal', e, { v: 0.28, k: 34, rate: 0.6 }); }, hurt() { tone({ f: 190, to: 70, t: 0.22, type: 'sawtooth', v: 0.22, lp: 900 }); play('hide', 0, { v: 0.6 }); play('ex', 0, { v: 0.3, rate: 1.8, echo: 0, bus: me }); Q.effort = Math.max(Q.effort, 0.7); },
    /** something goes into the quicksand */
    plop(e, k = 1) { play('hide', e, { v: 0.5 * k, rate: 0.62, k: 30 }); play('gulp', e, { v: 0.4 * k, rate: 0.6, k: 26 }); play('sand', e, { v: 0.3 * k, rate: 0.7, k: 26 }); },
    /** the skyhook: take, turn, set, fling, slip */
    hook(what, k = 0) { const f = 150 - 60 * k; if (what === 'take') { tone({ f: f * 0.6, to: f * 1.5, t: 0.34, type: 'sawtooth', v: 0.10, lp: 900, echo: 0.3 }); tone({ f: f * 3, to: f * 4.5, t: 0.4, v: 0.05, wob: 18, echo: 0.4 }); play('stepM', 0, { v: 0.4, rate: 0.9 }); } else if (what === 'turn') { play('stepM', 0, { v: 0.25, rate: 1.8, echo: 0 }); tone({ f: 420, to: 520, t: 0.12, v: 0.04 }); } else if (what === 'set') tone({ f: f * 1.5, to: f * 0.7, t: 0.5, type: 'triangle', v: 0.15, echo: 0.2 }); else if (what === 'fling') { play('shot', 0, { v: 0.35, rate: 0.55, echo: 0.6, gap: 0 }); play('swish', 0, { v: 0.5, rate: 0.6 }); tone({ f: f * 3, to: f * 0.5, t: 0.3, type: 'sawtooth', v: 0.16, lp: 1400, echo: 0.5 }); } else tone({ f: 300, to: 90, t: 0.3, type: 'square', v: 0.05, lp: 800 }); },
    /** its hum while it holds something: level 0..1, how heavy 0..1. Every picture */
    hum(on, heavy) { if (ctx.state !== 'running' || !net || (!on && !net.hum)) return; if (!net.hum) { const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), g = gain(0, duck), fl = filter('lowpass', 460, 1, g); o1.type = 'sawtooth'; o2.type = 'triangle'; o1.connect(fl); o2.connect(fl); o1.start(); o2.start(); net.hum = { g, o1, o2 }; } const f = 92 - 34 * heavy; to(net.hum.g.gain, on * 0.075 * save.sfx, 0.05); to(net.hum.o1.frequency, f, 0.1); to(net.hum.o2.frequency, f * 3.01, 0.1); },
    /** a radio that is on, whoever is talking or not: 0 is off, and off is a hole in the night */
    carrier(v) { if (ctx.state !== 'running' || !net) return; if (!net.set_) { const g = gain(0, alive), f = filter('bandpass', 2300, 0.55, g), s = ctx.createBufferSource(); s.buffer = looped('white'); s.loop = true; s.connect(f); s.start(); net.set_ = g; } to(net.set_.gain, v * save.sfx, v ? 0.12 : 0.006); },
    /** a horn with something leaning on it. on 0..1, and how much sand is on top of it 0..1 */
    stuck(on, under, e) { if (ctx.state !== 'running' || !net || (!on && !net.horn)) return; if (!net.horn) { const g = gain(0, alive), f = filter('lowpass', 1500, 0.8, g), o = [349, 440].map((hz) => { const q = ctx.createOscillator(); q.type = 'sawtooth'; q.frequency.value = hz; q.connect(f); q.start(); return q; }); net.horn = { g, f, o }; g.connect(gain(0.5, air)); } const N = net.horn; to(N.g.gain, on * 0.15 * lev(e, 50) * (1 + 0.9 * under) * save.sfx, 0.03); if (on) { to(N.f.frequency, lerp(1700, 420, Math.sqrt(under)), 0.08); N.o.forEach((q, i) => to(q.frequency, [349, 440][i] * (1 - 0.13 * under), 0.15)); } },
    thunder(e, k = 1) { play('boom', e, { v: 1.1 * k, k: 400, rate: 0.42, echo: 1, low: 420, gap: 0 }); play('boom', e, { v: 0.7 * k, k: 400, rate: 0.30, echo: 1, low: 260, gap: 0, late: 0.26 + Math.random() * 0.5 }); }, caw(e) { for (let i = 0; i < 2 + Math.random() * 2; i++) tone({ f: 620 + Math.random() * 90, to: 430, t: 0.17, type: 'sawtooth', v: 0.09 * lev(e, 34), lp: 1700, at: i * 0.24, a: 0.02, echo: 0.6, wob: 60 }); }, flap(e) { for (let i = 0; i < 5; i++) play('swish', e, { v: 0.3, rate: 1.9, k: 26, gap: 0, late: i * 0.07 + Math.random() * 0.03 }); }, creak(e, k = 1) { tone({ f: 210 + Math.random() * 80, to: 160 + Math.random() * 60, t: 0.5 + Math.random() * 0.4, type: 'sawtooth', v: 0.06 * k * lev(e, 22), lp: 700, a: 0.1, wob: 9, echo: 0.5 }); }, whirl(e, k) { play('spray', e, { v: 0.30 * k, rate: 0.7, k: 34, gap: 0.5, echo: 0.3 }); },
    pick() { play('stepM', 0, { v: 0.25, rate: 1.2, echo: 0.1 }); band.sting('solve'); }, click() { play('stepW', 0, { v: 0.35, rate: 1.6, echo: 0, bus: me }); }, tick() { play('stepW', 0, { v: 0.18, rate: 2.2, echo: 0, bus: me }); }, radio() { for (let i = 0; i < 2; i++) play('scratch', 0, { v: 0.10, rate: 0.9, echo: 0, gap: 0, late: i * 0.05, bus: me }); tone({ f: 1180, t: 0.05, type: 'square', v: 0.018, bus: me }); }, morse() { [0, 0.12, 0.24, 0.5, 0.74, 0.86].forEach((t, i) => tone({ f: 880, t: i === 3 ? 0.2 : 0.07, v: 0.2, at: t, echo: 0.3 })); },
    /** big moments, on the guitar. 'dead' waits for update, which knows how he died */
    sting(kind) { if (kind === 'dead') { band.quiet(6); band.hold(0); return; } if (kind === 'hunt') { const t = ctx.currentTime; if (t - (Q.stung ?? -9) < 7) return; Q.stung = t; } band.sting(kind); },
  };
  // a hidden page is a silent page
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (ctx.state === 'running') ctx.suspend().catch(() => {}); } else ctx.resume().catch(() => {}); });
  return S;
}
