// HOMECOMING — the canyon stays with you when you cross the line. The lens swings round from
// behind you to the front, you look into it, and only then does it go and watch the others.
// Alone on the couch only; it reads the sim and never touches it.

export const HOLD = 3.1;                                        // seconds of river time
const SWING = 1.25;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = k => k * k * (3 - 2 * k);
// what a place in the back half does to each of the six
const FLOP = ['drip', 'puffer', 'vacant', 'jelly', 'taste', 'stare'];

/** the one person playing, or null when there are more */
export const alone = sim => { const h = sim.tubers.filter(t => !t.bot); return h.length === 1 ? h[0] : null; };
/** river seconds the lens still owes the one who just finished */
export const homeLeft = sim => { const me = sim.river.canyon && alone(sim); return me?.finished ? Math.max(0, HOLD - (sim.time - me.finishT)) : 0; };
/** the face for a place: `t` is how long ago the line was */
export const homeMood = (place, color, t) => t < .45 ? 'gasp' : place <= 3 ? 'relief' : FLOP[color % 6];

// once a frame, before the faces are drawn. Returns whoever the lens is staying with.
export function comeHome(view, dt) {
  const me = view.sim.river.canyon && !view.lost ? alone(view.sim) : null, was = view.home;
  // left behind when the race was called: no line crossed, no moment
  if (!me?.finished) { view.home = null; view.homeT = 0; return null; }
  view.homeT = (view.homeT || 0) + dt;
  const on = view.homeT < HOLD, face = view.riders[me.id].face;
  view.home = on ? me : null;
  face.watch = on; face.cheer = on && me.place <= 3 && view.homeT > .45;
  if (on) face.force = homeMood(me.place, me.color, view.homeT);
  if (on && !was) view.homeFrom = null;
  return view.home;
}

export function homeCamera(view, me, dt) {
  const { sim, camera: cam, focus } = view, R = sim.river, p = me.rider.translation(), wy = sim.water.height(p.x, p.z);
  const y = Math.max(p.y, wy + .1), e = k => 1 - Math.exp(-dt * k), tall = cam.aspect < 1;
  if (!view.homeFrom) {
    // pick the swing up from wherever the chase had got to, and go round by the wider side
    const dx = cam.position.x - p.x, dz = cam.position.z - p.z, u = p.x - R.cx(-p.z);
    view.homeFrom = { a: Math.atan2(dx, dz), r: Math.min(7, Math.hypot(dx, dz)), h: Math.min(3.5, cam.position.y - y), side: u > 0 ? -1 : 1 };
  }
  const F = view.homeFrom, k = ease(clamp(view.homeT / SWING, 0, 1)), after = Math.max(0, view.homeT - SWING);
  const a = F.a + (F.side * (2.7 + .1 * after) - F.a) * k, r = F.r + ((tall ? 4.3 : 3.8) - F.r) * k, h = F.h + (.95 - F.h) * k;
  focus.x += (p.x - focus.x) * e(14); focus.z += (p.z - focus.z) * e(16); focus.y += (y - focus.y) * e(8);
  const z = focus.z + Math.cos(a) * r, c = R.cx(-z), hw = R.halfW(-z) - .8, x = clamp(focus.x + Math.sin(a) * r, c - hw, c + hw);
  cam.position.set(x, Math.max(focus.y + h, sim.water.height(x, z) + .55), z);
  view.shake = Math.max(0, view.shake - dt * 1.6); view.yaw = 0; view.rush = 0;
  view.chasing = true;                                          // still their lens: nobody floats through it
  // the chase looked down the river; let go of that while swinging, not before
  const ahead = 7 * (1 - ease(clamp(view.homeT / .5, 0, 1)));
  cam.lookAt(focus.x, focus.y + .42, focus.z - ahead);
}
