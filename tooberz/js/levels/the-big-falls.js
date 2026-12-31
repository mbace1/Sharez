// THE BIG FALLS — a river that only ever gets faster, a sign every so often saying so, and then a
// hundred and twenty metres of falling that is long enough to have a fight on.
import { box, ball, cyl, cone, limb, sign, at, hard, glow, smooth, near, island, walk, heading, clamp, mix } from '../parts.js?v=57';
import { partyPool, withPool } from '../pool.js?v=57';
const POOL = partyPool({ name: 'PRACTICE FALLS', wear: 'falls', s: 60, to: 120, hw: 15, pour: .01, pads: [[74, -8.5], [82.5, -6.5], [91, -4]], giant: 99.5, train: 71, treats: [[76, 7.5], [76, 9.9], [116, 7], [116, 9.4]], boats: [[82, 10.5, .2], [106, 10.5, -.2]] });
import { between, bush, palm, people, reeds, shore, steam, stone } from './kit.js?v=57';

export const LIP = 446, FOOT = 566, BOAT = 408, EDGE = 532, LAND = 577, RINGS = [-7.5, 0, 7.5];
const fall = s => between(s, LIP, FOOT, 14), gorge = s => smooth(LIP - 6, LIP + 26, s);
// quicker and quicker, then flat and glassy for the last thirty metres, so the river has an edge; then two plunges, a shelf, and the leap (leap.js)
const pour = s => .092 * smooth(10, LIP - 60, s) * (1 - smooth(FOOT - 8, FOOT + 4, s)) * (1 - .75 * between(s, 372, 392, 12)) * (1 - .9 * between(s, LIP - 26, LIP - 1, 10)) + .3 * between(s, LIP, EDGE - 15, 12) + .24 * between(s, LIP + 3, LIP + 27, 9) + .22 * between(s, LIP + 42, LIP + 66, 12) + .14 * between(s, EDGE - 15, EDGE + 1, 5) + 1.4 * between(s, EDGE + 1.5, EDGE + 16, 4) + .22 * between(s, EDGE + 16, FOOT - 2, 6);
// how far below the plateau the water has got: what the walls of the gorge are as high as
export const DOWN = (() => { const out = [0]; for (let s = LIP; s < 760; s++) out.push(out[out.length - 1] + pour(s + .5)); return s => { const f = clamp(s - LIP, 0, 312), i = Math.floor(f); return mix(out[i], out[Math.min(313, i + 1)], f - i); }; })();
const TURN = s => .3 * Math.sin(s * .021 + .3) * (1 - smooth(LIP - 40, LIP - 6, s));

