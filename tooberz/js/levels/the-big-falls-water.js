// The Big Falls: everything that falls. The river itself going over the edge, the falls down both walls, the cloud
// that stands over it all from the first metre, the rainbow and the birds. Used by the-big-falls-look.js.
import * as THREE from '../../vendor/three.module.min.js';
import { U, UNI, clamp, mix } from '../look-kit.js?v=26';
import { smooth } from '../parts.js?v=26';
import { LIP, FOOT } from './the-big-falls.js?v=26';

const NOISE = `float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }`;
const END = `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/** the river on its way over: laid on the river's own sheet, corner for corner, so it is always exactly where the water is */
export function rush(view, kit, R) {
  const geo = view.white?.mesh.geometry; if (!geo) return null;
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, defines: kit.phone ? { LITE: 1 } : {},
    uniforms: { uTime: kit.time, uC: { value: R.cx(LIP + 20) }, uFog: kit.fogAt, ...U },
    vertexShader: 'varying vec3 w; varying float vD; void main(){ w = position; vec4 m = modelViewMatrix * vec4(position, 1.); vD = -m.z; gl_Position = projectionMatrix * m; }',
    fragmentShader: UNI + NOISE + `uniform float uTime, uC; uniform vec2 uFog; varying vec3 w; varying float vD;
