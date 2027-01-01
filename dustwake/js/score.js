// score.js — the band. There are no recordings: strings are plucked and drums are
// hit in memory, and each part of a chase is printed as one loop of four bars. All
// the parts of a chapter start together and only their loudness moves, so the band
// cannot fall out of step with itself, and a slow phone cannot make it stutter.
//
//   nothing near      the wind, and every so often a line of the theme, strolled to a boot and a hubcap
//   something listens struck metal, slowly, over a drone
//   it hunts          drums, then the riff, then the lead as it closes
//   the hush          nothing at all; the band comes back in on a beat
//
// One tune runs through the whole game. Each chapter ends on a little more of it,
// and only the end of Old Mother plays all of it.
//
// One line of a song is one bar of sixteenths. In a riff a number is a damped note,
// so many half tones above the key; with a star it rings, and brings its fifth.

import { clamp } from './util.js';

const R = (s) => s.trim().split(/\s+/);
const SONGS = {
  breakdown: { bpm: 138, riff: ['0* . 0 0 3* . 0 . 5* . 6 5 3* . 0 .', '0* . 0 0 3* . 0 . 1* . 1 1 0* . -2* .'], kick: 'x..xx...x..xx...', clap: '....x.......x...', metal: 'x.......x.x.....', shake: '..x...x...x...x.', lead: [7, 8, 7, 3], end: 1 },
  mainstreet: { bpm: 122, riff: ['0* . . 0 . 0 3* . 5* . . 5 3* . -2 .', '0* . . 0 . 0 3* . 7* . 6 5 3* . -2* .'], kick: 'x.....x.x..x....', clap: '....x.......x.x.', metal: 'x...........x...', shake: 'x..xx..xx..xx..x', lead: [12, 10, 7, 5], end: 1 },
  pumpline: { bpm: 150, riff: ['0* 0 0 0 0* 0 0 0 0* 0 0 0 3* 3 2 2', '0* 0 0 0 0* 0 0 0 5* 5 3 3 2* 2 1 1'], kick: 'x.x.x.x.x.x.x.x.', clap: '....x..x....x..x', metal: 'x.......x.......', shake: 'xxxxxxxxxxxxxxxx', lead: [0, 3, 5, 6], end: 2 },
  boneyard: { bpm: 132, riff: ['0* . 6* . 5 . 3* . 0* . 6* . 7 . 1* .', '0* . 6* . 5 . 3* . 8* . 7* . 5 . 3* .'], kick: 'x..x..x.x..x..x.', clap: '....x.......x..x', metal: 'x..x..x..x..x.x.', shake: '..x...x...x...x.', lead: [6, 7, 3, 1], end: 2 },
  quarry: { bpm: 144, riff: ['0* . 0 0 0* . 0 0 3* . 3 3 1* . 1 1', '0* . 0 0 0* . 0 0 5* . 5 5 7* . 6 5'], kick: 'x.xxx.xxx.xxx.xx', clap: '....x.......x...', metal: 'x.....x.x.......', shake: 'x.x.x.x.x.x.x.x.', lead: [7, 5, 8, 7], end: 3 },
  mother: { bpm: 108, riff: ['0* . 0 . . . 1* . 0* . . 0 -2* . 1* .', '0* . 0 . . . 6* . 5* . . 5 3* . 1* .'], kick: 'x..x..x...x.x...', clap: '........x.......', metal: 'x.......x.......', shake: '....x.......x.x.', lead: [12, 13, 12, 7], end: 4 },
  holdout: { bpm: 156, riff: ['0* 0 0 0 0* 0 3* 3 5* 5 5 5 6* 6 5 3', '0* 0 0 0 0* 0 3* 3 8* 8 7 7 5* 5 3 1'], kick: 'x...x.x.x...x.x.', clap: '....x.......x...', metal: 'x...............', shake: 'x.x.x.x.x.x.x.x.', lead: [12, 10, 8, 6], end: 1 },
};
// the tune: four lines of eight beats, [beat, half tones above the key]; and what is under each two beats
const TUNE = [
  [[0, 0], [1, 7], [2, 8], [2.5, 7], [3, 3], [4, 5], [5.5, 3], [6, 0]],
  [[0, 0], [1, 7], [2, 10], [3, 12], [4, 10], [5, 8], [5.5, 7], [6, 7]],
  [[0, 12], [1.5, 10], [2, 8], [3, 7], [4, 8], [5, 5], [5.5, 3], [6, 5]],
  [[0, 7], [1, 8], [1.5, 7], [2, 5], [3, 3], [4, 2], [5, -1], [6, 0]],
], UNDER = [[0, 0, 5, 0], [0, 3, 8, 7], [8, 3, 5, 7], [3, 5, 7, 0]];

