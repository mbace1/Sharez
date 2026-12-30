// PARTY POOLS. A stretch where the river opens and everybody is having a party: boards on one side for air, waves and the
// giant down the middle for speed, crews and crates on the other side for something to throw. One new toy
// lives here, THE GIANT: an inflatable as long as a bus with a chute down its back. The boards are party.js, the rope is
// swings.js, the crews are folk.js and the fast water down the middle is an ordinary wave train.
import { heading, clamp, smooth, box, ball, cone, limb, mix } from './parts.js?v=55';
const DT = 1 / 60, FLAT = { x: 0, y: 0, z: 0, w: 1 };
// THE GIANT: an inflatable as long as a bus with a chute down its back. A belt takes you up its tail and it spits you out of the other end.
export const GIANT = {
  L: 13, top: 5, H: 2.5, lip: .7,   // metres: how long, where the top is, how high, how high its nose is
  w: 1.9, wall: 2.9, lane: .7,      // half the chute, and half of all of it; and how far off its middle you may ride
  belt: 6.5, out: 10.5, over: 3, spring: 3, most: 14.5,
};
/** how high the chute is, f metres from its tail */
export const lift = f => f < GIANT.top ? GIANT.H * smooth(0, GIANT.top, f) : GIANT.lip + (GIANT.H - GIANT.lip) * (1 - smooth(GIANT.top, GIANT.L, f));
/** how high a lens at (x, z) has to be to see somebody at p over the giant's back, or -Infinity where it is not in the way (v53) */
export function overBack(g, x, z, p) {
  let y = -Infinity;
  for (let k = 0; k < .85; k += .12) { const X = x + (p.x - x) * k - g.x, Z = z + (p.z - z) * k - g.z, f = X * g.fx + Z * g.fz, o = X * g.fz - Z * g.fx; if (f < -1 || f > GIANT.L || Math.abs(o) > GIANT.wall) continue; const h = g.y + lift(Math.max(0, f)) + 1.05 * (1 - k); y = Math.max(y, k ? (h - (p.y + .3) * k) / (1 - k) : h); }
  return Math.min(y, g.y + GIANT.H + 4);
}
/** its hard sides, for pieces(): two bolsters and a pointed bow each side of the way in. Local -z is downstream. */
export const giantWalls = c => { const G = GIANT, out = []; for (const k of [-1, 1]) { for (let i = 0; i < 4; i++) { const f = 2.6 + i * 2.7, h = lift(f) * .5 + .45; out.push(box(k * (G.wall - .45), h, -f, .45, h, 1.4, c, { hard: 1 })); } out.push(ball(k * (G.wall - .4), .3, -1, .6, .6, .9, c, { hard: 1 })); } return out; };
/** and the rest of it, the plain way: the belt, the bumps and the eyes. Its real clothes are pool-look.js */
const PLAIN = { pike: ['#7fb02e', '#ffe27a', '#ffb01f'], longneck: ['#5f7fe6', '#ffcf9a', '#ff8ab0'], croc: ['#35a24c', '#ffd76a', '#ffc832'], hotdog: ['#eba548', '#c9442c', '#ffd21f'], dragon: ['#e8281f', '#ffd23a', '#ffd23a'], falls: ['#2f8fe6', '#bfe9ff', '#ffffff'] };
const plainGiant = wear => { const [skin, belt, dot] = PLAIN[wear] || PLAIN.croc, out = giantWalls(skin); for (let k = 0; k < 13; k++) out.push(box(0, lift(k + .5) - .1, -k - .5, 1.95, .12, .58, k % 2 ? belt : '#fff3c4', { rx: Math.atan(lift(k + 1) - lift(k)) }));
  for (const k of [-1, 1]) { for (let i = 0; i < 4; i++) out.push(ball(k * 2.45, 2 * (lift(2.6 + i * 2.7) * .5 + .45), -(2.6 + i * 2.7), .5, .35, 1.2, i % 2 ? dot : skin)); out.push(ball(k * 2.6, 3.5, -10.6, .8, .8, .8, skin), ball(k * 2.6, 3.55, -9.95, .6, .6, .3, '#ffffff'), ball(k * 2.55, 3.5, -9.7, .28, .32, .16, '#1c1c20')); } return out; };
