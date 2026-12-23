// PANES — two to four people on one screen, in the canyon. Three prototypes, picked by the address:
//   ?couch=split    everybody has the one-player chase camera in a pane of their own
//   ?couch=shared   one low lens behind the group, that backs off and rises only as far as it must
//   ?couch=mix      shared while they are together, split while they are not
// Without the switch none of this runs. Only looks: the sim never hears of it.
//
// The world is brought up to date once a frame. What depends on WHERE YOU LOOK FROM lives in an
// Eye, and the view reads whichever Eye it has been handed.

import * as THREE from '../vendor/three.module.min.js';
import { createPost } from './post.js?v=18';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k), DEG = Math.PI / 180;
const REACH = 26;                 // metres of river the shared lens will try to hold
const PART = 13, MEET = 9.5;      // mix: apart beyond the first, together inside the second
const HOLD = 1.6, SLIDE = .65;    // seconds between changes of mind, and seconds a change takes
const tmp = new THREE.Vector3();

export const EYE = ['camera', 'focus', 'head', 'yaw', 'chasing', 'rush', 'lookY', 'wet', 'fov0', 'fovAt', 'spread', 'shake', 'kick', 'tall', 'mine'];
export class Eye {
  constructor() {
    this.camera = new THREE.PerspectiveCamera(45, 1, .5, 190); this.focus = new THREE.Vector3(); this.head = new THREE.Vector3(0, 0, -1);
    this.yaw = 0; this.chasing = false; this.rush = 0; this.lookY = 0; this.wet = 0; this.fov0 = 45; this.fovAt = undefined; this.spread = undefined;
    this.shake = 0; this.kick = 0;
    this.tall = undefined;        // 0..1, how much of the portrait framing to use; unset: ask the aspect
    this.mine = -1;               // whose eye this is: everybody else may be hidden when they sit on the lens
  }
}

export class Panes {
  static wanted() { const m = new URLSearchParams(location.search).get('couch'); return ['split', 'shared', 'mix'].includes(m) ? m : ''; }
  constructor(view, mode) {
    this.view = view; this.mode = mode; this.main = view.eye;
    this.own = [0, 1, 2, 3].map(() => new Eye()); this.lens = [0, 1, 2, 3].map(() => new Eye()); this.group = new Eye();
    this.post = null; this.on = false; this.people = []; this.rects = []; this.apart = 0; this.want = 0; this.since = 9;
    this.stats = null;
  }
  begin(sim) {
    this.on = false; this.apart = this.want = this.mode === 'split' ? 1 : 0; this.since = 9; this.slid = null; this.view.eye = this.main; this.spots = this.lenses = null;
    this.people = sim.river.canyon ? sim.tubers.filter(t => !t.bot).map(t => t.id) : [];
    for (const e of [...this.own, ...this.lens, this.group]) { e.chasing = false; e.fovAt = undefined; e.wet = e.shake = e.kick = e.rush = 0; e.head.set(0, 0, -1); }
    this.resize();
  }
  resize() {
    const v = this.view, W = this.W = v.host.clientWidth || innerWidth, H = this.H = v.host.clientHeight || innerHeight, n = this.people.length;
    const two = n < 3, wide = W >= H, w = two && !wide ? W : W / 2, h = two && wide ? H : H / 2;
    this.rects = Array.from({ length: n }, (_, i) => ({ x: two && !wide ? 0 : i % 2 * w, y: two ? (wide ? 0 : i * h) : (i >> 1) * h, w, h }));
    const shape = (e, a) => { e.camera.aspect = a; e.tall = clamp((1.3 - a) / .75, 0, 1); e.fov0 = 45 + 17 * e.tall; e.camera.updateProjectionMatrix(); };
    for (const e of [...this.own, ...this.lens]) shape(e, w / h);
    shape(this.group, W / H);
    if (v.post && n > 1 && this.mode !== 'shared') {        // every pane is the same size, so one finishing pass serves them all
      this.post ||= createPost(v.renderer, { mobile: false });
      const r = v.renderer.getPixelRatio(); this.post.resize(Math.round(w * r), Math.round(h * r));
    }
  }
  /** is the couch camera in charge this frame? The fly-in, the winner and the podium keep the old one. */
  live() {
    const s = this.view.sim, T = s.tubers, was = this.on;
    this.on = this.people.length > 1 && (s.phase === 'run' || s.phase === 'count' && s.countT > 0 && s.countT <= 1.05) && this.people.some(i => !T[i].finished);
    if (was && !this.on) { this.view.eye = this.main; this.main.chasing = false; this.spots = this.lenses = null; }
    return this.on;
  }
  // once you are in, your pane goes to watch somebody who is still racing
  _who(i) {
    const s = this.view.sim, T = s.tubers, me = T[this.people[i]];
    if (!me.finished || s.time - me.finishT < 2.5) return me;
    return T[this.people.find(k => !T[k].finished)] || me;
  }

