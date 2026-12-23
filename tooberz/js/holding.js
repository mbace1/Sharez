// HOLDING ON, as drawn: the arm that stretches like elastic, and the lens that makes room for two.
// It reads sim.scuffle's grips and never writes to them. The camera half has no three.js in it,
// because the flat renderer uses it too.

const EASE = .25, BACK = 1.8, UP = .5, SLIDE = 1 / 3, ASIDE = 1.3;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

/** whoever is on the other end of this rider's arm */
export const friend = tu => tu.grip?.other || tu.grippedBy || null;
/** and anybody else they are tied to: on the same rim, or on either end of a cord */
export const tied = (sim, tu) => friend(tu) || tu.rim?.host || tu.guest || (sim.scuffle && !tu.finished && (tu.line?.phase === 'stuck' && tu.line.to || sim.tubers.find(o => o.line?.to === tu))) || null;

// ONE PLAYER, IN A GRIP: further back, higher, and slid a third of the way over so both are in the
// picture. Position only: "pull away from them" has to mean the same thing the whole time you do it,
// so nothing here can turn the lens, and `hold` tells the chase not to either.
export function room(v, tu, dt) {
  const r = v.room ||= { t: 0, k: 0, x: 0, z: 0, back: 0, up: 0, hold: false }, o = v.sim.scuffle && tied(v.sim, tu);
  if (r.of !== v.sim) { r.of = v.sim; r.t = r.k = r.x = r.z = r.back = r.up = 0; }
  r.hold = !!o; r.t = clamp(r.t + (o ? dt : -dt) / EASE, 0, 1);
  if (o) {
    const p = tu.rider.translation(), f = o.rider.translation(), s = r.k ? 1 - Math.exp(-dt * 9) : 1, far = Math.max(1, Math.hypot(f.x - p.x, f.z - p.z) / 5.5);      // a cord may be longer than there is room for
    const q = { x: p.x + (f.x - p.x) / far, z: p.z + (f.z - p.z) / far };
    // on one rim, one behind the other: a step to the side, or the nearer hat is all there is to see
    const h = v.head, l = Math.hypot(q.x - p.x, q.z - p.z) || 1, line = h && (tu.rim || tu.guest) ? Math.abs((q.x - p.x) * h.x + (q.z - p.z) * h.z) / l : 0;
    if (!r.k || !r.side) r.side = (q.x - p.x) * -(h?.z ?? -1) + (q.z - p.z) * (h?.x ?? 0) > 0 ? -1 : 1;
    const ax = (q.x - p.x) * SLIDE - (h?.z ?? 0) * r.side * ASIDE * line, az = (q.z - p.z) * SLIDE + (h?.x ?? 0) * r.side * ASIDE * line;
    r.wx = (r.k ? r.wx : 0) + (ax - (r.k ? r.wx : 0)) * s; r.wz = (r.k ? r.wz : 0) + (az - (r.k ? r.wz : 0)) * s;
  }
  r.k = r.t * r.t * (3 - 2 * r.t);
  r.x = r.k ? r.wx * r.k : 0; r.z = r.k ? r.wz * r.k : 0; r.back = BACK * r.k; r.up = UP * r.k;
  return r;
}

// ── tippy ───────────────────────────────────────────────────────────────────
// The part of a tippy rider's lean the physics does not carry (scuffle.pose): body and arms go over
// together, about the hips, and slide up on to the rim so the tube is under them and not through them.
export function teeter(THREE, v, o) {
  v.over = o.k; if (o.k < .01) return;
  const T = v.tee ||= { q: new THREE.Quaternion(), h: new THREE.Vector3() }; T.q.set(o.x, o.y, o.z, o.w);
  T.h.set(o.hx, o.hy, o.hz); const up = .14 * o.k;
  for (const m of [v.g, ...v.arms]) { m.position.sub(T.h).applyQuaternion(T.q).add(T.h); m.position.y += up; m.quaternion.premultiply(T.q); }
}

/** the same for the flat renderer: where to draw a rider, and how to turn anything of theirs with them */
export function leant(S, t) {
  const p = t.rider.translation(), q = t.rider.rotation(), o = S?.pose(t), same = a => a; same.q = same; if (!o || o.k < .01) return { p, q, turn: same };
  const turn = a => { const x = a.x - o.hx, y = a.y - o.hy, z = a.z - o.hz, u = 2 * (o.y * z - o.z * y), v = 2 * (o.z * x - o.x * z), w = 2 * (o.x * y - o.y * x); return { x: o.hx + x + o.w * u + o.y * w - o.z * v, y: o.hy + y + o.w * v + o.z * u - o.x * w + .14 * o.k, z: o.hz + z + o.w * w + o.x * v - o.y * u }; };
  turn.q = b => ({ x: o.w * b.x + o.x * b.w + o.y * b.z - o.z * b.y, y: o.w * b.y - o.x * b.z + o.y * b.w + o.z * b.x, z: o.w * b.z + o.x * b.y - o.y * b.x + o.z * b.w, w: o.w * b.w - o.x * b.x - o.y * b.y - o.z * b.z });
  return { p: turn(p), q: turn.q(q), turn };
}

