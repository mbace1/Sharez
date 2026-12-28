// ---------- the score ----------
// Written out below, played by instruments that are made here: plucked strings, a bamboo flute,
// a conch, and four things to hit. Each act has its own scale and its own tune, all of them on D,
// so nothing that is struck, parried or rung is ever out of tune with it. How much of it you hear
// is how much is going on. Between fights there is only somebody playing, now and then, far off.
const rand = (a, b) => a + Math.random() * (b - a), TAU = Math.PI * 2;
// degrees: a-e are the octave below, 0-4 the tune's own, 5-9 above it
const SCALE = { 1: [0, 1, 5, 7, 10], 2: [0, 2, 3, 7, 8], 3: [0, 2, 5, 7, 9] };
const TUNES = {
  1: { bpm: 92, koto: ['0..10...3...2.1.', '0.....e.0.......', '2..34...3.2.1...', '0.....d.0.......', '5...4.3.4...3...', '2..32.1.0.......', '1...2...3..43.2.', '1..0e...0.......'],
    low: ['a.....a.b.a.....', 'a.....a.e...d...', 'c.....c.d.c.....', 'd..cb...a.......'], flute: [[0, 0, 3, 10], [0, 10, 4, 6], [1, 0, 3, 14], [2, 0, 5, 8], [2, 8, 4, 4], [2, 12, 3, 4], [3, 0, 2, 6], [3, 6, 3, 10]] },
  2: { bpm: 84, koto: ['3.....4.3...2...', '1.......0.......', '0..12...3.....2.', '1.....0.e.......', '5.....4.3..43...', '2...1...........', '3.2.1...2.1.0...', 'e...d...0.......'],
    low: ['a...a...e.d.....', 'a...a...c.b.....', 'a...a...e.d.....', 'b...c.b.a.......'], flute: [[0, 0, 5, 12], [0, 12, 4, 4], [1, 0, 3, 15], [2, 0, 2, 8], [2, 8, 1, 7], [3, 0, 0, 15]] },
  3: { bpm: 100, koto: ['0.1.2...3..43...', '2...1.......1.2.', '3.4.5...4..34...', '3...............', '5..65.4.3...4.3.', '2..32.1.0.......', '1.2.3...2..12...', '0.......0.......'],
    low: ['a..a..a.d...c...', 'a..a..a.b...c...', 'c..c..c.e...d...', 'd..d..c.a.......'], flute: [[0, 0, 3, 8], [0, 8, 5, 8], [1, 0, 4, 15], [2, 0, 6, 6], [2, 6, 5, 9], [3, 0, 3, 15]] },
  oni: { scale: 1, bpm: 96, low: ['a.a..ab.a...b.a.', 'a.a..ab.c...b.a.', 'a.a..ab.a...b.a.', 'd..cb...a...a...'], horn: [[0, 0, -5, 12], [1, 0, -4, 6], [1, 6, -5, 9], [3, 0, -2, 6], [3, 8, -5, 8]], don: ['X..x..X...x.X...', 'X..x..X...X.x.X.'] },
  dragon: { scale: 2, bpm: 128, low: ['adaded0dadadcdbc', 'adaded0d1020ed..', 'adaded0dadadcdbc', '0dedcbcba...a.a.'], horn: [[0, 0, 0, 10], [1, 0, 2, 6], [1, 8, 1, 7], [2, 0, 3, 12], [3, 0, 0, 14]], don: ['X.....X.x.....X.', 'X.....X.x...X.X.'] },
  // he plays what you heard on the way in, slower, and an octave up
  master: { scale: 1, bpm: 108, koto: ['5..65...8...7.6.', '5.....4.5.......', '7..89...8.7.6...', '5.....3.5.......'], low: ['a..a..a.b..b..a.', 'a..a..a.e..e..d.', 'c..c..c.d..d..c.', 'b..b..b.a...a...'], flute: [[0, 0, 5, 5], [0, 6, 6, 2], [0, 8, 8, 4], [0, 12, 7, 4], [1, 0, 5, 14], [2, 0, 7, 6], [2, 6, 9, 4], [2, 10, 8, 6], [3, 0, 5, 15]], don: ['X.......x.....x.', 'X.......x...X.X.'] },
};
const DON = ['X...............', 'X.........x.....', 'X.....x...X.....', 'X..x..X...x.X...'], TEN = ['', '', '....x.......x.x.', 'x.xXx.x.x.xXx.xx'], FILL = 'x...x...X.x.XXXX';
const deg = c => c === '.' ? null : c >= 'a' ? c.charCodeAt(0) - 102 : +c;
const pitch = (scale, d) => { const s = SCALE[scale], o = Math.floor(d / 5); return 293.66 * 2 ** ((s[d - o * 5] + 12 * o) / 12); };

