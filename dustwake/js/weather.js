// weather.js — the air, as something that happens. Gusts that come and go and cover
// your footsteps; tumbleweeds; dust devils that pick loose things up (and that the
// dredgers cannot help following, because they drum on the sand); lightning; and a
// wall of dust that can come over the horizon and arrive.
//
//   level.weather = { gusts: { every: [s, s], len: [s, s] } | null, tumble: how many,
//                     devils: { every: [s, s], x0, x1, z0, z1 }, thunder: seconds between, wall: true }
//   G.weather.front(k, secs)   bring the wall of dust to k: 0 on the horizon, 1 here
//   G.weather.cover            0..1, how much the wind hides the sound of a step

import * as THREE from 'three';
import { U, GLSL } from './materials.js';
import { clamp, smooth, rnd } from './util.js';

const between = (a) => a[0] + Math.random() * (a[1] - a[0]), TAN = [0.70, 0.46, 0.25];
export function createWeather({ G, scene, env, land, physics, sfx, quality }) {
  { const w = G.level.wind || [0.94, 0.34], l = Math.hypot(...w); U.uWindDir.value.set(w[0] / l, w[1] / l); }
  const cfg = { gusts: { every: [14, 26], len: [4.5, 7.5] }, tumble: 2, devils: null, thunder: 0, wall: false, ...(G.level.weather || {}) }, wd = U.uWindDir.value, tumbles = [], devils = [];
  let gt = cfg.gusts ? between(cfg.gusts.every) * 0.6 : 1e9, gl = 0, gk = 0, told = false, thT = cfg.thunder ? cfg.thunder * 0.5 : 1e9, rollT = 0, devT = cfg.devils ? between(cfg.devils.every) * 0.5 : 1e9, tmT = 3, front = 0, frontTo = 0, frontRate = 0.1, bolt = 0, held = 0, heldK = 1, creak = 2;
  const pending = [];

  // the wall of dust: a bent sheet across the wind, boiling
  let wall = null; if (cfg.wall) {
    const g = new THREE.CylinderGeometry(1, 1, 1, 40, 6, true, -1.35, 2.7), m = new THREE.ShaderMaterial({ uniforms: { ...U, k: { value: 0 }, size: { value: new THREE.Vector2(500, 100) }, col: { value: new THREE.Vector3() }, lit: { value: new THREE.Vector3() }, bolt: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: 'varying vec3 vW; varying vec2 vU; void main() { vU = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `varying vec3 vW; varying vec2 vU; uniform float k, bolt; uniform vec2 size; uniform vec3 col, lit;\n${GLSL}
        float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
        float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
        // round shoulders with dark creases between them: what the front of a haboob is made of
        float bil(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { float q = vn(p) * 2.0 - 1.0; s += a * sqrt(q * q + 0.012); p = mat2(1.62, 1.18, -1.18, 1.62) * p + 7.3; a *= 0.44; } return clamp(s * 1.75 - 0.08, 0.0, 1.0); }
        float field(vec2 u, float t) { vec2 w = vec2(vn(u * 0.8 + t), vn(u * 0.8 + 9.1 - t)); return bil(u * 1.15 + w * 0.9 + vec2(t * 0.6, -t * 1.5)); }
        void main() { vec2 u = vec2((vU.x - 0.5) * 2.7 * size.x, vU.y * size.y) / 46.0; float t = uTime * 0.05, n = field(u, t), up = field(u + vec2(0.10, 0.16), t);
          float big = vn(vec2(vU.x * 9.0, t * 0.6)) * 0.6 + vn(vec2(vU.x * 23.0, t)) * 0.4, top = smoothstep(1.0, 0.60, vU.y + (1.0 - n) * 0.20 + (1.0 - big) * 0.42), ends = smoothstep(0.0, 0.10, vU.x) * smoothstep(1.0, 0.90, vU.x);
          float light = clamp(0.48 + (n - up) * 1.05, 0.0, 1.0) * (0.55 + 0.45 * smoothstep(0.05, 0.6, n)); vec3 cc = mix(col * (0.92 + 0.24 * n), lit, 0.70 * light * (0.30 + 0.70 * smoothstep(0.0, 0.7, vU.y)));
          cc = mix(cc, mix(col, lit, 0.42), 0.38 + 0.30 * smoothstep(0.35, 0.0, vU.y)) + vec3(0.8, 0.9, 1.2) * bolt * n * n * 0.6;      // there are hundreds of metres of dusty air in front of it
          gl_FragColor = vec4(cc, top * ends * clamp(k * 6.0, 0.0, 1.0) * 0.985); }` });
    wall = new THREE.Mesh(g, m); wall.frustumCulled = false; wall.renderOrder = -4; scene.add(wall);
  }
  // one stroke of lightning, far off
  const bp = new Float32Array(26 * 3), bolts = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(bp, 3)), new THREE.LineBasicMaterial({ color: new THREE.Color(9, 10, 14), transparent: true, opacity: 0, fog: false, depthWrite: false, blending: THREE.AdditiveBlending })); bolts.frustumCulled = false; bolts.visible = false; bolts.renderOrder = -3; scene.add(bolts);

  function strike() {
    const a = Math.atan2(wd.x, wd.y) + Math.PI + rnd(1.0), d = 260 + Math.random() * 260, P = G.player, x = P.x + Math.sin(a) * d, z = P.z + Math.cos(a) * d; let bx = x, bz = z; const top = 150 + Math.random() * 60; for (let i = 0; i < 26; i++) { bp[i * 3] = bx; bp[i * 3 + 1] = top * (1 - i / 25); bp[i * 3 + 2] = bz; bx += rnd(9); bz += rnd(9); } bolts.geometry.attributes.position.needsUpdate = true; bolts.visible = true; bolt = 1; const wait = 0.5 + d / 340; pending.push({ t: wait, e: { d: d * 0.4, pan: rnd(0.8) }, k: 1.1 - d / 900 });
  }
  function devil(x, z, len = 22) { const a = Math.random() * 6.28; devils.push({ x, z, a, t: 0, len, vx: wd.x * 1.6, vz: wd.y * 1.6, beat: 0, snd: 0, r: 2.6 + Math.random(), h: 13 + Math.random() * 6 }); return devils[devils.length - 1]; }

  const W = {
    cfg, devils, cover: 0, get gust() { return gk; }, get storm() { return front; },
    front(k, secs = 20) { frontTo = clamp(k, 0, 1); frontRate = Math.abs(frontTo - front) / Math.max(0.1, secs); }, setFront(k) { front = frontTo = k; }, gustNow(len = 6) { gl = len; gt = 1e3; }, devil, strike, /** light up the whole sky, this bright, and keep it lit this long */ flash(secs, k = 1) { heldK = k; held = secs; },
    update(dt) {
      const P = G.player, play = G.state === 'play';
      // gusts
      if (cfg.gusts) { if (gl > 0) { gl -= dt; gk += (1 - gk) * Math.min(1, dt * 1.5); if (gl <= 0) gt = between(cfg.gusts.every); } else { gt -= dt; gk += (0 - gk) * Math.min(1, dt * 0.9); if (gt <= 0 && !G.cam.intro && !(G.level.moment && G.level.moment.on)) { gl = between(cfg.gusts.len); if (!told && play && G.worms.length && !G.level.menu && cfg.tell !== false) { told = true; G.say('DOT', cfg.tell || 'When it blows like that they cannot hear a boot on the sand. Use it.'); } } } }
      if (frontTo !== front) { const d = frontTo - front, s = Math.min(Math.abs(d), frontRate * dt); front += Math.sign(d) * s; } env.blow = Math.max(gk, 0.85 * front); env.front = front;
      let roll = 0; rollT = Math.max(0, rollT - dt); if (rollT > 0) roll = Math.min(1, rollT * 1.5); this.cover = Math.max(smooth(0.55, 0.88, U.uGust.value) * (cfg.gusts || front > 0.5 ? 1 : 0), roll);
      // thunder
      if (cfg.thunder) { thT -= dt; if (thT <= 0) { thT = cfg.thunder * (0.5 + Math.random()); strike(); } } for (let i = pending.length - 1; i >= 0; i--) { const p = pending[i]; p.t -= dt; if (p.t <= 0) { pending.splice(i, 1); sfx.thunder(p.e, p.k); rollT = 1.8; G.shake(0.10, undefined, undefined, true); } }
      if (held > 0) { held -= dt; bolt = 1; env.bolt = heldK * (G.cam.calm ? 1 : 0.88 + 0.12 * Math.sin(held * 40)); if (held <= 0) bolt = heldK; } else { bolt = Math.max(0, bolt - dt * 3.4); env.bolt = bolt > 0 ? bolt * (Math.random() < 0.3 ? 0.4 : 1) : 0; }
      // loose light things feel it
      const g = U.uGust.value, wx = wd.x * g, wz = wd.y * g; if (g > 0.3) for (const T of physics.things) { if (T.gone || T.held || T.float || T.swallowed || T.body.isFixed()) continue; const sail = T.def && T.def.sail; if (!sail && (T.mass > 16 || g < 0.7 || !T.awake || T.kind === 'rag')) continue; const k = (sail ? 13 : 2.2) * T.mass * dt; T.push(wx * k, sail ? 0.25 * k * Math.random() : 0, wz * k); }
      for (const t of G.tethers.list) for (const e of [t.A, t.B]) if (e.T && !e.T.gone && e.T.body.isDynamic() && !e.T.float) { const s = Math.sin(U.uTime.value * 1.1 + e.T.mass) * 0.5 + 0.6; e.T.push(wx * s * e.T.mass * 1.1 * dt, 0, wz * s * e.T.mass * 1.1 * dt); if (g > 0.6 && (creak -= dt) <= 0) { creak = 1.2 + Math.random() * 2.5; sfx.creak(G.ear(e.T.p), g); } }
      // tumbleweeds: a few, always coming from upwind
      if (cfg.tumble && !G.level.menu && (tmT -= dt * (0.4 + g)) <= 0) { tmT = 2.5 + Math.random() * 5; for (let i = tumbles.length - 1; i >= 0; i--) { const T = tumbles[i]; if (T.gone || Math.hypot(T.p.x - P.x, T.p.z - P.z) > 46) { if (!T.gone && !T.held && !T.float) T.remove(); if (T.gone) tumbles.splice(i, 1); } } if (tumbles.length < cfg.tumble) { const x = P.x - wd.x * 30 + rnd(22) * wd.y, z = P.z - wd.y * 30 + rnd(22) * wd.x; if (land.inside(x, z) && land.quickAt(x, z) < 0.1 && Math.abs(land.height(x, z) - P.y) < 5) { const T = G.things.spawn('tumble', x, z, { y: land.height(x, z) + 0.4, asleep: false, scale: 0.8 + Math.random() * 0.6 }); T.body.setLinvel({ x: wd.x * 4, y: 1, z: wd.y * 4 }, true); tumbles.push(T); } } }
      // dust devils
      if (cfg.devils && (devT -= dt) <= 0) { devT = between(cfg.devils.every); const d = cfg.devils; devil(d.x0 + Math.random() * (d.x1 - d.x0), d.z0 + Math.random() * (d.z1 - d.z0)); }
      for (let i = devils.length - 1; i >= 0; i--) {
        const D = devils[i]; D.t += dt; if (D.t > D.len) { devils.splice(i, 1); continue; } const k = smooth(0, 2.5, D.t) * smooth(D.len, D.len - 3, D.t); D.k = k; D.a += rnd(1.5) * dt; D.vx += (Math.sin(D.a) * 3.0 + wd.x * 1.2 - D.vx) * dt * 0.8; D.vz += (Math.cos(D.a) * 3.0 + wd.y * 1.2 - D.vz) * dt * 0.8; const nx = D.x + D.vx * dt, nz = D.z + D.vz * dt, b = cfg.devils; if (land.inside(nx, nz) && land.rockAt(nx, nz) < 0.5 && (!b || (nx > b.x0 - 6 && nx < b.x1 + 6 && nz > b.z0 - 6 && nz < b.z1 + 6))) { D.x = nx; D.z = nz; } else D.a += Math.PI * 0.6 * dt * 6;
        const gy = land.height(D.x, D.z); for (let n = 230 * dt * k * quality.fxk; Math.random() < n; n--) { const h = Math.random() ** 1.6, a = Math.random() * 6.283, r = (0.5 + 2.6 * h * h) * (0.8 + 0.4 * Math.random()), s = 4.4 - 1.6 * h, c = 0.8 + Math.random() * 0.4; G.fx.puff(D.x + Math.cos(a) * r, gy + 0.2 + h * D.h, D.z + Math.sin(a) * r, -Math.sin(a) * s + D.vx, 2.2 + 3 * h, Math.cos(a) * s + D.vz, 0.45 + 0.55 * Math.random(), 0.5 + 0.8 * h, 1.1 + 2.2 * h, TAN[0] * c * 0.8, TAN[1] * c * 0.74, TAN[2] * c * 0.68, (0.50 - 0.22 * h) * k, 0.25, -1); }
        if (Math.random() < dt * 5) land.sink(D.x, D.z, 0.8, 0.03 * k);
        for (const T of physics.things) { if (T.gone || T.held || T.float || T.swallowed || T.body.isFixed() || T.mass > 90) continue; const dx = T.p.x - D.x, dz = T.p.z - D.z, d = Math.hypot(dx, dz); if (d > 5.5 || T.p.y > gy + 9) continue; const f = (1 - d / 5.5) * k, u = 1 / (d + 0.3), li = clamp(1 - T.mass / 90, 0, 1); T.push((-dz * u * 24 - dx * u * 15) * f * T.mass * dt, (17 * 0.55 + 22 * li) * f * T.mass * dt, (dx * u * 24 - dz * u * 15) * f * T.mass * dt); }
        if (P.alive && !P.down && !P.ride) { const dx = P.x - D.x, dz = P.z - D.z, d = Math.hypot(dx, dz); if (d < 4 && P.y < gy + 4) { const f = (1 - d / 4) * k, u = 1 / (d + 0.3); P.vel.x += (-dz * u * 34 - dx * u * 10) * f * dt; P.vel.z += (dx * u * 34 - dz * u * 10) * f * dt; G.shake(0.12 * f, undefined, undefined, true); } }
        D.beat -= dt; if (D.beat <= 0) { D.beat = 0.5; if (land.rockAt(D.x, D.z) < 0.5) G.vibe(D.x, D.z, 1.7 * k, 'machine', D); } D.snd -= dt; if (D.snd <= 0) { D.snd = 0.9; sfx.whirl(G.earAt(D.x, D.z), k); }
      }
    },
    draw(dt, eye) {
      void dt; bolts.material.opacity = bolt > 0.55 ? 1 : bolt * 0.6; bolts.visible = bolt > 0.02;
      if (wall) { const k = Math.max(0.12, front), d = 520 - 470 * smooth(0, 1, front), h = 130 + 190 * smooth(0, 0.6, front); wall.visible = front < 0.995; wall.position.set(eye.x, h * 0.5 - 14, eye.z); wall.scale.set(d, h, d); wall.material.uniforms.size.value.set(d, h); wall.rotation.y = Math.atan2(-wd.x, -wd.y); const m = wall.material.uniforms, L = env.look; m.k.value = cfg.wallK === undefined ? k * smooth(0.90, 0.64, front) : cfg.wallK; m.bolt.value = env.bolt; m.col.value.set(L.fogA[0] * 0.40, L.fogA[1] * 0.36, L.fogA[2] * 0.34); m.lit.value.set(L.fogB[0] * 0.85, L.fogB[1] * 0.80, L.fogB[2] * 0.74); }
    },
    clear() { devils.length = 0; },
    dispose() { if (wall) { scene.remove(wall); wall.geometry.dispose(); wall.material.dispose(); } scene.remove(bolts); bolts.geometry.dispose(); bolts.material.dispose(); },
  };
  return W;
}
