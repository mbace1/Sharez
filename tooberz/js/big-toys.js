// THREE BIG TOYS (v58), all of them the river's own business. TourToys owns this, so it is only there on a World
// Tour river. One job each:
//   anvil   up you go, and down on everybody round you
//   plug    throw it at the river, and where it lands somebody has pulled the plug: round and round they go
//   beach   a beach ball as big as you are, bowled down the river. It bounces off things and they off it
import RAPIER from '../vendor/rapier.mjs';
const DT = 1 / 60;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

export const ANVIL = { up: 9.4, down: 15, most: 2.2, r: 5, power: 120, near: 3.7, hard: .7, eye: 3.4 };
export const PLUG = { last: 4.4, r: 4.4, eye: 1.25, drift: .6, spin: 5.4, pull: 2.6, grip: 3.4, held: .8, turn: 9, near: 4, far: 10, most: 3 };
export const BEACH = { r: .95, mass: 2.4, speed: 9.5, lob: 1.2, last: 11, own: .7, again: .9, hit: 3, shove: 46, knock: .45, most: 2, far: 13 };
const BREATHER = 9;                                       // s
export const BIG = {                                      // odds: in the lead, at the back
  anvil: { name: 'Anvil', uses: 2, odds: [1.5, 2.5] },
  plug: { name: 'Bath Plug', uses: 2, odds: [1.5, 1.5] },
  beach: { name: 'Big Beach Ball', uses: 2, odds: [1.2, 2.6] },
};

export class BigToys {
  constructor(X, group) { this.X = X; this.S = X.S; this.sim = X.sim; this.group = group; this.pools = []; this.balls = []; }
  _say(t, kind, x = {}, p = t.rider.translation()) { this.sim.events.push({ t: kind, id: t.id, x: p.x, y: p.y, z: p.z, ...x }); }

  // the breather everybody gets from the computers (toys.js): one of these on a person, and for a while none of them
  // aims another at them, nor counts it when they are only standing by
  _fair(t, o) { return !t.bot || o.bot || this.sim.clock - o.toyAt >= BREATHER; }
  _hit(by, o, k, x, z, up, why) {
    if (!this._fair(by, o)) return; if (by.bot && !o.bot) { o.toyAt = this.sim.clock; o.toyBy = by.id; }
    if (this.S.knock(o, k, x, z, { x: x * 4, y: up, z: z * 4 }, by, why) || o.reelT > 1.9) by.stats.hits++;
  }

