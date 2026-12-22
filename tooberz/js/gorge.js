// THE GORGE — what stands around Whitewater Canyon. Reads the river, never the sim's state.
//
// Wild country: walls broken into columns and slabs, wet black rock at the waterline, moss
// where it can hold, forest crowded on every ledge, hard sun against blue shade.
//
// The ground a tuber can hit is still terrainGrid(). Rock drawn here follows that face at the
// foot of the wall and only leans out over the water well above anyone's head (`clear`).
//
// The canyon is five places, not one texture: a narrows with a stone jammed in it, a slabbed
// staircase, an open pool under a big fall, a dark forest bend, and a last gorge of basalt.

import * as THREE from '../vendor/three.module.min.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k;
const C = new THREE.Color(), C2 = new THREE.Color(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), S = new THREE.Vector3(), E = new THREE.Euler();

// from s: block width and height, how far tops lean out, crags above the rim, moss, how thick
// the forest is, how leafy (0 all conifer), and the two rock colours
const PLACES = [
  { s: -40, w: 2.3, h: 1.7, lean: .3, crown: 1, moss: .45, trees: .8, leafy: .35, a: '#8a7a68', b: '#5f5a55' },                    // the put-in
  { s: 58, w: 1.9, h: 2.6, lean: 2.6, crown: 7, moss: .3, trees: .45, leafy: .1, a: '#8f745b', b: '#54484a' },                    // the narrows
  { s: 136, w: 3.1, h: 1.05, lean: .7, crown: 2, moss: .4, trees: .8, leafy: .2, a: '#a08a70', b: '#6d655f' },                    // the staircase
  { s: 240, w: 2.7, h: 2, lean: .2, crown: 0, moss: .7, trees: 1.1, leafy: .8, a: '#a39379', b: '#6c6a63' },                      // the pool
  { s: 294, w: 2.2, h: 1.6, lean: 1.4, crown: 1.5, moss: 1, trees: 1.2, leafy: .25, a: '#6e6c5e', b: '#474b49' },                 // the forest bend
  { s: 386, w: 2.6, h: 1.3, lean: .8, crown: 3, moss: .5, trees: .8, leafy: .2, a: '#8c7f72', b: '#59575a' },
  { s: 424, w: 1.35, h: 5.5, lean: 1.9, crown: 9, moss: .25, trees: .4, leafy: 0, a: '#8a8c92', b: '#50545f' },                   // the last gorge
  { s: 536, w: 2.5, h: 1.7, lean: .2, crown: 0, moss: .7, trees: 1, leafy: .7, a: '#a08e74', b: '#6b665f' },                      // out into the light
];
const placeAt = s => { let i = 0; while (i < PLACES.length - 1 && s >= PLACES[i + 1].s) i++; return PLACES[i]; };
const FALLS = [[44, 1, 2.6], [128, -1, 3.4], [240, 1, 3.6], [280, -1, 6], [404, 1, 4], [414, -1, 2.6], [545, 1, 4.5]];

// ── light ──────────────────────────────────────────────────────────────────
// Hard sun over the right wall, blue shade under it, and haze that is BRIGHT, so the
// near walls are the frame and the way ahead is the light in it.
export function gorgeLight(view) {
  const f = view.scene.fog;
  f.color.set('#a8cad6'); f.near = view.phone ? 30 : 26; f.far = 168;
  view.cShallow.set('#4fd6bb'); view.cDeep.set('#0a5660');
  view.hemi.color.set(view.phone ? '#a9c6f0' : '#9db9ea'); view.hemi.groundColor.set('#5a6048');
  view.hemi.intensity = view.phone ? 1.05 : 1.35;
  view.sun.color.set('#ffe3b4'); view.sun.intensity = view.phone ? 3 : 4.4;
  if (view.phone) return;
  view.sunDir.set(22, 26, -12).normalize();
  view.renderer.toneMappingExposure = 1;
}

