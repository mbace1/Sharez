// KALJA KELLUNTA — a midsummer float on the Vantaa. The easy one: wide, warm and full of people.
// Golden evening, then a reach of sauna mist, then the sun burns through and a rally car goes over your head; and at the
// mill dam a village and a flock of birds are at war across the river, and most of what they throw lands in it.
//
// Where everything stands is in kalja-kellunta-places.js, which the drawing (kalja-kellunta-look.js) reads too.
// The part lists here are what is SOLID, and what a phone without the big drawing shows.
import { box, ball, cyl, cone, limb, sign, at, hard, glow, smooth, near, walk, clamp, mix } from '../parts.js?v=25';
import { partyPool, withPool } from '../pool.js?v=25';
const POOL = partyPool({ name: 'LAVATANSSIT', wear: 'pike', s: 226, to: 280, hw: 15, pour: .02, pads: [[238, -8.5], [246.5, -6.5], [255, -4]], giant: 263.5, train: 235, treats: [[240, 7.5], [240, 9.9], [274, 7], [274, 9.4]], boats: [[250, 10.5, .2], [268, 10.5, -.2]] });
import { spruce, birch, bush, reeds, house, people } from './kit.js?v=25';
import { passed } from '../pieces.js?v=25';
import { RAFTS, FLOATS, JETTIES, jettyFrame, plunge, RUN, RUNV, RUNFLY, MOOSE, moose, RALLY, rallyLine, carPath, DAM, GAP, SIEGE, WALL, battle, stoneAt, pailAt, logAt, inRiver, on, HAY, PLOTS, CARS, WALKERS } from './kalja-kellunta-places.js?v=25';

const PI = Math.PI, DEG = PI / 180, hide = list => list.map(p => ({ ...p, hide: 1 }));
const BEND = s => .34 * Math.tanh(1.8 * Math.sin(s * .0235 + .25)) + .07 * Math.sin(s * .011 + 1);      // bends that are held, with straights between
const TURN = s => mix(mix(mix(BEND(s), BEND(s + 118), smooth(112, 145, s)), BEND(s - 113), smooth(232, 272, s)), BEND(s), smooth(328, 372, s));      // the sauna reach is one long lazy bend, the stage crosses on another
const RED = '#a23b2c', TIMBER = '#8a6a48', PLANK = '#b0885c', BRIDGE = 482;

const course = withPool({
  LENGTH: 560, ...walk(TURN, 560),
  fall: [.008, .075], current: [3.9, 11.4], chop: [.1, .26], bed: 3, squeeze: 3.2, rocky: .5, bends: true,
  width: s => 12.6 + 1.3 * Math.sin(s * .031 + 1) - 3 * near(s, 405, 15),
  names: [[14, 'KALJA KELLUNTA'], [142, 'SAUNARANTA'], [282, 'ERIKOISKOE'], [366, 'MYLLYKOSKI'], [462, 'VANHA SILTA']],
  RAPIDS: [[96, 128, .6], [281, 327, .8], [386, 430, .95], [470, 505, .7]],
  DROPS: [[295, 1.5], [396, 4.6], [486, 1.4]],
  TRAINS: [{ s: 100, uf: 0, w: 5, n: 3, L: 8.5, A: .9 }, { s: 303, uf: .05, w: 5, n: 3, L: 8.5, A: 1 }, { s: 404, uf: 0, w: 5.4, n: 3, L: 9, A: 1.25 }, { s: 490, uf: 0, w: 5, n: 2, L: 8.5, A: .9 }],
  HOLES: [{ s: 116, uf: -.4, w: 2.4, k: .9, z: 1.3 }, { s: 319, uf: .45, w: 2.4, k: .8, z: 1.2 }, { s: 420, uf: -.45, w: 2.4, k: .9, z: 1.3 }],
  BOILS: [{ s: 305, uf: -.35, r: 3.2 }, { s: 408, uf: .35, r: 3.4 }],
  side: [-3, -2.2, -1.2, -.3, .6, 1.5, 2.6, 4.2, 6.5, 9.5, 13, 18, 26, 38, 54],
  bare: s => s < 70 || s > 148 && s < 230 || s > 374 && s < 426,
  // low meadow banks, a hill a long way back
  land(s, d, side, bed, bump) {
    if (d < -3.4) return -bed;
    if (d < 1.5) return -bed + (bed + .55) * smooth(-3.4, 1.5, d);
    const far = d - 1.5;
    return .55 + .9 * smooth(0, 5, far) + 2.2 * smooth(8, 34, far) * (.5 + bump(s * .03, side * 7.7)) + (bump(s * .33, far * .3 + side * 5) - .5) * Math.min(.7, far * .25);
  },
}, POOL);

