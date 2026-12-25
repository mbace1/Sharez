// DINOSAUR VALLEY — a swamp that keeps dividing, steaming pools with a herd wading through them,
// a chute down the side of a volcano. The one about choosing a side.
import { box, ball, cyl, cone, limb, sign, at, hard, glow, smooth, near, island, heading, clamp, mix } from '../parts.js?v=24';
import { bush, between, fern, reeds, shore, steam, treeFern } from './kit.js?v=24';

export const HERD = 223, TAIL = 498;
const lava = s => between(s, 306, 436, 20), pools = s => between(s, 178, 300, 16);

const course = {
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
  isles: [...island(62, 96, s => .1 * Math.sin(s * .1), 2.7), ...island(134, 166, -.46, 2.1), ...island(140, 172, .44, 2.1)],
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
};

const SWAMP = { sun: '#fff0b8', si: 4.6, dir: [18, 22, -7], h1: '#b8dcd8', h2: '#6f7a34', hi: 1.15, lift: 1.05, env: .5, fog: '#b4d8a8', fn: 26, ff: 165, w1: '#58c49a', w2: '#0e5048', exp: 1.02, sky: ['#3f93b8', '#9fd6c4', '#f2f0b0'], cloud: '#fffbe0', puff: .9, rain: 0, shaft: 1 };
const DEEP = { sun: '#ffe58a', si: 4.2, dir: [16, 18, -10], h1: '#a8d0c8', h2: '#5f7038', hi: 1.2, lift: 1.1, env: .5, fog: '#8fc096', fn: 20, ff: 140, w1: '#4cb88c', w2: '#0c443e', exp: 1.03, sky: ['#3f8a96', '#8cc8a4', '#e6e890'], cloud: '#f8f4c8', puff: .9, rain: 0, shaft: 1 };
const STEAM = { sun: '#fff3da', si: 4.6, dir: [18, 24, -6], h1: '#c4e4f4', h2: '#d99a5c', hi: 1.15, lift: 1.05, env: .6, fog: '#d4ebe6', fn: 34, ff: 190, w1: '#4fe2d4', w2: '#0c6c8a', exp: 1.02, sky: ['#2f8ad0', '#9fd8e4', '#fbeccb'], cloud: '#ffffff', puff: 1.1, rain: 0, shaft: .4 };
const LAVA = { sun: '#ff9f5c', si: 5, dir: [-16, 18, -6], h1: '#a08cc4', h2: '#e0603a', hi: 1.6, lift: 1.15, env: .5, fog: '#a04a44', fn: 24, ff: 160, w1: '#3f9c9c', w2: '#122a44', exp: 1.04, sky: ['#3a1f4e', '#a0385a', '#ff9a4a'], cloud: '#7a3a50', puff: 1.4, rain: 0, shaft: .3 };
const EVENING = { sun: '#ffb468', si: 5.2, dir: [18, 15, -13], h1: '#b0b8ee', h2: '#b07a4a', hi: 1.25, lift: 1, env: .5, fog: '#f0a088', fn: 38, ff: 240, w1: '#48cfb4', w2: '#125468', exp: 1.02, sky: ['#5a3f98', '#d86a90', '#ffb866'], cloud: '#ffc4a0', puff: .8, rain: 0, shaft: .7 };
const light = [[20, SWAMP], [90, SWAMP], [140, DEEP], [168, DEEP], [204, STEAM], [286, STEAM], [330, LAVA], [420, LAVA], [462, EVENING], [660, EVENING]];

function ground(s, d, h, side) {
  if (d < -.6) return lava(s) > .5 ? '#2a2428' : '#5a5638';
  if (lava(s) > .5) return h > 1 && h < 1.9 && side > 0 ? '#c2401c' : d < 4 ? '#38303a' : '#463a3e';
  if (pools(s) > .5) return h > 3.4 ? '#f0dcae' : h > 2 ? '#e8a24e' : h > 1 ? '#f3c77a' : '#d9793a';
  return d < 1.4 ? '#6a5c38' : s > 430 ? (d < 8 ? '#8fb84a' : '#6f9c40') : d < 6 ? '#6f8a3a' : '#4d7336';
}

