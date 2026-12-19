// sfx.js — every sound is synthesised: the disk's lib/audio.js for blips and
// bursts, plus two loops built here on its context (wind, and the rumble of a
// dredger under the sand) so they can swell and fade.

import { createAudio } from '../../lib/audio.js';

export function createSfx() {
  const a = createAudio({ volume: 0.6 });
  const ctx = a.ctx;
  const near = (d, k = 20) => 1 / (1 + (d / k) * (d / k));
  let wind = null, rumble = null;

  function loop(cutoff, q) {
    const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }   // brown noise
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = buf; src.loop = true; f.type = 'bandpass'; f.frequency.value = cutoff; f.Q.value = q; g.gain.value = 0;
    src.connect(f).connect(g).connect(a.master); src.start();
    return { f, g };
  }
  function ensureLoops() {
    if (!ctx || wind || ctx.state !== 'running') return;
    wind = loop(520, 0.6); rumble = loop(70, 1.2);
  }

  return {
    audio: a,
    get muted() { return a.muted; },
    mute(on) { a.mute(on); },
    /** call every frame: gust 0..1, rumble 0..1 */
    ambience(gust, rum) {
      ensureLoops();
      if (!wind) return;
      const t = ctx.currentTime;
      wind.g.gain.setTargetAtTime(0.05 + 0.12 * gust, t, 0.4); wind.f.frequency.setTargetAtTime(380 + 500 * gust, t, 0.6);
      rumble.g.gain.setTargetAtTime(Math.min(0.9, rum * 0.9), t, 0.12); rumble.f.frequency.setTargetAtTime(55 + 60 * rum, t, 0.2);
    },
    step(rock, vol = 1) { a.noise({ dur: rock ? 0.05 : 0.09, vol: 0.09 * vol, cutoff: rock ? 3200 : 1100 }); },
    thump(d) { const v = near(d, 30); a.beep({ freq: 74, to: 38, dur: 0.22, type: 'sine', vol: 0.5 * v }); a.noise({ dur: 0.12, vol: 0.18 * v, cutoff: 700 }); },
    boom(d, gain = 1) {
      const v = near(d, 45) * gain;
      a.noise({ dur: 1.1, vol: 0.85 * v, cutoff: 2600 }); a.beep({ freq: 110, to: 26, dur: 0.7, type: 'sine', vol: 0.9 * v });
      a.noise({ dur: 2.2, vol: 0.25 * v, cutoff: 500, when: 0.15 });
    },
    breach(d) { const v = near(d, 40); a.noise({ dur: 1.3, vol: 0.6 * v, cutoff: 1500 }); a.beep({ freq: 58, to: 120, dur: 0.5, type: 'sawtooth', vol: 0.3 * v }); a.beep({ freq: 120, to: 40, dur: 0.9, type: 'sawtooth', vol: 0.25 * v, when: 0.45 }); },
    rumbleUp(d) { const v = near(d, 30); a.beep({ freq: 34, to: 78, dur: 0.85, type: 'sawtooth', vol: 0.35 * v }); a.noise({ dur: 0.85, vol: 0.2 * v, cutoff: 400 }); },
    shriek(d) { const v = near(d, 60); a.beep({ freq: 380, to: 90, dur: 0.9, type: 'sawtooth', vol: 0.35 * v }); a.beep({ freq: 610, to: 140, dur: 0.7, type: 'square', vol: 0.12 * v }); },
    gulp() { a.beep({ freq: 180, to: 40, dur: 0.6, type: 'sine', vol: 0.5 }); a.noise({ dur: 0.5, vol: 0.2, cutoff: 500 }); },
    fuse() { a.noise({ dur: 0.07, vol: 0.05, cutoff: 6000 }); },
    toss() { a.noise({ dur: 0.14, vol: 0.12, cutoff: 1800 }); },
    thud(d) { a.noise({ dur: 0.08, vol: 0.2 * near(d), cutoff: 600 }); },
    pick() { a.beep({ freq: 660, dur: 0.06, vol: 0.2 }); a.beep({ freq: 990, dur: 0.09, vol: 0.2, when: 0.07 }); },
    click() { a.beep({ freq: 220, dur: 0.05, vol: 0.2 }); },
    sting() { a.beep({ freq: 196, dur: 0.25, type: 'sawtooth', vol: 0.18 }); a.beep({ freq: 185, dur: 0.4, type: 'sawtooth', vol: 0.18, when: 0.18 }); },
    die() { a.beep({ freq: 220, to: 55, dur: 0.9, type: 'sawtooth', vol: 0.3 }); },
    radio() { [0, 0.12, 0.24, 0.5, 0.74, 0.86].forEach((t, i) => a.beep({ freq: 880, dur: i === 3 ? 0.2 : 0.07, type: 'sine', vol: 0.25, when: t })); a.noise({ dur: 1.4, vol: 0.06, cutoff: 5000 }); },
  };
}
