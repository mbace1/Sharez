// FLOODED TOWN, THE HOUSES — plaster, shutters, tiles, awnings, shops and the people hanging out of them.
//
// Everything solid in the street is ONE material: each corner carries its height above the water and what it is
// made of, so a stretch of street with forty windows in it is a single draw. Local axes of a house: x along its
// front, y up from the water, z out over the street.
import * as THREE from '../../vendor/three.module.min.js';
import { UNI, U } from '../gorge.js?v=35';
import { toned } from '../gorge.js?v=35';

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, PI = Math.PI;
export const PLASTER = 0, STONE = 1, WOOD = 2, GLASS = 3, TILE = 4, CLOTH = 5, PAINT = 6, COBBLE = 7, LEAF = 8, IRON = 9, SHOP = 10, SCREEN = 11, NEON = 12, SIGN = 13, FLAG = 14, BODY = 15;
import { blade, folkOn, glowAt } from './flooded-town-things.js?v=35';
const memo = new Map(), C = h => { if (Array.isArray(h)) return h; let c = memo.get(h); if (!c) { const q = new THREE.Color(h); memo.set(h, c = [q.r, q.g, q.b]); } return c; };
export const sh = (h, k) => { const c = C(h); return [c[0] * k, c[1] * k, c[2] * k]; };

// ── geometry kit ───────────────────────────────────────────────────────────
export class Buf {
  constructor(R, flood = null) { this.R = R; this.flood = flood; this.ph = 0; this.wv = null; this.p = []; this.nn = []; this.c = []; this.t = []; this.i = []; this.n = 0; this.m = new THREE.Matrix4(); this.st = []; }
  push(m) { this.st.push(this.m); this.m = this.m.clone().multiply(m); return this; }
  pop() { this.m = this.st.pop(); return this; }
  v(x, y, z, nx, ny, nz, c, k, u, v) {
    const e = this.m.elements, X = e[0] * x + e[4] * y + e[8] * z + e[12], Y = e[1] * x + e[5] * y + e[9] * z + e[13], Z = e[2] * x + e[6] * y + e[10] * z + e[14];
    this.p.push(X, Y, Z); this.nn.push(e[0] * nx + e[4] * ny + e[8] * nz, e[1] * nx + e[5] * ny + e[9] * nz, e[2] * nx + e[6] * ny + e[10] * nz);
    this.c.push(c[0], c[1], c[2]); if (k === BODY) { u = this.ph; v = this.wv ? this.wv(x, y, z) : 0; } this.t.push(this.flood === null ? Y - this.R.surfY(-Z) : Y - this.flood, this.bob ? k + .3 : k, u, v); return this.n++;
  }
  // four corners, counter-clockwise seen from outside; uv in metres unless given
  quad(a, b, c, d, col, k, uv) {
    col = C(col); const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]; if (!f[0] && !f[1] && !f[2]) { f[0] = c[0] - a[0]; f[1] = c[1] - a[1]; f[2] = c[2] - a[2]; }
    let nx = e[1] * f[2] - e[2] * f[1], ny = e[2] * f[0] - e[0] * f[2], nz = e[0] * f[1] - e[1] * f[0]; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const w = Math.hypot(...e), h = Math.hypot(...f); uv ||= [0, 0, w, h]; const E = uv.length === 8;
    const o = [a, b, c, d].map((p, i) => this.v(p[0], p[1], p[2], nx, ny, nz, col, k, E ? uv[i * 2] : i === 1 || i === 2 ? uv[2] : uv[0], E ? uv[i * 2 + 1] : i > 1 ? uv[3] : uv[1]));
    this.i.push(o[0], o[1], o[2]); if (c !== d) this.i.push(o[0], o[2], o[3]);      // (three corners are one triangle, not one and a flat one)
  }
  both(a, b, c, d, col, k, uv, back) { this.quad(a, b, c, d, col, k, uv); this.quad(b, a, d, c, back || col, k, uv?.length === 8 ? [2, 3, 0, 1, 6, 7, 4, 5].map(i => uv[i]) : uv); }
  tri(a, b, c, col, k) { this.quad(a, b, c, c, col, k); }
  // f: which faces, of l r b t(op) k(back) f(ront)
  box(x0, x1, y0, y1, z0, z1, col, k = STONE, f = 'lrbtf') {
    if (this.lean && Math.min(x1 - x0, y1 - y0) < .2 && f.includes('f')) f = y1 - y0 < x1 - x0 && z1 - z0 > .15 ? 'tf' : 'f';      // a phone draws half the detail: of a thin strip only the face
    if (f.includes('f')) this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], col, k);
    if (f.includes('k')) this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], col, k);
    if (f.includes('l')) this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], col, k);
    if (f.includes('r')) this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], col, k);
    if (f.includes('t')) this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], col, k);
    if (f.includes('b')) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], col, k);
  }
  // a rounded thing: a ball at e = 1, a soft box as e falls. skin(sin of latitude, longitude) may give [colour, kind]
  blob(cx, cy, cz, rx, ry, rz, e1, e2, col, k, lat = 8, lon = 16, skin = null, lo = -1) {
    if (!this.lean && Math.max(rx, ry, rz) < .2) { lat = Math.min(lat, 4); lon = Math.min(lon, 7); }      // a thing as big as a fist needs no more
    if (this.lean && Math.max(rx, ry, rz) < 1.6) { lat = Math.min(lat, rx < .16 ? 3 : 5); lon = Math.min(lon, rx < .16 ? 5 : 8); }
    const P = (v, e) => Math.sign(v) * Math.abs(v) ** e, at = (i, j) => { const v = mix(Math.asin(lo), PI / 2, i / lat), u = j / lon * 2 * PI, cv = Math.cos(v), sv = Math.sin(v), cu = Math.cos(u), su = Math.sin(u);
      const n = [P(cv, 2 - e1) * P(cu, 2 - e2) / rx, P(sv, 2 - e1) / ry, P(cv, 2 - e1) * P(su, 2 - e2) / rz], l = Math.hypot(...n) || 1;
      return [cx + rx * P(cv, e1) * P(cu, e2), cy + ry * P(sv, e1), cz + rz * P(cv, e1) * P(su, e2), n[0] / l, n[1] / l, n[2] / l, u, sv]; };
    for (let i = 0; i < lat; i++) for (let j = 0; j < lon; j++) {
      const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]; let c = C(col), kk = k; if (skin) { const r = skin((q[0][7] + q[1][7]) / 2, (j + .5) / lon * 2 * PI, i, j); if (r) { c = C(r[0]); kk = r[1]; } }
      const o = q.map(a => this.v(a[0], a[1], a[2], a[3], a[4], a[5], c, kk, a[6], a[7])); this.i.push(o[0], o[1], o[2], o[0], o[2], o[3]);
    }
  }
  // a post, or a cone, between two heights
  drum(cx, cz, y0, y1, r0, r1, col, k, n = 10, cap = true, skin = null) {
    if (this.lean && Math.max(r0, r1) < 1.6) n = Math.min(n, r0 < .2 && r1 < .2 ? 4 : 8);
    for (let j = 0; j < n; j++) { const a = j / n * 2 * PI, b = (j + 1) / n * 2 * PI, sl = (r0 - r1) / (y1 - y0 || 1), c = C(skin ? skin(j) : col), q = [[a, r0, y0], [a, r1, y1], [b, r1, y1], [b, r0, y0]];
      const o = q.map(([t, r, y], i) => { const l = Math.hypot(1, sl); return this.v(cx + Math.cos(t) * r, y, cz + Math.sin(t) * r, Math.cos(t) / l, sl / l, Math.sin(t) / l, c, k, t * Math.max(r0, r1), i === 1 || i === 2 ? Math.hypot(y1 - y0, r0 - r1) : 0); }); this.i.push(o[0], o[1], o[2], o[0], o[2], o[3]);
      if (cap && r1 > .01) this.quad([cx, y1, cz], [cx + Math.cos(b) * r1, y1, cz + Math.sin(b) * r1], [cx + Math.cos(a) * r1, y1, cz + Math.sin(a) * r1], [cx + Math.cos(a) * r1, y1, cz + Math.sin(a) * r1], c, k); }
  }
  rod(a, b, r, col, k = IRON, n = 5) { if (this.lean) n = 3; else if (r < .03) n = 4; const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(); this.push(new THREE.Matrix4().compose(new THREE.Vector3(...a), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1))); this.drum(0, 0, 0, l, r, r, col, k, n, false); this.pop(); }
  /** one of the level's own boards. neon: how brightly it burns by itself */
  sign(AT, id, x0, y0, x1, y1, z, neon = 0, k = SIGN) { this.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [1, neon, (this.n * .0137) % 1], k, AT[id] || [0, 0, 0, 0]); }
  geo() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nn, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(this.t, 4)); g.setIndex(this.i); g.computeBoundingSphere(); return g;
  }
}
export const pose = (x, y, z, ry = 0, rx = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(s, s, s));

