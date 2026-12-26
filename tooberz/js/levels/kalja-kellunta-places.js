// KALJA KELLUNTA, where everything is. One table and a few paths, read by the level (which makes them solid)
// and by its look (which draws them), so what you see is what you hit. Pure: numbers and the river, no three.js.
import { turn, quat, clamp, smooth, mix, heading } from '../parts.js?v=26';
const PI = Math.PI, D = PI / 180;

/** a place to put things: position, turn about the vertical, size. `on` is a point of it in the world */
export const frame = (x, y, z, yaw, k = 1) => ({ x, y, z, yaw, k });
export const on = (f, x, y, z) => { const v = turn(quat(0, f.yaw, 0), x * f.k, y * f.k, z * f.k); return { x: v.x + f.x, y: v.y + f.y, z: v.z + f.z }; };
export const within = (f, x, y, z, yaw = 0, k = 1) => { const p = on(f, x, y, z); return frame(p.x, p.y, p.z, f.yaw + yaw, f.k * k); };
export const inRiver = (R, s, u, deg, dy = 0, k = 1) => frame(R.cx(s) + u, R.surfY(s) + dy, -s, heading(R, s) + deg * D, k);
export const water = (R, s, u) => ({ x: R.cx(s) + u, y: R.surfY(s) + .1, z: -s });
export const lob = (a, b, h, f, o) => { o.x = mix(a.x, b.x, f); o.y = mix(a.y, b.y, f) + 4 * h * f * (1 - f); o.z = mix(a.z, b.z, f); return o; };
const ST = smooth;

// ── the light ──────────────────────────────────────────────────────────────
/** how much of the sauna mist there is at s, 0..1 */
export const pale = s => ST(126, 168, s) * (1 - ST(212, 262, s));

// ── what is afloat ─────────────────────────────────────────────────────────
// kind, s, u, degrees from square, and how it is drawn. half length, half width and kilos are the kind's own
export const RAFTS = { raftSauna: [2.9, 1.8, 85, .45], raftTub: [1.2, 1.2, 22, .42], raftPallet: [2.1, 1.4, 32, .3], floatBun: [1.6, 1.6, 13, .36], raftGrill: [2, 1.5, 36, .3], floatSausage: [1.5, 1.5, 12, .34], rowboat: [1.9, .7, 34, .36], floatPike: [2.4, .8, 14, .4], raftPool: [1.5, 1.5, 15, .34], floatSwan: [1.5, 1.3, 13, .42] };
const OX = { col: '#8c3b2c' };
export const FLOATS = [
  ['raftTub', 31.5, 8, -14], ['raftSauna', 37, -7.4, 17], ['raftPallet', 43, 6.8, -16], ['floatBun', 50, -8.6, 14], ['raftGrill', 51, 9.4, -24], ['floatSausage', 57, 7.4, -20], ['rowboat', 62, -9.4, 60], ['floatPike', 66, 8.8, -30], ['raftPool', 71, -7.8, 8], ['floatSwan', 77, 7, 0], ['raftSauna', 80, -7.6, 18, OX],
  ['raftSauna', 182, 6.8, -18, { steam: 2 }], ['raftPool', 195, 6.6, -10], ['rowboat', 203, -7, 60], ['raftTub', 211, -8.8, 10], ['raftSauna', 212, 7.4, 20, OX], ['raftPallet', 219, -8.2, 20],
  ['floatBun', 440, -7.6, 12], ['raftSauna', 446, 7.6, -16], ['floatSausage', 538, -6.4, 10], ['raftGrill', 545, 7, -20],
];

// ── the jetties, and who runs off them ─────────────────────────────────────
export const JETTIES = [{ s: 36, len: 4.2, sign: 'uimaranta' }, { s: 185, len: 3.6 }];      // both on the left bank
export const jettyFrame = (R, s) => inRiver(R, s, -(R.halfW(s) + .9), 82);
export const RUN = 7, RUNV = 5.2, RUNFLY = .95;
/** when he goes in, and where */
export const plunge = (R, j) => { const f = jettyFrame(R, j.s), p = on(f, .1, 0, j.len + 3.6); return { t: (j.len + 9) / RUNV + RUNFLY, x: p.x, z: p.z, f }; };

