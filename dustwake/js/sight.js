// sight.js — the rifle seen from above. There is no crosshair up there, so the shot is
// shown on the ground: a line from his hands to what it will hit, and a ring on it.
// The way he faces picks the target; anything worth shooting near that line pulls the
// barrel onto it. Weapons.fire takes this in place of the lens.
import * as THREE from 'three';
import { GROUPS } from './physics.js';
import { clamp, damp, wrapAngle } from './util.js';

const FAR = 60, WIDE = 0.17;
export function createSight({ G, scene, physics }) {
  const mat = (o) => new THREE.MeshBasicMaterial({ color: 0xffd08a, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4 });
  const line = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5), mat(0.30)), ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.66, 32).rotateX(-Math.PI / 2), mat(0.95)); for (const o of [line, ring]) { o.visible = false; o.frustumCulled = false; o.renderOrder = 15; scene.add(o); }
  const at = new THREE.Vector3(), d = new THREE.Vector3(), c = new THREE.Vector3(), m = new THREE.Matrix4(), F = new THREE.Vector3(0, 0, 1), up = new THREE.Vector3(0, 1, 0); let on = false, good = false;
  const S = {
    position: new THREE.Vector3(), quaternion: new THREE.Quaternion(), pitch: 0, target: null, dist: 0,
    find(want) {
      on = want; this.target = null; if (!want) { this.pitch = G.cam.handPitch; return; } const P = G.player, o = this.position.set(P.x, P.y + 1.42, P.z), yaw = G.cam.yaw; let bk = WIDE; good = false;
      const look = (x, y, z, r, T, bonus = 0) => { const dx = x - o.x, dz = z - o.z, D = Math.hypot(dx, dz); if (D < 1.2 || D > FAR) return; const a = Math.max(0, Math.abs(wrapAngle(Math.atan2(dx, dz) - yaw)) - Math.min(0.3, r / D)), k = a + D * 0.0012 - bonus; if (a > WIDE || k > bk) return; d.set(dx, y - o.y, dz); const L = d.length(), h = physics.cast(o.x, o.y, o.z, d.x, d.y, d.z, L + r, GROUPS.R_SHOT, P.held); if (h && h.t < L - r - 0.5 && !(T && h.who.thing === T)) return; bk = k; at.set(x, y, z); this.target = T || true; good = true; };
      for (const w of G.worms) if (w.above && !w.dead) { w.mouth(c); look(c.x, c.y, c.z, 1.2 * w.size, null, 0.12); }
      for (const T of physics.things) if (!T.gone && !T.held && !T.swallowed && (T.onShot || (T.def && T.def.boom))) look(T.p.x, T.p.y, T.p.z, T.r || 0.3, T, 0.03);
      for (const q of G.tethers.list) if (q.shootable && q.m && q.m.count) { q.m.getMatrixAt(q.m.count >> 1, m); c.setFromMatrixPosition(m); look(c.x, c.y, c.z, 0.25, null, 0.04); }
      if (!good) { const p = G.cam.handPitch, h = Math.cos(p); d.set(Math.sin(yaw) * h, -Math.sin(p) - 0.02, Math.cos(yaw) * h); const g = physics.cast(o.x, o.y, o.z, d.x, d.y, d.z, 34, GROUPS.R_SHOT, P.held); if (g) at.set(g.x, g.y, g.z); else at.copy(o).addScaledVector(d, 34); }
      this.dist = at.distanceTo(o); d.subVectors(at, o).normalize(); this.pitch = -Math.asin(clamp(d.y, -1, 1)); m.lookAt(o, at, up); this.quaternion.setFromRotationMatrix(m);
    },
    draw(dt) {
      line.visible = ring.visible = on && G.view === 'high' && G.player.alive; if (!line.visible) return; const o = this.position, L = o.distanceTo(at); ring.position.lerp(at, ring.position.distanceTo(at) > 14 ? 1 : damp(22, dt)); ring.scale.setScalar(good ? 1.35 : 0.8); ring.material.color.setHex(good ? 0xff7a2a : 0xffe2b0); if (good) ring.quaternion.copy(G.camera.quaternion).multiply(q2); else ring.quaternion.identity();
      line.position.copy(o); d.subVectors(ring.position, o).normalize(); line.quaternion.setFromUnitVectors(F, d); line.scale.set(0.07, 1, Math.max(0.1, L - 0.5));
    },
    dispose() { for (const o of [line, ring]) { scene.remove(o); o.geometry.dispose(); o.material.dispose(); } },
  };
  const q2 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
  return S;
}
