// THE GLOBE'S KIT — one material and a handful of shapes. Every place on the ball is built from
// these and nothing else, which is why they look like one toy set.
//
// The light is the canyon's own idea (TONE in gorge.js): two soft steps from shade to sun, the
// shade cool from above and warm from below, and a clean edge on anything round.
import * as THREE from '../vendor/three.module.min.js';

export const PI = Math.PI, TAU = PI * 2;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k;
export const ease = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const dice = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647;
// what a surface is made of; the shader draws the detail
export const K = { FLAT: 0, SOFT: 1, PLANK: 2, LOG: 3, GLASS: 4, GLOW: 5, WATER: 6, GLOSS: 7, BLOCKS: 8, STRATA: 9, BARK: 10, BIRCH: 11, LEAF: 12, VINYL: 13, RAIN: 14, FALLS: 15, LAVA: 16, TILE: 17, WALL: 18, SCALES: 19, WHITE: 20 };

const v3 = () => ({ value: new THREE.Vector3() }), num = v => ({ value: v });
export const U = { uT: num(0), uSunC: v3(), uSkyC: v3(), uGndC: v3(), uHazeC: v3(), uSunV: v3(), uWipe: num(0), uFlash: num(0), uNear: num(30) };

export const NOISE = `
float th(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float tn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(th(i), th(i+vec2(1,0)), f.x), mix(th(i+vec2(0,1)), th(i+vec2(1,1)), f.x), f.y); }`;