const course = withPool({
  LENGTH: 640, ...walk(TURN, 640),
  fall: [.012, .05], current: [3.4, 18.5], chop: [.05, .26], bed: 3, squeeze: .8, rocky: .7, bends: true, pour,
  width: s => 12.4 + 2.2 * smooth(300, LIP, s) - 1.6 * fall(s) + 3.4 * smooth(FOOT - 4, FOOT + 16, s) * (1 - smooth(FOOT + 36, 634, s)),
  names: [[14, 'CALM. TOO CALM'], [126, 'A BIT QUICK'], [214, 'QUICKER'], [312, 'LAST CHANCE TO LEAVE'], [LIP - 8, 'THE BIG FALLS'], [EDGE - 16, 'THE LEAP'], [FOOT + 4, 'STILL HERE']],
  RAPIDS: [[132, 176, .55], [226, 286, .7], [324, 370, .9], [LIP + 2, FOOT - 4, .8]],
  DROPS: [[142, 1.4], [236, 1.8], [332, 2.4]],
  TRAINS: [{ s: 150, uf: 0, w: 4.4, n: 2, L: 9, A: .8 }, { s: 246, uf: -.1, w: 4.6, n: 3, L: 9.5, A: 1.1 }, { s: 342, uf: .1, w: 4.8, n: 3, L: 10, A: 1.35 }, { s: LIP + 26, uf: 0, w: 5.4, n: 4, L: 12, A: .7 }],
  HOLES: [{ s: 270, uf: .5, w: 2.3, k: .9, z: 1.3 }, { s: 360, uf: -.5, w: 2.3, k: 1, z: 1.4 }],
  BOILS: [{ s: 186, uf: .3, r: 3 }, { s: FOOT + 10, uf: -.4, r: 4.2 }, { s: FOOT + 14, uf: .45, r: 4.2 }, { s: FOOT + 28, uf: 0, r: 4.4 }],
  isles: [...island(192, 214, -.42, 2.3), ...island(200, 222, .46, 2.3), { s: 296, uf: 0, r: 2.8, y: -.8 }, { s: 306, uf: -.6, r: 2.4, y: -.8 }, { s: 314, uf: .58, r: 2.4, y: -.8 },
    { s: BOAT + 1, uf: -1.04, r: 3, y: .2 }, { s: LIP + 58, uf: -.9, r: 2.4, y: -.6 }, { s: LIP + 66, uf: .9, r: 2.4, y: -.6 }],
  thal: s => .5 * Math.sin(s * .03 + .6) * (1 - smooth(300, LIP, s)),
  bare: s => s > 60 && s < 130 || s > 184 && s < 226 || s > 372,
  swell: (x, s, t) => { const k = smooth(FOOT - 2, FOOT + 8, s) * (1 - smooth(FOOT + 20, FOOT + 60, s)); return k < .01 ? 0 : k * .5 * Math.sin((s - FOOT) * .5 - t * 3.2 + .1 * x); },
  side: [-3, -2.2, -1.2, -.3, .3, .9, 1.5, 2.4, 4, 6.5, 10, 14, 21, 34, 54],
  land(s, d, side, bed, bump) {
    const far = Math.max(0, d - 1.5), jag = bump(s * .3, side * 5 + far * .4) - .5, G = gorge(s);
    const plain = d < 1.5 ? shore(d, bed, .5) : .5 + .07 * far + 2.6 * smooth(8, 30, far) * bump(s * .04, side * 6) + jag * Math.min(.5, far * .3);
    if (G < .001) return plain;
    // down at the pool the walls stand back and leave a beach for the crowd
    const D = DOWN(s) + 1.5, e = d - 7.5 * smooth(FOOT + 16, FOOT + 34, s), cliff = d < .3 ? shore(d, bed, .8) : .8 + .12 * Math.min(d, 7) + D * (.32 * smooth(.2, 2.2, e + jag) + .3 * smooth(3.4, 6.4, e + jag * 2) + .38 * smooth(9, 14, e + jag * 3)) + jag * Math.min(2, Math.max(0, e) * .4);
    return mix(plain, cliff, G);
  },
}, POOL);

const MORNING = { sun: '#fff0c0', si: 5, dir: [15, 24, -10], h1: '#bfe0f6', h2: '#8a8a4a', hi: 1.2, lift: 1, env: .6, fog: '#b4d8e4', fn: 46, ff: 240, w1: '#5fd4b8', w2: '#15626a', exp: 1, sky: ['#1f78cc', '#5fb0e6', '#a4d4ea'], cloud: '#ffffff', puff: .62, rain: 0, shaft: .4 };
const HAZE = { sun: '#ffeab8', si: 5, dir: [15, 20, -12], h1: '#c4dcea', h2: '#8f7f4a', hi: 1.25, lift: 1, env: .6, fog: '#a6cede', fn: 42, ff: 200, w1: '#58d0c0', w2: '#125a70', exp: 1, sky: ['#1c62b4', '#4796d2', '#8cc4e0'], cloud: '#ffffff', puff: .5, rain: 0, shaft: .6 };
const SPRAY = { sun: '#fff2d0', si: 4.4, dir: [12, 26, -4], h1: '#d8f0fa', h2: '#5f8a8a', hi: 1.45, lift: 1, env: .8, fog: '#c2e2ec', fn: 34, ff: 180, w1: '#7fe8e0', w2: '#14708a', exp: 1.02, sky: ['#2f86d0', '#86c4e8', '#c8e6f0'], cloud: '#ffffff', puff: .9, rain: 0, shaft: 1 };
const light = [[30, MORNING], [240, MORNING], [360, HAZE], [LIP - 14, HAZE], [LIP + 34, SPRAY], [720, SPRAY]];

function ground(s, d, h) {
  if (gorge(s) > .3) return d < -.6 ? '#3a4a4c' : h > DOWN(s) - .6 && d > 8 ? '#5f9a44' : d < 1 ? '#3f5450' : Math.floor(h / 3.4) % 2 ? '#4f6a5a' : '#46574f';
  return d < -.6 ? '#5a5a40' : d < 1.4 ? '#8a7448' : d < 7 ? '#7fae48' : '#6a9a42';
}

