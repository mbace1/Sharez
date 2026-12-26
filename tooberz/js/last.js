// LAST ONE AFLOAT (v23): arches stand over the river, one fewer than there are riders. Everybody but
// one gets through each: when the last but one goes under it, the one still behind is out. So it is
// always the race at the BACK that counts, and there is always one.
//
//   FAIR      nobody goes out by a hair. If the last two are closer than GAP the arch waits, and they
//             race on until one of them is clearly behind (what counts as clearly shrinks while it waits)
//   WARNED    from WARN metres before the arch somebody is `danger`: who would go out right now. Nobody
//             goes who has not been it for TOLD seconds: overtaken on the line, you get that long to answer
//   LAST IS LAST  an airlift puts a straggler nearer, but never past anybody
//   THE BANK  whoever is out bounces along the bank on their tube, a little ahead of whoever they are
//             aiming at, and lobs balloons and ducks. Everything they throw shows where it will land a
//             second before it does. They have a cooldown, nobody is hit twice in a row, and the CPUs
//             among them take turns, throw at whoever is in FRONT, and leave the one in danger alone.
//
// It hangs off the sim like scuffle.js does and only exists in this mode, so no other race can change.
import { DT, G } from './sim.js?v=25';

export const LAST = { gap: 1.5, hair: .5, wait: 6, warn: 55, told: 1.6, first: .3, room: 6, lift: 6 };
export const BANK = {
  ahead: 14, abreast: 2.6,        // m in front of whoever they aim at, and between two on the bank
  near: 3, reach: 27,             // m a throw may go
  cool: 2.6, bot: [5, 8], turn: 1.9,     // s between throws: a person, a CPU, and any two CPUs
  r: 2.9, power: 34, splat: [1.1, 2],    // the splash: how wide, how hard, and how near it knocks (old rivers, the canyon)
  spare: 5, ducks: 3, arm: 1.1,   // s nobody can be knocked again; ducks afloat at once; s before one is live
  run: 20, out: .75,              // m/s along the bank (whoever is out was last, and has everybody to overtake), and m out from the water's edge
};
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const turn = (a, b, k) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return a + d * k; };

/** where the arches hang: one fewer than riders, the last of them over the finish, none on a drop */
export function arches(river, n) {
  const L = river.LENGTH, m = Math.max(1, n - 1), a = L * (LAST.first + .06 * (6 - n)), out = [];
  const bad = s => river.DROPS.some(([d]) => s > d - LAST.room && s < d + 10) || river.LEDGES.some(f => Math.abs(s - f.s) < 5) || river.GATES.some(g => s > g.s - 12 && s < g.s + 20) || !!river.level?.noArch?.some(([p, q]) => s > p && s < q);
  for (let i = 0; i < m; i++) {
    let s = i === m - 1 ? L : a + (L - a) * i / (m - 1);
    if (i < m - 1) for (let k = 0; bad(s) && k < (river.level ? 240 : 60); k++) s += (k % 2 ? 1 : -1) * (k + 1);       // the nearest place that will do: a step back, two on, ...
    out.push(s);
  }
  return out;
}

export class Last {
  constructor(sim) {
    this.sim = sim; this.dice = sim.river.mulberry(sim.seed * 4001 + 23);
    this.arches = arches(sim.river, sim.tubers.length).map((s, i) => ({ id: i, s, over: 0, out: -1 }));
    this.at = 0; this.through = new Set(); this.danger = -1; this.since = 0; this.near = false; this.photo = 0; this.botT = 0;
    this.order = [];                 // who went out, first to last
    for (const t of sim.tubers) { t.out = false; t.spareT = 0; t.bank = null; }
  }
  get arch() { return this.arches[this.at] || null; }
  afloat() { return this.sim.standings().filter(t => !t.finished); }

