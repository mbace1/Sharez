// materials.js — how things look up close. Three things live here:
//
//   U            the uniforms every material shares: the ground, the sun, the haze, the time
//   bake()       small textures drawn once at start-up by the graphics chip, so nothing
//                is downloaded: wind ripples, weathering, beds of rock, fibres (wood
//                grain, weave, hide, dry mud), dust puffs, grains
//   dwRock()     what stone is, for the cliffs (sandlook.js) and for loose rock alike
//   dress()      takes a plain three.js material and gives it the world: grain, rust or
//                strata; sand that has blown up against its foot and settled on top; the
//                long shadows of the valley beyond the real shadow map; and the haze
//
// Colours are linear.

import * as THREE from 'three';

const v2 = (x = 0, y = 0) => ({ value: new THREE.Vector2(x, y) }), v3 = (x = 0, y = 0, z = 0) => ({ value: new THREE.Vector3(x, y, z) }), v4 = (x = 0, y = 0, z = 0, w = 0) => ({ value: new THREE.Vector4(x, y, z, w) });
export const U = {
  uTime: { value: 0 }, tGround: { value: null }, uRect: v4(0, 0, 1, 1), tBake: { value: null }, tRipple: { value: null }, tDetail: { value: null }, tGrain: { value: null }, tStrata: { value: null }, tFibre: { value: null }, tStone: { value: null },
  tPrint: { value: null }, uPrint: v4(0, 0, 48, 0),
  uSunDir: v3(0, 1, 0), uSunCol: v3(1, 1, 1), uShadowFar: { value: 70 },
  uFog: v4(0.004, 0.03, 0, 0.98), uFogA: v3(), uFogB: v3(), uGust: { value: 0 },
  uSandA: v3(0.62, 0.40, 0.20), uSandB: v3(0.40, 0.20, 0.09), uRockA: v3(0.50, 0.27, 0.15), uRockB: v3(0.28, 0.12, 0.07), uGlint: { value: 1 }, uWindDir: v2(0.94, 0.34),
  uBulge: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 1, 0)) },
  uPoolP: { value: [0, 1, 2].map(() => new THREE.Vector4()) }, uPoolC: { value: [0, 1, 2].map(() => new THREE.Vector3()) },
  uFlashPos: v3(), uFlashDir: v3(0, 0, 1), uFlashOn: { value: 0 }, uHeld: { value: 1 }, uPress: { value: 1 },
};

