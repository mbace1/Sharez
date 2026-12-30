// CONSTRUCTION KARTS on the disk: 160×100, CGA palette 1 only.
// A digger as big as a hill, a road that comes off its shoulder, a hoop over
// the road, and a dump truck in front of you going for it.
export default function cover(g, { W, H, CGA }) {
  const { k, c, m, w } = CGA;
  const px = (x, y, f) => { g.fillStyle = f; g.fillRect(x | 0, y | 0, 1, 1); };
  const rect = (x, y, a, b, f) => { g.fillStyle = f; g.fillRect(x | 0, y | 0, a | 0, b | 0); };
  // fill wherever `inside` says so; two colours make a dithered third
  const fill = (x0, y0, x1, y1, inside, a, b = a) => { for (let y = y0 | 0; y <= y1; y++) for (let x = x0 | 0; x <= x1; x++) if (inside(x, y)) px(x, y, (x + y) & 1 ? a : b); };
  const poly = (pts, a, b = a) => { const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]); fill(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), (x, y) => { let q = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [ax, ay] = pts[i], [bx, by] = pts[j]; if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) q = !q; } return q; }, a, b); };
  const inked = (pts, a, b) => { for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) poly(pts.map(([x, y]) => [x + dx, y + dy]), k); poly(pts, a, b); };
  const disc = (x0, y0, r, a, b = a) => fill(x0 - r, y0 - r, x0 + r, y0 + r, (x, y) => (x - x0) ** 2 + (y - y0) ** 2 <= r * r, a, b);

  // sky: cyan, thinning to white at the hills; a fat sun
  rect(0, 0, W, 34, c); fill(0, 26, W - 1, 46, () => true, c, w); rect(0, 44, W, 14, w);
  disc(26, 20, 11, w);
  for (const [x, y] of [[58, 9], [140, 7]]) { disc(x, y, 4, w); disc(x + 6, y - 1, 5, w); disc(x + 13, y, 4, w); }

  // the digger: boom up and over, bucket hanging above the road
  inked([[118, 50], [118, 30], [130, 24], [150, 24], [154, 50]], m); inked([[122, 34], [131, 29], [139, 29], [139, 42], [122, 42]], w, c);
  inked([[119, 34], [94, 8], [100, 4], [126, 28]], m); inked([[95, 5], [102, 9], [85, 29], [79, 26]], m); inked([[74, 25], [90, 28], [87, 38], [76, 38]], k, w);
  inked([[108, 50], [160, 50], [160, 60], [108, 60]], k, w);

  // ground, and the road out of the distance to the bottom of the picture
  fill(0, 56, W - 1, H - 1, () => true, m, k);
  const edge = (y) => { const t = (y - 52) / 48, bend = 34 * (1 - t) ** 2; return [80 - bend - 4 - t * 78, 80 - bend + 4 + t * 92]; };
  for (let y = 52; y < H; y++) {
    const t = (y - 52) / 48, [a, b] = edge(y), row = Math.floor(9 / (t + 0.13)) & 1;
    for (let x = Math.max(0, a | 0); x < Math.min(W, b); x++) { const s = (x - a) / (b - a), col = Math.floor(s * 6) & 1; px(x, y, s < 0.05 || s > 0.95 ? (row ? m : w) : row ^ col ? w : c); }
  }
  // a hoop over the road
  for (let i = 0; i < 90; i++) { const a = Math.PI + i / 89 * Math.PI, x = 58 + Math.cos(a) * 25, y = 62 + Math.sin(a) * 25; disc(x, y, 3, k); }
  for (let i = 0; i < 90; i++) { const a = Math.PI + i / 89 * Math.PI, x = 58 + Math.cos(a) * 25, y = 62 + Math.sin(a) * 25; disc(x, y, 2, Math.floor(i / 9) & 1 ? w : m); }

  // the dump truck, from behind and big
  const X = 92, Y = 62;
  fill(X - 24, Y + 31, X + 26, Y + 36, (x, y) => ((x - X - 1) / 25) ** 2 + ((y - Y - 33) / 3) ** 2 <= 1, k);
  inked([[X - 9, Y + 4], [X - 7, Y - 13], [X + 9, Y - 13], [X + 11, Y + 4]], w);                 // the driver
  disc(X + 1, Y - 12, 8, k); disc(X + 1, Y - 12, 7, c, w); for (const d of [-5, 0, 5]) inked([[X + d - 2, Y - 17], [X + d + 1, Y - 23], [X + d + 4, Y - 17]], c);
  inked([[X - 25, Y], [X + 27, Y], [X + 22, Y + 18], [X - 20, Y + 18]], c); rect(X - 23, Y + 2, 48, 2, w); for (const d of [-11, 1, 13]) rect(X + d, Y + 5, 1, 12, k);
  inked([[X - 18, Y + 18], [X + 20, Y + 18], [X + 20, Y + 27], [X - 18, Y + 27]], m); rect(X - 15, Y + 21, 5, 3, w); rect(X + 12, Y + 21, 5, 3, w);
  for (const d of [-25, 17]) { rect(X + d, Y + 16, 11, 18, k); rect(X + d + 1, Y + 18, 9, 1, w); rect(X + d + 1, Y + 23, 9, 1, w); rect(X + d + 1, Y + 28, 9, 1, w); }
  // drift sparks
  for (let i = 0; i < 26; i++) { const a = 0.3 + i * 0.61 % 1.2, r = 5 + i * 7 % 19; px(X - 26 - Math.cos(a) * r, Y + 33 - Math.sin(a) * r * 0.8, i % 3 ? w : m); }
}
