// Who is on the Nam Song today, and what they sit in: people, bamboo, thatch, bars, shops, stone towers, a buffalo.
// vang-vieng-look.js says where they go. Everything stands round 0, 0, 0 and looks along +z.
import * as THREE from '../../vendor/three.module.min.js';
import { KIND, Buf, limb as bufLimb, wall, mix, clamp } from '../look-kit.js?v=60';
const { TRIM, BOARD, PLANK, WOOD, CLOTH, CLAY, PAINT, NEON, RUBBER, STONE, TIN, CRAG } = KIND, PI = Math.PI, { sin, cos } = Math;
export const CANE = '#dcb65c', CANE2 = '#c69d48', OLD = '#96713a', NODE = '#8a6a30', ROPE = '#e8cf9c', INK = '#2a1a16', CREAM = '#fff2d4', PINK = '#ff4f9a', TEAL = '#1fb8a6', SUNNY = '#ffc832', RED = '#e2432e', BLUE = '#4a6fd8', PLUM = '#7a4fc0';
export const COLOURS = [TEAL, PINK, SUNNY, RED, BLUE, PLUM];
const STRAW = ['#c99f56', '#b98c48', '#d8b06a', '#a87c40', '#c0944e'];
let PHONE = false, FAR = false;
/** half of everything: on a phone, and for the copy that is drawn when it is a long way off */
export const small = (phone, far = false) => { PHONE = phone || far; FAR = far; };
const pick = (rnd, a) => a[rnd() * a.length | 0], ICO = [new THREE.IcosahedronGeometry(1, 0), new THREE.IcosahedronGeometry(1, 1)], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
/** a clump of leaves: a stone's shape, a leaf's colour, lighter on top */
export const clump = (b, rnd, x, y, z, r, c, flat = .72, fine = 0) => { const h = C.set(c).getHSL({}); C.setHSL(h.h + (rnd() - .5) * .03, h.s, clamp(h.l * (.82 + .4 * rnd()), 0, .8)); b.geom(ICO[fine], '#' + C.getHexString(), CLAY, M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rnd() * .6, rnd() * 6, rnd() * .6)), S.set(r, r * flat, r)).clone()); };

// ── people ─────────────────────────────────────────────────────────────────
const SKIN = ['#f2b48e', '#e58a68', '#c98a5c', '#8a5232', '#a86a42', '#f4c6a4', '#d8744f', '#b97a4e'], TOPS = ['#fff2d4', PINK, TEAL, SUNNY, '#ff7a3a', BLUE, '#6fbf4a', 0, 0, 0], PANTS = [TEAL, '#ff7a3a', PINK, BLUE, SUNNY, RED, '#2f8a63', PLUM], HAIR = ['#e9c46a', '#54342a', '#8a4a2a', '#1f1a22', '#d8683a', '#2c2024'], WARES = [RED, PLUM, '#3cb06a', '#ff7a3a', PINK];
/** a tin of Fizzy Grande */
export const tin = (b, x, y, z, c) => { b.gloss = .8; b.cyl(x, y - .13, z, .075, y + .13, .075, 8, c, CLAY); b.cyl(x, y - .03, z, .078, y + .05, .078, 8, CREAM, CLAY, false); b.gloss = .22; };
/** a small bucket of it, with straws, to share */
export const bucket = (b, x, y, z, c, k = 1) => { b.cyl(x, y - .15 * k, z, .12 * k, y + .12 * k, .17 * k, 9, c, CLAY); b.cyl(x, y + .10 * k, z, .155 * k, y + .125 * k, .155 * k, 9, '#ffb03a', CLAY); for (const [q, w] of [[-.07, '#ff4f9a'], [.06, '#1fb8a6']]) b.pole([x + q * k, y, z], [x + q * 2.6 * k, y + .38 * k, z + .05 * k], .017 * k, .017 * k, w, TRIM, 4); };
/** somebody about 1.6 m tall on y = 0. o: do 'up' | 'wave' | 'can' | 'bucket' | 'rail' | 'serve' | 'keys', sit (legs over an edge), top (0: none), skin, hat, turn, lean, face */
export function guest(b, rnd, o = {}) {
  const c = o.skin || pick(rnd, SKIN), top = o.top ?? pick(rnd, TOPS), shorts = o.shorts || pick(rnd, PANTS), hair = o.hair || pick(rnd, HAIR), fat = o.fat || .25 + .09 * rnd(), ph = rnd(), N = FAR ? 6 : 9, act = o.do || pick(rnd, ['up', 'up', 'wave', 'can', 'bucket']); b.gloss = .22;
  for (const x of [-.13, .13]) if (o.sit) { b.tube([[x, .12, 0], [x * 1.3, .10, .42], [x * 1.4, -.34, .46]], [.12, .10, .07], c, CLAY, 6); b.oval(x * 1.4, -.40, .54, .08, .06, .14, c, CLAY, 7, 4); }
  else { b.pole([x * 1.15, .04, 0], [x, .66, 0], .075, .12, o.legs || c, CLAY, 6); b.oval(x * 1.15, .05, .06, .09, .06, .15, o.shoe || c, CLAY, 7, 4); }
  b.move(0, o.sit ? 0 : .62, 0, o.turn || 0, o.lean || 0, o.tip || 0);
  const arm = (s, el, ha, sw) => { const sh = [s * fat * .98, .60, 0], go = () => { b.tube([sh, el, ha], [.085, .07, .058], c, CLAY, 6); if (!FAR) b.oval(...ha, .08, .085, .08, c, CLAY, 7, 5); if (top && !o.vest) b.oval(sh[0], sh[1] - .03, 0, .115, .12, .115, top, CLAY, 7, 5); }; sw ? b.sway({ dir: sw, from: [s * fat, .56, 0], to: ha, hz: 1.5, ph: ph + s * .12 }, go) : go(); };
  b.sway({ dir: act === 'up' ? [.03, .05, .02] : [.03, .01, .02], from: [0, 0, 0], to: [0, 1.1, 0], hz: act === 'up' ? 1.3 : .45, ph }, () => {
    b.chunk(0, .12, 0, fat * 1.05, .17, fat * .86, shorts, CLAY, .75, N, 5); b.chunk(0, .42, 0, fat, .30, fat * .80, top || c, CLAY, .8, N, 6); if (o.apron) b.box(-fat * .7, -.05, fat * .7, fat * .7, .55, fat * .9, o.apron, CLAY);
    if (!top && rnd() < .6 && !FAR) for (const s of [-1, 1]) b.beam([s * .10, .70, .16], [s * .13, .46, fat * .82], .05, '#ffe0c8', CLAY, .02);                     // where the vest was
    b.move(0, .99, .02, o.look || 0, o.nod || 0, (rnd() - .5) * .3);
    b.oval(0, 0, 0, .255, .27, .245, c, CLAY, N, 7); b.oval(0, -.03, .25, .06, .055, .06, c, CLAY, 6, 5); b.oval(0, .07, -.045, .275, .225, .25, hair, CLAY, N, 6); if (rnd() < .4) for (const s of [-1, 1]) b.oval(s * .23, -.10, -.08, .09, .20, .09, hair, CLAY, 6, 5);
    const dark = o.specs ?? rnd() < .28; for (const s of [-1, 1]) if (dark) b.oval(s * .10, .05, .225, .088, .072, .035, INK, PAINT, 8, 5); else if (FAR) b.quad([s * .095 - .07, -.02, .262], [s * .095 + .07, -.02, .262], [s * .095 + .07, .14, .24], [s * .095 - .07, .14, .24], '#ffffff', TRIM); else { b.oval(s * .095, .06, .21, .076, .088, .05, '#ffffff', TRIM, 7, 5); b.oval(s * .085, .05, .254, .033, .042, .02, INK, TRIM, 5, 4); }
    if (!FAR) { b.oval(0, -.13, .205, .11, act === 'keys' ? .03 : .066, .045, '#7a1f2a', TRIM, 7, 4); b.box(-.07, -.112, .235, .07, -.085, .252, '#ffffff', TRIM); }
    const hat = o.hat ?? pick(rnd, ['', '', 'straw', 'bucket', 'band', 'flower', 'cap']), hc = o.hatC || pick(rnd, PANTS);
    if (hat === 'straw') { b.cyl(0, .13, 0, .46, .17, .43, 11, '#e6c06a', CLAY); b.cyl(0, .16, 0, .25, .38, .19, 9, '#e6c06a', CLAY); b.cyl(0, .165, 0, .258, .23, .245, 9, hc, CLAY, false); }
    else if (hat === 'cone') { b.cyl(0, .10, 0, .50, .42, .02, 11, '#e2bd6c', CLAY); }
    else if (hat === 'bucket') { b.cyl(0, .10, 0, .37, .20, .27, 10, hc, CLAY, false); b.cyl(0, .19, 0, .27, .35, .23, 10, hc, CLAY); }
    else if (hat === 'cap') { b.oval(0, .12, -.01, .265, .19, .26, hc, CLAY, N, 5); b.box(-.15, .11, .18, .15, .145, .42, hc, CLAY); }
    else if (hat === 'cowboy') { b.cyl(0, .13, 0, .44, .16, .40, 12, '#a9774a', CLAY); b.cyl(0, .15, 0, .24, .40, .17, 9, '#a9774a', CLAY); for (const s of [-1, 1]) b.oval(s * .36, .20, 0, .10, .06, .26, '#a9774a', CLAY, 7, 5); b.cyl(0, .16, 0, .25, .21, .238, 9, INK, CLAY, false); }
    else if (hat === 'band') { b.tor(0, .13, -.01, .255, .035, hc, CLAY, PI / 2, 5, 12); b.sway({ dir: [.10, .03, 0], from: [0, .12, -.25], to: [.1, -.15, -.45], hz: 1.4, ph }, () => b.quad([-.05, .15, -.26], [.05, .10, -.26], [.12, -.18, -.44], [0, -.14, -.44], hc, CLOTH)); }
    else if (hat === 'flower') for (let i = 0; i < 5; i++) b.oval(.19 + .06 * cos(i * 1.257), .17 + .06 * sin(i * 1.257), .12, .045, .045, .025, i % 2 ? '#fff4e0' : '#ffd9e8', CLAY, 5, 4);
    if (o.beard) b.oval(0, -.17, .10, .20, .16, .15, hair, CLAY, 8, 5);
    b.pop();
    if (act === 'up') { arm(-1, [-.46, .92, .05], [-.40, 1.36, .08], [-.08, .12, 0]); arm(1, [.46, .92, .05], [.42, 1.36, .08], [.08, .12, 0]); if (rnd() < .35) tin(b, .42, 1.46, .1, pick(rnd, WARES)); }
    else if (act === 'wave') { arm(1, [.48, .80, .05], [.56, 1.26, .08], [.22, 0, .04]); arm(-1, [-.42, .34, .08], [-.26, .12, .20]); }
    else if (act === 'rail') { for (const s of [-1, 1]) arm(s, [s * .40, .36, .20], [s * .24, .42, .48]); }
    else if (act === 'serve') { arm(-1, [-.42, .36, .16], [-.24, .36, .46]); arm(1, [.44, .40, .16], [.38, .60, .44]); tin(b, .40, .74, .47, pick(rnd, WARES)); }
    else if (act === 'keys') for (const s of [-1, 1]) arm(s, [s * .38, .30, .20], [s * .20, .28, .52], [0, .10, 0]);
    else if (act === 'fly') { arm(-1, [-.52, .72, 0], [-.95, .90, .05], [0, .12, 0]); arm(1, [.52, .72, 0], [.95, .90, .05], [0, .12, 0]); }
    else { const big = act === 'bucket'; arm(1, [.42, .38, .14], [.17, .56, .40]); arm(-1, big ? [-.42, .38, .14] : [-.44, .34, .02], big ? [-.13, .54, .42] : [-.38, .06, .06]); big ? bucket(b, .02, .56, .50, pick(rnd, PANTS)) : tin(b, .17, .68, .45, pick(rnd, WARES)); }
  });
  b.pop(); return b;
}

