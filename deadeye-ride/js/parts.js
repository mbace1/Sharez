// parts.js: everything on the ride that has a shape. The men are Dustwake's drifter in other
// clothes, the stone and the cactus are Dustwake's too; the horse and the train are made here.
import * as THREE from 'three';
import { GLTFLoader } from '../../dustwake/vendor/three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from '../../dustwake/vendor/three/examples/jsm/utils/BufferGeometryUtils.js';
import { dress } from '../../dustwake/js/materials.js';
import { build, surface, ALL, ID } from '../../dustwake/js/wardrobe.js';
import { Mix, BONES } from '../../dustwake/js/motion.js';
import { rng } from '../../dustwake/js/util.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = (h) => new THREE.Color(h);
export const BASE = new URL('../../dustwake/models/', import.meta.url).href;
export async function loadFiles(on = () => {}) {
  const L = new GLTFLoader(), out = {}, F = ['hero', 'stone', 'growth', 'arms']; let n = 0;
  await Promise.all(F.map(async (f) => { out[f] = (await L.loadAsync(BASE + f + '.glb')).scene; on(++n / F.length); }));
  return { out, get(f, name) { const o = out[f].getObjectByName(name); if (!o) throw new Error(`no ${f}/${name}`); return o; } };
}

// ── shapes ──
/** paint a geometry one colour, with a little life in it */
export function tint(g, hex, vary = 0.0, r = Math.random) { const c = C(hex), n = g.attributes.position.count, a = new Float32Array(n * 3), k = 1 + (r() - 0.5) * vary; for (let i = 0; i < n; i++) { a[i * 3] = c.r * k; a[i * 3 + 1] = c.g * k; a[i * 3 + 2] = c.b * k; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
const clean = (g) => { g = g.index ? g : (g.setIndex([...Array(g.attributes.position.count).keys()]), g); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k); return g; };
export class Pile {
  constructor(seed = 1) { this.g = []; this.r = rng(seed); }
  add(g, hex, m, vary = 0.25) { g = clean(g); if (m) g.applyMatrix4(m); this.g.push(tint(g, hex, vary, this.r)); return this; }
  box(x, y, z, w, h, d, hex, rot, vary) { const m = new THREE.Matrix4(); if (rot) m.makeRotationFromEuler(new THREE.Euler(...rot)); m.setPosition(x, y, z); return this.add(new THREE.BoxGeometry(w, h, d), hex, m, vary); }
  /** a round thing with its middle at x, y, z, lying along `axis` */
  cyl(x, y, z, r0, r1, len, hex, axis = 'z', seg = 20, open = false) { const g = new THREE.CylinderGeometry(r1, r0, len, seg, 1, open); if (axis === 'z') g.rotateX(Math.PI / 2); if (axis === 'x') g.rotateZ(Math.PI / 2); return this.add(g, hex, new THREE.Matrix4().makeTranslation(x, y, z), 0.05); }
  done() { return mergeGeometries(this.g); }
}
/** a skin over rings: [[x, y, z, rx, ry, tilt], …]; each ring stands across the way the line goes, tilt radians off upright */
function loft(rings, seg = 12) {
  const p = [], ix = [], n = rings.length;
  rings.forEach(([x, y, z, rx, ry, t = 0]) => { for (let i = 0; i < seg; i++) { const a = i / seg * Math.PI * 2, u = Math.sin(a) * rx, v = Math.cos(a) * ry; p.push(x + u, y + v * Math.cos(t), z - v * Math.sin(t)); } });
  for (let j = 0; j + 1 < n; j++) for (let i = 0; i < seg; i++) { const a = j * seg + i, b = j * seg + (i + 1) % seg, c = a + seg, d = b + seg; ix.push(a, b, d, a, d, c); }
  for (const [j, f] of [[0, 1], [n - 1, 0]]) { const k = p.length / 3, r = rings[j]; p.push(r[0], r[1], r[2]); for (let i = 0; i < seg; i++) { const a = j * seg + i, b = j * seg + (i + 1) % seg; ix.push(...(f ? [k, b, a] : [k, a, b])); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}

// ── men ──
const CORE = ['leg_l', 'leg_r', 'seat', 'belt', 'boot_l', 'boot_r', 'sole_l', 'sole_r', 'shirt', 'glove_l', 'glove_r', 'sleeve_l', 'sleeve_r', 'jacket', 'head', 'hair', 'collar', 'halfbelt'];
const FOLK = {
  hero: { wear: [...CORE, 'skirt_l', 'skirt_r', 'cape', 'scarf', 'scarf_a', 'scarf_b', 'hat', 'hatband', 'straps', 'flap_l', 'flap_r'], tint: { scarf: '#c2281a', coat: '#1f5a58', felt: '#a8905c', cloth_dark: '#3a2a22' } },
  red: { wear: [...CORE, 'scarf', 'scarf_a', 'hat', 'hatband', 'beard'], tint: { coat: '#33231a', cloth_dark: '#2a2f3a', scarf: '#a01c12', felt: '#15110e' } },
  tan: { wear: [...CORE, 'cape', 'scarf', 'hat', 'hatband', 'straps'], tint: { coat: '#7d5a34', cloth_dark: '#4a3422', scarf: '#d8c8a2', felt: '#6b4a2a' } },
  blue: { wear: [...CORE, 'skirt_l', 'skirt_r', 'scarf', 'scarf_b', 'hat', 'hatband'], tint: { coat: '#2b3a52', cloth_dark: '#54402c', scarf: '#c08a1c', felt: '#a58c62' } },
};
const manGeo = {}, FLUT = { value: new THREE.Vector2(0, 0) }; let skin = null;
export const flutter = FLUT.value, skinMat = () => skin || (skin = surface(FLUT));
const wide = (g) => { const p = g.attributes.position, si = g.attributes.skinIndex; for (let i = 0; i < p.count; i++) if (si.getX(i) === ID.hat) { p.setX(i, p.getX(i) * 1.14); p.setZ(i, (p.getZ(i) + 0.005) * 1.14 - 0.005); } return g; };
function bonesOf(list) { const b = {}; for (const [n, up, x, y, z] of list) { const o = new THREE.Bone(); o.name = n; o.userData.at = V(x, y, z); b[n] = o; if (up) { b[up].add(o); o.position.copy(o.userData.at).sub(b[up].userData.at); } else o.position.copy(o.userData.at); } return b; }
function skinned(geo, mat, list) { const B = bonesOf(list), m = new THREE.SkinnedMesh(geo, mat), r = new THREE.Group(); r.add(B[list[0][0]], m); r.updateMatrixWorld(true); m.bind(new THREE.Skeleton(list.map((b) => B[b[0]]))); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; return { root: r, mesh: m, B }; }
const QX = new THREE.Vector3(1, 0, 0), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), ea = new THREE.Euler(), DOWN = V(0, -1, 0), va = V(), vb = V();
export function makeMan(files, who = 'red', gun = 'pistol') {
  const geo = manGeo[who] || (manGeo[who] = wide(build(files, FOLK[who], who !== 'hero')));
  const M = skinned(geo, skinMat(), ALL), { B } = M, mix = new Mix(), set = (n, x, y = 0, z = 0) => B[n].quaternion.setFromEuler(ea.set(x, y, z)), add = (n, x, y = 0, z = 0) => B[n].quaternion.multiply(qa.setFromEuler(ea.set(x, y, z)));
  const g = gunMesh(gun); B.handR.add(g); g.position.set(0, -0.09, 0.02); M.gun = g;
  return Object.assign(M, {
    kind: 'man', who, set, add,
    /** one moment of a recorded act, or a few laid over each other: [[name, u, weight], …] */
    act(list) { mix.clear(); for (const [n, u, w] of list) mix.add(n, u, w); mix.done(); BONES.forEach(([n], i) => mix.get(i, B[n].quaternion)); B.hips.position.set(mix.h[0], 0.97 + mix.h[1], mix.h[2]); return M; },
    /** point an arm down a direction given in his own space; the elbow bends by `bend` */
    arm(s, d, bend = 0) { M.root.updateWorldMatrix(true, true); B['cla' + s].getWorldQuaternion(qb); M.root.getWorldQuaternion(qa); va.copy(d).normalize().applyQuaternion(qa).applyQuaternion(qb.invert()); B['arm' + s].quaternion.setFromUnitVectors(DOWN, va); set('fore' + s, -bend); set('hand' + s, 0); return M; },
    /** what hangs off him blows straight back; k: how hard */
    wind(t, k = 1) { const w = (f, p) => Math.sin(t * f + p); for (const [s, p] of [['L', 0], ['R', 1.7]]) { set(`tail${s}1`, 0.95 * k + 0.16 * w(9, p), 0, 0.08 * w(7, p)); set(`tail${s}2`, 0.25 * k + 0.24 * w(11, p - 1)); }
      set('scarfA1', 1.45 * k + 0.12 * w(8, 0), 0, 0.16 * w(6, 0.4)); set('scarfA2', 0.10 + 0.30 * w(10, -1.1), 0, 0.2 * w(7, -0.7)); set('scarfA3', 0.36 * w(11, -2.2)); set('scarfB1', 1.25 * k + 0.16 * w(9, 1), 0, -0.2 + 0.15 * w(7, 1)); set('scarfB2', 0.40 * w(11, 0)); FLUT.value.set(1.2, t * 26); return M; },
    /** sat on a horse going flat out */
    ride(u, lean = 0) { mix.clear(); mix.add('idle', 0, 1); mix.done(); BONES.forEach(([n], i) => mix.get(i, B[n].quaternion)); B.hips.position.set(0, 0.97, 0); const b = Math.sin(u * 6.283); set('hips', 0.30 + 0.06 * b, 0, lean); set('spine', 0.16 - 0.05 * b); set('chest', 0.10); set('neck', -0.25); set('head', -0.28 - 0.04 * b); for (const [s, k] of [['L', 1], ['R', -1]]) { set('leg' + s, -1.18, 0, 0.52 * k); set('shin' + s, 1.28 + 0.06 * b, 0, -0.18 * k); set('foot' + s, -0.42); set('toe' + s, 0); set('arm' + s, -0.62, 0, 0.16 * k); set('fore' + s, -0.95, 0.5 * -k, 0); set('hand' + s, 0); } return M; },
  });
}
let gunMat = null; const GUNS = {};
function gunMesh(kind) {
  if (!gunMat) gunMat = dress(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.7 }), { kind: 'metal', wear: 0.4, foot: 0, dust: 0, key: 'gun' });
  if (!GUNS[kind]) { const p = new Pile(3); if (kind === 'pistol') p.box(0, 0.02, 0.0, 0.034, 0.12, 0.05, 0x4a2c16, [0.0, 0, 0]).cyl(0, -0.05, 0.05, 0.034, 0.034, 0.08, 0x55585c, 'y', 8).cyl(0, -0.20, 0.062, 0.015, 0.015, 0.26, 0x55585c, 'y', 8).box(0, -0.06, 0.03, 0.028, 0.10, 0.05, 0x44474b);
    else p.box(0, 0.20, -0.02, 0.045, 0.34, 0.11, 0x5a3318, [0.12, 0, 0]).box(0, -0.10, 0.02, 0.045, 0.30, 0.075, 0x4a4c50).cyl(0, -0.56, 0.045, 0.017, 0.017, 0.75, 0x4c4e52, 'y', 8).box(0, -0.42, 0.015, 0.045, 0.38, 0.05, 0x5a3318);
    GUNS[kind] = p.done(); }
  const m = new THREE.Mesh(GUNS[kind], gunMat); m.castShadow = true; return m;
}

