// VANG VIENG — a green river between limestone towers, and more bars on it than anybody has counted. Bamboo boards
// throw you up on swinging decks, the jungle closes in, it rains, the bank gives way, and the last of the river runs
// down the main street of a mud town and in through the doors of the saloon.
import { box, ball, cyl, cone, limb, sign, at, hard, glow, smooth, near, walk, heading, clamp, mix } from '../parts.js?v=58';
import { between, bush, fern, people, reeds, shore, stone } from './kit.js?v=58';

export const BARS = [98, 236], BRIDGE = 250, SLIDE = 456, STREET = 482, SALOON = 625, LEDGE = 4.4, ROOF = 9.4;
const party = s => between(s, BARS[0] + 8, BARS[1] - 10, 26), jungle = s => between(s, 262, SLIDE - 8, 22);
const mud = s => smooth(SLIDE - 6, SLIDE + 10, s), town = s => smooth(STREET - 3, STREET + 3, s), inside = s => smooth(SALOON - .6, SALOON + .4, s);
export { town, inside, mud, jungle, party };
const TURN = s => .26 * Math.sin(s * .034 + .5) * (1 - smooth(BARS[0] - 6, BARS[0] + 26, s)) + .1 * Math.sin((s - 100) * .045) * party(s) + .5 * Math.sin((s - 262) * .052) * between(s, 270, 440, 22)
  + .34 * (smooth(518, 534, s) - smooth(552, 568, s)) - .3 * (smooth(568, 582, s) - smooth(594, 606, s));

// springboards, in runs: each one points at the next thing in line
const pads = [[23, 3.6], [33.5, 3.6], [47, -4.6], [57, -4], [115, -5.6], [126, -6], [157, -4.6], [168, 5.2], [173.5, 5.4], [205, 4.6], [216, 3.4], [318, -2.6], [328, -2.2], [425.5, 0], [548, -3.4], [557, -3.2], [603.5, -3.5], [603.5, 3.5], [613, -5], [613, 0], [613, 5]].map(([s, u]) => ({ s, u }));
const decks = [{ s: 46, u: 3.6 }, { s: 139, u: -6 }, { s: 186.5, u: 5.4 }, { s: 438.5, u: 0 }];
// and the big ones: two of them side by side, out over the highest drop in the jungle
const LONG = { H: 10.6, L: 9.1, fling: 14.5, lift: 6, c: '#6a5642' };
const ropes = [{ s: 76, u: 3, side: 1, c: '#7a6248', leaf: '#4f8a34' }, { s: 208, u: -7.4, side: -1, c: '#7a6248', leaf: '#5c9a38' }, { s: 340.5, u: -1.7, side: -1, leaf: '#3f7a34', ...LONG }, { s: 340.5, u: 2.6, side: 1, leaf: '#4c8a38', ...LONG }, { s: 384, u: -1.8, side: -1, c: '#6a5642', leaf: '#3f7a34' }];

