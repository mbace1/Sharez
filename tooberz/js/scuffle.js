// HOLD ON — hands on the water. Canyon races with friends only: sim.scuffle is this object there
// and null everywhere else, so the two older rivers and the Daily Rush never reach a line of it.
//
// One rule: STEADY PEOPLE WOBBLE, WOBBLY PEOPLE SWIM. A knock leaves a steady rider reeling; a
// knock while they reel, or while the river has them TIPPY, puts them in. It asks whoever did the
// shoving too. Duck mines are the one thing that skips the question.
//
// Tippy is one number, t.tippy: what the body shows, what the card says and what the rule reads.
// It takes .4 s or more to fill, so nobody goes in for something they had no chance to see.
//
// The dice are its own, seeded from the run: neither the sim's nor the river's stream moves.

import { Rim } from './rim.js?v=25';
import { Plunger } from './plunger.js?v=25';
import { Toys, TOYS } from './toys.js?v=25';
import { TourToys } from './tour-toys.js?v=25';

const DT = 1 / 60;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

export const HOLD = {
  reel: 2,              // s off balance after a knock
  count: .85,           // s to go round once while reeling: twice round and a bit, then you are steady or wet
  steep: .44, fill: 10, fast: 2.5,   // tilt past `steep` fills tippy, at most `fast` a second
  drain: 1.5, full: 1.4, calm: .15, // it empties slower than it fills, and you are tippy until it is down to `calm`
  bump: .5,             // s that a hard landing counts as tilt
  again: .4,            // s after a knock before the next one counts: one hit is one hit
  longest: 2,           // s an arm lasts
  quick: .28,           // let go sooner than this and nothing happened
  wound: .24,           // how far wound up a shove has to be
  pause: .5,            // s before the same two may start again: a quick second shove finds them reeling
  share: .5,            // how much of your lean your friend's tube feels
  sag: .8, haul: 2.2,   // how hard a tight arm tips both tubes toward each other, and how much harder yours tips theirs when wound up
  tap: .18,             // s that tell a tap (use it) from a hold (grab them), with something in your hand
  thrown: 1.5,          // s before you may climb back out, when it was somebody who put you there
  wallow: .45,          // of the current is all a swimmer and the tube they were thrown from get: that is what it costs
  late: 2.1, out: 2.9,            // s after which the tube all but comes to them, and after which they are simply put in one
  give: 6,              // s in the water, however you got there, before the river gives you a tube back (9 elsewhere)
  climb: .7,            // s to haul yourself in, tube still wallowing, no hands for the paddle
  sore: 5,              // s after that before the river helps you catch up again
  spring: 1.7,          // x the push, off somebody who goes in: throw them backwards to go forwards
  surge: 1.5, ride: .45, // s you ride the splash of somebody thrown behind you, and how much faster than the river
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
  { ...EASY, name: 'guest', lip: true },                                             // After Hours: swimming, she would rather have your tube than her own
  { ...EASY, name: 'coach', wind: .5, hold: [.7, 1.1], itch: [1.5, 4] },               // Aqua Fit: short and firm, and on to the next one
  { ...EASY, name: 'clingy', wind: .3, hold: [1.9, 2.6], itch: [2, 5], lip: true },     // Birthday: it is her day and you are staying for it
];

