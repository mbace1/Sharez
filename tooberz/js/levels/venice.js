// VENICE — the last night of carnival. Blue dusk on the small canals, bridges low enough to take your hat, the gondolas
// coming home the wrong way up the Grand Canal, a party on the piazza, and fireworks over the lagoon.
import { box, ball, cyl, cone, limb, sign, glow, smooth, walk, heading, clamp, mix } from '../parts.js?v=53';
import { partyPool, withPool } from '../pool.js?v=53';
import { people } from './kit.js?v=53';
const POOL = partyPool({ name: 'CARNIVAL', wear: 'pike', s: 408, to: 450, hw: 13, pour: .045, pads: [[415, -5.6], [423.5, -3.6]], giant: 432, train: 414, waves: 2, treats: [[430, 6], [430, 8.4]], boats: [[438, 9.5, .1]] });

const CANAL = [[34, 58, -.5], [84, 108, .86], [130, 154, -.7], [182, 206, .8], [230, 254, -.72], [318, 344, .55], [368, 392, -.5], [470, 494, .7], [510, 534, -.44]];
const TURN = s => CANAL.reduce((n, [a, b, k]) => n + k * smooth(a, b, s), 0), wide = s => Math.sqrt(1 + TURN(s) ** 2);
/** low bridges: metres down the river. BIG is the one with the shops on it, MASK is whoever is hosting */
export const LOWS = [72, 121, 169, 218], BIG = 352, MASK = 504, GRAND = [262, 340];
const grand = s => smooth(GRAND[0] - 14, GRAND[0] + 6, s) * (1 - smooth(GRAND[1], GRAND[1] + 14, s));

const course = withPool({
  LENGTH: 610, ...walk(TURN, 610),
  fall: [.013, .08], current: [4.5, 11.4], chop: [.05, .25], bed: 3, squeeze: 1.2, rocky: 0, bends: true,
  width: s => (7.7 + 2.9 * grand(s) + 4.4 * smooth(556, 584, s)) * wide(s),
  names: [[14, 'RIO PICCOLO'], [62, 'MIND YOUR HEAD'], [196, 'RIO DEI GATTI'], [262, 'THE GRAND CANAL'], [342, 'THE BIG BRIDGE'], [492, 'THE HOST'], [548, 'THE LAGOON']],
  RAPIDS: [[88, 134, .8], [178, 236, .95], [262, 322, .6], [354, 402, .95], [470, 500, .85], [530, 572, .9]],
  // water gates, one lower than the last: the tide is a long way out tonight
  DROPS: [[92, 1.7], [146, 1.5], [184, 2.2], [240, 1.5], [360, 2.6], [472, 1.6], [489, 1.4], [534, 2.5]],
  TRAINS: [{ s: 100, uf: 0, w: 4, n: 2, L: 8.5, A: .95 }, { s: 192, uf: 0, w: 4.2, n: 2, L: 9, A: 1.15 }, { s: 276, uf: 0, w: 5, n: 4, L: 10, A: .8 }, { s: 368, uf: 0, w: 4.2, n: 3, L: 9, A: 1.25 }, { s: 542, uf: 0, w: 5, n: 3, L: 9.5, A: 1.2 }],
  HOLES: [{ s: 153, uf: .45, w: 2, k: .85, z: 1.2 }, { s: 248, uf: -.45, w: 2, k: .85, z: 1.2 }, { s: 392, uf: .45, w: 2, k: .85, z: 1.2 }],
  BOILS: [{ s: 206, uf: .3, r: 2.6 }, { s: 384, uf: -.3, r: 2.6 }],
  // the feet of the bridges: what makes everybody want the middle
  isles: LOWS.flatMap(s => [-1, 1].map(k => ({ s, u: k * 5.1 * wide(s), r: 1.25, y: -.3, hide: 1 }))),
  bare: () => true,
  side: [-3, -2.2, -1.4, -.3, .05, .5, 1.2, 2.1, 3.4, 5, 7.6, 12, 18, 28, 44],
  land(s, d, sd, bed) {
    const town = d < -1.4 ? -bed : d < -.3 ? -bed + (bed - 1.2) * smooth(-1.4, -.3, d) : d < .05 ? -1.2 + 6.4 * (d + .3) / .35 : 5.2, k = smooth(566, 569, s); if (!k) return town;
    return mix(town, d < -.3 ? town : d < .05 ? -1.2 + 2 * (d + .3) / .35 : d < 6 ? .8 : .8 - 4 * smooth(6, 8, d), k);      // the lagoon: a quay each side, and the open water behind it
  },
}, POOL);

