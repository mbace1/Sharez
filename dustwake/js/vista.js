// vista.js — everything past the edge of the chapter that tells you how big the desert
// is: dunes the height of a town, sand blowing off their tops, light coming down through
// the dust, and in every chapter one enormous thing to walk toward. Nothing here is solid.
//
// A great dune is swept, not a height field: its crest is a line of its own points, so it
// stays a clean edge at any distance, with the sun on one side of it and not on the other.
// Three draw calls: the shapes, the blown sand, the light.
import * as THREE from 'three';
import { U, GLSL } from './materials.js';
import { rng, noise2, smooth, clamp } from './util.js';

const PI = Math.PI, SAND = 0, STONE = 1, IRON = 2, BONE = 3;

/** what stands on the horizon, by chapter. dunes: [bearing, metres past the edge of play, height, length, which way it runs]; bearing 0 is where the
 *  chapter leads, + is east (the left hand). one: the enormous thing, [name, bearing, metres past the edge, size, turned] */
const PLACES = {
  breakdown: { dunes: [[0.50, 40, 104, 360, 0.75], [1.2, 14, 112, 420, 0.10], [1.95, 20, 104, 400, -0.3], [-0.46, 60, 92, 340, -0.7], [-1.25, 16, 118, 440, -0.08], [-2.0, 24, 108, 400, 0.35], [2.9, 40, 92, 460, 1.4], [0.24, 520, 96, 620, 1.35], [-0.16, 430, 66, 420, 1.7]], one: ['arch', 0.02, 260, 1.15, 0] },
  mainstreet: { dunes: [[0.80, 30, 74, 330, 0.5], [1.55, 14, 92, 420, 0], [2.5, 30, 84, 380, -0.7], [-0.75, 34, 96, 380, -0.5], [-1.6, 16, 86, 420, 0.05], [-2.5, 24, 92, 400, 0.6], [3.14, 60, 70, 460, 1.55], [0.42, 420, 80, 520, 1.2], [-0.35, 460, 96, 640, 1.8]], one: ['ship', 0.02, 190, 1.05, 1.15] },
  pumpline: { dunes: [[0.45, 60, 92, 360, 0.8], [1.35, 14, 100, 440, 0.05], [2.1, 24, 96, 380, -0.4], [-0.5, 70, 100, 380, -0.6], [-1.4, 14, 104, 440, 0], [-2.1, 30, 90, 400, 0.5], [3.1, 40, 70, 420, 1.5], [0.2, 460, 84, 560, 1.3], [-0.3, 520, 80, 520, 1.8]], one: ['dish', -0.10, 130, 1, 0] },
  boneyard: { dunes: [[0.7, 40, 90, 340, 0.5], [1.5, 14, 96, 400, 0], [2.4, 24, 92, 380, -0.5], [-0.7, 60, 90, 360, -0.4], [-1.6, 16, 100, 400, 0.1], [-2.5, 24, 84, 380, 0.6], [3.14, 40, 74, 420, 1.55], [0.4, 380, 80, 520, 1.3]], one: ['digger', -0.12, 130, 1.05, 0.35] },
  mast: { dunes: [[1.0, 60, 96, 380, 0.6], [1.6, 14, 104, 420, 0], [2.4, 24, 96, 380, -0.5], [-1.0, 60, 100, 380, -0.6], [-1.6, 14, 104, 420, 0], [-2.4, 24, 92, 380, 0.5], [3.14, 40, 84, 440, 1.55], [0.45, 420, 90, 560, 1.3], [-0.40, 480, 90, 600, 1.8]], one: ['ship', -0.62, 240, 1.1, 0.6] },
  quarry: { /* and in front, past the hill, nothing */ dunes: [[1.05, 130, 70, 360, 0.6], [1.6, 14, 86, 400, 0], [2.5, 24, 92, 380, -0.5], [-1.05, 120, 74, 360, -0.6], [-1.6, 14, 90, 400, 0], [-2.5, 24, 80, 380, 0.5], [3.14, 30, 84, 420, 1.55]], one: ['tower', 0.10, 420, 1.1, 0] },
  mother: { pit: 90, dunes: [[0.75, 90, 96, 420, 0.5], [1.5, 14, 110, 440, 0], [2.3, 24, 104, 400, -0.5], [-0.7, 90, 104, 420, -0.5], [-1.5, 14, 116, 440, 0], [-2.3, 24, 100, 400, 0.6], [3.14, 30, 92, 440, 1.55], [0.36, 520, 84, 640, 1.2], [-0.42, 560, 96, 680, 1.9]], one: ['bones', -0.05, 230, 1.75, 0.95] },
  title: { box: [-70, 70, -48, 78], dunes: [[0.7, 60, 80, 360, 0.6], [-0.7, 40, 90, 360, -0.6], [1.6, 20, 70, 380, 0], [-1.6, 20, 76, 380, 0], [0.1, 300, 100, 620, 1.5], [3.1, 40, 60, 400, 1.5]], one: ['bones', 0.32, 110, 0.9, 0.95] },
};
PLACES.holdout = { ...PLACES.mainstreet, one: ['dish', -0.45, 150, 0.9, 0] };

