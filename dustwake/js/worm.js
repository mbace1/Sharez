// worm.js — the dredgers. They are blind and they listen. Everything that touches
// the sand arrives as a tremor with a place, a strength and a kind; the loudest
// recent one is where they go, and what they do there depends on what made it:
//
//   a footstep   come up under where the runner WILL be: stop or swerve
//   a thing      come up and take it, and whatever is chained to it goes too
//   a machine    ram it, or the building it stands in, until it stops
//   somebody loud on a low rock      rear up beside it and strike down onto it
//
// The body is one mesh. The head goes where it goes, the rest follows the hole the
// head made (Trail), and the graphics chip bends the mesh along it. Ten solid balls
// ride inside, so barrels, planks and people are thrown for real. When it dies the
// balls go limp and it falls the way twenty metres of anything would.

import * as THREE from 'three';
import { mergeGeometries } from '../vendor/three/examples/jsm/utils/BufferGeometryUtils.js';
import { dress, U } from './materials.js';
import { RAPIER, GROUPS } from './physics.js';
import { clamp, lerp, smooth, rnd, wrapAngle } from './util.js';

const NB = 26, LEN = 24, STEP = 0.25, NT = 420, BALLS = 10, TELL = 0.85;
const V = () => new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);

const PARS = /* glsl */`uniform vec4 uSp[${NB}]; uniform vec3 uSu[${NB}]; uniform float uSize, uBreath;
  void wormAt(float y, out vec3 P, out vec3 H, out vec3 D, out vec3 X) { float f = clamp(-y * ${((NB - 1) / LEN).toFixed(5)}, 0.0, ${(NB - 1.001).toFixed(3)}); int i = int(f); float t = f - float(i); int a = max(i - 1, 0), c = min(i + 1, ${NB - 1}), d = min(i + 2, ${NB - 1});
    vec3 p0 = uSp[a].xyz, p1 = uSp[i].xyz, p2 = uSp[c].xyz, p3 = uSp[d].xyz; vec3 m1 = (p2 - p0) * 0.5, m2 = (p3 - p1) * 0.5; float t2 = t * t, t3 = t2 * t;
    P = (2.0 * t3 - 3.0 * t2 + 1.0) * p1 + (t3 - 2.0 * t2 + t) * m1 + (3.0 * t2 - 2.0 * t3) * p2 + (t3 - t2) * m2; vec3 T = (6.0 * t2 - 6.0 * t) * (p1 - p2) + (3.0 * t2 - 4.0 * t + 1.0) * m1 + (3.0 * t2 - 2.0 * t) * m2;
    H = -normalize(T + vec3(0.0, 1e-5, 0.0)); D = mix(uSu[i], uSu[c], t); D = normalize(D - H * dot(D, H)); X = cross(D, H); P += H * max(y, 0.0) * uSize; }
`;
const V_POS = /* glsl */`{ vec3 P, H, D, X; wormAt(position.y, P, H, D, X); float br = 1.0 + 0.045 * sin(position.y * 1.3 + uBreath); transformed = P + (X * position.x - D * position.z) * uSize * br; }`;
const V_NRM = /* glsl */`{ vec3 P, H, D, X; wormAt(position.y, P, H, D, X); objectNormal = normalize(X * normal.x + H * normal.y - D * normal.z); }`;

