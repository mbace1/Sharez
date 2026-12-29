// The skull at the end of the table, in four colours.
export default function cover(g, { W, H, CGA }) {
  const { k, c, m, w } = CGA, px = (x, y, q, col) => { g.fillStyle = col; g.fillRect(x, y, q, 1); };
  g.fillStyle = k; g.fillRect(0, 0, W, H);
  // rays out of its head
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const a = Math.atan2(y - 44, x - 80) / Math.PI * 14, n = Math.floor(a + 28) % 4, d = Math.hypot(x - 80, y - 44); if (n === 0 && (x + y) % 2 === 0 && d > 30) px(x, y, 1, m); if (n === 2 && x % 2 === 0 && y % 2 === 0 && d > 36) px(x, y, 1, c); }
  // horns, then the head over them
  const disc = (cx, cy, rx, ry, col) => { for (let y = Math.ceil(cy - ry); y <= cy + ry; y++) { const h = Math.round(rx * Math.sqrt(Math.max(0, 1 - ((y - cy) / ry) ** 2))); px(cx - h, y, h * 2 + 1, col); } };
  for (const s of [-1, 1]) for (let i = 0; i < 40; i++) { const u = i / 39, x = Math.round(80 + s * (24 + 17 * Math.sin(u * 2.5))), r = Math.round(6 * (1 - u) + 1); disc(x, Math.round(32 - u * 29), r + 1, r + 1, k); disc(x, Math.round(32 - u * 29), r, r, c); }
  disc(80, 36, 33, 26, k); disc(80, 36, 31, 24, w); g.fillStyle = k; g.fillRect(58, 54, 45, 16); g.fillStyle = w; g.fillRect(60, 52, 41, 15);
  for (const s of [-1, 1]) { g.fillStyle = k; g.fillRect(s < 0 ? 58 : 97, 56, 6, 3); }
  // three eyes: a coin, an eye, a coin
  for (const [x, y] of [[65, 40], [95, 40]]) { disc(x, y, 9, 9, k); disc(x, y, 6, 6, m); disc(x, y, 2, 2, w); }
  disc(80, 23, 9, 8, k); disc(80, 23, 7, 4, c); disc(80, 23, 3, 4, k); px(79, 21, 1, w);
  g.fillStyle = k; g.fillRect(76, 48, 3, 6); g.fillRect(82, 48, 3, 6);
  // teeth, and a mouth full of coins
  g.fillStyle = k; g.fillRect(61, 62, 39, 38); for (let i = 0; i < 6; i++) for (let y = 0; y < 8; y++) px(62 + i * 6 + Math.floor(y / 2.7), 61 + y, Math.max(1, 6 - 2 * Math.floor(y / 2.7)), i === 0 || i === 5 ? c : w);
  for (const [x, y, r] of [[80, 78, 6], [68, 87, 5], [92, 88, 5], [79, 94, 6], [60, 96, 4], [102, 96, 4], [50, 84, 3], [111, 82, 3]]) { disc(x, y, r + 1, r + 1, k); disc(x, y, r, r, m); disc(x, y, Math.max(1, r - 3), Math.max(1, r - 3), w); }
  // two flippers waiting under it
  for (const s of [-1, 1]) for (let i = 0; i < 30; i++) { const x = 80 + s * (52 - i), y = 86 + Math.round(i * 0.35); g.fillStyle = w; g.fillRect(x, y, 1, 5 - Math.round(i / 12)); g.fillStyle = m; g.fillRect(x, y + 5 - Math.round(i / 12), 1, 2); }
  // one ball in the air
  disc(26, 58, 6, 6, k); disc(26, 58, 5, 5, c); disc(24, 56, 1, 1, w); for (let i = 0; i < 4; i++) px(14 - i * 3, 64 + i * 4, 6, w);
}
