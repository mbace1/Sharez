// DUSTWAKE — get from the dead truck to the mast at Kelso Wells, across sand
// that listens. This file boots the page, owns the camera and the game states,
// and wires the parts together through one object, G.
//
//   sand.js      the desert floor: walking dunes, quicksand, craters (JS + GLSL twins)
//   level.js     the run, as data
//   world.js     models, the valley, the solid map, the thumper, the fin, the mast
//   player.js    the drifter      worm.js   the dredgers      dynamite.js   the tool
//   fx.js        sky, light, dust, marks      hud.js / controls.js / sfx.js
//
// Debug: add ?debug to the address for 1-6 (warp to a checkpoint), G (nothing can
// kill you) and a state readout. ?hold boots without starting the loop, for tests.

import * as THREE from 'three';
import { run } from '../../lib/loop.js';
import { createSand } from './sand.js';
import { paintMask, GOAL, LINES, WORMS } from './level.js';
import { loadAssets, buildWorld } from './world.js';
import { createFx, SUN_DIR } from './fx.js';
import { createPost } from './post.js';
import { createPlayer } from './player.js';
import { createWorm } from './worm.js';
import { createDynamite } from './dynamite.js';
import { createControls } from './controls.js';
import { createHud } from './hud.js';
import { createSfx } from './sfx.js';

const qs = new URLSearchParams(location.search);
const HOLD = qs.has('hold'), DEBUG = qs.has('debug');
const mobile = matchMedia('(pointer: coarse)').matches;
const stage = document.getElementById('stage'), canvas = document.getElementById('c');
const hud = createHud();
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const OBJECTIVES = ['FOLLOW THE WIRE NORTH', 'CROSS THE PAN TO DRY FORK', 'RIDE A DUNE ONTO THE LEDGE', 'BRING DOWN THE FIN', 'THE LAST MILE', 'THROW THE LEVER AT THE MAST'];

function fail(msg) { hud.el.go.textContent = msg; hud.el.go.style.animation = 'none'; hud.el.load.classList.add('hide'); }

