// DINOSAUR VALLEY — a swamp that keeps dividing, steaming pools with a herd wading through them,
// a chute down the side of a volcano. The one about choosing a side.
import { box, ball, cyl, cone, limb, sign, at, hard, glow, smooth, near, island, heading, clamp, mix } from '../parts.js?v=55';
import { partyPool, withPool } from '../pool.js?v=55';
import { lifters } from '../lifters.js?v=55';
const POOL = partyPool({ name: 'THE WATERING HOLE', wear: 'longneck', s: 42, to: 100, hw: 15, pour: .02, pads: [[56, -8.5], [64.5, -6.5], [73, -4]], giant: 81.5, train: 53, treats: [[58, 7.5], [58, 9.9], [96, 7], [96, 9.4]], boats: [[64, 10.5, .2], [88, 10.5, -.2]] });
import { bush, between, fern, reeds, shore, steam, treeFern } from './kit.js?v=55';

export const HERD = 223, TAIL = 498, BITE = 566;
const lava = s => between(s, 306, 436, 20), pools = s => between(s, 178, 300, 16);

const course = withPool({
  LENGTH: 600,
  cx: s => 12 * Math.sin(s * .022) + 5 * Math.sin(s * .047 + 1), dcx: s => .264 * Math.cos(s * .022) + .235 * Math.cos(s * .047 + 1),
  fall: [.012, .085], current: [3.6, 12], chop: [.05, .26], bed: 2.8, squeeze: 2, rocky: .6, bends: true,
  width: s => 12.2 + .8 * Math.sin(s * .04) + 1.8 * between(s, 190, 250) - 3.6 * lava(s),
  names: [[14, 'THE SWAMP'], [104, 'ROOT RAPID'], [182, 'THE HERD'], [252, 'HOT STEPS'], [308, 'LAVA SIDE'], [442, 'LOOK UP'], [478, 'MIND THE TAIL'], [522, 'LAST BITE']],
  RAPIDS: [[104, 126, .7], [254, 298, .6], [314, 430, .95], [522, 572, .8]],
  DROPS: [[112, 1.6], [258, 1.6], [272, 1.8], [286, 2], [372, 2.8], [534, 2.6]],
  TRAINS: [{ s: 118, uf: 0, w: 4.4, n: 2, L: 8, A: .8 }, { s: 320, uf: -.1, w: 4.4, n: 5, L: 9.2, A: 1.35 }, { s: 382, uf: .1, w: 4.4, n: 4, L: 9.5, A: 1.45 }, { s: 542, uf: 0, w: 5, n: 3, L: 9, A: 1.1 }],
  HOLES: [{ s: 344, uf: .5, w: 2.2, k: 1, z: 1.4 }, { s: 402, uf: -.5, w: 2.3, k: 1, z: 1.5 }, { s: 562, uf: .45, w: 2.4, k: .9, z: 1.3 }],
  BOILS: [{ s: 188, uf: -.45, r: 3.2 }, { s: 200, uf: .5, r: 3.4 }, { s: 213, uf: .1, r: 3 }, { s: 236, uf: -.55, r: 3.4 }, { s: 246, uf: .4, r: 3.2 }, { s: 300, uf: 0, r: 3 }],
  // the swamp divides twice: once in two, and then in three
  isles: [...island(134, 166, -.46, 2.1), ...island(140, 172, .44, 2.1)],
  // past the tail the fast water runs on its own side: the quick way is the one you have to time
  thal: s => mix(.55 * Math.sin(s * .03 + 2.6) * (1 - lava(s)) + .3 * Math.sin(s * .05) * lava(s), .5, near(s, 494, 17)),
  bare: s => s < 104 || s > 128 && s < 252 || s > 474 && s < 516,
  side: [-2.8, -2, -1.2, -.3, .5, 1.5, 2.4, 3.4, 5, 7, 10, 14, 20, 30, 46],
  land(s, d, side, bed, bump) {
    const base = shore(d, bed, .45); if (d < 1.5) return base;
    const far = d - 1.5, L = lava(s), P = pools(s), jag = bump(s * .3, side * 5 + far * .4) - .5;
    const swamp = .12 * far + 3.4 * smooth(9, 32, far) * (.4 + bump(s * .04, side * 7)) + jag * Math.min(.6, far * .3);
    const steps = 1.1 * smooth(1, 1.6, far) + 1.3 * smooth(3.6, 4.2, far + jag) + 1.6 * smooth(7, 7.8, far + jag * 2) + .1 * far;
    const rock = (5 * smooth(.2, 1.8, far + jag) + 5 * smooth(3, 6, far + jag * 2)) * (.6 + .7 * bump(s * .06, side * 9)) + .25 * far;
    return base + mix(mix(swamp, steps, P), rock, L);
  },
}, POOL);