export class Scuffle {
  constructor(sim) {
    this.sim = sim; this.dice = sim.river.mulberry(sim.seed * 6007 + 1291);
    this.pair = new Float64Array(64); this.onBots = this.onPeople = 0;
    this.rim = new Rim(this); this.plunger = new Plunger(this); this.toys = new Toys(this); this.extra = sim.river.level ? new TourToys(this) : null;
  }
  // everything a rider carries for this, in one place
  arm(t) { Object.assign(t, { reelT: 0, reelAt: 0, reelX: 0, reelZ: -1, knockT: 0, tippy: 0, tippyAt: 0, overX: 0, overZ: 0, hang: 0, risky: false, landT: 0, airWas: 0, climbT: 0, soreT: 0, surgeT: 0, thrown: false, tired: false, press: '', pressT: 0, reach: null, scrap: null, itch: 2 + this.dice() * 7, grudge: -1, seatAt: -9, gripAt: -99 }); this.rim.arm(t); this.plunger.arm(t); this.extra?.arm(t); }
  _span(r) { return r[0] + (r[1] - r[0]) * this.dice(); }
  manner(t) { return MANNERS[t.color % MANNERS.length]; }
  seated(t) { this.gone(t); t.robbed = null; t.tube.meant = -1; t.reelT = t.knockT = 0; t.climbT = t.thrown ? HOLD.climb : 0; t.soreT = t.thrown ? HOLD.climb + HOLD.sore : 0; t.tube.wallow = t.thrown; t.ring = t.tube; this._settle(t); t.thrown = false; t.scrap = null; t.seatAt = this.sim.clock; }
  over(t, by, why) { this.gone(t); if (by && by !== t && TOYS.taken.includes(why)) this.toys.drop(t); else this.toys.keep(t); t.keen = undefined; t.tries = 0; t.reelT = 0; if (t.climbT > 0) { t.climbT = 0; t.ring.wallow = false; } this._settle(t); t.scrap = null; t.reach = null; if (by && by !== t) t.grudge = by.id; }
  /** whatever they were hanging from or tied to, and whoever was hanging from them: they are not there any more */
  gone(t) { this.rim.clear(t); this.plunger.clear(t); this.extra?.gone(t); }
  /** just climbed in: dripping, no paddle in hand, and the tube wallows */
  wet(t) { t.climbT = HOLD.climb; t.tube.wallow = true; }
  _key(a, b) { return Math.min(a.id, b.id) * 8 + Math.max(a.id, b.id); }
  parted(a, b) { this.pair[this._key(a, b)] = this.sim.clock + HOLD.pause; }
  paused(a, b) { return !!a.bun && a.bun === b.bun || this.pair[this._key(a, b)] > this.sim.clock; }

  // ── the one rule ─────────────────────────────────────────────────────────
  /** in, and somebody's doing */
  threw(t, tube) { t.thrown = true; tube.wallow = true; }
  /** how much of the current reaches them */
  drift(t) { return t.thrown && !t.rim ? HOLD.wallow : 1; }
  shaky(t) { return t.reelT > 0 || t.risky; }
  /** a shove right now puts them in: what TIPPY! means. Not in the moment after a knock, nor just back in the tube */
  ready(t) { return t.seated && !t.finished && this.shaky(t) && !(t.safeT > 0 || t.knockT > 0 || t.bubbleT > 0); }
  /** what the card says to whoever is holding on */
  card(t) {
    const g = t.grip, wound = g.brace >= HOLD.wound;
    return this.ready(t) ? "YOU'RE TIPPY!" : !wound ? 'PULL AWAY!' : this.ready(g.other) && !this.shaky(t) && g.age >= HOLD.quick ? 'LET GO!' : g.age > HOLD.longest - .4 ? 'ARMS GOING!' : 'PULL...';
  }
  _settle(t) { t.tippy = t.landT = t.airWas = t.overX = t.overZ = t.hang = 0; t.risky = false; }
  // how unsteady the river has you: it builds while your tube leans, and lingers after
  _tip(t) {
    if (!t.seated || t.finished || t.bubbleT > 0) return this._settle(t);
    const air = t.tube.airT; if (!air && t.airWas > .35) t.landT = HOLD.bump; t.airWas = air; t.landT -= DT;
    const over = Math.max(t.tip || 0, t.landT > 0 ? .6 : 0) - HOLD.steep, was = t.tippy;
    t.tippy = clamp(was + (over > 0 ? Math.min(HOLD.fast, over * HOLD.fill + .4) : -HOLD.drain) * DT, 0, HOLD.full);
    if (!was && t.tippy) t.tippyAt = this.sim.clock;
    // the body goes over the low side, a beat behind the tube. (tipX points at the HIGH side: where to throw your weight)
    const e = 1 - Math.exp(-DT * 7); if (t.tip > .2 || !t.risky) { t.overX += (-t.tipX - t.overX) * e || 0; t.overZ += (-t.tipZ - t.overZ) * e || 0; }
    t.hang += ((this.shaky(t) ? 1 : .4 * Math.min(1, t.tippy)) - t.hang) * (1 - Math.exp(-DT * 40));
    if (t.tippy >= 1) { if (!t.risky) { const p = t.rider.translation(); this.sim.events.push({ t: 'tippy', id: t.id, x: p.x, y: p.y, z: p.z }); } t.risky = true; } else if (t.tippy < HOLD.calm) t.risky = false;
  }
  reel(t, x, z) {
    t.reelT = HOLD.reel; t.reelAt = this.sim.clock; t.knockT = HOLD.again; t.reelX = x; t.reelZ = z; t.scrap = null;
    const p = t.rider.translation(); this.sim.events.push({ t: 'reel', id: t.id, x: p.x, y: p.y, z: p.z });
  }
  /** a knock of strength k (0 to 1) toward (x, z). True if they went in. A light one only ever
   *  finishes somebody who is reeling, and leaves the steady alone. */
  knock(t, k, x, z, push, by, why, light = false) {
    if (!t || !t.seated || t.finished || t.safeT > 0 || t.bubbleT > 0 || t.knockT > 0) return false;
    if (light && !this.shaky(t)) return false;
    if (this.extra) { if (t.brolly && this.extra.guard(t, x, z, by, why)) { t.knockT = Math.max(t.knockT, .2); return false; } if (t.bun) this.extra.shared(t, x, z); }
    if (light ? t.reelT > 0 : this.shaky(t)) { const tube = t.tube; this.sim._unseat(t, push, by, why); if (by && by !== t) this.threw(t, tube); this.sim._flop(t, x, z); return true; }
    this.sim._flop(t, x * (.4 + .6 * k), z * (.4 + .6 * k)); this.reel(t, x, z);
    return false;
  }

