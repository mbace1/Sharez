// ---------- the place between two nights ----------
// What stands in the clearing rather than hangs in it: swords with their points in the ground,
// boards nailed to nothing, the well, a broom and a lamp. Only how they look and where they are;
// what a sword does is run.js, what picking it up does is main.js.
import * as THREE from './vendor/three.module.min.js';
import { BARK, COLS, GLOWS, crown, few, ground, limb, scene } from './place.js?v=17';
import { halo, written } from './offers.js?v=17';
import { lone } from './puppet.js?v=17';

const V3 = THREE.Vector3, UP = new V3(0, 1, 0), rnd = i => { const s = Math.sin(i * 127.1) * 43758.5453; return s - Math.floor(s); };
const mat = (color, more) => new THREE.MeshStandardMaterial({ color, roughness: .95, ...more });
const EARTH = mat(0x57463c), STONE = mat(0x77766f, { flatShading: true }), WOOD = mat(0x3d2a1e), HEMP = mat(0x8d7448), TWIG = mat(0x4b3826, { side: THREE.DoubleSide }), IRON = mat(0x1a1716, { roughness: .6 });
const mesh = (g, m, shade = true) => { const o = new THREE.Mesh(g, m); o.castShadow = shade; o.receiveShadow = true; return o; };
const mound = new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(.13, .030, .12);

// a sword in the ground, and what is left when it has been taken: `o` is what offers.js wants of a thing
const RAG = mat(0xa8161f, { side: THREE.DoubleSide, emissive: 0x4a060a, emissiveIntensity: .8 }), rag = (() => { const g = new THREE.PlaneGeometry(.055, .34, 1, 7).translate(0, -.17, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = -p.getY(i); p.setX(i, p.getX(i) * (1 + y * .9) + .10 * y * Math.sin(y * 9)); p.setZ(i, .05 + .06 * Math.sin(y * 11)); } g.computeVertexNormals(); return g; })();
const LIE = .15;          // how much of the blade is under it
export function planted(sword, { x, z, i, yaw, taken }) {
  const g = new THREE.Group(), o = { g, x, z, i, yaw, taken, still: true, r: .4, halo: halo('#ffd08a', 2.3, .42), age: 0 }; g.add(mesh(mound, EARTH));
  if (!taken) { const m = lone(sword), h = m.geometry.hold, down = new V3(.16 * (rnd(i) - .5) - .10, -1, .12 * (rnd(i + 9) - .5)).normalize();
    m.scale.setScalar(1); m.quaternion.setFromUnitVectors(h.u, down); m.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(down, 1.2 + i * .7)); m.position.copy(down).multiplyScalar(LIE - h.half); o.sword = m; g.add(m);
    // a strip of cloth tied under the guard, so that it can be found again
    for (const [a, l] of [[.4, 1], [2.1, .8]]) { const s = mesh(rag, RAG); s.position.copy(down).multiplyScalar(LIE - h.half * 2 + h.half * 2 * .265); s.rotation.y = a + i; s.scale.y = l; g.add(s); } }
  o.halo.position.y = .55; o.halo.visible = !taken; g.add(o.halo); g.position.set(x, ground(x, z), z); return o;
}

// the well: a ring of stones, two posts, a beam with a rope over it, and water that is higher than it should be
export function buildWell(x, z, yaw = 0) {
  const g = new THREE.Group(), stone = new THREE.IcosahedronGeometry(.17, 0); let n = 0;
  for (let row = 0; row < 4; row++) for (let k = 0; k < 13; k++) { const a = (k + row % 2 * .5) / 13 * Math.PI * 2, s = mesh(stone, STONE), j = n++; s.position.set(Math.sin(a) * .70, .10 + row * .155, Math.cos(a) * .70); s.rotation.set(rnd(j) * 6, rnd(j + 50) * 6, rnd(j + 90) * 6); s.scale.set(1.02 + .22 * rnd(j + 3), .78 + .16 * rnd(j + 7), 1.02 + .2 * rnd(j + 5)); g.add(s); }
  const water = new THREE.Mesh(new THREE.CircleGeometry(.62, 24).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x0a1418, roughness: .08, metalness: .4, emissive: 0x2c5560, emissiveIntensity: .55 })); water.position.y = .60; g.add(water);
  for (const s of [-1, 1]) { const p = mesh(new THREE.CylinderGeometry(.055, .07, 1.95, 7), WOOD); p.position.set(s * .86, .97, 0); p.rotation.z = -s * .03; g.add(p); }
  const beam = mesh(new THREE.CylinderGeometry(.06, .06, 2.05, 7), WOOD); beam.rotation.z = Math.PI / 2; beam.position.y = 1.82; g.add(beam);
  for (const s of [-1, 1]) { const r = mesh(new THREE.BoxGeometry(2.4, .045, .78), WOOD); r.position.set(0, 2.10, s * .30); r.rotation.x = s * .62; g.add(r); }
  const rope = mesh(new THREE.CylinderGeometry(.014, .014, .8, 5), HEMP, false), pail = mesh(new THREE.CylinderGeometry(.15, .12, .24, 10, 1, true), Object.assign(WOOD.clone(), { side: THREE.DoubleSide })); rope.position.set(.12, 1.42, 0); pail.position.set(.12, .92, 0); g.add(rope, pail);
  const shine = halo('#8fd6d8', 2.4, .22); shine.position.y = .8; g.add(shine);
  g.position.set(x, ground(x, z) - .03, z); g.rotation.y = yaw; scene.add(g); const c = { x, z, r: .95 }; COLS.push(c);
  return { g, x, z, free() { scene.remove(g); const i = COLS.indexOf(c); if (i >= 0) COLS.splice(i, 1); shine.material.dispose(); } };
}

