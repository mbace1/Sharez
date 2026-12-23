// hands.js — first person: your own forearms, the rifle, a stick with its fuse lit.
// They are drawn squeezed into the nearest sliver of depth so they never poke
// through a wall, and they lag, bob and kick like something with weight.

import * as THREE from 'three';
import { dress } from './materials.js';
import { damp, lerp, clamp } from './util.js';

/** the skyhook in first person: it leans the way a heavy thing pulls it, and its coil lights up */
function G_HOOK(S, hook, { side, bx, by, fall, port, place, W, dt, glowM, base }) {
  hook.visible = S.hookK > 0.02; const load = W.load01 || 0, k = 1 - S.hookK, kick = W.hookKick || 0; S.sway += ((W.holding ? 1 : 0) - S.sway) * damp(8, dt); const j = W.holding ? (Math.random() - 0.5) * 0.0022 * (0.5 + load) : 0;
  place(hook, side + 0.01 + bx + S.x + j, -0.165 + by + S.y + fall - k * 0.45 - 0.014 * S.sway * load, 0.30 + 0.02 * port - kick * 0.09 + 0.03 * S.sway, -kick * 0.18 + k * 0.7 + 0.035 * S.sway * load, -S.x * 0.8 + 0.03, S.x * 0.6 + j * 6);
  const g = (W.holding ? 1.5 + Math.random() * 0.4 : W.ready ? 0.85 : 0.40) + kick * 2; glowM.forEach((m, i) => { m.emissiveIntensity = /dial/.test(m.name) ? 0.30 + 0.22 * g : g * 1.6; m.color.copy(base[i]).multiplyScalar(0.6 + 0.3 * g); }); return hook.visible;
}

