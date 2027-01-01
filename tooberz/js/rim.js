// TAKING A TUBE: a swimmer with a hand on somebody else's rim. The scuffle owns it, so it is
// there in canyon races with friends and nowhere else.
//
// Hang on and climb, and the owner goes out of the far side. They can hop you off, lean away, or
// have you hit. Let go early and it is a yank. Never two people in one tube: they change places.
// Whoever is robbed may hit back at once, and is otherwise sent a fresh tube: there are always as
// many tubes as people, so one is free somewhere.

const DT = 1 / 60;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

export const RIM = {
  reach: 1.9, high: 1.2,    // m from the middle of the tube, and how much higher or lower it may be
  wait: .5,                 // s in the water before you may take hold
  climb: 1.55, push: 1.25,  // s to climb in: just hanging on, and with the stick toward the tube
  away: .5,                 // of that speed is left when the owner leans away
  longest: 3,               // s your fingers last
  rest: 1,                  // s before you may take hold of anything again
  yank: .35,                // s of hanging before letting go is a yank
  lost: 2.9, drop: 1.7,     // m apart, and m of height, that tear you off
  arm: 1.15, tuck: .4,      // how far out you hang, and how much of that the climb takes in
  pull: 66, lift: 42, sink: .4, // N along the arm at most, N up on to the rim at most, and how far the tube may lean for it
  out: .7, tip: 3.4, up: 2.4, // m over the far side the owner is put, and how fast they leave: out, and up
  safe: 1.5,                // s the new owner is left alone, by everyone but the old one
  truce: 8,                 // s before a thief who was robbed back may go for the same person again
  beside: 1.35,             // m at which an empty tube is as good as theirs: no need for another
  fresh: 2.1, bob: .4,      // s after a robbery that a new tube comes up, and s before anybody can sit in it
};
// who goes for a rim: chance per swim, and how far they will swim for it
const KEEN = { guest: [1, 6], grudge: [1, 8] }, OTHERS = [.6, 6], BACK = [.7, 8], TRIES = 2;   // and how often they try before they settle for a tube of their own

export class Rim {
  constructor(S) { this.S = S; this.sim = S.sim; this.ban = new Float64Array(64); }
  arm(t) { t.rim = t.guest = t.robbed = null; t.rimCool = 0; t.keen = undefined; t.mark = null; t.tries = 0; }

  // ── who may ──────────────────────────────────────────────────────────────
  /** robbed by this very person, and not sat down since */
  owed(t, o) { return t.robbed?.by === o.id; }
  _may(t) { return !t.seated && !t.finished && !(t.bubbleT > 0) && t.rimCool <= 0; }
  _open(t, o) {
    return o !== t && o.seated && !o.finished && !(o.bubbleT > 0) && !o.guest && this.ban[t.id * 8 + o.id] <= this.sim.clock &&
      (this.owed(t, o) || t.overT >= RIM.wait && !(o.safeT > 0));
  }
  _far(t, o) { const p = t.rider.translation(), q = o.tube.body.translation(); return Math.abs(q.y - p.y) > RIM.high ? 99 : Math.hypot(q.x - p.x, q.z - p.z); }
  /** the rim under your hand, if there is one: whoever robbed you first, then the nearest */
  near(t) {
    if (!this._may(t)) return null;
    let best = null, bd = RIM.reach;
    for (const o of this.sim.tubers) { if (!this._open(t, o)) continue; const d = this._far(t, o); if (d >= RIM.reach) continue; if (this.owed(t, o)) return o; if (d < bd) { bd = d; best = o; } }
    return best;
  }

  _marked(t) { const o = t.mark; return o && this._may(t) && this._open(t, o) && this._fair(t, o) && this._far(t, o) < RIM.reach ? o : null; }
  /** may they climb into this empty one? Not while it is still coming up, nor when it was sent for somebody else */
  mine(t, tube) { return !(tube.bobT > 0) && !(tube.meant >= 0 && tube.meant !== t.id && tube.meantTo > this.sim.clock); }
  /** a tube is on its way up for them */
  sent(t, tube) { return tube.meant === t.id && tube.meantTo > this.sim.clock; }

