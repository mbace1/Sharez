// The hold music: a small polite waltz of our own, on a music box that needs winding, down
// a telephone line. `close(1)` is out in the air with it; close(0) is a receiver on a table.
export function createTune(sfx) {
  const { ctx, master } = sfx; if (!ctx) return { on() {}, close() {}, tick() {}, get playing() { return false; } };
  const bus = ctx.createGain(), hp = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter(), dry = ctx.createGain(); bus.gain.value = 0; hp.type = 'highpass'; lp.type = 'lowpass'; hp.frequency.value = 420; lp.frequency.value = 2600; bus.connect(hp).connect(lp).connect(dry).connect(master); dry.gain.value = 1;
  const C5 = 523.25, BEAT = 60 / 150, hz = (n) => C5 * 2 ** (n / 12);
  const T = [[4, 7, 12], [11, null, 7], [9, null, 5], [7, null, null], [4, 7, 12], [14, null, 11], [12, null, 9], [7, null, null], [9, 12, 17], [16, null, 12], [14, null, 11], [12, null, 7], [5, 9, 14], [12, null, 4], [2, null, 7], [0, null, null]];
  const B = [[-24, 0, 4], [-20, -1, 4], [-19, 0, 5], [-24, 0, 4], [-24, 0, 4], [-17, -1, 5], [-19, 0, 5], [-24, 0, 4], [-19, 0, 5], [-24, 0, 4], [-17, -1, 5], [-24, 0, 4], [-22, -3, 5], [-24, -5, 4], [-17, -1, 5], [-24, 0, 4]];
  let on = false, at = 0, n = 0, near = 0.6;
  const wow = (t) => 1 + Math.sin(t * 3.9) * 0.0045 + Math.sin(t * 0.83) * 0.007;
  function pin(f, t, v, d, oct = 1) { for (const [k, a, l] of [[1, 1, d], [3.01, 0.24, d * 0.35], [5.4, 0.09, d * 0.14]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f * k * oct * wow(t), t); o.frequency.linearRampToValueAtTime(f * k * oct * wow(t + l), t + l); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * a, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0006, t + l); o.connect(g).connect(bus); o.start(t); o.stop(t + l + 0.02); } }
  return {
    get playing() { return on; },
    on(v) { on = v; const t = ctx.currentTime; bus.gain.cancelScheduledValues(t); if (v) { at = 0; n = 0; bus.gain.setTargetAtTime(near, t, 0.02); } else bus.gain.setTargetAtTime(0, t, 0.012); },
    close(v, duck = 0) { near = (0.16 + v * 0.5) * (1 - duck * 0.5); if (on) bus.gain.setTargetAtTime(near, ctx.currentTime, 0.12); lp.frequency.setTargetAtTime(1500 + v * 5200, ctx.currentTime, 0.15); hp.frequency.setTargetAtTime(640 - v * 500, ctx.currentTime, 0.15); },
    tick() {
      if (!on || ctx.state !== 'running') return; if (at < ctx.currentTime - 0.3) at = ctx.currentTime + 0.04;
      while (at < ctx.currentTime + 0.22) { const bar = Math.floor(n / 3) % 16, k = n % 3, turn = Math.floor(n / 48), m = T[bar][k], late = (turn % 2 && bar === 6 ? 0.09 : 0) + Math.sin(n * 7.1) * 0.006, miss = n === 41 || n === 88; if (m !== null && !miss) { pin(hz(m), at + late + 0.008, 0.3, 1.15, 2); if (turn % 2) pin(hz(m - 12), at + late + 0.008, 0.13, 0.9, 2); } const b = B[bar][k]; pin(hz(b), at + 0.008, k ? 0.09 : 0.34, k ? 0.4 : 0.9, k ? 1 : 1); if (k) pin(hz(B[bar][k] + 3), at + 0.008, 0.05, 0.4); at += BEAT * (turn > 1 ? 1.05 : 1); n++; }
    },
  };
}
