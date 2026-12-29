// node ball-slayer/models/sculpt.mjs : carves the bone, writes models/jaws.bin
//
// Each piece is a solid described by a distance function, skinned with surface
// nets, pulled onto the true surface, and painted: its shade is how open the
// solid is around each point, so the hollows are dark before any lamp is lit.
// Units are the table's, z up off the playfield.
import { writeFileSync } from 'node:fs';
const H = Math.hypot, S = Math.sin, C = Math.cos, mx = Math.max, mn = Math.min, abs = Math.abs, cl = (v, a = 0, b = 1) => mx(a, mn(b, v)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const smin = (a, b, k) => { const h = mx(k - abs(a - b), 0) / k; return mn(a, b) - h * h * h * k / 6; }, smax = (a, b, k) => -smin(-a, -b, k);
const ell = (x, y, z, a, b, c) => { const k = H(x / a, y / b, z / c), q = H(x / a / a, y / b / b, z / c / c); return k < 1e-6 ? -mn(a, b, c) : k * (k - 1) / q; };
const cap = (x, y, z, A, B, ra, rb = ra) => { const d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], p = [x - A[0], y - A[1], z - A[2]], t = cl((p[0] * d[0] + p[1] * d[1] + p[2] * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2)); return H(p[0] - d[0] * t, p[1] - d[1] * t, p[2] - d[2] * t) - mix(ra, rb, t); };
const rbox = (x, y, z, a, b, c, r) => { const p = abs(x) - a + r, q = abs(y) - b + r, w = abs(z) - c + r; return H(mx(p, 0), mx(q, 0), mx(w, 0)) + mn(mx(p, q, w), 0) - r; };
const poly = (P, x, y) => { let d = 1e9, s = 1; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [ax, ay] = P[i], [bx, by] = P[j], ex = bx - ax, ey = by - ay, wx = x - ax, wy = y - ay, t = cl((wx * ex + wy * ey) / (ex * ex + ey * ey)); d = mn(d, H(wx - ex * t, wy - ey * t)); const a = y >= ay, b = y < by, c = ex * wy > ey * wx; if ((a && b && c) || (!a && !b && !c)) s = -s; } return s * d; };
const hash = (x, y, z) => { const h = S(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return h - Math.floor(h); };
const noise = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = x - i, g = y - j, h = z - k, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), w = h * h * (3 - 2 * h), q = (a, b, c) => hash(i + a, j + b, k + c); return mix(mix(mix(q(0, 0, 0), q(1, 0, 0), u), mix(q(0, 1, 0), q(1, 1, 0), u), v), mix(mix(q(0, 0, 1), q(1, 0, 1), u), mix(q(0, 1, 1), q(1, 1, 1), u), v), w); };

