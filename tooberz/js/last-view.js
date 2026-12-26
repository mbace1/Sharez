// LAST ONE AFLOAT, drawn: where a throw from the bank will come down, lying on the water, and the lens
// of whoever is out: on the river side of them, looking back UP the river at the race coming down it.
// It reads the sim (last.js) and never touches it.
import * as THREE from '../vendor/three.module.min.js';
import { COLORS } from './palette.js?v=25';
import { BANK } from './last.js?v=25';

const N = 30, clamp = (v, a, b) => v < a ? a : v > b ? b : v, SLIDE = 1.1;      // s the old lens stays while you are washed ashore
export const sign = left => left === 1 ? 'LAST ONE AFLOAT' : left + ' GO ON';

// a disc and two rings that lie on the waves: the edge of the splash, and one closing in on it
class Mark {
  constructor(scene) {
    const g = this.g = new THREE.BufferGeometry(), idx = [];
    this.p = new Float32Array((1 + N * 5) * 3); this.c = new Float32Array((1 + N * 5) * 4);
    for (let i = 0; i < N; i++) { const j = (i + 1) % N, a = 1 + i, b = 1 + j; idx.push(0, a, b); for (const r of [1, 3]) { const u = 1 + r * N + i, v = 1 + r * N + j; idx.push(u, u + N, v, v, u + N, v + N); } }
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.c, 4)); g.setIndex(idx);
    this.m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, side: THREE.DoubleSide, toneMapped: false, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }));
    this.m.frustumCulled = false; this.m.renderOrder = 3; scene.add(this.m); this.key = '';
  }
  // k: how much of the flight is left, 1..0; no k: only aiming
  lay(W, x, z, r, color, k) {
    const { p, c } = this, aim = k === undefined, far = aim ? r * .62 : r * (1 + 1.3 * k), R = [r * .86, r * .86, r, far - .08, far + .1], key = color + aim;
    p[0] = x; p[1] = W.height(x, z) + .1; p[2] = z;
    for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, s = Math.sin(a), q = Math.cos(a), y = W.height(x + q * r, z + s * r) + .1; for (let j = 0; j < 5; j++) { const o = (1 + j * N + i) * 3; p[o] = x + q * R[j]; p[o + 1] = j > 2 && !aim ? W.height(x + q * far, z + s * far) + .1 : y; p[o + 2] = z + s * R[j]; } }
    if (key !== this.key) {
      this.key = key; const col = new THREE.Color(color);
      for (let i = 0; i <= N * 5; i++) { const ring = i ? (i - 1) / N | 0 : 0, gap = aim && ring && (i - 1) % N % 5 > 2; col.toArray(c, i * 4); c[i * 4 + 3] = !ring ? (aim ? .1 : .38) : gap ? 0 : aim ? .8 : 1; if (ring > 2) c[i * 4] = c[i * 4 + 1] = c[i * 4 + 2] = 1; }
      this.g.attributes.color.needsUpdate = true;
    }
    this.g.attributes.position.needsUpdate = true; this.m.visible = true;
  }
  free() { this.m.parent?.remove(this.m); this.g.dispose(); this.m.material.dispose(); }
}

export class LastView {
  constructor(view) { this.view = view; this.marks = []; this.n = 0; }
  _next() { return this.marks[this.n++] ||= new Mark(this.view.scene); }
  update() {
    const S = this.view.sim, W = S.water, r = BANK.splat[S.scuffle ? 1 : 0], col = t => COLORS[t.color % COLORS.length]; this.n = 0;
    for (const h of S.shots) if (h.lob) this._next().lay(W, h.tx, h.tz, r, col(h.owner), clamp(1 - h.age / h.T, 0, 1));
    if (S.phase === 'run') for (const t of S.tubers) if (t.bank && !t.bot && t.bank.at.ok && t.item) this._next().lay(W, t.bank.at.x, t.bank.at.z, r, col(t));
    for (let i = this.n; i < this.marks.length; i++) this.marks[i].m.visible = false;
  }
  free() { for (const m of this.marks) m.free(); this.marks = []; }
}

