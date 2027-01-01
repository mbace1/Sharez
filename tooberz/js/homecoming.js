// HOMECOMING — the canyon stays with you when you cross the line. The lens swings round from
// behind you to the front, you look into it, and only then does it go and watch the others.
// Alone on the couch only; it reads the sim and never touches it.

export const HOLD = 3.1;                                        // seconds of river time
const PACK = 1;                                                // and what comes after it is never a glimpse
const SWING = 1.75, LOOK = .5;                                 // seconds to come round, and to turn and look
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = k => k * k * (3 - 2 * k);
/** they asked their machine for less movement: cuts, and a lens that stands still */
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// what a place in the back half does to each of the six
const FLOP = ['drip', 'puffer', 'vacant', 'jelly', 'taste', 'stare', 'flat', 'apart'];

/** the one person playing, or null when there are more */
export const alone = sim => { const h = sim.tubers.filter(t => !t.bot); return h.length === 1 ? h[0] : null; };
/** river seconds the lens still owes the one who just finished, or the others it has just gone to watch */
export const homeLeft = sim => { const me = sim.river.canyon && alone(sim), t = me?.finished && !me.out ? sim.time - me.finishT : 99; return t < HOLD ? HOLD - t : Math.max(0, HOLD + PACK - t); };
/** the face for a place: `t` is how long ago the line was */
export const homeMood = (place, color, t) => t < .45 ? 'gasp' : place <= 3 ? 'relief' : FLOP[color % FLOP.length];

// once a frame, before the faces are drawn. Returns whoever the lens is staying with.
export function comeHome(view, dt) {
  const me = view.sim.river.canyon && !view.lost ? alone(view.sim) : null, was = view.home;
  // left behind when the race was called: no line crossed, no moment
  if (!me?.finished || me.out) { view.home = null; view.homeT = view.packT = 0; return null; }
  view.homeT = (view.homeT || 0) + dt;
  const on = view.homeT < HOLD, face = view.riders[me.id].face;
  view.home = on ? me : null;
  face.watch = on; face.cheer = on && me.place <= 3 && view.homeT > .45;
  if (on) face.force = homeMood(me.place, me.color, view.homeT);
  if (on && !was) view.homeFrom = null;
  view.packT = Math.max(0, (view.packT || 0) - dt);
  if (was && !on) { view.cut = true; if (view.sim.phase !== 'done') view.packT = PACK; }     // what comes next is somewhere else: a cut, not a flight
  return view.home;
}

export function homeCamera(view, me, dt) {
  const { sim, camera: cam, focus } = view, R = sim.river, p = me.rider.translation(), wy = sim.water.height(p.x, p.z);
  const y = Math.max(p.y, wy + .1), e = k => 1 - Math.exp(-dt * k), tall = cam.aspect < 1;
  const still = calm();
  if (!view.homeFrom) {
    // pick the swing up from wherever the chase had got to, and go round by the wider side
    const dx = cam.position.x - focus.x, dz = cam.position.z - focus.z, u = p.x - R.cx(-p.z);
    view.homeFrom = { a: Math.atan2(dx, dz), r: Math.min(9, Math.hypot(dx, dz)), h: Math.min(5, cam.position.y - focus.y), side: u > 0 ? -1 : 1, look: cam.quaternion.clone(), to: cam.quaternion.clone() };
    if (still) { focus.set(p.x, y, p.z); view.fovAt = undefined; }
  }
  const F = view.homeFrom, k = still ? 1 : ease(clamp(view.homeT / SWING, 0, 1)), after = still ? 0 : Math.max(0, view.homeT - SWING);
  const a = F.a + (F.side * (2.7 + .1 * after) - F.a) * k, r = F.r + ((tall ? 4.3 : 3.8) - F.r) * k, h = F.h + (.95 - F.h) * k;
  focus.x += (p.x - focus.x) * e(14); focus.z += (p.z - focus.z) * e(16); focus.y += (y - focus.y) * e(8);
  const z = focus.z + Math.cos(a) * r, c = R.cx(-z), hw = R.halfW(-z) - .8, x = clamp(focus.x + Math.sin(a) * r, c - hw, c + hw);
  cam.position.set(x, Math.max(focus.y + h, sim.water.height(x, z) + .55), z);
  view.shake = Math.max(0, view.shake - dt * 1.6); view.yaw = 0; view.rush = 0;
  view.chasing = true;                                          // still their lens: nobody floats through it
  cam.lookAt(focus.x, focus.y + .42, focus.z);
  // the chase looked down the river, not at you: turn from where it really pointed
  const turn = still ? 1 : ease(clamp(view.homeT / LOOK, 0, 1));
  if (turn < 1) cam.quaternion.slerpQuaternions(F.look, F.to.copy(cam.quaternion), turn);
}
