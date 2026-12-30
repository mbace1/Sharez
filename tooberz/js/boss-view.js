// MAMA DUCK, to look at (rules: boss.js). A bath duck the size of a van, in a shower cap, with a mother's eyebrows. One
// draw for her, one for what is left of her (hearts over her head), one for the stars, one for the ring she will land in.
import * as THREE from '../vendor/three.module.min.js';
const V = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), M = new THREE.Matrix4(), E = new THREE.Euler();
function merged(list) {                                  // [geometry, colour, x y z, sx sy sz, rx ry rz]
  const P = [], N = [], K = [], c = new THREE.Color();
  for (const [g0, col, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0] of list) {
    const g = (g0.index ? g0.toNonIndexed() : g0.clone()).applyMatrix4(M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(sx, sy, sz))); c.set(col);
    P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) K.push(c.r, c.g, c.b); g.dispose();
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); return g;
}
function duck(phone) {
  const n = phone ? 12 : 22, ball = new THREE.SphereGeometry(1, n, Math.round(n * .7)), cone = new THREE.ConeGeometry(1, 1, n), torus = new THREE.TorusGeometry(1, .16, 8, n), box = new THREE.BoxGeometry(1, 1, 1);
  const Y = '#ffd21f', Y2 = '#ffbe12', O = '#ff7a1f', INK = '#1d1b2a', CAP = '#ff7fb4', W = '#ffffff'; const L = [
    [ball, Y, 0, .75, -.25, 1.95, 1.25, 2.3], [ball, Y, 0, .8, .9, 1.45, 1.2, 1.2], [cone, Y2, 0, 1.6, -2.35, .85, 1.5, .6, -.75], [ball, Y, 0, 2.75, .95, 1.28, 1.2, 1.22],      // body, breast, tail, head
    [ball, O, 0, 2.5, 2.15, .82, .2, .72, .12], [ball, '#e85c10', 0, 2.3, 2.02, .68, .17, .58, .3],                                                     // a beak that has something to say
    [ball, CAP, 0, 3.32, .7, 1.4, .92, 1.36, -.18], [torus, W, 0, 3.12, .82, 1.32, 1.28, 1, Math.PI / 2 - .2], [ball, W, 0, 4.2, .5, .26, .26, .26],      // the shower cap
  ];
  for (const k of [-1, 1]) L.push([ball, W, .5 * k, 2.98, 1.86, .34, .4, .24, 0, .3 * k], [ball, INK, .43 * k, 2.94, 2.07, .16, .2, .1, 0, .2 * k], [ball, W, .49 * k, 3.02, 2.15, .05, .05, .04], [box, INK, .5 * k, 3.36, 2.04, .78, .17, .16, 0, .25 * k, .5 * k],
    [ball, Y2, 1.85 * k, 1, -.35, .36, .78, 1.35, -.2, 0, .18 * k], [ball, '#ff9fa8', .92 * k, 2.6, 1.68, .2, .15, .1, 0, .6 * k]);
  for (const [x, y, z] of [[.6, 3.95, 1.1], [-.55, 4, .9], [0, 3.95, 1.55], [1.1, 3.6, .3], [-1.1, 3.6, .3], [.2, 4.08, .1], [-.4, 3.85, -.2]]) L.push([ball, W, x, y, z, .13, .1, .13]);
  return merged(L);
}
export class BossView {
  constructor(scene, sim, phone) {
    this.sim = sim; const g = this.group = new THREE.Group(); g.visible = false; scene.add(g);
    this.duck = new THREE.Mesh(duck(phone), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .32 })); this.duck.castShadow = !phone;
    const h = merged([[new THREE.SphereGeometry(1, 10, 8), '#ff3b5c', -.12, .1, 0, .17, .17, .1], [new THREE.SphereGeometry(1, 10, 8), '#ff3b5c', .12, .1, 0, .17, .17, .1], [new THREE.ConeGeometry(1, 1, 10), '#ff3b5c', 0, -.13, 0, .26, .38, .1, Math.PI]]);
    this.hearts = new THREE.InstancedMesh(h, new THREE.MeshBasicMaterial({ vertexColors: true }), 8); this.hearts.frustumCulled = false;
    this.stars = new THREE.InstancedMesh(new THREE.OctahedronGeometry(.2), new THREE.MeshBasicMaterial({ color: '#fff27a' }), 5); this.stars.frustumCulled = false;
    this.ring = new THREE.Mesh(new THREE.RingGeometry(.8, 1, 36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff2a3c', transparent: true, opacity: .9, depthTest: false, depthWrite: false })); this.ring.renderOrder = 6;
    this.disc = new THREE.Mesh(new THREE.CircleGeometry(1, 30).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff2a3c', transparent: true, opacity: .3, depthTest: false, depthWrite: false })); this.disc.renderOrder = 5; g.add(this.duck, this.hearts, this.stars, this.ring, this.disc);
  }
  update(eye) {
    const b = this.sim.boss, g = this.group, c = this.sim.clock; if (!(g.visible = !!b?.here)) return;
    const d = this.duck, p = b.phase, sq = p === 'aim' ? .2 * Math.min(1, b.t / .8) + .03 * Math.sin(c * 40) : p === 'fly' ? -.16 : p === 'dizzy' ? .28 * Math.exp(-b.t * 5) * Math.cos(b.t * 22) : .025 * Math.sin(c * 5), k = p === 'gone' ? Math.max(.12, 1 - b.t * .42) : 1, hurt = b.sore > 0 ? b.sore * 2 : 0;
    d.position.set(b.x, b.y - .35, b.z); d.scale.set((1 + sq * .6) * k, (1 - sq) * k, (1 + sq * .6) * k); d.rotation.set(p === 'dizzy' ? .1 * Math.sin(b.t * 6) : p === 'fly' ? -.35 + .9 * b.t : 0, b.yaw, (p === 'dizzy' ? .16 * Math.sin(b.t * 5) : p === 'gone' ? Math.sin(b.t * 13) : 0) + .22 * hurt * Math.sin(c * 45)); d.material.emissive.set('#ff3020').multiplyScalar(.7 * hurt + (p === 'aim' ? .16 + .16 * Math.sin(c * 22) : 0));
    const show = p !== 'gone' && p !== 'sink'; this.hearts.visible = show; this.hearts.count = Math.max(0, Math.min(8, b.hp)); Q.copy(eye.quaternion); for (let i = 0; i < this.hearts.count; i++) { const o = (i - (this.hearts.count - 1) / 2) * .62; V.set(o, 0, 0).applyQuaternion(Q); this.hearts.setMatrixAt(i, M.compose(V.set(b.x + V.x, b.y + 5.1 + V.y, b.z + V.z), Q, S.setScalar(1.05))); } this.hearts.instanceMatrix.needsUpdate = true;
    if (this.stars.visible = p === 'dizzy') { for (let i = 0; i < 5; i++) { const a = i * 1.257 + c * 4; this.stars.setMatrixAt(i, M.compose(V.set(b.x + Math.cos(a) * 1.7, b.y + 4.3 + .15 * Math.sin(a * 2), b.z + Math.sin(a) * 1.7), Q.setFromEuler(E.set(0, a * 2, .4)), S.setScalar(1.2))); } this.stars.instanceMatrix.needsUpdate = true; }
    const m = b.mark; this.ring.visible = this.disc.visible = !!m; if (!m) return; const y = this.sim.water.height(m.x, m.z) + .35, f = p === 'fly' ? 1 : Math.min(1, b.t / 1.15);
    this.ring.position.set(m.x, y, m.z); this.ring.scale.setScalar(3.6 + .25 * Math.sin(c * 16)); this.disc.position.set(m.x, y, m.z); this.disc.scale.setScalar(.2 + 3.3 * f);
  }
  dispose() { this.group.removeFromParent(); for (const m of [this.duck, this.hearts, this.stars, this.ring, this.disc]) { m.geometry.dispose(); m.material.dispose(); m.dispose?.(); } }
}
