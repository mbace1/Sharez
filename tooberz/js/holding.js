// HOLDING ON, as drawn: the arm that stretches like elastic, and the lens that makes room for two.
// It reads sim.scuffle's grips and never writes to them. The camera half has no three.js in it,
// because the flat renderer uses it too.

const EASE = .25, BACK = 1.8, UP = .5, SLIDE = 1 / 3;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

/** whoever is on the other end of this rider's arm */
export const friend = tu => tu.grip?.other || tu.grippedBy || null;

// ONE PLAYER, IN A GRIP: further back, higher, and slid a third of the way over so both are in the
// picture. Position only: "pull away from them" has to mean the same thing the whole time you do it,
// so nothing here can turn the lens, and `hold` tells the chase not to either.
export function room(v, tu, dt) {
  const r = v.room ||= { t: 0, k: 0, x: 0, z: 0, back: 0, up: 0, hold: false }, o = v.sim.scuffle && friend(tu);
  if (r.of !== v.sim) { r.of = v.sim; r.t = r.k = r.x = r.z = r.back = r.up = 0; }
  r.hold = !!o; r.t = clamp(r.t + (o ? dt : -dt) / EASE, 0, 1);
  if (o) {
    const p = tu.rider.translation(), q = o.rider.translation(), s = r.k ? 1 - Math.exp(-dt * 9) : 1;
    r.wx = (r.k ? r.wx : 0) + ((q.x - p.x) * SLIDE - (r.k ? r.wx : 0)) * s; r.wz = (r.k ? r.wz : 0) + ((q.z - p.z) * SLIDE - (r.k ? r.wz : 0)) * s;
  }
  r.k = r.t * r.t * (3 - 2 * r.t);
  r.x = r.k ? r.wx * r.k : 0; r.z = r.k ? r.wz * r.k : 0; r.back = BACK * r.k; r.up = UP * r.k;
  return r;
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
export function hold(THREE, v, tu, dt) {
  const L = v.limb; if (!L) return;
  const o = friend(tu), on = !!o; L.arm.visible = L.hand.visible = on; v.arms[0].visible = !on;
  if (!on) { L.len = 0; L.vel = 0; return; }
  const T = L.tmp ||= { a: new THREE.Vector3(), b: new THREE.Vector3(), d: new THREE.Vector3(), down: new THREE.Vector3(0, -1, 0) };
  const p = tu.rider.translation(), q = o.rider.translation(), s = Math.hypot(q.x - p.x, q.z - p.z) || 1, mine = !!tu.grip;
  // out of the shoulder on their side, so no arm crosses its own face
  T.a.set(.44, .26, 0).applyQuaternion(v.g.quaternion); if (T.a.x * (q.x - p.x) + T.a.z * (q.z - p.z) < 0) T.a.set(-.44, .26, 0).applyQuaternion(v.g.quaternion);
  T.a.add(v.g.position);
  T.b.set(q.x - (q.x - p.x) / s * .36, q.y + .3, q.z - (q.z - p.z) / s * .36);
  if (!mine) T.b.lerp(T.a, .5);                                                 // the one who is held has you by the wrist
  T.d.subVectors(T.b, T.a); const full = T.d.length() || 1; T.d.divideScalar(full);
  if (!L.len) L.len = Math.min(.55, full);
  // it shoots out, goes a little too far, and twangs
  const h = Math.min(dt, .05); L.vel += ((full - L.len) * 420 - L.vel * 22) * h; L.len = Math.max(.3, L.len + L.vel * h);
  const len = L.len, fat = clamp(1.12 / Math.sqrt(Math.max(.6, len)), .62, 1.15);
  L.arm.position.copy(T.a); L.arm.quaternion.setFromUnitVectors(T.down, T.d); L.arm.scale.set(fat, len, fat);
  L.hand.position.copy(T.a).addScaledVector(T.d, len); L.hand.quaternion.copy(L.arm.quaternion);
}
