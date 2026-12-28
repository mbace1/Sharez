// The dragon of the grey wood, or what is left of it: a scaled hide in rags over the ribs,
// something still burning in there, and the rope somebody once tied round its neck.
//
// It is drawn as three meshes: the body, one skin over a string of bones that the game
// lays along the path the head has flown; the head; and the jaw. Hair, whiskers and paper
// are pushed about in the vertex shader by where the head has just been.
import * as THREE from './vendor/three.module.min.js';
import { WHO } from './place.js?v=16';
const V3 = THREE.Vector3, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, bump = (x, c, w) => Math.exp(-(((x - c) / w) ** 2));
const BONE = 0, HIDE = 1, COAL = 2, HAIR = 3, STRAW = 4, PAPER = 5;

// ---------- a heap of parts that becomes one geometry ----------
class Heap {
  constructor(skin) { this.skin = skin; for (const k of ['p', 'n', 'look', 'sc', 'sw', 'si', 'swt', 'ix']) this[k] = []; }
  // `look`: what it is made of, how shut-in it is (1 is open air), how much of the fire it sees
  add(g, { kind = BONE, ao = 1, glow = 0, sc = null, sw = null, at = null } = {}) {
    if (!g.attributes.normal) g.computeVertexNormals(); const P = g.attributes.position, N = g.attributes.normal, o = this.p.length / 3, v = new V3(), n = new V3(), f = (x, i) => typeof x === 'function' ? x(v, n, i) : x;
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i); n.fromBufferAttribute(N, i); this.p.push(v.x, v.y, v.z); this.n.push(n.x, n.y, n.z); this.look.push(kind, f(ao, i), f(glow, i)); const s = sc ? sc(v, n, i) : [0, 0], w = sw ? sw(v, n, i) : [0, 0, 0, 0]; this.sc.push(...s); this.sw.push(...w);
      if (this.skin) { const { L, N: B } = this.skin, x = 1 - (at === null ? v.z : at) / L, k = Math.floor(x), t = x - k, b = [(1 - t) ** 3 / 6, (3 * t ** 3 - 6 * t * t + 4) / 6, (-3 * t ** 3 + 3 * t * t + 3 * t + 1) / 6, t ** 3 / 6]; for (let j = 0; j < 4; j++) { this.si.push(clamp(k - 1 + j, 0, B - 1)); this.swt.push(b[j]); } }
    }
    const I = g.index; if (I) for (let i = 0; i < I.count; i++) this.ix.push(I.getX(i) + o); else for (let i = 0; i < P.count; i++) this.ix.push(i + o); g.dispose(); return this;
  }
  done() {
    const g = new THREE.BufferGeometry(), put = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); put('position', this.p, 3); put('normal', this.n, 3); put('look', this.look, 3); put('sc', this.sc, 2); put('sw', this.sw, 4);
    if (this.skin) { g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4)); put('skinWeight', this.swt, 4); } g.setIndex(this.ix); return g;
  }
}
// a limb, a horn, a tooth: thick where `r` says, along these points
function limb(pts, r, steps = 8, sides = 6, flat = 1) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => new V3(...p))), F = c.computeFrenetFrames(steps, false), P = [], I = [], v = new V3();
  for (let i = 0; i <= steps; i++) { const t = i / steps, o = c.getPointAt(t), q = r(t); for (let j = 0; j < sides; j++) { const a = j / sides * Math.PI * 2; v.copy(o).addScaledVector(F.normals[i], Math.cos(a) * q * flat).addScaledVector(F.binormals[i], Math.sin(a) * q); P.push(v.x, v.y, v.z); if (i < steps) { const A = i * sides + j, B = i * sides + (j + 1) % sides; I.push(A, B, A + sides, B, B + sides, A + sides); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const point = (r, k = .8) => t => r * Math.max(.02, (1 - t) ** k);
// a shell lofted along z: [z, middle, half as wide, up, down]
function shell(S, rows, cols, push) {
  const P = [], I = [], at = z => { let i = 0; while (i < S.length - 2 && z > S[i + 1][0]) i++; const a = S[Math.max(0, i - 1)], b = S[i], c = S[i + 1], d = S[Math.min(S.length - 1, i + 2)], t = clamp((z - b[0]) / (c[0] - b[0]), 0, 1), t2 = t * t, t3 = t2 * t; return [1, 2, 3, 4].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3)); };
  const z0 = S[0][0], z1 = S[S.length - 1][0], v = new V3(); for (let i = 0; i <= rows; i++) { const z = mix(z0, z1, i / rows), [y, w, u, d] = at(z); for (let j = 0; j < cols; j++) { const a = j / cols * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), q = (Math.abs(s) ** 2.5 + Math.abs(c) ** 2.5) ** (-1 / 2.5); v.set(s * q * Math.max(.004, w), y + c * q * Math.max(.004, c > 0 ? u : d), z); if (push) push(v); P.push(v.x, v.y, v.z); if (i < rows) { const A = i * cols + j, B = i * cols + (j + 1) % cols; I.push(A, B, A + cols, B, B + cols, A + cols); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
// hair: ribbons that know how far along themselves each corner is
function strands(list, seg = 6) {
  const P = [], I = [], S = []; for (const { o, d, l, w, ph } of list) { const D = new V3(...d).normalize(), side = new V3(Math.sin(ph * 7), Math.cos(ph * 5), Math.sin(ph * 3)).cross(D).normalize(), b = P.length / 3; for (let i = 0; i <= seg; i++) { const s = i / seg, q = w * (1 - s * .85) * (s < .01 ? .6 : 1); for (const k of [-1, 1]) { P.push(o[0] + D.x * l * s + side.x * q * k, o[1] + D.y * l * s + side.y * q * k, o[2] + D.z * l * s + side.z * q * k); S.push([s, l, ph, 1]); } if (i < seg) { const A = b + i * 2; I.push(A, A + 1, A + 2, A + 1, A + 3, A + 2); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return [g, S];
}

// ---------- what it is made of ----------
function skin(u) {
  const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .6, metalness: 0 });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u, { uWho: { value: WHO } });
    sh.vertexShader = 'attribute vec3 look; attribute vec2 sc; attribute vec4 sw; uniform vec3 drag; uniform float tt; varying vec3 vLook, vRest; varying vec2 vSc;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vLook = look; vRest = position; vSc = sc;
      if (sw.w > 0.) { float s = sw.x, k = s * s * sw.y; transformed += drag * k * sw.w; transformed += vec3(sin(tt * 2.1 - s * 3.4 + sw.z * 9.), sin(tt * 1.7 - s * 2.8 + sw.z * 5.), sin(tt * 1.3 - s * 3. + sw.z * 7.)) * k * .16 * sw.w; }`);
    sh.fragmentShader = 'uniform vec4 uWho[4]; uniform float heat, tt, wet; varying vec3 vLook, vRest; varying vec2 vSc; float hB; vec3 ember;\n' + sh.fragmentShader.replace('#include <map_fragment>', `
      // she is as long as the clearing is wide: where she hangs between you and yourself, there is a window in her
      for (int i = 0; i < 4; i++) { if (uWho[i].w < .5) continue; vec3 ry = vFogW - cameraPosition; float rl = length(ry), al = dot(uWho[i].xyz - cameraPosition, ry / rl); if (rl > al - .5) continue; vec3 off = cameraPosition + ry / rl * al - uWho[i].xyz; float el = length(vec2(length(off.xz) / .95, off.y / 1.45)); if (el < 1. && fract(dot(floor(mod(gl_FragCoord.xy, 4.)), vec2(.25, .5625)) + .03) < .90 * smoothstep(1., .6, el)) discard; }
      float n1 = aN(vRest * 3.1), n2 = aN(vRest * 11.), n3 = aN(vRest * 34.); vec3 col; float rough = .62; hB = n2 * .010 + n3 * .004; ember = vec3(0.);
      if (vLook.x < .5) { float crack = smoothstep(.030, .0, abs(aN(vRest * vec3(7., 7., 2.6) + 4.) - .5)) * smoothstep(.35, .6, n1); col = mix(vec3(.82, .72, .56), vec3(.36, .29, .20), smoothstep(.35, .75, n1 * .6 + n2 * .4)); col = mix(col, vec3(.09, .11, .06), smoothstep(.60, .80, n1) * .6); col *= 1. - .75 * crack; hB -= crack * .02; }
      else if (vLook.x < 1.5) { vec2 g = vSc; float row = floor(g.x); g.y += mod(row, 2.) * .5; vec2 f = vec2(fract(g.x), fract(g.y) - .5); float d = length(vec2(f.x * .85, f.y * 1.15)), lip = smoothstep(.62, .50, d), id = fract(sin(dot(vec2(row, floor(g.y)), vec2(12.98, 78.2))) * 4375.5);
        col = mix(vec3(.018, .026, .024), mix(vec3(.050, .070, .060), vec3(.085, .082, .055), id), lip * (.35 + .65 * f.x)); col *= .55 + .9 * n1; col = mix(col, vec3(.055, .030, .020), smoothstep(.62, .80, aN(vRest * 1.7 + 9.)) * .8); hB += lip * f.x * .050; rough = mix(.42, .62, id); }
      else if (vLook.x < 2.5) { float c = smoothstep(.46, .66, aN(vRest * 2.6 + vec3(0., -tt * .35, tt * .12)) * .6 + aN(vRest * 7. - vec3(0., tt * .8, 0.)) * .4); col = vec3(.012); ember = mix(vec3(.10, .008, .002), vec3(3.4, .82, .14), c) * heat; }
      else if (vLook.x < 3.5) { col = vec3(.020, .018, .020) * (.6 + .9 * n2); rough = .45; }
      else if (vLook.x < 4.5) { col = vec3(.30, .23, .12) * (.55 + .7 * n2); rough = .95; hB += .02 * sin(vSc.x * 6.283 + vSc.y * 6.283); col *= .7 + .3 * sin(vSc.x * 6.283 + vSc.y * 6.283); }
      else { col = vec3(.62, .58, .52) * (.72 + .35 * n1); rough = .9; }
      diffuseColor.rgb = col * (vLook.y * .85 + .15); ember += vec3(1.5, .34, .06) * vLook.z * heat * (.65 + .5 * aN(vec3(vRest.xy * 2., tt * 1.6)));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(rough, rough * (vLook.x < .5 ? .78 : .45), wet);')
      .replace('#include <normal_fragment_maps>', `{ vec3 sx = dFdx(vViewPosition), sy = dFdy(vViewPosition), a = cross(sy, normal), b = cross(normal, sx); float det = dot(sx, a); vec3 gr = sign(det) * (dFdx(hB) * a + dFdy(hB) * b); normal = normalize(abs(det) * normal + gr * faceDirection); }`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += ember + vec3(.42, .52, .72) * .30 * pow(1. - abs(dot(normal, normalize(vViewPosition))), 3.) * vLook.y;');
  };
  m.customProgramCacheKey = () => 'ryu'; return m;
}

// ---------- the thing itself ----------
// `N` bones, `L` metres apart; `radius(i)` is how thick the game believes it to be there
export function buildRyu({ N, L, radius, light }) {
  const u = { drag: { value: new V3() }, tt: { value: 0 }, heat: { value: .7 }, wet: { value: 1 } }, m = skin(u), R = z => { const x = clamp(-z / L, 0, N - 1), i = Math.min(N - 2, x | 0); return mix(radius(i), radius(i + 1), x - i); }, U = z => clamp(-z / L / (N - 1), 0, 1);
  let sd = 7; const rnd = (a = 0, b = 1) => { sd = sd * 16807 % 2147483647; return a + sd / 2147483647 * (b - a); }, wob = x => Math.sin(x * 1.7) * .5 + Math.sin(x * 4.3 + 1) * .3 + Math.sin(x * 9.1 + 2) * .2;
  const fat = z => R(z) * (.70 + .34 * bump(U(z), .20, .13) + .10 * bump(U(z), .52, .1));
  const body = new Heap({ N: N + 1, L });          // one bone more than the game knows of: the nape, which goes with the head
  { // the hide: shut round the neck and the tail, in rags over the ribs
    const per = light ? 3 : 5, rows = (N - 1) * per, cols = light ? 13 : 19, P = [], I = [], S = [], z = i => .62 * L - i / rows * ((N - 1) * L + .62 * L);
    for (let i = 0; i <= rows; i++) { const Z = z(i), q = fat(Z), k = U(Z), rag = Math.min(1, bump(k, .22, .13) + bump(k, .50, .07) * .8), A = mix(Math.PI, 1.18 + .34 * wob(i * .7) + rnd(-.22, .22), rag); for (let j = 0; j < cols; j++) { const s = j / (cols - 1) * 2 - 1, a = s * A, fl = 1 + .05 * wob(i * .5 + s * 5) + (rag > .3 ? .10 * s ** 6 * (1 + wob(i)) : 0), end = i === rows ? .02 : i === 0 ? .5 : i < per ? .5 + .5 * i / per : 1; P.push(Math.sin(a) * q * .92 * fl * end, Math.cos(a) * q * 1.04 * fl * end, Z); S.push([i / per * 6.5, (s * A) / Math.PI * 11]); if (i < rows && j < cols - 1) { const o = i * cols + j; I.push(o, o + cols, o + 1, o + 1, o + cols, o + cols + 1); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); body.add(g, { kind: HIDE, sc: (v, n, i) => S[i], ao: v => .62 + .38 * clamp(v.y / fat(v.z) + .6, 0, 1) });
  }
  // a comb of blades down the back
  for (let i = 0; i < (N - 1) * 2.4; i++) { const Z = .2 - i / 2.4 * L, q = fat(Z), h = q * (.62 + .30 * Math.sin(i * 1.9) + .25 * bump(U(Z), .1, .1)); body.add(limb([[0, q * .96, Z + .10], [0, q + h * .55, Z - h * .25], [rnd(-.06, .06), q + h, Z - h * .95]], point(q * .17, .7), 5, 5, .28), { kind: i % 5 ? HIDE : BONE, sc: () => [.5, .5], at: Z, ao: v => clamp((v.y - q) / h + .45, .35, 1) }); }
  // ribs, and the coals behind them
  for (let i = 0; i < N * .66 * 2; i++) { const Z = -.55 * L - i * L / 2, k = U(Z), q = fat(Z) * .90, w = q * (.080 + .02 * Math.sin(i * 3)); if (k > .64) break; for (const s of [-1, 1]) { const broken = rnd() < .16 ? rnd(.45, .7) : 1, P = []; for (let j = 0; j <= 5; j++) { const a = .25 + 2.55 * broken * j / 5; P.push([Math.sin(a) * q * s, Math.cos(a) * q * 1.04, Z - .22 * a * q + rnd(-.02, .02)]); } body.add(limb(P, t => w * (1.1 - .75 * t), light ? 6 : 9, 5), { at: Z, ao: v => .45 + .55 * clamp(-v.y / q + .5, 0, 1), glow: (v, n) => bump(k, .20, .17) * clamp(-(n.x * v.x + n.y * v.y) / q * 1.3, 0, 1) }); } }
  { const P = []; for (let i = 0; i <= 18; i++) { const Z = -.5 * L - i * .52 * L * .62; P.push([.10 * Math.sin(i * 1.3), -.05 + .10 * Math.cos(i * 1.7), Z]); } body.add(limb(P, t => fat(-.5 * L - t * 5.8 * L) * .50 * Math.sin(Math.PI * Math.min(.96, t * .92 + .05)) ** .6, light ? 26 : 44, 8), { kind: COAL }); }
  // four short arms, and the claws it holds the air with
  for (const [b, k] of [[4.4, 1], [14.5, .86]]) for (const s of [-1, 1]) { const Z = -b * L, q = R(Z) * k, el = [s * q * 1.55, -q * .62, Z - q * .85], wr = [s * q * 1.42, -q * 1.55, Z + q * .30]; body.add(limb([[s * q * .55, q * .10, Z], [s * q * 1.15, -q * .15, Z - q * .45], el], t => q * (.30 - .15 * t), 7, 7), { kind: HIDE, sc: (v, n, i) => [i * .13, (i % 7) * .9], at: Z }); body.add(limb([el, [s * q * 1.62, -q * 1.1, Z - q * .3], wr], t => q * (.15 - .06 * t + .05 * bump(t, 0, .2)), 6, 6), { at: Z }); for (let c = 0; c < 4; c++) { const f = (c - 1.2) * .42, x = wr[0] + s * f * q * .55, l = c === 3 ? .7 : 1; body.add(limb([wr, [x, wr[1] - q * .16 * l, wr[2] + q * .42 * l * (c === 3 ? -.6 : 1)], [x + s * f * q * .15, wr[1] - q * .48 * l, wr[2] + q * .66 * l * (c === 3 ? -.6 : 1)], [x + s * f * q * .15, wr[1] - q * .92 * l, wr[2] + q * .58 * l * (c === 3 ? -.6 : 1)]], point(q * .105, .55), 7, 5), { at: Z }); } }
  { // the rope that was tied round it, and the paper on the rope
    const Z = -1.55 * L, q = fat(Z) * 1.12, g = new THREE.TorusGeometry(q, q * .13, 8, 40), S = []; for (let i = 0; i <= 8; i++) for (let j = 0; j <= 40; j++) S.push([j / 40 * 22, i / 8 * 2]); g.scale(.95, 1.06, 1).translate(0, 0, Z); body.add(g, { kind: STRAW, sc: (v, n, i) => S[i], at: Z });
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + .3, x = Math.sin(a) * q * 1.04, y = Math.cos(a) * q * 1.12, P = [], I = [], W = [], h = .30, w = .13; for (let k = 0; k <= 4; k++) for (const e of [0, 1]) { P.push(x + (k % 2 ? .10 : 0) + e * w, y - k * h * .72, Z + .05 + (k % 2) * .06); W.push([k / 4, 1.0, i * .7, 1]); } for (let k = 0; k < 4; k++) { const o = k * 2; I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } const p = new THREE.BufferGeometry(); p.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); p.setIndex(I); body.add(p, { kind: PAPER, sw: (v, n, j) => W[j], at: Z }); } }

  // ---- the head, in its own space: z is where it looks
  const head = new Heap(), dent = (v, x, y, z, r, k) => { const X = v.x - Math.sign(v.x || 1) * x, d = (X * X + (v.y - y) ** 2 + (v.z - z) ** 2) / (r * r); return k * Math.exp(-d); }, lower = light ? .6 : 1;
  const SK = [[-.56, .06, .10, .10, .10], [-.42, .10, .30, .24, .20], [-.14, .12, .42, .30, .24], [.10, .11, .41, .30, .22], [.30, .07, .32, .21, .17], [.56, .02, .235, .135, .13], [.84, .00, .20, .11, .12], [1.08, .02, .215, .13, .12], [1.26, .05, .19, .13, .11], [1.36, .04, .13, .09, .08], [1.405, .035, .05, .04, .04], [1.412, .035, .004, .004, .004]];
  const hole = v => dent(v, .33, .15, .27, .115, 1) + dent(v, .085, .155, 1.27, .055, 1) + dent(v, .36, .02, -.12, .15, .7);
  head.add(shell(SK, 46 * lower | 0, 34 * lower | 0, v => { const s = Math.sign(v.x || 1); v.x -= s * dent(v, .33, .15, .27, .14, .15); v.y -= dent(v, .085, .16, 1.27, .05, .05); v.x -= s * dent(v, .38, .02, -.12, .17, .10); const b = dent(v, .27, .33, .24, .15, .11); v.y += b; v.x += s * b * .7; v.y += dent(v, 0, .2, .5, .14, .03) + .018 * Math.sin(v.z * 26) * bump(v.z, .75, .28) * (v.y > .05 ? 1 : 0); v.y += dent(v, .10, .15, 1.16, .10, .05); }), { ao: v => clamp(1.05 - hole(v) * 1.05, .02, 1) });
  for (const s of [-1, 1]) {
    head.add(limb([[s * .36, -.02, -.28], [s * .43, -.07, .02], [s * .36, -.06, .34], [s * .23, -.05, .62]], t => .055 + .02 * Math.sin(t * 3.1), 9, 6));                                  // cheek
    head.add(limb([[s * .20, .30, .46], [s * .34, .40, .22], [s * .45, .44, -.06], [s * .54, .56, -.34]], point(.085, .55), 8, 6), { ao: .9 });                                              // brow, swept back to a spike
    const A = [[s * .17, .32, -.20], [s * .30, .66, -.52], [s * .34, .98, -1.02], [s * .52, 1.22, -1.52], [s * .50, 1.56, -1.92]]; head.add(limb(A, t => .088 * (1 - t * .86), 14, 7), { ao: v => clamp((v.y - .25) * 2.4, .4, 1) });
    head.add(limb([[s * .31, .72, -.60], [s * .50, .94, -.52], [s * .56, 1.24, -.60]], point(.055), 6, 5)); head.add(limb([[s * .36, 1.02, -1.10], [s * .62, 1.12, -1.18], [s * .80, 1.36, -1.30]], point(.048), 6, 5)); head.add(limb([[s * .48, 1.17, -1.42], [s * .36, 1.42, -1.50], [s * .30, 1.66, -1.62]], point(.040), 6, 5));
    for (let i = 0; i < 5; i++) { const a = .55 - i * .42; head.add(limb([[s * .32, .10 - i * .05, -.34], [s * (.52 + .06 * Math.cos(a)), .10 + a * .34, -.58], [s * (.66 + .10 * Math.cos(a)), .12 + a * .66, -.98 - .12 * Math.cos(a * 2)]], point(.042), 7, 5, .5)); }                                       // the frill
    for (let i = 0; i < 9; i++) { const Z = 1.20 - i * .092, big = i === 0 ? 1.5 : i === 2 ? 2.1 : .95 - i * .03; head.add(limb([[s * (.155 + .010 * i), -.055, Z], [s * (.170 + .011 * i), -.10 - .06 * big, Z + .015], [s * (.160 + .010 * i), -.10 - .115 * big, Z - .03 * big]], point(.026 * Math.min(1.5, .7 + big * .3), .6), 5, 5), { ao: v => clamp(1.1 + (v.y + .06) * -3, .5, 1) }); }
  }
  { const L1 = []; const n = light ? 46 : 96; for (let i = 0; i < n; i++) { const a = rnd(-2.1, 2.1), z = rnd(-.55, -.10), r = .30 + .10 * bump(z, -.2, .2); L1.push({ o: [Math.sin(a) * r, .10 + Math.cos(a) * r * .8, z], d: [Math.sin(a) * .75, Math.cos(a) * .45 + .05, -1.1], l: rnd(.8, 1.9), w: rnd(.018, .045), ph: rnd(0, 9) }); }
    for (let i = 0; i < (light ? 8 : 18); i++) L1.push({ o: [rnd(-.22, .22), -.02, rnd(-.2, .2)], d: [rnd(-.2, .2), -.7, -.7], l: rnd(.5, 1.0), w: rnd(.014, .03), ph: rnd(0, 9) });
    const [g, S] = strands(L1, light ? 5 : 7); head.add(g, { kind: HAIR, sw: (v, n, i) => S[i], ao: (v, n, i) => .4 + .6 * S[i][0] }); }
  { const W = []; for (const s of [-1, 1]) W.push({ o: [s * .20, .06, 1.20], d: [s * 1.0, .28, -.10], l: 2.7, w: .011, ph: s > 0 ? .4 : 2.3 }, { o: [s * .17, .02, 1.05], d: [s * .8, -.35, -.35], l: 1.5, w: .008, ph: s > 0 ? 4.4 : 1.3 }); const [g, S] = strands(W, 22); head.add(g, { kind: BONE, sw: (v, n, i) => [S[i][0], S[i][1], S[i][2], 1.25] }); }                         // whiskers
  head.add(new THREE.SphereGeometry(.20, 10, 8).scale(1, .55, 1.6).translate(0, -.10, .12), { kind: COAL });
  // ---- and the jaw, hung from its hinge
  const jaw = new Heap(); for (const s of [-1, 1]) { jaw.add(limb([[s * .31, .10, -.10], [s * .31, -.05, .10], [s * .24, -.09, .50], [s * .15, -.07, .88], [s * .05, -.04, 1.06]], t => .060 + .030 * bump(t, .25, .2), 12, 6), { ao: v => clamp(.95 - v.y, .5, 1) }); for (let i = 0; i < 7; i++) { const Z = .98 - i * .10, big = i === 1 ? 1.9 : .9; jaw.add(limb([[s * (.105 + i * .021), -.05, Z], [s * (.125 + i * .021), .02 + .05 * big, Z + .01], [s * (.115 + i * .021), .02 + .10 * big, Z - .02 * big]], point(.024 * Math.min(1.5, .7 + big * .3), .6), 5, 5)); } }
  { const [g, S] = strands(Array.from({ length: light ? 8 : 16 }, () => ({ o: [rnd(-.10, .10), -.10, rnd(.7, 1.02)], d: [rnd(-.25, .25), -.8, -.45], l: rnd(.35, .8), w: rnd(.012, .026), ph: rnd(0, 9) })), 5); jaw.add(g, { kind: HAIR, sw: (v, n, i) => S[i] }); }

  // ---- put together
  const group = new THREE.Group(), bones = Array.from({ length: N + 1 }, (_, i) => { const b = new THREE.Bone(); b.position.z = (1 - i) * L; group.add(b); return b; }), whole = new THREE.SkinnedMesh(body.done(), m); group.add(whole); group.updateMatrixWorld(true); whole.bind(new THREE.Skeleton(bones), new THREE.Matrix4());
  const H = new THREE.Group(), J = new THREE.Group(), hm = new THREE.Mesh(head.done(), m), jm = new THREE.Mesh(jaw.done(), m); J.position.set(0, -.12, .10); H.add(hm, J); J.add(jm); group.add(H); for (const x of [whole, hm, jm]) { x.castShadow = x.receiveShadow = true; x.frustumCulled = false; }
  const eyeM = new THREE.MeshBasicMaterial({ fog: false }), haloM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { c: { value: eyeM.color } }, vertexShader: 'varying vec2 q; void main(){ q = position.xy * 2.; vec4 p = modelViewMatrix * vec4(0., 0., 0., 1.); p.xy += position.xy * 1.05; p.z += .25; gl_Position = projectionMatrix * p; }', fragmentShader: 'varying vec2 q; uniform vec3 c; void main(){ float d = length(q); if (d > 1.) discard; gl_FragColor = vec4(c * (pow(1. - d, 5.) * .16 + pow(1. - d, 2.) * .008), 1.); }' });
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.044, 10, 8).scale(.6, .8, 1.15), eyeM), h = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), haloM); e.position.set(s * .275, .150, .30); h.position.copy(e.position); h.frustumCulled = false; H.add(e, h); }
  const q = new THREE.Quaternion(), was = new V3(), lag = new V3();
  return { group, bones: bones.slice(1), head: H, jaw: J, eyeM, u,
    // `vel` is how the head is moving; everything loose on it goes the other way
    update(dt, vel, heat, wet) { u.tt.value += dt; u.heat.value += (heat - u.heat.value) * (1 - Math.exp(-3 * dt)); u.wet.value = wet; lag.lerp(was.copy(vel).multiplyScalar(-.085).clampLength(0, .95), 1 - Math.exp(-5 * dt)); H.updateMatrixWorld(true); H.getWorldQuaternion(q); bones[0].position.copy(H.localToWorld(was.set(0, .02, -.34))); bones[0].quaternion.copy(q); u.drag.value.copy(lag).add(was.set(0, -.22, 0)).applyQuaternion(q.invert()); },
    free() { group.traverse(x => x.geometry && x.geometry.dispose()); m.dispose(); haloM.dispose(); eyeM.dispose(); whole.skeleton.dispose(); } };
}
