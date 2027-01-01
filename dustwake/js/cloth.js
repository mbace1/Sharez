// cloth.js — flags, washing and torn tarpaulins: small sheets of points and threads
// that the wind, a blast and you all push about.
import * as THREE from 'three';
import { U, dress } from './materials.js';

export function createCloths({ G, scene, land }) {
  const list = [], mats = new Map();
  const mat = (c) => { const k = c.join(); if (!mats.has(k)) mats.set(k, dress(new THREE.MeshStandardMaterial({ color: new THREE.Color(...c), roughness: 0.95, side: THREE.DoubleSide }), { kind: 'cloth', foot: 0, dust: 0.25, key: 'sheet' })); return mats.get(k); };
  return {
    list,
    /**
     * a sheet w by h metres, hung with its top edge along `along` (radians) from its corner (x, y, z)
     *   pins: 'top' the whole edge · 'corners' two of them · 'pole' the near side, like a flag
     */
    hang(x, y, z, w, h, along, { pins = 'top', color = [0.7, 0.62, 0.5], step = 0.22, heavy = 1 } = {}) {
      const nx = Math.max(3, Math.round(w / step) + 1), ny = Math.max(3, Math.round(h / step) + 1), n = nx * ny, p = new Float32Array(n * 3), o = new Float32Array(n * 3), pin = new Uint8Array(n), idx = [], sx = w / (nx - 1), sy = h / (ny - 1), ux = Math.sin(along), uz = Math.cos(along);
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; p[k * 3] = x + ux * sx * i; p[k * 3 + 1] = y - sy * j; p[k * 3 + 2] = z + uz * sx * i; if (pins === 'top' ? j === 0 && i % 2 === 0 : pins === 'corners' ? j === 0 && (i === 0 || i === nx - 1) : i === 0) pin[k] = 1; if (i < nx - 1 && j < ny - 1) idx.push(k, k + 1, k + nx, k + 1, k + nx + 1, k + nx); }
      o.set(p); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat(color)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m);
      const S = { nx, ny, n, p, o, pin, sx, sy, m, g, x: x + ux * w / 2, z: z + uz * w / 2, y, heavy, seed: Math.random() * 9 }; list.push(S); return S;
    },
    blast(x, y, z, k) { for (const S of list) if (Math.hypot(S.x - x, S.z - z) < 14 * k) for (let i = 0; i < S.n; i++) { if (S.pin[i]) continue; const a = i * 3, dx = S.p[a] - x, dy = S.p[a + 1] - y, dz = S.p[a + 2] - z, d = Math.hypot(dx, dy, dz) + 0.5, f = 0.9 * k / d; S.o[a] -= dx / d * f; S.o[a + 1] -= dy / d * f; S.o[a + 2] -= dz / d * f; } },
    update(dt) {
      const P = G.player, t = U.uTime.value, g = 0.18 + 1.0 * U.uGust.value, wd = U.uWindDir.value, c = G.camera.position;
      for (const S of list) {
        if (Math.hypot(S.x - c.x, S.z - c.z) > 75) continue; const { p, o, pin, n, nx, ny, sx, sy } = S, near = Math.hypot(P.x - S.x, P.z - S.z) < 3.5;
        for (let i = 0; i < n; i++) { if (pin[i]) continue; const a = i * 3, x = p[a], y = p[a + 1], z = p[a + 2], fl = 0.55 + 0.45 * Math.sin(t * 5.3 + x * 1.9 + z * 1.4 + S.seed) + 0.5 * Math.sin(t * 9.7 + y * 3.1 + S.seed), w = g * fl * 26 / S.heavy; const vx = (x - o[a]) * 0.985, vy = (y - o[a + 1]) * 0.985, vz = (z - o[a + 2]) * 0.985; o[a] = x; o[a + 1] = y; o[a + 2] = z; p[a] = x + vx + wd.x * w * dt * dt; p[a + 1] = y + vy + (-9.8 + 0.18 * w) * dt * dt; p[a + 2] = z + vz + wd.y * w * dt * dt;
          if (near) { const dx = p[a] - P.x, dz = p[a + 2] - P.z, d = Math.hypot(dx, dz), h = p[a + 1] - P.y; if (d < 0.42 && h > 0 && h < 1.9) { const k = 0.42 / (d || 0.01); p[a] = P.x + dx * k; p[a + 2] = P.z + dz * k; } } const gy = land.height(p[a], p[a + 2]) + 0.02; if (p[a + 1] < gy) p[a + 1] = gy; }
        for (let it = 0; it < 3; it++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; if (i < nx - 1) link(p, pin, k, k + 1, sx); if (j < ny - 1) link(p, pin, k, k + nx, sy); }
        S.g.attributes.position.needsUpdate = true; S.g.computeVertexNormals();
      }
    },
    dispose() { for (const S of list) { scene.remove(S.m); S.g.dispose(); } list.length = 0; for (const m of mats.values()) m.dispose(); },
  };
}
function link(p, pin, i, j, L) { const a = i * 3, b = j * 3, dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-5, k = (d - L) / d, wa = pin[i] ? 0 : pin[j] ? 1 : 0.5, wb = pin[j] ? 0 : pin[i] ? 1 : 0.5; p[a] += dx * k * wa; p[a + 1] += dy * k * wa; p[a + 2] += dz * k * wa; p[b] -= dx * k * wb; p[b + 1] -= dy * k * wb; p[b + 2] -= dz * k * wb; }
