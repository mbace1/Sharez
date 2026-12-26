// lib/screen.js — a low-resolution canvas, scaled up by whole pixels.
//
//   import { createScreen, CGA } from '../lib/screen.js';
//   const scr = createScreen(320, 200);            // fills the window, letterboxed
//   scr.cls(CGA.k); scr.rect(10, 10, 20, 8, CGA.c); scr.text('HELLO', 12, 30, CGA.w);
//
// The canvas is drawn at its own resolution and stretched by CSS with
// `image-rendering: pixelated`, to the largest WHOLE multiple that fits (or any
// size with { integer: false }), counted in the screen's own pixels, so a phone
// with three of them to a CSS pixel gets steps a third the size. A pixel stays a
// square pixel at every size.
//
// A PHONE HELD UPRIGHT leaves two thirds of itself black around a 320×200 picture.
// Give a second, narrow shape and the canvas takes it whenever the window is taller
// than wide, with as many more columns and rows as the glass has room for (so the
// numbers are the least you get, down to 9:21):
//
//   const scr = createScreen(320, 200, { upright: [180, 320] });
//   // then lay out from scr.w and scr.h, which change when the phone turns;
//   // scr.safe is { top, bottom } in canvas pixels: the camera hole, the home bar
//
// `scr.text` is a 5×7 bitmap font (A–Z 0–9, punctuation, arrows, pad glyphs), so text
// looks the same on every machine with no webfont.

export const CGA = { k: '#000000', c: '#55ffff', m: '#ff55ff', w: '#ffffff', b: '#5555ff', g: '#aaaaaa' };

// 5×7 glyphs as 7 rows of 5 bits (the top bit is the left column)
const G = {
  A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30], C: [14, 17, 16, 16, 16, 17, 14], D: [30, 17, 17, 17, 17, 17, 30],
  E: [31, 16, 16, 30, 16, 16, 31], F: [31, 16, 16, 30, 16, 16, 16], G: [14, 17, 16, 23, 17, 17, 15], H: [17, 17, 17, 31, 17, 17, 17],
  I: [14, 4, 4, 4, 4, 4, 14], J: [7, 2, 2, 2, 2, 18, 12], K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17], N: [17, 17, 25, 21, 19, 17, 17], O: [14, 17, 17, 17, 17, 17, 14], P: [30, 17, 17, 30, 16, 16, 16],
  Q: [14, 17, 17, 17, 21, 18, 13], R: [30, 17, 17, 30, 20, 18, 17], S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14], V: [17, 17, 17, 17, 17, 10, 4], W: [17, 17, 17, 21, 21, 21, 10], X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 10, 4, 4, 4, 4], Z: [31, 1, 2, 4, 8, 16, 31],
  0: [14, 17, 19, 21, 25, 17, 14], 1: [4, 12, 4, 4, 4, 4, 14], 2: [14, 17, 1, 2, 4, 8, 31], 3: [31, 2, 4, 2, 1, 17, 14],
  4: [2, 6, 10, 18, 31, 2, 2], 5: [31, 16, 30, 1, 1, 17, 14], 6: [6, 8, 16, 30, 17, 17, 14], 7: [31, 1, 2, 4, 8, 8, 8],
  8: [14, 17, 17, 14, 17, 17, 14], 9: [14, 17, 17, 15, 1, 2, 12],
  ' ': [0, 0, 0, 0, 0, 0, 0], '.': [0, 0, 0, 0, 0, 12, 12], ',': [0, 0, 0, 0, 12, 4, 8], ':': [0, 12, 12, 0, 12, 12, 0],
  '!': [4, 4, 4, 4, 4, 0, 4], '?': [14, 17, 1, 2, 4, 0, 4], '-': [0, 0, 0, 31, 0, 0, 0], '+': [0, 4, 4, 31, 4, 4, 0],
  '/': [1, 1, 2, 4, 8, 16, 16], '(': [2, 4, 8, 8, 8, 4, 2], ')': [8, 4, 2, 2, 2, 4, 8], "'": [4, 4, 8, 0, 0, 0, 0],
  '=': [0, 0, 31, 0, 31, 0, 0], '<': [2, 4, 8, 16, 8, 4, 2], '>': [8, 4, 2, 1, 2, 4, 8], '*': [0, 21, 14, 31, 14, 21, 0],
  '#': [10, 10, 31, 10, 31, 10, 10], '_': [0, 0, 0, 0, 0, 0, 31], '%': [24, 25, 2, 4, 8, 19, 3],
  // arrows and pad glyphs, so input.glyph() always draws (✕ ○ □ △ are a PlayStation pad's faces)
  '↑': [4, 14, 21, 4, 4, 4, 4], '↓': [4, 4, 4, 4, 21, 14, 4], '←': [0, 4, 8, 31, 8, 4, 0], '→': [0, 4, 2, 31, 2, 4, 0],
  '✕': [0, 17, 10, 4, 10, 17, 0], '○': [0, 14, 17, 17, 17, 14, 0], '□': [0, 31, 17, 17, 17, 31, 0], '△': [0, 4, 10, 10, 17, 31, 0],
  '−': [0, 0, 0, 31, 0, 0, 0],
};