const course = {
  LENGTH: 640, ...walk(TURN, 640),
  fall: [.018, .096], current: [4.8, 12.6], chop: [.045, .26], bed: 3, squeeze: 1.3, rocky: .6, bends: true,
  pour: s => .035 * between(s, 60, 98, 10) + .022 * party(s) + .1 * between(s, SLIDE + 1, SLIDE + 23, 5) + .022 * town(s),
  width: s => 9.6 + 4.6 * party(s) - 1 * jungle(s) - .9 * mud(s) + .4 * town(s),
  names: [[14, 'TUBES THIS WAY'], [BARS[0], 'THE BARS'], [BRIDGE - 2, 'MIND YOUR HEAD'], [268, 'THE GREEN BIT'], [338, 'HERE COMES THE RAIN'], [SLIDE - 4, 'THE BANK HAS GONE'], [STREET + 2, 'MUD STREET'], [SALOON - 28, 'LAST ORDERS']],
  RAPIDS: [[272, 330, .9], [340, 404, 1], [SLIDE + 2, STREET - 4, .7], [508, 540, .6], [572, 600, .7]],
  DROPS: [[92, 1.4], [242, 1.5], [280, 1.9], [310, 1.5], [346, 2.3], [386, 1.8], [SLIDE, 2.8], [514, 1.3], [576, 1.5]],
  TRAINS: [{ s: 288, uf: 0, w: 4, n: 3, L: 8.5, A: 1.1 }, { s: 354, uf: 0, w: 4.2, n: 3, L: 9, A: 1.2 }, { s: 394, uf: 0, w: 4.2, n: 2, L: 9, A: 1.15 }, { s: SLIDE + 24, uf: 0, w: 4.4, n: 3, L: 9, A: 1.1 }, { s: 522, uf: 0, w: 4.2, n: 2, L: 8.5, A: .8 }, { s: 584, uf: 0, w: 4.2, n: 2, L: 8.5, A: .9 }],
  HOLES: [{ s: 304, uf: .5, w: 2, k: .85, z: 1.2 }, { s: 364, uf: .5, w: 2.1, k: .9, z: 1.3 }, { s: 402, uf: -.5, w: 2, k: .85, z: 1.2 }],
  BOILS: [{ s: 336, uf: .3, r: 2.8 }, { s: 498, uf: -.2, r: 3.2 }],
  isles: [{ s: 262, uf: .62, r: 2.4, y: -.6 }, { s: 265, uf: .74, r: 1.9, y: -.5, quiet: 1 }, { s: 338, uf: -.72, r: 2.1, y: -.5 }, { s: 412, uf: .7, r: 2.2, y: -.5 }],
  thal: s => .34 * Math.sin(s * .04 + .6) * (1 - .6 * town(s)),
  bare: s => s < 60 || s > BARS[0] && s < BRIDGE + 8 || s > 408,
  side: [-3, -2.2, -1.2, -.3, .05, .4, 1.5, 3, 4.4, 5, 7.6, 11, 17, 26, 40, 60],
  land(s, d, side, bed, bump) {
    const T = town(s), M = mud(s), J = Math.max(jungle(s), M), far = Math.max(0, d - 1.5), jag = bump(s * .28, side * 5 + far * .4) - .5;
    const sand = d < 1.5 ? shore(d, bed, .45) : .45 + .055 * far + 6 * smooth(12, 40, far) * bump(s * .03, side * 4) + jag * Math.min(.5, far * .3);
    const steep = d < 1.5 ? shore(d, bed, .8) : .8 + (3.4 * smooth(.2, 2.6, far + jag) + 5.5 * smooth(5, 15, far + jag * 3)) * (.5 + .7 * bump(s * .06, side * 8)) + .14 * far;
    const wild = mix(sand, steep, J); if (T < .001) return wild;
    // the street: a boardwalk along each side of it, and the yards behind the shops. Then indoors
    const quay = d < -.3 ? -bed : d < .05 ? -bed + (bed + .72) * (d + .3) / .35 : .72 + .02 * d + 5 * smooth(12, 40, far) * bump(s * .04, side * 3), hall = d < .05 ? quay : .72 + (ROOF + .8) * smooth(LEDGE, LEDGE + .6, d);
    return mix(wild, mix(quay, hall, inside(s)), T);
  },
};

