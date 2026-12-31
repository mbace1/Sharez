// WEST COAST — fast and twisting under trees as wide as houses, straight through one that fell;
// then out into a foggy bay on a long swell, and home between the boardwalks of a wooden town.
import { box, ball, cyl, cone, limb, sign, at, hard, glow, smooth, near, walk, heading, clamp, mix, turn, quat } from '../parts.js?v=57';
import { partyPool, withPool } from '../pool.js?v=57';
const POOL = partyPool({ name: 'THE BEACH PARTY', wear: 'hotdog', s: 438, to: 496, hw: 15, pour: .03, pads: [[452, -8.5], [460.5, -6.5], [469, -4]], giant: 478, train: 449, treats: [[454, 7.5], [454, 9.9], [492, 7], [492, 9.4]], boats: [[462, 10, .2], [484, 10, -.2]] });
import { between, bush, fern, house, people, shore } from './kit.js?v=57';
import { passed } from '../pieces.js?v=57';

export const LOG = 175, MOUTH = 262, BRIDGE = 404, TOWN = 482, DOCK = 290;
const bay = s => between(s, MOUTH + 24, TOWN - 10, 30), town = s => smooth(TOWN - 14, TOWN + 8, s), forest = s => 1 - smooth(MOUTH - 4, MOUTH + 22, s);
// the sea comes in to meet you: out of the fog, one after another, each highest somewhere else across the bay
export const SEA = { from: MOUTH + 22, to: 366, every: 5, c: 3.6, A: 1.35, w: 4.6, peak: k => 6 * Math.sin(k * 2.4 + .6) };
// off the bridge: where, how high the rail is, when the rope starts to pull and when it is all out, how hard they pull you up, and when they are back
export const BUNGEE = { s: BRIDGE - 3.5, y: 17.6, free: 1.1, low: 2.1, up: 8.6, again: 6 };
// where the beavers send their logs down: s, which bank
export const CHUTES = [{ s: 80, side: -1 }, { s: 207, side: -1 }], CHUTE = { x: 7.4, y: 5.2, warn: 1.6, slide: .75, every: 6.8, v: 4.4 };
const TURN = s => (.55 * Math.sin(s * .046 + .2) + .15 * Math.sin(s * .1)) * (1 - smooth(MOUTH - 26, MOUTH + 4, s)) + .1 * Math.sin((s - MOUTH) * .03) * bay(s) + .34 * Math.sin((s - TOWN) * .043) * town(s);

const course = withPool({
  LENGTH: 630, ...walk(TURN, 630),
  fall: [.014, .095], current: [3.9, 12.4], chop: [.06, .27], bed: 3, squeeze: 1.6, rocky: .6, bends: true,
  pour: s => .027 * bay(s),
  width: s => 9 + .7 * Math.sin(s * .05) - 2.2 * between(s, 162, 190, 12) + 12 * bay(s) + 2.6 * town(s),
  names: [[14, 'BIG TREES'], [104, 'THE CORKSCREW'], [160, 'THROUGH THE LOG'], [250, 'RIVER MOUTH'], [300, 'FOG BAY'], [378, 'UNDER THE BRIDGE'], [TOWN + 16, 'THE BOARDWALK']],
  RAPIDS: [[40, 98, .85], [110, 154, 1], [198, 256, 1], [508, 540, .7], [576, 616, .9]],
  DROPS: [[54, 1.4], [108, 2.2], [146, 1.6], [202, 2.2], [230, 1.8], [MOUTH, 3.8], [512, 1.6], [582, 2.4]],
  TRAINS: [{ s: 62, uf: 0, w: 4, n: 3, L: 8.5, A: 1.05 }, { s: 118, uf: 0, w: 4.2, n: 3, L: 9, A: 1.25 }, { s: 208, uf: .1, w: 4.2, n: 2, L: 8.5, A: 1.2 }, { s: 238, uf: 0, w: 4.4, n: 2, L: 9, A: 1.3 }, { s: 270, uf: 0, w: 5, n: 2, L: 9, A: 1.1 }, { s: 520, uf: 0, w: 4.4, n: 2, L: 8.5, A: .9 }, { s: 590, uf: 0, w: 4.6, n: 3, L: 9, A: 1.2 }],
  HOLES: [{ s: 84, uf: .5, w: 2, k: .9, z: 1.3 }, { s: 138, uf: -.5, w: 2.1, k: .9, z: 1.3 }, { s: 222, uf: -.5, w: 2.1, k: .9, z: 1.3 }, { s: 602, uf: .42, w: 2, k: .7, z: 1.1 }],
  BOILS: [{ s: 194, uf: .3, r: 2.8 }, { s: 280, uf: -.3, r: 3.4 }],
  isles: [{ s: 332, uf: .55, r: 2.8, y: -.9 }, { s: 335, uf: .66, r: 2.2, y: -.8, quiet: 1 }, { s: 352, uf: .62, r: 2.4, y: -.9 }, { s: BRIDGE, uf: .62, r: 2.7, y: 0, hide: 1 }, { s: BRIDGE, uf: -.62, r: 2.7, y: 0, hide: 1 }],
  thal: s => mix(.34 * Math.sin(s * .046 + 1.2), .3 * Math.sin(s * .03), bay(s)),
  bare: s => s > 156 && s < 196 || s > MOUTH + 6 && s < TOWN + 20,
  breakers: SEA,
  // the swell comes in behind you and passes underneath, a little on the slant
  swell: (x, s, t) => { const k = bay(s); return k < .01 ? 0 : k * (.52 * Math.sin((s + .22 * x) * .36 - t * 3) + .16 * Math.sin((s - .5 * x) * .62 - t * 3.9)); },
  side: [-3, -2.2, -1.2, -.3, .3, .9, 1.5, 2.4, 4, 6, 9, 13, 20, 32, 50],
  land(s, d, side, bed, bump) {
    const far = Math.max(0, d - 1.5), jag = bump(s * .28, side * 5 + far * .4) - .5;
    const wood = d < 1.5 ? shore(d, bed, .7) : .7 + 1.8 * smooth(.2, 2.2, far + jag) + 5 * smooth(5, 16, far + jag * 3) * (.5 + bump(s * .05, side * 8)) + .16 * far;
    const beach = d < 1.5 ? shore(d, bed, .35) : .35 + .05 * far + 9 * smooth(14, 40, far) * bump(s * .03, side * 4);
    const quay = d < -.25 ? -bed : -bed + (bed + 1.5) * smooth(-.25, .3, d) + 3 * smooth(12, 34, far) * bump(s * .04, side * 3);
    return mix(mix(wood, beach, 1 - forest(s)), quay, town(s));
  },
}, POOL);