// ── the arm ─────────────────────────────────────────────────────────────────
// A limb one metre long with its shoulder at the origin, thin in the middle like pulled rubber,
// and a hand that keeps its own size however far it goes.
export function limb(THREE, add, skin, cuff) {
  const g = new THREE.CylinderGeometry(.118, .1, 1, 12, 10); g.translate(0, -.5, 0);
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 - .42 * Math.sin(Math.PI * clamp(-p.getY(i), 0, 1)); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  g.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ color: skin, roughness: .6 }), arm = add(new THREE.Mesh(g, mat)), hand = add(new THREE.Group());
  const palm = new THREE.Mesh(new THREE.SphereGeometry(.17, 14, 10), mat), band = new THREE.Mesh(new THREE.CylinderGeometry(.125, .118, .1, 12), new THREE.MeshStandardMaterial({ color: cuff, roughness: .7 }));
  palm.scale.set(1, .82, 1); band.position.y = .13; hand.add(palm, band);
  // three fingers over the edge of whoever it has
  for (const a of [-.55, 0, .55]) { const f = new THREE.Mesh(new THREE.CapsuleGeometry(.05, .13, 3, 7), mat); f.position.set(Math.sin(a) * .13, -.12, .07); f.rotation.x = -.5; hand.add(f); }
  arm.castShadow = palm.castShadow = true; arm.visible = hand.visible = false;
  return { arm, hand, len: 0, vel: 0 };
}

// After the physical arms and the face: arm 0 lets go of the drawing and this takes its place.
export function hold(THREE, v, tu, dt, S) {
  const L = v.limb; if (!L) return;
  const o = friend(tu), on = !!o; L.arm.visible = L.hand.visible = on; v.arms[0].visible = !on;
  if (!on) { L.len = 0; L.vel = 0; return; }
  const T = L.tmp ||= { a: new THREE.Vector3(), b: new THREE.Vector3(), d: new THREE.Vector3(), down: new THREE.Vector3(0, -1, 0) };
  const p = tu.rider.translation(), q = o.rider.translation(), s = Math.hypot(q.x - p.x, q.z - p.z) || 1, mine = !!tu.grip;
  // out of the shoulder on their side, so no arm crosses its own face
  T.a.set(.44, .26, 0).applyQuaternion(v.g.quaternion); if (T.a.x * (q.x - p.x) + T.a.z * (q.z - p.z) < 0) T.a.set(-.44, .26, 0).applyQuaternion(v.g.quaternion);
  T.a.add(v.g.position);
  T.b.set(q.x - (q.x - p.x) / s * .36, q.y + .3, q.z - (q.z - p.z) / s * .36);
  const P = S?.pose(o); if (P && P.k > .01) { T.d.set(P.hx + P.ux * .7 - (q.x - p.x) / s * .3, P.hy + P.uy * .7 + .14, P.hz + P.uz * .7 - (q.z - p.z) / s * .3); T.b.lerp(T.d, P.k); }   // where they are drawn
  if (!mine) T.b.lerp(T.a, .5);                                                 // the one who is held has you by the wrist
  T.d.subVectors(T.b, T.a); const full = T.d.length() || 1; T.d.divideScalar(full);
  if (!L.len) L.len = Math.min(.55, full);
  // it shoots out, goes a little too far, and twangs
  const h = Math.min(dt, .05); L.vel += ((full - L.len) * 420 - L.vel * 22) * h; L.len = Math.max(.3, L.len + L.vel * h);
  const len = L.len, fat = clamp(1.12 / Math.sqrt(Math.max(.6, len)), .62, 1.15);
  L.arm.position.copy(T.a); L.arm.quaternion.setFromUnitVectors(T.down, T.d); L.arm.scale.set(fat, len, fat);
  L.hand.position.copy(T.a).addScaledVector(T.d, len); L.hand.quaternion.copy(L.arm.quaternion);
}

