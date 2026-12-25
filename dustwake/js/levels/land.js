// levels/land.js — shapes that levels make their land out of.
import { fbm2, noise2, smooth, duneRidge, clamp } from '../util.js';

/** dunes lying across the wind: height 0..about 1.2 */
export function dunes(x, z, { a = 44, b = 15, seed = 0 } = {}) { const u = x * 0.94 + z * 0.34, v = z * 0.94 - x * 0.34; return 0.9 * duneRidge(u / a + 0.45 * noise2(v * 0.02, 3.1 + seed)) + 0.24 * duneRidge(u / b + 0.6 * noise2(v * 0.05, 7.7 + seed)) + 0.12 * fbm2(x * 0.03, z * 0.03 + seed, 2); }
/** a long back of sand lying across the way, that you climb without seeing what is behind it: z where, h how high, w how broad; it dips to one side */
export function back(x, z, at, h, w, seed = 0) { const c = at + 5.5 * noise2(x * 0.035, seed) + 0.10 * x, u = (z - c) / w; return h * Math.exp(-u * u * (u > 0 ? 2.1 : 1)) * (0.72 + 0.42 * noise2(x * 0.045 + 3.3, seed + 5)); }
/** a canyon wall: d = metres past its foot. Terraced, weathered, about h tall */
export function wall(d, x, z, h = 22, seed = 0) {
  if (d <= 0) return 0; const n = fbm2(x * 0.035 + seed, z * 0.035, 3) * 0.5 + 0.5, e = d + 3.2 * fbm2(x * 0.11, z * 0.11 + seed, 3), H = h * (0.72 + 0.5 * n); let y = 0; const beds = 4;
  for (let i = 0; i < beds; i++) { const at = i * 3.0 + 1.6 * noise2(x * 0.05 + i * 9.1, z * 0.05 + seed); y += H / beds * smooth(at, at + 1.7, e); }
  y += smooth(0, 6, e) * 0.9 * fbm2(x * 0.16, z * 0.16, 3) + smooth(12, 60, d) * 5 * n; return y * past(d, x, z, seed);
}
// Past the line you cannot cross, the wall may do as it likes: stand as a row of fins with
// the desert showing between them, and fall away behind. Nothing inside the line changes by
// a hair, since that is what the chapters were measured on. [the line, how much of it is gaps]
const LINES = { 1: [60, 0], 5: [48.5, 0.62], 9: [42.5, 0.55], 13: [56.5, 0.45], 15: [58.5, 0.60], 23: [44.5, 0.2] };
function past(d, x, z, seed) {
  const L = LINES[seed]; if (!L) return 1; const k = smooth(L[0], L[0] + 5, Math.abs(x)); if (k <= 0) return 1;
  const s = x > 0 ? 1 : -1, n = noise2(z * 0.021 + s * 5.3, seed + s * 2.7) + 0.45 * noise2(z * 0.061 + s, seed * 1.7), gap = smooth(0.34 - L[1], -0.06 - L[1], n - 0.55 * L[1]);
  const back = 0.72 * smooth(16, 52, d), low = 1 - 0.76 * gap; return 1 + k * (low * (1 - back) - 1);
}
/** how much of a bump: 1 inside r, 0 past r + w */
export const disc = (x, z, cx, cz, r, w = 4) => 1 - smooth(r, r + w, Math.hypot(x - cx, z - cz));
export const ell = (x, z, cx, cz, rx, rz, soft = 0.25) => 1 - smooth(1 - soft, 1 + soft * 0.3, Math.hypot((x - cx) / rx, (z - cz) / rz));
export { smooth, clamp, noise2, fbm2 };
