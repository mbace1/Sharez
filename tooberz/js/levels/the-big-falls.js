// THE BIG FALLS — a river that only ever gets faster, a sign every so often saying so, and then a
// hundred and twenty metres of falling that is long enough to have a fight on.
import { box, ball, cyl, cone, limb, sign, at, hard, glow, smooth, near, island, walk, heading, clamp, mix } from '../parts.js?v=24';
import { between, bush, palm, people, reeds, shore, steam, stone } from './kit.js?v=24';

export const LIP = 446, FOOT = 566, BOAT = 408;
const fall = s => between(s, LIP, FOOT, 14), gorge = s => smooth(LIP - 6, LIP + 26, s);
// quicker and quicker, then flat and glassy for the last thirty metres, so the river has an edge; then three plunges
const pour = s => .092 * smooth(10, LIP - 60, s) * (1 - smooth(FOOT - 8, FOOT + 4, s)) * (1 - .75 * between(s, 372, 392, 12)) * (1 - .9 * between(s, LIP - 26, LIP - 1, 10)) + .3 * fall(s) + .24 * between(s, LIP + 3, LIP + 27, 9) + .2 * between(s, LIP + 44, LIP + 76, 14) + .2 * between(s, LIP + 90, FOOT - 3, 10);
// how far below the plateau the water has got: what the walls of the gorge are as high as
export const DOWN = (() => { const out = [0]; for (let s = LIP; s < 760; s++) out.push(out[out.length - 1] + pour(s + .5)); return s => { const f = clamp(s - LIP, 0, 312), i = Math.floor(f); return mix(out[i], out[Math.min(313, i + 1)], f - i); }; })();
const TURN = s => .3 * Math.sin(s * .021 + .3) * (1 - smooth(LIP - 40, LIP - 6, s));

const course = {
  LENGTH: 640, ...walk(TURN, 640),
  fall: [.012, .05], current: [3.4, 14.5], chop: [.05, .26], bed: 3, squeeze: .8, rocky: .7, bends: true, pour,
  width: s => 12.4 + 2.2 * smooth(300, LIP, s) - 1.6 * fall(s) + 3.4 * smooth(FOOT - 4, FOOT + 16, s) * (1 - smooth(FOOT + 36, 634, s)),
  names: [[14, 'CALM. TOO CALM'], [116, 'A BIT QUICK'], [214, 'QUICKER'], [312, 'LAST CHANCE TO LEAVE'], [LIP - 8, 'THE BIG FALLS'], [FOOT + 4, 'STILL HERE']],
  RAPIDS: [[132, 176, .55], [226, 286, .7], [324, 370, .9], [LIP + 2, FOOT - 4, 1]],
  DROPS: [[142, 1.4], [236, 1.8], [332, 2.4]],
  TRAINS: [{ s: 150, uf: 0, w: 4.4, n: 2, L: 9, A: .8 }, { s: 246, uf: -.1, w: 4.6, n: 3, L: 9.5, A: 1.1 }, { s: 342, uf: .1, w: 4.8, n: 3, L: 10, A: 1.35 }, { s: LIP + 22, uf: 0, w: 5.4, n: 4, L: 12, A: 1 }, { s: LIP + 76, uf: 0, w: 5.4, n: 3, L: 12, A: .95 }],
  HOLES: [{ s: 270, uf: .5, w: 2.3, k: .9, z: 1.3 }, { s: 360, uf: -.5, w: 2.3, k: 1, z: 1.4 }],
  BOILS: [{ s: 186, uf: .3, r: 3 }, { s: FOOT + 10, uf: -.4, r: 4.2 }, { s: FOOT + 14, uf: .45, r: 4.2 }, { s: FOOT + 28, uf: 0, r: 4.4 }],
  isles: [...island(78, 108, s => .16 * Math.sin(s * .11), 2.8), ...island(192, 214, -.42, 2.3), ...island(200, 222, .46, 2.3), { s: 296, uf: 0, r: 2.8, y: -.8 }, { s: 306, uf: -.6, r: 2.4, y: -.8 }, { s: 314, uf: .58, r: 2.4, y: -.8 },
    { s: BOAT + 1, uf: -.86, r: 3, y: -.2 }, { s: LIP + 58, uf: -.72, r: 2.4, y: -.6 }, { s: LIP + 70, uf: .74, r: 2.4, y: -.6 }],
  thal: s => .5 * Math.sin(s * .03 + .6) * (1 - smooth(300, LIP, s)),
  bare: s => s > 60 && s < 130 || s > 184 && s < 226 || s > 372,
  swell: (x, s, t) => { const k = smooth(FOOT - 2, FOOT + 8, s) * (1 - smooth(FOOT + 20, FOOT + 60, s)); return k < .01 ? 0 : k * .5 * Math.sin((s - FOOT) * .5 - t * 3.2 + .1 * x); },
  side: [-3, -2.2, -1.2, -.3, .3, .9, 1.5, 2.4, 4, 6.5, 10, 14, 21, 34, 54],
  land(s, d, side, bed, bump) {
    const far = Math.max(0, d - 1.5), jag = bump(s * .3, side * 5 + far * .4) - .5, G = gorge(s);
    const plain = d < 1.5 ? shore(d, bed, .5) : .5 + .07 * far + 2.6 * smooth(8, 30, far) * bump(s * .04, side * 6) + jag * Math.min(.5, far * .3);
    if (G < .001) return plain;
    const D = DOWN(s) + 1.5, cliff = d < .3 ? shore(d, bed, .8) : .8 + D * (.32 * smooth(.2, 2.2, d + jag) + .3 * smooth(3.4, 6.4, d + jag * 2) + .38 * smooth(9, 14, d + jag * 3)) + jag * Math.min(2, d * .4);
    return mix(plain, cliff, G);
  },
};

