// The disk's own lettering: a 5×7 bitmap font drawn on a canvas and scaled up
// nearest-neighbour, banded cyan → white → magenta by row over a blue drop.
// A canvas, because block glyphs leave gaps between rows in most fonts.

const G = {
  A: '01110 10001 10001 11111 10001 10001 10001', B: '11110 10001 10001 11110 10001 10001 11110', C: '01111 10000 10000 10000 10000 10000 01111',
  D: '11110 10001 10001 10001 10001 10001 11110', E: '11111 10000 10000 11110 10000 10000 11111', F: '11111 10000 10000 11110 10000 10000 10000',
  G: '01111 10000 10000 10011 10001 10001 01111', H: '10001 10001 10001 11111 10001 10001 10001', I: '11111 00100 00100 00100 00100 00100 11111',
  J: '00111 00010 00010 00010 00010 10010 01100', K: '10001 10010 10100 11000 10100 10010 10001', L: '10000 10000 10000 10000 10000 10000 11111',
  M: '10001 11011 10101 10101 10001 10001 10001', N: '10001 11001 10101 10101 10011 10001 10001', O: '01110 10001 10001 10001 10001 10001 01110',
  P: '11110 10001 10001 11110 10000 10000 10000', Q: '01110 10001 10001 10001 10101 10010 01101', R: '11110 10001 10001 11110 10100 10010 10001',
  S: '01111 10000 10000 01110 00001 00001 11110', T: '11111 00100 00100 00100 00100 00100 00100', U: '10001 10001 10001 10001 10001 10001 01110',
  V: '10001 10001 10001 10001 10001 01010 00100', W: '10001 10001 10001 10101 10101 11011 10001', X: '10001 10001 01010 00100 01010 10001 10001',
  Y: '10001 10001 01010 00100 00100 00100 00100', Z: '11111 00001 00010 00100 01000 10000 11111',
  0: '01110 10001 10011 10101 11001 10001 01110', 1: '00100 01100 00100 00100 00100 00100 01110', 2: '01110 10001 00001 00110 01000 10000 11111',
  3: '11110 00001 00001 01110 00001 00001 11110', 4: '10010 10010 10010 11111 00010 00010 00010', 5: '11111 10000 11110 00001 00001 10001 01110',
  6: '01110 10000 10000 11110 10001 10001 01110', 7: '11111 00001 00010 00100 01000 01000 01000', 8: '01110 10001 10001 01110 10001 10001 01110',
  9: '01110 10001 10001 01111 00001 00001 01110', '.': '00000 00000 00000 00000 00000 01100 01100', '-': '00000 00000 00000 11111 00000 00000 00000',
  '!': '00100 00100 00100 00100 00100 00000 00100', '?': '01110 10001 00001 00110 00100 00000 00100', ':': '00000 01100 01100 00000 01100 01100 00000',
  "'": '00100 00100 01000 00000 00000 00000 00000', '&': '01100 10010 10100 01000 10101 10010 01101', '/': '00001 00001 00010 00100 01000 10000 10000',
  '+': '00000 00100 00100 11111 00100 00100 00000', '#': '01010 01010 11111 01010 11111 01010 01010', '*': '00000 10101 01110 11111 01110 10101 00000',
  ',': '00000 00000 00000 00000 01100 00100 01000', ';': '00000 01100 01100 00000 01100 00100 01000', '(': '00010 00100 01000 01000 01000 00100 00010',
  ')': '01000 00100 00010 00010 00010 00100 01000', '"': '01010 01010 01010 00000 00000 00000 00000', '=': '00000 00000 11111 00000 11111 00000 00000',
  _: '00000 00000 00000 00000 00000 00000 11111', '%': '11001 11001 00010 00100 01000 10011 10011', $: '00100 01111 10100 01110 00101 11110 00100',
  '@': '01110 10001 10111 10101 10111 10000 01110', '[': '01110 01000 01000 01000 01000 01000 01110', ']': '01110 00010 00010 00010 00010 00010 01110',
  '<': '00010 00100 01000 10000 01000 00100 00010', '>': '01000 00100 00010 00001 00010 00100 01000', Ø: '01110 10011 10101 10101 10101 11001 01110',
  Ł: '01000 01000 01010 01100 11000 01000 01111', Æ: '01111 10100 10100 11111 10100 10100 10111', Đ: '01110 01001 01001 11101 01001 01001 01110', Þ: '10000 11110 10001 10001 11110 10000 10000',
};
const BAND = ['#55ffff', '#55ffff', '#ffffff', '#ffffff', '#ff55ff', '#ff55ff', '#ff55ff'];
const SAME = { '’': "'", '‘': "'", '“': '"', '”': '"', '–': '-', '—': '-', '…': '...' };
// what stands over a capital, two rows of it
const OVER = { '\u0308': '01010 00000', '\u030a': '00100 01010', '\u0301': '00010 00100', '\u0300': '01000 00100', '\u030c': '01010 00100', '\u0302': '00100 01010', '\u0303': '01101 10010', '\u0304': '01110 00000', '\u030b': '01001 10010' };
const base = (ch) => G[ch] || G[ch.normalize('NFD')[0]] || (ch === ' ' ? '00000 00000 00000 00000 00000 00000 00000' : null);
const glyph = (ch) => (base(ch) || G['?']).split(' ');
const over = (ch) => (G[ch] ? null : OVER[ch.normalize('NFD')[1]] || null);
const width = (line) => [...line].reduce((n, ch) => n + (ch === ' ' || ch === '.' ? 4 : 6), 0) - 1;

