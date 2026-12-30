// Sound: the officer's recorded lines, and everything else synthesised through lib/audio.js.
// The lines were spoken by a Russian voice (RHVoice, "Aleksandr") reading English, then
// put through a field radio. CUES is when each piece of a sentence is said, so the words
// on the card keep up with him even with the sound off.
import { createAudio } from '../../lib/audio.js';

export const CUES = {
  line: { t: 9.89, cues: [[0.28, "Oh darn."], [1.97, "It's not responding."], [4.42, "Oh well."], [5.63, "Inform Finland..."], [6.97, "...that there's another missile coming."]] },
  also: { t: 7.05, cues: [[0.28, "Oh darn."], [1.81, "This one also is not responding."], [5.49, "Inform Finland."]] },
  offon: { t: 7.0, cues: [[0.28, "Did you try turning it off and on?"], [4.33, "Oh well."], [5.44, "Inform Finland."]] },
  short: { t: 3.69, cues: [[0.28, "Not responding."], [2.13, "Inform Finland."]] },
  again: { t: 3.02, cues: [[0.28, "Finland."], [1.91, "Again."]] },
  cansee: { t: 5.1, cues: [[0.28, "Do not inform Finland."], [2.89, "Finland can see it."]] },
  back: { t: 2.91, cues: [[0.28, "Oh."], [1.07, "It is coming back."]] },
  launch: { t: 2.74, cues: [[0.28, "Everything is under control."]] },
  sweden: { t: 6.42, cues: [[0.28, "Finland is not responding."], [3.16, "Oh well."], [4.36, "Inform Sweden."]] },
};