const SURF = `#include <color_fragment>
int KD = int(vT.x + .5); vec2 q = vT.yz; vec3 base = diffuseColor.rgb, emit = vec3(0.); float gloss = 0.;
float n1 = tn(vL.xz * 1.9 + vL.y * 1.3), n2 = tn(vec2(vL.x + vL.z * .7, vL.y + vL.z * .4) * 7.);
float night = vT.w > -50. ? smoothstep(-.22, .22, vT.w - uWipe) : 0.;
if (KD == 0) base *= .84 + .2 * n1 + .14 * n2;
else if (KD == 2) { float r = floor(q.y / .13), f = fract(q.y / .13); base *= (.78 + .4 * th(vec2(r, 7.))) * mix(.42, 1., smoothstep(.0,.16, f)) * (.9 + .2 * tn(vec2(q.x * 3. + r * 5., q.y * 40.))); }
else if (KD == 3) { float r = floor(q.y / .15), f = fract(q.y / .15) * 2. - 1.; base *= (.82 + .3 * th(vec2(r, 5.))) * mix(.34, 1.12, sqrt(max(0., 1. - f * f))); }
else if (KD == 18) { float f = fract(q.x / .11), r = floor(q.x / .11); base *= (.88 + .2 * th(vec2(r, 3.))) * mix(.62, 1., smoothstep(.0,.2, f)) * (.92 + .14 * n2); }
else if (KD == 4) {                              // a window: r its number, g how lit
  float lit = max(diffuseColor.g, night * step(.3, fract(diffuseColor.r * 7.3))); vec2 b = abs(fract(q * vec2(2., 2.)) - .5);
  float bar = smoothstep(.40,.44, max(b.x, b.y)); base = mix(mix(vec3(.05,.10,.16), vec3(.30,.52,.66), smoothstep(.1,.9, q.y + q.x * .4)), vec3(.9,.86,.76), bar * .85 * (1. - night * .6));
  emit = mix(vec3(1.,.60,.20), fract(diffuseColor.r * 3.7) > .5 ? vec3(1.,.35,.75) : vec3(.35,.85,1.), night * .7) * lit * (1. - bar) * 1.7; base *= 1. - .8 * lit; gloss = .6; }
else if (KD == 5) { float fl = night > .5 ? step(.08, tn(vec2(uT * 7. + diffuseColor.r * 30., 3.))) : 1.; emit = base * (vT.w > -50. ? mix(.25, 2.6 * fl, night) : 1.9); base *= .35; }
else if (KD == 6) {                              // a river: x along, y across (-1..1)
  float sp = uT * 1.1, w = tn(vec2(q.y * 4.4, q.x * 2.4 - sp * 2.2)), s = tn(vec2(q.y * 9. + 3., q.x * 4.2 - sp * 3.8));
  float edge = smoothstep(.62, 1.02, abs(q.y) + (w - .5) * .35), streak = smoothstep(.70,.77, w * .55 + s * .45);
  base = mix(base * (.78 + .5 * w), vec3(.92,1.,1.), clamp(edge * .85 + streak * (.75 + vT.w * 0.), 0., 1.)); emit = base * .10; gloss = .55; }
else if (KD == 15) {                             // falling water: x down, y round
  float w = tn(vec2(q.y * 5., q.x * 1.1 - uT * 2.6)), s = tn(vec2(q.y * 13., q.x * 1.8 - uT * 3.8)), k = smoothstep(.36,.60, w * .5 + s * .5);
  base = mix(base, vec3(.95,1.,1.), clamp(k * .85 + smoothstep(.62, 1., q.x) * .8 + smoothstep(.10,.0, q.x) * .6, 0., 1.)); emit = base * .20; gloss = .3; }
else if (KD == 16) { float w = tn(vec2(q.x * 3. - uT * .5, q.y * 4.)); emit = mix(vec3(.80,.05,.0), vec3(1.05,.30,.01), smoothstep(.35,.7, w)); base *= .1; }
else if (KD == 8) {                              // courses of stone
  float H = .125, r = floor(q.y / H), f = fract(q.y / H), x = q.x / (H * 2.1) + mod(r, 2.) * .5, g = fract(x), id = th(vec2(floor(x), r));
  base *= (.84 + .26 * id) * mix(.50, 1., smoothstep(.0,.14, f) * smoothstep(.0,.07, g)) * (.94 + .12 * n2); }
else if (KD == 9) {                              // the canyon: beds of rock laid down flat, each its own colour
  float y = vL.y * 3.1 + (n1 - .5) * .5, r = floor(y), f = fract(y), id = th(vec2(r, 9.));
  base = mix(base, id < .26 ? vec3(.93,.70,.44) : id < .5 ? vec3(.40,.11,.06) : id < .75 ? vec3(.84,.36,.13) : vec3(.66,.21,.08), .88) * mix(.62, 1.04, smoothstep(.0,.16, f)) * (.86 + .24 * n2); }
else if (KD == 10) { float w = tn(vec2(q.x * 9., q.y * .9)); base *= mix(.48, 1.16, smoothstep(.28,.62, w)) * (.9 + .2 * n2); }
else if (KD == 11) { float d = tn(vec2(q.x * 4., q.y * 13.)); base = mix(base, vec3(.05,.045,.05), smoothstep(.66,.72, d)); }
else if (KD == 12) base *= .80 + .26 * n1 + .20 * n2;
else if (KD == 17) { float r = floor(q.y / .10), f = fract(q.y / .10), g = fract(q.x / .12 + mod(r, 2.) * .5); base *= (.80 + .34 * th(vec2(floor(q.x / .12 + mod(r, 2.) * .5), r))) * mix(.5, 1., smoothstep(.0,.22, f)) * mix(.8, 1., smoothstep(.0,.12, g)); }
else if (KD == 19) { float sp = tn(vL.xz * 4.6 + vL.y * 3.1); base = mix(base, base * vec3(.62,.50,.55), smoothstep(.60,.66, sp)); gloss = .25; }
else if (KD == 20) { emit = base * .22; }
else if (KD == 14) { emit = base * .8; }
else if (KD == 7 || KD == 13) gloss = 1.;
if (vT.w > -50. && KD != 5 && KD != 4) { vec3 wet = base * vec3(.20,.20,.42) + vec3(.012,.01,.05); base = mix(base, wet, night); gloss = max(gloss, night * .8); emit += night * (vec3(.42,.05,.30) * smoothstep(.45,.8, n1) + vec3(.02,.22,.34) * smoothstep(.45,.8, 1. - n1)) * (KD == 6 ? .9 : .16); }
diffuseColor.rgb = base;`;

