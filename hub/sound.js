// The launcher's noises: a channel change, a key, a run. Synthesised, quiet,
// and off until somebody turns them on (F4); the choice is remembered.

let ctx = null, on = false;
const wake = () => { if (!on) return null; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; ctx ||= new AC(); if (ctx.state === 'suspended') ctx.resume(); return ctx; };
function hiss(freq, dur, vol) {
  const c = wake(); if (!c) return;
  const n = Math.ceil(c.sampleRate * dur), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = .6; g.gain.value = vol;
  s.connect(f).connect(g).connect(c.destination); s.start();
}
function beep(f0, f1, dur, vol, at = 0) {
  const c = wake(); if (!c) return;
  const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
  o.type = 'square'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + .02);
}
export const sound = {
  set(v) { on = v; if (!v && ctx) ctx.suspend(); },
  get on() { return on; },
  flip() { hiss(2600, .16, .06); beep(90, 50, .06, .035); },
  key() { beep(660, 620, .03, .018); },
  // Toko's game: a run of bites climbs a scale
  bite(n) { const f = 262 * 2 ** ([0, 2, 4, 7, 9][(n - 1) % 5] / 12 + Math.min(2, Math.floor((n - 1) / 5))); beep(f, f * 1.02, .09, .035); hiss(1400 + n * 120, .06, .05); },
  crash() { hiss(500, .3, .09); beep(180, 45, .28, .05); },
  paddle() { beep(150, 95, .07, .05); },
  wall() { beep(420, 380, .025, .012); },
  lost() { beep(300, 60, .5, .05); },
  clear() { [262, 330, 392, 523, 659].forEach((f, i) => beep(f, f, .11, .035, i * .07)); hiss(2600, .5, .06); },
  run() { beep(220, 220, .07, .03); beep(330, 330, .07, .03, .08); beep(440, 880, .16, .03, .16); },
};
