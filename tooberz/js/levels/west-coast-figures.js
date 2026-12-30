// Who lives on the West Coast, and what they are made of: trunks, folk, sea lions, a whale, boats. Used by west-coast-look.js.
import { KIND } from '../look-kit.js?v=52';
import { WHALE as W } from './west-coast.js?v=52';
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
  const N = o.n || 22, ys = [-4, -.2, .5, 1.3, 2.4, 4.2, 7.5, 13, 21, 28, H].filter((y, i) => i < 10 ? y < H - 2 : 1), p = rnd() * 6, q = rnd() * 6, lob = 4 + (rnd() * 3 | 0), c = BARK[rnd() * 3 | 0], g = Math.max(8, Math.round(r * 9));
  const top = o.top ?? .62, rings = ys.map(y => Array.from({ length: N }, (_, i) => { const a = -i / N * 2 * PI, up = Math.max(0, y), R = r * (1 - (1 - top) * up / H) * (o.tip ? 1 - .94 * Math.max(0, (up - H * .52) / (H * .48)) ** 1.3 : 1) * (1 + .72 * Math.exp(-up / (1 + r * .35)) * (.42 + .58 * (.5 + .5 * cos(a * lob + p + .15 * up)) ** 1.6)) * (1 + (i % 2 ? .055 : -.055)); return [cos(a) * R, y, sin(a) * R]; }));
  skin(b, rings, (k, i) => { const a = -i / N * 2 * PI, m = cos(a - q) > .35 && ys[k] < 5 + 2 * cos(i * 2.3); return [m && k > 0 && i % 3 ? '#6f8c34' : c, (i % 2 ? 1.12 : .56) * (.72 + .4 * st(-.5, 9, ys[k]))]; }, WOOD, (k, i) => [i / N * g / 5.2, ys[k] * .5]);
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
  } else if (o.do === 'surf') { arm(1, [[.55, 1.14, .04], [.98, 1.3, .1]]); arm(-1, [[-.55, 1.1, .04], [-.98, 1.16, .1]]);
  } else if (o.do === 'wave') { arm(1, [[.5, 1.35, .05], [.56, 1.78, .08]], [.22, 0, .04]); arm(-1, [[-.42, .84, .08], [-.3, .62, .16]]); }
  else { arm(1, [[.46, 1.42, .05], [.4, 1.86, .06]], [.08, .1, 0]); arm(-1, [[-.46, 1.42, .05], [-.4, 1.86, .06]], [-.08, .1, 0]); }
  return b;
}