// twigs tied to the low end of a stick. `tip` is the high one, in the bone that holds it
export function broomOn(pup) {
  const u = pup.tip.clone().normalize(), g = new THREE.Group(), n = 34, P = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 * 5.3, r0 = .012 + .018 * rnd(i), r1 = .05 + .10 * rnd(i + 40), l = .40 + .13 * rnd(i + 80), w = .006, c = Math.cos(a), s = Math.sin(a); P.push(c * r0 - s * w, 0, s * r0 + c * w, c * r0 + s * w, 0, s * r0 - c * w, c * r1, -l, s * r1); }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.computeVertexNormals(); const tie = mesh(new THREE.CylinderGeometry(.034, .040, .07, 9), HEMP); tie.position.y = -.05; g.add(mesh(q, TWIG), tie);
  g.quaternion.setFromUnitVectors(UP, u); g.position.copy(u).multiplyScalar(-.80); pup.bone('sword').add(g); return g;
}

// a paper lamp on the high end of a stick. It hangs by itself, so it swings, and what is left in it is how bright it is
const paper = new THREE.LatheGeometry(Array.from({ length: 9 }, (_, i) => { const u = i / 8; return new THREE.Vector2(.045 + .085 * Math.pow(Math.sin(Math.PI * (.07 + u * .86)), .55), (u - .5) * .30); }), 14);
export class Lamp {
  constructor(pup) { this.pup = pup; this.m = new THREE.MeshStandardMaterial({ color: 0xf0dcb4, emissive: 0xffa84e, emissiveIntensity: 1.6, roughness: .9 }); this.g = new THREE.Group(); this.halo = halo('#ffb45a', 3.4, .5); const cap = mesh(new THREE.CylinderGeometry(.055, .055, .03, 10), IRON), low = cap.clone(); cap.position.y = .15; low.position.y = -.15; this.g.add(mesh(paper, this.m, false), cap, low, this.halo); const cord = mesh(new THREE.CylinderGeometry(.005, .005, .16, 4), HEMP, false); cord.position.y = .24; this.g.add(cord); this.arm = mesh(new THREE.CylinderGeometry(.010, .015, 1, 6).translate(0, .5, 0), WOOD); scene.add(this.g, this.arm); this.o = new V3(); this.d = new V3(); this.k = 1; this.s = new V3(); this.v = new V3(); this.at = new V3(); this.was = null; }
  update(dt, want, t) {
    // a bent stick tied to the top of the straight one holds it out in front of her hat
    const yaw = this.pup.f.yaw, b = this.pup.bone('sword'); b.localToWorld(this.o.copy(this.pup.tip).multiplyScalar(.94)); this.at.copy(this.o).add(this.d.set(Math.sin(yaw) * .62, .30, Math.cos(yaw) * .62)); this.arm.position.copy(this.o); this.d.subVectors(this.at, this.o); this.arm.scale.y = this.d.length(); this.arm.quaternion.setFromUnitVectors(UP, this.d.normalize()); if (!this.was) this.was = this.at.clone(); const l = Math.max(dt, .001);
    this.v.x += (-(this.at.x - this.was.x) / l * 2.2 - this.s.x * 40) * dt - this.v.x * 1.6 * dt; this.v.z += (-(this.at.z - this.was.z) / l * 2.2 - this.s.z * 40) * dt - this.v.z * 1.6 * dt; this.s.addScaledVector(this.v, dt); this.s.clampLength(0, .7); this.was.copy(this.at);
    this.g.position.copy(this.at).add(new V3(this.s.x * .32, -.32, this.s.z * .32)); this.g.rotation.set(this.s.z, 0, -this.s.x); this.k += (want - this.k) * (1 - Math.exp(-6 * dt)); const f = this.k * (.94 + .06 * Math.sin(t * 13) * Math.sin(t * 7.3)); this.m.emissiveIntensity = 1.7 * f; this.halo.material.opacity = .55 * f; this.halo.scale.setScalar(1.6 + 2.2 * f);
  }
  free() { scene.remove(this.g, this.arm); this.m.dispose(); this.halo.material.dispose(); }
}