  // ── grips ────────────────────────────────────────────────────────────────
  step() {
    const sim = this.sim;
    for (const t of sim.tubers) {
      t.reelT = Math.max(0, t.reelT - DT); t.knockT = Math.max(0, t.knockT - DT); this._tip(t); this._swing(t);
      t.soreT -= DT; t.surgeT = t.seated ? Math.max(0, t.surgeT - DT) : 0; if (t.climbT > 0 && (t.climbT -= DT) <= 0 && t.tube) t.tube.wallow = false;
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
      this._share(t, o, nx, nz, g, g.brace / .6); this._share(o, t, -nx, -nz, g, 0);
    }
    for (const t of sim.tubers) {
      if (!t.grabHeld || t.breakGrab || t.tired || t.line || t.rope) continue;
      if (!t.bot && sim.pieces?.swings?.near(t)) continue;                      // it says GRAB THE ROPE, so the hands are for the rope
      const o = t.bot ? this._ripe(t) : sim._grabTarget(t);
      if (!o || o.breakGrab) continue;
      if (o.brolly) { const p = t.rider.translation(), q = o.rider.translation(); if (this.extra.guard(o, q.x - p.x, q.z - p.z, t, 'hands')) { t.tired = true; t.grabCool = .8; t.scrap = null; continue; } }
      t.grip = { other: o, age: 0, brace: 0, pull: 0 }; o.grippedBy = t; t.reach = null;
      if (t.bot) { t.itch = this._span(this.manner(t).itch); this.counted(o); }
      t.scrap = null; if (o.scrap) o.scrap = null;
      const p = o.rider.translation();
      sim.events.push({ t: 'grab', id: o.id, by: t.id, x: p.x, y: p.y, z: p.z });
    }
    this.rim.step(); this.plunger.step(); this.toys.step(); this.extra?.step();
  }
  _part(kind, t, o, q) { this.sim.events.push({ t: kind, id: o.id, by: t.id, x: q.x, y: q.y, z: q.z }); }
  // What your body does to the tube on the other end of your arm: it is drawn toward you, and it
  // feels half your lean. Pull away from somebody who is tipping and you take them over with you;
  // lean the way they lean and you hold each other up.
  _share(a, b, nx, nz, g, haul = 0) {
    const body = b.tube.body, q = body.rotation(), ux = 2 * (q.x * q.y - q.w * q.z), uz = 2 * (q.y * q.z + q.w * q.x), tip = Math.hypot(ux, uz);
    // a tight arm: b's near rim dips toward a. Lie right back on it and you haul them over far
    // enough to be tippy, which is what the holding is for
    const s = 3 * HOLD.sag * (.4 + g.brace) * (1 + HOLD.haul * haul) * DT * clamp((.34 + .36 * haul - tip) / .2, 0, 1);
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
    const they = this.ready(o), you = this.ready(t), T = t.tube, O = o.tube;
    if (they) { sim._unseat(o, { x: j * x, y: .5 + 3 * power, z: j * z }, t, 'toss'); this.threw(o, O); sim._flop(o, x, z); }
    else {
      const w = j * .6;                                                         // softer: a wobble is only funny while you are still beside it
      o.rider.applyImpulse({ x: .3 * w * x, y: 0, z: .3 * w * z }, true); O.body.applyImpulse({ x: .7 * w * x, y: 0, z: .7 * w * z }, true);
      sim._flop(o, x * .8, z * .8); this.reel(o, x, z); O.hitBy = t; O.hitT = sim.clock;
      // one shove to rock them and one to finish it. Bots go back for it with each other; with a person they wait their turn
      if (t.bot && o.bot && !you && this.dice() < .75) t.scrap = { foe: o, T: 0, tell: -1 };
    }
    if (you) sim._unseat(t, { x: -.5 * j * x, y: .5, z: -.5 * j * z }, o, 'recoil'); else t.rider.applyImpulse({ x: -.3 * j * x, y: 0, z: -.3 * j * z }, true);
    const off = they && !you ? .7 + (HOLD.spring - .7) * clamp(z, 0, 1) : .7;
    if (they && !you) t.surgeT = HOLD.surge * clamp(z * 1.5, 0, 1);
    T.body.applyImpulse({ x: -off * j * x, y: -2 * power, z: -off * j * z }, true);
    T.body.applyTorqueImpulse({ x: 0, y: j * .45 * sweep, z: 0 }, true);
    if (o.guest) this.rim.hit(o.guest, t);                                      // whoever was on their rim is not any more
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
    t.lineHeld = !!(inp.fire || inp.grab);
    if (inp.hop && (t.grippedBy || t.guest || this.plunger.on(t)) && t.hopCool <= 0) t.breakGrab = true;
    if (t.bot) return inp;
    const down = !!inp.fire, out = { ...inp, fire: false };
    if (!down && !inp.grab) t.tired = false;
    if (t.line) t.press = down ? 'line' : '';                                   // the button is the cord's until it is let go
    const near = () => t.seated ? this.sim._grabTarget(t) : this.rim.near(t);
    if (down && !t.press) { t.pressT = 0; t.press = !t.item || t.seated && this.sim.pieces?.swings?.near(t) ? 'grab' : near() ? 'wait' : 'item'; }
    if (t.press === 'wait') {
      if (!down) { out.fire = true; t.charge = t.pressT / .85; }
      else if ((t.pressT += DT) >= HOLD.tap) t.press = near() ? 'grab' : 'item';
      else if (t.seated) t.reach = { to: near(), k: t.pressT / HOLD.tap };
    } else if (t.press === 'item') out.fire = down && !!t.item;
    if (t.press === 'grab' && down) out.grab = true;
    if (!down) t.press = '';
    if (t.tired || t.line) out.grab = false;
    return out;
  }

