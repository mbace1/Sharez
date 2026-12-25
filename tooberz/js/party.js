// THE PARTY KIT — bamboo that throws you about. A level lists what it has:
//
//   pads:  [{ s, u }]                     a springboard on a raft. Ride over it and it throws you on to the next
//                                         thing in line: another board, a swinging deck, or just a long way
//   decks: [{ s, u, H, L, A, T }]         a platform on four ropes under a bamboo gantry (H up, ropes L long). It waits
//                                         for you, pulled back A rad. A board throws you up on it and off it goes, over
//                                         the heads of the others, throws everybody off at the top, and comes back
//   doors: [{ s, w, h, y, m, k, c }]      two leaves on real hinges, w wide each (h half high, y up; m kg, k spring, c drag). They swing when you hit them, and they
//                                         swing back at whoever is behind you
//
// Once it has left, a deck only follows the clock, so a board knows where it will be when you come down.
// Rules only, on the sim's clock: the same seed is the same race, and bots get what people get.
import { tailOf } from './pool.js?v=25';
import { limb, cyl, box, heading, clamp, quat, qmul } from './parts.js?v=25';

const DT = 1 / 60, G = 14, FLAT = { x: 0, y: 0, z: 0, w: 1 };
export const PAD = {
  w: 1.7, l: 1.5, up: 1.1,      // half its size, and how near the water you have to be
  lift: 5.8, high: 7.8,         // m/s up; and if you hop as you touch it
  gain: 1, over: 2.2, most: 13, // m/s along: what you came with and this, or what the water does and this
  turn: .7,                     // how much of the way to the next one it points you: the rest is your own doing
  again: .6, hop: .4, look: 15, // seconds before it takes you again; how long ago a hop still counts; how far on is `next`
};
export const DECK = {
  w: 2.75, l: 1.55, thick: .16, // half its size
  high: 1.1, seat: .5,          // how far above it still counts as landing on it, and where a tube sits
  help: 22,                     // m/s2 of help on the way up
  wait: .5,                     // seconds it hangs on for whoever is right behind the first
  fling: 12.8, lift: 4.4, gain: 2.5, over: 4.5, most: 17,      // letting go: the same bargain as a rope swing
  slots: [0, -1.9, 1.9], H: 8.3, L: 6.4, A: .62, T: 4.6,
};
const TAU = Math.PI * 2, BAMBOO = '#c9a24e', OLD = '#a5803c', ROPE = '#e6cb95';
/** where a deck is at time t: the angle, and how fast it is changing. Until somebody lands on it, it only sways a little */
export const swing = (d, t) => {
  const a = (t - d.left) / d.T * TAU; if (a >= 0 && a < TAU) return { th: -d.A * Math.cos(a), w: d.A * TAU / d.T * Math.sin(a), at: a };
  return { th: -d.A + .035 * (1 - Math.cos((a - TAU) * 1.4)), w: 0, at: 0 };
};