// ── the one material ───────────────────────────────────────────────────────
const NOISE = `
float rh(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float rn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(rh(i), rh(i+vec2(1,0)), f.x), mix(rh(i+vec2(0,1)), rh(i+vec2(1,1)), f.x), f.y); }
`;
const SKIN = `#include <color_fragment>
float kd = floor(vT.y + .5), hh = vT.x; vec2 uv = vT.zw;
vec3 gN = inverseTransformDirection(normalize(vNormal), viewMatrix), eye = normalize(cameraPosition - vTw);
float fine = 1. - smoothstep(16., 60., length(vViewPosition)), n1 = rn(uv * .45 + 3.), n2 = rn(uv * vec2(1.7, 1.4) + 9.), n3 = rn(uv * 8.);
vec3 base = diffuseColor.rgb, lift = vec3(0.); float bumpH = 0., rough = .9;
float glint = pow(max(0., dot(reflect(-eye, gN), uSunV)), 60.), fres = pow(1. - clamp(dot(eye, gN), 0., 1.), 4.);
if (kd < .5) {                      // old limewash: clouds in it, rain marks down it, brick where it has let go
  base *= .86 + .26 * n1; base = mix(base, base * vec3(1.06,.97,.9), n2 * .6); base *= 1. + (n3 - .5) * .09 * fine;
  float run = rn(vec2(uv.x * 3.1, uv.y * .28 + 4.)) * .7 + rn(vec2(uv.x * 9., uv.y * .5)) * .3; base *= 1. - .20 * smoothstep(.52, .78, run);
  float low = 1. - smoothstep(.6, 3.4, hh), pk = n2 * .55 + n1 * .37 + n3 * .06 + .13 * low, peel = smoothstep(.735, .755, pk);
  vec2 br = vec2(uv.x * 3.6, uv.y * 11.); br.x += .5 * mod(floor(br.y), 2.); vec2 bf = fract(br); float mortar = max(step(bf.x, .07), step(bf.y, .16));
  vec3 brick = mix(vec3(.50,.20,.11) * (.7 + .6 * rh(floor(br))), vec3(.60,.50,.40), mortar * fine + .35 * (1. - fine));
  base = mix(base * (1. - .28 * smoothstep(.70, .735, pk)), brick, peel); bumpH = -peel * .05 + 0.;
} else if (kd < 1.5) { base *= .84 + .2 * n2 + .1 * n3 * fine; bumpH = n3 * .008 * fine; }
else if (kd < 2.5) { float l = fract(uv.y * 8.5); base *= mix(1., .62 + .5 * l, fine * step(.12, uv.y)); base *= .9 + .2 * n2; rough = .7; }
else if (kd < 3.5) {                // a window: dark room, pale curtains, and the street's own sky in it
  float cur = smoothstep(.30, .24, uv.x) + smoothstep(.70, .76, uv.x); cur *= step(.35, base.r) ; vec3 room = vec3(.035,.055,.075);
  room = mix(room, vec3(.62,.60,.54) * (.75 + .25 * sin(uv.x * 60.)), clamp(cur, 0., 1.) * .8);
  base = room; rough = .15; float sk = smoothstep(.2, 1.2, uv.y + uv.x * .5 + .25 * sin(vTw.z * 1.3));
  lift = mix(uFogC, uSkyC, .4) * (.10 + .34 * sk * sk + .45 * fres) * vec3(.75,.95,1.1) + uSunC * glint * 1.2;
  float lit = diffuseColor.g; if (lit > .02) { vec2 lw = uv - vec2(.5, .8); lift += mix(vec3(1.,.50,.14), vec3(1.,.72,.36), step(.6, fract(diffuseColor.b * 7.3))) * lit * (.35 + .9 * smoothstep(.9, .0, length(lw))) * (1. - .45 * clamp(cur, 0., 1.)); }
} else if (kd < 4.5) {              // barrel tiles, each its own firing
  vec2 t = uv * vec2(4.2, 2.7); t.y += .1 * rh(vec2(floor(t.x), 3.)); vec2 id = floor(t), f = fract(t); float barrel = sqrt(max(0., 1. - pow(f.x * 2. - 1., 2.)));
  base *= mix(1., .55 + .55 * barrel, fine) * mix(1., .6 + .4 * smoothstep(0., .22, f.y), fine) * (.72 + .55 * rh(id)); base = mix(base, vec3(.55,.45,.30), .25 * step(.86, rh(id + 7.)));
  base = mix(base, base * vec3(.6,.62,.5), smoothstep(.62, .8, n1)); bumpH = barrel * .035 * fine;
} else if (kd > 14.5) { rough = .5; vec3 key = normalize(eye * .6 + vec3(0., .8, 0.)); lift = base * (.10 + .34 * smoothstep(-.1, .95, dot(gN, key))) + (uSkyC * .25 + uSunC * .2) * smoothstep(.55, .95, 1. - abs(dot(gN, eye))) * (base + .1); }
else if (kd > 13.5) { base *= .92 + .12 * n2; lift = base * uSunC * .24 * max(0., -dot(gN, uSunV)); }
else if (kd > 12.5) { vec3 s = texture2D(tSign, uv).rgb; base = s * (1. - diffuseColor.g * .8); rough = .6; float buzz = 1. - .5 * step(.965, rh(vec2(floor(uTime * 11.), diffuseColor.b * 91.))) * step(.6, diffuseColor.b); lift = s * s * diffuseColor.g * 2.6 * buzz + s * .10; }
else if (kd > 11.5) { lift = base * 2.1; base *= .15; rough = .5; }
else if (kd > 10.5) { base = vec3(.03,.05,.065); rough = .1; float sk = smoothstep(.1, .8, gN.y + .12 * sin(vTw.x * 3. + vTw.z * 2.)); lift = mix(uFogC, uSkyC, .5) * (.10 + .32 * sk + .5 * fres) + uSunC * glint * 1.5; }
else if (kd < 5.5) { base *= .92 + .12 * n2; lift = base * uSunC * .24 * max(0., -dot(gN, uSunV)); }
else if (kd < 6.5) { rough = .25; base *= .96 + .08 * n2; lift = uSunC * glint * .9 + uSkyC * fres * .35; }
else if (kd < 7.5) { vec2 t = vTw.xz * 2.6; t.x += .5 * mod(floor(t.y), 2.); vec2 f = abs(fract(t) - .5); base *= (.75 + .4 * rh(floor(t))) * (1. - .5 * fine * smoothstep(.36, .48, max(f.x, f.y))); }
else if (kd < 8.5) { float g = rh(floor(vTw.xz * 6.) + floor(vTw.y * 6.) * 7.); base *= .72 + .6 * g; lift = base * uSunC * .16 * max(0., -dot(gN, uSunV)); }
else if (kd > 9.5 && kd < 10.5) {                // a shop, seen into: lit shelves with things on them
  vec2 t = vec2(uv.x * 3.1, uv.y * 1.75 + .35), id = floor(t), f = fract(t); float sel = rh(id + floor(uv.x * .13) * 5.); vec3 it = .55 + .45 * cos(6.28 * (sel + vec3(0.,.33,.67)));
  float tall = .34 + .4 * rh(id + 3.), wd = .24 + .14 * rh(id + 9.), dx = abs(f.x - .5), nk = step(.5, rh(id + 5.)), th = step(dx, mix(wd, wd * mix(1., .4, step(tall * .62, f.y)), nk)) * step(.1, f.y) * step(f.y, tall + .1); float shelf = step(f.y, .1), lm = diffuseColor.g;
  base = mix(vec3(.085,.13,.15), vec3(.13,.17,.17), smoothstep(0., 1., f.y)); base = mix(base, vec3(.42,.29,.17), shelf); base = mix(base, it * (.55 + .35 * step(f.x, .5 - wd * .3)), th);
  float pane = uv.x * .9 + uv.y * 1.1, sky = smoothstep(.62, .66, fract(pane * .28)) * smoothstep(.92, .88, fract(pane * .28)); rough = .12;
  lift = base * mix(vec3(.35,.38,.4), vec3(1.7,1.15,.62), lm) + vec3(.85,.42,.11) * lm * (.35 + .65 * f.y) * (1. - .55 * th) + uSkyC * (.03 + .14 * sky * (1. - .6 * lm) + .16 * fres) + uSunC * glint;
}
if (uSoft > 0. && smoothstep(3., 5., length(vViewPosition)) < fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * .998) discard;
if (kd < 2.5 || (kd > 8.5 && kd < 10.5)) {                    // the tide mark: a pale salt line, a brown stain under it, green at the foot
  float e = hh + (n1 - .5) * .7 + (n2 - .5) * .25, solid = (kd < 9.5 ? 1. : 0.) * smoothstep(-4.8, -3.6, hh);      // far down the hill is dry again
  base = mix(base, base * vec3(.70,.66,.55), solid * (1. - smoothstep(1.05, 1.25, e)) * .85);
  base = mix(base, vec3(.80,.76,.66), solid * .10 * smoothstep(1.12, 1.2, e) * (1. - smoothstep(1.2, 1.34, e)));
  float wet = 1. - smoothstep(.22, .62, e); base *= mix(vec3(1.), vec3(.42,.47,.46), wet * solid); base = mix(base, vec3(.05,.12,.05), solid * .55 * (1. - smoothstep(-.05, .34, e))); rough = mix(rough, .35, wet);
} else if (kd > 3.5 && kd < 11.5) base *= mix(1., .55, (1. - smoothstep(.02, .3, hh)) * smoothstep(-4.8, -3.6, hh));
diffuseColor.rgb = base;`;
function townShader(mat, time, sign, soft) {
  mat.onBeforeCompile = s => {
    s.uniforms.uTime = time; s.uniforms.tSign = { value: sign }; s.uniforms.uSoft = { value: soft };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aT; varying vec4 vT; varying vec3 vTw; uniform float uTime;').replace('#include <begin_vertex>', '#include <begin_vertex>\nif (fract(aT.y) > .2 && fract(aT.y) < .4) { float q = uTime * 1.7 + position.x * .24 + position.z * .3; transformed.y += .11 * sin(q) + .05 * sin(q * 1.9 + 1.); }\nif (aT.y > 14.5) { float q = uTime * (4. + fract(aT.z) * 3.) + aT.z * 6.; transformed += vec3(sin(q) * .5, abs(sin(q)) * .22, 0.) * aT.w; } else if (aT.y > 13.5) { float q = uTime * 2.1 + position.x * .8 + position.z * .6; transformed += vec3(.35 * sin(q * .7), .04 * sin(q * 1.9), sin(q) + .4 * sin(q * 2.3)) * aT.w * .3; }\nvT = aT; vTw = (modelMatrix * vec4(position, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vT; varying vec3 vTw; uniform sampler2D tSign; uniform float uTime, uSoft;' + NOISE).replace('#include <color_fragment>', SKIN)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = rough;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px); float dt = dot(px, r1); vec2 dh = vec2(dFdx(bumpH), dFdy(bumpH)); normal = normalize(abs(dt) * normal - sign(dt) * (dh.x * r1 + dh.y * r2)); }`);
    toned(s, 'gN', '.22 * (1. - lit)', 'lift', 'vTw');
  };
  mat.customProgramCacheKey = () => 'flooded-town';
  return mat;
}
export const townMat = (time, sign, soft = 0) => townShader(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, envMapIntensity: .15 }), time, sign, soft);

