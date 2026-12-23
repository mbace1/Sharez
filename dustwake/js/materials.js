// materials.js — how things look up close. Three things live here:
//
//   U            the uniforms every material shares: the ground, the sun, the haze, the time
//   bake()       four small textures drawn once at start-up by the graphics chip, so
//                nothing is downloaded and nothing repeats: wind ripples, weathering,
//                dust puffs, grains
//   dress()      takes a plain three.js material and gives it the world: grain, rust or
//                strata; sand that has blown up against its foot and settled on top; the
//                long shadows of the valley beyond the real shadow map; and the haze
//
// Colours are linear.

import * as THREE from 'three';

const v2 = (x = 0, y = 0) => ({ value: new THREE.Vector2(x, y) }), v3 = (x = 0, y = 0, z = 0) => ({ value: new THREE.Vector3(x, y, z) }), v4 = (x = 0, y = 0, z = 0, w = 0) => ({ value: new THREE.Vector4(x, y, z, w) });
export const U = {
  uTime: { value: 0 }, tGround: { value: null }, uRect: v4(0, 0, 1, 1), tBake: { value: null }, tRipple: { value: null }, tDetail: { value: null }, tGrain: { value: null },
  tPrint: { value: null }, uPrint: v4(0, 0, 48, 0),
  uSunDir: v3(0, 1, 0), uSunCol: v3(1, 1, 1), uShadowFar: { value: 70 },
  uFog: v4(0.004, 0.03, 0, 0.98), uFogA: v3(), uFogB: v3(), uGust: { value: 0 },
  uSandA: v3(0.62, 0.40, 0.20), uSandB: v3(0.40, 0.20, 0.09), uRockA: v3(0.50, 0.27, 0.15), uRockB: v3(0.28, 0.12, 0.07), uGlint: { value: 1 }, uWindDir: v2(0.94, 0.34),
  uBulge: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 1, 0)) },
  uFlashPos: v3(), uFlashDir: v3(0, 0, 1), uFlashOn: { value: 0 },
};

export const GLSL = /* glsl */`
uniform float uTime, uShadowFar, uGlint, uGust, uFlashOn;
uniform sampler2D tGround, tBake, tRipple, tDetail, tGrain, tPrint;
uniform vec4 uRect, uFog, uPrint;
uniform vec3 uSunDir, uSunCol, uFogA, uFogB, uSandA, uSandB, uRockA, uRockB, uFlashPos, uFlashDir;
uniform vec2 uWindDir;
vec4 dwGround(vec2 p) { return texture2D(tGround, (p - uRect.xy) * uRect.zw); }
float dwInside(vec2 p) { vec2 u = (p - uRect.xy) * uRect.zw; vec2 e = smoothstep(vec2(0.0), vec2(0.015), u) * (1.0 - smoothstep(vec2(0.985), vec2(1.0), u)); return e.x * e.y; }
/** the haze between the lens and a point: thicker low down, hot toward the sun */
vec4 dwHaze(vec3 w) {
  vec3 d = w - cameraPosition; float L = length(d); vec3 v = d / max(L, 0.001);
  float a = uFog.x * exp(-uFog.y * max(cameraPosition.y - uFog.z, -4.0)), k = uFog.y * v.y;
  float od = a * (abs(k * L) > 0.001 ? (1.0 - exp(-k * L)) / k : L);
  float s = max(dot(v, uSunDir), 0.0);
  return vec4(mix(uFogA, uFogB, 0.75 * pow(s, 3.0) + 0.25 * pow(s, 24.0)), min(1.0 - exp(-od), uFog.w));
}
`;

const LIGHTS = THREE.ShaderChunk.lights_fragment_begin.replace(/directLight\.color \*= \( directLight\.visible && receiveShadow \) \? getSunShadow\(([^;]*)\) : 1\.0;/, 'directLight.color *= dwSun( ( directLight.visible && receiveShadow ) ? getSunShadow($1) : 1.0 );');
if (LIGHTS === THREE.ShaderChunk.lights_fragment_begin) console.error('materials.js: the sun shadow line in three.js has moved');
const DW_SUN = /* glsl */`
float dwSun(float s) {
  float far = smoothstep(uShadowFar * 0.72, uShadowFar * 0.98, length(vViewPosition)), in_ = dwInside(vW.xz);
  vec3 b = texture2D(tBake, (vW.xz - uRect.xy) * uRect.zw).rgb; float up = smoothstep(0.0, 9.0, vW.y - dwGround(vW.xz).r);
  float whole = mix(1.0, mix(b.r, 1.0, up), in_), big = mix(1.0, mix(b.b, 1.0, up * 0.6), in_);
  s = mix(s * big, whole, far); DW_FOOT_SHADE return s;
}`;

