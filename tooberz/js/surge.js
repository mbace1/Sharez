// THE LIVE SURFACE (canyon only) — a height field that reacts.
//
// river.js says where the water stands on average. This is what it is doing
// NOW: a grid of 0.6 m cells laid down the whole river, simulated only round
// the racers, whose height, velocity and foam are ADDED to the river's own.
//
//   eta    metres of water above the river's resting shape
//   phi    velocity potential: the wave's own current is its gradient
//   foam   0..1, made where water breaks, carried off and left to die
//
// Each step is a linear shallow-water wave riding the current:
//   phi_t + U.grad(phi) = -g eta      eta_t + U.grad(eta) = -H lap(phi)
// WHY IT STAYS STABLE at 1/60 s: waves run at sqrt(gH) = 3.7 m/s, which is
// 0.10 of a cell a step, and the pair is stepped symplectically (phi first,
// eta from the NEW phi), good up to 0.7. The current is at most about 16 m/s,
// 0.45 of a cell, carried by a four-point cubic, good up to 1 and damping only
// what is too short to see. On top, everything decays and steep faces break.
//
// Walls and boulders are closed cell faces, so waves bounce off them. Pure and
// deterministic: no clock, and its dice are its own, seeded from the rocks, so
// it never disturbs the game's.

export const DX = 0.6;
const S0 = -24, G = 14, H = 1;
// cells across: 52 is the canyon's. A level's river is as wide as it needs to be.
const across = R => { if (!R.level) return 52; let w = 0; for (let s = -24; s < R.LENGTH + R.RUNOUT; s += 2) w = Math.max(w, R.halfW(s)); return Math.max(52, 2 * Math.ceil((w + 2.6) / DX)); };
const AHEAD = 58, BEHIND = 14, TAPER = 8;
const TRAIN = 1, HOLE = 2, LEDGE = 3, POUR = 4;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const gs = (d, c, w) => Math.exp(-(((d - c) / w) ** 2));

export const SURGE = {
  press: 1.9,        // how hard a floating tube leans on the water (g x metres of dent)
  bow: 0.3,          // draught it drags through the water: the bow wave and the hollow behind
  train: 0.3,        // share of a standing wave's height that comes and goes
  hold: 2.3,         // m/s a hole adds back upstream while it is holding
  flush: .8,         // and when it lets go: this share of the river's speed, straight out
  wall: 0.5,         // metres of wave a wall throws back
  pour: 0.2,         // metres in each pulse under a drop
  eddy: 0.46,        // spin of an eddy, as a share of the current beside it
  fade: 2.6,         // seconds foam lives
};

export class Surge {
  // `flow(x, z, out)` is the steady current, already bent round the rocks
  constructor(river, rocks, flow) {
    this.river = river; this.rocks = rocks; this.flow = flow; const W = this.W = across(river);
    const rows = this.rows = Math.ceil((river.LENGTH + river.RUNOUT + 14 - S0) / DX), n = rows * W;
    const F = () => new Float32Array(n);
    this.eta = F(); this.phi = F(); this.foam = F();
    this.e1 = F(); this.p1 = F(); this.f1 = F();       // half-way through the carry
    this.lap = F();
    this.h = F(); this.back = F(); this.brk = F();     // what the outside samples
    this.oE = F(); this.oS = F();                      // open faces: to the right, to the row above
    this.stand = F(); this.pull = F(); this.brk0 = F(); this.foam0 = F(); this.id = new Uint8Array(n);
    this.ex = F(); this.ez = F();                      // eddies, added to the river's own flow
    this.wz = new Float32Array(n * 5); this.wx = new Float32Array(n * 5);   // the cubic, worked out once
    this.deep = F();
    this.off = new Int32Array(rows + 4); this.a = new Int32Array(rows); this.b = new Int32Array(rows);
    for (let j = 0; j < rows + 4; j++) this.off[j] = Math.round(river.cx(S0 + j * DX) / DX) - (W >> 1);
    this.ghost = Array.from({ length: rows }, () => []);   // [cell, the wet cell it copies, ...]
    this.baked = 0; this.j0 = this.j1 = 0;
    let seed = 0x9e3779b9;
    for (const k of rocks) seed = Math.imul(seed ^ Math.round(k.x * 512) ^ Math.round(k.z * 64), 0x01000193);
    this.dice = seed | 1;
    this.hits = []; this.tick = 0;
    this.rag = new Float32Array(4096); this._rags();
    this._places();
    this.sv = new Float32Array(this.feats.length); this.hv = new Float32Array(this.feats.length); this.bv = new Float32Array(this.feats.length);
    this.focus(river.START_S, river.START_S);
  }
  // Broken water is torn, never a sheet: a table of patches that slides about under the foam.
  _rags() {
    for (let i = 0; i < 4096; i++) this.rag[i] = this._rnd();
    for (let i = 0; i < 4095; i++) { const k = .5 * (this.rag[i] + this.rag[i + 1]); this.rag[i] = .1 + 5 * k * k * k; }
  }
  _rnd() { let d = this.dice; d ^= d << 13; d ^= d >>> 17; d ^= d << 5; this.dice = d; return (d >>> 0) / 4294967296; }