// ── the parts of a house ───────────────────────────────────────────────────
// local axes: x along the front (left to right as you face it), y up from the water, z out over the street
const WALLS = ['#f0a27e', '#f7d27a', '#ec8f8f', '#a9cf9a', '#8cc3d9', '#f4e3c0', '#e0785a', '#c9a6d4', '#f6b7a0', '#ffe3a0', '#7fc4b4', '#f2c4b8'];
const SHUT = ['#1f6b58', '#22639a', '#2b8f92', '#8e3140', '#f1ece0', '#c98a1f', '#3f5f3a', '#334f7c'];
export const STRIPES = [['#e2453f', '#fff4e0'], ['#1f7fb8', '#fff4e0'], ['#f2a51f', '#fff4e0'], ['#2c9a6a', '#fff4e0'], ['#f0719a', '#fff4e0'], ['#19a3a6', '#fff0c8']];
export const BLOOM = ['#e5317a', '#ff5a4f', '#ffd23f', '#ff8fb8', '#c23bd0', '#ffffff'], LINEN = ['#ffffff', '#ff6f61', '#ffd166', '#4db6e2', '#f59ac0', '#7ad3a8', '#fff3d6', '#3d6fb4'], IRONC = '#2b3338', TRIM = '#efe4cd';

// leaf and petal: loose cards, thrown over a shape, so a bush has an edge like a bush
export function spray(b, r, x, y, z, rx, ry, rz, n, cols, k = .13) { if (b.lean) { n = Math.ceil(n / 5); k *= 1.9; } else { n = Math.ceil(n * .42); k *= 1.47; }  for (let i = 0; i < n; i++) { const a = r() * 6.283, h = r() * 2 - 1, l = Math.sqrt(1 - h * h), px = Math.cos(a) * l, pz = Math.sin(a) * l, q = .75 + r() * .4, w = k * (.7 + r() * .8);
  b.push(pose(x + px * rx * q, y + h * ry * q, z + pz * rz * q, Math.atan2(px, pz) + (r() - .5), -h * .9 + (r() - .5), r() * 6)); const c = sh(cols[r() * cols.length | 0], (.72 + .4 * (h * .5 + .5)) * (.8 + r() * .4)); b.both([-w, 0, 0], [0, -w * .7, .02], [w, 0, 0], [0, w * .7, .02], c, LEAF); b.pop(); } }
export function leaves(b, r, x, y, z, s, col, n = 1) { for (let k = 0; k < n; k++) { const X = x + (k ? (r() - .5) * s * 1.7 : 0), Y = y + (k ? (r() - .4) * s : 0), Z = z + (k ? (r() - .5) * s * .8 : 0); b.blob(X, Y, Z, s * .62, s * .5, s * .55, 1, 1, sh(col, .6), LEAF, 3, 6); spray(b, r, X, Y, Z, s * .85, s * .7, s * .75, s < .2 ? 7 : 24, [col, col, sh(col, 1.35)], Math.max(.07, s * .3)); } }
function flowers(b, r, x0, x1, y, z) { const f = r.pick(BLOOM); for (let x = x0; x < x1; x += .2) leaves(b, r, x + r() * .1, y + r() * .1, z, .15 + r() * .06, r() < .55 ? f : '#4c8a3a'); }

