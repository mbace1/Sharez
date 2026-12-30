// THE STOPS — eleven small places, each in its own swim ring. y is up, +z is the side that faces you,
// a big place is 2.5 across the radius. Everything still in a place is one mesh; what moves is `move`.
//
// tick(h, on): h is that stop's own clock in seconds, on how much it is the chosen one (0..1).
import * as THREE from '../vendor/three.module.min.js';
import { Kit, K, PI, TAU, clamp, mix, ease, spruce, birch, palm, fern, reeds, floater, eye, U } from './globe-kit.js?v=53';

const { FLAT, SOFT, PLANK, LOG, GLASS, GLOW, WATER, GLOSS, BLOCKS, STRATA, BARK, BIRCH, LEAF, VINYL, RAIN, FALLS, LAVA, TILE, WALL, SCALES, WHITE } = K;
const INK = '#2a2029', CREAM = '#fff8dc', R0 = 2.5, WET = .06;
const cos = Math.cos, sin = Math.sin, hyp = Math.hypot;

// the ring, the ground inside it with its river cut in, and the river
function plot(k, accent, { cx, w, run = (x, z) => [z, (x - cx(z)) / w(z)], bank = .24, hill = () => 0, grass, sand, water, bed = '#3a5a58', level = null, second = CREAM }) {
  k.ring(R0 + .06, .37, Array.from({ length: 12 }, (_, i) => i % 2 ? second : accent), 4, 10); k.ring(R0 + .06 + .37, .042, [INK], 60, 5);
  k.lathe([[.001, -2.22], [.70, -2.10], [1.42, -1.68], [2.04, -1.02], [2.40, -.52], [2.62, -.20]], 24, [accent, accent, accent, second, accent, accent], SOFT, { sh: [.42, .48, .58, .72, .66, .8] });
  const c1 = new THREE.Color(), c2 = new THREE.Color(), out = [0, 0, 0], y0 = level || (() => WET);
  k.ground(R0, (x, z) => { const d = Math.abs(run(x, z)[1]), r = hyp(x, z) / R0, L = y0(z); return mix(L - .22, L + bank - WET + hill(x, z) * ease(1.1, 1.7, d), ease(.86, 1.2, d)) - .16 * ease(.88, 1, r); },
    (x, z, y) => { const d = Math.abs(run(x, z)[1]); if (d < 1) { c1.set(bed); return out.splice(0, 3, c1.r, c1.g, c1.b) && out; } c1.set(k.pick(grass)); c2.set(sand); c1.lerp(c2, 1 - ease(1.12, 1.5, d + k.rnd() * .16)); return out.splice(0, 3, c1.r, c1.g, c1.b) && out; });
  if (!cx) k.water(R0 - .02, WET, run, water, 13, 44); else if (!level) k.water(R0 - .02, WET, run, water); else { const at = k.n; k.water(R0 - .02, 0, run, water, 18, 40); for (let i = at; i < k.n; i++) { const x = k.p[i * 3], z = k.p[i * 3 + 2]; k.p[i * 3 + 1] = Math.abs(x - cx(z)) < w(z) * 1.2 ? level(z) : -.3; } }
}
// a roof with an edge to it: ridge along x
function gable(k, w, d, y0, y1, rise, over, wall, kind, roof, rk, trim) {
  k.box(-w / 2, y0, -d / 2, w / 2, y1, d / 2, wall, kind, .72, 't'); const X = w / 2 + over, ey = y1 - over * rise / (d / 2), Z = d / 2 + over, t = .05;
  for (const s of [-1, 1]) { k.tri([s * w / 2, y1, -d / 2], [s * w / 2, y1, d / 2], [s * w / 2, y1 + rise, 0], wall, kind); k.quad([-X, ey + t, s * Z], [X, ey + t, s * Z], [X, y1 + rise + t, 0], [-X, y1 + rise + t, 0], roof, rk); k.quad([-X, ey, s * Z], [X, ey, s * Z], [X, y1 + rise, 0], [-X, y1 + rise, 0], '#5a4636'); k.quad([-X, ey - .01, s * Z], [X, ey - .01, s * Z], [X, ey + t, s * Z], [-X, ey + t, s * Z], trim);
    for (const q of [-1, 1]) k.quad([s * X, ey - .02, q * Z], [s * X, y1 + rise - .02, 0], [s * X, y1 + rise + t + .01, 0], [s * X, ey + t + .01, q * Z], trim); }
}
const pane = (k, x0, y0, x1, y1, z, lit, trim, f = .035) => { k.box(x0 - f, y0 - f, z - .02, x1 + f, y1 + f, z + .02, trim); k.quad([x0, y0, z + .025], [x1, y0, z + .025], [x1, y1, z + .025], [x0, y1, z + .025], [k.rnd(), lit, 0], GLASS, [0, 0, 1, 1]); };
const chain = (B, axis = 1) => (x, y, z) => { const v = [x, y, z][axis]; let i = 0; while (i < B.length - 1 && v > B[i + 1][1]) i++; if (i >= B.length - 1) return [[B.at(-1)[0], 1]]; const f = ease(.45, 1, clamp((v - B[i][1]) / (B[i + 1][1] - B[i][1]), 0, 1)); return [[B[i][0], 1 - f], [B[i + 1][0], f]]; };

