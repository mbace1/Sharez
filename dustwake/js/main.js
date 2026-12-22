// DUSTWAKE — get across the desert, over sand that listens. This file boots the
// page, owns the camera, the run clock and the game states, and wires the parts
// together through one object, G.
//
//   sand.js      the desert floor: walking dunes, quicksand, craters (JS + GLSL twins)
//   level.js     the routes, as data (routes/*.js), and the mask that turns one into sand
//   world.js     models, the valley, the solid map, the thumpers, the fin, the goal
//   player.js    the drifter      worm.js   the dredgers      dynamite.js   the tool
//   fx.js        sky, light, dust, marks      times.js  the best run on each route
//   hud.js / menu.js / controls.js / sfx.js
//
// ?route=wells or ?route=pumpline picks a route on the title. Debug: add ?debug to
// the address for 1-6 (warp to a checkpoint) and G (nothing can kill you); a run
// that used either is not recorded. ?hold boots without starting the loop: a test
// calls __dustwake.step(n) and .render() itself (test/run.cjs).

import * as THREE from 'three';
import { run } from '../../lib/loop.js';
import { goFull, keepAwake, buzz, createPacer } from '../../lib/phone.js';
import { createSand } from './sand.js';
import { ROUTES, routeById, paintMask } from './level.js';
import { loadAssets, buildWorld } from './world.js';
import { createFx } from './fx.js';
import { createPost } from './post.js';
import { createPlayer } from './player.js';
import { createWorm } from './worm.js';
import { createDynamite } from './dynamite.js';
import { createControls } from './controls.js';
import { createHud } from './hud.js';
import { createMenu } from './menu.js';
import { loadBest, saveBest } from './times.js';
import { createSfx } from './sfx.js';

const qs = new URLSearchParams(location.search);
const HOLD = qs.has('hold'), DEBUG = qs.has('debug');
const mobile = matchMedia('(pointer: coarse)').matches;
document.body.classList.toggle('thumb', mobile);
const stage = document.getElementById('stage'), canvas = document.getElementById('c');
const hud = createHud();
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const LAST = 'dustwake-route';            // the route picked last time

function fail(msg) { hud.el.go.textContent = msg; hud.el.go.style.animation = 'none'; hud.el.load.classList.add('hide'); }

