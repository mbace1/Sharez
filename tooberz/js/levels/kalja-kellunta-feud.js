// KALJA KELLUNTA, the feud. A sauna village and the water birds have not been on speaking terms since spring. Nobody remembers why.
// Everybody here is drawn standing on y = 0 and looking along +z, in soft painted clay. Our own people and our own birds.
import * as THREE from '../../vendor/three.module.min.js';
import { KIND, PI, clamp, mix } from '../look-kit.js?v=26';
const { TRIM, CLAY, WOOD, LOG, BIRCH, CLOTH, PLANK, NEON, STONE, GLASS } = KIND, both = f => { f(-1); f(1); };
const INK = '#2a1d1a', FELT = ['#b9b2a2', '#8c9a5a', '#c98b3c', '#b5553a', '#6f8f9c'];
const glossy = (b, g, f) => { const was = b.gloss; b.gloss = g; f(); b.gloss = was; };

// ── smooth things ──────────────────────────────────────────────────────────
// a curve through these points, this thick at each, all one skin. flat: how thick it is the other way (a feather, a leaf)
const X1 = new THREE.Vector3(), Y1 = new THREE.Vector3(), Z1 = new THREE.Vector3(), Zp = new THREE.Vector3();
const bend = (P, n) => { const o = []; for (let i = 0; i <= n; i++) { const f = i / n * (P.length - 1), k = Math.min(P.length - 2, f | 0), t = f - k, p = P[Math.max(0, k - 1)], q = P[k], r = P[k + 1], s = P[Math.min(P.length - 1, k + 2)]; o.push(p.map((_, j) => .5 * (2 * q[j] + (r[j] - p[j]) * t + (2 * p[j] - 5 * q[j] + 4 * r[j] - s[j]) * t * t + (3 * q[j] - p[j] - 3 * r[j] + s[j]) * t * t * t))); } return o; };
export function noodle(b, P, r, color, o = {}) {
  const n = o.n || 9, m = o.m || (P.length - 1) * 3, Q = bend(P.map((p, i) => [...p, r[i]]), m), flat = o.flat || 1, up = o.up || [0, 0, -1], rings = [];
  X1.set(...up); for (let i = 0; i <= m; i++) { const a = Q[Math.max(0, i - 1)], c = Q[Math.min(m, i + 1)]; Z1.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]).normalize(); X1.addScaledVector(Z1, -X1.dot(Z1)); if (X1.lengthSq() < 1e-6) X1.set(1, 0, 0).addScaledVector(Z1, -Z1.x); X1.normalize(); Y1.crossVectors(Z1, X1); const R = Math.max(.004, Q[i][3]), g = []; for (let k = 0; k < n; k++) { const t = k / n * 2 * PI, u = Math.cos(t) * R * flat, v = Math.sin(t) * R; g.push([Q[i][0] + X1.x * u + Y1.x * v, Q[i][1] + X1.y * u + Y1.y * v, Q[i][2] + X1.z * u + Y1.z * v]); } rings.push(g); }
  b.loft(rings, color, o.kind ?? CLAY); if (o.end !== 0) { const e = Q[m]; if (e[3] > .03 && flat === 1) b.oval(e[0], e[1], e[2], e[3], e[3], e[3], color, o.kind ?? CLAY, n, 6); }
}
// turned on a lathe: [[y, r], ..], all one skin, its seam at the back
export function turned(b, S, color, n = 22, kind = CLAY, m = S.length * 2) { const Q = m ? bend(S, m) : S; b.loft(Q.map(([y, r]) => Array.from({ length: n }, (_, k) => { const a = PI + k / n * 2 * PI; return [Math.sin(a) * r, y, Math.cos(a) * r]; })), color, kind); }

