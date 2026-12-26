// things.js — what lies about and can be picked up, thrown, shot, swallowed, blown
// up or stood on. TYPES says what each one is; spawn() makes one. Copies of the same
// thing are drawn together (Flock), so a town's worth of boards is a dozen draw calls.
//
//   mass        kilos          carry   how it is held: { w: half-width } | { mode: 'long' | 'pole' }; none = too heavy
//   boom        how hard it goes off, if it does          tough   how hard a knock it takes to set it off
//   loud        how much noise it makes when it lands (1 = an empty drum)

import * as THREE from 'three';
import { RAPIER, NOBODY } from './physics.js';
import { clamp, rnd } from './util.js';
import { U } from './materials.js';

// ── many copies, one draw call ──
const SHADE = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });      // only its shadow is seen
export function createFlock({ scene, models }) {
  const fr = new THREE.Frustum(), pv = new THREE.Matrix4(), ball = new THREE.Sphere(), at = new THREE.Vector3();
  // Only what the lens can see is drawn, and only what stands near enough to throw a shadow
  // on the ground round you throws one. `all` keeps every copy; the mesh is handed the few,
  // near ones first, so the shadow pass can stop early.
  const thrown = function () { this.count = this.userData.cast; }, shown = function () { this.count = this.userData.seen; };
  function hand(P, cam, reach) {
    if (!P.ms || !P.ms.length) return; if (P.r === undefined) { P.r = 0; for (const m of P.src) { if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); P.r = Math.max(P.r, m.geometry.boundingSphere.radius + m.geometry.boundingSphere.center.length()); } }
    const a = P.all, near = [], far = []; let sum = P.n;
    for (let i = 0; i < P.n; i++) { const o = i * 16, s = Math.max(Math.hypot(a[o], a[o + 1], a[o + 2]), Math.hypot(a[o + 4], a[o + 5], a[o + 6]), Math.hypot(a[o + 8], a[o + 9], a[o + 10])); if (s < 1e-6) continue; at.set(a[o + 12], a[o + 13], a[o + 14]); ball.center.copy(at); ball.radius = P.r * s; if (Math.hypot(at.x - cam.position.x, at.z - cam.position.z) < reach + ball.radius) near.push(i); else if (fr.intersectsSphere(ball)) far.push(i); else continue; sum = (sum * 31 + i) | 0; }
    if (sum === P.sum && !P.dirty) return; P.sum = sum; P.dirty = false; const list = near.concat(far);
    for (const m of P.ms) { const b = m.instanceMatrix.array, c = m.instanceColor && m.instanceColor.array; list.forEach((i, n) => { for (let k = 0; k < 16; k++) b[n * 16 + k] = a[i * 16 + k]; if (c) for (let k = 0; k < 3; k++) c[n * 3 + k] = P.tint[i * 3 + k]; }); m.count = list.length; m.userData.cast = near.length; m.userData.seen = P.only ? 0 : list.length; m.instanceMatrix.needsUpdate = true; if (c) m.instanceColor.needsUpdate = true; m.onBeforeShadow = thrown; m.onBeforeRender = shown; m.onAfterShadow = shown; }
  }
  const pools = new Map(), M = new THREE.Matrix4(), Z = new THREE.Matrix4().makeScale(0, 0, 0), white = new THREE.Color(1, 1, 1);
  function pool(file, names) {
    const key = file + '/' + names.join('+'); if (pools.has(key)) return pools.get(key);
    const P = { key, cap: 0, n: 0, free: [], slots: [], src: names.map((n) => models.get(file, n)), ms: [], all: new Float32Array(0), tint: new Float32Array(0) };
    P.grow = (cap) => { const old = P.ms, A = P.all, T = P.tint; P.all = new Float32Array(cap * 16); P.all.set(A); P.tint = new Float32Array(cap * 3).fill(1); P.tint.set(T); P.dirty = true; P.ms = P.src.map((s) => { const m = new THREE.InstancedMesh(s.geometry, s.material, cap); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.name = key; if (s.material.userData.depth) m.customDepthMaterial = s.material.userData.depth; return m; }); P.cap = cap; old.forEach((o) => { scene.remove(o); o.dispose(); }); for (const m of P.ms) { m.count = 0; scene.add(m); } };
    pools.set(key, P); return P;
  }
  // things that never move and are too many to draw all of: only the near ones are
  const fields = new Map();
  return {
    pools, fields,
    scatter(file, names, { scale = 1, far = 80, from = 0, shadow = true, only = false } = {}) { const key = file + '/' + names.join('+') + (only ? '~' : ''); let F = fields.get(key); if (!F) { F = { list: [], far, from, only, shadow, src: names.map((n) => models.get(file, n)), ms: null, cap: 0 }; fields.set(key, F); } const s = Array.isArray(scale) ? new THREE.Vector3(...scale) : new THREE.Vector3(scale, scale, scale), e = { x: 0, z: 0, m: new THREE.Matrix4(), at(x, y, z, yaw = 0) { this.x = x; this.z = z; this.m.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(UP, yaw), s); return this; } }; F.list.push(e); F.dirty = true; return e; },
    /** choose what is near enough, whenever the lens has moved a few metres */
    near(x, z, k = 1) {
      const cam = this.eye && this.eye(), reach = U.uShadowFar.value + 16; if (cam) { fr.setFromProjectionMatrix(pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); for (const P of pools.values()) hand(P, cam, reach); }
      for (const F of fields.values()) { if (!F.ms || F.cap < F.list.length) { if (F.ms) for (const m of F.ms) { scene.remove(m); m.dispose(); } F.cap = F.list.length; F.all = new Float32Array(F.cap * 16); F.ms = F.src.map((g) => { const m = new THREE.InstancedMesh(g.geometry, F.only ? SHADE : g.material, F.cap); m.castShadow = F.shadow; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m; }); F.dirty = true; } if (F.dirty || Math.hypot(x - F.x, z - F.z) >= 5) { F.dirty = false; F.x = x; F.z = z; F.n = 0; const R = (F.far * k) ** 2, R0 = (F.from * k) ** 2; for (const e of F.list) { const d2 = (e.x - x) ** 2 + (e.z - z) ** 2; if (d2 < R && d2 >= R0) e.m.toArray(F.all, F.n++ * 16); } F.sum = NaN; } if (cam) hand(F, cam, F.shadow ? (F.far > 100 ? reach : Math.min(reach, U.uShadowFar.value * 0.45)) : 0); } },
    slot(file, names, { scale = 1, tint = null, shadow = true } = {}) {
      const P = pool(file, [].concat(names)); let i = P.free.pop(); if (i === undefined) { if (P.n >= P.cap) P.grow(Math.max(16, P.cap * 2)); i = P.n++; }
      const s = { position: new THREE.Vector3(), quaternion: new THREE.Quaternion(), scale: Array.isArray(scale) ? new THREE.Vector3(...scale) : new THREE.Vector3(scale, scale, scale), visible: true, slot: i,
        commit() { M.compose(this.position, this.quaternion, this.scale); (this.visible ? M : Z).toArray(P.all, i * 16); P.dirty = true; },
        hide(v = true) { this.visible = !v; this.commit(); },
        tint(c) { c.toArray(P.tint, i * 3); P.dirty = true; },
        parent: { remove() { Z.toArray(P.all, i * 16); P.dirty = true; P.free.push(i); } },
        at(x, y, z, yaw = 0) { this.position.set(x, y, z); this.quaternion.setFromAxisAngle(UP, yaw); this.commit(); return this; } };
      s.tint(tint ? new THREE.Color(...tint) : white); if (!shadow) for (const m of P.ms) m.castShadow = false;
      return s;
    },
    dispose() { for (const F of fields.values()) for (const m of F.ms || []) { scene.remove(m); m.dispose(); } fields.clear(); for (const P of pools.values()) for (const m of P.ms) { scene.remove(m); m.dispose(); } pools.clear(); },
  };
}
const UP = new THREE.Vector3(0, 1, 0);

