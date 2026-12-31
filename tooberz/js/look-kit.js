// THE LOOK KIT — what a World Tour level is dressed with. Manual: LOOKS.md.
//
// One painted material draws everything built by hand: every corner carries (metres above the water,
// what it is made of, u, v), and boards, stone, cloth, glass and the rest are worked out per pixel.
// Beside it: signs, puffs, fire, light beams, plants in chunks, and foam where things meet the water.
// It knows no place by name. It only reads the river; nothing here may touch the sim.
import * as THREE from '../vendor/three.module.min.js';
import { Buf, limb, spruce, scotsPine, broadleaf, snag, scrub, fern, boulder, leafMat, rockMat, toned, U, UNI } from './gorge.js?v=60';
import { heading } from './parts.js?v=60';
export { Buf, limb, spruce, scotsPine, broadleaf, snag, scrub, fern, boulder, U, UNI };
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, PI = Math.PI;
/** what a thing is made of */
export const KIND = { TRIM: 0, BOARD: 1, LOG: 2, TIN: 3, GLASS: 4, PLANK: 5, BIRCH: 6, PAINT: 7, CLOTH: 8, SKIN: 9, SIGN: 10, NEON: 11, RUBBER: 12, STONE: 13, TOY: 14, JAR: 15, GOLD: 16, CLAY: 17, WOOD: 18, CRAG: 19 };
const { TRIM, SIGN, PAINT, SKIN, PLANK } = KIND, DRY = -1e3;

// ── signs ──────────────────────────────────────────────────────────────────
// A level hands in its own boards: { id, w, h, draw(g, w, h, text), worn }. w and h are pixels; all of them share one
// sheet 2048 across. text(string, px, x, y, ink, font, squeeze, outline) writes in the middle of x, y.
const SANS = '"Arial Black", "Liberation Sans", "DejaVu Sans", Arial, sans-serif', SLAB = 'Rockwell, "DejaVu Serif", Georgia, serif';
export const FONT = { SANS, SLAB };
function sheet(boards, phone) {
  const W = 2048, AT = {}, put = []; let x = 0, y = 0, row = 0;
  for (const b of boards) { if (x + b.w > W) { x = 0; y += row; row = 0; } put.push([b, x, y]); x += b.w; row = Math.max(row, b.h); }
  const H = [256, 512, 1024, 2048].find(h => h >= y + row); if (!H) throw Error('signs: more than one 2048 sheet');
  const k = phone ? .5 : 1, c = document.createElement('canvas'); c.width = W * k; c.height = H * k; const g = c.getContext('2d'); g.scale(k, k);
  g.fillStyle = '#888'; g.fillRect(0, 0, W, H); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const text = (s, px, x, y, ink, font = SANS, sq = 1, line = null) => { g.save(); g.translate(x, y); g.scale(sq, 1); g.font = `900 ${px}px ${font}`; if (line) { g.lineWidth = px * .22; g.strokeStyle = line; g.strokeText(s, 0, 0); } g.fillStyle = ink; g.fillText(s, 0, 0); g.restore(); };
  for (const [{ id, w, h, draw, worn = 1 }, x, y] of put) {
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); draw(g, w, h, text);
    let sd = id.length * 97 + w; const r = () => (sd = sd * 16807 % 2147483647) / 2147483647;
    if (worn) for (let i = 0; i < 40; i++) { g.globalAlpha = .04 + r() * .07; g.fillStyle = r() < .5 ? '#2a2018' : '#fff4dc'; g.fillRect(r() * w, r() * h * .7, 1 + r() * 4, h * (.1 + r() * .5)); }
    g.restore(); AT[id] = [(x + 1) / W, 1 - (y + h - 1) / H, (x + w - 1) / W, 1 - (y + 1) / H];
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = phone ? 2 : 8; return { t, AT };
}

// ── the material ───────────────────────────────────────────────────────────
const FN = `
float th(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float tn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(th(i), th(i+vec2(1,0)), f.x), mix(th(i+vec2(0,1)), th(i+vec2(1,1)), f.x), f.y); }`;
// Carved stone: long clefts down the face, thin ledges across it, and one lip of each in the light. It is worked out
// twice, a hand apart, and the difference is which way the edge faces. q: along the face and up it, in metres.
export const CARVE = `
float cleft(vec2 q){ vec2 w = q + vec2((tn(q * .33) - .5) * 1.5, (tn(q.yx * .21 + 9.) - .5) * 2.2);
  float a = abs(tn(vec2(w.x * .62, w.y * .085)) - .5), b = abs(tn(vec2(w.x * 1.7 + 40., w.y * .24)) - .5), c = abs(tn(vec2(w.x * .13 + 7., w.y * .80)) - .5);
  return max((1. - smoothstep(.0, .085, a)), max(.62 * (1. - smoothstep(.0, .075, b)), .55 * (1. - smoothstep(.0, .06, c)))); }
vec3 carved(vec3 c, vec2 q, float far){ float k = cleft(q), l = cleft(q + vec2(.13, -.17)), slab = tn(vec2(q.x * .62, q.y * .085) + 3.), run = tn(vec2(q.x * .9 + 5., q.y * .05));
  c *= .84 + .30 * slab; c = mix(c, c * vec3(.56, .58, .62), smoothstep(.62, .78, run) * .75); c *= mix(vec3(1.), vec3(.24, .22, .30), k * (1. - .15 * far));
  return c * (1. + clamp(l - k, -.2, 1.) * .75 * (1. - .3 * far)); }`;
