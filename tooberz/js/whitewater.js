// WHITEWATER — how the canyon's live water is drawn. Reads the sim, never writes it.
//
// surge.js knows where water breaks, where its foam has drifted and how the surface stands.
// This draws that and guesses at nothing:
//   the sheet   a grid laid down the river, finest at the lens. Each corner carries height, foam,
//               breaking and depth from the sim; the shader turns foam into torn lace that rides
//               the current, and everything under it into dark, clear, reflecting water
//   the air     one pool of sprites, one draw call: torn spray thrown off breaking water the way
//               it was going, fine drops, and wide faint mist
//
// Every colour comes from the scene's sun, hemisphere, fog, cShallow and cDeep, so when the light
// changes along the run the water changes with it. The old rivers do not come here.

import * as THREE from '../vendor/three.module.min.js';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const COLS = [53, 31], STEP = [.35, .6];                       // [desktop, phone]
const BANDS = [[[86, 1], [54, 2], [26, 4]], [[52, 1], [34, 2], [12, 4]]];   // rows x step, near to far
const CAP = 512, RINGS = 4, TUBES = 8;
const _f = { x: 0, z: 0 }, _c = new THREE.Color();

// ── the foam ───────────────────────────────────────────────────────────────
// One tiling picture. R is torn lace, ranked so that "keep the top 30 %" covers exactly 30 % of the
// water; G is how the froth and ripples heap up, and B, A are the slope of G. It has mip levels, so
// far foam goes grey-white and quiet where noise worked out per pixel would sparkle.
function foamTexture() {
  const N = 256, n2 = N * N; let seed = 90210;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const lattice = g => { const v = Float32Array.from({ length: g * g }, rnd); return (x, y) => {
    x = (x + 8) * g; y = (y + 8) * g; const i = Math.floor(x), j = Math.floor(y); let a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b);
    const at = (p, q) => v[(q % g) * g + p % g]; return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b; }; };
  // bubbles: 1 on the walls between them, 0 in the hollow middle
  const cells = g => { const v = Float32Array.from({ length: g * g * 2 }, rnd); return (x, y) => {
    x = (x + 8) * g; y = (y + 8) * g; const i = Math.floor(x), j = Math.floor(y); let a = 9, b = 9;
    for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const c = ((j + q) % g * g + (i + p) % g) * 2, d = Math.hypot(i + p + v[c] - x, j + q + v[c + 1] - y); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
    return Math.exp(-3.2 * (b - a)); }; };
  const n4 = lattice(4), n9 = lattice(9), n19 = lattice(19), n43 = lattice(43), c8 = cells(8), c19 = cells(19), c37 = cells(37);
  const raw = new Float32Array(n2), hi = new Float32Array(n2);
  for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) {
    const x = i / N, y = j / N, wx = x + .07 * (n4(x, y) - .5) + .03 * (n9(x, y) - .5), wy = y + .07 * (n4(y, x) - .5) + .03 * (n9(y, x) - .5);
    const big = c8(wx, wy), mid = c19(wx, wy), fine = c37(wx, wy);
    raw[k] = 1.25 * n4(x, y) + .75 * n9(wx, wy) + .5 * big + .42 * mid + .2 * fine + .15 * n43(x, y);
    hi[k] = .5 * n9(x, y) + .34 * n19(wx, wy) + .2 * mid + .16 * n43(x, y) + .1 * fine;
  }
  const order = Array.from(raw.keys()).sort((a, b) => raw[a] - raw[b]), data = new Uint8Array(n2 * 4);
  order.forEach((k, r) => { data[k * 4] = r / n2 * 255; });
  for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) {
    const dx = hi[j * N + (i + 1) % N] - hi[j * N + (i + N - 1) % N], dy = hi[(j + 1) % N * N + i] - hi[(j + N - 1) % N * N + i];
    data[k * 4 + 1] = clamp(hi[k] / 1.15, 0, 1) * 255; data[k * 4 + 2] = clamp(.5 + dx * 4, 0, 1) * 255; data[k * 4 + 3] = clamp(.5 + dy * 4, 0, 1) * 255;
  }
  const t = new THREE.DataTexture(data, N, N);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}

