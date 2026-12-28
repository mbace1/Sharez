// The five places the night goes through, in geometry: what stands along the bar in each,
// what is strung across the river, and the gate you ride in by. world.js puts them out.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { soapGeo } from './cast.js?v=3';
import { PLACES } from './run.js?v=2';

// Every piece carries its own colour and what it is made of, so one shader and
// one draw call does a whole bottle: m = (own light, glass, takes the tint, running liquid)
export function paint(g, col, m) {
  if (g.index) g = g.toNonIndexed();
  const n = g.attributes.position.count, c = new THREE.Color(col), a = new Float32Array(n * 3), b = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; b.set(m, i * 4); }
  g.setAttribute('aCol', new THREE.BufferAttribute(a, 3)); g.setAttribute('aMat', new THREE.BufferAttribute(b, 4));
  g.deleteAttribute('uv'); return g;
}
export const GLASS = [0, 1, 1, 0], SOLID = [0, 0, 0, 0], TINT = [.12, 0, 1, 0], LIT = [.55, 0, 0, 0], NEON = [3, 0, 1, 0], FLOW = [.5, .5, 0, 1], CHROME = [.05, .75, 0, 0];
export const lathe = (pts, col, m, seg = 20) => paint(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg), col, m);
export const at = (g, x, y, z, rx = 0, ry = 0, rz = 0) => { g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); return g.translate(x, y, z); };
export const ball = (r, x, y, z, col, m, d = 8) => paint(new THREE.SphereGeometry(r, d + 2, d).translate(x, y, z), col, m);
export const tube = (pts, r, col, m, closed = false, n = 26) => paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2] || 0)), closed, 'centripetal'), n, r, 6, closed), col, m);
export const line = (a, b, col = '#fff', m = NEON, w = .2) => tube([a, b], w, col, m, false, 1);
const box = (w, h, d, x, y, z, col, m, rx = 0, ry = 0, rz = 0) => at(paint(new THREE.BoxGeometry(w, h, d), col, m), x, y, z, rx, ry, rz);
const block = (s, x, y, z, col, m, rx = 0, ry = 0, rz = 0) => at(paint(soapGeo(s, s, s, .3, 14), col, m), x, y, z, rx, ry, rz);
const post = x => paint(new THREE.CylinderGeometry(.16, .2, 7.4, 6).translate(x, 3.7, -.3), '#2a1c4a', SOLID);
const disc = (r, x, y, z, col, m, n = 24) => at(paint(new THREE.CircleGeometry(r, n), col, m), x, y, z);

// ── on ice ──
const ICE = [.2, 1, 0, 0], TAU2 = Math.PI * 2;
const cubes = () => mergeGeometries([block(2.3, 0, 2.2, 0, '#bfeeff', ICE, .1, .5, .06), block(1.9, 3.1, 1.8, 1.4, '#9fdcff', ICE, 0, 1.1, -.1), block(1.7, .5, 5.7, -.2, '#dff8ff', ICE, .3, .2, .35), lathe([[0, 6.9], [1.3, 7.1], [.9, 7.8], [0, 8]], '#ffffff', [.35, 0, 0, 0], 12)]);
const bucket = () => mergeGeometries([
  lathe([[0, 0], [2.5, 0], [2.6, .4], [3.4, 5.6], [3.75, 5.9], [3.4, 6.1]], '#dfe9f8', CHROME, 26), lathe([[3.02, 2.6], [3.14, 3.3]], '#ff4fa3', LIT, 26),
  ...[[-1.7, 6.4, .9, .4], [.3, 6.7, 1.8, 1.2], [1.8, 6.3, .3, 2], [-.4, 6.4, -1.2, .8]].map(c => block(1.15, c[0], c[1], c[2], '#c8f2ff', ICE, .4, c[3], .3)),
  at(lathe([[1.5, 0], [1.4, 3], [.8, 5.2], [.6, 6.6]], '#1fae7a', [0, 1, 0, 0]), -.6, 6, -.4, 0, 0, .3), at(lathe([[.75, 6.2], [.72, 8.6], [.95, 8.8], [.8, 9.7], [0, 9.9]], '#ffd166', [.3, 0, 0, 0]), -.6, 6, -.4, 0, 0, .3),
  ...[-1, 1].map(s => at(paint(new THREE.TorusGeometry(.8, .17, 6, 16), '#dfe9f8', CHROME), s * 3.7, 4.5, 0, 0, Math.PI / 2))]);
