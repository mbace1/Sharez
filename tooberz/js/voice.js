// VOICES — six people with no words. Synthesised: a buzz for the throat, three
// filters for the mouth, a little breath. fear.js says what is worth a noise;
// this decides who gets to make it. Screams are the rare thing; the small odd noises
// go with the small odd faces.
//
// It has to stay funny for a whole race, so it is mostly a list of reasons not to
// speak: three voices at once at the most, the player first, and nobody tells
// the same joke twice in a row.

// f0: speaking pitch in Hz, size: a big head has low formants, vib: wobble in cents and Hz,
// rasp: gravel, brk: how far the voice cracks upward in a scream
export const CAST = [
  { f0: 158, size: 1, vib: 45, rate: 6.2, rasp: .1, brk: 1.5, wave: 'sawtooth' },      // Deckhand: cracks like a yodel
  { f0: 96, size: .85, vib: 70, rate: 4.4, rasp: .25, brk: 1.12, wave: 'sawtooth' },   // Mustache: a bellow
  { f0: 262, size: 1.2, vib: 30, rate: 8.5, rasp: 0, brk: 1.3, wave: 'triangle' },     // Aviator: a kettle
  { f0: 196, size: 1.06, vib: 40, rate: 6.8, rasp: .5, brk: 1.2, wave: 'sawtooth' },   // Sunburn: gravel
  { f0: 82, size: .78, vib: 90, rate: 5, rasp: .12, brk: 1.75, wave: 'sawtooth' },     // Dad Bod: a tuba that gives up and squeaks
  { f0: 330, size: 1.24, vib: 110, rate: 5.8, rasp: 0, brk: 1.1, wave: 'sawtooth' },   // After Hours: opera
  { f0: 123, size: 1.18, vib: 10, rate: 3.2, rasp: .36, brk: 1.05, wave: 'sawtooth' }, // Aqua Fit: forty years of shouting over a pool
  { f0: 415, size: 1.3, vib: 18, rate: 10.5, rasp: .3, brk: 1.25, wave: 'sawtooth' },    // Birthday: a party blower
];
const VOWEL = { a: [820, 1250, 2700], e: [540, 1850, 2550], o: [470, 860, 2500], u: [320, 760, 2300], uh: [620, 1150, 2450] };