// ── things people hold ─────────────────────────────────────────────────────
/** a birch whisk, its handle at 0 and its leaves up */
export function whisk(b, k = 1) {
  b.move(0, 0, 0, 0, 0, 0, k); b.pole([0, -.12, 0], [0, .34, 0], .05, .06, '#d8b98a', WOOD, 7); b.tor(0, .24, 0, .068, .02, '#f2e4c4', CLAY, PI / 2, 5, 10);
  b.sway({ dir: [.05, 0, .03], from: [0, .3, 0], to: [0, 1.1, 0], hz: 1.3 }, () => { for (let i = 0; i < 11; i++) { const a = i * 2.4, r = .05 + .17 * Math.sqrt(i / 11), y = .50 + .46 * ((i * .37) % 1); b.chunk(Math.cos(a) * r, y, Math.sin(a) * r, .13, .17, .10, ['#5f9a38', '#79b344', '#8fc457'][i % 3], CLAY, .8, 7, 5); } }); b.pop();
}
/** the sauna's own bucket, standing on y = 0 round its middle: r .4, .72 high */
export function bucket(b, full = 1) {
  b.cyl(0, 0, 0, .33, .72, .42, 13, '#d99a56', LOG); b.cyl(0, .10, 0, .352, .19, .366, 13, '#7a4a28', CLAY, false); b.cyl(0, .50, 0, .406, .59, .42, 13, '#7a4a28', CLAY, false);
  both(s => b.box(s * .40 - .05, .62, -.07, s * .40 + .05, .98, .07, '#d99a56', WOOD)); b.pole([-.46, .90, 0], [.46, .90, 0], .04, .04, '#7a4a28', WOOD, 6);
  if (full) glossy(b, 1, () => b.oval(0, .70, 0, .38, .07, .38, '#8fdcea', CLAY, 12, 5));
}

// ── the sauna elves ────────────────────────────────────────────────────────
// Under a metre and a half, two thirds of it hat. The hat is pulled down so far that nobody has ever seen their eyes; the nose finds the way.
// o: hat (colour), beard, towel, grin, bend (which way the hat flops), arms: [[elbow], [hand]] left and right, held(b) at the right hand
export function elf(b, rnd, o = {}) {
  const skin = o.skin || '#f3a27e', hat = o.hat || FELT[0], pink = '#f07a62', w = o.wide || 1, band = o.band || '#b5382c', A = o.arms || [[[-.62, .62, .12], [-.42, .44, .40]], [[.62, .62, .12], [.42, .44, .40]]];
  both(s => { b.chunk(s * .20, .13, .06, .17, .14, .25, '#8d8a86', CLAY, .72, 9, 6); b.tor(s * .20, .25, .01, .125, .035, '#c4bfb4', CLAY, PI / 2, 5, 10); });                       // felt boots, in June
  b.sway({ dir: [.02, .03, 0], from: [0, .2, 0], to: [0, 1.5, 0], hz: o.hz || .8, ph: rnd() }, () => {
    b.chunk(0, .62, 0, .47 * w, .44, .40 * w, skin, CLAY, .84, 16, 11);
    b.cyl(0, .22, 0, .46 * w, .60, .485 * w, 16, o.towel || '#f7f0e2', CLOTH, false); b.cyl(0, .30, 0, .470 * w, .365, .478 * w, 16, o.stripe || '#2f6fb0', CLOTH, false); b.cyl(0, .43, 0, .478 * w, .465, .482 * w, 16, o.stripe || '#2f6fb0', CLOTH, false); b.tor(0, .60, 0, .465 * w, .055, o.towel || '#f7f0e2', CLOTH, PI / 2, 6, 18);
    // the head, and the best nose in the parish
    b.oval(0, 1.02, .04, .37, .33, .35, skin, CLAY, 16, 11); glossy(b, .55, () => b.oval(0, 1.05, .41, .155, .135, .16, pink, CLAY, 12, 9)); both(s => { b.oval(s * .235, .94, .27, .10, .08, .08, '#ee8a70', CLAY, 8, 6); b.oval(s * .37, 1.02, .02, .07, .10, .07, skin, CLAY, 8, 6); });
    if (o.beard) { const c = o.beard; b.oval(0, .78, .23, .29, .28, .19, c, CLAY, 14, 9); for (const [x, y, l] of [[-.16, .62, .20], [0, .54, .24], [.16, .62, .20]]) b.pole([x, y + .1, .27], [x * .7, y - l * .55, .33], .10, .02, c, CLAY, 7); both(s => b.oval(s * .115, .925, .37, .135, .07, .08, c, CLAY, 9, 6)); if (o.grin) b.oval(0, .845, .395, .085, .045, .03, '#6e1f26', CLAY, 8, 6); }
    else { b.oval(0, .845, .335, .135, .075, .045, '#6e1f26', CLAY, 11, 7); b.oval(0, .885, .362, .10, .024, .028, '#fff8ea', CLAY, 8, 5); b.oval(.01, .80, .355, .07, .028, .03, '#f07a78', CLAY, 8, 5); }
    if (o.plait) both(s => { for (let i = 0; i < 4; i++) b.oval(s * (.36 + i * .025), .92 - i * .145, .13 + i * .02, .085, .092, .085, o.plait, CLAY, 8, 6); b.oval(s * .45, .36, .20, .05, .07, .05, band, CLAY, 7, 5); });
    // the hat: thick felt, a rolled brim down on the nose, and it gives up half way
    const q = o.bend ?? .5, P = [[0, 1.14, .01], [0, 1.34, -.01], [q * .10, 1.62, -.03], [q * .32, 1.86, -.05], [q * .62, 1.94, -.05], [q * .86, 1.80, -.03]], R = [.415, .365, .265, .175, .115, .06];
    noodle(b, P, R, hat, { n: 16, end: 0 }); b.tor(0, 1.17, .02, .405, .075, hat, CLAY, PI / 2 + .10, 7, 20); b.cyl(0, 1.25, 0, .408, 1.335, .388, 15, band, CLAY, false); b.oval(...P[5], .075, .085, .075, band, CLAY, 8, 6);
    // arms, with mitts on
    [[-1, A[0]], [1, A[1]]].forEach(([s, [el, ha]]) => { noodle(b, [[s * .38 * w, .80, .02], el, ha], [.12, .105, .085], skin); b.chunk(...ha, .125, .125, .125, o.mitt || skin, CLAY, .8, 9, 7); });
    if (o.held) { b.move(...A[1][1], 0, o.tilt || 0, o.roll || 0); o.held(b); b.pop(); }
  });
}

