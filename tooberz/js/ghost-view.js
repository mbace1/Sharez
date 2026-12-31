// The ghost, to look at (what it does: ghost.js). A bed sheet with two holes in it, sitting in a swim ring: one draw,
// see-through, and fainter the nearer it is to you, so that it is never what you cannot see past.
import * as THREE from '../vendor/three.module.min.js';
import { where } from './ghost.js?v=58';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), { sin, cos, PI } = Math;

function sheet(phone) {
  const P = [], N = [], K = [], c = new THREE.Color(), put = (g0, col) => { const g = g0.index ? g0.toNonIndexed() : g0; g.computeVertexNormals(); c.set(col); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) K.push(c.r, c.g, c.b); };
  const n = phone ? 20 : 36, rows = phone ? 9 : 14, V = [], I = [];
  // over the head, over the shoulders, and out over the ring in folds
  for (let j = 0; j <= rows; j++) { const f = j / rows, y = f < .4 ? 1.14 + .36 * cos(f / .4 * PI / 2) : 1.14 - (f - .4) / .6 * .92, r = f < .4 ? .37 * sin(f / .4 * PI / 2) : .37 + .06 * sin((f - .4) / .6 * PI) + .30 * ((f - .4) / .6) ** 2, w = Math.max(0, f - .5) * 2; for (let i = 0; i <= n; i++) { const a = i / n * PI * 2, q = r * (1 + .11 * w * sin(a * 7)); V.push(cos(a) * q, y + .05 * w * sin(a * 7 + 1), sin(a) * q); } }
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const cloth = new THREE.BufferGeometry(); cloth.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); cloth.setIndex(I); put(cloth, '#ffffff');
  for (const k of [-1, 1]) { put(new THREE.SphereGeometry(1, 10, 8).scale(.075, .115, .04).translate(.135 * k, 1.17, .355), '#2b2145'); put(new THREE.SphereGeometry(1, 8, 6).scale(.13, .09, .09).translate(.52 * k, .78, .2), '#ffffff'); }
  put(new THREE.SphereGeometry(1, 10, 8).scale(.055, .075, .04).translate(0, .97, .385), '#2b2145');
  put(new THREE.TorusGeometry(.72, .26, phone ? 8 : 12, phone ? 24 : 36).rotateX(PI / 2), '#a9d4ff');
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); return g;
}
export class GhostView {
  constructor(scene, sim, run, phone) {
    this.sim = sim; this.run = run; this.on = true;
    this.mesh = new THREE.Mesh(sheet(phone), new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: .5, roughness: .9, emissive: '#7fb4ff', emissiveIntensity: .22 })); this.mesh.renderOrder = 4; this.mesh.frustumCulled = false; this.mesh.rotation.order = 'YXZ'; scene.add(this.mesh);
  }
  update(t) {
    const { sim, run, mesh: m } = this, over = sim.time - run.time; if (!(m.visible = this.on && over < 1.6 && sim.phase !== 'done')) return;
    const q = where(run, sim.time), R = sim.river, x = R.cx(q.s) + q.u, z = -q.s, y = sim.water.height(x, z) + Math.max(-.1, q.h) - .3, me = sim.tubers[0].rider.translation(), far = Math.hypot(me.x - x, me.z - z);
    m.position.set(x, y + .05 * sin(t * 2.6), z);
    // it likes to see who is after it
    m.rotation.set(.08 * sin(t * 2.1), Math.atan2(me.x - x, me.z - z) + .12 * sin(t * 1.3), .1 * sin(t * 1.7));
    m.material.opacity = (.12 + .46 * clamp((far - 1) / 2.4, 0, 1)) * clamp(1.6 - over, 0, 1);
  }
  dispose() { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}
