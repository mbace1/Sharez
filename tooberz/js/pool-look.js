// POOL LOOK — how a party pool (pool.js) is drawn on a desktop and on a phone, for every river that has one.
// One giant, three boards, two boats, a sign over the way in, flags, and a crowd that jumps faster the more happens.
// A river only says what it wears: pike, longneck, croc, hotdog, dragon or falls. Nothing here may be put over the
// chute: riding it, the lens is right behind you and the whole river is in front.
import * as THREE from '../vendor/three.module.min.js';
import { KIND, PI, clamp } from './look-kit.js?v=58';
import { heading, smooth } from './parts.js?v=58';
import { GIANT, lift } from './pool.js?v=58';
import { guest, tin, bucket, small } from './levels/vang-vieng-things.js?v=58';
const { TRIM, PLANK, WOOD, CLOTH, CLAY, PAINT, NEON, RUBBER, TOY, BIRCH } = KIND, { sin, cos } = Math, WHITE = '#fffaf0', INK = '#1c1820';
const SKINS = ['#f2b48e', '#e58a68', '#c98a5c', '#8a5232', '#a86a42', '#f4c6a4'], pick = (r, a) => a[r() * a.length | 0], _c = new THREE.Color(), rgb = c => _c.set(c).toArray();

export const WEAR = {
  pike: { skin: '#7fb02e', skin2: '#a6cf48', belt: ['#fff6d8', '#ffe27a'], arrow: '#2f6fd0', board: ['#d99a55', '#b97a3c'], fold: ['#2f6fd0', '#ffffff', '#ffd23a', '#ff5d6c', '#6fbf4a'], flags: ['#2f6fd0', '#ffffff'], sign: ['#2459b8', '#ffffff', '#ffd23a'], lamp: '#ffd98a', post: '#f0ece0' },
  longneck: { skin: '#5f7fe6', skin2: '#8ba4f5', belt: ['#ffe6c8', '#ffcf9a'], arrow: '#ff5a86', board: ['#4fb04a', '#6cc85a'], fold: ['#ff8a3a', '#ffd23a', '#c86ae0', '#3fc8b0', '#ff5a86'], flags: ['#ffd23a', '#ff5a86', '#3fc8b0'], sign: ['#6a3f22', '#ffe39a', '#a86a38'], post: '#8a5a34', dinos: 1 },
  croc: { skin: '#35a24c', skin2: '#5cc468', belt: ['#fff0b8', '#ffd76a'], arrow: '#e8432e', board: ['#e0ba68', '#c29a4c'], fold: ['#ff4f5e', '#1fb0d8', '#ffc832', '#fff2d4', '#8a5fd0', '#ff8a3a'], flags: ['#e8432e', '#ffc832', '#1fb0d8', '#fff2d4'], sign: ['#157a94', '#ffe08a', '#e8432e'], lamp: '#ffc46a', post: '#b9854a' },
  hotdog: { puff: .1, skin: '#eba548', skin2: '#f4bb68', belt: ['#c9442c', '#b93a24'], arrow: '#ffd21f', board: ['#ff5a4a', '#fff6e0'], fold: ['#ff5a4a', '#22b8b0', '#ffd23a', '#fff6e0', '#4a7fe0', '#ff8ac0'], flags: ['#ff5a4a', '#fff6e0', '#22b8b0', '#ffd23a'], sign: ['#ff5144', '#fff6e0', '#ffd23a'], lamp: '#ffe2a0', post: '#fff6e0' },
  dragon: { skin: '#e8281f', skin2: '#ff8a1f', belt: ['#ffd23a', '#ffb01f'], arrow: '#d0182c', board: ['#241038', '#3a1a58'], fold: ['#ff3f9a', '#22d8e8', '#ffd23a', '#9a5cff', '#ff7a2a'], flags: ['#ff3f9a', '#22d8e8', '#ffd23a'], sign: ['#2a0c46', '#ffe14a', '#ff3f9a'], lamp: '#ffb03a', post: '#5a3a86', quay: 1, night: 1 },
  falls: { skin: '#2f8fe6', skin2: '#e8f7ff', belt: ['#7fd0ff', '#bfe9ff'], arrow: '#1a5fc8', board: ['#b06a34', '#c98444'], fold: ['#ff6a3a', '#ffd23a', '#2fb5d8', '#ffffff', '#f27ab0', '#4fc060'], flags: ['#ff6a3a', '#ffd23a', '#4fc060', '#2fa0e8', '#f27ab0'], sign: ['#ffffff', '#1a5fc8', '#7fd0ff'], post: '#ffffff', cards: 1 },
};