// ── 1. KALJA KELLUNTA ──────────────────────────────────────────────────────
function rallyCar(k) {              // x is forward
  const Y = '#fffaf0', T = '#12a39c', O = '#ff6a26';
  k.slab([[-.52, .17], [-.54, .36], [-.46, .44], [.14, .43], [.40, .36], [.53, .27], [.53, .15], [.45, .11], [-.45, .11]], -.24, .24, Y, GLOSS); k.slab([[-.40, .42], [-.29, .64], [.03, .64], [.21, .42]], -.205, .205, '#16303f', GLOSS); k.box(-.31, .625, -.20, .05, .665, .20, Y, GLOSS);
  for (const s of [-1, 1]) { k.pole([-.40, .43, s * .20], [-.29, .64, s * .195], .022, .022, Y, GLOSS, 5); k.pole([.21, .43, s * .2], [.04, .64, s * .195], .022, .022, Y, GLOSS, 5); k.pole([-.1, .43, s * .21], [-.12, .64, s * .2], .02, .02, Y, GLOSS, 5); const z = s * .246;
    k.quad([-.30, .13, z], [-.16, .13, z], [.02, .43, z], [-.12, .43, z], T, GLOSS); k.quad([-.12, .13, z], [-.05, .13, z], [.13, .43, z], [.06, .43, z], O, GLOSS); k.in(-.31, .30, z + s * .003, s > 0 ? 0 : PI, k => { k.lathe([[.105, 0], [.001, .001]], 14, '#ffffff', WHITE, {}); });
    for (const x of [-.32, .33]) { k.in(x, .13, s * .235, 0, k => { k.cyl(0, -.055, 0, .145, .145, .11, 14, '#1d1b20', SOFT, false); for (const q of [-.056, .056]) { k.disc(0, q, 0, .145, 14, '#26232a', SOFT); k.disc(0, q * 1.04, 0, .085, 10, Y, WHITE); k.disc(0, q * 1.08, 0, .03, 8, O, WHITE); } }, 1, PI / 2); k.box(x - .19, .02, s * .235 - .05, x - .175, .13, s * .235 + .05, O); }
    k.box(-.545, .28, s * .17 - .05, -.535, .35, s * .17 + .05, '#ff2a1c', GLOW); k.pole([-.44, .40, s * .15], [-.53, .66, s * .15], .038, .034, INK, SOFT, 6); k.in(-.55, .69, s * .30, 0, k => k.box(-.15, -.07, -.018, .15, .11, .018, O, GLOSS), 1, 0, .22); }
  k.in(-.55, .69, 0, 0, k => k.box(-.13, -.02, -.30, .13, .025, .30, T, GLOSS), 1, 0, .22); k.box(-.33, .655, -.19, .10, .672, .19, INK);
  for (const z of [-.17, -.06, .06, .17]) k.in(.525, .30, z, PI / 2, k => { k.egg(0, 0, 0, .055, .055, .03, '#fff0b0', GLOW, 8, 5); });  k.box(.28, .385, -.10, .40, .41, -.02, T, GLOSS); k.box(.28, .385, .02, .40, .41, .10, O, GLOSS);
}
// the two in it, up through the roof and always looking at you: one is driving, one is having the time of his life
function rallyCrew(k) {
  for (const [x, hat, up] of [[.11, '#12a39c', 0], [-.11, '#ff6a26', 1]]) k.in(x, 0, 0, 0, k => { const skin = up ? '#f0b48c' : '#d98f68';
    k.egg(0, .02, 0, .115, .13, .10, hat, SOFT, 9, 6); k.egg(0, .20, .0, .128, .125, .118, skin, SOFT, 12, 8); k.egg(0, .255, -.03, .150, .118, .138, hat, GLOSS, 12, 8); k.egg(0, .275, .085, .125, .022, .075, '#fffaf0', GLOSS, 9, 5);
    for (const s of [-1, 1]) eye(k, s * .052, .215, .105, .048, s * .15, [up ? 0 : s * -.3, up ? .1 : -.4]); k.egg(0, .125, .112, up ? .058 : .030, up ? .036 : .024, .018, '#5a1f24', SOFT, 8, 5); if (up) k.egg(0, .143, .122, .044, .010, .012, '#ffffff', WHITE, 6, 4); else k.sweep([[-.055, .165, .115], [0, .158, .130], [.055, .165, .115]], .016, 5, '#6a3a22');
    if (up) { k.sweep([[-.09, .04, .02], [-.21, .10, .05], [-.25, .30, .05]], [.046, .040, .036], 7, hat); k.egg(-.255, .35, .05, .055, .06, .05, '#fffaf0', SOFT, 8, 6); k.quad([-.36, .37, .05], [-.17, .40, .05], [-.19, .54, .03], [-.38, .51, .03], '#ffffff', WHITE); for (let i = 0; i < 3; i++) k.quad([-.345 - i * .003, .405 + i * .034, .058 - i * .004], [-.20 - i * .003, .428 + i * .034, .058 - i * .004], [-.20 - i * .003, .438 + i * .034, .058 - i * .004], [-.345 - i * .003, .415 + i * .034, .058 - i * .004], '#e0402a', WHITE); } });
}
// what everybody else is lying on
function lilo(k, x, y, z, s, a, b, skin, hat, ry) {
  k.in(x, y, z, ry, k => { for (let i = 0; i < 5; i++) k.egg((i - 2) * .20, .08, 0, .125, .10, .92, i % 2 ? b : a, VINYL, 8, 8); k.egg(0, .20, .74, .40, .13, .20, b, VINYL, 10, 6);
    k.egg(0, .26, .10, .26, .19, .42, skin, SOFT, 10, 7); k.egg(0, .24, -.26, .25, .16, .22, a, SOFT, 9, 6); for (const q of [-1, 1]) { k.sweep([[q * .12, .22, -.36], [q * .15, .24, -.72]], [.10, .07], 6, skin); k.egg(q * .15, .29, -.80, .07, .12, .06, skin, SOFT, 6, 5); }
    k.egg(0, .44, .66, .24, .24, .22, skin, SOFT, 11, 8); k.lathe([[.40, 0], [.25, .04], [.22, .20], [.001, .22]], 11, hat, SOFT, { y: .57, z: .70 }); for (const q of [-1, 1]) k.egg(q * .095, .50, .47, .085, .07, .05, INK, GLOSS, 7, 5);
    k.sweep([[.26, .30, .30], [.46, .42, .30], [.50, .62, .28]], [.08, .07, .075], 6, skin); tin(k, .50, .70, .28, 1.5, '#b28dff'); }, s);
}
function tin(k, x, y, z, s, c) { k.in(x, y, z, 0, k => { k.lathe([[.001, 0], [.062, 0], [.07, .02], [.07, .20], [.058, .225], [.001, .225]], 9, ['#dfe3e4', '#dfe3e4', c, c, '#eef0f0', '#eef0f0'], GLOSS); k.lathe([[.0725, .08], [.0725, .13]], 9, '#fffdf4', GLOSS); }, s); }
function raft(k, x, y, z, s, ry) {
  k.in(x, y, z, ry, k => { k.ring(.80, .20, ['#ffd23f', '#ffd23f', '#ff5a4d', '#ffd23f', '#ffd23f', '#ffd23f', '#ff5a4d', '#ffd23f'], 4, 8, .06); k.disc(0, .04, 0, .72, 14, '#c79a34');
    k.box(-.26, .06, -.10, .26, .38, .24, '#e0402a', GLOSS); k.box(-.29, .37, -.13, .29, .47, .27, '#ffffff', GLOSS); k.box(-.08, .47, .02, .08, .50, .12, '#c9d2d6'); for (const [i, c] of [[-.16, '#ffd23f'], [.17, '#5fe08a']]) tin(k, i, .47, .05, 1.1, c);
    floater(k, -.52, .10, .10, .62, '#35b6ff', '#de8f7a', '#ffd23f', .5, 1, '#5fe08a'); floater(k, .54, .10, .02, .62, '#ff8ec4', '#8a5136', '#fff2d6', -.4, 1, '#ff8a1f'); }, s);
}
// a word in slabs of paint: enough of an alphabet for two signs
const ABC = { S: [[1, 1.4, 0, 1.4], [0, 1.4, 0, .7], [0, .7, 1, .7], [1, .7, 1, 0], [1, 0, 0, 0]], A: [[0, 0, .5, 1.4], [.5, 1.4, 1, 0], [.22, .48, .78, .48]], U: [[0, 1.4, 0, 0], [0, 0, 1, 0], [1, 0, 1, 1.4]], N: [[0, 0, 0, 1.4], [0, 1.4, 1, 0], [1, 0, 1, 1.4]], L: [[0, 1.4, 0, 0], [0, 0, 1, 0]], O: [[0, 0, 0, 1.4], [0, 1.4, 1, 1.4], [1, 1.4, 1, 0], [1, 0, 0, 0]] };
function word(k, s, x, y, z, h, c) { const u = h / 1.4, w = .19 * u * 1.4, step = 1.62 * u; [...s].forEach((l, i) => { const X = x + (i - (s.length - 1) / 2) * step - u / 2; for (const [a, b, d, e] of ABC[l]) { const L = Math.hypot(d - a, e - b), p = (d - a) / L * w * .5, q = (e - b) / L * w * .5, A = [X + a * u - p, y + b * u - q], B = [X + d * u + p, y + e * u + q]; k.quad([A[0] + q, A[1] - p, z], [B[0] + q, B[1] - p, z], [B[0] - q, B[1] + p, z], [A[0] - q, A[1] + p, z], c, WHITE); } }); }
// one of the birds: a ball in a woolly hat that has had enough
function bird(k, x, y, z, s, ry, C, D, hat, band, fly = 0) {
  k.in(x, y, z, ry, k => { k.egg(0, .30, 0, .31, .29, .30, C, SOFT, 13, 9); k.egg(0, .235, .055, .265, .22, .265, '#fff6e2', SOFT, 12, 7); for (let i = 0; i < 4; i++) k.egg((i % 2 ? .10 : -.07) + (i > 1 ? .03 : 0), .20 - (i > 1 ? .07 : 0), .30 - (i > 1 ? .02 : 0), .022, .030, .012, D, SOFT, 5, 4);
    k.lathe([[.275, 0], [.29, .03], [.285, .085], [.262, .10], [.235, .19], [.15, .26], [.001, .285]], 13, [band, band, band, hat, hat, hat, hat], SOFT, { y: .43 }); k.lathe([[.268, .115], [.250, .165]], 13, band, SOFT, { y: .437 }); k.egg(0, .745, 0, .075, .07, .075, band, SOFT, 8, 6);
    for (const q of [-1, 1]) { eye(k, q * .115, .355, .245, .088, q * .22, [q * -.35, -.15]); k.sweep([[q * .015, .375, .345], [q * .11, .425, .345], [q * .215, .470, .275]], [.040, .046, .030], 6, INK); if (fly) k.sweep([[q * .26, .32, 0], [q * .50, .46, -.06], [q * .66, .50, -.18]], [.11, .12, .03], 7, D, SOFT, true, [1, .35]); else k.egg(q * .30, .27, -.02, .06, .165, .15, D, SOFT, 8, 6); if (fly) k.pole([q * .10, .08, -.16], [q * .12, .02, -.42], .018, .016, '#d9862a', SOFT, 4); else { k.pole([q * .10, .08, .02], [q * .11, -.16, .03], .019, .017, '#d9862a', SOFT, 4, false); k.egg(q * .11, -.165, .07, .055, .018, .075, '#d9862a', SOFT, 6, 4); } }
    k.sweep([[0, .315, .27], [0, .300, .40], [0, .255, .52]], [.100, .072, .006], 8, '#ffb01f', SOFT, true, [1.15, 1]); k.sweep([[0, .245, .27], [0, .235, .40]], [.060, .010], 6, '#e08a14', SOFT, true, [1.2, .7]); k.sweep([[0, .30, -.24], [0, .36, -.44], [0, .40, -.52]], [.10, .08, .05], 6, D, SOFT, true, [1.3, .4]); }, s);
}
// one of the bank's own: a barrel of a man, all fists and moustache
function banker(k, x, y, z, s, ry, o) {
  const { skin = '#eda27c', hair, kilt = '#fff6e2', trim = '#2a62c8', hat, arms } = o;
  k.in(x, y, z, ry, k => { for (const q of [-1, 1]) k.egg(q * .115, .05, .05, .095, .065, .125, o.boots || '#6a3a26', SOFT, 8, 5);
    k.lathe([[.315, 0], [.30, .055], [.292, .06], [.285, .10], [.278, .105], [.25, .22]], 12, [trim, trim, kilt, kilt, kilt, kilt], SOFT, { y: .08 }); k.egg(0, .42, 0, .285, .25, .235, skin, SOFT, 12, 8); k.lathe([[.272, 0], [.275, .055]], 12, '#6a3a26', SOFT, { y: .285 }); k.box(-.065, .27, .255, .065, .36, .29, '#ffcf33', GLOSS);
    k.egg(0, .68, .03, .225, .205, .20, skin, SOFT, 12, 8); k.egg(0, .655, .245, .072, .062, .062, '#e0503a', SOFT, 8, 6);
    for (const q of [-1, 1]) { eye(k, q * .088, .735, .185, .066, q * .18, [q * -.3, -.1]); k.sweep([[q * .015, .765, .262], [q * .095, .805, .255], [q * .185, .860, .185]], [.036, .042, .026], 6, hair);
      k.sweep([[q * .012, .600, .262], [q * .13, .565, .262], [q * .265, .600, .195], [q * .325, .735, .13]], [.050, .074, .056, .008], 7, hair); k.egg(q * .22, .68, -.02, .05, .07, .05, skin, SOFT, 6, 5);
      const [e, h] = arms(q); k.egg(q * .285, .52, .0, .105, .10, .10, skin, SOFT, 8, 6); k.sweep([[q * .28, .52, 0], e, h], [.082, .085, .070], 7, skin); k.egg(...h, .100, .092, .092, skin, SOFT, 8, 6); k.sweep([[mix(e[0], h[0], .62), mix(e[1], h[1], .62), mix(e[2], h[2], .62)], [mix(e[0], h[0], .82), mix(e[1], h[1], .82), mix(e[2], h[2], .82)]], .094, 7, '#6a3a26'); }
    k.egg(0, .512, .205, .098, .052, .06, '#5a1420', SOFT, 9, 6); k.box(-.05, .535, .25, .05, .562, .268, '#fffaf0', WHITE);
    if (o.beard) for (const q of [-1, 0, 1]) for (let i = 0; i < 3 - Math.abs(q); i++) k.egg(q * .085, .425 - i * .085, .235 - i * .004, .055, .052, .048, hair, SOFT, 7, 5);
    hat(k); }, s);
}
function kalja(add, puff) {
  const Zr = .06, k = new Kit(11), cx = z => .30 * sin(z * .9 - .4), w = z => .74 + .05 * Math.min(0, z) + .56 * ease(.45, 1.5, z);
  plot(k, '#1f6fd0', { cx, w, hill: (x, z) => .12 * sin(x * 2.1) + .10 * ease(.4, -2, z), grass: ['#7fb83c', '#8fc444', '#74ad38'], sand: '#cbb27a', water: '#1f8f98' });
  // the red cottage, up behind
  k.in(-1.66, .25, -1.16, -1.92, k => { gable(k, 1.30, .86, -.1, .72, .46, .13, '#e0402a', WALL, '#4a4350', PLANK, '#fffaf0'); for (const x of [-.65, .65]) for (const z of [-.43, .43]) k.box(x - .045, -.1, z - .045, x + .045, .73, z + .045, '#fffaf0'); pane(k, -.52, .22, -.24, .54, .44, .9, '#fffaf0'); pane(k, .24, .22, .52, .54, .44, .9, '#fffaf0'); k.box(-.13, -.05, .42, .13, .55, .455, '#f1e4c4', WALL); k.box(-.2, -.1, .44, .2, .0, .62, '#b99c74', PLANK);
    k.in(.65, 0, 0, PI / 2, k => { pane(k, -.15, .22, .15, .54, 0, .9, '#fffaf0'); pane(k, -.10, .84, .10, 1.0, 0, .9, '#fffaf0', .03); }); k.box(.22, .95, -.24, .42, 1.42, -.06, '#a4523a', BLOCKS); k.box(.19, 1.40, -.27, .45, 1.47, -.03, '#e9dcc8'); }, 1.04);
  for (const [x, z, h] of [[-.70, -2.10, 2.5], [-1.22, -2.08, 2.8], [-2.28, -.55, 1.7], [.92, -2.12, 2.9], [1.52, -1.92, 2.5], [2.18, -1.02, 2.1], [-.02, -2.32, 1.9], [2.36, -.42, 1.5]]) spruce(k, x, z, h, .22);
  for (const [x, z, h] of [[-2.30, .12, 1.35], [-1.95, 1.22, 1.0], [2.12, 1.02, .85], [.55, -2.28, 1.9]]) birch(k, x, z, h, .2);
  for (const [x, z] of [[-1.42, 1.62], [-1.62, .86], [1.86, 1.42], [1.30, .72], [-1.05, -.55]]) reeds(k, x, z, .42, 8, .08);
  for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 1.35 + (i % 7) * .15, x = cos(a) * r, z = sin(a) * r; if (Math.abs(x - cx(z)) > w(z) * 1.35 && hyp(x + 1.66, z + 1.16) > .9 && Math.abs(z - Zr) > .52 && !(x > .5 && z < -.4)) { k.pole([x, .15, z], [x, .36, z], .012, .012, '#4d8a35', LEAF, 3, false); k.egg(x, .42, z, .035, .10, .035, i % 3 ? '#8a5fe0' : '#ff7ab8', SOFT, 5, 4); } }
  // the two ramps, and the road that has no bridge in it
  for (const s of [-1, 1]) k.in(cx(Zr) + s * 1.40, .16, Zr, s > 0 ? PI : 0, k => { k.slab([[-.62, 0], [.50, .42], [.56, .42], [.56, -.2], [-.62, -.2]], -.42, .42, '#c08a52', PLANK); for (const z of [-.43, .43]) k.quad([-.62, .01, z - .035], [-.62, .01, z + .035], [.56, .45, z + .035], [.56, .45, z - .035], '#ffd21f', WHITE); });
  // the sauna, on barrels, under way
  k.in(-.50, .02, 1.10, .20, k => { k.move(0, 0, 0, 0, 0, 0, 1.06); for (const z of [-.36, 0, .36]) k.in(0, .06, z, 0, k => { k.cyl(0, -.70, 0, .12, .12, 1.40, 9, z ? '#ff8a1f' : '#2a7fe0', GLOSS); }, 1, 0, PI / 2); k.box(-.78, .15, -.46, .78, .22, .52, '#d2a468', PLANK);
    k.in(-.14, .22, -.08, 0, k => { gable(k, .98, .62, 0, .46, .24, .10, '#b87440', LOG, '#2c4a7e', PLANK, '#fffaf0'); for (const x of [-.27, .10]) { pane(k, x - .10, .13, x + .10, .35, .315, 1.3, '#fffaf0', .032); } k.box(.29, .02, .31, .45, .38, .33, '#2f8f6a', WALL); k.in(.49, 0, 0, PI / 2, k => pane(k, -.10, .15, .10, .34, 0, 1.3, '#fffaf0', .03)); k.cyl(-.26, .56, -.10, .055, .055, .36, 8, '#4a4a52', SOFT); k.cyl(-.26, .91, -.10, .085, .085, .035, 8, '#2f2f36', SOFT);
      k.in(-.02, .60, .37, 0, k => { k.box(-.44, -.135, -.02, .44, .135, .02, '#b03426'); k.box(-.415, -.11, .0, .415, .11, .028, '#fff3d6', WHITE); word(k, 'SAUNA', 0, -.068, .032, .136, '#9a2a20'); }, 1, -.12); });
    k.in(-.70, .2, .40, 2.7, k => { k.pole([0, 0, 0], [0, .98, 0], .016, .016, '#f4efe4', SOFT, 5); k.quad([0, .66, 0], [.46, .63, .06], [.46, .91, .06], [0, .95, 0], '#ffffff', WHITE); for (const z of [.008, -.008]) { k.quad([.14, .655, z + .02], [.23, .65, z + .03], [.23, .935, z + .03], [.14, .94, z + .02], '#1650b0', WHITE); k.quad([0, .765, z], [.46, .74, z + .06], [.46, .81, z + .06], [0, .84, z], '#1650b0', WHITE); } });
    k.in(-.52, .44, .30, 0, k => k.ring(.075, .032, ['#ff5a4d', '#fffaf0', '#ff5a4d', '#fffaf0'], 3, 6), 1, PI / 2);
    // he has been in, he is out, and he is going back in
    k.in(.58, .22, .24, .3, k => { k.egg(0, .16, 0, .17, .19, .15, '#f08f78', SOFT, 9, 7); k.lathe([[.175, 0], [.165, .10]], 9, '#fffaf0', SOFT, { y: .02 }); k.egg(0, .44, 0, .16, .16, .145, '#f08f78', SOFT, 10, 7); k.lathe([[.235, 0], [.14, .03], [.001, .29]], 10, '#fff6e2', SOFT, { y: .52 }); eye(k, -.06, .45, .13, .05); eye(k, .06, .45, .13, .05); k.egg(0, .39, .15, .05, .03, .02, '#6a2024', SOFT, 6, 4); for (const q of [-1, 1]) { k.sweep([[q * .13, .22, 0], [q * .28, .34, .04], [q * .30, .54, .02]], [.055, .05, .058], 6, '#f08f78'); } tin(k, .31, .58, .02, 1.15, '#ffd23f'); }); k.pop(); });
  puff(-.92, 1.20, .98, { n: 9, v: [-.62, .40, .10], life: 1.9, r: [.09, .30], a: .85, c: '#ffffff', e: .5 }); puff(-1.98, 1.72, -1.32, { n: 6, v: [-.20, .50, -.10], life: 3.0, r: [.07, .26], a: .5, c: '#f3ece6' });
  // earth off the lip as it goes, smoke off the tyres as it lands, once each way
  for (const [x, up, down, s] of [[-.86, .32, 3.90, -1], [1.06, 2.92, 1.30, 1]]) { puff(x, .62, Zr + .02, { n: 7, v: [s * .55, .62, .20], life: .8, r: [.07, .26], a: .95, c: '#c9a070', spread: [.12, .04, .28], T: 5.2, t0: up, dur: .22 }); puff(x + s * .25, .52, Zr + .02, { n: 9, v: [s * -.10, .55, .30], life: 1.0, r: [.10, .36], a: .92, c: '#fbf3e6', e: .2, spread: [.30, .04, .34], T: 5.2, t0: down, dur: .20 }); }
  // the float: whatever you own that holds air, and something cold
  floater(k, .62, .03, .98, .27, '#5fe08a', '#8a5136', '#ffd23f', -.2, 1, '#ff5fa2'); floater(k, -.62, .03, 1.92, .25, '#b28dff', '#c98660', '#fff2d6', .2, 1, '#5fe08a'); floater(k, .70, .03, 1.78, .27, '#ff5fa2', '#f0b48c', '#35b6ff', -.15, 1, '#ffd23f'); floater(k, cx(-1.5), .03, -1.45, .25, '#ffd23f', '#e39a72', '#d8362a', .3, 1, '#35b6ff');
  raft(k, 1.22, .04, 1.30, .36, -.5); lilo(k, .02, .04, 1.92, .25, '#ff8a1f', '#fff8dc', '#e39a72', '#fff2d6', 2.1);
  // the far bank belongs to the sauna. A stone terrace, a log sauna with the steam up, a woodpile and the midsummer pole
  const Fy = .66; k.in(1.36, 0, -1.00, -.22, k => { k.box(-.86, .05, -.52, .86, Fy - .06, .50, '#a9a3b4', BLOCKS, .75); k.box(-.90, Fy - .08, -.56, .90, Fy, .54, '#5fae34', LEAF); for (let i = 0; i < 6; i++) { const x = -.75 + i * .30; k.rock(x, .34, .50, .155, .17, .07, i % 2 ? '#c4bdd0' : '#aaa4b8', FLAT, 1, .08); }
    k.in(.22, Fy - .02, -.10, 0, k => { gable(k, .98, .70, 0, .56, .34, .12, '#a86a3c', LOG, '#4a4350', PLANK, '#fffaf0'); for (const x of [-.30, .12]) { pane(k, x - .11, .16, x + .11, .42, .355, 1.3, '#fffaf0', .032); } k.box(.29, .0, .345, .45, .44, .37, '#e0402a', WALL); k.box(-.34, .60, -.22, -.16, 1.18, -.04, '#a4523a', BLOCKS); }, 1.05);
    for (let r = 0; r < 4; r++) for (let i = 0; i < 5 - r; i++) k.in(-.70 + i * .115 + r * .057, Fy + .06 + r * .10, .16, 0, k => { k.cyl(0, -.16, 0, .058, .058, .32, 7, (i + r) % 2 ? '#f1e7d6' : '#e2d2b8', BARK, false); k.disc(0, .161, 0, .056, 7, '#ffdca4', FLAT); }, 1, 0, 0);
    k.pole([-.46, Fy, -.24], [-.46, 2.05, -.24], .034, .026, '#fffaf0', SOFT, 6); for (const [y, l] of [[1.05, .34], [1.40, .26], [1.72, .18]]) { k.pole([-.46 - l, y, -.24], [-.46 + l, y, -.24], .024, .024, '#fffaf0', SOFT, 5); for (const q of [-1, 1]) { k.egg(-.46 + q * l, y - .09, -.24, .085, .10, .085, '#4c9a3a', LEAF, 8, 6); k.egg(-.46 + q * l, y - .09, -.15, .03, .03, .03, '#ffd23f', SOFT, 5, 4); } } k.egg(-.46, 2.09, -.24, .07, .07, .07, '#e0402a', GLOSS, 8, 6); });
  const still = add(k), c = new Kit(3); rallyCar(c); const car = add(c, 1), cc = new Kit(4); rallyCrew(cc); const crew = add(cc, 1); car.add(crew); crew.position.set(-.115, .66, 0); crew.scale.setScalar(1.12);
  puff(1.32, 1.92, -1.15, { n: 9, v: [-.35, .55, .10], life: 2.4, r: [.09, .32], a: .8, c: '#ffffff', e: .4 });
  const X0 = cx(Zr), L = 1.86, r = .30;       // there and back: jump, turn, jump. A bird goes over while the car is turning round
  return { still, move: [car], tick(h) {
    const T = 5.2, u = (h / T + .02) % 1, half = u < .5 ? 0 : 1, f = (u * 2) % 1, s = half ? -1 : 1, jump = .74; let x, y, z, yaw, pitch = 0, roll = 0;
    if (f < jump) { const q = f / jump, fly = clamp((q - .24) / .52, 0, 1); x = mix(-L, L, q); z = Zr; const ramp = q < .24 ? ease(.07, .24, q) * .43 : q > .76 ? ease(.93, .76, q) * .43 : .43; y = .17 + ramp + 4 * fly * (1 - fly) * 1.12; pitch = q < .24 ? .40 * ease(.05, .14, q) : q > .76 ? -.38 * ease(.95, .84, q) : mix(.52, -.46, fly); roll = sin(fly * PI) * .22; yaw = 0; }
    else { const q = (f - jump) / (1 - jump), a = q * PI, k = ease(0, 1, q); x = L + sin(a) * r * .55; y = .17; z = Zr; yaw = -k * PI; roll = -.28 * sin(a); }
    car.scale.setScalar(1.28); car.position.set(X0 + s * x, y + .02, z + (f >= jump ? sin((f - jump) / (1 - jump) * PI) * .28 * s : 0)); car.rotation.set(roll, yaw + (half ? PI : 0), pitch, 'YZX'); crew.rotation.set(0, -(yaw + (half ? PI : 0)) + .18 * sin(h * 2.1), 0); crew.position.y = .66 + .05 * Math.max(0, sin(h * 4.8));
  } };
}

