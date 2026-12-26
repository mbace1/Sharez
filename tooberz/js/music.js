// MUSIC (v18) — a steel-pan groove in F, 116 BPM, synthesised like everything
// else here. `notes()` is the score as plain data (no audio, so bare node can
// test it); `Score` schedules it a little ahead on the audio clock, so a slow
// frame never makes it stumble.
//
//   lobby / done   pads, bass and the off-beat chop
//   race           + kick, shaker, clap
//   heat > .25     + the hook (rough water, the last 150 m)
//   heat > .55     + a doubled kick
//
// A World Tour level brings a tune of its own (level-sound.js) for the same band, on the same grid,
// with a few more instruments: they are at the bottom, and the old rivers never touch them.

export const BPM = 116, STEP = 60 / BPM / 4;          // sixteenths
export const LOOP = 128;                              // two times round the four bars
const hz = n => 440 * 2 ** ((n - 69) / 12);
// I vi IV V in F, a bar each: the bass root, then the chord
const PROG = [[41, [65, 69, 72]], [38, [62, 65, 69]], [46, [62, 65, 70]], [36, [64, 67, 72]]];
const HOOK = [
  [77, 0, 0, 76, 0, 0, 72, 0, 74, 0, 72, 0, 69, 0, 0, 0],
  [69, 0, 0, 72, 0, 0, 74, 0, 77, 0, 0, 0, 74, 0, 72, 0],
  [74, 0, 0, 77, 0, 0, 74, 0, 70, 0, 74, 0, 81, 0, 0, 0],
  [79, 0, 77, 0, 76, 0, 72, 0, 67, 0, 0, 0, 72, 0, 0, 0],
];

// what sounds on sixteenth `i`: [voice, midi note, level, seconds after the step]
export function notes(i, mood, heat = 0) {
  const st = i % 16, bar = (i >> 4) % 4, [root, chord] = PROG[bar], race = mood === 'race', out = [];
  if (st === 0 || st === 10) out.push(['bass', root, 0.36, 0]);
  if (st === 6) out.push(['bass', root + 7, 0.24, 0]);
  if (st % 4 === 2) chord.forEach((n, k) => out.push(['pan', n, race ? 0.06 : 0.045, k * 0.008]));
  if (!race && st === 0) for (const n of chord) out.push(['pad', n - 12, 0.03, 0]);
  if (race) {
    if (st === 14) out.push(['bass', root + 12, 0.2, 0]);
    if (st % 4 === 0) out.push(['kick', 0, st ? 0.4 : 0.52, 0]);
    out.push(['shaker', 0, st % 2 ? 0.03 : 0.055, 0]);
    if (st === 4 || st === 12) out.push(['clap', 0, 0.15 + heat * 0.08, 0]);
    if (heat > 0.55 && (st === 7 || st === 15)) out.push(['kick', 0, 0.28, 0]);
  }
  const n = HOOK[bar][st];
  if (n && (race ? heat > 0.25 : mood === 'lobby' && i % LOOP >= 64)) out.push(['lead', n, race ? 0.1 + heat * 0.04 : 0.06, 0]);
  return out;
}

// what a reed, an organ or a horn is made of: how loud each harmonic is
const WAVE = {
  accordion: [1, .72, .5, .62, .3, .36, .22, .2, .14, .1, .08, .06],
  cane: [.55, .9, 1, .7, .42, .3, .2, .12, .1, .06],
  organ: [1, .62, .5, .34, 0, .2, 0, .15],
  brass: [1, .9, .8, .6, .45, .33, .22, .15, .1, .07],
  strings: [1, .5, .33, .25, .2, .17, .14, .12, .11, .1, .09, .08],
  twang: Array.from({ length: 16 }, (_, k) => Math.abs(Math.sin((k + 1) * .53)) / (k + 1) ** .8),
};
// so that a level written in a tune sounds as loud on one guest as on another
const LOUD = { tuba: .42, log: 1.55, conga: 1.3, horn: 1.65, reed: 1.1, 'cave drip': 1.7, 'cave reed': 1.4, twang: 1.2, trombone: 1.45, synth: 1.4, arp: 1.3, strings: 1.7, cornet: 1.1 };