const C = () => RAPIER.ColliderDesc;
export const TYPES = {
  drum: { file: 'kit', parts: ['drum'], shapes: () => [C().cylinder(0.45, 0.3)], mass: 26, carry: { w: 0.31 }, surface: 'metal', loud: 1, h: 0.45, r: 0.32, name: 'DRUM', rel: 0.22, turns: 'round', box: [0.3, 0.45, 0.3] },
  fuel: { file: 'kit', parts: ['drum_red'], shapes: () => [C().cylinder(0.45, 0.3)], mass: 30, carry: { w: 0.31 }, surface: 'metal', loud: 1, h: 0.45, r: 0.32, boom: 1.15, tough: 10, name: 'FUEL DRUM', rel: 0.5, turns: 'round', box: [0.3, 0.45, 0.3] },
  tank: { file: 'kit', parts: ['tank', 'tank_band'], shapes: () => [C().capsule(0.22, 0.18).setTranslation(0, -0.03, 0), C().cylinder(0.05, 0.10).setTranslation(0, 0.42, 0)], mass: 20, carry: { w: 0.20 }, surface: 'metal', loud: 0.9, h: 0.45, r: 0.2, boom: 1.0, tough: 12, jet: true, name: 'GAS BOTTLE', rel: 0.42, turns: 'round', box: [0.18, 0.4, 0.18] },
  can: { file: 'kit', parts: ['can'], shapes: () => [C().cuboid(0.17, 0.23, 0.085)], mass: 12, carry: { w: 0.18 }, surface: 'metal', loud: 0.6, h: 0.23, r: 0.2, fuel: 1, name: 'FUEL CAN', rel: 0.55, turns: 'round' },
  plank: { file: 'kit', parts: ['plank'], shapes: () => [C().cuboid(0.20, 0.0375, 2.6)], mass: 24, carry: { mode: 'long' }, surface: 'wood', loud: 0.5, h: 0.06, r: 0.3, friction: 1.1, lay: 5.2, name: 'PLANK', rel: 0.5, turns: 'long', half: 2.6, box: [0.2, 0.0375, 2.6], flex: 0.045 },
  pole: { file: 'kit', parts: ['pole', 'pole_tape'], shapes: () => [C().capsule(2.16, 0.036)], mass: 5, carry: { mode: 'pole' }, surface: 'wood', loud: 0.25, h: 0.05, r: 0.2, vault: true, angDamp: 1.2, name: 'POLE', rel: 0.6, turns: 'long', half: 2.16, box: [0.04, 2.16, 0.04] },
  tyre: { file: 'kit', parts: ['tyre'], shapes: () => [C().cylinder(0.10, 0.375)], mass: 12, carry: { w: 0.38 }, surface: 'rubber', loud: 0.45, h: 0.1, r: 0.38, bounce: 0.6, name: 'TYRE', rel: 0.6, turns: 'round', box: [0.36, 0.1, 0.36] },
  crate: { file: 'kit', parts: ['crate'], shapes: () => [C().cuboid(0.45, 0.45, 0.45)], mass: 22, carry: { w: 0.46 }, surface: 'wood', loud: 0.7, h: 0.45, r: 0.46, breaks: 14, name: 'CRATE', rel: 0.36, turns: 'flat', box: [0.45, 0.45, 0.45] },
  radio: { file: 'kit', parts: ['radio', 'radio_face'], shapes: () => [C().cuboid(0.26, 0.15, 0.08)], mass: 6, carry: { w: 0.22 }, surface: 'wood', loud: 0.4, h: 0.15, r: 0.25, sings: true, name: 'RADIO', rel: 0.6 },
  juke: { file: 'kit', parts: ['juke', 'juke_lit'], shapes: () => [C().cuboid(0.46, 0.75, 0.30)], mass: 110, surface: 'wood', loud: 1.2, h: 0.75, r: 0.5, name: 'JUKEBOX', rel: 0.8, turns: 'round', box: [0.46, 0.75, 0.3] },
  round: { file: 'stone', parts: ['round'], shapes: (s) => [C().ball(s)], density: 420, surface: 'rock', loud: 1.6, h: 1, r: 1, angDamp: 0.35, noFoot: true, name: 'BOULDER', rel: 2.6 },
  ball: { file: 'kit', parts: ['ball'], shapes: () => [C().ball(0.95)], mass: 2600, surface: 'metal', loud: 2, h: 0.95, r: 0.95, name: 'BALL', rel: 3 },
  tumble: { file: 'growth', parts: ['tumble'], shapes: () => [C().ball(0.36)], mass: 0.8, carry: { w: 0.3 }, surface: 'straw', loud: 0.03, h: 0.36, r: 0.36, bounce: 0.5, angDamp: 0.1, name: 'TUMBLEWEED', rel: 0.12, sail: 1 },
  skull: { file: 'growth', parts: ['skull'], shapes: () => [C().ball(0.17)], mass: 4, carry: { w: 0.18 }, surface: 'wood', loud: 0.4, h: 0.12, r: 0.2, angDamp: 1.5, name: 'SKULL', rel: 0.9 },
  leg: { file: 'town', parts: ['tower_leg'], shapes: () => [C().cuboid(0.13, 3.1, 0.13).setTranslation(0, 2.3, 0)], mass: 90, surface: 'wood', loud: 1, h: 0.8, r: 0.3, rel: 0.62, turns: 'long' },
  // ── Hollis's boneyard: most of it is too heavy for hands ──
  timber: { file: 'yard', parts: ['timber'], shapes: () => [C().cuboid(0.26, 0.12, 5.2)], mass: 170, surface: 'wood', loud: 1, h: 0.13, r: 0.5, friction: 1.1, angDamp: 0.9, rel: 0.62, turns: 'long', half: 5.2, box: [0.26, 0.12, 5.2], flex: 0.007, name: 'TIMBER' },
  pallet: { file: 'yard', parts: ['pallet'], shapes: () => [C().cuboid(1.18, 0.12, 1.2)], mass: 62, surface: 'wood', loud: 0.8, h: 0.12, r: 1.1, friction: 1.0, angDamp: 0.8, rel: 0.30, turns: 'flat', half: 1.2, box: [1.18, 0.12, 1.2], name: 'PALLET' },
  engine: { file: 'yard', parts: ['engine', 'engine_cover'], shapes: () => [C().cuboid(0.40, 0.38, 0.42)], mass: 230, surface: 'metal', loud: 1.4, h: 0.38, r: 0.5, angDamp: 0.8, rel: 3, turns: 'round', box: [0.4, 0.38, 0.42], name: 'ENGINE BLOCK' },
  fridge: { file: 'yard', parts: ['fridge', 'fridge_trim'], shapes: () => [C().cuboid(0.39, 0.775, 0.34)], mass: 48, surface: 'metal', loud: 1, h: 0.775, r: 0.5, rel: 0.34, turns: 'round', half: 0.78, box: [0.39, 0.775, 0.34], name: 'REFRIGERATOR' },
  bath: { file: 'yard', parts: ['bath'], shapes: () => [C().cuboid(0.30, 0.06, 0.70).setTranslation(0, -0.20, 0), C().cuboid(0.05, 0.22, 0.74).setTranslation(0.38, 0.06, 0), C().cuboid(0.05, 0.22, 0.74).setTranslation(-0.38, 0.06, 0), C().cuboid(0.34, 0.22, 0.05).setTranslation(0, 0.06, 0.82), C().cuboid(0.34, 0.22, 0.05).setTranslation(0, 0.06, -0.82)], mass: 64, surface: 'metal', loud: 1.2, h: 0.30, r: 0.7, angDamp: 0.8, rel: 0.24, turns: 'flat', half: 0.9, box: [0.36, 0.24, 0.8], name: 'BATH' },
  girder: { file: 'yard', parts: ['girder'], shapes: () => [C().cuboid(0.15, 0.18, 3.0)], mass: 290, surface: 'metal', loud: 1.5, h: 0.18, r: 0.5, friction: 0.9, angDamp: 0.9, rel: 4, turns: 'long', half: 3.0, box: [0.15, 0.18, 3.0], name: 'GIRDER' },
  door: { file: 'yard', parts: ['door'], shapes: () => [C().cuboid(0.5, 0.035, 1.05)], mass: 18, surface: 'wood', loud: 0.6, h: 0.04, r: 0.6, friction: 1.0, rel: 0.42, turns: 'flat', half: 1.05, box: [0.5, 0.05, 1.05], name: 'DOOR' },
  wreck: { file: 'sedan', parts: ['sedan', 'sedan_glass', 'sedan_chrome', 'sedan_tyres'], shapes: () => [C().cuboid(0.93, 0.28, 2.42).setTranslation(0, 0, 0), C().cuboid(0.66, 0.26, 0.62).setTranslation(0, 0.50, -0.43), C().cuboid(0.86, 0.2, 1.9).setTranslation(0, -0.42, 0)], mass: 440, surface: 'metal', loud: 2, h: 0.62, r: 1.2, angDamp: 0.7, rel: 1.12, turns: 'flat', half: 2.4, box: [0.93, 0.4, 2.42], name: 'WRECK' },
};