// One utterance. Works on any BaseAudioContext, so a test can render it offline.
// Returns { until, stop(t) }: held notes run until they are stopped, or to their own limit.
export function utter(ctx, out, noise, who, kind, t0, { big = 0, bend = 1 } = {}) {
  const C = CAST[who % CAST.length], f = C.f0 * bend;
  const amp = ctx.createGain(); amp.gain.setValueAtTime(0, t0); amp.connect(out);
  const osc = ctx.createOscillator(); osc.type = C.wave;
  const lfo = ctx.createOscillator(), depth = ctx.createGain(); lfo.frequency.value = C.rate; depth.gain.value = 0; lfo.connect(depth).connect(osc.detune);
  const throat = ctx.createGain(); throat.gain.value = 1; osc.connect(throat);
  const dark = ctx.createBiquadFilter(); dark.type = 'lowpass'; dark.frequency.value = 5200 * C.size; dark.connect(amp);
  const body = ctx.createGain(); body.gain.value = C.wave === 'triangle' ? .1 : .16; throat.connect(body).connect(dark);
  const mouth = [0, 1, 2].map(i => {
    const b = ctx.createBiquadFilter(), g = ctx.createGain(); b.type = 'bandpass'; b.Q.value = [5, 8, 9][i]; g.gain.value = [1.5, 1.05, .5][i] * (C.wave === 'triangle' ? 1.3 : 1);
    throat.connect(b).connect(g).connect(dark); return b;
  });
  const air = ctx.createBufferSource(), airF = ctx.createBiquadFilter(), airG = ctx.createGain();
  air.buffer = noise; air.loop = true; airF.type = 'bandpass'; airF.frequency.value = 2200; airF.Q.value = .8; airG.gain.value = 0; air.connect(airF).connect(airG).connect(amp);
  let grit = null, gritG = null;
  const wobble = (rate, k) => { grit = ctx.createOscillator(); gritG = ctx.createGain(); grit.type = 'square'; grit.frequency.value = rate; gritG.gain.value = k; throat.gain.value = 1 - k; grit.connect(gritG).connect(throat.gain); };
  const say = (v, t, glide = 0) => mouth.forEach((b, i) => { const q = VOWEL[v][i] * C.size; if (glide) b.frequency.linearRampToValueAtTime(q, t + glide); else b.frequency.setValueAtTime(q, t); });
  const note = (hz, t, glide = 0) => glide ? osc.frequency.exponentialRampToValueAtTime(hz, t + glide) : osc.frequency.setValueAtTime(hz, t);
  const puff = (t, a, len, v) => { amp.gain.setValueAtTime(0.0001, t); amp.gain.linearRampToValueAtTime(v, t + a); amp.gain.setValueAtTime(v, t + Math.max(a, len * .55)); amp.gain.linearRampToValueAtTime(0.0001, t + len); };
  let end, held = false;

  if (kind === 'whoa') {
    // the wobble: one held note that goes round twice, higher each time, until it is settled either way
    held = true; end = t0 + 1.6; say('u', t0); say('o', t0, .2); note(f * .95, t0);
    for (const [k, at] of [[1.3, .35], [1.08, .7], [1.6, 1.05], [1.3, 1.3], [1.95, 1.55]]) osc.frequency.linearRampToValueAtTime(f * k, t0 + at);
    depth.gain.value = C.vib * .8; amp.gain.linearRampToValueAtTime(.6, t0 + .06); amp.gain.setValueAtTime(.6, end - .15); amp.gain.linearRampToValueAtTime(.0001, end);
  } else if (kind === 'uhoh') {
    say('uh', t0); note(f * 1.32, t0); puff(t0, .015, .14, .55);
    say('o', t0 + .2); note(f * 1.12, t0 + .2); note(f * .86, t0 + .2, .34); puff(t0 + .2, .025, .36, .6); end = t0 + .6;
  } else if (kind === 'yelp') {
    say('e', t0); say('a', t0, .07); note(f * 1.5, t0); note(f * 2.5, t0, .06); note(f * 1.35, t0 + .06, .15); puff(t0, .008, .24, .75);
    airG.gain.value = .12; end = t0 + .26;
  } else if (kind === 'scream') {
    // climbs, cracks, then hangs there wobbling until somebody hits the water
    held = true; end = t0 + 3.2;
    say('uh', t0); say('a', t0, .22);
    note(f * 1.35, t0); note(f * 2.1, t0, .4); note(f * 2.1 * C.brk, t0 + .4, .09); note(f * 2.25 * C.brk, t0 + .49, 2.3);
    depth.gain.setValueAtTime(0, t0); depth.gain.linearRampToValueAtTime(C.vib, t0 + .7); depth.gain.linearRampToValueAtTime(C.vib * 2.2, t0 + 2.6);
    lfo.frequency.setValueAtTime(C.rate, t0); lfo.frequency.linearRampToValueAtTime(C.rate * 1.5, t0 + 2.6);
    amp.gain.linearRampToValueAtTime(.5, t0 + .05); amp.gain.linearRampToValueAtTime(.8, t0 + .45); amp.gain.linearRampToValueAtTime(.6, end - .4); amp.gain.linearRampToValueAtTime(0.0001, end);
    airG.gain.value = .07; if (C.rasp) wobble(C.f0 * .27, C.rasp * .6);
  } else if (kind === 'gargle') {
    // the same scream through a mouthful of river: chopped, muffled, with bubbles on top
    held = true; end = t0 + 2.6;
    say('u', t0); for (let q = .12, i = 0; q < 2.5; q += .17, i++) { say(i & 1 ? 'u' : 'o', t0 + q, .12); note(f * (1.35 + .32 * Math.sin(i * 2.3)), t0 + q); }
    note(f * 1.4, t0); dark.frequency.value = 1150; wobble(15 + who * 1.3, .46);
    grit.frequency.setValueAtTime(13, t0); grit.frequency.linearRampToValueAtTime(24, t0 + 2.4);
    amp.gain.linearRampToValueAtTime(.65, t0 + .06); amp.gain.setValueAtTime(.65, end - .3); amp.gain.linearRampToValueAtTime(0.0001, end);
    for (let q = .03, i = 0; q < 2.3; q += .075 + .05 * ((i * 7) % 5) / 4, i++) {
      const o = ctx.createOscillator(), g = ctx.createGain(), b = 330 + 95 * ((i * 5) % 7), a = t0 + q; o.frequency.setValueAtTime(b, a); o.frequency.exponentialRampToValueAtTime(b * 2.1, a + .055);
      g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(.3, a + .008); g.gain.linearRampToValueAtTime(0, a + .06); o.connect(g).connect(amp); o.start(a); o.stop(a + .07);
    }
  } else if (kind === 'gasp') {
    // breath IN: noise that opens upward, with a squeak on the end of it
    airG.gain.setValueAtTime(1.5, t0); airG.gain.linearRampToValueAtTime(1.9, t0 + .3); airG.gain.linearRampToValueAtTime(0, t0 + .42);
    airF.frequency.setValueAtTime(700 * C.size, t0); airF.frequency.exponentialRampToValueAtTime(3100 * C.size, t0 + .36);
    throat.gain.setValueAtTime(0, t0); throat.gain.setValueAtTime(.55, t0 + .1); say('a', t0); note(f * 1.5, t0); note(f * 2.7, t0 + .1, .3); puff(t0, .05, .46, .55); end = t0 + .5;
  } else if (kind === 'hum') {
    // a little tune with the mouth shut, for no reason anybody can see
    held = true; dark.frequency.value = 900 * C.size; say('u', t0); let t = t0;
    [1, 1.19, 1.5, 1.33, 1.19, 1, 1].forEach((k, i) => { const len = i > 4 ? .5 : .28; note(f * k * 1.12, t); note(f * k * 1.15, t, .05); puff(t, .05, len * .94, C.wave === 'triangle' ? .2 : .4); t += len; });
    depth.gain.value = C.vib * .4; end = t;
  } else if (kind === 'hm') {
    // a question, through the nose
    dark.frequency.value = 1100 * C.size; say('uh', t0); note(f * .92, t0); note(f * .9, t0, .1); note(f * 1.55, t0 + .1, .22); puff(t0, .03, .34, .85); end = t0 + .36;
  } else if (kind === 'squeak') {
    // tiny, and far too long: it wavers, nearly stops, and thinks better of it
    held = true; end = t0 + 1.7; osc.type = 'triangle'; say('e', t0);
    const hz = Math.min(1150, f * 4.6); note(hz, t0); note(hz * 1.09, t0, .5); note(hz * .97, t0 + .5, .5); note(hz * 1.3, t0 + 1.05, .6);
    depth.gain.setValueAtTime(12, t0); depth.gain.linearRampToValueAtTime(75, end); lfo.frequency.value = C.rate * 1.7;
    const q = f < 140 ? .4 : 1;                                  // a low voice squeaks right where the mouth rings
    for (const [v, at] of [[.5, .04], [.32, .9], [.06, 1.02], [.45, 1.15], [.0001, 1.7]]) amp.gain.linearRampToValueAtTime(v * q, t0 + at);
  } else if (kind === 'flap') {
    // lips let go of: a horse, more or less
    say('u', t0); note(f * .8, t0); note(f * .55, t0, .6); dark.frequency.value = 1700; airF.frequency.value = 700; airG.gain.value = 1.1;
    for (let i = 0, t = t0; i < 13; i++) { const len = .038 + i * .0021; puff(t, .006, len * .8, .85 * (1 - i / 17)); t += len; end = t; }
  } else if (kind === 'grunt') {
    say('uh', t0); note(f * .86, t0); note(f * .62, t0, .16); puff(t0, .012, .19, .85); dark.frequency.value = 1500; airG.gain.value = .15; end = t0 + .22;
  } else if (kind === 'whistle') {
    // not a voice at all, so the throat stays out of it
    held = true; osc.type = 'sine'; body.gain.value = 0; mouth.forEach(b => b.disconnect()); throat.connect(amp); airF.frequency.value = 1900; airF.Q.value = 3; airG.gain.value = .16; depth.gain.value = 14;
    const hz = 760 + f * 1.6; let t = t0;
    [[1, .16], [1.26, .16], [1.5, .34], [1.26, .16], [1.5, .16], [1.68, .5], [1, .3]].forEach(([k, len]) => { note(hz * k * .93, t); note(hz * k, t, .045); puff(t, .02, len * .92, .3); t += len; }); end = t;
  } else if (kind === 'smack') {
    // tasting it. twice, then thinking about it
    airF.frequency.value = 1700 * C.size; airF.Q.value = 2.5; airG.gain.value = 2.2; throat.gain.value = .35; say('u', t0); note(f * .9, t0);
    for (const q of [0, .7]) { puff(t0 + q, .004, .035, .8); note(f * 1.3, t0 + q, .03); }
    airG.gain.setValueAtTime(0, t0 + 1.15); throat.gain.setValueAtTime(1, t0 + 1.15); say('uh', t0 + 1.2); note(f * 1.05, t0 + 1.2); note(f * .85, t0 + 1.2, .3); puff(t0 + 1.2, .04, .34, .6); end = t0 + 1.56;
  } else if (kind === 'yawn') {
    held = true; end = t0 + 1.9; say('uh', t0); say('a', t0, .6); note(f * .95, t0); note(f * 1.5, t0, .55); say('o', t0 + 1.1, .6); note(f * .7, t0 + .7, 1.1);
    airG.gain.value = .3; amp.gain.linearRampToValueAtTime(.25, t0 + .3); amp.gain.linearRampToValueAtTime(.55, t0 + .8); amp.gain.linearRampToValueAtTime(.0001, end);
  } else {
    // laughs are the same syllable falling downstairs
    const smug = kind === 'chuckle', n = smug ? 4 : big ? 8 : 5, gap = smug ? .15 : .125;
    airG.gain.value = smug ? .1 : .2;
    let t = t0;
    if (!smug) { say('a', t); note(f * 1.2, t); note(f * 2, t, .16); puff(t, .03, .2, .5); t += .23; }    // the breath that lets go
    for (let i = 0; i < n; i++, t += gap * (1 + i * .035)) {
      const top = smug ? 1.12 - i * .07 : 1.95 - i * .13 + (i === n - 2 ? .3 : 0);
      say(smug ? 'uh' : i % 3 === 2 ? 'e' : 'a', t); note(f * top, t); note(f * top * .82, t, gap * .7); puff(t, .012, gap * .78, (smug ? .5 : .68) * (1 - i / n * .35));
    }
    end = t + .1;
  }
  osc.start(t0); lfo.start(t0); air.start(t0, .1); if (grit) grit.start(t0);
  const all = [osc, lfo, air, ...(grit ? [grit] : [])], kill = t => { for (const n of all) try { n.stop(t); } catch { /* already over */ } };
  kill(end + .03);
  osc.onended = () => amp.disconnect();
  const h = { kind, held, until: end, stop(t) {
    if (t >= h.until) return;
    const g = amp.gain; if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(t); else { g.cancelScheduledValues(t); g.setValueAtTime(.5, t); }
    g.linearRampToValueAtTime(0.0001, t + .07); kill(t + .1); h.until = t + .08;
  } };
  return h;
}