const shards = () => mergeGeometries([[0, 0, 9, 1.5, 0], [2, .6, 6.4, 1.1, -.18], [-1.9, .5, 7, 1.2, .2], [.6, 1.8, 4.4, .9, -.05], [-3.1, 1, 3.8, .8, .32]].map(([x, z, h, r, t]) => at(paint(new THREE.CylinderGeometry(0, r, h, 6).translate(0, h / 2, 0), '#a8e6ff', ICE), x, 0, z, 0, 0, t)));
const signIce = () => mergeGeometries([post(-2.6), post(2.6), line([-3.2, 7.8], [-3.2, 11.4]), tube([[.9, 11], [0, 11.5], [-1.3, 10.8], [-1.5, 9.5], [-1, 8.2], [.1, 7.8], [.9, 8.2]], .2, '#fff', NEON), tube([[3.9, 11.4], [2.1, 11.4], [2.1, 7.8], [3.9, 7.8]], .2, '#fff', NEON, false, 30), line([2.1, 9.6], [3.5, 9.6]),
  ...[0, 1, 2].map(i => { const a = i * Math.PI / 3; return line([-Math.sin(a) * 1.3, 13.9 - Math.cos(a) * 1.3], [Math.sin(a) * 1.3, 13.9 + Math.cos(a) * 1.3], '#eafcff', [2, 0, 0, 0], .12); })]);

// ── the dance floor ──
const speaker = () => mergeGeometries([box(5.4, 9.6, 4, 0, 4.8, 0, '#2b1a52', [.05, 0, 0, 0]), box(5.7, .4, 4.3, 0, 9.7, 0, '#0e0720', SOLID),
  ...[[2.9, 2.1], [7.3, 1.35]].flatMap(([y, r]) => [disc(r, 0, y, 2.03, '#0e0720', SOLID, 30), disc(r * .82, 0, y, 2.07, '#6a2fc0', [.25, 0, 0, 0], 30), disc(r * .36, 0, y, 2.12, '#ff4fa3', [1.1, 0, 0, 0]), at(paint(new THREE.TorusGeometry(r, .13, 6, 30), '#fff', NEON), 0, y, 2.1)])]);
const levels = () => { const p = [box(7.2, .5, 2.2, 0, .25, 0, '#0e0720', SOLID)], H = [4, 7, 9, 6, 3]; for (let i = 0; i < 5; i++) for (let j = 0; j < H[i]; j++) p.push(box(1.1, .72, 1, (i - 2) * 1.35, 1 + j * .95, 0, ['#35e8d8', '#35e8d8', '#6fa8ff', '#6fa8ff', '#b06bff', '#b06bff', '#ff4fa3', '#ff4fa3', '#ffe27a'][j], [1.25, 0, 0, 0])); return mergeGeometries(p); };
const dice = () => { const p = [paint(soapGeo(2.1, 2.1, 2.1, .24, 16), '#fff6fb', [.22, 0, 0, 0])], pip = (x, y, z) => p.push(at(paint(new THREE.SphereGeometry(.42, 8, 6).scale(1, 1, .3), '#ff2f92', [.4, 0, 0, 0]), x, y, z));
  for (const [x, y] of [[-1, 1], [1, 1], [0, 0], [-1, -1], [1, -1]]) pip(x, y, 2.08); for (const [x, z] of [[-.9, .9], [.9, -.9]]) p.push(at(paint(new THREE.SphereGeometry(.42, 8, 6).scale(1, .3, 1), '#ff2f92', [.4, 0, 0, 0]), x, 2.08, z)); for (const s of [-1, 1]) for (const [y, z] of [[1, 1], [0, 0], [-1, -1]]) p.push(at(paint(new THREE.SphereGeometry(.42, 8, 6).scale(.3, 1, 1), '#ff2f92', [.4, 0, 0, 0]), s * 2.08, y, z));
  const g = mergeGeometries(p); g.rotateZ(.32); g.rotateX(.2); return g.translate(0, 2.7, 0); };