  // everything that breathes: each crest of each train on its own, holes, ledges, pours, walls
  _places() {
    const R = this.river, r = () => this._rnd();
    const add = (kind, s, u, w, L, A, z = 1) => this.feats.push({ kind, s, u, w, L, A, z, p: r(), T: 2 + 3 * r(), peak: .5 + .5 * r(), v: 0, broke: 0, hold: 0, up: 0 });
    this.feats = [{ kind: 0, s: -999 }];
    for (const f of R.TRAINS) for (let i = 0; i < f.n; i++) add(TRAIN, f.s + i * f.L, f.u, f.w, f.L, f.A * (1 - .5 * i / f.n));
    for (const f of R.HOLES) add(HOLE, f.s, f.u, f.w, 7, f.k, f.z ?? 1);
    for (const f of R.LEDGES) add(LEDGE, f.s, f.gu, f.gw, 7, f.k);
    for (const [s, h] of R.DROPS) add(POUR, s + 2, 0, R.halfW(s + 4) * .75, 3 + h, Math.min(1, h / 4));
    this.walls = [];
    let side = 1;
    for (let s = 58; s < R.LENGTH + 10; s += 7) {
      const k = Math.max(R.rapid(s), Math.min(.8, Math.abs(R.tilt(s)) * 7));
      if (k < .25 || R.DROPS.some(([d]) => Math.abs(s - d) < 4)) continue;
      side = Math.abs(R.tilt(s)) > .05 ? Math.sign(R.tilt(s)) : -side;       // the outside of a bend, else each in turn
      this.walls.push({ s, side, k, t: 4 * r(), run: 0 });
    }
    this.eddies = [];
    for (const k of this.rocks) if (k.r > 1.5 && !k.quiet) for (const sd of [-1, 1]) {
      // two wheels turning in the lee of a boulder: out along the eddy line, home up the middle
      const v = Math.min(4, SURGE.eddy * R.speed(k.s));
      this.eddies.push({ s: k.s + 1.7 * k.r, x: k.x + sd * .85 * k.r, r: .75 * k.r, v: sd * v });
    }
    // and one against the slack bank where a rapid or a drop runs out: upstream along the wall
    const bank = (s, sd) => {
      const v = Math.min(3.8, SURGE.eddy * 1.1 * R.speed(s) + .8);
      this.eddies.push({ s, x: R.cx(s) + sd * (R.halfW(s) - 1.9), r: 1.7, v: -sd * v });
    };
    for (const [d] of R.DROPS) bank(d + 9, -Math.sign(R.thal(d + 9)) || 1);
    for (const [, b] of R.RAPIDS) { bank(b + 5, -Math.sign(R.thal(b + 5)) || 1); }
  }