const WHITE = '#f4f2ea', RUST = '#b0583a', NAVY = '#2f4a78';
// the pleasure boat, its bow chain round a rock and the rest of it trying to leave: local +x is the stern
const boat = [...[1, 4.8, 8.6, 12.4].flatMap(x => [1, -1].map(q => box(x, .3, 1.9 * q, .4, .4, .14, '#2b2b33'))), box(7, .5, 0, 7.6, .95, 1.75, WHITE, { hard: 1 }), box(-.8, .6, 0, 1.1, .85, 1.1, WHITE, { hard: 1 }), box(7, -.35, 0, 7.7, .28, 1.8, RUST), box(7, 1.42, 0, 7.7, .1, 1.85, NAVY), box(8, 2.6, 0, 5, 1.05, 1.4, WHITE, { hard: 1 }), ...[4.2, 6, 7.8, 9.6, 11.4].flatMap(x => [box(x, 2.7, 1.42, .62, .5, .04, '#38506a'), box(x, 2.7, -1.42, .62, .5, .04, '#38506a')]), box(8, 3.75, 0, 5.6, .12, 1.8, NAVY), box(3.6, 4.6, 0, 1, .8, 1, WHITE), box(3.6, 4.7, 1.02, .7, .4, .04, '#38506a'), cyl(9.6, 5, 0, .6, 1.2, .6, '#d9492c'), cyl(9.6, 5.6, 0, .63, .22, .63, WHITE), ...at(people(4, 9), 6.6, 3.9, .6),
  cyl(14.95, .8, 0, 1.4, 1.42, 1.4, RUST, { rx: Math.PI / 2 }), cyl(14.95, .8, 0, .4, 1.6, .4, '#ffd23a', { rx: Math.PI / 2 }), box(14.75, .78, 0, .8, 1.55, 1.55, RUST, { hard: 1, hide: 1 }), box(15.95, .6, 0, .42, 1.15, 1.45, RUST, { hard: 1, hide: 1 }), sign(8, .55, 1.8, 2.6, .36, 'SUNDAY CRUISE', NAVY, WHITE), limb([-1.4, 1, 0], [-4, .8, 0], .12, '#3a3a40')];
const plank = [box(0, .05, 0, 1.5, .2, 1.1, '#a9794a'), cyl(-1, .35, 0, .42, .9, .42, '#d9743c', { rx: Math.PI / 2 }), cyl(.9, .35, 0, .42, .9, .42, '#4a8ab8', { rx: Math.PI / 2 })];
const arc = (r, c, n = 14) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI, b = (i + 1) / n * Math.PI; return limb([-Math.cos(a) * r, Math.sin(a) * r, 0], [-Math.cos(b) * r, Math.sin(b) * r, 0], .55, c); });

