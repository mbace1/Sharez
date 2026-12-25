// props.js: what the roof and the track throw at you. Each kind says one thing: over, under, or round.
import * as THREE from 'three';
import { Pile, makeCar } from './parts.js';
import { CAT } from './stage.js';
import { fbm3 } from '../../dustwake/js/util.js';

const RED = 0xb3271a, BONE = 0xe9d9b4, WOOD = 0x7a5532, DARK = 0x3a2a1e, IRON = 0x2b2724;
export function createProps(stage, TOP) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide }), { scene, own } = stage, V = (x, y, z) => new THREE.Vector3(x, y, z);
  const mesh = (p, cat = CAT.foe) => { const m = new THREE.Mesh(p.done(), mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return own(m, cat); };

  const make = {
    /** jump it: a row of trunks somebody lashed to the roof */
    low() { const p = new Pile(3); for (const [x, w, h, c] of [[-1.0, 0.92, 0.62, RED], [0, 1.0, 0.70, BONE], [1.02, 0.9, 0.58, RED]]) { p.box(x, h / 2, 0, w, h, 0.66, c); for (const s of [-0.28, 0.28]) p.box(x + s * w, h / 2, 0, 0.07, h + 0.03, 0.70, DARK); p.box(x, h * 0.66, 0, w + 0.03, 0.05, 0.70, DARK); } p.box(0, 0.36, 0, 3.3, 0.05, 0.05, DARK); return mesh(p); },
    /** slide under it: a striped timber over the track */
    high() { const p = new Pile(4); for (const s of [-1, 1]) { p.box(s * 3.1, (TOP + 3) / 2, 0, 0.30, TOP + 3, 0.30, WOOD); p.box(s * 2.5, TOP + 2.2, 0, 0.16, 1.7, 0.16, WOOD, [0, 0, s * -0.8]); } for (let i = 0; i < 12; i++) p.box(-3.0 + (i + 0.5) * 0.5, TOP + 1.72, 0, 0.5, 0.74, 0.34, i % 2 ? RED : BONE); for (let i = 0; i < 9; i++) p.box(-1.6 + i * 0.4, TOP + 1.28, 0, 0.05, 0.20 + (i % 3) * 0.05, 0.05, DARK); return mesh(p); },
    /** go round it: a mail crane, with the sack out over one side of the roof */
    side(s = 1) { const p = new Pile(5); p.box(s * 3.0, (TOP + 3.2) / 2, 0, 0.28, TOP + 3.2, 0.28, WOOD); p.box(s * 1.8, TOP + 2.9, 0, 2.7, 0.18, 0.18, WOOD); p.box(s * 0.95, TOP + 2.45, 0, 0.05, 0.9, 0.05, DARK); for (const [y, r0, r1, h, c] of [[2.02, 0.42, 0.16, 0.24, BONE], [1.62, 0.56, 0.42, 0.6, RED], [1.1, 0.60, 0.56, 0.5, BONE], [0.7, 0.44, 0.60, 0.34, RED]]) p.cyl(s * 0.95, TOP + y, 0, r1, r0, h, c, 'y', 16); return mesh(p); },
  };
  const pools = { low: [], high: [], left: [], right: [] };
  function get(kind) { let m = pools[kind].find((q) => !q.visible); if (!m) { m = kind === 'left' ? make.side(1) : kind === 'right' ? make.side(-1) : make[kind](); pools[kind].push(m); scene.add(m); } m.visible = true; return m; }
  for (const [k, n] of [['low', 3], ['high', 2], ['left', 1], ['right', 1]]) { const l = Array.from({ length: n }, () => get(k)); l.forEach((m) => { m.visible = false; }); }

  /** the hole in the mountain, L metres of it, with a cliff at both ends */
  function tunnel(L) {
    const N = Math.round(L / 1.6), M = 26, pos = [], ix = []; const ring = (z, i) => { const a = -0.25 + i / M * 3.64, r = 6.9 + 1.5 * fbm3(Math.cos(a) * 1.4, Math.sin(a) * 1.4, z * 0.16, 4) + 0.35 * fbm3(Math.cos(a) * 6, Math.sin(a) * 6, z * 0.8, 3); return [Math.cos(a) * r, Math.sin(a) * r * 1.2 + 0.6]; };
    const sheet = (rows, at) => { const b = pos.length / 3; for (let j = 0; j <= rows; j++) for (let i = 0; i <= M; i++) pos.push(...at(j, i)); for (let j = 0; j < rows; j++) for (let i = 0; i < M; i++) { const a = b + j * (M + 1) + i, c = a + M + 1; ix.push(a, a + 1, c, a + 1, c + 1, c); } };
    sheet(N, (j, i) => { const z = j / N * L, [x, y] = ring(z, i); return [x, y, z]; });
    for (const [z0, d] of [[0, 1], [L, -1]]) sheet(9, (j, i) => { const k = j / 9, [x, y] = ring(z0, i), f = 1 + k * 9, n = fbm3(x * f * 0.12, y * f * 0.12, z0, 4); return [x * f, y * (1 + k * 6) + n * 5 * k, z0 + d * (k * k * 26 + n * 7 * Math.min(1, k * 3))]; });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); const c = new Float32Array(pos.length); for (let i = 0; i < c.length; i += 3) { const k = 0.8 + 0.4 * fbm3(pos[i] * 0.2, pos[i + 1] * 0.5, pos[i + 2] * 0.2, 2); c[i] = 0.42 * k; c[i + 1] = 0.21 * k; c[i + 2] = 0.13 * k; } g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.receiveShadow = true; m.visible = false; own(m, CAT.rock); scene.add(m); return m;
  }

  /** Iron Jack: the locomotive in armour, on the next track */
  function jack() {
    const J = new THREE.Group(), loco = makeCar('loco', 9), ten = makeCar('tender', 5), p = new Pile(4), side = -1; ten.position.z = -8.6; J.add(loco, ten);
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) p.box(s * 1.42, 2.1, -1.4 + i * 1.32, 0.12, 2.1, 1.24, i % 2 ? 0x6a2018 : 0x3a3634, [0, 0, s * -0.10]);
    for (let i = -3; i <= 3; i++) p.add(new THREE.ConeGeometry(0.13, 1.1, 7).rotateX(1.5), 0x8d857c, new THREE.Matrix4().makeTranslation(i * 0.36, 0.9 + 0.05 * Math.abs(i), 5.2));
    for (const [y, z] of [[4.0, -2.5], [5.35, -2.5]]) p.cyl(side * 1.55, y, z, 0.34, 0.34, 1.5, 0x1a1a1c, 'x', 18).cyl(side * 2.25, y, z, 0.42, 0.42, 0.16, 0x8a6a30, 'x', 18); p.box(side * 1.1, 4.4, -2.5, 0.9, 3.0, 1.1, 0x3a3634);
    J.add(new THREE.Mesh(p.done(), mat)); const hots = [];
    J.traverse((o) => { if (o.isMesh) { o.material = mat; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } }); own(J, CAT.worm);
    for (const y of [4.0, 5.35]) { const h = new THREE.Mesh(new THREE.CircleGeometry(0.33, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(0, 0, 0) })); h.position.set(side * 2.35, y, -2.5); h.rotation.y = side * Math.PI / 2; J.add(h); hots.push(h); }
    const t = new Pile(8); for (const s of [-1, 1]) t.box(s * 0.72, 0.13, 40, 0.07, 0.12, 200, 0x8d857c); for (let i = 0; i < 320; i++) t.box(0, 0, -60 + i * 0.62, 2.7, 0.14, 0.26, 0x5a3d26); const rail = mesh(t, CAT.track); J.visible = rail.visible = false; scene.add(J, rail); return { J, rail, hots, muzzle: (i, o) => hots[i].getWorldPosition(o) };
  }
  return { get, pools, tunnel, jack };
}
