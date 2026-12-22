// sand.js — the desert floor. One height function, written twice: here in JS
// (what the player, the dredgers and the dust stand on) and in GLSL (what is
// drawn). They must stay the same sum, term for term.
//
//   height = base + bias + amp * dunes(t)      the dunes walk downwind
//            -> flattened where the mask says quicksand
//            -> minus craters, plus the mound a dredger pushes up
//
// The mask is a 160 x 520 texture, one texel a metre: R = dune amplitude (0..2),
// G = quicksand (0..1), B = a height bias (-2..2 m). level.js paints it.

import * as THREE from 'three';

export const WIND = { x: 0.94, z: 0.342 };              // the way the dunes travel
export const MASK = { x0: -80, z0: -40, w: 160, h: 520 };
const N_CRATER = 6, N_BULGE = 4;

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function ridge(p, k) {
  const s = p - Math.floor(p);
  const th = s < k ? Math.PI * s / k : Math.PI * (1 + (s - k) / (1 - k));
  return 0.5 - 0.5 * Math.cos(th);
}

export function baseHeight(x, z) {
  const ax = Math.abs(x), wall = Math.min(26, Math.max(0, ax - 44));
  return 0.35 * Math.sin(x * 0.021 + 1.3) * Math.cos(z * 0.017 + 0.4) + 0.3 * Math.sin(z * 0.009 + 2.0)
    + 0.0035 * wall * wall + 16 * smooth(62, 86, ax) + 3 * Math.sin(x * 0.013) * Math.cos(z * 0.011) * smooth(70, 100, ax);
}

const GLSL_COMMON = /* glsl */`
uniform float uTime;
uniform sampler2D uMask;
uniform vec4 uCraters[${N_CRATER}];
uniform vec4 uBulges[${N_BULGE}];
varying vec3 vSand;
varying vec3 vWPos;
float sRidge(float p, float k) {
  float s = fract(p);
  float th = s < k ? 3.14159265 * s / k : 3.14159265 * (1.0 + (s - k) / (1.0 - k));
  return 0.5 - 0.5 * cos(th);
}
float sBase(vec2 p) {
  float ax = abs(p.x), wall = min(26.0, max(0.0, ax - 44.0));
  return 0.35 * sin(p.x * 0.021 + 1.3) * cos(p.y * 0.017 + 0.4) + 0.3 * sin(p.y * 0.009 + 2.0)
    + 0.0035 * wall * wall + 16.0 * smoothstep(62.0, 86.0, ax) + 3.0 * sin(p.x * 0.013) * cos(p.y * 0.011) * smoothstep(70.0, 100.0, ax);
}
vec3 sMask(vec2 p) {
  return texture2D(uMask, (p - vec2(${MASK.x0}.0, ${MASK.z0}.0)) / vec2(${MASK.w}.0, ${MASK.h}.0)).rgb;
}
float sHeight(vec2 p, vec3 m, out float crest) {
  float amp = m.r * 2.0, quick = m.g, bias = (m.b * 255.0 - 128.0) / 64.0;
  float ax = abs(p.x);
  float a = p.x * ${WIND.x} + p.y * ${WIND.z}, b = -p.x * ${WIND.z} + p.y * ${WIND.x};
  float warp = 0.33 * sin(b * 0.045 + 0.8) + 0.17 * sin(b * 0.11 + 2.1 + a * 0.02);
  float big = sRidge(a / 46.0 - uTime * 0.0196 + warp, 0.72);
  float mid = sRidge(a / 17.0 - uTime * 0.035 + warp * 1.7 + 0.37, 0.68);
  float zOut = max(max(-30.0 - p.y, p.y - 470.0), 0.0);
  float side = 1.0 - smoothstep(56.0, 68.0, ax);
  float fade = side * (1.0 - smoothstep(0.0, 70.0, zOut));
  float base = sBase(p) + bias;
  float h = base + amp * fade * (2.3 * big + 0.55 * mid * (0.35 + 0.65 * big));
  h += 7.0 * sRidge(a / 210.0 + 0.3 * sin(b * 0.01), 0.7) * smoothstep(10.0, 160.0, zOut) * side;
  h = mix(h, base - 0.28, quick);
  for (int i = 0; i < ${N_CRATER}; i++) {
    vec4 c = uCraters[i];
    vec2 d = p - c.xy; float d2 = dot(d, d), r2 = c.z * c.z;
    h += c.w * (0.3 * exp(-d2 / (4.0 * r2)) - exp(-d2 / r2));
  }
  for (int i = 0; i < ${N_BULGE}; i++) {
    vec4 c = uBulges[i];
    vec2 d = p - c.xy;
    h += c.w * exp(-dot(d, d) / (c.z * c.z));
  }
  crest = big * min(amp, 1.0) * fade;
  return h;
}`;