export default {
  id: 'the-big-falls', lip: LIP, ropes: [{ s: 96, u: 5.5, side: 1, c: '#d8c09a', leaf: 'none' }, { s: 194, u: -1.6, side: -1, c: '#d8c09a', leaf: 'none' }], noArch: [POOL.shut, [306, 330], [LIP - 10, LAND + 14]], leap: { s: EDGE, to: LAND, rings: RINGS },
  look: () => import('./the-big-falls-look.js?v=57'), name: 'The Big Falls', short: 'Big Falls', place: 'The end of the map', sign: 'THIS WAY', bank: '#7fe8e0',
  brief: 'It gets faster. It keeps getting faster. Then there is no river left, only down.',
  pool: POOL, pads: POOL.pads, course, light, ground, stones: '#5f6a62', isle: '#6a7a4a', isleMoss: .9, moss: 1.1,

  dress(R) {
    const marks = [];
    [[50, 1, 'FALLS 400 m', '#f2c14e'], [132, -1, 'FALLS 300 m', '#f2c14e'], [226, 1, 'FALLS 200 m', '#f0a03c'], [322, -1, 'FALLS 100 m', '#ea7a30'], [376, 1, 'NO, REALLY', '#e2502c'], [432, 1, 'TOO LATE', '#d9302c']].forEach(([s, side, text, c], i) => marks.push({ s, side, d: 2.4, yaw: -side * .5, k: 1.1 + .08 * i, parts: [sign(0, 2.9, 0, 2.3, .62, text, c, '#2a1c14'), limb([-1.5, -.4, -.1], [-1.5, 2.6, -.1], .12, '#6a5140'), limb([1.5, -.4, -.1], [1.5, 2.6, -.1], .12, '#6a5140')] }));
    // people who came to look, and what they came to look from
    marks.push({ s: LIP - 6, side: 1, d: 5, yaw: -.9, parts: [box(0, .5, 0, 5, .14, 1.8, '#a9794a'), ...[-4.6, -2.3, 0, 2.3, 4.6].map(x => limb([x, .5, 1.7], [x, 1.6, 1.7], .07, '#6a5140')), box(0, 1.6, 1.7, 5, .06, .06, '#6a5140'), ...at(people(7, 4), 0, .65, .4)] });
    marks.push({ s: LIP - 10, side: -1, d: 6, yaw: .9, parts: people(6, 8) });
    // the falls either side of the one you are on
    for (const [s, side, w] of [[LIP + 58, 1, 3], [LIP + 82, -1, 4], [LIP + 96, 1, 3], [LIP + 112, -1, 3.2], [LIP + 124, 1, 4.2], [LIP + 142, -1, 2.6], [LIP + 160, 1, 2.8]]) {
      // thin ribbons of three whites side by side, each in six short falls from step to step
      const H = DOWN(s) + 1, P = [[13.5, H], [10.6, H * .80], [8.8, H * .62], [5.6, H * .44], [3.4, H * .31], [1.1, H * .10], [.3, -.3]];
      marks.push({ s, side, d: 0, wet: 1, reach: 20, parts: [...glow([[-.62, .55, '#d4eef4'], [-.2, .30, '#ffffff'], [.22, .42, '#eefafc'], [.66, .24, '#a8dce8']].flatMap(([o, k, c], n) => P.slice(1).map((q, i) => limb([side * P[i][0], P[i][1] + .1, w * o], [side * q[0], q[1], w * o], .08, c, { sz: w * k * (.40 + .02 * i) })))), ...at(steam('#f6fcfd', .8 + w * .14), side * .6, -.4, 0)] });
    }
    // the crown of the tree the rope hangs from
    { const x = -(R.halfW(194) + 2.6) + 1.6; marks.push({ s: 194, u: -1.6, parts: [ball(x * .72, 11, .4, 2.1, 1.3, 1.8, '#4f9a5a'), ball(x * .32, 8.7, -.5, 1.5, .9, 1.4, '#5fae4a'), ball(.9, 7.6, .1, .9, .55, .8, '#4f9a5a')] }); }
    // the rainbow that goes with it
    marks.push({ s: FOOT + 34, u: 0, y: -2, reach: 40, parts: glow(['#ff8a8a', '#ffc27a', '#fff09a', '#a8eea0', '#9ad0ff', '#c8a8ff'].flatMap((c, i) => arc(21 - i * .95, c))) });
    // where to land
    for (const u of RINGS) marks.push({ s: LAND, u, parts: glow([[2.7, '#ff3f8e', .24], [1.7, '#ffffff', .2], [.7, '#ffd23a', .2]].flatMap(([r, c, w]) => Array.from({ length: 14 }, (_, i) => { const a = i / 14 * 2 * Math.PI, b = (i + 1) / 14 * 2 * Math.PI; return limb([Math.cos(a) * r, .3, Math.sin(a) * r], [Math.cos(b) * r, .3, Math.sin(b) * r], w, c); }))) });
    for (const u of [-.8, -.5, .5, .8]) marks.push({ s: FOOT + 5 + 3 * Math.abs(u), u: u * R.halfW(FOOT + 8), parts: steam('#f2fafb', .75) });
    for (const k of [1, -1]) marks.push({ s: 632, side: k, d: .8, wet: 1, yaw: -.8 * k, parts: [box(0, .5, 0, 2.6, .8, 1.6, '#6a7a6e'), ...at(people(6, k + 4), 0, 1.3, .3)] });
    return { marks, scatter: [
      { parts: palm(6.4, '#5f9a3c'), to: LIP - 10, every: 6, d: [3, 26], k: [.8, 1.5], chance: .75, sway: 1 },
      { parts: bush('#5a9a40'), to: LIP - 8, every: 3, d: [1.6, 14], k: [.7, 1.8], chance: .75, low: 1 },
      { parts: reeds('#8aaa4a'), to: 300, every: 3, d: [.1, 1.4], k: [.8, 1.4], chance: .6, low: 1, sway: 1 },
      { parts: stone('#56665c'), from: LIP - 20, every: 4, d: [-.2, .5], k: [1, 2.2], chance: .7, low: 1 },
      { parts: bush('#4f8f4a'), from: LIP + 20, every: 9, d: [3, 9], k: [1.8, 3.2], chance: .6 },
      { parts: bush('#6fae3e'), from: LIP + 26, every: 3.4, d: [2.4, 13], k: [1.2, 2.6], chance: .85 },
      { parts: palm(5, '#5f9a3c'), from: LIP + 8, every: 7, d: [13, 20], k: [.9, 1.4], chance: .8 },
    ] };
  },

  pieces(R) {
    // ── the cruise: swings out on its chain, thinks about it, swings back ──
    const T = 13, h = heading(R, BOAT), hw = R.halfW(BOAT), px = R.cx(BOAT) - (hw - 3.4) * Math.cos(h), pz = -BOAT + (hw - 3.4) * Math.sin(h);
    // from trailing downstream to half way across, and back: never quicker than a walk at the bow. Its stern must never point upstream: hull and bank are a trap then
    const swing = t => .5 - .5 * Math.cos(2 * Math.PI * (t / T));
    const body = { parts: boat, r: 3, clear: 1, pose(t, a) { const w = swing(t), yaw = h + Math.PI / 2 - .3 - .7 * w; a.x = px; a.z = pz; a.yaw = yaw; a.y = R.surfY(BOAT) - .1 - .55 * (1 - w) + .1 * Math.sin(t * 1.7); a.pitch = .05 * Math.sin(t * 1.3); a.roll = -.075 + .05 * w; } };
    // where the bots think it is: three buoys down its length
    const buoy = d => ({ parts: [], r: 2.6, clear: 1, pose(t, a) { const y = h + Math.PI / 2 - .3 - .7 * swing(t); a.x = px + d * Math.cos(y); a.z = pz - d * Math.sin(y); a.y = R.surfY(BOAT); a.yaw = a.pitch = a.roll = 0; } });
    const afloat = [[340, 5, .3], [388, 6, -.2], [396, 9, .6], [430, 2, .1]].map(([s, u, yaw], i) => ({ s, u, yaw, hx: 1.55, hy: .3, hz: 1.15, m: 36, parts: plank, hold: .25, drift: i ? 2.2 : 1.4, to: 612 }));
    // tyres down both sides of it: run into the boat and it bounces you off and along, to the end that trails downstream. Never a wall
    const met = new Map();
    const act = (tau, before, sim, p) => {
      if (tau < before) met.clear(); const a = p.bodies[0].at, fx = Math.cos(a.yaw), fz = -Math.sin(a.yaw);
      for (const t of sim.tubers) {
        const T = t.tube?.body; if (!T || !t.seated || t.finished || t.bubbleT > 0) continue;
        const c = T.translation(), dx = c.x - a.x, dz = c.z - a.z, f = dx * fx + dz * fz, o = dz * fx - dx * fz; if (f < -3.2 || f > 17 || Math.abs(o) > 4 || c.y - R.surfY(BOAT) > 2.4) continue;
        t.softT = sim.clock + .15; const v = T.linvel(), side = Math.sign(o) || 1, into = -side * (v.z * fx - v.x * fz);
        if (Math.abs(o) > 3.05 || into < .5 || tau - (met.get(t.id) ?? -9) < .8) continue;
        met.set(t.id, tau); const off = side * Math.min(5, 2.6 + into * .5), on = Math.max(5.5, v.x * fx + v.z * fz), w = { x: fx * on - fz * off, y: Math.max(v.y, 2.6), z: fz * on + fx * off };
        T.setLinvel(w, true); t.rider.setLinvel(w, true); t.padT = .4; sim.events.push({ t: 'piece', id: 'cruise', what: 'bounced', who: t.id, x: c.x - fz * -side, y: c.y + .3, z: c.z - fx * side });
      }
    };
    return { afloat, moving: [{ id: 'cruise', s: BOAT, always: 1, until: 60, act, bodies: [body, buoy(4), buoy(8.5), buoy(13)] }] };
  },
};
