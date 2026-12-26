// camera.js — the lens, and the three places it can be:
//
//   third    over the shoulder: wide when it is quiet, low and close when something
//            is after him, back again to get him and the ridge into one picture
//   first    behind his eyes, and it stays there when he is knocked flat. When one comes up beside
//            him and misses, his head snaps round to it (flinch) and comes back
//   high     far above and behind through a long lens: the dunes are a pattern, he is
//            small in it, and what comes under the sand draws its own line toward him
//
// Each view works out one shot a picture: where the lens is, which way it looks, how
// wide. Changing view sweeps from wherever the lens was to the new shot, round him and
// not through him. cam.yaw and cam.pitch are the player's: they steer walking and
// aiming, so nothing in here turns them to make a better picture. What the picture
// wants is added on top and taken away the moment he aims or looks for himself.
//
// The lens is never inside anything: every shot is tried with rays before it is used.

import * as THREE from 'three';
import { GROUPS } from './physics.js';
import { clamp, lerp, damp, smooth, wrapAngle } from './util.js';

export const VIEWS = ['third', 'first', 'high'];
const SWEEP = 0.55, CLEAR = 0.28, NEAR = 0.12, LIFTS = [0, 0.30, 0.62, 0.98], TILTS = [0, 0.20, 0.42, 0.66];
const CALM = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const UPRIGHT = 82;      // an upright glass sees a slice: a first look round is taken through a wider lens
const SWING = [0.3, 0.8];      // how far the picture may lean round him from above, in radians, upright and wide: a narrow one has no room for two side by side