// seconds before the same person may do the same thing again: [you, them].
// A scream off a wave waits nearly three times as long as one off a real drop.
const AGAIN = { whoa: [1.6, 4], uhoh: [9, 14], yelp: [2.2, 5], scream: [2.5, 6], gargle: [3, 7], gasp: [3, 7], laugh: [8, 13], chuckle: [9, 13],
  hum: [14, 20], hm: [7, 11], squeak: [9, 14], flap: [9, 14], grunt: [7, 12], whistle: [12, 18], smack: [10, 14], yawn: [14, 18] };
const LOUD = { whoa: 1.1, uhoh: 1.1, yelp: .85, scream: 1, gargle: 1, gasp: .6, laugh: 1.3, chuckle: 1.25,
  hum: 1, hm: 1.1, squeak: .5, flap: .9, grunt: 1.15, whistle: .55, smack: .9, yawn: .95 };   // the player's scream sits about 11 dB over the rapids
const ODD = new Set(['hum', 'hm', 'squeak', 'flap', 'grunt', 'whistle', 'smack', 'yawn']), ODDGAP = 2.4;   // small noises need room: one at a time, and only from close by
const HEAR = 30, MAX = 3;

export class Voices {
  constructor(audio) { this.audio = audio; this.on = []; this.last = {}; this.rival = this.odd = -9; this.nth = 0; }
  quiet() { const c = this.audio.ctx; if (c) for (const o of this.on) o.h.stop(c.currentTime); this.on.length = 0; }