const DUSK = { sun: '#ffc48a', si: 3, dir: [-16, 11, -14], h1: '#a9b4e0', h2: '#c08a6a', hi: 1.4, lift: 1.1, env: .55, fog: '#a584b8', fn: 30, ff: 165, w1: '#4fb8c4', w2: '#1d3f78', exp: 1.02, sky: ['#27306e', '#7f63ae', '#ffa988'], cloud: '#e59ab0', puff: 1, rain: 0, shaft: .2 };
const BLUE = { sun: '#c4d4ff', si: 2.1, dir: [12, 20, -12], h1: '#8398d8', h2: '#b87a50', hi: 1.5, lift: 1.15, env: .5, fog: '#2f3f7c', fn: 26, ff: 145, w1: '#3aa6c2', w2: '#142a66', exp: 1.05, sky: ['#0e1840', '#243a7c', '#6f78c0'], cloud: '#5a68a8', puff: .8, rain: 0, shaft: 0 };
const GOLD = { sun: '#ffc27a', si: 2.3, dir: [10, 16, -14], h1: '#8a90d0', h2: '#e0944a', hi: 1.55, lift: 1.15, env: .55, fog: '#4b3a78', fn: 26, ff: 150, w1: '#3cb4bc', w2: '#1a2a68', exp: 1.06, sky: ['#121640', '#3d3480', '#d88a72'], cloud: '#8a5a94', puff: .7, rain: 0, shaft: 0 };
const light = [[30, DUSK], [150, DUSK], [262, BLUE], [380, BLUE], [420, GOLD], [500, GOLD], [560, BLUE], [690, BLUE]];

const WALLS = ['#d98a6a', '#e8c48a', '#c9756a', '#f0dcc0', '#b8a0a8', '#d4a24e', '#a8b4b0'], LIT = '#ffd27a', CREAM = '#f4ead6';
const ROW = [-1, 1].map(sd => { const list = []; for (let s = 6, i = sd > 0 ? 3 : 0; s < 650; i++) { const w = 3.3 + 1.1 * ((i * 5) % 7) / 6, mid = s + w / wide(s); list.push({ s, i, w, mid, c: WALLS[(i * 3 + (sd > 0 ? 2 : 0)) % 7] }); s += 2 * w / wide(s) + .15; } return list; });
const paintAt = (s, sd) => (ROW[sd > 0 ? 1 : 0].findLast(q => q.s <= s) || ROW[0][0]).c;
const ground = (s, d, h, sd) => s > 567 && d > -1 ? '#a89a90' : d < -1 ? '#3a4660' : h > 5 && d > 1.4 ? '#a8583e' : h < .35 ? '#4f5a50' : paintAt(s, sd);
const at = (list, dx, dy, dz) => list.map(p => ({ ...p, x: p.x + dx, y: p.y + dy, z: p.z + dz }));

// the plain ones: Compatible 3D draws these, and so does everybody's physics
const front = (c, w, n, i) => { const H = 2.6 + n * 2.7, out = [box(0, H / 2 - 1.2, 0, w, H / 2 + 1.2, 2.4, c), box(0, H + .1, .2, w + .15, .16, 2.6, CREAM), box(0, .35, 2.42, w, .25, .06, '#5a6a58'), box(0, H + .9, 0, w * .98, .8, 1.9, '#a8583e', { rx: .3 }), box(0, .8, 2.44, .7, 1.1, .05, '#3a4a44')];
  for (let f = 0; f < n; f++) for (const x of w > 3.6 ? [-w * .6, 0, w * .6] : [-w * .45, w * .45]) { const on = (i * 7 + f * 3 + Math.round(x)) % 3; out.push(...(on ? glow([box(x, 3.7 + f * 2.7, 2.43, .46, .85, .05, LIT)]) : [box(x, 3.7 + f * 2.7, 2.43, .46, .85, .05, '#2c3a58')]), cone(x, 4.85 + f * 2.7, 2.4, .5, .3, .08, CREAM)); } return out; };