export class Score {
  constructor(ctx, out, noise) {
    this.ctx = ctx; this.noise = noise; this.step = 0; this.next = 0; this.on = false; this.heat = 0; this.mood = '';
    this.out = out;
    // a short dub echo on the lead
    const dl = this.echo = ctx.createDelay(1), lp = ctx.createBiquadFilter(), fb = ctx.createGain();
    dl.delayTime.value = STEP * 3; lp.type = 'lowpass'; lp.frequency.value = 2400; fb.gain.value = 0.28;
    dl.connect(lp).connect(fb).connect(dl); lp.connect(out);
  }
  // `tune` is a level's own (level-sound.js) and `s` where on its river we are; without one it is the house tune
  update(mood, heat = 0, tune = null, s = 0) {
    if (this.ctx.state !== 'running') { this.on = false; return; }
    const now = this.ctx.currentTime;
    if (mood === 'race' && this.mood !== 'race') this.step = this.heat = 0;   // GO lands on the one
    this.mood = mood; this.heat += (heat - this.heat) * 0.05;
    if (!this.on || this.next < now - 0.1) { this.on = true; this.next = now + 0.05; }   // start, or resync after a stall
    while (this.next < now + 0.2) {
      for (const v of tune ? this._local(tune, mood, s) : notes(this.step, mood, this.heat)) this.play(v, this.next);
      this.step = (this.step + 1) % LOOP; this.next += STEP;
    }
  }
  // the tune changes with the stretch, on a bar line; a part marked `now` does not wait for one
  _local(tune, mood, s) {
    const want = tune.part(s, mood), P = tune.parts[want]; let first = [];
    if (tune !== this.tune || want !== this.part && (P.now || this.step % 16 === 0) || !this.step && mood === 'race') {
      if (P.top && want !== this.part) this.step = 0;
      if (want !== this.part && this.tune === tune && mood === 'race') first = P.open || first;
      this.tune = tune; this.part = want;
    }
    return first.concat(tune.notes(this.step, mood, this.heat, this.part));
  }
  play([voice, n, vol, late, len = 2], at) {
    const t = at + late, f = hz(n);
    if (voice === 'bass') { this._osc('triangle', f, t, 0.32, vol); this._osc('sine', f * 2, t, 0.13, vol * 0.35); }
    else if (voice === 'pan' || voice === 'lead') {
      // a pan is a clean fundamental, an octave a hair sharp, and a short inharmonic ring
      this._osc('sine', f, t, 0.5, vol); this._osc('sine', f * 2.01, t, 0.22, vol * 0.45); this._osc('triangle', f * 2.76, t, 0.09, vol * 0.22);
      if (voice === 'lead') this._osc('sine', f, t, 0.35, vol * 0.5, this.echo);
    } else if (voice === 'pad') this._pad(f, t, vol);
    else if (voice === 'kick') this._osc('sine', 130, t, 0.22, vol, this.out, 42);
    else if (voice === 'shaker') this._hiss('highpass', 7000, t, 0.05, vol);
    else if (voice === 'clap') for (const d of [0, 0.011, 0.022]) this._hiss('bandpass', 1500, t + d, 0.09, vol);
    else this._guest(voice, f, t, vol, len * STEP);
  }
  // THE GUESTS: one or two of these a river
  _guest(voice, f, t, vol, dur) {
    vol *= LOUD[voice] || 1;
    switch (voice) {
      case 'accordion': for (const c of [-9, 8]) this._hold('accordion', f, t, dur * .92, vol, { a: .022, cents: c, cut: 2700, sag: .85, wob: 7 }); break;
      case 'tuba': this._hold('triangle', f, t, Math.min(dur, .3), vol, { a: .012, sag: .45 }); this._hold('brass', f, t, Math.min(dur, .24), vol * .35, { a: .015, cut: 520, sag: .4 }); break;
      case 'log': this._osc('sine', f * 1.45, t, .24, vol, this.out, f); this._osc('triangle', f * 2.9, t, .05, vol * .35); break;
      case 'conga': this._osc('sine', f * 1.5, t, .15, vol, this.out, f); this._hiss('bandpass', 1700, t, .025, vol * .45); break;
      case 'horn': for (const c of [-6, 6]) this._hold('brass', f, t, dur * .85, vol, { a: .03, cents: c, cut: 320, open: 1500, sag: .75 }); break;
      case 'tom': this._osc('sine', f * 1.7, t, .34, vol, this.out, f * .85); this._hiss('lowpass', 700, t, .04, vol * .3); break;
      case 'doum': this._osc('sine', 128, t, .36, vol, this.out, 64); this._hiss('lowpass', 420, t, .06, vol * .4); break;
      case 'tek': this._hiss('bandpass', 2900, t, .05, vol); this._osc('triangle', 790, t, .05, vol * .4); break;
      case 'cave doum': this._osc('sine', 118, t, .42, vol, this.out, 58); this._osc('sine', 118, t, .3, vol * .8, this._cave(), 60); break;
      case 'cave tek': this._osc('triangle', 720, t, .05, vol * .5); this._osc('triangle', 720, t, .06, vol, this._cave()); break;
      case 'cave drip': this._osc('sine', f, t, .07, vol * .6, this.out, f * 1.6); this._osc('sine', f, t, .08, vol, this._cave(), f * 1.5); break;
      case 'cave reed': this._hold('cane', f, t, dur, vol, { a: .12, r: .3, cut: 900, sag: .8, wob: 16, out: this._cave() }); break;
      case 'reed': this._hold('cane', f, t, dur * .95, vol, { a: .03, cut: 2300, sag: .85, wob: 20, from: f * .945 }); this._hiss('bandpass', 2400, t, .05, vol * .22); break;
      case 'twang': this._pluck(f, t, Math.max(.2, Math.min(dur * 1.3, .9)), vol); break;
      case 'organ': this._hold('organ', f, t, dur * .97, vol, { a: .012, sag: 1, wob: 9 }); break;
      case 'cornet': this._hold('brass', f, t, dur * .88, vol, { a: .022, cut: 1100, open: 3300, sag: .8, wob: 13 }); break;
      case 'trombone': this._hold('brass', f, t, Math.min(dur, .15), vol, { a: .012, cut: 600, open: 1500, sag: .6 }); break;
      case 'synth bass': this._hold('sawtooth', f, t, Math.min(dur, .24), vol, { a: .005, cut: 1100, open: 190, sag: .55 }); this._osc('sine', f, t, .2, vol * .8); break;
      case 'arp': this._hold('square', f, t, .11, vol, { a: .004, cut: 2600, open: 900, sag: .4 }); this._osc('square', f, t, .1, vol * .3, this.echo); break;
      case 'synth': for (const c of [-8, 8]) this._hold('sawtooth', f, t, dur * .9, vol, { a: .012, cents: c, cut: 2500, sag: .75, wob: 11 }); break;
      case 'strings': this._hold('strings', f, t, Math.min(dur, .2), vol, { a: .012, cut: 1700, sag: .5 }); break;
      case 'snare': this._hiss('highpass', 1700, t, .11, vol); this._osc('triangle', 205, t, .06, vol * .6, this.out, 150); break;
      case 'crash': this._hiss('highpass', 3600, t, 2.2, vol, true); break;
    }
  }
  _wave(name) { const k = this.waves ||= {}, h = WAVE[name]; return k[name] ||= this.ctx.createPeriodicWave(new Float32Array(h.length + 1), Float32Array.from([0, ...h])); }
  // a long stone room, built the first time somebody drums in one
  _cave() {
    if (this.cave) return this.cave;
    const c = this.ctx, dl = this.cave = c.createDelay(1), lp = c.createBiquadFilter(), fb = c.createGain();
    dl.delayTime.value = STEP * 6; lp.type = 'lowpass'; lp.frequency.value = 1500; fb.gain.value = .52;
    dl.connect(lp).connect(fb).connect(dl); lp.connect(this.out);
    return dl;
  }
  // a note that is held: a soft start, a wobble once it has settled, and let go of
  _hold(wave, f, t, dur, vol, { a = .02, r = .05, cents = 0, cut = 0, open = 0, sag = .7, wob = 0, from = 0, out = this.out } = {}) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), end = t + Math.max(dur, a + .03); g.gain.value = 0;
    if (WAVE[wave]) o.setPeriodicWave(this._wave(wave)); else o.type = wave;
    o.frequency.setValueAtTime(from || f, t); if (from) o.frequency.exponentialRampToValueAtTime(f, t + .05);
    o.detune.setValueAtTime(cents, t);
    if (wob && dur > .34) { const len = dur - .16, n = Math.ceil(len * 40), k = new Float32Array(n + 1); for (let i = 0; i <= n; i++) k[i] = cents + wob * Math.min(1, i / 12) * Math.sin(i / n * len * 34); o.detune.setValueCurveAtTime(k, t + .15, len); }
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.linearRampToValueAtTime(vol * sag, end); g.gain.linearRampToValueAtTime(.0001, end + r);
    if (cut) { const b = c.createBiquadFilter(); b.type = 'lowpass'; b.frequency.setValueAtTime(cut, t); if (open) b.frequency.exponentialRampToValueAtTime(open, t + Math.min(.12, dur)); o.connect(b).connect(g); } else o.connect(g);
    g.connect(out); o.start(t); o.stop(end + r + .02);
  }
  // a wet guitar string: bright for a moment, then round, and some of it down the spring
  _pluck(f, t, dur, vol) {
    const c = this.ctx, o = c.createOscillator(), b = c.createBiquadFilter(), g = c.createGain(), wet = c.createGain(); g.gain.value = 0;
    o.setPeriodicWave(this._wave('twang')); o.frequency.setValueAtTime(f * 1.012, t); o.frequency.exponentialRampToValueAtTime(f, t + .06);
    if (dur > .7) o.frequency.linearRampToValueAtTime(f * .985, t + dur);                                  // leaning on the arm
    b.type = 'lowpass'; b.Q.value = 2; b.frequency.setValueAtTime(4600, t); b.frequency.exponentialRampToValueAtTime(1100, t + dur * .6);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    wet.gain.value = .5; o.connect(b).connect(g).connect(this.out); g.connect(wet).connect(this.echo); o.start(t); o.stop(t + dur + .02);
  }
  // a gain is 1 until its first event, and a sound can start a sample before that: a tick now and then. So every
  // voice starts from nothing
  _osc(type, f, t, dur, vol, out = this.out, to = 0) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(); g.gain.value = 0;
    o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur * 0.55);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.02);
  }
  _pad(f, t, vol) {
    const c = this.ctx, g = c.createGain(), lp = c.createBiquadFilter(), dur = STEP * 16; g.gain.value = 0;
    lp.type = 'lowpass'; lp.frequency.value = 900;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    for (const d of [-6, 6]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = d; o.connect(lp); o.start(t); o.stop(t + dur + 0.05); }
    lp.connect(g).connect(this.out);
  }
  _hiss(type, freq, t, dur, vol, loop = false) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); g.gain.value = 0;
    s.buffer = this.noise; s.loop = loop; f.type = type; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(this.out); s.start(t, Math.random() * 0.8); s.stop(t + dur + 0.02);
  }
}
