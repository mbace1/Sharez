// fx.js — sky, sun, haze, and everything that is sand in the air: dust puffs,
// the wake a dredger throws up, blast fountains, blown grit along the ground,
// and the marks left on the surface (footprints, furrows, scorch).

import * as THREE from 'three';
import { WIND } from './sand.js';

function softDisc(stops = [[0, 1], [0.45, 0.55], [1, 0]]) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (const [k, a] of stops) grd.addColorStop(k, `rgba(255,255,255,${a})`);
  g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace;
  return t;
}

// A pool of soft points. Everything airborne is one draw call per blend mode.
class Puffs {
  constructor(n, additive, tex) {
    this.n = n; this.live = 0; this.tint = [1, 1, 1];         // what its colours are multiplied by
    this.p = new Float32Array(n * 3); this.v = new Float32Array(n * 3);
    this.life = new Float32Array(n); this.max = new Float32Array(n);
    this.s0 = new Float32Array(n); this.s1 = new Float32Array(n);
    this.col = new Float32Array(n * 4); this.a0 = new Float32Array(n);
    this.drag = new Float32Array(n); this.grav = new Float32Array(n);
    const geo = new THREE.BufferGeometry();
    this.aPos = new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.aSize = new THREE.BufferAttribute(new Float32Array(n), 1).setUsage(THREE.DynamicDrawUsage);
    this.aCol = new THREE.BufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', this.aPos); geo.setAttribute('aSize', this.aSize); geo.setAttribute('aColor', this.aCol);
    this.mat = new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uMap: { value: null }, uScale: { value: 600 } }]),
      vertexShader: /* glsl */`
        attribute float aSize; attribute vec4 aColor; uniform float uScale; varying vec4 vCol;
        #include <fog_pars_vertex>
        void main() {
          vCol = aColor;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          gl_PointSize = min(aSize * uScale / max(-mvPosition.z, 0.5), 420.0);
          #include <fog_vertex>
        }`,
      fragmentShader: /* glsl */`
        uniform sampler2D uMap; varying vec4 vCol;
        #include <fog_pars_fragment>
        void main() {
          float a = texture2D(uMap, gl_PointCoord).a * vCol.a;
          if (a < 0.004) discard;
          gl_FragColor = vec4(vCol.rgb, a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          #include <fog_fragment>
        }`,
      transparent: true, depthWrite: false, fog: true,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    this.mat.uniforms.uMap.value = tex;
    this.points = new THREE.Points(geo, this.mat);
    this.points.frustumCulled = false; this.points.renderOrder = additive ? 6 : 5;
  }
  spawn(x, y, z, vx, vy, vz, life, s0, s1, r, g, b, a, drag = 1.2, grav = 0) {
    let i = this.live;
    if (i >= this.n) i = (Math.random() * this.n) | 0; else this.live++;
    this.p[i * 3] = x; this.p[i * 3 + 1] = y; this.p[i * 3 + 2] = z;
    this.v[i * 3] = vx; this.v[i * 3 + 1] = vy; this.v[i * 3 + 2] = vz;
    this.life[i] = life; this.max[i] = life; this.s0[i] = s0; this.s1[i] = s1;
    const t = this.tint; this.col[i * 4] = r * t[0]; this.col[i * 4 + 1] = g * t[1]; this.col[i * 4 + 2] = b * t[2]; this.a0[i] = a;
    this.drag[i] = drag; this.grav[i] = grav;
  }
  update(dt, windX, windZ) {
    const { p, v, life, max } = this;
    for (let i = 0; i < this.live; i++) {
      life[i] -= dt;
      if (life[i] <= 0) {                               // swap the last live one into this slot
        const j = --this.live;
        if (j !== i) {
          for (let k = 0; k < 3; k++) { p[i * 3 + k] = p[j * 3 + k]; v[i * 3 + k] = v[j * 3 + k]; }
          for (let k = 0; k < 3; k++) this.col[i * 4 + k] = this.col[j * 4 + k];
          life[i] = life[j]; max[i] = max[j]; this.s0[i] = this.s0[j]; this.s1[i] = this.s1[j];
          this.a0[i] = this.a0[j]; this.drag[i] = this.drag[j]; this.grav[i] = this.grav[j];
        }
        i--; continue;
      }
      const d = Math.exp(-this.drag[i] * dt);
      v[i * 3] = v[i * 3] * d + windX * (1 - d); v[i * 3 + 1] = v[i * 3 + 1] * d - this.grav[i] * dt; v[i * 3 + 2] = v[i * 3 + 2] * d + windZ * (1 - d);
      p[i * 3] += v[i * 3] * dt; p[i * 3 + 1] += v[i * 3 + 1] * dt; p[i * 3 + 2] += v[i * 3 + 2] * dt;
    }
    const P = this.aPos.array, S = this.aSize.array, C = this.aCol.array;
    for (let i = 0; i < this.live; i++) {
      const k = 1 - life[i] / max[i];
      P[i * 3] = p[i * 3]; P[i * 3 + 1] = p[i * 3 + 1]; P[i * 3 + 2] = p[i * 3 + 2];
      S[i] = this.s0[i] + (this.s1[i] - this.s0[i]) * k;
      C[i * 4] = this.col[i * 4]; C[i * 4 + 1] = this.col[i * 4 + 1]; C[i * 4 + 2] = this.col[i * 4 + 2];
      C[i * 4 + 3] = this.a0[i] * Math.min(1, k * 8) * (1 - k) * (1 - k);
    }
    this.aPos.needsUpdate = this.aSize.needsUpdate = this.aCol.needsUpdate = true;
    this.points.geometry.setDrawRange(0, this.live);
  }
}