const HAZE_FRAG = /* glsl */`{ vec4 hz = dwHaze(vW); gl_FragColor.rgb = mix(gl_FragColor.rgb, hz.rgb, hz.a); }`;

// what each kind of surface does to its colour. `d` is the weathering texture, `an` the object-space normal
const KINDS = {
  plain: '',
  wood: /* glsl */`{
    vec3 q = vO * uGrain; vec3 an = abs(vON); vec2 u = an.x > max(an.y, an.z) ? q.zy : (an.y > an.z ? q.xz : q.xy);
    vec4 d = texture2D(tDetail, u + vSeed), e = texture2D(tDetail, u * vec2(0.21, 0.37) + vSeed.yx);
    float line = smoothstep(0.30, 0.62, d.b);
    diffuseColor.rgb *= mix(0.52, 1.16, line) * (0.78 + 0.44 * e.a);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.33))) * vec3(1.12, 1.0, 0.86), 0.42 * smoothstep(0.35, 0.75, e.b));
    dwBump = (d.rg - 0.5) * 0.30; }`,
  metal: /* glsl */`{
    vec3 an = abs(vON); vec3 q = vO * uGrain; vec2 u = an.x > max(an.y, an.z) ? q.zy : (an.y > an.z ? q.xz : q.xy);
    vec4 d = texture2D(tDetail, u * 0.9 + vSeed), e = texture2D(tDetail, u * 0.23 + vSeed.yx);
    float rust = smoothstep(0.50, 0.68, e.b * 0.6 + d.b * 0.5 + uWear * 0.35 - 0.10);
    diffuseColor.rgb = mix(diffuseColor.rgb * (0.8 + 0.4 * e.a), mix(vec3(0.20, 0.075, 0.03), vec3(0.38, 0.15, 0.05), d.a), rust);
    dwRough = mix(0.0, 0.5, rust); dwMetal = 1.0 - rust; dwBump = (d.rg - 0.5) * 0.35 * rust; }`,
  cloth: /* glsl */`{
    vec3 q = vO * 9.0; vec3 an = abs(vON); vec2 u = an.x > max(an.y, an.z) ? q.zy : (an.y > an.z ? q.xz : q.xy);
    vec4 d = texture2D(tDetail, u * 0.32), e = texture2D(tDetail, u * 0.07);
    diffuseColor.rgb *= 0.72 + 0.42 * d.b + 0.22 * (e.a - 0.5); diffuseColor.rgb = mix(diffuseColor.rgb, uSandA * 0.85, 0.22 * smoothstep(0.45, 0.8, e.b)); dwBump = (d.rg - 0.5) * 0.35; }`,
  hide: /* glsl */`{
    vec3 q = vO; float a = atan(q.x, -q.z) * 0.1591549; vec4 d = texture2D(tDetail, vec2(a * 3.0, q.y * 0.40)), e = texture2D(tDetail, vec2(a, q.y * 0.11) + 0.37), f = texture2D(tDetail, vec2(a * 9.0, q.y * 1.15));
    diffuseColor.rgb *= 0.42 + 0.72 * d.b + 0.30 * f.b; diffuseColor.rgb = mix(diffuseColor.rgb, uSandB * 1.05, 0.62 * smoothstep(0.42, 0.72, e.b + 0.25 * vWN.y));
    dwBump = (d.rg - 0.5) * 1.1 + (f.rg - 0.5) * 0.6; dwRough = 0.22 * (0.5 - d.b); }`,
  chitin: /* glsl */`{
    vec3 q = vO, an = abs(vON); vec2 u = an.x > max(an.y, an.z) ? q.zy : (an.y > an.z ? q.xz : q.xy); vec4 d = texture2D(tDetail, u * 0.24 + vSeed), e = texture2D(tDetail, u * 0.07 + 0.4), f = texture2D(tDetail, u * 0.9);
    diffuseColor.rgb *= 0.40 + 0.75 * smoothstep(0.1, 0.65, d.b) + 0.35 * (f.b - 0.45); diffuseColor.rgb = mix(diffuseColor.rgb, uSandA * 0.8, 0.5 * smoothstep(0.50, 0.72, e.b)); dwBump = (d.rg - 0.5) * 0.9 + (f.rg - 0.5) * 0.5; }`,
  leaf: /* glsl */`{ diffuseColor.rgb *= 0.65 + 0.7 * texture2D(tDetail, vO.xz * 0.9 + vO.yy).b; }`,
  rock: /* glsl */`{
    vec3 n = normalize(vWN), w = pow(abs(n), vec3(5.0)); w /= w.x + w.y + w.z; vec3 q = vW / uRockScale;
    vec4 dx = texture2D(tDetail, q.zy * vec2(0.30, 0.34)), dy = texture2D(tDetail, q.xz * 0.30), dz = texture2D(tDetail, q.xy * vec2(0.30, 0.34));
    vec4 fx_ = texture2D(tDetail, q.zy * 1.35), fy_ = texture2D(tDetail, q.xz * 1.35), fz_ = texture2D(tDetail, q.xy * 1.35);
    vec4 d = dx * w.x + dy * w.y + dz * w.z, f = fx_ * w.x + fy_ * w.y + fz_ * w.z;
    float warp = texture2D(tDetail, q.xz * 0.035).a * 2.6 + d.a * 0.5, y = q.y * 0.62 + warp;
    float band = texture2D(tDetail, vec2(y * 0.115, 0.37)).b, thin = 0.5 + 0.5 * sin(y * 7.0 + 3.0 * band);
    vec3 c = mix(uRockB, uRockA, smoothstep(0.28, 0.66, band)); c = mix(c, uRockA * vec3(1.28, 1.22, 1.12), 0.55 * smoothstep(0.60, 0.80, band)); c *= 0.86 + 0.20 * thin * (1.0 - w.y);
    c *= 0.40 + 0.80 * smoothstep(0.12, 0.62, d.b) + 0.26 * (f.b - 0.45);
    diffuseColor.rgb = c;
    vec3 g = vec3(0.0, dx.g - 0.5, dx.r - 0.5) * w.x + vec3(dy.r - 0.5, 0.0, dy.g - 0.5) * w.y + vec3(dz.r - 0.5, dz.g - 0.5, 0.0) * w.z;
    vec3 h = vec3(0.0, fx_.g - 0.5, fx_.r - 0.5) * w.x + vec3(fy_.r - 0.5, 0.0, fy_.g - 0.5) * w.y + vec3(fz_.r - 0.5, fz_.g - 0.5, 0.0) * w.z;
    float flat_ = 1.0 - 0.55 * smoothstep(0.75, 0.97, n.y); dwWorldN = normalize(n - g * 2.6 * flat_ - h * 1.3 * flat_); dwHasN = 1.0; dwCav = smoothstep(0.05, 0.55, d.b); }`,
};