const GLSL_FRAG_PARS = /* glsl */`
uniform float uTime, uGlint;
varying vec3 vSand;
varying vec3 vWPos;
float sHash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float sNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(sHash(i), sHash(i + vec2(1.0, 0.0)), f.x), mix(sHash(i + vec2(0.0, 1.0)), sHash(i + vec2(1.0, 1.0)), f.x), f.y);
}`;

export function createSand({ mobile = false } = {}) {
  const data = new Uint8Array(MASK.w * MASK.h * 4);
  for (let i = 0; i < data.length; i += 4) { data[i] = 64; data[i + 1] = 0; data[i + 2] = 128; data[i + 3] = 255; }
  const tex = new THREE.DataTexture(data, MASK.w, MASK.h, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.magFilter = tex.minFilter = THREE.LinearFilter;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;

  const craters = [], bulges = [];
  for (let i = 0; i < N_CRATER; i++) craters.push({ x: 0, z: 0, r: 1, depth: 0, d0: 0, age: 0 });
  for (let i = 0; i < N_BULGE; i++) bulges.push({ x: 0, z: 0, r: 1, amp: 0 });
  const uniforms = {
    uTime: { value: 0 }, uGlint: { value: 1.3 },            // uGlint: how hard the grains catch the light
    uMask: { value: tex },
    uCraters: { value: craters.map(() => new THREE.Vector4(0, 0, 1, 0)) },
    uBulges: { value: bulges.map(() => new THREE.Vector4(0, 0, 1, 0)) },
  };
  let time = 0;
  const mk = [0, 0, 0];                   // amp, quick, bias: scratch for maskAt()

  function maskAt(x, z) {
    const fx = clamp(x - MASK.x0 - 0.5, 0, MASK.w - 1), fz = clamp(z - MASK.z0 - 0.5, 0, MASK.h - 1);
    const x0 = Math.floor(fx), z0 = Math.floor(fz), x1 = Math.min(x0 + 1, MASK.w - 1), z1 = Math.min(z0 + 1, MASK.h - 1);
    const tx = fx - x0, tz = fz - z0;
    const i00 = (z0 * MASK.w + x0) * 4, i10 = (z0 * MASK.w + x1) * 4, i01 = (z1 * MASK.w + x0) * 4, i11 = (z1 * MASK.w + x1) * 4;
    for (let c = 0; c < 3; c++) {
      const top = data[i00 + c] + (data[i10 + c] - data[i00 + c]) * tx, bot = data[i01 + c] + (data[i11 + c] - data[i01 + c]) * tx;
      mk[c] = top + (bot - top) * tz;
    }
    mk[0] /= 127.5; mk[1] /= 255; mk[2] = (mk[2] - 128) / 64;
    return mk;
  }

  /** the sand surface at (x, z), now */
  function height(x, z) {
    maskAt(x, z);
    const amp = mk[0], quick = mk[1], bias = mk[2];
    const ax = Math.abs(x);
    const a = x * WIND.x + z * WIND.z, b = -x * WIND.z + z * WIND.x;
    const warp = 0.33 * Math.sin(b * 0.045 + 0.8) + 0.17 * Math.sin(b * 0.11 + 2.1 + a * 0.02);
    const big = ridge(a / 46 - time * 0.0196 + warp, 0.72);
    const mid = ridge(a / 17 - time * 0.035 + warp * 1.7 + 0.37, 0.68);
    const zOut = Math.max(-30 - z, z - 470, 0);
    const side = 1 - smooth(56, 68, ax);
    const fade = side * (1 - smooth(0, 70, zOut));
    const base = baseHeight(x, z) + bias;
    let h = base + amp * fade * (2.3 * big + 0.55 * mid * (0.35 + 0.65 * big));
    if (zOut > 10) h += 7 * ridge(a / 210 + 0.3 * Math.sin(b * 0.01), 0.7) * smooth(10, 160, zOut) * side;
    h += (base - 0.28 - h) * quick;
    for (const c of craters) {
      if (!c.depth) continue;
      const dx = x - c.x, dz = z - c.z, d2 = dx * dx + dz * dz, r2 = c.r * c.r;
      if (d2 < 40 * r2) h += c.depth * (0.3 * Math.exp(-d2 / (4 * r2)) - Math.exp(-d2 / r2));
    }
    for (const c of bulges) {
      if (!c.amp) continue;
      const dx = x - c.x, dz = z - c.z, d2 = dx * dx + dz * dz, r2 = c.r * c.r;
      if (d2 < 12 * r2) h += c.amp * Math.exp(-d2 / r2);
    }
    return h;
  }

  // ── the mesh: fine over the valley floor, cells growing out to the horizon ──
  function axis(lo, hi, step, nOut, g) {
    const pts = [];
    let d = 0, s = step;
    const out = [];
    for (let k = 0; k < nOut; k++) { s *= g; d += s; out.push(d); }
    for (let k = nOut - 1; k >= 0; k--) pts.push(lo - out[k]);
    const n = Math.round((hi - lo) / step);
    for (let i = 0; i <= n; i++) pts.push(lo + (hi - lo) * i / n);
    for (let k = 0; k < nOut; k++) pts.push(hi + out[k]);
    return pts;
  }
  const step = mobile ? 1.5 : 1.25;
  const xs = axis(-66, 66, step, 13, 1.5), zs = axis(-40, 476, step, 13, 1.5);
  const nx = xs.length, nz = zs.length;
  const pos = new Float32Array(nx * nz * 3);
  for (let j = 0, p = 0; j < nz; j++) for (let i = 0; i < nx; i++) { pos[p++] = xs[i]; pos[p++] = 0; pos[p++] = zs[j]; }
  const idx = new Uint32Array((nx - 1) * (nz - 1) * 6);
  for (let j = 0, q = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
    idx[q++] = a; idx[q++] = c; idx[q++] = b; idx[q++] = b; idx[q++] = c; idx[q++] = d;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  const normals = new Float32Array(nx * nz * 3);
  for (let i = 1; i < normals.length; i += 3) normals[i] = 1;
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));

  // physical only for specularIntensity: a low sun on standard sand throws a wet white glare
  const mat = new THREE.MeshPhysicalMaterial({ color: 0xd9ae72, roughness: 0.96, metalness: 0, specularIntensity: 0.3 });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\n' + GLSL_COMMON)
      .replace('#include <beginnormal_vertex>', /* glsl */`
        vec2 sp = position.xz;
        vec3 sm = sMask(sp);
        float sCrest, sTmp;
        float sH = sHeight(sp, sm, sCrest);
        float sHx = sHeight(sp + vec2(0.7, 0.0), sMask(sp + vec2(0.7, 0.0)), sTmp);
        float sHz = sHeight(sp + vec2(0.0, 0.7), sMask(sp + vec2(0.0, 0.7)), sTmp);
        vec3 objectNormal = normalize(vec3(sH - sHx, 0.7, sH - sHz));`)
      .replace('#include <begin_vertex>', /* glsl */`
        vec3 transformed = vec3(position.x, sH, position.z);
        vSand = vec3(sCrest, sm.g, sm.r * 2.0);
        vWPos = transformed;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + GLSL_FRAG_PARS)
      .replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
        {
          float qs = smoothstep(0.25, 0.7, vSand.y);
          float n = sNoise(vWPos.xz * 0.35) * 0.6 + sNoise(vWPos.xz * 1.7) * 0.4;
          vec3 c = diffuseColor.rgb * (0.86 + 0.17 * vSand.x + 0.11 * (n - 0.5));
          float pan = 1.0 - smoothstep(0.02, 0.24, vSand.z);
          c = mix(c, c * vec3(1.07, 1.04, 0.99) + 0.015, pan * 0.7);
          float swirl = sin(vWPos.x * 1.1 + 1.6 * sin(vWPos.z * 0.8 + uTime * 0.25) + uTime * 0.35) * sin(vWPos.z * 1.3 + 1.4 * sin(vWPos.x * 0.7 - uTime * 0.2));
          // wind streaks: pale ribbons of loose sand sliding over the surface
          vec2 wdir = vec2(${WIND.x}, ${WIND.z});
          float along = dot(vWPos.xz, wdir), across = dot(vWPos.xz, vec2(-wdir.y, wdir.x));
          float rib = sNoise(vec2(across * 0.9, along * 0.07 - uTime * 0.55)) * sNoise(vec2(across * 2.3 + 7.0, along * 0.11 - uTime * 0.8));
          c += vec3(0.10, 0.08, 0.055) * smoothstep(0.36, 0.66, rib) * (1.0 - qs);
          diffuseColor.rgb = mix(c, c * vec3(0.5, 0.45, 0.4) * (0.92 + 0.12 * swirl), qs);
        }`)
      .replace('#include <roughnessmap_fragment>', /* glsl */`#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.36, smoothstep(0.25, 0.7, vSand.y));`)
      .replace('#include <normal_fragment_maps>', /* glsl */`#include <normal_fragment_maps>
        {
          float camD = length(vViewPosition);
          float fade = (1.0 - smoothstep(16.0, 64.0, camD)) * (1.0 - smoothstep(0.25, 0.7, vSand.y));
          vec2 wd = vec2(${WIND.x}, ${WIND.z});
          float ph = dot(vWPos.xz, wd) * 6.5 + 1.3 * sin(dot(vWPos.xz, vec2(-wd.y, wd.x)) * 0.8) + 3.8 * sNoise(vWPos.xz * 0.6);
          vec3 wv = normalize((viewMatrix * vec4(wd.x, 0.0, wd.y, 0.0)).xyz);
          normal = normalize(normal + wv * cos(ph) * 0.17 * fade);
        }`)
      .replace('#include <emissivemap_fragment>', /* glsl */`#include <emissivemap_fragment>
        {
          float camD = length(vViewPosition);
          float h = sHash(mod(floor(vWPos.xz * 58.0), 512.0));       // wrapped: far up the valley the hash ran out of digits and drew lines
          vec3 V = normalize(vViewPosition);
          float tw = pow(h, 90.0) * (0.5 + 0.5 * sin(dot(V.xy, vec2(37.0, 91.0)) * 4.0 + h * 40.0));
          totalEmissiveRadiance += vec3(1.0, 0.9, 0.72) * tw * uGlint * (1.0 - smoothstep(3.0, 20.0, camD)) * (1.0 - smoothstep(0.25, 0.7, vSand.y));
        }`);
  };
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.receiveShadow = true;
  mesh.name = 'sand';

  function syncUniforms() {
    for (let i = 0; i < N_CRATER; i++) uniforms.uCraters.value[i].set(craters[i].x, craters[i].z, craters[i].r, craters[i].depth);
    for (let i = 0; i < N_BULGE; i++) uniforms.uBulges.value[i].set(bulges[i].x, bulges[i].z, bulges[i].r, bulges[i].amp);
  }

  return {
    mesh, data, uniforms, craters, bulges,
    height, baseHeight,
    /** { amp, quick, bias } at a point: a fresh object */
    info(x, z) { maskAt(x, z); return { amp: mk[0], quick: mk[1], bias: mk[2] }; },
    quick(x, z) { return maskAt(x, z)[1]; },
    /** the slope under a point as an upward unit normal */
    normal(x, z, out = new THREE.Vector3()) {
      const e = 0.6, h = height(x, z);
      return out.set(h - height(x + e, z), e, h - height(x, z + e)).normalize();
    },
    /** call after level.js has painted the mask */
    commitMask() { tex.needsUpdate = true; },
    setTime(t) { time = t; uniforms.uTime.value = t; },
    get time() { return time; },
    /** a blast hole that the wind fills back in over `life` seconds */
    addCrater(x, z, r = 2.6, depth = 1.1, life = 40) {
      let c = craters[0];
      for (const k of craters) if (k.depth < c.depth) c = k;
      Object.assign(c, { x, z, r, depth, d0: depth, age: 0, life });
    },
    setBulge(i, x, z, r, amp) { const b = bulges[i]; b.x = x; b.z = z; b.r = r; b.amp = amp; },
    update(dt) {
      for (const c of craters) {
        if (!c.depth) continue;
        c.age += dt;
        c.depth = c.age > c.life ? 0 : c.d0 * (1 - (c.age / c.life) ** 2);
      }
      syncUniforms();
    },
  };
}