// ── their star: the stove ──────────────────────────────────────────────────
// KIUAS. Cast iron, wood fired, has been hot since Midsummer 1962 and one day got up. Wool socks, oven gloves. Its feet stay put
// and all the rest leans round y = 1.52, because that is how it throws.
export function stoveFeet(b) {
  both(s => { b.move(s * .40, 0, .06, s * .16); b.pole([0, .86, -.05], [0, .30, 0], .20, .17, '#3f444d', CLAY, 10); b.cyl(0, .20, 0, .225, .52, .205, 12, '#f7efe0', CLOTH, false); b.cyl(0, .40, 0, .226, .465, .22, 12, '#c7412f', CLOTH, false); b.cyl(0, .28, 0, .23, .335, .228, 12, '#c7412f', CLOTH, false); b.tor(0, .52, 0, .20, .045, '#f7efe0', CLOTH, PI / 2, 6, 14); b.chunk(0, .13, .15, .23, .15, .38, '#f7efe0', CLOTH, .74, 11, 8); b.chunk(0, .13, .41, .215, .135, .15, '#c7412f', CLOTH, .8, 9, 7); b.pop(); });
}
/** round its own middle, 0 being where it leans. The stone it carries is `k` big, 1.9 above */
export function stoveBody(b) {
  const iron = '#4a515c', dark = '#343a43', cu = '#d98a4a', y = v => v - 1.52, ring = (h, r, t, c) => b.tor(0, y(h), 0, r, t, c, CLAY, PI / 2, 7, 26);
  glossy(b, .5, () => {
    turned(b, [[y(.62), .56], [y(.66), .66], [y(.92), .79], [y(1.40), .845], [y(1.90), .815], [y(2.25), .74], [y(2.34), .70]], iron, 30);
    ring(.70, .70, .065, dark); ring(2.12, .78, .055, cu); ring(2.34, .74, .085, dark); for (let i = 0; i < 14; i++) { const a = i / 14 * 2 * PI; b.oval(Math.sin(a) * .835, y(2.12), Math.cos(a) * .835, .035, .035, .035, '#f0b070', CLAY, 6, 4); } });
  // the fire door is its mouth: a wide one, and it is enjoying this
  const X = t => Math.sin(t) * .80, Z = t => Math.cos(t) * .80, N = 12, T = i => (i / N - .5) * 1.36, top = i => y(1.42) - .12 * Math.cos(T(i) * 2.0), low = i => y(1.42) - .56 * Math.cos(T(i) * 1.18) ** .8;
  for (let i = 0; i < N; i++) b.quad([X(T(i)) * 1.045, low(i), Z(T(i)) * 1.045], [X(T(i + 1)) * 1.045, low(i + 1), Z(T(i + 1)) * 1.045], [X(T(i + 1)) * 1.045, top(i + 1), Z(T(i + 1)) * 1.045], [X(T(i)) * 1.045, top(i), Z(T(i)) * 1.045], i % 2 ? '#ff8a2e' : '#ffa53a', NEON);
  glossy(b, .7, () => { const P = []; for (let i = 0; i <= N; i++) P.push([X(T(i)) * 1.07, top(i), Z(T(i)) * 1.07]); for (let i = N; i >= 0; i--) P.push([X(T(i)) * 1.07, low(i), Z(T(i)) * 1.07]); P.push(P[0]); b.tube(P, P.map(() => .062), cu, CLAY, 8);
    for (const i of [2, 4, 6, 8, 10]) b.pole([X(T(i)) * 1.07, low(i), Z(T(i)) * 1.07], [X(T(i)) * 1.07, top(i), Z(T(i)) * 1.07], .034, .034, dark, CLAY, 6);
    // two enamel draught dials, half shut: it has seen worse summers
    both(s => { b.move(s * .33, y(1.80), .745, s * .40, -.04); b.oval(0, 0, 0, .215, .215, .085, '#fff4dc', CLAY, 16, 9); b.tor(0, 0, .01, .215, .045, cu, CLAY, 0, 7, 20); b.oval(-s * .03, -.045, .075, .082, .09, .035, INK, CLAY, 10, 7); b.oval(-s * .05 + .03, -.01, .105, .024, .024, .014, '#ffffff', CLAY, 6, 5); b.oval(0, .085, .025, .235, .150, .10, dark, CLAY, 14, 8); b.pop(); });
    // pipe up the back, with an elbow and a hat on
    noodle(b, [[.34, y(2.2), -.42], [.44, y(2.85), -.60], [.90, y(3.30), -.76], [.92, y(3.95), -.78]], [.15, .15, .15, .15], dark, { n: 12, m: 14 }); for (const [p, a] of [[[.40, y(2.55), -.51], .16], [[.90, y(3.6), -.76], .16]]) b.tor(...p, .155, .035, cu, CLAY, PI / 2, 6, 14); b.cyl(.92, y(4.0), -.78, .30, y(4.24), .03, 12, cu, CLAY); });
  // its own stones, red hot underneath
  for (let i = 0; i < 13; i++) { const a = i * 2.4, r = i < 8 ? .54 : .24, h = i < 8 ? 2.42 : 2.56; b.chunk(Math.cos(a) * r, y(h), Math.sin(a) * r, .20, .16, .18, ['#8f8a92', '#7b7780', '#a39da2'][i % 3], CLAY, .7, 8, 6); } b.cyl(0, y(2.36), 0, .68, y(2.42), .62, 16, '#ff7a2c', NEON);
  // arms of pipe, and good thick gloves
  both(s => { noodle(b, [[s * .76, y(1.94), 0], [s * 1.22, y(2.12), .05], [s * 1.12, y(2.78), .08]], [.15, .14, .125], dark, { n: 11, m: 10 }); b.tor(s * 1.10, y(2.74), .08, .14, .05, '#fff4dc', CLOTH, PI / 2, 6, 12); b.chunk(s * 1.00, y(2.98), .08, .19, .25, .23, '#c7412f', CLOTH, .8, 11, 8); b.chunk(s * .92, y(2.92), .28, .09, .12, .10, '#c7412f', CLOTH, .85, 8, 6); });
}
/** the big stone, round 0. Its skin is 1.48 from the middle. It has sat on a stove since breakfast: dark, chipped, and still glowing in the cracks */
export function stone(b) {
  const G = ['#6b5d55', '#786860', '#5f524b', '#83736a']; b.chunk(0, 0, 0, 1.30, 1.28, 1.30, '#b8480f', NEON, .80, 12, 8);
  for (let i = 0; i < 15; i++) { const y = 1 - (i + .5) / 7.5, r = Math.sqrt(1 - y * y), a = i * 2.4, k = .90; b.move(Math.cos(a) * r * k, y * k, Math.sin(a) * r * k, a * 1.7, y, i); b.chunk(0, 0, 0, .74, .54, .72, G[i % 4], CLAY, .42, 8, 6); b.pop(); }
}