// ── geometry kit ───────────────────────────────────────────────────────────
// Indexed, flat shaded in the shader: a corner is stored once. `r` is what the rock shader
// needs per corner: metres above the water, and how mossy.
class Buf {
  constructor() { this.p = []; this.c = []; this.r = []; this.i = []; this.n = 0; }
  v(x, y, z, r, g, b, h = 9, m = 0) { this.p.push(x, y, z); this.c.push(r, g, b); this.r.push(h, m); return this.n++; }
  tri(a, b, c) { this.i.push(a, b, c); }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('aRock', new THREE.Float32BufferAttribute(this.r, 2));
    g.setIndex(this.i); g.computeVertexNormals(); g.computeBoundingSphere();
    return g;
  }
}
// rings of the same count, joined; the last one closed to a point
function skin(b, rings, cap = true) {
  for (let k = 0; k < rings.length - 1; k++) { const A = rings[k], B = rings[k + 1], n = A.length;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; b.tri(A[i], B[i], A[j]); b.tri(A[j], B[i], B[j]); } }
  if (cap) { const T = rings.at(-1), n = T.length; for (let i = 1; i < n - 1; i++) b.tri(T[0], T[i + 1], T[i]); }
}
// one broken block: an uneven polygon, chamfered at the top, dark at the foot
function block(b, rnd, x, z, y0, y1, along, deep, ax, az, col, surf, moss, n = 6, topK = .84, tiltAmt = .25, turn = null) {     // turn: a column keeps its corners all the way up
  const rot = turn ?? rnd() * 6.28, loose = turn === null ? 1 : .3, R0 = [], ox = -az, oz = ax;            // o: across the wall; a: along it
  for (let i = 0; i < n; i++) { const a = rot + i / n * 6.283 + (rnd() - .5) * .5 * loose, k = 1 + (rnd() - .5) * .28 * loose; R0.push([Math.cos(a) * along * k, Math.sin(a) * deep * k]); }
  const tx = (rnd() - .5) * tiltAmt, tz = (rnd() - .5) * tiltAmt, H = y1 - y0, ch = Math.min(.42, H * .22);
  const ring = (y, k, sh, tilt) => R0.map(([u, v]) => { const px = (u * ax + v * ox) * k, pz = (u * az + v * oz) * k, yy = y + (tilt ? px * tx + pz * tz : 0);
    return b.v(x + px, yy, z + pz, col.r * sh, col.g * sh, col.b * sh, yy - surf, moss); });
  skin(b, [ring(y0, .97, .5, 0), ring(y0 + H * .4, 1.03, .92, 0), ring(y1 - ch, 1, 1, 1), ring(y1, topK, 1.16, 1)]);
}
// a boulder: a ball with flats knocked off it
const BALL = { 0: null, 1: null, 2: null };
function ball(d) {
  if (BALL[d]) return BALL[d];
  const g = new THREE.IcosahedronGeometry(1, d).attributes.position, key = new Map(), pts = [], idx = [];
  for (let i = 0; i < g.count; i++) { const k = [g.getX(i), g.getY(i), g.getZ(i)].map(v => v.toFixed(3)).join(); if (!key.has(k)) { key.set(k, pts.length); pts.push([g.getX(i), g.getY(i), g.getZ(i)]); } idx.push(key.get(k)); }
  return BALL[d] = { pts, idx };
}
function boulder(b, rnd, x, y, z, rx, ry, rz, col, surf, moss, detail = 1, cuts = 7, cap = 1) {
  const { pts, idx } = ball(detail), P = [], base = b.n;
  for (let i = 0; i < cuts; i++) { const a = rnd() * 6.283, h = rnd() * 1.7 - .7, l = Math.sqrt(Math.max(0, 1 - h * h)) || .3; P.push([Math.cos(a) * l, h, Math.sin(a) * l, .55 + rnd() * .35]); }
  for (const [px, py, pz] of pts) {
    let k = 1; for (const c of P) { const d = px * c[0] + py * c[1] + pz * c[2]; if (d > c[3]) k = Math.min(k, c[3] / d); }
    k = Math.min(cap, k * 1.12); const sh = .62 + .5 * clamp(py * .8 + .5, 0, 1), Y = y + py * k * ry;
    b.v(x + px * k * rx, Y, z + pz * k * rz, col.r * sh, col.g * sh, col.b * sh, Y - surf, moss);
  }
  for (const i of idx) b.i.push(base + i);
}
// a limb between two points: trunks, roots, branches
function limb(b, rnd, p, q, r0, r1, col, n = 6, bend = 0, segs = 1, endCol = null) {
  const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...d) || 1, rings = [];
  V.set(d[0] / l, d[1] / l, d[2] / l); const u = new THREE.Vector3(0, 1, 0); if (Math.abs(V.y) > .9) u.set(1, 0, 0);
  u.cross(V).normalize(); const w = new THREE.Vector3().crossVectors(V, u);
  for (let k = 0; k <= segs; k++) { const f = k / segs, r = mix(r0, r1, f), off = Math.sin(f * 3.14) * bend, ring = [];
    for (let i = 0; i < n; i++) { const a = -i / n * 6.283, ca = Math.cos(a) * r, sa = Math.sin(a) * r, sh = .6 + .5 * (.5 + .5 * (u.y * Math.cos(a) + w.y * Math.sin(a))) + (rnd() - .5) * .14;
      ring.push(b.v(p[0] + d[0] * f + u.x * ca + w.x * sa, p[1] + d[1] * f + u.y * ca + w.y * sa + off, p[2] + d[2] * f + u.z * ca + w.z * sa, col.r * sh, col.g * sh, col.b * sh)); }
    rings.push(ring); }
  skin(b, rings, !endCol);
  if (endCol) { const T = p => p.map(i => b.v(b.p[i * 3], b.p[i * 3 + 1], b.p[i * 3 + 2], endCol.r, endCol.g, endCol.b)); const t = T(rings.at(-1)), o = T(rings[0]).reverse(); for (const r of [t, o]) for (let i = 1; i < n - 1; i++) b.tri(r[0], r[i + 1], r[i]); }
}

// ── trees ──────────────────────────────────────────────────────────────────
const col = h => new THREE.Color(h);
function spruce(rnd, layers = 8) {
  const b = new Buf(); limb(b, rnd, [0, 0, 0], [0, 6.2, 0], .17, .03, col('#6a5344'), 5);
  for (let k = 0; k < layers; k++) {
    const f = k / (layers - 1), y = 1.1 + f * 4.9, r = 1.42 * (1 - f) ** .85 + .2, n = 7, rot = rnd() * 6, ax = (rnd() - .5) * .12;
    const tip = b.v(ax, y + .95, 0, .5, .56, .5), inn = b.v(0, y + .2, 0, .16, .19, .2), ring = [];
    for (let i = 0; i < n * 2; i++) { const a = rot + i / n / 2 * 6.283, out = i % 2 ? .5 : .84 + rnd() * .3, l = i % 2 ? .52 : .95 + rnd() * .2; ring.push(b.v(Math.cos(a) * r * out, y - (i % 2 ? .02 : .34) * (1.2 - f * .6), Math.sin(a) * r * out, l, l, l * .92)); }
    for (let i = 0; i < n * 2; i++) { const j = (i + 1) % (n * 2); b.tri(tip, ring[j], ring[i]); if (layers > 5) b.tri(inn, ring[i], ring[j]); }
  }
  return b.geo();
}
function clump(b, rnd, x, y, z, r, sy, d = 1, lo = .42) {
  const { pts, idx } = ball(d), base = b.n;
  for (const p of pts) { const k = r * (.8 + rnd() * .38), l = lo + (1 - lo) * clamp(p[1] * .6 + .55, 0, 1) * (.85 + rnd() * .3); b.v(x + p[0] * k, y + p[1] * k * sy, z + p[2] * k, l, l, l * .9); }
  for (const i of idx) b.i.push(base + i);
}
function scotsPine(rnd) {                       // bare red trunk, flat crowns, dead stubs
  const b = new Buf(), bark = col('#b5714a'); limb(b, rnd, [0, 0, 0], [.35, 5.4, .1], .2, .1, bark, 6, 0, 2);
  for (let i = 0; i < 4; i++) { const a = rnd() * 6, y = 1.8 + i * .6; limb(b, rnd, [.06 * y, y, 0], [Math.cos(a) * .7, y + .1, Math.sin(a) * .7], .05, .01, bark, 3); }
  for (let i = 0; i < 5; i++) { const a = i * 2.4, r = i ? .95 : 0, y = 4.5 + i * .3; limb(b, rnd, [.3, y - .6, .1], [.3 + Math.cos(a) * r, y, Math.sin(a) * r], .07, .03, bark, 3); clump(b, rnd, .3 + Math.cos(a) * r, y + .1, Math.sin(a) * r, .95 - i * .06, .42, i % 2 ? 0 : 1); }
  return b.geo();
}
function broadleaf(rnd) {
  const b = new Buf(), bark = col('#8d8272'); limb(b, rnd, [0, 0, 0], [.1, 1.7, 0], .22, .15, bark, 6);
  for (let i = 0; i < 7; i++) { const a = i * 2.4, r = i ? .8 + (i % 2) * .35 : 0, y = i ? 2.2 + (i % 3) * .75 : 3.6; limb(b, rnd, [.1, 1.5, 0], [Math.cos(a) * r, y, Math.sin(a) * r], .11, .04, bark, 3); clump(b, rnd, Math.cos(a) * r, y + .2, Math.sin(a) * r, .82 + rnd() * .3, .8, i % 2 ? 0 : 1); }
  return b.geo();
}
function snag(rnd) {
  const b = new Buf(), c = col('#c4bcae'); limb(b, rnd, [0, 0, 0], [.3, 5, 0], .24, .07, c, 6, .1, 3);
  for (let i = 0; i < 6; i++) { const a = i * 2.1, y = 1.8 + i * .5, l = 1.1 - i * .1; limb(b, rnd, [.06 * y, y, 0], [Math.cos(a) * l, y + .5, Math.sin(a) * l], .07, .015, c, 4); }
  return b.geo();
}
function fern(rnd, n = 9) {
  const b = new Buf();
  for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rnd() * .5, l = .75 + rnd() * .4, ca = Math.cos(a), sa = Math.sin(a), P = [];
    for (const [f, w, y, sh] of [[.08, .03, .05, .35], [.42, .17, .52, .75], [.78, .12, .6, 1], [1.12, .01, .34, 1.15]]) { const x = ca * l * f, z = sa * l * f; P.push(b.v(x - sa * w, y * l, z + ca * w, sh, sh, sh * .8), b.v(x + sa * w, y * l, z - ca * w, sh, sh, sh * .8)); }
    for (let k = 0; k < 3; k++) { const q = k * 2; b.tri(P[q], P[q + 1], P[q + 2]); b.tri(P[q + 1], P[q + 3], P[q + 2]); } }
  return b.geo();
}
function scrub(rnd) { const b = new Buf(); clump(b, rnd, 0, .3, 0, .62, .75); clump(b, rnd, .55, .22, .2, .42, .8, 0); clump(b, rnd, -.45, .22, -.2, .46, .7, 0); return b.geo(); }

