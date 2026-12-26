// PEOPLE ON THE RIVER — the ones who are not racing. A raft with `folk: 1` in its level's list has a
// crew with a temper. Go alongside gently with empty hands and they hand you something. Ram them, or
// bump them twice, and after a good look at you they empty a bucket over your head. They give once a
// race and forgive in a few seconds. Rules only, on the sim's clock: bots get the same treatment.
import { turn, clamp } from './parts.js?v=26';

export const FOLK = {
  near: 1.25, stay: .4,         // metres off their side, and seconds of it, before they reach out
  hard: 3.4, again: 6,          // m/s that is a ram; seconds in which a second bump counts as one too
  wind: .8, reach: 6.5,         // how long you see the bucket coming, and how far it carries
  push: 3.2, knock: .55, rest: 6,
};
const EVERY = 5, STEP = EVERY / 60, RING = 1.02, SWIM = .4;      // how far a tube reaches from its middle (sim.js: TUBE_R + TUBE_TUBE), and a swimmer

export function folk(b, sim, ticks) {
  if ((ticks + b.i) % EVERY || !b.body || sim.phase !== 'run') return;
  const now = sim.clock, p = b.body.translation(), q = b.body.rotation(), w = b.body.linvel(), back = { x: -q.x, y: -q.y, z: -q.z, w: q.w }, F = b.mind ||= { gifts: 1, calm: 0, cross: null, know: new Map() };
  const say = (what, who, at = p) => sim.events.push({ t: 'piece', id: b.id || 'raft', what, raft: b.i, who, x: at.x, y: at.y, z: at.z, fx: p.x, fy: p.y + b.hy + 1.1, fz: p.z });
  for (const t of sim.tubers) {
    if (t.finished) continue;
    const body = t.seated ? t.tube.body : t.rider, r = body.translation(); if (Math.abs(r.x - p.x) > 9 || Math.abs(r.z - p.z) > 9) { F.know.delete(t.id); continue; }
    const v = body.linvel(), l = turn(back, r.x - p.x, 0, r.z - p.z), off = Math.hypot(Math.max(0, Math.abs(l.x) - b.hx), Math.max(0, Math.abs(l.z) - b.hz)) - (t.seated ? RING : SWIM);
    let m = F.know.get(t.id); if (!m) F.know.set(t.id, m = { speed: 0, near: 0, hit: -99 });
    if (off < .16) {
      if (now - m.hit > 1.1) {                              // one bump, not every tick of leaning on them
        if (!F.cross && now > F.calm && (m.speed > FOLK.hard || now - m.hit < FOLK.again)) { F.cross = { who: t.id, at: now + FOLK.wind }; say('cross', t.id); }
        m.hit = now;
      }
      m.near = 0;
    } else if (off < FOLK.near && !F.cross && now - m.hit > 2) {
      m.near += STEP;
      if (m.near > FOLK.stay && F.gifts && t.seated && !t.item && !t.grip && !t.grippedBy && t.bubbleT <= 0) { F.gifts--; say('gift', t.id, r); sim._give(t, sim._roll(t)); }
    } else m.near = 0;
    m.speed = Math.max(m.speed * .72, Math.hypot(v.x - w.x, v.z - w.z));
  }
  if (!F.cross || now < F.cross.at) return;
  const t = sim.tubers.find(t => t.id === F.cross.who); F.cross = null; F.calm = now + FOLK.rest;
  if (!t || t.finished) return;
  const body = t.seated ? t.tube.body : t.rider, r = body.translation(), dx = r.x - p.x, dz = r.z - p.z, d = Math.hypot(dx, dz) || 1, far = d > FOLK.reach + Math.max(b.hx, b.hz) * .5;
  const k = far ? FOLK.reach / d : 1, at = { x: p.x + dx * k, y: r.y, z: p.z + dz * k };
  say('bucket', far ? -1 : t.id, at); sim.water.splash(at.x, at.z, .5, 4, 1.4);
  if (far || t.safeT > 0 || t.bubbleT > 0) return;          // you got away with it
  const nx = dx / d, nz = dz / d, kg = body.mass(), s = clamp(FOLK.push, 0, 6) * kg;
  body.applyImpulse({ x: nx * s, y: 0, z: nz * s }, true); body.wakeUp?.();
  sim.scuffle?.knock(t, FOLK.knock, nx, nz, { x: nx * 4, y: 1, z: nz * 4 }, null, 'bucket');
}
