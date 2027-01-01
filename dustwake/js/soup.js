// soup.js — quicksand, for things. The solid ground under it is really two and a half
// metres down (terrain.js); what holds a thing up is this file: every loose body is
// felt at eight points, each one pushed up by as much as it is under and dragged by
// how fast it moves. So wood floats, iron goes down, an empty drum will carry you,
// and a plank alone will not.
//
//   rel    in things.js TYPES: how heavy it is for its size. Under 1 floats. The lower,
//          the more it can carry: about mass * 17 * (1 / rel - 1) newtons, and a man is 1360.

import * as THREE from 'three';
import { GRAVITY } from './physics.js';
import { clamp } from './util.js';

const REL = { rag: 0.86, piece: 0.5, prop: 0.8 };
export function createSoup({ G, physics, land }) {
  const o = new THREE.Vector3(), q = new THREE.Quaternion(), any = land.quick.some((v) => v > 0.4), pts = new Map();
  const points = (T) => { const key = T.type || T.kind; if (pts.has(key)) return pts.get(key); const d = T.def || {}, b = d.box || [(T.r || 0.3) * 0.8, (T.h || 0.3), (T.r || 0.3) * 0.8], P = []; for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) P.push([x * b[0] * 0.86, y * b[1] * 0.6, z * b[2] * 0.86]); const v = { P, hh: Math.max(0.07, Math.min(...b) * 0.55) }; pts.set(key, v); return v; };
  return {
    any,
    update(dt) {
      if (!any) return;
      for (const T of physics.things) {
        if (T.gone || T.held || T.swallowed || !T.awake || T.body.isFixed()) continue; if (T.float) { T.wet = 0; continue; }
        const s0 = land.quickAt(T.p.x, T.p.z); if (s0 < 0.12 && !(T.def && T.def.half)) { T.wet = 0; continue; } const surf = land.height(T.p.x, T.p.z); if (T.p.y - surf > (T.def && T.def.half ? T.def.half : T.r || 0.4) + 0.6) { T.wet = 0; continue; }
        const { P, hh } = points(T), rel = (T.def && T.def.rel) || REL[T.kind] || 0.8, m = T.mass, n = P.length, up = m * GRAVITY / rel / n * dt, dr = clamp(6 * dt, 0, 0.5) * m / n, dh = clamp(26 * dt, 0, 0.6) * m / n; q.set(T.q.x, T.q.y, T.q.z, T.q.w); let wet = 0; const v = T.body.linvel(), w = T.body.angvel();
        for (const p of P) { o.set(p[0], p[1], p[2]).applyQuaternion(q); const x = T.p.x + o.x, y = T.p.y + o.y, z = T.p.z + o.z; if (land.quickAt(x, z) < 0.12) continue; const k = clamp((land.height(x, z) - y) / (2 * hh) + 0.5, 0, 1); if (k <= 0) continue; wet += k / n; const vx = v.x + w.y * o.z - w.z * o.y, vy = v.y + w.z * o.x - w.x * o.z, vz = v.z + w.x * o.y - w.y * o.x; T.body.applyImpulseAtPoint({ x: -vx * dh * k, y: up * k - vy * dr * k * 1.5, z: -vz * dh * k }, { x, y, z }, false); }
        if (wet > 0.15 && (T.wet || 0) <= 0.15 && v.y < -1.6) { G.sfx.plop(G.ear(T.p), clamp(-v.y / 9, 0.2, 1) * clamp(m / 60, 0.4, 1.4)); G.fx.dust(T.p.x, surf, T.p.z, 6, 1.1, 1.6); G.prints.dent(T.p.x, T.p.z, Math.min(1.1, T.r || 0.4), 0.7); } T.wet = wet;
        if (T.p.y < surf - 1.15 - (T.h || 0)) { T.gone_ = (T.gone_ || 0) + dt; if (Math.random() < dt * 6) G.fx.dust(T.p.x, surf, T.p.z, 1, 0.5); if (T.gone_ > 2.2 && T.kind === 'thing') T.remove(); } else T.gone_ = 0;
      }
    },
  };
}