const SWAMP = { sun: '#fff0b8', si: 4.6, dir: [18, 22, -7], h1: '#b8dcd8', h2: '#6f7a34', hi: 1.15, lift: 1.05, env: .5, fog: '#b4d8a8', fn: 26, ff: 165, w1: '#58c49a', w2: '#0e5048', exp: 1.02, sky: ['#3f93b8', '#9fd6c4', '#f2f0b0'], cloud: '#fffbe0', puff: .9, rain: 0, shaft: 1 };
const DEEP = { sun: '#ffe58a', si: 4.2, dir: [16, 18, -10], h1: '#a8d0c8', h2: '#5f7038', hi: 1.2, lift: 1.1, env: .5, fog: '#8fc096', fn: 20, ff: 140, w1: '#4cb88c', w2: '#0c443e', exp: 1.03, sky: ['#3f8a96', '#8cc8a4', '#e6e890'], cloud: '#f8f4c8', puff: .9, rain: 0, shaft: 1 };
const STEAM = { sun: '#fff3da', si: 4.6, dir: [18, 24, -6], h1: '#c4e4f4', h2: '#d99a5c', hi: 1.15, lift: 1.05, env: .6, fog: '#d4ebe6', fn: 34, ff: 190, w1: '#4fe2d4', w2: '#0c6c8a', exp: 1.02, sky: ['#2f8ad0', '#9fd8e4', '#fbeccb'], cloud: '#ffffff', puff: 1.1, rain: 0, shaft: .4 };
const LAVA = { sun: '#ff9f5c', si: 5, dir: [-16, 18, -6], h1: '#a08cc4', h2: '#e0603a', hi: 1.6, lift: 1.15, env: .5, fog: '#a04a44', fn: 24, ff: 160, w1: '#3f9c9c', w2: '#122a44', exp: 1.04, sky: ['#3a1f4e', '#a0385a', '#ff9a4a'], cloud: '#7a3a50', puff: 1.4, rain: 0, shaft: .3 };
const EVENING = { sun: '#ffb468', si: 5.2, dir: [18, 15, -13], h1: '#b0b8ee', h2: '#b07a4a', hi: 1.25, lift: 1, env: .5, fog: '#f0a088', fn: 38, ff: 240, w1: '#48cfb4', w2: '#125468', exp: 1.02, sky: ['#5a3f98', '#d86a90', '#ffb866'], cloud: '#ffc4a0', puff: .8, rain: 0, shaft: .7 };
const DUSK = { sun: '#ffc07a', si: 5, dir: [14, 18, -12], h1: '#bcc0ee', h2: '#b8784e', hi: 1.35, lift: 1.05, env: .5, fog: '#f0a07c', fn: 34, ff: 215, w1: '#52dcc0', w2: '#17788a', exp: 1.04, sky: ['#6a4ab0', '#e87a94', '#ffc070'], cloud: '#ffd0a4', puff: .7, rain: 0, shaft: .6 };
const FORGE = { ...EVENING, fog: '#f08a5c', h2: '#c8683a', hi: 1.3, w1: '#5ad6b4', w2: '#2f4a74', sky: ['#4a2f86', '#d85a70', '#ffa04a'], cloud: '#ffb080' };
const light = [[20, SWAMP], [90, SWAMP], [140, DEEP], [168, DEEP], [204, STEAM], [286, STEAM], [330, LAVA], [394, LAVA], [424, DUSK], [466, EVENING], [562, EVENING], [634, FORGE]];

function ground(s, d, h, side) {
  if (d < -.6) return lava(s) > .5 ? '#2a2428' : '#5a5638';
  if (lava(s) > .5) return h > 1 && h < 1.9 && side > 0 ? '#c2401c' : d < 4 ? '#38303a' : '#463a3e';
  if (pools(s) > .5) return h > 3.4 ? '#f0dcae' : h > 2 ? '#e8a24e' : h > 1 ? '#f3c77a' : '#d9793a';
  return d < 1.4 ? '#6a5c38' : s > 430 ? (d < 8 ? '#8fb84a' : '#6f9c40') : d < 6 ? '#6f8a3a' : '#4d7336';
}

// one coat each: skin, spots, belly, and the leg where it is wet
export const COATS = [['#2f8fd8', '#1c4f9c', '#bdeee6', '#0f2c58'], ['#28a890', '#12645e', '#e4f3b4', '#0b3a3a'], ['#ff9a4a', '#d0502e', '#fff0c4', '#7a2a20'], ['#7f6ad8', '#46348c', '#e6d8fa', '#2a1f5c'], ['#2f8fd8', '#1c4f9c', '#bdeee6', '#0f2c58']];
// the hard post is what you hit; round it, the same leg in the coat's colours
const leg = (k, [skin, dark, belly, wet]) => [cyl(0, 4.3 * k, 0, .78 * k, 4.8 * k, .78 * k, skin, { hard: 1, hide: 1 }), cyl(0, 1.6 * k, 0, .8 * k, 2 * k, .8 * k, wet), cyl(0, 3.75 * k, 0, .83 * k, .16 * k, .83 * k, belly), cyl(0, 4.7 * k, 0, .8 * k, .8 * k, .8 * k, skin), cyl(0, 5.75 * k, 0, .95 * k, .26 * k, .95 * k, dark), cyl(0, 7.5 * k, 0, .84 * k, 1.5 * k, .84 * k, skin, { top: 1.3 }), ...[-.45, 0, .45].map(x => ball(x * k, .1 * k, .74 * k, .2 * k, .26 * k, .16 * k, '#fff0cc'))];
// a long-neck, walking toward local +x
const longNeck = ([HIDE, DARK, BELLY]) => [ball(0, 7.6, 0, 4, 2, 2, HIDE), ball(0, 6.7, 0, 3.4, 1.5, 1.7, BELLY), limb([3, 8.2, 0], [6.4, 11.4, 0], 1, HIDE, { top: .7 }), limb([6.2, 11, 0], [8.2, 15, 0], .72, HIDE, { top: .75 }), ball(9, 15.4, 0, 1.25, .72, .72, HIDE), ball(9.6, 15.9, .6, .2, .2, .14, '#1c1c20'), ball(9.6, 15.9, -.6, .2, .2, .14, '#1c1c20'),
  limb([-3.2, 7.8, 0], [-7, 6.4, 0], 1, HIDE, { top: .6 }), limb([-6.8, 6.5, 0], [-10.5, 6.9, 0], .6, DARK, { top: .25 }), ...[-2.2, -.4, 1.4].map(x => ball(x, 9.45 - .08 * x * x, 0, .55, .4, .7, DARK))];
