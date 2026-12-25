// game.js: Deadeye Express, the running ride. He runs along the roofs of a train; you keep him alive.
// All distances ahead of him are measured from his feet: 0 is him, +z is the engine.
import * as THREE from 'three';
import { loadFiles, makeMan, makeHorse, makeCar } from './parts.js';
import { createStage, CAT, STYLES } from './stage.js';
import { createProps } from './props.js';
import { createHands } from './hands.js';
import { createHud } from './hud.js';
import { SCRIPT, PLACES } from './script.js';
import { pickQuality } from '../../dustwake/js/quality.js';
import { clamp, lerp, smooth, damp, rng } from '../../dustwake/js/util.js';
import { createSound } from './sound.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), hot = (r, g, b) => new THREE.Color(r, g, b);
export const TUNE = {
  train: 26, run: 6.2,                       // m/s: the train over the ground, him over the train
  edge: 1.42,                                // how far from the middle of the roof he can stand
  up: 6.3, fall: 17,                         // the jump
  slide: 0.72, roll: 0.42, rollBy: 1.7, safe: 0.36,   // seconds, seconds, metres, seconds nothing can touch him
  late: 0.34,                                // a dodge this close to being hit is a late one, and late ones pay
  eye: 5.5,                                  // seconds before Deadeye is ready again
  auto: 0.30, autoFar: 30, hand: 0.15,       // the gun by itself on a phone; the gun in your own hand
  hats: 3, mercy: 1.5,
};
const T = TUNE, RIDER = 5, ROOF = 4;
const GOLDC = hot(13, 7.5, 1.4), REDC = hot(13, 1.2, 0.5), FLASH = hot(16, 7, 1.8);