export const GLSL = /* glsl */`
uniform float uTime, uShadowFar, uGlint, uGust, uFlashOn;
uniform sampler2D tGround, tBake, tRipple, tDetail, tGrain, tPrint, tStrata, tFibre, tStone;
uniform vec4 uRect, uFog, uPrint;
uniform vec3 uSunDir, uSunCol, uFogA, uFogB, uSandA, uSandB, uRockA, uRockB, uFlashPos, uFlashDir;
uniform vec2 uWindDir; uniform vec4 uPoolP[3]; uniform vec3 uPoolC[3];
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

const SUNNED = THREE.ShaderChunk.lights_fragment_begin.replace(/directLight\.color \*= \( directLight\.visible && receiveShadow \) \? getSunShadow\(([^;]*)\) : 1\.0;/, 'directLight.color *= dwSun( ( directLight.visible && receiveShadow ) ? getSunShadow($1) : 1.0 );');
if (SUNNED === THREE.ShaderChunk.lights_fragment_begin) console.error('materials.js: the sun shadow line in three.js has moved');
// lamps past the nearest one: no shadow and no shine, only the pool of light they stand in
const LIGHTS = SUNNED + /* glsl */`
{ vec3 pool = vec3(0.0); for (int i = 0; i < 3; i++) if (uPoolP[i].w > 0.01) { vec3 l = uPoolP[i].xyz - vW; float d2 = dot(l, l), cut = max(1.0 - d2 * d2 / 1.336e6, 0.0); pool += uPoolC[i] * uPoolP[i].w * cut * cut / pow(d2 + 0.6, 0.85) * max(dot(normal, mat3(viewMatrix) * (l * inversesqrt(d2 + 0.01))), 0.0); }
  reflectedLight.directDiffuse += pool * BRDF_Lambert(material.diffuseContribution); }`;
// dwFace: how squarely the real face meets the sun. A bump on a cliff that faces away must not catch it
const DW_SUN = /* glsl */`
float dwFace = 1.0;
float dwSun(float s) {
  float far = smoothstep(uShadowFar * 0.72, uShadowFar * 0.98, length(vViewPosition)), in_ = dwInside(vW.xz);
  vec3 b = texture2D(tBake, (vW.xz - uRect.xy) * uRect.zw).rgb; float up = smoothstep(0.0, 9.0, vW.y - dwGround(vW.xz).r);
  float whole = mix(1.0, mix(b.r, 1.0, up), in_), big = mix(1.0, mix(b.b, 1.0, up * 0.6), in_);
  s = mix(s * big, whole, far); DW_FOOT_SHADE return s * dwFace;
}`;

// Stone: beds lying one on another, hard ones standing out and soft ones worn back, with
// joints down the hard ones, stain run down from the ledges, and sand on whatever is flat
// enough to hold it. W where it is, n the way the face looks once smoothed, f the way it
// really looks, k the size of it.
export const ROCK = /* glsl */`
void dwRock(vec3 W, vec3 n, vec3 f, float k, float camD, out vec3 col, out vec3 N, out float cav, out float sand) {
  vec3 w = pow(abs(f), vec3(4.0)); w /= w.x + w.y + w.z; vec3 q = W / k; float side = w.x + w.z, fx = w.x / max(side, 0.001);
  vec4 slow = texture2D(tDetail, q.xz * 0.011), top = texture2D(tDetail, q.xz * 0.085), pit = texture2D(tDetail, q.xz * 0.47);
  vec2 tu = q.xz / 3.4 + 0.02 * slow.rg, tv = mat2(0.80, 0.60, -0.60, 0.80) * q.xz / 11.3; vec4 st = texture2D(tStone, tu), sb = texture2D(tStone, tv);
  float y = q.y + (slow.a - 0.5) * 7.0, uA = q.z + 0.35 * q.x, uB = q.x + 0.35 * q.z + 7.3;
  vec4 A = mix(texture2D(tStrata, vec2(uB / 23.0, y / 13.0)), texture2D(tStrata, vec2(uA / 23.0, y / 13.0)), fx), B = mix(texture2D(tStrata, vec2(uB / 5.1, y / 3.3)), texture2D(tStrata, vec2(uA / 5.1, y / 3.3)), fx);
  float stain = texture2D(tDetail, vec2((uA + uB) * 0.045, q.y * 0.009 + slow.b)).b, near = 1.0 - smoothstep(9.0, 46.0, camD), mid = 1.0 - 0.6 * smoothstep(40.0, 170.0, camD);
  float big = texture2D(tDetail, vec2((uA + uB) * 0.012 + 0.3, q.y * 0.017 + slow.r)).b, sunk = texture2D(tStone, tu + uSunDir.xz * 0.010 / max(uSunDir.y, 0.16)).b;
  float tone = A.a * 0.72 + B.a * 0.28 * near + 0.14 * (1.0 - near) + 0.55 * (big - 0.47);
  vec3 c = mix(uRockB, uRockA, smoothstep(0.22, 0.66, tone)); c = mix(c, uRockA * vec3(1.36, 1.30, 1.18), 0.75 * smoothstep(0.62, 0.86, tone));
  float gap = smoothstep(0.10, 0.52, A.b + 0.7 * (big - 0.47)), gap2 = smoothstep(0.08, 0.48, B.b);
  c *= mix(0.42, 1.06, gap) * mix(1.0, mix(0.80, 1.04, gap2), 0.35 + 0.65 * near); c *= mix(1.0, 0.58, smoothstep(0.50, 0.68, stain) * smoothstep(0.35, 0.8, A.b));
  float fall = 1.0 - smoothstep(16.0, 60.0, camD), th = mix(0.5, st.b, fall) * 0.55 + sb.b * 0.45, tt = mix(0.5, st.a, fall) * 0.6 + sb.a * 0.4;
  vec3 t = mix(uRockB * 0.92, uRockA * 1.06, smoothstep(0.20, 0.80, tt + 0.35 * (slow.b - 0.5))); t = mix(t, uRockA * vec3(1.42, 1.34, 1.20), 0.70 * smoothstep(0.66, 0.92, tt)); t *= mix(0.34, 1.06, smoothstep(0.06, 0.42, st.b * 0.6 + sb.b * 0.4 + 0.25 * (1.0 - fall))) * (0.88 + 0.24 * pit.b);
  col = mix(t, c, side);
  vec2 ga = (A.rg - 0.5) * vec2(2.4, 4.6) * mid, gb = (B.rg - 0.5) * vec2(1.7, 2.0) * near;
  vec3 g = vec3(fx < 0.5 ? 1.0 : 0.35, 0.0, fx < 0.5 ? 0.35 : 1.0) * (ga.x + gb.x) * side + vec3(0.0, (ga.y + gb.y) * side, 0.0) + (vec3(st.r - 0.5, 0.0, st.g - 0.5) * 3.4 * fall + vec3(dot(sb.rg - 0.5, vec2(0.80, 0.60)), 0.0, dot(sb.rg - 0.5, vec2(-0.60, 0.80))) * 2.2 * mid) * w.y;
  N = normalize(n - g); cav = mix(mix(0.40, 1.0, smoothstep(0.08, 0.50, th)), mix(0.35, 1.0, gap) * mix(1.0, mix(0.7, 1.0, gap2), near), side);
  float lie = smoothstep(0.50, 0.78, N.y + 0.12 * (pit.b - 0.5)) * smoothstep(0.30, 0.52, A.b) * side * 0.85, drift = smoothstep(0.72, 0.93, n.y) * smoothstep(0.035, -0.035, th - 0.24 - 0.36 * smoothstep(0.42, 0.60, slow.b * 0.6 + top.b * 0.4));      // it gathers in the hollows and fills the joints
  cav *= mix(1.0, 0.45, smoothstep(0.03, 0.16, sunk - st.b) * w.y * fall);
  sand = clamp(max(lie * smoothstep(0.02, 0.35, n.y + 0.12), drift), 0.0, 1.0);
}`;

const HAZE_FRAG = /* glsl */`{ vec4 hz = dwHaze(vW); gl_FragColor.rgb = mix(gl_FragColor.rgb, hz.rgb, hz.a); }`;

// what each kind of surface does to its colour. `d` is the weathering texture, `an` the object-space normal
const FACE = 'vec3 an = abs(vON); vec3 q = vO * uGrain; vec2 u, gk; if (an.x > max(an.y, an.z)) { u = q.zy; gk = uGrain.zy; } else if (an.y > an.z) { u = q.xz; gk = uGrain.xz; } else { u = q.xy; gk = uGrain.xy; }';
const HELD = (body) => /* glsl */`{ float ao = vT.x, edge = vT.y; vec3 an = abs(vON); vec3 px = dFdx(vO), py = dFdy(vO); vec2 u; if (an.x > max(an.y, an.z)) { u = vO.zy; tX = px.zy; tY = py.zy; } else if (an.y > an.z) { u = vO.xz; tX = px.xz; tY = py.xz; } else { u = vO.yx; tX = px.yx; tY = py.yx; } u += vSeed.x * 0.7;
    vec4 d = tx(tDetail, u, vec2(6.3), vec2(0.0)), e = tx(tDetail, u, vec2(1.7), vec2(0.31)), f = tx(tDetail, u, vec2(23.0), vec2(0.1)); ${body} { float hi = max(an.x, max(an.y, an.z)), lo = min(an.x, min(an.y, an.z)), mid = an.x + an.y + an.z - hi - lo; dwHt *= smoothstep(0.03, 0.16, hi - mid); }      /* where the picture changes sides there is no bump to stumble on */
    dwCav = mix(0.20, 1.0, ao); diffuseColor.rgb *= mix(0.45, 1.0, ao); }`;
const KINDS = {
  plain: '',
  // ── what he holds (models/src/toolkit.py). vT.x: how open to the sky, .y: how proud an edge, .z: the darker patch. Texture sizes are in metres and small: it is 30 cm from the eye
  heldmetal: HELD(`float w = smoothstep(0.34, 0.80, edge + 0.55 * (d.b - 0.5) + 0.35 * (f.b - 0.5)), grime = smoothstep(0.86, 0.34, ao + 0.40 * (e.b - 0.5)), tarn = smoothstep(0.36, 0.66, e.b * 0.65 + d.b * 0.35); vec3 b = diffuseColor.rgb;
    diffuseColor.rgb = mix(b * 1.12, b * vec3(0.52, 0.45, 0.38), tarn * 0.80); diffuseColor.rgb = mix(diffuseColor.rgb, b * vec3(0.10, 0.07, 0.05), grime * 0.90); diffuseColor.rgb = mix(diffuseColor.rgb, min(b * 1.25 + 0.16, vec3(1.0)), w * 0.75); float sc = scratch(u); dwRough = 0.30 * (tarn - 0.35) + 0.42 * grime - 0.10 * w + 0.16 * sc; dwMetal = 1.0 - 0.75 * grime; dwHt = -0.00005 * sc + 0.00006 * f.b;`),
  heldblue: HELD(`float w = smoothstep(0.42, 0.86, edge + 0.60 * (d.b - 0.5) + 0.40 * (f.b - 0.5)), thin_ = smoothstep(0.50, 0.68, e.b * 0.6 + d.b * 0.4), grime = smoothstep(0.80, 0.30, ao + 0.35 * (e.b - 0.5)), sc = scratch(u), spot = smoothstep(0.60, 0.70, d.b * 0.5 + f.b * 0.5) * smoothstep(0.98, 0.70, ao);
    diffuseColor.rgb = mix(diffuseColor.rgb * vec3(0.85, 0.95, 1.25), vec3(0.155, 0.135, 0.120), 0.55 * thin_ + 0.25 * sc); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.56, 0.52, 0.47), w * 0.90); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.020, 0.014, 0.010), grime * 0.80); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.170, 0.062, 0.026), spot * 0.75);
    dwRough = 0.16 * thin_ - 0.06 * w + 0.35 * grime + 0.35 * spot + 0.10 * sc; dwMetal = (1.0 - 0.7 * grime) * (1.0 - spot); dwHt = -0.00005 * sc + 0.00005 * f.b;`),
  heldpaint: HELD(`float chip = smoothstep(0.58, 0.66, edge * 0.62 + 0.55 * d.b + 0.30 * (f.b - 0.5) + 0.20 * (e.b - 0.5)), grime = smoothstep(0.85, 0.30, ao + 0.35 * (e.b - 0.5)), sc = scratch(u); diffuseColor.rgb *= 0.66 + 0.60 * e.b; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.5 + vec3(0.10, 0.075, 0.055), 0.45 * smoothstep(0.45, 0.70, e.a) + 0.3 * sc);
    diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.120, 0.050, 0.026), vec3(0.42, 0.39, 0.36), smoothstep(0.3, 0.9, edge)), chip); diffuseColor.rgb *= mix(1.0, 0.22, grime); dwRough = 0.22 * (e.b - 0.4) + 0.30 * grime + 0.12 * chip; dwMetal = mix(1.0, 3.6, chip * smoothstep(0.3, 0.9, edge)); dwHt = -0.00018 * chip;`),
  // the wood is cut out of a log: rings round a heart that lies outside the piece, so the figure runs over every curve without a join
  heldwood: HELD(`vec3 o = vO; float wob = texture2D(tDetail, vec2(o.z * 0.9, o.x * 1.1 + 0.2)).a - 0.5, r = length(vec2(o.x - 0.021, o.y + 0.118 + 0.10 * o.z) * vec2(1.0, 0.55)) + 0.016 * wob + 0.0030 * (texture2D(tDetail, vec2(o.z * 3.1, o.y * 2.0)).b - 0.5);
    float line = texture2D(tFibre, vec2(r * 7.5, o.z * 0.35)).b, fine = texture2D(tFibre, vec2(r * 27.0 + 0.3, o.z * 1.4)).b, pore = mix(texture2D(tFibre, vec2(o.x * 21.0, o.z * 1.9)).b, texture2D(tFibre, vec2(o.y * 21.0, o.z * 1.9)).b, smoothstep(0.4, 0.6, an.x / (an.x + an.y + 0.001))), w = smoothstep(0.42, 0.95, edge + 0.4 * (d.b - 0.5)), grime = smoothstep(0.92, 0.35, ao + 0.35 * (e.b - 0.5)), hand = smoothstep(0.42, 0.66, e.b * 0.7 + e.a * 0.3);
    vec3 dark = vec3(0.030, 0.0085, 0.0040), mid = vec3(0.150, 0.046, 0.0155), lite = vec3(0.330, 0.135, 0.050); float k = 0.68 * line + 0.32 * fine; vec3 c = mix(dark, mid, smoothstep(0.10, 0.46, k)); c = mix(c, lite, 0.75 * smoothstep(0.46, 0.82, k)); c *= mix(0.50, 1.08, smoothstep(0.06, 0.36, pore)); c *= 0.72 + 0.56 * e.a; c = mix(c, lite * 1.05, w * 0.55); c = mix(c, dark * 0.7, grime * 0.80);
    float dent = smoothstep(0.30, 0.20, tx(tDetail, u, vec2(3.7), vec2(0.4)).b); c *= mix(1.0, 0.62, dent); diffuseColor.rgb = c; dwRough = -0.06 + 0.26 * hand + 0.25 * grime + 0.12 * (0.5 - pore); dwHt = 0.00022 * pore - 0.0005 * dent;`),
  heldskin: HELD(`float pebble = tx(tDetail, u, vec2(34.0), vec2(0.0)).b, crease = tx(tFibre, u, vec2(5.5), 0.08 * d.rg).r, worn = smoothstep(0.42, 0.74, e.b * 0.45 + d.b * 0.30 + 0.35 * edge + 0.25 * (ao - 0.5)), grime = smoothstep(0.90, 0.36, ao + 0.35 * (d.b - 0.5)); vec3 b = diffuseColor.rgb;
    b = mix(b, b * vec3(0.30, 0.24, 0.21), smoothstep(0.35, 0.65, vT.z)); diffuseColor.rgb = b * (0.60 + 0.55 * pebble) * mix(0.62, 1.05, smoothstep(0.05, 0.45, crease)); diffuseColor.rgb = mix(diffuseColor.rgb, b * 1.35 + vec3(0.060, 0.042, 0.026), worn * 0.60); diffuseColor.rgb = mix(diffuseColor.rgb, b * vec3(0.16, 0.11, 0.08), grime * 0.80); diffuseColor.rgb = mix(diffuseColor.rgb, uSandA * 0.72, 0.34 * smoothstep(0.52, 0.74, e.b * 0.5 + 0.5 * tx(tDetail, u, vec2(1.3), vec2(0.7)).b));
    dwRough = 0.16 * (0.5 - worn) - 0.10 * smoothstep(0.35, 0.65, vT.z) + 0.15 * grime; dwHt = 0.00022 * pebble;`),
  heldcloth: HELD(`float weave = mix(tx(tFibre, u, vec2(34.0), vec2(0.0)).g, 0.55, 0.45), slub = tx(tFibre, u, vec2(1.6, 14.0), vec2(0.0)).b, worn = smoothstep(0.42, 0.70, e.b * 0.5 + d.b * 0.3 + 0.35 * (ao - 0.45) + 0.4 * edge), grime = smoothstep(0.88, 0.40, ao + 0.30 * (d.b - 0.5)); vec3 b = diffuseColor.rgb;
    diffuseColor.rgb = b * mix(0.62, 1.16, weave) * mix(0.80, 1.08, slub) * (0.72 + 0.50 * d.b); diffuseColor.rgb = mix(diffuseColor.rgb, b * 1.30 + 0.035, worn * 0.55 * weave); diffuseColor.rgb = mix(diffuseColor.rgb, b * vec3(0.24, 0.19, 0.16), grime * 0.75); diffuseColor.rgb = mix(diffuseColor.rgb, uSandA * 0.70, 0.40 * smoothstep(0.50, 0.72, e.b)); dwHt = 0.00045 * weave + 0.0012 * d.b;`),
  heldplain: HELD(`float grime = smoothstep(0.88, 0.36, ao + 0.35 * (d.b - 0.5)); diffuseColor.rgb *= (0.70 + 0.55 * d.b) * (0.85 + 0.30 * f.b); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.3 + 0.03, 0.6 * smoothstep(0.4, 0.9, edge)); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.24, 0.18, 0.14), grime * 0.85); dwRough = 0.2 * (d.b - 0.5) + 0.2 * grime; dwHt = 0.00025 * d.b + 0.00010 * f.b;`),

  // ── what grows (models/src/plants.py). vT.y: the crest of a rib or the edge of a blade, .z: how dead it is
  heldcactus: HELD(`float skin = f.b, old = smoothstep(0.50, 0.74, vT.z + 0.55 * (e.b - 0.5) + 0.30 * (d.b - 0.5)), k = fract(vSeed.x * 7.3 + vSeed.y * 3.1); vec3 b = diffuseColor.rgb * mix(vec3(0.85, 0.95, 1.15), vec3(1.35, 1.10, 0.75), k); vec3 c = mix(b * vec3(0.40, 0.52, 0.42), b * vec3(1.55, 1.42, 1.25), smoothstep(0.05, 0.80, vT.y)); c *= 0.80 + 0.40 * d.b; c = mix(c, vec3(0.44, 0.40, 0.22), 0.55 * smoothstep(0.88, 1.0, vT.y + 0.10 * (skin - 0.5)));
    c = mix(c, c * 0.7 + vec3(0.09, 0.055, 0.020), 0.65 * smoothstep(0.54, 0.70, e.b * 0.6 + e.a * 0.4)); float cork = tx(tFibre, u, vec2(4.2), 0.05 * d.rg).r; c = mix(c, mix(vec3(0.075, 0.048, 0.030), vec3(0.30, 0.225, 0.150), cork * (0.6 + 0.6 * d.b)), old); float scar = smoothstep(0.69, 0.72, d.b) * (1.0 - old); c = mix(c, vec3(0.20, 0.135, 0.075), scar * 0.8); diffuseColor.rgb = c; dwRough = 0.12 * (0.5 - skin) + 0.30 * old; dwHt = 0.0016 * skin + 0.007 * cork * old - 0.002 * scar;
    diffuseColor.rgb += uSunCol * vec3(0.030, 0.034, 0.006) * vT.y * pow(max(dot(normalize(vW - cameraPosition), uSunDir), 0.0), 3.0);`),
  heldblade: HELD(`float k = fract(vSeed.x * 7.3 + vSeed.y * 3.1), dry = smoothstep(0.35, 0.65, vT.z + 0.35 * (e.b - 0.5)); vec3 b = diffuseColor.rgb * mix(vec3(0.80, 0.95, 1.10), vec3(1.30, 1.12, 0.80), k); b = mix(b * 0.62, b * 1.45 + 0.015, vT.y); b = mix(b, mix(vec3(0.20, 0.125, 0.055), vec3(0.46, 0.33, 0.17), 0.25 + 0.75 * d.b), dry); diffuseColor.rgb = b * (0.75 + 0.5 * f.b); diffuseColor.rgb += uSunCol * diffuseColor.rgb * 0.9 * pow(max(dot(normalize(vW - cameraPosition), uSunDir), 0.0), 3.0); dwRough = 0.25 * dry;`),
  heldbone: HELD(`float k = fract(vSeed.x * 7.3 + vSeed.y * 3.1), gr = tx(tFibre, u, vec2(3.2, 2.6), vec2(0.2)).b, pit_ = smoothstep(0.40, 0.24, tx(tDetail, u, vec2(5.5), vec2(0.4)).b), crack = smoothstep(0.24, 0.12, tx(tFibre, vec2(u.x + u.y * 0.2, u.y), vec2(1.1, 0.8), vec2(0.7)).b) * smoothstep(0.42, 0.56, e.b), stain = smoothstep(0.34, 0.74, 0.62 * vT.z + 0.55 * (1.0 - vT.x) + 0.8 * (e.b - 0.5));
    vec3 b = diffuseColor.rgb * mix(0.86, 1.10, k); b = mix(b, b * vec3(0.60, 0.44, 0.29), stain * 0.85); b = mix(b, vec3(0.74, 0.70, 0.62), 0.55 * smoothstep(0.40, 0.95, vWN.y) * smoothstep(0.35, 0.60, e.b) * (1.0 - stain)); diffuseColor.rgb = b * (0.80 + 0.36 * gr) * (1.0 - 0.45 * pit_) * (1.0 - 0.62 * crack); dwRough = 0.10 * stain; dwHt = 0.0016 * gr - 0.0035 * pit_ - 0.0045 * crack;`),
  heldbark: HELD(`float k = fract(vSeed.x * 7.3 + vSeed.y * 3.1), split_ = tx(tFibre, vec2(u.x + u.y * 0.12, u.y), vec2(5.5, 0.55), vec2(0.0)).b, fine_ = tx(tFibre, u, vec2(19.0, 1.7), vec2(0.3)).b; vec3 b = diffuseColor.rgb * mix(0.8, 1.2, k); float ln = smoothstep(0.14, 0.62, split_ * 0.7 + fine_ * 0.3); diffuseColor.rgb = mix(b * vec3(0.20, 0.15, 0.12), mix(b, vec3(0.40, 0.355, 0.30), 0.75 * smoothstep(0.38, 0.66, e.b)), ln) * (0.75 + 0.5 * d.b); dwRough = 0.0; dwHt = 0.010 * ln + 0.002 * fine_;`),

  // the grain runs the way the board is long: that is the axis with the small number
  wood: /* glsl */`{
    ${FACE} if (gk.x < gk.y) u = u.yx; u = u * vec2(0.42, 0.62) + vSeed;
    vec4 f = texture2D(tFibre, u), e = texture2D(tDetail, u * vec2(0.5, 0.33) + vSeed.yx);
    float far_ = smoothstep(14.0, 60.0, length(vViewPosition)), line = mix(f.b, 0.55, 0.5 * far_);
    diffuseColor.rgb *= mix(0.34, 1.22, smoothstep(0.12, 0.72, line)) * (0.74 + 0.52 * e.a);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.33))) * vec3(1.16, 1.02, 0.86), 0.55 * smoothstep(0.35, 0.70, e.b));      // sun-bleached
    dwHt = f.b * 0.006; }`,
  metal: /* glsl */`{
    ${FACE} vec4 d = texture2D(tDetail, u * 0.9 + vSeed), e = texture2D(tDetail, u * 0.23 + vSeed.yx); float run = texture2D(tDetail, vec2((vO.x + vO.z) * 1.7, vO.y * 0.16) + vSeed).b;
    float rust = smoothstep(0.50, 0.66, e.b * 0.55 + d.b * 0.35 + run * 0.22 + uWear * 0.35 - 0.12);
    diffuseColor.rgb = mix(diffuseColor.rgb * (0.78 + 0.44 * e.a) * mix(1.0, 0.72, smoothstep(0.52, 0.66, run) * uWear), mix(vec3(0.115, 0.042, 0.020), vec3(0.36, 0.135, 0.045), smoothstep(0.3, 0.7, d.b)), rust);
    dwRough = mix(0.10 * (d.b - 0.5), 0.5, rust); dwMetal = 1.0 - rust; dwHt = 0.004 * d.b * rust; }`,
  cloth: /* glsl */`{
    vec3 q = vO * 9.0; vec3 an = abs(vON); vec2 u = an.x > max(an.y, an.z) ? q.zy : (an.y > an.z ? q.xz : q.xy);
    vec4 d = texture2D(tDetail, u * 0.21), e = texture2D(tDetail, u * 0.05); float weave = mix(texture2D(tFibre, u * 0.86).g, 0.55, 0.75 * smoothstep(2.0, 9.0, length(vViewPosition)));
    diffuseColor.rgb *= (0.66 + 0.56 * d.b + 0.20 * (e.a - 0.5)) * mix(0.80, 1.10, weave); diffuseColor.rgb = mix(diffuseColor.rgb, uSandA * 0.8, 0.26 * smoothstep(0.46, 0.72, e.b)); dwHt = 0.0005 * weave + 0.010 * d.b; }`,
  hide: /* glsl */`{
    vec3 q = vO; float a = atan(q.x, -q.z) * 0.1591549; vec4 d = texture2D(tDetail, vec2(a * 3.0, q.y * 0.40)), e = texture2D(tDetail, vec2(a, q.y * 0.11) + 0.37); vec2 u1 = vec2(a * 4.0, q.y * 0.55); float s1 = texture2D(tFibre, u1).a, s2 = texture2D(tFibre, vec2(a * 11.0, q.y * 1.5) + 0.3).a;
    diffuseColor.rgb *= (0.30 + 0.85 * s1) * (0.66 + 0.46 * s2) * (0.72 + 0.56 * d.b); diffuseColor.rgb = mix(diffuseColor.rgb, uSandB * 1.05, 0.62 * smoothstep(0.42, 0.72, e.b + 0.25 * vWN.y));
    // its slope is measured along the hide and not between four pixels, or ten metres off it is all little squares
    { vec2 px = dFdx(u1), py = dFdy(u1); px.x -= floor(px.x + 0.5); py.x -= floor(py.x + 0.5); float st = max(0.004, 0.6 * max(length(px), length(py))); vec2 k = 0.10 / st * (vec2(texture2D(tFibre, u1 + vec2(st, 0.0)).a, texture2D(tFibre, u1 + vec2(0.0, st)).a) - s1); float w = 1.0 - smoothstep(3.0, 9.0, length(vViewPosition)); dwGr = vec2(dot(k, px), dot(k, py)) + 0.022 * w * vec2(dFdx(s2), dFdy(s2)); } dwRough = 0.30 * (0.45 - s1); }`,
  chitin: /* glsl */`{
    vec3 q = vO, an = abs(vON); vec2 u = an.x > max(an.y, an.z) ? q.zy : (an.y > an.z ? q.xz : q.xy); vec4 d = texture2D(tDetail, u * 0.24 + vSeed), e = texture2D(tDetail, u * 0.07 + 0.4); float ring = texture2D(tFibre, u.yx * vec2(0.55, 0.12) + 0.06 * d.rg).b, f = texture2D(tDetail, u * 0.9).b;
    diffuseColor.rgb *= (0.45 + 0.70 * smoothstep(0.2, 0.65, d.b)) * mix(0.55, 1.15, ring) * (0.8 + 0.4 * f); diffuseColor.rgb = mix(diffuseColor.rgb, uSandA * 0.8, 0.5 * smoothstep(0.50, 0.72, e.b)); dwHt = 0.03 * ring + 0.02 * d.b; }`,
  // the inside of a mouth (maw.js). vMw: what it is, where across, where along
  maw: /* glsl */`{ float what = vMw.x; vec3 an = abs(vON); vec2 u = an.x > max(an.y, an.z) ? vO.zy : (an.y > an.z ? vO.xz : vO.xy); vec4 d = texture2D(tDetail, u * 0.42 + vSeed), e = texture2D(tDetail, u * 0.11 + 0.4);
    if (what < 0.5) { float ring = texture2D(tFibre, u.yx * vec2(0.55, 0.12) + 0.06 * d.rg).b, f = texture2D(tDetail, u * 1.3).b; diffuseColor.rgb *= (0.50 + 0.75 * smoothstep(0.2, 0.65, d.b)) * mix(0.55, 1.20, ring) * (0.8 + 0.4 * f); diffuseColor.rgb = mix(diffuseColor.rgb, uSandA * 0.8, 0.24 * smoothstep(0.55, 0.78, e.b)); dwHt = 0.03 * ring + 0.02 * d.b; dwRough = -0.10 + 0.3 * (0.5 - ring); }
    else if (what < 1.5) { float a = vMw.y, v = vMw.z, gum = smoothstep(0.62, 0.86, abs(a)), down = smoothstep(0.02, -0.75, v), fold = v < 0.0 ? 0.5 + 0.5 * sin(v * 62.0 + d.a * 3.0) : 0.5 + 0.5 * sin((v * 10.5 + a * a * 1.7 + 0.35 * (d.a - 0.5)) * 6.2832);
      float vein = texture2D(tFibre, u * 0.30 + 0.05 * d.rg, 2.5).r, spot = smoothstep(0.60, 0.72, texture2D(tDetail, u * 0.9 + 0.3).b); fold *= 1.0 - gum;
      vec3 c = mix(vec3(0.060, 0.006, 0.012), vec3(0.260, 0.030, 0.028), 0.15 + 0.85 * fold); c = mix(c, vec3(0.215, 0.052, 0.044), gum); c = mix(c, vec3(0.045, 0.012, 0.024), 0.60 * spot * (1.0 - 0.4 * gum)); c *= mix(0.55, 1.12, smoothstep(0.10, 0.60, vein)) * (0.70 + 0.60 * d.b);
      diffuseColor.rgb *= c * mix(1.0, 0.10, down * down * (3.0 - 2.0 * down)); dwCav = mix(1.0, 0.10, down) * mix(0.45, 1.0, smoothstep(-0.05, 0.28, v)) * mix(0.62, 1.0, max(fold, gum)); dwHt = 0.055 * fold + 0.012 * d.b; dwRough = -0.30 + 0.22 * d.a; }
    else { float t = vMw.y, s = vMw.z, run = texture2D(tFibre, vec2(s * 7.0 + (vON.x + vON.z) * 0.07, t * 0.16 + s), 1.5).b, f = texture2D(tDetail, u * 1.1 + s).b; vec3 c = mix(vec3(0.150, 0.055, 0.026), vec3(0.560, 0.390, 0.190), smoothstep(0.08, 0.42, t + 0.22 * (f - 0.5))); c = mix(c, vec3(0.840, 0.740, 0.560), smoothstep(0.35, 0.95, t)); diffuseColor.rgb = c * mix(0.55, 1.08, smoothstep(0.12, 0.62, run)) * (0.86 + 0.26 * f); dwRough = -0.32 + 0.25 * (0.5 - run); dwCav = mix(0.45, 1.0, smoothstep(0.05, 0.40, t)); } }`,
  // and the skin that stretches between the jaws: thin, veined, darker where it is anchored
  mawskin: /* glsl */`{ vec2 u = vec2(vMw.x * 1.4 + vMw.z * 0.37, vMw.y * 0.9); vec4 d = texture2D(tDetail, u * 0.55), e = texture2D(tDetail, u * 1.7 + 0.3); float edge = abs(vMw.x - 0.5) * 2.0, vein = texture2D(tFibre, vec2(vMw.y * 0.55 + vMw.z * 0.3, vMw.x * 0.60) + 0.05 * d.rg).r, pull = 0.5 + 0.5 * sin((vMw.y * 7.0 + 0.8 * (d.b - 0.5)) * 6.2832);
    vec3 c = mix(vec3(0.150, 0.026, 0.022), vec3(0.070, 0.012, 0.014), smoothstep(0.55, 1.0, edge)); c = mix(c, vec3(0.070, 0.010, 0.022), 0.75 * smoothstep(0.42, 0.12, vein)); c *= 0.22 + 0.75 * pull * pull * (1.0 - 0.4 * edge) + 0.30 * e.b; diffuseColor.rgb = c; dwCav = mix(0.35, 1.0, smoothstep(0.0, 0.35, vMw.y)); dwHt = 0.030 * pull + 0.012 * vein; dwRough = -0.10 + 0.2 * e.a; }`,
  leaf: /* glsl */`{ diffuseColor.rgb *= 0.65 + 0.7 * texture2D(tDetail, vO.xz * 0.9 + vO.yy).b; diffuseColor.rgb += uSunCol * vec3(0.05, 0.06, 0.015) * pow(max(dot(normalize(vW - cameraPosition), uSunDir), 0.0), 3.0); }`,      // light comes through a leaf
  rock: /* glsl */`{
    vec3 n = normalize(vWN), rc; float rs; dwRock(vW, n, n, uRockScale, length(vViewPosition), rc, dwWorldN, dwCav, rs); diffuseColor.rgb = rc; dwHasN = 1.0; dwRockSand = rs; dwFace = smoothstep(0.0, 0.24, dot(n, uSunDir)); }`,
};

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
    const held = kind.startsWith('held');
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vW, vWN, vO, vON; varying vec2 vSeed;${held ? 'attribute vec4 _tool; varying vec4 vT;' : ''}${hands ? ' uniform float uPress;' : ''}\n${pars}`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n${vertex && vertex.normal ? vertex.normal : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n vO = position; vON = normal;${held ? ' vT = _tool;' : ''}\n${vertex && vertex.position ? vertex.position : ''}`)
      .replace('#include <project_vertex>', /* glsl */`#include <project_vertex>
        vW = mvPosition.xyz * mat3(viewMatrix) + cameraPosition;
        vWN = normalize(transformedNormal * mat3(viewMatrix));
        #ifdef USE_INSTANCING
          vSeed = fract(instanceMatrix[3].xz * vec2(0.137, 0.271));
        #else
          vSeed = fract(modelMatrix[0].xy * 0.31);
        #endif
        ${hands ? 'gl_Position.z = mix(gl_Position.z, (gl_Position.w - 0.02) * 0.08 - gl_Position.w, uPress);      /* nothing he holds is too near to be seen. With two eyes a hand has to be as far off as it looks */' : ''}`)
      .replace('#include <fog_vertex>', '');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vW, vWN, vO, vON; varying vec2 vSeed; uniform vec3 uGrain; uniform float uWear, uDust, uFoot, uRockScale;${hands ? ' uniform float uHeld;' : ''}\n${GLSL}\n${held ? 'varying vec4 vT; vec2 tX, tY; vec4 tx(sampler2D t, vec2 u, vec2 k, vec2 o) { return textureGrad(t, u * k + o, tX * k, tY * k); }\n float scratch(vec2 u) { mat2 m = mat2(9.0, -0.3, 2.6, 1.1); return smoothstep(0.24, 0.08, textureGrad(tFibre, m * u, m * tX, m * tY).b) * smoothstep(0.42, 0.60, tx(tDetail, u, vec2(2.9), vec2(0.0)).b); }' : ''}\n${kind === 'rock' ? ROCK : ''}\n vec2 dwGr = vec2(0.0); float dwHt = 0.0, dwRockSand = 0.0; vec3 dwWorldN = vec3(0.0); float dwHasN = 0.0, dwRough = 0.0, dwMetal = 1.0, dwCav = 1.0, dwSand = 0.0, dwFoot = 0.0; vec3 dwGN = vec3(0.0, 1.0, 0.0);`)
      .replace('#include <lights_pars_begin>', `#include <lights_pars_begin>`)
      .replace('#include <shadowmap_pars_fragment>', `#include <shadowmap_pars_fragment>\n${mat.isMeshBasicMaterial ? '' : DW_SUN.replace('DW_FOOT_SHADE', 's *= mix(1.0, smoothstep(-0.05, 0.22, dot(normalize(vWN), uSunDir)), dwFoot);')}`)
      .replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
        ${hands ? 'dwFace = uHeld;' : ''}
        ${k}
        ${dust > 0 && kind !== 'rock' ? /* glsl */`{ float n = texture2D(tDetail, vW.xz * 0.23).b * 0.6 + texture2D(tDetail, vW.xz * 0.06 + 0.2).b * 0.5, t = smoothstep(0.62, 0.93, vWN.y + 0.25 * (n - 0.5)) * min(1.0, uDust * 1.15) * smoothstep(0.38, 0.56, n + 0.14 * uDust);
          dwSand = t; }` : ''}
        ${kind === 'rock' ? 'dwSand = dwRockSand;' : ''}
        ${foot > 0 ? /* glsl */`{ vec4 g = dwGround(vW.xz); float n = texture2D(tDetail, vW.xz * 0.31 + vW.y * 0.2).b; float a = vW.y - g.r;
          float hi = uFoot * (0.45 + 1.1 * n), b = 1.0 - smoothstep(0.25 * hi, hi, a); b *= dwInside(vW.xz); dwFoot = b * step(-0.6, a); dwSand = max(dwSand, dwFoot); dwGN = normalize(vec3(-g.g, 1.0, -g.b));
          dwCav *= mix(0.62, 1.0, smoothstep(0.0, 0.8, a)); ${kind === 'rock' ? 'dwCav = 0.5 + 0.5 * dwCav; /* a pebble against the light is not a hole */' : ''} }` : ''}
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(uSandB, uSandA, 0.60) * (0.93 + 0.12 * texture2D(tDetail, vW.xz * 0.63).b), dwSand);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = clamp(mix(roughnessFactor + dwRough, 0.97, dwSand), 0.05, 1.0);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor *= dwMetal * (1.0 - dwSand);')
      .replace('#include <normal_fragment_maps>', /* glsl */`#include <normal_fragment_maps>
        if (dwHasN > 0.5) normal = normalize(mat3(viewMatrix) * dwWorldN);
        ${/cloth|wood|metal|hide|chitin|maw|held/.test(kind) ? /* glsl */`{ vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1), fade = 1.0 - smoothstep(${kind === 'hide' || kind === 'chitin' || kind[0] === 'm' && kind[1] === 'a' ? '30.0, 120.0' : '7.0, 32.0'}, length(vViewPosition)); vec3 g = sign(det) * ${kind === 'hide' ? '(dwGr.x * r1 + dwGr.y * r2)' : '(dFdx(dwHt) * r1 + dFdy(dwHt) * r2)'} * fade * smoothstep(0.04, 0.30, abs(dot(normal, normalize(vViewPosition)))); float m = abs(det); normal = normalize(m * normal - g * min(1.0, m * 1.2 / (length(g) + 1e-12))); }` : ''}
        if (dwSand > 0.01) normal = normalize(mix(normal, normalize(mat3(viewMatrix) * mix(vWN, dwGN, dwFoot)), max(dwSand * ${kind === 'rock' ? '0.96' : '0.7'}, dwFoot)));`)
      .replace('#include <lights_physical_fragment>', /* glsl */`#include <lights_physical_fragment>
        { vec3 nx = dFdx(normal), ny = dFdy(normal); material.roughness = min(1.0, material.roughness + min(0.55, 0.9 * sqrt(max(dot(nx, nx), dot(ny, ny))))); }      // a bump smaller than a pixel is not a mirror: no white sparks along the edges`)
      .replace('#include <lights_fragment_begin>', LIGHTS)
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n reflectedLight.indirectDiffuse *= dwCav; reflectedLight.indirectSpecular *= dwCav;' + (hands ? `\n { vec3 l = reflectedLight.directSpecular; reflectedLight.directSpecular *= 0.35 / (0.35 + max(l.r, max(l.g, l.b))); l = reflectedLight.directDiffuse; reflectedLight.directDiffuse *= 1.0 / (1.0 + max(l.r, max(l.g, l.b))); reflectedLight.indirectDiffuse *= 1.7; }      // held this close, a low sun along the stock must not blow it out` : ''))
      .replace('#include <tonemapping_fragment>', `${HAZE_FRAG}\n#include <tonemapping_fragment>`).replace('#include <fog_fragment>', '');      // the haze is light too: it comes before any grading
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
float pn2(vec2 p, vec2 per) { vec2 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  #define G2(o) dot(h2(mod(i + o, per)), f - o)
  return 1.42 * mix(mix(G2(vec2(0.0)), G2(vec2(1.0, 0.0)), u.x), mix(G2(vec2(0.0, 1.0)), G2(vec2(1.0)), u.x), u.y); }