/** out, send: where the band goes, and its way to the canyon · later(fn): do this when there is a moment */
export function createScore({ ctx, sr, out, send, later }) {
  const N = () => Math.random() * 2 - 1, hz = (m) => 440 * 2 ** ((m - 69) / 12);
  const level = (d, to = 0.9) => { let p = 1e-6; for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > p) p = a; } const k = to / p; for (let i = 0; i < d.length; i++) d[i] *= k; return d; };

  // ── the instruments, as plain rows of numbers ──
  const strings = new Map();
  /** two strings a hair apart, plucked together: that is the detuned twang */
  function string(midi, damped) {
    const id = midi + (damped ? 'm' : ''); if (strings.has(id)) return strings.get(id);
    const n = Math.ceil(sr * (damped ? 0.34 : 2.3)), d = new Float32Array(n), f = hz(midi);
    for (const [off, v] of damped ? [[0, 1]] : [[-0.0022, 0.6], [0.0026, 0.5]]) {
      const P = sr / (f * (1 + off)) - 0.25, L = Math.max(2, Math.floor(P)), fr = P - L, line = new Float32Array(L + 1); let lp = 0, mean = 0;
      for (let i = 0; i <= L; i++) { lp += (N() - lp) * (damped ? 0.6 : 0.82); line[i] = lp; mean += lp / (L + 1); } for (let i = 0; i <= L; i++) line[i] -= mean;
      const g = damped ? 0.985 : 0.9972 - 0.0014 * (f / 440); let at = 0, prev = 0;
      // reading between two samples keeps high strings in tune with low ones
      for (let i = 0; i < n; i++) { const b = at + 1 > L ? 0 : at + 1, y = line[at] * fr + line[b] * (1 - fr), z = y * 0.75 + prev * 0.25; prev = y; line[at] = z * g; d[i] += y * v * (damped ? Math.exp(-i / sr * 9) : 1); at = b; }
    }
    for (let i = 0, m = Math.min(n, sr * 0.02 | 0); i < m; i++) d[n - 1 - i] *= i / m; level(d, 0.8); strings.set(id, d); return d;
  }
  const make = (secs, f) => { const n = Math.ceil(sr * secs), d = new Float32Array(n); for (let i = 0; i < n; i++) d[i] = f(i / sr, i); return level(d); };
  const rings = (parts, t) => { let v = 0; for (const [f, a, k] of parts) v += a * Math.sin(6.2832 * f * t) * Math.exp(-t * k); return v; };
  let kit = null;
  function drums() {
    if (kit) return kit; let a = 0, b = 0, c = 0;
    // the kick has a knock at 180 Hz in it, or a phone would leave it out
    return (kit = {
      kick: make(0.36, (t) => Math.tanh((Math.sin(6.2832 * (46 * t + 5.2 * (1 - Math.exp(-t * 26)))) * Math.exp(-t * 9) + 0.5 * Math.sin(6.2832 * 184 * t) * Math.exp(-t * 34) + N() * 0.5 * Math.exp(-t * 260)) * 2.2)),
      tom: make(0.5, (t) => Math.tanh((Math.sin(6.2832 * (92 * t + 3.4 * (1 - Math.exp(-t * 16)))) * Math.exp(-t * 7.5) + 0.3 * Math.sin(6.2832 * 236 * t) * Math.exp(-t * 20)) * 1.7)),
      clap: make(0.3, (t) => { a += (N() - a) * 0.75; b += (a - b) * 0.23; const e = Math.exp(-t * 130) + (t > 0.011 ? Math.exp(-(t - 0.011) * 130) : 0) + (t > 0.024 ? Math.exp(-(t - 0.024) * 22) : 0); return (a - b) * e + 0.35 * Math.sin(6.2832 * 205 * t) * Math.exp(-t * 32); }),
      metal: make(1.7, (t) => rings([[151, 0.5, 4], [317, 0.4, 5], [498, 0.32, 6], [731, 0.22, 7.5], [1187, 0.14, 11], [1893, 0.06, 16]], t) + N() * 0.5 * Math.exp(-t * 210)),
      tin: make(0.5, (t) => rings([[640, 0.5, 13], [1010, 0.4, 16], [1730, 0.3, 20], [2590, 0.15, 26]], t) + N() * 0.4 * Math.exp(-t * 240)),
      shake: make(0.09, (t) => { const n = N(), h = n - c; c = n; return h * Math.sin(Math.min(1, t / 0.02) * 1.57) * Math.exp(-t * 42); }),
    });
  }

  // ── a tape to put them on ──
  function tape(secs, loop) {
    const n = Math.round(sr * secs), d = new Float32Array(n);
    return { d, n, /** bend: half tones it slides in from, over `over` seconds */ put(src, at, v = 1, bend = 0, over = 0.15, rate = 1) {
      let i = Math.round(at * sr), p = 0; const m = src.length - 1; for (let j = 0; p < m; j++, i++) { if (i >= n) { if (!loop) return; i -= n; } const q = p | 0, f = p - q; if (i >= 0) d[i] += (src[q] + (src[q + 1] - src[q]) * f) * v; p += bend ? rate * 2 ** (bend * Math.max(0, 1 - j / sr / over) / 12) : rate; }
    } };
  }
  /** a small loud amplifier: drive, no mud, no fizz */
