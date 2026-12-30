// The picture. Everything is flat ink on a printed map, like a matchbox label: a shape, a
// darker shape under it, one outline. The map itself is drawn once and kept.
import MAP from './map.js';
import { project, LADOGA, radius } from './sim.js';

export const INK = '#14212e', SEA = '#0c4253', LAKE = '#17627a', BIRCH = '#f3ecd8', RED = '#d93a2b', LOVE = '#ff5c8a', PALE = '#ffc3d2', SUN = '#ffb52e', TEAL = '#2fb3c4';
const TAU = Math.PI * 2;
let seed = 7; const rn = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

export function heart(g, x, y, r) { g.beginPath(); g.moveTo(x, y + r); g.bezierCurveTo(x - r * 1.75, y - r * 0.1, x - r * 0.75, y - r * 1.3, x, y - r * 0.42); g.bezierCurveTo(x + r * 0.75, y - r * 1.3, x + r * 1.75, y - r * 0.1, x, y + r); g.closePath(); }
export function flower(g, x, y, r, col, a = 0) {
  g.fillStyle = col; g.beginPath(); for (let i = 0; i < 5; i++) { const q = a + i * TAU / 5, px = x + Math.cos(q) * r * 0.62, py = y + Math.sin(q) * r * 0.62; g.moveTo(px + r * 0.52, py); g.arc(px, py, r * 0.52, 0, TAU); } g.fill();
  g.fillStyle = INK; g.beginPath(); g.arc(x, y, r * 0.34, 0, TAU); g.fill();
}
const tree = (g, x, y, s, col, dark) => { g.fillStyle = dark; g.fillRect(x - s * 0.12, y - s * 0.2, s * 0.24, s * 0.5); g.fillStyle = col; g.beginPath(); g.moveTo(x, y - s * 1.7); g.lineTo(x + s * 0.55, y); g.lineTo(x - s * 0.55, y); g.fill(); g.fillStyle = dark; g.beginPath(); g.moveTo(x, y - s * 1.7); g.lineTo(x + s * 0.55, y); g.lineTo(x + s * 0.05, y); g.fill(); };