// ── breakfast ──────────────────────────────────────────────────────────────
export const MOOSE = { s: 191, u: -7, turn: 52, dy: -.72, every: 17 };
/** out it wades, has a look at you, and goes home again. z along its own nose, a: its turn, walk 0..1, step: how far its legs have gone */
export function moose(t) {
  const c = ((t % MOOSE.every) + MOOSE.every) % MOOSE.every, out = 2.6 * ST(2, 6.4, c), back = 2.6 * ST(9.4, 13.8, c);
  return { c, z: out - back, a: PI * (ST(7.8, 9.4, c) + ST(15, 16.6, c)), step: 2.35 * (out + back) + 1.2 * (ST(7.8, 9.4, c) + ST(15, 16.6, c)) * PI,
    walk: ST(2, 2.5, c) * (1 - ST(5.9, 6.4, c)) + ST(9.4, 9.9, c) * (1 - ST(13.3, 13.8, c)) + .6 * (ST(7.8, 8.1, c) * (1 - ST(9.1, 9.4, c)) + ST(15, 15.3, c) * (1 - ST(16.3, 16.6, c))) };
}

// ── hay, allotments, and everybody on the way to the stage ─────────────────
export const HAY = [[-5.6, 1.6], [-6.6, 4.2], [5.2, 2.6], [6.8, 4.8], [4.6, 5.4]];                                      // drying poles, round the barn
export const PLOTS = [[226, 4.6, '#d99a2e'], [235.5, 5.2, '#4f8fb8'], [245, 4.6, '#c9543a'], [254.5, 5.2, '#7fa04a']];      // s, metres from the water, its paint
export const CARS = [[262, 5.4, '#d9822b'], [268.5, 5.8, '#5f9fb0'], [275, 5.4, '#e6d3a0'], [287, 5.8, '#8fae5a']];
export const WALKERS = [[256, 2.6], [265, 2.4], [272, 2.7], [280, 2.5], [289, 2.6]];

