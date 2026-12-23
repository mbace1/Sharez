// build.js — things that stand up until somebody makes them fall down. A building is
// a stack of pieces, each its own body, asleep and pinned where it was built. Every
// piece knows what it rests on. Take those away and it lets go, and whatever rested
// on it finds out a moment later: so a dredger only has to take the stilts.

import * as THREE from 'three';
import { RAPIER } from './physics.js';
import { rnd, clamp } from './util.js';

const C = () => RAPIER.ColliderDesc, UP = new THREE.Vector3(0, 1, 0);
const PIECES = {
  wall: { parts: ['wall'], shapes: () => [C().cuboid(1.0, 1.2, 0.04).setTranslation(0, 1.2, 0)], mass: 46 },
  wall_win: { parts: ['wall_win'], shapes: () => [C().cuboid(1.0, 0.47, 0.04).setTranslation(0, 0.47, 0), C().cuboid(0.25, 1.2, 0.04).setTranslation(-0.75, 1.2, 0), C().cuboid(0.25, 1.2, 0.04).setTranslation(0.75, 1.2, 0), C().cuboid(1.0, 0.2, 0.04).setTranslation(0, 2.2, 0)], mass: 40 },
  wall_door: { parts: ['wall_door'], shapes: () => [C().cuboid(0.24, 1.2, 0.04).setTranslation(-0.76, 1.2, 0), C().cuboid(0.24, 1.2, 0.04).setTranslation(0.76, 1.2, 0), C().cuboid(1.0, 0.15, 0.04).setTranslation(0, 2.25, 0)], mass: 34 },
  tin: { parts: ['tin'], shapes: () => [C().cuboid(1.02, 0.045, 1.32)], mass: 30, surface: 'metal' },
  deck: { parts: ['deck'], shapes: () => [C().cuboid(1.0, 0.09, 1.0).setTranslation(0, -0.09, 0)], mass: 60 },
  post: { parts: ['post'], shapes: () => [C().cuboid(0.075, 1.2, 0.075).setTranslation(0, 1.2, 0)], mass: 16 },
  stilt: { parts: ['stilt'], shapes: () => [C().cuboid(0.09, 0.8, 0.09).setTranslation(0, -0.2, 0)], mass: 16 },
  beam: { parts: ['beam'], shapes: () => [C().cuboid(1.05, 0.085, 0.06)], mass: 14 },
  step: { parts: ['step'], shapes: () => [0, 1, 2].map((i) => C().cuboid(0.65, 0.035, 0.17).setTranslation(0, 0.44 - 0.2 * i, 0.17 + 0.32 * i)), mass: 20 },
  facade: { parts: ['facade'], shapes: () => [C().cuboid(2.95, 0.62, 0.05).setTranslation(0, 0.62, 0), C().cuboid(1.95, 0.3, 0.05).setTranslation(0, 1.54, 0)], mass: 60 },
  sign_diner: { parts: ['sign_diner', 'word_diner'], shapes: () => [C().cuboid(1.5, 0.4, 0.05)], mass: 24 }, sign_store: { parts: ['sign_store', 'word_store'], shapes: () => [C().cuboid(1.7, 0.4, 0.05)], mass: 24 },
  sign_garage: { parts: ['sign_garage', 'word_garage'], shapes: () => [C().cuboid(1.7, 0.4, 0.05)], mass: 24 }, sign_motel: { parts: ['sign_motel', 'word_motel'], shapes: () => [C().cuboid(1.5, 0.4, 0.05)], mass: 24 },
};