export function createSound({ cues = CUES, dir = '../audio/' } = {}) {
  const sfx = createAudio({ volume: 0.6 }), { ctx, master } = sfx, bufs = {};
  let out = null, ear = null, data = null, now = null, bed = null, air = null, hum = null;
  if (ctx) {
    out = ctx.createGain(); out.gain.value = 1.15; ear = ctx.createAnalyser(); ear.fftSize = 256; data = new Uint8Array(128); out.connect(ear).connect(master);
    bed = ctx.createGain(); bed.gain.value = 0; bed.connect(master);
    for (const k of Object.keys(cues)) fetch(new URL(`${dir}${k}.mp3`, import.meta.url)).then((r) => r.arrayBuffer()).then((b) => ctx.decodeAudioData(b)).then((b) => { bufs[k] = b; }).catch(() => {});
  }
  const hush = () => { if (now) try { now.stop(); } catch { /* it had finished */ } now = null; };
  // ── the tune: a small tired march of our own, bass and chord, with a trembling string on top ──
  const N = (n) => 146.83 * 2 ** (n / 12), BEAT = 60 / 104;
  const bass = [0, -5, 0, -5, 5, 0, 5, 0, -5, 2, -5, 2, 0, -5, 0, 0], third = [3, 3, 3, 3, 8, 8, 8, 8, 6, 6, 6, 6, 3, 3, 3, 3];
  const tune = [12, 0, 15, 14, 12, 0, 7, 0, 17, 0, 15, 14, 12, 0, 8, 0, 14, 0, 11, 7, 14, 17, 14, 11, 12, 0, 7, 3, 0, 0, 0, 0];
  let on = false, at = 0, n = 0, busy = 0;
  function pluck(f, t, d, v, type = 'triangle') { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0008, t + d); o.connect(g).connect(bed); o.start(t); o.stop(t + d + 0.02); }
  function tick(threat) {
    if (!ctx || !on || ctx.state !== 'running') return;
    busy += (Math.min(1, threat / 6) - busy) * 0.02;
    bed.gain.setTargetAtTime(now ? 0.1 : 0.34, ctx.currentTime, 0.12);
    if (at < ctx.currentTime - 0.2) at = ctx.currentTime + 0.05;
    while (at < ctx.currentTime + 0.18) {
      const i = n % 32, b = i >> 1, turn = (n >> 5) % 4;
      if (i % 2 === 0) pluck(N(bass[b] - 12), at, 0.42, 0.5); else { pluck(N(third[b] + 12), at, 0.13, 0.16); pluck(N([7, 7, 7, 7, 12, 12, 12, 12, 11, 11, 11, 11, 7, 7, 7, 7][b] + 12), at, 0.13, 0.14); }
      const m = tune[i]; if (m && turn !== 3) for (let k = 0; k < 4; k++) pluck(N(m + 12), at + k * BEAT / 8, 0.1, (0.13 + busy * 0.07) * (k ? 0.7 : 1), 'sawtooth');
      at += BEAT / 2; n++;
    }
  }
  const b = sfx.beep, z = sfx.noise;
  return {
    sfx, tick,
    music(v) { on = v; if (v) { at = 0; n = 0; } if (!v && bed) bed.gain.setTargetAtTime(0, ctx.currentTime, 0.1); },
    say(k, from = 0) { hush(); if (!ctx || !bufs[k] || from >= bufs[k].duration) return; const s = ctx.createBufferSource(); s.buffer = bufs[k]; s.connect(out); s.start(0, from); s.onended = () => { if (now === s) now = null; }; now = s; },
    hush,
    /** the air going past, and the weather: rain drums, snow is only wind */
    air(speed, fall = null) {
      if (!ctx || ctx.state !== 'running') return;
      if (!air) { const n = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const lane = (type, f) => { const src = ctx.createBufferSource(), flt = ctx.createBiquadFilter(), g = ctx.createGain(); src.buffer = n; src.loop = true; flt.type = type; flt.frequency.value = f; g.gain.value = 0; src.connect(flt).connect(g).connect(master); src.start(); return { flt, g }; }; air = { wind: lane('bandpass', 400), rain: lane('highpass', 2600) }; }
      const t = ctx.currentTime; air.wind.g.gain.setTargetAtTime(speed * (fall === 'snow' ? 0.13 : 0.09), t, 0.15); air.wind.flt.frequency.setTargetAtTime(240 + speed * 420, t, 0.2); air.rain.g.gain.setTargetAtTime(fall === 'rain' && speed ? 0.045 : 0, t, 0.3);
    },
    /** the control room, before you leave it: a hum, a clock and a radar going round */
    room(on) { if (!ctx) return; if (!hum) { hum = ctx.createGain(); hum.gain.value = 0; hum.connect(master); for (const [f, v] of [[50, 0.5], [100, 0.28], [151, 0.1]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f; g.gain.value = v; o.connect(g).connect(hum); o.start(); } } hum.gain.setTargetAtTime(on ? 0.075 : 0, ctx.currentTime, 0.25); },
    ping(v = 1) { b({ freq: 1320, dur: 0.5, type: 'sine', vol: 0.09 * v }); b({ freq: 1320, dur: 0.34, type: 'sine', vol: 0.03 * v, when: 0.26 }); },
    tock() { b({ freq: 2100, dur: 0.018, type: 'square', vol: 0.025 }); },
    /** falling into the map */
    dive() { if (!ctx) return; const t = ctx.currentTime, n = ctx.createBuffer(1, ctx.sampleRate * 2.4, ctx.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = n; f.type = 'bandpass'; f.Q.value = 1.4; f.frequency.setValueAtTime(180, t); f.frequency.exponentialRampToValueAtTime(3200, t + 1.9); f.frequency.exponentialRampToValueAtTime(500, t + 2.35); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.55, t + 1.85); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.35); s.connect(f).connect(g).connect(master); s.start(t); b({ freq: 45, to: 170, dur: 1.9, type: 'sawtooth', vol: 0.1 }); b({ freq: 98, to: 40, dur: 0.7, type: 'sine', vol: 0.6, when: 1.9 }); },
    /** something going past an ear: a treetop, a roof */
    pass(v = 1) { z({ dur: 0.2, vol: 0.13 * v, cutoff: 1500 }); },
    /** water on the stones */
    steam() { for (let i = 0; i < 3; i++) z({ dur: 0.7 - i * 0.12, vol: 0.12, cutoff: 9000, when: i * 0.09 }); },
    splash() { z({ dur: 0.35, vol: 0.2, cutoff: 3000 }); b({ freq: 420, to: 900, dur: 0.09, type: 'sine', vol: 0.16, when: 0.08 }); },
    horn() { for (const f of [349, 440]) b({ freq: f, dur: 0.24, type: 'sawtooth', vol: 0.035 }); },
    /** the tune running down */
    unwind() { for (const f of [294, 220, 147]) b({ freq: f, to: f / 5, dur: 0.9, type: 'triangle', vol: 0.16 }); },
    /** touching the ground, and what you can hear once it is quiet */
    settle() { b({ freq: 120, to: 48, dur: 0.2, type: 'sine', vol: 0.5 }); z({ dur: 0.3, vol: 0.14, cutoff: 1200 }); },
    quiet(layer) { if (layer === 'summer') for (let i = 0; i < 3; i++) { b({ freq: 659, dur: 0.17, type: 'sine', vol: 0.13, when: i * 1.15 }); b({ freq: 523, dur: 0.3, type: 'sine', vol: 0.13, when: i * 1.15 + 0.3 }); } else if (layer === 'rain') for (let i = 0; i < 16; i++) b({ freq: 1500 + Math.random() * 1400, to: 900, dur: 0.05, type: 'sine', vol: 0.05, when: Math.random() * 3.6 }); else for (const [w, f] of [[0.4, 392], [1.7, 440]]) b({ freq: f, to: f * 1.25, dur: 1.1, type: 'sine', vol: 0.035, when: w }); },
    thunder(far = 0.5) { z({ dur: 1.9, vol: 0.4 - far * 0.2, cutoff: 260, when: far * 1.5 }); b({ freq: 60, to: 30, dur: 1.3, type: 'sine', vol: 0.4, when: far * 1.5 }); },
    thunk() { z({ dur: 0.18, vol: 0.4, cutoff: 900 }); b({ freq: 190, to: 70, dur: 0.16, type: 'triangle', vol: 0.4 }); },
    pick() { b({ freq: 880, to: 1175, dur: 0.09, type: 'triangle', vol: 0.18 }); },
    alarm() { for (let i = 0; i < 4; i++) b({ freq: i % 2 ? 620 : 830, dur: 0.13, type: 'square', vol: 0.07, when: i * 0.15 }); },
    works() { for (let i = 0; i < 9; i++) { z({ dur: 0.12, vol: 0.28, cutoff: 1800 + i * 500, when: i * 0.11 }); b({ freq: 392 * 2 ** ([0, 4, 7, 12, 7, 12, 16, 19, 24][i] / 12), dur: 0.22, type: 'triangle', vol: 0.24, when: i * 0.11 }); } },
    /** 0..1: how open his mouth is */
    mouth() { if (!now || !ear || ctx.state !== 'running') return -1; ear.getByteTimeDomainData(data); let p = 0; for (const v of data) p = Math.max(p, Math.abs(v - 128)); return Math.min(1, p / 70); },
    launch() { z({ dur: 0.9, vol: 0.32, cutoff: 2600 }); b({ freq: 70, to: 190, dur: 0.8, type: 'sawtooth', vol: 0.12 }); },
    lost() { b({ freq: 1250, to: 130, dur: 0.42, type: 'square', vol: 0.09 }); b({ freq: 90, dur: 0.18, type: 'square', vol: 0.12, when: 0.36 }); },
    ring() { for (const w of [0, 0.42]) for (let i = 0; i < 7; i++) b({ freq: i % 2 ? 1180 : 940, dur: 0.05, type: 'triangle', vol: 0.2, when: w + i * 0.04 }); },
    sip() { z({ dur: 0.22, vol: 0.08, cutoff: 5200 }); b({ freq: 300, to: 180, dur: 0.12, type: 'sine', vol: 0.2, when: 0.26 }); },
    send() { b({ freq: 330, to: 880, dur: 0.14, type: 'triangle', vol: 0.28 }); },
    bloom() { b({ freq: 523, dur: 0.16, type: 'sine', vol: 0.22 }); b({ freq: 784, dur: 0.22, type: 'sine', vol: 0.16, when: 0.04 }); },
    loved(c) { const s = [0, 4, 7, 12, 16, 19, 24, 28]; const f = 392 * 2 ** (s[Math.min(7, c - 1)] / 12); z({ dur: 0.06, vol: 0.2, cutoff: 7000 }); b({ freq: f, dur: 0.2, type: 'triangle', vol: 0.4 }); b({ freq: f * 1.5, dur: 0.3, type: 'sine', vol: 0.22, when: 0.06 }); },
    half() { b({ freq: 220, to: 330, dur: 0.16, type: 'square', vol: 0.12 }); },
    hit() { z({ dur: 0.75, vol: 0.75, cutoff: 1500 }); b({ freq: 130, to: 32, dur: 0.55, type: 'sine', vol: 0.8 }); b({ freq: 640, to: 210, dur: 0.3, type: 'triangle', vol: 0.12, when: 0.1 }); },
    built() { [0, 4, 7, 12].forEach((s, i) => b({ freq: 523 * 2 ** (s / 12), dur: 0.2, type: 'triangle', vol: 0.3, when: i * 0.08 })); },
    no() { b({ freq: 170, dur: 0.08, type: 'square', vol: 0.09 }); },
    day() { b({ freq: 294, dur: 0.12, type: 'triangle', vol: 0.3 }); b({ freq: 440, dur: 0.24, type: 'triangle', vol: 0.3, when: 0.13 }); },
  };
}
