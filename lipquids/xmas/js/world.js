// Christmas night on the giant bar: the river, both banks, the sky, the camera,
// the bloom and the woozy pass. Reads S (../DESIGN.md) once a frame, never changes it.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LANES, MID, LANE_W, K, RISE, PLAYER_DEPTH, river, big, heightAt } from '../../js/space.js?v=1';
import { BLUE, PALE, EQ, NOTE_W, NOTE_BOXES, noteGeo, textGeo, wordmarkGeo } from './marks.js?v=1';

const MAXROWS = 40, BINS = 16, BIN = 8.5, Z_NEAR = 18, Z_FAR = -118, SPAN = Z_NEAR - Z_FAR, TILE = 12;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k;
const ease = (rate, dt) => 1 - Math.exp(-rate * dt), smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const TAU = Math.PI * 2;

// One look a round. mix: how much of each thing floats in the river
// [orange slices and star anise, beer, champagne, electric, candy, gold]
export const PALETTES = [
  { sky: ['#02082a', '#0b2f86', '#7fb0ff'], water: ['#2c0216', '#c01440'], foam: '#f4fbff', line: '#ff9a4a', glow: '#ffb347', bubble: '#ffd9b0', aur: ['#1dffa0', '#2a6bff'], mix: [1, 0, 0, 0, 0, 0] },      // glögi
  { sky: ['#021024', '#0a4a78', '#ffd08a'], water: ['#6b2600', '#f29a08'], foam: '#fffaf0', line: '#fff0b0', glow: '#ffc65a', bubble: '#fff0c0', aur: ['#2affc8', '#0f8cff'], mix: [0, 1, 0, 0, 0, 0] },      // beer
  { sky: ['#0d0530', '#4a2390', '#ffb6cf'], water: ['#8a2440', '#ff9d92'], foam: '#fffafc', line: '#ffffff', glow: '#ff8fc0', bubble: '#fff4d8', aur: ['#ff6fd0', '#7a5bff'], mix: [0, 0, 1, 0, 0, 0] },      // champagne
  { sky: ['#01020f', '#04186e', '#2ab8ff'], water: ['#01063a', '#0a4dff'], foam: '#eef6ff', line: '#5affff', glow: '#4fd8ff', bubble: '#c0f2ff', aur: ['#28f0ff', '#a040ff'], mix: [0, 0, 0, 1, 0, 0] },      // shots
  { sky: ['#1a0236', '#7a12a0', '#ff86b0'], water: ['#8a0420', '#ff3050'], foam: '#fff6fb', line: '#ffffff', glow: '#ff5aa8', bubble: '#ffe0f2', aur: ['#7dff3a', '#ff3ad0'], mix: [0, 0, .5, 0, 1, 0] },     // candy
  { sky: ['#01010c', '#1c1260', '#ffb450'], water: ['#0a0530', '#5a28d0'], foam: '#fff8ea', line: '#ffd76a', glow: '#ffc65a', bubble: '#ffe9b8', aur: ['#2affb0', '#ff4fb0'], mix: [0, 0, .6, .25, 0, 1] },   // last order
];

// ---------------------------------------------------------------- shared shader text

const SKY = /* glsl */`
uniform vec3 uSky0, uSky1, uSky2, uMoon;
vec3 skyCol(vec3 d){
  float y = d.y;
  vec3 c = mix(uSky2*.12+uSky1*.42, uSky1*.62, smoothstep(-.03, .13, y));
  c = mix(c, uSky0, smoothstep(.07, .40, y));
  float s = max(dot(normalize(d*vec3(1.,1.4,1.)), normalize(uMoon*vec3(1.,1.4,1.))), 0.);
  c += (uSky2*.5+vec3(.10,.16,.3)) * (pow(s, 40.)*.30 + pow(s, 7.)*.06);
  return c;
}
float hazeAt(float dist){ float f = max(dist-24., 0.)/84.; return 1. - exp(-f*f*1.35); }
`;
const SNOW = /* glsl */`
vec3 snowCol(float lit, vec3 near){ return mix(mix(uSky1,vec3(.03,.10,.42),.5)*.26, vec3(.19,.29,.60)*(.8+.2*uFoam), lit) + near*(.30+1.0*lit); }
`;
const BEND = /* glsl */`
uniform vec2 uBend;
vec2 bendAt(float z){ float d = max(0., -z-8.)/54.; return vec2(uBend.x*15.*d*d, uBend.y*7.*d*d); }
`;
const OUT = /* glsl */`
#include <tonemapping_fragment>
#include <colorspace_fragment>
`;

// ---------------------------------------------------------------- one tiling noise picture, made once
// r soft clouds, g bubble cells (0 at a cell's middle), b walls between bubbles, a fine grain
function noiseTexture() {
  const N = 256, px = new Uint8Array(N * N * 4);
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const lattice = {}; const lat = n => lattice[n] ||= Float32Array.from({ length: n * n }, rnd);
  const val = (x, y, n) => {
    const l = lat(n), fx = x * n / N, fy = y * n / N, x0 = fx | 0, y0 = fy | 0; let u = fx - x0, v = fy - y0;
    u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const x1 = (x0 + 1) % n, y1 = (y0 + 1) % n;
    return (l[y0 * n + x0] * (1 - u) + l[y0 * n + x1] * u) * (1 - v) + (l[y1 * n + x0] * (1 - u) + l[y1 * n + x1] * u) * v;
  };
  const C = 11, jx = Float32Array.from({ length: C * C }, () => .12 + rnd() * .76), jy = Float32Array.from({ length: C * C }, () => .12 + rnd() * .76);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const cx = x * C / N, cy = y * C / N, ix = cx | 0, iy = cy | 0; let f1 = 9, f2 = 9;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
      const q = ((iy + j + C) % C) * C + (ix + i + C) % C, dx = ix + i + jx[q] - cx, dy = iy + j + jy[q] - cy, d = Math.sqrt(dx * dx + dy * dy);
      if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d;
    }
    const o = (y * N + x) * 4;
    px[o] = 255 * clamp((val(x, y, 6) * .5 + val(x, y, 13) * .3 + val(x, y, 27) * .2 - .5) * 1.7 + .5, 0, 1);
    px[o + 1] = 255 * clamp(f1 * 1.05, 0, 1); px[o + 2] = 255 * clamp((f2 - f1) * 1.6, 0, 1);
    px[o + 3] = 255 * (val(x, y, 32) * .5 + val(x, y, 64) * .5);
  }
  const t = new THREE.DataTexture(px, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}

// ---------------------------------------------------------------- the bar at Christmas, in geometry
// Every piece carries its own colour and what it is made of, so one shader and one
// draw call does a whole bottle. m = (own light, glass, takes the tint, special):
//   glass -1   the colour exactly as given, for the AriTunes blue
//   special    < 0 a fairy light, the number is when it blinks; .5 bubbles inside; 1 running liquid;
//              3 candy stripes; 4 knitted, striped round; 5 knitted, striped down; 6 a flame; 10 a block of the EQ
function paint(g, col, m) {
  if (g.index) g = g.toNonIndexed();
  const q = g.attributes.position, n = q.count, c = new THREE.Color(), a = new Float32Array(n * 3), b = new Float32Array(n * 4), by = typeof col === 'function';
  if (!by) c.set(col);
  for (let i = 0; i < n; i++) { if (by) c.set(col(q.getX(i), q.getY(i), q.getZ(i))); a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; b.set(m, i * 4); }
  g.setAttribute('aCol', new THREE.BufferAttribute(a, 3)); g.setAttribute('aMat', new THREE.BufferAttribute(b, 4));
  g.deleteAttribute('uv'); return g;
}
const GLASS = [0, 1, 1, 0], SOLID = [0, 0, 0, 0], LIT = [.5, 0, 0, 0], LAMP = [1.5, 0, 0, 0], ICE = [.15, 0, 0, 0], BRAND = [0, -1, 0, 0], KNIT = [.1, 0, 0, 4], KNIT_DOWN = [.1, 0, 0, 5], CANDY = [.16, 0, 0, 3], FLAME = [2.2, 0, 0, 6];
const RED = '#e2283f', PINE = '#0f5a3c', GOLD = '#ffc65a', WHITE = '#f4fbff', WOOD = '#4a2413', GINGER = '#b0642a';
const lathe = (pts, col, m, seg = 20) => paint(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg), col, m);
const at = (g, x, y, z, rx = 0, ry = 0, rz = 0) => { g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); return g.translate(x, y, z); };
const ball = (r, x, y, z, col, m, d = 8) => paint(new THREE.SphereGeometry(r, d + 2, d).translate(x, y, z), col, m);
const pip = (r, x, y, z, col, m) => paint(new THREE.OctahedronGeometry(r, 0).translate(x, y, z), col, m);      // from far off nobody counts the corners
const bead = (r, x, y, z, col, m) => paint(new THREE.OctahedronGeometry(r, 1).translate(x, y, z), col, m);
const box = (w, h, d, x, y, z, col, m = SOLID) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), col, m);
const tube = (pts, r, col, m, closed = false, n = 26, k = 6) => paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2] || 0)), closed, 'centripetal'), n, r, k, closed), col, m);
const donut = (r, w, x, y, z, col, m, sy = 1, a = 8, b = 22) => paint(new THREE.TorusGeometry(r, w, a, b).rotateX(Math.PI / 2).scale(1, sy, 1).translate(x, y, z), col, m);
const cut = (pts, depth, col, m) => { const s = new THREE.Shape(); pts.forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])); return paint(depth ? new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }) : new THREE.ShapeGeometry(s), col, m); };
const LIGHTS = [GOLD, RED, '#2f7bff', WHITE], blink = i => -((i * .381966) % .98 + .01);
const star = (r, x, y, z, col, m, n = 5, inner = .45) => cut(Array.from({ length: n * 2 }, (_, i) => { const a = i / (n * 2) * TAU + Math.PI / 2, q = i % 2 ? r * inner : r; return [Math.cos(a) * q, Math.sin(a) * q]; }), .3, col, m).translate(x, y, z - .15);
// the official note, h tall, standing on y, front face at z
const note = (h, x, y, z, col = BLUE, deep = 0, m = BRAND) => paint(noteGeo(deep).scale(h, h, 1), col, m).translate(x, y, z);
const FONT = { G: '01111100001011110001 01111', L: '10000100001000010000 11111', 'Ö': '01010011101000110001 01110', I: '11111001000010000100 11111', K: '10001100101110010010 10001', P: '11110100011111010000 10000', S: '01111100000111000001 11110', H: '10001100011111110001 10001', O: '01110100011000110001 01110' };
function pixels(text, s, x, y, z, col, m) {           // our own words, in squares
  const p = [], w = (text.length * 6 - 1) * s;
  [...text].forEach((ch, n) => [...FONT[ch].replace(' ', '')].forEach((b, i) => { if (b === '1') p.push(box(s * .92, s * .92, s * .4, x - w / 2 + (n * 6 + i % 5 + .5) * s, y + (4.5 - (i / 5 | 0)) * s, z, col, m)); }));
  return mergeGeometries(p);
}

function santaHat(r, y, x = 0, lean = 1, col = RED, small = false) {   // small: for a head in a crowd
  const p = [donut(r, r * .30, x, y, 0, WHITE, ICE, 1.1, small ? 4 : 8, small ? 9 : 22)], n = small ? 4 : 7, J = small ? 7 : 14; let px = x, py = y;
  const pts = [[0, 0], [0, .9], [.12, 1.7], [.5, 2.35], [1.05, 2.6], [1.5, 2.2]], R = [1, .86, .66, .47, .30, .16];
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(q[0] * r * lean, q[1] * r, 0))), n * 2, 1, J, false), q = g.attributes.position, c = new THREE.CatmullRomCurve3(pts.map(v => new THREE.Vector3(v[0] * r * lean, v[1] * r, 0)));
  for (let i = 0; i <= n * 2; i++) { const o = c.getPointAt(i / (n * 2)), f = i / (n * 2) * (R.length - 1), a = Math.min(R.length - 2, f | 0), k = r * mix(R[a], R[a + 1], f - a); for (let j = 0; j <= J; j++) { const e = i * (J + 1) + j; q.setXYZ(e, x + o.x + (q.getX(e) - o.x) * k, y + o.y + (q.getY(e) - o.y) * k, q.getZ(e) * k); } }
  g.computeVertexNormals(); px = x + 1.5 * r * lean; py = y + 2.1 * r;
  p.push(paint(g, col, [.14, 0, 0, 0]), small ? bead(r * .36, px, py, 0, WHITE, ICE) : ball(r * .36, px, py, 0, WHITE, ICE, 7)); return mergeGeometries(p);
}
function bobble(r, y) {
  return mergeGeometries([donut(r, r * .28, 0, y, 0, WHITE, [.3, 0, 0, 4], 1.3), lathe([[r * 1.04, y], [r * 1.05, y + r * .7], [r * .8, y + r * 1.35], [r * .3, y + r * 1.65], [0, y + r * 1.7]], BLUE, KNIT_DOWN, 18), ball(r * .42, 0, y + r * 2, 0, WHITE, ICE, 7)]);
}
function scarf(r, y, col) {
  return mergeGeometries([donut(r, r * .34, 0, y, 0, col, KNIT, 1.1), donut(r * .94, r * .30, 0, y + r * .5, 0, col, KNIT, 1.1), paint(new THREE.BoxGeometry(r * .8, r * 3.1, r * .2, 1, 4, 1).rotateZ(.14).translate(r * .55, y - r * 1.5, r * 1.24), col, KNIT_DOWN)]);
}

