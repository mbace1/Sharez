// The cover in the SHAREZ listing: 160×100, CGA palette 1 only (black, cyan, magenta, white),
// dithered for anything in between. A torch from the bottom corner, rain in the beam, and what
// the beam has found: something with too many legs, and its small ones running ahead of it.
export default function cover(g, { W, H, CGA }) {
  const px = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= W || y >= H) return; g.fillStyle = c; g.fillRect(x, y, 1, 1); };
  const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], dith = (x, y, k) => k * 16 > B[(y & 3) * 4 + (x & 3)];
  const line = (x0, y0, x1, y1, w, c) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.5); for (let i = 0; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; for (let a = 0; a < w; a++) for (let b = 0; b < w; b++) px(x + a - w / 2, y + b - w / 2, c); } };
  g.fillStyle = CGA.k; g.fillRect(0, 0, W, H);

  // the last of the evening through a roof with no glass in it
  for (let y = 0; y < 34; y++) for (let x = 0; x < W; x++) if (dith(x, y, 0.62 - y * 0.017 + 0.10 * Math.sin(x * 0.05 + y * 0.3))) px(x, y, CGA.m);
  for (let i = 0; i < 8; i++) line(i * 26 - 14, -2, 44 + i * 10, 34, 3, CGA.k);
  for (const y of [7, 18, 28]) { g.fillStyle = CGA.k; g.fillRect(0, y, W, 3); }

  // the beam: wide on the far wall, and the wall is concrete
  const cx = 82, cy = 50;
  for (let y = 12; y < 96; y++) for (let x = 0; x < W; x++) { const d = Math.hypot((x - cx) / 50, (y - cy) / 37); if (d > 1.06) continue; const k = 1.15 - d * 0.95; if (dith(x, y, k)) px(x, y, (y > 74 ? dith(x + 1, y + 2, 0.55) : dith(x + 2, y + 1, 1.25 - d * 1.1)) ? CGA.w : CGA.c); else if (d < 0.98) px(x, y, y > 74 ? CGA.k : dith(x, y + 1, 0.4) ? CGA.c : CGA.k); }

  // the big one, coming straight on
  const leg = (s, a, b, c, w) => { line(cx + s * 7, cy + 1, cx + s * a[0], a[1], w + 1, CGA.k); line(cx + s * a[0], a[1], cx + s * b[0], b[1], w, CGA.k); line(cx + s * b[0], b[1], cx + s * c[0], c[1], 1, CGA.k); };
  for (const s of [-1, 1]) { leg(s, [24, 24], [37, 52], [41, 74], 3); leg(s, [20, 32], [28, 62], [30, 82], 3); leg(s, [15, 40], [18, 70], [16, 88], 3); leg(s, [30, 20], [46, 40], [52, 62], 2); line(cx + s * 3, cy + 12, cx + s * 7, cy + 24, 3, CGA.k); line(cx + s * 7, cy + 24, cx + s * 2, cy + 29, 1, CGA.k); }
  for (let y = -20; y <= 14; y++) for (let x = -14; x <= 14; x++) { const body = (x / 13) ** 2 + ((y + 8) / 11) ** 2 < 1, head = (x / 9) ** 2 + ((y - 6) / 9) ** 2 < 1; if (body || head) px(cx + x, cy + y, (body && !head && y < -8 && dith(x + 40, y + 40, 0.35 - Math.abs(x) * 0.02)) ? CGA.m : CGA.k); }
  for (const s of [-1, 1]) for (const [x, y, r] of [[4, 5, 1.6], [7, 2, 0.8], [2, 1, 0.8]]) for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (a * a + b * b <= r * r + 0.3) px(cx + s * x + a, cy + y + b, r > 1 && !a && !b ? CGA.w : CGA.m);

  // the small ones
  for (const [x, y, k] of [[36, 84, 1], [52, 90, 1.3], [112, 88, 1.2], [128, 80, 0.9], [66, 94, 1.5], [98, 95, 1.5]]) { for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { line(x, y, x + s * (3 + i) * k, y - 3 * k + i, 1, CGA.k); line(x + s * (3 + i) * k, y - 3 * k + i, x + s * (5 + i * 0.6) * k, y + 2 * k, 1, CGA.k); } for (let a = -2; a <= 2; a++) for (let b = -1; b <= 1; b++) px(x + a * k * 0.8, y + b, CGA.k); px(x - 1, y, CGA.m); px(x + 1, y, CGA.m); }

  // rain, only where the light catches it
  for (let i = 0; i < 46; i++) { const x = (i * 61) % W, y = (i * 37) % 88; for (let k = 0; k < 4 + i % 3; k++) if (Math.hypot((x - k * 0.3 - cx) / 56, (y + k - cy) / 42) < 1) px(x - k * 0.3, y + k, CGA.w); }

  // your own gun, dark against it
  for (let i = 0; i < 40; i++) { const x = 118 + i, y = 78 + i * 0.52; g.fillStyle = CGA.k; g.fillRect(x, Math.round(y), 2, 24); px(x, y, CGA.w); if (i % 5 < 3) px(x, y + 3, CGA.c); }
  g.fillStyle = CGA.m; g.fillRect(120, 82, 6, 3);
}