// ── the head ── origin at table (0, 62, 0); its face leans toward the player
const TILT = 0.42, ct = C(TILT), st = S(TILT), face = (x, y, z) => [x, y * ct + (z - 4) * st, -y * st + (z - 4) * ct];
export const EYES = [[-6.5, 0.2, 7.6, 3.15], [0, 6.9, 9.1, 3.3], [6.5, 0.2, 7.6, 3.15]];         // in the face's own axes
const FOOT = []; { const h = [[2.7, 15.2], [8.4, 12.8], [12, 7], [12.4, 0], [10.2, -4.6], [8.5, -9.8], [7.1, -11.4]]; for (const [x, y] of h) FOOT.push([x, y]); for (const [x, y] of h.slice().reverse()) FOOT.push([-x, y]); }
const HORN = [[8.2, 7.6, 5], [13.4, 8.4, 7.6], [18.4, 5.4, 11], [20.9, 1.8, 17], [19.4, 2.6, 26]];   // out, and up through the middle of the coasters
const horn = (ax, y, z) => { let d = 1e9, at = 0; for (let i = 0; i < 24; i++) { const u = i / 24 * 4, j = mn(3, Math.floor(u)), f = u - j, P = k => HORN[cl(k, 0, 4)], pt = [0, 1, 2].map(c => { const [a, b, g, e] = [P(j - 1)[c], P(j)[c], P(j + 1)[c], P(j + 2)[c]]; return 0.5 * (2 * b + (g - a) * f + (2 * a - 5 * b + 4 * g - e) * f * f + (3 * b - a - 3 * g + e) * f ** 3); }), r = 2.7 * (1 - (i / 24) ** 1.5 * 0.94), q = H(ax - pt[0], y - pt[1], z - pt[2]) - r; if (q < d) { d = q; at = i / 24; } } return [d + 0.12 * (1 - at) * S(at * 62), at]; };
function head(x, y, z) {
  const ax = abs(x), [, v, n] = face(x, y, z), fx = ax;
  let d = ell(fx, v - 4, n - 0.5, 11.7, 11.2, 8.6);                                                     // the dome
  d = smin(d, rbox(fx, v + 7.6, n - 2.6, 6.4, 4.6, 4.6, 2.4), 3.2);                                      // the upper jaw
  d = smin(d, cap(fx, v, n, [4.4, -4.6, 6.9], [11, -0.8, 3.2], 1.75, 1.5), 1.6);                          // cheekbones
  d = smax(d, -ell(fx - 13.6, v - 1.5, n - 3.2, 3.6, 5.6, 3.4), 1.4);                                    // hollow temples
  d = smax(d, -ell(fx - 8.6, v + 8.4, n - 3.8, 2.3, 3.4, 3.4), 1.3);                                     // hollow cheeks
  // the brow, heavy and angry, and the diamond of bone round the third eye
  d = smin(d, cap(fx, v, n, [2.1, 1.9, 9.6], [10.6, 5.2, 6.1], 1.55, 1.3), 1.1);
  { const q = H(fx * 1.12, (v - 6.9) * 0.93); d = smin(d, H(q - 4.35, (n - 9.1) * 0.85) - 0.92, 1.1); }
  for (const [ex, ev, en, r] of EYES) d = smax(d, -(H(x - ex, (v - ev) * (ex ? 1.06 : 0.96), (n - en - 0.9) * 0.62) - r), 0.5);
  { const w = 1.15 - (v + 5.4) * 0.22; d = smax(d, -mx(abs(fx - 0.95) - mx(0.1, w) * 0.75, abs(v + 4.5) - 2.1, 6.2 - n), 0.45); }  // the nose
  for (let i = 0; i < 4; i++) d = smax(d, -cap(fx, v, n, [0.85 + i * 1.72, -6.6, 7.9 - i * 0.55], [0.85 + i * 1.72, -11, 7.6 - i * 0.55], 0.32), 0.5);  // roots of the teeth
  // the scar it was given, and two cracks
  const crack = (P, r) => { for (let i = 0; i < P.length - 1; i++) d = smax(d, -cap(x, v, n, P[i], P[i + 1], r * (1 - i / P.length * 0.6)), 0.25); };
  crack([[4.4, 14.6, 5.6], [3.9, 12.4, 8], [5.4, 10.6, 8.3], [4.9, 8.8, 9], [6.4, 6.9, 8.6]], 0.42); crack([[-8.8, -1.6, 7], [-8, -3.6, 7.4], [-9, -5, 5.6]], 0.34); crack([[-3.6, 13.6, 7], [-4.6, 11.6, 8], [-3.8, 10.4, 8.8]], 0.3);
  // it stands on the table exactly where the balls think it does
  const foot = mx(poly(FOOT, x, y), z - 3.1); d = smin(d, foot, 1.5); d = mx(d, -z);
  d = smax(d, -mx(ax - 5.5, y + 7.4, z - 7.6 + ss(-7, -11, y) * 1.4), 0.7); d = smax(d, -mx(ax - 5.5, y + 9.6), 0.6);                                          // the mouth
  d = smax(d, -(H(x, y - 14.2) - 2.75), 0.5);                                                         // the crown, where a ball drops in
  { const back = z - (4.4 + (13.6 - y) * 0.95); if (y > 4) d = smax(d, back, 1.6); }                         // low at the back, so the nails show
  return d + (noise(x * 0.9, y * 0.9, z * 0.9) - 0.5) * 0.14;
}
const bone = [0.96, 0.86, 0.68], old = [0.62, 0.36, 0.24], ink = [0.13, 0.045, 0.07], ivory = [1, 0.95, 0.84], gold = [1, 0.66, 0.16], tar = [0.17, 0.085, 0.2], blood = [0.55, 0.05, 0.09];
const lerp3 = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
const paintHead = (x, y, z, ao) => { const [, v, n] = face(x, y, z); let c = lerp3(old, bone, ss(0.25, 0.8, ao)); c = lerp3(c, ink, ss(0.42, 0.06, ao)); c = lerp3(c, old, 0.4 * ss(3.4, 0.4, z)); c = lerp3(c, [1, 0.72, 0.6], 0.22 * ss(0.55, 0.75, noise(x * 0.33, y * 0.33, z * 0.33))); if (z > 9 && ao > 0.7) c = lerp3(c, ivory, 0.5 * ss(9, 14, z)); // war paint: rings round the eyes, chevrons over the brow, a stripe down the muzzle
  const red = [0.72, 0.04, 0.16], teal = [0.02, 0.42, 0.52]; const band = (q, a, b) => ss(a - 0.28, a + 0.22, q) * ss(b + 0.28, b - 0.22, q), open = ss(0.3, 0.6, ao); if (n > 1.5) { for (const [ex, ev, , r] of EYES) { const q = H(x - ex, v - ev), a = Math.atan2(v - ev, x - ex); c = lerp3(c, ex ? red : teal, 0.92 * open * band(q, r + 0.8, r + 1.6)); c = lerp3(c, ex ? teal : red, 0.85 * open * band(q, r + 2, r + 2.9) * ss(0, 0.5, S(a * 9))); } const w = v - 11.6 + abs(x) * 0.7, u = ((w % 4.4) + 4.4) % 4.4; if (w > 0) c = lerp3(c, u < 2.2 ? red : teal, 0.88 * ss(6.5, 5.5, w) * band(u % 2.2, 0.5, 1.4)); } return c; };