// ── the horse ── it faces +z, 1.55 m at the shoulder
const HB = [['body', null, 0, 1.25, 0], ['neck', 'body', 0, 1.36, 0.58], ['head', 'neck', 0, 1.98, 1.06], ['tailA', 'body', 0, 1.42, -0.88], ['tailB', 'tailA', 0, 1.18, -1.22]];
for (const [n, s, z] of [['FL', 1, 0.50], ['FR', -1, 0.50], ['HL', 1, -0.62], ['HR', -1, -0.62]]) { const h = n[0] === 'H', x = 0.15 * s; HB.push([n + 'a', 'body', x, h ? 1.18 : 1.10, z], [n + 'b', n + 'a', x, h ? 0.62 : 0.60, z + (h ? -0.12 : 0.02)], [n + 'c', n + 'b', x, 0.20, z + (h ? -0.06 : 0.02)]); }
const HI = Object.fromEntries(HB.map((b, i) => [b[0], i])), COATS = { bay: [0x5a2a12, 0x120b08], black: [0x17120f, 0x0a0807], dun: [0x9a7440, 0x2a1a0e], grey: [0x8f8a82, 0x3a3734], roan: [0x7d4630, 0x5b2a18] }, horseGeo = {};
function horseGeometry(coat) {
  if (horseGeo[coat]) return horseGeo[coat]; const [hide, hair] = COATS[coat], gs = [];
  const put = (g, hex, w) => { g = clean(g); const n = g.attributes.position.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), st = new Float32Array(n * 4), p = g.attributes.position, kind = hex === 'tack' ? 1 : hex === 'cloth' ? 0 : 3; tint(g, hex === 'tack' ? 0x3b1e10 : hex === 'cloth' ? 0x8c1d14 : hex, 0); for (let i = 0; i < n; i++) { const e = typeof w === 'string' ? [[w, 1]] : w(p.getX(i), p.getY(i), p.getZ(i)); e.forEach(([b, k], j) => { si[i * 4 + j] = HI[b]; sw[i * 4 + j] = k; }); st.set([kind, kind === 1 ? 0.6 : 0.66, 0, 0], i * 4); } g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.setAttribute('aStuff', new THREE.BufferAttribute(st, 4)); gs.push(g); };
  const S = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, duo = (a, b, k) => (k <= 0 ? [[a, 1]] : k >= 1 ? [[b, 1]] : [[a, 1 - k], [b, k]]);
  // barrel, chest and neck in one skin
  put(loft([[0, 1.30, -0.98, 0.05, 0.08], [0, 1.31, -0.93, 0.17, 0.21], [0, 1.28, -0.78, 0.265, 0.31], [0, 1.27, -0.55, 0.30, 0.335], [0, 1.225, -0.25, 0.30, 0.325], [0, 1.205, 0.10, 0.305, 0.345], [0, 1.235, 0.40, 0.285, 0.37, 0.12], [0, 1.30, 0.62, 0.235, 0.36, 0.4], [0, 1.43, 0.76, 0.165, 0.30, 0.72], [0, 1.60, 0.86, 0.125, 0.235, 0.88], [0, 1.78, 0.96, 0.10, 0.185, 0.9], [0, 1.94, 1.04, 0.088, 0.15, 0.8], [0, 2.03, 1.08, 0.06, 0.09, 0.7]], 16), hide, (x, y, z) => duo('body', 'neck', S(0.52, 0.80, z + (y - 1.36) * 0.5)));
  put(loft([[0, 2.03, 1.00, 0.04, 0.06, -0.9], [0, 2.01, 1.05, 0.092, 0.125, -0.95], [0, 1.95, 1.16, 0.098, 0.145, -0.85], [0, 1.85, 1.30, 0.075, 0.115, -0.8], [0, 1.74, 1.43, 0.058, 0.085, -0.8], [0, 1.66, 1.53, 0.062, 0.078, -0.8], [0, 1.62, 1.575, 0.04, 0.05, -0.8]], 12), hide, 'head');
  for (const s of [1, -1]) { const e = new THREE.ConeGeometry(0.038, 0.16, 6); e.rotateX(-0.25); e.translate(0.062 * s, 2.15, 1.02); put(e, hide, 'head'); }
  put(loft([[0, 1.50, 0.56, 0.012, 0.03, 0.9], [0, 1.64, 0.68, 0.034, 0.10, 0.9], [0, 1.84, 0.81, 0.036, 0.12, 0.9], [0, 2.02, 0.90, 0.034, 0.11, 0.6], [0, 2.13, 0.99, 0.030, 0.07, 0.1], [0, 2.12, 1.10, 0.02, 0.03, -0.6]], 8), hair, (x, y) => duo('neck', 'head', S(1.98, 2.1, y)));
  put(loft([[0, 1.45, -0.90, 0.035, 0.035], [0, 1.40, -1.02, 0.055, 0.06, 0.6], [0, 1.22, -1.20, 0.075, 0.09, 0.8], [0, 1.02, -1.40, 0.075, 0.10, 0.8], [0, 0.84, -1.58, 0.045, 0.06, 0.8], [0, 0.74, -1.68, 0.008, 0.01, 0.8]].reverse(), 8), hair, (x, y, z) => duo('tailA', 'tailB', S(-1.12, -1.32, z)));
  for (const [n, s] of [['FL', 1], ['FR', -1], ['HL', 1], ['HR', -1]]) { const h = n[0] === 'H', x = 0.15 * s, z = h ? -0.62 : 0.50, a = Math.PI / 2, W = (X, y) => (y > 0.41 ? duo(n + 'a', n + 'b', S(0.70, 0.54, y)) : duo(n + 'b', n + 'c', S(0.26, 0.14, y)));
    const up = h ? [[x * 0.95, 1.36, z - 0.03, 0.10, 0.20, a], [x * 1.05, 1.18, z + 0.0, 0.135, 0.235, a], [x * 1.05, 0.95, z + 0.0, 0.105, 0.165, a], [x, 0.76, z - 0.06, 0.066, 0.095, a], [x, 0.62, z - 0.12, 0.052, 0.075, a]] : [[x * 0.95, 1.30, z + 0.06, 0.09, 0.16, a], [x * 1.05, 1.10, z + 0.04, 0.095, 0.145, a], [x, 0.86, z + 0.03, 0.066, 0.09, a], [x, 0.60, z + 0.02, 0.05, 0.062, a]];
    put(loft([...up, [x, 0.46, up[up.length - 1][2] + 0.02, 0.036, 0.044, a], [x, 0.28, z + (h ? -0.075 : 0.02), 0.032, 0.040, a], [x, 0.19, z + (h ? -0.06 : 0.025), 0.044, 0.05, a], [x, 0.11, z + (h ? -0.03 : 0.05), 0.04, 0.048, a]].reverse(), 10), hide, W);
    { const p = gs[gs.length - 1].attributes, dark = C(hair); for (let i = 0; i < p.position.count; i++) { const k = S(0.62, 0.42, p.position.getY(i)); p.color.setXYZ(i, p.color.getX(i) * (1 - k) + dark.r * k, p.color.getY(i) * (1 - k) + dark.g * k, p.color.getZ(i) * (1 - k) + dark.b * k); } }
    const hoof = new THREE.CylinderGeometry(0.046, 0.066, 0.11, 10); hoof.translate(x, 0.055, z + (h ? -0.02 : 0.06)); put(hoof, 0x1b1512, n + 'c'); }
  // saddle, blanket, girth, bridle, reins
  put(loft([[0, 1.24, -0.44, 0.318, 0.35], [0, 1.225, -0.40, 0.33, 0.36], [0, 1.215, 0.16, 0.33, 0.365], [0, 1.215, 0.20, 0.315, 0.355]], 16), 'cloth', 'body'); { const g = gs[gs.length - 1], p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 1.06) { p.setX(i, p.getX(i) * 0.80); p.setY(i, 1.06); } }
  put(loft([[0, 1.60, -0.34, 0.16, 0.10], [0, 1.60, -0.30, 0.22, 0.14], [0, 1.555, -0.16, 0.20, 0.09], [0, 1.555, 0.02, 0.18, 0.09], [0, 1.62, 0.13, 0.09, 0.15], [0, 1.66, 0.16, 0.04, 0.10]], 12), 'tack', 'body');
  put(loft([[0, 1.21, -0.06, 0.318, 0.36], [0, 1.21, -0.05, 0.325, 0.367], [0, 1.21, 0.05, 0.325, 0.367], [0, 1.21, 0.06, 0.318, 0.36]], 16), 'tack', 'body');
  for (const s of [1, -1]) { const f = new THREE.BoxGeometry(0.03, 0.42, 0.24); f.translate(0.315 * s, 1.22, 0.0); put(f, 'tack', 'body'); const st = new THREE.BoxGeometry(0.05, 0.05, 0.15); st.translate(0.40 * s, 0.86, 0.18); put(st, 'tack', 'body'); const r = new THREE.CylinderGeometry(0.008, 0.008, 1.18, 4); r.rotateX(Math.PI / 2 + 0.05); r.translate(0.075 * s, 1.72, 0.82); put(r, 'tack', 'neck'); }
  put(loft([[0, 1.80, 1.365, 0.072, 0.108, -0.8], [0, 1.795, 1.37, 0.078, 0.114, -0.8], [0, 1.775, 1.395, 0.076, 0.11, -0.8], [0, 1.77, 1.40, 0.07, 0.104, -0.8]], 12), 'tack', 'head');
  return (horseGeo[coat] = mergeGeometries(gs));
}
export function makeHorse(coat = 'bay') {
  const H = skinned(horseGeometry(coat), skinMat(), HB), { B } = H, rx = (n, a, z = 0) => B[n].quaternion.setFromEuler(ea.set(a, 0, z));
  // a gallop: hind pair, then the leading fore; all four are off the ground once a stride
  return Object.assign(H, { kind: 'horse', gallop(u, k = 1) {
    const T = 6.2832, w = (o) => Math.sin((u + o) * T); B.body.position.y = 1.25 + 0.075 * w(0.62) * k; rx('body', 0.085 * w(0.30) * k); rx('neck', 0.20 - 0.16 * w(0.34) * k); rx('head', -0.10 + 0.12 * w(0.38) * k); rx('tailA', 0.80 + 0.14 * w(0.1), 0.12 * w(0.5)); rx('tailB', -0.10 + 0.22 * w(-0.1), 0.16 * w(0.3));
    for (const [n, o] of [['HL', 0.02], ['HR', 0.12], ['FL', 0.48], ['FR', 0.60]]) { const p = u + o, s = Math.sin(p * T), c = Math.cos(p * T), h = n[0] === 'H'; const fold = Math.max(0, c) ** 1.2; rx(n + 'a', (h ? -0.10 : -0.05) - 0.88 * s * k - (h ? 0 : 0.30 * fold)); rx(n + 'b', h ? (-0.15 - 0.2 * fold + 1.05 * fold * k + 0.25 * Math.max(0, -s)) : 1.55 * fold * k + 0.05); rx(n + 'c', (0.9 * fold + 0.35 * Math.max(0, -s) - 0.25 * Math.max(0, s)) * k); } return H; } });
}

