// worm.js — the dredgers. They are blind and they listen: every footfall,
// thump and blast arrives as a vibration with a place and a strength, and the
// loudest recent one is where they go. Under the sand you see only the mound
// and the wake; they come up to take what made the noise.

import * as THREE from 'three';

// v3: a Dune-sized worm. SIZE scales the model and the arc it breaches along together.
const SIZE = 1.85, N_SEG = 12, ARC_LEN = 16 * SIZE, ARC_SPAN = 9.5 * SIZE, ARC_H = 6.2 * SIZE;
const TELL = 0.85;                       // seconds the ground swells before it comes up: the time you have to stop or swerve
const UP = new THREE.Vector3(0, 1, 0);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export function createWorm({ scene, assets, sand, world, fx, index, home, route }) {
  const { bedrock: BEDROCK, bounds: BOUNDS } = route;
  // ── the body: head (with its collars), nine segments, a tail ──
  const src = assets.worm;
  const body = new THREE.Group(); body.name = 'dredger' + index; body.visible = false;
  scene.add(body);
  const head = new THREE.Group();
  const copy = (n) => { const m = src.getObjectByName(n).clone(); m.castShadow = true; return m; };
  for (const n of ['head', 'maw', 'teeth']) head.add(copy(n));
  // three jaws hinged on the collar: they open like a flower as it comes up, and shut as it dives
  const jaws = [90, 210, 330].map((a, i) => { const j = copy('jaw_' + i); const r = a * Math.PI / 180; j.userData.axis = new THREE.Vector3(-Math.sin(r), 0, -Math.cos(r)); head.add(j); return j; });
  head.scale.setScalar(SIZE);
  const ringA = copy('ring_a'), ringB = copy('ring_b');
  head.add(ringA, ringB);
  const chain = [{ o: head, off: 2.42 * SIZE }];
  for (let i = 0; i < N_SEG; i++) { const s = copy('seg'); s.position.set(0, 0, 0); s.scale.setScalar(SIZE * (1 - 0.028 * i)); chain.push({ o: s, off: (3.5 + 1.25 * i) * SIZE }); }
  const tail = copy('tail'); tail.position.set(0, 0, 0); tail.scale.setScalar(0.72 * SIZE);
  chain.push({ o: tail, off: (3.5 + 1.25 * N_SEG + 0.1) * SIZE });
  for (const c of chain) body.add(c.o);

  const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), g = {};
  const W = {
    index, x: home.x, z: home.z, dir: Math.random() * 6.28, speed: 0, state: 'patrol', t: 0, hp: 3,
    alert: 0, ix: home.x, iz: home.z, iS: 0, iAge: 99, iKind: '',          // interest: where the noise was
    wpx: home.x, wpz: home.z, amp: 0, travelled: 0, wakeT: 0,
    E: new THREE.Vector3(), Ed: new THREE.Vector3(1, 0, 0), sTip: 0, took: false, showOnly: false, fleeT: 0, sinceLunge: 9,
    get dead() { return this.state === 'dead' || this.state === 'dying'; },
    /** it is after the player, not after a machine or a blast */
    get onYou() { return (this.iKind === 'step' || this.iKind === 'land') && this.hunting && !this.showOnly; },
    dispose() { scene.remove(body); },
    get hunting() { return this.state === 'hunt' || this.state === 'lunge' || this.state === 'breach'; },

    /** a vibration at (x, z): strength s (a running step is 1, dynamite 6) */
    hear(x, z, s, kind) {
      if (this.dead) return;
      const d = Math.hypot(x - this.x, z - this.z);
      const p = s * clamp(1 - d / Math.min(280, 40 + 70 * s), 0, 1);
      if (p <= 0.004) return;
      if (this.state === 'flee' && kind !== 'blast') return;
      this.alert = Math.min(3, this.alert + p * 0.3);
      // the loudest recent thing holds it: a blast outshouts footsteps for ten seconds or so
      if (p >= this.iS * 0.8) { this.ix = x; this.iz = z; this.iS = p; this.iAge = 0; this.iKind = kind; }
    },

    /** dynamite went off at (x, z): close enough and it is hurt */
    blast(x, z, G, inside = false) {
      if (this.dead) return;
      const d = Math.hypot(x - this.x, z - this.z), near = this.state === 'breach' || this.state === 'lunge' ? Math.hypot(x - this.E.x, z - this.E.z) : d;
      if (!inside && Math.min(d, near) > 6.5) return;
      this.hp -= inside ? 2 : 1;
      G.sfx.shriek(G.listenerDist(this.x, this.z));
      if (this.hp <= 0) { this.kill(G); return; }
      this.state = 'flee'; this.t = 0; this.fleeT = 15; this.alert = 0; this.iS = 0;
      body.visible = false;
      this.wpx = clamp(this.x + (this.x - x) * 8, -44, 44); this.wpz = this.z > (home.z0 + home.z1) / 2 ? home.z0 + 12 : home.z1 - 12;
      G.hud.toast(this.hp === 1 ? 'It is hurt badly. It runs.' : 'That hurt it. It runs.');
    },
    kill(G) {
      this.state = 'dying'; this.t = 0; this.amp = 0; body.visible = true;
      this.E.set(this.x, 0, this.z); this.Ed.set(Math.sin(this.dir), 0, Math.cos(this.dir));
      fx.burst(this.x, sand.height(this.x, this.z), this.z, 2.6); fx.shock(this.x, sand.height(this.x, this.z), this.z, 1.8); G.punch(0.7);
      G.shake(0.8); G.hud.toast('One dredger down.');
      G.stats.kills++;
    },

    startLunge(x, z, G, showOnly = false) {
      this.state = 'lunge'; this.t = 0; this.took = false; this.showOnly = showOnly; this.sinceLunge = 0;
      this.Ed.set(Math.sin(this.dir), 0, Math.cos(this.dir));
      this.E.set(x, sand.height(x, z), z);
      this.x = x; this.z = z; this.speed = 0;
      G.sfx.rumbleUp(G.listenerDist(x, z));
      fx.shock(x, this.E.y, z, 0.7);
      fx.mark(x, this.E.y, z, 5.6 * SIZE, 5.6 * SIZE, 0, 0.6, TELL + 0.6, true);          // the ground darkens where it is coming up
    },

    update(dt, G) {
      const pl = G.player;
      this.t += dt; this.iAge += dt; this.sinceLunge += dt;
      this.alert = Math.max(0, this.alert - dt * 0.22);
      this.iS = Math.max(0, this.iS - dt * 0.35);
      if (this.state === 'dead') { this.layCarcass(1); return; }
      if (this.state === 'dying') { this.layCarcass(Math.min(1, this.t / 1.3)); if (this.t > 1.3) this.state = 'dead'; sand.setBulge(index, this.x, this.z, 2.4, 0); return; }

      // it feels something walking on open sand right above it
      const pd = Math.hypot(pl.x - this.x, pl.z - this.z);
      if (pl.alive && pl.moving && !pl.rock && pl.cover > 1.2 && pd < 5.5 && this.state !== 'flee') {
        this.alert = Math.min(3, this.alert + dt * 1.6);
        this.ix = pl.x; this.iz = pl.z; this.iAge = 0; this.iS = Math.max(this.iS, 0.6); this.iKind = 'step';
      }

      let tx = this.wpx, tz = this.wpz, want = 3.0, turn = 1.3, amp = 0.2;
      switch (this.state) {
        case 'patrol':
          if (Math.hypot(tx - this.x, tz - this.z) < 5 || this.t > 14) {             // it roams, and drifts toward where you are
            const nearMe = pl.z > home.z0 - 50 && pl.z < home.z1 + 50;
            this.wpx = (Math.random() - 0.5) * 84;
            this.wpz = clamp(nearMe ? pl.z + (Math.random() - 0.35) * 110 : home.z0 + Math.random() * (home.z1 - home.z0), home.z0, home.z1); this.t = 0;
          }
          if (this.alert > 1) { this.state = 'hunt'; this.t = 0; G.onHunt(this); } else if (this.alert > 0.35) { this.state = 'curious'; this.t = 0; }
          break;
        case 'curious':
          tx = this.ix; tz = this.iz; want = 5; amp = 0.32;
          if (this.alert > 1) { this.state = 'hunt'; this.t = 0; G.onHunt(this); } else if (this.alert < 0.12 || this.t > 14) { this.state = 'patrol'; this.t = 0; }
          break;
        case 'hunt': {
          tx = this.ix; tz = this.iz; want = 10.4; turn = 2.4; amp = 0.62;
          const d = Math.hypot(tx - this.x, tz - this.z), machine = this.iKind === 'pump';
          if (d < (machine ? 7 : 3.2)) {
            // a machine it cannot eat: it comes up beside it. Anything else, right under it.
            const ax = machine ? this.x : tx, az = machine ? this.z : tz;
            const here = world.ground(ax, az, g);
            const open = !here.rock && here.cover > 1.2;
            const prey = machine || this.iKind === 'step' || this.iKind === 'land' || this.iKind === 'thud';
            if (open && prey && this.iAge < 1.1 && this.sinceLunge > (machine ? 6 : 2.2)) {
              // it comes up where a runner WILL be: keep straight on and it has you. Stop, or swerve.
              const lead = this.iKind === 'step' && pl.alive && pl.moving ? 0.9 * TELL * pl.speed : 0;
              this.startLunge(ax + Math.sin(pl.yaw) * lead, az + Math.cos(pl.yaw) * lead, G, machine);
            } else if (this.iAge > 1.2 || machine) { this.state = 'search'; this.t = 0; }
          } else if (this.iAge > 7) { this.state = 'search'; this.t = 0; }
          break;
        }
        case 'search': {
          const a = this.t * 0.7 + index * 2;
          tx = this.ix + Math.cos(a) * 7; tz = this.iz + Math.sin(a) * 7; want = 4.6; turn = 1.9; amp = 0.42;
          if (this.alert > 1 && this.iAge < 1) { this.state = 'hunt'; this.t = 0; }
          else if (this.t > 3 && this.sinceLunge > 5 && Math.random() < dt * 0.25) {     // it comes up to feel the air
            const here = world.ground(this.x, this.z, g);
            if (!here.rock && here.cover > 1.2 && pd > 5) this.startLunge(this.x, this.z, G, true);
          } else if (this.t > 9 && this.alert < 0.5) { this.state = 'patrol'; this.t = 0; }
          break;
        }
        case 'flee':
          want = 11; turn = 2.5; amp = 0; this.fleeT -= dt;
          if (this.fleeT <= 0) { this.state = 'patrol'; this.t = 0; this.alert = 0; }
          break;
        case 'lunge':
          amp = 0.35 + 0.75 * Math.min(1, this.t / TELL);
          if (Math.random() < dt * 40) fx.dust(this.E.x + (Math.random() - 0.5) * 3, this.E.y, this.E.z + (Math.random() - 0.5) * 3, 1, 1.2);
          fx.column(this.E.x, this.E.y, this.E.z, dt, this.t / TELL);        // the sand lifts off the swell: you can see it from across the valley
          if (this.t >= TELL) {
            this.state = 'breach'; this.t = 0; this.sTip = -1.5; body.visible = true;
            fx.burst(this.E.x, this.E.y, this.E.z, 2.4); fx.shock(this.E.x, this.E.y, this.E.z, 1.6); fx.chunks(this.E.x, this.E.y, this.E.z, this.Ed);
            G.shake(pd < 30 ? 0.9 : 0.3); if (pd < 45) G.punch(pd < 14 ? 1 : 0.5); G.sfx.breach(G.listenerDist(this.E.x, this.E.z));
            G.vibe(this.E.x, this.E.z, 0, 'breach');
            if (!this.showOnly) {
              const safe = pl.rock || pl.cover < 1.2;
              if (pl.alive && !safe && Math.hypot(pl.x - this.E.x, pl.z - this.E.z) < 2.1) { pl.die('worm'); this.took = true; if (!pl.alive) G.killer = this; }
              G.swallow(this);
            }
          }
          sand.setBulge(index, this.E.x, this.E.z, 2.6 * SIZE, amp);
          return;
        case 'breach': {
          this.sTip += dt * 20;
          this.layArc();
          if (this.sTip > 0 && this.sTip < ARC_LEN && Math.random() < dt * 60) { this.arc(this.sTip * Math.random(), tmp); fx.shed(tmp.x, tmp.y, tmp.z); }      // sand pours off its back
          const exit = tmp.copy(this.E).addScaledVector(this.Ed, ARC_SPAN - 1);
          if (this.sTip > ARC_LEN && this.sTip < ARC_LEN + 1.5 && !this._dove) { this._dove = true; const ey = sand.height(exit.x, exit.z); fx.burst(exit.x, ey, exit.z, 1.7); fx.shock(exit.x, ey, exit.z, 1.1); G.shake(0.4); }
          sand.setBulge(index, this.E.x, this.E.z, 2.6, 0.5 * Math.max(0, 1 - this.t));
          if (this.sTip > ARC_LEN + chain[chain.length - 1].off + 3) {
            this._dove = false; body.visible = false;
            this.x = exit.x; this.z = exit.z; this.dir = Math.atan2(this.Ed.x, this.Ed.z);
            this.state = this.took ? 'search' : this.alert > 0.6 ? 'hunt' : 'search'; this.t = 0;
          }
          return;
        }
      }

      // steer: toward the target, round the bedrock, inside the territory (it paces the edge of it)
      tx = clamp(tx, -BOUNDS.x + 3, BOUNDS.x - 3); tz = clamp(tz, home.z0, home.z1);
      let vx = tx - this.x, vz = tz - this.z;
      const L = Math.hypot(vx, vz) || 1; vx /= L; vz /= L;
      for (const b of BEDROCK) {
        const ex = this.x - b.x, ez = this.z - b.z, d = Math.hypot(ex, ez), edge = d - b.r;
        if (edge < 7) { const k = clamp(1 - edge / 7, 0, 1) * 2.2; vx += ex / d * k; vz += ez / d * k; if (edge < 1) { vx += -ez / d; vz += ex / d; } }
      }
      if (this.z < home.z0) vz += 1.5; if (this.z > home.z1) vz -= 1.5;
      if (this.x < -BOUNDS.x + 4) vx += 1.5; if (this.x > BOUNDS.x - 4) vx -= 1.5;
      const wantDir = Math.atan2(vx, vz);
      let dd = ((wantDir - this.dir + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      this.dir += clamp(dd, -turn * dt, turn * dt);
      this.speed += (want - this.speed) * Math.min(1, dt * 2.5);
      const step = this.speed * dt;
      this.x += Math.sin(this.dir) * step; this.z += Math.cos(this.dir) * step;
      this.amp += (amp - this.amp) * Math.min(1, dt * 3);
      sand.setBulge(index, this.x, this.z, 2.4, this.amp);

      // what shows on the surface: a wake of dust, and a furrow behind
      if (this.amp > 0.05) {
        this.wakeT -= dt; this.travelled += step;
        const y = sand.height(this.x, this.z);
        if (this.wakeT <= 0 && this.speed > 2.5) { this.wakeT = this.speed > 7 ? 0.04 : 0.16; fx.wake(this.x, y, this.z, Math.sin(this.dir), Math.cos(this.dir), this.speed / 10.4); }
        if (this.travelled > 1.5) { this.travelled = 0; fx.mark(this.x, y, this.z, 3.4, 3.4, this.dir, 0.2 + 0.25 * this.amp, 7, true); }
      }
    },

    // the body along an arch out of the sand at E and back in ahead of it
    arc(s, out) {
      const q = s / ARC_LEN;
      if (q < 0) return out.copy(this.E).addScaledVector(this.Ed, -1).addScaledVector(UP, q * ARC_LEN);
      if (q > 1) return out.copy(this.E).addScaledVector(this.Ed, ARC_SPAN - 1).addScaledVector(UP, -(q - 1) * ARC_LEN);
      return out.copy(this.E).addScaledVector(this.Ed, q * ARC_SPAN - 1).addScaledVector(UP, ARC_H * Math.sin(Math.PI * q));
    },
    layArc() {
      for (const c of chain) {
        const s = this.sTip - c.off;
        this.arc(s, c.o.position);
        tmp.subVectors(this.arc(s + 0.3, tmp), this.arc(s - 0.3, tmp2)).normalize();
        c.o.quaternion.setFromUnitVectors(UP, tmp);
      }
      ringA.rotation.y += 0.25; ringB.rotation.y -= 0.31;
      // the jaws: agape on the way up, shut over the top and on the way down
      const q = clamp(this.sTip / ARC_LEN, 0, 1), open = Math.sin(Math.min(1, q * 1.7) * Math.PI) * 1.2;
      for (const j of jaws) j.quaternion.setFromAxisAngle(j.userData.axis, open);
    },
    // dead on the surface, half out of the sand
    layCarcass(k) {
      for (const c of chain) {
        const s = 6 - c.off;
        const x = this.E.x + this.Ed.x * s, z = this.E.z + this.Ed.z * s;
        c.o.position.set(x, sand.height(x, z) - 2.6 + 3.05 * k * (2 - k) - 0.03 * c.off, z);
        tmp.copy(this.Ed); tmp.y = 0.06;
        c.o.quaternion.setFromUnitVectors(UP, tmp.normalize());
      }
    },
  };
  return W;
}