  // ── how it looks from inside the sim: where the body leans, where the hands go ──
  lean(t) {
    if (!t.seated) return null;
    const o = t.reach?.to; let x = 0, z = 0;
    // tippy: right out over the low side, and see-sawing on the edge of it
    const out = t.risky ? .72 + .2 * Math.sin((this.sim.clock - t.tippyAt) * 10) : .5 * t.tippy;
    if (t.grip || t.grippedBy) {
      // a tug of war: whoever is winding up lies back on it, whoever is held is dragged over
      const f = t.grip?.other || t.grippedBy, g = t.grip || f.grip, p = t.rider.translation(), q = f.rider.translation(), d = Math.hypot(q.x - p.x, q.z - p.z) || 1, k = t.grip ? -.12 - .7 * g.brace : .1 + .4 * g.brace;
      return { x: (q.x - p.x) / d * k + t.overX * out * .6, z: (q.z - p.z) / d * k + t.overZ * out * .6 };
    }
    if (t.reelT > 0) {
      // round and round, widest at the start: one, two, and then steady or wet
      const age = HOLD.reel - t.reelT, a = Math.atan2(t.reelX, t.reelZ) + age / HOLD.count * 6.283, k = .9 * Math.min(1, age * 5) * Math.sqrt(t.reelT / HOLD.reel);
      x = Math.sin(a) * k; z = Math.cos(a) * k;
      if (t.tip > .12) { x -= t.tipX * .3; z -= t.tipZ * .3; }                 // tipX is the high side, so this is out over the low side
    } else if (o) {
      const p = t.rider.translation(), q = o.rider.translation(), d = Math.hypot(q.x - p.x, q.z - p.z) || 1, f = .5 * t.reach.k;
      x = (q.x - p.x) / d * f; z = (q.z - p.z) / d * f;
    }
    if (!(t.reelT > 0)) { x += t.overX * out; z += t.overZ * out; }
    return x || z ? { x, z } : null;
  }
  // The rest of the lean, for the drawing only. A body heavy enough to read as going in would take the
  // tube over by itself, so the physics gets part of it and the view turns the rider about the hips
  // for the rest. Same state, no clock of its own: what you see is what the rule asks about.
  _drawn(t) { return (this._pose ||= [])[t.id] ||= { k: 0, b: 0, lx: 0, lz: 0, x: 0, y: 0, z: 0, w: 1, hx: 0, hy: 0, hz: 0, ux: 0, uy: 1, uz: 0 }; }
  // Once a step: which way and how far (lx, lz) and how much of it (b). Eased, because the end of a reel
  // or a dunk changes what is wanted in one step, and a body must not jump. Quick to go over, slower to let go.
  _swing(t) {
    const o = this._drawn(t), hang = t.seated && !t.finished ? t.hang : 0; let l = 0;
    if (hang > .01) {
      let dx = t.overX, dz = t.overZ, a = .98 + .2 * Math.sin((this.sim.clock - t.tippyAt) * 6.5);         // teetering on the edge of it
      if (t.reelT > 0) { const age = HOLD.reel - t.reelT, r = Math.atan2(t.reelX, t.reelZ) + age / HOLD.count * 6.283; dx = Math.sin(r); dz = Math.cos(r); a = .62 + .33 * Math.sqrt(t.reelT / HOLD.reel); }
      l = Math.hypot(dx, dz); const e = o.b < .05 ? 1 : 1 - Math.exp(-DT * 13);
      if (l > .02) { o.lx += (dx / l * a - o.lx) * e; o.lz += (dz / l * a - o.lz) * e; }
    }
    const b = .92 * hang * Math.min(1, l * 2.5); o.k += (hang - o.k) * (1 - Math.exp(-DT * (hang > o.k ? 30 : 13))); o.b += (b - o.b) * (1 - Math.exp(-DT * (b > o.b ? 30 : 13)));
  }
  // Gives the extra turn (x y z w), the hip it turns about, and where the top of the head then points.
  pose(t) {
    const o = this._drawn(t), q = t.rider.rotation(), p = t.rider.translation(), ax = 2 * (q.x * q.y - q.w * q.z), ay = 1 - 2 * (q.x * q.x + q.z * q.z), az = 2 * (q.y * q.z + q.w * q.x);
    o.x = o.y = o.z = 0; o.w = 1; o.hx = p.x - .4 * ax; o.hy = p.y - .4 * ay; o.hz = p.z - .4 * az; o.ux = ax; o.uy = ay; o.uz = az;
    if (o.b < .005) return o;
    const a = Math.hypot(o.lx, o.lz), s = a > .001 ? Math.sin(a) / a : 1;
    let ux = ax + (o.lx * s - ax) * o.b, uy = ay + (Math.cos(a) - ay) * o.b, uz = az + (o.lz * s - az) * o.b; const n = Math.hypot(ux, uy, uz) || 1; ux /= n; uy /= n; uz /= n;
    const w = 1 + ax * ux + ay * uy + az * uz, m = Math.sqrt(2 * w); if (w < .02) return o;
    o.x = (ay * uz - az * uy) / m; o.y = (az * ux - ax * uz) / m; o.z = (ax * uy - ay * ux) / m; o.w = m / 2; o.ux = ux; o.uy = uy; o.uz = uz;
    return o;
  }
  // true when it had something for them to do
  arms(t, p) {
    const h = this.sim._hand.bind(this.sim), sx = t.aim.z, sz = -t.aim.x;
    if (t.rim) {                                                                 // both hands on the rim, elbows out
      const m = t.rim, q = m.tube.body.translation();
      for (let i = 0; i < 2; i++) { const s = i ? .32 : -.32; h(t.arms[i], q.x - m.nx * .8 - m.nz * s, q.y + .3, q.z - m.nz * .8 + m.nx * s, 260, 13); }
      return true;
    }
    if (t.line && !(t.reelT > 0)) {
      const c = t.line, dx = c.x - p.x, dz = c.z - p.z, d = Math.hypot(dx, dz) || 1; h(t.arms[1], p.x + dx / d * .9, p.y + .4, p.z + dz / d * .9, 220, 13); return true;
    }
    if (t.reelT > 0 && t.seated && !t.grip && !t.grippedBy && !t.charging && !t.wind && t.swingT <= 0 && !t.squirting) {
      const age = HOLD.reel - t.reelT;                                          // both arms go round, never together
      for (let k = 0; k < 2; k++) { const sg = k ? 1 : -1, a = age * 12 + k * 2.4, w = sg * (1.05 + .35 * Math.cos(a)); h(t.arms[k], p.x + sx * w, p.y + .7 + .95 * Math.sin(a), p.z + sz * w, 300, 11); }
      return true;
    }
    const o = t.reach?.to, held = t.grip || t.grippedBy;
    if (held && t.seated && this.shaky(t) && !t.charging && t.swingT <= 0) {
      // one arm is spoken for: the other is thrown out over the high side, beating the air
      const a = this.sim.clock * 11 + t.id, l = Math.hypot(t.overX, t.overZ) || 1;
      h(t.arms[1], p.x - t.overX / l * 1.1 + sx * .5, p.y + .55 + .5 * Math.sin(a), p.z - t.overZ / l * 1.1 + sz * .5, 340, 12); return true;
    }
    if (!o && t.seated && t.tippy > .15 && !held) {
      // a tightrope walker's arms: straight out, one up as the other goes down
      const k = t.risky ? 1 : Math.min(1, t.tippy), saw = .45 * Math.sin((this.sim.clock - t.tippyAt) * 10);
      for (let i = 0; i < 2; i++) { const sg = i ? 1 : -1; h(t.arms[i], p.x + sx * sg * 1.3, p.y + .1 + k * (.6 + sg * saw), p.z + sz * sg * 1.3, 340, 12); }
      return true;
    }
    if (!o || !t.seated) return false;
    const q = o.rider.translation(), dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz) || 1, k = t.reach.k;
    h(t.arms[0], p.x + dx / d * (.35 + .6 * k), p.y + 1.05 - .5 * k, p.z + dz / d * (.35 + .6 * k), 220, 13);
    return true;
  }

  // ── the referee ──────────────────────────────────────────────────────────
  // One bot at a time on any one person, with a rest in between and a sign beforehand; three
  // fights in four are with each other. A manner says who and when. Never how hard.
  _fair(t, o) { return this.lets(t, o) && (o.bot || t.s >= o.s - 1.2); }
  /** `owed`: they robbed this bot, and have it coming even though they have only just sat down */
  lets(t, o, owed = false) {
    if (o.bot) return true;
    const sim = this.sim;
    if (sim.time < FIRST || !owed && sim.clock - o.seatAt < BACK || sim.clock - o.gripAt < GAP || o.grip || o.guest && o.guest !== t || this.plunger.on(o, t)) return false;
    if (this.onPeople * 3 > this.onBots + 1) return false;
    return !sim.tubers.some(b => b !== t && b.scrap?.foe === o);
  }
  counted(o) { if (o.bot) this.onBots++; else { this.onPeople++; o.gripAt = this.sim.clock; } }
  _free(o) { return this.sim._grabbable(o) && !o.grip && !o.grippedBy && !o.line; }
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
      const k = d - (sore ? 20 : 0) - (o.bot ? 0 : 6) - (this.shaky(o) ? 5 : 0);      // an easy one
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
    const sim = this.sim; t.reach = null; t.tired = false; this.extra?.leave(t, inp);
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
      const m = g.mine ||= { wind: this.dice() < M.wind, until: this._span(M.hold), at: this.ready(g.other) ? .05 : .15 + .2 * this.dice() };
      if (!m.asked && g.age > .5) { m.asked = true; if (m.wind && this.dice() < .12) m.until = 9; }       // some never know when to stop
      // the moment they go: some see it and let fly, and against a person most are too slow
      if (this.ready(g.other)) { if (m.see === undefined) m.see = this.dice() < (g.other.bot ? .8 : .4) ? g.age + .12 + .2 * this.dice() : 9; } else if (m.see < 9) m.see = undefined;
      if (m.wind && g.brace > HOLD.wound + .02 && g.age > m.see) m.until = 0;
      // nobody with any sense lets fly while they are the tippy one, if they notice
      if (m.wind && g.age > m.until && this.shaky(t) && g.age < HOLD.longest - .1) { if (m.cool === undefined) m.cool = this.dice() < .8; if (m.cool) m.until = g.age + .05; }
      inp.grab = g.age < m.until;
      if (m.wind && g.age > m.at) from(g.other);
      return true;
    }
    if (t.line) { this.plunger.haul(t, inp); return true; }
    if (t.guest) { this.rim.shake(t, inp); return true; }
    this.plunger.shake(t, inp);
    if ((t.itch -= DT * (this.sim.pieces?.pool?.eager(t) || 1)) <= 0 && !t.scrap) this._pick(t);      // a party makes them want to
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