// ── 2. DINOSAUR VALLEY ─────────────────────────────────────────────────────
function dinos(add, puff) {
  const k = new Kit(23), cx = z => .95 - .12 * z, w = z => 1.02 + .28 * ease(-1.6, 1.2, z);
  plot(k, '#ff5a3c', { cx, w, bank: .26, hill: (x, z) => .18 * ease(.2, -1.4, x) + .1 * sin(z * 2.3 + x), grass: ['#5c9a34', '#4c8a30', '#6faa3a'], sand: '#b98a4a', water: '#17a08c', bed: '#5a5a3a' });
  // the mountain: folded sides, a broken lip, and what is inside running out
  k.in(-1.0, .12, -1.12, 0, k => { const n = 15, at = k.n, lv = [[1.42, 0, '#5a4a34'], [1.16, .55, '#6a4a3c'], [.84, 1.35, '#5c3d40'], [.60, 2.05, '#4a3038'], [.45, 2.62, '#3a242e'], [.33, 2.52, '#ff7a20'], [.05, 2.25, '#ffd040']]; const wb = Array.from({ length: n }, (_, i) => 1 + (i % 2 ? .12 : -.10) + (k.rnd() - .5) * .10);
    lv.forEach(([r, y, c], j) => { k.col(c); for (let i = 0; i <= n; i++) { const a = i / n * TAU, q = r * (j < 5 ? mix(1, wb[i % n], 1 - j * .12) : 1), Y = y + (j === 4 ? (i * 7 % 5 - 2) * .055 : 0); k.v(sin(a) * q, Y, cos(a) * q, 0, 1, 0, j > 4 ? LAVA : FLAT, a, y); } }); for (let j = 0; j < lv.length - 1; j++) for (let i = 0; i < n; i++) { const a = at + j * (n + 1) + i, b = a + n + 1; if (j === 4) continue; k.i.push(a, a + 1, b + 1, a, b + 1, b); } k.lathe([[.40, 2.52], [.02, 2.40]], 12, '#ff8a2a', LAVA);
    for (const [a, l, wd] of [[.62, .0, .055], [-.42, .34, .04], [1.35, .22, .05]]) { let p = null; for (let j = 0; j <= 9; j++) { const f = j / 9, y = mix(2.62, mix(0, 1.0, l), f), r = (y > 2.05 ? mix(.60, .45, (y - 2.05) / .57) : y > 1.35 ? mix(.84, .60, (y - 1.35) / .7) : y > .55 ? mix(1.16, .84, (y - .55) / .8) : mix(1.42, 1.16, y / .55)) * 1.07 + .035, b = a + (j % 2 ? .10 : -.08) * (.4 + f) + f * .15, W = wd * (1 + f * 1.1), q = [[sin(b - W / r / 1.4) * r, y, cos(b - W / r / 1.4) * r], [sin(b + W / r / 1.4) * r, y, cos(b + W / r / 1.4) * r]]; if (p) k.quad(p[0], p[1], q[1], q[0], '#ff6a1a', LAVA, [f * 2, 0, f * 2 + .25, .4]); p = q; } } });
  puff(-1.0, 2.85, -1.12, { n: 14, v: [.42, .95, -.05], life: 4.2, r: [.22, .82], a: .92, c: '#6a4a5c', e: 0 }); puff(-1.0, 2.72, -1.12, { n: 4, v: [.1, .5, 0], life: 1.6, r: [.22, .42], a: .9, c: '#ff7a30', e: 1.4 });
  for (const [x, z, h, l, r] of [[-1.95, .15, 1.7, .22, 2.8], [.10, -2.05, 1.9, .2, .5], [-.25, -.45, 1.15, .25, 4.6], [2.15, -.95, 1.6, -.2, .2]]) palm(k, x, z, h, l, .2, r);
  for (const [x, z, s] of [[-1.6, .95, .62], [-1.05, .55, .55], [-1.9, -.55, .6], [-.75, 1.55, .72], [-1.35, 1.75, .6], [-.35, .75, .42], [-.15, 2.1, .5], [2.05, .9, .6], [2.2, .1, .5], [.35, -1.72, .55], [1.35, -1.95, .6], [-.55, .15, .4]]) fern(k, x, z, s, .22);
  for (const [x, z, s] of [[.05, 1.35, .2], [1.95, 1.45, .26], [.42, -1.25, .22], [-.05, -.1, .16], [2.2, -.45, .24]]) k.rock(x, .16, z, s, s * .75, s, '#8a7a68', FLAT, 1);
  for (const [x, z, s] of [[.55, 1.85, .3], [2.0, .55, .34], [.12, .9, .3]]) reeds(k, x, z, s * 1.6, 8, .06, ['#7fae3a', '#94c04a', '#5f9032']);
  k.in(-.98, .30, 1.18, 0, k => { k.ring(.24, .07, ['#8a6236', '#a47a48', '#7a5430', '#a47a48', '#8a6236', '#b08a54'], 3, 6); for (const [x, z, a] of [[-.08, .03, .3], [.09, .06, -.3], [.01, -.09, .1]]) k.in(x, .06, z, 0, k => { k.egg(0, .05, 0, .085, .115, .085, '#fff3da', SCALES, 8, 6); }, 1, 0, a); });
  floater(k, .72, .03, 1.75, .25, '#35b6ff', '#a56042', '#ffd23f', .3);
  const still = add(k);
  // the long one. x is forward
  const d = new Kit(5), C = '#38a3dc', B = '#ffeab8', D = '#ff7a4a', bones = [[-1, 0, .95, 0], [0, .40, 1.08, 0], [1, .66, 1.42, 0], [2, .80, 1.95, 0], [3, .95, 2.42, 0], [0, -.50, .95, 0], [5, -.95, .78, 0], [0, .30, .8, .20], [0, .30, .8, -.20], [0, -.30, .8, .20], [0, -.30, .8, -.20]];
  d.bone = 0; d.egg(0, .95, 0, .64, .42, .40, C, SCALES, 18, 11); d.egg(.02, .85, 0, .60, .36, .37, B, SOFT, 16, 9); d.egg(.36, 1.0, 0, .34, .32, .30, C, SCALES, 12, 8);
  d.bone = chain([[1, 1.0], [2, 1.42], [3, 1.95], [4, 2.42]]); d.sweep([[.28, .92, 0], [.46, 1.10, 0], [.61, 1.36, 0], [.71, 1.65, 0], [.79, 1.95, 0], [.87, 2.22, 0], [.98, 2.42, 0]], [.30, .25, .195, .165, .15, .145, .14], 11, C, SCALES, false); d.sweep([[.44, .92, 0], [.58, 1.08, 0], [.71, 1.35, 0], [.80, 1.65, 0], [.87, 1.95, 0], [.95, 2.2, 0]], [.2, .17, .13, .11, .10, .09], 8, B, SOFT, false);
  d.bone = 4; d.egg(1.06, 2.50, 0, .24, .19, .185, C, SCALES, 13, 9); d.egg(1.30, 2.45, 0, .22, .135, .165, C, SOFT, 12, 8); d.egg(1.28, 2.385, 0, .20, .10, .145, B, SOFT, 11, 7); for (const s of [-1, 1]) { eye(d, 1.13, 2.66, s * .125, .10, s * 1.05, [.5, -.1]); d.egg(1.47, 2.52, s * .06, .022, .022, .02, INK, SOFT, 5, 4); d.egg(1.02, 2.70, s * .09, .05, .09, .05, D, SOFT, 6, 5); d.sweep([[1.24, 2.40, s * .155], [1.36, 2.385, s * .15], [1.47, 2.42, s * .09]], .012, 4, INK); }
  for (let i = 0; i < 5; i++) { const s = i % 2 ? 1 : -1; d.sweep([[1.34 + i * .02, 2.40, s * .13], [1.36 + i * .02, 2.28, s * .19], [1.35, 2.16 - i * .02, s * .2]], [.02, .03, .008], 4, i % 2 ? '#58b344' : '#3f9a3a', LEAF); }
  d.bone = (x) => { const f = ease(-.45, -.62, x), g = ease(-.88, -1.12, x); return [[0, 1 - f], [5, f * (1 - g)], [6, f * g]]; }; d.sweep([[-.34, .98, 0], [-.62, .94, 0], [-.90, .80, 0], [-1.20, .62, 0], [-1.48, .54, 0], [-1.72, .60, 0]], [.31, .23, .16, .10, .06, .02], 10, C, SCALES);
  for (let i = 0; i < 7; i++) { const x = .34 - i * .16; d.bone = 0; d.egg(x, 1.36 - Math.abs(x) * .16 - x * x * .22, 0, .07, .06, .05, D, SOFT, 6, 4); }
  [[.30, .20], [.30, -.20], [-.30, .20], [-.30, -.20]].forEach(([x, z], i) => { d.bone = 7 + i; d.sweep([[x, .95, z], [x, .55, z * 1.12], [x, .10, z * 1.15], [x, -.16, z * 1.15]], [.18, .155, .135, .165], 9, C, SCALES); for (let j = -1; j < 2; j++) d.egg(x + .14, -.12, z * 1.15 + j * .075, .045, .05, .036, CREAM, SOFT, 5, 4); });
  const long = add(d, 1, bones);
  // the one overhead
  const f = new Kit(6), P = '#7a5cf0', Q = '#ff8ec4', fb = [[-1, 0, 0, 0], [0, 0, .03, .10], [1, -.02, .03, .62], [0, 0, .03, -.10], [3, -.02, .03, -.62], [0, .24, .06, 0]];
  f.bone = 0; f.egg(0, 0, 0, .28, .12, .12, P, SOFT, 10, 7); f.egg(.02, -.04, 0, .24, .09, .10, Q, SOFT, 9, 6); f.tri([-.22, .02, -.05], [-.22, .02, .05], [-.52, .04, 0], P); for (const s of [-1, 1]) f.sweep([[-.2, -.05, s * .06], [-.42, -.10, s * .08], [-.50, -.09, s * .08]], [.03, .02, .03], 5, P);
  f.bone = 5; f.sweep([[.18, .02, 0], [.34, .10, 0]], [.09, .08], 8, P, SOFT, false); f.egg(.38, .13, 0, .13, .10, .09, P, SOFT, 9, 6); f.sweep([[.44, .11, 0], [.62, .08, 0], [.84, .03, 0]], [.06, .045, .008], 7, '#ffd23f'); f.sweep([[.34, .19, 0], [.18, .30, 0], [.02, .34, 0]], [.055, .05, .012], 6, '#ff5a3c', SOFT, true, [.5, 1.2]); for (const s of [-1, 1]) eye(f, .43, .18, s * .07, .055, s * 1.0, [.4, 0]);
  for (const s of [1, -1]) { const A = s > 0 ? 1 : 3; f.bone = A; f.sweep([[.10, .04, s * .08], [.18, .06, s * .62]], [.04, .032], 6, P); f.quad([.12, .03, s * .08], [.18, .05, s * .62], [-.22, .03, s * .62], [-.20, .0, s * .08], Q); f.bone = A + 1; f.sweep([[.18, .06, s * .62], [.10, .06, s * 1.0], [-.22, .04, s * 1.42]], [.032, .025, .006], 6, P); f.quad([.18, .05, s * .62], [.10, .05, s * 1.0], [-.24, .04, s * 1.0], [-.22, .03, s * .62], Q); f.tri([.10, .05, s * 1.0], [-.22, .04, s * 1.42], [-.24, .04, s * 1.0], Q); }
  const fly = add(f, 1, fb);
  return { still, move: [long, fly], tick(h) {
    const B = long.B, st = h * 2.0, sway = h * .9, s = .5 - .5 * cos(h * .42), x = mix(1.45, .62, s), dirn = sin(h * .42);
    long.position.set(x, -.08 + .025 * Math.abs(sin(st)), mix(-.28, .42, s)); long.rotation.set(.025 * sin(st), PI + .52 + .16 * sin(h * .42 + .6), 0); long.scale.setScalar(1.06);
    for (let i = 0; i < 4; i++) { const p = st + [0, PI, PI, 0][i] + (i > 1 ? .5 : 0); B[7 + i].rotation.z = .30 * sin(p); }
    B[1].rotation.set(.10 * sin(sway), 0, .10 * sin(h * 1.1) - .04); B[2].rotation.set(.14 * sin(sway - .5), 0, .10 * sin(h * 1.1 - .7)); B[3].rotation.set(.16 * sin(sway - 1), .15 * sin(sway - 1), .10 * sin(h * 1.1 - 1.3)); B[4].rotation.set(-.2 * sin(sway - 1.2), .5 * sin(h * .7 - .4) + .35, -.10 + .14 * sin(h * 1.7));
    B[5].rotation.set(0, .30 * sin(h * 1.3), .06 * sin(h * 1.7)); B[6].rotation.set(0, .45 * sin(h * 1.3 - .8), .1 * sin(h * 1.7 - 1));
    const a = h * .95 + 2.2, W = fly.B, gl = ease(-.2, .6, sin(h * .8)), fl = sin(h * 7.5) * mix(1, .18, gl), R = 1.55; fly.position.set(-.35 + cos(a) * R, 2.95 + .28 * sin(a * 2 + .5), -.35 + sin(a) * R * .95); fly.rotation.set(0, -a - PI / 2, 0); fly.rotateX(.42); fly.scale.setScalar(.92);
    W[1].rotation.x = -.62 * fl - .12; W[2].rotation.x = -.50 * sin(h * 7.5 - .9) * mix(1, .2, gl) + .1; W[3].rotation.x = .62 * fl + .12; W[4].rotation.x = .50 * sin(h * 7.5 - .9) * mix(1, .2, gl) - .1; W[5].rotation.z = -.08 * fl;
  } };
}

// ── 3. THE NILE ────────────────────────────────────────────────────────────
function pyramid(k, x, z, s, h, ry, c = '#efb95c') {
  k.in(x, .14, z, ry, k => { const n = 11; for (const cap of [0, 1]) for (let i = 0; i < 4; i++) k.in(0, 0, 0, i * PI / 2, k => { const y0 = cap ? h * .80 : 0, y1 = cap ? h : h * .80, q = y => s * (1 - y / h), o = cap ? .035 : 0; const a = q(y0) + o, b = q(y1) + o * .2; k.quad([-a, y0 - o * .6, a], [a, y0 - o * .6, a], [b, y1 + o, b], [-b, y1 + o, b], cap ? '#fff0c2' : c, cap ? GLOSS : BLOCKS, [-a, y0 * 1.2, a, y1 * 1.2]); }); });
}
function nile(add) {
  const k = new Kit(31), cx = z => -1.18 + .30 * sin(z * 1.25 + .3), w = z => .50 + .10 * ease(0, 2, z);
  plot(k, '#ffb21f', { cx, w, bank: .20, hill: (x, z) => .10 * sin(x * 2.2 + z * 1.4) + .06, grass: ['#f2c76e', '#eebf62', '#f6d07c'], sand: '#7fae44', water: '#1b9fae', bed: '#4f7a5a', second: '#1f6fd0' });
  pyramid(k, .72, -.86, 1.12, 1.95, .28); pyramid(k, 1.85, -.95, .50, .92, .5, '#e8ad50'); pyramid(k, -.42, -1.75, .56, 1.05, .15, '#e8ad50');
  k.in(1.9, .2, .35, .2, k => { k.box(-.16, -.1, -.16, .16, .08, .16, '#d99a48', BLOCKS); const q = [[.105, .08], [.072, 1.35]]; for (let i = 0; i < 4; i++) k.in(0, 0, 0, i * PI / 2, k => { k.quad([-q[0][0], q[0][1], q[0][0]], [q[0][0], q[0][1], q[0][0]], [q[1][0], q[1][1], q[1][0]], [-q[1][0], q[1][1], q[1][0]], '#e9a85c', FLAT); k.tri([-.072, 1.35, .072], [.072, 1.35, .072], [0, 1.52, 0], '#ffd84a', GLOSS); for (let j = 0; j < 6; j++) k.box(-.035, .25 + j * .17, .10 - j * .004, .035, .33 + j * .17, .107 - j * .0045, '#8a5a2c'); }); });
  for (const [x, z, h, l, r] of [[-2.0, -.75, 1.55, .18, 2.6], [-1.86, .28, 1.75, .2, 3.6], [-1.92, 1.05, 1.3, .22, 2.4], [-.42, -.62, 1.25, .22, .4], [-.50, .55, 1.5, .2, 5.4], [-1.35, 1.98, 1.05, .2, 3.0], [2.15, -.15, 1.2, .2, 5.2]]) palm(k, x, z, h, l, .16, r);
  for (let i = 0; i < 15; i++) { const z = -2 + i * .28, s = i % 2 ? 1 : -1; reeds(k, cx(z) + s * w(z) * 1.05, z, .46, 7, .05, ['#5f9a3a', '#7ab648', '#4c8434'], '#b9803a'); }
  for (const [x, z, s] of [[.1, .35, .14], [2.1, .95, .16], [-.1, -2.15, .15]]) k.rock(x, .2, z, s, s * .7, s, '#d99f54', FLAT, 1);
  // a felucca, with more sail than it needs
  k.in(cx(.95), .04, .98, .35, k => { const S = [-.44, -.30, 0, .30, .44], P = [.02, .115, .15, .115, .02]; for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { k.quad([s * P[i] * .6, 0, S[i]], [s * P[i + 1] * .6, 0, S[i + 1]], [s * P[i + 1], .14 + (i === 3 ? .10 : 0), S[i + 1]], [s * P[i], .14 + (i === 0 ? .08 : 0), S[i]], '#fff3da', PLANK); k.quad([0, .09, S[i]], [0, .09, S[i + 1]], [s * P[i + 1] * .9, .10, S[i + 1]], [s * P[i] * .9, .10, S[i]], '#a8743c', PLANK); } k.pole([0, .05, .08], [0, .95, .08], .018, .014, '#7a4a26', SOFT, 5); k.pole([0, .22, .46], [0, 1.28, -.36], .013, .01, '#7a4a26', SOFT, 5); const A = [0, .24, .44], T = [0, 1.26, -.35], C = [.16, .24, -.40]; k.tri(A, [.08, .62, -.10], T, '#ffffff', WHITE); k.tri(A, C, [.08, .62, -.10], '#fff3da', WHITE); k.tri(C, T, [.08, .62, -.10], '#ffe9c4', WHITE); });
  floater(k, cx(-.55), .03, -.55, .24, '#ff5fa2', '#de8f7a', '#ffd23f', .5); floater(k, cx(2.05) + .05, .03, 2.02, .24, '#b28dff', '#e5ac7e', '#35b6ff', -.2);
  const still = add(k);
  // the Sphinx. x is forward; everything a cat has, and a king's head on it
  const s = new Kit(9), C = '#e9ab4c', L = '#ffd58a', BL = '#1c5fd0', GO = '#ffcf33', bones = [[-1, 0, .62, 0], [0, .52, .84, 0]]; for (const [x, z] of [[.42, .17], [.42, -.17], [-.42, .17], [-.42, -.17]]) { bones.push([0, x, .60, z]); bones.push([bones.length - 1, x, .32, z]); } bones.push([0, -.62, .70, 0]);
  s.bone = 0; s.sweep([[-.62, .62, 0], [-.42, .66, 0], [0, .62, 0], [.34, .66, 0], [.58, .72, 0]], [.17, .265, .235, .27, .20], 14, C, SOFT); s.egg(-.44, .60, 0, .25, .28, .275, C, SOFT, 12, 8); s.egg(.44, .66, 0, .25, .29, .26, C, SOFT, 12, 8); s.egg(.60, .66, 0, .13, .24, .19, L, SOFT, 10, 7); for (let i = 0; i < 4; i++) s.sweep([[.18 - i * .13, .83, -.15], [.18 - i * .13, .875, 0], [.18 - i * .13, .83, .15]], .016, 4, '#b87a30');
  s.bone = 1; s.sweep([[.46, .74, 0], [.54, .98, 0]], [.20, .15], 10, C, SOFT, false); s.egg(.60, 1.16, 0, .20, .235, .19, L, SOFT, 14, 10); s.egg(.76, 1.12, 0, .07, .06, .055, L, SOFT, 8, 6);
  for (const q of [-1, 1]) { eye(s, .755, 1.20, q * .085, .068, PI / 2, [q * .1, 0]); s.sweep([[.74, 1.20, q * .16], [.70, 1.195, q * .205], [.62, 1.18, q * .21]], [.018, .016, .008], 4, INK); s.sweep([[.785, 1.30, q * .02], [.77, 1.325, q * .09], [.72, 1.30, q * .15]], .018, 4, INK); } s.sweep([[.76, 1.03, -.07], [.785, 1.02, 0], [.76, 1.03, .07]], .014, 4, '#9a4a2a'); s.sweep([[.73, .95, 0], [.78, .82, 0], [.80, .74, 0]], [.05, .045, .035], 7, [BL, GO, BL]);
  for (let i = 0; i < 9; i++) { const f = i / 9, y = 1.42 - i * .062, r = i < 3 ? .17 + i * .055 : .275 + (i - 3) * .012; s.lathe([[r, 0], [r + .012, .062]], 16, i % 2 ? BL : GO, SOFT, { x: .54, y: y - .02, a0: PI / 2 + .74, arc: TAU - 1.48 }); } s.lathe([[.19, 0], [.10, .06], [.001, .07]], 14, BL, SOFT, { x: .54, y: 1.43 }); s.lathe([[.215, 0], [.222, .055]], 12, GO, GLOSS, { x: .56, y: 1.335, a0: PI / 2 - .85, arc: 1.7 }); s.sweep([[.775, 1.36, 0], [.82, 1.44, 0], [.79, 1.52, 0]], [.03, .034, .012], 6, GO, GLOSS);
  for (const q of [-1, 1]) for (let i = 0; i < 6; i++) { const y = .93 - i * .055, w0 = .085; s.box(.60, y, q * .23 - w0, .70 - i * .004, y + .055, q * .23 + w0, i % 2 ? BL : GO); }
  [[.42, .17], [.42, -.17], [-.42, .17], [-.42, -.17]].forEach(([x, z], i) => { s.bone = 2 + i * 2; s.sweep([[x, .66, z], [x, .32, z]], [.135, .10], 9, C); s.bone = 3 + i * 2; s.sweep([[x, .34, z], [x, .08, z]], [.10, .085], 9, C); s.egg(x + .06, .065, z, .16, .075, .105, L, SOFT, 9, 6); for (const j of [-1, 0, 1]) s.egg(x + .19, .05, z + j * .055, .035, .04, .024, '#b87a30', SOFT, 5, 4); });
  s.bone = 10; s.sweep([[-.60, .68, 0], [-.82, .62, 0], [-.98, .74, 0], [-1.0, .96, 0]], [.05, .038, .034, .034], 6, C); s.egg(-1.0, 1.02, 0, .065, .10, .065, '#8a4a20', SOFT, 7, 5);
  const cat = add(s, 1, bones), P = a => [.52 + 1.20 * cos(a), .62 + 1.06 * sin(a)];
  return { still, move: [cat], tick(h) {
    const T = 13, u = h % T, B = cat.B, up = ease(.7, 1.9, u) * ease(T - .1, T - 1.3, u), go = ease(1.8, 5.8, u) - ease(7.6, 11.6, u), mv = u > 1.8 && u < 5.8 ? ease(1.8, 2.3, u) * ease(5.8, 5.3, u) : u > 7.6 && u < 11.6 ? ease(7.6, 8.1, u) * ease(11.6, 11.1, u) : 0;
    const a = mix(.10, 2.55, clamp((u < 6.7 ? (u - 1.8) / 4 : (11.6 - u) / 4), 0, 1)), [x, z] = P(a), back = ease(6.5, 7.5, u) * (1 - ease(11.6, 12.4, u) * 1), yaw = Math.atan2(-(1.06 * cos(a)), -1.20 * sin(a)), st = u * 5.4;
    cat.position.set(x, .24 - .335 * (1 - up) + .022 * mv * Math.abs(sin(st)), z); cat.rotation.set(.035 * mv * sin(st), yaw + PI * back, .03 * mv * sin(st * 2)); cat.scale.setScalar(1.14); B[0].rotation.z = .25 * (up * (1 - up)) * 4;
    [0, PI, PI, 0].forEach((ph, i) => { const p = st + ph, sw = .55 * sin(p) * mv, kn = -.75 * Math.max(0, cos(p)) * mv; B[2 + i * 2].rotation.z = mix(i < 2 ? 1.42 : 1.30, sw, up); B[3 + i * 2].rotation.z = mix(i < 2 ? .15 : .25, kn, up); });
    const look = ease(5.8, 6.3, u) * ease(7.6, 7.1, u) + ease(.1, .5, u) * ease(1.5, 1.1, u); const at = Math.atan2(sin(-PI / 2 - yaw - PI * back), cos(-PI / 2 - yaw - PI * back)); B[1].rotation.set(0, clamp(at, -1.15, 1.15) * up * .92 + .10 * sin(u * .9), .06 * sin(st * 2) * mv + .08 * sin(u * 2.2) * look); B[10].rotation.set(.5 * sin(u * 2.4), 0, .2 * sin(u * 1.7) - .3 * (1 - up));
  } };
}