let seedN = 0;
/**
 * give a material the world.
 *   kind    one of KINDS        grain   object-space scale of the texture, long axis small
 *   dust    0..1 sand settled on anything that faces up      foot   metres of sand blown up against its base (0 = none)
 *   wear    how far gone the metal is     scale   size of the rock's strata     hands   drawn over the world (first person)
 */
export function dress(mat, { kind = 'plain', grain = [1, 1, 1], dust = 0.35, foot = 0.35, wear = 0.5, scale = 1, hands = false, vertex = null, key = '', pars = '' } = {}) {
  if (mat.userData.dressed) return mat;
  mat.userData.dressed = true;
  const own = { uGrain: { value: new THREE.Vector3(...grain) }, uWear: { value: wear }, uDust: { value: dust }, uFoot: { value: Math.max(foot, 0.001) }, uRockScale: { value: scale } };
  mat.userData.own = own;
  const k = KINDS[kind] ?? '';
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U, own, mat.userData.extra || {});
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vW, vWN, vO, vON; varying vec2 vSeed;\n${pars}`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n${vertex && vertex.normal ? vertex.normal : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n vO = position; vON = normal;\n${vertex && vertex.position ? vertex.position : ''}`)
      .replace('#include <project_vertex>', /* glsl */`#include <project_vertex>
        vW = mvPosition.xyz * mat3(viewMatrix) + cameraPosition;
        vWN = normalize(transformedNormal * mat3(viewMatrix));
        #ifdef USE_INSTANCING
          vSeed = fract(instanceMatrix[3].xz * vec2(0.137, 0.271));
        #else
          vSeed = fract(modelMatrix[0].xy * 0.31);
        #endif
        ${hands ? 'gl_Position.z = (gl_Position.z + gl_Position.w) * 0.04 - gl_Position.w;' : ''}`)
      .replace('#include <fog_vertex>', '');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vW, vWN, vO, vON; varying vec2 vSeed; uniform vec3 uGrain; uniform float uWear, uDust, uFoot, uRockScale;\n${GLSL}\n vec2 dwBump = vec2(0.0); vec3 dwWorldN = vec3(0.0); float dwHasN = 0.0, dwRough = 0.0, dwMetal = 1.0, dwCav = 1.0, dwSand = 0.0, dwFoot = 0.0; vec3 dwGN = vec3(0.0, 1.0, 0.0);`)
      .replace('#include <lights_pars_begin>', `#include <lights_pars_begin>`)
      .replace('#include <shadowmap_pars_fragment>', `#include <shadowmap_pars_fragment>\n${mat.isMeshBasicMaterial ? '' : DW_SUN.replace('DW_FOOT_SHADE', 's *= mix(1.0, smoothstep(-0.05, 0.22, dot(normalize(vWN), uSunDir)), dwFoot);')}`)
      .replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
        ${k}
        ${dust > 0 ? /* glsl */`{ float n = texture2D(tDetail, vW.xz * 0.23).b * 0.6 + texture2D(tDetail, vW.xz * 0.06 + 0.2).b * 0.5, t = smoothstep(0.62, 0.93, vWN.y + 0.25 * (n - 0.5)) * min(1.0, uDust * 1.15) * smoothstep(0.38, 0.56, n + 0.14 * uDust);
          dwSand = t; }` : ''}
        ${foot > 0 ? /* glsl */`{ vec4 g = dwGround(vW.xz); float n = texture2D(tDetail, vW.xz * 0.31 + vW.y * 0.2).b; float a = vW.y - g.r;
          float hi = uFoot * (0.45 + 1.1 * n), b = 1.0 - smoothstep(0.25 * hi, hi, a); b *= dwInside(vW.xz); dwFoot = b * step(-0.6, a); dwSand = max(dwSand, dwFoot); dwGN = normalize(vec3(-g.g, 1.0, -g.b));
          dwCav *= mix(0.62, 1.0, smoothstep(0.0, 0.8, a)); }` : ''}
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(uSandB, uSandA, 0.60) * (0.93 + 0.12 * texture2D(tDetail, vW.xz * 0.63).b), dwSand);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = clamp(mix(roughnessFactor + dwRough, 0.97, dwSand), 0.05, 1.0);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor *= dwMetal * (1.0 - dwSand);')
      .replace('#include <normal_fragment_maps>', /* glsl */`#include <normal_fragment_maps>
        if (dwHasN > 0.5) normal = normalize(mat3(viewMatrix) * dwWorldN);
        else if (dot(dwBump, dwBump) > 0.0) { vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition); normal = normalize(normal - (normalize(dpx) * dwBump.x + normalize(dpy) * dwBump.y) * 0.8 * (1.0 - smoothstep(8.0, 40.0, length(vViewPosition)))); }
        if (dwSand > 0.01) normal = normalize(mix(normal, normalize(mat3(viewMatrix) * mix(vWN, dwGN, dwFoot)), max(dwSand * 0.7, dwFoot)));`)
      .replace('#include <lights_fragment_begin>', LIGHTS)
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n reflectedLight.indirectDiffuse *= dwCav; reflectedLight.indirectSpecular *= dwCav;')
      .replace('#include <fog_fragment>', HAZE_FRAG);
  };
  mat.customProgramCacheKey = () => `dw|${kind}|${dust > 0}|${foot > 0}|${hands}|${key}`;
  return mat;
}
const DW_SUN_PLAIN = DW_SUN.replace('DW_FOOT_SHADE', '');
export { LIGHTS, DW_SUN_PLAIN as DW_SUN, HAZE_FRAG };