// what the trees answer. Nothing low: a drum that came back whole would be a room, and mud
export function grove(AC, out, gain = 1.7) { const hp = AC.createBiquadFilter(), c = AC.createConvolver(), g = AC.createGain(); hp.type = 'highpass'; hp.frequency.value = 260; c.buffer = forest(AC); g.gain.value = gain; hp.connect(c).connect(g).connect(out); return hp; }
// What comes back out of the trees: first the trunks, one at a time, then all of them at once, darker and darker
export function forest(AC, secs = 2.3) {
  const sr = AC.sampleRate, n = Math.floor(sr * secs), b = AC.createBuffer(2, n, sr);
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let y = 0;
    for (let i = 0; i < n; i++) { const t = i / sr, k = .55 * Math.exp(-t * 2.2) + .035; y += k * ((Math.random() * 2 - 1) - y); d[i] = y * Math.exp(-t * 3.1) * Math.min(1, t / .06) * .55; }
    for (let j = 0; j < 30; j++) { const t = .012 + .24 * (j / 30) ** 1.4 + rand(0, .012), at = Math.floor(t * sr), v = rand(.35, 1) * Math.exp(-t * 8) * (Math.random() < .5 ? -1 : 1), w = Math.floor(sr * rand(.0004, .0014)); for (let i = 0; i < w * 3 && at + i < n; i++) d[at + i] += v * Math.exp(-i / w) * .8; } }
  return b;
}
const made = (AC, secs, f) => { const sr = AC.sampleRate, n = Math.floor(sr * secs), b = AC.createBuffer(1, n, sr), d = b.getChannelData(0); f(d, sr, n); let m = 0; for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(d[i])); const e = Math.floor(sr * .02); for (let i = 0; i < n; i++) d[i] *= (i > n - e ? (n - i) / e : 1) / (m || 1); return b; };
// a string: a breath of noise going round a loop as long as the note, losing a little every time
function string(AC, f, { secs = 2.4, ring = 2.6, dull = .5, pick = .14, skin = 0 }) {
  return made(AC, secs, (d, sr, n) => {
    const N = sr / f - dull, L = Math.floor(N), fr = N - L, c = (1 - fr) / (1 + fr), damp = 10 ** (-3 / (f * ring)), p = Math.max(1, Math.floor(L * pick)), ex = new Float32Array(L + p); let lp = 0; for (let i = 0; i < L; i++) { lp += .55 * ((Math.random() * 2 - 1) - lp); ex[i] += lp; ex[i + p] -= lp * .9; }
    let x1 = 0, y1 = 0; for (let i = 0; i < n; i++) { let v = 0; if (i >= L + 1) { const s = damp * ((1 - dull) * d[i - L] + dull * d[i - L - 1]); v = c * s + x1 - c * y1; x1 = s; y1 = v; } d[i] = v + (i < ex.length ? ex[i] : 0); }
    if (skin) { let y = 0, q = 0; for (let i = 0; i < sr * .05; i++) { y += .35 * ((Math.random() * 2 - 1) - y); q = Math.max(q, 1); d[i] += y * skin * Math.exp(-i / sr * 95); } }
  });
}
const drum = (AC, f, secs, fall, bend, slap, bite) => made(AC, secs, (d, sr, n) => { let a = 0, b = 0, y = 0; for (let i = 0; i < n; i++) { const t = i / sr, F = f * (1 + bend * Math.exp(-t * 26)); a += TAU * F / sr; b += TAU * F * 1.593 / sr; y += bite * ((Math.random() * 2 - 1) - y); d[i] = Math.tanh(1.7 * (Math.sin(a) * Math.exp(-t * fall) + .42 * Math.sin(b) * Math.exp(-t * fall * 2.1) + y * slap * Math.exp(-t * 70))); } });
const metal = (AC, f, secs) => made(AC, secs, (d, sr, n) => { for (const [k, v, q] of [[1, 1, 5], [1.52, .7, 7], [2.46, .5, 11], [3.17, .4, 16], [4.23, .3, 24]]) for (let i = 0; i < n; i++) { const t = i / sr; d[i] += v * Math.sin(TAU * f * k * t) * Math.exp(-t * q); } });

