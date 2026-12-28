// weapons.js — dynamite and the rifle.
//
// A stick is a thing like any other (it bounces, rolls, gets swallowed) with a fuse.
// The rifle is a straight line: it knocks barrels about, opens gas bottles, rings
// bells, cuts chains, and does almost nothing to a dredger unless its mouth is open.

import * as THREE from 'three';
import { RAPIER, GROUPS, GRAVITY } from './physics.js';
import { has } from './gear.js';
import { clamp, rnd } from './util.js';

const FUSE = 2.7, ANGLE = 0.62, MIN = 5, MAX = 30;
export function createWeapons({ G, scene, models, physics, land }) {
  const live = new Set(), v0 = new THREE.Vector3(), p0 = new THREE.Vector3(), t = new THREE.Vector3();
  // the aim: beads along the arc, a ring where it lands, a wider one where it kills
  const NP = 34, bead = new THREE.InstancedMesh(new THREE.SphereGeometry(0.055, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff2d0, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false }), NP), M = new THREE.Matrix4();
  const ringM = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4 }), ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.58, 28).rotateX(-Math.PI / 2), ringM(0xffb03a, 1)), wide = new THREE.Mesh(new THREE.RingGeometry(4.35, 4.5, 56).rotateX(-Math.PI / 2), ringM(0xff5a2a, 0.55));
  bead.frustumCulled = ring.frustumCulled = wide.frustumCulled = false; bead.renderOrder = ring.renderOrder = wide.renderOrder = 15; bead.visible = ring.visible = wide.visible = false; scene.add(bead, ring, wide);

  const W = {
    live, range: 14, sticks: 0, maxSticks: has('belt') ? 8 : 6, ammo: 0, maxAmmo: 8, spare: 0, rifle: false, cool: 0, kick: 0, reload: 0,
    /** where a throw leaves from and how fast, for this much range */
    launch(out, vel, yaw, pitch, fp, thrown) {
      if (G.xr) return G.xr.launch(out, vel, thrown);
      const P = G.player; this.range = clamp(this.range, MIN, MAX);
      if (fp) { const c = G.camera; out.copy(c.position).addScaledVector(t.set(0, 0, -1).applyQuaternion(c.quaternion), 0.35); out.y -= 0.12; const e = Math.sin(pitch) * -1, h = Math.cos(pitch), s = 15.5; vel.set(Math.sin(yaw) * h * s, e * s + 3.6, Math.cos(yaw) * h * s); return vel; }
      out.set(P.x - Math.cos(yaw) * 0.32 + Math.sin(yaw) * 0.2, P.y + 1.75, P.z + Math.sin(yaw) * 0.32 + Math.cos(yaw) * 0.2); const s = Math.sqrt(this.range * GRAVITY / Math.sin(2 * ANGLE)); return vel.set(Math.sin(yaw) * s * Math.cos(ANGLE), s * Math.sin(ANGLE), Math.cos(yaw) * s * Math.cos(ANGLE));
    },
    /** speed for throwing something with weight */
    toss(T, yaw, pitch, fp) { const k = clamp(1.12 - T.mass / 60, 0.42, 1), s = 12.5 * k, up = fp ? Math.sin(-pitch) + 0.28 : 0.52; const h = fp ? Math.cos(pitch) : 0.86; return { x: Math.sin(yaw) * s * h, y: s * up, z: Math.cos(yaw) * s * h }; },
    aim(on, yaw, pitch, fp, T = null) {
      bead.visible = ring.visible = on; wide.visible = on && !T; if (!on) return; if (T) { p0.set(T.p.x, T.p.y, T.p.z); const v = this.toss(T, yaw, pitch, fp); v0.set(v.x, v.y, v.z); } else this.launch(p0, v0, yaw, pitch, fp);
      let x = p0.x, y = p0.y, z = p0.z, vy = v0.y, n = 0, hit = null; const dt = 0.055, L = Math.hypot(v0.x, v0.z);
      for (let i = 0; i < 60; i++) { const nx = x + v0.x * dt, nz = z + v0.z * dt, ny = y + vy * dt - 0.5 * GRAVITY * dt * dt; hit = physics.cast(x, y, z, nx - x, ny - y, nz - z, Math.hypot(nx - x, ny - y, nz - z), GROUPS.R_SOLID, G.player.held); if (hit) break; vy -= GRAVITY * dt; x = nx; y = ny; z = nz; if (n < NP && L * dt * i > 0.9) { const s = 1 + 0.02 * L * dt * i; bead.setMatrixAt(n++, M.makeScale(s, s, s).setPosition(x, y, z)); } if (y < -40) break; }
      bead.count = n; bead.instanceMatrix.needsUpdate = true; ring.visible = !!hit; wide.visible = wide.visible && !!hit; if (hit) { ring.position.set(hit.x, hit.y + 0.05, hit.z); wide.position.set(hit.x, hit.y + 0.07, hit.z); this.mark = hit; }
    },
    throwStick(yaw, pitch, fp) { this.launch(p0, v0, yaw, pitch, fp, true); const T = this.stick(p0, v0, FUSE); G.sfx.toss(); G.player.vel && (T.thrower = 'you'); return T; },
    stick(p, v, fuse) {
      const g = models.whole('tools', 'tnt_stick', 'tnt_fuse'); g.scale.setScalar(1.7); g.traverse((o) => { o.castShadow = true; }); scene.add(g);
      const T = physics.thing({ shapes: [RAPIER.ColliderDesc.capsule(0.10, 0.05).setRotation({ x: 0.7071, y: 0, z: 0, w: 0.7071 })], obj: g, x: p.x, y: p.y, z: p.z, mass: 0.7, friction: 1.1, bounce: 0.22, angDamp: 1.6, linDamp: 0.02, ccd: true, kind: 'thing', surface: 'wood', noise: 0.9, data: { type: 'stick', def: { loud: 0.9 }, r: 0.1, h: 0.05, lit: { fuse } } });
      T.body.setLinvel({ x: v.x, y: v.y, z: v.z }, true); T.v = { x: v.x, y: v.y, z: v.z }; T.body.setAngvel({ x: rnd(9), y: rnd(4), z: rnd(9) }, true); live.add(T); T.onGone = () => live.delete(T); return T;
    },
    /** one shot from the lens */
    fire(cam) {
      if (this.cool > 0 || !this.rifle) return false; if (this.ammo <= 0) { this.cool = 0.35; G.sfx.dry(); if (this.spare > 0) this.load(); return false; } this.ammo--; this.cool = 0.62; this.kick = 1; G.sfx.shot(); G.stats.shots++;
      const d = t.set(0, 0, -1).applyQuaternion(cam.quaternion).clone(), o = cam.position.clone(); if (!G.fp) o.addScaledVector(d, G.camBack); G.muzzle(d); G.vibe(G.player.x, G.player.z, G.player.onSand ? 1.6 : 0.5, 'step');
      const h = physics.cast(o.x, o.y, o.z, d.x, d.y, d.z, 220, GROUPS.R_SHOT, G.player.held); G.tracer(h ? new THREE.Vector3(h.x, h.y, h.z) : o.clone().addScaledVector(d, 160)); for (const q of [...G.tethers.list]) if (q.shootable && G.lineHits(o, d, q)) { q.cut(); G.sfx.ping(0); G.hitMark(false); } if (!h) return true; const w = h.who;
      if (w.kind === 'worm') { const wm = w.worm, m = wm.mouth(new THREE.Vector3()), near = m.distanceTo(t.set(h.x, h.y, h.z)) < 2.4 * wm.size; if (wm.kind === 'pup') { wm.hurt(1, 'shot'); G.fx.gore(h.x, h.y, h.z, 0.7, h.nx * 3, 2, h.nz * 3); G.hitMark(true); } else if (near && wm.open > 0.35 && wm.above) { wm.hurt(1, 'shot'); G.fx.gore(h.x, h.y, h.z, 0.9, h.nx * 4, 3, h.nz * 4); G.sfx.shriek(G.earAt(h.x, h.z), wm.size); G.hitMark(true); if (wm.act && !wm.act.bit && wm.hp > 0) { wm.act.show = true; } } else { const i = wm.plateAt(h.x, h.y, h.z), raw = i >= 0 && wm.plates[i] <= 0; if (raw) { wm.hurt(1, 'shot'); G.fx.gore(h.x, h.y, h.z, 0.9, h.nx * 4, 3, h.nz * 4); G.hitMark(true); } else { wm.hurt(0.12, 'shot'); const off = wm.crack(i, has('slugs') ? 2 : 1); G.fx.chip(h.x, h.y, h.z, h.nx, h.ny, h.nz, 'metal'); G.sfx.ping(G.earAt(h.x, h.z)); G.hitMark(off); } } return true; }
      G.fx.chip(h.x, h.y, h.z, h.nx, h.ny, h.nz, w.surface || 'sand'); G.sfx.hit(w.surface || 'sand', G.earAt(h.x, h.z)); if (w.onShot) w.onShot(h, d);
      const T = w.thing; if (T) { if (T.kind === 'piece') { T.crushed += 1; if (T.crushed >= 3) G.build.free(T, d.x * 60, 40, d.z * 60, { x: h.x, y: h.y, z: h.z }); } else { T.push(d.x * Math.min(70, T.mass * 3.4), d.y * 50 + Math.min(30, T.mass), d.z * Math.min(70, T.mass * 3.4), { x: h.x, y: h.y, z: h.z }); if (T.def) G.things.hit(T, 30, 'shot'); if (T.onShot) T.onShot(T, h, d); G.hitMark(false); if (T.p.y - T.h - land.height(T.p.x, T.p.z) < 0.5) G.vibe(T.p.x, T.p.z, 1.2 * (T.def ? T.def.loud : 1), 'thing', T); } }
      else if (w.kind === 'ground' && land.rockAt(h.x, h.z) < 0.5) G.vibe(h.x, h.z, 1.1, 'thing');
      return true;
    },
    load() { if (this.reload > 0 || this.spare <= 0 || this.ammo >= this.maxAmmo) return; this.reload = 1.15; G.sfx.reload(); },
    update(dt) {
      this.cool -= dt; this.kick = Math.max(0, this.kick - dt * 5.5); if (this.reload > 0) { this.reload -= dt; if (this.reload <= 0) { const n = Math.min(this.maxAmmo - this.ammo, this.spare); this.ammo += n; this.spare -= n; } }
      for (const T of [...live]) { T.lit.fuse -= dt; if (Math.random() < dt * 70 && !T.swallowed) G.fx.spark(T.p.x, T.p.y + 0.12, T.p.z, 1, 0.8); T.hiss = (T.hiss || 0) - dt; if (T.hiss <= 0 && !T.swallowed) { T.hiss = 0.1; G.sfx.fuse(G.ear(T.p)); }
        if (T.lit.fuse <= 0) { const p = { ...T.p }, ate = T.swallowed && !T.spat; T.remove(); if (!ate) G.boom(p.x, p.y, p.z, 1, T); } }
    },
    clear() { for (const T of [...live]) T.remove(); bead.visible = ring.visible = wide.visible = false; },
    dispose() { this.clear(); for (const m of [bead, ring, wide]) { scene.remove(m); m.geometry.dispose(); m.material.dispose(); } bead.dispose(); },
  };
  return W;
}
