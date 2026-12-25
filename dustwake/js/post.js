// post.js — the picture after the scene is drawn. The scene goes into a floating
// point buffer and comes out as the frame you see:
//
//   shade      corners and contacts darken (from the depth buffer; high quality only)
//   glow       bright things bleed: five sizes of blur, added back up the chain
//   rays       that glow smeared away from the sun, where the sun is not covered
//   heat       a shimmer along the horizon, and over anything burning
//   grade      the look's shadows, highlights, saturation and contrast, then a film curve
//   danger, punch, bars, fade    what the game asks for from moment to moment
//   a soft vignette, grain, and at the very end sharpening on the low-resolution tiers

import * as THREE from 'three';

const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const LV = 5;

export function createPost(renderer, { quality }) {
  const tri = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); tri.frustumCulled = false; const quad = new THREE.Scene(); quad.add(tri); const cam = new THREE.Camera();
  const lin = { type: THREE.HalfFloatType, depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter };
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: true, samples: quality.msaa });
  rt.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); rt.depthTexture.minFilter = rt.depthTexture.magFilter = THREE.NearestFilter;
  const down = [], up = []; for (let i = 0; i < LV; i++) { down.push(new THREE.WebGLRenderTarget(4, 4, lin)); up.push(new THREE.WebGLRenderTarget(4, 4, lin)); }
  const aoA = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter }), aoB = aoA.clone();
  const mk = (uniforms, frag) => new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: `precision highp float; varying vec2 vUv;\n${frag}`, depthTest: false, depthWrite: false, toneMapped: false });
  const bright = mk({ t: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 1 } }, /* glsl */`uniform sampler2D t; uniform vec2 px; uniform float k;
    vec3 s(vec2 o) { vec3 c = min(texture2D(t, vUv + o * px).rgb, vec3(30.0)); float l = max(c.r, max(c.g, c.b)); return c * smoothstep(0.95 * k, 2.6 * k, l) / (1.0 + l * 0.12); }
    void main() { gl_FragColor = vec4((s(vec2(-1.0)) + s(vec2(1.0, -1.0)) + s(vec2(-1.0, 1.0)) + s(vec2(1.0))) * 0.25, 1.0); }`);
  const dn = mk({ t: { value: null }, px: { value: new THREE.Vector2() } }, /* glsl */`uniform sampler2D t; uniform vec2 px;
    void main() { vec3 c = texture2D(t, vUv).rgb * 0.25; c += (texture2D(t, vUv + px * vec2(-1.0, -1.0)).rgb + texture2D(t, vUv + px * vec2(1.0, -1.0)).rgb + texture2D(t, vUv + px * vec2(-1.0, 1.0)).rgb + texture2D(t, vUv + px).rgb) * 0.125; c += (texture2D(t, vUv + px * vec2(2.0, 0.0)).rgb + texture2D(t, vUv - px * vec2(2.0, 0.0)).rgb + texture2D(t, vUv + px * vec2(0.0, 2.0)).rgb + texture2D(t, vUv - px * vec2(0.0, 2.0)).rgb) * 0.0625; gl_FragColor = vec4(c, 1.0); }`);
  const upm = mk({ t: { value: null }, b: { value: null }, px: { value: new THREE.Vector2() }, w: { value: 1 } }, /* glsl */`uniform sampler2D t, b; uniform vec2 px; uniform float w;
    void main() { vec3 c = texture2D(b, vUv).rgb * 4.0; c += (texture2D(b, vUv + px * vec2(1.0, 0.0)).rgb + texture2D(b, vUv - px * vec2(1.0, 0.0)).rgb + texture2D(b, vUv + px * vec2(0.0, 1.0)).rgb + texture2D(b, vUv - px * vec2(0.0, 1.0)).rgb) * 2.0; c += texture2D(b, vUv + px).rgb + texture2D(b, vUv - px).rgb + texture2D(b, vUv + px * vec2(1.0, -1.0)).rgb + texture2D(b, vUv + px * vec2(-1.0, 1.0)).rgb; gl_FragColor = vec4(texture2D(t, vUv).rgb + c / 16.0 * w, 1.0); }`);
  const ao = mk({ tD: { value: null }, pi: { value: new THREE.Matrix4() }, pr: { value: new THREE.Matrix4() }, px: { value: new THREE.Vector2() } }, /* glsl */`uniform sampler2D tD; uniform mat4 pi, pr; uniform vec2 px;
    // this runs at half size, so its pixels fall on the corners between four: step off the corner, or which one is read is down to rounding, and the ground stripes
    vec3 P(vec2 u) { u = (floor(u / px + 0.25) + 0.5) * px; vec4 c = pi * vec4(u * 2.0 - 1.0, texture2D(tD, u).r * 2.0 - 1.0, 1.0); return c.xyz / c.w; }
    void main() { vec3 p = P(vUv); if (-p.z > 60.0) { gl_FragColor = vec4(1.0); return; }
      vec3 a = P(vUv + vec2(px.x, 0.0)), b = P(vUv - vec2(px.x, 0.0)), c = P(vUv + vec2(0.0, px.y)), d = P(vUv - vec2(0.0, px.y));
      vec3 dx = abs(a.z - p.z) < abs(b.z - p.z) ? a - p : p - b, dy = abs(c.z - p.z) < abs(d.z - p.z) ? c - p : p - d; vec3 n = normalize(cross(dx, dy));
      float R = 0.75, rot = 6.2831 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), occ = 0.0; float sc = R * pr[1][1] / -p.z * 0.5;
      for (int i = 0; i < 10; i++) { float t = (float(i) + 0.5) / 10.0, an = rot + float(i) * 2.3999632; vec2 o = vec2(cos(an), sin(an)) * sqrt(t) * min(sc, 0.16); o.x *= pr[0][0] / pr[1][1]; vec3 q = P(clamp(vUv + o, px, 1.0 - px)) - p; float l = length(q); occ += max(dot(q, n) / (l + 0.02) - 0.12, 0.0) * smoothstep(R * 1.6, R * 0.3, l); }
      gl_FragColor = vec4(vec3(clamp(1.0 - occ * 0.24, 0.0, 1.0)), 1.0); }`);
  const aoBlur = mk({ t: { value: null }, px: { value: new THREE.Vector2() } }, `uniform sampler2D t; uniform vec2 px; void main() { float s = 0.0; for (int y = -1; y <= 2; y++) for (int x = -1; x <= 2; x++) s += texture2D(t, vUv + (vec2(float(x), float(y)) - 0.5) * px).r; gl_FragColor = vec4(vec3(s / 16.0), 1.0); }`);

  const v3 = (a = 1) => ({ value: new THREE.Vector3(a, a, a) }), F = (x = 0) => ({ value: x });
  let look_ = null; const UU = { tScene: F(null), tGlow: F(null), tAO: F(null), tFar: F(null), tDepth: F(null), uTime: F(), uAspect: F(1), uSun: v3(0), uLo: v3(), uHi: v3(), uSat: F(1), uCon: F(1), uExp: F(1), uRays: F(1), uBloom: F(1), uHorizon: F(0.6), uDanger: F(), uPunch: F(), uFade: F(1), uBars: F(), uHurt: F(), uHeat: F(1), uPx: { value: new THREE.Vector2() }, uSharp: F(0) };
  const last = mk(UU, /* glsl */`
    uniform sampler2D tScene, tGlow, tAO, tFar, tDepth; uniform float uTime, uAspect, uHorizon, uDanger, uPunch, uFade, uBars, uSat, uCon, uExp, uRays, uBloom, uHurt, uHeat, uSharp; uniform vec3 uSun, uLo, uHi; uniform vec2 uPx;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    // a film curve with a long shoulder and a soft toe, worked per channel after a little crosstalk so bright colours go toward white
    vec3 film(vec3 x) { x = mat3(0.88, 0.06, 0.06, 0.07, 0.86, 0.07, 0.05, 0.08, 0.87) * x; vec3 a = x * (2.51 * x + 0.03), b = x * (2.43 * x + 0.59) + 0.14; return clamp(a / b, 0.0, 1.0); }
    vec3 at(vec2 u) { return min(texture2D(tScene, u).rgb, vec3(60.0)); }
    void main() {
      vec2 uv = vUv; float band = exp(-pow((uv.y - uHorizon) * 10.0, 2.0)) * uHeat; if (band > 0.02) band *= smoothstep(0.9968, 0.9992, texture2D(tDepth, uv).r);
      uv.x += band * 0.0018 * sin(uv.y * 190.0 + uTime * 5.0) * (0.6 + 0.4 * sin(uv.x * 23.0 + uTime * 1.7)); uv.y += band * 0.0010 * sin(uv.x * 140.0 - uTime * 4.0);
      vec2 c = uv - 0.5; vec3 col; float split = (0.0022 * uDanger + 0.006 * uPunch + 0.004 * uHurt) * dot(c, c) * 4.0;
      if (uPunch > 0.02) { col = vec3(0.0); for (int i = 0; i < 6; i++) { vec2 p = 0.5 + c * (1.0 - uPunch * 0.07 * float(i) / 5.0); col += vec3(at(p + c * split).r, at(p).g, at(p - c * split).b); } col /= 6.0; }
      else if (split > 0.0002) col = vec3(at(uv + c * split).r, at(uv).g, at(uv - c * split).b); else col = at(uv);
      if (uSharp > 0.0) { vec3 b = (at(uv + vec2(uPx.x, 0.0)) + at(uv - vec2(uPx.x, 0.0)) + at(uv + vec2(0.0, uPx.y)) + at(uv - vec2(0.0, uPx.y))) * 0.25; col = max(col + (col - b) * uSharp / (1.0 + dot(b, vec3(0.6))), 0.0); }
      float o = texture2D(tAO, uv).r; col *= mix(1.0, o, 0.9);
      vec3 glow = texture2D(tGlow, uv).rgb; col += glow * 0.085 * uBloom;
      vec3 rays = vec3(0.0); vec2 d = (uSun.xy - uv) / 16.0, q = uv + d * hash(vUv * 91.0 + fract(uTime)); float w = 1.0; for (int i = 0; i < 16; i++) { rays += texture2D(tFar, q).rgb * w; q += d; w *= 0.91; } col += rays * 0.022 * uSun.z * uRays;
      col *= uExp; float l = dot(col, vec3(0.2126, 0.7152, 0.0722)); col = mix(col * uLo, col * uHi, smoothstep(0.03, 0.75, l)); l = dot(col, vec3(0.2126, 0.7152, 0.0722)); col = max(mix(vec3(l), col, uSat), 0.0); col = 0.18 * pow(col / 0.18, vec3(uCon));
      float r = length(c * vec2(min(uAspect, 1.0) + 0.25, 1.0 / max(uAspect, 1.0) + 0.25)), vig = smoothstep(0.40, 1.05, r); col *= 1.0 - vig * (0.36 + 0.34 * uDanger);
      col = mix(col, col * vec3(1.35, 0.62, 0.50), vig * uDanger * (0.55 + 0.25 * sin(uTime * 7.0))); col = mix(col, vec3(dot(col, vec3(0.33))) * vec3(1.5, 0.35, 0.22), clamp(uHurt * (0.35 + vig), 0.0, 0.85));
      col = film(col * uFade); col = pow(col, vec3(1.0 / 2.2)) ;
      col += (hash(vUv * vec2(1171.0, 733.0) + fract(uTime) * 61.0) - 0.5) * 0.026; col *= step(uBars, vUv.y) * step(uBars, 1.0 - vUv.y);
      gl_FragColor = vec4(col, 1.0);
    }`);
  const size = new THREE.Vector2(), v = new THREE.Vector3(), white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.needsUpdate = true;
  const pass = (m, to) => { tri.material = m; renderer.setRenderTarget(to); renderer.render(quad, cam); };
  const api = {
    U: UU, rt, ao: quality.ao, levels: quality.bloom,
    /** the whole picture darker, 0 to 1, and colder with it: what a storm does before it lets go */
    dim(k) { const g = look_.grade; UU.uExp.value = g.exp * (1 - k); UU.uSat.value = g.sat * (1 - 0.45 * k); UU.uRays.value = look_.rays * (1 - k); },
    setLook(L) { look_ = L; const g = L.grade; UU.uLo.value.fromArray(g.lo); UU.uHi.value.fromArray(g.hi); UU.uSat.value = g.sat; UU.uCon.value = g.con; UU.uExp.value = g.exp; UU.uRays.value = L.rays; UU.uBloom.value = L.bloom; UU.uHeat.value = L.moon ? 0 : 1; },
    resize() {
      renderer.getDrawingBufferSize(size); rt.setSize(size.x, size.y); let w = size.x, h = size.y;
      for (let i = 0; i < LV; i++) { w = Math.max(2, w >> 1); h = Math.max(2, h >> 1); down[i].setSize(w, h); up[i].setSize(w, h); }
      aoA.setSize(Math.max(2, size.x >> 1), Math.max(2, size.y >> 1)); aoB.setSize(aoA.width, aoA.height); UU.uAspect.value = size.x / size.y; UU.uPx.value.set(1 / size.x, 1 / size.y);
    },
    render(scene, camera, dt, sunDir) {
      UU.uTime.value += dt;
      v.copy(camera.position).addScaledVector(sunDir, 1000).project(camera); const front = v.z < 1 ? 1 : 0, off = Math.max(Math.abs(v.x), Math.abs(v.y)); UU.uSun.value.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5, front * Math.max(0, 1 - Math.max(0, off - 0.8) * 1.4));
      camera.getWorldDirection(v); const py = v.y; v.y = 0; v.normalize().multiplyScalar(2000).add(camera.position).project(camera); UU.uHorizon.value = Math.abs(py) > 0.9 ? 9 : v.y * 0.5 + 0.5;
      renderer.setRenderTarget(rt); renderer.render(scene, camera);
      if (this.ao) { ao.uniforms.tD.value = rt.depthTexture; ao.uniforms.pi.value.copy(camera.projectionMatrixInverse); ao.uniforms.pr.value.copy(camera.projectionMatrix); ao.uniforms.px.value.set(1 / size.x, 1 / size.y); pass(ao, aoA); aoBlur.uniforms.t.value = aoA.texture; aoBlur.uniforms.px.value.set(1 / aoA.width, 1 / aoA.height); pass(aoBlur, aoB); UU.tAO.value = aoB.texture; } else UU.tAO.value = white;
      const n = this.levels; bright.uniforms.t.value = rt.texture; bright.uniforms.px.value.set(0.5 / size.x * 2, 0.5 / size.y * 2); pass(bright, down[0]);
      for (let i = 1; i < n; i++) { dn.uniforms.t.value = down[i - 1].texture; dn.uniforms.px.value.set(1 / down[i - 1].width, 1 / down[i - 1].height); pass(dn, down[i]); }
      let prev = down[n - 1]; for (let i = n - 2; i >= 0; i--) { upm.uniforms.t.value = down[i].texture; upm.uniforms.b.value = prev.texture; upm.uniforms.px.value.set(1 / prev.width, 1 / prev.height); upm.uniforms.w.value = 1.05; pass(upm, up[i]); prev = up[i]; }
      UU.tScene.value = rt.texture; UU.tDepth.value = rt.depthTexture; UU.tGlow.value = prev.texture; UU.tFar.value = down[Math.min(2, n - 1)].texture; pass(last, null);
    },
  };
  return api;
}
