// What the West Coast looks like up close. Manual: LOOKS.md. The people, the animals and the trunks are in west-coast-figures.js.
import { KIND, wall, reeds, tuft, fern, scotsPine, boulder, Buf, U } from '../look-kit.js?v=60';
import * as THREE from '../../vendor/three.module.min.js';
import { heading } from '../parts.js?v=60';
import { LOG, LOGR, LOGL, MOUTH, BRIDGE, TOWN, DOCK, CHUTES, CHUTE, PAINT as SHOPS } from './west-coast.js?v=60';
import { skin, st, trunk, crown, folk, lion, boat, whale, fluke, girth, surfer, beaver } from './west-coast-figures.js?v=60';
const { TRIM, BOARD, PLANK, WOOD, LOG: ROUND, CLOTH, CLAY, PAINT, NEON, RUBBER, STONE, CRAG, GLASS, TIN } = KIND, PI = Math.PI, cos = Math.cos, sin = Math.sin, mix = (a, b, k) => a + (b - a) * k;
const RED = '#dc4528', RED2 = '#b63820', CREAM = '#fbf1dc', TEAL = '#2f7a78', INK = '#22384f', FLAGS = ['#e2574c', '#f7f0de', '#f2b92e', '#3f8fc1', '#5fa86a'];
let done = false;                                                    // until everything is up, the simple marks stay

export const ground = {
  smooth: 1,
  colour(s, d, h) {
    if (s > TOWN - 3) return d < .3 ? '#5a4a3e' : d < 11 ? '#8a7a66' : '#9aa65a';
    if (s > MOUTH + 8) return d < .7 ? '#a88f64' : d < 5 ? '#ecd296' : h > 4 ? '#c8a64a' : '#b9ad58';
    return d < -.4 ? '#3a3226' : d < .9 ? '#5a4128' : d < 4 ? '#7c5230' : '#6b5a2c';
  },
  glsl: `float dune = step(${(-MOUTH - 8).toFixed(1)}, vG.z);
  if (dune > .5) { float m = smoothstep(.42, .62, gn(vG.xz * .42) * .65 + gn(vG.xz * 1.9) * .35); col = mix(col * (.72 + .5 * gn(vG.xz * 6.)), vec3(.13, .25, .04) * (.7 + .7 * gn(vG.xz * 3.1)), m * smoothstep(.3, 1.4, d)); float nd = gn(vG.xz * vec2(5.5, 2.4) + 3. * gn(vG.xz * 1.1)), fl = gn(vG.zx * vec2(4.6, 7.) + 11.); col = mix(col, vec3(.36, .13, .035) * (.8 + .5 * gn(vG.xz * 2.)), smoothstep(.54, .59, nd) * (1. - .55 * m) * .8); col = mix(col, vec3(.05, .035, .018), smoothstep(.70, .74, fl) * .6); col += vec3(.10, .13, .02) * smoothstep(.70, .74, gn(vG.xz * 3.3 + 31.)) * m; }
  else if (h > .1) col *= .86 + .22 * gn(vec2(vG.x * 2.1, vG.z * 7.));`,
};
export const marks = () => done ? false : undefined;
export const scatter = () => done ? false : undefined;

const NAMES = ['CHOWDER', 'BAIT', 'SURF', 'TAFFY', 'HOTEL', 'KITES', 'CRABS', 'ARCADE', 'BOOKS', 'DINER'];
function boards(kit) {
  const list = NAMES.map((n, i) => ({ id: n, w: 512, h: 128, draw(g, w, h, text) { const c = [[INK, '#ffe2a0'], ['#fbf1dc', '#c33a26'], ['#c33a26', '#fff3d8'], [TEAL, '#fff3d8']][i % 4]; g.fillStyle = c[0]; g.fillRect(0, 0, w, h); g.strokeStyle = c[1]; g.lineWidth = 6; g.strokeRect(9, 9, w - 18, h - 18); text(n, 78, w / 2, h / 2 + 4, c[1], undefined, n.length > 6 ? .82 : 1); } }));
  const plain = (id, w, h, bg, ink, lines, px) => list.push({ id, w, h, draw(g, W, H, text) { g.fillStyle = bg; g.fillRect(0, 0, W, H); lines.forEach((t, i) => text(t, px, W / 2, H * (i + .5) / lines.length + 3, ink)); } });
  plain('trees', 512, 128, '#6b4226', '#ffe2a0', ['VERY BIG TREES'], 50); plain('vacancy', 512, 128, '#6b4226', '#ffe2a0', ['NO VACANCY'], 66); plain('ferry', 512, 128, TEAL, CREAM, ['FERRY'], 88); plain('late', 512, 128, CREAM, TEAL, ['USUALLY LATE'], 58);
  plain('welcome', 1024, 256, INK, '#ffe2a0', ['WELCOME BACK', 'TO DRY LAND, MOSTLY'], 78); plain('tuesday', 1024, 128, CREAM, '#c33a26', ['WE SURVIVED TUESDAY'], 74);
  plain('parking', 256, 256, CREAM, '#2f6a4a', ['BOATS', 'ONLY', '2 HOURS'], 54); plain('polite', 512, 128, '#f2b92e', INK, ['SEA LIONS. BE POLITE'], 40); plain('damp', 512, 128, '#c33a26', CREAM, ['DAMP SALE'], 70); plain('seas', 256, 64, INK, CREAM, ['SEAS THE DAY'], 30); plain('knot', 256, 64, INK, CREAM, ['KNOT TODAY'], 34); plain('cod', 256, 64, INK, CREAM, ['COD SQUAD'], 36);
  plain('logs', 512, 128, '#6b4226', '#ffe2a0', ['BEAVER LOGGING CO.'], 44); plain('days', 256, 128, '#f2b92e', INK, ['0 DAYS', 'WITHOUT A SPLASH'], 26);
  kit.signs(list);
}

