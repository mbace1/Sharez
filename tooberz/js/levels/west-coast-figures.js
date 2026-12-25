// Who lives on the West Coast, and what they are made of: trunks, folk, sea lions, a whale, boats. Used by west-coast-look.js.
import { KIND } from '../look-kit.js?v=24';
const { TRIM, BOARD, PLANK, WOOD, CLOTH, CLAY, PAINT, NEON, RUBBER } = KIND, PI = Math.PI, cos = Math.cos, sin = Math.sin;
export const st = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };

/** rings of points in the same count, painted point by point: paint(k, i) gives [colour, light] */
export function skin(b, rings, paint, kind, uv = (k, i) => [i, k]) {
  const N = rings[0].length, base = b.n;
  rings.forEach((r, k) => { for (let i = 0; i <= N; i++) { const [c, l] = paint(k, i % N); b.col(c); const [u, w] = uv(k, i); b.v(...r[i % N], kind, u, w, l); } });
  for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < N; i++) { const a = base + k * (N + 1) + i, d = a + N + 1; b.i.push(a, a + 1, d, d, a + 1, d + 1); }
}

const BARK = ['#a9502f', '#96442a', '#b45f38'];
/** a redwood trunk: folded bark in deep furrows, roots like knuckles, moss up the shady side */
export function trunk(b, rnd, r, H, o = {}) {
  const N = o.n || 22, ys = [-4, -.2, .5, 1.3, 2.4, 4.2, 7.5, 13, 21, H].filter((y, i) => i < 9 ? y < H - 2 : 1), p = rnd() * 6, q = rnd() * 6, lob = 4 + (rnd() * 3 | 0), c = BARK[rnd() * 3 | 0], g = Math.max(8, Math.round(r * 9));
  const top = o.top ?? .62, rings = ys.map(y => Array.from({ length: N }, (_, i) => { const a = i / N * 2 * PI, up = Math.max(0, y), R = r * (1 - (1 - top) * up / H) * (1 + .72 * Math.exp(-up / (1 + r * .35)) * (.42 + .58 * (.5 + .5 * cos(a * lob + p + .15 * up)) ** 1.6)) * (1 + (i % 2 ? .055 : -.055)); return [cos(a) * R, y, sin(a) * R]; }));
  skin(b, rings, (k, i) => { const a = i / N * 2 * PI, m = cos(a - q) > .35 && ys[k] < 5 + 2 * cos(i * 2.3); return [m && k > 0 && i % 3 ? '#6f8c34' : c, (i % 2 ? 1.12 : .56) * (.72 + .4 * st(-.5, 9, ys[k]))]; }, WOOD, (k, i) => [i / N * g / 5.2, ys[k] * .5]);
  for (let k = 0; k < (o.stubs ?? 4); k++) { const y = 7 + rnd() * 9, a = rnd() * 6.28, R = r * .8, L = 1 + rnd() * 1.6; if (y < H - 3) b.pole([cos(a) * R * .8, y, sin(a) * R * .8], [cos(a) * (R + L), y + .3 + rnd() * .5, sin(a) * (R + L)], .16 * Math.sqrt(r), .04, '#7a4a34', TRIM, 4); }
}
const LEAF = ['#1e6a48', '#2c7e52', '#256f58'], TIP = '#6cae58';
/** its crown: tier on tier of heavy hanging boughs, lit at the tips */
export function crown(b, rnd, y0, y1, R, tiers, n = 8, x = 0, z = 0) {
  for (let k = 0; k < tiers; k++) {
    const f = k / (tiers - 1 || 1), y = y0 + (y1 - y0) * f, r = R * (1 - f) ** .7 + .35, rot = rnd() * 6, c = LEAF[k % 3], h = (y1 - y0) / tiers * 1.9, ox = x + (rnd() - .5) * R * .16, oz = z + (rnd() - .5) * R * .16;
    for (let i = 0; i < n; i++) { const a = rot + i / n * 6.283, w = 3.3 / n, l = r * (.78 + rnd() * .42), dr = (.34 + rnd() * .2) * l, P = (e, d, yy) => [ox + cos(a + e) * d, yy, oz + sin(a + e) * d], T = [ox, y + h, oz], M = P(0, l * .55, y + h * .28), L = P(-w, l * .62, y - dr * .5), S = P(w, l * .62, y - dr * .5), E = P(0, l, y - dr);
      b.tri(T, M, L, c, TRIM); b.tri(T, S, M, c, TRIM); b.tri(M, E, L, k % 2 ? c : '#3f8f56', TRIM); b.tri(M, S, E, i % 3 ? '#3f8f56' : TIP, TRIM); }
  }
}