  // ── the arch ─────────────────────────────────────────────────────────────
  step() {
    const S = this.sim;
    for (const r of this.arches) if (r.out >= 0) r.over += DT;
    for (const t of S.tubers) t.spareT = Math.max(0, t.spareT - DT);
    if (S.phase !== 'run') return;
    let A = this.afloat(); const r = this.arch;
    if (A.length < 2 || !r) return this._won(A[0]);
    if (S.time > 300) { while ((A = this.afloat()).length > 1) this._out(A.at(-1)); return this._won(A[0]); }
    for (const t of A) if (t.s >= r.s && !this.through.has(t.id)) { this.through.add(t.id); this._say('through', t, { left: A.length - 1 - this.through.size }); }
    const back = A.filter(t => !this.through.has(t.id)), near = A[0].s > r.s - LAST.warn;
    if (near && !this.near) S.events.push({ t: 'arch', n: this.at + 1, of: this.arches.length });
    this.near = near;
    // whoever it would be right now. It does not flicker between two who are level
    const worst = (back.length ? back : A).at(-1), was = S.tubers[this.danger];
    if (!near) this.danger = -1;
    else if (worst.id !== this.danger && (!was || was.finished || !back.includes(was) || was.s - worst.s > LAST.hair)) { this.danger = worst.id; this.since = S.time; this._say('danger', worst); }
    if (back.length > 1) return;
    // everybody else is through: is it clear?
    const w = back[0] || A.at(-1), gap = back[0] ? r.s - w.s : A.at(-2).s - w.s;
    const need = LAST.gap + (LAST.hair - LAST.gap) * Math.min(1, this.photo / LAST.wait);
    if (gap >= need && w.id === this.danger && S.time - this.since >= LAST.told) { this._out(w); if (this.afloat().length === 1) this._won(this.afloat()[0]); return; }
    if (!this.photo) this._say('photo', w);
    this.photo += DT;
  }
  _say(what, t, more) { const p = t.rider.translation(); this.sim.events.push({ t: what, id: t.id, x: p.x, y: p.y, z: p.z, ...more }); }
  _won(t) {
    const S = this.sim; if (!t || S.phase === 'done') return;
    t.finished = true; t.place = 1; t.finishT = S.firstFinishT = S.time; t.bubbleT = 0; t.item = null; S.finished = S.tubers.length; this.danger = -1;
    S.scuffle?.gone(t); this._say('finish', t, { place: 1 });
    for (const o of S.tubers) S.scuffle?.gone(o);
    S.phase = 'done'; S.events.push({ t: 'done' });
  }
  _out(t) {
    const S = this.sim, r = this.arch; t.place = this.afloat().length;
    S.scuffle?.gone(t); if (t.grip || t.grippedBy) S._clearGrip(t);
    Object.assign(t, { finished: true, out: true, outAt: this.at + 1, outT: S.time, bubbleT: 0, dizzyT: 0, soakT: 0, wakeSurf: 0, item: null, wind: null, charging: false, charge: 0, squirting: false, climbT: 0, thrown: false, rank: t.place });
    if (S.scuffle) { t.reelT = t.surgeT = t.soreT = t.knockT = 0; S.scuffle._settle(t); }
    if (r) r.out = t.id; this.order.push(t.id); t.stats.before = t.stats.hits; this.through.clear(); this.photo = 0; this.at++; this.danger = -1; this.near = false;
    this._say('out', t, { place: t.place, left: t.place - 1 });
    this._bank(t);
  }
  _lip(s) { return this.sim.river.DROPS.some(([d]) => Math.abs(s - d) < 6); }
  // An airlift is for being stuck, not for getting away: it never carries anybody past the one in front.
  lift(t, s) {
    let front = 1e9; for (const o of this.sim.tubers) if (o !== t && !o.finished && (o.s > t.s || o.s === t.s && o.id < t.id)) front = Math.min(front, o.s);
    s = Math.min(s, Math.max(t.s, front - LAST.lift));
    // not onto a drop either: back up to clear water, unless that is a long way
    let clear = s; for (let n = 0; n < 12 && this._lip(clear); n++) clear -= 3;
    if (!this._lip(clear) && clear > t.s - 9) return clear;
    while (this._lip(s) && s + 1 < front - 1) s++;
    return s;
  }