// ── bamboo and straw ───────────────────────────────────────────────────────
/** a cane from a to c, with its knots */
export function cane(b, a, c, r = .09, col = CANE, knots = 1) {
  const L = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]), n = PHONE || !knots ? 0 : Math.min(7, Math.floor(L / .8)); b.gloss = .35; b.pole(a, c, r, r * .92, col, CLAY, 6);
  for (let i = 0; i < n; i++) { const f = (i + .5 + .2 * sin(i * 7 + a[0] * 3)) / n, e = .03 / L, at = k => a.map((v, j) => mix(v, c[j], k)); b.pole(at(f - e), at(f + e), r * 1.17, r * 1.17, NODE, CLAY, 6); }
}
/** where two canes are tied */
export const lash = (b, x, y, z, r = .15) => { b.gloss = .1; b.oval(x, y, z, r, r * .8, r, ROPE, CLAY, 7, 5); };
/** a thatched gable, its ridge along x: courses of straw with ragged edges. w and d half sizes, y the eave */
export function thatch(b, rnd, w, y, rise, d) {
  const n = PHONE ? 2 : 3, m = Math.max(5, Math.round(w * (PHONE ? 2 : 4.4)));
  for (const s of [-1, 1]) for (let k = 0; k < n; k++) {
    const f0 = k / n, f1 = Math.min(1, (k + 1.3) / n), t = .24, Y = (f, o) => y + rise * f + o, Z = (f, o) => s * (d * (1 - f) + o), drop = Array.from({ length: m + 1 }, (_, i) => (i % 2 ? .10 : .30) + .22 * rnd());
    for (let i = 0; i < m; i++) { const a = -w + 2 * w * i / m, c = -w + 2 * w * (i + 1) / m, q = [[a, Y(f0, t - drop[i]), Z(f0, t * .5)], [c, Y(f0, t - drop[i + 1]), Z(f0, t * .5)], [c, Y(f1, .03), Z(f1, .02)], [a, Y(f1, .03), Z(f1, .02)]]; b.quad(...(s > 0 ? q : [q[1], q[0], q[3], q[2]]), pick(rnd, STRAW), CLOTH, [a, 0, c, 1.4], .70 + .13 * k + .22 * rnd()); }
  }
  for (const k of [-1, 1]) { b.tri([k * w * .96, y + .02, d * .92], [k * w * .96, y + .02, -d * .92], [k * w * .96, y + rise * .96, 0], '#7a5a30', CLOTH); cane(b, [k * w, y - .12, d + .1], [k * w, y + rise + .5, -.32], .06, OLD, 0); cane(b, [k * w, y - .12, -d - .1], [k * w, y + rise + .5, .32], .06, OLD, 0); }      // crossed over the ridge, like everybody does it here
  b.gloss = 0; b.pole([-w - .05, y + rise + .06, 0], [w + .05, y + rise + .06, 0], .15, .15, STRAW[3], CLAY, 6);
}
/** and a round one */
export function hat(b, rnd, r, y, rise) {
  const n = PHONE ? 2 : 3, m = PHONE ? 10 : 22; for (let k = 0; k < n; k++) { const f0 = k / n, f1 = Math.min(1, (k + 1.3) / n), R0 = r * (1 - f0) + .18, R1 = r * (1 - f1) + .02, drop = Array.from({ length: m }, (_, i) => (i % 2 ? .10 : .30) + .22 * rnd());
    for (let i = 0; i < m; i++) { const a = i / m * 2 * PI, c = (i + 1) / m * 2 * PI, A = (q, R, h) => [sin(q) * R, h, cos(q) * R]; b.quad(A(a, R0, y + rise * f0 + .22 - drop[i]), A(c, R0, y + rise * f0 + .22 - drop[(i + 1) % m]), A(c, R1, y + rise * f1 + .03), A(a, R1, y + rise * f1 + .03), pick(rnd, STRAW), CLOTH, [a * r, 0, c * r, 1.4], .70 + .13 * k + .22 * rnd()); } }
  clump(b, rnd, 0, y + rise + .05, 0, .3, STRAW[3], 1.1);
}
/** a painted board, a little crooked. x, y its middle, w and h half sizes */
export const board = (b, id, x, y, z, w, h, roll = 0, yaw = 0) => { b.move(x, y, z, yaw, 0, roll); b.box(-w - .07, -h - .07, -.07, w + .07, h + .07, 0, '#7a5230', PLANK); b.sign(id, -w, -h, w, h, .02); b.pop(); };
/** flags or lamps on a line from a to c that hangs down by k */
export function line(b, a, c, k, n, thing, r = .022, col = ROPE) {
  const at = f => [mix(a[0], c[0], f), mix(a[1], c[1], f) - 4 * k * f * (1 - f), mix(a[2], c[2], f)], m = PHONE ? 5 : 9; for (let i = 0; i < m; i++) b.pole(at(i / m), at((i + 1) / m), r, r, col, TRIM, 3);
  for (let i = 0; i < n; i++) thing(at((i + .5) / n), i);
}
export const flag = (b, a, c) => (at, i) => { const L = Math.hypot(c[0] - a[0], c[2] - a[2]) || 1, x = (c[0] - a[0]) / L * .24, z = (c[2] - a[2]) / L * .24; b.sway({ dir: [-z * .8, .05, x * .8], from: at, to: [at[0], at[1] - .6, at[2]], hz: 1.1, ph: i * .13 }, () => b.tri([at[0] - x, at[1], at[2] - z], [at[0], at[1] - .62, at[2]], [at[0] + x, at[1], at[2] + z], COLOURS[i % 6], CLOTH)); };
export const lantern = (b, c, r = .24) => ([x, y, z], i) => b.sway({ dir: [.08, 0, .05], from: [x, y, z], to: [x, y - .7, z], hz: .6, ph: i * .19 }, () => { b.oval(x, y - r * 1.5, z, r, r * 1.12, r, Array.isArray(c) ? c[i % c.length] : c, NEON, 9, 6); b.cyl(x, y - r * .5, z, r * .42, y - r * .28, r * .42, 7, INK, TRIM); b.cyl(x, y - r * 2.75, z, r * .42, y - r * 2.55, r * .42, 7, INK, TRIM); });
/** a spare tube: what the walls here are decorated with */
export const ring = (b, x, y, z, r, c, yaw = 0, rx = 0) => { b.move(x, y, z, yaw); b.tor(0, 0, 0, r, r * .30, c, RUBBER, rx, 7, 16); b.pop(); };
const speaker = (b, x, y, z, k, yaw) => { b.move(x, y, z, yaw, 0, 0, k); b.box(-.45, 0, -.35, .45, 1.3, .35, '#2a2430', TRIM); for (const [Y, r] of [[.42, .32], [.98, .19]]) { b.move(0, Y, .36, 0, PI / 2); b.cyl(0, -.02, 0, r, .03, r, 12, '#ffd23f', CLAY); b.cyl(0, .02, 0, r * .78, .05, r * .4, 12, '#4a4454', CLAY); b.pop(); } b.pop(); };
const leaflet = (b, x, y, z, a, l, c) => { const X = x + cos(a) * l, Z = z + sin(a) * l; b.sway({ dir: [0, .08, .05], from: [x, y, z], to: [X, y, Z], hz: .7, ph: a % 1 }, () => { b.tri([x, y, z], [x + cos(a - .3) * l * .6, y + l * .42, z + sin(a - .3) * l * .6], [X, y - l * .15, Z], c, CLOTH); b.tri([x, y, z], [X, y - l * .15, Z], [x + cos(a + .3) * l * .6, y + l * .42, z + sin(a + .3) * l * .6], c, CLOTH); }); };

