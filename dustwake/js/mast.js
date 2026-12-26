// mast.js — the big mast on Dot's hill, sixty metres of it. While it stands it is a
// building: nine landings go round it like a stair, a ladder up to each. Then it goes over,
// with him on it, and lies across a valley, and the boards its cables ran on are a road.
// Then it starts to come apart, from the end behind him.
//
//   up      it stands. S.top is the last landing, where the box is
//   lean    let go(): it falls toward +z. He holds on (S.seat) and rides it down
//   down    lie(): it lies there. run(): the lengths behind him go, one after another
//
// One group turns about the north edge of its feet. A point is (x, how far up, z) in the
// mast's own axes; at(p) says where that is now.
import { smooth, clamp, rnd } from './util.js';
import { LEN, WIDE, THIN, PLAIN, COUNT, UP, DEEP } from './made/station.js';

/** where all this is: how high the top of the hill is, where the mast stands on it, where the hill stops and where the ground starts again */
export const TOP = 15, MAST = [0, 148], EDGE = 157, RIM = 200;
export const HIGH = LEN * COUNT, LANDINGS = 9, GAP = [8.0, 8.62];      // GAP: where some of the boards are missing, in lengths
/** half as wide as it is, so far up */
export const half = (y) => { const k = y / LEN - PLAIN; return k <= 0 ? WIDE : WIDE * THIN ** Math.floor(k) * (1 + (THIN - 1) * (k % 1)); };
const HOLES = { 3: [-0.15, 1.35], 7: [-0.15, 1.35] };

