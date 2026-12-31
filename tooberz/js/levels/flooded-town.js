// PORTOFINO (flooded-town in the code, and in everybody's saved times) — the river has taken the high street. Eight tight corners, three flights of steps,
// a storm half way and every neon sign still on at the end.
import { box, ball, cyl, cone, limb, sign, at, hard, glow, smooth, near, walk, heading, clamp, mix } from '../parts.js?v=57';
import { partyPool, withPool } from '../pool.js?v=57';
// the bend before it throws everybody to the left at 13 m/s: that is where the boards are, and the loot is as far down on the right as it will go
const POOL = partyPool({ name: 'LA FESTA', wear: 'dragon', s: 460, to: 501, hw: 13, pour: .045, pads: [[467, -5.6], [475.5, -3.6]], giant: 484.5, train: 466, waves: 2, treats: [[482, 6], [482, 8.4]], boats: [[490, 9.5, .1]] });
import { between, people } from './kit.js?v=57';
import { passed } from '../pieces.js?v=57';

const STREET = [[42, 66, .42], [100, 128, -.84], [148, 174, .68], [228, 252, -.6], [300, 326, .8], [364, 390, -.92], [438, 464, .86], [520, 548, -.4]];
const TURN = s => STREET.reduce((n, [a, b, k]) => n + k * smooth(a, b, s), 0), wide = s => Math.sqrt(1 + TURN(s) ** 2);
// the crossing is flat from wall to wall; the steps down to it hide behind the corner houses
export const JUNCTION = 281, SHED = 15.5, roadAt = d => -1.2 + 1.45 * smooth(-.3, 2.2, d) + .03 * Math.max(0, d);
const side = s => smooth(JUNCTION - 9, JUNCTION - 7.2, s) * (1 - smooth(JUNCTION + 7.2, JUNCTION + 9, s));
export const CARS = [[78, .55], [140, -.5], [190, .5], [336, -.55], [400, .5], [512, .55]];

const course = withPool({
  LENGTH: 600, ...walk(TURN, 600),
  fall: [.014, .085], current: [4.3, 11.6], chop: [.05, .27], bed: 3, squeeze: 1.2, rocky: 0, bends: true,
  width: s => (7.9 + 4.4 * Math.exp(-(((s - JUNCTION) / 12) ** 2)) + 2 * smooth(552, 576, s)) * wide(s),
  names: [[14, 'VIA BASSA'], [84, 'PESCHERIA'], [194, 'LA SCALINATA'], [262, 'PIAZZA DEL TRAM'], [340, 'PONTE ALTO'], [408, 'MORE STEPS'], [504, 'VIA NEON']],
  RAPIDS: [[86, 134, .8], [196, 246, .95], [340, 396, 1], [408, 462, .9], [502, 566, .8]],
  // three flights of steps, and two weirs where a wall gave way
  DROPS: [[92, 1.8], [198, 1.4], [206, 1.4], [214, 1.4], [346, 2.6], [410, 1.4], [418, 1.4], [426, 1.4], [504, 2.4], [560, 1.6]],
  TRAINS: [{ s: 100, uf: 0, w: 4, n: 3, L: 8.5, A: 1 }, { s: 222, uf: 0, w: 4.2, n: 3, L: 9, A: 1.2 }, { s: 354, uf: 0, w: 4.2, n: 4, L: 9, A: 1.3 }, { s: 434, uf: 0, w: 4.2, n: 3, L: 9, A: 1.15 }, { s: 512, uf: 0, w: 4.2, n: 2, L: 9, A: 1.1 }],
  HOLES: [{ s: 122, uf: -.45, w: 2, k: .85, z: 1.2 }, { s: 244, uf: .45, w: 2, k: .85, z: 1.2 }, { s: 384, uf: .45, w: 2, k: .9, z: 1.3 }, { s: 456, uf: -.45, w: 2, k: .85, z: 1.2 }],
  BOILS: [{ s: 170, uf: -.3, r: 2.6 }, { s: 322, uf: .3, r: 2.6 }],
  isles: CARS.map(([s, uf]) => ({ s, uf, r: 1.7, y: -.5, hide: 1 })),
  bare: () => true,
  side: [-3, -2.2, -1.4, -.3, .05, .5, 1.2, 2.1, 3.4, 5, 7.6, 12, 18, 28, 44],
  land(s, d, sd, bed, bump) {
    const wall = d < -1.4 ? -bed : d < -.3 ? -bed + (bed - 1.2) * smooth(-1.4, -.3, d) : d < .05 ? -1.2 + 6.4 * (d + .3) / .35 : 5.2;
    const road = d < -.3 ? wall : roadAt(d);
    return mix(wall, road, side(s));
  },
}, POOL);

