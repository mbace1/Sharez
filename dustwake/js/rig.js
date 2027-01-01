// rig.js: the drifter's body, one figure and one draw call. How he moves was recorded
// from people (motion.js); this file decides which of it he is doing and makes it true
// where he stands: a boot that is down stays where it came down, a hand goes to what it
// holds, he leans into his run and banks into a turn, his coat and scarf hang and blow,
// and he looks at what is hunting him. When the world hits hard enough the bones go to
// the physics (ragdoll) until he can stand up again.
//
//   pose(P, dt, a)   P is the player; called once per picture, not per step
//   drop(v, kick)    let go: ragdoll with a velocity       rise()  take the body back
//   act(name, o)     do one thing on top of the rest       flinch(x, z)  a blast over there
//
// He never moves the player: where he is and how fast is player.js, the same frame.

import * as THREE from 'three';
import { U } from './materials.js';
import { RAPIER, GROUPS } from './physics.js';
import { smooth, clamp, lerp, damp, wrapAngle } from './util.js';
import { Mix, CLIPS } from './motion.js';
import { build, surface, ALL, AT, ID as IX, LOOKS, LOOK } from './wardrobe.js';

const N = ALL.length, NB = 21, PARENT = ALL.map((b) => (b[1] ? IX[b[1]] : -1)), REST = AT;
const L1 = 0.425, L2 = 0.415, A1 = 0.265, A2 = 0.255, REACH = L1 + L2 - 0.004, TOE = REST[IX.toeL].clone().sub(REST[IX.footL]);
/** how far apart his boots come down, by how fast he goes. player.js counts the steps with it */
export const strideOf = (v, sneaking) => (sneaking ? 0.80 : 0.60 + 0.205 * clamp(v, 0, 6.6));

const V = () => new THREE.Vector3(), Qn = () => new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3(1, 1, 1), NIL = new THREE.Vector3(1e-4, 1e-4, 1e-4);
const t1 = V(), t2 = V(), t3 = V(), t4 = V(), t5 = V(), q1 = Qn(), q2 = Qn(), q3 = Qn(), m1 = new THREE.Matrix4(), bx = V(), by = V(), bz = V(), e1 = new THREE.Euler();
const frac = (x) => x - Math.floor(x), eu = (x, y, z) => q2.setFromEuler(e1.set(x, y, z, 'YXZ'));
/** a rotation whose down is d and whose front leans toward f */
function aimDown(d, f, out) { by.copy(d).negate().normalize(); bz.copy(f).addScaledVector(by, -f.dot(by)); if (bz.lengthSq() < 1e-6) bz.set(0, 0, 1); bz.normalize(); bx.crossVectors(by, bz); return out.setFromRotationMatrix(m1.makeBasis(bx, by, bz)); }

// what hangs: each chain swings from its first bone. pull: how much it wants its own shape, air: how much wind it catches,
// back: how far behind his middle each end of it has to stay, swing: how far each link may turn from the one above it
const HANG = [
  { b: ['tailL1', 'tailL2'], end: [0.15, 0.36, -0.22], air: 1.0, pull: 28, back: [-0.15, -0.17], leg: 'L', swing: [1.15, 0.55] }, { b: ['tailR1', 'tailR2'], end: [-0.15, 0.36, -0.22], air: 1.15, pull: 26, back: [-0.15, -0.17], leg: 'R', swing: [0.95, 0.5] },
  { b: ['scarfA1', 'scarfA2', 'scarfA3'], end: [0.045, 0.74, -0.13], air: 5.2, pull: 3, back: [-0.21, -0.32, -0.28], swing: [1.9, 0.75, 0.75] }, { b: ['scarfB1', 'scarfB2'], end: [-0.055, 0.98, -0.13], air: 5.6, pull: 3, back: [-0.21, -0.32], swing: [1.9, 0.75] },
  { b: ['bag'], end: [0.262, 0.86, 0.0], air: 0.1, pull: 170, back: [0.12], swing: [0.8] },
];

