// hands.js — first person: your own forearms, the rifle, a stick with its fuse lit.
// They are drawn squeezed into the nearest sliver of depth so they never poke
// through a wall, and they lag, bob and kick like something with weight.

import * as THREE from 'three';
import { dress } from './materials.js';
import { damp, lerp, clamp } from './util.js';

export function createHands({ scene, models }) {
  const root = new THREE.Group(); root.matrixAutoUpdate = true; scene.add(root); const mats = new Map();
  const own = (o) => { o.traverse((m) => { if (!m.isMesh) return; const s = m.material; if (!mats.has(s)) { const c = new THREE.MeshStandardMaterial({ color: s.color, roughness: s.roughness, metalness: s.metalness, emissive: s.emissive, emissiveIntensity: s.emissiveIntensity }); c.name = s.name; const cloth = /canvas|glove/.test(s.name), wood = /walnut/.test(s.name); dress(c, { kind: cloth ? 'cloth' : wood ? 'wood' : 'plain', grain: wood ? [16, 16, 2.2] : [1, 1, 1], foot: 0, dust: 0, hands: true, key: 'hand' + s.name }); mats.set(s, c); } m.material = mats.get(s); m.castShadow = false; m.receiveShadow = false; m.frustumCulled = false; m.renderOrder = 30; }); return o; };
  // models point along +z; the lens looks along -z
  const flip = new THREE.Group(); flip.rotation.y = Math.PI; root.add(flip);
  const gun = new THREE.Group(), iron = own(models.group('arms', 'rifle_iron', 'rifle_wood')), lever = own(models.group('arms', 'rifle_lever')); lever.position.copy(models.get('arms', 'rifle_lever').position); gun.add(iron, lever); flip.add(gun);
  const arm = () => own(models.group('arms', 'arm_sleeve', 'arm_glove')), aR = arm(), aL = arm(); aL.scale.x = -1; aL.traverse((m) => { if (m.isMesh) { m.material = m.material.clone(); m.material.side = THREE.DoubleSide; dressAgain(m.material); } });
  function dressAgain(c) { c.userData = {}; dress(c, { kind: 'cloth', foot: 0, dust: 0, hands: true, key: 'handL' + c.name }); }
  flip.add(aR, aL);
  const stick = own(models.group('props', 'stick', 'fuse')); stick.scale.setScalar(0.95); flip.add(stick);
  const S = { gunK: 0, tntK: 0, x: 0, y: 0, bob: 0, kick: 0, load: 0, vis: false }, t = new THREE.Vector3(), fw = new THREE.Vector3();
  const place = (o, x, y, z, rx = 0, ry = 0, rz = 0) => { o.position.set(-x, y, z); o.rotation.set(rx, ry, rz, 'YXZ'); };
  return {
    root, state: S,
    /** where the barrel ends, in the world */
    muzzle(o) { return o.set(0, 0.055, 0.86).applyMatrix4(iron.matrixWorld); }, tip(o) { return o.set(0, 0.02, -0.18).applyMatrix4(stick.matrixWorld); },
    draw(cam, dt, P, W, { on, tnt, look, ads }) {
      root.visible = on; if (!on) { S.gunK = S.tntK = 0; return; }
      const gunOn = W.rifle && !P.held && !tnt && !P.mantle && P.alive; S.gunK += ((gunOn ? 1 : 0) - S.gunK) * damp(gunOn ? 9 : 14, dt); S.tntK += ((tnt ? 1 : 0) - S.tntK) * damp(12, dt); S.kick = W.kick; S.ads = (S.ads || 0) + ((ads ? 1 : 0) - (S.ads || 0)) * damp(14, dt);
      S.x += (clamp(-look.x * 1.6, -0.09, 0.09) - S.x) * damp(10, dt); S.y += (clamp(look.y * 1.4, -0.07, 0.07) - S.y) * damp(10, dt); const m = Math.min(1, P.speed / 6), b = P.phase * Math.PI, bx = Math.sin(b) * 0.013 * m, by = -Math.abs(Math.cos(b)) * 0.016 * m, fall = clamp(-(P.vel.y) * 0.004, -0.04, 0.05) * (P.ground ? 0 : 1);
      root.position.copy(cam.position); root.quaternion.copy(cam.quaternion);
      const k = 1 - S.gunK, kick = S.kick, r = W.reload > 0 ? Math.sin(Math.PI * clamp(1 - W.reload / 1.15, 0, 1)) : 0, port = cam.aspect < 1 ? 1 : 0, side = lerp(lerp(0.17, 0.115, port), 0, S.ads * 0.96), dn = lerp(-0.175, -0.098, S.ads), cyc = clamp((W.cool > 0 && W.cool < 0.45 ? Math.sin(Math.PI * (0.45 - W.cool) / 0.45) : 0), 0, 1);
      gun.visible = S.gunK > 0.02; place(gun, side + bx + S.x, dn + by + S.y + fall - k * 0.45 - r * 0.10, 0.36 - kick * 0.085 - r * 0.03, -kick * 0.16 + k * 0.7 + r * 0.5 + cyc * 0.05, -S.x * 0.8 - 0.01, S.x * 0.6 + r * 0.35); lever.rotation.x = 0.9 * cyc + 0.5 * r;
      gun.updateMatrix(); const g = gun.matrix; const at = (o, x, y, z, rx, ry, rz) => { t.set(x, y, z).applyMatrix4(g); o.position.copy(t); o.rotation.set(rx + gun.rotation.x, ry, rz, 'YXZ'); };
      const showTnt = S.tntK > 0.03; aR.visible = gun.visible || showTnt; aL.visible = gun.visible || (showTnt && S.tntK > 0.5); stick.visible = showTnt;
      if (showTnt) { const u = S.tntK; place(aR, 0.24 + bx, -0.36 + 0.24 * u + by, 0.24 + 0.05 * u, -0.95, 0.12, 0.15); stick.position.set(-0.235 - bx, -0.075 + (u - 1) * 0.25 + by, 0.335); stick.rotation.set(-0.95 + Math.PI / 2, 0.3, 0.25, 'YXZ'); aL.visible = false; } else { at(aR, 0.0, -0.075 - 0.02 * cyc, -0.045, 0.32 + cyc * 0.35, 0.10, -1.35); at(aL, 0.0, -0.030 - r * 0.12, 0.30 - r * 0.22, -0.32, 0.42, 1.25); }
      flip.updateMatrixWorld(true); root.updateMatrixWorld(true); void fw;
    },
    dispose() { scene.remove(root); for (const m of mats.values()) m.dispose(); },
  };
}
