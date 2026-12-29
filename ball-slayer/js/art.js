// Every picture in the game, drawn in code: the logo's own letters, the six
// things the eyes can show, the charms, the playfield.
export const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
export const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
const TAU = Math.PI * 2;
const seeded = s => () => ((s = (s * 16807) % 2147483647) / 2147483647);

// ── the letters: strokes on a 4 × 6 grid, cut like a blade ──
const L = {
  B: [[0, -0.6, 0, 6.6], [-0.6, 0, 3, 0, 4, 1, 4, 2, 3, 2.9, 0, 2.9], [3, 2.9, 4, 3.8, 4, 5, 3, 6, -0.6, 6]],
  C: [[4, 1, 3, 0, 1, 0, 0, 1, 0, 5, 1, 6, 3, 6, 4, 5]], O: [[1, 0, 3, 0, 4, 1, 4, 5, 3, 6, 1, 6, 0, 5, 0, 1, 1, 0, 3, 0]],
  I: [[1.2, -0.7, 1.2, 6.7]], N: [[0, 6.6, 0, 0, 4, 6, 4, -0.6]], S: [[4, 1, 3, 0, 1, 0, 0, 1, 0, 2.2, 1, 3, 3, 3, 4, 3.8, 4, 5, 3, 6, 1, 6, 0, 5]],
  L: [[0, -0.7, 0, 6, 3.8, 6]], A: [[0, 6.7, 0, 2, 2, -0.4, 4, 2, 4, 6.7], [0, 4, 4, 4]], Y: [[0, -0.7, 0, 1.4, 2, 3.2, 4, 1.4, 4, -0.7], [2, 3.2, 2, 6.8]],
  E: [[3.9, 0, 0, 0, 0, 6, 3.9, 6], [0, 3, 3, 3]], R: [[0, 6.7, 0, 0, 3, 0, 4, 1, 4, 2.4, 3, 3.3, 0, 3.3], [1.9, 3.3, 4.2, 6.7]],
};
const adv = ch => (ch === ' ' ? 2.6 : ch === 'I' ? 3.9 : 5.5);
export const wordW = (t, u) => [...t].reduce((a, c) => a + adv(c), 0) * u - 1.5 * u;
export function word(g, t, x, y, u) {
  g.beginPath();
  for (const ch of t) { for (const p of L[ch] ?? []) for (let i = 0; i < p.length; i += 2) g[i ? 'lineTo' : 'moveTo'](x + p[i] * u, y + p[i + 1] * u); x += adv(ch) * u; }
}
export function logo(g, cx, y, u, { a = '#fff3b0', b = '#ffb21e', c = '#c2410c', ink = '#12040a', glow = null, lines = ['BALL', 'SLAYER'] } = {}) {
  g.save(); g.lineJoin = 'miter'; g.miterLimit = 3; g.lineCap = 'butt';
  lines.forEach((t, i) => {
    const k = u * (lines.length > 1 && !i ? wordW(lines[1], 1) / wordW(t, 1) * 0.72 : 1), h = 6 * k, x = cx - wordW(t, k) / 2;
    word(g, t, x, y, k);
    if (glow) { g.save(); g.shadowColor = glow; g.shadowBlur = u * 5; g.strokeStyle = glow; g.lineWidth = k * 1.8; g.stroke(); g.restore(); }
    g.strokeStyle = ink; g.lineWidth = k * 2.3; g.stroke();
    const f = g.createLinearGradient(0, y - k, 0, y + h + k); f.addColorStop(0, a); f.addColorStop(0.47, b); f.addColorStop(0.5, c); f.addColorStop(1, b); g.strokeStyle = f; g.lineWidth = k * 1.28; g.stroke();
    g.globalAlpha = 0.75; g.strokeStyle = '#fff'; g.lineWidth = k * 0.12; g.save(); g.translate(-k * 0.42, -k * 0.42); g.stroke(); g.restore(); g.globalAlpha = 1;
    y += h + k * 2.6;
  });
  g.restore();
}

