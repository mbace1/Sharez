// made/skin.js — one skin for everything people made: bare board, painted board, iron,
// painted iron, rubber, glass, chrome, enamel. Which of them a face is, and where its edges
// are, comes with the mesh (kit.js); here the edges are rounded and rubbed bare, nails and
// rivets sit in their rows with rust under them, paint lifts, and sand lies in the corners.
// One material means that a truck is one draw call and a whole house can be another.

import * as THREE from 'three';
import { dress } from '../materials.js';
import { BOW, BOW_PARS, BOW_VERTEX, bowDepth } from '../flex.js';

const sign = { tSign: { value: null } };
const VERT = /* glsl */`attribute vec4 aFace, aMat, aMat2; attribute vec2 aUv; flat varying vec4 mMat, mMat2; varying vec4 mFace; varying vec2 mUv; flat varying float mSeed; varying float mMatW;`;
const SET = /* glsl */`mMat = aMat; mMat2 = aMat2 / 255.0; mMatW = aMat2.w / 255.0; mFace = aFace; mUv = aUv;
  #if defined(USE_BATCHING)
    mSeed = fract(getIndirectIndex(gl_DrawID) * 0.6180339);
  #elif defined(USE_INSTANCING)
    mSeed = fract(float(gl_InstanceID) * 0.6180339);
  #else
    mSeed = 0.37;
  #endif
`;
const PARS = /* glsl */`flat varying vec4 mMat, mMat2; varying vec4 mFace; varying vec2 mUv; flat varying float mSeed; varying float mMatW; uniform sampler2D tSign;
vec3 mEmit = vec3(0.0); vec2 mSlope = vec2(0.0); float mFootH = 0.0;
#define HAS(b) ((fl & b) != 0)`;
const RUST = 'mix(vec3(0.115, 0.036, 0.013), vec3(0.36, 0.135, 0.042), A.a)';
const SKIN = /* glsl */`{
  int kind = int(mMat.x + 0.5), fl = int(mMat.y + 0.5); vec2 f = mFace.xy, s = mFace.zw; float sd = fract(mSeed + mMat2.x * 7.0), wear = clamp(mMat2.z + (mSeed - 0.5) * 0.35, 0.0, 1.0);
  float eu = s.x > 0.0 ? min(f.x, s.x - f.x) : 9.0, ev = s.y > 0.0 ? min(f.y, s.y - f.y) : 9.0, e = max(min(eu, ev), 0.0);
  float px = max(length(dFdx(vW)), length(dFdy(vW))), close = 1.0 - smoothstep(0.006, 0.030, px);      // px: how much of it one dot covers
  vec2 g = HAS(1) ? f.yx : f, o = vec2(sd * 7.31, sd * 3.17); bool wood = kind == 1 || kind == 2, stands = abs(vWN.y) < 0.75;
  vec4 A = texture2D(tDetail, f * 0.93 + o), B = texture2D(tDetail, f * 0.23 + o.yx), F1 = texture2D(tDetail, f * 6.3 + o), S = texture2D(tDetail, (HAS(8) ? f * 6.0 : wood ? vec2(f.x * (kind == 2 ? 0.105 : 0.27), f.y * (kind == 2 ? 3.7 : 2.9)) : vec2(g.x * 1.9, g.y * 0.15)) + o);
  vec3 c = diffuseColor.rgb; float rough = mMat.z / 255.0, metal = 0.0; mFootH = mMat.w / 127.5;
  if (HAS(16)) { float k = fract(sd * 5.7); c = k < 0.40 ? c : k < 0.62 ? vec3(0.33, 0.19, 0.045) : k < 0.82 ? vec3(0.10, 0.12, 0.07) : vec3(0.30, 0.27, 0.20); }
  float ink = 0.0; if (HAS(32)) { vec4 p = textureGrad(tSign, mUv, dFdx(mUv), dFdy(mUv)); ink = p.a; c = mix(c, p.rgb, p.a); }
  // the edge: rounded over a few millimetres, or over what one dot can show
  float lim = 0.30 * min(s.x > 0.0 ? s.x : 9.0, s.y > 0.0 ? s.y : 9.0), tuck = mMatW, bw = min(clamp(px * 1.7, 0.0045, 0.030), lim), rim = (1.0 - smoothstep(0.15 * bw, bw, e)) * (1.0 - smoothstep(0.035, 0.09, px));
  vec2 out_ = eu < ev ? vec2(f.x < s.x * 0.5 ? -1.0 : 1.0, 0.0) : vec2(0.0, f.y < s.y * 0.5 ? -1.0 : 1.0); if (kind != 7 && kind != 9) mSlope -= out_ * rim * 0.75;
  float low = 1.0 - smoothstep(0.0, 0.9, vW.y - dwGround(vW.xz).r);
  if (wood) {
    float line = smoothstep(0.26, 0.60, S.b); vec3 bare = kind == 1 ? c : mix(vec3(0.300, 0.205, 0.125), vec3(0.330, 0.280, 0.215), B.a);
    bare *= mix(0.46, 1.16, line) * (0.72 + 0.56 * B.a); bare = mix(bare, vec3(dot(bare, vec3(0.34))) * vec3(1.16, 1.03, 0.88), 0.55 * smoothstep(0.30, 0.72, B.b)); if (HAS(8)) bare *= 0.72;
    bare = mix(bare, bare * 1.55 + 0.012, rim * 0.65); mSlope += (S.rg - 0.5) * vec2(0.18, 0.75) * close;
    if (kind == 2) {
      float p = 0.62 * S.b + 0.16 * A.b + 0.36 * B.b + 0.10 * (1.0 - smoothstep(0.0, 0.05, e)) + 0.10 * low + 0.05 * rim, t = mix(0.86, 0.56, wear), gone = smoothstep(t, t + 0.025 + px * 0.6, p);
      vec3 paint = c * (0.80 + 0.36 * A.a) * (0.93 + 0.10 * line); paint = mix(paint, paint * vec3(0.62, 0.52, 0.42), 0.50 * smoothstep(0.52, 0.80, B.b)); paint *= 1.0 - 0.30 * smoothstep(t - 0.05, t, p); c = mix(paint, bare, gone);
      // the paint has a thickness: a pale lip where it has let go, and its shadow on the wood
      float lip = smoothstep(t - 0.022, t - 0.004, p) * (1.0 - gone); c = mix(c, c * 1.30 + 0.035, lip * close * 0.8); c *= 1.0 - 0.34 * close * gone * (1.0 - smoothstep(t + 0.03, t + 0.09, p));
      // fine cracks across it, where the sun has cooked it
      c *= 1.0 - 0.22 * close * (1.0 - gone) * smoothstep(0.30, 0.16, texture2D(tFibre, vec2(f.y * 3.1, f.x * 2.3) + o).b);
      if (HAS(2) && stands && s.y > 0.12 && s.y < 0.26) c *= 1.0 - 0.52 * smoothstep(s.y - 0.034, s.y - 0.008, f.y);      // the board above it stands out from it: a line of shade mSlope += (S.rg - 0.5) * 0.25 * (1.0 - gone) * close;
      rough = mix(rough, 0.95, gone);
    } else c = mix(bare, c, ink * 0.75 * smoothstep(0.2, 0.5, S.b + A.b * 0.4));
    if (HAS(2) && !HAS(8)) { // two nails to a stud, and what has run down from them
      float du = min(min(abs(f.x - 0.045), abs(s.x - f.x - 0.045)), abs(f.x - s.x * 0.5)), dv = s.y > 0.10 ? min(abs(f.y - s.y * 0.22), abs(f.y - s.y * 0.78)) : abs(f.y - s.y * 0.5), r = length(vec2(du, dv)), far = 1.0 - smoothstep(0.003, 0.012, px), nail = far * (1.0 - smoothstep(0.0040, 0.0065 + px * 0.5, r));
      float run = exp(-du * du / 0.00012) * (HAS(1) ? 0.0 : smoothstep(-0.02, 0.0, s.y * 0.78 - f.y)) * (0.35 + 0.65 * A.b); c = mix(c, vec3(0.13, 0.045, 0.016), far * (0.55 * run * (stands ? 1.0 : 0.2) + 0.45 * (1.0 - smoothstep(0.0, 0.020, r))) * (0.5 + wear) * 0.75); c = mix(c, vec3(0.05, 0.03, 0.022), nail * 0.8); }
  } else if (kind == 3 || kind == 4 || kind == 10) {
    float p = 0.42 * B.b + 0.34 * A.b + 0.24 * S.b + 0.09 * (1.0 - smoothstep(0.0, 0.035, e)) + 0.05 * rim + 0.09 * low, t = kind == 10 ? mix(0.86, 0.66, wear) : mix(0.84, 0.50, wear), chip = smoothstep(t, t + 0.03 + px * 0.6, p); vec3 rust = ${RUST};
    if (HAS(4)) { float al = eu < ev ? f.y : f.x, d = eu < ev ? eu : ev, q = mod(al, 0.12) - 0.06, r = length(vec2(q, d - 0.028)); c *= 1.0 - 0.45 * (1.0 - smoothstep(0.009, 0.014 + px, r)) * step(0.008, r); mSlope += vec2(q, d - 0.028) * 60.0 * (1.0 - smoothstep(0.007, 0.010, r)) * close;
      float up = s.y - 0.028 - f.y, qx = mod(f.x, 0.12) - 0.06, run = stands ? exp(-qx * qx / 0.00016) * step(0.0, up) * exp(-up * 5.0) * smoothstep(0.35, 0.6, A.b) : 0.0; chip = max(chip, run * 0.85 * (0.4 + wear)); }
    float weep = stands ? smoothstep(0.50, 0.74, S.b) * (0.25 + 0.75 * wear) * (0.4 + 0.6 * B.a) : 0.0; if (HAS(64)) weep = min(1.0, weep * 1.9);
    if (kind == 3) { c = mix(c * (0.72 + 0.5 * B.a), rust, clamp(chip + 0.45 * weep, 0.0, 1.0)); metal = 0.85 * (1.0 - chip) * (1.0 - 0.6 * weep); rough = mix(rough, 0.92, chip); }
    else { vec3 paint = c * (0.84 + 0.30 * B.a); paint = mix(paint, paint * vec3(0.66, 0.42, 0.27), clamp(0.75 * weep + 0.55 * smoothstep(t - 0.10, t, p), 0.0, 1.0)); float rub = close * smoothstep(0.50, 0.62, (1.0 - smoothstep(0.0, 0.011, e)) * 0.42 + 0.34 * A.b + 0.30 * F1.b + 0.12 * wear) * (1.0 - chip), sc = close * smoothstep(0.26, 0.10, texture2D(tFibre, mat2(5.0, -0.4, 1.5, 0.8) * f + o).b) * smoothstep(0.46, 0.62, B.b + 0.12 * wear) * 0.7;
      paint *= 0.90 + 0.20 * F1.b; paint = mix(paint, paint * 1.35 + 0.05, sc); c = mix(paint, kind == 10 ? mix(vec3(0.02), rust, 0.6) : rust, chip); c = mix(c, kind == 10 ? vec3(0.05, 0.04, 0.035) : vec3(0.40, 0.36, 0.32), rub * 0.85); mSlope += (F1.rg - 0.5) * 0.35 * close; rough = mix(rough + 0.25 * smoothstep(0.3, 0.7, A.a) - 0.06, 0.93, chip); rough = mix(rough, 0.42, rub); metal = kind == 10 ? 0.0 : rub * 0.7; }
    mSlope += (A.rg - 0.5) * (0.12 + 0.75 * chip) * close; c = mix(c, c * 1.5 + 0.015, rim * 0.30 * (1.0 - chip));
  } else if (kind == 5) { c *= 0.70 + 0.55 * A.b; c = mix(c, uSandB * 0.55, 0.45 * smoothstep(0.42, 0.72, B.b)); }
  else if (kind == 6) { float film = smoothstep(0.40, 0.75, 0.55 * B.b + 0.30 * S.b + 0.25 * (1.0 - smoothstep(0.0, 0.10, e))) * mMat2.y * 1.6; c = mix(c, uSandA * 0.55, clamp(film, 0.0, 0.85)); rough = mix(rough, 0.7, clamp(film, 0.0, 1.0)); metal = 0.65 * (1.0 - clamp(film, 0.0, 1.0)); }
  else if (kind == 7) { mEmit = c * (mMat.z / 255.0) * 12.0 * (0.88 + 0.12 * A.b); c *= 0.25; rough = 0.35; }
  else if (kind == 8) { float p = smoothstep(0.62, 0.74, 0.5 * A.b + 0.5 * B.b + wear * 0.12); vec3 rust = ${RUST}; c = mix(c, rust, p); metal = 1.0 - p; rough = mix(rough + 0.25 * smoothstep(0.4, 0.8, B.b), 0.9, p); }
  else if (kind == 9) { c *= 0.70 + 0.50 * A.b; c = mix(c, uSandA * 0.7, 0.30 * smoothstep(0.45, 0.8, B.b)); mSlope += (A.rg - 0.5) * 0.5 * close; }
  else if (kind == 11) { c *= 0.50 + 0.70 * A.b; c *= 0.75 + 0.40 * B.a; c = mix(c, c * 0.45, smoothstep(0.38, 0.24, A.b)); mSlope += (A.rg - 0.5) * 0.9 * close; }
  else c *= 0.82 + 0.30 * A.b;
  // what lies in the corners and never gets washed out
  { float dirt = smoothstep(0.34, 0.86, tuck + 0.42 * (A.b - 0.5) + 0.26 * (F1.b - 0.5)); if (kind != 7) { c = mix(c, c * vec3(0.30, 0.22, 0.16) + vec3(0.010, 0.006, 0.003), 0.80 * dirt); rough = mix(rough, 0.95, dirt); metal *= 1.0 - dirt; } dwCav *= 1.0 - 0.55 * smoothstep(0.1, 0.9, tuck); }
  c *= mix(1.0, 0.72 + 0.28 * smoothstep(0.0, 0.5, A.b), 0.5);
  diffuseColor.rgb = c; dwRough = rough; dwMetal = metal; float lee = 1.0 + 1.1 * max(0.0, dot(vWN.xz, -uWindDir)); mFootH *= lee; }`;
