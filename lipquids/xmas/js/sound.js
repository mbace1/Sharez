// PIKKUJOULUT, the sound: a party band that gets through six rounds with you, and
// the noises of the bar. Everything is synthesised: each instrument is drawn into a
// few short buffers (a millisecond or two at a time, while the title runs) and then
// only played back, which keeps a phone cool.
//
//   channel ─┬→ pump (dips under the kick) ─┐
//   drums ───┴──────────────────────────────┴→ tape (wow, flutter) → filter → dip ─┐
//   effects ────────────────────────────────────────────────────────────────────────┴→ comp → limiter → ceiling → out
//
// THE TUNES are public domain, all of them: Jingle Bells (Pierpont, 1857), Deck the
// Halls (Welsh, 16th c.), O Tannenbaum / Kuusipuu (16th c. tune), Good King
// Wenceslas (Tempus adest floridum, from Piae Cantiones, printed for Turku in 1582), We Wish
// You a Merry Christmas (trad.), and two bars of Shave and a Haircut.
//
// THE CLOCK. Live, `now` is ctx.currentTime. On an OfflineAudioContext it is S.t less
// the S.t of the first update (or S.audioTime, in seconds from the start of the file,
// if the rig sets it), so either of these gives the same sound:
//   const snd = createSound({ ctx }); snd.unlock();
//   a) for every frame: level.step(dt), snd.update(level.state(dt));  then ctx.startRendering()
//   b) the same frames, a second at a time, from ctx.suspend(t).then(...)   (much faster for a long film)
// Everything is scheduled at `now` or up to AHEAD later and no value is ever read back
// from the graph, which is what makes (a) work. ../test/sound.cjs does (b), and (a) with --ahead.

import { ROUNDS } from './rules.js?v=1';

const AHEAD = 0.14, FLIGHT = 3.4, TOAST = 3.4, MAX_VOICES = 60;
const MUSIC = 0.56, FXG = 0.47, VERB = 0.8, LOUD = 0.59;          // the desk
const SING = [0, 0, 0.16, 0.34, 0.55, 0.85, 1, 1];              // how loud the crowd sings, by round
const TRIM = [0.8, 0.82, 0.88, 0.96, 1, 1.04, 0.98, 1.05];       // the evening gets louder, and then it goes home
const hz = m => 440 * Math.pow(2, (m - 69) / 12), mod = (a, n) => ((a % n) + n) % n, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const NAMES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function midi(s) { let n = NAMES[s[0]], i = 1; if (s[1] === '#') { n++; i++; } else if (s[1] === 'b') { n--; i++; } return n + 12 * (+s.slice(i) + 1); }

// ── the tunes ────────────────────────────────────────────────────────────────
// Written in C. 'E5/4' is E5 for four sixteenths, '-' a rest, '|' a bar line, x*y a bar of
// two chords (in three-four the second one has the last beat). `pick` leads into bar one.
const KIND = { '': [0, 4, 7], 7: [0, 4, 7, 10], m: [0, 3, 7], m7: [0, 3, 7, 10], 6: [0, 4, 7, 9] };
const JB_A = 'E5/4 E5/4 E5/8|E5/4 E5/4 E5/8|E5/4 G5/4 C5/6 D5/2|E5/16|F5/4 F5/4 F5/6 F5/2|F5/4 E5/4 E5/4 E5/2 E5/2|', JB_B = 'E5/4 D5/4 D5/4 E5/4|D5/8 G5/8|', JB_C = 'G5/4 G5/4 F5/4 D5/4|C5/16';
const DECK_A = 'G5/6 F5/2 E5/4 D5/4|C5/4 D5/4 E5/4 C5/4|', DECK_FA = 'D5/2 E5/2 F5/2 D5/2 E5/6 D5/2|C5/4 B4/4 C5/8|', DECK_END = 'A5/2 A5/2 A5/2 A5/2 G5/6 F5/2|E5/4 D5/4 C5/8';
const TREE_A = 'C5/6 C5/2 C5/6 D5/2|E5/6 E5/2 E5/6 E5/2|D5/4 E5/4 F5/4 B4/4|';
const WALTZ_A = 'C5/3 C5/1 C5/6 D5/2|E5/3 E5/1 E5/6 E5/2|D5/2 E5/2 F5/4 B4/4|';
const WEN_A = 'C5/4 C5/4 C5/4 D5/4|C5/4 C5/4 G4/8|A4/4 G4/4 A4/4 B4/4|C5/8 C5/8|';
export const SONGS = {
  jingle: { spb: 16, mel: JB_A + JB_B + JB_A + JB_C, chords: 'C C C C7 F C*A7 D7 G7 C C C C7 F C*A7 Dm*G7 C6' },
  sleigh: { spb: 16, mel: 'G4/4 E5/4 D5/4 C5/4|G4/12 G4/2 G4/2|G4/4 E5/4 D5/4 C5/4|A4/16|A4/4 F5/4 E5/4 D5/4|B4/16|G5/4 G5/4 F5/4 D5/4|E5/16|G4/4 E5/4 D5/4 C5/4|G4/16|G4/4 E5/4 D5/4 C5/4|A4/12 A4/4|A4/4 F5/4 E5/4 D5/4|G5/4 G5/4 G5/4 G5/4|A5/4 G5/4 F5/4 D5/4|C5/12 -/4',
    chords: 'C C C*C7 F Dm G G7 C6 C C C*C7 F Dm C*A7 Dm*G7 C6' },
  // two bars of oompah, all of Deck the Halls, and the oldest joke in music to finish
  deck: { spb: 16, mel: '-/16|-/8 G5/2 A5/2 B5/2 G5/2|' + DECK_A + DECK_FA + DECK_A + DECK_FA + 'D5/6 E5/2 F5/4 D5/4|E5/6 F5/2 G5/4 D5/4|E5/2 F#5/2 G5/4 A5/2 B5/2 C6/4|B5/4 A5/4 G5/8|' + DECK_A + DECK_END + '|C6/4 G5/2 G5/2 A5/4 G5/4|-/4 B5/4 C6/8',
    chords: 'C G7 C C G7*C G7*C C C G7*C G7*C G7 C*G C*Am D7*G C C F*C G7*C C G7*C' },
  // Kuusipuu, let out from three-four into four on the floor
  tree: { spb: 16, pick: 'G4/4', mel: TREE_A + 'D5/4 C5/6 -/2 G5/4|G5/4 E5/4 A5/6 G5/2|G5/4 F5/4 F5/6 F5/2|F5/4 D5/4 G5/6 F5/2|F5/4 E5/6 -/2 G4/4|' + TREE_A + 'D5/4 C5/12',
    chords: 'C Am7 Dm7*G7 C*G7 C*A7 Dm7 G7 C*G7 C Am7 Dm7*G7 C6' },
  wenceslas: { spb: 16, mel: WEN_A + WEN_A + 'G5/4 F5/4 E5/4 D5/4|E5/4 D5/4 C5/8|A4/4 G4/4 A4/4 B4/4|C5/8 C5/8|G4/4 G4/4 A4/4 B4/4|C5/4 C5/4 D5/8|G5/4 F5/4 E5/4 D5/4|C5/8 F5/8|C5/16',
    chords: 'C C*G F*G C Am F*C F*G C C*G C*Am F*G C C*F Am*G C*G Am*F C' },
  // the crowd sings one song and the band plays three others over the same chords
  allofit: { spb: 16, mel: JB_A + JB_B + JB_A + JB_C, chords: 'C C C C7 F C D7 G7 C C C C7 F C G7 C',
    other: DECK_A + DECK_A + DECK_END + '|D6/4 D6/2 E6/2 D6/2 C6/2 B5/4|B5/4 G5/4 G5/8|' + 'C5/4 C5/4 C5/4 D5/4|C5/4 C5/4 G4/8|' + DECK_A + DECK_END + '|' + DECK_FA.slice(0, -1) },
  wish: { spb: 12, pick: 'G4/4', mel: 'C5/4 C5/2 D5/2 C5/2 B4/2|A4/4 A4/4 A4/4|D5/4 D5/2 E5/2 D5/2 C5/2|B4/4 G4/4 G4/4|E5/4 E5/2 F5/2 E5/2 D5/2|C5/4 A4/4 G4/2 G4/2|A4/4 D5/4 B4/4|C5/8 G4/4|C5/4 C5/4 C5/4|B4/8 B4/4|C5/4 B4/4 A4/4|G4/8 D5/4|E5/4 D5/4 C5/4|G5/4 G4/4 G4/2 G4/2|A4/4 D5/4 B4/4',
    chords: 'C F D7 G E7 Am Dm*G7 C C G D7 G C C Dm*G7' },          // its last note, "year", is the big chord of the end
  verse: { spb: 12, pick: 'G4/2', mel: WALTZ_A + 'D5/4 C5/6 G4/2|' + WALTZ_A + 'D5/4 C5/6 G5/2|G5/2 E5/2 A5/6 G5/2|G5/2 F5/2 F5/6 F5/2|F5/2 D5/2 G5/6 F5/2|F5/2 E5/2 E5/6 G4/2|' + WALTZ_A + 'D5/4 C5/8',
    chords: 'C Am Dm*G7 C C Am Dm*G7 C C*F Dm G7 C C Am Dm*G7 C' },
};
function chordOf(s) { const m = /^([A-G][#b]?)(.*)$/.exec(s); return { root: midi(m[1] + '4') % 12, iv: KIND[m[2]], name: s }; }
function line(text, spb, bars, who) {
  const n = spb * bars, at = new Int16Array(n), len = new Int8Array(n), rows = text.split('|');
  if (rows.length !== bars) throw new Error(`${who}: ${rows.length} bars of tune over ${bars} of chords`);
  rows.forEach((bar, b) => {
    let s = b * spb;
    for (const tok of bar.trim().split(/ +/)) { const [p, l] = tok.split('/'); if (p !== '-') { at[s] = midi(p); len[s] = +l; } s += +l; }
    if (s !== (b + 1) * spb) throw new Error(`${who} bar ${b + 1} is ${s - b * spb} sixteenths`);
  });
  return { at, len };
}
for (const k in SONGS) {
  const s = SONGS[k], c = s.chords.split(' '); s.name = k; s.bars = c.length; s.steps = s.bars * s.spb; s.harm = [];
  for (const x of c) { const p = x.split('*'); s.harm.push(chordOf(p[0]), chordOf(p[1] || p[0])); }
  Object.assign(s, line(s.mel, s.spb, s.bars, k)); if (s.other) s.line2 = line(s.other, s.spb, s.bars, k + ' (other)');
  s.lead = s.pick ? s.pick.split('/') : null; if (s.lead) s.lead = [midi(s.lead[0]), +s.lead[1]];
}

// key: semitones from C. Each round's tempo is worked out so its tune ends as the wall of foam throws them.
export const BAND = [
  { song: SONGS.sleigh, key: -2, bpm: 116, swing: 0.62, g: 'title' },
  { song: SONGS.jingle, key: -2, swing: 0.62, g: 'swing' },
  { song: SONGS.deck, key: 0, swing: 0, g: 'humppa' },
  { song: SONGS.tree, key: 2, swing: 0, g: 'disco' },
  { song: SONGS.wenceslas, key: 3, swing: 0, g: 'ska' },
  { song: SONGS.allofit, key: 5, swing: 0, g: 'chaos' },
  { song: SONGS.wish, key: -5, swing: 0, g: 'finale' },
];
ROUNDS.forEach((r, i) => { const b = BAND[i + 1]; b.secs = r.len + 1.06 / r.speed + 0.3; b.bpm = b.song.steps / 4 * 60 / b.secs; });
const VERSE = { song: SONGS.verse, key: -5, bpm: 84, swing: 0, g: 'verse' };

// ── drawing sounds ───────────────────────────────────────────────────────────
let seed = 7;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2147483648 - 1; }, ran = (a, b) => a + (rnd() * 0.5 + 0.5) * (b - a);
const T = 2 * Math.PI, N = 2048, SIN = new Float32Array(N); for (let i = 0; i < N; i++) SIN[i] = Math.sin(T * i / N);
const SR = 44100, SRL = 32000;

// evens out how loud a drawing is: its loudest tenth of a second is brought to `rms`
function level(p, rms) {
  const n = Math.floor(p.sr * 0.1); let best = 1e-9;
  for (let a = 0; a + n / 2 < p.l.length; a += n >> 1) { let e = 0; const z = Math.min(p.l.length, a + n); for (let i = a; i < z; i++) e += p.l[i] * p.l[i] + (p.r ? p.r[i] * p.r[i] : p.l[i] * p.l[i]); best = Math.max(best, e / (2 * n)); }
  const k = rms / Math.sqrt(best); for (const d of [p.l, p.r]) if (d) for (let i = 0; i < d.length; i++) d[i] *= k; return p;
}
function fade(d, sr, sec = 0.012) { const n = Math.min(d.length, Math.floor(sr * sec)); for (let i = 0; i < n; i++) d[d.length - 1 - i] *= i / n; }
function mono(sec, fn, rms = 0.2, sr = SR) { const l = new Float32Array(Math.floor(sec * sr)); fn(l, sr, l.length); fade(l, sr); return level({ l, r: null, sr }, rms); }
function wide(sec, fn, rms = 0.2, sr = SR) { const l = new Float32Array(Math.floor(sec * sr)), r = new Float32Array(l.length); fn(l, r, sr, l.length); fade(l, sr); fade(r, sr); return level({ l, r, sr }, rms); }

// one cycle of a wave from the strength of each harmonic
function cycle(f, sr, amp, scatter = 0) {
  const w = new Float32Array(N + 1), H = Math.min(90, Math.floor(Math.min(12000, sr * 0.42) / f)); let e = 0;
  for (let h = 1; h <= H; h++) { const a = amp(h, h * f); if (Math.abs(a) < 1e-4) continue; e += a * a; let ph = scatter ? Math.floor(ran(0, N) * scatter) : 0; for (let i = 0; i < N; i++) { w[i] += a * SIN[ph & (N - 1)]; ph += h; } }
  const k = 1 / Math.sqrt(e / 2 + 1e-9); for (let i = 0; i < N; i++) w[i] *= k; w[N] = w[0]; return w;
}
// Several players on one note. Each has a dark and a bright wave and slides between them.
//   voices: [cents, pan, late, gain], bright(t) 0..1, env(t), vib [rate, cents, after], scoop [cents, seconds], air: breath
function tone(m, sec, o) {
  const sr = o.sr || SRL, f = hz(m), dark = o.tables ? null : cycle(f, sr, o.dark, o.scatter), lit = o.lit ? cycle(f, sr, o.lit, o.scatter) : null;
  const p = { l: new Float32Array(Math.floor(sec * sr)), r: null, sr }, n = p.l.length, st = o.voices.some(v => v[1]); if (st) p.r = new Float32Array(n);
  o.voices.forEach((v, vi) => {
    const A = o.tables ? o.tables(f, sr, vi) : [dark, lit], w0 = A[0], w1 = A[1] || A[0], late = Math.floor((v[2] || 0) * sr), gl = (v[3] || 1) * Math.cos((v[1] + 1) * Math.PI / 4), gr = (v[3] || 1) * Math.sin((v[1] + 1) * Math.PI / 4);
    const base = f * Math.pow(2, v[0] / 1200) / sr * N, vib = o.vib, vr = vib ? vib[0] * (1 + 0.13 * rnd()) : 0, vp = vib ? ran(0, 6) : 0; let ph = ran(0, N), k = 1, b = 0, e = 0;
    for (let i = late; i < n; i++) {
      const j = i - late;
      if (!(j & 31)) { const t = j / sr; let c = 0; if (vib) c += vib[1] * Math.min(1, Math.max(0, t - vib[2]) * 4) * Math.sin(T * vr * t + vp); if (o.scoop) c += o.scoop[0] * Math.exp(-t / o.scoop[1]); if (o.fall && t > o.fall[0]) c += o.fall[1] * (t - o.fall[0]); k = Math.pow(2, c / 1200); b = lit || o.tables ? o.bright(t) : 0; e = o.env(t); }
      ph += base * k; while (ph >= N) ph -= N;
      const x = ph | 0, u = ph - x, s = ((w0[x] + (w0[x + 1] - w0[x]) * u) * (1 - b) + (w1[x] + (w1[x + 1] - w1[x]) * u) * b) * e;
      if (st) { p.l[i] += s * gl; p.r[i] += s * gr; } else p.l[i] += s * gl;
    }
  });
  if (o.air) { let a = 0; for (let i = 0; i < n; i++) { a += (rnd() - a) * 0.35; const s = a * o.air(i / sr); p.l[i] += s; if (st) p.r[i] += s * 0.9; } }
  // a loop you cannot hear: the end of it is faded into what came before its start
  if (o.loop) { const a = Math.floor(o.loop[0] * sr), z = Math.floor(o.loop[1] * sr), x = Math.floor(sr * 0.12); for (const d of [p.l, p.r]) if (d) for (let i = 0; i < x; i++) { const u = i / x; d[z - x + i] = d[z - x + i] * Math.sqrt(1 - u) + d[a - x + i] * Math.sqrt(u); } p.loop = [a / sr, z / sr]; }
  fade(p.l, sr); if (st) fade(p.r, sr); return level(p, o.rms || 0.2);
}
const ad = (a, d, s) => t => (t < a ? t / a : s + (1 - s) * Math.exp(-(t - a) / d));

// a plucked string: a burst going round a delay line, losing its top each trip
function pluck(d, sr, n, m, o, add = 0) {
  const f = hz(m), D = sr / f - o.damp, g = Math.pow(10, -3 / (f * o.ring)), len = Math.floor(D), pick = Math.max(1, Math.floor(D * o.pick)), ex = new Float32Array(len + pick), y = add ? new Float32Array(n) : d;
  let lp = 0; for (let i = 0; i < len; i++) { lp += (rnd() - lp) * o.bright; ex[i] += lp; ex[i + pick] -= lp; }
  let prev = 0;
  for (let i = 0; i < n; i++) { let v = 0; const p = i - D; if (p >= 1) { const j = Math.floor(p), k = p - j; v = y[j] * (1 - k) + y[j + 1] * k; } y[i] = (i < ex.length ? ex[i] : 0) + g * ((1 - o.damp) * v + o.damp * prev); prev = v; }
  if (add) for (let i = 0; i < n; i++) d[i] += y[i] * add;
}
const string = o => m => mono(o.sec, (d, sr, n) => { pluck(d, sr, n, m, o); let pk = 0; for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(d[i])); const f = hz(m); for (let i = 0; i < n; i++) { let v = d[i] / pk; if (o.sub) v = v * 0.55 + o.sub * SIN[Math.floor(f * i / sr * N) & (N - 1)] * Math.exp(-i / sr * o.subd) * Math.min(1, i / 200); d[i] = Math.tanh(v * o.drive); } });
// the big guitar: root, fifth and octave into an amplifier that has had enough
const power = m => mono(0.9, (d, sr, n) => {
  const o = { ring: 3, damp: 0.25, bright: 0.8, pick: 0.13 }; pluck(d, sr, n, m, o, 0.4); pluck(d, sr, n, m + 7, o, 0.32); pluck(d, sr, n, m + 12, o, 0.22);
  let pk = 0, a = 0, b = 0, c = 0; for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(d[i]));
  for (let i = 0; i < n; i++) { const v = Math.tanh(d[i] / pk * 11); a += (v - a) * 0.36; b += (a - b) * 0.36; c += (b - c) * 0.02; d[i] = b - c; }
});
// a piano nobody has tuned since the seventies: two strings a note, a little apart
const piano = m => mono(1.3, (d, sr, n) => {
  const f = hz(m), H = Math.min(14, Math.floor(9000 / f));
  for (const c of [-5, 6]) for (let h = 1; h <= H; h++) { const w = T * f * h * Math.sqrt(1 + 0.0004 * h * h) * Math.pow(2, c / 1200) / sr, k = 2 * Math.cos(w), g = Math.exp(-1 / (sr * (0.75 / (1 + h * 0.35)) * Math.pow(2, (60 - m) / 24))), a = Math.pow(h, -1.05) * (h === 7 ? 0.3 : 1); let y1 = 0, y2 = -Math.sin(w) * a; for (let i = 0; i < n; i++) { const y = k * g * y1 - g * g * y2; y2 = y1; y1 = y; d[i] += y; } }
  for (let i = 0; i < 500; i++) d[i] += rnd() * 0.5 * Math.exp(-i / 90); for (let i = 0; i < 60; i++) d[i] *= i / 60;
});
// a sine dying away, without asking for a sine every time
function ring(d, sr, at, f, a, dec, more = null, k1 = 1, k2 = 1, sec = dec * 8) {
  const w = T * f / sr; if (w > 2.7) return; const g = Math.exp(-1 / sr / dec), k = 2 * g * Math.cos(w), gg = g * g, z = Math.min(d.length, at + Math.floor(sec * sr)); let y1 = 0, y2 = -Math.sin(w) * a / g;
  for (let i = at; i < z; i++) { const y = k * y1 - gg * y2; y2 = y1; y1 = y; const e = i - at < 20 ? (i - at) / 20 : 1; d[i] += y * e * k1; if (more) more[i] += y * e * k2; }
}
// struck metal and glass: partials with their own decays. parts: [ratio, level, seconds]
const struck = (m, sec, parts, knock = 0, rms = 0.2) => mono(sec, (d, sr, n) => { for (const [q, a, dec] of parts) ring(d, sr, 0, hz(m) * q, a, dec); for (let i = 0; i < 400; i++) d[i] += rnd() * knock * Math.exp(-i / 60); for (let i = 0; i < 24; i++) d[i] *= i / 24; }, rms);