// ── what the eyes show ── each fits a circle of radius r about (x, y)
export const HUES = { ball: '#cfdcff', bolt: '#3ad6ff', eye: '#ff4fd8', gem: '#36f09a', sword: '#ffffff', skull: '#ff3b30' };
export function symbol(g, s, x, y, r) {
  const c = HUES[s]; g.save(); g.translate(x, y); g.scale(r / 50, r / 50); g.lineJoin = 'round'; g.lineCap = 'round';
  const poly = (pts, fill, line = 5, ink = '#12040a') => { g.beginPath(); for (let i = 0; i < pts.length; i += 2) g[i ? 'lineTo' : 'moveTo'](pts[i], pts[i + 1]); g.closePath(); if (line) { g.strokeStyle = ink; g.lineWidth = line * 2; g.stroke(); } g.fillStyle = fill; g.fill(); };
  const circ = (cx, cy, q, fill, line = 0) => { g.beginPath(); g.arc(cx, cy, q, 0, TAU); if (line) { g.strokeStyle = '#12040a'; g.lineWidth = line * 2; g.stroke(); } g.fillStyle = fill; g.fill(); };
  if (s === 'ball') { circ(0, 0, 38, '#20253a', 5); const f = g.createRadialGradient(-13, -16, 2, 0, 0, 40); f.addColorStop(0, '#fff'); f.addColorStop(0.3, '#dbe6ff'); f.addColorStop(0.62, '#7f8bb0'); f.addColorStop(0.8, '#39405e'); f.addColorStop(1, '#aab8e6'); circ(0, 0, 37, f); circ(-14, -17, 6, '#fff'); }
  if (s === 'bolt') { poly([12, -42, -26, 6, -3, 6, -13, 42, 27, -10, 4, -10], c); poly([8, -30, -14, 0, 4, 0, -2, -4, 2, -14], '#d6f7ff', 0); }
  if (s === 'eye') { g.beginPath(); g.moveTo(-44, 0); g.quadraticCurveTo(0, -44, 44, 0); g.quadraticCurveTo(0, 44, -44, 0); g.strokeStyle = '#12040a'; g.lineWidth = 10; g.stroke(); g.fillStyle = '#fff'; g.fill(); circ(0, 0, 20, c); circ(0, 0, 10, '#1c0416'); circ(-7, -8, 5, '#fff'); }
  if (s === 'gem') { poly([-24, -32, 24, -32, 42, -8, 0, 40, -42, -8], c); poly([-24, -32, 0, -32, -14, -8, -42, -8], '#b6ffd9', 0); poly([-14, -8, 14, -8, 0, 40], '#0fb56c', 0); poly([14, -8, 42, -8, 0, 40], '#0a8a54', 0); }
  if (s === 'sword') { g.rotate(0.62); poly([0, -48, 9, -36, 9, 14, -9, 14, -9, -36], '#eaf2ff'); poly([0, -44, 0, 14, 9, 14, 9, -36], '#9fb6d9', 0); poly([-24, 12, 24, 12, 20, 21, -20, 21], '#ffc52e'); poly([-5, 21, 5, 21, 5, 38, -5, 38], '#a8243d'); circ(0, 42, 7, '#ffc52e', 3); }
  if (s === 'skull') { circ(0, -8, 32, '#ffe9d6', 5); poly([-18, 14, 18, 14, 15, 36, -15, 36], '#ffe9d6'); circ(0, -8, 31.5, '#ffe9d6'); circ(-13, -6, 9.5, c); circ(13, -6, 9.5, c); poly([0, 6, 5, 15, -5, 15], '#4a0b0b', 0); g.strokeStyle = '#4a0b0b'; g.lineWidth = 3; for (const q of [-8, 0, 8]) { g.beginPath(); g.moveTo(q, 23); g.lineTo(q, 35); g.stroke(); } }
  g.restore();
}
export const REEL = ['ball', 'skull', 'bolt', 'gem', 'eye', 'sword'];
export function reelStrip() {
  const S = 160, [c, g] = mk(S, S * REEL.length);
  g.fillStyle = '#0d0209'; g.fillRect(0, 0, S, c.height);
  REEL.forEach((s, i) => { const y = i * S + S / 2, f = g.createRadialGradient(S / 2, y, 4, S / 2, y, S * 0.62); f.addColorStop(0, HUES[s] + '88'); f.addColorStop(1, '#0d020900'); g.fillStyle = f; g.fillRect(0, i * S, S, S); symbol(g, s, S / 2, y, 66); });
  return c;
}

