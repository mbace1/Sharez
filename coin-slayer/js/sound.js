// The machine's sound. Every voice is synthesised and timed; nothing is a file.

const hz = m => 440 * 2 ** ((m - 69) / 12);

export class Kit {
  constructor(ctx, dest = ctx.destination) {
    this.ctx = ctx; this.last = {};
    const c = ctx.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 5; c.attack.value = 0.004; c.release.value = 0.16;
    this.master = ctx.createGain(); this.master.gain.value = 0.72; this.master.connect(c); c.connect(dest);
    this.fx = ctx.createGain(); this.fx.connect(this.master);
    // the band goes through a filter (the wall it plays behind until the
    // doors open) and a gain the kick leans on
    this.band = ctx.createBiquadFilter(); this.band.type = 'lowpass'; this.band.frequency.value = 260; this.band.Q.value = 0.8;
    this.duck = ctx.createGain(); this.bandGain = ctx.createGain(); this.bandGain.gain.value = 0.85;
    this.duck.connect(this.band); this.drums = ctx.createGain(); this.drums.connect(this.band);
    this.band.connect(this.bandGain); this.bandGain.connect(this.master);
    // a small bright room: two seconds of shaped noise
    const n = Math.floor(ctx.sampleRate * 1.5), ir = ctx.createBuffer(2, n, ctx.sampleRate);
    let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 1073741823.5) - 1;
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = rnd() * (1 - i / n) ** 3; }
    const rv = ctx.createConvolver(); rv.buffer = ir; const wet = ctx.createGain(); wet.gain.value = 0.22;
    this.send = ctx.createGain(); this.send.connect(rv); rv.connect(wet); wet.connect(this.master);
    const nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = rnd();
    this.noiseBuf = nb;
  }
  open(t, f = 16000, glide = 0.05) { this.band.frequency.cancelScheduledValues(t); this.band.frequency.setTargetAtTime(f, t, glide); }
  rare(key, t, gap) { if (t - (this.last[key] ?? -9) < gap) return false; this.last[key] = t; return true; }

  tone(t, f, { type = 'sine', dur = 0.12, vol = 0.2, slide = 0, a = 0.004, pan = 0, out = this.fx, wet = 0, lp = 0, det = 0 } = {}) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (det) o.detune.value = det;
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dur);
    let n = o;
    if (lp) { const q = c.createBiquadFilter(); q.type = 'lowpass'; q.frequency.setValueAtTime(lp, t); q.frequency.exponentialRampToValueAtTime(Math.max(80, lp * 0.3), t + dur); q.Q.value = 3; n.connect(q); n = q; }
    n.connect(g); n = g;
    if (pan) { const p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); n.connect(p); n = p; }
    n.connect(out); if (wet) { const w = c.createGain(); w.gain.value = wet; n.connect(w); w.connect(this.send); }
    o.start(t); o.stop(t + a + dur + 0.04);
  }
  noise(t, dur, { vol = 0.2, f = 2000, q = 1, type = 'bandpass', a = 0.002, to = 0, out = this.fx, wet = 0, pan = 0 } = {}) {
    const c = this.ctx, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noiseBuf; s.loop = true; fl.type = type; fl.frequency.setValueAtTime(f, t); fl.Q.value = q;
    if (to) fl.frequency.exponentialRampToValueAtTime(to, t + a + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dur);
    s.connect(fl); fl.connect(g); let n = g;
    if (pan) { const p = c.createStereoPanner(); p.pan.value = pan; n.connect(p); n = p; }
    n.connect(out); if (wet) { const w = c.createGain(); w.gain.value = wet; n.connect(w); w.connect(this.send); }
    s.start(t, (t * 7.3) % 1.7); s.stop(t + a + dur + 0.04);
  }
  play(name, t, ...a) { SFX[name]?.(this, t, ...a); }
}