  // The part of the grid that never changes, worked out a row at a time as the race reaches it.
  _bake(j) { const W = this.W;
    const R = this.river, s = S0 + j * DX, c0 = R.cx(s), hw = R.halfW(s), rp = R.rapid(s), sp = R.speed(s), row = j * W, sh = j ? this.off[j] - this.off[j - 1] : 0;
    const D = this.deep, near = this.rocks.filter(k => Math.abs(k.s - s) < k.r + 3), fe = this.feats.filter(f => s > f.s - 6 && s < f.s + 13), ed = this.eddies.filter(e => Math.abs(e.s - s) < 3.2 * e.r);
    const f = { x: 0, z: 0 };
    let a = W, b = 0;
    for (let i = 0; i < W; i++) {
      const c = row + i, x = (this.off[j] + i) * DX, u = x - c0, d = Math.abs(u) - hw;
      let deep = clamp((.45 - d) / 1.1, 0, 1), ex = 0, ez = 0, br = 0;
      for (const k of near) {
        const q = Math.hypot(x - k.x, s - k.s);
        if (q < k.r * .9) deep = 0;
        // water piles against a rock and tears off both shoulders
        else br = Math.max(br, .75 * Math.min(1, sp / 8) * gs(q, k.r + .3, .5) * (s < k.s + k.r * .5 ? 1 : .55));
      }
      if (deep < .05) deep = 0;
      D[c] = deep;
      if (deep) { a = Math.min(a, i); b = i; }
      for (const e of ed) {
        const dx = x - e.x, ds = s - e.s, q2 = (dx * dx + ds * ds) / (e.r * e.r);
        if (q2 > 9) continue;
        const k = e.v / e.r * Math.exp(.5 * (1 - q2));
        ex += -ds * k; ez += -dx * k;                     // ez is in world z: +z is upstream
      }
      if (!deep) ex = ez = 0;
      if (d > -.4 && d < 2.5) ex -= Math.sign(u) * 2.2 * Math.min(1, d + .4);     // backwash: what is thrown at the bank slides off it
      this.ex[c] = ex; this.ez[c] = ez;
      // features: what comes and goes on top of the river's own shape
      let st = 0, pull = 0, id = 0, best = 1e-3;
      for (let n = 0; n < fe.length; n++) {
        const o = fe[n], q = (u - o.u) / o.w, ds = (s - o.s) / o.z;
        let hh = 0, bk = 0, w = 0;
        if (o.kind === TRAIN) {
          if (Math.abs(ds) >= o.L / 2) continue;
          const cs = .5 + .5 * Math.cos(2 * Math.PI * ds / o.L);
          hh = o.A * cs * cs * Math.exp(-q * q); w = clamp(o.A, 0, 1) * cs ** 4 * Math.exp(-1.3 * q * q) * (ds > -.8 ? 1 : .4);
        } else if (o.kind === HOLE) {
          const lat = Math.exp(-(q ** 4)) * o.A;
          hh = .45 * lat * o.z * gs(ds, 2.8, 1.1); bk = lat * gs(ds, 2.3, 1.3); w = lat * gs(ds, 2.9, 1.5);
        } else if (o.kind === LEDGE) {
          const lat = (1 - Math.exp(-(q ** 4))) * o.A * (Math.abs(u) < hw ? 1 : 0);
          hh = .35 * lat * gs(ds, 2.8, 1.1); bk = .7 * lat * gs(ds, 2.3, 1.2); w = lat * gs(ds, 2.9, 1.4);
        } else {
          const lat = Math.exp(-(q ** 4)) * o.A, al = ds / o.L;
          if (al < -.6 || al > 2) continue;
          hh = .4 * lat * gs(al, .5, .35); bk = .55 * lat * gs(al, .5, .3); w = Math.min(1, lat * 1.3 * gs(al, .55, .6));
        }
        if (w + Math.abs(hh) > best) { best = w + Math.abs(hh); st = hh; pull = bk; id = this.feats.indexOf(o); }
        if (o.kind === TRAIN ? w > .1 : true) br = Math.max(br, w);
      }
      this.stand[c] = st; this.pull[c] = pull; this.id[c] = id;
      br = Math.max(br, clamp((R.slope(s) - .2) * 1.1, 0, .8), rp * .45 * gs(d, -.2, .8));     // down a chute; along a wall
      this.brk0[c] = deep ? clamp(br, 0, 1) : 0;
      this.flow(x, -s, f);
      this._cubic(this.wx, c, clamp((f.x + this.ex[c]) / 60 / DX, -.9, .9));
      this._cubic(this.wz, c, clamp(-(f.z + this.ez[c]) / 60 / DX, -.9, .9));
      // foam already lying on water nobody has reached: what upstream would have sent down
      if (deep) {
        const v = Math.max(.8, -(f.z + this.ez[c])), p = clamp(i + sh, 0, W - 1);
        const up = j ? Math.max(this.foam0[row - W + p], .5 * (this.foam0[row - W + Math.max(0, p - 1)] + this.foam0[row - W + Math.min(W - 1, p + 1)])) : 0;
        this.foam0[c] = Math.max(.6 * this.brk0[c], up * Math.exp(-DX / v / SURGE.fade));
      }
    }
    a = Math.max(3, a); b = Math.min(W - 4, b);
    this.a[j] = a; this.b[j] = b;
    // a face is as open as the shallower of the two cells it joins; shut on rock
    for (let i = 0; i < W; i++) {
      const k = i + sh;
      this.oE[row + i] = i < W - 1 ? Math.min(D[row + i], D[row + i + 1]) : 0;
      this.oS[row + i] = j && k >= 0 && k < W ? Math.min(D[row + i], D[row - W + k]) : 0;
    }
    const gh = this.ghost[j], wet = i => i >= a && i <= b && D[row + i] > 0;
    for (let i = Math.max(0, a - 3); i <= Math.min(W - 1, b + 3); i++) if (!wet(i)) {
      let k = 1; while (k < W && !wet(i - k) && !wet(i + k)) k++;
      if (k < W) gh.push(row + i, row + (wet(i - k) ? i - k : i + k));
    }
  }
  // weights of the four-point cubic that looks C cells upstream (nodes -2..+2, one of them idle)
  _cubic(w, c, C) {
    const a = Math.abs(C), o = c * 5 + 2, d = C > 0 ? 1 : -1;
    w[o + d] = -a * (a - 1) * (a - 2) / 6;
    w[o] = (a + 1) * (a - 1) * (a - 2) / 2;
    w[o - d] = -(a + 1) * a * (a - 2) / 2;
    w[o - 2 * d] = (a + 1) * a * (a - 1) / 6;
  }
  _need(j) { while (this.baked <= j && this.baked < this.rows) this._bake(this.baked++); }

