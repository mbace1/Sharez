// ride.js — riding one. With the skyhook in his hands and a dredger going by (its ridge,
// or the whole of it), fire: the hook takes hold and he is up on its back.
//
//   left, right     steer it            forward, back    faster, slower
//   fire            make it leap        jump             get off
//   use             three heaves and one of its plates is off, for bullets and blasts to go in at
//
// He holds on for as long as the bar lasts, and what fills the bar is breaking things:
// loose junk, houses, other dredgers. Rock breaks the dredger. So the way to be rid of
// one is to ride it at a cliff and not be on it when it gets there: it runs on, blind,
// for a moment after he has jumped.
//
// The worm does the moving (its own head, its own hole, the body after it). This file
// is what tells the head where to go while somebody is standing on it.

import * as THREE from 'three';
import { has } from './gear.js';
import { clamp, damp, lerp, rnd, smooth, wrapAngle } from './util.js';

const REACH = 17, SEAT = 3.9, HOLD = 15, YANK = 0.42, RUNAWAY = 1.7;

export function createRide({ G, physics, land }) {
  const a = new THREE.Vector3(), b = new THREE.Vector3(), seat = new THREE.Vector3(), from = new THREE.Vector3(), p = new THREE.Vector3(), d = new THREE.Vector3();
  const box = document.getElementById('grip'), bar = box && box.querySelector('i'); let shown = -1;
  const radius = (w, s) => w.size * (1.12 + 0.18 * Math.sin(Math.PI * Math.min(1, s / 10)));

  /** is there enough of it showing to take hold of, and where */
  function hold(w, o) {
    if (w.dead || w.dying || w.asleep || w.script || w.kind !== 'dredger' || w.state === 'limp') return null; const A = w.act;
    if (A) { if (!w.above || !/breach|pout|snap|howl/.test(A.type) || A.type === 'ride') return null; let best = null, bd = 1e9; const P = G.player; for (let k = 0; k < 8; k += 1) { w.at(k * w.size, a); if (a.y < land.height(a.x, a.z)) continue; const e = Math.hypot(a.x - P.x, a.y - P.y, a.z - P.z); if (e < bd) { bd = e; best = o.copy(a); } } return best; }
    if (w.ridge < 0.3) return null; return o.set(w.x, land.height(w.x, w.z) + w.ridge * 0.7, w.z);
  }

  const R = {
    worm: null, act: null, over: null, overAt: new THREE.Vector3(), grip: 1, t: 0, yawV: 0, tilt: 0, lean: 0, back: 0, runaway: 0, chain: 0, best: 0, went: 0, cool: 0, pulls: 0, pullT: 0,

    look(eye, aim) { let best = null, bk = 0.3; for (const w of G.worms) { if (!hold(w, b)) continue; p.subVectors(b, eye); const e = p.length(); if (e > REACH * (has('spurs') ? 1.4 : 1) + w.size * 2) continue; const flat = G.view === 'high' ? Math.abs(wrapAngle(Math.atan2(p.x, p.z) - Math.atan2(aim.x, aim.z))) : Math.acos(clamp(p.dot(aim) / e, -1, 1)), k = flat - Math.min(0.5, 1.6 * w.size / e); if (k < bk) { bk = k; best = w; this.overAt.copy(b); } } return best; },

    /** the hook has it: up he goes */
    mount(w) {
      const P = G.player; if (!w || P.ride || !P.alive || P.down) return false; if (P.held) P.let(); from.set(P.x, P.y, P.z); const yaw = w.above && Math.abs(w.dir.x) + Math.abs(w.dir.z) > 0.2 ? Math.atan2(w.dir.x, w.dir.z) : w.yaw;
      this.worm = w; this.t = 0; this.grip = 1; this.yawV = 0; this.lean = 0; this.runaway = 0; this.chain = 0; this.went = 0; this.pulls = 0; this.pullT = 0; this.back = 2.6 + 1.7 * w.size; P.ride = this; G.cam.idle = 9; P.mantle = null; P.vaulting = 0; P.sink = 0;
      const A = { type: 'ride', x: w.H.x, z: w.H.z, gy: land.height(w.H.x, w.H.z), tell: 0, quiet: true, show: true, yaw, v: Math.max(9, w.speed), vy: 0, air: w.H.y > land.height(w.H.x, w.H.z) + 1.2 * w.size, run: (dt) => this.drive(w, this.act, dt), then: (o) => this.after(o) }; w.begin(A); this.act = w.act; w.lose();
      G.sfx.hook('take', 1); G.sfx.shriek(G.earAt(w.H.x, w.H.z), w.size); G.shake(0.5); G.stats.rides = (G.stats.rides || 0) + 1; if (G.level.onRide) G.level.onRide(G, w); return true;
    },

    /** where he stands: main puts him there once a step */
    seat(P, dt) {
      const w = this.worm; if (!w) return; w.at(SEAT * w.size, seat); w.at((SEAT + 1) * w.size, b); seat.y = Math.max(seat.y + radius(w, SEAT) - 0.10, land.height(seat.x, seat.z) + 0.3); const k = smooth(0, 1, this.t / YANK); w.at((SEAT - 2.4) * w.size, a); this.tilt = Math.atan2(a.y - seat.y + radius(w, SEAT) - 0.1, Math.hypot(a.x - seat.x, a.z - seat.z) + 0.01);
      if (k < 1) { P.x = lerp(from.x, seat.x, k); P.z = lerp(from.z, seat.z, k); P.y = lerp(from.y, seat.y, k) + 2.4 * Math.sin(Math.PI * k); } else { P.x = seat.x; P.y = seat.y; P.z = seat.z; }
      P.vel.set(Math.sin(this.act.yaw) * this.act.v, 0, Math.cos(this.act.yaw) * this.act.v); if (dt) { P.yaw = P.gun || P.aim > 0.3 ? G.camYaw : Math.atan2(seat.x - b.x, seat.z - b.z); P.moveYaw = this.act.yaw; P.fallY = P.top = P.y; }
    },

    /** off it. why: 'jump' his own idea, 'thrown' the dredger's, 'slam' the rock's */
    off(why) {
      const P = G.player, w = this.worm; if (P.ride !== this) return; P.ride = null; this.yawV = this.lean = 0; const A = this.act, v = A.v, s = Math.sin(A.yaw), c = Math.cos(A.yaw); P.y += 0.25; P.ground = false; P.air = 1; this.best = Math.max(this.best, this.went);
      if (why === 'jump') { P.vel.set(s * v * 0.45, 9.5, c * v * 0.45); P.vaulting = 0.01; G.sfx.jump(); this.runaway = RUNAWAY; G.vaulted(); }
      else { const side = Math.random() < 0.5 ? -1 : 1, k = why === 'slam' ? 0.75 : 0.3; P.vel.set(0, 0, 0); P.knock(s * v * k + c * 5 * side, why === 'slam' ? 9 : 10, c * v * k - s * 5 * side, why === 'slam' ? 16 : 6); if (why === 'thrown') { G.sfx.roar(G.earAt(w.H.x, w.H.z), w.size); G.note('IT SHOOK YOU OFF', 1.6); } }
      if (!this.runaway) A.dive = true; if (G.level.onDismount) G.level.onDismount(G, w, why);
    },

    leap() { const A = this.act, w = this.worm; if (!w || !A || A.air || this.t < YANK || this.cool > 0) return; A.air = true; A.vy = 11 + 2.6 * w.size; A.top = 0; this.cool = 1.1; this.grip = Math.max(0.05, this.grip - 0.12); G.sfx.shriek(G.earAt(w.H.x, w.H.z), w.size); G.sfx.breach(G.earAt(w.H.x, w.H.z), w.size); const g = land.height(w.H.x, w.H.z); G.fx.breach(w.H.x, g, w.H.z, Math.sin(A.yaw), Math.cos(A.yaw), w.size); land.crater(w.H.x, w.H.z, 2 * w.size, 0.8 * w.size); G.shake(0.6, w.H.x, w.H.z); },

    /** his hands under a plate: three heaves and it is off. Every one of them costs him some of his hold */
    heave() {
      const w = this.worm, A = this.act; if (!w || !A || this.t < YANK || this.pullT > 0 || G.player.ride !== this) return; const i = w.plates.findIndex((p) => p > 0); if (i < 0) return;
      this.pullT = 0.22; this.pulls++; this.grip = Math.max(0.03, this.grip - 0.05); G.sfx.grab('metal'); G.shake(0.22); G.fx.gore(seat.x + Math.sin(A.yaw) * w.size, seat.y + 0.2, seat.z + Math.cos(A.yaw) * w.size, 0.25, 0, 2, 0);
      if (this.pulls >= 3) { this.pulls = 0; if (w.crack(i, 9)) { G.hitMark(true); G.stats.plates = (G.stats.plates || 0) + 1; w.hurt(1, 'rip'); } }
    },
    /** is there one left to pull */
    get rip() { const w = this.worm; return !!w && G.player.ride === this && w.plates.some((p) => p > 0); },

    /** broke something: he can hang on that much longer */
    good(k, words) { this.grip = Math.min(1, this.grip + k); this.chain++; if (words && G.player.ride === this) { G.hitMark(true); G.note(words, 1.1); } },

    // ── the head: one step ──
    drive(w, A, dt) {
      const sz = w.size, H = w.H, B = w.bounds, P = G.player, on = P.ride === this && w === this.worm; let turn = 0, want = 13;
      if (on) { turn = -clamp(A.mx || 0, -1, 1); want = 13 + 5 * clamp(A.my || 0, -0.9, 1); if (G.xr) turn = clamp(turn + wrapAngle(G.camYaw - A.yaw) * 0.9, -1, 1); } else if (this.runaway > 0) { this.runaway -= dt; want = 18; if (this.runaway <= 0) A.dive = true; }
      // it will not leave its own ground: at the edge it comes round by itself, the short way
      const x1 = H.x + Math.sin(A.yaw) * 9, z1 = H.z + Math.cos(A.yaw) * 9; if (on && (x1 < B.x0 || x1 > B.x1 || z1 < B.z0 || z1 > B.z1)) { const r = wrapAngle(Math.atan2((B.x0 + B.x1) / 2 - H.x, (B.z0 + B.z1) / 2 - H.z) - A.yaw); turn = clamp(r * 3, -1.35, 1.35); }
      const rate = turn * 1.85 / Math.sqrt(Math.max(1, sz)); A.w = (A.w || 0) + (rate - (A.w || 0)) * damp(5, dt); A.yaw = wrapAngle(A.yaw + A.w * dt * (A.air ? 0.5 : 1)); A.v += (want - A.v) * damp(1.8, dt);
      const nx = H.x + Math.sin(A.yaw) * A.v * dt, nz = H.z + Math.cos(A.yaw) * A.v * dt, g = land.height(nx, nz); let y;
      if (A.dive) { A.down = (A.down || 0) + dt; y = H.y - (2 + 20 * A.down) * dt; if (y < g - 5 * sz || A.down > 2.4) return true; }
      else if (A.air) { A.vy -= 19 * dt; y = H.y + A.vy * dt; if (A.vy < 0 && y < g + 0.45 * sz) { A.air = false; y = g + 0.45 * sz; this.down(w, A, nx, g, nz); if (w.act !== A) return false; } }
      else { const ahead = land.height(nx + Math.sin(A.yaw) * 3 * sz, nz + Math.cos(A.yaw) * 3 * sz), to = Math.max(g, lerp(g, ahead, 0.4)) + sz * (0.42 + 0.20 * Math.sin(A.t * 4.4)); y = H.y + clamp((to - H.y) * damp(7, dt), -9 * dt, 14 * dt); }
      p.set(nx, y, nz); d.subVectors(p, H); if (d.lengthSq() > 1e-8) { d.normalize(); w.dir.lerp(d, damp(9, dt)).normalize(); } w.goTo(p); w.x = nx; w.z = nz; w.yaw = A.yaw; w.speed = A.v; w.open += ((this.bite > 0 ? 1.1 : on && this.grip < 0.3 ? 0.7 : 0.16) - w.open) * damp(8, dt); this.bite = Math.max(0, (this.bite || 0) - dt);
      if (A.dive) return false;
      if (!A.air) { A.dug = (A.dug || 0) - dt; if (A.dug <= 0) { A.dug = 0.09; land.furrow(nx, nz, 1.3 * sz, 0.30 * sz); } if (Math.random() < dt * 34) G.fx.wake(nx + rnd(sz), g + 0.3, nz + rnd(sz), Math.sin(A.yaw), Math.cos(A.yaw), 1.1 * sz); G.shake(0.10 * A.v / 13, nx, nz, true); G.stakes?.pass(nx, nz, 2.4 * sz, 1, A.yaw); }
      return this.smash(w, A, nx, y, nz, g, dt, on);
    },

    /** it comes down */
    down(w, A, x, g, z) {
      const sz = w.size; G.fx.breach(x, g, z, Math.sin(A.yaw), Math.cos(A.yaw), sz); G.fx.later(0.1, () => G.fx.dustOff(x, g, z, 1.2 * sz, 0.6)); G.sfx.thud(G.earAt(x, z), 1.6 * sz, 'sand'); G.sfx.boom(G.earAt(x, z), 0.6); land.crater(x, z, 2.1 * sz, 0.8 * sz); G.shake(1, x, z); G.punch(x, z, 0.8); G.stakes?.knock?.(x, z, 7 * sz); G.vibe(x, z, 5, 'machine', w);
      physics.near(x, g, z, 5 * sz, (T, e, dx, dy, dz) => { if (T.kind === 'worm' || T.held || T.swallowed || T.kind === 'piece' || T.body.isFixed()) return; const f = (1 - e / (5 * sz)) * 9, m = Math.min(T.mass, 260); T.push(dx / (e + 0.4) * f * m, (0.8 + Math.random() * 0.5) * f * m, dz / (e + 0.4) * f * m); }); G.build.strike(x, g + 1.5, z, 3.2 * sz, 1.6);
      for (const o of G.worms) if (o !== w && !o.dead && o.state !== 'limp' && !o.dying && Math.hypot(o.x - x, o.z - z) < 3.4 * sz + o.size) { o.hurt(o.kind === 'pup' ? 9 : 3, 'crush', x, z); this.good(0.5, 'FLATTENED IT'); }
    },

    /** what the head has run into */
    smash(w, A, x, y, z, g, dt, on) {
      const sz = w.size, s = Math.sin(A.yaw), c = Math.cos(A.yaw), hx = x + s * 1.5 * sz, hz = z + c * 1.5 * sz, low = y - 0.9 * sz; this.hit = Math.max(0, (this.hit || 0) - dt);
      // rock: the end of the ride, and nearly of the dredger
      const st = G.world.stoneAt(hx, hz, 0.4 * sz), gh = land.height(hx, hz), cliff = land.rockAt(hx, hz) > 0.5 && gh > low - 0.4 * sz; if ((st && st.top > low && st.top - g > 0.5 * sz) || cliff) { this.slam(w, A, hx, Math.max(y, gh), hz, on); return false; }
      const h = G.build.houseAt(hx, hz, 0.7 * sz); if (h && !h.gone && low < (h.roofY ?? h.y + 3)) { if (this.hit <= 0) { this.hit = 0.10; G.build.strike(hx, Math.max(h.y + 1, y), hz, 2.4 * sz, 1.9, { dir: { x: s, z: c } }); G.fx.splinters(hx, y + 0.5, hz, 1.6, s * 5, 5, c * 5); G.shake(0.5, hx, hz); } if (A.house !== h) { A.house = h; A.v *= 0.86; this.bite = 0.4; G.sfx.crash(G.earAt(hx, hz), 1.2); G.vibe(hx, hz, 4, 'crash'); this.good(0.45, 'STRAIGHT THROUGH'); } }
      physics.near(hx, y, hz, 1.9 * sz, (T, e) => { if (T.kind !== 'thing' || T.held || T.swallowed || T.gone || T.float || G.time - (T.rammed ?? -9) < 0.8) return; T.rammed = G.time; if (T.body.isFixed()) { if (T.strike) T.strike(x, z, 1.2); return; } const m = Math.min(T.mass, 300), r = Math.random() < 0.5 ? -1 : 1; if (T.lit) return; T.push((s * A.v * 0.9 + c * 4 * r) * m, (5 + Math.random() * 5) * m, (c * A.v * 0.9 - s * 4 * r) * m, { x: T.p.x + rnd(0.2), y: T.p.y - 0.1, z: T.p.z + rnd(0.2) }); G.sfx.knock(T.surface, G.earAt(T.p.x, T.p.z), 0.9); if (T.def) G.things.hit(T, 14, 'worm'); G.fx.dust(T.p.x, T.p.y, T.p.z, 5, 1.4); G.shake(0.18, x, z); this.bite = 0.25; if (T.mass > 6) this.good(T.mass > 60 ? 0.16 : 0.08); });
      for (const o of G.worms) { if (o === w || o.dead || o.dying || o.state === 'limp' || o.asleep || G.time - (o.rammed ?? -9) < 1.4) continue; const e = Math.hypot(o.H.x - hx, (o.H.y - y) * 0.5, o.H.z - hz); if (e > 1.5 * (sz + o.size)) continue; o.rammed = G.time; G.fx.gore(hx, y + 0.5, hz, 1.2 * sz, s * 5, 5, c * 5); G.sfx.crash(G.earAt(hx, hz), 1); G.shake(1, hx, hz); G.slowT = Math.max(G.slowT || 0, 0.25); this.bite = 0.5; o.hurt(o.kind === 'pup' ? 9 : 3, 'rammed', x, z); this.good(0.6, o.kind === 'pup' ? 'RAN IT OVER' : 'RAMMED IT'); }
      return false;
    },

    slam(w, A, x, y, z, on) {
      const sz = w.size, g = land.height(w.H.x, w.H.z); G.sfx.boom(G.earAt(x, z), 1.1); G.sfx.crash(G.earAt(x, z), 1.3); G.shake(1.3, x, z); G.punch(x, z, 1); G.slowT = Math.max(G.slowT || 0, 0.4); G.fx.dustOff(x, y, z, 1.3 * sz, 0.6); G.fx.gore(x, y, z, 1.1 * sz, -Math.sin(A.yaw) * 5, 6, -Math.cos(A.yaw) * 5); for (let i = 0; i < 6; i++) G.fx.chip(x + rnd(sz), y + rnd(sz), z + rnd(sz), -Math.sin(A.yaw), 0.6, -Math.cos(A.yaw), 'rock'); G.vibe(x, z, 6, 'crash');
      const free = !on && G.player.alive; if (on) this.off('slam'); this.runaway = 0; w.depth = g - w.H.y; w.speed = 3; w.stun = 1.6; const was = w.hp; w.hurt(free ? 5 : 3, 'rock', x, z); if (w.act === A) A.dive = true; if (free) { G.hitMark(true); G.note(w.hp <= 0 && was > 0 ? 'HEAD FIRST INTO THE ROCK' : 'IT NEVER SAW IT COMING', 2); }
      if (G.level.onSlam) G.level.onSlam(G, w, free);
    },

    /** and it goes home, for a while */
    after(w) { w.state = 'flee'; w.t = 0; w.fleeT = 5 + Math.random() * 3; w.lose(); const f = Math.atan2(w.x - G.player.x, w.z - G.player.z), B = w.bounds; w.wx = clamp(w.x + Math.sin(f) * 40, B.x0, B.x1); w.wz = clamp(w.z + Math.cos(f) * 40, B.z0, B.z1); if (this.worm === w) this.worm = this.act = null; },

    step(dt, inp, out) {
      const P = G.player, w = this.worm, on = P.ride === this; this.cool -= dt; this.pullT -= dt; this.over = null;
      if (on) {
        this.t += dt; if (!w || w.act !== this.act || !P.alive) { P.ride = null; this.yawV = this.lean = 0; if (P.alive) { P.ground = false; P.vel.set(0, 7, 0); } this.worm = w && w.act === this.act ? w : null; if (this.worm) this.act.dive = true; }
        else { const A = this.act; A.mx = inp.mx || 0; A.my = inp.my || 0; this.yawV = G.xr ? 0 : A.w || 0; this.lean += (clamp((A.w || 0) * 0.35, -0.4, 0.4) - this.lean) * damp(4, dt); this.went += A.v * dt; if (this.t > YANK) { this.grip -= dt / (has('spurs') ? HOLD * 1.8 : HOLD) * (1 + 0.35 * Math.max(0, A.my)); if (this.grip < 0.28) { this.lean += Math.sin(this.t * 17) * 0.05; G.shake(0.2, undefined, undefined, true); } if (inp.use) this.heave(); if (P.ride !== this || this.act !== A) return; if (inp.jump) this.off('jump'); else if (this.grip <= 0) this.off('thrown'); } }
      } else if (w && (w.act !== this.act || w.dead)) { this.worm = this.act = null; }
      const show = P.ride === this ? Math.round(clamp(this.grip, 0, 1) * 100) : -1; if (box && show !== shown) { box.classList.toggle('hide', show < 0); if (show >= 0) { bar.style.transform = `scaleX(${show / 100})`; box.classList.toggle('low', show < 28); } shown = show; }
      if (!out || P.ride || !P.alive || P.down || G.hook.T) return; const eye = G.hook.line(); this.over = this.look(eye, G.hook.aim);
    },
    clear() { const P = G.player; if (P.ride === this) P.ride = null; if (this.worm && this.worm.act === this.act && this.act) { this.worm.act = null; } this.worm = this.act = this.over = null; this.runaway = 0; this.yawV = this.lean = 0; if (box) box.classList.add('hide'); shown = -1; },
  };
  return R;
}