// ── materials ──────────────────────────────────────────────────────────────
// Rock detail is per pixel, in the world, so a block of thirty triangles still has grain,
// cracks, lichen and a wet foot. A phone keeps the wet foot and the moss and nothing else.
function rockShader(mat, phone) {
  mat.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aRock; varying vec2 vRk; varying vec3 vW;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRk = aRock; vW = (modelMatrix * vec4(position, 1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vRk; varying vec3 vW; float rkH = 0., rkWet = 0.; vec3 rkT = vec3(0.);
float rh(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float rn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(rh(i), rh(i+vec2(1,0)), f.x), mix(rh(i+vec2(0,1)), rh(i+vec2(1,1)), f.x), f.y); }
vec3 joints(vec2 p){ vec2 g = floor(p), f = p - g; float a = 9., b = 9., id = 0.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(float(x), float(y)), c = o + vec2(rh(g + o), rh(g + o + 57.)) * .85 - f; float d = max(abs(c.x) + abs(c.y) * .35, abs(c.y) + abs(c.x) * .2);
    if (d < a) { b = a; a = d; id = rh(g + o + 13.); } else if (d < b) b = d; }
  return vec3(b - a, id, a); }`)
      .replace('#include <color_fragment>', phone ? `#include <color_fragment>
float up = normalize(cross(dFdx(vW), dFdy(vW))).y;
float g0 = rn(vW.xz * .7 + vW.y * .6);
diffuseColor.rgb *= .7 + .6 * g0;
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.075,.13,.03), smoothstep(.62,.86, up + (g0 - .5) * .5) * vRk.y);
rkWet = 1. - smoothstep(.3, 1.9, vRk.x + (g0 - .5) * 1.6); diffuseColor.rgb *= 1. - .72 * rkWet;` : `#include <color_fragment>
vec3 gN = normalize(cross(dFdx(vW), dFdy(vW)));
float up = gN.y, far = smoothstep(18., 75., length(vViewPosition));
vec2 q = abs(up) > .66 ? vW.xz : vec2(vW.x * .8 + vW.z, vW.y);
float n1 = rn(q * .55 + 3.), n2 = rn(q * 2.3), n3 = rn(q * 9.), n4 = rn(q * 27.);
// joints: the stone is split into rough blocks, each its own tone, and some of those are split again
vec3 J = joints(q * vec2(.42,.62) + (n2 - .5) * .12), J2 = joints(q * vec2(1.5,2.1) + 31. + (n3 - .5) * .1);
float crack = (1. - smoothstep(.004,.032, J.x)) * smoothstep(.42,.66, n1 + (J.y - .5) * .3) + (1. - smoothstep(.01,.06, J2.x)) * smoothstep(.55,.8, J.y) * .45;
crack = min(crack, 1.) * (1. - far * .6);
float bedd = rn(vec2(q.x * .12, q.y * 3.1 + n1 * 1.6));                                   // thin beds, faint
diffuseColor.rgb *= (.72 + .62 * J.y) * (.88 + .3 * J2.y) * (.62 + .42 * n1 + .3 * n2) * (.82 + .3 * bedd) * mix(.72 + .4 * n3 + .22 * n4, 1.03, far);
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.35,.93,.62), smoothstep(.55,.8, rn(q * .31 + 17.)) * .75);   // iron
float drip = smoothstep(.52,.78, rn(vec2(q.x * 1.5, q.y * .1 + 5.))) * (1. - smoothstep(.2,.6,up));
diffuseColor.rgb *= 1. - .5 * drip;
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.47,.49,.40), smoothstep(.6,.78, rn(q * 6.4 + 40.)) * smoothstep(.5,.75, rn(q * .8 + 7.)) * smoothstep(.35,.6,n4) * (1. - far) * .4);   // lichen
diffuseColor.rgb *= 1. - .7 * crack;
float moss = smoothstep(.42,.8, up + (n2 - .5) * .7 + (n1 - .5) * .5) * smoothstep(0.,.35, vRk.y + n1 * .5 - .25);
moss = max(moss, drip * smoothstep(.55,1.,vRk.y) * smoothstep(.4,.62,n2) * .8);
vec3 mossC = mix(vec3(.022,.05,.014), vec3(.19,.24,.045), clamp(n3 * .7 + n2 * .5 + n4 * .5 - .45, 0., 1.)) * (.7 + .5 * n1);
diffuseColor.rgb = mix(diffuseColor.rgb, mossC, moss);
rkWet = 1. - smoothstep(.4, 2.1, vRk.x + (n1 - .5) * 2.2 + (n2 - .5) * .8);
diffuseColor.rgb *= 1. - .66 * rkWet;
rkH = (n2 * .14 + n3 * .045 * (1. - rkWet * .6) + n1 * .1) * (1. - far); rkT = (vec3(J.y, J2.y, fract(J.y * 7.3)) - .5) * vec3(.75,.7,.3) * (1. - far * .5) * (1. - moss);   // each joint faces its own way`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .42, rkWet * .85);')
      .replace('#include <normal_fragment_maps>', phone ? '#include <normal_fragment_maps>' : `#include <normal_fragment_maps>
{ vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px); float dt = dot(px, r1);
  vec2 dh = vec2(dFdx(rkH), dFdy(rkH)); vec3 gr = sign(dt) * (dh.x * r1 + dh.y * r2); normal = normalize(normalize(abs(dt) * normal - gr * .8) + rkT); }`);
  };
  return mat;
}
const rockMat = phone => rockShader(new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .93, envMapIntensity: .16 }), phone);