const TONE = `
{ vec3 wn = inverseTransformDirection(normal, viewMatrix), E = normalize(cameraPosition - vW);
  float k = dot(reflectedLight.directDiffuse, vec3(1.)) * PI / max(1e-4, dot(diffuseColor.rgb * uSunC, vec3(1.)) * PI);
  bool round_ = KD == 1 || KD == 7 || KD == 13 || KD == 19 || KD == 20;
  float lit = smoothstep(.05,.30,k) * .62 + smoothstep(.38,.74,k) * .38; lit *= 1. - .8 * night;
  vec3 alb = diffuseColor.rgb, shade = mix(uGndC, uSkyC, smoothstep(-.75,.55,wn.y)) * (.82 + .30 * smoothstep(.4,.8,wn.y));
  vec3 o = alb * shade * (1. - .32 * lit) + alb * uSunC * lit * .94;
  float e = 1. - max(0., dot(E, wn));
  if (round_) o += (uSunC * .13 + uSkyC * .10) * e * e * smoothstep(-.4,.7, wn.y) + alb * .05;
  if (gloss > 0.) { vec3 R = reflect(-E, wn); float f = .04 + .5 * pow(e, 3.); o += mix(uHazeC * .5, uSkyC, smoothstep(-.1,.6, R.y)) * f * gloss;
    o += uSunC * gloss * (smoothstep(.955,.985, dot(R, uSunV)) * .55 + .16 * smoothstep(.72,.95, dot(R, uSunV))) * step(.02, k); }
  o += emit * (1. + uFlash * .4);
  float far = smoothstep(uNear + 2., uNear + 20., length(vW - cameraPosition));       // the far shoulder of the ball sinks a little into the air
  outgoingLight = mix(o, uHazeC, far * .5); }`;

/** the one material. Works on plain and skinned meshes. */
export function kitMat() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide, envMapIntensity: 0 });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aT; varying vec4 vT; varying vec3 vL, vW; uniform float uT;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vT = aT; vL = position;
if (aT.x > 13.5 && aT.x < 14.5) { float H = aT.z; transformed.y -= mod(aT.y * H + uT * 4.6, H); }        // rain`)
      .replace('#include <project_vertex>', '#include <project_vertex>\nvW = (modelMatrix * vec4(transformed, 1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec4 vT; varying vec3 vL, vW; uniform float uT, uWipe, uFlash, uNear; uniform vec3 uSunC, uSkyC, uGndC, uHazeC, uSunV;' + NOISE)
      .replace('#include <color_fragment>', SURF)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