function bottleA() {        // long neck, the house label
  const paper = [.18, 0, 0, 0], p = [
    lathe([[0, 0], [2.2, 0], [2.45, .3], [2.5, 2.6]], '#fff', GLASS), lathe([[2.56, 2.6], [2.56, 2.95]], BLUE, BRAND), lathe([[2.55, 2.95], [2.55, 7.9]], WHITE, paper), lathe([[2.56, 7.9], [2.56, 8.25]], BLUE, BRAND),
    lathe([[2.5, 8.25], [2.5, 9.4], [2.3, 10.5], [1.6, 11.9], [1.05, 13], [.92, 14.2], [.9, 17]], '#fff', GLASS), scarf(1.42, 12.1, RED), santaHat(1.25, 16.6)];
  for (const s of [0, Math.PI]) p.push(at(paint(bendRound(noteGeo().scale(3.7, 3.7, 1), 2.6), BLUE, BRAND), 0, 3.55, 0, 0, s));
  return mergeGeometries(p);
}
function bendRound(g, r) { const q = g.attributes.position; for (let i = 0; i < q.count; i++) { const a = q.getX(i) / r; q.setXYZ(i, Math.sin(a) * r, q.getY(i), Math.cos(a) * r); } g.computeVertexNormals(); return g; }
function bottleB() {        // broad shoulders, in a bobble hat
  const p = [lathe([[0, 0], [2.9, 0], [3.1, .3], [3.15, 2]], '#fff', GLASS), lathe([[3.2, 2], [3.2, 6]], '#f7ead0', [.16, 0, 0, 0]), lathe([[3.23, 2.2], [3.23, 2.6]], RED, LIT), lathe([[3.23, 5.4], [3.23, 5.8]], RED, LIT),
    lathe([[3.15, 6], [3.15, 7.8], [2.9, 8.9], [2, 9.7], [1.1, 10.1], [.95, 10.6], [.95, 12.6]], '#fff', GLASS), scarf(1.3, 10.4, BLUE), bobble(1.25, 12.4)];
  for (const s of [0, Math.PI]) p.push(at(star(1.25, 0, 0, 0, RED, LIT, 8, .5), 0, 4, 3.2).rotateY(s));
  return mergeGeometries(p);
}
function pint() {
  const foam = [.34, 0, 0, 0], p = [
    lathe([[0, 0], [2.1, 0], [2.2, .7]], '#bfeaff', [.12, 1, 0, 0], 22), lathe([[2.14, .7], [2.6, 4], [2.95, 7.4]], '#ffb52e', [.42, 1, 0, .5], 22),
    lathe([[2.98, 7.3], [3.12, 8.3], [3.3, 9], [3.05, 9.7], [2, 10.1], [0, 10.3]], '#fff6e0', foam, 22), tube([[2.5, 2.2], [4.3, 2.5], [4.6, 4.4], [4.2, 6.2], [2.9, 6.6]], .36, '#cfefff', [.15, 1, 0, 0], false, 16)];
  for (let i = 0; i < 9; i++) { const a = i * .7, r = 2.5 + (i % 3) * .25; p.push(ball(.75 + (i % 4) * .17, Math.cos(a) * r, 9.2 + (i % 2) * .35, Math.sin(a) * r, '#fff6e0', foam, 6)); }
  p.push(ball(.5, 1.6, 7.6, 2.6, '#fff6e0', foam, 6), at(santaHat(1.9, 0, 0, -1), .5, 10.2, 0, 0, 0, -.12)); return mergeGeometries(p);
}
function cocktail() {
  const p = [lathe([[0, 0], [1.9, 0], [1.8, .16], [.3, .4], [.17, 1], [.17, 4.6]], '#dff6ff', [.18, 1, 0, 0], 18), lathe([[.2, 4.6], [3.05, 8]], '#fff', [.62, 1, 1, .5], 20), lathe([[3.05, 8], [0, 8.02]], '#fff', [.9, 0, 1, 0], 20), lathe([[3.05, 8], [3.7, 8.8], [3.76, 8.8]], '#dff6ff', [.3, 1, 0, 0], 20),
    tube([[-1.2, 5.8, .3], [.6, 9.6, .3], [1.2, 11.2, .3], [2.2, 11.8, .3], [3, 11, .3]], .26, RED, CANDY, false, 16), tube([[.8, 6.6, 0], [-1.7, 10.6, 0]], .07, '#d9a066', SOLID, false, 3), at(paint(new THREE.ConeGeometry(2, .95, 10, 1, true), BLUE, [.3, 0, 0, 0]), -1.75, 10.6, 0, 0, 0, .5), ball(.62, 1.5, 8.2, .9, RED, [.4, 0, 0, 0], 8)];
  return mergeGeometries(p);
}
function tap() {            // pours to its own -x; stands 10.4 from the middle, so the beer lands on the lip
  const chrome = [.05, .75, 0, 0], p = [lathe([[0, 0], [1.7, 0], [1.6, .5], [.95, .9], [.85, 7.2], [1.15, 7.5], [1.15, 9.6], [.8, 10.2], [0, 10.3]], '#cfd8ee', chrome, 16), tube([[0, 8.6], [-1.8, 8.8], [-3, 8.5], [-3.35, 7.6], [-3.35, 6.9]], .46, '#cfd8ee', chrome, false, 14),
    tube([[-1.9, 9.2], [-2.05, 11.4], [-2.4, 13], [-3.4, 13.4], [-3.9, 12.5]], .36, RED, CANDY, false, 18), scarf(1.05, 5.2, RED), santaHat(1.15, 10), lathe([[.62, 0], [.42, 3], [.36, 7]], '#ffb52e', [.5, .5, 0, 1], 10).translate(-3.35, 0, 0)];
  for (let i = 0; i < 7; i++) { const a = i * .9; p.push(ball(.55 + (i % 3) * .2, -3.35 + Math.cos(a) * .95, .3 + (i % 2) * .22, Math.sin(a) * .95, '#fffaf0', [.45, 0, 0, 0], 6)); }
  return mergeGeometries(p);
}
function pot() {            // glögi, enough for the street
  const enamel = [.13, .12, 0, 0], p = [box(8.6, .7, 8.6, 0, .35, 0, WOOD), lathe([[0, .7], [3.7, .7], [4.1, 1.2], [4.25, 6.4]], RED, enamel, 26), lathe([[4.25, 6.4], [4.6, 6.5], [4.6, 7], [4, 7], [3.95, 6.3]], WHITE, ICE, 26), lathe([[4, 6.35], [0, 6.5]], '#7a0a2a', [.7, 0, 0, 0], 20),
    tube([[-4.2, 5.2], [-5.8, 5.4], [-5.8, 3.9], [-4.15, 3.8]], .33, WHITE, ICE, false, 12), tube([[4.2, 5.2], [5.8, 5.4], [5.8, 3.9], [4.15, 3.8]], .33, WHITE, ICE, false, 12),
    tube([[1.2, 6.2, .4], [2.6, 9.4, .2], [3.6, 11.6, 0], [4.5, 11.8, 0], [4.8, 11, 0]], .28, '#dfe6f5', [.16, .5, 0, 0], false, 16)];
  for (const [x, z] of [[-1.6, 1.2], [1.4, -1.5], [-.6, -2]]) p.push(at(paint(new THREE.CylinderGeometry(1.15, 1.15, .28, 16), '#ff9a2a', [.8, 0, 0, 0]), x, 6.6, z, .1, 0, .08));
  for (const s of [0, Math.PI]) p.push(at(pixels('GLÖGI', .235, 0, 0, 0, WHITE, [.6, 0, 0, 0]), 0, 3.1, 4.42).rotateY(s));
  for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; p.push(ball(.24, Math.sin(a) * 4.2, 2, Math.cos(a) * 4.2, WHITE, ICE, 4)); }
  return mergeGeometries(p);
}
function house() {
  const p = [box(7, 5.4, 5.6, 0, 2.7, 0, GINGER, [.12, 0, 0, 0]), cut([[-3.5, 5.4], [3.5, 5.4], [0, 9.2]], 5.6, GINGER, [.12, 0, 0, 0]).translate(0, 0, -2.8)];
  for (const s of [-1, 1]) {
    p.push(at(box(5.9, .8, 7, 0, 0, 0, WHITE, ICE), s * 2.15, 7.75, 0, 0, 0, -s * .826), at(box(5.8, .4, 6.6, 0, 0, 0, '#7a3c16', SOLID), s * 1.9, 7.35, 0, 0, 0, -s * .826));
    for (let i = 0; i < 7; i++) p.push(ball(.42 + (i % 3) * .14, s * 4.25, 5.55 - (i % 2) * .15, -3 + i, WHITE, ICE, 5));
    for (const z of [-2.85, 2.85]) { p.push(tube([[s * 3.5, .2, z], [s * 3.5, 5.3, z]], .17, WHITE, ICE, false, 3), tube([[s * 3.6, 5.3, z], [0, 9.2, z]], .2, WHITE, ICE, false, 3)); }
  }
  for (const f of [-1, 1]) {
    const z = f * 2.83;
    p.push(box(1.7, 3, .16, 0, 1.5, z, '#6a2a10', SOLID), tube([[-1, .1, z], [-1, 2.8, z], [0, 3.7, z], [1, 2.8, z], [1, .1, z]], .2, RED, CANDY, false, 20), ball(.16, .5, 1.4, z + f * .1, GOLD, LAMP, 4));
    for (const s of [-1, 1]) p.push(box(1.45, 1.7, .14, s * 2.2, 3, z, GOLD, [1.25, 0, 0, 0]), box(1.6, .16, .24, s * 2.2, 3, z, WHITE, ICE), box(.16, 1.9, .24, s * 2.2, 3, z, WHITE, ICE), box(1.8, .3, .4, s * 2.2, 2.05, z, WHITE, ICE), ball(.26, s * 2.2, 4.6, z, s > 0 ? RED : BLUE, LIT, 5));
    p.push(paint(new THREE.CircleGeometry(.8, 16).rotateY(f < 0 ? Math.PI : 0).translate(0, 6.4, z + f * .03), GOLD, [1.25, 0, 0, 0]), paint(new THREE.TorusGeometry(.82, .16, 6, 18).translate(0, 6.4, z), WHITE, ICE));
  }
  for (const s of [-1, 1]) for (const z of [-1.3, 1.3]) p.push(box(.14, 1.6, 1.5, s * 3.52, 3, z, GOLD, [1.25, 0, 0, 0]), box(.24, .16, 1.6, s * 3.52, 3, z, WHITE, ICE), box(.24, 1.8, .16, s * 3.52, 3, z, WHITE, ICE));
  p.push(box(1.3, 2.6, 1.3, 1.9, 8.9, -1, '#8a4418', SOLID), box(1.7, .6, 1.7, 1.9, 10.3, -1, WHITE, ICE));
  for (let i = 0; i < 6; i++) p.push(ball(.36, 0, 9.85, -2.8 + i * 1.12, [RED, GOLD, PINE, '#2f7bff'][i % 4], LIT, 5));
  return mergeGeometries(p);
}
function cane() {           // a lamp post you could eat
  return mergeGeometries([ball(1.5, 0, 0, 0, WHITE, ICE, 6), tube([[0, 0], [0, 5], [0, 10], [.5, 12.4], [2.2, 13.4], [3.9, 12.6], [4.3, 11]], .52, RED, CANDY, false, 44, 10), tube([[4.3, 11], [4.3, 10]], .07, '#1a1030', SOLID, false, 2),
    lathe([[0, 10.1], [1.1, 9.5], [1.2, 9.3]], '#1b2450', SOLID, 6).translate(4.3, 0, 0), lathe([[.95, 9.3], [.8, 7.5]], GOLD, [1.35, 0, 0, 0], 6).translate(4.3, 0, 0), lathe([[1, 7.5], [.6, 7.1], [0, 7]], '#1b2450', SOLID, 6).translate(4.3, 0, 0),
    at(santaBow(), .1, 9.3, .6)]);
}
function santaBow(col = BLUE) { const m = [.3, 0, 0, 0]; return mergeGeometries([ball(.42, 0, 0, 0, col, m, 5), paint(new THREE.TorusGeometry(.75, .27, 6, 12).scale(1, .62, .7).rotateZ(.35).translate(.95, .25, 0), col, m), paint(new THREE.TorusGeometry(.75, .27, 6, 12).scale(1, .62, .7).rotateZ(-.35).translate(-.95, .25, 0), col, m), box(.34, 1.5, .16, .45, -.95, 0, col, m), box(.34, 1.5, .16, -.45, -.95, 0, col, m)]); }
function jag(R, h, y, n, k, col, m, f = 1) {            // one skirt of a spruce; f: how far down it comes
  const v = [], ring = []; for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * TAU, q = f * (i % 2 ? k : 1); ring.push([Math.cos(a) * R * q, y + h * (1 - q) - (i % 2 ? 0 : h * .07), Math.sin(a) * R * q]); }
  for (let i = 0; i < n * 2; i++) { const a = ring[i], b = ring[(i + 1) % (n * 2)]; v.push(0, y + h, 0, ...b, ...a); if (f === 1) v.push(0, y + h * .3, 0, ...a, ...b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return paint(g, col, m);
}
function spruce(top = true, tiers = 5, lamps = 1, far = false) {
  const p = [lathe([[.9, 0], [.75, 2.4]], WOOD, SOLID, 8), ball(3, 0, -1.7, 0, WHITE, ICE, 7)]; let c = 0;
  for (let i = 0; i < tiers; i++) {
    const u = i / tiers, R = 4.9 * (1 - u * .86), h = 4.6 * (1 - u * .35), y = 1.5 + u * 11.6, n = i > 2 ? 7 : 9;
    p.push(jag(R, h, y, n, .76, i % 2 ? '#127a4c' : '#0d6640', [.10, 0, 0, 0]), jag(R * 1.03, h * 1.03, y + .05, n, .66, WHITE, ICE, .62));
    for (let j = 0; j < n; j++) { const a = j / n * TAU; p.push((far ? pip : bead)(.25 * lamps, Math.cos(a) * R * 1.02, y - h * .07, Math.sin(a) * R * 1.02, LIGHTS[c % 4], [1.9, 0, 0, blink(c++)])); }
    if (i < 4 && !far) for (let j = 0; j < 5; j++) { const a = (j + .5 * (i % 2)) / 5 * TAU + .3, q = R * .78; p.push(ball(.44, Math.cos(a) * q, y + h * .13, Math.sin(a) * q, [RED, GOLD, BLUE, WHITE][(i + j) % 4], [.42, 0, 0, 0], 5)); }
  }
  if (top) p.push(star(1.35, 0, 16, 0, GOLD, LAMP)); return mergeGeometries(p);
}
function gift(w, h, d, x, y, z, ry, col, rib, noted) {
  const lit = [.16, 0, 0, 0], p = [box(w, h, d, 0, h / 2, 0, col, noted ? BRAND : lit), box(w * 1.06, h * .16, d * 1.06, 0, h * .97, 0, col, lit), box(w * .15, h * 1.07, d * 1.075, w * .30, h / 2 + .03, 0, rib, [.3, 0, 0, 0]), box(w * 1.075, h * 1.06, d * .15, 0, h / 2 + .03, -d * .2, rib, [.3, 0, 0, 0]), santaBow(rib).scale(w * .24, w * .24, w * .24).translate(w * .2, h * 1.18, -d * .1)];
  if (noted) for (const s of [0, 1]) p.push(note(h * .66, -w * .13 * (s ? -1 : 1), h * .15, 0, col === BLUE ? WHITE : BLUE).translate(0, 0, d / 2 + .03).rotateY(s * Math.PI));
  return at(mergeGeometries(p), x, y, z, 0, ry);
}
const gifts = () => mergeGeometries([gift(5.4, 4.4, 5, -1.2, 0, 0, .12, BLUE, WHITE, true), gift(3.6, 3, 3.6, 3.7, 0, .8, -.3, RED, GOLD), gift(3.7, 3.4, 3.7, -1.4, 4.7, 0, -.22, '#ffffff', RED, true), gift(2.3, 1.7, 2.3, 3.6, 3.2, .8, .4, '#0f8a55', RED), gift(1.9, 1.4, 1.9, -1.4, 8.5, 0, .3, RED, WHITE)]);
function arch() {           // the seven candles in every Finnish window
  const p = [cut([[-6, 0], [6, 0], [6, .8], [.7, 5.6], [-.7, 5.6], [-6, .8]], 1.2, RED, [.14, 0, 0, 0]).translate(0, 0, -.6), cut([[-3.9, .8], [3.9, .8], [0, 4.3]], 1.3, '#5c0f1c', SOLID).translate(0, 0, -.65), box(13, .7, 2.6, 0, .35, 0, RED, [.14, 0, 0, 0])];
  for (let i = 0; i < 7; i++) { const x = (i - 3) * 1.85, y = 5.7 - Math.abs(i - 3) * 1.62; p.push(lathe([[.75, y], [.75, y + .25], [.36, y + .3], [.36, y + 2.5], [0, y + 2.55]], WHITE, [.5, 0, 0, 0], 10).translate(x, 0, 0), paint(new THREE.SphereGeometry(.36, 8, 8).scale(1, 2.1, 1).translate(x, y + 3.2, 0), '#ffd27a', FLAME)); }
  for (const s of [-1, 1]) p.push(star(.85, 0, 2.2, s * .7, GOLD, LAMP)); return mergeGeometries(p);
}
const glassAt = (x, y, z, k = 1, col = '#cfeaff') => mergeGeometries([lathe([[0, .1], [.95, .1], [1, .5], [1.4, 3.6]], col, [0, 2, 0, 0], 14), donut(1.4, .07, 0, 3.6, 0, WHITE, [.5, 0, 0, 0], 1, 4, 14), lathe([[1.1, .6], [1.14, .9]], '#fff6e0', [.7, 0, 0, 0], 12)]).scale(k, k, k).translate(x, y, z);
function empties(rows) { const p = [box(rows * 3 + .6, .3, 3.6, 0, .15, 0, WOOD)]; for (let r = 0; r < rows; r++) for (let i = 0; i < rows - r; i++) p.push(glassAt((i - (rows - r - 1) / 2) * 2.95, .3 + r * 3.62, 0)); if (rows > 3) p.push(santaHat(1.2, .3 + rows * 3.62)); return mergeGeometries(p); }
function coupes(n = 4) {    // the champagne tower
  const p = [box(9.6, .5, 9.6, 0, .25, 0, WHITE, ICE)], cup = (x, y, z) => { p.push(lathe([[.75, .02], [.1, .12], [.1, 1.1], [1.0, 1.55], [1.2, 2.0]], '#eaf6ff', [.05, 2, 0, 0], 8).translate(x, y, z), lathe([[1.1, 1.85], [0, 1.9]], '#ffd98a', [1.0, 0, 0, 0], 8).translate(x, y, z)); };
  for (let r = 0; r < n; r++) for (let i = 0; i < n - r; i++) for (let j = 0; j < n - r; j++) { if (i && j && i < n - r - 1 && j < n - r - 1) continue; cup((i - (n - r - 1) / 2) * 2.3, .5 + r * 2.02, (j - (n - r - 1) / 2) * 2.3); }
  return mergeGeometries(p);
}
function tower(n = 9) {     // somebody has been stacking
  const p = []; for (let i = 0; i < n; i++) { const x = Math.sin(i * .9) * .34 + i * i * .022, z = Math.cos(i * 1.7) * .3; p.push(i % 3 === 1 ? glassAt(x, i * 2.05, z, .78, '#ffe0a0') : glassAt(x, i * 2.05, z, .8)); }
  p.push(santaHat(1.05, n * 2.05 + .9, Math.sin(n * .9) * .34 + n * n * .02)); return mergeGeometries(p);
}
function fig(x, z, k, coat, hat, side, drink) {
  const m = [.05, 0, 0, 0], p = [lathe([[.72, 0], [.7, .9], [.5, 1.5], [.2, 1.78]], coat, m, 9), ball(.45, 0, 2.12, 0, '#f0b090', [.16, 0, 0, 0], 7), bead(.12, 0, 2.08, .45, '#e2483f', LIT), pip(.075, -.16, 2.2, .40, '#0a0a24', SOLID), pip(.075, .16, 2.2, .40, '#0a0a24', SOLID), paint(new THREE.TorusGeometry(.17, .045, 3, 6, Math.PI).rotateZ(Math.PI).translate(0, 1.99, .42), '#5a0f1c', SOLID), tube([[side * .42, 1.45, 0], [side * .8, 1.85, .1], [side * .72, 2.75, .15]], .16, coat, m, false, 4, 5), tube([[-side * .45, 1.4, 0], [-side * .85, 1.1, .1], [-side * .9, 1.9, .2]], .15, coat, m, false, 4, 5), lathe([[.24, 2.75], [.28, 3.3]], drink, [.85, 0, 0, 0], 7).translate(side * .72, 0, .15), bead(.3, side * .72, 3.33, .15, '#fff6e0', [.6, 0, 0, 0]), donut(.42, .17, 0, 1.72, 0, hat, KNIT, 1, 5, 10)];
  p.push(santaHat(.42, 2.36, 0, side, hat, true)); return mergeGeometries(p).scale(k, k, k).translate(x, 0, z);
}
const crowd = () => mergeGeometries([fig(-2.7, .2, 1, '#20357e', RED, -1, '#ffb52e'), fig(-1.3, -.7, 1.12, '#7a1a3a', BLUE, 1, '#ffd98a'), fig(.2, .3, .94, '#145a44', RED, -1, '#ff5a5a'), fig(1.5, -.6, 1.1, '#3a2a7e', '#0f8a55', 1, '#ffb52e'), fig(2.9, .2, 1, '#8a4a18', RED, 1, '#7ad8ff')]);
function legs(x, h) { return mergeGeometries([-x, x].map(q => tube([[q, 0, -.3], [q, h, -.3]], .34, RED, CANDY, false, 8, 8))); }
function signLogo() {       // the official mark, white on blue, lit
  const p = [legs(4, 6), box(11.6, 12, .8, 0, 11, 0, BLUE, BRAND), box(12.4, .8, 1.5, 0, 17.35, 0, WHITE, ICE)]; let c = 0;
  for (const s of [0, 1]) p.push(paint(wordmarkGeo().scale(9.6, 9.6, 1), '#ffffff', [0, -1, 0, 0]).translate(0, 6.2, .44).rotateY(s * Math.PI));
  for (let i = 0; i < 40; i++) { const u = i / 10 % 1, e = i / 10 | 0, x = e === 0 ? -5.9 + u * 11.8 : e === 1 ? 5.9 : e === 2 ? 5.9 - u * 11.8 : -5.9, y = e === 0 ? 4.9 : e === 1 ? 4.9 + u * 12.2 : e === 2 ? 17.1 : 17.1 - u * 12.2; p.push(bead(.26, x, y, .3, WHITE, [1.7, 0, 0, blink(c++)])); }
  return mergeGeometries(p);
}
function signNote() {       // the landmark: the note itself, taller than the bottles
  const h = 10.5, y0 = 2.4, p = [ball(3.4, 0, -1.9, 0, WHITE, ICE, 8), tube([[-2, 0, -.2], [-2, 2.8, -.2]], .4, '#101a4a', SOLID, false, 2), tube([[1, 0, -.2], [1, 2.8, -.2]], .4, '#101a4a', SOLID, false, 2), note(h, 0, y0, -.7, BLUE, 1.4)];
  const s = h / 536.691, X = x => (x - 189.3) * s; for (const [a, b, t] of [[0, 151.6, 385], [151.6, 227, 0], [227, 302.8, 73.9], [302.5, 378.6, 150.2]]) p.push(paint(new THREE.CapsuleGeometry(.42, (b - a) * s - .5, 3, 8).rotateZ(Math.PI / 2).scale(1, .8, 2).translate(X((a + b) / 2), y0 + h - t * s + .12, 0), WHITE, ICE));
  return mergeGeometries(p);
}
function eq() {             // the pixel EQ, a wall of light that keeps the beat
  const from = 16, n = 30, s = .56, p = [box(n * s + .6, .5, 1.3, 0, .25, 0, '#101a4a', SOLID), box(n * s + .9, .3, 1.6, 0, .02, 0, WHITE, ICE)];
  for (let i = 0; i < n; i++) for (let r = 0; r < 8; r++) { const g = box(s * .84, s * .84, .5, (i - (n - 1) / 2) * s, .9 + r * s, 0, '#fff', [0, -1, 0, 10]), a = g.attributes.aCol.array; for (let k = 0; k < a.length; k += 3) { a[k] = i / 64; a[k + 1] = r / 16; a[k + 2] = EQ[from + i] / 16; } p.push(g); }
  return mergeGeometries(p);
}
const HANG = 13.5, sag = x => 9.4 + 4.4 * (x / HANG) * (x / HANG), BULBS = 21;
function posts(up = 0) { const p = []; for (const s of [-1, 1]) p.push(tube([[s * HANG, 0], [s * HANG, 7], [s * HANG, 13.9 + up]], .34, RED, CANDY, false, 16, 8), ball(.75, s * HANG, 14.3 + up, 0, WHITE, ICE, 6), ball(1.4, s * HANG, -.2, 0, WHITE, ICE, 6)); return p; }
function garland() {        // right across the river, always above your head
  const UP = 3.2, pts = [], p = posts(UP), sagUp = x => sag(x) + UP; for (let i = 0; i <= 12; i++) { const x = -HANG + i * HANG / 6; pts.push([x, sagUp(x)]); }
  p.push(tube(pts, .2, '#0f6a44', [.1, 0, 0, 0], false, 30, 5));
  for (let i = 0; i < BULBS; i++) { const x = (i / (BULBS - 1) * 2 - 1) * HANG * .97; p.push(bead(.36, x, sagUp(x) - .5, 0, LIGHTS[i % 4], [2, 0, 0, blink(i)])); }
  for (const [x, r, c] of [[-5.4, 1.15, RED], [0, 1.45, '#ffffff'], [5.4, 1.15, GOLD]]) { const y = sagUp(x) - r - .7; p.push(tube([[x, y + r + 1], [x, y + r - .1]], .05, WHITE, ICE, false, 1), ball(r, x, y, 0, c, c === '#ffffff' ? [.5, 0, 0, 0] : [.34, .2, 0, 0], 12), lathe([[.32, y + r - .05], [.32, y + r + .25]], GOLD, LIT, 8).translate(x, 0, 0)); if (c === '#ffffff') for (const s of [0, 1]) p.push(note(r * 1.25, 0, y - r * .62, r + .02).rotateY(s * Math.PI)); }
  return mergeGeometries(p);
}
function gate() {           // the name, over the river
  const p = posts(-2); p.push(tube([[-HANG, 11.6], [0, 11.3], [HANG, 11.6]], .1, '#101a4a', SOLID, false, 8), box(15.8, 3.9, .5, 0, 9.35, 0, BLUE, BRAND), box(16.4, .45, 1.1, 0, 11.45, 0, WHITE, ICE));
  const h = 2.6; for (const s of [0, 1]) p.push(paint(textGeo().scale(h, h, 1), '#ffffff', [0, -1, 0, 0]).translate(0, 8.05, .28).rotateY(s * Math.PI));
  for (let i = 0; i < 21; i++) p.push(bead(.23, -7.8 + i * .78, 7.25, .2, LIGHTS[i % 4], [2, 0, 0, blink(i)])); return mergeGeometries(p);
}
function cheers() {         // KIPPIS, on flags
  const pts = [], p = posts(), word = 'KIPPIS'; for (let i = 0; i <= 12; i++) { const x = -HANG + i * HANG / 6; pts.push([x, sag(x) + .6]); } p.push(tube(pts, .08, WHITE, ICE, false, 30, 4));
  [...word].forEach((c, i) => { const x = (i - 2.5) * 2.7, y = sag(x) + .5; p.push(cut([[-1.2, 0], [1.2, 0], [1.2, -2.6], [0, -3.3], [-1.2, -2.6]], .1, i % 2 ? '#0f7a4c' : RED, [.3, 0, 0, 0]).translate(x, y, -.05)); for (const s of [1, -1]) p.push(pixels(c, .36, 0, 0, .12, WHITE, [.7, 0, 0, 0]).rotateY(s > 0 ? 0 : Math.PI).translate(x, y - 2.3, 0)); });
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const x = s * (8.6 + i * 1.7); p.push(bead(.34, x, sag(x) + .1, 0, LIGHTS[i], [2, 0, 0, blink(i + 3)])); } return mergeGeometries(p);
}
function landmark() { return mergeGeometries([spruce(false, 5, 1.7), note(8.4, 0, 15.6, -.6, BLUE, 1.2), ball(12, 0, -10.6, 0, WHITE, ICE, 12)]); }