// One midsummer night, eleven to one. The sun never changes sides: the mist only turns it down. `disc` is where the sun itself hangs.
const GOLD = {
  sun: '#ffb765', si: 5.2, dir: [15, 13, -19], disc: [11, 3.1, -26], ball: 1, h1: '#a9c2ec', h2: '#b08a4e', hi: 1.3, lift: 1.05, env: .55, fog: '#f0bd8a', fn: 42, ff: 210, w1: '#46c6b2', w2: '#10566a', exp: 1,
  sky: ['#4f86c6', '#d9b3b4', '#ffd48a'], cloud: '#ffcfa6', puff: .74, rain: 0, shaft: .55 };
const MIST = {
  sun: '#e9eef8', si: 2.6, dir: [14, 20, -15], disc: [11, 3.6, -26], ball: 0, h1: '#c3d4ea', h2: '#7f8a90', hi: 1.55, lift: 1.05, env: .7, fog: '#c3d2df', fn: 19, ff: 108, w1: '#7fbcc2', w2: '#1d4a5e', exp: 1,
  sky: ['#8ba7c8', '#bccfe0', '#f0e4da'], cloud: '#eef3f8', puff: .7, rain: 0, shaft: 0 };
const BURN = { ...GOLD, sun: '#ffc074', si: 5.5, fog: '#f7cf9c', fn: 26, ff: 150, shaft: 1, hi: 1.35 };      // the moment it breaks through: light in the last of the mist
const light = [[126, GOLD], [168, MIST], [212, MIST], [262, BURN], [300, GOLD], [620, GOLD]];

function ground(s, d) {
  if (d < -.6) return '#5a5b48';
  if (d < 1.6) return '#8c7a55';
  if (d > 14 && d < 30 && (s / 46 | 0) % 2) return '#d9b757';                                           // a field of rye
  return d < 5 ? '#8fae4a' : d < 14 ? '#7a9f43' : '#5d8a45';
}

// ── what is afloat, as few boxes as will do ────────────────────────────────
const deck = (L, H, c = TIMBER) => [box(0, .16, 0, L, .12, H, PLANK), box(0, -.02, H * .62, L * .96, .16, .24, c), box(0, -.02, -H * .62, L * .96, .16, .24, c)];
const SIMPLE = {
  raftSauna: o => [...deck(2.9, 1.8, '#3d7fc4'), box(-.9, 1.35, 0, 1.45, 1.1, 1.2, o?.col || RED), box(-.9, 2.55, 0, 1.75, .1, 1.5, '#3a3a40'), cyl(-1.5, 3.05, -.5, .14, .5, .14, '#2f2f33'), box(-.9, 1.0, 1.22, .38, .75, .05, '#f0e6cf'), ...at(people(2, 5, ['#e8b893', '#f4f0e6']), 1.7, .25, .2)],
  raftTub: () => [cyl(0, .4, 0, 1.15, .5, 1.15, '#b5713c'), cyl(0, .86, 0, 1.0, .06, 1.0, '#7fd0d8'), ...at(people(2, 3), 0, .1, 0)],
  raftPallet: () => [...deck(2.1, 1.4, '#6f5a42'), box(-1, .75, 0, .45, .45, .9, '#7d3f8c'), ...at(people(2, 7), .4, .25, 0)],
  floatBun: () => [cyl(0, .2, 0, 1.6, .3, 1.6, '#c97a34'), cyl(0, .54, 0, 1.0, .06, 1.0, '#8a4a1e'), ...at(people(1, 2), 0, .4, 0)],
  raftGrill: () => [...deck(2, 1.5, '#e8e2d2'), cyl(.9, .7, .2, .42, .3, .42, '#2a2a2e'), ...glow([cyl(.9, 1.0, .2, .36, .03, .36, '#ff8a3c')]), ...at(people(2, 9), -.6, .25, 0)],
  floatSausage: () => [cyl(0, .22, 0, 1.5, .3, 1.5, '#b5482c'), box(0, .54, 0, 1.3, .03, .12, '#f2c030'), ...at(people(1, 4), 0, .4, 0)],
  rowboat: () => [box(0, .16, 0, 1.9, .28, .62, '#7a4a2a'), box(0, .46, 0, 1.7, .04, .5, '#c79a63'), ...at(people(1, 6), -.3, .4, 0)],
  floatPike: () => [ball(0, .3, 0, 2.2, .5, .7, '#5f8f3a'), cone(-2.2, .3, 0, .5, .5, .5, '#4a7330', { rz: PI / 2 }), ...at(people(1, 8), 0, .5, 0)],
  raftPool: () => [cyl(0, .2, 0, 1.5, .3, 1.5, '#3f9fd8'), cyl(0, .46, 0, 1.3, .06, 1.3, '#9fe4ee'), ...at(people(2, 1), 0, .2, 0)],
  floatSwan: () => [ball(0, .35, 0, 1.4, .55, 1.2, '#fbf7f0'), limb([1, .5, 0], [1.3, 1.9, 0], .2, '#fbf7f0'), ball(1.4, 2.0, 0, .35, .28, .26, '#fbf7f0'), cone(1.85, 1.95, 0, .12, .22, .12, '#f0902c', { rz: -PI / 2 })],
};