const bridge = (w, y, c) => { const n = 9, out = []; for (let i = 0; i < n; i++) { const t = (i + .5) / n * 2 - 1; out.push(box(t * w, y + .1 + 1.1 * (1 - t * t), 0, w / n + .06, .42, 1.5, c)); for (const z of [-1.35, 1.35]) out.push(box(t * w, y + .95 + 1.1 * (1 - t * t), z, w / n + .04, .42, .13, CREAM)); } for (const x of [-w * .55, w * .55]) out.push(limb([x, y + 1, 1.4], [x, y + 2.7, 1.4], .07, '#2b3040'), ...glow([ball(x, y + 2.8, 1.4, .26, .3, .26, LIT)])); return out; };
const pole = (a, b) => [limb([0, -3, 0], [0, 3.1, 0], .13, a), ...[.4, 1.1, 1.8, 2.5].map(y => cyl(0, y, 0, .15, .16, .15, b)), ball(0, 3.2, 0, .2, .2, .2, '#ffcf4a')];
// a gondola, its bow to local -z
const gondola = c => [box(0, .16, 0, .66, .3, 2.5, '#17181f', { hard: 1 }), box(0, .3, -3, .32, .28, .8, '#17181f', { rx: -.35, hard: 1 }), box(0, .3, 3, .32, .28, .8, '#17181f', { rx: .35, hard: 1 }), box(0, .95, -3.7, .06, .55, .16, '#dfe6ee'), box(0, .55, .4, .5, .26, .62, c), limb([.2, .4, 2.1], [.2, 1.3, 2.1], .2, '#fbf1dc'), ball(.2, 1.72, 2.1, .25, .27, .25, '#f0b890'), cyl(.2, 1.98, 2.1, .4, .04, .4, '#f0d08a'), limb([.6, 2, 2.2], [1.5, -.6, 2.9], .05, '#8a5a34'), ...glow([ball(0, 1.05, -2.6, .2, .24, .2, LIT)])];
const stall = c => [box(0, .1, 0, 1.6, .22, 1, '#6a4a34'), box(0, .65, .5, 1.35, .32, .3, c), box(0, 2.7, 0, 1.6, .1, 1.1, c), limb([-1.45, 0, 0], [-1.45, 2.7, 0], .05, CREAM), limb([1.45, 0, 0], [1.45, 2.7, 0], .05, CREAM), ball(0, 1.45, -.3, .3, .34, .3, '#f0b890'), box(0, .85, -.3, .32, .4, .24, CREAM), ...glow([ball(-1.1, 2.3, 1, .2, .24, .2, LIT), ball(1.1, 2.3, 1, .2, .24, .2, LIT)])];