const LOOK = `#include <color_fragment>
vec3 gN = normalize(cross(dFdx(vTw), dFdy(vTw))); int K = int(vT.y + .5); vec2 q = vT.zw; vec3 base = diffuseColor.rgb;
if (uSoftN > 0. && smoothstep(3.2, 5.2, length(vViewPosition)) < fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * .998) discard;
float dist = length(vViewPosition), far = smoothstep(16., 62., dist), n1 = tn(vTw.xz * .5 + vTw.y * .4), n2 = tn(vec2(vTw.x + vTw.z, vTw.y) * 2.3), n3 = tn(vec2((vTw.x + vTw.z) * 9., vTw.y * 9.));
float side = 1. - smoothstep(.4, .7, abs(gN.y)), shiny = 0.; vec3 emit = vec3(0.);
if (K == 1) {                                    // upright boards under falu red: chalky, each its own tone, bleached toward the foot
  float P = .19, r = floor(q.x / P), f = fract(q.x / P), id = th(vec2(r, 3.)), bat = smoothstep(.0,.10, f) * (1. - smoothstep(.90,1., f)), grain = tn(vec2(q.x * 24., q.y * 1.3 + id * 9.));
  base *= (.80 + .34 * id) * mix(mix(.46, 1., bat), .92, far * .8) * (.90 + .2 * grain); float worn = smoothstep(.55,.75, tn(vec2(q.x * 5. + id * 9., q.y * .9)) * .7 + .25 * n1 + .16 * smoothstep(1.2, .2, q.y)); base = mix(base, base * .6 + vec3(.16,.12,.095), worn * .5);
} else if (K == 2) {                             // round logs laid up, dark in the seams
  float P = .27, r = floor(q.y / P), f = fract(q.y / P) * 2. - 1., id = th(vec2(r, 5.)), grain = tn(vec2(q.x * 1.7 + id * 8., q.y * 30.)); base *= (.78 + .38 * id) * mix(mix(.28, 1.12, sqrt(max(0., 1. - f * f))), .86, far * .75) * (.84 + .32 * grain) * (1. + .20 * f);
  float ck = smoothstep(.035, .0, abs(f - .1 + .25 * (tn(vec2(q.x * .9, id * 40.)) - .5))) * step(.45, tn(vec2(q.x * .5 + id * 13., 2.))); base *= 1. - .5 * ck * (1. - far);
} else if (K == 3) {                             // sheet roof with standing seams
  float r = abs(fract(q.x / .5) - .5) * 2.; base *= mix(.74 + .34 * smoothstep(.80,.93, r) + .1 * n1, .92, far * .8); base = mix(base, vec3(.27,.13,.06) * (.7 + .6 * n3), smoothstep(.60,.74, tn(vec2(q.x * 1.2, q.y * .5)) * .7 + n2 * .3) * .6); shiny = .3;
} else if (K == 4) {                             // glass: r its number, g how lit
  float id = diffuseColor.r, lit = diffuseColor.g; vec2 w = q; float cur = smoothstep(.0,.03, abs(w.x - .5) - (.24 + .14 * (1. - w.y)));
  vec3 E = normalize(vTw - cameraPosition), Rf = reflect(E, gN); float fr = .22 + .78 * pow(1. - abs(dot(E, gN)), 3.); base = mix(vec3(.02,.03,.04), vec3(.62,.58,.50), cur * .8);
  emit += mix(uFogC * .22, uSkyC * .9 + uFogC * .3, smoothstep(-.05,.35, Rf.y)) * fr * (1. - .5 * cur); emit += vec3(1.,.52,.17) * lit * (.55 + 1.1 * smoothstep(.8,.0, distance(w, vec2(.5,.8)))) * 1.3; shiny = .8;
} else if (K == 5) {                             // grey weathered plank
  float P = .22, r = floor(q.y / P), f = fract(q.y / P), id = th(vec2(r, 7.)), gap = smoothstep(.0,.09, f) * (1. - smoothstep(.92,1., f)), grain = tn(vec2(q.x * 1.6 + id * 5., q.y * 26.)); base *= (.76 + .42 * id) * mix(mix(.30, 1., gap), .9, far * .8) * (.80 + .38 * grain);
} else if (K == 6) {                             // birch bark
  float d1 = tn(vec2(q.x * 3.5, q.y * 15.)), d2 = tn(vec2(q.x * 1.2 + 4., q.y * 5.)); base = mix(base, vec3(.05,.045,.04), smoothstep(.70,.76, d1) * smoothstep(.35,.6, d2) + smoothstep(.76,.8, d2) * .8); base *= .9 + .16 * n3;
} else if (K == 7) {                             // car paint and enamel
  emit += base * .08; vec3 E = normalize(vTw - cameraPosition), Rf = reflect(E, normalize(vNo)); float fr = .04 + .5 * pow(1. - abs(dot(E, normalize(vNo))), 3.); emit += mix(uFogC * .12, uSkyC * .9, smoothstep(-.05,.45, Rf.y)) * fr; shiny = .9;
} else if (K == 8) { base *= .86 + .2 * n2 + .08 * sin(q.x * 26.);
} else if (K == 9) {                             // people: soft, a little light inside, and an edge that lifts them off the water
  vec3 E = normalize(cameraPosition - vTw); float e = 1. - max(0., dot(E, normalize(vNo))); emit += base * .10 + (uSunC * vec3(.30,.24,.20) + uSkyC * .10) * e * e * smoothstep(-.3,.8, normalize(vNo).y) * .55; shiny = .3;
} else if (K >= 10 && K <= 11) { vec3 s = texture2D(tSign, q).rgb; base = K == 10 ? s * diffuseColor.rgb : diffuseColor.rgb; if (K == 11) { emit += base * 1.5; base *= .2; }
} else if (K == 12) {                            // blown-up vinyl
  vec3 E = normalize(vTw - cameraPosition), N = normalize(vNo), Rf = reflect(E, N); emit += base * .10 + mix(uFogC * .1, uSkyC, smoothstep(.0,.5, Rf.y)) * (.05 + .5 * pow(1. - abs(dot(E, N)), 3.)); emit += uSunC * .8 * pow(max(dot(Rf, uSunV), 0.), 40.); shiny = .95;
} else if (K == 13) { float d = tn(q * 1.6), e = abs(tn(q * 2.6 + 7.) - .5); base *= (.72 + .5 * d) * mix(.45, 1., smoothstep(.0,.05, e)) * (.9 + .2 * n3); if (gN.y > .3) base = mix(base, vec3(.16,.20,.07), smoothstep(.45,.65, n2) * .7);
} else if (K == 19) { base = carved(base, vec2(vTw.x * .8 + vTw.z, vTw.y), far); base *= .92 + .16 * n3 * (1. - far);
} else if (K == 14 || K == 16) {               // a painted toy, lit the way a shop window lights one: fat key from over your shoulder, a hard white spot, a bright edge
  vec3 N = normalize(vNo), E = normalize(cameraPosition - vTw); float f = dot(N, E); if (f < 0.) { N = -N; f = -f; } vec3 S = normalize(vec3(E.z, 0., -E.x)), Ky = normalize(E * .55 + vec3(0., .85, 0.) - S * .55);
  emit += base * (.05 + .34 * smoothstep(-.1, .95, dot(N, Ky))) + (uSkyC * .30 + uSunC * .26) * smoothstep(.55, .92, 1. - f) * smoothstep(-.6, .3, N.y) * (base + .25); float sp = dot(N, normalize(Ky + E));
  emit += vec3(1., .97, .90) * (smoothstep(.972, .988, sp) * .34 + (K == 16 ? .9 * smoothstep(.93, .97, sp) : .0)); base *= mix(.80, 1.06, smoothstep(-.7, .5, N.y)); if (K == 16) emit += base * .18; shiny = .5;
} else if (K == 17 || K == 18) {               // clay, painted already: a warm key over your right shoulder, a cool edge on the other side, one hard spot where it is polished
  vec3 N = normalize(vNo), E = normalize(cameraPosition - vTw); float f = dot(N, E); if (f < 0.) { N = -N; f = -f; } vec3 S = normalize(vec3(E.z, 0., -E.x)), Ky = normalize(E * .60 + vec3(0., .80, 0.) + S * .50);
  if (K == 18) { float w = q.x * 5.2 + .55 * sin(q.y * 1.7 + floor(q.x * 5.2) * 2.1) + .16 * sin(q.y * 5.), g = abs(fract(w) - .5) * 2., nx = abs(fract(w + .12) - .5) * 2.; base *= mix(1., .58, smoothstep(.74, .90, g) * (1. - .6 * far)); base *= 1. + .28 * smoothstep(.80, .95, nx) * (1. - smoothstep(.70, .86, g)) * (1. - far); }
  float k = smoothstep(-.10, .92, dot(N, Ky)); float wh = smoothstep(.24, .60, min(base.r, min(base.g, base.b))); emit += base * mix(vec3(1.08,.96,.80), vec3(.96,1.06,1.20), wh) * (.20 + .68 * k); base *= mix(.66, .94, k) * mix(vec3(1.), vec3(.50,.62,.78), wh);
  emit += vec3(.34,.62,1.) * smoothstep(.50, .78, 1. - f) * smoothstep(-.10, .60, dot(N, -S) + .30 * N.y) * (.20 + .42 * dot(base, vec3(.33)));
  if (K == 17) emit += vec3(1., .97, .90) * smoothstep(.962, .982, dot(N, normalize(Ky + E))) * q.x * .72; shiny = K == 17 ? .35 * q.x : .0;
} else if (K == 15) {                            // the big jar: lit from inside, bubbles going up it
  vec3 N = normalize(vNo), E = normalize(cameraPosition - vTw); float f = abs(dot(N, E)); vec2 c = vec2(q.x * 3.2, q.y * 3.2 - uTime * .9); vec2 g = fract(c + vec2(th(vec2(floor(c.y), 2.)), 0.)) - .5; float o = th(floor(c) + 3.), bub = smoothstep(.10 + .16 * o, .06 + .14 * o, length(g)) * step(.45, o) * step(q.y, .92);
  emit += base * (.55 + .75 * f) + vec3(1., 1., .75) * bub * .5 + vec3(1.) * smoothstep(.55, .95, 1. - f) * .35 + vec3(1.) * smoothstep(.975, .985, dot(N, normalize(normalize(E * .55 + vec3(0., .8, 0.) - normalize(vec3(E.z, 0., -E.x)) * .6) + E))) * .9; base *= .35; shiny = .9;
} else base *= .92 + .16 * n2;
if (K != 11 && K != 9 && K != 12 && K < 14) { float wob = (tn(vec2((vTw.x + vTw.z) * 2.6, 4.)) - .5) * .12, wet = 1. - smoothstep(.02, .32, vT.x + wob); base *= mix(1., .45, wet); shiny = max(shiny, wet * .8); base = mix(base, base * .5 + vec3(.05,.075,.02), side * (1. - smoothstep(.25,.55, vT.x + wob)) * .7); }
diffuseColor.rgb = base;`;
/** the one painted material. soft: it melts away when it is right in front of the lens (boats, things you brush past) */
function painted(time, sign, soft) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, envMapIntensity: .15, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide });
  m.onBeforeCompile = sh => {
    sh.uniforms.tSign = { value: sign }; sh.uniforms.uTime = time; sh.uniforms.uSoftN = { value: soft };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aT, aW; uniform float uTime; varying vec4 vT; varying vec3 vTw, vNo;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float ph = fract(aW.w) * 6.2832; transformed += aW.xyz * sin(uTime * floor(aW.w) * .5 + ph + .9 * sin(uTime * .73 + ph * 2.7)) * (.60 + .40 * sin(uTime * .61 + ph * 3.1) * sin(uTime * 1.07 + ph * 1.3) + .22 * sin(uTime * .37 + ph)); } vT = aT; mat4 kM = modelMatrix;\n#ifdef USE_BATCHING\nkM = modelMatrix * batchingMatrix;\n#endif\n#ifdef USE_INSTANCING\nkM = modelMatrix * instanceMatrix;\n#endif\nvTw = (kM * vec4(transformed, 1.)).xyz; vNo = mat3(kM) * normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vT; varying vec3 vTw, vNo; uniform sampler2D tSign; uniform float uTime, uSoftN;' + FN + CARVE)
      .replace('#include <color_fragment>', LOOK).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .22, shiny);');
    toned(sh, 'wn', '.4 * (1. - lit)', 'emit', 'vTw');
  };
  m.customProgramCacheKey = () => 'look-kit';
  return m;
}