/** Break a title into at most `rows` lines that each fit `cols` letters. */
export function wrap(text, cols, rows = 2) {
  const out = [''];
  for (const w of text.split(/\s+/)) {
    const cur = out[out.length - 1];
    if (cur && (cur + ' ' + w).length > cols && out.length < rows) out.push(w);
    else out[out.length - 1] = cur ? `${cur} ${w}` : w;
  }
  return out;
}

// a title in letters this font has not got (日本語, Русский): the browser's own
// font, small, cut to hard pixels, in the same colours
function typed(canvas, lines, outline) {
  const px = 16, pad = outline ? 1 : 0, g = canvas.getContext('2d', { willReadFrequently: true }), font = `bold ${px}px ui-monospace, 'Noto Sans JP', 'Hiragino Sans', sans-serif`;
  g.font = font;
  const w = Math.max(...lines.map((l) => Math.ceil(g.measureText(l).width))) + 2, h = lines.length * (px + 3);
  canvas.width = w + pad * 2; canvas.height = h + pad * 2;
  g.font = font; g.textBaseline = 'top'; g.fillStyle = '#fff';
  lines.forEach((l, i) => g.fillText(l, 1, i * (px + 3) + 1));
  const d = g.getImageData(0, 0, w, h).data, on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 110;
  g.clearRect(0, 0, canvas.width, canvas.height);
  for (const [dx, dy, col] of [...(outline ? [[-1, 0], [1, 0], [0, -1], [0, 2], [1, 2], [-1, 2], [1, 1], [-1, 1]].map((q) => [...q, '#000000']) : []), [0, 1, '#0000aa'], [0, 0, null]]) {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on(x, y)) { g.fillStyle = col || BAND[Math.min(6, Math.floor(((y % (px + 3)) / (px + 1)) * 7))]; g.fillRect(x + dx + pad, y + dy + pad, 1, 1); }
  }
  return canvas;
}

/** Draw lines of text; the canvas gets one pixel per font pixel (scale it with CSS). */
export function letters(canvas, lines, { outline = false } = {}) {
  const up = lines.map((l) => l.toUpperCase().replace(/[’‘“”–—…]/g, (c) => SAME[c])), pad = outline ? 1 : 0;
  if (up.some((l) => [...l].some((ch) => !base(ch)))) return typed(canvas, lines, outline);
  const top = up.some((l) => [...l].some(over)) ? 3 : 0, H = 9 + top;           // room for the dots, only if there are any
  canvas.width = Math.max(1, ...up.map(width)) + pad * 2;
  canvas.height = up.length * H - 1 + pad * 2;
  const g = canvas.getContext('2d');
  const run = (dx, dy, colour) => up.forEach((line, row) => {
    let x0 = 0;
    for (const ch of line) {
      const small = ch === ' ' || ch === '.', y0 = pad + row * H + top + dy, dots = over(ch);
      if (dots) dots.split(' ').forEach((bits, y) => [...bits].forEach((bit, x) => { if (bit === '1') { g.fillStyle = colour || BAND[0]; g.fillRect(pad + x0 + x + dx, y0 - 3 + y, 1, 1); } }));
      glyph(ch).forEach((bits, y) => [...bits].forEach((bit, x) => { if (bit === '1') { g.fillStyle = colour || BAND[y]; g.fillRect(pad + x0 + x + dx - (ch === '.' ? 1 : 0), y0 + y, 1, 1); } }));
      x0 += small ? 4 : 6;
    }
  });
  if (outline) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [-1, 1], [1, 1], [0, 2], [-1, -1], [1, -1], [-1, 2], [1, 2]]) run(dx, dy, '#000000');
  run(0, 1, '#0000aa'); run(0, 0, null);
  return canvas;
}
