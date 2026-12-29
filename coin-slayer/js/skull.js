// The head on the table: a relief, one height for every point of it, so the
// light finds a brow, cheekbones and three sockets without a model file.
import * as THREE from 'three';

const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const dome = (x, y, cx, cy, rx, ry) => Math.max(0, 1 - ((x - cx) / rx) ** 2 - ((y - cy) / ry) ** 2);
export const EYES = [[-7.4, 63.6, 3.35], [0, 67.6, 3.6], [7.4, 63.6, 3.35]];

// half the head's width at each height; the table's own walls follow it
const EDGE = [[49.6, 6.4], [52, 8], [55, 9.4], [57.4, 10.4], [60, 12], [63, 12.9], [67, 12.7], [70, 11.9], [73, 10], [75.2, 8.2], [76.6, 5.6], [77.6, 2.9]];
export function edge(y) { if (y <= EDGE[0][0]) return EDGE[0][1]; for (let i = 1; i < EDGE.length; i++) if (y <= EDGE[i][0]) { const [a, p] = EDGE[i - 1], [b, q] = EDGE[i]; return p + (q - p) * (y - a) / (b - a); } return 0; }
export function height(x, y) {
  const ax = Math.abs(x), w = edge(y), k = Math.min(1, ax / w); if (ax >= w) return 0;
  let h = 5.4 * Math.sqrt(Math.max(0, 1 - k ** 3.2));                          // the bulk of it
  h += 2.6 * Math.sqrt(dome(x, y, 0, 70, 11, 8));                               // the dome of the skull
  h += 1.7 * dome(ax, y, 9.2, 58.6, 3.6, 2.6) + 1.2 * dome(x, y, 0, 53, 7.4, 3.2);  // cheekbones, upper jaw
  for (const [ex, ey, r] of EYES) {                                             // a brow, then the hole under it
    const d = Math.hypot(x - ex, y - ey), brow = y > ey ? 1 : 0.35;
    h += 1.5 * brow * Math.exp(-(((d - r - 0.9) / 0.95) ** 2)); h *= 1 - sm(r + 0.35, r - 0.25, d) * 0.9;
  }
  h -= 3.6 * sm(0.4, -0.5, Math.abs(ax - 1.15) - 0.75 * sm(61.6, 58, y)) * sm(57, 57.8, y) * sm(61.8, 60.4, y);  // the nose
  h -= 1.5 * Math.exp(-(((ax - 9.8) / 0.9) ** 2)) * sm(57.4, 54, y);               // hollow of the cheek
  h -= 0.5 * Math.exp(-(((x - 4.6 - 0.8 * Math.sin(y * 1.7)) / 0.22) ** 2)) * sm(69, 72, y); // an old crack
  h *= 1 - 0.75 * sm(74.4, 77.4, y);                                           // low at the crown, where balls drop in
  return Math.max(0, h);
}
export function buildSkull() {
  const nx = 104, ny = 116, x0 = -13.2, x1 = 13.2, y0 = 49.8, y1 = 77.8, pos = [], col = [], idx = [], at = [];
  const bone = new THREE.Color('#f1e2c8'), dark = new THREE.Color('#4b2f2a'), c = new THREE.Color();
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const y = y0 + (y1 - y0) * j / ny, w = edge(y), x = (x0 + (x1 - x0) * i / nx) / 13.2 * w, h = height(x, y);
    pos.push(x, y, h); let hole = 0; for (const [ex, ey, r] of EYES) hole = Math.max(hole, sm(r + 0.7, r - 0.4, Math.hypot(x - ex, y - ey)));
    hole = Math.max(hole, sm(3.4, 1.6, h) * 0.75, sm(0.3, -0.4, Math.abs(Math.abs(x) - 1.2) - 0.7) * sm(57, 58, y) * sm(61.6, 60.6, y));
    const speck = 0.94 + 0.06 * Math.sin(x * 7.3 + Math.sin(y * 5.1) * 3) * Math.sin(y * 6.7); c.copy(bone).lerp(dark, hole).multiplyScalar(speck); col.push(c.r, c.g, c.b);
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, d = a + nx + 1; idx.push(a, b, d, b, d + 1, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