// ── the charms: one clean sign each, on a coloured token ──
const TOK = ['#2b6cff', '#c026ff', '#ff9d12'];
const I = {   // (g, poly, circ, line) on a 100 × 100 field centred on 0,0
  nails: (g, P, C, W) => { for (const [x, y] of [[-18, -14], [18, -14], [0, 6], [-18, 26], [18, 26]]) C(x, y - 6, 7); W([-26, -30, -8, -6, 8, -20]); },
  loud: (g, P, C, W) => { C(0, 0, 13); for (const r of [22, 31]) { g.beginPath(); g.arc(0, 0, r, -0.7, 0.7); g.stroke(); g.beginPath(); g.arc(0, 0, r, 2.44, 3.84); g.stroke(); } },
  deep: (g, P, C) => { C(-14, -12, 10); C(14, -12, 10); C(0, 12, 10); C(26, 14, 6); C(-26, 14, 6); },
  magnet: (g, P, C, W) => { g.lineWidth = 13; g.lineCap = 'butt'; g.beginPath(); g.moveTo(-18, 26); g.lineTo(-18, -4); g.arc(0, -4, 18, Math.PI, 0); g.lineTo(18, 26); g.stroke(); },
  lantern: (g, P, C, W) => { P([-15, -14, 15, -14, 20, 22, -20, 22]); W([-12, -20, 0, -32, 12, -20]); W([-22, 28, 22, 28]); },
  pair: (g, P, C) => { C(-17, 0, 14); C(17, 0, 14); },
  left: (g, P, C, W) => { W([-26, -28, -26, 28]); W([-26, -4, 4, 20]); P([24, -20, 0, -6, 24, 6]); }, right: (g, P, C, W) => { W([26, -28, 26, 28]); W([26, -4, -4, 20]); P([-24, -20, 0, -6, -24, 6]); },
  stub: (g, P, C, W) => { P([-28, -16, 28, -16, 28, -5, 22, 0, 28, 5, 28, 16, -28, 16, -28, 5, -22, 0, -28, -5]); },
  money: (g, P, C, W) => { for (const [x, h] of [[-20, 12], [0, 26], [20, 42]]) P([x - 7, 24, x - 7, 24 - h, x + 7, 24 - h, x + 7, 24]); },
  lball: 'ball', leye: 'eye', lbolt: 'bolt', salt: 'skull',
  hot: (g, P, C, W) => { P([0, -34, 16, -10, 22, 8, 12, 28, -12, 28, -22, 8, -10, -4, -8, -16]); },
  peg: (g, P, C, W) => { W([-30, -8, -10, 8]); W([30, -8, 10, 8]); C(0, 20, 8); },
  snow: (g, P, C) => { C(-14, 14, 18); C(16, 4, 11); C(26, -16, 6); },
  gold: (g, P, C) => { C(0, 0, 24); g.save(); g.fillStyle = '#12040a'; g.beginPath(); g.arc(-7, -8, 6, 0, TAU); g.fill(); g.restore(); },
  grave: (g, P, C, W) => { P([-18, 28, -18, -10, -10, -24, 10, -24, 18, -10, 18, 28]); g.save(); g.strokeStyle = '#12040a'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, -14); g.lineTo(0, 14); g.moveTo(-9, -4); g.lineTo(9, -4); g.stroke(); g.restore(); },
  long: (g, P, C, W) => { g.lineWidth = 12; W([-30, 14, 24, -10]); W([20, 20, 32, 26]); },
  lock: (g, P, C, W) => { P([-28, -20, 28, -20, 20, -2, 12, -14, 4, -2, -4, -14, -12, -2, -20, -14]); P([-28, 22, 28, 22, 20, 4, 12, 16, 4, 4, -4, 16, -12, 4, -20, 16]); },
  echo: (g, P, C, W) => { for (const r of [8, 19, 30]) { g.beginPath(); g.arc(0, 0, r, 0.5, 5.4); g.stroke(); } },
  crowd: (g, P, C) => { for (let i = 0; i < 7; i++) { const a = i * TAU / 6; C(i < 6 ? Math.cos(a) * 21 : 0, i < 6 ? Math.sin(a) * 21 : 0, 8.5); } },
  last: (g, P, C, W) => { C(0, 14, 14); W([0, -30, 0, -14]); W([-22, -20, -12, -8]); W([22, -20, 12, -8]); },
  twins: (g, P, C, W) => { C(-16, 14, 12); C(16, 14, 12); W([-12, -6, 0, -28, 12, -6]); },
  steel: (g, P, C, W) => { P([-22, 24, -26, -4, -14, -22, 14, -22, 26, -4, 22, 24]); },
  credit: (g, P, C, W) => { P([-28, -18, 28, -18, 28, 18, -28, 18]); },
  luck: (g, P, C, W) => { g.lineWidth = 11; W([-16, 16, 16, -16]); C(-24, 14, 9); C(-14, 24, 9); C(24, -14, 9); C(14, -24, 9); },
  blood: (g, P, C) => { P([0, -34, 10, -12, 20, 8, 0, 14, -20, 8, -10, -12]); C(0, 10, 20); },
  memory: (g, P, C, W) => { W([-20, -28, 20, -28]); W([-20, 28, 20, 28]); P([-16, -24, 16, -24, 0, 0]); P([-16, 24, 16, 24, 0, 0]); },
  second: (g, P, C, W) => { g.beginPath(); g.arc(0, 0, 24, -1.1, 4.1); g.stroke(); P([6, -34, 26, -24, 6, -12]); C(0, 0, 8); },
};
const icons = {};
export function charmIcon(id, r = 0) {
  if (icons[id]) return icons[id];
  const [c, g] = mk(128, 128), col = TOK[r]; g.translate(64, 64);
  g.fillStyle = '#12040a'; g.beginPath(); g.arc(0, 2, 60, 0, TAU); g.fill();
  const f = g.createRadialGradient(-18, -24, 6, 0, 0, 62); f.addColorStop(0, '#fff'); f.addColorStop(0.16, col); f.addColorStop(1, '#1a0720'); g.fillStyle = f; g.beginPath(); g.arc(0, 0, 55, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 49, 0, TAU); g.stroke();
  const draw = I[id];
  if (typeof draw === 'string') symbol(g, draw, 0, 0, 44);
  else {
    const paint = (ink, fat) => {
      g.save(); g.fillStyle = g.strokeStyle = ink; g.lineJoin = g.lineCap = 'round'; g.lineWidth = 7;
      const st = () => { if (fat) { const w = g.lineWidth; g.lineWidth = 9; g.stroke(); g.lineWidth = w; } };
      const P = q => { g.beginPath(); for (let i = 0; i < q.length; i += 2) g[i ? 'lineTo' : 'moveTo'](q[i], q[i + 1]); g.closePath(); g.fill(); st(); }, C = (x, y, q) => { g.beginPath(); g.arc(x, y, q, 0, TAU); g.fill(); st(); }, W = q => { g.beginPath(); for (let i = 0; i < q.length; i += 2) g[i ? 'lineTo' : 'moveTo'](q[i], q[i + 1]); g.stroke(); };
      if (fat) { g.shadowColor = '#12040a'; g.shadowBlur = 6; } draw(g, P, C, W); g.restore();
    };
    paint('#12040a', true); paint('#fff', false);
  }
  return (icons[id] = c.toDataURL());
}

