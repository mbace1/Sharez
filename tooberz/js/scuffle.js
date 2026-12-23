// HOLD ON — hands on the water. Canyon races with friends only: sim.scuffle is this object there
// and null everywhere else, so the two older rivers and the Daily Rush never reach a line of it.
//
// One rule: STEADY PEOPLE WOBBLE, WOBBLY PEOPLE SWIM. A knock leaves a steady rider reeling for a
// second and a half; a knock while reeling, or while their tube is already tipping, puts them in.
// It asks whoever did the shoving too. Duck mines are the one thing that skips the question.
//
// The dice are its own, seeded from the run: neither the sim's nor the river's stream moves.

const DT = 1 / 60;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

export const HOLD = {
  reel: 1.5,            // s off balance after a knock
  count: .7,            // s to go round once while reeling: twice round, then you are steady or wet
  line: .38, per: .2,   // tilt + per x strength over the line puts you in
  self: .38,            // the tilt at which your own shove takes you with it
  again: .3,            // s after a knock before the next one counts: one hit is one hit
  longest: 2,           // s an arm lasts
  quick: .28,           // let go sooner than this and nothing happened
  wound: .24,           // how far wound up a shove has to be
  pause: 1,             // s before the same two may start again
  share: .5,            // how much of your lean your friend's tube feels
  sag: .8,              // how hard a tight arm tips both tubes toward each other
  tap: .18,             // s that tell a tap (use it) from a hold (grab them), with something in your hand
  thrown: 1.5,          // s before you may climb back out, when it was somebody who put you there
  tell: .35,            // s a bot shows you it is coming
};
const REACH = 3, FIRST = 8, GAP = 7, BACK = 3, SHY = 26;

// who starts one, and why. `lip`: silly enough to do it at the top of a drop.
const EASY = { far: 8, wind: .75, hold: [1.1, 1.8], itch: [1.5, 4.5] };
export const MANNERS = [
  { ...EASY, name: 'hugger', wind: .2, hold: [1.7, 2.3], itch: [2, 4.5], lip: true },    // Deckhand: for company, and forgets to let go
  { ...EASY, name: 'racer', wind: 1, hold: [.9, 1.4], behind: true },                // Mustache: whoever is behind him, thrown backwards
  EASY,
  { ...EASY, name: 'grudge', wind: 1, hold: [1.1, 1.8], far: 14, itch: [2.5, 5.5] },        // Sunburn: whoever put him in last
  EASY,
  { ...EASY, lip: true },
];

export class Scuffle {
  constructor(sim) {
    this.sim = sim; this.dice = sim.river.mulberry(sim.seed * 6007 + 1291);
    this.pair = new Float64Array(36); this.onBots = this.onPeople = 0;
  }
  // everything a rider carries for this, in one place
  arm(t) { Object.assign(t, { reelT: 0, reelAt: 0, reelX: 0, reelZ: -1, knockT: 0, thrown: false, tired: false, press: '', pressT: 0, reach: null, scrap: null, itch: 2 + this.dice() * 7, grudge: -1, seatAt: -9, gripAt: -99 }); }
  _span(r) { return r[0] + (r[1] - r[0]) * this.dice(); }
  manner(t) { return MANNERS[t.color % MANNERS.length]; }
  seated(t) { t.reelT = t.knockT = 0; t.thrown = false; t.scrap = null; t.seatAt = this.sim.clock; }
  over(t, by) { t.reelT = 0; t.scrap = null; t.reach = null; if (by && by !== t) t.grudge = by.id; }
  _key(a, b) { return Math.min(a.id, b.id) * 6 + Math.max(a.id, b.id); }
  parted(a, b) { this.pair[this._key(a, b)] = this.sim.clock + HOLD.pause; }
  paused(a, b) { return this.pair[this._key(a, b)] > this.sim.clock; }

