// THE TABLES. Pure: no DOM, no three.js, no clock. Seven pinball machines that
// share a floor plan (a pachinko crown of nails above, flippers below) and
// differ in the machine in the middle, stepped at 240 Hz for up to forty balls.
//
// Units are about a centimetre: x across (-28 .. 28, and the launch lane out to
// 32), y up the table from the drain (0) to the top of the arch (96, and `lift`
// more on a machine with a third storey). JAWS is wider too: `W` is where its
// side walls stand, and the lane is the four units outside the right one.
//
// A table decides where balls go and says what they touched. It pays nothing:
// run.js turns what it says into balls.

export const T = {
  W: 28, LANE: 32, ARC: { x: 2, y: 66, r: 30 }, TOP: 96,
  R: 1.2,                 // a ball
  G: 82, DT: 1 / 240, MAX: 40,
  V0: 114.5, V1: 131,     // the spring, a soft pull to a hard one
  FLIP: { y: 14.6, x: 11.6, len: 9.4, r0: 1.25, r1: 0.8, down: -0.5, up: 0.52, rise: 25, fall: 11 },
};
const { R, ARC } = T, TAU = Math.PI * 2;
export const NAMES = ['JAWS', 'HYDRA', 'SIX-GUN', 'BONE WHEEL', 'THE KING', 'THE MOTH', 'WHIRLPOOL'];

const seg = (ax, ay, bx, by, o = {}) => ({ ax, ay, bx, by, e: o.e ?? 0.4, mu: o.mu ?? 0.03, r: o.r ?? 0, kind: o.kind ?? 'wall', id: o.id, on: o.on ?? true, kick: o.kick ?? 0 });

// a wire rail: points [x, y, height], smoothed, with its length worked out
function rail(id, vin, pts) {
  const out = [], P = i => pts[Math.max(0, Math.min(pts.length - 1, i))];
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 8; k++) { const t = k / 8, [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)]; out.push([0, 1, 2].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3))); }
  out.push(pts.at(-1)); const at = [0]; for (let i = 1; i < out.length; i++) at.push(at[i - 1] + Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]));
  return { id, x: pts[0][0], y: pts[0][1], w: 2.1, vin, pts: out, at, len: at.at(-1) };
}
const flip = pts => pts.map(([x, y, z]) => [-x, y, z]);

