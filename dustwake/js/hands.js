// hands.js — first person: your own forearms, the rifle, a stick with its fuse lit.
// Empty, they are still his: they swing as he runs, go out when he falls, take hold
// of a ledge, brace on a wall, and come up against a blast or a gust. Looking down
// there is the rest of him. They are drawn squeezed into the nearest sliver of depth so they never poke
// through a wall, and they lag, bob and kick like something with weight.

import * as THREE from 'three';
import { dress } from './materials.js';
import { damp, lerp, clamp } from './util.js';
import { GROUPS } from './physics.js';

/** the skyhook in first person: it leans the way a heavy thing pulls it, and its coil lights up */
function G_HOOK(S, hook, { side, bx, by, fall, port, place, W, dt, glowM, base }) {
  hook.visible = S.hookK > 0.02; const load = W.load01 || 0, k = 1 - S.hookK, kick = W.hookKick || 0; S.sway += ((W.holding ? 1 : 0) - S.sway) * damp(8, dt); const j = W.holding ? (Math.random() - 0.5) * 0.0022 * (0.5 + load) : 0;
  place(hook, side + 0.01 + bx + S.x + j, -0.165 + by + S.y + fall - k * 0.45 - 0.014 * S.sway * load, 0.30 + 0.02 * port - kick * 0.09 + 0.03 * S.sway, -kick * 0.18 + k * 0.7 + 0.035 * S.sway * load, -S.x * 0.8 + 0.03, S.x * 0.6 + j * 6);
  const g = (W.holding ? 1.5 + Math.random() * 0.4 : W.ready ? 0.85 : 0.40) + kick * 2; glowM.forEach((m, i) => { m.emissiveIntensity = /dial/.test(m.name) ? 0.30 + 0.22 * g : g * 1.6; m.color.copy(base[i]).multiplyScalar(0.6 + 0.3 * g); }); return hook.visible;
}

const FLIP = new THREE.Matrix4().makeRotationY(Math.PI), rootM = new THREE.Matrix4(), ONE = new THREE.Vector3(1, 1, 1), q3 = new THREE.Quaternion(), el2 = new THREE.Vector3();