const SUNNY = { sun: '#fff0c4', si: 5, dir: [10, 26, -12], h1: '#bfe0fa', h2: '#c98a5a', hi: 1.25, lift: 1, env: .6, fog: '#cfe4ea', fn: 40, ff: 190, w1: '#5fd4c8', w2: '#15627a', exp: 1, sky: ['#3f9ae0', '#9fd2f0', '#e8f2e4'], cloud: '#ffffff', puff: .7, rain: 0, shaft: .3 };
const STORM = { sun: '#c4d2e8', si: 1.7, dir: [-12, 22, -8], h1: '#8fa2be', h2: '#5a5a6a', hi: 1.45, lift: 1.1, env: .5, fog: '#5f6c7e', fn: 16, ff: 105, w1: '#6aa0a8', w2: '#17394c', exp: 1.02, sky: ['#2c3646', '#4a586a', '#76858f'], cloud: '#4a5564', puff: 1.8, rain: 1, shaft: 0 };
const NEON = { sun: '#ff8ad0', si: 1.9, dir: [14, 14, -14], h1: '#5a6ae0', h2: '#c03a9a', hi: 1.5, lift: 1.15, env: .5, fog: '#3a2268', fn: 22, ff: 130, w1: '#3fd0e0', w2: '#1a1f5a', exp: 1.05, sky: ['#120f36', '#3a2072', '#d0489a'], cloud: '#5a3a90', puff: .9, rain: 0, shaft: 0 };
const light = [[24, SUNNY], [226, SUNNY], [330, STORM], [420, STORM], [478, NEON], [680, NEON]];

const WALLS = ['#e2875a', '#f0c060', '#e6a6a0', '#f2e2bc', '#7fb8ac', '#c96a5a', '#a9b8d8'];
// where each plain house stands, so the wall of the river behind it can wear the same paint
const ROW = [-1, 1].map(sd => { const list = []; for (let s = 6, i = sd > 0 ? 3 : 0; s < 640; i++) { const w = 3.3 + 1.1 * ((i * 5) % 7) / 6, mid = s + w / wide(s); list.push({ s, i, w, mid, c: WALLS[(i * 3 + (sd > 0 ? 2 : 0)) % 7] }); s += 2 * w / wide(s) + .15; } return list; });
const paintAt = (s, sd) => (ROW[sd > 0 ? 1 : 0].findLast(q => q.s <= s) || ROW[0][0]).c;
const ground = (s, d, h, sd) => d < -1 ? '#4a5058' : side(s) > .5 && h < 3 ? (Math.floor(s) % 2 ? '#7a7a80' : '#6e6e76') : h > 5 && d > 1.4 ? '#b5603e' : h < .35 ? '#7a6a58' : paintAt(s, sd);