// Voices. A vowel is where three peaks sit; a singer is a buzz put through them.
const VOWEL = { a: [730, 1090, 2440], o: [480, 830, 2500], u: [330, 760, 2300], e: [530, 1840, 2480], i: [300, 2200, 2950], m: [260, 1000, 2200] };
function mouth(f, sr, v, size = 1, soft = 1) { const F = VOWEL[v]; return cycle(f, sr, (h, q) => { let a = 0.012; for (let i = 0; i < 3; i++) { const b = [95, 120, 190][i], x = (q / size - F[i]) / b; a += [1, 0.62, 0.34][i] / (1 + x * x); } return a * Math.pow(h, -0.55 * soft) * (q > 4200 ? 0.4 : 1); }, 1); }
const CROWD = [[-14, -0.8, 0.012], [9, 0.7, 0.03], [-4, -0.35, 0], [17, 0.3, 0.042], [-22, 0.9, 0.02], [4, -0.95, 0.035], [12, 0.05, 0.008]];
const singers = (from, to, sec, loop, rms = 0.2) => m => tone(m, sec, { voices: CROWD, tables: (f, sr, i) => { const z = (m < 58 ? 0.94 : 1.12) * (1 + 0.035 * ((i * 5) % 7 - 3) / 3); return [mouth(f, sr, from, z, 1.6), mouth(f, sr, to, z)]; }, bright: t => Math.min(1, t / 0.07), vib: [5.1, 21, 0.12], scoop: [-90, 0.045], env: t => Math.min(1, t / 0.05) * (0.86 + 0.14 * Math.exp(-t / 0.3)), air: t => 0.16 * Math.exp(-t / 0.06) + 0.02, loop, rms });
// n people, each saying something of their own: say(i) → { at, dur, f, to, vowels, pan, size, vol }
function people(sec, n, say, rms, sr = SRL, wrap = false) {
  return wide(sec, (l, r, _, len) => { for (let i = 0; i < n; i++) {
    const q = say(i), A = mouth(q.f, sr, q.vowels[0], q.size), B = mouth(q.f, sr, q.vowels[1], q.size), a = Math.floor(q.at * sr), z = Math.floor(q.dur * sr), gl = q.vol * Math.cos((q.pan + 1) * Math.PI / 4), gr = q.vol * Math.sin((q.pan + 1) * Math.PI / 4); let ph = ran(0, N), k = 1, e = 0, u = 0;
    for (let j = 0; j < z; j++) { let x = a + j; if (x >= len) { if (!wrap) break; x -= len; } if (!(j & 31)) { u = j / z; k = Math.pow(q.to / q.f, u) * (1 + 0.012 * Math.sin(j / sr * 33 + i)); e = Math.min(1, j / sr / 0.03) * Math.min(1, (1 - u) * 4); } ph += q.f * k / sr * N; while (ph >= N) ph -= N; const y = ph | 0, s = (A[y] * (1 - u) + B[y] * u) * e; l[x] += s * gl; r[x] += s * gr; }
  } }, rms, sr);
}