const SKIN = ['#e8b087', '#b9764c', '#8a5232', '#f0c4a0', '#d6955f'];
/** a person about 1.6 m tall, feet at 0, looking along +z. o: shirt, legs, hat, do: up | wave | broom | mop | clap */
export function folk(b, rnd, o = {}) {
  const c = SKIN[rnd() * 5 | 0], s = o.shirt || ['#e2574c', '#f2c14e', '#3f7fc1', '#4c9c6b', '#e98ab0', '#f4efe0'][rnd() * 6 | 0], boots = o.boots || '#f2b92e', fat = .27 + rnd() * .09, ph = rnd(); b.gloss = .25;
  for (const x of [-.14, .14]) { b.pole([x, .1, 0], [x, .62, 0], .1, .13, o.legs || '#35507a', CLAY, 7); b.chunk(x, .11, .06, .12, .12, .19, boots, CLAY, .6, 8, 5); b.pole([x, .1, 0], [x, .34, 0], .125, .125, boots, CLAY, 7); }
  b.chunk(0, .86, 0, fat, .36, fat * .84, s, CLAY, .75, 10, 7);
  const hy = 1.45; b.oval(0, hy, .02, .27, .29, .26, c, CLAY, 11, 8); b.oval(0, hy - .04, .29, .07, .06, .07, c, CLAY, 6, 5);
  for (const x of [-.1, .1]) { b.oval(x, hy + .07, .225, .075, .09, .05, '#ffffff', TRIM, 7, 5); b.oval(x * .92, hy + .06, .268, .032, .042, .02, '#1a1418', TRIM, 5, 4); b.oval(x * 2.72, hy, .0, .05, .07, .05, c, CLAY, 5, 4); }
  b.oval(0, hy - .15, .215, o.do === 'broom' ? .07 : .12, o.do === 'broom' ? .025 : .055, .05, '#7a1f2a', TRIM, 7, 4);
  const hat = o.hat ?? ['cap', 'bun', 'sou', 'hair'][rnd() * 4 | 0], hc = o.hatC || ['#d9492c', '#f2c14e', '#2f6f8a', '#4a2f22'][rnd() * 4 | 0];
  if (hat === 'cap') { b.oval(0, hy + .15, -.01, .275, .19, .27, hc, CLAY, 9, 6); b.box(-.17, hy + .13, .2, .17, hy + .17, .44, hc, CLAY); }
  else if (hat === 'sou') { b.oval(0, hy + .16, -.02, .28, .2, .28, '#f2b92e', CLAY, 9, 6); b.cyl(0, hy + .1, -.05, .42, hy + .16, .3, 10, '#f2b92e', CLAY); }
  else if (hat === 'ranger') { b.cyl(0, hy + .15, 0, .46, hy + .19, .44, 12, '#a98a54', CLAY); b.cyl(0, hy + .18, 0, .25, hy + .44, .17, 9, '#a98a54', CLAY); }
  else { b.oval(0, hy + .12, -.05, .285, .24, .27, '#4a2f22', CLAY, 9, 6); if (hat === 'bun') b.oval(0, hy + .4, -.08, .13, .12, .13, '#4a2f22', CLAY, 7, 5); }
  const arm = (x, P, sw) => { const go = () => { b.tube([[x * fat, 1.08, 0], ...P], [.09, .075, .07].slice(0, P.length + 1), s, CLAY, 6); const e = P.at(-1); b.oval(...e, .09, .09, .09, c, CLAY, 6, 5); }; sw ? b.sway({ dir: sw, from: [x * fat, 1.0, 0], to: P.at(-1), hz: 1.6, ph: ph + x * .2 }, go) : go(); };
  if (o.do === 'broom' || o.do === 'mop') {
    b.sway({ dir: [.16, 0, .1], from: [0, 1.3, .3], to: [.25, 0, .75], hz: .8, ph }, () => { b.pole([-.12, 1.5, .26], [.24, .18, .74], .025, .025, '#c89a5a', WOOD, 5); if (o.do === 'broom') b.chunk(.26, .12, .77, .2, .14, .07, '#e0b04a', CLOTH, .4, 7, 4); else b.oval(.26, .1, .77, .2, .1, .17, '#eef0ea', CLOTH, 7, 4); });
    arm(-1, [[-.42, .95, .14], [-.05, 1.22, .34]]); arm(1, [[.42, .82, .16], [.08, .82, .5]]);
  } else if (o.do === 'wave') { arm(1, [[.5, 1.35, .05], [.56, 1.78, .08]], [.22, 0, .04]); arm(-1, [[-.42, .84, .08], [-.3, .62, .16]]); }
  else { arm(1, [[.46, 1.42, .05], [.4, 1.86, .06]], [.08, .1, 0]); arm(-1, [[-.46, 1.42, .05], [-.4, 1.86, .06]], [-.08, .1, 0]); }
  return b;
}