// ── a bar. Its floor is 1.12 above the river, its two front legs stand in it at x = ±3, z = 2.1 ──
export function bar(b, rnd, i, up, side) {
  const c = COLOURS[i % 6], c2 = COLOURS[(i + 2) % 6], kind = i % 3, F = 1.12, top = up ? 3.95 : 3.4;
  for (const x of [-3, 3]) { cane(b, [x, -2.4, 2.1], [x * (up ? 1 : .985), up ? 6.6 : 3.3, up ? 1.5 : 2.1], .13, CANE2); cane(b, [x, -.6, -2.1], [x, up ? 6.6 : 4, -2.1], .13, CANE2); cane(b, [x, .2, 2.05], [x * .3, F - .1, 2], .07, OLD, 0); }
  cane(b, [0, -.6, .6], [0, F, .6], .12, OLD, 0); b.box(-3.25, .86, -2.35, 3.25, F, 2.3, CANE2, PLANK); for (const z of [2.3, 2.12]) cane(b, [-3.4, F - .06, z], [3.4, F - .06, z], .10, CANE);
  // the rail, with a gap where people get off their tubes, and get on again
  const gap = side * (i % 2 ? .9 : -.9); for (const [x0, x1] of [[-3.1, gap - .8], [gap + .8, 3.1]]) { for (const y of [.52, .92]) cane(b, [x0, F + y, 2.14], [x1, F + y, 2.14], .055, CANE); for (const x of [x0, x1]) cane(b, [x, F, 2.14], [x, F + 1, 2.14], .06, OLD, 0); }
  b.beam([gap - .4, -1, 2.62], [gap - .4, F + .1, 2.3], .07, OLD); b.beam([gap + .4, -1, 2.62], [gap + .4, F + .1, 2.3], .07, OLD); for (let k = 0; k < 4; k++) b.beam([gap - .45, -.3 + k * .4, 2.56 - k * .07], [gap + .45, -.3 + k * .4, 2.56 - k * .07], .06, CANE);
  // the counter, what is behind it and who
  b.box(-2.1, F, -.72, 2.1, F + 1, -.34, c, BOARD); for (let k = 0; k < (PHONE ? 5 : 11); k++) { const x = -2 + 4 * k / (PHONE ? 4 : 10); b.gloss = .3; b.pole([x, F, -.32], [x, F + .96, -.32], .075, .075, k % 2 ? CANE : CANE2, CLAY, 5); } b.gloss = .5; b.chunk(0, F + 1.05, -.5, 2.3, .07, .42, '#f0cf8a', CLAY, .3, 12, 4);
  b.box(-2.3, F, -2.3, 2.3, up ? top : 3.4, -2.2, '#a5743e', PLANK); for (const y of [F + 1.25, F + 1.78]) { b.box(-2, y, -2.2, 2, y + .06, -1.9, OLD, PLANK); for (let k = 0; k < (PHONE ? 5 : 12); k++) { const x = -1.8 + 3.6 * k / (PHONE ? 4 : 11), q = [RED, '#3cb06a', SUNNY, PLUM, '#ff7a3a', TEAL][(k * 5 + i + (y > 2.6 ? 2 : 0)) % 6]; b.gloss = .7; b.cyl(x, y + .06, -2.04, .08, y + .34 + .08 * (k % 3 === 1), .07, 6, q, CLAY); } }
  b.gloss = .2; for (const [x, q] of [[-1.5, 0], [-.4, 1], [1.2, 2]]) bucket(b, x, F + 1.28, -.48, COLOURS[(i + q * 2 + 1) % 6], 1.1);
  b.move(side * .5, F, -1.35); guest(b, rnd, { do: 'serve', skin: ['#b97a4e', '#a86a42', '#c98a5c'][i % 3], hair: '#1f1a22', top: c2, apron: CREAM, hat: ['', 'cap', 'band', 'cone'][i % 4], specs: false }); b.pop();
  // the roof
  if (up) {
    b.box(-3.3, top - .16, -2.4, 3.3, top, 1.75, CANE2, PLANK); for (const z of [1.78, -2.4]) cane(b, [-3.5, top - .1, z], [3.5, top - .1, z], .11, CANE); for (const x of [-3.2, 3.2]) cane(b, [x, top + .85, -2.3], [x, top + .85, 1.7], .055, CANE, 0); cane(b, [-3.2, top + .85, 1.66], [side < 0 ? 3.2 : .9, top + .85, 1.66], .055, CANE); if (side > 0) cane(b, [2.6, top + .85, 1.66], [3.2, top + .85, 1.66], .055, CANE, 0);
    kind === 1 ? hat(b, rnd, 4, 6.1, 2.1) : thatch(b, rnd, 3.9, 6.2, 1.8, 2.7);
    for (const [x, z, y] of [[-2.1, 1.1, .3], [2.2, .4, .1], ...(PHONE ? [] : [[-.9, .7, -.2]])]) { b.move(x, top, z, y); guest(b, rnd, { do: ['up', 'wave', 'rail', 'bucket'][(i + (x * 3 | 0) + 6) % 4] }); b.pop(); }
    // a plank, and somebody who is going to. Any minute now
    if (i % 2) { b.box(1.35, top - .02, 1.4, 2.15, top + .06, 3.7, '#e6c27a', PLANK); b.box(1.35, top + .06, 3.3, 2.15, top + .08, 3.7, PINK, PLANK); b.move(1.75, top + .08, 3.3, 0, .16); guest(b, rnd, { do: 'fly', top: 0, face: 1 }); b.pop(); }
    board(b, 'bar' + i, 0, top + .42, 1.86, 2.5, .52, (rnd() - .5) * .07);
  } else {
    if (kind === 1) { b.push(new THREE.Matrix4().makeTranslation(0, 0, -.7)); hat(b, rnd, 3.9, 3.3, 2.3); b.pop(); } else { b.move(0, 0, -.8); thatch(b, rnd, 3.75, 3.35, kind ? 2.7 : 1.9, 2.1); b.pop(); }
    board(b, 'bar' + i, 0, 3.72, 1.5, 2.4, .50, (rnd() - .5) * .09); for (const x of [-1.9, 1.9]) b.pole([x, 3.4, 1.42], [x, 3.7, .4], .03, .03, ROPE, TRIM, 4);
  }
  // the regulars. Two on their feet, one with theirs in the river
  for (const [x, z, y] of [[-2.2, 1.2, -.2], [2.1, .9, .25], ...(PHONE ? [] : [[-.3 - gap * .8, .7, .1]])]) { b.move(x, F, z, y + (rnd() - .5) * .5, 0, 0, .96 + .12 * rnd()); guest(b, rnd); b.pop(); }
  b.move(gap > 0 ? -1.5 : 1.5, F, 2.24, (rnd() - .5) * .4); guest(b, rnd, { sit: 1, do: ['can', 'wave', 'bucket'][i % 3] }); b.pop();
  // and what makes it this bar and not the one before
  const p = i % 5, k = side;
  if (p === 0) { speaker(b, k * 2.5, F, -.3, 1.05, -k * .5); speaker(b, k * 2.5, F + 1.36, -.3, .8, -k * .5); }
  else if (p === 1) for (let q = 0; q < 3; q++) ring(b, k * (3.35), 1.9 + q * .62, -.9 + q * .5, .52, COLOURS[(i + q) % 6], PI / 2);
  else if (p === 2) { const A = [-3 * k, F + 1.5, 1.9], B = [-3 * k, F + 1.5, -1.9]; b.sway({ dir: [.16, 0, 0], from: [0, F + 1.5, 0], to: [0, F + .4, 0], hz: .5 }, () => { for (let q = 0; q < 8; q++) { const f = q / 8, g = (q + 1) / 8, Y = f => F + 1.5 - 3.8 * f * (1 - f), Z = f => mix(A[2], B[2], f), w = f => .42 * sin(f * PI) + .03; b.quad([A[0] - w(f), Y(f), Z(f)], [A[0] + w(f), Y(f), Z(f)], [A[0] + w(g), Y(g), Z(g)], [A[0] - w(g), Y(g), Z(g)], q % 2 ? PINK : SUNNY, CLOTH); } b.move(A[0], F + .62, .1, 0, -1.3); guest(b, rnd, { do: 'can', specs: true, hat: 'straw' }); b.pop(); }); }
  else if (p === 3) { for (const [x, h, q] of [[-.35, 2.5, PINK], [.35, 2.8, TEAL]]) { b.move(k * 3.55 + x * .6, .4, -1.6 + x, 0, 0, x * .3); b.gloss = .7; b.chunk(0, h / 2, 0, .30, h / 2, .06, q, CLAY, .8, 9, 9); b.box(-.03, .2, .055, .03, h - .2, .075, CREAM, TRIM); b.pop(); } }
  else { cane(b, [k * 3.3, .4, -1.2], [k * 3.3, 5.6, -1.2], .07, OLD); b.sway({ dir: [0, .05, .3], from: [k * 3.3, 5.4, -1.2], to: [k * 4.9, 5, -1.2], hz: .9 }, () => { for (let q = 0; q < 3; q++) b.quad([k * 3.3, 5.5 - q * .36, -1.2], [k * 4.9, 5.4 - q * .36, -1.2], [k * 4.9, 5.04 - q * .36, -1.2], [k * 3.3, 5.14 - q * .36, -1.2], [c, CREAM, c2][q], CLOTH); }); }
  // lights along the front, and leaves in pots
  line(b, [-3, up ? 3.6 : 3.2, 2.1], [3, up ? 3.6 : 3.2, 2.1], .3, PHONE ? 5 : 8, lantern(b, ['#ffd35a', PINK, '#ff8a3a', '#7af0d8'], .13), .018);
  for (const x of [-3.05, 3.05]) { b.cyl(x, F, 1.5, .16, F + .34, .22, 8, c2, CLAY); for (let q = 0; q < (PHONE ? 3 : 6); q++) leaflet(b, x, F + .34, 1.5, q * 1.05 + i, .62, q % 2 ? '#5fae3a' : '#3f8f3a'); }
}