/** the printed map, in stage units: W wide with the phone's 360 in the middle */
export function buildMap(W, H, S) {
  seed = 7;
  const c = document.createElement('canvas'); c.width = Math.ceil(W * S); c.height = Math.ceil(H * S);
  const g = c.getContext('2d'), ox = (W - 360) / 2; g.setTransform(S, 0, 0, S, ox * S, 0); g.lineJoin = 'round';
  const L = -ox - 2, R = 360 + ox + 2;
  g.fillStyle = SEA; g.fillRect(L, 0, R - L, H);
  // the sea: rows of small printed waves, closer together as they get further off
  g.strokeStyle = '#175569'; g.lineWidth = 1.3; g.beginPath();
  for (let y = 12, r = 0; y < H; y += 9 + y / H * 13, r++) { const s = 0.55 + y / H * 0.9; for (let x = L + (r % 2) * 19 * s; x < R; x += 38 * s) { g.moveTo(x, y); g.quadraticCurveTo(x + 5 * s, y - 5 * s, x + 10 * s, y); g.quadraticCurveTo(x + 15 * s, y - 5 * s, x + 20 * s, y); } } g.stroke();
  const path = (ring) => { const p = new Path2D(); for (let i = 0; i < ring.length; i += 2) { const [x, y] = project(ring[i], ring[i + 1], H); i ? p.lineTo(x, y) : p.moveTo(x, y); } p.closePath(); return p; };
  const land = (names, col, under, line) => { const ps = names.flatMap((n) => MAP[n] || []).map(path); g.save(); g.translate(0, 6); g.fillStyle = under; ps.forEach((p) => g.fill(p)); g.restore(); g.fillStyle = col; ps.forEach((p) => g.fill(p)); g.strokeStyle = line; g.lineWidth = 1.2; ps.forEach((p) => g.stroke(p)); return ps; };
  land(['Norway', 'Sweden', 'Denmark'], '#7aa59a', '#082c39', '#5f8d83');
  land(['Estonia', 'Latvia', 'Lithuania', 'Belarus'], '#7aa59a', '#082c39', '#5f8d83');
  const ru = land(['Russia'], '#c63a2b', '#5e1a1c', '#8f2723'), fi = land(['Finland'], BIRCH, '#0a2f3d', INK);
  const lakes = MAP.lakes.map(path); g.save(); g.fillStyle = LAKE; lakes.forEach((p) => g.fill(p)); g.restore();
  // woods: spruces on both sides of a border no tree has heard of
  const inside = (ps, x, y) => ps.some((p) => g.isPointInPath(p, (x + ox) * S, y * S)), wood = (ps, n, x0, x1, y0, y1, a, b) => { const l = []; for (let i = 0; i < n * 14 && l.length < n; i++) { const x = x0 + rn() * (x1 - x0), y = y0 + rn() * (y1 - y0); if (inside(ps, x, y) && !inside(lakes, x, y) && !inside(lakes, x, y - 4) && !l.some((q) => Math.hypot(q[0] - x, q[1] - y) < 9)) l.push([x, y]); } l.sort((p, q) => p[1] - q[1]).forEach(([x, y]) => tree(g, x, y, 3 + y / H * 4.4, a, b)); };
  wood(fi, 105, 20, 260, H * 0.2, H * 0.8, '#8fb58a', '#5e8f74'); wood(ru, 60 + Math.round(ox / 3), 190, R, H * 0.12, H, '#a52a22', '#7d1f1f');
  // the lake all this happens over
  const [lx, ly] = project(...LADOGA, H); g.strokeStyle = BIRCH; g.lineWidth = 2; g.stroke(lakes[0]); g.fillStyle = LAKE; g.fill(lakes[0]);
  g.strokeStyle = '#2f86a0'; g.lineWidth = 1.4; g.beginPath(); for (const [dx, dy] of [[-18, 20], [4, 27], [10, -20], [-4, 38], [-14, -12]]) { g.moveTo(lx + dx - 7, ly + dy); g.quadraticCurveTo(lx + dx - 3.5, ly + dy - 4, lx + dx, ly + dy); g.quadraticCurveTo(lx + dx + 3.5, ly + dy - 4, lx + dx + 7, ly + dy); } g.stroke();
  const word = (t, x, y, px, col, a = 0, sp = '0px') => { g.save(); g.translate(x, y); g.rotate(a); g.font = `${px}px 'Russo One', sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; try { g.letterSpacing = sp; } catch { /* old Safari */ } g.fillStyle = col; g.fillText(t, 0, 0); g.restore(); };
  word('LADOGA', lx + 1, ly + 4, 12, BIRCH, -0.16, '1px');
  word('RUSSIA', 318, H * 0.44, 25, '#ec7a63', -0.32, '3px');
  word('FINLAND', 140, H * 0.63, 27, '#cfc29b', -0.12, '3px');
  word('EUROPE', 58, H * 0.905, 21, '#b9d6cd', 0, '2px'); g.strokeStyle = '#b9d6cd'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(66, H * 0.93); g.lineTo(34, H * 0.965); g.moveTo(34, H * 0.965 - 14); g.lineTo(34, H * 0.965); g.lineTo(49, H * 0.965); g.stroke();
  // paper: ink that did not take everywhere
  g.globalAlpha = 0.1; for (let i = 0; i < W * H / 260; i++) { g.fillStyle = rn() < 0.55 ? '#fff' : '#000'; const r = 0.3 + rn() * 0.75; g.fillRect(L + rn() * (R - L), rn() * H, r, r); } g.globalAlpha = 1;
  return c;
}

export function sauna(g, s, t, wob = 0) {
  g.save(); g.translate(s.x, s.y); g.scale(1.18, 1.18); g.lineJoin = 'round';
  g.fillStyle = 'rgb(20 33 46 / .25)'; g.beginPath(); g.ellipse(3, 9, 19, 5, 0, 0, TAU); g.fill();
  if (!s.up) {                                                  // a chimney, a stove, and somebody who had just gone for a swim
    g.fillStyle = INK; g.fillRect(5, -9, 5, 17); g.fillRect(-12, 5, 24, 4); g.fillRect(-6, 0, 8, 6); g.fillStyle = SUN; g.fillRect(-4, 2, 4, 3);
    const y = Math.sin(t * 2 + s.x) * 0.8; g.fillStyle = LAKE; g.beginPath(); g.ellipse(-21, 9, 11, 4.5, 0, 0, TAU); g.fill();
    g.fillStyle = '#f2b899'; g.strokeStyle = INK; g.lineWidth = 1.4; g.beginPath(); g.arc(-21, 3 + y, 4.6, 0, TAU); g.fill(); g.stroke(); g.fillStyle = BIRCH; g.fillRect(-26, -3 + y, 10, 3.4); g.strokeRect(-26, -3 + y, 10, 3.4); g.restore(); return;
  }
  for (let i = 0; i < 3; i++) { const k = (t * 0.45 + i / 3 + s.x * 0.01) % 1; g.globalAlpha = 0.9 * (1 - k); g.fillStyle = '#fff'; g.beginPath(); g.arc(8 + Math.sin(k * 5 + s.x) * 4 + k * 5, -17 - k * 19, 2.4 + k * 4, 0, TAU); g.fill(); } g.globalAlpha = 1;
  g.scale(1 + wob * 0.25, 1 - wob * 0.2);
  g.strokeStyle = INK; g.lineWidth = 2; g.fillStyle = INK; g.fillRect(5, -17, 5, 9);
  g.fillStyle = RED; g.fillRect(-12, -4, 24, 13); g.strokeRect(-12, -4, 24, 13); g.fillStyle = '#a82920'; for (const y of [0, 4]) g.fillRect(-11, y, 22, 1.2);
  g.fillStyle = BIRCH; g.fillRect(-8, -1, 6, 10); g.fillStyle = SUN; g.fillRect(3, 0, 5, 5); g.strokeRect(3, 0, 5, 5);
  g.fillStyle = INK; g.beginPath(); g.moveTo(-16, -3); g.lineTo(0, -14); g.lineTo(16, -3); g.lineTo(12, -3); g.lineTo(0, -10); g.lineTo(-12, -3); g.closePath(); g.fill(); g.stroke(); g.fillStyle = RED; g.beginPath(); g.moveTo(-10, -4); g.lineTo(0, -10); g.lineTo(10, -4); g.fill();
  g.restore();
}

const BODY = { plain: BIRCH, loop: SUN, back: TEAL, split: BIRCH, quick: '#ff8a3d', big: '#3c4f63', bit: BIRCH };
/** a missile pointing along `a`. `sweet` is after a heart has got to it. */
export function missile(g, x, y, a, kind, t, { sweet = false, size = 1, lost = false, flash = 0, hurt = false, flame = true } = {}) {
  const k = size * ({ big: 1.75, bit: 0.62, quick: 0.86 }[kind] || 1);
  g.save(); g.translate(x, y); g.rotate(a); if (Math.cos(a) < 0) g.scale(1, -1); g.scale(k, k); g.lineJoin = 'round';
  if (flame && !sweet) { const f = 9 + Math.sin(t * 47) * 3 + (lost ? Math.sin(t * 13) * 4 : 0); g.fillStyle = kind === 'back' ? '#fff' : RED; g.beginPath(); g.moveTo(-17, -4.5); g.lineTo(-21 - f, 0); g.lineTo(-17, 4.5); g.fill(); g.fillStyle = kind === 'back' ? TEAL : SUN; g.beginPath(); g.moveTo(-17, -2.6); g.lineTo(-18 - f * 0.55, 0); g.lineTo(-17, 2.6); g.fill(); }
  const col = flash ? '#fff' : sweet ? LOVE : BODY[kind], fin = flash ? '#fff' : sweet ? RED : kind === 'back' ? BIRCH : RED;
  g.strokeStyle = INK; g.lineWidth = 2.4 / Math.sqrt(k);
  g.fillStyle = fin; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(-8, 5 * s); g.lineTo(-19, 12 * s); g.lineTo(-17, 4 * s); g.closePath(); g.fill(); g.stroke(); }
  g.fillStyle = col; g.beginPath(); g.moveTo(-17, -5); g.lineTo(6, -6.4); g.quadraticCurveTo(17, -5, 22, 0); g.quadraticCurveTo(17, 5, 6, 6.4); g.lineTo(-17, 5); g.closePath(); g.fill(); g.stroke();
  g.save(); g.clip(); g.fillStyle = 'rgb(20 33 46 / .2)'; g.fillRect(-20, 2, 44, 6); g.fillStyle = fin; g.fillRect(11, -8, 14, 16); g.fillRect(-13, -8, 3.4, 16); if (kind === 'split' && !sweet) { g.fillStyle = INK; g.fillRect(-3, -8, 2.4, 16); g.fillRect(1.5, -8, 2.4, 16); } g.restore();
  g.fillStyle = sweet ? PALE : '#fff'; g.beginPath(); g.arc(4.5, -0.6, 3.5, 0, TAU); g.fill(); g.lineWidth = 1.4; g.stroke();
  if (sweet) { g.strokeStyle = INK; g.beginPath(); g.arc(4.5, -0.2, 1.7, 3.5, 5.9); g.stroke(); } else { g.fillStyle = INK; g.beginPath(); g.arc(4.5 + (lost ? Math.cos(t * 9) * 1.5 : 1), -0.6 + (lost ? Math.sin(t * 9) * 1.5 : 0), 1.5, 0, TAU); g.fill(); }
  if (hurt) { g.fillStyle = LOVE; heart(g, -6, 0, 4.4); g.fill(); g.stroke(); }
  g.restore();
}
/** down it comes, under a heart */
export function parachute(g, f, t) {
  const sw = Math.sin(f.t * 3.2 + f.id) * 0.26, open = Math.min(1, f.t / 0.22), s = f.size;
  g.save(); g.translate(f.x, f.y); g.rotate(sw); g.strokeStyle = INK; g.lineWidth = 1.2; g.beginPath(); for (const x of [-15, 0, 15]) { g.moveTo(x * open * s, -31 * s); g.lineTo(0, -4); } g.stroke();
  g.lineWidth = 2; g.fillStyle = LOVE; heart(g, 0, -37 * s, 18 * open * s); g.fill(); g.stroke(); g.save(); g.clip(); g.fillStyle = BIRCH; g.fillRect(-5 * s, -70 * s, 10 * s, 70 * s); g.restore();
  missile(g, 0, 0, Math.PI * 0.94, f.kind, t, { sweet: true, size: 0.92 });
  flower(g, -7 * s, -7 * s, 4.4 * s, BIRCH, f.id); flower(g, 5 * s, -7 * s, 3.8 * s, SUN, f.id + 1); g.restore();
}
export function bloom(g, b) {
  const r = radius(b); if (r < 1) return;
  g.save(); g.lineJoin = 'round'; const flash = b.t < 0.07, out = b.t > 0.7;
  g.globalAlpha = 0.3; g.fillStyle = LOVE; g.beginPath(); g.arc(b.x, b.y, r, 0, TAU); g.fill(); g.globalAlpha = 1;
  g.strokeStyle = LOVE; g.lineWidth = 2.5; g.setLineDash([5, 5]); g.lineDashOffset = b.t * 40; g.beginPath(); g.arc(b.x, b.y, r, 0, TAU); g.stroke(); g.setLineDash([]);
  g.fillStyle = flash ? '#fff' : LOVE; g.strokeStyle = INK; g.lineWidth = 2.4; const q = r * (out ? 0.55 : 0.6 + Math.sin(b.t * 22) * 0.04); heart(g, b.x, b.y, q); g.fill(); g.stroke();
  if (!flash && q > 8) { g.fillStyle = PALE; heart(g, b.x - q * 0.36, b.y - q * 0.42, q * 0.2); g.fill(); }
  g.restore();
}

/** the two people on the line. 84 × 84. `open` is his mouth, 0..1 */
export function face(g, who, t, open) {
  g.save(); g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, 84, 84); g.lineJoin = 'round'; g.lineWidth = 2.4; g.strokeStyle = INK;
  const el = (x, y, a, b, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, TAU); g.fill(); g.stroke(); }, box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); g.strokeRect(x, y, w, h); }, blink = (t * 0.37) % 1 < 0.035 ? 0.4 : 3;
  if (who === 'ru') {
    g.fillStyle = RED; g.fillRect(0, 0, 84, 84); g.fillStyle = '#b52e23'; for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(42, 44); g.arc(42, 44, 80, i * TAU / 12, (i + 0.5) * TAU / 12); g.fill(); }
    const n = open * 1.5; g.translate(0, n);
    el(42, 88, 33, 24, '#5d6f4c'); g.fillStyle = RED; g.fillRect(24, 68, 9, 4); g.fillRect(51, 68, 9, 4);
    el(42, 47, 18, 20, '#f0b597'); el(42, 50, 5, 4, '#e07f66');
    g.fillStyle = INK; for (const x of [34, 50]) { g.beginPath(); g.ellipse(x, 42, 2.4, blink, 0, 0, TAU); g.fill(); g.fillRect(x - 5, 35.4, 10, 3); }
    el(42, 60 + open * 1.5, 5, 0.8 + open * 5.2, '#5a1518');
    g.fillStyle = '#5b3a29'; g.beginPath(); g.moveTo(42, 53); g.quadraticCurveTo(28, 52, 24, 61); g.quadraticCurveTo(34, 60, 42, 57); g.quadraticCurveTo(50, 60, 60, 61); g.quadraticCurveTo(56, 52, 42, 53); g.fill(); g.stroke();
    g.fillStyle = '#5d6f4c'; g.beginPath(); g.moveTo(24, 27); g.quadraticCurveTo(8, 10, 24, 9); g.quadraticCurveTo(42, 3, 60, 9); g.quadraticCurveTo(76, 10, 60, 27); g.closePath(); g.fill(); g.stroke(); box(24, 25, 36, 6, RED); g.fillStyle = INK; g.beginPath(); g.ellipse(42, 32, 19, 3.4, 0, 0, TAU); g.fill(); g.fillStyle = SUN; g.beginPath(); g.arc(42, 19, 4, 0, TAU); g.fill();
    g.beginPath(); g.arc(42, 44, 23, Math.PI * 0.95, Math.PI * 1.12); g.stroke(); box(17, 40, 7, 14, INK); g.beginPath(); g.moveTo(20, 54); g.quadraticCurveTo(22, 68, 33, 66); g.stroke(); g.fillStyle = INK; g.fillRect(31, 63, 7, 5);
  } else {
    g.fillStyle = '#9fd0d8'; g.fillRect(0, 0, 84, 84); g.fillStyle = '#86bdc8'; for (const x of [6, 24, 58, 76]) g.fillRect(x, 0, 6, 84);
    el(42, 90, 32, 26, '#2c6f8c'); el(42, 48, 17, 19, '#f6cdb0');
    g.fillStyle = INK; for (const x of [35, 49]) { g.beginPath(); g.ellipse(x, 47, 2.2, blink, 0, 0, TAU); g.fill(); } g.beginPath(); g.moveTo(37, 58); g.lineTo(47, 58); g.stroke();
    g.fillStyle = '#e9c65a'; g.beginPath(); g.moveTo(25, 40); g.lineTo(23, 63); g.lineTo(29, 58); g.lineTo(28, 40); g.moveTo(59, 40); g.lineTo(61, 63); g.lineTo(55, 58); g.lineTo(56, 40); g.fill(); g.stroke();
    g.fillStyle = BIRCH; g.beginPath(); g.moveTo(23, 40); g.quadraticCurveTo(22, 15, 42, 15); g.quadraticCurveTo(62, 15, 61, 40); g.closePath(); g.fill(); g.stroke(); g.fillStyle = RED; g.fillRect(25, 28, 34, 4); box(21, 34, 42, 8, BIRCH); el(42, 13, 6, 6, RED);
    const up = open > 0.5 ? -12 : 0; g.translate(0, up); box(55, 66, 17, 16, BIRCH); g.beginPath(); g.arc(73, 74, 5, -1.4, 1.4); g.stroke(); g.fillStyle = LOVE; heart(g, 63.5, 73.5, 4); g.fill();
  }
  g.restore();
}
