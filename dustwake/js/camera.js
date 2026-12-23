// camera.js — the lens. Over the shoulder in third person, on a boom that shortens
// when something is in the way; behind the eyes in first. One key or button swaps
// them at any time. It also does the shaking, the opening shot of a chapter, and the
// look back at whatever got you.

import * as THREE from 'three';
import { GROUPS } from './physics.js';
import { clamp, lerp, damp, smooth, wrapAngle } from './util.js';

export function createCamera({ G, camera, physics }) {
  const f = new THREE.Vector3(), p = new THREE.Vector3(), l = new THREE.Vector3(), t = new THREE.Vector3(), look = new THREE.Vector3(), rt = new THREE.Vector3(), q = new THREE.Quaternion(), m = new THREE.Matrix4(), e = new THREE.Euler(0, 0, 0, 'YXZ');
  const C = {
    yaw: 0, pitch: 0.10, dist: 5.2, boom: 5.2, trauma: 0, soft: 0, idle: 0, fpK: 0, intro: null, recoil: 0, y: null, side: 1, fov: 60, zoom: 0,
    snap() { this.y = null; this.boom = this.dist; }, shake(a, soft) { if (soft) this.soft = Math.max(this.soft, a); else this.trauma = Math.min(1.2, this.trauma + a); },
    turn(d, dt, P) {
      const k = this.zoom > 0.5 ? 0.6 : 1; this.yaw = wrapAngle(this.yaw - d.x * k); this.pitch = clamp(this.pitch + d.y * k, G.fp ? -1.35 : -0.55, G.fp ? 1.35 : 1.15); this.idle = d.used ? 0 : this.idle + dt;
      // third person: left alone, it drifts round behind you as you go
      if (!G.fp && this.idle > 1.3 && P.speed > 2 && P.aim < 0.3 && !P.gun && !P.ride) { const a = wrapAngle(P.moveYaw - this.yaw); if (Math.abs(a) < 2.3) this.yaw = wrapAngle(this.yaw + a * Math.min(1, dt * 0.8)); this.pitch += (0.12 - this.pitch) * dt * 0.35; }
    },
    place(a, dt, P, rig) {
      const wide = camera.aspect > 1.05, fp = G.fp && P.alive && !P.down && !P.takenBy; this.fpK += ((fp ? 1 : 0) - this.fpK) * (fp ? damp(16, dt) : damp(9, dt)); if (Math.abs(this.fpK - (fp ? 1 : 0)) < 0.01) this.fpK = fp ? 1 : 0;
      const aim = P.aim, x = lerp(P.px, P.x, a), yy = lerp(P.py, P.y, a) + P.sag, z = lerp(P.pz, P.z, a); if (this.y === null) this.y = yy; this.y += (yy - this.y) * damp(P.ride ? 30 : Math.abs(yy - this.y) > 1.2 ? 14 : 9, dt); const by = P.mantle || !P.alive ? this.y : lerp(yy, this.y, 0.7);
      const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw), sp = Math.sin(this.pitch), cp = Math.cos(this.pitch); rt.set(-cy, 0, sy);
      // third person
      const gunny = P.gun ? 1 : 0, sh = (wide ? 0.62 : 0.28) * (1 + 0.25 * gunny), crouch = rig.st.crouch; f.set(x, by + (wide ? 1.52 : 1.62) - 0.40 * crouch - P.sink * 0.8, z);
      let D = lerp(wide ? 4.5 : 5.6, wide ? 2.7 : 3.4, Math.max(aim, gunny * 0.8)) + (P.ride ? 1.6 : 0) + (P.held && P.held.carry.mode ? 0.6 : 0) + Math.min(1.0, G.dangerK * 0.5); f.addScaledVector(rt, sh); const s0 = physics.cast(x, f.y, z, rt.x, 0, rt.z, sh + 0.25, GROUPS.R_CAM); if (s0) f.addScaledVector(rt, -(sh + 0.25 - s0.t));
      p.set(f.x - sy * D * cp, f.y + D * sp + 0.15, f.z - cy * D * cp); t.subVectors(p, f); const L = t.length(); let far = L; const h = physics.cast(f.x, f.y, f.z, t.x, t.y, t.z, L + 0.3, GROUPS.R_CAM); if (h) far = Math.max(0.6, h.t - 0.28);
      this.boom += (far - this.boom) * (far < this.boom ? 1 : damp(4, dt)); p.copy(f).addScaledVector(t.divideScalar(L), Math.min(this.boom, L)); const gy = G.world.land.height(p.x, p.z) + 0.35; if (p.y < gy) p.y = gy; l.set(f.x + sy * 6 * cp, f.y - 6 * sp, f.z + cy * 6 * cp);
      // first person
      if (this.fpK > 0) { const bob = P.ground && !P.ride ? Math.min(1, P.speed / 6) : 0, ph = P.phase * Math.PI; P.eye(t, a); t.y += -Math.abs(Math.cos(ph)) * 0.045 * bob + 0.02 * bob; t.addScaledVector(rt, Math.sin(ph) * 0.022 * bob); if (P.mantle) t.y -= 0.12 * Math.sin(Math.PI * Math.min(1, P.mantle.t)); if (P.ride) t.y += 0.35; look.set(t.x + sy * 6 * cp, t.y - 6 * sp, t.z + cy * 6 * cp); if (this.fpK >= 1) { p.copy(t); l.copy(look); } else { p.lerp(t, this.fpK); l.lerp(look, this.fpK); } }
      // it has you: look at it
      if (P.takenBy) { const w = P.takenBy; this.hold = this.hold || p.clone(); const k = clamp(G.deadT / 0.7, 0, 1); t.copy(w.H); l.lerp(t, smooth(0, 1, k)); this.hold.y = Math.max(this.hold.y, G.world.land.height(this.hold.x, this.hold.z) + 1.4); p.copy(this.hold); } else this.hold = null;
      if (this.intro) { const I = this.intro; I.t += dt; const k = clamp(I.t / I.len, 0, 1), ek = smooth(0.0, 1, k), n = I.path.length - 1, u = Math.min(ek * (n + 1), n + 1), i = Math.min(Math.floor(u), n), a0 = I.path[i], b0 = i < n ? I.path[i + 1] : null, w = u - i; if (b0) { p.set(lerp(a0.p[0], b0.p[0], w), lerp(a0.p[1], b0.p[1], w), lerp(a0.p[2], b0.p[2], w)); l.set(lerp(a0.l[0], b0.l[0], w), lerp(a0.l[1], b0.l[1], w), lerp(a0.l[2], b0.l[2], w)); } else { t.set(...a0.p); p.lerpVectors(t, p, smooth(0, 1, w)); t.set(...a0.l); l.lerpVectors(t, l, smooth(0, 1, w)); } if (k >= 1) this.intro = null; }
      this.recoil = Math.max(0, this.recoil - dt * 6);
      camera.position.copy(p); m.lookAt(p, l, Y); q.setFromRotationMatrix(m); camera.quaternion.copy(q);
      this.trauma = Math.max(0, this.trauma - dt * 1.5); this.soft = Math.max(0, this.soft - dt * 0.8); const T = Math.min(1, this.trauma * this.trauma + this.soft * 0.12) * (G.save.shake ? 1 : 0.25), w = G.real * 31; e.set(T * 0.05 * Math.sin(w * 1.3) - this.recoil * 0.03, T * 0.05 * Math.sin(w * 1.7 + 1), T * 0.06 * Math.sin(w * 0.9 + 2) + (P.ride ? P.ride.lean * -0.3 : 0)); camera.quaternion.multiply(q.setFromEuler(e)); if (T > 0) { camera.position.x += T * 0.10 * Math.sin(w * 1.1); camera.position.y += T * 0.10 * Math.sin(w * 1.9 + 2); }
      const want = this.fov * (1 + 0.05 * clamp((P.speed - 5) / 4, 0, 1)) * (P.vaulting ? 1.06 : 1) * lerp(1, 0.62, this.zoom); if (Math.abs(camera.fov - want) > 0.02) { camera.fov += (want - camera.fov) * damp(10, dt); camera.updateProjectionMatrix(); }
      camera.updateMatrixWorld();
    },
  };
  const Y = new THREE.Vector3(0, 1, 0); return C;
}