// ── 4. VANG VIENG ──────────────────────────────────────────────────────────
// a river that goes round corners. P: [x, z, half its width] down its length; gives how far along any spot is, and how far across (-1..1)
function winding(P) {
  const Q = [], h = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - 3 * c + d - a) * t * t * t); let l = 0;
  for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < 8 || i === P.length - 2 && j === 8; j++) { const p = [0, 1, 2].map(q => h(P[Math.max(0, i - 1)][q], P[i][q], P[i + 1][q], P[Math.min(P.length - 1, i + 2)][q], j / 8)), o = Q.at(-1); if (o) l += hyp(p[0] - o[0], p[1] - o[1]); Q.push([...p, l]); }
  const run = (x, z) => { let best = 1e9, out = [0, 9]; for (let i = 0; i < Q.length - 1; i++) { const a = Q[i], b = Q[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1), X = x - a[0] - dx * t, Z = z - a[1] - dz * t, d = hyp(X, Z); if (d < best) { best = d; out = [mix(a[3], b[3], t), d / mix(a[2], b[2], t) * (X * dz - Z * dx < 0 ? -1 : 1)]; } } return out; };
  run.at = f => { const s = clamp(f, 0, 1) * l; let i = 0; while (i < Q.length - 2 && Q[i + 1][3] < s) i++; const a = Q[i], b = Q[i + 1], t = (s - a[3]) / (b[3] - a[3]); return [mix(a[0], b[0], t), mix(a[1], b[1], t), Math.atan2(b[0] - a[0], b[1] - a[1])]; }; run.long = l; return run;
}
// a tower of limestone: straight up, streaked by the rain, with a wood on its head and gardens hanging off its shoulders
function karst(k, x, z, h, r, lean = 0) {
  k.in(x, .05, z, x * 3, k => { const n = 14, m = 8, at = k.n, C = ['#dcdccc', '#c4c8be', '#eae4cc', '#b2b8b2', '#d6cdb2'], fl = Array.from({ length: n }, (_, i) => (i % 2 ? 1.10 : .86) + (k.rnd() - .5) * .18), rad = f => r * (1.16 - .34 * f - .22 * ease(.86, 1, f) + .09 * sin(f * 9 + x * 5));
    for (let j = 0; j <= m; j++) { const f = j / m; for (let i = 0; i <= n; i++) { const a = i / n * TAU, q = rad(f) * mix(fl[i % n], 1, f * .4) * (1 + (hash_(i % n, j, x) - .5) * .12); k.col(C[(i * 3 + (j >> 1)) % 5]); k.v(sin(a) * q + lean * f * f, h * f, cos(a) * q, 0, 1, 0, FLAT, 0, 0, (i % 2 ? 1.08 : .74) * mix(.82, 1.05, f)); } }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = at + j * (n + 1) + i, b = a + n + 1; k.i.push(a, a + 1, b + 1, a, b + 1, b); }
    const G = ['#3f9a3c', '#62b440', '#2f8238', '#7cc24a']; for (let i = 0; i < 6; i++) { const a = i * 1.257, q = i ? r * .46 : 0; k.rock(lean + sin(a) * q, h + (i ? 0 : r * .22), cos(a) * q, r * .44, r * .36, r * .44, G[i % 4], LEAF, cos(a) < -.2 ? 0 : 1, .2); }
    for (let i = 0; i < 9; i++) { const f = .16 + ((i * 5) % 9) * .085, a = i * 2.4 + x, q = rad(f); if (cos(a) > -.3) k.rock(sin(a) * q + lean * f * f, h * f, cos(a) * q, r * .30, r * .17, r * .30, G[(i + 1) % 4], LEAF, 0, .25); } });
}
// straw, in two coats, combed down and never cut straight
function thatch(k, w, d, y, h) {
  const C = ['#b0742e', '#c98a3a', '#bd7e34'], loop = (W, D, Y, jag) => { const P = [], A = 9, B = 5, add = (x, z) => P.push([x, Y - (P.length % 2 ? jag : 0), z]); for (let i = 0; i < A; i++) add(mix(-W, W, i / A), D); for (let i = 0; i < B; i++) add(W, mix(D, -D, i / B)); for (let i = 0; i < A; i++) add(mix(W, -W, i / A), -D); for (let i = 0; i < B; i++) add(-W, mix(-D, D, i / B)); return P; };
  for (const [a, b, c, e, y0, y1, q] of [[w, d, w * .66, d * .50, y, y + h * .56, 0], [w * .80, d * .66, w * .44, .02, y + h * .40, y + h, 1]]) { const lo = loop(a, b, y0, .075), hi = loop(c, e, y1, 0); lo.forEach((p, i) => { const j = (i + 1) % lo.length; k.quad(p, lo[j], hi[j], hi[i], C[(i + q) % 3], BARK, [i * .13, 0, i * .13 + .13, h], [.74, .74, 1.12, 1.12]); }); }
  k.pole([-w * .46, y + h, 0], [w * .46, y + h, 0], .045, .045, '#8e5a28', BARK, 6);
}
// one of everybody: small, warm, and holding something cold
function guest(k, x, y, z, s, ry, shirt, skin, hat, arms = 1, can = null) {
  k.in(x, y, z, ry, k => { k.lathe([[.17, 0], [.24, .10], [.23, .34], [.12, .52]], 8, shirt, SOFT); k.egg(0, .74, 0, .235, .245, .225, skin, SOFT, 9, 6); if (hat) k.lathe([[.40, 0], [.17, .16], [.001, .24]], 9, hat, SOFT, { y: .84 }); else k.egg(0, .82, -.04, .25, .22, .23, '#2c1f22', SOFT, 8, 5);
    for (const q of [-1, 1]) { k.egg(q * .085, .76, .195, .062, .075, .035, '#ffffff', WHITE, 6, 4); k.egg(q * .08, .755, .225, .030, .040, .02, INK, SOFT, 5, 4); const up = arms > 1 || arms && q > 0; k.sweep(up ? [[q * .18, .42, 0], [q * .36, .58, .04], [q * .38, .90, .04]] : [[q * .18, .42, 0], [q * .30, .26, .08], [q * .22, .12, .16]], [.07, .06, .065], 5, skin); } if (can) tin(k, .40, .94, .05, 1.5, can); }, s);
}
// a bar: bamboo legs in the water, a deck, a counter, a straw roof, and it is always open
function bar(k, x, z, ry, s, c) {
  k.in(x, 0, z, ry, k => { const B = '#a8702c', y = .44; for (const X of [-.66, 0, .66]) for (const Z of [-.40, .46]) k.pole([X, -.2, Z], [X, y, Z], .040, .036, B, SOFT, 5, false); k.box(-.76, y, -.50, .76, y + .06, .56, '#d9a24a', PLANK); k.pole([-.76, y + .02, .57], [.76, y + .02, .57], .035, .035, '#f0c45c', SOFT, 5);
    for (const X of [-.62, .62]) for (const Z of [-.44, .02]) k.pole([X, y, Z], [X, 1.24, Z], .032, .028, B, SOFT, 5, false); k.box(-.56, y + .05, -.20, .56, y + .30, -.06, c, WALL, .8); k.box(-.60, y + .30, -.24, .60, y + .35, -.02, '#fff2d4'); k.in(0, 0, -.22, 0, k => thatch(k, .84, .42, 1.24, .46)); }, s);
}
// a length of string and somebody's birthday
const FLAG = ['#ff4f9a', '#ffc832', '#25b8a8', '#ff6a3a', '#7b4fe0', '#fff2d4'];
function flags(k, a, b, n, sag, s = 1) {
  const P = f => [mix(a[0], b[0], f), mix(a[1], b[1], f) - sag * 4 * f * (1 - f), mix(a[2], b[2], f)], L = hyp(b[0] - a[0], b[2] - a[2]) || 1, dx = (b[0] - a[0]) / L, dz = (b[2] - a[2]) / L; k.sweep([0, .25, .5, .75, 1].map(P), .012, 4, '#fff2d4');
  for (let i = 0; i < n; i++) { const p = P((i + .5) / n), w = .068 * s; k.tri([p[0] - dx * w, p[1], p[2] - dz * w], [p[0] + dx * w, p[1], p[2] + dz * w], [p[0], p[1] - .19 * s, p[2] + .02], FLAG[i % 6], WHITE); }
}
// a buffalo in the mud up to the elbows, who has never once been in a hurry
const HIDE = '#7c7890', HIDE2 = '#9892a6', HORN = '#fff0cc';
function buffalo(k) {
  k.egg(0, .0, -.10, .92, .13, 1.02, '#8a4f24', GLOSS, 16, 6); k.egg(0, .30, -.22, .44, .40, .68, HIDE, SOFT, 14, 10); k.egg(0, .52, .16, .34, .27, .32, HIDE, SOFT, 11, 8); k.egg(0, .22, -.60, .38, .34, .34, HIDE, SOFT, 11, 8); k.egg(0, .12, -.2, .47, .16, .72, '#8a4f24', SOFT, 14, 6);
  for (const s of [-1, 1]) { k.sweep([[s * .30, .30, .26], [s * .38, .10, .52], [s * .30, .07, .74]], [.15, .12, .10], 7, HIDE2); k.egg(s * .30, .07, .80, .10, .08, .09, '#3a3440', SOFT, 7, 5); } k.sweep([[0, .46, -.86], [.12, .30, -1.0], [.30, .16, -1.02]], [.05, .035, .05], 5, HIDE);
  // and the bird that lives there
  k.in(.06, .70, -.26, -.7, k => { k.egg(0, .15, 0, .10, .10, .16, '#ffffff', WHITE, 9, 7); k.sweep([[0, .19, .10], [0, .32, .13], [0, .37, .15]], [.045, .034, .05], 6, '#ffffff', WHITE); k.sweep([[0, .375, .18], [0, .355, .30]], [.026, .004], 5, '#ffb01f'); for (const s of [-1, 1]) { k.pole([s * .04, -.02, 0], [s * .04, .08, 0], .012, .012, '#ffb01f', SOFT, 4, false); k.egg(s * .042, .385, .165, .012, .014, .01, INK, SOFT, 5, 4); } });
}
function buffaloHead(k) {
  k.in(0, .46, .50, 0, k => { k.sweep([[0, .0, -.12], [0, .02, .10]], [.24, .21], 9, HIDE); k.egg(0, .06, .14, .235, .22, .22, HIDE, SOFT, 11, 8); k.egg(0, -.08, .32, .17, .15, .17, HIDE2, SOFT, 10, 7); k.egg(0, -.115, .41, .155, .105, .11, '#a08c94', SOFT, 9, 6); for (const s of [-1, 1]) { k.egg(s * .06, -.09, .51, .028, .024, .02, INK, SOFT, 5, 4); eye(k, s * .13, .10, .31, .078, s * .25, [0, -.1]);
    k.sweep([[s * .12, .22, .10], [s * .36, .24, .04], [s * .56, .36, .02], [s * .62, .56, .04], [s * .50, .74, .08]], [.10, .10, .080, .052, .008], 7, HORN, SOFT); k.sweep([[s * .20, .10, .06], [s * .38, .06, .06], [s * .48, .0, .10]], [.05, .075, .02], 6, HIDE2, SOFT, true, [1, .5]); }
    k.egg(0, .25, .12, .14, .08, .12, '#3a3440', SOFT, 7, 5); k.sweep([[-.02, -.16, .49], [.10, -.17, .52], [.22, -.10, .56]], [.014, .012, .010], 4, '#8fd04a'); });
}
function balloon(k) {
  const P = [[.10, .36], [.18, .42], [.38, .66], [.50, .92], [.52, 1.12], [.44, 1.34], [.26, 1.50], [.001, 1.56]], C = ['#ff5a3c', '#ffc832', '#ff5a3c', '#fff2d4'], n = 12;
  for (let i = 0; i < n; i++) { const at = k.n; k.col(C[i % 4]); P.forEach(([r, y], j) => { const a = P[Math.max(0, j - 1)], b = P[Math.min(P.length - 1, j + 1)], dr = b[0] - a[0], dy = b[1] - a[1], l = hyp(dr, dy); for (const [t, e] of [[0, 1], [.5, 1.05], [1, 1]]) { const w = (i + t) / n * TAU; k.v(sin(w) * r * e, y, cos(w) * r * e, sin(w) * dy / l, -dr / l, cos(w) * dy / l, VINYL); } }); for (let j = 0; j < P.length - 1; j++) for (const t of [0, 1]) { const a = at + j * 3 + t; k.i.push(a, a + 1, a + 4, a, a + 4, a + 3); } }
  for (const [x, z] of [[-.1, -.1], [.1, -.1], [-.1, .1], [.1, .1]]) k.pole([x, .20, z], [x * .9, .38, z * .9], .009, .009, '#5a3a20', SOFT, 4, false); k.box(-.13, .0, -.12, .13, .20, .12, '#c08a44', PLANK); k.box(-.15, .18, -.14, .15, .225, .14, '#7a4a26'); guest(k, 0, .13, .0, .26, 0, '#25b8a8', '#d89a70', null, 2);
}
function saloon(k) {
  const W = .84, D = .92, H = 1.02, w = .36, R = '#b8402a', T = '#fff2d4';
  // four walls and a hole the river goes in by
  k.box(-W, -.15, -D, W, H, -D + .06, R, WALL); for (const s of [-1, 1]) { k.box(Math.min(s * W, s * (W - .06)), -.15, -D, Math.max(s * W, s * (W - .06)), H, 0, R, WALL); k.box(Math.min(s * W, s * w), -.15, -.05, Math.max(s * W, s * w), H, .02, R, WALL, .7); k.box(s * w - .045, -.15, -.07, s * w + .045, .92, .06, T); pane(k, s * .60 - .11, .40, s * .60 + .11, .74, .03, 1.2, T, .035); k.box(s * W - .05, -.15, -.03, s * W + .05, H + .02, .06, T); }
  k.box(-w - .06, .90, -.07, w + .06, .99, .07, T); k.quad([-w, -.1, -.34], [w, -.1, -.34], [w, .92, -.34], [-w, .92, -.34], '#ff9a3a', GLOW, null, [.10, .10, .55, .55]); k.box(-W + .02, H - .06, -D + .02, W - .02, H, -.02, '#6a3a26', PLANK);
  // the front, a good deal taller than the building
  k.in(0, .98, .02, 0, k => { k.slab([[-W - .06, 0], [W + .06, 0], [W + .06, .52], [.52, .52], [.46, .74], [-.46, .74], [-.52, .52], [-W - .06, .52]], -.07, .03, R, WALL); for (const [a, b, y] of [[-W - .11, -.47, .52], [.47, W + .11, .52], [-.52, .52, .74]]) k.box(a, y, -.10, b, y + .055, .08, T); k.box(-.80, .06, .03, .80, .46, .06, '#2a1410'); k.in(0, .125, 0, 0, k => word(k, 'SALOON', 0, 0, .066, .20, '#ffd23f'), [1, 1.36, 1]);
    for (let i = 0; i < 9; i++) k.egg(-.76 + i * .19, .495, .075, .026, .026, .026, i % 2 ? '#ff7a3a' : '#ffd860', GLOW, 5, 4); for (const s of [-1, 1]) k.sweep([[s * .05, .61, .06], [s * .22, .60, .07], [s * .30, .69, .07]], [.045, .036, .008], 6, T); k.egg(0, .62, .06, .075, .085, .04, T, SOFT, 7, 5); }, 1, -.10);
}
function laos(add, puff) {
  const k = new Kit(47), run = winding([[-.62, -2.62, .40], [-1.08, -1.75, .40], [-1.42, -.85, .44], [-1.28, .05, .52], [-.70, .78, .62], [.10, 1.18, .64], [.86, 1.12, .58], [1.26, .72, .46], [1.44, .20, .40], [1.62, -.20, .34]]), end = run.long;
  plot(k, '#7b4fe0', { run, bank: .22, hill: (x, z) => .10 * sin(x * 2.4 + z) + .12 * ease(.4, -1.8, z), grass: ['#6fb23a', '#82c044', '#5fa236'], sand: '#dcc07c', water: '#1cc4a4', bed: '#3f8a74', second: '#ffc832' });
  // from the bars on it is less and less water and more and more street
  const mud = new THREE.Color('#a8662c'), bank = new THREE.Color('#a9713c'); for (let i = 0; i < k.n; i++) { const T = k.t[i * 4]; if (T !== FLAT && T !== WATER) continue; const [s, d] = run(k.p[i * 3], k.p[i * 3 + 2]), f = T === WATER ? ease(end * .56, end * .76, s) : ease(end * .60, end * .78, s) * ease(3.0, 1.5, Math.abs(d)), c = T === WATER ? mud : bank; k.c[i * 3] = mix(k.c[i * 3], c.r, f); k.c[i * 3 + 1] = mix(k.c[i * 3 + 1], c.g, f); k.c[i * 3 + 2] = mix(k.c[i * 3 + 2], c.b, f); }
  for (const [x, z, h, r, l] of [[-.02, -1.85, 3.25, .54, .10], [-2.02, -.72, 2.55, .40, -.06], [.92, -1.72, 2.55, .44, .08], [-1.72, -1.62, 1.75, .30, 0], [1.72, -1.30, 1.75, .34, 0]]) karst(k, x, z, h, r, l);
  bar(k, -.22, -.16, -.04, 1, '#ff4f9a'); bar(k, -.62, -.98, .16, .84, '#25b8a8');
  for (const [x, z, h, l, r] of [[-2.12, .55, 1.25, .2, 2.7], [.66, -1.02, 1.55, .20, 1.2], [2.12, -.62, 1.35, .2, .6]]) palm(k, x, z, h, l, .2, r); for (const [x, z, s] of [[-2.0, 1.12, .5], [-.8, 1.98, .42], [.2, 2.12, .4], [1.95, 1.22, .42], [-2.25, .05, .4], [1.3, -.95, .5]]) fern(k, x, z, s, .2);
  // everybody
  k.in(-.22, .50, -.16, -.04, k => { guest(k, -.42, 0, .34, .40, .1, '#ffc832', '#c98660', '#fff2d6', 1, '#5fe08a'); guest(k, .02, 0, .38, .40, -.2, '#35b6ff', '#8a5136', null, 2); guest(k, .46, 0, .32, .40, .3, '#ff6a3a', '#e5ac7e', '#25b8a8', 1, '#ffd23f'); });
  // the swing stands over the river and square to it: four legs, a beam, and flags on whatever holds still
  const [gx, gz, gh] = run.at(.505), gy = gh - PI / 2, TOP = 2.02, G = (x, y, z) => [gx + x * cos(gy) + z * sin(gy), y, gz - x * sin(gy) + z * cos(gy)], cane = '#ffcf4a', cloth = '#ff4f9a';
  k.in(gx, 0, gz, gy, k => { for (const z of [-.50, .50]) { for (const s of [-1, 1]) { k.pole([s * .50, -.2, z * 1.12], [s * .05, TOP + .10, z], .066, .054, cane, SOFT, 7); k.sweep([[s * .40, .30, z * 1.10], [s * .37, .42, z * 1.09]], .084, 7, cloth); } k.pole([-.33, .86, z * 1.06], [.33, .86, z * 1.06], .042, .042, '#f0b43c', SOFT, 6); k.sweep([[0, TOP, z * .92], [0, TOP, z * 1.10]], .10, 7, cloth); } k.pole([0, TOP, -.74], [0, TOP, .74], .070, .070, cane, SOFT, 7); });
  flags(k, G(0, TOP + .04, -.70), [1.10, 1.74, -.18], 9, .10, 1.7);
  // where it all ends: a street front with a river going in under the doors, and somebody who lives in the mud
  const SA = [1.46, .06, -.40], at = (x, y, z) => [SA[0] + x * cos(SA[2]) + z * sin(SA[2]), y, SA[1] - x * sin(SA[2]) + z * cos(SA[2])]; k.in(SA[0], 0, SA[1], SA[2], saloon);
  const BU = [.68, .10, .28, -.34, .62]; k.in(BU[0], BU[1], BU[2], BU[3], buffalo, BU[4]); const bu = (x, y, z) => [BU[0] + BU[4] * (x * cos(BU[3]) + z * sin(BU[3])), BU[1] + BU[4] * y, BU[2] + BU[4] * (-x * sin(BU[3]) + z * cos(BU[3]))];
  const still = add(k);
  // everything that moves is one skin: the deck, two tubers, two doors, a head, a balloon and a splash
  const c = new Kit(12), D = [at(-.35, .5, .06), at(.35, .5, .06)], N = bu(0, .46, .50), bones = [[-1, gx, TOP, gz], [-1, 0, 0, 0], [-1, 0, 0, 0], [-1, ...D[0]], [-1, ...D[1]], [-1, ...N], [-1, 0, 0, 0], [-1, 0, 0, 0]];
  c.bone = 0; c.in(gx, 0, gz, gy, k => { for (const z of [-.31, .31]) for (const x of [-.27, .27]) k.pole([0, TOP, z], [x, .36, z], .022, .022, '#fff2d4', SOFT, 4, false); for (let i = 0; i < 6; i++) k.sweep([[-.30 + i * .12, .33, -.38], [-.30 + i * .12, .33, .38]], .052, 6, i % 2 ? cane : '#e0a438'); for (const z of [-.30, .30]) k.sweep([[-.38, .27, z], [.38, .27, z]], .036, 6, cloth); });
  c.bone = 1; floater(c, 0, 0, 0, .36, '#ff5fa2', '#da8d68', '#ffd23f', 0, 2); c.bone = 2; floater(c, 0, 0, 0, .36, '#35b6ff', '#8a5136', '#fff2d6', 0, 2);
  for (const s of [-1, 1]) { c.bone = s < 0 ? 3 : 4; c.in(SA[0], 0, SA[1], SA[2], k => { const a = s < 0 ? -.34 : .012, b = s < 0 ? -.012 : .34, T = '#1fa89a', y0 = .20, y1 = .74; for (const x of [a, b - .05]) k.box(x, y0, .045, x + .05, y1 + (x === (s < 0 ? a : b - .05) ? .08 : 0), .085, T); for (const y of [y0, .45, y1 - .05]) k.box(a, y, .047, b, y + .055, .083, T); for (let i = 0; i < 7; i++) { const y = y0 + .075 + i * .062 + (i > 2 ? .03 : 0); k.quad([a + .04, y, .078], [b - .04, y, .078], [b - .04, y + .045, .052], [a + .04, y + .045, .052], '#6fe0cc'); } }); }
  c.bone = 5; c.in(BU[0], BU[1], BU[2], BU[3], buffaloHead, BU[4]);
  c.bone = 6; balloon(c); c.bone = 7; crown(c);
  const m = add(c, 1, bones), B = m.B, axis = new THREE.Vector3(sin(gy), 0, cos(gy)), UP = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), T = 5.4, A = .78, OUT = .92, land = run.at(.835), O = new THREE.Vector3(), Q = new THREE.Vector3();
  const hang = (th, up) => { const l = TOP - .36 - up; return Q.set(...G(sin(th) * l, TOP - cos(th) * l, 0)); }, off = 5.85, wet = 7.15, home = 8.1;
  puff(land[0], .12, land[1], { n: 9, v: [.15, .75, .25], life: .8, r: [.07, .28], a: .95, c: '#fff4e0', e: .4, spread: [.16, .04, .16], T, t0: wet - T, dur: .16 });
  return { still, move: [m], tick(h) {
    // the deck: still while he climbs on, back, through, and then it has to calm down
    const s = ((h - 4.4) % T + T) % T, back = off - 5.05, up = off - 4.4, z = s - up, sw = x => .5 - .5 * cos(x * PI * .74), th = s < back ? -A * ease(0, back, s) : s < up ? -A + (OUT + A) * sw((s - back) / .65) / sw(1) : OUT * Math.exp(-z * .95) * (cos(z * 3.3) + .5 * sin(z * 3.3)) * ease(T - up, T - up - .9, z);
    B[0].quaternion.setFromAxisAngle(axis, th);
    for (const i of [0, 1]) { const b = B[1 + i], u = ((h + i * T) % (2 * T) + 2 * T) % (2 * T); let roll = 0, ry = .15; b.scale.setScalar(1);
      if (u < 4) { const f = mix(.02, .505, u / 4), p = run.at(f); O.set(p[0], WET - .02 + .015 * sin(h * 5 + i), p[1]); ry = .35 * sin(u * 1.3 + i); b.scale.setScalar(Math.max(.001, ease(0, .5, u))); }
      else if (u < off) { hang(th, -.02); const j = clamp((u - 4) / .4, 0, 1); O.copy(Q); O.y += .22 * sin(j * PI) + (j < 1 ? mix(WET - .38, 0, j) : 0); roll = th; ry = .35 * sin(5.2 + i) * (1 - j) + .3 * j; }
      else if (u < wet) { hang(OUT, -.02); const f = (u - off) / (wet - off); O.set(mix(Q.x, land[0], f), mix(Q.y, WET, f) + 6.2 * f * (1 - f), mix(Q.z, land[1], f)); roll = mix(OUT, TAU, ease(.24, .62, f)); ry = .3; }
      else if (u < home + .5) { const f = (u - wet) / (home - wet), p = run.at(mix(.835, 1.06, f)); O.set(p[0], WET - .02 + .10 * Math.abs(sin(f * 7)) * (1 - f), p[1]); ry = .3 + f * .5; if (f > 1.15) b.scale.setScalar(.001); }
      else b.scale.setScalar(.001);
      b.position.copy(O); b.quaternion.setFromAxisAngle(axis, roll).multiply(q.setFromAxisAngle(UP, ry)); }
    const w = ((h - wet) % T + T) % T, W = w < .55 ? .1 + sin(w / .55 * PI) : 0; B[7].position.set(land[0], .02, land[1]); B[7].scale.set(W ? .30 + w * .34 : .001, W * .5 || .001, W ? .30 + w * .34 : .001);
    // the doors: a shove inwards, and then they argue about it
    const d = ((h - home + .42) % T + T) % T, o = d < .16 ? 1.75 * ease(0, .16, d) : 1.75 * Math.exp(-(d - .16) * .85) * cos((d - .16) * 4.4); B[3].quaternion.setFromAxisAngle(UP, o); B[4].quaternion.setFromAxisAngle(UP, -o);
    B[5].rotation.set(.10 * sin(h * 1.1) + .05, .22 * sin(h * .47), .05 * sin(h * .8)); B[6].position.set(1.62 + .10 * sin(h * .31), 2.72 + .10 * sin(h * .7), -.55); B[6].rotation.set(0, h * .12, .05 * sin(h * .6)); } };
}

