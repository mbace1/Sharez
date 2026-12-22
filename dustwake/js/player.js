// player.js — the drifter: a rig assembled from the Sculta parts (each one
// already pivots on its joint), how it moves over sand and rock, and the noise
// it makes doing so. Poses are procedural: a run, a creep, a throw, a sinking.

import * as THREE from 'three';

const RUN = 6.4, SNEAK = 1.9, STEP_UP = 0.62, WALL = 0.95, GRAV = 24, MAX_DYN = 6;
const lerpAngle = (a, b, k) => a + (((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * k;

export function createPlayer({ scene, assets, world, sand, fx }) {
  // ── the rig ──
  const src = assets.player.clone(true);
  const root = new THREE.Group(); root.name = 'player';
  scene.add(root); root.add(src); root.updateMatrixWorld(true);
  const parts = {};
  src.traverse((o) => { if (o.name) parts[o.name] = o; });
  const part = (n) => parts[n];
  const joint = (parent, y) => { const g = new THREE.Group(); g.position.set(0, y, 0); parent.add(g); parent.updateMatrixWorld(true); return g; };
  const hips = joint(root, 0.96), chest = joint(hips, 0.08), neck = joint(chest, 0.48);
  root.updateMatrixWorld(true);
  const hang = (parent, ...names) => names.forEach((n) => parent.attach(part(n)));
  hang(hips, 'pelvis', 'thigh_l', 'thigh_r');
  hang(chest, 'torso', 'belt', 'scarf', 'pack', 'pack_tnt', 'uarm_l', 'uarm_r');
  hang(neck, 'head', 'hat', 'hatband');
  for (const s of ['l', 'r']) { part('uarm_' + s).attach(part('farm_' + s)); part('thigh_' + s).attach(part('shin_' + s)); part('shin_' + s).attach(part('boot_' + s)); }
  root.remove(src);
  root.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = false; } });
  const J = {
    armL: part('uarm_l'), armR: part('uarm_r'), foreL: part('farm_l'), foreR: part('farm_r'),
    thighL: part('thigh_l'), thighR: part('thigh_r'), shinL: part('shin_l'), shinR: part('shin_r'),
  };
  // the stick in the throwing hand
  const held = new THREE.Group();
  for (const n of ['stick', 'fuse']) { const m = assets.props.getObjectByName(n).clone(); m.position.set(0, 0, 0); held.add(m); }
  held.scale.setScalar(1.7); held.position.set(0, -0.33, 0.03); held.rotation.x = Math.PI / 2; held.visible = false;
  J.foreR.add(held);

  const g0 = {}, g1 = {};
  const P = {
    root, x: 0, y: 0, z: 0, vy: 0, yaw: 0, speed: 0, alive: true, cause: '', god: false,
    onGround: true, rock: true, cover: 0, quick: false, sink: 0, dyn: 0, maxDyn: MAX_DYN,
    sneaking: false, moving: false, loud: 0, phase: 0, aim: 0, throwT: 0, idleT: 0, deadT: 0,
    place(x, z, yaw = 0) {
      this.x = x; this.z = z; this.yaw = yaw; this.vy = 0; this.sink = 0; this.speed = 0;
      this.y = world.ground(x, z, g0).y; this.alive = true; this.cause = ''; this.deadT = 0; this.aim = 0;
      root.visible = true; this.pose(0);
    },
    die(cause) { if (!this.alive || this.god) return; this.alive = false; this.cause = cause; this.deadT = 0; this.aim = 0; if (cause === 'worm') root.visible = false; },

    /** move: mx (right +), my (forward +) relative to camYaw; returns nothing, makes noise through G.vibe */
    update(dt, inp, G) {
      const BOUNDS = world.route.bounds;
      if (!this.alive) { this.deadT += dt; if (this.cause === 'sand') this.sink = Math.min(2.2, this.sink + dt * 0.7); this.pose(dt); return; }
      const cy = inp.camYaw, fx_ = Math.sin(cy), fz = Math.cos(cy);
      let dx = fx_ * inp.my - fz * inp.mx, dz = fz * inp.my + fx_ * inp.mx;
      let mag = Math.min(1, Math.hypot(dx, dz));
      if (mag > 0.01) { const L = Math.hypot(dx, dz); dx /= L; dz /= L; }
      const here = world.ground(this.x, this.z, g0);
      this.rock = here.rock; this.cover = here.cover;
      this.quick = !here.rock && here.cover > 0.6 && sand.quick(this.x, this.z) > 0.5;
      this.sneaking = inp.sneak || (mag > 0.01 && mag < 0.6);
      this.moving = mag > 0.12;
      let target = !this.moving ? 0 : this.sneaking ? SNEAK * Math.min(1, mag / 0.55 + (inp.sneak ? 1 : 0)) : RUN;
      if (this.aim > 0.3) target = Math.min(target, SNEAK * 1.3);
      if (this.quick) {
        target *= 0.26;
        this.sink += dt * (this.moving ? (this.sneaking ? 0.085 : 0.3) : 0.13);
        if (this.sink > 1.3) { this.sink = 1.3; this.die('sand'); if (!this.alive) { G.sfx.gulp(); return; } }
      } else this.sink = Math.max(0, this.sink - dt * 1.1);
      this.speed += (target - this.speed) * Math.min(1, dt * (target > this.speed ? 9 : 12));

      if (this.moving && this.speed > 0.05) {
        // climbing a dune face is slow going
        const ahead = world.ground(this.x + dx * 0.8, this.z + dz * 0.8, g1);
        const slope = (ahead.y - here.y) / 0.8;
        const v = this.speed * (ahead.rock ? 1 : Math.max(0.5, 1 - Math.max(0, slope) * 0.9));
        let nx = this.x + dx * v * dt, nz = this.z + dz * v * dt;
        // a step you can take, or a wall you cannot: the wall is felt a little ahead of the feet
        const blocked = (x, z) => world.ground(x + dx * 0.3, z + dz * 0.3, g1).y - this.y > WALL || world.ground(x, z, g1).y - this.y > STEP_UP;
        if (this.onGround && blocked(nx, nz)) {
          if (!blocked(nx, this.z)) nz = this.z; else if (!blocked(this.x, nz)) nx = this.x; else { nx = this.x; nz = this.z; this.speed *= 0.5; }
        }
        for (const c of world.colliders) {
          const ex = nx - c.x, ez = nz - c.z, d = Math.hypot(ex, ez), r = c.r + 0.32;
          if (d < r && d > 1e-4) { nx = c.x + ex / d * r; nz = c.z + ez / d * r; }
        }
        this.x = Math.max(-BOUNDS.x, Math.min(BOUNDS.x, nx)); this.z = Math.max(BOUNDS.z0, Math.min(BOUNDS.z1, nz));
        if (this.aim < 0.3) this.yaw = lerpAngle(this.yaw, Math.atan2(dx, dz), Math.min(1, dt * 11));
      }
      if (this.aim > 0.3) this.yaw = lerpAngle(this.yaw, cy, Math.min(1, dt * 14));

      // feet on the ground, or falling to it
      const g = world.ground(this.x, this.z, g0);
      if (this.y > g.y + 0.06) {
        this.onGround = false; this.vy -= GRAV * dt; this.y += this.vy * dt;
        if (this.y <= g.y) {
          this.y = g.y; this.onGround = true;
          if (this.vy < -7) { fx.dust(this.x, this.y, this.z, 8, 1.1); G.vibe(this.x, this.z, g.rock ? 0.25 : 1.6, 'land'); G.sfx.step(g.rock, 1.6); }
          this.vy = 0;
        }
      } else { this.onGround = true; this.vy = 0; this.y += (g.y - this.y) * Math.min(1, dt * 20); }

      // footfalls: this is what the dredgers hear
      const stride = this.sneaking ? 0.62 : 1.25;
      const before = Math.floor(this.phase);
      this.phase += this.speed * dt / stride;
      if (this.onGround && Math.floor(this.phase) !== before && this.speed > 0.3) {
        const run = !this.sneaking && this.speed > 3;
        const s = g.rock ? (run ? 0.1 : 0.02) : this.quick ? 0.55 : run ? 1 : world.route.creep;
        G.vibe(this.x, this.z, s, 'step');
        G.sfx.step(g.rock, run ? 1 : 0.45);
        if (!g.rock) {
          const side = (before & 1) ? 0.13 : -0.13;
          fx.mark(this.x + Math.cos(this.yaw) * side, this.y, this.z - Math.sin(this.yaw) * side, 0.3, 0.44, this.yaw, 0.5, 9, true);
          if (run) fx.dust(this.x, this.y, this.z, 5, 0.8);
        }
        this.loud = Math.max(this.loud, s);
      }
      this.loud = Math.max(0, this.loud - dt * 1.4);
      this.throwT = Math.max(0, this.throwT - dt);
      this.pose(dt);
    },

    pose(dt) {
      this.idleT += dt;
      const run = Math.min(1, this.speed / RUN), creep = this.sneaking && this.alive ? 1 : 0;
      const amp = this.speed < 0.2 ? 0 : creep ? 0.55 : 0.4 + 0.6 * run;
      const ph = this.phase * Math.PI;
      const s = Math.sin(ph), c = Math.cos(ph);
      const crouch = this._crouch = (this._crouch || 0) + ((creep ? 1 : 0) - (this._crouch || 0)) * Math.min(1, dt * 10);
      root.position.set(this.x, this.y - this.sink, this.z);
      root.rotation.y = this.yaw;
      hips.position.y = 0.96 - 0.17 * crouch + 0.045 * Math.abs(s) * amp + 0.008 * Math.sin(this.idleT * 2);
      hips.rotation.x = 0.1 * crouch;
      chest.rotation.set(0.1 * amp + 0.42 * crouch + 0.02 * Math.sin(this.idleT * 2), 0.2 * s * amp, 0);
      neck.rotation.x = -0.3 * crouch;
      J.thighL.rotation.x = -0.9 * s * amp - 0.55 * crouch; J.thighR.rotation.x = 0.9 * s * amp - 0.55 * crouch;
      J.shinL.rotation.x = (0.3 + 0.85 * Math.max(0, c)) * amp + 0.95 * crouch; J.shinR.rotation.x = (0.3 + 0.85 * Math.max(0, -c)) * amp + 0.95 * crouch;
      let aL = 0.75 * s * amp, aR = -0.75 * s * amp, fL = -(0.35 + 0.5 * amp), fR = -(0.35 + 0.5 * amp), zL = 0.08, zR = -0.08;
      if (this.aim > 0.02 || this.throwT > 0) {                    // wind up, then let go
        const k = this.throwT > 0 ? 1 - this.throwT / 0.28 : 0;
        aR = THREE.MathUtils.lerp(aR, this.throwT > 0 ? -3.3 + 2.5 * k : -3.3, Math.max(this.aim, this.throwT > 0 ? 1 : 0));
        fR = this.throwT > 0 ? -0.9 + 0.8 * k : -1.1;
        chest.rotation.y += this.throwT > 0 ? 0.5 - 0.9 * k : 0.45 * this.aim;
      }
      if (this.quick || this.sink > 0.15) {                         // thrashing in quicksand
        const t = this.idleT * 7;
        aL = -2.5 + 0.35 * Math.sin(t); aR = -2.5 + 0.35 * Math.sin(t + 2); fL = fR = -0.5; zL = 0.5; zR = -0.5;
      }
      if (!this.alive && this.cause === 'blast') { root.rotation.x = -Math.min(1.5, this.deadT * 6); aL = aR = -2.8; }
      else root.rotation.x = 0;
      J.armL.rotation.set(aL, 0, zL); J.armR.rotation.set(aR, 0, zR);
      J.foreL.rotation.x = fL; J.foreR.rotation.x = fR;
      held.visible = this.alive && this.aim > 0.3 && this.dyn > 0;
    },
    /** where a thrown stick leaves the hand */
    hand(out) { return out.set(this.x - Math.cos(this.yaw) * 0.3, this.y + 1.75 - this.sink, this.z + Math.sin(this.yaw) * 0.3); },
  };
  return P;
}