// ── the special stage ──────────────────────────────────────────────────────
// t = 0 is the moment the wheels leave the ground. The car goes over at a slant and comes down `on` metres further along
export const RALLY = { s: 318, on: 17, fly: 1.5, lead: 2.7, every: 9.8 };
export const LIP = [[-9, .1], [-3, .45], [1, 1.25], [4.4, 2.55], [5.1, 2.4], [5.6, -1.8]], LOW = .12;      // the far side is only a bank of gravel: it comes down where the river can see it
/** the line it takes: from the lip on the left bank to the lip on the right. Local x runs along it from the first one */
export function rallyLine(R, s = RALLY.s) {
  const X = (s, side, d) => R.cx(s) + side * (R.halfW(s) + d), A = [X(s, -1, 1.6), -s], s1 = s + RALLY.on, B = [X(s1, 1, 1.6), -s1], L = Math.hypot(B[0] - A[0], B[1] - A[1]), d = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], base = R.surfY(s);
  const at = (x, z = 0) => [A[0] + d[0] * x - d[1] * z, A[1] + d[1] * x + d[0] * z], land = (x, z = 0) => { const [X, Z] = at(x, z); return R.ground(X, Z) - base; };
  return { A, B, D: L, d, base, at, land, yaw: Math.atan2(-d[1], d[0]) };
}
/** where the car is t seconds after take-off, in the line's own frame (its nose along +x), or null */
export function carPath(R) {
  const Ln = rallyLine(R), { D, land } = Ln, g0 = land(-4.6), g1 = land(D + 4.6), T = RALLY.fly, X1 = D + 2.4, v = X1 / T, H = 2.5;
  const up = (x, zz = 0) => { const near = x < D / 2, z = near ? x + 4.6 : D + 4.6 - x; let h = land(x, zz); if (z > -9) for (let i = 0; i < 3; i++) if (z >= LIP[i][0]) { const r = (near ? g0 : g1) + (near ? 1 : LOW) * mix(LIP[i][1], LIP[i + 1][1], clamp((z - LIP[i][0]) / (LIP[i + 1][0] - LIP[i][0]), 0, 1)); h = mix(Math.max(r, h), land(x, zz), ST(2.4, 4.6, Math.abs(zz))); } return h; };
  const slope = x => (up(x + .9) - up(x - .9)) / 1.8, y0 = up(-.1), y1 = up(X1);
  // down on the bank, it turns down the river with everything locked, runs along beside you, finds the road again and goes
  const bend = q => 1.10 * ST(.02, .62, q) - .50 * ST(2.2, 3.2, q), pts = []; { let x = X1, z = 0; for (let i = 0; i <= 230; i++) { const q = i / 60, a = bend(q), sp = 13.5 - 4.5 * ST(0, .8, q) + 6 * ST(1.6, 3.2, q); pts.push([x, z, a]); x += Math.cos(a) * sp / 60; z -= Math.sin(a) * sp / 60; } } Ln.run = pts;
  const f = t => {
    if (t < -2.6 || t > T + 3.7) return null; const w = clamp(t / T, 0, 1), x = v * t;
    if (t < 0) return { x, y: up(x) + .22 + .05 * Math.sin(t * 31), rz: Math.atan(slope(x - .8)), ry: -.02 + .06 * Math.sin(t * 5), s: 1.6 };
    if (t < T) return { x, y: mix(y0, y1, w) + .22 + 4 * H * w * (1 - w), rz: mix(.30, -.20, w * w * (3 - 2 * w)), ry: -.62 * Math.sin(Math.min(1, w * 1.25) * PI * .5) * (1 - clamp((w - .7) / .3, 0, 1) * .8), rx: -.10 * Math.sin(w * PI), s: 1.6 };
    const q = t - T, i = Math.min(228, q * 60), k = i | 0, [xa, za, a] = pts[k], [xb, zb, a2] = pts[k + 1], X = mix(xa, xb, i - k), Z = mix(za, zb, i - k), A = mix(a, a2, i - k), slide = .62 * ST(.06, .45, q) * (1 - ST(.95, 1.7, q)) - .30 * ST(1.2, 1.7, q) * (1 - ST(1.9, 2.5, q)), c = Math.cos(A), n = Math.sin(A);
    return { x: X, z: Z, y: up(X, Z) + .22 - .34 * Math.exp(-q * 5) * Math.cos(q * 16), rz: Math.atan((up(X + c, Z - n) - up(X - c, Z + n)) / 2) + .13 * Math.exp(-q * 4) * Math.sin(q * 15), rx: -.13 * slide / .62, ry: A - .12 * Math.exp(-q * 6) + slide, s: 1.6 };
  };
  f.line = Ln; return f;
}

// ── the mill dam ───────────────────────────────────────────────────────────
export const DAM = 395, GAP = [5.9, 7.2];      // boards out from each bank, this far short of the middle