  // ── where everybody looks from ───────────────────────────────────────────
  follow(dt, t) {
    const v = this.view, T = v.sim.tubers, n = this.people.length;
    const P = this.people.filter(i => !T[i].finished).map(i => T[i].rider.translation());
    let gap = 0; for (const a of P) for (const b of P) gap = Math.max(gap, Math.hypot(a.x - b.x, a.z - b.z));
    this.gap = gap;
    if (this.mode === 'mix') {
      this.since += dt;
      const want = this.want ? (gap < MEET ? 0 : 1) : (gap > PART ? 1 : 0);
      if (want !== this.want && this.since > HOLD) { this.want = want; this.since = 0; }
      this.apart = clamp(this.apart + (this.want ? dt : -dt) / SLIDE, 0, 1);
    }
    if (this.apart < 1) this._group(dt, t); else this.group.chasing = false;       // it starts afresh when they meet again
    if (this.apart > 0) for (let i = 0; i < n; i++) {
      const e = v.eye = this.own[i], who = this._who(i);
      if (e.mine !== who.id) e.chasing = false;             // a new subject is a cut, not a flight up the river
      e.mine = who.id; v._chase(who, dt, t); v._fov(dt);
      if (this.apart < 1) this._between(i, ease(this.apart), dt);
    } else for (const e of this.own) e.chasing = false;
    // what is drawn, rearmost first: a sheet of water or a shadow can then serve the next one too
    const k = this.apart;
    this.shown = k <= 0 ? [{ e: this.group, r: { x: 0, y: 0, w: this.W, h: this.H }, who: -1 }] : this.rects.map((r, i) => ({ e: k < 1 ? this.lens[i] : this.own[i], r, who: this.people[i] }));
    this.order = [...this.shown].sort((a, b) => b.e.camera.position.z - a.e.camera.position.z);
    // the world's own eye stands in the middle of them: weather, sound and far-away culling go by it
    const m = v.eye = this.main; m.focus.set(0, 0, 0); m.camera.position.set(0, 0, 0);
    for (const { e } of this.shown) { m.focus.addScaledVector(e.focus, 1 / this.shown.length); m.camera.position.addScaledVector(e.camera.position, 1 / this.shown.length); }
    m.camera.quaternion.copy(this.shown[0].e.camera.quaternion); m.camera.updateMatrixWorld(); m.chasing = true; m.fovAt = this.shown[0].e.fovAt;
    this.lenses = this.shown.map(o => o.e.camera);
    this.spots = []; for (const o of this.order) if (this.spots.every(z => Math.abs(z - o.e.focus.z) > 14)) this.spots.push(o.e.focus.z);
  }
  // The pane's half of the shared picture, sliding over into the pane's own. At 0 the panes put
  // side by side ARE the shared picture, so nothing jumps when the line comes down.
  _between(i, k, dt) {
    const a = this.group, b = this.own[i], o = this.lens[i], c = o.camera, r = this.rects[i];
    c.position.lerpVectors(a.camera.position, b.camera.position, k); c.quaternion.slerpQuaternions(a.camera.quaternion, b.camera.quaternion, k);
    const T = Math.tan(a.camera.fov * DEG / 2), t1 = Math.tan(b.camera.fov * DEG / 2), hh = mix(T * r.h / this.H, t1, k);
    const x = ((r.x + r.w / 2) / this.W * 2 - 1) * T * this.W / this.H * (1 - k), y = (1 - (r.y + r.h / 2) / this.H * 2) * T * (1 - k), hw = hh * r.w / r.h, N = c.near;
    c.projectionMatrix.makePerspective((x - hw) * N, (x + hw) * N, (y + hh) * N, (y - hh) * N, N, c.far, c.coordinateSystem); c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    o.focus.lerpVectors(a.focus, b.focus, k); o.head.lerpVectors(a.head, b.head, k).normalize(); o.yaw = mix(a.yaw, b.yaw, k);
    o.chasing = true; o.mine = b.mine; b.wet = Math.max(0, b.wet - dt * .5); o.wet = b.wet * k; o.shake = b.shake; o.fovAt = b.fovAt; o.vig = k;
  }
  // One lens for everybody: behind whoever is last, turned down the river, on the water. It backs
  // off until the widest pair fits and rises until the one behind does not cover the one in front.
  _group(dt, t) {
    const v = this.view, R = v.sim.river, W = v.sim.water, T = v.sim.tubers, E = v.eye = this.group, first = !E.chasing, e = k => first ? 1 : 1 - Math.exp(-dt * k);
    E.chasing = true; E.mine = -1;
    let men = this.people.map(i => T[i]).filter(q => !q.finished).map(q => { const p = q.rider.translation(), l = q.rider.linvel(); return { id: q.id, p, l, s: -p.z }; });
    // too strung out to hold: keep the stretch of river with most of them in it, and stay with it
    let best = null, top = -1; for (const m of men) { const k = men.filter(o => o.s >= m.s && o.s <= m.s + REACH).length + (E.last === m.id ? .5 : 0) + m.s * 1e-4; if (k > top) { top = k; best = m; } }
    E.last = best.id; men = men.filter(o => o.s >= best.s && o.s <= best.s + REACH);
    const span = Math.max(...men.map(m => m.s)) - best.s, s0 = best.s, ahead = Math.max(8, span);
    const hx = (R.cx(s0 + ahead) - R.cx(s0)) / ahead, l = 1 / Math.hypot(hx, 1);
    E.head.x += (hx * l - E.head.x) * e(2); E.head.z += (-l - E.head.z) * e(2); E.yaw = Math.atan2(E.head.x, -E.head.z);
    const h = E.head, side = p => -(p.x - best.p.x) * h.z + (p.z - best.p.z) * h.x, along = p => (p.x - best.p.x) * h.x + (p.z - best.p.z) * h.z;
    let lo = 0, hi = 0; for (const m of men) { m.a = Math.max(0, along(m.p)); m.u = side(m.p); const q = m.u / (1 + m.a / 6); lo = Math.min(lo, q); hi = Math.max(hi, q); }
    const mid = (lo + hi) / 2, sp = men.reduce((a, m) => a + Math.hypot(m.l.x, m.l.z), 0) / men.length;
    E.rush += (clamp((sp - 5) / 7, 0, 1) - E.rush) * e(2);
    const th = Math.tan((E.fov0 + 17) * DEG / 2) * E.camera.aspect; let need = 5 + 1.7 * E.tall;
    for (const m of men) need = Math.max(need, (Math.abs(m.u - mid) + .9) / (.86 * th) - m.a);
    need = Math.min(need, 12);
    E.back = first ? need : E.back + (need - E.back) * e(need > E.back ? 2.6 : 1.1);
    E.span = first ? span : E.span + (span - E.span) * e(1.5);
    // it rides along with them, and only the difference is eased: a change of subject slides, it does not lag
    if (!first) { E.focus.x += best.l.x * dt; E.focus.z += best.l.z * dt; }
    const fx = best.p.x - h.z * mid, fz = best.p.z + h.x * mid;
    const dx = fx - E.focus.x, dz = fz - E.focus.z, D = Math.hypot(dx, dz), m = first || D > REACH + 8 ? 1 : Math.min(e(4), 13 * dt / (D || 1));      // a rescue is a cut, anything less a slide
    E.focus.x += dx * m; E.focus.z += dz * m; E.focus.y += (best.p.y - E.focus.y) * e(4.5);
    let x = E.focus.x - h.x * E.back, z = E.focus.z - h.z * E.back; const hw = R.halfW(-z) - .8, c = R.cx(-z); x = clamp(x, c - hw, c + hw);
    const up = 2.3 + .6 * E.tall + (E.back - 5) * .33 + E.span * .085, floor = W.height(x, z) + .95, want = Math.max(E.focus.y + up, floor), y0 = E.camera.position.y;
    E.camera.position.set(x, Math.max(floor - .35, first ? want : y0 + (want - y0) * e(want > y0 ? 7 : 4)), z);
    E.shake = Math.max(0, E.shake - dt * 1.6);
    const q = v.shakeOn ? E.shake * E.shake * .5 : 0, a = 7 + E.span * .3, ly = R.surfY(s0 + a) + .9 + (E.focus.y - R.surfY(s0)) * .35;
    E.lookY = first ? ly : E.lookY + (ly - E.lookY) * e(5);
    E.camera.lookAt(E.focus.x + h.x * a + Math.sin(t * 61) * q, E.lookY + Math.cos(t * 47) * q, E.focus.z + h.z * a);
    v._fov(dt);
  }