// ── 5. WEST COAST ──────────────────────────────────────────────────────────
function redwood(k, x, z, h, r, y, hole = 0) {
  k.in(x, y, z, k.rnd() * 6, k => { const n = 11, B = ['#8a3a22', '#9c452a', '#a04c2e'], fl = (f, j) => 1 + (j % 2 ? .10 : -.07) * (1 - f * .5), top = h * .97, rad = f => r * (1.0 - .72 * f + .75 * Math.exp(-f * 16)); const at = k.n, m = 7; for (let i = 0; i <= m; i++) { const f = (i / m) ** 1.5; k.col(B[i % 3]); for (let j = 0; j <= n * 2; j++) { const a = j / (n * 2) * TAU, q = rad(f) * fl(f, j); k.v(sin(a) * q, -.25 + (top + .25) * f, cos(a) * q, sin(a), 0, cos(a), BARK, a * .32, f * h, j % 2 ? 1.1 : .70); } } for (let i = 0; i < m; i++) for (let j = 0; j < n * 2; j++) { const a = at + i * (n * 2 + 1) + j, b = a + n * 2 + 1; k.i.push(a, a + 1, b + 1, a, b + 1, b); }
    for (let i = 0; i < 9; i++) { const f = .46 + i * .063, R = h * .175 * (1.12 - f * .82); for (let j = 0; j < 3; j++) { const a = i * 1.3 + j * 2.09; k.rock(cos(a) * R * .62, h * f, sin(a) * R * .62, R * .78, h * .036, R * .78, ['#2c6a3e', '#38804a', '#235636'][(i + j) % 3], LEAF, 0, .22); } } k.cone(0, h * .92, 0, h * .055, h * .15, 6, '#38804a'); });
  if (hole) k.in(x, y, z, hole, k => { const w = r * .50, H = r * 2.0, q = r * 1.42, S = []; for (let i = 0; i <= 8; i++) { const a = PI * i / 8; S.push([cos(a) * w, H * .62 + sin(a) * w]); } k.slab([[w, -.05], ...S, [-w, -.05]], q - .16, q + .03, '#2a120c'); k.sweep([[w * 1.15, -.05, q], [w * 1.15, H * .62, q], ...S.slice(1, -1).map(([a, b]) => [a * 1.15, H * .62 + (b - H * .62) * 1.15, q]), [-w * 1.15, H * .62, q], [-w * 1.15, -.05, q]], .035, 5, '#c4663c', SOFT); });
}
function west(add, puff) {
  const k = new Kit(41), cx = z => .05, w = z => 1.22 + .12 * ease(0, 2.2, z);
  plot(k, '#ff4b2e', { cx, w, bank: .30, hill: (x, z) => .48 * ease(1.25, 2.0, Math.abs(x)) + .08 * sin(z * 3 + x), grass: ['#6f9a48', '#5f8a42', '#84a854'], sand: '#a48a68', water: '#1d7f96', bed: '#2f5a62' });
  const O = '#f0452a', O2 = '#c9331f', Z = -.42, D = 1.12, tw = .74;
  for (const s of [-1, 1]) { k.in(.05 + s * tw, 0, Z, 0, k => { k.box(-.22, -.2, -.36, .22, .22, .36, '#b7aa9a', BLOCKS); for (const q of [-1, 1]) { const z = q * .20; [[.105, .085, .2, 1.15], [.092, .074, 1.15, 1.85], [.080, .064, 1.85, 2.45], [.068, .055, 2.45, 2.98]].forEach(([a, b, y0, y1]) => { k.box(-a, y0, z - b, a, y1, z + b, O, FLAT); k.box(-a - .012, y1 - .05, z - b - .012, a + .012, y1, z + b + .012, O2); }); } for (const [y, t] of [[.62, .10], [1.56, .16], [2.18, .15], [2.80, .15]]) { k.box(-.055, y, -.16, .055, y + t, .16, O2); k.box(-.062, y + .02, -.06, .062, y + t - .02, .06, O); } }); }
  k.box(-2.15, D, Z - .19, 2.2, D + .055, Z + .19, '#59606c'); for (const q of [-1, 1]) { k.box(-2.15, D - .075, Z + q * .20 - .02, 2.2, D + .10, Z + q * .20 + .02, O); for (let i = 0; i < 27; i++) k.box(-2.05 + i * .16, D - .13, Z + q * .20 - .012, -2.03 + i * .16, D - .06, Z + q * .20 + .012, O2);
    const Y = x => { const a = Math.abs(x); return a < tw ? mix(D + .20, 2.96, (a / tw) ** 2) : mix(2.96, D + .12, Math.pow((a - tw) / 1.32, .82)); }, P = []; for (let i = 0; i <= 34; i++) { const x = mix(-2.06, 2.06, i / 34); P.push([.05 + x, Y(x), Z + q * .20]); } k.sweep(P, .028, 6, O, SOFT); for (let i = 1; i < 30; i++) { const x = -2.06 + i * .1373; if (Math.abs(Math.abs(x) - tw) > .1) k.box(.05 + x - .006, D, Z + q * .20 - .006, .05 + x + .006, Y(x), Z + q * .20 + .006, O2); } }
  for (const [x, c, q] of [[-1.3, '#ffd23f', 1], [-.35, '#35b6ff', -1], [.4, '#ffffff', 1], [1.4, '#ff5fa2', -1]]) k.in(x, D + .055, Z + q * .08, 0, k => { k.box(-.10, .02, -.045, .10, .075, .045, c, GLOSS); k.box(-.055, .075, -.04, .045, .12, .04, '#26343f', GLOSS); });
  for (const [x, z, h, r, o] of [[-1.92, .72, 3.5, .31, .45], [-2.05, -.95, 3.5, .22, 0], [-1.50, 1.68, 2.3, .20, 0], [2.02, .55, 3.2, .26, 0], [1.72, -1.55, 3.7, .25, 0], [1.76, 1.50, 2.2, .18, 0], [-1.35, -1.85, 3.2, .20, 0]]) redwood(k, x, z, h, r, .62 * ease(1.25, 2, Math.abs(x)) + .2, o);
  for (const [x, z, s] of [[-1.3, 1.05, .28], [1.42, 1.15, .24], [1.36, .35, .22], [-1.28, .15, .24], [-1.2, -1.2, .3], [1.36, -.95, .3], [-.95, 2.1, .2]]) k.rock(x, .1, z, s, s * .9, s, '#8d7f74', FLAT, 1); for (const [x, z, s] of [[-1.55, .3, .4], [1.62, .15, .4], [1.45, 1.95, .34], [-1.7, 1.25, .4]]) fern(k, x, z, s, .42);
  // a lighthouse, because there is always one
  k.in(1.28, .2, 1.75, 0, k => {});
  floater(k, -.52, .03, 1.95, .24, '#ffd23f', '#f1b58c', '#77518a', .3); floater(k, .95, .03, .25, .22, '#5fe08a', '#a56042', '#fff2d6', -.8);
  puff(-1.5, .66, -.78, { n: 12, v: [.27, .012, .02], life: 11, r: [.46, .72], a: .92, c: '#f3f5f8', e: .3, spread: [.5, .12, .22], fade: 1 }); puff(-1.6, 1.62, -1.35, { n: 10, v: [.27, .012, .0], life: 12, r: [.52, .82], a: .9, c: '#eef1f6', e: .3, spread: [.5, .26, .25], fade: 1 }); puff(-1.2, .82, -.08, { n: 11, v: [.21, .0, .0], life: 12, r: [.24, .38], a: .85, c: '#ffffff', e: .3, spread: [.3, .05, .05], fade: 1 });
  const still = add(k);
  // a grey whale, going under the bridge the other way
  const m = new Kit(8), G = '#4b6b8c', W = '#eef4f6', body = [[-.82, .18, 0], [-.60, .06, 0], [-.30, 0, 0], [.05, 0, 0], [.38, .03, 0], [.62, .06, 0], [.80, .06, 0]]; m.sweep(body, [.05, .13, .24, .30, .28, .20, .06], 14, G, SOFT); m.sweep(body.map(([x, y]) => [x + .02, y - .07, 0]), [.02, .09, .19, .25, .245, .17, .05], 12, W, SOFT); for (let i = 0; i < 5; i++) m.sweep([[.70, -.10 + i * .004, (i - 2) * .07], [.40, -.255 + Math.abs(i - 2) * .022, (i - 2) * .075], [.08, -.29 + Math.abs(i - 2) * .03, (i - 2) * .08]], .010, 4, '#9fb4c0');
  for (const s of [-1, 1]) { m.sweep([[.22, -.10, s * .24], [.10, -.20, s * .46], [-.06, -.22, s * .62]], [.11, .10, .03], 7, G, SOFT, true, [1, .35]); m.sweep([[-.80, .18, 0], [-.94, .26, s * .16], [-1.06, .30, s * .36]], [.10, .10, .015], 7, G, SOFT, true, [1, .4]); eye(m, .52, .03, s * .205, .052, s * .25 + (s < 0 ? PI : 0), [0, 0]); } for (let i = 0; i < 7; i++) m.egg(.3 - i * .13, .30 - Math.abs(i - 2.4) * .024, (i % 3 - 1) * .07, .026, .018, .024, '#c6ccc8', SOFT, 5, 4);
  const whale = add(m, 1), sp = new Kit(4); crown(sp); const spl = add(sp, 0);
  return { still, move: [whale, spl], tick(h) {
    const T = 4.6, u = (h / T + .30) % 1, f = clamp(u / .62, 0, 1), x = mix(.98, -.92, f), y = -.42 + 4 * f * (1 - f) * 1.42; whale.visible = u < .66; whale.position.set(x, y, 1.12 - .1 * f); const pitch = Math.atan2(4 * (1 - 2 * f) * 1.42, 1.9); whale.rotation.set(0, PI, pitch, 'YXZ'); whale.rotateX(.5 * sin(f * PI) + .15); whale.scale.setScalar(1.12);
    const s1 = ease(.04, .12, u) * ease(.36, .14, u), s2 = ease(.52, .60, u) * ease(.90, .62, u), s = Math.max(s1, s2); spl.visible = s > .02; spl.position.set(s1 > s2 ? .82 : -.80, .05, 1.0); spl.scale.set(.45 + .35 * (1 - s), .05 + s * .8, .45 + .35 * (1 - s));
  } };
}
// what comes up when something big goes in
function crown(k) { for (let i = 0; i < 13; i++) { const a = i / 13 * TAU, h = .55 + .4 * ((i * 5) % 7) / 7; k.sweep([[sin(a) * .42, -.05, cos(a) * .42], [sin(a) * .60, h * .55, cos(a) * .60], [sin(a) * .80, h, cos(a) * .80]], [.15, .09, .02], 6, '#f4ffff', WHITE); k.egg(sin(a + .2) * .92, h * 1.16, cos(a + .2) * .92, .06, .07, .06, '#ffffff', WHITE, 6, 4); } k.ring(.5, .13, ['#f4ffff'], 26, 6); }