export function createThings({ G, physics, scene, models, flock, land }) {
  const list = new Set();
  // the wrecks came out of one mould, and it is painted red: two more coats, over the red and nothing else
  const PAINT = { teal: [0.20, 0.62, 0.60], mustard: [1.05, 0.62, 0.14] }, COATS = ['teal', 'mustard', '']; let coat = 0;
  function painted(parts) {
    const c = COATS[coat++ % 3], name = 'sedan_' + c; if (!c) return parts; const box = models.out.sedan;
    if (!box.getObjectByName(name)) { const m = models.get('sedan', 'sedan').clone(), [r, g, b] = PAINT[c]; m.name = name; m.geometry = m.geometry.clone(); const a = m.geometry.attributes.color; for (let i = 0; i < a.count; i++) { const k = a.getX(i); if (k > 1.5 * a.getY(i) && k > 0.04) a.setXYZ(i, k * r, k * g, k * b); } box.add(m); }
    return [name, ...parts.slice(1)];
  }
  const api = {
    list, TYPES,
    /** make one. y omitted: it stands on whatever is there */
    spawn(type, x, z, { y = null, yaw = 0, q = null, lie = false, scale = 1, asleep = true, tint = null, data = {} } = {}) {
      const t = TYPES[type]; if (!t) throw new Error('no such thing: ' + type);
      const obj = flock.slot(t.file, type === 'wreck' ? painted(t.parts) : t.parts, { scale, tint });
      const Q = q || new THREE.Quaternion().setFromAxisAngle(UP, yaw); if (lie) Q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2));
      const h = lie ? (t.r || t.h) : t.h * scale; if (y === null) y = G.world.top(x, z) + h + 0.02; else y += h;
      const T = physics.thing({ shapes: t.shapes(scale), obj, x, y, z, q: Q, mass: t.mass || 0, density: t.density || 200, friction: t.friction || 0.8, bounce: t.bounce || 0.1, angDamp: t.angDamp ?? 0.4, kind: 'thing', surface: t.surface, noise: t.loud, asleep, data: { type, def: t, carry: t.carry || null, scale, r: (t.r || 0.3) * scale, h: t.h * scale, hot: t.tough || 0, ...data } });
      T.onGone = () => list.delete(T); list.add(T); if (t.turns === 'long') for (const c of T.colliders) c.setSolverGroups(NOBODY); return T;
    },
    /** something goes off */
    ignite(T, secs = 0.02) { if (T.gone || T.fuse !== undefined || !T.def.boom) return; T.fuse = secs; },
    /** a hit with force dv, from a fall, a blast or a bullet */
    hit(T, dv, from) {
      if (T.gone) return;
      if (T.def.boom && dv > T.def.tough) { this.ignite(T, from === 'shot' && T.def.jet ? 1.1 : from === 'blast' ? 0.06 + Math.random() * 0.22 : 0.02); if (T.def.jet) T.jetting = 1; }
      else if (T.def.breaks && dv > T.def.breaks) { G.fx.splinters(T.p.x, T.p.y, T.p.z, 1.6, T.v.x, T.v.y, T.v.z); G.sfx.crack(G.ear(T.p), 1); if (T.inside) for (const n of T.inside) this.spawn(n, T.p.x + rnd(0.2), T.p.z + rnd(0.2), { y: T.p.y - 0.3, asleep: false }); if (T.onBreak) T.onBreak(T); T.remove(); }
    },
    update(dt) {
      for (const T of list) {
        if (T.gone) continue;
        if (T.fuse !== undefined) { T.fuse -= dt;
          if (T.jetting) { const q = new THREE.Quaternion(T.q.x, T.q.y, T.q.z, T.q.w), up = new THREE.Vector3(0, 1, 0).applyQuaternion(q); T.push(-up.x * 26 * dt * 20 * 0.55, -up.y * 26 * dt * 20 * 0.55 + 90 * dt, -up.z * 26 * dt * 20 * 0.55, { x: T.p.x + up.x * 0.4 + rnd(0.05), y: T.p.y + up.y * 0.4, z: T.p.z + up.z * 0.4 + rnd(0.05) }); for (let i = 0; i < 2; i++) G.fx.puff(T.p.x + up.x * 0.5, T.p.y + up.y * 0.5, T.p.z + up.z * 0.5, up.x * 7 + rnd(1), up.y * 7 + rnd(1), up.z * 7 + rnd(1), 0.2 + Math.random() * 0.2, 0.08, 0.35, 12, 5.5, 1.4, 0.8, 2, -1, 1); if (Math.random() < dt * 14) G.sfx.hiss(G.ear(T.p)); }
          if (T.fuse <= 0) { const p = { ...T.p }, k = T.def.boom; T.remove(); G.boom(p.x, p.y, p.z, k, T); continue; } }
        if (T.sings && T.on !== false) { T.beat = (T.beat || 0) - dt; if (T.beat <= 0) { T.beat = 0.46; if (!T.held || T.held) { const onSand = !T.held && G.world.isSand(T.p.x, T.p.y - T.h, T.p.z); if (onSand) G.vibe(T.p.x, T.p.z, 1.5, 'thing', T); G.fx.puff(T.p.x, T.p.y + 0.25, T.p.z, rnd(0.3), 0.9, rnd(0.3), 0.7, 0.05, 0.02, 3, 1.6, 0.5, 0.9, 0.5, 0, 1); } } }
        if (!T.awake || T.held) continue;
        // rolling and dragging on sand leaves a groove and can be heard
        const v = Math.hypot(T.v.x, T.v.z);
        if (v > 0.7 && T.p.y - land.height(T.p.x, T.p.z) < T.r + 0.16 && land.inside(T.p.x, T.p.z) && land.rockAt(T.p.x, T.p.z) < 0.5) {
          if (!T.gx) { T.gx = T.p.x; T.gz = T.p.z; T.gn = 0; } const d = Math.hypot(T.p.x - T.gx, T.p.z - T.gz);
          if (d > 0.35) { G.prints.groove(T.gx, T.gz, T.p.x, T.p.z, Math.min(0.5, T.r * 0.62), clamp(T.mass / 60, 0.25, 0.85)); T.gx = T.p.x; T.gz = T.p.z; T.gn += d; if (T.mass > 300) { if (T.gn > 0.9) land.furrow(T.p.x, T.p.z, T.r, -0.10 * T.r); } if (T.gn > 1.4) { T.gn = 0; G.vibe(T.p.x, T.p.z, clamp(0.25 + T.mass / 260, 0.1, 3) * T.def.loud * clamp(v / 4, 0.2, 1.4), 'thing', T); if (T.mass > 300) { G.fx.dust(T.p.x, T.p.y - T.r, T.p.z, 3, 1.6); G.sfx.rumble(G.ear(T.p), clamp(v / 8, 0, 1)); } } }
        } else T.gx = 0;
      }
    },
    clear() { for (const T of [...list]) T.remove(); },
  };
  return api;
}

