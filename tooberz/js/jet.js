// THE WATER ITSELF (v35): what comes out of the World Tour's water gun. Every drop leaves the nozzle and flies,
// so the arc bends when you swing it, starts at the gun and lets go at the end. It reads the sim (hose.js) and
// never writes to it. Two meshes a rider, a bright middle inside a blue skin, only while there is water in the air.
import * as THREE from '../vendor/three.module.min.js';

const SEG = 18, SIDES = 7, SPEED = 14, FALL = 26, LIFE = .9;       // slow and high: from behind you, water that flew straight was hidden by your own head
const a = new THREE.Vector3(), OUT = new THREE.Vector3(0, -1, 0);
const clamp = (v, lo, hi) => v < lo ? lo : v > hi ? hi : v;

export class Jet {
  constructor(add) {
    const tube = m => {
      const g = new THREE.BufferGeometry(), ix = [];
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((SEG + 1) * SIDES * 3), 3).setUsage(THREE.DynamicDrawUsage));
      for (let i = 0; i < SEG; i++) for (let j = 0; j < SIDES; j++) { const p = i * SIDES + j, r = i * SIDES + (j + 1) % SIDES; ix.push(p, r, p + SIDES, r, r + SIDES, p + SIDES); }
      g.setIndex(ix); const o = add(new THREE.Mesh(g, m)); o.frustumCulled = o.visible = false; return o;
    };
    this.core = tube(new THREE.MeshBasicMaterial({ color: '#f4fdff', side: THREE.DoubleSide }));
    this.skin = tube(new THREE.MeshBasicMaterial({ color: '#45b4ff', transparent: true, opacity: .62, side: THREE.DoubleSide, depthWrite: false }));
    this.core.renderOrder = 1; this.skin.renderOrder = 2;
    this.drops = []; this.pts = Array.from({ length: SEG + 1 }, () => ({ x: 0, y: 0, z: 0, r: 0 })); this.spat = 0;
  }
  /** v: the rider as drawn, tu: the rider in the sim, nozzle: how far down the arm the water comes out */
  update(view, v, tu, dt, t, nozzle = 1.02) {
    const D = this.drops, W = view.sim.water, on = tu.squirting && tu.jet && v.g.visible;
    for (const d of D) { d.age += dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; d.vy -= FALL * dt; }
    if (on) {
      a.set(0, -nozzle, 0).applyQuaternion(v.arms[1].quaternion).add(v.arms[1].position);
      const rv = tu.rider.linvel(), hit = tu.jet.hit, q = hit && hit.rider.translation(), fly = (q ? Math.max(1.6, tu.jet.d) : 8.5) / SPEED, vy0 = ((q ? q.y + .35 : a.y - .6) - a.y) / fly + FALL * fly / 2;
      let dx = tu.aim.x, dz = tu.aim.z; if (q) { dx = q.x - a.x; dz = q.z - a.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; }
      const n = clamp(Math.round(dt * 60), 1, 6), wob = Math.sin(t * 47) * .012;
      for (let i = 0; i < n; i++) { const k = (n - 1 - i) / n * dt, vx = (dx - dz * wob) * SPEED + rv.x, vz = (dz + dx * wob) * SPEED + rv.z, vy = vy0 + rv.y * .3; D.unshift({ x: a.x + vx * k, y: a.y + vy * k, z: a.z + vz * k, vx, vy, vz, age: k, len: q ? tu.jet.d : 99, fresh: true, thick: .85 + .3 * Math.random() }); }
      this.nose = { x: a.x, y: a.y, z: a.z };
    } else if (D.length) D[0].fresh = false;
    // it ends where it hits somebody, or the river
    let end = null, keep = 0;
    for (; keep < D.length; keep++) { const d = D[keep], gone = d.age * SPEED > d.len || d.age > LIFE, wet = d.y < W.height(d.x, d.z); if (gone || wet) { end = d; end.wet = wet; break; } }
    if (end) this._spat(view, end, dt); D.length = keep;
    const show = this.core.visible = this.skin.visible = D.length > 2; if (!show) return;
    // the drops, evenly spaced along
    const P = this.pts, n = D.length - 1;
    for (let i = 0; i <= SEG; i++) { const f = i / SEG * n, k = Math.min(n - 1, f | 0), u = f - k, p = D[k], q = D[k + 1], w = i / SEG, o = P[i];
      o.x = p.x + (q.x - p.x) * u; o.y = p.y + (q.y - p.y) * u; o.z = p.z + (q.z - p.z) * u;
      o.r = (.075 + .13 * w) * (p.thick + (q.thick - p.thick) * u) * (1 + .22 * Math.sin(w * 22 - t * 46)) * (!on && i < 3 ? .3 * i + .1 : 1); }
    this._draw(this.core, .52); this._draw(this.skin, 1.25);
  }
  _spat(view, d, dt) {
    if ((this.spat -= dt) > 0) return; this.spat = .028;
    view.burst(d.x, d.y + .1, d.z, view.phone ? 3 : 5, d.wet ? 1.8 : 3.1, .11, '#dff6ff'); if (!d.wet) view.burst(d.x, d.y + .15, d.z, 2, 2.2, .075, '#45b4ff');
  }
  _draw(o, k) {
    const A = o.geometry.attributes.position, p = this.pts; let j = 0;
    for (let i = 0; i <= SEG; i++) {
      const m = p[Math.max(0, i - 1)], n = p[Math.min(SEG, i + 1)], x = n.x - m.x, y = n.y - m.y, z = n.z - m.z, l = Math.hypot(x, z) || 1e-6, L = Math.hypot(l, y) || 1e-6, r = p[i].r * k;
      const sx = z / l, sz = -x / l, ux = -y * x / l / L, uy = l / L, uz = -y * z / l / L;
      for (let s = 0; s < SIDES; s++) { const w = s / SIDES * Math.PI * 2, c = Math.cos(w) * r, e = Math.sin(w) * r; A.array[j++] = p[i].x + sx * c + ux * e; A.array[j++] = p[i].y + uy * e; A.array[j++] = p[i].z + sz * c + uz * e; }
    }
    A.needsUpdate = true;
  }
}