export function build(view, add, R, kit) {
  done = false; boards(kit);
  const { phone } = kit, spot = (s, side, d, face = PI / 2, wet = 0) => { const x = R.cx(s) + side * (R.halfW(s) + d); return { s, side, d, x, y: wet ? R.surfY(s) : R.ground(x, -s), z: -s, yaw: heading(R, s) - side * face, k: 1 }; };
  const mid = s => [R.cx(s), R.surfY(s), -s, heading(R, s)], air = [], beams = [], turning = [];

  const rows = { forest: [], bay: [], town: [] }, into = (where, list, draw) => rows[where].push(...list.map(p => ({ ...p, draw }))), here = s => [{ s, x: 0, y: 0, z: 0 }];       // one drawing per 62 m, not one per thing
  const one = f => { let got = null; const was = kit.add; kit.add = o => got = was(o); f(); kit.add = was; return got; };

  const bark = own(kit, 'bark', 0, '.44,.15,.05');
  // ── the big trees ────────────────────────────────────────────────────────
  const N = phone ? 12 : 22, tree = (n, far) => kit.keep('tree' + n + far, () => kit.build(b => { const rnd = kit.rnd(n), H = 30 + rnd() * 7; trunk(b, rnd, 1.7, H, { n: far ? 8 : N, stubs: far ? 0 : 5, tip: 1 }); crown(b, rnd, H * .42, H + 5, 5.4, far ? 6 : phone ? 8 : 11, far ? 6 : 8); if (!far) crown(b, rnd, H * .3, H * .36, 2.6, 2, 5, 1.2, .4); }, { at: 'land' }));
  const works = p => CHUTES.some(c => c.side === p.side && Math.abs(p.s - c.s) < 5.5 && p.d < 16);
  const wood = kit.along({ from: -30, to: MOUTH - 6, every: 6.2, d: [3, 34], k: [.62, 1.4], chance: .86, seed: 31 });
  for (const p of wood) { const need = 3.1 * p.k + .4; if (p.d < need) { p.d = need; p.x = R.cx(p.s) + p.side * (R.halfW(p.s) + need); p.y = R.ground(p.x, -p.s); } }
  const giants = [[38, 1, 3.4], [50, -1, 4.6], [76, 1, 4.4], [98, -1, 3.8], [111, 1, 5.3], [126, -1, 4.8], [136, 1, 5], [148, 1, 4.4], [206, 1, 4], [224, -1, 4.7], [246, 1, 3.7]].map(([s, side, r]) => ({ ...spot(s, side, r * 1.5 + .5), r }));
  kit.scatter(wood.filter(p => !works(p) && !giants.some(g => Math.hypot(g.x - p.x, g.z - p.z) < g.r * 1.7 + 3 * p.k) && Math.abs(p.s - LOG) > LOGL - 1), [tree(1, 0), tree(2, 0)], tree(3, 1), { at: phone ? 34 : 62, end: phone ? 110 : 150, mat: bark });
  into('forest', giants, (b, p) => { const rnd = kit.rnd(p.s | 0), H = 40; trunk(b, rnd, p.r, H, { n: phone ? 18 : 34, stubs: 7, tip: 1 }); crown(b, rnd, 17, H + 6, p.r * 2.5, phone ? 6 : 9, 9);
    if (p.s === 50) {                                                // somebody lives in this one
      const R0 = p.r * 1.42; b.move(0, 0, 0, -.12); b.box(-1, -.6, R0 - 1.3, 1, 2.3, R0 + .12, '#7a4630', WOOD); b.box(-.62, 0, R0 + .1, .62, 1.95, R0 + .17, '#2f7a6a', BOARD); b.oval(.42, .95, R0 + .22, .06, .06, .06, '#f2c14e', PAINT, 6, 5); b.quad([-.3, 1.2, R0 + .19], [.3, 1.2, R0 + .19], [.3, 1.7, R0 + .19], [-.3, 1.7, R0 + .19], [.3, 1, 0], GLASS, [0, 0, 1, 1]);
      b.box(-1.3, 2.3, R0 - 1, 1.3, 2.46, R0 + .8, '#6f8c34', CLOTH); for (const [x, y, w] of [[-1.5, 4.2, .5], [1.3, 5.6, .42]]) { const z = p.r * 1.13; b.box(x - w - .12, y - w - .12, z - .8, x + w + .12, y + w + .12, z + .1, CREAM); b.quad([x - w, y - w, z + .12], [x + w, y - w, z + .12], [x + w, y + w, z + .12], [x - w, y + w, z + .12], [.4, 1, 0], GLASS, [0, 0, 1, 1]); b.box(x - .03, y - w, z + .12, x + .03, y + w, z + .16, CREAM); }
      b.pole([2.6, -1, R0 + .6], [2.6, 1.5, R0 + .6], .06, .06, '#6a4a30', WOOD, 5); b.box(1.7, 1.2, R0 + .64, 3.5, 1.72, R0 + .7, '#6b4226', WOOD); b.sign('vacancy', 1.74, 1.23, 3.46, 1.69, R0 + .72); b.pole([.9, 7, p.r * .9], [1.4, 8.6, p.r * 1.1], .16, .14, '#4a4a50', TIN, 6); b.pop(); } });
  // behind them more trunks, dark, one after another, with no tops you can see; and what has fallen between
  const deep = kit.along({ from: -20, to: MOUTH - 14, every: 3.1, d: [11, 33], k: [.8, 1.5], chance: .74, even: 1, seed: 57 }).filter(p => !works(p) && !giants.some(g => Math.hypot(g.x - p.x, g.z - p.z) < g.r * 1.7 + 3) && !(Math.abs(p.s - LOG) < LOGL + 2 && p.d < 16) && !wood.some(w => Math.hypot(w.x - p.x, w.z - p.z) < 3.4));
  into('forest', deep, (b, p) => { const rnd = kit.rnd(p.s * 7 | 0), H = phone ? 40 : 46 + 8 * rnd(); trunk(b, rnd, 1.5, H, { n: phone ? 7 : 10, stubs: 0, tip: 1 }); crown(b, rnd, H * .4, H + 3, 5, phone ? 3 : 5, phone ? 5 : 7); });
  into('forest', kit.along({ from: 6, to: MOUTH - 12, every: 9, d: [3.4, 11], k: [.8, 1.35], chance: .7, even: 1, seed: 63 }).filter(p => !works(p) && !giants.some(g => Math.hypot(g.x - p.x, g.z - p.z) < g.r * 1.75 + 2.4 * p.k) && Math.abs(p.s - LOG) > LOGL + 4 && !wood.some(w => Math.hypot(w.x - p.x, w.z - p.z) < 3.6 * w.k)), (b, p) => { const rnd = kit.rnd(p.s * 3 | 0), L = 3.2 + rnd() * 2.4, r = .55 + rnd() * .3;
    b.pole([0, r * .6, -L * .5], [0, r * .75, L * .5], r, r * .8, '#a04a2c', WOOD, phone ? 7 : 11, '#e8ab6a'); for (let i = 0; i < 5; i++) b.oval((rnd() - .5) * r * .7, r * 1.5, (i / 4 - .5) * L * .8, r * .55, r * .24, .5 + .3 * rnd(), i % 2 ? '#6f8c34' : '#86a83e', CLOTH, 7, 4);
    if (p.s * 10 % 2 < 1.2) { const z = -L * .5; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + rnd() * .4, q = r * (1.9 + rnd()); b.pole([0, r * .7, z + .3], [q * cos(a), r * .8 + q * sin(a), z - .35 - rnd() * .3], r * .42, .07, i % 2 ? '#7d4028' : '#93502f', WOOD, 5); } b.oval(0, r * .75, z - .12, r * 1.5, r * 1.45, .3, '#4a2c1c', TRIM, 9, 6); } });
  { const p = giants[1]; air.push(...kit.smoke(p.x + 3.4 * sin(p.yaw), p.y + 8.8, p.z + 4.6 * cos(p.yaw), .7, 6)); }
  into('forest', [[45, -1, 1.6, 'wave'], [46.4, -1, 2, 'up'], [103, 1, 1.8, 'up'], [158, 1, 1.5, 'wave'], [159.4, 1, 1.9, 'up']].map(([s, side, d, w]) => ({ ...spot(s, side, d, 1.1), w })), (b, p) => folk(b, kit.rnd(p.s * 10 | 0), { do: p.w, hat: 'ranger', shirt: '#b9a26a', legs: '#4f6a3a', boots: '#4a3020' }));
  into('forest', [spot(26, 1, 1.6, 1.05)], b => { for (const x of [-1.7, 1.7]) b.pole([x, -.6, 0], [x, 2.5, 0], .16, .14, '#7a4a30', WOOD, 7); b.box(-2, 1.25, -.09, 2, 2.25, .09, '#6b4226', WOOD); b.sign('trees', -1.9, 1.32, 1.9, 2.18, .12); b.box(-2.2, 2.5, -.4, 2.2, 2.62, .4, '#6f8c34', CLOTH); });
  // the beavers, and what they are here for: logs up on the bank, a chute, and nobody looking where it ends
  into('forest', CHUTES.map(c => ({ ...spot(c.s, c.side, 0, 0, 1), side: c.side })), (b, p) => { const k = p.side, X = CHUTE.x, Y = CHUTE.y, rnd = kit.rnd(p.s | 0), at = f => [k * mix(-.7, X, f), mix(.55, Y - .1, f)];
    const [x0, y0] = at(0), [x1, y1] = at(1); for (const z of [-.4, 0, .4]) b.beam([x0, y0, z], [x1, y1, z], .38, z ? '#a97c4a' : '#b98a54', PLANK, .12); for (const z of [-.68, .68]) { b.pole([x0, y0 + .3, z], [x1, y1 + .3, z], .17, .15, '#93502f', WOOD, phone ? 5 : 8, '#e8ab6a'); }
    for (const f of [.22, .48, .74, .98]) { const [x, y] = at(f); for (const z of [-1, 1]) b.pole([x, -1.4, z * 1.05], [x, y + .12, z * .66], .14, .12, '#7a4a30', WOOD, 6); b.beam([x, y - .16, -.9], [x, y - .16, .9], .16, '#7a4a30', WOOD); if (f > .4) { b.beam([x, .4, -1.05], [x, y - .5, .85], .1, '#8a5a3a', WOOD); b.beam([x, .4, 1.05], [x, y - .5, -.85], .1, '#8a5a3a', WOOD); } }
    b.box(k > 0 ? X : -X - 4.4, Y - .3, -2, k > 0 ? X + 4.4 : -X, Y - .06, 2, '#a97c4a', PLANK); for (const x of [X + .4, X + 4]) for (const z of [-1.8, 1.8]) b.pole([k * x, -1, z], [k * x, Y - .3, z], .18, .16, '#7a4a30', WOOD, 6);
    for (const [y, n] of [[.4, 3], [1.1, 2], [1.8, 1]]) for (let i = 0; i < n; i++) { const x = k * (X + 2.1 + (i - (n - 1) / 2) * .84 + .8); b.pole([x, Y + y - .06, -1.75 + .2 * rnd()], [x, Y + y - .06, 1.7 - .2 * rnd()], .41, .39, '#a04a2c', WOOD, phone ? 7 : 11, '#e8ab6a'); }
    for (const [x, z, w, a] of [[.7, 1.45, 'point', -.5], [1, -1.5, 'run', .4]]) { b.move(k * (X + x), Y - .06, z, -k * (PI / 2 + a), 0, 0, 1.15); beaver(b, { do: w }); b.pop(); }
    b.move(k * 2.3, 0, 2.2, k * -.25); for (const x of [-1.5, 1.5]) b.pole([x, -1.4, 0], [x, 2.7, 0], .11, .1, '#7a4a30', WOOD, 6); b.box(-1.8, 1.75, -.07, 1.8, 2.6, .07, '#6b4226', WOOD); b.sign('logs', -1.7, 1.8, 1.7, 2.55, .1); b.box(-.75, 1.05, -.05, .75, 1.65, .05, '#f2b92e', PAINT); b.sign('days', -.7, 1.08, .7, 1.62, .08); b.pop(); });
  // one that came down across the river, and what has moved in on it
  { const s = 90, [cx, cy, cz, h] = mid(s), W = R.halfW(s) + 9; into('forest', here(s), b => { b.move(cx, cy, cz, h + .16); const rnd = kit.rnd(5), at = k => [mix(-W, W, k), 8.8 + 2.6 * k - 1.1 * sin(k * PI), 0], r = k => 1.75 - .7 * k, n = phone ? 10 : 18;
    skin(b, Array.from({ length: 9 }, (_, k) => Array.from({ length: n }, (_, i) => { const [x, y, z] = at(k / 8), a = i / n * 2 * PI, q = r(k / 8) * (i % 2 ? 1.05 : .95); return [x, y + q * cos(a), z + q * sin(a)]; })), (k, i) => cos(i / n * 2 * PI) > .55 ? ['#7c9a38', .8 + .3 * (i % 2)] : ['#a04c2e', i % 2 ? 1.1 : .6], WOOD, (k, i) => [i / n * 14 / 5.2, k * 2]);
    for (let i = 0; i < 15; i++) { const k = .08 + rnd() * .84, [x, y] = at(k), L = .8 + rnd() * 2.2, z = (rnd() - .5) * 2; b.sway({ dir: [.16, 0, .1], from: [x, y, z], to: [x, y - L - r(k), z], hz: .3, ph: rnd() }, () => { b.pole([x, y - r(k) * .7, z], [x + .1, y - r(k) - L, z], .05, .015, '#6f8c34', TRIM, 3); for (let j = 1; j < 4; j++) b.oval(x + .05 * j, y - r(k) - L * j / 4, z, .13, .17, .05, '#86a83e', TRIM, 5, 3); }); }
    b.pop(); }); }
  const FERN = ['#4f9a34', '#6fb23c', '#3f8438', '#86bf4a'], lay = kit.along({ from: -24, to: MOUTH - 3, every: phone ? 1.5 : .62, d: [.35, 9], k: [.8, 2.2], chance: .85, tints: FERN, seed: 8 });
  kit.scatter(lay.filter(p => Math.abs(p.s - LOG) > LOGL + 1), [fern(kit.rnd(1), 9), fern(kit.rnd(2), 8)], null, { sway: 1, cast: false, end: phone ? 60 : 85, thin: 0 });
  const woods = view.banks.length;
  // wet stones in the edge, all the way down to the sea and round the bay
  const stones = (name, list) => { const by = new Map(), len = phone ? 126 : 62; for (const p of list) { const k = Math.floor(p.s / len); by.set(k, [...by.get(k) || [], p]); } for (const [k, some] of by) kit.place(kit.mesh(kit.keep(name + k, () => { const b = new Buf(), rnd = kit.rnd(k + 9); for (const p of some) boulder(b, rnd, p.x, p.y, p.z, p.r * p.k * (p.wide || 1), p.r * p.k * (p.tall || .75), p.r * p.k * (p.wide || 1), new THREE.Color(p.tint || '#8a8478'), R.surfY(p.s), p.moss, phone ? 1 : p.k > 2 ? 2 : 1, 7); return b.geo(); }), { rock: 1 }), (k + .5) * len, len / 2); };
  stones('edge', [...kit.along({ from: -20, to: MOUTH + 4, every: 1.7, d: [.05, 1.3], k: [.5, 1.35], chance: .72, tints: ['#8a8478', '#77766e', '#958a76'], seed: 12 }).map(p => ({ ...p, r: .62, moss: 1.3 })), ...[...kit.along({ from: MOUTH + 4, to: TOWN - 6, every: 3.4, d: [.1, 3], k: [.5, 1.7], chance: .6, tints: ['#6f6a68', '#85786c', '#5f6268'], seed: 14 }),
    // the stacks: what is left of the cliff
    ...[[270, 1, 7, 6, 2.1], [275, 1, 12, 7.4, 1.5], [272, -1, 8, 6.4, 1.8], [281, -1, 14, 8, 1.4], [298, 1, 10, 5, 1.7], [350, -1, 12, 6.4, 1.3], [384, 1, 15, 7, 1.5], [424, -1, 13, 6, 1.5], [440, 1, 14, 5.4, 1.4]].map(([s, side, d, k, tall]) => ({ ...spot(s, side, d), k, tall, wide: .8, tint: '#7c6a5e' }))].map(p => ({ ...p, r: .72, moss: .55 }))]);
  { // light through the roof of the forest, one shaft at a time
    const D = [-.42, -.86, .3]; for (const [s, u] of [[22, -4], [34, 5], [44, -1], [62, 4], [70, -5], [84, 3], [112, -4], [120, 4], [134, 0], [142, -6], [154, 3], [196, -3], [212, 5], [218, -5], [234, 2], [242, -4]]) { const x = R.cx(s) + u, y = R.surfY(s), L = 19 + 4 * sin(s); beams.push({ from: [x - D[0] * L, y - D[1] * L, -s - D[2] * L], dir: D, r: 1.5 + .5 * sin(s * 3), len: L * 1.02, k: phone ? .3 : .42 }); } }

  const HOLES = [[7, 2], [.6, -2.4], [-5.4, 1.4]];                     // where the sky gets in
  // ── the hollow log ───────────────────────────────────────────────────────
  { const [cx, cy, cz, h] = mid(LOG), r0 = LOGR - .86, n = phone ? 22 : 44, lo = -.36, hi = PI + .36, L = LOGL, ang = i => mix(lo, hi, i / n), ring = (r, z, j) => Array.from({ length: n + 1 }, (_, i) => { const a = ang(i), q = r + j * (i % 2 ? .16 : 0) + j * .1 * sin(i * 1.7 + z); return [q * cos(a), .5 + q * sin(a), z]; });
    const strip = (b, rings, paint, kind, uv) => { const base = b.n, w = n + 1; rings.forEach((r, k) => r.forEach((p, i) => { const [c, l] = paint(k, i); b.col(c); b.v(...p, kind, ...uv(k, i), l); })); for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < n; i++) { const a = base + k * w + i, d = a + w; b.i.push(a, a + 1, d, d, a + 1, d + 1); } };
    kit.place(kit.mesh(kit.keep('hollow', () => kit.build(b => { b.move(cx, cy, cz, h); const rnd = kit.rnd(77), zs = [-1, -.6, -.2, .2, .6, 1].map(f => f * L), out = LOGR + 1.7;
      strip(b, zs.map(z => ring(r0, z, 1)), (k, i) => ['#8a4a2c', (i % 2 ? .95 : .5) * (.7 + .5 * Math.abs(zs[k]) / L)], WOOD, (k, i) => [i / n * 34 / 5.2, k * 2.4]);
      strip(b, zs.map((z, k) => ring(out + (k === 5 ? .5 : 0), z, 2.2)), (k, i) => { const up = sin(ang(i)); return up > .62 + .2 * sin(i * 2.7 + k) ? ['#7c9a38', .75 + .35 * (i % 2)] : ['#a04a2c', i % 2 ? 1.1 : .55]; }, WOOD, (k, i) => [i / n * 60 / 5.2, k * 2.4]);
      // the sawn end: pale wood, its years in rings, a bark edge
      for (const [z, s] of [[L, 1], [-L, -1]]) { const R9 = 9; for (let q = 0; q < R9; q++) { const a = mix(r0, out + .3, q / R9), c = mix(r0, out + .3, (q + 1) / R9), col = q === R9 - 1 ? '#8a4026' : q === 0 ? '#c07038' : q % 2 ? '#f0b878' : '#dc9450'; strip(b, [ring(a, z + s * .02, q ? 0 : 1), ring(c, z + s * .02, q === R9 - 1 ? 2.2 : 0)], (k, i) => [col, 1], TRIM, () => [0, 0]); } }
      for (let i = 0; i < 9; i++) { const a = mix(.1, PI - .1, i / 8), c = cos(a), s = sin(a); b.quad([c * r0, .5 + s * r0, L + .05], [c * r0 + .1 * s, .5 + s * r0 + .1 * c, L + .05], [c * out * (.8 + .2 * rnd()), .5 + s * out * (.8 + .2 * rnd()), L + .05], [c * out * .82, .5 + s * out * .82, L + .05], '#8f4f28'); }          // cracks
      // lanterns of the forest: shelf mushrooms that glow, and roots hanging in
      const wallAt = (a, z, q) => [q * cos(a), .5 + q * sin(a), z], ragged = (a, z, r, q, c0, c1, kind) => { const n = 12, v = (p, c) => { b.col(c); return b.v(...p, kind, 0, 0); }, m = v(wallAt(a, z, q), c0), e = Array.from({ length: n }, (_, i) => { const t = i / n * 6.283, k = r * (.72 + .5 * rnd()); return v(wallAt(a + k * cos(t) / q, z + k * sin(t), q), c1); }); for (let i = 0; i < n; i++) b.i.push(m, e[i], e[(i + 1) % n]); };
      for (let i = 0; i < (phone ? 9 : 17); i++) { const side = i % 2, a0 = .12 + rnd() * .62, z = mix(-.9, .9, (i + rnd() * .6) / (phone ? 9 : 17)) * L, gold = i % 4 === 3, c = gold ? '#ffcf6a' : '#7dffc0'; ragged(side ? PI - a0 : a0, z, 1.7, r0 - .07, gold ? '#a8702c' : '#3f9a68', '#6e3a22', CLAY);
        for (let j = 0; j < 3; j++) { const a1 = a0 + [0, .1, -.09][j], a = side ? PI - a1 : a1, k = [.46, .3, .24][j] * (.8 + rnd() * .4), zz = z + [0, .55, -.5][j], [x, y] = wallAt(a, 0, r0 + .02), s = side ? 1 : -1; b.pole([x - s * .1, y - k * .75, zz], [x + s * k * .5, y - k * .05, zz], k * .3, k * .36, '#f3e6c4', CLAY, 7); b.oval(x + s * k * .5, y, zz, k * 1.02, k * .2, k * 1.02, '#f6ecd0', CLAY, 11, 5); b.oval(x + s * k * .5, y + k * .12, zz, k * 1.12, k * .62, k * 1.12, c, NEON, 11, 7); for (const [dx, dz] of [[.35, .5], [.2, -.55], [.75, -.05]]) b.oval(x + s * k * (.5 + dx * .7), y + k * .6, zz + k * dz * .8, k * .17, k * .09, k * .17, '#fffbe6', NEON, 6, 4); } }
      for (const [z, x] of HOLES) { const a = Math.acos(x / r0); ragged(a, z, 1.42, r0 - .1, '#3a1c10', '#4a2616', TRIM); ragged(a, z, 1.02, r0 - .14, '#fff6cc', '#ffe08a', NEON); }
      for (let i = 0; i < 18; i++) { const a = .7 + rnd() * 1.75, z = (rnd() * 1.8 - .9) * L, l = .5 + rnd() * 1.1, x = r0 * cos(a), y = .5 + r0 * sin(a); b.sway({ dir: [.1, 0, .06], from: [x, y, z], to: [x, y - l, z], hz: .4, ph: rnd() }, () => b.pole([x, y + .1, z], [x * .97, y - l, z], .07, .015, '#c08a58', TRIM, 4)); }
      // ferns and a very slow resident on the roof
      for (let i = 0; i < 26; i++) { const a = .55 + rnd() * 2, z = mix(-L, L, rnd()), x = out * cos(a), y = .5 + out * sin(a) + .1; for (let j = 0; j < 7; j++) { const t = j / 7 * 6.28 + i, l = .9 + rnd() * .6; b.tri([x - sin(t) * .14, y, z + cos(t) * .14], [x + sin(t) * .14, y, z - cos(t) * .14], [x + cos(t) * l, y + l * .45, z + sin(t) * l], j % 2 ? '#5fa83a' : '#7cc048', TRIM); } }
      b.gloss = .95; b.move(.4, .5 + out + .55, L - 1.5, .5, .1); const Y = '#f6c62a'; b.tube([[-3.4, -.35, -.3], [-2.4, .1, -.1], [-1, .3, .2], [.6, .28, .1], [1.8, .4, .25], [2.7, .85, .55]], [.12, .5, .72, .72, .6, .46], Y, CLAY, 12); b.oval(-.4, .62, .15, 1, .42, .56, '#e0a81c', CLAY, 12, 7); for (const [x, y] of [[-1.6, .72], [-.5, 1.02], [.5, .96], [1.4, .8]]) b.oval(x, y, .3, .2, .06, .17, '#7a5a1c', CLAY, 6, 4);
      for (const s of [-1, 1]) b.sway({ dir: [.14, .05, .1 * s], from: [2.8, 1.1, .6], to: [3.3, 2.2, .6 + s * .3], hz: .5, ph: .2 * s }, () => { b.pole([2.8, 1.1, .6 + s * .14], [3.1, 2, .75 + s * .34], .1, .08, Y, CLAY, 7); b.oval(3.12, 2.1, .78 + s * .34, .25, .27, .25, '#ffffff', TRIM, 9, 7); b.oval(3.2, 2.08, 1 + s * .36, .11, .14, .06, '#1a1418', TRIM, 7, 5); });
      b.oval(3.02, .72, .92, .2, .07, .1, '#8a5a18', TRIM, 7, 4); b.pop(); b.pop(); })), { mat: bark }), LOG, L);
    const c = cos(h), q = sin(h); for (const [z, x] of HOLES) { const up = 5, y = .5 + Math.sqrt((LOGR - .86) ** 2 - x * x), X = x + .2 * up; beams.push({ from: [cx + c * X + q * z, cy + y + up, cz - q * X + c * z], dir: [-.2 * c, -1, .2 * q], r: 1.75, len: y + up + .4, k: phone ? .5 : .75 }); } }

  // ── out into the bay ─────────────────────────────────────────────────────
  into('forest', [spot(MOUTH - 3, 1, .8), spot(MOUTH - 4, -1, .8)], (b, p) => { const rnd = kit.rnd(3 + p.side); for (let i = 0; i < 7; i++) { const y = .1 + i * .55, z = (rnd() - .5) * 1.4, a = (rnd() - .5) * .8; b.pole([-3.4, y + rnd() * .5, z - 3 * a], [3.2, y + .4 + rnd() * .8, z + 3 * a], .75 - i * .05, .6 - i * .05, i % 2 ? '#b98a68' : '#a04c2e', WOOD, 9, '#f0b878'); } b.pole([0, 3, 0], [.6, 7.4, .4], .3, .1, '#c8b8a0', WOOD, 6); b.pole([.3, 5.2, .2], [1.9, 6.6, .3], .14, .04, '#c8b8a0', WOOD, 5); });
  kit.scatter(kit.along({ from: MOUTH + 6, to: TOWN - 6, every: 1.1, d: [2.4, 17], k: [.9, 2], chance: .8, tints: ['#b7a94e', '#8f9f48', '#d0bc62'], seed: 21 }), tuft(kit.rnd(3), '#ffffff'), null, { sway: 1, cast: false, end: phone ? 40 : 90 });
  kit.scatter(kit.along({ from: MOUTH + 10, to: TOWN - 16, every: 8, d: [11, 40], k: [1.2, 2.3], chance: .7, tints: ['#3f7a52', '#2f6a4c', '#4f8450'], seed: 22 }), scotsPine(kit.rnd(4)), null, { sway: .6, end: phone ? 100 : 160, cast: false });
  { // the light that finds you when nothing else does
    const p = spot(324, 1, 6); into('bay', here(324), b => { b.move(p.x, p.y, p.z, p.yaw); b.cyl(0, -1.5, 0, 3.4, .6, 3, 12, '#b9ae9c', STONE); for (let i = 0; i < 6; i++) b.cyl(0, .6 + i * 2.1, 0, 2 - i * .13, 2.7 + i * 2.1, 1.87 - i * .13, 16, i % 2 ? RED : CREAM, TRIM); b.cyl(0, 13.2, 0, 2, 13.5, 2, 14, '#33404e', TRIM); for (let i = 0; i < 10; i++) { const a = i * .628; b.pole([1.85 * cos(a), 13.5, 1.85 * sin(a)], [1.85 * cos(a), 14.4, 1.85 * sin(a)], .04, .04, '#33404e', TRIM, 4); } b.tor(0, 14.4, 0, 1.85, .06, '#33404e', TRIM, PI / 2, 5, 16); b.cyl(0, 13.5, 0, .95, 15.5, .95, 10, '#ffeaa0', NEON); b.cyl(0, 15.5, 0, 1.5, 17, .1, 12, RED, TRIM); b.oval(0, 17.1, 0, .22, .22, .22, '#33404e', PAINT, 7, 5);
      b.box(-.6, .6, 1.7, .6, 2.5, 2.15, TEAL, BOARD); for (const y of [5.6, 9.4]) b.quad([-.35, y, 1.72], [.35, y, 1.72], [.35, y + .9, 1.66], [-.35, y + .9, 1.66], [.2, 1, 0], GLASS, [0, 0, 1, 1]); b.pop();
      // his house, and the dock across the water
      const q = spot(333, 1, 8); b.move(q.x, q.y - .3, q.z, q.yaw + .3); wall(b, kit.rnd(6), -3, 3, -.5, 2.8, 2, CREAM, BOARD, [{ x0: -2.2, x1: -.9, y0: 1, y1: 2.2, lit: 1 }, { x0: .5, x1: 1.6, y0: 0, y1: 2.2, door: RED }], RED); b.box(-3, -.5, -2, 3, 2.8, 1.98, CREAM, BOARD, 'f'); for (const s of [-1, 1]) b.quad([-3.4, 2.6, s * 2.5], [3.4, 2.6, s * 2.5], [3.4, 4.7, 0], [-3.4, 4.7, 0], RED2, TIN); b.tri([3, 2.8, 2], [3, 2.8, -2], [3, 4.6, 0], CREAM, BOARD); b.tri([-3, 2.8, 2], [-3, 2.8, -2], [-3, 4.6, 0], CREAM, BOARD); b.pop(); });
    const g = one(() => kit.beams([0, PI].map(a => ({ from: [0, 0, 0], dir: [cos(a), -.05, sin(a)], r: 4.6, len: 46, k: .85 })))); g.position.set(p.x, p.y + 14.5, p.z); g.frustumCulled = true; view.banks.push({ m: g, s: 324, near: phone ? -4 : -30, far: 170 }); turning.push(t => { g.rotation.y = t * .55; }); }
  { const s = DOCK, p = spot(s, -1, 0, PI / 2, 1); into('bay', here(s), b => { b.move(p.x, p.y, p.z, p.yaw); b.box(-6, .95, -5, 6, 1.12, 3.2, '#a88458', PLANK); for (const x of [-5.6, 0, 5.6]) for (const z of [-3, 0, 2.9]) { b.pole([x, -2.5, z], [x, z > 2 ? 2.3 : 1, z], .24, .22, '#6a4c34', WOOD, 7); if (z > 2) { b.cyl(x, 2.3, z, .28, 2.45, .24, 7, CREAM); b.foot(x, z, .24); } }
      for (const x of [-2.6, 2.6]) b.pole([x, 1, -2.6], [x, 5, -2.6], .14, .12, '#6a4c34', WOOD, 6); b.box(-3, 3.6, -2.72, 3, 5.1, -2.52, TEAL, TRIM); b.sign('ferry', -2.9, 3.68, 2.9, 5.02, -2.5); b.box(-1.8, 2.85, -2.7, 1.8, 3.5, -2.54, CREAM); b.sign('late', -1.75, 2.88, 1.75, 3.47, -2.52);
      const rnd = kit.rnd(41); for (const [x, z, w] of [[-4.4, 1.6, 'wave'], [-3.2, 2, 'up'], [3.8, 1.8, 'wave'], [4.8, 1, 'up']]) { b.move(x, 1.12, z, .2 * x * .3); folk(b, rnd, { do: w }); b.pop(); } b.pop(); }); }
  turning.push(bridge(kit, mid(BRIDGE), .62 * R.halfW(BRIDGE), R));
  { // the fog itself: banks of it on both shores; and round the bridge's knees, but not before the bridge is there
    const [cx, cy, cz] = mid(BRIDGE), hw = .62 * R.halfW(BRIDGE), puff = (x, y, z, r, a, life) => ({ at: [x, y, z], go: [3.4, .5, 1.6], r0: r * .7, r1: r * 1.35, a, col: [1, 1, 1], life });
    for (let i = 0; i < 20; i++) { const s = 282 + i * 5.4, side = i % 2 ? 1 : -1, x = R.cx(s) + side * (R.halfW(s) + 4 + 5 * (i % 3)), z = -s; air.push({ ...puff(x, R.surfY(s) + 2 + i % 4, z, 6.5, .42, 17), seed: 1 + ((x * .37 + z * .11) % 1 + 1) % 1 }); }
    const list = Array.from({ length: 34 }, (_, i) => ({ ...puff(cx + (i % 2 ? 1 : -1) * (hw - 3 + (i % 6) * 6), cy + [2, 11, 4, 14, 20, 3][i % 6] + i % 3, cz + 5 + (i % 4) * 1.6, 4.6, .4, 12), birth: (i * 5 % 34) / 34 * 12, every: 24 })), clock = { value: 0 }, m = one(() => kit.puffs(list, clock)); let since = null;
    view.banks.push({ m, s: BRIDGE, near: -20, far: BRIDGE - 330 }); turning.push(t => { const s = -view.camera.position.z; since = s < 330 ? null : since ?? t; clock.value = since === null ? 0 : t - since; }); }

  // ── the town, the day after ──────────────────────────────────────────────
  const T0 = TOWN + 5, T1 = 692, steps = []; for (let s = T0; s < T1; s += 2) for (const side of [-1, 1]) steps.push({ s, side, x: 0, y: 0, z: 0 });
  const edge = (s, side, d, up = .12) => { const x = R.cx(s) + side * (R.halfW(s) + d); return [x, R.surfY(s) + 1.5 + up, -s]; }, on = (s, side, d, face) => { const p = spot(s, side, d, face); p.y = R.surfY(s) + 1.62; return p; };
  into('town', steps, (b, { s, side }) => { const e = s + 2.02, q = (d0, d1, u0, u1, c, kind, uv, sh) => { const a = [edge(s, side, d0, u0), edge(s, side, d1, u1), edge(e, side, d1, u1), edge(e, side, d0, u0)]; b.quad(...(side > 0 ? a : [a[1], a[0], a[3], a[2]]), c, kind, uv, sh); };
    q(-.05, 5.4, .12, .12, '#c79a68', PLANK, [0, s * .55, 5.4, e * .55]); q(-.06, -.05, -3, .12, '#8a6a4c', BOARD, null); b.quad(edge(s, side, -.06, -3), edge(e, side, -.06, -3), edge(e, side, -.06, .12), edge(s, side, -.06, .12), '#7f5c40', BOARD, [s, 0, e, 3]);
    b.beam(edge(s, side, -.1, .1), edge(e, side, -.1, .1), .26, '#e6cf9c', TRIM); q(5.4, 12, .12, .3, '#a08a6c', STONE, [0, s, 6, e]); });
  const posts = []; for (let s = TOWN + 10; s < 636; s += 9) for (const side of [-1, 1]) posts.push(spot(s, side, -.7, PI / 2, 1));
  into('town', posts, (b, p) => { b.pole([0, -1.8, 0], [0, 2.45, 0], .3, .27, '#7a573c', WOOD, 9); b.cyl(0, 2.4, 0, .32, 2.62, .26, 9, CREAM); for (const y of [1.5, 1.62, 1.74]) b.tor(0, y, 0, .3, .055, '#e6cf9c', CLOTH, PI / 2, 4, 10); if (p.s < 626) { const q = spot(p.s + 9, p.side, -.7, PI / 2, 1); b.pop(); b.move(0, 0, 0); const n = 6, P = Array.from({ length: n + 1 }, (_, i) => { const k = i / n; return [mix(p.x, q.x, k), mix(p.y, q.y, k) + 2.1 - 2.4 * k * (1 - k), mix(p.z, q.z, k)]; }); b.tube(P, P.map(() => .06), '#e6cf9c', CLOTH, 4); } });
  const shops = []; for (let i = 0, s = TOWN + 14; s < 690; s += 6.4, i++) for (const side of [-1, 1]) { const j = i * 2 + (side > 0 ? 1 : 0), p = spot(s + side, side, 7.6, PI / 2 - .16); p.y = R.surfY(p.s) + 1.6; p.k = .92 + .1 * sin(j * 2.3); p.j = j; shops.push(p); }
  into('town', shops, (b, p) => shop(b, kit.rnd(p.j + 5), p.j, phone));
  for (const p of shops) if (p.j % 7 === 3) air.push(...kit.smoke(p.x, p.y + 8.6, p.z, .55, 5, [.95, .8, .72]));
  // lamps, and every flag they could find strung from one side to the other
  const lamps = []; for (let s = TOWN + 8; s < 690; s += 11) lamps.push({ s, x: 0, y: 0, z: 0 });
  into('town', lamps, (b, { s }) => { const A = [-1, 1].map(side => { const p = edge(s, side, 1.3); b.cyl(p[0], p[1], p[2], .17, p[1] + .5, .1, 7, INK); b.pole(p, [p[0], p[1] + 5.4, p[2]], .075, .06, INK, TRIM, 6); b.oval(p[0], p[1] + 5.6, p[2], .3, .34, .3, '#ffd982', NEON, 10, 7); b.box(p[0] - .16, p[1] + 5.86, p[2] - .16, p[0] + .16, p[1] + 5.98, p[2] + .16, INK); return [p[0], p[1] + 5.2, p[2]]; });
    const line = (P, Q, sag, n, k = 1) => { let last = null; for (let i = 0; i <= n; i++) { const f = i / n, a = [mix(P[0], Q[0], f), mix(P[1], Q[1], f) - 4 * sag * f * (1 - f), mix(P[2], Q[2], f)]; if (last) { b.beam(last, a, .03, '#f7f0de'); const m = [0, 1, 2].map(j => (a[j] + last[j]) / 2), c = FLAGS[(i + (s | 0)) % 5], dx = (a[0] - last[0]) * .4, dy = (a[1] - last[1]) * .4, dz = (a[2] - last[2]) * .4; b.sway({ dir: [.05, .05, .2], from: m, to: [m[0], m[1] - .7 * k, m[2]], hz: .9, ph: i * .13 }, () => b.tri([m[0] - dx, m[1] - dy, m[2] - dz], [m[0] + dx, m[1] + dy, m[2] + dz], [m[0], m[1] - .78 * k, m[2]], c, CLOTH)); } last = a; } };
    if (Math.round((s - TOWN) / 11) % 2) line(A[0], A[1], 1.3, 28); if (s < 678) for (const side of [-1, 1]) { const q = edge(s + 11, side, 1.3, 5.32); line(A[(side + 1) / 2], q, .5, 12, .75); } });
  // boats where the cars go
  const parked = []; for (let s = TOWN + 16, i = 0; s < 632; s += 11.5, i++) for (const side of [-1, 1]) parked.push({ ...on(s + side * 2.4, side, 3.4, PI / 2 + .5 * side), i: i * 2 + (side > 0 ? 1 : 0) });
  into('town', parked, (b, p) => { const c = ['#3f8fc1', '#f2b92e', '#e2574c', '#5fa86a', CREAM][p.i % 5]; b.move(0, .52, 0, PI / 2 - .35, 0, .13 * (p.i % 2 ? 1 : -1)); boat(b, 1.9, .78, -.5, .42, c, p.i % 5 === 4 ? RED : CREAM); b.box(-.6, .12, -.5, .6, .2, -.1, '#b98a54', PLANK); b.box(-.6, .12, .5, .6, .2, .9, '#b98a54', PLANK); b.pole([-.5, .3, -1.4], [.5, .5, 1.6], .035, .035, '#e6cf9c', WOOD, 5); b.pop();
    b.pole([2.3, 0, 1], [2.3, 1.15, 1], .05, .05, '#66707a', TRIM, 5); b.chunk(2.3, 1.36, 1, .17, .26, .13, '#8a98a4', CLAY, .6, 8, 6); b.oval(2.3, 1.42, 1.11, .1, .1, .04, '#ffffff', TRIM, 8, 5); b.beam([2.3, 1.42, 1.16], [2.36, 1.5, 1.16], .025, RED);
    if (p.i % 3 === 0) { b.pole([-2.4, 0, .8], [-2.4, 2.5, .8], .05, .05, '#66707a', TRIM, 5); b.box(-2.85, 1.7, .83, -1.95, 2.6, .88, CREAM); b.sign('parking', -2.82, 1.73, -1.98, 2.57, .9); } });
  // what the storm left, and who is dealing with it
  const crew = []; for (let s = TOWN + 9, i = 0; s < 640; s += phone ? 9 : 3.4, i++) { const side = i % 2 ? 1 : -1, home = s > 600; crew.push({ ...on(s, side, .75 + (i * 7 % 5) * .32, .9 + .3 * sin(i)), i, w: home ? ['up', 'wave', 'up'][i % 3] : ['broom', 'up', 'mop', 'wave', 'up', 'broom'][i % 6] }); }
  into('town', crew, (b, p) => folk(b, kit.rnd(p.i * 13 + 3), { do: p.w }));
  const mess = []; for (let s = TOWN + 8, i = 0; s < 640; s += 2.3, i++) mess.push({ ...on(s, i % 2 ? 1 : -1, 1.6 + (i * 5 % 7) * .5, i), i });
  into('town', mess, (b, p) => { const rnd = kit.rnd(p.i + 60), k = p.i % 6;
    { const n = 11, c = [0, .025, 0], sx = .7 + rnd() * .9, sz = .45 + rnd() * .5; let last = null; for (let i = 0; i <= n; i++) { const a = i / n * 6.283, r = 1 + .22 * sin(a * 3 + p.i), q = [cos(a) * sx * r, .025, sin(a) * sz * r]; if (last) b.tri(c, q, last, '#5f86b0', PAINT); last = q; } }      // a puddle, with the sky in it
    if (k === 0) for (let i = 0; i < 5; i++) b.chunk((i % 3 - 1) * .5 + (i > 2 ? .25 : 0), .16 + (i > 2 ? .27 : 0), 1, .3, .16, .2, '#cdb487', CLOTH, .5, 8, 5);
    else if (k === 1) { b.cyl(.9, 0, .4, .2, .42, .26, 9, '#3f8fc1', PAINT, false); b.tor(.9, .42, .4, .26, .02, CREAM, TRIM, PI / 2, 4, 12); }
    else if (k === 2) for (let i = 0; i < 9; i++) { const a = rnd() * 6, r = rnd() * .5; b.tube([[cos(a) * r, .05, sin(a) * r + 1], [cos(a) * (r + .3), .2, sin(a) * (r + .3) + 1], [cos(a) * (r + .7), .04, sin(a) * (r + .7) + 1]], [.07, .06, .02], i % 2 ? '#4f7a3a' : '#6a8a34', CLAY, 4); }
    else if (k === 3) { b.move(.3, .32, 1, .4, 0, .2); b.box(-.45, 0, -.4, .45, .09, .4, '#e98ab0', CLAY); b.box(-.45, 0, -.45, .45, .75, -.36, '#e98ab0', CLAY); for (const x of [-.4, .4]) for (const z of [-.36, .36]) b.pole([x, 0, z], [x, -.4, z], .03, .03, '#66707a', TRIM, 4); b.pop(); }
    else if (k === 4) { b.move(0, .34, 1.1, .5, 0, .5); b.tor(0, 0, 0, .42, .15, FLAGS[p.i % 5], RUBBER, PI / 2, 8, 16); b.pop(); } });
  into('town', [spot(TOWN + 3, 1, 3.4, .7)], b => { for (const x of [-3.2, 3.2]) b.pole([x, -1, 0], [x, 5.6, 0], .16, .14, '#7a573c', WOOD, 7); b.box(-3.7, 3.4, -.1, 3.7, 5.3, .1, INK); b.sign('welcome', -3.6, 3.48, 3.6, 5.22, .13); b.box(-3.9, 5.3, -.25, 3.9, 5.46, .25, CREAM); });
  { const s = 622, [cx, cy, cz, h] = mid(s), W = R.halfW(s) + 1.3; into('town', here(s), b => { b.move(cx, cy, cz, h); for (const x of [-1, 1]) { b.pole([x * W, 1, 0], [x * W, 8.8, 0], .12, .1, INK, TRIM, 6); b.beam([x * W, 8.5, 0], [x * 5.2, 7.9, 0], .04, CREAM); b.beam([x * W, 7, 0], [x * 5.2, 6.7, 0], .04, CREAM); } b.sway({ dir: [0, 0, .3], from: [0, 8, 0], to: [0, 6.6, 0], hz: .5 }, () => { for (let i = 0; i < 8; i++) { const [u0, v0, u1, v1] = b.AT.tuesday, a = i / 8, c = (i + 1) / 8; b.quad([mix(-5.2, 5.2, a), 6.65, 0], [mix(-5.2, 5.2, c), 6.65, 0], [mix(-5.2, 5.2, c), 7.95, 0], [mix(-5.2, 5.2, a), 7.95, 0], '#ffffff', KIND.SIGN, [mix(u0, u1, a), v0, mix(u0, u1, c), v1]); } }); b.pop(); }); }
  { // the wheel of lights: it hangs swimming rings, because that is what the town had
    const p = spot(606, 1, 13, .35), y = R.surfY(606) + 1.6, H = 11.5, Rw = 9; into('town', here(606), b => { b.move(p.x, y, p.z, p.yaw); for (const z of [-1.1, 1.1]) for (const x of [-4.6, 4.6]) b.pole([x, -1, z * 1.6], [0, H, z], .28, .2, CREAM, TRIM, 7); b.pole([0, H, -1.5], [0, H, 1.5], .5, .5, RED, PAINT, 12); b.box(-5.4, -.6, -2.2, 5.4, .5, 2.2, TEAL, BOARD); b.pop(); });
    const w = new THREE.Group(); w.position.set(p.x, y + H, p.z); w.rotation.y = p.yaw; const m = kit.mesh(kit.keep('wheel', () => kit.build(b => { for (const z of [-.8, .8]) { b.tor(0, 0, z, Rw, .14, CREAM, TRIM, 0, 6, 40); b.tor(0, 0, z, Rw * .55, .08, CREAM, TRIM, 0, 5, 30); }
      for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI, c = cos(a), s = sin(a); for (const z of [-.8, .8]) { b.pole([0, 0, z], [c * Rw, s * Rw, z], .07, .06, i % 2 ? RED : TEAL, TRIM, 5); for (const f of [.3, .5, .7, .88]) b.oval(c * Rw * f, s * Rw * f, z * 1.15, .16, .16, .16, i % 2 ? '#ffd982' : '#ff9a70', NEON, 6, 5); } b.tor(c * Rw, s * Rw, 0, 1.05, .36, FLAGS[i % 5], RUBBER, 0, 8, 18); }
      for (let i = 0; i < 40; i++) { const a = i / 40 * 2 * PI; b.oval(Rw * cos(a), Rw * sin(a), .98, .17, .17, .12, i % 2 ? '#fff0b0' : '#ffb060', NEON, 6, 4); } }, { at: 'land' })), { cast: false }); w.add(m); kit.place(w, 606, 10); view.banks.at(-1).far += 60; turning.push(t => { m.rotation.z = t * .22; }); }
  { // the pier the river runs out under, a long way past the finish
    const s = 697, [cx, cy, cz, h] = mid(s), W = R.halfW(s) + 13; into('town', here(690), b => { b.move(cx, cy, cz, h); b.box(-W, 3.3, -3, W, 3.7, 3, '#b98a5c', PLANK); b.box(-W, 2.7, 2.7, W, 3.3, 3.05, '#7f5c40', BOARD); for (let x = -W; x <= W; x += 3.4) { for (const z of [-2.4, 2.4]) b.pole([x, -4, z], [x, 3.4, z], .3, .26, '#6a4c34', WOOD, 7); b.beam([x, .2, 2.6], [x + 3.4, 3, 2.6], .16, '#6a4c34'); b.pole([x, 3.7, 2.8], [x, 4.7, 2.8], .06, .06, CREAM, TRIM, 4); b.oval(x + 1.7, 5.4 + .3 * sin(x), 2.8, .17, .2, .17, '#ffd982', NEON, 7, 5); } b.box(-W, 4.65, 2.72, W, 4.78, 2.88, CREAM);
      for (const [x, w, c, r] of [[-9.5, 2.6, '#6fa8a0', RED2], [8.5, 3.4, '#d96a5a', '#4a6a80']]) { b.box(x - w, 3.7, -2.4, x + w, 6.7, 1.6, c, BOARD); b.quad([x - w - .4, 6.4, 2.1], [x + w + .4, 6.4, 2.1], [x + w + .4, 8.5, -.4], [x - w - .4, 8.5, -.4], r, TIN); b.quad([x + w + .4, 6.4, -2.9], [x - w - .4, 6.4, -2.9], [x - w - .4, 8.5, -.4], [x + w + .4, 8.5, -.4], r, TIN); for (const k of [-.5, .5]) b.quad([x + k * w - .5, 4.6, 1.63], [x + k * w + .5, 4.6, 1.63], [x + k * w + .5, 5.8, 1.63], [x + k * w - .5, 5.8, 1.63], [.4, 1, 0], GLASS, [0, 0, 1, 1]); } b.pop(); }); }
  coast(kit, into, spot); beach(kit, into, spot);
  if (phone) kit.stretch('all', Object.values(rows).flat(), (b, p) => p.draw(lean(b), p), { mat: bark, len: 48 });          // a phone counts its draws
  else for (const k in rows) { const from = view.banks.length; kit.stretch(k, rows[k], (b, p) => p.draw(b, p), k === 'forest' ? { mat: bark } : {}); if (k === 'town') for (const o of view.banks.slice(from)) o.far = Math.min(o.far, o.s - 328); }          // the fog hides the town until the bridge is out
  view.banks.forEach((o, i) => { if (i < woods || o.s < MOUTH) o.near = Math.max(o.near, o.s - (phone ? MOUTH - 4 : MOUTH + 7)); if (phone && o.s < MOUTH) o.near = Math.max(o.near, -76); if (phone && o.m.isInstancedMesh && o.s > 400) o.near = Math.max(o.near, o.s - 454); if (o.s > 395 && o.s !== BRIDGE) o.far = Math.min(o.far, o.s - Math.max(300, Math.min(324, o.s - (phone ? 125 : 93)))); });      // the forest is gone once you are out on the bay, and the far shore is not there before the fog has thinned
  kit.puffs(air).beams(beams);
  done = true;
  return { update(dt, t) { for (const f of turning) f(t); } };
}