const pane = (r, lit = 0) => { const a = r(), c = r(), d = r(); return [a < .6 ? 1 : .01, c < lit ? .55 + .45 * d : 0, d]; };
export function windowAt(b, r, x, y, w, h, o) {
  const { shut, simple, z = 0, depth = .26 } = o, x0 = x - w / 2, x1 = x + w / 2, y1 = y + h, tc = o.trim, dz = z - depth;
  b.quad([x0, y, dz], [x1, y, dz], [x1, y1, dz], [x0, y1, dz], pane(r, o.lit), GLASS, [0, 0, 1, 1]);
  const rv = sh(o.wall, .8); b.quad([x0, y, dz], [x0, y1, dz], [x0, y1, z], [x0, y, z], rv, STONE); b.quad([x1, y, z], [x1, y1, z], [x1, y1, dz], [x1, y, dz], rv, STONE); b.quad([x0, y1, z], [x0, y1, dz], [x1, y1, dz], [x1, y1, z], rv, STONE);
  const fr = o.frame; b.box(x - .035, x + .035, y, y1, dz, dz + .07, fr, WOOD, 'lrf'); b.box(x0, x0 + .07, y, y1, dz, dz + .08, fr, WOOD, 'rf'); b.box(x1 - .07, x1, y, y1, dz, dz + .08, fr, WOOD, 'lf'); b.box(x0, x1, y + h * .64, y + h * .64 + .06, dz, dz + .07, fr, WOOD, 'tbf'); b.box(x0, x1, y1 - .08, y1, dz, dz + .08, fr, WOOD, 'bf');
  const t = .13; b.box(x0 - t, x0, y, y1, z, z + .06, tc, STONE, 'lrf'); b.box(x1, x1 + t, y, y1, z, z + .06, tc, STONE, 'lrf'); b.box(x0 - t - .04, x1 + t + .04, y1, y1 + .18, z, z + .1, tc, STONE); if (o.hood) b.box(x0 - t - .12, x1 + t + .12, y1 + .18, y1 + .27, z, z + .24, tc, STONE);
  if (!o.door) b.box(x0 - t - .05, x1 + t + .05, y - .12, y, z - .2, z + .22, tc, STONE);
  if (simple) { if (shut) for (const s of [-1, 1]) b.box(s < 0 ? x0 - w * .5 - .02 : x1 + .02, s < 0 ? x0 - .02 : x1 + w * .5 + .02, y, y1, z + .02, z + .08, shut, WOOD, 'lrf'); return; }
  if (shut) { const closed = r() < .14, half = !closed && r() < .22; for (const s of [-1, 1]) { const a = closed ? .04 : half ? .6 + r() * .9 : 2.75 + r() * .3; b.push(pose(s < 0 ? x0 : x1, 0, z + .08, s * -a + (s < 0 ? 0 : 0)));
    const lw = w / 2 * s * -1, A = Math.min(0, lw), B = Math.max(0, lw); b.box(A, B, y + .02, y1 - .02, -.025, .025, shut, WOOD, 'lrtbfk'); b.pop(); } }
  const e = r(); if (o.door) return;
  if (e < .34) { b.box(x0 - .05, x1 + .05, y - .02, y + .2, z + .2, z + .46, '#b5603c', STONE); flowers(b, r, x0, x1, y + .27, z + .34); if (r() < .5) for (let k = 0; k < 3; k++) leaves(b, r, x0 + r() * w, y - .1 - r() * .35, z + .46, .13, '#4c8a3a'); }
  else if (e < .41) { const c = r.pick(LINEN), a = x0 + .1, q = x1 - .15; b.rod([x0 - .12, y + .04, z + .25], [x1 + .12, y + .04, z + .25], .035, IRONC); for (const k of [x0 - .05, x1 + .05]) b.rod([k, y - .02, z], [k, y + .04, z + .25], .025, IRONC); for (const k of [a + .1, q - .1]) b.box(k - .03, k + .03, y - .04, y + .12, z + .23, z + .29, '#c98a4a', WOOD); b.quad([a, y - .8, z + .25], [q, y - .72, z + .25], [q, y + .03, z + .24], [a, y + .03, z + .24], c, CLOTH); b.quad([a, y - .5, z + .256], [q, y - .44, z + .256], [q, y - .32, z + .256], [a, y - .37, z + .256], r.pick(LINEN), CLOTH); }
}
export function rail(b, x0, x1, y, z0, z1, h = .95) {
  for (const [p, q] of [[[x0, z0], [x0, z1]], [[x0, z1], [x1, z1]], [[x1, z1], [x1, z0]]]) { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(l / (b.lean ? .45 : .3))), a = (x, z, y) => [x, y, z];
    for (const yy of [y + .1, y + h]) b.rod(a(p[0], p[1], yy), a(q[0], q[1], yy), yy > y + .5 ? .035 : .02, IRONC); for (let i = 0; i <= n; i++) { const x = mix(p[0], q[0], i / n), z = mix(p[1], q[1], i / n); b.box(x - .013, x + .013, y + .1, y + h, z - .013, z + .013, IRONC, IRON, 'lrf'); } }
}
function balcony(b, r, x0, x1, y, out) {
  b.box(x0, x1, y - .16, y, 0, out, TRIM, STONE); b.box(x0 + .05, x1 - .05, y - .26, y - .16, 0, out - .1, sh(TRIM, .9), STONE); for (const x of [x0 + .2, x1 - .32]) { b.box(x, x + .14, y - .6, y - .26, 0, .3, TRIM, STONE); b.box(x, x + .14, y - .42, y - .26, .3, .55, TRIM, STONE); }
  rail(b, x0 + .04, x1 - .04, y, 0, out - .05); const k = b.lean ? .5 : r(); if (k < .6) flowers(b, r, x0 + .15, x1 - .2, y + .95, out - .02); if (k > .4) leaves(b, r, x0 + .35, y + .5, out * .5, .3, '#3f7f3a', 2);
}
export function awning(b, x0, x1, y, out, cols) {
  const n = Math.max(3, Math.round((x1 - x0) / (b.lean ? .6 : .36))), dy = .62; for (let i = 0; i < n; i++) { const a = mix(x0, x1, i / n), c = mix(x0, x1, (i + 1) / n), k = cols[i % 2], m = (a + c) / 2;
    b.both([a, y - dy, out], [c, y - dy, out], [c, y, .02], [a, y, .02], k, CLOTH, null, sh(k, .7));
    b.both([a, y - dy - .16, out], [c, y - dy - .16, out], [c, y - dy, out], [a, y - dy, out], k, CLOTH); b.both([a, y - dy - .16, out], [m, y - dy - .29, out], [c, y - dy - .16, out], [c, y - dy - .16, out], k, CLOTH); }
  for (const [x, f] of [[x0, 0], [x1, 1]]) { const t = [[x, y - dy, out], [x, y, .02], [x, y - dy, .02]]; b.both(...t, t[2], cols[f && n % 2 === 0 ? 1 : 0], CLOTH); }
  for (const x of [x0 + .06, x1 - .06]) b.rod([x, y - dy - .05, .05], [x, y - dy, out], .022, IRONC);
}
const scrap = b => { const q = new Buf(b.R, 0); q.lean = b.lean; return q; };      // drawn and thrown away, so the dice fall the same
export const TILES = ['#d0673f', '#c25a38', '#d97b4a', '#b9553a'];
export function roofSlope(b, r, W, H, D, o) {
  const rise = o.rise, ov = .55, any = r.pick(TILES), col = o.tile || any;
  const slope = (x0, x1, za, zb, ya, yb) => b.quad([x0, ya, za], [x1, ya, za], [x1, yb, zb], [x0, yb, zb], col, TILE, [r() * 30 | 0, 0, (x1 - x0), Math.hypot(za - zb, yb - ya)]);
  const y = H + .04 - ov * rise / (D / 2);
  slope(-W / 2 - .12, W / 2 + .12, ov, -D / 2, y, H + rise); b.quad([W / 2 + .12, y, -D - ov], [-W / 2 - .12, y, -D - ov], [-W / 2 - .12, H + rise, -D / 2], [W / 2 + .12, H + rise, -D / 2], col, TILE);
  b.box(-W / 2 - .14, W / 2 + .14, y - .12, y + .02, ov - .06, ov + .02, sh(col, .75), STONE); b.quad([-W / 2 - .1, y - .1, 0], [W / 2 + .1, y - .1, 0], [W / 2 + .1, y - .1, ov], [-W / 2 - .1, y - .1, ov], '#8a5a3c', STONE);
  for (let x = -W / 2 + .1; x < W / 2; x += .45) b.box(x, x + .11, y - .26, y - .1, 0, ov - .08, '#6f452d', STONE, 'lrbf');
  b.box(-W / 2 - .12, W / 2 + .12, H + rise - .06, H + rise + .1, -D / 2 - .13, -D / 2 + .13, sh(col, 1.1), STONE);
  for (const s of [-1, 1]) { const x = s * W / 2, a = [x, H - .1, 0], c = [x, H - .1, -D], t = [x, H + rise - .04, -D / 2]; s < 0 ? b.tri(c, a, t, o.wall, PLASTER) : b.tri(a, c, t, o.wall, PLASTER); }
}
function roofTop(b, r, W, H, D, o) {          // what stands on it: chimneys, aerials, a gull
  const x = (r() - .5) * W * .6, z = -D * .3, y = H + (o.flat ? 0 : o.rise * .5); b.box(x - .32, x + .32, y - .3, y + 1.5, z - .28, z + .28, o.wall, PLASTER, 'lrkf'); b.box(x - .42, x + .42, y + 1.5, y + 1.64, z - .38, z + .38, TRIM, STONE, 'lrkftb'); for (const k of [-.16, .16]) b.drum(x + k, z, y + 1.64, y + 2, .1, .08, '#b5603c', STONE, 7);
  if (r() < .45) { const ax = x + 1.4; b.rod([ax, y, z], [ax, y + 2.6, z], .025, IRONC); for (let k = 0; k < 4; k++) b.rod([ax - .5 + k * .06, y + 1.7 + k * .25, z], [ax + .5 - k * .06, y + 1.7 + k * .25, z], .015, IRONC); }
  if (r() < .5) gull(b, x + (r() < .5 ? 0 : -1.2), r() < .5 ? y + 2 : y + o.rise * .5 + .1, z, r() * 6);
}
export function gull(b, x, y, z, a) { b.push(pose(x, y, z, a, 0, 0, 1.5)); b.blob(0, .2, 0, .2, .11, .1, 1, 1, '#ffffff', PAINT, 5, 8, (s, u) => s > .3 && Math.cos(u) < .5 ? ['#9fb0bd', PAINT] : null); b.blob(.17, .34, 0, .08, .08, .07, 1, 1, '#ffffff', PAINT, 4, 7); b.push(pose(.24, .33, 0, 0, 0, -PI / 2)); b.drum(0, 0, 0, .1, .03, .005, '#ffab2e', PAINT, 5, false); b.pop(); for (const s of [-.04, .04]) b.rod([0, 0, s], [0, .12, s], .012, '#ffab2e', PAINT); b.pop(); }

export const SIGNS = { cone(b) { b.push(pose(0, 0, 0, 0, 0, PI)); b.drum(0, 0, .1, 1.7, .52, .03, '#e2a04a', TILE, 12, false); b.pop(); b.blob(0, .22, 0, .62, .56, .62, 1, 1, '#ff8fb0', PAINT, 7, 14); b.blob(.1, .82, 0, .5, .46, .5, 1, 1, '#fff2d0', PAINT, 7, 14); b.blob(0, 1.3, .05, .16, .16, .16, 1, 1, '#e0202f', PAINT, 6, 10); },
  fish(b) { b.blob(0, 0, 0, 1.15, .5, .26, 1, 1, '#38a3d1', PAINT, 9, 18, s => s < -.15 ? ['#fff0d8', PAINT] : null); b.both([-1, 0, 0], [-1.65, -.55, 0], [-1.5, 0, 0], [-1.65, .55, 0], '#ff8a3c', PAINT); b.both([-.4, .42, 0], [.5, .42, 0], [.1, .85, 0], [-.5, .8, 0], '#ff8a3c', PAINT); for (const s of [-1, 1]) { b.blob(.72, .12, s * .2, .15, .15, .08, 1, 1, '#ffffff', PAINT, 6, 10); b.blob(.76, .12, s * .27, .07, .07, .04, 1, 1, '#101820', PAINT, 5, 8); } },
  cup(b) { b.drum(0, 0, -.6, .5, .42, .68, '#fff6e6', PAINT, 16, false, j => j % 4 ? '#fff6e6' : '#e2453f'); b.drum(0, 0, .4, .44, .62, .62, '#5a2d18', PAINT, 16); for (let k = 0; k < 8; k++) { const a = k / 7 * PI - PI / 2, c = (k + 1) / 7 * PI - PI / 2; if (k < 7) b.rod([.55 + .4 * Math.cos(a), .38 * Math.sin(a), 0], [.55 + .4 * Math.cos(c), .38 * Math.sin(c), 0], .08, '#fff6e6', PAINT); } b.drum(0, 0, -.72, -.62, .85, .95, '#2b8fbf', PAINT, 18); },
  lemon(b) { b.push(pose(0, 0, 0, 0, 0, .5)); b.blob(0, 0, 0, .95, .68, .68, 1, 1, '#ffd91f', PAINT, 9, 16); b.blob(.95, 0, 0, .2, .16, .16, 1, 1, '#ffd91f', PAINT, 5, 8); b.both([-.9, .1, 0], [-1.5, .1, .25], [-1.7, .5, 0], [-1.2, .55, -.2], '#3c8f3c', PAINT); b.pop(); },
  duck(b) { b.blob(0, 0, 0, .95, .6, .65, 1, 1, '#ffcf1f', PAINT, 8, 16); b.blob(.55, .75, 0, .48, .46, .44, 1, 1, '#ffcf1f', PAINT, 8, 14); b.blob(1.05, .66, 0, .26, .1, .22, 1, 1, '#ff7a2a', PAINT, 5, 10); for (const s of [-1, 1]) b.blob(.82, .9, s * .28, .09, .11, .07, 1, 1, '#101820', PAINT, 5, 8); } };
