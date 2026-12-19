// The cover in the SHAREZ listing: 160×100, CGA palette 1 only (black, cyan,
// magenta, white). Dither for anything in between. The gate checks the colours.
export default function cover(g, { W, H, CGA }) {
  g.fillStyle = CGA.k; g.fillRect(0, 0, W, H);
  // copper bars: stacked flat bands, the way a raster interrupt drew them
  const bars = [[18, CGA.c], [40, CGA.m], [62, CGA.w]];
  for (const [y, col] of bars) {
    for (let i = 0; i < 9; i++) {
      const a = Math.abs(i - 4);
      g.fillStyle = a < 2 ? col : a < 4 ? (i % 2 ? col : CGA.k) : CGA.k;
      if (a < 4) for (let x = 0; x < W; x++) if (a < 2 || ((x + i) & 1)) g.fillRect(x, y + i, 1, 1);
    }
  }
  // a ship
  g.fillStyle = CGA.w; g.fillRect(74, 80, 12, 4); g.fillRect(78, 76, 4, 4);
  g.fillStyle = CGA.c; g.fillRect(72, 84, 16, 2);
  // stars
  for (let i = 0; i < 40; i++) { g.fillStyle = i % 3 ? CGA.w : CGA.c; g.fillRect((i * 37) % W, (i * 53) % 14, 1, 1); }
}