/** the last of the open coast: a rock with a hole in it that the pelicans rent, and the surf club */
function coast(kit, into, spot) {
  into('bay', [spot(440, 1, 9.5, .5)], b => {
    b.tube([[-7.2, -2.5, 0], [-6.6, 3.4, .4], [-3.4, 8.3, 0], [1.6, 9.2, -.3], [5.4, 5.8, 0], [6.6, -2.5, .3]], [3.7, 2.9, 2.3, 2.1, 2.2, 3.1], '#8c7466', CRAG, 9); b.chunk(-8.8, .4, 2, 2.6, 2.4, 2.4, '#7d685c', CRAG, .7, 8, 6); b.chunk(9, .3, 1.4, 2, 1.7, 2, '#8c7466', CRAG, .7, 8, 6);
    [[-3.6, 10.5, .4], [-1.2, 11.25, -.5], [1, 11.3, .2], [3.3, 10.1, -.7]].forEach(([x, y, f], i) => { b.move(x, y, .5, f, 0, 0, 1.25); b.gloss = .3; const dip = () => { b.tube([[0, .55, .2], [0, 1.05, .42], [0, 1.4, .3], [0, 1.62, .42]], [.2, .1, .09, .12], '#fbf6ea', CLAY, 7); b.oval(0, 1.68, .46, .16, .15, .18, '#fff3d0', CLAY, 8, 6); b.loft([[.56, .1], [.95, .085], [1.35, .03]].map(([z, r]) => Array.from({ length: 6 }, (_, k) => { const a = k / 6 * 6.283; return [r * cos(a), 1.62 - (z - .56) * .3 + r * (sin(a) < 0 ? 2.1 : .7) * sin(a), z]; })), '#f2a23a', CLAY); for (const s of [-1, 1]) b.oval(s * .12, 1.73, .56, .035, .045, .03, '#171216', TRIM, 5, 4); };
      b.oval(0, .5, -.06, .34, .33, .5, '#f4eee0', CLAY, 10, 7); for (const s of [-1, 1]) { b.oval(s * .28, .54, -.16, .12, .24, .46, '#8a8f98', CLAY, 7, 5); b.pole([s * .13, .28, 0], [s * .13, -.04, .06], .04, .05, '#e0862c', CLAY, 5); } i % 2 ? b.sway({ dir: [0, -.3, .25], from: [0, .6, .2], to: [0, 1.7, .5], hz: .35, ph: i * .3 }, dip) : dip(); b.pop(); });
  });
  into('bay', [spot(452, -1, 4.4, 1.1)], b => {
    [['#e2574c', '#fbf1dc'], ['#3fa7a0', '#f2c14e'], ['#f2b92e', '#c8402c'], ['#e98ab0', '#fbf1dc'], ['#3f7fc1', '#fbf1dc']].forEach(([c, d], i) => { b.move(-3.6 + i * 1.05, -.3, -1.2 - .3 * (i % 2), .15 * sin(i * 3), -.1, .09 * cos(i * 2)); b.slab([[0, 0], [.3, .5], [.38, 1.5], [.32, 2.5], [0, 3.3], [-.32, 2.5], [-.38, 1.5], [-.3, .5]], .06, .4, c, PAINT); b.box(-.07, .3, .05, .07, 2.95, .085, d); b.pop(); });
    b.box(-4.6, 2.25, -2.4, -4.5, 2.3, -2.3, CREAM); const rnd = kit.rnd(88); [[-2.4, .7, 'up', .3], [-1.1, 1.1, 'wave', .1], [.4, .5, 'up', -.2], [3.1, .3, 'wave', -.4]].forEach(([x, z, w, f], i) => { b.move(x, 0, z, f); folk(b, rnd, { do: w, legs: ['#e2574c', '#3fa7a0', '#f2c14e', '#3f7fc1'][i], shirt: i % 2 ? '#22384f' : undefined, boots: '#d9a078', hat: i === 1 ? 'sou' : 'hair' }); b.pop(); });
    b.move(4.6, .5, -1.6, .8, 0, .08); boat(b, 2, .85, -.55, .45, '#3fa7a0', CREAM); b.pop();
  });
}

