// THE WATER GUN (v35), on the World Tour's rivers. Older rivers keep the squirt gun in sim.js.
// One job: hold it on somebody and they stop paddling, and a second of it puts them in the river.
// A full tank is a little longer than that, so a good squeeze is worth one rider and a sloppy one is not.
//   t.jet    { d, hit }  this step's water: how far it gets, and who is in the way (null: nobody)
//   o.soakT  0 to 1      how wet they are; it dries off
//   o.spray  s           water in the face: they paddle at half strength while it lasts
// js/jet.js draws it, js/audio.js plays it; neither writes here.
const DT = 1 / 60, clamp = (v, a, b) => v < a ? a : v > b ? b : v;

export const HOSE = {
  reach: 11, wide: .85, fan: .035,      // m; half as wide as a rider at the nozzle, and a bit more every metre
  tank: 1.9, refill: 3,                 // s of water, and s to fill it from the river
  soak: 1.05, far: .35, dry: .4,        // s of water that puts somebody in up close, how much weaker it is at full reach, and what dries a second
  push: 120, down: .15,                 // N on them; and how much of it may send them down the river, which would be a present
  recoil: 14, blind: .5, face: .3,      // N back at you; what is left of their paddling; s it lasts
  wear: 1.5,                            // a second of it takes this much of the gun's life
};

/** the nearest rider in the way of the water */
export function inLine(sim, t) {
  const p = t.rider.translation(); let best = null, bd = HOSE.reach;
  for (const o of sim.tubers) {
    if (o === t || o.finished || o.out) continue;
    const q = o.rider.translation(), x = q.x - p.x, z = q.z - p.z, along = x * t.aim.x + z * t.aim.z;
    if (along < .2 || along > bd || Math.abs(q.y - p.y) > 2.6 || Math.abs(x * t.aim.z - z * t.aim.x) > HOSE.wide + HOSE.fan * along) continue;
    bd = along; best = o;
  }
  return best ? { o: best, d: bd } : null;
}

/** where this step's water goes, for whoever draws it */
export function aim(sim, t) { const got = inLine(sim, t); t.jet = { d: got ? got.d : HOSE.reach, hit: got ? got.o : null }; return got; }

export function squirt(sim, t, cone) {
  const S = sim.scuffle, to = sim._assist(t, cone, 60); t.aim.x = to.x; t.aim.z = to.z;
  t.squirting = true; t.swingKind = 'squirt';
  const got = aim(sim, t), p = t.rider.translation();
  if (got) wet(sim, t, got.o, got.d, p);
  for (const m of sim.mines) {                                    // and it still washes a duck away
    if (!m.body) continue; const q = m.body.translation(), x = q.x - p.x, z = q.z - p.z, d = Math.hypot(x, z);
    if (d < HOSE.reach && d > .3 && (x * t.aim.x + z * t.aim.z) / d > .955) m.body.applyImpulse({ x: t.aim.x * 6 * DT, y: 0, z: t.aim.z * 6 * DT }, true);
  }
  (t.seated ? t.tube.body : t.rider).applyImpulse({ x: -t.aim.x * HOSE.recoil * DT, y: 0, z: -t.aim.z * HOSE.recoil * DT }, true);
  S.toys.pour(t, HOSE.tank, HOSE.wear);
}

function wet(sim, t, o, d, p) {
  const S = sim.scuffle, q = o.rider.translation(), dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz) || 1;
  if (o.brolly && -(dx * o.brolly.x + dz * o.brolly.z) / l > .26) {         // a brolly is what it is for
    if ((o.brolly.wet = (o.brolly.wet || 0) + DT) > .7) { o.brolly.wet = 0; S.extra.guard(o, dx, dz, t, 'squirt'); }
    return;
  }
  const body = o.seated ? o.tube.body : o.rider, k = (1 - HOSE.far * d / HOSE.reach) * (o.seated ? 1 : .4), z = t.aim.z < 0 ? t.aim.z * HOSE.down : t.aim.z;
  body.applyImpulseAtPoint({ x: t.aim.x * HOSE.push * k * DT, y: 0, z: z * HOSE.push * k * DT }, { x: q.x, y: q.y + .2, z: q.z }, true);
  if (o.bubbleT > 0) return;
  const was = o.soakT; o.spray = HOSE.face; S.toys.landed(t, o);
  if (o.seated) { o.tube.hitBy = t; o.tube.hitT = sim.clock; }
  if (!o.seated || o.safeT > 0) return;
  o.soakT = Math.min(1.2, was + (k / HOSE.soak + HOSE.dry) * DT);           // it dries all the while, so that is added back
  const say = what => sim.events.push({ t: 'soak', id: o.id, by: t.id, what, x: q.x, y: q.y, z: q.z });
  if (was < .08 && o.soakT >= .08) say('start');
  if (was < .55 && o.soakT >= .55) { say('half'); sim._flop(o, t.aim.x * .6, t.aim.z * .6); }
  if (o.soakT >= 1) {
    o.soakT = 0; o.spray = 0; t.stats.hits++;
    const tube = o.tube; sim._unseat(o, { x: t.aim.x * 5, y: 2, z: t.aim.z * 3 }, t, 'squirt'); S.threw?.(t, tube); sim._flop(o, t.aim.x, t.aim.z);
  }
}
/** how hard somebody with water in their face can paddle */
export const blinded = t => t.spray > 0 ? HOSE.blind : 1;
export const drying = t => { t.jet = null; if (t.spray > 0) t.spray = Math.max(0, t.spray - DT); };
