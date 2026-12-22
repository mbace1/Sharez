// FACES — what fear.js decided, drawn. Only the view uses this.
//
// The eyes, brows, mouth, sweat and spat water of one rider are ONE unlit mesh
// whose vertices are rewritten each frame, so a face that can do anything costs
// one draw call. It is unlit on purpose: white eyes have to read in shadow and
// at fifteen metres.
//
// The player is seen from behind, so the back of the head has to act too:
// the head turns right round, the hat leaves it, the shoulders come up, the arms
// go everywhere and the sweat flies off sideways. All of it is laid on top of
// where the physics put the body; nothing here goes back to the sim.

import * as THREE from '../vendor/three.module.min.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const tmp = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), dirV = new THREE.Vector3(), DOWN = new THREE.Vector3(0, -1, 0), tmpC = new THREE.Color();
const COLS = 12, DROPS = 7, FAR = 48;
const INK = '#2b1d2a', WHITE = '#fffaf0', TEETH = '#fffdf2', GUM = '#5c0f22', TONGUE = '#ff6f7d', WET = '#a9ecff';

// eye: size, pup: pupil, lid: how far down (1.1 open, -.25 shut), und: the lower lid the same way,
// brow: height, tilt: inner ends up. l/r on the end: that much more on one side (r is screen left).
// gx/gy: gaze, div: eyes apart (minus: crossed), up2: one eye up and one down
// w/top/bot: the mouth, mx: pushed to a side, n: how square, curve: corners up, skew: a smirk,
// snarl: one side of the lip lifted, wave: a wobbly line, up/low: teeth, grit: the lines between
// them, tng: tongue in the mouth, tout/tx: tongue out of it, puff + pl/pr: cheeks,
// roll/nod: the head, drip: a drop on the nose, shut: 1 laughing eyes, 2 peaceful ones
const BASE = {
  eye: .088, pup: .046, lid: .5, und: 1.1, brow: .06, tilt: .16, lidl: 0, lidr: 0, undl: 0, undr: 0, browl: 0, browr: 0, eyel: 0, eyer: 0,
  gx: 0, gy: 0, div: 0, up2: 0, w: .085, top: .006, bot: .016, mx: 0, n: 2, curve: .028, skew: 0, snarl: 0, wave: 0, up: 0, low: 0, tng: 0, tout: 0, tx: 0,
  cy: .165, puff: 0, pl: 0, pr: 0, shut: 0, rise: 0, grit: 0, roll: 0, nod: 0, drip: 0,
};
const POSE = {
  calm:   {},
  // ── the honest ones, kept for when they are true
  grit:   { eye: .094, brow: -.03, tilt: -.45, w: .125, top: .034, bot: .036, n: 4.5, curve: 0, up: .036, low: .036, cy: .15, rise: .02, grit: 1 },
  uhoh:   { eye: .128, pup: .038, lid: 1.1, brow: .075, tilt: .55, w: .15, top: .036, bot: .042, n: 4, curve: -.045, up: .04, low: .04, cy: .15, rise: .05, grit: 1 },
  terror: { eye: .168, pup: .024, lid: 1.1, brow: .17, tilt: .7, w: .165, top: .06, bot: .225, n: 2.5, curve: -.01, up: .045, tng: .1, cy: .155, rise: .11 },
  gargle: { eye: .135, pup: .03, lid: 1.1, brow: .1, tilt: .5, w: .05, top: .034, bot: .034, curve: 0, cy: .15, puff: 1, rise: .03 },
  gasp:   { eye: .13, pup: .038, lid: 1.1, brow: .13, tilt: .35, w: .085, top: .06, bot: .085, curve: 0, tng: .04, cy: .15, rise: .08 },
  dazed:  { eye: .13, pup: .05, lid: .3, tilt: .3, w: .12, top: .012, bot: .07, n: 2.6, curve: -.02, skew: .035, tng: .1, cy: .16 },
  relief: { eye: .115, pup: .04, brow: .1, tilt: .3, w: .185, top: .012, bot: .15, n: 2.2, curve: .07, up: .045, tng: .06, cy: .15, puff: .35, shut: 1, rise: .03 },
  smug:   { eye: .108, pup: .05, lid: .02, brow: .05, tilt: -.35, w: .135, top: .012, bot: .05, n: 2.4, curve: .05, skew: .045, up: .034, cy: .155, puff: .2, browr: .2 },
  // ── barely there
  slowblink: { eye: .1, lid: .45, curve: 0, w: .07 },
  browcreep: { eye: .1, lid: .3, curve: 0, skew: .012, w: .075, tilt: 0 },
  slide:     { eye: .108, pup: .044, lid: .62, curve: 0, w: .07, bot: .01 },
  lipbite:   { eye: .1, lid: .62, brow: .08, tilt: .4, w: .09, top: .004, bot: .008, curve: .03, up: .05, cy: .172 },
  twitch:    { eye: .108, pup: .036, lid: .75, curve: 0, w: .085, n: 3, bot: .01, tilt: 0 },
  swallow:   { eye: .112, pup: .036, lid: .95, brow: .1, w: .055, bot: .008, curve: -.02 },
  flat:      { eye: .1, pup: .05, lid: .08, brow: .0, tilt: 0, w: .115, top: .004, bot: .006, curve: 0, n: 4 },
  // ── medium
  tongue:    { eye: .112, pup: .046, lid: .7, brow: -.02, tilt: -.4, gy: -.35, gx: .15, w: .07, top: .012, bot: .02, mx: .035, curve: .02, skew: .02, tout: 1, tx: .03, roll: .16, und: .8, undr: -.35, lidr: -.45 },
  whistle:   { eye: .105, lid: .55, brow: .2, tilt: .15, gx: .75, gy: .6, w: .03, top: .032, bot: .034, mx: .02, curve: 0, cy: .14, nod: -.16, puff: .16 },
  toowide:   { eye: .118, pup: .034, lid: 1.05, brow: .06, tilt: .1, w: .1, top: .008, bot: .04, n: 2.3, curve: .06, up: .2, cy: .15 },
  cheek:     { eye: .1, lid: .35, gx: -.4, gy: .2, w: .035, top: .006, bot: .012, mx: -.02, curve: -.01, pl: 1.05 },
  sneer:     { eye: .1, lid: .25, brow: -.02, tilt: -.35, browr: .14, lidl: -.2, und: .8, undl: -.4, w: .1, top: .008, bot: .006, mx: .02, curve: -.03, skew: .03, snarl: .055, up: .05, roll: -.1, nod: -.1 },
  vacant:    { eye: .118, pup: .04, lid: .35, brow: .1, tilt: .2, div: .16, w: .055, top: .02, bot: .06, n: 2.4, curve: 0, cy: .15, tng: .03, roll: .1, gy: .1 },
  holdin:    { eye: .104, pup: .05, lid: .8, und: .1, brow: .12, tilt: .45, w: .11, top: .004, bot: .006, curve: .03, wave: .018, puff: .75, cy: .16, rise: .03 },
  taste:     { eye: .108, lid: .7, brow: .06, tilt: .1, gx: -.3, gy: .7, w: .05, top: .008, bot: .014, curve: -.01, tout: 1, browr: .12 },
  squint:    { eye: .108, pup: .042, lid: .12, und: .3, lidr: -.1, undr: -.12, brow: -.06, tilt: -.45, browl: .2, gx: -.6, gy: -.5, w: .06, top: .006, bot: .01, mx: -.035, curve: -.03, skew: -.02, roll: -.13 },
  peer:      { eye: .115, pup: .044, lid: .85, brow: .13, tilt: .1, w: .07, top: .004, bot: .012, curve: 0, nod: .2 },
  yawn:      { eye: .1, lid: -.25, und: .25, brow: .14, tilt: .55, w: .09, top: .03, bot: .19, n: 2.2, curve: 0, tng: .08, nod: -.3, roll: .08, cy: .16 },
  puffer:    { eye: .112, pup: .046, lid: .1, brow: .02, tilt: .1, w: .04, top: .005, bot: .008, curve: -.02, puff: .95, cy: .15 },
  // ── the works
  serene:    { eye: .1, brow: .13, tilt: .22, w: .1, top: .004, bot: .012, curve: .055, shut: 2, roll: .12, nod: -.14 },
  stare:     { eye: .128, pup: .04, lid: .72, brow: 0, tilt: 0, w: .075, top: .003, bot: .004, n: 5, curve: 0 },
  apart:     { eye: .142, pup: .042, lid: .8, brow: .14, tilt: .1, w: .11, top: .004, bot: .02, curve: .06, skew: .02 },
  drip:      { eye: .138, pup: .044, lid: .85, brow: .1, tilt: .5, div: -.7, gy: -.5, w: .045, top: .01, bot: .02, curve: 0, cy: .12, drip: 1 },
  jelly:     { eye: .13, pup: .032, lid: 1.1, brow: .1, tilt: .45, w: .19, top: .03, bot: .055, n: 3, curve: .05, wave: .03, up: .05, low: .05, grit: 1, cy: .15 },
  flash:     { eye: .1, lid: .4, curve: 0, w: .07, bot: .006 },
};
const KEYS = Object.keys(BASE), EASY = new Set(['slowblink', 'browcreep', 'slide', 'lipbite', 'twitch', 'swallow', 'flat']);
for (const k in POSE) POSE[k] = { ...BASE, ...POSE[k] };