const GREEN = '#2fae8e', YOLK = '#ffc93a', PLUM = '#6f3aa8', club = [limb([0, .2, 0], [4, .5, 0], .85, YOLK, { top: .8, hard: 1 }), limb([3.9, .5, 0], [7.6, .55, .2], .68, PLUM, { top: .8, hard: 1 }), limb([7.5, .55, .2], [10.4, .6, .1], .54, YOLK, { top: .9, hard: 1 }), ball(11.1, .6, 0, 1, .8, 1.1, '#ff6a3a', { hard: 1 }), ...[2, 4, 6, 8].map(x => cone(x, 1.35 - x * .02, 0, .3, .5, .2, '#fff0c8'))];
const clubBody = [ball(0, 2.2, 0, 3.6, 1.9, 2.5, GREEN), ball(3.9, 1.9, 0, 1.3, 1, 1.2, GREEN), ball(4.4, 2.2, .75, .2, .2, .14, '#1c1c20'), ...[-2, -.7, .7, 2].flatMap(x => [-1.2, 0, 1.2].flatMap(z => [ball(x, 3.7 - Math.abs(z) * .5, z, .62, .34, .62, PLUM), cone(x, 4.2 - Math.abs(z) * .5, z, .3, .5, .3, '#fff0c8')])), ...[[-2, 1.5], [-2, -1.5], [2, 1.5], [2, -1.5]].map(([x, z]) => cyl(x, .5, z, .55, .8, .55, '#17685c'))];
// claws hang 1.7 under it, nose toward local -z
const flyer = [ball(0, 0, 0, .55, .5, 1.5, '#8a3fc0'), limb([0, .3, -1.2], [0, .8, -2.3], .3, '#8a3fc0'), cone(0, .8, -3.3, .3, 1, .3, '#ffb03a', { rx: -Math.PI / 2 }), box(-2.4, .3, .1, 2.2, .06, .8, '#ff5f9a', { rz: -.16 }), box(2.4, .3, .1, 2.2, .06, .8, '#ff5f9a', { rz: .16 }), limb([-.3, -.3, .3], [-.35, -1.5, .1], .1, '#ffb03a'), limb([.3, -.3, .3], [.35, -1.5, .1], .1, '#ffb03a')];

// ── the red one at the last drop: rears up with its mouth open, leans out over the left of the river and snaps shut on nothing,
// always well over your head. Its joints lie in one plane: hip, neck, head, jaw ──
export const SNAP = 2.05, JOINT = { hip: [0, 3.2], neck: [1.8, 7], head: [3.3, 10.4], jaw: [4.1, 9.9] };
/** how far each joint has turned at t */
export function maw(t, o = {}) {
  const back = smooth(0, .8, t) * (1 - smooth(1.2, 1.7, t)), out = smooth(1.25, SNAP - .06, t) * (1 - smooth(2.8, 4.3, t)), open = smooth(.25, 1, t) * (1 - smooth(SNAP - .13, SNAP, t));
  o.hip = .17 * back - .5 * out; o.neck = .16 * back - .56 * out; o.head = .1 * back + .74 * out - .1 * near(t, SNAP, .16); o.jaw = -.06 - .72 * open; o.yaw = -.78 + .42 * out; return o;
}
const RED = '#e8543a', WINE = '#8a2440', CREAM = '#ffe0a0';
const REDS = [
  [-1, 1].flatMap(q => [ball(-.6, 2.4, q * 1.8, 1.4, 2.2, .95, RED), box(.3, .3, q * 1.9, 1.3, .35, .7, WINE)]),
  [ball(.5, 1.6, 0, 2.3, 3, 2, RED), ball(1.2, 1.2, 0, 2, 2.4, 1.6, CREAM), limb([-.6, .2, 0], [-7.4, -.9, 0], 1.7, RED, { top: .16 }), limb([2.2, 3, 1.5], [3.8, 2.6, 1.9], .3, WINE), limb([2.2, 3, -1.5], [3.8, 2.6, -1.9], .3, WINE)],
  [limb([-.4, -.6, 0], [1.6, 3.6, 0], 1.7, RED, { top: .85 }), ...[0, 1].map(i => cone(-.6 + i * 1.1, 1.6 + i * 2.1, 0, .4, .6, .4, YOLK, { rz: .7 }))],
  [ball(.9, 1, 0, 1.7, 1.5, 1.6, RED), box(3.1, .6, 0, 2.1, .8, 1.3, RED), ...[-1, 1].flatMap(q => [ball(1.6, 2.2, q, .6, .6, .4, '#fffdf2'), ball(2, 2.2, q * 1.25, .3, .34, .24, '#141018'), ...[0, 1, 2, 3].map(i => cone(1.9 + i, -.45, q * 1.1, .2, .34, .2, '#fff8e0', { rx: Math.PI }))]), cone(.2, 2.4, 0, .4, .6, .4, YOLK, { rz: .5 })],
  [box(2.4, -.4, 0, 2.2, .36, 1.15, CREAM), box(2.4, 0, 0, 1.7, .1, .8, '#ff7a9a'), ...[-1, 1].flatMap(q => [0, 1, 2].map(i => cone(1.4 + i, .25, q * 1, .18, .32, .18, '#fff8e0')))]];