// halo: [height, size, strength, colour or null for the tint]. x: how far from the middle. s: [smallest, size range].
// face: it has a front, and turns it to whoever is looking. tall: stays put in size
const KINDS = {
  bottleA: { make: bottleA, halo: [5.4, 7, .2, '#bcd4ff'], x: 10.6, s: [.85, .25], face: .3 }, bottleB: { make: bottleB, halo: [6, 7, .14, null], x: 10.8, s: [.85, .25], face: .3 },
  pint: { make: pint, halo: [6, 9, .5, '#ffa62b'], x: 10.8, s: [.8, .3] }, cocktail: { make: cocktail, halo: [7.4, 7, .5, null], x: 10.4, s: [.95, .3] }, tap: { make: tap, halo: [5, 6, .3, '#ffb52e'], x: 10.5, s: [1, 0] },
  pot: { make: pot, halo: [7.2, 9, .55, '#ff5a3a'], x: 12.2, s: [.95, .15], face: .45, steam: [7.4, 2.6, 5] }, house: { make: house, halo: [4, 10, .6, '#ffb040'], x: 12.4, s: [1, .2], face: .6, steam: [10.6, .5, 3] },
  cane: { make: cane, halo: [8.4, 7, .8, '#ffc050'], x: 9.4, s: [.85, .2], cane: 1 }, spruce: { make: spruce, halo: [8, 9, .22, '#ffe0a0'], x: 12, s: [.95, .3] }, pine: { make: () => spruce(true, 5, 1.3, true), x: 34, s: [1, 0] }, gifts: { make: gifts, halo: [4, 7, .15, '#7aa4ff'], x: 11.4, s: [.85, .2], face: .35 },
  arch: { make: arch, halo: [6.6, 9, .8, '#ffb450'], x: 12.4, s: [.85, .15], face: .55 }, empties1: { make: () => empties(3), halo: [4, 5, .14, '#bfe0ff'], x: 11.4, s: [.8, .1], face: .5 }, empties2: { make: () => empties(5), halo: [6, 8, .16, '#bfe0ff'], x: 14, s: [.85, .1], face: .6 },
  coupes: { make: coupes, halo: [5, 9, .65, '#ffcf70'], x: 12, s: [1, .15] }, tower: { make: tower, halo: [9, 6, .12, '#bfe0ff'], x: 10.2, s: [.95, .2], sway: .05 },
  crowd: { make: crowd, halo: [2.6, 4.5, .3, '#ffb450'], x: 10.6, s: [1.2, .3], face: .7, hop: 1 }, logo: { make: signLogo, halo: [11, 13, .75, BLUE], x: 12.6, s: [.70, 0], face: .42 }, note: { make: signNote, halo: [7.6, 12, 1.1, BLUE], x: 11.2, s: [.84, 0], face: .3 },
  eq: { make: eq, halo: [2.4, 9, .8, BLUE], x: 10.6, s: [1, 0], face: 1.12 }, garland: { make: garland }, gate: { make: gate, face: 0 }, cheers: { make: cheers, face: 0 },
};
const names = Object.keys(KINDS), FACES = k => KINDS[k].face !== undefined;
// what stands by the river, round by round: the glasses pile up, and then people come
const DECK = [         // before every sign with the name on it, two low things, so nothing stands in front of it
  ['spruce', 'note', 'house', 'pot', 'bottleA', 'cane', 'gifts', 'eq', 'logo', 'bottleB', 'arch', 'cane', 'spruce', 'empties1', 'gifts'],
  ['pint', 'spruce', 'note', 'empties1', 'tap', 'house', 'pint', 'bottleA', 'arch', 'gifts', 'eq', 'logo', 'pint', 'cane', 'empties1'],
  ['coupes', 'note', 'cane', 'bottleA', 'empties2', 'spruce', 'gifts', 'eq', 'logo', 'coupes', 'pint', 'empties1', 'bottleB', 'house', 'arch'],
  ['tower', 'gifts', 'eq', 'logo', 'crowd', 'pint', 'spruce', 'tower', 'bottleA', 'note', 'coupes', 'crowd', 'cane', 'empties2', 'crowd'],
  ['tower', 'crowd', 'note', 'cocktail', 'empties2', 'pot', 'crowd', 'gifts', 'eq', 'logo', 'cocktail', 'crowd', 'tower', 'spruce', 'coupes'],
  ['crowd', 'spruce', 'note', 'tower', 'crowd', 'coupes', 'arch', 'gifts', 'eq', 'logo', 'crowd', 'empties2', 'crowd', 'spruce', 'cocktail'],
];
const BACK = [['spruce', 'bottleA', 'house', 'bottleB', 'spruce'], ['pint', 'spruce', 'bottleB', 'pint', 'house'], ['bottleB', 'spruce', 'crowd', 'coupes', 'pint'], ['crowd', 'bottleA', 'tower', 'crowd', 'spruce'], ['crowd', 'cocktail', 'crowd', 'tower', 'spruce'], ['crowd', 'spruce', 'crowd', 'coupes', 'tower']];
const FAR = ['pine', 'pine', 'bottleA', 'pine', 'bottleB', 'pine'], OVER = ['garland', 'gate', 'garland', 'cheers'];
const GLASSES = ['#0f9a58', '#d81f3c', '#ff9a1f', '#1f6fff', '#0b8d7b', '#b0205e'];

