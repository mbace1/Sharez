// AUDIO — synthesised, nothing sampled, every voice through one master gain
// so mute really mutes. Off until the first key or button, as browsers insist.
//
// v7: a MUSIC bus and an SFX bus under the master, each with its own volume
// (remembered), and an adaptive score: a sunny steel-pan groove in F that is
// scheduled a little ahead on the audio clock (so a slow frame never makes it
// stumble) and grows layers with how rough the water is and how close the
// finish is. Lobby is pads and bass; the race adds drums, the rapids the lead.

const BPM = 116, STEP = 60 / BPM / 4;                 // sixteenth notes
const NOTE = n => 440 * Math.pow(2, (n - 69) / 12);
// I vi IV V in F, one bar each: root, then the chord tones the pads and pans play
const PROG = [[41, [65, 69, 72]], [38, [62, 65, 69]], [46, [62, 65, 70]], [36, [64, 67, 72]]];
// the hook: two bars, sixteenth steps, MIDI or 0 for a rest, played over bars 1-2 and 3-4
const HOOK = [
  [77, 0, 0, 76, 0, 0, 72, 0, 74, 0, 72, 0, 69, 0, 0, 0],
  [70, 0, 0, 72, 0, 0, 74, 0, 77, 0, 0, 0, 76, 0, 72, 0],
  [77, 0, 0, 76, 0, 0, 72, 0, 74, 0, 77, 0, 81, 0, 0, 0],
  [79, 0, 77, 0, 76, 0, 72, 0, 74, 0, 0, 0, 72, 0, 0, 0],
];
const VOLS = [1, 0.6, 0.3, 0];

