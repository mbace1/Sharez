// SUDS JACK's cover: 160×100, CGA palette 1 only. Down the bar on a bar of soap:
// bottles for towers, a soap bubble for a moon, his scarf out behind him.
export default function cover(g, { W, H, CGA }) {
  const px = (x, y, c, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
  const disc = (x, y, r, c) => { for (let j = -r; j <= r; j++) { const w = Math.floor(Math.sqrt(r * r - j * j)); px(x - w, y + j, c, w * 2 + 1); } };
  px(0, 0, CGA.k, W, H);
  // a magenta evening, thinner toward the top
  for (let y = 4; y < 42; y++) for (let x = 0; x < W; x++) if (y > 30 ? (x + y) & 1 : y > 18 ? (x + y * 2) % 4 === 0 : (x * 3 + y * 5) % 11 === 0) px(x, y, CGA.m);
  // the bubble: a rim and two lights
  disc(112, 20, 17, CGA.c); disc(112, 20, 15, CGA.k); for (let a = 2.6; a < 4.3; a += 0.05) px(112 + Math.cos(a) * 11, 20 + Math.sin(a) * 11, CGA.w, 2, 2); px(119, 29, CGA.w, 4, 2);
  // the river, opening toward you, with a foam lip and the old web's lines
  const at = y => { const t = (y - 42) / (H - 42); return [82 - 6 - t * 44 + (1 - t) * 6, 82 + 6 + t * 40 + (1 - t) * 6]; };
  for (let y = 42; y < H; y++) {
    const [l, r] = at(y), t = (y - 42) / (H - 42);
    px(0, y, CGA.k, W); if (y % 7 === 0) for (let x = 0; x < W; x += 2) px(x, y, CGA.m);
    for (let x = Math.ceil(l); x < r; x++) if ((x + y) & 1) px(x, y, CGA.c);
    for (const k of [.2, .4, .6, .8]) px(l + (r - l) * k, y, CGA.c, 1 + t);
    px(l - 2 - t * 4, y, CGA.w, 3 + t * 4 + (y % 5 > 2 ? 1 : 0)); px(r, y, CGA.w, 3 + t * 4 + (y % 6 > 3 ? 1 : 0));
  }
  for (const [x, y, w] of [[96, 60, 10], [58, 78, 12], [108, 84, 14], [84, 52, 6]]) px(x, y, CGA.w, w, 2);
  // bottles where buildings would be
  const bottle = (x, y, w, h, c) => {
    px(x - 1, y + h * .3 - 1, CGA.k, w + 2, h * .7 + 2); px(x + w * .3 - 1, y - 1, CGA.k, w * .4 + 2, h * .36);
    px(x, y + h * .3, c, w, h * .7); px(x + w * .3, y, c, w * .4, h * .32); px(x + w * .26, y, CGA.w, w * .48, 3);
    for (let j = y + h * .3 | 0; j < y + h; j++) for (let i = x + w * .72 | 0; i < x + w; i++) if ((i + j) & 1) px(i, j, CGA.k);
    px(x + w * .12, y + h * .36, CGA.w, 2, h * .2); px(x, y + h * .58, CGA.w, w, h * .22); disc(Math.round(x + w / 2), Math.round(y + h * .69), Math.max(1, Math.round(w * .16)), c === CGA.c ? CGA.m : CGA.c);
  };
  bottle(50, 14, 12, 32, CGA.c); bottle(29, 4, 19, 54, CGA.m); bottle(2, -10, 25, 84, CGA.c); bottle(134, 8, 13, 40, CGA.m);
  // a pint, close on the right
  px(137, 40, CGA.k, 23, 60); px(139, 48, CGA.m, 21, 52); for (let y = 48; y < H; y++) for (let x = 139; x < W; x++) if ((x + y * 3) % 5 === 0) px(x, y, CGA.w);
  for (const [x, y, r] of [[142, 45, 5], [150, 42, 6], [158, 45, 6]]) disc(x, y, r, CGA.w);
  // grime ahead, and the lit bubble over it
  px(97, 58, CGA.k, 13, 8); px(98, 59, CGA.m, 11, 6); px(100, 60, CGA.k, 2, 2); px(105, 60, CGA.k, 2, 2);
  for (const [dx, dy] of [[1, 0], [0, 1], [.7, .7], [.7, -.7]]) for (let k = -9; k <= 9; k++) if (Math.abs(k) > 5) px(103 + dx * k, 46 + dy * k, CGA.w);
  disc(103, 46, 5, CGA.k); disc(103, 46, 4, CGA.w);
  // Jack
  px(54, 92, CGA.w, 44, 3); px(63, 85, CGA.k, 26, 9); px(64, 86, CGA.m, 24, 7); px(64, 86, CGA.w, 24, 1);
  px(69, 79, CGA.w, 5, 7); px(79, 79, CGA.w, 5, 7); px(68, 74, CGA.k, 17, 7); px(69, 75, CGA.m, 15, 5);
  for (let y = 63; y < 75; y++) px(70, y, (y >> 1) % 2 ? CGA.c : CGA.w, 13);
  for (let k = 0; k < 11; k++) { px(69 - k, 65 + k * .4, CGA.w, 2, 3); px(83 + k, 65 - k * .4, CGA.w, 2, 3); }
  for (let i = 0; i < 40; i++) { const x = 71 - i, y = 59 + Math.sin(i * .28) * 3.5 - i * .16; px(x, y - 1, CGA.k, 1, 8); px(x, y, i % 10 > 7 ? CGA.w : CGA.m, 1, 6); }
  px(69, 58, CGA.m, 15, 5);
  const foam = [[70, 51, 6], [83, 51, 6], [76, 45, 8], [68, 45, 4], [85, 44, 4], [77, 38, 5], [76, 53, 6]];
  for (const [x, y, r] of foam) disc(x, y, r + 1, CGA.k); for (const [x, y, r] of foam) disc(x, y, r, CGA.w);
  for (const [x, y, w] of [[80, 54, 7], [71, 57, 9], [72, 48, 4], [83, 47, 4]]) for (let i = 0; i < w; i += 2) px(x + i, y, CGA.c);
}