export function createHands({ G, scene, models }) {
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
  // an arm is a sleeve and a hand that turns at the wrist. Two hands on it: one closed round a thing, one open
  function dressAgain(c) { c.userData = {}; dress(c, { kind: 'cloth', foot: 0, dust: 0, hands: true, key: 'handL' + c.name }); }
  const arm = (left) => { const g = new THREE.Group(), slv = own(models.group('arms', 'arm_sleeve')), hand = new THREE.Group(), fist = own(models.group('arms', 'arm_glove')), open = own(models.group('arms', 'hand_open')), strap = own(models.group('arms', 'hand_strap')); hand.add(fist, open, strap); g.add(slv, hand); if (left) { slv.scale.x = hand.scale.x = -1; g.traverse((m) => { if (m.isMesh) { m.material = m.material.clone(); m.material.side = THREE.DoubleSide; dressAgain(m.material); } }); } flip.add(g); return { g, slv, hand, fist, open, side: left ? -1 : 1, w: new THREE.Vector3(left ? -0.3 : 0.3, -0.6, 0.3), q: new THREE.Quaternion(), wrap: 0 }; };
  const aR = arm(false), aL = arm(true);
  const stick = own(models.group('props', 'stick', 'fuse')); stick.scale.setScalar(0.95); flip.add(stick);
  // the rest of him, for when he looks down: the same clothes on the same bones, without the arms, the head and what is on his back
  let body = null, bodyOf = null; const slide = new THREE.Vector3();
  function dressBody(rig) {
    bodyOf = rig; if (body) { root.parent.remove(body); body.geometry.dispose(); body.material.dispose(); body = null; } const src = rig.meshes && rig.meshes[0]; if (!src || !src.geometry.attributes.skinIndex) return; const g0 = src.geometry.index ? src.geometry.toNonIndexed() : src.geometry, p = g0.attributes.position, si = g0.attributes.skinIndex, sw = g0.attributes.skinWeight, bad = new Set(['neck', 'head', 'armL', 'foreL', 'handL', 'armR', 'foreR', 'handR'].map((n) => rig.IX[n])), keep = [];
    for (let i = 0; i < p.count; i += 3) { let ok = true; for (let j = i; j < i + 3 && ok; j++) { let k = 0; for (let c = 0; c < 4; c++) if (bad.has(si.array[j * 4 + c])) k += sw.array[j * 4 + c]; if (k > 0.3 || p.getY(j) > 1.27 || (p.getZ(j) < -0.17 && p.getY(j) > 1.0)) ok = false; } if (ok) keep.push(i, i + 1, i + 2); }
    const g = new THREE.BufferGeometry(); for (const [n, at] of Object.entries(g0.attributes)) { const w = at.itemSize, arr = new at.array.constructor(keep.length * w); keep.forEach((v, i) => { for (let c = 0; c < w; c++) arr[i * w + c] = at.array[v * w + c]; }); g.setAttribute(n, new THREE.BufferAttribute(arr, w, at.normalized)); }
    const m = dress(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide, map: src.material.map || null }), { kind: 'cloth', foot: 0.10, dust: 0.3, key: 'herobody' }); body = new THREE.SkinnedMesh(g, m); body.bindMode = THREE.DetachedBindMode; body.bind(src.skeleton, src.bindMatrix); body.frustumCulled = false; body.castShadow = false; body.receiveShadow = true; body.matrixAutoUpdate = false; body.visible = false; root.parent.add(body);
  }
  // the glass in front of his eyes: grit gathers on it, thickest round the edge, until he wipes it off
  const grit = document.createElement('canvas'); grit.width = grit.height = 256; { const c = grit.getContext('2d'); let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; c.fillStyle = '#000'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 1500; i++) { const a = rnd() * 6.283, e = Math.pow(rnd(), 0.45), x = 128 + Math.cos(a) * e * 150, y = 128 + Math.sin(a) * e * 150, r = 0.5 + Math.pow(rnd(), 6) * 9, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(255,255,255,${0.25 + 0.6 * rnd()})`); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); } }
  const gritT = new THREE.CanvasTexture(grit), lens = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { t: { value: gritT }, k: { value: 0 }, w: { value: -1 }, a: { value: 1.7 }, c: { value: new THREE.Color(0.62, 0.42, 0.23) } }, vertexShader: 'varying vec2 v; void main() { v = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'uniform sampler2D t; uniform float k, w, a; uniform vec3 c; varying vec2 v; void main() { vec2 p = v; if (a < 1.0) p.y /= mix(1.0, a, 0.0); float r = length(p * vec2(0.80, 0.86)), e = smoothstep(0.55, 1.15, r), g = texture2D(t, v * vec2(max(a, 1.0), max(1.0 / a, 1.0)) * 0.36 + 0.5).r; float d = clamp(g * (0.25 + 1.5 * e) * k * 1.15 + e * e * k * 0.42, 0.0, 0.92); if (w > -0.5) { float s = v.x * 0.5 + 0.5 + 0.10 * sin(v.y * 5.0); d *= smoothstep(w - 0.05, w + 0.10, s) + 0.10 * step(s, w); } float rim = smoothstep(1.02, 1.30, r) * 0.55; gl_FragColor = vec4(mix(c, vec3(0.035, 0.020, 0.012), rim / max(rim + d, 0.001)), clamp(d + rim, 0.0, 0.95)); if (gl_FragColor.a < 0.004) discard; }' })); lens.frustumCulled = false; lens.renderOrder = 60; lens.visible = false; root.add(lens);
  const S = { gunK: 0, hookK: 0, sway: 0, tntK: 0, x: 0, y: 0, bob: 0, kick: 0, load: 0, dust: 0.12, wipe: -1, guard: 0, push: 0, had: null, trauma: 0, air: 0, wall: 0, clock: 0, wiped: 0 }, t = new THREE.Vector3(), fw = new THREE.Vector3(), el = new THREE.Vector3(), q = new THREE.Quaternion(), eu = new THREE.Euler(0, 0, 0, 'YXZ'), inv = new THREE.Matrix4(), Z = new THREE.Vector3(0, 0, 1), wallP = new THREE.Vector3(), wallN = new THREE.Vector3(), Y1 = new THREE.Vector3(0, 1, 0), mm = new THREE.Matrix4(), va = new THREE.Vector3(), vb = new THREE.Vector3();
  const place = (o, x, y, z, rx = 0, ry = 0, rz = 0) => { o.position.set(-x, y, z); o.rotation.set(rx, ry, rz, 'YXZ'); };
  /** a wrist at a place (right, up, ahead, in metres from the eye) with the hand turned so, the elbow wherever elbows go. r: how fast it gets there */
  function put(A, x, y, z, rx, ry, rz, open, r, dt, ex = 0.30, ey = -0.52, ez = 0.02) {
    t.set(-x, y, z); q.setFromEuler(eu.set(rx, ry * A.side, rz * A.side, 'YXZ')); bend(A, q, open, r, dt, ex, ey, ez);
  }
  function bend(A, turn, open, r, dt, ex, ey, ez) {
    const k = r > 90 ? 1 : damp(r, dt); A.w.lerp(t, k); A.q.slerp(turn, k); A.g.position.copy(A.w); el.set(-ex * A.side, ey, ez).sub(A.w).negate().normalize(); A.slv.quaternion.setFromUnitVectors(Z, el); A.hand.quaternion.copy(A.q); A.fist.visible = !open; A.open.visible = open; A.g.visible = true;
  }
  /** an open hand on a place in the world: n is out of the surface, f is where the fingers point */
  function plant(A, at, n, f, r, dt) {
    va.copy(at).applyMatrix4(inv); const L = va.length(); if (L > 0.72) va.multiplyScalar(0.72 / L); t.copy(va); va.copy(n).transformDirection(inv); vb.copy(f).transformDirection(inv); vb.addScaledVector(va, -vb.dot(va)).normalize(); fw.crossVectors(va, vb); mm.makeBasis(fw, va, vb); bend(A, q.setFromRotationMatrix(mm), true, r, dt, 0.32, -0.50, -0.02);
  }
  return {
    root, state: S,
    /** where the barrel ends, in the world */
    muzzle(o) { return o.set(0, 0.055, 0.86).applyMatrix4(iron.matrixWorld); }, tip(o) { return o.set(0, 0.02, -0.18).applyMatrix4(stick.matrixWorld); }, hookTip(o) { return o.set(0, 0.04, 0.64).applyMatrix4(hBody.matrixWorld); },
    draw(cam, dt, P, W, { on, tnt, look, ads }) {
      root.visible = on; if (!on && body) body.visible = false; if (!on) { S.gunK = S.tntK = S.hookK = 0; return; }
      const free = !P.held && !tnt && !P.mantle && P.alive, hookOn = W.hookOut && free, gunOn = W.rifle && !W.hookOut && free; S.hookK += ((hookOn && S.gunK < 0.3 ? 1 : 0) - S.hookK) * damp(hookOn ? 9 : 14, dt); S.gunK += ((gunOn ? 1 : 0) - S.gunK) * damp(gunOn ? 9 : 14, dt); S.tntK += ((tnt ? 1 : 0) - S.tntK) * damp(12, dt); S.kick = W.kick; S.ads = (S.ads || 0) + ((ads ? 1 : 0) - (S.ads || 0)) * damp(14, dt);
      S.x += (clamp(-look.x * 1.6, -0.09, 0.09) - S.x) * damp(10, dt); S.y += (clamp(look.y * 1.4, -0.07, 0.07) - S.y) * damp(10, dt); const m = Math.min(1, P.speed / 6), b = P.phase * Math.PI, bx = Math.sin(b) * 0.013 * m, by = -Math.abs(Math.cos(b)) * 0.016 * m, fall = clamp(-(P.vel.y) * 0.004, -0.04, 0.05) * (P.ground ? 0 : 1);
      root.position.copy(cam.position); root.quaternion.copy(cam.quaternion);
      const k = 1 - S.gunK, kick = S.kick, r = W.reload > 0 ? Math.sin(Math.PI * clamp(1 - W.reload / 1.15, 0, 1)) : 0, port = cam.aspect < 1 ? 1 : 0, side = lerp(lerp(0.17, 0.115, port), 0, S.ads * 0.96), dn = lerp(-0.175, -0.098, S.ads), cyc = clamp((W.cool > 0 && W.cool < 0.45 ? Math.sin(Math.PI * (0.45 - W.cool) / 0.45) : 0), 0, 1);
      gun.visible = S.gunK > 0.02; place(gun, side + bx + S.x, dn + by + S.y + fall - k * 0.45 - r * 0.10, 0.36 - kick * 0.085 - r * 0.03, -kick * 0.16 + k * 0.7 + r * 0.5 + cyc * 0.05, -S.x * 0.8 - 0.01, S.x * 0.6 + r * 0.35); lever.rotation.x = 0.9 * cyc + 0.5 * r;
      gun.updateMatrix(); const g = gun.matrix; const grip = (A, g, x, y, z, rx, ry, rz) => { t.set(x, y, z).applyMatrix4(g); q.setFromEuler(eu.set(rx, ry, rz, 'YXZ')); fw.setFromMatrixColumn(g, 2); q.premultiply(q3.setFromRotationMatrix(g)); bend(A, q, false, 99, dt, A.side > 0 ? 0.34 : 0.30, -0.42, A.side > 0 ? -0.10 : 0.02); };
      S.needle = (S.needle ?? -2) + ((W.holding ? -1.6 + 3.5 * Math.min(1, (W.load01 || 0)) : -2) - (S.needle ?? -2)) * damp(7, dt); needle.rotation.z = (S.needle + (W.holding ? (Math.random() - 0.5) * 0.10 : 0)); const showTnt = S.tntK > 0.03; const hk = G_HOOK(S, hook, { side, bx, by, fall, port, place, W, dt, glowM, base }); stick.visible = showTnt; aR.g.visible = aL.g.visible = false; let busyR = false, busyL = false;
      if (gun.visible) { grip(aR, g, 0.0, -0.075 - 0.02 * cyc, -0.045, 0.32 + cyc * 0.35, 0.10, -1.35); grip(aL, g, 0.0, -0.030 - r * 0.12, 0.30 - r * 0.22, -0.32, 0.42, 1.25); busyR = busyL = true; } else if (hk) { hook.updateMatrix(); grip(aR, hook.matrix, 0.0, -0.080, -0.055, 0.30, 0.10, -1.35); grip(aL, hook.matrix, 0.0, -0.036, 0.13, -0.30, 0.42, 1.25); busyR = busyL = true; }
      if (showTnt) { const u = S.tntK; put(aR, 0.24 + bx, -0.30 + 0.20 * u + by, 0.30 + 0.05 * u, -0.95, 0.12, 0.15, false, 99, dt); stick.position.copy(aR.w).add(t.set(0, 0.055, 0.075)); stick.rotation.set(-0.95 + Math.PI / 2, 0.3, 0.25, 'YXZ'); busyR = true; }
      inv.copy(flip.matrixWorld.copy(mm.multiplyMatrices(rootM.compose(cam.position, cam.quaternion, ONE), FLIP))).invert(); this.empty(cam, dt, P, W, busyR, busyL, bx, by, m, b, port); this.glass(cam, dt, P); this.legs(cam, P);
      flip.updateMatrixWorld(true); root.updateMatrixWorld(true); },

    /** nothing in his hands, or something big: they swing, brace, hold on, push off, and keep the sand out of his eyes */
    empty(cam, dt, P, W, busyR, busyL, bx, by, m, b, port) {
      const X = port ? 0.62 : 1, breath = Math.sin(S.clock * 1.5) * 0.005; S.clock += dt; const T = P.held, bobK = G.save.bob ?? 1; if (S.had && !T && P.alive) S.push = 0.42; S.had = T; S.push = Math.max(0, S.push - dt); S.air = P.ground || P.ride ? Math.max(0, S.air - dt * 5) : Math.min(1, S.air + dt * 4);
      const tr = G.cam.trauma, gust = (G.weather && G.weather.gust) || 0; if (tr > S.trauma + 0.35) { S.guard = Math.max(S.guard, 0.6); S.dust = Math.min(1, S.dust + 0.22 * tr); } S.trauma = tr; if (gust > 0.75 && !S.blown) { S.blown = true; S.guard = 1.9; } if (gust < 0.35) S.blown = false; S.guard = Math.max(0, S.guard - dt);
      if (busyR && busyL) return; const sw = Math.sin(b), run = m * (P.ground ? 1 : 0), R = (...v) => { if (!busyR) put(aR, v[0] * X, ...v.slice(1, 8), dt, ...v.slice(8)); }, L = (...v) => { if (!busyL) put(aL, -v[0] * X, ...v.slice(1, 8), dt, ...v.slice(8)); };
      if (P.mantle && P.mantle.y1 - P.mantle.y0 > 0.55) {                   // both hands on the edge, and up
        const M = P.mantle, s = Math.sin(P.yaw), c = Math.cos(P.yaw); wallN.set(0, 1, 0); vb.set(s, 0, c); for (const A of [aR, aL]) { if (A === aR ? busyR : busyL) continue; const o = 0.20 * A.side; wallP.set(M.x1 - s * 0.20 - c * o, M.y1 + 0.035, M.z1 - c * 0.20 + s * o); plant(A, wallP, wallN, el2.set(s, 0, c), 26, dt); } return;
      }
      if (T) {
        const c = T.carry || {}; if (c.mode === 'long') { R(0.33, -0.335 + by, 0.56, -0.5, 0.05, 1.9, true, 16); L(0.02, -0.33 + by, 0.66, -0.35, 0.75, 2.2, true, 16); } else if (c.mode === 'pole') { R(0.30, -0.30 + by, 0.42, 0.1, 0.0, 1.2, false, 16); L(0.02, -0.30 + by, 0.60, 0.05, 0.6, 1.2, false, 16); } else { const w = Math.min(0.30, (c.w || T.r) * 0.72); R(w + 0.02, -0.30 + by, 0.56, -0.25, 0.25, 1.15, true, 16); L(w + 0.02, -0.30 + by, 0.56, -0.25, 0.25, 1.15, true, 16); } return;
      }
      if (S.push > 0) { const k = Math.sin(Math.PI * Math.min(1, (0.42 - S.push) / 0.42 * 1.15)); R(0.17, -0.26 + 0.06 * k, 0.42 + 0.30 * k, -0.55, 0, 0.1, true, 24); L(0.17, -0.26 + 0.06 * k, 0.42 + 0.30 * k, -0.55, 0, 0.1, true, 24); return; }
      if (P.sink > 0.25) { const f = S.clock * 5; R(0.24, -0.06 + 0.05 * Math.sin(f), 0.44, -0.9, -0.2, 0.2, true, 9, 0.34, -0.5, 0.1); L(0.24, -0.06 + 0.05 * Math.sin(f + 2.1), 0.44, -0.9, -0.2, 0.2, true, 9, 0.34, -0.5, 0.1); return; }
      if (P.ride) { R(0.27, -0.25 + breath, 0.50, 0.05, 0.1, -0.1, false, 14); L(0.27, -0.25 + breath, 0.50, 0.05, 0.1, -0.1, false, 14); return; }
      if (S.wipe >= 0) { const k = S.wipe; R(lerp(-0.16, 0.30, k), -0.06 - 0.10 * Math.abs(k - 0.5), 0.36, -0.9, 0.7, 0.35, true, 22, 0.50, -0.42, 0.26); L(0.27, -0.33, 0.40, -0.1, 0.1, 0.2, true, 8); return; }
      if (S.guard > 0 && !busyL) {
        if (S.trauma > 0.3 || S.shock) { S.shock = true; R(0.29, -0.15, 0.47, -1.15, 0.15, 0.25, true, 16); L(0.29, -0.13, 0.46, -1.15, 0.15, 0.25, true, 16); }     // a blast: both hands up beside his face, and what did it in plain sight between them
        else { L(0.10, 0.20 + breath, 0.44, 0.0, 1.35, 0.42, true, 13, 0.62, 0.02, 0.36); R(0.25, -0.30 + by, 0.42 + sw * 0.05 * run, -0.15, 0.10, 0.25, true, 10); } return;     // a gust: an arm along the brow, like a brim
      } S.shock = false;
      // a wall in front of him: he puts his hands out before his face finds it
      const s = Math.sin(G.cam.yaw), c = Math.cos(G.cam.yaw), h = P.ground && S.push <= 0 && G.physics && !busyL ? G.physics.cast(P.x, P.y + 1.28, P.z, s, 0, c, 0.82, GROUPS.R_SOLID) : null; S.wall += ((h && Math.abs(h.ny) < 0.5 && !(h.who.thing && !h.who.thing.fixed && h.who.thing.mass < 60) ? 1 : 0) - S.wall) * damp(16, dt);
      if (h && S.wall > 0.4 && Math.abs(h.ny) < 0.5) { wallN.set(h.nx, h.ny, h.nz).normalize(); for (const A of [aR, aL]) { if (A === aR ? busyR : busyL) continue; const o = 0.17 * A.side * (port ? 0.7 : 1); wallP.set(h.x + wallN.x * 0.03 - c * o, h.y + 0.02 * A.side + breath, h.z + wallN.z * 0.03 + s * o); wallP.addScaledVector(wallN, 0.015); plant(A, wallP, wallN, Y1, 18, dt); } return; }
      const a = S.air, hang = P.speed < 0.6 ? 1 : 0, low = -0.030 * hang * (1 - a), amp = run * (0.35 + 0.65 * bobK);      // running they pump, standing they hang just in sight, in the air they go out for balance
      R(0.245 + 0.10 * a - 0.035 * amp * Math.max(0, sw) + S.x * 0.5, -0.212 + low + 0.085 * a + amp * 0.058 * sw + breath + S.y * 0.5 + P.spring * 0.3, 0.42 + amp * 0.115 * sw, -0.18 - 0.55 * amp * Math.max(0, sw) - 0.35 * a, 0.10 - 0.4 * a, 0.62 + 0.5 * amp - 0.5 * a, run < 0.55 || a > 0.3, 15);
      L(0.245 + 0.10 * a - 0.035 * amp * Math.max(0, -sw) - S.x * 0.5, -0.212 + low + 0.085 * a - amp * 0.058 * sw - breath + S.y * 0.5 + P.spring * 0.3, 0.42 - amp * 0.115 * sw, -0.18 - 0.55 * amp * Math.max(0, -sw) - 0.35 * a, 0.10 - 0.4 * a, 0.62 + 0.5 * amp - 0.5 * a, run < 0.55 || a > 0.3, 15);
    },
    /** the grit: gusts, blasts and running through soft sand put it there, time and the back of a glove take it away */
    glass(cam, dt, P) {
      const gust = (G.weather && G.weather.gust) || 0; S.dust = clamp(S.dust + dt * (gust * 0.075 + (P.onSand && P.speed > 4 ? 0.006 : 0) - 0.010), 0.10, 1); S.wiped += dt; if (S.wipe < 0 && S.dust > 0.55 && S.wiped > 9 && S.guard <= 0 && gust < 0.3 && G.dangerK < 0.35 && !P.held && !P.gun && P.aim < 0.1 && !P.mantle && S.tntK < 0.02 && S.gunK < 0.02 && S.hookK < 0.02) S.wipe = 0; if (S.wipe >= 0) { S.wipe += dt / 0.75; if (S.wipe >= 1) { S.wipe = -1; S.wiped = 0; S.dust = 0.12; } }
      const U = lens.material.uniforms; U.k.value = S.dust; U.w.value = S.wipe >= 0 ? S.wipe * 1.15 : -1; U.a.value = cam.aspect; const e = G.env && G.env.look; if (e && e.moon) U.c.value.setRGB(0.10, 0.12, 0.17); else U.c.value.setRGB(0.50, 0.33, 0.18); lens.visible = true;
    },
    legs(cam, P) { const rig = G.rig; if (!rig) return; if (rig !== bodyOf) dressBody(rig); if (!body) return; body.visible = G.cam.pitch > 0.30 && !rig.ragged; if (!body.visible) return; /* he is drawn leaning back a little, or his own chest would hide his boots */ slide.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)); const lb = 0.30, la = 0.07 + lb * cam.position.y - lb * 1.62; body.matrix.set(1, -slide.x * lb, 0, slide.x * la, 0, 1, 0, 0, 0, -slide.z * lb, 1, slide.z * la, 0, 0, 0, 1); body.matrixWorld.copy(body.matrix); },
    dispose() { scene.remove(root); if (body) { scene.remove(body); body.geometry.dispose(); body.material.dispose(); } gritT.dispose(); lens.geometry.dispose(); lens.material.dispose(); for (const m of mats.values()) m.dispose(); },
  };
}
