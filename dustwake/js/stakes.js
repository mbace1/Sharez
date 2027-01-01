// stakes.js — light things that stand in the sand so that you can see what goes by
// underneath: fence posts, survey flags, boards on the ground. They shake as the
// ridge comes, lean as it lifts them, and go down in a row behind it. A chapter
// places them; worm.js sets them going. Nothing here is solid: you can run through
// a post, and it will not send a plank flying.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/three/examples/jsm/utils/BufferGeometryUtils.js';
import { dress } from './materials.js';
import { clamp, rng } from './util.js';

const MAX = 80;
const paint = (g, r, gr, b) => { g = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal') g.deleteAttribute(a); const n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { c[i * 3] = r; c[i * 3 + 1] = gr; c[i * 3 + 2] = b; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };
const SHAPES = {
  // weathered cedar, a bit crooked, with the wire staples on it
  fence: () => mergeGeometries([paint(new THREE.CylinderGeometry(0.050, 0.075, 1.75, 6).translate(0, 0.60, 0), 0.34, 0.25, 0.17), paint(new THREE.BoxGeometry(0.03, 0.05, 0.17).translate(0, 1.28, 0), 0.10, 0.09, 0.08), paint(new THREE.BoxGeometry(0.03, 0.05, 0.17).translate(0, 0.76, 0), 0.10, 0.09, 0.08)]),
  flag: () => { const f = new THREE.PlaneGeometry(0.46, 0.27, 3, 1), p = f.attributes.position; for (let i = 0; i < p.count; i++) { const u = (p.getX(i) + 0.23) / 0.46; p.setZ(i, 0.05 * Math.sin(u * 5)); p.setY(i, p.getY(i) * (1 - 0.35 * u) - 0.10 * u * u); } f.computeVertexNormals(); const b = f.clone(); b.scale(1, 1, 1); { const ix = b.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } b.computeVertexNormals(); } for (const g of [f, b]) g.translate(0.25, 1.32, 0); return mergeGeometries([paint(new THREE.CylinderGeometry(0.014, 0.018, 1.9, 5).translate(0, 0.55, 0), 0.52, 0.42, 0.26), paint(f, 0.80, 0.13, 0.03), paint(b, 0.70, 0.10, 0.03)]); },
  board: () => mergeGeometries([paint(new THREE.BoxGeometry(0.24, 0.045, 1.9), 0.36, 0.27, 0.18)]),
};

// a flag right in front of the lens is a red wall: that one is not drawn
const NOSE = { normal: '', position: 'if (length((modelViewMatrix * instanceMatrix * vec4(0.0, 1.3, 0.0, 1.0)).xyz) < 2.0) transformed *= 0.0;' };