// ── the giant. Local -z is downstream, y 0 the water, its tail at z 0 ──────
const L = GIANT.L, deckY = f => lift(clamp(f, 0, L)), topY = f => deckY(f) + .95;
function eye(b, x, y, z, r, skin, iris = null, lid = .3) {
  const n = b.lean ? 14 : 24, dot = (k, d, c, ox = 0, oy = 0) => b.oval(x * .985 + ox * r, y + (oy - .06) * r, z + d * r, k * r, k * 1.08 * r, .07 * r, c, TOY, n, 5);        // flat dots on a round ball: two balls cut into each other come out ragged
  b.oval(x, y, z, r, r, r, WHITE, TOY, n, n * .62 | 0); if (iris) dot(.55, .87, iris); dot(iris ? .34 : .42, .93, INK); b.oval(x + r * .12, y + r * .1, z + r * 1.0, r * .12, r * .12, r * .04, WHITE, NEON, 8, 4);
  if (lid) b.oval(x, y + r * lid, z - r * .1, r * 1.1, r * .88, r * 1.1, skin, RUBBER, n, n * .6 | 0);
}
/** a tube with no kinks in it */
const bend = (b, P, r, c, kind, n, m) => {
  const C = new THREE.CatmullRomCurve3(P.map(p => new THREE.Vector3(...p))), at = t => { const q = t * (r.length - 1), i = Math.min(r.length - 2, q | 0); return r[i] + (r[i + 1] - r[i]) * (q - i); }, { normals: N, binormals: B } = C.computeFrenetFrames(m, false);
  b.loft(Array.from({ length: m + 1 }, (_, i) => { const o = C.getPointAt(i / m), k = at(C.getUtoTmapping(i / m)); return Array.from({ length: n }, (_, j) => { const a = -j / n * 2 * PI, x = cos(a) * k, y = sin(a) * k; return [o.x + N[i].x * x + B[i].x * y, o.y + N[i].y * x + B[i].y * y, o.z + N[i].z * x + B[i].z * y]; }); }), c, kind);
};
/** a fin standing along the river at x: points are [metres downstream, metres up] */
const fin = (b, x, f, y, pts, c, lean = 0, w = .09, kind = RUBBER) => { b.move(x, y, -f, PI / 2, lean, 0); b.slab(pts, w, .16, c, kind); b.pop(); };
const spike = (b, x, y, z, r, h, c, n = 4, lx = 0, lz = 0) => { b.move(x, y, z, 0, lx, lz); b.cyl(0, 0, 0, r, h, .02, n, c, RUBBER, false); b.pop(); };
function hull(b, W, phone, night) {
  const CH = 12, n = CH * (phone ? 2 : 4), A = rgb(W.skin), B = rgb(W.skin2), M = phone ? 5 : 9;              // twelve chambers a side, each blown up tight between its seams
  for (const k of [-1, 1]) {
    const rings = [], cols = [];
    for (let i = 0; i <= n; i++) {
      const f = -1.7 + (L + 2.2) * i / n, h = deckY(f), e = Math.sqrt(smooth(-1.75, .5, f)) * Math.sqrt(1 - smooth(L - .8, L + .55, f)), puff = (W.puff ?? .26) * Math.abs(sin(i / n * CH * PI)) ** .6, t = topY(f) + puff - .08, X = 2.5, Y = .1;
      const a = 1.94, z = 3.0 + puff, rx = (z - a) / 2, ry = .62 + puff * .4, ring = [[a, -.5]]; for (let m = 0; m <= M; m++) { const q = PI - PI * m / M; ring.push([a + rx + cos(q) * rx, t - ry + sin(q) * ry]); } ring.push([z + .06, .2], [z - .1, -.5]);
      rings.push(ring.map(([x, y]) => [k * (X + (x - X) * e), Y + (y - Y) * e, -f])); cols.push(Math.floor((i - (i % 2 ? 0 : .01)) / n * CH) % 2 ? B : A);
    }
    b.loft(rings, cols, RUBBER, true);
  }
  // the belt up its back: stripes, and arrows for anybody who is in doubt
  const N = phone ? 13 : 26, q = L / N; for (let i = 0; i < N; i++) { const f = i * q, y0 = deckY(f), y1 = deckY(f + q); b.quad([-1.97, y0, -f], [1.97, y0, -f], [1.97, y1, -f - q], [-1.97, y1, -f - q], W.belt[Math.floor(f + .01) % 2], RUBBER); }
  b.quad([-1.97, 0, 0], [1.97, 0, 0], [1.8, -.3, .6], [-1.8, -.3, .6], W.belt[1], RUBBER); b.quad([-1.97, deckY(L), -L], [1.97, deckY(L), -L], [1.9, -.4, -L - .1], [-1.9, -.4, -L - .1], W.belt[0], RUBBER);
  const on = (x, f) => { const g = (N => { const i = Math.min(N - 1, Math.floor(f / q)), t = f / q - i; return deckY(i * q) * (1 - t) + deckY(i * q + q) * t; })(N); return [x, g + .035, -f]; };      // on the belt as it is drawn, not as it is reckoned
  if (W === WEAR.hotdog) { for (let i = 0; i < 17; i++) { const f = .3 + i * .74, s = i % 2 ? 1 : -1; b.quad(on(-s * 1.15 - .2, f), on(-s * 1.15 + .2, f), on(s * 1.15 + .2, f + .74), on(s * 1.15 - .2, f + .74), W.arrow, RUBBER); } }
  else for (let i = 0; i < 7; i++) { const f = .5 + i * 1.75, N = phone ? 2 : 4; for (const s of [-1, 1]) for (let j = 0; j < N; j++) for (const h of [0, .25]) { const p = (q, g) => on(s * 1.2 * (1 - q / N), f + .65 * q / N + g); b.quad(p(j, h), p(j, h + .25), p(j + 1, h + .25), p(j + 1, h), W.arrow, night ? NEON : RUBBER); } }
}
const DRESS = {
  croc(b, W, phone) {
    for (const k of [-1, 1]) {
      for (let i = 0; i < (phone ? 9 : 14); i++) { const f = .3 + i * (phone ? 1.05 : .68); spike(b, k * 2.5, topY(f) - .02, -f, .3, .5 + .22 * (i % 2), i % 2 ? '#ffc832' : '#ff8a3a'); }
      b.oval(k * 2.62, 1.9, -10.5, .82, 1.75, 1.15, W.skin, RUBBER, 14, 9); eye(b, k * 2.66, 3.75, -10.2, .86, W.skin, '#ffd23a', .34);
      b.chunk(k * 2.45, .95, -12.5, .85, .72, 1.5, W.skin2, RUBBER, .7, 14, 8); b.oval(k * 2.35, 1.72, -13.4, .3, .28, .34, W.skin, RUBBER, 10, 6); b.oval(k * 2.35, 1.82, -13.5, .13, .12, .3, '#1f5a2c', RUBBER, 7, 4);
      for (let i = 0; i < 4; i++) spike(b, k * 3.24, 1.0, -11.7 - i * .62, .16, .46, WHITE, 4, 0, -k * .3);
      for (let i = 0; i < 5; i++) b.oval(k * 3.12, .9 + .3 * (i % 2), -2 - i * 1.7, .12, .3, .3, W.skin, RUBBER, 8, 5);
    }
    bend(b, [[2.5, .5, .4], [3.4, .75, 2], [4.0, 1.7, 3.1], [3.7, 2.9, 3.6], [3.0, 3.6, 3.3]], [.62, .54, .4, .26, .03], W.skin, RUBBER, phone ? 9 : 14, phone ? 10 : 22); for (const [x, y, z] of [[3.7, 1.35, 2.3], [4.25, 2.3, 3.2], [3.8, 3.35, 3.6]]) spike(b, x, y, z, .24, .5, '#ffc832', 4, 0, -.7);
  },
  pike(b, W, phone) {
    for (const k of [-1, 1]) {
      b.move(0, 0, .1, -k * .22); b.slab([[2.3, .1], [2.5, 1.2], [3.5, 2.6], [4.7, 4.1], [6.0, 4.7], [5.7, 3.4], [5.0, 2.3], [5.1, 1.2], [4.2, .5], [3.2, -.1]].map(([x, y]) => [k * x, y]), .12, .12, '#ff5f22', RUBBER); for (const [x, y, u, v] of [[3.0, .9, 5.6, 4.4], [3.2, .8, 5.3, 3.4], [3.3, .7, 4.8, 2.3], [3.3, .5, 4.8, 1.3]]) b.pole([k * x, y, .13], [k * u, v, .13], .075, .03, '#ffb03a', RUBBER, 5); b.pop();
      fin(b, k * 2.6, 3.2, topY(3.2) - .1, [[0, 0], [-.5, 1.3], [.7, 1.75], [2.3, 1.2], [2.7, 0]], '#ff6a2a', k * .2, .12); fin(b, k * 3.0, 8.6, .8, [[0, 0], [-1.3, .9], [-.3, 1.3], [.9, .6]], '#ff8a3a', k * 1.0, .1);
      const S = phone ? 8 : 18; for (let i = 0; i < S; i++) { const f = .8 + (i * 5.3) % 10, y = .45 + (i * .77) % 1.2 * (deckY(f) * .36 + .4); b.oval(k * 3.2, y, -f, .12, .15, .26, '#f4f0a0', RUBBER, 7, 4); }
      b.oval(k * 2.56, 1.7, -10.4, .72, 1.4, 1.1, W.skin, RUBBER, 12, 8); eye(b, k * 2.62, 3.3, -10.1, .8, W.skin, '#ffb01f', .4);
      b.chunk(k * 2.3, .66, -13.0, .8, .5, 1.9, W.skin2, RUBBER, .6, 14, 7); for (let i = 0; i < 5; i++) spike(b, k * 3.0, .92, -12 - i * .5, .1, .34, WHITE, 4, 0, -k * .2);
    }
  },
  longneck(b, W, phone) {
    for (const k of [-1, 1]) {
      for (let i = 0; i < (phone ? 8 : 16); i++) { const f = .6 + (i * 4.1) % 11, y = .5 + (i * .61) % 1 * (deckY(f) * .7 + .7); b.oval(k * (3.2 - .05 * y), y, -f, .14, .24 + .08 * (i % 3), .26 + .1 * (i % 2), '#3f5ccc', RUBBER, 8, 5); }
      for (let i = 0; i < 7; i++) { const f = .9 + i * 1.5; b.oval(k * 2.5, topY(f) + .1, -f, .2, .26, .34, '#ff8ab0', RUBBER, 8, 5); }
      for (const f of [2.6, 9.6]) b.chunk(k * 3.35, .15, -f, .75, .62, .9, W.skin, RUBBER, .75, 12, 7);
    }
    bend(b, [[2.5, .5, .4], [3.5, .7, 2], [4.2, 1.5, 3.3], [4.1, 2.7, 4.1], [3.3, 3.5, 4.0]], [.64, .54, .38, .24, .03], W.skin, RUBBER, phone ? 9 : 14, phone ? 10 : 22);
    // the neck goes up and over, and the head is asleep on the water, looking back at you
    bend(b, [[-2.5, .8, -11.2], [-3.3, 3.0, -12.8], [-4.8, 4.5, -14.0], [-6.5, 4.5, -14.4], [-7.6, 3.1, -13.9], [-7.8, 1.4, -12.8]], [.95, .8, .66, .6, .58, .64], W.skin, RUBBER, phone ? 12 : 18, phone ? 14 : 30); for (const [x, y, z] of [[-3.2, 3.8, -12.7], [-4.6, 5.25, -14], [-6.5, 5.2, -14.4], [-8.1, 3.6, -14.1]]) b.oval(x, y, z, .24, .22, .24, '#ff8ab0', RUBBER, 8, 5);
    b.chunk(-7.8, .95, -12.2, .95, .8, 1.15, W.skin, RUBBER, .75, 14, 9); b.chunk(-7.8, .58, -10.9, .86, .56, .95, W.skin2, RUBBER, .7, 14, 8); for (const s of [-1, 1]) { b.oval(-7.8 + s * .34, .98, -10.1, .1, .09, .08, '#3450b0', RUBBER, 6, 4); b.oval(-7.8 + s * .62, 1.42, -11.75, .42, .4, .42, W.skin2, RUBBER, 11, 7); b.tube([[-7.8 + s * .32, 1.36, -11.34], [-7.8 + s * .64, 1.24, -11.28], [-7.8 + s * .96, 1.36, -11.4]], [.045, .05, .045], INK, RUBBER, 5); }
    b.tube([[-8.4, .5, -10.2], [-7.8, .36, -9.98], [-7.2, .5, -10.2]], [.04, .05, .04], INK, RUBBER, 5);
  },
  hotdog(b, W, phone) {
    b.chunk(0, -.05, -L - .5, 1.75, .62, 1.0, W.belt[0], RUBBER, .8, 16, 8);
    for (const k of [-1, 1]) {
      const n = phone ? 14 : 28; for (let i = 0; i < n; i++) { const f = i * L / n, g = f + L / n, w = j => .16 * sin(j * 2.6) + .1; b.quad([k * 1.96, topY(f) - .35, -f], [k * 1.96, topY(g) - .35, -g], [k * (1.55 - w(g)), topY(g) - .1 + w(g), -g], [k * (1.55 - w(f)), topY(f) - .1 + w(f), -f], i % 2 ? '#5fc23a' : '#48a82e', RUBBER); }
      for (let i = 0; i < (phone ? 10 : 26); i++) { const f = .4 + (i * 3.7) % 12.2, x = 2.2 + (i * .37) % .75; b.oval(k * x, topY(f) + .1 - 1.1 * (x - 2.48) ** 2, -f, .08, .05, .14, '#fff2cc', RUBBER, 6, 4); }
      // two olives on cocktail sticks. They do look at you
      b.pole([k * 2.5, 2, -10.4], [k * 2.75, 5.4, -10.4], .07, .05, '#e8c890', WOOD, 6); b.oval(k * 2.7, 4.35, -10.4, .95, .8, .8, '#8fae2e', TOY, 16, 10); b.oval(k * 2.7, 4.35, -9.72, .52, .5, .1, WHITE, TOY, phone ? 12 : 20, 5); b.oval(k * 2.66, 4.32, -9.63, .3, .32, .06, '#d9281f', TOY, phone ? 10 : 18, 5); b.oval(k * 2.64, 4.32, -9.58, .14, .16, .05, INK, TOY, 12, 5);
      b.quad([k * 2.77, 5.4, -10.4], [k * 2.77, 4.95, -10.4], [k * 3.6, 5.05, -10.5], [k * 3.6, 5.5, -10.5], k > 0 ? '#ff5a4a' : '#22b8b0', CLOTH);
    }
  },
  dragon(b, W, phone) {
    for (const k of [-1, 1]) {
      for (let i = 0; i < (phone ? 7 : 10); i++) { const f = .5 + i * (phone ? 1.35 : .95); fin(b, k * 2.5, f, topY(f) - .1, [[.5, 0], [-.35, 0], [-.6, .55], [-.35, .95], [.2, .6]], '#ffd23a', k * .16, .06, NEON); }
      for (let i = 0; i < 10; i++) { const f = .1 + i * 1.35; b.tube([[k * 3.2, .2, -f], [k * 3.16, .5 + deckY(f) * .6, -f], [k * 2.9, topY(f) - .05, -f]], [.05, .05, .05], '#ffe08a', NEON, 4); }
      b.oval(k * 2.62, 1.9, -10.6, .85, 1.7, 1.15, '#ff5a1f', NEON, 14, 9); eye(b, k * 2.66, 3.8, -10.3, .84, '#ffd23a', '#22e0c0', .36); b.tube([[k * 2.7, 4.5, -10.8], [k * 3.5, 5.3, -11.2], [k * 3.7, 6.3, -10.8], [k * 3.3, 6.9, -10.3]], [.24, .18, .12, .04], '#ffd23a', NEON, 7);
      b.chunk(k * 2.4, .9, -12.6, .85, .66, 1.4, W.skin, RUBBER, .7, 14, 8); b.oval(k * 2.4, 1.6, -13.5, .32, .3, .32, '#ffd23a', NEON, 9, 6);
      b.sway({ dir: [k * .3, .2, 0], from: [k * 3, 1, -12.6], to: [k * 6, 2, -12], hz: .5, ph: k * .2 }, () => b.tube([[k * 3.0, 1.0, -12.9], [k * 4.0, 1.5, -13], [k * 4.8, 1.2, -12.6], [k * 5.6, 2.0, -12.1]], [.1, .09, .07, .03], '#ffe14a', NEON, 5));
      b.sway({ dir: [k * .15, 0, .2], from: [0, 2.8, -10.5], to: [0, 5, -9], hz: .7, ph: .3 }, () => { for (let i = 0; i < 4; i++) fin(b, k * 3.2, 10.6 - i * .5, 1.4 + i * .6, [[0, 0], [-1.5, .5], [-1.0, .8], [.4, .5]], i % 2 ? '#ff3f9a' : '#ffd23a', k * .7, .05, NEON); });
    }
    for (const k of [-1, 1]) fin(b, k * 2.75, 0, .6, [[1, 0], [.2, 1.2], [-1.2, 2.6], [-.9, 1.5], [-2, 1.6], [-1, .6], [-.4, 0]], '#ff3f9a', k * .3, .08, NEON);
  },
  falls(b, W, phone) {
    const foam = (x, y, z, r) => b.chunk(x, y, z, r, r * .82, r, '#ffffff', RUBBER, .9, 11, 7);
    for (const k of [-1, 1]) {
      for (let i = 0; i < (phone ? 7 : 13); i++) foam(k * (2.7 + .35 * ((i * 7) % 3) / 2), .1 + .12 * (i % 2), -1 - i * (phone ? 1.9 : 1.02), .5 + .16 * ((i * 5) % 3));
      for (let i = 0; i < 6; i++) foam(k * (1.9 + .42 * i % 1.7), .25 + .35 * (i % 2), -12.6 - .5 * (i % 3), .55 + .12 * (i % 3)); for (let i = 0; i < 3; i++) foam(k * (2.2 + .35 * i), .1, .9 - .4 * i, .5);
      foam(k * 2.65, 2.2, -10.5, 1.1); foam(k * 2.65, 3.1, -10.5, 1.0); eye(b, k * 2.66, 3.95, -10.1, .86, '#ffffff', '#2f8fe6', .42);
      // a rainbow each side, where a rainbow would have been over the chute if anybody had asked the chute
      ['#ff4f4f', '#ff9a2f', '#ffe03a', '#4fc860', '#3f8ff0'].forEach((c, i) => b.tor(k * 6.1, -.1, -8.4, 3.0 - i * .27, .15, c, RUBBER, 0, phone ? 5 : 7, phone ? 12 : 22, PI)); foam(k * 8.7, .1, -8.4, .7); foam(k * 3.5, .1, -8.4, .6);
    }
    for (let i = 0; i < 8; i++) { const x = -1.6 + i * .46, f = 5.2 + (i * 1.7) % 3; b.quad([x, deckY(f) + .03, -f], [x + .12, deckY(f) + .03, -f], [x + .12, deckY(f + 2.6) + .05, -f - 2.6], [x, deckY(f + 2.6) + .05, -f - 2.6], '#ffffff', RUBBER); }
  },
};

