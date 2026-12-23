// env.js — sky, sun and shade. The sky is one shader; the same sky, photographed
// once into a small cube, is what lights everything the sun does not reach.

import * as THREE from 'three';
import { SunLight } from '../vendor/three/examples/jsm/lights/SunLight.js';
import { U } from './materials.js';

const SKY = /* glsl */`
uniform vec3 zen, mid, hor, glow, disc, cloudCol, cloudShade, fogA, fogB, uSun; uniform vec2 cloud; uniform float stars, moon, uTime, uCube, storm; uniform sampler2D tDetail; varying vec3 vDir;
float h3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float cl(vec2 u) { return texture2D(tDetail, u * 0.021).b * 0.62 + texture2D(tDetail, u * 0.063 + 0.3).b * 0.30 + texture2D(tDetail, u * 0.21).b * 0.12; }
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
    c += disc * smoothstep(0.99955 - 0.0007 * moon, 0.99972 - 0.0007 * moon, s) * (1.0 - den * 0.92) * step(uCube, 0.5) * mix(1.0, 0.75 + 0.5 * texture2D(tDetail, d.xy * 9.0).b, moon); }
  // the haze the land stands in goes on up into the sky
  vec3 hz = mix(fogA, fogB, 0.75 * pow(s, 3.0) + 0.25 * pow(s, 24.0)); c = mix(c, hz, (0.90 + 0.08 * storm) * smoothstep(0.10 + 0.16 * storm, -0.01, d.y));
  if (uCube > 0.5 && d.y < 0.0) c = mix(hz * 0.8, U_GROUND, smoothstep(0.0, -0.25, d.y));
  gl_FragColor = vec4(c, 1.0);
}`;

export function createEnv({ scene, renderer, quality }) {
  const v = () => ({ value: new THREE.Vector3() });
  const u = { zen: v(), mid: v(), hor: v(), glow: v(), disc: v(), cloudCol: v(), cloudShade: v(), fogA: v(), fogB: v(), uSun: U.uSunDir, cloud: { value: new THREE.Vector2() }, stars: { value: 0 }, moon: { value: 0 }, storm: { value: 0 }, uTime: U.uTime, uCube: { value: 0 }, tDetail: U.tDetail, uGroundCol: v() };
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
  const near = { d: 1e9 };

  return {
    sun, flash, torch, lamp, dome, get look() { return look; },
    set(L) {
      look = L; for (const k of ['zen', 'mid', 'hor', 'glow', 'disc', 'cloudCol', 'cloudShade', 'fogA', 'fogB']) u[k].value.fromArray(L[k]);
      u.cloud.value.fromArray(L.cloud); u.stars.value = L.stars; u.moon.value = L.moon; u.storm.value = L.storm; u.uGroundCol.value.fromArray(L.sandA).multiplyScalar(L.sunPow * 0.17);
      U.uSunDir.value.fromArray(L.sun).normalize(); U.uSunCol.value.fromArray(L.sunCol).multiplyScalar(L.sunPow / 3); U.uFogA.value.fromArray(L.fogA); U.uFogB.value.fromArray(L.fogB); U.uFog.value.set(L.fog[0], L.fog[1], L.fog[2], 0.985);
      for (const [k, a] of [['uSandA', L.sandA], ['uSandB', L.sandB], ['uRockA', L.rockA], ['uRockB', L.rockB]]) U[k].value.fromArray(a); U.uGlint.value = L.glint;
      sun.color.setRGB(...L.sunCol); sun.intensity = L.sunPow; sun.position.copy(U.uSunDir.value).multiplyScalar(100);
      fill.color.setRGB(...L.mid); fill.groundColor.setRGB(...L.sandA); fill.intensity = 0.35 * L.env;
      u.uCube.value = 1; const rt = pm.fromScene(cubeScene, 0, 0.1, 100); u.uCube.value = 0; if (target) target.dispose(); target = rt; scene.environment = rt.texture; scene.environmentIntensity = L.env;
    },
    /** a burst of light: a blast, a muzzle */
    burst(x, y, z, power = 260, secs = 0.32, color = 0xffa24a) { flash.color.set(color); flash.position.set(x, y, z); flashPow = power; flashT = flashLen = secs; },
    /** call every frame for each lamp that is lit: the nearest gets the one real light there is for them */
    lampAt(x, y, z, color, power, eye) { const d = Math.hypot(x - eye.x, y - eye.y, z - eye.z); if (d < near.d) Object.assign(near, { d, x, y, z, color, power }); },
    get gust() { return U.uGust.value; },
    update(dt) {
      gustT += dt; U.uTime.value += dt; const g = 0.5 + 0.5 * Math.sin(gustT * 0.13) * Math.sin(gustT * 0.047 + 1.3); U.uGust.value = Math.min(1, g * (0.5 + 0.7 * look.storm)); U.uFog.value.x = look.fog[0] * (1 + 0.35 * U.uGust.value);
      if (flashT > 0) { flashT -= dt; flash.intensity = flashPow * Math.max(0, flashT / flashLen) ** 1.6; } else flash.intensity = 0;
      if (near.d < 1e8) { lamp.color.set(near.color); lamp.position.set(near.x, near.y, near.z); lamp.intensity += (near.power - lamp.intensity) * 0.3; } else lamp.intensity *= 0.8; near.d = 1e9;
    },
  };
}