export async function createGame({ canvas, ui, quality = 'auto', style = 'noon', on = () => {}, hold = false, touch = matchMedia('(pointer: coarse)').matches }) {
  const Q = { ...pickQuality(quality, touch), bake: 512 }, files = await loadFiles(on), stage = createStage(canvas, Q, files), { scene, camera, own, puff } = stage, sound = createSound(), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ── the train ── a long one: the cars behind him are taken up and set down again ahead
  const train = new THREE.Group(); scene.add(train); const carPool = Array.from({ length: 10 }, (_, i) => { const c = makeCar(i % 2 ? 'coach' : 'box', i + 1); c.visible = false; train.add(c); return c; }), TOP = carPool[0].userData.top;
  const engine = new THREE.Group(); { const l = makeCar('loco', 5), t = makeCar('tender', 4); l.position.z = 9; engine.add(t, l); train.add(engine); } own(train, CAT.train);
  let cars = []; const LEN = carPool.map((c) => c.userData.len);
  function layCars(from) { cars = []; for (const c of carPool) c.visible = false; let z = from - 18; for (let i = 0; i < 80; i++) { const len = LEN[i % 10]; cars.push({ i, z: z + len / 2, a: z, b: z + len, gap: 0.75, mesh: null, loose: 0, dz: 0 }); z += len + 0.75; } }
  const carAt = (z) => cars.find((c) => z >= c.a - 0.38 && z <= c.b + (c.gap < 1 ? 0.38 : 0.05));   // an ordinary joint holds him; an open one does not
  const curve = (x) => -x * x / 10.4;          // the roof falls away a little to each side

  // ── him ──
  const hero = makeMan(files, 'hero'); train.add(hero.root); own(hero.root, CAT.hero); hero.root.traverse((m) => { if (m.isMesh) m.userData.both = true; });
  const lamp = new THREE.PointLight(0xffb060, 0, 60, 1.25); scene.add(lamp);

  // ── them ──
  const eyeM = new THREE.MeshBasicMaterial({ color: hot(9, 1.7, 0.25) }), eyeG = new THREE.SphereGeometry(0.022, 8, 6), pool = [];
  const eyes = (b, list) => { for (const [x, y, z] of list) { const m = new THREE.Mesh(eyeG, eyeM); m.position.set(x, y, z); m.userData.eye = true; b.add(m); } };
  for (let i = 0; i < 9; i++) { const m = makeMan(files, ['red', 'tan', 'blue'][i % 3], i % 4 === 1 ? 'rifle' : 'pistol'), h = makeHorse(['bay', 'black', 'dun', 'grey', 'roan'][i % 5]), g = new THREE.Group(); g.add(h.root, m.root); scene.add(g); own(m.root, CAT.foe); own(h.root, CAT.horse); eyes(m.B.head, [[0.034, 0.09, 0.105], [-0.034, 0.09, 0.105]]); eyes(h.B.head, [[0.088, -0.02, 0.14], [-0.088, -0.02, 0.14]]); g.visible = false; pool.push({ i, m, h, g, on: false }); }
  const props = createProps(stage, TOP), HOLE = 8.4 * (T.train + T.run), hole = props.tunnel(HOLE), jack = props.jack();

  // ── the state of things ──
  const G = { state: 'title', t: 0, S: 40, v: T.train, bounty: 0, hats: 3, meter: 1, slow: 1, marks: [], painting: false, firing: 0, kills: 0, shots: 0, dodges: 0, lates: 0, returns: 0, hit: 0, shake: 0, kick: 0, combo: 0, comboT: 0, msg: '', msgT: 0, base: 'noon', best: 0, why: '', cue: null, taught: {}, bend: 0 };
  /** him: hz along the train, x across it, y above the roof */
  const P = { z: 0, x: 0, tx: 0, y: 0, vy: 0, vx: 0, air: false, hop: false, act: 'run', at: 0, dir: 0, safe: 0, mercy: 0, step: 0, want: null, wantT: 0, trip: 0, down: 0 };
  let foes = [], balls = [], things = [], script = [], popups = [], tracers = [], flying = [], J = null, tun = null, R = rng(7), realT = 0, W = 390, H = 700, dpr = 1, safe = { t: 0, b: 0 }, gunT = 0, aim = V(0, 0, 1), aimT = 0;
  const v1 = V(), v2 = V(), v3 = V(), q1 = new THREE.Quaternion(), Z = () => G.S + P.z, VW = () => G.v + T.run;
  const say = (m, s = 1.6) => { G.msg = m; G.msgT = s; }, pop = (p, s, big) => popups.push({ p: p.clone(), t: 0, s, big, v: VW() });
  const px = (p, o) => { o.copy(p).project(camera); o.x = (o.x * 0.5 + 0.5) * W; o.y = (0.5 - o.y * 0.5) * H; return o; };
  const alive = (f) => f.on && f.st !== 'shot', chest = (f, o) => f.m.B.chest.getWorldPosition(o), pay = (n) => { const k = n * Math.min(8, Math.max(1, G.combo)); G.bounty += k; return `$${k}`; };
  const more = () => { G.combo++; G.comboT = 3.2; };

  function start(place = 'start') {
    const at = PLACES[place] ?? 0; for (const f of pool) { f.on = false; f.g.visible = false; } for (const k in props.pools) for (const m of props.pools[k]) m.visible = false; foes = []; balls = []; things = []; popups = []; tracers = []; flying = []; J = tun = null; hole.visible = jack.J.visible = jack.rail.visible = false; stage.dark = 0;
    Object.assign(G, { state: 'play', t: at, S: 40, bounty: 0, hats: T.hats, meter: 1, slow: 1, marks: [], painting: false, firing: 0, kills: 0, shots: 0, dodges: 0, lates: 0, returns: 0, combo: 0, why: '', hit: 0, told: false, t2: 0, cue: null, base: at > 45 ? 'night' : 'noon', bend: 0, msgT: 0, shake: 0 }); Object.assign(P, { z: 0, x: 0, tx: 0, y: 0, vy: 0, air: false, act: 'run', at: 0, safe: 0, mercy: 0, want: null, trip: 0, down: 0 });
    R = rng(11); layCars(0); for (let i = 0; i < 90; i++) { hero.act([['run', i / 45 % 1, 1]]); hero.wind(realT += 1 / 60, 1); } script = SCRIPT.filter((e) => e[0] >= at).map((e) => ({ t: e[0], k: e[1], a: e.slice(2) })); if (at === 0) G.taught = {}; stage.setStyle(G.base); sound.slow(false);
  }

  // ── what he can do ──
  const near = (b) => b.st === 'in' && (1 - b.t / b.len) * b.len < T.late && Math.abs(b.x - P.x) < 0.85;
  /** any dodge made late enough beats every bullet that was about to land: gold ones go home, red ones stop the clock */
  function dodged() { const l = balls.filter(near); if (!l.length) return; let red = false; for (const b of l) { b.st = 'past'; G.dodges++; G.lates++; more(); if (b.gold) home(b); else red = true; } if (!red) return; const s = pay(50); if (G.meter >= 1 && !G.firing && !G.painting && foes.some(alive)) eyeOpen(); else { pop(at(1.9), 'CLOSE ' + s, true); G.meter = Math.min(1, G.meter + 0.25); G.dip = 0.22; } }
  const at = (y) => v3.set(P.x, TOP + P.y + y, Z());
  const act = {
    live: () => G.state === 'play' && !paused, wake: () => sound.wake(), menu: () => (G.state === 'play' && !paused ? false : (menu(), true)),
    drag(d) { if (G.state === 'play') P.tx = clamp(P.tx - d, -T.edge, T.edge); },      // the camera looks along +z, so right on the screen is -x
    jump() { if (G.state !== 'play') return; if ((P.air && !P.hop) || P.act === 'roll') { P.want = 'jump'; P.wantT = P.act === 'roll' ? 0.45 : 0.2; return; } P.vy = T.up; P.air = true; P.hop = false; P.act = 'jump'; P.at = 0; G.cue && G.cue.k === 'jump' && (G.cue = null); sound.whoosh(0.6); dodged(); },
    slide() { if (G.state !== 'play') return; if (P.air) { P.vy = Math.min(P.vy, -9); P.want = 'slide'; P.wantT = 0.35; return; } if (P.act === 'roll') { P.want = 'slide'; P.wantT = 0.45; return; } P.act = 'slide'; P.at = 0; G.cue && G.cue.k === 'slide' && (G.cue = null); sound.slide(); dodged(); },
    roll(d) { if (G.state !== 'play' || (P.act === 'roll' && P.at < T.roll * 0.75)) return; const s = d ? -d : P.x > 0 ? -1 : 1, was = P.x; P.act = 'roll'; P.at = 0; P.dir = s; P.safe = T.safe; P.x0 = was; P.tx = clamp(was + s * T.rollBy, -T.edge, T.edge); if (P.air) P.vy = Math.min(P.vy, 0); G.cue && G.cue.k === 'roll' && (G.cue = null); sound.whoosh(1); dodged(); },
  };
  const hands = createHands(ui, act); let menu = () => {};

  function hurt(why, knock = 0) { if (P.safe > 0 || P.mercy > 0 || G.state !== 'play' || G.firing || G.painting) return false; G.hats--; G.hit = 1; G.combo = 0; G.shake = 1; P.mercy = T.mercy; P.trip = 0.55; P.tx = clamp(P.tx + knock, -T.edge, T.edge); sound.hit(); G.why = why; { const p = V(); hero.B.head.getWorldPosition(p); flying.push({ p, vx: -2, vy: 5, vz: G.v * 0.75, t: 0 }); } if (G.hats <= 0) over(false); return true; }
  function over(won) { G.state = won ? 'won' : 'lost'; G.t2 = 0; G.best = Math.max(G.best, G.bounty); G.cue = null; if (G.painting || G.firing) { G.painting = false; eyeShut(); } }

  // ── shooting ──
  function muzzle(o) { hero.gun.getWorldPosition(o); hero.gun.getWorldQuaternion(q1); return o.add(v1.set(0, -0.36, 0.06).applyQuaternion(q1)); }
  function flash(m, d, k = 1) { const vz = VW(); for (let i = 0; i < 3; i++) puff(m.x + d.x * i * 0.16, m.y + d.y * i * 0.16, m.z + d.z * i * 0.16, d.x * 6, d.y * 6, d.z * 6 + vz, 0.12 * k, (0.30 - i * 0.05) * k, 0.08, FLASH, 1, { hot: 1 }); puff(m.x, m.y, m.z, d.x * 2, 1, vz * 0.9, 0.08, 0.45, 0.5, 0xd8d0c4, 0.25); stage.env.burst(m.x + d.x, m.y + 0.5, m.z + d.z, stage.night || stage.dark > 0.5 ? 16 : 5, 0.1); }
  function fire(to, f, dmg = 1, head = false, loud = 0.6) {
    G.shots++; aim.copy(to).sub(at(1.4)).normalize(); aimT = 0.5; pose(0); train.updateMatrixWorld(true); const m = muzzle(V()); flash(m, aim); tracers.push({ a: m, b: to.clone(), t: 0.07, v: VW() }); G.kick = 1; G.shake = Math.max(G.shake, 0.16); sound.shot(loud);
    if (f && f.jack) { jackHit(dmg, to); return; } if (f && f.iron && dmg < 5) { sound.ping(0.6); for (let i = 0; i < 4; i++) puff(to.x, to.y, to.z - 0.3, (Math.random() - 0.5) * 7, Math.random() * 5, VW() - 4, 0.05, 0.02, 0.25, GOLDC, 1, { hot: 1 }); return; }
    if (f) { f.hp -= dmg; f.flinch = 0.18; if (f.hp <= 0) kill(f, head, aim); } else for (let i = 0; i < 4; i++) puff(to.x, to.y, to.z, (Math.random() - 0.5) * 4, 1 + Math.random() * 3, G.v * 0.2, 0.1, 0.7, 0.5, 0xc49a68, 0.5); }
  function kill(f, head, d, side = 0) { if (!alive(f)) return; const w = f.kind === 'ride'; f.st = 'shot'; f.t = 0; f.tell = 0; f.thud = 0; f.vx = w ? f.side * 1.6 : side ? side * 6 : Math.sign(d.x || f.x || 1) * (3 + Math.random() * 2); f.vy = w ? 2.6 : 3.8; f.vz = w ? -2 : 2; const c = chest(f, V()); for (let i = 0; i < 6; i++) puff(c.x, c.y, c.z, (Math.random() - 0.5) * 5, Math.random() * 3, VW() * 0.85, 0.08, 0.55, 0.5, 0xb08058, 0.6); G.kills++; more(); G.meter = Math.min(1, G.meter + 0.12); pop(c, pay(head ? 200 : 100), head || G.combo > 3); if (head) { sound.ping(0.5); const p = V(); f.m.B.head.getWorldPosition(p); f.m.B.hat.scale.setScalar(0.001); flying.push({ p, vx: 0, vy: 5, vz: G.v * 0.9, t: 0 }); } }
  /** who the gun picks when it looks after itself: whoever is about to shoot, then whoever is nearest */
  function best() { let b = null, bs = 1e9; for (const f of foes) { if (!alive(f) || f.iron || f.z < 1 || f.z > T.autoFar || (f.kind === 'ride' && f.st === 'in')) continue; const s = f.z - (f.kind === 'roof' ? 12 : 0); if (s < bs) { bs = s; b = f; } } return b; }
  /** what is under the aim */
  function under(x, y, r) { let b = null, bd = r; for (const f of foes) { if (!alive(f)) continue; const p = px(chest(f, v1), v2); if (p.z > 1) continue; const h = 150 * (H / 900) * 12 / Math.max(5, f.z + 4), dx = Math.abs(p.x - x), dy = p.y - y, d = Math.hypot(Math.max(0, dx - h * 0.2), dy > 0 ? Math.max(0, dy - h * 0.42) : Math.max(0, -dy - h * 0.55)); if (d < bd) { bd = d; b = { f, head: dy > h * 0.14 && dx < h * 0.2 }; } } return b; }
  function handShot() { const x = hands.aimX * W, y = hands.aimY * H, u = under(x, y, hands.kind === 'pad' ? 34 : 12); if (u) { fire(u.head ? u.f.m.B.hat.getWorldPosition(V()) : chest(u.f, V()), u.f, u.head ? 3 : 1, u.head, 0.7); return; } if (J && J.st === 'on') { const p = px(jackAt(v3), v2); if (Math.hypot(p.x - x, p.y - y) < 60) { fire(jackAt(V()), { jack: 1 }, 1.4, false, 0.7); return; } } v1.set(hands.aimX * 2 - 1, 1 - hands.aimY * 2, 0.5).unproject(camera).sub(camera.position).normalize(); const t = v1.y < -0.02 ? Math.min(60, (camera.position.y - 0.2) / -v1.y) : 60; fire(V().copy(camera.position).addScaledVector(v1, t), null, 1, false, 0.7); }

  // ── Deadeye ── the world drops to ink and one bullet goes to everybody, a card to a shot
  function eyeOpen() { G.meter = 0; sound.slow(true); stage.setStyle('titles'); stage.flip(0); G.flips = 0; G.marks = foes.filter((f) => alive(f) && f.z > 0.5 && f.z < 40).sort((a, b) => a.z - b.z).slice(0, 6).map((f) => ({ f, head: R() < 0.5 })); G.queue = G.marks.slice(); G.side = clamp(G.marks.reduce((a, m) => a + m.f.g.position.x - P.x, 0) / G.marks.length / 3.3, -1, 1); G.firing = 0.34; say('DEADEYE', 1); }
  function eyeShut() { G.firing = 0; P.safe = 0.55; G.marks = []; sound.slow(false); stage.setStyle(G.base); }
  function eyeHold() { if (hands.eye && !G.painting && !G.firing && G.meter >= 1 && hands.kind !== 'touch') { G.painting = true; G.marks = []; sound.slow(true); stage.setStyle('titles'); stage.flip(0); G.flips = 0; } if (!G.painting) return; const u = under(hands.aimX * W, hands.aimY * H, 26); if (u && G.marks.length < 6 && !G.marks.some((m) => m.f === u.f)) { G.marks.push({ f: u.f, head: u.head }); sound.tick(G.marks.length); } if (!hands.eye || G.meter <= 0) { G.painting = false; G.meter = 0; if (G.marks.length) { G.queue = G.marks.slice(); G.firing = 0.05; } else eyeShut(); } }

  // ── what they send ──
  const rider = ['a rider\'s bullet', 'a bullet from the roof'];
  function shootAt(f) { G.sent = (G.sent || 0) + 1; const c = f.m.gun.getWorldPosition(V()), len = f.kind === 'ride' ? 0.95 : 0.9; for (let i = 0; i < 2; i++) puff(c.x, c.y, c.z, 0, 0, VW(), 0.15, 0.36, 0.08, FLASH, 1, { hot: 1 }); sound.shot(0.3); balls.push({ st: 'in', f, gold: R() < 0.45, a: V(c.x, c.y - TOP, c.z - Z()), p: V(), x: P.x, t: 0, len, why: rider[f.kind === 'ride' ? 0 : 1] }); }
  function home(b) { const f = b.f; G.returns++; const w = V(b.p.x, b.p.y + TOP, b.p.z + Z()); sound.ping(1.4); G.shake = Math.max(G.shake, 0.4); for (let i = 0; i < 7; i++) puff(w.x, w.y, w.z, (Math.random() - 0.5) * 7, (Math.random() - 0.3) * 6, VW() + (Math.random() - 0.5) * 7, 0.07, 0.03, 0.35, hot(16, 9, 2), 1, { hot: 1 }); if (alive(f)) { const c = chest(f, V()); tracers.push({ a: w, b: c.clone(), t: 0.2, v: VW(), gold: 1 }); f.iron = false; kill(f, false, c.sub(w)); pop(at(2), 'RETURNED', true); } }

  function spawn(kind, side = 1, slot = 14, x = 4.2) { const f = pool.find((q) => !q.on); if (!f) return null; const ride = kind === 'ride', iron = kind === 'iron'; Object.assign(f, { on: true, kind: ride ? 'ride' : 'roof', iron, side, slot, x: ride ? side * x : clamp(side, -1, 1) * 0.75, x0: side * (x + 2.5), z: ride ? -3 : 44, y: 0, st: 'in', t: 0, u: Math.random(), wait: R() * 0.3, sway: R() * 6, tell: 0, vx: 0, vy: 0, vz: 0, hp: ride ? RIDER : ROOF, flinch: 0, met: false }); f.g.visible = true; f.h.root.visible = ride; f.m.B.hat.scale.setScalar(1); f.m.root.position.set(0, ride ? 0.62 : 0, ride ? -0.10 : 0); f.m.root.quaternion.identity(); f.g.rotation.set(0, 0, 0); if (!ride) while (!carAt(P.z + f.z) || carAt(P.z + f.z).b - (P.z + f.z) < 2) f.z += 0.5; if (f.plate) f.plate.visible = iron; if (iron && !f.plate) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.15, 0.05), new THREE.MeshStandardMaterial({ color: 0x6b6f74, roughness: 0.45, metalness: 0.8 })); m.castShadow = true; m.position.set(0, 1.05, 0.42); f.plate = m; f.m.root.add(m); own(m, CAT.hot); } foes.push(f); return f; }
  /** something in the way, `lead` seconds off. low is lashed to the roof; the rest stand by the track and come at the train's own speed */
  function put(kind, lead = 2) { const roof = kind === 'low', m = props.get(kind); let z = (roof ? P.z : Z()) + lead * (roof ? T.run : VW()); if (roof) { const c = carAt(z) || cars.find((q) => q.a > z); z = clamp(z, c.a + 3.4, c.b - 2.4); } things.push({ kind, m, roof, z, hit: false, done: false }); m.position.set(0, roof ? TOP - 0.12 : 0, z); }
  function widen() { const c = cars.find((q) => q.a > P.z + 9), i = cars.indexOf(c); c.loose = 1; c.gap = 3.1; for (const q of cars.slice(i + 1)) { q.a += 2.35; q.b += 2.35; q.z += 2.35; } }

  // ── Iron Jack ──
  function jackIn() { J = { st: 'in', t: 0, z: -26, hp: 40, wait: 1.6, n: 0, port: -1, tell: 0, shot: null }; jack.J.visible = jack.rail.visible = true; say('IRON JACK', 2.2); sound.whistle(); }
  const jackAt = (o) => jack.muzzle(J.port < 0 ? 0 : J.port, o);
  function jackHit(n, to) { if (!J || J.st !== 'on') return; J.hp -= n; for (let i = 0; i < 4; i++) puff(to.x, to.y, to.z, -2 - Math.random() * 4, Math.random() * 4, VW() - 3, 0.06, 0.02, 0.3, GOLDC, 1, { hot: 1 }); if (J.hp <= 0) { J.st = 'dead'; J.t = 0; J.port = -1; sound.boom(); G.shake = 1; G.bounty += 5000; say('IRON JACK IS SCRAP', 3); } }
  function jackStep(dt) { J.t += dt; const j = J, g = jack.J; if (j.st === 'in') { j.z += (14.5 - j.z) * damp(1.5, dt); if (j.z > 13.2) { j.st = 'on'; j.t = 0; } }
    if (j.st === 'on') { if (j.port < 0 && !j.shot && j.t > j.wait) { j.port = [0, 1, 0, 0, 1, 1, 0, 1, 1, 0][j.n % 10]; j.n++; j.tell = 0; sound.cock(); } if (j.port >= 0 && !j.shot) { j.tell += dt / (j.n < 3 ? 1.15 : 0.85); if (j.tell >= 1) { const a = jackAt(V()); flash(a, V(-0.8, 0, -0.5), 3); sound.boom(); G.shake = Math.max(G.shake, 0.7); j.shot = { t: 0, len: 0.42, a: V(a.x, a.y - TOP, a.z - Z()), high: j.port }; } }
      if (j.shot) { const s = j.shot, was = s.t; s.t += dt; const k = s.t / s.len; v1.copy(s.a).lerp(v2.set(P.x, s.high ? 1.55 : 0.42, 0), k); puff(v1.x, v1.y + TOP, v1.z + Z(), 0, 0, VW(), 0.30, 0.10, 0.25, FLASH, 1, { hot: 1 }); if (was < s.len && s.t >= s.len) { const ok = s.high ? P.act === 'slide' : P.y > 0.35; if (ok) { G.dodges++; more(); pop(at(2), 'MISSED ' + pay(100), true); jackHit(3, jackAt(V())); G.dip = 0.2; } else hurt(s.high ? 'Iron Jack\'s high gun. Slide under it' : 'Iron Jack\'s low gun. Jump it', -0.6); } if (k > 1.6) { j.shot = null; j.port = -1; j.t = 0; j.wait = j.n < 3 ? 0.9 : 0.45; } } }
    if (j.st === 'dead') { j.z -= dt * (4 + j.t * 9); g.rotation.z = -Math.min(1.2, j.t * j.t * 0.5); if (Math.random() < dt * 40) { const p = V(g.position.x + (Math.random() - 0.5) * 2, 2 + Math.random() * 3, Z() + j.z + (Math.random() - 0.5) * 8); puff(p.x, p.y, p.z, (Math.random() - 0.5) * 6, 4 + Math.random() * 5, VW() * 0.8, 0.5, 2.6, 0.7, Math.random() < 0.5 ? FLASH : hot(0.03, 0.025, 0.02), 1, { hot: Math.random() < 0.5 ? 1 : 0 }); } if (j.t < 1.6 && Math.random() < dt * 6) { sound.boom(); stage.env.burst(g.position.x, 4, Z() + j.z, 200, 0.3); } if (j.t > 3 && G.state === 'play') over(true); }
    g.position.set(4.7 + (j.st === 'on' ? 0.25 * Math.sin(realT * 0.8) : 0), 0, Z() + j.z); jack.rail.position.set(4.7, 0, Math.floor(Z() / 0.62) * 0.62); jack.hots.forEach((h, i) => h.material.color.setRGB(14, 4.2, 0.7).multiplyScalar(j.port === i && !j.shot ? 0.15 + j.tell : 0.02));
    if (j.st !== 'in' && (j.sm = (j.sm || 0) + dt) > 0.05) { j.sm = 0; puff(g.position.x, 4.9, Z() + j.z + 3.6, -1, 5, VW() * 0.66, 0.4, 2.4, 3, 0x2a2624, 0.8, { drag: 0.55 }); } }

  // ── how everyone stands ──
  function pose(dt) {
    const h = hero, t = realT; aimT -= dt; let list, y = 0, pitch = 0, yaw = 0, off = 0, free = true;
    if (G.state === 'won') { list = [['wary', (t * 0.5) % 1, 1]]; free = false; }
    else if (P.trip > 0) list = [['stumble', 1 - P.trip / 0.55, 0.999], ['run', P.step, 0.001]];
    else if (P.act === 'roll') { const u = Math.min(1, P.at / T.roll); list = [['roll', 0.08 + u * 0.80, 1]]; yaw = P.dir * 1.25 * Math.sin(Math.min(1, u * 1.15) * Math.PI) ** 0.5; free = false; }
    else if (P.act === 'slide') { const k = smooth(0, 0.12, P.at) * (1 - smooth(T.slide - 0.14, T.slide, P.at)); list = [['wary', 0.2, 0.001 + k], ['run', P.step, 1.0 - k * 0.999]]; pitch = -1.12 * k; y = -0.24 * k; off = 0.75 * k; }
    else if (P.air) list = [['leap', P.hop ? 0.45 : clamp(0.2 + P.at / 0.74 * 0.6, 0, 0.95), 1]];
    else list = [['run', P.step, 1]];
    h.act(list); const tx = free && (aimT > 0 || G.painting || G.firing), lean = clamp(-P.vx * 0.05, -0.28, 0.28); h.root.rotation.set(pitch, yaw, P.act === 'roll' ? 0 : lean); h.root.position.set(P.x, TOP + curve(P.x) + P.y + y, P.z + off);
    if (free) { if (P.act === 'slide') { const k = smooth(0, 0.12, P.at) * (1 - smooth(T.slide - 0.14, T.slide, P.at)); if (k > 0.5) { h.set('legL', -0.25, 0, 0.10); h.set('shinL', 0.12); h.set('legR', -0.95, 0, -0.12); h.set('shinR', 1.35); h.add('spine', 0.30); h.add('chest', 0.25); h.add('head', 0.45); h.add('armL', 0.2, 0, 0.9); } } const a = tx ? Math.atan2(aim.x, aim.z) : 0; h.add('spine', 0.12 - G.kick * 0.08, a * 0.35); h.add('chest', 0, a * 0.3); h.add('head', 0, a * 0.3); if (tx) { v1.copy(aim); v1.y += G.kick * 0.3; v1.applyAxisAngle(v2.set(1, 0, 0), -pitch); h.arm('R', v1, 0.05); } }
    h.wind(t, 1.0); hero.root.visible = !(P.mercy > 0 && P.trip <= 0 && G.state === 'play' && Math.floor(realT * 14) % 3 === 0);
  }
  function foePose(f) {
    const m = f.m; if (f.kind === 'ride') { f.h.gallop(f.u); if (f.st !== 'shot') { m.ride(f.u, 0.05 * f.side + (f.flinch > 0 ? f.side * 0.3 : 0)); m.B.hips.position.y += 0.075 * Math.sin((f.u + 0.62) * 6.283); if (f.tell > 0) { f.g.worldToLocal(at(1.2)); v3.y -= 1.45; const d = v3.clone(); m.arm('R', d, 0.05); m.B.spine.quaternion.multiply(q1.setFromAxisAngle(v1.set(0, 1, 0), clamp(Math.atan2(d.x, d.z), -1.5, 1.5) * 0.45)); m.arm('R', d, 0.05); } } }
    else if (f.st !== 'shot') { m.act([['wary', (realT * 0.6 + f.i * 0.3) % 1, 1]]); m.root.rotation.y = Math.PI; if (f.flinch > 0) m.add('spine', -0.4); if (f.iron) { m.arm('L', v2.set(0.2, -0.25, 0.9), 0.4); m.arm('R', v2.set(-0.2, -0.3, 0.9), 0.4); } else m.arm('R', v2.set(f.x - P.x, P.y - 0.1, f.z), 0.05); }
    else { const k = Math.min(1, f.t / 0.9); m.act([['fall', Math.min(1, f.t * 0.7), 1]]); m.add('spine', -0.5 * k); m.add('head', -0.5 * k); m.add('armL', 0, 0, 1.2 * k); m.add('armR', 0, 0, -1.2 * k); }
    m.wind(realT + f.i, f.st === 'shot' ? 0.6 : 1);
  }

  // ── him, moving ──
  function heroStep(dt) {
    const play = G.state === 'play', run = play ? T.run : G.state === 'won' ? 0 : T.run * 0.3; P.at += dt; P.safe -= dt; P.mercy -= dt; P.trip -= dt; if (hands.move && play && P.act !== 'roll') P.tx = clamp(P.tx - hands.move * 5.4 * dt, -T.edge, T.edge); P.z += run * dt; const s = P.step; P.step = (P.step + dt * (play ? 1.95 : 0.6)) % 1; if (!P.air && P.act === 'run' && Math.floor(P.step * 2) !== Math.floor(s * 2)) sound.step();
    const was = P.x; if (P.act === 'roll') { const u = Math.min(1, P.at / (T.roll * 0.8)); P.x = lerp(P.x0, P.tx, 1 - (1 - u) ** 2); if (P.at > T.roll) { P.act = 'run'; } } else P.x += (P.tx - P.x) * damp(15, dt); P.vx += ((P.x - was) / Math.max(dt, 0.001) - P.vx) * damp(14, dt);
    if (P.act === 'slide') { if (Math.random() < dt * 40) puff(P.x + (Math.random() - 0.5) * 0.4, TOP + 0.1, Z() + 0.4, (Math.random() - 0.5) * 2, 0.8, G.v, 0.1, 0.6, 0.45, 0xc9b08a, 0.4); if (P.at > T.slide) P.act = 'run'; }
    const c = carAt(P.z); if (!P.air && !P.down) { if (!c) { P.down = 0.001; } else if (c.b - P.z < 0.35 && c.gap < 1 && play) { P.air = P.hop = true; P.vy = 2.7; if (P.act === 'run') P.at = 0; } }
    if (P.air) { P.vy -= T.fall * dt; P.y += P.vy * dt; if (P.y <= 0 && P.vy < 0) { if (c || P.hop) { P.y = 0; P.air = P.hop = false; if (P.act === 'jump') P.act = 'run'; for (let i = 0; i < 5; i++) puff(P.x, TOP + 0.1, Z(), (Math.random() - 0.5) * 4, 0.6, G.v + 2, 0.1, 0.6, 0.4, 0xc9b08a, 0.35); sound.thud(); } else P.down = 0.001; } }
    if (P.down) { P.down += dt; P.vy -= T.fall * dt; P.y += P.vy * dt; if (P.down > 0.32) { const n = cars.find((q) => q.a > P.z - 0.6); P.mercy = 0; P.safe = 0; hurt('the gap. Jump when it opens'); P.z = Math.max(P.z, n.a + 0.6); P.y = 0; P.vy = 4.5; P.air = true; P.hop = false; P.act = 'jump'; P.at = 0; P.down = 0; } }
    if (P.want && (P.wantT -= dt) > 0) { if (!P.air && P.act !== 'roll') { const w = P.want; P.want = null; act[w](); } } else P.want = null;
  }

  const CUES = { low: ['jump', 0.75], high: ['slide', 0.8], left: ['side', 1.1], right: ['side', 1.1], gap: ['jump', 0.62] };
  function thingStep(dt) {
    for (const o of things) { const d = o.roof ? o.z - P.z : o.z - Z(), sp = o.roof ? T.run : VW(), eta = d / sp; if (o.roof) { const c = carAt(o.z); o.m.position.set(0, TOP - 0.12, G.S + o.z + (c ? c.dz : 0)); }
      cue(CUES[o.kind], o.kind, eta, o.kind === 'left' ? 1 : o.kind === 'right' ? -1 : 0); const deep = o.roof ? 0.42 : 0.9;
      if (!o.done && d < deep && d > -deep) { let bad = false; if (o.kind === 'low') bad = P.y < 0.48; else if (o.kind === 'high') bad = P.act !== 'slide' || P.at < 0.03; else bad = (o.kind === 'left' ? P.x > -0.25 : P.x < 0.25) && P.act !== 'roll'; if (bad && !o.hit) { if (hurt({ low: 'the trunks. Jump them', high: 'the beam. Slide under it', left: 'the mail sack. Go round it', right: 'the mail sack. Go round it' }[o.kind], o.kind === 'left' ? -1.4 : o.kind === 'right' ? 1.4 : 0)) { o.hit = true; if (o.kind === 'low') { o.m.visible = false; for (let i = 0; i < 14; i++) puff(P.x + (Math.random() - 0.5) * 2, TOP + 0.4, Z(), (Math.random() - 0.5) * 8, 2 + Math.random() * 4, VW() * 0.8, 0.2, 0.7, 0.6, 0xa07040, 0.8); } } } }
      if (!o.done && d <= -deep) { o.done = true; if (!o.roof) { sound.whoosh(1.4); G.shake = Math.max(G.shake, 0.22); } if (!o.hit) { more(); G.dodges++; G.taught[o.kind] = (G.taught[o.kind] || 0) + 1; pop(at(o.kind === 'high' ? 1.6 : 2.1), pay(50)); } } if (d < -9) { o.m.visible = false; o.gone = true; } }
    things = things.filter((o) => !o.gone); const g = cars.find((c) => c.loose === 1); if (g) { const eta = (g.b - P.z) / T.run; cue(CUES.gap, 'gap', eta, 0); if (eta < -0.6) { g.loose = 2; G.taught.gap = 1; say('CUT LOOSE', 1.6); sound.boom(); G.shake = 0.9; for (let i = 0; i < 16; i++) puff((Math.random() - 0.5) * 3, 1 + Math.random() * 2, G.S + g.b, (Math.random() - 0.5) * 8, 2 + Math.random() * 4, G.v * 0.6, 0.4, 2.2, 0.9, i % 3 ? 0xb08a60 : FLASH, 0.8, { hot: i % 3 ? 0 : 1 }); } }
  }
  /** the arrow. always there the first few times, and later only if he has just been hit by that kind */
  function cue(c, kind, eta, side) { if (!c || eta < 0.06 || eta > c[1] + 0.55 || G.firing) return; if ((side && P.x * -side > 0.3) || (c[0] === 'slide' && P.act === 'slide') || (c[0] === 'jump' && P.y > 0.3)) return; if ((G.taught[kind] || 0) > 3) return; if (!G.cue || eta < G.cue.eta) G.cue = { k: c[0], eta, lead: c[1], side }; }

  function foeStep(f, dt) {
    f.t += dt; f.u = (f.u + dt * 2.05) % 1; f.flinch -= dt; const ride = f.kind === 'ride', play = G.state === 'play';
    if (f.st !== 'shot') {
      if (ride) { if (f.st === 'in') { f.z += (f.slot - f.z) * damp(2.1, dt) + dt * 1.8; f.x0 += (f.x - f.x0) * damp(1.6, dt); if (f.z > f.slot - 0.8) { f.st = 'ride'; f.t = 0; } } }
      else { f.z -= T.run * (play ? 1 : 0) * dt; if (f.st === 'in' && f.z < 30) { f.st = 'ride'; f.t = 0; } if (f.z < 1.0 && !f.met && f.z > -1) { const d = Math.abs(f.x - P.x); if (d < 0.85) { if (P.act === 'slide' || P.act === 'roll') { f.met = true; sound.thud(); G.shake = 0.6; f.iron = false; if (f.plate) f.plate.visible = false; kill(f, true, V(f.x - P.x, 0, 1), Math.sign(f.x - P.x) || 1); pop(at(1.8), P.act === 'slide' ? 'TOOK HIS LEGS' : 'SHOVED', true); } else if (P.y > 0.9) f.met = true; else if (f.z < 0.55) { f.met = true; hurt(f.iron ? 'the man with the iron door. Slide into him' : 'running into a man', f.x > P.x ? -0.8 : 0.8); } } else if (f.z < 0) f.met = true; } if (f.z < -4) { f.on = false; f.g.visible = false; } }
      if (!f.iron && f.st === 'ride' && f.t > f.wait && play && (ride || f.z > 9) && !G.firing) { f.st = 'aim'; f.t = 0; } if (f.st === 'aim') { f.tell = Math.min(1, f.t / 0.75); if (f.tell >= 1) { f.st = 'ride'; f.t = 0; f.tell = 0; f.wait = 0.5 + R() * 0.8; if (play) shootAt(f); } }
    } else if (ride) { const r = f.m.root; r.position.x += f.vx * dt; f.vy -= 14 * dt; r.position.y += f.vy * dt; r.position.z += (f.vz - 7 * Math.min(1, f.t * 2)) * dt; if (r.position.y < -0.55) { if (!f.thud) { f.thud = 1; const p = r.getWorldPosition(V()); for (let i = 0; i < 8; i++) puff(p.x, 0.3, p.z, (Math.random() - 0.5) * 5, 1 + Math.random() * 2, G.v * 0.4, 0.4, 2.2, 1.1, 0xc79a6a, 0.55); sound.thud(); } r.position.y = -0.55; f.vy = Math.abs(f.vy) * 0.3; r.position.z -= G.v * 0.6 * dt; } r.rotation.x -= dt * 2.6; r.rotation.z -= f.side * dt * 1.6; f.x0 += f.side * dt * 1.6; f.z += dt * 1.8; if (f.t > 2.4) { f.on = false; f.g.visible = false; } }
    else { f.x += f.vx * dt; f.vy -= 14 * dt; f.y += f.vy * dt; f.z -= dt * (f.y < -2 ? 20 : 3); f.m.root.rotation.x += dt * 2.4; if (f.y < -TOP + 0.2) { f.y = -TOP + 0.2; f.vy *= -0.3; } if (f.t > 2) { f.on = false; f.g.visible = false; } }
    const X = ride ? f.x0 + 0.3 * Math.sin(realT * 0.7 + f.sway) : f.x, z = Z() + f.z + (ride ? 0.5 * Math.sin(realT * 0.9 + f.sway * 2) : 0); f.g.position.set(X, ride ? Math.max(-0.1, stage.ground(X, z)) + 0.02 : TOP + curve(clamp(X, -1.6, 1.6)) + f.y, z); if (ride) f.g.rotation.y = -(f.x0 - f.x) * 0.10; foePose(f); const lit = !!stage.night || stage.dark > 0.5; for (const o of [f.m.B.head, f.h.B.head]) for (const c of o.children) if (c.userData.eye) c.visible = lit;
    if (ride && Math.random() < dt * 14) puff(X + (Math.random() - 0.5) * 0.7, 0.15, z - 0.9 - Math.random(), (Math.random() - 0.5) * 1.6, 0.9 + Math.random(), G.v * 0.55, 0.25, 1.5 + Math.random(), 1.1, lit ? 0x4b5866 : 0xcfa578, 0.34);
  }
  function ballStep(dt) { for (const b of balls) { b.t += dt; const k = b.t / b.len; b.p.copy(b.a).lerp(v1.set(b.x, 1.15, 0), k); const y = b.p.y + TOP, z = b.p.z + Z(); if (b.st === 'in' || !b.gold) puff(b.p.x, y, z, 0, 0, VW() * 0.94, 0.13, 0.02, 0.2, b.gold ? GOLDC : REDC, 1, { hot: 1 }); if (k >= 1 && b.st === 'in') { b.st = 'past'; if (Math.abs(b.x - P.x) < 0.42 && P.y < 0.7 && P.act !== 'slide') { if (!hurt(b.why)) b.st = 'past'; } else { G.dodges++; if (Math.abs(b.x - P.x) < 1.2) { sound.whoosh(0.7); more(); } } } if (k > 1.35) b.gone = true; } balls = balls.filter((b) => !b.gone && !(b.gold && b.st === 'past' && b.t < b.len)); }

  function step(dt, rdt) {
    const play = G.state === 'play'; G.S += G.v * dt; realT += dt; if (play) G.t += dt; G.cue = null; heroStep(dt); train.position.z = G.S; train.updateMatrixWorld(true); stage.move(Z()); G.kick = Math.max(0, G.kick - rdt * 8); G.shake = Math.max(0, G.shake - rdt * 2.4); G.hit = Math.max(0, G.hit - rdt * 2); G.msgT -= rdt; G.comboT -= dt; if (G.comboT <= 0) G.combo = 0; G.dip = Math.max(0, (G.dip || 0) - rdt);
    for (const c of cars) { if (c.loose === 2) { for (const q of cars) if (q.i <= c.i) { q.fall = (q.fall || 0) + dt; q.dz -= q.fall * 7 * dt; } } const see = c.b > P.z - 16 && c.a < P.z + 88 && c.dz > -60, m = carPool[c.i % 10]; if (see) { c.mesh = m; m.userData.c = c; m.visible = true; m.position.set(0, Math.abs(Math.sin(realT * 9.2 + c.i)) * 0.012, c.z + c.dz); m.rotation.z = Math.sin(realT * 5.1 + c.i * 1.9) * 0.0045; } else if (m.userData.c === c) { m.visible = false; m.userData.c = null; } }
    const ez = cars.reduce((a, c) => (c.a < P.z + 88 ? c.b : a), 0); engine.position.z = lerp(engine.position.z, ez + 4, 1); if (engine.position.z < ez) engine.position.z = ez + 4;
    while (play && script.length && script[0].t <= G.t) { const e = script.shift(); ({ ride: () => spawn('ride', ...e.a), roof: () => spawn('roof', ...e.a), iron: () => spawn('iron', ...e.a), put: () => put(...e.a), say: () => say(...e.a), gap: widen, hole: () => { tun = { z: Z() + 7 * VW() }; hole.position.set(0, 0, tun.z); hole.visible = true; }, hat: () => { if (G.hats < T.hats) { G.hats++; say('FOUND YOUR HAT', 1.5); } }, jack: jackIn })[e.k](); }
    if (tun) { const d = Z() + 2 - tun.z, k = smooth(-6, 10, d) * (1 - smooth(HOLE - 26, HOLE + 4, d)); stage.dark = k; if (d > HOLE * 0.45 && G.base !== 'night') { G.base = 'night'; if (!G.firing && !G.painting) stage.setStyle('night'); } if (d > HOLE + 60) { hole.visible = false; tun = null; stage.dark = 0; } } { const j = J && J.st !== 'dead' ? 1 : 0; lamp.intensity = 8 * stage.dark + 26 * j; if (j) lamp.position.set(1.6, TOP + 2.6, Z() + J.z - 4); else lamp.position.set(P.x * 0.4 - 0.9, TOP + 2.3, Z() - 1.4); }
    // the gun
    gunT -= dt; const byHand = hands.kind !== 'touch'; if (play && !G.firing && !G.painting && P.act !== 'roll' && !P.down) { if (byHand) { if (hands.fire && gunT <= 0) { gunT = T.hand; handShot(); } } else if (gunT <= 0) { const f = best(); if (f) { gunT = T.auto; fire(chest(f, V()), f, 1, false, 0.5); } else if (J && J.st === 'on' && J.t > 0.2) { gunT = T.auto * 1.3; fire(jackAt(V()), { jack: 1 }, 1, false, 0.5); } } }
    if (play) eyeHold(); if (G.painting) G.meter = Math.max(0, G.meter - rdt * 0.42); else if (!G.firing) G.meter = Math.min(1, G.meter + dt / T.eye);
    if (G.firing > 0) { G.firing -= rdt; if (G.firing <= 0) { const m = G.queue.shift(); if (m) { if (alive(m.f)) { m.f.iron = false; if (m.f.plate) m.f.plate.visible = false; fire(m.head ? m.f.m.B.hat.getWorldPosition(V()) : chest(m.f, V()), m.f, 9, m.head, 1); } stage.flip(++G.flips); G.marks = G.marks.filter((q) => q !== m); G.firing = G.queue.length ? 0.16 : 0.42; } else eyeShut(); } }
    if ((step.a = (step.a || 0) + dt) > 0.05 && stage.dark < 0.9) { step.a = 0; const n = stage.night ? 0x4a5462 : 0x6e6660; v1.set(0, 4.7, G.S + engine.position.z + 12.6); puff(v1.x, v1.y + 0.2, v1.z, -2.6 + Math.random() * 1.2, 4.6 + Math.random() * 1.6, G.v * 0.66, 0.42, 3.4 + Math.random() * 2, 4.2, n, 0.78, { drag: 0.55 }); }
    for (const f of foes) foeStep(f, dt); foes = foes.filter((f) => f.on); ballStep(dt); thingStep(dt); if (J) jackStep(dt);
    pose(dt); for (const p of popups) { p.t += rdt; p.p.z += p.v * dt; p.p.y += dt * 0.9; } popups = popups.filter((p) => p.t < 1.0); for (const t of tracers) { t.t -= dt; t.a.z += t.v * dt; t.b.z += t.v * dt; } tracers = tracers.filter((t) => t.t > 0); for (const h of flying) { h.t += dt; h.vy -= 9 * dt; h.p.x += (h.vx || 0) * dt; h.p.y += h.vy * dt; h.p.z += h.vz * dt; } flying = flying.filter((h) => h.t < 1.5);
  }

  // ── the eye ──
  let shotCam = null; const cam = { fov: 0, x: 0, y: 0, eye: 0, j: 0 };
  function look(dt) {
    const wide = W > H, s = calm ? 0 : G.shake * G.shake, n = (f, p) => Math.sin(realT * f + p) * 0.6 + Math.sin(realT * f * 1.7 + p * 2) * 0.4; if (shotCam) { const [a, b, f] = shotCam; camera.position.set(a[0], a[1], a[2] + Z()); camera.fov = f; camera.up.set(0, 1, 0); camera.updateProjectionMatrix(); camera.lookAt(b[0], b[1], b[2] + Z()); return; }
    const eyeing = G.firing || G.painting; cam.eye += ((G.firing && !G.painting && !calm ? 1 : 0) - cam.eye) * damp(9, dt); cam.j += ((J && J.st !== 'in' ? 1 : J ? 0.6 : 0) - cam.j) * damp(1.6, dt); cam.x += (P.x * 0.62 - cam.x) * damp(7, dt); cam.y += (P.y * 0.4 - cam.y) * damp(9, dt);
    const fov = (wide ? 50 : 64) - (eyeing && wide ? 6 : 0) + G.kick * 0.5 + (P.act === 'roll' ? 3 : 0); if (!cam.fov || cam.wide !== wide) { cam.fov = fov; cam.wide = wide; } cam.fov += (fov - cam.fov) * damp(8, dt); camera.fov = cam.fov; const e = cam.eye, j = cam.j * (wide ? 0.6 : 1), low = P.act === 'slide' ? 0.35 : 0; cam.low = lerp(cam.low || 0, low, damp(8, dt));
    const sg = G.side || 0, ex = P.x + 0.34 * sg; camera.position.set(lerp(cam.x, ex, e) - 2.0 * j + n(1.1, 0) * 0.03 + s * n(31, 1) * 0.24, TOP + 2.75 + cam.y - cam.low - 1.1 * e + 0.5 * j + Math.abs(Math.sin(realT * 9.2)) * 0.02 + s * n(37, 2) * 0.2, Z() - (wide ? 3.9 : 4.3) + 1.2 * e - 0.6 * j); v1.set(lerp(cam.x * 0.7, ex + 1.2 * sg, e) + 2.7 * j, TOP + 0.55 + cam.y * 0.6 + 0.35 * e - 0.1 * j - (wide ? 0.55 : 0), Z() + 11 - 2 * j); camera.up.set(-P.vx * 0.012 + n(0.8, 1) * 0.010 + s * 0.03 * n(29, 4), 1, 0); camera.lookAt(v1); camera.updateProjectionMatrix();
  }

  const hud = createHud(ui, { G, P, stage, hands, px, chest, alive, get foes() { return foes; }, get balls() { return balls; }, get popups() { return popups; }, get tracers() { return tracers; }, get J() { return J; }, TOP, Z });
  function resize() { W = ui.clientWidth || innerWidth; H = ui.clientHeight || innerHeight; if (!W || !H) return; dpr = Math.min(devicePixelRatio || 1, 2); ui.width = Math.round(W * dpr); ui.height = Math.round(H * dpr); stage.resize(W, H, Math.min(dpr, Q.dpr) * scale); const s = getComputedStyle(ui); safe = { t: parseFloat(s.paddingTop) || 0, b: parseFloat(s.paddingBottom) || 0 }; }
  let scale = 1, prev = 0, avg = 16, wait = 0, paused = false, ended = () => {};
  function tick(now) { if (!hold) requestAnimationFrame(tick); let rdt = Math.min(0.05, (now - prev) / 1000 || 0.016); prev = now; hands.update(rdt); if (paused) return; if (!hold) { avg += (rdt * 1000 - avg) * 0.05; if ((wait -= rdt) < 0 && avg > 21 && scale > 0.5) { scale *= 0.86; wait = 1.6; resize(); } } advance(rdt); }
  function advance(rdt) { const want = G.painting ? 0.12 : G.firing ? 0.07 : G.dip > 0 ? 0.4 : G.state === 'lost' ? 0.3 : 1; G.slow += (want - G.slow) * damp(want < G.slow ? 30 : 8, rdt); const dt = rdt * G.slow; step(dt, rdt); look(rdt); camera.updateMatrixWorld(); hud.draw(W, H, dpr, safe); stage.render(dt); sound.run(G, rdt); if ((G.state === 'won' || G.state === 'lost') && (G.t2 += rdt) > 1.4 && !G.told) { G.told = true; ended({ won: G.state === 'won', bounty: G.bounty, kills: G.kills, lates: G.lates, returns: G.returns, best: G.best, why: G.why, place: G.state === 'won' ? 'start' : Object.keys(PLACES).filter((k) => PLACES[k] <= G.t).pop() }); } }
  G.base = style; layCars(0); stage.setStyle(style); resize(); addEventListener('resize', resize); if (!hold) requestAnimationFrame(tick);
  return { G, P, stage, hands, act, start, resize, sound, pause(p) { paused = p; sound.hush(p); }, onEnd(f) { ended = f; }, onMenu(f) { menu = f; }, get paused() { return paused; },
    debug: { step(n = 1, dt = 1 / 60, each) { for (let i = 0; i < n; i++) { each && each(dt); const want = G.firing ? 0.07 : G.dip > 0 ? 0.4 : 1; G.slow += (want - G.slow) * damp(want < G.slow ? 30 : 8, dt); step(dt * G.slow, dt); look(dt); camera.updateMatrixWorld(); stage.puffing(dt * G.slow); } }, frame: (dt = 1 / 60) => advance(dt), draw() { look(0.016); camera.updateMatrixWorld(); hud.draw(W, H, dpr, safe); stage.still = true; stage.render(0.001); stage.still = false; }, cam: (...c) => { shotCam = c.length ? c : null; }, get foes() { return foes; }, get balls() { return balls; }, get things() { return things; }, get cars() { return cars; }, get J() { return J; }, spawn, put, hero, TOP, Z, train, camera, px, chest } };
}
export { STYLES };
