// xr.js — inside it. A headset gives two eyes, a head and two hands, and from then on
// nobody else moves the picture: no shake, no film cameras, no sweep to another view.
//
//   place()    his feet are where the game has them, your head is where you hold it.
//              Leaning and a step to the side are yours; a longer walk takes the ground along
//   read()     the two controllers, folded into the same answer keys and pads give
//   render()   drawn straight to the lenses. There is no picture afterwards to grade, so
//              each surface grades itself: post.js's film curve, put where three keeps its own
//
// G.xr is this object while the goggles are on and null when they are not.

import * as THREE from 'three';
import { LOOKS } from './looks.js';
import { U } from './materials.js';
import { GROUPS } from './physics.js';
import { createBoards } from './xrboards.js';
import { clamp, damp, lerp, smooth, wrapAngle } from './util.js';

const EYE = 1.62, LEAN = 0.28, NAMES = Object.keys(LOOKS), f3 = (a) => `vec3(${a.map((x) => x.toFixed(4)).join(', ')})`;
export async function vrHere() { try { return !!(navigator.xr && await navigator.xr.isSessionSupported('immersive-vr')); } catch { return false; } }

/** the looks' grades and the film curve, as three's own custom tone mapping. The exposure says which look */
function gradeInTheMaterial() {
  const g = NAMES.map((n) => LOOKS[n].grade), N = g.length; THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', /* glsl */`
    const vec3 dwLo[${N}] = vec3[${N}](${g.map((x) => f3(x.lo)).join(', ')}), dwHi[${N}] = vec3[${N}](${g.map((x) => f3(x.hi)).join(', ')}), dwK[${N}] = vec3[${N}](${g.map((x) => f3([x.sat, x.con, x.exp * 1.06])).join(', ')});
    vec3 CustomToneMapping(vec3 col) { int i = int(toneMappingExposure + 0.5); col = min(col, vec3(60.0)) * dwK[i].z; float l = dot(col, vec3(0.2126, 0.7152, 0.0722)); col = mix(col * dwLo[i], col * dwHi[i], smoothstep(0.03, 0.75, l)); l = dot(col, vec3(0.2126, 0.7152, 0.0722)); col = max(mix(vec3(l), col, dwK[i].x), 0.0); col = 0.18 * pow(col / 0.18, vec3(dwK[i].y));
      col = mat3(0.88, 0.06, 0.06, 0.07, 0.86, 0.07, 0.05, 0.08, 0.87) * col; return clamp((col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14), 0.0, 1.0); }`);
}
/** shaders written by hand here know nothing of any of that until they are told */
const END = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';
function teach(scene) { scene.traverse((o) => { for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m && m.isShaderMaterial && !m.userData.taught && m.toneMapped !== false) { m.userData.taught = true; if (!/tonemapping_fragment/.test(m.fragmentShader)) { m.fragmentShader = m.fragmentShader.replace(/\}\s*$/, END); m.needsUpdate = true; } } }); }

/** what the drawing surface says about itself. Smooth edges are asked for only once there is a headset, which asks here */
export function openCanvas(canvas) {
  if (!navigator.xr) return null; const gl = canvas.getContext('webgl2', { alpha: true, depth: true, stencil: false, antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: false }); if (!gl) return null;
  const a = { ...gl.getContextAttributes() }; gl.getContextAttributes = () => a; return a;
}

export function createXr({ G, renderer, camera, attributes, save, touch, act }) {
  const V = () => new THREE.Vector3(), rig = new THREE.Group(), eyes = new THREE.PerspectiveCamera(80, 1, 0.07, 2600), f = V(), v = V(), w = V(), qa = new THREE.Quaternion(); rig.add(eyes); let session = null, boards = null, taught = null, ready = false;
  const side = (n) => ({ n, src: null, grip: new THREE.Group(), ray: new THREE.Group(), b: {}, was: {}, ax: 0, ay: 0, past: [], vel: V(), m: new THREE.Matrix4(), at: V(), s: V(), q: new THREE.Quaternion(), rq: new THREE.Quaternion() }), hands = [side('left'), side('right')];
  const X = {
    head: V(), yaw: 0, pitch: 0, bodyYaw: 0, height: 0, lift: 0, anchor: new THREE.Vector2(), drop: 0, sneak: false, low: false, flick: false, turned: 0, edge: 0, dark: 1, two: 0, held: false, blind: 0, on: false,
    left: hands[0], right: hands[1], aim: { position: V(), quaternion: new THREE.Quaternion() }, dir: V().set(0, 0, 1), rig, eyes, get boards() { return boards; },
    get aimYaw() { return Math.atan2(this.dir.x, this.dir.z); }, get aimPitch() { return -Math.asin(clamp(this.dir.y, -1, 1)); },

    async enter() {
      if (session) return; const s = await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'], optionalFeatures: ['layers'] }); session = s; if (!ready) { ready = true; gradeInTheMaterial(); }
      if (attributes) attributes.antialias = true; renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor'); renderer.xr.setFramebufferScaleFactor(touch ? 0.9 : 1); s.addEventListener('end', () => this.gone()); s.addEventListener('visibilitychange', () => { if (s.visibilityState !== 'visible') act.pause(); }); await renderer.xr.setSession(s); renderer.xr.setFoveation(1);
      this.was = { tone: renderer.toneMapping, exp: renderer.toneMappingExposure }; renderer.toneMapping = THREE.CustomToneMapping; boards = createBoards({ G }); taught = null; this.height = 0; this.frames = 0; this.on = true; G.xr = this; act.started();
    },
    leave() { if (session) session.end().catch(() => {}); },
    gone() { session = null; this.on = false; G.xr = null; if (boards) { if (boards.group.parent) boards.group.parent.remove(boards.group); boards.dispose(); boards = null; } renderer.xr.enabled = false; renderer.toneMapping = this.was.tone; renderer.toneMappingExposure = this.was.exp; if (G.scene) G.scene.traverse((o) => { if (o.material && !Array.isArray(o.material)) o.material.needsUpdate = true; }); act.ended(); },
    /** turn the ground so that what you are looking at now is that way */
    face(yaw) { f.set(0, 0, -1).applyQuaternion(eyes.quaternion); rig.rotation.y = wrapAngle(yaw - Math.atan2(f.x, f.z)); this.anchor.set(eyes.position.x, eyes.position.z); this.drop = 0; this.dark = 1; for (const h of hands) h.past.length = 0; if (boards) boards.again(); this.yaw = this.bodyYaw = yaw; },
    turn(a) { const h = eyes.position, dx = h.x - this.anchor.x, dz = h.z - this.anchor.y, c = Math.cos(-a), s = Math.sin(-a); rig.rotation.y = wrapAngle(rig.rotation.y + a); this.anchor.set(h.x - (dx * c + dz * s), h.z - (-dx * s + dz * c)); this.turned = 0.16; },

    // ── the controllers ──
    poll(dt) {
      for (const h of hands) h.src = null; if (!session) return; for (const s of session.inputSources) { const h = hands.find((o) => o.n === s.handedness); if (h && s.gamepad) h.src = s; }
      for (const h of hands) { h.was = h.b; const p = h.src && h.src.gamepad, b = (i) => !!(p && p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > 0.5)), dead = (x = 0) => (Math.abs(x) < 0.15 ? 0 : (x - Math.sign(x) * 0.15) / 0.85); h.b = { trigger: b(0), squeeze: b(1), stick: b(3), a: b(4), b: b(5) }; const o = p && p.axes.length > 3 ? 2 : 0; h.ax = p ? dead(p.axes[o]) : 0; h.ay = p ? dead(p.axes[o + 1]) : 0; }
    },
    hit(h, k) { return h.b[k] && !h.was[k]; },
    read(inp, dt, state) {
      this.poll(dt); const L = hands[0], R = hands[1], hit = (h, k) => this.hit(h, k), any = [L, R].some((h) => ['trigger', 'squeeze', 'a', 'b'].some((k) => hit(h, k)));
      inp.device = 'xr'; inp.any = any; inp.ok = false; inp.navX = inp.navY = 0; inp.back = false; inp.view = false; inp.pause = hit(L, 'b'); inp.camYaw = this.yaw;
      if (Math.abs(R.ax) > 0.15 && save.vrTurn === 'smooth') this.turn(-R.ax * Math.abs(R.ax) * 2.2 * dt); else { if (Math.abs(R.ax) > 0.6 && !this.flick) { this.flick = true; this.turn(-Math.sign(R.ax) * Math.PI / 6); } if (Math.abs(R.ax) < 0.35) this.flick = false; }
      if (boards && boards.open) { if (hit(R, 'trigger') || hit(L, 'trigger') || hit(R, 'a')) { if (boards.press()) this.pulse(R, 0.4, 25); } inp.any = false; return; }
      if (state !== 'play') return; const K = G.hook && G.hook.T, P = G.player;
      inp.mx = L.ax; inp.my = -L.ay; inp.jump = hit(R, 'a'); inp.jumpHeld = R.b.a; inp.swap = hit(R, 'b'); inp.torch = hit(R, 'stick'); inp.fire = R.b.trigger; inp.fired = hit(R, 'trigger'); inp.tnt = L.b.trigger; inp.reload = hit(L, 'a'); inp.turn = inp.reload || hit(L, 'trigger'); inp.near = K && Math.abs(R.ay) > 0.5 ? Math.sign(R.ay) : 0; inp.wheel = 0;
      // take hold of a thing and it is yours until you let go of it
      inp.use = hit(R, 'squeeze') || hit(L, 'squeeze'); inp.useHeld = R.b.squeeze || L.b.squeeze; if (P && P.held) { if (inp.use && !this.held) this.held = true; else inp.use = !inp.useHeld && this.held; if (inp.useHeld) this.held = true; } else this.held = false;
      if (hit(L, 'stick')) this.sneak = !this.sneak; inp.sneak = this.sneak || this.low;
    },
    pulse(h, k, ms) { const p = h.src && h.src.gamepad, a = p && ((p.hapticActuators && p.hapticActuators[0]) || p.vibrationActuator); if (!a || !save.shake) return; try { const r = a.pulse ? a.pulse(clamp(k, 0, 1), ms) : null; if (r && r.catch) r.catch(() => {}); } catch { /* it has no motor */ } },
    rumble(ms, a, b) { const k = Math.max(a, b * 0.8); for (const h of hands) this.pulse(h, k, Math.min(ms, 400)); },
    /** a stick leaves his left hand: thrown if you threw it, and where you point if you only let go */
    launch(out, vel, thrown) { const h = hands[0], P = G.player; h.grip.getWorldPosition(out); if (thrown && h.vel.length() > 1.3) { vel.copy(h.vel).multiplyScalar(1.8); vel.y += 0.8; if (vel.length() > 19) vel.setLength(19); } else { v.set(0, 0, -1).transformDirection(h.ray.matrixWorld); vel.copy(v).multiplyScalar(14); vel.y += 3.2; } vel.x += P.vel.x * 0.5; vel.z += P.vel.z * 0.5; return vel; },

    // ── where you are ──
    place(a, dt, P, cam, lens) {
      if (G.scene !== taught) { teach(G.scene); G.scene.add(boards.group); taught = G.scene; } rig.updateMatrixWorld(true); renderer.xr.updateCamera(eyes); const h = eyes.position, frame = renderer.xr.getFrame(), space = renderer.xr.getReferenceSpace(); this.frames++;
      if (frame && space) for (const s of hands) if (s.src) for (const [k, g] of [['gripSpace', s.grip], ['targetRaySpace', s.ray]]) { const p = s.src[k] && frame.getPose(s.src[k], space); if (p) { const T = p.transform; g.position.copy(T.position); g.quaternion.copy(T.orientation); s.seen = true; if (g.parent !== rig) rig.add(g); } }
      // somebody sitting down plays standing up; and bending your knees is sneaking
      if (this.frames < 30 || lens) { this.height = lerp(this.height || h.y, h.y, 0.3); this.lift = this.height < 1.3 ? EYE - this.height : clamp(EYE - this.height, -0.1, 0.1); } this.low = !lens && h.y < this.height - 0.34;
      const A = this.anchor, dx = h.x - A.x, dz = h.z - A.y, d = Math.hypot(dx, dz); if (this.frames < 3) A.set(h.x, h.z); else if (d > LEAN) { A.x += dx * (1 - LEAN / d); A.y += dz * (1 - LEAN / d); }
      let x, y, z; if (lens) { if (!this.seat || this.seat.L !== G.level) { lens(); this.seat = { L: G.level, x: camera.position.x, y: Math.max(camera.position.y - EYE, G.land.height(camera.position.x, camera.position.z)), z: camera.position.z }; f.set(0, 0, -1).applyQuaternion(camera.quaternion); this.face(Math.atan2(f.x, f.z)); } ({ x, y, z } = this.seat); }
      else { this.seat = null; x = lerp(P.px, P.x, a); z = lerp(P.pz, P.z, a); const to = P.sink * 0.9 + (P.down ? 1.05 : 0) + (this.sneak ? 0.40 : 0) - (P.ride ? 0.35 : 0); this.drop += (to - this.drop) * damp(P.down ? 9 : 7, dt); const yy = lerp(P.py, P.y, a) + P.sag; if (this.y === undefined || Math.abs(yy - this.y) > 1.2) this.y = yy; this.y += (yy - this.y) * damp(P.ground ? 14 : 60, dt); y = this.y - this.drop; }
      const c = Math.cos(rig.rotation.y), s = Math.sin(rig.rotation.y); rig.position.set(x - (A.x * c + A.y * s), y + this.lift, z - (-A.x * s + A.y * c)); rig.updateMatrixWorld(true); renderer.xr.updateCamera(eyes);
      const floor = G.land.height(eyes.matrixWorld.elements[12], eyes.matrixWorld.elements[14]) + 0.22 - eyes.matrixWorld.elements[13]; if (!lens && floor > 0) { rig.position.y += floor; rig.updateMatrixWorld(true); renderer.xr.updateCamera(eyes); }
      // the game's own lens goes along: what is drawn, heard and thrown is worked out from it
      eyes.matrixWorld.decompose(this.head, camera.quaternion, v); camera.position.copy(this.head); camera.projectionMatrix.copy(eyes.projectionMatrix); camera.projectionMatrixInverse.copy(eyes.projectionMatrixInverse); camera.aspect = eyes.projectionMatrix.elements[5] / eyes.projectionMatrix.elements[0]; camera.fov = eyes.fov; camera.near = eyes.near; camera.updateMatrixWorld();
      f.set(0, 0, -1).applyQuaternion(camera.quaternion); if (Math.abs(f.y) < 0.97) this.yaw = Math.atan2(f.x, f.z); this.pitch = -Math.asin(clamp(f.y, -1, 1)); this.bodyYaw = wrapAngle(this.bodyYaw + wrapAngle(this.yaw - this.bodyYaw) * damp(Math.abs(wrapAngle(this.yaw - this.bodyYaw)) > 0.7 ? 8 : 2, dt));
      cam.intro = null; cam.hold = null; cam.yaw = this.yaw; cam.pitch = this.pitch; cam.view = 'first'; cam.fpK = cam.k = 1; cam.zoom = 0; cam.hide = false; cam.trauma = Math.max(0, (cam.trauma || 0) - dt * 1.4); cam.soft = 0; if (cam.ears) cam.ears.copy(this.head); if (cam.focus) cam.focus.set(x, y, z); const sun = G.env.sun; if (sun && G.quality) { sun.shadow.camera.far = G.quality.shadowFar; U.uShadowFar.value = G.quality.shadowFar; }
      for (const o of hands) { o.past.push([o.grip.position.clone(), G.real]); while (o.past.length > 2 && G.real - o.past[1][1] > 0.07) o.past.shift(); const [p0, t0] = o.past[0], T = G.real - t0; if (T > 0.02) o.vel.subVectors(o.grip.position, p0).divideScalar(T).applyQuaternion(rig.quaternion); }
      // his head through a wall sees nothing; going fast, the edges close in; and when it has him, that is all there is to see
      const px = this.head.x - x, pz = this.head.z - z, D = Math.hypot(px, pz); this.blind += ((!lens && D > 0.05 && G.physics.cast(x, this.head.y, z, px / D, 0, pz / D, D + 0.08, GROUPS.R_SOLID, P.held) ? 1 : 0) - this.blind) * damp(18, dt);
      this.turned = Math.max(0, this.turned - dt); const run = !lens && !P.ride ? smooth(1.2, 7.5, Math.hypot(P.vel.x, P.vel.z)) * 0.62 + (P.ground ? 0 : 0.15) : P.ride ? 0.35 : 0, edge = save.vrEdge === false ? 0 : clamp(run + (P.down ? 0.3 : 0), 0, 0.85); this.edge += (edge - this.edge) * damp(5, dt); const black = document.getElementById('black').classList.contains('on') || (!lens && (!P.alive || P.takenBy)) ? 1 : 0; this.dark += (black - this.dark) * damp(black ? 7 : 5, dt);
      const S = boards.shell; S.edge.value = this.edge; S.dark.value = Math.max(this.dark > 0.98 ? 1 : this.dark, this.blind * 0.94); S.hurt.value = lens ? 0 : clamp((55 - P.hp) / 70, 0, 0.8);
    },
    /** words, pointers, the darkness: last, when his hands are where they are going to be */
    finish(dt, state) {
      const R = hands[1], L = hands[0], look = L.src && !(this.two > 0.5) && !L.b.trigger ? w.set(-1, 0, 0).transformDirection(L.grip.matrixWorld).dot(f.setFromMatrixPosition(L.grip.matrixWorld).sub(this.head).normalize().negate()) : 0;      // like a watch: only when he turns it to his face
      const hand = look > 0.5 ? { at: v.set(-0.052, 0.065, 0.004).applyMatrix4(hands[0].grip.matrixWorld), q: qa.setFromRotationMatrix(hands[0].grip.matrixWorld).multiply(WRIST) } : null; boards.turnShell(camera.quaternion); boards.update(dt, { head: this.head, yaw: this.yaw, pitch: this.pitch, hand, state });
      if (boards.open) { const h = R.src ? R : hands[0]; w.setFromMatrixPosition(h.ray.matrixWorld); f.set(0, 0, -1).transformDirection(h.ray.matrixWorld); boards.point(w, f); } else { boards.point(this.head, this.dir, 1, false); const W = G.weapons, armed = state === 'play' && W && (W.rifle || W.hookOut) && !G.player.held; const hit = armed ? G.physics.cast(this.aim.position.x, this.aim.position.y, this.aim.position.z, this.dir.x, this.dir.y, this.dir.z, 90, GROUPS.R_SHOT, G.player.held) : null; boards.mark(hit ? v.set(hit.x, hit.y, hit.z) : null, this.head); }
    },
    /** something big in his arms: between your hands */
    carry(T, o) { const c = T.carry || {}, L = hands[0].src, R = hands[1].src; v.set(0, 0, 0); let n = 0; for (const h of hands) if (h.src) { v.add(w.setFromMatrixPosition(h.grip.matrixWorld)); n++; } if (!n || !(L && R)) v.set(this.head.x + Math.sin(this.bodyYaw) * 0.5, this.head.y - 0.45, this.head.z + Math.cos(this.bodyYaw) * 0.5); else v.multiplyScalar(1 / n); const s = Math.sin(this.bodyYaw), k = Math.cos(this.bodyYaw), out = c.mode === 'long' ? 1.1 : c.mode === 'pole' ? 0.5 : T.r * 0.55; v.x += s * out; v.z += k * out; v.y -= c.mode ? 0.05 : T.h * 0.25; const e = v.distanceTo(this.head); if (e > 2.2) v.sub(this.head).multiplyScalar(2.2 / e).add(this.head); o.position.copy(v); },
    /** small pictures the scene needs are drawn first, with one ordinary eye */
    flat(fn) { renderer.xr.enabled = false; fn(); renderer.xr.enabled = true; },
    render(scene, look) { renderer.toneMappingExposure = Math.max(0, NAMES.indexOf(look)); renderer.autoClear = true; renderer.render(scene, eyes); },
  };
  const WRIST = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(-1, 0, 0)));
  return X;
}
