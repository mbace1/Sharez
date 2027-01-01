// THE LEAP (v46): the last of the Big Falls is not a slide. The river runs out over an edge and everybody goes with it:
// up a little, then two or three seconds of falling slowly enough to steer. Come down flat and you shoot off for the
// finish; come down flat in one of the rings and you really do. A level has one if it says `leap: { s, to, rings }`.
// Rules only, and only for whoever is in a tube: a swimmer goes down the way the water does.
const DT = 1 / 60, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const LEAP = {
  up: 5.2, out: 14.5,          // m/s off the edge: up, and at least this along
  fall: 11, along: [12, 17],   // m/s down at the most, and along
  steer: 26, side: 9,          // m/s2 across for a hand hard over, and m/s of it at the most
  level: 5,                    // how firmly the tube is kept level, per s
  flat: .74, air: .6,          // how level is flat, and s in the air before a landing is one
  kick: 2, glide: 1.5,         // m/s and s of riding fast for a flat one
  bull: 3.6, long: 3,          // and in a ring
};
export class Leap {
  constructor(sim, at) { this.sim = sim; this.at = at; this.was = sim.tubers.map(t => t.s); }
  _say(what, t) { const p = t.rider.translation(); this.sim.events.push({ t: 'leap', what, id: t.id, x: p.x, y: p.y, z: p.z }); }
  step() {
    const { sim, at } = this, R = sim.river;
    for (const t of sim.tubers) {
      const was = this.was[t.id]; this.was[t.id] = t.s;
      if (!t.leap && was < at.s && t.s >= at.s && t.s < at.s + 4 && t.seated && !t.finished && !t.out) {
        const v = t.tube.body.linvel(), w = { x: clamp(v.x, -5, 5), y: Math.max(v.y, LEAP.up), z: Math.min(v.z, -LEAP.out) };
        t.tube.body.setLinvel(w, true); t.rider.setLinvel(w, true); t.leap = { air: 0 }; t.trick = null; this._say('off', t); continue;
      }
      const q = t.leap; if (!q) continue;
      if (!t.seated || t.finished || q.air > 6) { t.leap = null; continue; }
      q.air += DT; const b = t.tube.body, v = b.linvel(), w = b.angvel(), p = b.translation(), s = -p.z;
      if (q.air > LEAP.air && t.tube.wet >= 2) {
        t.leap = null; if (t.tube.upY < LEAP.flat) { this._say('plop', t); continue; }
        const u = p.x - R.cx(s), bull = s > at.to - 9 && s < at.to + 9 && at.rings.some(r => Math.abs(u - r) < 2.3), k = bull ? LEAP.bull : LEAP.kick, l = Math.hypot(v.x, v.z) || 1;
        b.applyImpulse({ x: v.x / l * k * 9, y: 0, z: v.z / l * k * 9 }, true); t.surgeT = Math.max(t.surgeT || 0, bull ? LEAP.long : LEAP.glide); t.tippy = t.reelT = 0; if (t.stats) t.stats.tricks = (t.stats.tricks || 0) + 1;
        this._say(bull ? 'bull' : 'flat', t); continue;
      }
      // steered across, held to a pace along, and never dropped like a stone
      const push = clamp(t.bot ? this._aim(t, p) : t.move.x, -1, 1), gap = (R.halfW(s) - 2.6), u = p.x - R.cx(s);
      let x = clamp(v.x + push * LEAP.steer * DT, -LEAP.side, LEAP.side); if (Math.abs(push) < .1) x *= .97; if (u * x > 0 && Math.abs(u) > gap) x *= .8;
      const to = { x, y: Math.max(v.y, -LEAP.fall), z: clamp(v.z, -LEAP.along[1], -LEAP.along[0]) };
      b.setLinvel(to, true); const r = t.rider.linvel(); t.rider.setLinvel({ x: r.x + to.x - v.x, y: r.y + to.y - v.y, z: r.z + to.z - v.z }, true);
      const h = b.rotation(), lx = 2 * (h.x * h.y - h.w * h.z), lz = 2 * (h.y * h.z + h.w * h.x);      // which way its top leans
      b.setAngvel({ x: w.x * .9 - lz * LEAP.level * .6, y: w.y * .98, z: w.z * .9 + lx * LEAP.level * .6 }, true);
    }
  }
  /** a computer goes for the nearest ring, some better than others */
  _aim(t, p) { const u = p.x - this.sim.river.cx(-p.z), to = this.at.rings.reduce((a, b) => Math.abs(b - u) < Math.abs(a - u) ? b : a); return (to - u + ((t.id * 3 + (this.sim.seed || 0)) % 7 - 3) * 1.5) * .5; }
}