/** Whoever is out looks back up the river, once they have bounced past the one they are aiming at. Until
    then their old lens goes along the bank with them. `eye`: a lens that has turned stays turned. */
export function ashore(sim, t, eye) {
  if (!t?.out || sim.phase !== 'run') return false; if (eye.bank === t.id) return true;
  const o = sim.tubers[t.bank.target], on = sim.time - t.outT;
  return on > SLIDE && (!o || t.bank.s > o.s + 4 || on > 7);
}

// The lens stands on the river side of them, further down it, and looks between them and the one they are
// after: both are in a wide picture. In a tall one there is only room for the one they are after.
export function bankSeat(v, tu, dt, t) {
  const S = v.sim, R = S.river, W = S.water, b = tu.bank, E = v.eye, first = E.bank !== tu.id, e = k => first ? 1 : 1 - Math.exp(-dt * k), p = tu.rider.translation(), C = v.camera;
  const o = S.tubers[b.target], q = o && !o.finished ? o.rider.translation() : { x: R.cx(b.s - 14), y: R.surfY(b.s - 14) + .4, z: 14 - b.s }, tall = v.tall ?? (C.aspect < 1 ? 1 : 0);
  E.bank = tu.id; E.turned = true; v.chasing = true; v.rush += (0 - v.rush) * e(2);
  // it moves along with them, and only the difference is eased
  if (!first) { v.focus.z -= b.v * dt; v.focus.x += R.dcx(b.s) * b.v * dt; }
  v.focus.x += (p.x - v.focus.x) * e(6); v.focus.z += (p.z - v.focus.z) * e(8); v.focus.y += (b.y - v.focus.y) * e(4);
  // on a wide old river a tall picture has room for both only from behind their shoulder; in the canyon there is a wall there
  const over = C.aspect < 1 && !R.canyon, h = v.head; let x, z;
  if (over) { const wx = q.x - v.focus.x, wz = q.z - v.focus.z, wl = Math.hypot(wx, wz) || 1; turnTo(h, wx / wl, wz / wl, e(3)); x = v.focus.x - h.x * 5.4 - h.z * 1.3; z = v.focus.z - h.z * 5.4 + h.x * 1.3; }
  else { const s = -v.focus.z + 4.9 + 4.6 * tall, hw = R.halfW(s) - 1; z = -s; x = R.cx(s) + clamp(v.focus.x - R.cx(-v.focus.z), -hw, hw); }
  const floor = Math.max(W.height(x, z), over ? R.ground(x, z) : -99) + .9, want = Math.max(v.focus.y + 2.2 + .9 * tall, floor, q.y + 1.3), y0 = C.position.y;     // from under a drop it rises to see over the lip
  C.position.set(x, Math.max(floor - .3, first ? want : y0 + (want - y0) * e(4)), z);
  if (!over) { const ux = v.focus.x - x, uz = v.focus.z - z, ul = Math.hypot(ux, uz) || 1, wx = q.x - x, wz = q.z - z, wl = Math.hypot(wx, wz) || 1, k = .62 + .06 * tall; turnTo(h, ux / ul * (1 - k) + wx / wl * k, uz / ul * (1 - k) + wz / wl * k, e(3)); }
  v.yaw = Math.atan2(h.x, -h.z);
  v.shake = Math.max(0, v.shake - dt * 1.6); const j = v.shakeOn ? v.shake * v.shake * .4 : 0, m = 11, ly = v.focus.y + .6 + clamp(q.y - v.focus.y, -3, 3) * .5;
  v.lookY = first ? ly : v.lookY + (ly - v.lookY) * e(5);
  C.up.set(0, 1, 0); C.lookAt(x + h.x * m + Math.sin(t * 61) * j, v.lookY + Math.cos(t * 47) * j, z + h.z * m);
  E.sheet = z + 62;                                      // the water is laid out from up there
}
const turnTo = (h, x, z, k) => { h.x += (x - h.x) * k; h.z += (z - h.z) * k; h.y = 0; if (h.lengthSq() < .05) h.set(0, 0, 1); h.normalize(); };