export function createBuilder({ G, physics, flock, land, scene, models }) {
  const pieces = new Set(), waiting = [];
  const Q = new THREE.Quaternion(), v = new THREE.Vector3(), q2 = new THREE.Quaternion();

  function piece(type, x, y, z, q, { on = [], need = 1, tint = null, b = null } = {}) {
    const d = PIECES[type], obj = flock.slot('town', d.parts, { tint });
    const T = physics.thing({ shapes: d.shapes(), obj, x, y, z, q: { x: q.x, y: q.y, z: q.z, w: q.w }, mass: d.mass, fixed: true, kind: 'piece', surface: d.surface || 'wood', noise: 0.8, angDamp: 0.5, data: { type, def: { loud: 0.8 }, r: 0.5, h: 0.1, on, need, up: [], loose: false, house: b, crushed: 0 } });
    T.show(1); for (const o of on) o.up.push(T); T.onGone = () => pieces.delete(T); pieces.add(T); if (b) b.pieces.push(T); return T;
  }
  const api = {
    pieces,
    /** let a piece go, with a push; what stood on it follows */
    free(T, ix = 0, iy = 0, iz = 0, at = null) {
      if (T.gone) return; if (!T.loose) { T.loose = true; T.release(); G.sfx.crack(G.ear(T.p), 0.5 + Math.random() * 0.4); if (Math.random() < 0.5) G.fx.splinters(T.p.x, T.p.y + 0.5, T.p.z, 0.5);
        if (T.house) { T.house.lost++; if (!T.house.falling && T.house.lost > T.house.pieces.length * 0.2) { T.house.falling = true; if (T.house.onFall) T.house.onFall(T.house); } }
        for (const u of T.up) if (!u.loose && !u.gone && u.on.filter((o) => !o.loose && !o.gone).length < u.need && !waiting.some((w) => w.T === u)) waiting.push({ T: u, t: 0.05 + Math.random() * 0.35 }); }
      if (ix || iy || iz) T.push(ix, iy, iz, at);
    },
    /** something hits a building at a point: from below, from the side, or all round */
    strike(x, y, z, r, k, { dir = null, stilts = true } = {}) {
      let n = 0;
      for (const T of [...pieces]) { const dx = T.p.x - x, dy = T.p.y + (T.type.startsWith('wall') ? 1.1 : 0) - y, dz = T.p.z - z, d = Math.hypot(dx, dy * 0.7, dz); if (d > r) continue; const f = (1 - d / r) * k, m = T.mass; if (f < 0.18 && !T.loose) continue; n++;
        this.free(T, ((dir ? dir.x * 3.4 : 0) + dx / (d + 0.3) * 3.2 + rnd(0.6)) * f * m, (2.2 + Math.random() * 3.2) * f * m, ((dir ? dir.z * 3.4 : 0) + dz / (d + 0.3) * 3.2 + rnd(0.6)) * f * m); }
      return n;
    },
    /** is this place on, in or under a building that still stands? */
    houseAt(x, z, pad = 0) { for (const h of this.houses) if (!h.gone) { const c = Math.cos(-h.rot), s = Math.sin(-h.rot), dx = x - h.x, dz = z - h.z, lx = dx * c + dz * s, lz = -dx * s + dz * c; if (Math.abs(lx) < h.nx + pad && lz > -h.nz - pad && lz < h.nz + pad + (h.porch ? 2 : 0)) return h; } return null; },
    houses: [],
    /**
     * a house of nx by nz two-metre bays. front faces +z before `rot`.
     *   front, back: strings, one letter a bay: w wall, o window, d door, . open     sides: the same, both sides
     */
    house({ x, z, rot = 0, nx = 3, nz = 2, front = 'odo', back = 'www', left = 'ww', right = 'ww', porch = true, facade = null, sign = null, tint = [1, 1, 1], floor = 0.62, y = null, steps = true, roof = true, id = '' }) {
      const b = { id, x, z, rot, nx, nz, porch, pieces: [], lost: 0, falling: false, gone: false, hp: 3, t: 0 }; api.houses.push(b);
      Q.setFromAxisAngle(UP, rot); const base = Q.clone(); let g = -1e9; if (y === null) { for (let i = -nx; i <= nx; i += 1) for (let j = -nz; j <= nz + (porch ? 2 : 0); j += 1) { v.set(i, 0, j).applyQuaternion(base); g = Math.max(g, land.height(x + v.x, z + v.z)); } y = g + floor; } b.y = y; b.roofY = y + 2.4 + 0.12;
      const put = (type, lx, ly, lz, ry, o = {}) => { v.set(lx, 0, lz).applyQuaternion(base); const q = base.clone().multiply(new THREE.Quaternion().setFromAxisAngle(UP, ry)); if (o.pitch) q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), o.pitch)); return piece(type, x + v.x, y + ly, z + v.z, q, { tint: o.tint || (type === 'tin' ? [0.9 + Math.random() * 0.2, 0.9 + Math.random() * 0.15, 0.9 + Math.random() * 0.1] : tint), b, ...o }); };
      const rows = nz + (porch ? 1 : 0), X = (i) => -nx + 1 + 2 * i, Zz = (j) => -nz + 1 + 2 * j, st = {}, dk = {}, walls = [];
      for (let i = 0; i <= nx; i++) for (let j = 0; j <= rows; j++) st[`${i},${j}`] = put('stilt', -nx + 2 * i + (i === 0 ? 0.1 : i === nx ? -0.1 : 0), -0.78, -nz + 2 * j + (j === 0 ? 0.1 : j === rows ? -0.1 : 0), 0);
      for (let i = 0; i < nx; i++) for (let j = 0; j < rows; j++) dk[`${i},${j}`] = put('deck', X(i), 0, Zz(j), 0, { on: [st[`${i},${j}`], st[`${i + 1},${j}`], st[`${i},${j + 1}`], st[`${i + 1},${j + 1}`]], need: 2 });
      const W = { w: 'wall', o: 'wall_win', d: 'wall_door' };
      const line = (s, f) => [...s].forEach((c, i) => { if (W[c]) f(W[c], i); });
      line(front, (t, i) => walls.push([put(t, X(i), 0, nz, 0, { on: [dk[`${i},${nz - 1}`]] }), i, nz - 1])); line(back, (t, i) => walls.push([put(t, X(i), 0, -nz, Math.PI, { on: [dk[`${i},0`]] }), i, 0]));
      line(left, (t, j) => walls.push([put(t, -nx, 0, Zz(j), -Math.PI / 2, { on: [dk[`0,${j}`]] }), 0, j])); line(right, (t, j) => walls.push([put(t, nx, 0, Zz(j), Math.PI / 2, { on: [dk[`${nx - 1},${j}`]] }), nx - 1, j]));
      const posts = []; if (porch) for (let i = 0; i <= nx; i++) posts.push(put('post', -nx + 2 * i + (i === 0 ? 0.12 : i === nx ? -0.12 : 0), 0, nz + 1.86, 0, { on: [dk[`${Math.min(i, nx - 1)},${rows - 1}`]], tint: [1, 1, 1] }));
      b.roof = []; if (roof) for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const on = walls.filter(([, a, c]) => a === i && c === j).map((w) => w[0]); const more = walls.filter(([, a, c]) => Math.abs(a - i) + Math.abs(c - j) === 1).map((w) => w[0]); b.roof.push(put('tin', X(i), 2.4 + 0.09 + 0.02 * j, Zz(j), 0, { on: on.length ? on : more, need: on.length > 1 ? 1 : 1 })); }
      if (porch && roof) for (let i = 0; i < nx; i++) b.roof.push(put('tin', X(i), 2.4 - 0.02, nz + 0.95, 0, { on: [posts[i], posts[i + 1]], pitch: 0.09, need: 1 }));
      if (facade !== null) { const fr = walls.filter(([, , c], k) => k < front.length).map((w) => w[0]); const fx = +facade === 1 ? 0 : +facade; b.facade = put('facade', fx, 2.44, nz + 0.05, 0, { on: fr, need: Math.max(1, fr.length - 1) }); if (sign) b.sign = put(sign, fx, 3.12, nz + 0.16, 0, { on: [b.facade], tint: [1, 1, 1] }); }
      if (steps && porch) put('step', X(Math.max(0, front.indexOf('d'))), -0.52, nz + 2.02, 0, { on: [], need: 0 });
      return b;
    },
    piece,
    update(dt) {
      for (let i = waiting.length - 1; i >= 0; i--) { const w = waiting[i]; w.t -= dt; if (w.t <= 0) { waiting.splice(i, 1); this.free(w.T, rnd(0.4) * w.T.mass, 0, rnd(0.4) * w.T.mass); } }
      for (const h of this.houses) if (h.falling && !h.gone) { h.t += dt; if (h.t > 0.6 && !h.dusted) { h.dusted = true; G.fx.ring(h.x, land.height(h.x, h.z), h.z, 1.8, 0.4); G.fx.burst(h.x, land.height(h.x, h.z), h.z, 1.4); G.vibe(h.x, h.z, 3, 'crash'); } if (h.t > 2) h.gone = true; }
    },
    clear() { for (const T of [...pieces]) T.remove(); waiting.length = 0; this.houses.length = 0; },
  };
  return api;
}