export function buildTable(which = 0, mods = {}) {
  const segs = [], pins = [], bumpers = [], rails = [], heads = [], spinners = [], splits = [], bats = [];
  const line = (pts, o) => { for (let i = 0; i < pts.length - 1; i++) segs.push(seg(...pts[i], ...pts[i + 1], o)); };
  const L = { which, name: NAMES[which], segs, pins, bumpers, rails, heads, spinners, splits, bats, lanes: [-6, 0, 6], mods, lift: which === 0 ? 42 : 0, W: which === 0 ? 34 : 28, cups: [], teeth: [], heart: null, wheel: null, skull: false, moth: null, bowls: [] };
  // the walls: up the left side, over the arch, down the launch lane
  const U = L.lift, W = L.W, big = W - 28, AR = L.ar = ARC.r + big, AY = L.ay = ARC.y + U; segs.push(seg(-W, 0, -W, AY, { e: 0.35 }));
  const N = 48; for (let i = 0; i < N; i++) { const a = Math.PI * (1 - i / N), b = Math.PI * (1 - (i + 1) / N); segs.push(seg(ARC.x + AR * Math.cos(a), AY + AR * Math.sin(a), ARC.x + AR * Math.cos(b), AY + AR * Math.sin(b), { kind: 'arch', e: 0.12, mu: 0.006 })); }
  segs.push(seg(W + 4, 0, W + 4, AY, { kind: 'lane', e: 0.1, mu: 0.004 }));
  segs.push(seg(W, 0, W, 71 + U, { e: 0.35 }));
  // the gate over the lane: a ball leaving pushes it open, one coming back rolls off it
  segs.push(seg(W, 71 + U, W + 3.9, 74.6 + U, { kind: 'gate', e: 0.25, mu: 0.01 }));

  // ── the crown, on every table: nails, three lanes, and the cup that turns the eyes ──
  const pin = (x, y, r = 0.38) => pins.push({ x, y, r, e: 0.55 }), both = l => { for (const s of [-1, 1]) for (const [x, y] of l) pin(x * s, y); };
  const bump = (x, y, r) => { for (const s of x ? [-1, 1] : [1]) bumpers.push({ id: bumpers.length, x: x * s, y, r }); };
  for (const x of [-9, -3, 3, 9]) segs.push(seg(x, 82 + U, x, 85.6 + U, { kind: 'post', r: 0.55, e: 0.35 }));
  for (const [y, xs] of [[88.4, [-12, -6, 0, 6, 12]], [91.8, [-3, 3]]]) for (const x of xs) pin(x, y + U);
  both([[14.4, 81.5], [17.6, 84.8], [17.8, 78.2], [14.2, 77.4], [13.2, 73.6]].map(([x, y]) => [x, y + U])); pin(-20.9, 79.6 + U); pin(21.6, 80.4 + U);
  line([[-2.7, 77.4 + U], [-2.4, 74.4 + U], [2.4, 74.4 + U], [2.7, 77.4 + U]], { kind: 'cup', e: 0.1 });

  // ── the machine in the middle ──
  const skull = () => {
    L.skull = true; L.eyes = [[-7.4, 63.6 + U, 3.35], [0, 67.6 + U, 3.6], [7.4, 63.6 + U, 3.35]]; L.spit = 'mouth';
    const H = [[-2.7, 77.4], [-8.4, 75], [-12.2, 69], [-12.6, 62], [-10.4, 57.4], [-8.6, 52.2], [-7, 50.4]];
    for (const s of [-1, 1]) line(H.map(([x, y]) => [x * s, y + U]), { kind: 'skull', r: 0.4, e: 0.35 });
    if (which) line([[-7, 50.4], [0, 49], [7, 50.4]], { kind: 'jaw', id: 'jaw', r: 0.5, e: 0.55 });   // shut teeth
    else for (let i = 0; i < 5; i++) { const x = -7 + i * 2.8, y = q => 49 + U + q * q * 0.0286; L.teeth.push({ id: i, x: x + 1.4, y: y(x + 1.4), up: true }); segs.push(seg(x + 0.4, y(x + 0.4), x + 2.4, y(x + 2.4), { kind: 'tooth', id: i, r: 0.25, e: 0.55 })); }   // five, and one gap lets a ball through
    for (const s of [-1, 1]) segs.push(seg(7 * s, 50.4 + U, 5.4 * s, 57 + U, { kind: 'throat', e: 0.2 }));
    segs.push(seg(-5.4, 57 + U, 5.4, 57 + U, { kind: 'throat', e: 0.1 }));
  };
  // out of the side of the head, over the brow, and down to the other flipper
  const over = [[11.6, 46.5, 0.6], [12.6, 56, 6], [13.6, 66, 11], [7, 78, 14], [-7, 78, 14], [-16.5, 69, 12.5], [-24, 58, 9.5], [-25.4, 46, 5], [-22.6, 37, 1.8]];
  const upper = () => { for (const s of [-1, 1]) { bats.push({ side: s, x: 25.4 * s, y: 52.5, len: 7.8 }); segs.push(seg(28 * s, 57.4, 25.4 * s, 53.6, { kind: 'guide', r: 0.35, e: 0.25 })); } };
  if (which === 0) {
    // the whole beast, on its back: nails over the skull, ribs round the heart, the flippers at its belly
    skull(); for (const [x, y, q] of [[26.4, 113, 2.7], [23.8, 101.4, 2.9], [28, 91.6, 2.6]]) bumpers.push({ id: bumpers.length, x, y, r: q, kick: 34 });   // the lungs, down the right
    pin(-28.4, 113.4); both([[-24.4, 120], [-22, 126], [-20, 132.4]].map(([x, y]) => [x, y])); for (const [x, y] of [[-20.6, 111.4], [-29.4, 104.4], [-17, 100.6], [-29, 94.6], [-23.6, 90.6]]) pin(x, y);
    L.cups.push({ id: 0, x: -24.6, y: 107, open: false }, { id: 1, x: -24.2, y: 97.6, open: false });
    for (const c of L.cups) for (const s of [-1, 1]) segs.push(seg(c.x + 1.75 * s, c.y - 2, c.x + 1.75 * s, c.y + 1.4, { kind: 'petal', id: `shut${c.id}`, r: 0.25, e: 0.2 }), seg(c.x + 1.75 * s, c.y - 2, c.x + 3.7 * s, c.y + 0.8, { kind: 'petal', id: `open${c.id}`, r: 0.25, e: 0.2, on: false }));
    // the chain up the left side; the grate on the right, where the money is; a small bat on each, aimed at the teeth
    segs.push(seg(-28.4, 57, -28.4, 77, { kind: 'guide', r: 0.35, e: 0.3 })); spinners.push({ id: 0, x: -31.2, y: 63, w: 2.6 });
    segs.push(seg(28.2, 58, 28.2, 77, { kind: 'guide', r: 0.35, e: 0.3 }), seg(28.3, 81, 34, 85, { kind: 'guide', r: 0.35, e: 0.3 })); L.grate = { x: 31.1, y: 74 };
    for (const s of [-1, 1]) segs.push(seg(28.3 * s, 77, 28.3 * s, 81, { kind: 'guide', r: 0.35, e: 0.3 }), seg(28.3 * s, 81, 25.4 * s, 77.4, { kind: 'guide', r: 0.35, e: 0.3 })); for (const s of [-1, 1]) bats.push({ side: s, x: 26.6 * s, y: 76, len: 7.2 }); splits.push({ id: 0, x: 21.6, y: 86.6, r: 2 });
    L.heart = { x: 0, y: 59, r: 3.4, on: false };
    // the coasters: twice and a half round each horn; the long one out of the grate; and the tail, round the pit
    const round = (cx, cy, q, a0, turns, z0, z1, n = 8) => { const m = Math.round(Math.abs(turns) * n); return Array.from({ length: m + 1 }, (_, i) => { const a = a0 + turns * TAU * i / m; return [cx + Math.cos(a) * q, cy + Math.sin(a) * q, z0 + (z1 - z0) * i / m]; }); };
    const put = (id, vin, pts, o) => rails.push(Object.assign(rail(id, vin, pts), { push: 34 }, o));
    const horn = [[15.6, 60, 0.6], [16.4, 74, 6], [18, 92, 12], ...round(26.4, 106, 5.8, Math.PI, -2.5, 14, 27), [32.4, 94, 21], [32.2, 78, 14], [31.4, 58, 7], [28.45, 41, 1.8]]; put(0, 50, horn); put(1, 50, flip(horn));
    put(2, 999, [[31.1, 75, 1], [32.6, 84, 13], [35.4, 96, 29], [35.6, 112, 34], [28, 130, 37], ...round(8, 127, 8, Math.PI * 0.4, 1, 37, 32), [-8, 137, 32], [-23, 132, 32], [-34.6, 114, 31], [-35.4, 94, 26], [-29, 80, 21], ...round(-18.6, 66, 6, Math.PI * 0.75, 1.25, 17, 8), [-18, 52, 5], [-13.4, 41, 1.6]], { push: 56, feed: true });
    put(3, 46, [[-7.4, 75, 0.6], [-9.4, 84, 6], [-15.4, 96, 14], [-17.4, 110, 21], [-10, 121, 25], [2, 124, 25], [13, 119, 23], [17.6, 106, 20], [18.6, 92, 16], ...round(18.4, 68, 6.2, Math.PI * 0.35, 1.2, 14, 7), [15, 52, 4.4], [12.6, 41, 1.6]]);
  } else if (which === 1) {
    L.eyes = [[-13.5, 62.6, 2.5], [0, 66.6, 2.5], [13.5, 62.6, 2.5]]; L.spit = 'heads';
    heads.push({ id: 0, x: -13.5, y: 62, r: 4.2 }, { id: 1, x: 0, y: 66, r: 4.2 }, { id: 2, x: 13.5, y: 62, r: 4.2 });
    bump(21.6, 67.4, 2.4); bump(5.4, 56.6, 2.4); both([[7, 70.6], [20.4, 73.6]]); upper(); splits.push({ id: 0, x: 0, y: 43, r: 2 });
    rails.push(rail(0, 74, [[0, 50, 0.6], [0, 58, 6], [0, 68, 12.5], [-5, 77, 15], [-15, 76, 14], [-22.5, 68, 12], [-25.6, 57, 9], [-25.4, 45, 5], [-22.6, 37, 1.8]]));
  } else if (which === 2) {
    L.eyes = [[-8.2, 40.6, 2.6], [0, 38.8, 2.6], [8.2, 40.6, 2.6]]; L.flush = true; L.spit = 'gun';
    L.wheel = { kind: 'gun', x: 0, y: 58, r: 9.5, n: 6, a: 0, w: 0.75, full: [] };
    bump(20.5, 67, 2.7); bump(18.4, 48.4, 2.4); both([[14.6, 69.4], [19, 59.4], [23.6, 60.6], [23, 54.4], [15.8, 54.6]]);
    spinners.push({ id: 0, x: -14.2, y: 62, w: 3.4 }, { id: 1, x: 14.2, y: 62, w: 3.4 });
    const round = [[12.6, 45.5, 0.6], [13.4, 54, 5], [12.6, 63, 9], [5, 71, 12], [-7, 70, 12.5], [-18, 63, 11], [-24.6, 54, 8], [-25.4, 45, 5], [-22.6, 37, 1.8]]; rails.push(rail(0, 55, round), rail(1, 55, flip(round)));
  } else if (which === 3) {
    L.eyes = [[-8.2, 39.6, 2.6], [0, 37.8, 2.6], [8.2, 39.6, 2.6]]; L.flush = true; L.spit = 'wheel';
    L.wheel = { kind: 'bones', x: 0, y: 57, r: 11.5, n: 12, a: 0, w: 2.1, full: [] };
    bump(19.6, 69, 2.7); bump(19.6, 49, 2.4); both([[16, 64.4], [22.6, 61.6], [17.8, 57], [23.2, 55.2]]); splits.push({ id: 0, x: -14, y: 43.6, r: 2 });
    rails.push(rail(0, 55, [[14.4, 44.5, 0.6], [15.2, 55, 6], [14, 67, 11], [5, 77.5, 14], [-8, 77, 14], [-19.5, 68, 12], [-25.4, 56, 8.5], [-25.4, 45, 5], [-22.6, 37, 1.8]]));
  } else if (which === 5) {
    // out of the pachinko halls: a starter opens the wings, the wings gather balls, the belly has one V
    L.eyes = [[-8.2, 41.4, 2.6], [0, 39.6, 2.6], [8.2, 41.4, 2.6]]; L.flush = true; L.spit = 'moth';
    L.moth = { x: 0, y: 57, r: 5.4, a: 0, w: 2.6, open: 0, want: false };
    for (const s of [-1, 1]) { segs.push(seg(5.2 * s, 60.6, 4.4 * s, 71.6, { kind: 'wing', id: `shut${s}`, r: 0.4, e: 0.2 }), seg(5.2 * s, 60.6, 15.6 * s, 70.4, { kind: 'wing', id: `open${s}`, r: 0.4, e: 0.15, on: false })); line([[5.4 * s, 60.6], [6.6 * s, 56], [4.6 * s, 50.6], [0, 48.4]], { kind: 'belly', r: 0.4, e: 0.4 }); }
    bump(21, 68, 2.7); bump(14.6, 49.6, 2.4); both([[22.8, 61], [18.6, 57.4], [23.2, 53.8]]);
    spinners.push({ id: 0, x: -20.6, y: 48.6, w: 3 }, { id: 1, x: 20.6, y: 48.6, w: 3 });
    const wing = [[10, 44.5, 0.6], [11.4, 54, 7], [11.6, 66, 12], [6, 78, 15], [-8, 78, 15], [-19, 69, 13], [-25.4, 57, 9], [-25.4, 45, 5], [-22.6, 37, 1.8]]; rails.push(rail(0, 55, wing), rail(1, 55, flip(wing)));
  } else if (which === 6) {
    // three bowls, three holes in each, one of them the right one; and a table that can fall upwards
    L.eyes = [[-8.2, 38.6, 2.6], [0, 36.8, 2.6], [8.2, 38.6, 2.6]]; L.flush = true; L.spit = 'bowl';
    L.bowls.push({ id: 0, x: -11.5, y: 64.5, r: 8.2, good: 0 }, { id: 1, x: 11.5, y: 61, r: 8, good: 1 }, { id: 2, x: -4.6, y: 48.4, r: 6.6, good: 2 });
    bump(21.8, 71.4, 2.4); both([[23, 62.4], [22.6, 54.4]]); pin(1.4, 71); pin(0.6, 64.4); pin(15, 49.6); pin(8.6, 49);
    rails.push(rail(0, 55, [[15, 42, 0.6], [21.4, 52, 6], [22.6, 63, 10], [16, 74, 13.5], [2, 78, 14.5], [-14, 76, 14], [-23.6, 65, 11], [-25.6, 53, 8], [-25.4, 44, 5], [-22.6, 37, 1.8]]));
  } else {
    skull(); L.king = true; bump(18.7, 70.2, 2.9); both([[16.6, 63], [20.4, 60.4], [15.8, 58.2], [23.6, 65]]); upper(); splits.push({ id: 0, x: 0, y: 39.5, r: 2 });
    rails.push(rail(0, 55, over), rail(1, 55, flip(over)));
  }

  // ── six targets on the side walls: S L A · Y E R ──
  const targets = L.targets = [];
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const y = 45.4 + big * 0.7 - i * 4, id = targets.length; targets.push({ id, side: s, x: (W - 0.8) * s, y, up: true });
    segs.push(seg((W - 0.8) * s, y - 1.7, (W - 0.8) * s, y + 1.7, { kind: 'target', id, r: 0.4, e: 0.5 }));
  }
  // ── the bottom: outlane, inlane, slingshot ──
  for (const s of [-1, 1]) {
    const at = pts => pts.map(([x, y]) => [x * s, y]);
    const P = big ? [[30.3, 36], [30.3, 26.4], [26.6, 37], [26.6, 28.8], [16, 22.2]] : [[24.3, 32], [24.3, 22.4], [20.6, 33], [20.6, 24.6], [14, 20.9]]; L.belly = P;
    line(at([P[0], P[1], [T.FLIP.x + 0.4, T.FLIP.y + 1]]), { kind: 'guide', r: 0.35, e: 0.25, mu: 0.01 });
    line(at([P[2], P[3], P[4]]), { kind: 'guide', r: 0.4, e: 0.3 });
    segs.push(seg(P[2][0] * s, P[2][1], P[4][0] * s, P[4][1], { kind: 'sling', id: s < 0 ? 0 : 1, r: 0.4, e: 0.4, kick: 46 }));
  }
  if (mods.shutLeft) line([[-W, L.belly[0][1] + 4], [-L.belly[0][0], L.belly[0][1]]], { kind: 'plug', id: 0, r: 0.4, e: 0.3 });
  if (mods.shutRight) line([[W, L.belly[0][1] + 4], [L.belly[0][0], L.belly[0][1]]], { kind: 'plug', id: 1, r: 0.4, e: 0.3 });
  if (mods.peg) pin(0, 7.6, 0.9);
  return L;
}