// green shade with gold falling through it; then white fog with nothing in it; then all at once a bridge
const GREEN = { sun: '#ffdf94', si: 5, dir: [14, 26, -12], h1: '#9fd0c4', h2: '#6e5a34', hi: 1.05, lift: 1.05, env: .5, fog: '#a9cf9c', fn: 22, ff: 128, w1: '#5fcaa0', w2: '#0f4640', exp: 1, sky: ['#4f9cc0', '#b0dcc0', '#f2f3b8'], cloud: '#fdfae0', puff: .5, rain: 0, shaft: 1.5 };
const FOG = { sun: '#fff2e0', si: 1.9, dir: [-10, 22, -14], h1: '#d4e0e6', h2: '#8f9aa2', hi: 1.7, lift: 1, env: .8, fog: '#cbd8dc', fn: 7, ff: 64, w1: '#6fb0b2', w2: '#1c5264', exp: 1, sky: ['#b7c8d0', '#cbd8dc', '#d5dfe0'], cloud: '#dfe8ea', puff: 1.3, rain: 0, shaft: .2 };
const CLEAR = { sun: '#ffe0ac', si: 4.6, dir: [14, 20, -12], h1: '#b4d6ec', h2: '#8c8470', hi: 1.4, lift: 1.05, env: .6, fog: '#c2dbe6', fn: 34, ff: 215, w1: '#3cb6b8', w2: '#0f4a66', exp: 1, sky: ['#3f8cc8', '#a2d0e6', '#f6e9cc'], cloud: '#fffaf0', puff: 1, rain: 0, shaft: .5 };
const GOLDEN = { sun: '#ffb35c', si: 5.2, dir: [16, 14, -17], h1: '#aebfea', h2: '#b87a4e', hi: 1.3, lift: 1.05, env: .55, fog: '#f4b98a', fn: 40, ff: 210, w1: '#48c0b4', w2: '#115468', exp: 1, sky: ['#3f66b4', '#e09a94', '#ffd284'], cloud: '#ffd2a6', puff: .8, rain: 0, shaft: .5 };
const light = [[20, GREEN], [244, GREEN], [290, FOG], [322, FOG], [345, CLEAR], [428, CLEAR], [500, GOLDEN], [700, GOLDEN]];

function ground(s, d, h) {
  if (town(s) > .5) return d < .28 ? '#5a4a3e' : d < 7 ? (Math.floor(s * 1.1) % 2 ? '#b08a62' : '#a47e58') : '#8aa050';
  if (bay(s) > .4 || s > MOUTH + 14) return d < 5 ? '#d9c48e' : h > 5 ? '#b8a468' : '#a7a860';
  if (d < -.6) return '#4a4436';
  return d < 1.6 ? '#6b5a42' : d < 5 ? '#5f7a3a' : '#4a6532';
}

const BARK = '#94503a', BARK2 = '#7d4230', INT = '#d9492c';
const redwood = [limb([0, -1.5, 0], [0, 26, 0], 1.9, BARK, { top: .62 }), ...[0, 1, 2, 3, 4, 5].map(i => limb([0, 3.2, 0], [2.7 * Math.cos(i * 1.05), -.8, 2.7 * Math.sin(i * 1.05)], .7, BARK2, { top: .5 })), cone(0, 22, 0, 4.2, 4, 4.2, '#35603c'), cone(0, 27, 0, 3.4, 4, 3.4, '#3f7046'), cone(0, 32, 0, 2.3, 4, 2.3, '#35603c')];
export const LOGR = 6.7, LOGL = 12;
const hollow = [...Array.from({ length: 13 }, (_, i) => { const a = -.32 + i / 12 * (Math.PI + .64), c = Math.cos(a), s = Math.sin(a), low = Math.sin(a) < .75; return box(c * LOGR, .5 + s * LOGR, 0, .85, 1.05, LOGL, i % 2 ? '#7a4a36' : '#6b3f2f', { rz: a, ...(low ? { hard: 1 } : {}) }); }),
  ...Array.from({ length: 13 }, (_, i) => { const a = -.32 + i / 12 * (Math.PI + .64); return box(Math.cos(a) * (LOGR + 1.1), .5 + Math.sin(a) * (LOGR + 1.1), 0, 0.5, 1.25, LOGL - .3, i % 2 ? BARK : BARK2, { rz: a }); }), ...glow([[-5.4, 3.4, 4], [5.4, 3, -2], [-4.6, 4.9, -5]].map(([x, y, z]) => ball(x, y, z, .3, .16, .3, '#9dffb0'))),
  ...[[-7.6, 5.6, 5], [6.6, 7, 1], [-3, 8.9, -4]].map(([x, y, z]) => ball(x, y, z, 1.1, .7, 1.5, '#5f8a3a'))];
const NAVY = '#40566e', PALE = '#c4d2d8';
// what lifts you: an egg with a tail stock behind it and a fin you can hold on to
export const WHALE = { z: 1.4, w: 3.1, h: 2.1, l: 7, tz: -6, ty: -.35, tw: 1.5, th: 1.3, tl: 4.2, fin: -3.7 };
const whale = [ball(0, 0, WHALE.z, WHALE.w, WHALE.h, WHALE.l, NAVY, { hard: 1 }), ball(0, WHALE.ty, WHALE.tz, WHALE.tw, WHALE.th, WHALE.tl, NAVY, { hard: 1 }), cone(0, 2.1, WHALE.fin, .5, 1, .95, '#2a4460', { hard: 1 }), box(0, 1.72, 1.6, 1.9, .2, 3.6, NAVY, { hard: 1, hide: 1 }),         // a flat place to sit, while it lasts
  ball(0, -.6, 2.4, 2.9, 1.9, 5.8, PALE), ball(-2.9, .15, 5, .28, .28, .28, '#ffffff'), ball(2.9, .15, 5, .28, .28, .28, '#ffffff'), ball(-3.05, .15, 5.12, .14, .16, .16, '#15151c'), ball(3.05, .15, 5.12, .14, .16, .16, '#15151c'), limb([2.4, -.3, 2], [6.4, -.8, .2], .8, NAVY, { top: .4 }), limb([-2.4, -.3, 2], [-6.4, -.8, .2], .8, NAVY, { top: .4 })];