let bodyGeo = null;
function bodyGeometry(models) {
  if (bodyGeo) return bodyGeo; const gs = [];
  for (const n of ['hide', 'plates', 'setae']) { const s = models.get('dredger', n), g = s.geometry.clone(), c = s.material.color, vc = g.attributes.color, p = g.attributes.position, col = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { col[i * 3] = c.r * (vc ? vc.getX(i) : 1); col[i * 3 + 1] = c.g * (vc ? vc.getY(i) : 1); col[i * 3 + 2] = c.b * (vc ? vc.getZ(i) : 1); } for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal') g.deleteAttribute(a); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); gs.push(g.index ? g.toNonIndexed() : g); }
  return (bodyGeo = mergeGeometries(gs));
}

/** the inside of a jaw is meat, not plate: found by which way each face looks */
let fleshed = false;
function flesh(models) {
  if (fleshed) return; fleshed = true;
  for (let i = 0; i < 3; i++) { const s = models.get('dredger', 'jaw_' + i), p = s.geometry.attributes.position, n = s.geometry.attributes.normal, c = s.geometry.attributes.color, m = s.material.color; if (!c) continue;
    for (let k = 0; k < p.count; k++) { const x = p.getX(k) + s.position.x, z = p.getZ(k) + s.position.z, r = Math.hypot(x, z) || 1; if ((n.getX(k) * x + n.getZ(k) * z) / r > -0.22) continue; const d = 0.75 + 0.35 * Math.min(1, Math.max(0, p.getY(k) / 2)); c.setXYZ(k, Math.min(1, 0.40 * d / m.r), 0.050 * d / m.g, 0.042 * d / m.b); } c.needsUpdate = true; }
}

export function createWorm({ G, scene, models, physics, land, index = 0, size = 0.95, kind = 'dredger', home = {}, hp = 6 }) {
  const spine = Array.from({ length: NB }, () => new THREE.Vector4()), ups = Array.from({ length: NB }, () => new THREE.Vector3(0, 1, 0)), S0 = Array.from({ length: NB }, V), S1 = Array.from({ length: NB }, V);
  const own = { uSp: { value: spine }, uSu: { value: ups }, uSize: { value: size }, uBreath: { value: 0 } };
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 }); mat.userData.extra = own;
  dress(mat, { kind: 'hide', foot: 0.5, dust: 0.25, vertex: { normal: V_NRM, position: V_POS }, pars: PARS, key: 'worm' });
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); depth.onBeforeCompile = (s) => { Object.assign(s.uniforms, own); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + PARS).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + V_POS); }; depth.customProgramCacheKey = () => 'wormdepth';
  const mesh = new THREE.Mesh(bodyGeometry(models), mat); mesh.customDepthMaterial = depth; mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; mesh.visible = false; scene.add(mesh);
  const head = new THREE.Group(); head.add(models.group('dredger', 'collar', 'tusks', 'gullet', 'teeth')); head.visible = false; head.scale.setScalar(size); scene.add(head);
  flesh(models); const jaws = [90, 210, 330].map((a, i) => { const j = new THREE.Group(), src = models.get('dredger', 'jaw_' + i), r = a * Math.PI / 180; j.position.copy(src.position); for (const n of ['jaw_', 'fangs_']) { const m = models.get('dredger', n + i).clone(); m.position.set(0, 0, 0); j.add(m); } j.userData.axis = new THREE.Vector3(-Math.sin(r), 0, -Math.cos(r)); head.add(j); return j; });

  // the hole it has made: points a quarter metre apart, newest first
  const tr = new Float32Array(NT * 3); let th = 0, acc = 0; const H = V(), dir = V(), tmp = V(), tmp2 = V(), tmp3 = V(), a = V(), b = V(), c = V();
  const pt = (k, o) => { const i = ((th - k) % NT + NT) % NT * 3; return o.set(tr[i], tr[i + 1], tr[i + 2]); };
  const push = (p) => { th = (th + 1) % NT; tr[th * 3] = p.x; tr[th * 3 + 1] = p.y; tr[th * 3 + 2] = p.z; };
  function at(s, o) { if (s <= acc) return o.copy(H).lerp(pt(0, tmp2), acc > 1e-4 ? s / acc : 0); const k = Math.min((s - acc) / STEP, NT - 3), i = Math.floor(k); return pt(i, o).lerp(pt(i + 1, tmp2), k - i); }
  function goTo(p) { pt(0, a); let d = p.distanceTo(a); while (d >= STEP) { a.lerp(p, STEP / d); push(a); d = p.distanceTo(a); } H.copy(p); acc = d; }
  function back(d) { const x = at(d, new THREE.Vector3()); let left = d - acc; if (left <= 0) acc = Math.max(0, acc - d); else { while (left > STEP) { th = (th - 1 + NT) % NT; left -= STEP; } th = (th - 1 + NT) % NT; acc = STEP - left; } H.copy(x); }

  /** where the middle of it is, s metres back from the head: the hole it made, but the neck bends to where the head looks */
  const NECK = 3.6 * size; function spineAt(s, o) { at(s, o); if (s <= 0 || s >= NECK) return s < 0 ? o.copy(H).addScaledVector(dir, -s) : o; const k = s / NECK, w = k * k * (3 - 2 * k); return o.lerp(tmp3.copy(H).addScaledVector(dir, -s), 1 - w); }

  // the solid part
  const balls = []; for (let i = 0; i < BALLS; i++) { const s = (0.6 + i * 2.15) * size, k = s / size / LEN, r = size * (1.10 + 0.20 * Math.sin(Math.PI * Math.min(1, k * 2.4)) - 0.98 * k * k * k) * 1.02; const body = physics.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(home.x || 0, -40, home.z || 0)); const col = physics.world.createCollider(RAPIER.ColliderDesc.ball(r).setCollisionGroups(GROUPS.WORM).setFriction(0.8).setMass(240 * size * size), body); physics.owner.set(col.handle, { kind: 'worm', surface: 'hide', worm: null, part: i }); balls.push({ body, col, s, r }); }
  // and ten more between them, so nothing round can settle into the gaps; the first is the shut jaws, and only what is too big to swallow meets it
  const mids = []; for (let i = 0; i < BALLS; i++) { const s = i ? (0.6 + (i - 0.5) * 2.15) * size : -1.45 * size, r = i ? (balls[i - 1].r + balls[i].r) / 2 : 1.12 * size, body = physics.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(home.x || 0, -40, home.z || 0)), col = physics.world.createCollider(RAPIER.ColliderDesc.ball(r).setCollisionGroups(i ? GROUPS.WORM : GROUPS.JAWS).setFriction(0.8), body); physics.owner.set(col.handle, { kind: 'worm', surface: 'hide', worm: null, part: i }); mids.push({ body, col, s, r }); }

  const bounds = { x0: land.x0 + 6, x1: -land.x0 - 6, z0: land.z0 + 6, z1: land.z0 + land.D - 6, ...(home.bounds || {}) };
  const W = {
    index, kind, size, hp, hpMax: hp, home, mesh, head, H, dir, bounds, state: 'patrol', t: 0, x: home.x || 0, z: home.z || 0, yaw: home.yaw ?? Math.random() * 6.28, speed: 0, depth: 3, alert: 0, deaf: 0, gas: 0, open: 0, tone: 0,
    ix: home.x || 0, iz: home.z || 0, iS: 0, iAge: 99, iKind: '', iSrc: null, wx: home.x || 0, wz: home.z || 0, act: null, cool: 2, rearCool: 0, belly: [], amp: 0, furT: 0, wakeT: 0, stun: 0, learned: !!home.learned, above: false, asleep: !!home.asleep, fury: 1, limp: null,
    get dead() { return this.state === 'dead'; }, get hunting() { return this.state === 'hunt' || this.state === 'attack'; }, get onYou() { return this.hunting && (this.iKind === 'step' || this.iKind === 'land'); },
    mouth(o) { return o.copy(H).addScaledVector(dir, 1.9 * size); }, at,
    /** the same, and which way it points: y is out of the mouth */
    maw(o, q) { this.mouth(o); if (q) q.setFromUnitVectors(UP, dir); return o; }, hush: 0,

    place(x, z, yaw = this.yaw) { this.x = x; this.z = z; this.yaw = yaw; dir.set(Math.sin(yaw), 0, Math.cos(yaw)); const y = land.height(x, z) - 6; for (let k = NT - 1; k >= 0; k--) push(a.set(x - dir.x * k * STEP, y - 2, z - dir.z * k * STEP)); H.set(x, y, z); acc = 0; for (let i = 0; i < NB; i++) { at(i * LEN * size / (NB - 1), S1[i]); S0[i].copy(S1[i]); } this.state = 'patrol'; this.act = null; this.t = 0; this.alert = 0; this.iS = 0; this.amp = 0; this.depth = 5; this.hide(); return this; },
    hide() { mesh.visible = head.visible = false; },

    /** a tremor at (x, z) of strength s: a running step is 1, a stick of dynamite 6 */
    hear(x, z, s, kind, src) {
      if (this.dead || this.asleep || this.state === 'limp') return; const d = Math.hypot(x - this.x, z - this.z), p = s * clamp(1 - d / Math.min(300, 34 + 62 * s), 0, 1) * this.fury * (kind === 'step' && this.iKind === 'machine' && this.iAge < 1.7 ? 0.16 : 1); if (p <= 0.004) return;
      if ((this.state === 'flee' || this.deaf > 0) && kind !== 'blast') return;
      this.alert = Math.min(3, this.alert + p * 0.34); if (p >= this.iS * 0.8 || (src && src === this.iSrc)) { this.ix = x; this.iz = z; this.iS = Math.max(p, src === this.iSrc ? this.iS * 0.98 : 0); this.iAge = 0; this.iKind = kind; this.iSrc = src || null; }
    },
    lose() { this.iS = 0; this.alert = 0; this.iAge = 99; this.iSrc = null; this.iKind = ''; },

    // ── what it can do ──
    /** over the top: out of the sand at (x, z), through the air, back in */
    breach(x, z, { show = false, yaw = this.yaw, high = 1 } = {}) {
      const gy = land.height(x, z), v = Math.sqrt(2 * 20 * (4 * size + 5.4 * size * high)); this.yaw = yaw; this.begin({ type: 'breach', x, z, gy, vy: v, vh: 7.2 * Math.sqrt(size), show, d: new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)) });
    },
    /** straight up, jaws round whatever is there, and down again with it */
    snap(x, z, { reach = 2.4, tell = TELL * 0.8, show = false } = {}) { this.begin({ type: 'snap', x, z, gy: land.height(x, z), reach: reach * size, tell, show }); },
    /** up beside a rock or a roof, and down onto it */
    rear(sx, sz, target, { hold = 0.62 } = {}) { this.begin({ type: 'rear', x: sx, z: sz, gy: land.height(sx, sz), target, hold }); this.rearCool = 7; },
    /** up under a floor */
    ram(x, z, y, { k = 1.15 * (this.soft || 1), r = 2.9 } = {}) { this.begin({ type: 'ram', x, z, gy: land.height(x, z), y, k, r, tell: 0.75 }); },
    /** run alongside a cart on the surface, mouth open, until it is shot off or gets a bite in */
    chase(cart, { gap = 10, close = 3 } = {}) { this.begin({ type: 'chase', x: this.x, z: this.z, gy: land.height(this.x, this.z), cart, gap, close, tell: 0.05, quiet: true, hits: 0 }); },
    /** flat out, straight, and out through the face of a cliff at z */
    plunge(z) { this.begin({ type: 'plunge', x: this.x, z: this.z, gy: land.height(this.x, this.z), edge: z, tell: 0.02, v: 17 }); },
    begin(o) { this.act = { t: 0, tell: TELL, bit: null, out: false, ...o }; this.state = 'attack'; this.t = 0; const d = G.earAt(o.x, o.z); if (!o.quiet) { G.sfx.swell(d, size); G.fx.ring(o.x, o.gy, o.z, 0.6 * size, 0.3); } },

    hurt(n, why, x, z) { if (kind === 'mother' && !this.dying) { n = Math.min(n, 7, this.hp - 1); if (n >= 4 && G.level.onSting) G.level.onSting(G); }
      if (this.dead || this.state === 'limp') return; this.hp -= n; if (this.gas > 0 && n >= 1) { this.gas = 0; G.boom(H.x, Math.max(H.y, land.height(H.x, H.z)), H.z, 1.3, this); if (kind !== 'mother') this.hp = 0; }
      if (this.hp <= 0) { this.kill(why); return; }
      if (n >= 1) { G.sfx.shriek(G.earAt(this.x, this.z), size); this.stun = Math.max(this.stun, 0.6); if (n >= 2) { this.state = 'flee'; this.act = null; this.t = 0; this.fleeT = 9 + Math.random() * 5; this.lose(); const f = Math.atan2(this.x - (x ?? G.player.x), this.z - (z ?? G.player.z)); this.wx = clamp(this.x + Math.sin(f) * 60, bounds.x0, bounds.x1); this.wz = clamp(this.z + Math.cos(f) * 60, bounds.z0, bounds.z1); if (G.onWormHurt) G.onWormHurt(this); } }
    },
    /** what happens in its stomach */
    digest(T) { if (T.lit) { if (this.learned && !T.spat) { this.spit = { T, t: 0.35 }; return; } this.belly.push({ t: Math.max(0.12, Math.min(T.lit.fuse, 1.1)), boom: true }); } else if (T.def && T.def.boom) this.gas++; if (G.onSwallow) G.onSwallow(this, T); },
    kill(why) {
      if (this.dead || this.dying) return; this.dying = true; G.stats.kills++; G.sfx.die(G.earAt(this.x, this.z), size); if (G.onKill) G.onKill(this, why);
      if (H.y > land.height(H.x, H.z) - 0.5 * size) this.goLimp(); else { const s = G.world.spot(this.x, this.z, 1.4 * size, 8) || this, way = this.over(s.x, s.z, this.yaw, 0.7); this.breach(s.x, s.z, { show: true, high: 0.7, yaw: way ?? this.yaw }); }
    },
    goLimp() {
      if (this.limp) return; this.state = 'limp'; this.act = null; this.t = 0; this.limp = []; mesh.visible = head.visible = true; const gm = () => GROUPS.LIMP;
      balls.forEach((B, i) => { B.body.setBodyType(RAPIER.RigidBodyType.Dynamic, true); B.col.setCollisionGroups(gm()); const p = spineAt(B.s, a), q = spineAt(B.s + 0.2, b); B.body.setTranslation(p, true); const v = this.act ? 0 : 1; B.body.setLinvel({ x: (p.x - q.x) * 24 * v * (i < 5 ? 1 : 0.4), y: (p.y - q.y) * 20 * v * (i < 5 ? 1 : 0.2), z: (p.z - q.z) * 24 * v * (i < 5 ? 1 : 0.4) }, true); B.body.setLinearDamping(0.25); B.body.setAngularDamping(1.5); if (i) { const A = balls[i - 1], pa = A.body.translation(), h = { x: (p.x - pa.x) / 2, y: (p.y - pa.y) / 2, z: (p.z - pa.z) / 2 }; this.limp.push(physics.joint(RAPIER.JointData.spherical(h, { x: -h.x, y: -h.y, z: -h.z }), A.body, B.body)); } });
      mids.forEach((B, i) => { const A = balls[Math.max(0, i - 1)], p = A.body.translation(); spineAt(B.s, a); physics.owner.delete(B.col.handle); physics.world.removeRigidBody(B.body); const c = physics.world.createCollider(RAPIER.ColliderDesc.ball(B.r * (i ? 1 : 0.85)).setTranslation(a.x - p.x, a.y - p.y, a.z - p.z).setCollisionGroups(gm()).setFriction(0.8).setMass(20), A.body); physics.owner.set(c.handle, { kind: 'worm', surface: 'hide', worm: this, part: i }); }); mids.length = 0;
      for (let i = 0; i < 5; i++) { at(i * 2 * size, a); G.fx.gore(a.x, Math.max(a.y, land.height(a.x, a.z)), a.z, 0.6 * size, 0, 3, 0); }
    },

    /** once a step */
    step(dt) {
      for (let i = 0; i < NB; i++) S0[i].copy(S1[i]);
      this.t += dt; this.iAge += dt; this.cool -= dt; this.rearCool -= dt; this.deaf -= dt; this.alert = Math.max(0, this.alert - dt * 0.20); this.iS = Math.max(0, this.iS - dt * 0.35); own.uBreath.value += dt * (this.hunting ? 9 : 5);
      if (this.state === 'limp') { this.lie(dt); return; }
      if (this.asleep) { this.settle(); return; }
      for (const m of [...this.belly]) { m.t -= dt; if (m.t <= 0) { this.belly.splice(this.belly.indexOf(m), 1); const gy = land.height(this.x, this.z); G.sfx.boom(G.earAt(this.x, this.z), 0.7); G.fx.gore(H.x, Math.max(H.y, gy), H.z, 1.6 * size, 0, 6, 0); G.shake(0.6, H.x, H.z); if (this.kind === 'mother') this.hurt(3, 'fed'); else { this.hp = 0; this.kill('fed'); } } }
      if (this.spit) { this.spit.t -= dt; if (this.spit.t <= 0) { const T = this.spit.T; this.spit = null; G.spitBack(this, T); } }
      if (this.stun > 0 && !this.act) { this.stun -= dt; }
      if (this.act) this.perform(dt); else this.think(dt);
      this.solid(); this.settle();
    },
    settle() { const L = LEN * size / (NB - 1); for (let i = 0; i < NB; i++) spineAt(i * L, S1[i]); },

    think(dt) {
      const P = G.player, gy = land.height(this.x, this.z), pd = Math.hypot(P.x - this.x, P.z - this.z); let tx = this.wx, tz = this.wz, want = 3.4, turn = 1.3, amp = 0.16;
      // it feels anything moving on the sand right over it
      if (P.alive && P.onSand && P.speed > 0.4 && pd < 5.5 && this.state !== 'flee' && !P.cloaked) { this.alert = Math.min(3, this.alert + dt * (P.sneaking ? 0.5 : 1.8)); if (!P.sneaking || this.alert > 1) { this.ix = P.x; this.iz = P.z; this.iAge = 0; this.iS = Math.max(this.iS, 0.6); this.iKind = 'step'; this.iSrc = null; } }
      if (this.script) { const r = this.script(this, dt); if (r) { ({ tx, tz, want = 6, turn = 1.6, amp = 0.4 } = r); this.move(dt, tx, tz, want, turn, amp, gy); return; } }
      switch (this.state) {
        case 'patrol': if (Math.hypot(tx - this.x, tz - this.z) < 6 || this.t > 13) { const near = P.z > bounds.z0 - 30 && P.z < bounds.z1 + 30; this.wx = clamp((near ? P.x * 0.5 : 0) + rnd(44), bounds.x0, bounds.x1); this.wz = clamp(near ? P.z + rnd(56) + 8 : lerp(bounds.z0, bounds.z1, Math.random()), bounds.z0, bounds.z1); this.t = 0; }
          if (this.alert > 0.9) this.set('hunt'); else if (this.alert > 0.3) this.set('curious'); break;
        case 'curious': tx = this.ix; tz = this.iz; want = 5.2; amp = 0.30; if (this.alert > 0.9) this.set('hunt'); else if (this.alert < 0.1 || this.t > 13) this.set('patrol'); break;
        case 'hunt': { tx = this.ix; tz = this.iz; want = this.kind === 'pup' ? 12 : 10.6; turn = 2.6; amp = 0.55; const d = Math.hypot(tx - this.x, tz - this.z); if (d < (this.iKind === 'machine' ? 7 : 4.6) && this.cool <= 0) { if (this.strike()) return; } if (this.iAge > 6.5 || (d < 3 && this.iAge > 1.6)) this.set('search'); break; }
        case 'search': { const k = this.t * 0.75 + index * 2; tx = this.ix + Math.cos(k) * 8; tz = this.iz + Math.sin(k) * 8; want = 4.8; turn = 1.9; amp = 0.36; if (this.alert > 0.9 && this.iAge < 1) this.set('hunt'); else if (this.t > 4 && this.cool < -3 && pd > 9 && Math.random() < dt * 0.12 && G.world.clear(this.x, this.z, 2.2 * size)) { this.snap(this.x, this.z, { show: true }); return; } else if (this.t > 9 && this.alert < 0.5) this.set('patrol'); break; }
        case 'flee': want = 12; turn = 2.6; amp = 0.05; this.fleeT -= dt; if (this.fleeT <= 0) { this.set('patrol'); this.lose(); } break;
      }
      this.move(dt, tx, tz, want, turn, amp, gy);
    },
    set(s) { if (s === 'hunt' && this.state !== 'hunt' && G.onHunt) G.onHunt(this); this.state = s; this.t = 0; },

    /** it is there: what is it going to do about it? returns true if it began something */
    strike() {
      for (const o of G.worms) if (o !== this && o.act && !o.dead && o.kind !== 'pup' && this.kind !== 'pup' && Math.hypot(o.act.x - this.ix, o.act.z - this.iz) < 4.2 * (size + o.size)) { this.cool = 0.5; return false; }      // one at a time in one place: two of them cannot come up through each other
      const P = G.player, k = this.iKind, sx = this.ix, sz = this.iz, me = k === 'step' || k === 'land', house = G.build.houseAt(sx, sz, 0.3);
      if (this.kind === 'pup') return this.leap();
      if (house && !house.gone && (k === 'machine' || me || k === 'thing')) { const px = me ? P.x : sx, pz = me ? P.z : sz; this.ram(px + rnd(0.8), pz + rnd(0.8), house.y); this.cool = 2.6; return true; }
      const rock = land.rockAt(sx, sz) > 0.4 || G.world.stoneAt(sx, sz);
      if (me && P.alive) {
        if (P.onSand && !rock) { if (this.iAge > 1.1) return false; const lead = P.speed > 0.5 ? 0.92 * TELL * P.speed : 0; const at_ = G.world.spot(P.x + Math.sin(P.moveYaw) * lead, P.z + Math.cos(P.moveYaw) * lead, 1.2 * size, 2.6); if (!at_) return false; const way = this.over(at_.x, at_.z, Math.atan2(P.x - this.x, P.z - this.z) + rnd(0.3)); if (way === null) this.snap(at_.x, at_.z, { reach: 2.6 }); else this.breach(at_.x, at_.z, { yaw: way }); this.cool = 2.2; return true; }
        if (!P.onSand && P.onThing && !rock) { const s = G.world.spot(P.x, P.z, 1.2 * size, 1.6); if (!s) return false; this.snap(s.x, s.z, { reach: 2.8 }); this.cool = 2.5; return true; }
        if (this.rearCool <= 0 && this.alert > 0.8) { const e = this.edge(P.x, P.z); if (e && P.y - land.height(e.x, e.z) < 4.2 * size && e.d < 5.4 * size) { this.rear(e.x, e.z, P, { hold: this.kind === 'mother' ? 0.86 : 0.62 }); return true; } }
        return false;
      }
      if (rock) { if (this.iAge > 0.6) this.set('search'); return false; }
      if (k === 'thing') { if (this.iAge > 1.6) return false; const T = this.iSrc, s = G.world.spot(T && !T.gone ? T.p.x : sx, T && !T.gone ? T.p.z : sz, 1.2 * size, 2.0); if (!s) { this.set('search'); return false; } this.snap(s.x, s.z, { reach: T && T.r > 0.8 ? 1.6 : 2.4 }); this.cool = 2.4; return true; }
      if (k === 'machine') { const s = G.world.spot(this.x, this.z, 2.6 * size, 8) || G.world.spot(this.x, this.z, 1.4 * size, 6); if (!s) return false; this.snap(s.x, s.z, { show: true, reach: 2.2 }); this.cool = 5; return true; }
      if (this.iAge > 0.6) this.set('search'); return false;
    },
    /** which way it can go over: the way it wants, or the nearest to it that does not come down on rock, a house or a hillside. null = none */
    over(x, z, yaw, high = 1) { const gy = land.height(x, z), far = 7.2 * Math.sqrt(size) * 2 * Math.sqrt(40 * 5.4 * size * high) / 20; for (const o of [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1, 1.6, -1.6, 2.2, -2.2, 3.14]) { const s = Math.sin(yaw + o), c = Math.cos(yaw + o), ex = x + s * far, ez = z + c * far; if (Math.abs(land.height(ex, ez) - gy) < 1.6 && land.height(x + s * far * 0.5, z + c * far * 0.5) - gy < 2.2 && G.world.clear(ex, ez, 1.5 * size) && this.open_(x, z, s, c, far, gy, 5.4 * size * high)) return yaw + o; } return null; },
    /** and nothing tall standing in the way of it, all along the arc: a pillar, an arch, a roof, a telegraph post */
    open_(x, z, s, c, far, gy, h) { const W = G.world; for (let k = 0.08; k < 0.97; k += 0.08) { const px = x + s * far * k, pz = z + c * far * k, low = gy + 4 * h * k * (1 - k) - 1.5 * size, r = 1.35 * size; for (const q of W.stones) if (q.top > low && Math.hypot(px - q.x, pz - q.z) < q.R + r && W.stoneAt(px, pz, r) === q) return false; if (low < gy + 4.5 && G.build.houseAt(px, pz, r)) return false; for (const q of W.posts) if (Math.hypot(px - q.x, pz - q.z) < r + q.r * 0.5) return false; } return true; },
    /** the nearest sand to a spot, going from it toward the worm */
    edge(x, z) { const f = Math.atan2(this.x - x, this.z - z); for (let d = 1; d < 9; d += 0.5) { const ex = x + Math.sin(f) * d, ez = z + Math.cos(f) * d; if (land.rockAt(ex, ez) < 0.2 && !G.world.stoneAt(ex, ez) && !G.build.houseAt(ex, ez, 0.2)) { for (let e = 1.25; e < 2.4; e += 0.3) { const rx = ex + Math.sin(f) * e * size, rz = ez + Math.cos(f) * e * size; if (G.world.clear(rx, rz, 1.05 * size)) return { x: rx, z: rz, d: d + e * size }; } } } return null; },
    leap() { const P = G.player, gy = land.height(this.x, this.z); if (!P.alive) return false; const T = 0.86, dx = P.x - this.x, dz = P.z - this.z, dy = P.y + 1.0 - (gy - 1.2); this.begin({ type: 'leap', x: this.x, z: this.z, gy, tell: 0.45, vx: dx / T, vz: dz / T, vy: dy / T + 10 * T, y0: gy - 1.2 }); this.cool = 2.4 + Math.random() * 1.6; return true; },

    move(dt, tx, tz, want, turn, amp, gy) {
      tx = clamp(tx, bounds.x0, bounds.x1); tz = clamp(tz, bounds.z0, bounds.z1); let vx = tx - this.x, vz = tz - this.z; const L = Math.hypot(vx, vz) || 1; vx /= L; vz /= L;
      // it cannot go through rock: feel ahead and to both sides
      for (const [f, w] of [[0, 1.6], [0.7, 1.2], [-0.7, 1.2]]) { const g = this.yaw + f, ex = this.x + Math.sin(g) * 5.5 * size, ez = this.z + Math.cos(g) * 5.5 * size; if (land.rockAt(ex, ez) > 0.45 || G.world.stoneAt(ex, ez, 0.4)) { vx -= Math.sin(g) * w + (f === 0 ? Math.cos(g) * 0.9 * (index % 2 ? 1 : -1) : 0); vz -= Math.cos(g) * w - (f === 0 ? Math.sin(g) * 0.9 * (index % 2 ? 1 : -1) : 0); } }
      this.yaw += clamp(wrapAngle(Math.atan2(vx, vz) - this.yaw), -turn * dt, turn * dt); this.speed += (want * (this.stun > 0 ? 0.2 : 1) * (0.7 + 0.3 * this.fury) - this.speed) * Math.min(1, dt * 2.5);
      this.x += Math.sin(this.yaw) * this.speed * dt; this.z += Math.cos(this.yaw) * this.speed * dt; this.amp += (amp - this.amp) * Math.min(1, dt * 3);
      const sway = Math.sin(this.t * 5) * 0.12; this.depth += ((amp > 0.1 ? 1.62 + 0.5 * (0.6 - amp) : 4.5) * size - this.depth) * Math.min(1, dt * 1.6); tmp.set(this.x, land.height(this.x, this.z) - this.depth + sway * 0.4, this.z); dir.subVectors(tmp, H); if (dir.lengthSq() > 1e-6) dir.normalize(); goTo(tmp); this.open += (0 - this.open) * 0.1; this.above = false; if (mesh.visible && this.t > 0.3) { if (at(LEN * size * 0.9, a).y < land.height(a.x, a.z) - 0.6) this.hide(); }
      // what shows: the ground humps up over it, dust comes off the bow, and a ridge stays behind
      const y = gy; if (this.amp > 0.05) { this.furT -= dt; this.wakeT -= dt; if (this.furT <= 0 && this.speed > 1) { this.furT = 0.09; at(1.6 * size, a); land.furrow(a.x, a.z, 1.35 * size, 0.42 * this.amp * size); } if (this.wakeT <= 0 && this.speed > 2.2) { this.wakeT = this.speed > 7 ? 0.035 : 0.13; G.fx.wake(this.x, y + 0.3 * this.amp, this.z, Math.sin(this.yaw), Math.cos(this.yaw), clamp(this.speed / 10.5, 0, 1.2) * size); }
        // it lifts what lies over it
        if (this.speed > 6) physics.near(this.x, y, this.z, 2.2 * size, (T) => { if (T.kind === 'thing' && T.p.y - y < 1.3 && !T.held && T.mass < 200) T.push(rnd(0.5) * T.mass, (0.9 + Math.random()) * T.mass * 0.5, rnd(0.5) * T.mass); }); }
      const B = U.uBulge.value[index & 3]; B.set(this.x + Math.sin(this.yaw) * 0.6, this.z + Math.cos(this.yaw) * 0.6, 2.1 * size, this.amp * 1.1 * size);
    },

    perform(dt) {
      const A = this.act, B = U.uBulge.value[index & 3], P = G.player; A.t += dt; const t = A.t - A.tell, gyNow = (x, z) => land.height(x, z);
      if (t < 0) {                                   // the tell: it goes deep, and the ground swells and smokes over the place
        const k = A.t / A.tell; this.x = lerp(this.x, A.x, Math.min(1, dt * 7)); this.z = lerp(this.z, A.z, Math.min(1, dt * 7)); const s = A.d ? -1.6 * size : 0, dy = A.type === 'leap' ? -1.4 : -4.4 * size;
        tmp.set(A.x + (A.d ? A.d.x * s : 0), A.gy + dy, A.z + (A.d ? A.d.z * s : 0)); tmp.lerpVectors(H, tmp, Math.min(1, dt * (5 + 9 * k))); dir.subVectors(tmp, H); if (dir.lengthSq() > 1e-6) dir.normalize(); goTo(tmp);
        B.set(A.x, A.z, 2.5 * size, (0.25 + 1.0 * k * k) * size); if (A.type !== 'ram') { G.fx.column(A.x, A.gy, A.z, dt, k * size); if (Math.random() < dt * 22) G.fx.dust(A.x + rnd(2 * size), A.gy, A.z + rnd(2 * size), 1, 1.2 * size); } G.shake(0.12 * k * size, A.x, A.z, true); return;
      }
      if (!A.live) { A.live = true; mesh.visible = head.visible = true; A.y0 = H.y; A.p0 = H.clone(); this.above = true; }
      const wasUnder = H.y < gyNow(H.x, H.z); let done = false;
      if (A.type === 'breach') {
        tmp.set(H.x + A.d.x * A.vh * dt, 0, H.z + A.d.z * A.vh * dt); A.vy -= 20 * dt; tmp.y = H.y + A.vy * dt; dir.set(A.d.x * A.vh, A.vy, A.d.z * A.vh).normalize(); goTo(tmp); this.open = clamp(A.vy > 0 ? 1.15 : 1.15 + A.vy * 0.16, 0.05, 1.15);
        if (this.dying && A.vy < 1) { this.goLimp(); return; } if (A.vy < 0 && H.y < gyNow(H.x, H.z) - 5 * size) done = true;
      } else if (A.type === 'leap') {
        A.vy -= 20 * dt; tmp.set(H.x + A.vx * dt, H.y + A.vy * dt, H.z + A.vz * dt); dir.set(A.vx, A.vy, A.vz).normalize(); goTo(tmp); this.open = 0.9; if (!A.hit && P.alive && H.distanceTo(a.set(P.x, P.y + 0.9, P.z)) < 1.25) { A.hit = true; P.hurt(22, A.vx * 0.5, 4, A.vz * 0.5, 'pup'); A.vx *= -0.3; A.vz *= -0.3; A.vy = 4; }
        const f = G.world.floor(H.x, H.y + 0.5, H.z); if (A.vy < 0 && f && f.solid && H.y < f.y + 0.4) { if (A.vy < -3) { G.sfx.thud(G.earAt(H.x, H.z), 0.8, 'hide'); G.fx.dust(H.x, f.y, H.z, 5, 1); } A.vy = 3.5 + Math.random() * 2.5; A.vx = rnd(3.5); A.vz = rnd(3.5); A.flop = (A.flop || 0) + 1; H.y = f.y + 0.42; } if (A.vy < 0 && H.y < gyNow(H.x, H.z) - 1.6) done = true;
      } else if (A.type === 'snap' || A.type === 'ram') {
        const top = A.type === 'ram' ? A.y - 0.2 : A.gy + A.reach, up = 0.20, hold = A.type === 'ram' ? 0.12 : 0.20;
        if (t < up) { const k = t / up, e = 1 - (1 - k) * (1 - k); tmp.set(A.x + Math.sin(A.t * 30) * 0.05, lerp(A.y0, top, e), A.z); dir.lerp(UP, 0.3).normalize(); goTo(tmp); this.open = 1.15 * Math.sin(k * 2.2); }
        else if (t < up + hold) { this.open = Math.max(0.04, 1.0 - (t - up) / hold * 1.6); if (!A.bang) { A.bang = true; if (A.type === 'ram') { G.build.strike(A.x, A.y, A.z, A.r * size, A.k); G.sfx.crash(G.earAt(A.x, A.z), 1); G.shake(0.8, A.x, A.z); G.fx.splinters(A.x, A.y, A.z, 2, 0, 6, 0); G.vibe(A.x, A.z, 0, 'crash'); if (P.alive && Math.hypot(P.x - A.x, P.z - A.z) < 2.6 && Math.abs(P.y - A.y) < 1.4) P.hurt(34, rnd(3), 7, rnd(3), 'ram'); } else this.bite(A, 1.9 * size); } }
        else { back(dt * (6 + 14 * (t - up - hold))); this.open = Math.max(0.03, this.open - dt * 3); A.away = (A.away || 0) + dt; if (H.y < A.gy - 3 * size || A.away > 1.1) done = true; }
      } else if (A.type === 'rear') {
        const rise = 0.75, h0 = A.gy + (4.6 * size), T0 = A.target;
        if (t < rise) { const k = t / rise, e = 1 - (1 - k) ** 2; const lx = (T0.x - A.x), lz = (T0.z - A.z), l = Math.hypot(lx, lz) || 1; tmp.set(A.x - lx / l * 0.7 * e, lerp(A.y0, h0, e), A.z - lz / l * 0.7 * e); dir.subVectors(tmp, H).normalize(); goTo(tmp); this.open = 0.5 * k; }
        else if (t < rise + A.hold) { const k = (t - rise) / A.hold; tmp.copy(H); tmp.x += Math.sin(A.t * 9) * 0.012; tmp.y += Math.cos(A.t * 7) * 0.010; const fx_ = a.set(T0.x - H.x, T0.y + 0.6 - H.y, T0.z - H.z).normalize(); dir.lerp(fx_, dt * 7).normalize(); goTo(tmp); this.open = 0.5 + 0.7 * k; if (!A.roar) { A.roar = true; G.sfx.roar(G.earAt(H.x, H.z), size); } if (k > 0.55 && !A.to) { // the jaws shut round the spot; the head behind them stops a head's thickness above what he stands on
            A.from = H.clone(); let hx = T0.x - H.x, hz = T0.z - H.z, hd = Math.hypot(hx, hz) || 1; const most = 7.4 * size, go = Math.min(hd, most); hx /= hd; hz /= hd; A.spot = new THREE.Vector3(H.x + hx * go, T0.y + 0.35, H.z + hz * go); A.to = new THREE.Vector3(A.spot.x - hx * 1.75 * size, T0.y + 1.18 * size, A.spot.z - hz * 1.75 * size); A.d0 = dir.clone(); A.d1 = A.spot.clone().sub(A.to).normalize(); } }
        else if (t < rise + A.hold + 0.20) { const k = (t - rise - A.hold) / 0.20; tmp.lerpVectors(A.from, A.to, k * k); tmp.y += Math.sin(k * Math.PI) * 0.5; dir.lerpVectors(A.d0, A.d1, k).normalize(); goTo(tmp); this.open = 1.2 - 0.45 * k; }
        else if (t < rise + A.hold + 0.55) { this.open = Math.max(0.03, this.open - dt * 7); if (!A.bang) { A.bang = true; this.bite(A, 1.55 * size); G.shake(0.7, H.x, H.z); G.sfx.thud(G.earAt(H.x, H.z), 1.3, 'rock'); G.fx.dust(A.spot.x, A.spot.y, A.spot.z, 12, 2.2); G.fx.chip(A.spot.x, A.spot.y, A.spot.z, 0, 1, 0, 'rock'); } }
        else { A.away = (A.away || 0) + dt; back(dt * (5 + 9 * A.away)); if (H.y < A.gy - 3 * size || A.away > 1.4) done = true; }
      }
      else if (A.type === 'plunge') {
        this.dying = true; this.open = 1.1; if (!A.burst) { tmp.set(H.x * 0.98, A.gy - 3.4 * size + 0.25 * Math.sin(A.t * 9), H.z + A.v * dt); dir.set(0, 0, 1); goTo(tmp); if (Math.random() < dt * 60) G.fx.wake(H.x, gyNow(H.x, H.z - 3), H.z - 3, 0, 1, 1.6); G.shake(0.5, H.x, H.z, true); if (H.z > A.edge) { A.burst = true; A.vy = 4.5; { let f = H.z - 7; while (f < H.z + 9 && land.height(H.x, f) > H.y) f += 0.1; G.world.holed(H.x, H.y, f, 1.42 * size); } G.sfx.breach(0, size); G.sfx.die(0, size); G.sfx.boom(0, 1); G.shake(1.1); for (let i = 0; i < 90; i++) { const a = Math.random() * 6.28, s = 3 + Math.random() * 10; G.fx.lump(H.x + Math.cos(a) * 2.2, H.y + Math.sin(a) * 2.2, H.z, Math.cos(a) * s, Math.sin(a) * s + 3, 6 + Math.random() * 14, 0.15 + Math.random() * 0.6); } G.fx.burst(H.x, H.y, H.z, 3.4); G.fx.breach(H.x, H.y, H.z, 0, 1, 1.4); } }
        else { A.vy -= 11 * dt; A.v *= 1 - dt * 0.1; tmp.set(H.x + Math.sin(A.t * 3) * dt, H.y + A.vy * dt, H.z + A.v * dt); dir.set(0, A.vy, A.v).normalize(); goTo(tmp); if (Math.random() < dt * 50) G.fx.shed(H.x, H.y, H.z); } }
      else if (A.type === 'chase') {
        const K = A.cart, o = A.o || (A.o = {}); if (this.hp < (A.hp0 ?? (A.hp0 = this.hp)) - 0.5) { A.hp0 = this.hp; A.hits++; A.gap = 12; A.quit = A.hits >= 2; }
        A.gap = A.quit ? A.gap + dt * clamp(K.v - 2.2, 1, 9) : A.gap - dt * (A.gap > 6 ? 3.4 : 1.7); K.track.at(Math.max(0, K.s - A.gap), o); const g = gyNow(o.x, o.z), side = Math.sin(A.t * 1.3 + index) * 1.6 * Math.min(1, A.gap / 7), wave = Math.sin(A.t * 4.2), y = g + (A.quit ? -A.t * 0 - 3 * Math.min(1, (A.gap - 4) / 8) : 0.75 + 0.75 * wave - Math.max(0, A.gap - 8) * 0.35) * size; tmp.set(o.x + Math.cos(o.yaw) * side, y, o.z - Math.sin(o.yaw) * side); tmp.lerpVectors(H, tmp, Math.min(1, dt * 9)); goTo(tmp); tmp2.subVectors(H, at(1.4 * size, tmp3)); if (tmp2.lengthSq() > 1e-5) dir.lerp(tmp2.normalize(), 0.35).normalize(); this.open = A.quit ? 0.2 : 0.45 + 0.65 * Math.min(1, Math.max(0, (9 - A.gap) / 5)); if (!A.roar && A.gap < 7.5) { A.roar = true; G.sfx.roar(G.earAt(H.x, H.z), size); }
        if (A.gap <= A.close && !A.quit) { A.quit = true; this.open = 0.05; K.hop(); K.v *= 0.72; G.sfx.crash(G.earAt(H.x, H.z), 0.9); G.shake(0.9, H.x, H.z); if (P.ride === K) P.hurt(42, 0, 0, 0, 'worm'); G.fx.splinters(H.x, H.y, H.z, 1.4, 0, 4, 0); } if (A.quit && A.gap > 13) done = true;
        if (Math.random() < dt * 40) G.fx.wake(H.x, g, H.z, dir.x, dir.z, 1.1 * size); land.furrow(H.x, H.z, 1.2 * size, 0.2 * size);
      }
      if (this.act !== A) return;
      this.x = H.x; this.z = H.z; const g = gyNow(H.x, H.z), under = H.y < g;
      if (wasUnder && !under && !A.out && A.type === 'chase') { A.out = true; G.fx.burst(H.x, g, H.z, 1.2); G.sfx.breach(G.earAt(H.x, H.z), 0.7); } else if (wasUnder && !under && !A.out && A.type !== 'plunge') { A.out = true; G.fx.breach(H.x, g, H.z, A.d ? A.d.x : 0, A.d ? A.d.z : 0, (A.type === 'ram' ? 0.5 : 1) * size); G.sfx.breach(G.earAt(H.x, H.z), size); land.crater(H.x, H.z, 2.0 * size, 0.85 * size); G.shake(0.95 * size, H.x, H.z); G.punch(H.x, H.z, size); this.kickUp(H.x, g, H.z, A); if (A.type === 'breach') this.bite(A, 2.0 * size, true); }
      if (A.type === 'breach' && A.vy > 0 && A.out && !A.bit && H.y < g + 3.6 * size) this.bite(A, 1.7 * size, true);
      if (!wasUnder && under && A.type !== 'snap' && A.type !== 'ram' && A.type !== 'rear' && A.type !== 'chase' && A.type !== 'plunge') { G.fx.breach(H.x, g, H.z, dir.x, dir.z, 0.6 * size); G.sfx.thud(G.earAt(H.x, H.z), 1.4 * size, 'sand'); land.crater(H.x, H.z, 1.8 * size, 0.6 * size); G.shake(0.4 * size, H.x, H.z); }
      B.w *= 0.86; for (let i = 0; i < NB - 1; i += 1) { const p = S1[i], h = gyNow(p.x, p.z); if (p.y > h - 0.4 && p.y < h + 1.2 && Math.random() < dt * 16) G.fx.dust(p.x + rnd(size), h, p.z + rnd(size), 2, 1.5 * size, 1.4); else if (p.y > h + 1.2 && Math.random() < dt * 5) G.fx.shed(p.x, p.y - 0.8 * size, p.z); }
      if (done) this.finish();
    },
    finish() { const A = this.act; this.act = null; this.t = 0; this.x = H.x; this.z = H.z; this.yaw = Math.abs(dir.x) + Math.abs(dir.z) > 0.2 && A.type === 'breach' ? Math.atan2(dir.x, dir.z) : this.yaw; this.speed = 5; this.depth = land.height(H.x, H.z) - H.y; this.state = A.bit ? 'search' : this.alert > 0.6 ? 'hunt' : 'search'; if (A.bit) { this.lose(); this.deaf = 2; } if (A.then) A.then(this); if (this.onDone) this.onDone(this, A); },
    /** throw about whatever is standing where it comes up */
    kickUp(x, y, z, A) { physics.near(x, y, z, 5.2 * size, (T, d, dx, dy, dz) => { if (T.kind === 'worm' || T.held || T.swallowed) return; const f = (1 - d / (5.2 * size)) * 9 * size, m = Math.min(T.mass, 260); T.push(dx / (d + 0.4) * f * m * 0.7, (0.5 + Math.random() * 0.6) * f * m, dz / (d + 0.4) * f * m * 0.7); if (T.def && T.def.boom && f > 6) G.things.hit(T, 5, 'worm'); }); const P = G.player, d = Math.hypot(P.x - x, P.z - z); if (P.alive && d < 5 * size && P.y - y < 2.2 && d > 1.9 * size) P.knock((P.x - x) / d * 6.5, 6.5, (P.z - z) / d * 6.5, 18); },
    /** close the jaws: the player, or the nearest thing */
    bite(A, r, soft = false) {
      if (A.show || A.bit) return; const P = G.player, c = A.spot || H; if (P.alive && Math.hypot(P.x - c.x, (P.y + 0.7 - Math.max(c.y, P.y)) * 0.8, P.z - c.z) < r * (A.type === 'rear' ? 1 : 1.02) && (A.type === 'rear' || P.y < A.gy + 1.9 * size)) { A.bit = 'player'; P.taken(this); if (!P.alive) return; }
      let best = null, bd = r * 1.25; physics.near(c.x, c.y + 0.5, c.z, r * 1.4, (T, d) => { if (T.kind !== 'thing' || T.held || T.swallowed || T.r > 1.05 || T.mass > 420) return; const w = d - (T.lit ? 1 : 0) - (T.tied ? 0.8 : 0); if (w < bd) { bd = w; best = T; } });
      if (best) { A.bit = 'thing'; this.gulp(best); }
    },
    gulp(T) { T.swallowed = this; T.group(GROUPS.GHOST); T.body.setBodyType(RAPIER.RigidBodyType.KinematicPositionBased, true); if (T.obj && T.obj.hide && !T.tied) T.obj.hide(); T.held = true; G.sfx.gulp(G.earAt(H.x, H.z)); this.carry = { T, t: 0 }; this.digest(T); },
    solid() {
      for (const B of balls) { spineAt(B.s, a); B.body.setNextKinematicTranslation(a); } for (const B of mids) { spineAt(B.s, a); if (B.s < 0 && !this.above) a.y = -40; B.body.setNextKinematicTranslation(a); }
      if (this.carry) { const c0 = this.carry; c0.t += 1 / 60; const T = c0.T; if (T.gone) this.carry = null; else { at(2.6 * size, a); T.body.setNextKinematicTranslation(a); if (c0.t > (T.tied ? 9 : 1.2) || T.letGo) { if (T.tied && T.tied.list) for (const q of [...T.tied.list]) q.cut(); T.remove(); this.carry = null; } } }
    },
    lie(dt) {
      // limp: the mesh follows the balls. Twenty metres of meat does not fly, whatever it was tangled up with when it died
      if (this.t < 6) for (const B of balls) { const v = B.body.linvel(), m = Math.hypot(v.x, v.y, v.z), k = Math.min(1, 9 / (m + 1e-6)); if (k < 1 || v.y > 4.5) B.body.setLinvel({ x: v.x * k, y: Math.min(v.y * k, 4.5), z: v.z * k }, true); }
      const pts = balls.map((B) => { const p = B.body.translation(); return tmp2.clone().set(p.x, p.y, p.z); }); if (this.t > 10) for (const B of balls) if (!B.froze) { B.froze = true; B.body.setLinearDamping(6); B.body.setAngularDamping(6); }
      const L = LEN * size / (NB - 1); for (let i = 0; i < NB; i++) { const s = i * L, f = (s - balls[0].s) / (2.15 * size); if (f <= 0) S1[i].copy(pts[0]).addScaledVector(tmp.subVectors(pts[0], pts[1]).normalize(), -f * 2.15 * size); else if (f >= BALLS - 1) S1[i].copy(pts[BALLS - 1]).addScaledVector(tmp.subVectors(pts[BALLS - 1], pts[BALLS - 2]).normalize(), (f - BALLS + 1) * 2.15 * size).y -= (f - BALLS + 1) * 0.6; else { const k = Math.floor(f); S1[i].copy(pts[k]).lerp(pts[k + 1], f - k); } }
      dir.subVectors(S1[0], S1[1]).normalize(); H.copy(S1[0]); this.x = H.x; this.z = H.z; this.open += (0.55 - this.open) * dt * 2; U.uBulge.value[index & 3].w = 0; if (this.t > 1.2 && !this.down) { this.down = true; const g = land.height(H.x, H.z); G.fx.ring(H.x, g, H.z, 1.6 * size, 0.4); G.sfx.thud(G.earAt(H.x, H.z), 1.8, 'sand'); G.shake(0.6, H.x, H.z); } if (this.t > 3 && !this.done) { this.done = true; if (G.onDead) G.onDead(this); }
    },

    /** the picture, a of the way between two steps */
    draw(a_) {
      if (!mesh.visible) return; for (let i = 0; i < NB; i++) { tmp.lerpVectors(S0[i], S1[i], a_); spine[i].set(tmp.x, tmp.y, tmp.z, 0); }
      // carry one idea of "up" down the length of it so it never twists
      const u = tmp2.set(0, 1, 0); for (let i = 0; i < NB; i++) { const j = Math.min(i + 1, NB - 1), k = Math.max(i - 1, 0); tmp.set(spine[k].x - spine[j].x, spine[k].y - spine[j].y, spine[k].z - spine[j].z).normalize(); if (i === 0) { if (Math.abs(tmp.y) > 0.92) u.set(-Math.sin(this.yaw), 0.15, -Math.cos(this.yaw)); } u.addScaledVector(tmp, -u.dot(tmp)); if (u.lengthSq() < 1e-4) u.set(0, 0, 1); u.normalize(); ups[i].copy(u); }
      b.copy(dir).normalize(); c.copy(ups[0]).addScaledVector(b, -ups[0].dot(b)).normalize(); a.crossVectors(c, b); mB.makeBasis(a, b, c.negate()); head.quaternion.setFromRotationMatrix(mB); head.position.set(spine[0].x, spine[0].y, spine[0].z).addScaledVector(b, 0.35 * size);
      for (const j of jaws) j.quaternion.setFromAxisAngle(j.userData.axis, this.open + 0.03 * Math.sin(own.uBreath.value * 1.7));
    },
    dispose() { for (const j of this.limp || []) physics.unjoint(j); for (const B of [...balls, ...mids]) { physics.owner.delete(B.col.handle); physics.world.removeRigidBody(B.body); } scene.remove(mesh, head); mat.dispose(); depth.dispose(); U.uBulge.value[index & 3].set(0, 0, 1, 0); },
  };
  const mB = new THREE.Matrix4(); for (const B of [...balls, ...mids]) physics.owner.get(B.col.handle).worm = W;
  return W.place(W.x, W.z);
}