/** the rest of the beach, both sides, close to the water: tents, a boat that came ashore, what the storm left, and trees that have stood in the wind for a hundred years */
function beach(kit, into, spot) {
  const phone = kit.phone, bent = (b, rnd, k) => { const T = [[0, -.5, 0], [.15, 1.2, 0], [.8, 2.6, .1], [1.9, 3.6, .1], [3.1, 4.1, 0]].map(p => p.map(v => v * k)); b.tube(T, [.42, .34, .27, .19, .1].map(r => r * k), '#6d5a4e', WOOD, phone ? 5 : 8);
    for (let i = 0; i < (phone ? 5 : 8); i++) { const f = i / (phone ? 4 : 7), x = mix(1.1, 4.7, f) * k, y = (mix(3.2, 4.75, f) + .3 * sin(i * 2.4)) * k; b.chunk(x, y, (rnd() - .5) * 1.5 * k, 1.25 * k * (1.1 - .4 * f), .42 * k, .95 * k * (1.1 - .4 * f), i % 2 ? '#2c6a50' : '#3b7f58', CLOTH, .7, 7, 5); } };
  for (const [s, side, d, k] of [[421, 1, 4.5, 1], [431, -1, 6.5, 1.15], [447, 1, 3.8, .85], [462, -1, 5, 1.2], [468, 1, 5.6, 1]].slice(0, phone ? 3 : 5)) into('bay', [spot(s, side, d, k)], b => bent(b, kit.rnd(s), 1));
  into('bay', [spot(434, -1, 3.2, 1)], b => {                              // two tents and somebody who slept in one
    for (const [x, z, f, c, d] of [[-2.3, -.6, .25, '#e2574c', CREAM], [2.1, -1, -.3, '#3fa7a0', '#f2c14e']]) { b.move(x, 0, z, f); for (let i = 0; i < 4; i++) { const z0 = -1.3 + i * .65, z1 = z0 + .65, q = i % 2 ? c : d; for (const s of [-1, 1]) b.quad([s * 1.25, 0, z0], [s * 1.25, 0, z1], [0, 1.75, z1], [0, 1.75, z0], q, CLOTH); } b.tri([-1.25, 0, -1.3], [1.25, 0, -1.3], [0, 1.75, -1.3], c, CLOTH); for (const s of [-1, 1]) b.tri([s * 1.25, 0, 1.3], [s * .5, 0, 1.42], [0, 1.75, 1.3], c, CLOTH); b.pole([0, 0, 1.3], [0, 1.95, 1.3], .04, .04, '#c89a5a', WOOD, 4); b.pop(); }
    b.move(.1, 0, 1, .1); if (!phone) folk(b, kit.rnd(31), { do: 'wave', hat: 'hair', shirt: '#f2c14e', legs: '#e2574c' }); b.pop(); b.box(-.95, 0, .9, -.4, .42, 1.25, '#3f7fc1', PAINT); b.box(-.98, .42, .87, -.37, .5, 1.28, CREAM, PAINT); b.oval(3.6, .3, 1.1, .3, .3, .3, '#f2b92e', RUBBER, 10, 8);
  });
  into('bay', [spot(426, 1, 2.4, 1.2)], b => {                             // the boat that came ashore, and is not going back
    b.move(0, .62, 0, .5, .06, .42); boat(b, 3, 1.2, -.7, .55, '#3f7fc1', RED); b.box(-.7, .2, -1.5, .7, 1.35, .1, CREAM, BOARD); b.box(-.85, 1.35, -1.7, .85, 1.48, .3, RED, BOARD); b.box(-.45, .65, .1, .45, 1.1, .13, INK); b.pole([0, .3, 1], [0, 3.6, .9], .07, .04, '#c89a5a', WOOD, 5); b.pole([0, 3.4, .9], [0, .5, 2.8], .02, .02, '#4a4038', TRIM, 3); b.pop(); b.oval(-.4, -.05, .2, 2.4, .35, 2.8, '#d8bd7c', CLOTH, 12, 5);
  });
  into('bay', [spot(458, 1, 2.6, 1.15)], b => {                            // what the storm left here
    const rnd = kit.rnd(64); for (let i = 0; i < 4; i++) { const x = -3 + i * 2; b.pole([x, -.6, -.4], [x + .3 * sin(i * 3), 1.7 + .5 * cos(i * 2), -.3], .2, .16, '#6a5240', ROUND, 7); } for (let i = 0; i < 8; i++) { b.move(-3 + i * .85, .2 + rnd() * .35, .5 - rnd() * .9, rnd() * 3, .5 * (rnd() - .5), .5 * (rnd() - .5)); b.box(-.14, 0, -1.1, .14, .08, 1.1, ['#a08060', '#c9a678', '#8a6a4c', TEAL][i % 4], BOARD); b.pop(); }
    b.move(1.2, .75, .5, -.2, -.2, .2); b.box(-1.5, -.42, -.06, 1.5, .42, .06, '#c33a26', PAINT); b.sign('CRABS', -1.42, -.36, 1.42, .36, .08); b.pop(); b.tor(-2.2, .34, 1, .34, .13, '#ff7a3a', RUBBER, .5, 6, 12); b.move(3.4, .4, .8, .6, .1, .2); b.box(-.45, -.4, -.45, .45, .4, .45, '#d9b27c', PLANK); b.pop();
  });
  into('bay', [spot(443, -1, 2.6, 1.05)], b => {                           // and somebody who came for the sun anyway
    b.pole([0, 0, 0], [.25, 2.3, 0], .05, .04, CREAM, WOOD, 5); for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI, e = a + PI / 4; b.tri([.27, 2.5, 0], [.27 + 1.45 * cos(a), 1.95, 1.45 * sin(a)], [.27 + 1.45 * cos(e), 1.95, 1.45 * sin(e)], i % 2 ? CREAM : '#e2574c', CLOTH); } b.box(-1.5, .02, .3, -.5, .06, 2, '#3fa7a0', CLOTH); b.box(.6, .02, .2, 1.6, .06, 1.9, '#f2c14e', CLOTH); b.move(1.1, .02, .6, .3); if (!phone) folk(b, kit.rnd(77), { do: 'up', hat: 'sou', shirt: '#e98ab0', legs: '#3f7fc1' }); b.pop();
  });
}

