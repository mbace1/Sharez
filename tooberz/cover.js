// TOOBERZ's cover: 160×100, CGA palette 1 only. The logo (js/logo.js) in pixels: seven inflatables going
// over a waterfall, two of them swim rings that have seen it coming, and two tubers who already went.
const LETTERS = {        // the line down the middle of each bent tube
  T: [[[0, 0], [54, 0]], [[27, 0], [27, 84]]], E: [[[42, 0], [0, 0], [0, 84], [42, 84]], [[0, 42], [35, 42]]], Z: [[[0, 0], [48, 0], [0, 84], [48, 84]]],
  B: [[[24, 0], [0, 0], [0, 84], [28, 84], [42, 78], [50, 62], [42, 46], [28, 40], [0, 40]], [[24, 0], [38, 6], [44, 20], [38, 34], [28, 40]]],
  R: [[[0, 84], [0, 0], [25, 0], [40, 6], [46, 21], [40, 37], [25, 43], [0, 43]], [[21, 43], [46, 84]]],
};
export default function cover(g, { W, H, CGA }) {
  const px = (x, y, c, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
  const disc = (x, y, r, c) => { for (let j = Math.floor(y - r); j <= y + r; j++) for (let i = Math.floor(x - r); i <= x + r; i++) if ((i - x) ** 2 + (j - y) ** 2 <= r * r) px(i, j, c); };
  const S = .204, X = 9, Y = 7, at = (x, y) => [X + x * S, Y + y * S];        // the logo's own numbers, a fifth of the size
  px(0, 0, CGA.k, W, H);
  // the sky: magenta, thicker toward the water
  for (let y = 0; y < 76; y++) for (let x = 0; x < W; x++) if (y > 30 ? (x + y * 2) % 4 === 0 && (y > 52 || y % 2) : (x * 5 + y * 3) % 31 === 0) px(x, y, CGA.m);
  // the river, flat and then over the edge
  const BED = [[-60, 178], [60, 176], [262, 174], [352, 178], [436, 194], [512, 226], [572, 276], [606, 340]], bed = [];
  for (let i = 1; i < BED.length; i++) for (let k = 0; k < 24; k++) bed.push([0, 1].map((m) => BED[i - 1][m] + (BED[i][m] - BED[i - 1][m]) * k / 24));
  const water = (o, r, c, step = 1) => bed.forEach(([x, y], i) => { if (i % step) return; const lean = Math.max(0, (x - 352) / 260), [a, b] = at(x - o * lean, y + o * (1 - lean * .5)); disc(a, b, r, c); });
  // the pool at the bottom of it
  for (let y = 72; y < H; y++) for (let x = 0; x < W; x++) { const wave = y - 74 - Math.sin(x * .16) * 1.4; if (wave < 0) continue; px(x, y, wave < 1.2 ? CGA.w : (x + y) % 2 ? CGA.c : (x * 3 + y * 7) % 23 === 0 ? CGA.w : CGA.k); }
  water(12, 8.2, CGA.k); water(12, 6.2, CGA.c); water(-10, 1.3, CGA.w); water(10, .8, CGA.w, 7); water(26, .8, CGA.k, 5);
  // the letters: ink first, all of them, then the vinyl with the light on it
  const word = [['T', 30, 46, -9, CGA.m], ['B', 353, 44, 6, CGA.m], ['E', 443, 59, 13, CGA.w], ['R', 523, 87, 24, CGA.m], ['Z', 602, 141, 40, CGA.w]];
  const tube = ([ch, lx, ly, rot, c], r, col, dx = 0, dy = 0) => { const a = rot * Math.PI / 180, ca = Math.cos(a) * 1.1, sa = Math.sin(a) * 1.1;
    for (const line of LETTERS[ch]) for (let i = 1; i < line.length; i++) for (let k = 0; k <= 20; k++) { const u = line[i - 1][0] + (line[i][0] - line[i - 1][0]) * k / 20, v = line[i - 1][1] + (line[i][1] - line[i - 1][1]) * k / 20, [x, y] = at(lx + u * ca - v * sa, ly + u * sa + v * ca); disc(x + dx, y + dy, r, col || c); } };
  const rings = [[156, 92, 9, CGA.m, 2, 2], [268, 86, 10.4, CGA.c, 2.6, 3]].map(([x, y, ...q]) => [...at(x, y), ...q]);
  word.forEach((l) => tube(l, 5, CGA.k, 0, 1)); rings.forEach(([x, y, r]) => disc(x, y + 1, r + 4.6, CGA.k));
  word.forEach((l) => { tube(l, 2.9); tube(l, .5, l[4] === CGA.w ? CGA.c : CGA.w, -1, -1); });
  for (const [x, y, r, c, ex, ey] of rings) {
    for (let j = -14; j <= 14; j++) for (let i = -14; i <= 14; i++) { const d = Math.hypot(i, j); if (d <= r + 2.5 && d > r - 2.6) px(x + i, y + j, Math.floor((Math.atan2(j, i) / Math.PI + 1.1) * 4) % 2 ? CGA.w : c); }
    disc(x, y, r - 3.6, CGA.w); disc(x + ex, y + ey, 2.4, CGA.k); px(x + ex - 1, y + ey - 1, CGA.w);
  }
  // where it lands
  for (const [x, y, r] of [[122, 80, 5], [129, 76, 6], [138, 77, 6], [146, 81, 4], [150, 70, 1], [117, 72, 1], [153, 75, 1]]) disc(x, y, r + 1.4, CGA.k);
  for (const [x, y, r] of [[122, 80, 5], [129, 76, 6], [138, 77, 6], [146, 81, 4], [150, 70, 1], [117, 72, 1], [153, 75, 1]]) disc(x, y, r, CGA.w);
  for (const [x, y] of [[124, 83], [131, 80], [140, 81]]) disc(x, y, 1.6, CGA.c);
  // a tuber: the ring, a body, two eyes and a can held up
  const tuber = (x, y, s, c, hat) => {
    const el = (a, b, col) => { a = Math.round(a); b = Math.round(b); for (let j = -b; j <= b; j++) for (let i = -a; i <= a; i++) if ((i / a) ** 2 + (j / b) ** 2 <= 1.02) px(x + i, y + j, col); };
    el(12 * s + 2, 5 * s + 2, CGA.k); el(12 * s, 5 * s, c); for (let k = -1; k <= 1; k += 2) px(x + k * 8 * s - 1, y - 2 * s, CGA.w, 3, 4 * s);
    disc(x, y - 5 * s, 5.4 * s + 1, CGA.k); disc(x, y - 5 * s, 5.4 * s, hat);
    for (const k of [-1, 1]) { disc(x + k * 2.2 * s, y - 7 * s, 1.7 * s, CGA.w); px(x + k * 2.2 * s, y - 7 * s, CGA.k, 2, 2); }
    px(x - 2, y - 3 * s, CGA.k, 5, 1); px(x + 9 * s - 1, y - 11 * s - 1, CGA.k, 5 * s + 2, 7 * s + 2); px(x + 9 * s, y - 11 * s, c === CGA.m ? CGA.c : CGA.m, 5 * s, 7 * s); px(x + 9 * s, y - 11 * s, CGA.w, 5 * s, 1);
  };
  tuber(66, 86, 1, CGA.w, CGA.c); tuber(26, 88, 1.2, CGA.m, CGA.m);
}