// spray and mist, six pictures on one sheet: a drop, two handfuls of drops, a rag of mist, and
// (the right-hand column) two torn sheets of thrown water, for the heaviest hits.
// R is how much of it there is, G how brightly it is lit.
function airTexture() {
  const c = document.createElement('canvas'); c.width = 384; c.height = 256;
  const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 384, 256); g.globalCompositeOperation = 'lighten';
  const dot = (x, y, rx, ry, a) => { g.save(); g.translate(x, y); g.scale(rx, ry); const q = g.createRadialGradient(0, -.2, 0, 0, 0, 1); q.addColorStop(0, `rgb(${255 * a},${255 * a},0)`); q.addColorStop(.55, `rgb(${235 * a},${190 * a},0)`); q.addColorStop(1, 'rgb(0,0,0)'); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); };
  dot(64, 64, 34, 60, 1);
  for (let k = 0; k < 2; k++) for (let i = 0; i < 150; i++) {
    // thick at the root it was torn from, single drops at the far end
    const t = Math.random() ** 1.5, a = (Math.random() - .5) * (k ? 1.5 : 1.1), x = 64 + a * (20 + 52 * t), y = clamp(112 - 98 * t + 12 * (Math.random() - .5), 9, 119), r = (1 - t * .75) * (1.3 + 4.6 * Math.random() ** 2);
    dot((k ? 0 : 128) + clamp(x, 9, 119), (k ? 128 : 0) + y, r, r * (1 + Math.random() * .9), .55 + .45 * Math.random());
  }
  const im = g.getImageData(128, 128, 128, 128), v = Array.from({ length: 81 }, Math.random);
  const at = (x, y) => { const i = x | 0, j = y | 0, a = x - i, b = y - j; return (v[j * 9 + i] * (1 - a) + v[j * 9 + i + 1] * a) * (1 - b) + (v[j * 9 + 9 + i] * (1 - a) + v[j * 9 + 10 + i] * a) * b; };
  for (let j = 0, k = 0; j < 128; j++) for (let i = 0; i < 128; i++, k += 4) {
    const x = i / 64 - 1, y = j / 64 - 1, r = Math.max(0, 1 - x * x - y * y), n = .6 * at(i / 32, j / 32) + .4 * at(i / 16.1, j / 16.1);
    im.data[k] = 255 * r * r * clamp(.15 + 1.2 * n, 0, 1); im.data[k + 1] = 150 + 90 * n; im.data[k + 2] = 0; im.data[k + 3] = 255;
  }
  g.putImageData(im, 128, 128);
  const C = document.createElement('canvas'); C.width = 768; C.height = 512; const big = C.getContext('2d'); big.drawImage(c, 0, 0, 768, 512);     // the heavy ones are seen up close: they get twice the detail
  // A heavy sheet is nothing but water in pieces, so it is drawn as that: a great many splats laid
  // over each other, so thick at the root that they close up into one torn white sheet, drawn out
  // the way they fly and thinning into single drops at the rim. Each splat holds a little longer
  // or shorter than the next, so when the shader raises the bar it comes apart into drops.
  const S = 256;
  for (let k = 0; k < 2; k++) {
    const sh = big.createImageData(S, S), r = Math.random, arms = Array.from({ length: 7 }, (_, n) => [(n - 3 + (r() - .5) * .9) * .3, .75 + .4 * r()]);      // it goes further in some places
    for (let o = 3; o < S * S * 4; o += 4) sh.data[o] = 255;
    for (let n = 0; n < 1500; n++) {
      const t = r() ** 1.25, [arm, reach] = arms[r() * 7 | 0], a = arm + (r() - .5) * .5, h = t * reach * (1 - .22 * a * a) * 1.72;
      const w = r() - .5, x = Math.sin(a) * (.3 + h) * .62 + w * .75 * (1 - t), y = -.8 + (1.3 * w * w + .3 * (r() - .5)) * (1 - t) + h * Math.cos(a * .8) * .95, dx = Math.sin(a), dy = Math.cos(a);
      const q = (1 - .8 * t) * (.022 + .07 * r() ** 2.2) + .007, long = 1 + 1.6 * r() * (1 - .5 * t), hold = .45 + .55 * r(), glow = clamp(.5 + .32 * Math.sin(a * 11 + k * 2 + 1.5 * Math.sin(h * 5)) + .5 * (r() - .5), .1, 1),      // light and shade run along it in folds
         R = q * long;
      if (Math.max(Math.abs(x), Math.abs(y)) + R > .96) continue;           // nothing may be cut off straight by the edge of the picture
      const i0 = Math.max(3, (x - R + 1) * 127.5 | 0), i1 = Math.min(S - 4, (x + R + 1) * 127.5 + 1), j0 = Math.max(3, (1 - y - R) * 127.5 | 0), j1 = Math.min(S - 4, (1 - y + R) * 127.5 + 1);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const u = i / 127.5 - 1 - x, v = 1 - j / 127.5 - y, e = (u * dx + v * dy) / long, f = u * dy - v * dx, d = 1 - (e * e + f * f) / (q * q); if (d <= 0) continue;
        const o = (j * S + i) * 4, c = 255 * Math.min(1, d * 1.8) * hold; if (c > sh.data[o]) { sh.data[o] = c; sh.data[o + 1] = 255 * glow * (.55 + .45 * d); }
      }
    }
    big.putImageData(sh, 512, k * S);
  }
  const t = new THREE.CanvasTexture(C); t.anisotropy = 2;
  return t;
}

const PARS = /* glsl */`
uniform sampler2D tFoam; uniform float uTime, uOwn; uniform vec3 uShallow, uDeep, uSky, uGround, uHaze, uSunDir;
uniform vec4 uRing[${RINGS}], uTube[${TUBES}], uWake[${TUBES}];
varying vec4 vState; varying vec2 vFlow; varying vec3 vWp, vNw;
#ifndef LITE
uniform sampler2D tPast; uniform mat4 uPast; uniform float uPastK;
// follow the ray that bounces off the water through the last picture until it goes behind something: that is what the river
// mirrors there. rgb what it hit, a how sure. (post.js keeps the picture, with the distance to everything in its alpha.)
vec4 bounced(vec3 from, vec3 ray) {
  float t = .35, was = 0.; ivec2 size = textureSize(tPast, 0);
  for (int i = 0; i < 16; i++) {
    vec4 q = uPast * vec4(from + ray * t, 1.); vec2 uv = q.xy / q.w * .5 + .5;
    if (q.w < .1 || uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1.) return vec4(0.);
    float over = q.w - texelFetch(tPast, ivec2(uv * vec2(size)), 0).a;
    if (over > 0. && over < .5 + (t - was) * 1.3) {
      float a = was, b = t;
      for (int k = 0; k < 5; k++) { float m = (a + b) * .5; q = uPast * vec4(from + ray * m, 1.); uv = q.xy / q.w * .5 + .5; if (q.w > texelFetch(tPast, ivec2(clamp(uv, 0., .999) * vec2(size)), 0).a) b = m; else a = m; }
      vec2 e = min(uv, 1. - uv);
      return vec4(textureLod(tPast, uv, 0.).rgb, smoothstep(0., .08, e.x) * smoothstep(0., .1, e.y) * (1. - smoothstep(30., 55., t)));
    }
    was = t; t *= 1.38;
  }
  return vec4(0.);
}
#endif
vec4 carried(vec2 uv, vec2 dx, vec2 dy, vec2 fx, vec2 fy, float p, float z) {        // the picture, pushed along by the current
  vec2 k = vec2(.2, .142) * (p - .5) * .9;
  return textureGrad(tFoam, (uv - vFlow * k) * z, (dx - fx * k) * z, (dy - fy * k) * z);
}`;

