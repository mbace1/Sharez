// The cover in the SHAREZ listing: 160×100, CGA palette 1 only (black, cyan, magenta,
// white), dithered for anything in between. Somebody at a rail, a curtain of light
// folding over the bay, the city and the last of the sun behind them.
export default function cover(g, { W, H, CGA }) {
  const px = (x, y, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), 1, 1); };
  const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];           // 4×4 ordered dither
  const dith = (x, y, k) => k * 16 > B[(y & 3) * 4 + (x & 3)];
  const sea = 66, sunX = 84;
  g.fillStyle = CGA.k; g.fillRect(0, 0, W, H);

  // three folded curtains: a hard lower hem, rays standing up out of it and thinning
  const hems = [
    (x) => 57 - x * 0.16 - 9 * Math.sin(x * 0.052 + 0.4),
    (x) => 40 - x * 0.05 - 11 * Math.sin(x * 0.041 + 2.2),
    (x) => 52 - (x - 80) * 0.34 - 6 * Math.sin(x * 0.07 + 1),
  ];
  for (let x = 0; x < W; x++) hems.forEach((hem, i) => {
    const y0 = Math.round(hem(x)), ray = 0.55 + 0.45 * Math.sin(x * 0.9 + i * 2) * Math.sin(x * 0.23 + i), tall = [34, 26, 30][i];
    const cyan = Math.sin(x * 0.045 + i * 2.3) > 0.35;                          // green in life; cyan is what the palette has
    for (let k = 0; k < tall; k++) { const y = y0 - k; if (y < 0 || y >= sea - 3) continue; const v = (1 - k / tall) ** 1.5 * ray; if (dith(x, y, v)) px(x, y, k < 1 ? CGA.w : cyan && k < tall * 0.45 ? CGA.c : CGA.m); }
  });
  for (const [x, y] of [[12, 8], [31, 17], [147, 9], [120, 5], [97, 12], [151, 31], [58, 6]]) px(x, y, CGA.w);

  // the glow, the sun on the water line, and the city in front of it
  for (let y = 46; y < sea; y++) for (let x = 0; x < W; x++) if (dith(x, y, 0.95 - (sea - y) * 0.05 - Math.abs(x - sunX) * 0.0025)) px(x, y, CGA.m);
  for (let y = -7; y <= 0; y++) for (let x = -8; x <= 8; x++) if (x * x + y * y * 1.25 <= 58) px(sunX + x, sea - 1 + y, CGA.w);
  const towers = [3, 5, 4, 8, 6, 12, 8, 17, 10, 6, 11, 5, 8, 3];
  towers.forEach((h, i) => { const x = 34 + i * 3; g.fillStyle = CGA.k; g.fillRect(x, sea - h, 3, h); for (let y = sea - h + 1; y < sea; y += 2) if ((x * 7 + y * 3) % 5 < 2) px(x + 1, y, CGA.w); });
  g.fillStyle = CGA.w; g.fillRect(30, sea, 64, 1);

  // the bay gives the sky back in broken strokes
  for (let y = sea + 1; y < H; y++) for (let x = 0; x < W; x++) {
    const n = Math.sin(x * 0.31 + y * 1.7) + Math.sin(x * 0.13 - y * 2.9), sun = Math.abs(x - sunX) < 4 + (y - sea) * 0.32;
    if (sun && n > -0.3) px(x, y, dith(x, y, 0.75) ? CGA.w : CGA.m);
    else if (n > 0.75) px(x, y, x < 34 ? CGA.c : CGA.m);
  }

  // the rail, and somebody standing at it, lit along one side
  g.fillStyle = CGA.k; g.fillRect(0, 81, W, 3); for (const x of [18, 62, 150]) g.fillRect(x, 81, 3, 19);
  g.fillStyle = CGA.c; for (let x = 0; x < W; x++) if (dith(x, 80, 0.5)) g.fillRect(x, 80, 1, 1);
  const body = [[116, 44, 3], [115, 45, 5], [114, 46, 7], [114, 47, 7], [114, 48, 7], [114, 49, 7], [114, 50, 7], [115, 51, 5], [115, 52, 5], [116, 53, 4], [113, 54, 9], [110, 55, 15], [108, 56, 19]];
  for (let y = 57; y < 84; y++) { const w = 21 + Math.round(3 * Math.sin((y - 57) / 27 * Math.PI)); body.push([118 - (w >> 1), y, w]); }
  for (let y = 84; y < H; y++) { body.push([109, y, 8], [119, y, 8]); }
  for (const [x, y, w] of body) { g.fillStyle = CGA.k; g.fillRect(x - 2, y, w + 4, 1); g.fillStyle = CGA.w; g.fillRect(x, y, y < 55 ? 1 : 2, 1); if (y & 1) px(x + w - 1, y, CGA.c); }

  // HOPE, wide apart
  const L = { H: ['#..#', '#..#', '#..#', '####', '#..#', '#..#', '#..#'], O: ['.##.', '#..#', '#..#', '#..#', '#..#', '#..#', '.##.'], P: ['###.', '#..#', '#..#', '###.', '#...', '#...', '#...'], E: ['####', '#...', '#...', '###.', '#...', '#...', '####'] };
  g.fillStyle = CGA.k; g.fillRect(8, 9, 82, 20);
  [...'HOPE'].forEach((c, i) => L[c].forEach((row, y) => [...row].forEach((b, x) => { if (b === '#') { g.fillStyle = CGA.w; g.fillRect(12 + i * 20 + x * 3, 12 + y * 2, 3, 2); } })));
}