// ── geometry kit ───────────────────────────────────────────────────────────
const _v = new THREE.Vector3(), _c = new THREE.Color(), _m = new THREE.Matrix4(), BALL = {}, ball = (a, b) => BALL[a + ',' + b] ||= new THREE.SphereGeometry(1, a, b);
// On a phone small round things get two thirds of the corners: nobody can count them there, and they are most of what a village costs.
let LEAN = false, COARSE = 0;
const few = (n, size, least = 6) => COARSE && size < 1.2 ? Math.max(least > 5 ? 4 : 3, Math.round(n * COARSE)) : LEAN && size < .9 && n > least ? Math.max(least, Math.round(n * .64)) : n;
const PILL = {}, pillow = (a, h, e) => PILL[[a, h, e]] ||= (() => { const g = ball(a, h).clone(), P = g.attributes.position, w = v => Math.sign(v) * Math.abs(v) ** e; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), q = Math.hypot(x, z), cy = w(y), cq = w(q); P.setXYZ(i, q ? cq * w(x / q) : 0, cy, q ? cq * w(z / q) : 0); } return g; })();
export class Kit {
  constructor(R, AT = {}, flood = null) { this.R = R; this.AT = AT; this.p = []; this.c = []; this.t = []; this.i = []; this.n = 0; this.m = new THREE.Matrix4(); this.st = []; this.flood = flood; this.feet = []; this.w = []; this.sw = null; this.gloss = 0; this.nn = []; this.nr = []; }
  // everything drawn inside goes to and fro: by `dir`, growing from nothing at `from` to all of it at `to`; hz a second; `run` makes the wave travel
  sway(o, draw) { const L = Math.hypot(...o.dir) || 1, d = new THREE.Vector3(...o.dir).transformDirection(this.m).multiplyScalar(L * this.scale()), A = o.from && new THREE.Vector3(...o.from).applyMatrix4(this.m), B = o.to && new THREE.Vector3(...o.to).applyMatrix4(this.m).sub(A), was = this.sw; this.sw = { d, A, B, bb: B ? B.lengthSq() : 1, hz: Math.max(1, Math.round(o.hz * 12.566)), ph: o.ph || 0, run: o.run || 0 }; draw(); this.sw = was; return this; }
  // the copy that is only ever seen from sixty metres off: everything round drawn inside gets this share of its corners, and sticks have no ends
  coarse(k, draw) { const was = COARSE; COARSE = k; try { draw(this); } finally { COARSE = was; } }
  scale() { const e = this.m.elements; return Math.hypot(e[4], e[5], e[6]); }
// it stands in the water here (r thick, its sole at y), or floats here (2 L long the way z points, 2 H wide): white water and shade go round it
  foot(x, z, r, y = 0) { _v.set(x, y, z).applyMatrix4(this.m); this.feet.push({ x: _v.x, y: _v.y, z: _v.z, r: r * this.scale() }); return this; }
  hull(x, z, L, H, yaw = 0, y = 0) { _v.set(x, y, z).applyMatrix4(this.m); const f = { x: _v.x, y: _v.y, z: _v.z, L, H }; _v.set(Math.sin(yaw), 0, Math.cos(yaw)).transformDirection(this.m); const l = Math.hypot(_v.x, _v.z) || 1; f.dx = _v.x / l; f.dz = _v.z / l; this.feet.push(f); return this; }
  push(m) { this.st.push(this.m.clone()); this.m.multiply(m); return this; }
  pop() { this.m = this.st.pop(); return this; }
  move(x, y, z, ry = 0, rx = 0, rz = 0, s = 1) { return this.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s))); }
  col(c, k = 1) { if (typeof c === 'string') _c.set(c).multiplyScalar(k); else _c.setRGB(c[0], c[1], c[2]); return _c; }
  v(x, y, z, kind, u, w, sh = 1) { if (kind === 17 && !this.own) u = this.gloss; _v.set(x, y, z).applyMatrix4(this.m); this.p.push(_v.x, _v.y, _v.z); this.c.push(_c.r * sh, _c.g * sh, _c.b * sh); const k = this.sw; if (k) { const a = k.A ? clamp(((_v.x - k.A.x) * k.B.x + (_v.y - k.A.y) * k.B.y + (_v.z - k.A.z) * k.B.z) / k.bb, 0, 1) : 1, f = k.ph - k.run * a; this.w.push(k.d.x * a, k.d.y * a, k.d.z * a, k.hz + Math.min(.999, f - Math.floor(f))); } else this.w.push(0, 0, 0, 0); this.t.push(this.flood === null ? _v.y - this.R.surfY(-_v.z) : _v.y - this.flood, kind, u, w); return this.n++; }
  quad(a, b, c, d, color, kind = TRIM, uv = null, sh = 1) { this.col(color); const uw = uv || [0, 0, Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2])], n = this.n; this.v(...a, kind, uw[0], uw[1], sh); this.v(...b, kind, uw[2], uw[1], sh); this.v(...c, kind, uw[2], uw[3], sh); this.v(...d, kind, uw[0], uw[3], sh); this.i.push(n, n + 1, n + 2, n, n + 2, n + 3); }
  tri(a, b, c, color, kind = TRIM) { this.col(color); const n = this.n; for (const q of [a, b, c]) this.v(...q, kind, q[0] + q[2], q[1]); this.i.push(n, n + 1, n + 2); }
  box(x0, y0, z0, x1, y1, z1, color, kind = TRIM, skip = '') {
    const q = (a, b, c, d, uv) => this.quad(a, b, c, d, color, kind, uv);
    if (!skip.includes('f')) q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [x0, y0, x1, y1]);
    if (!skip.includes('b')) q([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, x0, y1]);
    if (!skip.includes('l')) q([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [z0, y0, z1, y1]);
    if (!skip.includes('r')) q([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [z1, y0, z0, y1]);
    if (!skip.includes('t')) q([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [x0, z1, x1, z0]);
    if (!skip.includes('u')) q([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, z0, x1, z1]);
  }
  basis(a, b) { const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length() || 1e-6; d.divideScalar(l); const up = Math.abs(d.y) > .95 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0), x = new THREE.Vector3().crossVectors(up, d).normalize(), y = new THREE.Vector3().crossVectors(d, x); return [new THREE.Matrix4().makeBasis(x, y, d).setPosition(a[0], a[1], a[2]), l]; }
  beam(a, b, w, color, kind = TRIM, h = w) { const [m, l] = this.basis(a, b); this.push(m); this.box(-w / 2, -h / 2, 0, w / 2, h / 2, l, color, kind); this.pop(); }
  // a round pole from a to b, capped
  pole(a, b, r0, r1, color, kind = TRIM, n = 7, end = null) {
    n = few(n, Math.max(r0, r1) * 3, 5);
    const [m, l] = this.basis(a, b); this.push(m); this.col(color); const o = this.n; for (let k = 0; k <= n; k++) { const t = k / n * 2 * PI; this.v(Math.cos(t) * r0, Math.sin(t) * r0, 0, kind, t * r0, 0); this.v(Math.cos(t) * r1, Math.sin(t) * r1, l, kind, t * r1, l); } for (let k = 0; k < n; k++) { const q = o + k * 2; this.i.push(q, q + 2, q + 3, q, q + 3, q + 1); }
    if (end) this.col(end); if (!COARSE || r0 > .2) for (const [z, r, s] of [[0, r0, -1], [l, r1, 1]]) if (r > .015) { const c = this.v(0, 0, z, TRIM, 0, 0), f = this.n; for (let k = 0; k <= n; k++) { const t = k / n * 2 * PI; this.v(Math.cos(t) * r, Math.sin(t) * r, z, TRIM, 0, 0); } for (let k = 0; k < n; k++) s > 0 ? this.i.push(c, f + k, f + k + 1) : this.i.push(c, f + k + 1, f + k); } this.pop();
  }
  cyl(x, y0, z, r0, y1, r1, n, color, kind = TRIM, cap = true, wrap = null) {
    n = few(n, Math.max(r0, r1) * 2);
    this.col(color); const base = this.n; for (let k = 0; k <= n; k++) { const a = k / n * 2 * PI, u = wrap ? mix(wrap[0], wrap[2], k / n) : a * r0; this.v(x + Math.sin(a) * r0, y0, z + Math.cos(a) * r0, kind, u, wrap ? wrap[1] : y0); this.v(x + Math.sin(a) * r1, y1, z + Math.cos(a) * r1, kind, u, wrap ? wrap[3] : y1); }
    for (let k = 0; k < n; k++) { const a = base + k * 2; this.i.push(a, a + 2, a + 3, a, a + 3, a + 1); }
    if (cap) for (const [y, r, s] of [[y0, r0, -1], [y1, r1, 1]]) if (r > .02) { const kk = kind === SIGN ? TRIM : kind, c = this.v(x, y, z, kk, 0, 0), f = this.n; for (let k = 0; k <= n; k++) { const a = k / n * 2 * PI; this.v(x + Math.sin(a) * r, y, z + Math.cos(a) * r, kk, Math.sin(a) * r, Math.cos(a) * r); } for (let k = 0; k < n; k++) s > 0 ? this.i.push(c, f + k, f + k + 1) : this.i.push(c, f + k + 1, f + k); }
  }
  geom(g, color, kind = TRIM, m = null) { if (m) this.push(m); this.col(color); const P = g.attributes.position, T = g.attributes.uv, base = this.n; for (let i = 0; i < P.count; i++) this.v(P.getX(i), P.getY(i), P.getZ(i), kind, T ? T.getX(i) : 0, T ? T.getY(i) : 0); if (g.index) for (const i of g.index.array) this.i.push(base + i); else for (let i = 0; i < P.count; i++) this.i.push(base + i); if (m) this.pop(); }
  // a figure modelled somewhere else that brings its own paint: [{ g, kind }], g with position, normal, color, uv and an index
  stamp(parts, m = null, tint = null) { this.own = true; if (m) this.push(m); const t = tint ? new THREE.Color(tint) : null, nm = new THREE.Matrix3().getNormalMatrix(this.m); for (const { g, kind } of parts) { const P = g.attributes.position, K = g.attributes.color, T = g.attributes.uv, N = g.attributes.normal, base = this.n; for (let i = 0; i < P.count; i++) { _v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.nn.push(_v.x, _v.y, _v.z); } this.nr.push([base, P.count]); for (let i = 0; i < P.count; i++) { _c.setRGB(K.getX(i), K.getY(i), K.getZ(i)); if (t) _c.multiply(t); this.v(P.getX(i), P.getY(i), P.getZ(i), kind, T.getX(i), T.getY(i)); } for (const i of g.index.array) this.i.push(base + i); } if (m) this.pop(); this.own = false; }
  oval(x, y, z, sx, sy, sz, color, kind = SKIN, a = 12, h = 8) { const big = Math.max(sx, sy, sz); this.geom(ball(few(a, big), few(h, big, 4)), color, kind, _m.clone().makeScale(sx, sy, sz).setPosition(x, y, z)); }
  // a ball with corners: e 1 is a ball, .5 is a pillow, .2 is nearly a box
  chunk(x, y, z, sx, sy, sz, color, kind = KIND.TOY, e = .62, a = 14, h = 9) { const big = Math.max(sx, sy, sz); this.geom(pillow(few(a, big), few(h, big, 4), e), color, kind, _m.clone().makeScale(sx, sy, sz).setPosition(x, y, z)); }
  // a rope of a thing: through these points, this thick at each
  tube(P, r, color, kind = KIND.TOY, n = 7) { for (let i = 0; i < P.length - 1; i++) this.pole(P[i], P[i + 1], r[i], r[i + 1], color, kind, n); for (let i = 1; i < P.length - 1; i++) this.oval(...P[i], r[i], r[i], r[i], color, kind, n, 5); }
  tor(x, y, z, r, t, color, kind = KIND.RUBBER, rx = PI / 2, a = 9, n = 26, arc = 2 * PI) { this.geom(new THREE.TorusGeometry(r, t, few(a, t, 5), few(n, r, 10), arc), color, kind, new THREE.Matrix4().makeRotationX(rx).setPosition(x, y, z)); }
  // a flat outline pulled out to z = +-w, its rim rounded off
  slab(pts, w, bev, color, kind = PAINT, nar = () => 1) {
    const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), { shape } = sh.extractPoints(1), cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
    const inn = shape.map(p => [cx + (p.x - cx) * (1 - bev * .55), cy + (p.y - cy) * (1 - bev)]), F = THREE.ShapeUtils.triangulateShape(inn.map(p => new THREE.Vector2(...p)), []); this.col(color); const rim = shape.map(p => [p.x, p.y]), L = [], ring = (P, z) => P.map(([x, y]) => this.v(x, y, z * nar(y), kind, x, y)); L.push(ring(inn, -w), ring(rim, -w * .9), ring(rim, w * .9), ring(inn, w));
    for (let r = 0; r < 3; r++) for (let i = 0; i < rim.length; i++) { const j = (i + 1) % rim.length; this.i.push(L[r][i], L[r + 1][i], L[r + 1][j], L[r][i], L[r + 1][j], L[r][j]); } for (const [a, b, c] of F) this.i.push(L[3][a], L[3][b], L[3][c], L[0][a], L[0][c], L[0][b]);
  }
  sign(id, x0, y0, x1, y1, z, kind = SIGN, color = '#ffffff') { this.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], color, kind, this.AT[id] || [0, 0, 0, 0]); }
  // rings of points joined up: hulls, necks, sails, anything lofted. Every ring has the same count. open: the ring is a strip
  loft(rings, color, kind = PAINT, open = false, cap = !open) {
    const n = rings[0].length, N = n + (open ? 0 : 1); let w = 0; const base = this.n;
    rings.forEach((r, k) => { if (k) w += Math.hypot(...r[0].map((v, i) => v - rings[k - 1][0][i])); this.col(Array.isArray(color) && Array.isArray(color[0]) ? color[k] : color); let u = 0; for (let i = 0; i < N; i++) { const p = r[i % n], q = r[(i + n - 1) % n]; if (i) u += Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); this.v(...p, kind, w, u); } });
    for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < N - 1; i++) { const a = base + k * N + i, b = a + N; this.i.push(a, a + 1, b, b, a + 1, b + 1); }
    if (cap) for (const [r, s] of [[rings[0], 1], [rings.at(-1), 0]]) { const m = [0, 1, 2].map(i => r.reduce((a, p) => a + p[i], 0) / n), c = this.v(...m, kind, 0, 0), f = this.n; for (const p of r) this.v(...p, kind, p[0] - m[0], p[1] - m[1]); for (let i = 0; i < n; i++) { const j = (i + 1) % n; s ? this.i.push(c, f + j, f + i) : this.i.push(c, f + i, f + j); } }
  }
  // a level's own part list (parts.js), in this paint: it stays exactly where the collider is. A part may say `kind`
  parts(list, kind = KIND.CLAY) {
    for (const p of list) if (!p.hide) { const K = p.glow ? KIND.NEON : p.kind ?? kind, { sx: a, sy: b, sz: c } = p; this.push(new THREE.Matrix4().compose(new THREE.Vector3(p.x, p.y, p.z), new THREE.Quaternion(p.q.x, p.q.y, p.q.z, p.q.w), new THREE.Vector3(1, 1, 1)));
      if (p.k === 'ball') this.oval(0, 0, 0, a, b, c, p.c, K); else if (p.k === 'cyl' || p.k === 'cone') { this.push(new THREE.Matrix4().makeScale(1, 1, c / a)); if (p.four) { const w = a, T = [0, b, 0], Q = [[-w, -b, w], [w, -b, w], [w, -b, -w], [-w, -b, -w]]; for (let i = 0; i < 4; i++) this.tri(Q[i], Q[(i + 1) % 4], T, p.c, K); } else this.cyl(0, -b, 0, a, b, p.k === 'cone' ? .01 : a * (p.top ?? 1), 10, p.c, K); this.pop(); }
      else { this.box(-a, -b, -c, a, b, c, p.c, K); if (p.k === 'sign' && this.AT[p.text]) this.sign(p.text, -a, -b, a, b, c + .02); } this.pop(); }
    return this;
  }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(this.t, 4)); g.setAttribute('aW', new THREE.Float32BufferAttribute(this.w, 4)); g.setIndex(this.i); g.computeVertexNormals(); { const N = g.attributes.normal.array; let o = 0; for (const [a, c] of this.nr) { for (let i = 0; i < c * 3; i++) N[a * 3 + i] = this.nn[o + i]; o += c * 3; } } g.computeBoundingSphere(); g.userData.wet = this.feet; return g; }
}