let uid = 1;
export class Table {
  constructor(rng, mods = {}, which = 0) {
    this.rng = rng; this.which = which; this.L = buildTable(which, mods); this.mods = mods; this.g = this.g0 = T.G * (mods.heavy ? 1.22 : 1);
    this.balls = []; this.events = []; this.t = 0; this.jaws = false; for (const s of this.L.splits) s.shut = 0;
    const k = (mods.short ? 0.84 : 1) * (mods.long ? 1.1 : 1), bat = (side, x, y, len) => ({ side, x, y, len: len * k, a: T.FLIP.down, w: 0, held: false });
    this.flippers = [...[-1, 1].map(side => bat(side, T.FLIP.x * side, T.FLIP.y, T.FLIP.len)), ...this.L.bats.map(b => bat(b.side, b.x, b.y, b.len))];
    this.jawSegs = this.L.segs.filter(s => s.id === 'jaw');
    this.toothSegs = this.L.segs.filter(s => s.kind === 'tooth'); this.targetSegs = this.L.segs.filter(s => s.kind === 'target'); this.wingSegs = this.L.segs.filter(s => s.kind === 'wing');
    for (const s of this.L.segs) { const m = R + s.r + 0.05; s.x0 = Math.min(s.ax, s.bx) - m; s.x1 = Math.max(s.ax, s.bx) + m; s.y0 = Math.min(s.ay, s.by) - m; s.y1 = Math.max(s.ay, s.by) + m; }
  }
  ball(x, y, vx, vy, o = {}) {
    if (this.balls.length >= T.MAX) return null;
    const b = { id: uid++, x, y, vx, vy, r: R, z: 0, age: 0, still: 0, kicks: 0, worth: 1, gold: false, flips: 0, spin: 0, ...o };
    this.balls.push(b); return b;
  }
  launch(p, o) { const v = T.V0 + (T.V1 - T.V0) * Math.max(0, Math.min(1, p)) + this.rng.wobble(1.1); return this.ball(this.L.W + 2, 6, 0, Math.sqrt(v * v + 2 * T.G * (this.L.lift + this.L.W - 28)), { lane: true, ...o }); }
  // a ball the machine gives back: number i of n, out of whatever it has for a mouth
  spit(i, n, o) {
    const g = this.rng, L = this.L, w = L.wheel;
    if (L.spit === 'heads') { const h = L.heads[i % 3], a = -Math.PI / 2 + g.wobble(0.7); return this.ball(h.x + Math.cos(a) * 6, h.y + Math.sin(a) * 6, Math.cos(a) * 40, Math.sin(a) * 40, o); }
    if (L.spit === 'moth') return this.ball(g.wobble(2), 46.4, g.wobble(50), -20 - g.next() * 20, o);
    if (L.spit === 'bowl') { const b = L.bowls[i % 3], a = g.next() * TAU; return this.ball(b.x + Math.cos(a) * (b.r + 1.6), b.y + Math.sin(a) * (b.r + 1.6), Math.cos(a) * 50, Math.sin(a) * 50, o); }
    if (w) { const a = L.spit === 'gun' ? w.a + (i % w.n) * TAU / w.n + g.wobble(0.1) : g.next() * TAU, v = L.spit === 'gun' ? 78 : 60; return this.ball(w.x + Math.cos(a) * (w.r + 1.5), w.y + Math.sin(a) * (w.r + 1.5), Math.cos(a) * v, Math.sin(a) * v, o); }
    return this.ball(g.wobble(3), 46.6 + L.lift, g.wobble(46), -26 - g.next() * 18, o);
  }
  setJaws(on) { if (this.jaws === on) return; this.jaws = on; if (this.L.skull) for (const s of this.jawSegs) s.on = !on; for (const s of this.toothSegs) s.on = !on && this.L.teeth[s.id].up; this.events.push({ t: 'jaws', on }); }
  setWings(on) { const m = this.L.moth; if (!m || m.want === on) return; m.want = on; for (const s of this.wingSegs) s.on = (s.id[0] === 'o') === on; this.events.push({ t: 'wings', on }); }
  setTarget(i, up) { this.L.targets[i].up = up; this.targetSegs[i].on = up; }
  // put on a coaster by the machine itself
  board(i, o) { const r = this.L.rails[i], b = this.ball(r.pts[0][0], r.pts[0][1], 0, 0, o); if (b) Object.assign(b, { rail: r, rs: 0.1, ri: 0, ru: r.push }); return b; }
  setTooth(i, up) { this.L.teeth[i].up = up; this.toothSegs[i].on = up && !this.jaws; }
  setCup(i, open) { const c = this.L.cups[i]; c.open = open; for (const s of this.L.segs) if (s.kind === 'petal' && s.id.endsWith(i)) s.on = (s.id[0] === 'o') === open; }
  hold(side, on) { for (const f of this.flippers) if ((f.side > 0) === !!side) { if (on && !f.held && f.y < 20) this.events.push({ t: 'flip', side }); f.held = on; } }
  tip(f) { const a = f.a; return [f.x - f.side * Math.cos(a) * f.len, f.y + Math.sin(a) * f.len]; }

