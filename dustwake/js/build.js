// build.js — things that stand up until somebody makes them fall down. A building is
// a stack of pieces, each its own body, asleep and pinned where it was built. Every
// piece knows what it rests on. Take those away and it lets go, and whatever rested
// on it finds out a moment later: so a dredger only has to take the stilts.

import * as THREE from 'three';
import { RAPIER } from './physics.js';
import { rnd, clamp } from './util.js';

const C = () => RAPIER.ColliderDesc, UP = new THREE.Vector3(0, 1, 0);
// what stands or hangs on a piece and goes where it goes. solid: half sizes and middle of the box you bump into
const FURNISH = {
  table_two: { solid: [0.42, 0.38, 0.42, 0, 0.38, 0] }, counter: { solid: [0.98, 0.52, 0.30, 0, 0.52, -0.28] }, shelves: { solid: [0.95, 0.98, 0.18, 0, 0.98, -0.74] }, shop: { solid: [0.98, 0.47, 0.31, 0, 0.47, 0] }, sacks: { solid: [0.75, 0.15, 0.25, 0, 0.15, -0.55] },
  bench: { solid: [0.96, 0.46, 0.30, 0, 0.46, 0] }, tyres: { solid: [0.80, 0.40, 0.34, 0, 0.40, -0.52] }, bed: { solid: [0.46, 0.28, 0.92, 0, 0.28, 0] }, washstand: { solid: [0.31, 0.38, 0.22, 0, 0.38, 0] }, stove: { solid: [0.28, 0.38, 0.28, 0, 0.38, 0] },
  porch_seat: { solid: [0.66, 0.23, 0.22, 0, 0.23, 0.03] }, icebox: { solid: [0.45, 0.42, 0.25, 0, 0.42, 0] }, barrel: { solid: [0.24, 0.38, 0.24, 0, 0.38, 0] }, half_car: { solid: [0.90, 0.88, 0.30, 0, 0.88, 0] },
};
/**
 * who lived where. paint: what colour it was once. look: which of the drawings a wall gets, letter by letter as in `front` and so on.
 *   deck: [bay, row, thing, x, z, turn]   on a wall: { front | back | left | right: [[bay, thing, inside?], …] }   roof: [bay, row, thing, x, z]
 */