const MORNING = { sun: '#fff0c0', si: 5, dir: [15, 24, -10], h1: '#bfe0f6', h2: '#8a8a4a', hi: 1.2, lift: 1, env: .6, fog: '#d4e6e4', fn: 46, ff: 230, w1: '#5fd4b8', w2: '#15626a', exp: 1, sky: ['#3a92d8', '#9ed0ee', '#e6f2e6'], cloud: '#ffffff', puff: .8, rain: 0, shaft: .4 };
const HAZE = { sun: '#ffe0a0', si: 5, dir: [15, 20, -12], h1: '#c4dcea', h2: '#8f7f4a', hi: 1.25, lift: 1, env: .6, fog: '#e6e6d4', fn: 40, ff: 190, w1: '#58d0c0', w2: '#125a70', exp: 1, sky: ['#3f8ccc', '#b4d4de', '#f6ecd0'], cloud: '#fff6e4', puff: 1.1, rain: 0, shaft: .6 };
const SPRAY = { sun: '#fff2d0', si: 4.4, dir: [12, 26, -4], h1: '#d8f0fa', h2: '#5f8a8a', hi: 1.45, lift: 1, env: .8, fog: '#d8ecf0', fn: 30, ff: 165, w1: '#7fe8e0', w2: '#14708a', exp: 1.02, sky: ['#4a9cd8', '#b8deee', '#eef8f4'], cloud: '#ffffff', puff: 1.4, rain: 0, shaft: 1 };
const light = [[30, MORNING], [240, MORNING], [360, HAZE], [LIP - 14, HAZE], [LIP + 34, SPRAY], [720, SPRAY]];

function ground(s, d, h) {
  if (gorge(s) > .3) return d < -.6 ? '#3a4a4c' : h > DOWN(s) - .6 && d > 8 ? '#5f9a44' : d < 1 ? '#3f5450' : Math.floor(h / 3.4) % 2 ? '#4f6a5a' : '#46574f';
  return d < -.6 ? '#5a5a40' : d < 1.4 ? '#8a7448' : d < 7 ? '#7fae48' : '#6a9a42';
}

