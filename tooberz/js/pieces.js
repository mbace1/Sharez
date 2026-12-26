// SET PIECES — the one thing on each World Tour level that you tell people about afterwards.
//
// A level's `pieces(R)` returns two lists of plain data, and this file does all the physics:
//
//   moving   things that go their own way whatever you do: a herd, a paw, a tram, a whale.
//     id, s            what it is, and where on the river
//     wake             metres ahead of the leader at which its clock starts (always: 1 for "since the start")
//     every            seconds until it does it again; 0 is once
//     until            metres behind the last racer at which it stops
//     warn             seconds of showing off before any of it can touch you (the tests hold it to that)
//     bodies           [{ parts, pose(tau, at, run), r, clear }]. pose writes x y z yaw pitch roll for that
//                      second and nothing else: same second, same place. r is how wide a berth the
//                      bots give it, clear is how high above the water it is harmless
//     act              (tau, before, sim, piece): what it does to the WATER as its clock passes a moment
//   afloat   rafts and boats: real bodies on the live water, on a slack mooring. Bump them.
//     s, u, yaw, hx, hy, hz (half sizes), m (kg), parts, hold (how short the mooring is), drift (m/s), to
//     folk: 1          somebody lives on it, and has a temper (folk.js)
//
// Rope swings (swings.js), springboards, swinging decks and saloon doors (party.js) are lists of their own in the
// level, and come through here so that everybody draws them.
//
// Parts marked `hard` in the level's marks (piers, posts, a hollow trunk) are fixed, and solid too.
// Every clock here is the sim's own, so a seed always gives the same race.

import { placed, quat, qmul, turn, heading, clamp } from './parts.js?v=25';
import { folk } from './folk.js?v=25';
import { Swings } from './swings.js?v=25';
import { Party } from './party.js?v=25';
import { Pool } from './pool.js?v=25';

const DT = 1 / 60;
const rest = () => ({ x: 0, y: -50, z: 0, yaw: 0, pitch: 0, roll: 0 });
const facing = a => qmul(quat(0, a.yaw, 0), quat(a.pitch, 0, a.roll));
// q and -q are one way of facing, but not to the solver: a yaw that wraps from 5 to -1.28 was a whole turn in one tick, and whoever stood by the buffalo left at 30 m/s
const same = (q, was) => q.x * was.x + q.y * was.y + q.z * was.z + q.w * was.w < 0 ? { x: -q.x, y: -q.y, z: -q.z, w: -q.w } : q;
/** did the clock pass `when` in this step? */
export const passed = (before, tau, when) => before < when && tau >= when;

function collider(RAPIER, p, group) {
  const D = RAPIER.ColliderDesc;
  let c;
  if (p.k === 'ball' && p.sx === p.sy && p.sy === p.sz) c = D.ball(p.sx);
  else if (p.k === 'ball') {                                 // an egg: a hull of rings
    const v = []; for (let i = 0; i <= 6; i++) { const a = Math.PI * i / 6; for (let j = 0; j < 10; j++) { const b = j * Math.PI / 5; v.push(p.sx * Math.sin(a) * Math.cos(b), p.sy * Math.cos(a), p.sz * Math.sin(a) * Math.sin(b)); } }
    c = D.convexHull(Float32Array.from(v));
  } else if (p.k === 'cyl') c = D.cylinder(p.sy, Math.max(p.sx, p.sx * (p.top ?? 1)));
  else if (p.k === 'cone') c = D.cone(p.sy, p.sx);
  else c = D.cuboid(p.sx, p.sy, p.sz);
  return c.setTranslation(p.x, p.y, p.z).setRotation(p.q).setRestitution(.35).setFriction(.25).setCollisionGroups(group);
}

