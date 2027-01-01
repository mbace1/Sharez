// motion.js: how a person really moves, out of the recordings packed in clips.js.
// A pose is a turn for every bone from its parent, and where the hips are.
//
//   mix = new Mix()            mix.clear(); mix.add('run', u, weight); ... mix.done()
//   mix.over('land', u, k)     lay an act over what is there, k of the way
//
// `u` is 0..1 through the clip. In every walk the left boot comes down at 0 and the
// right one at 0.5, so any two of them can be mixed by how fast he goes.
import * as THREE from 'three';
import { BONES, CLIPS, DATA } from './clips.js';

const bin = atob(DATA), raw = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) raw[i] = bin.charCodeAt(i);
const D = new Int16Array(raw.buffer), NB = BONES.length, W = 3 + NB * 3, S = 1 / 32767;
export { BONES, CLIPS };
export const IX = Object.fromEntries(BONES.map((b, i) => [b[0], i])), REST = BONES.map((b) => new THREE.Vector3(b[2], b[3], b[4])), PARENT = BONES.map((b) => (b[1] ? IX[b[1]] : -1));
// the same bone on the other side, for doing an act the other way round
const TWIN = BONES.map(([n]) => IX[n.endsWith('L') ? n.slice(0, -1) + 'R' : n.endsWith('R') ? n.slice(0, -1) + 'L' : n] ?? IX[n]);
export const has = (n) => !!CLIPS[n];

const fq = new Float32Array(NB * 4), fh = new Float32Array(3);
/** one moment of a clip into fq and fh; flip does it left for right */
function read(name, u, flip) {
  const c = CLIPS[name], n = c.n, f = c.loop ? (((u % 1) + 1) % 1) * n : Math.min(1, Math.max(0, u)) * (n - 1), i = Math.min(n - 1, Math.floor(f)), j = c.loop ? (i + 1) % n : Math.min(n - 1, i + 1), t = f - i, a = (c.at + i) * W, b = (c.at + j) * W;
  for (let k = 0; k < 3; k++) fh[k] = (D[a + k] + (D[b + k] - D[a + k]) * t) / 4000; if (flip) fh[0] = -fh[0];
  for (let o = 0; o < NB; o++) {
    const p = a + 3 + o * 3, q = b + 3 + o * 3, x0 = D[p] * S, y0 = D[p + 1] * S, z0 = D[p + 2] * S, w0 = Math.sqrt(Math.max(0, 1 - x0 * x0 - y0 * y0 - z0 * z0)); let x1 = D[q] * S, y1 = D[q + 1] * S, z1 = D[q + 2] * S, w1 = Math.sqrt(Math.max(0, 1 - x1 * x1 - y1 * y1 - z1 * z1));
    if (x0 * x1 + y0 * y1 + z0 * z1 + w0 * w1 < 0) { x1 = -x1; y1 = -y1; z1 = -z1; w1 = -w1; } let x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, z = z0 + (z1 - z0) * t, w = w0 + (w1 - w0) * t; const l = 1 / Math.sqrt(x * x + y * y + z * z + w * w); x *= l; y *= l; z *= l; w *= l;
    const e = (flip ? TWIN[o] : o) * 4; fq[e] = x; fq[e + 1] = flip ? -y : y; fq[e + 2] = flip ? -z : z; fq[e + 3] = w;
  }
}
export class Mix {
  constructor() { this.q = new Float32Array(NB * 4); this.h = new Float32Array(3); this.w = 0; this.go = 0; this.dl = 0; this.dr = 0; }
  clear() { this.q.fill(0); this.h.fill(0); this.w = this.go = this.dl = this.dr = 0; return this; }
  add(name, u, w) {
    if (w < 0.002) return this; read(name, u, false); const { q, h } = this, c = CLIPS[name]; this.w += w; for (let k = 0; k < 3; k++) h[k] += fh[k] * w; if (c.go) { this.go += c.go * w; this.dl += c.down[0][1] * w; this.dr += c.down[1][1] * w; }
    for (let i = 0; i < q.length; i += 4) { const s = q[i] * fq[i] + q[i + 1] * fq[i + 1] + q[i + 2] * fq[i + 2] + q[i + 3] * fq[i + 3] < 0 ? -w : w; q[i] += fq[i] * s; q[i + 1] += fq[i + 1] * s; q[i + 2] += fq[i + 2] * s; q[i + 3] += fq[i + 3] * s; } return this;
  }
  done() { const { q, h } = this, k = this.w ? 1 / this.w : 1; for (let i = 0; i < 3; i++) h[i] *= k; this.go *= k; this.dl *= k; this.dr *= k; norm(q); return this; }
  /** upper: only from the waist up */
  over(name, u, k, flip = false, upper = false) { if (k < 0.002) return this; read(name, u, flip); return this.toward(fq, fh, k, upper); }
  toward(tq, th, k, upper = false) {
    const { q, h } = this; if (!upper) for (let i = 0; i < 3; i++) h[i] += (th[i] - h[i]) * k; for (let b = 0; b < NB; b++) { if (upper && (b === 0 || b > IX.handR)) continue; const i = b * 4, s = q[i] * tq[i] + q[i + 1] * tq[i + 1] + q[i + 2] * tq[i + 2] + q[i + 3] * tq[i + 3] < 0 ? -1 : 1; for (let j = 0; j < 4; j++) q[i + j] += (tq[i + j] * s - q[i + j]) * k; } norm(q); return this;
  }
  get(b, out) { const i = b * 4, q = this.q; return out.set(q[i], q[i + 1], q[i + 2], q[i + 3]); }
}
function norm(q) { for (let i = 0; i < q.length; i += 4) { const l = Math.hypot(q[i], q[i + 1], q[i + 2], q[i + 3]) || 1; q[i] /= l; q[i + 1] /= l; q[i + 2] /= l; q[i + 3] /= l; } }