/** one smooth hide over a bent spine: points P, how thick at each R (across, or [across, up]), paint(k 0..1, angle) */
export function hide(b, P, R, paint, N = 14, M = 4) {
  const at = (A, f) => { const n = A.length - 1, i = Math.min(n - 1, Math.floor(f * n)), u = f * n - i, g = k => A[Math.max(0, Math.min(n, k))], c = (a, b2, c2, d) => .5 * (2 * b2 + (c2 - a) * u + (2 * a - 5 * b2 + 4 * c2 - d) * u * u + (3 * b2 - a - 3 * c2 + d) * u * u * u); return g(0).map((_, j) => c(g(i - 1)[j], g(i)[j], g(i + 1)[j], g(i + 2)[j])); }, rr = R.map(r => Array.isArray(r) ? r : [r, r]), K = (P.length - 1) * M, rings = [];
  for (let k = 0; k <= K; k++) { const f = k / K, p = at(P, f), a = at(P, Math.max(0, f - .01)), c = at(P, Math.min(1, f + .01)), [w, h] = at(rr, f), dy = c[1] - a[1], dz = c[2] - a[2], l = Math.hypot(dy, dz) || 1; rings.push(Array.from({ length: N }, (_, i) => { const q = i / N * 2 * PI; return [p[0] + w * sin(q), p[1] + h * cos(q) * dz / l, p[2] - h * cos(q) * dy / l]; })); }
  skin(b, rings, (k, i) => paint(k / K, i / N * 2 * PI), CLAY, () => [0, 0]);
}
/** a sea lion that would rather be left alone */
export function lion(b, x, z, yaw, c, k = 1, cross = 1, N = 14) {
  b.move(x, 0, z, yaw, 0, 0, k); b.gloss = .06;
  hide(b, [[0, .16, -1.25], [0, .3, -.95], [0, .45, -.45], [0, .55, .02], [0, .86, .34], [0, 1.13, .5], [0, 1.34, .57], [0, 1.52, .62]], [.05, [.24, .2], [.46, .4], [.5, .46], [.44, .42], [.36, .36], .31, .24], (f, a) => { const chest = cos(a) < -.35 - .3 * Math.abs(f - .62) && f > .32 && f < .93; return [chest ? '#cfa072' : c, chest ? 1 : (.84 + .16 * cos(a)) * (Math.abs(f - .74) < .025 ? .8 : 1)]; }, N);      // fat, and one roll of it under the chin
  b.oval(0, 1.5, .66, .27, .25, .3, c, CLAY, 14, 10); for (const s of [-1, 1]) b.oval(s * .075, 1.41, .93, .115, .1, .12, '#e6c69c', CLAY, 9, 7); b.oval(0, 1.33, .9, .09, .05, .08, '#8a4a3a', CLAY, 7, 5); b.oval(0, 1.49, 1.02, .07, .055, .05, '#1c1518', CLAY, 8, 6);
  for (const s of [-1, 1]) { b.oval(s * .125, 1.595, .87, .066, .072, .05, '#ffffff', TRIM, 8, 6); b.oval(s * .115, 1.585, .912, .034, .042, .02, '#171216', TRIM, 6, 4); b.beam([s * .185, 1.675 + .012 * cross, .855], [s * .045, 1.672 - .04 * cross, .925], .05, '#3a2418', TRIM, .045);
    for (const e of [-.03, .02]) b.pole([s * .12, 1.41 + e, 1], [s * .36, 1.4 + e * 3.4, .98], .009, .004, '#fff6e4', TRIM, 3); b.oval(s * .25, 1.5, .55, .035, .06, .05, c, CLAY, 5, 4);
    b.loft([[.3, .5, .2, .17], [.52, .27, .36, .19], [.72, .08, .46, .2], [.9, .04, .56, .1]].map(([x, y, z, r]) => Array.from({ length: 7 }, (_, i) => { const a = i / 7 * 2 * PI; return [s * (x + r * .3 * cos(a)), y + r * .3 * sin(a) + .02, z + r * cos(a)]; })), dark(c), CLAY); b.loft([[.05, .16, -1.12, .09], [.2, .1, -1.32, .14], [.34, .06, -1.5, .06]].map(([x, y, z, r]) => Array.from({ length: 6 }, (_, i) => { const a = i / 6 * 2 * PI; return [s * x + r * cos(a), y + r * .35 * sin(a), z]; })), dark(c), CLAY); }
  b.pop();
}
const dark = c => { const n = parseInt(c.slice(1), 16); return '#' + [16, 8, 0].map(k => Math.round((n >> k & 255) * .78).toString(16).padStart(2, '0')).join(''); };

/** a boat's hull round 0: half length L, half width W, its rail at y1, its keel at y0 */
export function boat(b, L, W, y0, y1, c, rail, deck = '#b98a54') {
  const ring = z => { const k = Math.abs(z) / L, t = z > 0 ? k ** 3.2 : k ** 7 * .35, w = W * (1 - t * .9), up = (z > 0 ? .5 : .12) * k ** 3; return [[-w, y1 + up, z], [-w * .9, y0 + (y1 - y0) * .45 + up * .6, z], [-w * .35, y0 + up * .8, z], [w * .35, y0 + up * .8, z], [w * .9, y0 + (y1 - y0) * .45 + up * .6, z], [w, y1 + up, z]]; }, at = [-1, -.82, -.4, 0, .4, .7, .9, 1].map(f => f * L);
  b.loft(at.map(ring), c, WOOD, true); for (const k of [0, 5]) b.tube(at.map(z => ring(z)[k]), at.map(() => .07), rail, PAINT, 5);
  const e = ring(-L); b.quad(e[1], e[4], e[5], e[0], c, WOOD); b.box(-W * .84, y1 - .3, -L * .95, W * .84, y1 - .22, L * .62, deck, PLANK);
}