  // Keep the simulated stretch round the racers. New rows arrive with foam already on them.
  focus(tail, lead) { const W = this.W;
    const j0 = clamp(Math.floor((tail - BEHIND - S0) / DX), 2, this.rows - 40);
    const j1 = clamp(Math.floor((Math.min(lead, tail + 64) + AHEAD - S0) / DX), j0 + 20, this.rows - 4);
    if (j0 === this.j0 && j1 === this.j1) return;
    this._need(j1 + 3);
    for (let j = this.j0; j < this.j1; j++) if (j < j0 || j >= j1) for (const A of [this.eta, this.phi, this.foam, this.h, this.back, this.brk, this.lap]) A.fill(0, j * W, j * W + W);
    for (let j = j0; j < j1; j++) if (j < this.j0 || j >= this.j1) this.foam.set(this.foam0.subarray(j * W, j * W + W), j * W);
    this.j0 = j0; this.j1 = j1;
  }

  // ── what disturbs it ─────────────────────────────────────────────────────
  // add amt x a smooth round (or long) hump to a field, in river coordinates
  _hump(A, s, u, ls, lu, amt) { const W = this.W;
    const j0 = Math.max(this.j0, Math.ceil((s - ls - S0) / DX)), j1 = Math.min(this.j1 - 1, Math.floor((s + ls - S0) / DX));
    for (let j = j0; j <= j1; j++) {
      const ss = S0 + j * DX, c0 = this.river.cx(ss) + u, qs = ((ss - s) / ls) ** 2;
      const i0 = Math.max(this.a[j], Math.ceil((c0 - lu) / DX) - this.off[j]), i1 = Math.min(this.b[j], Math.floor((c0 + lu) / DX) - this.off[j]);
      for (let i = i0; i <= i1; i++) {
        const c = j * W + i, k = 1 - qs - (((this.off[j] + i) * DX - c0) / lu) ** 2;
        if (k > 0 && this.deep[c] > 0) A[c] += amt * k * k;
      }
    }
  }
  // Something hits the water: a hole is punched in it, the water that was there stands up
  // round the hole, and over the next moments a ring runs off. Spread over a tenth of a second.
  kick(x, z, amp) {
    if (this.hits.length < 32) this.hits.push({ s: -z, u: x - this.river.cx(-z), amp: Math.min(.8, amp), n: 6 });
  }
  _hits() {
    for (let i = this.hits.length - 1; i >= 0; i--) {
      const { s, u, amp } = this.hits[i], r = 2 + amp;
      this._hump(this.eta, s, u, r, r, amp * .34);
      this._hump(this.eta, s, u, r * .62, r * .62, -amp * .52);
      this._hump(this.phi, s, u, r, r, -amp * .55);
      this._hump(this.foam, s, u, r * .9, r * .9, amp * .5);
      if (!--this.hits[i].n) this.hits.splice(i, 1);
    }
  }
  // a wave off the sea, `h` high at (s, u): white down its face, and clean again soon after it has gone by. Only a picture: nothing floats on foam
  crest(s, u, w, h, dt) {
    const k = clamp((h - .35) / .7, 0, 1); if (!k) return;
    this._hump(this.foam, s - .6, u, .9, w * 1.05, 1.2 * k * dt); this._hump(this.brk, s - .7, u, .85, w * .95, 2.1 * k);
  }
  // A thing afloat, moving at (vx, vz) THROUGH the water: it dents the surface under
  // it, and as it goes it piles water up ahead and leaves a hollow behind. That is a wake.
  press(x, z, k, vx = 0, vz = 0) { const W = this.W;
    const s = -z, vs = -vz, r = 1.5, dt = 1 / 60;
    const j0 = Math.max(this.j0, Math.ceil((s - r - S0) / DX)), j1 = Math.min(this.j1 - 1, Math.floor((s + r - S0) / DX));
    const fast = Math.hypot(vx, vs), white = Math.max(0, fast - 2) * .5 * k * dt;
    for (let j = j0; j <= j1; j++) {
      const ds = S0 + j * DX - s, i0 = Math.max(this.a[j], Math.ceil((x - r) / DX) - this.off[j]), i1 = Math.min(this.b[j], Math.floor((x + r) / DX) - this.off[j]);
      for (let i = i0; i <= i1; i++) {
        const c = j * W + i, dx = (this.off[j] + i) * DX - x, q = 1 - (dx * dx + ds * ds) / (r * r);
        if (q <= 0 || !this.deep[c]) continue;
        this.phi[c] -= SURGE.press * k * q * q * dt;
        this.eta[c] += SURGE.bow * k * 4 * q / (r * r) * (vx * dx + vs * ds) * dt;
        this.foam[c] += white * q;
      }
    }
  }