  // ── the one rule ─────────────────────────────────────────────────────────
  shaky(t, k = 0, line = HOLD.line) { return t.reelT > 0 || (t.tip || 0) + HOLD.per * k > line; }
  reel(t, x, z) {
    t.reelT = HOLD.reel; t.reelAt = this.sim.clock; t.knockT = HOLD.again; t.reelX = x; t.reelZ = z; t.scrap = null;
    const p = t.rider.translation(); this.sim.events.push({ t: 'reel', id: t.id, x: p.x, y: p.y, z: p.z });
  }
  /** a knock of strength k (0 to 1) toward (x, z). True if they went in. */
  knock(t, k, x, z, push, by, why) {
    if (!t || !t.seated || t.finished || t.safeT > 0 || t.bubbleT > 0 || t.knockT > 0) return false;
    if (this.shaky(t, k)) { this.sim._unseat(t, push, by, why); t.thrown = !!by && by !== t; this.sim._flop(t, x, z); return true; }
    this.sim._flop(t, x * (.4 + .6 * k), z * (.4 + .6 * k)); this.reel(t, x, z);
    return false;
  }

  // ── grips ────────────────────────────────────────────────────────────────
  step() {
    const sim = this.sim;
    for (const t of sim.tubers) {
      t.reelT = Math.max(0, t.reelT - DT); t.knockT = Math.max(0, t.knockT - DT);
      const g = t.grip; if (!g) continue;
      const o = g.other, p = t.rider.translation(), q = o.rider.translation();
      const dx = q.x - p.x, dz = q.z - p.z, dy = q.y - p.y, d = Math.hypot(dx, dz), nx = dx / (d || 1), nz = dz / (d || 1);
      if (!sim._grabbable(t) || !sim._grabbable(o) || t.breakGrab || o.breakGrab || d > 3.6 || Math.abs(dy) > 1.65 || d < .1) {
        sim._clearGrip(t);
        if (o.breakGrab) this._slip(t, o, nx, nz, g, q);
        else if (t.seated && o.seated) this._part('snap', t, o, q);
        continue;
      }
      if (!t.grabHeld || g.age > HOLD.longest) {
        sim._clearGrip(t);
        const wound = g.brace >= HOLD.wound && g.age >= HOLD.quick;
        if (t.grabHeld) { t.tired = true; if (wound) { sim._flop(t, nx * .7, nz * .7); this.reel(t, nx, nz); } this._part(wound ? 'armsout' : 'ungrab', t, o, q); }
        else if (wound) this._shove(t, o, nx, nz, g.brace, q);
        else this._part('ungrab', t, o, q);
        continue;
      }
      g.age += DT;
      const away = -(t.move.x * nx + t.move.z * nz);
      g.brace = clamp(g.brace + (away > .38 ? Math.min(1, away + .52) : -.72) * DT, 0, .6);
      const u = t.rider.linvel(), v = o.rider.linvel(), along = (v.x - u.x) * nx + (v.z - u.z) * nz;
      const pull = clamp((d - 1.95) * 50 + along * 6, 0, 66) * DT, y = clamp(dy * 18, -16, 16) * DT;
      // half through the shoulders and half through the seat, or they only ever fold together
      const a = pull * .5;
      t.rider.applyImpulseAtPoint({ x: nx * a, y, z: nz * a }, { x: p.x, y: p.y + .31, z: p.z }, true); t.tube.body.applyImpulse({ x: nx * a, y: 0, z: nz * a }, true);
      o.rider.applyImpulseAtPoint({ x: -nx * a, y: -y, z: -nz * a }, { x: q.x, y: q.y + .31, z: q.z }, true); o.tube.body.applyImpulse({ x: -nx * a, y: 0, z: -nz * a }, true);
      g.pull = pull / DT / 66;
      this._share(t, o, nx, nz, g); this._share(o, t, -nx, -nz, g);
    }
    for (const t of sim.tubers) {
      if (!t.grabHeld || t.breakGrab || t.tired) continue;
      const o = t.bot ? this._ripe(t) : sim._grabTarget(t);
      if (!o || o.breakGrab) continue;
      t.grip = { other: o, age: 0, brace: 0, pull: 0 }; o.grippedBy = t; t.reach = null;
      if (t.bot) { t.itch = this._span(this.manner(t).itch); if (o.bot) this.onBots++; else { this.onPeople++; o.gripAt = sim.clock; } }
      t.scrap = null; if (o.scrap) o.scrap = null;
      const p = o.rider.translation();
      sim.events.push({ t: 'grab', id: o.id, by: t.id, x: p.x, y: p.y, z: p.z });
    }
  }
  _part(kind, t, o, q) { this.sim.events.push({ t: kind, id: o.id, by: t.id, x: q.x, y: q.y, z: q.z }); }
  // What your body does to the tube on the other end of your arm: it is drawn toward you, and it
  // feels half your lean. Pull away from somebody who is tipping and you take them over with you;
  // lean the way they lean and you hold each other up.
  _share(a, b, nx, nz, g) {
    const body = b.tube.body, q = body.rotation(), ux = 2 * (q.x * q.y - q.w * q.z), uz = 2 * (q.y * q.z + q.w * q.x), tip = Math.hypot(ux, uz);
    // a tight arm: b's near rim dips toward a
    const s = 3 * HOLD.sag * (.4 + g.brace) * DT * clamp((.34 - tip) / .2, 0, 1);
    body.applyTorqueImpulse({ x: -nz * s, y: 0, z: nx * s }, true);
    if (tip < .2) return;
    const lean = clamp(-(a.move.x * ux + a.move.z * uz) / tip, -.35, 1) * HOLD.share * clamp((tip - .2) / .3, 0, 1);
    const k = 3 * 40 * lean * DT; body.applyTorqueImpulse({ x: -k * uz, y: 0, z: k * ux }, true);
  }
  // Wound up and let go: one push, two people, and both of them have to stay on.
  _shove(t, o, nx, nz, brace, q) {
    const sim = this.sim, u = t.rider.linvel(), v = o.rider.linvel();
    const tangent = (v.z - u.z) * nx - (v.x - u.x) * nz, sweep = clamp(t.move.z * nx - t.move.x * nz + tangent * .1, -1, 1);
    const power = clamp((brace - .24) / .36, 0, 1), c = Math.cos(sweep * .72), s = Math.sin(sweep * .72);
    const x = nx * c - nz * s, z = nx * s + nz * c, j = 16 + 11 * power;
    const they = this.shaky(o, power), you = this.shaky(t, 0, HOLD.self), T = t.tube, O = o.tube;
    if (they) { sim._unseat(o, { x: j * x, y: .5 + 3 * power, z: j * z }, t, 'toss'); o.thrown = true; sim._flop(o, x, z); }
    else {
      const w = j * .6;                                                         // softer: a wobble is only funny while you are still beside it
      o.rider.applyImpulse({ x: .3 * w * x, y: 0, z: .3 * w * z }, true); O.body.applyImpulse({ x: .7 * w * x, y: 0, z: .7 * w * z }, true);
      sim._flop(o, x * .8, z * .8); this.reel(o, x, z); O.hitBy = t; O.hitT = sim.clock;
    }
    if (you) sim._unseat(t, { x: -.5 * j * x, y: .5, z: -.5 * j * z }, o, 'recoil'); else t.rider.applyImpulse({ x: -.3 * j * x, y: 0, z: -.3 * j * z }, true);
    T.body.applyImpulse({ x: -.7 * j * x, y: -2 * power, z: -.7 * j * z }, true);
    T.body.applyTorqueImpulse({ x: 0, y: j * .45 * sweep, z: 0 }, true);
    sim.water.splash(q.x, q.z, .16 + .14 * power, 3, 1);
    sim.events.push({ t: 'toss', id: o.id, by: t.id, x: q.x, y: q.y, z: q.z, power, sweep, in: they, you });
  }
  // They hopped. If you were wound up there is nothing on the end of your arm any more.
  _slip(t, o, nx, nz, g, q) {
    const back = g.brace >= HOLD.wound; let you = false;
    if (back && t.seated) { t.knockT = 0; you = this.knock(t, .5, -nx, -nz, { x: -nx * 7, y: 1, z: -nz * 7 }, o, 'slip'); }
    this.sim.events.push({ t: 'slipgrip', id: o.id, by: t.id, back, you, x: q.x, y: q.y, z: q.z });
  }