function hangSign(b, r, x, y, kind) { b.box(x - .16, x + .16, y + 1, y + 2.35, 0, .08, IRONC, IRON); b.rod([x, y + 2.1, 0], [x, y + 2.1, 1.5], .09, IRONC); b.rod([x, y + 1.15, 0], [x, y + 2.05, .95], .06, IRONC); for (const z of [.42, 1.2]) b.rod([x, y + 2.1, z], [x, y + (kind === 'cone' ? .55 : .2), z], .04, '#4a5157'); b.push(pose(x, y, .78, 0, 0, 0, .78)); b.push(pose(0, 0, 0, PI / 2)); SIGNS[kind](b); b.pop(); b.pop(); }

// a whole house front, its sides and its roof
export function house(b, r, W, o, words) {
  const { wall, simple } = o, G = o.shop ? 3 : 2.75, F = o.fh, H = G + F * o.floors, D = o.D, nb = Math.max(1, Math.round((W - .5) / o.bay)), bw = W / nb, u0 = r() * 50;
  const w4 = (x0, x1, y0, y1) => x1 - x0 > .001 && y1 - y0 > .001 && b.quad([x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0], wall, PLASTER, [x0 + u0, y0, x1 + u0, y1]);
  const holes = (y0, y1, list) => { let x = -W / 2; for (const h of list) { w4(x, h.x - h.w / 2, y0, y1); w4(h.x - h.w / 2, h.x + h.w / 2, y0, h.y); w4(h.x - h.w / 2, h.x + h.w / 2, h.y + h.h, y1); x = h.x + h.w / 2; } w4(x, W / 2, y0, y1); };
  const own = { wall, trim: o.trim, frame: o.frame, shut: o.shut, simple, hood: o.hood, lit: o.lit };
  // the street floor: half of it is under water
  const low = [];
  if (simple) w4(-W / 2, W / 2, -9, G);
  else if (o.shop) {
    const n = W > 6.4 ? 2 : 1, dw = 1.15, side = r() < .5 ? -1 : 1, dx = side * (W / 2 - .85), sw = (W - dw - 1.1 - (n - 1) * .35) / n; low.push({ x: dx, w: dw, y: -1.2, h: 3.1, door: 1 }); for (let i = 0; i < n; i++) low.push({ x: -side * (W / 2 - .42 - sw / 2 - i * (sw + .35)), w: sw, y: -.45, h: 2.3 }); low.sort((a, c) => a.x - c.x);
  } else for (let i = 0; i < nb; i++) { const x = (i + .5) * bw - W / 2; low.push(i === (nb >> 1) ? { x, w: 1.25, y: -1.2, h: 3.15, door: 1 } : { x, w: .95, y: .2, h: 1.55 }); }
  if (low.length) { holes(-1.2, G, low); w4(-W / 2, W / 2, -9, -1.2); }
  for (const h of low) if (o.shop) {
    const x0 = h.x - h.w / 2, x1 = h.x + h.w / 2, z = -.1, y1 = h.y + h.h; b.quad([x0, h.y, z], [x1, h.y, z], [x1, y1, z], [x0, y1, z], [1, o.lit || 0, 1], SHOP, [x0 + u0, h.y, x1 + u0, y1]);
    for (const [a, c, k, q, m] of [[x0, x0 + .1, h.y, y1, 'rf'], [x1 - .1, x1, h.y, y1, 'lf'], [x0, x1, y1 - .12, y1, 'bf']]) b.box(a, c, k, q, z, .07, o.shut || '#22639a', STONE, m + 'l'); const nm = Math.round(h.w / 1.1); for (let i = 1; i < nm; i++) { const x = mix(x0, x1, i / nm); b.box(x - .035, x + .035, h.y, y1, z, z + .08, o.shut || '#22639a', STONE, 'lrf'); } b.box(x0, x1, y1 - .62, y1 - .55, z, z + .08, o.shut || '#22639a', STONE, 'btf');
    if (!h.door) b.box(x0 - .06, x1 + .06, h.y - .12, h.y, -.1, .16, o.trim, STONE);
  } else if (h.door) {
    const x0 = h.x - h.w / 2, x1 = h.x + h.w / 2, y1 = h.y + h.h; b.quad([x0, h.y, -.3], [x1, h.y, -.3], [x1, y1 - .6, -.3], [x0, y1 - .6, -.3], o.shut || '#1f6b58', WOOD); b.quad([x0, y1 - .6, -.3], [x1, y1 - .6, -.3], [x1, y1, -.3], [x0, y1, -.3], '#101010', GLASS, [0, 0, 1, 1]); b.box(h.x - .02, h.x + .02, h.y, y1, -.3, -.26, sh(o.shut || '#1f6b58', .5), STONE, 'lrf');
    b.quad([x0, h.y, -.3], [x0, y1, -.3], [x0, y1, 0], [x0, h.y, 0], sh(wall, .8), STONE); b.quad([x1, h.y, 0], [x1, y1, 0], [x1, y1, -.3], [x1, h.y, -.3], sh(wall, .8), STONE); b.quad([x0, y1, 0], [x0, y1, -.3], [x1, y1, -.3], [x1, y1, 0], sh(wall, .8), STONE);
    b.box(x0 - .2, x0, h.y, y1 + .2, 0, .1, o.trim, STONE, 'lrf'); b.box(x1, x1 + .2, h.y, y1 + .2, 0, .1, o.trim, STONE, 'lrf'); b.box(x0 - .3, x1 + .3, y1 + .2, y1 + .36, 0, .3, o.trim, STONE);
  } else windowAt(b, r, h.x, h.y, h.w, h.h, { ...own, hood: 0 });
  if (o.shop) {
    const y = G - .02, i = o.word; b.box(-W / 2 + .12, W / 2 - .12, y - .72, y - .1, 0, .08, o.shut || '#22639a', STONE); const sw = Math.min(W - .7, 3.3);
    if (!o.mute) b.sign(words, i, -sw / 2, y - .69, sw / 2, y - .13, .12, o.night || 0);
    if (r() < .86) { const any = r.pick(STRIPES); if (!o.bare) awning(b, -W / 2 + .3, W / 2 - .3, y - .74 + .02, 1.0, o.stripe || any); }
  }
  b.box(-W / 2 - .02, W / 2 + .02, G - .08, G + .1, 0, .16, o.trim, STONE); b.box(-W / 2 - .02, W / 2 + .02, G - .16, G - .08, 0, .08, o.trim, STONE, 'bf');
  // the floors above
  const bal = simple ? -1 : r() < .55 ? 0 : r() < .5 ? 1 : -1, balIn = r() * nb | 0, wide = r() < .35;
  for (let f = 0; f < o.floors; f++) {
    const y0 = G + f * F, top = f === o.floors - 1, L = [];
    for (let i = 0; i < nb; i++) { const x = (i + .5) * bw - W / 2, hasB = f === bal && (wide || i === balIn); if (r() < .06 && !hasB && nb > 1) continue; L.push({ x, w: Math.min(1.05, bw * .5), y: y0 + (hasB ? .08 : .8), h: (hasB ? F - .72 : top && o.floors > 1 ? F - 1.5 : F - 1.3), door: hasB }); }
    holes(y0, y0 + F, L); for (const h of L) windowAt(b, r, h.x, h.y, h.w, h.h, { ...own, door: h.door });
    if (f === bal) { const c = o.still ? scrap(b) : b; if (wide) balcony(c, r, -W / 2 + .35, W / 2 - .35, y0 + .1, .85); else { const x = (balIn + .5) * bw - W / 2; balcony(c, r, x - 1.05, x + 1.05, y0 + .1, .85); } }
    if (f && o.course) b.box(-W / 2, W / 2, y0 - .06, y0 + .06, 0, .08, o.trim, STONE);
  }
  if (o.quoins && !simple) for (let y = -1.2, i = 0; y < H - .3; y += .42, i++) for (const s of [-1, 1]) { const l = i % 2 ? .5 : .32; b.box(s < 0 ? -W / 2 : W / 2 - l, s < 0 ? -W / 2 + l : W / 2, y, y + .38, 0, .05, o.trim, STONE); }
  // sides, and what is on top. A side with nothing built against it has windows of its own
  if (o.gable) for (const s of [-1, 1]) { b.push(pose(s * W / 2, 0, -D / 2, s * PI / 2)); for (let f = 0; f <= o.floors; f++) for (const x of [-2.2, 0, 2.2]) if (r() < .8) windowAt(b, r, x, f ? G + (f - 1) * F + .8 : .5, .9, 1.35, { ...own, z: .27, hood: 0 }); b.box(-D / 2, D / 2, G - .08, G + .1, 0, .16, o.trim, STONE); b.pop(); }
  for (const s of [-1, 1]) { const x = s * W / 2, A = [x, -9, 0], B = [x, -9, -D], c = [x, H, -D], d = [x, H, 0]; s < 0 ? b.quad(B, A, d, c, sh(wall, .96), PLASTER, [u0, -9, u0 + D, H]) : b.quad(A, B, c, d, sh(wall, .96), PLASTER, [u0, -9, u0 + D, H]); }
  if (o.flat) {
    b.quad([-W / 2, H, 0], [W / 2, H, 0], [W / 2, H, -D], [-W / 2, H, -D], '#c98b66', COBBLE); b.box(-W / 2 - .12, W / 2 + .12, H - .12, H + .1, -.1, .32, o.trim, STONE); for (let x = -W / 2 + .1; x < W / 2 - .1; x += .5) b.box(x, x + .2, H - .32, H - .12, 0, .22, o.trim, STONE, 'lrbf');
    b.box(-W / 2, W / 2, H + .1, H + .95, -.2, 0, wall, PLASTER, 'lrtkf'); b.box(-W / 2 - .05, W / 2 + .05, H + .95, H + 1.06, -.26, .07, o.trim, STONE, 'lrtbkf'); for (const x of [-W / 2 + .1, W / 2 - .1]) b.box(x - .1, x + .1, H, H + .95, -D, 0, wall, PLASTER, 'lrt');
    if (!simple) { for (let k = 0; k < 3; k++) leaves(b, r, (r() - .5) * W * .8, H + 1.2, -.5, .4, r.pick(['#3f7f3a', '#5b9a48', '#e5317a']), 2); if (r() < .6) parasol(b, r, (r() - .5) * W * .4, H, -1.9, 1.5, 2.6); }
  } else roofSlope(b, r, W, H, D, o);
  roofTop(b, r, W, H, D, o);
  if (simple) return H;
  if (o.vine) { const s = r() < .5 ? -1 : 1, c = r.pick(['#d4247c', '#d4247c', '#8f3bd0', '#ff7a3c']); const e = s * (W / 2 - .3), hi = H - .5; let x = e; const up = 3.2 + r() * (hi - 3.2);
    for (let y = -.3; y < up; y += .5) { b.rod([x, y, .05], [x = e - s * (.15 + .3 * r()), y + .5, .05], .035, '#6b4a33', STONE); spray(b, r, x, y + .2, .1, .3, .35, .1, 12, ['#3f7a35', '#5b9a48'], .12); }
    for (let k = 0; k < 7; k++) { const f = k / 6, cx = e - s * f * Math.min(W * .62, 4), cy = up + .3 * Math.sin(k * 2.1) - f * .5, big = .75 - .4 * f; spray(b, r, cx, cy, .14, big, .55 - .2 * f, .24, 46, ['#3f7a35', '#4c8a3a', c, c, c, sh(c, 1.25)], .13); spray(b, r, cx, cy - .6, .12, big * .5, .5, .12, 16, [c, c, '#4c8a3a'], .11); } }
  if (o.pipe) { const x = (r() < .5 ? -1 : 1) * (W / 2 - .12); b.rod([x, -1, .1], [x, H - .2, .1], .06, '#8b9a94', IRON); }
  if (o.blade) blade(b, words, (o.bladeAt || 1) * (W / 2 - .7), G + .25, o.blade);
  const out = o.still ? scrap(b) : b;
  if (o.folk) folkOn(out, r, W, G, F, o, bal, wide, balIn, nb, bw);
  if (o.sign) hangSign(out, r, (r() < .5 ? -1 : 1) * W * .3, G + 1.25, o.sign);
  if (r() < .5 && o.lane) { const y = G + F * .55, x0 = -W * .3; for (const k of [0, 1]) b.rod([x0 + k * W * .6, y, 0], [x0 + k * W * .6, y, .6], .02, IRONC); }
  // a lamp on its bracket
  if (r() < .4) { const x = -W / 2 + .5; b.rod([x, G + .5, 0], [x, G + .75, .75], .03, IRONC); b.drum(x, .75, G + .32, G + .7, .09, .17, o.night ? '#ffc870' : '#ffe9ae', o.night ? NEON : PAINT, 6); if (o.night) glowAt(b, x, G + .5, .75, '#ffb050', 1.5); b.drum(x, .75, G + .7, G + .92, .22, .03, IRONC, IRON, 6); }
  return H;
}
/** the same house from far down the street, for a phone: a flat front with its windows painted on */
export function plain(b, W, o, words) {
  const G = o.shop ? 3 : 2.75, F = o.fh, H = G + F * o.floors, D = o.D, nb = Math.max(1, Math.round((W - .5) / o.bay)), bw = W / nb, tile = o.tile || TILES[0], trim = o.trim, q = (x0, x1, y0, y1, z, c, k, uv) => b.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], c, k, uv);
  q(-W / 2, W / 2, -4, H + (o.flat ? 1 : 0), 0, o.wall, PLASTER, [W * 3, -4, W * 4, H]); q(-W / 2, W / 2, G - .14, G + .1, .1, trim, STONE); q(-W / 2, W / 2, H - .1, H + .1, .2, o.flat ? trim : sh(tile, .75), STONE);
  for (const s of [-1, 1]) { const x = s * W / 2, A = [x, -4, 0], B = [x, -4, -D], c = [x, H, -D], d = [x, H, 0]; s < 0 ? b.quad(B, A, d, c, sh(o.wall, .96), PLASTER) : b.quad(A, B, c, d, sh(o.wall, .96), PLASTER); if (!o.flat) { const a = [x, H - .1, 0], e = [x, H - .1, -D], t = [x, H + o.rise, -D / 2]; s < 0 ? b.tri(e, a, t, o.wall, PLASTER) : b.tri(a, e, t, o.wall, PLASTER); } }
  const win = (x, y, w, h, i) => { q(x - w / 2 - .13, x + w / 2 + .13, y - .12, y + h + .17, .03, trim, STONE); const on = (i * .377 + W) % 1; q(x - w / 2, x + w / 2, y, y + h, .05, [1, on < (o.lit || 0) ? .55 + on * .5 : 0, on], GLASS, [0, 0, 1, 1]); if (o.shut) for (const s of [-1, 1]) q(x + s * w * .75 - w * .24, x + s * w * .75 + w * .24, y, y + h, .06, o.shut, WOOD); };
  if (o.shop) { q(-W / 2 + .4, W / 2 - .4, -.6, 1.9, .03, [1, o.lit || 0, 1], SHOP, [W * 5, -.6, W * 6 - .8, 1.9]); q(-W / 2 + .12, W / 2 - .12, G - .74, G - .12, .06, o.shut || '#22639a', STONE); const sw = Math.min(W - .7, 3.3); if (!o.mute) b.sign(words, o.word, -sw / 2, G - .71, sw / 2, G - .15, .12, o.night || 0);
    if (!o.bare) { const n = 6, y = G - .74, c = o.stripe || STRIPES[0]; for (let i = 0; i < n; i++) { const x0 = mix(-W / 2 + .3, W / 2 - .3, i / n), x1 = mix(-W / 2 + .3, W / 2 - .3, (i + 1) / n); b.quad([x0, y - .62, 1], [x1, y - .62, 1], [x1, y, .04], [x0, y, .04], c[i % 2], CLOTH); q(x0, x1, y - .86, y - .62, 1, c[i % 2], CLOTH); } } }
  else for (let i = 0; i < nb; i++) { const x = (i + .5) * bw - W / 2; if (i === nb >> 1) q(x - .62, x + .62, -1.2, 1.95, .03, o.shut || '#1f6b58', WOOD); else win(x, .2, .95, 1.55, i); }
  for (let f = 0; f < o.floors; f++) for (let i = 0; i < nb; i++) win((i + .5) * bw - W / 2, G + f * F + .8, Math.min(1.05, bw * .5), f === o.floors - 1 && o.floors > 1 ? F - 1.5 : F - 1.3, i * 5 + f * 3 + 1);
  if (o.flat) b.quad([-W / 2, H, 0], [W / 2, H, 0], [W / 2, H, -D], [-W / 2, H, -D], '#c98b66', COBBLE);
  else { const y = H - .55 * o.rise / (D / 2); b.quad([-W / 2 - .12, y, .55], [W / 2 + .12, y, .55], [W / 2 + .12, H + o.rise, -D / 2], [-W / 2 - .12, H + o.rise, -D / 2], tile, TILE); }
  const x = W * (((W * 7.3) % 1) - .5) * .6, y = H + (o.flat ? 0 : o.rise * .5); b.box(x - .32, x + .32, y - .3, y + 1.6, -D * .3 - .28, -D * .3 + .28, o.wall, PLASTER, 'lrf');
  if (o.blade) blade(b, words, (o.bladeAt || 1) * (W / 2 - .7), G + .25, o.blade);
}
export function parasol(b, r, x, y, z, R0, h, cols = null) { cols ||= r.pick(STRIPES); b.rod([x, y - .6, z], [x, y + h, z], .045, '#f3e9d2', PAINT); const n = 12, hi = y + h - .1, lo = hi - R0 * .42; for (let j = 0; j < n; j++) { const a = j / n * 2 * PI, c = (j + 1) / n * 2 * PI, k = cols[j % 2], P = (t, q, yy) => [x + Math.cos(t) * q, yy, z + Math.sin(t) * q];
  const A = P(a, R0, lo), B = P(c, R0, lo), T = [x, hi, z]; b.quad(B, A, T, T, k, CLOTH); b.quad(A, B, T, T, sh(k, .6), CLOTH); const A2 = P(a, R0, lo - .2), B2 = P(c, R0, lo - .2); b.both(B2, A2, A, B, k, CLOTH); } b.blob(x, hi + .05, z, .07, .09, .07, 1, 1, '#f3e9d2', PAINT, 4, 7); }
