// levels/land.js — shapes that levels make their land out of.
import { fbm2, noise2, smooth, duneRidge, clamp } from '../util.js';

/** dunes lying across the wind: height 0..about 1.2 */
export function dunes(x, z, { a = 44, b = 15, seed = 0 } = {}) { const u = x * 0.94 + z * 0.34, v = z * 0.94 - x * 0.34; return 0.9 * duneRidge(u / a + 0.45 * noise2(v * 0.02, 3.1 + seed)) + 0.24 * duneRidge(u / b + 0.6 * noise2(v * 0.05, 7.7 + seed)) + 0.12 * fbm2(x * 0.03, z * 0.03 + seed, 2); }
/** a canyon wall: d = metres past its foot. Terraced, weathered, about h tall */
export function wall(d, x, z, h = 22, seed = 0) { if (d <= 0) return 0; const n = fbm2(x * 0.035 + seed, z * 0.035, 3) * 0.5 + 0.5, e = d + 3.2 * fbm2(x * 0.11, z * 0.11 + seed, 3), H = h * (0.72 + 0.5 * n); let y = 0; const beds = 4; for (let i = 0; i < beds; i++) { const at = i * 3.0 + 1.6 * noise2(x * 0.05 + i * 9.1, z * 0.05 + seed); y += H / beds * smooth(at, at + 1.7, e); } return y + smooth(0, 6, e) * 0.9 * fbm2(x * 0.16, z * 0.16, 3) + smooth(12, 60, d) * 5 * n; }
/** how much of a bump: 1 inside r, 0 past r + w */
export const disc = (x, z, cx, cz, r, w = 4) => 1 - smooth(r, r + w, Math.hypot(x - cx, z - cz));
export const ell = (x, z, cx, cz, rx, rz, soft = 0.25) => 1 - smooth(1 - soft, 1 + soft * 0.3, Math.hypot((x - cx) / rx, (z - cz) / rz));
export { smooth, clamp, noise2, fbm2 };