/** triangles with a normal, a colour and what they are made of */
function heap() {
  const p = [], n = [], c = [], a = new THREE.Vector3(), b = new THREE.Vector3();
  const H = { p, n, c,
    tri(A, B, C, kind, shade = 1) { a.subVectors(B, A); b.subVectors(C, A); a.cross(b).normalize(); for (const v of [A, B, C]) { p.push(v.x, v.y, v.z); n.push(a.x, a.y, a.z); c.push(kind, shade, 0); } },
    /** a sheet of points, rows by columns; smooth inside, sharp wherever two sheets meet */
    sheet(rows, kind, shade = () => 1, flip = false, span = 0) {
      const R = rows.length, K = rows[0].length, N = rows.map((r) => r.map(() => new THREE.Vector3())), f = new THREE.Vector3(), quads = [];
      for (let i = 0; i + 1 < R; i++) for (let k = 0; k + 1 < K; k++) for (const t of [[[i, k], [i + 1, k], [i, k + 1]], [[i, k + 1], [i + 1, k], [i + 1, k + 1]]]) { const T = flip ? [t[0], t[2], t[1]] : t, V = T.map(([x, y]) => rows[x][y]); a.subVectors(V[1], V[0]); b.subVectors(V[2], V[0]); f.crossVectors(a, b); if (f.lengthSq() < 1e-6) continue; for (const [x, y] of T) N[x][y].add(f); quads.push(T); }
      for (const T of quads) for (const [x, y] of T) { const v = rows[x][y], m = f.copy(N[x][y]).normalize(); if (kind === SAND && m.y < 0) m.negate(); p.push(v.x, v.y, v.z); n.push(m.x, m.y, m.z); c.push(kind, shade(x / (R - 1), y / (K - 1)), x / (R - 1) * span); }
    },
    /** a beam from A to B, square, w wide */
    beam(A, B, w, kind, shade = 1, d = w) { const D = new THREE.Vector3().subVectors(B, A).normalize(), X = Math.abs(D.y) > 0.95 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0).cross(D).normalize(), Y = new THREE.Vector3().crossVectors(D, X), at = (P, s, t) => P.clone().addScaledVector(X, s * w / 2).addScaledVector(Y, t * d / 2), q = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (let i = 0; i < 4; i++) { const [s, t] = q[i], [u, v] = q[(i + 1) % 4], a1 = at(A, s, t), b1 = at(A, u, v), c1 = at(B, s, t), d1 = at(B, u, v); H.tri(a1, b1, c1, kind, shade); H.tri(c1, b1, d1, kind, shade); } },
    /** a tube through points, radii per point, rib = how it is flattened */
    tube(pts, rad, kind, { seg = 8, flat = 1, shade = 1 } = {}) { const rows = []; for (let i = 0; i < pts.length; i++) { const D = new THREE.Vector3().subVectors(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)]).normalize(), X = new THREE.Vector3(0, 1, 0).cross(D); if (X.lengthSq() < 1e-3) X.set(1, 0, 0); X.normalize(); const Y = new THREE.Vector3().crossVectors(D, X), r = []; for (let k = 0; k <= seg; k++) { const t = k / seg * 2 * PI; r.push(pts[i].clone().addScaledVector(X, Math.cos(t) * rad[i]).addScaledVector(Y, Math.sin(t) * rad[i] * flat)); } rows.push(r); } H.sheet(rows, kind, () => shade, true); },
    get tris() { return p.length / 9; } };
  return H;
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** one great dune: a long back on the windward side, a steep clean face on the other, and between them the crest */
function dune(H, crests, x, z, h, len, yaw, seed, seg, wind, floor, room, mid) {
  const dx = Math.sin(yaw), dz = Math.cos(yaw), px = dz, pz = -dx, lee = px * wind.x + pz * wind.y >= 0 ? 1 : -1, back = [], face = [], top = [], back_ = 7, face_ = 4;
  const crest = (t) => { t = clamp(t, 0, 1); const u = (t - 0.5) * len, end = Math.min(1, Math.sin(PI * t) * 1.6) ** 0.8, w = len * (0.075 * Math.sin(t * 7.5 + seed) + 0.10 * noise2(t * 2.7 + seed, 1.7) + 0.022 * Math.sin(t * 19 + seed * 2) + 0.15 * lee * (2 * t - 1) ** 2); return { u, y: Math.max(0.5, h * end * (0.90 + 0.17 * noise2(t * 2.4 + seed * 1.3, 9.2) + 0.025 * Math.sin(t * 19 + seed * 2 + 1))), x: x + dx * u + px * w, z: z + dz * u + pz * w }; };
  const put = (a, y, b) => V(a, Math.min(y, room(a, b)), b), soft = (q) => (1 - q) ** 1.35 * (1 + 0.22 * Math.sin(q * PI)), slip = (q) => 1 - q + 0.10 * q * q * (1 - q);
  for (let i = 0; i <= seg; i++) {
    const { u, y, x: cx, z: cz } = crest(i / seg), b = [], f = []; top.push(put(cx, floor + y, cz));
    for (let k = 0; k <= back_; k++) { const q = k / back_, r = y * 2.6 * q, s = 0.05 * y * Math.sin(u * 0.045 + q * 9 + seed) * q * (1 - q) * 4; b.push(put(cx - px * lee * r, floor + y * soft(q) + s - 6 * q, cz - pz * lee * r)); }
    for (let k = 0; k <= face_; k++) { const q = k / face_, r = y * 1.62 * q; f.push(put(cx + px * lee * r, floor + y * slip(q) - 6 * q, cz + pz * lee * r)); }
    back.push(b); face.push(f);
  }
  H.sheet(back, SAND, (a, b) => 1 - 0.25 * b, lee < 0, len); H.sheet(face, SAND, (a, b) => 0.94 - 0.2 * b, lee > 0, len); crests.push({ top, h });
  // spurs: lesser crests that leave the great one and come winding down toward you, one flank in the sun and one out of it. They are what says how far up it goes
  const s = px * (mid[0] - x) + pz * (mid[1] - z) >= 0 ? 1 : -1, run = s === lee ? 1.62 : 2.6, prof = s === lee ? slip : soft, under = (a, b) => { const c = crest((((a - x) * dx + (b - z) * dz) / len) + 0.5), r = ((a - c.x) * px + (b - c.z) * pz) * s, q = clamp(r / (c.y * run), 0, 1); return floor + c.y * prof(q) - 6 * q; }, rows = seg > 30 ? 18 : 11;
  for (const [t0, way] of h > 55 ? [[0.30 + 0.06 * Math.sin(seed), 0.75], [0.52 + 0.06 * Math.cos(seed * 3), -0.55], [0.70 + 0.05 * Math.sin(seed * 2), -0.9]] : [[0.45, 0.6]]) {
    const c = crest(t0), A = [], B = []; for (let i = 0; i <= rows; i++) {
      const q = i / rows, r = c.y * run * 0.88 * q, a = c.y * (way * 1.15 * q ** 1.3 + 0.20 * Math.sin(q * 6.5 + seed) * smooth(0, 0.25, q)), sx = c.x + px * s * r + dx * a, sz = c.z + pz * s * r + dz * a, up = 0.27 * c.y * smooth(-0.02, 0.30, q) * (1 - q) ** 0.85, wide = up * 1.75 + 2, ln = [], rn = [];
      for (let k = 0; k <= 4; k++) { const e = k / 4, hump = up * (1 - e) ** 1.08 - 7 * e * e * e; for (const [L, d] of [[ln, 1], [rn, -1]]) { const X = sx + dx * wide * e * d, Z = sz + dz * wide * e * d; L.push(put(X, under(X, Z) + hump, Z)); } } A.push(ln); B.push(rn);
    }
    H.sheet(A, SAND, () => 1, s > 0, c.y * 3); H.sheet(B, SAND, () => 1, s < 0, c.y * 3);
  }
}