// ── the instruments ──────────────────────────────────────────────────────────
// [lowest, highest, every, draw]: drawn at a few pitches, and played a tone or two either side
const hall3 = x => (h, f) => Math.pow(h, -1) / (1 + Math.pow(f / x, 4));
const INST = {
  upright: [28, 52, 4, string({ sec: 1.3, ring: 1.6, damp: 0.5, bright: 0.32, pick: 0.2, drive: 1.7, sub: 0.36, subd: 3 })],
  bass: [28, 52, 4, string({ sec: 0.8, ring: 1.1, damp: 0.36, bright: 0.7, pick: 0.15, drive: 2.4, sub: 0.5, subd: 3 })],
  rhythm: [48, 80, 4, string({ sec: 0.22, ring: 0.24, damp: 0.2, bright: 0.95, pick: 0.11, drive: 1.2 })],
  power: [36, 48, 3, power],
  piano: [40, 88, 4, piano],
  tuba: [26, 50, 4, m => tone(m, 0.9, { voices: [[0, 0, 0]], dark: (h, f) => Math.exp(-h * 0.42), lit: (h, f) => Math.exp(-h * 0.2), bright: t => 0.25 + 0.75 * Math.exp(-t / 0.07), env: t => Math.min(1, t / 0.018) * (0.55 + 0.45 * Math.exp(-t / 0.12)), scoop: [-110, 0.022], air: t => 0.35 * Math.exp(-t / 0.03) })],
  sub: [26, 50, 4, m => tone(m, 0.7, { sr: SR, voices: [[-4, 0, 0], [5, 0, 0]], dark: (h, f) => Math.exp(-h * 0.5), lit: (h, f) => 1 / h / (1 + Math.pow(f / 1900, 3)), bright: t => Math.exp(-t / 0.075), env: t => Math.min(1, t / 0.004) * (0.6 + 0.4 * Math.exp(-t / 0.1)) })],
  accordion: [48, 88, 4, m => tone(m, 2.3, { voices: [[0, 0, 0], [15, 0.55, 0], [-14, -0.55, 0], [-1200, 0, 0, m > 66 ? 0.35 : 0]], dark: (h, f) => (h % 2 ? 1 : 0.62) * Math.pow(h, -0.8) / (1 + Math.pow(f / 3400, 3)), env: t => Math.min(1, t / 0.022) * (0.88 + 0.12 * Math.exp(-t / 0.1)), air: t => 0.3 * Math.exp(-t / 0.012) + 0.012, loop: [0.3, 2.2] })],
  clarinet: [58, 94, 4, m => tone(m, 1.6, { voices: [[0, 0, 0]], dark: (h, f) => (h % 2 ? 1 : 0.1) * Math.exp(-(h - 1) * 0.3), lit: (h, f) => (h % 2 ? 1 : 0.3) * Math.exp(-(h - 1) * 0.16), bright: t => 0.3 + 0.7 * Math.exp(-t / 0.05), vib: [5, 13, 0.18], scoop: [-60, 0.03], env: t => Math.min(1, t / 0.022) * (0.85 + 0.15 * Math.exp(-t / 0.12)), air: t => 0.05 * Math.exp(-t / 0.05) + 0.02, loop: [0.4, 1.5] })],
  brass: [46, 86, 4, m => tone(m, 1.9, { sr: SR, voices: [[-9, -0.55, 0], [8, 0.5, 0.009], [2, 0.05, 0.004], [-1204, 0, 0.006, m > 64 ? 0.55 : 0]], dark: hall3(900 + hz(m) * 1.2), lit: (h, f) => Math.pow(h, -0.55) / (1 + Math.pow(f / 5200, 3)), bright: t => Math.min(1, t / 0.03) * (0.34 + 0.66 * Math.exp(-Math.max(0, t - 0.03) / 0.13)), scoop: [-130, 0.018], vib: [5.3, 11, 0.25], env: t => Math.min(1, t / 0.016) * (0.62 + 0.38 * Math.exp(-t / 0.12)), air: t => 0.12 * Math.exp(-t / 0.02), loop: [0.7, 1.8] })],
  strings: [54, 90, 4, m => tone(m, 1.9, { sr: SR, voices: [[-13, -0.9, 0], [11, 0.9, 0.01], [-5, -0.4, 0.016], [6, 0.45, 0.004], [17, 0, 0.02]], dark: hall3(2600), lit: hall3(5200), bright: t => 0.55 + 0.45 * Math.exp(-t / 0.15), scatter: 1, vib: [5.8, 16, 0.08], env: t => Math.min(1, t / 0.035) * (0.8 + 0.2 * Math.exp(-t / 0.15)), loop: [0.6, 1.8] })],
  organ: [55, 83, 4, m => tone(m, 0.5, { voices: [[0, -0.3, 0], [7, 0.3, 0]], dark: h => ({ 1: 1, 2: 0.8, 3: 0.55, 4: 0.4, 6: 0.2, 8: 0.16 })[h] || 0, env: ad(0.004, 0.09, 0.45), air: t => 0.6 * Math.exp(-t / 0.004) })],
  celesta: [72, 96, 6, m => struck(m, 1.5, [[1, 1, 0.5], [2, 0.12, 0.3], [3.93, 0.42, 0.16], [9.2, 0.12, 0.05]], 0.12)],
  chime: [55, 79, 6, m => struck(m, 2.6, [[0.5, 0.35, 1.3], [1, 0.8, 1.1], [1.19, 0.18, 0.7], [1.5, 0.45, 0.8], [2, 0.7, 0.65], [2.52, 0.28, 0.4], [3.01, 0.3, 0.28], [4.1, 0.2, 0.16]], 0.2)],
  la: [43, 79, 4, singers('m', 'a', 2.6, [0.6, 2.5])],
  oo: [48, 80, 4, singers('u', 'o', 2.6, [0.6, 2.5])],
};
const KIT = {
  kick: () => mono(0.34, (d, sr, n) => { let ph = 0; for (let i = 0; i < n; i++) { const t = i / sr; ph += T * (52 + 150 * Math.exp(-t / 0.022)) / sr; d[i] = Math.tanh(1.9 * Math.sin(ph) * Math.exp(-t / 0.1)) + rnd() * 0.3 * Math.exp(-t / 0.003); } }, 0.3),
  thud: () => mono(0.4, (d, sr, n) => { let ph = 0, a = 0; for (let i = 0; i < n; i++) { const t = i / sr; ph += T * (62 + 50 * Math.exp(-t / 0.03)) / sr; a += (rnd() - a) * 0.12; d[i] = Math.sin(ph) * Math.exp(-t / 0.13) + a * 1.4 * Math.exp(-t / 0.02); } }, 0.3),
  snare: () => mono(0.3, (d, sr, n) => { let a = 0; for (let i = 0; i < n; i++) { const t = i / sr, x = rnd(), hp = x - a * 0.75; a = x; d[i] = Math.tanh(1.3 * (hp * 0.62 * Math.exp(-t / 0.068) + 0.95 * Math.sin(T * (188 + 70 * Math.exp(-t / 0.012)) * t) * Math.exp(-t / 0.06) + 0.3 * Math.sin(T * 331 * t) * Math.exp(-t / 0.04))); } }, 0.26),
  clap: () => wide(0.3, (l, r, sr, n) => { for (const d of [l, r]) { let a = 0, b = 0; const o = [0, 0.009 + 0.004 * rnd(), 0.02 + 0.004 * rnd(), 0.031]; for (let i = 0; i < n; i++) { const t = i / sr; b += (rnd() - b) * 0.45; const y = b - a; a += (b - a) * 0.1; let e = 0; for (const q of o) if (t >= q) e = Math.max(e, Math.exp(-(t - q) / (q === 0.031 ? 0.055 : 0.005))); d[i] = y * e; } } }, 0.22),
  tom: () => mono(0.4, (d, sr, n) => { let ph = 0; for (let i = 0; i < n; i++) { const t = i / sr; ph += T * (110 + 80 * Math.exp(-t / 0.04)) / sr; d[i] = Math.sin(ph) * Math.exp(-t / 0.12) + rnd() * 0.12 * Math.exp(-t / 0.012); } }, 0.26),
  timpani: () => mono(1.4, (d, sr, n) => { for (let i = 0; i < n; i++) { const t = i / sr, g = 1 + 0.03 * Math.exp(-t / 0.05); d[i] = (Math.sin(T * 65.4 * g * t) + 0.6 * Math.sin(T * 98.1 * g * t) * Math.exp(-t / 0.25) + 0.35 * Math.sin(T * 130.8 * t) * Math.exp(-t / 0.18)) * Math.exp(-t / 0.42) + rnd() * 0.3 * Math.exp(-t / 0.01); } }, 0.26),
  swish: () => mono(0.24, (d, sr, n) => { let a = 0, b = 0; for (let i = 0; i < n; i++) { const t = i / sr; a += (rnd() - a) * 0.6; b += (a - b) * 0.22; d[i] = (a - b) * Math.sin(Math.PI * Math.min(1, t / 0.22)) ** 1.5; } }, 0.16),
  brush: () => mono(0.12, (d, sr, n) => { let a = 0, b = 0; for (let i = 0; i < n; i++) { const t = i / sr; a += (rnd() - a) * 0.5; b += (a - b) * 0.08; d[i] = (a - b) * Math.exp(-t / 0.028) * Math.min(1, i / 60); } }, 0.16),
  hat: () => cymbal(0.07, 0.018, 0.45, 540), open: () => cymbal(0.3, 0.09, 0.45, 540), ride: () => cymbal(0.7, 0.2, 0.6, 410, 3130), crash: () => cymbal(2, 0.55, 0.3, 320),
  tamb: () => mono(0.16, (d, sr, n) => { for (let j = 0; j < 9; j++) { const f = ran(6200, 11000), at = Math.floor(ran(0, 0.02) * sr); for (let i = at; i < n; i++) d[i] += Math.sin(T * f * i / sr) * Math.exp(-(i - at) / sr / 0.03); } let a = 0; for (let i = 0; i < n; i++) { const x = rnd(); d[i] += (x - a) * 1.5 * Math.exp(-i / sr / 0.025); a = x; } }, 0.14),
  // a strap of sleigh bells: a dozen little bells, none of which agree when to ring
  sleigh: () => wide(0.42, (l, r, sr, n) => { for (let j = 0; j < 16; j++) { const f = ran(2900, 5200), pan = rnd(), at = Math.floor((ran(0, 0.022) + (j % 3 === 2 ? 0.055 : 0)) * sr), dec = ran(0.05, 0.13), a = ran(0.4, 1); for (const [q, v] of [[1, 1], [1.51, 0.6], [2.07, 0.4]]) ring(l, sr, at, f * q, a * v, dec, r, 1 - pan * 0.6, 1 + pan * 0.6); } }, 0.14),
  block: () => struck(84, 0.12, [[1, 1, 0.022], [1.52, 0.6, 0.016], [2.9, 0.2, 0.008]], 0.4),
  cowbell: () => mono(0.3, (d, sr, n) => { for (let i = 0; i < n; i++) { const t = i / sr; d[i] = ((T * 562 * t) % T < Math.PI ? 1 : -1) * 0.5 + ((T * 845 * t) % T < Math.PI ? 1 : -1) * 0.5; d[i] *= Math.exp(-t / 0.055); } let a = 0; for (let i = 0; i < n; i++) { a += (d[i] - a) * 0.4; d[i] = a; } }, 0.16),
  noise: () => { const p = mono(2, (d, sr, n) => { for (let i = 0; i < n; i++) d[i] = rnd(); }, 0.3); p.loop = [0, 1.98]; return p; },
  // ── the bar ──
  hey: () => people(0.62, 16, i => { const f = [147, 165, 196, 220, 294, 330][i % 6] * ran(0.94, 1.06); return { at: ran(0, 0.045), dur: ran(0.3, 0.5), f, to: f * ran(0.62, 0.8), vowels: ['e', 'i'], pan: rnd(), size: ran(0.9, 1.15), vol: 1 }; }, 0.26),
  cheer: () => { const p = people(2.2, 26, i => { const f = ran(150, 420); return { at: ran(0, 0.5), dur: ran(0.7, 1.7), f, to: f * ran(0.8, 1.7), vowels: i % 3 ? ['u', 'a'] : ['i', 'e'], pan: rnd(), size: ran(0.88, 1.2), vol: ran(0.5, 1) }; }, 0.22); for (const d of [p.l, p.r]) { let a = 0; for (let i = 0; i < d.length; i++) { a += (rnd() - a) * 0.3; const t = i / p.sr; d[i] += a * 0.22 * Math.min(1, t * 5) * Math.exp(-t / 0.9); } } return p; },
  chatter: () => { const p = people(6, 110, i => { const f = i % 2 ? ran(105, 165) : ran(180, 290), v = 'aoueiaem'; return { at: ran(0, 6), dur: ran(0.09, 0.3), f, to: f * ran(0.75, 1.3), vowels: [v[Math.floor(ran(0, 8))], v[Math.floor(ran(0, 8))]], pan: rnd(), size: ran(0.9, 1.15), vol: ran(0.3, 1) }; }, 0.12, 24000, true); p.loop = [0, 6]; return p; },
  hic: () => people(0.24, 1, () => ({ at: 0, dur: 0.17, f: 260, to: 610, vowels: ['i', 'u'], pan: 0, size: 1.05, vol: 1 }), 0.24),
  glass: () => struck(84, 1.1, [[1, 1, 0.36], [2.32, 0.5, 0.2], [4.25, 0.3, 0.1], [6.63, 0.15, 0.05], [1.004, 0.4, 0.42]], 0.25),
  mug: () => struck(60, 0.4, [[1, 1, 0.07], [2, 0.5, 0.06], [4.02, 0.55, 0.11], [9.6, 0.25, 0.05]], 1.2, 0.24),
  tick: () => struck(84, 0.5, [[1, 1, 0.1], [2.71, 0.8, 0.07], [5.1, 0.5, 0.04]], 1.6),
  // lips, and something hot
  slurp: () => mono(0.36, (d, sr, n) => { let x1 = 0, x2 = 0; for (let i = 0; i < n; i++) { const t = i / sr, u = t / 0.34, f = 480 + 2300 * u * u, w = T * f / sr, q = 0.985, g = 0.45 + 0.55 * Math.max(0, Math.sin(T * (24 + 20 * u) * t)); const y = rnd() * g + 2 * q * Math.cos(w) * x1 - q * q * x2; x2 = x1; x1 = y; d[i] = y * Math.min(1, t * 40) * Math.min(1, (1 - Math.min(1, u)) * 7); } }),
  fizz: () => wide(0.7, (l, r, sr, n) => { for (let j = 0; j < 70; j++) { const at = Math.floor(sr * 0.6 * Math.pow(ran(0, 1), 1.7)), f = ran(3200, 8200), L = Math.floor(sr * 0.012), p = rnd(), a = ran(0.3, 1) * (1 - at / n); for (let i = 0; i < L && at + i < n; i++) { const s = a * Math.sin(T * f * (1 + i / L * 0.3) * i / sr) * Math.sin(Math.PI * i / L); l[at + i] += s * (1 - p); r[at + i] += s * (1 + p); } } let a = 0; for (let i = 0; i < n; i++) { const x = rnd(), s = (x - a) * 0.12 * Math.exp(-i / sr / 0.2); a = x; l[i] += s; r[i] += s; } }, 0.16),
  crunch: () => mono(0.26, (d, sr, n) => { for (let j = 0; j < 26; j++) { const at = Math.floor(sr * 0.2 * Math.pow(ran(0, 1), 1.6)), L = Math.floor(sr * ran(0.004, 0.016)), a = ran(0.4, 1) * (1 - at / n * 0.8), c = ran(0.25, 0.8); let q = 0, z = 0; for (let i = 0; i < L && at + i < n; i++) { q += (rnd() - q) * c; z += (q - z) * 0.05; d[at + i] += (q - z) * a * Math.exp(-i / L * 3); } } }, 0.3),
  smash: () => wide(1.1, (l, r, sr, n) => { for (let j = 0; j < 34; j++) { const at = Math.floor(sr * (j < 9 ? ran(0, 0.02) : 0.5 * ran(0, 1) ** 1.8)), f = ran(1500, 7600), dec = ran(0.02, j < 9 ? 0.22 : 0.09), p = rnd(), a = ran(0.3, 1) * (j < 9 ? 1.2 : 0.8); ring(l, sr, at, f, a, dec, r, 1 - p * 0.8, 1 + p * 0.8); ring(l, sr, at, f * 2.32, a * 0.5, dec, r, 1 - p * 0.8, 1 + p * 0.8); } let a = 0; for (let i = 0; i < n; i++) { const x = rnd(), s = (x - a) * 1.3 * Math.exp(-i / sr / 0.035); a = x; l[i] += s; r[i] += s; } }, 0.24),
  // two good glasses meeting: a fifth apart, each slightly out with itself, so they shimmer
  clink: () => wide(3, (l, r, sr, n) => { for (const [f, p, at] of [[1568, -0.45, 0], [2349, 0.45, 0.007], [3136, 0.1, 0.012]]) for (const [q, a, dec] of [[1, 1, 1], [1.0025, 0.7, 1.15], [2.42, 0.4, 0.5], [2.426, 0.28, 0.6], [4.35, 0.26, 0.24], [6.8, 0.16, 0.1]]) ring(l, sr, Math.floor(at * sr), f * q, a, dec, r, 1 - p, 1 + p); for (let i = 0; i < 300; i++) { const s = rnd() * 2 * Math.exp(-i / 40); l[i] += s; r[i] += s; } }, 0.24),
  boom: () => wide(1.7, (l, r, sr, n) => { let ph = 0, a = 0, b = 0, c = 0; for (let i = 0; i < n; i++) { const t = i / sr; ph += T * (38 + 60 * Math.exp(-t / 0.07)) / sr; const w = 0.16 * Math.exp(-t / 0.22) + 0.012; a += (rnd() - a) * w; b += (rnd() - b) * w; c = Math.sin(ph) * Math.exp(-t / 0.24); l[i] = Math.tanh(c * 1.1 + a * 3.2 * Math.exp(-t / 0.42)); r[i] = Math.tanh(c * 1.1 + b * 3.2 * Math.exp(-t / 0.42)); } }, 0.28),
  crackle: () => wide(1.6, (l, r, sr, n) => { for (let j = 0; j < 90; j++) { const at = Math.floor(sr * ran(0, 1.45)), p = rnd(), a = ran(0.2, 1) * (1 - at / n), L = Math.floor(sr * ran(0.002, 0.007)); let q = 0; for (let i = 0; i < L && at + i < n; i++) { const x = rnd(), s = (x - q) * a * Math.exp(-i / L * 3); q = x; l[at + i] += s * (1 - p); r[at + i] += s * (1 + p); } } }, 0.12),
  cork: () => mono(0.16, (d, sr, n) => { let ph = 0; for (let i = 0; i < n; i++) { const t = i / sr; ph += T * (330 + 900 * Math.min(1, t / 0.03)) / sr; d[i] = Math.sin(ph) * Math.exp(-t / 0.018) + rnd() * 0.6 * Math.exp(-t / 0.006); } }, 0.24),
  water: () => { const p = mono(4, (d, sr, n) => { let a = 0, b = 0; const x = new Float32Array(n + 4000); for (let i = 0; i < x.length; i++) { const q = rnd(); a += (q - a) * 0.035; b += (q - b) * 0.25; x[i] = a * 2.2 + b * 0.35; } for (let i = 0; i < n; i++) { const w = Math.min(1, i / 4000); d[i] = x[i] * w + (i < 4000 ? x[n + i] * (1 - w) : 0); } }, 0.2, SRL); p.loop = [0, 3.98]; return p; },
};
function cymbal(sec, dec, metal, base, ping = 0) {
  return mono(sec, (d, sr, n) => { let a = 0, b = 0; for (let i = 0; i < n; i++) { const t = i / sr; let s = 0; for (const m of [2, 3.01, 4.16, 5.43, 6.79, 8.21]) s += (base * m * t) % 1 < 0.5 ? 1 : -1; const x = s / 6 * metal + rnd() * (1 - metal), y = x - a; a = x; const z = y - b; b = y; d[i] = z * Math.exp(-t / dec) * Math.min(1, i / 20) + (ping ? 0.25 * Math.sin(T * ping * t) * Math.exp(-t / 0.12) : 0); } }, 0.14);
}
function room(sr) {                                       // a wooden bar full of coats: short, warm, wide
  const n = Math.floor(sr * 1.7), out = { l: new Float32Array(n), r: new Float32Array(n), sr };
  for (const d of [out.l, out.r]) { let a = 0; for (let i = Math.floor(sr * 0.012); i < n; i++) { const t = i / sr; a += (rnd() - a) * (0.75 * Math.exp(-t / 0.5) + 0.06); d[i] = a * Math.exp(-t / 0.34); } for (let j = 0; j < 9; j++) { const at = Math.floor(sr * ran(0.009, 0.06)); d[at] += rnd() * 2.2; } }
  let e = 0; for (let i = 0; i < n; i++) e += out.l[i] * out.l[i]; e = 1 / Math.sqrt(e); for (let i = 0; i < n; i++) { out.l[i] *= e; out.r[i] *= e; } return out;
}