export function chair(b, r, col) { for (const x of [-.2, .2]) for (const z of [-.2, .2]) b.rod([x, 0, z], [x * 1.1, .46, z], .022, col, PAINT); b.box(-.24, .24, .46, .51, -.24, .24, col, PAINT, 'lrbtkf'); for (const y of [.66, .8, .94]) b.box(-.24, .24, y, y + .09, -.25, -.21, col, PAINT, 'lrbtkf'); for (const x of [-.22, .22]) b.rod([x, .5, -.23], [x, 1.03, -.24], .022, col, PAINT); }
export function table(b, col) { b.drum(0, 0, 0, .7, .04, .04, IRONC, IRON, 6); b.drum(0, 0, .7, .75, .5, .5, col, PAINT, 16); b.push(pose(0, .7, 0, 0, PI)); b.drum(0, 0, 0, .001, .5, .5, col, PAINT, 16); b.pop(); b.drum(0, 0, 0, .05, .3, .26, IRONC, IRON, 10); }
export function crate(b, r) { b.box(-.4, .4, 0, .4, -.28, .28, '#b98249', WOOD, 'lrbkf'); b.quad([-.4, .3, .28], [.4, .3, .28], [.4, .3, -.28], [-.4, .3, -.28], '#6b4526', STONE); for (let i = 0; i < 9; i++) b.blob(-.27 + (i % 4) * .18, .38 + r() * .05, -.16 + (i >> 2) * .16, .11, .1, .1, 1, 1, '#ffd21f', PAINT, 4, 7); }