const signStar = () => { const q = []; for (let i = 0; i < 10; i++) { const a = i * TAU2 / 10, r = i % 2 ? 1.15 : 2.6; q.push([Math.sin(a) * r, 11 + Math.cos(a) * r]); } const p = [post(0)]; for (let i = 0; i < 10; i++) p.push(line(q[i], q[(i + 1) % 10])); p.push(at(paint(new THREE.TorusGeometry(3.4, .13, 6, 36), '#8ff3ff', [1.9, 0, 0, 0]), 0, 11, 0)); return mergeGeometries(p); };
const mirror = () => { const g = new THREE.IcosahedronGeometry(1.7, 3); const p = [paint(g, '#e6ecff', [.35, .9, 0, 0]).translate(0, 12.6, 0), line([-13.5, 15.6], [13.5, 15.6], '#2a1c4a', SOLID, .09), line([0, 14.3], [0, 15.6], '#2a1c4a', SOLID, .07)];
  const P = p[0].attributes.position, C = p[0].attributes.aCol, M = p[0].attributes.aMat; p[0].computeVertexNormals(); for (let i = 0; i < P.count; i += 3) { const h = Math.sin(i * 12.9898) * 43758.5453 % 1, k = Math.abs(h); for (let j = 0; j < 3; j++) { C.setXYZ(i + j, .55 + k * .45, .5 + k * .3, 1); M.setX(i + j, k > .72 ? 1.2 : .1 + k * .35); } }
  for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 4.6; p.push(at(paint(new THREE.CylinderGeometry(.35, .6, 1.2, 10), '#1b1038', SOLID), x, 15, 0, .3), ball(.42, x, 14.4, .15, '#fff', NEON, 6)); }
  for (const s of [-1, 1]) p.push(line([s * 13.5, 0], [s * 13.5, 15.6], '#2a1c4a', SOLID, .2)); return mergeGeometries(p); };

// ── tiki terrace ──
const palm = () => { const p = [tube([[0, 0], [.5, 4], [.2, 8], [-1, 12.4]], .62, '#b9824e', [.06, 0, 0, 0], false, 14)]; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU2, g = new THREE.PlaneGeometry(1.9, 6.4, 2, 7), P = g.attributes.position; for (let k = 0; k < P.count; k++) { const u = (P.getY(k) + 3.2) / 6.4, x = P.getX(k) * Math.sin(Math.PI * Math.min(1, .12 + u * .95)); P.setXYZ(k, x, .9 * Math.sin(u * 2.4) - u * u * 3.4 - Math.abs(x) * .35, u * 6); } g.computeVertexNormals(); p.push(at(paint(g, i % 2 ? '#2fc47a' : '#1f9f6a', [.16, 0, 0, 0]), -1, 12.4, 0, 0, a)); }
  for (const [x, z] of [[-.4, .6], [-1.5, .5], [-1, -.6]]) p.push(ball(.62, x, 11.8, z, '#7a4a2a', SOLID, 6)); return mergeGeometries(p); };
const pineapple = () => { const p = [lathe([[0, 0], [1.6, .3], [2.4, 1.8], [2.6, 3.6], [2.2, 5.4], [1.2, 6.6], [0, 6.9]], '#ffb52e', [.3, 0, 0, 0], 16)]; for (let j = 0; j < 6; j++) for (let i = 0; i < 9; i++) { const y = .9 + j, r = 2.62 * Math.sqrt(Math.max(.1, 1 - ((y - 3.5) / 3.7) ** 2)), a = (i + (j & 1) * .5) / 9 * TAU2; p.push(ball(.34, Math.sin(a) * r, y, Math.cos(a) * r, '#ff8a1f', [.3, 0, 0, 0], 4)); }
  for (let i = 0; i < 11; i++) { const a = i * 2.4, t = .2 + (i % 4) * .22; p.push(at(paint(new THREE.ConeGeometry(.42, 3.6, 5).translate(0, 1.8, 0), '#2fc47a', [.14, 0, 0, 0]), 0, 6.4, 0, t, a)); } p.push(tube([[.6, 5.6, .6], [2, 9.6, .6], [3.6, 10.2, .6]], .24, '#ff4fa3', LIT, false, 8)); return mergeGeometries(p); };
