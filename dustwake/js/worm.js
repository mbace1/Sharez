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
//
// What you see of one that is under the sand is wakelook.js. Here is when: it can be
// seen coming (pass: it runs level with him before it cuts in; cross: on patrol it
// goes by in front), and before it strikes everything holds its breath (hush).

import { oldBody, oldHead, F_OLD, F_OLDHEAD, F_RIM } from './oldmother.js';
import * as THREE from 'three';
import { maw } from './maw.js';
import { mergeGeometries } from '../vendor/three/examples/jsm/utils/BufferGeometryUtils.js';
import { dress, U } from './materials.js';
import { RAPIER, GROUPS } from './physics.js';
import { clamp, lerp, smooth, rnd, wrapAngle } from './util.js';
import { trail, letGo, tell } from './wakelook.js';

/** how big they are, by chapter: about as thick as a truck to begin with, and Old Mother is a hill. The body, the ridge,
 *  the hole, what flies and how far it hears all follow from this. A chapter that is not here says its own */
export const SIZES = { title: 0.95, breakdown: 1.0, mainstreet: 1.25, pumpline: 1.5, boneyard: 1.8, mast: 1.95, quarry: 2.1, mother: 3.4 };
const G0 = 20, ease = (v) => G0 * (1 - 0.45 * Math.exp(-v * v / 26));      // it hangs a little at the top
const arcs = new Map(); /** the way over: how fast it must leave, how high it gets and how far it goes */
function arc(size, high) { const key = size.toFixed(2) + high; if (arcs.has(key)) return arcs.get(key); const v = Math.sqrt(2 * G0 * (4 * size + 5.3 * size * high)), vh = 7.2 * Math.sqrt(size); let y = -4.4 * size, vy = v, x = 0, up = 0, x0 = null; for (let i = 0; i < 900; i++) { vy -= ease(vy) / 60; y += vy / 60; x += vh / 60; up = Math.max(up, y); if (y > 0 && x0 === null) x0 = x; if (vy < 0 && y < 0) break; } const o = { v, vh, up, far: x - (x0 || 0) }; arcs.set(key, o); return o; }
const NB = 26, LEN = 24, STEP = 0.25, NT = 600, BALLS = 10, TELL = 0.85; // NT × STEP is how far back a worm remembers where it has been: more than her length and all of the way up and down again
/** where its plates are, down its back from the head: three that come off */
export const PLATES = [2.4, 6.4, 10.4];
const V = () => new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);

const PARS = /* glsl */`uniform vec4 uSp[${NB}]; uniform vec3 uSu[${NB}]; uniform float uSize, uBreath; uniform vec2 uLump; uniform vec3 uBare;
  // a ring of its back with the plate gone: smooth, and a hand lower than the rest of it
  float bareAt(float y) { vec3 d = abs(vec3(-y) - vec3(${PLATES.map((v) => v.toFixed(1)).join(', ')})); return max(max(uBare.x * smoothstep(1.35, 1.05, d.x), uBare.y * smoothstep(1.35, 1.05, d.y)), uBare.z * smoothstep(1.35, 1.05, d.z)); }
  void wormAt(float y, out vec3 P, out vec3 H, out vec3 D, out vec3 X) { float f = clamp(-y * ${((NB - 1) / LEN).toFixed(5)}, 0.0, ${(NB - 1.001).toFixed(3)}); int i = int(f); float t = f - float(i); int a = max(i - 1, 0), c = min(i + 1, ${NB - 1}), d = min(i + 2, ${NB - 1});
    vec3 p0 = uSp[a].xyz, p1 = uSp[i].xyz, p2 = uSp[c].xyz, p3 = uSp[d].xyz; vec3 m1 = (p2 - p0) * 0.5, m2 = (p3 - p1) * 0.5; float t2 = t * t, t3 = t2 * t;
    P = (2.0 * t3 - 3.0 * t2 + 1.0) * p1 + (t3 - 2.0 * t2 + t) * m1 + (3.0 * t2 - 2.0 * t3) * p2 + (t3 - t2) * m2; vec3 T = (6.0 * t2 - 6.0 * t) * (p1 - p2) + (3.0 * t2 - 4.0 * t + 1.0) * m1 + (3.0 * t2 - 2.0 * t) * m2;
    H = -normalize(T + vec3(0.0, 1e-5, 0.0)); D = mix(uSu[i], uSu[c], t); D = normalize(D - H * dot(D, H)); X = cross(D, H); P += H * max(y, 0.0) * uSize; }
`;
const V_POS = /* glsl */`{ vec3 P, H, D, X; wormAt(position.y, P, H, D, X); float br = 1.0 + 0.045 * sin(position.y * 1.3 + uBreath) + uLump.y * exp(-pow((position.y + uLump.x) / 1.15, 2.0)); br *= mix(1.0, min(1.0, 0.94 / max(0.01, length(position.xz))), bareAt(position.y)); transformed = P + (X * position.x - D * position.z) * uSize * br; }`;
const V_NRM = /* glsl */`{ vec3 P, H, D, X; wormAt(position.y, P, H, D, X); objectNormal = normalize(X * normal.x + H * normal.y - D * normal.z); }`;

// the picture of the hide: sand still running off it, a glow between the rings when something is burning inside, and where it came in half
const F_PARS = 'uniform float uSheet, uCut, uRun; uniform vec2 uBurn; uniform vec4 uHead; uniform vec3 uLook, uBare;', F_CUT = /* glsl */`if (uCut > 0.0 && abs(-vO.y - uCut) < 1.22 + 0.16 * sin(atan(vO.x, vO.z) * 5.0) + 0.07 * sin(atan(vO.x, vO.z) * 13.0)) discard;`;
/** when it bends hard the neck would come up through the throat: what is inside the funnel is not there */
const F_THROAT = /* glsl */`{ vec3 q = (vW - uHead.xyz) / uHead.w; float t = dot(q, uLook), r = length(q - uLook * t); if (r < 1.06 && t < 2.5 && t > 0.22 - 1.42 * (1.06 - r)) discard; }`;
const F_SAND = /* glsl */`{ float an_ = atan(vO.x, -vO.z), top = vWN.y; float a = texture2D(tGrain, vec2(an_ * 0.055, vO.y * 0.0045 + 0.2)).r, b = texture2D(tGrain, vec2(an_ * 0.13 + 0.3, vO.y * 0.010 + uRun * 0.011)).g, k = uSheet * smoothstep(0.30, 0.62, top * 0.42 + 0.45 * a + 0.28 * b + 0.30 * uSheet - 0.12);
    dwSand = max(dwSand, k); diffuseColor.rgb = mix(diffuseColor.rgb, mix(uSandB, uSandA, 0.35 + 0.6 * b) * (0.85 + 0.3 * a), k); }`;
const F_BURN = /* glsl */`{ float d = -vO.y - uBurn.x, gap = 0.12 + 0.88 * smoothstep(0.62, 0.94, fract(-vO.y + 0.05)); totalEmissiveRadiance += vec3(5.0, 1.35, 0.22) * uBurn.y * exp(-d * d / 2.6) * gap; }`;
// under a plate: wet, red, lit from inside, and its edge torn
const F_BARE = /* glsl */`{ float an_ = atan(vO.x, vO.z), rag = 0.09 * sin(an_ * 5.0) + 0.06 * sin(an_ * 13.0 + 1.0); vec3 d = abs(vec3(-vO.y) - vec3(${PLATES.map((v) => v.toFixed(1)).join(', ')})) + rag; float k = max(max(uBare.x * smoothstep(1.24, 1.12, d.x), uBare.y * smoothstep(1.24, 1.12, d.y)), uBare.z * smoothstep(1.24, 1.12, d.z)), m = texture2D(tGrain, vec2(an_ * 0.32, vO.y * 0.022 + 0.4)).g * 0.65 + texture2D(tGrain, vec2(an_ * 0.05 + 0.2, vO.y * 0.03)).r * 0.35, v = smoothstep(0.34, 0.68, m) * (0.72 + 0.28 * sin(vO.y * 9.0 + 0.6 * sin(an_ * 4.0)));
    dwSand *= 1.0 - k; diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.085, 0.006, 0.005), vec3(0.36, 0.042, 0.020), v), k); dwBare = k * (0.25 + 0.75 * v); }`;
const patch = (sh, sand, old) => { sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + F_PARS + (sand ? '' : ' varying vec3 vO;')).replace('void main() {', 'void main() { ' + F_CUT + (sand ? F_THROAT : '')); if (sand) sh.fragmentShader = sh.fragmentShader.replace('#include <roughnessmap_fragment>', (old ? F_OLD + '\n' : '') + F_SAND + '\n float dwBare = 0.0; ' + F_BARE + '\n#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.28, min(1.0, dwBare * 1.4));').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(0.42, 0.045, 0.012) * dwBare * (0.6 + 0.4 * sin(uRun * 5.0)); ' + F_BURN + (old ? F_RIM : '')); };

/** the neck and its collar come with lids on. There is a throat there now (maw.js) */
function unlid(g) { if (g.index) g = g.toNonIndexed(); const p = g.attributes.position, keep = []; for (let i = 0; i < p.count; i += 3) { let lid = false; for (let k = i; k < i + 3; k++) if (p.getY(k) > -2 && Math.hypot(p.getX(k), p.getZ(k)) < 0.2) lid = true; if (!lid) keep.push(i, i + 1, i + 2); } const o = new THREE.BufferGeometry(); for (const n of Object.keys(g.attributes)) { const a = g.attributes[n], z = a.itemSize, d = new Float32Array(keep.length * z); keep.forEach((v, i) => { for (let c = 0; c < z; c++) d[i * z + c] = a.getComponent(v, c); }); o.setAttribute(n, new THREE.BufferAttribute(d, z)); } return o; }
let bodyGeo = null, oldGeo = null;
function bodyGeometry(models, old) {
  if (old) return oldGeo || (oldGeo = mergeGeometries([bodyGeometry(models), ...oldBody()])); if (bodyGeo) return bodyGeo; const gs = [];
  for (const n of ['hide', 'plates', 'setae']) { const s = models.get('dredger', n), g = s.geometry.clone(), c = s.material.color, vc = g.attributes.color, p = g.attributes.position, col = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { col[i * 3] = c.r * (vc ? vc.getX(i) : 1); col[i * 3 + 1] = c.g * (vc ? vc.getY(i) : 1); col[i * 3 + 2] = c.b * (vc ? vc.getZ(i) : 1); } for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal') g.deleteAttribute(a); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); let flat = g.index ? g.toNonIndexed() : g; if (n === 'hide') flat = unlid(flat); gs.push(flat); }
  return (bodyGeo = mergeGeometries(gs));
}

// the raw end, when one has come in half: a rag of meat with the rings of it showing
let stumpG = null, stumpM = null; const stumpMat = () => stumpM || (stumpM = dress(new THREE.MeshStandardMaterial({ color: 0x8a2410, emissive: 0x3a0c02, roughness: 0.38 }), { kind: 'cloth', foot: 0.25, dust: 0 }));
const stumpGeo = () => { if (stumpG) return stumpG; stumpG = new THREE.SphereGeometry(1, 18, 9); const p = stumpG.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z), r = Math.hypot(x, z), k = 1.12 + 0.07 * Math.sin(a * 5); p.setXYZ(i, x * k, y * 0.30 + (y > 0 ? 0.16 * Math.cos(r * 13) + 0.13 * Math.sin(a * 7 + r * 5) * r : 0), z * k); } stumpG.computeVertexNormals(); return stumpG; };
/** his hat, on its way back up. It lies there until the next one */
let hatM = null; function hat(scene, land, G, x, y, z) {
  if (!hatM) { const g = mergeGeometries([new THREE.CylinderGeometry(0.21, 0.23, 0.025, 14), new THREE.CylinderGeometry(0.095, 0.125, 0.15, 12).translate(0, 0.08, 0), new THREE.CylinderGeometry(0.128, 0.130, 0.032, 12).translate(0, 0.030, 0)]); hatM = new THREE.Mesh(g, dress(new THREE.MeshStandardMaterial({ color: 0x4a3018, roughness: 0.9 }), { kind: 'cloth', foot: 0.04, dust: 0.3 })); hatM.castShadow = true; }
  scene.add(hatM); const C = G.camera.position, d = Math.hypot(C.x - x, C.z - z) || 1, vx = (C.x - x) / d * 1.6, vz = (C.z - z) / d * 1.6; hatM.position.set(x, y + 0.6, z); let vy = 9.5, t = 0; const m = hatM, step = () => { t += 1 / 60; vy = Math.max(vy - 14 / 60, -2.6); m.position.x += vx / 60; m.position.z += vz / 60; m.position.y += vy / 60; const g = land.height(m.position.x, m.position.z) + 0.03; m.rotation.set(Math.sin(t * 5) * 0.5, t * 9, Math.cos(t * 4) * 0.4); if (m.position.y < g && vy < 0) { m.position.y = g; m.rotation.set(0.10, m.rotation.y, 0.06); G.fx.dust(m.position.x, g, m.position.z, 3, 0.5); return; } if (t < 6) G.fx.later(0.001, step); }; step();
}