// ── the band ─────────────────────────────────────────────────────────────────
//                gain   pan   room  pump
const CHANNEL = {
  drums:    [0.88,  0,     0.07, 0], tops: [0.9, 0.3, 0.1, 0], bells: [0.9, -0.3, 0.2, 0],
  low:      [0.74,  0,     0,    1], lead: [1, 0.1, 0.26, 1], second: [0.85, -0.5, 0.26, 1], third: [0.85, 0.55, 0.3, 1],
  comp:     [0.9,  -0.55,  0.2,  1], pad: [0.85, 0, 0.45, 1], spark: [0.9, 0.5, 0.6, 1],
  crowd:    [1,     0,     0.36, 1], drunk: [0.85, 0.7, 0.3, 1],
};

// ctx: hand in a context (an OfflineAudioContext, for the film). log, solo ('music' | 'fx') are for the test.
export function createSound({ ctx: given = null, log = null, solo = '' } = {}) {
  const AC = typeof window !== 'undefined' ? (window.AudioContext || window.webkitAudioContext) : null, offline = !!(given && given.startRendering);
  let ctx = null, muted = false, ducked = false, dead = false, t0 = null;
  let master, duckG, dip, tape, wow, flutter, filt, breathe, pump, dry, verbIn, conv, fx, fxVerb, murmur, river, riverF;
  const ch = {}, raw = new Map(), bufs = new Map(), chores = [];

  // drawing, a little at a time. What the first round needs comes first.
  const FIRST = ['kick', 'swish', 'brush', 'sleigh', 'upright', 'piano', 'clarinet', 'celesta', 'hat', 'thud', 'noise', 'glass', 'mug', 'slurp', 'room', 'snare', 'crash', 'brass', 'crunch', 'smash', 'water', 'tuba', 'accordion', 'la', 'oo', 'hey', 'clink', 'strings', 'chatter'];
  const want = []; let warmed = 0;
  for (const k of [...FIRST, ...Object.keys(KIT), ...Object.keys(INST)]) { if (want.some(w => w[0] === k)) continue; if (INST[k]) { const [a, z, d] = INST[k]; for (let m = a; m <= z; m += d) want.push([k, k + m, () => INST[k][3](m)]); } else want.push([k, k, k === 'room' ? () => room(ctx ? ctx.sampleRate : SR) : KIT[k]]); }
  for (const [, id, fn] of want) chores.push(() => { if (!raw.has(id)) raw.set(id, fn()); });
  const clock = () => (typeof performance !== 'undefined' ? performance.now() : 0);
  function draw(ms) { for (const a = clock(); chores.length && clock() - a < ms;) chores.shift()(); }
  function buf(id) {                                    // null while it has not been drawn yet
    let b = bufs.get(id); if (b) return b; const p = raw.get(id); if (!p || !ctx) return null;
    b = ctx.createBuffer(p.r ? 2 : 1, p.l.length, p.sr); b.copyToChannel(p.l, 0); if (p.r) b.copyToChannel(p.r, 1); b.loopAt = p.loop || null; bufs.set(id, b); return b;
  }

  const G = (v, to) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  // always two channels wide: a panner is 3 dB quieter on a mono input, so its level would hang on whoever else is playing
  const both = n => { n.channelCount = 2; n.channelCountMode = 'explicit'; return n; };
  const panner = (p, to) => { if (!p || !ctx.createStereoPanner) return to; const n = both(ctx.createStereoPanner()); n.pan.value = p; n.connect(to); return n; };
  function filter(type, f, q, to) { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; if (to) n.connect(to); return n; }
  function squeeze(th, knee, ratio, a, r, to) { const c = ctx.createDynamicsCompressor(); c.threshold.value = th; c.knee.value = knee; c.ratio.value = ratio; c.attack.value = a; c.release.value = r; c.connect(to); return c; }
  function lfo(f, to) { const o = ctx.createOscillator(); o.frequency.value = f; o.connect(to); o.start(); return o; }

  function build() {
    master = G(muted ? 0 : 1, ctx.destination);
    const ceil = ctx.createWaveShaper(), curve = new Float32Array(4097);
    for (let i = 0; i < 4097; i++) { const x = (i / 2048 - 1) * 2, a = Math.abs(x); curve[i] = Math.sign(x) * (a < 0.62 ? a : 0.62 + 0.22 * Math.tanh((a - 0.62) / 0.22)); }
    ceil.curve = curve; ceil.connect(master);
    const into = G(0.5, ceil), lim = squeeze(-7, 3, 14, 0.002, 0.09, G(LOUD, into)), glue = squeeze(-16, 14, 2.4, 0.012, 0.18, lim);
    duckG = G(ducked ? 0.16 : 1, glue);
    dip = G(1, solo === 'fx' ? null : duckG); filt = filter('lowpass', 18000, 0.3, dip); breathe = filter('lowpass', 18000, 0.2, filt);
    tape = ctx.createDelay(0.1); tape.delayTime.value = 0.03; tape.connect(breathe);      // moving a delay line bends everything on it together
    wow = G(0, tape.delayTime); lfo(0.55, wow); lfo(0.83, G(0.4, wow)); flutter = G(0, tape.delayTime); lfo(5.7, flutter);
    const air = ctx.createBiquadFilter(), warm = ctx.createBiquadFilter(); air.type = 'highshelf'; air.frequency.value = 5200; air.gain.value = 4.5; air.connect(tape); warm.type = 'lowshelf'; warm.frequency.value = 95; warm.gain.value = -2.5; warm.connect(air);
    dry = G(MUSIC, warm); pump = G(1, dry);
    conv = ctx.createConvolver(); conv.normalize = false; verbIn = filter('highpass', 240, 0.5, conv); conv.connect(G(VERB, dry));
    for (const k in CHANNEL) { const [g, p, v, side] = CHANNEL[k]; ch[k] = both(G(g)); const n = panner(p, side ? pump : dry); ch[k].connect(n); if (v) ch[k].connect(G(v, verbIn)); }
    fx = G(FXG, solo === 'music' ? null : duckG); fx.quiet = false;
    const cv = ctx.createConvolver(); cv.normalize = false; cv.connect(G(VERB * 1.1, fx)); fxVerb = G(1, cv); conv.twin = cv;
    murmur = G(0, duckG); river = G(0, duckG); riverF = filter('lowpass', 900, 0.4, river);
    if (offline) { while (chores.length) chores.shift()(); }
  }
  let beds = false;
  function bedsOn() {                                   // loops that run all night
    if (!conv.buffer && raw.has('room')) { if (raw.get('room').sr !== ctx.sampleRate) raw.set('room', room(ctx.sampleRate)); conv.buffer = conv.twin.buffer = buf('room'); }     // it must be drawn at the context's own rate
    if (beds || !buf('chatter') || !buf('water')) return; beds = true;
    for (const [id, to] of [['chatter', murmur], ['water', riverF]]) { const s = ctx.createBufferSource(); s.buffer = buf(id); s.loop = true; s.loopEnd = s.buffer.loopAt[1]; s.connect(to); s.start(); }
  }

  // ── playing one note ───────────────────────────────────────────────────────
  const ends = new Float64Array(MAX_VOICES), recent = []; let rec = 0;
  function slot(t, end, must) { let first = 0; for (let i = 0; i < MAX_VOICES; i++) { if (ends[i] <= t) { ends[i] = end; return true; } if (ends[i] < ends[first]) first = i; } if (must) ends[first] = end; return must; }
  function voice(b, t, dur, vol, to, rate, rel, keep) {
    if (!b || vol < 0.003) return null;
    const held = b.loopAt && dur > 0, life = held ? dur : Math.min(dur || 1e9, b.duration / rate); if (!slot(t, t + life + rel * 3, keep)) return null;
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; if (rate !== 1) s.playbackRate.value = rate; if (held) { s.loop = true; s.loopStart = b.loopAt[0]; s.loopEnd = b.loopAt[1]; }
    g.gain.value = 0; g.gain.setValueAtTime(vol, t); s.connect(g); g.connect(to); s.start(t);
    if (dur && (held || dur < b.duration / rate)) { g.gain.setTargetAtTime(0, t + dur, rel); s.stop(t + dur + rel * 7); }
    s.g = g; s.t = t; s.onended = () => { s.disconnect(); g.disconnect(); };
    if (!keep) { recent[rec] = s; s.end = t + life + rel * 7; rec = (rec + 1) % MAX_VOICES; }
    return s;
  }
  function choke(t, tc = 0.03) { for (const s of recent) { if (!s || s.end < t) continue; try { s.g.gain.cancelScheduledValues(t); if (s.t >= t) s.stop(t); else { s.g.gain.setTargetAtTime(0, t, tc); s.stop(t + tc * 7); } } catch { /* it had finished */ } } recent.length = 0; rec = 0; }
  function pitch(inst, m) { const [a, z, d] = INST[inst], r = clamp(a + Math.round((m - a) / d) * d, a, a + Math.floor((z - a) / d) * d); return [buf(inst + r), Math.pow(2, (m - r) / 12)]; }
  // nobody at a party plays exactly on it: a few milliseconds, a little harder or softer, the same every night
  let hand = 1; const loose = () => { hand = (hand * 16807) % 2147483647; return (hand / 2147483647 - 0.5) * 2; };
  const FEEL = { title: 0.007, swing: 0.006, humppa: 0.004, disco: 0, ska: 0.003, chaos: 0.007, finale: 0.007, verse: 0.012 };
  function note(chan, inst, m, t, dur, vol, rel = 0.05) { const f = (part && FEEL[part.g]) || 0; t += f * (1 + loose()); vol *= 1 + 0.1 * loose(); const [b, r] = pitch(inst, m); const s = voice(b, t, dur, vol, ch[chan], r, rel, false); if (log) log.push({ t, v: chan, inst, m, dur, part: part && part.g }); return s; }
  const hit = (id, t, vol, chan = 'drums', rate = 1, dur = 0) => { if (log && (id === 'kick' || id === 'thud' || id === 'snare')) log.push({ t, v: id, part: part && part.g }); const f = (part && FEEL[part.g]) || 0; return voice(buf(id), t + f * 0.6 * (1 + loose()), dur, vol * (1 + 0.09 * loose()), ch[chan], rate, 0.02, false); };
  function side(t, to, back) { pump.gain.setTargetAtTime(to, t, 0.006); pump.gain.setTargetAtTime(1, t + 0.05, back); }

  // ── where we are in the music ──────────────────────────────────────────────
  let part = null, step = 0, next = 0, dur = 0.12, wave = 0, mode = '', woozy = 0, sober = -1, quiet = 0, surging = 0, pass = 0, key = 0, chord = { root: 0, iv: KIND[''] };
  function rung(i, from) { const r = chord.root + key; let m = Math.ceil(from); for (let left = i; ; m++) if (chord.iv.includes(mod(m - r, 12)) && left-- === 0) return m; }
  const under = (m, n = 1) => { const r = chord.root + key; let u = m; while (n--) { u -= 3; while (!chord.iv.includes(mod(u - r, 12))) u--; } return u; };
  const low = (pc, lo = 29) => lo + mod(pc + key - lo, 12);

  // the crowd, and the accordion player who has stopped keeping up
  function along(m, l, t) {
    const CROWD_AT = wave === 6 ? 0 : -12;               // an octave for the whole tune, never note by note, or it stops being the tune
    const n = SING[wave] || 0, d = l * dur * 0.94;
    if (n) { const v = n * (mode === 'end' ? 1 : 0.8 + 0.4 * woozy), late = 0.012 + woozy * 0.03; const k = m + CROWD_AT; note('crowd', 'la', k, t + late, d, 0.46 * v, 0.07); if (n > 0.3) note('crowd', 'la', k - 12, t + late * 1.6, d, 0.5 * v, 0.08); if (n > 0.7) note('crowd', 'la', under(k), t + late * 0.6, d, 0.26 * v, 0.08); }
    if (wave >= 3 && wave < 7) {
      const u = m + CROWD_AT, late = 0.03 + woozy * 0.075, s = note('drunk', 'accordion', u, t + late, d, 0.1 + 0.12 * woozy, 0.05);
      if (s && s.detune && woozy > 0.3 && now > sober) { s.detune.setValueAtTime(-150 * woozy, t + late); s.detune.linearRampToValueAtTime(woozy * 14, t + late + 0.09 + 0.05 * woozy); }     // it slides up to every note
    }
  }
  const tune = (st, f) => { const s = part.song; if (s.at[st]) f(s.at[st] + key, s.len[st]); };
  const other = (st, f) => { const s = part.song.line2; if (s.at[st]) f(s.at[st] + key, s.len[st]); };

  function walk(st, bar, q) {                           // four in a bar: root, third, fifth, and a semitone short of the next one
    const r = low(chord.root, 31); if (q === 0) return r; if (q === 1) return r + chord.iv[1]; if (q === 2) return low(chord.root + chord.iv[2], 31);
    const nx = low(part.song.harm[((bar + 1) % part.song.bars) * 2].root, 31); return nx > r ? nx - 1 : nx + 1;
  }

  const split = bar => part.song.harm[bar * 2].name !== part.song.harm[bar * 2 + 1].name;
  const GROOVE = {
    // a trio and a clarinet by the fire
    title(st, s, bar, t) {
      if (s % 4 === 0) hit('sleigh', t, s % 8 ? 0.2 : 0.13, 'bells'); if (s === 4 || s === 12) hit('swish', t, 0.34, 'tops'); if (s === 6 || s === 14) hit('brush', t, 0.2, 'tops');
      if (s === 0 || s === 8) note('low', 'upright', s ? low(chord.root + 7, 31) : low(chord.root, 31), t, dur * 6.5, 0.62);
      if (s === 6 || s === 12) for (let i = 0; i < 3; i++) note('comp', 'piano', rung(i, 58), t + i * 0.01, dur * 3, 0.12);
      tune(st, (m, l) => { note('spark', 'celesta', m + 12, t, 0, 0.32); note('lead', 'piano', m, t, l * dur, 0.2); });
    },
    // 1. cosy swing: brushes, a walking bass, sleigh bells, clarinet then the section
    swing(st, s, bar, t) {
      const B = bar >= 8;
      if (s % 4 === 0) hit('sleigh', t, s % 8 === 4 ? 0.27 : 0.16, 'bells'); if (s % 4 === 2 && B) hit('sleigh', t, 0.12, 'bells');
      if (s === 4 || s === 12) { hit('swish', t - 0.03, 0.5, 'tops'); hit('hat', t, 0.26, 'tops'); } if ('x...x.x.x...x.x.'[s] === 'x') hit(B ? 'ride' : 'brush', t, B ? 0.24 : 0.36, 'tops');
      if (s % 8 === 0) hit('thud', t, 0.28);
      if (B && bar % 4 === 3 && (s === 8 || s === 10 || s === 14)) hit('snare', t, 0.26);
      if (s % 4 === 0 && (B || bar % 4 === 3 || s % 8 === 0)) note('low', 'upright', B || bar % 4 === 3 ? walk(st, bar, s / 4) : s ? low(chord.root + 7, 31) : low(chord.root, 31), t, dur * (B ? 3.8 : 6.5), 0.8);
      if (s === 0 || (s === 8 && split(bar))) for (let i = 0; i < 2; i++) note('pad', 'strings', rung(i, 57), t, dur * (split(bar) ? 7 : 15), 0.09, 0.2);
      if ((bar % 2 ? s === 2 || s === 8 : s === 6 || s === 14)) for (let i = 0; i < 3; i++) note('comp', 'piano', rung(i, 58), t + i * 0.006, dur * 1.7, 0.42);
      tune(st, (m, l) => {
        if (!B) { const d = l * dur * (l > 4 ? 0.88 : 0.78); note('lead', 'clarinet', m, t, d, 0.5); note('second', 'clarinet', Math.max(58, under(m, 2)), t, d, 0.26); if (bar % 2 === 0 || s === 0) note('spark', 'celesta', m + 12, t, 0, 0.26); }
        else { note('lead', 'brass', m, t, l * dur * (l > 4 ? 0.8 : 0.55), 0.44); note('second', 'brass', under(m), t, l * dur * (l > 4 ? 0.8 : 0.55), 0.28); note('second', 'brass', under(m, 2), t, l * dur * (l > 4 ? 0.8 : 0.55), 0.24); }
      });
      // the clarinet talks in the gaps
      if (B && (bar % 2 === 1 || bar === 11) && s >= 8 && s % 2 === 0) note('third', 'clarinet', rung([0, 2, 1, 3][(s - 8) / 2], 76), t, dur * 1.8, 0.3);
      if (!B && (bar === 3 || bar === 7) && s >= 6 && s % 2 === 0) note('spark', 'celesta', rung((s - 6) / 2, 77), t, 0, 0.26);
    },
    // 2. humppa: tuba, accordion, and no way of standing still
    humppa(st, s, bar, t) {
      const B = bar >= 10, tag = bar >= 18, last = tag && bar === 19;
      if (!last) {
        if (s % 8 === 0) { hit('thud', t, 0.62); note('low', 'tuba', s ? low(chord.root + 7, 26) : low(chord.root, 26), t, dur * 3, 0.95, 0.03); }
        if (s % 8 === 4) { hit('snare', t, 0.36); hit('hat', t, 0.4, 'tops'); for (let i = 0; i < 3; i++) note('comp', 'accordion', rung(i, 60), t, dur * 1.4, 0.21, 0.02); }
        if (s % 4 === 2) hit('tamb', t, 0.2, 'tops', 1.1); if (bar % 4 === 3 && s >= 12) note('low', 'tuba', low(chord.root, 26) + (s - 12), t, dur, 0.7, 0.02);
        if (s % 2 === 0) hit('block', t, s % 8 === 6 ? 0.24 : 0.07, 'tops', s % 4 ? 0.8 : 1); if (bar % 4 === 3 && s > 9) hit('snare', t, 0.12 + 0.03 * (s - 9));
      } else if (s === 4 || s === 8) { hit('snare', t, 0.6); hit('thud', t, 0.7); hit('cowbell', t, 0.4, 'tops', s === 4 ? 1.2 : 1); note('low', 'tuba', s === 4 ? low(7, 26) : low(0, 26), t, dur * 2, 1); }
      if (bar === 0 && s === 0) hit('crash', t, 0.3, 'tops');
      if (bar === 1 && s >= 8) { note('second', 'accordion', rung(0, 67) + [0, 2, 4, 5, 7, 9, 11, 12][s - 8], t, dur, 0.2, 0.02); }
      tune(st, (m, l) => {
        const cut = l * dur * (l === 4 ? 0.7 : 0.88);
        if (l >= 4) note('lead', 'accordion', m + 1, t - 0.035, 0.035, 0.2, 0.008);                       // the little crushed note in front
        note('lead', 'accordion', m, t, cut, 0.42, 0.025); note('lead', 'accordion', under(m), t, cut, 0.2, 0.025);
        if (bar >= 6) note('third', 'clarinet', m + 12, t, cut, 0.3, 0.02); if (B) note('second', 'brass', m - 12, t, cut, 0.3, 0.03);
      });
      if (!tag && (bar % 4 === 1) && s >= 8 && s % 2 === 0 && bar > 2) note('third', 'clarinet', rung([3, 2, 1, 2][(s - 8) / 2], 74), t, dur * 1.2, 0.24, 0.02);
    },
    // 3. disco: Kuusipuu in sequins
    disco(st, s, bar, t) {
      if (s % 4 === 0) { hit('kick', t, 0.72); side(t, 0.42, 0.075); } if (s % 8 === 4) { hit('clap', t, 0.42); hit('snare', t, 0.2); }
      if (s % 4 === 2) hit('open', t, 0.42, 'tops', 1, dur * 1.6); hit('hat', t, s % 2 ? 0.12 : 0.2, 'tops'); if (s % 2 === 0) hit('tamb', t, s % 4 ? 0.2 : 0.1, 'bells');
      if (s % 2 === 0) { const r = low(chord.root, 28), up = s % 4 === 2; note('low', 'sub', s === 14 ? r + 7 : up ? r + 12 : r, t, dur * 1.5, up ? 0.62 : 0.78, 0.02); }
      if ('..x..xx...x..x.x'[s] === 'x') for (let i = 0; i < 3; i++) note('comp', 'rhythm', rung(i, 62), t + i * 0.005, 0, 0.3);
      if ((s === 0 || s === 6 || s === 12) && bar % 2 === 0 || bar % 2 && (s === 3 || s === 6 || s === 10)) for (let i = 0; i < 3; i++) note('second', 'piano', rung(i, 64), t, dur * 2.4, 0.22);
      if (s === 0 || (s === 8 && split(bar))) for (let i = 0; i < 3; i++) note('pad', 'oo', rung(i, 57), t, dur * (split(bar) ? 7 : 15), 0.13, 0.15);
      tune(st, (m, l) => { note('lead', 'strings', m + 12, t, l * dur * 0.95, 0.4, 0.06); note('lead', 'strings', m, t, l * dur * 0.95, 0.34, 0.06); });
      if (bar % 4 === 3 && s >= 6 && s % 2 === 0) for (let i = 0; i < 2; i++) note('third', 'brass', rung(i + (s === 14 ? 1 : 0), 65), t, dur * 1.1, 0.34, 0.02);
      if (bar % 4 === 1 && s >= 8) note('pad', 'strings', rung(Math.floor((s - 8) / 1.4), 72), t, dur * 1.2, 0.17, 0.05);          // the run up
      if ((s * 5 + bar * 3) % 8 < 3) note('spark', 'celesta', rung((s * 3 + bar) % 5, 84), t, 0, s % 4 ? 0.12 : 0.2);                 // champagne
      if (bar % 4 === 0 && s === 0) { hit('cork', t, 0.55, 'spark'); hit('fizz', t + 0.05, 0.5, 'spark'); hit('crash', t, 0.24, 'tops'); }
      if (bar % 4 === 3 && s >= 12) hit('tom', t, 0.42, 'drums', 1.5 - (s - 12) * 0.17);
    },
    // 4. ska, until the guitars get in
    ska(st, s, bar, t) {
      const punk = bar >= 8, end = bar >= 15;
      if (punk ? s % 8 === 0 || s === 10 : s === 0 || s === 8 || s === 6) { hit('kick', t, 0.66); if (punk && s % 8 === 0) side(t, 0.62, 0.05); } if (s % 8 === 4) hit('snare', t, 0.62);
      if (punk) { if (s % 4 === 0) hit(end ? 'crash' : 'open', t, end ? 0.2 : 0.34, 'tops', 1.05, dur * 3); } else if (s % 2 === 0) hit('hat', t, s % 4 === 2 ? 0.34 : 0.16, 'tops');
      if (s % 4 === 2) { for (let i = 0; i < 3; i++) { note('comp', 'rhythm', rung(i, 64), t + i * 0.004, 0, punk ? 0.24 : 0.42); if (!punk) note('second', 'organ', rung(i, 62), t, dur * 1.1, 0.16, 0.01); } }
      if (s % 2 === 0) { const r = low(chord.root, 30), w = [0, 0, chord.iv[1], chord.iv[1], chord.iv[2], chord.iv[2], 9, 7][s >> 1]; note('low', 'bass', punk ? r : r + w, t, dur * 1.7, 0.78, 0.02); }
      if (punk && s % 2 === 0) note('pad', 'power', low(chord.root, 36), t, dur * (s % 4 ? 1.1 : 1.8), s % 4 ? 0.26 : 0.36, 0.015);
      tune(st, (m, l) => { const d = l * dur * (l > 4 ? 0.85 : 0.6); note('lead', 'brass', m, t, d, 0.5, 0.025); note('second', 'brass', under(m), t, d, 0.3, 0.025); if (punk) note('third', 'brass', m + 12, t, d, 0.24, 0.025); });
      if (!punk && bar % 4 === 3 && (s === 6 || s === 10 || s === 14)) for (let i = 0; i < 3; i++) note('third', 'brass', rung(i, 67), t, dur * 1.1, 0.24, 0.02);
      if (punk && bar % 2 === 1 && s === 12) hit('hey', t, 0.42, 'crowd'); if (!punk && bar % 4 === 1 && (s === 4 || s === 12)) hit('hey', t, 0.24, 'crowd', 1.1);
      if (s % 4 === 0) hit('sleigh', t, 0.18, 'bells'); if ((bar === 0 || bar === 8) && s === 0) hit('crash', t, 0.34, 'tops'); if (bar === 7 && s >= 8) hit(s % 2 ? 'snare' : 'tom', t, 0.4, 'drums', 1.3 - (s - 8) * 0.06);
    },
    // 5. everybody at once
    chaos(st, s, bar, t) {
      const B = bar >= 8;
      if (s % 4 === 0) { hit('kick', t, 0.7); side(t, 0.5, 0.07); } if (s % 8 === 4) { hit('snare', t, 0.44); hit('clap', t, 0.34); } if (s % 4 === 2) hit('open', t, 0.34, 'tops', 1, dur * 1.5);
      if (s % 2 === 0) hit('sleigh', t, s % 4 ? 0.3 : 0.18, 'bells'); if ('x..x..x...x.x...'[s] === 'x') hit('cowbell', t, 0.2, 'tops', B ? 1.12 : 1);
      if (s % 8 === 0) note('low', 'tuba', s ? low(chord.root + 7, 27) : low(chord.root, 27), t, dur * 3, 0.72, 0.03); if (s % 2 === 0) note('low', 'sub', low(chord.root, 29) + (s % 4 ? 12 : 0), t, dur * 1.4, 0.44, 0.02);
      if (s % 4 === 2) for (let i = 0; i < 3; i++) note('comp', 'accordion', rung(i, 60), t, dur * 1.2, 0.16, 0.02); if (B && s % 4 === 0) note('pad', 'power', low(chord.root, 36), t, dur * 3, 0.24, 0.02);
      tune(st, (m, l) => { note('lead', bar % 8 < 4 ? 'brass' : 'accordion', m, t, l * dur * 0.8, 0.36, 0.03); if (B) note('lead', 'strings', m + 12, t, l * dur * 0.9, 0.26, 0.05); });
      other(st, (m, l) => { const i = bar % 8 < 4 ? 'clarinet' : bar % 8 < 6 ? 'brass' : 'strings'; note('third', i, m > 83 ? m : m + (i === 'brass' ? 0 : 12), t, l * dur * 0.85, 0.3, 0.03); });
      if ((s * 7 + bar) % 8 < 2) note('spark', 'celesta', rung((s + bar) % 6, 84), t, 0, 0.13);
      if (bar % 4 === 3 && s === 8) swoop(t, dur * 8, 'spark', 0.12, bar % 8 === 3); if (bar % 4 === 3 && s >= 12) hit('tom', t, 0.42, 'drums', 1.5 - (s - 12) * 0.2); if (bar % 8 === 0 && s === 0) hit('crash', t, 0.32, 'tops');
      if (bar % 4 === 1 && s === 12 || bar % 8 === 7 && s === 8) hit('hey', t, 0.34, 'crowd');
    },
    // 6. arms round shoulders, three in a bar, the whole bar singing
    finale(st, s, bar, t) {
      const B = bar >= 8;
      if (s === 0) { hit('kick', t, 0.72); hit('timpani', t, 0.34, 'drums', hz(low(chord.root, 31)) / 65.4); note('low', 'tuba', low(chord.root, 26), t, dur * 4, 0.8, 0.04); note('low', 'sub', low(chord.root, 29), t, dur * 9, 0.42, 0.05); note('spark', 'chime', rung(0, 67), t, 0, 0.26); }
      if (s === 4 || s === 8) { hit('snare', t, 0.36); hit('clap', t, 0.42); note('low', 'tuba', low(chord.root + 7, 26), t, dur * 2, 0.4, 0.03); for (let i = 0; i < 3; i++) note('comp', 'accordion', rung(i, 60), t, dur * 2, 0.17, 0.03); }
      if (s % 2 === 0) hit('sleigh', t, s % 4 ? 0.16 : 0.3, 'bells'); if (s % 4 === 0) hit('open', t, 0.22, 'tops', 1, dur * 2); if (bar % 4 === 0 && s === 0) hit('crash', t, 0.34, 'tops');
      if (s === 0) for (let i = 0; i < 3; i++) note('pad', 'strings', rung(i, 66), t, dur * 11, 0.12, 0.1);
      tune(st, (m, l) => { const d = l * dur * 0.86; note('lead', 'brass', m + 12, t, d, 0.4, 0.04); note('second', 'brass', under(m + 12), t, d, 0.24, 0.04); note('third', 'strings', m + 24, t, d, 0.2, 0.06); if (B) note('spark', 'celesta', m + 24, t, 0, 0.2); });
      if (bar % 4 === 3 && s >= 4 && s % 2 === 0) hit('tom', t, 0.5, 'drums', 1.35 - s * 0.05); if (bar % 4 === 1 && s === 8) note('third', 'brass', rung(1, 72), t, dur * 3, 0.24);
    },
    // half past two, coats on
    verse(st, s, bar, t) {
      const rest = pass % 2, soft = pass ? 0.75 : 1;
      if (s === 0) { note('low', 'upright', low(chord.root, 31), t, dur * 10, 0.5 * soft); for (let i = 0; i < 3; i++) note('pad', 'oo', rung(i, 55), t, dur * 11.4, (rest ? 0.07 : 0.13) * soft, 0.25); if (bar % 2 === 0) hit('sleigh', t, 0.1, 'bells'); }
      if (s === 4 || s === 8) { for (let i = 0; i < 2; i++) note('comp', 'piano', rung(i, 60), t + i * 0.02, dur * 3.6, 0.13 * soft); hit('swish', t, 0.12, 'tops'); }
      tune(st, (m, l) => { note('spark', 'celesta', m + 12, t, 0, 0.44 * soft); if (!rest) { note('lead', 'accordion', m, t + 0.03, l * dur * 0.96, 0.19, 0.09); note('crowd', 'oo', m, t + 0.02, l * dur * 0.96, 0.3, 0.12); if (l > 3) note('crowd', 'oo', under(m), t + 0.05, l * dur * 0.96, 0.15, 0.12); } });
      if (bar % 4 === 3 && s === 8) for (let i = 0; i < 3; i++) note('spark', 'celesta', rung(i + 1, 84), t + i * dur * 0.7, 0, 0.13);
    },
  };

  // parts that are not a tune
  const FLY = { g: 'flight', steps: 1e9 }, COUNT = { g: 'count', steps: 8 }, HUSH = { g: 'hush', steps: 1e9 };
  GROOVE.flight = (st, s, bar, t) => {                 // the floor goes: half the speed, under water, hanging on the fifth of the next key
    if (st % 16 === 0) { hit('kick', t, 0.6); note('low', 'sub', low(7, 28), t, dur * 14, 0.6, 0.2); } if (st % 16 === 8) { hit('snare', t, 0.44); hit('clap', t, 0.3); }
    if (st % 4 === 0) hit('sleigh', t, 0.24, 'bells'); if (st % 2 === 0) note('spark', 'celesta', rung((st >> 1) % 9, 74), t, 0, 0.3);
    if (st % 32 === 0) for (let i = 0; i < 4; i++) { note('pad', 'strings', rung(i, 62), t, dur * 31, 0.16, 0.3); note('crowd', 'oo', rung(i, 54), t, dur * 31, 0.2, 0.3); }
  };
  GROOVE.count = (st, s, bar, t) => {                  // two beats in from the drummer, and whatever the tune leans on
    const n = BAND[wave], up = n.song.lead; hit(st % 2 ? 'snare' : 'tom', t, 0.3 + st * 0.045, 'drums', 1.5 - st * 0.08); if (st % 4 === 0) { hit('kick', t, 0.6); hit('hat', t, 0.4, 'tops'); }
    if (st % 2 === 0) note('low', n.g === 'humppa' ? 'tuba' : 'bass', low(7, 29) + [0, 2, 4, 5][st >> 1], t, dur * 1.6, 0.6, 0.02);
    if (up && st === 8 - up[1]) { const m = up[0] + n.key; note('lead', n.g === 'finale' ? 'brass' : 'strings', m + 12, t, up[1] * dur * 0.9, 0.4); wave > 1 && along(m, up[1], t); }
  };
  GROOVE.hush = () => {};

  const swing = (s, k) => { const u = s % 4; return u === 2 ? k : u ? k / 2 : 0; };   // in sixteenths: the offbeat eighth moves two thirds along
  function set(p, at, w = wave) { part = p; step = 0; next = at; pass = 0; surging = 0; if (p.bpm) { dur = 15 / p.bpm; key = p.key; } if (p.song && w) wave = w; dry.gain.setTargetAtTime(MUSIC * TRIM[p.g === 'title' ? 0 : wave], at, 0.03); }

  function schedule() {
    if (!part) return;
    if (next < now - 0.03) next = now + 0.04;           // we were away. The tune waits, like the river did
    while (next < now + AHEAD) {
      const p = part, song = p.song;
      if (song) {
        if (step >= p.song.steps) { if (surging && now < surging + 0.7) { next = now + AHEAD; return; } step = 0; pass++; }
        const bar = Math.floor(step / song.spb), s = step % song.spb; chord = song.harm[bar * 2 + (s >= 8 ? 1 : 0)];
        const t = next + swing(s, p.swing || 0) * dur; GROOVE[p.g](step, s, bar, t);
        if (p.g !== 'verse' && p.g !== 'title' && song.at[step]) along(song.at[step] + key, song.len[step], t);
        step++; next += dur; continue;
      }
      if (step >= p.steps) { if (p === COUNT) { const n = BAND[wave]; set(n, down); continue; } return; }
      GROOVE[p.g](step, step % 16, step >> 4, next); step++; next += dur;
    }
  }

  // ── what happens ───────────────────────────────────────────────────────────
  let now = 0, down = 0, lastPop = 0, lastNear = -1, booms = 0, hicAt = 0, oohAt = 0, bedAt = 0, seenEnd = 0;
  const panOf = e => (e && e.lane != null ? clamp((e.lane - 4) * 0.14, -0.6, 0.6) : 0);
  function env(t, vol, a, d, to) { const g = ctx.createGain(); g.gain.value = 0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.setTargetAtTime(0, t + a, d / 4); g.connect(to); return g; }
  function gone(s, ...rest) { s.onended = () => { s.disconnect(); for (const r of rest) r.disconnect(); }; }
  // pts: [seconds, hz, seconds, hz, ...]
  function glide(type, pts, t, vol, a, d, pan = 0, to = fx) {
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(pts[1], t); for (let i = 2; i < pts.length; i += 2) o.frequency.exponentialRampToValueAtTime(pts[i + 1], t + pts[i]);
    const g = env(t, vol, a, d, panner(pan, to)); o.connect(g); o.start(t); o.stop(t + a + d * 1.8); gone(o, g); return g;
  }
  function hiss(type, pts, q, t, vol, a, d, pan = 0, to = fx) {
    const b = buf('noise'); if (!b) return null; const s = ctx.createBufferSource(), f = filter(type, pts[1], q); s.buffer = b; s.loop = true;
    f.frequency.setValueAtTime(pts[1], t); for (let i = 2; i < pts.length; i += 2) f.frequency.exponentialRampToValueAtTime(pts[i + 1], t + pts[i]);
    const g = env(t, vol, a, d, panner(pan, to)); s.connect(f); f.connect(g); s.start(t, (t * 0.73) % 1.5); s.stop(t + a + d * 1.8); gone(s, f, g); return g;
  }
  const say = (id, t, vol, { rate = 1, pan = 0, wet = 0, dur: d = 0 } = {}) => { const s = voice(buf(id), t, d, vol, panner(pan, fx), rate, 0.04, true); if (s && wet) s.g.connect(G(wet, fxVerb)); return s; };
  const toot = (inst, m, t, d, vol, { pan = 0, wet = 0, to = null } = {}) => { const [b, r] = pitch(inst, m), s = voice(b, t, d, vol, to || panner(pan, fx), r, 0.05, true); if (s && wet) s.g.connect(G(wet, fxVerb)); return s; };
  const lower = (t, to, back) => { dip.gain.cancelScheduledValues(t); dip.gain.setTargetAtTime(to, t, 0.012); dip.gain.setTargetAtTime(1, t + 0.1, back); };       // the band makes room
  // slide whistle: a pure pipe with breath in it
  function swoop(t, sec, chan, vol, falls) {
    const a = hz(rung(0, 72)), z = a * 3.2, o = ctx.createOscillator(), v = ctx.createOscillator(), vg = G(16), g = env(t, vol, 0.03, sec * 4, ch[chan] || fx);
    o.frequency.setValueAtTime(falls ? z : a, t); o.frequency.exponentialRampToValueAtTime(falls ? a : z, t + sec); v.frequency.value = 6.2; v.connect(vg); vg.connect(o.detune); o.connect(g); g.gain.setTargetAtTime(0, t + sec, 0.02); o.start(t); v.start(t); o.stop(t + sec + 0.2); v.stop(t + sec + 0.2); gone(o, v, vg, g);
  }
  function climb() { if (lastPop > 92) lastPop -= 13; return (lastPop = rung(0, lastPop ? lastPop + 1 : 72)); }        // the next chord tone up; past the top, down an octave and on

  // what a glass says when it is taken, on note m
  const DRINK = {
    glogi(m, t, p, v) { say('slurp', t, 0.62 * v, { pan: p, rate: 0.92 + (m % 12) * 0.02 }); say('mug', t, 0.5 * v, { rate: hz(m - 12) / 261.6, pan: p }); say('glass', t + 0.05, 0.3 * v, { rate: hz(m) / 1046.5, pan: p }); },
    beer(m, t, p, v) { say('mug', t, 0.95 * v, { rate: hz(m - 12) / 261.6, pan: p }); say('glass', t + 0.012, 0.42 * v, { rate: hz(m) / 1046.5, pan: p }); hiss('bandpass', [0, 2600, 0.25, 900], 0.8, t + 0.03, 0.2 * v, 0.03, 0.22, p); },
    bubbly(m, t, p, v) { say('glass', t, 0.58 * v, { rate: hz(m + 12) / 1046.5, pan: p, wet: 0.3 }); say('fizz', t + 0.02, 0.85 * v, { pan: p }); },
    shot(m, t, p, v) { say('tick', t, 0.6 * v, { rate: hz(m) / 1046.5, pan: p }); say('tick', t + 0.07, 0.9 * v, { rate: hz(m + 7) / 1046.5, pan: p }); },
    cocktail(m, t, p, v) { for (let i = 0; i < 5; i++) say('glass', t + i * 0.032, (0.4 + i * 0.06) * v, { rate: hz(rung(i, m)) / 1046.5, pan: p + (i - 2) * 0.12, wet: 0.15 }); },
  };
  const FX = {
    collect(e, t) { const m = climb(); (DRINK[e.kind] || DRINK.glogi)(m, t, panOf(e), 0.8); if (log) log.push({ t, v: 'pop', m }); },
    lit(e, t) {
      lower(t, 0.72, 0.12);
      const m = climb(), p = panOf(e), up = rung(1, m + 1); (DRINK[e.kind] || DRINK.glogi)(m, t, p, 0.8);
      toot('celesta', m, t, 0, 0.62, { pan: p, wet: 0.5 }); toot('celesta', up, t + 0.07, 0, 0.72, { pan: p, wet: 0.6 }); if (e.chain > 3) toot('celesta', rung(1, up + 1), t + 0.14, 0, 0.5, { pan: -p, wet: 0.7 }); if (e.chain % 8 === 0 && e.chain) say('hey', t + 0.1, 0.4);
      if (log) log.push({ t, v: 'lit', m });
    },
    miss(e, t) { lastPop = 0; const a = hz(rung(1, 60)), b = hz(rung(0, 50)); glide('triangle', [0, a, 0.09, a * 0.94, 0.34, b], t, 0.7, 0.01, 0.42); toot('clarinet', rung(1, 60), t, 0.1, 0.4); toot('clarinet', rung(0, 58), t + 0.13, 0.22, 0.45); },
    jump(e, t) { const r = hz(rung(0, 62)), p = panOf(e); glide('triangle', [0, r, 0.16, r * 2, 0.24, r * 1.9], t, 0.5, 0.01, 0.26, p); say('sleigh', t, 0.5, { pan: p }); hiss('bandpass', [0, 700, 0.18, 2600], 1.2, t, 0.3, 0.02, 0.18, p); },
    peakjump(e, t) { if (e.big) return; const r = hz(rung(0, 62)), p = panOf(e); glide('triangle', [0, r, 0.3, r * 4, 0.42, r * 3.8], t, 0.42, 0.01, 0.5, p); hiss('bandpass', [0, 500, 0.35, 5200], 1, t, 0.4, 0.05, 0.42, p); for (let i = 0; i < 4; i++) toot('celesta', rung(i, 78), t + 0.1 + i * 0.05, 0, 0.32, { pan: p, wet: 0.4 }); say('sleigh', t, 0.6, { pan: p }); },
    land(e, t) { const k = e.big ? 1.7 : 1, p = panOf(e); hiss('bandpass', [0, 2600, 0.22, 620], 0.6, t, 0.5 * k, 0.006, 0.24 * k, p); say('thud', t, 0.45 * k, { pan: p, rate: 0.9 }); if (e.big) hiss('highpass', [0, 4200], 0.4, t + 0.04, 0.16, 0.05, 0.7); },
    stomp(e, t) { const p = panOf(e), r = hz(rung(0, 55)); say('crunch', t, 1.5, { pan: p }); say('crunch', t + 0.07, 0.9, { pan: p, rate: 1.4 }); say('thud', t, 0.6, { pan: p }); glide('triangle', [0, r, 0.06, r * 0.7, 0.2, r * 2], t + 0.05, 0.4, 0.005, 0.2, p); toot('celesta', climb(), t + 0.12, 0, 0.45, { pan: p, wet: 0.3 }); },
    boost(e, t) {                                      // squeeze, let go, and off it goes with its bells on
      const p = panOf(e), f = hz(rung(1, 79)); for (const [d, k, v] of [[0, 1, 0.42], [0.13, 1.26, 0.5]]) { glide('triangle', [0, f * k * 0.7, 0.04, f * k * 1.12, 0.11, f * k * 0.86], t + d, v, 0.008, 0.12, p); glide('square', [0, f * k * 0.7, 0.04, f * k * 1.12, 0.11, f * k * 0.86], t + d, v * 0.2, 0.008, 0.1, p); }
      for (let i = 0; i < 6; i++) say('sleigh', t + 0.12 + i * 0.07, 1.3 - i * 0.1, { pan: p, rate: 1 + i * 0.03 }); hiss('bandpass', [0, 400, 0.45, 4800], 1.4, t + 0.1, 0.45, 0.2, 0.5); for (let i = 0; i < 6; i++) toot('celesta', rung(i, 74), t + 0.14 + i * 0.045, 0, 0.35, { wet: 0.4 });
    },
    hurt(e, t) {                                       // the tray goes, and somebody has a trombone
      lastPop = 0; const p = panOf(e); say('smash', t, 1.05, { pan: p, wet: 0.35 }); say('thud', t, 0.95); lower(t, 0.3, 0.45);
      const f = filter('bandpass', 500, 2.2, G(2.4, fx)), a = rung(1, 56);
      [[0.16, a, 0.2], [0.42, a - 1, 0.46]].forEach(([d, m, l], i) => { f.frequency.setValueAtTime(380, t + d); f.frequency.exponentialRampToValueAtTime(1500, t + d + l * 0.45); f.frequency.exponentialRampToValueAtTime(360, t + d + l); const s = toot('brass', m, t + d, l, 0.6, { to: f }); if (i && s && s.detune) { s.detune.setValueAtTime(0, t + d + 0.12); s.detune.linearRampToValueAtTime(-190, t + d + l); } });
    },
    water(e, t) { sober = t + 5; const p = panOf(e); lower(t, 0.5, 0.3); [0, 2, 4].forEach((i, k) => toot('celesta', rung(i, 79), t + k * 0.09, 0, 0.75, { pan: p, wet: 0.9 })); toot('chime', rung(0, 67), t, 0, 0.4, { wet: 0.5 }); for (let i = 0; i < 3; i++) glide('sine', [0, 620 + i * 210, 0.05, 1500 + i * 300], t + 0.05 + i * 0.09, 0.24, 0.004, 0.08, p); },
    near(e, t) { if (t - lastNear < 0.12) return; lastNear = t; hiss('bandpass', [0, 700, 0.09, 3400, 0.26, 700], 1.1, t, 1.9, 0.06, 0.24, panOf(e) * 1.4); },
    full(e, t) { for (let i = 0; i < 6; i++) toot('celesta', rung(i, 74), t + i * 0.05, 0, 0.42, { pan: (i % 2 - 0.5) * 0.7, wet: 0.5 }); for (let i = 0; i < 3; i++) toot('brass', rung(i, 64), t + 0.3, 0.28, 0.24); },
    wash(e, t) {                                       // ho, ho, ho
      if (part !== FLY) lower(t, 0.42, 0.7); hiss('lowpass', [0, 260, 0.7, 6500, 2, 420], 0.7, t, 0.75, 0.6, 1.3); hiss('highpass', [0, 5200], 0.4, t + 0.35, 0.2, 0.4, 1.2);
      [[0.02, 0], [0.24, 0], [0.46, -1]].forEach(([d, k]) => { const m = low(chord.root, 41) + k; for (const o of [0, 7, 12]) toot('brass', m + o, t + d, 0.13, o ? 0.42 : 0.55, { wet: 0.3 }); toot('la', m + 12, t + d, 0.13, 0.75); toot('tuba', m - 12, t + d, 0.14, 0.5); say('sleigh', t + d, 0.7); });
    },
    perfect(e, t) { say('cheer', t + 0.1, 0.7); for (let i = 0; i < 7; i++) toot('celesta', rung(i, 76), t + i * 0.06, 0, 0.4, { wet: 0.6 }); },
    start(e, t) { begin(1, t + 0.06); say('cork', t, 0.9); FX.jump(e, t); },
    surge(e, t) {                                      // two seconds: the tune is stretched or squeezed to end exactly on it
      const end = t + 2, left = part && part.song && part.steps !== 0 ? part.song.steps - step : 0; surging = end; dip.gain.setTargetAtTime(0.55, t + 0.5, 0.6);
      if (left > 0) { const d = (end - next) / left; if (d > dur * 0.72 && d < dur * 1.35) dur = d; }
      hiss('bandpass', [0, 260, 2, 7200], 1.1, t, 2, 1.95, 0.12); glide('sawtooth', [0, hz(low(7, 43)), 1.98, hz(low(7, 43) + 24)], t, 0.07, 1.9, 0.12);
      for (let i = 0; i < 26; i++) { const u = i / 26; say('snare', t + 2 * (1 - (1 - u) * (1 - u) * 0.55 - (1 - u) * 0.45), 0.16 + 0.6 * u * u, { rate: 0.95 + u * 0.12 }); }
    },
    wave(e, t, S) {                                    // up they go
      wave = clamp(S.wave | 0, 1, 6); choke(t); key = BAND[wave].key; chord = chordOf('G7'); part = FLY; step = 0; next = t + 0.01; dip.gain.cancelScheduledValues(t); dip.gain.setTargetAtTime(1, t, 0.03); surging = 0; dur = Math.max(0.085, Math.min(0.12, dur));
      filt.frequency.cancelScheduledValues(t); filt.frequency.setValueAtTime(520, t); filt.frequency.setValueAtTime(700, t + 0.8); filt.frequency.exponentialRampToValueAtTime(16000, t + FLIGHT - 0.1); filt.frequency.setValueAtTime(18000, t + FLIGHT);
      say('boom', t, 0.6, { rate: 1.3 }); say('crash', t, 0.4, { wet: 0.5 }); hiss('highpass', [0, 2600, 1.2, 7000], 0.5, t, 0.2, 0.04, 1.6); whistle(t); crowdOoh(t + 0.12, 1.3, 0.5);
    },
    toast(e, t) {                                      // everybody stops. A chord, a breath, the glasses
      choke(t); chord = SONGS.jingle.harm[0]; key = BAND[wave].key; filt.frequency.cancelScheduledValues(t); filt.frequency.setValueAtTime(18000, t); stab(t, 0.13, 0.75); stab(t + 0.2, 0.5, 1); say('timpani', t, 0.7, { rate: hz(low(0, 31)) / 65.4 }); say('timpani', t + 0.2, 0.9, { rate: hz(low(0, 31)) / 65.4 }); say('crash', t + 0.2, 0.5, { dur: 0.42 });
      down = t + TOAST; part = COUNT; step = 0; dur = 15 / BAND[wave].bpm; next = down - 8 * dur; surging = 0;
    },
    clink(e, t) { const r = Math.pow(2, (mod(key + 6, 12) - 6) / 12); say('clink', t, 1.15, { rate: r, wet: 0.9 }); say('glass', t + 0.09, 0.5, { rate: r * 1.5, pan: 0.5, wet: 0.8 }); say('glass', t + 0.16, 0.36, { rate: r * 2, pan: -0.5, wet: 0.8 }); say('hey', t + 0.2, 1.05, { rate: r > 1.2 ? r * 0.8 : r, wet: 0.25 }); for (let i = 0; i < 5; i++) toot('celesta', rung(i, 84), t + 0.03 + i * 0.045, 0, 0.3, { pan: (i % 2 - 0.5), wet: 0.9 }); if (wave > 3) say('cheer', t + 0.35, 0.3 + 0.05 * wave); },
    end(e, t) {                                        // "...and a happy new YEAR"
      choke(t); wave = 7; key = BAND[6].key; chord = SONGS.jingle.harm[0]; filt.frequency.cancelScheduledValues(t); filt.frequency.setValueAtTime(18000, t); part = HUSH; step = 0; next = t; surging = 0; dip.gain.cancelScheduledValues(t); dip.gain.setTargetAtTime(1, t, 0.03); const C = low(0, 31), rate = hz(C) / 65.4;
      const big = (at, d, v) => { say('kick', at, 0.8 * v); say('timpani', at, 0.9 * v, { rate }); say('crash', at, 0.7 * v, { wet: 0.4 }); toot('tuba', low(0, 26), at, d, 0.7 * v); toot('sub', low(0, 28), at, 0, 0.5 * v); for (let i = 0; i < 4; i++) { toot('brass', rung(i, 60), at, d, 0.3 * v, { pan: (i - 1.5) * 0.3, wet: 0.3 }); toot('la', rung(i, 55), at + 0.01, d, 0.4 * v, { wet: 0.3 }); toot('strings', rung(i, 74), at, d, 0.16 * v, { wet: 0.3 }); } toot('chime', rung(0, 60), at, 0, 0.45 * v, { wet: 0.4 }); };
      big(t, 2.35, 1); for (let i = 0; i < 24; i++) say('timpani', t + 0.35 + i * 0.09, 0.12 + 0.02 * i, { rate });
      for (let i = 0; i < 14; i++) toot('celesta', rung(i % 8, 79), t + 0.3 + i * 0.13, 0, 0.3, { pan: (i % 2 - 0.5) * 1.2, wet: 0.7 }); whistle(t, 0.5); say('cheer', t + 0.25, 0.6);
      chord = chordOf('F'); for (let i = 0; i < 4; i++) { toot('brass', rung(i, 60), t + 2.45, 0.42, 0.28, { pan: (i - 1.5) * 0.3 }); toot('la', rung(i, 55), t + 2.45, 0.42, 0.36); } say('timpani', t + 2.45, 0.6, { rate: hz(low(5, 31)) / 65.4 });
      chord = chordOf('G7'); for (let i = 0; i < 4; i++) { toot('brass', rung(i, 60), t + 2.92, 0.42, 0.3, { pan: (i - 1.5) * 0.3 }); toot('la', rung(i, 55), t + 2.92, 0.42, 0.38); } say('timpani', t + 2.92, 0.7, { rate: hz(low(7, 31)) / 65.4 }); for (let i = 0; i < 6; i++) say('snare', t + 2.92 + i * 0.08, 0.16 + i * 0.05);
      chord = chordOf('C'); big(t + FLIGHT, 1.7, 1.08); say('hey', t + FLIGHT, 0.7); say('cheer', t + FLIGHT + 0.3, 0.8); down = t + FLIGHT + 2.6;
    },
    firework(e, t) {                                   // you see it, and then you hear it
      if (++booms > 1e6) booms = 0; const k = seenEnd > 6 ? 0.5 : 1, p = panOf(e) * 1.3, d = 0.32 + (booms % 4) * 0.06; say('boom', t + d, 0.85 * k, { pan: p, rate: 0.8 + (booms * 5 % 7) * 0.09, wet: 0.35 }); if (booms % 2) say('crackle', t + d + 0.18, 0.85 * k, { pan: -p, wet: 0.3 }); if (booms % 3 === 0) glide('sine', [0, 900, 0.3, 2600], t, 0.1 * k, 0.05, 0.3, p); if (booms % 7 === 4) crowdOoh(t + d + 0.15, 1.1, 0.4 * k);
    },
  };
  function whistle(t, v = 1) {                          // all the way up, all the way down
    const a = hz(low(7, 67)), z = a * 4.6, half = FLIGHT / 2, g = env(t, 0.2 * v, 0.05, 40, fx), o = ctx.createOscillator(), w = ctx.createOscillator(), wg = G(20), f = o.frequency;
    g.connect(G(0.5, fxVerb)); f.setValueAtTime(a, t); f.exponentialRampToValueAtTime(z, t + half - 0.15); f.setValueAtTime(z, t + half + 0.1); f.exponentialRampToValueAtTime(a * 0.8, t + FLIGHT - 0.05); g.gain.setTargetAtTime(0, t + FLIGHT - 0.12, 0.03); w.frequency.value = 6.4; w.connect(wg); wg.connect(o.detune); o.connect(g); o.start(t); w.start(t); o.stop(t + FLIGHT + 0.2); w.stop(t + FLIGHT + 0.2); gone(o, w, wg, g);
  }
  function crowdOoh(t, sec, vol) { [0, 1, 2].forEach(i => { const s = toot('oo', rung(i, 57), t + i * 0.03, sec, vol * 0.6, { pan: (i - 1) * 0.5, wet: 0.4 }); if (s && s.detune) { s.detune.setValueAtTime(-500, t); s.detune.linearRampToValueAtTime(300, t + sec * 0.45); s.detune.linearRampToValueAtTime(-700, t + sec + 0.2); } }); }
  function stab(t, d, v) { for (let i = 0; i < 4; i++) { toot('brass', rung(i, 60), t, d, 0.32 * v, { pan: (i - 1.5) * 0.25, wet: 0.35 }); toot('accordion', rung(i, 64), t, d, 0.14 * v); if (wave > 2) toot('la', rung(i, 55), t, d, (0.1 + 0.05 * wave) * v); } toot('tuba', low(0, 26), t, d, 0.7 * v); say('snare', t, 0.5 * v); say('kick', t, 0.6 * v); }

  function begin(w, at) { choke(at - 0.05); filt.frequency.cancelScheduledValues(at - 0.05); filt.frequency.setValueAtTime(18000, at - 0.05); lastPop = 0; booms = 0; wave = w; set(BAND[w], at, w); }

  function update(S) {
    if (dead || !S) return;
    const spare = clamp((S.dt || 0.016) * 260, 4, 24);  // a quarter of a frame, however long a frame is here
    if (!ctx) { draw(spare); return; }                       // the title is on and nobody has clicked: get the instruments out
    if (chores.length) draw(part ? spare : spare * 2);
    if (!offline && ctx.state !== 'running') return;
    if (t0 === null) t0 = S.t;
    now = offline ? (S.audioTime ?? S.t - t0) : ctx.currentTime;
    if (!chores.length && !offline && warmed < want.length) buf(want[warmed++][1]);     // handed to the context one a frame, before anybody needs them
    bedsOn(); woozy = clamp(S.woozy || 0, 0, 1); seenEnd = S.end || 0;
    const ev = S.events || []; let has = 0; for (const e of ev) { if (e.type === 'lit') has |= 1; if (e.type === 'peakjump') has |= 2; if (e.type === 'start') has |= 4; if (e.type === 'toast') has |= 8; }
    if (S.mode !== mode) {
      const was = mode; mode = S.mode; fx.gain.setTargetAtTime(mode === 'title' ? FXG * 0.3 : FXG, now, 0.05); if (mode === 'title') { sober = -1; begin(0, now + 0.08); }
      if (mode === 'play' && was !== 'toast' && !(has & 4)) begin(clamp(S.wave | 0, 1, 6), now + 0.08);
    }
    if (mode === 'play' && wave !== S.wave && !(has & 4) && !ev.some(e => e.type === 'wave')) begin(clamp(S.wave | 0, 1, 6), now + 0.08);   // somebody jumped a round
    for (const e of ev) { if (e.type === 'collect' && has & 1) continue; if (e.type === 'jump' && has & 2) continue; const f = FX[e.type]; if (f) f(e, now, S); }
    if (mode === 'end' && part === HUSH && now + AHEAD > down) { set(VERSE, Math.max(down, now + 0.05), 7); }
    if (raw.has('upright28') && raw.has('swish')) schedule(); else if (part) next = Math.max(next, now + 0.05);

    if (now < bedAt) return; bedAt = now + 0.1;
    // the tape: slow and deep, fast and shallow. Water, and it is a studio again
    const w = now < sober ? 0 : woozy, fast = now < sober ? 0.08 : 0.5, soft = mode === 'end' ? 0.45 : wave === 6 ? 0.7 : 1;
    wow.gain.setTargetAtTime(0.005 * w * w * soft, now, fast); flutter.gain.setTargetAtTime(0.00011 * w * soft, now, fast);
    breathe.frequency.setTargetAtTime(w < 0.05 ? 18000 : 18000 * Math.pow(0.36 + 0.2 * Math.sin(S.t * 1.5), w * soft), now, now < sober ? 0.05 : 0.25);
    // the room and the river. They are told to stop, and told again before they do: paused, they go quiet by themselves
    const talk = mode === 'toast' ? 0.42 : mode === 'end' ? 0.12 : mode === 'title' ? 0.08 : 0.05 + 0.03 * wave, sp = clamp(((S.speed || 0.12) - 0.1) / 0.16, 0, 1), air = S.player && S.player.onGround === false ? 0.35 : 1;
    for (const [n, v] of [[murmur, talk], [river, mode === 'play' ? (0.1 + 0.16 * sp) * air : 0.05]]) { n.gain.cancelScheduledValues(now); n.gain.setTargetAtTime(v, now, 0.12); n.gain.setTargetAtTime(0, now + 0.8, 0.15); }
    riverF.frequency.setTargetAtTime(600 + 1800 * sp * air, now, 0.12);
    if (mode === 'play' && woozy > 0.35 && now > sober) {
      if (now > hicAt) { if (hicAt) { say('hic', now, 0.6 + 0.2 * Math.sin(now * 7), { rate: 0.85 + 0.35 * (0.5 + 0.5 * Math.sin(now * 13)), pan: 0.5 * Math.sin(now * 5), wet: 0.25 }); if (log) log.push({ t: now, v: 'hic' }); } hicAt = now + 9 - 5 * woozy + 2 * Math.sin(now * 3); }
      if (now > oohAt) { if (oohAt && part && part.song) crowdOoh(now, 1, 0.3 + 0.2 * woozy); oohAt = now + 13 - 5 * woozy; }
    }
  }

  function unlock() {
    if (dead) return;
    try { if (!ctx) { ctx = given || (AC ? new AC({ latencyHint: 'interactive' }) : null); if (!ctx) return; build(); } if (!offline && ctx.state !== 'running' && ctx.resume) { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); } }
    catch (e) { console.warn('sound off:', e); ctx = null; }
  }
  function setMuted(b) { muted = !!b; if (ctx && master) { const t = offline ? now : ctx.currentTime; master.gain.cancelScheduledValues(t); master.gain.setTargetAtTime(muted ? 0 : 1, t, 0.012); } }
  function duck(b) { ducked = !!b; if (ctx && duckG) { const t = offline ? now : ctx.currentTime; duckG.gain.cancelScheduledValues(t); duckG.gain.setTargetAtTime(ducked ? 0.16 : 1, t, 0.08); } }
  function dispose() { dead = true; bufs.clear(); raw.clear(); if (ctx && !given && ctx.close) ctx.close().catch(() => {}); }
  return { unlock, update, setMuted, get muted() { return muted; }, duck, dispose, get left() { return chores.length; } };
}
