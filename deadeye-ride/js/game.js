// game.js: Deadeye Express, the first ride. One thumb: tap to shoot, hold to paint, duck to load.
import * as THREE from 'three';
import { loadFiles, makeMan, makeHorse, makeCar, Pile, flutter } from './parts.js';
import { createStage, CAT, STYLES, TITLES } from './stage.js';
import { createWorm } from './worm.js';
import { pickQuality } from '../../dustwake/js/quality.js';
import { clamp, lerp, smooth, damp, rng } from '../../dustwake/js/util.js';
import { createSound } from './sound.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), RIDE = 62;
export async function createGame({ canvas, ui, quality = 'auto', style = 'noon', on = () => {}, hold = false, touch = matchMedia('(pointer: coarse)').matches }) {
  const Q = { ...pickQuality(quality, touch), bake: 512 }, files = await loadFiles(on), stage = createStage(canvas, Q, files), { scene, camera, own, puff } = stage, sound = createSound(), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ── the train ── the car he stands on is at 0
  const train = new THREE.Group(); scene.add(train); const cars = []; let z = 0; const GAP = 0.75;
  for (const [i, k] of ['box', 'flat', 'coach', 'tender', 'loco'].entries()) { const c = makeCar(k, i + 1), L = c.userData.len; if (i === 0) z = 0; else z += cars[i - 1].userData.len / 2 + GAP + L / 2; c.position.z = z; c.userData.z = z; train.add(c); cars.push(c); }
  const last = makeCar('box', 8); last.position.z = -(cars[0].userData.len / 2 + GAP + last.userData.len / 2); last.userData.z = last.position.z; train.add(last); own(train, CAT.train);
  const TOP = cars[0].userData.top, LOCO = cars[4].position.z, STACK = V(0, 4.7, LOCO + 3.6), BELL = V(-1.12, 4.35, cars[1].position.z + 3.9);
  { const p = new Pile(77); p.cyl(0, 0.16, 0, 0.26, 0.13, 0.30, 0xd8a63c, 'y', 18).cyl(0, 0.0, 0, 0.29, 0.26, 0.06, 0xd8a63c, 'y', 18).cyl(0, -0.04, 0, 0.05, 0.05, 0.10, 0x3a2a14, 'y', 8).box(0.36, -0.2, 0, 0.05, 0.9, 0.05, 0x2b2724).box(-0.36, -0.2, 0, 0.05, 0.9, 0.05, 0x2b2724).box(0, 0.35, 0, 0.8, 0.05, 0.05, 0x2b2724).box(0, -0.66, 0, 0.78, 0.05, 0.05, 0x2b2724).box(0, -1.9, 0, 0.10, 2.5, 0.10, 0x5a3a20); const m = new THREE.Mesh(p.done(), cars[4].children[cars[4].children.length - 1].material); m.position.copy(BELL); m.castShadow = true; train.add(m); own(m, CAT.hot); }

  // ── him ──
  const hero = makeMan(files, 'hero'); hero.root.position.set(0.16, TOP, 0.95); train.add(hero.root); own(hero.root, CAT.hero); hero.root.traverse((m) => { if (m.isMesh) m.userData.both = true; });
  const eyeM = new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 1.7, 0.25) }), eyeG = new THREE.SphereGeometry(0.022, 8, 6);
  function eyes(b, list) { for (const [x, y, zz] of list) { const m = new THREE.Mesh(eyeG, eyeM); m.position.set(x, y, zz); m.userData.eye = true; b.add(m); } }

  // ── them ──
  const WHO = ['red', 'tan', 'blue'], COAT = ['bay', 'black', 'dun', 'grey', 'roan'], pool = [];
  function body(i) { const m = makeMan(files, WHO[i % 3], i % 4 === 1 ? 'rifle' : 'pistol'), h = makeHorse(COAT[i % 5]), g = new THREE.Group(); g.add(h.root, m.root); scene.add(g); own(m.root, CAT.foe); own(h.root, CAT.horse); eyes(m.B.head, [[0.034, 0.09, 0.105], [-0.034, 0.09, 0.105]]); eyes(h.B.head, [[0.088, -0.02, 0.14], [-0.088, -0.02, 0.14]]); g.visible = false; const F = { i, m, h, g, on: false }; pool.push(F); return F; }
  for (let i = 0; i < 9; i++) body(i);
  const worm = createWorm(stage, files);

  // ── the state of things ──
  const G = { state: 'title', t: 0, S: 40, v: 24, rounds: 6, bounty: 0, hats: 3, meter: 1, dead: 0, duck: 0, ducking: false, load: 0, slow: 1, marks: [], painting: false, firing: 0, kills: 0, shots: 0, hit: 0, shake: 0, kick: 0, combo: 0, comboT: 0, msg: '', msgT: 0, base: style, whistle: 0, sway: 0, best: 0, why: '' };
  let shotsIn = [], foes = [], script = [], popups = [], tracers = [], aim = V(0, 0, 1), aimT = 0, R = rng(7), wormA = null, W = 390, H = 700, dpr = 1, realT = 0, safe = { t: 0, b: 0 };
  const g2 = ui.getContext('2d'), v1 = V(), v2 = V(), v3 = V(), q1 = new THREE.Quaternion();
  const say = (m, s = 2.4) => { G.msg = m; G.msgT = s; };
  const wx = (p, o) => o.copy(p).applyMatrix4(train.matrixWorld);

  function start() { for (const f of pool) { f.on = false; f.g.visible = false; } foes = []; shotsIn = []; popups = []; Object.assign(G, { state: 'play', t: 0, rounds: 6, bounty: 0, hats: 3, meter: 1, duck: 0, ducking: false, slow: 1, marks: [], painting: false, firing: 0, kills: 0, shots: 0, combo: 0, whistle: 0, why: '', hit: 0 }); R = rng(11); wormA = null; worm.root.visible = false; stage.setStyle(G.base);
    script = [[0.4, 'ride', 1, 10.9, 3.36], [0.5, 'say', 'TAP A RIDER'], [3.2, 'ride', -1, 12.8, 3.62], [5.0, 'ride', 1, 15.7, 4.15], [5.6, 'ride', -1, 10, 3.44], [3.6, 'say', 'GOLD BULLETS GO BACK: TAP THEM'], [9.5, 'say', 'RED ONES DO NOT. DUCK. IT LOADS TOO'], [9.0, 'roof', 0], [11.0, 'ride', 1, 11.8, 3.62], [12.0, 'ride', -1, 16.6, 4.5], [15, 'say', 'HOLD AND DRAG ACROSS THEM'], [15.0, 'ride', 1, 10.9, 3.27], [15.3, 'ride', -1, 11.8, 3.53], [15.6, 'ride', 1, 16.6, 4.68], [15.9, 'ride', -1, 17.5, 4.15], [16.2, 'ride', 1, 23.2, 4.5],
      [22, 'roof', 0], [23, 'ride', -1, 10.9, 3.44], [25, 'ride', 1, 14.7, 3.8], [26, 'roof', 0], [28, 'say', 'THE BELL BOUNCES A BULLET'], [28.5, 'ride', 1, 10, 3.36], [29, 'ride', -1, 13.7, 3.8], [31, 'ride', 1, 18.5, 4.32], [34, 'roof', 0], [35, 'ride', -1, 10.9, 3.44], [35.5, 'ride', 1, 11.8, 3.44], [36, 'ride', -1, 17.5, 4.5], [36.5, 'ride', 1, 18.5, 4.68], [40, 'say', 'TOO MANY. PULL THE WHISTLE'], [40, 'lever'], [40, 'ride', 1, 10, 3.44], [40.4, 'ride', -1, 10.9, 3.44], [40.8, 'ride', 1, 15.7, 4.15], [41.2, 'ride', -1, 16.6, 4.32], [41.6, 'ride', 1, 22.3, 4.85], [42, 'ride', -1, 23.2, 4.68],
      [50, 'ride', 1, 10.9, 3.36], [50.5, 'roof', 0], [51.5, 'ride', -1, 12.8, 3.62], [53, 'ride', 1, 16.6, 4.15], [54, 'roof', 0]].map((e) => ({ t: e[0], k: e[1], a: e.slice(2) })); }
  function spawn(kind, side = 1, slot = 14, x = 4) {
    const f = pool.find((q) => !q.on); if (!f) return null; Object.assign(f, { on: true, kind, side, slot, x: side * x, x0: side * (x + 2.5), z: kind === 'ride' ? -7 : cars[2].position.z + 5, y: 0, st: 'in', t: 0, u: Math.random(), aimT: 0, wait: (kind === 'ride' ? 1.7 : 1.2) + R() * 1.5, sway: R() * 6, tell: 0, hat: true, vx: 0, vy: 0, vz: 0, spin: 0, hp: 1, mv: 0 });
    f.g.visible = true; f.h.root.visible = kind === 'ride'; f.m.root.visible = true; f.m.B.hat.scale.setScalar(1); f.m.root.position.set(0, kind === 'ride' ? 0.62 : 0, kind === 'ride' ? -0.10 : 0); f.m.root.quaternion.identity(); f.g.rotation.set(0, 0, 0); if (kind === 'roof') { f.x = f.x0 = (R() - 0.5) * 0.7; f.y = cars[2].userData.top; } foes.push(f); return f;
  }
  const chest = (f, o) => { f.m.B.chest.getWorldPosition(o); return o; }, alive = (f) => f.st === 'in' || f.st === 'ride' || f.st === 'aim';
  const px = (p, o) => { o.copy(p).project(camera); o.x = (o.x * 0.5 + 0.5) * W; o.y = (0.5 - o.y * 0.5) * H; return o; };
  /** who is under the thumb; the pick grows a little for the small ones */
  function pick(x, y, r = 50) { let best = null, bd = 1e9; for (const f of foes) { if (!alive(f)) continue; const p = px(chest(f, v1), v2); if (p.z > 1) continue; const h = 150 * (H / 900) * 12 / Math.max(5, f.z + 3.4), dx = Math.abs(p.x - x), dy = p.y - y; const d = Math.hypot(Math.max(0, dx - h * 0.22), dy > 0 ? Math.max(0, dy - h * 0.42) : Math.max(0, -dy - h * 0.55)); if (d < r && d < bd) { bd = d; best = { f, head: dy > h * 0.14 && dx < h * 0.2 }; } } return best; }
  const bellAt = () => px(wx(BELL, v3), v2);

  function muzzle() { hero.gun.getWorldPosition(v3); hero.gun.getWorldQuaternion(q1); return v3.add(v1.set(0, -0.36, 0.06).applyQuaternion(q1)); }
  function fire(to, f, head, o = {}) {
    G.shots++; const dir = v2.copy(to).sub(train.position); dir.sub(hero.root.position).sub(v1.set(0, 1.42, 0)); aim.copy(dir).normalize(); aimT = 0.7; pose(0); train.updateMatrixWorld(true); const m = muzzle().clone(); for (let i = 0; i < 3; i++) puff(m.x + aim.x * i * 0.16, m.y + aim.y * i * 0.16, m.z + aim.z * i * 0.16, aim.x * 6, aim.y * 6, aim.z * 6 + G.v, 0.12, 0.30 - i * 0.05, 0.09, new THREE.Color(16, 7, 1.8), 1, { hot: 1 }); for (let i = 0; i < 4; i++) puff(m.x, m.y, m.z, aim.x * (2 + i) + (Math.random() - 0.5), 0.6 + aim.y * 2, aim.z * (2 + i) + G.v * 0.9, 0.08, 0.5, 0.7, 0xd8d0c4, 0.28); stage.env.burst(m.x + aim.x, m.y + 0.5, m.z + aim.z, stage.night ? 16 : 5, 0.12); tracers.push({ a: m, b: to.clone(), t: 0.09, v: G.v }); G.kick = 1; G.shake = Math.max(G.shake, 0.25); sound.shot(o.soft ? 0.7 : 1);
    if (f) down(f, head, dir);
    else { for (let i = 0; i < 5; i++) puff(to.x, to.y, to.z, (Math.random() - 0.5) * 4, 1 + Math.random() * 3, (Math.random() - 0.5) * 4, 0.1, 0.8, 0.6, 0xc49a68, 0.5); }
  }
  function down(f, head, d) { if (!alive(f)) return; const w = f.kind === 'ride'; f.st = 'shot'; f.t = 0; f.tell = 0; f.vx = Math.sign(w ? f.side : d.x || 1) * (w ? 1.6 : 4.2); f.vy = w ? 2.6 : 3.4; f.vz = w ? -2 : 1; f.spin = (Math.random() - 0.5) * 3; f.head = head; const c = chest(f, V()); for (let i = 0; i < 7; i++) puff(c.x, c.y, c.z, (Math.random() - 0.5) * 5 + d.x * 0.1, Math.random() * 3, G.v * 0.8 + Math.random() * 5, 0.08, 0.55, 0.5, 0xb08058, 0.6);
    G.kills++; G.comboT = 1.8; G.combo++; const pay = (head ? 200 : 100) * Math.min(6, G.combo); G.bounty += pay; G.meter = Math.min(1, G.meter + 0.22); popups.push({ p: c, t: 0, s: `$${pay}`, big: head || G.combo > 2, v: G.v }); if (head) { sound.ping(0.5); hatOff(f); } }
  const flying = []; function hatOff(f) { const h = f.m.B.hat; h.scale.setScalar(0.001); const p = V(); f.m.B.head.getWorldPosition(p); flying.push({ p, vy: 5, vz: G.v * 0.7, t: 0 }); }
  function shoot(x, y) {
    if (G.duck > 0.5) return; { let b = null, bd = 62; for (const q of shotsIn) { if (!q.gold) continue; const p = px(wx(q.p, v3), v2), d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; b = q; } } if (b) { sendBack(b); return; } } if (G.rounds <= 0) { sound.click(); say('DUCK TO LOAD', 1.2); return; } G.rounds--; if (G.rounds === 0) say('EMPTY. DUCK', 1.4); const b = bellAt(); if (b.z < 1 && Math.hypot(b.x - x, b.y - y) < 26 && !pick(x, y, 8)) { fire(wx(BELL, V()), null); ring(); return; }
    const h = pick(x, y); if (h) { fire(h.head ? h.f.m.B.hat.getWorldPosition(V()) : chest(h.f, V()), h.f, h.head); return; }
    v1.set(x / W * 2 - 1, 1 - y / H * 2, 0.5).unproject(camera).sub(camera.position).normalize(); const t = v1.y < -0.02 ? Math.min(60, (camera.position.y - 0.2) / -v1.y) : 60; fire(V().copy(camera.position).addScaledVector(v1, t), null); G.combo = 0; }
  function ring() { sound.bell(); const from = wx(BELL, V()), l = foes.filter(alive).map((f) => ({ f, d: chest(f, V()).distanceTo(from) })).sort((a, b) => a.d - b.d).slice(0, 2); l.forEach(({ f }, i) => { const c = chest(f, V()); tracers.push({ a: from.clone(), b: c, t: 0.22 + i * 0.06, v: G.v, hot: 1 }); down(f, false, c.clone().sub(from)); }); if (l.length) say(l.length > 1 ? 'OFF THE BELL, TWO' : 'OFF THE BELL', 1.2); }

  // ── deadeye ── hold and drag: the world drops to ink, let go and it all lands
  function paintStart() { if (G.state !== 'play' || G.duck > 0.5 || G.rounds < 1 || G.meter < 0.12 || G.firing) return; G.painting = true; G.marks = []; sound.slow(true); if (G.base !== 'titles') { stage.setStyle('titles'); } stage.flip(0); G.flips = 0; }
  function paintAt(x, y) { if (!G.painting || G.marks.length >= G.rounds) return; const h = pick(x, y, 16); if (h && !G.marks.some((m) => m.f === h.f)) { G.marks.push({ f: h.f, head: h.head }); sound.tick(G.marks.length); } }
  function paintEnd() { if (!G.painting) return; G.painting = false; if (!G.marks.length) { endEye(); return; } G.firing = 0.05; G.queue = G.marks.slice(); }
  function endEye() { G.firing = 0; G.marks = []; sound.slow(false); if (G.base !== stage.style) stage.setStyle(G.base); }

  function whistle() { if (!G.whistle || wormA || G.state !== 'play') return; G.whistle = 0; sound.whistle(); wormA = { t: -1.5, dir: 1 }; for (let i = 0; i < 12; i++) puff(LOCO * 0 + 0.3, 3.9, G.S + LOCO - 0.6, 0, 9 + Math.random() * 4, G.v, 0.2, 1.3, 0.9, 0xffffff, 0.7); say('IT HEARD THAT', 2); G.shake = 0.5; }
  // ── what they fire ── gold can be sent home, red cannot
  const mid = (o) => o.set(hero.root.position.x, TOP + 1.25, hero.root.position.z);
  function incoming(f, gold) { const c = f.m.gun.getWorldPosition(V()); puff(c.x, c.y, c.z, 0, 0, G.v, 0.15, 0.34, 0.09, new THREE.Color(16, 7, 1.8), 1, { hot: 1 }); sound.shot(0.4); shotsIn.push({ f, gold, a: c.sub(train.position), p: V(), t: 0, len: gold ? 1.0 : 0.85, why: f.kind === 'ride' ? 'a rider had time to aim' : 'the man on the roof had time to aim' }); }
  function sendBack(b) { b.gone = 1; const at = b.p.clone().add(train.position), f = b.f; aim.copy(b.p).sub(hero.root.position).sub(v1.set(0, 1.42, 0)).normalize(); aimT = 0.6; G.kick = 0.7; G.shake = Math.max(G.shake, 0.4); G.returns = (G.returns || 0) + 1; sound.ping(1.4); for (let i = 0; i < 6; i++) puff(at.x, at.y, at.z, (Math.random() - 0.5) * 7, (Math.random() - 0.3) * 6, G.v + (Math.random() - 0.5) * 7, 0.07, 0.03, 0.35, new THREE.Color(16, 9, 2), 1, { hot: 1 }); if (alive(f)) { const c = chest(f, V()); tracers.push({ a: at, b: c.clone(), t: 0.2, v: G.v, gold: 1 }); G.bounty += 100; down(f, false, c.sub(at)); say('RETURNED TO SENDER', 1.1); } }
  function hurt(why) { if (G.duck > 0.45) { sound.ping(1); G.shake = Math.max(G.shake, 0.3); say('COVER', 0.7); return; } G.hats--; G.hit = 1; G.combo = 0; G.shake = 1; sound.hit(); G.why = why; if (G.hats <= 0) over(false); }
  function over(won) { G.state = won ? 'won' : 'lost'; G.t2 = 0; G.best = Math.max(G.best, G.bounty); if (G.painting || G.firing) { G.painting = false; endEye(); } G.ducking = false; }

  // ── how everyone stands ──
  function pose(dt) {
    const t = realT, d = G.duck, h = hero, b = Math.sin(t * 9.2) * 0.012; aimT -= dt; const tx = aimT > 0 || G.painting;
    h.act([['wary', (t * 0.6) % 1, 1 - d * 0.999], ['low', (t * 0.4) % 1, 0.001 + d]]); h.B.hips.position.y += b - 0.10 - 0.18 * d; h.add('legL', -0.16, 0, 0.16); h.add('legR', 0.14, 0, -0.16); h.add('shinL', 0.24); h.add('shinR', 0.20); h.add('footL', -0.08); h.add('footR', -0.34);
    const yaw = tx ? Math.atan2(aim.x, aim.z) : 0; h.add('spine', 0.10 + d * 0.3 - G.kick * 0.10, yaw * 0.30 + 0.25); h.add('chest', 0, yaw * 0.30 + 0.12); h.add('head', 0.05, yaw * 0.25 - 0.25); if (G.hit > 0) { h.add('spine', -0.5 * G.hit, 0.3 * G.hit); }
    if (d < 0.6) { v1.copy(aim).normalize(); v1.y += G.kick * 0.35; if (!tx) v1.set(-0.25, -0.62, 0.72); h.arm('R', v1, tx ? 0.06 : 0.5); if (tx) h.arm('L', v2.set(0.35, -0.80, 0.30), 0.7); } h.wind(t, 1.0);
  }
  function foePose(f, dt) {
    const m = f.m; if (f.kind === 'ride') { f.h.gallop(f.u); if (f.st !== 'shot') { m.ride(f.u, 0.05 * f.side); m.B.hips.position.y += 0.075 * Math.sin((f.u + 0.62) * 6.283); if (f.st === 'aim' || f.tell > 0) { v1.copy(hero.root.position); v1.y += 1.2; f.g.worldToLocal(v2.copy(v1).add(train.position)); v2.y -= 1.45; m.arm('R', v2, 0.05); m.B.spine.quaternion.multiply(q1.setFromAxisAngle(v3.set(0, 1, 0), clamp(Math.atan2(v2.x, v2.z), -1.5, 1.5) * 0.45)); m.arm('R', v2, 0.05); } } }
    else if (f.st !== 'shot') { const run = f.mv; m.act([['run', (f.u * 1.0) % 1, 0.001 + run], ['wary', (realT * 0.5) % 1, 1 - run * 0.99]]); m.root.rotation.y = Math.PI; if (f.st === 'aim') { v2.copy(hero.root.position).sub(v1.set(f.x, f.y, f.z)); m.arm('R', v2.set(-v2.x, v2.y - 0.1, -v2.z), 0.05); } }
    if (f.st === 'shot') { const k = Math.min(1, f.t / 0.9); m.act([['fall', Math.min(1, f.t * 0.7), 1]]); m.add('spine', -0.5 * k); m.add('head', -0.5 * k); m.add('armL', 0, 0, 1.2 * k); m.add('armR', 0, 0, -1.2 * k); }
    m.wind(realT + f.i, f.st === 'shot' ? 0.6 : 1);
  }

  function step(dt, rdt) {
    G.S += G.v * dt; G.t += G.state === 'play' ? dt : 0; realT += dt; train.position.z = G.S; train.updateMatrixWorld(true); stage.move(G.S); G.kick = Math.max(0, G.kick - rdt * 7); G.shake = Math.max(0, G.shake - rdt * 2.2); G.hit = Math.max(0, G.hit - rdt * 2); G.msgT -= rdt; G.comboT -= dt; if (G.comboT <= 0) G.combo = 0;
    for (const [i, c] of [...cars, last].entries()) { c.rotation.z = Math.sin(realT * 5.1 + i * 1.9) * 0.0045; c.position.y = Math.abs(Math.sin(realT * 9.2 + i)) * 0.012; }
    if (G.state === 'play') { while (script.length && script[0].t <= G.t) { const e = script.shift(); if (e.k === 'say') say(e.a[0], 3.2); else if (e.k === 'lever') G.whistle = 1; else spawn(e.k, ...e.a); } if (G.t > RIDE && (!foes.some(alive) || G.t > RIDE + 5)) over(true); if (G.t > 46.5 && G.whistle) whistle(); }
    // duck and load
    G.duck += ((G.ducking && G.state === 'play' ? 1 : 0) - G.duck) * damp(16, rdt); if (G.duck > 0.6 && G.rounds < 6) { G.load += rdt; if (G.load > 0.15) { G.load = 0; G.rounds++; sound.load(G.rounds); } }
    if (G.painting) { G.meter -= rdt * 0.30; if (G.meter <= 0) { G.meter = 0; paintEnd(); } } else if (!G.firing) G.meter = Math.min(1, G.meter + rdt * 0.035);
    if (G.firing > 0) { G.firing -= rdt; if (G.firing <= 0) { const m = G.queue.shift(); if (m) { G.rounds = Math.max(0, G.rounds - 1); if (alive(m.f)) fire(m.head ? m.f.m.B.hat.getWorldPosition(V()) : chest(m.f, V()), m.f, m.head); stage.flip(++G.flips); if (!calm) stage.flash = 0.0; G.marks = G.marks.filter((q) => q !== m); G.firing = G.queue.length ? 0.17 : 0.5; } else endEye(); } }
    // smoke, dust
    if ((step.a = (step.a || 0) + dt) > 0.05) { step.a = 0; const n = stage.night ? 0x4a5462 : 0x6e6660; wx(STACK, v1); puff(v1.x, v1.y + 0.2, v1.z, -2.6 + Math.random() * 1.2, 4.6 + Math.random() * 1.6, G.v * 0.66, 0.42, 2.6 + Math.random() * 1.6, 3.6, stage.kind === 'toy' ? 0xffffff : n, stage.kind === 'toy' ? 0.5 : 0.78, { drag: 0.55 }); if (stage.night) puff(v1.x, v1.y + 0.2, v1.z, (Math.random() - 0.5) * 2, 6, G.v * 0.5, 0.03, 0.05, 1.6, new THREE.Color(14, 4, 0.7), 1, { hot: 1, drag: 0.4 }); puff(1.2 * (Math.random() < 0.5 ? 1 : -1), 0.3, G.S + LOCO + 3, (Math.random() - 0.5) * 5, 0.8, G.v * 0.5, 0.3, 1.9, 1.3, 0xc9a27a, 0.22); }
    // the riders
    for (const f of foes) {
      f.t += dt; f.u = (f.u + dt * (f.kind === 'ride' ? 2.05 : 1.7)) % 1; const k = f.kind === 'ride';
      if (f.st === 'in') { if (k) { f.z += (f.slot - f.z) * damp(1.25, dt) + dt * 1.0; f.x0 += (f.x - f.x0) * damp(1.4, dt); if (f.z > f.slot - 0.8) { f.st = 'ride'; f.t = 0; } } else { f.mv = 1; f.z -= dt * 5.2; if (f.z < cars[2].position.z - 4.4 + (f.i % 2) * 1.6) { f.st = 'ride'; f.t = 0; f.mv = 0; } } }
      if (f.st === 'ride' && f.t > f.wait && G.state === 'play') { f.st = 'aim'; f.t = 0; sound.cock(); }
      if (f.st === 'aim') { f.tell = Math.min(1, f.t / 1.45); if (f.tell >= 1) { f.st = 'ride'; f.t = 0; f.wait = 1.6 + R() * 1.6; f.tell = 0; incoming(f, G.t < 9 || R() < 0.62); } }
      if (f.st === 'shot') { if (k) { f.hx = (f.hx || 0); f.m.root.position.x += f.vx * dt; f.vy -= 14 * dt; f.m.root.position.y = f.m.root.position.y + f.vy * dt; f.m.root.position.z += (f.vz - 7 * Math.min(1, f.t * 2)) * dt; if (f.m.root.position.y < -0.55) { if (!f.thud) { f.thud = 1; const p = f.m.root.getWorldPosition(V()); for (let i = 0; i < 9; i++) puff(p.x, 0.3, p.z, (Math.random() - 0.5) * 5, 1 + Math.random() * 2, G.v * 0.4, 0.4, 2.2, 1.1, 0xc79a6a, 0.55); sound.thud(); } f.m.root.position.y = -0.55; f.vy = Math.abs(f.vy) * 0.3; f.m.root.position.z -= G.v * 0.55 * dt; } f.m.root.rotation.x -= dt * 2.6; f.m.root.rotation.z -= f.side * dt * 1.6; f.x0 += f.side * dt * 1.6; f.z += dt * 1.8; if (f.t > 2.6) gone(f); }
        else { f.x += f.vx * dt; f.vy -= 14 * dt; f.y += f.vy * dt; f.z -= dt * (f.y < 1 ? 16 : 1.5); f.m.root.rotation.x += dt * 2.2; if (f.y < -0.4) { f.y = -0.4; f.vy *= -0.3; } if (f.t > 2.2) gone(f); } }
      else f.thud = 0;
      const X = k ? f.x0 + 0.35 * Math.sin(realT * 0.7 + f.sway) : f.x, Zz = G.S + f.z + (k ? 0.5 * Math.sin(realT * 0.9 + f.sway * 2) : 0); f.g.position.set(X, k ? Math.max(-0.1, stage.ground(X, Zz)) + 0.02 : f.y, Zz); if (k) f.g.rotation.y = -(f.x0 - f.x) * 0.10; foePose(f, dt); for (const o of [f.m.B.head, f.h.B.head]) for (const c of o.children) if (c.userData.eye) c.visible = !!stage.night;
      if (k && Math.random() < dt * 16) puff(X + (Math.random() - 0.5) * 0.7, 0.15, Zz - 0.9 - Math.random(), (Math.random() - 0.5) * 1.6, 0.9 + Math.random(), G.v * 0.55, 0.25, 1.5 + Math.random(), 1.2, stage.night ? 0x4b5866 : 0xcfa578, stage.kind === 'toy' ? 0.12 : 0.34);
    }
    foes = foes.filter((f) => f.on);
    for (const b of shotsIn) { b.t += dt; const k = b.t / b.len; b.p.copy(b.a).lerp(mid(v1), k); b.p.y += Math.sin(k * Math.PI) * 0.5; const w = wx(b.p, v1); puff(w.x, w.y, w.z, 0, 0, G.v * 0.9, 0.13, 0.02, 0.22, b.gold ? new THREE.Color(13, 7.5, 1.4) : new THREE.Color(13, 1.2, 0.5), 1, { hot: 1 }); if (k >= 1 && !b.gone) { b.gone = 1; if (G.state === 'play') hurt(b.why); } } shotsIn = shotsIn.filter((b) => !b.gone);
    // the worm
    if (wormA) { wormA.t += dt; const a = wormA; if (a.t > 0) { const R0 = 11.5, th = -0.25 + a.t * 1.55; worm.root.visible = th < Math.PI + 3.4; worm.root.position.set(0, -0.6, G.S + 15 - a.t * 0.7); worm.set(th, { R: R0, size: 1.55, open: th < 1.9 ? 1 : 0.4, t: a.t, dir: a.dir }); const near = (s) => { for (let i = 0; i < 3; i++) puff(s * R0 * a.dir + (Math.random() - 0.5) * 5, 0.4, worm.root.position.z + (Math.random() - 0.5) * 5, (Math.random() - 0.5) * 8, 5 + Math.random() * 9, G.v * 0.7, 0.8, 3.6, 1.5, 0xc08a58, 0.6, { g: 7 }); }; if (th > -0.2 && th < 2.6) near(-1); if (th > 2.95) near(1); if (th < 3.6) G.shake = Math.max(G.shake, 0.55); if (!a.ate && th > 2.0) { a.ate = 1; let n = 0; for (const f of foes) if (alive(f) && f.kind === 'ride') { n++; G.bounty += 150; popups.push({ p: chest(f, V()), t: 0, s: '$150', big: true, v: G.v }); down(f, false, V(f.side, 0, 0)); f.h.root.visible = n > 3; } sound.roar(); say(n ? `IT ATE ${n}` : 'IT WENT HUNGRY', 2.2); } if (th > Math.PI + 3.4) wormA = null; } else if (Math.random() < dt * 30) { puff(-11.5 + (Math.random() - 0.5) * 6, 0.3, G.S + 15, 0, 3, G.v, 0.6, 2.4, 1, 0xc08a58, 0.5); G.shake = Math.max(G.shake, 0.25); } }
    pose(dt); for (const p of popups) { p.t += rdt; p.p.z += p.v * dt; p.p.y += dt * 0.9; } popups = popups.filter((p) => p.t < 1.1); for (const t of tracers) { t.t -= dt; t.a.z += G.v * dt; t.b.z += G.v * dt; } tracers = tracers.filter((t) => t.t > 0); for (const h of flying) { h.t += dt; h.vy -= 9 * dt; h.p.y += h.vy * dt; h.p.z += h.vz * dt; } while (flying.length && flying[0].t > 1.5) flying.shift();
  }
  function gone(f) { f.on = false; f.g.visible = false; f.h.root.visible = true; }

  // ── the eye ──
  const cam = { x: -0.10, y: 2.80, z: -3.3, tx: 0, ty: 0.30, tz: 13, fov: 0, roll: 0 }; let shotCam = null;
  function look(dt) {
    const wide = W > H, s = calm ? 0 : G.shake * G.shake, n = (f, p) => Math.sin(realT * f + p) * 0.6 + Math.sin(realT * f * 1.7 + p * 2) * 0.4, d = G.duck; if (shotCam) { const [a, b, f] = shotCam; camera.position.set(a[0], a[1], a[2] + G.S); camera.fov = f; camera.updateProjectionMatrix(); camera.lookAt(b[0], b[1], b[2] + G.S); return; }
    const fov = wide ? 46 : 60; const want = fov - (G.painting || G.firing ? 5 : 0) + G.kick * 0.8; if (!cam.fov || cam.wide !== wide) { cam.fov = fov; cam.wide = wide; } cam.fov += (want - cam.fov) * damp(8, dt); camera.fov = cam.fov;
    camera.position.set(cam.x + (wide ? -0.5 : 0) + n(1.1, 0) * 0.03 + s * n(31, 1) * 0.22, TOP + cam.y - d * 0.85 + Math.abs(Math.sin(realT * 9.2)) * 0.012 + s * n(37, 2) * 0.18, G.S + cam.z + (wide ? 0.2 : 0)); v1.set(cam.tx + n(0.5, 2) * 0.10, TOP + cam.ty - d * 0.3 + (wide ? 0.3 : 0), G.S + cam.tz); camera.up.set(n(0.8, 1) * 0.010 + s * 0.03 * n(29, 4), 1, 0); camera.lookAt(v1); camera.updateProjectionMatrix();
  }

  // ── what is written over it ──
  const inkOn = () => (stage.kind === 'ink' && stage.style === 'titles');
  function draw() {
    const u = Math.min(W, H * 0.62) / 390; g2.setTransform(dpr, 0, 0, dpr, 0, 0); g2.clearRect(0, 0, W, H); if (G.clean) return; const F = (s, w = 700) => `${w} ${s * u}px "Rye", "Alfreda", Georgia, "Times New Roman", serif`; const pal = inkOn() ? TITLES[stage.card] : null, bone = stage.style === 'cga' ? '#ffffff' : '#f6e7c4', red = stage.style === 'cga' ? '#ff55ff' : '#e0341f'; g2.lineCap = 'round'; g2.lineJoin = 'round';
    const text = (s, x, y, size, al = 'center', c = bone) => { g2.font = F(size); g2.textAlign = al; g2.textBaseline = 'middle'; g2.lineWidth = 5 * u; g2.strokeStyle = 'rgba(16,9,6,.82)'; g2.strokeText(s, x, y); g2.fillStyle = c; g2.fillText(s, x, y); };
    for (const t of tracers) { const a = px(t.a, V()), b = px(t.b, V()); if (a.z > 1 || b.z > 1) continue; g2.strokeStyle = pal ? pal.rows[9][0] : t.gold ? '#ffc83a' : '#ffe9b0'; g2.lineWidth = (t.gold ? 5 : 2.2) * u; g2.globalAlpha = Math.min(1, t.t * 14); g2.beginPath(); g2.moveTo(a.x, a.y); g2.lineTo(b.x, b.y); g2.stroke(); g2.globalAlpha = 1; }
    if (G.state === 'play' || G.demo) for (const f of foes) { if (!alive(f)) continue; const p = px(chest(f, v1), v2), h = 150 * (H / 900) * 12 / Math.max(5, f.z + 3.4); if (p.z > 1) continue; if (f.tell > 0) { const r = lerp(h * 0.52, h * 0.17, f.tell); g2.lineWidth = lerp(1.5, 3.5, f.tell) * u; g2.strokeStyle = 'rgba(16,9,6,.6)'; g2.beginPath(); g2.arc(p.x, p.y, r + 1.5 * u, 0, 7); g2.stroke(); g2.strokeStyle = bone; g2.beginPath(); g2.arc(p.x, p.y, r, 0, 7); g2.stroke(); } }
    for (const b of shotsIn) { const p = px(wx(b.p, v1), v2), k = b.t / b.len, c = b.gold ? '#ffc83a' : stage.style === 'cga' ? '#ff55ff' : '#f0301c', r = (6 + 9 * k) * u; if (p.z > 1) continue; g2.fillStyle = 'rgba(16,9,6,.9)'; g2.beginPath(); g2.arc(p.x, p.y, r + 3 * u, 0, 7); g2.fill(); g2.fillStyle = c; g2.beginPath(); g2.arc(p.x, p.y, r, 0, 7); g2.fill(); if (b.gold) { g2.strokeStyle = 'rgba(16,9,6,.7)'; g2.lineWidth = 5 * u; g2.beginPath(); g2.arc(p.x, p.y, r + 15 * u, 0, 7); g2.stroke(); g2.strokeStyle = c; g2.lineWidth = 2.5 * u; g2.stroke(); } else { g2.strokeStyle = '#17100e'; g2.lineWidth = 3.5 * u; const q = r * 0.42; g2.beginPath(); g2.moveTo(p.x - q, p.y - q); g2.lineTo(p.x + q, p.y + q); g2.moveTo(p.x + q, p.y - q); g2.lineTo(p.x - q, p.y + q); g2.stroke(); } }
    G.marks.forEach((m, i) => { const p = px(m.head ? m.f.m.B.hat.getWorldPosition(v1) : chest(m.f, v1), v2), s = 13 * u; for (const [c, w] of [['rgba(16,9,6,.9)', 8], [pal ? (pal.rows[4][0] === '#d42a17' ? '#d42a17' : '#fff8e6') : red, 4]]) { g2.strokeStyle = c; g2.lineWidth = w * u; g2.beginPath(); g2.moveTo(p.x - s, p.y - s); g2.lineTo(p.x + s, p.y + s); g2.moveTo(p.x + s, p.y - s); g2.lineTo(p.x - s, p.y + s); g2.stroke(); } });
    for (const p of popups) { const q = px(p.p, v2); if (q.z < 1) { g2.globalAlpha = Math.min(1, (1.1 - p.t) * 3); text(p.s, q.x, q.y - p.t * 30 * u, (p.big ? 24 : 17) * (1 + 0.5 * Math.max(0, 0.12 - p.t) / 0.12), 'center', p.big ? '#ffd35a' : bone); g2.globalAlpha = 1; } }
    if (G.hit > 0) { const g = g2.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, H * 0.7); g.addColorStop(0, 'rgba(190,20,8,0)'); g.addColorStop(1, `rgba(190,20,8,${0.65 * G.hit})`); g2.fillStyle = g; g2.fillRect(0, 0, W, H); }
    if (G.state !== 'play') return; const top = safe.t + 30 * u;
    text(`$${G.bounty}`, 16 * u, top, 26, 'left'); if (G.combo > 1) text(`x${Math.min(6, G.combo)}`, 16 * u, top + 28 * u, 18, 'left', '#ffd35a');
    for (let i = 0; i < 3; i++) hatIcon(W - (24 + i * 32) * u, top, 13 * u, i < G.hats);
    if (G.msgT > 0) { g2.globalAlpha = Math.min(1, G.msgT * 3); text(G.msg, W / 2, top + 62 * u, G.msg.length > 24 ? 17 : 22); g2.globalAlpha = 1; }
    // the cylinder, and the eye round it
    const cx = 52 * u, cy = H - safe.b - 58 * u, r = 23 * u; g2.fillStyle = 'rgba(16,9,6,.66)'; g2.beginPath(); g2.arc(cx, cy, r + 11 * u, 0, 7); g2.fill(); g2.lineWidth = 4 * u; g2.strokeStyle = 'rgba(246,231,196,.22)'; g2.beginPath(); g2.arc(cx, cy, r + 11 * u, 0, 7); g2.stroke(); g2.strokeStyle = G.meter > 0.12 ? '#ffb52e' : red; g2.beginPath(); g2.arc(cx, cy, r + 11 * u, -Math.PI / 2, -Math.PI / 2 + 6.283 * G.meter); g2.stroke(); for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + i * Math.PI / 3, x = cx + Math.cos(a) * r * 0.68, y = cy + Math.sin(a) * r * 0.68; g2.beginPath(); g2.arc(x, y, 6.2 * u, 0, 7); g2.fillStyle = i < G.rounds ? '#ffcf5e' : 'rgba(246,231,196,.13)'; g2.fill(); }
    if (G.whistle) { const x = W / 2, y = H - safe.b - 58 * u, p = 1 + 0.06 * Math.sin(performance.now() * 0.012); btn(x, y, 40 * u * p, red, 'WHISTLE', u, text); } btn(W - 56 * u, cy, 38 * u, G.ducking ? '#ffb52e' : 'rgba(16,9,6,.66)', G.ducking ? 'LOAD' : 'DUCK', u, text);
  }
  function btn(x, y, r, c, s, u, text) { g2.beginPath(); g2.arc(x, y, r, 0, 7); g2.fillStyle = c; g2.fill(); g2.lineWidth = 2.5 * u; g2.strokeStyle = 'rgba(246,231,196,.8)'; g2.stroke(); text(s, x, y + 1, s.length > 5 ? 13 : 16); }
  function hatIcon(x, y, r, on) { g2.fillStyle = on ? '#f6e7c4' : 'rgba(246,231,196,.18)'; g2.strokeStyle = 'rgba(16,9,6,.8)'; g2.lineWidth = r * 0.22; g2.beginPath(); g2.ellipse(x, y + r * 0.42, r, r * 0.30, 0, 0, 7); g2.stroke(); g2.fill(); g2.beginPath(); g2.moveTo(x - r * 0.52, y + r * 0.4); g2.quadraticCurveTo(x - r * 0.5, y - r * 0.8, x - r * 0.1, y - r * 0.55); g2.quadraticCurveTo(x + r * 0.45, y - r * 0.9, x + r * 0.52, y + r * 0.4); g2.closePath(); g2.stroke(); g2.fill(); }

  // ── thumb and mouse ──
  const zone = (x, y) => { const u = Math.min(W, H * 0.62) / 390, by = H - safe.b - 58 * u; if (Math.hypot(x - (W - 56 * u), y - by) < 54 * u) return 'duck'; if (G.whistle && Math.hypot(x - W / 2, y - by) < 48 * u) return 'whistle'; return ''; };
  let press = null; const at = (e) => { const r = ui.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, duckers = new Set();
  ui.addEventListener('pointerdown', (e) => { sound.wake(); if (G.state !== 'play') return; e.preventDefault(); const [x, y] = at(e), k = zone(x, y); try { ui.setPointerCapture(e.pointerId); } catch { /* a made-up pointer */ } if (k === 'duck') { duckers.add(e.pointerId); G.ducking = true; return; } if (k === 'whistle') { whistle(); return; } if (press) return; press = { id: e.pointerId, x, y, x0: x, y0: y, held: 0, eye: false }; });
  ui.addEventListener('pointermove', (e) => { if (!press || e.pointerId !== press.id) return; const [x, y] = at(e), n = 6; if (!press.eye && Math.hypot(x - press.x0, y - press.y0) > 16) eye(); if (press.eye) for (let i = 1; i <= n; i++) paintAt(lerp(press.x, x, i / n), lerp(press.y, y, i / n)); press.x = x; press.y = y; });
  const up = (e) => { if (duckers.delete(e.pointerId)) { G.ducking = duckers.size > 0; return; } if (!press || e.pointerId !== press.id) return; const p = press; press = null; if (p.eye) paintEnd(); else if (G.state === 'play') shoot(p.x, p.y); }; ui.addEventListener('pointerup', up); ui.addEventListener('pointercancel', up); ui.addEventListener('contextmenu', (e) => e.preventDefault());
  function eye() { press.eye = true; paintStart(); paintAt(press.x0, press.y0); }
  addEventListener('keydown', (e) => { if (G.state !== 'play' || e.repeat) return; if (e.code === 'Space' || e.code === 'KeyS') { e.preventDefault(); G.ducking = true; } if (e.code === 'KeyW') whistle(); }); addEventListener('keyup', (e) => { if (e.code === 'Space' || e.code === 'KeyS') G.ducking = false; });

  function resize() { W = ui.clientWidth || innerWidth; H = ui.clientHeight || innerHeight; if (!W || !H) return; dpr = Math.min(devicePixelRatio || 1, 2); ui.width = Math.round(W * dpr); ui.height = Math.round(H * dpr); stage.resize(W, H, Math.min(dpr, Q.dpr) * scale); const s = getComputedStyle(ui); safe = { t: parseFloat(s.paddingTop) || 0, b: parseFloat(s.paddingBottom) || 0 }; }
  let scale = 1, prev = 0, avg = 16, wait = 0, paused = false, ended = () => {};
  function tick(now) {
    if (!hold) requestAnimationFrame(tick); if (paused) { prev = now; return; } let rdt = Math.min(0.05, (now - prev) / 1000 || 0.016); prev = now;
    if (!hold) { avg += (rdt * 1000 - avg) * 0.05; if ((wait -= rdt) < 0 && avg > 21 && scale > 0.5) { scale *= 0.86; wait = 1.6; resize(); } }
    if (press && !press.eye && (press.held += rdt) > 0.2 && G.state === 'play') eye(); advance(rdt); }
  function advance(rdt) { const want = G.painting ? 0.10 : G.firing ? 0.16 : G.state === 'lost' ? 0.35 : 1; G.slow += (want - G.slow) * damp(want < G.slow ? 26 : 7, rdt); const dt = rdt * G.slow; step(dt, rdt); look(rdt); camera.updateMatrixWorld(); draw(); stage.render(dt); sound.run(G, rdt); if ((G.state === 'won' || G.state === 'lost') && (G.t2 += rdt) > 1.1 && !G.told) { G.told = true; ended({ won: G.state === 'won', bounty: G.bounty, kills: G.kills, shots: G.shots, best: G.best, why: G.why }); } if (G.state === 'play') G.told = false; }
  stage.setStyle(style); resize(); addEventListener('resize', resize);
  if (!hold) requestAnimationFrame(tick);
  return { G, stage, start, resize, sound, whistle, setStyle(s) { G.base = s; if (!G.painting && !G.firing) stage.setStyle(s); }, pause(p) { paused = p; sound.hush(p); }, onEnd(f) { ended = f; },
    debug: { spawn, step: (n = 1, dt = 1 / 60) => { for (let i = 0; i < n; i++) { step(dt, dt); stage.puffing(dt); } stage.still = true; }, frame: (dt = 1 / 60) => advance(dt), draw: () => { look(0.016); camera.updateMatrixWorld(); draw(); stage.render(0.001); }, cam: (...c) => { shotCam = c.length ? c : null; }, foes: () => foes, incoming, mid, shotsIn: () => shotsIn, sendBack, pool, worm, hero, cars, last, train, camera, px, chest, shoot, paintStart, paintEnd, cam0: cam, setWorm: (a) => { wormA = a; }, wormA: () => wormA, G, aim: (x, y, zz) => { aim.set(x, y, zz).normalize(); aimT = 9; }, flying, tracers: () => tracers, fire, get W() { return W; }, get H() { return H; } } };
}
export { STYLES };