// leaves: they move a little, and the side away from the sun glows
function leafMat(phone, time, sway) {
  const grain = sway ? '.55 + .85 * lh(floor(vL * 7.))' : '.7 + .22 * sin((vL.y * 1.7 + vL.x) * 23. + 3. * sin(vL.z * 2.1)) + .3 * lh(floor(vL * 23.))';
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .85, envMapIntensity: .3, side: THREE.DoubleSide, shadowSide: THREE.BackSide });       // both sides, and a trunk shades itself in stripes
  if (!phone) m.onBeforeCompile = sh => {
    sh.uniforms.uT = time;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT; varying vec3 vL;').replace('#include <begin_vertex>', `#include <begin_vertex>
vec3 wp = (modelMatrix * vec4(position, 1.)).xyz;
#ifdef USE_INSTANCING
  wp = (instanceMatrix * vec4(position, 1.)).xyz; 
  float bend = position.y * position.y * ${sway.toFixed(4)};
  transformed.x += bend * (sin(uT * 1.3 + wp.x * .4 + wp.z * .3) + .5 * sin(uT * 3.1 + wp.z)); transformed.z += bend * .7 * sin(uT * 1.7 + wp.z * .5);
#endif
vL = wp;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vL; float lh(vec3 p){ p = fract(p * vec3(.1031,.1137,.1379)); p += dot(p, p.yzx + 19.19); return fract((p.x + p.y) * p.z); }`)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(' + grain + ', .95, smoothstep(12., 48., length(vViewPosition)));');
  };
  return m;
}

// ── building it ────────────────────────────────────────────────────────────
let kept = {};                          // the walls are the same every race: build once per tier
export function buildGorge(view, add, R) {
  const phone = view.phone, key = phone ? 'p' : 'd', time = view.fallTime;
  const K = kept[key] || (kept[key] = shape(R, phone));
  const rock = rockMat(phone), shade = !phone, near = phone ? -70 : -42, far = phone ? 150 : 160;   // a reach is drawn while any of it can be seen
  const put = (g, mat, s, cast) => { const m = add(new THREE.Mesh(g, mat)); m.castShadow = cast && shade; m.receiveShadow = shade; view.banks.push({ m, s, near, far }); return m; };
  const wood = leafMat(phone, time, 0);
  for (const { s, g } of K.rock) put(g, rock, s, true);
  for (const { s, g } of K.wood) put(g, wood, s, true);
  for (const kind of K.plants) {
    const mat = leafMat(phone, time, kind.sway);
    for (const { s, list } of kind.sets) {
      const m = add(new THREE.InstancedMesh(kind.geo, mat, list.length));
      list.forEach((t, i) => { m.setMatrixAt(i, M.compose(V.set(t[0], t[1], t[2]), Q.setFromEuler(E.set(t[7] || 0, t[5], t[8] || 0)), S.set(t[3], t[4], t[3]))); m.setColorAt(i, C.set(t[6])); });
      m.castShadow = shade && kind.cast; m.receiveShadow = shade; view.banks.push({ m, s, near, far });
    }
  }
  // the boulders in the river are this run's own, and exactly as big as what a tube hits
  const b = new Buf(), rnd = R.mulberry(77);
  for (const k of view.sim.rocks) boulder(b, rnd, k.x, k.y, k.z, k.r * 1.05, k.r * 1.02, k.r * 1.05, C.set('#7b7468').multiplyScalar(.75 + (k.spin % 1) * .4), R.surfY(k.s), .35, phone ? 1 : 2, 8);
  if (b.n) { const m = add(new THREE.Mesh(b.geo(), rock)); m.castShadow = m.receiveShadow = shade; }
  view.sideFalls = K.falls.map(({ s, x, w }) => ({ s, x, w }));
  if (K.fallGeo) { const m = add(new THREE.Mesh(K.fallGeo, fallSheet(time))); m.renderOrder = 2; }
  add(new THREE.Mesh(K.ridge, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }))).renderOrder = 7;
  air(view, add, R, K, time, phone);
}

function shape(R, phone) {
  const CHUNK = phone ? 126 : 62, rnd = R.mulberry(1907), rocks = new Map(), woods = new Map(), END = R.LENGTH + R.RUNOUT + 24;
  const chunk = (map, s) => { const k = Math.floor(s / CHUNK); if (!map.has(k)) map.set(k, new Buf()); return map.get(k); };
  const X = (s, side, d) => R.cx(s) + side * (R.halfW(s) + d), G = (s, side, d) => R.ground(X(s, side, d), -s);
  const clear = s => R.surfY(s - 11) + 6.2;                     // nothing hangs lower than this over the water
  const falls = FALLS.map(([s, side, w]) => ({ s, side, w, x: R.cx(s) + side * (R.halfW(s) - .3) }));
  const tops = [], lips = [];
  const face = (s, side, y, d0) => { let d = d0; while (d < 12 && G(s, side, d) < y) d += .25; return d; };
  const FOOT = [1.6, 4.4, 7.9], TOP = [3.1, 6.4, 10.6], wide = phone ? 1.9 : 1;

  // the walls: three tiers a side, each a row of broken stacks
  for (const side of [-1, 1]) for (let tier = 0; tier < 3; tier++) {
    for (let s = -26; s < END;) {
      const P = placeAt(s + (rnd() - .5) * 14), w = P.w * wide * (.65 + rnd() * .75) * (1 + tier * .16); s += w * .5;
      const fall = falls.find(f => f.side === side && Math.abs(f.s - s) < f.w * .5 + w * .4), b = chunk(rocks, s);
      const surf = R.surfY(s), l = 1 / Math.hypot(R.dcx(s), 1), ax = R.dcx(s) * l, az = -l;
      const y0 = G(s, side, FOOT[tier]) - .9, rim = G(s, side, TOP[tier]);
      let yt = rim + (rnd() * 1.5 - .75) * (tier ? 1.3 : .8);
      const crown = tier === 2 && P.crown && !fall ? P.crown * Math.max(0, R.mulberry((s / 7 | 0) * 13 + side)() * 1.5 - .4) * (.7 + rnd() * .5) * (side > 0 ? .45 : 1) : 0; yt += crown;     // the sun side stays lower, or nothing below is ever lit
      const lit = 1.15 + rnd() * .75; C2.set(P.a).lerp(C.set(P.b), rnd()).multiplyScalar(lit * (fall ? .55 : 1));
      const basalt = P.h > 4, n = basalt ? 6 : 5 + (rnd() * 3 | 0), turn = basalt ? rnd() * 6.28 : null, lean = rnd();
      let y = y0, dLast = FOOT[tier] + 1;
      while (y < yt - .3) {
        let h = P.h * (.55 + rnd() * .9) * (phone ? 1.6 : 1); if (yt - y - h < P.h * .45) h = yt - y;
        const mid = y + h * .6; let d;
        if (tier === 0) d = face(s, side, Math.min(mid, rim - .2), 1.55) - .32 + rnd() * .5;           // what a tuber can reach: on the face
        else d = mix(FOOT[tier], face(s, side, Math.min(mid, rim - .1), FOOT[tier]), basalt ? .15 : .45) + (basalt ? (lean - .5) * 1.7 + rnd() * .15 : (rnd() - .5) * .95);
        if (fall) d += 1.1;
        const hang = clamp((y - clear(s)) / 4, 0, 1); if (!fall) d -= P.lean * hang * (.35 + (basalt ? lean : rnd()) * .9) * (tier === 2 ? .8 : 1);
        if (y > rim) d += (y - rim) * .16 + .4;
        const deep = 1.15 + rnd() * .7 + (tier ? .5 : 0), x = X(s, side, d + deep * .82);
        C.copy(C2).multiplyScalar(.82 + rnd() * .36);
        block(b, rnd, x, -s, y - .12, y + h, w * .62, deep, ax, az, C, surf, P.moss, n, basalt ? .93 : .84, basalt ? .16 : .3, turn);
        y += h; dLast = d;
      }
      if (!fall) { tops.push({ s, side, d: dLast + 1, y: yt, tier, P, w }); if (tier < 2 && rnd() < .5) lips.push({ s, side, d: dLast - .05, y: yt - .15, P }); }
      s += w * .5;
    }
  }
  // talus: what has come down, along the foot of the wall and never out in the water
  for (const side of [-1, 1]) for (let s = -22; s < END; s += phone ? 2.4 : .95) {
    if (falls.some(f => f.side === side && Math.abs(f.s - s) < f.w * .5)) continue;
    const P = placeAt(s), big = rnd() < .16, r = big ? .8 + rnd() * .75 : .16 + rnd() * rnd() * .8, d = Math.max(.15 + r * 1.35, .5 + rnd() * 1.5);
    C.set(P.a).lerp(C2.set(P.b), rnd()).multiplyScalar(1 + rnd() * .6);
    boulder(chunk(rocks, s), rnd, X(s, side, d), G(s, side, d) + r * .18, -s, r * (1 + rnd() * .4), r * (.7 + rnd() * .3), r * (1 + rnd() * .4), C, R.surfY(s), P.moss, big && !phone ? 1 : r < .4 ? 0 : 1, 7);
  }

  // four things to remember the place by, all well over your head
  const rockAt = (s, u, y, rx, ry, rz, c, moss, d = 2) => boulder(chunk(rocks, s), rnd, R.cx(s) + u, y, -s, rx, ry, rz, C.set(c).multiplyScalar(1.4), R.surfY(s), moss, phone ? 1 : d, 11);
  { // the narrows: walls that nearly meet, and the stone that fell between them
    const s = 97, hw = R.halfW(s), y = clear(s) + 3.6;
    rockAt(s, .6, y + .7, 5.2, 3.3, 4.6, '#7c6a5c', .8);
    for (const [ds, u, yy, r] of [[-1, -hw + .8, .2, 4], [1.5, hw - .4, .6, 4.2], [-5, -hw - .8, 1.6, 3.6], [6, hw + .6, 1.2, 3.8], [5, -hw - .6, 2.4, 3.4], [-6, hw + 1, 2.2, 3.4]]) rockAt(s + ds, u, y + yy, r, r * .8, r * 1.15, ds > 0 ? '#6a5b52' : '#86705c', .6);
  }
  const span = (s0, rise, thick, deep, c, moss, wBlock) => {              // a bridge of hanging columns
    const hw = R.halfW(s0) + 5, base = clear(s0) - 1.2, l = 1 / Math.hypot(R.dcx(s0), 1), ax = -l, az = -R.dcx(s0) * l;
    for (let row = 0; row < (phone ? 2 : 3); row++) for (let u = -hw; u <= hw;) {
      const w = wBlock * wide * (.7 + rnd() * .7), k = clamp(u / hw, -1, 1), arc = Math.sqrt(Math.max(0, 1 - k * k)), dz = (row - (phone ? .5 : 1)) * deep * .62;
      const lo = Math.abs(u) < R.halfW(s0) + 1 ? Math.max(clear(s0) + .2, base + rise * arc) : base + rise * arc - 2, y0 = lo + rnd() * rnd() * 3, y1 = base + rise + thick + (rnd() - .5) * 1.5 - k * k * 1.4;
      C.set(c).multiplyScalar(1 + rnd() * .8);
      const x = R.cx(s0) + u * l + dz * R.dcx(s0) * l, z = -s0 - dz * l + u * R.dcx(s0) * l * 0;
      block(chunk(rocks, s0), rnd, x, z, y0, mix(y0, y1, .55), w * .62, deep * .42, 1, 0, C, R.surfY(s0), moss, 6, .97, .1);
      block(chunk(rocks, s0), rnd, x + (rnd() - .5) * .4, z + (rnd() - .5) * .5, mix(y0, y1, .5), y1, w * .66, deep * .45, 1, 0, C, R.surfY(s0), moss, 6, .84, .3);
      if (Math.abs(k) < .9 && rnd() < .5) tops.push({ s: s0 + dz, side: Math.sign(u) || 1, d: Math.abs(u) - R.halfW(s0 + dz), y: y1, tier: 3, P: placeAt(s0), w });
      if (row === 0 && rnd() < .7) lips.push({ s: s0 + dz - deep * .5, side: Math.sign(u) || 1, d: Math.abs(u) - R.halfW(s0 + dz), y: y1 - 1, P: placeAt(s0), over: 1 });
      u += w;
    }
  };
  span(470, 4.4, 3, 6, '#6d717c', .5, 1.7);
  span(186, 4, 2.2, 4, '#9a856c', .5, 2.8);

  // ── wood: fallen trunks, roots, vines ──
  const bark = ['#86735f', '#988571', '#6f6355'], cut = col('#c79a63');
  const log = (s0, p, q, r, stubs = 4) => {
    const b = chunk(woods, s0), c = col(bark[rnd() * 3 | 0]); limb(b, rnd, p, q, r, r * .62, c, phone ? 5 : 8, r * .5, phone ? 1 : 4, cut);
    for (let i = 0; i < stubs; i++) { const f = .2 + rnd() * .7, o = [0, 1, 2].map(k => mix(p[k], q[k], f)); o[1] += r * .4; limb(b, rnd, o, [o[0] + (rnd() - .5) * 2, o[1] + .5 + rnd() * 1.3, o[2] + (rnd() - .5) * 2], r * .28, r * .06, c, 4); }
  };
  for (let s = 20; s < END - 20; s += phone ? 26 : 9) { // drift timber: thrown up along the bank and leaning on the ledges
    const ss = s + rnd() * 6, side = rnd() < .5 ? -1 : 1, up = rnd() < .5, r = .2 + rnd() * .26;
    if (falls.some(f => f.side === side && Math.abs(f.s - ss) < 9)) continue;
    const e = ss + (up ? 1 + rnd() * 3 : 4 + rnd() * 5), d0 = .9 + r, d1 = up ? 3.3 + rnd() : 1.2 + rnd() * .5;
    log(ss, [X(ss, side, d0), G(ss, side, d0) + r * .6, -ss], [X(e, side, d1), G(e, side, d1) + (up ? 1.6 : .7) + r, -e], r, 3);
  }
  { // the forest bend's bridge: a giant that came down right across, roots and all
    for (const [s, ds, lift, r, dir] of [[330, 5, .9, 1.05, 1], [322, -4, 2.6, .5, -1], [168, 5, 1.2, .55, 1]]) {
      const hw = R.halfW(s) + 4.2, y = clear(s) + lift + r, p = [R.cx(s) - dir * hw, y + 1.4, -s], q = [R.cx(s) + dir * hw, y + .1, -(s + ds)];
      log(s, p, q, r, 7);
      const b = chunk(woods, s), c = col('#54443a');
      for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283, l = r * (1.7 + rnd() * 1.2); limb(b, rnd, [p[0] + dir * .5, p[1], p[2]], [p[0] - dir * (.2 + rnd()), p[1] + Math.sin(a) * l, p[2] + Math.cos(a) * l], r * .34, .05, c, 4, rnd() * .4, 2); }
      for (let i = 0; i < (phone ? 4 : 12); i++) { const f = .12 + rnd() * .76; lips.push({ s: s + ds * f, side: 1, abs: [mix(p[0], q[0], f), mix(p[1], q[1], f) - r * .3 + Math.sin(f * 3.14) * r * .5, mix(p[2], q[2], f)], P: PLACES[4], over: 1 }); tops.push({ s: s + ds * f, abs: [mix(p[0], q[0], f), mix(p[1], q[1], f) + r * .7, mix(p[2], q[2], f)], tier: 4, P: PLACES[4], w: 1 }); }
    }
  }
  for (const L of lips) { // vines and roots hanging off every lip that has moss to hold them
    if (rnd() > (L.over ? .9 : L.P.moss * .75) * (phone ? .45 : 1)) continue;
    const b = chunk(woods, L.s), [x, y, z] = L.abs || [X(L.s, L.side, L.d), L.y, -L.s], low = L.over || L.d < 1.8 ? clear(L.s) - .9 : R.surfY(L.s) + 2;
    for (let k = 0; k < (phone ? 1 : 2 + rnd() * 2 | 0); k++) {
      const len = Math.min(y - low, .8 + rnd() * rnd() * 4.5); if (len < .5) continue;
      const ox = (rnd() - .5) * .5, oz = (rnd() - .5) * 1.6, a = rnd() * 3.14, wv = .05 + rnd() * .06, n = Math.ceil(len / .42), g = C.set(rnd() < .3 ? '#7f9a35' : '#4c7431'); let A = null;
      for (let i = 0; i <= n; i++) { const f = i / n, yy = y - f * len, sw = Math.sin(i * 1.3 + ox * 9) * .07, sh = .5 + .8 * f, w = wv * (i % 2 ? 3.2 : .8) * (1.1 - f * .5);
        const B = [b.v(x + ox + sw - Math.cos(a) * w, yy, z + oz - Math.sin(a) * w, g.r * sh, g.g * sh, g.b * sh), b.v(x + ox + sw + Math.cos(a) * w, yy, z + oz + Math.sin(a) * w, g.r * sh, g.g * sh, g.b * sh)];
        if (A) { b.tri(A[0], A[1], B[0]); b.tri(A[1], B[1], B[0]); } A = B; }
    }
  }

  // ── plants: a kind per silhouette, thick where the place is thick ──
  const sp = [], pi = [], br = [], sn = [], fe = [], sc = [], T = phone ? .4 : 1;
  const conifer = ['#2b6148', '#3a7748', '#26574a', '#54824a'], leaf = ['#6f9a35', '#8fae3c', '#4f8438', '#c2a53a'], ferns = ['#5f9a35', '#7fb443', '#48803a'];
  const pick = a => a[rnd() * a.length | 0];
  const tree = (x, y, z, k, P) => {
    const r = rnd();
    if (r < .06 && !phone) sn.push([x, y - .2, z, k * .95, k, rnd() * 6, '#ffffff', (rnd() - .5) * .3, (rnd() - .5) * .3]);
    else if (r < .06 + P.leafy * .75) br.push([x, y - .2, z, k * .95, k * (.9 + rnd() * .4), rnd() * 6, pick(leaf)]);
    else if (r > .8 && k > .7 && !phone) pi.push([x, y - .2, z, k * .9, k, rnd() * 6, pick(['#ffffff'])]);
    else sp.push([x, y - .2, z, k * (.8 + rnd() * .3), k * (.95 + rnd() * .45), rnd() * 6, pick(conifer)]);
  };
  for (const t of tops) {
    const [x, y, z] = t.abs || [X(t.s, t.side, t.d), t.y, -t.s], P = t.P;
    if (t.tier === 4) { fe.push([x, y - .05, z, .6 + rnd() * .4, .7, rnd() * 6, pick(ferns)]); continue; }
    if (rnd() < [.22, .5, .55, .35][t.tier] * P.trees * T) tree(x, y, z, (t.tier === 0 ? .36 : t.tier === 3 ? .6 : .62) + rnd() * [.22, .5, .7, .3][t.tier], P);
    else if (rnd() < .55 * T) sc.push([x, y - .05, z, .6 + rnd() * .7, .6 + rnd() * .6, rnd() * 6, pick(['#56803a', '#7d9440', '#3f6a39'])]);
    if (rnd() < (.3 + P.moss * .7) * T && t.tier < 2) for (let i = 0; i < 1 + rnd() * 1.4 - .4; i++) fe.push([x - (t.side || 0) * (.5 + rnd() * .5), y - .05, z + (rnd() - .5) * t.w, .55 + rnd() * .6, .6 + rnd() * .5, rnd() * 6, pick(ferns)]);
  }
  for (const side of [-1, 1]) for (let s = -26; s < END; s += phone ? 1.6 : .62) {
    const P = placeAt(s), f = rnd();
    if (rnd() < .5 * P.trees) { const d = 11.5 + rnd() * rnd() * 22, k = .85 + rnd() * .95 + (d > 18 ? .3 : 0); tree(X(s, side, d), G(s, side, d), -s, k, P); }
    if (f < .28 + P.moss * .35) { const d = 1.05 + rnd() * .8; fe.push([X(s, side, d), G(s, side, d) - .05, -s, .4 + rnd() * .5, .4 + rnd() * .5, rnd() * 6, pick(ferns)]); }
    if (f > .84) { const d = 3.4 + rnd() * .8; sc.push([X(s, side, d), G(s, side, d) + .3, -s, .5 + rnd() * .6, .5 + rnd() * .5, rnd() * 6, pick(['#56803a', '#7d9440'])]); }
  }
  const sets = list => { const m = new Map(); for (const t of list) { const k = Math.floor(-t[2] / CHUNK); if (!m.has(k)) m.set(k, []); m.get(k).push(t); } return [...m].map(([k, list]) => ({ s: (k + .5) * CHUNK, list })); };
  const plants = [
    { geo: spruce(rnd, phone ? 5 : 7), sets: sets(sp), sway: .0035, cast: 1 }, { geo: tint(scotsPine(rnd), '#4a7a48'), sets: sets(pi), sway: .0035, cast: 1 },
    { geo: broadleaf(rnd), sets: sets(br), sway: .006, cast: 1 }, { geo: snag(rnd), sets: sets(sn), sway: .001, cast: 1 },
    { geo: fern(rnd, phone ? 6 : 8), sets: sets(fe), sway: .1, cast: 0 }, { geo: scrub(rnd), sets: sets(sc), sway: .02, cast: 0 },
  ].filter(k => k.sets.length);
  const done = map => [...map].map(([k, b]) => ({ s: (k + .5) * CHUNK, g: b.geo() }));
  return { rock: done(rocks), wood: done(woods), plants, falls, fallGeo: fallGeo(R, falls, X, G), ridge: ridges(R) };
}
// a trunk keeps its own colour and the needles take one: for trees that are not tinted whole
function tint(g, c) { const a = g.attributes.color; C.set(c); for (let i = 0; i < a.count; i++) if (Math.abs(a.getX(i) - a.getY(i)) < .02) a.setXYZ(i, a.getX(i) * C.r, a.getY(i) * C.g, a.getZ(i) * C.b); return g; }

// the drawn ground is the collider's own grid; only its colour is ours
export function gorgeGround(mat, geo, G, R, colr, phone) {
  const rk = new Float32Array(G.dist.length * 2);
  for (let i = 0; i < G.dist.length; i++) {
    const d = G.dist[i], s = -G.pos[i * 3 + 2], h = G.pos[i * 3 + 1] - R.surfY(s), P = placeAt(s);
    if (d < -.6) C.set('#4d5648'); else if (d > 11) C.set('#2f4a2a'); else C.set(P.b).lerp(C2.set(P.a), .35).multiplyScalar(d < 1.7 ? 1.1 : 1);
    C.toArray(colr, i * 3); rk[i * 2] = h; rk[i * 2 + 1] = d > 1.4 ? 1 : .15;
  }
  geo.setAttribute('aRock', new THREE.BufferAttribute(rk, 2));
  mat.envMapIntensity = .16; rockShader(mat, phone);
}

// water off the rim: it runs down a ledge, leaves the lip, and falls free to the next
function fallGeo(R, falls, X, G) {
  const pos = [], uv = [], ix = []; let base = 0;
  for (const { s, side, w } of falls) {
    let d = 13, y = G(s, side, d) + .5, vy = 0; const path = [[d, y]], surf = R.surfY(s), dt = .05;
    for (let i = 0; i < 400 && y > surf - .3; i++) { const vd = 3.4; d -= vd * dt; vy -= 9.8 * dt; y += vy * dt; const g = d > 1 ? G(s, side, d + .6) + .5 : -1e9; if (y < g) { y = g; vy = 0; } if (d < .2) d = .2; if (i % 2 === 0) path.push([d, y]); }
    const n = path.length;
    for (const layer of [0, 1]) { path.forEach(([d, y], i) => { const f = i / (n - 1), ww = w * (.75 + .5 * f) * (layer ? .55 : 1);
      for (let c = 0; c <= 6; c++) { const u = c / 6 - .5; pos.push(X(s, side, d) - side * (layer * .35 + (1 - 4 * u * u) * .3), y + layer * .1, -s + u * ww); uv.push(u * ww + layer * 7.3, f * n * .32, c / 6, f); } });
      for (let i = 0; i < n - 1; i++) for (let c = 0; c < 6; c++) { const a = base + i * 7 + c; ix.push(a, a + 1, a + 7, a + 1, a + 8, a + 7); } base += n * 7; }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aF', new THREE.Float32BufferAttribute(uv, 4)); g.setIndex(ix); return g;
}
const fallSheet = time => new THREE.ShaderMaterial({ uniforms: { uTime: time }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  vertexShader: 'attribute vec4 aF; varying vec4 vF; varying float vD; void main(){ vF = aF; vec4 m = modelViewMatrix * vec4(position,1.); vD = -m.z; gl_Position = projectionMatrix * m; }',
  fragmentShader: `uniform float uTime; varying vec4 vF; varying float vD;
float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
void main(){
  float a = n(vec2(vF.x * 4. + .5 * sin(vF.y * .8), vF.y * 1.5 - uTime * 5.2)), b = n(vec2(vF.x * 1.3, vF.y * .8 - uTime * 3.6)), k = n(vec2(vF.x * 11., vF.y * 3. - uTime * 9.)), e = min(vF.z, 1. - vF.z) * 2.;
  float body = smoothstep(.0,.55, e + (a - .5) * .7), strand = smoothstep(.2,.8, a * .5 + b * .42 + k * .2);
  vec3 c = mix(vec3(.34,.56,.66), vec3(.93,.98,1.), strand);
  float far = smoothstep(50., 160., vD);
  gl_FragColor = vec4(mix(c, vec3(.70,.83,.88), far * .7), body * (.62 + .38 * strand) * smoothstep(0.,.05,vF.w));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });

