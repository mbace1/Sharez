// birds.js — crows on the wires and on the sand, and vultures a long way up. The crows
// are worth watching: they feel a dredger before you do, and leave.
import * as THREE from 'three';
import { U, GLSL } from './materials.js';
import { rnd, clamp } from './util.js';

export function createBirds({ G, scene, land, sfx }) {
  const MAX = 72, g = new THREE.InstancedBufferGeometry(), v = [], f = [], tri = (a, b, c, w) => { for (const p of [a, b, c]) { v.push(...p); f.push(w * Math.min(1, Math.abs(p[0]) * 1.4)); } };
  // body, head and tail, then two wings of two panels each; x is the span
  for (const s of [1, -1]) { tri([0, 0.05, 0.12], [0.07 * s, 0, 0], [0, 0.02, -0.26], 0); tri([0, -0.06, 0.02], [0.07 * s, 0, 0], [0, 0.0, 0.16], 0); tri([0, 0.05, 0.12], [0.035 * s, 0.05, 0.20], [0, 0.04, 0.32], 0); tri([0, 0.02, -0.18], [0.09 * s, 0.01, -0.40], [0, 0.01, -0.36], 0); tri([0.04 * s, 0.02, 0.10], [0.38 * s, 0.02, 0.12], [0.04 * s, 0.02, -0.12], 1); tri([0.38 * s, 0.02, 0.12], [0.36 * s, 0.02, -0.10], [0.04 * s, 0.02, -0.12], 1); tri([0.38 * s, 0.02, 0.12], [0.78 * s, 0.02, -0.04], [0.36 * s, 0.02, -0.10], 1); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('w', new THREE.Float32BufferAttribute(f, 1)); const A = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4), B = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); for (const a of [A, B]) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('a', A); g.setAttribute('b', B); g.instanceCount = 0;
  const m = new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, vertexShader: 'attribute float w; attribute vec4 a, b; varying vec3 vW; varying float vL; void main() { vec3 p = position; float open = b.y, fl = sin(b.x) * 0.9 * open; p.x *= mix(0.16, 1.0, mix(1.0, open, step(0.01, w))); p.y += w * (fl * abs(p.x) * 1.1 + (1.0 - open) * 0.02); p.z -= w * (1.0 - open) * 0.16; float r = b.z; p.xy = mat2(cos(r), sin(r), -sin(r), cos(r)) * p.xy; float c = cos(a.w), s = sin(a.w); p = vec3(p.x * c + p.z * s, p.y, p.z * c - p.x * s) * b.w + a.xyz; vW = p; vL = 0.5 + 0.5 * p.y; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }', fragmentShader: `varying vec3 vW; varying float vL;\n${GLSL}\n void main() { vec3 n = normalize(cross(dFdx(vW), dFdy(vW))); vec3 c = vec3(0.018, 0.017, 0.020) + uSunCol * 0.028 * abs(dot(n, uSunDir)); vec4 h = dwHaze(vW); gl_FragColor = vec4(mix(c, h.rgb, h.a), 1.0); }` });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; scene.add(mesh); const birds = [], flocks = []; let mood = '';
  const scare = (F, x, z, why) => { if (F.up > 0) return; F.up = 14 + Math.random() * 12; for (const b of F.birds) { const a = Math.atan2(b.x - x, b.z - z) + rnd(0.7); b.go = Math.random() * 0.45; b.vx = Math.sin(a) * (3 + Math.random() * 3); b.vz = Math.cos(a) * (3 + Math.random() * 3); b.vy = 4 + Math.random() * 2.5; b.st = 1; } if (F.birds.length) { const e = G.earAt(F.x, F.z); sfx.flap(e); sfx.caw(e); } F.why = why; };
  return {
    flocks,
    /** n crows round (x, z). at = [[x, y, z], ...] to sit on particular places instead */
    crows(x, z, n = 6, { r = 2.6, at = null } = {}) { const F = { x, z, birds: [], up: 0 }; for (let i = 0; i < n && birds.length < MAX; i++) { const p = at ? at[i % at.length] : null, bx = p ? p[0] + rnd(0.2) : x + rnd(r), bz = p ? p[2] + rnd(0.2) : z + rnd(r), y = p ? p[1] : G.world.top(bx, bz) + 0.10; const b = { x: bx, y, z: bz, hx: bx, hy: y, hz: bz, yaw: Math.random() * 6.28, ph: Math.random() * 6, open: 0, roll: 0, st: 0, vx: 0, vy: 0, vz: 0, go: 0, hop: Math.random() * 4, s: 0.62 + Math.random() * 0.12, F, ring: 10 + Math.random() * 9, alt: 9 + Math.random() * 7, dir: Math.random() < 0.5 ? 1 : -1 }; F.birds.push(b); birds.push(b); } flocks.push(F); return F; },
    /** vultures, turning */
    vultures(x, z, n = 3, h = 48) { for (let i = 0; i < n && birds.length < MAX; i++) birds.push({ st: 9, cx: x + rnd(20), cz: z + rnd(20), rr: 26 + Math.random() * 30, h: h + rnd(8), a: Math.random() * 6.28, w: 0.10 + Math.random() * 0.05, s: 2.6, x: 0, y: h, z: 0, yaw: 0, ph: 0, open: 1, roll: 0.35 }); },
    noise(x, z, s) { if (s < 2.4) return; for (const F of flocks) if (Math.hypot(F.x - x, F.z - z) < 10 * s) scare(F, x, z, 'noise'); },
    update(dt) {
      // the moment something starts to hunt, every bird within forty metres of it is in the air
      const P = G.player, T = G.threat; if (T && T.state !== mood) { mood = T.state; if (mood === 'hunt' && T.w) for (const F of flocks) if (F.up <= 0 && Math.hypot(T.w.x - F.x, T.w.z - F.z) < 40) scare(F, T.w.x, T.w.z, 'worm'); }
      for (const F of flocks) { if (F.up > 0) { F.up -= dt; if (F.up <= 0) { let bad = Math.hypot(P.x - F.x, P.z - F.z) < 9; for (const w of G.worms) if (!w.dead && Math.hypot(w.x - F.x, w.z - F.z) < 18) bad = true; if (bad) F.up = 4; else for (const b of F.birds) b.st = 2; } continue; } if (Math.hypot(P.x - F.x, P.z - F.z) < 5.5 && P.speed > 1) scare(F, P.x, P.z, 'you'); else for (const w of G.worms) if (!w.dead && w.state !== 'limp' && !w.asleep && Math.hypot(w.x - F.x, w.z - F.z) < 15 && w.speed > 1) { scare(F, w.x, w.z, 'worm'); if (G.level.onCrows) G.level.onCrows(G, F, w); break; } }
      for (const b of birds) {
        if (b.st === 9) { b.a += b.w * dt; b.x = b.cx + Math.cos(b.a) * b.rr; b.z = b.cz + Math.sin(b.a) * b.rr; b.y = b.h + 3 * Math.sin(b.a * 2.3); b.yaw = -b.a; b.ph += dt * 0.8; b.open = 1; b.flap = 0.12; continue; }
        if (b.st === 0) { b.open += (0 - b.open) * Math.min(1, dt * 7); b.roll = 0; b.hop -= dt; if (b.hop <= 0) { b.hop = 1 + Math.random() * 5; b.yaw += rnd(1.2); } b.y = b.hy + Math.max(0, Math.sin(clamp(b.hop * 9, 0, Math.PI))) * 0.05; continue; }
        if (b.go > 0) { b.go -= dt; continue; } b.open += (1 - b.open) * Math.min(1, dt * 9); b.ph += dt * (b.vy > 0.5 ? 21 : 13);
        let tx, ty, tz; if (b.st === 1) { const a = Math.atan2(b.x - b.F.x, b.z - b.F.z) + 0.5 * b.dir; tx = b.F.x + Math.sin(a) * b.ring; tz = b.F.z + Math.cos(a) * b.ring; ty = land.height(b.F.x, b.F.z) + b.alt; } else { tx = b.hx; ty = b.hy; tz = b.hz; }
        const dx = tx - b.x, dy = ty - b.y, dz = tz - b.z, d = Math.hypot(dx, dy, dz) || 1, sp = b.st === 2 ? Math.min(8, 1.5 + d * 1.2) : 8.5, k = Math.min(1, dt * 1.7); b.vx += (dx / d * sp - b.vx) * k; b.vy += (dy / d * sp * 0.8 - b.vy) * k; b.vz += (dz / d * sp - b.vz) * k; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; const y = Math.atan2(b.vx, b.vz); let t = y - b.yaw; t = Math.atan2(Math.sin(t), Math.cos(t)); b.yaw += t * Math.min(1, dt * 8); b.roll += (clamp(-t * 2, -0.9, 0.9) - b.roll) * Math.min(1, dt * 5);
        if (b.st === 2 && d < 0.5) { b.st = 0; b.x = b.hx; b.y = b.hy; b.z = b.hz; b.vx = b.vy = b.vz = 0; }
      }
      let n = 0; for (const b of birds) { const o = n * 4; A.array[o] = b.x; A.array[o + 1] = b.y; A.array[o + 2] = b.z; A.array[o + 3] = b.yaw; B.array[o] = b.ph; B.array[o + 1] = b.open; B.array[o + 2] = b.roll; B.array[o + 3] = b.s; n++; } g.instanceCount = n; A.needsUpdate = B.needsUpdate = true;
    },
    dispose() { scene.remove(mesh); g.dispose(); m.dispose(); },
  };
}