void main(){
  float s = -w.z, x = w.x - uC, wob = n(vec2(x * .5, s * .35)) - .5;
  float over = smoothstep(${LIP - 2}., ${LIP + 5}., s + wob * 3.), foot = smoothstep(${FOOT - 9}., ${FOOT + 1}., s + wob * 5.), fall = over * (1. - foot);
  float pull = smoothstep(${LIP - 40}., ${LIP - 3}., s) * (1. - over), pool = foot * (1. - smoothstep(${FOOT + 8}., ${FOOT + 26}., s + wob * 8.));
  if (fall + pull + foot < .01) discard;
  float far = smoothstep(18., 70., vD), bend = x + 1.2 * (n(vec2(x * .33 + 7., s * .045)) - .5);
  // long ropes of white, each at its own pace, with green glass between
  float a = n(vec2(bend * 1.15, s * .070 - uTime * 1.05)), b = n(vec2(bend * 3.1 + 9., s * .15 - uTime * 2.3));
  #ifdef LITE
  float k = a * .6 + b * .4, c = b;
  #else
  float c = n(vec2(bend * 8. + 3., s * .42 - uTime * 6.2)), k = a * .46 + b * .34 + c * .20;
  #endif
  k += .05 * smoothstep(5., 12.5, abs(x));                          // whiter along both walls
  #ifdef LITE
  k -= .035;
  #endif
  float rope = smoothstep(.50, .57, k), core = smoothstep(.60, .66, k), dark = smoothstep(.40, .30, k);
  vec3 sky = uSkyC, sun = uSunC, white = (sky * .55 + sun * .42 + .10) * vec3(.91,1.,1.07), glass = vec3(.10,.62,.60) * (sky * .75 + sun * .5) + vec3(.0,.05,.05), deep = vec3(.01,.22,.30) * (sky + sun * .3);
  vec3 col = mix(glass, white * vec3(.80,.97,1.), rope); col = mix(col, white * 1.08, core); col = mix(col, deep, dark * .75 * (1. - rope));
  col *= mix(vec3(1.), vec3(.60,.88,.97), rope * smoothstep(.52, .40, c));   // thin blue lines inside the widest ropes
  float al = fall * mix(.34, .93, max(rope, dark * .55));
  // the last flat metres: smooth, drawn out into threads that all point at the edge
  float thread = smoothstep(.54, .66, n(vec2(bend * 5.2, s * .040 - uTime * .34)) * .55 + n(vec2(bend * 13., s * .10 - uTime * .8)) * .30 + n(vec2(x * .7, s * .30 - uTime * 1.2)) * .15);
  if (pull > .0) { col = mix(col, mix(deep, white, thread), pull * (1. - fall)); al = max(al, pull * mix(.38, .66 * smoothstep(.25, .6, n(vec2(x * .35, s * .12 - uTime * .5)) + .12), thread)); }
  // the edge: thin water with the light coming through it, and a torn white hem
  float hem = smoothstep(${LIP - 5}., ${LIP - 1}., s + wob * 2.) * (1. - smoothstep(${LIP + 2}., ${LIP + 9}., s + wob * 4.));
  col = mix(col, vec3(.22,1.02,.84) * (sky * .7 + sun * .55), hem * .8 * (1. - rope)); col = mix(col, white * 1.15, hem * smoothstep(.50, .60, n(vec2(x * 2.6, s * .35 - uTime * 1.6)))); al = max(al, hem * .9);
  // and where it lands: torn white in three sizes running outward, blue on its shady side, teal showing between
  if (pool > .01) { vec2 o = vec2(x * (1. - .010 * (s - ${FOOT}.)), s * .72 - uTime * 2.6); o += 1.5 * (vec2(n(o * .55 + 3.), n(o * .55 + 21.)) - .5);
    float big = n(o * .62), mid = n(o * 1.7 + 7.), m = big * .40 + mid * .30, sun1 = n(o * 1.7 + 7. + vec2(.40, .32)) - mid;
    #ifdef LITE
    m += n(o * 4.6 + 11.) * .30;
    #else
    float fine = n(o * 4.4 + 11.); m += fine * .18 + n(o * 10.5 + 2.) * .12; sun1 += .5 * (n(o * 4.4 + 11. + vec2(.45, .35)) - fine);
    #endif
    float cut = mix(.62, .478, pool), aa = max(.004, fwidth(m) * .8), bw = smoothstep(cut - aa, cut + aa, m), thick = smoothstep(cut + .02, cut + .10, m);
    vec3 heap = mix(white * vec3(.62,.80,.90), white * 1.10, smoothstep(-.05, .07, sun1 + .05 * thick)); col = mix(col, mix(vec3(.03,.42,.50) * (sky * .75 + sun * .4), heap, bw), pool); al = max(al, pool * mix(.72, .97, bw)); }
  // the pool: bright, shallow, turquoise
  float tint = (.16 + .16 * smoothstep(.42, .58, n(vec2(x * .22, s * .16 - uTime * .12)))) * foot; if (al < tint) { col = mix(vec3(.07,.66,.66) * (sky * .8 + sun * .35), col, al / tint); al = tint; }
  col = mix(col, uFogC, smoothstep(uFog.x, uFog.y, vD)); gl_FragColor = vec4(col, al);` + END }));
  m.frustumCulled = false; m.renderOrder = 0; return m;
}

/** how high the rock that is drawn, and hit, stands at x, z: the river's own grid, not the sum behind it */
export function rockAt({ pos, cols, rows }) {
  return (x, z) => {
    const q = clamp((30 - z) / 2, 0, rows - 1.001), r = q | 0, t = q - r, A = r * cols, B = A + cols, X = c => mix(pos[(A + c) * 3], pos[(B + c) * 3], t), y = i => pos[i * 3 + 1]; let lo = 0, hi = cols - 1;
    while (hi - lo > 1) { const m = lo + hi >> 1; if (X(m) <= x) lo = m; else hi = m; }
    const x0 = X(lo), u = clamp((x - x0) / (X(hi) - x0 || 1), 0, 1), a = y(A + lo), b = y(A + hi), e = y(B + lo), f = y(B + hi);
    return u + t <= 1 ? a + u * (b - a) + t * (e - a) : f + (1 - u) * (e - f) + (1 - t) * (b - f);
  };
}

/** falls down the walls. list: { s, side, w }. Each is one body of water: it goes by the highest rock anywhere across its
 *  width, so it never dips into the wall, flies off every step, and comes down free of the rock into the river */
export function curtains(kit, R, rock, list) {
  const P = [], A = [], I = [], feet = [], rows = kit.phone ? 46 : 84;
  for (const f of list) {
    const X = (s, d) => R.cx(s) + f.side * (R.halfW(s) + d), n = Math.ceil(f.w) + 2, crest = [], D0 = f.from || 17;
    for (let i = 0; i <= 84; i++) { let m = -1e9; for (let k = 0; k <= n; k++) { const s = f.s + (k / n - .5) * (f.w + 1.6); m = Math.max(m, rock(X(s, i * .25 - 1), -s)); } crest.push(m); }
    const over = d => { const q = clamp((d + 1) * 4, 0, 83.99), i = q | 0; return mix(crest[i], crest[i + 1], q - i); }, low = R.surfY(f.s + f.w * .5 + 1) - 2;
    let d = D0, y = over(d) + .3, vd = 1.8, vy = 0, len = 0; const path = [[d, y, 0]];
    for (let k = 0; k < 4000 && y > low; k++) { const d0 = d, y0 = y; vy -= .28; d = Math.max(-.45, d - vd * .028); y += vy * .028; const r = over(d) + .42; if (y <= r) { y = r; vy = Math.min(0, Math.max(-5, (y - y0) / .028)); vd = Math.min(2.7, vd + .12); if (d <= -.44) break; } else vd += (.8 - vd) * .035; len += Math.hypot(d - d0, y - y0); path.push([d, y, len]); }
    const cols = Math.max(4, Math.ceil(f.w / (kit.phone ? 1.4 : .8))), base = P.length / 3, land = [];
    for (let c = 0; c <= cols; c++) {
      const e = c / cols, s = f.s + (e - .5) * f.w, sea = R.surfY(s) - .1; let j = path.findIndex(p => p[1] <= sea); if (j < 1) j = path.length - 1;
      const a = path[j - 1], b = path[j], total = mix(a[2], b[2], clamp((a[1] - sea) / (a[1] - b[1] || 1), 0, 1)), fat = .28 * Math.sin(s * 2.3 + f.s) + .16 * Math.sin(s * 5.1); let q = 1;
      for (let i = 0; i <= rows; i++) { const l = total * i / rows; while (q < path.length - 1 && path[q][2] < l) q++; const u = path[q - 1], v = path[q], k = clamp((l - u[2]) / (v[2] - u[2] || 1), 0, 1), D = mix(u[0], v[0], k) - fat * smooth(3, 9, l), x = X(s, D), g = rock(x, -s) + .25, Y = Math.max(mix(g, mix(u[1], v[1], k), smooth(.5, 5, l)), l < 5 ? g : -1e9);
        P.push(x, Y, -s); A.push((e - .5) * f.w + f.s * 3.1, l, e, total - l); if (i === rows) land.push([x, sea, s]); }
    }
    feet.push({ ...f, x: land[cols >> 1][0], land });
    for (let c = 0; c < cols; c++) for (let i = 0; i < rows; i++) { const a = base + c * (rows + 1) + i, b = a + rows + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aF', new THREE.Float32BufferAttribute(A, 4)); g.setIndex(I); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: kit.time, uFog: kit.fogAt, ...U },
    vertexShader: 'attribute vec4 aF; varying vec4 f; varying vec3 N; varying float vD; void main(){ f = aF; N = normal; vec4 m = modelViewMatrix * vec4(position, 1.); vD = -m.z; gl_Position = projectionMatrix * m; }',
    fragmentShader: UNI + NOISE + `uniform float uTime; uniform vec2 uFog; varying vec4 f; varying vec3 N; varying float vD;
void main(){ float x = f.x + .5 * (n(vec2(f.x * .8, f.y * .10)) - .5), t = uTime;
  float a = n(vec2(x * 1.5, f.y * .075 - t * .85)), b = n(vec2(x * 4.2 + 5., f.y * .17 - t * 2.1)), c = n(vec2(x * 10., f.y * .45 - t * 5.)), px = max(fwidth(f.x), fwidth(f.y) * .06);
  // a thread thinner than a pixel is a row of dots: each size goes before it gets there
  a = mix(a, .5, smoothstep(.25, .8, px * 1.5)); b = mix(b, .5, smoothstep(.18, .6, px * 4.2)); c = mix(c, .5, smoothstep(.15, .5, px * 10.)); float k = a * .48 + b * .34 + c * .18, edge = min(f.z, 1. - f.z) * 2.;
  float hit = smoothstep(3.2, 0., f.w + 1.6 * (c - .5)); k += .07 * hit + .02;
  // it frays at both sides, and at the bottom it goes to spray: never a cut edge
  float hem = smoothstep(.1, 2.6, f.w + 3.4 * (b - .5) + 1.6 * (c - .5)), body = edge * 1.5 + (k - .5) * 2.1 - .10, sa = clamp(fwidth(body), .04, .5), ka = max(.025, fwidth(k)); if (body < .10 || hem < .02) discard;
  float rope = smoothstep(.495 - ka, .495 + ka, k), core = smoothstep(.60 - ka, .60 + ka, k), dark = smoothstep(.42, .35, k);
  vec3 Nn = normalize(N); float side = .74 + .26 * abs(dot(Nn, uSunV)); vec3 white = (uSkyC * .62 + uSunC * .36 + .10) * vec3(.88,1.,1.10) * side;
  vec3 col = mix(vec3(.20,.70,.78) * (uSkyC * .8 + uSunC * .35), white * vec3(.74,.93,1.), rope); col = mix(col, white * 1.14, core); col = mix(col, vec3(.04,.36,.48) * (uSkyC + uSunC * .2), dark * .85); col *= mix(vec3(1.), vec3(.58,.84,.95), rope * smoothstep(.40, .28, c) * .8);
  col = mix(col, uFogC, smoothstep(uFog.x, uFog.y, vD) * .85); gl_FragColor = vec4(col, smoothstep(.10, .12 + 2. * sa, body) * smoothstep(0., 2., f.y) * hem);` + END }));
  m.renderOrder = 1; m.frustumCulled = false; return { m, feet };
}

/** the cloud that stands on the foot of the falls: over the trees from the first metre, and it grows. Seen from the edge it fills
 *  the gap. Too far for the lens, so it is drawn nearer and smaller */
export function plume(kit, R) {
  const S = FOOT + 8, O = new THREE.Vector3(R.cx(S), R.surfY(S) + 1, -S), deep = R.surfY(LIP) - O.y, gone = { value: 0 }, size = { value: new THREE.Vector4(50, 100, 1, 0) }, E = new THREE.Vector3();
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 2, 1, 3, 2]);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { gone, size, uTime: kit.time, ...U },
    vertexShader: 'uniform vec4 size; varying vec2 q; void main(){ q = position.xy; vec4 m = modelViewMatrix * vec4(0., position.y * size.y, 0., 1.); m.x += position.x * size.x * size.z; gl_Position = projectionMatrix * m; }',
    fragmentShader: UNI + NOISE + `varying vec2 q; uniform float uTime, gone; uniform vec4 size;
// heads of cloud packed side by side, melted a little into each other. Gives the way they face and how far they stand out
vec3 heads(vec2 p, float soft){ vec2 i = floor(p), f = fract(p), N = vec2(0.); float W = 1e-4; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 g = vec2(x, y), c = g + .5 + .72 * (vec2(h(i + g), h(i + g + 17.)) - .5), e = f - c; float r = .62 + .34 * h(i + g + 5.), z = r * r - dot(e, e), w = exp(soft * z); N += e / r * w; W += w; } return vec3(N / W, log(W) / soft); }
void main(){ vec2 p = q * size.xy / 50.; float up = clamp((q.y * size.y - size.w) / (size.y - size.w), 0., 1.), t = uTime;     // 0 at the edge of the falls, 1 at the top
  float lean = q.x - .16 * up * up - .05 * sin(up * 5. - t * .12), wide = mix(.50, .74, smoothstep(.05, .7, up)), env = 1. - lean * lean / (wide * wide) - 1.25 * pow(max(0., up - .50) * 2., 2.);
  if (env < -.9) discard;
  vec3 A = heads(p * vec2(2.5, 2.3) + vec2(0., -t * .13), 7.), B = heads(p * 6.2 + A.xy * .5 + vec2(3., -t * .30), 8.); float bump = A.z * .75 + B.z * .32;
  float a = smoothstep(.0, .26, env + bump * 1.25 - .42 + .25 * (n(p * 14. - vec2(0., t * .8)) - .5)); if (a < .01) discard;
  float l = dot(A.xy * .95 + B.xy * .45, vec2(.62, .72)) + .34 * (up - .55) + .30 * lean + .20 * (bump - .4) + .14 * (n(p * 9. + A.xy) - .5) - .05;
  vec3 w = (uSkyC * .45 + uSunC * .34 + .34) * vec3(.88, 1., 1.12), c = mix(w * vec3(.34,.54,.80), w * vec3(.66,.84,1.), smoothstep(-.46, -.16, l)); c = mix(c, w * 1.16, smoothstep(.02, .24, l));
  gl_FragColor = vec4(c, a * .97 * (1. - gone));` + END }));
  m.frustumCulled = false; m.renderOrder = 1; m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false;
  m.onBeforeRender = (r, sc, cam) => { E.setFromMatrixPosition(cam.matrixWorld); const d = E.distanceTo(O), k = Math.min(1, 150 / d), far = smooth(150, 420, d); gone.value = smooth(LIP + 6, LIP + 46, -E.z); size.value.set(mix(44, 82, far), deep + mix(44, 140, far), k, deep); m.matrixWorld.makeScale(k, k, k).setPosition(E.x + (O.x - E.x) * k, E.y + (O.y - E.y) * k, E.z + (O.z - E.z) * k); };
  return m;
}

/** white mist lying across the gorge: it boils up from under the edge, hangs along the walls and hides the foot. It opens as you come.
 *  list: [s, metres under its foot, how high, how thick, walls only 0..1] */
export function mist(kit, R, list) {
  const P = [], Q = [], K = [], I = [];
  list.forEach(([s, low, high, a, walls], i) => { const x = R.cx(s), w = R.halfW(s) + 7, y = R.surfY(s) - low, o = i * 4; for (const [u, v] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) { P.push(x + u * w, y + v * high, -s); Q.push(u, v, w, high); K.push(a, walls, i * 7.3); } I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(Q, 4)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: kit.time, ...U }, vertexShader: 'attribute vec4 aQ; attribute vec3 aK; varying vec4 q; varying vec3 k; varying float vD; void main(){ q = aQ; k = aK; vec4 m = modelViewMatrix * vec4(position, 1.); vD = -m.z; gl_Position = projectionMatrix * m; }',
    fragmentShader: UNI + NOISE + `varying vec4 q; varying vec3 k; varying float vD; uniform float uTime;
void main(){ vec2 p = vec2(q.x * q.z, q.y * q.w); float t = uTime; vec2 o = p * vec2(.26, .34) + vec2(k.z, -t * .55); o += .8 * (vec2(n(o * 1.3 + 4.), n(o * 1.3 + 13.)) - .5);
  float a = n(o), b = n(o * 2.6 + 5. - vec2(0., t * .5)), c = a * .62 + b * .38, top = 1. - q.y - .34 * (1. - c * 1.6), al = smoothstep(.0, .42, top) * smoothstep(.22, .55, c + .25 * (1. - q.y)) * smoothstep(1., .80, abs(q.x)) * mix(1., smoothstep(.35, .72, abs(q.x)), k.y);
  al *= k.x * smoothstep(10., 26., vD) * (1. - .6 * smoothstep(120., 170., vD)); if (al < .01) discard;
  float lit = n(o + vec2(-.30, .42)) * .62 + b * .38 - c; vec3 w = (uSkyC * .45 + uSunC * .34 + .34) * vec3(.93, 1., 1.08); gl_FragColor = vec4(mix(w * vec3(.66,.82,.96), w * 1.12, smoothstep(.12, -.10, lit)), al);` + END }));
  m.frustumCulled = false; m.renderOrder = 2; return m;
}

/** a rainbow standing in the pool */
export function rainbow(kit, R, s) {
  const g = new THREE.PlaneGeometry(2, 1); g.translate(0, .5, 0); const W = 25;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...U }, vertexShader: 'varying vec2 q; varying float vD; void main(){ q = position.xy; vec4 m = modelViewMatrix * vec4(position, 1.); vD = -m.z; gl_Position = projectionMatrix * m; }',
    fragmentShader: `varying vec2 q; varying float vD;
void main(){ float r = length(q), i = (r - .68) / .28, a = smoothstep(0., .22, i) * smoothstep(1., .78, i), z = clamp(i, 0., .999) * 5., f = smoothstep(.12, .88, fract(z)); int b = int(z);
  vec3 K[6]; K[0] = vec3(.55,.34,.95); K[1] = vec3(.20,.52,1.); K[2] = vec3(.14,.85,.45); K[3] = vec3(1.,.90,.22); K[4] = vec3(1.,.50,.14); K[5] = vec3(1.,.20,.24); vec3 c = mix(K[b], K[min(b + 1, 5)], f);
  gl_FragColor = vec4(c * 1.15, a * .60 * smoothstep(0., .25, q.y) * smoothstep(24., 56., vD) * (1. - .35 * smoothstep(70., 150., vD)));` + END }));
  m.scale.set(W, W, 1); m.position.set(R.cx(s), R.surfY(s) - 1.5, -s); m.renderOrder = 5; return m;
}

/** red birds, going up off the edge in a turning crowd. One drawing */
export function birds(kit, R, n = kit.phone ? 22 : 46) {
  const g = new THREE.InstancedBufferGeometry(), r = kit.rnd(17); g.instanceCount = n;
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -.62, .16, .02, 0, -.16, .02, 0, 0, 0, .55, .12, .02, -.2, .62, 0, .02, .14, .02, .2, 1.25, 0, .22, -.12, .02, -.2, -.62, 0, .02, -.14, .02, .2, -1.25, 0, .22], 3)); g.setIndex([0, 1, 2, 1, 3, 2, 4, 5, 6, 5, 7, 6, 8, 10, 9, 9, 10, 11]);
  g.setAttribute('aB', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: n }, () => [9 + r() * 16, r(), r() * 6.28, .7 + r() * .6]).flat()), 4));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uTime: kit.time, uFog: kit.fogAt, ...U },
    vertexShader: `attribute vec4 aB; uniform float uTime; varying float vX, vD; void main(){ float f = fract(uTime * .045 * aB.w + aB.y), a = aB.z + uTime * .55 * aB.w, R = aB.x * (.55 + .9 * f), S = mix(.42, .72, aB.y) * smoothstep(0., .06, f) * smoothstep(1., .9, f);
      vec3 c = vec3(cos(a) * R, 3. + 32. * f + sin(a * 2. + aB.z) * 1.2, sin(a) * R), fw = normalize(vec3(-sin(a), .25, cos(a))), rt = normalize(cross(vec3(0., 1., 0.), fw)), up = cross(fw, rt);
      vec3 p = position * S; p.y += abs(p.x) * .9 * sin(uTime * 9. * aB.w + aB.z * 5.); vX = abs(position.x); vec4 m = modelViewMatrix * vec4(c + rt * p.x + up * p.y - fw * p.z, 1.); vD = -m.z; gl_Position = projectionMatrix * m; }`,
    fragmentShader: UNI + 'varying float vX, vD; uniform vec2 uFog; void main(){ vec3 c = mix(vec3(.95,.13,.10), vec3(1.,.96,.9), step(.6, vX) * step(vX, 1.1)); gl_FragColor = vec4(mix(c * (uSkyC * .5 + uSunC * .35), uFogC, smoothstep(uFog.x, uFog.y, vD) * .7), 1.);' + END }));
  m.position.set(R.cx(LIP + 6), R.surfY(LIP) - 2, -(LIP + 6)); m.frustumCulled = false; return m;
}