// It takes the place of the material's own light sums; the shadow has already been taken.
const SHADE = /* glsl */`
{
  vec3 toEye = cameraPosition - vWp; float far = length(toEye); toEye /= far;
  float speed = length(vFlow), crest = vState.z, depth = vState.w, fresh = vState.y;
  vec3 sun = directLight.color * RECIPROCAL_PI, sky = uSky * RECIPROCAL_PI;
  float skyL = dot(sky, vec3(.3, .55, .15));

  // the foam picture twice over, each copy at its truest when it counts most, so the current can
  // stretch it but never smear it
  vec2 uv = vWp.xz * vec2(.2, .142);
  vec4 wide = texture2D(tFoam, vWp.xz * vec2(.043, .031) + .3);
  float p = fract(uTime / .9 + wide.g * .5), w = 1. - abs(2. * p - 1.);
  vec2 dx = dFdx(uv), dy = dFdy(uv), fx = dFdx(vFlow), fy = dFdy(vFlow);
  vec4 A = carried(uv, dx, dy, fx, fy, p, 1.), B = carried(uv + .37, dx, dy, fx, fy, fract(p + .5), 1.), M = mix(B, A, w);
  float lace = .5 + (M.r - .5) / sqrt(w * w + (1. - w) * (1. - w));       // two pictures laid together lose contrast: put it back
  float blurred = smoothstep(.004, .05, max(length(dx), length(dy)));     // how small the picture is out here

  #ifndef LITE
  // and the same again small, for the bubbles a patch is made of
  float fp = fract(p + .5), fine = mix(carried(uv + .37, dx, dy, fx, fy, fp, 4.).r, carried(uv, dx, dy, fx, fy, p, 4.).r, w);
  #else
  float fine = M.g;
  #endif
  lace += (fine - .5) * .46 * (1. - blurred);

  // how much of the water is white, as a share. Then what floats on it adds its own.
  float amount = clamp((vState.x - .24) * 1.1 + fresh * .75, 0., .95) * (.45 + 1.1 * wide.r);
  float shade = 1.;
  #ifndef LITE
  for (int i = 0; i < ${RINGS}; i++) { float d = (distance(vWp.xz, uRing[i].xy) - uRing[i].z) / .2; amount = max(amount, uRing[i].w * exp(-d * d)); }
  #endif
  for (int i = 0; i < ${TUBES}; i++) {
    float d = distance(vWp.xz, uTube[i].xy);
    amount += uTube[i].z * exp(-pow((d - 1.13) / .17, 2.)); shade *= 1. - .5 * uTube[i].w * (1. - smoothstep(.85, 1.55, d));
  }
  #ifndef LITE
  for (int i = 0; i < ${TUBES}; i++) {                      // the two lines of a wake, opening behind it
    vec2 o = vWp.xz - uWake[i].xy, n = uWake[i].zw; float k = length(n); if (k < .02) continue; n /= k;
    float d = -dot(o, n), q = (abs(o.x * n.y - o.y * n.x) - .85 - .17 * d) / (.13 + .02 * d);
    amount += .62 * min(1., k * 1.5) * exp(-q * q) * smoothstep(0., 1., d) * (1. - smoothstep(4., 9., d));
  }
  #endif
  amount = clamp(amount, 0., .8);
  float edge = mix(.05, .42, blurred), foam = smoothstep(1. - amount - edge, 1. - amount + edge, lace) * smoothstep(.02, .1, amount);
  // round each patch the water is full of bubbles going under: pale and green, not white
  float milk = smoothstep(.62 - amount - edge, 1. - amount, lace) * smoothstep(.02, .3, amount);

  vec2 rip = (M.ba * 2. - 1.) * (1. - .8 * blurred);
  float chop = .16 + .3 * smoothstep(1., 11., speed);
  vec3 N = normalize(vNw), Nw = normalize(N + vec3(rip.x, 0., rip.y) * chop), Nf = normalize(N + vec3(rip.x, 0., rip.y) * 1.3);

  // ── clear water: dark where you look down into it, bright where it mirrors
  float ndv = clamp(dot(Nw, toEye), 0., 1.), mirror = .03 + .8 * pow(1. - ndv, 4.);
  vec3 r = reflect(-toEye, Nw); r.y = abs(r.y);
  // the river runs in a trench: to the sides it mirrors rock, along it and overhead it mirrors sky
  float open = smoothstep(.3, .85, r.y + .5 * smoothstep(.72, 1., abs(r.z)));
  // an orange sky half mixed into green water is mud: the river keeps most of its own colour, and gold is left to the glints
  vec3 haze = mix(uHaze, dot(uHaze, vec3(.3, .55, .15)) * normalize(uShallow + .12) * 1.75, .62);
  vec3 mirrored = mix(uGround * .1 + haze * .1, mix(haze, sky * 1.25, smoothstep(.1, .9, r.y)), open);
  #ifndef LITE
  if (uPastK > 0. && mirror > .05) {
    // the small ripples only shake it: at their full slope the picture would be all sparkle
    vec3 calm = reflect(-toEye, normalize(N + vec3(rip.x, 0., rip.y) * chop * .1 * (1. - blurred))); calm.y = max(calm.y, .03);
    vec4 seen = bounced(vWp + vec3(0., .05, 0.), normalize(calm)); seen.a *= uPastK;
    mirrored = mix(mirrored, seen.rgb * .95, seen.a); mirror += seen.a * .16 * (1. - ndv);
  }
  #endif
  float up = smoothstep(.12, .95, crest);
  float green = clamp(.16 + .5 * up + (1. - depth) * .3 + .22 * (wide.g - .5) + .12 * smoothstep(3., 11., speed), 0., 1.);
  vec3 body = mix(uDeep * .9, uShallow * .84, green) * (1. - .4 * smoothstep(0., -.5, crest));
  // blue water under an orange lamp is brown, and brown water is mud: where a level says so the light on it is only light
  vec3 sunW = mix(sun, vec3(dot(sun, vec3(.3, .55, .15))), uOwn);
  body *= sunW * (.3 + .6 * max(dot(N, uSunDir), 0.)) + sky * 1.05;
  body = mix(body, uShallow * (sunW * .42 + sky * .75), .5 * milk);
  // light through the top of a wave, where it is thin
  float through = .3 + .7 * pow(clamp(dot(-toEye, uSunDir) * .5 + .5, 0., 1.), 3.);
  body += uShallow * sunW * up * through * (.35 + .65 * smoothstep(.98, .75, N.y)) * .75;
  body *= mix(.45, 1., depth) * shade;                      // it blackens against wet rock and under a tube
  vec3 water = body * (1. - .75 * mirror) + mirrored * mirror;
  float glint = pow(max(dot(Nw, normalize(uSunDir + toEye)), 0.), mix(190., 40., blurred));
  water += sun * glint * mix(3.2, .9, blurred);

  // ── foam: white in the sun and still white out of it, with its own hollows
  float heap = mix(M.g * .6 + fine * .4, .5, .7 * blurred), hollow = smoothstep(.25, .72, heap);
  vec3 skyF = mix(sky, vec3(skyL) * vec3(.97, 1., 1.02), .82) * 2.05;
  float thick = smoothstep(1. - amount, 1.25 - amount * .6, lace);
  vec3 sunF = mix(sun, vec3(dot(sun, vec3(.3, .55, .15))), .45);             // froth scatters the colour out of light
  float lit = max(dot(Nf, uSunDir), 0.);
  vec3 froth = sunF * (.1 + .62 * lit) * mix(.6, 1., hollow) + skyF * mix(.55, 1.02, hollow);
  froth *= mix(vec3(.7, .88, .91), vec3(.97), max(thick, .5 * hollow)) * mix(1., shade, .5);
  reflectedLight.directDiffuse = mix(water, froth, foam);
  reflectedLight.indirectDiffuse = vec3(0.);
  diffuseColor.a = mix(mix(.62, .94, smoothstep(.1, .8, depth)), 1., max(foam, mirror));
}`;