// ── the enormous things. Each is built round its own foot, looking back at you, about a hundred metres tall ──
const ONES = {
  // a hole in the world, with the sun in it
  arch(H, r) {
    const N = 30, L = 14, rows = []; for (let i = 0; i <= N; i++) { const t = i / N, a = PI * (1.06 - 1.12 * t), sx = Math.cos(a) * 66 * (1 + 0.05 * Math.sin(t * 17)), sy = Math.max(-0.2, Math.sin(a)) * 104 + 2 * Math.sin(t * 23), leg = Math.abs(t - 0.5) * 2, R = 15 + 21 * leg ** 3 + 5 * noise2(t * 9, 3) + (t < 0.4 ? 4 : 0), row = [], ax = Math.cos(a), ay = Math.sin(a); for (let k = 0; k <= L; k++) { const q = k / L * 2 * PI, bed = 1 + 0.09 * Math.sign(Math.sin((sy + Math.sin(q) * ay * R) * 0.42)) + 0.12 * noise2(k % L * 1.7, i * 0.6), c = Math.cos(q) * R * bed, d = Math.sin(q) * R * 0.72 * bed; row.push(V(sx + ax * c, sy + ay * c, d)); } rows.push(row); } H.sheet(rows, STONE, () => 1, true);
    butte(H, 118, 10, 34, 74, 5, r); butte(H, -126, -14, 26, 52, 9, r); butte(H, 176, 40, 20, 34, 2, r); },
  // a ship, a long way from any water
  ship(H) {
    const L = 118, rows = [], at = (t, y) => { const bow = smooth(0.70, 1.0, t), stern = smooth(0.10, 0.0, t); return (15 * (1 - bow ** 1.6) * (1 - 0.35 * stern)) * (0.55 + 0.45 * smooth(-10, 14, y)) + 0.3 + (y > 10 ? bow * 2.5 : 0); }, heel = 0.19, trim = 0.085, T = (x, y, z) => { const y1 = y + z * Math.sin(trim), z1 = z; return V(x * Math.cos(heel) - y1 * Math.sin(heel), y1 * Math.cos(heel) + x * Math.sin(heel) + 3, z1); }, sheer = (t) => 21 + 9 * smooth(0.72, 1, t) + 2.5 * smooth(0.16, 0, t);
    for (const s of [1, -1]) { const R = []; for (let i = 0; i <= 26; i++) { const t = i / 26, r = []; for (let k = 0; k <= 5; k++) { const y = -10 + (sheer(t) + 10) * k / 5; r.push(T(s * at(t, y), y, (t - 0.5) * L + 7 * smooth(0.8, 1, t) * k / 5)); } R.push(r); } H.sheet(R, IRON, (a, b) => (b > 0.55 ? 0.55 : 1), s > 0); }
    { const R = []; for (let i = 0; i <= 26; i++) { const t = i / 26, y = sheer(t) - 1.2; R.push([T(at(t, y), y, (t - 0.5) * L + 7 * smooth(0.8, 1, t)), T(-at(t, y), y, (t - 0.5) * L + 7 * smooth(0.8, 1, t))]); } H.sheet(R, IRON, () => 0.8); } void rows;
    const box = (x0, x1, y0, y1, z0, z1, sh) => { const q = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; for (let i = 0; i < 4; i++) { const [a, b] = q[i], [c, d] = q[(i + 1) % 4]; H.tri(T(a, y0, b), T(a, y1, b), T(c, y0, d), IRON, sh); H.tri(T(c, y0, d), T(a, y1, b), T(c, y1, d), IRON, sh); } H.tri(T(x0, y1, z0), T(x0, y1, z1), T(x1, y1, z0), IRON, sh); H.tri(T(x1, y1, z0), T(x0, y1, z1), T(x1, y1, z1), IRON, sh); };
    box(-12, 12, 21, 28, -52, -30, 1.7); box(-11, 11, 28, 34, -50, -33, 1.8); box(-9, 9, 34, 39, -48, -36, 1.7); box(-15, 15, 39, 40.4, -47, -37, 1.4); box(-3.6, 3.6, 34, 51, -57, -50, 0.7); box(-3.8, 3.8, 45, 48, -57.2, -49.8, 2.4);
    for (const [z, y, w] of [[-8, 52, 1.1], [26, 54, 1.1]]) { H.beam(T(-7, 20, z), T(-7, y, z), w, IRON, 0.8); H.beam(T(7, 20, z), T(7, y, z), w, IRON, 0.8); H.beam(T(-8, y - 2, z), T(8, y - 2, z), w, IRON, 0.8); H.beam(T(-7, 26, z), T(-3, y + 8, z + 17), 0.8, IRON, 0.8); H.beam(T(7, 26, z), T(9, y - 6, z - 16), 0.8, IRON, 0.8); } H.beam(T(0, 40, -42), T(0, 58, -42), 0.8, IRON, 1); H.beam(T(0, 28, 56), T(0, 42, 58), 0.7, IRON, 1); },
  // the ear of something that stopped listening
  dish(H) {
    const c = V(0, 62, 0), ax = V(-0.42, 0.62, -0.66).normalize(), X = V(0, 1, 0).cross(ax).normalize(), Y = V(0, 0, 0).crossVectors(ax, X), at = (r, a, o = 0) => { const d = r * r / 92 - 9 + o; return c.clone().addScaledVector(X, Math.cos(a) * r).addScaledVector(Y, Math.sin(a) * r).addScaledVector(ax, d); }, gone = (a, q) => q > 0.62 && Math.abs(a - 4.1) < 0.36;
    for (let i = 0; i < 36; i++) for (let k = 0; k < 6; k++) { const a = i / 36 * 2 * PI, b = (i + 1) / 36 * 2 * PI, q = k / 6, r = (k + 1) / 6; if (gone(a, r)) continue; const A = at(46 * q, a), B = at(46 * r, a), C = at(46 * q, b), D = at(46 * r, b), sh = 1.5 + 0.4 * ((i * 7 + k * 3) % 5) / 5; H.tri(A, C, B, IRON, sh); H.tri(B, C, D, IRON, sh); H.tri(A, B, C, IRON, 0.55); H.tri(B, D, C, IRON, 0.55); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI; H.beam(at(12, a, -12), at(45, a, -0.8), 0.9, IRON, 0.7); H.beam(at(28, a, -7), at(28, a + PI / 6, -7), 0.7, IRON, 0.7); }
    const f = c.clone().addScaledVector(ax, 34); for (let i = 0; i < 4; i++) H.beam(at(38, i * PI / 2 + 0.6), f, 0.8, IRON, 0.8); H.tube([f.clone().addScaledVector(ax, -3), f.clone().addScaledVector(ax, 3)], [2.6, 2.6], IRON); H.tube([V(0, 26, 0), V(0, 48, 0)], [9, 7], IRON, { seg: 10 });
    for (const [x, z] of [[-20, -20], [20, -20], [20, 20], [-20, 20]]) { H.beam(V(x, -8, z), V(x * 0.3, 44, z * 0.3), 1.9, IRON, 0.8); const n = [z === x ? x : x, z]; void n; H.beam(V(x, 8, z), V(-z, 8, x), 1.0, IRON, 0.7); H.beam(V(x * 0.72, 22, z * 0.72), V(-z * 0.72, 22, x * 0.72), 0.9, IRON, 0.7); H.beam(V(x, 8, z), V(-z * 0.72, 22, x * 0.72), 0.7, IRON, 0.7); }
    H.tube([V(0, 25, 0), V(0, 27, 0)], [16, 16], IRON, { seg: 16 }); H.lamp = [f.clone().addScaledVector(ax, 5), 0xff3018]; },
  // the digger that made the hole, and was left in it: a wheel, two booms and the ropes that held them
  digger(H) {
    const B = (a, b, w, s = 0.9, d = w) => H.beam(V(...a), V(...b), w, IRON, s, d), hub = V(-78, 40, 0), R = 25, truss = (a, b, w, h, n) => { const A = V(...a), C = V(...b); for (let i = 0; i < n; i++) { const p = A.clone().lerp(C, i / n), q = A.clone().lerp(C, (i + 1) / n), lo = (P, s) => P.clone().add(V(0, 0, s * w)), hi = (P, s) => P.clone().add(V(0, h, s * w * 0.7)); for (const s of [1, -1]) { H.beam(lo(p, s), lo(q, s), 1.1, IRON, 0.9); H.beam(hi(p, s), hi(q, s), 1.1, IRON, 0.9); H.beam(lo(p, s), hi(q, s), 0.7, IRON, 0.8); H.beam(lo(q, s), hi(q, s), 0.7, IRON, 0.8); } } };
    for (let i = 0; i < 20; i++) { const a = i / 20 * 2 * PI, b = (i + 1) / 20 * 2 * PI, at = (t, r, z) => V(hub.x + Math.cos(t) * r, hub.y + Math.sin(t) * r, z); for (const z of [-3, 3]) H.beam(at(a, R, z), at(b, R, z), 1.6, IRON, 0.9); if (i % 2 === 0) { H.beam(at(a, 3, 0), at(a, R, 0), 1.2, IRON, 0.8); const u = at(a, R + 1, -4), v = at(a, R + 1, 4), w = at(a + 0.16, R + 7.5, -3.4), x = at(a + 0.16, R + 7.5, 3.4), y = at(b + 0.05, R + 1, -4), z = at(b + 0.05, R + 1, 4); H.tri(u, w, v, IRON, 0.9); H.tri(v, w, x, IRON, 0.9); H.tri(w, y, x, IRON, 0.7); H.tri(x, y, z, IRON, 0.7); H.tri(u, y, w, IRON, 0.6); H.tri(v, x, z, IRON, 0.6); } } H.tube([V(hub.x, hub.y, -7), V(hub.x, hub.y, 7)], [4.5, 4.5], IRON);
    truss([-74, 38, 0], [6, 34, 0], 4, 8, 9); truss([10, 40, 0], [92, 58, 0], 3.4, 6, 9); B([0, 26, 0], [12, 104, 0], 2.6, 0.9, 7); B([0, 26, 0], [-10, 98, 0], 2.2, 0.9, 6); B([-10, 98, 0], [12, 104, 0], 1.6); for (const z of [-3, 3]) { B([12, 104, z], [90, 63, z], 0.5, 0.8); B([12, 104, z], [54, 56, z], 0.5, 0.8); B([-10, 98, z], [-70, 47, z], 0.5, 0.8); B([-10, 98, z], [-38, 46, z], 0.5, 0.8); }
    B([-16, 27, 0], [20, 27, 0], 22, 1, 18); B([8, 40, 0], [24, 40, 0], 10, 1.3, 12); B([82, 50, 0], [96, 54, 0], 9, 0.8, 11); H.tube([V(2, 8, 0), V(2, 19, 0)], [15, 11], IRON, { seg: 12 }); for (const x of [-20, 0, 20]) for (const z of [-15, 15]) B([x - 9, 3, z], [x + 9, 3, z], 7, 0.6, 6); B([-22, 9, 0], [26, 9, 0], 30, 0.7, 5); },
  // what they dug round and did not dare take: a white tower, cut in steps, with the ramp still going up it
  tower(H, r) {
    let y = -6, R = 62; const rows = [], L = 18; for (let s = 0; s < 8; s++) { const h = s === 7 ? 9 : 13 + 3 * noise2(s * 3.3, 1), R2 = R - 2.5; for (const [yy, rr] of [[y, R], [y + h, R2]]) { const row = []; for (let k = 0; k <= L; k++) { const a = k / L * 2 * PI, j = 1 + 0.10 * noise2(Math.cos(a) * 2 + s * 0.4, Math.sin(a) * 2) + 0.03 * noise2(Math.cos(a) * 6 + s * 3, Math.sin(a) * 6); row.push(V(Math.cos(a) * rr * j, yy, Math.sin(a) * rr * j * 0.8)); } rows.push(row); } y += h; R = R2 - 4.6 - (s === 3 ? 5 : 0); } { const t = []; for (let k = 0; k <= L; k++) t.push(V(0, y + 1, 0)); rows.push(t); } for (let i = 0; i + 1 < rows.length; i++) H.sheet([rows[i], rows[i + 1]], STONE, () => 1.25, false);
    for (const [x, z, h] of [[3, -2, 26], [-9, 4, 14]]) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) H.beam(V(x + a * 3, y - 4, z + b * 3), V(x + a, y + h, z + b), 0.8, IRON, 0.7); H.beam(V(-18, y + 21, -2), V(20, y + 26, -2), 1.4, IRON, 0.7); H.beam(V(18, y + 26, -2), V(18, y - 34, -2), 0.4, IRON, 0.7); butte(H, 104, 30, 26, 58, 4, r); butte(H, -112, 24, 30, 44, 7, r); },
  // one of her own, from before there was a town. She is not the first
  bones(H) {
    const n = 13, tall = (t) => 92 * Math.max(0.05, Math.sin(PI * clamp(0.14 + 0.80 * t, 0, 1))) ** 0.8, back = (t) => V(3 * Math.sin(t * 5), tall(t) * 0.98, (t - 0.42) * 250);
    // a rib: a knuckle where it meets the back, thick where it takes the weight, thin and worn at the end, and some have broken
    for (let i = 0; i < n; i++) { const t = i / (n - 1), z = (t - 0.42) * 250, h = 92 * Math.sin(PI * (0.14 + 0.80 * t)) ** 0.8, w = h * 0.52, bent = 0.10 * noise2(i * 2.3, 4); for (const s of [1, -1]) { const cut = (s > 0 ? [0, 0, 0.52, 0, 0, 0, 0.35, 0, 0, 0.6, 0, 0, 0] : [0, 0.4, 0, 0, 0, 0.66, 0, 0, 0.3, 0, 0, 0, 0])[i], P = [], R = [], N = 22; for (let k = 0; k <= N; k++) { const u = k / N, q = u * (1 - cut), a = PI * (0.5 - 0.62 * q), lean = 10 * Math.sin(q * PI) * (i % 2 ? 1 : 0.4), worn = 1 + 0.10 * noise2(k * 0.55 + i * 7, s * 3 + i); P.push(V(s * Math.cos(a) * w * (1.06 + bent + 0.03 * Math.sin(q * 7 + i)), Math.sin(a) * h * 0.92 + h * 0.06, z + lean)); R.push(((3.5 * (1 - 0.70 * u) * (0.80 + 0.35 * Math.sin(PI * Math.min(1, q * 1.5))) + 1.9 * Math.exp(-((q / 0.055) ** 2))) * worn * (cut && u > 0.93 ? 1.12 : 1) + 0.5) * (h / 92) + 0.3); } R.push(0.05); P.push(P[N].clone().lerp(P[N - 1], cut ? 0.10 : -0.5)); H.tube(P, R, BONE, { seg: 10, flat: 0.60, shade: 1.1 }); } }
    // the back: one bone after another, each waisted, with a dark joint between and a blade standing off the top
    const m = 25; for (let i = 0; i < m; i++) { const t0 = (i + 0.06) / m * 1.1 - 0.05, t1 = (i + 0.90) / m * 1.1 - 0.05, r = 6.2 * (0.38 + 0.62 * tall((t0 + t1) / 2) / 92), P = [], R = []; for (const [q, k] of [[0, 0.1], [0.02, 0.86], [0.12, 1.02], [0.32, 0.76], [0.55, 0.70], [0.78, 0.82], [0.92, 1.04], [0.98, 0.9], [1, 0.1]]) { P.push(back(t0 + (t1 - t0) * q)); R.push(r * k); } H.tube(P, R, BONE, { seg: 11, shade: 1.08 });
      const c = back((t0 + t1) / 2), hi = r * (1.9 + 0.7 * Math.sin(i * 2.1) + 1.2 * Math.sin(PI * i / m)); if (i !== 7 && i !== 16) H.tube([c.clone().add(V(0, r * 0.5, -r * 0.2)), c.clone().add(V(0.1 * r, r * 0.6 + hi * 0.45, r * 0.25)), c.clone().add(V(0.05 * r, r * 0.6 + hi * 0.85, r * 0.8)), c.clone().add(V(0, r * 0.6 + hi, r * 1.0))], [r * 0.62, r * 0.42, r * 0.36, 0.1], BONE, { seg: 7, flat: 0.5, shade: 1.1 }); for (const s of [1, -1]) H.tube([c.clone(), c.clone().add(V(s * r * 1.35, r * 0.25, r * 0.2)), c.clone().add(V(s * r * 1.75, r * 0.15, r * 0.35))], [r * 0.45, r * 0.34, 0.1], BONE, { seg: 6, shade: 1.1 }); }
    // the head, half under: three jaws, open at the sky
    for (let j = 0; j < 3; j++) { const a = j * 2.094 + 0.5, P = [], R = []; for (let k = 0; k <= 14; k++) { const q = k / 14, o = 13 + 26 * Math.sin(q * 2.0), y = -4 + 66 * q; P.push(V(Math.cos(a) * o + 8, y, -128 + Math.sin(a) * o)); R.push((9 * (1 - q) ** 0.7) * (1 + 0.08 * Math.sin(q * 23)) + 0.5); } H.tube(P, R, BONE, { seg: 12, flat: 0.7, shade: 1.15 }); for (let k = 2; k < 14; k += 1.5 | 0) { const p = P[k]; H.tube([p, p.clone().add(V(-Math.cos(a) * 10, 4, -Math.sin(a) * 10))], [1.5, 0.1], BONE, { seg: 7, shade: 1.2 }); } } },
};
function butte(H, x, z, R, h, seed) { const rows = [], L = 12; for (const [q, k] of [[-0.1, 2.3], [0.22, 1.35], [0.24, 1.0], [0.55, 0.95], [0.57, 0.86], [0.93, 0.80], [1, 0.72], [1.01, 0]]) { const r = []; for (let i = 0; i <= L; i++) { const a = i / L * 2 * PI, j = 1 + 0.26 * noise2(Math.cos(a) * 1.6 + seed * 3, Math.sin(a) * 1.6 + seed); r.push(V(x + Math.cos(a) * R * k * j, h * q, z + Math.sin(a) * R * k * j)); } rows.push(r); } for (let i = 0; i + 1 < rows.length; i++) H.sheet([rows[i], rows[i + 1]], STONE, () => 1); }