const FOLD = ['#ff4f8b', '#ffd23f', '#3fc1e8', '#7ae05a', '#ffffff'];
/** the crowd and the flags for whoever draws from plain parts: five people to a mark. A level's own drawing leaves these out (`party`) */
export function crowd(R) {
  const Q = R.level.pool, out = [], five = sd => Array.from({ length: 5 }, (_, i) => { const x = (i - 2) * .8, z = Math.sin(i * 5.1 + sd) * .5, c = FOLD[(i * 2 + sd) % 5], up = (i + sd) % 2 ? .25 : 0; return [box(x, .75 + up, z, .22, .4, .15, c), ball(x, 1.42 + up, z, .22, .23, .21, ['#e8b893', '#a56a48', '#c98a5f'][(i + sd) % 3]), limb([x - .2, 1 + up, z], [x - .42, 1.75 + up, z], .06, c), limb([x + .2, 1 + up, z], [x + .42, 1.75 + up, z], .06, c)]; }).flat();
  for (let s = Q.s + 2, i = 0; s < Q.to; s += 5.5, i++) for (const side of [-1, 1]) out.push({ s, side, d: 1.7, party: 1, yaw: -side * Math.PI / 2, parts: five(i + (side > 0 ? 3 : 0)) });
  for (const s of [Q.s - 3, Q.to + 1]) { const w = R.halfW(s) + 1, H = 8.4, y = t => H - 1.4 * (1 - t * t); out.push({ s, u: 0, wet: 1, reach: 40, party: 1, parts: [...[-1, 1].map(k => limb([k * w, -1, 0], [k * w, H, 0], .14, '#f4ecd8')), ...Array.from({ length: 19 }, (_, i) => { const t = -1 + (i + 1) / 10; return cone(w * t, y(t) - .38, 0, .3, .36, .05, FOLD[i % 5], { rx: Math.PI }); })] }); }
  return out;
}
// a boat with two of the guests on it, the plain one. Its real drawing is pool-look.js
const guest = (x, z, c) => [cone(x, .95, z, .3, .5, .3, c), ball(x, 1.55, z, .24, .26, .24, '#c98a5c')], BOAT = [box(0, .1, 0, 1.3, .4, 2.6, '#9a6a3c'), ...guest(-.4, -.7, '#ff5d8f'), ...guest(.4, .6, '#2fb5d8')];
/** a pool in short, as a level writes it. pads [s, u], boats [s, u, yaw], giant and train: where they start; side: 1 with the boats on the right.
 * `shut` is for the level's noArch: no arch of Last one afloat in here */
export const partyPool = ({ pads, boats, giant, train, waves = 3, side = 1, ...P }) => ({ ...P, side, crowd, shut: [P.s - 6, giant + 15], pads: pads.map(([s, u]) => ({ s, u })), giant: { s: giant, u: 0 }, train: { s: train, uf: 0, w: 4, n: waves, L: 8, A: 1 },
  boats: boats.map(([s, u, yaw], i) => ({ s, u, yaw, party: 1 + i, folk: 1, hx: 1.3, hy: .45, hz: 2.6, m: 60, hold: .7, parts: BOAT })) });