const boardParts = () => [box(0, .02, 0, 1.75, .16, 1.55, OLD), ...[-1.4, -.7, 0, .7, 1.4].map(x => limb([x, .16, 1.6], [x, .62, -1.75], .17, BAMBOO)), limb([-1.7, .3, .9], [1.7, .3, .9], .09, '#e23f6a'), limb([-1.7, .56, -1.3], [1.7, .56, -1.3], .09, '#e23f6a')];
const deckParts = () => [...[-1.2, -.6, 0, .6, 1.2].map(z => limb([-DECK.w, 0, z], [DECK.w, 0, z], DECK.thick, BAMBOO)), ...[-2.3, 0, 2.3].map(x => limb([x, -.18, -DECK.l], [x, -.18, DECK.l], .11, OLD)), limb([-DECK.w, .55, -DECK.l], [-DECK.w, .55, DECK.l], .07, '#e23f6a'), limb([DECK.w, .55, -DECK.l], [DECK.w, .55, DECK.l], .07, '#e23f6a')];
/** a batwing leaf, w wide and 2h high round its own middle; k is the side its hinge is on. As big as what you hit */
const leafParts = (w, h, k) => [box(k * (w / 2 - .22), 0, 0, .22, h, .16, '#8a4a28'), box(-k * (w / 2 - .22), -.1, 0, .22, h - .1, .16, '#8a4a28'), box(0, h * .92, 0, w / 2, .2, .15, '#a85e32', { rz: k * .06 }), box(0, -h + .22, 0, w / 2, .22, .15, '#a85e32'), box(0, -.05, 0, w / 2, .18, .15, '#a85e32'), ...Array.from({ length: 9 }, (_, i) => box(0, -h * .8 + i * h * .195, 0, w / 2 - .3, .1, .07, i % 2 ? '#c9824a' : '#b8703c', { rx: .5 })), box(-k * (w / 2 - .7), .3, .17, .32, .5, .05, '#ffc832')];
const ropeParts = L => [-1, 1].map(k => limb([k * (DECK.w - .1), 0, 0], [k * (DECK.w - .1), -L, 0], .06, ROPE));

export class Party {
  constructor(sim, L) {
    const R = sim.river; this.sim = sim;
    this.pads = (L.pads || []).map((p, i) => ({ ...p, i, x: R.cx(p.s) + p.u, z: -p.s, yaw: heading(R, p.s), met: new Map(), hit: -9 }));
    this.decks = (L.decks || []).map((d, i) => { const k = { H: DECK.H, L: DECK.L, A: DECK.A, T: DECK.T, left: -99, ...d }, yaw = heading(R, d.s); return { ...k, i, x: R.cx(d.s) + d.u, y: R.surfY(d.s) + k.H, z: -d.s, yaw, fx: -Math.sin(yaw), fz: -Math.cos(yaw), who: [] }; });
    // what each board points at: the deck in front of it, or the next board
    for (const p of this.pads) { const on = q => q.s > p.s + 3 && q.s < p.s + PAD.look && Math.abs(q.u - p.u) < 4.5; p.deck = this.decks.find(on) || null; p.next = this.pads.find(on) || (L.pool && on(L.pool.giant) ? tailOf(sim.river) : null); }
    this.doors = (L.doors || []).map((d, i) => ({ w: 8, h: 2.2, y: 2.6, m: 9, k: 7, c: 1.3, ...d, id: 'doors', i, done: false, leaves: [] }));
  }
  /** boards and decks as moving pieces with no body: somewhere to be drawn. (The drawing may bend them.) */
  pieces() {
    const spot = (o, t) => { const h = this.sim.river.waterY(o.x, o.z, t); return h; };
    return [
      ...this.pads.map(p => ({ id: 'board', board: p, s: p.s, always: 1, until: 30, bodies: [{ parts: boardParts(), pose(tau, a) { a.x = p.x; a.z = p.z; a.y = spot(p, tau); a.yaw = p.yaw; a.pitch = a.roll = 0; } }] })),
      ...this.decks.map(d => ({ id: 'deck', deck: d, s: d.s, always: 1, until: 30, bodies: [
        { parts: deckParts(), pose(tau, a) { const { th } = swing(d, tau), f = Math.sin(th) * d.L; a.x = d.x + d.fx * f; a.z = d.z + d.fz * f; a.y = d.y - Math.cos(th) * d.L; a.yaw = d.yaw; a.pitch = a.roll = 0; } },
        ...[-1, 1].map(k => ({ parts: ropeParts(d.L), rope: k, pose(tau, a) { const o = -k * (DECK.l - .15); a.x = d.x + d.fx * o; a.z = d.z + d.fz * o; a.y = d.y; a.yaw = d.yaw; a.pitch = swing(d, tau).th; a.roll = 0; } })),
      ] })),
    ];
  }