export function createStakes({ G, scene, models, physics, land, flock }) {
  void models; void physics; void flock;
  const sets = {}, wires = []; let wire = null, awake = false, quiet = 0, seed = 1;
  const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), S = new THREE.Vector3(1, 1, 1), A = new THREE.Vector3(), B = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), ax = new THREE.Vector3();
  function set(kind) {
    if (sets[kind]) return sets[kind]; const m = dress(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), kind === 'flag' ? { kind: 'cloth', foot: 0, dust: 0, key: 'flag', vertex: NOSE } : { kind: 'wood', grain: kind === 'board' ? [5, 5, 0.45] : [5, 0.55, 5], foot: kind === 'board' ? 0.03 : 0.22, dust: 0.3 });
    const mesh = new THREE.InstancedMesh(SHAPES[kind](), m, MAX); mesh.count = 0; mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; scene.add(mesh); return (sets[kind] = { mesh, list: [], kind });
  }
  /** lean is how far it has gone over (lx, lz: which way and how much, in radians), v how fast */
  const stand = (o) => { o.lx = o.rx; o.lz = o.rz; o.vx = o.vz = 0; o.down = false; o.go = 0; o.sink = 0; o.up = 0; };
  function put(s, o, i) {
    const t = Math.hypot(o.lx, o.lz); let y = land.height(o.x, o.z) + land.swell(o.x, o.z) + o.up - o.sink; Q.setFromAxisAngle(UP, o.yaw);
    if (s.kind === 'board') { const e = 0.8, sx = Math.sin(o.yaw), cz = Math.cos(o.yaw), h = (k) => land.height(o.x + sx * k, o.z + cz * k) + land.swell(o.x + sx * k, o.z + cz * k), a = h(-e), b = h(e); y = Math.max(y, (a + b) / 2 + o.up) + 0.03; Q.premultiply(Q2.setFromAxisAngle(ax.set(cz, 0, -sx), -Math.atan2(b - a, 2 * e))); }
    if (t > 1e-4) Q.premultiply(Q2.setFromAxisAngle(ax.set(o.lz / t, 0, -o.lx / t), t)); s.mesh.setMatrixAt(i, M.compose(P.set(o.x, y, o.z), Q, S.setScalar(o.s))); s.mesh.instanceMatrix.needsUpdate = true;
    if (s.kind === 'fence') { o.tx = ax.set(0, 1, 0).applyQuaternion(Q).x; o.ty = ax.y; o.tz = ax.z; o.by = y; }
  }
  function string() {
    if (!wires.length) return; if (!wire) { const g = new THREE.CylinderGeometry(0.008, 0.008, 1, 3, 1, true); wire = new THREE.InstancedMesh(g, dress(new THREE.MeshStandardMaterial({ color: 0x3a2c22, roughness: 0.6, metalness: 0.5 }), { foot: 0, dust: 0 }), MAX * 2); wire.frustumCulled = false; scene.add(wire); }
    let n = 0; for (const [a, b] of wires) for (const h of [1.28, 0.76]) { if (n >= MAX * 2) break; A.set(a.x + a.tx * h, a.by + a.ty * h, a.z + a.tz * h); B.set(b.x + b.tx * h, b.by + b.ty * h, b.z + b.tz * h); const L = A.distanceTo(B); wire.setMatrixAt(n++, M.compose(P.lerpVectors(A, B, 0.5), Q.setFromUnitVectors(UP, B.sub(A).normalize()), S.set(1, L, 1))); } wire.count = n; wire.instanceMatrix.needsUpdate = true; S.set(1, 1, 1);
  }
  return {
    /** a line of posts through [[x, z], ...]; kind: 'fence' | 'flag' | 'board' */
    row(points, { kind = 'fence', every = 2.6 } = {}) {
      const s = set(kind), r = rng(++seed * 77); let last = null, left = 0;
      const add = (x, z, yaw) => { if (s.list.length >= MAX || !land.inside(x, z)) return; if (land.rockAt(x, z) > 0.4 || land.quickAt(x, z) > 0.2 || (G.world && G.world.stoneAt(x, z, 0.2))) { last = null; return; } const o = { x, z, yaw: yaw + (kind === 'board' ? (r() - 0.5) * 1.6 : (r() - 0.5) * 0.3), s: 0.9 + r() * 0.2, rx: kind === 'board' ? 0 : (r() - 0.5) * 0.16, rz: kind === 'board' ? 0 : (r() - 0.5) * 0.16 }; stand(o); s.list.push(o); s.mesh.count = s.list.length; put(s, o, s.list.length - 1); if (kind === 'fence') { if (last) wires.push([last, o]); last = o; } };
      if (points.length === 1) add(points[0][0], points[0][1], r() * 6.28);
      for (let i = 0; i + 1 < points.length; i++) { const [x0, z0] = points[i], [x1, z1] = points[i + 1], L = Math.hypot(x1 - x0, z1 - z0), yaw = Math.atan2(x1 - x0, z1 - z0); for (let d = left; d <= L + 1e-6; d += every) { add(x0 + (x1 - x0) * d / L, z0 + (z1 - z0) * d / L, yaw); left = d + every - L; } }
      string();
    },
    /** something big went by at (x, z), heading that way: r is how wide, k how hard, 0..1 */
    pass(x, z, r, k, yaw) {
      const sx = Math.sin(yaw), cz = Math.cos(yaw);
      for (const kind in sets) for (const o of sets[kind].list) { const dx = o.x - x, dz = o.z - z, d = Math.hypot(dx, dz); if (d > r * 3.2) continue; awake = true; const f = 1 - d / (r * 3.2), side = dx * cz - dz * sx, away = side >= 0 ? 1 : -1;
        o.shake = Math.max(o.shake || 0, f * k);                                  // it hums before the thing gets there
        if (d < r * 1.5 && !o.down && kind !== 'board') { o.down = true; o.go = 0.05 + 0.20 * d / r; o.fx = cz * away * 0.75 + sx * 0.65; o.fz = -sx * away * 0.75 + cz * 0.65; } else if (d < r * 1.1 && kind === 'board' && !(o.up > 0)) { o.vy = 2.2 + 3.2 * k * Math.random(); o.up = 0.01; o.vx = (Math.random() - 0.5) * 9; o.vz = (Math.random() - 0.5) * 9; }
        if (quiet <= 0 && f * k > 0.25) { quiet = 0.17; G.sfx.rattle?.(G.earAt(o.x, o.z), f * k); } }
    },
    /** a blast or a landing near by: everything standing goes over, away from it */
    knock(x, z, r) { for (const kind in sets) for (const o of sets[kind].list) { const dx = o.x - x, dz = o.z - z, d = Math.hypot(dx, dz); if (d > r) continue; awake = true; if (kind === 'board') { o.up = 0.01; o.vy = 5 * (1 - d / r) + 1; o.vx = (Math.random() - 0.5) * 14; o.vz = (Math.random() - 0.5) * 14; } else if (!o.down) { o.down = true; o.go = d * 0.012; o.fx = dx / (d + 0.1); o.fz = dz / (d + 0.1); } } },
    update(dt) {
      quiet -= dt; if (!awake) return; awake = false;
      for (const kind in sets) { const s = sets[kind]; s.list.forEach((o, i) => { let live = false;
        if (kind === 'board') { if (o.up > 0) { live = true; o.vy -= 15 * dt; o.up += o.vy * dt; o.lx += o.vx * dt * 0.4; o.lz += o.vz * dt * 0.4; if (o.up <= 0) { o.up = 0; o.vx = o.vz = 0; o.lx *= 0.1; o.lz *= 0.1; o.yaw += (Math.random() - 0.5) * 0.6; G.fx.dust(o.x, land.height(o.x, o.z), o.z, 2, 0.7); G.sfx.knock('wood', G.earAt(o.x, o.z), 0.35); } } }
        else if (o.down) { if (o.go > 0) { o.go -= dt; live = true; } else { const t = Math.hypot(o.lx, o.lz), flat = 1.44; if (t < flat) { live = true; const a = (1.2 + 9 * Math.sin(Math.min(1.5, t))) * dt; o.vx += o.fx * a; o.vz += o.fz * a; o.lx += o.vx * dt; o.lz += o.vz * dt; if (Math.hypot(o.lx, o.lz) >= flat) { const q = flat / Math.hypot(o.lx, o.lz); o.lx *= q; o.lz *= q; G.fx.dust(o.x + o.fx, land.height(o.x, o.z), o.z + o.fz, 3, 0.8); G.sfx.knock('wood', G.earAt(o.x, o.z), 0.4); } } } }
        if (o.shake > 0.004) { live = true; o.shake *= 1 - 2.2 * dt; if (!o.down && kind !== 'board') { o.vx += ((o.rx - o.lx) * 160 - o.vx * 5) * dt + (Math.random() - 0.5) * 9 * o.shake * dt * 9; o.vz += ((o.rz - o.lz) * 160 - o.vz * 5) * dt + (Math.random() - 0.5) * 9 * o.shake * dt * 9; o.lx = clamp(o.lx + o.vx * dt, -0.5, 0.5); o.lz = clamp(o.lz + o.vz * dt, -0.5, 0.5); } }
        else if (land.swell(o.x, o.z) > 0.01) live = true;
        if (live || o.live) put(s, o, i); o.live = live; awake = awake || live; }); }
      string();
    },
    draw() {},
    /** back up, for another try */
    reset() { for (const kind in sets) sets[kind].list.forEach((o, i) => { o.shake = 0; stand(o); put(sets[kind], o, i); }); string(); },
    dispose() { for (const kind in sets) { const m = sets[kind].mesh; scene.remove(m); m.geometry.dispose(); m.material.dispose(); m.dispose(); } if (wire) { scene.remove(wire); wire.geometry.dispose(); wire.material.dispose(); wire.dispose(); } },
  };
}
