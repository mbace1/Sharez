// maw.js — the inside of a dredger's head. Three jaws that shut into a beak, a gum
// round the edge of each with its teeth set in it, a throat that goes down in rings,
// and skin between the jaws that is not there until they open and then is all there is.
//
// It is made here and not in a model because the skin has to follow the jaws: each of
// its points is worked out from both of its neighbours, in the graphics chip, from one
// number (how far open).
//
// Everything carries `mw`: what it is (0 shell, 1 flesh, 2 tooth), where across, where
// along. materials.js ('maw') paints it from that.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/three/examples/jsm/utils/BufferGeometryUtils.js';
import { dress } from './materials.js';

export const PIVOT = [1.3, 0.34], AZ = [Math.PI, -Math.PI / 3, Math.PI / 3];                      // how far out and up a jaw hinges; which way each one faces, from +z
const DEG = Math.PI / 180, WIDE = 59.5 * DEG;
let seed = 3; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
// the shut beak from the side: how far out and how high, from the hinge to the point
const SIDE = [[1.30, 0.22], [1.47, 0.52], [1.585, 0.92], [1.56, 1.34], [1.40, 1.78], [1.12, 2.22], [0.76, 2.62], [0.38, 2.92], [0.05, 3.12]];
function beak(v) { const f = Math.min(Math.max(v, 0), 0.9999) * (SIDE.length - 1), i = Math.floor(f), t = f - i, p = (k) => SIDE[Math.min(SIDE.length - 1, Math.max(0, k))], c = (n) => { const a = p(i - 1)[n], b = p(i)[n], d = p(i + 1)[n], e = p(i + 2)[n]; return 0.5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t * t * t); }; return [Math.max(0.02, c(0)), c(1)]; }
/** a point in the head, jaws shut: a = -1..1 across a jaw, v = 0..1 up it, d = how far in from the shell */
const _t = new THREE.Vector2(); function spot(a, v, d, o) { const [r, y] = beak(v), [r1, y1] = beak(Math.min(1, v + 0.02)), [r0, y0] = beak(Math.max(0, v - 0.02)); _t.set(r1 - r0, y1 - y0).normalize(); const w = Math.max(0.0, r - _t.y * d), an = a * WIDE; return o.set(Math.sin(an) * w, y + _t.x * d, Math.cos(an) * w); }

const HORN = [0.085, 0.040, 0.020], WORN = [0.40, 0.235, 0.115], mix = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k), bump = (x, c, w) => Math.exp(-(((x - c) / w) ** 2));
const thick = (v) => 0.30 - 0.13 * v;
/** how deep the flesh sits under the shell: a gum rolled up round the edge, a hollow roof behind it */
const deep = (a, v) => thick(v) * (0.62 + 0.75 * bump(Math.abs(a), 0.84, 0.13) + 0.20 * bump(a, 0, 0.10));