// tusk: a tooth, thick at the gum and hooked toward the tip
const tusk = (x, y, z, A, B, r, hook) => { const M = [(A[0] + B[0]) / 2 + hook[0], (A[1] + B[1]) / 2 + hook[1], (A[2] + B[2]) / 2 + (hook[2] ?? 0)]; return smin(cap(x, y, z, A, M, r, r * 0.72), cap(x, y, z, M, B, r * 0.72, 0.1), 0.5); };
const tooth = (x, y, z) => tusk(x, y, z, [0, 0.35, 5.4], [0, -0.5, 0.5], 1.12, [0, -0.6]);
const gum = (x, y, z) => { let d = 1e9; for (let i = 0; i < 8; i++) { const P = q => { const u = (q / 8 - 0.5) * 14.6; return [u, -13 + u * u * 0.03, 6 + abs(u) * 0.05]; }; d = smin(d, cap(x, y, z, P(i), P(i + 1), 0.72), 0.5); } return d + 0.12 * S(x * 2.24 + 1.57); };
const horns = (x, y, z) => horn(abs(x), y, z)[0];

// ── the cabinet's clawed foot, the heart in the wall, and the bone you bat with ──
const claw = (x, y, z) => { let d = ell(x, y, z - 5, 5.2, 5, 5.4); d = smin(d, cap(x, y, z, [0, 0, 6], [0, 0, 15], 3.4, 2.9), 3); for (const a of [-0.75, 0, 0.75]) { const s = S(a), c = -C(a); d = smin(d, cap(x, y, z, [s * 3, c * 3, 3.6], [s * 7.4, c * 7.4, 2.1], 1.9, 1.5), 1.1); d = mn(d, cap(x, y, z, [s * 8, c * 8, 2.4], [s * 11.4, c * 11.4, 0.3], 1.15, 0.12)); } return mx(d, -z); };
const heart = (x, y, z) => { const ax = abs(x); let d = smin(ell(ax - 1.35, y - 1, z, 2, 2.1, 1.9), cap(ax, y, z, [0.7, 0.4, 0], [0, -3.2, 0], 1.7, 0.35), 1.2); d = smin(d, cap(x, y, z, [-0.5, 2.2, 0], [-1.5, 4.4, 0.2], 0.72, 0.62), 0.5); d = smin(d, cap(x, y, z, [0.9, 2.2, 0], [1.7, 4.1, -0.2], 0.62, 0.5), 0.5); d = smax(d, -cap(x, y, z, [-1.5, 4.4, 0.2], [-1.8, 5.4, 0.3], 0.36), 0.15); return d - 0.12 * S(x * 2 + y * 3 + noise(x, y, z) * 5) * ss(0, 1.5, z); };
const bat = (x, y, z) => { const ax = abs(x); let d = cap(x, y, z, [-5, 0, 1.2], [5, 0, 1.2], 0.98); d = smin(d, ell(ax - 5.7, y - 0.75, z - 1.2, 1.05, 0.95, 1.15), 0.5); d = smin(d, ell(ax - 5.7, y + 0.75, z - 1.2, 1.05, 0.95, 1.15), 0.5); return d + 0.08 * noise(x * 2, y * 2, z * 2); };
const rib = (x, y, z) => { let d = 1e9; for (let i = 0; i < 14; i++) { const a = i / 14 * 1.75, b = (i + 1) / 14 * 1.75, P = q => [-S(q) * 9 + 1.5, (1 - C(q)) * 1.6, (1 - C(q)) * 9.6 - 2]; d = smin(d, cap(x, y, z, P(a), P(b), 1.5 - i * 0.07, 1.5 - (i + 1) * 0.07), 0.6); } return d + 0.12 * noise(x, y, z); };