const NAVY = '#2b414c', LIGHT = '#eee4cc', GROOVE = '#a9a38c';
/** the whale's shape, exactly what lifts you: half width, top, underside at z */
export function girth(z) { const e = Math.sqrt(Math.max(0, 1 - ((z - W.z) / W.l) ** 2)), q = Math.sqrt(Math.max(0, 1 - ((z - W.tz) / W.tl) ** 2)); return [Math.max(W.w * e, W.tw * q, .004), Math.max(W.h * e, W.ty + W.th * q), Math.min(-W.h * e, W.ty - W.th * q)]; }
const Z0 = W.z + W.l, Z1 = W.tz - W.tl;
export function whale(b, phone) {
  const N = phone ? 20 : 36, K = phone ? 16 : 30, rings = [], zs = Array.from({ length: K + 1 }, (_, k) => { const f = k / K; return Z0 + (Z1 - Z0) * (.5 - .5 * cos(PI * f)) * .55 + (Z1 - Z0) * f * .45; }), rnd = seeded(5); b.gloss = .12;
  const on = (z, t, off = 0) => { const [w, up, lo] = girth(z), c = cos(t), m = (up + lo) / 2, h = (up - lo) / 2; return [(w + off) * sin(t), m + (h + off) * c, z]; };
  zs.forEach(z => { rings.push(Array.from({ length: N }, (_, i) => { const t = i / N * 2 * PI, belly = cos(t) < -.3 && z > -1.5; return on(z, t, belly && i % 2 ? -.12 : 0); })); });
  skin(b, rings, (k, i) => { const z = zs[k], c = cos(i / N * 2 * PI), line = -.1 + .2 * st(3, 7.5, z) - .4 * st(1, -5, z); return c < line ? [i % 2 && z > -1.5 ? GROOVE : LIGHT, 1] : c < line + .16 && z > 3.4 ? ['#16242e', 1] : [NAVY, .8 + .3 * c]; }, CLAY, () => [0, 0]);
  // what the years have put on it: big blotches, pale scars and barnacles, all lying in the hide
  const patch = (z, t, r, long, c, off) => { const n = 11, rr = Array.from({ length: n }, () => .66 + .5 * rnd()), w = girth(z)[0] || 1; let last = null; b.col(c); const v = p => b.v(...p, CLAY, 0, 0), mid = v(on(z, t, off)), rows = [.55, 1].map(f => Array.from({ length: n }, (_, i) => { const a = i / n * 2 * PI; return v(on(Math.max(Z1 + .1, Math.min(Z0 - .1, z + r * long * f * rr[i] * cos(a))), t + r * f * rr[i] * sin(a) / Math.max(.8, w), off)); })); void last;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; b.i.push(mid, rows[0][i], rows[0][j], rows[0][i], rows[1][i], rows[1][j], rows[0][i], rows[1][j], rows[0][j]); } };
  for (let i = 0; i < (phone ? 16 : 34); i++) { const z = 6.4 - 15.4 * (i + rnd() * .7) / (phone ? 16 : 34), t = (i % 2 ? 1 : -1) * (.12 + 1.25 * rnd()); patch(z, t, .3 + .62 * rnd() * rnd() + .1, 1.35, ['#4d6a74', '#1b2c37', '#5d7c84', '#1b2c37', '#3b5560'][i % 5], .02 + i * .0012); }
  const scar = (z, t, L, turn, w) => { const n = 7; b.col('#93a9ad'); let q = null; for (let i = 0; i <= n; i++) { const f = i / n - .5, e = w * (1 - (2 * f) ** 2) + .01, zz = z + L * f, tt = t + turn * f + turn * .12 * sin(f * 5), g = Math.max(.8, girth(zz)[0]), p = [b.v(...on(zz, tt - e / g, .07), CLAY, 0, 0), b.v(...on(zz, tt + e / g, .07), CLAY, 0, 0)]; if (q) b.i.push(q[0], q[1], p[1], q[0], p[1], p[0]); q = p; } };
  for (const [z, t, L, k] of [[-1.6, .55, 2.6, .5], [-2.2, .75, 2.2, .5], [-2.7, .95, 1.7, .5], [.6, -.8, 3, -.35], [-4.6, -.5, 1.9, .7], [3.4, -.35, 1.6, .9], [-6.4, .5, 1.5, -.8]]) scar(z, t, L, k, .085);
  const barnacle = (z, t, r) => { const p = on(z, t, -.03), [w, up, lo] = girth(z), nx = sin(t) / w, ny = cos(t) / ((up - lo) / 2), l = Math.hypot(nx, ny), h = r * .8; b.pole(p, [p[0] + nx / l * h, p[1] + ny / l * h, z], r, r * .55, '#eadfc2', CLAY, 7, '#7d7460'); };
  for (const [z, t] of [[-3.1, .95], [-1.2, -1.02], [-5.5, .5], [-7.4, -.35], [5.8, .3], [6.6, -.4], [2.2, 1.12], [-8.6, .2]]) for (let i = 0; i < (phone ? 4 : 7); i++) barnacle(z + (rnd() - .5) * .9, t + (rnd() - .5) * .34, .09 + .12 * rnd());
  for (const s of [-1, 1]) {
    b.oval(s * 2.6, .5, 4.6, .3, .5, .54, '#ffffff', TRIM, 12, 9); b.oval(s * 2.84, .5, 4.5, .1, .29, .29, '#15202c', TRIM, 9, 7); b.oval(s * 2.92, .62, 4.44, .06, .1, .1, '#ffffff', TRIM, 6, 4); b.oval(s * 2.6, .82, 4.56, .37, .3, .66, '#22333d', CLAY, 11, 7); b.oval(s * 2.58, .1, 4.6, .33, .16, .56, NAVY, CLAY, 10, 6);      // a kind eye, half asleep, looking back at who that is
    b.loft([[2.5, -.5, 2.9, .34], [3.7, -.75, 2.3, .42], [4.9, -.9, 1.3, .36], [6, -.8, 0, .14]].map(([x, y, z, r]) => Array.from({ length: 7 }, (_, i) => { const a = i / 7 * 2 * PI; return [s * x, y + r * .32 * sin(a), z + r * 2.1 * cos(a)]; })), [NAVY, NAVY, LIGHT, LIGHT].map(c => { b.col(c); return hexRGB(c); }), CLAY);
    for (let i = 0; i < 4; i++) b.chunk(s * (3.3 + i * .75), -.62 - i * .06, 3.3 - i * .62, .19, .14, .19, '#eadfc2', CLAY, .8, 7, 5);
    b.oval(s * .3, 2.02, 3.75, .3, .16, .5, '#22333d', CLAY, 9, 6); b.oval(s * .24, 2.13, 3.75, .1, .08, .27, '#0f2230', CLAY, 7, 5); }            // two nostrils on a hump, where the breath comes out
  // a fin like a thumb, and the knuckles of its back all the way down
  const f0 = girth(W.fin)[1]; b.loft([[0, 1.25, .34, 0], [.55, .95, .3, -.14], [1.05, .66, .23, -.42], [1.45, .36, .14, -.82], [1.62, .1, .05, -1.12]].map(([y, L, w, back]) => Array.from({ length: 10 }, (_, i) => { const a = i / 10 * 2 * PI; return [w * sin(a), f0 - .28 + y, W.fin + back + L * cos(a)]; })), ['#22333d', '#22333d', NAVY, '#4d6a74', '#5d7c84'].map(hexRGB), CLAY);
  for (let i = 0; i < 7; i++) { const z = W.fin - 1.5 - i * .66; b.chunk(0, girth(z)[1] + .02, z, .34 - .025 * i, .27 - .02 * i, .33 - .02 * i, i % 2 ? '#22333d' : NAVY, CLAY, .8, 9, 6); }
}
const seeded = a => () => { a = a + 0x6D2B79F5 | 0; let q = Math.imul(a ^ a >>> 15, 1 | a); q = q + Math.imul(q ^ q >>> 7, 61 | q) ^ q; return ((q ^ q >>> 14) >>> 0) / 4294967296; };
const hexRGB = c => { const n = parseInt(c.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => ((v / 255 + .055) / 1.055) ** 2.4); };
export function fluke(b) {
  b.gloss = .12; b.tube([[0, -4, 0], [0, -1.4, .1], [0, 1.5, 0]], [1.15, .8, .42], NAVY, CLAY, 12);
  const half = [[0, 1.1], [.9, 1.25], [2.2, 1.75], [3.4, 2.7], [4.05, 3.7], [3.2, 3.3], [2.2, 3.05], [1.1, 2.95], [.35, 2.55]], pts = [...half, [0, 2.3], ...half.slice(1).reverse().map(([x, y]) => [-x, y])];
  b.slab(pts, .17, .06, NAVY, CLAY, y => 1.5 - .33 * y); for (const z of [-1, 1]) { b.move(0, .95, .15 * z, 0, 0, 0, [.74, .64, 1]); b.slab(pts, .09, 0, LIGHT, CLAY); b.pop(); }
  b.foot(0, 0, 1.1);
}
/** somebody on a surfboard, side on, hands out: 0 in a striped suit, 1 a sea lion in dark glasses, 2 sixty years of this */
export function surfer(b, rnd, i) {
  const [c, stripe] = [['#f2b92e', '#e2574c'], ['#e2574c', '#fbf1dc'], ['#5fb8a8', '#f2b92e']][i];
  b.gloss = .5; b.oval(0, .02, 0, .38, .075, 1.42, c, PAINT, 16, 7); b.oval(0, .055, 0, .07, .05, 1.36, stripe, PAINT, 8, 5); b.oval(0, .05, .85, .3, .045, .16, stripe, PAINT, 10, 5); b.beam([0, -.05, -1.1], [0, -.34, -1.25], .05, stripe, TRIM, .2);
  if (i === 1) { lion(b, 0, .1, 0, '#7a5034', .66, 0); b.move(0, .02, .1, 0, 0, 0, .66); b.box(-.25, 1.5, .84, .25, 1.545, 1.0, '#15151c', PAINT); for (const s of [-1, 1]) { b.oval(s * .125, 1.585, .93, .105, .08, .05, '#15151c', PAINT, 9, 6); b.pole([s * .2, 1.6, .9], [s * .3, 1.62, .55], .02, .02, '#15151c', TRIM, 4); } b.pop(); return b; }
  b.move(0, .06, 0, i ? .95 : -.95);
  if (i) { folk(b, rnd, { do: 'surf', shirt: '#e98ab0', legs: '#c98a5a', boots: '#c98a5a', hat: 'hair', hatC: '#ffffff' }); b.chunk(0, 1.22, .2, .2, .26, .13, '#f6f2ea', CLOTH, .5, 9, 7); b.oval(0, 1.6, -.03, .3, .16, .29, '#f6f2ea', CLOTH, 10, 6); for (let k = 0; k < 6; k++) b.oval(.24 * sin(k * 1.05), .86 + .2 * cos(k * 2), .25 * cos(k * 1.05), .06, .06, .04, '#f2c14e', CLOTH, 6, 4); }
  else { folk(b, rnd, { do: 'surf', shirt: '#2f5f8a', legs: '#2f5f8a', boots: '#2f5f8a', hat: 'hair' }); for (const y of [.72, .95]) b.cyl(0, y, 0, .33, y + .08, .32, 12, '#fbf1dc', CLAY); b.oval(0, 1.62, -.04, .33, .2, .32, '#f0d060', CLOTH, 10, 6); }
  b.pop(); return b;
}
/** a beaver, who has work to do. o.do: 'point' shouts and points, 'run' is what is on top of a log */
export function beaver(b, o = {}) {
  const F = '#8a5632', D = '#6a3f24', y = 1.2; b.gloss = .12;
  b.chunk(0, .52, 0, .36, .46, .34, F, CLAY, .8, 11, 8); b.oval(0, .5, .2, .24, .34, .18, '#c89664', CLAY, 9, 7); for (const s of [-1, 1]) b.oval(s * .18, .07, .12, .13, .08, .22, D, CLAY, 7, 5);
  b.oval(0, y, .06, .32, .29, .31, F, CLAY, 12, 9); b.oval(0, y - .09, .3, .17, .13, .13, '#c89664', CLAY, 9, 7); b.oval(0, y - .02, .41, .08, .06, .06, '#2a1a14', CLAY, 7, 5); b.box(-.075, y - .27, .33, .075, y - .13, .39, '#fff8e8', TRIM); b.box(-.006, y - .27, .392, .006, y - .13, .396, '#b8a888', TRIM);
  for (const s of [-1, 1]) { b.oval(s * .13, y + .09, .3, .065, .075, .05, '#ffffff', TRIM, 7, 5); b.oval(s * .12, y + .085, .34, .032, .04, .02, '#171216', TRIM, 5, 4); b.oval(s * .28, y + .12, .0, .07, .08, .05, D, CLAY, 6, 5); }
  b.oval(0, y + .2, .03, .33, .17, .32, '#f2b92e', PAINT, 12, 7); b.cyl(0, y + .15, .05, .39, y + .19, .38, 14, '#f2b92e', PAINT);
  b.loft([[.14, -.28, .12], [.12, -.5, .2], [.1, -.8, .26], [.1, -1.05, .2]].map(([h, z, w]) => Array.from({ length: 8 }, (_, i) => { const a = i / 8 * 2 * PI; return [w * cos(a), h + .05 * sin(a), z]; })), '#4a2f22', RUBBER);
  const arm = (s, p, e) => { b.tube([[s * .3, .82, .05], p, e], [.09, .08, .07], F, CLAY, 6); b.oval(...e, .08, .08, .08, D, CLAY, 6, 5); };
  if (o.do === 'point') { arm(1, [.55, 1, .25], [.78, 1.1, .5]); arm(-1, [-.5, .95, .3], [-.24, 1.08, .52]); } else { arm(1, [.6, .95, .05], [.85, 1.12, .08]); arm(-1, [-.6, .95, .05], [-.85, 1.05, .08]); }
  return b;
}
