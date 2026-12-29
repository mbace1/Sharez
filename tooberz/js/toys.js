// KEEPERS AND BANGS: how long a toy lasts. The scuffle owns it, so it is there in canyon races
// with friends and nowhere else.
//
// A keeper (paddle, noodle, squirt gun, plunger) is yours until somebody takes you out of your
// tube with their hands: a throw, a yank, a stolen tube. The river, a duck or a paddle can put you
// in and you come up still holding it. It wears out by hitting people, never by missing them, and each has a rhythm of its own, so
// nobody wins by leaning on the button. Lose it and it floats off for whoever gets there first.
// Bangs (balloon, duck mine, horn, bubble, homing duck) are a few goes and gone.
//
// A toy adrift is a point on the water, not a body: it bumps into nothing.

import { HOSE } from './hose.js?v=35';

const DT = 1 / 60, G = 14;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

export const TOYS = {
  life: { paddle: 7, noodle: 8, plunger: 5, squirt: 14, brolly: 3 },   // hits, or cups that stuck, or s of water, in all
  goes: { balloon: 3 },                                     // the other bangs have what the crate always gave
  rest: { paddle: .9, noodle: 1, plunger: 1.2, brolly: .8 },            // s after a swing, or after the cup is back, before the next
  spin: 30, stumble: .35,                                    // a paddle that hits nobody: how far round it takes your tube, and you with it
  tank: 1.4, refill: 3.5,                                   // s of water in the gun, and s to fill it from empty
  mend: 1 / 3, worn: .5,                                    // what a crate takes off the wear, and how much there has to be
  afloat: 10, most: 4,                                      // s a dropped toy floats, and how many there may be
  mine: 2, loose: .4,                                       // s before whoever dropped it may have it back, and before anybody may
  reach: 1.4, swim: 1.1, high: 1.5,                         // m: from a tube, from a swimmer, and up or down
  drift: .8, spot: 15,                                      // of the current is what it gets, and m ahead at which a bot goes for one
  taken: ['toss', 'yank', 'steal'],                         // the ways of going in that cost you what you were holding
  rests: 6,                                                 // s between one bot's toy landing on a person and the next bot aiming one
};

export class Toys {
  constructor(S) { this.S = S; this.sim = S.sim; this.list = this.sim.toys = []; this.n = 0; }
  keeps(kind) { return kind in TOYS.life; }
  _say(kind, t, what, x = {}) { const p = t.rider.translation(); this.sim.events.push({ t: kind, id: t.id, kind: what, ...x, x: p.x, y: p.y, z: p.z }); }

  // ── what is in your hand ─────────────────────────────────────────────────
  make(kind, uses) {
    const max = TOYS.life[kind] || TOYS.goes[kind] || uses, it = { kind, uses: TOYS.life[kind] || TOYS.goes[kind] || uses, max };
    if (this.keeps(kind)) it.wear = 0; if (kind === 'squirt') it.tank = 1;
    return it;
  }
  /** a keeper has done its job once. True if that was the end of it: the last one still counts */
  wear(t, kind, n = 1) {
    const it = t.item; if (it?.kind !== kind) return false;
    it.uses -= n; it.wear = clamp(1 - it.uses / it.max, 0, 1);
    if (it.uses > 1e-6) return false;
    t.item = null; this._say('snapitem', t, kind); return true;
  }
  /** worn enough that a crate is worth driving over */
  worn(t) { const it = t.item; return !!it && this.keeps(it.kind) && it.wear >= TOYS.worn; }
  mend(t) {
    const it = t.item, k = it.max * TOYS.mend; it.uses = Math.min(it.max, it.uses + (it.kind === 'squirt' ? k : Math.round(k)));
    it.wear = 1 - it.uses / it.max; this._say('mend', t, it.kind);
  }
  rest(t, kind) { t.cool = Math.max(t.cool, TOYS.rest[kind]); }
  /** swung a paddle or a noodle, and hit this many people. Batting a duck away is no miss either */
  swung(t, kind, hit, duck) {
    this.rest(t, kind);
    if (hit) return this.wear(t, kind);
    if (kind !== 'paddle' || duck || !t.seated) return;
    const side = Math.sign(t.aim.z * t.move.x - t.aim.x * t.move.z) || (t.id & 1 ? 1 : -1);      // the way you were already going
    t.tube.body.applyTorqueImpulse({ x: 0, y: side * TOYS.spin, z: 0 }, true);
    this.sim._flop(t, t.aim.z * side * TOYS.stumble, -t.aim.x * side * TOYS.stumble);
  }
  // the squirt gun: run it dry and the trigger has to come up before it will go again
  wet(t) { const it = t.item; it.tank ??= 1; return it.tank > 0 && !it.dry; }
  pour(t, tank = TOYS.tank, k = 1) { const it = t.item; if ((it.tank -= DT / tank) <= 0) { it.tank = 0; it.dry = true; } this.wear(t, 'squirt', DT * k); }

