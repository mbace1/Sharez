// THE NILE — wide and lazy between sandbanks, with something very old keeping up along the bank;
// then the river goes underground through a tomb, and comes out at the top of the cataracts.
import { box, ball, cyl, cone, limb, sign, at, hard, glow, smooth, near, island, walk, heading, clamp, mix } from '../parts.js?v=44';
import { partyPool, withPool } from '../pool.js?v=44';
import { lifters } from '../lifters.js?v=44';
const POOL = partyPool({ name: 'THE BOAT PARTY', wear: 'croc', s: 44, to: 102, hw: 16.5, pour: .01, pads: [[58, -9], [66.5, -7], [75, -4]], giant: 84, train: 55, treats: [[60, 8], [60, 10.4], [98, 7.5], [98, 10]], boats: [[66, 11.5, .2], [90, 11.5, -.2]] });
import { between, house, palm, people, reeds, shore, stone } from './kit.js?v=44';
import { passed } from '../pieces.js?v=44';

// The tomb: a painted corridor with a bend in it, the Hall of the Rowers (wide, high, a ledge down each side
// where they sit), and one more bend with daylight at the end of it. The look reads all of this.
export const IN = 214, OUT = 382, HALL = [264, 338], LEDGE = 4, CORRIDOR = 7.9, HIGH = 14;
const tomb = s => between(s, IN, OUT, 3), rocks = s => smooth(OUT, OUT + 16, s);
export const inHall = s => s > HALL[0] && s < HALL[1], roofOver = s => inHall(s) ? HIGH : CORRIDOR;
// ── the hippos: they stand on the bottom of the cataracts, all day, and get up when they feel like it. That is when you are over one ──
const BATHS = [[409, 0], [423, 1.5], [436, -1.5], [452, 1.5], [466, 0], [484, -1.5], [499, 1], [512, -1], [527, -1], [541, 1]];
const H1 = '#8d7288', H2 = '#b98a94', hippo = [ball(0, 0, -.5, 1.25, .95, 1.8, H1), ball(0, .35, 1.25, .8, .7, .8, H1), ball(0, .2, 1.95, .85, .55, .6, H2), ...[-1, 1].flatMap(k => [ball(k * .42, .95, 1.2, .2, .2, .16, '#ffffff'), ball(k * .42, .97, 1.33, .1, .11, .07, '#171216'), ball(k * .62, 1.02, .85, .17, .2, .1, H2), ball(k * .3, .62, 2.35, .14, .1, .1, '#5a3f50')]), box(0, 1, -.3, .5, .06, .5, '#f2c14e')];
/** where the torches are, on both walls: every 12 m along the corridors, between the rowers in the hall */
export const TORCHES = [220, 232, 244, 256, 267, 281, 295, 309, 323, 334, 340, 352, 364, 376];
const TURN = s => .24 * Math.sin(s * .019 + .4) * (1 - smooth(IN - 14, IN + 4, s)) + .5 * near(s, 242, 13) - .06 * between(s, HALL[0], HALL[1], 16) - .5 * near(s, 355, 12) + .36 * Math.sin((s - OUT) * .037) * rocks(s);

