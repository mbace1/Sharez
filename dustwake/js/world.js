// world.js — what a chapter is built from. A level file calls these in its build():
//
//   rock(model, x, z, { s, rot, y })     stone you can stand on; it is silent
//   decor(name, x, z, …)                 things that grow or have died; no body, or a thin post
//   post, wire, buttes, sign             dressing
//   checkpoint({ id, x, z, r, name })    you come back here
//   zone({ x, z, r | w, d }, fn)         something happens the first time you walk in
//   use({ x, z, y, r, label, fn })       a thing with a button
//   lamp(x, y, z, …)                     a light you can steer by
//   thumper, gate, bell, tower, cart     machines (machines.js)

import * as THREE from 'three';
import { RAPIER, GROUPS } from './physics.js';
import { rng } from './util.js';
import { wireMaterial } from './materials.js';

const UP = new THREE.Vector3(0, 1, 0);
export function createWorld({ G, scene, models, physics, land, flock, env }) {
  flock.eye = () => G.camera;
  const stones = [], root = new THREE.Group(); scene.add(root); const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), glowMat = new Map(), wireMat = wireMaterial();
  const W = {
    land, root, stones, checkpoints: [], zones: [], uses: [], lamps: [], tall: [], ticks: [], posts: [], limit: null,
    // ── asking about the place ──
    top(x, z, from = 60) { physics.sync(); const h = physics.cast(x, from, z, 0, -1, 0, from + 40, GROUPS.R_SOLID); return h ? (h.who.kind === 'ground' ? land.height(x, z) : h.y) : land.height(x, z); },
    footing(x, y0, z, y) { const h = physics.cast(x, y0, z, 0, -1, 0, 1.25, GROUPS.R_SOLID, G.player.held); return h ? h.y : y - 0.4; },
    floor(x, y, z) { const h = physics.cast(x, y, z, 0, -1, 0, 12, GROUPS.R_SOLID); if (h && h.who.kind === 'ground' && land.quickAt(x, z) > 0.1) return { y: land.height(x, z) - 0.25, solid: false, who: h.who }; return h ? { y: h.y, solid: h.who.kind !== 'ground' || land.rockAt(x, z) > 0.5, who: h.who } : null; },
    isSand(x, y, z) { return y - land.height(x, z) < 0.35 && land.rockAt(x, z) < 0.5 && !this.stoneAt(x, z, -0.2); },
    stoneAt(x, z, pad = 0) { for (const s of stones) { const dx = x - s.x, dz = z - s.z; if (Math.abs(dx) > s.R + pad || Math.abs(dz) > s.R + pad) continue; const u = (dx * s.c - dz * s.s) / (s.rx + pad), v = (dx * s.s + dz * s.c) / (s.rz + pad); if (u * u + v * v < 1) return s; } return null; },
    /** nothing solid within r of a spot: room for something to come up there */
    clear(x, z, r) { if (land.rockAt(x, z) > 0.4 || this.stoneAt(x, z, r) || G.build.houseAt(x, z, r)) return false; for (let i = 0; i < 8; i++) if (land.rockAt(x + Math.cos(i * 0.785) * r, z + Math.sin(i * 0.785) * r) > 0.45) return false; for (const p of this.posts) if (Math.hypot(x - p.x, z - p.z) < r + p.r) return false; return land.inside(x, z); },
    /** the nearest such spot to a place, no further than far; or null */
    spot(x, z, r, far = 6) { if (this.clear(x, z, r)) return { x, z, d: 0 }; for (let d = 0.6; d <= far; d += 0.6) for (let i = 0, n = Math.ceil(d * 5); i < n; i++) { const a = i / n * 6.283 + d, ex = x + Math.cos(a) * d, ez = z + Math.sin(a) * d; if (this.clear(ex, ez, r)) return { x: ex, z: ez, d }; } return null; },

    // ── stone ──
    rock(model, x, z, { s = 1, rot = 0, y = 0, solid = true, safe = true, tilt = 0 } = {}) {
      const g = models.get('stone', model).geometry, sc = Array.isArray(s) ? s : [s, s, s], slot = flock.slot('stone', [model], { scale: sc }), by = land.height(x, z) + y; slot.position.set(x, by, z); slot.quaternion.setFromAxisAngle(UP, rot); if (tilt) slot.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), tilt)); slot.commit();
      const bb = g.boundingBox, rx = (bb.max.x - bb.min.x) / 2 * sc[0] * 0.90, rz = (bb.max.z - bb.min.z) / 2 * sc[2] * 0.90, R = { x, z, rx, rz, R: Math.max(rx, rz), c: Math.cos(rot), s: Math.sin(rot), top: by + bb.max.y * sc[1], model, slot, col: null };
      if (solid) { const p = g.attributes.position, v = new Float32Array(p.count * 3); M.compose(slot.position, slot.quaternion, slot.scale); for (let i = 0; i < p.count; i++) { P.fromBufferAttribute(p, i).applyMatrix4(M); v[i * 3] = P.x; v[i * 3 + 1] = P.y; v[i * 3 + 2] = P.z; } const idx = g.index ? new Uint32Array(g.index.array) : Uint32Array.from({ length: p.count }, (_, i) => i); R.col = physics.fixed(RAPIER.ColliderDesc.trimesh(v, idx), { kind: 'stone', surface: 'rock', stone: R }, GROUPS.STONE); }
      if (solid && R.R < 9 && !y) land.drift(x, z, Math.min(rx, rz) * 0.95, Math.min(0.75, 0.30 * (R.top - by)));
      if (safe) stones.push(R); if (R.top - by > 2.5) this.tall.push({ x, z, r: Math.min(rx, rz) * 0.85, y1: R.top }); return R;
    },
    /** take a stone away: something pulled it down */
    lose(R) { const i = stones.indexOf(R); if (i >= 0) stones.splice(i, 1); if (R.col) physics.drop(R.col); R.slot.hide(); R.gone = true; },
    /** something came out through the face of a cliff: a hole, and the broken rock round the rim of it. It opens toward +z */
    holed(x, y, z, r) {
      const n = 30, p = [0, 0, 0], idx = []; for (let i = 0; i <= n; i++) { const a = (i % n) / n * 6.2832, k = r * (0.93 + 0.10 * Math.sin(a * 3 + x) + 0.06 * Math.sin(a * 7 + 2)); p.push(Math.cos(a) * k, Math.sin(a) * k, 0); if (i) idx.push(0, i, i + 1); }
      const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x1c0a06, side: THREE.DoubleSide })); m.position.set(x, y, z + 0.45); root.add(m);
      const b = models.get('stone', 'boulder_a').geometry.boundingBox, w = Math.max(b.max.x - b.min.x, b.max.z - b.min.z) / 2; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.2832 + Math.random() * 0.2, k = r * (1.02 + 0.22 * Math.random()), s = (0.30 + 0.34 * Math.random()) * r * 0.62 / w, sl = flock.slot('stone', ['boulder_a'], { scale: [s, s * 0.8, s * (0.7 + 0.5 * Math.random())] }); sl.position.set(x + Math.cos(a) * k, y + Math.sin(a) * k - 0.2, z + 0.1 + 0.5 * Math.random()); sl.quaternion.setFromEuler(new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6)); sl.commit(); }
    },
    buttes(list) { for (const [x, z, s, rot] of list) { const m = models.get('stone', 'butte').clone(); m.position.set(x, G.level.height(x, z) - 5, z); m.rotation.y = rot; m.scale.set(s, s * (0.75 + 0.5 * Math.abs(Math.sin(x + z))), s); m.castShadow = false; m.receiveShadow = false; root.add(m); } },

    // ── dressing ──
    decor(name, x, z, { s = 1, rot = null, y = 0 } = {}) {
      const D = { yucca: ['yucca'], saguaro: ['saguaro'], scrub: ['scrub', 'scrub_leaf'], ribs: ['ribs'], deadtree: ['deadtree'] }[name], gy = land.height(x, z) + y - 0.05, turn = rot ?? (x * 7.1 + z * 3.3) % 6.28, cactus = name === 'saguaro', sl = flock.scatter('plants', D, { scale: s, far: cactus ? 42 : name === 'deadtree' ? 190 : 85, shadow: !cactus });
      if (cactus) for (const [n, o] of [['saguaro_spines', { far: 20, shadow: false }], ['saguaro_far', { from: 42, far: 190, shadow: false }], ['saguaro_far', { far: 90, only: true }]]) flock.scatter('plants', [n], { scale: s, ...o }).at(x, gy, z, turn); sl.at(x, land.height(x, z) + y - 0.05, z, rot ?? (x * 7.1 + z * 3.3) % 6.28);
      if (name === 'saguaro' || name === 'deadtree' || name === 'ribs') land.drift(x, z, name === 'ribs' ? 1.0 * s : 0.38 * s, 0.30 * s); if (name === 'saguaro' || name === 'deadtree') this.posts.push({ x, z, r: 0.4 * s }); if (name === 'saguaro' || name === 'deadtree') physics.fixed(RAPIER.ColliderDesc.cylinder(1.8 * s, 0.24 * s).setTranslation(x, land.height(x, z) + 1.8 * s, z), { kind: 'post', surface: 'wood' }); if (name === 'ribs') for (const k of [-1, 1]) { const a = rot ?? (x * 7.1 + z * 3.3) % 6.28; physics.fixed(RAPIER.ColliderDesc.cuboid(0.12, 0.35 * s, 1.6 * s).setTranslation(x + Math.cos(a) * 0.85 * s * k, land.height(x, z) + 0.35 * s, z - Math.sin(a) * 0.85 * s * k).setRotation({ x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) }), { kind: 'post', surface: 'wood' }); } return sl;
    },
    /** scatter small growth where nothing else is */
    scatter(seed, n, x0, z0, x1, z1, keep = () => true) { const r = rng(seed); for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * r(), z = z0 + (z1 - z0) * r(), k = r(); if (land.quickAt(x, z) > 0.1 || land.rockAt(x, z) > 0.4 || land.normal(x, z, P).y < 0.75 || this.stoneAt(x, z, 0.8) || !keep(x, z)) continue; if (k < 0.42) this.decor('scrub', x, z, { s: 0.7 + r() * 0.9 }); else if (k < 0.80) this.decor('yucca', x, z, { s: 0.6 + r() * 0.6 }); else if (k < 0.90) this.decor('saguaro', x, z, { s: 0.7 + r() * 0.5 }); else if (k < 0.96) this.decor('ribs', x, z, { s: 1 + r() }); else this.decor('deadtree', x, z, { s: 0.8 + r() * 0.4 }); } },
    pebbles(seed, n, x0, z0, x1, z1) { const r = rng(seed); for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * r(), z = z0 + (z1 - z0) * r(), s = 0.05 + r() * r() * 0.34; if (land.quickAt(x, z) > 0.1 || land.normal(x, z, P).y < 0.72) continue; const sl = flock.scatter('stone', ['pebble'], { scale: [s, s * 0.7, s * (0.8 + r() * 0.5)], far: 55, shadow: false }); sl.at(x, land.height(x, z) - s * 0.15, z, r() * 6); } },
    post(x, z, { rot = 0 } = {}) { const y = land.height(x, z); land.drift(x, z, 0.35, 0.24); this.posts.push({ x, z, r: 0.2 }); flock.slot('growth', ['pole', 'pole_caps']).at(x, y, z, rot); physics.fixed(RAPIER.ColliderDesc.cylinder(3.6, 0.13).setTranslation(x, y + 3.6, z), { kind: 'post', surface: 'wood' }); return { x, y, z, rot }; },
    wire(list) { const ps = list.map(([x, z], i) => { const a = list[Math.min(i + 1, list.length - 1)], b = list[Math.max(i - 1, 0)]; return this.post(x, z, { rot: Math.atan2(a[0] - b[0], a[1] - b[1]) }); }), pts = []; for (let i = 0; i + 1 < ps.length; i++) for (const o of [-0.85, -0.28, 0.28, 0.85]) { const a = ps[i], b = ps[i + 1], L = Math.hypot(b.x - a.x, b.z - a.z), ax = a.x + Math.cos(a.rot) * o, az = a.z - Math.sin(a.rot) * o, bx = b.x + Math.cos(b.rot) * o, bz = b.z - Math.sin(b.rot) * o; const sag = (0.026 + 0.008 * Math.abs(Math.sin(i * 7.7 + o * 9))) * L; for (let k = 0; k < 14; k++) for (const u of [k / 14, (k + 1) / 14]) pts.push(ax + (bx - ax) * u, a.y + 6.9 + (b.y - a.y) * u - sag * 4 * u * (1 - u), az + (bz - az) * u); }
      const l = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)), wireMat); l.frustumCulled = false; root.add(l); },
    /** a model that only stands there: models = part names; shapes = colliders in its own frame */
    fixture(file, names, x, z, { rot = 0, y = null, s = 1, shapes = [], surface = 'metal', who = {} } = {}) { const g = models.group(file, ...names); const gy = y === null ? land.height(x, z) : y; g.position.set(x, gy, z); g.rotation.y = rot; g.scale.setScalar(s); g.traverse((o) => { o.castShadow = o.receiveShadow = true; }); root.add(g); const cols = []; Q.setFromAxisAngle(UP, rot); for (const [t, ...a] of shapes) { const C = RAPIER.ColliderDesc, d = t === 'box' ? C.cuboid(a[0], a[1], a[2]) : C.cylinder(a[0], a[1]), o = t === 'box' ? a.slice(3) : a.slice(2); P.set(o[0] || 0, o[1] || 0, o[2] || 0).applyQuaternion(Q); d.setTranslation(x + P.x, gy + P.y, z + P.z).setRotation({ x: Q.x, y: Q.y, z: Q.z, w: Q.w }); cols.push(physics.fixed(d, { kind: 'fixture', surface, ...who })); } g.userData.cols = cols; return g; },

    // ── light ──
    lamp(x, y, z, { color = 0xffb05a, power = 60, size = 2.4, on = true, flicker = 0 } = {}) { const key = color; if (!glowMat.has(key)) glowMat.set(key, new THREE.SpriteMaterial({ map: glowTex(), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false })); const s = new THREE.Sprite(glowMat.get(key).clone()); s.position.set(x, y, z); s.scale.setScalar(size); s.renderOrder = 18; root.add(s); const L = { x, y, z, color, power, size, on, flicker, s, k: on ? 1 : 0 }; this.lamps.push(L); return L; },

    // ── what happens where ──
    checkpoint(c) { this.checkpoints.push({ r: 5, yaw: 0, ...c }); return c; },
    zone(where, fn, { again = false } = {}) { const z = { ...where, fn, again, done: false }; this.zones.push(z); return z; },
    use(u) { const x = { r: 2.2, when: () => true, hold: 0, ...u }; this.uses.push(x); return x; },
    tick(fn) { this.ticks.push(fn); },
    in(z, x, zz) { return z.r ? Math.hypot(x - z.x, zz - z.z) < z.r : Math.abs(x - z.x) < z.w / 2 && Math.abs(zz - z.z) < z.d / 2; },
    update(dt) {
      const P0 = G.player; for (const z of this.zones) if (!z.done && P0.alive && this.in(z, P0.x, P0.z) && (z.minY === undefined || P0.y > z.minY) && (z.maxY === undefined || P0.y < z.maxY)) { if (!z.again) z.done = true; z.fn(z); }
      for (const f of this.ticks) f(dt);
      for (const l of this.lamps) { l.k += ((l.on ? 1 : 0) - l.k) * Math.min(1, dt * 14); const f = l.flicker && Math.random() < l.flicker ? 0.3 : 1; l.s.material.opacity = 0.75 * l.k * f; if (l.k > 0.05 && l.power) env.lampAt(l.x, l.y, l.z, l.color, l.power * l.k * f * env.look.lamps, G.player.alive ? P.set(P0.x, P0.y + 1, P0.z) : G.camera.position, l.far); }
    },
    dispose() { scene.remove(root); root.traverse((o) => { if (o.isLineSegments) o.geometry.dispose(); }); },
  };
  return W;
}
let gt = null;
export function glowTex() { if (gt) return gt; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [k, a] of [[0, 1], [0.05, 0.85], [0.13, 0.30], [0.32, 0.09], [0.62, 0.022], [1, 0]]) r.addColorStop(k, `rgba(255,255,255,${a})`); g.fillStyle = r; g.fillRect(0, 0, 128, 128); gt = new THREE.CanvasTexture(c); gt.colorSpace = THREE.NoColorSpace; return gt; }