// ── a frame of six canes for a deck to hang from; legs at x = ±(w + .5), z = ±2.4 ──
export function gantry(b, rnd, H, w) {
  for (const k of [-1, 1]) { for (const j of [-1, 1]) { cane(b, [k * (w + .5), -3.4, j * 2.4], [k * (w + .5), H + .5, j * 2.4], .17, CANE2); lash(b, k * (w + .5), H + .1, j * 2.4, .26); } cane(b, [k * (w + .5), 5.6, -3], [k * (w + .5), 5.6, 3], .11); cane(b, [k * (w + .5), 1.6, -2.4], [k * (w + .5), 5.6, 2.4], .08, OLD); cane(b, [k * (w + .5), 1.6, 2.4], [k * (w + .5), 5.6, -2.4], .08, OLD); cane(b, [k * (w + .5), H, -3.1], [k * (w + .5), H, 3.1], .15, OLD);
    // ladders up the side, somebody at the top telling you to
    for (let q = 0; q < 9; q++) b.beam([k * (w + .5), .9 + q * .8, -.35], [k * (w + .5), .9 + q * .8, .35], .06, CANE); for (const z of [-.35, .35]) b.pole([k * (w + .5), 0, z], [k * (w + .5), H, z], .05, .05, OLD, TRIM, 4); }
  for (const j of [-1, 1]) cane(b, [-w - 1.3, H + .1, j * 1.4], [w + 1.3, H + .1, j * 1.4], .19); for (const j of [-1, 1]) for (const k of [-1, 1]) { lash(b, k * (w + .5), H + .1, j * 1.4, .24); lash(b, k * 2.65, H + .1, j * 1.4, .22); }
  board(b, 'swing', 0, H + 1.05, 1.5, 2.2, .62, .03); for (const x of [-1.7, 1.7]) b.pole([x, H, 1.45], [x, H + .6, 1.45], .06, .06, OLD, TRIM, 5);
  b.move(w - .1, H + .28, 1.4, -.25); guest(b, rnd, { sit: 1, do: 'wave', hat: 'straw' }); b.pop();
  for (const k of [-1, 1]) { const a = [k * (w + .5), H + .4, 2.4]; b.pole(a, [a[0], H + 2.4, a[2]], .05, .04, OLD, TRIM, 5); b.sway({ dir: [0, .06, .3], from: [a[0], H + 2.2, a[2]], to: [a[0] + 1.3, H + 2, a[2]], hz: 1 }, () => b.tri([a[0], H + 2.4, a[2]], [a[0], H + 1.6, a[2]], [a[0] + 1.4, H + 2, a[2]], k > 0 ? PINK : SUNNY, CLOTH)); }
}
/** a springboard: what floats, and what bends */
export const pontoon = b => { b.gloss = .3; for (const x of [-1.35, -.45, .45, 1.35]) { b.pole([x, -.06, 1.6], [x, -.06, -1.5], .24, .24, x < 0 !== Math.abs(x) > 1 ? '#3a8fd0' : '#ff7a3a', CLAY, 9); } for (const z of [1.2, -.9]) cane(b, [-1.85, .16, z], [1.85, .16, z], .08, OLD); for (const x of [-1.72, 1.72]) { cane(b, [x, .1, -1.3], [x, 1.3, -1.4], .05, OLD, 0); b.sway({ dir: [0, .04, .16], from: [x, 1.2, -1.4], to: [x * 1.3, 1, -1.4], hz: 1.2 }, () => b.tri([x, 1.3, -1.4], [x, .86, -1.4], [x + .55 * Math.sign(x), 1.08, -1.4], x > 0 ? PINK : SUNNY, CLOTH)); } };
export const spring = b => {      // hinged at z = 1.4, its tip up at z = -1.8. Which way it throws you is written on it
  const y = z => .20 + .15 * (1.5 - z) * .95 + .02 * (1.5 - z) ** 2, n = PHONE ? 7 : 11; b.gloss = .45; for (let i = 0; i < n; i++) { const x = -1.55 + 3.1 * i / (n - 1); b.tube([[x, y(1.55), 1.55], [x, y(0), 0], [x, y(-1.8), -1.8]], PHONE ? [.26, .26, .24] : [.15, .15, .14], i % 2 ? CANE : '#e8c670', CLAY, 6); }
  for (const [z0, c] of [[1.0, '#ff2f86'], [.1, '#12e6d2'], [-.8, '#ff2f86']]) for (const s of [-1, 1]) { const up = PHONE ? .3 : .2, A = [0, y(z0 - .75) + up, z0 - .75], B = [0, y(z0 - .33) + up, z0 - .33], D = [s * 1.45, y(z0 + .42) + up, z0 + .42], F = [s * 1.45, y(z0) + up, z0]; b.quad(...(s > 0 ? [B, D, F, A] : [D, B, A, F]), c, NEON); }
};
/** the deck: canes, a mat, a rope to hold on to */
export function deck(b, w, l) {
  const n = PHONE ? 7 : 11; for (let i = 0; i < n; i++) { const z = -l + .12 + (2 * l - .24) * i / (n - 1); b.gloss = .4; b.pole([-w, 0, z], [w, 0, z], .15, .15, i % 2 ? CANE : '#e8c670', CLAY, 7, '#f2dca0'); }
  for (const x of [-2.3, 0, 2.3]) cane(b, [x, -.2, -l], [x, -.2, l], .10, OLD, 0); b.box(-w + .5, .14, -l + .3, w - .5, .19, l - .3, PINK, CLOTH); for (const x of [-1.9, 0, 1.9]) { b.cyl(x, .19, 0, .62, .205, .62, 16, CREAM, CLOTH); b.cyl(x, .2, 0, .36, .22, .36, 14, TEAL, CLOTH); }
  for (const s of [-1, 1]) { b.pole([s * w, .55, -l], [s * w, .55, l], .06, .06, PINK, CLAY, 6); for (const z of [-l, l]) b.pole([s * w, 0, z], [s * w, .62, z], .06, .06, OLD, CLAY, 6); }
  for (let i = 0; i < 9; i++) { const x = -w + .3 + i * (2 * w - .6) / 8; b.sway({ dir: [0, .03, .14], from: [x, 0, l], to: [x, -.55, l], hz: 1.4, ph: i * .17 }, () => b.tri([x - .26, -.1, l + .1], [x, -.62, l + .1], [x + .26, -.1, l + .1], COLOURS[i % 6], CLOTH)); }
}

// ── a tower of stone, h high and r wide, with a wood on its head and hanging off every ledge ──
export function karst(b, rnd, h, r, plain = 0) {
  const N = plain ? 9 : PHONE ? 12 : 22, K = plain ? 5 : PHONE ? 7 : 13, p = rnd() * 6, q = rnd() * 6, lean = (rnd() - .5) * .14, BELLY = [[0, 1.32], [.10, 1.06], [.3, 1], [.5, .97], [.66, .86], [.8, .74], [.9, .55], [.97, .32], [1, .14]];
  const wide = f => { let i = 0; while (i < BELLY.length - 2 && f > BELLY[i + 1][0]) i++; const [a, u] = BELLY[i], [c, v] = BELLY[i + 1]; return mix(u, v, clamp((f - a) / (c - a), 0, 1)); };
  const rows = Array.from({ length: K + 1 }, (_, k) => { const f = k / K, step = k && k < K ? .92 + .16 * rnd() : 1; return Array.from({ length: N }, (_, i) => { const a = i / N * 2 * PI, R = r * wide(f) * step * (1 + .17 * sin(a * 3 + p + f) + .10 * sin(a * 5 + q - f * 2) + (i % 2 ? .05 : -.05) + (rnd() - .5) * .12); return [cos(a) * R + lean * h * f, h * (f + (k && k < K ? (rnd() - .5) * .5 / K : 0)), -sin(a) * R, R]; }); });
  // pale stone, black where the rain runs down it, rust in between, and dark in every fold
  const pale = ['#d6d0b8', '#cec8b0', '#dcd6c0', '#c8c4ae'], rust = ['#d8b484', '#d0a878', '#dcc096'], tone = Array.from({ length: N }, (_, i) => { const a = i / N * 2 * PI; return sin(a * 7 + p * 2) > .55 ? 2 : sin(a * 4 + q) > .35 ? 1 : 0; });
  for (let k = 0; k < K; k++) for (let i = 0; i < N; i++) { const j = (i + 1) % N, A = rows[k][i], B = rows[k][j], D = rows[k + 1][j], F = rows[k + 1][i], f = k / K, green = f < .10 || f > .88 || rnd() < .07, fold = ((A[3] + B[3]) - (rows[k][(i + N - 1) % N][3] + rows[k][(j + 1) % N][3])) / r, t = f > .12 && f < .86 ? tone[i] : 0, w = [A, B, D, F].map(v => v.slice(0, 3));
    b.quad(...w, green ? pick(rnd, ['#6a9a42', '#588c3a', '#79a84a']) : t === 2 ? pick(rnd, ['#a8a494', '#b0ab9a', '#9e9a8c']) : t ? pick(rnd, rust) : pick(rnd, pale), green ? TRIM : CRAG, null, clamp(1 + fold * 2.2, .60, 1.16) * (.96 + .07 * rnd())); }
  const LEAF = ['#4f8f38', '#3f7d34', '#6aa844', '#5a9a3c'], tuft = (a, f, k, n) => { const R = r * wide(f) * .97; for (let i = 0; i < n; i++) clump(b, rnd, cos(a + i * .16) * R + lean * h * f, h * f + (rnd() - .4) * k, -sin(a + i * .16) * R, k * (.7 + .5 * rnd()), pick(rnd, LEAF), .8); };
  for (let i = 0; i < (plain ? 5 : PHONE ? 7 : 12); i++) { const a = i * 2.4, R = r * .42 * Math.sqrt((i + .5) / 12); clump(b, rnd, cos(a) * R + lean * h, h * (.985 - .05 * (R / r)), sin(a) * R, r * (.17 + .10 * rnd()), pick(rnd, LEAF), .8, plain || PHONE ? 0 : 1); }
  if (plain) return; for (let i = 0; i < (PHONE ? 8 : 20); i++) tuft(rnd() * 6.28, .16 + .72 * rnd(), r * (.08 + .07 * rnd()), PHONE ? 1 : 2);
  for (let i = 0; i < (PHONE ? 7 : 12); i++) tuft(i * .55 + rnd(), .03 + .05 * rnd(), r * (.22 + .12 * rnd()), 1);
  // a few trees that got a proper foothold: they are what makes it look as big as it is
  if (!PHONE) for (let i = 0; i < 6; i++) { const a = rnd() * 6.28, R = r * .34 * rnd(), x = cos(a) * R + lean * h, z = sin(a) * R, y = h * .98, H = 2.5 + 2.5 * rnd(); b.pole([x, y, z], [x + .4, y + H, z], .22, .12, '#7a6448', TRIM, 4); for (let j = 0; j < 3; j++) clump(b, rnd, x + .4 + (rnd() - .5) * 1.8, y + H + rnd() * .8, z + (rnd() - .5) * 1.8, 1.5 + rnd() * .6, pick(rnd, LEAF), .6); }
}