  // ── the bank ─────────────────────────────────────────────────────────────
  _bank(t) {
    const S = this.sim, R = S.river;
    if (!t.seated) {                                 // the empty tube comes to them: there is one for everybody
      const tube = !S.tubes[t.id].rider ? S.tubes[t.id] : S.tubes.find(k => !k.rider), p = t.rider.translation(), v = t.rider.linvel();
      tube.body.setTranslation({ x: p.x, y: p.y - .2, z: p.z }, true); tube.body.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true); tube.body.setLinvel(v, true); tube.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
      S._seat(t, tube);
    }
    const tube = t.tube, p = tube.body.translation(), s = -p.z, u = p.x - R.cx(s), side = Math.abs(u) > 1 ? Math.sign(u) : t.id & 1 ? 1 : -1;
    tube.perch = true; tube.wet = 0; tube.airT = 0; tube.upY = 1; tube.wallow = false; tube.wakeLine.strength = 0;
    for (const b of [tube.body, t.rider, ...t.arms]) for (let i = 0; i < b.numColliders(); i++) b.collider(i).setCollisionGroups(0);
    const slot = S.tubers.filter(o => o !== t && o.bank && o.bank.side === side).length;
    t.bank = { side, slot, s, u, y: p.y, v: Math.max(0, -tube.body.linvel().z), hop: 0, in: 0, cool: t.bot ? 3 + 2 * this.dice() : 1, whole: BANK.cool, n: 0, target: -1, at: { x: p.x, y: p.y, z: p.z - 9, ok: false }, held: true, nap: 0 };
    this._next(t);
  }
  _next(t) {                                         // balloon, balloon, duck: and no more ducks than the river can take
    const b = t.bank, ducks = this.sim.mines.filter(m => m.alive && m.lobbed).length + this.sim.shots.filter(h => h.lob && h.kind === 'homing').length;
    const kind = b.n % 3 === 2 && ducks < BANK.ducks ? 'mine' : 'balloon';
    t.item = { kind, uses: 1, max: 1 };
  }
  // where a throw at `o` comes down: where they will be, if they do nothing about it
  _lead(t, o) {
    const R = this.sim.river, p = t.rider.translation(), q = o.rider.translation(), v = (o.tube?.body || o.rider).linvel(), d = Math.hypot(q.x - p.x, q.z - p.z);
    const T = clamp(.72 + d * .022, .8, 1.25), s = -q.z, s1 = s - v.z * T * .95;
    let x = q.x + v.x * T * .5 + (R.cx(s1) - R.cx(s)) * .5; const hw = R.halfW(s1) - .6; x = clamp(x, R.cx(s1) - hw, R.cx(s1) + hw);
    return { x, z: -s1, T, d: Math.hypot(x - p.x, -s1 - p.z) };
  }
  _pick(t, x, z) {                                   // the racer most nearly in that direction; no direction: the nearest, people first
    const p = t.rider.translation(); let best = null, top = -1e9;
    for (const o of this.sim.tubers) {
      if (o.finished) continue;
      const q = o.rider.translation(), dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz) || 1;
      const k = x || z ? (dx * x + dz * z) / d - d * .006 + (o.id === t.bank.target ? .02 : 0) : (o.bot ? 0 : 60) - d;
      if (k > top) { top = k; best = o; }
    }
    return best;
  }
  /** one step of somebody on the bank: `inp` is a player's hands, or nothing for a CPU */
  hands(t, inp) {
    const S = this.sim, b = t.bank; let fire = false, o = S.tubers[b.target]; if (o?.finished) o = null;
    b.cool -= DT; b.in += DT; t.swingT -= DT; t.fireWas = true;
    if (t.bot) {
      if ((b.nap -= DT) <= 0 || !o) { o = this._mark(t); b.nap = 1.5 + this.dice() * 2; }
      const ok = o && b.at.ok && o.spareT <= 0 && o.safeT <= 0;
      if (b.cool <= 0 && S.clock > this.botT && ok && S.phase === 'run') { fire = true; this.botT = S.clock + BANK.turn; }
    } else {
      let x = inp.ax, z = inp.az; if (Math.hypot(x, z) < .35) { x = inp.mx; z = inp.mz; }
      const l = Math.hypot(x, z);
      if (inp.hop) { const A = this.afloat(); if (A.length) o = A[(A.indexOf(o) + 1) % A.length]; b.nap = .8; }       // HOP: the next one along
      else if (l > .35 && b.nap <= 0) o = this._pick(t, x / l, z / l) || o;
      b.nap -= DT; o ||= this._pick(t, 0, 0);
      if (!inp.fire) b.held = false;                  // a button still down from the race throws nothing
      fire = inp.fire && !b.held;
    }
    b.target = o ? o.id : -1;
    if (o) {
      const q = this._lead(t, o); b.at.x = q.x; b.at.z = q.z; b.at.T = q.T; b.at.y = S.water.height(q.x, q.z); b.at.ok = q.d > BANK.near && q.d < BANK.reach && b.in > .8;
      const p = t.rider.translation(), a = turn(Math.atan2(t.aim.x, t.aim.z), Math.atan2(q.x - p.x, q.z - p.z), 1 - Math.exp(-DT * 9)); t.aim.x = Math.sin(a); t.aim.z = Math.cos(a);
    } else b.at.ok = false;
    if (b.cool <= 0 && !t.item) this._next(t);
    if (fire && t.item && b.cool <= 0 && b.at.ok && S.phase === 'run') this._throw(t);
    // sat up and facing whoever it is for, the next one held high; the other arm waves
    const p = t.rider.translation(), sx = t.aim.z, sz = -t.aim.x, w = Math.sin(S.clock * 7 + t.id * 2), up = t.item ? 1.05 : .75, k = t.swingT > 0 ? t.swingT / .3 : 0;
    const y = Math.atan2(t.aim.x, t.aim.z), c = Math.sin(w * .06), r = k * .35; S._orient(t.rider, mul({ x: 0, y: Math.sin(y / 2), z: 0, w: Math.cos(y / 2) }, { x: Math.sin(r), y: 0, z: c, w: Math.cos(r) }), .4, 140, 13);
    S._hand(t.arms[1], p.x - sx * .4 + t.aim.x * (k ? .9 - k : -.1), p.y + (k ? .4 + k * .6 : up), p.z - sz * .4 + t.aim.z * (k ? .9 - k : -.1), 200, 14);
    S._hand(t.arms[0], p.x + sx * (.62 + .16 * w), p.y + .62 + .14 * w, p.z + sz * (.62 + .16 * w), 90, 9);
  }
  _mark(t) {                                         // the CPUs tease the front, never the one the arch is after
    const A = this.afloat().filter(o => o.spareT <= 0 && (o.id !== this.danger || this.afloat().length < 3)); if (!A.length) return null;
    const n = Math.max(1, Math.ceil(A.length / 2)); return A[Math.min(A.length - 1, this.dice() * n | 0)];
  }
  _throw(t) {
    const S = this.sim, b = t.bank, p = t.rider.translation(), T = b.at.T, off = t.bot ? 1.5 : .35;
    const x = b.at.x + (this.dice() - .5) * 2 * off, z = b.at.z + (this.dice() - .5) * 2 * off, y = S.water.height(x, z) + .1, duck = t.item.kind === 'mine';
    const sx = p.x + t.aim.x * .5, sy = p.y + 1, sz = p.z + t.aim.z * .5;
    S.shots.push({ kind: duck ? 'homing' : 'balloon', lob: true, owner: t, age: 0, T, x: sx, y: sy, z: sz, vx: (x - sx) / T, vy: (y - sy) / T + G * T / 2, vz: (z - sz) / T, tx: x, tz: z });
    t.item = null; b.n++; t.swingT = .3; t.swingKind = 'lob'; b.whole = b.cool = t.bot ? BANK.bot[0] + (BANK.bot[1] - BANK.bot[0]) * this.dice() : BANK.cool;
    t.stats.lobs = (t.stats.lobs || 0) + 1;
    S.events.push({ t: 'throw', id: t.id, kind: duck ? 'homing' : 'balloon', lob: true, to: b.target, x: p.x, y: p.y, z: p.z });
  }
  /** one step of something thrown from the bank. True when it has come down */
  fly(sh) {
    const S = this.sim, W = S.water; sh.vy -= G * DT; sh.x += sh.vx * DT; sh.y += sh.vy * DT; sh.z += sh.vz * DT;
    const wy = W.height(sh.x, sh.z), duck = sh.kind === 'homing'; let hit = sh.y < wy + .1 || sh.y < S.river.ground(sh.x, sh.z) + .15 || sh.age > 3;
    if (!hit && sh.vy < 0) for (const u of S.tubers) { if (u.finished) continue; const c = u.rider.translation(); if ((c.x - sh.x) ** 2 + (c.y - sh.y) ** 2 + (c.z - sh.z) ** 2 < .7) hit = true; }
    if (!hit) return false;
    if (duck) {
      const u = sh.x - S.river.cx(-sh.z), hw = S.river.halfW(-sh.z) - .6, m = { id: S.mines.length, s: -sh.z, x: S.river.cx(-sh.z) + clamp(u, -hw, hw), z: sh.z, wild: false, lobbed: true, owner: sh.owner, armT: BANK.arm, fuse: -1, body: null, alive: true };
      S.mines.push(m); S._mineBody(m); W.splash(sh.x, sh.z, .3); S.events.push({ t: 'splash', x: sh.x, y: wy, z: sh.z });
      return true;
    }
    // wet and shoved is for everybody in it; knocked is for whoever was not only just knocked
    const rim = S.scuffle ? BANK.splat[1] : BANK.splat[0], y = Math.max(sh.y, wy), hits = [];
    for (const u of S.tubers) if (!u.finished) {
      if (u.spareT > 0) { u.safeT = Math.max(u.safeT, DT); continue; }
      const c = (u.tube?.body || u.rider).translation(); if (Math.hypot(c.x - sh.x, c.z - sh.z) < rim && Math.abs(c.y - y) < 3) hits.push(u);
    }
    S._blast(sh.x, y, sh.z, BANK.r, BANK.power, rim, sh.owner, 'balloon');
    for (const u of hits) u.spareT = BANK.spare;
    return true;
  }
  // Along the bank, bouncing. Set as speeds just before the solver, so the arms come along on their joints.
  carry() {
    const S = this.sim, R = S.river;
    for (const t of S.tubers) {
      const b = t.bank; if (!b) continue;
      const o = S.tubers[b.target], live = o && !o.finished, run = live ? -(o.tube?.body || o.rider).linvel().z : 0;
      const want = clamp(live ? o.s + BANK.ahead + b.slot * BANK.abreast : b.s, 0, R.LENGTH + R.RUNOUT - 12);
      b.v += (clamp((want - b.s) * 1.3 + run, -5, BANK.run) - b.v) * (1 - Math.exp(-DT * 4)); b.s = Math.min(b.s + b.v * DT, 2.5 - t.tube.body.translation().z);      // no further than the tube has got
      const hw = R.halfW(b.s) + BANK.out; b.u += clamp(b.side * hw - b.u, -9 * DT, 9 * DT);
      const x = R.cx(b.s) + b.u, z = -b.s, home = Math.abs(b.side * hw - b.u) < 1.5, floor = Math.max(R.ground(x, z), S.water.height(x, z)) + .34;
      b.hop += DT * (1.5 + Math.min(1, Math.abs(b.v) / 12)); const up = Math.abs(Math.sin(b.hop * Math.PI)) * (.18 + .055 * Math.min(12, Math.abs(b.v)));
      b.y += clamp(floor + (home ? 0 : 1.1) - b.y, -9 * DT, 11 * DT);
      const tb = t.tube.body, p = tb.translation(), q = t.rider.translation(), a = .16 * Math.sin(b.hop * Math.PI * 2), v = { x: (x - p.x) / DT, y: (b.y + up - p.y) / DT, z: (z - p.z) / DT }, l = Math.hypot(v.x, v.y, v.z), k = l > 21 ? 21 / l : 1;
      v.x *= k; v.y *= k; v.z *= k;
      tb.setRotation({ x: Math.sin(a / 2), y: 0, z: 0, w: Math.cos(a / 2) }, true); tb.setAngvel({ x: 0, y: 0, z: 0 }, true); tb.setLinvel({ x: v.x, y: v.y + G * DT, z: v.z }, true);
      const e = { x: v.x + clamp((p.x - q.x) * 20, -3, 3), y: v.y + G * DT + clamp((p.y + .45 - q.y) * 20, -3, 3), z: v.z + clamp((p.z - q.z) * 20, -3, 3) }, m = Math.min(1, 23 / (Math.hypot(e.x, e.y, e.z) || 1)); t.rider.setLinvel({ x: e.x * m, y: e.y * m, z: e.z * m }, true);
      t.tube.v0 = tb.linvel();
    }
  }
}
const mul = (a, b) => ({ x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y, y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x, z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w, w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z });