  // ── drawing ──────────────────────────────────────────────────────────────
  draw(dt, t) {
    const v = this.view, r = v.renderer, O = this.order, white = v.white, many = O.length > 1, sm = r.shadowMap;
    let sheet = Infinity, lit = null, k = 0; const ms = this.stats;
    for (const { e, r: q } of O) {
      v.eye = e; const z = e.camera.position.z, c0 = ms && performance.now();
      e.camera.updateMatrixWorld();
      // the sheet is finest for thirty metres from its own lens: a lens just ahead can borrow it
      if (!(sheet - z >= 0 && sheet - z < 5)) { if (k) white._surface(); else white.update(t, dt); sheet = z; }
      if (ms) ms.water += performance.now() - c0;
      if (!k) { v._updateParticles(dt); v._updateFx(dt, t); } else v._updateParticles(0);     // moved once, sized for each lens
      white.AU.uRider.value.copy(e.focus);
      v._hide(); v._cull(); v.skyDome.position.copy(e.camera.position);
      // one shadow map covers a stretch of river; only a pane beyond it needs another
      sm.autoUpdate = false;
      if (!lit || Math.abs(lit - e.focus.z) > 9) { const near = O.filter(o => Math.abs(o.e.focus.z - e.focus.z) <= 18 && o.e.focus.z <= e.focus.z + .01), s = near.reduce((a, o) => a.add(o.e.focus), tmp.set(0, 0, 0)).divideScalar(near.length); v._sun(s); lit = s.z; sm.needsUpdate = true; }
      if (many) { r.setScissorTest(true); r.setViewport(q.x, this.H - q.y - q.h, q.w, q.h); r.setScissor(q.x, this.H - q.y - q.h, q.w, q.h); }
      v._picture(dt, many ? this.post : v.post, many ? e.vig ?? 1 : 1);
      k++;
    }
    sm.autoUpdate = true; v.eye = this.main;
    if (many) { r.setScissorTest(false); r.setViewport(0, 0, this.W, this.H); r.setScissor(0, 0, this.W, this.H); }
  }
  /** a knock is felt by those it happened near, not by the whole couch */
  felt(e) {
    if (!this.on) return;
    const m = this.main, s = m.shake, k = m.kick; m.shake = m.kick = 0; if (!s && !k) return;
    for (const o of [this.group, ...this.own]) { const f = e.x === undefined ? 1 : clamp(1.35 - Math.hypot(e.x - o.focus.x, e.z - o.focus.z) / 14, 0, 1); o.shake = Math.max(o.shake, s * f); o.kick = Math.max(o.kick, k * f); }
  }

  // ── what the rest of the game asks ───────────────────────────────────────
  _of(id) { const i = this.people.indexOf(id); return i < 0 ? null : this.shown.length > 1 ? this.shown[i] : this.shown[0]; }
  /** which way UP on this player's stick points */
  yaw(id) { return this.on && this.shown ? this._of(id)?.e.yaw ?? 0 : null; }
  /** the lens nearest a place: who is close enough to see a face, or to hear a yell */
  near(p) { let b = null, d = 1e9; for (const c of this.lenses) { const q = Math.hypot(p.x - c.position.x, p.z - c.position.z); if (q < d) { d = q; b = c; } } return b; }
  /** a point of the world in pane n, in that pane's own pixels */
  project(n, x, y, z, out) {
    const { e, r } = this.shown[n]; tmp.set(x, y, z).applyMatrix4(e.camera.matrixWorldInverse); out.depth = -tmp.z; out.side = tmp.x; tmp.applyMatrix4(e.camera.projectionMatrix);
    out.x = (tmp.x * .5 + .5) * r.w; out.y = (.5 - tmp.y * .5) * r.h; out.on = out.depth > .5 && Math.abs(tmp.x) < 1.02 && Math.abs(tmp.y) < 1.02; return out;
  }
}