if (!(KD == 1 || KD == 6 || KD == 7 || KD == 13 || KD == 19 || KD == 20 || KD == 5)) normal = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));
else { normal = normalize(vNormal); if (dot(normal, normalize(vViewPosition)) < -.25) normal = -normal; }`)
      .replace('#include <opaque_fragment>', TONE + '\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'globe-kit';
  return m;
}

const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _c = new THREE.Color(), ICO = {};
function ico(d) {
  if (ICO[d]) return ICO[d];
  const g = new THREE.IcosahedronGeometry(1, d).attributes.position, key = new Map(), P = [], I = [];
  for (let i = 0; i < g.count; i++) { const k = [g.getX(i), g.getY(i), g.getZ(i)].map(v => v.toFixed(3)).join(); if (!key.has(k)) { key.set(k, P.length); P.push([g.getX(i), g.getY(i), g.getZ(i)]); } I.push(key.get(k)); }
  return ICO[d] = { P, I };
}
const q4 = (rx, ry, rz) => new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ'));

export class Kit {
  constructor(seed = 7) { this.p = []; this.nr = []; this.c = []; this.t = []; this.i = []; this.si = []; this.sw = []; this.n = 0; this.m = new THREE.Matrix4(); this.st = []; this.rnd = dice(seed); this.night = false; this.bone = null; }
  push(m) { this.st.push(this.m.clone()); this.m.multiply(m); return this; }
  pop() { this.m = this.st.pop(); return this; }
  move(x, y, z, ry = 0, rx = 0, rz = 0, s = 1) { return this.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q4(rx, ry, rz), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s))); }
  in(x, y, z, ry, fn, s = 1, rx = 0, rz = 0) { this.move(x, y, z, ry, rx, rz, s); fn(this); this.pop(); return this; }
  col(c, k = 1) { if (typeof c === 'string') _c.set(c); else _c.setRGB(...c); _c.multiplyScalar(k); return this; }
  pick(a) { return a[this.rnd() * a.length | 0]; }
  v(x, y, z, nx, ny, nz, kind, u = 0, w = 0, sh = 1) {
    _v.set(x, y, z).applyMatrix4(this.m); _n.set(nx, ny, nz).transformDirection(this.m);
    this.p.push(_v.x, _v.y, _v.z); this.nr.push(_n.x, _n.y, _n.z); this.c.push(_c.r * sh, _c.g * sh, _c.b * sh); this.t.push(kind, u, w, this.night ? _v.x : -99);
    if (this.bone !== null) { const b = typeof this.bone === 'function' ? this.bone(_v.x, _v.y, _v.z) : [[this.bone, 1]]; for (let k = 0; k < 4; k++) { this.si.push(b[k]?.[0] ?? 0); this.sw.push(b[k]?.[1] ?? 0); } }
    return this.n++;
  }
  tri(a, b, c, color, kind = K.FLAT, uv = null) { this.col(color); const n = this.n; [a, b, c].forEach((p, k) => this.v(...p, 0, 1, 0, kind, uv ? uv[k][0] : p[0] + p[2], uv ? uv[k][1] : p[1])); this.i.push(n, n + 1, n + 2); }
  quad(a, b, c, d, color, kind = K.FLAT, uv = null, sh = [1, 1, 1, 1]) {
    this.col(color); const w = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), h = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]), [u0, v0, u1, v1] = uv || [0, 0, w, h], n = this.n;
    const N = _n.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(new THREE.Vector3(d[0] - a[0], d[1] - a[1], d[2] - a[2])).normalize(), x = N.x, y = N.y, z = N.z;
    this.v(...a, x, y, z, kind, u0, v0, sh[0]); this.v(...b, x, y, z, kind, u1, v0, sh[1]); this.v(...c, x, y, z, kind, u1, v1, sh[2]); this.v(...d, x, y, z, kind, u0, v1, sh[3]); this.i.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  // x0..x1, y0..y1, z0..z1; `foot` darkens the bottom edge, which is what seats a thing on the ground
  box(x0, y0, z0, x1, y1, z1, color, kind = K.FLAT, foot = 1, skip = '') {
    const f = [foot, foot, 1, 1], q = (a, b, c, d, uv, s) => this.quad(a, b, c, d, color, kind, uv, s);
    if (!skip.includes('f')) q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [x0, y0, x1, y1], f);
    if (!skip.includes('b')) q([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, x0, y1], f);
    q([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [z0, y0, z1, y1], f); q([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [z1, y0, z0, y1], f);
    if (!skip.includes('t')) q([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [x0, z1, x1, z0]); if (!skip.includes('u')) q([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, z0, x1, z1]);
  }
  // turned on a lathe: prof is [radius, y] from the bottom up
  lathe(prof, n, color, kind = K.SOFT, o = {}) {
    const { x = 0, y = 0, z = 0, a0 = 0, arc = TAU, sh = null, wob = 0 } = o; const cols = Array.isArray(color) && Array.isArray(color[0]) || Array.isArray(color) && typeof color[0] === 'string' ? color : null; const at = this.n;
    let l = 0; const wb = Array.from({ length: n + 1 }, () => 1 + (this.rnd() - .5) * wob); wb[n] = arc > 6.28 ? wb[0] : wb[n];
    prof.forEach(([r, h], j) => { const A = prof[Math.max(0, j - 1)], B = prof[Math.min(prof.length - 1, j + 1)], dr = B[0] - A[0], dy = B[1] - A[1], d = Math.hypot(dr, dy) || 1; if (j) l += Math.hypot(r - prof[j - 1][0], h - prof[j - 1][1]);
      this.col(cols ? cols[j] : color);
      for (let i = 0; i <= n; i++) { const a = a0 + arc * i / n, s = Math.sin(a), c = Math.cos(a), R = r * wb[i]; this.v(x + s * R, y + h, z + c * R, s * dy / d, -dr / d, c * dy / d, kind, a * Math.max(r, .05), l, sh ? sh[j] : 1); } });
    for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < n; i++) { const a = at + j * (n + 1) + i, b = a + n + 1; this.i.push(a, a + 1, b + 1, a, b + 1, b); }
  }
  cone(x, y, z, r, h, n, color, kind = K.LEAF) { this.lathe([[r, 0], [.001, h]], n, color, kind, { x, y, z, sh: [.72, 1.12] }); }
  cyl(x, y, z, r0, r1, h, n, color, kind = K.SOFT, cap = true) { this.lathe([[r0, 0], [r1, h]], n, color, kind, { x, y, z }); if (cap) { this.disc(x, y + h, z, r1, n, color, kind === K.SOFT || kind === K.GLOSS ? K.FLAT : kind); } }
  disc(x, y, z, r, n, color, kind = K.FLAT) { this.col(color); const c = this.v(x, y, z, 0, 1, 0, kind, 0, 0); for (let i = 0; i <= n; i++) { const a = i / n * TAU; this.v(x + Math.sin(a) * r, y, z + Math.cos(a) * r, 0, 1, 0, kind, Math.sin(a) * r, Math.cos(a) * r); if (i) this.i.push(c, c + i, c + i + 1); } }
  // a smooth egg
  egg(x, y, z, sx, sy, sz, color, kind = K.SOFT, a = 12, b = 8) {
    this.col(color); const at = this.n;
    for (let j = 0; j <= b; j++) { const f = PI * j / b, s = Math.sin(f), c = -Math.cos(f); for (let i = 0; i <= a; i++) { const g = TAU * i / a, X = Math.sin(g) * s, Z = Math.cos(g) * s, l = Math.hypot(X / sx, c / sy, Z / sz); this.v(x + X * sx, y + c * sy, z + Z * sz, X / sx / l, c / sy / l, Z / sz / l, kind, i / a, j / b); } }
    for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { const p = at + j * (a + 1) + i, q = p + a + 1; this.i.push(p, p + 1, q + 1, p, q + 1, q); }
  }
  // a stone, a bush, a clump of leaves: a ball with its corners pushed about, dark underneath
  rock(x, y, z, sx, sy, sz, color, kind = K.FLAT, d = 1, jit = .22) {
    const { P, I } = ico(d), at = this.n; this.col(color);
    for (const [X, Y, Z] of P) { const k = 1 + (this.rnd() - .5) * 2 * jit; this.v(x + X * k * sx, y + Y * k * sy, z + Z * k * sz, X, Y, Z, kind, 0, 0, .66 + .42 * clamp(Y * .6 + .5, 0, 1)); }
    for (const i of I) this.i.push(at + i);
  }
  // a pole from a to b
  pole(a, b, r0, r1, color, kind = K.SOFT, n = 7, cap = true) { this.sweep([a, b], [r0, r1], n, color, kind, cap); }
  // a tube along a line of points. r: a number per point; colour may be one per point; fat: [wide, tall]
  sweep(P, r, n, color, kind = K.SOFT, cap = true, fat = [1, 1]) {
    const at = this.n, V = P.map(p => new THREE.Vector3(...p)), up = new THREE.Vector3(), T = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), last = new THREE.Vector3(); let l = 0;
    V.forEach((p, j) => {
      T.copy(V[Math.min(V.length - 1, j + 1)]).sub(V[Math.max(0, j - 1)]).normalize(); if (!j) { up.set(0, 1, 0); if (Math.abs(T.y) > .9) up.set(0, 0, 1); X.crossVectors(up, T).normalize(); } else X.addScaledVector(T, -X.dot(T)).normalize(); Y.crossVectors(T, X); if (j) l += p.distanceTo(V[j - 1]);
      this.col(Array.isArray(color) && typeof color[0] === 'string' ? color[j] : color); const R = Array.isArray(r) ? r[j] : r;
      for (let i = 0; i <= n; i++) { const a = TAU * i / n, c = Math.cos(a), s = Math.sin(a), nx = X.x * c + Y.x * s, ny = X.y * c + Y.y * s, nz = X.z * c + Y.z * s; this.v(p.x + (X.x * c * fat[0] + Y.x * s * fat[1]) * R, p.y + (X.y * c * fat[0] + Y.y * s * fat[1]) * R, p.z + (X.z * c * fat[0] + Y.z * s * fat[1]) * R, nx, ny, nz, kind, a * R, l); }
    });
    for (let j = 0; j < V.length - 1; j++) for (let i = 0; i < n; i++) { const a = at + j * (n + 1) + i, b = a + n + 1; this.i.push(a, a + 1, b + 1, a, b + 1, b); }
    if (cap) for (const [j, s] of [[0, -1], [V.length - 1, 1]]) { const p = V[j], o = at + j * (n + 1); T.copy(V[j ? j : 1]).sub(V[j ? j - 1 : 0]).normalize().multiplyScalar(s); this.col(Array.isArray(color) && typeof color[0] === 'string' ? color[j] : color); const c = this.v(p.x, p.y, p.z, T.x, T.y, T.z, kind, 0, l); for (let i = 0; i < n; i++) this.i.push(c, o + i, o + i + 1); }
  }
  // a swim ring lying flat, in stripes
  ring(R, r, colors, seg = 5, n = 9, y = 0) {
    colors.forEach((c, k) => { const at = this.n; this.col(c); for (let j = 0; j <= seg; j++) { const a = (k + j / seg) / colors.length * TAU, s = Math.sin(a), co = Math.cos(a); for (let i = 0; i <= n; i++) { const b = i / n * TAU, cb = Math.cos(b), sb = Math.sin(b); this.v(s * (R + r * cb), y + r * sb, co * (R + r * cb), s * cb, sb, co * cb, K.VINYL); } }
      for (let j = 0; j < seg; j++) for (let i = 0; i < n; i++) { const p = at + j * (n + 1) + i, q = p + n + 1; this.i.push(p, q, q + 1, p, q + 1, p + 1); } });
  }
  // an outline pulled to a thickness
  slab(pts, z0, z1, color, kind = K.FLAT) {
    const F = THREE.ShapeUtils.triangulateShape(pts.map(p => new THREE.Vector2(...p)), []); this.col(color);
    for (const [z, s] of [[z0, -1], [z1, 1]]) { const at = this.n; for (const [x, y] of pts) this.v(x, y, z, 0, 0, s, kind, x, y); for (const f of F) this.i.push(at + f[0], at + f[1], at + f[2]); }
    for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; this.quad([...a, z0], [...b, z0], [...b, z1], [...a, z1], color, kind); }
  }
  // the ground of a place: a disc of facets, `h` its height and `c` its colour, both by (x, z)
  ground(R, h, c, rings = 15, seg = 44) {
    const at = this.n, jit = R / rings * .38;
    for (let j = 0; j <= rings; j++) for (let i = 0; i <= seg; i++) { const r = R * j / rings, a = TAU * i / seg + (j % 2) * PI / seg, e = j && j < rings && i && i < seg ? jit : 0, x = Math.sin(a) * r + (this.rnd() - .5) * e, z = Math.cos(a) * r + (this.rnd() - .5) * e, y = h(x, z); this.col(c(x, z, y)); this.v(x, y, z, 0, 1, 0, K.FLAT); }
    for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) { const a = at + j * (seg + 1) + i, b = a + seg + 1; this.i.push(a, b, b + 1, a, b + 1, a + 1); }
  }
  // the water of a place: a flat disc that knows which way it runs. run(x, z): how far down the river that is, and how far across it (-1..1)
  water(R, y, run, color, rings = 9, seg = 36) {
    const at = this.n; this.col(color);
    for (let j = 0; j <= rings; j++) for (let i = 0; i <= seg; i++) { const r = R * j / rings, a = TAU * i / seg, x = Math.sin(a) * r, z = Math.cos(a) * r; this.v(x, y, z, 0, 1, 0, K.WATER, ...run(x, z)); }
    for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) { const a = at + j * (seg + 1) + i, b = a + seg + 1; this.i.push(a, b, b + 1, a, b + 1, a + 1); }
  }
  geo() {
    const g = new THREE.BufferGeometry(), f = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
    f('position', this.p, 3); f('normal', this.nr, 3); f('color', this.c, 3); f('aT', this.t, 4);
    if (this.si.length) { g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4)); f('skinWeight', this.sw, 4); }
    g.setIndex(this.i); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
  mesh(mat, cast = true) { const m = new THREE.Mesh(this.geo(), mat); m.castShadow = cast; m.receiveShadow = true; return m; }
  /** bones: [parent index or -1, x, y, z] in the kit's own space */
  rig(mat, bones) {
    const g = this.geo(), B = bones.map(() => new THREE.Bone()); bones.forEach(([p, x, y, z], i) => { const q = p < 0 ? [0, 0, 0] : bones[p].slice(1); B[i].position.set(x - q[0], y - q[1], z - q[2]); B[i].userData.home = B[i].position.clone(); if (p >= 0) B[p].add(B[i]); });
    const m = new THREE.SkinnedMesh(g, mat); bones.forEach(([p], i) => { if (p < 0) m.add(B[i]); }); m.bind(new THREE.Skeleton(B)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.B = B; return m;
  }
}

// ── things more than one place has ─────────────────────────────────────────
export function spruce(k, x, z, h, y = .2, c = ['#1f5a44', '#27694a', '#2f7a4e']) {
  k.in(x, y, z, k.rnd() * 6, k => { k.cyl(0, -.1, 0, h * .05, h * .035, h * .3, 6, '#5d3d2a', K.BARK, false);
    const n = 4; for (let i = 0; i < n; i++) { const f = i / n, r = h * (.25 - .16 * f), y0 = h * (.14 + f * .62), H = h * (.36 - .08 * f), at = k.n, m = 7; k.col(c[i % c.length], .92 + .3 * f); const top = k.v(0, y0 + H, 0, 0, 1, 0, K.LEAF, 0, 0, 1.15);
      for (let j = 0; j <= m * 2; j++) { const a = j / (m * 2) * TAU, R = r * (j % 2 ? .62 : 1.08); k.v(Math.sin(a) * R, y0 - (j % 2 ? -.04 : .03) * h, Math.cos(a) * R, 0, 1, 0, K.LEAF, 0, 0, j % 2 ? .6 : .92); if (j) k.i.push(top, at + j, at + j + 1); } } });
}
export function birch(k, x, z, h, y = .2, c = ['#a9cf3f', '#c3dc55', '#8fbf3a']) {
  k.in(x, y, z, k.rnd() * 6, k => { const b = (k.rnd() - .5) * .2 * h; k.sweep([[0, -.1, 0], [b * .3, h * .4, 0], [b, h * .92, 0]], [h * .035, h * .028, h * .012], 6, '#f6f2ea', K.BIRCH, false);
    for (let i = 0; i < 6; i++) { const a = i * 2.4, r = h * .13 * (i % 3 ? 1 : .3), f = .52 + i * .085; k.rock(b * f + Math.cos(a) * r, h * f, Math.sin(a) * r, h * .16, h * .13, h * .16, c[i % 3], K.LEAF, 0, .2); } });
}
export function palm(k, x, z, h, lean = .3, y = .2, ry = 0) {
  k.in(x, y, z, ry, k => { const P = [0, .25, .5, .75, 1].map(f => [lean * h * f * f, h * f - .05, 0]); k.sweep(P, P.map((_, i) => h * (.050 - .004 * i)), 7, ['#a5794a', '#b98a55', '#a5794a', '#b98a55', '#8f6a40'], K.FLAT, false); const [tx, ty] = P[4];
    for (let i = 0; i < 9; i++) k.in(tx, ty, 0, i / 9 * TAU + .2, k => { const L = h * .46, w = h * .075, c = ['#3f9a3a', '#58b344', '#2f8438'][i % 3], pt = f => [0, Math.sin(f * 2.2) * L * .30 - f * f * L * .42, f * L];
      for (let j = 0; j < 4; j++) { const f = j / 4, g = (j + 1) / 4, A = pt(f), B = pt(g), wa = w * Math.sin(PI * (f * .86 + .12)), wb = w * Math.sin(PI * (g * .86 + .12)); for (const s of [-1, 1]) k.quad([0, A[1], A[2]], [s * wa, A[1] - wa * .5, A[2]], [s * wb, B[1] - wb * .5, B[2]], [0, B[1], B[2]], c, K.LEAF, null, [1.1, .7, .7, 1.1]); } });
    for (let i = 0; i < 3; i++) k.egg(tx + Math.cos(i * 2.1) * .06 * h, ty - .05 * h, Math.sin(i * 2.1) * .06 * h, .04 * h, .045 * h, .04 * h, '#7a4a26', K.SOFT, 6, 5); });
}
export function fern(k, x, z, s, y = .2, c = ['#4aa03c', '#66bb46', '#388a3a']) {
  k.in(x, y, z, k.rnd() * 6, k => { const n = 8; for (let i = 0; i < n; i++) k.in(0, 0, 0, i / n * TAU + k.rnd() * .3, k => { const pt = f => [0, s * (.95 * f - .85 * f * f * f), s * f * .95];
    for (let j = 0; j < 4; j++) { const f = j / 4, g = (j + 1) / 4, A = pt(f), B = pt(g), wa = s * .17 * Math.sin(PI * (.15 + f * .8)), wb = s * .17 * Math.sin(PI * (.15 + g * .8)) * (j === 3 ? .2 : 1); for (const q of [-1, 1]) k.quad([0, A[1], A[2]], [q * wa, A[1] - wa * .4, A[2] - s * .05], [q * wb, B[1] - wb * .4, B[2] - s * .05], [0, B[1], B[2]], c[i % 3], K.LEAF, null, [.9, .6, .7, 1.15]); } }); });
}
export function reeds(k, x, z, s, n = 7, y = .1, c = ['#7ea83c', '#94bb48', '#5f8e36'], tuft = null) {
  for (let i = 0; i < n; i++) { const a = k.rnd() * 6.3, r = k.rnd() * s * .28, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r, h = s * (.7 + k.rnd() * .5), l = (k.rnd() - .5) * s * .4, w = s * .035; k.tri([X - w, y, Z], [X + w, y, Z], [X + l, y + h, Z + l * .5], c[i % 3], K.LEAF); if (tuft && i % 2) k.egg(X + l * .9, y + h * .94, Z + l * .45, s * .05, s * .13, s * .05, tuft, K.SOFT, 6, 4); }
}
// somebody in a tube, small. The big ones on the water are the game's own.
export function floater(k, x, y, z, s, color, skin, hat, ry = 0, arms = true, can = null) {
  k.in(x, y, z, ry, k => { k.ring(.7, .3, [color, '#fff8dc', color, '#fff8dc', color, '#fff8dc'], 3, 7); k.egg(0, .22, 0, .42, .5, .36, color, K.SOFT, 9, 6); k.egg(0, .86, 0, .4, .42, .38, skin, K.SOFT, 10, 7); k.lathe([[.56, 0], [.40, .05], [.37, .06], [.33, .30], [.001, .32]], 10, hat, K.SOFT, { y: 1.02 });
    for (const q of [-1, 1]) { k.egg(q * .15, .88, .33, .12, .14, .07, '#ffffff', K.WHITE, 7, 5); k.egg(q * .15, .87, .39, .055, .07, .04, '#2a2029', K.SOFT, 6, 4); if (arms) k.sweep([[q * .36, .42, .05], [q * .72, .62, .1], [q * .84, 1.0, .05]], [.11, .10, .12], 6, skin, K.SOFT); } if (can) { k.lathe([[.001, 0], [.12, 0], [.13, .04], [.13, .36], [.10, .40], [.001, .40]], 8, ['#dfe3e4', '#dfe3e4', can, can, '#eef0f0', '#eef0f0'], K.GLOSS, { x: .86, y: 1.04, z: .07 }); k.lathe([[.134, .14], [.134, .24]], 8, '#fffdf4', K.GLOSS, { x: .86, y: 1.04, z: .07 }); } }, s);
}
// eyes like the crew's: white, inked, and slightly alarmed
export function eye(k, x, y, z, r, ry = 0, look = [0, 0]) { k.in(x, y, z, ry, k => { k.egg(0, 0, -.03 * r, r * 1.13, r * 1.13, r * .5, '#2a2029', K.SOFT, 9, 6); k.egg(0, 0, 0, r, r, r * .62, '#ffffff', K.WHITE, 9, 6); k.egg(look[0] * r * .4, look[1] * r * .4, r * .5, r * .44, r * .48, r * .22, '#2a2029', K.SOFT, 7, 5); }); }