// ── the train ── every car stands on y = 0 at its own middle, forward is +z
const woodM = {}, WOOD = (ax) => woodM[ax] || (woodM[ax] = dress(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86 }), { kind: 'wood', grain: { x: [0.45, 4.2, 4.2], y: [4.2, 0.45, 4.2], z: [4.2, 4.2, 0.45] }[ax], foot: 0.1, dust: 0.45, key: 'dewood' + ax }));
let ironM = null; const IRON = () => ironM || (ironM = dress(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.46, metalness: 0.55 }), { kind: 'metal', wear: 0.42, foot: 0.25, dust: 0.35, key: 'deiron' }));
const mesh = (p, m) => { const o = new THREE.Mesh(p.done(), m); o.castShadow = o.receiveShadow = true; return o; };
function truck(p, z, sp = 0) { for (const dz of [-0.85, 0.85]) for (const s of [-1, 1]) { p.cyl(s * 0.72, 0.46, z + dz, 0.44, 0.44, 0.12, 0x34302d, 'x', 20); p.cyl(s * 0.80, 0.46, z + dz, 0.16, 0.12, 0.10, 0x4a433c, 'x', 10); } for (const s of [-1, 1]) { p.box(s * 0.90, 0.50, z, 0.09, 0.20, 2.3, 0x2b2724); p.box(s * 0.92, 0.62, z, 0.12, 0.34, 0.5, 0x3a332c); } p.box(0, 0.62, z, 1.7, 0.16, 0.4, 0x2b2724); }
export function makeCar(kind, seed = 1) {
  const g = new THREE.Group(), r = rng(seed * 977), wx = new Pile(seed), wy = new Pile(seed + 1), wz = new Pile(seed + 2), ir = new Pile(seed + 3), W = kind === 'loco' || kind === 'tender' ? 2.7 : 3.5, jit = (h, k = 0.10) => C(h).multiplyScalar(1 + (r() - 0.5) * k * 2).getHex();
  const len = { box: 10.6, coach: 11.4, flat: 9.6, tender: 6.2, loco: 9.4, caboose: 8 }[kind]; g.userData.len = len; const L = len / 2;
  const deck = (y, hex) => { const n = Math.round(len / 0.24); for (let i = 0; i < n; i++) wx.box(0, y, -L + (i + 0.5) * len / n, W, 0.09, len / n - 0.012, jit(hex, 0.16)); };
  const under = () => { truck(ir, -L + 1.75); truck(ir, L - 1.75); for (const s of [-1, 1]) wz.box(s * 0.95, 0.98, 0, 0.16, 0.24, len - 0.1, 0x3a2516); ir.cyl(0, 0.72, 0, 0.17, 0.17, 1.2, 0x2f2b28); for (const e of [-1, 1]) { ir.box(0, 0.92, e * (L + 0.28), 0.22, 0.22, 0.7, 0x2f2b28); } };
  if (kind === 'box' || kind === 'coach' || kind === 'caboose') {
    under(); deck(1.12, 0x5a3a20); const paint = kind === 'coach' ? 0x6e1712 : kind === 'caboose' ? 0x8a2a14 : 0x7a3a1c, H = 2.25, y0 = 1.17, n = Math.round(len / 0.2);
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) wy.box(s * (W / 2 - 0.03), y0 + H / 2, -L + (i + 0.5) * len / n, 0.07, H, len / n - 0.012, jit(paint, 0.12));
    for (const e of [-1, 1]) for (let i = 0; i < 13; i++) wy.box(-W / 2 + (i + 0.5) * W / 13, y0 + H / 2 + 0.05, e * (L - 0.03), W / 13 - 0.012, H + 0.1, 0.07, jit(paint, 0.12));
    // the roof: boards across a low curve, a walk down the middle
    const R = 5.2, half = Math.asin((W / 2 + 0.12) / R), rows = 12, yt = y0 + H + 0.02; for (let i = 0; i < rows; i++) { const a = -half + (i + 0.5) * 2 * half / rows; wz.box(Math.sin(a) * R, yt + (Math.cos(a) - Math.cos(half)) * R, 0, 2 * half * R / rows - 0.012, 0.06, len + 0.16, jit(kind === 'coach' ? 0x4a3a30 : 0x6a4a30, 0.16), [0, 0, -a]); }
    const top = yt + (1 - Math.cos(half)) * R; g.userData.top = top + 0.10; for (const x of [-0.19, 0, 0.19]) wz.box(x, top + 0.075, 0, 0.17, 0.045, len + 0.3, jit(0x9a7446, 0.12)); for (let z = -L + 0.4; z < L; z += 1.3) wx.box(0, top + 0.035, z, 0.7, 0.05, 0.10, 0x5a3a20);
    if (kind === 'box') { for (const s of [-1, 1]) { for (let i = 0; i < 10; i++) wy.box(s * (W / 2 + 0.05), y0 + H / 2 - 0.05, -1 + (i + 0.5) * 0.2, 0.06, H - 0.25, 0.188, jit(0x8a4a24, 0.12)); ir.box(s * (W / 2 + 0.07), y0 + H - 0.10, 0.6, 0.05, 0.07, 3.6, 0x2b2724); wz.box(s * (W / 2 + 0.09), y0 + H / 2, 0, 0.04, 0.10, 2.0, 0x4a2a16, [s * 0.75, 0, 0]); for (const e of [-1, 1]) ir.box(s * (W / 2 + 0.01), y0 + H / 2, e * (L - 0.06), 0.07, H, 0.12, 0x2b2724); }
      for (const s of [-1, 1]) for (let k = 0; k < 6; k++) ir.box(s * (W / 2 + 0.09), y0 + 0.25 + k * 0.36, s * (L - 0.45), 0.03, 0.03, 0.45, 0x2b2724); }
    else { const nw = kind === 'coach' ? 8 : 3; for (const s of [-1, 1]) { for (let i = 0; i < nw; i++) { const z = -L + 1 + (i + 0.5) * (len - 2) / nw; wy.box(s * (W / 2 + 0.02), y0 + 1.32, z, 0.05, 0.98, 0.78, 0xc9a45c); ir.box(s * (W / 2 + 0.045), y0 + 1.32, z, 0.03, 0.82, 0.62, 0x1a2026); } wz.box(s * (W / 2 + 0.03), y0 + 0.62, 0, 0.05, 0.07, len, 0xc9a45c); wz.box(s * (W / 2 + 0.03), y0 + 2.02, 0, 0.05, 0.07, len, 0xc9a45c); }
      if (kind === 'coach') { wz.box(1.62, top - 0.10, 0, 0.05, 0.22, len - 0.4, 0x6e1712).box(-1.62, top - 0.10, 0, 0.05, 0.22, len - 0.4, 0x6e1712); } }
  }
  if (kind === 'flat') { under(); deck(1.14, 0x7d5a36); g.userData.top = 1.19; for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const z = -L + 0.6 + i * (len - 1.2) / 4; wy.box(s * (W / 2 - 0.05), 1.6, z, 0.10, 0.85, 0.12, 0x5a3a20); if (i < 4) wz.box(s * (W / 2 - 0.05), 1.85, z + (len - 1.2) / 8, 0.06, 0.16, (len - 1.2) / 4, jit(0x8a6238, 0.15)); }
    const crate = (x, y, z, w, h, d, hex) => { for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) wx.box(x + a * w / 2, y + h / 2, z + b * d / 2, a ? 0.05 : w, h, b ? 0.05 : d, jit(hex, 0.1)); wx.box(x, y + h, z, w + 0.04, 0.05, d + 0.04, jit(hex, 0.1)); for (const a of [-1, 1]) for (const b of [-1, 1]) wy.box(x + a * w / 2, y + h / 2, z + b * d / 2, 0.11, h + 0.02, 0.11, jit(0x6a4a2a)); };
    crate(0.55, 1.19, 1.2, 1.1, 0.95, 1.2, 0xa87c48); crate(-0.65, 1.19, 1.6, 0.95, 0.8, 0.95, 0x9a6e3e); crate(0.45, 2.17, 1.25, 0.8, 0.65, 0.8, 0xb08650); crate(-0.5, 1.19, -2.4, 1.2, 0.75, 1.0, 0xa87c48);
    for (const [x, z] of [[0.75, -2.0], [0.55, -2.85], [0.9, -3.4]]) { wy.cyl(x, 1.62, z, 0.27, 0.27, 0.86, 0x8c1d14, 'y', 14); for (const y of [1.30, 1.62, 1.94]) ir.cyl(x, y, z, 0.285, 0.285, 0.05, 0x2b2724, 'y', 14); } }
  if (kind === 'tender') { under(); deck(1.12, 0x2b2724); g.userData.top = 2.35; for (const s of [-1, 1]) ir.box(s * 1.28, 1.80, 0, 0.08, 1.35, len, 0x1f3a2c); for (const e of [-1, 1]) ir.box(0, 1.75, e * (L - 0.04), 2.6, 1.25, 0.08, 0x1f3a2c); for (const s of [-1, 1]) ir.box(s * 1.30, 2.50, 0, 0.12, 0.08, len + 0.05, 0xb08a3c); for (let i = 0; i < 46; i++) { const z = -L + 0.5 + r() * (len - 1), x = (r() - 0.5) * 2; wz.cyl(x, 2.0 + r() * 0.65 - Math.abs(x) * 0.25, z, 0.11, 0.10, 1.0 + r() * 0.4, jit(0x7a5632, 0.25), 'z', 7); } }
  if (kind === 'loco') { // its nose is at +z
    ir.cyl(0, 2.15, 1.1, 0.80, 0.80, 5.6, 0x23262a, 'z', 28); ir.cyl(0, 2.15, 4.0, 0.84, 0.84, 0.35, 0x17181a, 'z', 28); for (const z of [-1.2, 0.2, 1.6, 3.0]) ir.cyl(0, 2.15, z, 0.825, 0.825, 0.09, 0xb08a3c, 'z', 28);
    ir.cyl(0, 3.35, 3.6, 0.20, 0.24, 1.0, 0x17181a, 'y', 18); ir.cyl(0, 4.10, 3.6, 0.24, 0.62, 0.62, 0x17181a, 'y', 20); ir.cyl(0, 4.50, 3.6, 0.62, 0.46, 0.20, 0x17181a, 'y', 20); ir.cyl(0, 4.41, 3.6, 0.65, 0.65, 0.05, 0xb08a3c, 'y', 20);
    for (const [z, h] of [[1.0, 0.72], [-0.6, 0.62]]) { ir.cyl(0, 2.95 + h / 2, z, 0.33, 0.30, h, 0xb08a3c, 'y', 18); ir.add(new THREE.SphereGeometry(0.30, 16, 8, 0, 6.283, 0, 1.571), 0xb08a3c, new THREE.Matrix4().makeTranslation(0, 2.95 + h, z)); }
    ir.cyl(0, 3.15, 4.15, 0.24, 0.24, 0.4, 0x2b2724, 'z', 14); ir.box(0, 1.15, 0.4, 1.5, 0.25, 8.4, 0x17181a);
    for (const s of [-1, 1]) { for (const z of [-0.9, 1.1]) { ir.cyl(s * 0.72, 0.92, z, 0.90, 0.90, 0.14, 0x7a1812, 'x', 26, true); ir.cyl(s * 0.72, 0.92, z, 0.18, 0.18, 0.22, 0x7a1812, 'x', 12); for (let k = 0; k < 7; k++) ir.box(s * 0.72, 0.92, z, 0.07, 1.7, 0.07, 0x7a1812, [k * Math.PI / 7, 0, 0]); } for (const z of [3.0, 4.0]) ir.cyl(s * 0.72, 0.42, z, 0.40, 0.40, 0.12, 0x7a1812, 'x', 18); ir.cyl(s * 1.0, 0.95, 3.4, 0.26, 0.26, 1.0, 0x23262a, 'z', 14); ir.box(s * 1.12, 1.62, 0.5, 0.5, 0.06, 6.2, 0x3a2a1c); }
    for (const s of [-1, 1]) { ir.box(s * 1.22, 1.85, -3.3, 0.07, 1.1, 1.9, 0x1f3a2c); for (const z of [-2.4, -4.2]) ir.box(s * 1.22, 2.95, z, 0.08, 1.3, 0.12, 0x1f3a2c); } ir.box(0, 3.66, -3.4, 2.9, 0.09, 2.5, 0x17181a); ir.box(0, 2.2, -2.35, 2.4, 1.9, 0.08, 0x1f3a2c); deck(1.10, 0x2b2724);
    for (let i = -4; i <= 4; i++) ir.box(i * 0.15, 0.55, 5.0, 0.07, 0.10, 1.3, 0x7a1812, [0.62, i * 0.07, 0]); g.userData.top = 3.7; }
  if (wx.g.length) g.add(mesh(wx, WOOD('x'))); if (wy.g.length) g.add(mesh(wy, WOOD('y'))); if (wz.g.length) g.add(mesh(wz, WOOD('z'))); if (ir.g.length) g.add(mesh(ir, IRON()));
  g.userData.kind = kind; return g;
}
export { V, WOOD, IRON, loft, clean };