const course = withPool({
  LENGTH: 620, ...walk(TURN, 620),
  fall: [.014, .085], current: [4, 12], chop: [.05, .28], bed: 3, squeeze: 1.8, rocky: .7, bends: true,
  pour: s => .05 * tomb(s),                                             // it runs downhill in there
  width: s => 14.8 - 1.2 * between(s, 116, 192, 20) - 7.4 * smooth(IN - 22, IN - 2, s) + 2 * between(s, HALL[0] - 2, HALL[1] + 1, 7) + 5.4 * rocks(s),
  names: [[14, 'THE LAZY BIT'], [112, 'SOMEBODY IS AWAKE'], [IN - 4, 'THE TOMB'], [HALL[0] - 2, 'THE ROWERS'], [HALL[1], 'IS THAT DAYLIGHT?'], [OUT + 2, 'FIRST CATARACT'], [496, 'SECOND CATARACT']],
  RAPIDS: [[OUT + 14, 474, .95], [504, 588, 1]],
  DROPS: [[IN + 8, 2.6], [304, 1.6], [OUT + 10, 2], [440, 1.9], [490, 2.8], [546, 3.2]],
  TRAINS: [{ s: 236, uf: 0, w: 4, n: 3, L: 9, A: .8 }, { s: 312, uf: 0, w: 4, n: 4, L: 9.5, A: .95 }, { s: 350, uf: 0, w: 4, n: 3, L: 9, A: .85 }, { s: 402, uf: 0, w: 4.8, n: 3, L: 9.5, A: 1.35 }, { s: 450, uf: -.1, w: 4.8, n: 2, L: 9, A: 1.2 }, { s: 508, uf: .1, w: 4.8, n: 3, L: 9.5, A: 1.4 }, { s: 556, uf: 0, w: 5, n: 3, L: 9.5, A: 1.5 }],
  HOLES: [{ s: 432, uf: .5, w: 2.3, k: 1, z: 1.4 }, { s: 470, uf: -.5, w: 2.3, k: 1, z: 1.5 }, { s: 536, uf: -.5, w: 2.3, k: 1, z: 1.5 }, { s: 582, uf: .5, w: 2.4, k: .9, z: 1.4 }],
  BOILS: [{ s: 288, uf: 0, r: 2.8 }, { s: 482, uf: .3, r: 3.2 }],
  // sandbanks, one side and then the other: the deep channel swings between them. Then granite.
  isles: [...island(170, 188, .5, 2.2, { y: -1.4 }),
    ...[[416, .62, 2.4], [424, -.55, 2], [458, .55, 2.6, 1], [478, .3, 2], [516, -.6, 2.6, 1], [526, .55, 2.2], [568, -.5, 2.6, 1], [576, .15, 1.9]].map(([s, uf, r, hide]) => ({ s, uf, r, y: -.3 * r, hide }))],                     // hide: it is a sunk king's head, see dress
  thal: s => s < IN ? .62 * Math.sin(s * .058 - 2.2) : .3 * Math.sin(s * .05),
  bare: s => s < 44 || s > 108 && s < OUT + 12,
  side: [-3, -2.2, -1.2, -.3, .3, .6, 1.5, 2.6, 4, 4.6, 7, 11, 16, 24, 36, 56],
  land(s, d, side, bed, bump) {
    const T = tomb(s), G = rocks(s), far = Math.max(0, d - 1.5), jag = bump(s * .3, side * 5 + far * .4) - .5;
    const open = d < 1.5 ? shore(d, bed, .5) : .5 + 1.1 * smooth(0, 6, far) + 5 * smooth(12, 40, far) * bump(s * .03, side * 6) + .03 * far + 10 * smooth(IN - 34, IN - 4, s) * smooth(3, 16, far);
    const granite = d < 1.5 ? shore(d, bed, .6) : .6 + (3.2 * smooth(.2, 2, far + jag * 2) + 3 * smooth(5, 9, far + jag * 3)) * (.4 + .9 * bump(s * .09, side * 9)) + .1 * far + jag * Math.min(1, far * .5);
    if (T < .01) return mix(open, granite, G);
    const wall = d < -.3 ? -bed : inHall(s) ? -bed + (bed + 1) * smooth(-.3, .3, d) + (HIGH + .6) * smooth(LEDGE, LEDGE + .6, d) : -bed + (bed + 9.5) * smooth(-.3, .3, d);
    return mix(mix(open, granite, G), wall + (d > .3 ? .02 * d : 0), T);
  },
}, POOL);