  // ── bots: about half of them go looking for the next board ──
  fancies(t, p) { return (t.id * 3 + this.sim.seed + (p.s / 40 | 0)) % 5 < 3; }
  steer(t, s, want) {
    const Q = this.sim.river.level.pool; if (Q && s > Q.s - 26 && s < Q.to) return want;
    const p = this.pads.find(p => p.s > s + .5 && p.s < s + 22); if (p && !t.grip && this.fancies(t, p)) return p.u;
    return want;
  }
  /** what a card can say about it */
  word(t) { return t.deck ? 'WHEEEE!' : t.loft ? 'UP YOU GO!' : ''; }

  step() {
    const { sim } = this; if (sim.phase !== 'run') return;
    for (const d of this.decks) if (d.who.length) this._carry(d);
    for (const t of sim.tubers) {
      if (t.padT > 0) { t.padT -= DT; if (t.seated) sim._orient(t.tube.body, FLAT, 1, 60, 12); }
      if (t.loft) this._home(t);
      if (!t.seated || t.finished || t.bubbleT > 0 || t.rope || t.deck || t.grippedBy) continue;
      const p = t.tube.body.translation(), s = -p.z; let v = null;
      if (t.padT > 0) for (const d of this.decks) if (Math.abs(d.s - s) < 8 && this._land(d, t, p, v ||= t.tube.body.linvel())) break;
      if (t.deck) continue;
      for (const q of this.pads) {
        if (Math.abs(q.s - s) > 3) continue;
        const dx = p.x - q.x, dz = p.z - q.z, c = Math.cos(q.yaw), n = Math.sin(q.yaw), across = dx * c - dz * n, along = dx * n + dz * c;
        if (Math.abs(across) > PAD.w + .35 || Math.abs(along) > PAD.l) continue;
        v ||= t.tube.body.linvel(); if (v.y > 1.8 || p.y - sim.water.height(q.x, q.z) > PAD.up || sim.clock - (q.met.get(t.id) ?? -9) < PAD.again) continue;
        this._throw(t, q, p, v); break;
      }
    }
  }
  _throw(t, q, p, v) {
    const { sim } = this, R = sim.river, hop = t.hopCool > 1.5 - PAD.hop; q.met.set(t.id, sim.clock); q.hit = sim.clock;
    const f = sim.water.flow(p.x, p.z, this._f ||= {}); let up = hop ? PAD.high : PAD.lift, T = 2 * up / G + .05, tx, tz, F = 0;
    const d = q.deck && this._meet(q.deck, p, v);
    if (d) { ({ up, T } = d); if (!q.deck.who.length && sim.clock > q.deck.left + q.deck.T) q.deck.left = sim.clock + T + DECK.wait; t.loft = { d: q.deck, at: sim.clock + T, x: d.x, y: d.y, z: d.z, u: d.u }; tx = d.x - p.x; tz = d.z - p.z; F = Math.hypot(tx, tz) / T; }
    else { const n = q.deck ? null : q.next, s1 = n ? n.s : q.s + 9; tx = (n ? n.x : R.cx(s1) + q.u) - p.x; tz = -s1 - p.z; }
    const far = Math.hypot(tx, tz) || 1, ux = tx / far, uz = tz / far, came = v.x * ux + v.z * uz, cur = f.x * ux + f.z * uz;
    if (!d) { F = clamp(Math.max(came + PAD.gain, cur + PAD.over), 0, PAD.most); if (q.next && !q.deck) F = clamp((far - .6) / T, F - 2, PAD.most); }
    // your own sideways speed is yours: the board only takes some of it (all of it, when it is throwing you up on a deck)
    const k = d ? 0 : 1 - PAD.turn, w = { x: ux * F + (v.x - came * ux) * k, y: up, z: uz * F + (v.z - came * uz) * k };
    t.tube.body.setLinvel(w, true); t.rider.setLinvel(w, true); t.padT = T + .15;
    sim.water.splash(q.x, q.z, .3, 4, 1.2);
    sim.events.push({ t: 'party', what: 'bounce', who: t.id, i: q.i, deck: !!d, high: hop || !!d, x: p.x, y: p.y, z: p.z });
  }
  /** on the way to a deck: a hand under you, no stronger than a good shove from somebody can undo */
  _home(t) {
    const { sim } = this, a = t.loft, left = a.at - sim.clock; if (!t.tube) { t.loft = null; return; } const p = t.tube.body.translation(); if (left < .06 || t.deck || !t.seated || t.finished || t.bubbleT > 0 || t.grippedBy || Math.hypot(a.x - p.x, a.z - p.z) > 22) { t.loft = null; return; }
    const v = t.tube.body.linvel(), M = DECK.help * DT, n = { x: (a.x - p.x) / left - v.x, y: (a.y - p.y) / left + G / 2 * left - v.y, z: (a.z - p.z) / left - v.z }, k = Math.min(1, M / (Math.hypot(n.x, n.y, n.z) || 1));
    for (const b of [t.tube.body, t.rider]) { const w = b.linvel(); b.setLinvel({ x: w.x + n.x * k, y: w.y + n.y * k, z: w.z + n.z * k }, true); }
  }
  /** can this board put you on that deck? Only while the deck is on its way forward when you come down */
  _meet(d, p, v) {
    const taken = [...d.who.map(t => t.deckU), ...this.sim.tubers.filter(t => t.loft?.d === d).map(t => t.loft.u)], u = DECK.slots.find(u => !taken.includes(u)); if (u === undefined) return null;      // full up
    let best = null, cost = 1e9; const t0 = this.sim.clock;
    for (let T = .7; T < 1.45; T += .05) {
      const { th, at } = swing(d, t0 + T); if (at > 1.5) continue;
      const f = Math.sin(th) * d.L, x = d.x + d.fx * f - d.fz * u, z = d.z + d.fz * f + d.fx * u, y = d.y - Math.cos(th) * d.L + DECK.seat, up = (y - p.y + G / 2 * T * T) / T, F = Math.hypot(x - p.x, z - p.z) / T;
      if (up < G * T * .55 || up > 11 || F > 14 || F < 3) continue;                           // coming down on it, not up through it
      const c = Math.abs(F - Math.hypot(v.x, v.z)) + .5 * T; if (c < cost) { cost = c; best = { up, T, x, y, z, u }; }
    }
    return best;
  }
  _land(d, t, p, v) {
    if (v.y > 1.5 || d.who.length >= DECK.slots.length) return false;
    const { th, at } = swing(d, this.sim.clock); if (at > 1.8) return false;
    const f = Math.sin(th) * d.L, x = p.x - d.x - d.fx * f, z = p.z - d.z - d.fz * f, y = p.y - (d.y - Math.cos(th) * d.L);
    if (Math.abs(x * -d.fz + z * d.fx) > DECK.w + .6 || Math.abs(x * d.fx + z * d.fz) > DECK.l + .9 || y < -.35 || y > DECK.high) return false;
    const free = DECK.slots.filter(u => !d.who.some(o => o.deckU === u)), across = x * -d.fz + z * d.fx;
    t.deckU = free.reduce((a, b) => Math.abs(b - across) < Math.abs(a - across) ? b : a); t.deck = d; t.deckT = 0; t.padT = 0; t.loft = null; if (!d.who.length && this.sim.clock > d.left + d.T) d.left = this.sim.clock + DECK.wait; d.who.push(t);      // it had stopped: off it goes again
    this.sim.events.push({ t: 'party', what: 'deck', who: t.id, i: d.i, x: p.x, y: p.y, z: p.z });
    return true;
  }
  _carry(d) {
    const { sim } = this, { th, w, at } = swing(d, sim.clock), f = Math.sin(th) * d.L, c = Math.cos(th), V = w * d.L, vx = d.fx * V * c, vy = V * Math.sin(th), vz = d.fz * V * c, x = d.x + d.fx * f, y = d.y - c * d.L + DECK.seat, z = d.z + d.fz * f;
    const top = at > 2.75;
    for (const t of [...d.who]) {
      t.deckT += DT;
      const q = t.rider.translation(), gone = !t.seated || t.finished || t.bubbleT > 0 || t.grippedBy || Math.hypot(q.x - x, q.z - z) > 6;      // airlifted off it: let go
      if (gone || top) {
        d.who.splice(d.who.indexOf(t), 1); t.deck = null; if (gone) continue;
        const R = sim.river, p = t.tube.body.translation(), s = d.s + 18, tx = R.cx(s) + d.u * .5 + t.deckU * .6 - p.x, tz = -s - p.z, far = Math.hypot(tx, tz) || 1, q = sim.water.flow(R.cx(d.s + 12) + d.u, -d.s - 12, this._f ||= {}), F = clamp(Math.max(DECK.fling, q.x * tx / far + q.z * tz / far + DECK.over), 0, DECK.most);
        const o = { x: tx / far * F, y: DECK.lift, z: tz / far * F }; t.tube.body.setLinvel(o, true); t.rider.setLinvel(o, true); t.padT = 1;
        for (const q of this.pads) q.met.delete(t.id);
        sim.events.push({ t: 'party', what: 'fling', who: t.id, i: d.i, x: p.x, y: p.y, z: p.z });
        continue;
      }
      const p = t.tube.body.translation(), e = (a, b) => clamp((a - b) * 9, -7, 7), o = { x: vx + e(x - d.fz * t.deckU, p.x), y: vy + e(y, p.y), z: vz + e(z + d.fx * t.deckU, p.z) };
      t.tube.body.setLinvel(o, true); const r = t.rider.translation(); t.rider.setLinvel({ x: o.x + e(p.x, r.x) * .3, y: o.y, z: o.z + e(p.z, r.z) * .3 }, true);
      sim._orient(t.tube.body, FLAT, 1, 60, 12);
    }
  }

