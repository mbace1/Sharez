// ROPE SWINGS — a rope over the river, and what a pair of hands does with it. A level lists them:
//
//   ropes: [{ s, u, side, H, L, c, leaf, fling, lift }]      where it hangs, which bank its tree leans from (parts.js grows
//                                               the tree), how high the knot is tied and how long it is
//
// Reach for it (HANDS) as you drift by and up you go, tube and all. Let go near the top and you fly on
// past whoever was ahead of you. Hang on too long and it brings you back. One at a time. The rope is a
// moving piece like any other (pieces.js), so every picture draws it. Rules only, on the sim's clock.
import { limb, ball, cyl, heading, clamp } from './parts.js?v=55';

const DT = 1 / 60, G = 14, FLAT = { x: 0, y: 0, z: 0, w: 1 };
export const ROPE = {
  reach: 1.9, up: 2.1,           // metres from hand to rope's end that will do, sideways and in height
  see: 9,                        // metres up the river where you are told, and from where a press means the rope
  start: 1.5, quick: 1.7, most: 2.6,   // rad/s: what it always gives you, however slow you came; past `quick` it swings as high, only faster
  soft: .62,                     // the share of gravity it swings under: a little longer in the air
  longest: 2.6, again: 1.4,      // seconds you can hang on; and before it takes the next one
  fling: 12.5, lift: 4.2,        // letting go near the top: m/s down the river and m/s up. It has to beat the current,
  gain: 3, over: 5,              // and what you came in with, and the water you land in, by this much: a flood is faster than any rope
  good: .5,                      // rad past the bottom that counts as a proper one
};
const parts = L => [limb([0, 0, 0], [0, -L, 0], .04, '#e6cb95'), cyl(0, -L, 0, .16, .13, .16, '#b98f54'), limb([0, -L, 0], [0, -L - .5, 0], .1, '#e23f6a', { top: .4 }), ball(0, -.02, 0, .2, .16, .2, '#a57c45')];