// ── house parts ────────────────────────────────────────────────────────────
// a wall with real holes in it. holes: { x0, y0, x1, y1, lit, door }
export function wall(b, rnd, x0, x1, y0, y1, z, color, kind, holes, trim, o = {}) {
  const xs = [...new Set([x0, x1, ...holes.flatMap(h => [h.x0, h.x1])])].sort((a, b) => a - b), ys = [...new Set([y0, y1, ...holes.flatMap(h => [h.y0, h.y1])])].sort((a, b) => a - b);
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) { const a = xs[i], c = xs[i + 1], d = ys[j], e = ys[j + 1], mx = (a + c) / 2, my = (d + e) / 2; if (holes.some(h => mx > h.x0 && mx < h.x1 && my > h.y0 && my < h.y1)) continue; b.quad([a, d, z], [c, d, z], [c, e, z], [a, e, z], color, kind, [a, d, c, e]); }
  for (const h of holes) { const { x0: a, x1: c, y0: d, y1: e } = h, g = z - .14, f = o.frame ?? .13, dark = '#3a332c'; b.quad([a, d, g], [a, d, z], [a, e, z], [a, e, g], dark); b.quad([c, d, z], [c, d, g], [c, e, g], [c, e, z], dark); b.quad([a, e, z], [c, e, z], [c, e, g], [a, e, g], dark);
    if (h.door) { b.quad([a, d, g], [c, d, g], [c, e, g], [a, e, g], h.door, KIND.BOARD, [a, d, c, e]); b.oval(c - .14, mix(d, e, .48), g + .05, .04, .04, .04, '#d8b04a', PAINT, 6, 5); }
    else { b.quad([a, d, g], [c, d, g], [c, e, g], [a, e, g], [rnd(), h.lit ?? 0, 0], KIND.GLASS, [0, 0, 1, 1]); const t = .03, nx = c - a > 1 ? 2 : 1; for (let i = 1; i <= nx; i++) if (i < nx || nx === 1) { const x = nx === 1 ? (a + c) / 2 : mix(a, c, i / nx); b.box(x - t, d, g, x + t, e, g + .07, trim, TRIM, 'bu'); } for (const k of [.36, .7]) b.box(a, mix(d, e, k) - t * .8, g, c, mix(d, e, k) + t * .8, g + .06, trim, TRIM, 'blr'); }
    b.box(a - f, d - f, z - .02, a, e + f, z + .06, trim, TRIM, 'b'); b.box(c, d - f, z - .02, c + f, e + f, z + .06, trim, TRIM, 'b'); b.box(a - f - .05, e, z - .02, c + f + .05, e + f * 1.2, z + .09, trim, TRIM, 'b'); if (!h.door) b.box(a - f - .05, d - f, z - .02, c + f + .05, d, z + .12, trim, TRIM, 'b'); }
}
// a gable roof whose ridge runs along x: the long side faces you
export function gable(b, w, y, rise, dep, over, roof, wallC, kind, trim, rk = KIND.TIN) {
  const h = w / 2, D = dep / 2, sl = rise / D, e = over, t = .12; for (const s of [-1, 1]) { const lo = [y - e * sl, s * (D + e)]; const a = [-h - e, lo[0] + t, lo[1]], c = [h + e, lo[0] + t, lo[1]], len = Math.hypot(D + e, rise + e * sl); const Q = [a, c, [h + e, y + rise + t, 0], [-h - e, y + rise + t, 0]]; b.quad(...(s > 0 ? Q : [Q[1], Q[0], Q[3], Q[2]]), roof, rk, [0, 0, w + 2 * e, len]);
    b.quad([-h - e, lo[0] - .06, lo[1] + s * .01], [h + e, lo[0] - .06, lo[1] + s * .01], [h + e, lo[0] + t + .02, lo[1] + s * .01], [-h - e, lo[0] + t + .02, lo[1] + s * .01], trim); b.quad([-h - e, lo[0], lo[1]], [h + e, lo[0], lo[1]], [h + e, y + rise, 0], [-h - e, y + rise, 0], '#4a4038', PLANK, null, .6);
    for (const k of [-1, 1]) { const x = k * (h + e) + k * .01; b.quad([x, lo[0] - .1, lo[1]], [x, y + rise - .1, 0], [x, y + rise + t + .03, 0], [x, lo[0] + t + .03, lo[1]], trim); } }
  for (const k of [-1, 1]) b.tri([k * h, y, D], [k * h, y, -D], [k * h, y + rise, 0], wallC, kind);
}