// ---------------------------------------------------------------- how it looks from the inside of somebody who has had nine
// One pass after the bloom, and it also does the tone mapping, so it costs what OutputPass did.
// The blur, the colour fringe and the second picture share the same taps. The middle always gets least of it.
const WOOZY = /* glsl */`
uniform sampler2D tDiffuse; uniform float uW, uTime, uAspect, uCold, uLid, uPulse, uStill; uniform vec2 uEye; varying vec2 vUv;
void main(){
  vec2 q = vUv-.5; float r = length(q*vec2(min(uAspect,1.6),1.)*vec2(1.,min(1./uAspect,1.35))), edge = smoothstep(.16,.66,length((vUv-uEye)*vec2(min(uAspect,1.6),1.)*vec2(1.,min(1./uAspect,1.35))));
  vec3 c; float W = uW;
  if (W < .015) c = texture2D(tDiffuse, vUv).rgb;
  else {
    float m = 1.-uStill, a = uTime; vec2 uv = vUv;
    // the room swims, slowly
    uv += m*W*(.25+.75*edge)*vec2(sin(uv.y*6.3+a*1.05)*.013+sin(uv.y*13.+a*1.7)*.004, cos(uv.x*5.2+a*.83)*.013+sin(uv.x*11.-a*1.3)*.004);
    uv = .5+(uv-.5)*(1.-.035*W*m);
    // and there are two of it, drifting apart and coming back
    float part = m*smoothstep(.2,1.,W)*(.55+.45*sin(a*.62)); vec2 two = vec2(cos(a*.31), .45*sin(a*.47))*part*mix(.0050,.034,edge); two.x /= max(uAspect,.7)*.75;
    float rad = W*mix(.0016,.0155,edge*edge)*(1.-.45*uStill), fringe = m*W*mix(.003,.015,edge), turn = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715))))*6.2832; vec2 asp = vec2(1./uAspect,1.);
    vec3 sum = vec3(0.), wt = vec3(0.), soft = vec3(0.);
    for (int i = 0; i < TAPS; i++) {
      float f = (float(i)+.5)/float(TAPS), an = float(i)*2.39996+turn*.13; vec2 o = vec2(cos(an),sin(an))*sqrt(f)*rad*asp;
      float s = fract(float(i)*.618034+.2); vec3 w = clamp(vec3(1.5-abs(s*4.-3.), 1.5-abs(s*4.-2.), 1.5-abs(s*4.-1.)), .06, 1.);   // red outside, blue inside
      vec2 p = uv+o+q*(s-.5)*fringe;
      vec3 A = texture2D(tDiffuse, p+two).rgb, B = texture2D(tDiffuse, p-two*.8).rgb;
      sum += (A*.6+B*.4)*w; wt += w; soft += max(max(A,B)-.55, 0.);
    }
    c = sum/wt;
    // everybody is lovely: a warm glow off every lamp
    c += soft/float(TAPS)*vec3(1.,.60,.38)*W*.48; c = mix(c, c*c*(3.-2.*min(c,1.)), .30*W*step(max(c.r,max(c.g,c.b)),1.)); float l = dot(c, vec3(.3,.55,.15)); c = mix(c, l*vec3(1.22,.98,.80), .16*W); c = mix(vec3(l), c, 1.+.22*W);
    // the vignette goes with the pulse
    float v = smoothstep(.34-.10*uPulse*W, .86, r); c = mix(c, c*vec3(.30,.10,.26), v*W*(.80+.35*uPulse));
  }
  c *= 1.-.34*smoothstep(.36,.92,r);
  if (uCold > .003) { float ice = smoothstep(.25,.75,r+.10*sin(atan(q.y,q.x)*9.)); c = mix(c, vec3(.62,.86,1.15), uCold*(.10+.55*ice)); c += vec3(.05,.12,.20)*uCold; }
  // eyelids
  if (uLid > .003) { float d = abs(q.y)*2.-(1.16-.95*uLid-.9*q.x*q.x*uLid), lid = smoothstep(-.09,.05,d); c = mix(c, vec3(.045,.008,.03)*(1.+3.*smoothstep(.10,.0,abs(d))), lid); }
  gl_FragColor = vec4(c,1.); ${OUT}
}`;

// ----------------------------------------------------------------