// ── plants, in the leaves' own paint ───────────────────────────────────────
const col = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
export function bamboo(rnd, far) {
  const b = new Buf(), G = [col('#8fb83e'), col('#79a636'), col('#a8c650')], T = [new THREE.Color('#a9b84a'), new THREE.Color('#8f9f3c'), new THREE.Color('#c2bc5a')], n = far ? 4 : 8;
  for (let i = 0; i < n; i++) { const a = i * 2.4 + rnd(), r = .15 + .5 * rnd(), H = 6.6 + rnd() * 3.6, out = 1.2 + rnd() * 2.2, x = cos(a) * r, z = sin(a) * r, at = f => [x + cos(a) * out * f * f, H * (f - .10 * f * f * f), z + sin(a) * out * f * f], seg = far ? 2 : 4; for (let k = 0; k < seg; k++) bufLimb(b, rnd, at(k / seg), at((k + 1) / seg), .10 - .06 * k / seg, .10 - .06 * (k + 1) / seg, T[i % 3], far ? 3 : 5);
    for (let k = 0; k < (far ? 7 : 17); k++) { const f = .36 + .64 * (k + rnd()) / (far ? 7 : 17), [X, Y, Z] = at(f), q = rnd() * 6.28, l = (far ? 1.5 : .95) * (.8 + .5 * rnd()), w = far ? .30 : .16, g = G[(k + i) % 3], s = .62 + .55 * f + .2 * rnd(), dx = cos(q), dz = sin(q), p0 = b.v(X, Y, Z, g[0] * s * .8, g[1] * s * .8, g[2] * s * .8), p1 = b.v(X + dx * l * .5 - dz * w, Y + .12, Z + dz * l * .5 + dx * w, g[0] * s, g[1] * s, g[2] * s), p2 = b.v(X + dx * l * .5 + dz * w, Y + .12, Z + dz * l * .5 - dx * w, g[0] * s, g[1] * s, g[2] * s), p3 = b.v(X + dx * l, Y - l * .55, Z + dz * l, g[0] * s * 1.2, g[1] * s * 1.2, g[2] * s); b.tri(p0, p1, p2); b.tri(p1, p3, p2); } }
  return b.geo();
}
export function banana(rnd, far) {
  const b = new Buf(), G = [col('#6cb83c'), col('#56a236'), col('#84c84c')], H = 1.7 + rnd() * .6; bufLimb(b, rnd, [0, -.2, 0], [.08, H, 0], .20, .13, new THREE.Color('#a3a552'), far ? 4 : 6);
  const n = far ? 5 : 8, S = far ? 2 : 5; for (let i = 0; i < n; i++) { const a = i * 2.4 + rnd() * .5, L = 1.9 + rnd() * .7, up = .5 + 1.1 * ((i * 5) % n) / n, g = G[i % 3], s = .75 + .4 * rnd(), ca = cos(a), sa = sin(a); let last = null;
    for (let k = 0; k <= S; k++) { const f = k / S, d = L * (.12 + .88 * f) * (1 - .12 * up * f), y = H + L * (up * f - (.45 + .62 * up) * f * f), w = .36 * sin(clamp(.18 + f * .95, 0, 1) * PI) ** .7 * (k % 2 ? 1.08 : .9), l = s * (.7 + .5 * f), row = [b.v(ca * d - sa * w, y - w * .35, sa * d + ca * w, g[0] * l, g[1] * l, g[2] * l), b.v(ca * d, y, sa * d, g[0] * l * 1.3 + .05, g[1] * l * 1.2 + .05, g[2] * l), b.v(ca * d + sa * w, y - w * .35, sa * d - ca * w, g[0] * l, g[1] * l, g[2] * l)]; if (last) for (const q of [0, 1]) { b.tri(last[q], row[q], last[q + 1]); b.tri(last[q + 1], row[q], row[q + 1]); } last = row; } }
  return b.geo();
}
/** a tree of the old sort: walls for roots, a long bare stem, a lid of leaves, and ropes hanging out of it */
export function giant(rnd, far) {
  const b = new Buf(), bark = new THREE.Color('#8f7c62'), G = [col('#3f8436'), col('#559c3e'), col('#336f34'), col('#74b04a')], H = 13 + rnd() * 2; const at = f => [.6 * f * f, H * f - 1, .3 * f];
  for (let k = 0; k < 3; k++) bufLimb(b, rnd, at(k / 3), at((k + 1) / 3), .85 - .16 * k, .85 - .16 * (k + 1), bark, far ? 5 : 8); if (!far) for (let i = 0; i < 6; i++) { const a = i * 1.05 + rnd() * .3, L = 1.9 + rnd() * .9, w = .12, dx = cos(a), dz = sin(a), c = .42 + .2 * (i % 2), q = [b.v(dx * .5, 3.4, dz * .5, c, c * .86, c * .68), b.v(dx * L - dz * w, -.9, dz * L + dx * w, c * .8, c * .7, c * .54), b.v(dx * L + dz * w, -.9, dz * L - dx * w, c * .8, c * .7, c * .54), b.v(dx * .4, -.9, dz * .4, c * .7, c * .6, c * .46)]; b.tri(q[0], q[1], q[3]); b.tri(q[0], q[3], q[2]); b.tri(q[0], q[2], q[1]); }
  const blob = (x, y, z, r, f) => { const g = ICO[0].attributes.position, c = G[rnd() * 4 | 0], t = rnd() * 6; for (let i = 0; i < g.count; i += 3) { const v = [0, 1, 2].map(k => { const X = g.getX(i + k), Y = g.getY(i + k), Z = g.getZ(i + k), l = .62 + .42 * Y + .16 * rnd(); return b.v(x + (X * cos(t) - Z * sin(t)) * r, y + Y * r * f, z + (X * sin(t) + Z * cos(t)) * r, c[0] * l, c[1] * l, c[2] * l); }); b.tri(...v); } };
  const [X, Y, Z] = at(1); for (let i = 0; i < (far ? 5 : 13); i++) { const a = i * 2.4, R = i ? 3.4 * Math.sqrt(i / 13) + .6 : 0; blob(X + cos(a) * R, Y + .9 - R * .22 + rnd() * .8, Z + sin(a) * R, (far ? 2.8 : 1.9) + rnd() * .7, .62); if (!far && i % 3 === 1) { const m = [X + cos(a) * R * .42, Y - 2.1, Z + sin(a) * R * .42]; bufLimb(b, rnd, at(.66), m, .34, .24, bark, 5); for (const s of [-.55, .5]) { const c = a + s, e = [X + cos(c) * R * .85, Y - .9, Z + sin(c) * R * .85], u = [m[0] + (e[0] - m[0]) * .55, m[1] + (e[1] - m[1]) * .55, m[2] + (e[2] - m[2]) * .55]; bufLimb(b, rnd, m, e, .22, .10, bark, 4); bufLimb(b, rnd, u, [u[0] + cos(c - s * 1.6) * 1.1, Y - .1, u[2] + sin(c - s * 1.6) * 1.1], .12, .05, bark, 3); } } }
  if (!far) for (let i = 0; i < 7; i++) { const a = i * 1.9 + 1, R = 2 + rnd() * 2, x = X + cos(a) * R, z = Z + sin(a) * R, l = 3 + rnd() * 5, g = G[i % 4]; bufLimb(b, rnd, [x, Y, z], [x + .3, Y - l, z], .05, .04, new THREE.Color('#5a7a36'), 3); for (let k = 0; k < 4; k++) { const y = Y - l * (k + .6) / 4.4, w = .22, p0 = b.v(x + .1, y, z, ...g), p1 = b.v(x + w + .2, y - .35, z + w, ...g), p2 = b.v(x - w, y - .4, z - w, ...g); b.tri(p0, p1, p2); } }
  return b.geo();
}
export function fernleaf(rnd) {
  const b = new Buf(), G = [col('#6cb044'), col('#4f9a3a')]; for (let i = 0; i < 9; i++) { const a = i * .7 + rnd() * .3, L = .85 + rnd() * .5, w = .15, g = G[i % 2], ca = cos(a), sa = sin(a); let last = null; for (let k = 0; k < 4; k++) { const f = k / 3, d = L * f, y = L * (.95 * f - .85 * f * f), W = w * (1 - f * .92), l = .55 + .75 * f, row = [b.v(ca * d - sa * W, y - W * .4, sa * d + ca * W, g[0] * l, g[1] * l, g[2] * l), b.v(ca * d + sa * W, y - W * .4, sa * d - ca * W, g[0] * l * 1.12, g[1] * l * 1.12, g[2] * l)]; if (last) { b.tri(last[0], row[0], last[1]); b.tri(last[1], row[0], row[1]); } last = row; } }
  return b.geo();
}
export function shrub(rnd) {
  const b = new Buf(), G = [col('#5fa03c'), col('#74b448'), col('#4a8c38')]; for (let i = 0; i < 9; i++) { const a = i * 2.4, R = i ? .4 + .11 * i : 0, g = ICO[0].attributes.position, c = G[i % 3], r = .34 + rnd() * .28, x = cos(a) * R, z = sin(a) * R, y = .28 + (i ? .5 * rnd() : .7); for (let k = 0; k < g.count; k += 3) { const v = [0, 1, 2].map(q => { const Y = g.getY(k + q), l = .66 + .4 * Y + .15 * rnd(); return b.v(x + g.getX(k + q) * r, y + Y * r * .85, z + g.getZ(k + q) * r, c[0] * l, c[1] * l, c[2] * l); }); b.tri(...v); } }
  for (let i = 0; i < 5; i++) { const a = rnd() * 6.28, r = .9, x = cos(a) * r, z = sin(a) * r, y = .7 + rnd() * .5; const q = [b.v(x, y + .16, z, 1.2, .35, .55), b.v(x + .12, y, z + .06, 1.1, .3, .5), b.v(x - .10, y, z + .08, 1.2, .4, .6)]; b.tri(...q); }
  return b.geo();
}