/** a sea lion that would rather be left alone */
export function lion(b, x, z, yaw, c, k = 1, cross = 1) {
  b.move(x, 0, z, yaw, 0, 0, k); b.gloss = .22;
  b.tube([[0, .3, -1.05], [0, .42, -.6], [0, .52, -.05], [0, .78, .36], [0, 1.18, .54], [0, 1.45, .62]], [.1, .3, .42, .4, .3, .27], c, CLAY, 10);
  b.oval(0, 1.5, .66, .27, .25, .3, c, CLAY, 11, 8); b.oval(0, 1.41, .93, .17, .12, .13, '#dcb98e', CLAY, 9, 6); b.oval(0, 1.49, 1.04, .065, .05, .05, '#1c1518', CLAY, 7, 5);
  for (const s of [-1, 1]) { b.oval(s * .13, 1.6, .87, .068, .075, .05, '#ffffff', TRIM, 7, 5); b.oval(s * .12, 1.59, .915, .034, .042, .02, '#171216', TRIM, 5, 4); b.beam([s * .23, 1.72 + .02 * cross, .84], [s * .05, 1.72 - .07 * cross, .97], .05, '#3a2418', TRIM, .055);
    for (const e of [-.03, .02]) b.pole([s * .12, 1.41 + e, 1], [s * .42, 1.4 + e * 3.4, 1.02], .009, .004, '#fff6e4', TRIM, 3); b.oval(s * .25, 1.52, .55, .035, .06, .05, c, CLAY, 5, 4);
    b.tube([[s * .32, .55, .2], [s * .6, .22, .42], [s * .8, .05, .5]], [.14, .11, .05], c, CLAY, 6); b.tube([[s * .08, .28, -1], [s * .3, .2, -1.35]], [.1, .05], c, CLAY, 5); }
  b.pop();
}

/** a boat's hull round 0: half length L, half width W, its rail at y1, its keel at y0 */
export function boat(b, L, W, y0, y1, c, rail, deck = '#b98a54') {
  const ring = z => { const k = Math.abs(z) / L, t = z > 0 ? k ** 3.2 : k ** 7 * .35, w = W * (1 - t * .9), up = (z > 0 ? .5 : .12) * k ** 3; return [[-w, y1 + up, z], [-w * .9, y0 + (y1 - y0) * .45 + up * .6, z], [-w * .35, y0 + up * .8, z], [w * .35, y0 + up * .8, z], [w * .9, y0 + (y1 - y0) * .45 + up * .6, z], [w, y1 + up, z]]; }, at = [-1, -.82, -.4, 0, .4, .7, .9, 1].map(f => f * L);
  b.loft(at.map(ring), c, WOOD, true); for (const k of [0, 5]) b.tube(at.map(z => ring(z)[k]), at.map(() => .07), rail, PAINT, 5);
  const e = ring(-L); b.quad(e[1], e[4], e[5], e[0], c, WOOD); b.box(-W * .84, y1 - .3, -L * .95, W * .84, y1 - .22, L * .62, deck, PLANK);
}