// the little round car everybody here drives. `r` is the ball the river knows it as
export function car(b, r, s, paint, o = {}) {
  const top = r.pick(['#fff4e0', paint]), chrome = '#dfe6ea';
  b.blob(0, 0, 0, 1.2 * s, .5 * s, .74 * s, .55, .62, paint, PAINT, 10, 28, q => q > -.12 && q < .02 ? [chrome, PAINT] : null);
  b.blob(-.14 * s, .42 * s, 0, .64 * s, .5 * s, .58 * s, .62, .6, paint, PAINT, 12, 32, (q, u) => { if (q < .3) return null; if (q > .74) return [top, PAINT]; const e = Math.abs(Math.sin(u * 2)); return e > .78 || Math.abs(Math.abs(Math.sin(u)) - 1) < .02 ? null : ['#ffffff', SCREEN]; });
  for (const k of [-1, 1]) { b.push(pose(1.06 * s, .12 * s, k * .46 * s, 0, 0, -PI / 2)); b.drum(0, 0, 0, .12 * s, .17 * s, .17 * s, chrome, PAINT, 12); b.drum(0, 0, .12 * s, .13 * s, .13 * s, .13 * s, '#fff3b8', PAINT, 12); b.pop(); b.blob(-1.1 * s, .1 * s, k * .5 * s, .08 * s, .12 * s, .1 * s, 1, 1, '#e0312f', PAINT, 5, 8); b.blob(.42 * s, .42 * s, k * .72 * s, .09 * s, .07 * s, .06 * s, 1, 1, chrome, PAINT, 4, 7); }
  b.push(pose(1.12 * s, -.12 * s, 0)); b.box(-.06 * s, .1 * s, -.06 * s, .06 * s, -.66 * s, .66 * s, chrome, PAINT, 'lrbtkf'); b.pop(); b.push(pose(-1.16 * s, -.12 * s, 0)); b.box(-.1 * s, .06 * s, -.06 * s, .06 * s, -.66 * s, .66 * s, chrome, PAINT, 'lrbtkf'); b.pop();
  if (o.rack) { const y = .9 * s; for (const x of [-.45, .15]) b.box((x - .02) * s, (x + .02) * s, y - .05 * s, y, -.5 * s, .5 * s, chrome, PAINT, 'lrbtkf'); let z = -.4 * s; for (const [w, h, c] of [[.42, .28, '#8a4b2a'], [.3, .4, '#e2453f']]) { b.box(-.5 * s, .22 * s, y, y + h * s, z, z + w * s, c, WOOD, 'lrbtkf'); b.box(-.5 * s - .01, .22 * s + .01, y + h * s * .45, y + h * s * .55, z - .01, z + w * s + .01, '#f3d27a', PAINT, 'lrbtkf'); z += (w + .04) * s; } }
  if (o.board) { b.push(pose(-.1 * s, .97 * s, 0, .12)); b.blob(0, 0, 0, 1.25 * s, .06 * s, .26 * s, 1, 1, '#fff4e0', PAINT, 5, 20, (q, u) => Math.abs(Math.sin(u)) < .35 ? ['#ff6f61', PAINT] : null); b.pop(); }
}
export function skiff(b, L, col) { const n = 10, W = L * .22, H = .62, S = i => { const f = i / n, w = W * Math.pow(Math.sin(PI * mix(.16, 1, f)), .55), y = H + .28 * f ** 3; return [mix(-L / 2, L / 2, f), Math.max(.02, w), y]; };
  for (let i = 0; i < n; i++) { const [x0, w0, y0] = S(i), [x1, w1, y1] = S(i + 1); for (const s of [1, -1]) { const q = [[x0, 0, s * w0 * .55], [x1, 0, s * w1 * .55], [x1, y1 - .14, s * w1 * .97], [x0, y0 - .14, s * w0 * .97]], t = [[x0, y0 - .14, s * w0], [x1, y1 - .14, s * w1], [x1, y1, s * w1], [x0, y0, s * w0]]; if (s < 0) { q.reverse(); t.reverse(); } b.both(...q, col, PAINT, null, '#c99a62'); b.both(...t, '#fff4e0', PAINT); } b.quad([x0, .15, w0 * .7], [x1, .15, w1 * .7], [x1, .15, -w1 * .7], [x0, .15, -w0 * .7], '#a8743f', WOOD); }
  const [x, w, y] = S(0); b.both([x, 0, -w * .55], [x, 0, w * .55], [x, y, w], [x, y, -w], col, PAINT); for (const k of [-.18, .15]) b.box(L * k - .12, L * k + .12, .42, .47, -W * .92, W * .92, '#c99a62', WOOD, 'lrbtkf'); }
export function palm(b, r, h) { let x = 0, z = 0; const lx = (r() - .5) * .5, n = 7; for (let i = 0; i < n; i++) { b.push(pose(x, h * i / n, z)); b.drum(0, 0, 0, h / n * 1.02, .24 - i * .012, .19 - i * .012, i % 2 ? '#a77f58' : '#94704e', STONE, 8); b.pop(); x += lx * i * .1; }
  for (let k = 0; k < 13; k++) { const a = k / 13 * 2 * PI + r() * .3, l = 2.3 + r() * .7, up = .35 + r() * .8, c = r() < .5 ? '#5f9c3f' : '#3f7f3a'; let P = null; for (let q = 0; q <= 5; q++) { const f = q / 5, d = l * f, y = h + up * Math.sin(f * 2.2) - 1.9 * f * f, w = .36 * Math.sin(PI * Math.min(1, .15 + f * .85)), cx = x + Math.cos(a) * d, cz = z + Math.sin(a) * d, sx = -Math.sin(a) * w, sz = Math.cos(a) * w, N = [[cx - sx, y - w * .5, cz - sz], [cx, y, cz], [cx + sx, y - w * .5, cz + sz]]; if (P) for (const m of [0, 1]) b.both(P[m], P[m + 1], N[m + 1], N[m], sh(c, .8 + .4 * f), LEAF); P = N; } }
  for (let k = 0; k < 5; k++) b.blob(x + Math.cos(k) * .22, h - .15, z + Math.sin(k * 2) * .22, .13, .15, .13, 1, 1, '#d98a2b', PAINT, 4, 6); }