const HOMES = {
  garage: { paint: [0.86, 0.50, 0.22], look: { front: ['wall_post', 'wall_door', 'wall_win_b', 'wall'], back: ['wall', 'wall_b', 'wall', 'wall_c'], left: ['wall_c', 'wall_soft'], right: ['wall_win_c', 'wall_b'] }, deck: [[2, 0, 'bench', 0, -0.64, 0], [0, 0, 'tyres', 0, 0, 0], [3, 2, 'icebox', 0.3, -0.70, 0]], on: { back: [[1, 'tools', true]], front: [[1, 'lantern_hook'], [3, 'days_board']], left: [[0, 'notice']] }, roof: [[0, 0, 'vane', 0, 0]] },
  supply: { paint: [0.40, 0.60, 0.50], look: { front: ['wall_win', 'wall_door_b', 'wall_win_b', 'wall_soft'], back: ['wall_b', 'wall_win_c', 'wall', 'wall_win'], left: ['wall', 'wall_tally'], right: ['wall_post', 'wall'] }, deck: [[0, 0, 'shelves', 0, 0, 0], [2, 0, 'shelves', 0, 0, 0], [2, 1, 'shop', 0.2, 0.0, 0], [3, 0, 'sacks', 0, 0, 0], [0, 2, 'barrel', 0.4, -0.68, 0], [3, 2, 'porch_seat', 0, -0.76, 0]], on: { front: [[1, 'gone_sign'], [0, 'awning'], [2, 'awning']] }, roof: [[3, 0, 'stovepipe', 0.3, -0.3]] },
  motel: { paint: [0.42, 0.60, 0.72], look: { front: ['wall_win', 'wall_door_b', 'wall_win_b', 'wall_door'], back: ['wall', 'wall_c', 'wall_bite', 'wall'], left: ['wall_claw', 'wall'], right: ['wall_soft', 'wall_b'] }, deck: [[0, 0, 'bed', 0.1, 0, 0], [1, 0, 'washstand', 0.4, -0.66, 0], [2, 0, 'bed', 0.1, 0, 0], [3, 0, 'washstand', 0.4, -0.66, 0], [1, 1, 'duckboard', -0.2, -0.3, 0.1], [2, 2, 'porch_seat', 0, -0.76, 0]], on: { front: [[1, 'number_1'], [3, 'number_2'], [0, 'flowerbox'], [2, 'flowerbox']] }, roof: [[1, 0, 'aerial', 0, 0]] },
  diner: { paint: [0.98, 0.40, 0.28], look: { front: ['wall_win', 'wall_win', 'wall_door_b', 'wall_win_b'], back: ['wall', 'wall', 'wall_b', 'wall'], left: ['wall_win_b', 'wall_soft'], right: ['wall_win', 'wall_post'] }, deck: [[0, 0, 'counter', 0, 0, 0], [1, 0, 'counter', 0, 0, 0], [3, 0, 'table_two', 0, 0.05, 0.1], [1, 2, 'bicycle', 0, -0.92, 0], [3, 2, 'icebox', 0.2, -0.70, 0]], on: { back: [[0, 'menu_wall', true], [1, 'menu_wall', true]], front: [[2, 'lantern_hook'], [0, 'awning'], [1, 'awning']] }, roof: [[1, 0, 'stovepipe', 0, -0.4], [3, 1, 'half_car', 0.12, -0.35]] },
  shack: { paint: [0.72, 0.66, 0.54], look: { front: ['wall_door', 'wall_win_c'], back: ['wall_b', 'wall_c'], left: ['wall_tally', 'wall'], right: ['wall', 'wall_claw'] }, deck: [[0, 0, 'stove', -0.1, -0.45, 0], [1, 0, 'bed', 0.3, 0, 0], [1, 2, 'boots', -0.2, -0.72, 0], [1, 2, 'barrel', 0.62, -0.66, 0]], on: { front: [[1, 'lantern_hook']] }, roof: [[0, 0, 'stovepipe', -0.1, -0.45]] },
  shed: { paint: [0.62, 0.40, 0.28], look: { front: [null, 'wall_door'], back: ['wall_bite', 'wall_win_c'], left: ['wall_soft', 'wall_b'], right: ['wall', 'wall_win_b'] }, deck: [[1, 0, 'bench', 0, -0.64, 0]], on: { left: [[0, 'tools', true]] }, roof: [[1, 0, 'stovepipe', 0, 0]] },
  dots: { paint: [0.46, 0.62, 0.62], look: { front: ['wall_win', 'wall_door_b', 'wall_win_b'], back: ['wall_b', 'wall_win_c', 'wall'], left: ['wall_tally', 'wall'], right: ['wall_win', 'wall_post'] }, deck: [[0, 0, 'bed', 0.1, 0, 0], [1, 0, 'stove', -0.1, -0.45, 0], [2, 0, 'shelves', 0, 0, 0], [0, 2, 'porch_seat', -0.2, -0.76, 0]], on: { front: [[1, 'lantern_hook'], [0, 'flowerbox']] }, roof: [[1, 0, 'stovepipe', -0.1, -0.45], [2, 0, 'aerial', 0, 0], [0, 0, 'vane', 0, 0]] },
  ruin: { paint: [0.60, 0.62, 0.55], look: { left: ['wall_claw'] }, deck: [[0, 0, 'bed', 0.1, 0, 0]], on: {}, roof: [] },
};
const PIECES = {
  wall: { parts: ['wall'], looks: ['wall', 'wall_b', 'wall', 'wall_c'], shapes: () => [C().cuboid(1.0, 1.2, 0.04).setTranslation(0, 1.2, 0)], mass: 46 },
  wall_win: { parts: ['wall_win'], shapes: () => [C().cuboid(1.0, 0.47, 0.04).setTranslation(0, 0.47, 0), C().cuboid(0.25, 1.2, 0.04).setTranslation(-0.75, 1.2, 0), C().cuboid(0.25, 1.2, 0.04).setTranslation(0.75, 1.2, 0), C().cuboid(1.0, 0.2, 0.04).setTranslation(0, 2.2, 0)], mass: 40 },
  wall_bite: { parts: ['wall_bite'], shapes: () => [C().cuboid(1.0, 0.58, 0.04).setTranslation(0, 0.58, 0), C().cuboid(0.15, 1.2, 0.04).setTranslation(-0.85, 1.2, 0), C().cuboid(0.07, 1.2, 0.04).setTranslation(0.93, 1.2, 0)], mass: 38 },
  wall_door: { parts: ['wall_door'], shapes: () => [C().cuboid(0.24, 1.2, 0.04).setTranslation(-0.76, 1.2, 0), C().cuboid(0.24, 1.2, 0.04).setTranslation(0.76, 1.2, 0), C().cuboid(1.0, 0.15, 0.04).setTranslation(0, 2.25, 0)], mass: 34 },
  tin: { parts: ['tin'], looks: ['tin', 'tin_b', 'tin', 'tin', 'tin_b', 'tin_c', 'tin'], shapes: () => [C().cuboid(1.02, 0.045, 1.32)], mass: 30, surface: 'metal' },
  deck: { parts: ['deck'], looks: ['deck', 'deck', 'deck_b'], shapes: () => [C().cuboid(1.0, 0.09, 1.0).setTranslation(0, -0.09, 0)], mass: 60 },
  post: { parts: ['post'], shapes: () => [C().cuboid(0.075, 1.2, 0.075).setTranslation(0, 1.2, 0)], mass: 16 },
  stilt: { parts: ['stilt'], shapes: () => [C().cuboid(0.09, 0.8, 0.09).setTranslation(0, -0.2, 0)], mass: 16 },
  beam: { parts: ['beam'], shapes: () => [C().cuboid(1.05, 0.085, 0.06)], mass: 14 },
  step: { parts: ['step'], shapes: () => [0, 1, 2].map((i) => C().cuboid(0.65, 0.035, 0.17).setTranslation(0, 0.44 - 0.2 * i, 0.17 + 0.32 * i)), mass: 20 },
  facade: { parts: ['facade'], shapes: () => [C().cuboid(2.95, 0.62, 0.05).setTranslation(0, 0.62, 0), C().cuboid(1.95, 0.3, 0.05).setTranslation(0, 1.54, 0)], mass: 60 },
  sign_diner: { parts: ['sign_diner'], shapes: () => [C().cuboid(1.5, 0.4, 0.05)], mass: 24 }, sign_store: { parts: ['sign_store'], shapes: () => [C().cuboid(1.7, 0.4, 0.05)], mass: 24 },
  sign_garage: { parts: ['sign_garage'], shapes: () => [C().cuboid(1.7, 0.4, 0.05)], mass: 24 }, sign_motel: { parts: ['sign_motel'], shapes: () => [C().cuboid(1.5, 0.4, 0.05)], mass: 24 },
};