export class Whitewater {
  constructor(view) {
    this.v = view; this.lite = view.phone ? 1 : 0;
    const light = () => ({ value: new THREE.Color() });
    const none = new THREE.DataTexture(new Uint8Array(4), 1, 1); none.needsUpdate = true; this.none = none;
    this.U = {
      tFoam: { value: foamTexture() }, uTime: { value: 0 }, uOwn: { value: 0 }, uShallow: { value: view.cShallow }, uDeep: { value: view.cDeep },
      uSky: light(), uGround: light(), uHaze: { value: view.scene.fog.color }, uSunDir: { value: new THREE.Vector3(0, 1, 0) },
      tPast: { value: none }, uPast: { value: new THREE.Matrix4() }, uPastK: { value: 0 },
      uRing: { value: Array.from({ length: RINGS }, () => new THREE.Vector4(0, 0, 0, 0)) },
      uWake: { value: Array.from({ length: TUBES }, () => new THREE.Vector4(0, 999, 0, 0)) },
      uTube: { value: Array.from({ length: TUBES }, () => new THREE.Vector4(0, 999, 0, 0)) },
    };
    this.rings = Array.from({ length: RINGS }, () => ({ x: 0, z: 0, r: 1, age: 9, life: 1 })); this.nextRing = 0;
    this._sheet(); this._air();
    this.group = new THREE.Group(); this.group.add(this.mesh, this.air);
    view.scene.add(this.group);
  }

  begin(sim) {
    this.sim = sim; this.tag.fill(-1); this.carry = 0;
    for (const p of this.pool) p.life = 0;
    for (const r of this.rings) r.age = 9;
  }