/** elephant ears: what grows where the light does not get to */
export function taro(rnd) {
  const b = new Buf(), G = [col('#4fa04a'), col('#6cb84c'), col('#3c8a48')], stem = new THREE.Color('#7a8f3c'); for (let i = 0; i < 6; i++) { const a = i * 2.4 + rnd() * .4, h = .7 + rnd() * .9, R = .25 + .5 * rnd(), x = cos(a) * R, z = sin(a) * R, L = .55 + rnd() * .30, g = G[i % 3], l = .8 + .35 * rnd(), ca = cos(a), sa = sin(a); bufLimb(b, rnd, [x * .2, -.2, z * .2], [x, h, z], .035, .025, stem, 3);
    const at = (f, w, y, k) => b.v(x + ca * f * L - sa * w * L, h + y, z + sa * f * L + ca * w * L, g[0] * l * k, g[1] * l * k, g[2] * l * k), c = at(0, 0, .04, 1.25), tip = at(1.25, 0, -.42 * L, 1.15), m = at(.6, 0, -.02, 1.35); for (const s of [-1, 1]) { const e = at(-.38, s * .42, -.02, .8), f = at(.25, s * .62, -.14, .95), k = at(.85, s * .34, -.24, 1); b.tri(c, e, f); b.tri(c, f, m); b.tri(m, f, k); b.tri(m, k, tip); } }
  return b.geo();
}

// ── what floats by overhead ────────────────────────────────────────────────
export function balloon(b, rnd, c) {
  const n = 16, m = 9, c2 = c === SUNNY ? '#ff7a3a' : SUNNY, R = f => 4.7 * sin(Math.min(1, f * 1.02) * PI * .5) ** .8 * (f < .5 ? 1 : 1), P = (i, k) => { const f = k / m, a = i / n * 2 * PI, t = f * PI * .86, r = 4.7 * sin(t) * (f > .62 ? 1 - .12 * (f - .62) : 1), y = 6 + 5.3 * cos(t) - (f > .7 ? 1.6 * (f - .7) : 0); return [sin(a) * r, y, cos(a) * r]; };
  for (let k = 0; k < m; k++) for (let i = 0; i < n; i++) b.quad(P(i, k + 1), P(i + 1, k + 1), P(i + 1, k), P(i, k), k === 4 ? CREAM : k === 5 ? (i % 2 ? PLUM : CREAM) : i % 4 < 2 ? c : c2, CLOTH, null, .82 + .24 * (1 - k / m));
  for (const [x, z] of [[-.5, -.5], [.5, -.5], [-.5, .5], [.5, .5]]) b.pole([x, -2.6, z], [x * 2.2, .9, z * 2.2], .03, .03, INK, TRIM, 3); b.box(-.7, -3.6, -.7, .7, -2.6, .7, '#a9713f', PLANK); b.gloss = .3; b.chunk(0, -2.58, 0, .78, .1, .78, '#c98a4c', CLAY, .3, 10, 4); b.oval(0, -.6, 0, .22, .5, .22, '#ffb03a', NEON, 6, 5);
  for (const x of [-.32, .32]) { b.move(x, -3.3, 0); guest(b, rnd, { do: x < 0 ? 'wave' : 'up' }); b.pop(); }
}

// ── the town ───────────────────────────────────────────────────────────────
const PALE = ['#e8743c', '#e8b45c', '#c85a3c', '#4fa89c', '#f09a48', '#c8483a', '#d8c48a'];
/** a shop, 2w wide, its wall at z = 2.2, a porch out to 5.1. The front is taller than the shop, as fronts are */
export function shop(b, rnd, h) {
  const { w, i, lit } = h, c = PALE[(i * 3 + (h.side > 0 ? 2 : 0)) % 7], trim = i % 3 ? CREAM : '#ffd98a', z = 2.2, T = 4.4, on = lit ? .95 : .25, door = -w * .28, k = i % 4, id = 'shop' + h.sign;
  wall(b, rnd, -w, w, 0, T, z, c, BOARD, [{ x0: door - .55, x1: door + .55, y0: 0, y1: 2.35, lit: on }, { x0: w * .22, x1: w * .82, y0: .85, y1: 2.35, lit: on }, ...(w > 3.3 ? [{ x0: -w * .92, x1: -w * .28 - .95, y0: .95, y1: 2.2, lit: on * .8 }] : [])], trim, { frame: .11 });
  // the front above it: stepped, round, pointed or plain
  const top = 6.2 + .5 * (i % 3), Z = z + .02; b.box(-w, T, Z - .16, w, top, Z, c, BOARD); b.box(-w - .12, top, Z - .22, w + .12, top + .2, Z + .16, trim, CLAY); b.box(-w - .05, T - .1, Z - .1, w + .05, T + .1, Z + .1, trim, CLAY);
  if (k === 0) { b.box(-w * .55, top + .2, Z - .16, w * .55, top + 1.1, Z, c, BOARD); b.box(-w * .55 - .1, top + 1.1, Z - .2, w * .55 + .1, top + 1.28, Z + .12, trim, CLAY); } else if (k === 1) { const n = 9; for (let q = 0; q < n; q++) { const a = PI * q / n, d = PI * (q + 1) / n; b.tri([0, top + .2, Z - .02], [cos(a) * w * .6, top + .2 + sin(a) * 1.2, Z - .02], [cos(d) * w * .6, top + .2 + sin(d) * 1.2, Z - .02], c, BOARD); b.beam([cos(a) * w * .6, top + .2 + sin(a) * 1.2, Z], [cos(d) * w * .6, top + .2 + sin(d) * 1.2, Z], .16, trim, CLAY); } }
  else if (k === 2) { b.tri([-w, top + .2, Z - .02], [w, top + .2, Z - .02], [0, top + 1.6, Z - .02], c, BOARD); for (const s of [-1, 1]) b.beam([s * (w + .1), top + .2, Z], [0, top + 1.66, Z], .17, trim, CLAY); }
  b.box(-w * .84, T + .42, Z, w * .84, T + 1.62, Z + .09, '#5a3018', PLANK); b.sign(id, -w * .8, T + .47, w * .8, T + 1.57, Z + .11); for (const s of [-1, 1]) { b.box(s * w - .09, 0, z, s * w + .09, top, z + .1, trim, CLAY); }
  // the rest of the house, for the look back
  b.box(-w, 0, -2.2, w, T, z - .2, c, BOARD, 'f'); for (const s of [-1, 1]) b.quad([-w, T - .1, s * 2.3], [w, T - .1, s * 2.3], [w, T + 1.3, 0], [-w, T + 1.3, 0], '#8f8a86', TIN);
  // the porch
  b.quad([-w - .1, 3.05, 5.2], [w + .1, 3.05, 5.2], [w + .1, 3.75, z], [-w - .1, 3.75, z], ['#a8563a', '#7f8a90', '#9a6a40'][i % 3], TIN, [0, 0, 2 * w, 3]); b.box(-w - .1, 2.9, 5.14, w + .1, 3.08, 5.26, trim, CLAY); b.box(-w, .0, z, w, .12, 5.1, '#b07a48', PLANK);
  for (const s of [-1, 1]) { b.gloss = .2; b.pole([s * (w - .2), .1, 4.95], [s * (w - .2), 3, 4.95], .10, .08, '#8a5636', CLAY, 7); b.beam([s * (w - .2), 2.45, 4.95], [s * (w - .85), 2.98, 4.95], .09, '#8a5636', CLAY); b.box(s * (w - .2) - .15, .1, 4.8, s * (w - .2) + .15, .4, 5.1, '#8a5636', CLAY); }
  for (const s of [-1, 1]) lantern(b, i % 2 ? '#ffb040' : '#ff5a4a', .24)([s * w * .5, 3, 4.8], i);
  // out in front
  const p = (i * 7 + (h.side > 0 ? 3 : 0)) % 7;
  if (p === 0) { b.gloss = .3; for (const x of [-1, .1]) { b.chunk(w * .5 + x * .8, .55, 3.6, .36, .46, .36, '#a8683a', CLAY, .7, 10, 6); for (const y of [.35, .75]) b.tor(w * .5 + x * .8, y, 3.6, .355, .03, '#4a4240', CLAY, PI / 2, 4, 12); } }
  else if (p === 1) { b.move(w * .5, .12, 3.7, .2); b.cyl(0, 0, 0, .5, .75, .5, 10, '#c9a068', CLAY); b.cyl(0, .75, 0, .42, 1.12, .48, 12, '#d8dcdc', CLAY); for (const [x, y] of [[-.15, 1.2], [.12, 1.24], [0, 1.18]]) b.oval(x, y, .05, .16, .10, .16, '#fff0c0', CLAY, 7, 5); b.pop(); b.move(w * .5, .12, 2.9); guest(b, rnd, { do: 'serve', skin: '#b97a4e', hair: '#1f1a22', hat: 'cone', top: TEAL, apron: CREAM, specs: false }); b.pop(); }
  else if (p === 2) for (let q = 0; q < 4; q++) ring(b, w * .52, .35 + q * .36, 3.6, .62, COLOURS[(i + q) % 6], 0, PI / 2);
  else if (p === 3) line(b, [-w + .3, 2.6, 4.7], [w - .3, 2.6, 4.7], .22, 5, ([x, y, zz], q) => b.sway({ dir: [0, .02, .2], from: [x, y, zz], to: [x, y - 1, zz], hz: .8, ph: q * .2 }, () => { b.quad([x - .3, y - .82, zz], [x + .3, y - .82, zz], [x + .3, y, zz], [x - .3, y, zz], COLOURS[(q + i) % 6], CLOTH); for (const s of [-1, 1]) b.quad([x + s * .3, y - .32, zz], [x + s * .52, y - .24, zz], [x + s * .46, y, zz], [x + s * .3, y, zz], COLOURS[(q + i) % 6], CLOTH); }));
  else if (p === 4) moped(b, w * .4, .12, 3.9, 1.2, COLOURS[(i + 1) % 6]);
  else if (p === 5) { b.box(w * .25, .12, 3.2, w * .8, .5, 3.7, '#8a5636', PLANK); b.move(w * .5, .5, 3.5); guest(b, rnd, { sit: 1, do: 'can', hat: 'cowboy' }); b.pop(); }
  else { b.gloss = .3; for (const [x, y, q] of [[0, .4, '#d8b46a'], [.7, .4, '#c9a05a'], [.35, .95, '#e2c27a']]) b.chunk(w * .3 + x, y, 3.5, .36, .28, .3, q, CLAY, .55, 9, 6); }
  for (const [x, zz, y] of [[door - 1.1, 4.1, .3], [door + .1, 4.4, -.2]].slice(0, 1 + (i % 2))) { b.move(x, .12, zz, y); guest(b, rnd, { hat: ['cowboy', 'straw', '', 'cowboy', 'cone'][(i * 3 + (zz > 4.2 ? 1 : 0)) % 5] }); b.pop(); }
}
export function moped(b, x, y, z, yaw, c) {
  b.move(x, y, z, yaw); for (const q of [-.62, .62]) { b.move(0, .3, q, PI / 2); b.tor(0, 0, 0, .27, .07, '#1d1a20', RUBBER, 0, 6, 14); b.oval(0, 0, 0, .1, .1, .05, '#d8dcdc', CLAY, 7, 4); b.pop(); } b.gloss = .7;
  b.chunk(0, .55, -.42, .19, .22, .42, c, CLAY, .7, 9, 6); b.chunk(0, .80, -.35, .16, .07, .40, INK, CLAY, .5, 8, 4); b.box(-.12, .34, -.2, .12, .42, .4, c, CLAY); b.tube([[0, .42, .42], [0, .85, .50], [0, 1.08, .42]], [.09, .08, .05], c, CLAY, 6); b.chunk(0, .80, .56, .16, .16, .08, c, CLAY, .7, 8, 5); b.oval(0, .84, .64, .085, .085, .04, '#fff0b0', NEON, 8, 5); b.pole([-.34, 1.12, .36], [.34, 1.12, .36], .03, .03, '#3a3540', TRIM, 5); b.pop();
}
export function tuktuk(b, rnd, c) {
  b.gloss = .7; b.chunk(0, .82, -.45, .80, .42, 1.12, c, CLAY, .45, 12, 7); b.chunk(0, .78, 1, .52, .40, .52, c, CLAY, .7, 11, 7); b.box(-.72, .62, -1.45, .72, .72, -.1, CREAM, TRIM); b.oval(0, .95, 1.46, .16, .16, .08, '#fff0b0', NEON, 9, 6); for (const s of [-1, 1]) b.oval(s * .52, .92, 1.02, .09, .09, .07, '#ff9a3a', NEON, 7, 5);
  b.gloss = .3; for (const [x, z] of [[-.72, -1.4], [.72, -1.4], [-.66, .62], [.66, .62]]) b.pole([x, 1.1, z], [x, 2.12, z], .04, .04, '#e8e4da', CLAY, 5); b.chunk(0, 2.18, -.38, .92, .12, 1.32, SUNNY, CLAY, .4, 12, 5); for (let i = 0; i < 9; i++) b.sway({ dir: [0, 0, .06], from: [0, 2.1, 0], to: [0, 1.85, 0], hz: 1.3, ph: i * .1 }, () => b.tri([-.85 + i * .21, 2.1, .94], [-.85 + i * .21 + .10, 1.86, .96], [-.85 + i * .21 + .21, 2.1, .94], i % 2 ? RED : CREAM, CLOTH));
  for (const [x, z] of [[-.76, -1], [.76, -1], [0, 1.28]]) { b.move(x, .34, z, PI / 2); b.tor(0, 0, 0, .27, .10, '#1d1a20', RUBBER, 0, 7, 14); b.oval(0, 0, 0, .14, .14, .09, '#d8dcdc', CLAY, 8, 5); b.pop(); }
  b.move(0, .82, .35); guest(b, rnd, { sit: 1, do: 'keys', skin: '#b97a4e', hair: '#1f1a22', hat: 'cap', specs: true }); b.pop(); for (const x of [-.36, .36]) { b.move(x, 1.12, -.75, PI + x); guest(b, rnd, { sit: 1, do: x < 0 ? 'wave' : 'up' }); b.pop(); }
}