// behind the rim: two ridges of forest going blue, so the sky meets trees and not a straight edge
function ridges(R) {
  const b = new Buf(), rnd = R.mulberry(5);
  for (const [off, lift, tall, c0, c1] of [[96, 14, 30, '#86aebf', '#a8cad6'], [58, 6, 17, '#567f88', '#93b8c4']]) for (const side of [-1, 1]) {
    const A = C.set(c0).clone(), B = C2.set(c1).clone(); let last = null;
    for (let s = -60; s < R.LENGTH + 260; s += 2.1) {
      const q = clamp(s, 0, R.LENGTH + 40), surf = R.surfY(q), e = s > R.LENGTH + 60 ? (s - R.LENGTH - 60) / 200 : 0, u = side * off * (1 - e) , h = lift + tall * (.5 + .3 * Math.sin(s * .043 + off + side) + .2 * Math.sin(s * .11 + side * 2)) + (rnd() < .5 ? 2.6 : .3) * (off < 60 ? 1 : 1.5) * rnd();
      const x = R.cx(q) + u + 7 * Math.sin(s * .05 + off), v = [b.v(x, surf - 22, -s, B.r, B.g, B.b), b.v(x, surf + h * .55, -s, mix(A.r, B.r, .4), mix(A.g, B.g, .4), mix(A.b, B.b, .4)), b.v(x, surf + h, -s, A.r, A.g, A.b)];
      if (last) for (let k = 0; k < 2; k++) { b.tri(last[k], v[k], last[k + 1]); b.tri(v[k], v[k + 1], last[k + 1]); if (side) { b.tri(last[k], last[k + 1], v[k]); b.tri(v[k], last[k + 1], v[k + 1]); } }
      last = v;
    }
  }
  return b.geo();
}