// ── skin it ──
export function skin(name, f, [x0, y0, z0], [x1, y1, z1], cell, paint) {
  const nx = Math.ceil((x1 - x0) / cell) + 1, ny = Math.ceil((y1 - y0) / cell) + 1, nz = Math.ceil((z1 - z0) / cell) + 1, at = (i, j, k) => (k * ny + j) * nx + i, V = new Float32Array(nx * ny * nz);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) V[at(i, j, k)] = f(x0 + i * cell, y0 + j * cell, z0 + k * cell);
  const id = new Int32Array(nx * ny * nz).fill(-1), P = [], I = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let n = 0, sx = 0, sy = 0, sz = 0; for (let a = 0; a < 8; a++) for (let b = 0; b < 3; b++) { if (a >> b & 1) continue; const c = a | 1 << b, p = [a & 1, a >> 1 & 1, a >> 2], q = [c & 1, c >> 1 & 1, c >> 2], u = V[at(i + p[0], j + p[1], k + p[2])], w = V[at(i + q[0], j + q[1], k + q[2])]; if ((u < 0) === (w < 0)) continue; const t = u / (u - w); n++; sx += p[0] + (q[0] - p[0]) * t; sy += p[1] + (q[1] - p[1]) * t; sz += p[2] + (q[2] - p[2]) * t; }
    if (n) { id[at(i, j, k)] = P.length; P.push([x0 + (i + sx / n) * cell, y0 + (j + sy / n) * cell, z0 + (k + sz / n) * cell]); }
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const u = V[at(i, j, k)] < 0, quad = (a, b, c, d, s) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; s ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c); };
    if (u !== V[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], u);
    if (u !== V[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], u);
    if (u !== V[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], u); }
  const N = [], K = [], e = 0.06, grad = (x, y, z) => { const g = [f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)], l = H(...g) || 1; return g.map(v => v / l); };
  for (const p of P) { for (let i = 0; i < 2; i++) { const g = grad(...p), d = cl(f(...p), -cell / 2, cell / 2); p[0] -= g[0] * d; p[1] -= g[1] * d; p[2] -= g[2] * d; } const g = grad(...p); N.push(g); let o = 0, w = 0; for (let i = 1; i < 7; i++) { const s = i * 0.55, k = 0.75 ** i, q = f(p[0] + g[0] * s, p[1] + g[1] * s, p[2] + g[2] * s); o += k * mx(0, mn(1, q / s)); w += k; } K.push(paint(...p, o / w, g)); }
  return { name, P, N, K, I };
}
const T0 = Date.now();
const parts = [
  skin('head', head, [-14.4, -14.8, -0.6], [14.4, 16.6, 17.4], 0.31, paintHead),
  skin('horns', horns, [-24.4, -2, 1.6], [24.4, 13, 27.5], 0.46, (x, y, z, ao) => { const [, u] = horn(abs(x), y, z); return lerp3(lerp3(tar, [0.36, 0.17, 0.3], ss(0.5, 0.95, ao) * 0.7), [0.95, 0.72, 0.5], ss(0.62, 1, u)); }),
  skin('tooth', tooth, [-1.8, -2, -0.2], [1.8, 2.2, 7], 0.24, (x, y, z, ao) => lerp3([0.8, 0.45, 0.3], ivory, ss(5.4, 3.6, z))),
  skin('gum', gum, [-9.4, -15, 4], [9.4, -9, 8], 0.3, (x, y, z, ao) => lerp3([0.2, 0.01, 0.08], [0.62, 0.12, 0.26], ss(0.2, 0.9, ao))),
  skin('claw', claw, [-11, -13, -0.6], [11, 6.4, 17], 0.62, (x, y, z, ao) => (H(x, y) > 8.2 && z < 4 ? lerp3(old, ivory, ao) : lerp3([0.3, 0.13, 0.05], [1, 0.62, 0.2], ss(0.2, 0.85, ao)))),
  skin('heart', heart, [-4.4, -4.6, -2.8], [4.4, 5.8, 3], 0.26, (x, y, z, ao) => lerp3([0.3, 0, 0.06], y > 2.6 ? [0.45, 0.2, 0.6] : [1, 0.12, 0.3], ss(0.2, 0.8, ao))),
  skin('bat', bat, [-7.4, -2.4, -0.4], [7.4, 2.4, 3], 0.27, (x, y, z, ao) => lerp3(old, ivory, ss(0.2, 0.7, ao))),
  skin('rib', rib, [-10.5, -2.4, -4], [4.4, 5, 11.4], 0.55, (x, y, z, ao) => lerp3([0.3, 0.1, 0.12], bone, ss(0.3, 0.9, ao))),
];
// ── one file: a line of JSON, then each piece's points (int16), normals (int8), paint (uint8), faces (uint16) ──
let at = 0; const bufs = [], head_ = parts.map(({ name, P, N, K, I }) => {
  if (P.length > 65535) throw new Error(`${name}: too many points`); const m = mx(...P.map(p => mx(...p.map(abs)))), n = P.length, b = Buffer.alloc(n * 14 + I.length * 2 + (I.length % 2) * 2);
  P.forEach((p, i) => p.forEach((v, j) => b.writeInt16LE(Math.round(v / m * 32767), i * 8 + j * 2))); N.forEach((p, i) => p.forEach((v, j) => b.writeInt8(Math.round(v * 127), n * 8 + i * 3 + j))); K.forEach((p, i) => p.forEach((v, j) => b.writeUInt8(Math.round(cl(v) * 255), n * 11 + i * 3 + j))); I.forEach((v, i) => b.writeUInt16LE(v, n * 14 + i * 2));
  const o = { name, at, n, f: I.length, m: +m.toFixed(4) }; at += b.length; bufs.push(b); return o;
}), J = Buffer.from(JSON.stringify(head_).padEnd(1020, ' ') + '\n'); if (J.length !== 1021) throw new Error('header'); 
if (process.argv[1].endsWith('sculpt.mjs')) { writeFileSync(new URL('jaws.bin', import.meta.url), Buffer.concat([J, Buffer.alloc(3), ...bufs])); console.log(head_.map(p => `${p.name} ${p.n} points ${p.f / 3} faces`).join('\n'), `\n${Math.round((at + 1024) / 1024)} KB in ${Date.now() - T0} ms`); }
