// env.js — sky, sun and shade. The sky is one shader; the same sky, photographed
// once into a small cube, is what lights everything the sun does not reach.

import * as THREE from 'three';
import { SunLight } from '../vendor/three/examples/jsm/lights/SunLight.js';
import { U } from './materials.js';

const SKY = /* glsl */`
uniform vec3 zen, mid, hor, glow, disc, cloudCol, cloudShade, fogA, fogB, uSun; uniform vec2 cloud; uniform vec3 back; uniform float coin; uniform float stars, moon, uTime, uCube, storm, bolt, dust; uniform sampler2D tDetail; varying vec3 vDir;
float h3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float cl(vec2 u) { vec2 w = vec2(texture2D(tDetail, u * 0.03 + 0.7).a, texture2D(tDetail, u * 0.03 + 0.2).a) * 1.6; return 0.49 + (texture2D(tDetail, (u + w) * 0.021).a - 0.5) * 0.52 + (texture2D(tDetail, (u + w) * 0.058 + 0.3).a - 0.5) * 0.30 + (texture2D(tDetail, u * 0.17).a - 0.5) * 0.15 + (texture2D(tDetail, u * 0.43).a - 0.5) * 0.07; }
void main() {
  vec3 d = normalize(vDir); float up = max(d.y, 0.0), s = max(dot(d, uSun), 0.0);
  vec3 c = mix(mid, zen, smoothstep(0.06, 0.70, up)); vec3 band = mix(hor * 0.62, hor, 0.35 + 0.65 * s * s); c = mix(band, c, smoothstep(-0.02, 0.30, up));
  c += glow * (0.16 * pow(s, 5.0) + 0.42 * pow(s, 40.0) + 0.8 * pow(s, 400.0));
  if (stars > 0.0 && uCube < 0.5) { vec3 q = d * 110.0, id = floor(q); float h = h3(id), r = length(fract(q) - 0.5 - 0.25 * vec3(sin(h * 91.0), sin(h * 57.0), sin(h * 33.0)));
    float way = texture2D(tDetail, vec2(atan(d.x, d.z) * 0.5, d.y) * 0.8).a * smoothstep(0.42, 0.0, abs(dot(d, normalize(vec3(0.5, 0.45, -0.74)))));
    c += vec3(0.80, 0.88, 1.0) * stars * (step(0.955 - 0.05 * way, h) * smoothstep(0.15, 0.02, r) * (0.25 + 1.5 * fract(h * 311.0)) * (0.8 + 0.2 * sin(uTime * 3.0 + h * 900.0)) + 0.035 * way) * smoothstep(0.03, 0.30, up); }
  // clouds on a flat ceiling, lit from the sun's side
  { vec2 u = d.xz / (up + 0.14) * 3.2 + uTime * vec2(0.010, 0.004); float a = cl(u), b = cl(u + normalize(uSun.xz + 0.001) * 0.9); float e = 1.0 - cloud.x; float den = smoothstep(e - 0.02, e + 0.20, a) * smoothstep(0.03, 0.16, up);
    float lit = clamp(0.55 + (a - b) * 5.0, 0.0, 1.0); vec3 cc = mix(cloudShade, cloudCol, lit) * cloud.y + glow * pow(s, 9.0) * (1.0 - den * 0.65) * 1.5; c = mix(c, cc, den * 0.86 * (1.0 - moon * 0.35)); 
    c += disc * smoothstep(0.99955 - 0.0007 * moon - coin, 0.99972 - 0.0007 * moon - coin * 0.955, s) * (1.0 - den * 0.92) * step(uCube, 0.5) * mix(1.0, 0.75 + 0.5 * texture2D(tDetail, d.xy * 9.0).b, moon); }
  // the haze the land stands in goes on up into the sky
  vec3 hz = mix(fogA, fogB, 0.75 * pow(s, 3.0) + 0.25 * pow(s, 24.0)); c = mix(c, hz, (0.90 + 0.08 * storm) * smoothstep(0.10 + 0.16 * storm, -0.01, d.y));
  // the wall of dust is over you: it takes the sky from the horizon up, in billows, and the sun goes to a coin and then out
  if (dust > 0.0) { vec2 u = d.xz / (up + 0.35); float n = texture2D(tDetail, u * 0.10 + uTime * vec2(0.004, 0.009)).b * 0.6 + texture2D(tDetail, u * 0.31 + uTime * vec2(-0.012, 0.016)).b * 0.4; float k = smoothstep(0.0, 0.55, dust * 1.75 - up * 0.75 - n * 0.35); c = mix(c, hz * (0.66 + 0.75 * n) * (1.0 + 0.45 * up), k * (0.99 - 0.10 * pow(s, 60.0))); }
  if (uCube > 0.5) c += back * pow(max(dot(d, normalize(vec3(-uSun.x, 0.55, -uSun.z))), 0.0), 2.0);   // what the sky behind you throws on the near side of things
  if (uCube > 0.5 && d.y < 0.0) c = mix(hz * 0.8, U_GROUND, smoothstep(0.0, -0.25, d.y));
  c += vec3(0.55, 0.65, 0.95) * bolt * (0.25 + 0.75 * smoothstep(0.55, 0.0, up));
  gl_FragColor = vec4(c, 1.0);
}`;

