// dynamite.js — the one tool. Hold to aim (an arc and a ring where it lands),
// let go to throw. It lands with a thud the dredgers hear, burns 2.6 s, and
// goes off: a crater, a noise that calls every dredger in the valley, and a
// bad day for anything within a few metres.

import * as THREE from 'three';
import { FIN } from './level.js';

const GRAV = 20, FUSE = 2.6, ANGLE = 0.72, MIN_R = 6, MAX_R = 32;

export function createDynamite({ scene, assets, sand, world, fx }) {
  const proto = new THREE.Group();
  for (const n of ['stick', 'fuse']) { const m = assets.props.getObjectByName(n).clone(); m.position.set(0, 0, 0); m.castShadow = true; proto.add(m); }
  proto.scale.setScalar(2.1);
  const sticks = [];
  const g = {}, v0 = new THREE.Vector3(), p0 = new THREE.Vector3();

  // the aim: a dotted arc and a landing ring
  const NP = 60;
  const arcGeo = new THREE.BufferGeometry();
  arcGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NP * 3), 3));
  const arc = new THREE.Points(arcGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.5, map: fx.softTexture, alphaMap: fx.softTexture, sizeAttenuation: true, transparent: true, opacity: 1, depthWrite: false, depthTest: false, fog: false }));
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.3, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff55ff, transparent: true, opacity: 0.95, depthWrite: false, depthTest: false, fog: false }));
  const ring2 = new THREE.Mesh(new THREE.RingGeometry(4.25, 4.5, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false, fog: false }));
  arc.frustumCulled = ring.frustumCulled = ring2.frustumCulled = false; arc.renderOrder = ring.renderOrder = ring2.renderOrder = 7;
  arc.visible = ring.visible = ring2.visible = false;
  scene.add(arc, ring, ring2);

  const D = {
    range: 16, sticks,
    clampRange() { this.range = Math.max(MIN_R, Math.min(MAX_R, this.range)); },
    launch(player, yaw) {
      const v = Math.sqrt(this.range * GRAV / Math.sin(2 * ANGLE));
      player.hand(p0);
      return v0.set(Math.sin(yaw) * v * Math.cos(ANGLE), v * Math.sin(ANGLE), Math.cos(yaw) * v * Math.cos(ANGLE));
    },
    /** show where a throw would go */
    aim(player, yaw, on) {
      arc.visible = ring.visible = ring2.visible = on;
      if (!on) return;
      this.clampRange(); this.launch(player, yaw);
      const a = arcGeo.attributes.position.array;
      let x = p0.x, y = p0.y, z = p0.z, vy = v0.y, n = 0, lx = x, ly = y, lz = z;
      for (let i = 0; i < 200; i++) {
        const dt = 0.03;
        x += v0.x * dt; z += v0.z * dt; vy -= GRAV * dt; y += vy * dt;
        const gy = world.ground(x, z, g).y;
        if (y <= gy) { lx = x; ly = gy; lz = z; break; }
        if (i % 2 === 0 && n < NP) { a[n * 3] = x; a[n * 3 + 1] = y; a[n * 3 + 2] = z; n++; }
        lx = x; ly = y; lz = z;
      }
      arcGeo.setDrawRange(0, n); arcGeo.attributes.position.needsUpdate = true;
      ring.position.set(lx, ly + 0.12, lz); ring2.position.set(lx, ly + 0.1, lz);
    },
    throw(player, yaw, G) {
      this.clampRange(); this.launch(player, yaw);
      const o = proto.clone(); scene.add(o);
      sticks.push({ o, p: p0.clone(), v: v0.clone(), fuse: FUSE, rest: false, inside: null, sand: false, hiss: 0 });
      G.sfx.toss();
    },
    clear() { for (const s of sticks) scene.remove(s.o); sticks.length = 0; arc.visible = ring.visible = ring2.visible = false; },
    update(dt, G) {
      for (let i = sticks.length - 1; i >= 0; i--) {
        const s = sticks[i];
        s.fuse -= dt;
        if (s.inside) {                                   // swallowed: it goes off in the dark
          if (s.fuse <= 0) { const w = s.inside; G.sfx.boom(G.listenerDist(w.x, w.z), 0.6); fx.burst(w.x, sand.height(w.x, w.z), w.z, 1.4); G.shake(0.5); w.blast(w.x, w.z, G, true); scene.remove(s.o); sticks.splice(i, 1); }
          continue;
        }
        if (!s.rest) {
          s.v.y -= GRAV * dt; s.p.addScaledVector(s.v, dt);
          s.o.rotation.x += dt * 9; s.o.rotation.z += dt * 5;
          const gr = world.ground(s.p.x, s.p.z, g);
          if (s.p.y <= gr.y + 0.08) {
            s.p.y = gr.y + 0.08; s.sand = !gr.rock;
            if (Math.abs(s.v.y) > 5 && gr.rock) { s.v.y *= -0.3; s.v.x *= 0.5; s.v.z *= 0.5; }
            else { s.rest = true; s.o.rotation.set(0, Math.random() * 6, 0); }
            G.sfx.thud(G.listenerDist(s.p.x, s.p.z));
            if (!gr.rock) { fx.dust(s.p.x, s.p.y, s.p.z, 3, 0.6); G.vibe(s.p.x, s.p.z, 1.0, 'thud'); }
          }
        } else if (s.sand) s.p.y = sand.height(s.p.x, s.p.z) + 0.08;
        s.o.position.copy(s.p);
        if (Math.random() < dt * 60) fx.spark(s.p.x, s.p.y + 0.12, s.p.z);
        s.hiss -= dt; if (s.hiss <= 0) { s.hiss = 0.09; if (G.listenerDist(s.p.x, s.p.z) < 25) G.sfx.fuse(); }
        if (s.fuse <= 0) { scene.remove(s.o); sticks.splice(i, 1); this.explode(s.p.x, s.p.y, s.p.z, s.sand, G); }
      }
    },
    explode(x, y, z, onSand, G) {
      const d = G.listenerDist(x, z);
      fx.blast(x, y, z);
      if (onSand) sand.addCrater(x, z, 2.7, 1.15, 45);
      G.sfx.boom(d); G.shake(Math.max(0.15, 1.1 - d / 40));
      G.vibe(x, z, 6, 'blast');
      for (const w of G.worms) w.blast(x, z, G);
      if (Math.hypot(x - FIN.x, z - FIN.z) < 5.5) world.fin.blast(G);
      if (G.player.alive && d < 4.4) G.player.die('blast');
    },
  };
  return D;
}