  // ── the sheet ────────────────────────────────────────────────────────────
  _sheet() {
    const cols = this.cols = COLS[this.lite], row = [];
    let at = 0;
    for (const [n, k] of BANDS[this.lite]) for (let i = 0; i < n; i++) { row.push(at); at += k; }
    this.row = row;                                             // which river row each mesh row stands on
    const n = row.length * cols, geo = new THREE.BufferGeometry(), attr = (name, k) => { const A = new Float32Array(n * k); geo.setAttribute(name, new THREE.BufferAttribute(A, k).setUsage(THREE.DynamicDrawUsage)); return A; };
    this.P = attr('position', 3); this.N = attr('normal', 3); this.S = attr('aState', 4); this.F = attr('aFlow', 2); this.Y = new Float32Array(n);
    const idx = [];
    for (let r = 0; r < row.length - 1; r++) for (let c = 0; c < cols - 1; c++) { const a = r * cols + c, b = a + 1, e = a + cols, f = e + 1; if ((r + c) & 1) idx.push(a, b, e, b, f, e); else idx.push(a, b, f, a, f, e); }
    geo.setIndex(idx);
    // the part of a river row that stays put, worked out once when the row comes into sight
    this.tag = new Int32Array(CAP).fill(-1);
    this.fix = new Float32Array(CAP * cols * 5);                // x, resting height, flow x, flow z, depth
    this.fall = new Float32Array(CAP);
    const mat = new THREE.MeshLambertMaterial({ transparent: true });
    mat.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, this.U);
      if (this.lite) sh.fragmentShader = '#define LITE\n' + sh.fragmentShader;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec4 aState; attribute vec2 aFlow; varying vec4 vState; varying vec2 vFlow; varying vec3 vWp, vNw;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvState = aState; vFlow = aFlow; vWp = position; vNw = normal;');
      sh.fragmentShader = sh.fragmentShader.replace('void main() {', PARS + '\nvoid main() {')
        .replace('#include <lights_fragment_maps>', '').replace('#include <lights_fragment_end>', SHADE);
    };
    mat.customProgramCacheKey = () => 'whitewater' + this.lite;
    const m = this.mesh = new THREE.Mesh(geo, mat);
    m.frustumCulled = false; m.receiveShadow = true;
    m.renderOrder = -1;                                         // first of everything see-through: mist and spray lie over it
  }

  _row(a) {
    const R = this.sim.river, W = this.sim.water, g = W.surge, q = a & CAP - 1, cols = this.cols, F = this.fix;
    const s = a * STEP[this.lite], c0 = R.cx(s), hw = R.halfW(s) + 1.5, base = R.surfY(s), lean = R.tilt(s);
    this.tag[q] = a; this.fall[q] = R.slope(s);
    for (let c = 0, o = q * cols * 5; c < cols; c++, o += 5) {
      const u = (c / (cols - 1) * 2 - 1) * hw, x = c0 + u;
      W.flow(x, -s, _f); W.foamAt(x, -s);                       // (asking for foam makes sure the row is baked)
      F[o] = x; F[o + 1] = base + lean * u; F[o + 2] = _f.x; F[o + 3] = _f.z; F[o + 4] = g._at(g.deep, x, -s);
    }
  }

  _surface() {
    const { sim, cols, row, P, N, S, F, Y, fix, tag, fall } = this, W = sim.water, st = STEP[this.lite], rows = row.length, n = rows * cols;
    // while the lens looks back up the river, at a finisher or the podium, the sheet has to start behind them.
    // start on a multiple of the coarsest step, or far corners would swim as you move
    const a0 = Math.floor((-(this.v.sheetZ ?? this.v.camera.position.z) - (this.v.home || this.sim.phase === 'done' ? 48 : 5)) / st / 4) * 4;
    for (let r = 0, i = 0; r < rows; r++) {
      const a = a0 + row[r], q = a & CAP - 1, z = -a * st;
      if (tag[q] !== a) this._row(a);
      for (let c = 0, o = q * cols * 5; c < cols; c++, i++, o += 5) {
        const x = fix[o], y = W.height(x, z), up = y - fix[o + 1];
        P[i * 3] = x; Y[i] = P[i * 3 + 1] = y; P[i * 3 + 2] = z;
        S[i * 4] = W.foamAt(x, z); S[i * 4 + 1] = W.breakAt(x, z); S[i * 4 + 2] = up; S[i * 4 + 3] = fix[o + 4];
        F[i * 2] = fix[o + 2]; F[i * 2 + 1] = fix[o + 3];
      }
    }
    // slopes come from the heights as they stand; then each crest is drawn together a little, since
    // a real wave is sharper at the top than a round one, and never so far that it folds over
    for (let r = 0, i = 0; r < rows; r++) {
      const u = (r ? -cols : 0), d = r < rows - 1 ? cols : 0, iz = 1 / (P[(i + u) * 3 + 2] - P[(i + d) * 3 + 2]), dn = fall[a0 + row[r] & CAP - 1];
      for (let c = 0; c < cols; c++, i++) {
        const l = c ? 1 : 0, e = c < cols - 1 ? 1 : 0;
        const gx = (Y[i + e] - Y[i - l]) / (fix[((a0 + row[r] & CAP - 1) * cols + c + e) * 5] - fix[((a0 + row[r] & CAP - 1) * cols + c - l) * 5]), gz = (Y[i + u] - Y[i + d]) * iz;
        const m = 1 / Math.sqrt(gx * gx + gz * gz + 1);
        N[i * 3] = -gx * m; N[i * 3 + 1] = m; N[i * 3 + 2] = -gz * m;
        const up = S[i * 4 + 2];
        if (up > .05 && e && l) {
          const k = Math.min(.8, up) * .36;
          P[i * 3] += clamp(gx * k, -.15, .15); P[i * 3 + 2] += clamp((gz + dn) * k, -.15, .15);
        }
      }
    }
    const g = this.mesh.geometry.attributes;
    g.position.needsUpdate = g.normal.needsUpdate = g.aState.needsUpdate = g.aFlow.needsUpdate = true;
  }

  update(t, dt) {
    const { v, U, sim } = this;
    U.uTime.value = t;
    U.uOwn.value = v.ownWater || 0; U.uSky.value.copy(v.hemi.color).multiplyScalar(v.hemi.intensity); U.uGround.value.copy(v.hemi.groundColor).multiplyScalar(v.hemi.intensity);
    U.uSunDir.value.copy(v.sun.position).sub(v.sun.target.position).normalize();
    this._surface();
    this.rings.forEach((r, i) => {
      r.age += dt;
      const k = r.age / r.life;
      U.uRing.value[i].set(r.x, r.z, r.r * (.2 + .8 * Math.sqrt(Math.min(1, k))), k < 1 ? .72 * (1 - k) : 0);
    });
    for (let i = 0; i < TUBES; i++) {
      const tb = sim.tubes[i], q = U.uTube.value[i];
      const k = U.uWake.value[i];
      if (!tb) { q.set(0, 999, 0, 0); k.set(0, 999, 0, 0); continue; }
      const l = tb.wakeLine; k.set(l.x, l.z, l.nx * l.strength, l.nz * l.strength);
      const p = tb.body.translation(), o = tb.body.linvel(), f = sim.water.flow(p.x, p.z, _f), wet = tb.wet > 0 ? 1 : 0;
      q.set(p.x, p.z, wet * Math.min(.62, .16 + .16 * Math.hypot(o.x - f.x, o.z - f.z)), wet);
    }
  }
  /** what the river mirrors in this picture: post.js's last one, or nothing */
  mirrors(m) { const U = this.U, on = m?.ready; U.uPastK.value = on ? 1 : 0; U.tPast.value = on ? m.map : this.none; if (on) U.uPast.value.copy(m.lens); }
  ring(x, z, r, life) { Object.assign(this.rings[this.nextRing = (this.nextRing + 1) % RINGS], { x, z, r, life: life * 1.5, age: 0 }); }

  // ── the air ──────────────────────────────────────────────────────────────
  _air() {
    const n = this.max = (this.lite ? 170 : 620) * (this.v.panes ? 2 : 1),      // two players apart keep two stretches of river wet
      g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 2, 1, 3, 2]);
    const attr = name => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); return a; };
    this.aAt = attr('aAt'); this.aGo = attr('aGo'); this.aHow = attr('aHow');
    this.pool = Array.from({ length: n }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, size: 0, kind: 0, a: 0, life: 0, max: 1, flip: 1 })); this.next = 0;
    this.AU = { tAir: { value: airTexture() }, uLit: { value: new THREE.Color() }, uSoft: { value: new THREE.Color() }, uRider: { value: new THREE.Vector3() }, uHaze: this.U.uHaze, uFog: { value: new THREE.Vector2() } };
    this.air = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: this.AU, transparent: true, depthWrite: false,
      vertexShader: /* glsl */`
        attribute vec4 aAt, aGo, aHow; uniform vec3 uRider; uniform vec2 uFog; varying vec2 vUv; varying float vA, vFog, vMist, vBig;
        void main() { vBig = step(3.5, aHow.x);
          vec4 m = viewMatrix * vec4(aAt.xyz, 1.); vec2 go = (viewMatrix * vec4(aGo.xyz, 0.)).xy;
          float mist = step(2.5, aHow.x) * step(aHow.x, 3.5), v = length(go), size = aAt.w, d = -m.z;
          vec2 up = v > .05 ? go / v : vec2(0., 1.), right = vec2(up.y, -up.x);
          // a drop is drawn out along the way it flies; mist lies wide and low
          vec2 q = mix(right * position.x * aHow.z + up * position.y * (1. + min(1.7, v * .13) * (1. - .8 * vBig)), position.xy * vec2(1.9 * aHow.z, .85), mist);
          m.xy += q * size;
          gl_Position = projectionMatrix * m;
          vec2 cell = aHow.x > 3.5 ? vec2(2., aHow.x - 4.) : vec2(mod(aHow.x, 2.), step(1.5, aHow.x));
          vUv = (cell + position.xy * .485 + .5) * vec2(1. / 3., .5); vUv.y = 1. - (cell.y + .5 - position.y * .485) * .5;
          // nothing may come between the lens and the one it follows
          vec3 ray = uRider - cameraPosition, to = aAt.xyz - cameraPosition; float k = clamp(dot(to, ray) / dot(ray, ray), 0., 1.08);
          float gap = distance(to, ray * k), clear = k > 1.05 ? 1. : smoothstep(.35, 1.3, gap - size * .5);
          vA = aHow.y * clear * mix(smoothstep(1.6 + 2. * vBig, 3.8 + 2.6 * vBig, d), smoothstep(3.5, 13., d), mist);
          vMist = mist; vFog = smoothstep(uFog.x, uFog.y, d);
        }`,
      fragmentShader: /* glsl */`
        uniform sampler2D tAir; uniform vec3 uLit, uSoft, uHaze; varying vec2 vUv; varying float vA, vFog, vMist, vBig;
        void main() {
          // torn water goes by breaking up smaller, not by turning to glass
          vec4 t = texture2D(tAir, vUv); float cut = .92 - .84 * vA, a = mix(smoothstep(cut, cut + mix(.3, .1, vBig), t.r) * min(1., vA * 4.), t.r * vA, vMist);
          if (a < .004) discard;
          gl_FragColor = vec4(mix(mix(uLit * mix(vec3(.45 + .6 * t.g), mix(vec3(.5, .7, .76), vec3(1.14), smoothstep(.08, .62, t.g)), vBig), uSoft, vMist), uHaze, vFog), a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    this.air.frustumCulled = false; this.air.renderOrder = 3;
  }

  // kind: 0 a drop, 1 and 2 torn water, 3 mist, 4 and 5 a big torn sheet
  _add(kind, x, y, z, vx, vy, vz, size, a, life) {
    const room = this.v.panes?.people.length < 2 ? this.max / 2 : this.max; let p, n = 16;
    do p = this.pool[this.next = (this.next + 1) % room]; while (p.life > 0 && p.kind > 3 && n--);      // spray may not cut a big sheet short
    p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.size = size; p.kind = kind; p.a = a; p.life = p.max = life; p.flip = Math.random() < .5 ? -1 : 1;
  }
  mist(x, y, z, size, a, vx = 0, vy = .5, vz = 0, life = 2.2) { this._add(3, x, y + size * .45, z, vx, vy, vz, size, a, life * (.7 + .6 * Math.random())); }
  // water torn loose at (x, z), going (vx, vy, vz): one ragged sheet and the drops that outrun it
  tear(x, y, z, vx, vy, vz, size, drops = 1) {
    this._add(Math.random() < .5 ? 1 : 2, x, y + size * .3, z, vx, vy, vz, size, .8, .34 + .1 * vy);
    for (let i = 0; i < drops; i++) { const k = .8 + .7 * Math.random(); this._add(0, x + (Math.random() - .5) * size, y + size * .4, z, vx * k + Math.random() - .5, vy * (1 + .5 * Math.random()), vz * k + Math.random() - .5, .012 + .022 * Math.random(), .95, .5 + .14 * vy); }
  }
  // a hit that means it: one piece of the river, thrown
  sheet(x, y, z, vx, vy, vz, size) { this._add(Math.random() < .5 ? 4 : 5, x, y + size * .5, z, vx, vy, vz, size, .95, .3 + .13 * vy); }
  // a splash with no direction of its own: it opens outward
  burst(x, y, z, n, speed) {
    n = Math.ceil(n * (this.lite ? .2 : .4));
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, k = speed * (.25 + .5 * Math.random()); this.tear(x + Math.cos(a) * .25, y, z + Math.sin(a) * .25, Math.cos(a) * k, speed * (.45 + .5 * Math.random()), Math.sin(a) * k, .1 + .05 * speed * (.5 + Math.random()), 1); }
  }
  // something heavy came down: a crown of torn water, thin at the lip
  crown(x, z, power) {
    // small pieces thrown every which way, and for a hard one the sheets they were torn from between them
    const y = this.sim.water.height(x, z), hard = power > .5, big = hard ? this.lite ? 4 : 7 : 0, n = Math.round((this.lite ? 9 : hard ? 20 : 15) * (.6 + power)), t0 = Math.random() * 6.28;
    for (let i = 0; i < n; i++) { const a = t0 + (i + Math.random()) / n * 6.283, q = Math.random(), k = 1 + 2.2 * q * power; this.tear(x + Math.cos(a) * .85, y - .05, z + Math.sin(a) * .85, Math.cos(a) * k, 1.8 + 3 * power * (1 - .5 * q), Math.sin(a) * k, .2 + .3 * power * Math.random(), this.lite ? 0 : hard ? 1 : 2); }
    for (let i = 0; i < big; i++) { const a = t0 + (i + Math.random() * .6) / big * 6.283, k = 1.2 + power; this.sheet(x + Math.cos(a) * .95, y - .12, z + Math.sin(a) * .95, Math.cos(a) * k, 2.2 + 1.9 * power * (.7 + .5 * Math.random()), Math.sin(a) * k, .36 + .4 * power * (.5 + .7 * Math.random())); }
    this.ring(x, z, 1.8 + 1.4 * power, .7);
  }

  // where the river itself throws water: read off the sim, never off a table of places
  _emit(fz) {
    const { sim, v } = this, R = sim.river, W = sim.water, g = W.surge, fs = -fz, r = Math.random, few = this.lite ? .4 : 1;
    const seen = s => s > fs - 5 && s < fs + 52;
    for (let n = Math.round(24 * few); n--;) {                   // breaking water anywhere, near more than far
      const s = fs - 4 + 50 * r() ** 1.3, x = R.cx(s) + (2 * r() - 1) * R.halfW(s), b = W.breakAt(x, -s);
      if (r() > (b - .34) * 1.5) continue;
      const y = W.height(x, -s), f = W.flow(x, -s, _f), k = .5 + .45 * r();
      this.tear(x, y, -s, f.x * k + r() - .5, 1 + 2.3 * b * r() + Math.max(0, g.climb(x, -s)), f.z * k, .14 + .34 * b * r(), 2);
      if (r() < .1) this.mist(x, y, -s, 1.1 + 1.3 * r(), .11, f.x * .5, .4, f.z * .5, 1.4);
    }
    for (const o of g.feats) if (o.broke > .6 && seen(o.s) && o.kind !== 4) for (let n = 0; n < 3 * few; n++) {   // a crest or a hole letting go
      const s = o.s + (o.kind === 1 ? .2 : 2.6) + r() - .5, x = R.cx(s) + (o.u || 0) + (2 * r() - 1) * (o.w || 3) * .8;
      if (W.breakAt(x, -s) < .2) continue;
      const f = W.flow(x, -s, _f); this.tear(x, W.height(x, -s), -s, f.x * .7, 1.6 + 1.8 * r() * o.peak, f.z * (.55 + .4 * r()), .24 + .34 * r(), 2);
    }
    for (const p of sim.pieces?.list || []) for (const j of p.jets || []) if (seen(-j.z)) {     // whatever comes up from below: bubbles first (lifters.js)
      const y = R.surfY(-j.z), hot = p.id === 'geyser', n = (j.up ? hot ? 9 : 4 : 2) * few;
      for (let i = 0; i < n; i++) { const a = 6.28 * r(), q = r() * (j.up ? .7 : 1.5); this.tear(j.x + q * Math.cos(a), W.height(j.x, j.z) + (j.up && hot ? 2.6 * r() : 0), j.z + q * Math.sin(a), Math.cos(a) * (j.up ? 1.6 : .5), j.up ? (hot ? 3.5 + 4 * r() : 2 + 2.4 * r()) : .5 + .9 * r(), Math.sin(a) * (j.up ? 1.6 : .5), j.up ? .3 + .35 * r() : .12 + .14 * r(), j.up ? 2 : 1); }
      if (hot && r() < (j.up ? .7 : .25)) this.mist(j.x + r() - .5, y + (j.up ? 2 + 2 * r() : .3), j.z + r() - .5, j.up ? 1.6 + r() : .8, .2, .3, 1.2, 0, 1.6);
    }
    if (R.SEA) for (const [, s0, u0, h] of R.breakersAt(W.t)) if (h > .45 && seen(s0)) for (let n = 0; n < 5 * few; n++) {      // the top of a wave off the sea, blown forward off it
      const u = u0 + (r() + r() - 1) * R.SEA.w * 1.25, s = s0 - .3 - .5 * r(), x = R.cx(s) + u, y = W.height(x, -s);
      this.tear(x, y, -s, 1.4 * (r() - .5), 1.1 + 1.5 * h * r(), R.SEA.c + 1.4 * r(), .18 + .26 * r(), 2);
      if (r() < .12) this.mist(x, y + .3, -s, 1.2 + r(), .13, .5, .7, R.SEA.c * .4, 1.5);
    }
    for (const w of g.walls) if (w.run > 0 && seen(w.s)) for (let n = 0; n < 3 * few; n++) {    // a wall throws it back across
      const s = w.s + (2 * r() - 1) * 3.2, x = R.cx(s) + w.side * (R.halfW(s) - .3), f = W.flow(x, -s, _f);
      this.tear(x, W.height(x, -s), -s, -w.side * (1 + 2.4 * r()), 1.7 + 2.6 * w.k * r(), f.z * .6, .26 + .36 * w.k * r(), 2);
    }
    for (const k of sim.rocks) if (seen(k.s) && k.r > .6 && r() < .16 * few * k.r) {           // and a boulder parts it
      const u = 2 * r() - 1, x = k.x + u * k.r, z = k.z + k.r * Math.sqrt(1 - u * u) + .15, q = R.speed(k.s);
      if (q > 3) this.tear(x, W.height(x, z), z, u * q * .3, .8 + .2 * q * r(), -q * .12, .14 + .22 * r(), 1);
    }
    for (const [d, h] of R.DROPS) if (seen(d - 8)) for (let n = 0; n < 3 * few; n++) {          // the foot of a fall
      const s = d + 2 + 2.4 * r(), x = R.cx(s) + (2 * r() - 1) * (R.halfW(s) - .5), y = W.height(x, -s);
      this.tear(x, y, -s, r() - .5, 1.2 + h * .5 * r(), -2 - 2 * r(), .2 + .06 * h * r(), 1);
      if (r() < .2) this.mist(x, y, -s, 1.6 + .5 * h * r(), .12, r() - .5, .5 + .1 * h, -1, 2.4);
    }
    for (const f of v.sideFalls) if (f.s > fs - 6 && f.s < fs + 60 && r() < .16 * few) this.mist(f.x, R.surfY(f.s), -f.s + (r() - .5) * f.w, 1.6 + 1.6 * r(), .15, 0, .6, -.8, 2.6);
  }

  updateAir(dt) {
    const v = this.v, A = this.aAt.array, G = this.aGo.array, H = this.aHow.array, W = this.sim.water;
    for (this.carry = Math.min(.1, this.carry + dt); this.carry > .033; this.carry -= .033) for (const z of v.panes?.spots || [v.focus.z]) this._emit(z);
    let n = 0;
    for (const p of this.pool) {
      if (p.life <= 0) continue;
      p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.kind !== 3) { p.vy -= 9.8 * dt; p.size *= 1 + (p.kind ? .9 : 0) * dt; } else { p.vy *= 1 - dt * .7; p.size += .5 * dt; }
      if (p.life <= 0) continue;
      const k = p.life / p.max, o = n++ * 4;
      A[o] = p.x; A[o + 1] = p.y; A[o + 2] = p.z; A[o + 3] = p.size;
      G[o] = p.vx; G[o + 1] = p.kind > 3 ? Math.max(1.5, p.vy) : p.vy; G[o + 2] = p.vz;      // a sheet does not turn over at the top
      H[o] = p.kind; H[o + 1] = p.a * (p.kind !== 3 ? Math.min(1, k * (p.kind > 3 ? 1.7 : 2.5)) : Math.min(1, 4 * k * (1 - k))); H[o + 2] = p.kind === 0 ? 1 : p.flip;
    }
    this.air.geometry.instanceCount = n; this.air.visible = n > 0;
    this.aAt.needsUpdate = this.aGo.needsUpdate = this.aHow.needsUpdate = true;
    // drops are lit like foam, half in and half out of the sun; mist is mostly sky and haze
    const U = this.AU, sky = this.U.uSky.value, l = (sky.r * .3 + sky.g * .55 + sky.b * .15) / Math.PI;
    _c.copy(v.sun.color).multiplyScalar(v.sun.intensity / Math.PI);
    const w = (_c.r * .3 + _c.g * .55 + _c.b * .15) * .3 + l * 1.5;
    U.uLit.value.setRGB(_c.r * .12 + w * 1.08, _c.g * .12 + w * 1.13, _c.b * .12 + w * 1.17);
    U.uSoft.value.copy(v.scene.fog.color).multiplyScalar(.75).add(_c.multiplyScalar(.14));
    U.uFog.value.set(v.scene.fog.near, v.scene.fog.far);
    U.uRider.value.copy(v.focus); if (!v.chasing) U.uRider.value.copy(v.camera.position).y -= .01;
  }
}
