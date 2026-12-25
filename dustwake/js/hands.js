// hands.js — first person: your own forearms, the rifle, a stick with its fuse lit.
// Empty, they are still his: they swing as he runs, go out when he falls, take hold
// of a ledge, brace on a wall, and come up against a blast or a gust. Looking down
// there is the rest of him. They are drawn squeezed into the nearest sliver of depth so they never poke
// through a wall, and they lag, bob and kick like something with weight.

import * as THREE from 'three';
import { dress, U } from './materials.js';
import { LOOK } from './models.js';
import { damp, lerp, clamp, smooth } from './util.js';
import { GROUPS } from './physics.js';

/** a thing with weight on the end of an arm: it goes where it is sent, late, and a little past it */
class Spring {
  constructor(k = 150, c = 15) { this.k = k; this.c = c; this.x = 0; this.v = 0; }
  to(want, dt) { let n = Math.max(1, Math.ceil(dt / 0.008)); const h = Math.min(dt, 0.1) / n; while (n--) { this.v += ((want - this.x) * this.k - this.v * this.c) * h; this.x += this.v * h; } return this.x; }
}
const bump = (a, b, c, d, t) => smooth(a, b, t) * (1 - smooth(c, d, t));      // up between a and b, down between c and d

// a controller held in the fist: its own axes run along the grip and out of the back of the hand. These turn them into his
const basis = (x, y, z) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(...x), new THREE.Vector3(...y), new THREE.Vector3(...z)));
const GRIPR = basis([0, 0, -1], [1, 0, 0], [0, -1, 0]), GRIPL = basis([0, 0, 1], [-1, 0, 0], [0, -1, 0]), PALM = new THREE.Vector3(0, -0.028, 0.088), BACK = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI), MZ = new THREE.Vector3(0, 0, -1), inR = new THREE.Matrix4(), q4 = new THREE.Quaternion();
const FLIP = new THREE.Matrix4().makeRotationY(Math.PI), rootM = new THREE.Matrix4(), ONE = new THREE.Vector3(1, 1, 1), q3 = new THREE.Quaternion(), el2 = new THREE.Vector3();