export class Pieces {
  constructor(sim, RAPIER, group) {
    this.sim = sim; this.RAPIER = RAPIER; this.group = group;
    const R = sim.river, set = R.level.pieces?.(R) || {};
    this.swings = R.level.ropes ? new Swings(sim, R.level.ropes) : null;
    const Q = R.level.pool, afloat = [...(set.afloat || []), ...(Q ? Q.boats : [])];
    this.pool = Q ? new Pool(sim, Q) : null;
    this.party = R.level.pads || R.level.decks || R.level.doors ? new Party(sim, R.level) : null;
    this.list = [...(set.moving || []), ...(this.swings?.pieces() || []), ...(this.party?.pieces() || []), ...(this.pool?.pieces() || [])].map((p, i) => ({ wake: 50, every: 0, until: 26, warn: 0, ...p, i, on: p.always ? 0 : -1, tau: p.always ? 0 : -1, run: 0, done: false, met: new Map(),
      bodies: p.bodies.map(b => ({ ...b, at: rest(), q: null, body: null, cols: [] })) }));
    for (const p of this.list) for (const b of p.bodies) { b.pose(0, b.at, 0); b.q = facing(b.at); }
    this.rafts = afloat.map((b, i) => ({ hx: 1.4, hy: .3, hz: 1.9, m: 30, yaw: 0, hold: .9, drift: 0, ...b, i, home: b.s, body: null, gone: false }));
    for (const b of this.rafts) this._moor(b);
    this.party?.hang(RAPIER, group);
    // what stands in the river for good
    this.posts = [];
    const fixed = sim.world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
    for (const m of placed(R).marks) {
      const q = quat(0, m.yaw, 0); let any = 0;
      for (const p of m.parts) if (p.hard) {
        const v = turn(q, p.x * m.k, p.y * m.k, p.z * m.k); any = 1;
        sim.world.createCollider(collider(RAPIER, { ...p, x: v.x + m.x, y: v.y + m.y, z: v.z + m.z, sx: p.sx * m.k, sy: p.sy * m.k, sz: p.sz * m.k, q: qmul(q, p.q) }, group), fixed);
      }
      if (any && m.r) this.posts.push({ x: m.x, z: m.z, r: m.r });
    }
    this.ticks = 0;
  }
  _moor(b) { const R = this.sim.river, s = b.home; b.x = R.cx(s) + b.u; b.z = -s; b.turn = heading(R, s) + b.yaw; }