float pf2(vec2 u, vec2 per, int oct) { float a = 0.5, s = 0.0; vec2 p = u * per; for (int i = 0; i < 6; i++) { if (i >= oct) break; s += a * pn2(p, per); p *= 2.0; per *= 2.0; a *= 0.5; } return s; }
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
  // weathering: RG = slope, B = height, A = something slow. No cracks: this goes on everything
  const detail = draw(size, /* glsl */`
    float D(vec2 u) { vec2 q = u + 0.03 * vec2(pf(u, 5.0, 3), pf(u + 0.5, 5.0, 3)); float worn = 1.0 - abs(pf(q + 0.3, 9.0, 4)) * 2.2; return 0.47 + 0.58 * pf(u, 5.0, 6) + 0.10 * worn - 0.07 * smoothstep(0.16, 0.42, pf(q + 0.7, 31.0, 2)); }
    void main() { float e = 1.5 / ${size}.0; float h = D(vUv); vec2 g = vec2(D(vUv + vec2(e, 0.0)) - h, D(vUv + vec2(0.0, e)) - h) / e;
      gl_FragColor = vec4(clamp(g / 26.0 + 0.5, 0.0, 1.0), clamp(h, 0.0, 1.0), clamp(0.5 + 1.0 * pf(vUv + 0.4, 3.0, 4), 0.0, 1.0)); }`);
  // beds of rock, nine to a tile: RG = slope across and up, B = how far it stands out, A = its colour
  const strata = draw(size, /* glsl */`
    const float N = 9.0; float edge(float i) { return i + 0.80 * h1(vec2(mod(i, N), 3.1)); }
    vec2 S(vec2 u) {
      float v = u.y * N + 0.30 * pf2(u, vec2(2.0, 1.0), 2) + 0.10 * pf2(u + 0.4, vec2(23.0, 9.0), 4), i = floor(v); if (v < edge(i)) i -= 1.0;
      float a = edge(i), b = edge(i + 1.0), t = (v - a) / (b - a), th = b - a, id = mod(i, N), r = h1(vec2(id, 8.3)), hard = step(0.36, r);
      // a hard bed is a row of blocks, each standing out by its own amount, its corners knocked off
      float n = 3.0 + floor(5.0 * h1(vec2(id, 5.7))), x = u.x * n + h1(vec2(id, 1.9)) + 0.07 * pf2(u + 0.2, vec2(17.0, 21.0), 3), c = floor(x), w0 = 0.30 * (h1(vec2(mod(c, n), id + 21.0)) - 0.5), w1 = 0.30 * (h1(vec2(mod(c + 1.0, n), id + 21.0)) - 0.5); if (fract(x) < w0) { c -= 1.0; w1 = w0; w0 = 0.30 * (h1(vec2(mod(c, n), id + 21.0)) - 0.5); } else if (fract(x) > 1.0 + w1) { c += 1.0; w0 = w1; w1 = 0.30 * (h1(vec2(mod(c + 1.0, n), id + 21.0)) - 0.5); }
      float cid = mod(c, n), l = (x - c - w0), rr = (1.0 + w1 - w0) - l, tw = th / N * 2.2, side = min(l, rr) / n, uv_ = min(t, 1.0 - t) * tw * 0.45, chip = 0.010 * pf2(u + 0.9, vec2(31.0, 37.0), 3), d = min(side, uv_) + chip;
      float body = smoothstep(-0.001, 0.0075, d) * (0.86 + 0.14 * smoothstep(0.0, 0.035, d)), out_ = 0.34 + 0.30 * h1(vec2(cid, id + 60.0)) + 0.10 * (h1(vec2(cid, id + 71.0)) - 0.5) * (l * 2.0 - 1.0);
      // a soft one is thin leaves worn back, each with an edge
      float lay = t * th * 9.0 + 0.7 * pf2(u + 0.3, vec2(9.0, 4.0), 4), lf = fract(lay), leaf = 0.05 * smoothstep(0.0, 0.16, lf) * (1.0 - 0.6 * lf) + 0.07 * h1(vec2(floor(lay), id));
      float h = mix(0.20 + leaf, 0.14 + out_ * body, hard); vec4 z = vec4(0.0);
      h += 0.16 * pf2(u + 0.6, vec2(11.0, 13.0), 6); float sc = pf2(u + 0.77, vec2(13.0, 17.0), 3); h -= 0.10 * smoothstep(0.20, 0.26, sc) * hard;      // a flake gone, with a clean edge to it
      float tone = 0.18 + 0.52 * h1(vec2(id, 13.7)) + 0.24 * (h1(vec2(cid, id + 90.0)) - 0.5) * hard + 0.10 * (h1(vec2(floor(lay), id + 3.0)) - 0.5) * (1.0 - hard) + 0.24 * pf2(u + 0.8, vec2(6.0, 11.0), 5) + 0.12 * smoothstep(0.20, 0.26, sc) * hard; return vec2(h, tone); }
    void main() { float e = 1.0 / ${size}.0; vec2 s = S(vUv); vec2 g = vec2(S(vUv + vec2(e, 0.0)).x - s.x, S(vUv + vec2(0.0, e)).x - s.x) / e;
      gl_FragColor = vec4(clamp(g / 60.0 + 0.5, 0.0, 1.0), clamp(s, 0.0, 1.0)); }`);
  // the top of a rock: thin sheets broken off one another, cracks, chips and loose pebbles. RG = slope, B = height, A = colour
  const stone = draw(Math.max(size, 1024), /* glsl */`
    vec4 near2(vec2 u, float per) { vec2 p = u * per, i = floor(p), f = fract(p); float a = 9.0, b = 9.0; vec2 id = vec2(0.0); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(float(x), float(y)), c = mod(i + o, per), r = o + 0.12 + 0.76 * vec2(h1(c + 3.1), h1(c + 9.7)) - f; float d = length(r); if (d < a) { b = a; a = d; id = c; } else if (d < b) b = d; } return vec4(a, b, id); }
    vec2 T(vec2 u) {
      vec2 q = u + 0.022 * vec2(pf(u, 6.0, 4), pf(u + 0.5, 6.0, 4)) + 0.0035 * vec2(pf(u + 0.1, 41.0, 2), pf(u + 0.7, 41.0, 2));
      float lay = 3.4 * (0.5 + 0.95 * pf(q + 0.2, 3.0, 5)), k = floor(lay), f = lay - k, h = (k + smoothstep(0.0, 0.055, f) - 0.0 + 0.10 * f) * 0.155;      // sheet on sheet, each with a crisp broken lip
      float tone = 0.30 + 0.42 * h1(vec2(k, 4.7)) + 0.20 * pf(u + 0.8, 7.0, 4);
      vec4 c = near2(q, 4.0); float cr = c.y - c.x, open = smoothstep(-0.02, 0.22, pf(u + 0.33, 3.0, 2)); float gap = (1.0 - smoothstep(0.004, 0.030, cr)) * open; tone += 0.20 * (h1(c.zw + 1.3) - 0.5); h += 0.05 * (h1(c.zw + 6.1) - 0.5) * open; h -= 0.26 * gap; tone -= 0.12 * gap;
      vec4 c2 = near2(q + 0.31, 13.0); float g2 = (1.0 - smoothstep(0.010, 0.050, c2.y - c2.x)) * smoothstep(0.06, 0.26, pf(u + 0.61, 5.0, 3)); h -= 0.09 * g2;
      h += 0.055 * pf(u, 23.0, 4) + 0.018 * pf(u + 0.5, 120.0, 2); float pit = smoothstep(0.22, 0.42, pf(u + 0.9, 37.0, 2)); h -= 0.045 * pit; tone -= 0.10 * pit;
      for (int i = 0; i < 3; i++) { float per = i == 0 ? 11.0 : i == 1 ? 26.0 : 57.0; vec4 e = near2(u + 0.004 * vec2(pf(u, 60.0, 2), pf(u + 0.4, 60.0, 2)) + 0.17 * float(i), per); float r = h1(e.zw + 21.0 + float(i)), keep = step(i == 0 ? 0.86 : i == 1 ? 0.80 : 0.66, h1(e.zw + 33.0)) * smoothstep(-0.12, 0.16, pf(floor(u * per) / per + 0.23, 4.0, 2)), R = 0.13 + 0.20 * r * r, d = e.x / R * (1.0 + 0.30 * pf(u + r, 71.0, 2));
        if (keep > 0.4 && d < 1.0) { float dome = min(1.0, 1.35 * sqrt(1.0 - d * d)); h = max(h, h * 0.55 + 0.16 + dome * (i == 0 ? 0.30 : i == 1 ? 0.17 : 0.09)); tone = mix(tone, 0.12 + 0.86 * h1(e.zw + 51.0), smoothstep(0.0, 0.35, dome)); } else if (keep > 0.4) h -= 0.05 * smoothstep(1.5, 1.0, d); }
      return vec2(h, tone); }
    void main() { float e = 1.0 / ${Math.max(size, 1024)}.0; vec2 s = T(vUv); vec2 g = vec2(T(vUv + vec2(e, 0.0)).x - s.x, T(vUv + vec2(0.0, e)).x - s.x) / e;
      gl_FragColor = vec4(clamp(g / 34.0 + 0.5, 0.0, 1.0), clamp(s, 0.0, 1.0)); }`);
  // threads: R = dried mud, 0 in the cracks, G = weave, B = the grain of wood running up the tile, A = hide, in folds and pebbles
  const fibre = draw(size, /* glsl */`
    void main() { vec2 u = vUv, q = u + 0.035 * vec2(pf(u, 6.0, 3), pf(u + 0.5, 6.0, 3));
      float mud = smoothstep(0.0, 0.11, cracks(q, 7.0)) * (0.80 + 0.20 * smoothstep(0.0, 0.10, cracks(q + 0.21, 19.0)));
      vec2 th = vUv * 40.0, id = floor(th), f = fract(th) - 0.5; float over = mod(id.x + id.y, 2.0); float weave = mix(cos(f.x * 3.14159) * (0.72 + 0.28 * cos(f.y * 3.14159)), cos(f.y * 3.14159) * (0.72 + 0.28 * cos(f.x * 3.14159)), over) + 0.25 * pf(u, 23.0, 2);
      float bend = 0.030 * pf2(u, vec2(3.0, 2.0), 2), wx = u.x + bend; float ring = 0.5 + 0.5 * sin((wx * 9.0 + 0.9 * pf2(u + 0.3, vec2(4.0, 1.0), 2)) * 6.2831853);
      float wood = 0.50 + 0.26 * (ring - 0.5) + 0.55 * pf2(vec2(wx, u.y), vec2(26.0, 2.0), 3) + 0.30 * pf2(vec2(wx, u.y) + 0.4, vec2(90.0, 3.0), 2); wood -= 0.55 * smoothstep(0.30, 0.46, pf2(vec2(wx, u.y) + 0.7, vec2(37.0, 1.0), 2));      // checks: long splits where it has dried out
      float peb = smoothstep(0.0, 0.42, cracks(q + 0.4, 15.0)), fold = 1.0 - 0.75 * smoothstep(0.12, 0.0, abs(pf2(q, vec2(3.0, 7.0), 3)));
      gl_FragColor = clamp(vec4(mud, weave, wood, (0.35 + 0.65 * peb) * fold), 0.0, 1.0); }`);
  // four dust puffs: RG = which way the surface faces, B = how thick, A = how much of it there is
  const puff = draw(512, /* glsl */`
    float P(vec2 c, float s) { float r = length(c) * 2.0; float n = pf(c * 0.5 + s, 5.0, 5); return smoothstep(1.0, 0.15, r + 0.95 * n + 0.12); }
    void main() { vec2 q = vUv * 2.0, i = floor(q), c = fract(q) - 0.5; float s = i.x * 0.37 + i.y * 0.61; float e = 0.012; float a = P(c, s);
      vec2 g = vec2(P(c + vec2(e, 0.0), s) - a, P(c + vec2(0.0, e), s) - a) / e;
      a *= smoothstep(0.5, 0.36, length(c)); gl_FragColor = vec4(clamp(0.5 - g * 0.10 + c * 0.55, 0.0, 1.0), a * a, a); }`, true);
  const rnd = new Uint8Array(256 * 256 * 4); { let s = 12345; for (let i = 0; i < rnd.length; i++) { s = (Math.imul(s, 1103515245) + 12345) >>> 0; rnd[i] = s >>> 16; } }
  const grain = new THREE.DataTexture(rnd, 256, 256); grain.wrapS = grain.wrapT = THREE.RepeatWrapping; grain.minFilter = THREE.LinearMipmapLinearFilter; grain.magFilter = THREE.LinearFilter; grain.generateMipmaps = true; grain.needsUpdate = true;
  U.tRipple.value = ripple; U.tDetail.value = detail; U.tGrain.value = grain; U.tStrata.value = strata; U.tFibre.value = fibre; U.tStone.value = stone;
  return { ripple, detail, strata, stone, fibre, puff, grain };
}

/** a wire on poles: thinner the farther off it is, and gone into the haze with everything else */
export function wireMaterial() { return new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, vertexShader: 'varying vec3 vW; void main() { vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }', fragmentShader: `varying vec3 vW;\n${GLSL}\n void main() { float L = length(vW - cameraPosition); vec4 h = dwHaze(vW); gl_FragColor = vec4(mix(vec3(0.012, 0.009, 0.008), h.rgb, h.a), 0.9 / (1.0 + L / 55.0));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` }); }
