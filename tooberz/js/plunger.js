// THE PLUNGER: a grip on a long line. The scuffle owns it. It is in the canyon's crates where the
// slingshot is on the other rivers.
//
// A press fires it, and keeping the button down holds on when it lands. On somebody in a tube it is
// the ordinary grip from further off: it winds you in, pull away and let go and they are yanked.
// On a swimmer it fishes. On a boulder it swings you round. It has no body of its own: the cup is a
// point, and all it ever does is pull, softly, on both ends.

const DT = 1 / 60;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

export const PLUNGE = {
  range: 9, speed: 26, fall: 6,     // m of cord, m/s, and how much it drops on the way
  body: .8, side: .75,              // m from somebody that counts as a hit, and how far off to the side the aim helps
  back: .4,                         // s to reel an empty cord in
  arm: 2.1, reel: 1.5,              // m it winds in to, and s that takes
  pull: 66, fish: 42, swing: 95,    // N at most: on a rider, on a swimmer, round a boulder
  brace: .24, quick: .28,           // how wound up a yank has to be, and s stuck before it can be one
  yank: 13,                         // the pull on their tube when it is
  longest: 3, round: 1.6,           // s it holds on to a person, and to a boulder
  snap: 11, drop: 2.6,              // m apart, and m of height, at which it goes
  show: .12,                        // s it stays on for even when nobody is holding
  whip: 26, fast: 13,               // the push off a good swing, and the speed past which there is none
  near: 3, far: 8.5,                // m between which a bot will try it
};

export class Plunger {
  constructor(S) { this.S = S; this.sim = S.sim; }
  arm(t) { t.line = null; t.lineHeld = false; }
  /** somebody (other than `but`) has a cord on them */
  on(t, but = null) { return this.sim.tubers.some(o => o !== but && o.line?.to === t); }
  _say(kind, id, p, x = {}) { this.sim.events.push({ t: kind, id, x: p.x, y: p.y, z: p.z, ...x }); }