const NORMAL = /* glsl */`#include <normal_fragment_maps>
  if (dot(mSlope, mSlope) > 1e-5) { vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); vec2 a = dFdx(mFace.xy), b = dFdy(mFace.xy); vec3 r1 = cross(q1, normal), r0 = cross(normal, q0), T = r1 * a.x + r0 * b.x, Bt = r1 * a.y + r0 * b.y; float d = max(dot(T, T), dot(Bt, Bt)); if (d > 0.0) normal = normalize(normal - (T * mSlope.x + Bt * mSlope.y) * inversesqrt(d) * (gl_FrontFacing ? 1.0 : -1.0)); }`;

function skin(bends) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0, metalness: 1 }); m.name = bends ? 'madebow' : 'made'; m.userData.extra = bends ? { ...BOW, ...sign } : sign; if (bends) m.userData.depth = bowDepth();
  dress(m, { kind: 'plain', dust: 0.5, foot: 0.3, key: m.name, pars: VERT + (bends ? BOW_PARS : ''), vertex: { normal: bends ? BOW_VERTEX.normal : '', position: SET + (bends ? BOW_VERTEX.position : '') } });
  const was = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { was(sh, r); sh.fragmentShader = sh.fragmentShader
    .replace('vec3 dwWorldN = vec3(0.0);', `${PARS}\n vec3 dwWorldN = vec3(0.0);`).replace('#include <color_fragment>', `#include <color_fragment>\n${SKIN}`).replace('#include <normal_fragment_maps>', NORMAL).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += mEmit * (1.0 - dwSand);')
    // each face says for itself how much sand it holds
    .replace('uDust * 1.15', 'mMat2.y * 1.15').replace('0.14 * uDust', '0.14 * mMat2.y').replace('uFoot * (0.45', 'max(mFootH, 0.001) * (0.45'); };
  return m;
}
let skins = null;
export function madeSkin(sheet) { if (sheet) sign.tSign.value = sheet; return skins || (skins = { made: skin(false), bow: skin(true) }); }