// ── the war beside it ──────────────────────────────────────────────────────
// The village stands on the right bank just past the dam, level with the water above it and turned to look up the river; the
// birds have a platform on the left. All of it goes round in eight seconds.
export const SIEGE = { s: 411, u: 7.6, turn: -34, k: 1.12, every: 8, stone: { t: 2.6, fly: 1.55, s: 402, u: -4.4, h: 2.6 }, pail: { t: .9, every: 4, fly: 1.5, s: 398, u: -3.2, h: 3.4 } };
export const WALL = { arm: 377, lead: 1, h: 2.8, logs: [{ x: -3.9, s: 401.5, u: 1.6, fly: 1.35 }, { x: -3.2, s: 405, u: -1.4, fly: 1.7 }] };
export function battle(R) {
  const top = R.surfY(391), a = SIEGE.turn * D, k = SIEGE.k, fu = SIEGE.u + k * (7.5 * Math.cos(a) + 3 * Math.sin(-a)), fort = inRiver(R, SIEGE.s, fu, SIEGE.turn, top + .15 - R.surfY(SIEGE.s), k), nest = inRiver(R, 399.5, -7.4, 8, .45 + top - R.surfY(399.5));
  return { top, fu, fort, nest, stove: within(fort, -.10, 0, 1, -.06, 1.42), ladle: within(fort, 4.55, 0, 2.55, -.62, 1.10) };
}
/** how far over the stove is leaning, c seconds into its eight */
export const lean = c => { const T = SIEGE.stone.t; return c < T ? -.42 * ST(T - .9, T - .15, c) + .9 * ST(T - .15, T, c) + .03 * Math.sin(c * 9) : c < T + 1.2 ? .9 * (1 - ST(T + .35, T + 1.2, c)) : .03 * Math.sin(c * 9); };
/** the big stone: on the stove's head, across, in, and another one. o.k is its size */
export function stoneAt(R, B, c, o) {
  const { t, fly, s, u, h } = SIEGE.stone, G = B.stove;
  if (c >= t && c < t + fly) { const f = (c - t) / fly; B.a1 ||= on(G, 0, 3.42, .1); B.g1 ||= water(R, s, u); lob(B.a1, B.g1, h, f, o); o.pitch = (c - t) * 4; o.roll = (c - t) * 1.5; o.k = .92; }
  else if (c >= t + fly && c < t + fly + .7) { const q = c - t - fly, g = B.g1 ||= water(R, s, u); o.x = g.x; o.z = g.z; o.y = g.y - 9 * q; o.pitch = 6; o.roll = 2.3; o.k = q < .12 ? .92 : 0; }
  else { const r = lean(c), p = on(G, 0, 1.52 + 1.9 * Math.cos(r) - .1 * Math.sin(r), 1.9 * Math.sin(r) + .1 * Math.cos(r)); o.x = p.x; o.y = p.y; o.z = p.z; o.pitch = r; o.roll = 0; o.k = .92 * (c >= t ? ST(t + fly + .7, t + fly + 1.2, c) : 1); }
  o.yaw = G.yaw; return o;
}
/** the bucket off the end of the ladle, twice round */
export function pailAt(R, B, c, o) {
  const { t, every, fly, s, u, h } = SIEGE.pail, q = ((c - t) % every + every) % every; B.a2 ||= on(B.ladle, 0, 1.45, .95); B.g2 ||= water(R, s, u);
  if (q < fly) { lob(B.a2, B.g2, h, q / fly, o); o.k = 1; } else if (q < fly + .6) { o.x = B.g2.x; o.z = B.g2.z; o.y = B.g2.y - 9 * (q - fly); o.k = 0; } else { Object.assign(o, B.a2); o.y -= .5 * B.ladle.k; o.k = 0; }
  o.yaw = B.ladle.yaw; o.pitch = q < fly ? q * 7 : 0; o.roll = q < fly ? 1.2 : 0; return o;
}
/** two logs of the wall give way (t = 0), come down in the river, and float off with it */
export function logAt(R, B, i, t, o) {
  const L = WALL.logs[i]; if (t < 0) { const p = on(B.fort, L.x, .9, .3); o.x = p.x; o.y = p.y; o.z = p.z; o.yaw = B.fort.yaw; o.pitch = t > -1 ? .05 * Math.sin(t * 40) * (1 + t) : 0; o.roll = 0; return o; }
  B.w ||= WALL.logs.map(l => [on(B.fort, l.x, .9, .3), water(R, l.s, l.u)]);
  if (t < L.fly) { lob(...B.w[i], WALL.h, t / L.fly, o); o.yaw = B.fort.yaw + t * .6; o.pitch = 0; o.roll = t / L.fly * (2 * PI + PI / 2) * (i ? 1 : -1); return o; }
  const q = t - L.fly, s = L.s + 3.2 * q, u = L.u + .5 * Math.sin(q); o.x = R.cx(s) + u; o.z = -s; o.y = R.surfY(s) - .05 + .9 * Math.exp(-q * 1.6) * Math.sin(q * 5) + .06 * Math.sin(q * 3) - 3 * ST(15, 18, q);
  o.yaw = B.fort.yaw + L.fly * .6 + q * .5; o.pitch = 0; o.roll = PI / 2 * (i ? 1 : -1) + .3 * Math.exp(-q) * Math.sin(q * 6); return o;
}
