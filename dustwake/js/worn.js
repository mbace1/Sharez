// worn.js — what he has in his hands when you can see him: the rifle or the skyhook,
// lying between the two hands the rig has already put in the right places.
import * as THREE from 'three';

export function createWorn({ scene, models }) {
  const mk = (...n) => { const g = models.group('arms', ...n); g.traverse((o) => { o.castShadow = true; o.frustumCulled = false; }); g.visible = false; scene.add(g); return g; };
  const rifle = mk('rifle_iron', 'rifle_wood', 'rifle_lever'), hook = mk('hook_iron', 'hook_wood', 'hook_brass', 'hook_coil', 'hook_dial'); rifle.children[2].position.copy(models.get('arms', 'rifle_lever').position); for (const g of [rifle, hook]) g.scale.setScalar(1.12);
  const d = new THREE.Vector3(), f = new THREE.Vector3(), m = new THREE.Matrix4(), u = new THREE.Vector3(0, 1, 0), z = new THREE.Vector3(), w = new THREE.Vector3(), tip = new THREE.Vector3(0, 0.04, 0.66);
  return {
    /** where the skyhook's fingers are, in the world */
    tip(o) { hook.updateMatrixWorld(true); return o.copy(tip).applyMatrix4(hook.matrixWorld); },
    draw(P, W, rig, pitch, hide) {
      const on = !hide && P.alive && !rig.ragged && !P.takenBy && rig.st.gun > 0.35 && !P.mantle; rifle.visible = on && !W.hookOut && W.rifle; hook.visible = on && W.hookOut; const g = W.hookOut ? hook : rifle; if (!on) return;
      const R = rig.at('handR'), L = rig.at('handL'), s = Math.sin(P.yaw), c = Math.cos(P.yaw), h = Math.cos(pitch); f.set(s * h, -Math.sin(pitch), c * h); d.subVectors(L, R).normalize().multiplyScalar(0.35).addScaledVector(f, 0.65).normalize(); w.crossVectors(u, d).normalize(); z.crossVectors(d, w); m.makeBasis(w, z, d); g.quaternion.setFromRotationMatrix(m); g.position.copy(R).addScaledVector(d, -0.02).addScaledVector(z, 0.035);
    },
    dispose() { scene.remove(rifle, hook); },
  };
}