export function createFx({ scene, sand, mobile }) {
  const sunDir = new THREE.Vector3(0, 1, 0), haze = new THREE.Color();          // setLook() fills these in
  const softTexture = softDisc(), glowTexture = softDisc([[0, 1], [0.05, 0.9], [0.12, 0.34], [0.3, 0.10], [0.6, 0.025], [1, 0]]);      // a puff, and a lamp in haze
  const rnd = (a = 1) => (Math.random() - 0.5) * 2 * a;

  // ── light ──
  scene.fog = new THREE.FogExp2(0xffffff, 0.0034);
  const hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1);
  const sun = new THREE.DirectionalLight(0xffffff, 1);
  sun.castShadow = true;
  const sm = mobile ? 1024 : 2048;
  sun.shadow.mapSize.set(sm, sm);
  const sc = sun.shadow.camera;
  sc.left = -42; sc.right = 42; sc.top = 42; sc.bottom = -42; sc.near = 1; sc.far = 260;
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.06;
  const flash = new THREE.PointLight(0xffa24a, 0, 46, 1.4);
  scene.add(hemi, sun, sun.target, flash);

  // ── sky ──
  const v3 = () => ({ value: new THREE.Vector3() });
  const skyU = { uSun: { value: sunDir }, uHaze: { value: haze }, zen: v3(), mid: v3(), away: v3(), toward: v3(), cloud: v3(), halo: v3(), disc: v3(), size: { value: new THREE.Vector2() }, stars: { value: 0 } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1600, 24, 14), new THREE.ShaderMaterial({
    uniforms: skyU,
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */`
      uniform vec3 uSun, uHaze, zen, mid, away, toward, cloud, halo, disc; uniform vec2 size; uniform float stars; varying vec3 vDir;
      float hash3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
      void main() {
        vec3 d = normalize(vDir);
        float up = max(d.y, 0.0);
        vec3 c = mix(mid, zen, smoothstep(0.08, 0.75, up));
        float s = max(dot(d, uSun), 0.0);
        // a band of dust along the horizon, hot toward the sun and going rose away from it
        vec3 dustBand = mix(away, toward, pow(s, 2.0));
        c = mix(mix(uHaze, dustBand, 0.6), c, smoothstep(0.0, 0.34, up));
        // thin cloud streaks, lit from underneath
        float st = sin(d.x * 9.0 / (up + 0.25) + 2.0 * sin(d.z * 5.0)) * sin(d.z * 6.0 / (up + 0.3) + 1.7);
        c += cloud * smoothstep(0.55, 1.0, st) * smoothstep(0.05, 0.2, up) * (1.0 - smoothstep(0.25, 0.6, up));
        if (stars > 0.0) {                                       // one star in some cells of a grid wrapped round the sky
          vec3 q = d * 90.0, id = floor(q); float h = hash3(id);
          float r = length(fract(q) - 0.5 - 0.25 * vec3(sin(h * 91.0), sin(h * 57.0), sin(h * 33.0)));
          c += vec3(0.85, 0.92, 1.0) * stars * step(0.965, h) * smoothstep(0.16, 0.02, r) * (0.25 + 1.4 * fract(h * 311.0)) * smoothstep(0.04, 0.3, up) * (1.0 - pow(s, 30.0));
        }
        c += halo * (0.3 * pow(s, 6.0) + 0.6 * pow(s, 50.0)) + disc * smoothstep(size.x, size.y, s);
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    side: THREE.BackSide, depthWrite: false, fog: false,
  }));
  sky.frustumCulled = false; sky.renderOrder = -10;
  scene.add(sky);

  // ── airborne sand ──
  const dustP = new Puffs(mobile ? 900 : 1600, false, softTexture);
  const fireP = new Puffs(260, true, softTexture);
  scene.add(dustP.points, fireP.points);
  const TAN = [0.80, 0.62, 0.40], MOTE = [0.93, 0.80, 0.60];

  // blown grit: a box of motes carried along the ground with the wind
  const NM = mobile ? 110 : 190;
  const motes = [];
  for (let i = 0; i < NM; i++) motes.push({ x: rnd(30), z: rnd(30), h: 0.08 + Math.random() * 0.9, s: 0.7 + Math.random() * 0.8 });
  const moteGeo = new THREE.BufferGeometry();
  const mPos = new THREE.BufferAttribute(new Float32Array(NM * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const mSize = new THREE.BufferAttribute(new Float32Array(NM), 1), mCol = new THREE.BufferAttribute(new Float32Array(NM * 4), 4);
  for (let i = 0; i < NM; i++) { mSize.array[i] = 0.16 + Math.random() * 0.2; mCol.array.set([...MOTE, 0.16 + Math.random() * 0.2], i * 4); }
  moteGeo.setAttribute('position', mPos); moteGeo.setAttribute('aSize', mSize); moteGeo.setAttribute('aColor', mCol);
  const motePts = new THREE.Points(moteGeo, dustP.mat);
  motePts.frustumCulled = false; motePts.renderOrder = 4;
  scene.add(motePts);

  // ── marks on the surface ──
  const ND = 220;
  const decalGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const aFade = new THREE.InstancedBufferAttribute(new Float32Array(ND), 1).setUsage(THREE.DynamicDrawUsage);
  decalGeo.setAttribute('aFade', aFade);
  const decalMat = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uMap: { value: null } }]),
    vertexShader: /* glsl */`
      attribute float aFade; varying float vFade; varying vec2 vUv;
      #include <fog_pars_vertex>
      void main() {
        vFade = aFade; vUv = uv;
        vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */`
      uniform sampler2D uMap; varying float vFade; varying vec2 vUv;
      #include <fog_pars_fragment>
      void main() {
        float a = texture2D(uMap, vUv).a * vFade;
        if (a < 0.01) discard;
        gl_FragColor = vec4(vec3(0.045, 0.028, 0.014), a);
        #include <fog_fragment>
      }`,
    transparent: true, depthWrite: false, fog: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  decalMat.uniforms.uMap.value = softTexture;
  const decals = new THREE.InstancedMesh(decalGeo, decalMat, ND);
  decals.frustumCulled = false; decals.renderOrder = 2;
  const dec = [];
  for (let i = 0; i < ND; i++) dec.push({ life: 0, max: 1, a: 0, x: 0, z: 0, y: 0, sx: 1, sz: 1, rot: 0, sand: true });
  let decNext = 0;
  const dM = new THREE.Matrix4(), dQ = new THREE.Quaternion(), dP = new THREE.Vector3(), dS = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  scene.add(decals);

  let flashT = 0, flashMax = 260, gust = 0, gustT = 0, fog0 = 0.003, fog1 = 0.0013;
  const near = { d: 1e9, x: 0, y: 0, z: 0, color: 0, power: 0 }, at = new THREE.Vector3();         // the lamp nearest the camera's subject

  return {
    softTexture, glowTexture, sun, hemi, sunDir,
    /** a time of day (routes/looks.js) */
    setLook(L) {
      sunDir.set(...L.sun).normalize(); haze.set(L.haze); scene.fog.color.set(L.haze); [fog0, fog1] = L.fog;
      sun.color.set(L.sunColor); sun.intensity = L.sunPower;
      hemi.color.set(L.hemi[0]); hemi.groundColor.set(L.hemi[1]); hemi.intensity = L.hemi[2];
      for (const k of ['zen', 'mid', 'away', 'toward', 'cloud', 'halo', 'disc']) skyU[k].value.set(...L.sky[k]);
      skyU.size.value.set(...L.sky.size); skyU.stars.value = L.sky.stars;
      for (let c = 0; c < 3; c++) { dustP.tint[c] = L.air[c]; for (let i = 0; i < NM; i++) mCol.array[i * 4 + c] = MOTE[c] * L.air[c]; }
      mCol.needsUpdate = true;
      sand.uniforms.uGlint.value = L.glint;
      dustP.live = fireP.live = 0; for (const d of dec) d.life = 0;
    },
    /** call every frame for each lamp that is lit: the nearest one gets the blast light while nothing is exploding */
    lamp(x, y, z, color, power) {
      const d = Math.hypot(x - at.x, z - at.z);
      if (d < near.d) Object.assign(near, { d, x, y, z, color, power });
    },
    /** a mark on the ground: footprints, furrows, scorch */
    mark(x, y, z, sx, sz, rot, alpha, life, onSand = true) {
      const d = dec[decNext]; decNext = (decNext + 1) % ND;
      Object.assign(d, { x, y, z, sx, sz, rot, a: alpha, life, max: life, sand: onSand });
    },
    /** a puff of dust */
    dust(x, y, z, n = 6, scale = 1) {
      for (let i = 0; i < n; i++) {
        const k = 0.75 + Math.random() * 0.5;
        dustP.spawn(x + rnd(0.3 * scale), y + 0.1, z + rnd(0.3 * scale), rnd(1.3 * scale), 0.5 + Math.random() * 1.6 * scale, rnd(1.3 * scale),
          0.9 + Math.random() * 0.9, 0.5 * scale, 2.4 * scale, TAN[0] * k, TAN[1] * k, TAN[2] * k, 0.5, 1.6, -0.2);
      }
    },
    /** the spray off a dredger's back as it runs under the surface */
    wake(x, y, z, dx, dz, power) {
      const n = power > 0.6 ? 3 : 1;
      for (let i = 0; i < n; i++) {
        const side = rnd(1), k = 0.7 + Math.random() * 0.5;
        dustP.spawn(x + rnd(1.2), y + 0.2, z + rnd(1.2), -dx * 2 + -dz * side * 2.5, 1.2 + Math.random() * 3.2 * power, -dz * 2 + dx * side * 2.5,
          1.1 + Math.random() * 1.2, 0.9, 3.6 + 2 * power, TAN[0] * k, TAN[1] * k, TAN[2] * k, 0.55, 1.2, 1.5);
      }
    },
    /** a dredger breaking the surface, or anything heavy landing */
    burst(x, y, z, scale = 1) {
      for (let i = 0; i < 26 * scale; i++) {
        const a = Math.random() * 6.283, s = 2 + Math.random() * 7 * scale, k = 0.65 + Math.random() * 0.5;
        dustP.spawn(x + Math.cos(a) * 0.8, y + 0.2, z + Math.sin(a) * 0.8, Math.cos(a) * s, 2 + Math.random() * 9 * scale, Math.sin(a) * s,
          1.2 + Math.random() * 1.4, 0.8, 4.5 * scale, TAN[0] * k, TAN[1] * k, TAN[2] * k, 0.7, 1.0, 7);
      }
    },
    /** a ring of sand thrown outward along the ground: the swell before a breach, the slap after */
    shock(x, y, z, scale = 1) {
      const n = (mobile ? 22 : 40) * scale;
      for (let i = 0; i < n; i++) {
        const a = i / n * 6.283 + rnd(0.1), s = (7 + Math.random() * 4) * scale, k = 0.7 + Math.random() * 0.4;
        dustP.spawn(x + Math.cos(a) * 1.4, y + 0.15, z + Math.sin(a) * 1.4, Math.cos(a) * s, 0.5 + Math.random() * 1.2, Math.sin(a) * s,
          0.9 + Math.random() * 0.7, 1.0, 4.2 * scale, TAN[0] * k, TAN[1] * k, TAN[2] * k, 0.45, 1.6, 0.6);
      }
    },
    /** dust lifting straight off the swelling ground, taller the nearer the breach */
    column(x, y, z, dt, k) {
      if (Math.random() > dt * (mobile ? 26 : 46)) return;
      const c = 0.7 + Math.random() * 0.45;
      dustP.spawn(x + rnd(2.2), y + 0.2, z + rnd(2.2), rnd(0.8), 3 + 9 * k + Math.random() * 3, rnd(0.8),
        1.6 + Math.random() * 1.4, 1.2, 5.5 + 4 * k, TAN[0] * c, TAN[1] * c, TAN[2] * c, 0.42, 0.5, -0.4);
    },
    /** clods and stones thrown up when it breaks the surface */
    chunks(x, y, z, dir) {
      for (let i = 0; i < (mobile ? 26 : 54); i++) {
        const a = Math.random() * 6.283, s = 3 + Math.random() * 9, k = 0.22 + Math.random() * 0.2;
        dustP.spawn(x + Math.cos(a) * 1.2, y + 0.4, z + Math.sin(a) * 1.2, Math.cos(a) * s + dir.x * 5, 9 + Math.random() * 14, Math.sin(a) * s + dir.z * 5,
          1.5 + Math.random() * 1.2, 0.32 + Math.random() * 0.4, 0.2, k * 1.25, k, k * 0.8, 0.95, 0.15, 22);
      }
      flash.color.set(0xffd7a0); flash.position.set(x, y + 3, z); flash.intensity = 90; flashT = 0.32; flashMax = 90;
    },
    /** sand pouring off a dredger's back while it is in the air */
    shed(x, y, z) {
      const k = 0.75 + Math.random() * 0.35;
      dustP.spawn(x + rnd(0.9), y, z + rnd(0.9), rnd(1.2), -1 - Math.random() * 2, rnd(1.2), 0.9 + Math.random() * 0.6, 0.7, 2.6, TAN[0] * k, TAN[1] * k, TAN[2] * k, 0.5, 0.6, 9);
    },
    /** dynamite */
    blast(x, y, z) {
      for (let i = 0; i < 16; i++) fireP.spawn(x + rnd(0.6), y + 0.5 + Math.random(), z + rnd(0.6), rnd(7), 2 + Math.random() * 8, rnd(7), 0.25 + Math.random() * 0.35, 1.5, 5.5, 1.0, 0.62, 0.22, 0.9, 3, 0);
      for (let i = 0; i < 40; i++) {
        const a = Math.random() * 6.283, s = 3 + Math.random() * 11, k = 0.55 + Math.random() * 0.5;
        dustP.spawn(x, y + 0.3, z, Math.cos(a) * s, 5 + Math.random() * 15, Math.sin(a) * s, 1.4 + Math.random() * 1.6, 0.7, 5, TAN[0] * k, TAN[1] * k, TAN[2] * k, 0.8, 0.7, 12);
      }
      for (let i = 0; i < 18; i++) {
        const k = 0.16 + Math.random() * 0.12;
        dustP.spawn(x + rnd(1.2), y + 0.8, z + rnd(1.2), rnd(2.5), 2.5 + Math.random() * 4, rnd(2.5), 2.6 + Math.random() * 2, 2, 9, k, k * 0.92, k * 0.85, 0.6, 0.8, -0.5);
      }
      flash.color.set(0xffa24a); flash.position.set(x, y + 2.2, z); flash.intensity = 260; flashT = 0.32; flashMax = 260;
      this.mark(x, y + 0.03, z, 6.5, 6.5, Math.random() * 3, 0.8, 30, true);
    },
    /** the burning end of a fuse */
    spark(x, y, z) {
      fireP.spawn(x, y, z, rnd(1.6), 0.6 + Math.random() * 2, rnd(1.6), 0.18 + Math.random() * 0.2, 0.34, 0.06, 1.0, 0.86, 0.45, 1, 2, 6);
    },
    get gust() { return gust; },
    update(dt, focus, cam, pixelScale) {
      // gusts come and go; they thicken the haze and the blown grit
      gustT += dt;
      gust = 0.5 + 0.5 * Math.sin(gustT * 0.13) * Math.sin(gustT * 0.047 + 1.3);
      scene.fog.density = fog0 + fog1 * gust;
      const wx = WIND.x * (2.5 + 3 * gust), wz = WIND.z * (2.5 + 3 * gust);
      dustP.mat.uniforms.uScale.value = fireP.mat.uniforms.uScale.value = pixelScale;
      dustP.update(dt, wx, wz); fireP.update(dt, 0, 0);
      const sp = 7 + 9 * gust;
      for (let i = 0; i < NM; i++) {
        const m = motes[i];
        m.x += WIND.x * sp * m.s * dt; m.z += WIND.z * sp * m.s * dt;
        if (m.x > 30) m.x -= 60; if (m.z > 30) m.z -= 60;
        const x = focus.x + m.x, z = focus.z + m.z;
        mPos.array[i * 3] = x; mPos.array[i * 3 + 1] = sand.height(x, z) + m.h; mPos.array[i * 3 + 2] = z;
      }
      mPos.needsUpdate = true;
      // marks fade, and ride the sand as it moves under them
      for (let i = 0; i < ND; i++) {
        const d = dec[i];
        if (d.life > 0) {
          d.life -= dt;
          const y = d.sand ? sand.height(d.x, d.z) + 0.04 : d.y;
          dM.compose(dP.set(d.x, y, d.z), dQ.setFromAxisAngle(UP, d.rot), dS.set(d.sx, 1, d.sz));
          decals.setMatrixAt(i, dM);
          aFade.array[i] = d.a * Math.min(1, d.life / (d.max * 0.5));
        } else if (aFade.array[i] !== 0) { aFade.array[i] = 0; }
      }
      decals.instanceMatrix.needsUpdate = true; aFade.needsUpdate = true;
      if (flashT > 0) { flashT -= dt; flash.intensity = Math.max(0, flashMax * (flashT / 0.32) ** 2); }
      else if (near.d < 1e9) { flash.color.set(near.color); flash.position.set(near.x, near.y, near.z); flash.intensity = near.power; }
      else flash.intensity = 0;
      at.copy(focus); near.d = 1e9;
      sun.target.position.set(focus.x, focus.y, focus.z + 6);
      sun.position.copy(sun.target.position).addScaledVector(sunDir, 90);
      sky.position.copy(cam.position);
    },
  };
}