// ── the boards: PAD is 3.4 wide and 3 long; the far end is up ──────────────
const boardTop = {
  croc(b, W) { for (let i = 0; i < 7; i++) { const x = -1.56 + i * .52; b.tube([[x, .1, 0], [x, .12, -1.6], [x, .1, -3.1], [x * .9, .45, -3.6]], [.26, .28, .24, .1], W.board[i % 2], WOOD, 7); } for (const z of [-.5, -1.7, -2.8]) b.box(-1.8, .08, z - .1, 1.8, .42, z + .1, '#e8432e', CLOTH); },
  pike(b) { for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) b.box(-1.7 + i * .68, 0, -.66 * (j + 1), -1.03 + i * .68, .16, -.66 * j - .01, (i + j) % 2 ? '#fff2d4' : '#d23f3a', PAINT, 'b'); for (const x of [-1.76, 1.76]) b.box(x - .07, -.04, -3.34, x + .07, .24, .04, '#2f6fd0', PAINT); },
  longneck(b, W) { const N = 18, P = i => { const a = (i + .7) / (N + 1) * 2 * PI - PI / 2 * 0; return [sin(a) * 1.95, .1 + .16 * (i % 2 ? .4 : 1), -1.65 + cos(a) * 1.85]; }; for (let i = 0; i < N - 1; i++) { b.tri([0, .06, -1.65], P(i), P(i + 1), W.board[i % 2], CLAY); const [x, y, z] = P(i), [u, v, w] = P(i + 1); b.quad([x, y, z], [u, v, w], [u * 1.04, v + .16, -1.65 + (w + 1.65) * 1.04], [x * 1.04, y + .16, -1.65 + (z + 1.65) * 1.04], '#a8e07a', CLAY); } b.move(1.35, .15, -2.7); for (let i = 0; i < 7; i++) { const a = i / 7 * 2 * PI; b.oval(cos(a) * .3, .18, sin(a) * .3, .2, .1, .2, '#ff7ab0', CLAY, 7, 5); } b.oval(0, .28, 0, .18, .18, .18, '#ffd23a', CLAY, 8, 6); b.pop(); },
  hotdog(b, W) { for (let i = 0; i < 7; i++) b.box(-1.7 + i * .486, 0, -3.3, -1.7 + (i + 1) * .486, .15, 0, W.board[i % 2], CLOTH); b.pole([-1.7, .2, -3.3], [1.7, .2, -3.3], .16, .16, '#22b8b0', RUBBER, 8); },
  dragon(b, W) { b.box(-1.75, -.06, -3.35, 1.75, .1, .05, W.board[0], PAINT); for (const [a, c] of [[1.62, '#ff3f9a'], [1.4, '#22d8e8']]) { const z0 = -1.65 - a, z1 = -1.65 + a; for (const [p, q] of [[[-a, z0], [a, z0]], [[a, z0], [a, z1]], [[a, z1], [-a, z1]], [[-a, z1], [-a, z0]]]) b.pole([p[0], .15, p[1]], [q[0], .15, q[1]], .055, .055, c, NEON, 5); } },
  falls(b, W) { for (let i = 0; i < 6; i++) { const x = -1.45 + i * .58; b.pole([x, 0, .1], [x, 0, -3.4], .31, .31, W.board[i % 2], WOOD, 9); } for (const z of [-.5, -2.8]) b.box(-1.8, .05, z - .09, 1.8, .36, z + .09, '#5a6a7a', PAINT); },
};
function boardArrow(b, W, night) { const c = night ? '#ffe14a' : W === WEAR.croc || W === WEAR.falls ? '#ffffff' : W === WEAR.pike ? '#ffd23a' : W === WEAR.longneck ? '#ffffff' : '#2f3f8a', y = W === WEAR.croc ? .44 : W === WEAR.falls ? .4 : W === WEAR.longneck ? .3 : .2; for (const z of [-.7, -1.75]) for (const s of [-1, 1]) b.quad([s * .95, y, z], [s * .95, y, z - .42], [0, y, z - 1.05], [0, y, z - .63], c, night ? NEON : PAINT); }