  // once a frame. `mine(id)` says whose rider is on this couch; `live` is false in menus.
  update(fear, sim, view, mine, live) {
    const A = this.audio, c = A.ctx;
    if (!c || !A.sfx || !live || A.muted || c.state !== 'running') { if (fear) fear.cues.length = 0; if (this.on.length) this.quiet(); return; }
    const now = c.currentTime;
    this.on = this.on.filter(o => o.h.until > now);
    for (const o of this.on) this._place(o, sim, view, now);
    for (const q of fear.cues) {
      const old = this.on.find(o => o.id === q.id);
      if (q.k === 'hush') { if (old?.h.held) old.h.stop(now); continue; }
      this._say(q, old, sim, view, mine(q.id), now);
    }
    fear.cues.length = 0;
  }
  _say(q, old, sim, view, me, now) {
    const key = q.id + q.k, wait = AGAIN[q.k][me ? 0 : 1] * (q.k === 'scream' && !(q.h > 2) ? 2.8 : 1), at = this._where(q.id, sim, view);
    if (old?.h.held && q.k !== 'gasp') old.h.stop(now);                    // the note you were holding is over either way
    if (q.k === 'gasp' && old?.h.kind === 'gargle') old.h.stop(now);       // the gasp is the end of the gargle, whoever it is
    else if (q.k === 'gasp' && !me) return;
    else if (now - (this.last[key] ?? -99) < wait) return;
    if (!me && (at.d > HEAR || now - this.rival < .55)) return;
    if (ODD.has(q.k)) { if (now - this.odd < ODDGAP || !me && at.d > 13 || this.on.length > 1) return; this.odd = now; }
    if (this.on.length >= MAX) {
      const far = this.on.filter(o => !o.me && o.h.until > now + .1).sort((a, b) => b.d - a.d)[0];
      if (!far || !me && far.d < at.d) return;
      far.h.stop(now); this.on.splice(this.on.indexOf(far), 1);
    }
    const c = this.audio.ctx, g = c.createGain(), pan = c.createStereoPanner ? c.createStereoPanner() : null;
    if (pan) g.connect(pan).connect(this.audio.sfx); else g.connect(this.audio.sfx);
    const o = { id: q.id, me, g, pan, d: 0, loud: LOUD[q.k] }; this._place(o, sim, view, now, true);
    const who = sim.tubers[q.id].color;
    // never quite the same twice, and a shade higher each time it goes on happening
    o.h = utter(c, g, this.audio.noise, who, q.k, now + .01 + (me ? 0 : .06), { big: q.big, bend: .95 + .035 * (this.nth++ % 4) });
    this.last[key] = now; if (!me) this.rival = now;
    this.on.push(o);
  }
  _where(id, sim, view) {
    const p = sim.tubers[id].rider.translation(), cam = view.panes?.lenses ? view.panes.near(p) : view.camera, c = cam?.position || cam || p, m = cam?.matrixWorld?.elements;
    const dx = p.x - c.x, dy = p.y - (c.y || 0), dz = p.z - c.z, d = Math.hypot(dx, dy, dz), side = m ? dx * m[0] + dz * m[2] : dx;
    return { d, pan: Math.max(-.85, Math.min(.85, side / Math.max(4, d))) };
  }
  _place(o, sim, view, now, first = false) {
    const w = this._where(o.id, sim, view); o.d = w.d;
    const v = o.loud * (o.me ? 1 : .8 / (1 + Math.max(0, w.d - 4) / 6)), p = o.me ? w.pan * .3 : w.pan;
    if (first) { o.g.gain.value = v; if (o.pan) o.pan.pan.value = p; }
    else { o.g.gain.setTargetAtTime(v, now, .08); if (o.pan) o.pan.pan.setTargetAtTime(p, now, .08); }
  }
}