const pent = [0, 2, 4, 7, 9];
const chime = (k, t, ms, o = {}) => ms.forEach((m, i) => k.tone(t + i * (o.gap ?? 0.055), hz(m), { type: 'square', dur: 0.14, vol: 0.05, wet: 0.5, ...o }));
const SFX = {
  fire(k, t, p = 0.5) { k.noise(t, 0.07, { f: 1100, vol: 0.25 }); k.tone(t, 110 + p * 70, { type: 'triangle', dur: 0.16, vol: 0.3, slide: 3 }); },
  load(k, t) { k.tone(t, 300, { type: 'square', dur: 0.03, vol: 0.05 }); k.noise(t, 0.03, { f: 2400, vol: 0.1 }); },
  flip(k, t, side = 0) { k.noise(t, 0.035, { f: 1500, q: 0.7, vol: 0.2, pan: side ? 0.4 : -0.4 }); k.tone(t, 95, { type: 'square', dur: 0.05, vol: 0.12, slide: 0.6, pan: side ? 0.4 : -0.4 }); },
  shot(k, t, v = 60) { k.tone(t, 180, { type: 'triangle', dur: 0.08, vol: Math.min(0.26, v / 500), slide: 2.2 }); },
  nail(k, t, x = 0, v = 10) { if (k.rare('nail', t, 0.028)) k.tone(t, 2500 + ((x * 137 + v * 31) % 1900 + 1900) % 1900, { dur: 0.06, vol: Math.min(0.07, 0.02 + v / 900), pan: x / 32 }); },
  click(k, t, x = 0, v = 20) { if (k.rare('click', t, 0.04)) k.tone(t, 3900, { dur: 0.03, vol: Math.min(0.06, v / 900), pan: x / 32 }); },
  knock(k, t, x = 0, v = 20) { if (k.rare('knock', t, 0.05)) k.tone(t, 210 + (Math.abs(x) * 9) % 80, { type: 'triangle', dur: 0.05, vol: Math.min(0.1, v / 700), pan: x / 32 }); },
  bumper(k, t, id = 0, n = 0) { if (!k.rare('bump', t, 0.035)) return; const m = 60 + pent[n % 5] + 12 * (Math.floor(n / 5) % 2); k.tone(t, hz(m), { type: 'square', dur: 0.09, vol: 0.09, wet: 0.4, pan: id % 2 ? 0.4 : -0.4 }); k.tone(t, hz(m + 12), { dur: 0.16, vol: 0.07, wet: 0.5 }); k.tone(t, 130, { dur: 0.08, vol: 0.22, slide: 0.5 }); },
  sling(k, t, id = 0) { k.noise(t, 0.05, { f: 2600, vol: 0.18, pan: id ? 0.5 : -0.5 }); k.tone(t, 420, { type: 'sawtooth', dur: 0.07, vol: 0.09, slide: 0.5, lp: 2600 }); },
  target(k, t, n = 1) { k.tone(t, hz(67 + n * 2), { type: 'square', dur: 0.2, vol: 0.07, wet: 0.6 }); k.noise(t, 0.06, { f: 800, vol: 0.25 }); },
  lane(k, t, n = 1) { chime(k, t, [72 + n * 2, 79 + n * 2], { gap: 0.06, type: 'triangle', vol: 0.1 }); },
  teeth(k, t, n = 1) { k.noise(t, 0.09, { f: 640, q: 0.6, vol: 0.34 }); k.tone(t, 130 + n * 34, { type: 'square', dur: 0.12, vol: 0.13, slide: 0.8 }); },
  crown(k, t) { k.tone(t, 900, { dur: 0.35, vol: 0.12, slide: 0.25, wet: 0.5 }); k.noise(t, 0.2, { f: 1800, to: 400, vol: 0.1 }); },
  over(k, t) { k.noise(t, 0.4, { f: 700, to: 5200, vol: 0.16, a: 0.12, wet: 0.5 }); chime(k, t + 0.1, [74, 81, 86]); },
  spit(k, t) { k.noise(t, 0.16, { f: 420, to: 1500, vol: 0.28, q: 0.8 }); k.tone(t, 170, { type: 'sawtooth', dur: 0.14, vol: 0.13, slide: 0.5, lp: 900 }); },
  eaten(k, t, n = 0) { k.noise(t, 0.08, { f: 500, vol: 0.4, q: 0.5 }); k.tone(t, 90, { type: 'square', dur: 0.12, vol: 0.16 }); chime(k, t, [64 + pent[n % 5], 71 + pent[n % 5], 76 + pent[n % 5]], { gap: 0.04 }); },
  spin(k, t) { for (let i = 0; i < 6; i++) k.tone(t + i * 0.045, 500 + i * 90, { type: 'square', dur: 0.03, vol: 0.035 }); },
  stop(k, t, i = 0) { k.noise(t, 0.06, { f: 900, vol: 0.3 }); k.tone(t, hz(55 + i * 5), { type: 'square', dur: 0.12, vol: 0.09, wet: 0.3 }); },
  // two alike and the third still turning: the room holds its breath
  reach(k, t) { for (let i = 0; i < 9; i++) k.tone(t + i * 0.17, hz(64 + i), { type: 'sawtooth', dur: 0.12, vol: 0.05 + i * 0.005, lp: 2400, wet: 0.6 }); k.tone(t, 60, { dur: 1.6, vol: 0.2, slide: 1.7, a: 0.3 }); },
  match(k, t) { SFX.boom(k, t); chime(k, t, [60, 64, 67, 72, 76, 79, 84], { type: 'sawtooth', dur: 0.4, vol: 0.05, lp: 6000 }); },
  mult(k, t, n = 2) { const b = 57 + Math.min(12, n) * 2; [0, 4, 7, 12, 16].forEach((s, i) => k.tone(t + i * 0.05, hz(b + s), { type: 'sawtooth', dur: 0.3, vol: 0.07, lp: 4600, wet: 0.7 })); k.noise(t, 0.5, { f: 3000, to: 9000, vol: 0.09, wet: 0.5 }); },
  jaws(k, t, on) { k.noise(t, 0.5, { f: on ? 90 : 260, to: on ? 420 : 90, type: 'lowpass', vol: 0.6 }); k.tone(t, on ? 66 : 120, { type: 'sawtooth', dur: 0.6, vol: 0.16, slide: on ? 2.6 : 0.4, lp: 900, wet: 0.5 }); if (!on) SFX.clunk(k, t + 0.08); },
  jackpot(k, t) { SFX.boom(k, t); SFX.cheer(k, t, 3.5); [48, 55, 60, 64, 67, 72, 76, 79, 84].forEach((m, i) => k.tone(t + i * 0.03, hz(m), { type: 'sawtooth', dur: 2.4, vol: 0.055, lp: 6500, wet: 0.8 })); for (let i = 0; i < 24; i++) k.tone(t + 0.3 + i * 0.06, hz(72 + [0, 4, 7, 12][i % 4] + 5 * Math.floor(i / 8)), { type: 'square', dur: 0.1, vol: 0.05, wet: 0.5 }); },
  curse(k, t) { [50, 49, 48, 41].forEach((m, i) => k.tone(t + i * 0.18, hz(m), { type: 'sawtooth', dur: i > 2 ? 1.2 : 0.17, vol: 0.13, lp: 1000, slide: i > 2 ? 0.7 : 1 })); k.noise(t, 0.9, { f: 3000, to: 200, vol: 0.2 }); },
  coin(k, t, x = 0) { if (!k.rare('coin', t, 0.03)) return; const f = 2500 + ((x * 91 + t * 7919) % 2600 + 2600) % 2600; k.tone(t, f, { dur: 0.09, vol: 0.055, pan: Math.max(-1, Math.min(1, x / 30)), wet: 0.2 }); k.noise(t, 0.04, { f: 6500, q: 2, vol: 0.05 }); },
  drain(k, t) { k.tone(t, 260, { type: 'triangle', dur: 0.3, vol: 0.1, slide: 0.35 }); },
  back(k, t) { chime(k, t, [67, 72, 79], { type: 'triangle', vol: 0.1 }); },
  buy(k, t) { chime(k, t, [67, 74, 79, 86], { type: 'triangle', dur: 0.35, vol: 0.09, wet: 0.8 }); }, sell(k, t) { chime(k, t, [79, 72], { type: 'triangle', vol: 0.09 }); },
  no(k, t) { k.tone(t, 130, { type: 'square', dur: 0.12, vol: 0.08, slide: 0.8 }); }, pick(k, t) { k.tone(t, 720, { type: 'square', dur: 0.03, vol: 0.035 }); },
  phone(k, t) { for (let r = 0; r < 2; r++) for (let i = 0; i < 14; i++) k.tone(t + r * 0.95 + i * 0.045, i % 2 ? 1180 : 1460, { type: 'square', dur: 0.035, vol: 0.05, wet: 0.4 }); },
  clunk(k, t) { k.noise(t, 0.12, { f: 500, vol: 0.4, q: 0.5 }); k.tone(t, 80, { type: 'square', dur: 0.16, vol: 0.16, slide: 0.6 }); },
  boom(k, t) { k.tone(t, 120, { dur: 0.9, vol: 0.6, slide: 0.25 }); k.noise(t, 0.35, { f: 200, type: 'lowpass', vol: 0.35 }); },
  cheer(k, t, dur = 2.4, vol = 0.14) { for (const [f, q] of [[700, 1.2], [1200, 1.6], [2100, 2]]) k.noise(t, dur, { f, to: f * 1.25, q, vol: vol * 700 / f + 0.03, a: 0.25, wet: 0.5 }); },
  door(k, t) { for (let i = 0; i < 10; i++) k.tone(t + 0.35 + i * 0.13, 240 + i * 12, { type: 'square', dur: 0.04, vol: 0.08 }); SFX.clunk(k, t + 1.8); SFX.boom(k, t + 1.85); k.noise(t + 1.8, 1.6, { f: 130, to: 420, type: 'lowpass', vol: 0.4, a: 0.5 }); [60, 64, 67, 72, 76].forEach((m, i) => k.tone(t + 2.2 + i * 0.05, hz(m), { type: 'sawtooth', dur: 1.8, vol: 0.045, lp: 5000, wet: 0.9, a: 0.3 })); },
  floor(k, t) { SFX.clunk(k, t); SFX.clunk(k, t + 0.25); SFX.boom(k, t + 0.6); k.noise(t + 0.6, 1.8, { f: 2600, to: 120, vol: 0.4, q: 0.6 }); k.tone(t + 0.6, 420, { type: 'sawtooth', dur: 1.7, vol: 0.13, slide: 0.08, lp: 1800, wet: 0.7 }); },
};