// the church at the top of the view: striped, belled, and telling the wrong time
export function tower(b, r, h, col, cap) {
  const w = 2.7; b.box(-w, w, -20, h, -w, w, col, PLASTER, 'lrkf'); for (const y of [h * .36, h * .62, h]) { b.box(-w - .25, w + .25, y - .25, y + .15, -w - .25, w + .25, TRIM, STONE, 'lrbtkf'); }
  for (const s of [-1, 1]) for (const q of [-1, 1]) b.box(s * w - .35, s * w + .35, -20, h, q * w - .35, q * w + .35, TRIM, STONE, 'lrkf');
  for (let k = 0; k < 4; k++) { b.push(pose(0, 0, 0, k * PI / 2)); const a = h * .7; b.box(-1.1, 1.1, a, h - 1, w, w + .02, '#1a2230', STONE, 'f'); for (const s of [-1, 1]) b.box(s * 1.1 - .18, s * 1.1 + .18, a, h - 1.6, w, w + .2, TRIM, STONE); for (let i = 0; i < 7; i++) { const t = i / 7 * PI, q = (i + 1) / 7 * PI, y = h - 1.7; b.rod([Math.cos(t) * 1.1, y + Math.sin(t) * .9, w + .1], [Math.cos(q) * 1.1, y + Math.sin(q) * .9, w + .1], .17, TRIM, STONE); }
    b.push(pose(0, a + 1.3, w + .1)); b.drum(0, 0, -.6, .5, .62, .3, '#d9a441', PAINT, 12); b.pop();
    b.push(pose(0, h * .5, w, 0, PI / 2)); b.drum(0, 0, 0, .16, 1.35, 1.35, '#fff6e0', PAINT, 28); b.pop(); for (let i = 0; i < 12; i++) { const t = i / 12 * 2 * PI; b.push(pose(Math.cos(t) * 1.1, h * .5 + Math.sin(t) * 1.1, w + .17)); b.box(-.06, .06, -.06, .06, 0, .04, '#19506e', PAINT, 'f'); b.pop(); } b.rod([0, h * .5, w + .2], [.35, h * .5 + .5, w + .2], .06, '#19506e', PAINT); b.rod([0, h * .5, w + .2], [-.5, h * .5 + .75, w + .2], .045, '#19506e', PAINT); b.pop(); }
  b.drum(0, 0, h + .1, h + 2, 2.5, 2.4, col, PLASTER, 8); b.drum(0, 0, h + 2, h + 2.3, 2.8, 2.8, TRIM, STONE, 8); b.blob(0, h + 2.2, 0, 2.55, 3.1, 2.55, 1, 1, cap, TILE, 8, 16, (q, u, i, j) => j % 4 === 0 ? [sh(cap, 1.35), TILE] : null, 0); b.drum(0, 0, h + 5.1, h + 6.1, .5, .35, TRIM, STONE, 8); b.blob(0, h + 6.4, 0, .36, .36, .36, 1, 1, '#e8b53a', PAINT, 6, 10); b.box(-.07, .07, h + 6.7, h + 8.4, -.07, .07, '#e8b53a', PAINT, 'lrtkf'); b.box(-.5, .5, h + 7.5, h + 7.64, -.07, .07, '#e8b53a', PAINT, 'lrtbkf');
}
// a chevron board on two legs: the way the street goes
export function arrow(b, way) { b.box(-1.25, 1.25, -.02, 1.32, -.06, .06, '#fff4e0', PAINT, 'lrtbkf'); for (const x of [-.9, .9]) b.box(x - .07, x + .07, -4, 0, -.05, .05, '#fff4e0', PAINT, 'lrkf');
  for (let k = -1; k <= 1; k++) { const x = k * .74 - way * .2, w = .32, t = way * .36, z = .075, q = (y0, y1, a, c) => { const p = [[x - w / 2 + a, y0, z], [x + w / 2 + a, y0, z], [x + w / 2 + c, y1, z], [x - w / 2 + c, y1, z]]; b.quad(...p, '#e2453f', PAINT); }; q(.1, .65, 0, t); q(.65, 1.2, t, 0); } }
export function scooter(b, col) { const D = '#2b3338'; for (const z of [-.62, .62]) { b.push(pose(.06, .22, z, 0, 0, PI / 2)); b.drum(0, 0, 0, .12, .22, .22, D, PAINT, 12); b.pop(); } b.blob(0, .52, -.5, .24, .3, .5, .8, .8, col, PAINT, 7, 12); b.blob(0, .85, -.42, .17, .09, .42, .8, .8, '#7a3f27', PAINT, 5, 10); b.box(-.2, .2, .26, .34, -.2, .5, col, PAINT, 'lrtbkf'); b.push(pose(0, .3, .5, 0, .22)); b.box(-.24, .24, 0, .8, -.04, .04, col, PAINT, 'lrtbkf'); b.rod([0, .7, 0], [0, 1.05, 0], .04, D, PAINT); b.rod([-.36, 1.05, 0], [.36, 1.05, 0], .03, D, PAINT); b.blob(0, .95, .08, .13, .13, .1, 1, 1, '#fff3b8', PAINT, 6, 10); b.pop(); }
function roadsign(b, stop) { b.rod([0, -1, 0], [0, 2.6, 0], .05, '#c7d0d4', PAINT); for (const s of [1, -1]) { b.push(pose(0, 2.45, s * .03, s < 0 ? PI : 0, PI / 2)); b.drum(0, 0, 0, .03, .46, .46, stop ? '#d8302b' : '#2b6fc4', PAINT, 20); b.drum(0, 0, .03, .04, .36, .36, stop ? '#fff6e6' : '#2b8fd0', PAINT, 20); b.pop(); } b.box(-.06, .06, 2.2, 2.7, -.08, .08, '#fff6e6', PAINT, 'kf'); }
const TOGS = [ // washing: outlines in pegs-down metres
  { w: 1.5, p: c => [[[0, 0], [1.4, 0], [1.4, -1.25], [0, -1.15]]] },
  { w: 1.15, p: c => [[[.25, 0], [.85, 0], [.85, -.95], [.25, -.95]], [[0, -.05], [.27, 0], [.27, -.32], [.06, -.42]], [[.83, 0], [1.1, -.05], [1.04, -.42], [.83, -.32]]] },
  { w: .9, p: c => [[[.05, 0], [.8, 0], [.82, -.3], [.03, -.3]], [[.03, -.3], [.4, -.3], [.36, -1.2], [.05, -1.2]], [[.45, -.3], [.82, -.3], [.8, -1.2], [.49, -1.2]]] },
  { w: 1.05, p: c => [[[0, 0], [.95, 0], [1, -.42], [-.05, -.42]], [[-.05, -.42], [.42, -.42], [.38, -.62], [-.02, -.62]], [[.53, -.42], [1, -.42], [.97, -.62], [.57, -.62]]] },
  { w: .4, p: c => [[[0, 0], [.2, 0], [.2, -.5], [0, -.5]], [[0, -.4], [.36, -.42], [.36, -.58], [0, -.58]]] } ];

export function cypress(b, r) { b.blob(0, 3.6, 0, .85, 4.2, .85, 1, 1, '#2f5f3a', LEAF, 9, 9, () => [sh('#2f5f3a', .7 + r() * .7), LEAF]); }
export const sagAt = (a, c, f, k) => [mix(a[0], c[0], f), mix(a[1], c[1], f) - 4 * k * f * (1 - f), mix(a[2], c[2], f)];
export function rope(b, a, c, k, n = 10) { if (b.lean) n = 6; for (let i = 0; i < n; i++) b.rod(sagAt(a, c, i / n, k), sagAt(a, c, (i + 1) / n, k), .018, '#f0e6d0', PAINT); }
export function flags(b, r, a, c, k) { rope(b, a, c, k); const L = Math.hypot(c[0] - a[0], c[2] - a[2]), n = Math.floor(L / .62), F = ['#e2453f', '#ffd23f', '#2b8fd0', '#fff4e0', '#2c9a6a', '#f0719a']; for (let i = 1; i < n; i++) { const p = sagAt(a, c, (i - .4) / n, k), q = sagAt(a, c, (i + .4) / n, k), t = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - .72, (p[2] + q[2]) / 2 + .12 * Math.sin(i * 1.7)]; b.both(p, t, q, q, F[i % 6], FLAG, [0, 0, 0, .8, 0, 0, 0, 0]); } }
export function washing(b, r, a, c) { rope(b, a, c, .5); const L = Math.hypot(c[0] - a[0], c[2] - a[2]); let d = 1.2 + r(); let was = null; while (d < L - 2.2) { if (d > L * .4 && d < L * .6) { d = L * .6; continue; } let t; do t = r.pick(TOGS); while (t === was); was = t; const striped = r() < .35, col = r.pick(LINEN), sw = (r() - .5) * .35; for (const q of t.p()) { const v = q.map(([x, y]) => { const p = sagAt(a, c, (d + x) / L, .5); return [p[0], p[1] + y, p[2] + sw * y * -1]; }); b.both(v[3], v[2], v[1], v[0], col, FLAG, [0, 1, 1, 1, 1, 0, 0, 0]); if (striped && (t.w === 1.5 || t.w === 1.05)) for (const f of [.25, .55, .85]) { const e = (i, j) => v[i].map((m, z) => mix(m, v[j][z], f)), A = e(0, 3), B = e(1, 2), z = .02; for (const s of [-1, 1]) { const o = [[A[0], A[1] - .05, A[2] + z * s], [B[0], B[1] - .05, B[2] + z * s], [B[0], B[1] + .05, B[2] + z * s], [A[0], A[1] + .05, A[2] + z * s]]; b.both(...o, '#e2453f', FLAG, [0, 1 - f, 1, 1 - f, 1, 1 - f, 0, 1 - f]); } } } d += t.w + .2 + r() * r() * 2.2; } }