export default {
  id: 'venice', look: () => import('./venice-look.js?v=53'), ropes: [{ s: 52, u: 1.8, side: 1, tree: 'hoist', c: '#5a3a3a', leaf: '#2f3a44' }], noArch: [...LOWS.map(s => [s - 9, s + 9]), [GRAND[0] + 16, 329], [BIG - 9, 364], [MASK - 9, MASK + 9], POOL.shut], name: 'Venice', short: 'Venice', place: 'Italy, on the last night of carnival', sign: 'VENICE', bank: '#ffb03a',
  brief: 'The last night of carnival. Sit down for the low bridges, mind the gondolas coming the other way, and stay for the fireworks.',
  pool: POOL, pads: POOL.pads, course, light, ground, fronts: () => true, stones: '#5f6a80', moss: 9, flat: 1, low: LOWS.map(s => ({ s })),

  dress(R) {
    const marks = [], hw = s => R.halfW(s) / wide(s);
    for (const sd of [-1, 1]) for (const { i, w, mid, c } of ROW[sd > 0 ? 1 : 0]) if (mid < 566) marks.push({ s: mid, side: sd, d: 2.4 * wide(mid) - .3, wet: 1, yaw: -sd * Math.PI / 2, reach: 6, parts: front(c, w, 2 + (i * 3) % 3, i) });
    for (const s of LOWS) marks.push({ s, u: 0, reach: 12, parts: [...bridge(hw(s) + .6, 2.6, '#c9b8a4'), ...[-1, 1].map(k => box(k * 5.1, .9, 0, 1, 2, 1.3, '#a8998a'))] });
    marks.push({ s: BIG, u: 0, reach: 20, parts: [...bridge(hw(BIG) + 1, 6.4, CREAM).map(p => ({ ...p, sz: p.sz * 1.8 })), ...[-.62, -.31, 0, .31, .62].flatMap(t => [box(t * hw(BIG), 10.2 + 1.2 * (1 - t * t), 0, 1.3, 1.5, 1.6, CREAM), ...glow([box(t * hw(BIG), 10 + 1.2 * (1 - t * t), 1.62, .8, 1, .05, LIT)])]), sign(0, 8, 2.9, 3.4, .5, 'PONTE GRANDE', CREAM, '#8a2a3a')] });
    marks.push({ s: MASK, u: 0, reach: 20, parts: [ball(0, 10.5, -.6, 6.4, 4, 1.2, CREAM), ...[-1, 1].flatMap(k => [box(k * 6.6, 4, -.6, 1.6, 5, 1, CREAM), ball(k * 2.5, 10.8, .4, 1.4, .8, .5, '#17181f'), ...glow([ball(k * 2.5, 10.8, .7, .5, .5, .3, LIT)]), cone(k * 5, 16, -.6, 2, 3, 1, k > 0 ? '#c9304a' : '#2f6fc0'), ball(k * 5, 19.2, -.6, .6, .6, .6, '#ffcf4a')])] });
    for (let s = 26, i = 0; s < 560; s += 15, i++) if (!LOWS.some(b => Math.abs(b - s) < 5) && Math.abs(s - BIG) > 6) for (const sd of [-1, 1]) marks.push({ s: s + sd * 2, side: sd, d: -.5, wet: 1, parts: pole(...[['#d9304a', '#fbf1dc'], ['#2f6fc0', '#fbf1dc'], ['#fbf1dc', '#2c9a6a']][(i + (sd > 0 ? 1 : 0)) % 3]) });
    for (let s = 30, i = 0; s < 560; s += 21, i++) { if (LOWS.some(b => Math.abs(b - s) < 6) || Math.abs(s - BIG) < 9 || Math.abs(s - MASK) < 9) continue; const w = hw(s), y = t => 7.2 - 1.1 * (1 - t * t); marks.push({ s, u: 0, parts: [...[-.75, -.25, .25, .75].map(t => limb([w * (t - .25), y(t - .25), 0], [w * (t + .25), y(t + .25), 0], .03, '#2b3040')), ...glow([-.7, -.42, -.14, .14, .42, .7].map((t, j) => ball(w * t, y(t) - .3, 0, .22, .3, .22, ['#ffb03a', '#ff7a5a', '#ffe08a'][(i + j) % 3])))] }); }
    for (let s = 574, i = 0; s < 646; s += 6, i++) for (const sd of [-1, 1]) marks.push({ s, side: sd, d: 2.4, yaw: -sd * Math.PI / 2, parts: people(5, i * 3 + sd + 1) });
    return { marks, scatter: [] };
  },

  pieces(R) {
    // the gondolas are going home, and home is behind you: three of them, up the canal one after the other, weaving
    const [A, B] = [GRAND[0] + 16, 330], WARN = 2.6, V = 3.4, GAP = 13, RUN = (B - A + 2 * GAP) / V + WARN + 1, pose = n => (t, a, run) => {
      const k = Math.max(0, t - WARN), s = B - 6 - V * k + n * GAP, on = s < B - 4 && s > A + 2 && t > 0, hw = R.halfW(clamp(s, A, B)) - 2.6, u = hw * .72 * Math.sin(s * .062 + n * 2.1 + run * 1.7), du = hw * .72 * .062 * Math.cos(s * .062 + n * 2.1 + run * 1.7);
      a.x = R.cx(s) + u; a.z = -s; a.y = R.surfY(s) + .12 + .07 * Math.sin(t * 2.2 + n) - (on ? 4 * (1 - smooth(A + 2, A + 8, s)) + 4 * smooth(B - 9, B - 4, s) : 40); a.yaw = Math.PI + heading(R, s) - Math.atan(du); a.pitch = .03 * Math.sin(t * 1.9 + n); a.roll = .05 * Math.sin(t * 1.4 + n * 2); };
    const afloat = [[104, 3.2, .4, 'boat', .7, 2.6, 20, '#c9304a'], [134, -3.2, -.4, 'masks', 1.6, 1, 22, '#7a4fb0'], [200, 3.2, .3, 'boat', .7, 2.6, 22, '#2f6fc0'], [226, -3.2, .4, 'lemons', 1.6, 1, 20, '#ffcf4a'], [380, 3.2, -.3, 'band', 1.7, 1.3, 24, '#c9304a'], [474, -3.2, .3, 'boat', .7, 2.6, 22, '#2c9a6a'], [546, 4, -.4, 'masks', 1.6, 1, 22, '#c9304a']]
      .map(([s, u, yaw, look, hx, hz, far, c]) => ({ s, u, yaw, look, hx, hy: .3, hz, m: look === 'boat' ? 34 : 40, parts: look === 'boat' ? at(gondola(c), 0, -.1, 0) : stall(c), hold: .3, drift: .6, to: s + far, folk: 1, c }));
    return { afloat, moving: [{ id: 'gondola', s: A, wake: 40, every: RUN, until: B - A + 6, warn: WARN, bodies: [0, 1, 2].map(n => ({ parts: gondola(['#c9304a', '#2f6fc0', '#2c9a6a'][n]), r: 2.4, pose: pose(n) })) }] };
  },
};
