// THE TOUR'S OWN TOYS. The scuffle owns it, and only on a World Tour river: sim.scuffle.extra
// is this object there and null everywhere else. Four toys, one job each:
//   fizz    go faster, once: shake, then hold on
//   brolly  a wall in front of you that bounces what hits it
//   bun     the two of you are stuck: faster together, and whoever hops first gets the kick
//   whisk   (Kalja Kellunta) a slap that does everybody near it good
import { BIG, BigToys } from './big-toys.js?v=60';
const DT = 1 / 60;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

export const FIZZ = { shake: .7, jet: 2, push: 88, fast: 13.6, turn: 1.8, loose: 7, cone: 3.8, kick: 40, spin: 34 };
export const BROLLY = { open: 2.6, arc: .26, near: 6, bounce: 20, give: 7, idle: .5 };
export const BUN = { range: 7, speed: 13, hit: 1.15, last: 6, set: 1.5, reel: 1, len: 2.12, pull: 66, ride: .3, together: .4, tear: 5, high: 5, slow: .8, kick: 24, back: 10, thanks: 1.2, near: 2, far: 6.5 };
export const WHISK = { reach: 2.6, lift: 1.2, alone: .6, rest: 2 };
export const MORE = {                                     // odds: in the lead, at the back
  fizz: { name: 'Fizz Rocket', uses: 2, odds: [.5, 3.5] },
  brolly: { name: 'Big Brolly', uses: 3, odds: [2.2, .4] },
  bun: { name: 'Sticky Bun', uses: 1, odds: [1, 3] },
  whisk: { name: 'Birch Whisk', uses: 4, odds: [2, 2], only: 'kalja-kellunta' },
  ...BIG,                                                 // v58: the anvil, the bath plug and the big beach ball
};

export class TourToys {
  constructor(S) { this.S = S; this.sim = S.sim; this.flying = []; this.big = new BigToys(this, this.sim.propGroup); const id = this.sim.river.level.id; this.kinds = Object.keys(MORE).filter(k => !MORE[k].only || MORE[k].only === id); }
  arm(t) { t.anvil = t.fizz = t.brolly = t.bun = t.jet = null; t.lift = t.spray = 0; }
  _say(kind, t, x = {}, p = t.rider.translation()) { this.sim.events.push({ t: kind, id: t.id, x: p.x, y: p.y, z: p.z, ...x }); }
  _dir(t) { const m = t.move, l = Math.hypot(m.x, m.z); if (l > .3) return { x: m.x / l, z: m.z / l }; const s = t.s + 6, x = this.sim.river.cx(s) - this.sim.river.cx(t.s), d = Math.hypot(x, 6); return { x: x / d, z: -6 / d }; }

  /** true when it was one of ours */
  use(t, kind, cone) {
    if (kind === 'fizz') { t.fizz = { phase: 'shake', T: FIZZ.shake }; t.cool = FIZZ.shake + FIZZ.jet; this._say('fizz', t, { what: 'shake' }); return true; }
    if (kind === 'brolly') { const d = this._danger(t) || t.aim; t.brolly = { T: BROLLY.open, x: d.x, z: d.z }; t.cool = BROLLY.open + .8; this._say('brolly', t, { what: 'open' }); return true; }
    if (kind === 'bun') { const to = this._mark(t, cone), p = t.rider.translation(); this.flying.push({ owner: t, to, age: 0, x: p.x + t.aim.x * .8, y: p.y + .7, z: p.z + t.aim.z * .8, vx: t.aim.x * BUN.speed, vz: t.aim.z * BUN.speed }); this._say('throw', t, { kind }); return true; }
    if (kind === 'whisk') { this._whisk(t); return true; }
    return this.big.use(t, kind);
  }