// mist with the sun behind it; a turquoise noon; a green tunnel; the monsoon; and an orange evening on brown water
const MIST = { sun: '#ffdf9c', si: 4.6, dir: [14, 17, -16], h1: '#d8e2d0', h2: '#8f8a4e', hi: 1.3, lift: 1.05, env: .6, fog: '#f0d8a8', fn: 34, ff: 240, w1: '#62dcb4', w2: '#14705f', exp: 1, sky: ['#4f9cc8', '#e4d4a8', '#ffe2a4'], cloud: '#fff8e4', puff: 1, rain: 0, shaft: 1 };
const NOON = { sun: '#fff4d2', si: 5.4, dir: [12, 26, -10], h1: '#c4ecf4', h2: '#8a9a48', hi: 1.25, lift: 1, env: .6, fog: '#c6ead8', fn: 46, ff: 270, w1: '#48e0b8', w2: '#0c7c74', exp: 1, sky: ['#1f8fd8', '#7fd0e6', '#dff4d8'], cloud: '#ffffff', puff: .7, rain: 0, shaft: .3 };
const GREEN = { sun: '#fff08c', si: 4.8, dir: [14, 26, -12], h1: '#a4dca8', h2: '#5f6a2a', hi: 1.1, lift: 1.05, env: .5, fog: '#8fc88a', fn: 20, ff: 120, w1: '#52cc94', w2: '#0c4a3a', exp: 1, sky: ['#4aa0a8', '#a4dcaa', '#ecf4a4'], cloud: '#f8fcd8', puff: .5, rain: 0, shaft: 1.5 };
const RAIN = { sun: '#d4e4d4', si: 1.8, dir: [-12, 22, -8], h1: '#9fb8ac', h2: '#5a6048', hi: 1.5, lift: 1.1, env: .55, fog: '#728c80', fn: 14, ff: 100, w1: '#8ab48c', w2: '#2c4a38', exp: 1.02, sky: ['#3a4e4c', '#5c746c', '#8ea296'], cloud: '#52645e', puff: 1.8, rain: 1, shaft: 0 };
// and what the bank does to the colour of it
const SLIP = { ...RAIN, h2: '#7a5a38', fog: '#84807a', w1: '#b88a58', w2: '#5e3c20' };
const DUSK = { sun: '#ff9f48', si: 5, dir: [15, 12, -18], h1: '#c0a0c4', h2: '#a45c2c', hi: 1.3, lift: 1.08, env: .5, fog: '#f0a468', fn: 34, ff: 190, w1: '#d89c5e', w2: '#7a4a26', exp: 1.02, sky: ['#3f4a94', '#e07a72', '#ffc066'], cloud: '#ffb488', puff: .8, rain: 0, shaft: .7 };
const LAMPS = { sun: '#ff9a5a', si: 3.4, dir: [12, 12, -18], h1: '#a08cd8', h2: '#d8804a', hi: 2.2, lift: 1.12, env: .45, fog: '#a05a6a', fn: 24, ff: 150, w1: '#cc8c56', w2: '#6a3e24', exp: 1.05, sky: ['#1c1c50', '#7a3a7c', '#ff8a5a'], cloud: '#a05a80', puff: .7, rain: 0, shaft: .2 };
// indoors: every lamp in the place is on
const INDOORS = { sun: '#ffd28a', si: 4.2, dir: [4, 22, 10], h1: '#ffe6bc', h2: '#d08a4c', hi: 2.9, lift: 1.2, env: .55, fog: '#c07a48', fn: 30, ff: 150, w1: '#e0a868', w2: '#6a4024', exp: 1.2, sky: ['#1c1c50', '#7a3a7c', '#ff8a5a'], cloud: '#a05a80', puff: 0, rain: 0, shaft: 0 };
const light = [[14, MIST], [70, NOON], [232, NOON], [276, GREEN], [326, GREEN], [362, RAIN], [436, RAIN], [456, SLIP], [466, SLIP], [492, DUSK], [566, DUSK], [604, LAMPS], [616, LAMPS], [625, INDOORS], [720, INDOORS]];

function ground(s, d, h) {
  if (inside(s) > .5) return d < 0 ? '#4a3524' : d < LEDGE ? (Math.floor(s * 1.2) % 2 ? '#8a5c38' : '#7c5230') : h > 5 ? '#6a3a26' : '#8a4e30';
  if (town(s) > .5) return d < 0 ? '#54381f' : d < 3.1 ? (Math.floor(s * 1.2) % 2 ? '#a87a4c' : '#9a6e42') : d < 12 ? '#9a6438' : '#6f8a3a';
  if (mud(s) > .4) return d < 1.6 ? '#6a4020' : h > 5 ? '#5f8a3a' : '#a0602e';
  if (d < -.6) return '#5f6a44';
  return jungle(s) > .5 ? (d < 1.2 ? '#6b5638' : h > 4 ? '#4a7a30' : '#3f6a2c') : d < 2.4 ? '#d0b478' : d < 6 ? '#8fb048' : '#6a9a3a';
}

const CANE = '#c9a24e', OLD = '#a07a3c', THATCH = '#b8935a', PINK = '#ff4f9a', TEAL = '#25b8a8', SUNNY = '#ffc832', RED = '#e2432e', CREAM = '#fff2d4';
/** a bar on stilts, facing the water: a deck, a counter, a thatched roof, somebody's hand-painted board and everybody they know */
export const BAR = { w: 3.2, l: 2.3 };
const bar = (c, text, n, i, up) => [box(0, 1, 0, 3.2, .12, 2.3, CANE), ...[[-3, -2.1], [3, -2.1], [-3, 2.1], [3, 2.1]].map(([x, z]) => cyl(x, z > 0 ? .3 : 2.1, z, .13, z > 0 ? 2.6 : 3.4, .13, OLD, z > 0 ? { hard: 1 } : {})),
  box(0, 1.65, -.5, 2.1, .55, .28, c), box(0, 2.24, -.5, 2.25, .07, .4, CANE), box(0, 4.9, -.9, 3.6, .14, 1.35, THATCH, { rx: .42 }), box(0, 4.9, -2.9, 3.6, .14, 1.1, THATCH, { rx: -.5 }), limb([-2.9, 1.6, 2.15], [2.9, 1.6, 2.15], .06, OLD),
  ...(up ? [box(0, 7.1, -.6, 2.2, .1, 1.7, CANE), cone(0, 9.4, -.6, 2.7, .9, 2.3, THATCH, { four: 1 }), ...[-1.9, 1.9].map(x => limb([x, 5, 0], [x, 8.6, 0], .09, OLD))] : []),
  sign(0, 3.72, .45, 2.3, .42, text, c, CREAM), ...at(people(n, i), 0, 1.12, 1.2), ...at(people(2, i + 3), 0, 1.12, -1.4)];