  // ── adrift ───────────────────────────────────────────────────────────────
  /** in they go, still holding it. A swing that was on its way is over */
  keep(t) { t.wind = null; }
  /** somebody's hands put them in, and what they were holding does not go with them. Bangs do */
  drop(t) {
    const it = t.item; if (!it || t.finished || !this.keeps(it.kind)) return;
    t.item = t.wind = null;
    const p = t.rider.translation(), v = t.rider.linvel();
    this.list.push({ id: this.n++, kind: it.kind, wear: it.wear || 0, x: p.x, y: p.y + .5, z: p.z, age: 0, ang: t.id * 1.7, uses: it.uses, max: it.max, by: t.id, vx: v.x * .6, vy: 3, vz: v.z * .6, up: true });
    if (this.list.length > TOYS.most) this._sink(0);
    this._say('dropitem', t, it.kind);
  }
  _sink(i) { const [o] = this.list.splice(i, 1); this.sim.events.push({ t: 'plop', x: o.x, y: o.y, z: o.z }); }
  step() {
    const sim = this.sim;
    for (const t of sim.tubers) { const it = t.item; if (it?.kind !== 'squirt') continue; it.tank ??= 1; if (!t.fireWas) it.dry = false; if (!t.squirting) it.tank = Math.min(1, it.tank + DT / (this.S.extra ? HOSE.refill : TOYS.refill)); }
    for (let i = this.list.length - 1; i >= 0; i--) {
      const o = this.list[i]; o.age += DT;
      if (o.age > TOYS.afloat || -o.z > sim.river.LENGTH + 30) { this._sink(i); continue; }
      this._drift(o);
      if (o.age < TOYS.loose) continue;
      let who = null, bd = 9;
      for (const t of sim.tubers) {
        if (t.item || t.finished || t.bubbleT > 0 || t.rim || t.line || t.id === o.by && o.age < TOYS.mine) continue;
        const p = (t.seated ? t.tube.body : t.rider).translation(), d = Math.hypot(p.x - o.x, p.z - o.z);
        if (d < (t.seated ? TOYS.reach : TOYS.swim) && d < bd && Math.abs(p.y - o.y) < TOYS.high) { bd = d; who = t; }
      }
      if (!who) continue;
      this.list.splice(i, 1); who.item = Object.assign(this.make(o.kind), { uses: o.uses, max: o.max, wear: o.wear });
      who.charging = false; who.charge = 0; who.cool = Math.max(who.cool, .25); this._say('pickup', who, o.kind, { from: 'river' });
    }
  }
  // the current takes it, round the rocks and never up the bank
  _drift(o) {
    const sim = this.sim, R = sim.river, f = this._f ||= { x: 0, z: 0 }, e = o.up ? 0 : 1 - Math.exp(-DT * 3);
    sim.water.flow(o.x, o.z, f); o.vx += (f.x * TOYS.drift - o.vx) * e; o.vz += (f.z * TOYS.drift - o.vz) * e;
    o.x += o.vx * DT; o.z += o.vz * DT;
    for (const k of sim.rocks) {
      const dx = o.x - k.x, dz = o.z - k.z, d = Math.hypot(dx, dz), r = k.r + .45; if (d >= r || k.y + k.r < o.y - .5) continue;
      const nx = d > .01 ? dx / d : 1, nz = d > .01 ? dz / d : 0, side = Math.sign(o.x - k.x) || 1;
      o.x = k.x + nx * r; o.z = k.z + nz * r; if (nz > .7) o.x += side * 1.5 * DT;                    // nose on to it: slip off to one side
    }
    const s = -o.z, c = R.cx(s), w = R.halfW(s) - 1; o.x = clamp(o.x, c - w, c + w);
    const top = sim.water.height(o.x, o.z) + .08; if (o.up) { o.vy -= G * DT; o.y += o.vy * DT; if (o.y <= top) { o.up = false; sim.water.splash(o.x, o.z, .08, 2, .8); } }
    if (!o.up) o.y = o.y > top + .3 ? Math.max(top, o.y - 9 * DT) : top;                              // over a drop it falls, it is not simply lower
    o.ang += (.7 + .25 * (o.id % 3)) * DT;
  }
  // A toy that lasts is a toy that can be used on the same person all day. Bots take turns with anybody
  // who is not one: after a paddle, a noodle or a soaking, nobody aims a keeper at them for a while.
  landed(t, o) { if (t.bot && !o.bot && !(this.sim.clock - o.toyAt < TOYS.rests)) { o.toyAt = this.sim.clock; o.toyBy = t.id; } }
  fair(t, o) {
    if (o.bot || !t.item || !(t.item.kind in TOYS.rest || t.item.kind === 'squirt')) return true;
    const ago = this.sim.clock - o.toyAt; return !(ago < TOYS.rests) || t.item.kind === 'squirt' && o.toyBy === t.id && ago < (this.S.extra ? HOSE.tank : TOYS.tank);      // a squeeze already begun
  }
  /** the one a bot with nothing in its hands would go for, if there is one a little way ahead */
  spot(t, s) {
    let best = null, bd = TOYS.spot;
    for (const o of this.list) { const d = -o.z - s; if (d > -.5 && d < bd && !(o.by === t.id && o.age < TOYS.mine)) { bd = d; best = o; } }
    return best;
  }
}
