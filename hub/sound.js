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
  run() { beep(220, 220, .07, .03); beep(330, 330, .07, .03, .08); beep(440, 880, .16, .03, .16); },
};