const WHITE = '#f4f2ea', RUST = '#b0583a', NAVY = '#2f4a78';
// the pleasure boat, its bow chain round a rock and the rest of it trying to leave: local +x is the stern
const boat = [box(7, .5, 0, 7.6, .95, 1.75, WHITE, { hard: 1 }), box(-.8, .6, 0, 1.1, .85, 1.1, WHITE, { hard: 1 }), box(7, -.35, 0, 7.7, .28, 1.8, RUST), box(7, 1.42, 0, 7.7, .1, 1.85, NAVY), box(8, 2.6, 0, 5, 1.05, 1.4, WHITE, { hard: 1 }), ...[4.2, 6, 7.8, 9.6, 11.4].flatMap(x => [box(x, 2.7, 1.42, .62, .5, .04, '#38506a'), box(x, 2.7, -1.42, .62, .5, .04, '#38506a')]), box(8, 3.75, 0, 5.6, .12, 1.8, NAVY), box(3.6, 4.6, 0, 1, .8, 1, WHITE), box(3.6, 4.7, 1.02, .7, .4, .04, '#38506a'), cyl(9.6, 5, 0, .6, 1.2, .6, '#d9492c'), cyl(9.6, 5.6, 0, .63, .22, .63, WHITE), ...at(people(4, 9), 6.6, 3.9, .6),
  cyl(14.5, .2, 0, .5, 1.5, 1.6, RUST, { rz: Math.PI / 2 }), sign(8, .55, 1.8, 2.6, .36, 'SUNDAY CRUISE', NAVY, WHITE), limb([-1.4, 1, 0], [-4, .8, 0], .12, '#3a3a40')];
const plank = [box(0, .05, 0, 1.5, .2, 1.1, '#a9794a'), cyl(-1, .35, 0, .42, .9, .42, '#d9743c', { rx: Math.PI / 2 }), cyl(.9, .35, 0, .42, .9, .42, '#4a8ab8', { rx: Math.PI / 2 })];
const arc = (r, c, n = 14) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI, b = (i + 1) / n * Math.PI; return limb([-Math.cos(a) * r, Math.sin(a) * r, 0], [-Math.cos(b) * r, Math.sin(b) * r, 0], .55, c); });