const PANE = '#3a5068', LIT = '#ffe08a', PINK = '#ff4fb0', CYAN = '#4ff0ff', LIME = '#b8ff5a', AMBER = '#ffb03a';
// one house front, its feet under water: w half wide, n floors
function front(c, w, n, i, night, text) {
  const H = 2.6 + n * 2.7, out = [box(0, H / 2 - 1.2, 0, w, H / 2 + 1.2, 2.4, c), box(0, H + .1, .2, w + .15, .16, 2.6, '#fbf1dc'), box(0, .35, 2.42, w, .22, .06, '#6a5a4c')];
  if (i % 3) out.push(box(0, H + 1.1, 0, w * .98, .95, 1.9, '#c2643e', { rx: .3 })); else out.push(box(w * .4, H + 1, 0, .5, 1, .5, '#a8553a'), box(-w * .3, H + .5, .4, 1, .5, .9, '#8a8f98'));
  for (let f = 0; f < n; f++) for (const x of w > 3.6 ? [-w * .6, 0, w * .6] : [-w * .45, w * .45]) { const on = night && (i * 7 + f * 3 + Math.round(x)) % 3; out.push(...(on ? glow([box(x, 3.7 + f * 2.7, 2.43, .52, .8, .05, i % 2 ? LIT : '#ffc070')]) : [box(x, 3.7 + f * 2.7, 2.43, .52, .8, .05, PANE)]), box(x, 2.78 + f * 2.7, 2.5, .68, .09, .18, '#fbf1dc')); }
  if (text) { const lamp = [PINK, CYAN, LIME, AMBER][i % 4]; if (night) out.push(...glow([box(0, 1.85, 2.5, w * .78, .06, .06, lamp), box(0, 2.75, 2.5, w * .78, .06, .06, lamp), box(-w * .78, 2.3, 2.5, .06, .5, .06, lamp), box(w * .78, 2.3, 2.5, .06, .5, .06, lamp)])); out.push(sign(0, 2.3, 2.5, w * .72, .4, text, night ? '#1c1430' : '#fbf1dc', night ? lamp : '#7a3a2a')); }
  else out.push(box(0, .9, 2.44, .7, .9, .05, '#7a4a34'), box(0, 2, 3, 1.5, .1, .7, i % 2 ? '#d9492c' : '#3f8fc1', { rx: .3 }));
  return out;
}
const car = c => [box(0, .1, 0, 1, .5, 2.2, c), box(0, .85, .1, .85, .42, 1.15, c), box(0, .88, .1, .88, .28, 1, PANE), box(0, .88, .1, .6, .3, 1.18, PANE), box(-.65, .15, 2.2, .2, .12, .06, '#fff4c4'), box(.65, .15, 2.2, .2, .12, .06, '#fff4c4')].map(p => p);
const lamp = night => [limb([0, -2, 0], [0, 5, 0], .1, '#3a4048'), limb([0, 5, 0], [0, 5.4, .9], .07, '#3a4048'), ...(night ? glow([ball(0, 5.2, 1, .26, .22, .26, '#fff0b0')]) : [ball(0, 5.2, 1, .26, .22, .26, '#f4f0dc')])];
// the tram, travelling toward local +x
const tram = [box(0, 1.1, 0, 3.4, .95, 1.25, '#d9372c', { hard: 1 }), box(0, 2.65, 0, 3.3, .65, 1.2, '#fbf1dc'), box(0, 3.42, 0, 3.5, .14, 1.35, '#8a2a24'), box(0, 1.5, 0, 3.45, .1, 1.3, '#f2c14e'), ...[-2.2, -.75, .75, 2.2].flatMap(x => [box(x, 2.65, 1.22, .55, .48, .04, PANE), box(x, 2.65, -1.22, .55, .48, .04, PANE)]), box(3.32, 2.65, 0, .05, .5, .95, PANE), box(-3.32, 2.65, 0, .05, .5, .95, PANE),
  ...glow([ball(3.42, 1.05, .7, .14, .24, .24, '#fff6c0'), ball(3.42, 1.05, -.7, .14, .24, .24, '#fff6c0')]), limb([-.6, 3.5, 0], [.5, 5.4, 0], .05, '#3a4048'), sign(0, 1.02, 1.28, 1.6, .28, 'NOT IN SERVICE', '#fbf1dc', '#8a2a24'), box(3.3, .2, 0, .3, .3, 1.1, '#3a4048')];
// a market stall afloat, the plain one
const stall = (look, hx, hz) => { const c = { fruit: '#d9492c', fish: '#3f8fc1', bath: '#f4f4ee', flowers: '#7fb8ac', brolly: '#f2c14e', piano: '#4a3a48', soup: '#d9492c', towels: '#a56bff' }[look]; return look === 'bath' ? [box(0, .3, 0, hx, .5, hz, c), ball(0, 1.05, -.3, .34, .36, .34, '#f0b890')] : [box(0, .1, 0, hx, .22, hz, '#8a6a4c'), box(0, .65, .5, hx * .85, .32, .3, c), box(0, 2.7, 0, hx, .1, hz * 1.1, c), limb([-hx * .9, 0, 0], [-hx * .9, 2.7, 0], .05, '#fbf1dc'), limb([hx * .9, 0, 0], [hx * .9, 2.7, 0], .05, '#fbf1dc'), ball(0, 1.45, -.3, .3, .34, .3, '#f0b890'), box(0, .85, -.3, .32, .4, .24, '#fbf1dc')]; };
const names = [['BREAD', 'FISH', 'SHOES', 'BOOKS', 'TEA', 'HATS', 'BANK', 'POST'], ['NOODLES', 'JAZZ', 'BINGO', 'HOTEL', 'DISCO', '24 H', 'PIZZA', 'KARAOKE']];