const BARLIST = [[44, -1, 'FIRST BAR'], [66, 1, 'SLOW BAR'], [104, 1, 'LAZY GECKO', 1], [112, -1, 'FIZZY BUCKETS'], [124, 1, 'NO SHOES'], [136, 1, 'STICKY RICE', 1], [142, -1, 'TUBE BAR', 1], [152, -1, 'MANGO TIME'], [160, 1, 'NOT THE LAST BAR', 1], [170, -1, 'BIG FROG', 1], [182, -1, 'SWING HERE'],
  [194, 1, 'BANANA BAR', 1], [194, -1, 'ONE MORE?'], [218, 1, 'SLIPPERY FISH', 1], [226, -1, 'LAST BAR', 1], [262, -1, 'REALLY THE LAST BAR'], [402, -1, 'DRY BAR']];
export { BARLIST };
const COLOURS = [TEAL, PINK, SUNNY, RED, '#4a6fd8', '#7a4fc0'];

const cane = (x, z, h, l, c) => limb([x, 0, z], [x + l, h, z + l * .4], .1, c, { top: .5 });
const bamboo = [cane(0, 0, 8, 1.2, '#8fae3c'), cane(.4, .3, 9.4, -.9, '#7a9c34'), cane(-.4, .2, 7.2, -1.8, '#a4bc4a'), cane(.1, -.4, 8.6, 2, '#86a838'), ball(1.4, 7.6, .4, 1.3, 1.5, 1.2, '#86b83c'), ball(-1.2, 8.6, 0, 1.2, 1.6, 1.2, '#6fa234'), ball(-2, 6.4, .4, 1.1, 1.2, 1, '#94c044'), ball(2, 8.4, -.2, 1.1, 1.2, 1, '#7aac38')];
const banana = [limb([0, 0, 0], [.1, 2.6, 0], .22, '#9aa04a', { top: .7 }), ...[0, 1, 2, 3, 4, 5].map(i => { const a = i * 1.05, x = Math.cos(a), z = Math.sin(a); return limb([.1, 2.5, 0], [x * 1.9, 2.9 - .5 * (i % 3), z * 1.9], .4, i % 2 ? '#6fb43a' : '#4f9a34', { top: .3, flat: 1 }); })];
const giant = [limb([0, -1, 0], [.4, 14, 0], 1, '#7a6a52', { top: .6 }), ...[0, 1, 2, 3].map(i => limb([0, 2, 0], [2.4 * Math.cos(i * 1.57), -.8, 2.4 * Math.sin(i * 1.57)], .5, '#6a5a46', { top: .5 })), ball(.4, 15, 0, 5.2, 2.6, 5, '#3f7f34'), ball(3, 13.4, 1.4, 3, 1.7, 3, '#5a9a3c'), ball(-2.6, 13.8, -1, 3, 1.8, 3, '#4c8c38')];
/** a tower of limestone with a wood on its head. h high, r wide */
const karst = (h, r, c) => [cyl(0, h * .3, 0, r, h * .4, r * .9, c, { top: .86 }), cyl(r * .12, h * .72, 0, r * .8, h * .3, r * .74, c, { top: .62 }), ball(0, h * .12, 0, r * 1.5, h * .16, r * 1.4, '#4f8a3a'), ball(r * .12, h * 1.02, 0, r * .56, h * .08, r * .52, '#5a9a3e'), ball(r * .85, h * .55, 0, r * .4, h * .07, r * .5, '#5a9a3e'), ball(-r * .8, h * .42, r * .2, r * .36, h * .06, r * .5, '#4f8a3a')];
export const TOWERS = [[30, -1, 60, 46, 15], [62, 1, 78, 62, 19], [86, -1, 88, 74, 22], [118, 1, 52, 40, 13], [150, -1, 64, 58, 17], [176, 1, 74, 70, 21], [214, -1, 56, 48, 15], [240, 1, 60, 66, 18], [268, -1, 84, 82, 24], [292, 1, 92, 60, 20], [452, 1, 70, 52, 17], [500, -1, 86, 70, 22], [548, 1, 80, 56, 18], [600, -1, 92, 78, 24], [738, 0, 0, 96, 27]];
export const BALLOONS = [[70, -34, 30, RED], [96, 26, 44, SUNNY], [150, 48, 52, PINK], [560, -40, 40, SUNNY], [610, 30, 48, RED]];
const balloon = c => [ball(0, 6, 0, 4.6, 5.2, 4.6, c), cone(0, .4, 0, 2.6, 1.6, 2.6, c, { rx: Math.PI }), cyl(0, 6, 0, 4.68, .5, 4.68, CREAM), box(0, -3, 0, .7, .5, .7, '#8a5a34')];