const torch = () => mergeGeometries([paint(new THREE.CylinderGeometry(.24, .3, 8, 8).translate(0, 4, 0), '#c9a25a', [.05, 0, 0, 0]), ...[2, 4, 6].map(y => paint(new THREE.CylinderGeometry(.34, .34, .18, 8).translate(0, y, 0), '#8a6230', SOLID)), lathe([[.3, 7.6], [1.05, 9.1], [.9, 9.2]], '#6b4a2a', SOLID, 10), lathe([[0, 8.9], [.85, 9.6], [.75, 10.6], [.3, 11.9], [0, 12.7]], '#ff8a1f', [2, 0, 0, 0], 10), lathe([[0, 9], [.95, 9.5], [.35, 10.9], [0, 11.3]], '#ffe27a', [2.4, 0, 0, 0], 10).translate(0, 0, .3)]);
const idol = () => { const w = '#a86a3a', p = [lathe([[0, 0], [2.4, 0], [2.5, 3], [2.2, 3.3], [2.45, 3.6], [2.55, 7.6], [2.2, 8], [2.7, 8.4], [2.9, 10], [0, 10.2]], w, [.06, 0, 0, 0], 9)]; for (const s of [-1, 1]) { p.push(disc(.72, s * 1.05, 6.6, 2.42, '#2a1430', SOLID, 14), disc(.46, s * 1.05, 6.55, 2.46, '#35e8d8', [1.6, 0, 0, 0], 12), box(1.9, .5, .5, s * 1.05, 7.6, 2.3, '#7a4522', SOLID, 0, 0, s * .22)); }
  p.push(box(.8, 1.6, .9, 0, 5.4, 2.5, '#8a5028', SOLID), box(3.3, 1.5, .4, 0, 3.9, 2.3, '#2a1430', SOLID)); for (let i = 0; i < 5; i++) p.push(box(.5, .55, .3, (i - 2) * .62, 4.32, 2.55, '#fff3dc', [.3, 0, 0, 0]), box(.5, .45, .3, (i - 2) * .62, 3.42, 2.55, '#fff3dc', [.3, 0, 0, 0])); return mergeGeometries(p); };
const signTiki = () => mergeGeometries([post(0), tube([[-2.6, 8.2], [-1.6, 11.8], [1.6, 11.8], [2.6, 8.2], [0, 7.4]], .19, '#fff', NEON, true, 40), at(paint(new THREE.TorusGeometry(.62, .16, 6, 20), '#8ff3ff', [1.9, 0, 0, 0]), -1, 10.3, 0), at(paint(new THREE.TorusGeometry(.62, .16, 6, 20), '#8ff3ff', [1.9, 0, 0, 0]), 1, 10.3, 0), line([-1.2, 8.6], [1.2, 8.6], '#ffe27a', [1.9, 0, 0, 0]), ...[-1, 0, 1].map(i => line([i * 1.1, 12.2], [i * 1.9, 14], '#ff7a3a', [2, 0, 0, 0], .15))]);
const lanterns = () => { const p = [tube([[-13.5, 13.6], [-7, 10.4], [0, 9.6], [7, 10.4], [13.5, 13.6]], .06, '#2a1c4a', SOLID, false, 24)]; for (let i = 0; i < 9; i++) { const x = (i - 4) * 2.9, y = 9.6 + 4 * (x / 13.5) ** 2 - .9; p.push(lathe([[.3, -.75], [.8, -.35], [.88, 0], [.8, .35], [.3, .75]], ['#ff5a3a', '#ffd166', '#35c8a8'][i % 3], [1.15, 0, 0, 0], 10).translate(x, y, 0)); } for (const s of [-1, 1]) p.push(line([s * 13.5, 0], [s * 13.5, 13.8], '#c9a25a', SOLID, .2)); return mergeGeometries(p); };