  // ── aim, fire, fly ───────────────────────────────────────────────────────
  // people first, a boulder only when nobody is in the way of the aim
  _aim(t, cone) {
    const p = t.rider.translation(), v = t.rider.linvel(), out = { x: t.aim.x, z: t.aim.z, y: 0, d: PLUNGE.range * .8 };
    let best = cone + .12;
    const look = (x, y, z, u, r) => {
      const far = Math.hypot(x - p.x, z - p.z); if (far < .8 || far - r > PLUNGE.range) return;
      const T = (far - r) / PLUNGE.speed, dx = x + (u.x - v.x) * T - p.x, dz = z + (u.z - v.z) * T - p.z, l = Math.hypot(dx, dz) || 1;
      const a = Math.acos(clamp((dx * t.aim.x + dz * t.aim.z) / l, -1, 1)) - Math.atan2(PLUNGE.side, l) * .4;
      if (a < best) { best = a; out.x = dx / l; out.z = dz / l; out.y = y - p.y + (u.y - v.y) * T; out.d = far - r; out.hit = true; }
    };
    for (const o of this.sim.tubers) if (o !== t && !o.finished) { const q = o.rider.translation(); look(q.x, q.y, q.z, o.rider.linvel(), 0); }
    if (!out.hit) for (const k of this.sim.rocks) if (k.y + k.r > p.y + .2) look(k.x, Math.min(k.y + k.r * .5, p.y + .6), k.z, { x: 0, y: 0, z: 0 }, k.r);
    return out;
  }
  fire(t, cone) {
    const a = this._aim(t, cone), p = t.rider.translation(), v = t.rider.linvel(), T = Math.max(.08, a.d / PLUNGE.speed);
    t.aim.x = a.x; t.aim.z = a.z; t.swingT = .3; t.swingKind = 'plunger';
    // `rx..` is how it flies as seen from the tube it left, which is what the arc and the reach are measured in
    t.line = { x: p.x + a.x * .7, y: p.y + .45, z: p.z + a.z * .7, vx: v.x + a.x * PLUNGE.speed, vy: v.y * .5 + (a.y - .3) / T + PLUNGE.fall * T / 2, vz: v.z + a.z * PLUNGE.speed,
      to: null, rock: null, phase: 'out', len: 0, taut: 0, age: 0, brace: 0, ran: 0 };
    this._say('plunge', t.id, t.line);
  }
  _fly(t, c) {
    const sim = this.sim, p = t.rider.translation(), sx = c.vx * DT, sy = c.vy * DT, sz = c.vz * DT, l2 = sx * sx + sy * sy + sz * sz;
    let hit = null, first = 1.01;
    for (const o of sim.tubers) {
      if (o === t || o.finished) continue;
      const q = o.rider.translation(), k = clamp(((q.x - c.x) * sx + (q.y - c.y) * sy + (q.z - c.z) * sz) / l2, 0, 1);
      if (k < first && Math.hypot(c.x + sx * k - q.x, (c.y + sy * k - q.y) * .8, c.z + sz * k - q.z) < PLUNGE.body) { first = k; hit = o; }
    }
    let rock = null;
    for (const o of sim.rocks) for (let i = 1; i < 4; i++) { const k = i / 3; if (k < first && Math.hypot(c.x + sx * k - o.x, c.y + sy * k - o.y, c.z + sz * k - o.z) < o.r + .08) { first = k; rock = o; hit = null; } }
    const k = Math.min(first, 1); c.x += sx * k; c.y += sy * k; c.z += sz * k; c.vy -= PLUNGE.fall * DT; c.ran += (PLUNGE.speed) * DT;
    c.len = Math.hypot(c.x - p.x, c.z - p.z);
    if (hit) { if (t.bot && !this.S.lets(t, hit)) return this.off(t, 'miss');      // meant for somebody else, and this one has had their share
      if (hit.seated ? !sim._grabbable(hit) : hit.bubbleT > 0) return this.off(t, 'miss'); return this._stick(t, c, hit, null); }
    if (rock) return this._stick(t, c, null, rock);
    if (c.ran > PLUNGE.range || c.age > .6 || c.y < sim.water.height(c.x, c.z) - .1 || c.y < sim.river.ground(c.x, c.z)) this.off(t, 'miss');
  }
  _stick(t, c, o, rock) {
    if (o?.brolly && this.S.extra.snag(t, o, c)) return this.off(t, 'miss');
    const p = t.rider.translation(); if (!o) { const q = Math.hypot(c.x - rock.x, c.y - rock.y, c.z - rock.z) || 1; for (const k of ['x', 'y', 'z']) c[k] = rock[k] + (c[k] - rock[k]) / q * rock.r; }      // flat on the face of it
    c.to = o; c.rock = rock; c.phase = 'stuck'; c.age = 0; if (o) this._cup(t, c, o);
    const q = o ? o.rider.translation() : c; c.len = Math.hypot(q.x - p.x, q.z - p.z); c.from = c.len; c.turn = 0; c.a = Math.atan2(p.x - c.x, p.z - c.z);
    if (o) { t.stats.hits++; if (o.scrap) o.scrap = null; if (t.bot) this.S.counted(o); }
    this._say('thunk', o ? o.id : -1, c, { by: t.id });
    this.S.toys.wear(t, 'plunger');                                              // it wears by sticking: a miss is free, and the last one holds on too
  }
  // where it sits on them: the near side of the chest
  _cup(t, c, o) { const p = t.rider.translation(), q = o.rider.translation(), d = Math.hypot(p.x - q.x, p.z - q.z) || 1; c.x = q.x + (p.x - q.x) / d * .36; c.y = q.y + .2; c.z = q.z + (p.z - q.z) / d * .36; }

  // ── letting go ───────────────────────────────────────────────────────────
  // it comes off and is reeled in, unless whoever had it, or was on it, is out of the picture
  off(t, why) {
    const c = t.line; if (!c || c.phase === 'back') return;
    c.phase = 'back'; c.age = 0; c.to = c.rock = null; c.taut = 0; c.bx = c.x; c.by = c.y; c.bz = c.z; t.tired = true;
    this._say('plungeoff', t.id, c, { why });
  }
  _back(t) { t.line = null; this.S.toys.rest(t, 'plunger'); }
  clear(t) {
    if (t.line) { this.off(t, 'lost'); this._back(t); }
    for (const o of this.sim.tubers) if (o.line?.to === t) this.off(o, 'lost');
  }