// ── where things meet the water ────────────────────────────────────────────
// One picture laid over the river, for what stays put. R is white water round something standing or floating in it,
// G is how dark it lies there. What moves (rafts, legs) is handed to the water one by one, every frame.
const S0 = -40, MOVING = [8, 4];
export class Marks {
  constructor(R, phone) {
    this.R = R; let hw = 0; for (let s = -30; s < R.LENGTH + R.RUNOUT; s += 3) hw = Math.max(hw, R.halfW(s));
    this.len = R.LENGTH + R.RUNOUT + 100; this.wide = 2 * hw + 6; this.w = Math.min(320, Math.ceil(this.wide / (phone ? .24 : .14))); this.h = phone ? 2048 : 4096; this.d = new Uint8Array(this.w * this.h * 2);
  }
  /** f(x, z, across, s) gives [white 0..1, dark 0..1] for every point of that box */
  put(x0, x1, z0, z1, f) { const { R, d, w: CW, h: CH, len, wide } = this, j0 = Math.max(0, Math.floor((-z1 - S0) / len * CH)), j1 = Math.min(CH - 1, Math.ceil((-z0 - S0) / len * CH));
    for (let j = j0; j <= j1; j++) { const s = S0 + (j + .5) / CH * len, c = R.cx(s), i0 = Math.max(0, Math.floor(((x0 - c) / wide + .5) * CW)), i1 = Math.min(CW - 1, Math.ceil(((x1 - c) / wide + .5) * CW)); for (let i = i0; i <= i1; i++) { const o = (j * CW + i) * 2, a = ((i + .5) / CW - .5) * wide, q = f(c + a, -s, a, s); if (!q) continue; const [w, k] = q; if (w > 0) d[o] = Math.min(255, Math.max(d[o], w * 255) + Math.min(d[o], w * 255) * .35); if (k > 0) d[o + 1] = Math.max(d[o + 1], Math.min(1, k) * 255); } } return this; }
  flow(s) { const l = Math.hypot(this.R.dcx(s), 1); return [this.R.dcx(s) / l, -1 / l]; }
  /** a post, a leg, a stone: r thick at the waterline */
  post(x, z, r) { const [fx, fz] = this.flow(-z), q = clamp(this.R.speed(-z) / 7, .35, 1), L = (1.4 + r * 9) * q, m = L + 1; return this.put(x - m, x + m, z - m, z + m, (X, Z) => { const dx = X - x, dz = Z - z, d = Math.hypot(dx, dz), a = dx * fx + dz * fz, c = Math.abs(dx * fz - dz * fx); let w = .95 * q * Math.exp(-(((d - r) / (.13 + r * .25)) ** 2)) * (a < 0 ? 1 : .7); if (a > 0 && a < L) w = Math.max(w, .62 * q * (1 - a / L) * Math.exp(-(((c - r - a * .3) / (.11 + a * .05)) ** 2))); return [w, .55 * Math.exp(-Math.max(0, d - r) * 5)]; }); }
  /** a long thing lying in it: half length L along (fx, fz), half width H */
  hull(x, z, L, H, fx, fz) { const [gx, gz] = this.flow(-z), q = clamp(this.R.speed(-z) / 6, .45, 1), m = L + 5; return this.put(x - m, x + m, z - m, z + m, (X, Z) => { const dx = X - x, dz = Z - z, a = Math.abs(dx * fx + dz * fz) - L, c = Math.abs(dx * fz - dz * fx) - H, d = Math.hypot(Math.max(a, 0), Math.max(c, 0)) + Math.min(0, Math.max(a, c)), al = dx * gx + dz * gz, cr = Math.abs(dx * gz - dz * gx), up = clamp(-al / L, 0, 1);
    const n = .7 + .3 * Math.sin(X * 2.7 + Z * 1.9) * Math.sin(Z * 3.1 - X); let w = d > -.35 ? (.72 + .4 * up) * q * n * Math.exp(-((Math.max(0, d) / (.22 + .4 * up)) ** 2)) : .4; const k = al - L * .4; if (k > 0 && k < 6) w = Math.max(w, .5 * q * n * (1 - k / 6) * Math.exp(-(((cr - H - .3 - k * .22) / .3) ** 2))); return [w, .8 * Math.exp(-Math.max(0, d) * 1.7)]; }); }
  /** the soft white edge of both banks, and the shade under them */
  banks(k = 1) { const { R } = this, g = Float32Array.from({ length: 4096 }, R.mulberry(5)), at = (i, j) => g[(i * 37 + j * 113) & 4095], no = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); return mix(mix(at(i, j), at(i + 1, j), a), mix(at(i, j + 1), at(i + 1, j + 1), a), b); }, st = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
    let last = null, hw = 0, wob = 0, rp = 0; return this.put(-1e4, 1e4, -(S0 + this.len), -S0, (X, Z, a, s) => { if (s !== last) { last = s; hw = R.halfW(s); wob = -.5 + .5 * no(s * .8, 3); rp = R.rapid(s); } const e = Math.abs(a) - hw; if (e < -2.4 || e > 2.5) return null; return [k * (.14 + .34 * no(a * 1.3 + 40, s * .35) + .5 * rp) * st(wob, .3, e), .45 * st(-2.4, .4, e)]; }); }
  copy() { const m = Object.create(Marks.prototype); return Object.assign(m, this, { d: this.d.slice() }); }
  tex() { const t = new THREE.DataTexture(this.d, this.w, this.h, THREE.RGFormat); t.unpackAlignment = 1; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; }
}
// The river's own water (whitewater.js) with those marks in it, and the fires lying on it. The plain one is put back afterwards.
const IN_WATER = (n, fires) => [`varying vec2 vBk; uniform sampler2D tWet; uniform vec2 uBank; uniform vec4 uHullA[${n}], uHullB[${n}];${fires ? ` uniform vec4 uFire[${fires}]; uniform vec3 uFireC;` : ''}`, `
  // the picture is fine across the river and coarse along it, so its streaks have ruled sides: read it through a wobble
  vec2 wv = texture2D(tFoam, vWp.xz * vec2(.17, .12) + .6).rg - .5, wv2 = texture2D(tFoam, vWp.xz * vec2(.06, .05) + .2).gr - .5, wob = wv * vec2(.8, 1.6) + wv2 * vec2(1.5, 3.);
  vec2 stood = vec2(texture2D(tWet, vBk + wob * uBank).r, texture2D(tWet, vBk).g);
  { vec2 go = length(vFlow) > .3 ? normalize(vFlow) : vec2(0., -1.), here = vWp.xz + wob * .22; float qk = clamp(speed / 6., .45, 1.);
    for (int i = 0; i < ${n}; i++) { vec4 h = uHullB[i]; if (h.z <= 0.) continue; vec2 o = here - uHullA[i].xy, f = uHullA[i].zw; float far2 = h.x + h.y + 6.; if (dot(o, o) > far2 * far2) continue;
      vec2 e = vec2(abs(dot(o, f)) - h.x, abs(o.x * f.y - o.y * f.x) - h.y); float d = length(max(e, 0.)) + min(0., max(e.x, e.y)), al = dot(o, go), cr = abs(o.x * go.y - o.y * go.x), up = clamp(-al / h.x, 0., 1.), k = al - h.x * .4, q = max(0., d) / (.22 + .4 * up);
      float w = d > -.35 ? (.72 + .4 * up) * qk * exp(-q * q) : .4; if (k > 0. && k < 6.) { float t = (cr - h.y - .3 - k * .22) / .3; w = max(w, .5 * qk * (1. - k / 6.) * exp(-t * t)); }
      stood = max(stood, vec2(w, .8 * exp(-max(0., d) * 1.7)) * h.z); } }
  amount = max(amount, stood.r * (.62 + .6 * wide.r)); amount = min(amount + stood.r * .15, 1.);
  float shade = 1. - .55 * stood.g;`, fires ? `
  for (int i = 0; i < ${fires}; i++) { vec3 f = uFire[i].xyz - vWp; float L = length(f); vec3 rr = reflect(-toEye, normalize(N + vec3(rip.x * .55, 0., rip.y) * (chop * 1.5))); float k = pow(max(dot(normalize(rr * vec3(1.,.45,1.)), normalize(f * vec3(1.,.45,1.))), 0.), 150.); water += uFireC * uFire[i].w * (k * 1.5 + .035 * exp(-L * .07)) * smoothstep(95., 20., L); }` : ''];