export function createEnv({ scene, renderer, quality }) {
  const v = () => ({ value: new THREE.Vector3() });
  const u = { back: v(), coin: { value: 0 }, zen: v(), mid: v(), hor: v(), glow: v(), disc: v(), cloudCol: v(), cloudShade: v(), fogA: v(), fogB: v(), uSun: U.uSunDir, cloud: { value: new THREE.Vector2() }, stars: { value: 0 }, moon: { value: 0 }, storm: { value: 0 }, uTime: U.uTime, uCube: { value: 0 }, bolt: { value: 0 }, dust: { value: 0 }, tDetail: U.tDetail, uGroundCol: v() };
  const mat = new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
    vertexShader: 'varying vec3 vDir; void main() { vDir = mat3(modelMatrix) * position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * vDir, 1.0); gl_Position = p.xyww; }',
    fragmentShader: SKY.replace('uniform vec3 zen', 'uniform vec3 uGroundCol, zen').replace('U_GROUND', 'uGroundCol') });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 20), mat); dome.frustumCulled = false; dome.renderOrder = -10; scene.add(dome);
  const cubeScene = new THREE.Scene(), dome2 = new THREE.Mesh(dome.geometry, mat); dome2.frustumCulled = false; cubeScene.add(dome2);
  const pm = new THREE.PMREMGenerator(renderer);

  const sun = new SunLight(0xffffff, 1); sun.castShadow = true;
  sun.shadow.mapSize.set(quality.shadow, quality.shadow); sun.shadow.camera.far = quality.shadowFar; sun.shadow.camera.near = 0.5; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.035; sun.shadow.radius = quality.shadowSoft;
  U.uShadowFar.value = quality.shadowFar;
  const fill = new THREE.HemisphereLight(0xffffff, 0xffffff, 0.25);
  const flash = new THREE.PointLight(0xffa24a, 0, 50, 1.6), lamp = new THREE.PointLight(0xffa24a, 0, 34, 1.7), torch = new THREE.SpotLight(0xffe2b0, 0, 46, 0.42, 0.55, 1.35);
  scene.add(sun, fill, flash, lamp, torch, torch.target);
  let target = null, look = null, flashT = 0, flashLen = 0.3, flashPow = 0, gustT = 40;
  const lit = [], A0 = new THREE.Vector3(), B0 = new THREE.Vector3(), C0 = new THREE.Vector3(), tint = new THREE.Color();

  return {
    sun, flash, torch, lamp, dome, blow: 0, front: 0, bolt: 0, get look() { return look; },
    set(L) {
      look = L; for (const k of ['zen', 'mid', 'hor', 'glow', 'disc', 'cloudCol', 'cloudShade', 'fogA', 'fogB']) u[k].value.fromArray(L[k]);
      u.back.value.fromArray(L.back || [0, 0, 0]); u.coin.value = L.coin || 0; u.cloud.value.fromArray(L.cloud); u.stars.value = L.stars; u.moon.value = L.moon; u.storm.value = L.storm; u.uGroundCol.value.fromArray(L.sandA).multiplyScalar(L.sunPow * 0.17);
      U.uSunDir.value.fromArray(L.sun).normalize(); U.uSunCol.value.fromArray(L.sunCol).multiplyScalar(L.sunPow / 3); U.uFogA.value.fromArray(L.fogA); U.uFogB.value.fromArray(L.fogB); U.uFog.value.set(L.fog[0], L.fog[1], L.fog[2], 0.985);
      for (const [k, a] of [['uSandA', L.sandA], ['uSandB', L.sandB], ['uRockA', L.rockA], ['uRockB', L.rockB]]) U[k].value.fromArray(a); U.uGlint.value = L.glint;
      sun.color.setRGB(...L.sunCol); sun.intensity = L.sunPow; sun.position.copy(U.uSunDir.value).multiplyScalar(100);
      // sand in full sun lights whatever stands on it from below: a man, a stone, the shaded foot of a cliff
      const up = 1 + 0.42 * L.sunPow * Math.sqrt(U.uSunDir.value.y); fill.color.setRGB(...L.mid); fill.groundColor.setRGB(...L.sandA.map((c, i) => c * (0.4 + 0.6 * L.sunCol[i]) * up)); fill.intensity = 0.35 * L.env;
      u.uCube.value = 1; const rt = pm.fromScene(cubeScene, 0, 0.1, 100); u.uCube.value = 0; if (target) target.dispose(); target = rt; scene.environment = rt.texture; scene.environmentIntensity = L.env;
    },
    /** a burst of light: a blast, a muzzle */
    burst(x, y, z, power = 260, secs = 0.32, color = 0xffa24a) { flash.color.set(color); flash.position.set(x, y, z); flashPow = power; flashT = flashLen = secs; },
    /** call every frame for each lamp that is lit: the nearest gets the one real light there is for them, the next three a pool of it on the ground */
    lampAt(x, y, z, color, power, eye, far = 1) { if (lit.length < 40) lit.push({ d: far * Math.hypot(x - eye.x, y - eye.y, z - eye.z), x, y, z, color, power }); },
    dispose() { if (target) target.dispose(); target = null; scene.environment = null; pm.dispose(); dome.geometry.dispose(); mat.dispose(); },
    get gust() { return U.uGust.value; },
    update(dt) {
      gustT += dt; U.uTime.value += dt; const g = 0.5 + 0.5 * Math.sin(gustT * 0.13) * Math.sin(gustT * 0.047 + 1.3); U.uGust.value = Math.min(1, Math.max(g * (0.5 + 0.7 * look.storm) * 0.8, this.blow)); const F = this.front, F2 = F * F * (3 - 2 * F); U.uFog.value.x = look.fog[0] * (1 + 0.35 * U.uGust.value) * (1 + (look.wallFog ?? 5) * F2 * F); U.uFog.value.y = look.fog[1] * (1 - 0.75 * F2);
      if (F > 0 || this.was) { this.was = F > 0; sun.intensity = look.sunPow * (1 - 0.72 * F2); U.uSunCol.value.fromArray(look.sunCol).multiplyScalar(look.sunPow / 3 * (1 - 0.72 * F2)); const tan = look.dust || [0.40, 0.265, 0.150]; C0.fromArray(tan); U.uFogA.value.copy(A0.fromArray(look.fogA)).lerp(C0, 0.85 * F2); U.uFogB.value.copy(B0.fromArray(look.fogB)).lerp(C0.multiplyScalar(1.35), 0.80 * F2); u.fogA.value.copy(U.uFogA.value); u.fogB.value.copy(U.uFogB.value); u.storm.value = look.storm + (3.2 - look.storm) * F2; }
      u.bolt.value = this.bolt; u.dust.value = Math.max(0, (F - 0.42) / 0.58); fill.intensity = 0.35 * look.env + this.bolt * 2.2; scene.environmentIntensity = look.env * (1 - 0.30 * F2) + this.bolt * 1.2;
      if (flashT > 0) { flashT -= dt; flash.intensity = flashPow * Math.max(0, flashT / flashLen) ** 1.6; } else flash.intensity = 0;
      lit.sort((a, b) => a.d - b.d); const near = lit[0]; if (near) { lamp.color.set(near.color); lamp.position.set(near.x, near.y, near.z); lamp.intensity += (near.power - lamp.intensity) * 0.3; } else lamp.intensity *= 0.8;
      // the last of them fades as the one behind it draws level, so no pool ever blinks on
      const last = lit[4] ? lit[4].d : 1e9; for (let i = 0; i < 3; i++) { const l = lit[i + 1], p = U.uPoolP.value[i]; if (!l) { p.w = 0; continue; } p.set(l.x, l.y, l.z, Math.min(1, (last - l.d) / (0.2 * last))); const c = U.uPoolC.value[i]; tint.set(l.color); c.set(tint.r, tint.g, tint.b).multiplyScalar(l.power); } lit.length = 0;
    },
  };
}
