// MAMA DUCK (v48). Everybody on this river keeps throwing her ducklings about, and she has had enough. She comes up in
// front of whoever is winning, looks at them, and jumps on them: a red ring on the water says where, more than a second
// before. When she comes down she is dizzy, and that is when you ram her; anything thrown at her counts too, at any time.
// Hit her often enough, all of you together, and she lets go of her air and is gone, and everybody who helped gets a push.
// Now and then on a World Tour river, and always in her own round of a Float Night. Rules only (boss-view.js draws her).
const DT = 1 / 60, clamp = (x, a, b) => x < a ? a : x > b ? b : x;
export const BOSS = {
  often: .34, at: .42, sprint: .1,   // how many races have her, and how far down the river (and down a sprint) she comes up
  hp: 3,                             // and one more for every three on the river
  ahead: 11, look: [2, 1.2],         // m in front of the leader, and s of looking at them: the first time and after that
  aim: 1.15, fly: .55, dizzy: 2.8,   // s of the ring on the water, in the air, and of seeing stars
  reach: 3.6, under: 2.5, power: 62, // m, m and how hard: the splash, and right under her
  body: 2.3, ram: 2.9,               // m
  push: 2.2, stay: 32, sink: 1.4,    // s of riding fast for whoever helped, s she stays at the most, s of going
};
export class Boss {
  constructor(sim, always) {
    this.sim = sim; const R = sim.river; this.R = R; this.dice = R.mulberry(sim.seed * 2203 + 5); this.phase = 'none'; this.comes = always || !R.sprint && this.dice() < BOSS.often;
    this.from = R.START_S + (R.LENGTH - R.START_S) * (R.sprint ? BOSS.sprint : BOSS.at); this.max = this.hp = BOSS.hp + Math.floor(sim.tubers.length / 3);
    Object.assign(this, { s: 0, u: 0, y: 0, x: 0, z: 0, yaw: 0, t: 0, age: 0, sore: 0, mark: null, target: -1, helped: new Set(), last: new Map() });
  }
  get here() { return this.phase !== 'none' && this.phase !== 'over'; }
  _say(what, id = -1) { this.sim.events.push({ t: 'boss', what, id, hp: this.hp, x: this.x, y: this.y + 1.5, z: this.z }); }
  _go(phase) { this.phase = phase; this.t = 0; }
  /** where she would be in the way of something that is there already: a tomb, a bridge, the party pool, the leap */
  _shut(s) { return (this.R.level.noArch || []).some(([a, b]) => s > a - 14 && s < b + 4) || s > this.R.LENGTH - 26; }
  _leader() { let a = null; for (const t of this.sim.tubers) if (!t.finished && !t.out && t.seated && (!a || t.s > a.s)) a = t; return a; }
  hurt(t) {
    if (!this.here || this.sore > 0 || this.phase === 'sink' || this.phase === 'gone' || this.phase === 'rise') return false; this.hp--; this.sore = .5; if (t) { this.helped.add(t.id); if (t.stats) t.stats.hits++; }
    if (this.hp > 0) { this._say('hit', t?.id ?? -1); return true; }
    this._go('gone'); this.mark = null; this._say('beaten', t?.id ?? -1);
    for (const o of this.sim.tubers) if (this.helped.has(o.id) && !o.finished) { o.surgeT = Math.max(o.surgeT || 0, BOSS.push); o.tippy = o.reelT = 0; } return true;
  }
  step() {
    const { sim, R } = this; if (!this.comes || this.phase === 'over') return; const W = sim.water, boss = this._leader();
    if (this.phase === 'none') {
      if (!boss || boss.s < this.from || sim.water.bore?.on) return; let room = true; for (let d = 0; d <= (R.sprint ? 50 : 90); d += 5) if (this._shut(boss.s + BOSS.ahead + d)) room = false; if (!room) { this.from = boss.s + 4; if (boss.s > R.LENGTH - 90) this.phase = 'over'; return; }
      this.s = boss.s + BOSS.ahead + 5; this.u = 0; this.first = true; this._go('rise'); this._place(-3); this._say('up'); W.splash(this.x, this.z, .8, 5, 2);
    }
    this.t += DT; this.age += DT; this.sore = Math.max(0, this.sore - DT);
    if (this.phase === 'gone') { this.y += (6 + 9 * this.t) * DT; this.yaw += 14 * DT; this.x += Math.sin(this.t * 9) * 6 * DT; this.z -= 7 * DT; if (this.t > 2.2) this._go('over'); return; }
    if (this.phase === 'sink') { this._place(-3.4 * clamp(this.t / BOSS.sink, 0, 1)); if (this.t > BOSS.sink) this._go('over'); return; }
    if (this.phase !== 'fly' && (!boss || this.age > BOSS.stay || this._shut(this.s))) { this.mark = null; this._go('sink'); this._say('off'); return; }
    if (this.phase === 'rise') { this._keep(boss, 1); this._place(-3 + 3 * clamp(this.t / .8, 0, 1)); if (this.t > .8) this._go('look'); }
    else if (this.phase === 'look') {
      this._keep(boss, 1); this._place(.12 * Math.sin(this.t * 9));
      if (this.t > BOSS.look[this.first ? 0 : 1] && !(boss.safeT > 0)) { this.first = false; this.target = boss.id; const p = boss.rider.translation(), v = boss.rider.linvel(), T = BOSS.aim + BOSS.fly, s = -p.z - v.z * T, hw = R.halfW(s) - 2; this.mark = { s, x: clamp(p.x + v.x * T * .5 + (R.cx(s) - R.cx(-p.z)), R.cx(s) - hw, R.cx(s) + hw), z: -s }; this._go('aim'); this._say('aim', boss.id); }
    } else if (this.phase === 'aim') { this._keep(boss, .8); this._place(-.35 * clamp(this.t / BOSS.aim, 0, 1)); if (this.t > BOSS.aim) { this.o = { x: this.x, y: this.y, z: this.z }; this._go('fly'); this._say('jump', this.target); } }
    else if (this.phase === 'fly') {
      const k = clamp(this.t / BOSS.fly, 0, 1), m = this.mark, y = R.surfY(m.s); this.x = this.o.x + (m.x - this.o.x) * k; this.z = this.o.z + (m.z - this.o.z) * k; this.y = this.o.y + (y - this.o.y) * k + 12 * k * (1 - k); this.s = -this.z; this.u = this.x - R.cx(this.s);
      if (k >= 1) { sim._blast(m.x, y, m.z, BOSS.reach, BOSS.power, BOSS.under, null, 'mama'); this.mark = null; this._go('dizzy'); this._say('down'); }
    } else if (this.phase === 'dizzy') { this.s += R.speed(this.s) * .8 * DT; this._place(.1 * Math.sin(this.t * 6)); this.yaw += 1.1 * Math.sin(this.t * 5) * DT; if (this.t > BOSS.dizzy) this._go('look'); }
    this._hits();
  }
  _keep(t, k) { const want = t.s + BOSS.ahead, p = t.rider.translation(), u = p.x - this.R.cx(-p.z), hw = this.R.halfW(this.s) - 2.6; this.s += clamp((want - this.s) * 2.2 + this.R.speed(t.s) * .8, 0, 24) * DT * k; this.u = clamp(this.u + clamp(u - this.u, -4, 4) * DT * k, -hw, hw); const a = Math.atan2(p.x - this.x, p.z - this.z); this.yaw += Math.atan2(Math.sin(a - this.yaw), Math.cos(a - this.yaw)) * 6 * DT; }
  _place(dy) { this.x = this.R.cx(this.s) + this.u; this.z = -this.s; this.y = this.sim.water.height(this.x, this.z) + dy; }
  _hits() {
    const { sim } = this; if (!this.here || this.phase === 'gone') return; const near = (p, r) => Math.hypot(p.x - this.x, p.z - this.z) < r && Math.abs((p.y ?? this.y) - this.y) < 4.5;
    for (const e of sim.events) if (e.why !== 'mama' && !e.seen) { if (e.t === 'boom' && near(e, (e.r || 2) + BOSS.body - .6)) { e.seen = 1; if (this.hurt(sim.tubers[e.id ?? e.by] || null)) break; } else if (e.t === 'whack' && near(e, 3.6)) { e.seen = 1; if (this.hurt(sim.tubers[e.id])) break; } }
    for (const o of [...sim.shots, ...sim.pebbles]) { const p = o.body ? o.body.translation() : o; if (near(p, BOSS.body) && !o.mama) { o.mama = 1; const by = typeof o.owner === 'number' ? sim.tubers[o.owner] : o.owner; this.hurt(by || null); } }
    if (this.phase !== 'dizzy' || this.t < .25) return;
    for (const t of sim.tubers) { if (!t.seated || t.finished || t.bubbleT > 0 || sim.time - (this.last.get(t.id) ?? -9) < 1.4) continue; const b = t.tube.body, p = b.translation(); if (!near(p, BOSS.ram)) continue;
      this.last.set(t.id, sim.time); const v = b.linvel(), dx = p.x - this.x, dz = p.z - this.z, side = (dx || .01) > 0 ? 1 : -1, w = { x: side * 4.2, y: Math.max(v.y, 3), z: Math.min(v.z, -5) }; b.setLinvel(w, true); t.rider.setLinvel(w, true); this.hurt(t); }
  }
}