/** a level's course with its pool in it: wider, a touch steeper, the fast water down the middle, and nothing loose or left over */
export function withPool(K, P) {
  const k = s => smooth(P.s - 8, P.s + 8, s) * (1 - smooth(P.to - 8, P.to + 8, s)), inn = s => s > P.s - 3 && s < P.to + 3, out = l => (l || []).filter(f => !inn(f.s));
  const { width, thal, pour, bare, names = [] } = K, w = s => mix(width(s), P.hw, k(s));
  return { ...K, pool: P, names: [...names, [P.s - 4, P.name]].sort((a, b) => a[0] - b[0]), width: w, even: s => k(s) * (P.even ?? 1), pour: s => (pour ? pour(s) : 0) + P.pour * k(s), thal: s => (thal ? thal(s) : .42 * Math.sin(s * .021 + .7)) * (1 - k(s)), bare: s => inn(s) || !!bare?.(s),
    TRAINS: [...(P.train ? [P.train] : []), ...out(K.TRAINS)], HOLES: out(K.HOLES), BOILS: out(K.BOILS), isles: out(K.isles) };
}
/** where a river's giant lies, and which way */
export const giantAt = R => { const g = R.level.pool.giant, yaw = heading(R, g.s + 5); return { ...g, yaw, x: R.cx(g.s) + g.u, y: R.surfY(g.s + 4), z: -g.s, fx: -Math.sin(yaw), fz: -Math.cos(yaw) }; };
/** what the last board points at: its tail */
export const tailOf = R => { const g = giantAt(R); return { s: g.s + 1.2, u: g.u, x: g.x + g.fx * 1.2, z: g.z + g.fz * 1.2 }; };
export class Pool {
  constructor(sim, pool) { this.sim = sim; this.pool = pool; this.pads = pool.pads; this.giant = { ...giantAt(sim.river), on: new Map() }; }
  pieces() { const g = this.giant; return [{ id: 'giant', s: g.s, always: 1, until: 40, bodies: [{ parts: plainGiant(this.pool.wear), pose(tau, a) { a.x = g.x; a.y = g.y; a.z = g.z; a.yaw = g.yaw; a.pitch = a.roll = 0; } }] }]; }
  line(t) { const l = this.pool.share || [2, 2, 2]; const n = l[0] + l[1] + l[2], k = (t.id * 5 + this.sim.seed * 3) % n; return k < l[0] ? 'pads' : k < l[0] + l[1] ? 'roll' : 'slow'; }
  steer(t, s, u, want) {
    const P = this.pool; if (s < P.s - 26 || s > P.to) return want;
    if (t.grip || t.grippedBy || this.sim.scuffle?.foe(t) || this.sim.pieces.swings?.wants(t, s)) return want;       // a fight or a rope comes first
    const l = this.line(t);
    if (l === 'pads') { const n = this.pads.find(p => p.s > s + 1); return n && n.s - s < 34 ? n.u : want; }
    if (l === 'roll') return (t.id % 3 - 1) * 1.8;
    const hw = this.sim.river.halfW(s); return !t.item && want * P.side > 3 ? want : P.side * (hw - 5.2);                       // crates and boats draw the rest
  }
  goes(t) { return this.line(t) !== 'slow'; }
  /** a party makes a CPU want somebody to wrestle, until the giant is close */
  eager(t) { return t.s > this.pool.s - 6 && t.s < this.giant.s - 7 ? 3 : 1; }
  /** after everything else has had its say: up the giant's tail, or well round it */
  last(t, s, u, want) {
    if (this.sim.pieces.swings?.wants(t, s)) return want;
    const g = this.giant; if (!g) return want; const d = g.s - s; if (d < -GIANT.L || d > 26) return want; if (this.line(t) === 'pads' && d > 0 && this.pads.some(p => p.s > s + 1)) return want;
    if (d > -1 && this.goes(t) && Math.abs(u - g.u) < 3 + .6 * d) return g.u;
    const w = GIANT.wall + 2.2; return Math.abs(want - g.u) < w || Math.abs(u - g.u) < w ? g.u + (u >= g.u ? 1 : -1) * w : want;
  }
  _giant() {
    const { sim } = this, g = this.giant, R = sim.river, now = this.n = (this.n || 0) + 1;
    const all = sim.tubes.map(k => ({ k, t: k.rider, b: k.body })).concat(sim.tubers.filter(t => !t.seated).map(t => ({ k: t, t, b: t.rider })));
    for (const { k, t, b } of all) {
      if (k.perch || t && (t.finished || t.rope || t.bubbleT > 0)) { g.on.delete(k); continue; }
      const p = b.translation(), v = b.linvel(), dx = p.x - g.x, dz = p.z - g.z, f = dx * g.fx + dz * g.fz, o = dx * -g.fz + dz * g.fx, h = p.y - g.y; let me = g.on.get(k);
      if (me && (me.n < now - 1 || f < -4 || f > GIANT.L + 3)) { g.on.delete(k); me = null; }          // they got off some other way: back in a tube, or fished out
      if (t && f > -2.5 && f < GIANT.L + 2 && Math.abs(o) < GIANT.wall + 1.6) t.softT = sim.clock + .15;          // it is full of air: it can bounce you, never break you
      // two rows of buoys lean in on its tail: inside them the water sets you straight, outside them it takes you round. A swimmer it lets in from wider: it is a lift
      if (!me && t && f > -7 && f < 1 && Math.abs(o) < 4.6 && h < 1.2) { const to = Math.abs(o) < (t.seated ? 2.7 : 4.4) ? -Math.sign(o) * Math.min(2.4, Math.abs(o) * 2.4) : Math.sign(o) * 2.6, vo = v.x * -g.fz + v.z * g.fx, j = (to - vo) * 5 * DT * smooth(-7, -3, f); const w = { x: v.x - g.fz * j, y: v.y, z: v.z + g.fx * j }; b.setLinvel(w, true); if (t.seated) t.rider.setLinvel(w, true); }
      if (!me) {
        if (f < -1 || f > 2.2 || Math.abs(o) > GIANT.w - .3 || h > 1.6 || v.x * g.fx + v.z * g.fz < -1) continue;
        g.on.set(k, me = { v: clamp(v.x * g.fx + v.z * g.fz, 5, GIANT.belt), T: 0 });
      }
      if (t && !me.up) { me.up = 1; sim.events.push({ t: 'party', what: 'up', who: t.id, x: p.x, y: p.y, z: p.z }); }          // also whoever climbs into a tube that is already riding up
      me.T += DT; me.n = now;
      const F = clamp(f, 0, GIANT.L), cur = R.speed(g.s + GIANT.L + 6) * 1.2, OUT = Math.min(GIANT.most, Math.max(GIANT.out, cur + GIANT.over)), want = F < GIANT.top ? GIANT.belt : GIANT.belt + (OUT - GIANT.belt) * smooth(GIANT.top, GIANT.L - 1, F);
      me.v += clamp(want - me.v, -20 * DT, 26 * DT);
      if (f > GIANT.L - .3 || me.T > 4) {
        g.on.delete(k); const w = { x: g.fx * me.v, y: GIANT.spring, z: g.fz * me.v }; b.setLinvel(w, true); if (t?.seated) { t.rider.setLinvel(w, true); t.padT = .35; t.surgeT = Math.max(t.surgeT || 0, .6); }
        if (t) sim.events.push({ t: 'party', what: 'out', who: t.id, F: me.v, T: me.T, x: p.x, y: p.y, z: p.z }); continue;
      }
      const hh = lift(Math.max(0, f)) + (t && !t.seated ? .7 : .42), slope = (lift(Math.max(0, f + .3)) - lift(Math.max(0, f))) / .3, side = -(o - clamp(o, -GIANT.lane, GIANT.lane)) * 9, w = { x: g.fx * me.v - g.fz * side, y: me.v * slope + clamp((hh - h) * 10, -6, 6), z: g.fz * me.v + g.fx * side };
      b.setLinvel(w, true); if (t?.seated) t.rider.setLinvel(w, true); if (t?.seated || !t) sim._orient(b, FLAT, 1, 60, 12);
    }
  }
  /** put somebody in the water at the party and the crowd throws you something: once a race, and only into empty hands. Any other time it roars */
  cheer(t, by) {
    const P = this.pool, s = -t.rider.translation().z; if (!by || by === t || s < P.s - 4 || s > P.to + 4 || !by.seated || by.bubbleT > 0 || by.finished) return;
    const p = by.rider.translation(); if (by.partyT || by.item) return void this.sim.events.push({ t: 'party', what: 'roar', who: by.id, x: p.x, y: p.y, z: p.z });
    by.partyT = 1; this.sim.events.push({ t: 'party', what: 'prize', who: by.id, x: p.x, y: p.y, z: p.z }); this.sim._give(by, this.sim._roll(by));
  }
  step() { if (this.sim.phase === 'run') this._giant(); }
}