// the route: the address says, or what you picked last, or the first one
let route = routeById(qs.get('route')) || ROUTES[0];
if (!routeById(qs.get('route'))) try { route = routeById(localStorage.getItem(LAST)) || route; } catch {}
let onPick = () => {};                    // boot() swaps the valley behind the title when this changes
function pick(r) {
  if (!r || r === route) return;
  route = r; hud.route(r);
  try { localStorage.setItem(LAST, r.id); } catch {}
  if (qs.has('route')) { const u = new URL(location.href); u.searchParams.set('route', r.id); history.replaceState(null, '', u); }      // so a reload agrees
  onPick();
}
const cards = hud.cards(ROUTES, loadBest);
for (const c of cards) {
  c.addEventListener('pointerdown', (e) => e.stopPropagation());                  // a tap on a card picks it; a tap anywhere else starts
  for (const ev of ['pointerup', 'focus']) c.addEventListener(ev, () => pick(routeById(c.dataset.route)));
}
hud.route(route);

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
  // how sharp: a phone starts at 1.75 pixels to a point and settles where it can hold 60
  const sharp = Math.min(devicePixelRatio || 1, mobile ? 1.75 : 2), pacer = createPacer({ name: 'dustwake', min: 0.57, onScale: (s) => { if (mobile) { dpr = sharp * s; resize(); } } });
  let dpr = mobile ? sharp * pacer.scale : sharp, pixelScale = 600;
  const post = createPost(renderer, { mobile });
  post.on = qs.get('post') !== '0';
  function resize() {
    // a wide window gets a wide picture; a tall one gets 9:16, and a phone taller than that is filled to the ends
    const wide = innerWidth > innerHeight * 1.05;
    document.body.classList.toggle('wide', wide);
    const r = stage.getBoundingClientRect();
    if (!r.width) return;
    renderer.setPixelRatio(dpr); renderer.setSize(r.width, r.height, false);
    camera.aspect = r.width / r.height;
    camera.fov = wide ? 58 : Math.min(84, 2 * Math.atan(Math.tan(38 * Math.PI / 180) * (9 / 16) / camera.aspect) * 180 / Math.PI);      // as wide across the short side as at 9:16
    camera.updateProjectionMatrix();
    post.resize();
    stage.style.fontSize = `${clamp(Math.min(r.width, r.height * 9 / 16) * 0.044, 11, 30)}px`;
    pixelScale = r.height * dpr / (2 * Math.tan(camera.fov * Math.PI / 360));
  }
  addEventListener('resize', resize); resize();

  const sand = createSand({ mobile });
  scene.add(sand.mesh);
  const fx = createFx({ scene, sand, mobile });
  const assets = await loadAssets((p) => hud.loading(p));
  const world = {}, worms = [];           // loadRoute() fills these in; everything else keeps a hold of the same two objects
  const player = createPlayer({ scene, assets, world, sand, fx });
  const dynamite = createDynamite({ scene, assets, sand, world, fx });
  const controls = createControls(stage);
  if (mobile) stage.addEventListener('pointerup', () => goFull());      // the first tap takes the whole screen; a browser only allows it from a tap
  const sfx = createSfx();

  let camYaw = 0, camPitch = 0.34, camDist = 7.6, lookIdle = 0, trauma = 0, noise = 0;
  const focus = new THREE.Vector3(), camPos = new THREE.Vector3(), lookAt = new THREE.Vector3(), cg = {};
  let cp = 0, cpDyn = 0, deadT = 0, winT = 0, frameMs = 16, slow = 0, noStick = 0;
  let introT = 0, deathCam = 0, punch = 0, danger = 0, bars = 0, fade = 0, realDt = 1 / 60;
  const INTRO = 3.2, ease = (k) => k * k * (3 - 2 * k);
  const said = new Set();
  const urgent = () => !!route.decoys;    // a relay is all timing: there, a line about this moment goes ahead of the ones waiting
  const say = (key, secs, now) => { if (!said.has(key) && route.lines[key]) { said.add(key); hud.toast(route.lines[key], secs, { now: now && urgent(), drop: () => said.delete(key) }); } };
  // the run clock is stats.time. It counts play and nothing else; a debug run stays off the board
  let clockOn = false, unranked = false, best = null, splits = {};

  const G = {
    renderer, scene, camera, sand, fx, world, player, worms, dynamite, controls, hud, sfx,
    time: 0, state: 'title', stats: { time: 0, thrown: 0, deaths: 0, kills: 0, of: 0 },
    /** something shook the ground at (x, z) */
    vibe(x, z, s, kind) {
      for (const w of worms) w.hear(x, z, s, kind);
      if (kind === 'step' || kind === 'land') {
        let best = 0;
        for (const w of worms) if (!w.dead) { const d = Math.hypot(x - w.x, z - w.z); best = Math.max(best, s * clamp(1 - d / (40 + 70 * s), 0, 1)); }
        noise = Math.max(noise, best * 1.3 + s * 0.12);
      }
    },
    get cp() { return cp; }, get camYaw() { return camYaw; },
    listenerDist: (x, z) => Math.hypot(x - player.x, z - player.z),
    /** the frame smears for a beat: a dredger breaking the surface, a blast */
    punch(a) { punch = Math.min(1, punch + a); },
    shake(a) { trauma = Math.min(1.3, trauma + a); controls.input.rumble(160, Math.min(1, a), Math.min(1, a * 0.6)); if (controls.thumb && a > 0.18) buzz(Math.round(8 + 34 * Math.min(1, a))); },
    onHunt(w) { if (route.decoys && !w.onYou) { if (!hud.talking) say('drawn', 3.5); } else { say('hunted', 3.5, true); sfx.sting(); } },
    /** a dredger comes up: any stick lying where it does goes down with it */
    swallow(w) { for (const s of dynamite.sticks) if (s.rest && s.sand && !s.inside && Math.hypot(s.p.x - w.E.x, s.p.z - w.E.z) < 2.8) { s.inside = w; s.o.visible = false; hud.toast('It took the dynamite down with it.'); } },
  };

  /** put a route's valley up in place of the one that is there */
  function loadRoute() {
    if (world.dispose) world.dispose();
    for (const w of worms) w.dispose();
    for (const c of sand.craters) c.depth = c.d0 = 0;
    for (const b of sand.bulges) b.amp = 0;
    paintMask(sand, route);
    fx.setLook(route.look); post.setLook(route.look); renderer.toneMappingExposure = route.look.exposure;
    Object.assign(world, buildWorld({ scene, assets, sand, fx, route }));
    worms.length = 0;
    route.worms.forEach((home, index) => worms.push(createWorm({ scene, assets, sand, world, fx, index, home, route })));
    G.stats.of = worms.length; best = loadBest(route.id);
    player.place(world.checkpoints[0].x, world.checkpoints[0].z, 0);
    player.dyn = 0; cp = 0; cpDyn = 0; said.clear();
    hud.sticks(0, player.maxDyn); hud.objective(route.objective(0, world));
    snapCamera();
  }

  function respawn() {
    const c = world.checkpoints[cp];
    player.place(c.x, c.z, 0); player.dyn = cpDyn;
    camYaw = 0; camPitch = 0.34; trauma = 0; noise = 0; deathCam = 0; G.killer = null; fade = 0;
    dynamite.clear(); controls.resetSneak();
    if (route.decoys) for (const p of world.pumps) p.stop();
    worms.forEach((w, i) => { if (!w.dead) { w.x = route.worms[i].x; w.z = route.worms[i].z; w.state = 'patrol'; w.t = 0; w.alert = 0; w.iS = 0; w.amp = 0; } });
    snapCamera();
    setState('play');
  }
  function setState(s) {
    G.state = s; keepAwake(s === 'play');
    hud.overlay(s === 'title' ? 'title' : s === 'pause' ? 'pause' : s === 'dead' ? 'dead' : s === 'win' ? 'win' : null);
    hud.show(s !== 'title' && s !== 'win'); controls.showTouch(s === 'play');
    if (s === 'play') controls.swallow();
    if (s === 'pause') { if (mobile) document.querySelector('#pause .rule').textContent = `picture ${Math.round(pacer.scale * 100)}% · ${pacer.fps} frames a second`; pauseMenu.reset(); hud.muteLabel(sfx.muted); }
    if (s === 'win') winMenu.reset();
  }
  function start() { setState('play'); hud.toast(route.lines.start, 5.5); }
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
      const d = inp.navX || inp.navY;
      if (d) { pick(ROUTES[(ROUTES.indexOf(route) + d + ROUTES.length) % ROUTES.length]); sfx.click(); }
      else if (inp.go) { sfx.click(); introT = INTRO; start(); }
      return;
    }
    if (G.state === 'pause') { if (!pauseMenu.step(inp) && inp.pause) setState('play'); return; }
    if (G.state === 'win') { winT += dt; G.time += dt; sand.setTime(G.time); world.update(dt, G); fx.update(dt, focus, camera, pixelScale); if (winT > 1) winMenu.step(inp); return; }
    if (inp.pause && G.state === 'play') { setState('pause'); return; }         // while you are dead START means go again

    G.time += dt;
    // the clock starts with your first step, or when the opening shot ends; dying costs you the way back, not the wait
    if (player.moving || introT <= 0) clockOn = true;
    if (G.state === 'play' && clockOn) G.stats.time += dt;
    if (player.god) unranked = true;
    hud.time(G.stats.time);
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
    if (near && nd < 16 && (!near.hunting || (route.decoys && !near.onYou)) && near.state !== 'flee' && !player.rock && G.state === 'play') say('close', 4.5, true);
    noise = Math.max(0, noise - dt * 1.6);
    // the one that is after you: where noise is the tool, one that is busy with a thumper is not
    let hunter = near && near.hunting ? near : null, hd = nd;
    if (route.decoys) {
      hunter = null; hd = 1e9;
      for (const w of worms) if (w.onYou) { const d = Math.hypot(w.x - player.x, w.z - player.z); if (d < hd) { hd = d; hunter = w; } }
      if (hunter && !said.has('hunted')) G.onHunt(hunter);
      hearing(hunter);
    }
    const st = hunter ? hunter.state : near ? (near.hunting ? 'drawn' : near.state) : 'dead';
    hud.update(dt, Math.max(noise, hunter ? 0.35 + 0.65 * clamp(1 - hd / 60, 0, 1) : 0), st);
    const rum = near && near.state !== 'flee' ? clamp(1 - nd / 42, 0, 1) * (near.state === 'lunge' || near.state === 'breach' ? 1 : clamp(near.speed / 9, 0.12, 1)) : 0;
    sfx.ambience(fx.gust, rum);
    if (rum > 0.45) trauma = Math.max(trauma, 0.16 * rum);
    danger += ((hunter && G.state === 'play' ? clamp(1.15 - hd / 55, 0.25, 1) : 0) - danger) * Math.min(1, realDt * 3);
    if (hunter && hd < 90 && G.state === 'play') hud.threat(-(Math.atan2(hunter.x - player.x, hunter.z - player.z) - camYaw)); else hud.threat(null);
    trauma = Math.max(0, trauma - dt * 1.5);
    fx.update(dt, focus, camera, pixelScale);
  }

  // what they are listening to, and for how long yet: you, the thumper with the most left in it, or the last blast
  function hearing(hunter) {
    if (hunter) return hud.hears('THEY HEAR YOU', true);
    let p = null, hold = 1e9;
    for (const q of world.pumps) if (q.on && (!p || q.left > p.left)) p = q;
    if (p) return hud.hears(`THEY HEAR ${p.name} · ${Math.ceil(p.left)} s`);
    for (const w of worms) if (!w.dead && w.iKind === 'blast') hold = Math.min(hold, (w.iS - 0.9) / 0.35);       // below 0.9 a running step takes over
    hud.hears(hold < 1e9 && hold > 0 ? `THEY HEAR THE BLAST · ${Math.ceil(hold)} s` : null);
  }

  function progress(inp) {
    // checkpoints: the shelves
    for (let i = cp + 1; i < world.checkpoints.length; i++) {
      const c = world.checkpoints[i];
      if (player.rock && Math.hypot(player.x - c.cx, player.z - c.cz) < c.r) {
        cp = i; cpDyn = player.dyn; say(c.id, 6, true); sfx.pick();
        splits[c.id] = +G.stats.time.toFixed(3); hud.split(c.name, G.stats.time, best ? best.splits[c.id] : undefined);
      }
    }
    hud.objective(route.objective(cp, world));
    hud.distance(Math.hypot(world.goal.x - player.x, world.goal.z - player.z));
    hud.sticks(player.dyn, player.maxDyn);
    if (!player.rock && player.cover > 1.2 && player.moving) say('sand', 5);
    if (player.quick) say('quick', 5);
    if (world.fin.state === 'down') said.add('fin');
    if (player.rock && player.y > world.ledgeTop - 0.3 && Math.abs(player.z - 232) < 18 && Math.abs(player.x) < 7) say('ledge', 4);

    // dynamite crates
    for (const c of world.crates) {
      if (c.refill && c.left === 0 && player.dyn === 0 && (c.refill === 'empty' || world.fin.state === 'up')) c.setLeft(1);
      if (c.left > 0 && player.dyn < player.maxDyn && Math.hypot(player.x - c.x, player.z - c.z) < 2.0) {
        const n = Math.min(c.left, player.maxDyn - player.dyn);
        player.dyn += n; c.setLeft(c.left - n); cpDyn = Math.max(cpDyn, player.dyn);
        sfx.pick(); hud.toast(`+${n} DYNAMITE`, 2); say('crate', 6);
      }
    }

    // things to use
    const lab = inp.device === 'touch' ? 'USE' : inp.device === 'pad' ? controls.input.glyph('x') : 'E';
    let use = null;
    for (const p of world.pumps) if (!p.on && Math.hypot(player.x - p.sw.x, player.z - p.sw.z) < 2.5) use = ['START THE THUMPER', () => { p.start(); sfx.click(); hud.toast(p.says, 5, { now: urgent() }); }];
    if (Math.hypot(player.x - world.goal.use.x, player.z - world.goal.use.z) < world.goal.reach) use = [world.goal.label, finish];
    hud.prompt(use ? `${lab}: ${use[0]}` : null); controls.showUse(!!use);
    if (use && inp.use) use[1]();
  }

  /** the end of the run: stop the clock and see whether it goes on the board */
  function finish() {
    world.goal.done = true; world.goal.finish(); sfx.radio(); winT = 0;
    const recorded = !unranked, res = recorded ? saveBest(route.id, { t: G.stats.time, splits, taken: G.stats.deaths }) : { old: best, isBest: false };
    setState('win'); hud.win(G.stats, { ...res, recorded });
  }

  // both ways out of a run are a fresh page: straight into the same route, or to the title
  function restart(go = true) { try { sessionStorage.setItem('dustwakeGo', go ? '1' : ''); } catch {} location.reload(); }

  // keep the frame rate: if frames run long, render fewer pixels
  let lastDraw = performance.now(), lastDraw0 = lastDraw;
  function frameMsCheck() {
    if (mobile) { if (post.on && !qs.has('post') && pacer.scale < 0.6 && pacer.fps < 44) post.on = false; return; }      // the pacer does the rest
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
    post.render(scene, camera, Math.min(0.1, (now - lastDraw0) / 1000), fx.sunDir); lastDraw0 = now;
  }

  // buttons on the overlays: a finger or a mouse presses them, the keys and the pad walk them
  const mute = () => { sfx.mute(!sfx.muted); hud.muteLabel(sfx.muted); };
  const pauseMenu = createMenu({ resumeBtn: () => setState('play'), retryBtn: () => respawn(), restartBtn: () => restart(), titleBtn: () => restart(false), muteBtn: mute });
  const winMenu = createMenu({ againBtn: () => restart(), routesBtn: () => restart(false) });
  const tap = (id, fn) => document.getElementById(id).addEventListener('pointerup', (e) => { e.preventDefault(); sfx.click(); fn(); });
  tap('pauseBtn', () => { if (G.state === 'play') setState('pause'); });
  for (const m of [pauseMenu, winMenu]) for (const [id, fn] of Object.entries(m.actions)) tap(id, () => { if (m !== winMenu || winT > 0.6) fn(); });
  addEventListener('keydown', (e) => {
    if (e.code === 'KeyM') sfx.mute(!sfx.muted);
    if (!DEBUG) return;
    if (e.code === 'KeyG') { player.god = !player.god; hud.toast(`NOTHING CAN KILL YOU: ${player.god ? 'ON' : 'OFF'}`, 1.5); }
    const n = +e.key;
    if (n >= 1 && n <= world.checkpoints.length) G.warp(n - 1);
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && G.state === 'play') setState('pause'); });

  // debug and test hooks
  G.warp = (i) => { unranked = true; cp = i; cpDyn = Math.max(cpDyn, 3); respawn(); };
  G.step = (n = 1, dt = 1 / 60) => { for (let i = 0; i < n; i++) step(dt); };
  G.render = render;
  G.snap = snapCamera;
  G.cam = (yaw, pitch, dist) => { camYaw = yaw; if (pitch !== undefined) camPitch = pitch; if (dist) camDist = dist; snapCamera(); };
  G.info = () => ({ state: G.state, cp, x: +player.x.toFixed(1), y: +player.y.toFixed(2), z: +player.z.toFixed(1), rock: player.rock, cover: +player.cover.toFixed(2), dyn: player.dyn, alive: player.alive, cause: player.cause,
    post: post.on, wide: document.body.classList.contains('wide'), deathCam: +deathCam.toFixed(2),
    worms: worms.map((w) => ({ s: w.state, x: +w.x.toFixed(0), z: +w.z.toFixed(0), hp: w.hp, alert: +w.alert.toFixed(2) })), fin: world.fin.state, pump: world.pumps.some((p) => p.on), dpr, fps: pacer.fps,
    route: route.id, time: +G.stats.time.toFixed(2), splits: { ...splits }, recorded: !unranked, camYaw, frameMs: +frameMs.toFixed(1) });
  window.__dustwake = G;

  loadRoute(); onPick = loadRoute;
  renderer.compile(scene, camera);
  hud.ready();
  let go = false;
  try { go = sessionStorage.getItem('dustwakeGo') === '1'; sessionStorage.removeItem('dustwakeGo'); } catch {}
  setState('title');
  if (go) start();
  G.post = post;
  if (!HOLD) run({ update: step, draw: render }, { due: pacer.due });
  G.ready = true;
}

boot().catch((e) => fail('COULD NOT START: ' + (e && e.message ? e.message : e)));
