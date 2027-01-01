// hook.js — the skyhook: Hollis's lifting tool. Look at something loose, press fire,
// and it hangs in front of you until you say otherwise.
//
//   fire            take hold of it · then: fling it
//   use             set it down: it is lowered until something holds it up, then let go
//   dynamite / R    turn it: along, across, on end
//   wheel, pad up and down, the two arrows on the glass      nearer and further
//
// It is held by steering the real body, not by putting it somewhere: it swings, it
// bumps into things, it pushes them, and a heavy thing comes slowly. While it hangs
// nothing touches the sand, so nothing hears it.

import * as THREE from 'three';
import { RAPIER, GROUPS } from './physics.js';
import { clamp, damp, wrapAngle } from './util.js';

const FAR = 12, MOST = 470, NEAR = 1.7, REACH = 7.5, H = Math.PI / 2;
// how a thing can be turned: [pitch, yaw, roll] on top of the way you face
const LONG = [[0, 0, 0], [0, H, 0], [H, 0, 0]], FLAT = [[0, 0, 0], [H, 0, 0], [0, H, 0]], ROUND = [[0, 0, 0], [H, 0, 0], [H, H, 0]];
const TURNS = { long: LONG, flat: FLAT, round: ROUND };

export function createHook({ G, scene, physics, land }) {
  const Q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), aim = new THREE.Vector3(), eye = new THREE.Vector3(), want = new THREE.Vector3(), t = new THREE.Vector3(), o = new THREE.Vector3(), tip = new THREE.Vector3(), side = new THREE.Vector3();

  // the pull: three threads of light that wander about between the tool and the thing
  const NS = 22, STR = 3, bg = new THREE.BufferGeometry(), bp = new Float32Array(NS * STR * 2 * 3), bu = new Float32Array(NS * STR * 2 * 2), bi = [];
  for (let s = 0; s < STR; s++) for (let i = 0; i < NS; i++) { const k = (s * NS + i) * 2; bu[k * 2] = i / (NS - 1); bu[k * 2 + 1] = 0; bu[k * 2 + 2] = i / (NS - 1); bu[k * 2 + 3] = 1; if (i < NS - 1) bi.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  bg.setAttribute('position', new THREE.BufferAttribute(bp, 3).setUsage(THREE.DynamicDrawUsage)); bg.setAttribute('uv', new THREE.BufferAttribute(bu, 2)); bg.setIndex(bi);
  const bm = new THREE.ShaderMaterial({ uniforms: { k: { value: 0 }, time: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 u; uniform float k, time; void main() { float e = 1.0 - abs(u.y * 2.0 - 1.0); float run = 0.55 + 0.45 * sin(u.x * 34.0 - time * 26.0); gl_FragColor = vec4(vec3(6.5, 2.3, 0.42) * e * e * run * k * smoothstep(0.0, 0.08, u.x), 1.0); }' });
  const beam = new THREE.Mesh(bg, bm); beam.frustumCulled = false; beam.visible = false; beam.renderOrder = 22; scene.add(beam);
  // where it would come down: a small ring under each end, amber if something will hold it, red if not
  const rg = new THREE.RingGeometry(0.17, 0.25, 22).rotateX(-H), feet = [0, 1].map(() => { const m = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.9, depthWrite: false, depthTest: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5 })); m.visible = false; m.renderOrder = 16; m.frustumCulled = false; scene.add(m); return m; });
  const lines = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3)), new THREE.LineBasicMaterial({ color: 0xffb13d, transparent: true, opacity: 0.35, depthWrite: false })); lines.frustumCulled = false; lines.visible = false; lines.renderOrder = 16; scene.add(lines);

  const can = (T) => T && !T.gone && !T.swallowed && !T.held && !T.lit && T.mass <= MOST && (T.kind === 'thing' ? !T.noLift : T.kind === 'piece' && (T.loose || (T.house && T.house.scrap)));
  // while it hangs, what it brushes against does not grip it: hold it too low and it slides over the ground instead of sticking there
  const slick = (T, on) => { const R = RAPIER.CoefficientCombineRule; for (const c of T.colliders) { if (on) { T.grip = c.friction(); c.setFriction(0.02); } else if (T.grip !== undefined) c.setFriction(T.grip); c.setFrictionCombineRule(on ? R.Min : R.Average); } if (!on) T.grip = undefined; };
  const lowering = [];
  /** which way he has it turned: with his head, or with the thing in his hand */
  const facing = () => (G.xr ? G.xr.aimYaw : G.cam.yaw);
  const K = {
    aim, T: null, reach: 4, turn: 0, yaw: 0, over: null, strain: 0, k: 0, pull: 0, cool: 0, tip,
    /** where the lens is and which way it looks, in either view */
    line() { if (G.xr) { aim.copy(G.xr.dir); return eye.copy(G.xr.aim.position); } const P = G.player, c = G.cam, ph = c.handPitch ?? c.pitch, h = Math.cos(ph); if (G.fp) P.eye(eye); else eye.set(P.x, P.y + 1.55, P.z); aim.set(Math.sin(c.yaw) * h, -Math.sin(ph), Math.cos(c.yaw) * h); return eye; },
    /** the loose thing you are looking at, or nearly */
    look() {
      if (G.view === 'high') return this.lookDown(); this.line(); const hit = physics.cast(eye.x, eye.y, eye.z, aim.x, aim.y, aim.z, FAR, GROUPS.R_SOLID); if (hit && hit.who.thing && can(hit.who.thing)) return hit.who.thing;
      let best = null, bk = 0.15; const stop = hit ? hit.t : FAR;
      for (const T of physics.things) { if (!can(T)) continue; t.set(T.p.x - eye.x, T.p.y - eye.y, T.p.z - eye.z); const d = t.length(); if (d > FAR || d < 0.4) continue; const a = Math.acos(clamp(t.dot(aim) / d, -1, 1)) - Math.min(0.22, (T.r || 0.3) / d); if (a > bk || d > stop + 1.6) continue; const see = physics.cast(eye.x, eye.y, eye.z, t.x, t.y, t.z, d + 0.4, GROUPS.R_SOLID); if (see && see.who.thing !== T && see.t < d - 0.7) continue; bk = a; best = T; } return best;
    },
    /** from above there is no looking up or down at a thing: the way he faces picks it, and the nearer of two */
    lookDown() {
      this.line(); let best = null, bk = 0.42; for (const T of physics.things) { if (!can(T)) continue; const dx = T.p.x - eye.x, dz = T.p.z - eye.z, d = Math.hypot(dx, dz); if (d > FAR - 1 || d < 0.5) continue; const a = Math.max(0, Math.abs(wrapAngle(Math.atan2(dx, dz) - G.cam.yaw)) - Math.min(0.5, (T.r || 0.3) / d)), k = a + d * 0.014; if (k > bk) continue; t.set(dx, T.p.y - eye.y, dz); const L = t.length(), see = physics.cast(eye.x, eye.y, eye.z, t.x, t.y, t.z, L + 0.4, GROUPS.R_SOLID); if (see && see.who.thing !== T && see.t < L - 0.7) continue; bk = k; best = T; } return best;
    },
    shape(T) { return (T.def && T.def.turns) || (T.kind === 'piece' ? 'flat' : 'round'); },
    grab(T) {
      if (!can(T) || this.T) return false; if (G.player.onThing === T) { G.note('YOU ARE STANDING ON IT', 1.6); return false; } if (T.kind === 'piece' && !T.loose) { G.build.free(T); G.sfx.crack(G.ear(T.p), 1); G.vibe(T.p.x, T.p.z, 0.8, 'thing', T); } if (T.body.isFixed()) T.release();
      const i = lowering.findIndex((l) => l.T === T); if (i >= 0) lowering.splice(i, 1);
      physics.rouse(T); this.T = T; T.float = true; T.awake = true; T.body.wakeUp(); T.body.setGravityScale(0, true); T.body.setAngularDamping(3); T.group(GROUPS.FLOAT); slick(T, true); this.line(); this.reach = clamp(Math.hypot(T.p.x - eye.x, T.p.y - eye.y, T.p.z - eye.z), NEAR + (T.r || 0.3), REACH); this.strain = 0; this.pull = 1; this.stuck = 0; this.slipping = false;
      // keep it the way it is lying, near enough: the turn that is closest
      Q.set(T.q.x, T.q.y, T.q.z, T.q.w); let bd = -1; TURNS[this.shape(T)].forEach((r, n) => { for (const f of [0, Math.PI]) { q2.setFromEuler(e.set(r[0], facing() + r[1] + f, r[2], 'YXZ')); const d = Math.abs(q2.dot(Q)); if (d > bd) { bd = d; this.turn = n; this.flip = f; } } }); this.yaw = 0;
      G.sfx.hook('take', clamp(T.mass / 300, 0, 1)); if (T.onPick) T.onPick(T); if (G.level.onLift) G.level.onLift(G, T); return true;
    },
    next() { if (!this.T) return; this.turn = (this.turn + 1) % 3; G.sfx.hook('turn'); },
    /** ends of it, in its own frame, for the rings */
    ends(T) { const L = T.def && T.def.lay ? T.def.lay / 2 - 0.2 : T.def && T.def.half ? T.def.half - 0.15 : 0; return L ? [[0, 0, L], [0, 0, -L]] : [[0, 0, 0]]; },
    free(T) { T.float = false; if (T.gone) return; T.body.setGravityScale(1, true); T.group(GROUPS.PROP); slick(T, false); T.body.setAngularDamping(T.def && T.def.angDamp !== undefined ? T.def.angDamp : 0.4); T.awake = true; },
    drop(v = null) { const T = this.T; if (!T) return null; this.T = null; this.free(T); if (!T.gone) { const u = T.body.linvel(), k = v ? 1 : 0.25; T.body.setLinvel(v || { x: u.x * k, y: u.y * k, z: u.z * k }, true); if (!v) T.body.setAngvel({ x: 0, y: 0, z: 0 }, true); T.v = { ...(v || { x: 0, y: 0, z: 0 }) }; T.hush = 0.12; } return T; },
    /** let it down gently, wherever down is */
    set() { const T = this.T; if (!T) return; this.T = null; if (T.gone) return; lowering.push({ T, t: 0, still: 0, y: T.p.y, yaw: Q.clone().setFromEuler(this.angle(T)) }); G.sfx.hook('set'); if (G.level.onLay) G.level.onLay(G, T); },
    angle(T) { const r = TURNS[this.shape(T)][this.turn]; return e.set(r[0], facing() + r[1] + (this.flip || 0), r[2], 'YXZ'); },
    fling() { const T = this.T; if (!T) return; this.line(); const s = clamp(24 - T.mass * 0.042, 6.5, 22), P = G.player; const v = { x: aim.x * s + P.vel.x * 0.5, y: aim.y * s + 2.2, z: aim.z * s + P.vel.z * 0.5 }; this.drop(v); T.thrown = 2; T.body.setAngvel({ x: (Math.random() - 0.5) * 3, y: (Math.random() - 0.5) * 3, z: (Math.random() - 0.5) * 3 }, true); this.kick = 1; this.cool = 0.3; G.sfx.hook('fling', clamp(T.mass / 300, 0, 1)); G.shake(0.22); G.fx.ring(T.p.x, T.p.y - 0.3, T.p.z, 0.3, 0.2); G.cam.pitch -= 0.015; if (G.level.onThrow) G.level.onThrow(G, T); return T; },
    /** steer a body to a place and an angle */
    steer(T, x, y, z, q, vm, dt, give = 1) {
      const m = clamp(T.mass / MOST, 0.02, 1), top = vm * (1 - 0.55 * m), kx = 11 - 6 * m; t.set(x - T.p.x, y - T.p.y, z - T.p.z); const d = t.length(); t.multiplyScalar(kx); if (t.length() > top) t.setLength(top); const v = T.body.linvel(), a = damp(20 - 11 * m, dt); T.body.setLinvel({ x: v.x + (t.x - v.x) * a, y: v.y + (t.y - v.y) * a, z: v.z + (t.z - v.z) * a }, true);
      Q.set(T.q.x, T.q.y, T.q.z, T.q.w).invert(); Q.premultiply(q); if (Q.w < 0) { Q.x *= -1; Q.y *= -1; Q.z *= -1; Q.w *= -1; } const an = 2 * Math.acos(clamp(Q.w, -1, 1)), s = Math.sqrt(1 - Q.w * Q.w) || 1; const w = Math.min(an * 7 * give, 5 - 2.6 * m) / s; T.body.setAngvel({ x: Q.x * w, y: Q.y * w, z: Q.z * w }, true); return d;
    },
    step(dt, inp, out) {
      const P = G.player; this.cool -= dt; this.kick = Math.max(0, (this.kick || 0) - dt * 4); this.over = null;
      for (let i = lowering.length - 1; i >= 0; i--) { const l = lowering[i], T = l.T; l.t += dt; if (T.gone || T.swallowed) { T.float = false; lowering.splice(i, 1); continue; } const v = T.body.linvel(); if (l.t > 0.2 && v.y > -0.45) l.still += dt; else l.still = 0; const soup = land.quickAt(T.p.x, T.p.z) > 0.3 && T.p.y - (T.def && T.def.box && this.shape(T) !== 'round' ? 0.12 : (T.h || 0.3)) < land.height(T.p.x, T.p.z) + 0.05; if (soup || l.still > 0.10 || l.t > 7 || T.p.y < l.y - 9) { this.free(T); T.hush = 0.3; T.body.setLinvel({ x: 0, y: Math.max(-0.4, v.y), z: 0 }, true); T.body.setAngvel({ x: 0, y: 0, z: 0 }, true); T.v = { x: 0, y: 0, z: 0 }; lowering.splice(i, 1); G.sfx.knock(T.surface, G.ear(T.p), 0.25); continue; } const a = damp(9, dt); T.body.setLinvel({ x: v.x * (1 - a), y: v.y + (-1.9 - v.y) * a, z: v.z * (1 - a) }, true); const w = T.body.angvel(); T.body.setAngvel({ x: w.x * 0.9, y: w.y * 0.9, z: w.z * 0.9 }, true); }
      const T = this.T; if (T && (T.gone || T.swallowed || !out || P.down || !P.alive || P.takenBy)) { if (T.gone || T.swallowed) { this.T = null; T.float = false; } else this.drop(); return; }
      if (!out) return; if (!T) { this.over = this.look(); return; }
      this.reach = clamp(this.reach + (inp.near || 0) * -5 * dt - (inp.wheel || 0) * 0.004, NEAR + Math.min(1.4, T.r || 0.3), REACH);
      this.line(); const long = this.shape(T) === 'long' && this.turn === 0 ? 0.35 * ((T.def.half || (T.def.lay || 2) / 2)) : 0; const far = this.reach + long; want.copy(eye).addScaledVector(aim, far);
      // turn round quickly and it comes round with you, on an arc: never straight through where you stand
      o.set(T.p.x - eye.x, T.p.y - eye.y, T.p.z - eye.z); const dc = o.length() || 1; o.divideScalar(dc); const an = Math.acos(clamp(o.dot(aim), -1, 1)), arc = an > 0.7; if (arc) { side.copy(aim).addScaledVector(o, -o.dot(aim)); if (side.lengthSq() < 1e-4) side.set(-aim.z, 0, aim.x); side.y = Math.max(side.y, 0); side.normalize(); want.copy(eye).addScaledVector(o, Math.cos(0.75) * far).addScaledVector(side, Math.sin(0.75) * far); want.y = Math.max(want.y, eye.y - 0.7); }
      want.y += (this.stuck > 0.3 ? 0.9 : 0) - 0.12;
      const vm = 12; const d = this.steer(T, want.x, want.y, want.z, Q.clone().setFromEuler(this.angle(T)), vm, dt); this.strain += ((d > 2.4 ? 1 : 0) - this.strain) * damp(3, dt); // caught on other junk: slide past it. Caught on rock for two seconds: let go
      const slip = (this.stuck || 0) > 0.35; if (slip !== !!this.slipping) { this.slipping = slip; T.group(slip ? GROUPS.CARRIED : GROUPS.FLOAT); } const sp = T.body.linvel(), slow = Math.hypot(sp.x, sp.y, sp.z) < 1.4; if (d > 1.6 && slow || d > 5) { this.stuck = (this.stuck || 0) + dt; if (this.stuck > 2.4 && d > 2.6) { this.drop(); G.note('IT IS CAUGHT ON SOMETHING', 1.4); G.sfx.hook('slip'); this.stuck = 0; } } else if (d < 0.9) this.stuck = 0;
      T.hush = 0.05; if (Math.random() < dt * 8) { const gy = land.height(T.p.x, T.p.z); if (T.p.y - gy < 2.6) G.fx.dust(T.p.x, gy, T.p.z, 1, 0.8, 1.6); }
    },
    /** once a picture. from = where the tool ends, in the world */
    draw(dt, from, eyeAt) {
      const T = this.T, on = T && T.obj && !T.gone; this.k += ((on ? 1 : 0) - this.k) * damp(on ? 14 : 22, dt); this.pull = Math.max(0, this.pull - dt * 3); beam.visible = this.k > 0.02 && !!(on || this.last); bm.uniforms.k.value = this.k * (0.8 + 0.2 * Math.random()) + this.pull * 0.8; bm.uniforms.time.value = G.real;
      if (on) (this.last = this.last || new THREE.Vector3()).copy(T.obj.position); if (beam.visible) { tip.copy(from); const L = tip.distanceTo(this.last), r = on ? Math.min(0.5, (T.r || 0.3) * 0.8) : 0.2; t.subVectors(this.last, tip).normalize();
        for (let s = 0; s < STR; s++) for (let i = 0; i < NS; i++) { const u = i / (NS - 1), a = s * 2.094 + G.real * 2.2 + u * 3.4, w = Math.sin(u * Math.PI) * 0.16 * Math.min(1.6, L * 0.3) + u * r, j = Math.sin(G.real * 31 + i * 1.7 + s * 5) * 0.02; o.set(-t.z, 0, t.x).normalize(); side.crossVectors(t, o); const k = (s * NS + i) * 6, cx = tip.x + (this.last.x - tip.x) * u + (o.x * Math.cos(a) + side.x * Math.sin(a)) * w + j, cy = tip.y + (this.last.y - tip.y) * u + (o.y * Math.cos(a) + side.y * Math.sin(a)) * w + j, cz = tip.z + (this.last.z - tip.z) * u + (o.z * Math.cos(a) + side.z * Math.sin(a)) * w; const dx = eyeAt.x - cx, dy = eyeAt.y - cy, dz = eyeAt.z - cz, D = Math.hypot(dx, dy, dz) || 1, wd = 0.018 + 0.0075 * D; const px = (t.y * dz - t.z * dy) / D * wd, py = (t.z * dx - t.x * dz) / D * wd, pz = (t.x * dy - t.y * dx) / D * wd; bp[k] = cx - px; bp[k + 1] = cy - py; bp[k + 2] = cz - pz; bp[k + 3] = cx + px; bp[k + 4] = cy + py; bp[k + 5] = cz + pz; }
        bg.attributes.position.needsUpdate = true; }
      lines.visible = false; for (const f of feet) f.visible = false;
      if (on) { const la = lines.geometry.attributes.position.array; Q.set(T.q.x, T.q.y, T.q.z, T.q.w); let n = 0; for (const p of this.ends(T)) { o.fromArray(p).applyQuaternion(Q); o.x += T.p.x; o.y += T.p.y; o.z += T.p.z; const h = physics.cast(o.x, o.y, o.z, 0, -1, 0, 14, GROUPS.R_SOLID, T), gy = land.height(o.x, o.z), soup = land.quickAt(o.x, o.z) > 0.4, bog = soup && (!h || h.y < gy), y = bog ? gy : h ? h.y : null, f = feet[n]; if (y === null) { n++; continue; } const bad = o.y - y > 5 || (bog && !(T.def && T.def.rel < 0.7)), sand = !bad && !bog && h && h.who.kind === 'ground' && land.rockAt(o.x, o.z) < 0.5; f.visible = true; f.position.set(o.x, y + 0.04, o.z); f.material.color.setHex(bad ? 0xff3a1c : sand ? 0xf4e6c8 : 0xffb13d); la[n * 6] = o.x; la[n * 6 + 1] = o.y; la[n * 6 + 2] = o.z; la[n * 6 + 3] = o.x; la[n * 6 + 4] = y; la[n * 6 + 5] = o.z; n++; } for (let i = n * 6; i < 12; i++) la[i] = 0; lines.geometry.attributes.position.needsUpdate = true; lines.visible = n > 0; }
    },
    clear() { if (this.T) this.drop(); for (const l of lowering) this.free(l.T); lowering.length = 0; this.k = 0; this.last = null; beam.visible = lines.visible = false; for (const f of feet) f.visible = false; },
    dispose() { this.clear(); scene.remove(beam, lines, ...feet); bg.dispose(); bm.dispose(); rg.dispose(); lines.geometry.dispose(); },
  };
  return K;
}