// ── the people ─────────────────────────────────────────────────────────────
/** somebody in the crowd: a hundred triangles, a face, both arms up. Looks along +z */
function fan(b, r, W, card) {
  const sk = pick(r, SKINS), top = pick(r, W.fold), up = card || r() < .62, ph = r(), hop = up ? .2 + .1 * r() : .05, k = .92 + .22 * r(), F = (x, y, w, h, z, c) => b.quad([x - w, y - h, z], [x + w, y - h, z], [x + w, y + h, z], [x - w, y + h, z], c, CLAY); b.gloss = .15;
  b.move(0, 0, 0, (r() - .5) * .6, 0, 0, k); b.sway({ dir: [.03, hop, 0], hz: .9 + .35 * (r() * 3 | 0), ph }, () => {
    b.cyl(0, 0, 0, .13, .52, .21, 5, pick(r, ['#39405a', '#e8e0d0', '#5a4030', '#2f6a8a']), CLAY, false); b.cyl(0, .46, 0, .22, 1.04, .25, 6, top, CLAY, true); b.oval(0, 1.29, 0, .22, .24, .21, sk, CLAY, 7, 5);
    for (const s of [-1, 1]) { F(s * .085, 1.33, .055, .07, .205, WHITE); F(s * .08, 1.325, .026, .036, .215, INK); up ? b.pole([s * .23, .95, 0], [s * (card ? .2 : .4), 1.62, .08], .075, .06, sk, CLAY, 4) : b.pole([s * .24, .95, 0], [s * .3, .55, .16], .075, .06, sk, CLAY, 4); } F(0, 1.19, .07, .035, .2, '#7a1f24');
    const h = r(); if (h < .3) b.cyl(0, 1.44, 0, .17, 1.84, .01, 5, pick(r, W.fold), CLAY, false); else if (h < .55) { b.cyl(0, 1.41, 0, .33, 1.44, .33, 7, '#f0d49a', CLAY); b.cyl(0, 1.44, 0, .2, 1.6, .17, 6, '#f0d49a', CLAY); } else if (h < .85) b.oval(0, 1.38, -.04, .235, .19, .23, pick(r, ['#54342a', '#1f1a22', '#d8683a', '#e9c46a']), CLAY, 6, 4);
    if (card) { b.box(-.3, 1.6, .1, .3, 2.2, .14, '#ffffff', CLAY); b.tor(0, 1.82, .16, .12, .035, '#d0282c', CLAY, 0, 4, 9); b.pole([-.11, 1.86, .16], [.02, 2.1, .16], .035, .035, '#d0282c', CLAY, 4); }
  }); b.pop();
}
/** and at the watering hole, a small dinosaur */
function dino(b, r, W, big = 1) {
  const c = pick(r, ['#ff8a3a', '#ffc832', '#c86ae0', '#3fc8a0', '#ff6a86', '#5fb8f0']), ph = r(); b.gloss = .2; b.move(0, 0, 0, (r() - .5) * .7, 0, 0, big * (.85 + .3 * r()));
  b.sway({ dir: [.02, .1 + .16 * r(), 0], hz: .8 + .35 * (r() * 3 | 0), ph }, () => { b.oval(0, .55, 0, .3, .42, .32, c, CLAY, 8, 6); b.oval(0, .5, .1, .21, .32, .25, '#fff0cc', CLAY, 6, 5); b.pole([0, .42, -.2], [0, .3, -.85], .2, .02, c, CLAY, 5); b.oval(0, 1.12, .05, .24, .22, .28, c, CLAY, 8, 6); b.oval(0, 1.04, .28, .17, .12, .18, c, CLAY, 6, 5);
    for (const s of [-1, 1]) { b.oval(s * .14, 1.27, .16, .09, .1, .09, WHITE, CLAY, 6, 4); b.quad([s * .14 - .035, 1.23, .26], [s * .14 + .035, 1.23, .26], [s * .14 + .035, 1.32, .26], [s * .14 - .035, 1.32, .26], INK, CLAY); b.pole([s * .26, .72, .12], [s * .4, 1.0, .3], .06, .05, c, CLAY, 4); b.cyl(s * .16, 0, .04, .13, .3, .12, 5, c, CLAY, false); } for (let i = 0; i < 3; i++) spike(b, 0, 1.28 - i * .32, -.14 - i * .07, .09, .2, '#ff5a86', 4, -.8 - i * .3); }); b.pop();
}
const speaker = b => { b.box(-.6, 0, -.45, .6, 1.9, .45, '#2a2632', PAINT); for (const [y, r] of [[.55, .42], [1.4, .3]]) { b.sway({ dir: [0, 0, .06], hz: 2, ph: 0 }, () => b.oval(0, y, .45, r, r, .12, '#5a5468', RUBBER, 12, 5)); b.oval(0, y, .55, r * .35, r * .35, .08, '#ffd23a', RUBBER, 8, 4); } };
const drum = (b, c) => { b.cyl(0, 0, 0, .5, .95, .62, 12, c, PAINT, false); b.cyl(0, .95, 0, .63, 1.04, .63, 12, '#fff2d4', CLAY); b.cyl(0, .1, 0, .54, .2, .55, 12, '#ffd23a', PAINT, false); };