// ---------- the young tree ----------
// `g` is how much it has been given, from nothing to one. It is always the same tree: what was there is there again, longer and
// thicker, and there is a little more of it. At nothing it is a stick with one flower on it
export class Sapling {
  constructor(x, z, g) { this.x = x; this.z = z; this.col = { x, z, r: .22 }; COLS.push(this.col); this.g = new THREE.Group(); this.g.position.set(x, ground(x, z) - .04, z); scene.add(this.g); this.k = 1; this.t = 0; this.grow(g, true); }
  grow(g, now) {
    this.wipe(); const H = .72 + 2.35 * g, r = .016 + .092 * g, buds = [], P = [], rad = [], at = new V3(), crownAt = new V3(0, H * .72, 0), wood = (p, q, n) => this.g.add(mesh(limb(p, q, n), BARK));
    for (let i = 0; i <= 7; i++) { const u = i / 7; P.push(new V3((Math.sin(u * 2.6 + .3) - .3) * .20 * H * u, H * u * .86, Math.sin(u * 3.9) * .07 * H * u)); rad.push(r * (1 - .66 * u)); } wood(P, rad, 8);
    const spot = u => { const f = Math.min(6.999, u * 7), i = f | 0; return at.lerpVectors(P[i], P[i + 1], f - i).clone(); }, puff = (p, n, w, j) => { for (let i = 0; i < n; i++) { const a = rnd(j * 31 + i) * 6.283, h = rnd(j * 17 + i * 3) * 2 - 1, k = w * rnd(j * 7 + i * 5) ** .55, e = Math.sqrt(1 - h * h), x = p.x + Math.sin(a) * e * k, y = p.y + h * k * .8, z = p.z + Math.cos(a) * e * k; buds.push([x, y, z, .10 + .09 * rnd(i + j) + .05 * g, p.x * .5, crownAt.y - .3, p.z * .5]); } };
    const arms = 1 + Math.round(g * 9);
    for (let j = 0; j < arms; j++) { const u = .96 - .56 * (j * .618 % 1), a = j * 2.4 + .6, l = (.16 + 1.15 * g) * (.7 + .5 * rnd(j + 11)) * (1.25 - u * .45), o = spot(u), p = [o], q = [r * (1 - .66 * u) * .72], up = .75 - .35 * g;
      for (let i = 1; i <= 4; i++) { const v = i / 4, b = a + Math.sin(v * 2.2 + j) * .35; p.push(new V3(o.x + Math.sin(b) * l * v, o.y + l * (up * v - .28 * g * v * v), o.z + Math.cos(b) * l * v)); q.push(q[0] * (1 - .74 * v)); } wood(p, q, 5);
      const n = g < .02 ? (j ? 0 : 1) : Math.round((few ? .6 : 1) * (2 + 17 * g)); if (n) { puff(p[4], n, .05 + .26 * g, j * 3 + 1); if (g > .12) puff(p[3], Math.round(n * .8), .05 + .24 * g, j * 3 + 2); if (g > .4) puff(p[2], Math.round(n * .5), .20 * g, j * 3 + 3); } }
    if (g > .1) puff(P[7], Math.round((few ? .6 : 1) * (4 + 16 * g)), .08 + .26 * g, 99);
    if (buds.length) { this.b = crown(buds); this.g.add(this.b); } this.top = H; this.much = g; if (!now) this.k = 0;
  }
  // it goes up like something that has been waiting
  update(dt) { this.t += dt; if (this.k < 1) { this.k = Math.min(1, this.k + dt / 1.1); const u = this.k, s = 1 - .16 * Math.exp(-5 * u) * Math.cos(u * 13); this.g.scale.set(2 - s, s, 2 - s); } }
  wipe() { for (const m of [...this.g.children]) { this.g.remove(m); m.geometry.dispose(); } this.b = null; }
  free() { this.wipe(); scene.remove(this.g); const i = COLS.indexOf(this.col); if (i >= 0) COLS.splice(i, 1); }
}
// one of the stones round it: what it is for is cut into it, and what has been given to it burns at its foot
const slabs = [0, 1, 2].map(n => { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = .9 + .16 * rnd(Math.round((x * 3 + y * 5 + z * 7) * 40) + n * 9); p.setXYZ(i, x * k * .27, y * k * (.40 + .04 * n) + .30, z * k * .14); } g.computeVertexNormals(); return g; }), wick = new THREE.SphereGeometry(.022, 7, 6), SLAB = mat(0x8c8a84, { flatShading: true }), cold = mat(0x3a3836), hot = new THREE.MeshBasicMaterial({ color: new THREE.Color(4.2, 2.1, .8), fog: false });
export function stone(k, { x, z, i, yaw, lv, most }) {
  const g = new THREE.Group(), o = { g, x, z, i, yaw, still: true, r: .35, halo: halo('#ffcf8a', 1.0 + .35 * lv, .10 + .13 * lv), age: 0 }, s = mesh(slabs[i % 3], SLAB); s.rotation.set(-.10, (rnd(i) - .5) * .5, (rnd(i + 4) - .5) * .16); g.add(s);
  const w = written(k, lv ? '#ffd9a0' : '#e6e0d6', lv ? .5 + .35 * lv : .42); w.position.set(0, .38, .175); w.rotation.set(-.12, 0, 0); w.scale.setScalar(.40); g.add(w);
  for (let j = 0; j < most; j++) { const c = mesh(wick, j < lv ? hot : cold, false); c.position.set((j - (most - 1) / 2) * .14, .045, .26); c.scale.set(1.25, j < lv ? 2.1 : 1, 1.25); g.add(c); }
  o.halo.position.set(0, .16, .16); g.add(o.halo); g.position.set(x, ground(x, z) - .02, z); g.rotation.y = yaw; return o;
}
// ---- a leaning post with whatever people have given you tied to it; the one that is nearest your hand is the one you would take
const POUCH = new THREE.LatheGeometry([[.0, 0], [.055, .005], [.075, .05], [.072, .12], [.045, .155], [.052, .185]].map(([a, b]) => new THREE.Vector2(a, b - .185)), 12);
export function post(list, on, worn, { x, z, i, yaw }) {
  const g = new THREE.Group(), o = { g, x, z, i, yaw, still: true, r: .35, halo: halo(list[on]?.hue || '#ffd08a', 1.5, .30), age: 0 }, p = mesh(new THREE.CylinderGeometry(.035, .05, 1.65, 8).translate(0, .82, 0), WOOD), b = mesh(new THREE.CylinderGeometry(.024, .03, 1.15, 7).rotateZ(Math.PI / 2 - .05).translate(.0, 1.52, 0), WOOD); g.add(p, b);
  list.slice(0, 9).forEach((c, j) => { const here = j === on, n = Math.min(9, list.length), a = here ? 0 : ((j - on + n) % n), X = here ? 0 : (a % 2 ? 1 : -1) * (.10 + .10 * Math.ceil(a / 2)), y = here ? 1.12 : 1.36 - .05 * (a % 3), h = 1.52 - y, m = mesh(POUCH, new THREE.MeshStandardMaterial({ color: new THREE.Color(c.hue || '#a8322c').multiplyScalar(.62), roughness: 1 })), cd = mesh(new THREE.CylinderGeometry(.005, .005, h, 4).translate(0, h / 2, 0), HEMP, false); m.position.set(X, y, here ? .10 : .03); m.scale.setScalar(here ? 1.5 : .85); cd.position.set(X, y, here ? .10 : .03); g.add(m, cd);
    if (here) { const w = written(c.k, worn ? '#ffe9b8' : '#f3e7d2', .55); w.scale.setScalar(.15); w.position.set(X, y - .15, .225); g.add(w); } });
  o.halo.position.set(0, 1.05, .1); g.add(o.halo); g.position.set(x, ground(x, z) - .05, z); g.rotation.set(0, yaw, -.05); return o;
}
// ---- how dark: as many small lanterns on a rope as there are steps, and one is out for every step you take
export function lights(n, most, { x, z, i, yaw }) {
  const g = new THREE.Group(), o = { g, x, z, i, yaw, still: true, r: .4, halo: halo('#ffb45a', 2.4, .10 + .34 * (1 - n / most)), age: 0 }, W = 1.7; for (const s of [-1, 1]) { const p = mesh(new THREE.CylinderGeometry(.03, .045, 1.75, 7).translate(0, .87, 0), WOOD); p.position.x = s * W / 2; p.rotation.z = -s * .05; g.add(p); }
  const line = u => new V3((u - .5) * W * .97, 1.68 - .26 * Math.sin(Math.PI * u), 0), P = Array.from({ length: 9 }, (_, j) => line(j / 8)); g.add(mesh(limb(P, P.map(() => .008), 4), HEMP, false));
  const on = new THREE.MeshStandardMaterial({ color: 0xf0dcb4, emissive: 0xffa84e, emissiveIntensity: 1.5, roughness: .9 }), off = mat(0x4a4038); for (let j = 0; j < most; j++) { const a = line((j + .5) / most), m = mesh(paper, j < n ? off : on, false); m.position.set(a.x, a.y - .10, 0); m.scale.set(.50, .56, .50); g.add(m); }
  o.halo.position.set(0, 1.35, .05); g.add(o.halo); g.position.set(x, ground(x, z) - .04, z); g.rotation.y = yaw; return o;
}