  /** true when it was one of these */
  use(t, kind) {
    if (kind === 'anvil') { t.anvil = { phase: 'up', T: 0 }; t.cool = 1.6; if (t.seated) this._throw(t, ANVIL.up); this._say(t, 'anvil', { what: 'up' }); return true; }
    if (kind === 'plug') {
      const p = t.rider.translation(), v = t.rider.linvel(); let far = 7;
      // under whoever is that way, or seven metres off
      let best = .8; for (const o of this.sim.tubers) { if (o === t || o.finished) continue; const q = o.rider.translation(), X = q.x - p.x, Z = q.z - p.z, d = Math.hypot(X, Z) || 1, c = (X * t.aim.x + Z * t.aim.z) / d; if (d > PLUG.near - 1.5 && d < PLUG.far && c > best) { best = c; far = d; t.aim.x = X / d; t.aim.z = Z / d; } }
      const x = p.x + t.aim.x * far, z = p.z + t.aim.z * far;
      if (this.pools.length >= PLUG.most) this.pools.shift(); this.pools.push({ owner: t, x, z, vx: v.x * .6, vz: v.z * .6, age: 0, in: new Map() }); t.cool = .6; this._say(t, 'plug', { what: 'pull' }, { x, y: p.y, z }); return true;
    }
    if (kind === 'beach') {
      const sim = this.sim, p = t.rider.translation(), v = t.rider.linvel(); if (this.balls.length >= BEACH.most) this._pop(this.balls.shift());
      const body = sim.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(p.x + t.aim.x * 1.9, p.y + .55, p.z + t.aim.z * 1.9).setAngularDamping(.4).setCanSleep(false).setCcdEnabled(true));
      sim.world.createCollider(RAPIER.ColliderDesc.ball(BEACH.r).setMass(BEACH.mass).setRestitution(.7).setFriction(.35).setCollisionGroups(this.group), body);
      body.setLinvel({ x: v.x + t.aim.x * BEACH.speed, y: Math.max(0, v.y) + BEACH.lob, z: v.z + t.aim.z * BEACH.speed }, true); body.setAngvel({ x: t.aim.z * 7, y: 0, z: -t.aim.x * 7 }, true);
      this.balls.push({ body, owner: t, age: 0, hit: new Map() }); t.cool = .7; this._say(t, 'throw', { kind }); return true;
    }
    return false;
  }

  // ── the anvil ────────────────────────────────────────────────────────────
  _throw(t, y) { for (const b of [t.tube.body, t.rider, ...t.arms]) { const v = b.linvel(); b.setLinvel({ x: v.x, y, z: v.z }, true); } }
  _anvil(t) {
    const A = t.anvil; A.T += DT;
    if (!t.seated || t.finished || t.bubbleT > 0 || t.rope) { t.anvil = null; return; }
    t.tippy = 0; t.knockT = Math.max(t.knockT, .2);                       // nobody tips somebody who is holding an anvil over them
    const v = t.tube.body.linvel();
    if (A.phase === 'up') { if (A.T > .25 && v.y < .6 || A.T > 1.2) { A.phase = 'down'; this._throw(t, -ANVIL.down); } return; }
    if (t.tube.wet < 2 && A.T < ANVIL.most) return;
    const p = t.tube.body.translation(); t.anvil = null; t.landT = 0; t.knockT = .6; this._throw(t, 2);
    for (const o of this.sim.tubers) {
      if (o === t || !o.seated || o.finished) continue; const q = o.rider.translation(), x = q.x - p.x, z = q.z - p.z, d = Math.hypot(x, z) || 1; if (d > ANVIL.near || Math.abs(q.y - p.y) > 2.2) continue;
      this._hit(t, o, ANVIL.hard, x / d, z / d, 3, 'anvil');
    }
    this.sim._blast(p.x, p.y, p.z, ANVIL.r, ANVIL.power, 0, t, 'anvil', t);
  }

  // ── the plug ─────────────────────────────────────────────────────────────
  _pool(w) {
    const sim = this.sim, f = this.f ||= { x: 0, z: 0 }; w.age += DT; sim.water.flow(w.x, w.z, f); const e = 1 - Math.exp(-DT * 4); w.vx += (f.x * PLUG.drift - w.vx) * e; w.vz += (f.z * PLUG.drift - w.vz) * e; w.x += w.vx * DT; w.z += w.vz * DT;
    const s = -w.z, c = sim.river.cx(s), hw = Math.max(1, sim.river.halfW(s) - 1.6); w.x = clamp(w.x, c - hw, c + hw);
    if (w.age > PLUG.last || s > sim.river.LENGTH - 4) return true;
    const on = Math.min(1, w.age * 2.5) * Math.min(1, (PLUG.last - w.age) * 2), y = sim.water.height(w.x, w.z);
    for (const t of sim.tubers) {
      if (t.finished || t === w.owner || t.rope || t.anvil) continue; const b = t.seated ? t.tube.body : t.rider, p = b.translation(), x = p.x - w.x, z = p.z - w.z, d = Math.hypot(x, z); if (d > PLUG.r || Math.abs(p.y - y) > 1.8) continue;
      let k = w.in.get(t.id); if (!k && !this._fair(w.owner, t)) continue; if (!k) w.in.set(t.id, k = { T: 0, out: false }); if (k.out) continue;
      if (!k.T) { this._say(t, 'plug', { what: 'in', by: w.owner.id, first: w.in.size === 1 }); if (t.seated) { t.tube.hitBy = w.owner; t.tube.hitT = sim.clock; } }
      k.T += DT; const nx = x / (d || 1), nz = z / (d || 1), v = b.linvel(), m = t.seated ? 9 : 3, g = on * PLUG.grip * m * DT * (1 - .45 * d / PLUG.r), q = Math.min(1, d / PLUG.eye), wx = w.vx - nz * PLUG.spin * q - nx * PLUG.pull * q, wz = w.vz + nx * PLUG.spin * q - nz * PLUG.pull * q;
      b.applyImpulse({ x: clamp(wx - v.x, -6, 6) * g, y: 0, z: clamp(wz - v.z, -6, 6) * g }, true); if (t.seated) b.applyTorqueImpulse({ x: 0, y: -PLUG.turn * on * DT, z: 0 }, true); t.dizzyT = Math.max(t.dizzyT, .5);
      if (k.T > PLUG.held && d < PLUG.r * .62 || k.T > PLUG.held * 2) {      // it has had enough of you
        k.out = true; const o = v.x * -nz + v.z * nx > 0 ? 1 : -1, ox = -nz * o, oz = nx * o; b.applyImpulse({ x: ox * 3 * m, y: 4 * m, z: oz * 3 * m }, true); if (t.seated) this._hit(w.owner, t, .5, ox, oz, 3, 'plug'); this._say(t, 'plug', { what: 'spit', by: w.owner.id });
      }
    }
    return false;
  }

  // ── the ball ─────────────────────────────────────────────────────────────
  _pop(B) { const p = B.body.translation(); this._say(B.owner, 'beach', { what: 'pop' }, p); this.sim.world.removeRigidBody(B.body); }
  _ball(B) {
    const sim = this.sim, p = B.body.translation(), v = B.body.linvel(); B.age += DT;
    if (B.age > BEACH.last || p.y < sim.river.surfY(-p.z) - 8 || -p.z > sim.river.LENGTH + 20) { this._pop(B); return true; }
    sim._float(B.body, p.x, p.y, p.z, BEACH.r, BEACH.mass, .3, .55, 1.6, 1.1, false);
    for (const t of sim.tubers) {
      if (t.finished || t === B.owner && B.age < BEACH.own || (B.hit.get(t.id) || -9) > B.age - BEACH.again) continue; const b = t.seated ? t.tube.body : t.rider, q = b.translation(), x = q.x - p.x, z = q.z - p.z, d = Math.hypot(x, z) || 1; if (d > BEACH.r + (t.seated ? 1.15 : .5) || Math.abs(q.y - p.y) > 2) continue;
      const u = b.linvel(), nx = x / d, nz = z / d, in_ = (v.x - u.x) * nx + (v.z - u.z) * nz; if (in_ < -1.5) continue; B.hit.set(t.id, B.age);      // it is already on its way out
      const k = clamp((in_ + 2) / 9, .25, 1), by = B.owner, m = t.seated ? 1 : .33; b.applyImpulse({ x: nx * BEACH.shove * k * m, y: 9 * m * k, z: nz * BEACH.shove * k * m }, true); B.body.applyImpulse({ x: -nx * BEACH.mass * 5 * k, y: BEACH.mass * 4.5, z: -nz * BEACH.mass * 5 * k }, true);
      if (t.seated && t !== by) { t.tube.hitBy = by; t.tube.hitT = sim.clock; if (in_ > BEACH.hit - 1.5) this._hit(by, t, BEACH.knock, nx, nz, 2, 'beach'); }
      this._say(t, 'beach', { what: 'bonk', by: by.id, power: k }, p);
    }
    return false;
  }

  step() {
    for (const t of this.sim.tubers) if (t.anvil) this._anvil(t);
    for (let i = this.pools.length - 1; i >= 0; i--) if (this._pool(this.pools[i])) this.pools.splice(i, 1);
    for (let i = this.balls.length - 1; i >= 0; i--) if (this._ball(this.balls[i])) this.balls.splice(i, 1);
  }

  /** what a bot does with one: 'use' it now, or a moment to wait */
  bot(t, b, kind) {
    const sim = this.sim, S = this.S, p = t.rider.translation(), others = sim.tubers.filter(o => o !== t && !o.finished);
    if (kind === 'anvil') { if (!t.seated || t.tube.wet < 2 || t.grip || t.grippedBy || t.bun || sim.low?.near(t)) return .3; const n = others.filter(o => o.seated && this._fair(t, o) && S._gap(t, o) < ANVIL.eye).length; return n > 1 || n && S.dice() < .5 ? 'use' : .35; }
    if (kind === 'plug') {
      let best = null, bd = PLUG.far; for (const o of others) { if (!this._fair(t, o)) continue; const d = S._gap(t, o); if (d > PLUG.near && d < bd) { bd = d; best = o; } }
      if (!best || t.s > sim.river.LENGTH - 25 || S.dice() > .6) return .5; const q = best.rider.translation(), l = Math.hypot(q.x - p.x, q.z - p.z) || 1; b.ax = (q.x - p.x) / l; b.az = (q.z - p.z) / l; return 'use';
    }
    let best = null, bd = BEACH.far; for (const o of others) { if (!o.seated || o.s < t.s + .5 || !this._fair(t, o)) continue; const d = S._gap(t, o); if (d > 2.5 && d < bd) { bd = d; best = o; } }
    if (!best) return .3; const q = best.rider.translation(), v = best.rider.linvel(), k = bd / BEACH.speed * .6, x = q.x + v.x * k - p.x - t.rider.linvel().x * k, z = q.z + v.z * k - p.z - t.rider.linvel().z * k, l = Math.hypot(x, z) || 1; b.ax = x / l; b.az = z / l; return 'use';
  }
}