const DAY = { own: 0, sun: '#ffe2a6', si: 4.9, dir: [14, 24, 12], h1: '#bfe0f4', h2: '#d8a460', hi: 1.2, lift: 1, env: .55, fog: '#f6dca4', fn: 60, ff: 420, w1: '#46cfc6', w2: '#126a7e', exp: 1, sky: ['#2b8fce', '#8fd2dc', '#ffe8b4'], cloud: '#fffaf0', puff: .4, rain: 0, shaft: .3 };
const DARK = { own: 1, sun: '#ffc07a', si: 2.1, dir: [5, 20, 14], h1: '#7a82d8', h2: '#c8703a', hi: 1.3, lift: 1.1, env: .3, fog: '#2a1a3a', fn: 16, ff: 120, w1: '#30e0d4', w2: '#067c94', exp: 1.12, sky: ['#120e1c', '#1a1424', '#2a1e30'], cloud: '#1a1424', puff: 0, rain: 0, shaft: 0 };
// out of the dark: for a second or two there is too much of it
const BLAZE = { own: 0, sun: '#fff0c8', si: 6.6, dir: [16, 18, -8], h1: '#fff4dc', h2: '#ffc888', hi: 1.35, lift: 1.05, env: .6, fog: '#ffd79a', fn: 36, ff: 260, w1: '#3cc2b6', w2: '#0e5a6a', exp: 1.18, sky: ['#ffe9b8', '#fff3d2', '#fffbe8'], cloud: '#ffffff', puff: .4, rain: 0, shaft: .6 };
const LOW = { own: 0, sun: '#ffb45e', si: 5, dir: [18, 15, 6], h1: '#b4c2ea', h2: '#d08850', hi: 1.3, lift: 1.05, env: .5, fog: '#ffc08a', fn: 46, ff: 300, w1: '#48cfc4', w2: '#0f5f7a', exp: 1.02, sky: ['#3f62b4', '#e59a92', '#ffd487'], cloud: '#ffdcb0', puff: .6, rain: 0, shaft: .8 };
const light = [[20, DAY], [IN - 14, DAY], [IN + 14, DARK], [OUT - 20, DARK], [OUT - 7, BLAZE], [OUT - 1, BLAZE], [OUT + 14, LOW], [680, LOW]];

function ground(s, d, h) {
  if (tomb(s) > .5) return d < 0 ? '#4a3c34' : h > 8.6 && !inHall(s) ? '#d8b070' : (Math.floor(s / 3) + Math.floor(h / 2.2)) % 2 ? '#b98c56' : '#a87c4a';
  if (s > OUT - 4) return d < -.6 ? '#4a4540' : h < 1.2 ? '#6a5a50' : h > 4 ? '#c08a64' : '#a06a54';
  if (d < -.6) return '#8a7a50';
  return d < 1.4 ? '#a58a54' : d < 8 ? '#8fa84a' : '#e6c078';                 // green as far as the water reaches, and then sand
}

const SAND = '#dcb273', DARKSAND = '#c0935a', BLUE = '#2f63b8', GOLD = '#f2c14e';
// it walks down the bank and looks back at you
const sphinx = [box(0, 4.6, 0, 2.7, 2.3, 5.6, SAND), ball(0, 4.4, 4.6, 3, 2.9, 2.6, SAND), box(-1.6, 1.3, -4.4, .9, 1.7, .9, DARKSAND), box(-1.6, 1.3, 4.6, 1, 1.7, 1.1, DARKSAND), box(1.6, 1.3, 4.6, 1, 1.7, 1.1, DARKSAND), limb([0, 5, 7], [-1.4, 7.6, 10], .4, DARKSAND, { top: .7 }),
  ...at([box(0, 0, 0, 1.5, 1.7, 1.3, SAND), box(0, 1.5, -.1, 1.9, .5, 1.5, '#b8482e'), ...[-1, 1].flatMap(k => [0, 1, 2, 3].map(i => box(k * (1.75 + .12 * i), .9 - i * .85, -.1, .5, .4, 1.3 - .1 * i, i % 2 ? GOLD : '#b8482e'))), box(-.62, .35, 1.34, .34, .2, .05, '#fff8e6'), box(.62, .35, 1.34, .34, .2, .05, '#fff8e6'), box(-.55, .33, 1.4, .13, .17, .03, '#1c1c20'), box(.69, .33, 1.4, .13, .17, .03, '#1c1c20'), box(-.62, .72, 1.36, .44, .09, .05, BLUE), box(.62, .72, 1.36, .44, .09, .05, BLUE), box(0, -.75, 1.33, .6, .1, .05, '#8a5a34'), box(0, -.1, 1.35, .2, .35, .12, DARKSAND), box(0, -2, 1, .3, .6, .25, BLUE), box(0, 2.2, 1.2, .16, .6, .16, GOLD)], 0, 8.9, -4.6, .5, 1.15)];
const arm = [box(6, .1, 0, 6.6, .95, 1.15, SAND, { hard: 1 }), ball(12.7, 0, 0, 1.9, 1.15, 1.9, SAND, { hard: 1 }), ...[-1, 0, 1].map(z => box(14.2, -.15, z * 1.05, .55, .55, .42, DARKSAND)), box(3.2, .16, 0, .5, 1.05, 1.25, GOLD), box(4.6, .16, 0, .4, 1.05, 1.25, BLUE)];
/** the Sphinx's day: it wakes, walks to the next place in AT, lifts a paw, puts it in the water, takes it out, and again.
 *  Seconds into a lap: WALK it has got there, UP the paw is over the river, DOWN it lands, LIFT it comes out. It keeps ahead of you */