// ── over the edge ───────────────────────────────────────────────────────────
// Somebody on somebody else's rim. The sim has them bobbing about an arm's length off; the drawing
// says it properly: body trailing, chin on the edge, and the head coming up over it as they climb.
/** where they are, for either renderer: the middle of the body, and how far it is tipped at the tube */
export function climber(t, clock) {
  const m = t.rim, q = m.tube.body.translation(), k = m.k * m.k * (3 - 2 * m.k), r = 1.44 - .28 * k, heave = .05 * Math.sin(clock * 9) * (.4 + k);
  return { x: q.x - m.nx * r, y: q.y - .3 + .92 * k + heave, z: q.z - m.nz * r, yaw: Math.atan2(m.nx, m.nz), tip: .85 - .4 * k };
}
/** and where a hand is: on top of the rim, one each side of their chin. Slapped down, from above */
export function grasp(t, side, out) {
  const m = t.rim, b = m.tube.body, q = b.translation(), o = b.rotation(), a = side * .78, c = Math.cos(a), s = Math.sin(a);
  const ux = 2 * (o.x * o.y - o.w * o.z), uy = 1 - 2 * (o.x * o.x + o.z * o.z), uz = 2 * (o.y * o.z + o.w * o.x);
  let x = -m.nx * c + m.nz * s, y = 0, z = -m.nz * c - m.nx * s; const d = x * ux + z * uz; x -= ux * d; y -= uy * d; z -= uz * d; const l = Math.hypot(x, y, z) || 1;
  const h = .37 + .7 * Math.max(0, 1 - m.age / .13);
  out.x = q.x + x / l * .8 + ux * h; out.y = q.y + y / l * .8 + uy * h; out.z = q.z + z / l * .8 + uz * h; return out;
}
export function clamber(THREE, v, tu, dt, t) {
  const on = !!tu.rim; v.cl = Math.min(1, Math.max(0, (v.cl || 0) + (on ? dt / .14 : -dt / .1))); if (!on) { v.cl = 0; return; }
  const T = v.clT ||= { p: new THREE.Vector3(), q: new THREE.Quaternion(), e: new THREE.Euler(0, 0, 0, 'YXZ') }, c = climber(tu, t);
  T.p.set(c.x, c.y, c.z); T.q.setFromEuler(T.e.set(c.tip, c.yaw, .07 * Math.sin(t * 9 + 1)));
  v.g.position.lerp(T.p, v.cl); v.g.quaternion.slerp(T.q, v.cl); v.legs.rotation.x = 1.15 + .3 * Math.sin(t * 13);
}
// after the face: both arms, shoulder to rim, and the fingers over it
export function cling(THREE, v, tu) {
  const on = !!tu.rim; if (!v.limbs) return; if (!on) { v.limbs[1].arm.visible = v.limbs[1].hand.visible = false; return; }
  const T = v.cT ||= { a: new THREE.Vector3(), b: new THREE.Vector3(), d: new THREE.Vector3(), down: new THREE.Vector3(0, -1, 0), m: new THREE.Matrix4(), x: new THREE.Vector3(), y: new THREE.Vector3(), z: new THREE.Vector3() };
  v.limbs.forEach((L, i) => {
    const sg = i ? 1 : -1; T.a.set(sg * .4, .2, .06).applyQuaternion(v.g.quaternion).add(v.g.position); grasp(tu, sg, T.b);
    T.d.subVectors(T.b, T.a); const len = T.d.length() || 1; T.d.divideScalar(len); const fat = clamp(1.12 / Math.sqrt(Math.max(.6, len)), .7, 1.15);
    L.arm.visible = L.hand.visible = true; v.arms[i].visible = false; L.len = 0;
    L.arm.position.copy(T.a); L.arm.quaternion.setFromUnitVectors(T.down, T.d); L.arm.scale.set(fat, len, fat);
    // the palm lies on top, the fingers go in and down
    T.y.set(-tu.rim.nx, .35, -tu.rim.nz).normalize(); T.x.crossVectors(T.y, T.z.set(0, -1, 0)).normalize(); T.z.crossVectors(T.x, T.y); T.m.makeBasis(T.x, T.y, T.z);
    L.hand.position.copy(T.b); L.hand.quaternion.setFromRotationMatrix(T.m);
  });
}

// ── a cord ──────────────────────────────────────────────────────────────────
/** n + 1 points from a to b, hanging: `sag` metres of belly, and it lies on the water, never in it */
export function cord(a, b, sag, water, n, out) {
  for (let i = 0; i <= n; i++) {
    const k = i / n, p = out[i] ||= { x: 0, y: 0, z: 0 }; p.x = a.x + (b.x - a.x) * k; p.z = a.z + (b.z - a.z) * k; p.y = a.y + (b.y - a.y) * k - 4 * sag * k * (1 - k);
    if (sag > .02 && i && i < n) p.y = Math.max(p.y, Math.min(water.height(p.x, p.z) + .06, a.y + (b.y - a.y) * k));
  }
  return out;
}
/** how much it hangs: a lot on its way and with nobody pulling, nothing at all when it is tight */
export const belly = c => { const l = Math.max(.6, c.len); return c.phase === 'out' ? .05 * l : c.phase === 'back' ? .16 * l : (1 - Math.min(1, c.taut * 5)) * (.12 + .11 * l); };