// ── the ladle: a tree of a thing on a post, wound back and let go ──────────
export const LADLE = { pivot: [0, 1.0, 0], arm: 1.055 };
export function ladlePost(b) { both(s => { b.pole([s * .62, 0, .55], [s * .24, 1.06, 0], .11, .10, '#b07a46', LOG, 8); b.pole([s * .62, 0, -.65], [s * .24, 1.06, 0], .11, .10, '#b07a46', LOG, 8); }); b.pole([-.42, 1.0, 0], [.42, 1.0, 0], .10, .10, '#7a4a28', WOOD, 8); for (let i = 0; i < 4; i++) b.tor(0, 1.0, 0, .13 + i * .004, .035, '#f2e4c4', CLOTH, 0, 5, 10); }
/** its handle runs down -y and the scoop is up at y = arm */
export function ladle(b) { b.pole([0, -.75, 0], [0, LADLE.arm - .2, 0], .075, .085, '#d9a060', WOOD, 8); b.oval(0, -.78, 0, .12, .12, .12, '#b5382c', CLAY, 8, 6); b.move(0, LADLE.arm - .12, 0); b.cyl(0, 0, .0, .30, .30, .46, 14, '#d9a060', WOOD, false); b.cyl(0, -.05, 0, .16, 0, .30, 14, '#c58c4c', WOOD); b.cyl(0, .30, 0, .46, .02, .30, 14, '#a56c36', WOOD, false); b.tor(0, .30, 0, .455, .035, '#b87c40', WOOD, PI / 2, 5, 18); b.pop(); }