// ── the kitchen ──
const plates = () => { const p = []; for (let i = 0; i < 9; i++) p.push(at(lathe([[0, 0], [1.5, 0], [2.9, .5], [3, .62], [1.5, .22], [0, .2]], i % 3 === 1 ? '#8fd8d0' : '#fffaf0', [.2, 0, 0, 0], 26), Math.sin(i * 2.1) * .28, i * .52, Math.cos(i * 1.7) * .2, Math.sin(i) * .03, 0, Math.cos(i * 1.3) * .04)); p.push(at(lathe([[0, 0], [1.2, .1], [1.9, 1.5], [1.75, 1.5], [1.1, .3], [0, .3]], '#ff7a5a', [.2, 0, 0, 0], 20), .2, 5.1, 0)); return mergeGeometries(p); };
const pot = () => mergeGeometries([lathe([[0, .9], [3, .9], [3.15, 1.2], [3.15, 5.6], [3.35, 5.8]], '#d5dff0', CHROME, 28), lathe([[3.4, 5.8], [2.9, 6.5], [1, 7], [0, 7]], '#c5d2e8', CHROME, 28), ball(.6, 0, 7.5, 0, '#d6301c', [.2, 0, 0, 0]), ...[-1, 1].map(s => at(paint(new THREE.TorusGeometry(.8, .22, 6, 14), '#d6301c', [.1, 0, 0, 0]), s * 3.5, 4.6, 0)), ...Array.from({ length: 12 }, (_, i) => at(paint(new THREE.ConeGeometry(.3, 1.1, 6), '#5ab8ff', [2, 0, 0, 0]), Math.sin(i / 12 * TAU2) * 2.6, .55, Math.cos(i / 12 * TAU2) * 2.6)), ...[[0, 8.6, .7], [.8, 9.7, .95], [-.3, 11, 1.2]].map(b => ball(b[2], b[0] + 1.6, b[1], 0, '#fffaf0', [.4, 0, 0, 0], 7))]);
const shaker = () => mergeGeometries([lathe([[0, 0], [2.1, 0], [2.2, .4], [1.7, 5.6]], '#e8f6ff', [.14, 1, 0, 0], 8), lathe([[0, .3], [1.95, .4], [1.72, 3.7], [0, 3.9]], '#ffffff', [.5, 0, 0, 0], 8), lathe([[1.85, 5.5], [1.9, 6.2], [1.5, 7.3], [0, 7.7]], '#d5dff0', CHROME, 16), disc(.75, 0, 3, 2, '#ff4fa3', LIT, 18), ...[0, 1, 2, 3, 4].map(i => ball(.13, Math.sin(i * 1.26) * .8, 7.5, Math.cos(i * 1.26) * .8, '#2a1c4a', SOLID, 4))]);
const cutlery = () => { const c = '#e3ebfa', p = [lathe([[0, 0], [2.2, 0], [2.5, 4.6], [2.3, 4.6]], '#35c8a8', [.12, .5, 0, 0], 22), tube([[-.9, 3, 0], [-1.5, 8.6, 0]], .3, c, CHROME, false, 2)]; for (let i = 0; i < 4; i++) p.push(tube([[-1.6, 8.8, 0], [-1.6 + (i - 1.5) * .5, 9.8, 0], [-1.75 + (i - 1.5) * .5, 12.8, 0]], .16, c, CHROME, false, 6)); p.push(at(paint(new THREE.BoxGeometry(1.2, 6.4, .2), c, CHROME), 1.7, 10.2, 0, 0, 0, -.12), tube([[.9, 3, 0], [1.4, 7.2, 0]], .34, '#d6301c', [.15, 0, 0, 0], false, 2)); p.push(at(paint(new THREE.SphereGeometry(1.05, 12, 8).scale(1, 1.4, .3), c, CHROME), .1, 10.6, .7), tube([[0, 3, .6], [.1, 9.4, .7]], .24, c, CHROME, false, 2)); return mergeGeometries(p); };
const signHot = () => mergeGeometries([post(0), tube([[-2.8, 8.2], [2.8, 8.2], [2.2, 7.2], [-2.2, 7.2]], .18, '#fff', NEON, true, 30), ...[-1, 0, 1].map(i => tube([[i * 1.5, 9.2], [i * 1.5 + .6, 10.4], [i * 1.5 - .5, 11.8], [i * 1.5 + .2, 13.2]], .18, '#fff', NEON, false, 18))]);
const lamps = () => { const p = [line([-13.5, 14.6], [13.5, 14.6], '#5f7a86', CHROME, .2)]; for (let i = 0; i < 5; i++) { const x = (i - 2) * 5; p.push(line([x, 14.6], [x, 12.4], '#2a3a4a', SOLID, .06), lathe([[.25, 1.1], [.5, 1], [1.7, 0], [1.6, 0]], i % 2 ? '#d6301c' : '#35c8a8', [.12, 0, 0, 0], 18).translate(x, 11.4, 0), ball(.55, x, 11.35, 0, '#fff0b8', [2, 0, 0, 0], 7)); } for (const s of [-1, 1]) p.push(line([s * 13.5, 0], [s * 13.5, 14.6], '#5f7a86', CHROME, .22)); return mergeGeometries(p); };

