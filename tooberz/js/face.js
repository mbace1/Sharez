// FACES — what fear.js decided, drawn. Only the view uses this.
//
// The eyes, brows, mouth, sweat and spat water of one rider are ONE unlit mesh
// whose vertices are rewritten each frame, so a face that can do anything costs
// one draw call. It is unlit on purpose: white eyes have to read in shadow and
// at fifteen metres.
//
// The player is seen from behind, so the back of the head has to be scared too:
// the head turns right round, the hat leaves it, the shoulders come up, the arms
// go everywhere and the sweat flies off sideways. All of it is laid on top of
// where the physics put the body; nothing here goes back to the sim.

import * as THREE from '../vendor/three.module.min.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const tmp = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), dirV = new THREE.Vector3(), DOWN = new THREE.Vector3(0, -1, 0), tmpC = new THREE.Color();
const COLS = 12, DROPS = 7, FAR = 48;
const INK = '#2b1d2a', WHITE = '#fffaf0', TEETH = '#fffdf2', GUM = '#5c0f22', TONGUE = '#ff6f7d', WET = '#a9ecff';

// eye: size, pup: pupil, lid: how far down (1.1 open, -1 shut), brow: height, tilt: inner ends up
// w/top/bot: the mouth, n: how square, curve: corners up, skew: a smirk, up/low: teeth, tng: tongue
const POSE = {
  calm:   { eye: .088, pup: .046, lid: .5,  brow: .06, tilt: .16,  w: .085, top: .006, bot: .016, n: 2,   curve: .028, skew: 0,    up: 0,    low: 0,    tng: 0,   cy: .165, puff: 0, shut: 0, rise: 0,   grit: 0 },
  grit:   { eye: .094, pup: .046, lid: .5,  brow: -.03, tilt: -.45, w: .125, top: .034, bot: .036, n: 4.5, curve: .0,  skew: 0,    up: .036, low: .036, tng: 0,   cy: .15,  puff: 0, shut: 0, rise: .02, grit: 1 },
  uhoh:   { eye: .128, pup: .038, lid: 1.1, brow: .075, tilt: .55, w: .15,  top: .036, bot: .042, n: 4,   curve: -.045, skew: 0,   up: .04,  low: .04,  tng: 0,   cy: .15,  puff: 0, shut: 0, rise: .05, grit: 1 },
  terror: { eye: .168, pup: .024, lid: 1.1, brow: .17, tilt: .7,   w: .165, top: .06,  bot: .225, n: 2.5, curve: -.01, skew: 0,   up: .045, low: 0,    tng: .1,  cy: .155, puff: 0, shut: 0, rise: .11, grit: 0 },
  gargle: { eye: .135, pup: .03,  lid: 1.1, brow: .1,  tilt: .5,   w: .05,  top: .034, bot: .034, n: 2,   curve: 0,    skew: 0,   up: 0,    low: 0,    tng: 0,   cy: .15,  puff: 1, shut: 0, rise: .03, grit: 0 },
  gasp:   { eye: .15,  pup: .034, lid: 1.1, brow: .15, tilt: .35,  w: .1,   top: .085, bot: .12,  n: 2,   curve: 0,    skew: 0,   up: 0,    low: 0,    tng: .05, cy: .15,  puff: 0, shut: 0, rise: .1,  grit: 0 },
  dazed:  { eye: .13,  pup: .05,  lid: .3,  brow: .06, tilt: .3,   w: .12,  top: .012, bot: .07,  n: 2.6, curve: -.02, skew: .035, up: 0,   low: 0,    tng: .1,  cy: .16,  puff: 0, shut: 0, rise: 0,   grit: 0 },
  relief: { eye: .115, pup: .04,  lid: -1,  brow: .1,  tilt: .3,   w: .185, top: .012, bot: .15,  n: 2.2, curve: .07,  skew: 0,   up: .045, low: 0,    tng: .06, cy: .15,  puff: .35, shut: 1, rise: .03, grit: 0 },
  smug:   { eye: .108, pup: .05,  lid: .02, brow: .05, tilt: -.35, w: .135, top: .012, bot: .05,  n: 2.4, curve: .05,  skew: .045, up: .034, low: 0,   tng: 0,   cy: .155, puff: .2, shut: 0, rise: 0,  grit: 0 },
};
const KEYS = Object.keys(POSE.calm);