/** one jaw, facing +z, round its hinge. Two skins that meet in the lip */
function jawGeo() {
  const NV = 17, OUT = 13, IN = 17, W = OUT + IN, pos = [], col = [], mw = [], idx = [], p = new THREE.Vector3();
  for (let j = 0; j < NV; j++) { const v = (j / (NV - 1)) ** 0.92; for (let i = 0; i <= W; i++) {
    const outer = i < OUT, k = outer ? i / (OUT - 1) * 2 - 1 : i === W ? -1 : 1 - (i - OUT + 0.5) / IN * 2; let a = Math.sin(k * Math.PI / 2 * 0.92) / Math.sin(Math.PI / 2 * 0.92), d, c, m;
    if (outer) { // grown in courses, each one lapping the last, with a keel up the middle
      const s = v * 5.2, step = s - Math.floor(s); d = -(0.085 * (1 - step) * (1 - 0.6 * v) + 0.12 * bump(a, 0, 0.16) * (1 - 0.7 * v) + 0.05 * bump(Math.abs(a), 0.62, 0.10) * (1 - v)) + 0.10 * Math.abs(a) ** 6; const e = Math.max(Math.abs(a) ** 5, 0.75 * bump(a, 0, 0.12), 0.8 * (1 - step) ** 4, v ** 4); c = mix(HORN, WORN, Math.min(1, 0.10 + 0.8 * e)); m = [0, a, v]; if (i === 0 || i === OUT - 1) { d = thick(v) * 0.36; } }
    else { d = deep(a, v); c = [1, 1, 1]; m = [1, a, v]; if (i === OUT) { a = 0.985; d = thick(v) * 0.70; } if (i === W) { a = -1; d = thick(v) * 0.36; m = [1, -1, v]; } if (i === W - 1) { a = -0.985; d = thick(v) * 0.70; } }
    spot(a, v, d, p); pos.push(p.x, p.y - PIVOT[1], p.z - PIVOT[0]); col.push(...c); mw.push(...m); } }
  const row = W + 1; for (let j = 0; j < NV - 1; j++) for (let i = 0; i < W; i++) { const q = j * row + i; idx.push(q, q + 1, q + row, q + 1, q + row + 1, q + row); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('mw', new THREE.Float32BufferAttribute(mw, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

/** a tooth: l long, r at the root, hooked back; root at 0, along +y, the hook toward -z. It sits in a collar of gum */
function tooth(l, r, hook) {
  const S = 6, R = [[-0.10, 1.25, 1], [0.07, 1.20, 1], [0.12, 0.92, 2], [0.42, 0.74, 2], [0.74, 0.40, 2], [1, 0.02, 2]], pos = [], mw = [], idx = [], s = rnd();
  for (const [t, w, what] of R) for (let i = 0; i <= S; i++) { const an = i / S * 6.2832; pos.push(Math.sin(an) * r * w * 0.86, t * l, Math.cos(an) * r * w - hook * l * Math.max(0, t) ** 2); mw.push(what, what === 1 ? 0.84 : Math.max(0, t), what === 1 ? 0.5 : s); }
  for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < S; i++) { const q = j * (S + 1) + i, n = q + S + 1; idx.push(q, q + 1, n, q + 1, n + 1, n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('mw', new THREE.Float32BufferAttribute(mw, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(pos.length).fill(1), 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const _y = new THREE.Vector3(), _x = new THREE.Vector3(), _z = new THREE.Vector3(), _m = new THREE.Matrix4();
/** stood at `at`, pointing along `way`, hooking toward `to` */
const stand = (g, at, way, to) => { _y.copy(way).normalize(); _z.copy(to).negate(); _z.addScaledVector(_y, -_z.dot(_y)).normalize(); _x.crossVectors(_y, _z); return g.applyMatrix4(_m.makeBasis(_x, _y, _z).setPosition(at)); };

function fangGeo() {
  const out = [], p = new THREE.Vector3(), q = new THREE.Vector3(), n = new THREE.Vector3(), back = new THREE.Vector3(0, -1, 0);
  const set = (a, v, l, r, lean) => { const d = deep(a, v); spot(a, v, d - 0.03, p); spot(a, v, d + 0.2, q); n.subVectors(q, p).normalize(); spot(a * 0.7, v, d, q); n.addScaledVector(q.sub(p).normalize(), lean); out.push(stand(tooth(l, r, 0.22 + 0.10 * rnd()), p, n, back)); };
  for (const s of [-1, 1]) {
    for (let i = 0; i < 8; i++) { const v = 0.10 + 0.105 * i + 0.02 * rnd(), big = i % 2 === 0, k = 1 - 0.55 * Math.max(0, v - 0.35); set(s * (0.845 + 0.02 * rnd()), v, (big ? 0.80 : 0.46) * k * (0.9 + 0.2 * rnd()), (big ? 0.125 : 0.080) * (1 - 0.4 * v), 0.40); }      // the row on the gum: long, short, long
    for (let i = 0; i < 5; i++) { const v = 0.16 + 0.135 * i + 0.03 * rnd(); set(s * (0.56 + 0.05 * rnd()), v, 0.30 * (1 - 0.35 * v), 0.060, 0.1); }              // the ones coming in behind
  }
  for (const v of [0.30, 0.52, 0.72]) set(0, v, 0.22, 0.050, 0); const g = mergeGeometries(out); g.translate(0, -PIVOT[1], -PIVOT[0]); return g;
}

/** down it goes: rings of muscle, each with its teeth pointing the way you will be going */
function throatGeo() {
  const N = 26, R = [[1.36, 0.36], [1.27, 0.50], [1.12, 0.47], [1.02, 0.26], [1.05, 0.10], [0.92, -0.04], [0.82, -0.20], [0.86, -0.34], [0.70, -0.48], [0.60, -0.62], [0.63, -0.74], [0.44, -0.86], [0.30, -1.04], [0.02, -1.12]], pos = [], mw = [], idx = [];
  R.forEach(([r, y], j) => { for (let i = 0; i <= N; i++) { const a = i / N * 6.2832, k = 1 + 0.018 * Math.sin(a * 9 + j) * (j > 1 ? 1 : 0); pos.push(Math.sin(a) * r * k, y, Math.cos(a) * r * k); mw.push(1, Math.cos(a * 3) * 0.6, -0.02 - j / R.length); } });
  for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < N; i++) { const q = j * (N + 1) + i, n = q + N + 1; idx.push(q, n, q + 1, q + 1, n, n + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('mw', new THREE.Float32BufferAttribute(mw, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(pos.length).fill(1), 3)); g.setIndex(idx.reverse()); g.computeVertexNormals();
  const out = [g], at = new THREE.Vector3(), way = new THREE.Vector3(), down = new THREE.Vector3(0, -1, 0);
  for (const [n, r, y, l, w] of [[15, 1.08, 0.40, 0.44, 0.070], [12, 0.88, -0.08, 0.36, 0.060], [9, 0.68, -0.50, 0.26, 0.048]]) for (let i = 0; i < n; i++) { const a = (i + (n % 2) * 0.5) / n * 6.2832 + 0.05 * rnd(); at.set(Math.sin(a) * r, y, Math.cos(a) * r); way.set(-Math.sin(a), 0.10, -Math.cos(a)); out.push(stand(tooth(l * (0.85 + 0.3 * rnd()), w, 0.35), at, way, down)); }
  return mergeGeometries(out);
}

// ── the skin between them ──
const SU = 9, SV = 6, HIGH = 0.60;
function skinGeo() {
  const pos = [], tan = [], arm = [], mw = [], idx = [], e = 0.01;
  for (let s = 0; s < 3; s++) { const A = AZ[s], B = AZ[(s + 1) % 3], mid = A + Math.PI / 3; for (let j = 0; j <= SV; j++) for (let i = 0; i <= SU; i++) { const v = 0.02 + HIGH * j / SV, at = (w) => { const [r, y] = beak(w); return [r - 0.10, y]; }, [r, y] = at(v), [r1, y1] = at(v + e); pos.push(Math.sin(mid) * r, y, Math.cos(mid) * r); tan.push(Math.sin(mid) * (r1 - r) / e, (y1 - y) / e, Math.cos(mid) * (r1 - r) / e); arm.push(Math.sin(A), Math.cos(A), Math.sin(B), Math.cos(B)); mw.push(i / SU, j / SV, s); }
    for (let j = 0; j < SV; j++) for (let i = 0; i < SU; i++) { const q = s * (SU + 1) * (SV + 1) + j * (SU + 1) + i, n = q + SU + 1; idx.push(q, q + 1, n, q + 1, n + 1, n); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(tan, 3)); g.setAttribute('arm', new THREE.Float32BufferAttribute(arm, 4)); g.setAttribute('mw', new THREE.Float32BufferAttribute(mw, 3)); g.setIndex(idx); return g;
}
const SKIN_PARS = /* glsl */`attribute vec4 arm; attribute vec3 mw; varying vec3 vMw; uniform float uOpen, uBreath;
  vec3 mwTurn(vec3 p, vec2 o, float s, float c) { float r = dot(p.xz, o); vec2 side = p.xz - o * r; return vec3(side + o * (r * c + p.y * s), p.y * c - r * s).xzy; }
  vec3 mwSkin(vec3 p, float u, float lift) { float s = sin(uOpen), c = cos(uOpen); vec3 a = p, b = p; a.xz -= arm.xy * ${PIVOT[0]}; b.xz -= arm.zw * ${PIVOT[0]}; a.y -= ${PIVOT[1]}; b.y -= ${PIVOT[1]}; a = mwTurn(a, arm.xy, s, c); b = mwTurn(b, arm.zw, s, c); a.xz += arm.xy * ${PIVOT[0]}; b.xz += arm.zw * ${PIVOT[0]}; vec3 q = mix(a, b, u); q.y += ${PIVOT[1]};
    float sag = 4.0 * u * (1.0 - u); q.y -= sag * lift * (0.55 * s + 0.05 * sin(uBreath * 2.0 + u * 5.0) * s); q.xz *= 1.0 - 0.13 * sag * s * (0.4 + lift); return q; }`;
const SKIN_POS = 'vMw = mw; transformed = mwSkin(position, mw.x, mw.y);';
const SKIN_NRM = `{ float e_ = 0.02; vec3 q0 = mwSkin(position, mw.x, mw.y), qu = mwSkin(position, mw.x + e_, mw.y) - q0, qv = mwSkin(position + normal * e_ * ${HIGH.toFixed(2)}, mw.x, mw.y + e_) - q0; qu += vec3(arm.w - arm.y, 0.0, arm.x - arm.z) * -1e-4; objectNormal = normalize(cross(qu, qv) + vec3(0.0, 1e-9, 0.0)); }`;
const SKIN_CUT = 'if (vMw.y > 0.90 + 0.09 * sin(vMw.x * 19.0 + vMw.z * 5.0) * sin(vMw.x * 7.0 + vMw.z) - uTorn * (0.35 + 0.3 * sin(vMw.x * 15.0 + vMw.z * 7.0))) discard;';

let G_ = null, M_ = {};
const geos = () => { if (G_) return G_; seed = 3; const j = jawGeo(), f = fangGeo(); return (G_ = { jaws: AZ.map((a) => j.clone().rotateY(a)), fangs: AZ.map((a) => f.clone().rotateY(a)), throat: throatGeo(), skin: skinGeo() }); };
function paint(sh, more = '', head = '') { sh.fragmentShader = sh.fragmentShader.replace('varying vec3 vW, vWN', `${head} varying vec3 vMw; varying vec3 vW, vWN`); if (more) sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + more); }
/** light comes through flesh: when it is behind, and most where it is thin */
const THROUGH = (k) => /* glsl */`if (vMw.x > 0.5 && vMw.x < 1.5 || ${k.toFixed(2)} > 0.5) { vec3 v_ = normalize(vW - cameraPosition); float to = max(dot(v_, uSunDir), 0.0); totalEmissiveRadiance += uSunCol * diffuseColor.rgb * ${k.toFixed(2)} * (0.12 + 0.88 * to * to) * dwCav; }`;
function flesh(old, rim) { const id = old ? 'old' : 'any'; if (M_[id]) return M_[id]; const m = dress(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 }), { kind: 'maw', foot: 0, dust: 0, key: 'maw' + id, pars: 'attribute vec3 mw; varying vec3 vMw;', vertex: { position: 'vMw = mw;' } }), was = m.onBeforeCompile; m.onBeforeCompile = (sh) => { was(sh); paint(sh, THROUGH(0.10) + (old ? rim : '')); }; return (M_[id] = m); }

/**
 * everything a head opens on. own: the worm's uniforms, uBreath among them; old: Old Mother, whose skin is in rags.
 * Returns the jaws, each a group on its hinge, and open(k), to be told every frame how far they are apart.
 */
export function maw(head, own, { old = false, rim = '' } = {}) {
  const g = geos(), mat = flesh(old, rim), U_ = { uOpen: { value: 0 }, uBreath: own.uBreath, uTorn: { value: old ? 1 : 0 } };
  const jaws = AZ.map((a, i) => { const j = new THREE.Group(); j.position.set(Math.sin(a) * PIVOT[0], PIVOT[1], Math.cos(a) * PIVOT[0]); for (const [n, geo] of [['jaw_', g.jaws[i]], ['fangs_', g.fangs[i]]]) { const m = new THREE.Mesh(geo, mat); m.name = n + i; m.castShadow = m.receiveShadow = true; j.add(m); } j.userData.axis = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a)); head.add(j); return j; });
  const throat = new THREE.Mesh(g.throat, mat); throat.name = 'throat'; throat.receiveShadow = true; head.add(throat);
  const sm = new THREE.MeshStandardMaterial({ roughness: 0.42, side: THREE.DoubleSide }); sm.userData.extra = U_; dress(sm, { kind: 'mawskin', foot: 0, dust: 0, key: 'mawskin', pars: SKIN_PARS, vertex: { normal: SKIN_NRM, position: SKIN_POS } }); { const was = sm.onBeforeCompile; sm.onBeforeCompile = (sh) => { was(sh); paint(sh, THROUGH(0.95), 'uniform float uTorn;'); sh.fragmentShader = sh.fragmentShader.replace('void main() {', `void main() { ${SKIN_CUT}`); }; }
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); depth.onBeforeCompile = (s) => { Object.assign(s.uniforms, U_); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + SKIN_PARS).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + SKIN_POS); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMw; uniform float uTorn;').replace('void main() {', `void main() { ${SKIN_CUT}`); }; depth.customProgramCacheKey = () => 'mawskindepth';
  const skin = new THREE.Mesh(g.skin, sm); skin.name = 'skin'; skin.customDepthMaterial = depth; skin.castShadow = skin.receiveShadow = true; skin.frustumCulled = false; head.add(skin);
  return { jaws, mat, open(k) { U_.uOpen.value = k; skin.visible = k > 0.10; }, dispose() { sm.dispose(); depth.dispose(); } };
}