export function createWorld({ canvas, quality = 'high' }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.06;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 16 / 9, .3, 900);
  const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 960, H = 540, low = quality === 'low', composer = null, bloom = null, lowRT = null;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;      // the same bar every time, so a film can be shot twice

  const noise = noiseTexture();
  const rowData = new Float32Array(LANES * MAXROWS), rowTex = new THREE.DataTexture(rowData, LANES, MAXROWS, THREE.RedFormat, THREE.FloatType);
  rowTex.minFilter = rowTex.magFilter = THREE.NearestFilter; rowTex.needsUpdate = true;
  const C = () => ({ value: new THREE.Color() }), FW = 10;
  // one set of uniforms, shared by every material
  const U = {
    uSky0: C(), uSky1: C(), uSky2: C(), uDeep: C(), uWater: C(), uFoam: C(), uLine: C(), uGlow: C(), uBubble: C(), uAurA: C(), uAurB: C(),
    uMoon: { value: new THREE.Vector3(.2, .15, -1).normalize() }, uBend: { value: new THREE.Vector2() },
    uT: { value: 0 }, uScroll: { value: 0 }, uNoise: { value: noise }, uRows: { value: rowTex }, uRow: { value: new THREE.Vector3(0, .036, 31) },
    uJack: { value: new THREE.Vector4(0, 0, 1, 4) }, uWave: { value: new THREE.Vector2(99, 0) }, uWash: { value: new THREE.Vector3(0, 0, 0) },
    uBank: { value: Array.from({ length: BINS * 2 }, () => new THREE.Vector3()) }, uPx: { value: 1 }, uHalo: { value: 1 }, uBoost: { value: 0 },
    uMixA: { value: new THREE.Vector3() }, uMixB: { value: new THREE.Vector3() }, uBeat: { value: 0 }, uMid: { value: new THREE.Vector3() }, uParty: { value: 0 }, uShine: { value: 1 },
    uFw: { value: Array.from({ length: FW }, () => new THREE.Vector4(0, 0, 0, -99)) }, uFwC: { value: Array.from({ length: FW }, () => new THREE.Vector4(1, 1, 1, 0)) },
  };
  const COLS = [['uSky0', w => w.sky[0]], ['uSky1', w => w.sky[1]], ['uSky2', w => w.sky[2]], ['uDeep', w => w.water[0]], ['uWater', w => w.water[1]], ['uFoam', w => w.foam], ['uLine', w => w.line], ['uGlow', w => w.glow], ['uBubble', w => w.bubble], ['uAurA', w => w.aur[0]], ['uAurB', w => w.aur[1]]]
    .map(([k, f]) => ({ v: U[k].value, by: PALETTES.map(w => new THREE.Color(f(w))) }));
  const MIXA = PALETTES.map(w => new THREE.Vector3(w.mix[0], w.mix[1], w.mix[2])), MIXB = PALETTES.map(w => new THREE.Vector3(w.mix[3], w.mix[4], w.mix[5]));
  const paletteTo = (n, k) => { const i = clamp(n, 1, 6) - 1; for (const c of COLS) c.v.lerp(c.by[i], k); U.uMixA.value.lerp(MIXA[i], k); U.uMixB.value.lerp(MIXB[i], k); };
  paletteTo(1, 1);
  const mat = (vertexShader, fragmentShader, more) => new THREE.ShaderMaterial({ uniforms: U, vertexShader, fragmentShader, ...more });
  const add = (m, order = 0) => { m.frustumCulled = false; m.renderOrder = order; scene.add(m); return m; };
  const QUAD = new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3), QUADI = [0, 1, 2, 0, 2, 3];
  const dyn = (n, s) => new THREE.InstancedBufferAttribute(new Float32Array(n * s), s).setUsage(THREE.DynamicDrawUsage);
  const quads = (n, defs) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', QUAD); g.setIndex(QUADI); for (const k in defs) g.setAttribute(k, defs[k]); g.instanceCount = n; return g; };

  // ---- sky: stars, the aurora, and a moon that stands behind the note on the tree
  const sky = add(new THREE.Mesh(new THREE.SphereGeometry(700, 32, 24), mat(`varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    `${SKY} varying vec3 vD; uniform sampler2D uNoise; uniform float uT, uParty, uBeat; uniform vec3 uAurA, uAurB;
    vec3 curtain(float az, float y, float base, float t, float k){
      float w = texture2D(uNoise, vec2(az*.21+t*.0035+k, k)).r, fold = sin(az*2.6+w*7.+t*.11+k*9.), y0 = base+fold*.055+(w-.5)*.12, h = y-y0;
      float ray = texture2D(uNoise, vec2(az*1.15+fold*.10+t*.006, k+t*.0021)).r; ray = .25+1.5*smoothstep(.35,.85,ray);
      float a = smoothstep(-.012,.022,h)*exp(-max(h,0.)*(5.2-ray*1.6))*ray*(.55+.45*sin(az*1.3+t*.07+k*5.));
      return mix(uAurA, uAurB, smoothstep(.02,.30,h))*a; }
    void main(){ vec3 d = normalize(vD), c = skyCol(d); float az = atan(d.x, abs(d.z)), t = uT;
      float up = smoothstep(.015,.10,d.y);
      c += (curtain(az, d.y, .115, t, .13)*.95 + curtain(az*1.2+.6, d.y, .23, t*1.2, .57)*.75)*up*(1.+.6*uParty*(.6+.4*cos(uBeat*3.1416)));
      vec3 m = d-uMoon; float r = length(m)/.128; float cr = texture2D(uNoise, m.xy*2.6+.3).r;
      vec3 moon = mix(vec3(.66,.80,1.02), vec3(.98,1.02,1.06), smoothstep(.36,.62,cr))*(1.-.18*r*r);
      c += vec3(.35,.55,.95)*exp(-max(r-1.,0.)*2.1)*.42; c = mix(c, moon, 1.-smoothstep(.975,1.,r));
      gl_FragColor = vec4(c,1.); ${OUT} }`, { side: THREE.BackSide, depthWrite: false })), -10);

  // ---- the town far off, out of focus, and the stars
  let lamps;
  {
    const n = 260, p = new Float32Array(n * 3), k = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const town = i < 110, a = (rnd() * 2 - 1) * 1.55, y = town ? [.022, .045, .075][i % 3] + rnd() * .012 : .10 + rnd() * rnd() * .8;
      p.set([Math.sin(a) * 600, y * 600, -Math.cos(a) * 600], i * 3); k.set([town ? 6 + rnd() * 13 : 1.6 + rnd() * 3.4, rnd(), rnd() * 6.3, town ? .22 : 1.1], i * 4);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('k', new THREE.BufferAttribute(k, 4));
    lamps = add(new THREE.Points(g, mat(`attribute vec4 k; varying vec4 vK; uniform float uPx, uT, uHalo; void main(){ vK = k; vK.w *= (.35+.8*uHalo)*(.65+.35*sin(uT*(.6+k.y*2.)+k.z)); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); gl_PointSize = k.x*uPx; }`,
      `varying vec4 vK; void main(){ float r = length(gl_PointCoord-.5)*2., star = step(.6,vK.w+.35); float a = (1.-smoothstep(.82,1.,r))*(.5+.5*smoothstep(.3,.95,r)); if (vK.w > .3) a = pow(1.-min(r,1.),1.5);
        vec3 c = vK.w > .3 ? vec3(.85,.93,1.) : vK.y<.4 ? vec3(1.,.62,.16) : vK.y<.6 ? vec3(1.,.10,.12) : vK.y<.8 ? vec3(.05,.25,1.) : vec3(1.); gl_FragColor = vec4(c*a*vK.w,1.); ${OUT} }`, { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })), -9);
    sky.add(lamps);
  }

  // ---- the river: one sheet, its rows locked to the rules' rows so a crest never swims
  const riverMesh = add(new THREE.Mesh(new THREE.BufferGeometry(), mat(`
    ${BEND} ${SKY}
    uniform sampler2D uRows, uNoise; uniform vec3 uRow; uniform float uScroll;
    varying vec3 vW, vN; varying vec4 vL;                 // lane, height 0..1, lip, unbent z
    float cell(int l, int r){ return texelFetch(uRows, ivec2(clamp(l,0,8), clamp(r,0,int(uRow.z)-1)), 0).r; }
    float ht(float l, float u){ l = clamp(l,0.,8.); float v = clamp(u,0.,uRow.z-1.); int a = int(floor(l)), b = int(floor(v)); vec2 f = vec2(l-float(a), v-float(b));
      float h = mix(mix(cell(a,b),cell(a+1,b),f.x), mix(cell(a,b+1),cell(a+1,b+1),f.x), f.y);
      float z = (uRow.x+u*uRow.y-${PLAYER_DEPTH})*${K.toFixed(4)}-uScroll;                     // behind them, where the rules keep no rows
      return mix(h, .11+.05*sin(z*.35+l*.65)+.03*sin(z*.8-l*.9), smoothstep(uRow.z-5., uRow.z-2., u)); }
    void main(){ float l = position.x, u = position.z, h = ht(l,u), z = (uRow.x+u*uRow.y-${PLAYER_DEPTH})*${K.toFixed(4)};
      float e = clamp((abs(l-4.)-4.5)/.95, 0., 1.), x = (l-4.)*${LANE_W};
      float n = texture2D(uNoise, vec2(sign(x)*.3, (z-uScroll)/${TILE}.)).r, n2 = texture2D(uNoise, vec2(e*.12+.6, (z-uScroll)*3./${TILE}.)).a;
      float y = mix(h*${RISE}, .32, smoothstep(0.,1.,e)) + sin(3.1416*pow(e,.72))*(.50+.95*n+.22*n2);
      x += sign(x)*(e*(n-.35)*1.1 + e*.5);
      vec2 b = bendAt(z);
      float dx = (ht(l+.55,u)-ht(l-.55,u))*${RISE}/(1.1*${LANE_W}), dz = (ht(l,u+.55)-ht(l,u-.55))*${RISE}/(1.1*uRow.y*${K.toFixed(4)});
      vN = vec3(-dx - sign(x)*cos(3.1416*e)*step(.001,e)*.8*-1., 1., -dz); vL = vec4(l, h/.64, e, z);
      vW = vec3(x+b.x, y+b.y, z); gl_Position = projectionMatrix*viewMatrix*vec4(vW,1.); }`, `
    ${SKY}
    uniform sampler2D uNoise; uniform float uScroll, uT, uBoost, uShine; uniform vec3 uDeep, uWater, uFoam, uLine, uGlow, uMixA, uMixB; uniform vec4 uJack; uniform vec2 uWave; uniform vec3 uWash; uniform vec3 uBank[${BINS * 2}];
    ${SNOW}
    varying vec3 vW, vN; varying vec4 vL;
    vec3 bank(float side, float z){ float i = clamp((${Z_NEAR}.-z)/${BIN}, 0., ${BINS - 1}.); int a = int(i); int o = side>0. ? ${BINS} : 0; return mix(uBank[o+a], uBank[o+min(a+1,${BINS - 1})], smoothstep(0.,1.,fract(i))); }
    vec3 hash3(vec2 p){ p.y = mod(p.y, 400.); vec3 q = fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q += dot(q, q.yzx+33.33); return fract((q.xxy+q.yzz)*q.zyx); }
    void main(){
      float lane = vL.x, h = vL.y, z = vL.w, wz = (z-uScroll)/${TILE}., wx = (lane-4.)*${LANE_W}/${TILE}.;
      vec3 V = cameraPosition-vW; float dist = length(V); V /= dist;
      vec4 a = texture2D(uNoise, vec2(wx, wz)+vec2(uT*.012,0.)), b = texture2D(uNoise, vec2(wx*2.+.37, wz*2.)+vec2(-uT*.02,uT*.015));
      vec4 st = texture2D(uNoise, vec2(wx*1.7, wz*.33+uT*.01));
      float calm = 1./(1.+dist*.035), close = 1.-smoothstep(22.,58.,dist);
      vec3 N = normalize(vN + vec3((a.r-.5)*.55+(b.r-.5)*.5, 0., (b.a-.5)*.5+(a.r-.5)*.35)*calm);
      float ndv = max(dot(N,V),0.), fr = pow(1.-ndv, 3.);
      // body: deep in the troughs, bright where the drink stands up and light comes through
      float up = smoothstep(.05,.75,h), crest = smoothstep(.52,.63,h), inn = smoothstep(.63,.72,h);
      vec3 deep = uDeep, wat = uWater;
      vec2 P = vec2((lane-4.)*${LANE_W}, z-uScroll);
      if (uMixB.y > .01) {                                    // sweets, melted and stirred
        float w = texture2D(uNoise, P*.021+vec2(uT*.012,0.)).r+.35*a.r, s = fract(P.x*.10+P.y*.045+w*2.3+uT*.09)*3.;
        vec3 k = s<1. ? vec3(.80,.012,.05) : s<2. ? vec3(.80,.70,.76) : vec3(.0,.30,.12); float f = fract(s), aa = fwidth(s); 
        vec3 k2 = s<1. ? vec3(.95,.86,.90) : s<2. ? vec3(.0,.36,.16) : vec3(.80,.012,.05); k = mix(k, k2, smoothstep(1.-aa*1.5-.04,1.,f)*.5);
        wat = mix(wat, k, uMixB.y); deep = mix(deep, k*vec3(.42,.30,.46), uMixB.y); }
      vec3 c = mix(deep, wat, .22+.78*up); c += wat*(.55*up*up + .25*max(dot(N, normalize(vec3(0.,.35,1.))),0.));
      // what it mirrors: the sky, the lights on both banks, the moon's path
      vec3 R = reflect(-V,N); R.y = abs(R.y)+.015; vec3 rc = skyCol(normalize(R))*.85;
      float sd = R.x>0. ? 1. : -1., tt = (sd*9.-(lane-4.)*${LANE_W})/(R.x+sd*.02), hy = R.y*tt;
      vec3 nb = bank(sd, z+R.z*tt); nb = mix(nb, dot(nb, vec3(.35))*(wat*1.5+uLine*.35), .45)*exp(-hy*.13)*smoothstep(0.,.10,abs(R.x));
      c = mix(c, wat*1.42+uLine*.07, crest*.85); c = mix(c, rc, clamp(.05+.75*fr,0.,.58)*(1.-.55*crest)); c += nb*(.16+uShine*fr);
      float gl = (1.-crest*.7)*pow(max(dot(normalize(R*vec3(1.,.45,1.)), normalize(uMoon*vec3(1.,.45,1.))),0.), 90.); c += (uSky2*.4+vec3(.4,.5,.7))*gl*(.10+1.5*smoothstep(.55,.8,b.a))*uShine;
      // what floats in it, round by round
      if (uMixA.x > .01) { vec2 g = P/3., i = floor(g), f = fract(g)-.5; vec3 k = hash3(i); vec2 o = (f-(k.xy-.5)*.42)*3.; float r = length(o), an = atan(o.y,o.x)+k.z*6.+uT*.12*(k.x-.5), px = fwidth(r)+.01, show = uMixA.x*close*.9;
        if (k.z < .34) { float seg = abs(fract(an*1.2732)-.5)*2.; vec3 oc = r>.66 ? vec3(1.,.30,.02) : r>.56 ? vec3(1.,.80,.45) : mix(vec3(1.,.72,.34), vec3(1.,.42,.03), smoothstep(.10,.24+px*3.,(1.-seg)*r*2.2)*smoothstep(.06,.12,r)); c = mix(c, oc, (1.-smoothstep(.80-px,.80,r))*show); }
        else if (k.z < .62) { float s8 = .30+.34*pow(abs(cos(an*4.)),3.); vec3 sc = mix(vec3(.95,.55,.22), vec3(.34,.10,.05), smoothstep(.0,.35,abs(sin(an*4.))*r*1.6)); c = mix(c, r<.10 ? vec3(.3,.07,.03) : sc, (1.-smoothstep(s8-px,s8,r))*show*.75); } }
      float fizz = uMixA.y+uMixA.z*1.3; if (fizz > .01) {     // bubbles coming up
        for (int q = 0; q < 2; q++) { float s = q==0 ? .85 : .5; vec2 g = P/s+vec2(float(q)*.5, 0.), i = floor(g); vec3 k = hash3(i+float(q)*17.); float life = fract(k.z+uT*(.35+.5*k.x)); vec2 o = fract(g)-.5-(k.xy-.5)*.5; float r = length(o), R2 = .12+.24*life; 
          float rg = smoothstep(R2,R2-.07,r)*(.35+.65*smoothstep(R2-.16,R2-.03,r)); c += (uFoam*.55+uLine*.15)*rg*step(.45,k.y)*(1.-life*life)*fizz*close*.62; }
        c += wat*uMixA.y*.5*smoothstep(.45,.8,st.r); c += uFoam*uMixA.z*step(.80,b.a)*smoothstep(.55,.7,a.r)*close*.9; }
      if (uMixB.x > .01) { float v = 1.-smoothstep(.0,.11,abs(a.b-.10)), pulse = .4+.6*smoothstep(.55,.95,sin((z-uScroll)*.12+uT*3.+a.r*4.)); c += uLine*v*pulse*uMixB.x*close*.85; }
      if (uMixB.z > .01) { float g = smoothstep(.70,.80,b.a)*smoothstep(.35,.65,texture2D(uNoise, P*.05+uT*.03).r); c += uLine*g*1.5*uMixB.z*close; c += mix(uLine,vec3(1.,.3,.6),a.r)*smoothstep(.6,.9,st.r)*.35*uMixB.z; }
      // the web: a line between every two lanes, a fainter one across each row
      float fl = fwidth(lane), dl = abs(fract(lane)-.5), ln = (1.-smoothstep(.018, .018+fl*1.6, dl))*min(1., .07/fl)*step(vL.z,.0);
      float mine = 1.-smoothstep(.40,.56,abs(lane-uJack.w)); float edge = 1.-smoothstep(.03,.03+fl*1.6, abs(abs(lane-uJack.w)-.5));
      float ahead = smoothstep(3.,-2.,z)*exp(min(z,0.)*.045);
      // foam: each source asks for an amount, the bubble cells decide where it shows
      float cells = a.g*.62+b.g*.38;
      float rimw = crest*(1.-inn), slope = clamp(length(vN.xz)*1.3,0.,1.);
      float amt = crest*(.40+.55*rimw) + smoothstep(.36,.6,h)*.22;
      amt = max(amt, smoothstep(.55,.0,4.5-abs(lane-4.))*.42*step(vL.z,0.));
      float web = (1.-smoothstep(.05,.20,a.b))*smoothstep(.38,.72,st.r)*.6;
      float streak = smoothstep(.74,.84,st.r+.10*uBoost)*.5;
      amt = max(amt, streak);
      float w1 = exp(-pow((z-uWave.x)/5.,2.))*uWave.y; vec2 jd = vec2((lane-4.)*${LANE_W}-uJack.x, z-uJack.y); float rr = length(jd);
      amt += w1*1.4 + exp(-pow((rr-uWash.x)/1.7,2.))*uWash.y*1.5 + smoothstep(uWash.x,uWash.x-14.,rr)*uWash.y*.35;
      float wk = abs(abs(jd.x)-(.45+max(jd.y,0.)*.27)); amt += (1.-smoothstep(.08,.42+jd.y*.05,wk))*smoothstep(-.35,.25,jd.y)*exp(-max(jd.y,0.)*.2)*.95*uJack.z;
      float foam = smoothstep(cells-.10, cells+.13, amt*1.08-.08);
      foam = max(foam, web*(.30+.45*up)*(1.-smoothstep(18.,46.,dist)));
      float lit = .74+.26*max(dot(N, normalize(vec3(uMoon.x,.9,.35))),0.) - .26*smoothstep(.2,.7,cells)*foam;
      vec3 fc = mix(wat*1.5+uFoam*.30, uFoam*1.0, smoothstep(.50,.86,lit)) + uSky2*.03; fc = mix(fc, wat*1.3+.1, .30*(1.-crest)*(1.-smoothstep(0.,.3,vL.z)));
      float ringed = smoothstep(.44,.54,h)*(1.-smoothstep(.56,.66,h));
      c += uLine*ringed*.55;
      c = mix(c, fc, foam*(1.-.80*inn*(1.-clamp(w1+uWash.y,0.,1.))));
      // chevrons on the ramps: up here, and you fly
      float lx = abs(fract(lane+.5)-.5), cv = fract(-(z-uScroll)*.17 + lx*.95 - uT*.7), chev = smoothstep(.0,.03,cv)*(1.-smoothstep(.17,.20,cv))*(1.-smoothstep(.30,.34,lx))*smoothstep(.66,.72,h)*(1.-smoothstep(26.,50.,dist))*step(vL.z,0.);
      c = mix(c, uFoam*1.08, chev*.92);
      c = mix(c, uLine*1.25, ln*.42*(1.-.55*foam)); c = mix(c, uLine*1.1, (mine*.22+edge*.95)*ahead);
      // the banks are snow, blue in the shade and coloured by whatever is lit beside them
      if (vL.z > 0.) { vec3 bn = bank(sign(lane-4.), z); vec2 sp = vec2(vW.x+vW.y*1.6, z-uScroll); a = texture2D(uNoise, sp/9.); b = texture2D(uNoise, sp/4.); float sh = clamp(.42+.75*dot(normalize(vN+vec3((a.r-.5)*1.1,0.,(b.r-.5)*.9)), normalize(vec3(uMoon.x*2.,.75,.45)))*.6+.25*a.r,0.,1.);
        vec3 sn = snowCol(sh, bn*.62) + step(.80,b.a)*step(.62,a.a)*close*.55; float cutE = smoothstep(.0,.10+.10*a.g,vL.z); c = mix(c, mix(wat*.6+.12, sn, smoothstep(.0,.35,vL.z)*.75+.25), cutE); }
      c = mix(c, skyCol(normalize(-V*vec3(1.,0.,1.)+vec3(0.,.055,0.))), hazeAt(dist)*.96);
      gl_FragColor = vec4(c,1.); ${OUT} }`, { side: THREE.DoubleSide })));
  function buildRiver() {
    const ls = [], us = [-22, -15, -10, -6, -4, -2.5, -1.2], sx = low ? 2 : 3, sz = low ? 2 : 3;
    for (const e of [0, .2, .42, .65, .85, 1]) ls.push(-.5 - .95 * (1 - e)); ls.push(-.25);
    for (let i = 0; i <= 8 * sx; i++) ls.push(i / sx); ls.push(8.25); for (const e of [0, .15, .35, .58, .8, 1]) ls.push(8.5 + .95 * e);
    for (let i = 0; i <= 30 * sz; i++) us.push(i / sz); us.push(31, 32, 33, 34.5, 36, 38, 40.5, 43.5, 47, 51, 56, 62, 69, 78);
    const p = new Float32Array(ls.length * us.length * 3), ix = []; let o = 0;
    for (const u of us) for (const l of ls) { p[o++] = l; p[o++] = 0; p[o++] = u; }
    for (let j = 0; j < us.length - 1; j++) for (let i = 0; i < ls.length - 1; i++) { const a = j * ls.length + i, b = a + ls.length; ix.push(a, b, a + 1, b, b + 1, a + 1); }
    riverMesh.geometry.dispose(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(ix); riverMesh.geometry = g;
  }

  // ---- the bar top: snow over dark varnish, with every lamp lying in it
  {
    const p = [], ix = [], xs = [6.6, 8.2, 10, 12.5, 16, 21, 30, 60, 150], zs = []; for (let i = 0; i <= 52; i++) zs.push(132 - i * 5.25);
    for (const s of [-1, 1]) for (const z of zs) for (const x of xs) p.push(s * x, 0, z);
    const n = xs.length, m = zs.length; for (let s = 0; s < 2; s++) for (let j = 0; j < m - 1; j++) for (let i = 0; i < n - 1; i++) { const a = s * n * m + j * n + i; ix.push(a, a + n, a + 1, a + n, a + n + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix);
    add(new THREE.Mesh(g, mat(`${BEND} varying vec3 vW; varying vec2 vQ; void main(){ vQ = position.xz; vec2 b = bendAt(position.z); vW = vec3(position.x+b.x, .16+b.y, position.z); gl_Position = projectionMatrix*viewMatrix*vec4(vW,1.); }`,
      `${SKY} varying vec3 vW; varying vec2 vQ; uniform sampler2D uNoise; uniform float uScroll; uniform vec3 uDeep, uGlow, uFoam; uniform vec3 uBank[${BINS * 2}]; ${SNOW}
      void main(){ vec3 V = cameraPosition-vW; float dist = length(V); V /= dist; float wz = vQ.y-uScroll, ax = abs(vQ.x), sd = sign(vQ.x);
        float g = texture2D(uNoise, vec2(ax*.11, wz/${TILE * 4}.+.37)).r;
        vec3 R = normalize(vec3(-V.x+(g-.5)*.12, V.y, -V.z));
        float i = clamp((${Z_NEAR}.-vQ.y)/${BIN}, 0., ${BINS - 1}.); int a = int(i), o = vQ.x>0. ? ${BINS} : 0; vec3 nb = mix(uBank[o+a], uBank[o+min(a+1,${BINS - 1})], smoothstep(0.,1.,fract(i)))*exp(-abs(ax-10.)*.14);
        vec4 n1 = texture2D(uNoise, vec2(vQ.x, wz)/24.), n2 = texture2D(uNoise, vec2(vQ.x, wz)/${TILE}.*.75), n3 = texture2D(uNoise, vec2(vQ.x, wz)/3.);
        float d = n1.r*.65+n2.r*.35, e = texture2D(uNoise, (vec2(vQ.x, wz)+vec2(uMoon.x*2.,.9))/24.).r*.65+n2.r*.35;     // drifts, lit from the moon's side
        vec3 sn = snowCol(clamp(.50+(d-e)*5.+(d-.5)*.8,0.,1.), nb*(.85+.5*d));
        sn += step(.83,n3.a)*step(.55,n2.a)*(1.-smoothstep(10.,40.,dist))*vec3(.6,.75,1.);
        float pl = floor((ax+.6)/2.4), seam = smoothstep(.0,.03+dist*.0015,.5-abs(fract((ax+.6)/2.4)-.5)), gr = texture2D(uNoise, vec2(ax*.11, wz/${TILE * 4}.+pl*.37)).r;
        vec3 wood = mix(vec3(.045,.014,.012), vec3(.15,.055,.028), gr)*(.35+.65*seam) + skyCol(R)*pow(1.-max(V.y,0.), 4.)*.6 + nb*.35;
        float bare = smoothstep(.40,.36,d)*smoothstep(7.6,8.6,ax); vec3 c = mix(sn, wood, bare); c = mix(c, snowCol(.15,nb*.3), smoothstep(.0,.03,.43-d)*smoothstep(.06,.03,.43-d)*smoothstep(7.6,8.6,ax)*.6);
        c = mix(c, skyCol(normalize(-V*vec3(1.,0.,1.)+vec3(0.,.055,0.))), hazeAt(dist)*.96);
        gl_FragColor = vec4(c,1.); ${OUT} }`, { side: THREE.DoubleSide })));
  }

  // ---- everything standing on it
  const PROP_V = `attribute vec3 aCol; attribute vec4 aMat; varying vec3 vC, vN, vW, vO; varying vec4 vM; varying vec3 vI; uniform float uT, uBeat; ${SKY}
    void main(){ vC = aCol; vM = aMat; vO = position; vI = instanceColor; vec3 p = position;
      if (aMat.w > 9.) {                                      // the EQ: a block is there or it is not
        float col = aCol.r*64., row = floor(aCol.g*16.+.5), hh = aCol.b*16., bt = fract(uBeat), hit = exp(-bt*3.2);
        float lvl = max(1., floor(hh*(.52+.34*hit+.24*sin(uT*2.3+col*.9)*sin(uT*1.1+col*.37))+.5)); if (row >= lvl) p = vec3(0.,.4,0.); vC = row > lvl-1.5 ? ${glCol(PALE)} : ${glCol(BLUE)}; vM.w = 0.; }
      if (aMat.w > 5.5 && aMat.w < 6.5) { float s = fract(p.x*.37); p.x += sin(uT*9.+p.x*3.)*.10*s; p.y += .14*sin(uT*13.+p.x*7.); }
      vec4 w = instanceMatrix*vec4(p,1.); vW = w.xyz; vN = mat3(instanceMatrix)*normal; gl_Position = projectionMatrix*viewMatrix*w; }`;
  const PROP_F = `${SKY} varying vec3 vC, vN, vW, vO; varying vec4 vM; varying vec3 vI; uniform sampler2D uNoise; uniform float uT, uBeat; uniform vec3 uLine, uGlow, uFoam, uWater;
    float stripe(float x){ float f = fwidth(x)*1.5, s = abs(fract(x)-.5)*2.; return smoothstep(.5-f,.5+f,s); }
    void main(){ vec3 V = cameraPosition-vW; float dist = length(V); V /= dist; vec3 G = normalize(vN), N = G; if (dot(N,V)<0.) N = -N; float ndv = dot(N,V);
      vec3 hz = skyCol(normalize(-V*vec3(1.,step(0.,-V.y),1.)+vec3(0.,.055,0.))); float hk = hazeAt(dist)*HAZE;
      if (vM.y < -.5) {                                       // brand colours, untouched by the light: only the edges are shaded
        vec3 b = vC*mix(.55, 1., smoothstep(.25,.55,abs(ndv)+.35*step(.5,vC.r))); gl_FragColor = vec4(mix(b, hz, hk*.75),1.); ${OUT} return; }
      float dim = min(1., max(vI.r,max(vI.g,vI.b))*4.); vec3 base = mix(vC*dim, vC*vI, vM.z); float an = atan(vO.x,vO.z);
      if (vM.w > 2.5 && vM.w < 3.5) base = mix(base, vec3(.92)*dim, stripe((vO.y+vO.x*.8+vO.z*.6)*.42));
      if (vM.w > 3.5 && vM.w < 5.5) { base = mix(base, vec3(.92)*dim, stripe(vM.w < 4.5 ? an*1.114 : vO.y*.42)); base *= .80+.28*abs(sin(vO.y*9.+abs(fract(an*3.2)-.5)*5.)); }
      vec3 key = normalize(vec3(-.45, .62, V.z > 0. ? .64 : -.64)); float dif = .5+.5*dot(N,key), low = exp(-max(vW.y,0.)*.22), side = max(-N.x*sign(vW.x),0.); dif = smoothstep(.10,.95,dif);
      vec3 solid = base*mix(uSky1*.30+vec3(.05,.07,.16), vec3(.58,.56,.66), dif) + base*uSky2*.05 + (uGlow*.20+uWater*.22)*low*side*dim*(.3+base);
      // snow settles on anything that faces up
      float cold = (1.-smoothstep(.25,.40,vM.x))*(1.-smoothstep(.5,.9,vM.y))*step(vM.w,2.5)*step(-.005,vM.w); float sn = smoothstep(.66,.78, G.y+(texture2D(uNoise, vO.xz*.12+vO.y*.05).a-.5)*.5)*cold;
      solid = mix(solid, mix(uSky1*.25+vec3(.03,.07,.22), vec3(.32,.43,.74), dif)*dim, sn);
      // glass: the light is inside it, so it is brightest where you look straight through
      float th = pow(ndv, 1.4), foot = .62+.62*exp(-vO.y*.17); vec3 glass = mix(base*base*.22+uSky0*.25*dim, base*(.66+.34*th), th)*foot + uGlow*.16*low*side*dim;
      float bb = texture2D(uNoise, vec2(an*.95, vO.y*.16-uT*.16)).g; glass += base*step(.4,vM.w)*step(vM.w,.9)*(1.-smoothstep(.10,.17,bb))*.9;
      vec3 c = mix(solid, glass, clamp(vM.y,0.,1.));
      if (vM.y > 1.5) c = hz*.34 + vec3(.02,.06,.15) + base*(.07+.12*exp(-vO.y*.1)) + vec3(.42,.62,1.)*pow(1.-ndv,2.2)*.75;      // an empty one: all edge
      if (vM.w > .9 && vM.w < 1.1) { float f = texture2D(uNoise, vec2(an*.6, vO.y*.07+uT*.55)).r; c = base*(.65+.75*f) + uFoam*smoothstep(.62,.8,f)*.7; }
      float own = vM.x; if (vM.w < 0.) own *= .30+.70*smoothstep(-.2,.5,sin(uT*2.6-vM.w*44.));     // fairy lights take turns
      if (vM.w > 5.5) own *= .85+.15*sin(uT*17.+vO.x*3.);
      c += base*own*(vM.x>1. ? .75+.5*ndv*ndv : .9); if (vM.x > 1.) c += vec3(.42)*pow(ndv,4.)*own/vM.x*dim;
      // two hard shines and a lit edge, which is what says glass from across a room
      vec3 vr = normalize(cross(vec3(0.,1.,0.),V)); float s = dot(N,vr); float sh = smoothstep(.09,.05,abs(s+.62))+.5*smoothstep(.04,.02,abs(s+.42)); sh *= .35+.65*step(.001,abs(vM.y));
      float rim = pow(1.-ndv, 3.2); c += (mix(vec3(.30,.48,.95), uSky2, step(0.,s))*rim*(.40+.75*vM.y) + uFoam*sh*.55*vM.y + uFoam*sh*.06)*dim*(1.-step(1.,vM.x));
      c = mix(c, hz, hk*.90);
      gl_FragColor = vec4(c,1.); ${OUT} }`;
  const propMat = mat(PROP_V, PROP_F, { side: THREE.DoubleSide, defines: { HAZE: '1.' } }), farMat = mat(PROP_V, PROP_F, { side: THREE.DoubleSide, defines: { HAZE: '.30' } });
  const CAP = 40, meshes = {};
  const inst = (g, m, n) => { const o = new THREE.InstancedMesh(g, m, n); o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3).setUsage(THREE.DynamicDrawUsage); return add(o, 1); };
  for (const k of names) { const g = KINDS[k].make(); g.computeBoundingBox(); const b = g.boundingBox; KINDS[k].top = b.max.y; KINDS[k].wide = Math.max(b.max.x, -b.min.x); meshes[k] = inst(g, propMat, CAP); meshes[k].count = 0; }
  const tree = inst(landmark(), farMat, 1);

  const HALOS = 96, hPA = dyn(HALOS, 4), hCA = dyn(HALOS, 3), hP = hPA.array, hC = hCA.array, haloG = quads(0, { iP: hPA, iC: hCA });
  add(new THREE.Mesh(haloG, mat(`attribute vec4 iP; attribute vec3 iC; varying vec3 vC; varying vec2 vP; ${SKY} void main(){ vP = position.xy; vec4 m = viewMatrix*vec4(iP.xyz,1.); vC = iC*(1.-.8*hazeAt(length(m.xyz)))*smoothstep(4.,14.,-m.z); m.xy += position.xy*iP.w; gl_Position = projectionMatrix*m; }`,
    `varying vec3 vC; varying vec2 vP; uniform float uHalo; void main(){ float r = max(1.-length(vP),0.); gl_FragColor = vec4(vC*r*r*uHalo,1.); ${OUT} }`, { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })), 5);
  const haloCol = {}; for (const k of names) { const h = KINDS[k].halo; if (h) haloCol[k] = h[3] ? new THREE.Color(h[3]) : null; }
  const BLUE_C = new THREE.Color(BLUE);

  // steam off the pots, smoke out of the chimneys
  const STEAM = 64, sA = dyn(STEAM, 4), sB = dyn(STEAM, 2), steamG = quads(0, { iP: sA, iS: sB });
  add(new THREE.Mesh(steamG, mat(`attribute vec4 iP; attribute vec2 iS; varying vec2 vP, vS; varying float vF; ${SKY} void main(){ vP = position.xy; vS = iS; vec4 m = viewMatrix*vec4(iP.xyz,1.); vF = (1.-hazeAt(length(m.xyz)))*smoothstep(5.,12.,-m.z); m.xy += position.xy*iP.w; gl_Position = projectionMatrix*m; }`,
    `varying vec2 vP, vS; varying float vF; uniform sampler2D uNoise; uniform float uT; uniform vec3 uGlow; void main(){ float r = length(vP), n = texture2D(uNoise, vP*.16+vec2(vS.y, vS.y*.7-uT*.05)).r; float a = smoothstep(1.,.15,r+(n-.5)*.9)*vS.x*vF; if (a < .01) discard; gl_FragColor = vec4(mix(vec3(.62,.72,.92), uGlow, .22)*(.75+.4*n), a*.62); ${OUT} }`, { transparent: true, depthWrite: false })), 6);

  // a slot is one thing standing on the bar; when it has gone past it comes back as something else
  const slots = [], tmpC = new THREE.Color(), deal = [0, 5, 0]; let round = 1;
  function dress(s) {
    const n = round - 1;
    if (s.row === 0) { const i = s.side > 0 ? 1 : 0; s.kind = DECK[n][(deal[i]++) % DECK[n].length]; }
    else if (s.row === 1) s.kind = BACK[n][(rnd() * BACK[n].length) | 0]; else if (s.row === 2) s.kind = FAR[(rnd() * FAR.length) | 0]; else s.kind = OVER[(deal[2]++) % OVER.length];
    const D = KINDS[s.kind]; s.y = .1; s.rot = rnd() * TAU; s.turn = 0; s.hue = rnd();
    if (s.row === 0) { s.size = D.s[0] + rnd() * D.s[1]; s.x = s.side * (D.x + rnd() * .6); if (D.face !== undefined) s.turn = s.side * -D.face; if (D.cane) s.rot = s.side > 0 ? Math.PI : 0; if (s.kind === 'tap') s.rot = s.side > 0 ? 0 : Math.PI; if (s.kind === 'pint') s.rot = s.side > 0 ? -.6 : Math.PI + .6;
      if (s.kind === 'crowd' && deal[0] % 2) { s.size *= 1.35; s.x += s.side * 1.2; } }
    else if (s.row === 1) { const c = s.kind === 'crowd'; s.size = c ? 2.7 + rnd() * .8 : 1.05 + rnd() * .45; s.x = s.side * ((c ? 21 : 20) + rnd() * 5); if (D.face !== undefined) s.turn = -s.side * (c ? .5 : .3); }
    else if (s.row === 2) { s.size = 1.6 + rnd() * 1.2; s.x = s.side * (34 + rnd() * 26); if (D.face !== undefined) s.turn = -s.side * .3; }
    else { s.size = 1; s.x = 0; s.turn = 0; s.rot = 0; }
    tmpC.set(GLASSES[(rnd() * GLASSES.length) | 0]); if (s.row === 2) tmpC.multiplyScalar(.7); s.r = tmpC.r; s.g = tmpC.g; s.b = tmpC.b;
  }
  function buildSlots() {
    slots.length = 0; seed = 7; deal[0] = 0; deal[1] = 5; deal[2] = 0;
    for (const [row, gap] of low ? [[0, 9.7], [1, 19.4], [2, 27], [3, 45]] : [[0, 9.7], [1, 13.6], [2, 13.6], [3, 45]])
      for (const side of row === 3 ? [1] : [-1, 1]) { const n = Math.round(SPAN / gap); for (let i = n - 1; i >= 0; i--) { const s = { row, side, z: Z_NEAR - (i + (side > 0 ? .5 : 0) + (row ? rnd() * .35 : 0)) * SPAN / n, late: false }; slots.push(s); } }
    slots.sort((a, b) => b.z - a.z); for (const s of slots) dress(s);
  }
  const bends = z => { const d = Math.max(0, -z - 8) / 54; return d * d; };
  // act: 0 riding, 1 a toast, 2 the end, 3 the title. The three headings are where the camera sees the tree, the two of them and the sign
  let treeAt = 0, palsAt = 0, signAt = 0, act = 0, front = 0;                                                // 0 looking down the river, 1 looking back up it at their faces
  function fillProps(move, t, lift) {
    for (const k of names) meshes[k].count = 0;
    const banks = U.uBank.value; for (let i = 0; i < banks.length; i++) banks[i].set(0, 0, 0);
    const E = camera.matrixWorld.elements, cx = camera.position.x, cz = camera.position.z, tanV = Math.tan(camera.fov * Math.PI / 360), tanH = tanV * camera.aspect, pitch = Math.asin(clamp(E[9], -1, 1)), topAt = Math.tan(Math.max(.05, Math.atan(tanV) - pitch));
    const back = front > .5, turnTo = smooth((front - .2) / .6), bounce = Math.abs(Math.sin(U.uBeat.value * Math.PI)), upright = camera.aspect < 1; let h = 0, st = 0;
    for (let i = 0; i < slots.length; i++) {
      const s = slots[i]; s.z += move; if (s.z > Z_NEAR) { s.z -= SPAN; s.late = true; }
      if (s.late && !back) { s.late = false; dress(s); }          // nobody changes clothes while you are looking
      // facing back up the river, what would stand behind the camera stands behind them instead
      const z = back && s.z < cz - 9 ? s.z + SPAN : s.z, over = s.row === 3, kind = back && act === 2 && s.row === 0 ? 'crowd' : s.kind, D = KINDS[kind], m = meshes[kind], n = m.count, mark = kind === 'logo' || kind === 'note';     // everybody comes to the end
      if (over) s.size = upright ? (kind === 'garland' ? 1.55 : 1.25) : 1;
      if (n >= CAP || (over && (back || z > (upright ? -16 : -1)))) continue;
      let size = s.size, sx = s.x, push = 0;
      if (!over && !mark && kind === s.kind) { const dx = sx - cx, dz = z - cz, d = -(dx * E[8] + dz * E[10]), r = Math.max(D.wide, 4) * size * 1.2; if (d < -r || Math.abs(dx * E[0] + dz * E[2]) > Math.max(d, 0) * tanH * 1.15 + r + 5) continue; }     // well out of the picture
      if (kind !== s.kind) { size = 1.25 + s.hue * .35; sx = s.side * (9.6 + s.hue * 3); }
      if (back) {                                              // whoever is being looked at has nothing stood behind them
        if (z < cz + 5 || kind === 'logo' && act < 3) continue;
        const dx = sx - cx, dz = z - cz, d = Math.hypot(dx, dz), at_ = Math.atan2(dx, dz), w = D.wide * size / d, tall = D.top * size / d;
        let g = clamp((d - (act === 2 ? s.row === 1 ? 34 : 14 : upright && act === 1 && tall > .3 ? 26 : 0)) / 4, 0, 1);        // in and out of the way by growing, not by popping
        if (tall > (act === 2 ? .20 : .12)) g = Math.min(g, clamp((Math.abs(at_ - palsAt) - w - (act === 2 ? .20 : .15)) / .06, 0, 1));
        if (z > 5) g = Math.min(g, clamp((Math.abs(at_ - treeAt) - w - (act === 2 && tall < .2 ? 0 : .11)) / .05, 0, 1));
        if (act === 1 && !upright) g = Math.min(g, clamp((Math.abs(at_ - signAt) - w - .14) / .05, 0, 1));
        if (g <= .02) continue; size *= smooth(g);
      } else if (mark) {                                       // a name is read whole or not at all: once it will not fit it is gone in a blink
        if (upright) { size *= kind === 'logo' ? .74 : .86; sx = s.side * (kind === 'logo' ? 10.2 : 9.4); }
        const dx = sx - cx, dz = z - cz, d = -(dx * E[8] + dz * E[10]), x = Math.abs(dx * E[0] + dz * E[2]) + D.wide * size;
        if (d < 2) continue; const q = clamp(Math.max(x / (d * tanH * .97), (D.top * size - camera.position.y) / (d * topAt * .93)) * 5 - 5, 0, 1); push = q * q * 17; if (q >= 1) continue;
      } else if (over && kind !== 'garland') { const d = cz - z, q = clamp(Math.max((9 * size + Math.abs(cx)) / (d * tanH), (12 * size + lift - camera.position.y) / (d * topAt * .97)) * 4 - 4, 0, 1); if (q >= 1) continue; push = q * q * 16; }     // the same for what hangs over the river: up and away
      m.count++;
      const b = bends(z), near = clamp((z + 15) / 12, 0, 1), x = sx + s.side * (over ? 0 : 3.4 * near * near * (1 - turnTo) + push) + river.bend * 15 * b, y = s.y + river.rise * 7 * b + (over ? lift + push : 0) + (D.hop ? bounce * size * (act === 2 ? .3 : .16) : 0);
      const rot = D.face === undefined ? s.rot : mix(s.turn, Math.PI - s.turn, turnTo), tl = D.sway ? Math.sin(t * 1.7 + i) * D.sway : D.hop ? Math.sin(U.uBeat.value * Math.PI * .5 + i) * .05 : 0;
      const a = m.instanceMatrix.array, o = n * 16, c = Math.cos(rot) * size, q = Math.sin(rot) * size, ct = Math.cos(tl), sn = Math.sin(tl);
      a[o] = ct * c; a[o + 1] = sn * c; a[o + 2] = -q; a[o + 3] = 0; a[o + 4] = -sn * size; a[o + 5] = ct * size; a[o + 6] = 0; a[o + 7] = 0; a[o + 8] = ct * q; a[o + 9] = sn * q; a[o + 10] = c; a[o + 11] = 0; a[o + 12] = x; a[o + 13] = y; a[o + 14] = z; a[o + 15] = 1;
      const ca = m.instanceColor.array; ca[n * 3] = s.r; ca[n * 3 + 1] = s.g; ca[n * 3 + 2] = s.b;
      if (!D.halo || s.row > 1) continue;
      const hc = haloCol[kind], r = hc ? hc.r : s.r, g = hc ? hc.g : s.g, bb = hc ? hc.b : s.b, hs = D.halo[2] * (s.row === 1 ? .5 : 1), big_ = kind === 'crowd' && s.row === 1;
      if (h < HALOS && !big_) { const j = h * 4, ex = D.cane ? s.side * -4.3 * size : 0; hP[j] = x + ex; hP[j + 1] = y + D.halo[0] * size; hP[j + 2] = z + (back ? 2.4 : -2.4); hP[j + 3] = D.halo[1] * size; hC[h * 3] = r * hs; hC[h * 3 + 1] = g * hs; hC[h * 3 + 2] = bb * hs; h++; }
      if (s.row === 0) { const f = clamp((Z_NEAR - z) / BIN, 0, BINS - 1.001), i0 = f | 0, w = f - i0, e = .2 + hs * 1.25, o2 = s.side > 0 ? BINS : 0; const A = banks[o2 + i0], B = banks[o2 + i0 + 1]; A.x += r * e * (1 - w); A.y += g * e * (1 - w); A.z += bb * e * (1 - w); B.x += r * e * w; B.y += g * e * w; B.z += bb * e * w; }
      if (D.steam) for (let k = 0; k < D.steam[2] && st < STEAM; k++) { const u = (t * .16 + k / D.steam[2] + s.hue) % 1, j = st * 4; sA.array[j] = x + Math.sin(u * 5 + k * 2 + s.hue * 9) * D.steam[1] * .5 * size + u * u * 2.5; sA.array[j + 1] = y + (D.steam[0] + u * 9) * size; sA.array[j + 2] = z; sA.array[j + 3] = (1.1 + u * 3.4) * size; sB.array[st * 2] = Math.min(1, u * 6) * (1 - u); sB.array[st * 2 + 1] = k * .37 + s.hue; st++; }
    }
    // in a toast the name stands clear on the left, whole
    if (back && act === 1 && !upright) {
      const m = meshes.logo, a = m.instanceMatrix.array, o = m.count * 16, d = 52, ry = signAt + Math.PI + .12, c = Math.cos(ry), q = Math.sin(ry); for (let i = 0; i < 16; i++) a[o + i] = 0;
      a[o] = c; a[o + 2] = -q; a[o + 5] = 1; a[o + 8] = q; a[o + 10] = c; a[o + 12] = cx + Math.sin(signAt) * d; a[o + 13] = -2.5; a[o + 14] = cz + Math.cos(signAt) * d; a[o + 15] = 1; m.instanceColor.array.fill(1, m.count * 3, m.count * 3 + 3); m.count++;
    }
    // the note on top of the tree, last thing on the river
    { const j = h * 4, p = tree.position; hP[j] = p.x; hP[j + 1] = p.y + 20 * tree.scale.y; hP[j + 2] = p.z + (back ? 3 : -3); hP[j + 3] = 17; hC[h * 3] = 0; hC[h * 3 + 1] = BLUE_C.g * .7; hC[h * 3 + 2] = .7; h++; }
    for (const k of names) { const m = meshes[k]; m.visible = m.count > 0; if (!m.visible) continue; const im = m.instanceMatrix, ic = m.instanceColor; im.clearUpdateRanges(); im.addUpdateRange(0, m.count * 16); im.needsUpdate = true; ic.clearUpdateRanges(); ic.addUpdateRange(0, m.count * 3); ic.needsUpdate = true; }
    haloG.instanceCount = h; hPA.needsUpdate = hCA.needsUpdate = true; steamG.instanceCount = st; sA.needsUpdate = sB.needsUpdate = true;
  }

  // ---- snow: a box of it that goes where the camera goes
  let snow;
  {
    const n = 1100, p = new Float32Array(n * 3), k = new Float32Array(n * 2); for (let i = 0; i < n; i++) { p.set([rnd() * 56, rnd() * 30, rnd() * 60], i * 3); k.set([i % 37 === 0 ? 5.5 + rnd() * 4 : 1.1 + rnd() * rnd() * 2.2, rnd()], i * 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('k', new THREE.BufferAttribute(k, 2));
    snow = add(new THREE.Points(g, mat(`attribute vec2 k; varying float vA, vB; uniform float uT, uScroll, uPx; uniform vec3 uMid; void main(){ vec3 B = vec3(56.,30.,60.), p = position;
        p.x += sin(uT*(.5+k.y)+k.y*40.)*1.3+uT*1.1; p.y -= uT*(1.5+k.y*1.6); p.z += uScroll*.8; p = mod(p-uMid+B*.5, B)-B*.5+uMid;
        vec4 m = viewMatrix*vec4(p,1.); gl_Position = projectionMatrix*m; float d = max(-m.z,.1); gl_PointSize = clamp(k.x*uPx*64./(d+3.), 1.4, 46.*uPx); vB = smoothstep(9.,26.,gl_PointSize/uPx); vA = smoothstep(1.2,4.,d)*(1.-smoothstep(24.,31.,d))*mix(.95,.30,vB); }`,
      `varying float vA, vB; void main(){ float r = length(gl_PointCoord-.5)*2.; float a = (1.-smoothstep(mix(.35,.05,vB),1.,r))*vA; if (a < .01) discard; gl_FragColor = vec4(vec3(.92,.96,1.), a); ${OUT} }`, { transparent: true, depthWrite: false })), 9);
  }

  // ---- fireworks: ten at a time, and every third one is the note
  let fwN = 0, fwAt = 0; const FWC = [[1.5, .16, .22], [1.5, .85, .25], [.25, 1.25, .55], [1.3, 1.35, 1.5], [1.4, .35, 1.1], [.25, .85, 1.6]];
  {
    const per = 260, n = FW * per, p = new Float32Array(n * 3), k = new Float32Array(n * 4), q = new Float32Array(n * 2), area = NOTE_BOXES.map(b => (b[2] - b[0]) * (b[3] - b[1])), all = area.reduce((a, b) => a + b);
    for (let i = 0; i < n; i++) { const j = i % per, u = rnd() * 2 - 1, a = rnd() * TAU, r = j % 5 ? .92 + rnd() * .1 : .5 * rnd(), s = Math.sqrt(1 - u * u); p.set([Math.cos(a) * s * r, u * r, Math.sin(a) * s * r], i * 3); let w = rnd() * all, b = 0; while (b < 3 && w > area[b]) w -= area[b++]; const B = NOTE_BOXES[b]; q.set([B[0] + rnd() * (B[2] - B[0]) - NOTE_W / 2, B[1] + rnd() * (B[3] - B[1]) - .5], i * 2); k.set([i / per | 0, rnd(), (j % 3) * .045, rnd()], i * 4); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('k', new THREE.BufferAttribute(k, 4)); g.setAttribute('q', new THREE.BufferAttribute(q, 2));
    add(new THREE.Points(g, mat(`attribute vec4 k; attribute vec2 q; varying vec4 vC; uniform vec4 uFw[${FW}], uFwC[${FW}]; uniform float uT, uPx; void main(){ int i = int(k.x+.5); vec4 b = uFw[i], c = uFwC[i]; float isN = step(.5,c.w), age = uT-b.w-k.z*(1.-isN), life = mix(1.7+.5*k.y, 2.6, isN); gl_Position = vec4(2.,2.,2.,1.); gl_PointSize = 0.; vC = vec4(0.); if (age < 0. || age > life) return;
        float e = 1.-exp(-age*3.4), f = age/life; vec3 right = vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]), up = vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
        vec3 p = b.xyz+mix(position*10.*e, (right*q.x+up*q.y)*15.*c.w*e, isN); p.y -= age*age*mix(1.5,.35,isN);
        vec4 m = viewMatrix*vec4(p,1.); gl_Position = projectionMatrix*m; gl_PointSize = mix(5.6-k.z*32., 6.4, isN)*uPx*(1.-.45*f)*60./max(-m.z,20.)*1.35; float tw = mix(1., .35+.65*step(.4,fract(k.y*9.+uT*11.)), smoothstep(.45,.8,f)); vC = vec4(c.rgb*1.7*(1.-f*f)*tw, isN); }`,
      `varying vec4 vC; void main(){ vec2 d = abs(gl_PointCoord-.5)*2.; float r = length(d), a = mix(pow(max(1.-r,0.),1.3)*1.6, step(max(d.x,d.y),.82), vC.w); gl_FragColor = vec4(vC.rgb*a,1.); ${OUT} }`, { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })), 7);
  }
  function firework(t, lane, up, dz) {
    const i = fwN % FW, end = act === 2, up_ = camera.aspect < 1, isNote = end ? fwN % (up_ ? 5 : 3) === 1 : fwN % 3 === 1, c = FWC[(fwN * 5 + 1) % FWC.length], dir = front > .5 ? 1 : -1, turn = (fwN / 3 | 0) % 2; fwN++;
    if (end) {                                                 // the note goes up either side of the tree, one at a time each, with room round it
      const wide_ = Math.atan(Math.tan(camera.fov * Math.PI / 360) * camera.aspect), room = up_ ? .17 : .25; let h = Math.atan2(FWD.x, FWD.z) - shiftX * 2 * wide_ + (lane - MID) / 4 * wide_ * .95; if (Math.abs(h - treeAt) < room) h = treeAt + (h > treeAt && !up_ ? room : -room);
      if (isNote) h = treeAt + (up_ ? -.19 : turn ? .40 : -.38); U.uFw.value[i].set(camera.position.x + Math.sin(h) * 54, isNote ? up_ ? 19 : 23 : 14 + up * .95, camera.position.z + Math.cos(h) * 54, t);
    }
    else U.uFw.value[i].set((lane - MID) * 8.5 + (isNote ? Math.sign(lane - MID || 1) * 5 : 0) + tree.position.x * .5, 13 + up * 1.25, dir * (46 + dz), t);
    if (isNote) U.uFwC.value[i].set(end ? .8 : 0, end ? .95 : .10, end ? 1.25 : 1.7, end && up_ ? .52 : 1); else U.uFwC.value[i].set(c[0], c[1], c[2], 0); flashSky = Math.max(flashSky, .5);
  }

  // ---- lights, for whatever in the cast wants them
  const hemi = new THREE.HemisphereLight(0xffffff, 0x223355, 1.5), key = new THREE.DirectionalLight(0xffffff, 2.2), back = new THREE.DirectionalLight(0xffffff, 1.8);
  key.position.set(-3, 7, 6); back.position.set(4, 5, -9); scene.add(hemi, key, back, key.target, back.target);
  scene.fog = new THREE.Fog(0xffffff, 26, 105);

  // ---------------------------------------------------------------- each frame

  let camX = 0, lean = 0, lift = 0, fov = 60, shake = 0, kick = 0, dip = 0, waveNow = 0, flash = 0, washR = 0, washA = 0, ground = 0, yaw = 0, warm = 0, lastTravel = null, flashZ = 0, face = -1, air = 0, waveWas = 0, cold = 0, clink = 0, flashSky = 0, beat = 0, sober = 0, shiftX = 0, shiftY = 0;
  const Q0 = new THREE.Quaternion(), Q1 = new THREE.Quaternion(), EU = new THREE.Euler(0, 0, 0, 'YXZ'), M4 = new THREE.Matrix4(), AIM = new THREE.Vector3(), FOCUS = new THREE.Vector3(0, 2.5, 0), UP = new THREE.Vector3(0, 1, 0), FWD = new THREE.Vector3(), EYE = new THREE.Vector3();
  const WU = { tDiffuse: { value: null }, uW: { value: 0 }, uTime: U.uT, uAspect: { value: 1 }, uCold: { value: 0 }, uLid: { value: 0 }, uPulse: { value: 0 }, uStill: { value: still ? 1 : 0 }, uEye: { value: new THREE.Vector2(.5, .5) } };
  const woozyMat = taps => new THREE.ShaderMaterial({ uniforms: WU, defines: { TAPS: taps }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: WOOZY, depthTest: false, depthWrite: false });

  // Asking twice for the same punch in one frame is the same as asking once.
  function punch(kind) {
    if (kind === 'hurt' || kind === 'over') shake = 1;
    else if (kind === 'collect' || kind === 'lit' || kind === 'near') kick = Math.max(kick, kind === 'lit' ? .8 : .4);
    else if (kind === 'boost' || kind === 'peakjump') kick = 1.3;
    else if (kind === 'land') dip = Math.max(dip, .45); else if (kind === 'stomp') { dip = 1; shake = Math.max(shake, .3); }
    else if (kind === 'wash') { washR = 0; washA = 1; dip = 1; shake = Math.max(shake, .35); }
    else if (kind === 'wave' || kind === 'start') { flash = 1; flashZ = -80; }
    else if (kind === 'water') { cold = 1; sober = 1; kick = Math.max(kick, 1); }
    else if (kind === 'toast') { kick = Math.max(kick, .5); }
    else if (kind === 'clink') { clink = 1; shake = Math.max(shake, .35); flashSky = 1; }
    else if (kind === 'end') { flash = 1; flashZ = -80; flashSky = 1; }
    else if (kind === 'firework') flashSky = Math.max(flashSky, .5);
  }

  function update(S) {
    const dt = Math.min(S.dt || 0, .05), p = S.player, t = S.t || 0, T = t % 3600, tall = camera.aspect < 1, title = S.mode === 'title' ? 1 : 0, ending = S.mode === 'end';
    if (S.events) for (let i = 0; i < S.events.length; i++) { const e = S.events[i]; punch(e.type); if (e.type === 'firework') firework(T, e.lane, e.up, (e.depth || .4) * 20); }
    if (S.wave === 6 && S.mode === 'play' && T > fwAt) { fwAt = T + .75; firework(T, (fwN * 5) % 9, 5 + fwN % 4, 12); } else if (T < fwAt - 5) fwAt = 0;
    // colours
    round = clamp(S.wave | 0, 1, 6);
    if (!waveNow) { paletteTo(S.wave, 1); waveNow = S.wave; } else if (waveNow !== S.wave) { waveNow = S.wave; warm = 1.6; punch('wave'); }
    if (warm > 0) { warm -= dt; paletteTo(waveNow, warm <= 0 ? 1 : ease(3.4, dt)); }
    scene.fog.color.copy(U.uSky2.value).lerp(U.uSky1.value, .45); hemi.color.copy(U.uSky2.value).lerp(U.uFoam.value, .6); hemi.groundColor.copy(U.uWater.value); key.color.copy(U.uFoam.value); back.color.copy(U.uSky2.value).lerp(U.uFoam.value, .3);
    // the big one: where the wall stands, and whether it has thrown them
    if (S.mode !== 'play' || p.onGround) air = ending && !p.onGround ? 1 : 0; else if (S.wave !== waveWas) air = 1; waveWas = S.wave;
    big.fly += (air - big.fly) * ease(air ? 3.2 : 6, dt); big.up = 1 + 1.25 * big.fly; big.wall = 1;
    if (S.mode === 'play' && !air) for (let r = 0; r < S.rows.length; r++) { const hs = S.rows[r].heights; let m = 1; for (let l = 0; l < LANES; l++) m = Math.min(m, hs[l]); if (m > .5) { big.wall = (S.rows[r].depth - PLAYER_DEPTH) * K; break; } }
    // water rows
    const n = Math.min(S.rows.length, MAXROWS);
    for (let r = 0; r < n; r++) { const hs = S.rows[r].heights; for (let l = 0; l < LANES; l++) rowData[r * LANES + l] = hs[l]; }
    if (n > 1) U.uRow.value.set(S.rows[0].depth, (S.rows[n - 1].depth - S.rows[0].depth) / (n - 1), n); rowTex.needsUpdate = true;
    const travel = S.travel || 0, move = lastTravel === null ? 0 : clamp((travel - lastTravel) * K, 0, 6); lastTravel = travel;
    U.uT.value = T; U.uScroll.value = (travel * K) % (TILE * 100); beat = (beat + dt * (title ? 92 : 118 + (round - 1) * 3.5) / 60) % 1024; U.uBeat.value = beat; U.uParty.value += ((ending ? -.75 : round === 6 ? 1 : 0) - U.uParty.value) * ease(1.5, dt);
    // the river winds, slowly, and never at your feet
    const run = travel * K; river.bend += (Math.sin(run * .0062) * .85 + Math.sin(run * .0137 + 1) * .4 - river.bend) * ease(.8, dt); river.rise += (Math.sin(run * .0049 + 2) * .45 - .1 - river.rise) * ease(.8, dt);
    U.uBend.value.set(river.bend, river.rise);
    flashZ += dt * 78; flash = Math.max(0, flash - dt * .75); U.uWave.value.set(flashZ, flash > 0 ? 1 : 0);
    washR += dt * 46; washA = Math.max(0, washA - dt * .85); U.uWash.value.set(washR, washA, 0);
    // the two of them, as far as the water knows
    const px = (p.lane - MID) * LANE_W, gy = heightAt(S.rows, p.lane, PLAYER_DEPTH); ground += (gy - ground) * ease(7, dt);
    U.uJack.value.set(px, 0, p.up > .15 ? 0 : 1, p.lane); U.uBoost.value += ((p.boosting ? 1 : 0) - U.uBoost.value) * ease(5, dt);
    const k = still ? 0 : 1; shake = Math.max(0, shake - dt * 1.7); kick *= Math.exp(-7 * dt); dip *= Math.exp(-6 * dt); clink *= Math.exp(-4.5 * dt); flashSky *= Math.exp(-3 * dt);
    const w0 = S.woozy || 0, F = big.fly, up_ = p.up * big.up, loom = big.wall < 0 ? clamp((big.wall + 46) / 40, 0, 1) : 0;

    // ── the seat behind them: on a tall screen it stands back until all nine lanes fit
    if (title) face = 1; else if (S.mode === 'toast') { const s = Math.max(0, S.toast) * 3.4; face = Math.min(1, s / .6, Math.max(0, (3.4 - s) / .5)); } else if (ending) face = Math.max(face, Math.min(1, S.end / 1.5)); else face = Math.max(0, (face < 0 ? 0 : face) - dt / .8);
    act = title ? 3 : ending ? 2 : S.mode === 'toast' ? 1 : 0; const f = smooth(face), want = mix((tall ? 66 : 60) + U.uBoost.value * 13 + kick * 1.6 * k + F * 7 * (still ? .3 : 1), tall ? 46 : 40, f) - clink * 3 * k; fov += (want - fov) * (face > 0 ? 1 : ease(9, dt)); camera.fov = fov;
    const half = Math.tan(33 * Math.PI / 180) * camera.aspect, back_ = tall ? clamp(3.9 / half, 7.9, 18) : 8.2, high = tall ? back_ * .42 + .7 : 4.75;
    camX += (px * mix(tall ? .76 : .55, .92, F) - camX) * ease(7, dt);
    lean += ((p.input || 0) - lean) * ease(6, dt); lift += (Math.min(p.up, 6) - lift) * ease(p.up > lift ? 7 : 5, dt); yaw += (river.bend * .075 - yaw) * ease(1.5, dt);
    const s2 = shake * shake * k, sx = (Math.sin(t * 71) + Math.sin(t * 43 + 1)) * .24 * s2, sy = (Math.sin(t * 59 + 2) + Math.sin(t * 37)) * .2 * s2;
    const cy = mix(high - loom * 1.1 + ground * .45 + lift * .42, ground + up_ + (tall ? 2.4 : 1.9), F), cz = mix(back_, tall ? back_ * .84 : 6, F), pitch = mix(tall ? .165 : .205, tall ? .27 : .2, F) - loom * (tall ? .07 : .05);
    EU.set(-pitch - lift * .012 * (1 - F) + dip * .008 * k, -yaw * (tall ? .3 : 1) - lean * .018, -lean * (.035 + F * .07) * k + Math.sin(t * 1.9) * .05 * F * k + sx * .05); Q0.setFromEuler(EU);
    let X = camX + sx, Y = cy - dip * .28 * k + sy, Z = cz - kick * .22 * k;
    // ── and the one in front, for their faces
    if (f > 0) {
      const fo = globalThis.__xmas?.friends?.focus, tall_ = tall ? 1 : 0; if (fo && Number.isFinite(fo.x)) FOCUS.copy(fo); else FOCUS.set(px, ground + up_ + 2.5, 0);
      const tan = Math.tan((tall ? 46 : 40) * Math.PI / 360), push = S.mode === 'toast' ? 1.10 - .16 * clamp(S.toast, 0, 1) : ending ? (tall ? 1.46 : 1.52) + .1 * smooth((S.end - 4.6) / 2) : 1.12;
      const R = Math.max(1.75 / tan, 1.75 / (tan * camera.aspect)) * push * (1 - .05 * clink * k), off = title ? (tall ? .34 : .55) + Math.sin(t * .22) * .12 : ending ? .24 + Math.sin(S.end * .3) * .14 * (still ? .3 : 1) : .30 + .16 * clamp(S.toast, 0, 1);
      const a0 = Math.atan2(X - FOCUS.x, Z - FOCUS.z), r0 = Math.hypot(X - FOCUS.x, Z - FOCUS.z), a1 = Math.PI - off, a = a0 + (a1 - a0) * f, near_ = act === 1 || !title && !ending ? smooth(Math.min(1, f * 3.2, (1 - f) * 2.6)) : 0, r = mix(mix(r0, R, f), Math.min(mix(r0, R, f), tall ? 6.3 : 5.2), near_);
      // round them close and level, so that it is their faces going by and never the ground
      X = FOCUS.x + Math.sin(a) * r + sx * f; Z = FOCUS.z + Math.cos(a) * r; Y = mix(Y, ending ? ground + 1.2 : Math.max(FOCUS.y + .05, ground + .9), smooth(f * (act === 1 || !title && !ending ? 1.9 : 1))) + .25 * near_;
      AIM.set(X, Y, Z); M4.lookAt(AIM, FOCUS, UP); Q1.setFromRotationMatrix(M4); Q0.slerp(Q1, smooth(face * 2.2));
      const sX = title ? (tall_ ? 0 : -.235) : ending ? (tall_ ? -.13 : -.17 - .10 * smooth((S.end - 4.6) / 2)) : 0, sY = title ? (tall_ ? .235 : -.02) : ending ? (tall_ ? -.10 + .22 * smooth((S.end - 4.6) / 2) : -.07) : tall_ ? -.02 : -.06; shiftX = sX * f; shiftY = sY * f;
    } else shiftX = shiftY = 0;
    camera.position.set(X, Y, Z); camera.quaternion.copy(Q0);
    if (w0 > .02 && k) camera.rotateZ((Math.sin(t * .83) * .05 + Math.sin(t * 1.37 + 2) * .022) * Math.pow(w0, 1.5));
    if (shiftX || shiftY) camera.setViewOffset(W, H, shiftX * W, shiftY * H, W, H); else if (camera.view) camera.clearViewOffset(); else camera.updateProjectionMatrix();
    camera.updateMatrixWorld(); camera.getWorldDirection(FWD); front = clamp(.5 + FWD.z * 1.4, 0, 1); U.uShine.value = 1 - .72 * front;

    // ── what follows the camera round
    const dir = FWD.z > 0 ? 1 : -1, tz = dir > 0 ? 58 : -96, b = bends(tz); tree.position.set(river.bend * 15 * b, river.rise * 7 * b - .5, tz);
    if (dir > 0) {
      palsAt = Math.atan2(FOCUS.x - X, FOCUS.z - Z); const off = ending ? (tall ? .135 : .40 - .12 * smooth((S.end - 4.6) / 2)) : title ? (tall ? -.05 : .10) : tall ? .10 : -.27, in_ = title ? 0 : 1 - smooth((front - .5) / .45);
      const h = palsAt + off + Math.sign(off) * in_ * .9; signAt = palsAt + .37 + in_ * .9; tree.position.set(X + Math.sin(h) * 60, -.5, Z + Math.cos(h) * 60); treeAt = h;      // they slide in from the side
    }
    tree.scale.setScalar(dir > 0 ? (title && tall ? .60 : ending ? (tall ? .92 : 1.22) : 1.05) : 1.02); tree.rotation.y = dir > 0 ? Math.PI : 0; tree.updateMatrix(); tree.setMatrixAt(0, tree.matrix); tree.instanceMatrix.needsUpdate = true;
    AIM.copy(tree.position); AIM.y += 20.6 * tree.scale.y; AIM.sub(camera.position).normalize(); U.uMoon.value.copy(AIM);
    sky.position.copy(camera.position); lamps.scale.z = -dir; U.uMid.value.copy(camera.position).addScaledVector(FWD, 26); U.uMid.value.y = Math.max(U.uMid.value.y, 4) + 6;
    fillProps(move, t, F * 9);

    // ── the drink
    cold = Math.max(0, cold - dt * 1.5); sober = Math.max(0, sober - dt * .9);
    const bp = (T * 1.15) % 1, lub = Math.exp(-bp * 9) + .7 * Math.exp(-Math.abs(bp - .28) * 16);
    WU.uW.value = Math.pow(w0, .8) * (ending ? .5 : tall && !title && f < .5 ? .70 : .80) * (1 - smooth(sober * 1.6)) * (still ? .9 : 1) * (1 - .25 * f); WU.uCold.value = cold * cold; EYE.set(px, ground + up_ + 2.1, 0).project(camera); WU.uEye.value.set(clamp(EYE.x * .5 + .5, .2, .8), clamp(EYE.y * .5 + .5 + .05, .3, .8)); WU.uPulse.value = still ? .3 : lub; WU.uAspect.value = camera.aspect;
    let lid = 0; if (!still && w0 > .72 && sober <= 0) { const c = T % 6.4; if (c < 1.1) lid = Math.sin(c / 1.1 * Math.PI) ** 2 * .34; lid = Math.max(lid, (w0 - .72) * .26); } WU.uLid.value = title || ending || S.mode === 'toast' ? lid * .4 : lid;      // they keep their eyes open for a photograph
    renderer.toneMappingExposure = 1.06 + flashSky * .10;
  }

  function makeComposer() {
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
    composer = new EffectComposer(renderer, rt); composer.addPass(new RenderPass(scene, camera)); bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .26, .55, 1.12); composer.addPass(bloom); composer.addPass(new ShaderPass(woozyMat(12)));
  }
  const lowQuad = new FullScreenQuad(woozyMat(5));
  function resize(w, h) {
    W = Math.max(1, w); H = Math.max(1, h); const dpr = Math.min(globalThis.devicePixelRatio || 1, low ? 1 : 1.5);
    renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); U.uPx.value = dpr * H / 540;
    if (composer) { composer.setPixelRatio(dpr); composer.setSize(W, H); } if (lowRT) lowRT.setSize(W * dpr, H * dpr);
  }
  function setQuality(q) {
    low = q === 'low'; if (low && composer) { composer.dispose(); bloom.dispose(); composer = bloom = null; } if (!low && !composer) makeComposer();
    if (low && !lowRT) lowRT = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }); if (!low && lowRT) { lowRT.dispose(); lowRT = null; }
    U.uHalo.value = low ? .4 : .7; snow.geometry.setDrawRange(0, low ? 420 : 1100); buildRiver(); buildSlots(); resize(W, H);
  }
  function render() {
    if (composer) { composer.render(); return; }
    if (WU.uW.value < .02 && WU.uCold.value < .004 && WU.uLid.value < .004) { renderer.render(scene, camera); return; }     // sober: straight to the screen
    renderer.setRenderTarget(lowRT); renderer.render(scene, camera); renderer.setRenderTarget(null); WU.tDiffuse.value = lowRT.texture; lowQuad.render(renderer);
  }
  function dispose() {
    if (composer) { composer.dispose(); bloom.dispose(); } if (lowRT) lowRT.dispose(); lowQuad.material.dispose(); lowQuad.dispose();
    scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.dispose) o.material.dispose(); if (o.isInstancedMesh) o.dispose(); });
    noise.dispose(); rowTex.dispose(); renderer.dispose();
  }
  setQuality(quality); resize(canvas.clientWidth || W, canvas.clientHeight || H);
  return { scene, camera, renderer, update, render, resize, setQuality, punch, dispose };
}
function glCol(hex) { const c = new THREE.Color(hex); return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; }
