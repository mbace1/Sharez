// FOLEY (v35): the sounds of things, made sample by sample in plain JavaScript. No files, no WebAudio nodes to
// design with: make(name, take, rate) returns the finished wave, so bare node can measure every one of them
// (test/foley.mjs) and the browser only has to play it. Three takes each, and audio.js bends the pitch a little.
//
// What water, wood and rubber are made of here:
//   bubble   a sine that rises as it dies: a splash is a burst of noise and dozens of these
//   modes    a struck thing rings at a few fixed pitches, high ones dying first: that is wood, tin or plastic
//   squeak   rubber sticks and slips: a buzz through a narrow throat, wandering
//   air      noise through a moving band: a throw, a swing, a spray
const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
function dice(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

class Bench {
  constructor(sec, sr, seed) { this.sr = sr; this.n = Math.ceil(sec * sr); this.out = new Float32Array(this.n); this.rnd = dice(seed); }
  r(a, b) { return a + (b - a) * this.rnd(); }
  /** a sine from f0 to f1 over its own decay; `att` s to come up */
  tone(at, f0, f1, dec, vol, att = .002, bend = 1) {
    const { sr, out } = this, i0 = Math.floor(at * sr), n = Math.min(this.n - i0, Math.ceil(dec * 5 * sr)); let ph = 0;
    for (let i = 0; i < n; i++) { const t = i / sr, k = 1 - Math.exp(-t / (dec * bend)); ph += TAU * (f0 + (f1 - f0) * k) / sr; out[i0 + i] += Math.sin(ph) * vol * Math.exp(-t / dec) * Math.min(1, t / att); }
    return this;
  }
  bubble(at, f, vol) { return this.tone(at, f, f * this.r(1.25, 1.9), .0045 + 9 / f, vol, .0012); }
  bubbles(at, span, n, lo, hi, vol, late = 1.6) { for (let i = 0; i < n; i++) { const u = this.rnd() ** late; this.bubble(at + u * span, lo * (hi / lo) ** this.rnd(), vol * (1 - .6 * u) * this.r(.4, 1)); } return this; }
  /** a struck thing: [ratio, level, decay s]... */
  modes(at, f, list, vol) { for (const [r, l, d] of list) this.tone(at, f * r * this.r(.99, 1.01), f * r, d, vol * l, .0006); return this; }
  /** noise through a band that moves f0 -> f1, shaped by env(0..1); q is how narrow */
  air(at, len, f0, f1, q, vol, env = k => 1 - k) {
    const { sr, out } = this, i0 = Math.floor(at * sr), n = Math.min(this.n - i0, Math.ceil(len * sr)); let lo = 0, bp = 0;
    for (let i = 0; i < n; i++) { const k = i / n, f = 2 * Math.sin(Math.PI * Math.min(.22, f0 * (f1 / f0) ** k / sr)), x = this.rnd() * 2 - 1, hi = x - lo - bp / q; bp += f * hi; lo += f * bp; out[i0 + i] += bp * vol * env(k) * Math.min(1, i / 40) * Math.min(1, (n - i) / 60); }
    return this;
  }
  /** a slap: very short, bright, wet or dry */
  slap(at, f, vol, len = .03) { return this.air(at, len * 4, f, f * .5, .9, vol, k => Math.exp(-k * 9)); }
  /** rubber: `path` is pitches along the way, `rough` how much it catches */
  squeak(at, len, path, vol, rough = .3) {
    const { sr, out } = this, i0 = Math.floor(at * sr), n = Math.min(this.n - i0, Math.ceil(len * sr)); let ph = 0, lo = 0, bp = 0, j = 0;
    for (let i = 0; i < n; i++) { const k = i / n, u = k * (path.length - 1), a = Math.min(path.length - 2, u | 0), hz = path[a] * (path[a + 1] / path[a]) ** (u - a); if (i % 90 === 0) j = (this.rnd() - .5) * rough * .5; ph += hz * (1 + j) / sr; const s = 2 * (ph % 1) - 1, f = 2 * Math.sin(Math.PI * Math.min(.2, hz * 2.6 / sr)), h = s - lo - bp / 3.5; bp += f * h; lo += f * bp; out[i0 + i] += bp * vol * Math.sin(Math.PI * Math.min(1, k * 1.02)) ** .6 * (1 - rough * this.rnd()); }
    return this;
  }
  /** a plucked band, by Karplus and Strong: a rubber sling, a rope */
  pluck(at, f, dec, vol, dull = .5) {
    const { sr, out } = this, i0 = Math.floor(at * sr), P = Math.max(2, Math.round(sr / f)), ring = Float32Array.from({ length: P }, () => this.rnd() * 2 - 1), keep = Math.exp(-P / sr / dec); let last = 0;
    for (let i = 0; i + i0 < this.n; i++) { const p = i % P, v = ring[p]; ring[p] = (v * (1 - dull) + last * dull) * keep; last = v; out[i0 + i] += v * vol; } return this;
  }
  /** warmth, then level: the loudest sample ends at `peak` */
  done(drive = 1, peak = .9) {
    const o = this.out; let m = 1e-9, dc = 0, p = 0; for (let i = 0; i < o.length; i++) { const x = Math.tanh(o[i] * drive); dc += (x - dc) * .002; o[i] = x - dc; m = Math.max(m, Math.abs(o[i])); }
    const f = Math.min(400, o.length >> 2); for (let i = 0; i < o.length; i++) { o[i] *= peak / m; if (i > o.length - f) o[i] *= (o.length - i) / f; } return o;
  }
}
const WOOD = [[1, 1, .055], [2.57, .55, .03], [4.21, .3, .018], [6.8, .18, .01]], TIN = [[1, .7, .16], [1.48, .6, .12], [2.31, .5, .1], [3.64, .4, .07], [5.2, .3, .05]], HOLLOW = [[1, 1, .09], [1.93, .4, .05], [3.1, .2, .03]], BAR = [[1, 1, .32], [3.93, .34, .1], [9.6, .12, .035]];

// name: [seconds, (bench, take) => ..., warmth, 'one' if a single take is enough]
const S = {
  // ── water ──
  drip:   [.16, b => b.bubble(.002, b.r(900, 1500), .9).bubble(.05, b.r(1500, 2300), .35)],
  plop:   [.28, b => b.tone(.002, 300, 760, .045, .9).bubbles(.03, .12, 7, 700, 2400, .35)],
  splish: [.5, b => b.slap(0, 3200, .55).air(0, .3, 4200, 1500, .7, .5, k => (1 - k) ** 3).bubbles(.01, .3, 22, 700, 3400, .32)],
  splash: [.95, b => b.tone(0, 150, 62, .07, .7).slap(0, 1800, .8, .05).air(0, .6, 2600, 700, .6, .8, k => (1 - k) ** 2.4).air(.05, .7, 6200, 3000, .8, .26, k => Math.sin(Math.PI * k ** .5) * (1 - k)).bubbles(.02, .6, 46, 420, 2900, .34), 1.4],
  plunge: [1.35, b => { b.tone(0, 120, 44, .13, 1).slap(0, 1300, .9, .07).air(0, .8, 1900, 420, .55, 1, k => (1 - k) ** 2).air(.1, 1, 5400, 2600, .8, .3, k => Math.sin(Math.PI * k ** .4) * (1 - k)); b.bubbles(.05, .9, 70, 260, 2200, .36, 1.2); b.bubbles(.25, .8, 16, 150, 420, .42, 1); }, 1.7],
  slosh:  [.6, b => b.air(0, .55, 500, 1500, .8, .8, k => Math.sin(Math.PI * k)).bubbles(.08, .4, 20, 350, 1500, .28)],
  splat:  [.4, b => b.tone(0, 210, 90, .035, .8).slap(0, 2400, 1, .035).air(.01, .22, 3600, 1300, .7, .55, k => (1 - k) ** 2).bubbles(.03, .25, 14, 800, 3000, .3), 1.5],
  gurgle: [.8, b => { for (let i = 0; i < 9; i++) b.tone(.02 + i * .078 + b.r(0, .02), b.r(230, 420), b.r(480, 760), .028, .7); b.bubbles(0, .7, 16, 600, 1800, .18, 1); }],
  // the water gun, held: a loop, so its end is laid over its beginning
  hose:   [1.3, b => { b.air(0, 1.3, 2100, 2100, .8, .8, () => 1).air(0, 1.3, 4600, 4600, 1.2, .24, () => 1).air(0, 1.3, 620, 620, .9, .6, () => 1); b.bubbles(0, 1.25, 90, 500, 2600, .3, 1); const n = b.n; for (let i = 0; i < n; i++) b.out[i] *= .82 + .18 * Math.sin(TAU * i / b.sr * 26); }, 1, 'loop'],
  spurt:  [.3, b => b.air(0, .26, 1200, 5200, .8, .9, k => k < .25 ? k * 4 : (1 - k) / .75).tone(0, 260, 520, .03, .35)],
  // ── rubber ──
  thud:   [.32, b => b.tone(0, 190, 84, .05, 1).modes(0, 236, [[1, .5, .05], [1.62, .3, .03]], .7).slap(0, 900, .5, .03), 1.6],
  thump:  [.6, b => b.tone(0, 135, 46, .11, 1.1).modes(0, 168, [[1, .5, .08], [1.7, .3, .04]], .7).slap(0, 1500, .8, .04).air(.01, .28, 1600, 500, .7, .3, k => (1 - k) ** 2), 2],
  squeak: [.24, b => { const f = b.r(620, 840); b.squeak(0, .2, [f * .8, f * 1.35, f * 1.1], .9, .35); }],
  creak:  [.42, b => { const f = b.r(240, 330); b.squeak(0, .38, [f, f * 1.25, f * .9, f * 1.5], .9, .7); }],
  boing:  [.42, b => { const { sr, out } = b; let ph = 0; for (let i = 0; i < b.n; i++) { const t = i / sr; ph += TAU * (150 + 210 * (1 - Math.exp(-t * 9)) + 34 * Math.sin(TAU * 15 * t)) / sr; out[i] += (Math.sin(ph) + .35 * Math.sin(2.01 * ph)) * Math.exp(-t * 9) * Math.min(1, t * 400); } b.slap(0, 1200, .3); }, 1.3],
  pop:    [.16, b => b.tone(0, 260, 1250, .02, 1, .001).slap(0, 3000, .4, .012).tone(.018, 900, 500, .02, .3)],
  suck:   [.34, b => b.tone(0, 340, 120, .05, .8).squeak(.01, .16, [420, 260, 300], .4, .5).slap(0, 700, .7, .03), 1.5],
  // ── hands and swings ──
  grip:   [.26, b => { b.slap(0, 1500, .9, .025).tone(0, 170, 90, .03, .7); const f = b.r(480, 640); b.squeak(.03, .15, [f, f * 1.4], .4, .4); }, 1.4],
  whoosh: [.36, b => b.air(0, .34, 420, 1700, 1.4, 1, k => Math.sin(Math.PI * k ** .8) ** 2)],
  fling:  [.6, b => b.air(0, .5, 350, 2400, 1.2, 1, k => Math.sin(Math.PI * k ** .7) ** 1.5).tone(.02, 220, 640, .16, .25, .03)],
  twang:  [.5, b => b.pluck(0, b.r(165, 190), .12, .8, .42).tone(0, 420, 170, .06, .4).air(0, .12, 900, 2600, 1, .4, k => 1 - k), 1.3],
  // ── things that get hit ──
  wood:   [.3, b => b.modes(0, b.r(410, 470), WOOD, 1).slap(0, 2600, .5, .012), 1.5],
  bonk:   [.36, b => b.modes(0, b.r(560, 640), HOLLOW, 1).tone(0, 260, 180, .03, .5).slap(0, 1800, .3, .01), 1.3],
  tin:    [.42, b => b.modes(0, b.r(820, 960), TIN, .8).slap(0, 4200, .5, .012)],
  foam:   [.26, b => b.tone(0, 240, 120, .03, .8).slap(0, 760, 1, .035).squeak(.01, .08, [900, 1200], .16, .5), 1.4],
  crack:  [.5, b => { b.modes(0, 380, WOOD, .8); for (let i = 0; i < 9; i++) b.slap(b.rnd() ** 2 * .16, b.r(1800, 5200), b.r(.4, 1), .008); b.modes(.09, 620, WOOD, .4); }, 1.7],
  crate:  [.5, b => { b.modes(0, 250, WOOD, .9).modes(.035, 340, WOOD, .6).slap(0, 1700, .8, .03); for (let i = 0; i < 5; i++) b.slap(.03 + b.rnd() * .1, b.r(1500, 3800), .4, .008); }, 1.6],
  boom:   [1.3, b => { b.tone(0, 110, 34, .24, 1.3).slap(0, 900, 1, .08).air(0, .7, 1100, 240, .6, 1.1, k => (1 - k) ** 2).air(.08, 1.1, 4200, 1700, .7, .4, k => Math.sin(Math.PI * k ** .4) * (1 - k)); b.bubbles(.15, .95, 46, 380, 2600, .3, 1.1); }, 2.4],
  burst:  [.8, b => b.slap(0, 3400, 1.2, .02).tone(0, 420, 120, .03, .8).air(.005, .5, 3000, 800, .6, .9, k => (1 - k) ** 2.2).bubbles(.03, .5, 40, 600, 3200, .3), 1.6],
  flap:   [.4, b => { b.slap(0, 700, 1, .05).air(0, .16, 500, 1700, .9, .8, k => (1 - k) ** 1.5); for (let i = 0; i < 4; i++) b.slap(.1 + i * .045, 900, .35 - i * .07, .02); }, 1.4],
  leaves: [.34, b => { for (let i = 0; i < 40; i++) b.slap(b.rnd() ** 1.4 * .22, b.r(3200, 7800), b.r(.2, .7), .005); b.slap(0, 1300, .7, .02); }],
  fizz:   [1.5, b => { b.air(0, 1.4, 4800, 3000, .9, .6, k => Math.min(1, k * 12) * (1 - k) ** .8).air(0, .5, 1800, 3800, .9, .5, k => 1 - k).tone(0, 160, 330, .3, .25, .05); for (let i = 0; i < 120; i++) b.slap(b.rnd() * 1.3, b.r(4500, 9000), .28, .0025); }],
  shake:  [.16, b => b.slap(0, 1100, .7, .03).bubbles(.01, .09, 7, 900, 2600, .5).tone(0, 300, 210, .02, .5)],
  // ── voices of things ──
  honk:   [.75, b => { const { sr, out } = b; for (const [f, l] of [[277, .5], [349, .42], [415, .34]]) { let ph = 0, lo = 0, bp = 0; for (let i = 0; i < b.n; i++) { const t = i / sr, e = Math.min(1, t * 60) * (t < .5 ? 1 : Math.max(0, 1 - (t - .5) / .2)); ph += f * (1 - .05 * Math.exp(-t * 28) - (t > .5 ? (t - .5) * .25 : 0)) / sr; const x = Math.tanh(3 * (2 * (ph % 1) - 1)), c = 2 * Math.sin(Math.PI * 1250 / sr), h = x - lo - bp / 1.6; bp += c * h; lo += c * bp; out[i] += (bp * .9 + x * .22) * l * e; } } b.air(0, .6, 3800, 3000, .8, .16, k => 1 - k); }, 1.3],
  duck:   [.34, b => { const f = b.r(760, 880); b.squeak(0, .13, [f * .7, f * 1.25, f], .8, .15).squeak(.15, .12, [f * .8, f * .55], .5, .25); }],
  mallet: [.9, b => b.modes(0, 523.25, BAR, .9).slap(0, 1500, .18, .012), 1, 'one'],
  block:  [.2, b => b.modes(0, 880, [[1, 1, .035], [1.52, .5, .02], [2.7, .3, .012]], 1).slap(0, 3000, .2, .008), 1.2, 'one'],
};
export const SOUNDS = Object.keys(S), TAKES = 3;
export const takesOf = name => S[name][3] ? 1 : TAKES;
export function make(name, take = 0, rate = 44100) {
  const [sec, fn, warm = 1, how] = S[name]; let h = 2166136261; for (const c of name + take) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const b = new Bench(sec, rate, h); fn(b, take); const o = b.done(warm); if (how !== 'loop') return o;
  const x = Math.floor(.2 * rate), n = o.length - x, w = new Float32Array(n); w.set(o.subarray(0, n)); for (let i = 0; i < x; i++) { const k = i / x; w[i] = o[i] * Math.sqrt(k) + o[n + i] * Math.sqrt(1 - k); }
  let m = 0; for (const v of w) m = Math.max(m, Math.abs(v)); return w.map(v => v * .9 / m);
}