export default {
  id: 'flooded-town', look: () => import('./flooded-town-look.js?v=57'), ropes: [{ s: 74, u: 1.8, side: 1, tree: 'hoist', c: '#7a4a30', leaf: '#2f3a44' }], noArch: [[96, 116], [JUNCTION - 14, JUNCTION + 16], [326, 350], POOL.shut], name: 'Portofino', short: 'Portofino', place: 'Italy, at a very high tide', sign: 'PORTOFINO', bank: '#ff4fb0',
  brief: 'An Italian harbour town with the sea in its streets. Tight corners, three flights of steps, and a tram that is still running.',
  pool: POOL, pads: POOL.pads, course, light, ground, fronts: s => side(s) < .5, stones: '#7a7f88', moss: 9, flat: 1,

  dress(R) {
    const marks = [], night = s => s > 440;
    // both sides of the street, a house at a time
    for (const sd of [-1, 1]) for (const { i, w, mid, c } of ROW[sd > 0 ? 1 : 0]) {
      const n = 2 + (i * 3) % 3; if (side(mid) < .05) marks.push({ s: mid, side: sd, d: 2.4 * wide(mid) - .3, wet: 1, yaw: -sd * Math.PI / 2, reach: 6, parts: front(c, w, n, i, night(mid), i % 2 ? names[night(mid) ? 1 : 0][(i * 3) % 8] : '') });
    }
    CARS.forEach(([s, uf], i) => marks.push({ s, u: uf * R.halfW(s), y: .55, yaw: .5 - i * .4, parts: at(car(['#f2c14e', '#d9492c', '#6fa8d0', '#f2efe6'][i % 4]), 0, 0, 0, 0, 1.15).map(p => ({ ...p })) }));
    // washing across the street by day, lamps by night
    for (let s = 24, i = 0; s < 630; s += 19, i++) { if (Math.abs(s - JUNCTION) < 14) continue; const w = R.halfW(s) / wide(s), n = night(s), flag = ['#fbf1dc', '#d9492c', '#6fa8d0', '#f2c14e', '#7fb8ac'], y = t => 7.4 - 1 * (1 - t * t);
      marks.push({ s, u: 0, parts: [...[-.75, -.25, .25, .75].map(t => limb([w * (t - .25), y(t - .25), 0], [w * (t + .25), y(t + .25), 0], .03, '#3a4048')), ...[-.7, -.42, -.14, .14, .42, .7].flatMap((t, j) => n ? glow([ball(w * t, y(t) - .25, 0, .2, .26, .2, [PINK, CYAN, LIME, AMBER][(i + j) % 4])]) : [box(w * t, y(t) - .55, 0, .42, .5, .03, flag[(i + j) % 5])])] }); }
    for (let s = 34, i = 0; s < 630; s += 23, i++) if (Math.abs(s - JUNCTION) > 12) marks.push({ s, side: i % 2 ? 1 : -1, d: -.45, wet: 1, yaw: (i % 2 ? -1 : 1) * Math.PI / 2, parts: lamp(night(s)) });
    // the crossing: tram wires, a light that still works, and the side streets running off
    for (const sd of [-1, 1]) { marks.push({ s: JUNCTION - 8.5, side: sd, d: -.2, wet: 1, parts: [limb([0, -1, 0], [0, 4.6, 0], .11, '#3a4048'), box(0, 5.2, 0, .32, .85, .26, '#23262c'), ...glow([ball(0, 5.7, .26, .19, .19, .1, '#ff3a2a')]), ball(0, 5.2, .26, .19, .19, .06, '#4a3a20'), ball(0, 4.7, .26, .19, .19, .06, '#1f3a26')] });
      for (const far of [16, 24, 32]) for (const e of [-1, 1]) marks.push({ s: JUNCTION + e * 9.6, side: sd, d: far - 7, wet: 1, yaw: e > 0 ? 0 : Math.PI, parts: front(WALLS[(far + e + sd + 9) % 7], 3.8, 2 + far % 3, far + e, 0, '') }); }
    marks.push({ s: JUNCTION, u: 0, reach: 30, parts: [limb([-36, 5.6, 0], [36, 5.6, 0], .04, '#23262c')] });
    marks.push({ s: JUNCTION - 3, u: 0, reach: 30, parts: [limb([-16, 7, 0], [16, 7, 0], .04, '#23262c'), box(0, 5.4, 0, 2.1, .6, .12, '#ffd23f'), sign(0, 5.4, .14, 1.9, .48, 'TRAM!', '#17181e', '#ffd23f'), ...glow([ball(-2.6, 5.4, .1, .44, .44, .2, '#ff3a2a'), ball(2.6, 5.4, .1, .44, .44, .2, '#ff3a2a')])] });      // the one signal a tall narrow picture can see
    marks.push({ s: 511, u: 0, parts: [...glow([box(0, 8.2, 0, 5.6, .09, .1, PINK), box(0, 10.4, 0, 5.6, .09, .1, CYAN), box(-5.6, 9.3, 0, .09, 1.15, .1, PINK), box(5.6, 9.3, 0, .09, 1.15, .1, CYAN)]), sign(0, 9.3, .05, 5.2, .85, 'VIA NEON', '#1c1430', '#ff8ad8'), limb([-5.6, 9.3, 0], [-9, 9.3, 0], .08, '#3a4048'), limb([5.6, 9.3, 0], [9, 9.3, 0], .08, '#3a4048')] });
    return { marks, scatter: [] };
  },

  pieces(R) {
    const WARN = 2.4, hw = R.halfW(JUNCTION), RUN = 2 * (hw + SHED + 3.7) / 6.2;
    const pose = (t, a, run) => { const dir = run % 2 ? -1 : 1, u = dir * (-hw - SHED - 3.7 + 6.2 * clamp(t, 0, RUN)); a.x = R.cx(JUNCTION) + u; a.z = -JUNCTION; const over = Math.max(0, Math.abs(u) - hw); a.y = R.surfY(JUNCTION) - .35 + .7 * smooth(0, 4, over) + .07 * Math.sin(t * 3.1); a.yaw = (dir < 0 ? Math.PI : 0) + .12 * Math.sin(t * 1.4) * (over ? 0 : 1); a.pitch = 0; a.roll = .03 * Math.sin(t * 2.3); if (t <= 0 || t >= RUN) a.y -= 40; };
    // the market, still open: [s, u, yaw, what, half wide, half long, further down it lets go]
    const afloat = [[108, -3.4, .35, 'fruit', 1.6, 1, 20], [134, 3.2, -.4, 'fish', 1.6, 1, 22], [174, -3.2, .3, 'bath', .85, 1.5, 22], [234, 3.2, -.3, 'flowers', 1.6, 1, 20], [312, -3, .4, 'brolly', 1.6, 1, 24], [370, 3, .2, 'piano', 1.6, 1, 24], [450, 3.4, .3, 'soup', 1.6, 1, 24], [532, -3.2, -.3, 'towels', 1.6, 1, 22]]
      .map(([s, u, yaw, look, hx, hz, far]) => ({ s, u, yaw, look, hx, hy: .3, hz, m: 40, parts: stall(look, hx, hz), hold: .3, drift: .6, to: s + far, folk: 1 }));
    return { afloat, moving: [{ id: 'tram', s: JUNCTION, wake: 56, every: RUN + .9, until: 24, warn: WARN, bodies: [{ parts: tram, r: 3.6, pose }],
      act(tau, before, sim, p) { const b = p.bodies[0].at; if (tau > WARN - .4 && Math.abs(b.x - R.cx(JUNCTION)) < hw + 1 && sim.pieces.ticks % 9 === 0) sim.water.splash(b.x + (p.run % 2 ? -1 : 1) * 3.8, b.z, .55); } }] };
  },
};