function wetWater(white, map, fires, phone) {
  const n = MOVING[phone ? 1 : 0], plain = white.mesh.material, geo = white.mesh.geometry, bank = new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2).setUsage(THREE.DynamicDrawUsage), R = map.R, cols = white.cols, tex = map.tex();
  const u = { tWet: { value: tex }, uBank: { value: new THREE.Vector2(1 / map.wide, 1 / map.len) }, uHullA: { value: Array.from({ length: n }, () => new THREE.Vector4()) }, uHullB: { value: Array.from({ length: n }, () => new THREE.Vector4()) }, uFire: { value: fires.map(f => new THREE.Vector4(f.at[0], f.at[1], f.at[2], f.k ?? 1)) }, uFireC: { value: new THREE.Color(1, .36, .07) } };
  const m = new THREE.MeshLambertMaterial({ transparent: true }), [pars, foam, glow] = IN_WATER(n, fires.length);
  m.onBeforeCompile = sh => {
    plain.onBeforeCompile(sh); Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('attribute vec4 aState;', 'attribute vec4 aState; attribute vec2 aBank; varying vec2 vBk;').replace('vState = aState;', 'vState = aState; vBk = aBank;');
    sh.fragmentShader = sh.fragmentShader.replace('varying vec4 vState;', pars + '\nvarying vec4 vState;').replace('float shade = 1.;', foam).replace('// ── foam: white in the sun', glow + '\n  // ── foam: white in the sun');
  };
  m.customProgramCacheKey = () => 'look-water' + n + fires.length + (phone ? 'p' : 'd');
  geo.setAttribute('aBank', bank); white.mesh.material = m;
  const lay = white._surface;                                // whoever asks for the sheet (one lens or four) gets this with it
  white._surface = function () { lay.call(this); const P = this.P, B = bank.array; for (let i = 0; i < B.length / 2; i += cols) { const c = R.cx(-P[(i + (cols >> 1)) * 3 + 2]); for (let k = i; k < i + cols; k++) { B[k * 2] = (P[k * 3] - c) / map.wide + .5; B[k * 2 + 1] = (-P[k * 3 + 2] - S0) / map.len; } } bank.needsUpdate = true; };
  return { n, A: u.uHullA.value, B: u.uHullB.value, fire: u.uFireC.value, free() { delete white._surface; geo.deleteAttribute('aBank'); white.mesh.material = plain; m.dispose(); tex.dispose(); } };
}

// ── fire, smoke, steam, dust, light beams ──────────────────────────────────
const NOISE = `float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }`;
// each puff: where it starts, which way it goes, how big, how thick, its colour, and how long it lives
function puffs(list, time, clock = null) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 2, 1, 3, 2]);
  const put = (name, k, f) => g.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(f)), k));
  put('aAt', 3, p => p.at); put('aGo', 3, p => p.go); put('aSz', 4, p => [p.r0, p.r1, p.a, p.birth ?? p.seed]); put('aCo', 4, p => [...p.col, p.birth === undefined ? p.life : -p.life]); g.instanceCount = list.length;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uTime: time, uT: clock || time, uP: { value: list[0]?.every || 1e5 }, ...U }, transparent: true, depthWrite: false,
    vertexShader: `uniform float uT, uP; attribute vec3 aAt, aGo; attribute vec4 aSz, aCo; varying vec2 q; varying float vA, vP, vF, vD; varying vec3 vC; uniform float uTime;
void main(){ q = position.xy; float f = aCo.w > 0. ? fract(uTime / aCo.w + aSz.w) : aCo.w < 0. ? mod(uT - aSz.w, uP) / -aCo.w : aSz.w; if (f >= 1.) { gl_Position = vec4(3., 3., 3., 1.); vA = vP = vF = vD = 0.; vC = vec3(0.); return; } vF = f; vP = aSz.w * 17.; vC = aCo.rgb; float e = 1. - pow(1. - f, 1.6);
  vec3 p = aAt + aGo * vec3(f * f * .5 + f * .5, e, f * f * .5 + f * .5) + vec3(sin(f * 5. + vP) * .18, 0., cos(f * 4. + vP) * .14) * (.4 + 2. * f);
  vA = aSz.z * smoothstep(0., .10, f) * pow(1. - f, 1.15); vec4 m = modelViewMatrix * vec4(p, 1.); vD = -m.z; if (vD > 170.) { gl_Position = vec4(3., 3., 3., 1.); return; } float r = mix(aSz.x, aSz.y, pow(f, .7)), t = vP + f * 1.1; m.xy += mat2(cos(t), -sin(t), sin(t), cos(t)) * position.xy * r; gl_Position = projectionMatrix * m; }`,
    fragmentShader: UNI + NOISE + `varying vec2 q; varying float vA, vP, vF, vD; varying vec3 vC;
void main(){ float d = length(q), k = n(q * 1.7 + vP) * .6 + n(q * 4.1 + vP * 2.) * .4, a = smoothstep(1., .35, d + (k - .5) * .75); if (a <= .01) discard;
  float up = .5 + .5 * clamp(q.y * .8 + q.x * .35 + (k - .5) * 1.4, -1., 1.); vec3 lit = uSkyC * mix(.55, .95, up) + uSunC * mix(.12, .62, up * up) + uGndC * .12;
  gl_FragColor = vec4(vC * lit, a * vA * smoothstep(1.2, 4., vD));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` })); m.frustumCulled = false; m.renderOrder = 6; return m;
}
function flames(list, time) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 2, 0, 1, 2, 0], 3)); g.setIndex([0, 1, 2, 1, 3, 2]);
  g.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(f => f.at)), 3)); g.setAttribute('aSz', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(f => [f.w, f.h, f.seed, f.kind || 0])), 4)); g.instanceCount = list.length;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uTime: time, ...U }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `attribute vec3 aAt; attribute vec4 aSz; varying vec2 q; varying float vP, vK; void main(){ q = position.xy; vP = aSz.z; vK = aSz.w; vec4 m = modelViewMatrix * vec4(aAt, 1.); vec3 up = (viewMatrix * vec4(0.,1.,0.,0.)).xyz; m.xyz += vec3(1.,0.,0.) * position.x * aSz.x + up * (vK > .5 ? position.y - 1. : position.y * .5) * aSz.y; gl_Position = projectionMatrix * m; }`,
    fragmentShader: UNI + NOISE + `varying vec2 q; varying float vP, vK; uniform float uTime;
void main(){ vec3 c; float a;
  if (vK > .5) { float r = length(vec2(q.x, q.y - 1.)); a = pow(max(0., 1. - r), 2.2); c = vec3(1., .42, .10) * a * .55; gl_FragColor = vec4(c, 0.); }
  else { float y = q.y * .5, t = uTime * 1.9 + vP * 9.; float w = (n(vec2(q.x * 1.6 + vP * 7., y * 2.4 - t)) - .5) * (.3 + 1.1 * y) + (n(vec2(q.x * 4. + vP, y * 5. - t * 1.7)) - .5) * .5 * y;
    float body = (1. - y) * (.35 + 1.3 * smoothstep(0., .22, y)) * .86; float e = body - abs(q.x + w * .9) * (1. + .25 * y); float s1 = smoothstep(.0, .05, e), s2 = smoothstep(.20, .25, e), s3 = smoothstep(.42, .48, e - y * .15); a = s1 * smoothstep(1., .9, y);
    c = mix(vec3(1.05, .17, .02), vec3(1.5, .52, .05), s2); c = mix(c, vec3(1.7, 1.15, .42), s3); gl_FragColor = vec4(c * a, a * .92); }
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` })); m.frustumCulled = false; m.renderOrder = 5; return m;
}
function beams(list) {                  // a lamp's light in dusty air: a cone, bright at the lamp
  const P = [], A = [], I = []; for (const { from, dir, r, len, k } of list) { const d = new THREE.Vector3(...dir).normalize(), x = new THREE.Vector3(0, 1, 0).cross(d).normalize(), y = d.clone().cross(x), n = 14, b = P.length / 3; for (let i = 0; i <= n; i++) { const a = i / n * 2 * PI; for (const [f, q] of [[0, .16], [1, r]]) { P.push(from[0] + d.x * len * f + (x.x * Math.cos(a) + y.x * Math.sin(a)) * q, from[1] + d.y * len * f + (x.y * Math.cos(a) + y.y * Math.sin(a)) * q, from[2] + d.z * len * f + (x.z * Math.cos(a) + y.z * Math.sin(a)) * q); A.push(x.x * Math.cos(a) + y.x * Math.sin(a), x.y * Math.cos(a) + y.y * Math.sin(a), x.z * Math.cos(a) + y.z * Math.sin(a), f, k); } } for (let i = 0; i < n; i++) { const o = b + i * 2; I.push(o, o + 1, o + 3, o, o + 3, o + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); const N = [], F = []; for (let i = 0; i < A.length; i += 5) { N.push(A[i], A[i + 1], A[i + 2]); F.push(A[i + 3], A[i + 4]); } g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aF', new THREE.Float32BufferAttribute(F, 2)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute vec2 aF; varying vec2 f; varying vec3 N, E; void main(){ f = aF; vec4 m = modelViewMatrix * vec4(position,1.); N = normalMatrix * normal; E = -m.xyz; gl_Position = projectionMatrix * m; }',
    fragmentShader: 'varying vec2 f; varying vec3 N, E; void main(){ float e = abs(dot(normalize(N), normalize(E))); gl_FragColor = vec4(vec3(1.,.90,.62) * pow(e, 1.6) * pow(1. - f.x, 1.7) * f.y, 1.); }' })); m.frustumCulled = false; m.renderOrder = 6; return m;
}


