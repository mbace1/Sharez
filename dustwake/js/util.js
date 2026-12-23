// util.js — small maths everybody uses.

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** how far to go toward a target this step, whatever the step is */
export const damp = (rate, dt) => 1 - Math.exp(-rate * dt);
export const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const turnTo = (a, b, k) => a + wrapAngle(b - a) * k;
export const TAU = Math.PI * 2;

/** a repeatable random source: rng(7)() */
export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const rnd = (a = 1) => (Math.random() * 2 - 1) * a;

// ── value noise: cheap, smooth, the same everywhere ──
const P = new Uint8Array(512), V = new Float32Array(256);
{ const r = rng(1977); const p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = (r() * (i + 1)) | 0; [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) P[i] = p[i & 255]; for (let i = 0; i < 256; i++) V[i] = r() * 2 - 1; }
const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
/** -1..1 */
export function noise2(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), u = fade(x - xi), v = fade(y - yi), X = xi & 255, Y = yi & 255;
  const a = V[P[P[X] + Y]], b = V[P[P[X + 1] + Y]], c = V[P[P[X] + Y + 1 & 255]], d = V[P[P[X + 1] + Y + 1 & 255]];
  return lerp(lerp(a, b, u), lerp(c, d, u), v);
}
export function noise3(x, y, z) {
  const zi = Math.floor(z), w = fade(z - zi);
  return lerp(noise2(x + zi * 37.17, y + zi * 17.31), noise2(x + (zi + 1) * 37.17, y + (zi + 1) * 17.31), w);
}
export function fbm2(x, y, oct = 4, gain = 0.5) { let a = 1, s = 0, n = 0; for (let i = 0; i < oct; i++) { s += a * noise2(x, y); n += a; a *= gain; x = x * 2.03 + 11.7; y = y * 2.03 - 7.3; } return s / n; }
export function fbm3(x, y, z, oct = 4, gain = 0.5) { let a = 1, s = 0, n = 0; for (let i = 0; i < oct; i++) { s += a * noise3(x, y, z); n += a; a *= gain; x = x * 2.03 + 11.7; y = y * 2.03 - 7.3; z = z * 2.03 + 3.1; } return s / n; }

/** the profile of a dune: a long windward back and a short steep face, 0..1 over one period */
export function duneRidge(p, k = 0.72) { const s = p - Math.floor(p), th = s < k ? Math.PI * s / k : Math.PI * (1 + (s - k) / (1 - k)); return 0.5 - 0.5 * Math.cos(th); }

/** distance from a point to a segment, and how far along it (0..1) */
export function segDist(px, pz, ax, az, bx, bz) { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz, t = L ? clamp(((px - ax) * dx + (pz - az) * dz) / L, 0, 1) : 0; return { d: Math.hypot(px - ax - dx * t, pz - az - dz * t), t }; }
