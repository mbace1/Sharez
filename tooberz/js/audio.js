// AUDIO — synthesised, nothing sampled, every voice through one master gain
// so mute really mutes. Off until the first key or button, as browsers insist.

import { Score } from './music.js?v=32';
import { Place, tuneOf } from './level-sound.js?v=32';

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
  _say(e) {
    switch (e.t) {
      case 'twang': this.tone('triangle', 520 + 500 * e.power, 130, 0.16, 0.22); break;
      case 'plop': this.tone('sine', 620, 160, 0.09, 0.14); break;
      case 'skip': this.tone('sine', 900, 500, 0.05, 0.1); break;
      // HOLD ON: a wet rubber squeak as the hand lands, and a pop as it comes off
      case 'tell': this.tone('sine', 300, 470, .1, .05); break;
      case 'snap': case 'ungrab': this.tone('sine', 520, 190, .07, .12); break;
      case 'armsout': this.tone('triangle', 640, 150, .4, .16); this.tone('sine', 300, 90, .3, .14, .05); break;
      case 'grab': this.tone('triangle', 240, 560, .12, .15); this.hiss(550, .12, .12); this.tone('sawtooth', 780, 1240, .07, .035, .03); this.tone('sawtooth', 1180, 860, .06, .03, .1); break;
      case 'slipgrip': this.tone('sine', 420, 810, .16, .15); break;
      case 'toss': this.tone('sine', 880, 170, .09, .2); this.hiss(1450, .24, .26); this.tone('triangle', 270, 114, .22, .25);
        this.tone('sine', 608, 364, .14, .12, .035); break;
      // TAKING A TUBE: two wet slaps, and the pop and gulp of changing places
      case 'rim': for (const d of [0, .07]) { this.hiss(900, .07, .34, d); this.tone('sine', 230, 95, .08, .22, d); } break;
      case 'rimoff': this.tone('triangle', 520, 190, .12, .13); this.hiss(1500, .16, .16, .04); break;
      case 'steal': this.tone('sine', 190, 760, .1, .24); this.tone('triangle', 392, 392, .1, .16, .1); this.tone('triangle', 494, 494, .1, .16, .19); this.tone('triangle', 740, 700, .24, .18, .28); break;
      case 'yank': this.tone('triangle', 700, 210, .13, .2); this.hiss(1200, .16, .2); break;
      case 'freshtube': this.tone('sine', 170, 640, .14, .28); this.tone('sine', 900, 1300, .05, .16, .13); this.hiss(1300, .3, .22, .08); break;
      // THE PLUNGER: a hollow puff, a thunk, two notes when the cord goes tight, and the cup coming off
      case 'plunge': this.tone('sine', 340, 130, .1, .26); this.hiss(1900, .16, .14, .02); break;
      case 'thunk': this.tone('sine', 175, 70, .13, .36); this.tone('square', 420, 150, .05, .1); this.tone('sine', 560, 240, .09, .16, .05); break;
      case 'taut': this.tone('triangle', 196, 208, .12, .17); this.tone('triangle', 294, 277, .26, .19, .1); break;
      case 'plungeoff': if (e.why === 'miss') this.tone('sine', 380, 240, .1, .07); else { this.tone('sine', 300, 1050, .07, .26); this.tone('sine', 700, 380, .06, .1, .07); } break;
      // toys: one breaking, one afloat, one put right
      case 'snapitem': if (e.kind === 'brolly') { this.tone('triangle', 700, 180, .3, .25); this.hiss(1200, .3, .25); } else if (e.kind === 'paddle') { this.tone('square', 1300, 180, .05, .22); this.hiss(3200, .09, .4); this.tone('triangle', 260, 90, .16, .2, .04); } else { this.tone('sawtooth', 420, 90, .22, .13); this.hiss(1100, .14, .2); } break;
      // the tour's own: a rocket shaken and let off, an umbrella, a bun, a bunch of birch
      case 'fizz': if (e.what === 'shake') { for (let i = 0; i < 5; i++) this.tone('square', 900 + 120 * i, 500, .04, .1, .13 * i); this.hiss(5200, .5, .1, .15); } else if (e.what === 'go') { this.hiss(2600, 1.4, .34); this.tone('sine', 180, 420, .5, .2); } else { this.tone('sawtooth', 600, 120, .35, .2); this.hiss(1800, .4, .3); } break;
      case 'brolly': this.hiss(900, .09, .3); this.tone('triangle', 220, 520, .12, .25, .03); break;
      case 'block': this.tone('sine', 520, 980, .1, .28); this.tone('sine', 980, 620, .16, .2, .09); break;
      case 'stick': this.tone('sine', 260, 90, .22, .32); this.hiss(700, .25, .2); break;
      case 'unstick': if (e.why === 'time') [523, 659, 784].forEach((f, i) => this.tone('triangle', f, f, .16, .18, i * .12)); else { this.tone('sine', 140, 900, .16, .3); this.hiss(1500, .12, .2); } break;
      case 'whisk': this.hiss(3400, .08, .3); this.hiss(3000, .08, .26, .14); if (e.n) this.hiss(6000, .7, .12, .2); break;
      case 'dropitem': this.tone('sine', 480, 210, .12, .12, .05); break;
      case 'mend': [440, 587, 880].forEach((f, i) => this.tone('triangle', f, f, .08, .14, i * .055)); this.hiss(4200, .1, .1); break;
      case 'beer': this.tone('triangle', 890, 530, .12, .11); this.hiss(6800, .42, .13, .03); [0, 1, 2].forEach(i => this.tone('sine', 1250 + 330 * i, 1900 + 330 * i, .05, .03, .16 + .07 * i)); break;      // a knock, the fizz, three bubbles
      case 'bonk': this.tone('square', 240, 90, 0.12, 0.2); this.tone('sine', 880, 440, 0.1, 0.12); break;
      case 'pickup': if (e.from === 'river') { this.hiss(1500, .14, .2); this.tone('sine', 260, 720, .11, .2); this.tone('triangle', 880, 990, .12, .14, .09); break; } [660, 880, 1320].forEach((f, i) => this.tone('triangle', f, f, 0.1, 0.18, i * 0.06)); break;
      case 'boom': this.hiss(500, 0.7, 0.7); this.tone('sine', 160, 40, 0.5, 0.45); if (e.why !== 'balloon') this.tone('sawtooth', 700, 350, 0.12, 0.14); break;
      case 'honk': this.tone('sawtooth', 311, 300, 0.45, 0.28); this.tone('sawtooth', 392, 380, 0.45, 0.24); break;
      case 'whack': this.hiss(e.kind === 'paddle' ? 2400 : 1500, 0.14, 0.3); if (e.hit) this.tone('square', e.kind === 'paddle' ? 180 : 320, 80, 0.14, 0.24); break;
      case 'bump': this.tone('sine', e.hard ? 150 : 210, 60, e.hard ? .25 : .14, e.hard ? .36 : .18);
        this.tone('triangle', 420, 200, .08, .11);
        if ((e.power??0)>.55) this.hiss(1720,.15,.13,.024);
        break;
      case 'pileup': {
        const power=e.power??.5, depth=e.depth??2;
        // A deeper chain has a brighter vinyl squeak but a lighter thump.
        this.tone('sine',174-depth*9,55,.22,.21+.16*power);
        this.tone('triangle',300+depth*54,172,.14,.12,.028);
        this.hiss(1860,.25,.13+.14*power,.036);
        break;
      }
      case 'windup': this.tone('sine', 260, 520, 0.11, 0.1); break;
      case 'bubbled': this.tone('sine', 300, 1200, 0.3, 0.22); break;
      case 'unbubble': this.tone('sine', 1400, 500, 0.06, 0.2); break;
      case 'throw': this.tone('sine', 400, 700, 0.12, 0.14); if (e.kind === 'homing') this.tone('sawtooth', 500, 900, 0.3, 0.12, 0.05); break;
      case 'drop': this.tone('sawtooth', 620, 480, 0.1, 0.14); this.tone('sawtooth', 480, 380, 0.1, 0.12, 0.1); break;
      case 'dunk': this.hiss(1400, 0.5, 0.5); this.tone('sine', 500, 90, 0.35, 0.25); break;
      case 'splash':
        if ((e.slam??0)>.4) {
          this.tone('sine',117,43,.23,.14+.23*e.slam);
          this.hiss(1380,.39,.39); this.hiss(2570,.17,.13,.046);
        } else this.hiss(e.big ? 1100 : 1800, e.big ? .45 : .22, e.big ? .45 : .22);
        break;
      case 'mount': this.tone('triangle', 330, 660, 0.12, 0.18); break;
      case 'rope': if (e.what === 'on') { this.tone('triangle', 150, 90, .22, .2); this.hiss(700, .3, .1); this.tone('sawtooth', 210, 340, .5, .03, .08); } else if (e.what === 'off') { this.tone('sine', 330, e.good ? 1180 : 420, e.good ? .5 : .2, .16); this.hiss(1500, .45, e.good ? .14 : .06); } break;
      // bamboo: a board that twangs, a deck that creaks when you land and lets go with a whoop
      case 'party': if (e.what === 'bounce') { this.tone('triangle', 190, e.high ? 620 : 430, .2, .24); this.tone('sawtooth', 96, 150, .26, .05); for (let i = 0; i < 4; i++) this.tone('triangle', 240 + i * 24, 220, .05, .08, .05 + i * .06); } else if (e.what === 'deck') { this.tone('triangle', 170, 96, .16, .2); this.tone('sawtooth', 230, 300, .6, .02, .1); } else if (e.what === 'fling') { this.tone('sine', 360, 1240, .5, .15); this.hiss(1500, .45, .13); } break;      // the big blown-up animal and its crowd speak for themselves (level-sound.js)
      // a trick goes up a scale: each one after another starts higher than the last
      case 'trick': { if (e.what === 'lip') break; const k = [1, 1.122, 1.26, 1.498][Math.min(3, e.n - 1)]; if (e.what === 'up') { this.tone('triangle', 330 * k, 990 * k, .22, .17); this.hiss(2200, .16, .14); } else if (e.clean) { for (let i = 0; i < 1 + e.n; i++) this.tone('triangle', 523 * k * [1, 1.26, 1.498, 2, 2.52][i], 523 * k * [1, 1.26, 1.498, 2, 2.52][i], .13, .15, i * .055); this.hiss(1200, .3, .26); } else this.hiss(900, .25, .24); break; }
      case 'hop': this.tone('sine', 260, 520, 0.12, 0.15); break;
      case 'rescue': this.tone('triangle', 440, 880, 0.18, 0.18); this.tone('triangle', 660, 1320, 0.18, 0.14, 0.12); break;
      case 'go': this.tone('square', 880, 880, 0.35, 0.2); break;
      // LAST ONE AFLOAT: an arch is near, you are the one it would take, and somebody has gone
      case 'arch': this.tone('triangle', 392, 392, .1, .16); this.tone('triangle', 523, 523, .16, .16, .12); break;
      case 'danger': for (const d of [0, .16]) { this.tone('square', 330, 300, .1, .12, d); this.tone('sine', 165, 150, .12, .2, d); } break;
      case 'through': this.tone('triangle', 660, 990, .1, .12); break;
      case 'out': [392, 349, 311, 262].forEach((f, i) => this.tone('sawtooth', f, f * (i > 2 ? .82 : .98), i > 2 ? .5 : .16, .13, i * .17)); this.hiss(900, .5, .3, .5); break;
      case 'split': this.tone('triangle', 660, 660, 0.13, 0.15); this.tone('triangle', 880, e.ahead ? 1320 : 880, 0.22, 0.16, 0.09); break;
      case 'tick': this.tone('square', 440, 440, 0.12, 0.16); break;
      case 'join': this.tone('triangle', 500, 1000, 0.12, 0.2); break;
      case 'finish': [523, 659, 784, 1047].forEach((f, i) => this.tone('triangle', f, f, 0.22, 0.2, i * 0.1)); break;
    }
  }
}