export class Score {
  constructor(AC, out, echo, noise) {
    this.AC = AC; this.noise = noise; this.bufs = {}; this.at = 0; this.step = 0; this.bar = 0; this.mode = ''; this.hold = 0; this.next = 0; this.quiet = true;
    this.lp = AC.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 16000; this.out = AC.createGain(); this.out.gain.value = .46; this.out.connect(this.lp).connect(out); this.wet = AC.createGain(); this.wet.gain.value = .62; this.wet.connect(echo);
    const bus = () => { const dry = AC.createGain(), wet = AC.createGain(); dry.connect(this.out); wet.connect(this.wet); return { dry, wet }; }; this.band = bus(); this.solo = bus(); this.to = this.band;          // whoever is playing alone stops when it starts
    // the low string under everything a boss does
    const g = this.under = AC.createGain(), f = AC.createBiquadFilter(); g.gain.value = 0; f.type = 'lowpass'; f.frequency.value = 240; f.Q.value = 2; for (const [q, v] of [[73.4, .5], [73.9, .5], [110.2, .3]]) { const o = AC.createOscillator(), m = AC.createGain(); o.type = 'sawtooth'; o.frequency.value = q; m.gain.value = v; o.connect(m).connect(f); o.start(); }
    const l = AC.createOscillator(), lg = AC.createGain(); l.frequency.value = .13; lg.gain.value = 90; l.connect(lg).connect(f.frequency); l.start(); f.connect(g).connect(this.out); g.connect(this.wet);
  }
  buf(k, make) { return this.bufs[k] ||= make(); }
  play(b, t, v, echo = .35, rate = 1, bend = 0) { const { AC } = this, s = AC.createBufferSource(), g = AC.createGain(), w = AC.createGain(); s.buffer = b; s.playbackRate.setValueAtTime(rate * (1 - bend), t); if (bend) s.playbackRate.linearRampToValueAtTime(rate, t + .09); g.gain.value = v; w.gain.value = echo; s.connect(g); g.connect(this.to.dry); g.connect(w).connect(this.to.wet); s.start(t); }
  long(f) { return this.buf('k' + f.toFixed(1), () => string(this.AC, f, { ring: 3.0, dull: .34, pick: .11 })); }
  short(f) { return this.buf('s' + f.toFixed(1), () => string(this.AC, f, { secs: 1.1, ring: .9, dull: .22, pick: .07, skin: 1.6 })); }
  koto(f, t, v, bend = 0) { this.play(this.long(f), t, v, .55, 1, bend); }
  low(f, t, v) { this.play(this.short(f), t, v, .22); }
  // every string is strung before it is needed, one at a time, so nothing waits for it
  tune(act) { const todo = []; for (const k of [act, { 1: 'oni', 2: 'dragon', 3: 'master' }[act]]) { const T = TUNES[k], sc = T.scale || act, all = l => new Set([...(l || []).join('')].map(deg).filter(d => d !== null)); for (const d of all(T.koto)) for (const q of [d, d - 5]) todo.push(() => this.long(pitch(sc, q))); for (const d of all(T.low)) todo.push(() => this.short(pitch(sc, d))); } this.todo = todo; }
  don(t, v) { this.play(this.buf('don', () => drum(this.AC, 64, 1.1, 6.2, .8, 1.5, .16)), t, v, .5, rand(.985, 1.015)); }
  ten(t, v) { this.play(this.buf('ten', () => drum(this.AC, 318, .26, 24, .12, 1.4, .6)), t, v, .3, rand(.98, 1.03)); }
  kane(t, v) { this.play(this.buf('kane', () => metal(this.AC, 1174.7, .9)), t, v, .4); }
  // a breath, and then the note inside it, which arrives from a little below and only later begins to shake
  flute(f, t, len, v) {
    const { AC } = this, g = AC.createGain(), w = AC.createGain(), vib = AC.createOscillator(), vg = AC.createGain(), e = t + len; vib.frequency.value = rand(4.6, 5.4); vg.gain.setValueAtTime(0, t); vg.gain.setValueAtTime(0, t + Math.min(.45, len * .5)); vg.gain.linearRampToValueAtTime(f * .011, e); vib.connect(vg); vib.start(t); vib.stop(e + .4);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v * .8, t + Math.min(.12, len * .4)); g.gain.linearRampToValueAtTime(v, t + len * .6); g.gain.setTargetAtTime(0, e, .10);
    for (const [k, a] of [[1, .8], [2, .16], [3, .07]]) { const o = AC.createOscillator(), m = AC.createGain(); o.frequency.setValueAtTime(f * k * .945, t); o.frequency.exponentialRampToValueAtTime(f * k, t + .13); vg.connect(o.frequency); m.gain.value = a; o.connect(m).connect(g); o.start(t); o.stop(e + .6); }
    const s = AC.createBufferSource(), b = AC.createBiquadFilter(), m = AC.createGain(); s.buffer = this.noise; s.loop = true; b.type = 'bandpass'; b.frequency.value = f * 2; b.Q.value = 2.6; m.gain.setValueAtTime(.9, t); m.gain.exponentialRampToValueAtTime(.22, t + .16); s.connect(b).connect(m).connect(g); s.start(t, rand(0, 1)); s.stop(e + .6); g.connect(this.to.dry); w.gain.value = .9; g.connect(w).connect(this.to.wet);
  }
  // a shell somebody blows from the top of the ridge
  horn(f, t, len, v) { const { AC } = this, g = AC.createGain(), b = AC.createBiquadFilter(), w = AC.createGain(), e = t + len; b.type = 'lowpass'; b.Q.value = 3; b.frequency.setValueAtTime(f * 1.6, t); b.frequency.linearRampToValueAtTime(f * 5, t + len * .55); b.frequency.linearRampToValueAtTime(f * 2, e + .2); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .16); g.gain.setTargetAtTime(0, e, .16);
    for (const q of [.997, 1.004]) { const o = AC.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * q * .8, t); o.frequency.exponentialRampToValueAtTime(f * q, t + .18); o.connect(b); o.start(t); o.stop(e + .9); } b.connect(g); g.connect(this.to.dry); w.gain.value = .8; g.connect(w).connect(this.to.wet); }
  // the fight says something: everything stops, and then it does not
  cue(what, now) { const act = this.act || 1, r = d => pitch(act, d), t = now + .02;
    if (what === 'won') { this.don(t, .6); [-5, -2, 0, 3, 5].forEach((d, i) => this.koto(r(d), t + .10 + i * .055, .34 - i * .03)); this.quiet = true; this.mode = ''; this.next = now + 3.5; }
    else if (what === 'break') { this.hold = 8; this.don(t, .7); this.kane(t, .16); }
    else if (what === 'kiai') { this.hold = 4; this.don(t + .02, .6); } }
  update(now, { act = 1, heat = 0, boss = '', half = 0, calm = true, soft = false, dim = 0 }) {
    if (act !== this.act) this.tune(act); if (this.todo.length) this.todo.shift()();
    this.act = act; this.lp.frequency.setTargetAtTime(dim ? 520 : 16000, now, dim ? .04 : .25); this.under.gain.setTargetAtTime(boss && !calm ? .022 + .022 * Math.min(1, half) : 0, now, .8);
    for (const g of [this.solo.dry.gain, this.solo.wet.gain]) g.setTargetAtTime(calm ? soft ? .60 : 1 : 0, now, calm ? .1 : .25);          // after a fight he sits further off than he does on the title
    if (calm) { this.quiet = true; this.mode = ''; if (this.next < now - 1) this.next = now + rand(1.5, 4); if (now > this.next - .2) { this.to = this.solo; this.next += this.alone(this.next, act); this.to = this.band; } return; }
    if (this.quiet || this.at < now - .3) { this.quiet = false; this.at = now + .06; this.step = this.bar = 0; }
    while (this.at < now + .14) {
      if (this.step === 0) { const m = boss || String(act); if (m !== this.mode) { this.mode = m; this.bar = 0; } this.lvl = boss ? 2 + (half ? 1 : 0) : heat < .3 ? 1 : heat < .6 ? 2 : 3; }
      const T = TUNES[this.mode], sc = T.scale || +this.mode, s = this.step, t = this.at, i16 = 15 / (T.bpm + (boss ? 10 * Math.min(1, half) : 14 * heat)), lv = this.lvl, eight = this.bar % 8, h = () => t + rand(0, .008), vel = () => rand(.88, 1.06);
      if (this.hold > 0) this.hold--; else {
        const fill = eight === 7 && s >= 8 && lv > 1, don = fill ? FILL : T.don ? T.don[half ? 1 : this.bar % 2 ? 1 : 0] : DON[lv]; if (don[s] !== '.') this.don(h(), (don[s] === 'X' ? .46 : .25) * vel() * (lv > 1 ? 1 : .7));
        const ten = lv > 2 || boss && half ? TEN[3] : TEN[lv] || ''; if (ten[s] && ten[s] !== '.' && !fill) this.ten(h(), (ten[s] === 'X' ? .20 : .11) * vel());
        if (boss && half && (s === 4 || s === 12)) this.kane(h(), .05);
        if (T.koto && (lv < 3 || eight < 4 || boss)) { const c = T.koto[this.bar % T.koto.length][s], d = deg(c); if (d !== null && !(boss && !half)) { this.koto(pitch(sc, d), h(), .42 * vel(), Math.random() < .18 ? .028 : 0); if (s === 0 && this.bar % 2 === 0) this.koto(pitch(sc, d - 5), t + .02, .24); } }
        if (lv > 1) { const d = deg(T.low[this.bar % 4][s]); if (d !== null) this.low(pitch(sc, d), h(), (s % 4 ? .30 : .40) * vel()); }
        const long = (list, play) => { for (const [b, st, d, len] of list) if (b === this.bar % 4 && st === s) play(pitch(sc, d), t, len * i16, d); };
        if (T.flute && (this.mode === 'master' ? eight < 4 || half : lv < 2 ? eight > 3 : lv > 2 && eight > 3)) long(T.flute, (f, t, l) => this.flute(f, t, l * .94, .20)); if (T.horn && (eight < 4 || half)) long(T.horn, (f, t, l) => this.horn(f, t, l * .9, .10));
      }
      this.at += i16; if (++this.step > 15) { this.step = 0; this.bar++; }
    }
  }
  // nobody is fighting: one line of it, in his own time. Says how long until the next
  alone(t, act) {
    const T = TUNES[act], q = .30; if (Math.random() < .5) { const b = Math.random() < .5 ? 0 : 2; let at = t; for (const [bar, , d, len] of T.flute) if (bar === b || bar === b + 1) { const l = Math.max(.35, len * .17) * rand(.9, 1.15); this.flute(pitch(act, d), at, l, .075); at += l + rand(.02, .10); } return at - t + rand(4, 8); }
    let at = t; const line = T.koto[Math.random() * T.koto.length | 0] + T.koto[(Math.random() * 4 | 0) * 2 + 1]; for (const c of line) { const d = deg(c); if (d !== null) this.koto(pitch(act, d), at + rand(0, .02), .26 * rand(.7, 1.05), Math.random() < .3 ? .03 : 0); at += q * .62 * rand(.94, 1.08); } return at - t + rand(3, 7);
  }
}