export function createHands({ G, scene, models }) {
  const root = new THREE.Group(); root.matrixAutoUpdate = true; scene.add(root); const mats = new Map();
  const own = (o) => { o.traverse((m) => { if (!m.isMesh) return; const s = m.material; if (!mats.has(s)) { const c = new THREE.MeshStandardMaterial({ color: s.color, roughness: s.roughness, metalness: s.metalness, emissive: s.emissive, emissiveIntensity: s.emissiveIntensity }); c.name = s.name; dress(c, { ...(LOOK[s.name] || {}), foot: 0, dust: 0, hands: true, key: 'hand' + s.name }); mats.set(s, c); } m.material = mats.get(s); m.castShadow = false; m.receiveShadow = false; m.frustumCulled = false; m.renderOrder = 30; }); return o; };
  const part = (f, n) => own(models.get(f, n).clone());
  // models point along +z; the lens looks along -z
  const flip = new THREE.Group(); flip.rotation.y = Math.PI; root.add(flip);
  const gun = new THREE.Group(), iron = part('tools', 'rifle_body'), bolt = part('tools', 'rifle_bolt'), lever = part('tools', 'rifle_lever'), hammer = part('tools', 'rifle_hammer'), charm = part('tools', 'rifle_charm'), shells = Array.from({ length: 8 }, (_, i) => part('tools', 'rifle_shell' + i)), boltZ = bolt.position.z; gun.add(iron, bolt, lever, hammer, charm, ...shells); flip.add(gun);
  // a round between his fingers, and the empty ones that go over his shoulder
  const round = part('tools', 'rifle_shell0'), cases = [0, 1, 2].map(() => { const c = part('tools', 'rifle_shell0'), g = new THREE.Group(); c.position.set(0, -0.02, 0); g.add(c); g.visible = false; flip.add(g); return { g, t: 9, v: new THREE.Vector3(), w: new THREE.Vector3() }; }); let nextCase = 0; round.visible = false; flip.add(round);
  const hook = new THREE.Group(), hBody = part('tools', 'hook_body'), hCoil = part('tools', 'hook_coil'), hDial = part('tools', 'hook_dial'); hook.add(hBody, hCoil, hDial); flip.add(hook); const glowM = [], base = []; for (const o of [hCoil, hDial]) o.traverse((m) => { if (m.isMesh) { glowM.push(m.material); base.push(m.material.color.clone()); } });
  // the dial: ticks round it and a needle that shows how much is hanging off the end
  const ink = new THREE.MeshStandardMaterial({ color: 0x1c0d06, roughness: 0.8 }); ink.name = 'dial_ink'; const bb = new THREE.Box3().setFromObject(hDial), bc = bb.getCenter(new THREE.Vector3()), br = (bb.max.x - bb.min.x) / 2, face = new THREE.Group(), needle = new THREE.Group(); face.position.set(bc.x, bc.y, bb.min.z - 0.0012);
  for (let i = -4; i <= 4; i++) { const a = i * 0.5, m = new THREE.Mesh(new THREE.BoxGeometry(br * (i % 2 ? 0.04 : 0.08), br * (i % 2 ? 0.14 : 0.24), 0.0008), ink); m.position.set(Math.sin(a) * br * 0.76, Math.cos(a) * br * 0.76, 0); m.rotation.z = -a; face.add(m); }
  { const n = new THREE.Mesh(new THREE.BoxGeometry(br * 0.075, br * 0.92, 0.001), ink); n.position.y = br * 0.30; const c = new THREE.Mesh(new THREE.CylinderGeometry(br * 0.13, br * 0.13, 0.0014, 12).rotateX(Math.PI / 2), ink); needle.add(n, c); needle.position.z = -0.0008; face.add(needle); } own(face); hook.add(face);
  // an arm is a sleeve and a hand that turns at the wrist. The hands are made one for each thing they hold, already closed on it
  const HELD = { true: ['open', 'fist', 'stick', 'rifleL', 'hookL'], false: ['open', 'fist', 'stick', 'rifleR', 'hookR'] };
  const arm = (left) => { const g = new THREE.Group(), slv = part('gloves', 'sleeve'), hand = new THREE.Group(), as = {}; for (const n of HELD[left]) { const h = (as[n] = part('gloves', 'hand_' + n)); h.userData.at = h.position.clone(); h.userData.turn = h.quaternion.clone(); h.position.set(0, 0, 0); h.quaternion.identity(); h.visible = false; hand.add(h); } g.add(slv, hand); if (left) { slv.scale.x = hand.scale.x = -1; } flip.add(g); return { g, slv, hand, as, now: null, side: left ? -1 : 1, w: new THREE.Vector3(left ? -0.3 : 0.3, -0.6, 0.3), q: new THREE.Quaternion() }; };
  const aR = arm(false), aL = arm(true), show = (A, n) => { if (A.now === n) return; if (A.now) A.as[A.now].visible = false; A.as[n].visible = true; A.now = n; };
  const stick = new THREE.Group(); stick.add(part('tools', 'tnt_stick'), part('tools', 'tnt_fuse')); stick.rotation.y = Math.PI / 2; stick.position.set(0.012, -0.037, 0.078); aR.hand.add(stick); const stickL = new THREE.Group(); stickL.add(part('tools', 'tnt_stick'), part('tools', 'tnt_fuse')); stickL.rotation.copy(stick.rotation); stickL.position.copy(stick.position); stickL.visible = false; aL.hand.add(stickL);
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
  const sp = { rx: new Spring(130, 14), ry: new Spring(130, 14), rz: new Spring(110, 13), y: new Spring(170, 17), x: new Spring(150, 17), back: new Spring(210, 19), up: new Spring(170, 15), roll: new Spring(150, 12), tooth: new Spring(70, 3.2), side: new Spring(70, 3.2) };
  const S = { gunK: 0, shot: 9, wasKick: 0, wasGround: true, fallV: 0, step: 0, lit: 1, cast: 0, toss: 9, thrown: 0, out: true,  hookK: 0, sway: 0, tntK: 0, x: 0, y: 0, bob: 0, kick: 0, load: 0, dust: 0.12, wipe: -1, guard: 0, push: 0, had: null, trauma: 0, air: 0, wall: 0, clock: 0, wiped: 0 }, t = new THREE.Vector3(), fw = new THREE.Vector3(), el = new THREE.Vector3(), q = new THREE.Quaternion(), eu = new THREE.Euler(0, 0, 0, 'YXZ'), inv = new THREE.Matrix4(), Z = new THREE.Vector3(0, 0, 1), wallP = new THREE.Vector3(), wallN = new THREE.Vector3(), Y1 = new THREE.Vector3(0, 1, 0), X1 = new THREE.Vector3(1, 0, 0), mm = new THREE.Matrix4(), va = new THREE.Vector3(), vb = new THREE.Vector3();
  const place = (o, x, y, z, rx = 0, ry = 0, rz = 0) => { o.position.set(-x, y, z); o.rotation.set(rx, ry, rz, 'YXZ'); };
  /** what moves on the rifle: the lever, the bolt, the hammer, the tooth on its cord, the rounds on the stock, and the empty one on its way out */
  function works(dt, W, cyc, ru, tooth, side) {
        lever.rotation.x = -1.02 * cyc; bolt.position.z = boltZ - 0.046 * smooth(0.18, 0.95, cyc); hammer.rotation.x = -0.62 * (S.shot < 0.62 ? smooth(0.16, 0.27, S.shot) : 1) * (W.ammo > 0 || S.shot < 0.62 ? 1 : 0.0);
        charm.rotation.set(sp.tooth.to(tooth, dt), 0, sp.side.to(side, dt), 'YXZ');
        const spare = W.reload > 0 ? W.spare - Math.floor(Math.min(3, Math.min(W.maxAmmo - W.ammo, W.spare)) * smooth(0.15, 0.80, ru)) : W.spare; for (let i = 0; i < 8; i++) shells[i].visible = i < spare; gun.updateMatrix();
        if (!S.out && S.shot > 0.215) { S.out = true; const c = cases[nextCase++ % 3]; c.t = 0; c.g.position.set(0.004, 0.078, 0.060).applyMatrix4(gun.matrix); c.v.set(-0.95 - Math.random() * 0.4, 1.75 + Math.random() * 0.4, -0.50); c.w.set(9 + Math.random() * 8, 3, 14 + Math.random() * 9); c.g.rotation.set(Math.PI / 2, 0, 0); }
  }
  function empties(dt) { for (const c of cases) { c.t += dt; c.g.visible = c.t < 0.9; if (c.g.visible) { c.v.y -= 9.8 * dt; c.g.position.addScaledVector(c.v, dt); c.g.rotation.x += c.w.x * dt; c.g.rotation.z += c.w.z * dt; } } }
  /** a wrist at a place (right, up, ahead, in metres from the eye) with the hand turned so, the elbow wherever elbows go. r: how fast it gets there */
  function put(A, x, y, z, rx, ry, rz, open, r, dt, ex = 0.30, ey = -0.52, ez = 0.02) {
    t.set(-x, y, z); q.setFromEuler(eu.set(rx, ry * A.side, rz * A.side, 'YXZ')); bend(A, q, open, r, dt, ex, ey, ez);
  }
  function bend(A, turn, open, r, dt, ex, ey, ez) {
    const k = r > 90 ? 1 : damp(r, dt); A.w.lerp(t, k); A.q.slerp(turn, k); A.g.position.copy(A.w); el.set(-ex * A.side, ey, ez).sub(A.w).negate().normalize(); A.slv.quaternion.setFromUnitVectors(Z, el); A.hand.quaternion.copy(A.q); show(A, open === true ? 'open' : open || 'fist'); A.g.visible = true;
  }
  /** an open hand on a place in the world: n is out of the surface, f is where the fingers point */
  function plant(A, at, n, f, r, dt) {
    va.copy(at).applyMatrix4(inv); const L = va.length(); if (L > 0.72) va.multiplyScalar(0.72 / L); t.copy(va); va.copy(n).transformDirection(inv); vb.copy(f).transformDirection(inv); vb.addScaledVector(va, -vb.dot(va)).normalize(); fw.crossVectors(va, vb); mm.makeBasis(fw, va, vb); bend(A, q.setFromRotationMatrix(mm), true, r, dt, 0.32, -0.50, -0.02);
  }
  return {
    root, state: S,
    /** where the barrel ends, in the world */
    muzzle(o) { return o.set(0, 0.055, 0.87).applyMatrix4(iron.matrixWorld); }, tip(o) { return o.set(-0.004, 0.030, 0.180).applyMatrix4((G.xr ? stickL : stick).matrixWorld); }, hookTip(o) { return o.set(0, 0.038, 0.64).applyMatrix4(hBody.matrixWorld); },
    draw(cam, dt, P, W, { on, tnt, look, ads }) {
      U.uPress.value = 1; stickL.visible = false; root.visible = on; if (!on && body) body.visible = false; if (!on) { S.gunK = S.tntK = S.hookK = 0; return; }
      const free = !P.held && !tnt && !P.mantle && P.alive, hookOn = W.hookOut && free, gunOn = W.rifle && !W.hookOut && !G.polite && free; S.hookK += ((hookOn && S.gunK < 0.3 ? 1 : 0) - S.hookK) * damp(hookOn ? 9 : 14, dt); S.gunK += ((gunOn && S.hookK < 0.3 ? 1 : 0) - S.gunK) * damp(gunOn ? 8 : 14, dt); S.tntK += ((tnt ? 1 : 0) - S.tntK) * damp(12, dt); S.kick = W.kick; S.ads = (S.ads || 0) + ((ads ? 1 : 0) - (S.ads || 0)) * damp(12, dt);
      // where the weight is going: the lens turning, his feet, the ground coming up
      const m = Math.min(1, P.speed / 6), b = P.phase * Math.PI, quiet = 1 - 0.82 * S.ads, sn = Math.sin(P.yaw), cn = Math.cos(P.yaw), across = clamp((P.vel.x * -cn + P.vel.z * sn) / 6, -1, 1), sw = Math.sin(b), bobK = G.save.bob ?? 1;
      if (!P.ground) S.fallV = Math.min(S.fallV, P.vel.y); else if (!S.wasGround) { const h = clamp(-S.fallV / 9, 0, 1.4); sp.y.v -= 1.25 * h; sp.rx.v += 2.6 * h; S.fallV = 0; } S.wasGround = P.ground; const foot = Math.floor(P.phase); if (foot !== S.step) { S.step = foot; if (P.ground && m > 0.2) { sp.y.v -= 0.16 * m * quiet * bobK; sp.rz.v += (foot % 2 ? 0.35 : -0.35) * m * quiet * bobK; } }
      S.x = sp.x.to(clamp(-look.x * 1.5, -0.085, 0.085) * quiet, dt); S.y = sp.y.to(clamp(look.y * 1.3, -0.065, 0.065) * quiet + clamp(-P.vel.y * 0.004, -0.04, 0.05) * (P.ground ? 0 : 1), dt); const ty = sp.ry.to(clamp(-look.x * 2.2, -0.16, 0.16) * quiet, dt), tx = sp.rx.to(clamp(-look.y * 1.7, -0.12, 0.12) * quiet, dt), tz = sp.rz.to((clamp(-look.x * 1.5, -0.12, 0.12) + across * 0.055) * quiet, dt);
      const bx = sw * 0.012 * m * quiet * bobK, by = -Math.abs(Math.cos(b)) * 0.013 * m * quiet * bobK, fall = 0, air = Math.sin(S.clock * 1.5), idle = (1 - m) * (0.35 + 0.65 * quiet);
      root.position.copy(cam.position); root.quaternion.copy(cam.quaternion);
      // is he standing in the shade of something? the hills are in the light already, houses and wrecks are not
      if (G.physics && (S.cast -= dt) < 0) { S.cast = 0.09; const d = U.uSunDir.value; S.lit = d.y > 0.02 && G.physics.cast(cam.position.x, cam.position.y, cam.position.z, d.x, d.y, d.z, 70, GROUPS.R_SOLID, P.held) ? 0.06 : 1; } U.uHeld.value += (S.lit - U.uHeld.value) * damp(9, dt);

      // ── the rifle ──
      if (W.kick > S.wasKick + 0.3) { S.shot = 0; S.out = false; sp.back.v += 2.5; sp.up.v += 3.0; sp.roll.v += (Math.random() - 0.65) * 2.2; sp.tooth.v += 9; sp.side.v += 5; } S.wasKick = W.kick; S.shot += dt;
      const k = 1 - S.gunK, back = sp.back.to(0, dt), up = sp.up.to(0, dt), rock = sp.roll.to(0, dt), port = cam.aspect < 1 ? 1 : 0, cyc = bump(0.13, 0.27, 0.33, 0.50, S.shot), ru = W.reload > 0 ? clamp(1 - W.reload / 1.15, 0, 1) : 0, r = W.reload > 0 ? bump(0, 0.17, 0.84, 1, ru) : 0;
      const side = lerp(lerp(0.158, 0.105, port), 0, S.ads), dn = lerp(-0.168, -0.0795, S.ads), ahead = lerp(0.415, 0.185, S.ads), carry = (1 - S.ads) * m * (P.ground ? 1 : 0.4);
      gun.visible = S.gunK > 0.02; if (gun.visible) {
        place(gun, side + bx + S.x - r * 0.055 - cyc * 0.010, dn + by + S.y - k * 0.42 + air * 0.0016 * idle - r * 0.030 - cyc * 0.012 - carry * 0.012 + up * 0.10, ahead - back - r * 0.02, -up * 0.55 - tx + k * 0.75 - r * 0.42 + cyc * 0.060 + carry * 0.035 + 0.004 * air * idle - 0.0092 * S.ads, ty - 0.016 * (1 - S.ads) + r * 0.20 + carry * 0.05, tz - 0.035 * (1 - S.ads) - r * 0.62 + rock * 0.5 + cyc * 0.085 - k * 0.35);
        works(dt, W, cyc, ru, -(tx * 3 + S.y * 4 - r * 0.42) + sw * 0.16 * m, -gun.rotation.z + sw * 0.22 * m + ty * 2);
      } empties(dt);

      // ── the skyhook ──
      const load = W.load01 || 0, hk0 = 1 - S.hookK, zap = W.hookKick || 0; S.sway += ((W.holding ? 1 : 0) - S.sway) * damp(8, dt); hook.visible = S.hookK > 0.02; if (hook.visible) {
        const j = W.holding ? (Math.random() - 0.5) * 0.0022 * (0.5 + load) : 0; place(hook, side + 0.012 + bx + S.x + j, -0.178 + by + S.y - hk0 * 0.45 + air * 0.0018 * idle - 0.016 * S.sway * load, 0.31 - zap * 0.09 + 0.03 * S.sway, -zap * 0.18 - tx + hk0 * 0.7 + 0.045 * S.sway * load + carry * 0.03, ty * 1.1 + 0.03, tz * 1.1 + j * 6 - 0.03 - hk0 * 0.3); hook.updateMatrix();
        const g = (W.holding ? 1.5 + Math.random() * 0.4 : W.ready ? 0.85 : 0.40) + zap * 2; glowM.forEach((q, i) => { q.emissiveIntensity = /dial/.test(q.name) ? 0.24 + 0.16 * g : g * 1.5; q.color.copy(base[i]).multiplyScalar(0.6 + 0.3 * g); });
      }
      S.needle = (S.needle ?? -2) + ((W.holding ? -1.6 + 3.5 * Math.min(1, load) : -2) - (S.needle ?? -2)) * damp(7, dt); needle.rotation.z = S.needle + (W.holding ? (Math.random() - 0.5) * 0.10 : 0);

      // ── the hands on them ──
      aR.g.visible = aL.g.visible = false; let busyR = false, busyL = false;
      const grip = (A, g, n, ex = 0.36, ey = -0.40, ez = -0.12) => { const u = A.as[n].userData; t.copy(u.at).applyMatrix4(g); q.copy(u.turn).premultiply(q3.setFromRotationMatrix(g)); bend(A, q, n, 99, dt, ex, ey, ez); };
      if (gun.visible) {
        lever.updateMatrix(); mm.compose(el2.copy(lever.position), q3.setFromAxisAngle(X1, -0.62 * cyc), ONE).multiply(inv.makeTranslation(-lever.position.x, -lever.position.y, -lever.position.z)).premultiply(gun.matrix); if (r < 0.02) grip(aR, mm, 'rifleR', 0.36, -0.36, -0.14);
        else {       // his right hand goes for a round, and thumbs it into the side: once, and again, and again
          const beat = clamp((ru - 0.10) / 0.74, 0, 0.999) * 3, u = beat % 1, inn = bump(0.18, 0.62, 0.74, 1, u); t.set(-0.105, -0.115, 0.010).lerp(el2.set(-0.062, 0.004, 0.030), inn).applyMatrix4(gun.matrix); if (ru < 0.12 || ru > 0.84) { const u2 = aR.as.rifleR.userData; t.lerp(el2.copy(u2.at).applyMatrix4(gun.matrix), ru < 0.12 ? 1 - ru / 0.12 : (ru - 0.84) / 0.16); }
          q.setFromEuler(eu.set(-0.30, 0.55, 0.75, 'YXZ')).premultiply(q3.setFromRotationMatrix(gun.matrix)); bend(aR, q, 'fist', 40, dt, 0.36, -0.44, -0.06);
          round.visible = u > 0.10 && u < 0.72 && ru > 0.10 && ru < 0.84; if (round.visible) { round.position.set(0.018, -0.040, 0.112).applyQuaternion(aR.q).add(aR.w); round.quaternion.copy(aR.q).multiply(q3.setFromAxisAngle(X1, Math.PI / 2)); }
        }
        grip(aL, gun.matrix, 'rifleL', 0.30, -0.46, 0.02); aR.g.visible = S.ads < 0.6; busyR = busyL = true;      // eye to the sights, his thumb is behind the lens
      } else if (hook.visible) { grip(aR, hook.matrix, 'hookR', 0.36, -0.40, -0.12); grip(aL, hook.matrix, 'hookL', 0.32, -0.46, 0.02); busyR = busyL = true; } if (!(W.reload > 0) || !gun.visible) round.visible = false;

      // ── a stick: up beside his face, then over and gone ──
      if (W.live.size > S.thrown && S.tntK > 0.4) S.toss = 0; S.thrown = W.live.size; S.toss += dt; stick.visible = S.tntK > 0.03 && S.toss > 0.34 && tnt;
      if (S.toss < 0.34) { const u = S.toss / 0.34, e = 1 - (1 - u) * (1 - u); put(aR, lerp(0.21, -0.04, e), lerp(-0.02, -0.30, e * e), lerp(0.36, 0.52, Math.sin(Math.PI * Math.min(1, u * 1.2) * 0.5)), lerp(-1.0, 0.75, e), lerp(0, 0.5, e), lerp(1.2, 0.3, e), true, 99, dt, 0.36, -0.36, 0.02); busyR = true; }
      else if (stick.visible) { const u = S.tntK; put(aR, lerp(0.30, 0.215, port ? 1 : 0.55) * (port ? 0.62 : 1) + bx + S.x * 0.6, -0.42 + 0.265 * u + by + S.y * 0.7 + air * 0.002, 0.37 + 0.02 * u + 0.07 * port, -0.30 - 0.30 * u + tx * 0.6, 0.34 + ty, 1.32 + tz, 'stick', 99, dt, 0.36, -0.46, 0.04); busyR = true; }
      inv.copy(flip.matrixWorld.copy(mm.multiplyMatrices(rootM.compose(cam.position, cam.quaternion, ONE), FLIP))).invert(); this.empty(cam, dt, P, W, busyR, busyL, bx, by, m, b, port); this.glass(cam, dt, P); this.legs(cam, P);
      flip.updateMatrixWorld(true); root.updateMatrixWorld(true); },

    /** in the goggles his hands are where yours are, and what is in them points where you point it. Take the fore end with
     *  the other hand and the barrel runs from one to the other. X is xr.js */
    held(X, dt, P, W, { on, tnt }) {
      root.visible = on; lens.visible = false; U.uPress.value = 0; if (body) body.visible = false; if (!on) return; S.clock += dt;
      root.position.copy(X.head); root.quaternion.setFromAxisAngle(Y1, X.bodyYaw + Math.PI); root.updateMatrixWorld(true); inR.copy(flip.matrixWorld).invert();
      if (G.physics && (S.cast -= dt) < 0) { S.cast = 0.09; const d = U.uSunDir.value; S.lit = d.y > 0.02 && G.physics.cast(X.head.x, X.head.y, X.head.z, d.x, d.y, d.z, 70, GROUPS.R_SOLID, P.held) ? 0.06 : 1; } U.uHeld.value += (S.lit - U.uHeld.value) * damp(9, dt);
      const free = !P.held && P.alive && !P.mantle, hookOn = W.hookOut && free, gunOn = W.rifle && !W.hookOut && !G.polite && free, hr = X.right, hl = X.left; for (const h of [hl, hr]) { h.m.multiplyMatrices(inR, h.grip.matrixWorld).decompose(h.at, h.q, h.s); h.rq.setFromRotationMatrix(mm.multiplyMatrices(inR, h.ray.matrixWorld)); }
      if (W.kick > S.wasKick + 0.3) { S.shot = 0; S.out = false; sp.back.v += 1.9; sp.up.v += 2.4; sp.roll.v += (Math.random() - 0.65) * 1.4; sp.tooth.v += 9; sp.side.v += 5; X.pulse(hr, 1, 90); if (S.two > 0.5) X.pulse(hl, 0.7, 70); } S.wasKick = W.kick; S.shot += dt;
      const back = sp.back.to(0, dt), up = sp.up.to(0, dt), rock = sp.roll.to(0, dt), cyc = bump(0.13, 0.27, 0.33, 0.50, S.shot), ru = W.reload > 0 ? clamp(1 - W.reload / 1.15, 0, 1) : 0; gun.visible = !!gunOn && !!hr.src; hook.visible = !!hookOn && !!hr.src; stick.visible = round.visible = false;
      const tool = gun.visible ? gun : hook.visible ? hook : null, nR = gun.visible ? 'rifleR' : 'hookR', nL = gun.visible ? 'rifleL' : 'hookL';
      if (tool) {
        const palm = (A, n, o) => { const u = A.as[n].userData; return o.copy(PALM).applyQuaternion(u.turn).add(u.at); }, pR = palm(aR, nR, va), pL = palm(aL, nL, vb); q.copy(hr.rq).multiply(BACK); t.copy(pL).sub(pR).applyQuaternion(q); const span = t.length(); el.copy(hl.at).sub(hr.at); fw.copy(t).add(hr.at);
        const near = hl.src && !tnt && fw.distanceTo(hl.at) < (S.hold ? 0.34 : 0.17); if (near && !S.hold) X.pulse(hl, 0.35, 25); S.hold = near; S.two = (S.two || 0) + ((near ? 1 : 0) - (S.two || 0)) * damp(14, dt); if (S.two > 0.01 && el.length() > 0.08) { q3.setFromUnitVectors(t.divideScalar(span), el.normalize()); q4.identity().slerp(q3, S.two); q.premultiply(q4); }
        tool.quaternion.copy(q); tool.position.copy(hr.at).sub(t.copy(pR).applyQuaternion(q)); tool.updateMatrix();      // where it points before it kicks is where the shot goes
        mm.multiplyMatrices(flip.matrixWorld, tool.matrix); X.aim.position.set(0, gun.visible ? 0.055 : 0.038, 0.12).applyMatrix4(mm); X.dir.set(0, 0, 1).transformDirection(mm); X.aim.quaternion.setFromUnitVectors(MZ, X.dir);
        if (gun.visible) { gun.quaternion.multiply(q3.setFromEuler(eu.set(-up * 0.45, 0, rock * 0.3))); gun.position.addScaledVector(t.copy(X.dir).transformDirection(inR), -back * 0.8); gun.updateMatrix(); works(dt, W, Math.max(cyc, W.reload > 0 ? bump(0, 0.17, 0.84, 1, ru) * 0.9 : 0), ru, 0, -gun.rotation.z); }
        else { const load = W.load01 || 0, zap = W.hookKick || 0; if (W.holding) { hook.position.x += (Math.random() - 0.5) * 0.002 * load; S.hum = (S.hum || 0) - dt; if (S.hum <= 0) { S.hum = 0.1; X.pulse(hr, 0.10 + 0.25 * load, 60); } } hook.updateMatrix(); const g = (W.holding ? 1.5 + Math.random() * 0.4 : W.ready ? 0.85 : 0.40) + zap * 2; glowM.forEach((x, i) => { x.emissiveIntensity = /dial/.test(x.name) ? 0.24 + 0.16 * g : g * 1.5; x.color.copy(base[i]).multiplyScalar(0.6 + 0.3 * g); }); S.needle = (S.needle ?? -2) + ((W.holding ? -1.6 + 3.5 * Math.min(1, load) : -2) - (S.needle ?? -2)) * damp(7, dt); needle.rotation.z = S.needle; }
      } else { S.two = 0; S.hold = false; X.aim.position.setFromMatrixPosition(hr.ray.matrixWorld); X.dir.set(0, 0, -1).transformDirection(hr.ray.matrixWorld); X.aim.quaternion.setFromUnitVectors(MZ, X.dir); } empties(dt);
      for (const [A, h, n] of [[aR, hr, nR], [aL, hl, nL]]) {
        const take = tool && (A === aR || S.two > 0.5); if (!h.src) { A.g.visible = false; continue; }
        if (take) { const u = A.as[n].userData; t.copy(u.at).applyMatrix4(tool.matrix); q.copy(u.turn).premultiply(q3.setFromRotationMatrix(tool.matrix)); bend(A, q, n, 99, dt, 0.27, -0.50, -0.06); }
        else { q.copy(h.q).multiply(A === aR ? GRIPR : GRIPL); t.copy(PALM).applyQuaternion(q).negate().add(h.at); const st = A === aL && tnt; bend(A, q, st ? 'stick' : h.b.squeeze || h.b.trigger ? 'fist' : 'open', 99, dt, 0.27, -0.50, -0.06); }
      }
      X.two = S.two || 0; stickL.visible = !!tnt && !!hl.src; this.legs(G.camera, P); flip.updateMatrixWorld(true); root.updateMatrixWorld(true);
    },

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
        else { L(0.06, 0.255 + breath, 0.44, 0.0, 1.35, 0.42, true, 13, 0.62, 0.02, 0.36); R(0.25, -0.30 + by, 0.42 + sw * 0.05 * run, -0.15, 0.10, 0.25, true, 10); } return;     // a gust: an arm along the brow, like a brim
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