  // ── the brolly ───────────────────────────────────────────────────────────
  // where the nearest trouble is: a shot coming in first, then whoever is winding up, then whoever is close
  _danger(t) {
    const p = t.rider.translation(); let best = null, bd = 1e9; const look = (q, k) => { const x = q.x - p.x, z = q.z - p.z, d = Math.hypot(x, z); if (d > .3 && d < BROLLY.near * 1.6 && d * k < bd) { bd = d * k; best = { x: x / d, z: z / d }; } };
    for (const h of this.sim.shots) if (h.owner !== t) look(h, .3); for (const h of this.flying) if (h.owner !== t) look(h, .3);
    for (const o of this.sim.tubers) if (o !== t && !o.finished) look(o.rider.translation(), o.wind || o.squirting || o.scrap?.foe === t || o.line?.to === t ? .4 : 1);
    return best;
  }
  /** something pushes them toward (x, z). True if the brolly was in the way */
  guard(t, x, z, by, why) {
    const b = t.brolly; if (!b || !t.seated || why === 'brolly') return false;
    const l = Math.hypot(x, z) || 1; if (-(x * b.x + z * b.z) / l < BROLLY.arc) return false;
    this._say('block', t, { by: by ? by.id : -1, why });
    t.tube.body.applyImpulse({ x: x / l * BROLLY.give, y: 0, z: z / l * BROLLY.give }, true);
    if (by && by !== t && !by.finished) { const p = by.rider.translation(), q = t.rider.translation(); if (Math.hypot(p.x - q.x, p.z - q.z) < 4) { (by.seated ? by.tube.body : by.rider).applyImpulse({ x: -x / l * BROLLY.bounce * (by.seated ? 1 : .33), y: 0, z: -z / l * BROLLY.bounce * (by.seated ? 1 : .33) }, true); this.S.knock(by, .4, -x / l, -z / l, { x: -x / l * 4, y: 1, z: -z / l * 4 }, t, 'brolly'); } }
    b.hit = true; if (this.S.toys.wear(t, 'brolly')) t.brolly = null;
    return true;
  }

  /** the one thing that beats it from the front: a plunger sticks to it and has it out of your hands */
  snag(t, o, c) { const l = Math.hypot(c.vx, c.vz) || 1; if (-(c.vx * o.brolly.x + c.vz * o.brolly.z) / l < BROLLY.arc) return false; o.brolly = null; this.S.toys.drop(o); return true; }

