// DUSTWAKE 2.5 — this file boots the page, puts a chapter up and takes it down, and
// runs the clock. Everything talks through one object, G. Where to look:
//
//   the ground    terrain.js (heights, digging, dunes), sandlook.js (how it looks),
//                 wakelook.js (what moves under it), stakes.js (what shows it), prints.js (boots)
//   solid things  physics.js (Rapier), things.js (loose), build.js (houses), machines.js
//   people        player.js (how he moves), rig.js (how he looks), hands.js (first person)
//   the enemy     worm.js, oldmother.js   tools   weapons.js (rifle, dynamite), hook.js (the skyhook), worn.js
//   quicksand     soup.js             the air   weather.js, birds.js, cloth.js
//   the picture   looks.js env.js materials.js models.js fx.js post.js camera.js quality.js vista.js
//   the chapters  levels/*.js, listed in levels/index.js; world.js is what they build with
//   the rest      controls.js hud.js menu.js audio.js save.js
//
// Address: ?chapter=breakdown starts one · ?view=first|third|high · ?quality=low|medium|high
//          ?debug  1-9 warp to a checkpoint, 0 cannot be killed, B a stick, N rifle
//          ?hold   boots without a clock; a test calls __dw.step(n) and __dw.draw()

import * as THREE from 'three';
import { goFull, keepAwake, createPacer, touch as TOUCH } from '../../lib/phone.js';
import { initPhysics, createPhysics, GROUPS } from './physics.js';
import { bake, U } from './materials.js';
import { createTerrain } from './terrain.js';
import { createPrints } from './prints.js';
import { LOOKS } from './looks.js';
import { createEnv } from './env.js';
import { createPost } from './post.js';
import { createFx } from './fx.js';
import { loadModels } from './models.js';
import { createFlock, createThings, createTethers } from './things.js';
import { createBuilder } from './build.js';
import { createWorld } from './world.js';
import { createMachines } from './machines.js';
import { createWorm } from './worm.js';
import { createRig } from './rig.js';
import { createPlayer } from './player.js';
import { createHands } from './hands.js';
import { createWorn } from './worn.js';
import { createHook } from './hook.js';
import { createSoup } from './soup.js';
import { createFlex } from './flex.js';
import { createWeather } from './weather.js';
import { createBirds } from './birds.js';
import { createCloths } from './cloth.js';
import { createVista } from './vista.js';
import { createStakes } from './stakes.js';
import { createWeapons } from './weapons.js';
import { createCamera, VIEWS } from './camera.js';
import { createOffers } from './offers.js';
import { createSight } from './sight.js';
import { createXr, openCanvas, vrHere } from './xr.js';
import { cut, cuttable } from './cutaway.js';
import { createControls } from './controls.js';
import { createHud } from './hud.js';
import { createMenus } from './menu.js';
import { createSfx } from './audio.js';
import { save, keep, record } from './save.js';
import { pickQuality } from './quality.js';
import { CHAPTERS, title as TITLE, holdout as HOLDOUT, byId } from './levels/index.js';
import { clamp, rnd, damp, wrapAngle } from './util.js';

const qs = new URLSearchParams(location.search), HOLD = qs.has('hold'), DEBUG = qs.has('debug');
const hud = createHud(), stage = document.getElementById('stage'), canvas = document.getElementById('c');
document.body.classList.toggle('thumb', TOUCH);