export function createBuilder({ G, physics, flock, land, scene, models }) {
  const pieces = new Set(), waiting = [];
  const Q = new THREE.Quaternion(), v = new THREE.Vector3(), batch = createBatch({ scene, models });
  void flock;

  /** look: which drawing of it. with: [[thing, x, y, z, turn], …] fixed to it */
  function piece(type, x, y, z, q, { on = [], need = 1, tint = null, b = null, look = null, with: more = [] } = {}) {
    const d = PIECES[type], h = Math.abs(Math.sin(x * 12.99 + z * 78.23 + y * 37.7) * 43758.5) % 1, name = look || (d.looks ? d.looks[(h * d.looks.length) | 0] : d.parts[0]), obj = batch.slot(name, tint), shapes = d.shapes();
    for (const [n, ax, ay, az, ry = 0] of more) { obj.carry(n, ax, ay, az, ry); const f = FURNISH[n]; if (f) { const [hx, hy, hz, ox, oy, oz] = f.solid, c = Math.cos(ry), k = Math.sin(ry); shapes.push(C().cuboid(hx, hy, hz).setTranslation(ax + ox * c + oz * k, ay + oy, az - ox * k + oz * c).setRotation({ x: 0, y: Math.sin(ry / 2), z: 0, w: Math.cos(ry / 2) }).setDensity(0)); } }
    const T = physics.thing({ shapes, obj, x, y, z, q: { x: q.x, y: q.y, z: q.z, w: q.w }, mass: d.mass, fixed: true, kind: 'piece', surface: d.surface || 'wood', noise: 0.8, angDamp: 0.5, data: { type, def: { loud: 0.8 }, r: 0.5, h: 0.1, on, need, up: [], loose: false, house: b, crushed: 0 } });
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
      const H = HOMES[id] || { look: {}, deck: [], on: {}, roof: [] }, coat = H.paint || tint, b = { id, x, z, rot, nx, nz, porch, pieces: [], lost: 0, falling: false, gone: false, hp: 3, t: 0 }; api.houses.push(b);
      Q.setFromAxisAngle(UP, rot); const base = Q.clone(); let g = -1e9; if (y === null) { for (let i = -nx; i <= nx; i += 1) for (let j = -nz; j <= nz + (porch ? 2 : 0); j += 1) { v.set(i, 0, j).applyQuaternion(base); g = Math.max(g, land.height(x + v.x, z + v.z)); } y = g + floor; } b.y = y; b.roofY = y + 2.4 + 0.12;
      const put = (type, lx, ly, lz, ry, o = {}) => { v.set(lx, 0, lz).applyQuaternion(base); const q = base.clone().multiply(new THREE.Quaternion().setFromAxisAngle(UP, ry)); if (o.pitch) q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), o.pitch)); return piece(type, x + v.x, y + ly, z + v.z, q, { tint: o.tint || (type === 'tin' ? [0.9 + Math.random() * 0.2, 0.9 + Math.random() * 0.15, 0.9 + Math.random() * 0.1] : coat), b, ...o }); };
      const rows = nz + (porch ? 1 : 0), X = (i) => -nx + 1 + 2 * i, Zz = (j) => -nz + 1 + 2 * j, st = {}, dk = {}, walls = [];
      for (let i = 0; i <= nx; i++) for (let j = 0; j <= rows; j++) st[`${i},${j}`] = put('stilt', -nx + 2 * i + (i === 0 ? 0.1 : i === nx ? -0.1 : 0), -0.78, -nz + 2 * j + (j === 0 ? 0.1 : j === rows ? -0.1 : 0), 0);
      for (let i = 0; i < nx; i++) for (let j = 0; j < rows; j++) dk[`${i},${j}`] = put('deck', X(i), 0, Zz(j), 0, { on: [st[`${i},${j}`], st[`${i + 1},${j}`], st[`${i},${j + 1}`], st[`${i + 1},${j + 1}`]], need: 2, with: H.deck.filter((f) => f[0] === i && f[1] === j).map(([, , n, fx, fz, a = 0]) => [n, fx, 0, fz, a]) });
      // front and back carry the boards that close the four corners
      const ends = (side, i) => (side === 'front' || side === 'back' ? [[side === 'front' ? 0 : nx - 1, -1, 0], [side === 'front' ? nx - 1 : 0, 1, Math.PI / 2]].filter((e) => e[0] === i).map(([, s, r]) => ['corner', s, 0, 0, r]) : []);
      const W = { w: 'wall', o: 'wall_win', d: 'wall_door' };
      // a wall with a bite out of it is open where it is bitten, so what it looks like says what it is
      const line = (s, f, side) => [...s].forEach((c, i) => { const l = H.look[side] && H.look[side][i]; if (W[c]) f(l === 'wall_bite' ? l : W[c], i); }), dress = (side, i) => ({ look: H.look[side] && H.look[side][i], with: (H.on[side] || []).filter((f) => f[0] === i).map(([, n, inside]) => (inside ? [n, 0, 0, -0.075, Math.PI] : [n, 0, 0, 0, 0])).concat(ends(side, i)) });
      line(front, (t, i) => walls.push([put(t, X(i), 0, nz, 0, { on: [dk[`${i},${nz - 1}`]], ...dress('front', i) }), i, nz - 1]), 'front'); line(back, (t, i) => walls.push([put(t, X(i), 0, -nz, Math.PI, { on: [dk[`${i},0`]], ...dress('back', i) }), i, 0]), 'back');
      line(left, (t, j) => walls.push([put(t, -nx, 0, Zz(j), -Math.PI / 2, { on: [dk[`0,${j}`]], ...dress('left', j) }), 0, j]), 'left'); line(right, (t, j) => walls.push([put(t, nx, 0, Zz(j), Math.PI / 2, { on: [dk[`${nx - 1},${j}`]], ...dress('right', j) }), nx - 1, j]), 'right');
      const posts = []; if (porch) for (let i = 0; i <= nx; i++) posts.push(put('post', -nx + 2 * i + (i === 0 ? 0.12 : i === nx ? -0.12 : 0), 0, nz + 1.86, 0, { on: [dk[`${Math.min(i, nx - 1)},${rows - 1}`]], tint: [1, 1, 1] }));
      b.roof = []; if (roof) for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const on = walls.filter(([, a, c]) => a === i && c === j).map((w) => w[0]); const more = walls.filter(([, a, c]) => Math.abs(a - i) + Math.abs(c - j) === 1).map((w) => w[0]); b.roof.push(put('tin', X(i), 2.4 + 0.09 + 0.02 * j, Zz(j), 0, { on: on.length ? on : more, need: 1, with: H.roof.filter((f) => f[0] === i && f[1] === j).map(([, , n, fx, fz]) => [n, fx, 0.03, fz, 0]) })); }
      if (porch && roof) for (let i = 0; i < nx; i++) b.roof.push(put('tin', X(i), 2.4 - 0.02, nz + 0.95, 0, { look: i % 3 ? 'tin_porch' : 'tin_porch_b', on: [posts[i], posts[i + 1]], pitch: 0.09, need: 1 }));
      if (facade !== null) { const fr = walls.filter(([, , c], k) => k < front.length).map((w) => w[0]); const fx = +facade === 1 ? 0 : +facade; b.facade = put('facade', fx, 2.44, nz + 0.05, 0, { on: fr, need: Math.max(1, fr.length - 1) }); if (sign) b.sign = put(sign, fx, 3.12, nz + 0.16, 0, { on: [b.facade], tint: [1, 1, 1] }); }
      if (steps && porch) put('step', X(Math.max(0, front.indexOf('d'))), -0.52, nz + 2.02, 0, { on: [], need: 0 });
      return b;
    },
    piece,
    update(dt) {
      for (let i = waiting.length - 1; i >= 0; i--) { const w = waiting[i]; w.t -= dt; if (w.t <= 0) { waiting.splice(i, 1); this.free(w.T, rnd(0.4) * w.T.mass, 0, rnd(0.4) * w.T.mass); } }
      for (const h of this.houses) if (h.falling && !h.gone) { h.t += dt; if (h.t > 0.6 && !h.dusted) { h.dusted = true; G.fx.ring(h.x, land.height(h.x, h.z), h.z, 1.8, 0.4); G.fx.burst(h.x, land.height(h.x, h.z), h.z, 1.4); G.vibe(h.x, h.z, 3, 'crash'); } if (h.t > 2) h.gone = true; }
    },
    clear() { for (const T of [...pieces]) T.remove(); waiting.length = 0; this.houses.length = 0; batch.dispose(); },
  };
  return api;
}