  // ── one button ───────────────────────────────────────────────────────────
  // HANDS grabs at once when they are empty. With something in them and a friend in reach the game
  // waits to see whether it was a tap (use it) or a hold (grab them), and the arm goes out meanwhile.
  // Pressed with nobody near, the button is the item's until it is let go: some still charge.
  hands(t, inp) {
    if (!t.bot) t.reach = null;
    if (inp.hop && t.grippedBy && t.hopCool <= 0) t.breakGrab = true;
    if (t.bot) return inp;
    const down = !!inp.fire, out = { ...inp, fire: false };
    if (!down && !inp.grab) t.tired = false;
    if (down && !t.press) { t.pressT = 0; t.press = !t.item ? 'grab' : this.sim._grabTarget(t) ? 'wait' : 'item'; }
    if (t.press === 'wait') {
      if (!down) { out.fire = true; t.charge = t.pressT / .85; }
      else if ((t.pressT += DT) >= HOLD.tap) t.press = this.sim._grabTarget(t) ? 'grab' : 'item';
      else t.reach = { to: this.sim._grabTarget(t), k: t.pressT / HOLD.tap };
    } else if (t.press === 'item') out.fire = down && !!t.item;
    if (t.press === 'grab' && down) out.grab = true;
    if (!down) t.press = '';
    if (t.tired) out.grab = false;
    return out;
  }