  // Each feature lives its own irregular cycle: it stands up, then it goes.
  _cycles(dt) {
    const lo = S0 + this.j0 * DX, hi = S0 + this.j1 * DX;
    for (let n = 1; n < this.feats.length; n++) {
      const o = this.feats[n];
      if (o.s < lo - 4 || o.s > hi) continue;
      const was = o.p;
      o.p += dt / o.T; o.broke *= Math.exp(-dt / .45);
      const x = this.river.cx(o.s) + o.u;
      if (o.p >= 1) {
        o.p -= 1; o.peak = .45 + .75 * this._rnd();
        o.T = o.kind === TRAIN ? 2 + 3.6 * this._rnd() : o.kind === POUR ? .7 + 1.1 * this._rnd() : 3 + 1.6 * this._rnd();
        if (o.kind === POUR) {                              // the pour throws a wave, never twice from the same place
          this._hump(this.phi, o.s + 2, (this._rnd() * 2 - 1) * o.w * .8, 2.2, 2.6, -SURGE.pour * o.A * (.6 + o.peak) * 6.5);
          o.broke = 1;
        }
      }
      if (o.kind === TRAIN) {
        const up = o.p < .72 ? o.p / .72 : Math.max(0, 1 - (o.p - .72) / .12);
        o.v = -.55 + (.55 + o.peak) * up * up * (3 - 2 * up);
        if (was < .72 && o.p >= .72 && o.peak > .7) {       // too steep to stand: it falls down its own face
          o.broke = 1;
          for (const k of [-.5, .5]) this._hump(this.phi, o.s, o.u + k * o.w, 2.1, 2.1, -.17 * o.A * o.peak * 6.5);
        }
        this.sv[n] = SURGE.train * o.v; this.hv[n] = 0;
        this.bv[n] = clamp(.3 + .45 * o.v + .7 * o.broke, 0, 1);
      } else {
        // a hole fills and holds, for two or three seconds at the most, and then it flushes
        const grip = o.kind === POUR ? .5 : 1;
        const on = o.p < .55 ? Math.min(1, o.p / .12) : 0, off = o.p >= .55 && o.p < .95 ? Math.min(1, (.95 - o.p) / .08) : 0;
        o.hold += ((on * SURGE.hold - off * Math.max(3, SURGE.flush * this.river.speed(o.s))) * grip - o.hold) * Math.min(1, dt * 7);
        if (o.kind !== POUR && was < .55 && o.p >= .55) { o.broke = 1; this.kick(x, -(o.s + 2.8 * o.z), .12 * o.A * o.z); }
        this.hv[n] = o.hold; o.up += (.5 * on * o.peak - off - o.up) * Math.min(1, dt * 7);     // the pile that kept you falls flat
        this.sv[n] = o.up * (o.kind === POUR ? .5 : 1) + .5 * o.broke * (o.kind === POUR ? 1 : 0);
        this.bv[n] = clamp(.55 + .25 * on + .5 * o.broke, 0, 1);
      }
    }
    // the walls throw it back: a slab of water, long as a car, that runs out across the river
    for (const w of this.walls) {
      if (w.s < lo || w.s > hi) continue;
      if ((w.t -= dt) < 0) { w.t = 1.8 + 3.6 * this._rnd(); w.run = .3; w.amp = SURGE.wall * w.k * (.5 + .8 * this._rnd()); }
      if (w.run > 0) {
        w.run -= dt;
        const u = w.side * (this.river.halfW(w.s) - .5);
        this._hump(this.eta, w.s, u, 3.6, 1.7, w.amp * dt / .16);
        this._hump(this.foam, w.s, u, 3.4, 1.4, dt * 2.5 * w.k);
      }
    }
  }