/** where that joint is and how it lies, from its foot */
export function joint(i, m, o) {
  const c = [m.hip, m.hip + m.neck, m.hip + m.neck + m.head, m.hip + m.neck + m.head + m.jaw], J = [JOINT.hip, JOINT.neck, JOINT.head, JOINT.jaw]; let x = J[0][0], y = J[0][1];
  for (let k = 1; k <= i; k++) { const dx = J[k][0] - J[k - 1][0], dy = J[k][1] - J[k - 1][1], C = Math.cos(c[k - 1]), S = Math.sin(c[k - 1]); x += dx * C - dy * S; y += dx * S + dy * C; } o.x = x; o.y = y; o.a = c[i]; return o;
}
/** a piece that waits for somebody: its clock starts again when a rider is just far enough off, and not before `lap` is over */
const wait = () => ({ t0: 0, n: 0 }), local = (W, t) => Math.max(0, t - W.t0);
function comes(W, sim, p, tau, before, lap, meet, close) {
  if (before < 0) W.t0 = Infinity;
  if (W.t0 < Infinity && tau - W.t0 < lap) return false;
  for (const t of sim.tubers) { if (t.finished || !t.seated) continue; const d = p.s + t.rider.translation().z, v = clamp(-t.rider.linvel().z, 3, 11); if (d > close && d < v * meet) { W.t0 = tau; W.n++; p.met.clear(); return true; } }
  return false;
}
const shove = (t, x, y, z, keep) => { for (const b of [t.tube?.body, t.rider]) if (b) { const v = b.linvel(); b.setLinvel({ x: v.x * keep + x, y: v.y * keep + y, z: v.z * keep + z }, true); } };

// ── the flyers' one moment. The shadow comes first and follows somebody; it stops following, darker; then the owner
// of the shadow comes down on that spot, and whoever is still in it is carried on a little way and let go. ──
// ── the herd: long-necks wade over in single file and a small one hurries after, a foot at a time ──
export const T = 54, STRIDE = 3.4, LIFT = 2.7, SPEED = 1.32, FROM = -38, FEET = [[2.5, 1.25], [2.5, -1.25], [-2.5, 1.25], [-2.5, -1.25]];
/** each: metres down the river, seconds behind the clock, how big. The third is the small one */
// where the hot water comes out of the river bed: among the herd, and at the top of every hot step, so that one throws you off it
const VENTS = [[190, 1], [201, 5], [213, 1.5], [226, 5], [240, -1], [253, -3], [267, 1.5], [281, -2]];
const jet = [cyl(0, 0, 0, .75, 2.6, .75, '#dff6f4', { top: .8 }), ball(0, 2.7, 0, 1.25, .9, 1.25, '#ffffff'), ball(.7, 2.2, .3, .7, .6, .7, '#f2fbf8'), ball(-.7, 2.3, -.2, .7, .6, .7, '#f2fbf8')];
export const HERDS = [[210, -8.5, 1], [224, -13.4, 1.08], [217, -13.5, .6], [237, -3.6, .94], [230.5, -31, 1.02]];
const BEAT = [0, .5, .25, .75], F = {};
export const clock = (H, t) => ((t + H[1]) % T + T) % T;
/** foot j of that one at t: how far across, how high it is lifted (0 to 1), how many steps it has made, and where it steps from and to */
export function foot([, off, k], j, t) {
  const st = STRIDE * k, c = ((t + off) % T + T) % T, f = c * SPEED / st + BEAT[j], n = Math.floor(f), g = f - n;
  F.n = n; F.up = Math.sin(Math.PI * clamp((g - .6) / .4, 0, 1)); F.a = FROM + FEET[j][0] * k + st * (n - BEAT[j] + .5); F.b = F.a + st; F.f = smooth(.62, .98, g); F.u = F.a + st * F.f; return F;
}
/** they come up out of a hollow behind the bank, and go down into one on the other side */
const hollow = c => 17 * (1 - smooth(.5, 6.5, c)) + 17 * smooth(T - 6.5, T - .5, c);
/** what there is to stand on, measured from the water: the river bed, or the terraces. A row for the right feet, the middle and the left */
function footing(R, [s, , k]) {
  const rows = [1.25, 0, -1.25].map(dz => Array.from({ length: 201 }, (_, i) => { const S = s - dz * k, u = -50 + i * .5, h = heading(R, S), x = R.cx(S) + u * Math.cos(h), z = -S - u * Math.sin(h); return Math.max(-2.4, R.ground(x, z) - R.surfY(S) - .12); }));
  return (row, u) => { const f = clamp((u + 50) * 2, 0, 199.99), i = f | 0, a = rows[row]; return a[i] + (a[i + 1] - a[i]) * (f - i); };
}