/** a string across the river between two posts: flags, or lamps, or both */
function line(b, R, s, H, sag, W, d = 1.2) {
  const w = R.halfW(s) + d, y0 = R.surfY(s), yaw = heading(R, s), C = cos(yaw), N = sin(yaw), at = (t, y) => [R.cx(s) + t * w * C, y0 + y, -s - t * w * N], Y = t => H - sag * (1 - t * t), n = 14; for (const k of [-1, 1]) { b.pole(at(k, -.8), at(k, H + .3), .13, .09, W.post, TRIM, 7); b.oval(...at(k, H + .4), .2, .2, .2, W.flags[0], PAINT, 8, 6); }
  for (let i = 0; i < n; i++) { const a = -1 + 2 * i / n, c = -1 + 2 * (i + 1) / n; b.beam(at(a, Y(a)), at(c, Y(c)), .035, '#f4ecd8', TRIM); }
  const m = Math.round(w * 1.7); for (let i = 1; i < m; i++) { const t = -1 + 2 * i / m, q = .3 / w, y = Y(t); if (W.lamp && i % 4 === 0) { b.oval(...at(t, y - .34), .24, .28, .24, W.night ? pick(() => (i * .37) % 1, W.fold) : W.lamp, NEON, 8, 6); continue; } b.sway({ dir: [.06, 0, .22], from: at(t, y), to: at(t, y - .75), hz: .9, ph: (i * .13) % 1 }, () => b.tri(at(t - q, y), at(t + q, y), at(t, y - .72), W.flags[i % W.flags.length], CLOTH)); }
}
/** the board over the way in */
function nameplate(name, W, phone) {
  const w = phone ? 512 : 1024, h = w / 4, cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'), [bg, ink, edge] = W.sign; g.scale(w / 1024, w / 1024);
  g.fillStyle = bg; g.fillRect(0, 0, 1024, 256); g.strokeStyle = edge; g.lineWidth = 18; g.strokeRect(17, 17, 990, 222); for (let x = 40; x < 1000; x += 47) for (const y of [17, 239]) { g.fillStyle = (x / 47 | 0) % 2 ? ink : '#ffffff'; g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill(); }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; let px = 150; do g.font = `900 ${px}px "Arial Rounded MT Bold", "Arial Black", system-ui, sans-serif`; while (g.measureText(name).width > 890 && (px -= 5)); g.lineWidth = px * .16; g.strokeStyle = edge; if (edge !== bg) g.strokeText(name, 512, 136); g.fillStyle = ink; g.fillText(name, 512, 136);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = phone ? 2 : 8; return t;
}

