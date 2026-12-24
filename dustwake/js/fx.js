// fx.js — everything in the air. Two pools, two draw calls:
//
//   puffs    soft cards that face the lens: dust, smoke, fire, sparks. Each is lit
//            from the sun's side by a small baked normal map, and fades where it
//            meets the ground, so it reads as a volume and not as a sticker
//            One with stretch hangs as a rope: sand pouring off something high up
//   clods    lumps of earth, stone and splinter that fly, bounce once and lie there.
//            They are drawn long along the way they are going, so they read as fast
//
// The calls at the bottom are what the rest of the game asks for: dust, burst,
// breach, column, blast, spark, splash, muzzle, ring.

import * as THREE from 'three';
import { U, GLSL } from './materials.js';
import { rnd, clamp } from './util.js';

const TAN = [0.70, 0.46, 0.25];
export function createFx({ scene, quality, puffTexture, env, land }) {
  const N = quality.puffs, g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const at = (n) => new THREE.InstancedBufferAttribute(new Float32Array(N * n), n).setUsage(THREE.DynamicDrawUsage), aP = at(4), aC = at(4), aD = at(4);
  g.setAttribute('aP', aP); g.setAttribute('aC', aC); g.setAttribute('aD', aD); g.instanceCount = 0;
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...U, tPuff: { value: puffTexture }, uAmb: { value: new THREE.Vector3() }, uSmoke: { value: 1 } }, transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: /* glsl */`attribute vec4 aP, aC, aD; varying vec2 vUv; varying vec4 vC, vD; varying vec3 vW, vX, vY;
      void main() { float c = cos(aD.x), s = sin(aD.x); vec3 X = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), Y = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
        vX = X * c + Y * s; vY = Y * c - X * s; vec2 q = position.xy; vec3 w = aP.xyz + (vX * q.x + vY * q.y * (1.0 + aD.w)) * aP.w; vW = w; vC = aC; vD = aD; vUv = (q * 0.5 + 0.5) * 0.5 + 0.5 * vec2(mod(aD.y, 2.0), floor(aD.y * 0.5)); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
    fragmentShader: /* glsl */`uniform sampler2D tPuff; uniform vec3 uAmb; uniform float uSmoke; varying vec2 vUv; varying vec4 vC, vD; varying vec3 vW, vX, vY;\n${GLSL}
      void main() { vec4 t = texture2D(tPuff, vUv); float a = t.a * vC.a, glowing = vD.z; 
        if (glowing < 0.5) { a *= smoothstep(-0.05, 0.75, vW.y - dwGround(vW.xz).r); }
        a *= smoothstep(0.35, 2.2, length(vW - cameraPosition)) * (glowing > 0.5 ? 1.0 : 1.0); if (a < 0.004) discard;
        vec3 V = normalize(cameraPosition - vW); vec2 m = t.rg * 2.0 - 1.0; vec3 n = normalize(vX * m.x + vY * m.y + V * sqrt(max(1.0 - dot(m, m), 0.05)));
        float sun = 0.5 + 0.5 * dot(n, uSunDir), back = pow(max(dot(-V, uSunDir), 0.0), 6.0) * (1.0 - 0.75 * t.b);
        vec3 c = glowing > 0.5 ? vC.rgb : vC.rgb * (uAmb + uSunCol * uSmoke * (sun * sun * 0.85 + back * 1.1)); 
        if (glowing < 0.5) { vec4 hz = dwHaze(vW); c = mix(c, hz.rgb, hz.a * (1.0 - 3.0 * glowing)); }
        gl_FragColor = vec4(c * a, glowing > 0.5 ? a * 0.15 : a); }`,
  });
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 20; scene.add(mesh);
  // position, velocity, life, sizes, colour, spin …
  const F = 20, d = new Float32Array(N * F); let live = 0;
  function puff(x, y, z, vx, vy, vz, life, s0, s1, r, gr, b, a, drag = 1.2, grav = 0, glow = 0, stretch = 0) {
    let i = live; if (i >= N) i = (Math.random() * N) | 0; else live++; i *= F;
    d[i] = x; d[i + 1] = y; d[i + 2] = z; d[i + 3] = vx; d[i + 4] = vy; d[i + 5] = vz; d[i + 6] = life; d[i + 7] = life; d[i + 8] = s0; d[i + 9] = s1; d[i + 10] = r; d[i + 11] = gr; d[i + 12] = b; d[i + 13] = a; d[i + 14] = drag; d[i + 15] = grav; d[i + 16] = glow; d[i + 17] = stretch ? rnd(0.10) : Math.random() * 6.28; d[i + 18] = stretch || glow > 0.5 ? 0 : rnd(0.8); d[i + 19] = ((Math.random() * 4) | 0) + stretch * 0.01;
  }

  // ── clods ──
  const NC = quality.clods, cg = new THREE.DodecahedronGeometry(1, 0), cp = cg.attributes.position; for (let i = 0; i < cp.count; i++) { const k = 0.75 + 0.5 * Math.abs(Math.sin(cp.getX(i) * 12.9 + cp.getY(i) * 78.2 + cp.getZ(i) * 37.7)); cp.setXYZ(i, cp.getX(i) * k, cp.getY(i) * k * 0.8, cp.getZ(i) * k); } cg.computeVertexNormals();
  const cm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 }), clods = new THREE.InstancedMesh(cg, cm, NC); clods.frustumCulled = false; clods.castShadow = quality.clodShadow; clods.receiveShadow = true; clods.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(NC * 3).fill(1), 3); scene.add(clods);
  const C = Array.from({ length: NC }, () => ({ t: 0, x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, s: 0, sx: 1, q: new THREE.Quaternion(), w: new THREE.Vector3(), rest: false, soft: 0, i: 0 })); C.forEach((c, i) => { c.i = i; }); let nextC = 0;
  const M = new THREE.Matrix4(), P = new THREE.Vector3(), S = new THREE.Vector3(), Q = new THREE.Quaternion(), col = new THREE.Color();
  for (let i = 0; i < NC; i++) clods.setMatrixAt(i, M.makeScale(0, 0, 0));
  const Yv = new THREE.Vector3(0, 1, 0), Dv = new THREE.Vector3();
  function clod(x, y, z, vx, vy, vz, s, r, gr, b, long = 1, soft = 0) { const c = C[nextC]; nextC = (nextC + 1) % NC; c.t = 5 + Math.random() * 5; c.x = x; c.y = y; c.z = z; c.vx = vx; c.vy = vy; c.vz = vz; c.s = s; c.sx = long; c.rest = false; c.soft = soft; c.w.set(rnd(9), rnd(9), rnd(9)); clods.setColorAt(c.i, col.setRGB(r, gr, b)); clods.instanceColor.needsUpdate = true; }

  const soon = [];
  const X = {
    puff, clod,
    /** a little dust kicked up */
    dust(x, y, z, n = 5, k = 1, up = 1) { for (let i = 0; i < n; i++) { const s = 0.8 + Math.random() * 0.4; puff(x + rnd(0.25 * k), y + 0.06, z + rnd(0.25 * k), rnd(1.1 * k), (0.3 + Math.random() * 1.1) * k * up, rnd(1.1 * k), 0.8 + Math.random() * 0.9, 0.14 * k, 0.85 * k, TAN[0] * s, TAN[1] * s, TAN[2] * s, 0.34, 1.8, -0.15); } },
    /** sand thrown forward off a boot or a landing */
    spray(x, y, z, dx, dz, n = 8, k = 1) { for (let i = 0; i < n; i++) puff(x, y + 0.05, z, dx * (1 + Math.random() * 2) + rnd(k), 1 + Math.random() * 2.4 * k, dz * (1 + Math.random() * 2) + rnd(k), 0.35 + Math.random() * 0.35, 0.05, 0.10 * k, TAN[0], TAN[1], TAN[2], 0.8, 0.5, 11); },
    /** a ring of sand running outward along the ground */
    ring(x, y, z, k = 1, a = 0.36) { const n = Math.round(quality.ring * Math.min(1.5, k)); for (let i = 0; i < n; i++) { const t = i / n * 6.283 + rnd(0.1), s = (6 + Math.random() * 4) * k, c = 0.8 + Math.random() * 0.35; puff(x + Math.cos(t) * k, y + 0.12, z + Math.sin(t) * k, Math.cos(t) * s, 0.4 + Math.random(), Math.sin(t) * s, 0.8 + Math.random() * 0.8, 0.35 * k, 2.1 * k, TAN[0] * c, TAN[1] * c, TAN[2] * c, a, 1.7, 0.4); } },
    /** something big hits or leaves the sand */
    burst(x, y, z, k = 1) {
      for (let i = 0; i < 22 * k * quality.fxk; i++) { const t = Math.random() * 6.283, s = 1.5 + Math.random() * 6 * k, c = 0.75 + Math.random() * 0.4; puff(x + Math.cos(t) * 0.7 * k, y + 0.2, z + Math.sin(t) * 0.7 * k, Math.cos(t) * s, 1.5 + Math.random() * 8 * k, Math.sin(t) * s, 1.1 + Math.random() * 1.5, 0.45 * k, 2.4 * k, TAN[0] * c, TAN[1] * c, TAN[2] * c, 0.52, 1.1, 5); }
      for (let i = 0; i < 9 * k * quality.fxk; i++) { const t = Math.random() * 6.283, s = 2 + Math.random() * 6; this.lump(x + Math.cos(t) * 0.5, y + 0.3, z + Math.sin(t) * 0.5, Math.cos(t) * s, 5 + Math.random() * 8 * k, Math.sin(t) * s, 0.06 + Math.random() * 0.12 * k); }
    },
    lump(x, y, z, vx, vy, vz, s) { const c = 0.55 + Math.random() * 0.40, k = 0.35 + Math.random() * 0.6, A = U.uSandA.value, B = U.uSandB.value; clod(x, y, z, vx, vy, vz, s, (B.x + (A.x - B.x) * k) * c, (B.y + (A.y - B.y) * k) * c, (B.z + (A.z - B.z) * k) * c, 1, 1); },
    /** in a moment: f is called t seconds from now, unless everything is cleared first */
    later(t, f) { soon.push({ t, f }); },
    /** the ground opens and something comes up through (x, z). First only what it throws: clods, low and fast, and a torn
     *  skirt of sand round the hole, so that the body can be seen. The dust is dustOff(), a third of a second later */
    breach(x, y, z, dx, dz, k = 1) {
      const n = 46 * quality.fxk; for (let i = 0; i < n; i++) { const t = Math.random() * 6.283, s = (2.5 + Math.random() * 6.5) * Math.sqrt(k), b = Math.random(); this.lump(x + Math.cos(t) * 1.25 * k, y + 0.2, z + Math.sin(t) * 1.25 * k, Math.cos(t) * s + dx * 2, (4 + Math.random() * 7.5) * Math.sqrt(k), Math.sin(t) * s + dz * 2, (0.04 + 0.30 * b * b * b) * k); }
      const m = 54 * quality.fxk; for (let i = 0; i < m; i++) { const t = i / m * 6.283 + rnd(0.1), up = Math.random(), s = (3.0 + 3.5 * (1 - up)) * Math.sqrt(k), c = 0.85 + Math.random() * 0.35; puff(x + Math.cos(t) * 1.7 * k, y + 0.1, z + Math.sin(t) * 1.7 * k, Math.cos(t) * s, (2.5 + up * 6.5) * Math.sqrt(k), Math.sin(t) * s, 0.6 + 0.45 * up, 0.18 * k, (0.6 + 0.6 * Math.random()) * k, TAN[0] * c, TAN[1] * c, TAN[2] * c, 0.72, 0.8, 15, 0, 0.8 + 1.6 * up); }
    },
    /** nothing hangs between the lens and this: dust that is in the way is gone in a moment */
    part(e, x, y, z, r) { const dx = x - e.x, dy = y - e.y, dz = z - e.z, L = dx * dx + dy * dy + dz * dz; for (let i = 0; i < live; i++) { const o = i * F, px = d[o] - e.x, py = d[o + 1] - e.y, pz = d[o + 2] - e.z, t = (px * dx + py * dy + pz * dz) / L; if (t < -0.1 || t > 1.15) continue; const q = Math.hypot(px - dx * t, py - dy * t, pz - dz * t); if (q < r) d[o + 13] *= 0.72; } },
    /** then the dust: low, wide, rolling outward, and not in front of the mouth */
    dustOff(x, y, z, k = 1, a = 0.42) {
      const n = Math.round(46 * quality.fxk * Math.min(1.4, k)); for (let i = 0; i < n; i++) { const t = Math.random() * 6.283, s = (4 + Math.random() * 6) * Math.sqrt(k), c = 0.82 + Math.random() * 0.34, r = (1.7 + Math.random() * 0.8) * k; puff(x + Math.cos(t) * r, y + 0.1 + Math.random() * 0.3, z + Math.sin(t) * r, Math.cos(t) * s, 0.5 + Math.random() * 1.7, Math.sin(t) * s, 1.4 + Math.random() * 2.0, 0.7 * k, (2.2 + Math.random() * 2.4) * k, TAN[0] * c, TAN[1] * c * 0.92, TAN[2] * c * 0.86, a, 1.5, 0.35); }
    },
    /** grit hopping off ground that is about to open */
    column(x, y, z, dt, k) { if (Math.random() > dt * 40 * quality.fxk) return; const t = Math.random() * 6.283, r = 2.2 * k * Math.random(); this.spray(x + Math.cos(t) * r, y, z + Math.sin(t) * r, 0, 0, 2, 1 + k); },
    /** something running under the surface: sand thrown off its shoulders, both sides, in short low arcs */
    wake(x, y, z, dx, dz, p) { for (let i = 0; i < (p > 0.6 ? 2 : 1); i++) { const s = Math.random() < 0.5 ? -1 : 1, c = 0.9 + Math.random() * 0.4, b = rnd(0.8) * p; puff(x + dz * s * 1.2 * p + dx * b, y - 0.2, z - dx * s * 1.2 * p + dz * b, dz * s * (2 + 3.4 * p) - dx * 0.5, 1.6 + Math.random() * 2.4 * p, -dx * s * (2 + 3.4 * p) - dz * 0.5, 0.5 + Math.random() * 0.4, 0.12 * p, 0.62 * p, TAN[0] * c, TAN[1] * c, TAN[2] * c, 0.42, 0.9, 11); if (Math.random() < 0.35 * quality.fxk) this.lump(x + dz * s * p, y, z - dx * s * p, dz * s * (2 + 3 * p), 2.5 + Math.random() * 3, -dx * s * (2 + 3 * p), (0.03 + Math.random() * 0.09) * p); } },
    /** the rooster tail of one a long way off: up off the ridge, and left hanging behind it */
    plume(x, y, z, vx, vz, k, a, tall = 1) { const c = (0.95 + Math.random() * 0.35) * (1.15 - 0.15 * tall), up = Math.random(), h = Math.sqrt(tall); puff(x + rnd(1.3 * k), y, z + rnd(1.3 * k), vx * 0.30 + rnd(1.6), (1.8 + 4.6 * up) * tall, vz * 0.30 + rnd(1.6), (1.1 + 1.1 * Math.random()) * h, 0.6 * k * h, (1.3 + 1.2 * Math.random()) * k * h, TAN[0] * c, TAN[1] * c * 0.95, TAN[2] * c * 0.9, 0.55 * a + 0.12 * (tall - 1), 1.1, 2.4 * tall, 0.13 * (tall - 1)); },
    /** sand running off a back in the air: a rope of it, long and thin */
    shed(x, y, z, k = 1, vx = 0, vz = 0) { const c = 0.95 + Math.random() * 0.4; puff(x + rnd(0.7 * k), y, z + rnd(0.7 * k), vx + rnd(0.4), -0.5 - Math.random() * 1.5, vz + rnd(0.4), 0.55 + Math.random() * 0.5, 0.10 * k, 0.36 * k, TAN[0] * c, TAN[1] * c, TAN[2] * c, 0.62, 0.3, 12, 0, 4 + Math.random() * 5); },
    /** dynamite, a tank */
    blast(x, y, z, k = 1) {
      for (let i = 0; i < 16 * k; i++) puff(x + rnd(0.5), y + 0.4 + Math.random(), z + rnd(0.5), rnd(7 * k), 2 + Math.random() * 7 * k, rnd(7 * k), 0.22 + Math.random() * 0.34, 0.8 * k, 2.8 * k, 14, 5.2, 1.3, 0.9, 3.4, -2, 1);
      for (let i = 0; i < 8 * k; i++) puff(x + rnd(0.8), y + 1 + Math.random(), z + rnd(0.8), rnd(3), 3 + Math.random() * 5, rnd(3), 0.5 + Math.random() * 0.5, 0.8 * k, 2.4 * k, 4.5, 1.1, 0.22, 0.8, 2.2, -3, 1);
      for (let i = 0; i < 24 * k * quality.fxk; i++) { const t = Math.random() * 6.283, s = 3 + Math.random() * 10, c = 0.6 + Math.random() * 0.5; puff(x, y + 0.3, z, Math.cos(t) * s, 4 + Math.random() * 13, Math.sin(t) * s, 1.2 + Math.random() * 1.6, 0.35, 2.6 * k, TAN[0] * c, TAN[1] * c, TAN[2] * c, 0.62, 0.9, 11); }
      for (let i = 0; i < 16 * k; i++) { const c = 0.07 + Math.random() * 0.06; puff(x + rnd(1), y + 0.8, z + rnd(1), rnd(2.4), 2.5 + Math.random() * 5, rnd(2.4), 2.4 + Math.random() * 2.4, 0.9, 4.6 * k, c * 1.1, c, c * 0.92, 0.62, 0.9, -0.7); }
      for (let i = 0; i < 26 * k * quality.fxk; i++) { const t = Math.random() * 6.283, s = 4 + Math.random() * 11; this.lump(x, y + 0.4, z, Math.cos(t) * s, 5 + Math.random() * 12, Math.sin(t) * s, 0.05 + Math.random() * 0.15); }
      for (let i = 0; i < 30 * k; i++) puff(x, y + 0.5, z, rnd(16), 3 + Math.random() * 14, rnd(16), 0.5 + Math.random() * 0.8, 0.07, 0.02, 16, 7, 2, 1, 0.9, 13, 1);
      env.burst(x, y + 1.8, z, 420 * k, 0.4); this.ring(x, y, z, 1.7 * k, 0.4);
    },
    spark(x, y, z, n = 1, k = 1) { for (let i = 0; i < n; i++) puff(x, y, z, rnd(1.8 * k), (0.6 + Math.random() * 2.2) * k, rnd(1.8 * k), 0.16 + Math.random() * 0.26, 0.045, 0.01, 15, 8, 2.6, 1, 2, 8, 1); },
    /** a bullet or a blow on something: nx.. is the way out */
    chip(x, y, z, nx, ny, nz, surface) {
      if (surface === 'metal') { for (let i = 0; i < 9; i++) puff(x, y, z, nx * 5 + rnd(4), ny * 5 + rnd(4) + 1, nz * 5 + rnd(4), 0.12 + Math.random() * 0.25, 0.035, 0.008, 16, 9, 3.4, 1, 1.4, 14, 1); return; }
      const wood = surface === 'wood', r = wood ? 0.42 : TAN[0], gr = wood ? 0.28 : TAN[1], b = wood ? 0.15 : TAN[2];
      for (let i = 0; i < 6; i++) puff(x, y, z, nx * 3 + rnd(1.4), ny * 3 + rnd(1.4) + 0.5, nz * 3 + rnd(1.4), 0.5 + Math.random() * 0.5, 0.06, 0.55, r, gr, b, 0.5, 3, 1.5);
      for (let i = 0; i < 4; i++) clod(x, y, z, nx * 4 + rnd(2), ny * 4 + rnd(2) + 1.5, nz * 4 + rnd(2), 0.018 + Math.random() * 0.03, r * 0.7, gr * 0.7, b * 0.7, wood ? 3.5 : 1);
    },
    /** boards breaking */
    splinters(x, y, z, k = 1, vx = 0, vy = 0, vz = 0) { for (let i = 0; i < 10 * k * quality.fxk; i++) { const c = 0.6 + Math.random() * 0.5; clod(x + rnd(0.7), y + rnd(0.7), z + rnd(0.7), vx * 0.5 + rnd(5), vy * 0.5 + 2 + Math.random() * 6, vz * 0.5 + rnd(5), 0.025 + Math.random() * 0.045, 0.40 * c, 0.27 * c, 0.15 * c, 5 + Math.random() * 5); } this.dust(x, y, z, 5 * k, 1.4 * k, 1); },
    /** blood of a dredger: it is orange and there is a lot of it */
    gore(x, y, z, k = 1, vx = 0, vy = 2, vz = 0) { for (let i = 0; i < 26 * k; i++) puff(x + rnd(0.5 * k), y + rnd(0.5 * k), z + rnd(0.5 * k), vx + rnd(6 * k), vy + Math.random() * 7 * k, vz + rnd(6 * k), 0.6 + Math.random() * 0.8, 0.16 * k, 0.34 * k, 0.75, 0.24, 0.03, 0.95, 0.8, 13); for (let i = 0; i < 8 * k; i++) clod(x, y, z, vx + rnd(7), vy + 3 + Math.random() * 7, vz + rnd(7), 0.08 + Math.random() * 0.2 * k, 0.34, 0.09, 0.03); },
    muzzle(x, y, z, dx, dy, dz) { for (let i = 0; i < 6; i++) puff(x + dx * 0.1 * i, y + dy * 0.1 * i, z + dz * 0.1 * i, dx * 6 + rnd(1), dy * 6 + rnd(1), dz * 6 + rnd(1), 0.05 + Math.random() * 0.04, 0.10, 0.22, 20, 10, 3.2, 0.9, 6, 0, 1); for (let i = 0; i < 4; i++) puff(x, y, z, dx * 3 + rnd(0.6), dy * 3 + 0.5, dz * 3 + rnd(0.6), 0.6 + Math.random() * 0.5, 0.07, 0.6, 0.30, 0.28, 0.26, 0.26, 3, -0.4); env.burst(x, y, z, 60, 0.07, 0xffc070); },
    get count() { return live; },
    clear() { live = 0; soon.length = 0; for (const c of C) c.t = 0; },
    update(dt, eye, storm = 0.2) {
      for (let i = soon.length - 1; i >= 0; i--) if ((soon[i].t -= dt) <= 0) soon.splice(i, 1)[0].f();
      const gust = U.uGust.value, wx = U.uWindDir.value.x * (1.4 + 3.4 * gust), wz = U.uWindDir.value.y * (1.4 + 3.4 * gust);
      // grit blowing past
      if (Math.random() < dt * 60 * (0.25 + storm) * quality.fxk) { const a = Math.random() * 6.283, r = 5 + Math.random() * 26, x = eye.x + Math.cos(a) * r - wx * 1.5, z = eye.z + Math.sin(a) * r - wz * 1.5; if (land.inside(x, z)) { const y = land.height(x, z); if (Math.random() < 0.55) puff(x, y + 0.05 + Math.random() * 0.5, z, wx * 3, 0.3, wz * 3, 1 + Math.random(), 0.35, 1.7 + 1.5 * storm, TAN[0], TAN[1], TAN[2], 0.10 + 0.10 * storm, 0.2, 0); else puff(x, y + 0.2 + Math.random() * 2.2, z, wx * 3 + rnd(1), rnd(0.5), wz * 3 + rnd(1), 1.6, 0.014, 0.014, TAN[0] * 1.6, TAN[1] * 1.6, TAN[2] * 1.6, 0.8, 0.1, 0.1); } }
      for (let n = 0; n < live; n++) {
        let i = n * F; d[i + 6] -= dt; if (d[i + 6] <= 0) { live--; if (n !== live) d.copyWithin(i, live * F, live * F + F); n--; continue; }
        const e = Math.exp(-d[i + 14] * dt), glow = d[i + 16] > 0.5; d[i + 3] = d[i + 3] * e + (glow ? 0 : wx * (1 - e)); d[i + 4] = d[i + 4] * e - d[i + 15] * dt; d[i + 5] = d[i + 5] * e + (glow ? 0 : wz * (1 - e));
        d[i] += d[i + 3] * dt; d[i + 1] += d[i + 4] * dt; d[i + 2] += d[i + 5] * dt; d[i + 17] += d[i + 18] * dt;
      }
      const A = aP.array, B = aC.array, D = aD.array;
      for (let n = 0; n < live; n++) { const i = n * F, o = n * 4, k = 1 - d[i + 6] / d[i + 7], glow = d[i + 16] > 0.5 ? 1 : 0; A[o] = d[i]; A[o + 1] = d[i + 1]; A[o + 2] = d[i + 2]; A[o + 3] = d[i + 8] + (d[i + 9] - d[i + 8]) * (1 - (1 - k) * (1 - k)); B[o] = d[i + 10]; B[o + 1] = d[i + 11]; B[o + 2] = d[i + 12]; B[o + 3] = d[i + 13] * clamp(k * (glow ? 30 : 9), 0, 1) * (1 - k) * (glow ? 1 : (1.25 - k * 0.7)); D[o] = d[i + 17]; D[o + 1] = d[i + 19] | 0; D[o + 2] = d[i + 16]; D[o + 3] = (d[i + 19] % 1) * 100 * Math.min(1, k * 5); }
      g.instanceCount = live; for (const a of [aP, aC, aD]) { a.clearUpdateRanges(); a.addUpdateRange(0, live * 4); a.needsUpdate = true; }
      let any = false;
      for (let i = 0; i < NC; i++) { const c = C[i]; if (c.t <= 0) continue; any = true; c.t -= dt; if (!c.rest) { c.vy -= (c.soft ? 27 : 17) * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; const h = land.inside(c.x, c.z) ? land.height(c.x, c.z) + c.s * 0.35 : -50; if (c.y < h) { c.y = h; if (c.soft) { c.rest = true; c.t = Math.min(c.t, 2.5 + Math.random() * 3); if (c.s > 0.16) { c.s *= 0.55; puff(c.x, h + 0.1, c.z, c.vx * 0.2, 1.2, c.vz * 0.2, 0.7, c.s * 1.2, c.s * 5, TAN[0], TAN[1], TAN[2], 0.4, 2, 1); } } else if (c.vy < -3.5) { c.vy *= -0.28; c.vx *= 0.5; c.vz *= 0.5; } else c.rest = true; } const w = c.w.length(); if (w > 0) { Q.setFromAxisAngle(P.copy(c.w).divideScalar(w), w * dt); c.q.premultiply(Q); } }
        const e = Math.hypot(c.x - eye.x, c.y - eye.y, c.z - eye.z), s = c.s * clamp(c.t * 1.5, 0, 1) * clamp((e - 1.6) * 0.20, 0, 1); /* nothing lands on the lens */ const v = c.rest || c.sx > 1 ? 0 : Math.hypot(c.vx, c.vy, c.vz); if (v > 4) { const l = 1 + Math.min(1.5, v * 0.10); Q.setFromUnitVectors(Yv, Dv.set(c.vx / v, c.vy / v, c.vz / v)); clods.setMatrixAt(i, M.compose(P.set(c.x, c.y, c.z), Q, S.set(s / Math.sqrt(l), s * l, s / Math.sqrt(l)))); } else clods.setMatrixAt(i, M.compose(P.set(c.x, c.y, c.z), c.q, S.set(s, s * c.sx, s))); if (c.t <= 0) clods.setMatrixAt(i, M.makeScale(0, 0, 0)); }
      if (any) clods.instanceMatrix.needsUpdate = true;
    },
    setLook(L) { mat.uniforms.uAmb.value.set(L.mid[0] * 0.42 + L.hor[0] * 0.10, L.mid[1] * 0.42 + L.hor[1] * 0.10, L.mid[2] * 0.42 + L.hor[2] * 0.10).multiplyScalar(L.env); mat.uniforms.uSmoke.value = L.smoke ?? 1; this.clear(); },
    dispose() { scene.remove(mesh, clods); g.dispose(); mat.dispose(); cg.dispose(); cm.dispose(); },
  };
  return X;
}