  // ── how it looks from inside the sim: where the body leans, where the hands go ──
  lean(t) {
    if (!t.seated) return null;
    const o = t.reach?.to; let x = 0, z = 0;
    if (t.grip || t.grippedBy) {
      // a tug of war: whoever is winding up lies back on it, whoever is held is dragged over
      const f = t.grip?.other || t.grippedBy, g = t.grip || f.grip, p = t.rider.translation(), q = f.rider.translation(), d = Math.hypot(q.x - p.x, q.z - p.z) || 1, k = t.grip ? -.12 - .7 * g.brace : .1 + .4 * g.brace;
      return { x: (q.x - p.x) / d * k, z: (q.z - p.z) / d * k };
    }
    if (t.reelT > 0) {
      // round and round, widest at the start: one, two, and then steady or wet
      const age = HOLD.reel - t.reelT, a = Math.atan2(t.reelX, t.reelZ) + age / HOLD.count * 6.283, k = .74 * Math.min(1, age * 5) * Math.sqrt(t.reelT / HOLD.reel);
      x = Math.sin(a) * k; z = Math.cos(a) * k;
      if (t.tip > .12) { x -= t.tipX * .3; z -= t.tipZ * .3; }                 // and out over the low side
    } else if (o) {
      const p = t.rider.translation(), q = o.rider.translation(), d = Math.hypot(q.x - p.x, q.z - p.z) || 1, k = .5 * t.reach.k;
      x = (q.x - p.x) / d * k; z = (q.z - p.z) / d * k;
    }
    return x || z ? { x, z } : null;
  }
  // true when it had something for them to do
  arms(t, p) {
    const h = this.sim._hand.bind(this.sim), sx = t.aim.z, sz = -t.aim.x;
    if (t.reelT > 0 && t.seated && !t.grip && !t.grippedBy && !t.charging && !t.wind && t.swingT <= 0 && !t.squirting) {
      const age = HOLD.reel - t.reelT;                                          // both arms go round, never together
      for (let k = 0; k < 2; k++) { const sg = k ? -1 : 1, a = age * 12 + k * 2.4, w = sg * (.95 + .35 * Math.cos(a)); h(t.arms[k], p.x + sx * w, p.y + .7 + .95 * Math.sin(a), p.z + sz * w, 300, 11); }
      return true;
    }
    const o = t.reach?.to; if (!o || !t.seated) return false;
    const q = o.rider.translation(), dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz) || 1, k = t.reach.k;
    h(t.arms[0], p.x + dx / d * (.35 + .6 * k), p.y + 1.05 - .5 * k, p.z + dz / d * (.35 + .6 * k), 220, 13);
    return true;
  }

  // ── the referee ──────────────────────────────────────────────────────────
  // One bot at a time on any one person, with a rest in between and a sign beforehand; three
  // fights in four are with each other. A manner says who and when. Never how hard.
  _fair(t, o) {
    if (o.bot) return true;
    const sim = this.sim;
    if (sim.time < FIRST || sim.clock - o.seatAt < BACK || sim.clock - o.gripAt < GAP || o.grip || t.s < o.s - 1.2) return false;
    if (this.onPeople * 3 > this.onBots + 1) return false;
    return !sim.tubers.some(b => b !== t && b.scrap?.foe === o);
  }
  _free(o) { return this.sim._grabbable(o) && !o.grip && !o.grippedBy; }
  _gap(t, o) { const p = t.rider.translation(), q = o.rider.translation(); return Math.abs(q.y - p.y) > 1.2 ? 99 : Math.hypot(q.x - p.x, q.z - p.z); }
  _pick(t) {
    const sim = this.sim, R = sim.river, M = this.manner(t); t.itch = .25;
    if (t.peace || sim.time < 3 || !this._free(t) || t.reelT > 0 || t.grabCool > 0 || t.s > R.LENGTH - 25) return;
    const lip = R.DROPS.some(([d]) => d - t.s > -2 && d - t.s < 14);
    if (lip ? !M.lip : R.rapid(t.s) > .75) return;                             // pools first; the river has its own fun
    const people = sim.tubers.filter(o => !o.bot && !o.finished);
    let best = null, score = 1e9;
    for (const o of sim.tubers) {
      if (o === t || !this._free(o) || o.scrap || this.paused(t, o) || !this._fair(t, o)) continue;
      const d = this._gap(t, o), sore = M.name === 'grudge' && t.grudge === o.id;
      if (d > (sore ? M.far : Math.min(M.far, 8)) || M.behind && o.s > t.s - .5) continue;
      const k = d - (sore ? 20 : 0) - (o.bot ? 0 : 6);
      if (k < score) { score = k; best = o; }
    }
    if (!best) return;
    // a scrap nobody is there to see is mostly not worth having
    if (best.bot && people.length && !people.some(h => t.s > h.s - 2 && t.s < h.s + SHY) && this.dice() < .6) { t.itch = 2; return; }
    t.scrap = { foe: best, T: 0, tell: -1 };
  }
  /** who a bot is after: the sim steers it alongside, round whatever is in the way */
  foe(t) { return t.scrap?.foe || null; }
  _ripe(t) { const c = t.scrap; return c && c.tell >= HOLD.tell && this._free(c.foe) && this._fair(t, c.foe) && !this.paused(t, c.foe) && this._gap(t, c.foe) < REACH ? c.foe : null; }
  // what a bot does with its hands this step. True when that is all it is doing.
  bot(t, inp) {
    const sim = this.sim; t.reach = null; t.tired = false;
    const from = (o, k = 1) => { const p = t.rider.translation(), q = o.rider.translation(), d = Math.hypot(p.x - q.x, p.z - q.z) || 1; inp.mx = (p.x - q.x) / d * k; inp.mz = (p.z - q.z) / d * k; };
    const by = t.grippedBy;
    if (by) {
      const g = by.grip, m = g.theirs ||= { hop: this.dice() < .34, at: .5 + .5 * this.dice(), pull: this.dice() < .4, late: false };
      if (!m.late && !m.hop && g.brace > .5 && g.age > .9) { m.late = true; if (this.dice() < .25) { m.hop = true; m.at = g.age + .15; } }
      if (m.hop && g.age > m.at) inp.hop = true;
      if (m.pull) from(by, .8);
      return true;
    }
    if (t.grip) {
      const g = t.grip, M = this.manner(t);
      const m = g.mine ||= { wind: this.dice() < M.wind, until: this._span(M.hold), at: .15 + .2 * this.dice() };
      if (!m.asked && g.age > .5) { m.asked = true; if (m.wind && this.dice() < .12) m.until = 9; }       // some never know when to stop
      inp.grab = g.age < m.until;
      if (m.wind && g.age > m.at) from(g.other);
      return true;
    }
    if ((t.itch -= DT) <= 0 && !t.scrap) this._pick(t);
    const c = t.scrap; if (!c) return false;
    const o = c.foe, d = this._gap(t, o); c.T += DT;
    if (t.reelT > 0 || !this._free(t) || !this._free(o) || !this._fair(t, o) || c.T > 4 || d > 16) { t.scrap = null; t.itch = .5 + this.dice(); return false; }
    if (c.tell < 0) { if (d < REACH - .3) { c.tell = 0; const p = t.rider.translation(); sim.events.push({ t: 'tell', id: t.id, to: o.id, x: p.x, y: p.y, z: p.z }); } }
    else if (d > REACH + .7) c.tell = -1;
    else { c.tell += DT; t.reach = { to: o, k: Math.min(1, c.tell / HOLD.tell) }; if (c.tell >= HOLD.tell) inp.grab = true; }
    if (o.s < t.s - .8) inp.mz = -.25;                                          // let them catch up
    return false;
  }
}