  // ── doors: real hinges, a weak spring, and a slap for whoever follows too close ──
  hang(RAPIER, group) {
    const { sim } = this, R = sim.river, W = sim.world;
    for (const d of this.doors) {
      const yaw = heading(R, d.s), q = quat(0, yaw, 0), x0 = R.cx(d.s) + (d.u || 0), y0 = R.surfY(d.s) + d.y, c = Math.cos(yaw), n = Math.sin(yaw), span = d.gap ?? d.w;
      for (const k of [-1, 1]) {
        const hx = x0 + k * span * c, hz = -d.s - k * span * n;                       // the post it hangs on
        const post = W.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(hx, y0, hz).setRotation(q));
        const leaf = W.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(hx - k * d.w / 2 * c, y0, hz + k * d.w / 2 * n).setRotation(q).setGravityScale(0).setAngularDamping(.3).setCanSleep(false));
        const col = W.createCollider(RAPIER.ColliderDesc.cuboid(d.w / 2 - .12, d.h, .12).setMass(d.m).setRestitution(.2).setFriction(.1).setCollisionGroups(group), leaf);
        const J = W.createImpulseJoint(RAPIER.JointData.revolute({ x: 0, y: 0, z: 0 }, { x: k * d.w / 2, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }), post, leaf, true);
        J.setLimits(-1.75, 1.75); J.configureMotorPosition(0, d.k, d.c);
        d.leaves.push({ k, parts: leafParts(d.w, d.h, k), body: leaf, cols: [col], post, at: { x: 0, y: 0, z: 0, yaw, pitch: 0, roll: 0 }, q, w: d.w, h: d.h });
      }
      d.met = new Map(); d.run = 0; d.bodies = d.leaves;
    }
    this._swung();
  }
  _swung() { for (const d of this.doors) if (!d.done) for (const l of d.leaves) { const p = l.body.translation(), q = l.body.rotation(); l.at.x = p.x; l.at.y = p.y; l.at.z = p.z; l.q = { x: q.x, y: q.y, z: q.z, w: q.w }; } }
}