async function boot() {
  if (!document.createElement('canvas').getContext('webgl2')) { hud.fail('This needs WebGL 2.'); return; }
  const quality = { ...pickQuality(qs.get('quality') || save.quality, TOUCH) };
  const vr = await vrHere(), surface = vr ? openCanvas(canvas) : null; for (const b of document.querySelectorAll('button.vr')) b.classList.toggle('hide', !vr);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.NoToneMapping; renderer.info.autoReset = false;
  const camera = new THREE.PerspectiveCamera(60, 9 / 16, 0.12, 2600), post = createPost(renderer, { quality });
  const pacer = createPacer({ name: 'dustwake2', min: 0.5, onScale: () => resize() }); const sharp = Math.min(devicePixelRatio || 1, quality.dpr); let slow = 0, scale = 1, avg = 16;
  function resize() {
    const w = innerWidth, h = innerHeight, wide = w > h * 1.05; document.body.classList.toggle('wide', wide); if (!w || !h || G.xr) return; renderer.setPixelRatio(sharp * (TOUCH ? pacer.scale : scale)); renderer.setSize(w, h, false); camera.aspect = w / h;
    cam.fov = (wide ? 52 : Math.min(78, 2 * Math.atan(Math.tan(34 * Math.PI / 180) * (9 / 16) / camera.aspect) * 180 / Math.PI)) * save.fov; camera.updateProjectionMatrix(); post.resize(); document.documentElement.style.setProperty('--u', `${clamp(Math.min(w, h * (wide ? 1 : 9 / 16)) / 100, 3, wide ? 8 : 9) * (wide ? 0.86 : 1)}px`);
  }

  await initPhysics(); hud.load(0.15); const baked = bake(renderer, { size: quality.bake }), models = await loadModels((p) => hud.load(0.15 + p * 0.6)), sfx = createSfx(save);
  let L = null;                                 // everything that belongs to the chapter that is up
  let state = 'boot', back = 'title', noise = 0, punch = 0, hurt = 0, fade = 0, bars = 0, slowmo = 1, tracers = [], viewWant = VIEWS.includes(qs.get('view')) ? qs.get('view') : VIEWS.includes(save.view) ? save.view : 'third', tntAim = false, fireAim = false, near = null, nearD = 99;

  const G = {
    /** the dredger that matters most: how far, which way (world yaw from you to it), what it is doing
     *  ('none' 'patrol' 'curious' 'hunt' 'tell' 'up' 'taken'), seconds to the strike (99: none coming),
     *  whether it is after you, and hush: 1 while everything should hold its breath */
    threat: { w: null, d: 999, bearing: 0, state: 'none', t: 99, onYou: false, hush: 0 },
    THREE, renderer, camera, models, sfx, hud, save, quality, time: 0, real: 0, deadT: 0, dangerK: 0, drawn: [], worms: [], stats: null, xr: null, fp: false, view: 'third', camBack: 0, touch: TOUCH, post, pacer,
    get state() { return state; }, get camYaw() { return cam.yaw; }, get cam() { return cam; },
    // ── hearing ──
    earAt(x, z) { const c = cam.ears || camera.position, dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz); return { d, pan: d < 0.5 ? 0 : (-Math.cos(cam.yaw) * dx + Math.sin(cam.yaw) * dz) / d }; }, ear(p) { return this.earAt(p.x, p.z); },
    /** something shook the sand at (x, z). kind: step land thing machine cart blast crash */
    vibe(x, z, s, kind, src) { if (!L || s <= 0) return; if (kind === 'step' || kind === 'land') s *= 1 - 0.86 * this.weather.cover; if (s > 2.4) this.birds.noise(x, z, s); for (const w of this.worms) w.hear(x, z, s, kind, src); if (kind === 'step' || kind === 'land') noise = Math.max(noise, Math.min(1, s * 0.75)); if (s >= 0.9 && kind !== 'step' && kind !== 'crash') this.fx.ring(x, L.land.height(x, z), z, 0.22 + 0.10 * Math.min(4, s), 0.16); if (L.level.onVibe) L.level.onVibe(this, x, z, s, kind, src); },
    shake(a, x, z, soft) { const d = x === undefined ? 0 : Math.hypot(x - this.player.x, z - this.player.z), k = a * clamp(1.15 - d / 46, 0, 1); if (k < 0.01) return; cam.shake(k, soft); if (this.xr) { if (!soft) this.xr.rumble(120, Math.min(1, k), 0); return; } if (!soft) controls.rumble(180, Math.min(1, k), Math.min(1, k * 0.6)); }, punch(x, z, k = 1) { const d = Math.hypot(x - this.player.x, z - this.player.z); punch = Math.max(punch, k * clamp(1 - d / 34, 0, 0.8)); }, hurtFlash(n) { hurt = Math.min(1, hurt + n / 40); this.shake(0.5); }, vaulted() { cam.pitch *= 0.6; },
    hitMark(good) { hud.mark(good); }, solved() {},
    // ── big events ──
    boom(x, y, z, k = 1, src = null) {
      const { land, things, build, world, fx, player: P } = this, gy = land.height(x, z), low = y - gy < 1.6; fx.blast(x, y, z, k); this.cloths.blast(x, y, z, k); this.birds.noise(x, z, 6 * k); sfx.boom(this.earAt(x, z), 0.8 + 0.3 * k); if (low && !world.stoneAt(x, z)) { land.crater(x, z, 2.3 * k, 1.05 * k); } this.shake(1.1 * k, x, z); this.punch(x, z, 0.7 * k); this.vibe(x, z, 6, 'blast', src); if (low) this.prints.dent(x, z, 1.9 * k, 0.5);
      L.physics.near(x, y, z, 8 * k, (T, d, dx, dy, dz) => { if (T.swallowed || T.held) return; const f = (1 - d / (8 * k)) ** 1.3 * 15 * k, m = T.kind === 'rag' ? T.mass : Math.min(T.mass, 90 + T.mass * 0.25); if (T.kind === 'piece') return; if (T.body.isFixed()) { if (T.strike && d < 5.5) T.strike(x, z, k); if (T.onBlast) T.onBlast(T, d, k); return; } T.push(dx / (d + 0.3) * f * m, (dy / (d + 0.3) * 0.6 + 0.65) * f * m, dz / (d + 0.3) * f * m, { x: T.p.x + rnd(0.15), y: T.p.y + rnd(0.15), z: T.p.z + rnd(0.15) }); if (T.def) things.hit(T, f * 1.6, 'blast'); });
      build.strike(x, y, z, 4.6 * k, 1.5 * k); for (const w of this.worms) { if (w.dead || w.state === 'limp') continue; const m = w.above ? w.H : { x: w.x, y: land.height(w.x, w.z) - w.depth, z: w.z }, d = Math.min(Math.hypot(m.x - x, (m.y - y) * 0.6, m.z - z), w.above ? Math.hypot(w.at(4 * w.size, tv).x - x, tv.y - y, tv.z - z) : 99); if (d < 5.2 * k * Math.max(1, w.size)) w.hurt(w.kind === 'pup' ? 9 : 2.2 * k, 'blast', x, z); }
      if (P.alive) { const d = Math.hypot(P.x - x, P.y + 0.8 - y, P.z - z); if (d < 5.6 * k) { const f = 1 - d / (5.6 * k), n = d < 2.0 * k ? 130 : 78 * f, dx = (P.x - x) / (d + 0.2), dz = (P.z - z) / (d + 0.2); P.hurt(n, dx * 11 * f, 4 + 6 * f, dz * 11 * f, 'blast'); } } if (L.level.onBoom) L.level.onBoom(this, x, y, z, k);
    },
    /** something very heavy came down here */
    crush(x, z, r, why) { for (const w of this.worms) if (!w.dead && w.state !== 'limp') { const d = Math.min(Math.hypot(w.x - x, w.z - z), Math.hypot(w.H.x - x, w.H.z - z)); if (d < r + w.size) w.hurt(99, why); } const P = this.player; if (P.alive && Math.hypot(P.x - x, P.z - z) < r * 0.6) P.hurt(120, 0, 2, 0, 'crush'); },
    spitBack(w, T) { if (T.gone) return; T.letGo = false; w.carry = null; T.spat = true; T.swallowed = null; T.held = false; const m = w.H, P = this.player, y = L.land.height(m.x, m.z) + 0.8; T.body.setBodyType(L.physics.RAPIER.RigidBodyType.Dynamic, true); T.group(GROUPS.PROP); T.body.setTranslation({ x: m.x, y: Math.max(y, m.y), z: m.z }, true); T.read(); T.p0 = { ...T.p }; const d = Math.hypot(P.x - m.x, P.z - m.z), v = Math.min(17, 5 + d * 0.62); T.body.setLinvel({ x: (P.x - m.x) / d * v, y: 7.5, z: (P.z - m.z) / d * v }, true); T.lit.fuse = Math.max(T.lit.fuse, 1.35); sfx.spit(this.earAt(m.x, m.z)); this.fx.gore(m.x, y, m.z, 0.5, 0, 5, 0); if (L.level.onSpit) L.level.onSpit(this, w); },
    onHunt(w) { if (w.onYou && state === 'play') { sfx.sting('hunt'); if (!save.met) { save.met = true; keep(); hud.note('STOP DEAD, OR SWERVE', 3.4); } if (L.level.onHunt) L.level.onHunt(this, w); } }, onKill(w, why) { sfx.sting('kill'); if (L.level.onKill) L.level.onKill(this, w, why); else if (why === 'blast' && w.kind !== 'pup') tell('fed', 'You FED it a stick of dynamite? I am putting that on the town sign.', 1.6); }, onDead(w) { if (L.level.onDead) L.level.onDead(this, w); }, onSwallow(w, T) { if (L.level.onSwallow) L.level.onSwallow(this, w, T); }, onWormHurt(w) { if (L.level.onWormHurt) L.level.onWormHurt(this, w); },
    onDeath(why, w) { if (state !== 'play') return; this.stats.deaths++; state = 'dead'; this.deadT = 0; sfx.sting('dead'); controls.show(false); if (why === 'worm') punch = 0.9; if (L.level.onDeath) L.level.onDeath(this, why, w); },
    muzzle(d) { const m = tv.set(0, 0, 0); if (this.fp && cam.fpK > 0.9) hands.muzzle(m); else { m.copy(L.rig.at('handR')).addScaledVector(d, 0.85); } this.muzzleAt = m.clone(); this.fx.muzzle(m.x, m.y, m.z, d.x, d.y, d.z); cam.recoil = 1; cam.pitch -= 0.012; this.shake(0.16); },
    tracer(to) { const a = this.muzzleAt, g = tracerMesh.clone(); g.position.copy(a).lerp(to, 0.5); g.scale.set(1, a.distanceTo(to), 1); g.quaternion.setFromUnitVectors(UP, tv.subVectors(to, a).normalize()); scene.add(g); tracers.push({ g, t: 0.07 }); },
    lineHits(o, d, q) { const p = q.m; for (let i = 0; i < p.count; i += 1) { p.getMatrixAt(i, tm); tv.setFromMatrixPosition(tm).sub(o); const t = tv.dot(d); if (t > 0 && tv.addScaledVector(d, -t).length() < 0.22) return true; } return false; },
    say: (who, text, o) => { if (save.subs && !(who === 'DOT' && L && L.level.gone)) hud.say(who, text, o); }, note: (t, s) => hud.note(t, s), goal(t) { L.goal = t; }, keepAt(i) { L.cp = i; L.saved = snapshot(); },
    /** Holdout: the run is over */
    over() { if (state === 'end') return; state = 'end'; controls.unlock(); controls.show(false); menus.end(L.level, this.stats, { best: false, old: { t: 0 } }, L.level.over(G)); },
    /** the chapter is done */
    win(extra = {}) { if (state !== 'play') return; state = 'won'; sfx.sting('win'); controls.show(false); keepAwake(false); const s = this.stats, r = L.level.score ? L.level.score(this) : record(L.level.id, { t: s.time, deaths: s.deaths }); setTimeout(() => { state = 'end'; controls.unlock(); menus.end(L.level, s, r, extra); }, HOLD ? 0 : extra.wait ?? 1800); },
    /** 'third' 'first' 'high': the lens sweeps there, nothing stops */
    setView(v, cut = false) { if (this.xr) v = 'first'; this.view = v; this.fp = v === 'first'; if (cam.to) cam.to(v, cut); const b = controls.button('view'); b.classList.toggle('lit', this.fp); b.classList.toggle('high', v === 'high'); }, setFp(on) { this.setView(on ? 'first' : 'third'); },
  };
  const tv = new THREE.Vector3(), tm = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0), tracerMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 5), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 6, 2.6), transparent: true, opacity: 0.55, depthWrite: false }));
  let scene = new THREE.Scene(), cam = { fov: 60, yaw: 0, fpK: 0 }, hands = null;
  const controls = createControls(stage, { touch: TOUCH, save, playing: () => state === 'play', lifting: () => !!(L && L.hook && L.hook.T), onUnlock: () => { if (state === 'play' && !HOLD) pause(); } }); G.controls = controls;
  addEventListener('resize', resize); resize(); if (TOUCH) stage.addEventListener('pointerup', () => goFull());

  // ── a chapter goes up ──
  // a chapter keeps its notes on itself (this.took, this.cutDone): begun again, it begins with none of them
  const clean = new Map(), wipe = (level) => { const was = clean.get(level) || clean.set(level, { ...level }).get(level); for (const k of Object.keys(level)) if (!(k in was)) delete level[k]; Object.assign(level, was); };
  function load(level) {
    if (L) unload(); wipe(level); scene = new THREE.Scene(); const physics = createPhysics(), look = LOOKS[level.look]; G.worms = []; G.drawn = []; G.scene = scene; G.level = level;
    const land = createTerrain({ physics, renderer, scene, level, quality }), env = createEnv({ scene, renderer, quality }), prints = createPrints({ renderer, size: quality.prints }), fx = createFx({ scene, quality, puffTexture: baked.puff, env, land }), flock = createFlock({ scene, models });
    Object.assign(G, { physics, land, env, prints, fx, flock }); const world = createWorld({ G, scene, models, physics, land, flock, env }); G.world = world; env.set(look); post.setLook(look); fx.setLook(look);
    const things = createThings({ G, physics, scene, models, flock, land }), build = createBuilder({ G, physics, flock, land, scene, models }), tethers = createTethers({ G, models, scene }); Object.assign(G, { things, build, tethers }); const rig = createRig({ G, scene, models, physics, world }), player = createPlayer({ G, physics, land, rig }), weapons = createWeapons({ G, scene, models, physics, land }); Object.assign(G, { rig, player, weapons }); G.machines = createMachines({ G, scene, models, physics, land, world, flock });
    cam = createCamera({ G, camera, physics }); hands = createHands({ G, scene, models }); G.hands = hands; G.sight = createSight({ G, scene, physics }); const hook = createHook({ G, scene, physics, land }), soup = createSoup({ G, physics, land }), flex = createFlex({ G, physics, land }), worn = createWorn({ scene, models }); Object.assign(G, { hook, soup, worn, flex }); G.weather = createWeather({ G, scene, env, land, physics, sfx, quality }); G.birds = createBirds({ G, scene, land, sfx }); G.cloths = createCloths({ G, scene, land }); G.stats = { time: 0, deaths: 0, kills: 0, shots: 0, thrown: 0 }; L = { level, physics, land, env, prints, fx, flock, world, things, build, tethers, rig, player, weapons, hook, soup, worn, goal: '', cp: 0, stock: [], kit: { sticks: level.sticks || 0, rifle: !!level.rifle, hook: !!level.hook, tool: level.hook && !level.rifle ? 'hook' : 'rifle', ammo: level.rifle ? 8 : 0, spare: level.spare || 0 } }; G.L = L;
    G.addWorm = (o) => { const w = createWorm({ G, scene, models, physics, land, index: G.worms.length, ...o }); G.worms.push(w); return w; };
    /** something the chapter cannot do without: if it is lost, there is another one */
    G.stock = (type, x, z, o = {}) => { const S = { type, x, z, o, T: things.spawn(type, x, z, o), t: 0 }; S.y = S.T.p.y; if (o.onMake) o.onMake(S.T); L.stock.push(S); return S; };
    physics.onImpact = (T, dv, k) => { const x = T.p.x, z = T.p.z, gy = land.height(x, z), onSand = T.p.y - gy < (T.r || 0.3) + 0.45 && land.rockAt(x, z) < 0.5 && land.inside(x, z) && !world.stoneAt(x, z, -0.1), m = T.mass, loud = (T.def ? T.def.loud : T.noise) || 0.5, big = clamp(Math.sqrt(m / 25), 0.25, 3.2); sfx.knock(onSand ? 'sand' : T.surface, G.earAt(x, z), k * Math.min(1.4, 0.35 + big * 0.5) * (onSand ? 0.8 : 1)); if (onSand && T.surface === 'metal') sfx.knock('metal', G.earAt(x, z), k * 0.35 * big);
      if (onSand && k > 0.12) { const s = clamp(k * loud * big * 2.1, 0, 5); if (s > 0.2 && T.kind !== 'rag') G.vibe(x, z, s, 'thing', T); fx.dust(x, gy, z, Math.min(9, 2 + 5 * k * big), 0.6 + 0.5 * big); prints.dent(x, z, Math.min(1.2, (T.r || 0.3) * 1.1), clamp(0.3 + k, 0, 0.95)); if (big > 1.6 && k > 0.3) { fx.ring(x, gy, z, 0.5 * big, 0.3); G.shake(0.16 * big * k, x, z); land.crater(x, z, T.r * 1.1, 0.16 * big * k); } } else if (k > 0.35 && T.surface === 'wood') fx.dust(x, T.p.y - 0.2, z, 2, 0.6);
      if (T.def) things.hit(T, dv, 'fall'); if (T.kind === 'thing' && m > 700 && dv > 3) G.crush(x, z, T.r * 0.9, 'boulder'); };
    G.stakes = createStakes({ G, scene, models, physics, land, flock }); level.build(G, world); physics.sync(); for (let i = 0; i < 40; i++) { tethers.update(1 / 60); physics.step(1 / 60); } for (const w of G.worms) w.lose(); L.land.settle(); land.bakeLight(U.uSunDir.value, world.tall); G.vista = createVista({ G, scene, env, land, models, flock, quality, level, look });
    const s = world.checkpoints[0] || { x: 0, z: 0 }; stand(s); L.saved = snapshot(); rig.pose(player, 0.016, 1); cuttable(scene); G.setView(level.menu ? 'third' : level.view && !save.chose && !qs.get('view') ? level.view : viewWant, true); offers.load(level); cam.snap(); sfx.music(true, level.key || 40);
    scene.traverse((o) => { if (o.isMesh && o.material && !o.material.userData.dressed && o.material.isMeshStandardMaterial && !o.material.userData.plain) o.material.userData.plain = true; });
  }
  function unload() { hud.hush(); G.polite = false; if (G.hush) { G.hush = false; sfx.still(false, 0.1); } G.weather.dispose(); G.birds.dispose(); G.cloths.dispose(); G.vista.dispose(); G.stakes.dispose(); L.hook.dispose(); L.worn.dispose(); sfx.hum(0, 0); L.weapons.dispose(); L.tethers.clear(); L.things.clear(); L.build.clear(); for (const w of G.worms) w.dispose(); hands.dispose(); G.sight.dispose(); L.rig.dispose(); L.player.dispose(); L.fx.dispose(); L.flock.dispose(); L.world.dispose(); L.land.dispose(); L.physics.dispose(); for (const t of tracers) scene.remove(t.g); tracers = []; scene.traverse((o) => { if (o.shadow && o.shadow.dispose) o.shadow.dispose(); }); renderer.renderLists.dispose(); L = null; }
  const snapshot = () => { const W = L.weapons; return { sticks: W.sticks, rifle: W.rifle, hook: W.hook, tool: W.tool, ammo: W.ammo, spare: W.spare }; };
  function stand(c) { L.hook.clear(); const y = c.y ?? L.world.top(c.x, c.z); L.player.place(c.x, y + 0.03, c.z, c.yaw || 0); cam.yaw = c.yaw || 0; cam.pitch = 0.1; cam.snap(); if (G.xr) G.xr.face(cam.yaw); const W = L.weapons, k = L.saved || L.kit; W.sticks = Math.max(k.sticks, c.sticks || 0); W.rifle = k.rifle; W.hook = !!k.hook; W.tool = k.tool || 'rifle'; W.ammo = k.rifle ? Math.max(k.ammo, 4) : 0; W.spare = k.rifle ? Math.max(k.spare, c.spare || 0) : 0; W.reload = 0; }
  function respawn() { hud.black(true); state = 'wait'; const back = () => { L.weapons.clear(); G.stakes.reset(); if (L.player.takenBy) L.player.takenBy = null; const c = L.world.checkpoints[L.cp]; stand(c); for (const w of G.worms) if (!w.dead && w.state !== 'limp' && !w.dying && !w.keep) { w.place(w.home.x, w.home.z); w.hp = Math.max(w.hp, w.hpMax * 0.5); w.belly.length = 0; w.gas = 0; } for (const S of L.stock) if (S.T.gone || Math.hypot(S.T.p.x - S.x, S.T.p.z - S.z) > (S.o.leash || 7)) { if (!S.T.gone) S.T.remove(); remake(S); } if (L.level.onRespawn) L.level.onRespawn(G, c); for (const w of G.worms) w.deaf = Math.max(w.deaf, 4); if (G.stats.deaths === 3) tell('three', 'That is three. The undertaker does a card, you know. The tenth one is free.', 1.2); if (why && !said.has(why)) { said.add(why); G.say('DOT', why); } why = ''; L.fx.clear(); state = 'play'; hud.overlay(null); controls.show(true); controls.quiet(); hud.black(false); }; if (HOLD) back(); else setTimeout(back, 340); }
  function remake(S) { S.t = 0; S.T = L.things.spawn(S.type, S.x, S.z, S.o); if (S.o.onMake) S.o.onMake(S.T); }

  // ── states ──
  function go(id, { quiet = false } = {}) { const lv = byId(id); if (!lv) return; hud.black(true); state = 'wait'; hud.overlay(null); hud.hush(); const run = () => { load(lv); if (lv.menu) { state = 'title'; menus.title(); hud.show(false); controls.show(false); controls.unlock(); keepAwake(false); } else { save.last = id; keep(); state = 'play'; hud.show(true); controls.quiet(); controls.show(true); keepAwake(true); if (lv.intro && !quiet) cam.intro = { t: 0, len: lv.introLen || 5.2, path: lv.intro(G) }; hud.card(lv.kicker, lv.name, lv.line); if (lv.start) lv.start(G); } hud.black(false); }; if (HOLD) run(); else setTimeout(run, 380); }
  function pause() { if (state !== 'play') return; state = 'pause'; back = 'pause'; controls.show(false); controls.unlock(); keepAwake(false); menus.pause(L.level, L.goal, { dev: controls.device, hook: L.weapons.hook, rifle: L.weapons.rifle, glyph: (b) => controls.input.glyph(b) }); }
  function resume() { state = 'play'; hud.overlay(null); controls.show(true); controls.quiet(); if (!TOUCH && !G.xr) controls.lock(); keepAwake(true); }
  const offers = (G.offers = createOffers(G, { save, keep, controls }));
  const menus = createMenus({ hud, controls, save, keep, sfx, chapters: CHAPTERS, holdout: HOLDOUT, touch: TOUCH, vr, act: { vr: () => { hud.note(''); xr.enter().catch((e) => { console.warn(e); hud.note('THE HEADSET SAID NO', 3); }); }, play: go, resume, retry: () => { resume(); respawn(); }, restart: () => go(L.level.id, { quiet: true }), home: () => go('title'), next: () => { const i = CHAPTERS.indexOf(L.level), n = CHAPTERS[i + 1]; go(n ? n.id : 'title'); }, options(from) { back = from; state = 'options'; }, closed() { state = back; }, changed(k) { sfx.volumes(); if (k === 'fov' || k === 'view') { if (k === 'view') { viewWant = save.view; save.chose = true; if (L && !L.level.menu) G.setView(viewWant); } resize(); } } } });
  document.getElementById('pauseBtn').addEventListener('pointerup', (e) => { e.preventDefault(); pause(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play' && !HOLD) pause(); });

  // ── the goggles ──
  let seen_ = 'third', xrT = 0; const xr = createXr({ G, renderer, camera, attributes: surface, save, touch: TOUCH, act: { pause: () => pause(),
    started() { seen_ = G.view; controls.forced = 'xr'; controls.show(false); controls.unlock(); cam.intro = null; bars = 0; G.setView('first', true); if (sfx.ctx) sfx.ctx.resume().catch(() => {}); xrT = performance.now(); G.xr.face(cam.yaw); if (state === 'pause') resume(); renderer.setAnimationLoop((now, frame) => { if (!frame || !G.xr) return; let d = Math.min(0.1, (now - xrT) / 1000); xrT = now; if (!HOLD) while (d > 0) { const s = Math.min(d, 1 / 30); step(s); d -= s; } draw(HOLD ? 1 : undefined, HOLD ? 1 / 60 : 0); }); },
    ended() { renderer.setAnimationLoop(null); controls.forced = ''; G.setView(L && L.level.menu ? 'third' : seen_, true); cam.snap(); camera.near = 0.12; resize(); if (state === 'play') pause(); } } });

  // ── one step of the world ──
  function step(dt) {
    const inp = controls.read(dt); if (G.xr) G.xr.read(inp, dt, state); G.real += dt; if (!L) return; if (inp.any && sfx.ctx && sfx.ctx.state !== 'running') sfx.ctx.resume().catch(() => {});
    if (state === 'title' || state === 'pause' || state === 'options' || state === 'end') { menus.step(inp, state); if (state === 'pause' && (inp.pause || inp.back)) resume(); if (state !== 'title' && !(state === 'options' && back === 'title') && state !== 'end') return; }
    if (state === 'play' && inp.pause) { pause(); return; }
    const P = L.player, W = L.weapons; let live = state === 'play'; if (cam.intro) { if (inp.any && cam.intro.t > 0.5 && !HOLD) { const I = cam.intro; if (I.twice && !(G.real - I.asked < 3)) { I.asked = G.real; hud.say('', 'Again to skip', { now: true, secs: 2 }); } else I.t = Math.max(I.t, I.len - 0.5); } inp.mx = inp.my = 0; inp.jump = inp.use = inp.fire = inp.fired = inp.tnt = false; }
    if (G.auto) { Object.assign(inp, G.auto); for (const k of ['jump', 'use', 'fired', 'view', 'turn', 'swap']) if (G.auto[k]) G.auto[k] = false; }
    // the world slows for the worst moments
    const want = state === 'dead' && P.takenBy && G.deadT < 0.6 ? 0.38 : G.slowT > 0 ? 0.35 : 1; if (G.slowT > 0) G.slowT -= dt; slowmo += (want - slowmo) * 0.2; const sd = dt * slowmo; acc += sd; if (state === 'dead') { // it is over quickly and he is back at once: the mouth, one line about what he did wrong, and up he gets
      G.deadT += dt; const w = P.takenBy ? 0.95 : 0.7; if (G.deadT > w && !shown && !L.level.over) { shown = true; why = blame(P); menus.dead(P.cause, why, G.stats.deaths); } if (shown && ((G.deadT > w + 0.3 && inp.any) || G.deadT > (P.takenBy ? 2.7 : 2.4))) { shown = false; if (G.deadT > 2) why = ''; respawn(); return; } } else shown = false; if (live) { watch(P, dt); close(P, dt); }
    if (live) { G.stats.time += dt; inp.camYaw = cam.yaw; inp.face = undefined; if (G.fp && !P.gun && P.aim < 0.3 && !P.vaulting) { const r = wrapAngle(P.moveYaw - cam.yaw), n = Math.abs(r) > 1.7 ? wrapAngle(r - Math.PI) : r; inp.face = cam.yaw + (P.speed > 0.6 ? clamp(n, -0.6, 0.6) : 0); } if (inp.view) { const v = offers.take(); /* a view taken because it was offered is for this place: what he likes best is still what he chose himself */ if (v) { G.setView(v.view); if (v.see && v.view === 'high') cam.survey = { x: v.see[0], z: v.see[1], d: v.see[2], t: 0, len: 4 }; } else { viewWant = VIEWS[(VIEWS.indexOf(G.view) + 1) % VIEWS.length]; G.setView(viewWant); save.view = viewWant; save.chose = true; keep(); } sfx.tick(); hud.note({ third: 'OVER THE SHOULDER', first: 'THROUGH HIS EYES', high: 'FROM ABOVE' }[G.view], 1); } play(inp, dt, P, W); } else { inp.mx = inp.my = 0; inp.jump = false; inp.camYaw = cam.yaw; W.aim(false); }
    if (inp.jump && live) jumped = true; else if (!live) jumped = false; while (acc >= 1 / 60 - 1e-6) { acc -= 1 / 60; inp.jump = jumped; tick(1 / 60, inp); inp.jump = jumped = false; }      // a press that falls between two ticks (a fast screen, or the world slowed down) waits for the next one
    // how bad is it
    near = null; nearD = 999; for (const w of G.worms) { if (w.dead || w.state === 'limp' || w.asleep) continue; const d = Math.hypot(w.x - P.x, w.z - P.z); if (d < nearD) { nearD = d; near = w; } } const hunted = near && G.worms.some((w) => w.hunting && !w.dead && w.state !== 'limp'), you = G.worms.find((w) => w.onYou && !w.dead && w.state !== 'limp'); noise = Math.max(0, noise - dt * 1.5); const cl = near ? clamp(1 - nearD / 40, 0, 1) : 0, dg = live || state === 'dead' ? (you ? 0.62 + 0.38 * cl : hunted ? 0.42 : cl > 0.55 ? 0.28 : 0.08) : 0; G.dangerK += ((you ? clamp(1.1 - nearD / 45, 0.25, 1) : 0) - G.dangerK) * damp(3, dt); G.danger = dg;
    // what everyone may ask about the one that matters: the camera, his face, the sound
    { const w = you || near, A = w && w.act, T = G.threat; T.w = w || null; T.d = w ? Math.hypot(w.x - P.x, w.z - P.z) : 999; T.bearing = w ? Math.atan2(w.x - P.x, w.z - P.z) : 0; T.onYou = !!you; T.t = A && A.t < A.tell ? A.tell - A.t : 99; T.state = !w ? 'none' : P.takenBy ? 'taken' : A ? (A.t < A.tell ? 'tell' : 'up') : w.state === 'hunt' ? 'hunt' : w.state === 'curious' || w.state === 'search' ? 'curious' : 'patrol'; T.hush = 0; for (const o of G.worms) T.hush = Math.max(T.hush, o.hush || 0); if (live && T.d < 30) { if (T.hush > 0.5 && !held) controls.rumble(240, 0.3, 0.5); if (T.state === 'up' && was !== 'up') controls.rumble(420, 1, 1); } held = T.hush > 0.5; was = T.state; }
    ear.yaw = cam.yaw + (G.fp ? cam.fl.x : 0); ear.x = P.x; ear.z = P.z; ear.live = live; ear.state = state; ear.sand = P.onSand; ear.speed = P.speed; ear.noise = noise; ear.chapter = L.level.id;
    sfx.update(L.env.gust, cl * (near && near.speed > 1 ? clamp(near.speed / 9, 0.25, 1) : 0.6), L.level.menu ? 0 : Math.max(dg, L.level.tension || 0), dt, ear); if (cl > 0.6 && live) cam.shake(0.10 * cl, true);
    if (G.hush) hud.ear(dt, 0, 0, 'NOTHING'); else hud.ear(dt, clamp(Math.max(noise, cl * 0.55 + (hunted ? 0.35 : 0)), 0, 1), you ? 2 : hunted || (near && near.state === 'curious') ? 1 : 0, you ? 'HUNTING YOU' : G.weather.cover > 0.6 ? 'THE WIND COVERS YOU' : hunted || noise > 0.5 || (near && near.state === 'curious') ? 'LISTENING' : 'QUIET');
    const hd = G.xr && cam.heed, tw = hd ? (Math.abs(wrapAngle(Math.atan2(hd.x - P.x, hd.z - P.z) - cam.yaw)) > 0.7 ? hd : null) : you && live && nearD < 80 && !cam.intro && !seen(you) ? you : null;      // nobody turns your head for you in a headset: the arrow says where to look
    hud.threat(tw ? -(Math.atan2(tw.x - P.x, tw.z - P.z) - cam.yaw) : null, 0.9); hud.update(dt, () => sfx.radio()); offers.update(dt, live);
    punch = Math.max(0, punch - dt * 1.7); hurt = Math.max(0, hurt - dt * 1.1); hud.cine(!!cam.intro || state === 'won'); bars += (((cam.intro && !cam.intro.bare) || (state === 'dead' && P.takenBy) || state === 'won' ? 0.075 : 0) - bars) * damp(5, dt); fade += (1 - fade) * damp(3, dt);
    if (DEBUG) debug(P, W);
  }
  const BACKLIT = { morning: 2.4, night: 1.4, blood: 1.5 }; const ABOVE = { blood: 3.4 };
  const ear = { threat: G.threat };
  let acc = 0, shown = false, jumped = false, held = false, was = 'none', why = ''; const said = new Set();      // the same advice is not given twice
 
  /** can he see it for himself? then no arrow has to point at it */
  function seen(w) { tv.set(w.x, L.land.height(w.x, w.z) + w.size, w.z).project(camera); return tv.z < 1 && Math.abs(tv.x) < 0.94 && Math.abs(tv.y) < 0.92; }

  // ── what he has been doing, so that a death can be explained by its last second ──
  const lately = { straight: 0, still: 0, yaw: 0, landed: 9, air: false };
  function watch(P, dt) { const run = P.onSand && P.speed > 3.8, y = lately; if (run && Math.abs(wrapAngle(P.moveYaw - y.yaw)) < 0.5) y.straight += dt; else { y.straight = 0; y.yaw = P.moveYaw; } y.yaw += wrapAngle(P.moveYaw - y.yaw) * damp(1.2, dt); y.still = P.speed < 0.4 ? y.still + dt : 0; y.landed += dt; if (y.air && P.ground && P.onSand) y.landed = 0; y.air = !P.ground; y.held = P.held ? P.held.label || (P.held.def && P.held.def.name) || '' : ''; }
  function blame(P) {
    const y = lately; if (P.cause !== 'worm') return ''; if (y.held) return `Never go shopping while it is awake. Drop the ${y.held}.`; if (y.landed < 0.9) return 'You jumped on its ceiling. It heard.';
    return y.straight > 0.8 ? 'You ran straight. It comes up where you are going to be.' : y.still > 0.7 ? 'You stopped too late. Stop before it goes under.' : P.sneaking ? 'Quiet feet. Not quiet enough.' : 'So close. Swerve the moment the ridge goes flat.';
  }
  /** it came up and he is not in it: that is worth a moment, and the first time, a word */
  function close(P, dt) { for (const w of G.worms) { const A = w.act; if (!A || A.near || !A.live || A.show || A.type === 'pout' || A.type === 'take' || A.type === 'chase') continue; A.up = (A.up || 0) + dt; if (A.up < 0.16) continue; A.near = true; if (P.ride || Math.hypot(P.x - A.x, P.z - A.z) > 2.6 + 2.2 * w.size) continue; G.stats.close = (G.stats.close || 0) + 1; G.slowT = Math.max(G.slowT || 0, G.fp ? 0.62 : 0.34); tell('close', 'Did it MISS you? Nobody gets missed! Do it again. No. Do not do it again.', 1.4); } }
  const told = new Set(); function tell(k, text, late = 0) { if (told.has(k)) return; told.add(k); setTimeout(() => { if (state === 'play') G.say('DOT', text); else told.delete(k); }, HOLD ? 0 : late * 1000); }
  const input0 = { mx: 0, my: 0 };

  function play(inp, dt, P, W) {
    // aim: the thing in your hands, or a stick; the rifle is point and shoot
    const T = P.held, busy = P.down || P.mantle || P.sink > 0.3, hasTnt = W.sticks > 0, K = L.hook; if (inp.swap && W.hook && W.rifle && !T) { if (K.T) K.set(); W.tool = W.tool === 'hook' ? 'rifle' : 'hook'; sfx.grab('metal'); } const hookOut = (W.hookOut = !!W.hook && !G.polite && !T && !P.ride && (W.tool === 'hook' || !W.rifle)), gun = W.rifle && !T && !hookOut && !G.polite; W.range = 9 + 16 * clamp(0.55 - cam.pitch * 0.9, 0, 1.15); const over = G.view === 'high', pitch = G.xr ? G.xr.aimPitch : cam.handPitch, yaw = G.xr ? G.xr.aimYaw : cam.yaw; G.sight.find(over && gun && P.aim < 0.2 && !busy);
    const wantTnt = !busy && !T && !K.T && ((inp.tnt && true) || (!W.rifle && !hookOut && inp.fire)), wantToss = !busy && T && inp.fire && !P.ride; if (wantTnt && !hasTnt) { if (!tntAim && (inp.fired || !tntDry)) { tntDry = true; if (W.maxSticks) hud.note('NO DYNAMITE', 1); } } else if (!inp.tnt && !inp.fire) tntDry = false;
    const aiming = (wantTnt && hasTnt) || wantToss; P.aim += ((aiming ? 1 : 0) - P.aim) * damp(12, dt); W.aim(aiming && P.aim > 0.25, yaw, pitch, G.fp, wantToss ? T : null);
    if (tntAim && !wantTnt) { if (P.aim > 0.3 && !busy && !T) { W.throwStick(yaw, pitch, G.fp); W.sticks--; G.stats.thrown++; L.rig.st.throwT = 1; } } if (fireAim && !wantToss && T && P.held === T) { const v = W.toss(T, yaw, pitch, G.fp); P.let(v, T.carry && T.carry.mode ? 0.5 : 5); L.rig.st.throwT = 1; sfx.toss(); if (L.level.onThrow) L.level.onThrow(G, T); } tntAim = wantTnt && hasTnt; fireAim = wantToss; cam.busy = aiming || !!inp.fire || !!inp.use || !!K.T;
    P.gun = (gun || hookOut) && !aiming && !P.down; cam.zoom += (((gun && inp.sneak && G.fp) ? 0.5 : 0) - cam.zoom) * damp(12, dt); if (gun && !inp.tnt && inp.fire && !busy) W.fire(G.xr ? G.xr.aim : over ? G.sight : camera); if (inp.reload && !hookOut) W.load();
    if (hookOut && !busy && !aiming) { if (K.T) { if (inp.turn) K.next(); if (inp.fired && K.cool <= 0) K.fling(); } else if (inp.fired && K.cool <= 0) { if (K.over && K.grab(K.over)) K.cool = 0.25; else sfx.hook('slip'); } } W.holding = !!K.T; W.ready = !!K.over; W.load01 = K.T ? clamp(K.T.mass / 300, 0.1, 1) : 0; W.hookKick = K.kick || 0;
    // hands: the nearest thing worth touching
    let act = null, bd = 1e9; const look = (x, y, z) => { const dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz), a = Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dz) - cam.yaw), Math.cos(Math.atan2(dx, dz) - cam.yaw))); return d * (1 + a * 0.55) + Math.abs(y - P.y - 0.8) * 0.4; };
    const F = K.T; for (const u of L.world.uses) { if (!u.when() || (F && !u.floats)) continue; const d = Math.hypot(u.x - P.x, u.z - P.z); if (d > u.r || (u.y !== undefined && Math.abs(u.y - P.y) > 2.4)) continue; const lb = typeof u.label === 'function' ? u.label() : u.label; if (F && !lb) continue; const k = look(u.x, u.y ?? P.y, u.z) - 0.8; if (k < bd) { bd = k; act = { text: lb || (u.hint && u.hint()), dim: !lb, fn: lb ? u.fn : null }; if (!act.text) { act = null; bd = 1e9; } } }
    if (T && !act) act = { text: T.carry.mode === 'long' ? 'LAY IT DOWN' : 'PUT IT DOWN', fn: () => lay(P, T), quiet: true };
    if (F && !act) act = { text: 'SET IT DOWN', fn: () => K.set(), quiet: true, float: true };
    if (!T && !F && !P.ride) for (const t of L.things.list) { if (!t.carry || t.held || t.gone || t.lit || t.noPick) continue; const dx = t.p.x - P.x, dz = t.p.z - P.z, r = t.carry.mode === 'long' ? 3.0 : t.carry.mode === 'pole' ? 2.6 : 1.75 + t.r, d = Math.hypot(dx, dz); if (d > r || t.p.y - P.y > 2.3 || t.p.y - P.y < -1.2) continue; const k = look(t.p.x, t.p.y, t.p.z); if (k < bd) { bd = k; act = { text: `GRAB ${t.label || t.def.name}`, fn: () => P.pick(t), t }; } }
    ghostPlank(P, T); const lift = hookOut && !F && K.over && !(act && act.fn && !act.t); if (F && act.float) hud.prompt(controls.thumb ? '' : controls.label('use'), `SET DOWN <kbd class="k2">${controls.label('turn')}</kbd>TURN <kbd class="k2">${controls.label('fire')}</kbd>FLING`.slice(controls.thumb ? 1e3 : 0)); else if (lift) hud.prompt(controls.label('lift'), `LIFT ${K.over.label || (K.over.def && K.over.def.name) || 'BOARDS'}`); else hud.prompt(act && act.text ? (act.dim ? '' : controls.thumb ? (act.t ? 'GRAB' : 'USE') : controls.label('use')) : '', act && !act.quiet ? (controls.thumb && act.t ? act.text.replace(/^GRAB /, '') : act.text) : T && !fireAim ? `HOLD ${controls.label('fire')} TO THROW` : '', act && act.dim); const ub = controls.button('use'); ub.classList.toggle('hide', !(act && act.fn)); if (act && act.fn) ub.textContent = act.quiet ? (act.float ? 'SET' : T && T.carry.mode === 'long' ? 'LAY' : 'DROP') : act.t ? 'GRAB' : 'USE'; if (inp.use && act && act.fn && !busy) act.fn();
    const fb = controls.button('fire'), tb = controls.button('tnt'); fb.textContent = T ? 'THROW' : hookOut ? (F ? 'FLING' : 'LIFT') : W.rifle ? 'FIRE' : 'TNT'; fb.classList.toggle('off', hookOut ? !F && !K.over : !T && !W.rifle && !hasTnt); tb.textContent = F ? 'TURN' : 'TNT'; tb.classList.toggle('hide', !(F || ((W.rifle || hookOut) && !T && W.sticks > 0))); const sb = controls.button('swap'); sb.classList.toggle('hide', !(W.hook && W.rifle)); sb.classList.toggle('gun', !hookOut); for (const n of ['far', 'near']) controls.button(n).classList.toggle('hide', !F); hud.tool(W.hook && W.rifle ? (hookOut ? 'SKYHOOK' : 'RIFLE') : ''); hud.kit(W.sticks, (W.had = W.had || W.sticks > 0) ? W.maxSticks : 0, W.rifle && !hookOut, W.ammo, W.spare); hud.goal(L.level.kicker, L.goal); hud.cross((G.fp || (P.gun && !over)) && !P.takenBy, hookOut && !F && K.over);
    // checkpoints
    for (let i = L.cp + 1; i < L.world.checkpoints.length; i++) { const c = L.world.checkpoints[i]; if (c.off) continue; if (P.alive && P.ground && !P.onSand && Math.hypot(P.x - c.x, P.z - c.z) < c.r && P.y > G.land.height(c.x, c.z) - 3) { L.cp = i; L.saved = snapshot(); hud.note(c.name, 2.2); sfx.sting('solve'); for (const w of G.worms) if (!w.script && !w.keep && !w.act && L.level.id !== 'mother') { w.lose(); w.deaf = Math.max(w.deaf, 4.5); } /* a breath, for having got here */ if (c.fn) c.fn(c); } }
    for (const S of L.stock) if (S.T.gone && !S.o.once) { S.t += dt; if (S.t > (S.o.again || 4)) { remake(S); L.fx.dust(S.x, S.T.p.y, S.z, 8, 1); } }
  }
  let tntDry = false, ghost = null;
  /** where a plank would lie if he let go of it now */
  function lie(P, T) { const s = Math.sin(P.yaw), c = Math.cos(P.yaw), L2 = T.def.lay / 2, h1 = P.y + 0.09, fx_ = P.x + s * (0.45 + T.def.lay - 0.25), fz = P.z + c * (0.45 + T.def.lay - 0.25), hit = L.physics.cast(fx_, P.y + 1.7, fz, 0, -1, 0, 4.2, GROUPS.R_SOLID, T), h2 = hit ? hit.y + 0.07 : h1 - 1.2, pitch = Math.asin(clamp((h2 - h1) / T.def.lay, -0.5, 0.5)); return { x: P.x + s * (0.45 + L2 * Math.cos(pitch)), y: (h1 + h2) / 2 + 0.05, z: P.z + c * (0.45 + L2 * Math.cos(pitch)), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(-pitch, P.yaw, 0, 'YXZ')), ok: !!hit && h2 - h1 > -1.6 && hit.who.kind !== 'ground' }; }
  function lay(P, T) { if (T.carry.mode === 'long') { const k = lie(P, T); P.let({ x: 0, y: 0, z: 0 }); T.put(k.x, k.y, k.z, k.q); T.body.setAngularDamping(1.2); sfx.knock('wood', 0, 0.5); if (L.level.onLay) L.level.onLay(G, T, k); } else { P.let({ x: Math.sin(P.yaw) * 1.2, y: 0.3, z: Math.cos(P.yaw) * 1.2 }); } }
  function ghostPlank(P, T) { const on = T && T.carry && T.carry.mode === 'long' && P.ground && !P.ride; if (!on) { if (ghost) ghost.visible = false; return; } if (!ghost || ghost.parent !== scene) { ghost = new THREE.Mesh(models.get('kit', 'plank').geometry, new THREE.MeshBasicMaterial({ color: 0xffb13d, transparent: true, opacity: 0.32, depthWrite: false })); scene.add(ghost); } const k = lie(P, T); ghost.visible = true; ghost.position.set(k.x, k.y, k.z); ghost.quaternion.copy(k.q); ghost.material.color.setHex(k.ok ? 0xffc65a : 0xff4a2a); ghost.material.opacity = k.ok ? 0.42 : 0.20; }

  function tick(dt, inp) { G.time += dt; if (HOLD) { L.fx.update(dt, camera.position, L.env.look.storm); L.rig.pose(L.player, dt, 1); } const { physics, land, env, things, build, tethers, weapons, world, player, level } = L; void env; player.step(dt, inp || input0); L.hook.step(dt, inp || input0, !!weapons.hookOut && state === 'play'); for (const w of G.worms) w.step(dt); things.update(dt); weapons.update(dt); tethers.update(dt); build.update(dt); world.update(dt); if (level.update) level.update(G, dt); G.weather.update(dt); G.birds.update(dt); G.cloths.update(dt); G.stakes.update(dt); G.vista.update(dt); if (HOLD) L.env.update(dt); land.update(dt); L.soup.update(dt); physics.step(dt); G.flex.step(dt); }

  // ── one picture ──
  let last = performance.now();
  function draw(alpha = 1, fixed = 0) {
    const now = performance.now(), dt = fixed || Math.min(0.1, (now - last) / 1000); last = now; if (!L || state === 'boot') return; const P = L.player, lk = controls.look(dt), a = clamp(acc * 60 + (HOLD ? 1 : 0), 0, 1), menu = L.level.menu;
    if (state === 'play' && !cam.intro && !G.xr) cam.turn(lk, dt, P); L.physics.show(a); G.flex.draw(); for (const k of G.drawn) k.draw(a); for (const w of G.worms) w.draw(a); P.lookPitch = P.gun || P.aim > 0.3 ? cam.handPitch : 0; L.rig.pose(P, dt * slowmo, a); if (G.xr) G.xr.place(a, dt, P, cam, menu ? () => L.level.lens(G, camera, dt) : null); else if (menu) L.level.lens(G, camera, dt); else cam.place(a, dt, P, L.rig); cut(scene, camera, tv.set(P.x, P.y + 0.9, P.z), !menu && G.view === 'high' && !cam.intro ? cam.k : 0, P.onSand && L.level.look !== 'night' ? 0.12 : 1);
    const X = G.xr, eyes = G.fp && cam.fpK > 0.85 && P.alive && !cam.intro, fpOn = eyes && !P.down; L.rig.ghost(eyes || cam.hide); { const above = G.view === 'high' && P.alive && !P.takenBy && !cam.intro; L.rig.through(above, above && !!G.threat.w && G.threat.state === 'up' && G.threat.d < 40, dt); } L.rig.lift(G.view === 'high' ? ABOVE[L.level.look] || 1.75 : BACKLIT[L.level.look] || 1.2); G.sight.draw(dt); L.worn.draw(P, L.weapons, L.rig, G.view === 'high' ? G.sight.pitch : cam.pitch, fpOn || menu || !!L.level.menu); if (X) hands.held(X, dt, P, menu ? {} : L.weapons, { on: menu || P.alive, tnt: tntAim && P.aim > 0.1 }); else if (!menu) hands.draw(camera, dt, P, L.weapons, { on: fpOn, tnt: tntAim && P.aim > 0.1, look: lk, ads: cam.zoom > 0.2 }); else hands.root.visible = false; G.camBack = G.view !== 'third' ? 0 : camera.position.distanceTo(tv.set(P.x, P.y + 1.5, P.z)) - 0.3; if (P.held && fpOn && P.held.obj) carryFp(P); if (X) X.finish(dt, state); L.hook.draw(dt, fpOn ? hands.hookTip(tv) : L.worn.tip(tv), camera.position); sfx.hum(L.hook.T ? 1 : 0, L.hook.T ? clamp(L.hook.T.mass / 400, 0, 1) : 0);
    if (L.weapons.kick > 0.95 && G.fp) { /* the muzzle is lit by env.burst */ } torch(P, fpOn); L.tethers.draw(); if (!HOLD) L.fx.update(dt * slowmo, camera.position, L.env.look.storm); if (!HOLD) L.env.update(dt * slowmo); G.weather.draw(dt, camera.position); G.stakes.draw(dt); G.vista.draw(dt, camera.position); for (let i = tracers.length - 1; i >= 0; i--) { const t = tracers[i]; t.t -= dt; if (t.t <= 0) { scene.remove(t.g); tracers.splice(i, 1); } }
    renderer.info.reset(); if (X) X.flat(() => L.prints.draw(P.x, P.z, dt)); else L.prints.draw(P.x, P.z, dt); L.land.cull(camera); { const n = G.view === 'high' && !menu && cam.focus ? cam.focus : camera.position; L.flock.near(n.x, n.z, quality.far); }; const pu = post.U; pu.uDanger.value = G.dangerK * (state === 'play' ? 1 : 0.3); pu.uPunch.value = punch * (1 - 0.72 * (G.fp ? cam.fl.k || 0 : G.view === 'high' ? cam.both : 0)); pu.uHurt.value = Math.max(hurt, P.alive && P.hp < 55 && !menu ? (55 - P.hp) / 90 : 0); pu.uBars.value = bars; pu.uFade.value = fade; pu.uHeat.value = L.env.look.moon || menu ? 0 : 1; pu.uSharp.value = renderer.getPixelRatio() < 1.3 ? 0.28 : 0; if (X) X.render(scene, L.level.look); else post.render(scene, camera, dt, U.uSunDir.value);
    if (!TOUCH && !HOLD && !X) { avg += (Math.min(80, now - lastNow) - avg) * 0.05; if (avg > 22) { if (++slow > 80) { slow = 0; if (scale > 0.55) { scale *= 0.86; resize(); } else if (post.ao) post.ao = false; } } else if (avg < 14 && scale < 1) { if (--slow < -600) { slow = 0; scale = Math.min(1, scale * 1.1); resize(); } } } lastNow = now;
  }
  let lastNow = 0; const cq = new THREE.Quaternion(), co = new THREE.Vector3();
  function carryFp(P) { const T = P.held, c = T.carry, o = T.obj, m = c.mode; if (G.xr) { G.xr.carry(T, o); cq.set(T.q.x, T.q.y, T.q.z, T.q.w); o.quaternion.copy(cq); if (o.commit) o.commit(); return; } co.set(m === 'long' ? 0.42 : m === 'pole' ? 0.34 : 0, m === 'long' ? -0.42 : m === 'pole' ? -0.36 : -0.46 - T.h * 0.4, m === 'long' ? -1.9 : m === 'pole' ? -1.2 : -0.85 - T.r * 0.5).applyQuaternion(camera.quaternion).add(camera.position); o.position.copy(co); cq.set(T.q.x, T.q.y, T.q.z, T.q.w); o.quaternion.copy(cq); if (o.commit) o.commit(); }
  let torchOn = true; function torch(P, fpOn) { const t = L.env.torch; if (!L.level.torch) { t.intensity = 0; return; } if (L.level.beam && L.level.beam(t)) return; const want = torchOn && P.alive && !G.polite ? 90 * (L.level.dim || 1) : 0; t.intensity += (want - t.intensity) * 0.3; const s = Math.sin(cam.yaw), c = Math.cos(cam.yaw), tp = G.view === 'high' ? cam.handPitch : cam.pitch, h = Math.cos(tp), f = fpOn ? 1.15 : 0.35; t.position.set(P.x + s * f - c * (fpOn ? 0.25 : 0.2), P.y + 1.45, P.z + c * f + s * (fpOn ? 0.25 : 0.2)); t.target.position.set(t.position.x + s * h * 10, t.position.y - Math.sin(tp) * 10 - 0.6, t.position.z + c * h * 10); t.target.updateMatrixWorld(); }
  const dk = new Set(); addEventListener('keydown', (e) => dk.add(e.code)); function debug(P, W) { for (const c of dk) { const n = /^Digit(\d)$/.exec(c); if (n && +n[1] > 0 && L.world.checkpoints[+n[1] - 1]) { L.cp = +n[1] - 1; stand(L.world.checkpoints[L.cp]); } if (c === 'Digit0') { P.god = !P.god; hud.note(P.god ? 'CANNOT DIE' : 'CAN DIE', 1); } if (c === 'KeyB') W.sticks = 6; if (c === 'KeyN') { W.rifle = true; W.ammo = 8; W.spare = 40; } } dk.clear(); }

  Object.assign(G, { step(n = 1, dt = 1 / 60) { for (let i = 0; i < n; i++) step(dt); }, draw: (dt = 1 / 60) => draw(1, dt), go, load: (id) => go(id, { quiet: true }), warp(i) { L.cp = i; stand(L.world.checkpoints[i]); }, stand, U, shoot: () => L.weapons.fire(camera), menus, info: () => ({ state, chapter: L && L.level.id, cp: L && L.cp, goal: L && L.goal, x: +L.player.x.toFixed(2), y: +L.player.y.toFixed(2), z: +L.player.z.toFixed(2), ground: L.player.ground, sand: L.player.onSand, surf: L.player.surface, alive: L.player.alive, cause: L.player.cause, held: L.player.held && L.player.held.type, sticks: L.weapons.sticks, ammo: L.weapons.ammo, worms: G.worms.map((w) => ({ s: w.state, a: w.act && w.act.type, x: +w.x.toFixed(1), z: +w.z.toFixed(1), hy: +w.H.y.toFixed(1), hp: +w.hp.toFixed(1), k: w.iKind, al: +w.alert.toFixed(2) })), calls: renderer.info.render.calls, tris: renderer.info.render.triangles, t: +G.stats.time.toFixed(1), deaths: G.stats.deaths, fp: G.fp, view: G.view }) }); window.__dw = window.__dustwake = G;
  hud.load(0.85); await new Promise((r) => setTimeout(r, 0)); const first = qs.get('chapter'); go(byId(first) ? first : 'title'); const wait = () => new Promise((r) => { const f = () => (L ? r() : setTimeout(f, 30)); f(); }); await wait(); hud.load(1); draw(1); hud.booted(); G.ready = true;
  // installed from the web it should also start with no signal; the packaged builds carry everything already
  if (!HOLD && location.protocol === 'https:' && 'serviceWorker' in navigator && !window.Capacitor) navigator.serviceWorker.register('sw.js').catch(() => {});
  // ?fps: how fast it is really going, for somebody holding a phone we do not have
  const meter = !qs.has('fps') ? null : (() => { const e = document.body.appendChild(document.createElement('div')); e.id = 'fps'; let n = 0, worst = 0, cpu = 0, from = performance.now(), last = from; return (now, ms) => { n++; worst = Math.max(worst, now - last); last = now; cpu += ms; if (now - from < 1000) return; e.textContent = `${Math.round(n * 1000 / (now - from))} fps · worst ${worst.toFixed(0)} ms · script ${(cpu / n).toFixed(1)} ms · ${quality.name} ${renderer.domElement.width}×${renderer.domElement.height} · ${renderer.info.render.calls} calls ${(renderer.info.render.triangles / 1000).toFixed(0)}k`; n = worst = cpu = 0; from = now; }; })();
  if (!HOLD) { const loop = (now) => { requestAnimationFrame(loop); if (G.xr || !pacer.due(now)) return; let d = Math.min(0.1, (now - t0) / 1000); t0 = now; const c0 = performance.now(); while (d > 0) { const s = Math.min(d, 1 / 30); step(s); d -= s; } draw(); if (meter) meter(now, performance.now() - c0); }; let t0 = performance.now(); requestAnimationFrame(loop); }
}
boot().catch((e) => { console.error(e); hud.fail('Could not start: ' + (e && e.message ? e.message : e)); });