export function createCamera({ G, camera, physics }) {
  const V = () => new THREE.Vector3(), f = V(), p = V(), l = V(), t = V(), u = V(), hd = V(), rt = V(), w3 = V(), q = new THREE.Quaternion(), m = new THREE.Matrix4(), e = new THREE.Euler(0, 0, 0, 'YXZ'), Y = V().set(0, 1, 0), lead = V(), maw = V();
  const S = { az: 0, el: 0, d: 4, yaw: 0, pitch: 0, fov: 52 }, F = { ...S }, N = { ...S };        // now, where the sweep began, what the view wants
  const land = () => G.world.land, under = (x, z) => land().height(x, z) + Math.max(0, land().swell ? land().swell(x, z) : 0);

  // ── what stands in the way of a lens: the ground, rock, standing walls, wrecks and trucks. Not posts, not what he could kick aside ──
  const inWay = (c) => { const w = physics.owner.get(c.handle); if (!w || w.kind === 'post' || w.kind === 'player') return false; const T = w.thing; if (!T) return true; if (T.held || T.float || T.swallowed) return false; if (T.kind === 'piece') return !T.loose && C.view !== 'high'; return (T.r || 0) >= 0.9; };
  const coils = (c) => { const w = physics.owner.get(c.handle); return !!w && w.kind === 'worm'; };
  const touches = (c) => { const w = physics.owner.get(c.handle); if (!w || w.kind === 'player' || w.kind === 'rag' || w.kind === 'worm') return false; const T = w.thing; return !(T && (T.held || T.swallowed || T.gone)); };
  const ray = new physics.RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
  /** how much of the way from a to b is open, 0..1, less a hand's breadth */
  function open(a, b, keep = CLEAR) { t.subVectors(b, a); const L = t.length(); if (L < 1e-4) return 1; t.divideScalar(L); Object.assign(ray.origin, { x: a.x, y: a.y, z: a.z }); Object.assign(ray.dir, { x: t.x, y: t.y, z: t.z }); C.rays++; const h = physics.world.castRay(ray, L + keep, true, undefined, GROUPS.R_SOLID, undefined, undefined, inWay); return h ? clamp(((h.timeOfImpact ?? h.toi) - keep) / L, 0, 1) : 1; }
  /** the same for the whole mouth of the lens: down the middle and a little to each side */
  function openWide(a, b, r) { let k = open(a, b); const fx = b.x - a.x, fz = b.z - a.z, L = Math.hypot(fx, fz) || 1; rt.set(-fz / L, 0, fx / L); for (const [s, h] of [[r, 0], [-r, 0], [0, r], [0, -r]]) k = Math.min(k, open(a, u.set(b.x + rt.x * s, b.y + h, b.z + rt.z * s))); return k; }
  const dir = (yaw, pitch, o) => { const c = Math.cos(pitch); return o.set(Math.sin(yaw) * c, -Math.sin(pitch), Math.cos(yaw) * c); };
  /** a shot told as a place round his head and a way to look, so that two shots can be mixed */
  function told(o, at, yaw, pitch, fov) { t.subVectors(at, hd); o.d = t.length(); o.az = wrapAngle(Math.atan2(t.x, t.z) - C.yaw); o.el = o.d > 0.01 ? Math.asin(clamp(t.y / o.d, -1, 1)) : 0; o.yaw = wrapAngle(yaw - C.yaw); o.pitch = pitch; o.fov = fov; return o; }

  const C = {
    view: 'third', yaw: 0, pitch: 0.10, dist: 5.2, boom: 5.2, trauma: 0, soft: 0, idle: 0, fpK: 0, intro: null, heed: null, narrow: 0, recoil: 0, y: null, side: 1, fov: 52, zoom: 0, rays: 0, k: 1, hide: false, still: 0,
    /** where the ears are: with the lens, but never far from him */
    calm: CALM, ears: V(), focus: V(), lift: 0, tilt: 0, hunt: 0, frame: 0, turnK: 0, over: 0, swing: 0, tip: 0, busy: false, push: 0, fl: { on: null, k: 0, big: 0, t: 0, x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, done: null }, low: V(), flat: 0, sideK: 1, sideT: 0, far: 0, probe: 1, seen: [1, 1, 1, 1], back: 0, room: 27, reach: 0, both: 0, over: 0, swing: 0, low_: 0,
    /** the pitch his hands use. From above, looking further up means further away, and never at his own boots */
    get handPitch() { return this.view === 'high' ? clamp(this.pitch * 0.55 - 0.06, -0.40, 0.24) : this.pitch; },
    /** go to another view. The lens sweeps there; what he is doing goes on */
    to(v, cut = false) { if (!VIEWS.includes(v)) v = 'third'; if (v === this.view && !cut) return; this.survey = null; const was = this.view; this.view = v; if (v === 'first') this.pitch = clamp(this.pitch, -0.6, 0.6); else this.pitch = clamp(this.pitch, -0.35, v === 'high' ? 0.35 : 0.45); this.fresh = true; this.still_(); if (cut || this.y === null || !was || (v === 'first' && S.d < 8)) this.k = 1; /* a sweep from behind him into his eyes goes through the back of his head: that one is a cut */ else { Object.assign(F, S); this.k = 0; } this.idle = 0; },
    snap() { this.y = null; this.still_(); this.low.set(0, 0, 0); this.flat = 0; this.k = 1; this.fresh = true; this.boom = this.dist; lead.set(0, 0, 0); this.frame = this.turnK = this.tip = 0; }, shake(a, soft) { if (soft) this.soft = Math.max(this.soft, a); else this.trauma = Math.min(1.2, this.trauma + a); },
    turn(d, dt, P) {
      this.push = Math.max(0, this.push - dt * 0.25) + Math.abs(d.x) + Math.abs(d.y); const v = this.view, k = this.zoom > 0.5 ? 0.6 : 1, lo = v === 'first' ? -1.35 : -0.55, hi = v === 'first' ? 1.35 : v === 'high' ? 0.85 : 1.15; this.yaw = wrapAngle(this.yaw - d.x * k); this.pitch = clamp(this.pitch + d.y * k, lo, hi); this.idle = d.used ? 0 : this.idle + dt;
      // on a dredger's back the picture turns with it, and comes round behind it when he is not looking about
      { const R = P.ride; if (R && R.worm && R.act) { this.yaw = wrapAngle(this.yaw + R.yawV * dt); if (this.idle > 0.9) { this.yaw = wrapAngle(this.yaw + wrapAngle(R.act.yaw - this.yaw) * damp(R.t < 1.6 ? 5 : 2.2, dt)); const el = v === 'first' ? 0.14 - clamp(R.tilt, -0.7, 0.8) * 0.9 : 0.27; this.pitch += (el - this.pitch) * damp(v === 'first' ? 6 : 1.2, dt); } } }
      // left alone, the view drifts round behind him as he goes; not while everything holds its breath
      if (v !== 'first' && this.idle > 1.3 && P.speed > 2 && P.aim < 0.3 && !P.gun && !P.ride && G.threat.state !== 'tell') { const a = wrapAngle(P.moveYaw - this.yaw); if (Math.abs(a) < 2.3) this.yaw = wrapAngle(this.yaw + a * Math.min(1, dt * (v === 'high' ? 0.35 : 0.8))); this.pitch += (0.12 - this.pitch) * dt * 0.35; }
    },

    /** over the shoulder */
    third(dt, P, rig, wide, x, by, z) {
      const T = G.threat, gun = P.gun ? 1 : 0, aim = Math.max(P.aim, gun * 0.85), hold = P.held && P.held.carry && P.held.carry.mode ? 1 : 0, big = T.w ? Math.max(0, T.w.size - 1) : 0, still = T.onYou && T.state === 'tell' && T.d < 45, up_ = T.state === 'up' && T.d < (T.onYou ? 60 : 38), sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
      const ease = (n, to, r) => { if (!still || this.fresh) this[n] += (to - this[n]) * (this.fresh ? 1 : damp(r, dt)); };
      // hunted: low and close. The ridge near enough to see: back, and both of them in it
      const free = !gun && P.aim < 0.1 && !P.held && !P.ride && P.alive; ease('hunt', T.onYou ? 1 : 0, 1.6); const rel = T.w ? wrapAngle(T.bearing - this.yaw) : 0, near = ((T.onYou && T.d < 45 + big * 8) || up_) && free ? 1 : 0;
      ease('frame', near, 1.7); ease('turnK', near && this.idle > 0.5 && !up_ ? clamp(rel, -0.35, 0.35) * smooth(2.7, 1.5, Math.abs(rel)) : 0, 1.7); ease('back', !T.onYou && free && P.speed > 3 && this.idle > 0.8 ? 1 : 0, 0.7);
      // which shoulder: the open one, and the one that leaves room for what is coming
      this.sideT -= dt; const want = gun || P.aim > 0.1 ? 1 : near && Math.abs(rel) < 2.6 && Math.abs(rel) > 0.12 ? (rel < 0 ? 1 : -1) : this.side; if (want !== this.side && this.sideT <= 0 && !still) { this.side = want; this.sideT = 1.6; } this.sideK += (this.side - this.sideK) * (this.fresh ? 1 : damp(2.6, dt));
      const h = this.hunt * (1 - this.frame), sh = lerp(wide ? 1.12 : 0.56, wide ? 0.74 : 0.36, aim) * (1 + 0.45 * this.frame) * this.sideK, crouch = rig.st.crouch;
      // room to run into: he sits back from the way he is going
      w3.set(P.vel.x, 0, P.vel.z).multiplyScalar(free && P.ground ? 0.085 : 0.03); if (w3.length() > 0.6) w3.setLength(0.6); if (!still) lead.lerp(w3, damp(2.2, dt));
      rt.set(-cy, 0, sy); u.set(x, by + 1.45 - 0.45 * crouch - P.sink * 0.8, z); f.set(x + lead.x + rt.x * sh, by + lerp(wide ? 1.56 : 1.92, wide ? 1.55 : 1.66, aim) - 0.40 * crouch - P.sink * 0.8 - 0.34 * h + 0.55 * this.frame + P.spring * 0.7, z + lead.z + rt.z * sh);
      const s0 = open(u, f, 0.25); if (s0 < 1) { f.lerpVectors(u, f, s0); if (s0 < 0.45 && this.sideT <= 0 && !gun) { this.side = -this.side; this.sideT = 1.6; } }
      let D = lerp(wide ? 4.9 : 6.7, wide ? 3.15 : 3.75, aim) + (P.ride ? 1.7 + (P.ride.back || 0) : 0) + hold * 0.8; D += this.back * (wide ? 1.0 : 0.9) - h * (1 - aim) * 0.7 + this.frame * ((wide ? 2.6 : 2.7) + Math.min(7, big * 1.6)); this.dist = D;
      // up with its head when it comes out
      let tip = 0, tw = 0; if (up_ && free) { const lx = f.x - sy * D, lz = f.z - cy * D, dx = T.w.H.x - lx, dz = T.w.H.z - lz, el = Math.atan2(T.w.H.y - f.y - 1, Math.hypot(dx, dz) + 0.1), hv = camera.fov * Math.PI / 360; const off = Math.abs(wrapAngle(Math.atan2(dx, dz) - this.yaw - this.turnK)), hh = Math.atan(Math.tan(hv) * camera.aspect); tip = clamp(el - hv * 0.5, 0, Math.min(0.5, hv * 0.66)) * smooth(hh * 2.4, hh * 1.3, off);      // no use looking up at what is behind the lens, and his boots stay in
        const most = P.down && !CALM ? 1.1 : 0.55; tw = clamp(wrapAngle(Math.atan2(dx, dz) - this.yaw), -most, most) * smooth(P.down ? 3.1 : 2.2, P.down ? 2.4 : 1.2, Math.abs(rel)); } this.tip += (tip - this.tip) * damp(8, dt); if (up_ && free && this.idle > 0.2) this.turnK += (tw - this.turnK) * damp(8, dt);
      const yaw = this.yaw + this.turnK, base = this.pitch - 0.05 * h; const place = (lift, d, o) => { const a = clamp(base + lift, -0.55, 1.32), c = Math.cos(a); return o.set(f.x - Math.sin(yaw) * d * c, Math.max(f.y + d * Math.sin(a) + 0.12, under(f.x - Math.sin(yaw) * d * c, f.z - Math.cos(yaw) * d * c) + 0.4), f.z - Math.cos(yaw) * d * c); };
      // walls: rather over him, looking down, than up against his back. One other height is tried each picture
      const n = LIFTS.length; for (const i of this.fresh ? [0, 1, 2, 3] : [this.probe]) this.seen[i] = open(f, place(LIFTS[i], D, p)); this.probe = (this.probe + 1) % n; let b = 0; const enough = Math.min(0.72, 3.0 / D); while (b < n && this.seen[b] < enough) b++; if (b >= n) { b = 0; for (let i = 1; i < n; i++) if (this.seen[i] > this.seen[b] + 0.05) b = i; }
      this.lift += (LIFTS[b] - this.lift) * (this.fresh ? 1 : damp(LIFTS[b] > this.lift ? 5 : 1.6, dt));
      place(this.lift, D, p); let far = Math.min(openWide(f, p, 0.24), 1) * D; if (open(u, p, 0.15) < 0.97) this.sideK *= 1 - damp(6, dt); if (this.fresh || far < this.boom) this.boom = far; else this.boom += (far - this.boom) * damp(3.2, dt);
      p.lerpVectors(f, p, clamp(this.boom / D, 0.04, 1)); return told(N, p, yaw, clamp(base + this.lift * 0.86 - this.tip, -1.2, 1.3), this.fov * (1 + 0.05 * clamp((P.speed - 5) / 4, 0, 1) + 0.07 * h) * (P.vaulting ? 1.06 : 1));
    },

    /** behind the eyes */
    first(dt, P, wide, a) {
      P.eye(p, a); const b = G.save.bob ?? (CALM ? 0 : 1), run = P.ground && !P.ride && !P.down ? Math.min(1, P.speed / 6) : 0, ph = P.phase * Math.PI, sy = Math.sin(this.yaw), cy = Math.cos(this.yaw); rt.set(-cy, 0, sy);
      p.y += (0.02 - Math.abs(Math.cos(ph)) * 0.05) * run * b + Math.sin(G.real * 1.5) * 0.006 * b * (1 + 1.6 * G.dangerK); p.addScaledVector(rt, Math.sin(ph) * 0.024 * run * b); if (P.mantle) p.y -= 0.12 * Math.sin(Math.PI * Math.min(1, P.mantle.t)); if (P.ride) p.y += 0.35;
      // knocked flat he is still behind his own eyes: they are where his head is, a hand above the sand, and come up with him
      if (P.down && G.rig.headAt) { G.rig.headAt(t); t.y += 0.10; t.sub(p); } else t.set(0, 0, 0); this.low.lerp(t, damp(P.down ? 20 : 6, dt)); this.flat += ((P.down ? 1 : 0) - this.flat) * damp(P.down ? 9 : 4, dt); p.add(this.low);
      p.y = Math.max(p.y, under(p.x, p.z) + lerp(0.17, 0.34, this.flat)); this.roll = (Math.sin(ph) * 0.0045 * run + clamp((P.vel.x * rt.x + P.vel.z * rt.z) / 6, -1, 1) * 0.012) * b;
      const fov = this.fov * (wide ? 1.16 : 1.06) * (1 + 0.04 * clamp((P.speed - 5) / 4, 0, 1)) * (P.vaulting ? 1.05 : 1), d = p.distanceTo(hd), E = this.flinch(dt, P, fov); this.roll += (0.16 * this.flat * (this.fl.x < 0 ? 1 : -1) - clamp(E.vx * 0.012, -0.09, 0.09)) * (CALM ? 0 : 1);
      told(N, p, this.yaw + E.x, clamp(this.pitch - P.spring * 0.35 * b + E.y, -1.4, 1.4), fov * (1 + (0.08 + 0.09 * clamp(E.big, 0, 2.4)) * E.k) * (1 - this.narrow)); N.d = d; return N;
    },

    /** one comes up beside him and it is not under him: he has to look. The turn is laid over his own yaw and never touches
     *  it, so he goes on running where he was running. It is dropped at once when he looks, aims, throws or climbs for
     *  himself; if he was standing (or lying) there, what he is looking at now becomes where he looks */
    flinch(dt, P, fov) {
      const E = this.fl; let w = E.on; const may = (G.save.flinch ?? !CALM) && !this.busy && this.zoom < 0.1 && P.aim < 0.1 && !P.mantle && !P.vaulting && !P.ride && P.alive && !P.takenBy, his = this.push > 0.035;
      if (w && (his || !may)) { if (P.speed < 0.6 && !P.mantle && !P.ride && P.alive) { this.yaw = wrapAngle(this.yaw + E.x); this.pitch = clamp(this.pitch + E.y, -1.35, 1.35); E.x = E.y = E.vx = E.vy = 0; } E.on = w = null; E.quick = true; }
      // something the chapter wants him to see (moment.js) is the same turn of the head, only slower; his own hand on it ends that too
      let h = this.heed; if (h && his && G.real - h.at > 0.25) { this.fold(P); this.heed = h = null; } if (h && CALM) { if (!h.cut) { h.cut = true; this.yaw = Math.atan2(h.x - p.x, h.z - p.z); this.pitch = clamp(-Math.atan2(h.y - p.y, Math.hypot(h.x - p.x, h.z - p.z)) * 0.6, -0.6, 0.6); } h = null; }
      if (h) w = E.on = null; else if (!w && may && !his) for (const o of G.worms) { const A = o.act; if (!A || A === E.done || o.kind === 'pup' || !/breach|snap|rear|ram/.test(A.type) || A.t < A.tell - 0.16 || A.t > A.tell + 0.6) continue; if (Math.hypot(P.x - A.x, P.z - A.z) > 3.4 + 2.6 * o.size || this.brink(P)) continue; E.on = w = o; E.done = A; E.big = o.size - 1; E.t = 0; E.quick = false; break; }
      if (w) {
        E.t += dt; const A = w.act, far = Math.hypot(w.H.x - p.x, w.H.z - p.z), up = w.H.y - under(w.H.x, w.H.z); if (E.t > 2.1 || A !== E.done || (A.live && A.out && E.t > 0.6 && up < -0.6 * w.size) || far > 16 + 7 * w.size) E.on = null;
        else { const hv = fov * Math.PI / 360, hh = Math.atan(Math.tan(hv) * camera.aspect), out = A.live && A.out, hx = out ? w.H.x : A.x, hz = out ? w.H.z : A.z, hy = out ? w.H.y : A.gy + 1.2, dx = hx - p.x, dz = hz - p.z, D = Math.hypot(dx, dz);
          // only as far as it takes to have it well inside the picture, and never the long way round
          if (D > 1.1) { let r = wrapAngle(Math.atan2(dx, dz) - this.yaw); if (Math.abs(r) > 2.3 && E.x * r < 0) r += r < 0 ? 6.2832 : -6.2832; const ok = hh * 0.42; E.tx = clamp(Math.abs(r) < ok ? 0 : r - Math.sign(r) * ok, -3.2, 3.2); }
          const el = Math.atan2(hy - p.y, Math.max(0.6, D)), top = -this.pitch + hv * 0.55; E.ty = -clamp(el - top, 0, Math.max(0, 1.3 + this.pitch)); if (out) G.fx.part(p, w.H.x, w.H.y, w.H.z, 1.4 * w.size); }
      }
      if (!E.on) E.tx = E.ty = 0; if (h) { const hv = fov * Math.PI / 360, hh = Math.atan(Math.tan(hv) * camera.aspect), dx = h.x - p.x, dz = h.z - p.z, r = E.x + wrapAngle(Math.atan2(dx, dz) - this.yaw - E.x), n = h.fit ?? 0.30, ok = hh * n, el = Math.atan2(h.y - p.y, Math.max(0.6, Math.hypot(dx, dz))) + this.pitch; E.tx = Math.abs(r) < ok ? 0 : r - Math.sign(r) * ok; E.ty = -(Math.max(0, el - hv * n) + Math.min(0, el + hv * n)); E.quick = false; E.big = 0; }
      this.narrow += ((h && h.narrow || 0) - this.narrow) * damp(2.6, dt); const o = E.on ? 17 : h ? 6.5 : E.quick ? 20 : 5.2, z = E.on ? 0.82 : 1; for (let i = 0, n = Math.max(1, Math.ceil(dt * 120)), h = dt / n; i < n; i++) { E.vx += ((E.tx - E.x) * o * o - 2 * z * o * E.vx) * h; E.x += E.vx * h; E.vy += ((E.ty - E.y) * o * o - 2 * z * o * E.vy) * h; E.y += E.vy * h; }
      E.k = clamp((Math.abs(E.x) + Math.abs(E.y)) * 1.5, 0, 1); return E;
    },
    /** what he has been turned to look at becomes where he looks: nobody's head is snapped back. Over: and it was not his own hand, so his chin comes down again by itself */
    fold(P, over) { const E = this.fl; if (this.view !== 'first' || P.speed > 0.6) return; this.yaw = wrapAngle(this.yaw + E.x); E.x = E.vx = 0; if (over) return; this.pitch = clamp(this.pitch + E.y, -1.35, 1.35); E.y = E.vy = 0; },
    still_() { const E = this.fl; E.on = null; E.x = E.y = E.vx = E.vy = E.tx = E.ty = E.k = 0; },
    /** at the edge of something, or about to run off it: no time to be looking elsewhere */
    brink(P) { if (P.down) return false; const g = P.y; if (!P.onSand && P.ground) return true; for (const e of [1.2, 2.6]) { const x = P.x + P.vel.x * 0.16 * e, z = P.z + P.vel.z * 0.16 * e; if (land().height(x, z) < g - 1.3 * e || (land().quickAt && land().quickAt(x, z) > 0.3)) return true; } return false; },

    /** from above. Survey { x, z, d, t, len }: asked up to see a place, it first shows him all of that place, and then comes down to him */
    high(dt, P, wide, x, by, z) {
      let sy, cy; const T = G.threat, big = T.w ? Math.max(0, T.w.size - 1) : 0, W = G.weapons, tw = Math.max(P.aim, P.gun ? 0.35 : 0, G.hook && G.hook.T ? 0.8 : 0), aims = P.aim > 0.1 ? (P.held ? 9 : W.range || 16) : P.gun && G.sight && G.sight.target ? Math.min(30, G.sight.dist) : 0, hush = T.onYou && T.state === 'tell' && T.d < 45, A = T.w && T.w.act, up = A && !A.quiet && A.type !== 'leap' && T.d < 24 + 11 * T.w.size && !P.ride && (T.state === 'up' || (T.state === 'tell' && A.t > 0.45 * A.tell)), still = hush && !up, ease = (n, to, r) => { if (!still || this.fresh) this[n] += (to - this[n]) * (this.fresh ? 1 : damp(r, dt)); };
      this.both += ((up ? 1 : 0) - this.both) * (this.fresh ? 1 : damp(up ? 9 : 1.6, dt));
      // she comes up on the lens's side of him: it leans round until they stand side by side, or all there is to see is the inside of her mouth. Only the picture turns: what he is holding still means what it did
      { let o = 0, to = 0; if (up && !CALM && P.aim < 0.1 && !this.busy) { const dx = A.x + (A.d ? A.d.x * 1.5 : 0) - x, dz = A.z + (A.d ? A.d.z * 1.5 : 0) - z, q = wrapAngle(Math.atan2(dx, dz) - this.yaw), k = smooth(1.45, 2.2, Math.abs(q)); o = k; to = (Math.abs(q) > 2.9 && this.swing ? Math.sign(this.swing) : Math.sign(q) || 1) * k * Math.min(SWING[+wide], Math.abs(q) - 1.45); } const g = this.fresh ? 1 : damp(up ? 7 : 1.7, dt); this.over += (o - this.over) * g; this.swing += (to - this.swing) * g; sy = Math.sin(this.yaw + this.swing); cy = Math.cos(this.yaw + this.swing); } const near = T.w && T.d < 60 + big * 12 && T.state !== 'none' && (T.onYou || T.state !== 'patrol') ? 1 : 0; ease('frame', near, T.state === 'up' ? 2.4 : 1.1);
      // far enough back for the two of them, close enough to see where he puts his feet
      ease('reach', aims, 2.6); const base = Math.max((wide ? 17 : 22) * lerp(1, 0.96, tw) + Math.min(6.5, P.speed) * 0.4 * (1 - tw) + 1.5 * this.frame, this.reach ? (this.reach + 6) * (wide ? 1.42 : 1.12) : 0) + (P.ride ? 6 : 0),      // what he aims at belongs in the picture as much as he does
         behind = near ? smooth(1.5, 2.6, Math.abs(wrapAngle(T.bearing - this.yaw))) : 0, fit = near ? clamp(T.d * (wide ? 0.62 : 0.78) + Math.min(5, big * 4) - 11, 0, 7.5 + Math.min(4, big * 4)) * (1 - tw * 0.6) * (1 - 0.35 * behind * smooth(22, 34, T.d)) + (T.state === 'up' || T.state === 'tell' ? (T.state === 'up' ? 6 : 2.5) + Math.min(5, big * 3.5) : 0) : 0; const room = base + fit * this.frame, V = this.survey, vk = V ? 1 - smooth(V.len, V.len + 1.4, V.t) : 0, el = lerp(clamp(0.44 + (this.pitch + 0.55) / 1.4 * 0.80 - this.both * Math.min(0.26, big * 0.11) * (1 - this.over) + this.over * 0.10, 0.4, 1.25), 0.84, vk); if (V && (V.t = Math.max(V.t + dt * (P.speed > 2 ? 2 : 1), near || aims ? V.len : 0)) > V.len + 1.4) this.survey = null;
      // and the middle of the picture lies between them: ahead of him when there is nobody else
      const hw = Math.tan(this.wideAt() * Math.PI / 360) * room, off = hw * (wide ? 0.42 : 0.40), k = near ? Math.min(T.state === 'up' ? 0.62 : 0.5, off * (T.state === 'up' ? 1.9 : 1) / Math.max(1, T.d)) * this.frame * (1 - behind * lerp(0.25, 0.9, smooth(16, 32, T.d))) : 0;   /* it is behind him: he still needs to see where he is running */ w3.set(sy, 0, cy).multiplyScalar(Math.max(off * (1 - 0.7 * this.frame * (1 - 0.7 * behind)), this.reach * 0.5)); if (near) w3.add(t.set(T.w.x - x, 0, T.w.z - z).multiplyScalar(k)); let want = room; if (up) want = this.compose(T.w, A, x, by, z, el, room, wide); if (vk) { w3.lerp(t.set(V.x - x, 0, V.z - z).multiplyScalar(0.8), vk); want = lerp(want, V.d * (wide ? 1 : 1.3), vk); }
      if (this.fresh) lead.copy(w3); else if (!still) lead.lerp(w3, damp(up ? 7 : 1.5, dt)); ease('room', want, up ? 7 : 1.2); const D = this.room; this.dist = D;
      const place = (add, d, o) => { const a = Math.min(1.42, el + add), c = Math.cos(a) * d; return o.set(x + lead.x - sy * c, by + 0.9 + Math.sin(a) * d, z + lead.z - cy * c); }; f.set(x, by + 1.35 - P.sink * 0.8, z);
      const n = TILTS.length; for (const i of this.fresh ? [0, 1, 2, 3] : [this.probe]) this.seen[i] = open(f, place(TILTS[i], D, p), 0.8); this.probe = (this.probe + 1) % n; let b = 0; while (b < n && this.seen[b] < 0.98) b++; if (b >= n) { b = 0; for (let i = 1; i < n; i++) if (this.seen[i] > this.seen[b] + 0.06) b = i; }
      this.tilt += (TILTS[b] - this.tilt) * (this.fresh ? 1 : damp(TILTS[b] > this.tilt ? 3 : 0.9, dt)); place(this.tilt, D, p); const far = openWide(f, p, 0.7); if (this.fresh || far < this.far) this.far = this.fresh ? far : Math.max(far, this.far - dt * 2.2); else this.far += (far - this.far) * damp(1.2, dt); if (far < this.far && open(f, u.lerpVectors(f, p, this.far)) < 0.99) this.far = far;
      // no room for the long way up: closer, and wider to make up for it
      const s = clamp(this.far, 0.12, 1); p.lerpVectors(f, p, s); u.set(x + lead.x * s, by + 0.9, z + lead.z * s).sub(p); const wideK = clamp(9 / (D * s), 1, 1.9); return told(N, p, Math.atan2(u.x, u.z), -Math.atan2(u.y, Math.hypot(u.x, u.z)), this.wideAt() * wideK * (1 + 0.02 * Math.sin(G.real * 0.4)));
    },
    /** it is coming up: him and the whole height of it in one picture. Works out how far back that takes and where the middle is (w3), and says how far */
    compose(w, A, x, by, z, el, room, wide) {
      const tv = Math.tan(this.wideAt() * Math.PI / 360), th = tv * camera.aspect, sy = Math.sin(this.yaw + this.swing), cy = Math.cos(this.yaw + this.swing), s = Math.sin(el), c = Math.cos(el), out = A.live && A.out, z0 = w.size, Q = [[0, 0, 0]], add = (px, py, pz) => { const dx = px - x, dy = py - by - 0.9, dz = pz - z, a = dx * sy + dz * cy; Q.push([-dx * cy + dz * sy, dy * c + a * s, a * c - dy * s]); };
      // where its head is, where it will be at the top, and once it is on the way down, where it goes in
      if (out) add(w.H.x + w.dir.x * 2 * z0, w.H.y + w.dir.y * 2 * z0 + 0.4 * z0, w.H.z + w.dir.z * 2 * z0); if (A.type === 'breach') { const down = out && A.vy < 0, k = down ? 1 : 0.5; add(A.x + A.d.x * A.far * k, A.gy + (down ? 0 : A.top), A.z + A.d.z * A.far * k); } else if (A.type === 'rear') { if (!A.bang) add(A.x, A.gy + 5.6 * z0, A.z); } else if (A.type === 'snap' || A.type === 'ram') { if (!A.bang) add(A.x, A.gy + 3.2 * z0, A.z); } else if (A.type === 'pout') add(A.x, A.gy + 4.4 * z0, A.z);
      const up = 0.88, dn = wide ? 0.70 : 0.62, sd = 0.84; let D = Math.max(1, room - (w3.x * sy + w3.z * cy) * c); for (const p of Q) for (const q of Q) { D = Math.max(D, ((p[1] - q[1]) / tv - up * p[2] - dn * q[2]) / (up + dn), ((p[0] - q[0]) / th - sd * (p[2] + q[2])) / (2 * sd)); } D = Math.min(D, wide ? 37 : 52);
      let a0 = -99, a1 = 99, b0 = -99, b1 = 99; for (const q of Q) { a0 = Math.max(a0, q[0] - th * sd * (D + q[2])); a1 = Math.min(a1, q[0] + th * sd * (D + q[2])); b0 = Math.max(b0, q[1] - tv * up * (D + q[2])); b1 = Math.min(b1, q[1] + tv * dn * (D + q[2])); }
      // if it cannot all be had, he stays in
      const a = a0 > a1 ? clamp((a0 + a1) / 2, -th * 0.9 * D, th * 0.9 * D) : clamp(-w3.x * cy + w3.z * sy, a0, a1), b = b0 > b1 ? clamp(b0, -tv * 0.9 * D, tv * 0.84 * D) : clamp((w3.x * sy + w3.z * cy) * s, b0, b1); w3.set(-cy * a + sy * b / s, 0, sy * a + cy * b / s); return D + b * c / s;
    },
    wideAt() { return (camera.aspect > 1.05 ? 31 : 40) * (G.save.fov || 1); },

    place(a, dt, P, rig) {
      this.rays = 0; const wide = camera.aspect > 1.05, x = lerp(P.px, P.x, a), z = lerp(P.pz, P.z, a), yy = lerp(P.py, P.y, a) + P.sag; if (this.y === null) this.y = yy; this.y += (yy - this.y) * damp(P.ride ? 30 : Math.abs(yy - this.y) > 1.2 ? 14 : 9, dt); this.y = clamp(this.y, yy - 0.9, yy + 0.9); const by = P.mantle || !P.alive ? this.y : lerp(yy, this.y, 0.7);
      let v = this.view; if (v === 'first' && (!P.alive || P.takenBy)) v = 'third'; if (v !== this.was) { if (this.was && this.k >= 1 && !this.fresh) { Object.assign(F, S); this.k = 0; } this.was = v; this.fresh = true; }
      this.k = Math.min(1, this.k + dt / SWEEP); P.eye(hd, a); this.roll = 0;
      if (v === 'first') this.first(dt, P, wide, a); else if (v === 'high') this.high(dt, P, wide, x, by, z); else this.third(dt, P, rig, wide, x, by, z); this.fresh = false;
      if (this.k < 1) {        // on the way: round him, not through him
        const k = this.k * this.k * (3 - 2 * this.k), az0 = F.d < 0.3 ? N.az : F.az, el0 = F.d < 0.3 ? N.el : F.el, az1 = N.d < 0.3 ? az0 : N.az, el1 = N.d < 0.3 ? el0 : N.el; S.az = az0 + wrapAngle(az1 - az0) * k; S.el = lerp(el0, el1, k); S.d = Math.exp(lerp(Math.log(F.d + 0.5), Math.log(N.d + 0.5), k)) - 0.5; S.yaw = F.yaw + wrapAngle(N.yaw - F.yaw) * k; S.pitch = lerp(F.pitch, N.pitch, k); S.fov = lerp(F.fov, N.fov, k);
        const c = Math.cos(S.el) * S.d; p.set(hd.x + Math.sin(this.yaw + S.az) * c, hd.y + Math.sin(S.el) * S.d, hd.z + Math.cos(this.yaw + S.az) * c); if (S.d > 0.4) { const s = open(hd, p, 0.2); if (s < 1) p.lerpVectors(hd, p, s); }
      } else Object.assign(S, N);
      let fov = S.fov; dir(this.yaw + S.yaw, S.pitch, l).multiplyScalar(6).add(p); this.fpK = v === 'first' ? this.k : this.was === 'first' ? 1 - this.k : 0;
      if (P.takenBy) this.eaten(dt, P, wide); else this.hold = null;
      this.clear(P);
      if (this.intro) { this.opening(dt); if (this.intro && this.intro.lens) fov = this.fov; else if (this.intro && !wide) fov = UPRIGHT; }        // a scene framed for one lens gets that lens in every view
      this.recoil = Math.max(0, this.recoil - dt * 6); m.lookAt(p, l, Y); camera.position.copy(p); q.setFromRotationMatrix(m); camera.quaternion.copy(q); this.shaking(dt, P, fov);
      // a long way up the near plane can come forward too: it sharpens the shadows and cuts away what hangs over the lens
      const d = p.distanceTo(hd), near = v === 'high' && !this.intro && !P.takenBy ? Math.max(NEAR, d * 0.32) : NEAR, want = fov * lerp(1, 0.62, this.zoom), fv = this.k < 1 || v === 'high' ? want : camera.fov + (want - camera.fov) * damp(10, dt); if (Math.abs(camera.fov - fv) > 0.01 || Math.abs(camera.near - near) > 0.02) { camera.fov = fv; camera.near = near; camera.updateProjectionMatrix(); }
      const sun = G.env && G.env.sun; if (sun && G.quality) { const far = Math.max(G.quality.shadowFar, v === 'high' ? d * 1.7 : 0); sun.shadow.camera.far = far; if (G.U) G.U.uShadowFar.value = far; }
      this.hide = d < 0.62 && P.alive; this.focus.set(x, by, z); this.ears.copy(p); if (d > 7) this.ears.lerpVectors(hd, p, 7 / d); camera.updateMatrixWorld();
    },

    /** last look: not in the sand, not in a barrel, not in the dredger */
    clear(P) {
      const fp = this.was === 'first' && this.k > 0.9, g = under(p.x, p.z) + (fp ? 0.17 : 0.36); let dy = Math.max(0, g - p.y); if (!fp) for (const T of physics.things) { if (T.gone || T.held || T.swallowed || (T.r || 0) >= 0.9) continue; const r = (T.def && T.def.half ? 0.3 : T.r || 0.3) + 0.3; if (Math.abs(T.p.x - p.x) < r && Math.abs(T.p.z - p.z) < r && Math.abs(T.p.y - p.y) < r + (T.h || 0) * 0.4 && T.kind !== 'piece') dy = Math.max(dy, T.p.y + (T.h || 0.3) + 0.3 - p.y); }
      if (dy > 0 && dy < 3) { p.y += dy; l.y += dy * 0.8; }
      // and out of whatever is still touching it, posts and loose tin too: pushed off the nearest face, so it slides round a thing and never through it
      if (!fp) for (let i = 0; i < 3; i++) { const h = physics.world.projectPoint(p, false, undefined, undefined, undefined, undefined, touches); if (!h) break; t.set(p.x - h.point.x, p.y - h.point.y, p.z - h.point.z); const d = t.length(), r = 0.17; if (!h.isInside && d >= r - 1e-3) break; if (d < 1e-4) t.set(0, 1, 0); else t.multiplyScalar((h.isInside ? -(d + r) : r - d) / d); p.add(t); l.add(t); }
      if (!P.takenBy) for (let turn = 0, room = fp ? 0.45 : 99; turn < 3; turn++) { let hit = false; for (const w of G.worms) { if (!w.above || !w.at) continue; for (let s = -1.5; s < 14; s += 1.4) { w.at(Math.max(0, s) * w.size, t); if (s < 0) t.addScaledVector(w.dir, -s * w.size); const r = 1.5 * w.size + 0.35, dd = t.distanceTo(p); if (dd < r) { t.subVectors(p, t).setY(Math.max(0.1, p.y - t.y)); if (t.lengthSq() < 1e-4) t.set(0, 1, 0); const by = Math.min(room, r - dd); if (fp) room -= by; t.setLength(by); p.add(t); l.add(t); hit = by > 0.01; } } } if (!hit) break; }
      if (!P.takenBy && !fp) for (let i = 0; i < 4; i++) { const h = physics.world.projectPoint(p, true, undefined, undefined, undefined, undefined, coils); if (!h) break; t.set(p.x - h.point.x, p.y - h.point.y, p.z - h.point.z); const d = t.length(), r = 0.25; if (!h.isInside && d >= r - 1e-3) break; if (d < 1e-4) t.set(0, 1, 0); else t.multiplyScalar((h.isInside ? -(d + r) : r - d) / d); p.add(t); l.add(t); }     // off one coil and not into the next; his own eyes stay in his head
    },

    /** it has him: from down in the sand, up into the mouth, and then up and back as it goes over */
    eaten(dt, P, wide) {
      const w = P.takenBy, z = w.size; if (w.maw) w.maw(maw); else maw.copy(w.H); const k = clamp(G.deadT / 0.45, 0, 1), rise = smooth(0.55, 2.2, G.deadT);
      if (!this.hold) { let fx = p.x - maw.x, fz = p.z - maw.z, L = Math.hypot(fx, fz) || 1; if (L < 2 || this.view === 'first') { fx = -Math.sin(this.yaw); fz = -Math.cos(this.yaw); L = 1; }  this.hold = { p: p.clone(), l: l.clone(), a: Math.atan2(fx / L, fz / L), g: maw.clone(), top: this.view === 'high' };
        // the side it can be seen from: the way the lens already was, or the nearest to it with nothing in between
        let best = -1; for (const o of [0, 0.6, -0.6, 1.2, -1.2, 1.9]) { const D = this.reach_(z); f.set(maw.x, under(maw.x, maw.z) + 1.6, maw.z); u.set(maw.x + Math.sin(this.hold.a + o) * D, 0, maw.z + Math.cos(this.hold.a + o) * D); u.y = under(u.x, u.z) + 0.9; const s = open(f, u); if (s > best + 0.1) { best = s; this.hold.o = o; this.hold.s = Math.max(0.45, s); } if (s > 0.95) break; } this.hold.a += this.hold.o; }
      const H = this.hold, D = this.reach_(z) * H.s * (1 + 0.45 * rise); if (H.top) { u.subVectors(H.p, H.g).setLength(Math.min(H.p.distanceTo(H.g), (wide ? 10 : 13) + 7.5 * z)).add(H.g); p.lerpVectors(H.p, u, smooth(0, 1, G.deadT / 0.3)); l.lerpVectors(H.l, maw, smooth(0, 0.8, k)); return; }      // straight down at it, and close enough to see who is in it
      u.set(H.g.x + Math.sin(H.a) * D, 0, H.g.z + Math.cos(H.a) * D); u.y = under(u.x, u.z) + 0.55 + rise * (2.2 + 2.6 * z); p.lerpVectors(H.p, u, smooth(0, 1, k)); l.lerpVectors(H.l, maw, smooth(0, 0.7, k)); if (l.y < p.y - 3) l.y = p.y - 3;
    },
    reach_: (z) => (camera.aspect > 1.05 ? 5.2 : 6.4) + 3.6 * z,

    /** the first look round a chapter; at its end it comes back to him, unless there is nothing to come back to */
    opening(dt) {
      const I = this.intro; I.t += dt; const k = clamp(I.t / I.len, 0, 1), ek = smooth(0.0, 1, k), n = I.path.length - 1, s = Math.min(ek * (n + 1), n + 1), i = Math.min(Math.floor(s), n), a0 = I.path[i], b0 = i < n ? I.path[i + 1] : null, w = s - i;
      if (b0) { p.set(lerp(a0.p[0], b0.p[0], w), lerp(a0.p[1], b0.p[1], w), lerp(a0.p[2], b0.p[2], w)); l.set(lerp(a0.l[0], b0.l[0], w), lerp(a0.l[1], b0.l[1], w), lerp(a0.l[2], b0.l[2], w)); } else { const j = I.stay ? 0 : smooth(0, 1, w); u.set(...a0.p); p.lerpVectors(u, p, j); u.set(...a0.l); l.lerpVectors(u, l, j); }
      p.y = Math.max(p.y, under(p.x, p.z) + 0.5); if (k >= 1 && !I.stay) this.intro = null;
    },

    /** what shakes him shakes the picture: a long lens needs less of it */
    shaking(dt, P, fov) {
      this.trauma = Math.max(0, this.trauma - dt * 1.5); this.soft = Math.max(0, this.soft - dt * 0.8); const less = (G.save.shake ? 1 : 0.25) * (CALM ? (this.intro ? 0 : 0.4) : 1), T = Math.min(1, this.trauma * this.trauma + this.soft * 0.12) * less, w = G.real * 31, s = 0.05 * T * Math.min(1, fov / 52);
      e.set(s * Math.sin(w * 1.3) - this.recoil * 0.03 * Math.min(1, fov / 52), s * Math.sin(w * 1.7 + 1), s * 1.2 * Math.sin(w * 0.9 + 2) + this.roll + (P.ride && this.view !== 'high' ? P.ride.lean * -0.3 : 0)); camera.quaternion.multiply(q.setFromEuler(e)); if (T > 0) { camera.position.x += T * 0.08 * Math.sin(w * 1.1); camera.position.y += T * 0.08 * Math.sin(w * 1.9 + 2); }
    },
  };
  camera.near = NEAR; camera.updateProjectionMatrix(); return C;
}