  // ── letting go ───────────────────────────────────────────────────────────
  _say(kind, id, by, p, x = {}) { this.sim.events.push({ t: kind, id, by, x: p.x, y: p.y, z: p.z, ...x }); }
  off(t, why, by = -1) {
    const m = t.rim; if (!m) return;
    t.rim = null; if (m.host.guest === t) m.host.guest = null;
    t.rimCool = RIM.rest; t.tired = true;                    // and the button has to come up first
    this._say('rimoff', t.id, by, t.rider.translation(), { why });
  }
  /** something hard landed on them */
  hit(t, by) { if (t.rim) this.off(t, 'hit', by ? by.id : -1); }
  /** in, out, home, lifted off: whatever they had hold of, or had hold of them */
  clear(t) { this.off(t, 'lost'); if (t.guest) this.off(t.guest, 'lost'); }

  // ── once a step ──────────────────────────────────────────────────────────
  step() {
    const sim = this.sim;
    for (const k of sim.tubes) if (k.bobT > 0) k.bobT -= DT;
    for (const t of sim.tubers) {
      t.rimCool = Math.max(0, t.rimCool - DT);
      if (t.rim) this._hang(t);
      else if (t.grabHeld && !t.tired && !t.line) { const o = t.bot ? this._marked(t) : this.near(t); if (o) this._take(t, o); }
      if (t.robbed && !t.seated && !t.rim && !(t.bubbleT > 0) && sim.clock - t.robbed.at >= RIM.fresh && !t.robbed.sent) this._fresh(t);
    }
  }
  _take(t, o) {
    const p = t.rider.translation(), q = o.tube.body.translation(), d = Math.hypot(q.x - p.x, q.z - p.z) || 1;
    t.rim = { host: o, tube: o.tube, k: 0, age: 0, nx: (q.x - p.x) / d, nz: (q.z - p.z) / d }; o.guest = t; t.reach = null; t.tries++;
    if (t.bot) this.S.counted(o);
    this._say('rim', o.id, t.id, { x: q.x - t.rim.nx, y: q.y + .2, z: q.z - t.rim.nz });
  }
  _hang(t) {
    const m = t.rim, o = m.host, body = m.tube.body, p = t.rider.translation(), q = body.translation();
    const dx = q.x - p.x, dz = q.z - p.z, dy = q.y - p.y, d = Math.hypot(dx, dz);
    if (t.seated || o.tube !== m.tube || !o.seated || o.finished || t.finished || t.bubbleT > 0 || o.bubbleT > 0 || d > RIM.lost || Math.abs(dy) > RIM.drop) return this.off(t, 'lost');
    if (d > .05) { m.nx = dx / d; m.nz = dz / d; }
    if (o.breakGrab) { t.rider.applyImpulse({ x: -m.nx * 9, y: 3, z: -m.nz * 9 }, true); return this.off(t, 'hop', o.id); }
    if (!t.grabHeld) return m.age >= RIM.yank ? this._yank(t, m) : this.off(t, 'lost');
    if (m.age >= RIM.longest) return this.off(t, 'tired');
    m.age += DT;
    const push = clamp(t.move.x * m.nx + t.move.z * m.nz, 0, 1), away = clamp((o.move.x * m.nx + o.move.z * m.nz) / .6, 0, 1);
    m.k = Math.min(1, m.k + DT * (1 / RIM.climb + push * (1 / RIM.push - 1 / RIM.climb)) * (1 - (1 - RIM.away) * away));
    if (m.k >= 1) return this._steal(t, m);
    // a soft arm, both ends feeling it, and their weight coming up out of the water on to that side
    const u = t.rider.linvel(), v = body.linvel(), along = (v.x - u.x) * m.nx + (v.z - u.z) * m.nz;
    const f = clamp((d - RIM.arm + RIM.tuck * m.k) * 60 + along * 7, -18, RIM.pull) * DT, y = clamp((dy + .1 + .5 * m.k) * 70 + (v.y - u.y) * 6, -8, RIM.lift) * DT;
    t.rider.applyImpulse({ x: m.nx * f, y, z: m.nz * f }, true);
    const r = body.rotation(), lean = -(2 * (r.x * r.y - r.w * r.z) * m.nx + 2 * (r.y * r.z + r.w * r.x) * m.nz), side = y > 0 ? clamp((RIM.sink - lean) / .15, 0, 1) : 0;
    body.applyImpulse({ x: -m.nx * f, y: -y * (1 - side), z: -m.nz * f }, true);
    if (side) body.applyImpulseAtPoint({ x: 0, y: -y * side, z: 0 }, { x: q.x - m.nx * .85, y: q.y, z: q.z - m.nz * .85 }, true);
  }
  _yank(t, m) {
    const o = m.host, q = o.rider.translation(), x = -m.nx, z = -m.nz, owed = this.owed(t, o);
    t.rim = o.guest = null; t.rimCool = RIM.rest;
    if (owed) o.safeT = 0;
    const went = this.S.knock(o, .6, x, z, { x: x * 7, y: 1, z: z * 7 }, t, 'yank');
    this._say('yank', o.id, t.id, q, { in: went });
  }
  _steal(t, m) {
    const sim = this.sim, o = m.host, tube = m.tube, back = this.owed(t, o), q = tube.body.translation();
    t.rim = o.guest = null;                                  // both ends first: nobody is lost here, they change places
    sim._unseat(o, { x: m.nx, y: 0, z: m.nz }, t, 'steal');
    // over the far side before anybody sits down: two people in one spot are thrown apart any old way
    const v = tube.body.linvel(), go = { x: v.x + m.nx * RIM.tip, y: v.y + RIM.up, z: v.z + m.nz * RIM.tip };
    for (const b of [o.rider, ...o.arms]) { const p = b.translation(); b.setTranslation({ x: p.x + m.nx * RIM.out, y: p.y, z: p.z + m.nz * RIM.out }, true); b.setLinvel(go, true); }
    o.thrown = true; o.robbed = { by: t.id, at: sim.clock }; o.keen = this.S.dice() < BACK[0];
    if (back) this.ban[o.id * 8 + t.id] = sim.clock + RIM.truce;
    t.thrown = false; sim._seat(t, tube); t.safeT = RIM.safe; t.tired = true;
    this.S.wet(t);                                           // still dripping, no paddle yet: that is their chance
    this._say('steal', o.id, t.id, q);
  }

