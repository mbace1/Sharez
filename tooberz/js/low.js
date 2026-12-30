// LOW BRIDGES (v50). Sit down and you go under. Come at one off a hop or the top of a wave and it has you: off your speed,
// and very likely off your tube. `low: [{ s, h }]` in a level: metres down the river, and how high somebody's middle may be.
const DT = 1 / 60;
export const LOW = { h: 1.75, soon: 15, stop: .35 };
export class Low {
  constructor(sim, list) { this.sim = sim; this.list = list; this.was = new Map(); this.told = new Map(); }
  /** a computer keeps its seat with one of these coming */
  near(t) { return this.list.some(b => b.s > t.s - 1 && b.s - t.s < 11); }
  step() {
    const { sim } = this, R = sim.river;
    for (const t of sim.tubers) {
      if (t.finished || t.out) continue; const p = t.rider.translation(), s = -p.z, was = this.was.get(t.id) ?? s; this.was.set(t.id, s);
      for (const b of this.list) {
        if (s > b.s - LOW.soon && s < b.s && (this.told.get(t.id) ?? -1) < b.s) { this.told.set(t.id, b.s); sim.events.push({ t: 'low', what: 'soon', id: t.id, x: p.x, y: p.y, z: p.z }); }
        if (!(was < b.s && s >= b.s) || !t.seated || s - was > 3) continue; const up = p.y - R.surfY(s), hit = up > (b.h ?? LOW.h);
        sim.events.push({ t: 'low', what: hit ? 'bonk' : 'under', id: t.id, x: p.x, y: p.y, z: p.z }); if (!hit) continue;
        for (const q of [t.tube.body, t.rider]) { const v = q.linvel(); q.setLinvel({ x: v.x, y: Math.min(v.y, -2), z: v.z * LOW.stop }, true); }
        sim.scuffle?.knock(t, .7, 0, 1, { x: 0, y: .5, z: 4 }, null, 'bridge');
      }
    }
  }
}