export class Face {
  // `head` is the group the skull hangs in, `hat` whatever sits on it, `kind` its name in CREW
  constructor(head, hat, kind, { skin, hair, phone }) {
    this.head = head; this.hat = hat; this.kind = kind;
    this.now = { ...POSE.calm }; this.yaw = this.pitch = this.vy = this.vp = 0;
    this.lift = this.liftV = this.slap = 0; this.flail = this.clutch = 0; this.force = ''; this.spill = 0;
    this.off = kind === 'trucker' || kind === 'bandana' ? .022 : 0;      // the moustache is in the way
    const pos = [], col = [], ix = [];
    const add = (verts, index, color) => {
      const at = pos.length / 3; tmpC.set(color);
      for (const p of verts) { pos.push(p[0], p[1], p[2]); col.push(tmpC.r, tmpC.g, tmpC.b); }
      for (const i of index) ix.push(at + i);
      return { at, n: verts.length, base: Float32Array.from(verts.flat()) };
    };
    const ball = (a, b, color) => { const g = new THREE.SphereGeometry(1, a, b), p = g.attributes.position, v = []; for (let i = 0; i < p.count; i++) v.push([p.getX(i), p.getY(i), p.getZ(i)]); return add(v, g.index.array, color); };
    const strip = color => { const v = [], i = []; for (let k = 0; k <= COLS; k++) { v.push([0, 0, 0], [0, 0, 0]); if (k < COLS) i.push(2 * k, 2 * k + 1, 2 * k + 2, 2 * k + 1, 2 * k + 3, 2 * k + 2); } return add(v, i, color); };
    const [a, b] = phone ? [10, 7] : [16, 10];
    const lidCol = '#' + new THREE.Color(skin).multiplyScalar(.8).getHexString();
    this.eyes = [-1, 1].map(side => ({ side, rim: ball(a, b, INK), white: ball(a, b, WHITE), pup: ball(8, 6, INK), glint: ball(5, 4, WHITE), lid: ball(a, b, lidCol), arc: strip(INK), brow: ball(8, 6, hair) }));
    this.lips = strip(INK); this.gum = strip(GUM); this.tongue = strip(TONGUE); this.up = strip(TEETH); this.low = strip(TEETH);
    this.bars = Array.from({ length: 5 }, () => add([[-1, -1, 0], [1, -1, 0], [-1, 1, 0], [1, 1, 0]], [0, 1, 2, 1, 3, 2], INK));
    // a drop is a ball with its top pulled to a point
    this.drops = Array.from({ length: DROPS }, () => { const d = ball(6, 5, WET); for (let i = 1; i < d.base.length; i += 3) if (d.base[i] > 0) d.base[i] *= 2.1; return d; });
    const g = this.geo = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .35, 0), 1.7);
    this.out = g.attributes.position.array;
    this.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    head.add(this.mesh);
    const cg = new THREE.SphereGeometry(.15, phone ? 8 : 12, phone ? 6 : 8), cm = new THREE.MeshStandardMaterial({ color: skin, roughness: .6 });
    this.cheeks = [-1, 1].map(s => { const m = new THREE.Mesh(cg, cm); m.position.set(s * .235, .17, .235); m.visible = false; head.add(m); return m; });
  }

  // one rigid part: place, scale, turn about z
  _put(p, x, y, z, sx, sy, sz, rz = 0) {
    const o = this.out, b = p.base, c = Math.cos(rz), s = Math.sin(rz);
    for (let i = 0, j = p.at * 3; i < b.length; i += 3, j += 3) {
      const X = b[i] * sx, Y = b[i + 1] * sy;
      o[j] = x + X * c - Y * s; o[j + 1] = y + X * s + Y * c; o[j + 2] = z + b[i + 2] * sz;
    }
  }
  _hide(p) { this.out.fill(0, p.at * 3, (p.at + p.n) * 3); }
  // the top of an eye, cut off level at c
  _lid(p, x, y, z, r, c, rz) {
    if (c > .98) return this._hide(p);
    const o = this.out, b = p.base, cs = Math.cos(rz), sn = Math.sin(rz), lim = Math.sqrt(Math.max(0, 1 - c * c));
    for (let i = 0, j = p.at * 3; i < b.length; i += 3, j += 3) {
      let X = b[i], Y = b[i + 1], Z = b[i + 2];
      if (Y < c) { const h = Math.sqrt(Math.max(1e-6, 1 - Y * Y)), k = c > 0 || h > lim ? Math.min(1, lim / h) : 1; X *= k; Z *= k; Y = c; }
      X *= r; Y *= r;
      o[j] = x + X * cs - Y * sn; o[j + 1] = y + X * sn + Y * cs; o[j + 2] = z + Z * r * .62;
    }
  }
  // a band between two curves across the mouth, wrapped round the front of the head
  _band(p, w, z, f) {
    const o = this.out, zb = .405 + this.off + z;
    for (let k = 0, j = p.at * 3; k <= COLS; k++) {
      const u = -Math.cos(Math.PI * k / COLS), x = u * w, [a, b] = f(u), zz = zb - 2.3 * x * x;
      o[j++] = x; o[j++] = a; o[j++] = zz; o[j++] = x; o[j++] = b; o[j++] = zz;
    }
  }
  _mouth(P, t, wob) {
    const w = P.w * (1 + wob * .1 * Math.sin(t * 41)), top = P.top, bot = P.bot * (1 + wob * .13 * Math.sin(t * 33 + 1)), g = .02;
    const e = u => Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), P.n)), 1 / P.n);
    const mid = u => P.cy + P.curve * (u * u - .3) + P.skew * u + wob * .012 * Math.sin(u * 7 + t * 37);
    const hi = u => mid(u) + top * e(u), lo = u => mid(u) - bot * e(u);
    this._band(this.lips, w + g, 0, u => [mid(u) + (top + g) * e(u) + .001, mid(u) - (bot + g) * e(u) - .001]);
    this._band(this.gum, w, .004, u => [hi(u), lo(u)]);
    if (P.tng > .01) this._band(this.tongue, w * .68, .008, u => { const L = lo(u * .68); return [Math.min(hi(u * .68), L + P.tng * e(u) * (1 + .25 * wob * Math.sin(t * 29))), L]; }); else this._hide(this.tongue);
    if (P.up > .004) this._band(this.up, w * .93, .012, u => { const H = hi(u * .93), L = lo(u * .93); return [H, Math.max(L, H - P.up)]; }); else this._hide(this.up);
    if (P.low > .004) this._band(this.low, w * .93, .012, u => { const H = hi(u * .93), L = lo(u * .93); return [Math.min(H, L + P.low), L]; }); else this._hide(this.low);
    this.bars.forEach((b, i) => {
      if (P.grit < .5) return this._hide(b);
      const u = (i - 2) * .34, x = u * w, H = hi(u), L = lo(u);
      this._put(b, x, (H + L) / 2, .405 + this.off + .017 - 2.3 * x * x, .0055, (H - L) / 2, 1);
    });
  }

  // f: this rider's fear. v: the view's rider. Called after the physical arms are placed.
  pose(v, tu, f, { t, dt, cam, seen, view }) {
    const mood = this.force || (f.mood === 'calm' && (tu.charging || tu.grip) ? 'grit' : f.mood), i = tu.id, P = this.now, T = POSE[mood];
    this.force = '';
    const k = 1 - Math.exp(-dt * 20);
    for (const q of KEYS) P[q] += (T[q] - P[q]) * k;
    P.grit = T.grit && P.top + P.bot > .05 ? 1 : 0;
    const scared = f.fear, wild = mood === 'terror' ? 1 : 0, falling = f.falling && tu.seated;

    // ── the head: a stiff spring, so a look round is a snap with a wobble on the end
    const L = f.look; let wy = 0, wp = 0;
    if (L.k !== 'ahead' && dt >= 0) {
      if (L.k === 'lens') tmp.copy(cam); else tmp.set(L.x, L.y, L.z);
      v.bean.updateWorldMatrix(true, false); v.bean.worldToLocal(tmp); tmp.y -= .35;
      wy = clamp(Math.atan2(tmp.x, tmp.z), -2.75, 2.75); wp = clamp(-Math.atan2(tmp.y, Math.hypot(tmp.x, tmp.z)), -.5, .5);
      // do not spin the long way when the look is dead astern
      if (Math.abs(wy) > 2.4 && this.yaw * wy < 0 && Math.abs(this.yaw) > 1) wy = -wy;
      if (L.k === 'point') { wy = clamp(wy, -1.1, 1.1); }
    }
    for (let left = Math.min(dt, .1); left > 1e-6; left -= 1 / 120) {
      const h = Math.min(left, 1 / 120);
      this.vy += ((wy - this.yaw) * 360 - this.vy * 25) * h; this.yaw += this.vy * h;
      this.vp += ((wp - this.pitch) * 360 - this.vp * 28) * h; this.pitch += this.vp * h;
      // ── the hat: up while you fall, and a slap when it comes home
      const up = this.kind === 'glasses' && mood !== 'calm' && mood !== 'smug' && mood !== 'relief' && mood !== 'grit' ? .2 : 0;
      const want = falling ? .3 + Math.min(.34, f.fallT * .5) : up + (wild ? .07 : 0);
      this.liftV += ((want - this.lift) * (falling ? 190 : 260) - this.liftV * (falling ? 13 : 15)) * h; this.lift += this.liftV * h;
      if (this.lift < 0) { if (this.liftV < -1.2) this.slap = 1; this.lift = 0; this.liftV = 0; }
    }
    this.slap = Math.max(0, this.slap - dt * 5);
    const shake = (mood === 'uhoh' ? .035 : wild ? .06 : 0) * Math.sin(t * 58 + i);
    this.head.rotation.set(this.pitch + (mood === 'relief' ? -.22 + .07 * Math.sin(t * 24) : 0), this.yaw + shake, (mood === 'dazed' ? .3 * Math.sin(t * 5) : mood === 'smug' ? .14 : 0) + shake * .6, 'YXZ');
    this.head.position.y = P.rise + (mood === 'relief' ? .02 * Math.sin(t * 24) : 0);
    const st = 1 + P.rise * .9 - .1 * this.slap; this.head.scale.set(1 / Math.sqrt(st), st, 1 / Math.sqrt(st));
    const l = this.lift, flap = Math.sin(t * 23 + i);
    if (this.kind === 'braid') { this.hat.rotation.set(Math.min(1.5, l * 3.4) + flap * l * .5, 0, flap * l * .5); this.hat.position.set(0, l * .35, 0); }
    else { this.hat.position.set(0, l, l * -.12); this.hat.rotation.set(-l * .5 + flap * l * .16, 0, (mood === 'gasp' || mood === 'gargle' || mood === 'dazed' ? .2 : 0) + flap * l * .28); }
    this.hat.scale.set(1 + this.slap * .16, 1 - this.slap * .3, 1 + this.slap * .16);

    // ── arms, on top of the physical ones: hands up in the air, or hanging on to the tube
    const busy = tu.swingT > 0 || tu.squirting || tu.grip || tu.grippedBy, e = q => 1 - Math.exp(-dt * q);
    const over = !tu.seated && (mood === 'gasp' || mood === 'gargle');
    this.flail += ((falling || over ? 1 : wild ? .55 : mood === 'relief' && f.big ? .9 : 0) - this.flail) * e(falling ? 14 : 9);
    this.clutch += ((mood === 'uhoh' && tu.seated ? 1 : 0) - this.clutch) * e(8);
    for (let a = 0; a < 2; a++) {
      const arm = v.arms[a], sg = a ? 1 : -1, ph = t * (falling ? 21 : 13) + a * 2.2 + i, hold = busy || a && tu.charging;
      arm.position.y += P.rise * .9;                                     // shoulders up round the ears
      const w = hold ? 0 : Math.max(this.flail, this.clutch * (a ? .85 : tu.item ? .85 : .7));
      arm.scale.y = 1 + (hold ? 0 : this.flail * .22);
      if (w < .02) continue;
      if (this.flail >= this.clutch) dirV.set(sg * (.55 + .45 * Math.sin(ph)), .95 + .3 * Math.cos(ph * .8), .55 * Math.cos(ph)).normalize();
      else dirV.set(sg * (.5 + .05 * Math.sin(t * 50)), -.72, .42).normalize();
      tmp.set(sg * .45, .27 + P.rise * .9, 0).addScaledVector(dirV, .27 * arm.scale.y);
      tmp.applyQuaternion(v.g.quaternion).add(v.g.position);
      tmpQ.setFromUnitVectors(DOWN, dirV).premultiply(v.g.quaternion);
      arm.position.lerp(tmp, w); arm.quaternion.slerp(tmpQ, w);
      if (!a && v.cup.visible && !tu.beer && this.flail > .05) {         // the can goes with the hand, the beer does not
        tmp.set(0, -.3 * arm.scale.y, .1).applyQuaternion(arm.quaternion).add(arm.position);
        v.cup.position.lerp(tmp, Math.min(1, this.flail * 1.6)); v.cup.quaternion.copy(arm.quaternion); v.cup.rotateX(Math.PI + .5 * Math.sin(ph));
        if (falling && seen && (this.spill -= dt) < 0) { this.spill = .09; view.burst(v.cup.position.x, v.cup.position.y + .2, v.cup.position.z, 2, 1.6, .1, '#ffb02e', 1.4); }
      }
    }
    this.mesh.visible = seen;
    const puff = P.puff * (mood === 'gargle' ? 1 + .14 * Math.sin(t * 27) : 1);
    for (const c of this.cheeks) { c.visible = seen && puff > .06; if (c.visible) c.scale.setScalar(Math.max(.3, Math.min(1.25, .35 + puff))); }
    if (!seen) return;

    // ── eyes: where they point is the look, minus how far the head has already turned
    const ox = L.k === 'ahead' ? 0 : clamp((wy - this.yaw) * 1.4, -1, 1), oy = L.k === 'ahead' ? 0 : L.k === 'point' ? -.75 : clamp(-wp, -.6, .6);
    this.eyes.forEach((E, n) => {
      const s = E.side, r = P.eye * (mood === 'dazed' ? (n ? 1.1 : .9) : wild ? 1 + .05 * Math.sin(t * 47 + n * 2) : 1);
      const x = s * Math.max(.13, r * .93), y = .372 + r * .22, z = .315, blink = this._blink(t, i, mood);
      let px = ox, py = oy, pr = P.pup;
      if (mood === 'dazed') { px = .55 * Math.cos(t * 8 + n * 2.4); py = .55 * Math.sin(t * 8 + n * 2.4); pr *= n ? .6 : 1.25; }
      else if (mood === 'gargle') { px = -s * .45; py = .25; }
      else if (mood === 'smug') py -= .3;
      else if (wild) { px += .12 * Math.sin(t * 53 + n); py += .1 * Math.cos(t * 49 + n); }
      const room = r - pr * 1.15, X = px * room * .8, Y = py * room * .8, dz = Math.sqrt(Math.max(.05, 1 - (X * X + Y * Y) / (r * r))) * r * .55;
      this._put(E.rim, x, y, z - .008, r + .017, r + .017, r * .4);
      this._put(E.white, x, y, z, r, r, r * .55);
      if (P.shut > .5) { this._hide(E.pup); this._hide(E.glint); this._hide(E.white); this._hide(E.rim); this._hide(E.lid); }
      else {
        this._put(E.pup, x + X, y + Y, z + dz, pr, pr, .012);
        this._put(E.glint, x + X - pr * .3, y + Y + pr * .35, z + dz + .01, pr * .3, pr * .3, .006);
        this._lid(E.lid, x, y, z, r * 1.07, Math.min(P.lid, 1 - blink * 1.9), mood === 'smug' ? s * .12 : 0);
      }
      // laughing eyes are two arches
      if (P.shut > .5) { const o = this.out; for (let q = 0, j = E.arc.at * 3; q <= COLS; q++) { const a = Math.PI * q / COLS, c = Math.cos(a), h = Math.sin(a), th = .017 + .014 * h; for (const d of [-th, th]) { o[j++] = x - c * (.092 + d); o[j++] = .345 + h * (.1 + d); o[j++] = z + .075 - .12 * Math.abs(c * s < 0 ? c : 0); } } }
      else this._hide(E.arc);
      const by = y + r + .035 + P.brow * .35 + (mood === 'smug' && n ? .07 : 0) + (wild ? .012 * Math.sin(t * 31 + n) : 0);
      this._put(E.brow, x * 1.03, by, z + .035, .098, .027, .035, -s * P.tilt * (mood === 'smug' && n ? -.6 : 1));
    });
    this._mouth(P, t, wild ? 1 : mood === 'gargle' ? .8 : mood === 'uhoh' ? .45 : mood === 'relief' ? .5 : 0);

    // ── drops: sweat off the crown, bubbles from the lips, or a mouthful of river
    const spit = mood === 'gasp' && f.was === 'gargle' && f.age < .9, bub = mood === 'gargle', sweat = mood === 'uhoh' || wild;
    this.drops.forEach((d, n) => {
      const ph = (t * (bub ? 1.3 : sweat ? 1.9 : 2.2) + n * .618) % 1, s = n & 1 ? 1 : -1;
      if (bub) { const r = .035 + .035 * ((n * 5) % 3) / 2; this._put(d, .06 * Math.sin(t * 9 + n * 2) + s * (.03 + Math.min(1, ph * 3) * .3), .14 + ph * .95, .46 + .05 * Math.sin(n * 3), r, r * .62, r); }
      else if (spit) { const r = .056 * Math.min(1, .35 + ph * 2.5), T2 = ph * .55; this._put(d, ((n * 3) % 5 - 2) * .2 * ph, .13 + 1.1 * T2 - 4.6 * T2 * T2, .45 + 2.2 * T2, r, r, r, 0); }
      else if (sweat) {
        const a = .25 + (n >> 1) * .42, far = .1 + ph * (wild ? .62 : .36), r = (wild ? .062 : .05) * Math.sin(Math.PI * Math.min(1, ph * 1.15 + .1));
        this._put(d, s * (.36 * Math.cos(a * .7) + far * Math.cos(a)), .5 + far * Math.sin(a) + .16 * Math.sin(a) - ph * ph * .18 + (wild ? .1 : 0), -.02, r, r, r, s * -(Math.PI / 2 - a));
      } else this._hide(d);
    });
    this.geo.attributes.position.needsUpdate = true;
  }
  _blink(t, i, mood) {
    if (mood === 'terror' || mood === 'uhoh') return 0;
    const q = (t * .37 + i * .29) % 1; return q < .045 ? Math.sin(Math.PI * q / .045) : 0;
  }
}
export const faceSeen = (p, c) => Math.hypot(p.x - c.x, p.z - c.z) < FAR;
// before the first step, and for a view nobody gave a Fear to
export const REST = { fear: 0, mood: 'calm', was: 'calm', age: 9, fallT: 0, falling: false, big: 0, look: { k: 'ahead' } };