export function createScreen(w = 320, h = 200, { parent = document.body, integer = true, background = '#000', upright = null } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  Object.assign(canvas.style, { imageRendering: 'pixelated', display: 'block', margin: 'auto', position: 'absolute', inset: '0' });
  document.documentElement.style.background = background;
  Object.assign(document.body.style, { margin: '0', overflow: 'hidden', background });
  parent.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const wide = [w, h], probe = document.createElement('div'), safe = { top: 0, bottom: 0 };
  probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;top:0;width:0;height:0;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)'; document.body.appendChild(probe);
  function fit() {
    const tall = upright && innerHeight > innerWidth, dpr = devicePixelRatio || 1;
    [w, h] = tall ? upright : wide;
    let s = Math.min(innerWidth / w, innerHeight / h);
    if (integer && s * dpr >= 1) s = Math.floor(s * dpr + 1e-3) / dpr;
    if (tall) { w = Math.max(w, Math.floor(innerWidth / s)); h = Math.max(h, Math.min(Math.round(w * 21 / 9), Math.floor(innerHeight / s))); }
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; ctx.imageSmoothingEnabled = false; }
    canvas.style.width = `${w * s}px`; canvas.style.height = `${h * s}px`;
    const pad = getComputedStyle(probe); safe.top = Math.ceil((parseFloat(pad.paddingTop) || 0) / s); safe.bottom = Math.ceil((parseFloat(pad.paddingBottom) || 0) / s);
  }
  addEventListener('resize', fit); fit();

  const scr = {
    canvas, ctx, safe, get w() { return w; }, get h() { return h; },
    cls(col = '#000') { ctx.fillStyle = col; ctx.fillRect(0, 0, w, h); },
    px(x, y, col) { ctx.fillStyle = col; ctx.fillRect(x | 0, y | 0, 1, 1); },
    rect(x, y, rw, rh, col) { ctx.fillStyle = col; ctx.fillRect(x | 0, y | 0, rw | 0, rh | 0); },
    /** 5×7 text; returns its width. align: 'left' | 'center' | 'right' */
    text(str, x, y, col = '#fff', { scale = 1, align = 'left' } = {}) {
      const s = String(str).toUpperCase(), adv = 6 * scale, width = s.length * adv - scale;
      let ox = align === 'center' ? x - width / 2 : align === 'right' ? x - width : x;
      ox |= 0; y |= 0;
      ctx.fillStyle = col;
      for (const ch of s) {
        const rows = G[ch] || G['?'];
        rows.forEach((bits, r) => { for (let c = 0; c < 5; c++) if (bits & (16 >> c)) ctx.fillRect(ox + c * scale, y + r * scale, scale, scale); });
        ox += adv;
      }
      return width;
    },
    /** screen pixel → canvas pixel, for pointer input */
    toLocal(clientX, clientY) {
      const r = canvas.getBoundingClientRect();
      return { x: ((clientX - r.left) / r.width) * w, y: ((clientY - r.top) / r.height) * h };
    },
  };
  return scr;
}