const NAVY = '#2c5a80', LIGHT = '#eee4cc', GROOVE = '#b9b49c';
/** the whale, exactly as big as what lifts you: an egg 3.1 by 2.1 by 8.4 */
export function whale(b, phone) {
  const N = phone ? 20 : 36, K = phone ? 12 : 20, rings = []; b.gloss = .7;
  for (let k = 0; k <= K; k++) { const a = PI * k / K, z = 8.4 * cos(a), e = Math.max(.004, sin(a)); rings.push(Array.from({ length: N }, (_, i) => { const t = i / N * 2 * PI, c = cos(t), belly = c < -.3 && z > -1.5, g = belly && i % 2 ? .955 : 1; return [3.1 * e * sin(t) * g, 2.1 * e * c * g, z]; })); }
  skin(b, rings, (k, i) => { const z = 8.4 * cos(PI * k / K), c = cos(i / N * 2 * PI), line = -.12 + .16 * st(3, 7.5, z) - .3 * st(1, -5, z); return c < line ? [i % 2 && z > -1.5 ? GROOVE : LIGHT, 1] : c < line + .16 && z > 3.4 ? ['#173450', 1] : [NAVY, .86 + .22 * c]; }, CLAY, () => [.7, 0]);
  for (const s of [-1, 1]) {
    b.oval(s * 2.58, .3, 4.75, .22, .46, .5, '#ffffff', TRIM, 12, 9); b.oval(s * 2.76, .28, 4.9, .1, .27, .27, '#15202c', TRIM, 9, 7); b.oval(s * 2.84, .4, 5, .06, .09, .09, '#ffffff', TRIM, 6, 4); b.oval(s * 2.56, .58, 4.72, .27, .28, .6, NAVY, CLAY, 11, 7);      // a kind eye, half asleep
    b.loft([[2.5, -.5, 2.6, .34], [3.7, -.75, 2, .42], [4.9, -.9, 1, .36], [6, -.8, -.3, .14]].map(([x, y, z, r]) => Array.from({ length: 7 }, (_, i) => { const a = i / 7 * 2 * PI; return [s * x, y + r * .32 * sin(a), z + r * 2.1 * cos(a)]; })), [NAVY, NAVY, LIGHT, LIGHT].map(c => { b.col(c); return hexRGB(c); }), CLAY);
    for (let i = 0; i < 5; i++) b.oval(s * (1.75 + .1 * sin(i * 4)), 1.1 - i * .04 + .15 * sin(i * 2), 5.2 + i * .42, .12, .1, .12, '#24496a', CLAY, 6, 4); }
  b.loft([[-1.6, .5], [-2.2, .42], [-3, .3], [-3.7, .08]].map(([z, r], k) => Array.from({ length: 6 }, (_, i) => { const a = i / 6 * 2 * PI; return [r * .5 * cos(a), 1.9 + k * .24 + r * .9 * Math.max(-.6, sin(a)), z]; })), '#24496a', CLAY);
  for (let i = 0; i < 9; i++) b.cyl(1.2 * sin(i * 2.1) - .2, 1.62 + .1 * cos(i), 6 + .5 * cos(i * 3.1), .13, 1.86 - .04 * i % .1, .07, 6, '#e8dcc0', TRIM);           // barnacles
  for (let i = 0; i < 16; i++) { const z = 3.6 - i * .55, x = 1.5 * sin(i * 2.3), y = 2.1 * Math.sqrt(Math.max(0, 1 - (x / 3.1) ** 2 - (z / 8.4) ** 2)); b.oval(x, y - .03, z, .2 + .16 * ((i * 7 % 5) / 4), .06, .24 + .2 * ((i * 3 % 4) / 3), i % 3 ? '#4a80a8' : '#6b9cbe', CLAY, 8, 4); }          // what the years have put on it
  b.hull(0, 0, 7.6, 2.8, 0, -.35);
}
const hexRGB = c => { const n = parseInt(c.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => ((v / 255 + .055) / 1.055) ** 2.4); };
export function fluke(b) {
  b.gloss = .75; b.tube([[0, -4, 0], [0, -1.4, .1], [0, 1.5, 0]], [1.15, .8, .42], NAVY, CLAY, 12);
  const half = [[0, 1.1], [.9, 1.25], [2.2, 1.75], [3.4, 2.7], [4.05, 3.7], [3.2, 3.3], [2.2, 3.05], [1.1, 2.95], [.35, 2.55]], pts = [...half, [0, 2.3], ...half.slice(1).reverse().map(([x, y]) => [-x, y])];
  b.slab(pts, .17, .06, NAVY, CLAY, y => 1.5 - .33 * y); for (const z of [-1, 1]) { b.move(0, .95, .15 * z, 0, 0, 0, [.74, .64, 1]); b.slab(pts, .09, 0, LIGHT, CLAY); b.pop(); }
  b.foot(0, 0, 1.1);
}