// kind: [make, halo height, halo size, halo strength]
export const KINDS = { cubes: [cubes, 3, 7, .28], bucket: [bucket, 6, 8, .2], shards: [shards, 4, 7, .3], ice: [signIce, 10, 10, .7], speaker: [speaker, 3, 7, .35], levels: [levels, 5, 9, .5], dice: [dice, 0, 0, 0], star: [signStar, 11, 11, .7], mirror: [mirror, 0, 0, 0],
  palm: [palm, 0, 0, 0], pineapple: [pineapple, 4, 7, .3], torch: [torch, 10.6, 9, .9], idol: [idol, 6, 6, .15], face: [signTiki, 10, 10, .7], lanterns: [lanterns, 0, 0, 0],
  plates: [plates, 0, 0, 0], pot: [pot, 1.4, 6, .3], shaker: [shaker, 0, 0, 0], cutlery: [cutlery, 0, 0, 0], hot: [signHot, 10, 9, .7], lamps: [lamps, 0, 0, 0] };
export const SIGNS = new Set(['suds', 'glass', 'arrows', 'ice', 'star', 'face', 'hot']);
// near the river, further back, and strung across it
export const SETS = [
  { near: ['pint', 'bottleA', 'tap', 'cap', 'suds', 'cocktail', 'bottleB', 'cap', 'arrows', 'pint', 'tap', 'bottleA', 'cap', 'glass', 'cocktail'], back: ['bottleA', 'bottleB', 'pint', 'bottleA', 'bottleB', 'cocktail'], over: ['bulbs'] },
  { near: ['bucket', 'cubes', 'shards', 'ice', 'cubes', 'bottleB', 'shards', 'cubes', 'glass', 'bucket', 'shards'], back: ['shards', 'cubes', 'bottleB', 'shards', 'bucket'], over: ['bulbs'] },
  { near: ['speaker', 'levels', 'dice', 'star', 'speaker', 'cocktail', 'levels', 'dice', 'arrows', 'speaker', 'levels'], back: ['speaker', 'levels', 'bottleA', 'speaker', 'levels'], over: ['mirror'] },
  { near: ['palm', 'torch', 'pineapple', 'idol', 'torch', 'cocktail', 'face', 'palm', 'torch', 'pineapple', 'palm', 'idol'], back: ['palm', 'palm', 'idol', 'pineapple', 'palm'], over: ['lanterns'] },
  { near: ['plates', 'pot', 'shaker', 'cutlery', 'hot', 'plates', 'tap', 'pot', 'cutlery', 'shaker', 'plates'], back: ['pot', 'plates', 'cutlery', 'shaker', 'bottleB'], over: ['lamps'] },
];

// ── the gate: a neon arch over the river with the name of what is behind it ──
export function gateGeo() {
  const p = [], arch = (r, w, col, m) => { const q = [[-6.6 * r, 0]]; q.push([-6.6 * r, 5]); for (let i = 0; i <= 10; i++) { const a = Math.PI * (1 - i / 10); q.push([Math.cos(a) * 6.6 * r, 7 + Math.sin(a) * 4 * r]); } q.push([6.6 * r, 5], [6.6 * r, 0]); p.push(tube(q, w, col, m, false, 60)); };
  arch(1, .3, '#fff', NEON); arch(1.1, .16, '#ffe27a', [2, 0, 0, 0]); arch(1.2, .3, '#fff', NEON);
  p.push(box(15.4, 4.3, .4, 0, 14.4, -.2, '#140a2c', SOLID)); for (const y of [12.2, 16.6]) p.push(line([-7.8, y], [7.8, y], '#fff', NEON, .16)); for (const s of [-1, 1]) p.push(line([s * 7.8, 12.2], [s * 7.8, 16.6], '#fff', NEON, .16));
  return mergeGeometries(p);
}
export function nameTexture(i) {
  const c = document.createElement('canvas'); c.width = 768; c.height = 200; const g = c.getContext('2d'), n = PLACES[i].name; g.textAlign = 'center'; g.textBaseline = 'middle'; let z = 150; do { g.font = `italic 900 ${z}px system-ui, "Segoe UI", sans-serif`; z -= 6; } while (g.measureText(n).width > 710);
  g.fillStyle = '#fff'; g.fillText(n, 384, 106); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