// ── plants any river can use. (rnd, far): far is the cheap one for the distance ──
/** from here on everything this Buf is given is in this colour. Hands back the way out */
export const dyed = (b, c) => { const v = b.v, k = new THREE.Color(c); b.v = (x, y, z, r, g, l, h, m) => v.call(b, x, y, z, r * k.r, g * k.g, l * k.b, h, m); return () => { b.v = v; }; };
/** a palm: leaning ringed trunk, a crown of arching fronds, a bunch of fruit under it. About 6 m */
export function palm(rnd, far, leaf = '#5f9438') {
  const b = new Buf(), H = 5.4 + rnd() * .9, lean = .5 + rnd() * .9, at = f => [lean * f * f, H * f, .1 * Math.sin(f * 5)], n = far ? 4 : 8, bark = [new THREE.Color('#a9835a'), new THREE.Color('#7f5f42')];
  for (let k = 0; k < n; k++) { const f = k / n, g = (k + 1) / n, r = .24 - .11 * f; limb(b, rnd, at(f), at(g), r * (far ? 1 : .86), (.24 - .11 * g) * (far ? 1 : 1.14), bark[far ? 0 : k % 2], far ? 4 : 6); }
  const [cx, cy, cz] = at(1), N = far ? 8 : 13;
  const plain = dyed(b, leaf);
  for (let i = 0; i < N; i++) { const a = i * 2.4 + rnd() * .3, up = i < N * .4 ? .75 : .15 - .25 * rnd(), L = 2.1 + rnd() * .5, ca = Math.cos(a), sa = Math.sin(a), S = far ? 3 : 6, tone = .72 + .4 * rnd(); let last = null;
    for (let k = 0; k <= S; k++) { const f = k / S, d = L * (f - .10 * f * f), y = cy + L * (up * f * 1.1 - (.62 + .3 * up) * f * f), w = (far ? .34 : .40) * Math.sin(Math.min(1, f * 1.5 + .12) * 1.57) * (1 - f * f * .85), sag = w * .55, l = tone * (.62 + .55 * f), x = cx + ca * d, z = cz + sa * d;
      const row = [b.v(x - sa * w, y - sag, z + ca * w, l * .92, l * .95, l * .8), b.v(x, y + .03, z, l * 1.16, l * 1.14, l * .9), b.v(x + sa * w, y - sag, z - ca * w, l * .92, l * .95, l * .8)];
      if (last) for (const [p, q] of [[0, 1], [1, 2]]) { if (far) { b.tri(last[p], row[p], last[q]); b.tri(last[q], row[p], row[q]); } else { b.tri(last[p], row[1], last[1]); const o = p ? 2 : 0; b.tri(last[1], row[1], row[o]); if (k % 2) b.tri(last[o], last[1], row[o]); } }      // near ones are cut into leaves along the edge
      last = row; } }
  plain();
  if (!far) for (let i = 0; i < 7; i++) { const a = i * .9, q = b.n, r = .13, x = cx + Math.cos(a) * .26, z = cz + Math.sin(a) * .26, y = cy - .32 - .12 * (i % 3); for (const [X, Y, Z, l] of [[0, r, 0, 1], [r, 0, 0, .8], [0, 0, r, .85], [-r, 0, 0, .7], [0, 0, -r, .7], [0, -r, 0, .45]]) b.v(x + X, y + Y, z + Z, 1.5 * l, .62 * l, .18 * l); for (const [A, B, C] of [[0, 2, 1], [0, 3, 2], [0, 4, 3], [0, 1, 4], [5, 1, 2], [5, 2, 3], [5, 3, 4], [5, 4, 1]]) b.tri(q + A, q + B, q + C); }
  return b.geo();
}
export function reeds(rnd, leaf = '#8f9a4a') {        // reeds, tall, bending one way, brown plumes on some
  const b = new Buf(); dyed(b, leaf);
  for (let i = 0; i < 17; i++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * .85, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 1.25 + rnd() * .95, ln = .12 + rnd() * .3, w = .026 + rnd() * .012, t = rnd() * 3.14, cx = Math.cos(t) * w, cz = Math.sin(t) * w, l = .6 + rnd() * .5;
    const p0 = b.v(x - cx, -.4, z - cz, l * .5, l * .5, l * .4), p1 = b.v(x + cx, -.4, z + cz, l * .5, l * .5, l * .4), m0 = b.v(x - cx + ln * .35, h * .6, z - cz, l, l, l * .8), m1 = b.v(x + cx + ln * .35, h * .6, z + cz, l, l, l * .8), tp = b.v(x + ln, h, z, l * 1.2, l * 1.2, l * .9); b.tri(p0, p1, m0); b.tri(p1, m1, m0); b.tri(m0, m1, tp);
    if (i % 3 === 0) { const c = [.95, .62, .42]; const k = b.v(x + ln, h - .1, z, ...c), q = [b.v(x + ln - .05, h + .12, z, ...c), b.v(x + ln + .06, h + .14, z + .04, ...c), b.v(x + ln + .10, h + .42, z, ...c)]; b.tri(k, q[1], q[0]); b.tri(q[0], q[1], q[2]); }
    else { const s = rnd() < .5 ? 1 : -1, y = h * (.35 + rnd() * .3), q = [b.v(x + ln * .3, y, z, l, l, l * .8), b.v(x + ln * .3 + s * .3, y + .34, z + .1, l * 1.1, l * 1.1, l * .8), b.v(x + ln * .3 + s * .02, y + .1, z + .03, l, l, l * .8)]; b.tri(q[0], q[1], q[2]); } }
  return b.geo();
}
export function tuft(rnd, leaf = '#7f9a3e') { const b = new Buf(); dyed(b, leaf); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28 + rnd(), l = .5 + rnd() * .5, w = .05, ca = Math.cos(a), sa = Math.sin(a), k = .55 + rnd() * .5; const p = [b.v(-sa * w, 0, ca * w, k * .5, k * .5, k * .4), b.v(sa * w, 0, -ca * w, k * .5, k * .5, k * .4), b.v(ca * l * .45, l * (.7 + rnd() * .3), sa * l * .45, k * 1.15, k * 1.15, k * .9)]; b.tri(p[0], p[1], p[2]); } return b.geo(); }
export function pads(rnd, leaf = '#5f9a4a') { const b = new Buf(); dyed(b, leaf); for (let i = 0; i < 9; i++) { const a = rnd() * 6.28, d = Math.sqrt(rnd()) * 1.3, x = Math.cos(a) * d, z = Math.sin(a) * d, r = .2 + rnd() * .16, n = 8, t = rnd() * 6, c = b.v(x, .035, z, .75, .8, .6), R0 = []; for (let k = 0; k < n; k++) { const q = t + .25 + k / (n - 1) * 5.8; R0.push(b.v(x + Math.cos(q) * r, .05, z + Math.sin(q) * r, 1, 1, .85)); } for (let k = 0; k < n - 1; k++) b.tri(c, R0[k + 1], R0[k]); if (i < 3) for (let k = 0; k < 6; k++) { const q = k / 6 * 6.28; const p = [b.v(x, .07, z, 1.6, 1.3, .5), b.v(x + Math.cos(q) * .14, .2, z + Math.sin(q) * .14, 2.3, 2.1, 1.9), b.v(x + Math.cos(q + .8) * .11, .13, z + Math.sin(q + .8) * .11, 2.2, 2, 1.8)]; b.tri(p[0], p[2], p[1]); } } return b.geo(); }


// ── the kit itself ─────────────────────────────────────────────────────────
const V = new THREE.Vector3(), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), S = new THREE.Vector3(), C = new THREE.Color(), Y = new THREE.Vector3(0, 1, 0);
let kept = { id: '', made: new Map() };                    // one river's worth, so racing it again costs nothing
export class LookKit {
  constructor(view, add, R) {
    LEAN = view.phone; this.view = view; this.R = R; this.phone = view.phone; this.time = view.fallTime; this.sim = view.sim; this.add = add; this.near = view.phone ? -70 : -46; this.far = view.phone ? 150 : 180;
    this.AT = {}; this.mats = new Map(); this.loose = []; this.feet = []; this.fires = []; this.sway = new Map(); this.wet = null;
    const id = R.id + (view.phone ? 'p' : 'd'); if (kept.id !== id) kept = { id, made: new Map() };
  }
  /** work something out once and keep it until another river is drawn: geometry above all */
  keep(name, make) { if (!kept.made.has(name)) kept.made.set(name, make()); return kept.made.get(name); }
  rnd(seed = 1) { return this.R.mulberry(seed); }
  /** this level's own boards. Call it first: the painted material and b.sign(id, ...) read it */
  signs(list) { const { t, AT } = sheet(list, this.phone); this.loose.push(t); this.sheet = t; this.AT = AT; return this; }