// ── 6. FLOODED TOWN ────────────────────────────────────────────────────────
function terrace(k, x, z, ry, w, h, d, c, trim, o = {}) {
  k.in(x, 0, z, ry, k => { const W = w / 2, D = d / 2; k.box(-W, -.1, -D, W, h, D, c, FLAT, .7, 't'); k.box(-W - .02, h * .985, -D - .02, W + .02, h + .03, D + .04, trim); const fl = Math.max(2, Math.round((h - .55) / .46));
    for (let j = 0; j < fl; j++) for (const s of [-1, 1]) { const X = s * w * .24, y = .72 + j * (h - .72) / fl; pane(k, X - .075, y, X + .075, y + .25, D, .0, trim, .022); if (!o.neon) for (const q of [-1, 1]) k.box(X + q * .135 - .045, y - .02, D, X + q * .135 + .045, y + .27, D + .025, o.sh || '#2a7fb0', PLANK); if (j === 0 && !o.neon) { k.box(X - .13, y - .09, D, X + .13, y - .04, D + .09, '#8a5236'); for (let g = 0; g < 4; g++) k.egg(X - .09 + g * .06, y - .01, D + .06, .045, .05, .045, ['#ff5a7a', '#ffd23f', '#ff8ec4'][g % 3], SOFT, 5, 4); } } for (const y of [.80 + (h - .8) * .5]) k.in(W, 0, -.02, PI / 2, k => pane(k, -.08, y, .08, y + .25, 0, 0, trim, .022));
    k.box(-.10, .0, D - .01, .10, .42, D + .02, o.door || '#7a3a2c', WALL); for (const s of [-1, 1]) pane(k, s * w * .30 - .09, .14, s * w * .30 + .09, .40, D, .0, trim, .02);
    const n = 8, a = -W - .03, b = (w + .06) / n; for (let i = 0; i < n; i++) { const X = a + i * b, col = i % 2 ? '#fffaf0' : o.aw || '#ff5a4d'; k.quad([X, .46, D + .24], [X + b, .46, D + .24], [X + b, .60, D], [X, .60, D], col, VINYL); k.tri([X, .465, D + .24], [X + b, .465, D + .24], [X + b / 2, .40, D + .245], col, VINYL); }
    if (o.flat) { for (const s of [-1, 1]) k.box(s * W - .03, h, -D, s * W + .03, h + .12, D, trim); k.box(-W, h, D - .03, W, h + .12, D + .03, trim); k.in(-W * .3, h, -D * .2, 0, k => { for (const [p, q] of [[-.1, -.1], [.1, -.1], [-.1, .1], [.1, .1]]) k.pole([p, 0, q], [p, .2, q], .014, .014, '#5a4a44', SOFT, 4, false); k.cyl(0, .18, 0, .15, .15, .26, 11, '#a4633c', PLANK, false); k.cone(0, .44, 0, .18, .13, 11, '#6a5a54', FLAT); }); }
    else { const e = .07, H = h + .34 * (o.rise || 1); const A = [[-W - e, h, D + e], [W + e, h, D + e], [W + e, h, -D - e], [-W - e, h, -D - e]], P = [-W * .35, H, 0], Q = [W * .35, H, 0]; k.quad(A[0], A[1], Q, P, '#e06a3a', TILE); k.quad(A[2], A[3], P, Q, '#e06a3a', TILE); k.tri(A[1], A[2], Q, '#d05f32', TILE, [[0, 0], [d, 0], [d / 2, .5]]); k.tri(A[3], A[0], P, '#d05f32', TILE, [[0, 0], [d, 0], [d / 2, .5]]); k.box(W * .4, h + .1, -.1, W * .4 + .11, H + .16, .03, '#f4d9b0'); }
    if (o.neon) o.neon(k, W, h, D); });
}
const tube = (k, P, c, r = .022) => k.sweep(P, r, 6, c, GLOW);
function town(add, puff) {
  const k = new Kit(53), cx = z => 0, w = z => .62 + .55 * ease(-1.9, 1.7, z); k.night = true;
  plot(k, '#ff5fa2', { cx, w: z => w(z) * 1.05, bank: .14, grass: ['#d9c6a4', '#cfba96', '#e0cfae'], sand: '#cdb48c', water: '#18b0ac', second: '#35b6ff' });
  const A = 1.02, L = [['#ff9f8f', '#fff6e4', 1.45, { sh: '#1f8f8a', aw: '#ff5a4d' }], ['#ffd76a', '#fff6e4', 1.78, { sh: '#2a7fb0', aw: '#2a9dff' }], ['#8fdcb0', '#fff6e4', 1.60, { sh: '#d85a4a', aw: '#ffb21f' }], ['#ffb0cc', '#fff6e4', 2.0, { sh: '#3a6fc0', aw: '#5fc08a' }]];
  const heart = (k, x, y, z, s, c) => tube(k, Array.from({ length: 17 }, (_, i) => { const t = i / 16 * TAU; return [x + s * .062 * 16 * sin(t) ** 3 / 1, y + s * .062 * (13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t)), z]; }), c);
  const N = [['#b7a8d8', '#efe6ff', 1.75, { flat: 1, aw: '#7a3cff', neon: (k, W, h, D) => { k.box(W * .55, .85, D + .02, W * .55 + .06, h - .05, D + .34, '#2a2140'); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) k.box(W * .55 + .03 + s * .031 - .004, .92 + i * .20, D + .08, W * .55 + .03 + s * .031 + .004, 1.05 + i * .20, D + .28, ['#ff2f9a', '#28e0ff', '#ffd23f', '#ff2f9a'][i], GLOW); tube(k, [[-W - .02, h + .13, D + .05], [W + .02, h + .13, D + .05]], '#ff2f9a'); tube(k, [[-W, .62, D + .06], [W, .62, D + .06]], '#28e0ff'); } }],
    ['#9ec4d8', '#f0faff', 2.15, { flat: 1, aw: '#ff2f9a', neon: (k, W, h, D) => { heart(k, 0, h + .36, D + .02, .21, '#ff2f6a'); for (const s of [-1, 1]) k.pole([s * .12, h, D - .06], [s * .12, h + .35, D - .06], .012, .012, '#3a3048', SOFT, 4); tube(k, [[-W - .02, .7, D + .04], [-W - .02, h, D + .04]], '#28e0ff'); tube(k, [[W + .02, .7, D + .04], [W + .02, h, D + .04]], '#28e0ff'); tube(k, [[-W, .62, D + .06], [W, .62, D + .06]], '#ffd23f'); } }],
    ['#d8a8c0', '#ffeef6', 1.85, { flat: 1, aw: '#28c8e0', neon: (k, W, h, D) => { k.box(W * .5, .8, D + .02, W * .5 + .06, h, D + .30, '#2a2140'); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) k.box(W * .5 + .03 + s * .031 - .004, .85 + i * .19, D + .07, W * .5 + .03 + s * .031 + .004, .95 + i * .19, D + .25, i % 2 ? '#7dff5a' : '#ff8a1f', GLOW); tube(k, [[-W, h + .13, D + .05], [W, h + .13, D + .05]], '#7dff5a'); } }],
    ['#a8a0e0', '#f0eaff', 2.4, { flat: 1, aw: '#ffb21f', neon: (k, W, h, D) => { k.in(0, h + .36, D - .06, 0, k => { for (let i = 0; i < 2; i++) tube(k, Array.from({ length: 19 }, (_, j) => [cos(j / 18 * TAU) * (.14 + i * .10), sin(j / 18 * TAU) * (.14 + i * .10), 0]), i ? '#ff2f9a' : '#ffd23f'); }); tube(k, [[-W, .62, D + .06], [W, .62, D + .06]], '#ff2f9a'); } }]];
  [L, N].forEach((row, side) => row.forEach(([c, trim, h, o], i) => { const s = side ? 1 : -1, x = s * (2.02 - i * .34), z = 1.12 - i * .74; terrace(k, x, z, -s * A, .74, h, .66, c, trim, o); }));
  // a bell tower where the street ends, and flags all the way down to it
  k.in(-.02, 0, -2.0, 0, k => { k.move(0, -.42, 0); k.box(-.28, .2, -.25, .28, 2.35, .25, '#ffe3a8', FLAT, .8); k.box(-.33, 2.30, -.30, .33, 2.40, .30, '#fff6e4'); k.box(-.24, 2.40, -.21, .24, 2.90, .21, '#ffe3a8'); for (const q of [0, 1, 2, 3]) k.in(0, 0, 0, q * PI / 2, k => { k.box(-.10, 2.48, .20, .10, 2.80, .24, '#4a3a34'); }); k.lathe([[.32, 0], [.30, .06], [.26, .20], [.14, .36], [.03, .44], [.001, .62]], 12, '#1fae9c', SOFT, { y: 2.90 }); k.in(0, 1.75, .26, 0, k => { k.lathe([[.19, 0], [.17, .02], [.001, .021]], 18, '#fffaf0', WHITE, {}); }, 1, PI / 2); k.box(-.012, 1.75, .285, .012, 1.88, .295, INK); k.box(-.01, 1.74, .285, .09, 1.76, .295, INK); k.pop(); });
  for (let j = 0; j < 3; j++) { const z = 1.05 - j * .78, X = 1.62 - j * .36, y = 1.42 + j * .12, P = i => { const f = i / 12; return [mix(-X, X, f), y - .26 * 4 * f * (1 - f), z]; }; for (let i = 0; i < 12; i++) { const a = P(i), b = P(i + 1); k.pole(a, b, .008, .008, '#fff8e8', SOFT, 3, false); k.tri([mix(a[0], b[0], .12), mix(a[1], b[1], .12), z], [mix(a[0], b[0], .88), mix(a[1], b[1], .88), z], [mix(a[0], b[0], .5), mix(a[1], b[1], .5) - .15, z + .02], ['#ff5a4d', '#ffd23f', '#35b6ff', '#fffaf0', '#5fe08a'][(i + j) % 5], VINYL); } }
  floater(k, -.35, .03, 1.35, .27, '#ffd23f', '#e39a72', '#ff5a4d', .3); floater(k, .15, .03, -.2, .22, '#5fe08a', '#a56042', '#fff6e4', 2.8);
  // somebody's flamingo
  k.in(.62, .03, 1.72, -.6, k => { k.ring(.24, .10, ['#ff7ab8', '#ff8ec4'], 8, 7); k.sweep([[0, .05, .26], [0, .30, .36], [0, .50, .28], [0, .58, .36], [0, .52, .44]], [.075, .055, .05, .06, .035], 7, ['#ff7ab8', '#ff7ab8', '#ff8ec4', '#ff8ec4', INK], VINYL); });
  const still = add(k);
  // the weather, and it is only over there
  const c = new Kit(12); for (const [x, y, z, s] of [[-.75, 0, .1, .42], [-.25, .14, -.1, .56], [.35, .10, .1, .60], [.9, 0, -.05, .46], [.1, -.06, .45, .44], [.5, -.02, -.5, .46], [-.4, -.05, -.45, .40], [1.25, -.08, .15, .30], [-1.1, -.08, .0, .26]]) c.rock(x, y, z, s, s * .66, s, '#6d6a92', SOFT, 2, .05); const cloud = add(c, 1);
  const r = new Kit(13); r.col('#bfe8ff'); for (let i = 0; i < 110; i++) { const x = (r.rnd() - .5) * 2.5, z = (r.rnd() - .5) * 2.6, H = 3.1, u = r.rnd(), at = r.n; for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) r.v(x + a * .018 + b * .03, H - b * -.24 - .1, z, 0, 0, 1, RAIN, u, H); r.i.push(at, at + 1, at + 2, at, at + 2, at + 3); } const rain = add(r, 0); rain.geometry.boundingSphere.radius = 5;
  return { still, move: [cloud, rain], tick(h, on, wide) {
    // sunny on one side, neon in the rain on the other: that is how it stands. Now and then the weather comes over, and thinks better of it
    const u = h % 8.4, s = ease(3.3, 4.1, u) * ease(6.6, 5.8, u) * on * (1 - wide); U.uWipe.value = -2.6 * s; cloud.position.set(mix(1.56, -.10, s), 3.72 + .05 * sin(h * 1.3), mix(-.72, -.2, s)); cloud.scale.set(mix(.70, 1.2, s), mix(.72, .9, s), mix(.70, 1, s)); cloud.rotation.y = .05 * sin(h * .7); rain.position.set(mix(1.36, -.05, s), .0, .1); rain.scale.set(mix(.66, 1.5, s), 1, 1);
  } };
}

// ── 7. VENICE ──────────────────────────────────────────────────────────────
function lagoon(add, puff) {
  const k = new Kit(71), w = z => .74 + .3 * ease(-1.8, 1.8, z); k.night = true;
  plot(k, '#ffb03a', { cx: z => 0, w: z => w(z) * 1.05, bank: .14, grass: ['#b8a08c', '#a8927e', '#c4ae98'], sand: '#a8927e', water: '#2478b0', second: '#8a2a5a' });
  const MARBLE = '#f4ead6', GOLD = '#ffcf4a', LIT = '#ffc25a', P = [['#d98a6a', 1.7], ['#e8c48a', 2.05], ['#c9756a', 1.6], ['#d9a48c', 2.1], ['#c2604e', 1.85], ['#d4a24e', 1.55]];
  // a palace: rows of pointed windows with the lamps on behind them, and a flat white hem
  const palace = (k, x, z, ry, W, h, c) => k.in(x, 0, z, ry, k => { const D = .33, H = W / 2; k.box(-H, -.1, -D, H, h, D, c, FLAT, .7, 't'); k.box(-H - .03, h, -D - .03, H + .03, h + .07, D + .05, MARBLE); k.box(-H, h + .07, -D, H, h + .16, D - .05, '#a8583e', SOFT, .8);
    for (let f = 0; f < (h > 1.8 ? 2 : 1); f++) { const y = .72 + f * .62; k.box(-H + .06, y - .06, D, H - .06, y, D + .07, MARBLE); for (let i = 0; i < 4; i++) { const a = -H + .1 + i * (W - .2) / 4, e = a + (W - .2) / 4 - .03, m = (a + e) / 2; k.quad([a, y, D + .03], [e, y, D + .03], [e, y + .26, D + .03], [a, y + .26, D + .03], (i + f) % 4 === 1 ? '#ff9a4a' : LIT, GLOW); k.tri([a, y + .26, D + .03], [e, y + .26, D + .03], [m, y + .42, D + .03], LIT, GLOW); k.box(e, y, D, e + .03, y + .34, D + .06, MARBLE); } k.box(-H + .06, y + .43, D, H - .06, y + .47, D + .05, MARBLE); }
    k.box(-.10, 0, D - .01, .10, .44, D + .03, '#1f4a5a', WALL); });
  P.forEach(([c, h], i) => { const s = i % 2 ? 1 : -1, r = i / 2 | 0; palace(k, s * (1.9 - r * .22), 1.0 - r * .86, -s * 1.12, .8, h, c); });
  // the bell tower, the domes, and the bridge you go under
  k.in(.98, 0, -1.72, .2, k => { k.box(-.22, 0, -.22, .22, 2.5, .22, '#c9604a', FLAT, .8); k.box(-.27, 2.5, -.27, .27, 2.6, .27, MARBLE); k.box(-.18, 2.6, -.18, .18, 2.94, .18, LIT, GLOW); for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(a * .19 - .035, 2.6, b * .19 - .035, a * .19 + .035, 2.94, b * .19 + .035, MARBLE); k.box(-.26, 2.94, -.26, .26, 3.02, .26, MARBLE); k.in(0, 3.02, 0, PI / 4, k => k.cone(0, 0, 0, .33, .8, 4, '#3f8f86', FLAT)); k.egg(0, 3.86, 0, .05, .05, .05, GOLD, GLOSS, 7, 5); });
  k.in(-.42, 0, -1.85, .1, k => { k.box(-.82, 0, -.3, .82, 1.1, .3, MARBLE, FLAT, .8); for (const x of [-.52, 0, .52]) { k.quad([x - .15, .1, .31], [x + .15, .1, .31], [x + .15, .55, .31], [x - .15, .55, .31], LIT, GLOW); k.tri([x - .15, .55, .31], [x + .15, .55, .31], [x, .8, .31], LIT, GLOW); } for (const [x, r, y] of [[0, .46, 1.32], [-.56, .29, 1.2], [.56, .29, 1.2]]) { k.cyl(x, 1.08, 0, r * .92, r * .92, y - 1.08, 14, MARBLE); k.egg(x, y, 0, r, r * 1.05, r, '#8fbab8', SOFT, 14, 8); k.cyl(x, y + r, 0, r * .16, r * .12, r * .3, 7, MARBLE); k.egg(x, y + r * 1.42, 0, r * .12, r * .12, r * .12, GOLD, GLOSS, 7, 5); } });
  { const z = .28, W = w(z) + .3, n = 14, y = t => .62 + .5 * (1 - t * t), u = t => .2 + .74 * Math.sqrt(Math.max(0, 1 - (t / .84) ** 2)); for (let i = 0; i < n; i++) { const a = -1 + 2 * i / n, b = -1 + 2 * (i + 1) / n, la = Math.abs(a) > .84 ? 0 : u(a) , lb = Math.abs(b) > .84 ? 0 : u(b); for (const s of [1, -1]) { const Z = z + s * .24, q = [[a * W, la, Z], [b * W, lb, Z], [b * W, y(b), Z], [a * W, y(a), Z]]; k.quad(...(s > 0 ? q : [q[1], q[0], q[3], q[2]]), '#e0d2ba', BLOCKS); const r = [[a * W, y(a) + .14, Z + s * .02], [b * W, y(b) + .14, Z + s * .02], [b * W, y(b) + .19, Z + s * .02], [a * W, y(a) + .19, Z + s * .02]]; k.quad(...(s > 0 ? r : [r[1], r[0], r[3], r[2]]), MARBLE); k.box(a * W - .018, y(a), Z - .02, a * W + .018, y(a) + .16, Z + .02, MARBLE); }
      k.quad([a * W, y(a), z + .24], [b * W, y(b), z + .24], [b * W, y(b), z - .24], [a * W, y(a), z - .24], '#c9b494'); k.quad([b * W, lb, z + .24], [a * W, la, z + .24], [a * W, la, z - .24], [b * W, lb, z - .24], '#8a7868'); } for (const s of [-1, 1]) { k.pole([s * W * .5, y(.5), z + .26], [s * W * .5, y(.5) + .5, z + .26], .016, .016, INK, SOFT, 5); k.egg(s * W * .5, y(.5) + .56, z + .26, .07, .09, .07, LIT, GLOW, 8, 6); } }
  for (const [x, z, c] of [[-1.02, 1.5, '#d9304a'], [-.86, 1.72, '#2f6fc0'], [1.06, 1.36, '#2c9a6a'], [.96, -.5, '#d9304a'], [-.94, -.42, '#2f6fc0']]) { for (let i = 0; i < 6; i++) k.cyl(x, i * .13, z, .04, .04, .131, 7, i % 2 ? c : '#fbf1dc', SOFT, i === 5); k.egg(x, .82, z, .06, .06, .06, GOLD, GLOSS, 7, 5); }
  for (const z of [1.25, -.62]) { const X = 1.6, n = 12, S = i => { const f = i / n; return [mix(-X, X, f), 1.5 - .34 * 4 * f * (1 - f), z]; }; for (let i = 0; i < n; i++) { k.pole(S(i), S(i + 1), .008, .008, INK, SOFT, 3, false); if (i) k.egg(S(i)[0], S(i)[1] - .08, z, .05, .065, .05, ['#ffb03a', '#ff7a5a', '#ffe08a'][i % 3], GLOW, 7, 5); } }
  floater(k, .42, .03, 1.55, .25, '#ff5fa2', '#a56042', '#ffcf4a', -.4);
  const still = add(k), g = new Kit(72);
  // the gondola, and the man who has never once fallen in
  { const n = 12, Q = i => { const f = i / n; return [mix(.62, -.62, f), .125 * sin(PI * mix(.06, .94, f)) ** .8, .12 + 1.7 * Math.abs(f - .5) ** 3]; }; for (let i = 0; i < n; i++) { const [z0, w0, y0] = Q(i), [z1, w1, y1] = Q(i + 1); for (const s of [-1, 1]) { const q = [[s * w0 * .4, 0, z0], [s * w1 * .4, 0, z1], [s * w1, y1, z1], [s * w0, y0, z0]]; g.quad(...(s > 0 ? q : [q[1], q[0], q[3], q[2]]), '#1c1a22', GLOSS); } g.quad([-w0, y0 - .01, z0], [w0, y0 - .01, z0], [w1, y1 - .01, z1], [-w1, y1 - .01, z1], i > 2 && i < 9 ? '#a82a40' : '#1c1a22'); }
    g.box(-.012, .22, -.68, .012, .5, -.62, '#dfe6ee', GLOSS); g.box(-.012, .4, -.76, .012, .5, -.66, '#dfe6ee', GLOSS); g.box(-.1, .1, .02, .1, .26, .1, '#d9304a', VINYL); g.pole([0, .14, .4], [0, .44, .4], .075, .06, '#fbf1dc', SOFT, 8); for (const y of [.22, .3, .38]) g.cyl(0, y, .4, .078, .075, .03, 9, '#d9304a'); g.egg(0, .54, .4, .075, .08, .075, '#e8b088', SOFT, 10, 7); g.cyl(0, .59, .4, .14, .14, .015, 12, '#f0d08a'); g.cyl(0, .6, .4, .075, .075, .06, 10, '#f0d08a'); g.pole([.08, .5, .36], [.3, -.08, .62], .012, .012, '#9a6a3c', SOFT, 5); }
  const boat = add(g, 1), sky = [['#ff5a7a', -.9, 3.5, -1.3], ['#ffd24a', .3, 4.0, -1.6], ['#5fe0ff', 1.5, 3.4, -1.2]].map(([c, x, y, z], j) => { const f = new Kit(73 + j); for (let i = 0; i < 26; i++) { const u = 1 - 2 * (i + .5) / 26, a = i * 2.4, l = Math.sqrt(1 - u * u), d = [cos(a) * l, u, sin(a) * l]; f.pole(d.map(v => v * .62), d.map(v => v * .95), .006, .022, i % 3 ? c : '#fff0c0', GLOW, 4); } const m = add(f, 0); m.position.set(x, y, z); return m; });
  return { still, move: [boat, ...sky], tick(h, on) {
    const u = (h / 9) % 1; boat.position.set(.16 * sin(u * TAU * 2), .06 + .02 * sin(h * 2.1), mix(-1.55, 1.95, u)); boat.rotation.set(.02 * sin(h * 1.7), PI + .2 * cos(u * TAU * 2), .05 * sin(h * 1.3)); boat.scale.setScalar(Math.max(.001, ease(0, .08, u) * ease(1, .92, u)));
    sky.forEach((m, j) => { const v = (h / 3.3 + j * .37) % 1; m.scale.setScalar(Math.max(.001, .72 * (1 - (1 - clamp(v / .4, 0, 1)) ** 3) * ease(.72, .5, v))); m.rotation.y = j + v * .4; });
  } };
}