// ── the two sides at the dam: elves, their stove and its ladle, and long-necked birds ──
const hutLite = (w, h, d, c, turn) => at([box(0, h, 0, w, h, d, c), box(0, h * .8, d, .4, h * .78, .06, '#7a2f22'), box(0, h * 2 + .14, 0, w + .3, .16, d + .3, '#6f963a')], 0, 0, 0, turn);
const elfLite = hat => [cyl(0, .45, 0, .46, .45, .42, '#f7f0e2'), cyl(0, .5, 0, .48, .09, .45, '#2f6fb0'), ball(0, 1, .04, .4, .36, .37, '#f3a27e'), cone(0, 1.75, 0, .5, .66, .5, hat), ball(0, 1.02, .42, .17, .15, .17, '#f07a62')];
const STOVE = [cyl(-.4, .3, .06, .2, .3, .24, '#f7efe0'), cyl(.4, .3, .06, .2, .3, .24, '#f7efe0'), cyl(0, 1.5, 0, .82, .82, .82, '#343a43'), cyl(0, 2.36, 0, .72, .1, .72, '#8f8a92'), ...glow([box(0, 1.2, .76, .5, .26, .1, '#ff8a2e')]), ...[-1, 1].flatMap(k => [ball(k * .33, 1.86, .76, .2, .16, .1, '#fff4dc'), limb([k * .76, 1.94, 0], [k * 1.1, 2.8, .08], .15, '#343a43'), ball(k * 1.04, 2.95, .1, .22, .25, .24, '#c7412f')]), cyl(.9, 3.2, -.76, .15, .95, .15, '#343a43')];
const LADLE = [...[-1, 1].flatMap(k => [limb([k * .62, 0, .55], [k * .24, 1.06, 0], .1, '#b07a46'), limb([k * .62, 0, -.65], [k * .24, 1.06, 0], .1, '#b07a46')]), limb([0, .7, .8], [0, 1.6, -1.1], .09, '#d9a060'), cyl(0, 1.75, -1.3, .42, .2, .42, '#b87c40')];
const birdLite = (body, neck, head, bill, leg, L, n) => [...[-.15, .15].map(x => limb([x, 0, 0], [x, L + .2, 0], .05, leg)), ball(0, L + .4, 0, .42, .4, .66, body), limb([0, L + .5, .42], [0, L + .55 + n, .58], .11, neck), ball(0, L + .62 + n, .62, .22, .2, .26, head), cone(0, L + .56 + n, 1.04, .09, .3, .09, bill, { rx: PI / 2 })];

// ── the car, the big stone, the bucket, the logs ───────────────────────────
const car = at([box(0, .72, 0, .86, .3, 2.06, '#f4f2ec'), box(0, 1.24, .15, .7, .34, 1.0, '#24314f'), box(0, 1.58, .15, .66, .05, .92, '#1f8f8c'), box(0, .78, 0, .88, .1, 2.08, '#ef6a2a'), box(0, 1.32, -1.95, .8, .05, .2, '#ef6a2a'),
  ...[[-1, 1.24], [1, 1.24], [-1, -1.28], [1, -1.28]].map(([x, z]) => cyl(x * .85, .16, z, .37, .14, .37, '#1d1d20', { rz: PI / 2 })), ...glow([box(-.54, .78, 2.08, .16, .12, .03, '#fff6c8'), box(.54, .78, 2.08, .16, .12, .03, '#fff6c8')])], 0, 0, 0, 0, 1.6);