  // ── building ──
  /** draw(b) with a Kit. o.at: 'river' is the world itself (the default); 'float' is a thing round 0, 0, 0 whose y = 0 is
   *  the waterline; 'land' is a thing round 0, 0, 0 standing dry on y = 0 */
  build(draw, o = {}) { const at = o.at || 'river', b = new Kit(this.R, this.AT, at === 'river' ? null : at === 'float' ? 0 : DRY); draw(b); const g = b.geo(); if (at === 'river') g.userData.still = true; return g; }
  paint(o = {}) { return this._mat('p' + (o.soft || 0) + (o.time ? 't' : ''), () => { this.none ||= (() => { const t = new THREE.DataTexture(new Uint8Array([200, 200, 200, 255]), 1, 1); t.needsUpdate = true; this.loose.push(t); return t; })(); return painted(o.time || this.time, this.sheet || this.none, o.soft || 0); }); }
  leaf(sway = 0) { return this._mat('l' + sway, () => leafMat(this.phone, this.time, sway)); }
  rock() { return this._mat('r', () => rockMat(this.phone)); }
  _mat(k, make) { if (!this.mats.has(k)) this.mats.set(k, make()); return this.mats.get(k); }
  /** which paint a geometry was made for: Kit, stone, or leaves */
  matOf(g, o = {}) { return o.mat || (g.attributes.aT ? this.paint(o) : o.rock ? this.rock() : this.leaf(o.sway ? .003 * o.sway : 0)); }
  mesh(g, o = {}) { const m = new THREE.Mesh(g, this.matOf(g, o)); m.castShadow = !this.phone && o.cast !== false; m.receiveShadow = !this.phone; m.userData.wet = g.userData.still ? null : g.userData.wet; if (g.userData.still) this.feet.push(...(g.userData.wet || [])); return m; }
  /** put an object on the river for good, drawn only while the lens is within reach of s. reach: metres it sticks out along the river */
  place(o, s, reach = 0) { this.add(o); this.view.banks.push({ m: o, s, near: this.near - reach, far: this.far + reach }); return o; }
  /** draw(b, s) in the river's own metres, one mesh for each stretch: what a bank is lined with. list is places { s, ... } */
  stretch(name, list, draw, o = {}) {
    const len = o.len || (this.phone ? 126 : 62), by = new Map(); for (const p of list) { const k = Math.floor(p.s / len); if (!by.has(k)) by.set(k, []); by.get(k).push(p); }
    for (const [k, some] of by) this.place(this.mesh(this.keep(name + k, () => this.build(b => { for (const p of some) { b.move(p.x, p.y, p.z, p.yaw || 0, 0, 0, p.k || 1); draw(b, p); b.pop(); } })), o), (k + .5) * len, len / 2);
    return this;
  }

  // ── many of a thing ──
  /** where things stand along the banks. d: [near, far] metres from the water; same words as a level's own scatter */
  along(c) {
    const { R } = this, rnd = R.mulberry(c.seed ?? 91), list = [], [d0, d1] = c.d || [2, 12], [k0, k1] = c.k || [.8, 1.25];
    for (let s = c.from ?? -24; s < (c.to ?? R.LENGTH + R.RUNOUT + 10); s += c.every) for (const side of c.side ? [c.side] : [-1, 1]) {
      const a = rnd(), b = rnd(), e = rnd(), f = rnd(), g = rnd(); if (a > (typeof c.chance === 'function' ? c.chance(s, side) : c.chance ?? 1)) continue;
      const at = s + (b - .5) * c.every, d = mix(d0, d1, e * (c.even ? 1 : e)), x = R.cx(at) + side * (R.halfW(at) + d), wet = d < 0 || c.wet;
      list.push({ s: at, x, y: (wet ? R.surfY(at) : R.ground(x, -at)) + (c.y || 0), z: -at, yaw: c.face ? heading(R, at) - side * c.face : f * 6.283, k: mix(k0, k1, g), side, d, tint: c.tints ? c.tints[f * c.tints.length | 0] : null });
    } return list;
  }
  /** near: a geometry or several (they take turns; a phone draws only the first). far: the cheap one, from `at` metres on. o: at, end, sway, cast, soft, rock, thin (every other one is gone past this) */
  scatter(list, near, far = null, o = {}) {
    const len = this.phone ? 126 : 62, near0 = this.near - len / 2, end = (o.end || this.far) + len / 2, at = far ? (o.at || (this.phone ? 26 : 48)) : end, all = (Array.isArray(near) ? near : [near]).slice(0, this.phone ? 1 : 9);
    const set = (geo, some, lo, hi) => { if (!some.length || hi <= lo) return; const by = new Map(); for (const p of some) { const k = Math.floor(p.s / len); if (!by.has(k)) by.set(k, []); by.get(k).push(p); }
      for (const [k, l] of by) { const m = new THREE.InstancedMesh(geo, this.matOf(geo, o), l.length); l.forEach((p, i) => { m.setMatrixAt(i, M.compose(V.set(p.x, p.y, p.z), Q.setFromAxisAngle(Y, p.yaw), S.setScalar(p.k))); if (p.tint) m.setColorAt(i, C.set(p.tint)); }); m.castShadow = !this.phone && o.cast !== false && lo < 0; m.receiveShadow = !this.phone; this.add(m); this.view.banks.push({ m, s: (k + .5) * len, near: lo, far: hi }); } };
    const thin = o.thin || (this.phone && o.thin !== 0 ? 1 : 0), use = this.phone && thin === 1 ? list.filter((_, i) => i % 2 === 0) : list;
    all.forEach((g, i) => set(g, use.filter((_, j) => j % all.length === i), near0, at)); if (far) set(far, use, at, end);
    return this;
  }

  // ── air, fire, light ──
  /** list: { at, go, r0, r1, a, col, life, seed }. Ready made: kit.steam(x, y, z, k), smoke, dust, spray */
  puffs(list, clock) { if (list.length) this.add(puffs(this.phone ? list.filter((_, i) => i % 2 === 0) : list, this.time, clock)); return this; }
  steam(x, y, z, k = 1, n = 7) { return this._air(x, y, z, n, i => ({ go: [.5 * k, (3 + i % 3 * .6) * k, -.3 * k], r0: .35 * k, r1: 1.5 * k, a: .5, col: [1, 1, 1], life: 5 })); }
  smoke(x, y, z, k = 1, n = 8, col = [.42, .40, .42]) { return this._air(x, y, z, n, i => ({ go: [1.2 * k, (6 + i % 3) * k, -.6 * k], r0: .3 * k, r1: 1.9 * k, a: .55, col, life: 7 })); }
  dust(x, y, z, k = 1, n = 6, col = [.95, .78, .52]) { return this._air(x, y, z, n, i => ({ go: [(i % 2 ? 1.6 : -1.2) * k, .9 * k, .5 * k], r0: .4 * k, r1: 1.7 * k, a: .42, col, life: 3 })); }
  spray(x, y, z, k = 1, n = 6) { return this._air(x, y, z, n, i => ({ go: [(i % 3 - 1) * .8 * k, 1.5 * k, .6 * k], r0: .3 * k, r1: 1.2 * k, a: .5, col: [1, 1, 1], life: 1.3 })); }
  _air(x, y, z, n, f) { return Array.from({ length: n }, (_, i) => ({ at: [x + .25 * Math.sin(i * 5.1), y, z + .25 * Math.cos(i * 3.7)], seed: (i / n + x * .013 + z * .007) % 1 + 1, ...f(i) })); }
  /** list: { at, w, h, seed, k }: at is its foot, w and h half sizes. The first four (k above 0) also lie on the water */
  flames(list, halo = true) { if (!list.length) return this; const all = list.map((f, i) => ({ seed: i * .37 % 1, ...f })); this.add(flames([...all, ...(halo ? all.map(f => ({ ...f, at: [f.at[0], f.at[1] + f.h * .45, f.at[2]], w: f.w * 3.2, h: f.w * 3.2, kind: 1 })) : [])], this.time)); this.fires.push(...all.filter(f => f.k !== 0).map(f => ({ at: [f.at[0], f.at[1] + f.h * .5, f.at[2]], k: f.k || .8 }))); return this; }
  /** list: { from, dir, r, len, k }: a lamp's light in dusty air */
  beams(list) { if (list.length) this.add(beams(list)); return this; }

  // ── the water's side of it (level-look.js calls these) ──
  /** it stands in the river for good, in the river's own metres: { x, z, r } a post, { x, z, L, H, dx, dz } a hull */
  foot(f) { this.feet.push(f); return this; }
  _soak(more) {
    const white = this.view.white; if (!white) return; const map = this.keep('banks', () => new Marks(this.R, this.phone).banks()).copy();
    for (const k of this.sim.rocks) if (!k.hide) map.post(k.x, k.z, k.r * .9);
    for (const f of this.feet) f.r ? map.post(f.x, f.z, f.r) : map.hull(f.x, f.z, f.L, f.H, f.dx, f.dz);
    more?.(map); this.wet = wetWater(white, map, this.fires.slice(0, 4), this.phone);
  }
  /** what moves: objects whose userData.wet says where they touch the water. The nearest few get it */
  _touch(objects) {
    const W = this.wet; if (!W) return; const eyes = this.view.panes?.lenses?.length ? this.view.panes.lenses : [this.view.camera], L = this._list ||= []; L.length = 0;
    for (const o of objects) { if (!o.visible || !o.userData.wet) continue; o.updateMatrixWorld(); const e = o.matrixWorld.elements;
      for (const f of o.userData.wet) { V.set(f.x, f.y, f.z).applyMatrix4(o.matrixWorld); const k = clamp(1.7 - (V.y - this.sim.water.height(V.x, V.z)) / .5, 0, 1); if (!k) continue; let near = 1e9; for (const c of eyes) near = Math.min(near, Math.hypot(V.x - c.position.x, V.z - c.position.z)); if (near > 90) continue; const dx = f.dx ?? 0, dz = f.dz ?? 1, gx = e[0] * dx + e[8] * dz, gz = e[2] * dx + e[10] * dz, l = Math.hypot(gx, gz) || 1; L.push([near, V.x, V.z, gx / l, gz / l, f.L ?? f.r, f.H ?? f.r, k]); } }
    L.sort((a, b) => a[0] - b[0]); for (let i = 0; i < W.n; i++) { const f = L[i]; if (f) { W.A[i].set(f[1], f[2], f[3], f[4]); W.B[i].set(f[5], f[6], f[7], 0); } else W.B[i].set(1, 1, 0, 0); }
  }
  free() { this.wet?.free(); this.wet = null; for (const t of this.loose) t.dispose(); for (const m of this.mats.values()) m.dispose(); this.loose = []; this.mats.clear(); }
}