export const SPHINX = { AT: [112, 136, 167, 194], LAP: 8.4, STOPS: 3, WALK: 3.8, UP: 4.7, DOWN: 6, LIFT: 7.2, WAKES: 2.4,
  reach(c) { return smooth(this.WALK - .5, this.UP - .1, c) - smooth(this.LIFT + .35, this.LAP, c); },
  /** 0 to 1: how far it leans out over the river to do it */
  lean(c) { return smooth(this.WALK - .9, this.UP, c) * (1 - smooth(this.LIFT + .2, this.LAP, c)); },
  /** which lap, seconds into it, and where along the river it is */
  day(tau) { const t = tau - this.WAKES, n = clamp(Math.floor(t / this.LAP), 0, this.STOPS), on = n < this.STOPS, c = on ? Math.max(0, t - n * this.LAP) : 0, go = on ? smooth(0, this.WALK, c) : 0;
    return { t, n, c, go, s: on ? mix(this.AT[n], this.AT[n + 1], go) : this.AT[n], walks: t > 0 && on && c < this.WALK }; } };
/** The rowers: five of the ten in the hall are awake. Their eyes light, the oar goes back, down it comes across half the
 *  river, they pull, and up it goes. One side and then the other, all the way down. at(tau, run, i): seconds into its own stroke */
export const ROWERS = { s: [274, 288, 302, 316, 330], side: [-1, 1, -1, 1, -1], every: 6.4, warn: 1.5, down: 2.4, out: 3.5, up: 4.7, back: 1.3, high: 3.5,
  at(tau, run, i) { const o = i * 1.15; return !run && tau < o ? 0 : (tau - o + 2 * this.every) % this.every; },
  roll(c) { return 1.28 + .16 * smooth(0, 1.1, c) * (1 - smooth(1.4, 1.6, c)) - 1.62 * (c < 3 ? smooth(this.warn, this.down, c) ** 1.4 : 1 - smooth(this.out, this.up, c)); },
  pull(c) { return .4 * smooth(this.down, this.out, c) * (1 - smooth(this.out, this.up, c)); } };
const oar = [box(4, 0, 0, 4.2, .15, .15, '#a9713c', { hard: 1 }), ball(8.9, 0, 0, 1.7, .3, 1.05, GOLD, { hard: 1 }), box(.2, 0, 0, .5, .4, .4, BLUE)];
// a coffin that floats, and whose it is
const coffin = [box(0, .05, 0, .95, .4, 1.9, GOLD), box(0, .46, .3, .8, .06, 1.4, BLUE), ball(0, .95, .2, .5, .6, .42, '#efe4c8'), ball(0, 1.75, .2, .46, .5, .44, '#efe4c8'), box(0, 1.8, .62, .34, .1, .05, '#1c1c20'), cyl(.75, 1.4, .3, .2, .32, .2, '#d8402e')];
const boat = [box(0, .1, 0, 1.25, .35, 2.9, '#9a6a3c'), box(0, .3, -3.2, .8, .3, .7, '#9a6a3c', { rx: .4 }), box(0, .3, 3.2, .8, .3, .7, '#9a6a3c', { rx: -.4 }), limb([0, .3, -.6], [0, 6.6, -.6], .11, '#6a4a30'), box(.1, 3.7, -.5, 1.7, 2.3, .05, '#fdf2dc', { ry: .35, rz: .18 }), ...at(people(2, 4, ['#f4f0e6', '#3f7fc1']), 0, .4, 1.5)];