// ── tethers: a chain between two things, or a thing and a place ──
export function createTethers({ G, models, scene }) {
  const list = [], src = models.get('kit', 'link'), N = 46, M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(1.35, 1.35, 1.35), a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), tw = new THREE.Quaternion(), YY = new THREE.Vector3(0, 1, 0);
  const at = (e, out) => { if (!e.T) return out.set(e.x, e.y, e.z); const q = e.T.q; Q.set(q.x, q.y, q.z, q.w); return out.set(e.o[0], e.o[1], e.o[2]).applyQuaternion(Q).add(P.set(e.T.p.x, e.T.p.y, e.T.p.z)); };
  return {
    list,
    /** A, B = { T: thing, o: [x, y, z] in its frame } or { x, y, z } */
    tie(A, B, length, { snap = Infinity } = {}) { const m = new THREE.InstancedMesh(src.geometry, src.material, N); m.frustumCulled = false; m.castShadow = true; scene.add(m); const t = { A, B, length, snap, m, taut: 0, cut() { const i = list.indexOf(this); if (i >= 0) { list.splice(i, 1); scene.remove(m); m.dispose(); } } }; list.push(t); return t; },
    update(dt) {
      for (const t of [...list]) {
        if ((t.A.T && t.A.T.gone) || (t.B.T && t.B.T.gone)) { if (!(t.keep)) { t.cut(); continue; } }
        at(t.A, a); at(t.B, b); d.subVectors(b, a); const L = d.length(), over = L - t.length; t.taut = over;
        if (over > 0) { d.divideScalar(L);
          if (t.onPull && over > 0.25) t.onPull(over, t);
          const ma = t.A.T && t.A.T.body.isDynamic() ? t.A.T.mass : Infinity, mb = t.B.T && t.B.T.body.isDynamic() ? t.B.T.mass : Infinity, k = Math.min(16, over * 9);
          const va = t.A.T ? t.A.T.v : null, vb = t.B.T ? t.B.T.v : null, rel = (vb ? vb.x * d.x + vb.y * d.y + vb.z * d.z : 0) - (va ? va.x * d.x + va.y * d.y + va.z * d.z : 0), imp = k + Math.max(0, rel) * 0.6;
          if (ma < Infinity) { const w = mb < Infinity ? mb / (ma + mb) : 1; t.A.T.push(d.x * imp * w * ma, d.y * imp * w * ma, d.z * imp * w * ma, { x: a.x, y: a.y, z: a.z }); }
          if (mb < Infinity) { const w = ma < Infinity ? ma / (ma + mb) : 1; t.B.T.push(-d.x * imp * w * mb, -d.y * imp * w * mb, -d.z * imp * w * mb, { x: b.x, y: b.y, z: b.z }); }
        }
      }
    },
    draw() {
      for (const t of list) { at(t.A, a); at(t.B, b); const L = a.distanceTo(b), slack = Math.max(0, t.length - L), n = Math.min(N, Math.max(2, Math.round(Math.max(L, t.length) / 0.24))), sag = Math.sqrt(slack * t.length) * 0.5; let x0 = a.x, y0 = a.y, z0 = a.z;
        for (let i = 0; i < N; i++) { if (i >= n) { t.m.setMatrixAt(i, M.makeScale(0, 0, 0)); continue; } const u = (i + 1) / n, side = Math.sin(u * 9) * slack * 0.10; let x = a.x + (b.x - a.x) * u + side, z = a.z + (b.z - a.z) * u + side * 0.6, y = a.y + (b.y - a.y) * u - sag * 4 * u * (1 - u); const gy = G.world.land.height(x, z) + 0.04; if (y < gy) y = gy;
          d.set(x - x0, y - y0, z - z0); const l = d.length() || 1; Q.setFromUnitVectors(YY, d.divideScalar(l)); if (i & 1) Q.multiply(tw.setFromAxisAngle(YY, Math.PI / 2)); t.m.setMatrixAt(i, M.compose(P.set((x + x0) / 2, (y + y0) / 2, (z + z0) / 2), Q, S.set(1.3, Math.max(0.6, l / 0.17), 1.3))); x0 = x; y0 = y; z0 = z; }
        t.m.instanceMatrix.needsUpdate = true; }
    },
    clear() { for (const t of [...list]) t.cut(); },
  };
}