/** round things with fewer sides, for a phone */
function lean(b) {
  if (b.lean) return b; b.lean = 1; const less = (n, least) => Math.max(least, Math.round(n * .8));
  const oval = b.oval, chunk = b.chunk; b.oval = (x, y, z, rx, ry, rz, c, k, n = 8, m = 6) => oval.call(b, x, y, z, rx, ry, rz, c, k, less(n, 5), less(m, 4)); b.chunk = (x, y, z, rx, ry, rz, c, k, e, n = 8, m = 6) => chunk.call(b, x, y, z, rx, ry, rz, c, k, e, less(n, 6), less(m, 4)); return b;
}

function shop(b, rnd, j, phone) {
  const c = SHOPS[j % 6], trim = j % 6 === 4 ? RED : CREAM, W = 2.85, Z = 2.6, H = 6.1, style = (j * 5 + 1) % 3, lit = () => rnd() < .6 ? 1 : .25, stripe = [RED, TEAL, '#3f7fc1', '#e0982c'][j % 4];
  const flip = j % 2 ? 1 : -1, door = flip > 0 ? [.95, 2.05] : [-2.05, -.95], win = flip > 0 ? [-2.35, .3] : [-.3, 2.35];
  wall(b, rnd, -W, W, -.4, H, Z, c, BOARD, [{ x0: door[0], x1: door[1], y0: .1, y1: 2.35, door: stripe }, { x0: win[0], x1: win[1], y0: .75, y1: 2.35, lit: 1 }, ...(style === 2 ? [[-1.5, 1.5]] : [[-2.2, -1.2], [-.5, .5], [1.2, 2.2]]).map(([x0, x1]) => ({ x0, x1, y0: 3.95, y1: 5.3, lit: lit() }))], trim);
  b.box(-W, -.4, -Z, W, H, Z - .02, c, BOARD, 'fu'); for (const x of [-W, W - .16]) b.box(x, -.4, Z, x + .16, H, Z + .07, trim);
  if (style === 0) { b.box(-W - .1, H, Z - .4, W + .1, H + 1.5, Z + .06, c, BOARD); b.box(-1.5, H + 1.5, Z - .4, 1.5, H + 2.15, Z + .06, c, BOARD); b.box(-W - .25, H + 1.5, Z - .5, -1.4, H + 1.68, Z + .2, trim); b.box(1.4, H + 1.5, Z - .5, W + .25, H + 1.68, Z + .2, trim); b.box(-1.7, H + 2.15, Z - .5, 1.7, H + 2.35, Z + .22, trim); }
  else if (style === 1) { b.tri([-W, H, Z], [W, H, Z], [0, H + 2.7, Z], c, BOARD); b.tri([W, H, -Z], [-W, H, -Z], [0, H + 2.7, -Z], c, BOARD); for (const s of [-1, 1]) { b.quad([s * (W + .4), H - .4, Z + .4], [s * (W + .4), H - .4, -Z - .3], [0, H + 2.85, -Z - .3], [0, H + 2.85, Z + .4], '#8a5a54', TIN); b.beam([s * (W + .45), H - .5, Z + .42], [0, H + 2.85, Z + .42], .2, trim); } }
  else { b.box(-W - .15, H, Z - .4, W + .15, H + 1.3, Z + .08, c, BOARD); b.box(-W - .35, H + 1.3, Z - .6, W + .35, H + 1.55, Z + .32, trim); for (let i = -4; i <= 4; i++) b.box(i * .62 - .09, H + 1.02, Z, i * .62 + .09, H + 1.3, Z + .24, trim); }
  b.box(-2.15, H + .2, Z + .05, 2.15, H + 1.22, Z + .14, INK); b.sign(NAMES[j % 10], -2.1, H + .25, 2.1, H + 1.17, Z + .16);
  for (let i = 0; i < 9; i++) { const a = -W + i * W * 2 / 9, e = a + W * 2 / 9, k = i % 2 ? CREAM : stripe; b.quad([a, 2.62, Z + 1.35], [e, 2.62, Z + 1.35], [e, 3.45, Z + .06], [a, 3.45, Z + .06], k, CLOTH); b.sway({ dir: [0, 0, .06], from: [a, 2.62, Z + 1.35], to: [a, 2.3, Z + 1.35], hz: .8, ph: i * .1 }, () => { b.quad([a, 2.36, Z + 1.36], [e, 2.36, Z + 1.36], [e, 2.62, Z + 1.35], [a, 2.62, Z + 1.35], k, CLOTH); b.tri([a, 2.36, Z + 1.36], [(a + e) / 2, 2.2, Z + 1.36], [e, 2.36, Z + 1.36], k, CLOTH); }); }
  if (j < 2) for (const s of [-1, 1]) { b.move(s * W, 0, 0, s * PI / 2); wall(b, rnd, -Z, Z, -.4, H, .03, c, BOARD, [[-1.7, -.7, 1, 2.3], [.7, 1.7, 1, 2.3], [-1.7, -.7, 3.9, 5.2], [.7, 1.7, 3.9, 5.2]].map(([x0, x1, y0, y1]) => ({ x0, x1, y0, y1, lit: 1 })), CREAM); b.sign(j ? 'CHOWDER' : 'SURF', -2.1, 2.75, 2.1, 3.6, .16); b.pop(); }      // the first thing the town shows the sea is its side
  if (j === 6 || j === 15) { b.move(.4, H + 2.5, 0, .7, .1, .3); boat(b, 2.1, .85, -.6, .4, '#3f8fc1', CREAM); b.pop(); }                     // still up there
  if (j % 5 === 2) { b.box(win[0] + .1, 2.0, Z + .5, win[0] + 2.1, 2.45, Z + .54, RED); b.sign('damp', win[0] + .12, 2.02, win[0] + 2.08, 2.43, Z + .56); }
}