export function createRig({ G, scene, models, physics, world }) {
  const root = new THREE.Group(); root.name = 'drifter'; scene.add(root); root.matrixAutoUpdate = false;
  const bones = ALL.map((b) => { const o = new THREE.Bone(); o.name = b[0]; o.matrixAutoUpdate = false; o.matrixWorldAutoUpdate = false; return o; }); bones.forEach((b) => root.add(b));
  const skel = new THREE.Skeleton(bones, REST.map((r) => new THREE.Matrix4().makeTranslation(-r.x, -r.y, -r.z)));
  const flut = { value: new THREE.Vector2(0, 0) }, mat = surface(flut);
  const mesh = new THREE.SkinnedMesh(build(models, LOOKS[(G.level && G.level.look) || LOOK] || LOOKS[LOOK], !!(G.quality && G.quality.name === 'LOW')), mat); mesh.bind(skel, new THREE.Matrix4()); mesh.frustumCulled = false; mesh.castShadow = true; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; root.add(mesh); const meshes = [mesh];
  // seen from above, something the size of a hill can be in the way: where it covers him his shape shows through. Asked a metre nearer than he is, so that he never covers himself
  const shape = new THREE.SkinnedMesh(mesh.geometry, new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0, depthFunc: THREE.GreaterDepth, depthWrite: false, fog: false })); shape.bind(skel, new THREE.Matrix4()); shape.frustumCulled = false; shape.matrixAutoUpdate = false; shape.visible = false; shape.renderOrder = 9; root.add(shape);
  shape.material.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvec4 nearer = projectionMatrix * vec4(mvPosition.xyz + vec3(0.0, 0.0, 1.4), 1.0); gl_Position.z = nearer.z / nearer.w * gl_Position.w;'); };

  // the pose: a rotation and a place for every bone, in the world
  const R = ALL.map(Qn), T = ALL.map(V), M = new Mix(), FT = [];                         // M: how he stands, before the world has a say
  const was = { q: new Float32Array(NB * 4), h: new Float32Array(3), k: 0, rate: 8 };     // the pose he is coming out of
  for (let i = 0; i < 2; i++) FT.push({ at: V(), lock: V(), down: false, e: V(), step: -1, from: V(), gy: 0, gl: 0, asked: false, tilt: Qn(), c: V(), cy: 0, yaw: 0, slid: 0, out: false, till: 0, rel: 0 });
  const st = { crouch: 0, air: 0, hold: 0, aim: 0, gun: 0, land: 0, throwT: 0, climb: 0, sink: 0, idle: 0, turn: 0, lean: 0, bank: 0, lookY: 0, lookP: 0, fear: 0, scare: 0, pant: 0, flat: 0, push: 0, wipe: 0, duck: 0, dip: 0, peak: 0, yaw: 0, yawV: 0, glance: 0, still: 0, close: false, maw: 0, gone: false };
  const last = V(), vel = V(), vsm = V(), acc = V(), base = V(); let act = null, first = true, tstate = 'none';
  const child = (i, q) => { const p = PARENT[i]; T[i].copy(REST[i]).sub(REST[p]).applyQuaternion(R[p]).add(T[p]); R[i].copy(R[p]); if (q) R[i].multiply(q); return T[i]; };
  /** two bones from `a` to reach `to`, bending toward pole */
  function reach(a, b, end, to, pole, l1, l2) {
    const A = T[a]; t1.subVectors(to, A); let d = t1.length(); const mx = (l1 + l2) * 0.998; if (d > mx) d = mx; if (d < 0.08) d = 0.08; t1.normalize();
    const ca = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), sa = Math.sqrt(1 - ca * ca); t2.copy(pole).addScaledVector(t1, -pole.dot(t1)); if (t2.lengthSq() < 1e-5) t2.set(0, 0, 1); t2.normalize();
    t3.copy(t1).multiplyScalar(ca).addScaledVector(t2, sa); aimDown(t3, pole, R[a]); T[b].copy(A).addScaledVector(t3, l1);
    t4.copy(A).addScaledVector(t1, d).sub(T[b]).normalize(); aimDown(t4, pole, R[b]); T[end].copy(T[b]).addScaledVector(t4, l2);
  }
  const write = () => { for (let i = 0; i < N; i++) bones[i].matrixWorld.compose(T[i], R[i], st.gone && i !== IX.hat ? NIL : ONE); };
  const yq = Qn(), lq = Qn(), pole = V(), hand = V(), fwd = V(), dirv = V(), loc = ALL.map(Qn), mp = AT.map(V), mr = ALL.map(Qn);
  /** the clip's own idea of where everything is, him at 0, facing +z */
  function model() { for (let i = 0; i < NB; i++) { M.get(i, loc[i]); const p = PARENT[i]; if (p < 0) { mr[0].copy(loc[0]); mp[0].set(M.h[0], M.h[1] + REST[0].y, M.h[2]); } else { mr[i].copy(mr[p]).multiply(loc[i]); mp[i].copy(REST[i]).sub(REST[p]).applyQuaternion(mr[p]).add(mp[p]); } } }

  // ── the things he does once ── legs: whose his legs are while he does it: 'own' the walk's, 'clip' the act's
  const ACT = { skid: { legs: 'clip', in: 0.05, out: 0.22 }, land: { legs: 'own', in: 0.03, out: 0.2 }, crash: { legs: 'clip', in: 0.03, out: 0.3 }, roll: { legs: 'clip', in: 0.04, out: 0.2 }, stumble: { legs: 'own', upper: true, in: 0.07, out: 0.25 }, cower: { legs: 'own', in: 0.12, out: 0.4 }, risef: { legs: 'clip', in: 0.01, out: 0.25 }, riseb: { legs: 'clip', in: 0.01, out: 0.25 }, flail: { legs: 'own', upper: true, in: 0.1, out: 0.2 }, hit: { legs: 'own', upper: true, in: 0.03, out: 0.3 } };
  function begin(name, o = {}) { const d = ACT[name]; if (!d) return; if (act) from(9); act = { name, t: 0, len: CLIPS[name].secs, u0: 0, u1: 1, flip: false, k: 1, w: 0, ...d, ...o }; }
  const from = (rate) => { was.q.set(M.q); was.h.set(M.h); was.k = 1; was.rate = rate; };
  const legsClip = () => (act && act.legs === 'clip' ? act.w : 0);

  let rag = null;

  // ── the pieces of a pose ──
  const NOTHING = { state: 'none', d: 999, bearing: 0, hush: 0, t: 99, onYou: false }, IDQ = Qn(), AN = [V(), V()], LK = [0, 0];
  const land = () => G.land || world.land;
  /** how high the floor is under a boot */
  function ground(x, z, y) { const L = land(), h = world.footing(x, y + 0.6, z, y); return clamp(h, y - 0.42, y + 0.45); void L; }
  /** the boot lies the way the sand lies */
  function slope(F, P) { const L = land(); if (!L || !P.onSand) { F.tilt.set(0, 0, 0, 1); return; } const x = F.lock.x, z = F.lock.z; t1.set(L.height(x - 0.18, z) - L.height(x + 0.18, z), 0.36, L.height(x, z - 0.18) - L.height(x, z + 0.18)).normalize(); F.tilt.setFromUnitVectors(UP, t1); if (F.tilt.w < 0.94) F.tilt.slerp(IDQ, 0.4); }
  /** the ankle, from where the ball of the foot is; heel: how much further it is lifted */
  function leg(i, F, out, heel) { const Fq = R[IX[i ? 'footR' : 'footL']]; if (heel) { Fq.copy(F.tilt).multiply(lq).multiply(eu(heel, 0, 0)).multiply(mr[IX[i ? 'footR' : 'footL']]); } return out.copy(TOE).applyQuaternion(Fq).negate().add(F.at).setY(out.y + 0.03); }
  /** where his eyes go: [turn from his front, down] */
  function look(P, th, moving, v, dt) {
    const s = st, rel = wrapAngle(th.bearing - P.yaw); LK[0] = LK[1] = 0; if (P.gun || P.aim > 0.3 || P.mantle || P.held && P.held.carry && P.held.carry.mode === 'long') return LK;
    if (s.wipe > 0) { LK[0] = 0.5; LK[1] = 0.45; return LK; } if (s.pant > 0.3) { LK[1] = 0.1 + 0.25 * Math.sin(s.idle * 0.7); return LK; }
    if (th.state === 'tell' && th.d < 22) { LK[0] = clamp(rel, -0.5, 0.5) * 0.5; LK[1] = 0.62; return LK; }
    if (th.state === 'hunt' || th.state === 'up' || (th.state === 'curious' && th.d < 45)) {
      // over the nearer shoulder; and once he has chosen a shoulder he keeps to it
      if (Math.abs(rel) < 2.6 || !s.side) s.side = Math.sign(rel) || 1; const want = s.side * Math.min(1.75, Math.abs(rel)); s.glance += dt; const T = moving ? 2.5 - 0.7 * s.fear : 5, on = !moving || Math.abs(rel) < 0.8 ? s.glance % T < T * 0.86 : s.glance % T < 0.95; if (on && th.d < 70) { LK[0] = want; LK[1] = 0.10 - 0.1 * s.fear; return LK; } }
    if (!moving) { LK[0] = 0.55 * Math.sin(s.idle * 0.41) * smooth(0.1, 0.6, Math.sin(s.idle * 0.23) + 0.5); LK[1] = 0.05 * Math.sin(s.idle * 0.6); } else LK[0] = clamp(s.yawV * 0.10, -0.4, 0.4);
    return LK;
  }
  const sh3 = V(), CR = V();
  function arm(P, i, th, br, dt) {
    const s = st, S = i ? 'R' : 'L', side = i ? -1 : 1, cl = IX['cla' + S], ar = IX['arm' + S], fo = IX['fore' + S], ha = IX['hand' + S], f = s.fear * (1 - s.gun); void dt;
    // hunched: the shoulders come up round his ears
    child(cl, eu(0, 0, side * (0.10 * f + 0.10 * s.pant + br * 2)).multiply(q3.copy(loc[cl]))); child(ar, q3.copy(loc[ar])); child(fo, q3.copy(loc[fo])); child(ha, q3.copy(loc[ha]));
    const g = s.gun, h = P.held ? s.hold : 0, clo = s.climb > 0.02 && (s.mh || 0) > 0.6 ? s.climb * (1 - smooth(0.62, 0.9, s.mu || 0)) : 0, thr = i && s.throwT > 0 ? 1 : 0, am = s.aim * (1 - g), wp = s.wipe > 0 && i ? smooth(0, 0.3, s.wipe) * smooth(1.9, 1.6, s.wipe) : 0, dk = i ? 0 : smooth(0, 0.35, s.duck), pu = s.push * (1 - smooth(0.9, 1.5, Math.hypot(P.shoveAt.x - base.x, P.shoveAt.z - base.z))), pt = s.pant, sk = s.sink * smooth(0.3, 0.8, P.sink || 0);
    if (Math.max(g, h, clo, thr, am, wp, dk, pt, pu) < 0.01) return;
    const ch = R[IX.chest], sp = T[ar]; q1.copy(ch).invert(); const E = CR.copy(T[ha]).sub(sp).applyQuaternion(q1); let sx = E.x, sy = E.y, sz = E.z; const el = sh3.copy(T[fo]).sub(sp).applyQuaternion(q1); let px = el.x, py = el.y, pz = el.z - 0.02; const to = (x, y, z, k) => { sx = lerp(sx, x, k); sy = lerp(sy, y, k); sz = lerp(sz, z, k); }, bend = (x, y, z, k) => { px = lerp(px, x, k); py = lerp(py, y, k); pz = lerp(pz, z, k); };
    if (h > 0.01) { const c = P.held.carry || {}, m = c.mode; to((m === 'long' ? (i ? -0.02 : 0.02) : m === 'pole' ? side * 0.10 : side * (c.w || 0.24)) - side * 0.05, m === 'long' ? 0.02 : m === 'pole' ? (i ? -0.34 : -0.22) : c.over ? 0.40 : -0.16, m === 'long' ? (i ? 0.10 : 0.34) : m === 'pole' ? (i ? 0.02 : 0.36) : 0.34, h); bend(side * 0.55, -0.35, -0.8, h); }
    if (g > 0.01) { const up = 0.5 * Math.sin(P.lookPitch || 0) * -1; to(i ? 0.10 : -0.20, (i ? -0.12 : -0.05) + (i ? 0.2 : 0.5) * up, i ? 0.24 : 0.45, g); bend(side * 0.55, -0.45, -0.7, g); }
    if (am > 0.01) { if (i) to(-0.16, 0.30, -0.24, am); else to(0.02, 0.05, 0.46, am); bend(side * 0.55, -0.35, -1.0, am); }
    if (thr) { const q = 1 - s.throwT; to(lerp(-0.16, 0.18, q), lerp(0.30, -0.10, q), lerp(-0.2, 0.48, Math.sin(q * 1.9)), 1); bend(-0.55, -0.35, -0.8, 1); }
    if (wp > 0.01) { const w = Math.sin(s.idle * 9); to(0.30, -0.14 + 0.13 * w, 0.24, wp); bend(-0.6, -0.5, 0.1, wp); }                    // brushing the sand off his other sleeve
    if (dk > 0.01) { to(-0.14, 0.24, 0.32, dk); bend(0.7, 0.1, 0.3, dk); }
    if (sk > 0.01) { /* arms wide and flat: the clip has them */ }
    hand.set(sx, sy, sz).applyQuaternion(ch).add(sp);
    if (pt > 0.01) { const K = T[IX['shin' + S]]; t1.copy(K).addScaledVector(fwd, 0.06).setY(K.y + 0.12); hand.lerp(t1, pt); bend(side * 0.8, 0.1, -0.2, pt); }                                // hands on knees
    if (pu > 0.01) { t1.copy(P.shoveAt).addScaledVector(fwd, -0.05); t1.x += Math.cos(P.yaw) * side * 0.19; t1.z -= Math.sin(P.yaw) * side * 0.19; hand.lerp(t1, pu); bend(side * 0.9, -0.5, -0.4, pu); }                      // both palms flat on it
    if (clo > 0.01 && P.mantle) { const m = P.mantle, l = Math.hypot(m.x1 - m.x0, m.z1 - m.z0) || 1, dx = (m.x1 - m.x0) / l, dz = (m.z1 - m.z0) / l; t1.set(m.x1 - dx * 0.30 + dz * side * 0.21, m.y1 + 0.03, m.z1 - dz * 0.30 - dx * side * 0.21); hand.lerp(t1, clo); bend(side * 0.7, -0.4, -0.5, clo); }
    pole.set(px, py, pz).applyQuaternion(ch); reach(ar, fo, ha, hand, pole.clone(), A1, A2); R[ha].copy(R[fo]);
  }

  // ── what hangs from him ──
  const CH = HANG.map((c) => { const id = c.b.map((n) => IX[n]), pts = [...id.map((i) => REST[i]), new THREE.Vector3(...c.end)]; return { ...c, id, arm: c.b.map((_, j) => pts[j + 1].clone().sub(pts[j])), len: c.b.map((_, j) => pts[j + 1].distanceTo(pts[j])), p: c.b.map(V), o: c.b.map(V) }; });
  const pq = Qn(), pqi = Qn(), wind = V(), low = V(), ax = V(), sg = V();
  function hang(dt) {
    { const sp = Math.min(1, vsm.length() / 6.5), w = clamp(0.25 + 0.75 * sp + 0.8 * U.uGust.value, 0, 1.5); flut.value.set(w, (flut.value.y + dt * (4 + 13 * sp + 6 * U.uGust.value)) % 628.318); } const g = 0.4 + 2.6 * U.uGust.value, gu = 0.6 + 0.4 * Math.sin(st.idle * 2.1) + 0.25 * Math.sin(st.idle * 5.3); wind.set(U.uWindDir.value.x, 0, U.uWindDir.value.y).multiplyScalar((1.4 + 3.2 * g) * gu); const n = clamp(Math.ceil(dt / 0.018), 1, 3), h = Math.min(dt, 0.05) / n, fl = base.y + 0.03;
    for (const c of CH) {
      const f = c.id[0], par = PARENT[f]; child(f); pq.copy(R[par]); pqi.copy(pq).invert(); const A = T[f];
      for (let s_ = 0; s_ < n && h > 1e-5; s_++) { low.copy(A); for (let j = 0; j < c.id.length; j++) {
        const p = c.p[j], o = c.o[j]; t1.copy(p).sub(o).multiplyScalar(0.985); o.copy(p); t2.copy(t1).divideScalar(h);                       // how it moves
        t3.copy(wind).sub(t2).multiplyScalar(c.air * (1 + 0.5 * Math.sin(st.idle * (9 + j * 2.3) + j * 1.9 + c.air))); t3.y = t3.y * 0.6 - 15; t4.copy(c.arm[j]).applyQuaternion(pq).add(low).sub(p).multiplyScalar(c.pull); t3.add(t4); p.add(t1).addScaledVector(t3, h * h);
        // not through him: behind his back, and behind whichever leg is there
        t4.copy(p).sub(T[par]).applyQuaternion(pqi); let bk = c.back[j] - REST[par].z; if (c.leg) { const K = T[IX['shin' + c.leg]], L = T[IX['leg' + c.leg]], Fo = T[IX['foot' + c.leg]]; ax.copy(K).sub(T[par]).applyQuaternion(pqi); bk = Math.min(bk, j ? ax.z - 0.13 : (ax.z + ax.copy(L).sub(T[par]).applyQuaternion(pqi).z) * 0.5 - 0.13); if (j) { ax.copy(Fo).sub(T[par]).applyQuaternion(pqi); bk = Math.min(bk, ax.z * 0.35 + bk * 0.65); } }
        if (t4.z > bk) { t4.z = bk; p.copy(t4).applyQuaternion(pq).add(T[par]); }
        t4.copy(p).sub(low); const l = t4.length() || 1; t4.divideScalar(l);
        // and not further round than cloth goes
        if (j) ax.copy(sg); else ax.copy(c.arm[0]).applyQuaternion(pq).normalize(); const co = clamp(t4.dot(ax), -1, 1), mx = c.swing[j] * (1 - 0.65 * (rig.st.climb || 0)); if (co < Math.cos(mx)) { t4.addScaledVector(ax, -co); if (t4.lengthSq() < 1e-6) t4.copy(bz.set(0, 0, -1).applyQuaternion(pq)); t4.normalize().multiplyScalar(Math.sin(mx)).addScaledVector(ax, Math.cos(mx)); }
        sg.copy(t4); p.copy(low).addScaledVector(t4, c.len[j]); if (p.y < fl) p.y = fl; low.copy(p); } }
      low.copy(A); bz.set(0, 0, 1).applyQuaternion(pq); const fr = t5.copy(bz); for (let j = 0; j < c.id.length; j++) { const i = c.id[j]; T[i].copy(low); t3.copy(c.p[j]).sub(low); aimDown(t3, fr, R[i]); aimDown(c.arm[j], ax.set(0, 0, 1), q1); R[i].multiply(q1.invert()); low.addScaledVector(t3, c.len[j] / (t3.length() || 1)); }
    }
  }
  // the hat: a little late for everything, and it can come off
  const hat = { off: false, p: V(), v: V(), q: Qn(), w: V(), lie: 0, back: 0, sx: 0, sz: 0, vx: 0, vz: 0 };
  function hats(dt) {
    const i = IX.hat, H = hat; if (!H.off) {
      child(i); t1.copy(acc).applyQuaternion(q1.copy(R[IX.head]).invert()); const d = Math.min(dt, 0.04); H.vx += (-H.sx * 190 - H.vx * 15 + clamp(-t1.z, -40, 40) * 0.55 + clamp(t1.y, -60, 60) * 0.25) * d; H.vz += (-H.sz * 190 - H.vz * 15 + clamp(t1.x, -40, 40) * 0.5) * d; H.sx = clamp(H.sx + H.vx * d, -0.24, 0.24); H.sz = clamp(H.sz + H.vz * d, -0.2, 0.2); R[i].multiply(eu(H.sx, 0, H.sz));
      if (H.back > 0) { H.back = Math.max(0, H.back - dt * 2.6); const e = smooth(0, 1, H.back); T[i].lerp(H.p, e); T[i].y += 0.5 * Math.sin(e * Math.PI); R[i].slerp(H.q, e); } return; }
    // flying, then lying where it fell
    if (H.lie < 0.1) { H.v.y -= 11 * dt; t1.copy(wind).multiplyScalar(0.35).sub(H.v).multiplyScalar(1.3 * dt); H.v.add(t1); H.p.addScaledVector(H.v, dt); q1.setFromAxisAngle(t1.copy(H.w).normalize(), H.w.length() * dt); H.q.premultiply(q1); }
    const L = land(), gy = world.footing(H.p.x, Math.max(H.p.y, base.y) + 0.6, H.p.z, H.p.y - 1), fy = Math.max(gy, L ? L.height(H.p.x, H.p.z) : gy); if (H.p.y < fy + 0.045) { H.p.y = fy + 0.045; if (Math.abs(H.v.y) > 2) { H.v.y *= -0.25; H.v.x *= 0.5; H.v.z *= 0.5; H.w.multiplyScalar(0.4); } else H.lie += dt; const y0 = Math.atan2(2 * (H.q.w * H.q.y + H.q.x * H.q.z), 1 - 2 * (H.q.y * H.q.y + H.q.x * H.q.x)); q1.setFromAxisAngle(UP, y0).multiply(eu(0.10, 0, 0.07)); H.q.slerp(q1, damp(12, dt)); }
    T[i].copy(H.p); R[i].copy(H.q);
  }
  function hatOff(vx, vy, vz) { if (hat.off) return; hat.off = true; hat.lie = hat.back = 0; hat.p.copy(T[IX.hat]); hat.q.copy(R[IX.hat]); hat.v.set(vx, vy, vz); hat.w.set(3 + Math.random() * 3, 5, Math.random() * 4 - 2); }
  function hatOn() { if (!hat.off) return; hat.off = false; hat.back = 1; hat.sx = hat.sz = hat.vx = hat.vz = 0; }

  const rig = {
    root, bones, meshes, st, T, R, IX, get ragged() { return rag; }, get acting() { return act && act.name; }, feet: FT,
    /** hide him but keep his shadow: first person */
    /** how much of the light he keeps: a dark coat on dark ground, or with the sun behind it, is hard to find */
    lift(k) { mat.color.setScalar(k); },
    /** the view from above: he is drawn after the dust, so that no cloud buries him, and his shape shows through her */
    through(above, on, dt) { mat.transparent = above; mesh.renderOrder = above ? 8 : 0; const m = shape.material; m.opacity += ((on ? 0.85 : 0) - m.opacity) * Math.min(1, dt * 14); shape.visible = m.opacity > 0.02; },
    ghost(on) { mat.colorWrite = !on; mat.depthWrite = !on; },
    show(on) { root.visible = on; },
    bone(n) { return bones[IX[n]].matrixWorld; }, at(n) { return T[IX[n]]; }, act: begin,
    /** something went up over there: an arm across the face */
    flinch(x, z, k = 1) { st.duck = Math.max(st.duck, k); st.duckAt = Math.atan2(x - base.x, z - base.z); },

    pose(P, dt, a = 1) {
      const s = st, x = lerp(P.px, P.x, a), z = lerp(P.pz, P.z, a), k = (r) => damp(r, dt); let y = lerp(P.py, P.y, a) + P.sag; s.idle += dt;
      if (P.onSand && P.ground && world.land && world.land.swell) y += world.land.swell(x, z);
      if (first || Math.hypot(x - last.x, z - last.z) > 3 || Math.abs(y - last.y) > 5) { this.settle(x, y, z, P.yaw); }
      if (dt > 1e-5) { t1.set(x, y, z).sub(last).divideScalar(dt); if (t1.length() < 60) { acc.copy(t1).sub(vsm).multiplyScalar(k(18) / Math.max(dt, 0.004)); vsm.lerp(t1, k(18)); } } last.set(x, y, z); base.set(x, y, z);
      if (P.takenBy) { this.eaten(P.takenBy, dt); return; }
      if (rag) { this.follow(); hang(dt); hats(dt); write(); return; }
      const v = P.speed, onG = P.ground || !!P.ride, moving = v > 0.4 && P.ground && !P.ride, th = G.threat || NOTHING, vd = P.vel, md = v > 0.4 ? Math.atan2(vd.x, vd.z) : P.yaw;
      fwd.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)); yq.setFromAxisAngle(UP, P.yaw); vel.set(moving ? vd.x : 0, 0, moving ? vd.z : 0);
      if (dt > 1e-5) { s.yawV += (clamp(wrapAngle(P.yaw - s.yaw) / dt, -9, 9) - s.yawV) * k(10); s.yaw = P.yaw; }
      const ease = (n, to, r) => { s[n] += (to - s[n]) * k(r); };

      // ── how he is ──
      const armed = P.gun || P.aim > 0.3, near = smooth(46, 12, th.d), hunt = th.state === 'hunt' ? 0.75 * near : th.state === 'tell' || th.state === 'up' ? clamp(smooth(34, 10, th.d) + (th.onYou ? 0.6 : 0), 0, 1) : th.state === 'curious' ? 0.3 * near : 0;
      ease('fear', hunt, hunt > s.fear ? 6 : 1.4); s.scare = Math.max(s.fear, s.scare - dt * 0.13); s.still = moving ? 0 : s.still + dt; const hush = th.hush > 0.4 || (th.state === 'tell' && th.d < 26);
      ease('crouch', (P.sneaking && P.ground) || (P.ride && P.ride.worm) ? 1 : 0, 10); ease('air', onG || P.mantle ? 0 : 1, onG ? 18 : 13); ease('gun', P.gun ? 1 : 0, 12); ease('aim', P.aim > 0.3 ? 1 : 0, 14); ease('hold', P.held ? 1 : 0, 12); ease('climb', P.mantle ? 1 : 0, P.mantle ? 26 : 12); ease('sink', P.sink > 0.1 && P.alive ? 1 : !P.alive && P.cause === 'sand' ? 1 : 0, 6);
      s.land = Math.max(0, s.land - dt * 2.8); s.throwT = Math.max(0, s.throwT - dt * 3.2); s.duck = Math.max(0, s.duck - dt * 1.5); s.wipe = Math.max(0, s.wipe - dt);
      const flat = P.sneaking && P.ground && !moving && hush && !P.held && !P.gun && !P.ride && s.sink < 0.1; s.flat = clamp(s.flat + (flat ? dt * 2.4 : -dt * (moving ? 5 : 2.6)), 0, 1);
      const pant = !moving && s.still > 0.7 && P.ground && !P.onSand && s.scare > 0.35 && !hunt && !armed && !P.held && !P.sneaking && !act; ease('pant', pant ? 1 : 0, pant ? 3 : 9);
      // it came up beside him and missed
      if (th.state !== tstate) { if (th.state === 'up' && th.d < 9 && P.alive && P.ground) { s.close = true; if (v > 2.5) begin('stumble', { k: 0.9, flip: frac(P.phase / 2) > 0.5 }); else if (!P.held && !P.gun) begin('cower', { u1: 0.8, len: 1.5 }); if (G.sfx.gasp) G.sfx.gasp(1); } else if (s.close && th.state !== 'up') { s.close = false; if (!moving) s.wipe = 1.9; } tstate = th.state; }

      // ── in the air, and coming down ──
      if (!onG && !P.mantle) { if (!s.up) { s.up = true; s.peak = y; s.t0 = 0; s.hop = Math.hypot(vd.x, vd.z) < 2.2; s.flip = frac(P.phase / 2) > 0.5; from(12); } s.t0 = (s.t0 || 0) + dt; s.peak = Math.max(s.peak, y); }
      else if (s.up) { s.up = false; const fell = P.mantle ? 0 : s.peak - y; if (fell > 3) { if (v > 2.4 || Math.hypot(vd.x, vd.z) > 2.4) begin('roll', { len: 0.85, flip: s.flip }); else begin('crash', { len: 1.15 }); if (G.sfx.cloth) G.sfx.cloth(1); } else if (fell > 0.7 && v < 1.6) begin('land', { k: clamp(fell / 2, 0.35, 0.9), len: 0.55 }); else from(12); }
      if (P.skid > 0 && P.ground && !(act && (act.name === 'skid' || act.name === 'roll'))) begin('skid', { len: 0.72, flip: frac(P.phase / 2) > 0.5, k: clamp(P.skid, 0.4, 1) });

      // ── how he stands: one walk, or the mix of two ──
      const c = s.crouch, go = moving ? smooth(0.3, 1.0, v) : 0; let turn = moving ? wrapAngle(md - P.yaw) : 0, back = false; if (Math.abs(turn) > 1.8) { back = true; turn -= Math.sign(turn) * Math.PI; } ease('turn', turn, 12);
      const ph = (P.pphase !== undefined ? lerp(P.pphase, P.phase, a) : P.phase) / 2, u = frac(back ? -ph : ph), stride = strideOf(v, P.sneaking), wild = clamp(smooth(4.6, 6.3, v) * 0.42 + s.fear * 0.45 * smooth(3.5, 5, v), 0, 0.85), wJ = smooth(1.5, 2.9, v), wR = smooth(3.0, 4.9, v), live = hush && !moving ? 0.12 : 1; s.tick = (s.tick || 0) + dt * live;
      M.clear(); const up = go * (1 - c); M.add('walk', u, up * (1 - wJ)); M.add('jog', u, up * wJ * (1 - wR)); M.add('run', u, up * wR * (1 - wild)); M.add('panic', u, up * wR * wild); M.add('creep', u, go * c);
      const rest = 1 - go, w1 = rest * (1 - c), sc = clamp(s.scare * 1.3, 0, 1) * (1 - s.pant); M.add('idle', s.tick / CLIPS.idle.secs, w1 * (1 - sc)); M.add('wary', s.tick / CLIPS.wary.secs, w1 * sc); M.add('low', s.tick / CLIPS.low.secs, rest * c); M.done();
      const cyc = 2 * stride, sc_ = M.go > 0.05 ? clamp(cyc / (M.go / Math.max(0.05, go)), 0.45, 1.5) : 1;
      if (s.air > 0.01) { const vy = clamp(0.5 - P.vel.y / 15, 0, 1); M.over('hop', 0.32 + 0.45 * vy, s.hop ? s.air : 0, s.flip); if (!s.hop) { const o = s.flip ? 0.5 : 0; M.over('run', o + 0.375 + 0.115 * smooth(0.1, 1, vy), s.air); M.over('leap', 0.3 + 0.4 * vy, s.air * 0.30 * smooth(0.5, 0.95, vy), s.flip, true); }
        // too far down: arms and legs go everywhere
        const f = smooth(0.26, 0.5, s.t0 || 0) * smooth(-4.5, -8, P.vel.y); M.over('flail', s.idle / 1.05, f * s.air * 0.95); }
      ease('push', P.shoving > 0 && P.ground && !P.held && !armed ? 1 : 0, P.shoving > 0 ? 12 : 7); if (s.push > 0.01) M.over('push', s.idle / CLIPS.push.secs, s.push, false, true);
      if (s.climb > 0.01) { const m = P.mantle; if (m) { s.mu = clamp(m.t, 0, 1); s.mh = m.y1 - m.y0; } if (s.mh > 0.6) M.over('climb', 0.08 + 0.92 * s.mu, s.climb); }
      if (s.sink > 0.01) { M.over('swim', s.idle / 3.4, s.sink * 0.9); M.over('flail', s.idle / 1.1, s.sink * 0.55 * smooth(0.75, 0.25, P.sink), false, true); }
      if (act) { act.t += dt; const A = act, q = A.t / A.len, on = smooth(0, A.in, A.t) * (1 - smooth(A.len - A.out, A.len, A.t)); if (A.t >= A.len || (P.mantle && A.name !== 'stumble') || ((A.name === 'skid' || A.name === 'riseb' || A.name === 'risef' || A.name === 'crash' || A.name === 'cower' || A.name === 'land') && moving && v > (A.name === 'skid' ? 1.2 : 2.2) && !(P.skid > 0))) { from(9); act = null; } else { A.w = on * A.k; M.over(A.name, A.u0 + (A.u1 - A.u0) * q, A.w, A.flip, A.upper); } }
      if (s.flat > 0) M.over('flat', 1 - s.flat, smooth(0, 0.3, s.flat));
      if (was.k > 0.01) { M.toward(was.q, was.h, was.k); was.k *= Math.exp(-dt * was.rate); }
      model();

      // ── the boots ──
      const whole = 1 - Math.max(legsClip(), s.air, smooth(0, 0.2, s.flat), s.sink), free = whole < 0.5 || !!P.ride || !!P.mantle, ly = P.yaw + s.turn; lq.setFromAxisAngle(UP, ly); dirv.set(Math.sin(md), 0, Math.cos(md)); const cosy = Math.cos(ly), siny = Math.sin(ly); s.skate = 0;
      for (let i = 0; i < 2; i++) {
        const F = FT[i], S = i ? 'R' : 'L', tm = mp[IX['toe' + S]], zs = free ? 1 : lerp(1, sc_, go); const cx = tm.x, cz = tm.z * zs; F.c.set(x + cosy * cx + siny * cz, 0, z - siny * cx + cosy * cz); F.cy = Math.max(0, tm.y - 0.03);
        const old = t5.copy(F.at);
        if (free) { F.down = false; F.step = -1; if (!F.was) { F.e.subVectors(F.at, t1.copy(F.c).setY(y + F.cy)); F.was = true; } F.e.multiplyScalar(Math.exp(-dt * 13)); F.at.copy(F.c).setY(y + tm.y - 0.03).add(F.e); F.tilt.slerp(IDQ, k(10)); if (P.ground && F.at.y < y) F.at.y = y; }
        else if (moving) {
          const d = Math.min((i ? M.dr : M.dl) / Math.max(0.05, go) || 0.4, (P.sneaking ? 0.80 : 0.80) / cyc), rel0 = frac(u - (i ? 0.5 : 0)), rel = back ? frac(d - rel0) : rel0;
          // a boot leaves the ground when the clip says so, or sooner, when his leg will not reach it any more
          if (rel < F.rel - 0.25) F.till = 0; F.rel = rel; if (F.down && !F.till && (F.out || Math.hypot(F.lock.x - x, F.lock.z - z) > 0.95 - 4.8 * Math.max(0, y - F.gy))) F.till = Math.max(rel, 1e-3); const dd = F.till ? Math.min(d, F.till) : d;
          if (rel < dd) { if (!F.down) { F.down = true; F.lock.copy(F.at); F.gy = F.gl = ground(F.lock.x, F.lock.z, y); slope(F, P); F.asked = false; } }
          else if (F.down || F.step >= 0 || F.was) { F.down = false; F.step = -1; F.from.copy(F.at); F.asked = false; F.k0 = clamp((rel - dd) / (1 - dd), 0, 0.9); }
          if (F.down) { F.at.x = F.lock.x; F.at.z = F.lock.z; F.at.y += (F.gy - F.at.y) * k(30); }
          else { let q = clamp((rel - dd) / (1 - dd), 0, 1); const k0 = F.k0 || 0; q = clamp((q - k0) / Math.max(0.1, 1 - k0), 0, 1); const secs = (1 - rel) * cyc / Math.max(0.5, v), ahead = secs * v + 0.42 * d * cyc;
            // where it will come down, if he goes on as he is going
            t1.set(x + dirv.x * ahead + cosy * cx, 0, z + dirv.z * ahead - siny * cx); if (!F.asked && q > 0.45) { F.asked = true; F.gl = ground(t1.x, t1.z, y); }
            const w1 = 1 - smooth(0, 0.7, q), w2 = smooth(0.25, 1, q), g = lerp(F.gy, F.asked ? F.gl : y, smooth(0.35, 0.95, q)); t2.set(F.from.x - F.c.x, 0, F.from.z - F.c.z); F.at.x = lerp(F.c.x + t2.x * w1, t1.x, w2); F.at.z = lerp(F.c.z + t2.z * w1, t1.z, w2); const hy = Math.max(g, lerp(F.gy, y, 0.5) - 0.2) + F.cy * (1 - smooth(0.9, 1, q)) + (P.sneaking ? 0.05 : 0.03) * Math.sin(q * Math.PI); F.at.y = lerp(F.from.y, hy, smooth(0, 0.25, q)); F.tilt.slerp(IDQ, k(8)); }
          F.was = false;
        } else {                                                       // standing: a boot stays where it is until it has to step
          const O = FT[1 - i]; if (F.was || (!F.down && F.step < 0)) { F.was = false; F.step = 0; F.from.copy(F.at); F.down = false; F.asked = false; }
          if (F.down && O.step < 0 && Math.hypot(F.lock.x - F.c.x, F.lock.z - F.c.z) > 0.17) { F.down = false; F.step = 0; F.from.copy(F.at); F.asked = false; }
          if (F.step >= 0) { F.step += dt / 0.2; const q = Math.min(1, F.step), e = q * q * (3 - 2 * q); if (!F.asked) { F.asked = true; F.gl = ground(F.c.x, F.c.z, y); } F.at.x = lerp(F.from.x, F.c.x, e); F.at.z = lerp(F.from.z, F.c.z, e); F.at.y = lerp(F.from.y, F.gl, e) + 0.07 * Math.sin(q * Math.PI); if (q >= 1) { F.step = -1; F.down = true; F.lock.copy(F.at); F.gy = ground(F.lock.x, F.lock.z, y); slope(F, P); } }
          else { F.at.x = F.lock.x; F.at.z = F.lock.z; F.at.y += (F.gy - F.at.y) * k(30); }
        }
        F.slid = F.down && dt > 1e-5 ? Math.hypot(F.at.x - old.x, F.at.z - old.z) / dt : 0; F.yaw = ly;
      }

      // ── the trunk: leaning, turning, looking ──
      const lat = clamp(-v * s.yawV * 0.028, -0.30, 0.30), al = clamp((acc.x * dirv.x + acc.z * dirv.z) * (moving ? 1 : 0), -30, 30); ease('bank', moving ? lat : 0, 9); ease('lean', moving ? clamp(al * 0.011, -0.22, 0.30) + 0.05 * smooth(3, 6, v) + 0.30 * s.push : 0.30 * s.push, 10);
      const run = clamp(v / 6.2, 0, 1), sag = 0.16 * s.land + 0.10 * s.pant + 0.05 * s.fear * (moving ? 1 : 0.6) + 0.07 * s.push;
      // hips: the clip's, over where he is; then as low as the longer leg asks
      const hp = T[0], hz = mp[0].z * (free ? 1 : 0.6); hp.set(x + cosy * mp[0].x + siny * hz, y + mp[0].y - sag - (P.sink || 0) * 0.9 - s.climb * (s.mh > 0.6 ? 0 : 0.12), z - siny * mp[0].x + cosy * hz);
      q3.setFromAxisAngle(t1.set(Math.cos(P.yaw), 0, -Math.sin(P.yaw)), s.lean).multiply(q1.setFromAxisAngle(fwd, s.bank)); if (!free) { t1.copy(hp).sub(base).applyQuaternion(q3); hp.copy(base).add(t1); }
      q1.setFromAxisAngle(UP, P.yaw + s.turn * 0.7); R[0].copy(q3).multiply(q1).multiply(loc[0]);
      const ank = AN; let need = 0;
      for (let i = 0; i < 2; i++) { const F = FT[i], S = i ? 'R' : 'L', Fq = R[IX['foot' + S]]; Fq.copy(F.tilt).multiply(lq).multiply(mr[IX['foot' + S]]); leg(i, F, ank[i], 0); T[IX['leg' + S]].copy(REST[IX['leg' + S]]).sub(REST[0]).applyQuaternion(R[0]).add(hp);
        if (!free) { const J = T[IX['leg' + S]]; for (let e = 1; e < 7 && ank[i].distanceTo(J) > REACH; e++) leg(i, F, ank[i], e * 0.18); const h = Math.hypot(ank[i].x - J.x, ank[i].z - J.z), can = Math.sqrt(Math.max(0.02, REACH * REACH - h * h)); need = Math.max(need, J.y - ank[i].y - can); } }
      for (let i = 0; i < 2; i++) FT[i].out = false; s.dip += (clamp(need, 0, moving ? 0.07 + 0.10 * c : 0.34) - s.dip) * k(need > s.dip ? 40 : 12); if (!free) hp.y -= s.dip;
      // where he looks
      const T0 = look(P, th, moving, v, dt); ease('lookY', T0[0], 7); ease('lookP', T0[1], 7);
      const aimT = 0.55 * s.aim * (1 - s.gun) - 0.95 * (s.throwT > 0 ? Math.sin(s.throwT * Math.PI) : 0) - 0.42 * s.gun, still = 1 - Math.max(legsClip(), smooth(0, 0.3, s.flat)), f = s.fear * still, br = Math.sin(s.idle * (1.7 + 3.4 * s.scare)) * (0.010 + 0.022 * s.scare) * live * (moving ? 0.3 : 1), pt = s.pant, wob = moving ? s.fear * run * (Math.sin(s.idle * 7.3) * 0.07 + Math.sin(s.idle * 4.1) * 0.06) : 0, ly_ = s.lookY * still, un = -s.turn * 0.7;
      const damping = 1 - 0.75 * s.gun - 0.4 * s.aim, tr = (i, ex, ey, ez) => { q3.copy(IDQ).slerp(loc[i], damping); child(i, eu(ex, ey, ez).multiply(q3)); };
      tr(1, 0.05 * f + 0.55 * pt + br, un * 0.5 + aimT * 0.4 + ly_ * 0.14 + wob, 0); tr(2, 0.10 * f + 0.42 * pt + br - 0.04 * s.gun, un * 0.5 + aimT * 0.6 + ly_ * 0.24, wob * 0.6);
      const lp = (P.lookPitch || 0) * 0.5; tr(3, -0.05 * f - 0.25 * pt - s.lean * 0.4 + lp * 0.4, ly_ * 0.28 - aimT * 0.5, -s.bank * 0.5); tr(4, 0.02 * f - 0.25 * pt + s.lookP * still - s.lean * 0.4 + lp * 0.6 + 0.10 * s.crouch * 0, ly_ * 0.34 - aimT * 0.5, 0);
      // the arms: the clip's, or to what he holds
      for (let i = 0; i < 2; i++) arm(P, i, th, br, dt);
      for (let i = 0; i < 2; i++) { const S = i ? 'R' : 'L', L = IX['leg' + S], sh = IX['shin' + S], ft = IX['foot' + S], F = FT[i], Fq = q3.copy(R[ft]);
        child(L); t1.copy(mp[sh]).sub(t2.copy(mp[L]).add(mp[ft]).multiplyScalar(0.5)); t1.z += 0.10; pole.copy(t1).applyQuaternion(lq); if (free && legsClip() > 0.5) pole.copy(t1.setZ(t1.z - 0.1)).applyQuaternion(lq); const A = ank[i]; if (!free) { hand.copy(A); } else hand.copy(A); reach(L, sh, ft, hand, pole.clone(), L1, L2); if (F.down && moving && !free) F.out = T[ft].distanceTo(hand) > 0.012; R[ft].copy(Fq); const to = IX['toe' + S]; child(to, loc[to]); if (F.down) R[to].copy(F.tilt).multiply(lq); }
      hang(dt); hats(dt); write();
    },

    /** hand the bones to the physics */
    drop(v, kick = 6, at = null) {
      if (rag) return; const C = RAPIER.ColliderDesc, parts = [
        ['hips', null, C.capsule(0.07, 0.13), 0, 0, 0, 14], ['chest', 'hips', C.capsule(0.11, 0.16), 0, 0.04, 0.02, 20], ['head', 'chest', C.ball(0.13), 0, 0.10, 0, 5],
        ['armL', 'chest', C.capsule(0.09, 0.055), 0, -0.13, 0, 2.6], ['foreL', 'armL', C.capsule(0.10, 0.045), 0, -0.15, 0, 2], ['armR', 'chest', C.capsule(0.09, 0.055), 0, -0.13, 0, 2.6], ['foreR', 'armR', C.capsule(0.10, 0.045), 0, -0.15, 0, 2],
        ['legL', 'hips', C.capsule(0.14, 0.08), 0, -0.21, 0, 8], ['shinL', 'legL', C.capsule(0.15, 0.065), 0, -0.24, 0, 5], ['legR', 'hips', C.capsule(0.14, 0.08), 0, -0.21, 0, 8], ['shinR', 'legR', C.capsule(0.15, 0.065), 0, -0.24, 0, 5]];
      const by_ = {}; rag = { parts: [], joints: [], t: 0 };
      for (const [n, par, desc, ox, oy, oz, mass] of parts) {
        const i = IX[n], q = R[i], p = t1.set(ox, oy, oz).applyQuaternion(q).add(T[i]);
        const th = physics.thing({ shapes: [desc], obj: null, x: p.x, y: p.y, z: p.z, q: { x: q.x, y: q.y, z: q.z, w: q.w }, mass, friction: 0.9, bounce: 0.05, linDamp: 0.15, angDamp: 2.4, group: GROUPS.RAG, kind: 'rag', surface: 'cloth', noise: 0.5 });
        th.body.setLinvel({ x: v.x + (Math.random() - 0.5) * 1.5, y: v.y, z: v.z + (Math.random() - 0.5) * 1.5 }, true); th.body.setAngvel({ x: (Math.random() - 0.5) * kick, y: (Math.random() - 0.5) * kick, z: (Math.random() - 0.5) * kick }, true); th.v = { ...v };
        by_[n] = { n, i, th, o: new THREE.Vector3(ox, oy, oz) }; rag.parts.push(by_[n]);
        if (par) { const a = by_[par], j = T[i]; const la = t2.copy(j).sub(t3.set(a.th.p.x, a.th.p.y, a.th.p.z)).applyQuaternion(q1.copy(a.th.q).invert()); rag.joints.push(physics.joint(RAPIER.JointData.spherical({ x: la.x, y: la.y, z: la.z }, { x: -ox, y: -oy, z: -oz }), a.th.body, th.body)); }
      }
      rag.by = by_; act = null; st.gone = false; if (Math.hypot(v.x, v.y, v.z) > 6.5) hatOff(v.x * 0.7, v.y * 0.6 + 3.2, v.z * 0.7); return rag;
    },
    follow() {
      const by_ = rag.by;
      const set = (n) => { const b = by_[n]; q1.set(b.th.q.x, b.th.q.y, b.th.q.z, b.th.q.w); R[b.i].copy(q1); T[b.i].copy(b.o).negate().applyQuaternion(q1).add(t4.set(b.th.p.x, b.th.p.y, b.th.p.z)); };
      set('hips'); set('chest'); child(IX.spine); R[IX.spine].copy(R[0]).slerp(R[IX.chest], 0.5); set('head'); child(IX.neck); R[IX.neck].copy(R[IX.chest]).slerp(R[IX.head], 0.5);
      for (const S of ['L', 'R']) { child(IX['cla' + S]); for (const n of ['arm', 'fore', 'leg', 'shin']) set(n + S); child(IX['hand' + S]); child(IX['foot' + S]); child(IX['toe' + S]); }
      base.y = Math.min(base.y, T[0].y);
    },
    /** where the body lies */
    /** where his head is, whatever is moving him */
    headAt(out) { if (rag) this.follow(); return out.copy(T[IX.head]); },
    middle(out) { const p = rag ? rag.by.hips.th.p : T[0]; return out.set(p.x, p.y, p.z); },
    velocity() { return rag ? rag.by.hips.th.v : { x: 0, y: 0, z: 0 }; },
    push(ix, iy, iz) { if (rag) for (const p of rag.parts) p.th.push(ix * p.th.mass, iy * p.th.mass, iz * p.th.mass); },
    /** which way he will be facing when he is up: the way his head lies if he is on his face, the other way if he is on his back */
    facing() { if (!rag) return null; this.follow(); const up = t1.set(0, 0, 1).applyQuaternion(R[0]).y > 0; t1.copy(T[IX.chest]).sub(T[0]).setY(0); if (t1.length() < 0.06) return null; return up ? Math.atan2(-t1.x, -t1.z) : Math.atan2(t1.x, t1.z); },
    /** up again, out of whatever heap he lay in: onto his hands if he lay on his face, off his back if he did not */
    rise(P) {
      if (!rag) return; this.follow(); const up = t1.set(0, 0, 1).applyQuaternion(R[0]).y > 0;
      if (P) { q1.setFromAxisAngle(UP, -P.yaw); was.h[0] = 0; was.h[1] = T[0].y - P.y - REST[0].y; was.h[2] = 0; for (let i = 0; i < NB; i++) { q2.copy(i ? R[PARENT[i]] : IDQ).invert().multiply(R[i]); if (!i) q2.premultiply(q1); was.q.set([q2.x, q2.y, q2.z, q2.w], i * 4); } }
      for (const j of rag.joints) physics.unjoint(j); for (const p of rag.parts) p.th.remove(); rag = null; act = null; st.up = false; last.set(P ? P.x : last.x, P ? P.y : last.y, P ? P.z : last.z); if (P) { begin(up ? 'riseb' : 'risef'); was.k = 1; was.rate = 7; for (const F of FT) { F.was = true; F.down = false; F.e.set(0, 0, 0); } } hatOn();
    },
    /** put down somewhere: nothing swings, nothing is remembered */
    settle(x, y, z, yaw) {
      first = false; last.set(x, y, z); base.copy(last); vsm.set(0, 0, 0); acc.set(0, 0, 0); act = null; was.k = 0; st.yaw = yaw; st.yawV = 0; st.gone = false; st.maw = 0; st.up = false; st.air = st.climb = st.flat = st.sink = 0; st.scare = st.fear = 0; st.wipe = 0; st.still = 0; tstate = 'none'; hat.off = false; hat.back = 0;
      FT.forEach((F, i) => { const k = i ? -0.11 : 0.11; F.at.set(x + Math.cos(yaw) * k, y, z - Math.sin(yaw) * k); F.lock.copy(F.at); F.gy = F.gl = y; F.down = true; F.step = -1; F.was = false; F.tilt.set(0, 0, 0, 1); });
      q1.setFromAxisAngle(UP, yaw); for (const c of CH) c.p.forEach((p, j) => { p.copy(j < c.id.length - 1 ? REST[c.id[j + 1]] : t1.set(...c.end)).applyQuaternion(q1).add(last); c.o[j].copy(p); });
    },
    /** in its mouth: braced across it, then down */
    eaten(w, dt) {
      const s = st; if (!s.maw) { from(8); hatOff((Math.random() - 0.5) * 5, 8, (Math.random() - 0.5) * 5); act = null; } s.maw += dt; const t = s.maw, size = w.size || 1; if (w.maw) w.maw(t2, q3); else { w.at(0, t2); q3.set(0, 0, 0, 1); }
      const up = t3.set(0, 1, 0).applyQuaternion(q3), in_ = 0.35 + 0.25 * Math.sin(t * 13) - 3.2 * smooth(1.05, 1.75, t) * size; ax.copy(t2).addScaledVector(up, in_); t1.copy(ax).sub(T[0]); hand.copy(T[0]).lerp(ax, smooth(0, 0.22, t));
      M.clear().add('swim', t / 1.2, 1).done(); M.over('flail', t / 0.8, 0.55); if (was.k > 0.01) { M.toward(was.q, was.h, was.k); was.k *= Math.exp(-dt * 8); } model(); pq.copy(q3).multiply(q1.setFromAxisAngle(UP, (s.yaw || 0) + Math.sin(t * 6) * 0.35)); R[0].copy(pq).multiply(eu(0.15 * Math.sin(t * 11), 0, 0.2 * Math.sin(t * 8))); T[0].copy(hand);
      for (let i = 1; i < NB; i++) child(i, loc[i]); const o1 = V(), o2 = V();
      for (let i = 0; i < 2; i++) { const S = i ? 'R' : 'L', side = i ? -1 : 1, kick = Math.sin(t * 17 + i * Math.PI);
        t4.set(side * (0.12 + 0.05 * kick), -0.46 + 0.16 * kick, 0.42 + 0.22 * kick).applyQuaternion(pq).add(T[IX['leg' + S]]); o1.copy(t4); o2.set(side * 0.5, 0.3, 1).applyQuaternion(pq); reach(IX['leg' + S], IX['shin' + S], IX['foot' + S], o1, o2, L1, L2); child(IX['toe' + S]); R[IX['foot' + S]].copy(R[IX['shin' + S]]).multiply(eu(0.5 * kick, 0, 0));
        // his hands on its lips, holding it open
        t4.set(side * 0.50, 0.16 + 0.04 * Math.sin(t * 23 + i), 0.05).applyQuaternion(pq).add(T[IX['arm' + S]]); o1.copy(t4); o2.set(side * 0.3, -0.9, -0.3).applyQuaternion(pq); reach(IX['arm' + S], IX['fore' + S], IX['hand' + S], o1, o2, A1, A2); R[IX['hand' + S]].copy(R[IX['fore' + S]]); }
      base.y = -1e3; hang(dt); base.copy(last); hats(dt); s.gone = t > 1.7; write();
    },
    dispose() { if (rag) this.rise(); scene.remove(root); mesh.geometry.dispose(); mat.dispose(); shape.material.dispose(); skel.dispose(); },
  };
  return rig;
}
