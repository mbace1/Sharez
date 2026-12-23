// rig.js — the drifter's body. The model leaves Sculta as separate clothes; here
// they become one skinned figure on eighteen bones. Nothing is keyframed: feet are
// planted with a two-bone solve on whatever is under them, hands go to whatever
// they hold, and when the world hits hard enough the bones are handed over to the
// physics (ragdoll) until he can stand up again.
//
//   pose(P, dt)    P is the player; called once per picture, not per step
//   drop(v, kick)  let go: ragdoll with a velocity       rise()  take the body back

import * as THREE from 'three';
import { mergeGeometries } from '../vendor/three/examples/jsm/utils/BufferGeometryUtils.js';
import { dress } from './materials.js';
import { RAPIER, GROUPS } from './physics.js';
import { smooth, clamp, lerp, damp } from './util.js';

const BONES = [
  ['hips', null, 0, 0.97, 0], ['spine', 'hips', 0, 1.10, 0], ['chest', 'spine', 0, 1.28, 0], ['neck', 'chest', 0, 1.52, 0], ['head', 'neck', 0, 1.60, 0],
  ['armL', 'chest', 0.236, 1.43, 0], ['foreL', 'armL', 0.244, 1.17, 0], ['handL', 'foreL', 0.244, 0.92, 0],
  ['armR', 'chest', -0.236, 1.43, 0], ['foreR', 'armR', -0.244, 1.17, 0], ['handR', 'foreR', -0.244, 0.92, 0],
  ['legL', 'hips', 0.104, 0.93, 0], ['shinL', 'legL', 0.104, 0.505, 0], ['footL', 'shinL', 0.104, 0.09, 0],
  ['legR', 'hips', -0.104, 0.93, 0], ['shinR', 'legR', -0.104, 0.505, 0], ['footR', 'shinR', -0.104, 0.09, 0],
];
const IX = Object.fromEntries(BONES.map((b, i) => [b[0], i])), REST = BONES.map((b) => new THREE.Vector3(b[2], b[3], b[4])), PARENT = BONES.map((b) => (b[1] ? IX[b[1]] : -1));
const L1 = 0.425, L2 = 0.415, A1 = 0.26, A2 = 0.25;

// which bones move a point of each part: returns [[bone, weight], ...]
const mix2 = (a, b, k) => (k <= 0 ? [[a, 1]] : k >= 1 ? [[b, 1]] : [[a, 1 - k], [b, k]]);
const trunk = (y) => (y < 1.12 ? mix2('hips', 'spine', smooth(0.99, 1.12, y)) : mix2('spine', 'chest', smooth(1.14, 1.32, y)));
const WEIGHT = {
  leg: (s) => (x, y) => (y > 0.70 ? mix2('leg' + s, 'hips', smooth(0.86, 1.0, y) * 0.75) : mix2('shin' + s, 'leg' + s, smooth(0.445, 0.565, y))),
  seat: () => (x, y) => { const k = smooth(0.96, 0.85, y) * 0.55; return [['hips', 1 - k], [x > 0 ? 'legL' : 'legR', k]]; },
  boot: (s) => (x, y) => mix2('foot' + s, 'shin' + s, smooth(0.09, 0.17, y)),
  sleeve: (s) => (x, y) => (y > 1.30 ? mix2('arm' + s, 'chest', smooth(1.44, 1.52, y) * 0.5) : mix2('fore' + s, 'arm' + s, smooth(1.115, 1.235, y))),
  glove: (s) => (x, y) => mix2('hand' + s, 'fore' + s, smooth(0.90, 0.95, y)),
  head: () => (x, y) => mix2('neck', 'head', smooth(1.53, 1.61, y)), hat: () => () => [['head', 1]],
  trunk: () => (x, y) => trunk(y), chest: () => () => [['chest', 1]], hips: () => () => [['hips', 1]],
};
const PARTS = { leg_l: ['leg', 'L'], leg_r: ['leg', 'R'], seat: ['seat'], belt: ['hips'], boot_l: ['boot', 'L'], boot_r: ['boot', 'R'], jacket: ['trunk'], shirt: ['trunk'], bandana: ['chest'], sleeve_l: ['sleeve', 'L'], sleeve_r: ['sleeve', 'R'], glove_l: ['glove', 'L'], glove_r: ['glove', 'R'], head: ['head'], eyes: ['hat'], hair: ['hat'], hat: ['hat'], hatband: ['hat'], pack: ['chest'], bedroll: ['chest'], straps: ['trunk'] };
const FACE = new Set(['head', 'eyes', 'hair']);

