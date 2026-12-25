// sandlook.js — what the ground looks like: sand, ripples, wet quicksand, and the rock
// that stands in it. terrain.js says where it is; wakelook.js says what something
// moving underneath does to it.
import * as THREE from 'three';
import { U, GLSL, LIGHTS, DW_SUN, HAZE_FRAG, ROCK } from './materials.js';
import { WAKE, WAKE_PARS, WAKE_SAND } from './wakelook.js';

export function sandMaterial({ tiles }) {
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.96, metalness: 0, envMapIntensity: 0.9 });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U, WAKE);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n varying vec3 vW; varying float vRk; ${tiles ? 'attribute vec2 aTile; uniform sampler2D tGround; uniform vec4 uRect; varying vec2 vBul;\n' + WAKE_PARS + '\n vec4 dwCell(vec2 p) { ivec2 n = textureSize(tGround, 0); vec2 g = clamp((p - uRect.xy) * uRect.zw * vec2(n) - 0.5, vec2(0.0), vec2(n) - 1.001), f = fract(g); ivec2 i = ivec2(g); vec4 b = texelFetch(tGround, i + ivec2(1, 0), 0), c = texelFetch(tGround, i + ivec2(0, 1), 0); if (f.x + f.y <= 1.0) { vec4 a = texelFetch(tGround, i, 0); return a + (b - a) * f.x + (c - a) * f.y; } vec4 d = texelFetch(tGround, i + 1, 0); return d + (c - d) * (1.0 - f.x) + (b - d) * (1.0 - f.y); }' : 'attribute float aRock;'}`)
      .replace('#include <beginnormal_vertex>', tiles ? `vec2 sp = position.xz + aTile; vec4 sg = dwCell(sp); vec3 wk = dwWake(sp) * (1.0 - clamp(sg.a, 0.0, 1.0)); float bh = wk.x; vBul = wk.yz; vec3 objectNormal = normalize(vec3(-sg.g - vBul.x, 1.0, -sg.b - vBul.y));` : 'vec3 objectNormal = normal;')
      .replace('#include <begin_vertex>', tiles ? 'vec3 transformed = vec3(sp.x, sg.r + bh + position.y, sp.y); vRk = sg.a;' : 'vec3 transformed = position; vRk = aRock;')
      .replace('#include <project_vertex>', '#include <project_vertex>\n vW = transformed;')
      .replace('#include <fog_vertex>', '');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n varying vec3 vW; varying float vRk; ${tiles ? 'varying vec2 vBul;' : ''}\n${GLSL}\n${ROCK}\n${WAKE_PARS}\n vec3 sN = vec3(0.0, 1.0, 0.0); float sAO = 1.0, sRough = 0.96, sQuick = 0.0, sRockK = 0.0, sPress = 0.0;`)
      .replace('#include <shadowmap_pars_fragment>', `#include <shadowmap_pars_fragment>\n${DW_SUN}`)
      .replace('#include <color_fragment>', /* glsl */`
      {
        vec2 p = vW.xz; float camD = length(vW - cameraPosition);
        ${tiles ? 'vec4 g = dwGround(p); vec2 slope = g.gb + vBul; float kind = g.a;' : 'vec3 gn = normalize(cross(dFdx(vW), dFdy(vW))); if (gn.y < 0.0) gn = -gn; vec2 slope = -gn.xz / max(gn.y, 0.2); float kind = vRk;'} vec2 slope0 = slope;
        vec4 broad = texture2D(tDetail, p * 0.0125), mid = texture2D(tDetail, p * 0.071 + 0.3), fine = texture2D(tDetail, p * 0.63);
        kind = mix(kind, max(kind, 0.0), smoothstep(0.45, 0.8, length(${tiles ? 'g.gb' : 'slope'})));      // mud lies flat: it does not climb the wall behind it
        float steep = length(slope); vec4 stn = texture2D(tStone, p / 3.4 + 0.02 * texture2D(tDetail, p * 0.011).rg); float rock = smoothstep(0.40, 0.50 + 0.12 * smoothstep(10.0, 60.0, camD), max(max(kind, 0.0), smoothstep(0.95, 1.45, length(${tiles ? 'g.gb' : 'slope'}))) + 0.30 * (mid.b - 0.5) + 0.42 * (stn.b - 0.42) * (1.0 - smoothstep(20.0, 60.0, camD))); sQuick = smoothstep(0.35, 0.75, -kind); sRockK = rock;
        // ── sand ──
        vec2 wd = normalize(uWindDir), wp = vec2(dot(p, vec2(-wd.y, wd.x)), dot(p, wd));
        vec4 r1 = texture2D(tRipple, wp * 0.34 + 0.02 * (mid.rg - 0.5)), r2 = texture2D(tRipple, wp * 0.113 + vec2(0.3, uTime * 0.0006));
        float calm = (1.0 - smoothstep(0.35, 0.75, steep)) * (1.0 - sQuick), strong = smoothstep(0.30, 0.72, r2.a + 0.45 * (broad.a - 0.4)), near = 1.0 - smoothstep(18.0, 75.0, camD);
        vec2 rs = (r1.rg - 0.5) * 1.25 * strong * calm * near + (r2.rg - 0.5) * 0.24 * calm * (1.0 - smoothstep(60.0, 190.0, camD));
        slope += rs.x * vec2(-wd.y, wd.x) + rs.y * wd;
        slope += (texture2D(tRipple, p.yx * 0.021 + 0.4).rg - 0.5) * 0.12 * (1.0 - sQuick);
        float crest = r1.b * strong * near; { vec2 sd = uSunDir.xz * 0.055 / max(uSunDir.y, 0.20); float up = texture2D(tRipple, (wp + vec2(dot(sd, vec2(-wd.y, wd.x)), dot(sd, wd))) * 0.34 + 0.02 * (mid.rg - 0.5)).b; sAO *= 1.0 - 0.34 * smoothstep(0.04, 0.34, up - r1.b) * strong * calm * near; }
        vec3 c = mix(uSandB, uSandA, clamp(0.60 + 0.55 * (broad.b - 0.5) + 0.30 * (mid.a - 0.5) + 0.22 * (crest - 0.35), 0.0, 1.0));
        c *= 0.94 + 0.12 * fine.b; vec4 gr = texture2D(tGrain, p * 3.1); c *= 1.0 + 0.10 * (gr.r - 0.5) * (1.0 - smoothstep(3.0, 16.0, camD));
        // grit gathers in the lee
        c = mix(c, uSandB * 0.82, 0.30 * smoothstep(0.42, 0.10, crest) * strong * near * calm);
        // loose sand on the move
        float along = dot(p, wd), across = dot(p, vec2(-wd.y, wd.x)); float rib = texture2D(tDetail, vec2(across * 0.045, along * 0.006 - uTime * (0.030 + 0.03 * uGust))).b * texture2D(tDetail, vec2(across * 0.11 + 0.4, along * 0.012 - uTime * 0.055)).b;
        c = mix(c, uSandA * 1.18, smoothstep(0.30, 0.44, rib) * (0.20 + 0.45 * uGust) * (1.0 - rock) * (1.0 - sQuick));
        ${tiles ? /* glsl */`
        // ── prints ──
        { vec2 q = p - uPrint.xy; float in_ = (1.0 - smoothstep(uPrint.z * 0.36, uPrint.z * 0.47, max(abs(q.x), abs(q.y)))) * uPrint.w;
          if (in_ > 0.01) { vec2 u = p / uPrint.z; float e = 0.030 / uPrint.z; vec2 a = texture2D(tPrint, u).rg, b = texture2D(tPrint, u + vec2(e, 0.0)).rg, d = texture2D(tPrint, u + vec2(0.0, e)).rg;
            float ha = a.g * 0.55 - a.r, hb = b.g * 0.55 - b.r, hd = d.g * 0.55 - d.r; slope += vec2(hb - ha, hd - ha) * 4.6 * in_ * (1.0 - rock); sPress = a.r * in_ * (1.0 - rock); sAO *= 1.0 - 0.42 * sPress; c = mix(c, uSandB * 0.95, 0.42 * sPress); } }` : ''}
        // ── quicksand: a black wet eye that turns, with the sky in it and a dry cracked rim ──
        if (kind < -0.02) {
          float edge = -kind + 0.10 * (mid.b - 0.5) + 0.05 * (fine.b - 0.5); sQuick = smoothstep(0.34, 0.50, edge); float rim = smoothstep(0.05, 0.22, edge) * (1.0 - sQuick);
          float mud = texture2D(tFibre, p * 0.21).r; c = mix(c, mix(uSandB * 0.55, uSandA * 1.12, mud * smoothstep(0.50, 0.18, edge)), rim); sAO *= mix(1.0, 0.55 + 0.45 * mud, rim); slope += (texture2D(tFibre, p * 0.21 + vec2(0.004, 0.0)).r - mud) * vec2(-2.4, 1.6) * rim * near;
          vec2 tw = 0.06 * vec2(sin(uTime * 0.23 + p.y * 0.31), cos(uTime * 0.19 + p.x * 0.27)); vec4 s1 = texture2D(tDetail, p * 0.045 + tw), s2 = texture2D(tDetail, p * 0.13 - tw * 1.7 + 0.4 * s1.rg);
          float skin = smoothstep(0.50, 0.62, s1.b * 0.5 + s2.b * 0.5); c = mix(c, uSandB * mix(0.07, 0.30, skin), sQuick); slope = mix(slope, (s1.rg - 0.5) * 0.10 + (s2.rg - 0.5) * 0.14, sQuick);
          // now and then something lets go of a breath down there
          vec2 bc = floor(p / 1.7), bf = fract(p / 1.7) - 0.5; vec4 br = texture2D(tGrain, (bc + 0.5) / 256.0); float bt = fract(uTime * (0.10 + 0.10 * br.r) + br.g), bd = length(bf - 0.5 * (br.ba - 0.5)), bR = 0.16 * smoothstep(0.0, 0.7, bt) * (0.5 + br.r), up_ = step(bt, 0.72) * step(0.45, br.g);
          float dome = up_ * smoothstep(bR, bR * 0.55, bd), wave = (1.0 - up_) * step(0.45, br.g) * smoothstep(0.07, 0.0, abs(bd - (bt - 0.70) * 1.6)) * smoothstep(1.0, 0.72, bt);
          slope += normalize(bf + 1e-4) * (dome * 1.5 * bd / max(bR, 0.02) + wave * 0.5) * sQuick; c = mix(c, uSandB * 0.55, (dome * 0.5 + wave * 0.5) * sQuick);
          sRough = mix(sRough, mix(0.16, 0.42, skin), sQuick); sRockK *= 1.0 - sQuick; rock *= 1.0 - sQuick;
        }
        ${tiles ? WAKE_SAND : ''}
        sN = normalize(vec3(-slope.x, 1.0, -slope.y));
        // ── rock ──
        if (rock > 0.01) {
          vec3 n0 = normalize(vec3(-slope0.x, 1.0, -slope0.y)), nf = normalize(cross(dFdx(vW), dFdy(vW))); if (nf.y < 0.0) nf = -nf;      // on a lip, go by the face itself or the picture smears down it
          vec3 rc, rN; float rcav, rs; dwRock(vW, n0, normalize(mix(n0, nf, smoothstep(0.5, 1.4, steep))), 1.0, camD, rc, rN, rcav, rs);
          c = mix(c, mix(rc, mix(uSandB, uSandA, 0.6) * (0.94 + 0.12 * fine.b), rs), rock); sN = normalize(mix(sN, normalize(mix(rN, sN, rs)), rock)); sAO *= mix(1.0, mix(rcav, 1.0, rs), rock); vec3 no = dot(nf, cameraPosition - vW) < 0.0 ? -nf : nf; dwFace = mix(1.0, smoothstep(0.0, 0.24, dot(n0, uSunDir)) * smoothstep(-0.22, 0.04, dot(no, uSunDir)), rock);      // a face turned from the sun is dark, whatever the ledge above it says: this was the white crack down every joint
        }
        vec3 bk = texture2D(tBake, (p - uRect.xy) * uRect.zw).rgb; sAO *= mix(1.0, 0.30 + 0.70 * bk.g, dwInside(p));
        diffuseColor.rgb = c;
      }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = sRough;')
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(mat3(viewMatrix) * sN); vec3 nonPerturbedNormal = normal;')
      .replace('#include <lights_fragment_begin>', LIGHTS)
      .replace('#include <aomap_fragment>', /* glsl */`
        reflectedLight.indirectDiffuse *= sAO; reflectedLight.indirectSpecular *= sAO * mix(0.35, 0.75, sQuick);
        { // grains that happen to face you flash; and sand looks brighter edge-on toward the sun
          vec3 V = normalize(cameraPosition - vW); float camD = length(cameraPosition - vW), lit = clamp(dot(reflectedLight.directDiffuse, vec3(0.6)), 0.0, 1.0);
          vec3 gk = texture2D(tGrain, vW.xz * 1.9).rgb * 2.0 - 1.0; float s = max(dot(normalize(sN * 0.55 + gk), normalize(V + uSunDir)), 0.0);
          float spark = smoothstep(0.985, 1.0, s) * step(0.80, texture2D(tGrain, vW.xz * 0.83 + 0.21).a) * (1.0 - smoothstep(3.0, 17.0, camD)) * (1.0 - sRockK) * (1.0 - sQuick);
          reflectedLight.directSpecular += uSunCol * spark * uGlint * 2.6 * lit;
          float graze = pow(1.0 - max(dot(sN, V), 0.0), 5.0) * pow(max(dot(-V, uSunDir), 0.0), 2.0); reflectedLight.directSpecular += uSunCol * uSandA * graze * 0.30 * lit * (1.0 - sRockK);
        }`)
      .replace('#include <tonemapping_fragment>', `${HAZE_FRAG}\n#include <tonemapping_fragment>`).replace('#include <fog_fragment>', '');
  };
  mat.customProgramCacheKey = () => 'dwsand' + tiles;
  return mat;
}