export function createHands({ scene, models }) {
  const root = new THREE.Group(); root.matrixAutoUpdate = true; scene.add(root); const mats = new Map();
  const own = (o) => { o.traverse((m) => { if (!m.isMesh) return; const s = m.material; if (!mats.has(s)) { const c = new THREE.MeshStandardMaterial({ color: s.color, roughness: s.roughness, metalness: s.metalness, emissive: s.emissive, emissiveIntensity: s.emissiveIntensity }); c.name = s.name; const cloth = /canvas|glove/.test(s.name), wood = /walnut/.test(s.name); dress(c, { kind: cloth ? 'cloth' : wood ? 'wood' : 'plain', grain: wood ? [16, 16, 2.2] : [1, 1, 1], foot: 0, dust: 0, hands: true, key: 'hand' + s.name }); mats.set(s, c); } m.material = mats.get(s); m.castShadow = false; m.receiveShadow = false; m.frustumCulled = false; m.renderOrder = 30; }); return o; };
  // models point along +z; the lens looks along -z
  const flip = new THREE.Group(); flip.rotation.y = Math.PI; root.add(flip);
  const gun = new THREE.Group(), iron = own(models.group('arms', 'rifle_iron', 'rifle_wood')), lever = own(models.group('arms', 'rifle_lever')); lever.position.copy(models.get('arms', 'rifle_lever').position); gun.add(iron, lever); flip.add(gun);
  const hook = new THREE.Group(), hBody = own(models.group('arms', 'hook_iron', 'hook_wood', 'hook_brass')), hCoil = own(models.group('arms', 'hook_coil')), hDial = own(models.group('arms', 'hook_dial')); hook.add(hBody, hCoil, hDial); flip.add(hook); const glowM = [], base = []; for (const o of [hCoil, hDial]) o.traverse((m) => { if (m.isMesh) { glowM.push(m.material); base.push(m.material.color.clone()); } });
  // the dial: ticks round it and a needle that shows how much is hanging off the end
  const ink = new THREE.MeshStandardMaterial({ color: 0x1c0d06, roughness: 0.8 }); ink.name = 'dial_ink'; const bb = new THREE.Box3().setFromObject(hDial), bc = bb.getCenter(new THREE.Vector3()), br = (bb.max.x - bb.min.x) / 2, face = new THREE.Group(), needle = new THREE.Group(); face.position.set(bc.x, bc.y, bb.min.z - 0.0012);
  for (let i = -4; i <= 4; i++) { const a = i * 0.5, m = new THREE.Mesh(new THREE.BoxGeometry(br * (i % 2 ? 0.04 : 0.08), br * (i % 2 ? 0.14 : 0.24), 0.0008), ink); m.position.set(Math.sin(a) * br * 0.76, Math.cos(a) * br * 0.76, 0); m.rotation.z = -a; face.add(m); }
  { const n = new THREE.Mesh(new THREE.BoxGeometry(br * 0.075, br * 0.92, 0.001), ink); n.position.y = br * 0.30; const c = new THREE.Mesh(new THREE.CylinderGeometry(br * 0.13, br * 0.13, 0.0014, 12).rotateX(Math.PI / 2), ink); needle.add(n, c); needle.position.z = -0.0008; face.add(needle); } own(face); hook.add(face);
  const arm = () => own(models.group('arms', 'arm_sleeve', 'arm_glove')), aR = arm(), aL = arm(); aL.scale.x = -1; aL.traverse((m) => { if (m.isMesh) { m.material = m.material.clone(); m.material.side = THREE.DoubleSide; dressAgain(m.material); } });
  function dressAgain(c) { c.userData = {}; dress(c, { kind: 'cloth', foot: 0, dust: 0, hands: true, key: 'handL' + c.name }); }
  flip.add(aR, aL);
  const stick = own(models.group('props', 'stick', 'fuse')); stick.scale.setScalar(0.95); flip.add(stick);
  const S = { gunK: 0, hookK: 0, sway: 0, tntK: 0, x: 0, y: 0, bob: 0, kick: 0, load: 0, vis: false }, t = new THREE.Vector3(), fw = new THREE.Vector3();
  const place = (o, x, y, z, rx = 0, ry = 0, rz = 0) => { o.position.set(-x, y, z); o.rotation.set(rx, ry, rz, 'YXZ'); };
  return {
    root, state: S,
    /** where the barrel ends, in the world */
    muzzle(o) { return o.set(0, 0.055, 0.86).applyMatrix4(iron.matrixWorld); }, tip(o) { return o.set(0, 0.02, -0.18).applyMatrix4(stick.matrixWorld); }, hookTip(o) { return o.set(0, 0.04, 0.64).applyMatrix4(hBody.matrixWorld); },
    draw(cam, dt, P, W, { on, tnt, look, ads }) {
      root.visible = on; if (!on) { S.gunK = S.tntK = S.hookK = 0; return; }
      const free = !P.held && !tnt && !P.mantle && P.alive, hookOn = W.hookOut && free, gunOn = W.rifle && !W.hookOut && free; S.hookK += ((hookOn && S.gunK < 0.3 ? 1 : 0) - S.hookK) * damp(hookOn ? 9 : 14, dt); S.gunK += ((gunOn ? 1 : 0) - S.gunK) * damp(gunOn ? 9 : 14, dt); S.tntK += ((tnt ? 1 : 0) - S.tntK) * damp(12, dt); S.kick = W.kick; S.ads = (S.ads || 0) + ((ads ? 1 : 0) - (S.ads || 0)) * damp(14, dt);
      S.x += (clamp(-look.x * 1.6, -0.09, 0.09) - S.x) * damp(10, dt); S.y += (clamp(look.y * 1.4, -0.07, 0.07) - S.y) * damp(10, dt); const m = Math.min(1, P.speed / 6), b = P.phase * Math.PI, bx = Math.sin(b) * 0.013 * m, by = -Math.abs(Math.cos(b)) * 0.016 * m, fall = clamp(-(P.vel.y) * 0.004, -0.04, 0.05) * (P.ground ? 0 : 1);
      root.position.copy(cam.position); root.quaternion.copy(cam.quaternion);
      const k = 1 - S.gunK, kick = S.kick, r = W.reload > 0 ? Math.sin(Math.PI * clamp(1 - W.reload / 1.15, 0, 1)) : 0, port = cam.aspect < 1 ? 1 : 0, side = lerp(lerp(0.17, 0.115, port), 0, S.ads * 0.96), dn = lerp(-0.175, -0.098, S.ads), cyc = clamp((W.cool > 0 && W.cool < 0.45 ? Math.sin(Math.PI * (0.45 - W.cool) / 0.45) : 0), 0, 1);
      gun.visible = S.gunK > 0.02; place(gun, side + bx + S.x, dn + by + S.y + fall - k * 0.45 - r * 0.10, 0.36 - kick * 0.085 - r * 0.03, -kick * 0.16 + k * 0.7 + r * 0.5 + cyc * 0.05, -S.x * 0.8 - 0.01, S.x * 0.6 + r * 0.35); lever.rotation.x = 0.9 * cyc + 0.5 * r;
      gun.updateMatrix(); const g = gun.matrix; const at = (o, x, y, z, rx, ry, rz) => { t.set(x, y, z).applyMatrix4(g); o.position.copy(t); o.rotation.set(rx + gun.rotation.x, ry, rz, 'YXZ'); };
      S.needle = (S.needle ?? -2) + ((W.holding ? -1.6 + 3.5 * Math.min(1, (W.load01 || 0)) : -2) - (S.needle ?? -2)) * damp(7, dt); needle.rotation.z = (S.needle + (W.holding ? (Math.random() - 0.5) * 0.10 : 0)); const showTnt = S.tntK > 0.03; const hk = G_HOOK(S, hook, { side, bx, by, fall, port, place, W, dt, glowM, base }); aR.visible = gun.visible || showTnt || hk; aL.visible = gun.visible || hk || (showTnt && S.tntK > 0.5); stick.visible = showTnt;
      if (showTnt) { const u = S.tntK; place(aR, 0.24 + bx, -0.36 + 0.24 * u + by, 0.24 + 0.05 * u, -0.95, 0.12, 0.15); stick.position.set(-0.235 - bx, -0.075 + (u - 1) * 0.25 + by, 0.335); stick.rotation.set(-0.95 + Math.PI / 2, 0.3, 0.25, 'YXZ'); aL.visible = false; } else if (hk && !gun.visible) { hook.updateMatrix(); const hm = hook.matrix, put = (o, x, y, z, rx, ry, rz) => { t.set(x, y, z).applyMatrix4(hm); o.position.copy(t); o.rotation.set(rx + hook.rotation.x, ry, rz, 'YXZ'); }; put(aR, 0.0, -0.080, -0.055, 0.30, 0.10, -1.35); put(aL, 0.0, -0.036, 0.13, -0.30, 0.42, 1.25); } else { at(aR, 0.0, -0.075 - 0.02 * cyc, -0.045, 0.32 + cyc * 0.35, 0.10, -1.35); at(aL, 0.0, -0.030 - r * 0.12, 0.30 - r * 0.22, -0.32, 0.42, 1.25); }
      flip.updateMatrixWorld(true); root.updateMatrixWorld(true); void fw;
    },
    dispose() { scene.remove(root); for (const m of mats.values()) m.dispose(); },
  };
}