export class Swings {
  constructor(sim, list) {
    const R = sim.river; this.sim = sim;
    this.list = list.map((r, i) => {
      const yaw = heading(R, r.s), L = r.L ?? 5.6, H = r.H ?? 7.1;
      return { ...r, i, L, H, x: R.cx(r.s) + r.u, y: R.surfY(r.s) + H, z: -r.s, yaw, fx: -Math.sin(yaw), fz: -Math.cos(yaw), th: 0, w: 0, who: null, held: 0, cool: 0, told: new Set(), end: { x: 0, y: 0, z: 0 } };
    });
    for (const r of this.list) this._end(r);
  }
  /** a longer rope swings slower and throws you further: how fast, against one of the ordinary length */
  _slow(r) { return 5.6 / r.L; }
  /** the ropes as moving pieces: no collider, only somewhere to be drawn */
  pieces() { return this.list.map(r => ({ id: 'rope', rope: r, s: r.s, always: 1, until: 30, bodies: [{ parts: parts(r.L), pose(tau, a) { a.x = r.x; a.y = r.y; a.z = r.z; a.yaw = r.yaw; a.pitch = r.th; a.roll = 0; } }] })); }
  _end(r) { const f = Math.sin(r.th) * r.L; r.end.x = r.x + r.fx * f; r.end.y = r.y - Math.cos(r.th) * r.L; r.end.z = r.z + r.fz * f; }
  fancies(t, r) { return (t.id * 2 + r.i * 3 + this.sim.seed) % 5 < 2; }          // two bots in five cannot leave a rope alone
  /** letting go throws you down the RIVER, which may bend, not at whatever bank the rope happens to face */
  _aim(r) { const R = this.sim.river, s = r.s + 16, x = R.cx(s) + r.u * .35 - r.end.x, z = -s - r.end.z, d = Math.hypot(x, z) || 1; return { x: x / d, z: z / d }; }
  /** how fast the river runs where you will come down */
  _current(r) { const R = this.sim.river, s = r.s + 10, f = this.sim.water.flow(R.cx(s) + r.u, -s, this._f ||= {}); return f.x * r.fx + f.z * r.fz; }
  /** a rope you could still drift under. The prompt, the card and the button all ask this one question: from
      here on a press means the rope, whatever is in your other hand and whoever is beside you */
  near(t) {
    if (!t.seated || t.finished || t.grip || t.rope) return null;
    const p = t.rider.translation();
    return this.list.find(r => { const d = r.s + p.z; return !r.who && r.cool <= 0 && d > -1.5 && d < ROPE.see && Math.abs(p.x - r.x) < ROPE.reach + .25 * Math.max(0, d); });
  }
  /** where a bot steers for one */
  wants(t, s) { return this.list.some(r => { const d = r.s - s; return d > 1 && d < 22 && !r.who && !t.grip && this.fancies(t, r); }); }
  steer(t, s, want) {
    for (const r of this.list) { const d = r.s - s; if (d > 1 && d < 22 && !r.who && !t.grip && this.fancies(t, r)) return r.u; }
    return want;
  }
  /** what a card can say about it: only a person with a free pair of hands needs to know */
  word(t) {
    if (t.rope) return t.rope.th > ROPE.good ? 'LET GO!' : 'HOLD ON!';
    return this.near(t) ? 'GRAB THE ROPE!' : '';
  }
  step() {
    const { sim } = this;
    for (const r of this.list) {
      r.cool -= DT;
      if (r.who) { this._ride(r); continue; }
      // on its own it hangs, and settles
      r.w += (-G / r.L * Math.sin(r.th) - .55 * r.w) * DT; r.th += r.w * DT; this._end(r);
      if (r.cool > 0 || sim.phase !== 'run') continue;
      let best = null, bd = ROPE.reach;
      for (const t of sim.tubers) {
        if (!t.seated || t.finished || t.rope || t.grip || t.grippedBy || t.line || t.bubbleT > 0 || t.climbT > 0 || t.safeT > .5) continue;
        const p = t.rider.translation(), d = Math.hypot(p.x - r.end.x, p.z - r.end.z); if (d > ROPE.see + 3) continue;
        if (!t.bot && !r.told.has(t.id) && this.near(t) === r) { r.told.add(t.id); sim.events.push({ t: 'rope', what: 'near', who: t.id, x: r.end.x, y: r.end.y, z: r.end.z }); }
        if (d < bd && Math.abs(p.y + .9 - r.end.y) < ROPE.up && (t.grabHeld || t.bot && this.fancies(t, r))) { bd = d; best = t; }
      }
      if (best) this._take(r, best);
    }
  }
  _take(r, t) {
    const v = t.tube.body.linvel(), p = t.rider.translation();
    r.who = t; t.rope = r; r.held = 0;
    r.th = clamp(Math.asin(clamp(((p.x - r.x) * r.fx + (p.z - r.z) * r.fz) / r.L, -.5, .5)), -.4, .3);
    r.came = v.x * r.fx + v.z * r.fz; const k = this._slow(r); r.w = clamp(r.came / r.L, ROPE.start * k * (r.L > 7 ? 1.12 : 1), ROPE.most); r.pull = Math.max(1, (r.w / ROPE.quick / k) ** 2 * k); this._end(r);
    this.sim.events.push({ t: 'rope', what: 'on', who: t.id, x: r.end.x, y: r.end.y, z: r.end.z });
  }
  _ride(r) {
    const { sim } = this, t = r.who, gone = !t.seated || t.finished || t.bubbleT > 0 || t.grippedBy || t.safeT > .5 && r.held > .2;
    r.held += DT;
    r.w += -G * ROPE.soft * r.pull / r.L * Math.sin(r.th) * DT; r.th += r.w * DT; this._end(r);
    const c = Math.cos(r.th), s = Math.sin(r.th), vx = r.fx * r.w * r.L * c, vy = r.w * r.L * s, vz = r.fz * r.w * r.L * c;
    const drop = t.bot ? r.th > .62 + (t.id * 7 + r.i) % 5 * .1 || r.held > (r.L > 7 ? 2.2 : 1.5) : !t.grabHeld || t.breakGrab;
    if (gone || r.held > ROPE.longest || r.held > .12 && drop) {
      r.who = null; t.rope = null; r.cool = ROPE.again;
      if (gone) return;
      const k = r.w > 0 ? clamp(r.th / ROPE.good, 0, 1) ** 2 : 0, F = Math.min(20, Math.max(r.fling ?? ROPE.fling, r.came + ROPE.gain, this._current(r) + ROPE.over)), to = this._aim(r), v = { x: vx + (to.x * F - vx) * k, y: vy + ((r.lift ?? ROPE.lift) - vy) * k, z: vz + (to.z * F - vz) * k };
      t.tube.body.setLinvel(v, true); t.rider.setLinvel(v, true); if (r.fling) t.padT = 1.7;      // a long way down: it comes down flat
      const p = t.rider.translation(); sim.events.push({ t: 'rope', what: 'off', who: t.id, good: r.th > ROPE.good && r.w > -.4, x: p.x, y: p.y, z: p.z });
      return;
    }
    // hands on the knot, and the tube comes too
    const p = t.rider.translation(), e = (a, b) => clamp((a - b) * 9, -7, 7), v = { x: vx + e(r.end.x, p.x), y: vy + e(r.end.y - .95, p.y), z: vz + e(r.end.z, p.z) };
    t.tube.body.setLinvel(v, true); t.rider.setLinvel(v, true);
    sim._orient(t.tube.body, FLAT, 1, 60, 12);                 // it hangs level under you, so it comes down level
    for (const h of t.arms) sim._hand(h, r.end.x, r.end.y - .1, r.end.z, 420, 18);
  }
}