const fluke = [limb([0, -4, 0], [0, 1.4, 0], .95, NAVY, { top: .6 }), box(-1.9, 2, 0, 2, .75, .28, NAVY, { rz: -.35 }), box(1.9, 2, 0, 2, .75, .28, NAVY, { rz: .35 }), box(-1.9, 1.9, .3, 1.5, .5, .05, PALE, { rz: -.35 }), box(1.9, 1.9, .3, 1.5, .5, .05, PALE, { rz: .35 })];
const spout = [cone(0, 2.4, 0, .55, 2.4, .55, '#eaf6fa', { rx: Math.PI }), ball(0, 5, 0, 1.5, 1, 1.3, '#f4fbfd'), ball(1.4, 4.4, 0, .9, .7, .8, '#f4fbfd'), ball(-1.4, 4.4, .2, .9, .7, .8, '#f4fbfd')];
export const PAINT = ['#e2a24c', '#6fa8a0', '#d96a5a', '#8fa6d0', '#efe3c4', '#a9bf7a'];
const shop = (c, text, i) => [box(0, 3, 0, 2.7, 3.2, 2.6, c), box(0, 6.6, 1.6, 2.8, 1, .9, c), box(0, 7.7, 1.6, 3, .2, 1.1, '#fbf4e4'), box(0, 5.4, 2.65, 2.9, .16, .3, '#fbf4e4'), ...[-1.4, 0, 1.4].map(x => box(x, 4.4, 2.64, .5, .7, .06, '#38506a')), box(-1.3, 1.5, 2.64, 1, 1, .06, '#38506a'), box(1.4, 1.2, 2.64, .55, 1.2, .06, '#7a4a34'), box(0, 2.8, 3.3, 2.9, .1, .9, i % 2 ? '#d9492c' : '#3f7fc1', { rx: .25 }), sign(0, 6.55, 2.6, 2, .5, text, '#2c3f58', '#ffe9b8')];
const smack = [box(0, .3, 0, 1.4, .55, 3.2, '#f2efe6'), box(0, .75, 0, 1.45, .12, 3.3, '#d9492c'), box(0, .35, 3.5, .8, .45, .6, '#f2efe6', { rx: -.3 }), box(0, 1.8, -1, .95, .95, 1, '#6fa8a0'), box(0, 2.85, -1, 1.15, .1, 1.2, '#fbf4e4'), limb([0, .8, 1], [0, 5, 1], .09, '#7a5a40'), limb([0, 2, 1], [0, 4, 3.6], .06, '#7a5a40')];

// come within an arm of a raft of sea lions and they rear up, think about it, and belly-flop
const MAD = 2.5, FLOP = 1.55;
function grumpy(sim) {
  for (const r of sim.pieces.rafts) if (r.lions && r.body) {
    const q = r.body.translation(); r.rest = Math.max(0, r.rest - 1 / 60);
    if (r.mad > 0) { const was = r.mad; r.mad = Math.max(0, was - 1 / 60); if (was > FLOP && r.mad <= FLOP) { sim.water.splash(q.x, q.z, .85, 5, 1.8); sim.events.push({ t: 'piece', id: 'sealion', what: 'flop', x: q.x, y: q.y, z: q.z }); } }
    else if (!r.rest) for (const t of sim.tubers) { const p = t.rider.translation(); if (Math.hypot(p.x - q.x, p.z - q.z) < 4.2) { r.mad = MAD; r.rest = 6; break; } }
  }
}
const FIVE = .9;                                               // s of going faster than the river, for a high five
// three on boards: somebody in a striped suit, a sea lion, and somebody who has been doing this for sixty years
const plank = c => [box(0, .02, 0, .34, .08, 1.2, c, { hard: 1 }), box(0, .75, 0, .3, .7, .3, c, { hard: 1, hide: 1 })];
const surf = [[...plank('#f2b92e'), limb([-.16, .1, .25], [-.05, .8, 0], .14, '#2f5f8a'), limb([.16, .1, -.25], [.05, .8, 0], .14, '#2f5f8a'), ball(0, 1.05, 0, .3, .42, .26, '#2f5f8a'), limb([-.25, 1.25, 0], [-.95, 1.4, .1], .09, '#c98a5a'), limb([.25, 1.25, 0], [.95, 1.4, .1], .09, '#c98a5a'), ball(0, 1.65, .02, .27, .29, .26, '#c98a5a'), ball(0, 1.82, -.05, .3, .2, .3, '#f0d060')],
  [...plank('#e2574c'), limb([0, .35, -.6], [0, .6, .3], .4, '#7a5034', { top: .8 }), limb([0, .55, .2], [0, 1.3, .45], .32, '#7a5034', { top: .75 }), ball(0, 1.42, .55, .28, .26, .34, '#7a5034'), box(0, 1.5, .84, .27, .08, .05, '#15151c')],
  [...plank('#5fb8a8'), limb([-.16, .1, .25], [-.05, .8, 0], .14, '#d98a5a'), limb([.16, .1, -.25], [.05, .8, 0], .14, '#d98a5a'), ball(0, 1, 0, .34, .42, .32, '#e98ab0'), limb([-.25, 1.25, 0], [-.95, 1.35, .1], .09, '#d98a5a'), limb([.25, 1.25, 0], [.95, 1.35, .1], .09, '#d98a5a'), ball(0, 1.65, .02, .27, .29, .26, '#d98a5a'), ball(0, 1.42, .2, .2, .24, .14, '#f4f0e6')]];
