// One face, three materials: paper, blocks, light. The bits are Toko's traced
// face at 96 × 86, one row a word; nothing here is drawn by eye.
const BITS = [
  '0003ff000000000000ff8000 000fffc00000000003fff000 003ffff0000000000ffffc00 007ffffc000000003fffff00',
  '01fffffe000000007fffff80 03ffffff00000000ffffffc0 03ffffff80000001ffffffc0 07ffffff80000001ffffffe0',
  '0fffffffc0000003fffffff0 0fffffffc0000003fffffff0 1fffffffe0000007fffffff8 1fffffffe0000007fffffff8',
  '3fff03ffe000000fffc0fffc 3ffe01fff000000fff807ffc 3ffc00fff000000fff003ffc 7ffc00fff000000fff003ffe',
  '7ff800fff000000fff001ffe 7ff8007ff800001ffe001ffe 7ff8007ff800001ffe001ffe 7ff0007ff800001ffe000fff',
  'fff0007ff800001ffe000fff fff0007ff800001ffe000fff fff0007ff800001ffe000fff fff0007ff800001ffe000fff',
  'fff0003ff800001ffe000fff fff0003ff800001ffc000fff fff0003ff800001ffc000fff fff0003ff800000ffc000fff',
  'fff0001fe0000007f8000fff fff0000780000001e0000fff ffe0000000000000000007ff 7fc0000000000000000003fe',
  '1f0000000000000000000078 000000000000000000000000 000000000000000000000000 00000000e000000780000000',
  '00000007f800001fe0000000 0000000ffc00003ff0000000 01c0000ffc00003ff0000380 0ff0000ffe00007ff0000ff0',
  '1ff8000ffe00007ff8001ff8 1ffc000ffe00007ff0003ff8 3ffc000fff0000fff0003ffc 3ffe000fff0000fff0003ffc',
  '1ffe0007ff8001fff0007ffc 1ffe0007ff8001ffe0007ff8 1fff0007ffc003ffe0007ff8 1fff0003ffe007ffc000fff8',
  '0fff0003fff00fffc000fff0 0fff8001ffffffffc001fff0 0fff8001ffffffff8001fff0 07ffc000ffffffff0003ffe0',
  '07ffc000ffffffff0003ffe0 03ffe0007ffffffe0007ffc0 03ffe0003ffffffc0007ffc0 01fff0001ffffff8000fff80',
  '01fff0000ffffff0000fff80 00fff80003ffffe0001fff80 00fffc0000ffff80003fff00 007ffc00003ffc00003ffe00',
  '007ffe0000000000007ffe00 003fff000000000000fffc00 003fff800000000001fffc00 001fffc00000000003fff800',
  '000fffe00000000007fff000 000ffff0000000000ffff000 0007fff8000000001fffe000 0003fffc000000003fffc000',
  '0001fffe000000007fffc000 0001ffff80000001ffff8000 0000ffffe0000003ffff0000 00007ffff800001ffffe0000',
  '00003ffffe00007ffffc0000 00001fffffe007fffff80000 00000ffffffffffffff00000 000007ffffffffffffe00000',
  '000001ffffffffffffc00000 000000ffffffffffff000000 0000007ffffffffffe000000 0000001ffffffffff8000000',
  '00000007ffffffffe0000000 00000003ffffffffc0000000 00000000fffffffe00000000 000000001ffffff800000000',
  '0000000001ffff8000000000 000000000007c00000000000',
].join(' ').split(' ').map((r) => [...r].map((h) => parseInt(h, 16).toString(2).padStart(4, '0')).join(''));

export default function cover(g, { W, H, CGA }) {
  const X = (W - 96) / 2, Y = (H - BITS.length) / 2, a = 54, b = 106;
  const ink = (x, y) => (BITS[y - Y] || '')[x - X] === '1';
  const dot = (x, y, c) => { g.fillStyle = c; g.fillRect(x, y, 1, 1); };
  g.fillStyle = CGA.m; g.fillRect(0, 0, a, H);
  g.fillStyle = CGA.k; g.fillRect(a, 0, b - a, H);
  g.fillStyle = CGA.c; g.fillRect(b, 0, W - b, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (x < a) { if (ink(x, y)) dot(x, y, CGA.w); }
    else if (x < b) {
      const cx = x - x % 4 + 2, cy = y - y % 4 + 2;                    // whole blocks, with a gap
      if (ink(cx, cy)) { if (x % 4 && y % 4) dot(x, y, y % 4 === 1 ? CGA.w : CGA.c); } else if (y % 10 === 0 && x % 2) dot(x, y, CGA.m);
    } else if (ink(x, y)) { if (y % 3) dot(x, y, CGA.k); }
  }
}