// ── a buffalo in the high street, up to its chest. It walks toward +z ──────
const HIDE = '#6a5f6c', MUD = '#9a6238';
export function buffalo(b) {
  const n = 14, G = [[-1.75, .12, .5, .16], [-1.6, .62, .42, .52], [-1.1, 1.02, .38, .80], [-.4, 1.13, .36, .90], [.3, 1.12, .38, .92], [.9, .98, .46, .86], [1.3, .72, .58, .64], [1.7, .46, .72, .44], [2, .38, .76, .36]]; b.gloss = .45;
  const ringAt = ([z, w, y, h]) => Array.from({ length: n }, (_, i) => { const a = i / n * 2 * PI; return [cos(a) * w, y + sin(a) * h * (sin(a) > 0 ? 1 : .9), z]; });
  const rings = G.map(ringAt); for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, y = (rings[k][i][1] + rings[k + 1][j][1]) / 2; b.quad(rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i], y < .28 ? MUD : y < .48 ? '#7f6058' : HIDE, CLAY); }
  b.gloss = .3; for (const s of [-1, 1]) b.oval(s * .30, 1.02, 1.0, .36, .26, .42, HIDE, CLAY, 10, 6);
  b.sway({ dir: [.5, .1, 0], from: [0, 1, -1.7], to: [.1, -.1, -2.1], hz: .8 }, () => { b.tube([[0, .92, -1.68], [.08, .5, -2], [.10, .08, -2.06]], [.07, .05, .04], HIDE, CLAY, 6); b.oval(.10, 0, -2.06, .10, .18, .10, '#3a3038', CLAY, 7, 5); });
  // the egret that lives on it
  b.gloss = .2; b.move(.1, 1.36, -.5, .5); b.oval(0, .24, 0, .17, .16, .30, '#ffffff', CLAY, 10, 7); b.tri([-.1, .28, -.2], [.1, .28, -.2], [0, .20, -.62], '#ffffff', CLAY); for (const s of [-1, 1]) b.pole([s * .06, -.12, 0], [s * .06, .14, 0], .018, .018, INK, TRIM, 4); b.sway({ dir: [0, .02, .10], from: [0, .3, .2], to: [0, .9, .3], hz: .9 }, () => { b.tube([[0, .30, .22], [0, .52, .34], [0, .70, .24], [0, .86, .30]], [.075, .055, .05, .05], '#ffffff', CLAY, 7); b.oval(0, .90, .34, .085, .08, .12, '#ffffff', CLAY, 8, 6); b.pole([0, .89, .44], [0, .86, .70], .032, .008, '#ffb02a', CLAY, 5); for (const s of [-1, 1]) b.oval(s * .07, .92, .38, .02, .025, .025, INK, TRIM, 5, 4); }); b.pop();
}
/** its head, apart, so that it can look at you: round the neck at 0, 0, 0 */
export function buffaloHead(b) {
  b.gloss = .4; b.chunk(0, .05, .22, .42, .40, .50, HIDE, CLAY, .8, 12, 8); b.chunk(0, -.12, .74, .30, .26, .34, HIDE, CLAY, .75, 11, 7); b.chunk(0, -.16, .98, .28, .22, .16, '#b89a98', CLAY, .75, 10, 6); for (const s of [-1, 1]) b.oval(s * .11, -.12, 1.13, .05, .06, .03, '#4a3438', TRIM, 6, 5); b.tor(0, -.26, 1.12, .11, .025, '#ffc832', CLAY, .3, 5, 12); b.beam([-.16, -.32, 1.09], [.16, -.32, 1.09], .03, '#5a4048');
  for (const s of [-1, 1]) { b.oval(s * .26, .20, .56, .10, .11, .08, '#ffffff', TRIM, 8, 6); b.oval(s * .27, .18, .63, .045, .055, .03, INK, TRIM, 6, 5); b.oval(s * .26, .255, .565, .115, .075, .09, HIDE, CLAY, 8, 5);      // it has seen tubes before
    b.tube([[s * .34, .30, .12], [s * .86, .48, .02], [s * 1.30, .60, -.32], [s * 1.38, .74, -.80], [s * 1.12, .86, -1.12]], [.17, .16, .13, .085, .02], '#e6dcc4', CLAY, 8); b.tube([[s * .34, .30, .12], [s * .60, .39, .08]], [.185, .17], '#8a7c70', CLAY, 8);
    b.sway({ dir: [0, .16, .06], from: [s * .4, .1, 0], to: [s * .95, -.05, 0], hz: .9, ph: s * .2 }, () => { b.chunk(s * .68, .04, .02, .30, .13, .07, HIDE, CLAY, .8, 9, 5); b.oval(s * .70, .03, .08, .2, .07, .03, '#c08a8a', CLAY, 7, 4); }); }
  b.move(.05, .43, .30, .2, -.2, .1); for (let i = 0; i < 5; i++) b.oval(.09 * cos(i * 1.257), .02, .09 * sin(i * 1.257), .065, .03, .065, '#ff8ec4', CLAY, 6, 4); b.oval(0, .04, 0, .05, .04, .05, SUNNY, CLAY, 6, 4); b.pop();
}

