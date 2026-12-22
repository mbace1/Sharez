// SANGE's cover: 160×100, CGA palette 1 only. A raised blade under a dithered
// moon, an oni's horns coming out of the fog behind it, petals falling.
export default function cover(g, { W, H, CGA }) {
  const px = (x, y, c, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x | 0, y | 0, w, h); };
  px(0, 0, CGA.k, W, H);
  // the moon: a solid magenta core with a dithered rim
  const mx = 108, my = 34, R = 27;
  for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
    const d = Math.hypot(x, y); if (d > R) continue;
    if (d < R - 7 || ((x + y) & 1) === 0) px(mx + x, my + y, CGA.m);
  }
  // fog bands across it, one scanline at a time
  for (const y of [22, 30, 31, 44, 52]) for (let x = 60; x < W; x++) if ((x + y) % 3) px(x, y, CGA.k);
  // far treeline
  for (let x = 0; x < W; x++) { const h = 6 + ((x * 7) % 5) + (x % 11 === 0 ? 9 : 0) + (x % 17 === 0 ? 5 : 0); for (let y = 0; y < h; y++) if ((x + y) & 1) px(x, 72 - y, CGA.c); }
  // ground
  px(0, 73, CGA.c, W, 1); for (let y = 75; y < H; y += 2) for (let x = (y * 3) % 4; x < W; x += 4) px(x, y, CGA.c);
  // the oni: horns and shoulders out of the fog, behind and to the right
  const oni = (x, y) => {
    px(x - 9, y, CGA.k, 19, 40); for (let i = 0; i < 19; i++) for (let j = 0; j < 30; j++) if (((i + j) & 1) === 0) px(x - 9 + i, y + 6 + j, CGA.m);
    px(x - 5, y - 8, CGA.m, 11, 9); px(x - 7, y - 13, CGA.w, 2, 6); px(x + 6, y - 13, CGA.w, 2, 6); px(x - 8, y - 15, CGA.w, 1, 3); px(x + 8, y - 15, CGA.w, 1, 3);
    px(x - 3, y - 5, CGA.w, 2, 1); px(x + 2, y - 5, CGA.w, 2, 1);
    for (let i = 0; i < 26; i++) px(x + 12 + (i >> 3), y - 12 + i, CGA.w, 3, 1); // the club
    px(x + 10, y - 16, CGA.w, 7, 5);
  };
  oni(128, 40);
  // the samurai: black body, white rim on the moon side, blade raised to high guard
  const sx = 52, sy = 40;
  px(sx - 4, sy - 9, CGA.w, 8, 8); px(sx - 3, sy - 12, CGA.w, 3, 3); px(sx - 4, sy - 6, CGA.k, 8, 1);  // head, topknot, band
  px(sx - 8, sy, CGA.w, 16, 15); px(sx - 7, sy + 1, CGA.k, 14, 13); px(sx - 1, sy + 1, CGA.c, 2, 13);        // robe
  for (let i = 0; i < 20; i++) { const w = 16 + (i >> 1); px(sx - (w >> 1), sy + 15 + i, CGA.w, w, 1); if (i < 19) px(sx - (w >> 1) + 1, sy + 15 + i, CGA.k, w - 2, 1); }  // hakama
  px(sx - 2, sy + 15, CGA.m, 4, 2);
  px(sx + 6, sy - 2, CGA.w, 8, 3); px(sx - 12, sy - 4, CGA.w, 6, 3);                                        // arms up
  for (let i = 0; i < 34; i++) px(sx + 12 + i, sy - 3 - (i >> 1), CGA.w, 2, 1);                             // blade
  for (let i = 0; i < 34; i += 2) px(sx + 13 + i, sy - 5 - (i >> 1), CGA.c);
  px(sx + 9, sy - 4, CGA.m, 3, 5);
  // petals
  for (let i = 0; i < 26; i++) { const x = (i * 47 + 13) % W, y = (i * 29 + 7) % 70; px(x, y, i % 4 ? CGA.m : CGA.w, 2, 1); }
  // title
  const F = { S: ['111', '100', '111', '001', '111'], A: ['111', '101', '111', '101', '101'], N: ['101', '111', '111', '111', '101'], G: ['111', '100', '101', '101', '111'], E: ['111', '100', '111', '100', '111'], 2: ['111', '001', '111', '100', '111'] };
  [...'SANGE'].forEach((ch, k) => F[ch].forEach((row, j) => [...row].forEach((b, i) => { if (b === '1') { px(7 + k * 10 + i * 2, 83 + j * 2, CGA.k, 3, 3); } })));
  [...'SANGE'].forEach((ch, k) => F[ch].forEach((row, j) => [...row].forEach((b, i) => { if (b === '1') px(6 + k * 10 + i * 2, 82 + j * 2, CGA.w, 2, 2); })));
  F[2].forEach((row, j) => [...row].forEach((b, i) => { if (b === '1') { px(63 + i * 2, 83 + j * 2, CGA.k, 3, 3); px(62 + i * 2, 82 + j * 2, CGA.m, 2, 2); } }));
}
