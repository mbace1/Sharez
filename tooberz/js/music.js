// MUSIC (v18) — a steel-pan groove in F, 116 BPM, synthesised like everything
// else here. `notes()` is the score as plain data (no audio, so bare node can
// test it); `Score` schedules it a little ahead on the audio clock, so a slow
// frame never makes it stumble.
//
//   lobby / done   pads, bass and the off-beat chop
//   race           + kick, shaker, clap
//   heat > .25     + the hook (rough water, the last 150 m)
//   heat > .55     + a doubled kick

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

export class Score {
  constructor(ctx, out, noise) {
    this.ctx = ctx; this.noise = noise; this.step = 0; this.next = 0; this.on = false; this.heat = 0; this.mood = '';
    this.out = out;
    // a short dub echo on the lead
    const dl = this.echo = ctx.createDelay(1), lp = ctx.createBiquadFilter(), fb = ctx.createGain();
    dl.delayTime.value = STEP * 3; lp.type = 'lowpass'; lp.frequency.value = 2400; fb.gain.value = 0.28;
    dl.connect(lp).connect(fb).connect(dl); lp.connect(out);
  }
  update(mood, heat = 0) {
    if (this.ctx.state !== 'running') { this.on = false; return; }
    const now = this.ctx.currentTime;
    if (mood === 'race' && this.mood !== 'race') this.step = this.heat = 0;   // GO lands on the one
    this.mood = mood; this.heat += (heat - this.heat) * 0.05;
    if (!this.on || this.next < now - 0.1) { this.on = true; this.next = now + 0.05; }   // start, or resync after a stall
    while (this.next < now + 0.2) {
      for (const v of notes(this.step, mood, this.heat)) this.play(v, this.next);
      this.step = (this.step + 1) % LOOP; this.next += STEP;
    }
  }
  play([voice, n, vol, late], at) {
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
  }
  _osc(type, f, t, dur, vol, out = this.out, to = 0) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur * 0.55);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.02);
  }
  _pad(f, t, vol) {
    const c = this.ctx, g = c.createGain(), lp = c.createBiquadFilter(), dur = STEP * 16;
    lp.type = 'lowpass'; lp.frequency.value = 900;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    for (const d of [-6, 6]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = d; o.connect(lp); o.start(t); o.stop(t + dur + 0.05); }
    lp.connect(g).connect(this.out);
  }
  _hiss(type, freq, t, dur, vol) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; f.type = type; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(this.out); s.start(t, Math.random() * 0.8); s.stop(t + dur + 0.02);
  }
}