  step(dt) { const W = this.W;
    this._cycles(dt); this._hits();
    const { eta, phi, foam, e1, p1, f1, wz, wx, oE, oS, lap, h, back, brk, stand, pull, brk0, id, sv, hv, bv, off, a, b, j0, j1 } = this;
    // carried by the current: along the river, then across it
    for (let j = j0; j < j1; j++) {
      const m2 = -2 * W + off[j] - off[j - 2], m1 = -W + off[j] - off[j - 1], q1 = W + off[j] - off[j + 1], q2 = 2 * W + off[j] - off[j + 2];
      for (let c = j * W + a[j] - 2, e = j * W + b[j] + 2, o = c * 5; c <= e; c++, o += 5) {
        const A = wz[o], B = wz[o + 1], C = wz[o + 2], D = wz[o + 3], E = wz[o + 4];
        e1[c] = A * eta[c + m2] + B * eta[c + m1] + C * eta[c] + D * eta[c + q1] + E * eta[c + q2];
        p1[c] = A * phi[c + m2] + B * phi[c + m1] + C * phi[c] + D * phi[c + q1] + E * phi[c + q2];
        f1[c] = A * foam[c + m2] + B * foam[c + m1] + C * foam[c] + D * foam[c + q1] + E * foam[c + q2];
      }
    }
    const gdt = G * dt, dampP = 1 - .35 * dt;
    for (let j = j0; j < j1; j++) for (let c = j * W + a[j], e = j * W + b[j], o = c * 5; c <= e; c++, o += 5) {
      const A = wx[o], B = wx[o + 1], C = wx[o + 2], D = wx[o + 3], E = wx[o + 4];
      const y = eta[c] = A * e1[c - 2] + B * e1[c - 1] + C * e1[c] + D * e1[c + 1] + E * e1[c + 2];
      phi[c] = (A * p1[c - 2] + B * p1[c - 1] + C * p1[c] + D * p1[c + 1] + E * p1[c + 2]) * dampP - gdt * y;
      foam[c] = A * f1[c - 2] + B * f1[c - 1] + C * f1[c] + D * f1[c + 1] + E * f1[c + 2];
    }
    // the wave itself. What leaves by one face enters by the next, so no water is made
    const hd = H * dt, i2 = 1 / (DX * DX);
    for (let j = j0; j < j1; j++) {
      const up = -W + off[j] - off[j - 1], dn = W + off[j] - off[j + 1];
      for (let c = j * W + a[j], e = j * W + b[j]; c <= e; c++) {
        const p = phi[c];
        const l = (oE[c] * (phi[c + 1] - p) + oE[c - 1] * (phi[c - 1] - p) + oS[c] * (phi[c + up] - p) + oS[c + dn] * (phi[c + dn] - p)) * i2;
        lap[c] = l; eta[c] -= hd * l;
      }
    }
    // where it is too steep it breaks: that costs it height and speed, and it goes white
    const fade = Math.exp(-dt / SURGE.fade), dampE = 1 - .25 * dt, visc = .1 * dt, rag = this.rag, deep = this.deep, stir = Math.imul(++this.tick / 9 | 0, 2654435);
    for (let j = j0; j < j1; j++) {
      const up = -W + off[j] - off[j - 1], dn = W + off[j] - off[j + 1], edge = Math.min(1, (j - j0) / TAPER, (j1 - 1 - j) / TAPER);
      for (let c = j * W + a[j], e = j * W + b[j]; c <= e; c++) {
        // the bank is drawn in steps of a cell: rub them smooth ALONG the wall, or each one rings
        if (deep[c] < 1) { eta[c] += .16 * (oS[c] > 0 ? eta[c + up] - eta[c] : 0) + .16 * (oS[c + dn] > 0 ? eta[c + dn] - eta[c] : 0); eta[c] *= .985; }
        const gx = eta[c + 1] - eta[c - 1], gs = eta[c + dn] - eta[c + up], y = eta[c], n = id[c];
        let steep = (gx * gx + gs * gs - .11) * 3.2;
        steep = steep > 0 ? steep < 1 ? steep : 1 : 0;
        const k = brk0[c] * (n ? bv[n] : .6) + steep, br = k < 1 ? k : 1;
        brk[c] = br;
        const f = (foam[c] + (br > .12 ? (br - .12) * (1 - foam[c]) * rag[c + stir & 4095] * 4.5 * dt : 0)) * fade;
        foam[c] = f > 1 ? 1 : f > 0 ? f : 0;
        // An eddy running back up a wall can feed one corner without end (one seed in eight grew a
        // spike taller than the canyon). Past any height a real wave reaches, the push leaks away.
        phi[c] += (visc + steep * .012 + (y > .6 || y < -.6 ? .07 : 0)) * lap[c];
        eta[c] = y * (y > .8 || y < -.8 ? .9 : dampE - steep * .03) * (edge < 1 ? .9 + .1 * edge : 1);
        h[c] = (eta[c] + stand[c] * sv[n]) * edge;
        back[c] = pull[c] * hv[n] * edge;
      }
      const g = this.ghost[j];
      for (let i = 0; i < g.length; i += 2) {
        const c = g[i], s = g[i + 1];
        eta[c] = eta[s]; phi[c] = phi[s]; foam[c] = foam[s]; h[c] = h[s]; back[c] = 0; brk[c] = brk[s];
      }
    }
  }