// The timing is the joke. Each gets a copy of its pose and how long it has been on.
const ease = (a, from, len) => { const q = clamp((a - from) / len, 0, 1); return q * q * (3 - 2 * q); };
const MOVE = {
  // one eye gets there well after the other
  slowblink(P, a) { for (const [e, d] of [['r', .15], ['l', .5]]) { const c = ease(a, d, .35) - ease(a, d + .75, .35); P['lid' + e] = -.7 * c; P['und' + e] = -.85 * c; } },
  browcreep(P, a) { const q = ease(a, .3, 1.7); P.browr = .32 * q; P.lidr = .55 * q; P.browl = -.12 * q; },
  slide(P, a) { P.gx = -1 * (ease(a, .3, .5) - ease(a, 1.7, .25)) + .95 * (ease(a, 1.75, .3) - ease(a, 2.7, .4)); },
  twitch(P, a) { const n = a % 1.1; P.lidr = n > .5 && n < .6 || n > .7 && n < .78 || n > .86 && n < .95 ? -.75 : 0; P.undr = P.lidr * .7; P.browr = P.lidr * -.08; },
  swallow(P, a) { const q = ease(a, .5, .16) - ease(a, .85, .3); P.rise = -.05 * q; P.curve -= .03 * q; P.nod = .14 * q; P.lid -= .4 * q; P.eye += .02 * ease(a, .95, .2); },
  lipbite(P, a) { P.mx = .02 * Math.sin(a * 2.2); P.gx = .5 * Math.sin(a * .9); },
  tongue(P, a) { P.tx = .035 + .02 * Math.sin(a * 2.6); P.tout = .85 + .2 * Math.sin(a * 3.4); },
  whistle(P, a) { const q = Math.max(0, Math.sin(a * 7.5)); P.w += .008 * q; P.top += .008 * q; P.roll = .1 * Math.sin(a * 3.75); },
  // it was fine a second ago and it is still growing
  toowide(P, a) { const q = ease(a, .1, 2); P.w += .13 * q; P.bot += .055 * q; P.curve += .045 * q; P.puff = .35 * q; },
  cheek(P, a) { const q = (1 - Math.cos(Math.max(0, a - .8) * 3.4)) / 2; P.pl = 1.05 * (1 - q); P.pr = 1.05 * q; P.mx = .03 * (2 * q - 1); P.gx = .5 * (2 * q - 1); },
  holdin(P, a) { const s = Math.sin(a * 5) > .55 ? 1 : 0; P.puff += .25 * s; P.nod = .06 * s; P.roll = .03 * Math.sin(a * 38); },
  // out, in, and two thoughtful smacks
  taste(P, a) { P.tout = a < .9 ? 1 + .25 * Math.sin(a * 16) : 0; if (a < .9) { P.gy = -.4; P.bot = .03; } else { const m = Math.max(0, Math.sin((a - .9) * 9)) * (a < 2 ? 1 : 0); P.bot += .035 * m; P.top += .015 * m; P.curve = -.045 * ease(a, 1.9, .3); } },
  yawn(P, a) { const q = ease(a, .2, .8) - ease(a, 1.7, .4); P.bot = .01 + .18 * q; P.top = .006 + .026 * q; P.nod = -.3 * q; P.brow = .05 + .12 * q; P.tng = .08 * q; const o = 1 - ease(a, .3, .4) + ease(a, 1.9, .5) * .75; P.lid = -.25 + .4 * o; P.und = .25 + .85 * o; },
  squint(P, a) { P.gx = a % 2.4 < 1.5 ? -.7 : .6; },
  apart(P, a) { P.div = .75 * ease(a, .3, 1.5); P.up2 = .3 * ease(a, 1, 1.2); },
  serene(P, a) { P.roll = .12 + .05 * Math.sin(a * 1.6); },
  stare(P, a) { P.lid = .72 + .38 * ease(a, 1, .9); },
  drip(P, a) { const q = a % 2.7; P.drip = q < 2 ? .25 + .75 * ease(q, 0, 1.7) : 0; P.gy = q < 2 ? -.35 - .25 * ease(q, 0, 1.7) : -1; P.div = q < 2.05 ? -.75 : -.75 * (1 - ease(q, 2.05, .3)); },
  flash(P, a) { if (a > .5 && a < 1.25) Object.assign(P, { eye: .15, pup: .03, lid: 1.1, brow: .16, tilt: .3, w: .235, top: .02, bot: .15, n: 2.4, curve: .1, up: .3, puff: .4, cy: .14 }); },
};
// Nobody rests with the same face. After Hours never quite blinks.
const IDLE = {
  bucket:  { curve: .045, w: .1, bot: .03, up: .02, brow: .1 },
  trucker: { lid: .12, brow: 0, tilt: 0, curve: -.012, w: .08, bot: .008 },
  glasses: { curve: .04, w: .07, skew: .015, brow: .1 },
  visor:   { lid: .3, lidr: -.12, und: .75, brow: .0, tilt: -.25, curve: -.02, mx: -.015, skew: -.012, w: .07 },
  bandana: { lid: .6, tilt: .45, brow: .09, w: .05, top: .008, bot: .02, curve: 0 },
  braid:   { eye: .1, pup: .04, lid: .9, brow: .04, tilt: 0, w: .06, bot: .006, curve: 0 },
};
// winding up a shot
const AIM = { bucket: 'lipbite', trucker: 'flat', glasses: 'grit', visor: 'squint', bandana: 'tongue', braid: 'grit' };
// Sunglasses: 1 up on the forehead, -1 down the nose so there are eyes to see, 0 where they belong
const SPECS = { terror: 1, uhoh: 1, gargle: 1, gasp: 1, dazed: 1, puffer: 1, jelly: 1, drip: 1, apart: 1, flash: 1, toowide: 1, slowblink: -1, browcreep: -1, slide: -1, twitch: -1, swallow: -1, flat: -1, tongue: -1, sneer: -1, vacant: -1, holdin: -1, taste: -1, squint: -1, peer: -1, stare: -1, lipbite: -1, cheek: -1 };
// who throws their arms up in a fall: the frightened, and the ones having a lovely time
const ARMS = { terror: 1, uhoh: .8, toowide: 1, flash: 1, relief: 1, jelly: .6, gasp: .8, dazed: .7, apart: .5 };