// ── bars that slipped their moorings: hx 1.7, hz 1.5, floor .3 above the middle ──
export function raft(b, rnd, look, i) {
  const c = COLOURS[i % 6], c2 = COLOURS[(i + 3) % 6]; b.gloss = .3; for (const x of [-1.3, -.45, .45, 1.3]) b.pole([x, -.06, -1.5], [x, -.06, 1.5], .28, .28, i % 2 ? '#3a8fd0' : '#ff7a3a', CLAY, 9); const n = PHONE ? 7 : 12; for (let k = 0; k < n; k++) { const z = -1.42 + 2.84 * k / (n - 1); b.gloss = .35; b.pole([-1.72, .22, z], [1.72, .22, z], .115, .115, k % 2 ? CANE : '#e8c670', CLAY, 6, '#f2dca0'); }
  const F = .32, roof = () => { for (const x of [-1.45, 1.45]) for (const z of [-1.25, .35]) cane(b, [x, F, z], [x, 2.5, z], .065, CANE2, 0); b.move(0, 0, -.45); thatch(b, rnd, 1.95, 2.35, .85, 1.2); b.pop(); }, who = (x, z, o = {}) => { b.move(x, F, z, o.yaw ?? (rnd() - .5) * .8); guest(b, rnd, o); b.pop(); };
  if (look === 'fizzy') { roof(); b.box(-1.15, F, -.62, 1.15, F + .92, -.3, c, BOARD); b.gloss = .5; b.chunk(0, F + .97, -.46, 1.28, .06, .34, '#f0cf8a', CLAY, .3, 10, 4); for (const x of [-.7, .1, .8]) bucket(b, x, F + 1.18, -.45, COLOURS[(i + (x * 5 | 0) + 6) % 6], 1); board(b, 'fizzy', 0, 2.56, .82, 1.25, .30, .04); who(0, -1, { do: 'serve', skin: '#b97a4e', hair: '#1f1a22', specs: false }); who(-1.1, .75); who(1.1, .8, { do: 'up' }); }
  else if (look === 'grill') { roof(); b.move(.2, F, -.35); b.gloss = .3; b.move(0, .62, 0, 0, 0, PI / 2); b.cyl(0, -.7, 0, .32, .7, .32, 12, '#4a4650', CLAY); b.pop(); for (const x of [-.5, .5]) b.pole([x, 0, 0], [x, .5, 0], .05, .05, '#3a3540', TRIM, 5); b.box(-.62, .9, -.24, .62, .94, .24, '#ff6a2a', NEON); for (let k = 0; k < 5; k++) { b.pole([-.5 + k * .25, 1, -.36], [-.5 + k * .25, 1, .42], .02, .02, '#e8d8b0', TRIM, 4); for (const z of [-.12, .06, .22]) b.oval(-.5 + k * .25, 1, z, .07, .06, .08, z > 0 ? '#c8622e' : '#5fae3a', CLAY, 6, 4); } b.pop(); board(b, 'grill', 0, 2.56, .82, 1.25, .30, -.05); who(.2, -1.05, { do: 'serve', skin: '#a86a42', hair: '#1f1a22', hat: 'cone', specs: false }); who(-1.15, .8, { do: 'can' }); }
  else if (look === 'music') { speaker(b, -1.15, F, -.7, 1.1, .35); speaker(b, 1.15, F, -.7, 1.1, -.35); speaker(b, -1.15, F + 1.43, -.7, .8, .35); speaker(b, 1.15, F + 1.43, -.7, .8, -.35); b.box(-.72, F, -.3, .72, F + .85, .1, PLUM, BOARD); for (const x of [-.36, .36]) { b.cyl(x, F + .85, -.1, .26, F + .90, .26, 14, INK, CLAY); b.cyl(x, F + .9, -.1, .08, F + .92, .08, 8, PINK, NEON); } who(0, -.75, { do: 'up', specs: true, hat: 'cap', yaw: 0 }); who(1.0, .85, { do: 'up' }); b.gloss = .9; b.oval(0, 3.1, -.4, .30, .30, .30, '#dfe8f0', PAINT, 10, 7); cane(b, [-1.4, 3.3, -.6], [1.4, 3.3, -.6], .05, OLD, 0); for (const x of [-1.4, 1.4]) cane(b, [x, F, -1.2], [x, 3.4, -.6], .055, OLD, 0); }
  else if (look === 'hammock') { for (const s of [-1, 1]) { cane(b, [s * 1.6, F, -.5], [s * 1.3, 2.4, 0], .07, CANE2, 0); cane(b, [s * 1.6, F, .5], [s * 1.3, 2.4, 0], .07, CANE2, 0); } b.sway({ dir: [0, 0, .22], from: [0, 2.2, 0], to: [0, .9, 0], hz: .45 }, () => { const Y = f => 2.2 - 4.4 * f * (1 - f); for (let k = 0; k < 9; k++) { const f = k / 9, g = (k + 1) / 9, X = f => -1.3 + 2.6 * f, w = f => .45 * sin(f * PI) + .02; b.quad([X(f), Y(f), w(f)], [X(g), Y(g), w(g)], [X(g), Y(g), -w(g)], [X(f), Y(f), -w(f)], [PINK, SUNNY, TEAL][k % 3], CLOTH); } b.move(.1, 1.28, 0, PI / 2, -1.25); guest(b, rnd, { do: 'can', hat: 'straw', specs: true, top: 0 }); b.pop(); }); bucket(b, 1, F + .16, .95, c, 1.2); who(-1.1, 1, { do: 'wave' }); }
  else if (look === 'piano') { b.gloss = .5; b.move(.35, F, -.45, -.5); b.box(-.85, 0, -.35, .85, 1.35, .15, '#6a3420', PLANK); b.chunk(0, 1.38, -.1, .92, .06, .32, '#8a4a2c', CLAY, .3, 10, 4); b.box(-.8, .72, .15, .8, .82, .45, '#fff8ea', TRIM); for (let k = 0; k < 9; k++) b.box(-.72 + k * .17, .82, .15, -.65 + k * .17, .85, .33, INK, TRIM); tin(b, -.6, 1.56, -.1, RED); tin(b, .5, 1.56, -.1, '#3cb06a'); b.pop(); b.move(-.05, F + .45, .35, -.5 + PI); guest(b, rnd, { sit: 1, do: 'keys', hat: 'cowboy', top: CREAM }); b.pop(); b.cyl(-.05, F, .35, .28, F + .42, .28, 9, '#8a5636', CLAY); who(-1.2, -.9, { do: 'up', hat: 'cowboy' }); board(b, 'piano', 0, 2.4, -1.3, 1.3, .3, .03); for (const x of [-1.2, 1.2]) cane(b, [x, F, -1.36], [x, 2.7, -1.36], .055, OLD, 0); }
  else { b.gloss = .3; b.cyl(0, F, 0, .12, F + .72, .12, 8, '#6a4630', CLAY); b.cyl(0, F + .72, 0, .78, F + .8, .78, 14, '#a8703c', CLAY); for (const [x, z, q] of [[-.3, .2, 0], [.1, .3, 1], [.3, -.1, 2]]) { b.move(x, F + .82, z, q); b.box(-.09, 0, -.13, .09, .01, .13, CREAM, TRIM); b.pop(); } tin(b, -.35, F + .95, -.35, RED); tin(b, .45, F + .95, .35, PLUM); for (const [x, z, y] of [[-1.15, 0, PI / 2], [1.15, .1, -PI / 2], [0, -1.12, 0]]) { b.cyl(x, F, z, .26, F + .42, .26, 9, '#8a5636', CLAY); b.move(x, F + .42, z, y); guest(b, rnd, { sit: 1, do: x ? 'can' : 'up', hat: 'cowboy' }); b.pop(); } }
}

// ── the saloon ─────────────────────────────────────────────────────────────
/** a leaf of the doors, w wide and 2h high round its middle, its hinge on the k side */
export function leaf(b, w, h, k) {
  const n = 10, x0 = -w / 2, x1 = w / 2, topAt = x => h - .30 + .42 * ((x * k + w / 2) / w) ** 2, footAt = x => -h + .16 * sin((x - x0) / w * PI); b.gloss = .25;
  for (const x of [x0 + .2, x1 - .2]) b.box(x - .2, footAt(x), -.14, x + .2, topAt(x), .14, '#8f4a28', PLANK);
  for (let i = 0; i < n; i++) { const a = mix(x0, x1, i / n), c = mix(x0, x1, (i + 1) / n), T = topAt((a + c) / 2), B = footAt((a + c) / 2); b.box(a, T - .34, -.13, c, T, .13, '#a85a30', CLAY); b.box(a, B, -.13, c, B + .36, .13, '#a85a30', CLAY); } b.box(x0, -.2, -.13, x1, .14, .13, '#a85a30', CLAY);
  for (let i = 0; i < 11; i++) { const y = -h + .55 + i * (2 * h - 1.05) / 10; if (Math.abs(y) < .24) continue; b.move(0, y, 0, 0, .55); b.box(x0 + .38, -.12, -.03, x1 - .38, .12, .03, i % 2 ? '#d8894c' : '#c97a40', PLANK); b.pop(); }
  const e = -k * (w / 2 - .24); b.gloss = .9; for (const s of [-1, 1]) { b.box(e - .17, -.42, s * .15 - .02, e + .17, .36, s * .15 + .02, '#ffc832', CLAY); b.oval(e, -.02, s * .19, .1, .1, .05, '#fff0b0', CLAY, 8, 5); }
}
export const chandelier = (b, r) => { b.pole([0, 0, 0], [0, 2.6, 0], .04, .04, INK, TRIM, 4); for (let i = 0; i < 4; i++) b.pole([0, 1.5, 0], [cos(i * PI / 2) * r, .05, sin(i * PI / 2) * r], .03, .03, INK, TRIM, 3); b.tor(0, 0, 0, r, .11, '#8a5636', CLAY, PI / 2, 6, 20); for (let i = 0; i < 6; i++) { const a = i / 6 * PI; b.beam([cos(a) * r, 0, sin(a) * r], [-cos(a) * r, 0, -sin(a) * r], .08, '#8a5636'); } for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; b.cyl(cos(a) * r, .1, sin(a) * r, .06, .26, .06, 6, CREAM, CLAY); b.oval(cos(a) * r, .40, sin(a) * r, .10, .16, .10, '#ffcf6a', NEON, 7, 5); } };