// ── the water birds ────────────────────────────────────────────────────────
// Long necks, small heads, heavy lids. They have been putting up with this river for ten thousand years and it shows.
// Every one is parts of the same bird: { size, body, belly, wing, tip, neck, head, bill, leg, long: neck, up: leg, fat, ... }
const KINDS = {
  uikku: { size: .92, body: '#8a5236', belly: '#fbf3e4', wing: '#6b4030', tip: '#fbf3e4', neck: '#fbf3e4', head: '#fbf3e4', lid: '#b9583a', bill: '#f0708a', leg: '#5f6b4a', long: 1.15, up: .34, fat: .82, billL: .46, crest: 1 },      // great crested grebe: hair like that, on purpose
  lokki: { size: .95, body: '#f6f4ee', belly: '#ffffff', wing: '#93a7bb', tip: '#2f2c34', neck: '#f6f4ee', head: '#5a3528', lid: '#3f241c', bill: '#d2362c', leg: '#d2362c', long: .62, up: .44, fat: .78, billL: .34 },                      // black-headed gull: will have your bun
  haahka: { size: 1.28, body: '#f3efe6', belly: '#33303c', wing: '#33303c', tip: '#f3efe6', neck: '#f3efe6', head: '#f3efe6', lid: '#33303c', bill: '#c9b04a', leg: '#c9a23a', long: .55, up: .26, fat: 1.20, billL: .40, wedge: 1, nape: '#93c48c' },      // eider: mostly eider
  joutsen: { size: 1.25, body: '#fffdf8', belly: '#ffffff', wing: '#eaf0f6', tip: '#ffffff', neck: '#fffdf8', head: '#fffdf8', lid: '#c9d4e0', bill: '#f5c02c', leg: '#3a3a44', long: 1.75, up: .36, fat: 1.0, billL: .40, tipB: '#2a2830', wool: 1 },     // whooper swan, in a hat somebody knitted
  hanhi: { size: 1.55, body: '#8a745c', belly: '#d9c8a8', wing: '#6f5b48', tip: '#c4ad8a', neck: '#33302f', head: '#33302f', lid: '#6b6158', bill: '#3f3a3a', leg: '#4a4440', long: 1.05, up: .34, fat: 1.22, billL: .32, chin: '#fbf5ea', ring: 1 },        // goose: does the jumping. Can't swim without the ring, will not discuss it
  kurki: { size: 1.30, body: '#a9b2ba', belly: '#c4ccd2', wing: '#8f9aa4', tip: '#4a5058', neck: '#3a3f46', head: '#f4f2ec', lid: '#6a7680', bill: '#d8c08a', leg: '#4a4c50', long: 1.85, up: 1.45, fat: .86, billL: .62, crown: '#d2362c', skirt: 1, flag: 1, stripes: 1 },      // crane: the referee
};
/** fly: its middle at 0 and its neck out in front, otherwise its feet at 0 */
export function bird(b, id, fly = 0, o = {}) {
  const K = KINDS[id], f = K.fat, L = K.up, by = fly ? 0 : L + .40 * f, W = .40 * f, H = .38 * f, D = .62 * (.8 + .2 * f), n = K.long;
  b.move(0, 0, 0, 0, 0, 0, K.size);
  // legs, and feet like wet leaves
  both(s => { const x = s * .17 * f, tuck = K.flag && s > 0 && !fly; if (fly) { b.tube([[x, -H * .6, -.2], [x, -H * .75, -.62], [x * 1.1, -H * .6, -.86 - (K.up > 1 ? .5 : 0)]], [.05, .04, .035], K.leg, CLAY, 6); b.chunk(x * 1.1, -H * .62, -1.0 - (K.up > 1 ? .5 : 0), .11, .03, .16, K.leg, CLAY, .8, 7, 5); return; }
    if (tuck) { b.tube([[x, L + .1, 0], [x + .02, L * .62, .34], [x, L * .50, -.10]], [.055, .045, .035], K.leg, CLAY, 6); b.chunk(x, L * .47, -.18, .06, .04, .12, K.leg, CLAY, .8, 6, 5); return; }
    noodle(b, [[x, L + .12, 0], [x + s * .015, L * .5, -.05], [x, .04, 0]], [.075, .052, .048], K.leg, { m: 6 }); if (L > 1) b.oval(x + s * .015, L * .5, -.05, .068, .075, .068, K.leg, CLAY, 7, 5); for (const t of [-1, 0, 1]) b.pole([x, .045, -.01], [x + t * .13, .03, .27 - Math.abs(t) * .04], .045, .035, K.leg, CLAY, 6); b.quad([x - .12, .035, .22], [x + .12, .035, .22], [x + .02, .04, 0], [x - .02, .04, 0], K.leg, CLAY); });
  const sit = () => {
    // the body: a well fed pear, tail up
    b.move(0, by, 0, 0, fly ? 0 : -.10); b.oval(0, 0, 0, W, H, D, K.body, CLAY, 18, 12); b.oval(0, -H * .22, D * .10, W * .97, H * .84, D * .92, K.belly, CLAY, 16, 10); b.oval(0, H * .06, -D * .62, W * .66, H * .60, D * .52, K.body, CLAY, 12, 8);
    if (K.skirt) for (let i = 0; i < 7; i++) { const a = (i - 3) * .24; noodle(b, [[a * .5, .10, -D * .70], [a * 1.0, .20, -D * 1.15], [a * 1.3, -.22, -D * 1.46]], [.11, .13, .02], i % 2 ? K.tip : K.wing, { m: 7 }); }
    else for (const a of [-.34, 0, .34]) noodle(b, [[a * .3, H * .10, -D * .80], [a * .7, H * .42, -D * 1.18], [a, H * .78, -D * 1.46]], [.15 * f, .13 * f, .03], a ? K.wing : K.body, { m: 7 });
    both(s => { if (!fly) { for (let i = 0; i < 3; i++) noodle(b, [[s * W * .74, H * (.44 - i * .22), D * .46 - i * .05], [s * W * (1.02 - i * .02), H * (.20 - i * .24), -D * .10 - i * .02], [s * W * .78, H * (.42 - i * .26), -D * (1.12 - i * .18)]], [.10 * f, .19 * f, .03], K.stripes ? ['#fbf6ea', '#23252c', '#fbf6ea'][i] : i === 2 ? K.tip : K.wing, { flat: .55, up: [s, 0, 0], m: 8, n: 10 }); return; }
      b.sway({ dir: [0, .42, 0], from: [s * W * .7, 0, 0], to: [s * 1.5, 0, 0], hz: 2.6, ph: .25 }, () => { for (let i = 0; i < 5; i++) noodle(b, [[s * W * .70, H * .25, D * .30 - i * .14], [s * (W + .55), H * .62, D * .24 - i * .20], [s * (W + 1.15 - i * .12), H * .40, -.04 - i * .26]], [.13, .15, .03], i > 2 ? K.tip : K.wing, { flat: .5, up: [0, 1, 0], m: 7 }); }); });
    if (K.stripes) { turnedZ(b, W, H, D); }
    if (K.ring) for (let i = 0; i < 12; i++) b.geom(ringPart(i, W, f), i % 3 ? '#fff6e6' : '#e0503a', CLAY);
    b.pop();
    // neck and head. In the air it is all out in front, with the head still level
    const N = fly ? [[0, .06, D * .62], [0, .12, D * .85 + n * .30], [0, .16, D * .85 + n * .62], [0, .20, D * .85 + n * .86]] : [[0, by + H * .10, D * .58], [0, by + H * .55 + n * .16, D * .92], [0, by + H * .55 + n * .52, D * .80], [0, by + H * .55 + n * .82, D * .86], [0, by + H * .55 + n, D * 1.02]], P = bend(N, 9), q = P.at(-1);
    noodle(b, P, P.map((_, i) => mix(.225 * Math.sqrt(f), .11, Math.min(1, i / 6) ** .6)), K.neck, { n: 13, m: 14, end: 0 }); if (K.crest) noodle(b, P.slice(4).map(([x, y, z]) => [x, y, z - .045]), P.slice(4).map(() => .10), '#8a5236', { end: 0 });
    b.move(q[0], q[1] + .05, q[2] + .04, o.look || 0, (fly ? 0 : .05) + (o.nod || 0), o.cock || 0, 1.12);
    b.oval(0, 0, 0, .205, .195, .245, K.head, CLAY, 16, 11); if (K.crown) b.oval(0, .13, -.03, .15, .085, .16, K.crown, CLAY, 10, 6); if (K.nape) b.oval(0, .0, -.13, .17, .16, .14, K.nape, CLAY, 10, 7); if (K.wedge) b.oval(0, .14, -.02, .19, .10, .21, K.lid, CLAY, 11, 6); if (K.chin) b.oval(0, -.055, -.02, .213, .125, .13, K.chin, CLAY, 11, 7);
    // the look: big calm eyes well apart, and lids that will not be hurried
    both(s => { b.oval(s * .145, .055, .125, .098, .105, .088, '#fffaf0', CLAY, 12, 9); glossy(b, 1, () => b.oval(s * .165, .030, .196, .040, .048, .028, INK, CLAY, 9, 7)); b.oval(s * .152, .105, .126, .112, .072, .102, K.lid, CLAY, 12, 7); b.oval(s * .145, -.028, .125, .098, .034, .084, K.lid, CLAY, 10, 5); });
    const B = K.billL, bw = K.wedge ? .105 : .075; glossy(b, .7, () => { const tip = K.up > 1 || K.crest ? .012 : .046; noodle(b, [[0, K.wedge ? .05 : -.01, .15], [0, -.04, .20 + B * .45], [0, -.09, .20 + B]], [K.wedge ? .15 : .10, bw * 1.05, tip], K.tipB ? [...Array(4).fill(K.bill), ...Array(3).fill(K.tipB)].map(c => new THREE.Color(c).toArray()) : K.bill, { n: 12, m: 6, flat: K.wedge ? .95 : .82 }); noodle(b, [[0, -.10, .13], [0, -.13, .18 + B * .4], [0, -.135, .18 + B * .78]], [.066, .055, .02], K.tipB || K.bill, { n: 9, m: 5, flat: .6 }); });
    if (K.crest) { both(s => { noodle(b, [[s * .08, .10, -.02], [s * .17, .32, -.12], [s * .22, .52, -.32]], [.09, .085, .012], '#2f2624', { m: 6 }); for (let i = 0; i < 3; i++) noodle(b, [[s * .12, -.02 - i * .02, -.02 - i * .05], [s * .29, -.10 - i * .05, -.06 - i * .06], [s * .30, -.30 - i * .02, -.10 - i * .05]], [.08, .09, .015], i === 1 ? '#8a3a24' : '#c9643a', { m: 6 }); }); b.oval(0, .12, -.05, .15, .09, .18, '#2f2624', CLAY, 10, 6); }
    if (K.wool) { b.oval(0, .14, -.06, .235, .24, .25, '#2f6fb0', CLOTH, 14, 8); b.tor(0, .13, -.055, .225, .062, '#fff6e6', CLOTH, PI / 2 - .10, 7, 18); b.oval(0, .40, -.09, .095, .095, .095, '#fff6e6', CLOTH, 9, 7); }
    if (K.flag && !fly) {      // the whistle: yellow, as big as its head, and never out of its beak
      glossy(b, 1, () => { b.move(0, -.14, B + .30, 0, 0, PI / 2); b.cyl(0, -.12, 0, .19, .12, .19, 14, '#ffd21e', CLAY); b.pop(); b.box(-.10, -.10, B + .02, .10, .03, B + .32, '#ffd21e', CLAY); b.tor(0, -.36, B + .32, .05, .02, '#ffd21e', CLAY, 0, 5, 9); }); b.oval(0, -.13, B + .42, .125, .06, .09, INK, CLAY, 8, 5);
      noodle(b, [[0, -.40, B + .30], [.10, -1.0, B * .7], [.06, -1.10, .10], [0, -.86, -.12]], [.032, .032, .032, .032], '#d2362c', { end: 0, n: 6, m: 10 }); }
    b.pop();
  };
  if (fly) sit(); else b.sway({ dir: [.015, .02, 0], from: [0, L, 0], to: [0, L + 1.4, 0], hz: .55, ph: (id.length * .37 + id.charCodeAt(1) * .13) % 1 }, sit);
  b.pop();
}
/** the crane's flag arm, round the shoulder: a wing straight up, and a flag you can see from the bridge */
export function flagArm(b) {
  for (let i = 0; i < 3; i++) noodle(b, [[0, 0, i * -.10], [.04, .62, .06 - i * .13], [0, 1.18 - i * .20, .02 - i * .24]], [.13, .17, .05], ['#fbf6ea', '#23252c', '#fbf6ea'][i], { flat: .5, m: 7 });
  b.pole([0, .80, .02], [0, 2.75, .02], .045, .04, '#f4e8cc', WOOD, 7); b.oval(0, 2.78, .02, .07, .07, .07, '#d2362c', CLAY, 8, 6); const n = 4, W = 1.35, H = .95;
  b.sway({ dir: [0, .05, .22], from: [0, 2.2, .02], to: [W, 2.2, .02], hz: 1.5, run: .6 }, () => { for (let i = 0; i < n; i++) { const x = f => f / n * W, z = f => .02 + .10 * Math.sin(f * 1.5); for (let j = 0; j < 2; j++) b.quad([x(i), 2.66 - (j + 1) * H / 2, z(i)], [x(i + 1), 2.66 - (j + 1) * H / 2, z(i + 1)], [x(i + 1), 2.66 - j * H / 2, z(i + 1)], [x(i), 2.66 - j * H / 2, z(i)], (j + (i > 1)) % 2 ? '#ffd21e' : '#ff5a14', CLAY); } });
}
// a referee's shirt: hoops of it, round the body
function turnedZ(b, W, H, D) { const n = 18; for (let i = 0; i < 7; i++) { const z = k => (-.98 + k * .29) * D, r = k => Math.sqrt(Math.max(0, 1 - Math.abs(z(k) / D / 1.10) ** 2.4)) * 1.13, ring = k => Array.from({ length: n }, (_, j) => { const a = j / n * 2 * PI; return [Math.sin(a) * W * r(k), Math.cos(a) * H * r(k), z(k)]; }); b.loft([ring(i), ring(i + 1)], i % 2 ? '#fbf6ea' : '#23252c', CLAY, false, false); } }
const RINGS = {}; function ringPart(i, W, f) { const k = i + '|' + W; return RINGS[k] ||= (() => { const g = new THREE.TorusGeometry(W * 1.10, .135 * f, 10, 4, PI / 6); g.rotateX(PI / 2); g.rotateY(i * PI / 6); g.scale(1, 1, 1.22); g.translate(0, -.10, .02); return g; })(); }
export const PLUME = { uikku: ['#8a5236', '#fbf3e4', '#c9643a'], lokki: ['#ffffff', '#93a7bb', '#5a3528'], haahka: ['#f3efe6', '#33303c', '#93c48c'], joutsen: ['#ffffff', '#eaf0f6'], hanhi: ['#8a745c', '#d9c8a8'] };