export class Face {
  // `head` is the group the skull hangs in, `hat` whatever sits on it, `kind` its name in CREW
  constructor(head, hat, kind, { skin, hair, phone }) {
    this.head = head; this.hat = hat; this.kind = kind;
    this.now = { ...POSE.calm }; this.on = 'calm'; this.age = 0; this.goal = { ...POSE.calm }; this.idle = { ...POSE.calm, ...IDLE[kind] }; this.yaw = this.pitch = this.vy = this.vp = 0;
    this.lift = this.liftV = this.slap = this.slip = 0; this.flail = this.clutch = 0; this.force = ''; this.spill = 0;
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
    this.eyes = [-1, 1].map(side => ({ side, rim: ball(a, b, INK), white: ball(a, b, WHITE), pup: ball(8, 6, INK), glint: ball(5, 4, WHITE), lid: ball(a, b, lidCol), und: ball(a, b, lidCol), arc: strip(INK), brow: ball(8, 6, hair) }));
    this.lips = strip(this.off ? '#93503a' : INK);                       // ink is lost in a beard
    this.gum = strip(GUM); this.tongue = strip(TONGUE); this.up = strip(TEETH); this.low = strip(TEETH); this.lick = [ball(8, 6, INK), ball(8, 6, TONGUE)];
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
      o[j] = x + X * cs - Y * sn; o[j + 1] = y + X * sn + Y * cs; o[j + 2] = z + Z * r * .74;
    }
  }
  // the edge of a lid: a dark line that says exactly how open an eye is
  _lash(p, x, y, z, r, c, rz) {
    if (c > .8) return this._hide(p);
    const o = this.out, cs = Math.cos(rz), sn = Math.sin(rz), half = Math.sqrt(1 - c * c) * r * 1.02;
    for (let k = 0, j = p.at * 3; k <= COLS; k++) {
      const u = -1 + 2 * k / COLS, X = u * half, Z = z + Math.sqrt(Math.max(0, 1 - u * u)) * half * .74 + .01;
      for (const d of [-.009, .009]) { const Y = c * r + d; o[j++] = x + X * cs - Y * sn; o[j++] = y + X * sn + Y * cs; o[j++] = Z; }
    }
  }
  // a band between two curves across the mouth, wrapped round the front of the head
  _band(p, w, z, f, mx) {
    const o = this.out, zb = .405 + this.off + z;
    for (let k = 0, j = p.at * 3; k <= COLS; k++) {
      const u = -Math.cos(Math.PI * k / COLS), x = mx + u * w, [a, b] = f(u), zz = zb - 2.3 * x * x;
      o[j++] = x; o[j++] = a; o[j++] = zz; o[j++] = x; o[j++] = b; o[j++] = zz;
    }
  }
  _mouth(P, t, wob, bite) {
    const w = P.w * (1 + wob * .1 * Math.sin(t * 41)), top = P.top, bot = P.bot * (1 + wob * .13 * Math.sin(t * 33 + 1)), g = .013 + .007 * Math.min(1, (top + bot) / .05), mx = P.mx;
    const e = u => Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), P.n)), 1 / P.n);
    const mid = u => P.cy + P.curve * (u * u - .3) + P.skew * u + wob * .012 * Math.sin(u * 7 + t * 37) + P.wave * Math.sin(u * 8 + t * 17);
    const hi = u => mid(u) + (top + P.snarl * Math.max(0, u + .1)) * e(u), lo = u => mid(u) - bot * e(u);
    this._band(this.lips, w + g, 0, u => [hi(u) + g * e(u) + .001, lo(u) - g * e(u) - .001], mx);
    if (top + bot > .017) this._band(this.gum, w, .004, u => [hi(u), lo(u)], mx); else this._hide(this.gum);
    if (P.tng > .01) this._band(this.tongue, w * .68, .008, u => { const L = lo(u * .68); return [Math.min(hi(u * .68), L + P.tng * e(u) * (1 + .25 * wob * Math.sin(t * 29))), L]; }, mx); else this._hide(this.tongue);
    // biting: two front teeth, outside the mouth and over the lip
    if (bite) this._band(this.up, .036, .016, u => { const H = hi(u * .036 / w); return [H + .004, H - P.up * (.9 + .1 * e(u))]; }, mx);
    else if (P.up > .004) this._band(this.up, w * .93, .012, u => { const H = hi(u * .93), L = lo(u * .93); return [H, Math.max(L, H - P.up)]; }, mx); else this._hide(this.up);
    if (P.low > .004) this._band(this.low, w * .93, .012, u => { const H = hi(u * .93), L = lo(u * .93); return [Math.min(H, L + P.low), L]; }, mx); else this._hide(this.low);
    this.bars.forEach((b, i) => {
      if (bite && i === 2) { const H = hi(0); return this._put(b, mx, H - P.up / 2, .405 + this.off + .021, .004, P.up / 2, 1); }
      if (P.grit < .5) return this._hide(b);
      const u = (i - 2) * .34, x = mx + u * w, H = hi(u), L = lo(u);
      this._put(b, x, (H + L) / 2, .405 + this.off + .017 - 2.3 * x * x, .0055, (H - L) / 2, 1);
    });
    if (P.tout > .08) {
      const x = mx + P.tx, y = lo(P.tx / w) - .04 * P.tout, z = .405 + this.off - 2.3 * x * x;
      this._put(this.lick[0], x, y, z, .053, .063 * P.tout + .012, .026, P.tx * 5); this._put(this.lick[1], x, y, z + .012, .04, .063 * P.tout, .026, P.tx * 5);
    } else this.lick.forEach(q => this._hide(q));
  }

  // f: this rider's fear. v: the view's rider. Called after the physical arms are placed.
  pose(v, tu, f, { t, dt, cam, seen, view }) {
    const low = f.mood === 'calm' || (EASY.has(f.mood)), mood = this.force || (low && (tu.charging || tu.grip) ? AIM[this.kind] || 'grit' : f.mood), i = tu.id, P = this.now, T = this.goal;
    this.force = '';
    if (mood !== this.on) { this.on = mood; this.age = 0; } else this.age += Math.max(0, dt);
    Object.assign(T, mood === 'calm' ? this.idle : POSE[mood]); MOVE[mood]?.(T, this.age);
    const k = 1 - Math.exp(-dt * (mood === 'twitch' || mood === 'flash' ? 38 : 18));
    for (const q of KEYS) P[q] += (T[q] - P[q]) * k;
    P.grit = T.grit && P.top + P.bot > .05 ? 1 : 0;
    const wild = mood === 'terror' ? 1 : 0, falling = f.falling && tu.seated;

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
      const up = this.kind === 'glasses' && SPECS[mood] === 1 ? .2 : 0;
      const want = falling ? .3 + Math.min(.34, f.fallT * .5) : up + (wild ? .07 : 0);
      this.liftV += ((want - this.lift) * (falling ? 190 : 260) - this.liftV * (falling ? 13 : 15)) * h; this.lift += this.liftV * h;
      if (this.lift < 0) { if (this.liftV < -1.2) this.slap = 1; this.lift = 0; this.liftV = 0; }
    }
    this.slap = Math.max(0, this.slap - dt * 5);
    this.slip += ((this.kind === 'glasses' && SPECS[mood] === -1 ? 1 : 0) - this.slip) * k;
    const shake = (mood === 'uhoh' ? .035 : wild ? .06 : 0) * Math.sin(t * 58 + i);
    this.head.rotation.set(this.pitch + P.nod + (mood === 'relief' ? -.22 + .07 * Math.sin(t * 24) : 0), this.yaw + shake, (mood === 'dazed' ? .3 * Math.sin(t * 5) : mood === 'smug' ? .14 : P.roll) + shake * .6, 'YXZ');
    this.head.position.y = P.rise + (mood === 'relief' ? .02 * Math.sin(t * 24) : 0);
    const st = 1 + P.rise * .9 - .1 * this.slap; this.head.scale.set(1 / Math.sqrt(st), st, 1 / Math.sqrt(st));
    const l = this.lift, flap = Math.sin(t * 23 + i);
    if (this.kind === 'braid') { this.hat.rotation.set(Math.min(.8, l * 3.4) + flap * l * .5, 0, flap * l * .5); this.hat.position.set(0, l * .45, 0); }
    else {
      // a brow on the move takes the hat with it; sunglasses slide down a nose
      const nudge = this.kind === 'glasses' ? 0 : Math.max(0, P.browl, P.browr, P.brow - .1, (P.eye - .12) * 5);
      this.hat.position.set(0, l + nudge * .16 - this.slip * .092, l * -.12 + this.slip * .06);
      this.hat.rotation.set(-l * .5 + flap * l * .16, 0, (mood === 'gasp' || mood === 'gargle' || mood === 'dazed' ? .2 : 0) + flap * l * .28 + (this.kind === 'glasses' ? .1 * this.slip : (P.browr - P.browl) * .34));
    }
    this.hat.scale.set(1 + this.slap * .16, 1 - this.slap * .3, 1 + this.slap * .16);

    // ── arms, on top of the physical ones: hands up in the air, or hanging on to the tube
    const busy = tu.swingT > 0 || tu.squirting || tu.grip || tu.grippedBy, e = q => 1 - Math.exp(-dt * q);
    const over = !tu.seated && (mood === 'gasp' || mood === 'gargle');
    this.flail += ((falling ? ARMS[mood] || 0 : over ? 1 : wild ? .55 : mood === 'relief' && f.big ? .9 : 0) - this.flail) * e(falling ? 14 : 9);
    this.clutch += ((tu.seated && (mood === 'uhoh' || mood === 'jelly' || falling && !ARMS[mood] && mood !== 'serene' && mood !== 'yawn') ? 1 : 0) - this.clutch) * e(8);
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
    this.cheeks.forEach((c, n) => { const q = puff + (n ? P.pr : P.pl); c.visible = seen && q > .06; if (c.visible) c.scale.setScalar(Math.max(.3, Math.min(1.25, .35 + q))); });
    if (!seen) return;

    // ── eyes: where they point is the look, minus how far the head has already turned
    const ox = L.k === 'ahead' ? 0 : clamp((wy - this.yaw) * 1.4, -1, 1), oy = L.k === 'ahead' ? 0 : L.k === 'point' ? -.75 : clamp(-wp, -.6, .6);
    this.eyes.forEach((E, n) => {
      const s = E.side, r = (P.eye + (n ? P.eyer : P.eyel)) * (mood === 'dazed' ? (n ? 1.1 : .9) : wild ? 1 + .05 * Math.sin(t * 47 + n * 2) : 1);
      const x = s * Math.max(.13, r * .93), y = .372 + r * .22, z = .315, blink = this._blink(t, i, mood);
      let px = ox + P.gx + s * P.div, py = oy + P.gy + s * P.up2, pr = P.pup;
      if (mood === 'dazed') { px = .55 * Math.cos(t * 8 + n * 2.4); py = .55 * Math.sin(t * 8 + n * 2.4); pr *= n ? .6 : 1.25; }
      else if (mood === 'gargle') { px = -s * .45; py = .25; }
      else if (mood === 'smug') py -= .3;
      else if (wild) { px += .12 * Math.sin(t * 53 + n); py += .1 * Math.cos(t * 49 + n); }
      const room = r - pr * 1.15;
      this._put(E.rim, x, y, z - .008, r + .017, r + .017, r * .4);
      this._put(E.white, x, y, z, r, r, r * .55);
      const g = Math.hypot(px, py); if (g > 1.12) { px *= 1.12 / g; py *= 1.12 / g; }
      const X = px * room * .8, Y = py * room * .8, dz = Math.sqrt(Math.max(.05, 1 - (X * X + Y * Y) / (r * r))) * r * .55;
      const shades = this.kind === 'glasses' && this.slip < .35 && this.lift < .06;     // what goes on behind them is his business
      if (shades) this._hide(E.arc);
      if (P.shut > .5 || shades) { this._hide(E.pup); this._hide(E.glint); this._hide(E.white); this._hide(E.rim); this._hide(E.lid); this._hide(E.und); }
      else {
        this._put(E.pup, x + X, y + Y, z + dz, pr, pr, .012);
        this._put(E.glint, x + X - pr * .3, y + Y + pr * .35, z + dz + .01, pr * .3, pr * .3, .006);
        const side = n ? 'r' : 'l', c = Math.min(P.lid + P['lid' + side], 1 - blink * 1.25), rz = mood === 'smug' ? s * .12 : c < .4 ? s * P.tilt * -.25 : 0;
        this._lid(E.lid, x, y, z, r * 1.07, c, rz); this._lid(E.und, x, y, z, r * 1.07, Math.min(P.und + P['und' + side], 1.1 - blink * .85), Math.PI);
        this._lash(E.arc, x, y, z, r * 1.07, c, rz);
      }
      // laughing eyes are two arches, peaceful ones the same two upside down
      if (P.shut > .5 && !shades) {
        const o = this.out, dn = P.shut > 1.5 ? -.62 : 1, up = dn < 0 ? .4 : .345;
        for (let q = 0, j = E.arc.at * 3; q <= COLS; q++) { const a = Math.PI * q / COLS, c = Math.cos(a), h = Math.sin(a), th = .017 + .014 * h; for (const d of [-th, th]) { o[j++] = x - c * (.092 + d); o[j++] = up + h * (.1 + d) * dn; o[j++] = z + .075 - .12 * Math.abs(c * s < 0 ? c : 0); } }
      }
      const by = y + r + .035 + (P.brow + (n ? P.browr : P.browl)) * .35 + (wild ? .012 * Math.sin(t * 31 + n) : 0);
      this._put(E.brow, x * 1.03, by, z + .035, .098, .027, .035, -s * P.tilt * (mood === 'smug' && n ? -.6 : 1));
    });
    this._mouth(P, t, wild ? 1 : mood === 'gargle' ? .8 : mood === 'uhoh' ? .45 : mood === 'relief' ? .5 : 0, mood === 'lipbite');

    // ── drops: sweat off the crown, bubbles from the lips, or a mouthful of river
    const spit = mood === 'gasp' && f.was === 'gargle' && f.age < .9, bub = mood === 'gargle', sweat = mood === 'uhoh' || wild;
    this.drops.forEach((d, n) => {
      if (!n && P.drip > .05) { const r = .045 * P.drip; return this._put(d, .01 * Math.sin(t * 6), .235 - r, .435, r, r * 1.05, r); }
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
    if (mood === 'terror' || mood === 'uhoh' || mood === 'stare' || mood === 'slowblink' || mood === 'drip' || mood === 'twitch' || this.kind === 'braid') return 0;
    const q = (t * .37 + i * .29) % 1; return q < .045 ? Math.sin(Math.PI * q / .045) : 0;
  }
}
export const faceSeen = (p, c) => Math.hypot(p.x - c.x, p.z - c.z) < FAR;
// before the first step, and for a view nobody gave a Fear to
export const REST = { fear: 0, mood: 'calm', was: 'calm', age: 9, fallT: 0, falling: false, big: 0, look: { k: 'ahead' } };