function bridge(kit, [cx, cy, cz, h], X, R) {
  const DECK = 17, TOP = 40, sagM = x => 20.4 + (TOP - 1.6 - 20.4) * (x / X) ** 2, SIDE = 52, side = d => mix(TOP - 1.6, DECK + 1, d / SIDE) - 7 * sin(d / SIDE * PI) * .55, phone = kit.phone;
  for (const k of [-1, 1]) { const c = cos(h), n = sin(h); kit.foot({ x: cx + c * k * X, z: cz - n * k * X, r: 2.75 }); }
  const geo = kit.keep('bridge', () => kit.build(b => {
    b.move(cx, cy, cz, h);
    for (const k of [-1, 1]) {
      const x = k * X; b.cyl(x, -3, 0, 2.9, 1.1, 2.75, 12, '#d8cfba', STONE); b.cyl(x, 1.1, 0, 3, 1.5, 3, 12, '#f2b92e', TRIM); b.cyl(x, 1.5, 0, 2.3, 2.6, 2.1, 12, '#d8cfba', STONE);
      const tiers = [[2.4, 12, 1.5, .95], [12, 21, 1.32, .84], [21, 30, 1.14, .74], [30, TOP - 1, .96, .64]];
      for (const z of [-1.9, 1.9]) for (const [y0, y1, w, d] of tiers) { b.box(x - w, y0, z - d, x + w, y1, z + d, RED); for (const f of [-.62, 0, .62]) b.box(x + f * w - w * .14, y0 + .4, z - d - .13, x + f * w + w * .14, y1 - .5, z + d + .13, RED2); b.box(x - w - .14, y1 - .35, z - d - .16, x + w + .14, y1, z + d + .16, '#ee6a44'); }
      for (const [y, t] of [[8, 1.1], [14.6, .8], [24, 1], [32, .9]]) { b.box(x - .8, y, -1.4, x + .8, y + t, 1.4, RED2); }
      for (const y of [3, 9.2]) { b.beam([x, y, -1.4], [x, y + 4.4, 1.4], .4, RED2); b.beam([x, y, 1.4], [x, y + 4.4, -1.4], .4, RED2); }
      b.box(x - 1.35, TOP - 1, -2.9, x + 1.35, TOP, 2.9, RED); b.box(x - .9, TOP, -2.2, x + .9, TOP + .8, 2.2, '#ee6a44'); b.pole([x, TOP + .8, 0], [x, TOP + 3, 0], .12, .08, RED2, TRIM, 5); b.oval(x, TOP + 3.2, 0, .42, .42, .42, '#ff5a3a', NEON, 8, 6);
      for (const z of [-2.7, 2.7]) {                                 // the wires down to the shore
        let last = null; for (let d = 0; d <= SIDE; d += 4) { const p = [k * (X + d), side(d), z]; if (last) b.pole(last, p, .26, .26, RED, TRIM, 5); last = p; if (d && d < SIDE - 6) b.pole(p, [p[0], DECK + .5, z], .06, .06, RED2, TRIM, 3); } }
      for (const d of [22, 40]) { const gx = k * (X + d); b.box(gx - 1.1, -4, -2.4, gx + 1.1, DECK - 1.6, 2.4, '#cfc4ae', STONE); b.box(gx - 1.4, DECK - 2, -2.8, gx + 1.4, DECK - 1.5, 2.8, '#d8cfba', STONE); }
    }
    for (const z of [-2.7, 2.7]) { let last = null; for (let i = 0; i <= 14; i++) { const x = mix(-X, X, i / 14), p = [x, sagM(x), z]; if (last) b.pole(last, p, .28, .28, RED, TRIM, 6); last = p; if (i && i < 14) b.pole(p, [x, DECK + .5, z], .06, .06, RED2, TRIM, 3); } }
    // the road: a deck on a lattice, with somebody driving home on it
    const E = X + SIDE + 6; b.box(-E, DECK, -3, E, DECK + .5, 3, RED2); b.box(-E, DECK - 1.75, -2.9, E, DECK - 1.45, -2.55, RED); b.box(-E, DECK - 1.75, 2.55, E, DECK - 1.45, 2.9, RED);
    for (let x = -E; x < E - 1; x += 3) { for (const z of [-2.75, 2.75]) { b.beam([x, DECK - 1.6, z], [x + 1.5, DECK, z], .22, RED); b.beam([x + 1.5, DECK, z], [x + 3, DECK - 1.6, z], .22, RED); } b.box(x - .12, DECK - 1.7, -2.6, x + .12, DECK - 1.45, 2.6, RED2); if (!phone || x % 2) for (const z of [-2.95, 2.95]) b.box(x - .06, DECK + .5, z - .05, x + .06, DECK + 1.3, z + .05, RED); }
    for (const z of [-2.95, 2.95]) b.box(-E, DECK + 1.25, z - .07, E, DECK + 1.4, z + .07, '#ee6a44');
    for (const [x, c] of [[-24, '#f2b92e'], [-9, '#3f8fc1'], [-2, CREAM], [6, '#5fa86a'], [19, '#e98ab0'], [31, '#f2b92e']]) { b.box(x - 1.1, DECK + .75, 1, x + 1.1, DECK + 1.45, 2.1, c, PAINT); b.box(x - .55, DECK + 1.45, 1.1, x + .65, DECK + 2, 2, c, PAINT); b.box(x - .45, DECK + 1.5, 2, x + .55, DECK + 1.9, 2.03, '#ffe2a0', NEON); }
    b.pop();
  }));
  // nobody sees it from the river mouth: it thickens out of the fog as you come, and then the fog is gone
  const mesh = kit.mesh(geo), was = mesh.material, m = was.clone(), u = { uLegs: { value: 0 }, uRoad: { value: 0 }, uClear: { value: 0 } }, C = cos(h).toFixed(5), S = sin(h).toFixed(5); mesh.material = m; m.transparent = true;
  // first two legs, flat and grey and far too tall; then the road and the wires; then the colour
  m.onBeforeCompile = (sh, r) => { was.onBeforeCompile(sh, r); Object.assign(sh.uniforms, u); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uLegs, uRoad, uClear;').replace('#include <fog_fragment>', `#include <fog_fragment>
  { float side = abs((vTw.x - ${cx.toFixed(3)}) * ${C} - (vTw.z - ${cz.toFixed(3)}) * ${S}), leg = 1. - step(vTw.y > ${(cy + 2.7).toFixed(2)} ? 1.72 : 3.3, abs(side - ${X.toFixed(3)})); gl_FragColor.rgb = mix(fogColor * vec3(.66, .72, .76), gl_FragColor.rgb, uClear); gl_FragColor.a = mix(uRoad, uLegs, leg); }`); };
  m.customProgramCacheKey = () => 'west-veil'; kit.place(mesh, BRIDGE, 40); Object.assign(kit.view.banks.at(-1), { far: BRIDGE - 300 }, phone ? { near: -6 } : {}); void R;
  return () => { const s = -kit.view.camera.position.z; u.uLegs.value = .92 * st(300, 316, s) + .08 * st(320, 338, s); u.uRoad.value = .8 * st(312, 328, s) + .2 * st(326, 338, s); u.uClear.value = st(319, 339, s); mesh.material = s > 339 ? was : m; };
}

const HULLS = [['#2f7f9e', '#f2c14e', 'seas'], ['#c8402c', '#fbf1dc', 'knot'], ['#f2b92e', '#2f6f8a', 'cod']];
export function raft(r, kit) {
  const near = m => { m.userData.tick = () => { m.visible = m.visible && kit.view.camera.position.distanceTo(m.position) < Math.min(kit.phone ? 98 : 999, kit.view.scene.fog.far); }; return m; };      // not drawn where the fog has it, and on a phone not before it is worth a look
  if (r.lions) {
    const g = new THREE.Group(), phone = kit.phone, odd = r.i % 2, lions = (b, y) => { const n = phone ? 9 : 16; b.move(0, y, 0); lion(b, -.6, .15, .5, '#8a5a3a', .95, 1, n); lion(b, .62, .3, -.55, '#a47148', .86, .4, n); lion(b, .05, -.75, 2.9, '#6a4632', 1.02, 1.4, n); b.pop(); };
    const deck = b => { b.box(-1.45, .1, -1.45, 1.45, .36, 1.45, '#c79a68', PLANK); b.box(-1.45, -.36, -1.45, 1.45, .1, 1.45, '#7f5c40', BOARD); for (const x of [-1.1, 0, 1.1]) b.pole([x, -.2, -1.44], [x, -.2, 1.44], .24, .24, '#d9492c', PAINT, 8); for (const s of [-1, 1]) b.tor(s * 1.46, -.02, 0, .36, .1, '#2a2a30', RUBBER, 0, 6, 14); b.hull(0, 0, 1.45, 1.45); if (odd) { b.pole([-1.25, .3, -1.25], [-1.25, 2.3, -1.25], .05, .05, '#7f5c40', WOOD, 5); b.box(-1.95, 1.75, -1.24, .1, 2.27, -1.18, '#f2b92e'); b.sign('polite', -1.93, 1.77, .08, 2.25, -1.16); } };
    // calm, raft and lions are one drawing. Only while they rage are they two (on a phone always one, and only shaken)
    const make = (name, f) => kit.mesh(kit.keep(name + odd, () => kit.build(f, { at: 'float' })), { soft: 1, cast: false }), calm = make('calm', b => { deck(b); lions(b, .3); }), base = phone ? null : make('deck', deck), pile = phone ? calm : make('pile', b => lions(b, 0));
    g.add(calm); if (base) g.add(base, pile); g.userData.wet = calm.userData.wet;
    g.userData.tick = (t, dt, q) => { const m = q.mad || 0, far = kit.view.scene.fog.far + 4; g.visible = g.visible && kit.view.camera.position.distanceTo(g.position) < far; const up = m > 1.55 ? st(2.5, 2.1, m) : 0, drop = m > 0 && m <= 1.55 ? Math.max(0, 1 - (1.55 - m) * 2.2) : 0; if (base) { const wild = m > 0; calm.visible = !wild; base.visible = pile.visible = wild; pile.scale.set(1 - .1 * up + .16 * drop, 1 + .32 * up - .3 * drop, 1 - .1 * up + .16 * drop); pile.position.y = .3 + .1 * up; } else pile.scale.y = 1 + .22 * up - .12 * drop; pile.rotation.z = m > 1.55 ? .06 * sin(t * 26) * up : 0; };      // up they rear, shaking with rage, and down they come
    return g;
  }
  if (r.bell) { const m = kit.mesh(kit.keep('bell', () => kit.build(b => { b.cyl(0, -.5, 0, .5, -.1, .72, 12, '#a8331f', PAINT); b.cyl(0, -.1, 0, .72, .32, .72, 12, RED, PAINT); b.cyl(0, .32, 0, .72, .5, .5, 12, CREAM, PAINT); for (let i = 0; i < 3; i++) { const a = i * 2.094; b.pole([cos(a) * .5, .45, sin(a) * .5], [cos(a) * .16, 2.4, sin(a) * .16], .055, .045, INK, TRIM, 5); } b.tor(0, 1.3, 0, .36, .035, INK, TRIM, PI / 2, 4, 12); b.cyl(0, 1.2, 0, .3, 1.7, .13, 9, '#f2c14e', KIND.GOLD); b.cyl(0, 2.35, 0, .24, 2.45, .24, 8, INK); b.oval(0, 2.62, 0, .19, .22, .19, '#ff7a4a', NEON, 8, 6); b.foot(0, 0, .72); }, { at: 'float' })), { soft: 1, cast: false }); return near(m); }
  const [c, rail, id] = HULLS[r.i % 3];
  return near(kit.mesh(kit.build(b => {
    boat(b, 3.4, 1.42, -.55, .52, c, rail); b.box(-1.3, .16, -3.4, 1.3, .5, -3.3, c, WOOD); b.sign(id, -.9, .06, .9, .42, 3.05);
    wall(b, kit.rnd(3), -.85, .85, .25, 2.1, -.2, CREAM, BOARD, [{ x0: -.6, x1: .6, y0: 1.15, y1: 1.85, lit: 1 }], c, { frame: .07 }); b.box(-.85, .25, -1.9, .85, 2.1, -.22, CREAM, BOARD, 'f'); b.box(-1.05, 2.1, -2.1, 1.05, 2.24, .15, rail, PAINT); b.quad([.87, 1.15, -.5], [.87, 1.15, -1.6], [.87, 1.85, -1.6], [.87, 1.85, -.5], [.6, 1, 0], GLASS, [0, 0, 1, 1]);
    b.pole([0, 2.2, -.9], [0, 5, -.9], .07, .05, '#7a573c', WOOD, 6); b.pole([0, 2.6, -.8], [0, 4.2, 2.1], .05, .035, '#7a573c', WOOD, 5); b.beam([0, 5, -.9], [0, .9, 3.3], .025, CREAM); for (let i = 0; i < 7; i++) { const k = (i + .5) / 7; b.tri([0, mix(5, .9, k), mix(-.9, 3.3, k) - .14], [0, mix(5, .9, k) - .14, mix(-.9, 3.3, k) + .16], [.12, mix(5, .9, k) - .45, mix(-.9, 3.3, k) - .1], FLAGS[i % 5], CLOTH); }
    for (const [x, z, k] of [[-.55, .9, '#e0982c'], [.5, 1, '#3f8fc1'], [-.5, 1.6, RED]]) { b.box(x - .33, .25, z - .26, x + .33, .62, z + .26, '#b98a54', PLANK); b.oval(x, .66, z, .25, .1, .2, k, CLAY, 7, 4); }
    for (const [s, z] of [[1, 1.4], [-1, 1.4], [1, -.8], [-1, -.8]]) b.tor(s * 1.4, .12, z, .25, .09, '#26262c', RUBBER, 0, 6, 12); b.move(.45, .25, 2, -.15); folk(b, kit.rnd(r.i + 20), { do: r.i % 2 ? 'up' : 'wave', hat: 'sou', shirt: '#f2b92e' }); b.pop();
    b.hull(0, 0, 3.3, 1.35);
  }, { at: 'float' }), { soft: 1 }));
}

/** the painted stuff with its own light along the edge, and shade thrown only by its far side (so nothing weaves shade on itself) */
const own = (kit, name, soft, edge) => kit._mat('west-' + name, () => { const was = kit.paint({ soft }), m = was.clone(); m.shadowSide = THREE.BackSide; m.onBeforeCompile = (sh, r) => { was.onBeforeCompile(sh, r); sh.fragmentShader = sh.fragmentShader.replace('emit += vec3(.34,.62,1.)', `emit += vec3(${edge})`).replace('smoothstep(3.2, 5.2, length(vViewPosition))', 'smoothstep(1., 2.2, length(vViewPosition))'); }; m.customProgramCacheKey = () => (was.customProgramCacheKey?.() || '') + 'west-' + name; return m; });

/** the white water round the whale: a torn edge that lies on the real water, right where the hide goes under, and streams off it as it rises */
function collar(kit, g) {
  const n = kit.phone ? 34 : 64, V = new THREE.Vector3(), P = new Float32Array(n * 3 * 3), geo = new THREE.BufferGeometry(), I = [], W = kit.sim.water, q = new THREE.Quaternion(), odd = kit.rnd(9), rag = Array.from({ length: n }, () => odd());
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; for (const k of [0, n]) I.push(k + i, k + n + i, k + j, k + j, k + n + i, k + n + j); }
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage)); const A = new Float32Array(n * 3 * 4); for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) A.set([1, 1, 1, [1, .95, 0][k]], (k * n + i) * 4); geo.setAttribute('color', new THREE.BufferAttribute(A, 4)); geo.setIndex(I);
  const mat = kit._mat('foam', () => new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, color: '#e4f3ee' })), m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = 5; g.add(m);
  // sheets of water coming off its sides while it rises
  const sheet = [], clock = { value: 0 }; for (let i = 0; i < (kit.phone ? 90 : 130); i++) { const s = i % 2 ? 1 : -1, z = 6.5 - 14 * odd(), [w, up] = girth(z), a = .55 + .6 * odd(); sheet.push({ at: [s * w * sin(a) * 1.02, up * cos(a) + .1, z], go: [s * (.7 + .9 * odd()), -1.7 - .8 * odd(), 0], r0: .2, r1: .46, a: .85, col: [.92, 1.08, 1.1], life: .75, birth: 2.45 + 2.3 * odd() ** 1.4, every: 1e4 }); }
  const was = kit.add; let run; kit.add = o => run = o; kit.puffs(sheet, clock); kit.add = was; g.add(run);
  g.userData.tick = (t, dt, p) => {
    clock.value = p.tau; run.visible = p.tau > 2.4 && p.tau < 6; const y = g.position.y - W.height(g.position.x, g.position.z); m.visible = y > -2.1 && y < 2; g.children[0].visible = y > -4.6; if (!m.visible) return;
    g.updateMatrixWorld(); q.copy(g.quaternion).invert();
    let z0 = 9, z1 = -11; for (let j = 0; j <= 36; j++) { const z = -10.1 + j * .512, [, up, lo] = girth(z), h = W.height(V.set(0, 0, z).applyMatrix4(g.matrixWorld).x, V.z) - V.y; if (h < up && h > lo) { z0 = Math.min(z0, z); z1 = Math.max(z1, z); } } if (z1 < z0) { m.visible = false; return; }      // how much of it is cut by the water
    for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, z = (z0 + z1) / 2 + (z1 - z0) / 2 * Math.sign(cos(a)) * Math.abs(cos(a)) ** .8, sd = Math.sign(sin(a)) || 1, [w, up, lo] = girth(z), c = (up + lo) / 2, H = Math.max(.05, (up - lo) / 2); V.set(sd * w, 0, z).applyMatrix4(g.matrixWorld); let wy = W.height(V.x, V.z); V.set(0, 0, z).applyMatrix4(g.matrixWorld); const k = Math.max(-1, Math.min(1, (wy - V.y - c) / H)), x = w * Math.sqrt(1 - k * k), live = Math.abs(k) < 1 ? 1 : 0, wob = .5 + .5 * sin(t * 3.1 + i * 1.9), slim = Math.min(1, .22 + .34 * w), out = [-.3, (.22 + .24 * rag[i] + .14 * wob) * slim, (.6 + .7 * rag[(i * 7) % n] + .3 * wob) * slim];
      for (let r = 0; r < 3; r++) { const o = live * out[r], ex = Math.abs(sin(a)) ** .6, ez = cos(a); V.set(sd * (x * live + o * ex), 0, z + o * ez).applyMatrix4(g.matrixWorld); V.y = W.height(V.x, V.z) + (r === 1 ? .1 : r ? .03 : .06); V.sub(g.position).applyQuaternion(q); V.toArray(P, (r * n + i) * 3); } }
    geo.attributes.position.needsUpdate = true; };
  g.userData.wet = g.children[0].userData.wet; return g;
}

/** the whale's breath: a warning puff where it is coming up, then two leaning plumes for as long as it carries you */
function blow(kit) {
  const list = [], clock = { value: 0 }, put = (birth, x, y, z, go, r0, r1, a, life, col = [1, 1, 1]) => list.push({ at: [x, y, z], go, r0, r1, a, col, life, birth, every: 1e4 }), odd = kit.rnd(71);
  for (let i = 0; i < 22; i++) { const a = i * 2.4; put(.22 + i * .025, .3 * cos(a), 2, .3 * sin(a), [1.5 * cos(a), 2.6 + 1.6 * odd(), 1.2 * sin(a)], .3, 1.1, .8, .62); }
  for (let i = 0; i < 110; i++) { const s = i % 2 ? 1 : -1, k = odd(), w = (odd() - .5) * 1.3; put(2.84 + i * .036, s * .18, -.1, 0, [s * (1.5 + 1.1 * k) + w, 5.2 + 2.2 * odd(), w], .16, .5 + .75 * k, .92, .8 + .35 * odd()); }
  for (let i = 0; i < 60; i++) { const s = i % 2 ? 1 : -1, a = odd() * 6.28, r = .8 + odd() * 1.6; put(3 + i * .062, s * 1.5, 4.4 + odd(), 0, [s * r + cos(a), -3.6 - odd(), r * sin(a)], .13, .06, 1, .75, [1.1, 1.25, 1.3]); }          // and what falls back on everybody
  const was = kit.add; let got; kit.add = o => got = o; kit.puffs(list, clock); kit.add = was;
  got.userData.tick = (t, dt, p) => { clock.value = p.tau; }; return got;
}

export function piece(id, i, body, kit) {
  if (id === 'whale') { if (i > 1) return blow(kit); const m = kit.mesh(kit.keep('whale' + i, () => kit.build(i ? fluke : b => whale(b, kit.phone), { at: 'float' })), { mat: own(kit, 'hide', 1, '.10,.22,.30') }); if (i) { m.userData.tick = () => { m.visible = m.visible && m.position.y - kit.sim.water.height(m.position.x, m.position.z) > -4.5; }; return m; } const g = new THREE.Group(); g.add(m); return collar(kit, g); }
  if (id === 'surfers') { const g = new THREE.Group(); g.add(kit.mesh(kit.keep('surfer' + i, () => kit.build(b => surfer(b, kit.rnd(71 + i), i), { at: 'float' })))); g.userData.wet = [{ x: 0, y: 0, z: -.2, L: 1.3, H: .4, dx: 0, dz: 1 }]; return g; }
  if (id === 'logs') {
    const g = new THREE.Group(); g.add(kit.mesh(kit.keep('sentlog', () => kit.build(b => { const rnd = kit.rnd(5), n = kit.phone ? 9 : 14; b.pole([0, 0, -1.62], [0, 0, 1.62], .42, .39, '#a04a2c', WOOD, n, '#e8ab6a'); for (const z of [-1.63, 1.63]) for (const r of [.3, .17]) b.tor(0, 0, z, r, .018, '#b9763c', TRIM, 0, 4, 12); for (let q = 0; q < 5; q++) { const a = rnd() * 6.28, z = (rnd() - .5) * 2.6; b.pole([.34 * cos(a), .34 * sin(a), z], [.62 * cos(a), .62 * sin(a), z + .1], .09, .06, '#8a3f26', WOOD, 5, '#e8ab6a'); } b.oval(.12, .36, -.5, .2, .1, .5, '#7c9a38', CLOTH, 7, 4); }, { at: 'float' })), { mat: own(kit, 'bark', 0, '.44,.15,.05') }));
    // the second one has a passenger, who has to run to stay up there
    if (i) { const up = new THREE.Group(), who = kit.mesh(kit.keep('runner', () => kit.build(b => beaver(b, { do: 'run' }), { at: 'float' }))); who.position.y = .4; up.add(who); g.add(up); g.userData.tick = (t, dt, p, body) => { const roll = body.at.roll; up.rotation.z = -roll; up.visible = roll > .4; who.rotation.set(0, PI / 2 + .12 * sin(t * 5), .1 * sin(t * 17)); who.position.y = .4 + .07 * Math.abs(sin(t * 17)); }; }
    return g;
  }
  if (id === 'bungee') {
    const n = i / 5 | 0; if (i % 5 > 1) return false;
    if (i % 5) { const m = kit.mesh(kit.keep('cord', () => kit.build(b => { for (let q = 0; q < 12; q++) b.pole([0, -.125 + q / 12, 0], [0, -.125 + (q + 1) / 12, 0], .065, .065, q % 2 ? '#e2574c' : '#fbf1dc', TRIM, 5); }, { at: 'land' })), { cast: false }); m.userData.tick = (t, dt, p) => { m.scale.y = Math.max(.5, (p.bodies[n * 5 + 4].at.y - p.bodies[n * 5 + 1].at.y) / .75); }; return m; }
    const g = new THREE.Group(); g.add(kit.mesh(kit.keep('diver' + n, () => kit.build(b => { folk(b, kit.rnd(90 + n), { do: 'up', shirt: ['#f2b92e', '#5fb8a8', '#e98ab0'][n], legs: ['#e2574c', '#2f5f8a', '#6b4f9a'][n], hat: 'cap', hatC: ['#e2574c', '#f2b92e', '#ffffff'][n] }); b.cyl(0, .56, 0, .33, .66, .33, 10, '#26303a', TRIM); for (const x of [-.14, .14]) b.cyl(x, .24, 0, .16, .34, .16, 8, '#26303a', TRIM); b.pole([0, .3, -.1], [0, .02, -.1], .06, .06, '#26303a', TRIM, 5); }, { at: 'land' })))); return g;
  }
  if (id === 'ferry') return kit.keep('ferry', () => kit.build(b => {
    const ring = (y, w, l) => Array.from({ length: 20 }, (_, i) => { const a = i / 20 * 2 * PI, c = cos(a), s = sin(a); return [w * Math.sign(c) * Math.abs(c) ** .42, y, l * Math.sign(s) * Math.abs(s) ** .62]; });
    skin(b, [ring(-.7, 2.1, 6.8), ring(-.1, 2.6, 7.4), ring(.35, 2.68, 7.55), ring(.36, 2.7, 7.6), ring(.62, 2.7, 7.6), ring(.63, 2.7, 7.6), ring(1.4, 2.7, 7.6)], k => [k < 3 ? '#1f5f5c' : k < 5 ? '#f2b92e' : CREAM, 1], PAINT); const top = ring(1.38, 2.7, 7.6); for (let i = 1; i < 19; i++) b.tri(top[0], top[i + 1], top[i], '#b98a54', PLANK);
    const row = [-4.4, -2.9, -1.4, .1, 1.6, 3.1].map(z => ({ x0: z, x1: z + 1.05, y0: 2, y1: 3.1, lit: 1 })); for (const s of [-1, 1]) { b.move(0, 0, -.2, s * PI / 2); wall(b, kit.rnd(9), -5, 5, 1.35, 3.6, 2.2, CREAM, BOARD, s > 0 ? row.map(h => ({ ...h, x0: h.x0 - .1, x1: h.x1 - .1 })) : row, TEAL, { frame: .1 }); b.sign('ferry', -4.9, 1.45, -3.1, 1.9, 2.23); b.sign('late', 3.1, 1.45, 4.9, 1.9, 2.23); b.pop(); }
    b.box(-2.2, 1.35, -5.2, 2.2, 3.6, -5.18, CREAM, BOARD); b.box(-2.2, 1.35, 4.78, 2.2, 3.6, 4.8, CREAM, BOARD); b.quad([-1.7, 2, 4.83], [1.7, 2, 4.83], [1.7, 3.1, 4.83], [-1.7, 3.1, 4.83], [.5, 1, 0], GLASS, [0, 0, 1, 1]); b.box(-2.55, 3.6, -5.7, 2.55, 3.78, 5.3, TEAL);
    for (const s of [-1, 1]) for (let z = -5.4; z < 5.2; z += 1.5) b.pole([s * 2.45, 3.78, z], [s * 2.45, 4.6, z], .04, .04, CREAM, TRIM, 4); for (const s of [-1, 1]) b.box(s * 2.45 - .05, 4.55, -5.5, s * 2.45 + .05, 4.67, 5.2, CREAM);
    b.box(-1.3, 3.78, 1.5, 1.3, 5.55, 3.7, CREAM, BOARD); b.quad([-1.1, 4.5, 3.73], [1.1, 4.5, 3.73], [1.1, 5.3, 3.73], [-1.1, 5.3, 3.73], [.2, 1, 0], GLASS, [0, 0, 1, 1]); for (const s of [-1, 1]) b.quad([s * 1.33, 4.5, s > 0 ? 3.5 : 1.7], [s * 1.33, 4.5, s > 0 ? 1.7 : 3.5], [s * 1.33, 5.3, s > 0 ? 1.7 : 3.5], [s * 1.33, 5.3, s > 0 ? 3.5 : 1.7], [.7, 1, 0], GLASS, [0, 0, 1, 1]); b.box(-1.6, 5.55, 1.2, 1.6, 5.75, 4, RED);
    b.cyl(0, 3.78, -1.6, .75, 5.6, .62, 14, RED, PAINT); b.cyl(0, 5.6, -1.6, .64, 6.1, .62, 14, '#26303a', PAINT); b.cyl(0, 5, -1.6, .7, 5.35, .69, 14, CREAM, PAINT); for (let i = 0; i < 6; i++) b.oval(.4 * sin(i), 6.5 + i * .62, -1.8 - i * .5, .35 + i * .1, .35 + i * .08, .35 + i * .1, '#f4f4f0', CLOTH, 7, 5);
    b.oval(0, 1.95, 7.1, .3, .3, .2, '#fff6d0', NEON, 9, 7); b.pole([0, 1.3, 7.1], [0, 1.9, 7.1], .06, .06, INK); for (const s of [-1, 1]) for (const z of [-3.6, 0, 3.6]) b.tor(s * 2.72, .95, z, .34, .12, z ? CREAM : RED, RUBBER, 0, 6, 14);
    const rnd = kit.rnd(51); for (const [x, z, y, w, f] of [[1.9, 4.2, 3.78, 'wave', 1.3], [1.9, .4, 3.78, 'up', 1.6], [1.85, -1, 3.78, 'wave', 1.5], [1.9, -3.6, 3.78, 'up', 1.4], [.9, 6, 1.4, 'up', .5], [-.8, 6.1, 1.4, 'wave', .2]]) { b.move(x, y, z, f); folk(b, rnd, { do: w }); b.pop(); }
    b.hull(0, 0, 7.4, 2.6);
  }, { at: 'float' }));
}
void U;