export class PoolLook {
  constructor(view, kit, R) {
    const P = this.P = R.level.pool, W = this.W = WEAR[P.wear], { phone } = kit; this.view = view; this.kit = kit; this.R = R; this.heat = 0; this.time = { value: 0 }; this.awake = -9; small(phone);
    const r = kit.rnd(41), list = [], step = phone ? (W.dinos ? 1.8 : 1.5) : .92, hw = s => R.halfW(s);
    for (let s = P.s - 1; s < P.to + 2; s += step) for (const side of [-1, 1]) for (let row = 0; row < (W.quay ? 1 : phone ? 1 : 2); row++) {
      if (r() < .16) continue; const at = s + r() * .5, d = W.quay ? -.15 - .3 * r() : .9 + row * 1.15 + r() * .6, x = R.cx(at) + side * (hw(at) + d), g = R.ground(x, -at), w = R.surfY(at), y = W.quay ? w + .55 : Math.max(g, w + .05); if (y > w + 3.4) continue; list.push({ s: at, x, y, z: -at, yaw: heading(R, at) - side * PI / 2, card: W.cards && r() < .3 });
    }
    const o = { mat: kit.paint({ time: this.time }), cast: false };
    kit.stretch('party ', list, (b, p) => b.coarse(W.dinos ? (phone ? .55 : .8) : phone ? .75 : 1, () => W.dinos ? dino(b, r, W) : fan(b, r, W, p.card)), o);
    const things = kit.mesh(kit.keep('party things', () => kit.build(b => phone ? this._things(b, r, phone) : b.coarse(.75, () => this._things(b, r, phone)))), { mat: o.mat });
    things.geometry.computeBoundingSphere(); things.geometry.boundingSphere.radius += 2; things.frustumCulled = true; kit.place(things, (P.s + P.to) / 2, 45);      // it stands still, so once it is behind you it is not drawn
    // the name of the place
    const t = nameplate(P.name, W, phone); kit.loose.push(t); const s = P.s - 3, sign = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 2.3), new THREE.MeshBasicMaterial({ map: t, color: W.night ? '#ffffff' : '#e6e2da', side: THREE.DoubleSide })); sign.position.set(R.cx(s), R.surfY(s) + 7.4, -s); sign.rotation.y = heading(R, s); kit.place(sign, s, 20); this.sign = sign;
  }
  _things(b, r, phone) {
    const { P, W, R } = this, put = (s, side, d, draw, turn = 0) => { const x = R.cx(s) + side * (R.halfW(s) + d), w = R.surfY(s), y = W.quay ? w + .55 : Math.max(R.ground(x, -s), w); b.move(x, y, -s, heading(R, s) - side * (PI / 2 - turn)); draw(b); b.pop(); };
    // posts and rope for the name, and strings of flags: never over the giant
    { const s = P.s - 3, w = R.halfW(s) + 1, y0 = R.surfY(s), h = heading(R, s), at = (x, y) => [R.cx(s) + x * cos(h), y0 + y, -s - x * sin(h)]; for (const k of [-1, 1]) { b.pole(at(k * w, -.8), at(k * w, 10), .2, .14, W.post, TRIM, 8); b.oval(...at(k * w, 10.1), .34, .34, .34, W.flags[0], PAINT, 10, 7); b.beam(at(k * w, 9.8), at(k * 4.4, 8.5), .07, '#f4ecd8', TRIM); b.beam(at(k * 4.4, 8.5), at(k * 4.4, 6.2), .1, W.post, TRIM); } b.beam(at(-4.5, 8.62), at(4.5, 8.62), .14, W.post, TRIM); b.beam(at(-4.5, 6.2), at(4.5, 6.2), .14, W.post, TRIM); }
    const G = P.giant.s; for (const s of [P.s + 6, G - 7, P.to + 1]) if (s < G - 4 || s > G + L + 2) line(b, R, s, 8.6, 1.5, W);
    for (const side of [-1, 1]) for (let s = P.s; s < P.to; s += 5.5) { const a = [s, s + 5.5].map(q => { const x = R.cx(q) + side * (R.halfW(q) + (W.quay ? .5 : 4.2)), y = Math.max(R.surfY(q), W.quay ? 0 : R.ground(x, -q)) + (W.quay ? 3.2 : 3.4); return [x, y, -q]; }); if (!W.quay) b.pole([a[0][0], a[0][1] - 4, a[0][2]], [a[0][0], a[0][1] + .1, a[0][2]], .09, .07, W.post, TRIM, 6);
      const M = 8; let p = a[0]; for (let i = 1; i <= M; i++) { const t = i / M, q = a[0].map((v, j) => v + (a[1][j] - v) * t); q[1] -= 1.9 * t * (1 - t); if (!phone) b.beam(p, q, .03, '#f4ecd8', TRIM); W.lamp && i % 2 ? b.oval(q[0], q[1] - .2, q[2], .17, .2, .17, W.night ? W.fold[i % W.fold.length] : W.lamp, NEON, 7, 5) : b.tri([q[0], q[1], q[2] + .26], [q[0], q[1], q[2] - .26], [q[0], q[1] - .6, q[2]], W.flags[i % W.flags.length], CLOTH); p = q; } }
    // music
    for (const [s, side] of [[P.s + 9, 1], [G + 3, -1], [G + 6, 1]]) put(s, side, W.quay ? -.3 : 3.2, b => { if (W === WEAR.croc || W.dinos) for (const x of [-1.4, 0, 1.4]) { b.move(x, 0, 0); drum(b, W.fold[(x + 2 | 0) % 3]); b.pop(); } else { b.move(-.7, 0, 0, .15); speaker(b); b.pop(); b.move(.7, 0, 0, -.15); speaker(b); b.pop(); } });
    if (W.quay) for (const side of [-1, 1]) for (let s = P.s - 2; s < P.to + 2; s += 3) { const x = q => R.cx(q) + side * R.halfW(q), y = R.surfY(s + 1.5) + .4; b.quad([x(s) - side * .75, y, -s], [x(s) + side * .8, y, -s], [x(s + 3) + side * .8, y, -s - 3], [x(s + 3) - side * .75, y, -s - 3], '#6a4a8a', PLANK); b.quad([x(s) - side * .75, y, -s], [x(s + 3) - side * .75, y, -s - 3], [x(s + 3) - side * .75, y - .5, -s - 3], [x(s) - side * .75, y - .5, -s], '#3a2456', PLANK); b.beam([x(s) - side * .78, y - .06, -s], [x(s + 3) - side * .78, y - .06, -s - 3], .07, s / 3 % 2 > 1 ? '#ff3f9a' : '#22d8e8', NEON); }
    // and what only this place has
    const own = { pike: b => { for (const x of [-1.6, 1.6]) { b.pole([x, -.3, 0], [x, 3.4, 0], .11, .07, '#ffffff', BIRCH, 6); for (let i = 0; i < 9; i++) b.oval(x + .5 * sin(i * 2.4), 2 + i * .22, .5 * cos(i * 2.4), .5, .3, .5, i % 2 ? '#6fb83a' : '#8fd04a', CLAY, 6, 4); } }, hotdog: (b, i) => { const c = i % 2 ? '#ffd23a' : '#e8342a'; b.cyl(0, 0, 0, .62, 1.7, .62, 12, c, PAINT); b.cyl(0, 1.7, 0, .5, 2.05, .2, 12, c, PAINT); b.cyl(0, 2.05, 0, .16, 2.6, .05, 8, WHITE, PAINT); b.box(-.4, .5, .6, .4, 1.3, .66, WHITE, PAINT); },
      falls: b => { b.box(-2, 0, -.2, 2, .95, .3, '#ffffff', PAINT); b.box(-2.1, .95, -.3, 2.1, 1.08, .5, '#2f8fe6', PAINT); }, croc: b => { for (const x of [-1.2, 1.2]) { b.pole([x, -.2, 0], [x, 3.2, 0], .1, .07, W.post, WOOD, 6); b.oval(x, 3.1, .3, .34, .42, .34, '#ffb84a', NEON, 9, 7); b.oval(x, 3.1, .3, .2, .5, .2, '#e8432e', PAINT, 7, 5); } } }[P.wear];
    if (own) [[P.s + 3, -1], [P.s + 17, 1], [P.s + 24, -1], [P.to - 6, -1], [P.to - 3, 1]].forEach(([s, side], i) => put(s, side, 2.5, b => own(b, i), .3));
    if (!phone && !W.dinos) [[P.s + 5, 1], [P.s + 13, -1], [P.s + 20, 1], [G + 1, -1], [G + 8, 1], [P.to - 2, -1]].forEach(([s, side], i) => put(s, side, W.quay ? -.35 : .7, b => guest(b, r, { do: ['up', 'can', 'wave'][i % 3], top: W.fold[i % W.fold.length] })));
  }
  piece(id, body) {
    const { kit, W, P } = this, { phone } = kit;
    if (id === 'giant') {
      const g = new THREE.Group(), m = kit.mesh(kit.keep('giant', () => kit.build(b => { b.lean = phone; hull(b, W, phone, W.night); DRESS[P.wear](b, W, phone); }, { at: 'float' }))), pool = this.view.sim.pieces.pool; g.add(m); g.userData.wet = [{ x: 0, y: -.2, z: -6, L: 6.6, H: 2.6, dx: 0, dz: 1 }];
      let eyes = null; if (P.wear === 'longneck') { eyes = kit.mesh(kit.keep('giant eye', () => kit.build(b => { for (const s of [-1, 1]) eye(b, -7.8 + s * .64, 1.5, -11.62, .43, W.skin2, '#ffb01f', .3); }, { at: 'float' })), { cast: false }); eyes.visible = false; g.add(eyes); }
      let was = 0, hit = -9; g.userData.tick = t => { const n = pool.giant.on.size, now = kit.sim.clock; if (n !== was) { was = n; hit = now; } const q = now - hit, a = q < 1.6 ? Math.exp(-q * 3.2) * sin(q * 15) : 0; m.scale.set(1 + .018 * a, 1 - .035 * a + .008 * sin(t * 1.7), 1); if (eyes) eyes.visible = now - this.awake < 2.6; }; return g;
    }
    const g = new THREE.Group(), base = b => { if (W.dinos) { for (const [x, z] of [[0, 0], [.9, .7], [-.9, -.6]]) b.chunk(x, -.2, z, 1.0, .3, .9, '#3f8f3e', CLAY, .8, 10, 6); return; } b.box(-1.5, -.12, -1.3, 1.5, .1, 1.3, W.night ? '#3a1a58' : '#9a6a3c', PLANK); for (const x of [-1.35, 0, 1.35]) W === WEAR.pike || W === WEAR.falls ? b.pole([x, -.12, 1.5], [x, -.12, -1.5], .34, .34, '#c8743a', WOOD, 9) : b.pole([x, -.12, 1.5], [x, -.12, -1.5], .3, .3, W.fold[1], RUBBER, 9); }, top = b => { b.move(0, .22, 1.62, 0, .13); boardTop[P.wear](b, W); boardArrow(b, W, W.night); b.pop(); };
    if (phone) { g.add(kit.mesh(kit.keep('board', () => kit.build(b => { base(b); top(b); }, { at: 'float' })), { cast: false })); }
    else { g.add(kit.mesh(kit.keep('board base', () => kit.build(base, { at: 'float' })), { cast: false })); const h = new THREE.Group(), t = kit.mesh(kit.keep('board top', () => kit.build(top, { at: 'float' }))); h.position.set(0, .2, 1.45); t.position.set(0, -.2, -1.45); h.add(t); g.add(h); g.userData.hinge = h; }
    g.userData.wet = [{ x: 0, y: -.1, z: 0, L: 1.6, H: 1.6 }]; const h = g.userData.hinge || g; g.userData.tick = (t, dt, p) => { const q = kit.sim.clock - p.board.hit, a = q >= 0 && q < 2.4 ? Math.exp(-q * 2.6) : 0; if (h !== g) h.rotation.x = -.30 * a * cos(q * 17) + .012 * sin(t * 2.1 + p.s); else g.children[0].rotation.x = -.12 * a * cos(q * 17); }; return g;
  }
  raft(q) {
    const { kit, W } = this; return kit.mesh(kit.keep('party boat' + q.party, () => kit.build(b => {
      const r = kit.rnd(60 + q.party), A = W.fold[q.party % W.fold.length], B = W.fold[(q.party + 2) % W.fold.length]; b.gloss = .3;
      if (W.dinos) { b.pole([-.62, .02, 2.7], [-.62, .02, -2.7], .62, .5, '#8a5a34', WOOD, 11); b.pole([.62, .02, 2.6], [.62, .02, -2.8], .55, .6, '#9a683e', WOOD, 11); for (const [x, z, a] of [[-.2, -1.1, 1.2], [.3, .7, -1.4]]) { b.move(x, .5, z, a); dino(b, r, W, 1.25); b.pop(); } return; }
      for (const s of [-1, 1]) b.tube([[s * 1.0, .12, 2.2], [s * 1.08, .12, 0], [s * 1.0, .12, -2.2]], [.4, .44, .4], A, RUBBER, kit.phone ? 8 : 12); for (const z of [2.25, -2.25]) b.tube([[-1.0, .12, z], [0, .14, z * 1.14], [1.0, .12, z]], [.4, .42, .4], B, RUBBER, kit.phone ? 8 : 12); b.box(-1, .1, -2.1, 1, .34, 2.1, W.night ? '#5a3a86' : '#d8a868', PLANK);
      for (const [x, z, a, o] of [[-.45, -1.2, 1.0, { do: 'up' }], [.45, .1, -1.2, { do: 'bucket' }], [-.4, 1.3, .7, { do: 'wave' }]]) { b.move(x, .34, z, a * -1); guest(b, r, { ...o, top: W.fold[(q.party * 3 + (z + 2 | 0)) % W.fold.length] }); b.pop(); }
      tin(b, .55, .48, -1.2, A); tin(b, .3, .48, 1.4, B); bucket(b, .6, .5, 1.1, B, 1.3);
    }, { at: 'float' })), { soft: 1 });
  }
  /** something happened at the party: they jump faster for a while, and it rains paper */
  event(e) {
    const { view, W, P, R } = this, loud = { up: .35, out: .8, bounce: .3, roar: 1.1, prize: 1.4 }[e.what] || 0; if (!loud) return; this.heat = Math.min(2.4, this.heat + loud);
    if (e.what === 'out') { this.awake = view.sim.clock; for (let i = 0; i < 4; i++) view.burst(e.x, e.y + .4, e.z, 5, 4, .11, W.fold[i % W.fold.length], 1.6); }
    if (e.what === 'prize' || e.what === 'roar') for (const s of [-1, 1]) for (let i = 0; i < 4; i += e.what === 'prize' ? 1 : 2) { const at = -e.z - 3 + i * 3; view.burst(R.cx(at) + s * (R.halfW(at) + .5), R.surfY(at) + 2.6, -at, 6, 5, .13, W.fold[i % W.fold.length], 2); }
  }
  update(dt) { this.heat *= Math.exp(-dt * .5); this.time.value += dt * (1 + .55 * this.heat); }
}
