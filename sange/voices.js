// What the wood sounds like when nobody is hitting anybody. No samples: evening cicadas,
// bell crickets, an owl, a bush warbler, rain, all made here from a few oscillators and noise.
// It is loud between fights and steps back when the drums come in.
const rand = (a, b) => a + Math.random() * (b - a);
export class Voices {
  constructor(AC, out, noise) {
    this.AC = AC; this.t = 0; this.next = 2; this.next2 = 5; this.out = AC.createGain(); this.out.gain.value = 0; this.out.connect(out);
    const loop = (rate, ...fs) => { const s = AC.createBufferSource(); s.buffer = noise; s.loop = true; s.playbackRate.value = rate; let n = s; for (const [type, f, q] of fs) { const b = AC.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q || .7; n.connect(b); n = b; } const g = AC.createGain(); g.gain.value = 0; n.connect(g).connect(out); s.start(0, Math.random()); return g; };
    this.hiss = loop(1, ['highpass', 1400], ['lowpass', 7200]); this.drum = loop(.6, ['lowpass', 460]); this.leaf = loop(.9, ['bandpass', 3100, .5]);
    const l = AC.createOscillator(), lg = AC.createGain(); l.frequency.value = .11; lg.gain.value = .006; l.connect(lg).connect(this.leaf.gain); l.start(); this.leaf.gain.value = .009;
  }
  // one voice: `pts` are [when, pitch, how loud], joined up smoothly
  sing(type, pts, vol, pan = rand(-.8, .8), wob = 0) {
    const { AC } = this, t0 = AC.currentTime + .05, o = AC.createOscillator(), g = AC.createGain(), p = AC.createStereoPanner ? AC.createStereoPanner() : AC.createGain(); o.type = type; if (p.pan) p.pan.value = pan; g.gain.setValueAtTime(0, t0);
    for (const [t, f, v] of pts) { if (t === pts[0][0]) o.frequency.setValueAtTime(f, t0 + t); else o.frequency.linearRampToValueAtTime(f, t0 + t); g.gain.linearRampToValueAtTime(v * vol, t0 + t); }
    if (wob) { const m = AC.createOscillator(), mg = AC.createGain(); m.frequency.value = wob; mg.gain.value = .5; const am = AC.createGain(); am.gain.value = .5; m.connect(mg).connect(am.gain); o.connect(am).connect(g); m.start(t0); m.stop(t0 + pts[pts.length - 1][0] + .1); } else o.connect(g);
    g.connect(p).connect(this.out); o.start(t0); o.stop(t0 + pts[pts.length - 1][0] + .1);
  }
  // kana-kana-kana: quick and high, then slower and lower, and gone
  cicada(v) { const pts = [], n = 16 + (Math.random() * 9 | 0), f = rand(4000, 4500); let t = 0; for (let i = 0; i < n; i++) { const u = i / n, d = .085 + .075 * u, a = Math.sin(Math.PI * Math.min(1, u * 1.15 + .06)) * (1 - u * .3); pts.push([t, f * (1 - .10 * u), 0], [t + d * .3, f * (1.02 - .10 * u), a], [t + d * .85, f * (.98 - .10 * u), .02]); t += d; } pts.push([t + .1, f * .9, 0]); this.sing('triangle', pts, v); }
  // riiin, riiin: two bells no bigger than a grain of rice
  cricket(v) { const f = rand(3900, 4300), n = 3 + (Math.random() * 3 | 0), pan = rand(-.9, .9), pts = []; for (let i = 0; i < n; i++) pts.push([i * .86, f, 0], [i * .86 + .16, f, .8], [i * .86 + .52, f * 1.004, 1], [i * .86 + .78, f, 0]); this.sing('sine', pts, v, pan, rand(24, 29)); }
  owl(v) { const f = rand(330, 370), pan = rand(-1, 1), p = []; for (const [t, d] of [[0, .32], [.62, .16], [.84, .55]]) p.push([t, f * .96, 0], [t + d * .3, f, 1], [t + d, f * .93, 0]); this.sing('sine', p, v, pan); }
  // hoo… hokekyo
  warbler(v) { const f = rand(1050, 1180), pan = rand(-.9, .9); this.sing('sine', [[0, f, 0], [.35, f, .35], [.85, f * 1.01, 1], [.98, f, 0], [1.02, f * 1.6, .2], [1.10, f * 2.35, 1], [1.17, f * 1.5, .3], [1.25, f * 2.75, 1], [1.36, f * 2.0, .8], [1.52, f * 1.35, 0]], v, pan); }
  chirp(v) { const pan = rand(-1, 1), f = rand(2700, 3900), p = []; for (let i = 0, t = 0; i < 2 + Math.random() * 4; i++, t += rand(.12, .22)) p.push([t, f, 0], [t + .02, f * 1.25, 1], [t + .08, f * .85, 0]); this.sing('sine', p, v, pan); }
  // bamboo, filling with water somewhere by the pond, tipping, and striking its stone
  knock(v) { this.sing('triangle', [[0, 620, 0], [.004, 560, 1], [.05, 430, .35], [.22, 400, 0]], v, -.6); }
  update(dt, { act, calm, rain, on }) {
    const now = this.AC.currentTime, to = (p, v, k) => p.setTargetAtTime(v, now, k); this.t += dt; if (this.t < .2) return; const d = this.t; this.t = 0;
    to(this.out.gain, on ? calm ? 1.7 : .55 : .2, 1.2); to(this.hiss.gain, on ? .055 * rain : 0, .8); to(this.drum.gain, on ? .16 * rain : 0, .8); if (!on) return;
    const quiet = 1 - rain * .8; if ((this.next -= d) <= 0) { if (act === 1) { this.cicada(.045 * quiet * rand(.4, 1)); this.next = rand(1.2, 5); } else if (act === 2) { this.cricket(.030 * quiet * rand(.4, 1)); this.next = rand(1.4, 4.2); } else { Math.random() < .42 ? this.warbler(.055 * rand(.4, 1)) : this.chirp(.028 * rand(.4, 1)); this.next = rand(1.6, 5); } }
    if ((this.next2 -= d) <= 0) { this.next2 = rand(11, 22); if (act === 2 && Math.random() < .6) this.owl(.10 * quiet); else if (calm) this.knock(.12); }
  }
}
