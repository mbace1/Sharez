// TOOBERZ's cover: 160×100, CGA palette 1 only. A river running away from
// you between dithered banks, a white standing wave across it, and two tubers
// racing down it: magenta in front, cyan behind, a pebble in the air between.
export default function cover(g, { W, H, CGA }) {
  const px = (x, y, c, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x | 0, y | 0, Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
  px(0, 0, CGA.k, W, H);
  // the river narrows into the distance; banks are dithered cyan
  const edge = y => { const t = (y - 18) / (H - 18); return [80 - 10 - t * 64 + Math.sin(y * 0.15) * 3, 80 + 10 + t * 64 + Math.sin(y * 0.15) * 3]; };
  for (let y = 18; y < H; y++) {
    const [l, r] = edge(y);
    for (let x = 0; x < W; x++) {
      if (x < l || x > r) { if ((x + y) % 2 === 0 && (x * 7 + y * 3) % 5) px(x, y, CGA.c); }
      else if ((x * 3 + y * 5) % 9 === 0) px(x, y, CGA.c);           // current streaks
    }
    px(l, y, CGA.w); px(r, y, CGA.w);
  }
  // far hills and a sky line
  for (let x = 0; x < W; x++) { const h = 5 + Math.round(Math.sin(x * 0.07) * 3 + Math.sin(x * 0.19) * 2); for (let y = 0; y < h; y++) if ((x + y) & 1) px(x, 17 - y, CGA.m); }
  // standing wave: a white crest with foam dithered behind it
  for (const [y, a] of [[40, 0.9], [58, 1]]) {
    const [l, r] = edge(y);
    for (let x = l + 2; x < r - 2; x++) {
      const k = y + Math.round(Math.sin(x * 0.4) * 1.5);
      px(x, k, CGA.w); if ((x & 1) === 0) px(x, k - 1, CGA.w); if ((x + k) % 3 === 0) px(x, k + 2, CGA.c);
    }
  }
  // a tuber: tube ring seen from behind and above, rider, white swim cap
  const tuber = (x, y, s, c) => {
    for (let a = 0; a < 64; a++) {
      const t = a / 64 * Math.PI * 2;
      for (let d = 0; d < 3 * s; d++) px(x + Math.cos(t) * (9 * s - d * 0.6), y + Math.sin(t) * (4.5 * s - d * 0.3), c);
    }
    px(x - 3 * s, y - 8 * s, CGA.k, 6 * s, 9 * s);                     // body against the ring
    px(x - 2 * s, y - 7 * s, c, 4 * s, 7 * s);
    px(x - 2 * s, y - 11 * s, CGA.w, 4 * s, 3 * s);                    // cap
    px(x - 6 * s, y - 4 * s, CGA.w, 2 * s, 1 * s); px(x + 4 * s, y - 6 * s, CGA.w, 2 * s, 1 * s); // arms
    for (let i = 0; i < 12 * s; i++) if (i & 1) px(x - 9 * s + i * 1.5, y + 6 * s, CGA.w); // splash
  };
  tuber(92, 50, 1, CGA.m);
  tuber(64, 78, 1.6, CGA.c);
  // the pebble's arc
  for (let i = 0; i < 18; i += 2) px(70 + i * 1.1, 62 - i * 0.9 + (i * i) * 0.03, CGA.w);
  px(89, 47, CGA.w, 2, 2);
  // title in a 3×5 block font, doubled
  const F = { T: ['111', '010', '010', '010', '010'], O: ['111', '101', '101', '101', '111'], B: ['110', '101', '110', '101', '110'], E: ['111', '100', '111', '100', '111'], R: ['110', '101', '110', '101', '101'], Z: ['111', '001', '010', '100', '111'] };
  const word = 'TOOBERZ', sc = 2, w = word.length * 4 * sc - sc, x0 = (W - w) >> 1, y0 = 2;
  px(x0 - 3, y0 - 1, CGA.k, w + 6, 5 * sc + 3);
  [...word].forEach((ch, i) => F[ch].forEach((row, r) => [...row].forEach((b, c) => { if (b === '1') px(x0 + (i * 4 + c) * sc, y0 + r * sc, CGA.w, sc, sc); })));
}
