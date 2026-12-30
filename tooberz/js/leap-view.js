// THE LEAP, to look at (rules: leap.js): three blown-up rings floating where you come down, and a mark on the water under
// whoever is in the air, for where that will be. Two draws. Both kinds of 3D use it.
import * as THREE from '../vendor/three.module.min.js';
const V = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), M = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0);
function striped(r, tube, n, a, b) {
  const g = new THREE.TorusGeometry(r, tube, 8, 40).rotateX(Math.PI / 2), p = g.attributes.position, c = new Float32Array(p.count * 3), A = new THREE.Color(a), B = new THREE.Color(b);
  for (let i = 0; i < p.count; i++) { const k = Math.floor((Math.atan2(p.getZ(i), p.getX(i)) / (2 * Math.PI) + 1) * n) % 2 ? A : B; c.set([k.r, k.g, k.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}
export class LeapView {
  constructor(scene, sim) {
    this.sim = sim; this.at = sim.leap.at; const n = this.at.rings.length; this.hit = this.at.rings.map(() => 9);
    this.rings = new THREE.InstancedMesh(striped(2.75, .42, 8, '#ff3f8e', '#ffd23a'), new THREE.MeshBasicMaterial({ vertexColors: true, fog: true }), n); this.rings.frustumCulled = false;
    this.mark = new THREE.Mesh(new THREE.RingGeometry(.95, 1.35, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#12233f', transparent: true, opacity: .8, depthTest: false, depthWrite: false })); this.mark.renderOrder = 6; this.mark.visible = false;
    this.group = new THREE.Group(); this.group.add(this.rings, this.mark); scene.add(this.group);
  }
  event(e) { if (e.t !== 'leap' || e.what !== 'bull') return; const u = e.x - this.sim.river.cx(-e.z); let k = 0; this.at.rings.forEach((r, i) => { if (Math.abs(r - u) < Math.abs(this.at.rings[k] - u)) k = i; }); this.hit[k] = 0; }
  /** me: whose landing to show */
  update(me, dt) {
    const { at, sim } = this, R = sim.river, W = sim.water, near = sim.leadS > at.to - 170; this.group.visible = near; if (!near) return;
    at.rings.forEach((u, i) => { const h = this.hit[i] = Math.min(9, this.hit[i] + dt), x = R.cx(at.to) + u, z = -at.to, y = (W.height(x, z - 2) + W.height(x, z + 2) + W.height(x - 2, z) + W.height(x + 2, z)) / 4 + .28;
      const k = h < .25 ? 1 + 1.6 * h : h < .6 ? 1.4 * (1 - (h - .25) / .35) + .01 : h < 2.4 ? .01 : Math.min(1, (h - 2.4) * 2 + .01); M.compose(V.set(x, y, z), Q.setFromAxisAngle(UP, sim.clock * .5 + i), S.setScalar(k)); this.rings.setMatrixAt(i, M); }); this.rings.instanceMatrix.needsUpdate = true;
    this.mark.visible = !!me?.leap && me.seated; if (!this.mark.visible) return;
    const b = me.tube.body, p = b.translation(), v = b.linvel(); let s = -p.z, y = p.y, x = p.x, vy = v.y, t = 0; for (; t < 4 && y > R.surfY(s) + .4; t += .05) { vy = Math.max(vy - 14 * .05, -11); y += vy * .05; s -= v.z * .05; x += v.x * .05 * Math.exp(-t * 1.8); }
    const hw = R.halfW(s) - 1.5, c = R.cx(s); x = Math.max(c - hw, Math.min(c + hw, x)); this.mark.position.set(x, W.height(x, -s) + .3, -s); this.mark.scale.setScalar(1 + .12 * Math.sin(sim.clock * 9));
  }
  dispose() { this.group.removeFromParent(); this.rings.geometry.dispose(); this.rings.material.dispose(); this.rings.dispose(); this.mark.geometry.dispose(); this.mark.material.dispose(); }
}