const LIT = /* glsl */`varying vec3 vW, vN, vK; uniform vec3 uSky, uShade; uniform float uAir, uBone;\n${GLSL}
void main() {
  vec3 n = normalize(vN), v = normalize(vW - cameraPosition); float L = length(vW - cameraPosition), kind = vK.x, sun; vec3 c;
  if (kind < 0.5) {
    vec4 a = texture2D(tDetail, vW.xz * 0.0065), b = texture2D(tDetail, vec2(dot(vW.xz, vec2(0.021, 0.004)), dot(vW.xz, vec2(-0.004, 0.021)) + vW.y * 0.02));
    vec4 r = texture2D(tRipple, vec2(dot(vW.xz, vec2(-uWindDir.y, uWindDir.x)), dot(vW.xz, uWindDir)) * 0.024); n = normalize(n - vec3(r.r - 0.5, 0.0, r.g - 0.5) * 0.5 * smoothstep(420.0, 80.0, L) - vec3(a.r - 0.5, 0.0, a.g - 0.5) * 0.55);
    // where the steep side has let go and run: long tongues, straight down
    float steep = smoothstep(0.90, 0.80, normalize(vN).y), run = texture2D(tDetail, vec2(vK.z * 0.021 + 0.01 * sin(vW.y * 0.09), vW.y * 0.0035)).b * 0.6 + texture2D(tDetail, vec2(vK.z * 0.067, vW.y * 0.009 + 0.3)).b * 0.4;
    c = mix(uSandB, uSandA, clamp(0.72 + 0.6 * (a.b - 0.47) + 0.35 * (b.a - 0.5), 0.0, 1.0)) * mix(0.92 + 0.3 * (b.b - 0.47), 0.60 + 0.80 * run, steep);
  } else if (kind < 1.5) {
    vec3 w = abs(n); float y = vW.y / 4.6, u = vW.x * (1.0 - w.x) + vW.z * w.x; vec4 s = texture2D(tStrata, vec2(u / 95.0, y / 13.0 + 0.02 * sin(u * 0.02))), t = texture2D(tDetail, vec2(u * 0.013, vW.y * 0.0035)); n = normalize(n - vec3((s.r - 0.5) * (1.0 - w.x), (s.g - 0.5) * 2.6, (s.r - 0.5) * w.x) * (1.0 - 0.8 * w.y));
    c = mix(uRockB, uRockA, smoothstep(0.22, 0.70, s.a)) * mix(0.55, 1.08, smoothstep(0.1, 0.5, s.b)) * (0.62 + 0.75 * t.b); c = mix(c, mix(uSandB, uSandA, 0.6), smoothstep(0.55, 0.9, n.y));
  } else if (kind < 2.5) { float r = texture2D(tDetail, vec2((vW.x + vW.z) * 0.03, vW.y * 0.008)).b, q = texture2D(tDetail, vec2((vW.x - vW.z) * 0.011, vW.y * 0.02)).b; c = mix(vec3(0.115, 0.075, 0.055), vec3(0.26, 0.115, 0.052), smoothstep(0.38, 0.62, r * 0.6 + q * 0.4)) * vK.y; }
  else {      // old bone: grain along it, pits, sand-blasted pale on the weather side, stained where the wet ran down
    float r = texture2D(tDetail, vW.zy * 0.02).b, q = texture2D(tDetail, vW.xy * 0.05).b; vec4 g = texture2D(tDetail, vec2(vK.z * 0.5 + (vW.x + vW.z) * 0.045, vW.y * 0.009)), h2 = texture2D(tDetail, vec2(vW.z + vW.x * 0.6, vW.y) * 0.075); float d = smoothstep(420.0, 90.0, L);
    n = normalize(n - vec3(g.r - 0.5, 0.3 * (h2.g - 0.5), h2.r - 0.5) * 0.85 * d); float crack = smoothstep(0.40, 0.30, g.b) * d, run = smoothstep(0.50, 0.66, texture2D(tDetail, vec2((vW.x + vW.z) * 0.017, vW.y * 0.0028)).b);
    c = mix(vec3(0.66, 0.59, 0.47), vec3(0.40, 0.29, 0.19), 0.65 * run + 0.30 * smoothstep(0.55, 0.35, r)) * (0.62 + 0.55 * r) * (0.76 + 0.42 * q) * (1.0 - 0.50 * crack) * mix(0.72, 1.0, smoothstep(0.0, 16.0, vW.y)) * vK.y; }
  if (dot(n, v) > 0.0 && kind > 1.5) n = -n;
  // a crest is a knife edge: which side of it you are on decides, not the grain
  sun = max(dot(n, uSunDir), 0.0) * smoothstep(-0.04, 0.10, dot(normalize(vN) * (dot(normalize(vN), v) > 0.0 && kind > 1.5 ? -1.0 : 1.0), uSunDir));
  float up = kind > 2.5 ? smoothstep(-34.0, 4.0, vW.y) : 1.0; sun *= up;      // a bone that goes down past the rim goes down into the shade, and into the blue
  vec3 col = c * (uSunCol * 0.955 * sun + mix(uShade, uSky, 0.5 + 0.5 * n.y));
  if (kind < 0.5) col += c * uSunCol * 0.10 * (1.0 - n.y) * smoothstep(70.0, 0.0, vW.y);      // the lit ground throws some of it back up the shaded side
  // the edge toward a low sun burns: sand is a million little mirrors laid flat
  if (kind < 0.5) col += uSunCol * uSandA * 0.42 * pow(1.0 - max(dot(-v, n), 0.0), 4.0) * pow(max(dot(v, uSunDir), 0.0), 2.0);
  vec4 h = dwHaze(vW); gl_FragColor = vec4(mix(col, h.rgb, max((1.0 - (1.0 - h.a) * exp(-L * uAir)) * (kind > 2.5 ? uBone : 1.0), 0.94 * (1.0 - up))), 1.0);
}`;