export function bigMast(G, W, { x: X, z: Z, y: Y }) {
  const T3 = G.THREE, R = G.physics.RAPIER.ColliderDesc, UPV = new T3.Vector3(0, 1, 0), XV = new T3.Vector3(1, 0, 0), v = new T3.Vector3(), q = new T3.Quaternion(), root = new T3.Group(), calm = !!G.cam.calm;
  root.position.set(X, Y, Z + WIDE); W.root.add(root); const part = (n, file = 'big') => { const g = G.models.group(file, n); g.traverse((m) => { m.castShadow = m.receiveShadow = true; }); return g; };
  const S = { state: 'up', a: 0, v: 0, t: 0, root, lengths: [], landings: [], cols: [], down: [], loose: [], seat: null, on: true, late: 0 };
  for (let i = 0; i < COUNT; i++) { const g = part((i % 2 ? 'bone' : 'red') + (i >= PLAIN ? 'thin' : '')), k = half(i * LEN) / WIDE; g.scale.set(k, 1, k); g.position.set(0, i * LEN, -WIDE); root.add(g); S.lengths.push({ g, i, home: g.position.clone(), size: k, gone: false, shake: 0 }); }
  const crown = part('crown'); crown.position.set(0, HIGH, -WIDE); root.add(crown); S.beacon = W.lamp(X, Y + HIGH + 5.3, Z, { color: 0xff3a20, power: 0, size: 9 }); S.mid = [2, 1].map((k) => W.lamp(X, Y + HIGH * k / 3, Z - half(HIGH * k / 3), { color: 0xff3a20, power: 0, size: 4 }));
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const f = part('foot'); f.position.set(X + a * WIDE, Y - 0.45, Z + b * WIDE); W.root.add(f); }

  // ── the way up ──
  const solid = (list, hx, hy, hz, px, py, pz, turn, who) => { v.set(px, py, pz); list.push(G.physics.fixed(R.cuboid(hx, hy, hz).setTranslation(X + v.x, Y + v.y, Z + v.z).setRotation(q.setFromAxisAngle(UPV, turn)), who)); };
  const iron = { kind: 'iron', surface: 'metal' }, grate = { kind: 'post', surface: 'metal' }, rung = { kind: 'post', surface: 'metal', ladder: true };       // the lens may look through a grating, not through the mast
  const stand = () => {
    if (S.cols.length) return; solid(S.cols, WIDE - 0.06, LEN * PLAIN / 2, WIDE - 0.06, 0, LEN * PLAIN / 2, 0, 0, iron);
    for (let n = 1; n <= LANDINGS; n++) {
      const turn = Math.PI + (n - 1) * Math.PI / 2, y = n * UP, c = Math.cos(turn), s = Math.sin(turn), put = (x0, x1, y0, y1, z0, z1, who) => { const x = (x0 + x1) / 2, z = WIDE + (z0 + z1) / 2; solid(S.cols, (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2, x * c + z * s, y + (y0 + y1) / 2, z * c - x * s, turn, who); }, E = WIDE + DEEP, h = HOLES[n];
      if (h) { put(-WIDE, h[0], -0.12, 0, 0, DEEP, grate); put(h[1], E, -0.12, 0, 0, DEEP, grate); } else put(-WIDE, E, -0.12, 0, 0, DEEP, grate);
      if (n < LANDINGS) { put(-WIDE, E, 0, 1.02, DEEP - 0.05, DEEP, grate); put(E - 0.05, E, 0, 1.02, 0, DEEP, grate); } else { put(-WIDE, E, 0, 1.02, DEEP - 0.05, DEEP, grate); put(E - 0.05, E, 0, 1.02, 0, DEEP, grate); put(WIDE, E, 0, 1.02, -0.03, 0.03, grate); }
      put(-WIDE - 0.08, -WIDE - 0.02, -UP + 0.05, 0, 0, DEEP, rung);
    }
  };
  for (let n = 1; n <= LANDINGS; n++) { const g = part(HOLES[n] ? 'broken' : 'landing'), turn = Math.PI + (n - 1) * Math.PI / 2; g.rotation.y = turn; g.position.set(Math.sin(turn) * WIDE, n * UP, Math.cos(turn) * WIDE - WIDE); root.add(g); S.landings.push({ g, home: g.position.clone(), turn }); }
  const box = part('box'); box.position.set(0.2, LANDINGS * UP, -WIDE * 2 - 0.07); box.rotation.y = Math.PI; root.add(box); S.box = box; stand();
  S.top = { x: X + 0.2, y: Y + LANDINGS * UP, z: Z - WIDE - 0.75 }; W.tall.push({ x: X, z: Z, r: 1.1, y1: Y + HIGH * 0.7 });
  // the wires that hold it up, from the ground to a third and two thirds of the way
  const wires = new T3.Group(); W.root.add(wires); const wm = new T3.LineBasicMaterial({ color: 0x15130f }); S.wires = []; for (let i = 0; i < 4; i++) for (const k of [0.36, 0.70]) { const a = Math.PI / 4 + i * Math.PI / 2, r = 15 + 5 * k, gx = X + Math.sin(a) * r, gz = Math.min(Z + 7.4, Z + Math.cos(a) * r), gy = G.land.height(gx, gz), g = new T3.BufferGeometry().setAttribute('position', new T3.Float32BufferAttribute(new Float32Array(9 * 3), 3)), l = new T3.Line(g, wm); l.frustumCulled = false; wires.add(l); S.wires.push({ l, k, end: [Math.sin(a) * half(HIGH * k), HIGH * k, Math.cos(a) * half(HIGH * k) - WIDE], foot: [gx, gy, gz], cut: 0, order: i * 2 + (k > 0.5 ? 1 : 0) }); if (k < 0.5) W.fixture('town', ['gatepost'], gx, gz, { rot: a, y: gy - 1.5, s: 0.6 }); }

  /** where a point of the mast is in the world */
  const at = (p, out = new T3.Vector3()) => out.set(p[0], p[1], p[2]).applyAxisAngle(XV, S.a).add(root.position);
  const settle = (L) => { L.g.position.copy(L.home); L.g.rotation.set(0, 0, 0); L.g.visible = true; L.gone = false; L.shake = 0; L.v = null; if (L.g.parent !== root) root.add(L.g); };
  const lamps = () => { at([0, HIGH + 5.35, -WIDE], v); Object.assign(S.beacon, { x: v.x, y: v.y, z: v.z }); S.beacon.s.position.copy(v); S.mid.forEach((l, i) => { const y = HIGH * (2 - i) / 3; at([0, y, -WIDE - half(y)], v); Object.assign(l, { x: v.x, y: v.y, z: v.z }); l.s.position.copy(v); }); };
  const wire = (dt) => { for (const w of S.wires) { if (w.cut) w.cut = Math.min(1, w.cut + dt * 0.9); at(w.end, v); const P = w.l.geometry.attributes.position, k = w.cut; w.l.visible = k < 1; for (let i = 0; i < 9; i++) { const u = i / 8, sag = Math.sin(u * Math.PI) * (0.5 + 9 * k), e = 1 - k; P.setXYZ(i, w.foot[0] + (v.x - w.foot[0]) * u * (e + (1 - e) * (1 - u)) , Math.max(w.foot[1] - 2, w.foot[1] + (v.y - w.foot[1]) * u * e - sag), w.foot[2] + (v.z - w.foot[2]) * u * (e + (1 - e) * (1 - u))); } P.needsUpdate = true; } };
  const clear = (l) => { for (const c of l) G.physics.drop(c); l.length = 0; };
  /** the road: a floor under each length that is still there */
  const pave = () => {
    clear(S.cols); clear(S.down); for (const L of S.lengths) { L.floor = []; const cuts = Math.floor(GAP[0]) === L.i ? [[GAP[1] - L.i, 1]] : [[0, 1]];
      for (const [a, b] of cuts) { const y0 = (L.i + a) * LEN, y1 = (L.i + b) * LEN, h0 = half(y0 + 0.001), h1 = half(y1 - 0.001), w = Math.min(0.98, half((y0 + y1) / 2)), t = Math.atan2(h0 - h1, y1 - y0); at([0, (y0 + y1) / 2, -WIDE - (h0 + h1) / 2 - 0.05], v); L.floor.push(G.physics.fixed(R.cuboid(w, 0.06, (y1 - y0) / 2 + 0.02).setTranslation(v.x, v.y - 0.01, v.z).setRotation(q.setFromAxisAngle(XV, t)), { kind: 'boards', surface: 'wood' })); }
      S.down.push(...L.floor); }
    // and the lattice under it, so that somebody who steps off the boards does not fall through iron
    for (const L of S.lengths) { const h = half((L.i + 0.5) * LEN); at([0, (L.i + 0.5) * LEN, -WIDE], v); const c = G.physics.fixed(R.cuboid(h * 0.96, h * 0.9, LEN / 2 - (L.i === Math.floor(GAP[0]) ? 1.35 : 0)).setTranslation(v.x, v.y - 0.12, v.z + (L.i === Math.floor(GAP[0]) ? 1.35 : 0)), iron); L.floor.push(c); S.down.push(c); }
  };
  const shed = (thrown) => { // the landings come off
    for (const [i, L] of S.landings.entries()) { if (!thrown) { L.g.visible = false; continue; } W.root.attach(L.g); S.loose.push({ g: L.g, v: new T3.Vector3(rnd(5), 1 + Math.random() * 4, 2 + rnd(2)), w: new T3.Vector3(rnd(3), rnd(2), rnd(3)), late: i * 0.03 }); } box.visible = false; };
  const boards = () => { const L = S.lengths[Math.floor(GAP[0])]; L.g.visible = true; };

  Object.assign(S, {
    at, half,
    /** where his boots are when it lies there: so far along it */
    road(up) { return at([0, up, -WIDE - half(up) - 0.11]); },
    /** as it was before anybody touched it */
    up() { clear(S.down); clear(S.cols); S.state = 'up'; S.a = S.v = S.t = 0; root.rotation.x = 0; S.loose.length = 0; for (const L of S.lengths) settle(L); for (const L of S.landings) { if (L.g.parent !== root) root.add(L.g); L.g.position.copy(L.home); L.g.rotation.set(0, L.turn, 0); L.g.scale.setScalar(1); L.g.visible = true; } for (const w of S.wires) w.cut = 0; box.visible = true; S.on = true; S.seat = null; stand(); lamps(); wire(0); },
    /** something has hit the foot of it */
    knock(k) { S.jolt = k; }, snap(n) { const w = S.wires.find((o) => o.order === n); if (w && !w.cut) { w.cut = 0.01; const e = G.earAt(w.foot[0], w.foot[2]); G.sfx.shotAt ? G.sfx.shotAt(e) : G.sfx.knock('metal', e, 1); G.sfx.twang(e); G.fx.dust(w.foot[0], w.foot[1], w.foot[2], 8, 1.2); } },
    /** over it goes, and he with it */
    go(P) { S.state = 'lean'; S.t = 0; S.a = 0.004; S.v = 0.03; clear(S.cols); const p0 = [P.x - X, P.y - Y, P.z - Z - WIDE], p1 = [0, LANDINGS * UP + 1.2, -WIDE * 2 - 0.11]; S.seat = { seat(Q, dt) { const k = smooth(0.5, 1.3, S.a), y = p0[1] + (p1[1] - p0[1]) * k; at([p0[0] + (p1[0] - p0[0]) * k, y, p0[2] + (p1[2] - p0[2]) * k], v); Q.x = v.x; Q.y = v.y; Q.z = v.z; if (dt) Q.yaw = Q.moveYaw = 0; }, hop() {}, lean: 0, v: 0, mast: true }; P.ride = S.seat; if (P.held) P.let(); },
    /** lying there, all of it, with nobody on it yet */
    lie(thrown = false) { S.state = 'down'; S.a = Math.PI / 2; S.v = 0; root.rotation.x = S.a; S.t = 0; S.running = false; S.on = false; S.loose.length = 0; for (const L of S.lengths) settle(L); boards(); shed(thrown); for (const w of S.wires) w.cut = w.cut || (thrown ? 0.01 : 1); pave(); lamps(); if (!thrown) wire(0); },
    /** and now it goes to pieces. when: seconds until the first length, each: seconds between them */
    run(when, each, from = 2, to = 11) { S.running = true; S.t = 0; for (const L of S.lengths) L.at = L.i >= from && L.i <= to ? when + (L.i - from) * each : 1e9; },
    /** the length that a place along the valley is on */
    under(z) { return S.lengths[clamp(Math.floor((z - root.position.z) / LEN), 0, COUNT - 1)]; },
    update(dt) {
      S.t += dt; S.jolt = Math.max(0, (S.jolt || 0) - dt * 0.9);
      if (S.state === 'lean') {
        // a stick on its end: slow, slow, and then not. In a headset, or if he has asked for less of it, it is the same fall without the shaking
        S.v += (0.62 * Math.sin(S.a + 0.05) + 0.02) * dt * 1.55; S.a += S.v * dt; const c = Math.floor(S.a * 7); if (c !== S.creak) { S.creak = c; G.sfx.groan(G.earAt(X, Z + 6), 0.6 + S.a * 0.5); }
        if (S.a >= Math.PI / 2) { const P = G.player; S.lie(true); if (P.ride === S.seat) { P.ride = null; const p = S.road(LANDINGS * UP + 1.2); P.place(p.x, p.y + 0.05, p.z, 0); P.yaw = P.moveYaw = 0; } S.bounce = calm ? 0 : 1; G.shake(1, undefined, undefined, true); const e = G.earAt(X, Z + 40); G.sfx.crash(e, 1.5); G.sfx.boom(e, 1); for (let i = 0; i < 8; i++) G.sfx.knock('metal', e, 1); for (const L of S.lengths) { const p = S.road((L.i + 0.5) * LEN), y = G.land.height(p.x, p.z); if (p.y - y < 5) { G.fx.burst(p.x, y, p.z, 1.6); G.fx.dust(p.x + rnd(2), y, p.z, 12, 2.4); } G.fx.spark(p.x + rnd(1), p.y - 0.5, p.z + rnd(2), 8, 4); } if (S.onDown) S.onDown(); }
      } else if (S.state === 'down' && S.running) for (const L of S.lengths) {
        if (L.gone || S.t < L.at - 0.75) continue; if (S.t < L.at) { if (!L.shake) { G.sfx.groan(G.earAt(X, root.position.z + (L.i + 0.5) * LEN), 1); G.fx.spark(X + rnd(1), Y + 3, root.position.z + L.i * LEN, 14, 4); } L.shake = 1 - (L.at - S.t) / 0.75; continue; }
        L.gone = true; L.shake = 0; for (const c of L.floor) G.physics.drop(c); W.root.attach(L.g); S.loose.push({ g: L.g, v: new T3.Vector3(rnd(0.6), 0, rnd(0.6)), w: new T3.Vector3(0.35 + Math.random() * 0.5, rnd(0.3), rnd(0.6)), late: 0, big: true }); G.sfx.crash(G.earAt(X, root.position.z + L.i * LEN), 0.7); G.shake(0.3, X, root.position.z + L.i * LEN, true);
      }
      for (const o of S.loose) { if (o.done || (o.late -= dt) > 0) continue; o.v.y -= 15 * dt; o.g.position.addScaledVector(o.v, dt); o.g.rotateOnWorldAxis(XV, o.w.x * dt); o.g.rotateOnWorldAxis(UPV, o.w.y * dt); const p = o.g.position, y = G.land.height(p.x, p.z); if (p.y < y - 0.4) { if (!o.hit) { o.hit = true; G.fx.dust(p.x, y, p.z, o.big ? 22 : 8, o.big ? 3 : 1.4); G.sfx.thud(G.earAt(p.x, p.z), o.big ? 1 : 0.6, 'sand'); if (o.big) { G.fx.ring(p.x, y, p.z, 2, 0.5); G.sfx.knock('metal', G.earAt(p.x, p.z), 1); } } o.v.multiplyScalar(Math.exp(-7 * dt)); o.v.y = Math.min(o.v.y, -0.2); o.w.multiplyScalar(Math.exp(-6 * dt)); if (p.y < y - 1.6) o.done = true; } }
      const blink = S.on && G.time % 1.8 < 0.9; S.beacon.on = blink; for (const l of S.mid) l.on = S.on && !blink; if (S.wires.some((w) => w.cut > 0 && w.cut < 1) || S.state === 'lean') wire(dt);
    },
    draw() {
      if (S.state === 'lean' || S.wobble) lamps(); let a = S.a; S.wobble = false; if (S.jolt > 0.01) { a += (calm ? 0.2 : 1) * 0.02 * S.jolt * Math.sin(G.time * 21); S.wobble = true; } root.rotation.x = a;
      if (S.bounce > 0.01) { S.bounce *= 0.93; root.rotation.x = S.a - 0.012 * S.bounce * Math.abs(Math.sin(G.time * 9)); }
      for (const L of S.lengths) if (!L.gone && L.shake > 0) { L.g.position.set(L.home.x + rnd(0.03) * L.shake, L.home.y, L.home.z + rnd(0.05) * L.shake); L.g.rotation.z = 0.03 * L.shake * Math.sin(G.time * 40 + L.i); }
    },
  });
  wire(0); G.drawn.push({ draw: () => S.draw() }); return S;
}
