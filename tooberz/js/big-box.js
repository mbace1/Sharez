// THE BIG TOYS, DRAWN (rules: big-toys.js): what is in the hand goes with the crew's one draw; a ball on the water is
// one draw for both there may be, and the whirlpools one each while they last. Reads the sim, never writes to it.
import * as THREE from '../vendor/three.module.min.js';
import { BEACH, PLUG } from './big-toys.js?v=60';
const INK = '#2b2229', IRON = '#5b6c8c', LIGHT = '#8fa6c8', PANELS = ['#ff5d8f', '#ffffff', '#ffd23f', '#ffffff', '#3fa7ff', '#ffffff'], TAU = Math.PI * 2, HIDE = new THREE.Matrix4().makeScale(0, 0, 0), M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), ONE = new THREE.Vector3(1, 1, 1), C = new THREE.Color();

export class BigBox {
  constructor(view, add, merge, at) {
    this.view = view; const few = view.phone, box = (x, y, z, w, h, d, c, rz = 0) => [new THREE.BoxGeometry(w, h, d), c, at(x, y, z, 1, 1, 1, 0, rz)], cyl = (r, R, h, n) => new THREE.CylinderGeometry(r, R, h, few ? Math.ceil(n * .66) : n);
    const horn = new THREE.ConeGeometry(.15, .5, few ? 6 : 9); horn.rotateZ(-Math.PI / 2);
    const slices = (r, n, m) => Array.from({ length: 6 }, (_, i) => [new THREE.SphereGeometry(r, Math.max(1, n / 6 | 0), m, i * TAU / 6, TAU / 6), PANELS[i], null]).concat([[new THREE.SphereGeometry(r * 1.01, few ? 8 : 12, 2, 0, TAU, 0, .3), '#ffffff', null], [new THREE.SphereGeometry(r * 1.01, few ? 8 : 12, 2, 0, TAU, Math.PI - .3, .3), '#ffffff', null]]);
    const chain = Array.from({ length: 6 }, (_, i) => { const g = new THREE.TorusGeometry(.045, .016, 4, few ? 6 : 8); g.rotateY(i % 2 ? Math.PI / 2 : 0); return [g, '#dfe7f0', at(0, -.08 - .075 * i, 0)]; });
    this.G = {
      // it stands on the fist, foot down, whichever way the arm is
      anvil: merge([box(0, .07, 0, .62, .13, .42, IRON), box(0, .24, 0, .3, .24, .26, IRON), box(0, .48, 0, .72, .26, .38, IRON), box(0, .625, 0, .74, .035, .4, LIGHT), [horn, IRON, at(.58, .49, 0)], box(0, .48, .195, .4, .13, .012, '#ffd23f'), box(0, .48, -.195, .4, .13, .012, '#ffd23f')]),
      plug: merge([...chain, [new THREE.LatheGeometry([[0, -.13], [.23, -.13], [.27, -.06], [.3, .02], [.36, .05], [.34, .11], [0, .13]].map(q => new THREE.Vector2(...q)), few ? 10 : 18), '#f0374a', at(0, -.68, 0)], [new THREE.TorusGeometry(.25, .025, 4, few ? 10 : 18).rotateX(Math.PI / 2), '#ff9aa4', at(0, -.565, 0)]]),
      beach: merge(slices(.3, 18, few ? 6 : 9).map(([g, c]) => [g, c, at(0, -.42, 0)])),
    };
    this.balls = add(new THREE.InstancedMesh(merge(slices(BEACH.r, few ? 18 : 30, few ? 8 : 14)), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .32 }), BEACH.most)); this.balls.castShadow = true; this.balls.frustumCulled = false; this.balls.visible = false; this.balls.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    // a whirlpool lies on the water: rings of points at the water's own height, dark in the middle, foam winding in
    this.rings = few ? 5 : 7; this.segs = few ? 18 : 28; const n = (this.rings + 1) * this.segs, ix = [];
    for (let r = 0; r < this.rings; r++) for (let i = 0; i < this.segs; i++) { const a = r * this.segs + i, b = r * this.segs + (i + 1) % this.segs, c = a + this.segs, d = b + this.segs; ix.push(a, b, c, b, d, c); }
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -40 });
    this.whirls = Array.from({ length: PLUG.most }, () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage)); g.setIndex(ix); const m = add(new THREE.Mesh(g, mat)); m.frustumCulled = false; m.visible = false; m.renderOrder = 3; return m; });
  }
  hand(held) { const o = {}; for (const k in this.G) { const m = o[k] = new THREE.Mesh(this.G[k], this.view.vcMat); m.castShadow = true; m.visible = false; held.add(m); } return o; }
  hold(o, tu) { const k = tu.anvil ? 'anvil' : tu.item?.kind; for (const n in this.G) o[n].visible = k === n; if (k === 'anvil') { const a = o.anvil; a.position.set(0, -.12, 0); a.parent.getWorldQuaternion(Q); a.quaternion.copy(Q).invert(); a.scale.setScalar(tu.anvil ? 1.5 : 1.05); } }
  update(t) {
    const big = this.view.sim.scuffle.extra.big, B = this.balls, W = this.view.sim.water; B.visible = big.balls.length > 0;
    for (let i = 0; i < BEACH.most; i++) { const b = big.balls[i]; if (b) { const p = b.body.translation(), q = b.body.rotation(), k = Math.min(1, .35 + b.age * 5); B.setMatrixAt(i, M.compose(P.set(p.x, p.y, p.z), Q.set(q.x, q.y, q.z, q.w), ONE.setScalar(k))); } else B.setMatrixAt(i, HIDE); } if (B.visible) B.instanceMatrix.needsUpdate = true;
    this.whirls.forEach((m, n) => {
      const w = big.pools[n]; m.visible = !!w; if (!w) return; const A = m.geometry.attributes.position.array, K = m.geometry.attributes.color.array, on = Math.min(1, w.age * 2.5) * Math.min(1, (PLUG.last - w.age) * 2); let k = 0, c = 0;
      for (let r = 0; r <= this.rings; r++) { const f = r / this.rings, R = PLUG.r * f * (.3 + .7 * on);
        for (let i = 0; i < this.segs; i++) { const a = i / this.segs * TAU, x = w.x + Math.cos(a) * R, z = w.z + Math.sin(a) * R, arm = Math.sin(3 * a - t * 9 + f * 9), foam = arm > .25 && f > .15 ? 1 : 0; A[k++] = x; A[k++] = W.height(x, z) + .06 + .1 * f; A[k++] = z;
          C.set(foam ? '#ffffff' : f < .3 ? '#0b4a63' : '#2fb6cf'); K[c++] = C.r; K[c++] = C.g; K[c++] = C.b; K[c++] = on * (f < .3 ? .92 : foam ? .95 : .5) * (r === this.rings ? 0 : 1); } }
      m.geometry.attributes.position.needsUpdate = m.geometry.attributes.color.needsUpdate = true; const a = Math.random() * TAU, R = 1 + Math.random() * 3; if (Math.random() < .5) this.view.burst(w.x + Math.cos(a) * R, W.height(w.x, w.z) + .1, w.z + Math.sin(a) * R, 1, 1.4, .1, '#ffffff');
    });
  }
}