// ── 8. THE BIG FALLS ───────────────────────────────────────────────────────
function falls(add, puff, extra) {
  const k = new Kit(61), cx = z => 0, w = z => .98 + .12 * z; plot(k, '#5fe08a', { cx, w, bank: .28, hill: (x, z) => .2 * ease(.3, -1, z), grass: ['#4f9a3c', '#5cab44', '#448c38'], sand: '#7a7468', water: '#1aa6a0', bed: '#2a6a6c', second: CREAM });
  const Cz = -.30, top = 3.05, A0 = 1.36, S = (a, r, y) => [sin(a) * r * 1.10, y, Cz + cos(a) * r];
  // the horseshoe: rock behind the water, water over the lip
  const wallN = 26; for (let i = 0; i < wallN; i++) { const a = PI - A0 * 1.42 + i / (wallN - 1) * A0 * 2.84, side = Math.abs(a - PI) / A0, out = side > 1, h = out ? top * (1.02 - .55 * (side - 1) / .42) + (i % 3) * .12 : top - .16, r = 1.55 + (i % 2) * .10 + (out ? .02 : .10); const [x, , z] = S(a, r, 0); k.in(x, -.1, z, a + PI + (k.rnd() - .5) * .3, k => { let y = 0; const n = 3 + (i % 2); for (let j = 0; j < n; j++) { const H = h / n, q = .27 - j * .012 + k.rnd() * .03; k.lathe([[q * .96, y], [q * 1.06, y + H * .5], [q, y + H * .93], [q * .82, y + H]], 6, ['#6a5f5c', '#7a6e66', '#5c5452'][(i + j) % 3], FLAT, { a0: k.rnd() * .5, wob: .16 }); y += H; } }); if (out) k.rock(x, h - .02, z, .36, .14, .34, '#4f9a3c', LEAF, 1); }
  const at = k.n, NA = 34, prof = [[1.78, top + .0, 0], [1.52, top - .01, .04], [1.36, top - .06, .09], [1.25, top - .30, .18], [1.20, top - .9, .38], [1.17, top - 1.7, .64], [1.13, .55, .86], [1.05, .06, 1.0]]; k.col('#25b8c0'); for (const [r, y, f] of prof) for (let i = 0; i <= NA; i++) { const a = PI - A0 + i / NA * A0 * 2, q = r + .035 * sin(i * 1.9) * (f > .1 ? 1 : 0); const p = S(a, q, y); k.v(...p, 0, 0, 1, FALLS, f, a * 1.5); } for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < NA; i++) { const a = at + j * (NA + 1) + i, b = a + NA + 1; k.i.push(a, a + 1, b + 1, a, b + 1, b); }
  for (const [a, s] of [[PI - .52, .20], [PI + .70, .17]]) { const [x, , z] = S(a, 1.36, 0); k.rock(x, top + .02, z, s * 1.1, s * 1.5, s, '#6a5f5c', FLAT, 1); k.rock(x, top + s * 1.1, z, s * .8, s * .5, s * .8, '#5cab44', LEAF, 0); k.box(x - .03, top - .9, z + .08, x + .06, top, z + .14, '#5c5452'); }
  // up top: the river it all comes from, and jungle
  for (let i = 0; i < 17; i++) { const a = PI - 1.75 + i / 16 * 3.5, r = 1.98 + (i % 3) * .10, [x, , z] = S(a, r, 0), h = top - .18 - Math.max(0, Math.abs(a - PI) - 1.36) * 3; if (z < -.4 && hyp(x, z) < 2.75) { k.rock(x * .94, h, z * .94, .36, .30, .32, ['#2f7a3a', '#4f9a3c', '#3a8a40'][i % 3], LEAF, 1); if (i % 2 === 0) palm(k, x * .92, z * .92, .85 + (i % 4) * .12, .15, h, i); } }
  k.lathe([[1.75, 0], [.6, 0]], 20, '#25b8c0', FALLS, { z: Cz, y: -9 });
  for (const [x, z, s] of [[-1.25, 1.0, .30], [1.32, .85, .32], [-1.45, .35, .34], [1.5, .2, .30], [-1.1, 1.65, .2], [1.2, 1.6, .24], [.62, .62, .15], [-.55, .8, .13]]) k.rock(x, .12, z, s, s * .8, s, '#6a605c', FLAT, 1); for (const [x, z, s] of [[-1.75, 1.05, .6], [1.8, 1.0, .6], [-1.95, .35, .55], [2.0, .3, .55], [-1.5, 1.7, .5], [1.6, 1.62, .5]]) fern(k, x, z, s, .22); palm(k, -2.0, .85, 1.3, .2, .2, 3); palm(k, 2.05, .75, 1.15, .22, .2, .6);
  puff(0, .18, -.35, { n: 22, v: [0, .34, .30], life: 3.4, r: [.30, .80], a: .72, c: '#ffffff', e: .35, spread: [.95, .1, .5] }); puff(0, .10, -.1, { n: 10, v: [0, .10, .18], life: 2.4, r: [.2, .42], a: .8, c: '#ffffff', e: .4, spread: [.9, .04, .3] });
  floater(k, -.45, .03, 1.75, .24, '#35b6ff', '#de8f7a', '#ffd23f', .4); const still = add(k), t = new Kit(2); floater(t, 0, 0, 0, .40, '#ff5fa2', '#da8d68', '#e1bd79', 0); const over = add(t, 1), sp = new Kit(4); crown(sp); const spl = add(sp, 0);
  // the rainbow
  const g = new THREE.BufferGeometry(), P = [], C = [], I = [], cs = ['#ff3b5c', '#ff9a2e', '#ffe23d', '#4fe07a', '#38b6ff', '#8a62ff'], q = new THREE.Color(), n = 40; cs.forEach((c, b) => { q.set(c); const o = P.length / 3; for (let i = 0; i <= n; i++) { const a = PI * i / n, fa = Math.min(1, sin(a) * 2.6); for (const e of [0, 1]) { const r = 1.72 - (b + e) * .075; P.push(cos(a) * r, sin(a) * r * 1.12, 0); C.push(q.r, q.g, q.b, fa); } if (i) { const j = o + i * 2; I.push(j - 2, j - 1, j, j - 1, j + 1, j); } } }); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); g.setIndex(I);
  const bow = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .8, depthWrite: false, side: THREE.DoubleSide })); bow.renderOrder = 5; bow.position.set(.05, .1, .62); bow.rotation.set(-.10, .16, 0); extra(bow);
  return { still, move: [over, spl, bow], tick(h, on) {
    const T = 5.6, u = (h % T) / T; let x = .06, y, z, rx = 0, vis = 1; if (u < .22) { const f = u / .22; z = mix(-2.05, -1.62, f); y = top + .03 + .02 * sin(h * 6); vis = ease(0, .3, f); } else if (u < .50) { const f = (u - .22) / .28; z = mix(-1.62, -.95, 1 - (1 - f) ** 2); y = mix(top + .03, .0, f * f); rx = f * 5.6; } else if (u < .60) { const f = (u - .5) / .1; z = mix(-.95, -.55, f); y = -.35 * sin(f * PI); rx = 5.6 + f * .68; } else { const f = (u - .6) / .4; z = mix(-.55, 1.95, f); y = .05 + .16 * Math.exp(-f * 5) * sin(f * 26); x = .06 + .3 * sin(f * 4); vis = ease(1, .92, f); }
    over.position.set(x, y, z); over.rotation.set(rx, .25 * sin(h * 2), .12 * sin(h * 3)); over.scale.setScalar(Math.max(.001, vis)); const s = ease(.49, .54, u) * ease(.74, .55, u); spl.visible = s > .02; spl.position.set(.06, .04, -.78); spl.scale.set(.6 + .5 * (1 - s), .05 + s * .95, .6 + .5 * (1 - s));
    bow.material.opacity = mix(.42, .86, on) * (.86 + .14 * sin(h * 1.4)); const g = mix(.9, 1, on); bow.scale.set(g, g, g);
  } };
}

// ── WHITEWATER CANYON ──────────────────────────────────────────────────────
// five beds of rock, laid down flat and at the same height in every column, each standing out or cut back from the last
const BEDS = [['#8a2f1e', 1.20], ['#c4502a', 1.04], ['#f08a3a', 1.13], ['#ffdca4', .98], ['#d8602c', 1.08], ['#96361f', .96], ['#f2964a', 1.05], ['#ffe2b0', .97]], BED = .40;
function butte(k, x, z, r, h, y = 0, trees = 0) {
  k.in(x, y, z, 0, k => { const n = 11, wb = Array.from({ length: n }, (_, i) => (i % 3 === 1 ? .82 : 1.02) + k.rnd() * .20), turn = k.rnd() * 6, N = Math.max(2, Math.round(h / BED)), row = (R, Y, j, sh) => { const at = k.n; for (let i = 0; i <= n; i++) { const a = turn + i / n * TAU, e = r * R * wb[i % n] * (1 + (hash_(i % n, j, x) - .5) * .10); k.v(sin(a) * e, Y, cos(a) * e, 0, 1, 0, FLAT, 0, 0, sh); } return at; }, join = (a, b) => { for (let i = 0; i < n; i++) k.i.push(a + i, a + i + 1, b + i + 1, a + i, b + i + 1, b + i); };
    for (let j = 0; j < N; j++) { const last = j === N - 1, [c, R] = last ? ['#ffe2b0', 1.10] : BEDS[j % BEDS.length], taper = 1 - .16 * j / N, y0 = j * h / N, y1 = (j + 1) * h / N; k.col(c); const a = row(R * taper, y0 - .02, j, .74), b = row(R * taper * .99, y1 - .05, j, 1.02), d = row(R * taper * .93, y1, j, 1.12), e = row(last ? .001 : .4, last ? y1 + .04 : y1, j, 1.08); join(a, b); join(b, d); join(d, e); }
    for (let i = 0; i < 3; i++) { const a = i * 2.2 + x; k.rock(sin(a) * r * .5, h + .03, cos(a) * r * .5, r * .30, .08, r * .27, '#7d9a4a', LEAF, 0); }
    for (let i = 0; i < trees; i++) { const a = i * 2.3 + x, e = r * .42; spruce(k, sin(a) * e, cos(a) * e, .50 + k.rnd() * .25, h, ['#2c5a3a', '#3a6d42', '#336440']); } });
}
const hash_ = (a, b, c) => { const v = Math.sin(a * 12.9 + b * 78.2 + c * 37.7) * 43758.5; return v - Math.floor(v); };
function canyon(add, puff) {
  const k = new Kit(71), cx = z => .16 * sin(z * 1.5), w = z => .62 + .22 * ease(-.4, 1.8, z), level = z => WET + 1.05 * ease(-.10, -1.05, z);
  plot(k, '#ffd23f', { cx, w, bank: .22, grass: ['#d9803e', '#cf7234', '#e08c48'], sand: '#a8643a', water: '#1a9c96', bed: '#5a4a44', level, second: '#ff5fa2' });
  for (const [x, z, r, h, t] of [[-1.42, -.95, .72, 2.65, 2], [-1.75, .10, .62, 1.95, 1], [-1.35, -1.85, .50, 2.25, 1], [-1.92, .95, .46, 1.15, 1], [1.45, -.85, .70, 2.85, 2], [1.72, .22, .60, 1.7, 1], [1.12, -1.85, .52, 2.4, 1], [1.95, 1.05, .42, 1.0, 0], [-1.32, 1.55, .30, .62, 0], [1.42, 1.62, .32, .72, 0], [-.98, -.38, .36, 1.75, 0], [1.02, -.28, .34, 1.5, 0]]) butte(k, x, z, r, h, .0, t);
  // four boulders that fell in and did not make it to the bottom
  for (const [x, y, z, sx, sy, sz, c] of [[-.40, 1.80, -.44, .47, .42, .44, '#c9b294'], [.38, 1.92, -.50, .43, .40, .42, '#a8907a'], [.02, 2.30, -.50, .34, .30, .32, '#dcc6a4'], [.03, 1.50, -.28, .25, .22, .24, '#8e7a6a']]) k.rock(x, y, z, sx, sy, sz, c, FLAT, 1, .15);
  // the white of the fall behind them
  { const at = k.n, m = 12, q = 6; k.col('#4fc4c0'); for (let j = 0; j <= m; j++) for (let i = 0; i <= q; i++) { const f = j / m, z = mix(-1.10, .02, f), x = mix(-.58, .58, i / q); k.v(cx(z) + x, level(z) + .035 + .03 * cos(x * 2.4), z, 0, 1, 0, FALLS, f, x * 2.6); } for (let j = 0; j < m; j++) for (let i = 0; i < q; i++) { const a = at + j * (q + 1) + i, b = a + q + 1; k.i.push(a, b, b + 1, a, b + 1, a + 1); } }
  // the tree that came down across the gap, with what grows on it
  k.sweep([[-1.25, 2.52, -1.02], [-.4, 2.62, -.98], [.5, 2.60, -.98], [1.35, 2.74, -.94]], [.17, .15, .14, .12], 8, '#7a4a30', BARK); for (const [x, l] of [[-.72, .62], [-.50, .40], [-.12, .30], [.30, .42], [.62, .70], [.84, .46]]) { k.sweep([[x, 2.66, -.84], [x + .03, 2.60 - l * .5, -.80], [x - .02, 2.60 - l, -.82]], [.030, .026, .012], 5, '#4f9a3c', LEAF, false); for (let i = 0; i < 3; i++) k.egg(x + (i % 2 ? .05 : -.05), 2.56 - l * (.25 + i * .28), -.80, .065, .045, .03, i % 2 ? '#6fb848' : '#4f9a3c', LEAF, 5, 4); }
  k.rock(-.15, 2.76, -.98, .34, .07, .15, '#6fa23c', LEAF, 1); k.rock(.72, 2.78, -.96, .24, .06, .13, '#6fa23c', LEAF, 1);
  // and the sign nobody reads
  k.in(1.06, .16, 1.12, -.22, k => { k.pole([0, -.1, 0], [0, .62, 0], .040, .036, '#6a4a34', SOFT, 6); k.in(0, .86, .03, 0, k => { k.box(-.27, -.27, -.03, .27, .27, .0, INK); k.box(-.235, -.235, -.02, .235, .235, .022, '#ffd21f', WHITE); }, 1, 0, PI / 4); k.slab([[-.045, .82], [.045, .82], [.062, 1.06], [-.062, 1.06]], .05, .075, INK); k.box(-.045, .69, .05, .045, .77, .075, INK); });
  for (const [x, z, s] of [[-.45, .28, .20], [.42, .52, .17], [-.55, 1.15, .16], [.60, 1.35, .2], [.12, -.05, .13]]) { k.rock(cx(z) + x, .1 + level(z) - WET, z, s, s * .85, s, '#8a5a48', FLAT, 1); k.rock(cx(z) + x, .05 + level(z) - WET, z + s * .9, s * 1.05, .05, s * .7, '#ffffff', WHITE, 1, .3); }
  for (let i = 0; i < 9; i++) k.rock(cx(.05) - .52 + i * .13, .10 + (i % 3) * .03, .06 + (i % 2) * .12, .12, .09, .12, '#f4ffff', WHITE, 1, .25);
  puff(0, .22, .1, { n: 9, v: [0, .28, .25], life: 1.9, r: [.12, .42], a: .7, c: '#ffffff', e: .3, spread: [.45, .05, .2] }); floater(k, cx(1.75) - .15, .03, 1.78, .25, '#35b6ff', '#a56042', '#ffffff', .2);
  const still = add(k), c = new Kit(14); for (const [x, y, z, s] of [[-1.0, 0, .1, .44], [-.42, .16, -.05, .62], [.28, .20, .05, .70], [.95, .05, -.05, .54], [0, -.04, .5, .48], [.6, -.02, .42, .42], [-.6, -.04, -.45, .44], [1.45, -.06, .1, .34], [-1.45, -.06, .05, .30], [.35, .0, -.5, .5]]) c.rock(x, y, z, s, s * .62, s, '#4d5270', SOFT, 2, .05); const cloud = add(c, 1);
  const b = new Kit(15), Z = [[.05, 0], [-.16, -.42], [.03, -.40], [-.12, -.80], [.06, -.78], [-.10, -1.30]]; for (let i = 0; i < 5; i++) b.sweep([[Z[i][0], Z[i][1], 0], [Z[i + 1][0], Z[i + 1][1], 0]], [.055 - i * .008, .047 - i * .009], 5, '#fff27a', GLOW); const bolt = add(b, 0);
  const t = new Kit(2); floater(t, 0, 0, 0, .36, '#ff5fa2', '#da8d68', '#e1bd79', 0); const ride = add(t, 1);
  return { still, move: [cloud, bolt, ride], tick(h, on) {
    cloud.position.set(.1 + .12 * sin(h * .5), 3.42 + .05 * sin(h * 1.1), -1.0); cloud.rotation.y = .06 * sin(h * .4); const f = h % 3.7, fl = on * (f < .10 || f > .18 && f < .30 ? 1 : f < .5 ? .3 : 0); bolt.visible = fl > .5; bolt.position.set(-.55 + (Math.floor(h / 3.7) % 2) * 1.3, 3.25, -.6); this.flash = fl;
    const T = 4.4, u = (h / T + .1) % 1, z = mix(-2.1, 2.2, u), y = level(z), dy = (level(z + .05) - level(z - .05)) / .1; ride.position.set(cx(z) + .08 * sin(u * 14), y + .04 + .07 * Math.abs(sin(u * 30)) * ease(.35, .5, u) * ease(.85, .6, u), z); ride.rotation.set(Math.atan(-dy) * .9 + .1 * sin(h * 7), .5 * sin(u * 9), .12 * sin(h * 6)); ride.scale.setScalar(Math.max(.001, ease(0, .07, u) * ease(1, .93, u)));
  } };
}