export const FLY = { FOLLOW: .4, LOCK: 1.7, HOLD: 2.45, DOWN: 2.75, UP: 3.1, DROP: 4.3, REACH: 2.1, LONG: 2.8 };
/** where one is, and where its shadow is, at t. G is who it is after: { s, u, v } */
export function flight(R, G, t, out) {
  const { HOLD, DOWN, UP, DROP } = FLY, go = t < HOLD ? 0 : t < UP ? G.v * (t - HOLD) : G.v * (t - HOLD) + 4.4 * (t - UP), s = G.s + go;
  const wide = 5.5 * (1 - smooth(1.3, DOWN - .1, t)) + 16 * (1 - smooth(0, 1.2, t)), a = G.side * (t * 2.3 + .4), off = 15 * smooth(DROP, 7, t) * -G.side;
  const u = G.u * (1 - .6 * smooth(UP, DROP, t)), y = 2.35 + 6.4 * (1 - smooth(1.6, DOWN, t)) + 12 * (1 - smooth(0, 1.3, t)) + 1.9 * smooth(UP, UP + .7, t) + 17 * smooth(DROP, 6.8, t);
  out.s = s; out.u = u; const S = s + wide * Math.sin(a); out.x = R.cx(S) + u + wide * Math.cos(a) + off; out.z = -S; out.y = R.surfY(s) + y; return out;
}
function comesDown(R, id, s) {
  const { LOCK, HOLD, DOWN, UP, DROP, REACH, LONG, FOLLOW } = FLY, G = { s, u: 0, v: 5.5, side: 1, who: -1, prey: -1, got: 0, wary: 1, aim: 0 }, A = {}, B = {}, C = {};
  const body = { parts: flyer, G, pose(t, a) {
    flight(R, G, t, A); flight(R, G, t + .06, B); flight(R, G, t - .06, C); const dx = B.x - C.x, dz = B.z - C.z, dy = B.y - C.y, l = Math.hypot(dx, dz) || 1;
    a.x = A.x; a.y = A.y; a.z = A.z; a.yaw = Math.atan2(-dx, -dz); a.pitch = Math.max(-.7, Math.min(.6, dy / l * .7)) + .5 * near(t, DOWN, .22); a.roll = t < DOWN - .3 ? .45 * G.side : 0;
  } };
  const shade = { parts: [ball(0, 0, 0, .7, .05, 1.5, '#0c2c34'), box(0, 0, -.1, 2.6, .04, .5, '#0c2c34')], pose(t, a) { flight(R, G, t, A); a.x = R.cx(A.s) + A.u; a.z = -A.s; a.y = R.surfY(A.s) + (t < FOLLOW || t > DROP + .4 ? 9 : .07); a.yaw = a.pitch = a.roll = 0; } };
  // what the bots get out of the way of. Every other time they are looking somewhere else
  const seen = { parts: [], r: REACH, clear: 1, pose(t, a) { shade.pose(t, a); if (!G.wary) a.y += 9; } };
  return { id, s, wake: 15, every: 7, until: 10, warn: DOWN, bodies: [body, shade, seen], act(tau, before, sim, piece) {
    if (before < 0 || tau < before) { G.who = G.prey = -1; G.got = 0; G.wary = sim.rnd() < .6 ? 1 : 0; G.aim = sim.rnd() < .42 ? 2.9 * (sim.rnd() < .5 ? -1 : 1) : 0;   // it is not a very good shot
      G.s = Math.max(s - 6, Math.min(sim.leadS + 5, s + 6)); G.u = 0; G.v = 5.5; G.side = -G.side; }
    const at = t => t.rider.translation();
    if (G.prey < 0 && tau < 1) { let best = 1e9; for (const t of sim.tubers) { const q = -at(t).z; if (!t.seated || t.finished || q < s - 17 || q > s + 12) continue; const d = Math.abs(q - s + 2) + 3 * sim.rnd(); if (d < best) { best = d; G.prey = t.id; } } }
    const prey = sim.tubers.find(t => t.id === G.prey);
    // it keeps up with whoever it chose; from LOCK on it hardly turns any more, so a step aside is enough
    if (prey && tau < HOLD) {
      const p = at(prey), v = -(prey.tube?.body || prey.rider).linvel().z, ds = -p.z + .4 - G.s, k = tau < LOCK ? 1 : .05; G.v = tau < LOCK ? clamp(v, 2.5, 9) : clamp(v, G.v - .02, G.v + .02);
      G.s += clamp(ds * .12, -.34 * k, .34 * k) + G.v / 60; G.u += clamp((p.x - R.cx(-p.z) + G.aim - G.u) * .1, -.08 * k, .08 * k); G.u = clamp(G.u, -R.halfW(G.s) + 2, R.halfW(G.s) - 2);
    } else if (tau < HOLD) G.s += G.v / 60;
    if (tau >= DOWN && tau < UP && G.who < 0) {
      flight(R, G, tau, A); const x = R.cx(A.s) + A.u, z = -A.s, far = t => { const p = at(t); return Math.hypot((p.x - x) / REACH, (p.z - z) / LONG); }; let best = 1;
      for (const t of sim.tubers) { const p = at(t), d = far(t); if (d < best && t.seated && !t.finished && t.safeT <= 0 && t.bubbleT <= 0 && p.y - R.surfY(-p.z) < 2.8) { best = d; G.who = t.id; } }
      if (before < DOWN) {                                  // it comes down hard whether it gets anybody or not
        sim.water.splash(x, z, .5); sim.events.push({ t: 'splash', slam: G.who < 0 ? .85 : .3, x, y: R.surfY(-z), z });
        for (const t of sim.tubers) { const p = at(t), d = Math.hypot(p.x - x, p.z - z); if (t.id !== G.who && d > .5 && d < 5 && t.seated && !t.finished) shove(t, (p.x - x) / d * 2.6, .5, (p.z - z) / d * 1.6, 1); }
      }
      const t = sim.tubers.find(t => t.id === G.who); if (t) { G.got = 1; sim._clearGrip(t); const p = at(t); sim.events.push({ t: 'piece', id, what: 'hit', who: t.id, x: p.x, y: p.y, z: p.z }); }
    }
    const got = sim.tubers.find(t => t.id === G.who); if (!got) return;
    if (!got.seated || got.finished) { G.who = -1; return; }
    if (tau < DROP) {                                      // hanging under it, tube and all
      const c = piece.bodies[0].at, p = got.tube.body.translation(), k = 7, vx = clamp((c.x - p.x) * k, -9, 9), vy = clamp((c.y - 2.25 - p.y) * k, -7, 7), vz = clamp((c.z - p.z) * k, -15, 4);
      shove(got, vx, vy, vz, 0); const w = got.tube.body.angvel(); got.tube.body.setAngvel({ x: w.x * .8, y: w.y * .9, z: w.z * .8 }, true); got.stallT = 0;
    } else { shove(got, 0, -1.5, -G.v - 2, 0); got.safeT = Math.max(got.safeT, 1); G.who = -1; }
  } };
}