const HIDE = '#2f86c4', BELLY = '#a8dcd6', leg = k => [cyl(0, 4.3 * k, 0, .78 * k, 4.8 * k, .78 * k, HIDE, { hard: 1, top: .92 }), cyl(0, -.2 * k, 0, .95 * k, .3 * k, .95 * k, '#1f5f94')];
// a long-neck, walking toward local +x
const longNeck = [ball(0, 7.6, 0, 4, 2, 2, HIDE), ball(0, 6.7, 0, 3.4, 1.5, 1.7, BELLY), limb([3, 8.2, 0], [6.4, 11.4, 0], 1, HIDE, { top: .7 }), limb([6.2, 11, 0], [8.2, 15, 0], .72, HIDE, { top: .75 }), ball(9, 15.4, 0, 1.25, .72, .72, HIDE), ball(9.6, 15.9, .6, .2, .2, .14, '#1c1c20'), ball(9.6, 15.9, -.6, .2, .2, .14, '#1c1c20'),
  limb([-3.2, 7.8, 0], [-7, 6.4, 0], 1, HIDE, { top: .6 }), limb([-6.8, 6.5, 0], [-10.5, 6.9, 0], .6, HIDE, { top: .25 })];
const GREEN = '#7a9a3c', club = [limb([0, .2, 0], [4, .5, 0], .85, GREEN, { top: .8, hard: 1 }), limb([3.9, .5, 0], [7.6, .55, .2], .68, GREEN, { top: .8, hard: 1 }), limb([7.5, .55, .2], [10.4, .6, .1], .54, GREEN, { top: .9, hard: 1 }), ball(11.1, .6, 0, 1, .8, 1.1, '#c9a25a', { hard: 1 }), ...[2, 4, 6, 8].map(x => cone(x, 1.35 - x * .02, 0, .3, .5, .2, '#e8d9a0'))];
const clubBody = [ball(0, 2.2, 0, 3.6, 1.9, 2.5, GREEN), ball(3.9, 1.9, 0, 1.3, 1, 1.2, GREEN), ball(4.4, 2.2, .75, .2, .2, .14, '#1c1c20'), ...[-2, -.7, .7, 2].flatMap(x => [-1.2, 0, 1.2].map(z => cone(x, 3.9 - Math.abs(z) * .5, z, .42, .6, .42, '#e8d9a0'))), ...[[-2, 1.5], [-2, -1.5], [2, 1.5], [2, -1.5]].map(([x, z]) => cyl(x, .5, z, .55, .8, .55, '#66803a'))];
// claws hang 1.7 under it, nose toward local -z
const flyer = [ball(0, 0, 0, .55, .5, 1.5, '#8a3fc0'), limb([0, .3, -1.2], [0, .8, -2.3], .3, '#8a3fc0'), cone(0, .8, -3.3, .3, 1, .3, '#ffb03a', { rx: -Math.PI / 2 }), box(-2.4, .3, .1, 2.2, .06, .8, '#ff5f9a', { rz: -.16 }), box(2.4, .3, .1, 2.2, .06, .8, '#ff5f9a', { rz: .16 }), limb([-.3, -.3, .3], [-.35, -1.5, .1], .1, '#ffb03a'), limb([.3, -.3, .3], [.35, -1.5, .1], .1, '#ffb03a')];

// ── the flyers' one moment. The shadow comes first and follows somebody; it stops following, darker; then the owner
// of the shadow comes down on that spot, and whoever is still in it is carried on a little way and let go. ──
// ── the herd: long-necks wade over in single file and a small one hurries after, a foot at a time ──
export const T = 54, STRIDE = 3.4, LIFT = 2.7, SPEED = 1.32, FROM = -38, FEET = [[2.5, 1.25], [2.5, -1.25], [-2.5, 1.25], [-2.5, -1.25]];
/** each: metres down the river, seconds behind the clock, how big. The third is the small one */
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

