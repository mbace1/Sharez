// TRICKS: the one thing about riding worth getting good at. Hop just as the water throws you up (the back of a
// wave, a ledge, a ramp, a springboard) and it is a trick: higher, tube spinning. Come down flat and you shoot off
// the way you are pushing. One after the other and each pays more. Rules only; the pictures are the view's.
// It is there in every race with friends in it, and never in the Daily Rush or on the two old rivers.
const DT = 1 / 60, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const TRICK = {
  early: .2,                 // s before the water throws you that a hop still counts
  late: .16,                 // s after you have left it
  lift: 1.15,                  // m/s upward that is a throw
  held: 1,                   // s of getting nowhere: something has you, and a hop is only a way out of it
  pop: .3, away: 1.6,        // m/s up and m/s along, more than an ordinary hop
  drop: 22,                  // m/s2 more than falling, on the way down: up, round, and back in the water where the river is
  spin: 7.5,                 // rad/s the tube goes round
  air: .28,                  // s off the water, or it was only a hop
  flat: .78, sloppy: .5,     // how level to land it: well, and at all
  kick: 1.1, more: .65,     // m/s it is worth, and how much more for each one before it
  glide: .5, longer: .55,    // s of riding faster than the river, and the same
  most: 4, chain: 5,         // how many count, and how long one waits for the next
  again: .55,                // s until you may hop again after landing one
  bite: 1, turn: .9, fresh: .22, start: .7,     // a hand on the stick: see drive()
};
export class Tricks {
  constructor(sim) { this.sim = sim; for (const t of sim.tubers) this.arm(t); }
  arm(t) { Object.assign(t, { hopIn: 0, lipT: 9, trick: null, chain: 0, chainT: 0, pushT: 9, pushWay: 0 }); }

  /** steering. The part of a push that goes ACROSS the river bites harder when you are sliding the other way, and so does
      the first stroke of it, so the tube answers at once. Never the part along the river: nobody is faster in a straight line.
      Returns the extra, as a push, in _e */
  drive(t, mx, mz) {
    _e.x = _e.z = 0; if (t.bot) return _e;
    const b = t.tube.body, v = b.linvel(), p = b.translation(), f = this.sim.water.flow(p.x, p.z, _f), l = Math.hypot(f.x, f.z), ax = l > .3 ? -f.z / l : 1, az = l > .3 ? f.x / l : 0;
    const side = mx * ax + mz * az, way = Math.abs(side) < .25 ? 0 : Math.sign(side);
    if (way !== t.pushWay) { t.pushWay = way; t.pushT = 0; } t.pushT += DT; if (!way) return _e;
    const slide = -((v.x - f.x) * ax + (v.z - f.z) * az) * way, k = side * (TRICK.turn * clamp(slide / TRICK.bite, 0, 1) + (t.pushT < TRICK.fresh ? TRICK.start : 0));
    _e.x = ax * k; _e.z = az * k; return _e;
  }

  /** the water is throwing them, or did a moment ago */
  lip(t) { return t.lipT <= TRICK.late; }

  /** once a step, before the hands: is this a hop now? A press that came a little early waits for its wave */
  wants(t, inp) {
    const { tube } = t, wet = tube.wet >= 2;
    t.lipT = wet && tube.body.linvel().y > TRICK.lift && !t.trick && t.stallT < TRICK.held ? 0 : t.lipT + DT;
    // until they have the idea, say when
    if (!t.bot && t.lipT > .3) t.told = false;
    if (!t.bot && t.lipT === 0 && !t.told && t.hopCool <= 0 && !t.grip && !t.grippedBy && (t.stats.tricks || 0) < 3) { t.told = true; const p = tube.body.translation(); this.sim.events.push({ t: 'trick', what: 'lip', id: t.id, x: p.x, y: p.y, z: p.z }); }
    if (t.chain && !t.trick && (t.chainT -= DT) <= 0) t.chain = 0;
    // with somebody or something hanging on to you a hop is how you get rid of them, and that never waits
    if (t.bot || t.grip || t.grippedBy || t.guest || t.bun || t.line || t.fizz || t.anvil) return inp.hop && t.hopCool <= 0 && wet;
    t.hopIn = inp.hop ? TRICK.early : t.hopIn - DT;
    if (t.hopIn <= 0 || t.hopCool > 0) return false;
    if (this.lip(t)) return true;
    // no wave under you: an ordinary hop, now, except that a hand that is only just early gets to wait for it
    return wet && (t.hopIn <= DT || tube.body.linvel().y < TRICK.lift * .25);
  }

