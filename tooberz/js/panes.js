// PANES — two to four people on one screen, in the canyon.
//   auto     two players: MIX, one low lens while they are together and a pane each while they are not.
//            three or four: SPLIT, everybody in a corner of their own that never changes.
//   split    always a pane each          shared   always one lens
//   classic  the old high camera
// The choice is an option; ?couch=split|shared|mix|classic beats it. Only looks: the sim never hears of it.
//
// The world is brought up to date once a frame. What depends on WHERE YOU LOOK FROM lives in an
// Eye, and the view reads whichever Eye it has been handed.

import { keep, ceiling } from './ceilings.js?v=54';
import * as THREE from '../vendor/three.module.min.js';
import { createPost } from './post.js?v=54';
import { COLORS } from './palette.js?v=54';
import { tied } from './holding.js?v=54';
import { ashore, bankSeat } from './last-view.js?v=54';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k), DEG = Math.PI / 180;
const REACH = 26;                 // metres of river the shared lens will try to hold
const PART = 13, MEET = 9.5;      // mix: apart beyond the first, together inside the second
const FAR = 18;                   // past this one lens shows nobody well: only the lip itself and the air still hold a split back
const HOLD = 1.6, SLIDE = .65;    // seconds between changes of mind, and seconds a change takes
const NEAR_DROP = 26;             // no split or join from 20 m before a lip; the change itself needs the other 6
// What goes, in order, when the frames run long. Three and four panes start on the second step.
const STEPS = [
  { res: 1, rays: 1, shade: 1, thin: 0, post: 1 },
  { res: .8, rays: 0, shade: 1, thin: 0, post: 1 },
  { res: .8, rays: 0, shade: 0, thin: 1, post: 1 },
  { res: .65, rays: 0, shade: 0, thin: 1, post: 1 },
  { res: .55, rays: 0, shade: 0, thin: 1, post: 0 },
];
const SLOW = 21, PATIENCE = 1.5;  // a frame this long, in ms, for this many seconds is worth a step
const SETTLE = .5;                // the first half second after a step is shaders being built
// how long a frame usually took: the mean without the longest tenth, so one hiccup proves nothing
const usual = a => { const b = [...a].sort((x, y) => x - y).slice(0, Math.ceil(a.length * .9)); return b.reduce((s, x) => s + x, 0) / b.length; };
const tmp = new THREE.Vector3();

export const EYE = ['camera', 'focus', 'head', 'yaw', 'chasing', 'rush', 'lookY', 'wet', 'fov0', 'fovAt', 'spread', 'shake', 'kick', 'tall', 'mine'];
// where a rider is looked at: across the shoulders, and up from the lap to the hat
const BODY = [[0, -.3], [0, .1], [-.36, .1], [.36, .1], [0, .45], [0, .85], [-.25, .65], [.25, .65], [-.5, -.1], [.5, -.1]];
const SIDE = [0, -.7, .7, -1.4, 1.4, -2.1, 2.1], LIFT = [0, .7, 1.4];
const UP = new THREE.Vector3(0, 1, 0);
const sheetOf = e => e.turned ? e.sheet : e.camera.position.z;      // the water is laid out from here down the river
export class Eye {
  constructor() {
    this.camera = new THREE.PerspectiveCamera(45, 1, .5, 190); this.focus = new THREE.Vector3(); this.head = new THREE.Vector3(0, 0, -1);
    this.yaw = 0; this.chasing = false; this.rush = 0; this.lookY = 0; this.wet = 0; this.fov0 = 45; this.fovAt = undefined; this.spread = undefined;
    this.shake = 0; this.kick = 0;
    this.tall = undefined;        // 0..1, how much of the portrait framing to use; unset: ask the aspect
    this.mine = -1;               // whose eye this is: everybody else may be hidden when they sit on the lens
  }
}

const URL_MODE = (() => { const m = new URLSearchParams(location.search).get('couch'); return ['split', 'shared', 'mix', 'classic'].includes(m) ? m : ''; })();
const PINNED = /[?&]post=1/.test(location.search);       // photographs: never step down

