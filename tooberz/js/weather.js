// WEATHER — walks the canyon's light down the river with the players, and brings the storm in.
// Only looks: it reads where the pack is, and the sim never hears of it.
//
//   view.storm     0..1, how much rain is falling: the audio and the HUD may read it
//   view.thunder   { n, near } n goes up by one each time thunder should be heard

import * as THREE from '../vendor/three.module.min.js';
import { daylight, won } from './daylight.js?v=58';
import { gorgeLight } from './gorge.js?v=58';

const BOX = [30, 17, 34], POCK_T = .42;
const still = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };

export class Weather {
  constructor(view) {
    this.view = view;
    view.storm = 0; view.thunder = { n: 0, near: 0 };
    this.at = null; this.flashT = 9; this.next = 5; this.rumble = -1; this.on = false;
    const N = view.phone ? 380 : 1050, seed = new Float32Array(N * 4); for (let i = 0; i < seed.length; i++) seed[i] = Math.random();
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 2, 1, 3, 2]);
    g.setAttribute('aS', new THREE.InstancedBufferAttribute(seed, 4)); g.instanceCount = N;
    this.uT = { value: 0 }; this.uAmt = { value: 0 }; this.uCol = { value: new THREE.Color() };
    // a box of rain that travels with the lens; each streak wraps inside it, so it never runs out
    this.rain = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uT: this.uT, uAmt: this.uAmt, uCol: this.uCol }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `attribute vec4 aS; varying vec2 q; varying float vA; uniform float uT, uAmt; const vec3 B = vec3(${BOX.map(v => v.toFixed(1))});
void main(){ float v = 17. + 9. * aS.w; vec3 wind = vec3(-.3, -1., .2), p = aS.xyz * B + wind * v * uT;
  p = cameraPosition + (fract((p - cameraPosition) / B) - .5) * B;
  vec4 a = viewMatrix * vec4(p, 1.), b = viewMatrix * vec4(p - wind * (.7 + .8 * aS.w), 1.);
  vec2 d = normalize(b.xy / -b.z - a.xy / -a.z + 1e-5); vec4 m = mix(a, b, position.y);
  float dist = -a.z; m.xy += vec2(-d.y, d.x) * position.x * (.008 + .0021 * dist);
  q = position.xy; vA = step(aS.y * .97 + .02, uAmt) * smoothstep(1.6, 3.5, dist) * (1. - smoothstep(12., 17., dist));
  gl_Position = vA > 0. ? projectionMatrix * m : vec4(2., 2., 2., 1.); }`,
      fragmentShader: `varying vec2 q; varying float vA; uniform vec3 uCol; void main(){ gl_FragColor = vec4(uCol, vA * (1. - q.x * q.x) * smoothstep(0., .25, q.y) * (1. - q.y * .8));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` }));
    // and behind the drops you can pick out, the ones you cannot: three curtains of it hung across the gorge
    const C = view.phone ? 2 : 3, hung = new THREE.InstancedBufferGeometry();
    hung.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3)); hung.setIndex([0, 1, 2, 1, 3, 2]);
    hung.setAttribute('aI', new THREE.InstancedBufferAttribute(Float32Array.from({ length: C }, (_, i) => C - 1 - i), 1)); hung.instanceCount = C;
    this.veil = new THREE.Mesh(hung, new THREE.ShaderMaterial({ uniforms: { uT: this.uT, uAmt: this.uAmt, uCol: this.uCol }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `attribute float aI; varying vec2 q; varying float vI, vH; void main(){ float d = 18. + 13. * aI; vI = aI; vH = position.y;
  vec3 f = -vec3(viewMatrix[0][2], 0., viewMatrix[2][2]); f = normalize(f); vec3 r = vec3(-f.z, 0., f.x), p = cameraPosition + f * d + r * position.x * d * 1.3; p.y = cameraPosition.y - d * .22 + position.y * d * 1.1;
  q = vec2(dot(p, r), p.y); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
      fragmentShader: `varying vec2 q; varying float vI, vH; uniform vec3 uCol; uniform float uT, uAmt;
float h(float n){ return fract(sin(n * 91.17 + vI * 7.3) * 4375.5); }
void main(){ float a = 0.; vec2 p = vec2(q.x - q.y * .3, q.y);
  for (int k = 0; k < 2; k++) { float w = p.x * (4.6 - 1.1 * vI) + float(k) * 17.5, i = floor(w), f = fract(w) - .5, y = p.y * .16 + uT * (2.6 + h(i)) + h(i + 3.) * 9.; a += (1. - smoothstep(.1, .34, abs(f))) * smoothstep(.35, .95, fract(y)) * step(h(i + floor(y) * 5.), .7); }
  // gusts walk along it, and it thins out toward the water: the river is what you are reading
  a *= (.55 + .45 * sin(q.x * .35 + uT * 1.3 + vI * 2.)) * smoothstep(0., .4, vH) * uAmt * uAmt; if (a < .01) discard;
  gl_FragColor = vec4(uCol, a * .3);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` }));
    // where drops land: rings that open on the moving water and are gone
    const P = this.pN = view.phone ? 48 : 150, h = new THREE.InstancedBufferGeometry();
    h.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, -1, 0, 1, 1, 0, 1], 3)); h.setIndex([0, 2, 1, 1, 2, 3]);
    this.pAt = new THREE.InstancedBufferAttribute(new Float32Array(P * 4), 4).setUsage(THREE.DynamicDrawUsage); h.setAttribute('aP', this.pAt); h.instanceCount = P;
    this.pock = new THREE.Mesh(h, new THREE.ShaderMaterial({ uniforms: { uCol: this.uCol }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
      vertexShader: 'attribute vec4 aP; varying vec2 q; varying float k; void main(){ q = position.xz; k = aP.w; gl_Position = projectionMatrix * viewMatrix * vec4(aP.xyz + position * (.06 + .34 * k), 1.); }',
      fragmentShader: `varying vec2 q; varying float k; uniform vec3 uCol; void main(){ float r = length(q); float a = smoothstep(.55, .8, r) * (1. - smoothstep(.85, 1., r)) + (1. - smoothstep(.0, .3, r)) * step(k, .3); gl_FragColor = vec4(uCol, a * (1. - k) * .9);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` }));
    for (const m of [this.veil, this.rain, this.pock]) { m.frustumCulled = false; m.visible = false; m.renderOrder = 9; view.scene.add(m); }
  }
  /** a new run: dawn again, dry */
  reset(canyon) {
    this.on = canyon; this.at = null; this.flashT = 9; this.next = 5; this.rumble = -1; this.pAt.array.fill(0);
    this.view.storm = 0; this.rain.visible = this.pock.visible = this.veil.visible = false;
    if (canyon) this.update(0, 0);
  }
  update(dt, t) {
    if (!this.on) return;
    const v = this.view, s = -v.focus.z;
    this.at = this.at === null ? s : this.at + (s - this.at) * (1 - Math.exp(-dt * 2.5));
    const L = won(daylight(this.at, v.sim.river), v.cheer, v.sim.river), storm = v.storm = Math.max(0, Math.min(1, L.rain));
    // lightning: one slow swell and a long fade, seconds apart, and never for anyone who asked for calm
    this.flashT += dt;
    if (storm > .55 && (this.next -= dt) < 0) { this.next = 9 + Math.random() * 9; this.flashT = 0; v.thunder.near = .4 + Math.random() * .6; this.rumble = .5 + 1.6 * (1 - v.thunder.near); }
    if (this.rumble > 0 && (this.rumble -= dt) <= 0) v.thunder.n++;
    const calm = !v.shakeOn || v.flashOn === false || (this.calm ??= still()), f = this.flashT, flash = this.flash = calm ? 0 : (f < .09 ? f / .09 : Math.exp(-(f - .09) * 3.4)) * (.35 + .4 * v.thunder.near) * storm;
    gorgeLight(v, L, flash, this.at);
    const K = v.skyU, put = (u, c, k = 1) => u.value.setRGB(c[0] * k, c[1] * k, c[2] * k);
    put(K.uZen, L.sky[0], 1 + flash); put(K.uMid, L.sky[1], 1 + flash); put(K.uHor, L.sky[2], 1 + flash * .6); put(K.uPuff, L.cloud, 1 + flash * 1.6); put(K.uSunC, L.sun);
    K.uPuffK.value = L.puff; K.uSunV.value.copy(v.sunDir); K.uT.value = t;
    const wet = storm > .02; this.rain.visible = this.pock.visible = this.veil.visible = wet; if (!wet) return;
    this.uT.value = t % 600; this.uAmt.value = storm;
    put(this.uCol, L.fog.map((c, i) => c * .7 + L.h1[i] * .85), 1 + flash);
    const a = this.pAt.array, R = v.sim.river, W = v.sim.water, eyes = v.panes?.lenses || [v.camera];
    for (let i = 0; i < this.pN; i++) { const j = i * 4;
      if (a[j + 3] > 0 && a[j + 3] < 1) { a[j + 3] += dt / POCK_T; continue; }
      if (Math.random() > storm) { a[j + 3] = 1; continue; }
      const z = eyes[i % eyes.length].position.z - 2.5 - Math.random() * Math.random() * 22, x = R.cx(-z) + (Math.random() * 2 - 1) * R.halfW(-z) * .95;
      a[j] = x; a[j + 1] = W.height(x, z) + .05; a[j + 2] = z; a[j + 3] = .01 + Math.random() * .5; }
    this.pAt.needsUpdate = true;
  }
}