  /** they hopped. On the lip it is a trick */
  hop(t, mx, mz) {
    t.hopIn = 0; if (!this.lip(t)) t.chain = 0;             // hopping about breaks the run of them: rhythm pays, not the button
    if (!this.lip(t) || t.grip || t.grippedBy || (t.bot && !this.sim.scuffle.extra)) return;
    const b = t.tube.body, v = b.linvel(), side = mx * v.z - mz * v.x > 0 ? 1 : -1, w = b.angvel();
    b.applyImpulse({ x: mx * 9 * TRICK.away, y: 9 * TRICK.pop, z: mz * 9 * TRICK.away }, true); b.setAngvel({ x: w.x * .35, y: side * TRICK.spin, z: w.z * .35 }, true);
    t.trick = { air: 0, side }; t.lipT = 9; const p = b.translation(); this.sim.events.push({ t: 'trick', what: 'up', id: t.id, n: Math.min(TRICK.most, t.chain + 1), x: p.x, y: p.y, z: p.z });
  }

  /** once a step, after the water: did it come down, and how */
  step() {
    for (const t of this.sim.tubers) {
      const q = t.trick; if (!q) continue;
      if (!t.seated || t.finished || t.bubbleT > 0) { t.trick = null; t.chain = 0; continue; }
      const { tube } = t; if (tube.wet < 2) { q.air += DT; if (tube.body.linvel().y < 1) { tube.body.applyImpulse({ x: 0, y: -6 * TRICK.drop * DT, z: 0 }, true); t.rider.applyImpulse({ x: 0, y: -3 * TRICK.drop * DT, z: 0 }, true); } if (q.air > .12) { const w = tube.body.angvel(); tube.body.setAngvel({ x: w.x * .96, y: w.y, z: w.z * .96 }, true); } continue; }
      if (q.air < TRICK.air) { if ((q.late = (q.late || 0) + DT) > .25) t.trick = null; continue; }
      t.trick = null; const b = tube.body, p = b.translation(), v = b.linvel(), flat = tube.upY, ok = flat > TRICK.sloppy;
      if (!ok) { t.chain = 0; continue; }
      const clean = flat > TRICK.flat; t.chain = clean ? Math.min(TRICK.most, t.chain + 1) : 1; t.chainT = TRICK.chain; t.hopCool = Math.min(t.hopCool, TRICK.again);
      const n = t.chain - 1, k = (TRICK.kick + TRICK.more * n) * (clean ? 1 : .45), m = Math.hypot(t.move.x, t.move.z), d = m > .3 ? t.move : v, l = Math.hypot(d.x, d.z) || 1;
      b.applyImpulse({ x: d.x / l * k * 9, y: 0, z: d.z / l * k * 9 }, true); t.surgeT = Math.max(t.surgeT || 0, (TRICK.glide + TRICK.longer * n) * (clean ? 1 : .5));
      if (clean) t.tippy = t.reelT = 0;                     // a flat landing steadies you, whatever you were before it
      if (t.stats) t.stats.tricks = (t.stats.tricks || 0) + 1;
      this.sim.events.push({ t: 'trick', what: 'land', id: t.id, n: t.chain, clean, x: p.x, y: p.y, z: p.z });
    }
  }
  /** CPUs on the tour do them too, some more than others, and more of them when a person is getting away. On the
      canyon they ride as they always did */
  bot(t, inp) { if (this.sim.scuffle.extra && t.lipT === 0 && !t.lipSeen && t.hopCool <= 0 && !t.grippedBy && !t.grip) { t.lipSeen = true; let far = 0; for (const o of this.sim.tubers) if (!o.bot && !o.out) far = Math.max(far, o.s - t.s);
    if (this.sim.scuffle.dice() < .22 + .06 * (t.color % 4) + .4 * clamp((far - 4) / 14, 0, 1)) inp.hop = true; } if (t.lipT > .3) t.lipSeen = false; }
}
const _f = { x: 0, z: 0 }, _e = { x: 0, z: 0 };