  // ── what the outside reads ───────────────────────────────────────────────
  _at(A, x, z) { const W = this.W;
    const fj = (-z - S0) / DX, j = Math.floor(fj);
    if (!(j >= 0 && j < this.rows - 1)) return 0;
    const t = fj - j, fx = x / DX, i = Math.floor(fx), q = fx - i;
    const c = i - this.off[j], d = i - this.off[j + 1];
    const p = c >= 0 && c < W - 1 ? A[j * W + c] * (1 - q) + A[j * W + c + 1] * q : 0;
    const r = d >= 0 && d < W - 1 ? A[j * W + W + d] * (1 - q) + A[j * W + W + d + 1] * q : 0;
    return p * (1 - t) + r * t;
  }
  height(x, z) { return this._at(this.h, x, z); }
  // the vertical speed of the wave itself, for what rides on it
  climb(x, z) { return -H * this._at(this.lap, x, z); }
  // what this adds to the current: the waves' own push, the eddies, and the breath of a hole
  push(x, z, out) {
    const e = DX / 2, P = this.phi;
    this._far(z);                                         // a log far ahead must meet the same eddies whether or not anybody looked
    out.x += clamp((this._at(P, x + e, z) - this._at(P, x - e, z)) / DX, -3, 3) + this._at(this.ex, x, z);
    out.z += clamp((this._at(P, x, z + e) - this._at(P, x, z - e)) / DX, -3, 3) + this._at(this.ez, x, z) + this._at(this.back, x, z);
  }
  // Past the simulated stretch the answer is the resting one, so far water is not bare.
  foamAt(x, z) { return this._far(z) ? this._at(this.foam0, x, z) : clamp(this._at(this.foam, x, z), 0, 1); }
  breakAt(x, z) { return this._far(z) ? .6 * this._at(this.brk0, x, z) : clamp(this._at(this.brk, x, z), 0, 1); }
  _far(z) {
    const j = (-z - S0) / DX;
    if (j >= this.j0 && j < this.j1 - 1) return false;
    if (j >= 0) this._need(Math.min(this.rows - 1, Math.floor(j) + 1));     // a pure table: looking at it changes nothing
    return true;
  }
}