const carBody = [...car, ...hide(hard([box(0, 1.35, 0, 1.4, .95, 3.2, '#fff')]))];
const LOGR = .38, LOGL = 1.06, stake = hard([cyl(0, 0, 0, LOGR, LOGL, LOGR, '#c8803a')]);
const elk = [box(0, 1.98, 0, .5, .55, 1.15, '#6a4a36'), box(0, 2.45, .75, .36, .42, .5, '#4a3226'), limb([0, 2.4, .9], [0, 2.9, 1.7], .3, '#6a4a36'), box(0, 2.75, 2.1, .2, .22, .5, '#7d5a42'), ...[-1, 1].flatMap(k => [box(k * .85, 3.35, 1.6, .5, .05, .3, '#d8c09a', { rz: k * .4 }), ...[.75, -.88].map(z => cyl(k * .34, .8, z, .12, .85, .12, '#b8a48c'))]),
  ...hide(hard([box(0, 1.5, 0, .62, 1.6, 1.3, '#fff')]))];
const splashDisc = c => [cyl(0, .02, 0, 1, .02, 1, c)];

export default {
  id: 'kalja-kellunta', ropes: [{ s: 238, u: 5.5, side: 1, c: '#e9e4d6', leaf: '#8fb53c' }, { s: 88, u: -2.6, side: -1, c: '#e9e4d6', leaf: '#8fb53c' }], noArch: [POOL.shut], name: 'Kalja Kellunta', short: 'Kellunta', place: 'Vantaanjoki, Finland', sign: 'TERVETULOA', bank: '#ffd23c',
  brief: 'A midsummer float on the Vantaa. Wide and warm, and a rally goes over your head.',
  pool: POOL, pads: POOL.pads, course, light, ground, stones: '#a39a92', look: () => import('./kalja-kellunta-look.js?v=25'),

  dress(R) {
    const marks = [], bank = (s, side, d, turn, parts, o) => marks.push({ s, side, d, yaw: -side * turn * DEG, parts, ...o });
    const fixed = (f, s, parts, o = {}) => marks.push({ s, u: f.x - R.cx(s), y: f.y - R.surfY(s), yaw: f.yaw + Math.atan(R.dcx(s)), k: f.k, parts, ...o });      // stood exactly in a frame of the places table
    // the put-in, and the sauna reach
    for (const s of [33, 182]) bank(s, -1, 7, 50, [...house(2.4, 1.5, 2, RED, '#3a3a40'), sign(0, 3.5, 2.2, 1.1, .3, 'SAUNA', '#f4efe2', '#7a2a1e'), ball(1.6, 6, 0, .7, .6, .7, '#e6ebef'), ball(2.3, 7.4, 0, 1.1, .9, 1, '#e6ebef')]);
    for (const j of JETTIES) { const f = jettyFrame(R, j.s), z0 = -f.z; fixed(f, z0, [...hard([box(0, .1, j.len / 2 - .5, .9, .24, j.len / 2 + .5, PLANK)]), ...[-1, 1].flatMap(k => [1.2, 3.1].map(z => cyl(k * .82, -1, z, .1, 1.7, .1, TIMBER))), ...(j.sign ? [limb([-1.5, 0, .2], [-1.5, 3.2, .2], .07, '#eee'), limb([1.5, 0, .2], [1.5, 3.2, .2], .07, '#eee'), sign(0, 2.85, .2, 1.8, .35, 'UIMARANTA', '#123f6e', '#ffffff')] : [])], { r: 0 }); }
    for (const j of JETTIES) { const p = on(jettyFrame(R, j.s), 0, 0, j.len - .4), s = -p.z; marks.push({ s, u: p.x - R.cx(s), parts: hide([box(0, 0, 0, .1, .1, .1, '#fff', { hard: 1 })]), y: -1, r: 1.6 }); }      // what a rider steers round is its end
    bank(42, 1, 4.6, 46, [...house(1.8, 1.2, 1.5, '#f2c14e', '#d94f3a'), sign(0, 3, 1.75, 1.3, .3, 'MAKKARAA', '#d94f3a', '#ffffff')]);
    for (const [s, side, d] of [[63, 1, 8], [520, 1, 8]]) bank(s, side, d, 50, [cyl(0, .3, 0, 3.6, .3, 3.6, PLANK), ...[0, 1, 2, 3, 4, 5].map(i => cyl(Math.cos(i * PI / 3) * 3.2, 2, Math.sin(i * PI / 3) * 3.2, .1, 1.6, .1, '#f4efe2')), cone(0, 4.5, 0, 4.4, 1, 4.4, '#8c2f3c'), ...at(people(6, s), 0, .6, 0)]);
    for (const [s, side, d] of [[92, -1, 3], [200, -1, 2.6], [530, -1, 3]]) bank(s, side, d, 40, [cone(0, 2.2, 0, 1.7, 2.3, 1.7, '#5a4030'), ...glow([cone(0, 3, 0, 1.1, 2.6, 1.1, '#ff9b2f'), cone(.3, 3.2, .3, .6, 2.1, .6, '#ffe07a')])]);
    for (const [s, side, d, c] of [[53, -1, 5.6, RED], [78, -1, 8, RED], [158, 1, 7, '#c79a3c'], [436, -1, 7, RED]]) bank(s, side, d, 50, house(2.6, 1.5, 2.2, c, '#54504c'));
    bank(185, 1, 5, 46, [...house(2, 1.3, 1.7, '#efe3c4', '#a23b2c'), sign(0, 3.2, 1.95, 1.2, .3, 'KAHVIO', '#4a3428', '#ffe9b8')]);
    bank(452, 1, 6, 46, [...house(1.8, 1.2, 1.5, '#f2c14e', '#d94f3a'), sign(0, 3, 1.75, 1.3, .3, 'MAKKARAA', '#d94f3a', '#ffffff')]);
    { const hw = R.halfW(66); marks.push({ s: 66, u: 0, parts: [...hard([-1, 1].map(k => cyl(k * (hw + .4), 3, 0, .22, 4, .22, '#efeae0'))), sign(0, 6.1, 0, 2.6, .55, 'TERVETULOA', '#fff6e4', '#8a1f16'), box(0, 6.75, 0, hw, .03, .03, '#8a1f16')] }); }
    // hay on one side and allotments on the other, and then everybody is going to the stage
    bank(238, -1, 8, 46, [box(0, 1.5, 0, 3.4, 1.5, 2.2, '#8f8068'), box(0, 1.1, 2.2, 1.1, 1.1, .1, '#2f261e'), box(0, 3.6, 0, 3.9, .7, 1.5, '#6a5a48'), ball(.3, .7, 2.6, 1.2, .8, .8, '#e0b84a'), ...HAY.flatMap(([x, z]) => [cyl(x, 1, z, .75, 1, .75, '#d9b04a'), cone(x, 2.6, z, .7, .6, .7, '#e6c464')])]);
    PLOTS.forEach(([s, d, c]) => bank(s, 1, d, 46, [box(0, 1.1, 0, 1.6, 1.1, 1.2, c), box(0, .95, 1.22, .36, .9, .05, '#fff6e4'), box(0, 2.45, 0, 1.9, .25, 1.5, '#4a4f54'), ...[-1.4, -.7, .7, 1.4].map(x => cyl(x * 1.6, .4, 2.6, .06, .5, .06, '#fff6e4')), ...at(people(1, s | 0), 1.9, 0, 1.9)]));
    CARS.forEach(([s, d, c]) => bank(s, -1, d, 82, [box(0, .62, 0, 1.75, .34, .78, c), box(-.15, 1.15, 0, 1.0, .3, .68, '#24313f'), box(-.15, 1.46, 0, .95, .06, .68, c), ...[-1.1, 1.1].flatMap(x => [-.72, .72].map(z => cyl(x, .34, z, .34, .12, .34, '#1d1d20', { rx: PI / 2 })))]));
    for (const [s, d] of WALKERS) bank(s, -1, d, 20, people(2, s));
    // the special stage: a bank of gravel each side, tape and a crowd
    { const Ln = rallyLine(R); for (const side of [-1, 1]) { const x = side < 0 ? -2.5 : Ln.D + 2.5, [X, Z] = Ln.at(x), s = -Z; marks.push({ s, u: X - R.cx(s), y: Ln.land(x) + Ln.base - R.surfY(s), yaw: Math.atan(R.dcx(s)) + Ln.yaw + side * -PI / 2, parts: [box(0, .6, -1, 2.6, side < 0 ? 1.2 : .5, 4, '#a08a6a', { rx: side < 0 ? -.3 : 0 })] }); } }
    bank(RALLY.s - 13, 1, 3.4, 30, [limb([-2.3, 0, 0], [-2.3, 4.2, 0], .08, '#eee'), limb([2.3, 0, 0], [2.3, 4.2, 0], .08, '#eee'), sign(0, 3.55, .05, 2.6, .5, 'ERIKOISKOE', '#2f6fc0', '#ffffff')]);
    for (const [side, d, ds, n] of [[-1, 3.6, -10, 4], [1, 3.4, 4, 4], [-1, 2.4, 6, 3], [1, 2, RALLY.on + 27, 4]]) bank(RALLY.s + ds, side, d, 55, people(n, ds + 20));
    // the mill dam, which is why there is a drop: boards out from both banks, and what is left of the middle
    { const hw = R.halfW(DAM); for (const side of [-1, 1]) { const g = GAP[side < 0 ? 0 : 1], w = (hw + 2.2 - g) / 2, c = side * (g + w), rk = side * -.32;
      marks.push({ s: DAM, u: c, parts: hard([box(0, -1.7, 0, w, 2.7, .3, '#8a7458', { ry: rk })]), r: 0 }, { s: DAM, u: side * (g + .5), y: -6, parts: hide([box(0, 0, 0, .1, .1, .1, '#fff', { hard: 1 })]), r: .6 }); } }
    bank(DAM - 22, -1, 1, 34, [limb([-1.05, 0, 0], [-1.05, 2.7, 0], .08, '#eee'), limb([1.05, 0, 0], [1.05, 2.7, 0], .08, '#eee'), sign(0, 2.1, .05, 1.3, .5, 'PUTOUS', '#8a1f16', '#fff4dc')]);
    bank(419, -1, 2.2, 40, [...house(3, 2.6, 3.4, RED, '#3a3a40'), cyl(-3.2, 1.6, .4, 2, .4, 2, '#5b4435', { rz: PI / 2 }), sign(0, 5.8, 3.6, 1.4, .34, 'MYLLY', '#f4efe2', '#7a2a1e')]);
    // the village on its rock, and the birds' platform on its legs
    { const B = battle(R), s = SIEGE.s;
      fixed(B.fort, s, [...hard([box(0, -3.4, -.5, 7.5, 3.4, 4.5, '#8f8780')]), box(0, -.05, -.5, 7.6, .12, 4.6, '#7a9f43'), ...at([...hutLite(1.85, .98, 1.45, '#c98a4c', 0), ...at(hutLite(1.35, .78, 1.1, '#b9743c', .34), -.15, 2.5, 0), ...at(hutLite(.92, .6, .8, '#d29a5a', -.26), .05, 4.6, 0)], 3.2, 0, -2, -.42),
        ...at(STOVE, -.1, 0, 1, -.06, 1.42), ...[[-5.7, .85, 1.4], [-2.3, .65, .55], [2, .45, .6], [6.05, .65, 1.05]].flatMap(([x, h, w]) => [box(x, h * .5, -.1, w, h * .5, .42, '#c98f52'), box(x, h * 1.5, -.1, w * .94, h * .5, .4, '#e9d3a6')]),
        cyl(-4.7, .62, -2.2, 1.45, .62, 1.45, '#c98a4c'), cyl(-4.7, 1.2, -2.2, 1.28, .06, 1.28, '#8fdcea'), ...at(LADLE, 4.55, 0, 2.55, -.62, 1.1),
        ...[[-3.1, 2.7, 1.35, '#8c9a5a'], [2.75, 2.75, 1.2, '#c98b3c'], [-6.35, 3, 1.15, '#6f8f9c'], [1.55, 3.3, 1.05, '#b9b2a2'], [6.9, .9, 1.1, '#b5553a']].flatMap(([x, z, k, hat]) => at(elfLite(hat), x, 0, z, -x * .05, k))], { r: 0 });
      marks.push({ s: 409.2, u: 7.7, y: -6, parts: hide([box(0, 0, 0, .1, .1, .1, '#fff', { hard: 1 })]), r: 1.6 });
      const legs = [-3.9, -1.3, 1.2, 2.9].flatMap(x => [-1.4, 1.45].map(z => cyl(x, -3.6, z, .2, 3.6, .2, '#7a6248')));
      fixed(B.nest, 399.5, [...hard(legs), ...hard([box(-.5, -.07, 0, 3.7, .07, 1.72, '#c4ad8a')]),
        ...at([...birdLite('#a9b2ba', '#3a3f46', '#f4f2ec', '#d8c08a', '#4a4c50', 1.45, 1.85), ball(0, 3.98, .60, .15, .1, .16, '#d2362c'), ball(0, 3.62, 1.12, .19, .17, .2, '#ffd21e'), cyl(0, 1.85, .1, .43, .13, .5, '#23252c'), limb([.35, 2, 0], [1.0, 3.3, .2], .1, '#8f9aa4'), limb([1.0, 3.2, .2], [1.0, 4.9, .2], .04, '#f4e8cc'), box(1.55, 4.5, .2, .55, .38, .04, '#ff7a1a')], -3.75, 0, -.85, .5, 1.3),
        ...at([cyl(0, -.36, 0, .33, .75, .33, '#efe8da', { rz: PI / 2 }), box(0, .08, 0, .3, .06, 2.6, '#e0a860', { rx: -.25 }), ...at([...birdLite('#8a745c', '#33302f', '#33302f', '#3f3a3a', '#4a4440', .34, 1.05), cyl(0, .66, 0, .64, .13, .82, '#fff6e6'), ...[[-.6, 0], [.6, 0], [0, .76], [0, -.76]].map(([x, z]) => box(x, .66, z, .16, .15, .16, '#e0503a'))], 0, -.45, 2.35, 0, 1.15)], 1.5, .7, -.15, PI / 2 + .33),
        ...at([...birdLite('#fffdf8', '#fffdf8', '#fffdf8', '#f5c02c', '#3a3a44', .36, 1.75), ball(0, 2.86, .60, .24, .2, .26, '#2f6fb0')], -2, 0, -.95, .9, .85)], { r: 0 });
      { const p = on(B.nest, 2.9, 0, 0); marks.push({ s: -p.z, u: p.x - R.cx(-p.z), y: -6, parts: hide([box(0, 0, 0, .1, .1, .1, '#fff', { hard: 1 })]), r: 1 }); } }
    // the old bridge, which is why there is a rapid
    const hw = R.halfW(BRIDGE), span = hw + 2.6;
    marks.push({ s: BRIDGE, u: 0, parts: [box(0, 7.6, 0, span + 7, .5, 2, '#9a9184'), box(0, 8.4, 1.9, span + 7, .35, .16, '#b0a797'), box(0, 8.4, -1.9, span + 7, .35, .16, '#b0a797'),
      ...hard([-1, 1].map(k => box(k * (hw + 1.5), 2, 0, 1.6, 5.4, 2, '#857d70'))), ...[-1, 1].map(k => box(k * (hw - 1.1), 6.6, 0, 1.6, .5, 1.9, '#8f8678', { rz: k * -.6 }))] });
    bank(556, 1, 4, 40, people(8, 3)); bank(554, -1, 4, 40, people(8, 6));
    return { marks, scatter: [
      { parts: birch(), every: 6.5, d: [3.5, 14], k: [.9, 1.5], chance: .55, sway: 1 },
      { parts: spruce(), every: 5, d: [12, 40], k: [1.1, 2.1], chance: .8, far: 1 },
      { parts: reeds(), every: 2.6, d: [.2, 1.6], k: [.7, 1.2], chance: .6, low: 1, sway: 1 },
      { parts: bush(), every: 5, d: [2, 9], k: [.6, 1.2], chance: .5, low: 1 },
    ] };
  },

  pieces(R) {
    const afloat = FLOATS.map(([kind, s, u, turn, o]) => { const [hx, hz, m, hy] = RAFTS[kind], heavy = m > 60; return { s, u, yaw: turn * DEG, hx, hy, hz, m, parts: SIMPLE[kind](o), hold: heavy ? .7 : .55, kind, o, folk: +(kind !== 'floatSwan') }; });      // folk: they have a temper (folk.js)
    const path = carPath(R), Ln = path.line, B = battle(R), T = RALLY.fly, away = a => { a.y = -60; a.pitch = a.roll = 0; };
    // the wave a thing makes when it comes down in the river, and the shove for whoever is close
    const lands = (sim, x, z, amp, r, power) => { const y = sim.water.height(x, z); sim.water.splash(x, z, amp); sim._blast(x, y, z, r, power, 0, null, 'balloon'); };
    const dips = JETTIES.map((j, i) => { const p = plunge(R, j), f = p.f, t1 = p.t - RUNFLY; return { id: 'dip' + i, s: j.s, wake: 60, every: RUN, always: 1, until: 20,
      bodies: [{ parts: people(1, 5, ['#ee7f68']), pose(tau, a) { const run = Math.min(tau, t1), fl = clamp((tau - t1) / RUNFLY, 0, 1), z = -9 + RUNV * run + 3.6 * fl, q = on(f, .1, z < 0 ? .5 : .36 + 6 * fl * (1 - fl) - 1.7 * fl * fl - (tau > p.t ? 4 : 0), z); a.x = q.x; a.y = q.y; a.z = q.z; a.yaw = f.yaw; a.pitch = .9 * fl; a.roll = 0; } }],
      act(tau, before, sim) { if (passed(before, tau, p.t)) { sim.water.splash(p.x, p.z, .55); if (sim.leadS > j.s - 45 && sim.tailS < j.s + 12) sim.events.push({ t: 'splash', x: p.x, y: sim.water.height(p.x, p.z), z: p.z, big: false }); } } }; });
    const M = { s: MOOSE.s, f: inRiver(R, MOOSE.s, MOOSE.u, MOOSE.turn, MOOSE.dy) };
    return { afloat, moving: [
      ...dips,
      { id: 'moose', s: M.s, wake: 60, always: 1, until: 24, bodies: [{ parts: elk, r: 1.9, pose(tau, a) { const m = moose(tau), q = on(M.f, 0, 0, m.z); a.x = q.x; a.y = q.y; a.z = q.z; a.yaw = M.f.yaw + m.a; a.pitch = a.roll = 0; } }] },
      { id: 'rally', s: RALLY.s, wake: 41, every: RALLY.every, until: 30, warn: RALLY.lead,
        bodies: [{ parts: carBody, clear: 2.2, pose(tau, a) { const q = path(tau - RALLY.lead); if (!q) { const [x, z] = Ln.at(-13.4 - 25); a.x = x; a.z = z; a.yaw = 0; away(a); return; } const [x, z] = Ln.at(q.x, q.z || 0); a.x = x; a.y = Ln.base + q.y; a.z = z; a.yaw = Ln.yaw + (q.ry || 0) + PI / 2; a.pitch = -(q.rz || 0); a.roll = q.rx || 0; } }] },
      { id: 'siege', s: SIEGE.stone.s, wake: 150, every: SIEGE.every, until: 26, warn: 2.3,
        bodies: [
          { parts: hard([ball(0, 0, 0, 1.36, 1.36, 1.36, '#6b5d55')]), r: 2.4, clear: 2.4, pose(tau, a) { stoneAt(R, B, tau, a); } },
          { parts: hard([cyl(0, 0, 0, .46, .6, .46, '#c8803a')]), r: 1.4, clear: 2, pose(tau, a) { pailAt(R, B, tau, a); } },
          // where the rock is going to come down, while it is on its way
          { parts: splashDisc('#17343c'), pose(tau, a) { const { t, fly, s, u } = SIEGE.stone, up = tau > t - .4 && tau < t + fly; a.x = R.cx(s) + u; a.z = -s; a.y = R.surfY(s) + (up ? .12 : -6); a.yaw = a.pitch = a.roll = 0; } }],
        act(tau, before, sim) {
          const { stone, pail } = SIEGE, near = (s, r) => sim.leadS > s - 60 && sim.tailS < s + r;
          if (passed(before, tau, stone.t + stone.fly) && near(stone.s, 14)) lands(sim, R.cx(stone.s) + stone.u, -stone.s, 1.5, 6.5, 46);
          for (let i = 0; i < 2; i++) if (passed(before, tau, pail.t + pail.fly + i * pail.every) && near(pail.s, 10)) lands(sim, R.cx(pail.s) + pail.u, -pail.s, .7, 3.6, 24);
        } },
      { id: 'wall', s: 402, wake: 402 - WALL.arm, every: 0, until: 40, warn: WALL.lead + WALL.logs[0].fly,
        bodies: WALL.logs.map((l, i) => ({ parts: stake, r: 1.5, clear: 2, pose(tau, a) { logAt(R, B, i, tau - WALL.lead, a); } })),
        act(tau, before, sim) { WALL.logs.forEach(l => { if (passed(before, tau, WALL.lead + l.fly)) lands(sim, R.cx(l.s) + l.u, -l.s, 1.1, 5, 34); }); } },
    ] };
  },
};