export class Audio {
  constructor() {
    this.ctx = null; this.muted = localStorage.getItem('tooberzMute') === '1'; this.river = null;
    const v = k => { const x = parseFloat(localStorage.getItem(k)); return VOLS.includes(x) ? x : 1; };
    this.musicVol = v('tooberzMusic'); this.sfxVol = v('tooberzSfx');
    this.song = { on: false, step: 0, next: 0, mood: 'lobby', heat: 0 };
  }
  wake() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const c = this.ctx = new AC();
    this.master = c.createGain(); this.master.gain.value = this.muted ? 0 : 0.5; this.master.connect(c.destination);
    // a gentle bus compressor so a pile-up of splashes does not clip
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.2;
    this.sfx = c.createGain(); this.sfx.gain.value = this.sfxVol; this.sfx.connect(comp);
    this.mus = c.createGain(); this.mus.gain.value = this.musicVol * 0.55; this.mus.connect(comp);
    comp.connect(this.master);
    // a short echo on the pans: what makes a synth read as a steel drum on a river
    const dl = this.echo = c.createDelay(1); dl.delayTime.value = STEP * 3; const fb = c.createGain(); fb.gain.value = 0.28;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400;
    dl.connect(lp).connect(fb).connect(dl); lp.connect(this.mus);
    // one second of noise, reused by every splash and by the river bed
    const buf = this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
    const f = this.riverF = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500;
    const g = this.river = c.createGain(); g.gain.value = 0;
    src.connect(f).connect(g).connect(this.sfx); src.start();
  }
  setMusic(v) { this.musicVol = v; localStorage.setItem('tooberzMusic', v); if (this.mus) this.mus.gain.setTargetAtTime(v * 0.55, this.ctx.currentTime, 0.05); }
  setSfx(v) { this.sfxVol = v; localStorage.setItem('tooberzSfx', v); if (this.sfx) this.sfx.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05); }

  // ── the score ───────────────────────────────────────────────────────────
  // mood: 'lobby' | 'race' | 'done'; heat 0..1 (rapids + the final stretch)
  music(mood, heat = 0) {
    const S = this.song; S.mood = mood; S.heat += (heat - S.heat) * 0.05;
    if (!this.ctx || this.ctx.state !== 'running' || this.musicVol === 0) { S.on = false; return; }
    const now = this.ctx.currentTime;
    if (!S.on || S.next < now - 0.25) { S.on = true; S.next = now + 0.05; }   // (re)start, or resync after a stall
    while (S.next < now + 0.18) { this._step(S.step, S.next); S.step = (S.step + 1) % 256; S.next += STEP; }
  }
  _step(i, t) {
    const S = this.song, bar = (i >> 4) & 3, st = i & 15, phrase = (i >> 6) & 3;
    const [root, chord] = PROG[bar], race = S.mood === 'race', h = S.heat, lobby = S.mood !== 'race';
    // bass: root on 1, a fifth-skip pickup, octave pop on the and-of-3
    if (st === 0 || st === 10) this._pluck(NOTE(root), t, 0.32, 0.38, 'triangle');
    if (st === 6) this._pluck(NOTE(root + 7), t, 0.2, 0.26, 'triangle');
    if (st === 14 && race) this._pluck(NOTE(root + 12), t, 0.14, 0.22, 'triangle');
    // pans on the off-beats: the calypso chop
    if (st % 4 === 2) chord.forEach((n, k) => this._pan(NOTE(n), t + k * 0.008, lobby ? 0.05 : 0.07, false));
    // a pad under the lobby and the results so they breathe
    if (lobby && st === 0) chord.forEach(n => this._pad(NOTE(n - 12), t, STEP * 16));
    if (race) {
      // drums: kick on the beat, shaker on every sixteenth (accented off-beats), clap on 2 and 4
      if (st % 4 === 0) this._kick(t, st === 0 ? 0.55 : 0.42);
      this._shake(t, st % 2 ? 0.035 : 0.06);
      if (st === 4 || st === 12) this._clap(t, 0.16 + h * 0.08);
      if (h > 0.55 && (st === 7 || st === 15)) this._kick(t, 0.28);      // the rapids double the kick
    }
    // the hook: from the first rough water in a race; every other phrase on the lobby river
    const hook = race ? h > 0.25 : phrase % 2 === 1;
    if (hook) { const n = HOOK[(i >> 4) & 3][st]; if (n) this._pan(NOTE(n), t, lobby ? 0.07 : 0.1 + h * 0.04, true); }
  }
  _osc(type, f, t, dur, vol, out) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.02); return o;
  }
  _pluck(f, t, dur, vol, type) { this._osc(type, f, t, dur, vol, this.mus); this._osc('sine', f * 2, t, dur * 0.4, vol * 0.3, this.mus); }
  _pan(f, t, vol, wet) {
    // a steel pan is a bright fundamental plus an inharmonic ring a little under an octave and a half up
    this._osc('sine', f, t, 0.5, vol, this.mus); this._osc('sine', f * 2.01, t, 0.22, vol * 0.45, this.mus); this._osc('triangle', f * 2.76, t, 0.09, vol * 0.22, this.mus);
    if (wet) this._osc('sine', f, t, 0.35, vol * 0.5, this.echo);
  }
  _pad(f, t, dur) {
    const c = this.ctx, g = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.03, t + 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    for (const d of [-6, 6]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = d; o.connect(lp); o.start(t); o.stop(t + dur + 0.05); }
    lp.connect(g).connect(this.mus);
  }
  _kick(t, vol) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    o.connect(g).connect(this.mus); o.start(t); o.stop(t + 0.25);
  }
  _noise(t, freq, q, dur, vol, type = 'highpass') {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; f.type = type; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(this.mus); s.start(t, Math.random() * 0.8); s.stop(t + dur + 0.02);
  }
  _shake(t, vol) { this._noise(t, 7000, 0.7, 0.05, vol); }
  _clap(t, vol) { for (const d of [0, 0.011, 0.022]) this._noise(t + d, 1500, 1.2, 0.09, vol, 'bandpass'); }
  toggle() { this.muted = !this.muted; localStorage.setItem('tooberzMute', this.muted ? '1' : '0'); if (this.master) this.master.gain.value = this.muted ? 0 : 0.5; return this.muted; }
  setRiver(rapid) {
    if (!this.river) return;
    const t = this.ctx.currentTime;
    this.river.gain.setTargetAtTime(0.05 + 0.22 * rapid, t, 0.4);
    this.riverF.frequency.setTargetAtTime(450 + 1800 * rapid, t, 0.4);
  }
  tone(type, f0, f1, dur, vol = 0.3, delay = 0) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this.sfx); o.start(t); o.stop(t + dur + 0.02);
  }
  hiss(freq, dur, vol = 0.3) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; f.type = 'bandpass'; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(freq * 0.35, t + dur); f.Q.value = 0.8;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f).connect(g).connect(this.sfx); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }
  event(e) {
    switch (e.t) {
      case 'twang': this.tone('triangle', 520 + 500 * e.power, 130, 0.16, 0.22); break;
      case 'plop': this.tone('sine', 620, 160, 0.09, 0.14); break;
      case 'skip': this.tone('sine', 900, 500, 0.05, 0.1); break;
      case 'bonk': this.tone('square', 240, 90, 0.12, 0.2); this.tone('sine', 880, 440, 0.1, 0.12); break;
      case 'pickup': [660, 880, 1320].forEach((f, i) => this.tone('triangle', f, f, 0.1, 0.18, i * 0.06)); break;
      case 'boom': this.hiss(500, 0.7, 0.7); this.tone('sine', 160, 40, 0.5, 0.45); if (e.why !== 'balloon') this.tone('sawtooth', 700, 350, 0.12, 0.14); break;
      case 'honk': this.tone('sawtooth', 311, 300, 0.45, 0.28); this.tone('sawtooth', 392, 380, 0.45, 0.24); break;
      case 'whack': this.hiss(e.kind === 'paddle' ? 2400 : 1500, 0.14, 0.3); if (e.hit) this.tone('square', e.kind === 'paddle' ? 180 : 320, 80, 0.14, 0.24); break;
      case 'bump': this.tone('sine', e.hard ? 150 : 210, 60, e.hard ? 0.25 : 0.14, e.hard ? 0.4 : 0.2); this.tone('triangle', 420, 200, 0.08, 0.12); break;
      case 'windup': this.tone('sine', 260, 520, 0.11, 0.1); break;
      case 'bubbled': this.tone('sine', 300, 1200, 0.3, 0.22); break;
      case 'unbubble': this.tone('sine', 1400, 500, 0.06, 0.2); break;
      case 'throw': this.tone('sine', 400, 700, 0.12, 0.14); if (e.kind === 'homing') this.tone('sawtooth', 500, 900, 0.3, 0.12, 0.05); break;
      case 'drop': this.tone('sawtooth', 620, 480, 0.1, 0.14); this.tone('sawtooth', 480, 380, 0.1, 0.12, 0.1); break;
      case 'dunk': this.hiss(1400, 0.5, 0.5); this.tone('sine', 500, 90, 0.35, 0.25); break;
      case 'splash': this.hiss(e.big ? 1100 : 1800, e.big ? 0.45 : 0.22, e.big ? 0.45 : 0.22); break;
      case 'mount': this.tone('triangle', 330, 660, 0.12, 0.18); break;
      case 'hop': this.tone('sine', 260, 520, 0.12, 0.15); break;
      case 'rescue': this.tone('triangle', 440, 880, 0.18, 0.18); this.tone('triangle', 660, 1320, 0.18, 0.14, 0.12); break;
      case 'go': this.tone('square', 880, 880, 0.35, 0.2); break;
      case 'tick': this.tone('square', 440, 440, 0.12, 0.16); break;
      case 'join': this.tone('triangle', 500, 1000, 0.12, 0.2); break;
      case 'finish': [523, 659, 784, 1047].forEach((f, i) => this.tone('triangle', f, f, 0.22, 0.2, i * 0.1)); break;
    }
  }
}