function amp(d, drive) { let hp = 0, l1 = 0, l2 = 0; const n = d.length, one = (i) => { hp += (d[i] - hp) * 0.03; const x = Math.tanh((d[i] - hp) * drive); l1 += (x - l1) * 0.66; l2 += (l1 - l2) * 0.66; }; for (let i = Math.max(0, n - 2000); i < n; i++) one(i); /* so a loop starts as it ends */ for (let i = 0; i < n; i++) { one(i); d[i] = l2; } return level(d); }
  const trem = (d, cycles, k) => { for (let i = 0; i < d.length; i++) d[i] *= 1 - k * (0.5 + 0.5 * Math.cos(6.2832 * cycles * i / d.length)); return d; };
  const buffer = (d) => { const b = ctx.createBuffer(1, d.length, sr); b.copyToChannel ? b.copyToChannel(d, 0) : b.getChannelData(0).set(d); return b; };

  // ── printing a chapter. Everything is cut into slices of a few milliseconds ──
  const M = { id: '', key: 40, song: null, set: {}, epoch: 0, want: 0, i: 0, on: null, quiet: 0, calm: 9, turn: 0 };
  function build(id, key) {
    const e = ++M.epoch, G = SONGS[id], mine = (f) => later(() => { if (e === M.epoch) f(); }); M.id = id; M.key = key; M.song = G; M.set = {}; M.calm = id === 'title' ? 1.5 : 8 + Math.random() * 6; M.i = M.want = 0; M.turn = 0;
    const k = key + (key < 38 ? 12 : 0), g = k; // the guitar stays where a phone can hear it
    mine(drums);
    if (G) {
      const st = 60 / G.bpm / 4, secs = st * 64, bars = (f) => { for (let b = 0; b < 4; b++) for (let s = 0; s < 16; s++) f(b, s, (b * 16 + s) * st); };
      for (const r of G.riff) for (const q of R(r)) if (q !== '.') mine(() => { const n = parseInt(q, 10); if (q.endsWith('*')) { string(g + n); string(g + n + 7); } else string(g + n, true); });
      mine(() => { const T = tape(secs, true), K = drums(); bars((b, s, t) => { if (G.metal[s] === 'x') T.put(K.metal, t, s ? 0.55 : 0.95, 0, 0, b % 2 && s ? 1.12 : 0.94); if (s === 0 || s === 3) T.put(K.tom, t, s ? 0.45 : 0.75, 0, 0, 0.8); }); M.set.metal = buffer(level(T.d)); });
      mine(() => { const T = tape(secs, true), K = drums(); bars((b, s, t) => { const fill = b === 3 && s > 9; if (G.kick[s] === 'x' && !fill) T.put(K.kick, t, s % 4 ? 0.75 : 1); if (G.clap[s] === 'x' && !fill) { T.put(K.clap, t, 0.75); T.put(K.tom, t, 0.4, 0, 0, 1.3); } if (G.shake[s] === 'x') T.put(K.shake, t, s % 4 === 2 ? 0.24 : 0.14); if (fill) T.put(K.tom, t, 0.55 + 0.06 * (s - 9), 0, 0, 1.7 - 0.13 * (s - 9)); if (id === 'boneyard' && (b * 16 + s) % 3 === 0) T.put(K.tin, t, 0.2, 0, 0, 0.8 + 0.3 * ((b + s) % 3)); }); M.set.drums = buffer(level(T.d)); });
      mine(() => { const T = tape(secs, true); bars((b, s, t) => { const q = R(G.riff[b % 4 === 3 ? 1 : 0])[s]; if (q === '.') return; const n = parseInt(q, 10); if (q.endsWith('*')) { T.put(string(g + n), t, 0.62, s === 0 ? -1 : 0, 0.05); T.put(string(g + n + 7), t + 0.004, 0.36); } else T.put(string(g + n, true), t, 0.7); }); M.set.riff = buffer(amp(T.d, 2.6)); });
      mine(() => { const T = tape(secs, true), K = drums(); for (let b = 0; b < 4; b++) for (let s = 0; s < 16; s++) { const t = (b * 16 + s) * st; T.put(string(g + 12 + G.lead[b] + (s > 11 && b === 3 ? -1 : 0), true), t, s % 4 ? 0.5 : 0.8); if (s === 0) T.put(string(g + 12 + G.lead[b]), t, 0.5, -2, 0.1); if (s % 4 === 0) T.put(K.shake, t + st * 2, 0.3); } M.set.lead = buffer(amp(T.d, 2)); });
    }
    // a drone that beats against itself; whole turns only, so the loop has no seam
    mine(() => { const secs = 4, n = sr * secs, d = new Float32Array(n), whole = (f) => Math.round(f * secs) / secs, fs = [whole(hz(k)), whole(hz(k)) + 0.25, whole(hz(k + 7)), whole(hz(k + 12)) + 0.5], ph = [0, 0.3, 0.6, 0.1]; let a = 0, b = 0, c = 0; for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) { let v = 0; for (let j = 0; j < 4; j++) { ph[j] += fs[j] / sr; if (ph[j] > 1) ph[j] -= 1; v += (ph[j] * 2 - 1) * (j > 1 ? 0.5 : 1); } a += (v - a) * (0.10 + 0.06 * Math.sin(6.2832 * i / n)); b += (a - b) * 0.24; c += (b - c) * 0.035; d[i] = b - c; } M.set.drone = buffer(level(d)); });
    // what is played when nothing is wrong: the tune, half remembered
    const phrase = (line, from, to, bpm, up) => { const T = tape((to - from) * 60 / bpm + 2.4), b = 60 / bpm; T.put(string(k), 0, 0.5); for (const [at, n] of TUNE[line]) if (at >= from && at < to) T.put(string(k + n + up), (at - from) * b + Math.random() * 0.02, 0.62, Math.random() < 0.4 ? -2 : 0, 0.14); trem(T.d, Math.round(T.d.length / sr * 5.2), 0.4); const K = drums(); for (let q = 0; q < (to - from) * 2; q++) { const t = q * b / 2 + (q % 2 ? b * 0.09 : 0); if (q % 4 === 0) T.put(K.tom, t, 0.42, 0, 0, 0.9); if (q % 4 === 2) T.put(K.tin, t, 0.16, 0, 0, 0.8); T.put(K.shake, t, q % 2 ? 0.22 : 0.12); } return buffer(level(T.d)); };
    M.set.calm = []; if (id === 'title') { mine(() => { M.set.calm.push(tune(2, 84, true)); }); mine(() => { M.set.calm.push(tune(4, 126, false, true)); }); /* one guitar on a porch, and the next time round the whole band falls through the door */ } else for (const a of [[0, 0, 8, 96, 12], [1, 0, 8, 92, 12], [2, 0, 8, 100, 0]]) mine(() => { M.set.calm.push(phrase(...a)); });
    mine(() => { M.set.win = tune(G ? G.end : 1, 118, false, id === 'mother'); });
    // the small ones
    mine(() => { const K = drums(), T = tape(1.7); for (const [n, v] of [[0, 0.6], [7, 0.5], [13, 0.45]]) T.put(string(g + n), 0.05, v, 5, 0.12); T.put(K.tom, 0.05, 1, 0, 0, 0.8); T.put(K.metal, 0.05, 0.5, 0, 0, 0.8); T.put(K.tom, 0.24, 0.6); T.put(K.tom, 0.36, 0.8, 0, 0, 0.9); M.set.hunt = buffer(amp(T.d, 2.4)); });
    mine(() => { const K = drums(), T = tape(3), b = 60 / 150; [[0, 0], [0.5, 3], [1, 5], [1.5, 7], [2, 12]].forEach(([t, n], i) => { T.put(string(g + n), t * b, 0.6, -2, 0.07); T.put(string(g + n + (i === 4 ? 4 : 7)), t * b, 0.4); T.put(i % 2 ? K.clap : K.kick, t * b, 0.6); }); T.put(K.clap, 3 * b, 0.6); T.put(K.clap, 3.5 * b, 0.6); T.put(K.kick, 4 * b, 0.9); T.put(K.metal, 4 * b, 0.5); T.put(string(g), 4 * b, 0.7); M.set.kill = buffer(amp(T.d, 1.8)); });
    // dead: the band shrugs. Three sinking notes, one that falls off the table, and a hubcap
    mine(() => { const K = drums(), T = tape(3.4); [[0, 5], [0.34, 4], [0.68, 3]].forEach(([t, n]) => { T.put(string(g + 12 + n), t, 0.6, 1, 0.1); T.put(K.tom, t, 0.3); }); const w = string(g + 14), s = new Float32Array(sr * 1.1 | 0); let p = 0; for (let i = 0; i < s.length; i++) { const u = i / s.length; s[i] = w[Math.min(w.length - 1, p | 0)] * (1 - u * u); p += 2 ** ((-9 * u * u + 0.7 * Math.sin(u * 34)) / 12); } T.put(s, 1.05, 0.8); T.put(K.kick, 2.0, 0.8); [2.06, 2.3, 2.46, 2.56, 2.62, 2.66].forEach((t, i) => T.put(K.tin, t, 0.42 - i * 0.06, 0, 0, 1.1 + 0.02 * i)); M.set.dead = buffer(amp(T.d, 1.3)); });
    mine(() => { const T = tape(2), K = drums(); [[0, 12], [0.12, 19], [0.24, 24]].forEach(([t, n]) => T.put(string(g + n - 12), t, 0.6)); T.put(K.clap, 0.24, 0.3); M.set.solve = buffer(level(T.d)); });
  }
  /** the first `lines` lines of the tune. alone: one guitar and no hurry. all: everybody, and the last chord turns bright */
  function tune(lines, bpm, alone, all) {
    const b = 60 / bpm, T = tape(lines * 8 * b + (alone ? 2.5 : 3.4)), K = drums(), k = M.key + (M.key < 38 ? 12 : 0);
    for (let l = 0; l < lines; l++) {
      const from = l * 8 * b, last = l === lines - 1; for (const [t, n] of TUNE[l]) { T.put(string(k + 12 + n), from + t * b, 0.62, t % 1 === 0 && t > 0 ? -1 : 0, 0.07); if (all || l > 1) T.put(string(k + n), from + t * b + 0.012, 0.42); if (all && l > 1) T.put(string(k + 12 + n), from + (t + 0.25) * b, 0.3); }
      UNDER[l].forEach((n, i) => { const r = k + (n > 5 ? n - 12 : n); T.put(string(r), from + i * 2 * b, alone ? 0.4 : 0.55); if (!alone) { T.put(string(r + 7), from + (i * 2 + 0.5) * b, 0.28); T.put(string(r + 12), from + (i * 2 + 1) * b, 0.28); } });
      if (!alone) for (let q = 0; q < (last ? 13 : 16); q++) { const t = from + q * b / 2; if (q % 2 === 0) T.put(K.kick, t, q % 4 ? 0.45 : 0.8); if (q % 4 === 2) T.put(K.clap, t, 0.55); T.put(K.shake, t + b / 4, 0.16); if (q === 0 && all) T.put(K.metal, t, 0.5); }
      if (last && !alone) { const t = from + 6 * b; for (const [n, v] of [[-12, 0.5], [0, 0.6], [7, 0.45], [all ? 16 : 12, 0.4], [all ? 24 : 19, 0.35]]) T.put(string(Math.max(28, k + n)), t + (n + 12) * 0.004, v); T.put(K.metal, t, 0.7); T.put(K.kick, t, 1); }
    }
    if (alone) trem(T.d, Math.round(T.n / sr * 5.2), 0.45); return buffer(alone ? level(T.d) : amp(T.d, 1.5));
  }

  // ── playing it ──
  const gate = ctx.createGain(); gate.connect(out); { const s = ctx.createGain(); s.gain.value = 0.16; gate.connect(s).connect(send); }
  const big = ctx.createGain(); big.connect(out); { const s = ctx.createGain(); s.gain.value = 0.2; big.connect(s).connect(send); }   // the big moments do not wait for the beat
  const live = new Set();
  function once(b, v, at = 0, to = gate) { if (!b) return null; const s = ctx.createBufferSource(), g = ctx.createGain(), e = { s, g }; s.buffer = b; g.gain.value = v; s.connect(g).connect(to); s.start(ctx.currentTime + at); live.add(e); s.onended = () => { live.delete(e); g.disconnect(); }; return e; }
  function hushOnes(tc = 0.06) { const t = ctx.currentTime; for (const e of live) { e.g.gain.setTargetAtTime(0, t, tc); try { e.s.stop(t + tc * 6); } catch { /* over */ } } }
  const PARTS = ['metal', 'drums', 'riff', 'lead', 'drone'];
  function strike(t) { const L = { t0: t + 0.03, g: {}, s: [], v: {} }; for (const n of PARTS) if (M.set[n]) { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = M.set[n]; s.loop = true; g.gain.value = 0; s.connect(g).connect(gate); s.start(L.t0); L.s.push(s); L.g[n] = g; } M.on = L; }
  function still(tc = 0.4) { const L = M.on; if (!L) return; M.on = null; const t = ctx.currentTime; for (const g of Object.values(L.g)) g.gain.setTargetAtTime(0, t, tc); for (const s of L.s) { s.onended = () => s.disconnect(); s.stop(t + tc * 6); } }
  const beat = () => (M.song ? 60 / M.song.bpm : 0.5);

  return {
    /** a chapter goes up */
    chapter(id, key) { still(0.05); hushOnes(); build(id, key); M.quiet = 0; /* a win keeps the band quiet; the next chapter starts fresh */ },
    /** t now · want 0..1 how bad it is · calm: may it hum to itself · dt */
    update(t, want, calm, dt) {
      const L = M.on; M.want = want; M.quiet -= dt; M.i += (want - M.i) * Math.min(1, dt * (want > M.i ? 2.6 : 0.42)); const i = M.i;
      if (!L && want > 0.15 && M.quiet <= 0 && M.set.metal) { hushOnes(0.2); strike(t); return; } if (L && want < 0.1 && i < 0.09) { still(0.5); M.calm = 9 + Math.random() * 8; return; }
      if (L) { const v = { drone: 0.26 * clamp(i * 4 - 0.4, 0, 1) * (1 - 0.6 * clamp(i * 2 - 1, 0, 1)), metal: 0.34 * clamp(i * 4 - 0.5, 0, 1), drums: 0.55 * clamp((i - 0.36) * 5, 0, 1), riff: 0.38 * clamp((i - 0.5) * 6, 0, 1), lead: 0.24 * clamp((i - 0.78) * 7, 0, 1) }; for (const n in L.g) if (Math.abs(v[n] - (L.v[n] ?? 0)) > 0.004) { L.v[n] = v[n]; L.g[n].gain.setTargetAtTime(v[n], t, 0.09); } }
      else if (calm && (M.calm -= dt) < 0 && M.quiet <= 0) { const c = M.set.calm; if (c && c.length) { once(c[M.id === 'title' ? M.turn++ % c.length : (Math.random() * c.length) | 0], M.id === 'title' ? 0.55 : 0.58); M.calm = 17 + Math.random() * 15 + (M.id === 'title' ? 4 : 0); } }
    },
    /** nothing until `s` seconds from now, and then in on a beat */
    hold(s) { const t = ctx.currentTime, L = M.on; let back = t + s; if (L) { const b = beat(); back = L.t0 + Math.ceil((back - L.t0) / b) * b; } gate.gain.cancelScheduledValues(t); gate.gain.setTargetAtTime(0, t, 0.02); gate.gain.setTargetAtTime(1, back, 0.012); },
    quiet(s) { M.quiet = Math.max(M.quiet, s); }, get playing() { return !!M.on; }, get key() { return M.key; }, get ready() { return !!M.set.solve; },
    sting(kind) {
      const b = M.set[kind === 'title' ? 'calm' : kind], one = Array.isArray(b) ? b[0] : b; if (kind === 'win' || kind === 'dead') { still(0.12); M.i = M.want = 0; hushOnes(); M.calm = 30; } if (kind === 'win') M.quiet = 30;
      once(one, { hunt: 0.66, kill: 0.74, win: 0.86, dead: 0.55, solve: 0.36, title: 0.5 }[kind] ?? 0.4, kind === 'dead' ? 0.12 : 0, big);
    },
    stop() { still(0.05); hushOnes(0.03); M.i = M.want = 0; },
  };
}
