// AUDIO — synthesised, nothing sampled, every voice through one master gain
// so mute really mutes. Off until the first key or button, as browsers insist.

import { Score } from './music.js?v=54';
import { Place, tuneOf } from './level-sound.js?v=54';
import { make, takesOf, SOUNDS } from './foley.js?v=54';
import { cues } from './cues.js?v=54';

// v18: MUSIC and SFX are separate buses under the master, each with a remembered volume.
const MUSIC = 0.9;                      // about -29 dB in a race: over the calm river, level with the rapids
export const LEVELS = [1, 0.6, 0.3, 0];
const stored = k => { try { const v = parseFloat(localStorage.getItem(k)); return LEVELS.includes(v) ? v : 1; } catch { return 1; } };
const keep = (k, v) => { try { localStorage.setItem(k, v); } catch { /* session only */ } };

export class Audio {
  constructor() {
    this.ctx = this.river = null;
    this.musicVol = stored('tooberzMusic'); this.sfxVol = stored('tooberzSfx');
    try { this.muted = localStorage.getItem('tooberzMute') === '1'; } catch { this.muted = false; }
  }
  wake() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const c = this.ctx = new AC();
    this.master = c.createGain(); this.master.gain.value = this.muted ? 0 : 0.5;
    // Keep multi-rider impacts punchy without clipping when several land together.
    const limiter = c.createDynamicsCompressor();
    limiter.threshold.value = -13; limiter.ratio.value = 6;
    limiter.attack.value = .008; limiter.release.value = .14;
    this.master.connect(limiter).connect(c.destination);
    this.sfx = c.createGain(); this.sfx.gain.value = this.sfxVol; this.sfx.connect(this.master);
    this.mus = c.createGain(); this.mus.gain.value = this.musicVol * MUSIC; this.mus.connect(this.master);
    // one second of noise, reused by every splash and by the river bed
    const buf = this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
    const f = this.riverF = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500;
    const g = this.river = c.createGain(); g.gain.value = 0;
    const froth = this.froth = c.createGain(); froth.gain.value = 0;
    const white = this.frothF = c.createBiquadFilter(); white.type = 'bandpass';
    white.frequency.value = 2050; white.Q.value = .73;
    src.connect(f).connect(g).connect(this.sfx);
    src.connect(white).connect(froth).connect(this.sfx); src.start();
    this._bake();
  }
  // v35: the sounds of things (foley.js), made a few at a time so nothing stutters; one wanted sooner is made there and then
  _bake() {
    const c = this.ctx, todo = SOUNDS.flatMap(n => Array.from({ length: takesOf(n) }, (_, k) => [n, k])); this.waves = new Map();
    const go = () => { const t = performance.now(); while (todo.length && performance.now() - t < 6) this._wave(...todo.shift()); if (todo.length) setTimeout(go, 30); }; setTimeout(go, 60);
    this.last = new Map();
  }
  _wave(name, take) {
    const key = name + take; let b = this.waves.get(key); if (b) return b;
    const w = make(name, take, 32000); b = this.ctx.createBuffer(1, w.length, 32000); b.getChannelData(0).set(w); this.waves.set(key, b); return b;
  }
  /** play one: `rate` is how high (1 as made), `loose` how much that may wander */
  play(name, vol = .3, { rate = 1, delay = 0, loose = .06 } = {}) {
    vol *= this.loud ?? 1; if (!this.ctx || vol < .004) return;
    const c = this.ctx, n = takesOf(name), take = n < 2 ? 0 : ((this.last.get(name) ?? Math.floor(Math.random() * n)) + 1 + Math.floor(Math.random() * (n - 1))) % n; this.last.set(name, take);
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = this._wave(name, take); s.playbackRate.value = rate * (1 + (Math.random() * 2 - 1) * loose); g.gain.value = vol;
    s.connect(g).connect(this._out()); s.start(c.currentTime + delay);
  }
  // the water guns: k is how loud the nearest one is (0 none), hit whether it is landing on somebody
  setHose(k, hit) {
    if (!this.ctx || (!this.hose && !(k > 0))) return;
    const c = this.ctx, t = c.currentTime;
    if (!this.hose) { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this._wave('hose', 0); s.loop = true; f.type = 'lowpass'; g.gain.value = 0; s.connect(f).connect(g).connect(this.sfx); s.start(); this.hose = { s, f, g, on: false }; }
    const h = this.hose; h.g.gain.setTargetAtTime(k * .3, t, k > 0 ? .02 : .05); h.f.frequency.setTargetAtTime(hit ? 2300 : 6500, t, .05); h.s.playbackRate.setTargetAtTime(hit ? .82 : 1.06, t, .05);
    if (k > 0 && !h.on) { this.loud = k; this.play('spurt', .34); this.loud = 1; } h.on = k > 0;
  }
  setMusic(v) { this.musicVol = v; keep('tooberzMusic', v); if (this.mus) this.mus.gain.setTargetAtTime(v * MUSIC, this.ctx.currentTime, 0.05); }
  setSfx(v) { this.sfxVol = v; keep('tooberzSfx', v); if (this.sfx) this.sfx.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05); }
  // once a frame: 'lobby' | 'race' | 'done', how hot the river is (0..1), and on a World Tour level which one and where
  music(mood, heat, level = null, s = 0) {
    if (!this.ctx || this.muted || !this.musicVol) { if (this.score) this.score.on = false; return; }
    (this.score ||= new Score(this.ctx, this.mus, this.noise)).update(mood, heat, level ? tuneOf(level) : null, s);
  }
  toggle() {
    this.muted = !this.muted;
    try { localStorage.setItem('tooberzMute', this.muted ? '1' : '0'); } catch { /* session only */ }
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }
  setRiver(rapid) {
    if (!this.river) return;
    const t = this.ctx.currentTime;
    this.river.gain.setTargetAtTime(rapid === null ? 0 : 0.05 + 0.22 * rapid, t, 0.4);
    const r = rapid === null ? 0 : Math.max(0, Math.min(1, rapid));
    this.froth.gain.setTargetAtTime(.17*r*r,t,.24);
    if (rapid !== null) {
      this.riverF.frequency.setTargetAtTime(380 + 1320 * r, t, .4);
      this.frothF.frequency.setTargetAtTime(1640 + 1520*r,t,.27);
    }
  }
  // the air and the big things of a World Tour river, heard from `at`; no race on one, and it all stops
  setPlace(sim, at) {
    if (!this.ctx) return;
    if (this.place && this.place.sim !== sim) { this.place.stop(); this.place = null; }
    if (sim) (this.place ||= new Place(this.ctx, this.sfx, this.noise, sim)).update(at);
  }
  // rain on the river, and nothing at all until there is some: the other rivers never build it
  setStorm(k) {
    if (!this.ctx || (!this.rain && !(k > .02))) return;
    const c = this.ctx, t = c.currentTime;
    if (!this.rain) {
      const make = (type, f, q) => { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b).connect(g).connect(this.sfx); s.start(t, Math.random()); return g; };
      this.rain = make('highpass', 3400, .3); this.gust = make('bandpass', 310, .9);
    }
    this.rain.gain.setTargetAtTime(.055 * k, t, .6);
    this.gust.gain.setTargetAtTime(k * (.05 + .045 * Math.sin(t * .7) * Math.sin(t * .23 + 1)), t, .5);
  }
  // rubber under load: k is how wound up the loudest grip on this couch is, 0 for none.
  // It climbs with the wind-up and stick-slips, like a balloon being bent.
  setCreak(k) {
    if (!this.ctx || (!this.creak && !(k > 0))) return;
    const c = this.ctx, t = c.currentTime;
    if (!this.creak) {
      const o = c.createOscillator(), chop = c.createOscillator(), cut = c.createGain(), slip = c.createGain(), b = c.createBiquadFilter(), g = c.createGain();
      o.type = 'sawtooth'; chop.type = 'square'; cut.gain.value = slip.gain.value = .5; b.type = 'bandpass'; b.Q.value = 3; g.gain.value = 0;
      chop.connect(cut).connect(slip.gain); o.connect(slip).connect(b).connect(g).connect(this.sfx); o.start(); chop.start(); this.creak = { o, chop, b, g };
    }
    const q = this.creak; q.g.gain.setTargetAtTime(k > 0 ? .05 + .09 * k : 0, t, k > 0 ? .05 : .02);
    q.o.frequency.setTargetAtTime(95 + 190 * k, t, .06); q.chop.frequency.setTargetAtTime(13 + 26 * k, t, .06); q.b.frequency.setTargetAtTime(520 + 900 * k, t, .06);
  }
  // near 0..1: a far one only rolls, a near one cracks first
  thunder(near = .5) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), len = 3.4 + 1.4 * (1 - near), vol = .34 + .4 * near;
    if (near > .7) this.hiss(1900, .28, .16 * near);
    s.buffer = this.noise; s.loop = true; s.playbackRate.value = .5;
    f.type = 'lowpass'; f.frequency.setValueAtTime(130 + 260 * near, t); f.frequency.exponentialRampToValueAtTime(55, t + len);
    g.gain.setValueAtTime(.001, t); g.gain.exponentialRampToValueAtTime(vol, t + .06 + .25 * (1 - near));
    for (let i = 1; i < 6; i++) g.gain.linearRampToValueAtTime(vol * (1 - i / 6) * (i % 2 ? .45 + .2 * Math.random() : 1), t + .1 + len * i / 6);
    g.gain.linearRampToValueAtTime(0, t + len);
    s.connect(f).connect(g).connect(this.sfx); s.start(t, Math.random()); s.stop(t + len + .05);
  }
  // where the voices of one event come out: over to the side it happened on, for the few that did not happen in the middle
  _out() {
    const c = this.ctx; if (!this.side || !c.createStereoPanner) return this.sfx;
    if (!this.at) { this.at = c.createStereoPanner(); this.at.pan.value = this.side; this.at.connect(this.sfx); } return this.at;
  }
  tone(type, f0, f1, dur, vol = 0.3, delay = 0) {
    vol *= this.loud ?? 1; if (!this.ctx || vol < .004) return;
    const c = this.ctx, t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.value = 0; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this._out()); o.start(t); o.stop(t + dur + 0.02);
  }
  hiss(freq, dur, vol = 0.3, delay = 0) {
    vol *= this.loud ?? 1; if (!this.ctx || vol < .004) return;
    const c = this.ctx, t = c.currentTime + delay, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; f.type = 'bandpass'; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(freq * 0.35, t + dur); f.Q.value = 0.8;
    g.gain.value = 0; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f).connect(g).connect(this._out()); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }
  /** loud 0..1 for how near it was, side -1..1 for where across the picture */
  event(e, loud = 1, side = 0) {
    this.place?.event(e); if (loud < .03) return;
    this.loud = loud; this.side = Math.abs(side) > .12 ? side : 0; this.at = null;
    this._say(e); this.loud = 1; this.side = 0; this.at = null;
  }
  // which sounds an event is made of is cues.js; nothing in the game makes a noise of its own
  _say(e) { for (const [name, vol, rate = 1, delay = 0, loose] of cues(e)) this.play(name, vol, { rate, delay, loose }); }
}