export function createWorm({ G, scene, models, physics, land, index = 0, size: asked = 0.95, kind = 'dredger', home = {}, hp = 6 }) {
  // rule is what the fair distances are measured with: it grows slower than the body does, and a blow from above not at all
  const size = kind === 'pup' ? asked : SIZES[kind === 'mother' ? 'mother' : G.level.id] ?? asked, rule = asked * (size / asked) ** 0.4;
  const spine = Array.from({ length: NB }, () => new THREE.Vector4()), ups = Array.from({ length: NB }, () => new THREE.Vector3(0, 1, 0)), S0 = Array.from({ length: NB }, V), S1 = Array.from({ length: NB }, V);
  const own = { uSp: { value: spine }, uSu: { value: ups }, uSize: { value: size }, uBreath: { value: 0 }, uLump: { value: new THREE.Vector2(0, 0) }, uBare: { value: new THREE.Vector3() }, uBurn: { value: new THREE.Vector2(0, 0) }, uSheet: { value: 1 }, uRun: { value: 0 }, uCut: { value: 0 }, uHead: { value: new THREE.Vector4(0, -99, 0, 1) }, uLook: { value: new THREE.Vector3(0, 1, 0) } };
  const old = kind === 'mother', mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 }); mat.userData.extra = own;
  dress(mat, { kind: 'hide', foot: 0.5, dust: 0.25, vertex: { normal: V_NRM, position: V_POS }, pars: PARS, key: old ? 'wormold' : 'worm' }); { const was = mat.onBeforeCompile; mat.onBeforeCompile = (sh) => { was(sh); patch(sh, true, old); }; }
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); depth.onBeforeCompile = (s) => { Object.assign(s.uniforms, own); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n varying vec3 vO;\n' + PARS).replace('#include <begin_vertex>', '#include <begin_vertex>\n vO = position;\n' + V_POS); patch(s, false); }; depth.customProgramCacheKey = () => 'wormdepth';
  const mesh = new THREE.Mesh(bodyGeometry(models, old), mat); mesh.customDepthMaterial = depth; mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; mesh.visible = false; scene.add(mesh);
  const head = new THREE.Group(), ring = models.get('dredger', 'collar'); if (!ring.geometry.userData.open) { ring.geometry = unlid(ring.geometry); ring.geometry.userData.open = true; } head.add(models.group('dredger', 'collar', 'tusks')); head.visible = false; head.scale.setScalar(size); scene.add(head);
  const mouth = maw(head, own, { old, rim: F_RIM }), jaws = mouth.jaws;
  let bare = null; if (old) { const m = dress(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, side: THREE.DoubleSide }), { kind: 'plain', foot: 0, dust: 0.35, key: 'oldhead' }), was = m.onBeforeCompile; m.onBeforeCompile = (sh) => { was(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <roughnessmap_fragment>', F_OLDHEAD + '\n#include <roughnessmap_fragment>').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + F_RIM); }; const off = oldHead(models, m, head, jaws); bare = () => { off(); m.dispose(); }; }

  // the hole it has made: points a quarter metre apart, newest first
  const tr = new Float32Array(NT * 3); let th = 0, acc = 0; const H = V(), dir = V(), tmp = V(), tmp2 = V(), tmp3 = V(), a = V(), b = V(), c = V(), c_ = V();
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
    ix: home.x || 0, iz: home.z || 0, iS: 0, iAge: 99, iKind: '', iSrc: null, wx: home.x || 0, wz: home.z || 0, act: null, cool: 2, rearCool: 0, belly: [], amp: 0, furT: 0, wakeT: 0, stun: 0, learned: !!home.learned, above: false, asleep: !!home.asleep, fury: 1, limp: null, rule,
    run: 0, ridge: 0, low: 1, lowT: 0, clock: Math.random() * 9, unseen: 8, passing: 0, passT: 0, cutIn: 0, crossing: null, lump: null, cut: 0, spitting: null, missed: 0,
    get dead() { return this.state === 'dead'; }, get hunting() { return this.state === 'hunt' || this.state === 'attack'; }, goTo, get onYou() { return this.hunting && (this.iKind === 'step' || this.iKind === 'land'); },
    mouth(o) { return o.copy(H).addScaledVector(dir, 1.9 * size); }, at,
    /** the same, and which way it points: y is out of the mouth */
    maw(o, q) { this.mouth(o); if (q) q.setFromUnitVectors(UP, dir); return o; }, hush: 0,

    place(x, z, yaw = this.yaw) { this.x = x; this.z = z; this.yaw = yaw; dir.set(Math.sin(yaw), 0, Math.cos(yaw)); const y = land.height(x, z) - 6; for (let k = NT - 1; k >= 0; k--) push(a.set(x - dir.x * k * STEP, y - 2, z - dir.z * k * STEP)); H.set(x, y, z); acc = 0; for (let i = 0; i < NB; i++) { at(i * LEN * size / (NB - 1), S1[i]); S0[i].copy(S1[i]); } this.state = 'patrol'; this.act = null; this.t = 0; this.alert = 0; this.iS = 0; this.amp = 0; this.depth = 5; this.run = 0; this.ridge = 0; this.passing = 0; this.crossing = null; this.unseen = 8; this.hush = 0; this.lump = null; own.uLump.value.set(0, 0); own.uBurn.value.set(0, 0); tell(index, 0, 0, 1, 0); this.hide(); return this; },
    hide() { mesh.visible = head.visible = false; },

    /** a tremor at (x, z) of strength s: a running step is 1, a stick of dynamite 6 */
    hear(x, z, s, kind, src) {
      if (this.dead || this.asleep || this.state === 'limp') return; const d = Math.hypot(x - this.x, z - this.z), p = s * clamp(1 - d / Math.min(300, (34 + 62 * s) * (1 + 0.10 * (size - asked))), 0, 1) * this.fury * (kind === 'step' && this.iKind === 'machine' && this.iAge < 1.7 ? 0.16 : 1); if (p <= 0.004) return;
      if ((this.state === 'flee' || this.deaf > 0) && kind !== 'blast') return;
      this.alert = Math.min(3, this.alert + p * 0.34); if (p >= this.iS * 0.8 || (src && src === this.iSrc)) { this.ix = x; this.iz = z; this.iS = Math.max(p, src === this.iSrc ? this.iS * 0.98 : 0); this.iAge = 0; this.iKind = kind; this.iSrc = src || null; }
    },
    lose() { this.iS = 0; this.alert = 0; this.iAge = 99; this.iSrc = null; this.iKind = ''; },

    // ── what it can do ──
    /** over the top: out of the sand at (x, z), through the air, back in */
    breach(x, z, { show = false, yaw = this.yaw, high = 1 } = {}) {
      const gy = land.height(x, z), o = arc(size, high); this.yaw = yaw; this.begin({ type: 'breach', x, z, gy, vy: o.v, vh: o.vh, far: o.far, top: o.up, show, d: new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)) });
    },
    /** straight up, jaws round whatever is there, and down again with it */
    snap(x, z, { reach = 2.4, tell = TELL * 0.8, show = false } = {}) { this.begin({ type: 'snap', x, z, gy: land.height(x, z), reach: reach * size, tell, show }); },
    /** up beside a rock or a roof, and down onto it */
    rear(sx, sz, target, { hold = 0.62 } = {}) { this.begin({ type: 'rear', x: sx, z: sz, gy: land.height(sx, sz), target, hold }); this.rearCool = 7; },
    /** up under a floor */
    ram(x, z, y, { k = 1.15 * (this.soft || 1), r = 2.9 } = {}) { this.begin({ type: 'ram', x, z, gy: land.height(x, z), y, k, r, tell: 0.75 }); },
    /** straight up out of the sand, as tall as she goes, to be heard */
    howl(x, z, target, { hold = 1.7, tell = 0.6 } = {}) { this.begin({ type: 'howl', x, z, gy: land.height(x, z), target, hold, tell, show: true }); },
    /** up under something, slowly for her, with it in her jaws: a look all round so everybody sees, two bites, and down with it */
    lift(x, z, target, { tell = 1.5, hold = 3.3, calm = false, far = 0.8 } = {}) { this.begin({ type: 'lift', far, x, z, gy: land.height(x, z), target, hold, tell, calm, bites: [1.75, 2.75], show: true }); },
    /** pop up, look about, and go again */
    peek(x, z, target, { hold = 0.8, tell = 0.12 } = {}) { this.begin({ type: 'peek', x, z, gy: land.height(x, z), target, hold, tell, show: true, quiet: true }); },
    /** run alongside a cart on the surface, mouth open, until it is shot off or gets a bite in */
    chase(cart, { gap = 10, close = 3 } = {}) { this.begin({ type: 'chase', x: this.x, z: this.z, gy: land.height(this.x, this.z), cart, gap, close, tell: 0.05, quiet: true, hits: 0 }); },
    /** flat out, straight, and out through the face of a cliff at z */
    plunge(z) { this.begin({ type: 'plunge', x: this.x, z: this.z, gy: land.height(this.x, this.z), edge: z, tell: 0.02, v: 17 }); },
    begin(o) { this.act = { t: 0, tell: TELL, bit: null, out: false, ...o }; this.state = 'attack'; this.t = 0; this.passing = 0; this.crossing = null; if (!o.quiet) G.sfx.swell(G.earAt(o.x, o.z), size); },

    // ── its plates. A bullet does next to nothing to a dredger with its back whole. Two in one plate crack it off, so does a
    //    blast, or a pair of hands (ride.js); and what is under there bleeds
    plates: kind === 'dredger' ? [2, 2, 2] : [0, 0, 0], get bare() { return kind === 'dredger' ? this.plates.filter((p) => p <= 0).length : 0; },
    /** the plate nearest a spot on it, or -1 when that is not its back */
    plateAt(x, y, z) { if (kind !== 'dredger') return -1; let s = -1, bd = 1e9; for (let i = 0; i < 28; i++) { at(i * 0.5 * size, a); const e = Math.hypot(a.x - x, a.y - y, a.z - z); if (e < bd) { bd = e; s = i * 0.5; } } if (s < 0.8 || s > 12.6 || bd > 2.4 * size) return -1; let k = 0; for (let i = 1; i < 3; i++) if (Math.abs(PLATES[i] - s) < Math.abs(PLATES[k] - s)) k = i; return k; },
    /** one blow at a plate: true when it comes off */
    crack(i, n = 1) { if (i < 0 || this.plates[i] <= 0 || this.dead) return false; this.plates[i] -= n; if (this.plates[i] > 0) return false; this.plates[i] = 0; const u = own.uBare.value; u.setComponent(i, 1); at(PLATES[i] * size, a); const x = a.x, y = a.y + 1.1 * size, z = a.z; for (let k = 0; k < 9; k++) { const t = Math.random() * 6.283, v = 2 + Math.random() * 5; G.fx.clod(x, y, z, Math.cos(t) * v, 5 + Math.random() * 7, Math.sin(t) * v, (0.09 + Math.random() * 0.17) * size, 0.24, 0.14, 0.075, 2.2, 0); } G.fx.gore(x, y, z, 0.9 * size, 0, 4, 0); G.sfx.crash(G.earAt(x, z), 0.7); G.shake(0.3, x, z); if (G.onPlate) G.onPlate(this, i); return true; },

    hurt(n, why, x, z) { if (why === 'blast' && kind === 'dredger' && !this.dying) { n += this.bare; const i = this.plates.findIndex((p) => p > 0); if (i >= 0) this.crack(i, 9); } if (kind === 'mother' && !this.dying) { n = Math.min(n, 7, this.hp - 1); if (n >= 4 && G.level.onSting) G.level.onSting(G); }
      if (this.dead || this.state === 'limp') return; if (why === 'blast' && this.act && this.act.type === 'ride') n *= 0.35; this.hp -= n; if (this.gas > 0 && n >= 1) { this.gas = 0; G.boom(H.x, Math.max(H.y, land.height(H.x, H.z)), H.z, 1.3, this); if (kind !== 'mother') this.hp = 0; }
      if (this.hp <= 0) { this.kill(why); return; }
      if (n >= 1) { G.sfx.shriek(G.earAt(this.x, this.z), size); this.stun = Math.max(this.stun, 0.6); if (this.act && this.act.type === 'ride') { if (G.ride.worm === this) G.ride.grip -= 0.05 * Math.min(4, n); return; } if (n >= 2) { this.state = 'flee'; this.act = null; this.t = 0; this.fleeT = 9 + Math.random() * 5; this.lose(); const f = Math.atan2(this.x - (x ?? G.player.x), this.z - (z ?? G.player.z)); this.wx = clamp(this.x + Math.sin(f) * 60, bounds.x0, bounds.x1); this.wz = clamp(this.z + Math.cos(f) * 60, bounds.z0, bounds.z1); if (G.onWormHurt) G.onWormHurt(this); } }
    },
    /** what happens in its stomach */
    digest(T) { this.lump = { s: 0.4, k: clamp(0.20 + 0.35 * (T.r || 0.3), 0.2, 0.55) }; if (T.lit) { if (this.learned && !T.spat) { this.spit = { T, t: 0.35 }; return; } this.belly.push({ t: Math.max(0.12, Math.min(T.lit.fuse, 1.1)), boom: true }); } else if (T.def && T.def.boom) this.gas++; if (G.onSwallow) G.onSwallow(this, T); },
    kill(why) {
      if (this.dead || this.dying) return; this.dying = true; G.stats.kills++; G.sfx.die(G.earAt(this.x, this.z), size); if (G.onKill) G.onKill(this, why);
      if (H.y > land.height(H.x, H.z) - 0.5 * size) this.goLimp(); else { const s = G.world.spot(this.x, this.z, 1.4 * size, 8) || this, way = this.over(s.x, s.z, this.yaw, 0.7); this.breach(s.x, s.z, { show: true, high: 0.7, yaw: way ?? this.yaw }); }
    },
    /** a stick has gone off in it, and it is up where everybody can see: it comes in half, just behind the head */
    burst() {
      const i = this.cut, s = (0.6 + 2.15 * (i - 0.5)) * size; own.uCut.value = 0.6 + 2.15 * (i - 0.5); at(s, a); const y = Math.max(a.y, land.height(a.x, a.z) + 0.5), x = a.x, z = a.z; own.uBurn.value.set(own.uCut.value, 1.6); G.slowT = Math.max(G.slowT || 0, 0.55); G.fx.blast(x, y - 0.4, z, 0.9 + 0.35 * size); G.fx.gore(x, y, z, 1.9 * size, 0, 5, 0); G.sfx.boom(G.earAt(x, z), 1.15); G.shake(1.1, x, z); G.punch(x, z, 1); G.stakes?.knock?.(x, z, 9 * size);
      for (let k = 0; k < 14; k++) { const t = Math.random() * 6.283, v = 3 + Math.random() * 7; G.fx.clod(x, y, z, Math.cos(t) * v, 6 + Math.random() * 10, Math.sin(t) * v, (0.05 + Math.random() * Math.random() * 0.15) * size, ...(k % 3 ? [0.20, 0.040, 0.016] : [0.22, 0.13, 0.07]), 1.6 + Math.random(), 2); }
      this.stumps = [1, -1].map(() => { const m = new THREE.Mesh(stumpGeo(), stumpMat()); m.castShadow = true; m.scale.setScalar(size); scene.add(m); return m; });
    },
    goLimp() {
      if (this.limp) return; letGo(this); tell(index, 0, 0, 1, 0); if (this.cut) this.burst(); this.state = 'limp'; this.act = null; this.t = 0; this.limp = []; mesh.visible = head.visible = true; const gm = () => GROUPS.LIMP;
      balls.forEach((B, i) => { B.body.setBodyType(RAPIER.RigidBodyType.Dynamic, true); B.col.setCollisionGroups(gm()); const p = spineAt(B.s, a), q = spineAt(B.s + 0.2, b); B.body.setTranslation(p, true); const v = this.act ? 0 : 1; const fw = this.cut ? (i < this.cut ? 1.5 : -0.35) : 1; B.body.setLinvel({ x: (p.x - q.x) * 24 * v * fw * (i < 5 ? 1 : 0.4), y: (p.y - q.y) * 20 * v * (i < 5 ? 1 : 0.2) + (this.cut && i < this.cut ? 6.5 : 0), z: (p.z - q.z) * 24 * v * fw * (i < 5 ? 1 : 0.4) }, true); B.body.setLinearDamping(0.25); B.body.setAngularDamping(1.5); if (i && !(this.cut && i === this.cut)) { const A = balls[i - 1], pa = A.body.translation(), h = { x: (p.x - pa.x) / 2, y: (p.y - pa.y) / 2, z: (p.z - pa.z) / 2 }; this.limp.push(physics.joint(RAPIER.JointData.spherical(h, { x: -h.x, y: -h.y, z: -h.z }), A.body, B.body)); } });
      mids.forEach((B, i) => { const A = balls[Math.max(0, i - 1)], p = A.body.translation(); spineAt(B.s, a); physics.owner.delete(B.col.handle); physics.world.removeRigidBody(B.body); if (this.cut && i === this.cut) return; const c = physics.world.createCollider(RAPIER.ColliderDesc.ball(B.r * (i ? 1 : 0.85)).setTranslation(a.x - p.x, a.y - p.y, a.z - p.z).setCollisionGroups(gm()).setFriction(0.8).setMass(20), A.body); physics.owner.set(c.handle, { kind: 'worm', surface: 'hide', worm: this, part: i }); }); mids.length = 0;
      for (let i = 0; i < (this.cut ? 0 : 5); i++) { at(i * 2 * size, a); G.fx.gore(a.x, Math.max(a.y, land.height(a.x, a.z)), a.z, 0.6 * size, 0, 3, 0); }
    },

    /** once a step */
    step(dt) {
      for (let i = 0; i < NB; i++) S0[i].copy(S1[i]);
      this.t += dt; this.iAge += dt; this.cool -= dt; this.rearCool -= dt; this.deaf -= dt; this.alert = Math.max(0, this.alert - dt * 0.20); this.iS = Math.max(0, this.iS - dt * 0.35); own.uBreath.value += dt * (this.hunting ? 9 : 5); own.uRun.value += dt; if (!this.act) this.hush = 0; own.uSheet.value += ((this.above ? 0.22 : 1) - own.uSheet.value) * Math.min(1, dt * (this.above ? 0.75 : 3));
      if (this.state === 'limp') { this.lie(dt); return; }
      if (this.asleep) { this.settle(); return; }
      this.stomach(dt); if (this.state === 'limp') return;
      if (this.spit) { this.spit.t -= dt; if (this.spit.t <= 0) { const T = this.spit.T; this.spit = null; G.spitBack(this, T); } }
      if (this.stun > 0 && !this.act) { this.stun -= dt; }
      if (this.act) this.perform(dt); else this.think(dt);
      this.solid(); this.settle();
    },
    /** what it swallowed goes down it as a lump. A lit one stops, shows through between the rings, and then */
    stomach(dt) {
      const L = this.lump, u = own.uLump.value, f = own.uBurn.value, m = this.belly[0]; if (L) { if (!m) L.s += dt * 8.5 / size * (L.s < 6 ? 1 : 2); else L.s += (5.2 - L.s) * Math.min(1, dt * 5); u.set(L.s, L.k * smooth(0.2, 1.6, L.s) * (1 - smooth(13, 19, L.s)) * (m && m.t < 0.3 ? 1.5 - m.t : 1)); if (L.s > 19) { this.lump = null; u.set(0, 0); } }
      if (m) f.set(L ? L.s : 5.2, 0.10 + 1.1 * smooth(0.6, 0.0, m.t) * (0.7 + 0.3 * Math.sin(this.t * 60))); else if (f.y > 0) f.y = Math.max(0, f.y - dt * 1.6);
      for (const m of [...this.belly]) { m.t -= dt; if (m.t > 0) continue; this.belly.splice(this.belly.indexOf(m), 1); const s = (L ? L.s : 5.2) * size; at(s, a); const gy = land.height(a.x, a.z), deep = a.y < gy - 0.5 * size, x = a.x, z = a.z, y = a.y; f.set(s / size, 2.4); this.lump = null; u.set(5.2, 0);
        G.sfx.boom(G.earAt(x, z), deep ? 0.75 : 1); G.shake(0.8, x, z);
        // from under the sand it is a thud and a hump; the picture is when it comes out
        if (deep) { this.thud = { x, z, t: 0 }; land.crater(x, z, 2.2 * size, -0.28 * size); G.fx.dustOff(x, gy, z, 0.8 * size, 0.3); G.stakes?.knock?.(x, z, 7 * size); G.fx.gore(x, gy, z, 0.7 * size, 0, 5, 0); } else G.fx.gore(x, y, z, 1.6 * size, 0, 6, 0);
        if (this.kind === 'mother') { this.hurt(3, 'fed'); continue; }
        this.cut = H.y - land.height(H.x, H.z) > 6.5 * size ? 3 : 2; this.hp = 0; this.kill('fed'); }
    },
    settle() { const L = LEN * size / (NB - 1); for (let i = 0; i < NB; i++) spineAt(i * L, S1[i]); },

    think(dt) {
      const P = G.player, gy = land.height(this.x, this.z), pd = Math.hypot(P.x - this.x, P.z - this.z); let tx = this.wx, tz = this.wz, want = 3.4, turn = 1.3, amp = 0.18; this.unseen = this.seen(pd) ? 0 : this.unseen + dt;
      // it feels anything moving on the sand right over it
      if (P.alive && P.onSand && P.speed > 0.4 && pd < 5.5 && this.state !== 'flee' && !P.cloaked) { this.alert = Math.min(3, this.alert + dt * (P.sneaking ? 0.5 : 1.8)); if (!P.sneaking || this.alert > 1) { this.ix = P.x; this.iz = P.z; this.iAge = 0; this.iS = Math.max(this.iS, 0.6); this.iKind = 'step'; this.iSrc = null; } }
      if (this.script) { const r = this.script(this, dt); if (r) { ({ tx, tz, want = 6, turn = 1.6, amp = 0.4 } = r); this.move(dt, tx, tz, want, turn, amp, gy); return; } }
      switch (this.state) {
        case 'patrol': { const X = this.crossing || this.cross(pd); if (X) { tx = X.at.x; tz = X.at.z; want = 7.4; turn = 1.8; amp = 0.44; X.t += dt; if (Math.hypot(tx - this.x, tz - this.z) < 5) { if (X.to) { X.at = X.to; X.to = null; } else this.crossing = null; } if (X.t > 12 || !P.alive) this.crossing = null; if (this.alert > 0.9) this.set('hunt'); else if (this.alert > 0.45) this.set('curious'); break; } }
          if (Math.hypot(tx - this.x, tz - this.z) < 6 || this.t > 13) { const near = P.z > bounds.z0 - 30 && P.z < bounds.z1 + 30; this.wx = clamp((near ? P.x * 0.5 : 0) + rnd(44), bounds.x0, bounds.x1); this.wz = clamp(near ? P.z + rnd(56) + 8 : lerp(bounds.z0, bounds.z1, Math.random()), bounds.z0, bounds.z1); this.t = 0; }
          if (this.alert > 0.9) this.set('hunt'); else if (this.alert > 0.3) this.set('curious'); break;
        case 'curious': tx = this.ix; tz = this.iz; want = 5.2; amp = 0.30; if (this.alert > 0.9) this.set('hunt'); else if (this.alert < 0.1 || this.t > 13) this.set('patrol'); break;
        case 'hunt': { tx = this.ix; tz = this.iz; want = this.kind === 'pup' ? 12 : 10.6; turn = 2.6; amp = 0.55; const d = Math.hypot(tx - this.x, tz - this.z), g = this.pass(dt, pd); if (g) { tx = g.x; tz = g.z; want = g.want; turn = 3.6; amp = 0.62; } else if (this.cutIn > 0) { this.cutIn -= dt; turn = 5; } if (!g && d < (this.iKind === 'machine' ? 7 : 4.6) && this.cool <= 0) { if (this.strike()) return; } if (this.iAge > 6.5 || (d < 3 && this.iAge > 1.6)) this.set('search'); break; }
        case 'search': { const k = this.t * 0.75 + index * 2; tx = this.ix + Math.cos(k) * 8; tz = this.iz + Math.sin(k) * 8; want = 4.8; turn = 1.9; amp = 0.36; if (this.alert > 0.9 && this.iAge < 1) this.set('hunt'); else if (this.t > 4 && this.cool < -3 && pd > 9 && Math.random() < dt * 0.12 && G.world.clear(this.x, this.z, 2.2 * size)) { this.snap(this.x, this.z, { show: true }); return; } else if (this.t > 9 && this.alert < 0.5) this.set('patrol'); break; }
        case 'flee': want = 12; turn = 2.6; amp = 0.05; this.fleeT -= dt; if (this.fleeT <= 0) { this.set('patrol'); this.lose(); } break;
      }
      this.move(dt, tx, tz, want, turn, amp, gy);
    },
    /** can he see the ridge, as things are? */
    seen(pd) { if (pd > 58 || this.ridge < 0.4) return false; const c = G.camera.position, wide = G.camera.aspect > 1.05, a = wrapAngle(Math.atan2(this.x - c.x, this.z - c.z) - G.camYaw); return Math.abs(a) < (wide ? 0.68 : 0.34); },
    /** on patrol, and he has seen nothing for a while: go by in front of him, from its own side to the other */
    cross(pd) { const P = G.player; if (this.unseen < 12 || kind === 'pup' || pd > 90 || !P.alive || G.state !== 'play') return null; this.unseen = 6; const f = G.camYaw, sx = Math.sin(f), cz = Math.cos(f), side = (this.x - P.x) * cz - (this.z - P.z) * sx > 0 ? 1 : -1, far = 23 + 3 * size, w = G.camera.aspect > 1.05 ? 24 : 15; const pt_ = (k) => ({ x: clamp(P.x + sx * far + cz * w * k, bounds.x0, bounds.x1), z: clamp(P.z + cz * far - sx * w * k, bounds.z0, bounds.z1) }), A = pt_(side), B = pt_(-side); if (Math.hypot(A.x - B.x, A.z - B.z) < 14 || !G.world.clear((A.x + B.x) / 2, (A.z + B.z) / 2, 1.3 * size)) return null; return (this.crossing = { at: A, to: B, t: 0 }); },
    /** it could come straight up behind him and he would never see it. So once a hunt, if there is room, it runs level with him, gets
     *  ahead, and cuts in. It makes up on the way what that costs, so it arrives when it would have. Where to, or null */
    pass(dt, pd) {
      const P = G.player; if (this.passing === 2 || kind === 'pup') return null; const on = P.alive && P.onSand && P.speed > 3.2 && this.iKind === 'step' && this.iAge < 1.1, f = P.moveYaw, sx = Math.sin(f), cz = Math.cos(f), dx = this.x - P.x, dz = this.z - P.z, along = dx * sx + dz * cz, across = dx * cz - dz * sx, wide = G.camera.aspect > 1.05, off = (wide ? 6.5 : 4.4) + 1.6 * size, ahead = (wide ? 10 : 13) + 1.5 * size;
      this.offT = on ? 0 : (this.offT || 0) + dt; if (this.offT > 0.5) { if (this.passing === 1) { this.passing = 2; this.cutIn = 1.5; } return null; }
      if (this.passing === 0) { if (pd > 36 || along > 2) return null; if (pd < 8) { this.passing = 2; return null; } let side = across >= 0 ? 1 : -1; const room = (k) => [along * 0.5, 3, 10].every((e) => G.world.clear(P.x + sx * e + cz * off * k, P.z + cz * e - sx * off * k, 1.5 * size)); if (!room(side)) side = room(-side) ? -side : 0; if (!side) { if (pd < 13) this.passing = 2; return null; } this.passing = 1; this.passT = 0; this.side = side; }
      this.passT += dt; if (along > ahead - 2.5 || this.passT > 6.5) { this.passing = 2; this.cutIn = 1.5; return null; }
      const e = Math.min(ahead + 3, along + 9); return { x: P.x + sx * e + cz * off * this.side, z: P.z + cz * e - sx * off * this.side, want: 14.6 };
    },
    set(s) { if (s === 'hunt' && this.state !== 'hunt') { this.passing = 0; this.cutIn = 0; } if (s !== 'patrol') this.crossing = null; if (s === 'hunt' && this.state !== 'hunt' && G.onHunt) G.onHunt(this); this.state = s; this.t = 0; },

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
    over(x, z, yaw, high = 1) { const gy = land.height(x, z), Q = arc(size, high), far = Q.far; for (const o of [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1, 1.6, -1.6, 2.2, -2.2, 3.14]) { const s = Math.sin(yaw + o), c = Math.cos(yaw + o), ex = x + s * far, ez = z + c * far; if (Math.abs(land.height(ex, ez) - gy) < 1.6 && land.height(x + s * far * 0.5, z + c * far * 0.5) - gy < 2.2 && G.world.clear(ex, ez, 1.5 * size) && this.open_(x, z, s, c, far, gy, Q.up)) return yaw + o; } return null; },
    /** and nothing tall standing in the way of it, all along the arc: a pillar, an arch, a roof, a telegraph post */
    open_(x, z, s, c, far, gy, h) { const W = G.world; for (let k = 0.08; k < 0.97; k += 0.08) { const px = x + s * far * k, pz = z + c * far * k, low = gy + 4 * h * k * (1 - k) - 1.5 * size, r = 1.35 * size; for (const q of W.stones) if (q.top > low && Math.hypot(px - q.x, pz - q.z) < q.R + r && W.stoneAt(px, pz, r) === q) return false; if (low < gy + 4.5 && G.build.houseAt(px, pz, r)) return false; for (const q of W.posts) if (Math.hypot(px - q.x, pz - q.z) < r + q.r * 0.5) return false; } return true; },
    /** the nearest sand to a spot, going from it toward the worm */
    edge(x, z) { const f = Math.atan2(this.x - x, this.z - z); for (let d = 1; d < 9; d += 0.5) { const ex = x + Math.sin(f) * d, ez = z + Math.cos(f) * d; if (land.rockAt(ex, ez) < 0.2 && !G.world.stoneAt(ex, ez) && !G.build.houseAt(ex, ez, 0.2)) { for (let e = 1.25; e < 2.4; e += 0.3) { const rx = ex + Math.sin(f) * e * size, rz = ez + Math.cos(f) * e * size; if (G.world.clear(rx, rz, 1.05 * size)) return { x: rx, z: rz, d: d + e * size }; } } } return null; },
    /** it has missed him twice over: up it comes in front of him, out of reach, and has a tantrum with its mouth open. Whoever has a stick to throw will not get a better chance */
    pout() {
      const P = G.player; if (kind !== 'dredger' || this.script || this.missed < 2 || !P.alive || P.ride || G.state !== 'play') return false; const wide = G.camera.aspect > 1.05;
      for (const o of [0.46, -0.46, 0.2, -0.2, 0.8, -0.8]) for (const e of [0, 4]) { const f = G.camYaw + o * (wide ? 1 : 0.5), d = 8.5 + 3.2 * size + e, x = P.x + Math.sin(f) * d, z = P.z + Math.cos(f) * d; if (x < bounds.x0 || x > bounds.x1 || z < bounds.z0 || z > bounds.z1 || Math.hypot(x - this.x, z - this.z) > 30 || Math.abs(land.height(x, z) - P.y) > 2.6 || land.quickAt(x, z) > 0.2 || !G.world.clear(x, z, 1.7 * size)) continue; this.missed = 0; this.begin({ type: 'pout', x, z, gy: land.height(x, z), show: true, tell: 0.62 }); return true; }
      return false;
    },
    leap() { const P = G.player, T = 0.86; if (!P.alive) return false;
      const way = (x, z) => { const y0 = land.height(x, z) - 1.2, vx = (P.x - x) / T, vz = (P.z - z) / T, vy = (P.y + 1.0 - y0) / T + 10 * T; if (!G.world.clear(x, z, 0.5)) return null; for (let t = 0.04; t < T; t += 0.05) { const px = x + vx * t, py = y0 + vy * t - 10 * t * t, pz = z + vz * t, h = physics.cast(px, 60, pz, 0, -1, 0, 90, (0xffff << 16) | 2); if (h && h.who.kind === 'stone' && h.y > py - 0.1) return null; } return { x, z, vx, vz, vy, y0 }; };
      let go = way(this.x, this.z); const f = Math.atan2(this.x - P.x, this.z - P.z);      // up through a boulder is no way to jump: then from open sand beside him
      if (!go) out: for (const d of [3, 4.5, 6]) for (const o of [0, 0.4, -0.4, 0.8, -0.8, 1.3, -1.3, 2, -2, 3.1]) { const x = P.x + Math.sin(f + o) * d, z = P.z + Math.cos(f + o) * d; if (Math.hypot(x - this.x, z - this.z) < 7 && (go = way(x, z))) break out; }
      if (!go) { this.cool = 0.5; return false; }
      this.begin({ type: 'leap', x: go.x, z: go.z, gy: go.y0 + 1.2, tell: 0.45, vx: go.vx, vz: go.vz, vy: go.vy, y0: go.y0 }); this.cool = 2.4 + Math.random() * 1.6; return true; },

    move(dt, tx, tz, want, turn, amp, gy) {
      tx = clamp(tx, bounds.x0, bounds.x1); tz = clamp(tz, bounds.z0, bounds.z1); let vx = tx - this.x, vz = tz - this.z; const L = Math.hypot(vx, vz) || 1; vx /= L; vz /= L;
      // it cannot go through rock: feel ahead and to both sides
      for (const [f, w] of [[0, 1.6], [0.7, 1.2], [-0.7, 1.2]]) { const g = this.yaw + f, ex = this.x + Math.sin(g) * 5.5 * size, ez = this.z + Math.cos(g) * 5.5 * size; if (land.rockAt(ex, ez) > 0.45 || G.world.stoneAt(ex, ez, 0.4)) { vx -= Math.sin(g) * w + (f === 0 ? Math.cos(g) * 0.9 * (index % 2 ? 1 : -1) : 0); vz -= Math.cos(g) * w - (f === 0 ? Math.sin(g) * 0.9 * (index % 2 ? 1 : -1) : 0); } }
      this.yaw += clamp(wrapAngle(Math.atan2(vx, vz) - this.yaw), -turn * dt, turn * dt); this.speed += (want * (this.stun > 0 ? 0.2 : 1) * (0.7 + 0.3 * this.fury) - this.speed) * Math.min(1, dt * 2.5);
      this.x += Math.sin(this.yaw) * this.speed * dt; this.z += Math.cos(this.yaw) * this.speed * dt; this.amp += (amp - this.amp) * Math.min(1, dt * 3);
      const sway = Math.sin(this.t * 5) * 0.12; this.depth += ((amp > 0.1 ? 1.62 + 0.5 * (0.6 - amp) : 4.5) * size - this.depth) * Math.min(1, dt * 1.6); tmp.set(this.x, land.height(this.x, this.z) - this.depth + sway * 0.4, this.z); dir.subVectors(tmp, H); if (dir.lengthSq() > 1e-6) dir.normalize(); goTo(tmp); this.open += (0 - this.open) * 0.1; this.above = false; if (mesh.visible && this.t > 0.3) { if (at(LEN * size * 0.9, a).y < land.height(a.x, a.z) - 0.6) this.hide(); }
      // what shows: a ridge that comes with it, sand thrown off its shoulders, and a trench where it has been
      const y = gy; this.run += this.speed * dt; this.clock += dt * (2 + this.speed * 0.55); this.lowT -= dt; if (this.lowT <= 0) { this.lowT = 0.1; this.low = this.beside(gy); }
      const rise = amp > 0.1 ? Math.min(size * 1.85 * clamp(this.amp / 0.55, 0, 1.2) ** 0.8, this.low) : 0; this.ridge += (rise - this.ridge) * Math.min(1, dt * 4); const fast = clamp(this.speed / 10.5, 0, 1.3);
      if (this.amp > 0.05) { this.furT -= dt; this.wakeT -= dt; if (this.furT <= 0 && this.speed > 1.5) { this.furT = 0.10; this.stamp = (this.stamp || 0) + 1; for (const k of [12, 17.5]) if (this.run > k * size) { at(k * size, a); at((k + 0.6) * size, b); land.trench(a.x, a.z, Math.atan2(a.x - b.x, a.z - b.z), size, Math.min(0.75, 0.34 * size * clamp(this.amp / 0.4, 0, 1)), this.stamp % 4 === 0); } }
        if (this.wakeT <= 0 && this.speed > 2.2) { this.wakeT = this.speed > 7 ? 0.03 : 0.12; at((0.4 + Math.random() * 4) * size, a); at((0.6 + Math.random() * 4.2) * size, b); G.fx.wake(a.x, y + 0.7 * this.ridge, a.z, Math.sin(this.yaw), Math.cos(this.yaw), clamp(fast, 0.35, 1.2) * size);
          // from far off the ridge is only a line, so there it drags a plume; near him it does not, or it would hide itself
          const off = Math.hypot(G.player.x - this.x, G.player.z - this.z), far = smooth(11, 30, off) * clamp(this.amp / 0.4, 0, 1); if (far > 0.05) { at((0.5 + Math.random() * 3) * size, a); G.fx.plume(a.x, y + 0.6 * this.ridge, a.z, Math.sin(this.yaw) * this.speed, Math.cos(this.yaw) * this.speed, size, far, 1 + 1.5 * smooth(26, 60, off)); } }
        G.stakes?.pass(this.x + Math.sin(this.yaw) * size, this.z + Math.cos(this.yaw) * size, 2.4 * size, clamp(fast, 0.2, 1), this.yaw);
        // it lifts and tips what lies over it
        if (this.speed > 6) physics.near(this.x, y, this.z, 2.4 * size, (T) => { if (T.kind === 'thing' && T.p.y - y < 1.3 && !T.held && T.mass < 200) T.push(rnd(0.5) * T.mass, (0.9 + Math.random()) * T.mass * 0.5, rnd(0.5) * T.mass, { x: T.p.x + rnd(0.3), y: T.p.y, z: T.p.z + rnd(0.3) }); }); }
      const mine = trail(this, dt, { at, size, h: this.ridge, run: this.run, d: Math.hypot(G.player.x - this.x, G.player.z - this.z), clock: this.clock }), B = U.uBulge.value[index & 3];
      if (this.thud && (this.thud.t += dt) < 1.1) { const q = this.thud; B.set(q.x, q.z, 2.6 * size, 1.5 * size * Math.sin(Math.min(1, q.t * 5) * 1.57) * (1 - smooth(0.25, 1.1, q.t))); } else B.set(this.x + Math.sin(this.yaw) * 0.6, this.z + Math.cos(this.yaw) * 0.6, Math.max(1, 1.9 * size), this.ridge * (1 - mine));
    },
    /** beside a rock the ridge keeps low, or the sand would close over the top of the one place that is safe */
    beside(gy) { let lo = 99; for (const q of G.world.stones) { const d = Math.hypot(this.x - q.x, this.z - q.z) - q.R; if (d < 3.4 * size) lo = Math.min(lo, lerp(Math.max(0.3, (q.top - gy) * 0.5), 1.9 * size, clamp(d / (3.4 * size), 0, 1) ** 2)); } return lo; },

    perform(dt) {
      const A = this.act, B = U.uBulge.value[index & 3], P = G.player; A.t += dt; const t = A.t - A.tell, gyNow = (x, z) => land.height(x, z);
      if (t < 0) {                                   // the tell: it goes deep, and the ground swells and smokes over the place
        const k = A.t / A.tell; this.x = lerp(this.x, A.x, Math.min(1, dt * 7)); this.z = lerp(this.z, A.z, Math.min(1, dt * 7)); const s = A.d ? -1.6 * size : 0, dy = A.type === 'leap' ? -1.4 : -4.4 * size;
        tmp.set(A.x + (A.d ? A.d.x * s : 0), A.gy + dy, A.z + (A.d ? A.d.z * s : 0)); tmp.lerpVectors(H, tmp, Math.min(1, dt * (5 + 9 * k))); dir.subVectors(tmp, H); if (dir.lengthSq() > 1e-6) dir.normalize(); goTo(tmp); this.sinkRidge(dt, 9);
        // nothing moves. The ridge has gone down, the ripples shake flat, and the sand runs into a hollow like an hourglass
        const Q = 0.42; if (A.quiet) { this.hush = 0; B.w *= 0.8; return; } if (!A.poured) { A.poured = true; if (A.type !== 'ram') G.sfx.pour?.(G.earAt(A.x, A.z), 1); } this.hush = k < Q ? smooth(0, 0.18, k) : 1 - smooth(Q, 0.62, k); tell(index, A.x, A.z, 2.7 * size, A.type === 'ram' ? 0 : k);
        const hole = A.type === 'ram' || A.type === 'leap' ? 0 : -0.62 * size, e = clamp((k - Q) / (1 - Q), 0, 1); B.set(A.x, A.z, lerp(1.7, 2.3, e) * size, k < Q ? hole * smooth(0, Q, k) : lerp(hole, 1.35 * size, e * e * (1.6 - 0.6 * e)));
        // then it lifts, and splits
        if (k > Q && A.type !== 'ram') G.fx.column(A.x, A.gy + Math.max(0, B.w) * 0.5, A.z, dt, e * size); if (k > Q) G.shake(0.16 * e * size, A.x, A.z, true); G.stakes?.pass(A.x, A.z, 2.2 * size, k * 0.9, this.yaw); return;
      }
      this.sinkRidge(dt, 6); this.hush = 0;
      if (!A.live) { A.live = true; mesh.visible = head.visible = true; own.uSheet.value = 1; tell(index, 0, 0, 1, 0); A.y0 = H.y; A.p0 = H.clone(); this.above = true; if (A.type === 'peek' || A.type === 'lift') dir.copy(UP); }
      const wasUnder = H.y < gyNow(H.x, H.z); let done = false;
      if (A.type === 'ride') { done = A.run(dt); if (this.act !== A) return; }      // somebody is on it: ride.js has the head
      else if (A.type === 'breach') {
        tmp.set(H.x + A.d.x * A.vh * dt, 0, H.z + A.d.z * A.vh * dt); A.vy -= ease(A.vy) * dt; tmp.y = H.y + A.vy * dt; dir.set(A.d.x * A.vh, A.vy, A.d.z * A.vh).normalize(); goTo(tmp); this.open = clamp(A.vy > 0 ? 1.15 : 1.15 + A.vy * 0.16, 0.05, 1.15);
        if (this.dying && A.vy < 1) { this.goLimp(); return; } if (A.vy < 0 && H.y < gyNow(H.x, H.z) - 5 * size) done = true;
      } else if (A.type === 'leap') {
        A.vy -= 20 * dt; tmp.set(H.x + A.vx * dt, H.y + A.vy * dt, H.z + A.vz * dt); dir.set(A.vx, A.vy, A.vz).normalize(); goTo(tmp); this.open = 0.9; if (!A.hit && P.alive && H.distanceTo(a.set(P.x, P.y + 0.9, P.z)) < 1.25) { A.hit = true; P.hurt(22, A.vx * 0.5, 4, A.vz * 0.5, 'pup'); A.vx *= -0.3; A.vz *= -0.3; A.vy = 4; }
        const f = G.world.floor(H.x, H.y + 0.5, H.z); if (A.vy < 0 && f && f.solid && H.y < f.y + 0.4) { if (A.vy < -3) { G.sfx.thud(G.earAt(H.x, H.z), 0.8, 'hide'); G.fx.dust(H.x, f.y, H.z, 5, 1); } A.vy = 3.5 + Math.random() * 2.5; A.vx = rnd(3.5); A.vz = rnd(3.5); A.flop = (A.flop || 0) + 1; H.y = f.y + 0.42; } if (A.vy < 0 && H.y < gyNow(H.x, H.z) - 1.6) done = true;
      } else if (A.type === 'snap' || A.type === 'ram') {
        const top = A.type === 'ram' ? A.y - 0.2 : A.gy + A.reach, up = 0.20, hold = A.type === 'ram' ? 0.12 : 0.20;
        if (t < up) { const k = t / up, e = 1 - (1 - k) * (1 - k); tmp.set(A.x + Math.sin(A.t * 30) * 0.05, lerp(A.y0, top, e), A.z); dir.lerp(UP, 0.3).normalize(); goTo(tmp); this.open = 1.15 * Math.sin(k * 2.2); }
        else if (t < up + hold) { this.open = Math.max(0.04, 1.0 - (t - up) / hold * 1.6); if (!A.bang) { A.bang = true; if (A.type === 'ram') { G.build.strike(A.x, A.y, A.z, A.r * size, A.k); G.sfx.crash(G.earAt(A.x, A.z), 1); G.shake(0.8, A.x, A.z); G.fx.splinters(A.x, A.y, A.z, 2, 0, 6, 0); G.vibe(A.x, A.z, 0, 'crash'); if (P.alive && Math.hypot(P.x - A.x, P.z - A.z) < 2.6 && Math.abs(P.y - A.y) < 1.4) P.hurt(34, rnd(3), 7, rnd(3), 'ram'); } else this.bite(A, 1.9 * rule); } }
        else { back(dt * (6 + 14 * (t - up - hold))); this.open = Math.max(0.03, this.open - dt * 3); A.away = (A.away || 0) + dt; if (H.y < A.gy - 3 * size || A.away > 1.1) done = true; }
      } else if (A.type === 'rear') {
        const rise = 0.75, h0 = A.gy + (4.6 * size), T0 = A.target;
        if (t < rise) { const k = t / rise, e = 1 - (1 - k) ** 2; const lx = (T0.x - A.x), lz = (T0.z - A.z), l = Math.hypot(lx, lz) || 1; tmp.set(A.x - lx / l * 0.7 * e, lerp(A.y0, h0, e), A.z - lz / l * 0.7 * e); dir.subVectors(tmp, H).normalize(); goTo(tmp); this.open = 0.5 * k; }
        else if (t < rise + A.hold) { const k = (t - rise) / A.hold; tmp.copy(H); tmp.x += Math.sin(A.t * 9) * 0.012; tmp.y += Math.cos(A.t * 7) * 0.010; const fx_ = a.set(T0.x - H.x, T0.y + 0.6 - H.y, T0.z - H.z).normalize(); dir.lerp(fx_, dt * 7).normalize(); goTo(tmp); this.open = 0.5 + 0.7 * k; if (!A.roar) { A.roar = true; G.sfx.roar(G.earAt(H.x, H.z), size); } if (k > 0.55 && !A.to) { // the jaws shut round the spot; the head behind them stops a head's thickness above what he stands on
            A.from = H.clone(); let hx = T0.x - H.x, hz = T0.z - H.z, hd = Math.hypot(hx, hz) || 1; const most = 7.4 * size, go = Math.min(hd, most); hx /= hd; hz /= hd; A.spot = new THREE.Vector3(H.x + hx * go, T0.y + 0.35, H.z + hz * go); A.to = new THREE.Vector3(A.spot.x - hx * 1.75 * size, T0.y + 1.18 * size, A.spot.z - hz * 1.75 * size); A.d0 = dir.clone(); A.d1 = A.spot.clone().sub(A.to).normalize(); } }
        else if (t < rise + A.hold + 0.20) { const k = (t - rise - A.hold) / 0.20; tmp.lerpVectors(A.from, A.to, k * k); tmp.y += Math.sin(k * Math.PI) * 0.5; dir.lerpVectors(A.d0, A.d1, k).normalize(); goTo(tmp); this.open = 1.2 - 0.45 * k; }
        else if (t < rise + A.hold + 0.55) { this.open = Math.max(0.03, this.open - dt * 7); if (!A.bang) { A.bang = true; this.bite(A, 1.55 * asked); if (this.onHit) this.onHit(this, A); G.shake(0.7, H.x, H.z); G.sfx.thud(G.earAt(H.x, H.z), 1.3, 'rock'); G.fx.dust(A.spot.x, A.spot.y, A.spot.z, 12, 2.2); G.fx.chip(A.spot.x, A.spot.y, A.spot.z, 0, 1, 0, 'rock'); } }
        else { A.away = (A.away || 0) + dt; back(dt * (5 + 9 * A.away)); if (H.y < A.gy - 3 * size || A.away > 1.4) done = true; }
      }
      else if (A.type === 'howl') {
        const rise = 0.9, y1 = A.gy + 6.4 * size, dx = A.target.x - A.x, dz = A.target.z - A.z, l = Math.hypot(dx, dz) || 1;
        if (t < rise) { const k = t / rise, e = 1 - (1 - k) ** 2; tmp.set(A.x, lerp(A.y0, y1, e), A.z); dir.lerp(b.set(dx / l * 0.25, 1, dz / l * 0.25).normalize(), 0.12).normalize(); goTo(tmp); this.open = 0.35 * k; }
        else if (t < rise + A.hold) { const k = (t - rise) / A.hold, r = smooth(0, 0.14, k), sw = Math.sin(k * 7) * 0.20 * r; if (!A.roar) { A.roar = true; G.sfx.roar(G.earAt(H.x, H.z) * 0.5, size); } tmp.set(A.x + dx / l * 1.5 * size * r + dz / l * sw * size, y1 - 0.7 * size * r, A.z + dz / l * 1.5 * size * r - dx / l * sw * size); tmp.lerpVectors(H, tmp, Math.min(1, dt * 7)); dir.lerp(b.set(dx / l + dz / l * sw * 1.6, 0.42 - 0.5 * r, dz / l - dx / l * sw * 1.6).normalize(), Math.min(1, dt * 6)).normalize(); goTo(tmp); this.open = 0.35 + 0.85 * r * (0.93 + 0.07 * Math.sin(A.t * 41)); own.uSheet.value = Math.max(own.uSheet.value, 0.8 * (1 - k)); G.shake(0.30 * r * (1 - 0.6 * k), undefined, undefined, true); }
        else { A.away = (A.away || 0) + dt; this.open = Math.max(0.05, this.open - dt * 3); back(dt * (8 + 26 * A.away)); if (H.y < A.gy - 3 * size || A.away > 1.8) done = true; }
      }
      else if (A.type === 'peek') {
        const rise = 0.30, y1 = A.gy + 2.3 * size, f = Math.atan2(A.target.x - A.x, A.target.z - A.z);
        if (t < rise + A.hold) { const k = clamp(t / rise, 0, 1), e = 1 - (1 - k) ** 2, m = smooth(rise, rise + 0.2, t), look = f + (t < rise + A.hold * 0.5 ? 0.5 : -0.55); tmp.set(A.x, lerp(A.y0, y1, e), A.z); tmp.lerpVectors(H, tmp, k < 1 ? 1 : Math.min(1, dt * 10)); dir.lerp(b.set(Math.sin(look) * m, lerp(1, 0.25, m), Math.cos(look) * m).normalize(), Math.min(1, dt * 16)).normalize(); goTo(tmp); this.open = 0.10 + 0.16 * m; }
        else { A.away = (A.away || 0) + dt; dir.lerp(UP, Math.min(1, dt * 12)).normalize(); this.open = Math.max(0.03, this.open - dt * 4); back(dt * (12 + 40 * A.away)); if (H.y < A.gy - 2.6 * size || A.away > 1) done = true; }
      }
      else if (A.type === 'lift') {
        const rise = 1.15, y1 = A.gy + 4.5 * size, dx = A.target.x - A.x, dz = A.target.z - A.z, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l, bite = A.bites.reduce((m, c) => Math.max(m, Math.exp(-(((t - c) / 0.10) ** 2))), 0);
        if (t < rise) { const k = t / rise, e = 1 - (1 - k) ** 2.4; tmp.set(A.x, lerp(A.y0, y1, e), A.z); dir.lerp(UP, 0.12).normalize(); goTo(tmp); this.open = lerp(1.05, 0.48, smooth(0.10, 0.45, k)); }
        else if (t < rise + A.hold) { const k = (t - rise) / A.hold, r = smooth(0, 0.26, k) * (1 - smooth(0.80, 1, k)), sw = A.calm ? 0.22 : -0.95 + 0.93 * smooth(0.10, 0.40, k) + A.far * smooth(0.56, 0.86, k), c = Math.cos(sw), s = Math.sin(sw), hx = ux * c + uz * s, hz = uz * c - ux * s, dip = A.calm ? -0.12 : 0.16 - 0.74 * Math.exp(-(((k - 0.49) / 0.21) ** 2));
          // she bends like a crane does, from low down: the hole she stands in is drawn again every step, or the neck would run back over itself
          if (A.neck === undefined) A.neck = H.y - (A.gy + 0.6 * size); back(A.neck); a.copy(H); tmp3.set(A.x + hx * 2.0 * size * r, y1 - 1.35 * size * r + 0.2 * size * bite, A.z + hz * 2.0 * size * r); A.neck = 0; const y2 = lerp((a.y + y1) / 2, y1 + 0.2 * size, r), p0 = b.copy(a), end = c_.copy(tmp3); for (let i = 1; i <= 12; i++) { const m = i / 12, n = 1 - m; tmp.set(n * n * p0.x + 2 * n * m * A.x + m * m * end.x, n * n * p0.y + 2 * n * m * y2 + m * m * end.y, n * n * p0.z + 2 * n * m * A.z + m * m * end.z); A.neck += tmp.distanceTo(H); goTo(tmp); }
          dir.lerp(tmp.set(hx * r, lerp(1, dip, r), hz * r).normalize(), Math.min(1, dt * 7)).normalize(); this.open = 0.48 + 0.14 * Math.max(0, Math.sin(k * 9)) * r - 0.24 * bite; own.uSheet.value = Math.max(own.uSheet.value, 0.8 * (1 - k)); if (!A.roar) { A.roar = true; G.sfx.roar(G.earAt(H.x, H.z), size); } G.shake(0.22 * bite, undefined, undefined, true); }
        else { A.away = (A.away || 0) + dt; dir.lerp(UP, Math.min(1, dt * 5)).normalize(); this.open = Math.max(0.36, this.open - dt); back(dt * (5 + 15 * A.away)); if (H.y < A.gy - 3.2 * size || A.away > 2.6) done = true; }
      }
      else if (A.type === 'pout') {
        const up = 0.32, sulk = 1.55, dx = P.x - A.x, dz = P.z - A.z, l = Math.hypot(dx, dz) || 1, y1 = A.gy + 2.9 * size;
        if (t < up) { const k = t / up, e = 1 - (1 - k) ** 2; tmp.set(A.x, lerp(A.y0, y1, e), A.z); dir.lerp(b.set(dx / l * 0.5, 1, dz / l * 0.5).normalize(), 0.15).normalize(); goTo(tmp); this.open = 0.9 * k; }
        else if (t < up + sulk) { const k = (t - up) / sulk, no = Math.sin(k * 25) * (1 - 0.6 * k) * smooth(0, 0.12, k), hop = Math.abs(Math.sin(k * 12.5)); if (!A.roar) { A.roar = true; G.sfx.roar(G.earAt(H.x, H.z), size); } tmp.set(A.x + dz / l * no * 0.55 * size, y1 + hop * 0.35 * size, A.z - dx / l * no * 0.55 * size); b.set(dx / l + dz / l * no * 0.75, 0.42 - 0.3 * hop, dz / l - dx / l * no * 0.75).normalize(); dir.lerp(b, Math.min(1, dt * 16)).normalize(); goTo(tmp); this.open = 0.62 + 0.45 * hop;
          own.uSheet.value = Math.max(own.uSheet.value, 0.55 * (1 - k)); G.shake(0.12 * size * hop, H.x, H.z, true); if (!A.bit) physics.near(H.x + dir.x * 1.6 * size, H.y + dir.y * 1.6 * size, H.z + dir.z * 1.6 * size, 2.0 * size, (T) => { if (!A.bit && T.kind === 'thing' && T.lit && !T.held && !T.swallowed) { A.bit = 'thing'; this.gulp(T); A.t = A.tell + up + sulk; } }); }
        else { if (!A.humph) { A.humph = true; G.sfx.spit(G.earAt(H.x, H.z)); G.fx.breach(A.x, A.gy, A.z, 0, 0, 0.6 * size); } this.open = Math.max(0.03, this.open - dt * 5); A.away = (A.away || 0) + dt; back(dt * (6 + 22 * A.away)); if (H.y < A.gy - 3 * size || A.away > 1.2) done = true; }
      }
      else if (A.type === 'take') this.swallow(A, t, dt), done = A.over;
      else if (A.type === 'plunge') {
        this.dying = true; this.open = 1.1; if (!A.burst) { tmp.set(H.x * 0.98, A.gy - 3.4 * size + 0.25 * Math.sin(A.t * 9), H.z + A.v * dt); dir.set(0, 0, 1); goTo(tmp); if (Math.random() < dt * 60) G.fx.wake(H.x, gyNow(H.x, H.z - 3), H.z - 3, 0, 1, 1.6); G.shake(0.5, H.x, H.z, true); if (H.z > A.edge) { A.burst = true; A.vy = 4.5; { let f = H.z - 7; while (f < H.z + 9 && land.height(H.x, f) > H.y) f += 0.1; G.world.holed(H.x, H.y, f, 1.42 * size); } G.sfx.breach(0, size); G.sfx.die(0, size); G.sfx.boom(0, 1); G.shake(1.1); for (let i = 0; i < 90; i++) { const a = Math.random() * 6.28, s = 3 + Math.random() * 10; G.fx.lump(H.x + Math.cos(a) * 2.2, H.y + Math.sin(a) * 2.2, H.z, Math.cos(a) * s, Math.sin(a) * s + 3, 6 + Math.random() * 14, 0.15 + Math.random() * 0.6); } G.fx.burst(H.x, H.y, H.z, 3.4); G.fx.breach(H.x, H.y, H.z, 0, 1, 1.4); } }
        else { A.vy -= 11 * dt; A.v *= 1 - dt * 0.1; tmp.set(H.x + Math.sin(A.t * 3) * dt, H.y + A.vy * dt, H.z + A.v * dt); dir.set(0, A.vy, A.v).normalize(); goTo(tmp); if (Math.random() < dt * 50) G.fx.shed(H.x, H.y, H.z); } }
      else if (A.type === 'chase') {
        const K = A.cart, o = A.o || (A.o = {}); if (this.hp < (A.hp0 ?? (A.hp0 = this.hp)) - 0.5) { A.hp0 = this.hp; A.hits++; A.gap = 12; A.quit = A.hits >= 2; }
        A.gap = A.quit ? A.gap + dt * clamp(K.v - 2.2, 1, 9) : A.gap - dt * (A.gap > 6 ? 3.4 : 1.7); K.track.at(Math.max(0, K.s - A.gap), o); const g = gyNow(o.x, o.z), side = Math.sin(A.t * 1.3 + index) * 1.6 * Math.min(1, A.gap / 7), wave = Math.sin(A.t * 4.2), y = g + (A.quit ? -A.t * 0 - 3 * Math.min(1, (A.gap - 4) / 8) : 0.75 + 0.75 * wave - Math.max(0, A.gap - 8) * 0.35) * size; tmp.set(o.x + Math.cos(o.yaw) * side, y, o.z - Math.sin(o.yaw) * side); tmp.lerpVectors(H, tmp, Math.min(1, dt * 9)); goTo(tmp); tmp2.subVectors(H, at(1.4 * size, tmp3)); if (tmp2.lengthSq() > 1e-5) dir.lerp(tmp2.normalize(), 0.35).normalize(); this.open = A.quit ? 0.2 : 0.45 + 0.65 * Math.min(1, Math.max(0, (9 - A.gap) / 5)); if (!A.roar && A.gap < 7.5) { A.roar = true; G.sfx.roar(G.earAt(H.x, H.z), size); }
        if (A.gap <= A.close && !A.quit) { A.quit = true; this.open = 0.05; K.hop(); K.v *= 0.72; G.sfx.crash(G.earAt(H.x, H.z), 0.9); G.shake(0.9, H.x, H.z); if (P.ride === K) P.hurt(42, 0, 0, 0, 'worm'); G.fx.splinters(H.x, H.y, H.z, 1.4, 0, 4, 0); } if (A.quit && A.gap > 13) done = true;
        if (Math.random() < dt * 40) G.fx.wake(H.x, g, H.z, dir.x, dir.z, 1.1 * size); land.furrow(H.x, H.z, 1.2 * size, 0.2 * size);
      }
      if (this.act !== A) return; if (A.type === 'take') { this.x = H.x; this.z = H.z; B.w *= 0.86; this.pour(dt, A.t > 0.9); if (done) this.finish(); return; }
      this.x = H.x; this.z = H.z; const g = gyNow(H.x, H.z), under = H.y < g;
      if (wasUnder && !under && !A.out && (A.type === 'chase' || A.type === 'peek')) { A.out = true; G.fx.burst(H.x, g, H.z, 1.2); G.sfx.breach(G.earAt(H.x, H.z), 0.7); } else if (wasUnder && !under && !A.out && A.type !== 'plunge') { A.out = true; A.outT = A.t; const ox = H.x, oz = H.z, big = (A.type === 'ram' ? 0.5 : 1) * size; G.fx.breach(ox, g, oz, A.d ? A.d.x : 0, A.d ? A.d.z : 0, big); G.fx.later(0.36, () => G.fx.dustOff(ox, g, oz, big, 0.62)); G.sfx.breach(G.earAt(ox, oz), size); land.crater(ox, oz, 2.0 * size, 0.95 * size); G.stakes?.knock?.(ox, oz, 5 * size); G.shake(0.95 * size, H.x, H.z); G.punch(H.x, H.z, size); if (A.type !== 'lift') this.kickUp(H.x, g, H.z, A); if (A.type === 'breach') this.bite(A, 2.0 * rule, true); }
      if (A.type === 'breach' && A.vy > 0 && A.out && !A.bit && H.y < g + 3.6 * size) this.bite(A, 1.7 * rule, true); if (this.act !== A) return;
      if (!wasUnder && under && A.type !== 'snap' && A.type !== 'pout' && A.type !== 'ram' && A.type !== 'rear' && A.type !== 'chase' && A.type !== 'peek' && A.type !== 'plunge' && !(A.type === 'ride' && !A.dive)) { const ox = H.x, oz = H.z; G.fx.breach(ox, g, oz, dir.x, dir.z, 0.85 * size); G.fx.later(0.10, () => G.fx.dustOff(ox, g, oz, 1.15 * size, 0.66)); G.sfx.thud(G.earAt(ox, oz), 1.6 * size, 'sand'); land.crater(ox, oz, 2.1 * size, 0.9 * size); G.shake(0.75 * size, ox, oz); G.punch(ox, oz, 0.5); G.stakes?.knock?.(ox, oz, 6 * size); }
      B.w *= 0.86; this.pour(dt, A.out && A.t - (A.outT ?? A.t) > 0.36);
      if (done) this.finish();
    },
    /** sand coming off all that is up in the air: a lot at first. And where the body goes through the sand, a skirt that keeps churning, once there is dust at all */
    pour(dt, dusty) { const w = own.uSheet.value, n = G.quality.fxk; for (let i = 0; i < NB - 1; i++) { const p = S1[i], h = land.height(p.x, p.z); if (p.y > h - 0.4 && p.y < h + 1.2 * size) { if (dusty && Math.random() < dt * 11) G.fx.dust(p.x + rnd(size), h, p.z + rnd(size), 1, 1.5 * size, 1.2); if (Math.random() < dt * 26 * n) G.fx.spray(p.x + rnd(1.2 * size), h, p.z + rnd(1.2 * size), 0, 0, 1, 1.5 * size); } else if (p.y > h + 1.2 * size && Math.random() < dt * (5 + 50 * w * w) * n) { const q = S1[i + 1], dx = p.x - q.x, dz = p.z - q.z, l = Math.hypot(dx, dz) || 1, e = (Math.random() < 0.5 ? -1 : 1) * (0.5 + 0.5 * Math.random()) * 0.95 * size; G.fx.shed(p.x + dz / l * e, p.y - (0.1 + 0.5 * Math.random()) * size, p.z - dx / l * e, size, dz / l * e * 0.8, -dx / l * e * 0.8); } } },
    /** it has stopped to listen, or gone deep: the ridge goes down where it is */
    sinkRidge(dt, k) { this.ridge += (0 - this.ridge) * Math.min(1, dt * k); trail(this, dt, { at: (s, o) => at(s, o), size, h: this.ridge > 0.02 ? this.ridge : 0, run: this.ridge > 0.02 ? this.run : 0, d: Math.hypot(G.player.x - this.x, G.player.z - this.z), clock: this.clock }); if (this.ridge < 0.02) this.run = 0; },
    /** it has him: up, round to the lens with its mouth open and him in it, a shake, and down in one */
    swallow(A, t, dt) {
      const lens = G.cam.hold && !G.cam.hold.top ? G.cam.hold : null, C = G.camera.position, up = 0.14, hold = 0.27, shut = 0.08; if (!A.d0 || (lens && !A.lens && t < up)) { if (!A.d0) { A.d0 = dir.clone(); A.p0 = H.clone(); } const C = tmp3.copy(G.camera.position); if (lens) { /* the mouth turns to where the lens is going to stand, not to where his eyes were */ A.lens = true; const D = G.cam.reach_(size) * lens.s; C.x = lens.g.x + Math.sin(lens.a) * D; C.z = lens.g.z + Math.cos(lens.a) * D; C.y = land.height(C.x, C.z) + 1.2; } let x = H.x - C.x, z = H.z - C.z; const l = Math.hypot(x, z) || 1, far = Math.max(l, 3.3 * size + 2.6); x /= l; z /= l; A.p1 = new THREE.Vector3(C.x + x * far, Math.max(H.y, land.height(C.x + x * far, C.z + z * far) + 2.7 * size), C.z + z * far); A.d1 = new THREE.Vector3(-x, 0.16 + clamp((C.y - A.p1.y) / far, -0.6, 0.4), -z).normalize(); }
      if (t < up + hold) G.fx.part(C, H.x, H.y, H.z, 2.7 * size);
      if (t < up) { const k = t / up, e = 1 - (1 - k) ** 2; tmp.lerpVectors(A.p0, A.p1, e); dir.lerpVectors(A.d0, A.d1, e).normalize(); goTo(tmp); this.open = lerp(this.open, 1.18, 0.4); }
      else if (t < up + hold) { const k = (t - up) / hold, q = Math.sin(k * 21) * (1 - k * 0.5); if (!A.roar) { A.roar = true; G.sfx.roar(G.earAt(H.x, H.z), size); } tmp.copy(A.p1); tmp.x += A.d1.z * q * 0.32 * size; tmp.z -= A.d1.x * q * 0.32 * size; dir.set(A.d1.x + A.d1.z * q * 0.20, A.d1.y + 0.25 * k, A.d1.z - A.d1.x * q * 0.20).normalize(); goTo(tmp); this.open = 1.12 + 0.10 * Math.sin(k * 30); }
      else if (t < up + hold + shut) { const k = (t - up - hold) / shut; dir.lerp(UP, 0.35).normalize(); this.open = lerp(1.1, 0.02, k * k); if (!A.gulp) { A.gulp = true; G.sfx.gulp(G.earAt(H.x, H.z)); this.lump = { s: 0.2, k: 0.42 }; } }
      else { if (!A.shut) { A.shut = true; G.shake(0.6, H.x, H.z); } this.open = 0.03; const u = t - up - hold - shut; if (u > 0.04) back(dt * (8 + 16 * (u - 0.04))); if (u > 0.22 && !A.dust) { A.dust = true; G.fx.dustOff(H.x, land.height(H.x, H.z), H.z, size, 0.3); } if (H.y < land.height(H.x, H.z) - 3 * size || u > 1.6) { A.over = true; land.sink(H.x, H.z, 1.9 * size, 0.7 * size); this.belch(H.x, H.z); } }
    },
    /** and what it did not want comes back up */
    belch(x, z) { const g = land.height(x, z); G.fx.later(0.45, () => { G.sfx.spit(G.earAt(x, z)); G.fx.breach(x, g, z, 0, 0, 0.45 * size); hat(scene, land, G, x, g, z); }); },
    finish() { const A = this.act; own.uBurn.value.y = 0; this.act = null; this.t = 0; this.x = H.x; this.z = H.z; this.yaw = Math.abs(dir.x) + Math.abs(dir.z) > 0.2 && A.type === 'breach' ? Math.atan2(dir.x, dir.z) : this.yaw; this.speed = 5; this.depth = land.height(H.x, H.z) - H.y; this.state = A.bit ? 'search' : this.alert > 0.6 ? 'hunt' : 'search'; if (A.bit) { this.lose(); this.deaf = 2; } if (A.then) A.then(this); if (this.onDone) this.onDone(this, A);
      if (this.act || this.dead || this.dying) return; if (A.bit === 'player') this.missed = 0; else if (A.type === 'breach' && !A.show && !A.bit && G.player.alive) { this.missed++; if (this.pout()) return; } if (A.bit === 'thing') this.more(A); },
    /** throw about whatever is standing where it comes up */
    kickUp(x, y, z, A) { physics.near(x, y, z, 5.2 * size, (T, d, dx, dy, dz) => { if (T.kind === 'worm' || T.held || T.swallowed) return; const f = (1 - d / (5.2 * size)) * 9 * size, m = Math.min(T.mass, 260); T.push(dx / (d + 0.4) * f * m * 0.7, (0.5 + Math.random() * 0.6) * f * m, dz / (d + 0.4) * f * m * 0.7); if (T.def && T.def.boom && f > 6) G.things.hit(T, 5, 'worm'); }); const P = G.player, d = Math.hypot(P.x - x, P.z - z); if (P.alive && d < 5 * rule && P.y - y < 2.2 && d > 1.9 * rule) { const k = 6.5 * Math.min(1.45, size ** 0.4); P.knock((P.x - x) / d * k, 6.5, (P.z - z) / d * k, 18); }; },
    /** close the jaws: the player, or the nearest thing */
    bite(A, r, soft = false) {
      if (A.show || A.bit) return; const P = G.player, c = A.spot || H; if (P.alive && Math.hypot(P.x - c.x, (P.y + 0.7 - Math.max(c.y, P.y)) * 0.8, P.z - c.z) < r * (A.type === 'rear' ? 1 : 1.02) && (A.type === 'rear' || P.y < A.gy + 1.9 * rule)) { A.bit = 'player'; P.taken(this); if (!P.alive) { if (A.type !== 'rear') this.act = { type: 'take', x: H.x, z: H.z, gy: A.gy, t: 0, tell: 0, live: true, out: true, bit: 'player' }; return; } }
      let best = null, bd = r * 1.25; physics.near(c.x, c.y + 0.5, c.z, r * 1.4, (T, d) => { if (T.kind !== 'thing' || T.held || T.swallowed || T.r > 1.05 || T.mass > 420) return; const w = d - (T.lit ? 1 : 0) - (T.tied ? 0.8 : 0); if (w < bd) { bd = w; best = T; } });
      if (best) { A.bit = 'thing'; this.gulp(best); }
    },
    /** greedy: one thing down, and there is another lying right there */
    more(A) { if (kind !== 'dredger' || this.script || (A.helping || 0) >= 2 || this.belly.length) return; let best = null, bd = 9 * size; physics.near(A.x, A.gy + 0.5, A.z, bd, (T, d) => { if (d < bd && this.junk(T) && T.p.y - land.height(T.p.x, T.p.z) < 1.2 && G.world.clear(T.p.x, T.p.z, 1.2 * size)) { bd = d; best = T; } }); if (!best) return; this.snap(best.p.x, best.p.z, { reach: best.r > 0.8 ? 1.6 : 2.2, tell: 0.5 }); this.act.helping = (A.helping || 0) + 1; },
    /** something no chapter needs, that it might eat or bring back up as it pleases */
    junk(T) { return T.kind === 'thing' && !T.held && !T.swallowed && !T.gone && T.mass <= 90 && T.def && !T.def.boom && !T.def.fuel && !T.tied && !(G.L && G.L.stock.some((S) => S.T === T)); },
    gulp(T) { T.swallowed = this; T.group(GROUPS.GHOST); T.body.setBodyType(RAPIER.RigidBodyType.KinematicPositionBased, true); if (T.obj && T.obj.hide && !T.tied) T.obj.hide(); T.held = true; G.sfx.gulp(G.earAt(H.x, H.z)); this.carry = { T, t: 0 }; this.digest(T); },
    solid() {
      for (const B of balls) { spineAt(B.s, a); B.body.setNextKinematicTranslation(a); } for (const B of mids) { spineAt(B.s, a); if (B.s < 0 && !this.above) a.y = -40; B.body.setNextKinematicTranslation(a); }
      if (this.carry) { const c0 = this.carry; c0.t += 1 / 60; const T = c0.T; if (T.gone) this.carry = null; else { at(2.6 * size, a); T.body.setNextKinematicTranslation(a); if (c0.t > (T.tied ? 9 : 1.2) || T.letGo) { if (T.tied && T.tied.list) for (const q of [...T.tied.list]) q.cut(); this.carry = null; if (!this.ptui(T)) T.remove(); } } }
    },
    /** iron, stone, somebody's radio: it does not agree with it, and up it comes. Once each; and never a thing the chapter counts */
    ptui(T) { if (kind !== 'dredger' || this.dying || T.burped || T.mass > 90 || !T.def || T.def.boom || T.def.fuel || T.tied || (G.L && G.L.stock.some((S) => S.T === T)) || this.script || !G.world.clear(this.x, this.z, 1.2 * size)) return false; T.burped = true; const x = this.x, z = this.z, g = land.height(x, z), t = Math.random() * 6.283; T.letGo = false; T.swallowed = null; T.held = false; T.body.setBodyType(RAPIER.RigidBodyType.Dynamic, true); T.group(GROUPS.PROP); T.body.setTranslation({ x, y: g + 1.2, z }, true); T.read(); T.p0 = { ...T.p }; if (T.obj && T.obj.show) T.obj.show(); T.body.setLinvel({ x: Math.cos(t) * 3.5, y: 11, z: Math.sin(t) * 3.5 }, true); T.body.setAngvel({ x: rnd(9), y: rnd(5), z: rnd(9) }, true); G.sfx.spit(G.earAt(x, z)); G.fx.breach(x, g, z, 0, 0, 0.5 * size); land.crater(x, z, 1.2 * size, 0.4 * size); return true; },
    lie(dt) {
      own.uBurn.value.y = Math.max(0, own.uBurn.value.y - dt * 0.55); own.uLump.value.y = 0; own.uSheet.value += (0.45 - own.uSheet.value) * dt * 0.5;
      // each length of it comes down by itself, and heavily
      if (this.t < 7) balls.forEach((B, i) => { const p = B.body.translation(), g = land.height(p.x, p.z), v = B.vy || 0; B.vy = B.body.linvel().y; if (!B.landed && p.y - B.r < g + 0.25 && v < -2.5) { B.landed = true; G.fx.dustOff(p.x, g, p.z, 0.75 * size, 0.36); for (let k = 0; k < 5; k++) G.fx.lump(p.x, g + 0.3, p.z, rnd(5), 3 + Math.random() * 4, rnd(5), (0.05 + Math.random() * 0.16) * size); G.sfx.thud(G.earAt(p.x, p.z), clamp(-v / 7, 0.5, 1.6) * size, 'sand'); G.shake(clamp(-v / 16, 0.15, 0.6) * size, p.x, p.z); land.crater(p.x, p.z, 1.3 * size, 0.28 * size); G.stakes?.knock?.(p.x, p.z, 3.5 * size); } });
      // and then the sand begins to take it back
      if (this.t > 3.4) { if (!this.bed) { this.bed = balls.map((B) => { const p = B.body.translation(), g = land.height(p.x, p.z); B.body.setBodyType(RAPIER.RigidBodyType.KinematicPositionBased, true); return { x: p.x, y: p.y, z: p.z, down: p.y - g < B.r * 1.5 ? clamp(p.y - g + 0.15 * B.r, 0, 1.1 * B.r) : 0, q: false }; }); } const k = smooth(3.4, 9, this.t); balls.forEach((B, i) => { const o = this.bed[i]; B.body.setNextKinematicTranslation({ x: o.x, y: o.y - o.down * k, z: o.z }); if (!o.q && o.down > 0 && this.t > 3.6 + i * 0.22) { o.q = true; const R = B.r * 1.25; land.dig(o.x, o.z, 2.2 * R, (d) => 0.34 * B.r * Math.exp(-(((d - R) / (0.5 * R)) ** 2))); } }); }
      // limp: the mesh follows the balls. Twenty metres of meat does not fly, whatever it was tangled up with when it died
      if (this.t < 6) for (const B of balls) { const v = B.body.linvel(), m = Math.hypot(v.x, v.y, v.z), k = Math.min(1, 9 / (m + 1e-6)); if (k < 1 || v.y > 4.5) B.body.setLinvel({ x: v.x * k, y: Math.min(v.y * k, 4.5), z: v.z * k }, true); }
      const pts = balls.map((B) => { const p = B.body.translation(); return tmp2.clone().set(p.x, p.y, p.z); }); if (this.t > 10) for (const B of balls) if (!B.froze) { B.froze = true; B.body.setLinearDamping(6); B.body.setAngularDamping(6); }
      const L = LEN * size / (NB - 1); for (let i = 0; i < NB; i++) { const s = i * L, f = (s - balls[0].s) / (2.15 * size); if (f <= 0) S1[i].copy(pts[0]).addScaledVector(tmp.subVectors(pts[0], pts[1]).normalize(), -f * 2.15 * size); else if (f >= BALLS - 1) S1[i].copy(pts[BALLS - 1]).addScaledVector(tmp.subVectors(pts[BALLS - 1], pts[BALLS - 2]).normalize(), (f - BALLS + 1) * 2.15 * size).y -= (f - BALLS + 1) * 0.6; else { const k = Math.floor(f), e = f - k; if (this.cut && k + 1 === this.cut) { if (e < 0.5) S1[i].copy(pts[k]).addScaledVector(tmp.subVectors(pts[k], pts[k - 1]), e); else S1[i].copy(pts[k + 1]).addScaledVector(tmp.subVectors(pts[k + 1], pts[k + 2]), 1 - e); } else S1[i].copy(pts[k]).lerp(pts[k + 1], e); } }
      dir.subVectors(S1[0], S1[1]).normalize(); H.copy(S1[0]); this.x = H.x; this.z = H.z; this.open += (0.55 - this.open) * dt * 2; U.uBulge.value[index & 3].w = 0; if (this.t > 1.2 && !this.down) { this.down = true; } if (this.t > 3 && !this.done) { this.done = true; if (G.onDead) G.onDead(this); }
    },

    /** the picture, a of the way between two steps */
    draw(a_) {
      if (!mesh.visible) return; for (let i = 0; i < NB; i++) { tmp.lerpVectors(S0[i], S1[i], a_); spine[i].set(tmp.x, tmp.y, tmp.z, 0); }
      // carry one idea of "up" down the length of it so it never twists
      const u = tmp2.set(0, 1, 0); for (let i = 0; i < NB; i++) { const j = Math.min(i + 1, NB - 1), k = Math.max(i - 1, 0); tmp.set(spine[k].x - spine[j].x, spine[k].y - spine[j].y, spine[k].z - spine[j].z).normalize(); if (i === 0) { if (Math.abs(tmp.y) > 0.92) u.set(-Math.sin(this.yaw), 0.15, -Math.cos(this.yaw)); } u.addScaledVector(tmp, -u.dot(tmp)); if (u.lengthSq() < 1e-4) u.set(0, 0, 1); u.normalize(); ups[i].copy(u); }
      b.copy(dir).normalize(); c.copy(ups[0]).addScaledVector(b, -ups[0].dot(b)).normalize(); a.crossVectors(c, b); mB.makeBasis(a, b, c.negate()); head.quaternion.setFromRotationMatrix(mB); head.position.set(spine[0].x, spine[0].y, spine[0].z).addScaledVector(b, 0.35 * size); own.uHead.value.set(head.position.x, head.position.y, head.position.z, size); own.uLook.value.copy(b);
      if (this.stumps) for (let k = 0; k < 2; k++) { const f = (own.uCut.value + (k ? 1.15 : -1.15)) * (NB - 1) / LEN, i = clamp(Math.floor(f), 1, NB - 3), m = this.stumps[k], p = spine[k ? i + 1 : i], q = spine[k ? i + 2 : i - 1]; m.position.set(p.x, p.y, p.z); m.quaternion.setFromUnitVectors(UP, tmp.set(p.x - q.x, p.y - q.y, p.z - q.z).normalize()); }
      { const k = this.open + 0.03 * Math.sin(own.uBreath.value * 1.7); for (const j of jaws) j.quaternion.setFromAxisAngle(j.userData.axis, k); mouth.open(k); }
    },
    dispose() { if (bare) bare(); mouth.dispose(); for (const j of this.limp || []) physics.unjoint(j); for (const B of [...balls, ...mids]) { physics.owner.delete(B.col.handle); physics.world.removeRigidBody(B.body); } scene.remove(mesh, head); for (const m of this.stumps || []) scene.remove(m); letGo(this); tell(index, 0, 0, 1, 0); mat.dispose(); depth.dispose(); U.uBulge.value[index & 3].set(0, 0, 1, 0); },
  };
  const mB = new THREE.Matrix4(); for (const B of [...balls, ...mids]) physics.owner.get(B.col.handle).worm = W;
  return W.place(W.x, W.z);
}