  // ── the bun ──────────────────────────────────────────────────────────────
  _mark(t, cone) {
    const p = t.rider.translation(); let best = null, score = 1e9;
    for (const o of this.sim.tubers) { if (o === t || o.finished || !o.seated || o.bun || o.bubbleT > 0) continue; const q = o.rider.translation(), x = q.x - p.x, z = q.z - p.z, d = Math.hypot(x, z); if (d > BUN.range || Math.abs(q.y - p.y) > 2.5) continue; const a = Math.acos(clamp((x * t.aim.x + z * t.aim.z) / (d || 1), -1, 1)); if (a > cone + .7) continue; const k = d + a * 4; if (k < score) { score = k; best = o; } }
    if (best) { const q = best.rider.translation(), l = Math.hypot(q.x - p.x, q.z - p.z) || 1; t.aim.x = (q.x - p.x) / l; t.aim.z = (q.z - p.z) / l; }
    return best;
  }
  _fly(h) {
    h.age += DT; const o = h.to, p = h.owner.rider.translation(), v = h.owner.rider.linvel();
    if (o && !o.finished) { const q = o.rider.translation(), d = Math.hypot(q.x - h.x, q.z - h.z) || 1, k = 1 - Math.exp(-DT * 14); h.vx += ((q.x - h.x) / d * BUN.speed - h.vx) * k; h.vz += ((q.z - h.z) / d * BUN.speed - h.vz) * k; h.y += (q.y + .2 - h.y) * .12; }
    h.x += (h.vx + v.x) * DT; h.z += (h.vz + v.z) * DT;
    for (const o of this.sim.tubers) { if (o === h.owner || o.finished) continue; const q = o.rider.translation(); if (Math.hypot(q.x - h.x, q.z - h.z) < BUN.hit && Math.abs(q.y - h.y) < 1.8) { const l = Math.hypot(h.vx, h.vz) || 1; if (this.guard(o, h.vx / l, h.vz / l, h.owner, 'bun')) return true; this._stick(h.owner, o); return true; } }
    if (h.age > 1.1) { this.sim.events.push({ t: 'plop', x: h.x, y: h.y, z: h.z }); return true; }
    return false;
  }
  _stick(a, b) {
    if (!a.seated || !b.seated || a.bun || b.bun || a.finished || b.finished || b.bubbleT > 0 || b.safeT > 0) { const p = b.rider.translation(); this.sim.events.push({ t: 'plop', x: p.x, y: p.y, z: p.z }); return; }
    const p = a.rider.translation(), q = b.rider.translation(), d = Math.hypot(q.x - p.x, q.z - p.z);
    a.bun = b.bun = { a, b, age: 0, len: d, from: d, slow: 0 }; a.stats.hits++;
    for (const t of [a, b]) { if (t.scrap) t.scrap = null; } if (a.bot) this.S.counted(b);
    if (a.bot && b.bot) a.bot.lane = b.bot.lane; this._say('stick', b, { by: a.id });
  }
  /** it comes apart: `first` is whoever hopped, if anybody did */
  _part(c, why, first = null) {
    const { a, b } = c; a.bun = b.bun = null; a.stuck = b.stuck = false; a.lift = b.lift = 0; const p = a.rider.translation(); this._say('unstick', b, { by: a.id, why, first: first ? first.id : -1 });
    this.S.parted(a, b);
    if (first) {
      const o = first === a ? b : a, d = this._dir(first);
      first.tube.body.applyImpulse({ x: d.x * BUN.kick, y: 0, z: d.z * BUN.kick }, true); first.surgeT = Math.max(first.surgeT, .8);
      if (o.seated) { o.tube.body.applyImpulse({ x: -d.x * BUN.back, y: 0, z: -d.z * BUN.back }, true); this.S.knock(o, .4, -d.x, -d.z, { x: -d.x * 4, y: 1, z: -d.z * 4 }, first, 'bun'); }
    } else if (why === 'time') for (const t of [a, b]) t.surgeT = Math.max(t.surgeT, BUN.thanks);
  }
  _pair(c) {
    const { a, b } = c, p = a.rider.translation(), q = b.rider.translation(), dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz) || 1, nx = dx / d, nz = dz / d; c.age += DT;
    if (!a.seated || !b.seated || a.finished || b.finished || a.bubbleT > 0 || b.bubbleT > 0 || a.rope || b.rope) return this._part(c, 'lost');
    c.len = Math.max(BUN.len, c.len - Math.max(.5, c.from - BUN.len) / BUN.reel * DT);
    if (d > Math.max(BUN.tear, c.len + 2) || Math.abs(q.y - p.y) > BUN.high) return this._part(c, 'tear');
    if (c.age > BUN.set) { if (a.breakGrab && b.breakGrab) return this._part(c, 'time'); if (a.breakGrab || b.breakGrab) return this._part(c, 'hop', a.breakGrab ? a : b); }
    else for (const [t, o] of [[a, b], [b, a]]) if (t.breakGrab) o.tube.body.applyImpulse({ x: 0, y: 26, z: 0 }, true);       // still sticky: one hops and both go up
    if (c.age > BUN.last) return this._part(c, 'time');
    const u = a.tube.body.linvel(), v = b.tube.body.linvel(), sp = (Math.hypot(u.x, u.z) + Math.hypot(v.x, v.z)) / 2; c.slow = sp < 1 ? c.slow + DT : 0; if (c.slow > BUN.slow) return this._part(c, 'stall');
    const along = (v.x - u.x) * nx + (v.z - u.z) * nz, f = clamp((d - c.len) * 60 + along * 8, -30, BUN.pull) * DT, P = this.S.plunger;
    P._pull(a, nx * f, 0, nz * f); P._pull(b, -nx * f, 0, -nz * f);
    const ma = Math.hypot(a.move.x, a.move.z), mb = Math.hypot(b.move.x, b.move.z), same = ma > .3 && mb > .3 ? (a.move.x * b.move.x + a.move.z * b.move.z) / ma / mb : 0; c.same = same > BUN.together;
    a.lift = b.lift = c.same ? BUN.ride : 0; a.stuck = b.stuck = true;
  }
  /** what shakes one shakes the other. A wobble, never a swim */
  shared(t, x, z) { const o = t.bun && (t.bun.a === t ? t.bun.b : t.bun.a); if (o && !(o.reelT > 0) && !(o.knockT > 0) && !(o.safeT > 0)) { this.sim._flop(o, x * .5, z * .5); this.S.reel(o, x, z); } }

  // ── the whisk ────────────────────────────────────────────────────────────
  _whisk(t) {
    const p = t.rider.translation(), near = this.sim.tubers.filter(o => o !== t && o.seated && !o.finished && !(o.bubbleT > 0) && Math.hypot(o.rider.translation().x - p.x, o.rider.translation().z - p.z) < WHISK.reach && Math.abs(o.rider.translation().y - p.y) < 1.6);
    t.swingT = .3; t.swingKind = 'whisk'; t.cool = WHISK.rest;
    for (const o of [t, ...near]) { o.reelT = o.dizzyT = o.soakT = 0; o.tippy = 0; o.risky = false; o.surgeT = Math.max(o.surgeT, near.length ? WHISK.lift : WHISK.alone); }
    this._say('whisk', t, { kind: 'whisk', n: near.length, who: [t, ...near].map(o => o.id) });
  }

  // ── once a step ──────────────────────────────────────────────────────────
  gone(t) { t.anvil = null; if (t.bun) this._part(t.bun, 'lost'); t.fizz = t.brolly = null; t.lift = 0; }
  _jet(t) {
    const sim = this.sim, f = t.fizz, b = t.tube?.body;
    if (!t.seated || t.finished || t.bubbleT > 0) { t.fizz = null; return; }
    f.T -= DT;
    if (f.phase === 'shake') {
      if (t.reelT > 0 && t.reelT > 1.9) { t.fizz = null; b.applyTorqueImpulse({ x: 0, y: FIZZ.spin * (t.id & 1 ? 1 : -1), z: 0 }, true); this._say('fizz', t, { what: 'burst' }); return; }
      if (f.T <= 0) { const d = this._dir(t); f.phase = 'jet'; f.T = FIZZ.jet; f.x = d.x; f.z = d.z; this._say('fizz', t, { what: 'go' }); }
      return;
    }
    if (f.T <= 0) { t.fizz = null; return; }
    // you can lean it a little; knocked, it goes where it likes
    const d = this._dir(t), cur = Math.atan2(f.x, f.z); let da = Math.atan2(d.x, d.z) - cur; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
    const a = cur + (t.reelT > 0 ? FIZZ.loose * DT * (t.id & 1 ? 1 : -1) : clamp(da, -FIZZ.turn * DT, FIZZ.turn * DT)); f.x = Math.sin(a); f.z = Math.cos(a);
    const v = b.linvel(), sp = v.x * f.x + v.z * f.z, k = clamp((FIZZ.fast - sp) / 2, 0, 1) * (t.tube.wet >= 2 ? 1 : .5); b.applyImpulse({ x: f.x * FIZZ.push * k * DT, y: 0, z: f.z * FIZZ.push * k * DT }, true);
    const p = t.rider.translation();
    for (const o of sim.tubers) { if (o === t || o.finished) continue; const q = o.rider.translation(), x = q.x - p.x, z = q.z - p.z, l = Math.hypot(x, z); if (l > FIZZ.cone || l < .3 || Math.abs(q.y - p.y) > 1.6 || -(x * f.x + z * f.z) / l < .8) continue; if (this.guard(o, x / l, z / l, null, 'fizz')) continue; const j = FIZZ.kick * (1 - .6 * l / FIZZ.cone) * DT * (o.seated ? 1 : .33); (o.seated ? o.tube.body : o.rider).applyImpulse({ x: x / l * j, y: 0, z: z / l * j }, true); }
  }
  step() {
    this.big.step();
    for (let i = this.flying.length - 1; i >= 0; i--) if (this._fly(this.flying[i])) this.flying.splice(i, 1);
    // a brolly put up for nothing wears too: the wind has a go at it
    for (const t of this.sim.tubers) { if (t.fizz) this._jet(t); if (t.brolly && ((t.brolly.T -= DT) <= 0 || !t.seated || t.item?.kind !== 'brolly')) { const idle = t.brolly.T <= 0 && !t.brolly.hit; t.brolly = null; if (idle) this.S.toys.wear(t, 'brolly', BROLLY.idle); } if (t.bun && t.bun.a === t) this._pair(t.bun); }
  }

  // ── the bots ─────────────────────────────────────────────────────────────
  /** what a bot does with one of these: 'use' it now, or a moment to wait. Aim goes into b */
  bot(t, b, kind) {
    if (BIG[kind]) return this.big.bot(t, b, kind);
    const sim = this.sim, S = this.S, p = t.rider.translation(), R = sim.river;
    if (kind === 'fizz') {
      if (t.grip || t.grippedBy || t.reelT > 0 || t.tube.wet < 3 || t.s > R.LENGTH - 6) return .2;
      for (const k of sim.rocks) if (k.s - t.s > 0 && k.s - t.s < 13 && Math.abs(k.u - (p.x - R.cx(t.s))) < k.r + 1.4) return .25;
      return t.rank > 1 || S.dice() < .3 ? 'use' : 1;
    }
    if (kind === 'brolly') {
      // it has to notice first, and a bot notices a bit more than half the time
      let see = null; const near = (q, d) => Math.hypot(q.x - p.x, q.z - p.z) < d;
      for (const h of [...sim.shots, ...this.flying]) if (h.owner !== t && near(h, 7)) see = h;
      for (const o of sim.tubers) if (o !== t && !o.finished && near(o.rider.translation(), o.squirting ? 8 : 4) && (o.wind || o.squirting && (p.x - o.rider.translation().x) * o.aim.x + (p.z - o.rider.translation().z) * o.aim.z > 0 || o.scrap?.foe === t && o.scrap.tell >= 0 || !o.bot && near(o.rider.translation(), 2.6))) see = o;
      if (!see) { b.saw = null; return .05; }
      if (b.saw === see) return b.up ? .05 : .05;
      b.saw = see; return S.dice() < .55 ? 'use' : .3;
    }
    if (kind === 'bun') {
      if (t.bun || t.grip || t.grippedBy || t.reelT > 0) return .3;
      let best = null, bd = 1e9;
      for (const o of sim.tubers) { if (o === t || !S._free(o) || o.bun || o.rope || !(S.lets(t, o))) continue; const d = S._gap(t, o); if (d < BUN.near || d > BUN.far || o.s < t.s - (t.rank === 1 ? 3 : .5)) continue; if (d < bd) { bd = d; best = o; } }
      if (!best) return .25;
      const q = best.rider.translation(), l = Math.hypot(q.x - p.x, q.z - p.z) || 1; b.ax = (q.x - p.x) / l; b.az = (q.z - p.z) / l; return 'use';
    }
    if (kind === 'whisk') { const o = sim.tubers.some(o => o !== t && o.seated && !o.finished && S._gap(t, o) < WHISK.reach - .2); return S.shaky(t) || o && S.dice() < .5 || t.rank === sim.tubers.length && S.dice() < .15 ? 'use' : .4; }
    return .3;
  }
  /** stuck to somebody: some wait for the thank-you, some cannot */
  leave(t, inp) {
    const c = t.bun; if (!c) return; const m = (c.plan ||= {})[t.id] ||= { hop: this.S.dice() < (t === c.a ? .4 : .35), at: BUN.set + .3 + (BUN.last - BUN.set - .6) * this.S.dice() };
    if (m.hop && c.age > m.at) inp.hop = true;
    // two in one boat: a bot paddles the way its partner does (a person's way, always; between two bots the thrower leads)
    const o = c.a === t ? c.b : c.a; if (!m.hop || c.age < m.at - .4) if (!o.bot || t === c.b) { inp.mx = .3 * inp.mx + .7 * o.move.x; inp.mz = .3 * inp.mz + .7 * o.move.z; }
  }
}
