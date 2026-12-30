// THE BIG ONE (v42): on a World Tour river a wave as wide as the river comes down it from behind, two or three times
// a race. It picks up whoever is last first, throws everybody it goes under, and is gone a little way in front of the
// first of you. Keep paddling as it lifts you and it takes you along: that is surfing. Hop off the top and it is a trick.
// Rules only. water.js adds its height and its push to the river's own; the pictures come of the water being there.
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, smooth = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
export const BORE = {
  at: [.16, .46, .74],       // how far down the river the last of you is when one sets off
  lazy: [.3, .68],           // fewer on Lazy River
  sprint: [.42],             // one in a Float Night sprint, or one after another when that is the twist
  back: 26, past: 16,        // m behind the last of you it stands up, and in front of the first it lies down again
  high: { lazy: .8, white: 1.25, flood: 1.45 },
  wide: 3,                 // m from the top of it to the bottom
  fast: 2.7,                 // m/s it goes faster than the river under it
  carry: 3.6,                // m/s of push down the face of it
  soon: 7,                   // m behind you at which it is said
};
export class Bore {
  constructor(sim) { this.sim = sim; this.R = sim.river; this.n = 0; this.on = false; this.s = 0; this.h = 0; this.c = 0; this.told = new Set(); this.often = false; this.plan = this.R.sprint ? BORE.sprint : this.R.pace === 'lazy' ? BORE.lazy : BORE.at; this.high = BORE.high[this.R.pace] || BORE.high.white; }
  step(dt) {
    const { sim, R } = this; if (sim.phase !== 'run') return;
    let first = -1e9, last = 1e9; for (const t of sim.tubers) if (!t.finished && !t.out) { first = Math.max(first, t.s); last = Math.min(last, t.s); }
    if (first < -1e8) { this.on = false; this.h = 0; return; }
    if (!this.on) {
      if (this.often ? sim.time > 2 : this.n < this.plan.length && last > R.START_S + (R.LENGTH - R.START_S) * this.plan[this.n]) { this.n++; if (first < R.LENGTH - 45) { this.on = true; this.s = last - (this.often ? BORE.back * .55 : BORE.back); this.from = this.s; this.gone = 0; this.told.clear(); sim.events.push({ t: 'bore', what: 'up', x: R.cx(this.s), y: R.surfY(this.s), z: -this.s }); } }
      return;
    }
    this.c = R.speed(this.s) + BORE.fast; this.s += this.c * dt;
    if (this.s > first + BORE.past || this.s > R.LENGTH - 20) this.gone += dt / 1.2;                // it lies down again, it does not stop
    // flat where the river falls over an edge: there is enough going on there
    let k = smooth(0, 9, this.s - this.from) * (1 - smooth(0, 1, this.gone)); for (const [d] of R.DROPS) k *= 1 - .75 * Math.exp(-(((this.s - d) / 7) ** 2));
    this.h = this.high * k; if (this.gone >= 1) { this.on = false; this.h = 0; return; }
    for (const t of sim.tubers) if (!t.bot && !this.told.has(t.id) && !t.finished && !t.out && t.s - this.s < BORE.soon && t.s > this.s) { this.told.add(t.id); const p = t.rider.translation(); sim.events.push({ t: 'bore', what: 'near', id: t.id, x: p.x, y: p.y, z: p.z }); }
  }
  /** how much higher the water is at (u across, s along) */
  height(u, s) { if (!this.on) return 0; const q = (s - this.s - .35 * Math.cos(u * .45 + this.from)) / BORE.wide; return q > 3 || q < -3 ? 0 : this.h * Math.exp(-q * q) * (1 - .22 * Math.cos(u * .8 + this.from * 3)); }
  /** and how fast it is on its way up */
  climb(u, s) { if (!this.on) return 0; const h = this.height(u, s); return h ? 2 * (s - this.s) / (BORE.wide * BORE.wide) * h * this.c : 0; }
  /** down the front of it the water goes with it, and only there */
  push(s) { const q = (s - this.s) / BORE.wide; return !this.on || q < -.6 || q > 2.4 ? 0 : BORE.carry * this.h * Math.exp(-((q - .55) ** 2) * 1.6); }
}