export default {
  id: 'the-nile', ropes: [{ s: 80, u: 6, side: 1, tree: 'shaduf', c: '#8a5f38', leaf: '#c9955c' }], noArch: [POOL.shut], name: 'The Nile', short: 'The Nile', place: 'Aswan, Egypt', sign: 'THE NILE', bank: '#f2c14e',
  brief: 'Lazy water, one dark tomb, two cataracts. Something on the bank likes moving toys.',
  look: () => import('./the-nile-look.js?v=44'),          // LOOKS.md
  pool: POOL, pads: POOL.pads, course, light, ground, stones: '#8a6a5a', isle: '#dfbd7c', isleMoss: 0, moss: 1.6,

  dress(R) {
    const marks = [];
    for (const [s, side, d, k] of [[152, -1, 50, .98], [198, -1, 84, .72], [92, -1, 66, .5], [172, 1, 72, .76]]) marks.push({ s, side, d, k, y: -4, yaw: .1, reach: 60, parts: [cone(0, 22, 0, 34, 24, 34, '#e3bd7c', { four: 1 }), cone(0, 42.5, 0, 5, 3.6, 5, '#fff2d0', { four: 1 })] });
    // the way in: two towers, somebody sitting on each side, and a drop just inside
    const hw = R.halfW(IN), tower = k => [box(k * (hw + 5.4), 7, 0, 5.2, 8, 2.6, '#d2a868', { rz: k * -.05 }), box(k * (hw + 5.4), 15.2, 0, 5.4, .5, 3, GOLD), box(k * (hw + 5.4), 8, 2.7, 1.1, 3, .12, BLUE), box(k * (hw + 5.4), 12.4, 2.7, 3.4, .5, .12, '#b8482e'),
      box(k * (hw + 3.6), 2.4, 4.4, 1.5, 1.4, 1.5, DARKSAND), box(k * (hw + 3.6), 5, 4.2, 1.1, 1.6, .9, SAND), box(k * (hw + 3.6), 7.5, 4.3, .75, .8, .7, SAND), box(k * (hw + 3.6), 7.9, 4.2, 1.05, .8, .6, BLUE)];
    marks.push({ s: IN, u: 0, parts: [...tower(-1), ...tower(1), box(0, 10, 0, hw + 1.4, 1.7, 2.4, '#dcb273'), ball(0, 10.2, 2.4, 1.3, 1.1, .3, GOLD), box(-3.2, 10.3, 2.45, 2.2, .3, .1, GOLD, { rz: -.12 }), box(3.2, 10.3, 2.45, 2.2, .3, .1, GOLD, { rz: .12 })] });
    // the roof, a slab at a time, with a painted beam and two lamps under every other one; higher in the hall
    for (let s = IN + 4, i = 0; s < OUT + 2; s += 7, i++) {
      const H = roofOver(s), hall = inHall(s), w = R.halfW(s) + (hall ? LEDGE + 1 : 3), k = hall ? LEDGE + 2 : 2.9;
      marks.push({ s, u: 0, parts: [box(0, H + 1.9, 0, w, 1.9, 4.3, i % 2 ? '#27448c' : '#2f519c'), ...(i % 2 ? [] : [box(0, H - .2, 0, w, .3, .5, BLUE), box(0, H - .54, 0, w, .08, .55, GOLD), ...[-1, 1].flatMap(j => [cyl(j * (w - k), H / 2 - .5, 0, .75, H / 2, .75, '#c9995c'), ...glow([cone(j * (w - k - 1), 4.2, .5, .24, .55, .24, '#ffb43c'), ball(j * (w - k - 1), 3.8, .5, .22, .25, .22, '#fff0a8')])])]),
        ...(!hall && i % 2 ? [-1, 1].flatMap(j => [box(j * (w - 2.9), 3.2, 0, .3, 1.6, 2.4, '#e2b96f'), box(j * (w - 3.15), 3.6, -.9, .1, .9, .3, BLUE), box(j * (w - 3.15), 3.2, 0, .1, .5, .5, '#b8482e'), box(j * (w - 3.15), 3.8, 1, .1, .7, .25, '#2f7a5a')]) : [])] });
    }
    // who sits in the hall: five a side, and every other one is awake
    for (const s of ROWERS.s) for (const side of [-1, 1]) marks.push({ s, side, d: 2.4, y: 0, parts: [box(0, 1.1, 0, 1.5, 1.1, 1.5, '#8a6a48'), box(0, 3.4, -.2, 1.2, 1.5, 1, SAND), box(0, 5.9, 0, 1, 1.1, 1, SAND), box(0, 6.4, -.2, 1.4, .9, .9, BLUE), ...glow([box(-.4, 6.1, 1.02, .22, .14, .05, '#ffe27a'), box(.4, 6.1, 1.02, .22, .14, .05, '#ffe27a')])] });
    marks.push({ s: HALL[1] + 1, u: 0, parts: [box(0, 11.6, 0, 14, 3.6, 1, '#a87c4a'), box(0, 11, 1.4, 2.6, 2.6, 1, SAND), box(0, 12.2, 1.2, 3.4, 2.2, .8, BLUE)] });
    marks.push({ s: OUT + 3, u: 0, parts: [box(0, 10.4, 0, 16, 2.4, 1.6, '#b07a58'), box(-13, 6, 0, 4.6, 8, 2, '#a06a54'), box(13, 6, 0, 4.6, 8, 2, '#a06a54')] });
    for (const [s, side, d] of [[34, 1, 6], [40, 1, 13], [66, -1, 8], [98, 1, 9], [104, 1, 15]]) marks.push({ s, side, d, yaw: -side * .5, parts: [box(0, 1.5, 0, 2.2, 1.6, 2, '#c99a62'), box(0, 3.2, 0, 2.35, .2, 2.15, '#b98a54'), box(0, .9, 2.02, .5, .9, .05, '#5a3a28'), box(1.2, 2, 2.02, .3, .3, .05, '#3f7fc1')] });
    marks.push({ s: 26, side: -1, d: 3, yaw: .7, parts: people(5, 3, ['#f4f0e6', '#3f7fc1', '#e2a24c']) });
    for (const [s, side] of [[430, -1], [520, 1], [606, -1]]) marks.push({ s, side, d: 9, parts: [box(0, 1.5, 0, 1.6, 1.8, 1.6, '#c98a64'), box(0, 7, 0, .9, 4.4, .9, '#d69a70'), cone(0, 12, 0, .95, .8, .95, GOLD, { four: 1 })] });
    // three kings up to their chins in it. The stone a tube hits is the ball inside (isles above)
    for (const [s, uf, r] of [[458, .55, 2.6], [516, -.6, 2.6], [568, -.5, 2.6]]) marks.push({ s, u: uf * R.halfW(s), y: -.3 * r, king: 1, parts: [ball(0, 0, 0, r, r, r, '#d69a70'), ball(0, 1.85, -.2, 1.8, 1.8, 1.7, BLUE, { hard: 1 }), box(0, r * .5, r * .82, r * .5, .16, .1, '#3a2a2a')] });
    return { marks, scatter: [
      { parts: palm(5), to: 98, every: 5, d: [2, 11], k: [.8, 1.5], chance: .75, sway: 1 }, { parts: palm(6, '#7aa040'), from: OUT + 24, every: 13, d: [3, 9], k: [.8, 1.3], chance: .5, sway: 1 },
      { parts: reeds('#7f9a4a'), to: IN - 16, every: 2.2, d: [.1, 1.8], k: [.8, 1.6], chance: .7, low: 1, sway: 1 },
      { parts: [ball(0, .6, 0, 1.7, 1.3, 1.5, '#a5705a'), ball(1.5, .3, .5, 1.1, .9, 1, '#93604e')], from: OUT + 12, every: 4.5, d: [1.4, 12], k: [.6, 1.7], chance: .75 },
      { parts: stone('#d8b682'), to: IN - 20, every: 8, d: [9, 30], k: [.6, 1.6], chance: .6, low: 1 },
      { parts: palm(5), from: 98, to: IN - 16, every: 5, side: 1, d: [2, 11], k: [.8, 1.5], chance: .75, sway: 1 },           // the other bank is where it walks
    ] };
  },

  pieces(R) {
    // ── the Sphinx: walks on a way, stops, lifts a paw, and pats the water ──
    const { LAP, STOPS, WALK, UP, DOWN, LIFT, WAKES } = SPHINX, reach = c => SPHINX.reach(c);
    const where = t => { const q = SPHINX.day(t); return [q.s, q.c]; };
    const spot = (a, s, d) => { const h = heading(R, s), u = -(R.halfW(s) + d); a.x = R.cx(s) + u * Math.cos(h); a.z = -s - u * Math.sin(h); a.y = R.surfY(s); a.yaw = h; a.pitch = a.roll = 0; };
    const paw = c => 1 - smooth(DOWN - 1.15, DOWN, c) + smooth(LIFT, LIFT + .8, c), raise = c => smooth(WALK, UP, c) * (1 - smooth(DOWN - 1.15, DOWN, c)) + .5 * smooth(LIFT, LIFT + .5, c) * (1 - smooth(LIFT + .5, LAP, c));
    const body = { parts: sphinx, pose(t, a) { const [s, c] = where(t), l = SPHINX.lean(c); spot(a, s, 3.6 - 2.3 * l); a.yaw -= .6 * l; a.y += .5 - 2.9 * (1 - smooth(.7, WAKES, t)) + .16 * Math.abs(Math.sin(t * 3)) * (c < WALK && t > WAKES ? 1 : 0); a.roll = -.05 * raise(c) - .13 * l + .02 * Math.sin(t * 3); } };
    // out over the river first, high enough to float under; then down, not fast; then up and home again
    const limbo = { parts: arm, pose(t, a) { const [s, c] = where(t); spot(a, s - .1, 1.4 + 13 * (1 - reach(c))); a.z -= 4.2; a.y += 3.2 * paw(c) + .15; a.roll = .1 * raise(c); } };
    const keep = { parts: [], r: 7.6, clear: 1, pose(t, a) { const [s, c] = where(t); spot(a, s, -6.4); a.z -= 4.2; a.y += c > UP + .2 && c < LIFT + .4 ? 0 : 6; } };
    const afloat = [[150, 6, .2, 'jars']].map(([s, u, yaw, sells]) => ({ s, u, yaw, sells, folk: 1, hx: 1.3, hy: .45, hz: 3.3, m: 70, parts: boat, hold: .5, drift: .7, to: s + 20 }));
    afloat.push({ s: 250, u: -3.6, yaw: .5, sells: 'coffin', hx: .95, hy: .45, hz: 1.9, m: 45, parts: coffin, hold: .5, drift: .8, to: 262 });
    // ── the rowers ──
    const oars = ROWERS.s.map((s, i) => { const k = ROWERS.side[i], h = heading(R, s); return { parts: oar, i, pose(tau, a, run = 0) { const c = ROWERS.at(tau, run, i), u = k * (R.halfW(s) + ROWERS.back);
      a.x = R.cx(s) + u * Math.cos(h); a.z = -s - u * Math.sin(h); a.y = R.surfY(s) + ROWERS.high; a.yaw = k < 0 ? h + ROWERS.pull(c) : h + Math.PI - ROWERS.pull(c); a.pitch = 0; a.roll = ROWERS.roll(c); } }; });
    // how wide a berth: a spot in the water under the blade, there from the moment it starts to fall
    const under = ROWERS.s.map((s, i) => ({ parts: [], r: 3.2, clear: 1, pose(tau, a, run = 0) { const c = ROWERS.at(tau, run, i); spot(a, s, 0); const h = heading(R, s), u = ROWERS.side[i] * 2.6; a.x = R.cx(s) + u * Math.cos(h); a.z = -s - u * Math.sin(h); a.y += c > ROWERS.warn - .4 && c < ROWERS.up - .4 ? 0 : 6; } }));
    const rowers = { id: 'colossus', s: 302, wake: 62, every: ROWERS.every, until: 36, warn: ROWERS.warn, bodies: [...oars, ...under],
      act(tau, before, sim, p) { for (let i = 0; i < 5; i++) { const c = ROWERS.at(tau, p.run, i), b = before < 0 ? c : ROWERS.at(before, p.run, i); if (b < c && passed(b, c, ROWERS.down - .1)) { const s = ROWERS.s[i], x = R.cx(s) + ROWERS.side[i] * 1.6; sim.water.splash(x, -s, 1.5); sim.events.push({ t: 'splash', x, y: R.surfY(s), z: -s, big: 1 }); } } } };
    return { afloat, moving: [lifters(R, { id: 'hippo', at: BATHS, parts: hippo, warn: 1.35, hold: .8, again: 3.4, up: 7.4, on: 1.8, r: 2.1, reach: 4, deep: -2.6, high: .35 }), { id: 'sphinx', s: 150, wake: 82, until: 60, warn: UP, bodies: [body, limbo, keep],
      act(tau, before, sim, p) { tau -= WAKES; before -= WAKES; const n = Math.max(0, Math.floor(tau / LAP)); if (n < STOPS && passed(before - n * LAP, tau - n * LAP, DOWN - .1)) { const k = p.bodies[2].at; sim.water.splash(k.x + 6, k.z, 1.9); sim.water.splash(k.x, k.z, 1.4); sim.events.push({ t: 'boom', why: 'balloon', x: k.x + 6, y: k.y, z: k.z, r: 3 }); } } }, rowers] };
  },
};