// ── the band: 126 bpm, four chords round and round (F G Em Am, the one every
// good night in a game centre runs on), layers by what the room is doing ──
const BPM = 126, STEP = 60 / BPM / 4;
const CH = [[53, [57, 60, 64, 67]], [55, [59, 62, 65, 69]], [52, [55, 59, 62, 67]], [57, [55, 60, 64, 67]]];
const LEAD = [76, 0, 0, 79, 0, 76, 0, 74, 0, 0, 72, 0, 74, 0, 76, 0, 79, 0, 0, 81, 0, 79, 0, 76, 0, 0, 74, 0, 71, 0, 74, 0,
  76, 0, 0, 79, 0, 83, 0, 81, 0, 0, 79, 0, 76, 0, 74, 0, 72, 0, 0, 74, 0, 76, 0, 72, 0, 69, 0, 72, 74, 0, 76, 79];
function band(k, step, t, mode) {
  if (mode === 'off') return;
  const s = step % 16, bar = Math.floor(step / 16) % 4, up = mode === 'avalanche' ? 2 : 0;
  const [root, chord] = CH[bar], full = mode === 'fever' || mode === 'avalanche';
  const D = { out: k.drums }, M = { out: k.duck };
  if (s % 4 === 0) {
    k.tone(t, 150, { ...D, dur: 0.2, vol: mode === 'charge' ? 0.24 : 0.42, slide: 0.32 }); if (full) k.noise(t, 0.012, { ...D, f: 3200, q: 0.6, vol: 0.12 });
    if (full) { k.duck.gain.setValueAtTime(0.35, t); k.duck.gain.linearRampToValueAtTime(1, t + STEP * 3); }
  }
  if (mode === 'charge') {                              // heard through the wall
    if (s % 4 === 2) k.tone(t, hz(root - 12), { ...M, type: 'sawtooth', dur: 0.16, vol: 0.28, lp: 700 });
    return;
  }
  if (s % 8 === 4) { k.noise(t, 0.14, { ...D, f: 1700, q: 0.7, vol: 0.24, wet: 0.25 }); k.noise(t + 0.012, 0.1, { ...D, f: 2600, q: 0.8, vol: 0.16 }); }
  if (s % 4 === 2) k.noise(t, full ? 0.11 : 0.05, { ...D, f: 9000, type: 'highpass', vol: 0.1 });
  else if (full) k.noise(t, 0.025, { ...D, f: 10500, type: 'highpass', vol: 0.045 });
  // the bass jumps octaves
  if ([0, 2, 3, 6, 8, 10, 11, 14].includes(s)) k.tone(t, hz(root + up - (s % 4 === 2 ? 12 : 24)), { ...M, type: 'sawtooth', dur: 0.13, vol: 0.2, lp: full ? 2200 : 900 });
  if ((full ? [0, 3, 6, 11, 14] : [0, 6]).includes(s)) for (const m of chord) { k.tone(t, hz(m + up), { ...M, type: 'sawtooth', dur: 0.16, vol: 0.085, lp: 4600, wet: 0.35, det: -7 }); k.tone(t, hz(m + up), { ...M, type: 'sawtooth', dur: 0.16, vol: 0.085, lp: 4600, det: 7 }); }
  if (full) { const n = LEAD[step % 64]; if (n) k.tone(t, hz(n + up), { ...M, type: 'square', dur: 0.22, vol: 0.12, lp: 6500, wet: 0.6 }); }
  if (mode === 'avalanche') k.tone(t, hz(chord[s % 4] + 12 + up + (s % 8 >= 4 ? 12 : 0)), { ...M, type: 'triangle', dur: 0.09, vol: 0.13, wet: 0.5, pan: s % 2 ? 0.5 : -0.5 });
  if (mode === 'pour' && s % 2 === 0) k.tone(t, hz(chord[(s / 2) % 4] + 12), { ...M, type: 'triangle', dur: 0.14, vol: 0.15, wet: 0.6 });
}

// The band follows the game: quiet behind the wall in the shop, the whole kit
// once MULT climbs, two tones up in a jackpot, and dead silent on a near match.
export class Conductor {
  constructor(kit) { this.k = kit; this.step = 0; this.next = 0; this.mode = ''; }
  tick(now, want, ahead = 0.14) {
    const k = this.k;
    if (want !== this.mode) {
      const was = this.mode; this.mode = want; k.open(now, { charge: 420, pour: 5200, off: 200 }[want] ?? 15000, 0.12);
      k.bandGain.gain.setTargetAtTime(want === 'off' ? 0.0001 : want === 'charge' ? 0.55 : 0.8, now, want === 'off' ? 0.05 : 0.02); if (was === 'off' || want === 'avalanche') { this.step = 0; this.next = now + 0.02; }
    }
    if (this.next < now - 0.25) this.next = now + 0.02;
    while (this.next < now + ahead) { band(k, this.step++, this.next, this.mode); this.next += STEP; }
  }
}