export function createVista({ G, scene, env, quality, level, look }) {
  const at = PLACES[level.id] || PLACES.title, r = rng(level.size[1] + level.size[0]), H = heap(), crests = [], wind = U.uWindDir.value, lite = quality.name === 'LOW', seg = lite ? 26 : 44, group = new THREE.Group(); scene.add(group);
  const lim = G.world?.limit, [x0, x1, z0, z1] = at.box || (lim ? [lim.x0, lim.x1, lim.z0, lim.z1] : [-60, 60, -20, 120]), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, ground = (x, z) => Math.min(2, level.height(x, z));
  // out along a bearing to the edge of play, and so far past it
  const out = (a, d) => { const s = Math.sin(a), c = Math.cos(a), t = Math.min(Math.abs(s) > 1e-3 ? (x1 - mx) / Math.abs(s) : 1e9, Math.abs(c) > 1e-3 ? (z1 - mz) / Math.abs(c) : 1e9) + d; return [mx + s * t, mz + c * t]; };
  // no dune may lean in over the place you play in: past the edge it rises no faster than sand lies
  // (and where the land falls away at the end of the chapter it falls too, or it stands between you and the drop)
  const pit = at.pit || 0, room = (x, z) => Math.hypot(Math.max(x0 - x, x - x1, 0), Math.max(z0 - z, z - z1 - pit, 0)) * 0.64 - 9 + (pit ? Math.min(0, level.height(x, z), level.height(x, z + 24)) : 0);
  at.dunes.forEach(([a, d, h, len, yaw], i) => { const [x, z] = out(a, d + 1.62 * h), f = ground(x, z); dune(H, crests, x, z, h - f, len, yaw, i * 7.3 + level.size[1], seg, wind, f, room, [mx, mz]); });
  let beacon = null; const [name, ba, bd, bs, turn] = at.one, [ox, oz] = out(ba, bd), place = new THREE.Matrix4().compose(V(ox, ground(ox, oz) - 1, oz), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), ba + turn), V(bs, bs, bs)); { const O = heap(); ONES[name](O, r); const p = V(0, 0, 0), q = new THREE.Matrix3().setFromMatrix4(place); for (let i = 0; i < O.p.length; i += 3) { p.set(O.p[i], O.p[i + 1], O.p[i + 2]).applyMatrix4(place); H.p.push(p.x, p.y, p.z); p.set(O.n[i], O.n[i + 1], O.n[i + 2]).applyMatrix3(q).normalize(); H.n.push(p.x, p.y, p.z); } for (const v of O.c) H.c.push(v); if (O.lamp) beacon = O.lamp[0].applyMatrix4(place); }

  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(H.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(H.n, 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(H.c, 3));
  const uSky = { value: V(0, 0, 0) }, uShade = { value: V(0, 0, 0) }, m = new THREE.ShaderMaterial({ uniforms: { ...U, uSky, uShade, uAir: { value: look.air ?? 0.0011 }, uBone: { value: look.bone ?? 1 } }, side: THREE.DoubleSide, vertexShader: 'attribute vec3 k; varying vec3 vW, vN, vK; void main() { vW = position; vN = normal; vK = k; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }', fragmentShader: LIT });
  const land_ = new THREE.Mesh(g, m); land_.frustumCulled = false; land_.renderOrder = 3; group.add(land_);

  // ── sand coming off the tops: a veil that starts at the crest and lets go downwind ──
  const sp = [], su = [], si = []; crests.forEach(({ top, h }, j) => { const o = sp.length / 3; top.forEach((p, i) => { const t = i / (top.length - 1); for (let k = 0; k < 3; k++) { const q = k / 2, run = h * 0.95 * q; sp.push(p.x + wind.x * run, p.y - 0.6 + h * 0.11 * q - h * 0.10 * q * q * 2, p.z + wind.y * run); su.push(t * top.length * 0.30 + j * 3.7, q, smooth(0, 0.18, t) * smooth(1, 0.82, t) * smooth(20, 55, h)); } if (i) { const a = o + (i - 1) * 3, b = o + i * 3; for (let k = 0; k < 2; k++) si.push(a + k, b + k, a + k + 1, a + k + 1, b + k, b + k + 1); } }); });
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sg.setAttribute('u', new THREE.Float32BufferAttribute(su, 3)); sg.setIndex(si);
  const sm = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'attribute vec3 u; varying vec3 vW, vU; void main() { vU = u; vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vW, vU;\n${GLSL}\n void main() { float n = texture2D(tDetail, vec2(vU.x * 0.31 + 0.05 * vU.y, vU.y * 0.22 - uTime * 0.055)).b, f = texture2D(tDetail, vec2(vU.x * 1.1, vU.y * 0.55 - uTime * 0.13)).b; float a = vU.z * pow(1.0 - vU.y, 1.4) * smoothstep(0.36, 0.66, n * 0.6 + f * 0.45) * (0.42 + 0.58 * uGust); vec3 v = normalize(vW - cameraPosition); vec3 c = mix(uSandB, uSandA, 0.8) * uSunCol * (0.30 + 1.5 * pow(max(dot(v, uSunDir), 0.0), 3.0)); vec4 h = dwHaze(vW); gl_FragColor = vec4(mix(c, h.rgb, h.a), a * 0.9); }` });
  const veil = new THREE.Mesh(sg, sm); veil.frustumCulled = false; veil.renderOrder = 4; group.add(veil);

  // ── light coming down through it, where the look has any: sheets along the sun's own line ──
  let shafts = null; if (look.shafts) {
    const p = [], u = [], idx = [], s = U.uSunDir.value, L = 260; for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.17 + 0.05 * Math.sin(i * 5.1) + (look.shaftsAt ?? 0), d = 95 + 120 * ((i * 0.37) % 1), x = Math.sin(a) * d, z = mz + Math.cos(a) * d, w = 7 + 13 * ((i * 0.61) % 1), cx = Math.cos(a), cz = -Math.sin(a), o = p.length / 3; for (const [e, k] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) { p.push(x + cx * w * e + s.x * L * k, 0 + s.y * L * k, z + cz * w * e + s.z * L * k); u.push(e, k, i * 0.37); } idx.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('u', new THREE.Float32BufferAttribute(u, 3)); q.setIndex(idx);
    shafts = new THREE.Mesh(q, new THREE.ShaderMaterial({ uniforms: { ...U, k: { value: look.shafts } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'attribute vec3 u; varying vec3 vU, vW; void main() { vU = u; vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }', fragmentShader: `uniform float k; varying vec3 vU, vW;\n${GLSL}\n void main() { float e = 1.0 - abs(vU.x), on = 0.5 + 0.5 * sin(uTime * 0.13 + vU.z * 40.0), n = texture2D(tDetail, vec2(vU.x * 0.13 + vU.z, vU.y * 0.8 - uTime * 0.01)).b; float a = smoothstep(0.0, 0.75, e) * (0.35 + 0.65 * on) * smoothstep(1.0, 0.45, vU.y) * (0.55 + 0.9 * n) * smoothstep(12.0, 60.0, length(vW - cameraPosition)); gl_FragColor = vec4(uSunCol * k * a, 1.0); }` })); shafts.frustumCulled = false; shafts.renderOrder = 6; group.add(shafts);
  }
  let blink = null; if (beacon) { blink = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0xff2a14, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, map: dot() })); blink.position.copy(beacon); blink.scale.setScalar(26); blink.renderOrder = 7; group.add(blink); }
  return {
    tris: H.tris,
    update() {},
    draw() {
      const L = env.look, F = env.front || 0, k = L.env * (1 - 0.3 * F); uSky.value.set(L.mid[0] * 0.55 + L.zen[0] * 0.55, L.mid[1] * 0.55 + L.zen[1] * 0.55, L.mid[2] * 0.55 + L.zen[2] * 0.55).multiplyScalar(k); uShade.value.set(L.fogA[0], L.fogA[1], L.fogA[2]).multiplyScalar(0.42 * k);
      if (shafts) shafts.visible = F < 0.8; if (blink) blink.material.opacity = level.gone ? 0 : (U.uTime.value % 2.6) < 0.5 ? 1 : 0.06;
    },
    dispose() { scene.remove(group); for (const o of group.children) { if (o.geometry && !o.isSprite) o.geometry.dispose(); o.material.dispose(); } },
  };
}
let dt = null;
function dot() { if (dt) return dt; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); for (const [k, a] of [[0, 1], [0.12, 0.8], [0.3, 0.22], [1, 0]]) r.addColorStop(k, `rgba(255,255,255,${a})`); g.fillStyle = r; g.fillRect(0, 0, 64, 64); dt = new THREE.CanvasTexture(c); dt.colorSpace = THREE.NoColorSpace; return dt; }