// the town: plank shops with fronts taller than they are, a porch each, and the lamps lit
const PLANKS = ['#b4683c', '#c9a068', '#8f5a3a', '#6f9a94', '#d0884a', '#a84a34', '#b8a878'];
const SHOPS = ['NOODLES', 'TUBE HIRE', 'LAUNDRY', 'GUESTHOUSE', 'PANCAKES', 'MOTORBIKES', 'HOT SHOWER', 'BUS TICKETS', 'HAMMOCKS', 'BAGUETTES', 'FOOT MASSAGE', 'GENERAL STORE'];
const shop = (c, w, text, i, lit) => [box(0, 2.1, 0, w, 2.3, 2.2, c), box(0, 5, 2.14, w + .1, 1.35, .14, c), box(0, 6.5, 2.14, w * (i % 2 ? .55 : .8), .32, .14, c), box(0, 6.42, 2.2, w + .25, .1, .2, CREAM), sign(0, 5.1, 2.32, w * .8, .5, text, i % 3 ? CREAM : '#3a2418', i % 3 ? '#8a2a1c' : SUNNY),
  box(0, 3.5, 3.6, w + .05, .08, 1.5, '#7a5238', { rx: .16 }), ...[-1, 1].map(k => cyl(k * (w - .2), 1.7, 4.75, .1, 1.7, .1, '#6a4630')), box(-w * .28, 1, 2.24, .42, .5, .05, '#5a3420'), box(-w * .28 + .9, 1, 2.24, .42, .5, .05, '#5a3420'), box(-w * .28 + .45, 1.6, 2.2, .9, 1.5, .04, '#2a1810'),
  ...(lit ? glow([box(w * .5, 1.8, 2.24, .7, .6, .05, '#ffc860'), ball(-w * .6, 2.9, 4.6, .24, .3, .24, i % 2 ? '#ff7a3a' : '#ffd060'), ball(w * .6, 2.9, 4.6, .24, .3, .24, i % 2 ? '#ffd060' : '#ff5a4a')]) : [box(w * .5, 1.8, 2.24, .7, .6, .05, '#4a5a60')])];
export const ROW = [-1, 1].map(side => { const out = []; for (let s = STREET + 5, i = side > 0 ? 5 : 0; s < SALOON - 7; i++) { const w = 3 + .9 * ((i * 5) % 7) / 6; out.push({ s: s + w, side, w, i, c: PLANKS[(i * 3 + (side > 0 ? 2 : 0)) % 7], text: SHOPS[(i * 5 + (side > 0 ? 1 : 0)) % 12] }); s += 2 * w + (i % 3 === 2 ? 3.4 : .3); } return out; }).flat();
const tuktuk = c => [box(0, .8, -.4, .75, .4, 1.1, c), box(0, .75, 1, .55, .45, .45, c), box(0, 2.1, -.2, .8, .06, 1.4, SUNNY), ...[[-.7, -1.4], [.7, -1.4], [-.7, .8], [.7, .8]].map(([x, z]) => limb([x, 1.1, z], [x, 2.1, z], .04, '#e8e4da')), ...[[-.7, -1], [.7, -1], [0, 1.3]].map(([x, z]) => cyl(x, .35, z, .35, .1, .35, '#1d1d20', { rz: Math.PI / 2 }))];

// ── a water buffalo, up to its chest in the high street and not bothered. It walks toward local +z ──
const HIDE = '#4a4248';
export const BUFFALO = { s: [534, 590], from: [-4.2, 4.2], v: 1.15, turn: 1.6, w: 1.15, h: .95, l: 1.75 };
const buffalo = [ball(0, .35, 0, BUFFALO.w, BUFFALO.h, BUFFALO.l, HIDE, { hard: 1 }), ball(0, .75, 1.85, .5, .5, .75, HIDE, { hard: 1 }), ball(0, .6, 2.45, .36, .32, .36, '#6a5e62'), ...[-1, 1].flatMap(k => [limb([k * .35, 1.1, 1.75], [k * 1.15, 1.25, 1.5], .15, '#d8cdb4', { top: .8 }), limb([k * 1.15, 1.25, 1.5], [k * 1.35, 1.65, 1], .12, '#d8cdb4', { top: .3 }), ball(k * .3, .95, 2.25, .09, .1, .09, '#15151c')]), limb([0, .7, -1.7], [.2, -.1, -2.1], .07, HIDE)];