// ── every piece of every house in one draw call ──
// Pieces, and what is fixed to them, are copies in one batch: the card draws only those in
// view, and a town of five houses costs what one barrel does.
function createBatch({ scene, models }) {
  let B = null; const ids = new Map(), M = new THREE.Matrix4(), L = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1), white = new THREE.Color(1, 1, 1), tone = new THREE.Color();
  const find = (n) => { const g = models.out.town.getObjectByName(n) || models.out.home.getObjectByName(n); if (!g) throw new Error('build.js: nothing called ' + n); return g; };
  function start() { B = new THREE.BatchedMesh(64, 4096, 8192, find('wall').material); B.name = 'houses'; B.castShadow = B.receiveShadow = true; B.frustumCulled = false; B.sortObjects = false; scene.add(B); }
  /** room for one more, twice as much each time it runs out */
  function shape(n) { if (ids.has(n)) return ids.get(n); const g = find(n).geometry, nv = g.attributes.position.count, ni = g.index.count; while (B.unusedVertexCount < nv || B.unusedIndexCount < ni) B.setGeometrySize(B._maxVertexCount * 2, B._maxIndexCount * 2); const id = B.addGeometry(g); ids.set(n, id); return id; }
  function put(n, c) { if (!B) start(); const s = shape(n); if (B.instanceCount >= B.maxInstanceCount) B.setInstanceCount(B.maxInstanceCount * 2); const i = B.addInstance(s); B.setColorAt(i, c); return i; }
  return {
    slot(name, tint) {
      const own = put(name, tint ? tone.setRGB(...tint) : white), kids = []; let gone = false;
      return { position: new THREE.Vector3(), quaternion: new THREE.Quaternion(), scale: one, visible: true,
        carry(n, x, y, z, ry) { const m = new THREE.Matrix4().makeRotationY(ry); m.setPosition(x, y, z); kids.push([put(n, white), m]); },
        commit() { if (gone || !B) return; M.compose(this.position, this.quaternion, this.scale); B.setMatrixAt(own, M); B.setVisibleAt(own, this.visible); for (const [i, m] of kids) { B.setMatrixAt(i, L.multiplyMatrices(M, m)); B.setVisibleAt(i, this.visible); } },
        hide(h = true) { this.visible = !h; this.commit(); },
        parent: { remove() { if (gone || !B) return; gone = true; B.deleteInstance(own); for (const [i] of kids) B.deleteInstance(i); } } };
    },
    dispose() { if (B) { scene.remove(B); B.dispose(); B = null; } ids.clear(); },
  };
}