  // ── once a step ──────────────────────────────────────────────────────────
  step() {
    for (const t of this.sim.tubers) {
      const c = t.line; if (!c) continue;
      if (t.finished || t.bubbleT > 0) { this.clear(t); continue; }
      c.age += DT;
      if (c.phase === 'out') this._fly(t, c);
      else if (c.phase === 'back') {
        const p = t.rider.translation(), k = clamp(c.age / PLUNGE.back, 0, 1); c.x = c.bx + (p.x - c.bx) * k; c.y = c.by + (p.y + .4 - c.by) * k; c.z = c.bz + (p.z - c.bz) * k; c.len = Math.hypot(c.x - p.x, c.z - p.z);
        if (k >= 1) this._back(t);
      } else if (c.rock) this._swing(t, c);
      else this._haul(t, c);
    }
  }
  /** half through the shoulders and half through the seat, as with hands */
  _pull(t, x, y, z) {
    if (!t.seated) return t.rider.applyImpulse({ x, y, z }, true);
    const p = t.rider.translation(); t.rider.applyImpulseAtPoint({ x: x / 2, y, z: z / 2 }, { x: p.x, y: p.y + .31, z: p.z }, true); t.tube.body.applyImpulse({ x: x / 2, y: 0, z: z / 2 }, true);
  }
  _haul(t, c) {
    const sim = this.sim, S = this.S, o = c.to, p = t.rider.translation(), q = o.rider.translation();
    const dx = q.x - p.x, dz = q.z - p.z, dy = q.y - p.y, d = Math.hypot(dx, dz), nx = dx / (d || 1), nz = dz / (d || 1);
    this._cup(t, c, o);
    if (o.finished || o.bubbleT > 0 || o.safeT > 0 && o.seated || t.grippedBy || t.grip) return this.off(t, 'lost');
    if (o.breakGrab) return this.off(t, 'hop');
    if (d > PLUNGE.snap || Math.abs(dy) > PLUNGE.drop) return this.off(t, 'snap');
    if (!t.lineHeld && c.age > PLUNGE.show) return o.seated && c.brace >= PLUNGE.brace && c.age >= PLUNGE.quick ? this._yank(t, c, o, nx, nz, q) : this.off(t, 'letgo');
    if (c.age > PLUNGE.longest) return this.off(t, 'tired');
    c.len = Math.max(PLUNGE.arm, c.len - Math.max(1, c.from - PLUNGE.arm) / PLUNGE.reel * DT);
    if (c.len <= PLUNGE.arm && d < 2.7) {                                        // all the way in: from here on it is a hand
      if (o.seated && sim._grabbable(t) && S._free(o) && !S.paused(t, o) && Math.abs(dy) < 1.2) {
        const brace = c.brace; this.off(t, 'hand'); this._back(t); t.tired = false; t.press = 'grab';
        t.grip = { other: o, age: 0, brace, pull: 0 }; o.grippedBy = t; o.scrap = null; if (!o.bot) o.gripAt = sim.clock;
        return this._say('grab', o.id, q, { by: t.id });
      }
      if (!o.seated && d < 1.9) return this.off(t, 'in');
    }
    const away = -(t.move.x * nx + t.move.z * nz);
    c.brace = clamp(c.brace + (away > .38 ? Math.min(1, away + .52) : -.72) * DT, 0, .6);
    const u = t.rider.linvel(), v = o.rider.linvel(), along = (v.x - u.x) * nx + (v.z - u.z) * nz, most = o.seated && t.seated ? PLUNGE.pull : PLUNGE.fish;
    const f = clamp((d - c.len) * 50 + along * 6, 0, most); c.taut = f / most;
    this._pull(t, nx * f * DT, 0, nz * f * DT); this._pull(o, -nx * f * DT, 0, -nz * f * DT);
  }
  _yank(t, c, o, nx, nz, q) {
    const S = this.S, k = clamp((c.brace - .24) / .36, 0, 1), j = PLUNGE.yank * (.7 + .3 * k), tube = o.tube;
    this.off(t, 'yank');
    tube.hitBy = t; tube.hitT = this.sim.clock;
    const went = S.knock(o, .5 + .4 * k, -nx, -nz, { x: -nx * j, y: 1 + k, z: -nz * j }, t, 'yank');
    if (!went) { tube.body.applyImpulse({ x: -nx * j, y: 0, z: -nz * j }, true); o.rider.applyImpulse({ x: -nx * j * .25, y: 0, z: -nz * j * .25 }, true); }
    this._pull(t, nx * j * .6, 0, nz * j * .6);
    this._say('yank', o.id, q, { by: t.id, in: went, line: true });
  }
  // a one-sided spring: it only ever stops you going further away, and never for long
  _swing(t, c) {
    const p = t.rider.translation(), dx = c.x - p.x, dz = c.z - p.z, d = Math.hypot(dx, dz) || 1, nx = dx / d, nz = dz / d, v = t.rider.linvel(), M = t.seated ? 1 : .38;
    const a = Math.atan2(-dx, -dz); let da = a - c.a; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; c.turn += da; c.a = a;
    if (t.grippedBy) return this.off(t, 'lost');
    if (d > PLUNGE.snap + 1 || Math.abs(c.y - p.y) > PLUNGE.drop + 1) return this.off(t, 'snap');
    if (!t.lineHeld && c.age > PLUNGE.show || c.age > PLUNGE.round) {
      const sp = Math.hypot(v.x, v.z), good = Math.abs(c.turn) > .6 && sp > 1.5;
      if (good && sp < PLUNGE.fast) this._pull(t, v.x / sp * PLUNGE.whip * M, 0, v.z / sp * PLUNGE.whip * M);
      return this.off(t, good ? 'swing' : c.age > PLUNGE.round ? 'tired' : 'letgo');
    }
    const f = clamp((d - c.len) * 60 - (v.x * nx + v.z * nz) * 9, 0, PLUNGE.swing); c.taut = d > c.len ? f / PLUNGE.swing : 0;
    if (d > c.len) this._pull(t, nx * f * M * DT, 0, nz * f * M * DT);
  }