const DIVERS = [['#f2b92e', '#e2574c'], ['#5fb8a8', '#2f5f8a'], ['#e98ab0', '#6b4f9a']].map(([shirt, legs]) => [...[-.15, .15].map(x => limb([x, .05, 0], [x * .8, .7, 0], .13, legs)), ball(0, 1, 0, .32, .4, .28, shirt), ...[-1, 1].map(k => limb([k * .26, 1.25, 0], [k * .6, 1.85, .12], .09, '#d99a6a')), ball(0, 1.62, .02, .27, .29, .26, '#d99a6a'), ball(0, 1.76, -.02, .3, .2, .3, legs)]), CORD = [limb([0, -2.1, 0], [0, 2.1, 0], .06, '#f4f0e6')];
const LOGS = [limb([0, 0, -1.6], [0, 0, 1.6], .4, BARK, { hard: 1 }), cyl(0, 0, 0, .1, .1, .1, BARK2)];
const beaver = (x, y, z, yaw) => at([ball(0, .5, 0, .42, .52, .4, '#7a4a2a'), ball(0, 1.08, .12, .3, .27, .3, '#8a5632'), ball(0, 1.3, .06, .32, .16, .32, '#f2c14e'), box(0, .92, .42, .09, .1, .03, '#fff6e4'), box(0, .12, -.6, .24, .05, .42, '#3f2a1e')], x, y, z, yaw);
const HIDE = ['#7a5034', '#8f6442', '#5f4030'];
const lion = (x, z, yaw, i) => at([limb([0, .5, -.7], [0, .75, .4], .38, HIDE[i % 3], { top: .8 }), limb([0, .7, .3], [0, 1.35, .65], .3, HIDE[i % 3], { top: .75 }), ball(0, 1.45, .75, .27, .25, .36, HIDE[i % 3]), ball(0, 1.38, 1.05, .14, .11, .12, '#d9b48c')], x, 0, z, yaw);
const lions = [box(0, .1, 0, 1.45, .26, 1.45, '#b98a54'), box(0, -.25, 0, 1.3, .2, 1.3, '#d9492c'), ...lion(-.55, 0, .4, 0), ...lion(.6, .2, -.5, 1), ...lion(0, -.8, 2.6, 2)];
const bell = [cyl(0, .1, 0, .75, .35, .75, '#d9492c'), limb([-.5, .4, 0], [0, 2.5, 0], .07, '#3a3a40'), limb([.5, .4, 0], [0, 2.5, 0], .07, '#3a3a40'), limb([0, .4, .5], [0, 2.5, 0], .07, '#3a3a40'), cone(0, 1.5, 0, .3, .28, .3, '#f2c14e'), ...glow([ball(0, 2.65, 0, .18, .18, .18, '#ffe9a0')])];
const ferry = [box(0, .35, 0, 2.7, 1.05, 7.6, '#f4efe0', { hard: 1 }), box(0, .1, 0, 2.75, .3, 7.7, '#2f7a6a'), box(0, 2.5, -.2, 2.2, 1.15, 5, '#f4efe0', { hard: 1 }), box(0, 3.75, -.2, 2.5, .12, 5.4, '#2f7a6a'), box(0, 4.7, 2.6, 1.3, .85, 1.1, '#f4efe0'), box(0, 5.65, 2.6, 1.6, .1, 1.4, '#d9492c'), cyl(0, 5, -1.6, .55, 1.3, .7, '#d9492c'),
  ...glow([...[-3.8, -2, -.2, 1.6, 3.4].flatMap(z => [-1, 1].map(k => box(k * 2.2, 2.6, z, .05, .45, .6, '#ffe2a0'))), box(0, 4.8, 3.7, 1.05, .4, .05, '#ffe2a0'), ball(0, 1.8, 7.5, .3, .3, .3, '#fff2c0')])];