const WALL = '#8f4e30';
export default {
  id: 'vang-vieng', name: 'Vang Vieng', short: 'Vang Vieng', place: 'Nam Song, Laos', sign: 'TUBES THIS WAY', bank: '#ff4f9a',
  brief: 'Bars, bamboo and rope swings, and a muddy street with a saloon at the end of it.',
  course, light, ground, stones: '#8f9a90', moss: 2.4, pads, decks, ropes, doors: [{ s: SALOON + 1.6, w: 8.6, gap: 8.75, y: 2.5, h: 2.1, m: 10 }],
  look: () => import('./vang-vieng-look.js?v=58'),
  noArch: [[36, 56], [128, 144], [176, 192], [BRIDGE - 5, BRIDGE + 5], [426, STREET], [SALOON - 6, 680]],

  dress(R) {
    const marks = [], bank = (s, side, d, yaw, parts, o) => marks.push({ s, side, d, yaw: -side * yaw, parts, ...o });
    // the bars. Their front legs are in the river
    BARLIST.forEach(([s, side, text, up], i) => bank(s, side, 1.7, Math.PI / 2, bar(COLOURS[i % 6], text, 3 + i % 3, i, up), { wet: 1, reach: 4, bar: i }));
    // the gantries the decks hang from: four legs in the water, two beams and a flag
    for (const d of decks) { const H = 8.3, w = 3.7; marks.push({ s: d.s, u: d.u, gantry: 1, reach: 6, parts: [...[-1, 1].flatMap(k => [...[-1, 1].map(j => cyl(k * (w + .5), 2.6, j * 2.4, .17, 6, .17, OLD, { hard: 1 })), limb([k * (w + .5), 5.6, -2.4], [k * (w + .5), 5.6, 2.4], .12, CANE), limb([k * (w + .5), 1.6, -2.4], [k * (w + .5), 5.6, 2.4], .08, CANE)]), ...[-1, 1].map(j => limb([-w - 1.2, H + .1, j * 1.4], [w + 1.2, H + .1, j * 1.4], .2, CANE)), ...[-1, 1].map(k => limb([k * (w + .5), H, -2.6], [k * (w + .5), H, 2.6], .16, OLD)),
      sign(0, H + 1, 1.5, 2.2, .5, 'SWING!', PINK, CREAM)] });
      for (const k of [-1, 1]) marks.push({ s: d.s, u: d.u + k * 4.2, y: -6, parts: [box(0, 0, 0, .1, .1, .1, '#fff', { hard: 1, hide: 1 })], r: 1 }); }
    // the footbridge: planks on thin legs, and people on it
    { const hw = R.halfW(BRIDGE); marks.push({ s: BRIDGE, u: 0, bridge: 1, reach: 8, parts: [box(0, 4.6, 0, hw + 5, .14, 1, CANE), ...[-1, 1].flatMap(j => [limb([-hw - 5, 5.7, j], [hw + 5, 5.7, j], .06, OLD)]), ...Array.from({ length: 9 }, (_, i) => limb([(i / 4 - 1) * (hw + 4), 4.6, 1], [(i / 4 - 1) * (hw + 4), 5.7, 1], .05, OLD)), ...[-1, 1].flatMap(k => [-1, 1].map(j => cyl(k * (hw - 3.2), 1.2, j * .9, .16, 3.6, .16, OLD, { hard: 1 }))), ...at(people(5, 4), 1.5, 4.7, 0)] });
      for (const k of [-1, 1]) marks.push({ s: BRIDGE, u: k * (hw - 3.2), y: -6, parts: [box(0, 0, 0, .1, .1, .1, '#fff', { hard: 1, hide: 1 })], r: .7 }); }
    // strings of flags over the bars, and lamps over the street
    for (let s = 102, i = 0; s < 236; s += 13, i++) { if (decks.some(d => Math.abs(d.s - s) < 6)) continue; const w = R.halfW(s), y = t => 8.2 - 2.4 * (1 - t * t); marks.push({ s, u: 0, flags: i, parts: [...[-.75, -.25, .25, .75].map(t => limb([(w + 1) * (t - .25), y(t - .25), 0], [(w + 1) * (t + .25), y(t + .25), 0], .03, CREAM)), ...Array.from({ length: 13 }, (_, j) => { const t = (j - 6) / 6.6; return cone((w + 1) * t, y(t) - .4, 0, .3, .36, .04, COLOURS[(i + j) % 6], { rx: Math.PI }); })] }); }
    for (let s = STREET + 10, i = 0; s < SALOON - 4; s += 11, i++) { const w = R.halfW(s) + 1, y = t => 6.6 - 1.3 * (1 - t * t); marks.push({ s, u: 0, lamps: i, parts: [...[-.75, -.25, .25, .75].map(t => limb([w * (t - .25), y(t - .25), 0], [w * (t + .25), y(t + .25), 0], .03, '#3a2a24')), ...glow([-.72, -.36, 0, .36, .72].map((t, j) => ball(w * t, y(t) - .4, 0, .3, .36, .3, [RED, SUNNY, '#ff7a3a', PINK][(i + j) % 4])))] }); }
    // the town
    for (const h of ROW) marks.push({ s: h.s, side: h.side, d: 5.4, yaw: -h.side * Math.PI / 2, shop: h.i, parts: shop(h.c, h.w, h.text, h.i, h.s > 545) });
    marks.push({ s: STREET + 1, u: 0, gate: 1, reach: 8, parts: [...[-1, 1].map(k => cyl(k * (R.halfW(STREET + 1) + .9), 3.4, 0, .26, 4.4, .26, '#7a4a30')), limb([-R.halfW(STREET + 1) - 1.6, 7.7, 0], [R.halfW(STREET + 1) + 1.6, 7.7, 0], .24, '#7a4a30'), sign(0, 6.7, .1, 4.6, .7, 'MUD STREET', '#5a3018', SUNNY)] });
    [[496, 1, RED], [543, -1, TEAL], [588, 1, '#4a6fd8']].forEach(([s, side, c]) => marks.push({ s, side, d: 1.7, yaw: .3 * side, tuktuk: 1, parts: tuktuk(c) }));
    for (const [s, side, n] of [[508, -1, 4], [530, 1, 3], [562, -1, 4], [580, 1, 4], [608, -1, 5], [616, 1, 5]]) bank(s, side, 1.5, Math.PI / 2, people(n, s));
    // the saloon: a front across the whole street, a room behind it, and the finish line inside
    { const hw = R.halfW(SALOON), w = hw + 5; marks.push({ s: SALOON, u: 0, saloon: 1, reach: 30, parts: [...[-1, 1].flatMap(k => [box(k * (hw + 3), 4.2, 0, 2.9, 5, .5, WALL), box(k * (hw + .3), 3, .2, .35, 4, .7, '#5a2e1c'), box(k * (hw + 3), 3.2, .56, 1.1, 1.2, .06, '#ffc860', { glow: 1 })]),
      box(0, 9.4, 0, w, 2.5, .5, WALL), box(0, 12.4, 0, w * .62, 1, .45, WALL), box(0, 11.9, .3, w + .3, .2, .5, CREAM), box(0, 13.5, .3, w * .62 + .3, .2, .5, CREAM), box(0, 6.8, .8, w + .2, .16, .9, '#5a2e1c'), sign(0, 9.4, .56, 6.4, 1.35, 'SALOON', '#3a1a10', SUNNY), sign(0, 12.4, .5, 4.6, .55, 'THE MUDDY BUFFALO', WALL, CREAM), ...glow(Array.from({ length: 11 }, (_, i) => ball((i - 5) * 1.32, 11.1, .7, .16, .16, .16, i % 2 ? SUNNY : '#ff7a3a')))] });
      for (let s = SALOON + 5, i = 0; s < 676; s += 8, i++) { const H = R.halfW(s) + LEDGE; marks.push({ s, u: 0, hall: i, reach: 10, parts: [box(0, ROOF + 1, 0, H + .6, .5, 4.3, '#5a3222'), box(0, ROOF + .2, 0, H + .4, .35, .4, '#7a4a2e'), ...[-1, 1].flatMap(k => [box(k * (H - .1), 3.4, 0, .2, 1.1, 2.6, '#c98a4c'), ...glow([ball(k * (H - .8), 5.6, 0, .3, .38, .3, '#ffd070')])]), ...(i % 2 ? [] : [...glow([-1.5, -.5, .5, 1.5].map(x => ball(x * 1.4, ROOF - 2.4, 0, .24, .3, .24, '#ffd88a'))), limb([-2.6, ROOF - 2.7, 0], [2.6, ROOF - 2.7, 0], .12, '#6a4630'), limb([0, ROOF - 2.7, 0], [0, ROOF, 0], .05, '#3a2a24')])] }); }
      marks.push({ s: 672, u: 0, back: 1, reach: 20, parts: [box(0, 5, 0, 13, 6.5, .5, '#7a3e28'), sign(0, 5, .56, 4.6, .8, 'SAME AGAIN?', '#3a1a10', SUNNY)] });
      for (const [s, side] of [[632, -1], [640, 1], [648, -1], [656, 1]]) bank(s, side, 2.2, Math.PI / 2, [cyl(0, .5, .6, .7, .06, .7, '#a8703c'), cyl(0, .25, .6, .12, .25, .12, '#5a3420'), ...people(4, s)]); }
    // the towers of stone, and what floats past them of a morning
    for (const [s, side, d, h, r] of TOWERS) marks.push({ s, ...(side ? { side, d } : { u: 0, wet: 0 }), y: side ? -8 : -14, tower: 1, reach: 90, parts: karst(h, r, '#a9ab98') });
    for (const [s, u, y, c] of BALLOONS) marks.push({ s, u, y, balloon: 1, reach: 90, parts: balloon(c) });
    return { marks, scatter: [
      { parts: bamboo, to: STREET - 6, every: 7, d: [5, 15], k: [.7, 1.2], chance: .6, sway: 1 },
      { parts: banana, to: STREET - 6, every: 5, d: [4, 13], k: [.8, 1.5], chance: .6, sway: 1 },
      { parts: giant, from: 252, to: STREET - 8, every: 9, d: [6, 22], k: [.7, 1.3], chance: .75 },
      { parts: fern('#5fa03c'), from: 254, to: STREET - 8, every: 2.4, d: [.6, 6], k: [.7, 1.4], chance: .7, low: 1, sway: 1 },
      { parts: reeds('#8fae48'), to: BARS[1], every: 3.4, d: [.2, 1.4], k: [.6, 1.1], chance: .4, low: 1, sway: 1 },
      { parts: bush('#5a9a38'), to: STREET - 8, every: 5, d: [6, 24], k: [.8, 1.8], chance: .7, low: 1 },
      { parts: giant, from: STREET, to: SALOON - 6, every: 13, d: [16, 34], k: [.5, .9], chance: .8 },
      { parts: stone('#9aa090'), from: 256, to: SLIDE, every: 6, d: [.4, 3], k: [.6, 1.3], chance: .5, low: 1 },
    ] };
  },

  pieces(R) {
    // bars that slipped their moorings
    const afloat = [[88, -4, .3, 'fizzy'], [121, 4.4, -.4, 'grill'], [148, 2, .5, 'music'], [172, -3.4, .3, 'hammock'], [200, -.6, -.3, 'fizzy'], [228, 4.8, .4, 'grill'], [508, 3.6, -.3, 'table'], [572, -3.4, .3, 'piano']]
      .map(([s, u, yaw, look], i) => ({ s, u, yaw, look, folk: 1, hx: 1.7, hy: .32, hz: 1.5, m: 46, hold: .4, drift: .6, to: s + 20, parts: [box(0, .08, 0, 1.7, .22, 1.5, CANE), box(0, .75, -.4, 1.1, .42, .3, COLOURS[i % 6]), limb([-1.4, .3, -1.2], [-1.4, 2.7, -1.2], .07, OLD), limb([1.4, .3, -1.2], [1.4, 2.7, -1.2], .07, OLD), box(0, 2.75, -.8, 1.8, .1, 1, THATCH, { rx: .2 }), ...at(people(2, i), 0, .3, .5)] }));
    // over to the other side, think about it, and back
    const { from, v, turn } = BUFFALO, bodies = BUFFALO.s.map((s, i) => { const h = heading(R, s), W = Math.abs(from[i]), go = 2 * W / v, lap = 2 * (go + turn), side = Math.sign(from[i]);
      return { parts: buffalo, i, r: 2.3, pose(tau, a) { const t = (tau + i * 2.7) % lap, back = t >= lap / 2, q = back ? t - lap / 2 : t, u = side * (back ? -1 : 1) * W * (1 - 2 * clamp(q / go, 0, 1)), dir = -side * (back ? -1 : 1), spin = smooth(go, go + turn, q) * Math.PI;
        a.x = R.cx(s) + u * Math.cos(h); a.z = -s - u * Math.sin(h); a.y = R.surfY(s) - .1 + .06 * Math.sin(tau * 2.6 + i); a.yaw = h + dir * Math.PI / 2 + spin; a.pitch = .03 * Math.sin(tau * 5.2); a.roll = 0; } }; });
    return { afloat, moving: [{ id: 'buffalo', s: 560, always: 1, until: 60, bodies }] };
  },
};