export default {
  id: 'the-big-falls', ropes: [{ s: 194, u: -1.6, side: -1, c: '#6f5540', leaf: '#4f9a5a' }], noArch: [[LIP - 10, FOOT + 14]], name: 'The Big Falls', short: 'Big Falls', place: 'The end of the map', sign: 'THIS WAY', bank: '#7fe8e0',
  brief: 'It gets faster. It keeps getting faster. Then there is no river left, only down.',
  course, light, ground, stones: '#5f6a62', isle: '#6a7a4a', isleMoss: .9, moss: 1.1,

  dress(R) {
    const marks = [];
    [[60, 1, 'FALLS 400 m', '#f2c14e'], [128, -1, 'FALLS 300 m', '#f2c14e'], [226, 1, 'FALLS 200 m', '#f0a03c'], [322, -1, 'FALLS 100 m', '#ea7a30'], [376, 1, 'NO, REALLY', '#e2502c'], [432, 1, 'TOO LATE', '#d9302c']].forEach(([s, side, text, c], i) => marks.push({ s, side, d: 2.4, yaw: -side * .5, k: 1.1 + .08 * i, parts: [sign(0, 2.9, 0, 2.3, .62, text, c, '#2a1c14'), limb([-1.5, -.4, -.1], [-1.5, 2.6, -.1], .12, '#6a5140'), limb([1.5, -.4, -.1], [1.5, 2.6, -.1], .12, '#6a5140')] }));
    // people who came to look, and what they came to look from
    marks.push({ s: LIP - 6, side: 1, d: 5, yaw: -.9, parts: [box(0, .5, 0, 5, .14, 1.8, '#a9794a'), ...[-4.6, -2.3, 0, 2.3, 4.6].map(x => limb([x, .5, 1.7], [x, 1.6, 1.7], .07, '#6a5140')), box(0, 1.6, 1.7, 5, .06, .06, '#6a5140'), ...at(people(7, 4), 0, .65, .4)] });
    marks.push({ s: LIP - 10, side: -1, d: 6, yaw: .9, parts: people(6, 8) });
    // the falls either side of the one you are on
    for (const [s, side, w] of [[LIP + 44, -1, 2.6], [LIP + 58, 1, 3.4], [LIP + 82, -1, 4], [LIP + 96, 1, 3], [LIP + 112, -1, 3.2], [LIP + 124, 1, 4.2], [LIP + 142, -1, 2.6], [LIP + 160, 1, 2.8]]) {
      const H = DOWN(s) + 1;
      marks.push({ s, side, d: 0, wet: 1, reach: 20, parts: [...glow([[-.6, .9, '#eefafc'], [.5, .7, '#d4eef4'], [0, .5, '#ffffff']].flatMap(([o, k, c], i) => [limb([13, H, w * o], [8.4, H * .66, w * o], w * k * .5, c), limb([8.4, H * .67, w * o], [3.6, H * .34, w * o], w * k * .52, c), limb([3.6, H * .35, w * o], [.6, -.2, w * o], w * k * .56, c)])), ...at(steam('#f6fcfd', 1.1 + w * .18), .6, -.4, 0)] });
    }
    // the rainbow that goes with it
    marks.push({ s: FOOT + 34, u: 0, y: -2, reach: 40, parts: glow(['#ff8a8a', '#ffc27a', '#fff09a', '#a8eea0', '#9ad0ff', '#c8a8ff'].flatMap((c, i) => arc(21 - i * .95, c))) });
    for (const u of [-.8, -.5, .5, .8]) marks.push({ s: FOOT + 5 + 3 * Math.abs(u), u: u * R.halfW(FOOT + 8), parts: steam('#f2fafb', .75) });
    for (const k of [1, -1]) marks.push({ s: 632, side: k, d: .8, wet: 1, yaw: -.8 * k, parts: [box(0, .5, 0, 2.6, .8, 1.6, '#6a7a6e'), ...at(people(6, k + 4), 0, 1.3, .3)] });
    return { marks, scatter: [
      { parts: palm(6.4, '#5f9a3c'), to: LIP - 10, every: 6, d: [3, 26], k: [.8, 1.5], chance: .75, sway: 1 },
      { parts: bush('#5a9a40'), to: LIP - 8, every: 3, d: [1.6, 14], k: [.7, 1.8], chance: .75, low: 1 },
      { parts: reeds('#8aaa4a'), to: 300, every: 3, d: [.1, 1.4], k: [.8, 1.4], chance: .6, low: 1, sway: 1 },
      { parts: stone('#56665c'), from: LIP - 20, every: 4, d: [-.2, .5], k: [1, 2.2], chance: .7, low: 1 },
      { parts: bush('#4f8f4a'), from: LIP + 20, every: 9, d: [3, 9], k: [1.8, 3.2], chance: .6 },
    ] };
  },

  pieces(R) {
    // ── the cruise: swings out on its chain, thinks about it, swings back ──
    const T = 13, h = heading(R, BOAT), hw = R.halfW(BOAT), px = R.cx(BOAT) - (hw - 3.4) * Math.cos(h), pz = -BOAT + (hw - 3.4) * Math.sin(h);
    // from trailing straight downstream to two thirds of the way across, and back: never quicker than a walk at the bow
    const swing = t => .5 - .5 * Math.cos(2 * Math.PI * (t / T));
    const body = { parts: boat, r: 3, clear: 1, pose(t, a) { const w = swing(t), yaw = h - Math.PI / 2 + .3 + .86 * w; a.x = px; a.z = pz; a.yaw = yaw; a.y = R.surfY(BOAT) - .1 - .55 * (1 - w) + .1 * Math.sin(t * 1.7); a.pitch = .05 * Math.sin(t * 1.3); a.roll = -.075 + .05 * w; } };
    // where the bots think it is: three buoys down its length
    const buoy = d => ({ parts: [], r: 2.6, clear: 1, pose(t, a) { const y = h - Math.PI / 2 + .3 + .86 * swing(t); a.x = px + d * Math.cos(y); a.z = pz - d * Math.sin(y); a.y = R.surfY(BOAT); a.yaw = a.pitch = a.roll = 0; } });
    const afloat = [[340, 5, .3], [388, 6, -.2], [396, 9, .6], [430, 2, .1]].map(([s, u, yaw], i) => ({ s, u, yaw, hx: 1.55, hy: .3, hz: 1.15, m: 36, parts: plank, hold: .25, drift: i ? 2.2 : 1.4, to: 612 }));
    return { afloat, moving: [{ id: 'cruise', s: BOAT, always: 1, until: 60, bodies: [body, buoy(4), buoy(8.5), buoy(13)] }] };
  },
};