export default {
  id: 'west-coast', ropes: [{ s: 472, u: 5.5, side: 1, c: '#7a4436', leaf: '#3f7a4a' }, { s: 32, u: -1.6, side: -1, c: '#7a4436', leaf: '#3f7a4a' }], noArch: [POOL.shut], name: 'West Coast', short: 'West Coast', place: 'Northern California', sign: 'WEST COAST', bank: '#d9492c',
  brief: 'Through the big trees, through one of the trees, and under a red bridge in the fog.',
  look: () => import('./west-coast-look.js?v=57'),
  pool: POOL, pads: POOL.pads, course, light, ground, stones: '#7a7568', moss: 1.8, isle: '#6a6a66',

  dress(R) {
    const marks = [{ s: LOG, u: 0, parts: hollow, reach: 20 }], hw = R.halfW(BRIDGE), x = .62 * hw;
    // the bridge: two legs in the water, a road far overhead, and the wires that hold it
    const legs = [-1, 1].flatMap(k => [box(k * x, 12, -1.7, 1, 18, .8, INT), box(k * x, 12, 1.7, 1, 18, .8, INT), box(k * x, 8, 0, .8, .7, 1.5, INT), box(k * x, 20, 0, .8, .7, 1.5, INT), box(k * x, 28.6, 0, 1.1, .7, 2.4, INT), ball(k * x, .3, 0, 2.9, 1.3, 3.4, '#b9b2a4'),
      ...[-1.7, 1.7].flatMap(z => [limb([k * x, 28.8, z], [k * (x + 44), 14.4, z], .28, INT), limb([k * x, 28.8, z], [k * x * .45, 18.4, z], .28, INT), limb([k * x * .45, 18.4, z], [0, 16.8, z], .28, INT), ...[6, 14, 22, 30].map(d => limb([k * (x + d), 13.4, z], [k * (x + d), 28.8 - d * .327, z], .08, INT))])]);
    marks.push({ s: BRIDGE, u: 0, reach: 2, parts: [...legs, ...[-1, 1].flatMap(k => [22, 40].map(d => box(k * (x + d), 5, 0, 1.2, 8.2, 2.4, '#cfc4ae'))), box(0, 16.9, 0, 64, .55, 2.5, INT), box(0, 17.8, 2.4, 64, .18, .12, INT), box(0, 17.8, -2.4, 64, .18, .12, INT)] });
    // the log jam the river falls off, into the sea
    marks.push({ s: MOUTH - 2, side: 1, d: .5, wet: 1, parts: [limb([-1.8, .6, 1], [5, 2, -1.4], .8, BARK), limb([-1, 1.8, -1], [6, 3, 1.6], .7, BARK2), limb([.4, 2.8, 1], [5, 4.4, -.6], .6, BARK)] }, { s: MOUTH - 3, side: -1, d: .5, wet: 1, parts: [limb([1.6, .5, -1], [-6, 2, 1], .9, BARK2), limb([1, 1.9, 1], [-5, 3.2, -1.2], .7, BARK)] });
    for (const { s, side } of CHUTES) { const X = CHUTE.x * side, tilt = Math.atan2(CHUTE.y - .7, CHUTE.x + .6) * side, mx = side * (CHUTE.x - .6) / 2, my = (CHUTE.y + .7) / 2, L = Math.hypot(CHUTE.x + .6, CHUTE.y - .7) / 2;
      marks.push({ s, u: side * R.halfW(s), wet: 1, reach: 14, parts: [box(mx, my - .25, 0, L, .1, .62, '#a97c4a', { rz: tilt }), ...[-1, 1].map(k => box(mx, my + .05, k * .62, L, .32, .08, '#8a5a34', { rz: tilt })), ...[.25, .6, 1].flatMap(f => [-1, 1].map(k => limb([X * f, -1, k * .75], [X * f, .7 + (CHUTE.y - .7) * f, k * .6], .12, '#6b3f2f'))), box(X + side * 1.6, CHUTE.y - .1, 0, 1.6, .12, 1.7, '#a97c4a'), ...beaver(X + side * 1.5, CHUTE.y, 1.1, -side * 1.2), ...beaver(X + side * 1.7, CHUTE.y, -1.1, -side * 1.8)] }); }
    for (const [s, side, u] of [[332, 1, .55], [352, 1, .62]]) marks.push({ s, u: u * R.halfW(s), y: 1.3, parts: [limb([-.8, 0, 0], [.2, .8, .2], .45, '#6a5040', { top: .8 }), ball(.35, 1, .25, .3, .3, .36, '#6a5040'), limb([1, -.2, .6], [1.6, .6, .8], .4, '#7a6050', { top: .8 }), ball(1.7, .8, .85, .28, .28, .34, '#7a6050')] });
    marks.push({ s: 324, side: 1, d: 6, reach: 60, parts: [cyl(0, 6, 0, 1.9, 6, 1.9, '#fbf4e4', { top: .7 }), cyl(0, 7, 0, 1.68, 1.4, 1.68, INT, { top: .92 }), cyl(0, 12.6, 0, 1.7, .2, 1.7, '#3a3a40'), ...glow([cyl(0, 13.6, 0, .9, .9, .9, '#ffeaa0')]), cone(0, 15.2, 0, 1.3, .8, 1.3, INT)] });
    const names = ['CHOWDER', 'BAIT', 'SURF', 'TAFFY', 'HOTEL', 'KITES', 'CRABS', 'ARCADE', 'BOOKS', 'DINER'];
    for (let i = 0, s = TOWN + 14; s < 650; s += 6.4, i++) for (const side of [-1, 1]) { const j = (i * 2 + (side > 0 ? 1 : 0)); marks.push({ s: s + side, side, d: 7.6, yaw: -side * Math.PI / 2 + side * .16, k: .92 + .1 * Math.sin(j * 2.3), parts: shop(PAINT[j % 6], names[j % 10], j) }); }
    // the boardwalk's own legs stand in the edge of the river
    for (let s = TOWN + 10; s < 636; s += 9) for (const side of [-1, 1]) marks.push({ s, side, d: -.7, wet: 1, r: .4, parts: [cyl(0, .4, 0, .3, 2.2, .3, '#6a5240', { hard: 1 }), box(-side * -.6, 2.2, 0, .9, .1, .2, '#8a6a4c')] });
    marks.push({ s: 636, side: 1, d: 3, yaw: -.8, parts: people(7, 2) }, { s: 634, side: -1, d: 3, yaw: .8, parts: people(7, 5) }, { s: 548, side: 1, d: 3, yaw: -.9, parts: people(5, 1) });
    return { marks, scatter: [
      { parts: redwood, to: MOUTH - 8, every: 8.5, d: [3.6, 26], k: [.7, 1.35], chance: .85, sway: 0 },
      { parts: fern('#5f9440'), to: MOUTH - 4, every: 1.9, d: [.7, 7], k: [.6, 1.3], chance: .75, low: 1, sway: 1 },
      { parts: bush('#55803a'), to: MOUTH, every: 5, d: [2, 9], k: [.7, 1.4], chance: .5, low: 1 },
      { parts: bush('#9aa45a'), from: MOUTH + 20, to: TOWN - 12, every: 6, d: [4, 24], k: [.6, 1.5], chance: .7, low: 1 },
      { parts: [limb([0, 0, 0], [0, 3.4, 0], .08, '#3a3a40'), ...glow([ball(0, 3.5, 0, .26, .3, .26, '#ffe9a0')])], from: TOWN + 8, every: 11, d: [1.6, 1.7], k: [1, 1.05], yaw: 0 },
    ] };
  },

  pieces(R) {
    // ── the whale: a shadow and a breath, and then it comes up under whoever is there ──
    const RISE = 2, TOP = 3.5, DIVE = 6.3, GONE = 7.8, LAP = 8.5;
    // It goes looking for people: at the start of each lap it picks the thickest bunch that has not had a ride yet,
    // swims along under them, breathes out where it is coming up, and lifts.
    const aim = { s: BRIDGE - 40, u: 1, v: 6.4, deep: 0, lean: 1, who: null }, had = new Set(), LAST = TOWN - 42;
    const track = (t, back = 0) => aim.s + aim.v * t - back, spot = (a, s, u, y) => { const h = heading(R, s); a.x = R.cx(s) + u * Math.cos(h); a.z = -s - u * Math.sin(h); a.y = R.surfY(s) + y - aim.deep; a.yaw = h; a.pitch = a.roll = 0; };
    const lift = t => smooth(RISE - .8, TOP, t) - smooth(DIVE, GONE, t);
    const body = { parts: whale, pose(t, a) { const y = -5.4 + 6 * lift(t); spot(a, track(t), aim.u, y); a.yaw += Math.PI; a.pitch = -.1 * smooth(RISE, TOP, t) + .34 * smooth(DIVE - .3, GONE, t); a.roll = aim.lean * (-.12 * between(t, RISE, RISE + .8, .8) + .26 * smooth(DIVE - .2, DIVE + 1, t)); } };
    const tail = { parts: fluke, pose(t, a) { const up = smooth(DIVE, DIVE + 1, t) - smooth(DIVE + 1.7, DIVE + 2.3, t); spot(a, track(Math.min(t, DIVE), 8.5) + 3, aim.u, -6 + 6.4 * up); a.pitch = -.9 * smooth(DIVE + 1.2, DIVE + 2, t); } };
    const breath = { parts: spout, pose(t, a) { const on = t > TOP - .9 && t < DIVE - .2 || t > .2 && t < 1.4; spot(a, track(t) + 4.6, aim.u, on ? (t < 1.4 ? -2.2 : 1.7) : -40); } };
    // where a rider is and how fast it is going down the river
    const at = t => { const p = t.rider.translation(), s = -p.z; return { t, s, u: p.x - R.cx(s), h: p.y, v: clamp(-(t.tube?.body || t.rider).linvel().z, 3, 12) }; }, keen = q => had.has(q.t.id) ? .1 : q.t.bot ? 1 : 1.6;
    const choose = sim => { const all = sim.tubers.filter(t => !t.finished).map(at).filter(q => q.s > MOUTH + 70 && q.s + q.v * DIVE < LAST + 10 && Math.abs(q.u) < 9.5); let best = null, most = 0;
      for (const q of all) { const near = all.filter(o => Math.abs(o.s - q.s) < 6 && Math.abs(o.u - q.u) < 3.2), k = near.reduce((n, o) => n + keen(o), 0); if (k > most + 1e-9) { most = k; best = near.map(o => o.t); } } return most > .5 ? best : null; };
    const mean = (l, f) => l.reduce((n, q) => n + f(q), 0) / l.length;
    const follow = (sim, tau, k) => { const l = aim.who.filter(t => !t.finished).map(at); if (!l.length) return; const v = clamp(mean(l, q => q.v), 4, 11), s = mean(l, q => q.s) - 1.6, u = clamp(mean(l, q => q.u), -7, 7); aim.v += (v - aim.v) * k * .3; aim.s += (s - aim.v * tau - aim.s) * k; aim.u += (u - aim.u) * k; };
    // ── surfers: one wave in two has somebody on it, coming the other way. They carve round whoever is in front of
    //    them, with a hand out: go by close enough and it is a high five, and that is worth a shove down the river ──
    const LOT = 5, ROUND = LOT * SEA.every, crew = [0, 2, 3].map((w, i) => ({ w, i, k: -1, u: 0, go: 0, met: new Set() }));
    const wave = (t, b) => b.w + LOT * Math.floor((t - b.w * SEA.every) / ROUND), along = (t, b) => SEA.to - SEA.c * (t - wave(t, b) * SEA.every) - 1.1;
    const surfer = b => ({ parts: surf[b.i], r: 1.1, pose(t, a) { const s = along(t, b), h = heading(R, s), y = R.seaAt(b.u, s, t).h, out = s < SEA.from + 5 || s > SEA.to - 9; a.x = R.cx(s) + b.u * Math.cos(h); a.z = -s - b.u * Math.sin(h); a.y = R.surfY(s) + (out ? -4 : y + .12); a.yaw = h + .5 * b.go; a.pitch = .22 * Math.min(1, y); a.roll = -.32 * b.go; } });
    const carve = (sim, now) => { for (const b of crew) {
      const k = wave(now, b), s = along(now, b); if (k !== b.k) { b.k = k; b.u = SEA.peak(k); b.go = 0; b.met.clear(); }
      let want = SEA.peak(k) + 2.4 * Math.sin(now * .9 + b.i * 2), hurry = 1;
      for (const t of sim.tubers) { if (t.finished) continue; const q = t.rider.translation(), ds = s + q.z, du = q.x - R.cx(-q.z) - b.u;
        if (ds > 0 && ds < 15 && Math.abs(q.x - R.cx(-q.z) - want) < 1.9) { want = q.x - R.cx(-q.z) - (du > 0 ? 2 : -2); hurry = 2.2; }
        if (Math.abs(ds) < 1.7 && Math.abs(du) > .9 && Math.abs(du) < 2.8 && t.seated && !t.bubbleT && !b.met.has(t.id) && s > SEA.from + 5 && s < SEA.to - 9) { b.met.add(t.id); t.surgeT = Math.max(t.surgeT || 0, FIVE); t.reelT = t.tippy = 0; sim.events.push({ t: 'piece', id: 'surfers', what: 'five', who: t.id, x: (q.x + R.cx(s) + b.u) / 2, y: q.y + .6, z: q.z }); } }
      const v = clamp((clamp(want, -9, 9) - b.u) * 1.6, -1.7 * hurry, 1.7 * hurry); b.go += (v / 3 - b.go) * .12; b.u += v / 60;
    } };
    // ── the bungee crew: three of them walk along the rail of the bridge until they are over somebody, and jump.
    //    Be under one when the rope runs out and they have you by the vest: up you both go, and only one of you is on a rope ──
    const J = BUNGEE, team = [-8, 0, 8].map((u, i) => ({ i, home: u, u, at: -99, up: 99, met: new Set() })), span = .62 * R.halfW(BRIDGE) - 3.6;
    const height = v => v < 0 ? J.y : v < J.free ? J.y - 7 * v * v : v < J.low ? .95 + (J.y - 7 * J.free ** 2 - .95) * ((J.low - v) / (J.low - J.free)) ** 2 : v < J.low + 2.1 ? 6.2 - 5.25 * Math.exp(-.3 * (v - J.low)) * Math.cos(2.2 * (v - J.low)) : mix(6.2 - 5.25 * Math.exp(-.63) * Math.cos(4.62), J.y, smooth(J.low + 2.1, J.again - .3, v));
    const jumper = b => ({ parts: DIVERS[b.i], pose(t, a) { const h = heading(R, J.s), v = t - b.at, on = v > .16 && v < J.again - .4 ? 1 : 0; a.x = R.cx(J.s) + b.u * Math.cos(h); a.z = -J.s - b.u * Math.sin(h); a.y = R.surfY(J.s) + height(v) + on * 1.2; a.yaw = h; a.pitch = on ? Math.PI * Math.min(1, (v - .16) / .4) * -1 : 0; a.roll = on ? .16 * Math.sin(v * 2.4 + b.i) : .06 * Math.sin(t * 3 + b.i * 2); } });
    const cord = (b, k) => ({ parts: CORD, pose(t, a) { const h = heading(R, J.s), top = J.y - .6, y = Math.min(top - 1, height(t - b.at) + 1.25); a.x = R.cx(J.s) + b.u * Math.cos(h); a.z = -J.s - b.u * Math.sin(h); a.y = R.surfY(J.s) + mix(y, top, (k + .5) / 4); a.yaw = h; a.pitch = a.roll = 0; } });
    const jumps = (sim, now) => { for (const b of team) {
      const v = now - b.at; let who = null, near = 1e9;
      for (const t of sim.tubers) { if (t.finished || !t.seated || t.bubbleT > 0 || b.met.has(t.id)) continue; const q = t.rider.translation(), w = t.rider.linvel(), go = Math.max(2.5, -w.z), eta = (J.s + q.z) / go; if (eta < .1 || eta > 6 || team.some(o => o !== b && o.who === t.id)) continue; const u = q.x - R.cx(-q.z) + clamp(w.x, -2, 2) * Math.min(eta, 2) * .5, cost = eta + Math.abs(u - b.u) * .25; if (cost < near) { near = cost; who = { id: t.id, eta, u: clamp(u, -span, span) }; } }
      if (v > J.again) { b.who = who?.id ?? -1; const want = who ? who.u : b.home; b.u += clamp(want - b.u, -5 / 60, 5 / 60);
        if (who && who.eta < J.low + .02 && who.eta > J.low - .5 && Math.abs(want - b.u) < 2.2) { b.at = now; sim.events.push({ t: 'piece', id: 'bungee', what: 'jump', i: b.i, x: R.cx(J.s) + b.u, y: R.surfY(J.s) + 3.2, z: -J.s }); } continue; }
      const t = sim.tubers.find(t => t.id === b.who);
      if (t && v < J.low && !t.finished) b.u += clamp(t.rider.translation().x - R.cx(-t.rider.translation().z) - b.u, -1.6 / 60, 1.6 / 60);
      if (passed(v - 1 / 60, v, J.low)) sim.water.splash(R.cx(J.s) + b.u, -J.s, .5, 5, 2.4);
      if (v > J.low - .4 && v < J.low + .5) for (const t of sim.tubers) { const T = t.tube?.body; if (!T || !t.seated || t.finished || t.bubbleT > 0 || b.met.has(t.id) || b.got) continue; const q = T.translation(); if (Math.abs(q.x - R.cx(J.s) - b.u) > 1.8 || Math.abs(q.z + J.s) > 2.2) continue;
        b.got = 1; for (const o of team) o.met.add(t.id); const w = T.linvel(), n = { x: w.x * .5, y: J.up, z: Math.min(w.z, -4) - 1.2 }; T.setLinvel(n, true); t.rider.setLinvel(n, true); t.reelT = t.tippy = 0; sim.water.splash(q.x, q.z, .5, 5, 2.4); sim.events.push({ t: 'piece', id: 'bungee', what: 'scoop', i: b.i, who: t.id, x: q.x, y: q.y + .5, z: q.z }); }
      if (v > J.again - .1) { b.got = 0; b.who = -1; }
    } };
    // ── the log chute: a shout, a rumble, a log in the water. It swings round and goes along with you for a while ──
    const EV = CHUTE.every, HIT = CHUTE.warn + CHUTE.slide, chute = (c, n) => { const hw = R.halfW(c.s), tilt = Math.atan2(CHUTE.y - .7, CHUTE.x + .6), clock = (t, j, run) => { let v = t - j * EV / 2, r = run; if (v < 0) { v += EV; r--; } return r < 0 ? [0, 0] : [v, r]; };
      const log = j => ({ parts: LOGS, r: 1.2, clear: 1.9, pose(t, a, run) { const [v, r] = clock(t, j, run || 0), turned = (r + j) % 2 ? 1 : -1;
        if (v < HIT) { const f = Math.max(0, (v - CHUTE.warn) / CHUTE.slide) ** 1.7, h = heading(R, c.s), x = c.side * mix(CHUTE.x + .3, -.7, f); a.x = R.cx(c.s) + (c.side * hw + x) * Math.cos(h); a.z = -c.s - (c.side * hw + x) * Math.sin(h); a.y = R.surfY(c.s) + mix(CHUTE.y + .55, .75, f) + (v > .6 && v < CHUTE.warn ? .05 * Math.sin(v * 40) : 0); a.yaw = h - c.side * Math.PI / 2; a.pitch = v > .5 ? tilt : 0; a.roll = 0; return; }
        const d = v - HIT, s = c.s + CHUTE.v * d, h = heading(R, s), u = c.side * (R.halfW(s) - 1.6 - 7.5 * (1 - Math.exp(-d * .8))); a.x = R.cx(s) + u * Math.cos(h); a.z = -s - u * Math.sin(h);
        a.y = R.surfY(s) + .1 - 1.1 * Math.exp(-d * 1.9) * Math.cos(d * 5) - 3 * smooth(EV - HIT - .8, EV - HIT, d); a.yaw = h - c.side * Math.PI / 2 * Math.exp(-d * 1.2) + turned * .5 * (1 - Math.exp(-d * .7)); a.pitch = tilt * Math.exp(-d * 2.4) + .07 * Math.sin(d * 3); a.roll = d * 2.2; } });
      return { id: 'logs', chute: n, s: c.s, wake: 34, every: EV, until: 26, warn: CHUTE.warn, bodies: [log(0), log(1)],
        act(tau, before, sim, p) { for (let j = 0; j < 2; j++) { const at = p.bodies[j].at, w = tau - j * EV / 2, b = before < 0 ? -1 : before - j * EV / 2;
          if (passed(b, w, .25)) sim.events.push({ t: 'piece', id: 'logs', what: 'call', x: at.x, y: at.y + 1, z: at.z });
          if (passed(b, w, HIT + .02)) { sim.water.splash(at.x, at.z, .8, 5, 2.4); sim.events.push({ t: 'piece', id: 'logs', what: 'plunge', x: at.x, y: R.surfY(c.s) + .2, z: at.z }); } } } }; };
    const afloat = [[498, -5.6, .15], [528, 5.4, -.1], [562, -5.4, .1]].map(([s, u, yaw]) => ({ s, u, yaw, folk: 1, hx: 1.45, hy: .55, hz: 3.4, m: 80, parts: smack, hold: .8 }));
    // the bay's own people: they hold the buoys, and they do not like visitors
    afloat.push(...[[318, 5.6, .3], [331, -3.6, -.4], [344, 6.8, .8], [357, -7.4, .2], [369, 3.8, -.6]].map(([s, u, yaw]) => ({ id: 'sealion', lions: 1, mad: 0, rest: 0, s, u, yaw, hx: 1.45, hy: .36, hz: 1.45, m: 70, parts: lions, hold: 1.1 })), ...[[306, 8.6], [337, 1.6]].map(([s, u]) => ({ id: 'buoy', bell: 1, s, u, hx: .7, hy: .4, hz: .7, m: 26, parts: bell, hold: 1.2 })));
    // the ferry comes out of the fog on the left, lights first, and ties up; what you feel is its wake
    const GO = 1.3, RUN = 62, SLOW = 12.4, sail = t => { const f = clamp((t - GO) / SLOW, 0, 1); return DOCK + RUN * (1 - (1.35 * f - .35 * f * f * f)); };
    const hull = { parts: ferry, r: 4.6, pose(t, a) { const s = sail(t); spot(a, s, -14.6, t < GO ? -40 : .1 + .07 * Math.sin(t * 1.4)); a.roll = .02 * Math.sin(t * 1.1); } };
    return { afloat, moving: [{ id: 'ferry', s: 322, wake: 42, until: 40, warn: GO, bodies: [hull],
      act(tau, before, sim) { if (tau > GO + .3 && tau < GO + SLOW && sim.pieces.ticks % 34 === 0) { const s = sail(tau) - 7, k = 1 - .7 * clamp((tau - GO) / SLOW, 0, 1); for (const e of [-3.6, 3.6]) sim.water.splash(R.cx(s) - 14.6 + e, -s, .5 * k, 5, 2.6); } } },
    ...CHUTES.map(chute), { id: 'surfers', s: 330, always: true, wake: 56, until: 40, bodies: crew.map(surfer), act(tau, before, sim) { carve(sim, tau); } },
    { id: 'bungee', s: J.s, always: true, wake: 70, until: 45, bodies: team.flatMap(b => [jumper(b), ...[0, 1, 2, 3].map(k => cord(b, k))]), act(tau, before, sim) { jumps(sim, tau); } },
    { id: 'lions', s: 344, wake: 66, until: 40, bodies: [], act(tau, before, sim) { grumpy(sim); } },
    { id: 'whale', s: BRIDGE, wake: R.pace === 'flood' ? 60 : 52, every: LAP, until: 62, warn: RISE, bodies: [body, tail, breath],
      act(tau, before, sim, p) {
        if (before < 0) { aim.who = choose(sim); aim.deep = aim.who ? 0 : 30; aim.lean = p.run % 2 ? -1 : 1; if (aim.who) { aim.v = 6; follow(sim, tau, 1); aim.v = clamp(mean(aim.who.map(at), q => q.v), 4, 11); follow(sim, tau, 1); } }
        if (!aim.who) return;
        if (tau < RISE + .5) follow(sim, tau, .06);
        const b = p.bodies[0].at, y = b.y - R.surfY(-b.z);
        // wet rubber on a wet back holds: whoever is up there comes along, and drifts to the flat part of it
        if (tau > RISE + .3 && tau < DIVE + .2) { const fx = Math.sin(b.yaw - Math.PI), fz = Math.cos(b.yaw - Math.PI); for (const t of sim.tubers) { const T = t.tube?.body; if (!T || !t.seated) continue; const q = T.translation(), dx = q.x - b.x, dz = q.z - b.z, fwd = -(dx * fx + dz * fz), off = dx * fz - dz * fx; if (Math.abs(off) > 3.1 || Math.abs(fwd - 1.4) > 6 || q.y < b.y + 1.2) continue;
          const v = T.linvel(), k = (T.mass() + t.rider.mass()) / 60, pull = 3 * clamp(off, -1.6, 1.6); T.applyImpulse({ x: k * (-fx * aim.v - fz * pull - v.x) * 2.6, y: 0, z: k * (-fz * aim.v + fx * pull - v.z) * 2.6 }, true); if (tau > TOP) had.add(t.id); } }
        if (y > -3 && y < 1 && tau < DIVE && sim.pieces.ticks % 8 === 0) sim.water.splash(b.x + 3 * Math.sin(tau * 5), b.z + 5 * Math.cos(tau * 3), .34);      // the water domes and runs off its back
        if (passed(before, tau, DIVE + 2)) { const f = p.bodies[1].at; sim.water.splash(f.x, f.z, 1.9); sim.events.push({ t: 'boom', why: 'balloon', x: f.x, y: R.surfY(-f.z), z: f.z, r: 3 }); }
      } }] };
  },
};