  // ── a fresh one ──────────────────────────────────────────────────────────
  // The empty tube nobody else is swimming for, brought up from under the water beside them.
  _fresh(t) {
    const sim = this.sim, p = t.rider.translation(), free = sim.tubes.filter(k => !k.rider), d = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
    if (!free.length || p.y > sim.water.height(p.x, p.z) + 1) return;
    const near = free.find(k => d(k.body.translation(), p) < RIM.beside && Math.abs(k.body.translation().y - p.y) < 1.6); if (near) return;      // it is right there
    let tube = null, best = -1;
    for (const k of free) { const q = k.body.translation(); let far = 50; for (const o of sim.tubers) if (o !== t && !o.seated && !o.finished) far = Math.min(far, d(o.rider.translation(), q)); if (far > best) { best = far; tube = k; } }
    const at = this._clear(t, tube, p); if (!at) return;
    const b = tube.body, v = t.rider.linvel();
    b.setTranslation(at, true); b.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true); b.setLinvel({ x: v.x, y: 2.5, z: v.z }, true); b.setAngvel({ x: 0, y: 0, z: 0 }, true);
    Object.assign(tube, { upY: 1, flipT: 0, airT: 0, wallow: true, hitBy: null, hitT: -99, push: null, bobT: RIM.bob, meant: t.id, meantTo: sim.clock + 3 });
    t.robbed.sent = true;
    const top = sim.water.height(at.x, at.z); sim.water.splash(at.x, at.z, .3, 3, 1.2);
    this._say('freshtube', t.id, -1, { x: at.x, y: top, z: at.z });
  }
  // room for a whole tube: off the rocks, off the bank, deep enough, on nobody
  _clear(t, tube, p) {
    const sim = this.sim, R = sim.river;
    for (const r of [1.05, 1.5]) for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4, x = p.x + Math.sin(a) * r, z = p.z - Math.cos(a) * r, s = -z, wy = sim.water.height(x, z);
      if (Math.abs(x - R.cx(s)) > R.halfW(s) - 1.4 || R.DROPS.some(([at]) => s > at - 4 && s < at + 3)) continue;
      let y = wy - .5; for (let j = 0; j < 9; j++) y = Math.max(y, R.ground(x + (j ? Math.sin(j * .785) : 0), z + (j ? Math.cos(j * .785) : 0)) + .4);
      if (y > wy) continue;
      if (sim.rocks.some(o => Math.hypot(o.x - x, o.z - z) < o.r + 1.3)) continue;
      const on = (b, by) => { const q = b.translation(); return Math.abs(q.y - y) < 2 && Math.hypot(q.x - x, q.z - z) < by; };
      if (sim.tubes.some(o => o !== tube && on(o.body, 2.15)) || sim.tubers.some(o => o !== t && !o.seated && on(o.rider, 1.2))) continue;
      if (sim.mines.some(o => o.body && on(o.body, 2.3)) || sim.floats.some(o => o.body && on(o.body, 1.8))) continue;
      return { x, y, z };
    }
    return null;
  }

  // ── the bots ─────────────────────────────────────────────────────────────
  _fair(t, o) { return this.S.lets(t, o, this.owed(t, o)); }
  /** a bot in the water. It has already picked the way to an empty tube */
  swim(t, inp) {
    const S = this.S, m = t.rim; t.mark = null; t.tired = false;
    if (m) {
      const plan = m.plan ||= { yank: S.dice() < .16, at: .5 + .8 * S.dice() };
      inp.mx = m.nx; inp.mz = m.nz;
      inp.grab = !(plan.yank && m.age > RIM.yank && (S.ready(m.host) ? m.age > plan.at - .15 : m.age > plan.at + .5));
      return;
    }
    if (!this._may(t) || t.peace) return;
    const kind = S.manner(t).name, [chance, far] = t.robbed ? BACK : KEEN[kind] || OTHERS;
    if (t.keen === undefined) t.keen = S.dice() < chance;
    if (!t.keen || t.tries >= TRIES) return;
    let best = null, bd = far;
    for (const o of this.sim.tubers) {
      if (!this._open(t, o) || t.robbed && !this.owed(t, o) || !t.robbed && kind === 'grudge' && t.grudge !== o.id || !this._fair(t, o)) continue;
      const d = this._far(t, o); if (d < bd) { bd = d; best = o; }
    }
    if (!best) return;
    const p = t.rider.translation(), q = best.tube.body.translation(), d = Math.hypot(q.x - p.x, q.z - p.z) || 1;
    inp.mx = (q.x - p.x) / d; inp.mz = (q.z - p.z) / d; t.mark = best; if (bd < RIM.reach) inp.grab = true;
  }
  /** a bot with somebody on its rim: hop, swing at them, or lean away. Some do nothing at all */
  shake(t, inp) {
    const S = this.S, m = t.guest.rim, plan = m.theirs ||= { hop: S.dice() < .42, at: .45 + .6 * S.dice(), lean: S.dice() < .5, swat: S.dice() < .45 };
    if (plan.lean && m.age > .4) { inp.mx = m.nx; inp.mz = m.nz; }
    const swing = plan.swat && t.item && (t.item.kind === 'paddle' || t.item.kind === 'noodle') && !(t.cool > 0);
    if (m.age > plan.at && (plan.hop || swing)) { if (swing) { inp.ax = -m.nx; inp.az = -m.nz; inp.fire = true; } else inp.hop = true; }
  }
}