const V = () => new THREE.Vector3(), Qn = () => new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3(1, 1, 1);
const t1 = V(), t2 = V(), t3 = V(), t4 = V(), q1 = Qn(), q2 = Qn(), m1 = new THREE.Matrix4(), bx = V(), by = V(), bz = V();
/** a rotation whose down is d and whose front leans toward f */
function aimDown(d, f, out) { by.copy(d).negate().normalize(); bz.copy(f).addScaledVector(by, -f.dot(by)); if (bz.lengthSq() < 1e-6) bz.set(0, 0, 1); bz.normalize(); bx.crossVectors(by, bz); return out.setFromRotationMatrix(m1.makeBasis(bx, by, bz)); }

export function createRig({ G, scene, models, physics, world }) {
  const clothes = [], face = [];
  models.out.hero.updateMatrixWorld(true);
  for (const [name, [kind, side]] of Object.entries(PARTS)) {
    const src = models.get('hero', name), g = src.geometry.clone().applyMatrix4(src.matrixWorld), p = g.attributes.position, n = p.count, w = WEIGHT[kind](side), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), col = new Float32Array(n * 3), c = src.material.color, vc = g.attributes.color;
    for (let i = 0; i < n; i++) { w(p.getX(i), p.getY(i)).forEach(([b, k], j) => { si[i * 4 + j] = IX[b]; sw[i * 4 + j] = k; }); col[i * 3] = c.r * (vc ? vc.getX(i) : 1); col[i * 3 + 1] = c.g * (vc ? vc.getY(i) : 1); col[i * 3 + 2] = c.b * (vc ? vc.getZ(i) : 1); }
    for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal') g.deleteAttribute(a);
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    (FACE.has(name) ? face : clothes).push(g.index ? g.toNonIndexed() : g);
  }
  const root = new THREE.Group(); root.name = 'drifter'; scene.add(root);
  const bones = BONES.map((b) => { const o = new THREE.Bone(); o.name = b[0]; o.matrixAutoUpdate = false; o.matrixWorldAutoUpdate = false; return o; });
  bones.forEach((b) => root.add(b));
  const inv = REST.map((r) => new THREE.Matrix4().makeTranslation(-r.x, -r.y, -r.z)), skel = new THREE.Skeleton(bones, inv);
  const mc = dress(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), { kind: 'cloth', foot: 0.10, dust: 0.3, key: 'hero' }), mf = dress(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 }), { foot: 0, dust: 0, key: 'face' });
  const meshes = [[clothes, mc], [face, mf]].map(([gs, m]) => { const s = new THREE.SkinnedMesh(mergeGeometries(gs), m); s.bind(skel, new THREE.Matrix4()); s.frustumCulled = false; s.castShadow = true; s.receiveShadow = true; s.matrixAutoUpdate = false; root.add(s); return s; });
  root.matrixAutoUpdate = false;

  // the pose: a rotation and a place for every bone, in the world
  const R = BONES.map(Qn), T = BONES.map(V);
  const st = { phase: 0, crouch: 0, lean: 0, air: 0, hold: 0, aim: 0, gun: 0, yaw: 0, bob: 0, idle: 0, land: 0, plant: [V(), V()], twist: 0, hipY: 0, climb: 0, sink: 0, throwT: 0, wob: 0 };
  const child = (n, q) => { const i = IX[n], p = PARENT[i]; T[i].copy(REST[i]).sub(REST[p]).applyQuaternion(R[p]).add(T[p]); if (q) R[i].copy(R[p]).multiply(q); else R[i].copy(R[p]); return T[i]; };
  const eu = (x, y, z) => q2.setFromEuler(e1.set(x, y, z, 'YXZ')), e1 = new THREE.Euler();
  /** two bones from `a` to reach `to`, bending toward pole */
  function reach(a, b, end, to, pole, l1, l2, twist = 0) {
    const A = T[IX[a]]; t1.subVectors(to, A); let d = t1.length(); const mx = (l1 + l2) * 0.998; if (d > mx) d = mx; if (d < 0.08) d = 0.08; t1.normalize();
    const ca = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), sa = Math.sqrt(1 - ca * ca); t2.copy(pole).addScaledVector(t1, -pole.dot(t1)); if (t2.lengthSq() < 1e-5) t2.set(0, 0, 1); t2.normalize();
    t3.copy(t1).multiplyScalar(ca).addScaledVector(t2, sa);                 // toward the knee or the elbow
    aimDown(t3, pole, R[IX[a]]); T[IX[b]].copy(A).addScaledVector(t3, l1);
    t4.copy(A).addScaledVector(t1, d).sub(T[IX[b]]).normalize(); aimDown(t4, pole, R[IX[b]]); T[IX[end]].copy(T[IX[b]]).addScaledVector(t4, l2);
    if (twist) R[IX[b]].multiply(q1.setFromAxisAngle(UP, twist));
  }
  const write = () => { for (let i = 0; i < bones.length; i++) bones[i].matrixWorld.compose(T[i], R[i], ONE); };
  const fwd = V(), right = V(), foot = V(), hand = V(), pole = V(), nrm = V(), yq = Qn();

  let rag = null;
  const rig = {
    root, bones, meshes, st, T, R, IX, get ragged() { return rag; },
    /** hide him but keep his shadow: first person */
    ghost(on) { for (const m of [mc, mf]) { m.colorWrite = !on; m.depthWrite = !on; } },
    show(on) { root.visible = on; },
    bone(n) { return bones[IX[n]].matrixWorld; }, at(n) { return T[IX[n]]; },

    pose(P, dt, a = 1) {
      if (rag) { this.follow(a); return; }
      const s = st, x = lerp(P.px, P.x, a), y = lerp(P.py, P.y, a) + P.sag, z = lerp(P.pz, P.z, a), k = (r) => damp(r, dt);
      const v = P.speed, run = clamp(v / 6.2, 0, 1.25), moving = v > 0.25 && P.ground;
      s.crouch += ((P.sneaking && P.ground ? 1 : 0) - s.crouch) * k(10); s.air += ((P.ground ? 0 : 1) - s.air) * k(P.ground ? 16 : 11); s.gun += ((P.gun ? 1 : 0) - s.gun) * k(12); s.aim += ((P.aim > 0.3 ? 1 : 0) - s.aim) * k(14); s.hold += ((P.held ? 1 : 0) - s.hold) * k(12);
      s.land = Math.max(0, s.land - dt * 3.4); s.idle += dt; s.climb += ((P.mantle ? 1 : 0) - s.climb) * k(18); s.sink += ((P.sink > 0.1 ? 1 : 0) - s.sink) * k(6); s.throwT = Math.max(0, s.throwT - dt * 3.2);
      s.yaw = P.yaw; const accel = clamp((v - (s.v || 0)) / Math.max(dt, 0.001) * 0.02, -0.25, 0.25); s.v = v; s.lean += ((moving ? 0.10 * run + accel : 0) - s.lean) * k(8);
      fwd.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)); right.set(fwd.z, 0, -fwd.x);           // right here is his LEFT hand side (+x at rest)
      yq.setFromAxisAngle(UP, P.yaw);
      const stride = P.sneaking ? 0.66 : lerp(0.95, 1.62, clamp(run, 0, 1)), ph = P.phase * Math.PI, sw = Math.sin(ph), bob = moving ? (0.5 - 0.5 * Math.cos(2 * ph)) : 0;
      // hips
      const drop = 0.25 * s.crouch + 0.15 * s.land + (moving ? 0.045 : 0.012) + 0.10 * s.climb, hi = R[0], hp = T[0];
      hp.set(x, y + 0.97 - drop + (P.sneaking ? 0.015 : 0.055) * (bob - 0.3) * clamp(run * 1.5, 0, 1) + 0.006 * Math.sin(s.idle * 1.9) - (P.sink || 0) * 0.9, z).addScaledVector(fwd, 0.03 * run - 0.10 * s.crouch);
      hp.addScaledVector(right, moving ? 0.018 * sw : 0);
      hi.copy(yq).multiply(eu(s.lean * 0.5 + 0.24 * s.crouch + 0.10 * s.land - 0.12 * s.air, moving ? -0.11 * sw * run : 0, moving ? 0.045 * sw : 0));
      const twist = (moving ? 0.20 * sw * run : 0) + 0.55 * s.aim * (1 - s.gun) - 0.95 * (s.throwT > 0 ? Math.sin(s.throwT * Math.PI) : 0) - 0.42 * s.gun;
      child('spine', eu(s.lean * 0.6 + 0.20 * s.crouch + 0.012 * Math.sin(s.idle * 1.9), twist * 0.5, 0)); child('chest', eu(s.lean * 0.4 + 0.16 * s.crouch - 0.05 * s.gun, twist * 0.5, moving ? -0.03 * sw : 0));
      const look = clamp(P.lookPitch || 0, -0.8, 0.8); child('neck', eu(-0.22 * s.crouch - s.lean * 0.5, -twist * 0.5 + 0.12 * Math.sin(s.idle * 0.37) * (moving ? 0 : 1), 0)); child('head', eu(-0.20 * s.crouch + look * 0.55, -twist * 0.5, 0));

      // legs
      for (let i = 0; i < 2; i++) {
        const S = i ? 'R' : 'L', side = i ? -1 : 1, c = ph + (i ? Math.PI : 0), leg = 'leg' + S; child(leg);
        const cyc = ((c / (2 * Math.PI)) % 1 + 1) % 1; let fz = 0, lift = 0, pitch = 0;
        if (moving) {              // first 45% of the cycle is swing, the rest the foot is on the ground going back under him
          const kS = 0.46 + 0.08 * run; if (cyc < kS) { const u = cyc / kS, e = u * u * (3 - 2 * u); fz = lerp(-0.5, 0.5, e); lift = Math.sin(u * Math.PI) * lerp(0.10, 0.30, clamp(run, 0, 1)) * (P.sneaking ? 1.3 : 1); pitch = lerp(0.75, -0.42, u) * (0.3 + 0.7 * run); } else { const u = (cyc - kS) / (1 - kS); fz = lerp(0.5, -0.5, u); pitch = lerp(-0.12, 0.55, Math.max(0, u * 1.7 - 0.7)) * run; }
        }
        const spread = side * (0.115 + 0.05 * s.crouch + 0.03 * s.aim), tuck = s.air * (i ? 0.34 : 0.16);
        foot.set(x, 0, z).addScaledVector(fwd, fz * stride * (moving ? 1 : 0) * 0.62 + (moving ? 0 : side * 0.05 + (s.aim || s.gun ? side * 0.12 : 0)) + s.air * (i ? 0.26 : -0.20) + s.climb * (i ? 0.25 : 0)).addScaledVector(right, spread);
        const gy = P.ground ? world.footing(foot.x, y + 0.6, foot.z, y) + P.sag : y; const base = P.ground ? clamp(gy, y - 0.45, y + 0.45) : y + tuck;
        foot.y = base + 0.09 + lift + s.climb * (i ? 0.5 : 0) - (P.sink || 0) * 0.9;
        reach(leg, 'shin' + S, 'foot' + S, foot, t2.copy(fwd).addScaledVector(right, side * 0.12).clone(), L1, L2);
        R[IX['foot' + S]].copy(yq).multiply(eu(pitch + s.air * 0.5 + 0.0, side * 0.10, 0));
      }
      // arms
      const g = s.gun, h = s.hold;
      for (let i = 0; i < 2; i++) {
        const S = i ? 'R' : 'L', side = i ? -1 : 1, sg = i ? 1 : -1; child('arm' + S);
        const ch = R[IX.chest]; let sx, sy, sz;                    // where the hand goes, from the shoulder, in the chest's frame
        const swing = moving ? sw * sg * run : 0; sx = side * (0.05 + 0.05 * run); sy = -0.46 + 0.10 * run + 0.06 * Math.abs(swing); sz = 0.05 + 0.26 * swing + 0.10 * run + 0.06 * s.crouch;
        if (s.air > 0.01) { sx = lerp(sx, side * 0.36, s.air * 0.8); sy = lerp(sy, -0.05 - 0.12 * i, s.air * 0.8); sz = lerp(sz, 0.12, s.air * 0.8); }
        if (s.sink > 0.01) { sx = lerp(sx, side * 0.26, s.sink); sy = lerp(sy, 0.36 + 0.06 * Math.sin(s.idle * 9 + i * 2), s.sink); sz = lerp(sz, 0.10, s.sink); }
        if (h > 0.01 && P.held) { const c = P.held.carry || {}; const hx = c.mode === 'long' ? (i ? -0.02 : 0.02) : c.mode === 'pole' ? side * 0.10 : side * (c.w || 0.24), hy = c.mode === 'long' ? 0.02 : c.mode === 'pole' ? (i ? -0.34 : -0.22) : c.over ? 0.40 : -0.16, hz = c.mode === 'long' ? (i ? 0.10 : 0.34) : c.mode === 'pole' ? (i ? 0.02 : 0.36) : 0.34; sx = lerp(sx, hx - side * 0.05, h); sy = lerp(sy, hy, h); sz = lerp(sz, hz, h); }
        if (g > 0.01) { const up = 0.5 * Math.sin(P.lookPitch || 0) * -1; sx = lerp(sx, i ? 0.10 : -0.20, g); sy = lerp(sy, (i ? -0.12 : -0.05) + (i ? 0.2 : 0.5) * up, g); sz = lerp(sz, i ? 0.24 : 0.45, g); }
        if (i && s.aim > 0.01 && g < 0.5) { sx = lerp(sx, -0.16, s.aim); sy = lerp(sy, 0.30, s.aim); sz = lerp(sz, -0.24, s.aim); }
        if (!i && s.aim > 0.01 && g < 0.5) { sx = lerp(sx, 0.02, s.aim); sy = lerp(sy, 0.05, s.aim); sz = lerp(sz, 0.46, s.aim); }
        if (i && s.throwT > 0) { const u = 1 - s.throwT; sx = lerp(-0.16, 0.18, u); sy = lerp(0.30, -0.10, u); sz = lerp(-0.2, 0.48, Math.sin(u * 1.9)); }
        if (s.climb > 0.01) { sx = lerp(sx, side * 0.06, s.climb); sy = lerp(sy, 0.42, s.climb); sz = lerp(sz, 0.28, s.climb); }
        hand.set(sx, sy, sz).applyQuaternion(ch).add(T[IX['arm' + S]]); pole.set(side * 0.55, -0.35, -0.8 - 0.3 * s.aim).applyQuaternion(ch);
        reach('arm' + S, 'fore' + S, 'hand' + S, hand, pole, A1, A2); R[IX['hand' + S]].copy(R[IX['fore' + S]]);
        // the elbow solve points sleeves by the pole; hands keep their palms in
      }
      write();
    },

    /** hand the bones to the physics */
    drop(v, kick = 6, at = null) {
      if (rag) return; write(); const C = RAPIER.ColliderDesc, parts = [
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
      rag.by = by_; return rag;
    },
    follow() {
      const by_ = rag.by;
      const set = (n) => { const b = by_[n]; q1.set(b.th.q.x, b.th.q.y, b.th.q.z, b.th.q.w); R[b.i].copy(q1); T[b.i].copy(b.o).negate().applyQuaternion(q1).add(t4.set(b.th.p.x, b.th.p.y, b.th.p.z)); };
      set('hips'); set('chest'); R[IX.spine].copy(R[IX.hips]).slerp(R[IX.chest], 0.5); T[IX.spine].copy(REST[IX.spine]).sub(REST[0]).applyQuaternion(R[0]).add(T[0]);
      set('head'); R[IX.neck].copy(R[IX.chest]).slerp(R[IX.head], 0.5); child('neck'); R[IX.neck].copy(R[IX.chest]).slerp(R[IX.head], 0.5);
      for (const S of ['L', 'R']) { for (const n of ['arm', 'fore', 'leg', 'shin']) set(n + S); child('hand' + S); child('foot' + S); }
      write();
    },
    /** where the body lies */
    middle(out) { const p = rag ? rag.by.hips.th.p : T[0]; return out.set(p.x, p.y, p.z); },
    velocity() { return rag ? rag.by.hips.th.v : { x: 0, y: 0, z: 0 }; },
    push(ix, iy, iz) { if (rag) for (const p of rag.parts) p.th.push(ix * p.th.mass, iy * p.th.mass, iz * p.th.mass); },
    rise() { if (!rag) return; for (const j of rag.joints) physics.unjoint(j); for (const p of rag.parts) p.th.remove(); rag = null; st.land = 1; },
    dispose() { this.rise(); scene.remove(root); for (const m of meshes) m.geometry.dispose(); },
  };
  return rig;
}