async function boot() {
  const probe = document.createElement('canvas').getContext('webgl2');
  if (!probe) return fail('THIS NEEDS WEBGL 2');

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.92;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  // a portrait frame: a tall field of view so the lens stays wide across the short side
  const camera = new THREE.PerspectiveCamera(76, 9 / 16, 0.3, 2600);
  let dpr = Math.min(devicePixelRatio || 1, mobile ? 1.75 : 2), pixelScale = 600;
  const post = createPost(renderer, { mobile });
  post.on = qs.get('post') !== '0';
  function resize() {
    // a wide window gets a wide picture; a tall one keeps the 9:16 frame the game was built in
    const wide = innerWidth > innerHeight * 1.05;
    document.body.classList.toggle('wide', wide);
    const r = stage.getBoundingClientRect();
    if (!r.width) return;
    renderer.setPixelRatio(dpr); renderer.setSize(r.width, r.height, false);
    camera.fov = wide ? 58 : 76;
    camera.aspect = r.width / r.height; camera.updateProjectionMatrix();
    post.resize();
    stage.style.fontSize = `${clamp(Math.min(r.width, r.height * 9 / 16) * 0.044, 11, 30)}px`;
    pixelScale = r.height * dpr / (2 * Math.tan(camera.fov * Math.PI / 360));
  }
  addEventListener('resize', resize); resize();

  const sand = createSand({ mobile });
  paintMask(sand);
  scene.add(sand.mesh);
  const fx = createFx({ scene, sand, mobile });
  const assets = await loadAssets((p) => hud.loading(p));
  const world = buildWorld({ scene, assets, sand, fx });
  const player = createPlayer({ scene, assets, world, sand, fx });
  const worms = WORMS.map((home, index) => createWorm({ scene, assets, sand, world, fx, index, home }));
  const dynamite = createDynamite({ scene, assets, sand, world, fx });
  const controls = createControls(stage);
  const sfx = createSfx();

  let camYaw = 0, camPitch = 0.34, camDist = 7.6, lookIdle = 0, trauma = 0, noise = 0;
  const focus = new THREE.Vector3(), camPos = new THREE.Vector3(), lookAt = new THREE.Vector3(), cg = {};
  let cp = 0, cpDyn = 0, deadT = 0, winT = 0, frameMs = 16, slow = 0, noStick = 0;
  let introT = 0, deathCam = 0, punch = 0, danger = 0, bars = 0, fade = 0, realDt = 1 / 60;
  const INTRO = 3.2, ease = (k) => k * k * (3 - 2 * k);
  const said = new Set();
  const say = (key, secs) => { if (!said.has(key)) { said.add(key); hud.toast(LINES[key], secs); } };

  const G = {
    renderer, scene, camera, sand, fx, world, player, worms, dynamite, controls, hud, sfx,
    time: 0, state: 'title', stats: { time: 0, thrown: 0, deaths: 0, kills: 0 },
    /** something shook the ground at (x, z) */
    vibe(x, z, s, kind) {
      for (const w of worms) w.hear(x, z, s, kind);
      if (kind === 'step' || kind === 'land') {
        let best = 0;
        for (const w of worms) if (!w.dead) { const d = Math.hypot(x - w.x, z - w.z); best = Math.max(best, s * clamp(1 - d / (40 + 70 * s), 0, 1)); }
        noise = Math.max(noise, best * 1.3 + s * 0.12);
      }
    },
    listenerDist: (x, z) => Math.hypot(x - player.x, z - player.z),
    /** the frame smears for a beat: a dredger breaking the surface, a blast */
    punch(a) { punch = Math.min(1, punch + a); },
    shake(a) { trauma = Math.min(1.3, trauma + a); controls.input.rumble(160, Math.min(1, a), Math.min(1, a * 0.6)); },
    onHunt() { say('hunted', 3.5); sfx.sting(); },
    /** a dredger comes up: any stick lying where it does goes down with it */
    swallow(w) { for (const s of dynamite.sticks) if (s.rest && s.sand && !s.inside && Math.hypot(s.p.x - w.E.x, s.p.z - w.E.z) < 2.8) { s.inside = w; s.o.visible = false; hud.toast('It took the dynamite down with it.'); } },
  };

  function respawn() {
    const c = world.checkpoints[cp];
    player.place(c.x, c.z, 0); player.dyn = cpDyn;
    camYaw = 0; camPitch = 0.34; trauma = 0; noise = 0; deathCam = 0; G.killer = null; fade = 0;
    dynamite.clear(); controls.resetSneak();
    worms.forEach((w, i) => { if (!w.dead) { w.x = WORMS[i].x; w.z = WORMS[i].z; w.state = 'patrol'; w.t = 0; w.alert = 0; w.iS = 0; w.amp = 0; } });
    snapCamera();
    setState('play');
  }
  function setState(s) {
    G.state = s;
    hud.overlay(s === 'title' ? 'title' : s === 'pause' ? 'pause' : s === 'dead' ? 'dead' : s === 'win' ? 'win' : null);
    hud.show(s !== 'title'); controls.showTouch(s === 'play');
  }
  function cameraGoal() {
    const aim = player.aim;
    focus.set(player.x, player.y + 1.5 - Math.min(player.sink, 1.3), player.z);
    // the last moment: the lens leaves you and frames what came up
    const kd = ease(deathCam), ki = introT > 0 ? ease(introT / INTRO) : 0;
    if (kd > 0 && G.killer) focus.lerp(cg2.set(G.killer.E.x + G.killer.Ed.x * 4, G.killer.E.y + 2.6, G.killer.E.z + G.killer.Ed.z * 4), kd);
    const pitch = camPitch + (0.16 - camPitch) * kd + (0.9 - camPitch) * ki, yaw = camYaw + 0.6 * kd + 0.7 * ki;
    const fx_ = Math.sin(yaw), fz = Math.cos(yaw), cpz = Math.cos(pitch), spz = Math.sin(pitch);
    // the boom shortens when a wall or a dune crest comes between the camera and the drifter
    for (const k of [1, 0.8, 0.62, 0.46, 0.32]) {
      const d = (camDist - 1.4 * aim + 4.5 * kd + 30 * ki) * k;
      camPos.set(focus.x - fx_ * d * cpz, focus.y + d * spz, focus.z - fz * d * cpz);
      const clear = camPos.y > world.ground(camPos.x, camPos.z, cg).y + 0.7
        && (camPos.y + focus.y) / 2 > world.ground((camPos.x + focus.x) / 2, (camPos.z + focus.z) / 2, cg).y + 0.3
        && !world.camBlock.some((b) => Math.hypot(camPos.x - b.x, camPos.z - b.z) < b.r);
      if (clear || k === 0.32) break;
    }
    const gy = world.ground(camPos.x, camPos.z, cg).y + 0.7;
    if (camPos.y < gy) camPos.y = gy;
    const ahead = 3.4 * (1 - kd) * (1 - ki);
    lookAt.set(focus.x + fx_ * ahead, focus.y + 0.35, focus.z + fz * ahead);
  }
  function snapCamera() { cameraGoal(); camera.position.copy(camPos); camera.lookAt(lookAt); }

  const cg2 = new THREE.Vector3();
  function step(dt) {
    realDt = dt;
    const inp = controls.read(dt, player.aim > 0.3);
    // the world slows while a dredger has you, so you see it happen
    const taken = G.state === 'dead' && player.cause === 'worm';
    if (taken && deadT < 2.6) dt *= 0.3;
    deathCam = clamp(deathCam + (taken ? realDt * 1.4 : -realDt * 3), 0, 1);
    if (introT > 0) introT = Math.max(0, introT - realDt);
    punch = Math.max(0, punch - realDt * 1.8);
    bars += ((introT > 0 || taken || G.state === 'win' ? 0.085 : 0) - bars) * Math.min(1, realDt * 5);
    fade += ((G.state === 'title' ? 0.86 : 1) - fade) * Math.min(1, realDt * 2.5);
    if (G.auto) { Object.assign(inp, G.auto); G.auto.release = G.auto.use = false; }      // tests drive the game through this
    frameMsCheck();
    if (G.state === 'title') {
      G.time += dt; sand.setTime(G.time); sand.update(dt);
      camYaw = 0.3 * Math.sin(G.time * 0.11); camPitch = 0.3;
      player.pose(dt); world.update(dt, G); fx.update(dt, focus, camera, pixelScale);
      if (inp.any) { sfx.click(); setState('play'); introT = INTRO; hud.toast(LINES.start, 5.5); }
      return;
    }
    if (G.state === 'pause') { if (inp.pause) setState('play'); return; }
    if (G.state === 'win') { winT += dt; G.time += dt; sand.setTime(G.time); world.update(dt, G); fx.update(dt, focus, camera, pixelScale); if (winT > 2 && inp.any) restart(); return; }
    if (inp.pause) { setState('pause'); hud.muteLabel(sfx.muted); return; }

    G.time += dt; if (G.state === 'play') G.stats.time += dt;
    sand.setTime(G.time);

    // camera: drag, stick or arrows; it drifts back behind you when you leave it alone
    camYaw += inp.yaw; camPitch = clamp(camPitch + inp.pitch, 0.07, 1.08);
    lookIdle = inp.yaw || inp.pitch ? 0 : lookIdle + dt;
    if (lookIdle > 1.6 && player.moving && player.aim < 0.3) {
      const d = ((player.yaw - camYaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      if (Math.abs(d) < 2.4) camYaw += d * Math.min(1, dt * 0.9);
    }

    // aim and throw
    const wantAim = inp.aim && player.alive && player.dyn > 0;
    if (inp.aim && player.alive && player.dyn === 0 && (noStick -= dt) <= 0) { noStick = 3; hud.toast('No dynamite.', 1.5); }
    player.aim += ((wantAim ? 1 : 0) - player.aim) * Math.min(1, dt * 12);
    if (wantAim) dynamite.range += inp.range;
    if (inp.release && player.alive && player.dyn > 0 && player.aim > 0.4) {
      dynamite.throw(player, camYaw, G); player.dyn--; player.throwT = 0.28; G.stats.thrown++;
    }
    dynamite.aim(player, camYaw, wantAim && player.aim > 0.4);

    inp.camYaw = camYaw; inp.sneak = inp.sneak;
    player.update(dt, inp, G);
    for (const w of worms) w.update(dt, G);
    dynamite.update(dt, G);
    world.update(dt, G);
    sand.update(dt);

    if (G.state === 'play') {
      if (!player.alive) { G.stats.deaths++; deadT = 0; sfx.die(); G.state = 'dead'; controls.showTouch(false); }
      else progress(inp);
    } else if (G.state === 'dead') {
      deadT += realDt;
      const wait = player.cause === 'worm' ? 2.9 : 1.3;
      if (deadT > wait && hud.el.dead.classList.contains('hide')) hud.dead(player.cause);
      if ((deadT > wait + 0.7 && inp.any) || deadT > wait + 5) respawn();
    }

    // what the nearest dredger is up to: the seismograph, the rumble, the arrow
    let near = null, nd = 1e9;
    for (const w of worms) { if (w.dead) continue; const d = Math.hypot(w.x - player.x, w.z - player.z); if (d < nd) { nd = d; near = w; } }
    if (near && nd < 16 && !near.hunting && near.state !== 'flee' && !player.rock && G.state === 'play') say('close', 4.5);
    noise = Math.max(0, noise - dt * 1.6);
    const st = near ? near.state : 'dead';
    hud.update(dt, Math.max(noise, near && near.hunting ? 0.35 + 0.65 * clamp(1 - nd / 60, 0, 1) : 0), st);
    const rum = near && near.state !== 'flee' ? clamp(1 - nd / 42, 0, 1) * (near.state === 'lunge' || near.state === 'breach' ? 1 : clamp(near.speed / 9, 0.12, 1)) : 0;
    sfx.ambience(fx.gust, rum);
    if (rum > 0.45) trauma = Math.max(trauma, 0.16 * rum);
    danger += ((near && near.hunting && G.state === 'play' ? clamp(1.15 - nd / 55, 0.25, 1) : 0) - danger) * Math.min(1, realDt * 3);
    if (near && near.hunting && nd < 90 && G.state === 'play') hud.threat(-(Math.atan2(near.x - player.x, near.z - player.z) - camYaw)); else hud.threat(null);
    trauma = Math.max(0, trauma - dt * 1.5);
    fx.update(dt, focus, camera, pixelScale);
  }

  function progress(inp) {
    // checkpoints: the shelves
    for (let i = cp + 1; i < world.checkpoints.length; i++) {
      const c = world.checkpoints[i];
      if (player.rock && Math.hypot(player.x - c.cx, player.z - c.cz) < c.r) { cp = i; cpDyn = player.dyn; say(c.id, 6); sfx.pick(); }
    }
    hud.objective(cp === 3 && world.fin.state === 'down' ? 'CROSS THE FIN' : OBJECTIVES[cp]);
    hud.distance(Math.hypot(GOAL.x - player.x, GOAL.z - player.z));
    hud.sticks(player.dyn, player.maxDyn);
    if (!player.rock && player.cover > 1.2 && player.moving) say('sand', 5);
    if (player.quick) say('quick', 5);
    if (world.fin.state === 'down') said.add('fin');
    if (player.rock && player.y > world.ledgeTop - 0.3 && Math.abs(player.z - 232) < 18 && Math.abs(player.x) < 7) say('ledge', 4);

    // dynamite crates
    for (const c of world.crates) {
      if (c.refill && c.left === 0 && player.dyn === 0 && world.fin.state === 'up') c.setLeft(1);
      if (c.left > 0 && player.dyn < player.maxDyn && Math.hypot(player.x - c.x, player.z - c.z) < 2.0) {
        const n = Math.min(c.left, player.maxDyn - player.dyn);
        player.dyn += n; c.setLeft(c.left - n); cpDyn = Math.max(cpDyn, player.dyn);
        sfx.pick(); hud.toast(`+${n} DYNAMITE`, 2); say('crate', 6);
      }
    }

    // things to use
    const lab = inp.device === 'touch' ? 'USE' : inp.device === 'pad' ? controls.input.glyph('x') : 'E';
    let use = null;
    if (!world.pump.on && Math.hypot(player.x - world.pump.sw.x, player.z - world.pump.sw.z) < 2.5) use = ['START THE THUMPER', () => { world.pump.start(); sfx.click(); hud.toast(LINES.pump, 5); }];
    if (Math.hypot(player.x - world.mast.use.x, player.z - world.mast.use.z) < 2.8) use = ['THROW THE LEVER', () => { world.mast.done = true; world.mast.lever.rotation.x = 1.7; sfx.radio(); winT = 0; setState('win'); hud.win(G.stats); }];
    hud.prompt(use ? `${lab}: ${use[0]}` : null); controls.showUse(!!use);
    if (use && inp.use) use[1]();
  }

  function restart() { try { sessionStorage.setItem('dustwakeGo', '1'); } catch {} location.reload(); }

  // keep the frame rate: if frames run long, render fewer pixels
  let lastDraw = performance.now(), lastDraw0 = lastDraw;
  function frameMsCheck() {
    if (frameMs > 26) {
      if (++slow > 90) {
        // give up sharpness first, then the finishing pass, then the rest of the sharpness
        if (dpr > 1.25) { dpr = Math.max(1.25, dpr - 0.25); slow = 0; resize(); }
        else if (post.on && frameMs > 32 && !qs.has('post')) { post.on = false; slow = 0; }
        else if (dpr > 1) { dpr = 1; slow = 0; resize(); }
      }
    } else slow = Math.max(0, slow - 1);
  }
  function render() {
    const now = performance.now(); frameMs += (Math.min(100, now - lastDraw) - frameMs) * 0.08; lastDraw = now;
    cameraGoal();
    const k = G.state === 'title' || introT > 0 ? 1 : 0.22;
    camera.position.lerp(camPos, k);
    const t = trauma * trauma, tt = G.time * 31;
    camera.position.x += t * 0.5 * Math.sin(tt * 1.3); camera.position.y += t * 0.4 * Math.sin(tt * 1.7 + 1); camera.position.z += t * 0.5 * Math.sin(tt * 1.1 + 2);
    camera.lookAt(lookAt);
    camera.rotation.z += t * 0.03 * Math.sin(tt * 0.9);
    const pu = post.U;
    pu.uDanger.value = danger; pu.uPunch.value = punch; pu.uBars.value = bars; pu.uFade.value = fade;
    post.render(scene, camera, Math.min(0.1, (now - lastDraw0) / 1000), SUN_DIR); lastDraw0 = now;
  }

  // buttons on the overlays
  const tap = (id, fn) => document.getElementById(id).addEventListener('pointerup', (e) => { e.preventDefault(); sfx.click(); fn(); });
  tap('pauseBtn', () => { if (G.state === 'play') { setState('pause'); hud.muteLabel(sfx.muted); } });
  tap('resumeBtn', () => setState('play'));
  tap('retryBtn', () => respawn());
  tap('restartBtn', () => restart());
  tap('muteBtn', () => { sfx.mute(!sfx.muted); hud.muteLabel(sfx.muted); });
  addEventListener('keydown', (e) => {
    if (e.code === 'KeyM') sfx.mute(!sfx.muted);
    if (!DEBUG) return;
    if (e.code === 'KeyG') { player.god = !player.god; hud.toast(`NOTHING CAN KILL YOU: ${player.god ? 'ON' : 'OFF'}`, 1.5); }
    const n = +e.key;
    if (n >= 1 && n <= world.checkpoints.length) G.warp(n - 1);
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && G.state === 'play') { setState('pause'); hud.muteLabel(sfx.muted); } });

  // debug and test hooks
  G.warp = (i) => { cp = i; cpDyn = Math.max(cpDyn, 3); respawn(); };
  G.step = (n = 1, dt = 1 / 60) => { for (let i = 0; i < n; i++) step(dt); };
  G.render = render;
  G.snap = snapCamera;
  G.cam = (yaw, pitch, dist) => { camYaw = yaw; if (pitch !== undefined) camPitch = pitch; if (dist) camDist = dist; snapCamera(); };
  G.info = () => ({ state: G.state, cp, x: +player.x.toFixed(1), y: +player.y.toFixed(2), z: +player.z.toFixed(1), rock: player.rock, cover: +player.cover.toFixed(2), dyn: player.dyn, alive: player.alive, cause: player.cause,
    post: post.on, wide: document.body.classList.contains('wide'), deathCam: +deathCam.toFixed(2),
    worms: worms.map((w) => ({ s: w.state, x: +w.x.toFixed(0), z: +w.z.toFixed(0), hp: w.hp, alert: +w.alert.toFixed(2) })), fin: world.fin.state, pump: world.pump.on, dpr, frameMs: +frameMs.toFixed(1) });
  window.__dustwake = G;

  player.place(world.checkpoints[0].x, world.checkpoints[0].z, 0);
  player.dyn = 0; cpDyn = 0;
  hud.sticks(0, player.maxDyn); hud.objective(OBJECTIVES[0]);
  snapCamera();
  renderer.compile(scene, camera);
  hud.ready();
  let go = false;
  try { go = sessionStorage.getItem('dustwakeGo') === '1'; sessionStorage.removeItem('dustwakeGo'); } catch {}
  setState('title');
  if (go) { setState('play'); hud.toast(LINES.start, 5.5); }
  G.post = post;
  if (!HOLD) run({ update: step, draw: render });
  G.ready = true;
}

boot().catch((e) => fail('COULD NOT START: ' + (e && e.message ? e.message : e)));
