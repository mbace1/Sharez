// The cover in the SHAREZ listing: 160×100, CGA palette 1 only (black, cyan,
// magenta, white), dithered for anything in between. A dredger arcs out of the
// dunes over a running figure; the mast and its beacon stand on the horizon.
export default function cover(g, { W, H, CGA }) {
  const px = (x, y, c) => { g.fillStyle = c; g.fillRect(x, y, 1, 1); };
  const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];           // 4×4 ordered dither
  const dith = (x, y, k) => k * 16 > B[(y & 3) * 4 + (x & 3)];
  g.fillStyle = CGA.k; g.fillRect(0, 0, W, H);

  // sky: cyan, thinning toward the top; a low magenta sun
  for (let y = 0; y < 58; y++) for (let x = 0; x < W; x++) if (dith(x, y, 0.08 + 0.5 * (y / 58) ** 2)) px(x, y, CGA.c);
  for (let y = 8; y < 44; y++) for (let x = 104; x < 142; x++) {
    const d = Math.hypot(x - 123, y - 26);
    if (d < 13) px(x, y, y > 26 && (y & 1) ? CGA.k : CGA.m); else if (d < 17 && dith(x, y, 0.35)) px(x, y, CGA.m);
  }
  // far ridge and the mast with its beacon
  const far = (x) => 52 + 4 * Math.sin(x * 0.045 + 1) + 2 * Math.sin(x * 0.11);
  for (let x = 0; x < W; x++) for (let y = Math.round(far(x)); y < 64; y++) px(x, y, dith(x, y, 0.55) ? CGA.c : CGA.k);
  for (let y = 30; y < 52; y++) { px(30, y, CGA.w); if (y % 4 === 0) { px(29, y, CGA.w); px(31, y, CGA.w); } }
  px(30, 28, CGA.m); px(29, 29, CGA.m); px(31, 29, CGA.m); px(30, 29, CGA.m);

  // near dunes: lit white faces, magenta slip faces
  const dune = (x) => 66 + 7 * Math.sin(x * 0.05 + 0.6) + 3 * Math.sin(x * 0.13 + 2);
  for (let x = 0; x < W; x++) {
    const top = Math.round(dune(x)), slip = Math.cos(x * 0.05 + 0.6) < 0;
    for (let y = top; y < H; y++) {
      const depth = (y - top) / (H - top);
      if (y === top) px(x, y, CGA.w);
      else if (slip) px(x, y, dith(x, y, 0.45 + 0.3 * depth) ? CGA.m : CGA.k);
      else px(x, y, dith(x, y, 0.85 - 0.5 * depth) ? CGA.w : dith(x + 2, y + 1, 0.5) ? CGA.c : CGA.k);
    }
  }

  // the dredger: ringed segments in an arch, head coming down
  const seg = (cx, cy, r, c) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = Math.hypot(x, y); if (d <= r) px(Math.round(cx + x), Math.round(cy + y), d > r - 1.2 ? CGA.w : c); } };
  for (let i = 0; i <= 15; i++) {
    const a = Math.PI * (1 - i / 15), x = 70 + 30 * Math.cos(a), y = 78 - 44 * Math.sin(a);
    seg(x, y, 6.5 - Math.abs(i - 9) * 0.12, i % 2 ? CGA.k : CGA.m);
  }
  seg(101, 76, 8, CGA.k);
  for (let i = 0; i < 6; i++) { px(96 + i * 2, 83, CGA.w); px(96 + i * 2, 84, CGA.w); px(97 + i * 2, 85, CGA.m); }
  // dust where it left the sand and where it goes back in
  for (let i = 0; i < 70; i++) { const x = 30 + ((i * 37) % 22), y = 70 + ((i * 53) % 12); if (dith(x, y, 0.5)) px(x, y, CGA.w); }
  for (let i = 0; i < 40; i++) { const x = 92 + ((i * 29) % 20), y = 86 + ((i * 41) % 8); if (dith(x, y, 0.5)) px(x, y, CGA.w); }

  // the drifter, running for the rock
  const man = [[0, -9, 5, 1], [1, -8, 3, 2], [1, -6, 3, 4], [0, -5, 1, 2], [4, -5, 1, 2], [1, -2, 1, 3], [3, -2, 1, 3], [0, 1, 1, 1], [4, 0, 1, 1]];
  for (const [x, y, w, h] of man) { g.fillStyle = CGA.k; g.fillRect(126 + x - 1, 90 + y - 1, w + 2, h + 2); }
  for (const [x, y, w, h] of man) { g.fillStyle = CGA.c; g.fillRect(126 + x, 90 + y, w, h); }
  g.fillStyle = CGA.m; g.fillRect(127, 84, 3, 1);
  // a slab to stand on
  g.fillStyle = CGA.k; g.fillRect(138, 91, 20, 6); g.fillStyle = CGA.m; g.fillRect(139, 92, 18, 2); g.fillStyle = CGA.w; g.fillRect(139, 91, 18, 1);
}