// ── the baked textures ──
const NOISE = /* glsl */`
float h1(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec2 h2(vec2 p) { float a = h1(p) * 6.2831853; return vec2(cos(a), sin(a)); }
float pn(vec2 p, float per) { vec2 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  #define G(o) dot(h2(mod(i + o, per)), f - o)
  return 1.42 * mix(mix(G(vec2(0.0)), G(vec2(1.0, 0.0)), u.x), mix(G(vec2(0.0, 1.0)), G(vec2(1.0)), u.x), u.y); }
float pf(vec2 u, float per, int oct) { float a = 0.5, s = 0.0; vec2 p = u * per; for (int i = 0; i < 7; i++) { if (i >= oct) break; s += a * pn(p, per); p = p * 2.0 + 0.0; per *= 2.0; a *= 0.5; } return s; }
float cracks(vec2 u, float per) { vec2 p = u * per, i = floor(p), f = fract(p); float a = 9.0, b = 9.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(float(x), float(y)), c = mod(i + o, per); vec2 r = o + vec2(h1(c), h1(c + 7.7)) - f; float d = dot(r, r); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return sqrt(b) - sqrt(a); }
`;
const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

export function bake(renderer, { size = 1024 } = {}) {
  const tri = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), scene = new THREE.Scene(), cam = new THREE.Camera(); tri.frustumCulled = false; scene.add(tri);
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const draw = (n, body, mip = true) => {
    const rt = new THREE.WebGLRenderTarget(n, n, { depthBuffer: false, generateMipmaps: mip, minFilter: mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: mip ? aniso : 1, colorSpace: THREE.NoColorSpace });
    tri.material = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: `precision highp float; varying vec2 vUv; ${NOISE} ${body}`, depthTest: false, depthWrite: false });
    const was = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(was); tri.material.dispose();
    return rt.texture;
  };
  // wind ripples: crests that wander, fork and die out. RG = slope, B = height, A = where they are strong
  const ripple = draw(size, /* glsl */`
    float R(vec2 u) {
      float w = 1.15 * pf(u, 2.0, 2) + 0.34 * pf(u.yx + 0.3, 7.0, 2);
      float ph = (u.y * 24.0 + w) * 6.2831853; float a = sin(ph + 0.55 * sin(ph));
      float ph2 = (u.y * 41.0 + u.x * 3.0 + 1.6 * w) * 6.2831853;
      return pow(0.5 + 0.5 * a, 1.35) * (0.72 + 0.6 * pf(u + 0.6, 5.0, 2)) + 0.07 * sin(ph2);
    }
    void main() { float e = 1.0 / ${size}.0; float h = R(vUv); vec2 g = vec2(R(vUv + vec2(e, 0.0)) - h, R(vUv + vec2(0.0, e)) - h) / e;
      gl_FragColor = vec4(clamp(g / 180.0 + 0.5, 0.0, 1.0), clamp(h * 0.8, 0.0, 1.0), 0.5 + 0.9 * pf(vUv + 0.17, 4.0, 4)); }`);
  // weathering: RG = slope, B = height with cracks cut in it, A = something slow
  const detail = draw(size, /* glsl */`
    float D(vec2 u) { vec2 q = u + 0.035 * vec2(pf(u, 6.0, 3), pf(u + 0.5, 6.0, 3)); float c = smoothstep(0.0, 0.10, cracks(q, 6.0)), c2 = smoothstep(0.0, 0.16, cracks(q + 0.21, 17.0)); return 0.52 + 0.62 * pf(u, 5.0, 6) - 0.17 * (1.0 - c) - 0.08 * (1.0 - c2); }
    void main() { float e = 1.5 / ${size}.0; float h = D(vUv); vec2 g = vec2(D(vUv + vec2(e, 0.0)) - h, D(vUv + vec2(0.0, e)) - h) / e;
      gl_FragColor = vec4(clamp(g / 26.0 + 0.5, 0.0, 1.0), clamp(h, 0.0, 1.0), clamp(0.5 + 1.0 * pf(vUv + 0.4, 3.0, 4), 0.0, 1.0)); }`);
  // four dust puffs: RG = which way the surface faces, B = how thick, A = how much of it there is
  const puff = draw(512, /* glsl */`
    float P(vec2 c, float s) { float r = length(c) * 2.0; float n = pf(c * 0.5 + s, 5.0, 5); return smoothstep(1.0, 0.15, r + 0.95 * n + 0.12); }
    void main() { vec2 q = vUv * 2.0, i = floor(q), c = fract(q) - 0.5; float s = i.x * 0.37 + i.y * 0.61; float e = 0.012; float a = P(c, s);
      vec2 g = vec2(P(c + vec2(e, 0.0), s) - a, P(c + vec2(0.0, e), s) - a) / e;
      a *= smoothstep(0.5, 0.36, length(c)); gl_FragColor = vec4(clamp(0.5 - g * 0.10 + c * 0.55, 0.0, 1.0), a * a, a); }`, true);
  const rnd = new Uint8Array(256 * 256 * 4); { let s = 12345; for (let i = 0; i < rnd.length; i++) { s = (Math.imul(s, 1103515245) + 12345) >>> 0; rnd[i] = s >>> 16; } }
  const grain = new THREE.DataTexture(rnd, 256, 256); grain.wrapS = grain.wrapT = THREE.RepeatWrapping; grain.minFilter = THREE.LinearMipmapLinearFilter; grain.magFilter = THREE.LinearFilter; grain.generateMipmaps = true; grain.needsUpdate = true;
  U.tRipple.value = ripple; U.tDetail.value = detail; U.tGrain.value = grain;
  return { ripple, detail, puff, grain };
}