export class Panes {
  constructor(view) {
    this.view = view; this.pref = 'auto'; this.mode = 'split'; this.main = view.eye;
    this.own = [0, 1, 2, 3].map(() => new Eye()); this.lens = [0, 1, 2, 3].map(() => new Eye()); this.group = new Eye(); this.spare = new Eye(); this.spare.turned = true;
    this.post = null; this.on = false; this.people = []; this.rects = []; this.apart = 0; this.want = 0; this.since = 9;
    this.stats = null; this.level = 0; this.known = {}; this.ratio = view.renderer.getPixelRatio(); this.rings = [];
  }
  get chosen() { return URL_MODE || this.pref; }
  begin(sim) {
    const v = this.view, men = sim.river.canyon && this.chosen !== 'classic' ? sim.tubers.filter(t => !t.bot).map(t => t.id) : [];
    // on a phone every pane would be a stamp, and cost another whole picture
    this.mode = this.chosen !== 'auto' ? this.chosen : v.phone ? 'shared' : men.length === 2 ? 'mix' : 'split';
    this.on = false; this.apart = this.want = this.mode === 'split' ? 1 : 0; this.since = 9; v.eye = this.main; this.spots = this.lenses = this.shown = null;
    this.people = men.length > 1 ? men : [];
    this.locks = men.map(() => 0); this.dunk = null; this.sub = null; this.warm = true; this.swap = new Map();
    for (const e of [...this.own, ...this.lens, this.group, this.spare]) { e.chasing = e.hold = false; e.bank = -1; e.turned = e === this.spare; e.fovAt = e.y0 = undefined; e.wet = e.shake = e.kick = e.rush = 0; e.head.set(0, 0, -1); e.off = { u: 0, h: 0, f: 0, du: 0, dh: 0, a: 0 }; e.duo = 0; e.fade = new Map(); }
    // a new race gives a slow machine one step back, in case it was only a bad minute
    // (the lobby and a race alone are not a new race: what this machine can carry is remembered through them)
    const n = this.people.length; if (n > 1) this.level = Math.max(n > 2 && this.mode !== 'shared' ? 1 : 0, this.level - 1);
    this.slow = this.count = 0; this.ms = 16; this.last = 0; this.took = []; this.trial = null; this.fixed = {}; this.first = this.level;
    this._rings(sim); this._grade();
  }
  get thin() { return this.on && STEPS[this.level].thin; }
  _grade() {
    const v = this.view, r = v.renderer, k = this.people.length > 1 ? this.ratio * STEPS[this.level].res : this.ratio * (v.ease?.now.res ?? 1);
    if (Math.abs(r.getPixelRatio() - k) > .01) { r.setPixelRatio(k); const e = v.eye; v.eye = this.main; v.resize(); v.eye = e; } else this.resize();
  }
  // Exactly as long a frame with more or fewer lenses is the display, not the work: no need to try it all again.
  _cap(ms) { return Object.values(this.known).find(k => k?.end && Math.abs(ms / k.ms - 1) < .02); }
  // Only ever down during a race: a picture that keeps changing its mind is worse than a plain one.
  _pace(dt) {
    const now = performance.now(), ms = Math.min(250, now - this.last); this.last = now; if (PINNED || this.view.unhurried) return;     // one hiccup, or a hidden tab, is not a trend
    // more or fewer lenses is a different amount of work: nothing measured before it counts,
    // and a step still on trial is taken back to be tried again
    const n = this.shown.length; if (n !== this.count) { this.count = n; if (this.trial) { this.level = this.trial.from; this.trial = null; this._grade(); } this.slow = 0; this.took = []; this.ms = 16; return; }
    if (this.fixed[n]) return;                                                    // tried in vain already in this race, with this many
    // A display that only shows 30 or 40 pictures a second looks just like a slow machine. So a step
    // has to pay. But one that does not proves little: the shadows may not be what is slow, and a frame
    // of 30 ms and one of 19 both wait for the same tick. So go on down, always measuring against the
    // frames before the first step, and only when the last one has not helped either put it all back.
    const T = this.trial;
    if (T) {
      if ((T.t += ms / 1000) < SETTLE) return;
      this.took.push(ms); if (T.t < SETTLE + PATIENCE) return;
      const got = usual(this.took), paid = got <= T.was * .9;
      // A heavy stretch that ended while we were trying is not a step that paid: this is only the
      // frame a better picture had before. Give that picture back and believe what we knew.
      const c = paid && this._cap(got), k = this.known[n]?.end ? this.known[n] : null, was = c && (c === k ? k.at : T.from);
      if (c && was < this.level) { this.known[n] = { at: was, ms: got, end: true, tried: Math.max(k?.tried || 0, T.was) }; this.level = was; this.fixed[n] = true; this.trial = null; this.slow = 0; this.took = []; this.ms = 16; this._grade(); return; }
      if (!paid) {
        if (this.level < STEPS.length - 1) { T.t = 0; this.took = []; this.level++; this._grade(); return; }
        this.level = this._cap(T.was) ? Math.min(T.from, this.first) : T.from; this.fixed[n] = true; this._grade();      // the display's own tick, met before: a step that seemed to pay on the way was the stretch ending
      }
      this.known[n] = { at: this.level, ms: paid ? got : T.was, end: !paid, tried: Math.max(T.was, this.known[n]?.tried || 0) };
      if (!paid) for (const i in this.known) { const o = this.known[i]; if (o && !o.end && o.ms > T.was * .98 && o.ms < T.was * 1.02) delete this.known[i]; }      // that one was the display too
      this.trial = null; this.slow = 0; this.took = []; this.ms = 16; return;
    }
    this.ms += (ms - this.ms) * .06;
    if (this.ms > SLOW) { this.slow += ms / 1000; this.took.push(ms); } else { this.slow = 0; this.took = []; }
    if (this.slow > PATIENCE && this.level < STEPS.length - 1) {
      // What an earlier trial found out, with this many lenses: how far down paid, and what a frame
      // took there. Above that step: go straight back to it if this is any slower, or stay if it is
      // not (a capped display, or a bad minute gone by). On it, when nothing further down helped:
      // stay, unless things have got a good deal worse. A guess a tenth too slow is out of date.
      const was = usual(this.took), k = this.known[n] ??= this._cap(was);
      if (k && this.level < k.at && was > k.ms * .9) { this.slow = 0; this.took = []; if (was > k.ms * 1.02) { this.level = k.at; this.ms = 16; this._grade(); } return; }
      if (k && this.level >= k.at && k.end && was < Math.max(k.ms, k.tried || 0) * 1.2) { this.slow = 0; this.took = []; return; }
      this.trial = { was, t: 0, from: this.level }; this.took = []; this.level++; this._grade();
    }
  }
  // Everybody's own colour, lying on the water under them. It goes with the PERSON: a tube can be swapped.
  _rings(sim) {
    for (const o of this.rings) { o.m.parent?.remove(o.m); o.m.geometry.dispose(); o.m.material.dispose(); }
    const N = 44, white = new THREE.Color('#ffffff');
    this.rings = this.people.map(id => {
      const g = new THREE.BufferGeometry(), idx = [], col = new Float32Array(N * 12), c = new THREE.Color(COLORS[sim.tubers[id].color % COLORS.length]);
      for (let i = 0; i < N; i++) for (let k = 0; k < 4; k++) { (k < 2 ? c : white).toArray(col, (i * 4 + k) * 3); if (k % 2 === 0) { const a = i * 4 + k, b = (i + 1) % N * 4 + k; idx.push(a, b, a + 1, b, b + 1, a + 1); } }
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 12), 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx);
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false, transparent: true, opacity: .92, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
      m.frustumCulled = m.visible = false; m.renderOrder = 2; this.view.scene.add(m); return { id, m, N };
    });
  }
  _ripple(t) {
    const { sim } = this.view, R = [1.2, 1.35, 1.35, 1.41];
    for (const { id, m, N } of this.rings) {
      const tu = sim.tubers[id], p = (tu.tube?.body || tu.rider).translation(), a = m.geometry.attributes.position, A = a.array, k = 1 + .03 * Math.sin(t * 4 + id);
      m.visible = this.on && !tu.finished && p.y - sim.water.height(p.x, p.z) < 2.2; if (!m.visible) continue;
      for (let i = 0; i < N; i++) { const q = i / N * Math.PI * 2, c = Math.cos(q) * k, s = Math.sin(q) * k, y = sim.water.height(p.x + c * 1.35, p.z + s * 1.35) + .09;
        for (let j = 0; j < 4; j++) { const o = (i * 4 + j) * 3; A[o] = p.x + c * R[j]; A[o + 1] = y; A[o + 2] = p.z + s * R[j]; } }
      a.needsUpdate = true;
    }
  }
  resize() {
    const v = this.view, W = this.W = v.host.clientWidth || innerWidth, H = this.H = v.host.clientHeight || innerHeight, n = this.people.length;
    const two = n < 3, wide = W >= H, w = two && !wide ? W : W / 2, h = two && wide ? H : H / 2;
    this.rects = Array.from({ length: n }, (_, i) => ({ x: two && !wide ? 0 : i % 2 * w, y: two ? (wide ? 0 : i * h) : (i >> 1) * h, w, h }));
    const shape = (e, a) => { e.camera.aspect = a; e.tall = clamp((1.3 - a) / .75, 0, 1); e.fov0 = 45 + 17 * e.tall; e.camera.updateProjectionMatrix(); };
    for (const e of [...this.own, ...this.lens, this.spare]) shape(e, w / h);
    this.corner = n === 3 ? { x: w, y: h, w, h } : null;     // the quarter nobody sits in
    shape(this.group, W / H);
    if (v.post && n > 1 && this.mode !== 'shared') {        // every pane is the same size, so one finishing pass serves them all
      this.post ||= createPost(v.renderer, { mobile: false }); this.post.fine = v.post.fine;
      const r = v.renderer.getPixelRatio(); this.post.resize(Math.round(w * r), Math.round(h * r));
    }
  }
  /** is the couch camera in charge this frame? The fly-in, the winner and the podium keep the old one. */
  live() {
    const s = this.view.sim, T = s.tubers, was = this.on;
    this.on = this.people.length > 1 && (s.phase === 'run' || s.phase === 'count' && s.countT > 0 && s.countT <= 1.05) && this.people.some(i => !T[i].finished || s.last);
    if (was && !this.on) { this.view.eye = this.main; this.main.chasing = false; this.spots = this.lenses = null; for (const o of this.rings) o.m.visible = false; }
    return this.on;
  }
  // once you are in, your pane goes to watch somebody who is still racing
  _who(i) {
    const s = this.view.sim, T = s.tubers, me = T[this.people[i]];
    if (!me.finished || me.out || s.time - me.finishT < 2.5) return me;      // out: they have a seat of their own on the bank
    return T[this.people.find(k => !T[k].finished)] || me;
  }

  // ── where everybody looks from ───────────────────────────────────────────
  follow(dt, t) {
    const v = this.view, T = v.sim.tubers, n = this.people.length;
    const P = this.people.filter(i => !T[i].finished).map(i => T[i].rider.translation());
    let gap = 0; for (const a of P) for (const b of P) gap = Math.max(gap, Math.hypot(a.x - b.x, a.z - b.z));
    this.gap = gap; this._bodies();
    if (this.mode === 'mix') {
      this.since += dt;
      const out = this.people.some(i => T[i].out), want = out ? 1 : this.want ? (gap < MEET ? 0 : 1) : (gap > PART ? 1 : 0), ok = this._calm(dt) || out;      // on the bank you look the other way
      if (want !== this.want && this.since > HOLD && ok) { this.want = want; this.since = 0; }
      this.apart = clamp(this.apart + (this.want ? dt : -dt) / SLIDE, 0, 1);
    }
    if (this.apart < 1) this._group(dt, t); else this.group.chasing = false;       // it starts afresh when they meet again
    if (this.apart > 0) for (let i = 0; i < n; i++) {
      const e = v.eye = this.own[i], who = this._who(i);
      if (e.mine !== who.id) e.chasing = false;             // a new subject is a cut, not a flight up the river
      e.mine = who.id; e.hold = !!tied(v.sim, who); this._undo(e);
      if (this.apart >= 1 && ashore(v.sim, who, e)) { bankSeat(v, who, dt, t); v._fov(dt); e.y0 = undefined; e.fade.clear(); continue; }
      v._chase(who, dt, t); v._fov(dt); this._place(e, [who], dt);
      if (this.apart < 1) this._between(i, ease(this.apart), dt);
    } else for (const e of this.own) e.chasing = false;
    // what is drawn, rearmost first: a sheet of water or a shadow can then serve the next one too
    const k = this.apart;
    this.shown = k <= 0 ? [{ e: this.group, r: { x: 0, y: 0, w: this.W, h: this.H }, who: -1 }] : this.rects.map((r, i) => ({ e: k < 1 ? this.lens[i] : this.own[i], r, who: this.people[i] }));
    const seats = this.shown.slice();
    if (k > 0 && this.corner) { this._look(dt, t); this.shown.push({ e: this.spare, r: this.corner, who: -1, spare: true }); }
    this.order = [...this.shown].sort((a, b) => sheetOf(b.e) - sheetOf(a.e));
    // the world's own eye stands in the middle of them: weather, sound and far-away culling go by it
    const m = v.eye = this.main; m.focus.set(0, 0, 0); m.camera.position.set(0, 0, 0);
    for (const { e } of seats) { m.focus.addScaledVector(e.focus, 1 / seats.length); m.camera.position.addScaledVector(e.camera.position, 1 / seats.length); }
    m.camera.quaternion.copy(this.shown[0].e.camera.quaternion); m.camera.updateMatrixWorld(); m.chasing = true; m.fovAt = this.shown[0].e.fovAt;
    this.lenses = this.shown.map(o => o.e.camera);
    this.spots = []; for (const o of this.order) if (this.spots.every(z => Math.abs(z - o.e.focus.z) > 14)) this.spots.push(o.e.focus.z);
    this._ripple(t);
  }
  // ── when the picture may change ──────────────────────────────────────────
  // Not in anybody's grab or wind-up, and not from just before a drop until a second after landing.
  _calm(dt) {
    const T = this.view.sim.tubers, D = this.view.sim.river.DROPS, far = this.gap > FAR; let ok = true, held = false;
    this.people.forEach((id, i) => {
      const t = T[id]; if (t.finished) return;
      const lip = D.some(([d]) => t.s > d - NEAR_DROP && t.s < d + 4), air = t.tube && t.tube.wet === 0;
      this.locks[i] = lip || air ? 1 : Math.max(0, this.locks[i] - dt);
      if (far ? air || D.some(([d]) => Math.abs(t.s - d) < 6) : this.locks[i] > 0) ok = false;
      if (t.grip || t.grippedBy || t.rim || t.guest) ok = false;
      if (t.charging || t.wind) held = true;
    });
    return ok && !(held && this.gap < 24);         // a shot held for ever does not keep two people on one lens
  }
  // ── keeping the owner in sight ───────────────────────────────────────────
  // How much of each of `men` a lens at (x, y, z) can see past everybody else, 0..1, the worst of them.
  _sees(x, y, z, men, head, blame) {
    let worst = 1;
    for (const t of men) {
      const p = this.at[t.id]; let n = 0;
      for (const [u, h] of BODY) {
        const dx = p.x - head.z * u - x, dy = p.y + h - y, dz = p.z + head.x * u - z, L2 = dx * dx + dy * dy + dz * dz, end = 1 - .35 / Math.sqrt(L2); let hit = false;
        for (const b of this.balls) {
          if (b.of === t.id) continue;
          const ax = b.x - x, ay = b.y - y, az = b.z - z, k = (ax * dx + ay * dy + az * dz) / L2; if (k * k * L2 < 1 || k < 0 || k > end) continue;
          const ex = ax - dx * k, ey = (ay - dy * k) * b.flat, ez = az - dz * k; if (ex * ex + ey * ey + ez * ez < b.r2) { hit = true; if (!blame) break; blame.add(b.id); }
        }
        if (!hit) n++;
      }
      worst = Math.min(worst, n / BODY.length);
    }
    return worst;
  }
  // everybody as a few balls, once a frame: two to a rider, a flat one to a tube
  _bodies() {
    const { tubers, tubes } = this.view.sim, B = this.balls = []; this.at = tubers.map(t => t.rider.translation()); this.turn = (this.turn || 0) + 1;
    for (const t of tubers) { const p = this.at[t.id]; B.push({ of: t.id, id: t.id, x: p.x, y: p.y - .15, z: p.z, r2: .38, flat: 1 }, { of: t.id, id: t.id, x: p.x, y: p.y + .5, z: p.z, r2: .32, flat: 1 }); }
    for (const b of tubes) { const p = b.body.translation(); B.push({ of: b.rider ? b.rider.id : -1, id: 100 + b.id, x: p.x, y: p.y, z: p.z, r2: 1.1, flat: 2.3 }); }
  }
  _undo(e) { if (e.y0 !== undefined && e.chasing) e.camera.position.y = e.y0; }
  // After the chase has put the lens where one player would have it: slide it sideways or lift it,
  // whichever is least, until its people are in sight. It never turns, so UP on the stick stays UP.
  _place(e, men, dt) {
    const v = this.view, R = v.sim.river, W = v.sim.water, c = e.camera, h = e.head, o = e.off, first = e.y0 === undefined, s = k => first ? 1 : 1 - Math.exp(-dt * k);
    e.y0 = c.position.y; const me = men[0], group = e === this.group;
    // a grip: both bodies belong in the picture, a little closer
    const him = !group && tied(v.sim, me) || null; if (him) e.him = him; e.duo += ((him ? 1 : 0) - e.duo) * s(5);
    let mu = 0, mf = 0;
    if (e.duo > .02 && e.him) { const p = me.rider.translation(), q = e.him.rider.translation(), dx = clamp(q.x - p.x, -4, 4), dz = clamp(q.z - p.z, -4, 4); mu = (-dx * h.z + dz * h.x) * .5 * e.duo; mf = (.5 + Math.min(0, dx * h.x + dz * h.z) * .8) * e.duo; }
    if (him) men = [me, him];
    const bx = c.position.x - h.z * mu + h.x * mf, bz = c.position.z + h.x * mu + h.z * mf, y = c.position.y - .4 * e.duo, wide = group ? 1.25 : him ? .65 : 1;     // lower lifts them clear of the card
    // looking for a better place is the dear part: each pane does it every third frame, the one shared lens always
    let best = [o.du, o.dh], top = -1e9;
    if (first || him && !e.was || group || (this.turn + e.mine) % 3 === 0) for (const du of SIDE) for (const dh of LIFT) {
      const u = du * wide, l = dh * (group ? 1.7 : 1), k = this._sees(bx - h.z * u, y + l, bz + h.x * u, men, h);
      const score = Math.min(k, .9) * (group ? 8 : 4.5) - Math.abs(u) * .16 - l * .22 - Math.abs(u - o.u) * .16 - Math.abs(l - o.dh) * .15 - (him && Math.abs(u) < .5 ? .3 : 0);
      if (score > top) { top = score; best = [u, l]; }
    }
    e.was = !!him; [o.du, o.dh] = best; o.u += (o.du - o.u) * s(6); o.h += (o.dh - o.h) * s(5);
    let x = bx - h.z * o.u, z = bz + h.x * o.u; const hw = R.halfW(-z) - keep(R.id, -z), cx = R.cx(-z); x = clamp(x, cx - hw, cx + hw);
    c.position.set(x, Math.max(Math.min(y + o.h, R.surfY(-z) + ceiling(R.id, -z)), W.height(x, z) + .6), z); c.rotateX(-Math.atan2(o.h, 8));
    // looking half way back at them keeps the slide from pushing them out to the side; never in a grip
    if (!e.hold || first) o.a += (Math.atan2(o.u * .6, 6.5) - o.a) * s(2.5);
    c.rotateOnWorldAxis(UP, o.a);
    // whoever is still in the way goes to glass
    const blame = new Set(), k = this._sees(c.position.x, c.position.y, c.position.z, men, h, blame);
    if (k > .85) blame.clear();
    for (const m of men) if (m === me || group) { blame.delete(m.id); if (m.tube) blame.delete(100 + m.tube.id); }
    for (const id of blame) if (!e.fade.has(id)) e.fade.set(id, 0);
    for (const [id, a] of e.fade) { const b = clamp(a + (blame.has(id) ? 8 : -3) * dt, 0, 1); if (b <= 0 && !blame.has(id)) e.fade.delete(id); else e.fade.set(id, b); }
  }
  _parts(id) {
    const v = this.view, r = id < 100 ? v.riders[id] : null, out = [];
    for (const g of r ? [r.g, ...r.arms, r.cup, ...(r.limbs || []).flatMap(l => [l.arm, l.hand]), ...(v.box?.on(id) || [])] : [v.tubes[id - 100]?.g]) g?.traverse(m => { if (m.isMesh && !Array.isArray(m.material)) out.push(m); });
    return out;
  }
  _glass(e, on) {
    if (!on) { for (const [m, mat] of this.swap) m.material = mat; this.swap.clear(); return; }
    const put = (id, k) => { for (const m of this._parts(id)) {
      const from = m.material; let g = m.userData.glass;
      if (!g || g.from !== from) { const c = from.clone(); c.onBeforeCompile = from.onBeforeCompile; c.customProgramCacheKey = from.customProgramCacheKey; c.transparent = true; g = m.userData.glass = { from, c }; }
      g.c.opacity = (from.transparent ? from.opacity : 1) * (1 - .78 * k); this.swap.set(m, from); m.material = g.c;
    } };
    // the first frame, still under the countdown, builds every glass material: no hitch later
    if (this.warm) { this.view.riders.forEach((_, i) => put(i, 0)); this.view.tubes.forEach((_, i) => put(100 + i, 0)); this.warm = false; return; }
    for (const [id, k] of e.fade) if (k > .02) put(id, k);
  }
  // ── three players: the quarter nobody sits in looks at whatever is going on ──
  _subject(dt) {
    const s = this.view.sim, T = s.tubers, P = t => t.rider.translation(), who = t => t.bot ? 0 : .4; let best = null;
    const offer = (a, b, k) => { if (!best || k > best.k) best = { a, b, k }; };
    for (const t of T) { const o = t.grip?.other || t.rim?.host; if (o) offer(t, o, 3 + who(t) + who(o)); else if (t.line?.phase === 'stuck' && t.line.to) offer(t, t.line.to, 2 + who(t) + who(t.line.to)); }
    if (this.dunk && s.clock - this.dunk.t < 3.5) offer(T[this.dunk.id], null, 2.5 + who(T[this.dunk.id]));
    for (const a of T) for (const b of T) if (a.id < b.id && !a.finished && !b.finished) { const p = P(a), q = P(b), d = Math.hypot(p.x - q.x, p.z - q.z); if (d < 9) offer(a, b, 1 + who(a) + who(b) - d * .1); }
    for (const t of T) if (!t.finished) offer(t, null, .1 + who(t) + t.s * 1e-4);
    const c = this.sub; if (!best) return c || { a: T[0], b: null, k: 0, t: 0 };
    if (c && !c.a.finished) { c.t += dt; if (c.t < 1.6 || c.t < 5 && best.k < c.k + .8 || best.a === c.a && best.b === c.b) return c; }
    return this.sub = { ...best, t: 0, side: Math.random() < .5 ? -1 : 1, cut: true };
  }
  _look(dt, t) {
    const v = this.view, R = v.sim.river, W = v.sim.water, E = v.eye = this.spare, u = this._subject(dt), first = !E.chasing || u.cut, e = k => first ? 1 : 1 - Math.exp(-dt * k); u.cut = false;
    const p = u.a.rider.translation(), q0 = (u.b || u.a).rider.translation(), far = Math.hypot(p.x - q0.x, p.z - q0.z) > 7, q = far ? p : q0, l = u.a.rider.linvel();
    const x = (p.x + q.x) / 2, y = (p.y + q.y) / 2, z = (p.z + q.z) / 2, gap = Math.hypot(p.x - q.x, p.z - q.z);
    E.chasing = true; E.mine = -1; if (!first) { E.focus.x += l.x * dt; E.focus.z += l.z * dt; }
    E.focus.x += (x - E.focus.x) * e(6); E.focus.y += (y - E.focus.y) * e(6); E.focus.z += (z - E.focus.z) * e(6);
    // out in front and low, looking back up the river at their faces
    const s = -E.focus.z, hx = R.dcx(s), n = 1 / Math.hypot(hx, 1), D = 4.4 + gap * .7, S = u.side * (1.6 + gap * .1);
    let cx = E.focus.x + hx * n * D + n * S, cz = E.focus.z - n * D + hx * n * S; const hw = R.halfW(-cz) - keep(R.id, -cz), c = R.cx(-cz); cx = clamp(cx, c - hw, c + hw);
    const cy = Math.max(W.height(cx, cz) + .75, E.focus.y + .75), C = E.camera; C.position.set(cx, first ? cy : C.position.y + (cy - C.position.y) * e(6), cz);
    C.lookAt(E.focus.x, E.focus.y + .3, E.focus.z); E.head.set(E.focus.x - cx, 0, E.focus.z - cz).normalize(); E.yaw = 0; E.sheet = cz + 30;
    if (C.fov !== 50) { C.fov = 50; C.updateProjectionMatrix(); }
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
    this._undo(E); E.chasing = true; E.mine = -1; E.hold = this.people.some(i => tied(v.sim, T[i]));
    // everybody on this couch is on the bank: then it is whoever they are after, with them ahead of it at the water's edge
    let left = this.people.map(i => T[i]).filter(q => !q.finished); if (!left.length) left = T.filter(q => !q.finished && this.people.some(i => T[i].bank?.target === q.id)); if (!left.length) left = this.people.map(i => T[i]);
    let men = left.map(q => { const p = q.rider.translation(), l = q.rider.linvel(); return { id: q.id, p, l, s: -p.z }; });
    // too strung out to hold: keep the stretch of river with most of them in it, and stay with it
    let best = null, top = -1; for (const m of men) { const k = men.filter(o => o.s >= m.s && o.s <= m.s + REACH).length + (E.last === m.id ? .5 : 0) + m.s * 1e-4; if (k > top) { top = k; best = m; } }
    E.last = best.id; men = men.filter(o => o.s >= best.s && o.s <= best.s + REACH);
    const span = Math.max(...men.map(m => m.s)) - best.s, s0 = best.s, ahead = Math.max(8, span);
    const hx = (R.cx(s0 + ahead) - R.cx(s0)) / ahead, l = 1 / Math.hypot(hx, 1);
    const turn = E.hold && !first ? 0 : e(2); E.head.x += (hx * l - E.head.x) * turn; E.head.z += (-l - E.head.z) * turn; E.yaw = Math.atan2(E.head.x, -E.head.z);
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
    E.focus.x += dx * m; E.focus.z += dz * m; const up1 = this.view.sim.tubers[best.id].leap ? 1 : 0; E.fly = first ? 0 : (E.fly || 0) + (up1 - (E.fly || 0)) * e(up1 ? 6 : 2.5); E.focus.y += (best.p.y - E.focus.y) * e(4.5 + 14 * E.fly);
    let x = E.focus.x - h.x * E.back, z = E.focus.z - h.z * E.back; const hw = R.halfW(-z) - keep(R.id, -z), c = R.cx(-z); x = clamp(x, c - hw, c + hw);
    const up = 2.3 + .6 * E.tall + (E.back - 5) * .33 + E.span * .085, floor = W.height(x, z) + .95, want = Math.max(Math.min(E.focus.y + up, R.surfY(-z) + ceiling(R.id, -z) + 40 * E.fly), floor), y0 = E.camera.position.y;
    E.camera.position.set(x, Math.max(floor - .35, first ? want : y0 + (want - y0) * e((want > y0 ? 7 : 4) + 14 * E.fly)), z);
    E.shake = Math.max(0, E.shake - dt * 1.6);
    const q = v.shakeOn ? E.shake * E.shake * .5 : 0, a = 7 + E.span * .3, ly = R.surfY(s0 + a) + .9 + (E.focus.y - R.surfY(s0)) * .35 * (1 - E.fly) + (E.focus.y - 2 - R.surfY(s0 + a) - .9) * E.fly;
    E.lookY = first ? ly : E.lookY + (ly - E.lookY) * e(5);
    E.camera.lookAt(E.focus.x + h.x * a + Math.sin(t * 61) * q, E.lookY + Math.cos(t * 47) * q, E.focus.z + h.z * a);
    v._fov(dt); if (first) E.y0 = undefined; this._place(E, men.map(m => T[m.id]), dt);
  }

  // ── drawing ──────────────────────────────────────────────────────────────
  draw(dt, t) {
    const v = this.view, r = v.renderer, O = this.order, white = v.white, many = O.length > 1, sm = r.shadowMap, step = STEPS[this.level], lamp = v.sun.shadow;
    this._pace(dt); lamp.intensity = step.shade; for (const p of [this.post, v.post]) if (p) p.U.uRays.value = step.rays;
    let sheet = Infinity, lit = null, k = 0; const ms = this.stats;
    for (const { e, r: q } of O) {
      v.eye = e; const z = v.sheetZ = sheetOf(e), c0 = ms && performance.now();
      e.camera.updateMatrixWorld();
      // the sheet is finest for thirty metres from its own lens: a lens just ahead can borrow it
      if (!(sheet - z >= 0 && sheet - z < 5)) { if (k) white._surface(); else white.update(t, dt); sheet = z; }
      if (ms) ms.water += performance.now() - c0;
      if (!k) { v._updateParticles(dt); v._updateFx(dt, t); } else v._updateParticles(0);     // moved once, sized for each lens
      white.AU.uRider.value.copy(e.focus);
      v._hide(); e.drawn = v.riders.map(o => o.g.visible); v._cull(); this._glass(e, true); v.skyDome.position.copy(e.camera.position);
      // one shadow map covers a stretch of river; only a pane beyond it needs another
      sm.autoUpdate = false;
      if (!lit || Math.abs(lit - e.focus.z) > 9) { const near = O.filter(o => Math.abs(o.e.focus.z - e.focus.z) <= 18 && o.e.focus.z <= e.focus.z + .01), s = near.reduce((a, o) => a.add(o.e.focus), tmp.set(0, 0, 0)).divideScalar(near.length); v._sun(s); v._shade(); lit = s.z; sm.needsUpdate = !!step.shade; }
      if (many) { r.setScissorTest(true); r.setViewport(q.x, this.H - q.y - q.h, q.w, q.h); r.setScissor(q.x, this.H - q.y - q.h, q.w, q.h); }
      v._picture(dt, step.post ? many ? this.post : v.post : null, many ? e.vig ?? 1 : 1); this._glass(e, false);
      k++;
    }
    sm.autoUpdate = true; lamp.intensity = 1; if (v.post) v.post.U.uRays.value = 1; v.sheetZ = undefined; v.eye = this.main;
    if (many) { r.setScissorTest(false); r.setViewport(0, 0, this.W, this.H); r.setScissor(0, 0, this.W, this.H); }
  }
  /** a knock is felt by those it happened near, not by the whole couch */
  felt(e) {
    if (e.t === 'dunk') this.dunk = { id: e.id, t: this.view.sim.clock };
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