// ── air: shafts of sun through the trees, mist lying in the deep places ────
function air(view, add, R, K, time, phone) {
  const rnd = R.mulberry(31), pos = [], uv = [], ix = []; let n = 0;
  const quad = (p, a, b, f) => { for (const [u, v] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) { pos.push(p[0] + a[0] * u + b[0] * v, p[1] + a[1] * u + b[1] * v, p[2] + a[2] * u + b[2] * v); uv.push(u, v, f); } ix.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); n += 4; };
  const sun = view.sunDir;
  if (!phone) for (const [s0, s1, k] of [[70, 128, 7], [290, 384, 13], [428, 530, 9]]) for (let i = 0; i < k; i++) { const s = mix(s0, s1, (i + rnd() * .8) / k), w = .5 + rnd() * 1.5, side = new THREE.Vector3(1, 0, 0).addScaledVector(sun, -sun.x).normalize();
    const u = (rnd() * 1.7 - 1) * R.halfW(s); quad([R.cx(s) + u, R.surfY(s) + .2, -s], [side.x * w, side.y * w, side.z * w], [sun.x * 26, sun.y * 26, sun.z * 26], .5 + rnd() * .5); }
  if (n) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(uv, 3)); g.setIndex(ix);
    const m = add(new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uTime: time }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: 'attribute vec3 aS; varying vec3 v; varying float vD; void main(){ v = aS; vec4 m = modelViewMatrix * vec4(position,1.); vD = -m.z; gl_Position = projectionMatrix * m; }',
      fragmentShader: `uniform float uTime; varying vec3 v; varying float vD; void main(){
        float e = 1. - v.x * v.x, a = e * e * (.75 + .25 * sin(v.x * 9. + v.z * 40. + uTime * .3)) * smoothstep(0.,.12,v.y) * (1. - smoothstep(.45,1.,v.y));
        gl_FragColor = vec4(vec3(1.,.86,.58) * a * v.z * .3 * smoothstep(9., 24., vD) * (1. - smoothstep(75., 130., vD)), 1.);
      }` }))); m.renderOrder = 4;
  }
  // mist hugs the walls and the far reach; it thins out before it can come between you and the river
  const list = [];
  for (const [d, h] of R.DROPS) for (let i = 0; i < (phone ? 2 : 3 + h); i++) list.push([d + 4 + rnd() * 9, (rnd() < .5 ? -1 : 1) * (.7 + rnd() * .5), 1 + rnd() * h * .7, 3 + rnd() * 3.5, .5]);
  for (const f of K.falls) for (let i = 0; i < (phone ? 1 : 3); i++) list.push([f.s + (rnd() - .5) * 5, f.side * (.95 + rnd() * .2), 1 + rnd() * 2, 2.5 + rnd() * 2.5, .75]);
  if (!phone) for (const [s0, s1, k] of [[300, 384, 10], [430, 535, 11], [85, 130, 6]]) for (let i = 0; i < k; i++) list.push([mix(s0, s1, rnd()), (rnd() < .5 ? -1 : 1) * (.95 + rnd() * .5), 1.5 + rnd() * 6, 5 + rnd() * 5, .33]);
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 2, 1, 3, 2]);
  const at = [], sz = []; for (const [s, u, y, r, a] of list) { at.push(R.cx(s) + u * R.halfW(s), R.surfY(s) + y, -s); sz.push(r, a, rnd() * 9); }
  g.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(at), 3)); g.setAttribute('aSz', new THREE.InstancedBufferAttribute(new Float32Array(sz), 3)); g.instanceCount = list.length;
  const m = add(new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uTime: time }, transparent: true, depthWrite: false,
    vertexShader: 'attribute vec3 aAt, aSz; varying vec2 q; varying float vD, vA, vP; uniform float uTime; void main(){ q = position.xy; vA = aSz.y; vP = aSz.z; vec4 m = modelViewMatrix * vec4(aAt + vec3(sin(uTime * .2 + aSz.z) * 1.2, 0., 0.), 1.); vD = -m.z; m.xy += position.xy * aSz.x * vec2(1.5, .8); gl_Position = projectionMatrix * m; }',
    fragmentShader: `varying vec2 q; varying float vD, vA, vP; uniform float uTime;
float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
void main(){ float r = 1. - dot(q, q); if (r <= 0.) discard; float a = r * r * (.35 + .9 * n(q * 1.8 + vP * 5. + vec2(uTime * .12, 0.)));
  gl_FragColor = vec4(.74, .85, .90, a * vA * smoothstep(10., 34., vD)); 
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` }))); m.frustumCulled = false; m.renderOrder = 5;
}