export const FLY = { FOLLOW: .4, LOCK: 1.7, DOWN: 2.75, UP: 3.1, DROP: 4.3, REACH: 1.9 };
/** where one is, and where its shadow is, at t. G is who it is after: { s, u, v } */
export function flight(R, G, t, out) {
  const { LOCK, DOWN, UP, DROP } = FLY, go = t < LOCK ? 0 : t < UP ? G.v * (t - LOCK) : G.v * (t - LOCK) + 4.4 * (t - UP), s = G.s + go;
  const wide = 5.5 * (1 - smooth(1.3, DOWN - .1, t)) + 16 * (1 - smooth(0, 1.2, t)), a = G.side * (t * 2.3 + .4), off = 15 * smooth(DROP, 7, t) * -G.side;
  const u = G.u * (1 - .6 * smooth(UP, DROP, t)), y = 2.35 + 6.4 * (1 - smooth(1.6, DOWN, t)) + 12 * (1 - smooth(0, 1.3, t)) + 1.9 * smooth(UP, UP + .7, t) + 17 * smooth(DROP, 6.8, t);
  out.s = s; out.u = u; const S = s + wide * Math.sin(a); out.x = R.cx(S) + u + wide * Math.cos(a) + off; out.z = -S; out.y = R.surfY(s) + y; return out;
}
function comesDown(R, id, s) {
  const { LOCK, DOWN, UP, DROP, REACH, FOLLOW } = FLY, G = { s, u: 0, v: 5.5, side: 1, who: -1, prey: -1 }, A = {}, B = {}, C = {};
  const body = { parts: flyer, G, pose(t, a) {
    flight(R, G, t, A); flight(R, G, t + .06, B); flight(R, G, t - .06, C); const dx = B.x - C.x, dz = B.z - C.z, dy = B.y - C.y, l = Math.hypot(dx, dz) || 1;
    a.x = A.x; a.y = A.y; a.z = A.z; a.yaw = Math.atan2(-dx, -dz); a.pitch = Math.max(-.7, Math.min(.6, dy / l * .7)) + .5 * near(t, DOWN, .22); a.roll = t < DOWN - .3 ? .45 * G.side : 0;
  } };
  const shade = { parts: [ball(0, 0, 0, 2.2, .05, 1.1, '#0c2c34')], r: REACH, clear: 1, pose(t, a) { flight(R, G, t, A); a.x = R.cx(A.s) + A.u; a.z = -A.s; a.y = R.surfY(A.s) + (t < FOLLOW || t > DROP + .4 ? 9 : .07); a.yaw = a.pitch = a.roll = 0; } };
  const push = (t, x, y, z, keep) => { for (const b of [t.tube?.body, t.rider]) if (b) { const v = b.linvel(); b.setLinvel({ x: v.x * keep + x, y: v.y * keep + y, z: v.z * keep + z }, true); } };
  return { id, s, wake: 15, every: 7, until: 10, warn: DOWN, bodies: [body, shade], act(tau, before, sim, piece) {
    if (before < 0 || tau < before) { G.who = G.prey = -1; G.s = Math.max(s - 6, Math.min(sim.leadS + 5, s + 6)); G.u = 0; G.v = 5.5; G.side = -G.side; }
    const at = t => t.rider.translation();
    if (G.prey < 0 && tau < 1) { let best = 1e9; for (const t of sim.tubers) { const q = -at(t).z; if (!t.seated || t.finished || q < s - 17 || q > s + 12) continue; const d = Math.abs(q - s + 2) + 3 * sim.rnd(); if (d < best) { best = d; G.prey = t.id; } } }
    const prey = sim.tubers.find(t => t.id === G.prey);
    if (prey && tau < LOCK) { const p = at(prey), v = -(prey.tube?.body || prey.rider).linvel().z, ds = -p.z + .8 - G.s; G.s += clamp(ds * .12, -.34, .34) + v / 60; G.u += clamp((p.x - R.cx(-p.z) - G.u) * .1, -.075, .075); G.u = clamp(G.u, -R.halfW(G.s) + 2, R.halfW(G.s) - 2); G.v = clamp(v, 3, 8); }
    else if (tau < LOCK) G.s += 5.5 / 60;
    if (tau >= DOWN && tau < UP && G.who < 0) {
      flight(R, G, tau, A); const x = R.cx(A.s) + A.u, z = -A.s; let best = REACH;
      if (before < DOWN) { sim.water.splash(x, z, .5); for (const t of sim.tubers) { const p = at(t), d = Math.hypot(p.x - x, p.z - z); if (d > REACH && d < 4.6 && t.seated && !t.finished) push(t, (p.x - x) / d * 2.6, .5, (p.z - z) / d * 1.6, 1); } }
      for (const t of sim.tubers) { const p = at(t), d = Math.hypot(p.x - x, p.z - z); if (d < best && t.seated && !t.finished && t.safeT <= 0 && t.bubbleT <= 0 && p.y - R.surfY(-p.z) < 2.6) { best = d; G.who = t.id; } }
      const t = sim.tubers.find(t => t.id === G.who); if (t) { sim._clearGrip(t); const p = at(t); sim.events.push({ t: 'piece', id, what: 'hit', who: t.id, x: p.x, y: p.y, z: p.z }); }
    }
    const got = sim.tubers.find(t => t.id === G.who); if (!got) return;
    if (!got.seated || got.finished) { G.who = -1; return; }
    if (tau < DROP) {                                      // hanging under it, tube and all
      const c = piece.bodies[0].at, p = got.tube.body.translation(), k = 7, vx = clamp((c.x - p.x) * k, -9, 9), vy = clamp((c.y - 2.25 - p.y) * k, -7, 7), vz = clamp((c.z - p.z) * k, -15, 4);
      push(got, vx, vy, vz, 0); const w = got.tube.body.angvel(); got.tube.body.setAngvel({ x: w.x * .8, y: w.y * .9, z: w.z * .8 }, true); got.stallT = 0;
    } else { push(got, 0, -1.5, -G.v - 2, 0); got.safeT = Math.max(got.safeT, 1); G.who = -1; }
  } };
}