  // ── the bots ─────────────────────────────────────────────────────────────
  /** where to point it, or null: whoever is a little way ahead, sometimes whoever is beside */
  eye(t) {
    const S = this.S, sim = this.sim; if (t.reelT > 0 || t.peace || !sim._grabbable(t)) return null;
    let best = null, score = 1e9;
    for (const o of sim.tubers) {
      if (o === t || !S._free(o) || this.on(o) || S.paused(t, o) || !S._fair(t, o) && !(S.lets(t, o) && o.s > t.s)) continue;
      const d = S._gap(t, o); if (d < PLUNGE.near || d > PLUNGE.far) continue;
      const k = d + (o.s > t.s + 1 ? 0 : 6) - (S.shaky(o) ? 3 : 0); if (k < score) { score = k; best = o; }
    }
    if (!best) return null;
    const p = t.rider.translation(), q = best.rider.translation(), a = Math.atan2(q.x - p.x, q.z - p.z) + (S.dice() - .5) * .24;
    return { x: Math.sin(a), z: Math.cos(a) };
  }
  /** a bot with a cord out */
  haul(t, inp) {
    const S = this.S, c = t.line, o = c.to; t.scrap = null; t.bot.hold = 0; inp.fire = false;
    if (c.phase === 'back') return;
    const plan = c.plan ||= { yank: S.dice() < .65, until: .7 + 1.3 * S.dice(), late: .1 + .25 * S.dice() };
    if (o && o.seated && S.ready(o)) plan.see ??= c.age + plan.late; else plan.see = undefined;
    inp.grab = c.phase === 'out' || c.age < plan.until && !(plan.yank && c.brace > PLUNGE.brace && c.age > plan.see);
    if (o && o.seated && plan.yank && c.age > .2) { const p = t.rider.translation(), q = o.rider.translation(), d = Math.hypot(p.x - q.x, p.z - q.z) || 1; inp.mx = (p.x - q.x) / d; inp.mz = (p.z - q.z) / d; }
  }
  /** a bot with one on it: some hop it off, after a moment */
  shake(t, inp) {
    const h = this.sim.tubers.find(o => o.line?.to === t); if (!h) return;
    const m = h.line.theirs ||= { hop: this.S.dice() < .35, at: .5 + .7 * this.S.dice() };
    if (m.hop && h.line.age > m.at) inp.hop = true;
  }
}
