// COVERS — a 160×100 picture per program, drawn in code in the CGA palette.
//
// The whole house look is CGA mode 4, palette 1: black, cyan, magenta, white.
// Four colours and a 160×100 grid (half of CGA's 320×200, so a pixel stays a
// pixel at phone width) — the constraint is the style. A fifth tone exists only
// as a 50% DITHER of two of the four, the way the real thing faked it.
// No image files: a cover is a function, so it cannot drift out of the repo.

export const CGA = { k: '#000000', c: '#55ffff', m: '#ff55ff', w: '#ffffff' };
export const W = 160, H = 100;

function kit(g) {
  const px = (x, y, col) => { g.fillStyle = col; g.fillRect(x | 0, y | 0, 1, 1); };
  const rect = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x | 0, y | 0, w | 0, h | 0); };
  // two colours on a checkerboard: the CGA's fifth, sixth and seventh tones
  const dith = (x, y, w, h, a, b) => {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++)
      px(x + i, y + j, ((x + i + y + j) & 1) ? a : b);
  };
  const disc = (cx, cy, r, col, ry = r) => {
    for (let y = -ry; y <= ry; y++) for (let x = -r; x <= r; x++)
      if ((x * x) / (r * r) + (y * y) / (ry * ry) <= 1) px(cx + x, cy + y, col);
  };
  return { px, rect, dith, disc };
}

// A seeded hash, so the starfield is the same every load.
const hash = (n) => { n = (n ^ 61) ^ (n >>> 16); n += n << 3; n ^= n >>> 4; n *= 0x27d4eb2d; n ^= n >>> 15; return (n >>> 0) / 4294967296; };

export const COVERS = {
  // TOKO DROP 2.0 — the night driveway: a gel on a receding floor, the gels
  // coming down it, a stream of shots between them. One thing happening.
  todrop2(g) {
    const { px, rect, dith, disc } = kit(g);
    const { k, c, m, w } = CGA;
    rect(0, 0, W, H, k);
    // sky: a few stars, and a low band of dithered magenta haze on the horizon
    for (let i = 0; i < 60; i++) {
      const x = (hash(i * 7 + 1) * W) | 0, y = (hash(i * 13 + 5) * 34) | 0;
      px(x, y, hash(i) > 0.8 ? c : w);
    }
    disc(128, 13, 8, w); disc(131, 11, 7, k);          // a crescent moon
    dith(0, 32, W, 4, m, k);
    // the floor: rows that close up toward the horizon, magenta on black,
    // with cyan kerbs running to the vanishing point
    const hz = 36, vx = 80;
    for (let y = hz; y < H; y++) {
      const t = (y - hz) / (H - hz);                     // 0 at the horizon, 1 at the bottom
      const half = 6 + t * 86;
      const z = 1 / (t + 0.06);                          // depth, for the stripes
      const stripe = (Math.floor(z * 2.2) & 1);
      for (let x = Math.max(0, vx - half); x < Math.min(W, vx + half); x++) {
        const u = (x - (vx - half)) / (2 * half);
        const lane = Math.floor(u * 6) & 1;
        if (stripe ^ lane) px(x, y, ((x + y) & 1) ? m : k);
      }
      px(vx - half, y, c); px(vx + half - 1, y, c);
      if (y % 3 === 0) { px(vx - half - 1, y, c); px(vx + half, y, c); }
    }
    // the gels coming down: magenta cubes, smaller the further up
    const foe = (x, y, s) => {
      rect(x - s, y - s, 2 * s, 2 * s, m);
      rect(x - s, y - s, 2 * s, 1, w);                  // a lit top edge
      px(x - (s >> 1), y - 1, k); px(x + (s >> 1), y - 1, k);
    };
    foe(64, 45, 2); foe(98, 47, 2); foe(80, 52, 3); foe(52, 58, 4); foe(113, 60, 4);
    // the player: a cyan gel, lit white from the top left, two eyes
    disc(80, 84, 11, c, 8);
    disc(76, 80, 4, w, 2);
    rect(75, 84, 2, 3, k); rect(84, 84, 2, 3, k);
    dith(70, 92, 21, 2, c, k);                          // its squash on the floor
    // the stream: white shots toward the near cube, dithered as they recede
    for (let i = 0; i < 8; i++) {
      const t = i / 8, x = 80 + (52 - 80) * t * 0.95, y = 74 + (58 - 74) * t;
      rect(x, y, 2, 1, i % 2 ? w : c);
    }
    // a hit: a white burst on the far right cube
    for (const [dx, dy] of [[-6, 0], [6, 0], [0, -5], [0, 5], [-4, -4], [4, -4], [-4, 4], [4, 4]]) px(113 + dx, 60 + dy, w);
  },

  // The launcher's own picture, for an entry whose cover is missing: a test card.
  missing(g) {
    const { rect, dith } = kit(g);
    const bars = [CGA.w, CGA.c, CGA.m, CGA.k];
    bars.forEach((col, i) => rect(i * 40, 0, 40, 70, col));
    dith(0, 70, W, 30, CGA.c, CGA.k);
  },
};

export function drawCover(canvas, key) {
  canvas.width = W; canvas.height = H;
  const g = canvas.getContext('2d');
  (COVERS[key] || COVERS.missing)(g);
}