/** trees that stand in the river: metres down it, metres across */
export const STAND = [[42, -5.2], [52, 4.6], [128, 1.2], [178, -5.4]];

export default {
  look: () => import('./dinosaur-valley-look.js?v=24'),
  id: 'dinosaur-valley', name: 'Dinosaur Valley', short: 'Dinosaurs', place: 'Somewhere older', sign: 'DINO VALLEY', bank: '#7ac74f',
  brief: 'Channels that split and join, a herd in the hot pools, and a chute beside the lava.',
  course, light, ground, stones: '#6d6a5e', isle: '#6f7a3e', isleMoss: 1.2, moss: .9,

  dress(R) {
    const marks = [];
    // a giant came down across the shallows: that is the rapid
    marks.push({ s: 109, side: 1, d: 1, wet: 1, parts: [limb([6, 2.4, 0], [-5.4, -.5, 1], 1.5, '#6a5140', { top: .7 }), ...[0, 1, 2, 3, 4].map(i => limb([6, 2.4, 0], [8.4, 2.4 + 2.6 * Math.cos(i * 1.25), 2.6 * Math.sin(i * 1.25)], .34, '#57412f', { top: .3 }))] });
    marks.push({ s: 100, side: -1, d: 2, parts: [limb([0, 0, 0], [3.4, .3, -6], .8, '#6a5140', { top: .6 })] });
    for (const [s, side, d] of [[186, 1, 3], [208, -1, 4], [232, 1, 6], [250, -1, 3], [270, 1, 3.4], [292, -1, 3]]) marks.push({ s, side, d, parts: steam('#eef4f0', .9 + .2 * Math.sin(s)) });
    // the volcano, and what runs down it beside the chute
    marks.push({ s: 660, u: 30, wet: 1, reach: 900, parts: at([cone(0, 34, 0, 62, 36, 62, '#5a4650'), cone(0, 63, 0, 11, 7, 11, '#3a2c34'), ...glow([cone(3, 60, 8, 5, 9, 4, '#ff6a26'), limb([4, 58, 12], [14, 30, 34], 1.8, '#ff7a2a')]), ball(-4, 84, 0, 16, 9, 14, '#7a6470'), ball(8, 96, 0, 22, 11, 18, '#8a7480')], 40, -4, -150, 0, 1.7) });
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
    for (const H of herd) {
      const [s, , k] = H, on = footing(R, H), mid = u => (on(1, u - 4.5) + on(1, u - 2) + on(1, u) + on(1, u + 2) + on(1, u + 4.5)) / 5;
      bodies.push({ parts: at(longNeck, 0, 0, 0, 0, k), pose(t, a) { const c = clock(H, t), u = FROM + SPEED * c; place(a, s, u, 2.4 * k + mid(u) - hollow(c) + .13 * k * Math.sin(c * Math.PI * 4 * SPEED / (STRIDE * k))); a.roll = .02 * Math.sin(c * 2 * Math.PI * SPEED / (STRIDE * k)); } });
      FEET.forEach(([dx, dz], j) => bodies.push({ parts: leg(k), r: .95 * k, pose(t, a) { const f = foot(H, j, t), row = dz > 0 ? 0 : 2, y = mix(on(row, f.a), on(row, f.b), f.f); place(a, s - dz * k, f.u, y + LIFT * f.up * k - hollow(clock(H, t))); } }));
    }
    // ── the tail: up, a long look at it, then round with the current ──
    const hw = R.halfW(TAIL), hh = heading(R, TAIL), px = R.cx(TAIL) + (hw + .9) * Math.cos(hh), pz = -TAIL - (hw + .9) * Math.sin(hh), WARN = 2;
    const tail = { parts: club, r: 0, pose(t, a) {
      const up = 1 - smooth(1.5, WARN + .35, t) + smooth(4.7, 5.4, t), go = smooth(WARN, 4.7, t) - smooth(5.2, 7.4, t);
      a.x = px; a.z = pz; a.y = R.surfY(TAIL) + .1 + 1.1 * up; a.yaw = hh + Math.PI - .85 + 1.7 * go + .09 * Math.sin(t * 9) * up * (t < WARN ? 1 : 0); a.pitch = 0; a.roll = .5 * up + .22 * Math.sin(Math.min(1, t / WARN) * Math.PI) - .01;
    } };
    // where the bots think the tail is: a stretch of the right-hand side
    const mark = { parts: [], r: 2.5, clear: 1, pose(t, a) { const h = hw - 4.4; a.x = R.cx(TAIL) + h * Math.cos(hh); a.z = -TAIL - h * Math.sin(hh); a.y = R.surfY(TAIL) + (t > WARN - .4 && t < 5.2 ? 0 : 5); a.yaw = a.pitch = a.roll = 0; } };
    return { moving: [
      { id: 'herd', s: HERD, always: 1, until: 40, bodies, act(tau, before, sim, p) {
        if (sim.pieces.ticks % 6 === 0) for (const b of p.bodies) if (b.r) { const c = b.at; if (Math.abs(c.x - R.cx(-c.z)) < 14) sim.water.press(c.x, c.z, 2.2, 1.3, 0); }
        // a foot comes down: a ring goes out from it
        if (before >= 0) for (const H of HERDS) FEET.forEach(([, dz], j) => { const was = foot(H, j, before).n, f = foot(H, j, tau), s = H[0] - dz * H[2]; if (f.n !== was && Math.abs(f.u) < R.halfW(s) + 1) { const h = heading(R, s); sim.water.splash(R.cx(s) + f.u * Math.cos(h), -s - f.u * Math.sin(h), .42 * H[2]); } });
      } },
      { id: 'tail', s: TAIL, wake: 25, every: 6.6, until: 16, warn: WARN, bodies: [tail, mark], act(tau, before, sim, p) {
        // two slaps while it makes up its mind, then the whole river feels it go round
        for (const b of [.35, 1.1]) if (before < b && tau >= b) sim.water.splash(px - 2.6 * Math.cos(hh), pz + 2, .35);
        if (tau > WARN + .4 && tau < 4.8 && sim.pieces.ticks % 14 === 0) { const a = p.bodies[0].at; sim.water.splash(a.x + 10.6 * Math.cos(a.yaw), a.z - 10.6 * Math.sin(a.yaw), .62, 5, 1.8); }
      } },
      comesDown(R, 'flyer', 186), comesDown(R, 'ptero', 456),
    ] };
  },
};