  _wake(p) {
    const { sim, RAPIER } = this;
    for (const b of p.bodies) {
      const solid = b.parts.filter(k => k.hard); if (!solid.length) continue;
      b.body = sim.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(b.at.x, b.at.y, b.at.z).setRotation(b.q));
      b.cols = solid.map(k => sim.world.createCollider(collider(RAPIER, k, this.group), b.body));
    }
  }
  _sleep(p) { for (const b of p.bodies) if (b.body) { this.sim.world.removeRigidBody(b.body); b.body = null; b.cols = []; } p.done = true; }

  step(still) {
    const { sim } = this, R = sim.river, lead = sim.leadS, tail = sim.tailS;
    this.ticks++;
    for (const p of this.list) {
      if (p.done) continue;
      if (tail > p.s + p.until) { this._sleep(p); continue; }
      const live = p.bodies.some(b => b.body);
      if (!live && !p.woken && p.s - lead < p.wake + 12 && sim.phase === 'run') { this._wake(p); p.woken = true; }
      if (p.on < 0 && sim.phase === 'run' && p.s - lead < p.wake) { p.on = sim.clock; sim.events.push({ t: 'piece', id: p.id, what: 'starts' }); }
      if (p.on < 0) continue;
      const since = sim.clock - p.on, run = p.every ? Math.floor(since / p.every) : 0, before = run === p.run ? p.tau : -1;
      p.run = run; p.tau = since - run * p.every;
      for (const b of p.bodies) {
        const ox = b.at.x, oy = b.at.y, oz = b.at.z;
        b.pose(p.tau, b.at, run); b.q = same(facing(b.at), b.q);
        if (!b.body) continue;
        if (Math.hypot(b.at.x - ox, b.at.y - oy, b.at.z - oz) > .8) { b.body.setTranslation(b.at, true); b.body.setRotation(b.q, true); }      // back to its mark for the next go
        else { b.body.setNextKinematicTranslation(b.at); b.body.setNextKinematicRotation(b.q); }
      }
      if (p.act && p.woken) p.act(p.tau, before, sim, p);
      if (this.ticks % 3 === 0 && p.woken) this._felt(p);
    }
    for (const b of this.rafts) this._raft(b, still, lead, tail, R);
    if (!still) { this.swings?.step(); this.party?.step(); this.pool?.step(); }
    for (const d of this.party?.doors || []) { this.party._swung(); if (this.ticks % 3 === 0) { d.run = Math.floor(sim.clock / 1.5); this._felt(d, 'door'); } }
  }

  // who has been touched, once each time it comes round
  _felt(p, what = 'hit') {
    const { sim } = this, W = sim.world;
    for (const b of p.bodies) for (const c of b.cols) W.contactPairsWith(c, o => {
      const h = o.parent()?.handle, t = sim.tubers.find(t => t.rider.handle === h || t.tube?.body.handle === h);
      if (!t || t.finished || p.met.get(t.id) === p.run) return;
      let real = false; W.contactPair(c, o, m => { if (m.numContacts() > 0) real = true; });
      if (!real) return;
      p.met.set(t.id, p.run);
      const q = t.rider.translation(); sim.events.push({ t: 'piece', id: p.id, what, who: t.id, x: q.x, y: q.y, z: q.z });
    });
  }

  _raft(b, still, lead, tail, R) {
    if (b.gone) return;
    const { sim, RAPIER } = this, W = sim.world;
    if (!b.body) {
      if (b.home - lead > 60 || sim.phase !== 'run' && b.home > R.START_S + 60) return;
      b.body = W.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(b.x, sim.water.height(b.x, b.z) + .1, b.z).setRotation(quat(0, b.turn, 0)).setAngularDamping(1.4).setCanSleep(false));
      b.col = W.createCollider(RAPIER.ColliderDesc.cuboid(b.hx, b.hy, b.hz).setMass(b.m).setRestitution(.4).setFriction(.2).setCollisionGroups(this.group), b.body);
      return;
    }
    if (b.home < tail - 34) { W.removeRigidBody(b.body); b.body = null; b.gone = true; return; }
    if (b.drift && !still && b.home < (b.to ?? 1e9)) { b.home += b.drift * DT; this._moor(b); }
    if ((this.ticks + b.i) % 5 === 0) this._felt({ id: b.id || 'raft', run: 0, met: b.met ||= new Map(), bodies: [{ cols: [b.col] }] }, 'bump');
    if (b.folk && !still) folk(b, sim, this.ticks);
    const p = b.body.translation(), q = b.body.rotation(), v = b.body.linvel(), w = b.body.angvel();
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const c = turn(q, sx * (b.hx - .25), 0, sz * (b.hz - .25));
      sim._float(b.body, p.x + c.x, p.y + c.y, p.z + c.z, .42, b.m / 4, .3, .9, 3.2, .22, still);
    }
    const f = turn(q, 0, 0, 1), yaw = Math.atan2(f.x, f.z), off = Math.atan2(Math.sin(b.turn - yaw), Math.cos(b.turn - yaw));
    const k = b.m * DT, pull = (d, u) => clamp(b.hold * d, -7, 7) - .5 * u;
    b.body.applyImpulse({ x: pull(b.x - p.x, v.x) * k, y: 0, z: pull(b.z - p.z, v.z) * k }, true);
    b.body.applyTorqueImpulse({ x: 0, y: (clamp(off, -1, 1) * 2.2 - .6 * w.y) * k * (b.hx * b.hx + b.hz * b.hz) * .4, z: 0 }, true);
  }

  // Where a bot goes to get past. Everything ahead within a few lengths becomes a stretch of river
  // that is taken; it makes for the nearest free one. One in four never looks up until it is close.
  steer(t, s, u, want) {
    const R = this.sim.river, v = clamp(-(t.tube?.body || t.rider).linvel().z, 3, 20), T = this._tmp ||= rest(), B = this._ahead ||= [];
    B.length = 0;
    const add = (x, z, r, look) => { const ds = -z - s, a = Math.abs(x - R.cx(-z)); if (ds > -r - 1 && ds < look && a < R.halfW(-z) + r) B.push({ ds: Math.max(0, ds), u: x - R.cx(-z), r }); };
    for (const p of this.list) if (p.on >= 0 && !p.done) {
      const look = (t.id * 7 + p.i * 3 + p.run) % 4 === 0 ? 8 : 26;
      for (const b of p.bodies) if (b.r) {
        const ds = -b.at.z - s; if (ds < -6 || ds > look + 6) continue;
        const then = p.tau + clamp(ds / v, 0, 4); if (p.every && then > p.every) continue;
        b.pose(then, T, p.run); if (T.y - R.surfY(-T.z) > (b.clear ?? 1e9)) continue;
        add(T.x, T.z, b.r, look);
      }
    }
    for (const b of this.rafts) if (b.body) { const q = b.body.translation(); add(q.x, q.z, Math.max(b.hx, .7 * b.hz), 16); }
    for (const b of this.posts) add(b.x, b.z, b.r, 22);
    if (!B.length) return want;
    let first = 1e9; for (const b of B) first = Math.min(first, b.ds);
    const hw = R.halfW(s + first) - 1.5, row = B.filter(b => b.ds < first + 4).map(b => [b.u - b.r - 1.5, b.u + b.r + 1.5]).sort((a, b) => a[0] - b[0]);
    if (!row.some(([a, b]) => want > a && want < b || u > a && u < b)) return want;
    let best = want, cost = 1e9, edge = -hw;
    const gap = (a, b) => { if (b - a < .3) return; const x = clamp(want, a, b), y = clamp(u, a, b), c = Math.abs(y - u) + .3 * Math.abs(x - y); if (c < cost) { cost = c; best = clamp(y + (x - y) * .3, a, b); } };
    for (const [a, b] of row) { gap(edge, Math.min(a, hw)); edge = Math.max(edge, b); }
    gap(edge, hw);
    return best;
  }
  free() {}
}
