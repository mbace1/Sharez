// player.js — the drifter as the world feels him: a capsule Rapier moves for us, so
// he climbs steps, slides along walls, leans on barrels and tips planks. Running,
// sneaking, jumping, climbing onto ledges, vaulting on a pole, carrying, sinking,
// being thrown about and getting up again. What it all looks like is rig.js.
//
// The numbers that set the feel are the first lines.

import { has } from './gear.js';
import * as THREE from 'three';
import { RAPIER, GROUPS, GRAVITY, NOBODY } from './physics.js';
import { clamp, damp, turnTo, wrapAngle } from './util.js';
import { strideOf } from './rig.js';

const RUN = 6.3, WALK = 3.1, SNEAK = 1.8, JUMP = 7.1, GRAV = 21, VAULT = 9.8, VAULT_UP = 8.7, COYOTE = 0.12, BUFFER = 0.14;
// he gets going in a quarter of a second, stops in less than a metre and turns on the spot:
// weight in the first two, and none in the last, or he would not do as he is told
const GO = 27, STOP = 34, TURN = 42;
const R = 0.30, HALF = 0.56, MID = R + HALF;             // the capsule: 1.72 m tall, its middle 0.86 up
const KG = 80;                                            // and what he weighs, on anything he stands on

export function createPlayer({ G, physics, land, rig }) {
  const { world } = physics;
  const body = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased()), col = world.createCollider(RAPIER.ColliderDesc.capsule(HALF, R).setCollisionGroups(GROUPS.PLAYER).setSolverGroups(GROUPS.PLAYER).setFriction(0), body);
  physics.owner.set(col.handle, { kind: 'player', surface: 'flesh' });
  const cc = world.createCharacterController(0.02); cc.setUp({ x: 0, y: 1, z: 0 }); cc.enableAutostep(0.55, 0.15, true); cc.enableSnapToGround(0.35); cc.setMaxSlopeClimbAngle(0.98); cc.setMinSlopeSlideAngle(1.05); cc.setSlideEnabled(true); cc.setApplyImpulsesToDynamicBodies(false);
  const under = new Set(), mv = { x: 0, y: 0, z: 0 }, vel = new THREE.Vector3(), tmp = new THREE.Vector3();

  const P = {
    x: 0, y: 0, z: 0, px: 0, py: 0, pz: 0, vel, yaw: 0, moveYaw: 0, speed: 0, alive: true, cause: '', god: false, hp: 100, hurtT: 9, cloaked: false,
    ground: true, onSand: false, onThing: null, surface: 'sand', air: 0, jumpT: 9, fallY: 0, phase: 0, pphase: 0, skid: 0, sneaking: false, aim: 0, gun: false, held: null, lost: 0, shoving: 0, shoveAt: new THREE.Vector3(), mantle: null, sink: 0, sag: 0, vaulting: 0, down: 0, lookPitch: 0, body, radius: R, stepK: 0, spring: 0, ride: null,
    place(x, y, z, yaw = 0) { if (rig.ragged) rig.rise(); this.x = this.px = x; this.y = this.py = y; this.z = this.pz = z; this.yaw = yaw; vel.set(0, 0, 0); this.alive = true; this.cause = ''; this.hp = 100; this.sink = 0; this.mantle = null; this.vaulting = 0; this.down = 0; this.speed = 0; this.aim = 0; this.ground = true; this.air = 0; this.fallY = y; this.ride = null; this.skid = 0; this.takenBy = null; rig.settle(x, y, z, yaw); body.setTranslation({ x, y: y + MID, z }, true); body.setNextKinematicTranslation({ x, y: y + MID, z }); rig.show(true); if (this.held) this.let(); },
    feet: (o) => o.set(P.x, P.y, P.z), eye(o, a = 1) { return o.set(P.px + (P.x - P.px) * a, P.py + (P.y - P.py) * a + P.sag + 1.62 - 0.55 * rig.st.crouch * 0.8 - P.sink * 0.9 + P.spring, P.pz + (P.z - P.pz) * a); },

    // ── harm ──
    hurt(n, kx = 0, ky = 0, kz = 0, why = 'hit') { if (!this.alive || this.god && n < 1e3) { if (this.alive && ky > 3) this.knock(kx, ky, kz, 0); return; } if (n < 1e3 && has('coat')) n *= 0.5; this.hp -= n; this.hurtT = 0; if (n > 1 && !rig.ragged) rig.act('hit', { k: clamp(0.5 + n / 30, 0.6, 1) }); G.hurtFlash(n); G.sfx.hurt(); if (this.hp <= 0) { this.die(why, { x: kx, y: ky, z: kz }); return; } if (Math.hypot(kx, ky, kz) > 4.5) this.knock(kx, ky, kz, 0); },
    /** off your feet: the body goes to the physics for a moment */
    knock(kx, ky, kz, n = 0) { if (!this.alive || this.down > 0 || this.ride) return; if (n) { this.hurt(n); if (!this.alive) return; } this.let(); this.mantle = null; this.vaulting = 0; this.down = 0.01; rig.drop({ x: vel.x * 0.5 + kx, y: ky, z: vel.z * 0.5 + kz }, 7); col.setEnabled(false); },
    die(why, v = { x: 0, y: 2, z: 0 }) { if (!this.alive || (this.god && why !== 'fall')) return; this.alive = false; this.cause = why; this.let(); this.mantle = null; if (!rig.ragged && why !== 'sand' && why !== 'worm') rig.drop({ x: vel.x + v.x, y: vel.y + v.y, z: vel.z + v.z }, 9); col.setEnabled(false); G.onDeath(why); },
    /** it has you */
    taken(w) { if (this.god || !this.alive) return; this.let(); if (rig.ragged) rig.rise(); this.takenBy = w; this.alive = false; this.cause = 'worm'; col.setEnabled(false); G.sfx.gulp(0); G.onDeath('worm', w); },

    // ── hands ──
    pick(T) { if (this.held || !T || T.gone) return; this.held = T; T.held = true; T.body.setBodyType(RAPIER.RigidBodyType.KinematicPositionBased, true); T.group(GROUPS.GHOST); T.awake = true; G.sfx.grab(T.surface); if (T.onPick) T.onPick(T); },
    /** let go of it, with a velocity */
    let(v = null, spin = 0) { const T = this.held; if (!T) return null; this.held = null; T.held = false; if (T.gone) return null; T.body.setBodyType(RAPIER.RigidBodyType.Dynamic, true); T.group(GROUPS.PROP); T.body.setLinvel(v || { x: vel.x * 0.6, y: 0.5, z: vel.z * 0.6 }, true); T.body.setAngvel({ x: spin * Math.cos(this.yaw), y: 0, z: -spin * Math.sin(this.yaw) }, true); T.v = { ...(v || { x: 0, y: 0, z: 0 }) }; T.hush = 0.1; T.awake = true; T.thrown = v ? 2 : 0; return T; },
    /** where the thing in his arms is */
    carryPose(o, q) {
      const T = this.held, c = T.carry || {}, s = Math.sin(this.yaw), k = Math.cos(this.yaw), f = c.mode === 'long' ? 0.35 : c.mode === 'pole' ? 0.55 : 0.36 + T.r * 0.72, up = (c.mode === 'long' ? 1.42 : c.mode === 'pole' ? 0.98 : 1.12) - 0.38 * rig.st.crouch - this.sink * 0.9, side = c.mode === 'long' ? 0.30 : c.mode === 'pole' ? 0.16 : 0;
      o.set(this.x + s * f - k * side, this.y + up, this.z + k * f + s * side);
      q.setFromAxisAngle(Y, this.yaw); if (c.mode === 'pole') q.multiply(q2.setFromAxisAngle(X, Math.PI / 2 - 0.16 - (this.vaulting > 0 ? 0.9 : 0))); else if (c.mode === 'long') q.multiply(q2.setFromAxisAngle(X, -0.05)); return o;
    },

    step(dt, inp) {
      this.px = this.x; this.py = this.y; this.pz = this.z; this.pphase = this.phase; this.jumpT += dt; this.hurtT += dt; this.shoving = Math.max(0, this.shoving - dt); if (this.alive && this.hurtT > 4) this.hp = Math.min(100, this.hp + dt * 22);
      this.spring += (0 - this.spring) * damp(9, dt);
      if (this.takenBy) { const w = this.takenBy; if (w.maw) w.maw(tmp); else w.at(0, tmp); this.x = tmp.x; this.y = tmp.y; this.z = tmp.z; return; }   // rig.js rides its mouth
      if (!this.alive) { if (this.cause === 'sand') { this.sink = Math.min(2.3, this.sink + dt * 0.7); } else if (rig.ragged) { rig.middle(tmp); this.x = tmp.x; this.y = tmp.y - 0.3; this.z = tmp.z; } return; }
      if (this.down > 0) {                       // on the floor, or on the way to it
        this.down += dt; rig.middle(tmp); this.x = tmp.x; this.z = tmp.z; const f = G.world.floor(tmp.x, tmp.y + 0.4, tmp.z), fy = f ? f.y : tmp.y - 0.2; this.y = Math.max(fy, tmp.y - 0.5); this.speed = 0; const v = rig.velocity(), slow = Math.hypot(v.x, v.y, v.z) < 1.4; this.onSand = !!f && !f.solid && tmp.y - fy < 0.8; if (this.onSand && !slow && Math.random() < dt * 8) G.vibe(this.x, this.z, 0.7, 'land');
        if ((this.down > 0.75 && slow) || this.down > 2.6) { this.y = fy + 0.02; const F = rig.facing(); if (F !== null) this.yaw = F; rig.rise(this); col.setEnabled(true); this.down = 0; this.px = this.x; this.py = this.y; this.pz = this.z; vel.set(0, 0, 0); body.setTranslation({ x: this.x, y: this.y + MID, z: this.z }, true); this.fallY = this.y; } return;
      }
      if (this.ride) { this.ride.seat(this, dt); body.setNextKinematicTranslation({ x: this.x, y: this.y + MID, z: this.z }); this.speed = 0; this.ground = true; this.onSand = false; return; }
      if (this.mantle) { const m = this.mantle; m.t += dt / m.len; const k = Math.min(1, m.t), up = Math.min(1, k * 1.6), fw = clamp((k - 0.45) / 0.55, 0, 1); this.x = m.x0 + (m.x1 - m.x0) * fw; this.z = m.z0 + (m.z1 - m.z0) * fw; this.y = m.y0 + (m.y1 - m.y0) * (up * (2 - up)); body.setNextKinematicTranslation({ x: this.x, y: this.y + MID, z: this.z }); if (k >= 1) { this.mantle = null; this.ground = true; vel.set(Math.sin(this.yaw) * 1.5, 0, Math.cos(this.yaw) * 1.5); this.fallY = this.y; } return; }

      // what he wants
      const cy = inp.camYaw, sx = Math.sin(cy), cz = Math.cos(cy); let dx = sx * inp.my - cz * inp.mx, dz = cz * inp.my + sx * inp.mx, mag = Math.min(1, Math.hypot(inp.mx, inp.my)); if (mag > 0.01) { const L = Math.hypot(dx, dz); dx /= L; dz /= L; }
      const quick = this.ground && this.onSand ? land.quickAt(this.x, this.z) : 0, heavy = this.held ? clamp(1 - this.held.mass / 130, 0.72, 1) : 1; this.sneaking = !!inp.sneak && this.ground;
      let want = mag < 0.06 ? 0 : this.sneaking ? SNEAK * (has('soles') ? 1.75 : 1) * Math.min(1, mag * 1.4) : mag < 0.62 ? WALK * mag / 0.62 : RUN * heavy; if (this.aim > 0.3 || (this.gun && inp.aim)) want = Math.min(want, WALK);
      if (quick > 0.5) { want *= 0.30; this.sink += dt * (mag > 0.1 ? (this.sneaking ? 0.06 : 0.28) : 0.11); if (inp.jump) { this.sink = Math.max(0, this.sink - 0.10); G.sfx.step('quick', 1); G.vibe(this.x, this.z, 0.5, 'step'); } if (this.sink > 1.25) { this.sink = 1.25; if (!this.god) { this.cause = 'sand'; this.alive = false; col.setEnabled(false); G.sfx.gulp(0); G.onDeath('sand'); return; } } } else this.sink = Math.max(0, this.sink - dt * 1.3);
      const hv = Math.hypot(vel.x, vel.z), tx = dx * want, tz = dz * want;
      if (this.ground) {       // along his way he has weight, across it he has none
        if (want < 0.01) { const m = Math.min(hv, STOP * dt); if (hv > 1e-5) { vel.x -= vel.x / hv * m; vel.z -= vel.z / hv * m; } }
        else { const al = vel.x * dx + vel.z * dz, ax = vel.x - dx * al, az = vel.z - dz * al, side = Math.hypot(ax, az), k = side > 1e-5 ? Math.max(0, 1 - TURN * dt / side) : 0, to = want - al, m = Math.min(Math.abs(to), (al < 0 ? TURN : to > 0 ? GO : TURN) * dt + (al < want * 0.85 ? this.lost : 0)) * Math.sign(to); vel.x = dx * (al + m) + ax * k; vel.z = dz * (al + m) + az * k; }
      } else if (mag > 0.06) { const acc = this.vaulting > 0 ? 3 : 13, ex = tx - vel.x, ez = tz - vel.z, el = Math.hypot(ex, ez), m = Math.min(el, acc * dt); if (el > 1e-5) { vel.x += ex / el * m; vel.z += ez / el * m; } }
      // letting go at a run, or turning right round: his boots dig in
      const turned = mag > 0.06 && hv > 4 && (vel.x * dx + vel.z * dz) < -0.3 * hv; if (this.ground && ((want < 0.01 && hv > 4.4) || turned)) this.skid = 1; else if (this.skid > 0 && (hv < 0.6 || !this.ground || (want > 0.01 && !turned))) this.skid = 0;
      if (this.skid > 0 && hv > 0.8) { const ux = vel.x / hv, uz = vel.z / hv; if (this.onSand) { this.spray_ = (this.spray_ || 0) + dt; if (this.spray_ > 0.028) { this.spray_ = 0; const sd = Math.random() < 0.5 ? 0.13 : -0.13, bx = this.x + ux * 0.35 + uz * sd, bz = this.z + uz * 0.35 - ux * sd; G.fx.spray(bx, this.y, bz, ux * hv * 0.28, uz * hv * 0.28, 5, 0.75); G.prints.dent(bx, bz, 0.13, 0.45); } } if (!this.slid) { this.slid = true; G.sfx.step(this.surface, 1); if (this.onSand) { G.sfx.cloth?.(0.6); G.fx.dust(this.x + ux * 0.4, this.y, this.z + uz * 0.4, 5, 0.9); } } } else this.slid = false;
      if (mag > 0.06) this.moveYaw = Math.atan2(dx, dz); const face = inp.face !== undefined ? inp.face : this.aim > 0.3 || this.gun ? cy : mag > 0.06 ? this.moveYaw : null; if (face !== null) this.yaw = turnTo(this.yaw, face, damp(inp.face !== undefined ? 40 : this.aim > 0.3 || this.gun ? 18 : 12, dt));

      // jump, vault, climb
      if (inp.jump) this.jumpT = 0; const can = (this.ground || this.air < COYOTE) && quick < 0.5;
      if (this.jumpT < BUFFER && !this.vaulting) {
        const ledge = this.ledge(dx || Math.sin(this.yaw), dz || Math.cos(this.yaw), mag); if (ledge && !(this.held && this.held.carry.mode)) { this.jumpT = 9; this.climb(ledge); return; }
        if (can) { this.jumpT = 9; const pole = this.held && this.held.def && this.held.def.vault; if (pole && hv > 3.2) { vel.x = Math.sin(this.moveYaw) * VAULT; vel.z = Math.cos(this.moveYaw) * VAULT; vel.y = VAULT_UP; this.vaulting = 0.01; G.sfx.vault(); G.vaulted(); if (this.onSand) G.vibe(this.x, this.z, 0.8, 'step'); } else { vel.y = JUMP * (this.held && this.held.mass > 10 ? 0.86 : 1); G.sfx.jump(); const T = this.onThing; if (T && !T.gone && T.body.isDynamic()) { T.push(0, -KG * vel.y * 0.5, 0, { x: this.x, y: this.y, z: this.z }); G.flex.kick(3); } } this.ground = false; this.air = COYOTE; this.fallY = this.y; if (this.onSand) { G.fx.dust(this.x, this.y, this.z, 5, 0.9); G.prints.dent(this.x, this.z, 0.2, 0.5); } }
      } else if (!this.ground && vel.y < 3 && mag > 0.4 && !this.vaulting) { const l = this.ledge(dx, dz, 1); if (l && l.y - this.y > 0.35 && !(this.held && this.held.carry.mode)) { this.climb(l); return; } }

      // walking into something knee-high, he just steps up
      // a dead one across the road is not a wall. It is round, and a man slides off it: once he has, he hops, and is over
      const blocked = this.ground && want > 1.5 && this.speed < want * 0.35; this.flesh = Math.max(0, (this.flesh || 0) - dt); this.wedge = clamp((this.wedge || 0) + (blocked && this.flesh > 0 ? dt : -0.25 * dt), 0, 1); if (blocked && this.wedge > 0.32) { this.wedge = 0; this.jumpT = 0; this.shove = -0.5; }
      // walking into a ladder is asking to go up it
      if (blocked && !(this.held && this.held.carry.mode)) { const w = physics.cast(this.x, this.y + 1.15, this.z, dx, 0, dz, R + 0.42, GROUPS.R_SOLID, skip); if (w && w.who.ladder) { const l = this.ledge(dx, dz, 1); if (l) { this.climb(l); return; } } }
      if (blocked) { this.shove = (this.shove || 0) + dt; if (this.shove > 0.14) { this.shove = 0; const l = this.ledge(dx, dz, 1, true, quick > 0.3); if (l && l.up < 1.3 && !(this.held && this.held.carry.mode === 'long')) { this.climb(l); return; } } } else this.shove = 0;
      vel.y -= GRAV * dt; if (this.ground && vel.y < 0) vel.y = Math.max(vel.y, -0.8);      // just enough to lean on the ground: more, and every hill pushes him back down it
      vel.y = Math.max(vel.y, -34); if (this.vaulting) this.vaulting += dt;
      const hill = this.ground ? this.hill || 1 : 1; mv.x = vel.x * dt * hill; mv.y = vel.y * dt; mv.z = vel.z * dt * hill; if (vel.y > 0) cc.disableSnapToGround(); else cc.enableSnapToGround(this.ground ? 0.35 : 0.02);
      cc.computeColliderMovement(col, mv, undefined, GROUPS.PLAYER, undefined); const got = cc.computedMovement(), was = this.ground, vy0 = vel.y; for (let i = cc.numComputedCollisions() - 1; i >= 0; i--) { const h = cc.computedCollision(i), w = h && h.collider && physics.owner.get(h.collider.handle), T = w && w.thing; if (w && w.kind === 'worm') this.flesh = 0.2; if (T && T.calm && T !== this.onThing) physics.rouse(T); if (T && !T.held && T.body.isDynamic()) this.lean(T, h, dt); } this.ground = cc.computedGrounded() && vel.y < 2;       // brushing a stair on the way up is not landing: the jump would end there
      this.x += got.x; this.y += got.y; this.z += got.z; if (!this.ground && got.y > mv.y + 0.01 && vel.y < 0) { this.stuck = (this.stuck || 0) + dt; if (this.stuck > 0.25) this.ground = true; } else this.stuck = 0; if (vel.y > 0 && got.y < mv.y * 0.5) vel.y = 0;
      const rx = got.x / dt, rz = got.z / dt, h0 = Math.hypot(vel.x, vel.z), h1 = Math.hypot(rx, rz), slope = this.ground && h1 > h0 * 0.7 && rx * vel.x + rz * vel.z > 0.995 * h0 * h1;      // straight on, only less of it: that is a hill and not a wall, and he leans into it
      this.lost = !slope && this.ground && h1 > h0 * 0.55 ? (h0 - h1) * 0.35 : 0; /* what a slope takes off him he gets back while he is getting going */ if (!slope) { vel.x += (rx - vel.x) * 0.35; vel.z += (rz - vel.z) * 0.35; } this.speed = Math.hypot(rx, rz); { const r = slope && h0 > 0.5 ? clamp(h1 / (h0 * hill), 0.75, 1) : 1; this.hill = (this.hill || 1) + (1 + 0.9 * (1 / r - 1) - (this.hill || 1)) * 0.25; }      // up a dune he works harder, he does not wade
      // the controller can catch on a lip a few centimetres high: lift him over it
      if (this.ground && want > 1 && this.speed < want * 0.45) { const ax = this.x + dx * (R + 0.10), az = this.z + dz * (R + 0.10), t = physics.cast(ax, this.y + 1.05, az, 0, -1, 0, 1.2, GROUPS.R_SOLID, skip); if (t && t.ny > 0.45 && t.y - this.y > 0.015 && t.y - this.y < 0.62) { this.y += Math.min(t.y - this.y + 0.03, dt * 5.5); this.x += dx * dt * 1.6; this.z += dz * dt * 1.6; } }
      if (want > 0.5 && this.speed < want * 0.3 && vel.y <= 0.5) { this.held_ = (this.held_ || 0) + dt; if (this.held_ > 0.18 && this.unstick(dx, dz, want)) return; } else if (this.speed > 0.8) this.held_ = 0;
      if (this.wade > 0) this.wading(dx, dz, want, dt);
      // quicksand has no floor for the controller to find: its surface holds him, for a while
      if (land.quickAt(this.x, this.z) > 0.02) { const s = land.height(this.x, this.z); if (this.y < s) { this.y = s; if (vel.y < 0) { this.ground = true; } } }
      // a beam no wider than his boots: walking along it, or about to, he keeps his feet over the middle of it
      if (this.ground && mag > 0.1) this.beam(dx, dz, dt); else this.onBeam = null;
      const lim = G.world.limit; if (lim) { this.x = clamp(this.x, lim.x0, lim.x1); this.z = clamp(this.z, lim.z0, lim.z1); }
      body.setNextKinematicTranslation({ x: this.x, y: this.y + MID, z: this.z }); if (this.y < (lim && lim.pit !== undefined ? lim.pit : -30)) { this.god = false; this.die('fall'); return; }

      // what is under him
      const f = physics.cast(this.x, this.y + 0.5, this.z, 0, -1, 0, 1.3, GROUPS.R_SOLID, skip); this.onThing = null;
      if (this.ground) { const w = f ? f.who : null, sand = !w || w.kind === 'ground' ? land.rockAt(this.x, this.z) < 0.5 : false; this.onSand = sand; this.surface = quick > 0.5 ? 'quick' : sand ? 'sand' : w && w.kind !== 'ground' ? w.surface : 'rock'; if (w && w.thing) { this.onThing = w.thing; if (w.thing.body.isDynamic()) w.thing.push(0, -KG * (GRAVITY * dt + (was ? 0 : clamp(-vy0, 0, 9) * 0.4)), 0, { x: this.x, y: f.y, z: this.z }); } }
      else this.onSand = false;
      if (this.ground) { if (!was) { const drop = Math.max(0, -vy0); this.vaulting = 0; if (drop > 5.5) { const k = clamp(drop / 16, 0.2, 1); rig.st.land = k; const far = this.top - this.y > 3; this.spring = -0.28 * k; G.sfx.land(this.surface, k); if (this.onSand) { G.fx.dust(this.x, this.y, this.z, far ? 22 : 10, far ? 1.9 : 1.3); G.prints.dent(this.x, this.z, far ? 0.5 : 0.34, 0.8); if (far) for (let i = 0; i < 6; i++) G.fx.spray(this.x, this.y, this.z, Math.cos(i * 1.05) * 1.6, Math.sin(i * 1.05) * 1.6, 3, 0.9); } G.vibe(this.x, this.z, this.onSand ? 0.9 + k * 1.4 : 0.15, 'land'); if (drop > 19) this.hurt((drop - 19) * 9, 0, 0, 0, 'fall'); } vel.y = 0; } this.air = 0; this.fallY = this.top = this.y; } else { this.air += dt; this.top = Math.max(this.top ?? this.y, this.y); }

      // footsteps: what they hear
      const stride = strideOf(this.speed, this.sneaking), before = Math.floor(this.phase); if (this.ground) this.phase += this.speed * dt / stride;
      if (this.ground && Math.floor(this.phase) !== before && this.speed > 0.35) {
        const run = this.speed > 3.6, s = this.surface === 'sand' ? (this.sneaking ? G.level.creep ?? 0.12 : run ? 1 : 0.42) : this.surface === 'quick' ? 0.55 : run ? 0.09 : 0.02, side = before & 1 ? 0.12 : -0.12, bx = this.x + Math.cos(this.moveYaw) * side, bz = this.z - Math.sin(this.moveYaw) * side;
        G.vibe(this.x, this.z, s * (this.held && this.held.mass > 15 ? 1.15 : 1), 'step'); G.sfx.step(this.surface, run ? 1 : this.sneaking ? 0.35 : 0.6); if (this.onSand && quick < 0.5) { G.prints.boot(bx, bz, this.moveYaw, run ? 0.95 : 0.7); if (run) { G.fx.dust(bx, this.y, bz, 2, 0.7); G.fx.spray(bx, this.y, bz, -Math.sin(this.moveYaw), -Math.cos(this.moveYaw), 3, 0.7); } }
      }
      this.tread(); if (this.held) this.hold();
    },
    /** what is under his boots feels his weight (above) and nothing else: the capsule is moved by hand and would shove it about like a bulldozer */
    tread() { for (const T of under) if (T !== this.onThing && T !== this.onBeam) { under.delete(T); if (!T.gone && !(T.def && T.def.turns === 'long')) for (const c of T.colliders) c.setSolverGroups(0xffffffff); } for (const T of [this.onThing, this.onBeam]) if (T && !T.gone && !under.has(T)) { under.add(T); for (const c of T.colliders) c.setSolverGroups(NOBODY); } },
    /** walking into something moves it, as far as its weight lets it. Only sideways: what he does to a thing he
        stands on is his weight and nothing else (Rapier's own version of this stamps on it, and he weighs a quarter of a ton) */
    lean(T, h, dt) {
      const n = h.normal1, r = h.translationDeltaRemaining, at = h.witness1, d = T.def; if (!n || Math.abs(n.y) > 0.6 || T === this.onThing || T === this.onBeam || (d && T.p.y + (d.box ? Math.min(...d.box) : T.h || 0.3) - this.y < (d.turns === 'long' ? 0.75 : 0.45))) return; /* what lies flat he steps onto */ const s = r.x * n.x + r.z * n.z < 0 ? -1 : 1, dx = n.x * s, dz = n.z * s, v = T.body.linvel(), w = T.body.angvel(), ox = at.x - T.p.x, oy = at.y - T.p.y, oz = at.z - T.p.z;
      const dv = (r.x * dx + r.z * dz) / dt - ((v.x + w.y * oz - w.z * oy) * dx + (v.z + w.x * oy - w.y * ox) * dz); if (T.mass > 14 && dx * vel.x + dz * vel.z > 0.2) { this.shoving = 0.16; this.shoveAt.set(at.x, this.y + clamp(T.p.y + (T.h || 0.5) * 0.3 - this.y, 0.55, 1.2), at.z); } if (dv > 0) { const J = dv * T.mass * KG / (T.mass + KG); T.push(dx * J, 0, dz * J, { x: at.x, y: at.y, z: at.z }); }
    },
    hold() { const T = this.held; this.carryPose(tmp, q1); if (T.gone) { this.held = null; return; } T.body.setNextKinematicTranslation(tmp); T.body.setNextKinematicRotation(q1); T.v.x = vel.x; T.v.y = vel.y; T.v.z = vel.z; },
    /** the controller gives up in two places it should not: in the crease of a hole left in the sand, and wedged in under a rock the sand was dug away from */
    unstick(dx, dz, want) {
      const t = physics.cast(this.x, this.y + 2.2, this.z, 0, -1, 0, 2.3, GROUPS.R_SOLID, skip); if (t && t.who.kind === 'stone' && t.y > this.y + 0.06 && t.ny > 0.4) { this.held_ = 0; this.climb({ x: this.x + dx * 0.1, y: t.y + 0.02, z: this.z + dz * 0.1, up: t.y - this.y }); return true; }
      if (land.rockAt(this.x, this.z) < 0.5 && this.y - land.height(this.x, this.z) < 0.7) this.wade = 0.35; void want; return false;
    },
    /** up the side of a hole on hands and knees: straight over the sand, whatever the controller thinks of it */
    wading(dx, dz, want, dt) {
      this.wade -= dt; if (want < 0.5) return; const o = physics.cast(this.x, this.y + 0.75, this.z, dx, 0, dz, R + 0.2, GROUPS.R_SOLID, skip); if (o && o.who.kind !== 'ground') { this.wade = 0; return; }
      const v = Math.min(want, 2.6), nx = this.x + dx * v * dt, nz = this.z + dz * v * dt, t = physics.cast(nx, this.y + 1.4, nz, 0, -1, 0, 2.4, GROUPS.R_SOLID, skip); if (!t || t.who.kind !== 'ground' || t.y - this.y > 0.5 || t.ny < 0.3) return;
      this.x = nx; this.z = nz; this.y = t.y + R * (1 / t.ny - 1) + 0.03; this.ground = true; vel.y = 0; this.speed = v;
    },
    beam(dx, dz, dt) {
      let b = null, bs = 0.75, bx = 0, bz = 0, by = 0; for (const T of physics.things) { const d = T.def; if (T.gone || T.float || !d || !(d.half >= 2) || !d.box || d.box[0] > 0.35 || Math.abs(T.p.x - this.x) > 5 || Math.abs(T.p.z - this.z) > 5) continue; q1.set(T.q.x, T.q.y, T.q.z, T.q.w); tmp.set(0, 0, 1).applyQuaternion(q1); const h = Math.hypot(tmp.x, tmp.z); if (h < 0.8) continue; const ax = tmp.x / h, az = tmp.z / h, along = dx * ax + dz * az; if (Math.abs(along) < 0.7) continue; const ox = this.x - T.p.x, oz = this.z - T.p.z, u = ox * ax + oz * az, s = ox * az - oz * ax, y = T.p.y + tmp.y * u / h; if (Math.abs(u) > d.half + 0.5 || u * Math.sign(along) > d.half - 0.05 || Math.abs(y - this.y) > 0.45 || Math.abs(s) >= Math.abs(bs)) continue; b = T; bs = s; bx = ax; bz = az; by = y + d.box[1]; }
      this.onBeam = b; if (!b) return; const c = clamp(bs, -0.35, 0.35) * damp(10, dt); this.x -= bz * c; this.z += bx * c; const up = by - this.y; if (up > 0.02 && up < 0.5 && Math.abs(bs) < 0.74) this.y += Math.min(up + 0.02, dt * 5);
    },
    /** something he could pull himself onto, straight ahead */
    ledge(dx, dz, mag, low = false, mud = false) {
      if (!mag) return null;
      if (mud) { const ax = this.x + dx * (R + 0.34), az = this.z + dz * (R + 0.34), t = physics.cast(ax, this.y + 0.95, az, 0, -1, 0, 1.15, GROUPS.R_SOLID, skip); if (t && t.who.thing && t.ny > 0.6) return { x: ax, y: t.y + 0.02, z: az, up: Math.max(0.05, t.y - this.y) }; }      // out of the mud onto whatever floats there
      for (const h of mud ? [0.05, 0.13, 0.22, 0.45, 0.8] : low ? [0.22, 0.45, 0.8] : [0.55, 1.15, 1.75]) { const w = physics.cast(this.x, this.y + h, this.z, dx, 0, dz, R + 0.42, GROUPS.R_SOLID, skip); if (!w || Math.abs(w.ny) > (low ? 0.9 : 0.65)) continue; if (w.who.thing && w.who.thing.body.isDynamic() && w.who.thing.mass < 20) continue;
        const ax = w.x + dx * 0.30, az = w.z + dz * 0.30, t = physics.cast(ax, this.y + 2.75, az, 0, -1, 0, 2.6, GROUPS.R_SOLID, skip); if (!t || t.t < 0.05 || t.ny < 0.6) continue; const up = t.y - this.y; if (up < (mud ? 0.02 : low ? 0.16 : 0.45) || up > 2.32) continue;
        if (physics.cast(ax, t.y + 0.1, az, 0, 1, 0, 1.55, GROUPS.R_SOLID, skip)) continue; return { x: ax + dx * 0.05, y: t.y + 0.02, z: az + dz * 0.05, up }; } return null; },
    climb(l) { this.mantle = { t: 0, len: l.up < 0.6 ? 0.16 : 0.20 + l.up * 0.13, x0: this.x, y0: this.y, z0: this.z, x1: l.x, y1: l.y, z1: l.z }; vel.set(0, 0, 0); this.yaw = Math.atan2(l.x - this.x, l.z - this.z); this.vaulting = 0; this.ground = false; if (l.up > 0.6) G.sfx.climb(); if (this.onSand) G.vibe(this.x, this.z, 0.3, 'step'); },
    dispose() { physics.owner.delete(col.handle); world.removeRigidBody(body); world.removeCharacterController(cc); },
  };
  // nothing he is carrying, by hand or by skyhook, is something to stand on
  const skip = { has: (T) => T === P.held || T.float };
  const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0);
  void wrapAngle; return P;
}
