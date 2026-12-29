// The cover in the SHAREZ listing: 160×100, CGA palette 1 only. A heart as big as the
// night, a missile that has gone through it, and a sauna that will be fine.
export default function cover(g, { W, H, CGA }) {
  const px = (x, y, c, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
  const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], dith = (x, y, k) => k * 16 > B[(y & 3) * 4 + (x & 3)];
  px(0, 0, CGA.k, W, H);
  for (const [x, y] of [[10, 9], [27, 30], [16, 52], [141, 10], [151, 38], [126, 6], [36, 8], [147, 58], [6, 34]]) px(x, y, CGA.w);
  // the heart, darker away from the light
  for (let y = 0; y < 84; y++) for (let x = 0; x < W; x++) { const u = (x - 82) / 33, v = (45 - y) / 33, a = u * u + v * v - 1, f = a * a * a - u * u * v * v * v; if (f > 0) continue; const edge = f > -0.035, k = 0.98 - (x - 60) * 0.004 - (y - 20) * 0.009; px(x, y, edge ? CGA.m : dith(x, y, k) ? CGA.m : CGA.k); if (Math.hypot(x - 64, (y - 22) * 1.5) < 6) px(x, y, CGA.w); }
  // Ladoga
  for (let y = 80; y < H; y++) for (let x = 0; x < W; x++) if (y > 82 + 2 * Math.sin(x * 0.05) && dith(x, y, 0.42 + 0.4 * Math.sin(x * 0.3 + y * 2.1))) px(x, y, CGA.c);
  // the missile, nose up to the left, in rows along its own length
  const ax = -0.9, ay = -0.436, body = (s) => (s > 27 ? 0 : s > 13 ? 7.5 * Math.sqrt(1 - ((s - 13) / 14) ** 2) : s > -26 ? 7.5 : 0);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const s = (x - 84) * ax + (y - 44) * ay, n = (x - 84) * -ay + (y - 44) * ax, w = body(s), fin = s < -13 && s > -31 && Math.abs(n) < 7 + (-13 - s) * 0.62 && Math.abs(n) > 5, fire = s <= -27 && s > -52 && Math.abs(n) < 5.5 * (1 + (s + 27) / 25);
    if (fire) px(x, y, Math.abs(n) < 2.6 * (1 + (s + 27) / 18) ? CGA.w : CGA.m);
    if (Math.abs(n) < w + 2.2 && s > -28.5 && s < 29.5) px(x, y, CGA.k);
    if (s < -11 && s > -33 && Math.abs(n) < 9.4 + (-13 - s) * 0.62) px(x, y, CGA.k);
    if (fin) px(x, y, CGA.c);
    if (Math.abs(n) < w) px(x, y, s > 14 || (s < -17 && s > -21) ? CGA.c : n < -4 && !dith(x, y, 0.5) ? CGA.k : CGA.w);
    const e = Math.hypot(s - 5, n - 0.5); if (e < 5) px(x, y, CGA.k); if (e < 3.8) px(x, y, CGA.w); if (Math.hypot(s - 6.4, n - 0.5) < 1.8) px(x, y, CGA.k);
  }
  // the sauna on its shore, smoking
  px(8, 76, CGA.k, 34, 12); for (let y = 0; y < 9; y++) px(24 - y * 1.7, 65 + y, CGA.w, Math.round(y * 3.4) + 1); px(31, 62, CGA.w, 3, 8);
  px(12, 74, CGA.m, 25, 11); px(15, 77, CGA.k, 5, 8); px(26, 77, CGA.w, 6, 4); px(6, 85, CGA.w, 38);
  for (const [x, y, r] of [[34, 57, 2], [37, 51, 3], [35, 43, 4]]) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r && dith(x + i, y + j, 0.55)) px(x + i, y + j, CGA.w);
}