// ── the two short ones ─────────────────────────────────────────────────────
function original(add) {
  const k = new Kit(81), cx = z => .40 * sin(z * 1.3), w = z => .86; plot(k, '#ff9a4d', { cx, w, bank: .28, hill: (x, z) => .5 * ease(1.1, 2.1, Math.abs(x)) * ease(1.6, -.6, z), grass: ['#7cc05a', '#8ccc62', '#6eb250'], sand: '#e8c88a', water: '#1fb3b8', bed: '#3f7a78' });
  for (const [x, z, h] of [[-1.75, -.7, 2.0], [-1.35, -1.5, 2.4], [-2.05, .3, 1.6], [1.5, -1.45, 2.3], [1.95, -.5, 1.9], [-.35, -2.25, 1.8], [.85, -2.0, 2.2], [2.1, .55, 1.4], [-1.9, 1.15, 1.2]]) spruce(k, x, z, h, .42, ['#2f8a5c', '#3a9a5e', '#4aac62']);
  for (const [x, z, s] of [[-1.25, 1.3, .3], [1.45, 1.0, .34], [1.2, -.35, .26], [-1.15, -.3, .28], [.98, 1.8, .2]]) k.rock(x, .2, z, s, s * .75, s, '#b9a08c', FLAT, 1);
  k.in(1.55, .3, .55, -.35, k => { for (const s of [-1, 1]) k.pole([s * .32, -.1, 0], [s * .32, .78, 0], .045, .04, '#8a5a34', SOFT, 6); k.box(-.48, .36, .03, .48, .80, .09, '#ffcf4a', PLANK); k.slab([[-.24, .50], [.06, .50], [.06, .42], [.28, .58], [.06, .74], [.06, .66], [-.24, .66]], .09, .115, '#ff5a4d', SOFT); });
  floater(k, cx(-1.2), .03, -1.15, .36, '#35b6ff', '#a56042', '#64798b', .3); const still = add(k), d = new Kit(7), Y = '#ffd21f'; d.egg(0, .36, -.05, .56, .42, .70, Y, VINYL, 18, 12); d.sweep([[0, .5, -.55], [0, .72, -.82], [0, .92, -.90]], [.28, .16, .02], 9, Y, VINYL); d.egg(0, 1.02, .34, .37, .36, .36, Y, VINYL, 16, 11); d.egg(0, .95, .74, .20, .065, .19, '#ff7a1a', VINYL, 11, 7); d.egg(0, .88, .70, .16, .05, .15, '#e8600f', VINYL, 10, 6); for (const s of [-1, 1]) { d.egg(s * .50, .44, -.10, .12, .24, .40, '#ffc400', VINYL, 10, 8); eye(d, s * .17, 1.12, .62, .095, s * .3, [-s * .2, 0]); } const duck = add(d, 1);
  return { still, move: [duck], tick(h) { duck.position.set(cx(.62) - .05, .02 + .06 * sin(h * 2.4), .62 + .12 * sin(h * .8)); duck.rotation.set(.07 * sin(h * 2.4 + 1), .35 + .55 * sin(h * .7), .10 * sin(h * 1.9)); const s = 1 + .035 * sin(h * 4.8); duck.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s)); } };
}
function dam(add, puff) {
  const k = new Kit(91), cx = z => .05 * z, w = z => 1.12, level = z => z < -.62 ? 1.92 : WET; plot(k, '#ff3b4e', { cx, w, bank: .3, hill: (x, z) => 1.9 * ease(1.15, 1.9, Math.abs(x)) * ease(1.4, -.5, z), grass: ['#6f9a52', '#7fa85c', '#628c4a'], sand: '#8d8278', water: '#2f9fa8', bed: '#4a5a5a', second: '#ffd23f' });
  const N = 14, A = i => -1 + 2 * i / N, X = i => A(i) * 1.62, Zf = i => -.62 - .42 * (1 - A(i) ** 2), H = 2.05; for (let i = 0; i < N; i++) { const a = [X(i), Zf(i)], b = [X(i + 1), Zf(i + 1)], hole = i > 5 && i < 9, y1 = hole ? H - .62 - (i === 7 ? .28 : 0) : H; k.quad([a[0], -.1, a[1] + .34], [b[0], -.1, b[1] + .34], [b[0], y1, b[1] + .05], [a[0], y1, a[1] + .05], '#d9d5cc', BLOCKS, [a[0] * 1.2, 0, b[0] * 1.2, y1 * .8]); k.quad([a[0], y1, a[1] + .05], [b[0], y1, b[1] + .05], [b[0], y1, b[1] - .16], [a[0], y1, a[1] - .16], '#efece4'); k.quad([a[0], y1 - 1.2, a[1] - .16], [b[0], y1 - 1.2, b[1] - .16], [b[0], y1, b[1] - .16], [a[0], y1, a[1] - .16], '#b4b0a8'); if (!hole) k.box(Math.min(a[0], b[0]), y1, (a[1] + b[1]) / 2 - .02, Math.max(a[0], b[0]), y1 + .16, (a[1] + b[1]) / 2 + .05, i % 2 ? '#2a2a30' : '#ffd21f', WHITE); }
  { const at = k.n; k.col('#2f9fa8'); for (let j = 0; j <= 4; j++) for (let i = 0; i <= 10; i++) { const x = mix(-1.35, 1.35, i / 10), z = mix(-2.15, -.82 - .30 * (1 - (x / 1.62) ** 2), j / 4), r = hyp(x, z); k.v(r > 2.45 ? x * 2.45 / r : x, 1.76, r > 2.45 ? z * 2.45 / r : z, 0, 1, 0, WATER, z * 1.4, x * .5); } for (let j = 0; j < 4; j++) for (let i = 0; i < 10; i++) { const a = at + j * 11 + i, b = a + 11; k.i.push(a, b, b + 1, a, b + 1, a + 1); } }
  // the back of the lake, so it is held in by something
  for (let i = 0; i < 15; i++) { const a = PI - 1.35 + i / 14 * 2.7, r = 2.32; k.rock(sin(a) * r, .95, cos(a) * r, .40, 1.05 + (i % 3) * .10, .38, ['#7a7468', '#8a8274', '#6f9a52'][i % 3], FLAT, 1, .14); }
  // out it comes
  const burst = (x0, x1, y0, reach, z0) => { const at = k.n, n = 9, m = 8; k.col('#38b8c0'); for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const f = j / m, q = i / n - .5, x = mix(x0, x1, i / n) * (1 + f * .55), y = y0 * (1 - f * f) + .08 + .10 * cos(q * PI) * (1 - f * .4), z = z0 + reach * f * (1 + .10 * cos(q * PI)); k.v(x, y, z, 0, 0, 1, FALLS, .05 + f * .95, x * 2.2); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = at + j * (n + 1) + i, b = a + n + 1; k.i.push(a, a + 1, b + 1, a, b + 1, b); } }; burst(-.30, .36, 1.42, 1.55, -1.18); for (const [x, y, r] of [[-.92, 1.0, .55], [.95, .8, .5]]) { k.sweep([[x, y, -.72], [x, y - .05, -.35], [x, y * .55, .02], [x, .1, .22]], [.06, .08, .11, .15], 8, '#eaffff', FALLS); }
  for (const pts of [[[-.36, 1.45], [-.52, 1.1], [-.40, .85], [-.62, .5], [-.55, .2]], [[.42, 1.45], [.62, 1.2], [.50, .9], [.72, .62]]]) for (let i = 0; i < pts.length - 1; i++) { const f = ([x, y]) => [x, y, -.62 - .42 * (1 - (x / 1.62) ** 2) + .35 - .29 * y / H]; k.sweep([f(pts[i]), f(pts[i + 1])], [.035, .028], 4, '#3a3434'); }
  for (let i = 0; i < 12; i++) k.rock(-.62 + i * .115, .12 + (i % 3) * .04, .46 + (i % 2) * .14, .15, .12, .15, '#f4ffff', WHITE, 1, .25); puff(0, .3, .55, { n: 12, v: [0, .5, .3], life: 1.7, r: [.16, .55], a: .75, c: '#ffffff', e: .3, spread: [.6, .08, .15] });
  for (const [x, z, h] of [[-1.9, .55, 1.3], [1.95, .5, 1.4], [-1.55, 1.45, 1.0], [1.6, 1.4, 1.1]]) spruce(k, x, z, h, .5);
  const still = add(k), b = new Kit(3); b.in(0, 0, 0, 0, b => { b.rock(0, 0, 0, .30, .24, .16, '#d9d5cc', FLAT, 1, .2); b.rock(-.5, -.35, .2, .17, .14, .11, '#c9c5bc', FLAT, 1, .2); b.rock(.48, -.25, .25, .15, .13, .10, '#c9c5bc', FLAT, 1, .2); }); const chunk = add(b, 1), t = new Kit(2); floater(t, 0, 0, 0, .40, '#5fe08a', '#de8f7a', '#ffffff', 0); const ride = add(t, 1);
  return { still, move: [chunk, ride], tick(h) { const T = 2.6, u = (h / T) % 1; chunk.position.set(.1, 1.5 + 1.5 * u - 3.2 * u * u, -.85 + 2.3 * u); chunk.rotation.set(u * 5, u * 2, u * 3); chunk.scale.setScalar(Math.max(.001, ease(0, .1, u) * ease(1, .9, u)));
    const v = (h / 3.6) % 1, f = clamp(v / .4, 0, 1), g = clamp((v - .4) / .6, 0, 1); ride.position.set(.04 + .2 * sin(g * 5), v < .4 ? 1.55 * (1 - f * f) + .16 : .10 + .10 * Math.exp(-g * 4) * sin(g * 22), v < .4 ? mix(-1.15, .5, f) : mix(.5, 2.0, g)); ride.rotation.set(v < .4 ? -.2 + f * 1.0 : .15 * sin(g * 18) * (1 - g), v * 3, 0); ride.scale.setScalar(Math.max(.001, ease(0, .06, v) * ease(1, .94, v))); } };
}

// ── the list ───────────────────────────────────────────────────────────────
// light: as daylight.js writes it. dir is where the sun is from the lens: x right, y up, z toward you.
const L = o => ({ si: 3.7, hi: 1.05, dir: [-.62, .66, .52], puff: .8, exp: 1, disc: 0, ...o });
export const TOUR = L({ sun: '#fff0cf', h1: '#bfe4ff', h2: '#8fb0a8', haze: '#c6ecf2', w1: '#2fe0cf', w2: '#0787a6', sky: ['#1f78d8', '#6fc3ee', '#d8f4f2'], cloud: '#ffffff', puff: 1 });
export const STOPS = [
  { id: 'classic', lat: 66, lon: -34, k: .64, build: original, light: L({ sun: '#ffc98a', si: 3.9, h1: '#c3c8ff', h2: '#c08a78', haze: '#ffcfa8', w1: '#3fd0c8', w2: '#1c5f9c', sky: ['#5a62c4', '#e08cae', '#ffd49a'], cloud: '#ffe4cf' }) },
  { id: 'canyon', fit: .92, lat: 26, lon: -108, k: 1, build: canyon, light: L({ sun: '#ffb874', si: 4.2, h1: '#a9b4e0', h2: '#a86a50', haze: '#e8a184', w1: '#36c2b4', w2: '#125a78', sky: ['#2f3c70', '#9a7098', '#ffac74'], cloud: '#8a7a98', puff: 1.25 }) },
  { id: 'dam-break', lat: 60, lon: -90, k: .64, build: dam, light: L({ sun: '#ffe2ae', si: 3.7, h1: '#b4cfe8', h2: '#8a8c84', haze: '#d8d8c8', w1: '#38bcb4', w2: '#0f5c74', sky: ['#4a7ab0', '#a4c0cc', '#ffe0a4'], cloud: '#f0e8dc', puff: 1.1 }) },
  { id: 'vang-vieng', no: 1, fit: .86, lat: 22, lon: 96, k: 1, build: laos, light: L({ sun: '#ffe2b0', si: 4.2, h1: '#c0e4ec', h2: '#b4a878', haze: '#ffe2cc', w1: '#3cdcb0', w2: '#0c7a72', sky: ['#1597b8', '#86dcd0', '#ffcdb4'], cloud: '#fff0e4', puff: .9, dir: [-.58, .42, .70] }) },
  { id: 'west-coast', no: 2, fit: .85, lat: 46, lon: -163, k: 1, build: west, light: L({ sun: '#ffe0c8', si: 3.4, h1: '#c4d8ec', h2: '#8a948c', haze: '#dfe4ea', w1: '#46b8b8', w2: '#1f5f7c', sky: ['#6a96c4', '#b8cfdc', '#ffe6d4'], cloud: '#ffffff', puff: 1.35 }) },
  { id: 'flooded-town', no: 3, fit: .96, lat: 28, lon: -36, k: 1, build: town, light: L({ sun: '#ffd6a0', si: 3.8, h1: '#b0a8f4', h2: '#a47aa4', haze: '#e898c8', w1: '#30ccc8', w2: '#3a3a9c', sky: ['#34308c', '#9a62c8', '#ffa6b4'], cloud: '#ffd0ec', puff: 1, dir: [.32, .62, .70] }) },
  { id: 'kalja-kellunta', no: 4, lat: 52, lon: 22, k: 1, build: kalja, light: L({ sun: '#ffc076', si: 4.3, h1: '#bcc4f4', h2: '#a88a6c', haze: '#ffd2a0', w1: '#35c6b0', w2: '#17607c', sky: ['#6a74cc', '#eda2b0', '#ffd58a'], cloud: '#ffe0c0', disc: 1, dir: [-.80, .46, .42] }) },
  { id: 'dinosaur-valley', no: 5, out: .9, fit: .85, lat: 40, lon: 138, k: 1, build: dinos, light: L({ sun: '#ffa35a', si: 4.4, h1: '#c0a4e4', h2: '#8a6a4c', haze: '#ff9a6a', w1: '#2fb89c', w2: '#2a4a74', sky: ['#3c2a72', '#d8587a', '#ffb052'], cloud: '#ffb48a', puff: 1.05, dir: [-.66, .58, .55] }) },
  { id: 'the-nile', no: 6, lat: 10, lon: 41, k: 1, build: nile, light: L({ sun: '#ffe6a6', si: 4.4, h1: '#a8dcf4', h2: '#d8a468', haze: '#ffeab4', w1: '#2fd8c4', w2: '#0b7a94', sky: ['#1687c8', '#8fd6de', '#ffeeb8'], cloud: '#fffbe8', puff: .45 }) },
  { id: 'venice', no: 7, fit: .9, lat: 5, lon: 3, k: 1, build: lagoon, light: L({ sun: '#ffc48a', si: 3.4, h1: '#a0a8e8', h2: '#a87a6a', haze: '#8a6ab0', w1: '#3a9cc8', w2: '#1c2c74', sky: ['#161c50', '#5a4a9c', '#ff9f80'], cloud: '#c890b8', puff: .8, dir: [.42, .6, .68] }) },
  { id: 'the-big-falls', no: 8, fit: .84, lat: 0, lon: -71, k: 1, build: falls, light: L({ sun: '#fff4d2', si: 3.9, h1: '#b4ecff', h2: '#7cae8c', haze: '#d0fae8', w1: '#32e0c0', w2: '#0a7f94', sky: ['#1880d8', '#74d0f0', '#e6faff'], cloud: '#ffffff', puff: .85 }) },
];
// how the painted river gets from each to the next, round everything else
export const WAY = [[66, -34], [52, -56], [38, -82], [26, -108], [44, -112], [60, -90], [72, -110], [74, 175], [56, 168], [32, 166], [18, 142], [18, 116], [22, 96], [7, 104], [-3, 130], [5, 164], [28, -174], [46, -163], [28, -148], [4, -126], [-16, -104], [-26, -76], [-20, -46], [4, -36], [28, -36], [27, -12], [38, 9], [52, 22], [63, 66], [58, 112], [40, 138], [45, 110], [40, 84], [32, 66], [22, 52], [10, 41], [-3, 32], [0, 17], [5, 3], [-13, -4], [-15, -26], [-9, -48], [0, -71]];