// ── the playfield ── x -28..32, y 0..98 of the table onto one tall canvas
export const FIELD = { x0: -28, x1: 32, y0: 0, y1: 98 };
export function field(hue, two) {
  const K = 20, [c, g] = mk(60 * K, 98 * K), X = x => (x + 28) * K, Y = y => (98 - y) * K, rnd = seeded(77 + hue);
  g.fillStyle = hsl(hue, 60, 7); g.fillRect(0, 0, c.width, c.height);
  // rays out of the skull, with a second colour in every third
  g.save(); g.translate(X(0), Y(62));
  for (let i = 0; i < 48; i++) { const a = i * TAU / 48; g.fillStyle = i % 2 ? hsl(hue, 78, 13) : i % 6 === 0 ? hsl(two, 85, 24) : hsl(hue, 72, 20); g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 2200, Math.sin(a) * 2200); g.lineTo(Math.cos(a + TAU / 48) * 2200, Math.sin(a + TAU / 48) * 2200); g.fill(); }
  const f = g.createRadialGradient(0, 0, 120, 0, 0, 1300); f.addColorStop(0, hsl(two, 95, 52, 0.55)); f.addColorStop(0.3, hsl(hue, 90, 30, 0.35)); f.addColorStop(1, 'rgba(4,0,8,.86)'); g.fillStyle = f; g.fillRect(-1200, -1200, 2600, 3400); g.restore();
  // flames licking up both sides from the drain
  for (let q = 0; q < 3; q++) for (const s of [-1, 1]) {
    g.beginPath(); g.moveTo(X(28.5 * s), Y(-1)); const n = 9; for (let i = 0; i <= n; i++) { const y = i * (46 - q * 9) / n, x = 28.5 - (1 - i / n) * (15 - q * 4) - (i % 2 ? 5 - q : 0) - rnd() * 2; g.quadraticCurveTo(X((x + 4) * s), Y(y - 1), X(x * s), Y(y + (i % 2 ? 4 : 0))); } g.lineTo(X(28.5 * s), Y(50 - q * 9)); g.closePath();
    g.fillStyle = [hsl(two, 90, 30, 0.85), hsl(two, 95, 45, 0.85), hsl(two + 14, 100, 62, 0.8)][q]; g.fill(); g.strokeStyle = '#07010a'; g.lineWidth = 5; g.stroke();
  }
  // coins cut in half, and the cuts
  for (let i = 0; i < 26; i++) {
    const x = -24 + rnd() * 48, y = 24 + rnd() * 70, r = 1.1 + rnd() * 1.7; if (Math.abs(x) < 15 && y > 44 || Math.abs(x) < 13 && y < 42) continue;
    g.save(); g.translate(X(x), Y(y)); g.rotate(rnd() * 6); for (const s of [-1, 1]) { g.save(); g.translate(0, s * r * K * 0.16); g.beginPath(); g.arc(0, 0, r * K, s > 0 ? 0 : Math.PI, s > 0 ? Math.PI : TAU); g.closePath(); g.fillStyle = '#d98a12'; g.fill(); g.strokeStyle = '#2b0d02'; g.lineWidth = 6; g.stroke(); g.beginPath(); g.arc(0, 0, r * K * 0.68, s > 0 ? 0 : Math.PI, s > 0 ? Math.PI : TAU); g.closePath(); g.fillStyle = '#ffc940'; g.fill(); g.restore(); } g.restore();
  }
  // the tongue: a carpet up to the mouth
  g.beginPath(); g.moveTo(X(-5.6), Y(50)); g.bezierCurveTo(X(-7), Y(40), X(-3), Y(34), X(-6.5), Y(27)); g.quadraticCurveTo(X(0), Y(19), X(6.5), Y(27)); g.bezierCurveTo(X(3), Y(34), X(7), Y(40), X(5.6), Y(50)); g.closePath();
  const t = g.createLinearGradient(0, Y(50), 0, Y(22)); t.addColorStop(0, '#5a0716'); t.addColorStop(0.5, '#c4183c'); t.addColorStop(1, '#ff5a78'); g.fillStyle = t; g.fill(); g.strokeStyle = '#1a0208'; g.lineWidth = 12; g.stroke();
  g.strokeStyle = 'rgba(60,0,16,.6)'; g.lineWidth = 7; g.beginPath(); g.moveTo(X(0), Y(49)); g.quadraticCurveTo(X(-0.8), Y(38), X(0), Y(27)); g.stroke();
  logo(g, X(0), Y(39.2), 8.6, {});
  // dark inlay round the edge
  g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 46; g.beginPath(); g.moveTo(X(-28), Y(0)); g.lineTo(X(-28), Y(66)); g.arc(X(2), Y(66), 30 * K, Math.PI, 0); g.lineTo(X(32), Y(0)); g.stroke();
  g.fillStyle = 'rgba(4,0,8,.82)'; g.fillRect(X(28), Y(71), 4 * K, 71 * K);
  for (let y = 12; y < 70; y += 5) { g.fillStyle = hsl(two, 95, 58, 0.25 + y / 110); g.beginPath(); g.moveTo(X(28.7), Y(y)); g.lineTo(X(30), Y(y + 2.4)); g.lineTo(X(31.3), Y(y)); g.lineTo(X(30), Y(y + 0.9)); g.fill(); }
  // wear
  for (let i = 0; i < 1400; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(0,0,0,.28)' : 'rgba(255,240,220,.05)'; const s = 1 + rnd() * 3; g.fillRect(rnd() * c.width, rnd() * c.height, s, s * (1 + rnd() * 6)); }
  return c;
}
// a lit insert: a letter, a chevron or a bar, white on nothing, to be tinted
export function insert(kind, text = '') {
  const [c, g] = mk(128, 128); g.fillStyle = g.strokeStyle = '#fff'; g.lineJoin = 'miter';
  if (kind === 'letter') { g.lineWidth = 15; word(g, text, 64 - wordW(text, 12) / 2 - 3, 28, 12); g.stroke(); }
  if (kind === 'arrow') { g.beginPath(); g.moveTo(64, 8); g.lineTo(112, 70); g.lineTo(82, 62); g.lineTo(82, 120); g.lineTo(46, 120); g.lineTo(46, 62); g.lineTo(16, 70); g.closePath(); g.fill(); }
  if (kind === 'dot') { g.beginPath(); g.arc(64, 64, 52, 0, TAU); g.fill(); g.globalCompositeOperation = 'destination-out'; g.lineWidth = 8; g.beginPath(); g.arc(64, 64, 38, 0, TAU); g.stroke(); }
  return c;
}