  step(dt = T.DT) {
    this.t += dt; const w = this.L.wheel, m = this.L.moth; if (w) w.a = (w.a + w.w * dt) % TAU; if (m) { m.a = (m.a + m.w * dt) % TAU; m.open += ((m.want ? 1 : 0) - m.open) * Math.min(1, dt * 22); }
    for (const s of this.L.splits) if (s.shut > 0) s.shut -= dt;
    for (const f of this.flippers) {
      const to = f.held ? T.FLIP.up : T.FLIP.down, d = to - f.a, v = (f.held ? T.FLIP.rise : T.FLIP.fall) * dt;
      const na = Math.abs(d) <= v ? to : f.a + Math.sign(d) * v; f.w = (na - f.a) / dt; f.a = na;
    }
    const bs = this.balls;
    for (const b of bs) {
      b.age += dt; if (b.rail) { this.ride(b, dt); continue; } if (b.lick) { this.tongue(b, dt); continue; }
      b.vy -= this.g * (b.kind === 'frost' && !b.lane && b.age > 1.2 ? 0.7 : 1) * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.spin += b.vx * dt / b.r;
      this.statics(b); this.machine(b, dt);
      for (const f of this.flippers) this.flipper(b, f);
      const v = Math.hypot(b.vx, b.vy); if (v > 182) { b.vx *= 182 / v; b.vy *= 182 / v; }
    }
    this.pairs(); for (const b of bs) this.inside(b);
    for (let i = bs.length - 1; i >= 0; i--) this.resolve(bs[i], i, dt);
  }
  // a crowd can shove a ball into a wall: never through it
  inside(b) {
    if (b.rail || b.lick) return; const { ay: AY, W } = this.L; b.x = Math.max(-W + R, Math.min((b.lane || b.x > W || b.y > 71 + this.L.lift ? W + 4 : W) - R, b.x));
    if (b.y > AY) { const dx = b.x - ARC.x, dy = b.y - AY, d = Math.hypot(dx, dy), m = this.L.ar - R; if (d > m) { b.x = ARC.x + dx * m / d; b.y = AY + dy * m / d; } }
  }
  // on the tongue: it wags, the ball slides, and only the middle of the throat swallows
  get wag() { return Math.sin(this.t * 2.3); }
  tongue(b, dt) {
    const l = b.lick; l.t += dt; b.vx += (this.wag * 24 - b.vx * 1.5) * dt; b.x += b.vx * dt; if (Math.abs(b.x) > 4.6) { b.x = 4.6 * Math.sign(b.x); b.vx *= -0.4; }
    b.y = 75 + this.L.lift - 24 + 5.4 * Math.min(1, l.t / 1.3); b.z = 1.2; b.still = 0; b.vy = 0; if (l.t > 1.3) b.got = { mouth: true, v: Math.abs(b.x) < 3.3 };
  }
  // on the wire: one speed along one line, half the weight, off the far end
  ride(b, dt) {
    const r = b.rail, i = Math.min(r.pts.length - 2, b.ri), a = r.pts[i], c = r.pts[i + 1], l = r.at[i + 1] - r.at[i] || 1e-6;
    b.ru -= (this.g * 0.42 * (c[1] - a[1]) / l + 0.06 * b.ru) * dt; if (b.ru < (r.push ?? 9) && (r.feed || b.ru > 0 && b.rs > r.len * (r.push ? 0.18 : 0.35))) b.ru = r.push ?? 9; b.rs += b.ru * dt;
    while (b.ri < r.pts.length - 2 && b.rs > r.at[b.ri + 1]) b.ri++; while (b.ri > 0 && b.rs < r.at[b.ri]) b.ri--;
    const p = r.pts[b.ri], q = r.pts[b.ri + 1], k = Math.max(0, Math.min(1, (b.rs - r.at[b.ri]) / (r.at[b.ri + 1] - r.at[b.ri] || 1e-6)));
    b.x = p[0] + (q[0] - p[0]) * k; b.y = p[1] + (q[1] - p[1]) * k; b.z = p[2] + (q[2] - p[2]) * k; b.still = 0;
    if (b.rs >= r.len) { b.rail = null; b.z = 0; b.vx = 0; b.vy = -24; b.railT = this.t + 0.4; this.events.push({ t: 'ramp', id: r.id, ball: b, x: b.x, y: b.y }); }
    else if (b.rs <= 0) { b.rail = null; b.z = 0; b.vx = 0; b.vy = -18; b.railT = this.t + 0.4; }
  }
  // heads, wheels, splitters, spinners, and the mouths of the rails
  machine(b, dt) {
    const L = this.L;
    if (b.vy > 40 && b.py !== undefined && !(b.railT > this.t)) for (const r of L.rails) if (!r.feed && b.py < r.y && b.y >= r.y && Math.abs(b.x - r.x) < r.w && b.vy > r.vin && Math.abs(b.vx) < b.vy * 1.1) { Object.assign(b, { rail: r, rs: 0, ri: 0, ru: Math.min(120, Math.hypot(b.vx, b.vy)) }); this.events.push({ t: 'rail', id: r.id, ball: b, x: b.x, y: b.y }); return; }
    for (const h of L.heads) {
      const dx = b.x - h.x, dy = b.y - h.y, d = Math.hypot(dx, dy), rr = b.r + h.r; if (d >= rr || d < 1e-9) continue;
      if (b.flips && b.vy > 6 && dy < -h.r * 0.55) { b.got = { head: h.id }; return; }
      const hit = this.contact(b, dx / d, dy / d, rr - d, 0.45, 0.03, 0, 0); if (dy / d > 0.98 && Math.abs(b.vx) < 0.8) b.vx += (this.rng.next() < 0.5 ? -1 : 1) * 3; if (hit > 14) this.events.push({ t: 'knock', what: 'head', v: hit, x: b.x, y: b.y });
    }
    for (const s of L.splits) {
      const dx = b.x - s.x, dy = b.y - s.y, d = Math.hypot(dx, dy), rr = b.r + s.r; if (d >= rr || d < 1e-9) continue;
      if (s.shut <= 0 && dy > 0.4) { b.got = { split: s.id }; return; }
      this.contact(b, dx / d, dy / d, rr - d, 0.45, 0.03, 0, 0); if (dy / d > 0.98 && Math.abs(b.vx) < 0.8) b.vx += (this.rng.next() < 0.5 ? -1 : 1) * 3;
    }
    for (const c of L.cups) if (b.vy < 0 && Math.abs(b.y - c.y) < 0.9 && Math.abs(b.x - c.x) < (c.open ? 2.5 : 1.45)) { b.got = { cup: c.id }; return; }
    if (L.grate && b.x > L.grate.x - 2.6 && b.y > L.grate.y && b.y < L.grate.y + 3 && b.x < L.W) { b.got = { grate: true }; return; }
    const hh = L.heart; if (hh?.on) { const dx = b.x - hh.x, dy = b.y - hh.y, d = Math.hypot(dx, dy), rr = b.r + hh.r; if (d < rr && d > 1e-9) { const nx = dx / d, ny = dy / d; this.contact(b, nx, ny, rr - d, 0.5, 0.02, 0, 0); const o = b.vx * nx + b.vy * ny; if (o < 55) { b.vx += nx * (55 - o); b.vy += ny * (55 - o); } if (!(b.heartT > this.t)) { b.heartT = this.t + 0.12; this.events.push({ t: 'heart', ball: b, x: b.x, y: b.y }); } } }
    for (const s of L.spinners) if (b.py !== undefined && (b.py - s.y) * (b.y - s.y) < 0 && Math.abs(b.x - s.x) < s.w) this.events.push({ t: 'whirl', id: s.id, n: Math.max(1, Math.min(8, Math.round(Math.abs(b.vy) / 16))), ball: b, x: s.x, y: s.y });
    const m = L.moth; if (m && Math.abs(b.x) < 5 && b.y < 60.4 && b.y > 50) { b.got = { belly: true, v: Math.sin(m.a) > 0.72 }; return; }
    for (const w of L.bowls) {
      const dx = b.x - w.x, dy = b.y - w.y, d = Math.hypot(dx, dy); if (d > w.r || b.bowlT > this.t) { if (b.bowl === w.id) b.bowl = null; continue; }
      if (b.bowl !== w.id) { if (Math.hypot(b.vx, b.vy) > 115) continue; b.bowl = w.id; b.dir = dx * b.vy - dy * b.vx > 0 ? 1 : -1; b.orb = Math.max(26, Math.min(60, Math.hypot(b.vx, b.vy))); b.in = 0; }
      // round and round the bowl, lower and slower, until a hole has it
      b.in += dt; b.still = 0; const v = b.orb * Math.exp(-b.in * 0.42), want = w.r * (0.9 - 0.42 * Math.min(1, b.in / 2.6)), k = 1 - Math.exp(-dt * 9); b.vy += this.g * dt * 0.92;
      b.vx += ((-dy / d * v * b.dir - dx / d * (d - want) * 5) - b.vx) * k; b.vy += ((dx / d * v * b.dir - dy / d * (d - want) * 5) - b.vy) * k;
      if (b.in > 0.7) for (let h = 0; h < 3; h++) { const a = Math.PI / 2 + h * TAU / 3, hx = w.x + Math.cos(a) * w.r * 0.5, hy = w.y + Math.sin(a) * w.r * 0.5; if (Math.hypot(b.x - hx, b.y - hy) < (h === w.good ? 2.2 : 1.1) && v < 44) { b.got = { bowl: w.id, good: h === w.good }; return; } }
      return;
    }
    const w = L.wheel; if (!w) return;
    const dx = b.x - w.x, dy = b.y - w.y, d = Math.hypot(dx, dy), pocket = () => { const a = ((Math.atan2(dy, dx) - w.a) / TAU * w.n % w.n + w.n) % w.n, i = Math.round(a) % w.n; return [i, Math.abs(a - Math.round(a)) * TAU / w.n]; };
    if (w.kind === 'gun') {
      const rr = b.r + w.r; if (d >= rr || d < 1e-9) return; const nx = dx / d, ny = dy / d, [i, off] = pocket();
      if (b.flips && b.vy > 6 && ny < -0.2 && off < 0.3 && !w.full.includes(i)) { b.got = { pocket: i }; return; }
      const hit = this.contact(b, nx, ny, rr - d, 0.5, 0.12, -w.w * w.r * ny, w.w * w.r * nx); if (ny > 0.98 && Math.abs(b.vx) < 0.8) b.vx += (this.rng.next() < 0.5 ? -1 : 1) * 3; if (hit > 14) this.events.push({ t: 'knock', what: 'gun', v: hit, x: b.x, y: b.y });
    } else {
      // flush with the floor: it drags what rolls over it, and keeps what goes slowly enough
      if (d < b.r + 2.4) { if (d > 1e-9) this.contact(b, dx / d, dy / d, b.r + 2.4 - d, 0.6, 0.05, 0, 0); return; } if (d > w.r) return;
      const ux = -w.w * dy, uy = w.w * dx, k = 1 - Math.exp(-dt * 3.4); b.vx += (ux - b.vx) * k; b.vy += (uy - b.vy) * k + this.g * dt * 0.55; b.still = 0;
      if (b.flips && d > 5 && d < 10.6 && Math.hypot(b.vx - ux, b.vy - uy) < 34) { const [i] = pocket(); if (!w.full.includes(i)) b.got = { pocket: i }; }
    }
  }
  statics(b) {
    const L = this.L;
    for (const s of L.segs) {
      if (!s.on || b.x < s.x0 || b.x > s.x1 || b.y < s.y0 || b.y > s.y1) continue;
      if (s.kind === 'gate' && (b.lane || b.vy > 0 && b.x > L.W - 0.5 && b.y < 74.6 + L.lift)) continue;
      const dx = s.bx - s.ax, dy = s.by - s.ay, k = Math.max(0, Math.min(1, ((b.x - s.ax) * dx + (b.y - s.ay) * dy) / (dx * dx + dy * dy)));
      const ex = b.x - s.ax - dx * k, ey = b.y - s.ay - dy * k, d = Math.hypot(ex, ey), rr = b.r + s.r;
      if (d >= rr || d < 1e-9) continue;
      const nx = ex / d, ny = ey / d, hit = this.contact(b, nx, ny, rr - d, s.e, s.mu, 0, 0);
      if (!hit) continue;
      // nothing balances on the end of a post
      if ((k === 0 || k === 1 || s.kind === 'jaw') && ny > 0.98 && Math.abs(b.vx) < 0.8) b.vx += (this.rng.next() < 0.5 ? -1 : 1) * 2;
      if (s.kind === 'target' && hit > 9) { this.setTarget(s.id, false); this.events.push({ t: 'target', id: s.id, ball: b, x: b.x, y: b.y }); }
      else if (s.kind === 'tooth' && hit > 12 && b.vy < 0 && !(b.teethT > this.t)) { b.teethT = this.t + 0.15; this.setTooth(s.id, false); this.events.push({ t: 'tooth', id: s.id, ball: b, x: b.x, y: b.y, v: hit }); }
      else if (s.kind === 'sling' && k > 0.08 && k < 0.92 && hit > 8 && !(b.sling > this.t)) { b.sling = this.t + 0.12; b.vx += nx * s.kick; b.vy += ny * s.kick; this.events.push({ t: 'sling', id: s.id, ball: b, x: b.x, y: b.y }); }
      else if (s.kind === 'jaw' && hit > 20 && b.vy < 0 && b.y < 50 && !(b.teethT > this.t)) { b.teethT = this.t + 0.4; this.events.push({ t: 'teeth', ball: b, x: b.x, y: b.y, v: hit }); }
      else if (hit > 14 && s.kind !== 'arch' && s.kind !== 'lane') this.events.push({ t: 'knock', what: s.kind, v: hit, x: b.x, y: b.y });
    }
    for (const p of L.pins) {
      const dx = b.x - p.x, dy = b.y - p.y, rr = b.r + p.r; if (dx > rr || dx < -rr || dy > rr || dy < -rr) continue;
      const d = Math.hypot(dx, dy); if (d >= rr || d < 1e-9) continue;
      const hit = this.contact(b, dx / d, dy / d, rr - d, p.e, 0.05, 0, 0);
      if (dy / d > 0.98 && Math.abs(b.vx) < 0.8) b.vx += (this.rng.next() < 0.5 ? -1 : 1) * 2;
      if (hit > 6) this.events.push({ t: 'nail', ball: b, x: p.x, y: p.y, v: hit });
    }
    for (const p of L.bumpers) {
      const dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy), rr = b.r + p.r; if (d >= rr || d < 1e-9) continue;
      const nx = dx / d, ny = dy / d; this.contact(b, nx, ny, rr - d, 0.5, 0.02, 0, 0);
      const out = b.vx * nx + b.vy * ny, want = (p.kick ?? 62) + this.rng.next() * 14; if (out < want) { b.vx += nx * (want - out); b.vy += ny * (want - out); }
      this.events.push({ t: 'bumper', id: p.id, ball: b, x: b.x, y: b.y });
    }
  }
  flipper(b, f) {
    if (b.y > f.y + 12.4 || b.y < f.y - 11.6) return;
    const [tx, ty] = this.tip(f), dx = tx - f.x, dy = ty - f.y, k = Math.max(0, Math.min(1, ((b.x - f.x) * dx + (b.y - f.y) * dy) / (dx * dx + dy * dy)));
    const px = f.x + dx * k, py = f.y + dy * k, ex = b.x - px, ey = b.y - py, d = Math.hypot(ex, ey), rr = b.r + T.FLIP.r0 + (T.FLIP.r1 - T.FLIP.r0) * k;
    if (d >= rr || d < 1e-9) return;
    // the bat's own speed where it meets the ball: angles run mirrored on the right
    const w = f.w * -f.side, ux = -w * (py - f.y), uy = w * (px - f.x);
    const hit = this.contact(b, ex / d, ey / d, rr - d, f.w > 0 ? 0.3 : 0.22, 0.05, ux, uy);
    if (hit > 22 && f.w > 0 && !(b.flipT > this.t)) { b.flipT = this.t + 0.2; b.flips++; this.events.push({ t: 'shot', side: f.side < 0 ? 0 : 1, ball: b, x: b.x, y: b.y, v: hit }); }
    b.onFlip = this.t;
  }
  contact(b, nx, ny, depth, e, mu, ux, uy) {
    b.x += nx * depth; b.y += ny * depth;
    const rx = b.vx - ux, ry = b.vy - uy, vn = rx * nx + ry * ny; if (vn >= 0) return 0;
    const jn = -(1 + (vn < -4 ? e : 0)) * vn, tx = -ny, ty = nx, vt = rx * tx + ry * ty, jt = -Math.sign(vt) * Math.min(Math.abs(vt), mu * jn);
    b.vx += nx * jn + tx * jt; b.vy += ny * jn + ty * jt; return jn;
  }
  pairs() {
    const bs = this.balls;
    for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) {
      const a = bs[i], b = bs[j]; if (a.rail || b.rail || a.lick || b.lick) continue; const dx = b.x - a.x, dy = b.y - a.y, rr = a.r + b.r; if (dx > rr || dx < -rr || dy > rr || dy < -rr) continue;
      const d = Math.hypot(dx, dy); if (d >= rr || d < 1e-9) continue;
      const nx = dx / d, ny = dy / d, o = (rr - d) / 2; a.x -= nx * o; a.y -= ny * o; b.x += nx * o; b.y += ny * o;
      const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (vn >= 0) continue;
      const k = -(1 + 0.8) * vn / 2, ma = a.kind === 'lead' ? 3 : 1, mb = b.kind === 'lead' ? 3 : 1, u = 2 * mb / (ma + mb), w = 2 * ma / (ma + mb); a.vx -= nx * k * u; a.vy -= ny * k * u; b.vx += nx * k * w; b.vy += ny * k * w;
      if (k > 12) this.events.push({ t: 'click', v: k, x: a.x + nx * a.r, y: a.y + ny * a.r });
    }
  }
  take(i, ev) { const [b] = this.balls.splice(i, 1); this.events.push({ ball: b, x: b.x, y: b.y, ...ev }); }
  resolve(b, i, dt) {
    const U = this.L.lift; if (b.rail || b.lick && !b.got) { b.py = b.y; b.px = b.x; return; }
    if (b.got) return this.take(i, { t: b.got.split !== undefined ? 'split' : 'caught', ...b.got });
    if (b.lane && (b.x < this.L.W - 1 || b.y > 77 + U)) { b.lane = false; this.events.push({ t: 'in', ball: b }); }
    if (b.lane && b.vy < 0 && b.y < 8) return this.take(i, { t: 'short' });
    // rolling over one of the three lanes at the top
    if (b.y < 83.8 + U && b.py >= 83.8 + U && Math.abs(b.x) < 9) this.events.push({ t: 'lane', id: b.x < -3 ? 0 : b.x > 3 ? 2 : 1, ball: b, x: b.x, y: b.y });
    // sent up one side from a flipper and right over the arch
    if (b.flips && b.y > 89 + U && b.px !== undefined && (b.px - 2) * (b.x - 2) <= 0 && !(b.overT > this.t)) { b.overT = this.t + 0.6; this.events.push({ t: 'over', ball: b, x: b.x, y: b.y }); }
    b.py = b.y; b.px = b.x;
    if (Math.abs(b.x) < 2.6 && b.y < 76.4 + U && b.y > 74 + U) return this.take(i, { t: 'crown' });
    // swallowed, or bitten on as the jaws shut
    if (this.L.teeth.length && Math.abs(b.x) < 6.6 && b.y > 52.4 + U && b.y < 57 + U) { b.lick = { t: 0 }; b.vx *= 0.12; this.events.push({ t: 'lick', ball: b, x: b.x, y: b.y }); return; }
    if (this.L.skull && !this.L.teeth.length && Math.abs(b.x) < 6.6 && b.y > (this.jaws ? 52.5 : 50.8) && b.y < 57) return this.take(i, { t: 'caught', mouth: true });
    if (b.y < 2.4) return this.take(i, { t: 'drain', out: Math.abs(b.x) > this.L.W - 8 });
    // a ball that has stopped is freed; one held up on a flipper is the player's
    const slow = Math.hypot(b.vx, b.vy) < 3; b.still = slow ? b.still + dt : 0;
    if (b.still > (b.onFlip > this.t - 0.1 ? 7 : 1.2)) { b.still = 0; b.kicks++; b.vx += this.rng.wobble(30 + 16 * b.kicks); b.vy += 26 + 8 * Math.min(6, b.kicks); this.events.push({ t: 'freed', ball: b, x: b.x, y: b.y }); }
    if (!(Math.abs(b.x) < 46 && b.y < 110 + U)) this.take(i, { t: 'drain', lost: true });
  }
  drain() { const e = this.events; this.events = []; return e; }
}