/** trees that stand in the river: metres down it, metres across */
export const STAND = [[128, 1.2], [178, -5.4]];

export default {
  look: () => import('./dinosaur-valley-look.js?v=55'),
  id: 'dinosaur-valley', ropes: [{ s: 78, u: 5.5, side: 1, c: '#5a4030', leaf: '#3f9a4a' }, { s: 160, u: 1.5, side: 1, c: '#5a4030', leaf: '#3f9a4a' }], noArch: [POOL.shut], name: 'Dinosaur Valley', short: 'Dinosaurs', place: 'Somewhere older', sign: 'DINO VALLEY', bank: '#7ac74f',
  brief: 'Channels that split and join, a herd in the hot pools, and a chute beside the lava.',
  pool: POOL, pads: POOL.pads, course, light, ground, stones: '#6d6a5e', isle: '#6f7a3e', isleMoss: 1.2, moss: .9,

  dress(R) {
    const marks = [];
    // a giant came down across the shallows: that is the rapid
    marks.push({ s: 109, side: 1, d: 1, wet: 1, parts: [limb([6, 2.4, 0], [-5.4, -.5, 1], 1.5, '#6a5140', { top: .7 }), ...[0, 1, 2, 3, 4].map(i => limb([6, 2.4, 0], [8.4, 2.4 + 2.6 * Math.cos(i * 1.25), 2.6 * Math.sin(i * 1.25)], .34, '#57412f', { top: .3 }))] });
    marks.push({ s: 100, side: -1, d: 2, parts: [limb([0, 0, 0], [3.4, .3, -6], .8, '#6a5140', { top: .6 })] });
    for (const [s, side, d] of [[186, 1, 3], [208, -1, 4], [232, 1, 6], [250, -1, 3], [270, 1, 3.4], [292, -1, 3]]) marks.push({ s, side, d, parts: steam('#eef4f0', .9 + .2 * Math.sin(s)) });
    // the volcano behind the finish, and its little sister the lava beside the chute comes from. (Compatible draws nothing past 120 m)
    const smoky = [cone(0, 30, 0, 50, 34, 50, '#6a4052'), cone(0, 3, 0, 60, 7, 60, '#3f5a34'), ...glow([ball(0, 62, 0, 6, 3, 6, '#ffb03a'), ...[[-22, 24], [-4, 31], [14, 28]].map(([x, z]) => limb([x * .2, 61, z * .2], [x * 1.55, 6, z * 1.55], 2.6, '#ff7a2a', { top: .7 }))]), ball(5, 72, 0, 11, 7, 10, '#8a5a78'), ball(18, 82, 0, 16, 9, 13, '#a87088'), ball(38, 93, 0, 20, 10, 15, '#c08a98')];
    marks.push({ s: 662, u: 26, y: -4, wet: 1, reach: 900, parts: smoky }); marks.push({ s: 352, side: 1, d: 36, y: 4, reach: 80, k: .42, yaw: -.5, parts: smoky });
    // big old trees with their feet in the river: go between them
    for (const [s, u] of STAND) marks.push({ s, u, y: -2.6, r: 1.3, parts: [cyl(0, 8, 0, 1, 8, 1, '#6b5544', { hard: 1, top: .75 }), ...[0, 1, 2, 3, 4].map(i => limb([0, 4.2, 0], [1.25 * Math.cos(i * 1.26 + .3), 1.6, 1.25 * Math.sin(i * 1.26 + .3)], .34, '#5b4637', { top: .8 })), ball(0, 16.5, 0, 5.5, 2.8, 5.5, '#3f8a3c'), ball(2.6, 14.6, 1.4, 3.2, 1.7, 3.2, '#5aa444')] });
    for (const [s, h] of [[326, 9], [352, 7], [378, 10], [406, 8]]) marks.push({ s, side: 1, d: 2, wet: 1, parts: [...glow([-1.5, -.5, .5, 1.5].flatMap((z, i) => [limb([6.4, h, z], [2, h * (.5 + .06 * i), z * 1.2], .62, i % 2 ? '#ffb53c' : '#ff8f2a', { top: 1.2 }), limb([2.1, h * (.52 + .06 * i), z * 1.2], [.3, -.1, z * 1.5], .72, i % 2 ? '#ff7a22' : '#ff5c18', { top: 1.4 })])), ...glow([ball(-.4, .02, 0, 1.7, .22, 3, '#ffa03a')]), ...steam('#d8c4bc', .7)] });
    marks.push({ s: TAIL, side: 1, d: 5, yaw: .1, parts: clubBody });
    marks.push({ s: 466, side: -1, d: 3.4, yaw: .8, parts: [sign(0, 2.2, 0, 1.9, .5, 'MIND THE TAIL', '#e8c23a', '#3a2a18'), limb([-1.2, 0, -.1], [-1.2, 2, -.1], .1, '#6a5140'), limb([1.2, 0, -.1], [1.2, 2, -.1], .1, '#6a5140')] });
    for (const [s, side] of [[452, -1], [508, -1], [550, 1]]) marks.push({ s, side, d: 5, parts: [cyl(0, .3, 0, 1.6, .35, 1.6, '#8a7048', { top: 1.15 }), ball(-.5, .9, 0, .5, .7, .5, '#f3ead0'), ball(.5, .9, .3, .5, .7, .5, '#e9d4c4'), ball(0, .9, -.6, .5, .7, .5, '#dfe8d8')] });
    return { marks, scatter: [
      { parts: treeFern(), to: 180, every: 5, d: [2, 12], k: [.8, 1.7], chance: .7, sway: 1 }, { parts: treeFern(5.4, '#6aa040'), from: 436, every: 6, d: [3, 16], k: [.8, 1.6], chance: .6, sway: 1 },
      { parts: [limb([0, -1, 0], [.4, 13, 0], 1.3, '#6b5544', { top: .5 }), ...[0, 1, 2, 3, 4].map(i => limb([0, 1.8, 0], [2.2 * Math.cos(i * 1.26), -.6, 2.2 * Math.sin(i * 1.26)], .5, '#5b4637', { top: .5 })), ball(.4, 14, 0, 5, 2.6, 5, '#3f7038'), ball(2.6, 12, 1.4, 3, 1.6, 3, '#4d8040')], to: 176, every: 11, d: [3, 20], k: [.8, 1.4], chance: .7 },
      { parts: fern(), to: 180, every: 2.2, d: [.4, 6], k: [.6, 1.3], chance: .7, low: 1, sway: 1 }, { parts: fern('#7fae48'), from: 436, every: 2.6, d: [.6, 8], k: [.6, 1.3], chance: .6, low: 1, sway: 1 },
      { parts: reeds('#8a9a4a'), to: 176, every: 3, d: [.1, 1.4], k: [.7, 1.3], chance: .6, low: 1, sway: 1 },
      { parts: glow([ball(0, .06, 0, 1, .16, 1.5, '#ff7a22')]), from: 318, to: 428, side: 1, every: 5, d: [.8, 9], k: [.7, 1.8], chance: .8 },
      { parts: [cone(0, .9, 0, .7, 1.4, .8, '#2c262c', { rz: .2 }), cone(.8, .5, .3, .5, .9, .5, '#3a3238', { rz: -.3 })], from: 312, to: 432, every: 5, d: [.8, 8], k: [.8, 2], chance: .7 },
    ] };
  },

  pieces(R) {
    // ── the herd: three long-necks wade over and back again behind the trees, a foot at a time ──
    const herd = HERDS, bodies = [];
    const place = (a, s, u, y) => { const h = heading(R, s); a.x = R.cx(s) + u * Math.cos(h); a.z = -s - u * Math.sin(h); a.yaw = h; a.pitch = a.roll = 0; a.y = R.surfY(s) + y; };
    for (const [n, H] of herd.entries()) {
      const [s, , k] = H, on = footing(R, H), mid = u => (on(1, u - 4.5) + on(1, u - 2) + on(1, u) + on(1, u + 2) + on(1, u + 4.5)) / 5;
      bodies.push({ parts: at(longNeck(COATS[n]), 0, 0, 0, 0, k), pose(t, a) { const c = clock(H, t), u = FROM + SPEED * c; place(a, s, u, 2.4 * k + mid(u) - hollow(c) + .13 * k * Math.sin(c * Math.PI * 4 * SPEED / (STRIDE * k))); a.roll = .02 * Math.sin(c * 2 * Math.PI * SPEED / (STRIDE * k)); } });
      FEET.forEach(([dx, dz], j) => bodies.push({ parts: leg(k, COATS[n]), r: .95 * k, pose(t, a) { const f = foot(H, j, t), row = dz > 0 ? 0 : 2, y = mix(on(row, f.a), on(row, f.b), f.f); place(a, s - dz * k, f.u, y + LIFT * f.up * k - hollow(clock(H, t))); } }));
    }
    // ── the tail: up, two slaps and a long look at it, then round. It waits for somebody, and goes back the other way for the next ──
    const hw = R.halfW(TAIL), hh = heading(R, TAIL), px = R.cx(TAIL) + (hw + .9) * Math.cos(hh), pz = -TAIL - (hw + .9) * Math.sin(hh), WARN = 2, W = wait(), felt = new Set();
    const tail = { parts: club, r: 0, pose(t, a) {
      const q = local(W, t), up = 1 - smooth(1.5, WARN + .35, q) + smooth(4.5, 5.2, q), g = smooth(WARN, 4.5, q), go = W.n % 2 || !W.n ? g : 1 - g;
      a.x = px; a.z = pz; a.y = R.surfY(TAIL) + .1 + 1.1 * up; a.yaw = hh + Math.PI - .85 + 1.7 * go + .09 * Math.sin(q * 9) * up * (q < WARN ? 1 : 0); a.pitch = 0; a.roll = .5 * up + .22 * Math.sin(Math.min(1, q / WARN) * Math.PI) - .01;
    } };
    // where the bots think the tail is: a stretch of the right-hand side
    const mark = { parts: [], r: 2.5, clear: 1, pose(t, a) { const h = hw - 4.4, q = local(W, t); a.x = R.cx(TAIL) + h * Math.cos(hh); a.z = -TAIL - h * Math.sin(hh); a.y = R.surfY(TAIL) + (q > WARN - .4 && q < 4.9 ? 0 : 5); a.yaw = a.pitch = a.roll = 0; } };
    // ── the last bite ──
    const bx = R.cx(BITE) - R.halfW(BITE) - 5.2, by = R.ground(bx, -BITE) - .35, B = wait(), M = {}, J = {}, red = REDS.map((parts, i) => ({ parts, pose(t, a) {
      maw(local(B, t), M); a.yaw = M.yaw; a.pitch = 0; if (!i) { a.x = bx; a.y = by; a.z = -BITE; a.roll = 0; return; }
      joint(i - 1, M, J); a.x = bx + J.x * Math.cos(M.yaw); a.z = -BITE - J.x * Math.sin(M.yaw); a.y = by + J.y; a.roll = J.a;
    } }));
    return { moving: [
      { id: 'herd', s: HERD, always: 1, until: 40, bodies, act(tau, before, sim, p) {
        if (sim.pieces.ticks % 6 === 0) for (const b of p.bodies) if (b.r) { const c = b.at; if (Math.abs(c.x - R.cx(-c.z)) < 14) sim.water.press(c.x, c.z, 2.2, 1.3, 0); }
        // a foot comes down: a ring goes out from it
        if (before >= 0) for (const H of HERDS) FEET.forEach(([, dz], j) => { const was = foot(H, j, before).n, f = foot(H, j, tau), s = H[0] - dz * H[2]; if (f.n !== was && Math.abs(f.u) < R.halfW(s) + 1) { const h = heading(R, s); sim.water.splash(R.cx(s) + f.u * Math.cos(h), -s - f.u * Math.sin(h), .42 * H[2]); } });
      } },
      { id: 'tail', s: TAIL, wait: W, wake: 26, until: 16, warn: WARN, bodies: [tail, mark], act(tau, before, sim, p) {
        if (comes(W, sim, p, tau, before, 5.2, 2.9, 7)) felt.clear();
        const q = local(W, tau), was = q - 1 / 60; if (W.t0 === Infinity) return;
        for (const b of [.35, 1.1]) if (was < b && q >= b) { const x = px - 4.4 * Math.cos(hh), z = pz + 4.4 * Math.sin(hh); sim.water.splash(x, z, .4); sim.events.push({ t: 'splash', slam: .35, x, y: R.surfY(TAIL), z }); }
        // the whole river feels it go round: past the club's end, its wave takes you across
        if (q > WARN + .3 && q < 4.6) {
          const a = p.bodies[0].at, x = a.x + 11.6 * Math.cos(a.yaw), z = a.z - 11.6 * Math.sin(a.yaw); if (sim.pieces.ticks % 14 === 0) sim.water.splash(x, z, .62);
          for (const t of sim.tubers) { if (!t.seated || t.finished || t.safeT > 0 || felt.has(t.id)) continue; const o = t.rider.translation(), dx = o.x - x, dz = o.z - z, d = Math.hypot(dx, dz) || 1; if (d < 4.4 && Math.hypot(o.x - px, o.z - pz) > 11) { felt.add(t.id); shove(t, dx / d * 1.4 - 2, .9, dz / d * 1.2, 1); sim.events.push({ t: 'splash', slam: .4, x: x + dx / 2, y: R.surfY(-z), z: z + dz / 2 }); } }
        }
      } },
      lifters(R, { id: 'geyser', at: VENTS, parts: jet, warn: 1.25, hold: .95, again: 3.2, up: 8, on: 1.6, r: 2.1, reach: 2.6, deep: -3.4, high: 1.7 }),
      comesDown(R, 'flyer', 186), comesDown(R, 'ptero', 456),
      { id: 'bite', s: BITE, wait: B, wake: 24, until: 14, bodies: red, act(tau, before, sim, p) {
        comes(B, sim, p, tau, before, 4.4, SNAP - .1, 5); const q = local(B, tau); if (B.t0 === Infinity || q < SNAP || q - 1 / 60 >= SNAP) return;
        // shut: a clap of air and a wave
        joint(3, maw(SNAP, M), J); const x = bx + (J.x + 2.6) * Math.cos(M.yaw), z = -BITE - (J.x + 2.6) * Math.sin(M.yaw); sim.water.splash(x, z, .6); sim.events.push({ t: 'splash', slam: .7, x, y: R.surfY(-z), z });
        for (const t of sim.tubers) { const o = t.rider.translation(), d = Math.hypot(o.x - x, o.z - z) || 1; if (d < 5 && t.seated && !t.finished && t.safeT <= 0) shove(t, 1.8 * (o.x - x) / d + .8, .6, -.8, 1); }
      } },
    ] };
  },
};
