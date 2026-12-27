// TOOBERZ's cover: 160×100, CGA palette 1 only. The logo (js/logo.js) in pixels: seven pool toys in a
// row, two of them swim rings with somebody in one, and two tubers on the water under it.
const LETTERS = {        // the line down the middle of each bent tube
  T: [[[0, 0], [54, 0]], [[27, 0], [27, 84]]], E: [[[42, 0], [0, 0], [0, 84], [42, 84]], [[0, 42], [35, 42]]], Z: [[[0, 0], [48, 0], [0, 84], [48, 84]]],
  B: [[[24, 0], [0, 0], [0, 84], [28, 84], [42, 78], [50, 62], [42, 46], [28, 40], [0, 40]], [[24, 0], [38, 6], [44, 20], [38, 34], [28, 40]]],
  R: [[[0, 84], [0, 0], [25, 0], [40, 6], [46, 21], [40, 37], [25, 43], [0, 43]], [[21, 43], [46, 84]]],
};
export default function cover(g, { W, H, CGA }) {
  const px = (x, y, c, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
  const disc = (x, y, r, c) => { for (let j = Math.floor(y - r); j <= y + r; j++) for (let i = Math.floor(x - r); i <= x + r; i++) if ((i - x) ** 2 + (j - y) ** 2 <= r * r) px(i, j, c); };
  const S = .214, X = 6, Y = 14, at = (x, y) => [X + x * S, Y + y * S];        // the logo's own numbers, a fifth of the size
  px(0, 0, CGA.k, W, H);
  // the sky: magenta, thicker toward the water
  for (let y = 0; y < 76; y++) for (let x = 0; x < W; x++) if (y > 30 ? (x + y * 2) % 4 === 0 && (y > 52 || y % 2) : (x * 5 + y * 3) % 31 === 0) px(x, y, CGA.m);
  // the pool at the bottom of it
  for (let y = 72; y < H; y++) for (let x = 0; x < W; x++) { const wave = y - 74 - Math.sin(x * .16) * 1.4; if (wave < 0) continue; px(x, y, wave < 1.2 ? CGA.w : (x + y) % 2 ? CGA.c : (x * 3 + y * 7) % 23 === 0 ? CGA.w : CGA.k); }
  // the letters: ink first, all of them, then the vinyl with the light on it
  const word = [['T', 30, 52, -9, CGA.c], ['B', 328, 41, -3, CGA.c], ['E', 415, 44, 4, CGA.w], ['R', 493, 44, 3, CGA.m], ['Z', 581, 52, 10, CGA.m]];
  const tube = ([ch, lx, ly, rot, c], r, col, dx = 0, dy = 0) => { const a = rot * Math.PI / 180, ca = Math.cos(a) * 1.1, sa = Math.sin(a) * 1.1;
    for (const line of LETTERS[ch]) for (let i = 1; i < line.length; i++) for (let k = 0; k <= 20; k++) { const u = line[i - 1][0] + (line[i][0] - line[i - 1][0]) * k / 20, v = line[i - 1][1] + (line[i][1] - line[i - 1][1]) * k / 20, [x, y] = at(lx + u * ca - v * sa, ly + u * sa + v * ca); disc(x + dx, y + dy, r, col || c); } };
  const rings = [[148, 96, 9.4, CGA.m], [254, 90, 9.4, CGA.c]].map(([x, y, ...q]) => [...at(x, y).map(Math.round), ...q]), [hx, hy] = rings[1];
  const arm = (d) => { for (let k = 0; k <= 9; k++) disc(hx + d * (9 + k * .3), hy - 7 - k, k > 7 ? 3.4 : 2.6, CGA.k); };
  arm(-1); arm(1); word.forEach((l) => tube(l, 5, CGA.k, 0, 1)); rings.forEach(([x, y, r]) => disc(x, y + 1, r + 4.6, CGA.k));
  for (const d of [-1, 1]) for (let k = 0; k <= 9; k++) disc(hx + d * (9 + k * .3), hy - 7 - k, k > 7 ? 2.3 : 1.5, CGA.m);
  word.forEach((l) => { tube(l, 2.9); tube(l, .5, l[4] === CGA.w ? CGA.c : CGA.w, -1, -1); });
  for (const [x, y, r, c] of rings) for (let j = -14; j <= 14; j++) for (let i = -14; i <= 14; i++) { const d = Math.hypot(i, j); if (d <= r + 2.5 && d > r - 3) px(x + i, y + j, Math.floor((Math.atan2(j, i) / Math.PI + 1.1) * 4) % 2 ? CGA.w : c); }
  // whoever is in the second one: a hat, two eyes and a big mouth
  disc(hx, hy - 1, 7.4, CGA.k); disc(hx, hy - 1, 6.4, CGA.m); px(hx - 7, hy - 7, CGA.k, 15, 3); px(hx - 6, hy - 6, CGA.w, 13, 1); px(hx - 4, hy - 11, CGA.k, 9, 5); px(hx - 3, hy - 10, CGA.w, 7, 3); px(hx - 3, hy - 8, CGA.c, 7, 1);
  for (const [k, r] of [[-3, 2.2], [3, 2.6]]) { disc(hx + k, hy - 2, r, CGA.w); px(hx + k, hy - 2, CGA.k, 2, 2); } px(hx - 2, hy + 2, CGA.k, 5, 3); px(hx - 1, hy + 4, CGA.w, 3, 1);
  // a tuber: the ring, a body, two eyes and a can held up
  const tuber = (x, y, s, c, hat) => {
    const el = (a, b, col) => { a = Math.round(a); b = Math.round(b); for (let j = -b; j <= b; j++) for (let i = -a; i <= a; i++) if ((i / a) ** 2 + (j / b) ** 2 <= 1.02) px(x + i, y + j, col); };
    el(12 * s + 2, 5 * s + 2, CGA.k); el(12 * s, 5 * s, c); for (let k = -1; k <= 1; k += 2) px(x + k * 8 * s - 1, y - 2 * s, CGA.w, 3, 4 * s);
    disc(x, y - 5 * s, 5.4 * s + 1, CGA.k); disc(x, y - 5 * s, 5.4 * s, hat);
    for (const k of [-1, 1]) { disc(x + k * 2.2 * s, y - 7 * s, 1.7 * s, CGA.w); px(x + k * 2.2 * s, y - 7 * s, CGA.k, 2, 2); }
    px(x - 2, y - 3 * s, CGA.k, 5, 1); px(x + 9 * s - 1, y - 11 * s - 1, CGA.k, 5 * s + 2, 7 * s + 2); px(x + 9 * s, y - 11 * s, c === CGA.m ? CGA.c : CGA.m, 5 * s, 7 * s); px(x + 9 * s, y - 11 * s, CGA.w, 5 * s, 1);
  };
  tuber(124, 86, 1, CGA.w, CGA.c); tuber(34, 88, 1.2, CGA.m, CGA.m);
}
