// Ari and Markus: two cartoon friends on one sledge made of soap, their faces, and
// portrait(), the same faces as a drawing. createFriends({ scene, quality, camera }).
//
// The faces are drawn once, by features(), for both: into a small canvas that the
// 3D heads wear, and into the portrait.
import * as THREE from 'three';
import { LANE_W, PLAYER_DEPTH, K, place, heightAt, big } from '../../js/space.js?v=1';

// ── WHAT THEY LOOK LIKE ──────────────────────────────────────────────────────
// Change anything here; the sledge, the toast, the title and the small pictures all follow.
//   hair     'none' | 'short' | 'long' | 'curly' | 'bun'
//   beard    'none' | 'stubble' | 'short' | 'big'
//   glasses  true | false
//   hat      'bobble' | 'santa' | 'none'        phones  true | false (headphones)
//   head     [wide, tall], 1 is ordinary        nose    size, 1 is ordinary
// They are made up: nobody has given us a photograph.
export const LOOK = {
  ari: {
    name: 'ARI', hair: 'short', hairColor: '#4a2d22', beard: 'stubble', beardColor: '#4a2d22', glasses: false, glassesColor: '#1b0a38',
    skin: '#ffc39b', eyes: '#2f6fd6', head: [0.96, 1.06], nose: 1, gap: false,
    hat: 'bobble', hatColor: '#0047FF', hatTrim: '#ffffff', phones: true, sweater: '#0047FF', trim: '#ffffff', chest: 'note', wears: 'scarf', scarf: ['#ffffff', '#0047FF'],
    trousers: '#26306b', gloves: '#ffffff', boots: '#ffc65a', back: ['#ffc65a', '#ffd98c'],
  },
  markus: {
    name: 'MARKUS', hair: 'short', hairColor: '#e0a24a', beard: 'none', beardColor: '#e0a24a', glasses: false, glassesColor: '#1b0a38',
    skin: '#ffb48f', eyes: '#2f9a62', head: [1.07, 0.97], nose: 1.2, gap: true,
    hat: 'santa', hatColor: '#e2283f', hatTrim: '#ffffff', phones: false, sweater: '#e2283f', trim: '#ffffff', chest: 'flakes', wears: 'tie', scarf: ['#0047FF', '#0047FF'],
    trousers: '#0f5a3c', gloves: '#17805a', boots: '#1d1740', back: ['#13805a', '#2aa377'],
  },
};
const INK = '#1b0a38', WHO = ['ari', 'markus'];

const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, k) => a + (b - a) * k;
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, ease = (r, dt) => 1 - Math.exp(-r * dt), bump = (u, a, b, soft = 0.12) => sm(a, a + soft, u) * (1 - sm(b - soft, b, u));

// ── HOW GONE THEY ARE ────────────────────────────────────────────────────────
// One row a stage, and everything between two rows is a face too.
const FK = ['blush', 'red', 'green', 'sick', 'lidL', 'lidR', 'low', 'apart', 'roam', 'spiral', 'smile', 'open', 'skew', 'wob', 'tongue', 'sweat', 'browL', 'browR', 'worry', 'puff', 'stars', 'wide', 'joy', 'wince', 'pout', 'size', 'lookX', 'lookY', 'foam', 'weep'];
const STAGES = [
  // woozy  a bright grin; rosy, one brow up; a big laugh, red nose; eyes two ways, tongue out; pale green, spirals, sweat; bliss
  [0.00, { blush: 0.22, smile: 1, open: 0.5, browL: 0.35, browR: 0.35, wide: 1.02, size: 1.05 }],
  [0.17, { blush: 0.75, red: 0.25, smile: 0.95, open: 0.28, skew: 0.85, browL: -0.15, browR: 1.15, lidL: 0.3, lidR: 0.04, low: 0.12, wide: 1, size: 1 }],
  [0.38, { blush: 1, red: 0.95, smile: 1.15, open: 1.12, skew: 0.12, browL: 0.85, browR: 0.85, lidL: 0.16, lidR: 0.16, low: 0.42, wide: 1.18, size: 0.95, roam: 0.2 }],
  [0.58, { blush: 0.95, red: 1, smile: 0.75, open: 0.5, skew: -0.75, browL: 1.1, browR: 0.05, lidL: 0.04, lidR: 0.36, apart: 1, roam: 0.6, tongue: 1, wide: 1.02, size: 0.72, sweat: 0.15 }],
  [0.80, { blush: 0.4, red: 0.7, green: 0.46, sick: 0.95, smile: -0.35, open: 0.2, wob: 1, browL: 0.55, browR: 0.55, worry: 1, lidL: 0.2, lidR: 0.12, apart: 0.5, roam: 0.7, spiral: 1, sweat: 1, puff: 0.7, wide: 0.92, size: 0.9 }],
  [1.00, { blush: 0.6, red: 1, green: 0.2, sick: 0.9, smile: 1.35, open: 0.8, skew: 0.8, wob: 0.22, browL: 1.25, browR: 0.6, worry: 0.35, lidL: 0.36, lidR: 0.12, low: 0.24, apart: 0.35, roam: 1, spiral: 1, tongue: 1, stars: 1, sweat: 0.2, puff: 0.25, wide: 1.25, size: 1.05 }],
];
const blank = () => { const o = {}; for (const k of FK) o[k] = 0; return o; };
// F is filled in and given back. m: 0 for Ari, 1 for Markus, so they never blink together.
function mood(F, m, w, t) {
  let i = 0; while (i < STAGES.length - 2 && w > STAGES[i + 1][0]) i++;
  const A = STAGES[i], B = STAGES[i + 1], k = sm(A[0], B[0], w); for (const n of FK) F[n] = mix(A[1][n] || 0, B[1][n] || 0, k);
  if (m) { const l = F.lidL; F.lidL = F.lidR; F.lidR = l; const b = F.browL; F.browL = F.browR; F.browR = b; F.skew *= -1; F.open *= 1.12; }
  F.lookX = Math.sin(t * 0.7 + m * 2) * 0.35 * (1 - w * 0.4) + Math.sin(t * 1.9 + m) * 0.3 * F.roam; F.lookY = Math.sin(t * 0.53 + m * 1.4) * 0.2 + Math.cos(t * 1.6 + m) * 0.3 * F.roam;
  // blinks: quick when sober, slow and one eye after the other when not
  const every = 3.3 + m * 0.9, u = (t + m * 1.7) % every, len = 0.14 + w * 0.3, lag = w * 0.16;
  const shut = x => x > 0 && x < len ? Math.sin(x / len * Math.PI) * 1.5 : 0;
  F.lidL = Math.max(F.lidL, clamp(shut(u))); F.lidR = Math.max(F.lidR, clamp(shut(u - lag)));
  return F;
}

// ── THE FACE ─────────────────────────────────────────────────────────────────
// x and y run from -1 to 1 across the head, y down. Whatever c is, it is scaled to that first.
const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }, mixHex = (a, b, k) => { const x = hex(a), y = hex(b); return '#' + ((1 << 24) + (Math.round(mix(x[0], y[0], k)) << 16) + (Math.round(mix(x[1], y[1], k)) << 8) + Math.round(mix(x[2], y[2], k))).toString(16).slice(1); };
const GREEN = '#a4e06a', DOTS = Array.from({ length: 54 }, (_, i) => [((i * 0.618) % 1) * 2 - 1, ((i * 0.7548 + 0.1) % 1)]);
const skinOf = (L, F) => mixHex(mixHex(L.skin, '#ff9a80', F.blush * 0.16), GREEN, F.green * 0.62);
function oval(c, x, y, rx, ry, rot = 0) { c.beginPath(); c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rot, 0, TAU); }
function ink(c, w, col = INK) { c.lineWidth = w; c.strokeStyle = col; c.stroke(); }

function eye(c, s, L, F, t, skin, m) {
  const wide = m ? 1.04 : 0.95, tall = m ? 0.95 : 1.08, x = s * 0.31, y = -0.16, rx = 0.275 * wide, ry = 0.335 * tall, lid = clamp(s < 0 ? F.lidL : F.lidR), dark = mixHex(L.skin, F.green > 0.4 ? '#4f7a3a' : '#a8506a', 0.3 + F.green * 0.1);
  if (F.joy > 0.5) { c.beginPath(); c.moveTo(x - rx * 0.92, y + 0.12); c.quadraticCurveTo(x, y - 0.38, x + rx * 0.92, y + 0.12); ink(c, 0.1); return; }
  if (F.wince > 0.5) { c.beginPath(); c.moveTo(x + s * 0.2, y - 0.2); c.lineTo(x - s * 0.17, y); c.lineTo(x + s * 0.2, y + 0.2); ink(c, 0.1); return; }
  if (F.spiral > 0.3 || F.apart > 0.6) { c.beginPath(); c.ellipse(x, y + 0.05, rx * 1.02, ry * 1.06, 0, 0.55, Math.PI - 0.55); ink(c, 0.045, dark); } // a bag under it
  c.save(); oval(c, x, y, rx, ry); c.fillStyle = '#fff'; c.fill(); c.clip();
  const g = F.spiral * ((s < 0) === !!m ? 1 : F.stars), px = x + clamp(F.lookX * 0.12 + s * F.apart * 0.13, -0.15, 0.15), py = y + 0.02 + clamp(F.lookY * 0.12 + (s < 0 ? -1 : 0.7) * F.apart * 0.12, -0.16, 0.16);
  if (g < 0.98) {
    c.globalAlpha = 1 - g; const r = 0.165 * F.size;
    oval(c, px, py, r, r * 1.12); c.fillStyle = L.eyes; c.fill(); ink(c, 0.035); oval(c, px, py, r * 0.62, r * 0.72); c.fillStyle = INK; c.fill();
    oval(c, px - r * 0.36, py - r * 0.46, r * 0.32, r * 0.36); c.fillStyle = '#fff'; c.fill(); c.globalAlpha = 1;
  }
  if (g > 0.02) {
    c.globalAlpha = g; const turn = t * (s < 0 ? 3.4 : -2.9), cx = x + (px - x) * 0.4, cy = y + (py - y) * 0.4, R = 0.3; c.beginPath();
    for (let i = 0; i <= 46; i++) { const u = i / 46, a = u * TAU * 2.6 * s + turn, r = u * R; i ? c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 1.14) : c.moveTo(cx, cy); }
    ink(c, 0.056); c.globalAlpha = 1;
  }
  c.fillStyle = 'rgba(40,20,90,.16)'; c.fillRect(x - rx, y - ry, rx * 2, 0.09);
  if (lid > 0.02) { const at = y - ry + ry * 2 * lid, tip = s * (0.05 - F.worry * 0.1); c.beginPath(); c.moveTo(x - rx * 1.2, y - ry * 1.3); c.lineTo(x + rx * 1.2, y - ry * 1.3); c.lineTo(x + rx * 1.1, at + tip); c.quadraticCurveTo(x, at + 0.07, x - rx * 1.1, at - tip); c.closePath(); c.fillStyle = dark; c.fill(); ink(c, 0.06); }
  if (F.low > 0.02) { const at = y + ry - ry * 0.95 * F.low; c.beginPath(); c.moveTo(x - rx * 1.2, y + ry * 1.3); c.lineTo(x + rx * 1.2, y + ry * 1.3); c.lineTo(x + rx * 1.1, at + 0.07); c.quadraticCurveTo(x, at - 0.09, x - rx * 1.1, at + 0.07); c.closePath(); c.fillStyle = skin; c.fill(); ink(c, 0.05); }
  c.restore(); oval(c, x, y, rx, ry); ink(c, 0.055);
}

const LP = {};
function lips(F) { LP.y = 0.5 - F.open * 0.04; LP.w = 0.42 * F.wide * (1 - F.pout * 0.62); LP.x0 = F.skew * 0.07; LP.o = Math.max(F.open, F.pout * 0.55); LP.s = F.smile * (1 - F.pout); return LP; }
// where the tongue leaves the mouth: out of one corner
function tongueAt(F, m, out) { const { y, w, x0, o, s } = lips(F), u = (m ? -1 : 1) * 0.36; out.x = x0 + u * w; out.y = y - s * (0.2 * u * u - 0.05) - u * F.skew * 0.1 + (o < 0.07 ? 0 : o * 0.52 * Math.pow(1 - u * u, 0.62) * (1 + u * F.skew * 0.35) - 0.09); return out; }
const TP = { x: 0, y: 0 };
function tongue(c, F, t, m) {
  if (F.tongue < 0.04) return;
  const q = m ? -1 : 1, l = 0.12 + F.tongue * 0.3; tongueAt(F, m, TP); c.save(); c.translate(TP.x, TP.y); c.rotate(-q * 0.18 + Math.sin(t * 3.1 + m) * 0.06 * F.tongue); c.lineCap = c.lineJoin = 'round';
  c.beginPath(); c.moveTo(-0.13, 0); c.bezierCurveTo(-0.17, l * 0.7, -0.15, l + 0.06, 0, l + 0.06); c.bezierCurveTo(0.15, l + 0.06, 0.17, l * 0.7, 0.13, 0); c.closePath(); c.fillStyle = '#ff6f86'; c.fill(); ink(c, 0.055); c.beginPath(); c.moveTo(0, 0.03); c.lineTo(0, l * 0.62); ink(c, 0.035, '#c93a5c'); c.restore();
}
function mouth(c, L, F, t) {
  const { y, w, x0, o, s } = lips(F), N = 16;
  const up = u => y - s * (0.2 * u * u - 0.05) - u * F.skew * 0.1 + F.wob * Math.sin(u * 8.5 + t * 5) * 0.055 * (1 - u * u * 0.3) - F.pout * 0.12 * (1 - u * u);
  const lo = u => up(u) + o * (0.52 + F.pout * 0.2) * Math.pow(Math.max(0, 1 - u * u), 0.62) * (1 + u * F.skew * 0.35);
  c.lineCap = c.lineJoin = 'round';
  if (o < 0.07) { c.beginPath(); for (let i = 0; i <= N; i++) { const u = i / N * 2 - 1; i ? c.lineTo(x0 + u * w, up(u)) : c.moveTo(x0 - w, up(-1)); } ink(c, 0.075); }
  else {
    const path = () => { c.beginPath(); for (let i = 0; i <= N; i++) { const u = i / N * 2 - 1; i ? c.lineTo(x0 + u * w, up(u)) : c.moveTo(x0 - w, up(-1)); } for (let i = N; i >= 0; i--) { const u = i / N * 2 - 1; c.lineTo(x0 + u * w, lo(u)); } c.closePath(); };
    c.save(); path(); c.fillStyle = '#6b0f2b'; c.fill(); c.clip();
    oval(c, x0 + F.skew * 0.06, lo(0) + 0.02, w * 0.62, 0.17 + o * 0.06); c.fillStyle = '#ff6f86'; c.fill();
    if (F.pout < 0.4) { const d = 0.1 + o * 0.07; c.beginPath(); for (let i = 0; i <= N; i++) { const u = i / N * 2 - 1; i ? c.lineTo(x0 + u * w, up(u) - 0.02) : c.moveTo(x0 - w, up(-1)); } for (let i = N; i >= 0; i--) { const u = i / N * 2 - 1; c.lineTo(x0 + u * w, up(u) + d * (1 - u * u * 0.5)); } c.closePath(); c.fillStyle = '#fff'; c.fill(); ink(c, 0.03); if (L.gap) { c.beginPath(); c.moveTo(x0, up(0)); c.lineTo(x0, up(0) + d); ink(c, 0.055, '#6b0f2b'); } }
    c.restore(); path(); ink(c, 0.062);
    if (s > 0.4) for (const q of [-1, 1]) { const X = x0 + q * w, Y = up(q); c.beginPath(); c.moveTo(X - 0.035 * q, Y - 0.07); c.quadraticCurveTo(X + 0.07 * q, Y - 0.03, X + 0.045 * q, Y + 0.07); ink(c, 0.045); }
  }
}

function beardOn(c, L, F) {
  if (L.beard === 'stubble') { c.fillStyle = L.beardColor; for (const [a, b] of DOTS) { const x = a * 0.86, y = 0.3 + b * 0.68; if (Math.abs(a) < 0.24 && y < 0.36 || y < 0.62 - Math.abs(x) * 0.38 && Math.abs(x) > 0.5 && y < 0.24) continue; c.globalAlpha = 0.5; oval(c, x, y, 0.021, 0.027); c.fill(); } c.globalAlpha = 1; return; }
  if (L.beard !== 'short' && L.beard !== 'big') return;
  c.beginPath(); c.moveTo(-1.2, -0.12); c.lineTo(-0.86, -0.12); c.bezierCurveTo(-0.84, 0.3, -0.62, 0.3, -0.3, 0.36); c.quadraticCurveTo(-0.12, 0.27, 0, 0.36); c.quadraticCurveTo(0.12, 0.27, 0.3, 0.36); c.bezierCurveTo(0.62, 0.3, 0.84, 0.3, 0.86, -0.12); c.lineTo(1.2, -0.12); c.lineTo(1.2, 1.3); c.lineTo(-1.2, 1.3); c.closePath();
  c.fillStyle = L.beardColor; c.fill(); ink(c, 0.045);
  c.beginPath(); for (const [a, b] of DOTS) { const x = a * 0.8, y = 0.45 + b * 0.5; c.moveTo(x, y); c.quadraticCurveTo(x + 0.03, y + 0.05, x + 0.01, y + 0.1); } ink(c, 0.028, mixHex(L.beardColor, INK, 0.4));
}

function features(c, L, F, t, m, skin) {
  c.lineCap = c.lineJoin = 'round';
  const warm = Math.max(0, F.blush - F.sick * 0.5);
  for (const s of [-1, 1]) {
    const x = s * 0.62, y = 0.27; for (const [a, col] of [[warm * 0.75, '255,60,92'], [F.sick * 0.75, '92,196,64']]) if (a > 0.02) { const g = c.createRadialGradient(x, y, 0.03, x, y, 0.27 + F.puff * 0.05); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(0.6, `rgba(${col},${a * 0.75})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; oval(c, x, y, 0.34, 0.3); c.fill(); }
    if (F.puff > 0.15) { c.beginPath(); c.arc(x - s * 0.02, y + 0.04, 0.2, s < 0 ? 0.5 : Math.PI - 1.3, s < 0 ? 1.3 : Math.PI - 0.5); ink(c, 0.04 * F.puff); }
  }
  beardOn(c, L, F);
  if (warm > 0.5) for (const s of [-1, 1]) { c.globalAlpha = (warm - 0.5) * 1.6; c.beginPath(); for (let i = -1; i < 2; i++) { c.moveTo(s * 0.66 + i * 0.085 + 0.025, 0.2); c.lineTo(s * 0.66 + i * 0.085 - 0.025, 0.3); } ink(c, 0.034, '#e01f4a'); c.globalAlpha = 1; }
  mouth(c, L, F, t);
  if (F.foam > 0.05) { const q = F.foam, B = FOAM; for (const [x, y, d] of B) { oval(c, x, y, d * q + 0.05, d * q + 0.05); c.fillStyle = INK; c.fill(); } c.fillStyle = '#fff'; for (const [x, y, d] of B) { oval(c, x, y, d * q, d * q); c.fill(); } } // beer has been had
  eye(c, -1, L, F, t, skin, m); eye(c, 1, L, F, t, skin, m);
  if (F.weep > 0.05) for (const s of [-1, 1]) { // rivers
    const x = s * 0.36, y0 = 0.12, y1 = 0.12 + 0.9 * F.weep; c.beginPath(); c.moveTo(x - 0.1, y0); for (let i = 1; i < 7; i++) c.lineTo(x - 0.09 + s * i * 0.025 + Math.sin(i * 1.9 - t * 14) * 0.02, mix(y0, y1, i / 6)); for (let i = 6; i > 0; i--) c.lineTo(x + 0.09 + s * i * 0.03 + Math.sin(i * 1.9 - t * 14) * 0.02, mix(y0, y1, i / 6)); c.lineTo(x + 0.1, y0); c.closePath(); c.fillStyle = '#7fd8ff'; c.fill(); ink(c, 0.04);
    for (let i = 0; i < 2; i++) { const v = (t * 1.6 + i * 0.5) % 1; oval(c, x + s * v * 0.12, mix(y0 + 0.1, y1 - 0.05, v), 0.028, 0.07); c.fillStyle = '#fff'; c.fill(); }
  }
  for (const s of [-1, 1]) { // brows, with a life of their own
    const b = s < 0 ? F.browL : F.browR, y = -0.6 - b * 0.12 - (F.joy > 0.5 ? 0.02 : 0), tilt = F.worry * 0.13 - 0.02 - (F.wince > 0.5 ? 0.16 : 0); c.beginPath(); c.moveTo(s * 0.1, y - tilt + 0.02); c.quadraticCurveTo(s * 0.32, y - 0.13 - b * 0.03, s * 0.58, y + 0.05 + tilt * 0.7); ink(c, m ? 0.17 : 0.19); ink(c, m ? 0.085 : 0.105, L.hairColor);
  }
  if (F.sweat > 0.05) for (let i = 0; i < 4; i++) { const u = (t * 0.45 + i * 0.27) % 1, s = i % 2 ? 1 : -1, x = s * (0.74 + (i > 1 ? 0.12 : 0) - u * 0.03), y = -0.62 + (i > 1 ? 0.3 : 0) + u * 0.6, r = 0.075 * Math.min(1, F.sweat) * sm(0, 0.15, u) * (1 - sm(0.8, 1, u)); if (r < 0.015) continue; c.beginPath(); c.moveTo(x, y - r * 2); c.quadraticCurveTo(x + r * 1.5, y, x, y + r); c.quadraticCurveTo(x - r * 1.5, y, x, y - r * 2); c.fillStyle = '#8fe0ff'; c.fill(); ink(c, 0.034); }
}

// AriTunes' own note, from aritunes/assets/icon.svg, 379 by 537
const NOTE = [[[302.536, 150.228], [378.599, 150.228], [378.599, 301.654], [302.536, 301.654]], [[0, 384.985], [151.631, 384.985], [151.631, 0], [226.996, 0], [226.996, 73.885], [302.798, 73.885], [302.798, 150.186], [226.996, 150.186], [226.996, 536.691], [0, 536.691]]];
function note(c, x, y, h, col) { const k = h / 536.691; c.beginPath(); for (const p of NOTE) p.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](x + (q[0] - 189.3) * k, y + (q[1] - 268.3) * k)); c.fillStyle = col; c.fill(); }
function star(c, x, y, r, a = 0) { c.beginPath(); for (let i = 0; i < 10; i++) { const q = a + i / 10 * TAU - Math.PI / 2, d = i % 2 ? r * 0.48 : r; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(q) * d, y + Math.sin(q) * d); } c.closePath(); }
function flake(c, x, y, r, w, col = '#fff') { c.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + Math.PI / 6, X = Math.cos(a), Y = Math.sin(a); c.moveTo(x, y); c.lineTo(x + X * r, y + Y * r); for (const s of [-1, 1]) { const b = a + s * 0.8; c.moveTo(x + X * r * 0.55, y + Y * r * 0.55); c.lineTo(x + X * r * 0.55 + Math.cos(b) * r * 0.36, y + Y * r * 0.55 + Math.sin(b) * r * 0.36); } } c.lineCap = 'round'; ink(c, w, col); }

// ── THE PORTRAIT ─────────────────────────────────────────────────────────────
const PF = [blank(), blank()];
function hatOn(c, L, w, t, m) {
  c.save(); c.translate(0, -0.15);
  const flop = Math.sin(t * 2.1 + m) * 0.06 * (1 + w); c.lineJoin = 'round';
  if (L.hat === 'bobble') {
    c.beginPath(); c.moveTo(-1.03, -0.6); c.bezierCurveTo(-1.05, -1.75, 1.05, -1.75, 1.03, -0.6); c.closePath(); c.fillStyle = L.hatColor; c.fill(); c.save(); c.clip();
    c.beginPath(); for (let i = -4; i < 5; i++) { c.moveTo(i * 0.24, -0.6); c.quadraticCurveTo(i * 0.22, -1.2, i * 0.08, -1.5); } ink(c, 0.035, mixHex(L.hatColor, INK, 0.45)); c.fillStyle = 'rgba(255,255,255,.22)'; oval(c, -0.45, -1.2, 0.2, 0.14, -0.6); c.fill(); c.restore();
    c.beginPath(); c.moveTo(-1.03, -0.6); c.bezierCurveTo(-1.05, -1.75, 1.05, -1.75, 1.03, -0.6); ink(c, 0.075);
    c.save(); c.translate(flop, -1.5); c.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, r = 0.27 + 0.03 * Math.sin(a * 9); c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fillStyle = L.hatTrim; c.fill(); ink(c, 0.07); c.restore();
    c.beginPath(); c.roundRect(-1.09, -0.84, 2.18, 0.32, 0.15); c.fillStyle = L.hatTrim; c.fill(); ink(c, 0.075); c.beginPath(); for (let i = -5; i < 6; i++) { c.moveTo(i * 0.18, -0.78); c.lineTo(i * 0.18, -0.59); } ink(c, 0.03, '#a9b6e8');
  } else if (L.hat === 'santa') {
    const X = 1.12 + flop, Y = -0.98 + Math.abs(flop) * 0.6, p = () => { c.beginPath(); c.moveTo(-1.0, -0.6); c.bezierCurveTo(-0.95, -1.5, -0.2, -1.9, 0.55, -1.62); c.bezierCurveTo(0.95, -1.48, 1.18 + flop, -1.25, X, Y); c.bezierCurveTo(0.95, -1.12, 0.92, -1.0, 1.0, -0.6); c.closePath(); };
    p(); c.fillStyle = L.hatColor; c.fill(); c.save(); c.clip(); c.fillStyle = 'rgba(255,255,255,.2)'; oval(c, -0.4, -1.3, 0.26, 0.14, -0.7); c.fill(); c.fillStyle = mixHex(L.hatColor, INK, 0.35); c.beginPath(); c.moveTo(0.3, -1.25); c.quadraticCurveTo(0.75, -1.35, 1.0, -0.98); c.lineTo(1.0, -0.6); c.lineTo(0.5, -0.6); c.quadraticCurveTo(0.7, -1.0, 0.3, -1.25); c.fill(); c.restore(); p(); ink(c, 0.075);
    puff(c, X, Y + 0.08, 0.24, L.hatTrim);
    c.beginPath(); for (let i = 0; i <= 60; i++) { const u = i / 60, a = u * TAU, x = Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), 0.42) * 1.1, y = -0.67 + Math.sin(a) * 0.2 + Math.sin(a * 13) * 0.022 - (1 - x * x) * 0.05; c[i ? 'lineTo' : 'moveTo'](x, y); } c.closePath(); c.fillStyle = L.hatTrim; c.fill(); ink(c, 0.075);
  }
  c.restore();
}
function puff(c, x, y, r, col) { c.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, d = r * (1 + 0.09 * Math.sin(a * 8)); c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * d, y + Math.sin(a) * d); } c.closePath(); c.fillStyle = col; c.fill(); ink(c, 0.07); }
function curls(c, list, col) { for (const [x, y, r] of list) { oval(c, x, y, r + 0.035, r + 0.035); c.fillStyle = INK; c.fill(); } c.fillStyle = col; for (const [x, y, r] of list) { oval(c, x, y, r, r); c.fill(); } c.fillStyle = 'rgba(255,255,255,.16)'; for (const [x, y, r] of list) { oval(c, x - r * 0.3, y - r * 0.35, r * 0.32, r * 0.24); c.fill(); } }
const CURLS = [-1, 1].flatMap(s => [[s * 0.98, -0.42, 0.22], [s * 1.12, -0.12, 0.22], [s * 1.08, 0.2, 0.21], [s * 0.96, 0.46, 0.18]]), TOP = [[-0.75, -0.75, 0.27], [-0.4, -0.98, 0.3], [0, -1.08, 0.32], [0.4, -0.98, 0.3], [0.75, -0.75, 0.27]];
const BEARD = [-1, 1].flatMap(s => [[s * 0.84, 0.5, 0.2], [s * 0.7, 0.82, 0.26], [s * 0.42, 1.08, 0.3]]).concat([[0, 1.2, 0.33]]);

function orbit(c, L, F, t, side) { // what goes round his head, the far half behind it
  if (F.stars < 0.05) return;
  for (let i = 0; i < 6; i++) {
    const a = t * 2.2 + i / 6 * TAU, d = Math.sin(a), z = 0.8 + d * 0.25, x = Math.cos(a) * 1.42, y = -0.9 + d * 0.34; if ((d > 0 ? 1 : -1) !== side) continue; c.globalAlpha = F.stars;
    if (i % 2) note(c, x, y, 0.5 * z, L.chest === 'note' ? '#0047FF' : '#ffffff'); else { star(c, x, y, 0.27 * z, a); c.fillStyle = '#ffe14d'; c.fill(); ink(c, 0.065); }
  }
  c.globalAlpha = 1;
}

function portrait(who, woozy, canvas, t = 0) {
  const m = who === 'markus' ? 1 : 0, L = LOOK[who], c = canvas.getContext('2d'), n = canvas.width, w = clamp(woozy), F = mood(PF[m], m, w, t), skin = skinOf(L, F), [hw, hh] = L.head;
  const hic = w > 0.45 ? (t + m * 2.3) % (5.2 - w * 1.4) : 9, hop = hic < 0.34 ? Math.sin(hic / 0.34 * Math.PI) : 0; if (hop > 0) { F.wide = 0.5; F.open = 0.55; F.pout = 0.7; F.tongue = 0; F.puff = 1; F.browL = F.browR = 1.4; F.lidL = F.lidR = 0; F.wob = 0; }
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, n, n); c.lineCap = c.lineJoin = 'round';
  c.fillStyle = L.back[0]; c.fillRect(0, 0, n, n); c.save(); c.translate(n / 2, n * 0.56); c.rotate(t * (0.12 + w * 0.5)); c.fillStyle = mixHex(L.back[1], GREEN, F.green * 0.6); // rays, and they bend when he does
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, b = a + TAU / 18, tw = F.stars * 0.9 + F.spiral * 0.5; c.beginPath(); c.moveTo(0, 0); for (let r = 1; r < 5; r++) c.lineTo(Math.cos(a + tw * r * 0.3) * n * 0.22 * r, Math.sin(a + tw * r * 0.3) * n * 0.22 * r); for (let r = 4; r > 0; r--) c.lineTo(Math.cos(b + tw * r * 0.3) * n * 0.22 * r, Math.sin(b + tw * r * 0.3) * n * 0.22 * r); c.fill(); }
  c.restore();
  const k = n * 0.3, sway = Math.sin(t * (1.1 + w) + m * 2) * (0.03 + w * 0.13), laugh = w > 0.24 && w < 0.52 ? Math.abs(Math.sin(t * 9)) * 0.045 : 0;
  c.translate(n * (0.5 + sway * 0.22), n * (0.605 - hop * 0.05 - laugh * 0.4)); c.scale(k, k);
  orbit(c, L, F, t, -1);
  // shoulders
  c.save(); c.rotate(-sway * 0.3); c.beginPath(); c.moveTo(-1.75, 2.2); c.bezierCurveTo(-1.6, 1.0, -0.8, 0.98, 0, 0.98); c.bezierCurveTo(0.8, 0.98, 1.6, 1.0, 1.75, 2.2); c.closePath(); c.fillStyle = L.sweater; c.fill(); ink(c, 0.09);
  if (L.chest === 'note') note(c, 0.0, 1.62, 0.5, '#fff'); else { flake(c, -0.95, 1.42, 0.2, 0.05); flake(c, 0.95, 1.42, 0.2, 0.05); }
  c.restore();
  c.save(); c.rotate(sway); const hx = v => c.scale(hw, hh);
  if (L.hair === 'long') { c.beginPath(); c.moveTo(-1.0, -0.5); c.bezierCurveTo(-1.5, 0.3, -1.3, 1.0, -1.15, 1.45); c.quadraticCurveTo(-0.8, 1.3, -0.6, 1.0); c.lineTo(0.6, 1.0); c.quadraticCurveTo(0.8, 1.3, 1.15, 1.45); c.bezierCurveTo(1.3, 1.0, 1.5, 0.3, 1.0, -0.5); c.closePath(); c.fillStyle = L.hairColor; c.fill(); ink(c, 0.08); }
  if (L.hair === 'bun') { const y = L.hat === 'none' ? -1.28 : 0.34, x = L.hat === 'none' ? 0 : 1.12; oval(c, x, y, 0.36, 0.33); c.fillStyle = L.hairColor; c.fill(); ink(c, 0.08); c.beginPath(); c.arc(x, y, 0.18, 0.4, 4); ink(c, 0.045); }
  if (L.hair === 'curly') curls(c, L.hat === 'none' ? CURLS.concat(TOP) : CURLS, L.hairColor);
  // what is round the neck
  c.save(); c.rotate(-sway * 0.7);
  if (L.wears === 'scarf') { c.beginPath(); c.roundRect(-0.78, 0.84, 1.56, 0.36, 0.17); c.fillStyle = L.scarf[0]; c.fill(); c.save(); c.clip(); c.fillStyle = L.scarf[1]; for (let i = -3; i < 4; i++) { c.beginPath(); c.moveTo(i * 0.34 - 0.03, 0.8); c.lineTo(i * 0.34 + 0.13, 0.8); c.lineTo(i * 0.34 + 0.05, 1.25); c.lineTo(i * 0.34 - 0.11, 1.25); c.fill(); } c.restore(); c.beginPath(); c.roundRect(-0.78, 0.84, 1.56, 0.36, 0.17); ink(c, 0.075); }
  else { for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, 1.12); c.lineTo(s * 0.5, 0.84); c.lineTo(s * 0.62, 1.2); c.lineTo(s * 0.26, 1.42); c.closePath(); c.fillStyle = '#fff'; c.fill(); ink(c, 0.07); } c.save(); c.translate(0.04, 1.2); c.rotate(0.16); c.beginPath(); c.moveTo(-0.1, 0.12); c.lineTo(-0.24, 0.9); c.lineTo(0.24, 0.9); c.lineTo(0.1, 0.12); c.closePath(); c.fillStyle = L.scarf[0]; c.fill(); ink(c, 0.07); c.beginPath(); c.moveTo(-0.17, -0.12); c.lineTo(0.17, -0.12); c.lineTo(0.1, 0.16); c.lineTo(-0.1, 0.16); c.closePath(); c.fill(); ink(c, 0.07); c.restore(); }
  c.restore();
  hx(); if (L.beard === 'big') curls(c, BEARD, L.beardColor);
  for (const s of [-1, 1]) { oval(c, s * 1.0, 0.04, 0.17, 0.24); c.fillStyle = skin; c.fill(); ink(c, 0.07); c.beginPath(); c.arc(s * 1.02, 0.04, 0.09, 0, TAU); ink(c, 0.03, mixHex(L.skin, '#a8304a', 0.5)); }
  // the head: a jaw with some width to it, and cheeks that fill
  const P = F.puff * 0.09, head = () => { c.beginPath(); c.moveTo(0, -1); c.bezierCurveTo(0.6, -1, 1, -0.6, 1, -0.05); c.bezierCurveTo(1 + P, 0.45 + P, 0.72 + P, 0.98, 0, 0.98); c.bezierCurveTo(-0.72 - P, 0.98, -1 - P, 0.45 + P, -1, -0.05); c.bezierCurveTo(-1, -0.6, -0.6, -1, 0, -1); c.closePath(); };
  head(); c.fillStyle = skin; c.fill(); c.save(); c.clip();
  c.beginPath(); c.moveTo(0.55, -1.1); c.quadraticCurveTo(1.05, 0.5, 0.0, 1.05); c.lineTo(1.3, 1.1); c.lineTo(1.3, -1.1); c.closePath(); c.fillStyle = `rgba(150,50,120,${0.16 + F.green * 0.04})`; c.fill();
  features(c, L, F, t, m, skin); c.restore(); head(); ink(c, 0.08); tongue(c, F, t, m);
  // nose
  const r = 0.17 * L.nose * (1 + F.red * 0.14), nc = mixHex(mixHex(L.skin, '#ff7a66', 0.45), '#ff1f3f', F.red * 0.9); oval(c, 0, 0.19, r * 1.12, r); c.fillStyle = nc; c.fill(); ink(c, 0.06); oval(c, -r * 0.35, 0.19 - r * 0.38, r * 0.34, r * 0.24, -0.4); c.fillStyle = 'rgba(255,255,255,.85)'; c.fill();
  if (L.glasses) { for (const s of [-1, 1]) { oval(c, s * 0.36, -0.13, 0.37, 0.39); c.fillStyle = 'rgba(190,225,255,.08)'; c.fill(); ink(c, 0.095, L.glassesColor); c.beginPath(); c.moveTo(s * 0.73, -0.16); c.lineTo(s * 1.0, -0.12); ink(c, 0.085, L.glassesColor); c.beginPath(); c.moveTo(s * 0.36 - 0.2, -0.28); c.lineTo(s * 0.36 - 0.08, -0.42); ink(c, 0.05, '#fff'); } c.beginPath(); c.moveTo(-0.05, -0.18); c.quadraticCurveTo(0, -0.24, 0.05, -0.18); ink(c, 0.09, L.glassesColor); }
  // hair in front of the ears, and on top if there is no hat
  if (L.hair !== 'none' && L.hair !== 'curly') { c.fillStyle = L.hairColor; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 1.03, -0.7); c.lineTo(s * 1.05, -0.08); c.lineTo(s * 0.93, 0.02); c.lineTo(s * 0.87, -0.2); c.lineTo(s * 0.76, -0.62); c.closePath(); c.fill(); ink(c, 0.055); }
    if (L.hat === 'none') { c.beginPath(); c.moveTo(-1.05, -0.4); c.bezierCurveTo(-1.2, -1.45, 1.2, -1.5, 1.05, -0.4); c.quadraticCurveTo(0.8, -0.8, 0.45, -0.78); c.quadraticCurveTo(0.1, -0.62, -0.3, -0.82); c.quadraticCurveTo(-0.8, -0.85, -1.05, -0.4); c.closePath(); c.fill(); ink(c, 0.075); } }
  hatOn(c, L, w, t, m);
  if (L.phones) { c.beginPath(); c.arc(0, -0.14, 1.2, Math.PI * 1.06, Math.PI * 1.94); ink(c, 0.23); c.beginPath(); c.arc(0, -0.14, 1.2, Math.PI * 1.06, Math.PI * 1.94); ink(c, 0.12, '#fff'); for (const s of [-1, 1]) { c.beginPath(); c.roundRect(s * 1.16 - 0.17, -0.36, 0.34, 0.74, 0.16); c.fillStyle = '#fff'; c.fill(); ink(c, 0.075); c.beginPath(); c.roundRect(s * 1.28 - 0.1, -0.22, 0.2, 0.46, 0.1); c.fillStyle = '#0047FF'; c.fill(); ink(c, 0.05); } }
  c.restore();
  orbit(c, L, F, t, 1);
  if (hop > 0) { c.save(); c.translate(-0.98, -0.98); c.rotate(-0.3); c.scale(0.8 + hop * 0.3, 0.8 + hop * 0.3); word(c, 'HIC!', 0, 0, 0.92, 0.46); c.restore(); }
}

// ── GEOMETRY ─────────────────────────────────────────────────────────────────
// One merged mesh each, posed by bones in the shader, its ink line folded in as an
// inside-out copy. aM is type, gloss, ink, extra. The types are listed in the shader.
const V3 = THREE.Vector3, NB = 18;
const B = { hips: 0, chest: 1, head: 2, hat: 3, aLU: 4, aLL: 5, aRU: 6, aRL: 7, lLU: 8, lLL: 9, lRU: 10, lRL: 11, handL: 12, handR: 13, footL: 14, footR: 15, tongue: 16, glass: 17 };
const T = { plain: 0, knit: 1, fur: 2, candy: 3, flat: 4, head: 5, torso: 6, skin: 7, nose: 8, sleeve: 9, glass: 10, lens: 11 };
let fine = 1; const few = (n, least = 5) => Math.max(least, Math.round(n * fine));   // rounder where there is power for it
class Kit {
  constructor() { this.p = []; this.n = []; this.c = []; this.b = []; this.m = []; this.i = []; }
  add(geo, { color = '#fff', at = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], bone = 0, bone2 = bone, w = null, type = 0, gloss = 0, hull = 1, extra = 0 }) {
    geo = geo.clone().applyMatrix4(new THREE.Matrix4().compose(new V3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new V3(...scale)));
    const P = geo.attributes.position, N = geo.attributes.normal, Q = geo.attributes.uv, c = new THREE.Color(color), idx = geo.index ? geo.index.array : Array.from({ length: P.count }, (_, i) => i);
    for (let h = 0; h < (hull ? 2 : 1); h++) {
      const off = this.p.length / 3;
      for (let i = 0; i < P.count; i++) {
        const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
        this.p.push(x, y, z); this.n.push(N.getX(i), N.getY(i), N.getZ(i)); this.c.push(c.r, c.g, c.b);
        this.b.push(bone, bone2, w ? w(x, y, z) : 0); this.m.push(type, gloss, h ? hull : 0, typeof extra === 'function' ? extra(Q.getX(i), Q.getY(i)) : extra);
      }
      for (let i = 0; i < idx.length; i += 3) h ? this.i.push(off + idx[i], off + idx[i + 2], off + idx[i + 1]) : this.i.push(off + idx[i], off + idx[i + 1], off + idx[i + 2]);
    }
    geo.dispose(); return this;
  }
  ball(r, o = {}) { return this.add(new THREE.SphereGeometry(1, few((o.seg || [14])[0]), few((o.seg || [0, 10])[1])), { ...o, scale: Array.isArray(r) ? r : [r, r, r] }); }
  build() {
    const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('aC', f(this.c, 3)); g.setAttribute('aB', f(this.b, 3)); g.setAttribute('aM', f(this.m, 4)); g.setIndex(this.i); return g;
  }
}
const cyl = (a, b, h, s = 16, hs = 1, open = false) => new THREE.CylinderGeometry(a, b, h, s > 6 ? few(s, 6) : s, few(hs, Math.min(hs, 6)), open), ring = (r, t, a = 10, b = 24, arc = TAU) => new THREE.TorusGeometry(r, t, few(a), few(b, 9), arc);
function soap(hx, hy, hz, e = 0.5, seg = 26, ey = 0.42) { // a box with every edge rolled over
  const g = new THREE.SphereGeometry(1, few(seg, 8), few(16)), P = g.attributes.position, N = g.attributes.normal, s = (v, p) => Math.sign(v) * Math.pow(Math.abs(v), p);
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); P.setXYZ(i, s(x, e) * hx, s(y, ey) * hy, s(z, e) * hz); N.setXYZ(i, s(x, 2 - e) / hx, s(y, 2 - ey) / hy, s(z, 2 - e) / hz); }
  g.normalizeNormals(); return g;
}
function sweep(pts, rad, along = 24, round = 10, closed = false) { along = few(along, 10); round = few(round, 6); // a tube whose thickness is rad(0..1)
  const cv = new THREE.CatmullRomCurve3(pts.map(p => new V3(...p)), closed), g = new THREE.TubeGeometry(cv, along, 1, round, closed), P = g.attributes.position, c = new V3(), q = new V3();
  for (let i = 0; i <= along; i++) { cv.getPointAt(i / along, c); const r = rad(i / along); for (let j = 0; j <= round; j++) { const k = i * (round + 1) + j; q.fromBufferAttribute(P, k).sub(c).multiplyScalar(r).add(c); P.setXYZ(k, q.x, q.y, q.z); } }
  return g;
}
const noteShape = () => NOTE.map(p => new THREE.Shape(p.map(q => new THREE.Vector2((q[0] - 189.3) / 536.691, -(q[1] - 268.3) / 536.691))));

const ARM = 0.235, LEG = 0.225, R = 0.41, HEAD_Y = 0.37, NECK = 0.55;   // half an arm, half a leg, the head, and where it sits
const FOAM = [[-0.4, 0.45, 0.1], [-0.25, 0.38, 0.145], [0.25, 0.38, 0.145], [0.4, 0.45, 0.1], [-0.09, 0.36, 0.15], [0.09, 0.36, 0.15]];   // a moustache of it
const GLASSES = ['glogi', 'beer', 'bubbly', 'shot', 'cocktail', 'beer'];
function glassGeo(k) {
  const o = (kind, x) => ({ bone: B.glass, type: T.glass, extra: kind, ...x }), white = '#ffffff';
  // glögi: an enamel mug, dark red, an almond's worth of raisins and an orange slice
  k.add(cyl(0.135, 0.12, 0.25, 18), o(0, { color: '#e2283f', at: [0, 0.03, 0], gloss: 1 })); k.add(ring(0.133, 0.02, 8, 20), o(0, { color: white, at: [0, 0.155, 0], rot: [Math.PI / 2, 0, 0], hull: 0.6 })); k.add(cyl(0.12, 0.12, 0.02, 18), o(0, { color: '#7d0f35', at: [0, 0.152, 0], hull: 0 }));
  k.add(ring(0.07, 0.024, 8, 14), o(0, { color: '#e2283f', at: [0.15, 0.03, 0] })); k.add(cyl(0.085, 0.085, 0.025, 16), o(0, { color: '#ffa02e', at: [-0.05, 0.2, 0], rot: [Math.PI / 2, 0, 0.3] })); k.add(cyl(0.062, 0.062, 0.03, 16), o(0, { color: '#ffd98c', at: [-0.05, 0.2, 0], rot: [Math.PI / 2, 0, 0.3], hull: 0 }));
  for (const a of [0, 1, 2, 3, 4]) k.ball([0.018, 0.03, 0.01], o(0, { color: white, at: [Math.sin(a * TAU / 5) * 0.13, 0.03, Math.cos(a * TAU / 5) * 0.13], hull: 0, rot: [0, a * TAU / 5, 0] }));
  // beer: a pint pot with a head on it
  k.add(cyl(0.14, 0.13, 0.3, 14), o(1, { color: '#ffb21c', at: [0, 0.03, 0], gloss: 1 })); k.add(ring(0.085, 0.028, 8, 14), o(1, { color: '#ffe9b0', at: [0.17, 0.02, 0] })); k.add(cyl(0.142, 0.142, 0.05, 14), o(1, { color: '#fff3cf', at: [0, -0.13, 0] }));
  for (const [x, y, z, r] of [[0, 0.2, 0, 0.12], [0.09, 0.19, 0.03, 0.075], [-0.09, 0.2, 0.02, 0.08], [0.02, 0.19, -0.1, 0.075], [-0.03, 0.2, 0.1, 0.07], [0.05, 0.28, 0.0, 0.07], [-0.11, 0.12, -0.05, 0.045]]) k.ball(r, o(1, { color: white, at: [x, y, z], seg: [10, 8] }));
  // bubbly: a coupe
  k.add(new THREE.SphereGeometry(0.16, 18, 8, 0, TAU, Math.PI * 0.5, Math.PI * 0.5), o(2, { color: '#ffe48a', at: [0, 0.2, 0], scale: [1, 0.85, 1], gloss: 1 })); k.add(ring(0.16, 0.014, 8, 22), o(2, { color: white, at: [0, 0.2, 0], rot: [Math.PI / 2, 0, 0] })); k.add(cyl(0.15, 0.15, 0.012, 20), o(2, { color: '#fff3bd', at: [0, 0.195, 0], hull: 0 }));
  k.add(cyl(0.018, 0.018, 0.2, 8), o(2, { color: white, at: [0, -0.03, 0] })); k.add(cyl(0.03, 0.1, 0.025, 16), o(2, { color: white, at: [0, -0.13, 0] })); for (const [x, y] of [[0.05, 0.25], [-0.04, 0.29], [0.0, 0.34]]) k.ball(0.025, o(2, { color: '#fff3bd', at: [x, y, 0], seg: [8, 6] }));
  // a shot, blue
  k.add(cyl(0.095, 0.07, 0.17, 14), o(3, { color: '#3f7dff', at: [0, 0.03, 0], gloss: 1 })); k.add(cyl(0.074, 0.074, 0.05, 14), o(3, { color: white, at: [0, -0.06, 0] })); k.add(ring(0.095, 0.014, 8, 18), o(3, { color: white, at: [0, 0.115, 0], rot: [Math.PI / 2, 0, 0] })); k.add(cyl(0.085, 0.085, 0.01, 14), o(3, { color: '#a9ccff', at: [0, 0.112, 0], hull: 0 }));
  // a cocktail with everything
  k.add(cyl(0.2, 0.015, 0.2, 20), o(4, { color: '#ff5fa8', at: [0, 0.14, 0], gloss: 1 })); k.add(ring(0.2, 0.014, 8, 24), o(4, { color: white, at: [0, 0.24, 0], rot: [Math.PI / 2, 0, 0] })); k.add(cyl(0.19, 0.19, 0.01, 20), o(4, { color: '#ffa8cf', at: [0, 0.238, 0], hull: 0 })); k.add(cyl(0.018, 0.018, 0.2, 8), o(4, { color: white, at: [0, -0.04, 0] })); k.add(cyl(0.03, 0.1, 0.025, 16), o(4, { color: white, at: [0, -0.14, 0] }));
  k.add(cyl(0.01, 0.16, 0.08, 8), o(4, { color: '#0047FF', at: [0.1, 0.38, 0.02], rot: [0, 0, -0.45] })); k.add(cyl(0.01, 0.01, 0.24, 6), o(4, { color: white, at: [0.06, 0.29, 0.02], rot: [0, 0, -0.45] })); k.ball(0.05, o(4, { color: '#e2283f', at: [-0.17, 0.27, 0], gloss: 1, seg: [10, 8] }));
}

function friendGeo(L, m) {
  const k = new Kit(), [hw, hh] = L.head, H = { bone: B.head }, X = R * hw, Y = R * hh, Z = R * 0.95, skin = { bone: B.head, type: T.skin };
  // hips, legs, boots
  k.ball([0.29, 0.21, 0.27], { color: L.trousers, at: [0, 0.02, 0], bone: B.hips, seg: [18, 12] });
  const limb = (u, l, len, r0, r1, col, type) => k.add(cyl(r0, r1, len * 2, 12, 10, true).translate(0, -len, 0), { color: col, type, bone: u, bone2: l, w: (x, y) => sm(-len + 0.08, -len - 0.08, y) });
  limb(B.lLU, B.lLL, LEG, 0.14, 0.1, L.trousers, 0); limb(B.lRU, B.lRL, LEG, 0.14, 0.1, L.trousers, 0);
  for (const b of [B.footL, B.footR]) { k.add(soap(0.125, 0.1, 0.2, 0.75, 16, 0.7), { color: L.boots, at: [0, -0.01, -0.07], bone: b, gloss: 0.7 }); k.add(soap(0.135, 0.035, 0.21, 0.7, 16, 0.6), { color: '#ffffff', at: [0, -0.1, -0.07], bone: b }); for (let i = 0; i < 7; i++) k.ball(0.06, { color: '#ffffff', type: T.fur, at: [Math.sin(i / 7 * TAU) * 0.1, 0.1, Math.cos(i / 7 * TAU) * 0.1], bone: b, seg: [8, 6] }); }
  // the sweater
  k.add(soap(0.35, 0.32, 0.27, 0.66, 28, 0.6), { color: L.sweater, at: [0, 0.27, 0], bone: B.chest, type: T.torso }); k.add(ring(0.27, 0.05, 8, 26), { color: L.trim, at: [0, 0.0, 0], rot: [Math.PI / 2, 0, 0], scale: [1.16, 0.94, 1], bone: B.chest, type: T.knit, extra: x => x * 36 });
  limb(B.aLU, B.aLL, ARM, 0.115, 0.1, L.sweater, T.sleeve); limb(B.aRU, B.aRL, ARM, 0.115, 0.1, L.sweater, T.sleeve);
  for (const b of [B.aLU, B.aRU]) k.ball(0.125, { color: L.sweater, bone: b, at: [0, -0.01, 0] });
  for (const [b, s] of [[B.handL, 1], [B.handR, -1]]) { k.add(ring(0.085, 0.036, 8, 16), { color: m ? '#ffffff' : L.trim, at: [0, -0.07, 0.02], rot: [Math.PI / 2, 0, 0], bone: b, type: T.fur }); k.ball([0.11, 0.115, 0.105], { color: L.gloves, bone: b }); k.ball([0.05, 0.07, 0.05], { color: L.gloves, bone: b, at: [s * 0.095, 0.045, -0.035], rot: [0, 0, -s * 0.6], seg: [10, 8] }); }
  // round the neck
  if (L.wears === 'scarf') k.add(ring(0.2, 0.085, 10, 28), { color: L.scarf[1], at: [0, 0.57, 0], rot: [Math.PI / 2, 0.06, 0], scale: [1.08, 1, 0.9], bone: B.chest, type: T.candy, extra: x => x * 9 });
  else { k.add(ring(0.19, 0.05, 8, 20), { color: '#ffffff', at: [0, 0.57, 0], rot: [Math.PI / 2, 0, 0], bone: B.chest }); for (const s of [-1, 1]) k.add(soap(0.11, 0.075, 0.03, 0.8, 12, 0.8), { color: '#ffffff', at: [s * 0.12, 0.53, -0.235], rot: [0.35, -s * 0.35, s * 0.6], bone: B.chest }); k.add(soap(0.06, 0.055, 0.045, 0.7, 12, 0.7), { color: L.scarf[0], at: [0.01, 0.5, -0.28], bone: B.chest }); k.add(cyl(0.045, 0.1, 0.3, 4, 1).rotateY(Math.PI / 4), { color: L.scarf[0], at: [0.03, 0.33, -0.305], rot: [0.04, 0, 0.1], scale: [1, 1, 0.3], bone: B.chest }); }
  // the head
  const g = soap(X, Y, Z, 0.92, 30, 0.92), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i) / Y, f = 1 + 0.07 * sm(0.1, -0.7, y); P.setX(i, P.getX(i) * f); P.setZ(i, P.getZ(i) * f); }
  k.add(g, { color: L.skin, at: [0, HEAD_Y, 0], bone: B.head, type: T.head });
  k.ball([0.077 * L.nose, 0.069 * L.nose, 0.075 * L.nose], { at: [0, HEAD_Y - 0.19 * Y, -Z * 1.04], bone: B.head, type: T.nose, gloss: 1 });
  for (const s of [-1, 1]) k.ball([0.055, 0.095, 0.07], { ...skin, at: [s * X * 1.02, HEAD_Y - 0.02, 0.01], color: L.skin });
  // hair, beard, glasses: every option in LOOK is one of these lines
  const hair = { color: L.hairColor, bone: B.head }, bare = L.hat === 'none', all = (list, o) => { for (const [x, y, z, r] of list) k.ball(r, { ...o, at: [x, y, z], seg: [10, 8] }); };
  if (L.hair !== 'none') {
    const s = new THREE.SphereGeometry(1, 30, 14, 0, TAU, 0, 1.6), q = s.attributes.position; for (let i = 0; i < q.count; i++) { const y = q.getY(i), a = Math.atan2(q.getX(i), q.getZ(i)); if (y < 0.05) q.setY(i, y + 0.07 * Math.sin(a * 11)); }
    k.add(s.rotateX(0.78), { ...hair, scale: [X * 1.07, Y * 1.07, Z * 1.09], at: [0, HEAD_Y + 0.012, 0.012] });
    for (const d of [-1, 1]) k.ball([0.035, 0.12, 0.07], { ...hair, at: [d * X, HEAD_Y + 0.1, -0.05] });
    if (bare && L.hair !== 'curly') all([[-0.2, 0.33, -0.27, 0.1], [-0.05, 0.38, -0.27, 0.12], [0.12, 0.36, -0.27, 0.11], [0.24, 0.29, -0.22, 0.09]].map(([x, y, z, r]) => [x, y + HEAD_Y, z, r]), hair);
  }
  if (L.hair === 'long') for (const d of [-1, 1]) k.add(sweep([[d * X * 0.92, HEAD_Y + 0.12, 0.1], [d * X * 1.16, HEAD_Y - 0.12, 0.08], [d * X * 1.12, HEAD_Y - 0.42, 0.06], [d * X * 0.92, HEAD_Y - 0.6, -0.02]], u => 0.13 * Math.sin(Math.PI * (0.2 + u * 0.78)) + 0.015, 14, 10), hair);
  if (L.hair === 'long') k.add(soap(X * 0.9, 0.26, 0.12, 0.8, 18, 0.8), { ...hair, at: [0, HEAD_Y - 0.24, 0.27] });
  if (L.hair === 'curly') all([-1, 1].flatMap(d => [[d * X, 0.17, -0.12, 0.09], [d * X * 1.08, 0.06, 0, 0.1], [d * X * 1.06, -0.08, 0.08, 0.1], [d * X * 0.95, -0.2, 0.13, 0.09], [d * 0.24, -0.16, 0.32, 0.11], [d * 0.3, 0.05, 0.3, 0.12], [d * 0.12, -0.05, 0.4, 0.12]]).concat([[0, -0.24, 0.33, 0.11]], bare ? [[0, 0.42, -0.1, 0.15], [-0.2, 0.36, -0.12, 0.13], [0.2, 0.36, -0.12, 0.13], [0, 0.4, 0.15, 0.17], [-0.24, 0.3, 0.12, 0.15], [0.24, 0.3, 0.12, 0.15], [0.1, 0.31, -0.28, 0.1], [-0.1, 0.32, -0.28, 0.1]] : []).map(([x, y, z, r]) => [x, y + HEAD_Y, z, r]), hair);
  if (L.hair === 'bun') { const y = bare ? HEAD_Y + 0.45 : HEAD_Y - 0.02, z = bare ? 0.1 : Z + 0.12; k.ball(0.16, { ...hair, at: [0, y, z] }); k.add(ring(0.1, 0.03, 8, 16), { color: L.scarf[1], bone: B.head, at: [0, y - (bare ? 0.12 : 0), z - (bare ? 0 : 0.11)], rot: [bare ? Math.PI / 2 : 0, 0, 0] }); }
  if (L.beard === 'big') all([-1, 1].flatMap(d => [[d * X * 0.94, -0.13, -0.06, 0.075], [d * X * 0.86, -0.24, -0.1, 0.1], [d * 0.24, -0.35, -0.17, 0.12], [d * 0.13, -0.46, -0.22, 0.115], [d * 0.17, -0.36, -0.02, 0.12]]).concat([[0, -0.41, -0.24, 0.13], [0, -0.56, -0.24, 0.1]]).map(([x, y, z, r]) => [x, y + HEAD_Y, z, r]), { ...hair, color: L.beardColor });
  if (L.glasses) { for (const d of [-1, 1]) { k.add(ring(0.142, 0.017, 8, 24), { color: L.glassesColor, bone: B.head, at: [d * 0.147, HEAD_Y + 0.055, -Z * 1.02], rot: [0.06, d * 0.2, 0], scale: [1, 1.04, 1], hull: 0.5 }); k.add(cyl(0.012, 0.012, 0.36, 6), { color: L.glassesColor, bone: B.head, at: [d * (X * 0.86 + 0.02), HEAD_Y + 0.07, -0.2], rot: [Math.PI / 2, 0, d * -0.28], hull: 0.5 }); } k.ball([0.03, 0.014, 0.014], { color: L.glassesColor, bone: B.head, at: [0, HEAD_Y + 0.07, -Z * 1.09], hull: 0.5 }); }
  // hats, tipped back so the eyebrows have somewhere to go
  const hat = { bone: B.head }, by = HEAD_Y + Y * 0.67, tip = 0.36;
  if (L.hat === 'bobble') {
    k.add(new THREE.SphereGeometry(1, 28, 12, 0, TAU, 0, 1.62), { ...hat, color: L.hatColor, type: T.knit, extra: x => x * 22, scale: [X * 0.99, 0.29, Z * 1.02], at: [0, by - 0.02, 0.045], rot: [tip, 0, 0] });
    k.add(ring(1, 0.18, 10, 30), { ...hat, color: L.hatTrim, type: T.knit, extra: x => x * 40, scale: [X * 0.93, Z * 0.96, 0.36], at: [0, by - 0.02, 0.035], rot: [Math.PI / 2 + tip, 0, 0] });
    k.ball(0.115, { color: L.hatTrim, type: T.fur, bone: B.hat }); for (let i = 0; i < 12; i++) { const y = 1 - (i + 0.5) / 6, r = Math.sqrt(1 - y * y), a = i * 2.4; k.ball(0.052, { color: L.hatTrim, type: T.fur, bone: B.hat, at: [Math.cos(a) * r * 0.09, y * 0.09, Math.sin(a) * r * 0.09], seg: [8, 6] }); }
  } else if (L.hat === 'santa') {
    k.add(sweep([[0, 0, 0.0], [0.0, 0.16, 0.03], [0.05, 0.33, 0.07], [0.2, 0.41, 0.11], [0.36, 0.33, 0.13], [0.44, 0.17, 0.13]], u => mix(X * 0.96, 0.045, Math.pow(u, 0.8)), 20, 18), { ...hat, color: L.hatColor, at: [0, by - 0.05, 0.035], rot: [tip, 0, 0], bone2: B.hat, w: (x, y) => 0 });
    for (let i = 0; i < 17; i++) { const a = i / 17 * TAU, z = Math.cos(a) * Z * 0.95; k.ball([0.085, 0.082, 0.085], { ...hat, color: L.hatTrim, type: T.fur, at: [Math.sin(a) * X * 0.95, by - 0.03 - z * Math.sin(tip) * 1, z + 0.03], seg: [9, 7] }); }
    k.ball(0.095, { color: L.hatTrim, type: T.fur, bone: B.hat }); for (let i = 0; i < 9; i++) { const y = 1 - (i + 0.5) / 4.5, r = Math.sqrt(1 - y * y), a = i * 2.4; k.ball(0.045, { color: L.hatTrim, type: T.fur, bone: B.hat, at: [Math.cos(a) * r * 0.075, y * 0.075, Math.sin(a) * r * 0.075], seg: [8, 6] }); }
  }
  if (L.phones) { // the band goes over the hat, with a turn of blue on it
    k.add(ring(R * 1.27, 0.034, 8, 30, Math.PI), { ...hat, color: '#ffffff', scale: [hw * 0.94, bare ? 0.92 : 1.13, 1.5], at: [0, HEAD_Y + 0.01, 0.03], gloss: 1 }); k.add(ring(R * 1.27, 0.036, 8, 14, Math.PI * 0.34), { ...hat, color: '#0047FF', scale: [hw * 0.95, bare ? 0.93 : 1.14, 1.56], at: [0, HEAD_Y + 0.012, 0.03], rot: [0, 0, 0], hull: 0 });
    for (const s of [-1, 1]) { const p = [s * X * 1.12, HEAD_Y - 0.02, 0.02]; k.add(ring(0.095, 0.05, 10, 20), { ...hat, color: '#26306b', at: p, rot: [0, Math.PI / 2, 0] }); k.add(cyl(0.135, 0.15, 0.09, 20), { ...hat, color: '#ffffff', at: [p[0] + s * 0.055, p[1], p[2]], rot: [0, 0, -s * Math.PI / 2], gloss: 1 }); k.add(cyl(0.085, 0.1, 0.04, 20), { ...hat, color: '#0047FF', at: [p[0] + s * 0.11, p[1], p[2]], rot: [0, 0, -s * Math.PI / 2] }); }
  }
  k.add(soap(0.056, 0.095, 0.026, 0.8, 14, 0.75), { color: '#ff6f86', at: [0, -0.075, 0], bone: B.tongue, gloss: 0.6 }); k.add(soap(0.006, 0.055, 0.02, 0.8, 8, 0.8), { color: '#c93a5c', at: [0, -0.06, -0.012], bone: B.tongue, type: T.flat, hull: 0 });
  glassGeo(k);
  // the candy cane he conducts with: kind 9 in the same hand
  k.add(sweep([[0, -0.12, 0], [0, 0.2, 0], [0, 0.42, 0], [0.03, 0.52, 0], [0.11, 0.53, 0], [0.15, 0.45, 0]], () => 0.032, 26, 8), { bone: B.glass, type: T.glass + 0.4, extra: x => 9 + x * 0.9, color: '#e2283f' });
  return k.build();
}

const SOAP_TOP = 0.36, GIFT = { y: 0.62, z: -0.42, hx: 0.6, hy: 0.26, hz: 0.31 };
function sledgeGeo() {
  const k = new Kit(), b = { bone: 0 };
  k.add(soap(0.52, 0.13, 1.45, 0.42, 34), { ...b, color: '#ff9fce', at: [0, 0.23, 0.27], gloss: 1, hull: 1.3 }); k.add(soap(0.47, 0.03, 1.39, 0.42, 34), { ...b, color: '#ffc4e2', at: [0, 0.345, 0.27], hull: 0, gloss: 1 });
  // AriTunes' note pressed into the tail: a lip in the soap round it, the mark itself flat blue
  for (const [g, col, y, z, sc] of [[1, '#e8609f', 0.3755, 0.012, 0.5], [2, '#ffe3f2', 0.375, -0.012, 0.5], [0, '#0047FF', 0.377, 0, 0.5]]) k.add(new THREE.ShapeGeometry(noteShape()), { ...b, color: col, at: [g === 1 ? -0.012 : g === 2 ? 0.012 : 0, y, 1.36 + z], rot: [-Math.PI / 2, 0, 0], scale: [sc, sc, sc], type: T.flat, hull: 0 });
  // candy-cane runners that curl up in front into something to hold
  for (const s of [-1, 1]) { k.add(sweep([[s * 0.5, 0.05, 1.72], [s * 0.5, 0.045, 0.7], [s * 0.5, 0.045, -0.6], [s * 0.5, 0.08, -1.15], [s * 0.5, 0.3, -1.42], [s * 0.5, 0.62, -1.4], [s * 0.5, 0.78, -1.18], [s * 0.5, 0.7, -1.0]], () => 0.062, 60, 10), { ...b, color: '#e2283f', type: T.candy, extra: (x, y) => x * 15 + y }); for (const z of [-0.75, 0.3, 1.25]) k.add(cyl(0.045, 0.045, 0.16, 8), { ...b, color: '#ffffff', at: [s * 0.49, 0.13, z] }); k.ball(0.07, { ...b, color: '#ffffff', at: [s * 0.5, 0.05, 1.72] }); }
  // fairy lights along the side
  const L = ['#0047FF', '#ffc65a', '#e2283f', '#ffffff']; for (const s of [-1, 1]) for (let i = 0; i < 10; i++) k.ball([0.034, 0.045, 0.034], { ...b, color: L[(i + (s > 0 ? 1 : 0)) % 4], at: [s * 0.535, 0.27 - (i % 2) * 0.035, -0.95 + i * 0.27], type: T.lens, seg: [8, 6], hull: 0.7, extra: i });
  // the present they sit on
  const g = { bone: 1 }; k.add(soap(GIFT.hx, GIFT.hy, GIFT.hz, 0.2, 26, 0.22), { ...g, color: '#f4fbff', at: [0, GIFT.y, GIFT.z] });
  k.add(soap(0.1, GIFT.hy + 0.008, GIFT.hz + 0.012, 0.2, 20, 0.22), { ...g, color: '#e2283f', at: [-0.36, GIFT.y, GIFT.z], hull: 0 }); k.add(soap(0.1, GIFT.hy + 0.008, GIFT.hz + 0.012, 0.2, 20, 0.22), { ...g, color: '#e2283f', at: [0.36, GIFT.y, GIFT.z], hull: 0 });
  k.add(new THREE.ShapeGeometry(noteShape()), { ...g, color: '#0047FF', at: [0, GIFT.y, GIFT.z - GIFT.hz - 0.004], rot: [0, Math.PI, 0], scale: [0.3, 0.3, 0.3], type: T.flat, hull: 0 });
  return k.build();
}

// ── SHADERS ──────────────────────────────────────────────────────────────────
const TOON_V = `
attribute vec3 aC, aB; attribute vec4 aM; varying vec3 vC, vN, vW, vL; varying vec4 vM;
uniform mat4 uB[${NB}]; uniform float uGlass, uCane;
void main(){
  vec3 p = position; vC = aC; vM = aM; vL = p;
  if (aM.x > 9.9 && aM.x < 10.9) { bool cane = aM.x > 10.2; if (cane ? uCane < .5 : abs(aM.w - uGlass) > .1) p *= 0.; }
  mat4 m = uB[int(aB.x + .5)] * (1. - aB.z) + uB[int(aB.y + .5)] * aB.z;
  vec4 w = m * vec4(p, 1.); vec3 wn = normalize(mat3(m) * normal);
  if (aM.z > 0.) w.xyz += wn * aM.z * (.011 + .0016 * distance(cameraPosition, w.xyz));
  vN = wn; vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
}`;
// 0 plain  1 ribbed knit (extra: ribs)  2 fur  3 candy stripes (extra: turns)  4 flat  5 the head  6 the sweater  7 skin  8 nose  9 sleeve  10 in the hand (extra: which)  11 a little lamp
const TOON_F = `
varying vec3 vC, vN, vW, vL; varying vec4 vM;
uniform vec3 uInk, uRim, uSun, uSkin, uNose, uTrim; uniform vec4 uHead; uniform sampler2D uFace, uKnit; uniform float uT, uFlash;
void main(){
  if (vM.z > 0.) { gl_FragColor = vec4(mix(uInk, vec3(1.), uFlash), 1.); }
  else {
  vec3 n = normalize(vN), v = normalize(cameraPosition - vW), col = vC, shade = vec3(.52, .40, .68); float ty = vM.x, soft = 0.;
  if (ty > .5 && ty < 1.5) col *= mix(.66, 1., smoothstep(-.75, -.35, sin(vM.w * 6.2832)));
  else if (ty > 2.5 && ty < 3.5) { float w = fwidth(vM.w) * 1.5; col = mix(col, vec3(1.), smoothstep(-w, w, abs(fract(vM.w) - .5) - .25)); }
  else if (ty > 4.5 && ty < 5.5) { col = uSkin; vec2 q = vec2(-vL.x / uHead.x, (vL.y - uHead.z) / uHead.y); vec2 u = q / 2.12 + .5; vec4 f = textureGrad(uFace, u, dFdx(u), dFdy(u)); if (vL.z < 0. && max(abs(q.x), abs(q.y)) < 1.05) { col = f.rgb; soft = .5; } }
  else if (ty > 5.5 && ty < 6.5) { vec2 q = vec2(vL.x / .36, (vL.y - .27) / .33), d = vec2(.25, .5), u = vec2(vL.z < 0. ? .75 - q.x * .25 : .25 + q.x * .25, q.y * .5 + .5); col = textureGrad(uKnit, u, dFdx(q) * d, dFdy(q) * d).rgb; }
  else if (ty > 6.5 && ty < 7.5) col = uSkin;
  else if (ty > 7.5 && ty < 8.5) col = uNose;
  else if (ty > 8.5 && ty < 9.5) { float y = -vL.y; col = mix(col, uTrim, step(.27, y) * step(y, .30) + step(.33, y) * step(y, .36)); col *= mix(.84, 1., smoothstep(-.8, -.4, sin(atan(vL.x, vL.z) * 14.))); }
  else if (ty > 10.2 && ty < 10.9) { float s = (vM.w - 9.) / .9 * 9. + atan(vL.z, vL.x) / 6.2832; col = mix(col, vec3(1.), step(.5, fract(s))); }
  float d = dot(n, uSun) * .5 + .5, ndv = max(0., dot(n, v)), band = smoothstep(.40, .45, d) * .62 + smoothstep(.70, .76, d) * .38, rim = smoothstep(.56, .76, 1. - ndv) * smoothstep(-.35, .35, n.y + n.x * .5);
  if (ty > 1.5 && ty < 2.5) { col = mix(vec3(.38, .48, .85), vec3(.70, .84, 1.), smoothstep(.36, .43, d)); col = mix(col, vec3(1.), smoothstep(.58, .64, d)); col += uRim * rim * .2; }
  else if (ty > 10.9) { float on = .55 + .45 * step(.0, sin(uT * 5. + vM.w * 2.1)); col = col * (.5 + 1.1 * on) + .12 * on; }
  else if (ty < 3.5 || ty > 4.5) {
    col = mix(mix(col * shade, col, soft), col * 1.05, band); col += uRim * .34 * rim * (1. - soft);
    float s = dot(n, normalize(uSun + v)); col += vM.y * .55 * smoothstep(.955, .97, s);
  }
  gl_FragColor = vec4(mix(col, vec3(1.), uFlash), 1.);
  }
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const RIB_V = `
attribute vec3 aT; attribute vec3 aU; varying vec3 vU; varying float vS;
void main(){ vec3 v = cameraPosition - position, s = cross(aT, v); float l = length(s); s = l > .001 ? s / l : vec3(1., 0., 0.); if (s.y < 0.) s = -s;
  float w = aU.z < .5 ? mix(.085, .125, aU.y) : mix(.045, .13, aU.y) * (1. - smoothstep(.88, 1., aU.y) * .9); vU = aU; vS = normalize(aT + 1e-5).y; gl_Position = projectionMatrix * viewMatrix * vec4(position + s * aU.x * w, 1.); }`;
const RIB_F = `
varying vec3 vU; varying float vS; uniform vec3 uInk, uA0, uA1, uM0;
void main(){
  vec3 c; float e = .74;
  if (vU.z < .5) { if (vU.y > .94 && sin(vU.x * 15.) > .1) discard; c = mix(uA0, uA1, step(.5, fract(vU.y * 5.5 + .1))); } else c = uM0 * (1. + .35 * step(.72, fract(vU.y * 6. + vU.x * .25)));
  c *= mix(vec3(.55, .45, .75), vec3(1.05), smoothstep(-.4, -.25, vS + vU.x * .3)); c = mix(c, uInk, smoothstep(e, e + .06, abs(vU.x))); gl_FragColor = vec4(c, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const SPR_V = `
attribute vec4 iA, iB; varying vec2 vU; varying float vA;
void main(){ vec4 mv = viewMatrix * vec4(iA.xyz, 1.); float c = cos(iB.y), s = sin(iB.y); vec2 q = position.xy; q.x *= iB.w; mv.xy += mat2(c, s, -s, c) * q * iA.w; vU = vec2((mod(iB.x, 4.) + position.x * .5 + .5) / 4., 1. - (floor(iB.x / 4. + .01) + .5 - position.y * .5) / 3.); vA = iB.z; gl_Position = projectionMatrix * mv; }`;
const SPR_F = `
varying vec2 vU; varying float vA; uniform sampler2D uMap;
void main(){ vec4 c = texture2D(uMap, vU); c.a *= vA; if (c.a < .02) discard; gl_FragColor = c;
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// ── THE CANVASES THEY WEAR ───────────────────────────────────────────────────
// Letters of string, so they are the same on every machine. 4 wide, 6 tall.
const LETTERS = { H: [[0, 0, 0, 6], [4, 0, 4, 6], [0, 3, 4, 3]], C: [[4, 1, 3.2, 0, 0.8, 0, 0, 1, 0, 5, 0.8, 6, 3.2, 6, 4, 5]], '!': [[2, 0, 2, 3.6], [2, 5.6, 2, 6]], A: [[0, 6, 0, 2, 1, 0, 3, 0, 4, 2, 4, 6], [0, 3.8, 4, 3.8]], R: [[0, 6, 0, 0, 3, 0, 4, 1, 4, 2.4, 3, 3.4, 0, 3.4], [2, 3.4, 4, 6]], I: [[2, 0, 2, 6]], M: [[0, 6, 0, 0, 2, 2.8, 4, 0, 4, 6]], K: [[0, 0, 0, 6], [4, 0, 0.6, 3.1, 4, 6]], U: [[0, 0, 0, 5, 1, 6, 3, 6, 4, 5, 4, 0]], Z: [[0, 0, 4, 0, 0, 6, 4, 6]], S: [[4, 0.6, 3.4, 0, 0.7, 0, 0, 0.8, 0, 2.2, 0.8, 3, 3.2, 3, 4, 3.8, 4, 5.2, 3.3, 6, 0.6, 6, 0, 5.4]] };
function word(c, text, x, y, w, h) {
  const gap = 1.75, widths = [...text].map(l => 'I!'.includes(l) ? 1.2 : 4), total = widths.reduce((a, b) => a + b, 0) + gap * (text.length - 1), k = w / total, v = h / 6; c.lineCap = 'butt'; c.lineJoin = 'miter'; c.miterLimit = 3;
  for (const [lw, col, dy] of [[2.5, INK, 0.15], [1.32, '#ffffff', 0]]) { let X = x - w / 2; [...text].forEach((l, i) => { const ox = 'I!'.includes(l) ? -1.4 : 0; for (const p of LETTERS[l] || LETTERS.I) { c.beginPath(); for (let j = 0; j < p.length; j += 2) { let px = p[j], py = p[j + 1]; c[j ? 'lineTo' : 'moveTo'](X + (px + ox) * k, y + (py - 3 + dy) * v); } c.lineWidth = lw * k; if (lw > 2) { c.lineJoin = 'round'; c.lineCap = 'round'; } else { c.lineJoin = 'miter'; c.lineCap = 'square'; } c.strokeStyle = col; c.stroke(); } X += (widths[i] + gap) * k; }); }
}
function knitCanvas(L) { // the back on the left half, the front on the right
  const e = document.createElement('canvas'); e.width = 1024; e.height = 512; const c = e.getContext('2d'); c.fillStyle = L.sweater; c.fillRect(0, 0, 1024, 512);
  c.fillStyle = L.trim; c.fillRect(0, 408, 1024, 16); c.fillRect(0, 478, 1024, 12); for (let i = 0; i < 32; i++) { c.beginPath(); c.moveTo(i * 32, 468); c.lineTo(i * 32 + 16, 434); c.lineTo(i * 32 + 32, 468); c.fill(); }
  if (L.chest === 'note') note(c, 768, 262, 250, '#fff'); else { flake(c, 640, 290, 62, 15); flake(c, 896, 290, 62, 15); flake(c, 768, 350, 40, 11); for (const x of [96, 416]) flake(c, x, 100, 34, 9); flake(c, 256, 88, 44, 11); for (const x of [96, 256, 416]) flake(c, x, 372, 20, 7); }
  word(c, L.name, 256, L.name.length > 3 ? 236 : 232, L.name.length > 3 ? 396 : 330, L.name.length > 3 ? 168 : 232);
  c.strokeStyle = 'rgba(20,5,60,.13)'; c.lineWidth = 4; c.lineJoin = 'miter'; c.lineCap = 'butt'; c.beginPath(); for (let y = 0; y < 512; y += 18) for (let x = 0; x < 1024; x += 20) { c.moveTo(x, y); c.lineTo(x + 10, y + 12); c.lineTo(x + 20, y); } c.stroke(); return e;
}
const SP = { star: 0, blue: 1, white: 2, bubble: 3, drop: 4, card: 5, puff: 6, flash: 7, hic: 8, tear: 9, ten: 10, zz: 11 };
function spriteCanvas() {
  const e = document.createElement('canvas'); e.width = 512; e.height = 384; const c = e.getContext('2d'), at = (i, f) => { c.save(); c.translate(i % 4 * 128 + 64, (i >> 2) * 128 + 64); c.lineCap = c.lineJoin = 'round'; f(); c.restore(); };
  at(0, () => { star(c, 0, 2, 52); c.fillStyle = '#ffe14d'; c.fill(); ink(c, 9); star(c, -3, 0, 22); c.fillStyle = '#fff6c0'; c.fill(); }); at(1, () => note(c, 0, 0, 112, '#0047FF')); at(2, () => note(c, 0, 0, 112, '#ffffff'));
  at(3, () => { oval(c, 0, 0, 50, 50); c.fillStyle = 'rgba(190,240,255,.45)'; c.fill(); ink(c, 9); oval(c, 0, 0, 42, 42); ink(c, 6, '#eafcff'); oval(c, -16, -18, 13, 9, -0.6); c.fillStyle = '#fff'; c.fill(); });
  at(4, () => { c.beginPath(); c.moveTo(0, -50); c.quadraticCurveTo(52, 20, 0, 46); c.quadraticCurveTo(-52, 20, 0, -50); c.fillStyle = '#ffcf5a'; c.fill(); ink(c, 9); oval(c, -10, 14, 7, 11, 0.4); c.fillStyle = '#fff'; c.fill(); });
  at(5, () => { c.beginPath(); c.roundRect(-54, -34, 108, 68, 7); c.fillStyle = '#fff'; c.fill(); ink(c, 8); note(c, -26, 0, 40, '#0047FF'); c.beginPath(); for (const [y, w] of [[-12, 40], [2, 30], [15, 36]]) { c.moveTo(-2, y); c.lineTo(w, y); } ink(c, 6, '#9aa6d6'); });
  at(6, () => { c.fillStyle = '#ffffff'; for (const [x, y, r] of [[-22, 8, 28], [20, 10, 30], [0, -14, 32]]) { oval(c, x, y, r + 5, r + 5); c.fillStyle = '#7fb4ea'; c.fill(); } for (const [x, y, r] of [[-22, 8, 28], [20, 10, 30], [0, -14, 32]]) { oval(c, x, y, r, r); c.fillStyle = '#fff'; c.fill(); } });
  at(7, () => { const burst = (r, k) => { c.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, d = i % 2 ? r * k : r * (i % 4 ? 0.8 : 1); c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d); } c.closePath(); }; burst(56, 0.55); c.fillStyle = '#ffe14d'; c.fill(); ink(c, 8); burst(34, 0.6); c.fillStyle = '#fff'; c.fill(); });
  at(8, () => word(c, 'HIC!', 0, 2, 100, 50));
  at(9, () => { c.beginPath(); c.moveTo(0, -50); c.quadraticCurveTo(52, 20, 0, 46); c.quadraticCurveTo(-52, 20, 0, -50); c.fillStyle = '#7fd8ff'; c.fill(); ink(c, 9); oval(c, -10, 14, 7, 11, 0.4); c.fillStyle = '#fff'; c.fill(); });
  at(10, () => { c.beginPath(); c.roundRect(-55, -42, 110, 84, 10); c.fillStyle = '#fff'; c.fill(); ink(c, 9); c.beginPath(); c.moveTo(-36, -14); c.lineTo(-22, -25); c.lineTo(-22, 25); ink(c, 13, '#e2283f'); oval(c, 16, 0, 19, 25); ink(c, 13, '#e2283f'); });
  at(11, () => word(c, 'Z', 0, 2, 62, 74));
  return e;
}

// ── THE TWO OF THEM ──────────────────────────────────────────────────────────
const PN = ['x', 'y', 'z', 'tx', 'tz', 'yaw', 'pitch', 'roll', 'hYaw', 'hPitch', 'hRoll', 'lx', 'ly', 'lz', 'rx', 'ry', 'rz', 'gl', 'gr', 'sq', 'hx', 'hz', 'trail', 'sip'];
const PI = Object.fromEntries(PN.map((n, i) => [n, i])), SOFT = { x: [90, 0.8], y: [210, 0.6], z: [90, 0.8], tx: [130, 0.8], tz: [130, 0.8], sq: [320, 0.32], hx: [120, 0.16], hz: [120, 0.16], hYaw: [110, 0.75], hPitch: [130, 0.62], yaw: [100, 0.78], roll: [110, 0.55], gl: [70, 1], gr: [70, 1], trail: [80, 0.9], sip: [120, 0.9] }, SPR = PN.map(n => SOFT[n] || [170, 0.62]);
const BN = ['roll', 'pitch', 'yaw', 'sq', 'heave'], BI = Object.fromEntries(BN.map((n, i) => [n, i])), BSP = [[160, 0.55], [120, 0.55], [120, 0.75], [300, 0.34], [160, 0.5]];
const RN = 13, CAP = 72, SK = 13;                                     // ribbon joints, sprites, numbers a sprite

export function createFriends({ scene, quality = 'high', camera }) {
  const group = new THREE.Group(); group.name = 'friends'; scene.add(group);
  fine = quality === 'low' ? 0.44 : 0.78;
  const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.3 : 1;
  let q = quality, clock = 0, seed = 7, lead = 'ari', glass = 0, sunSide = 0;
  const rnd = (a = 1, b = 0) => { seed = seed * 16807 % 2147483647; return b + seed / 2147483647 * (a - b); };
  const col = h => ({ value: new THREE.Color(h) }), U = { uT: { value: 0 }, uFlash: { value: 0 }, uInk: col(INK), uRim: col('#cfe6ff'), uSun: { value: new V3(-0.45, 0.75, 0.55).normalize() } };
  const dummy = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); dummy.needsUpdate = true;
  const toon = u => new THREE.ShaderMaterial({ vertexShader: TOON_V, fragmentShader: TOON_F, uniforms: { ...U, uGlass: { value: -1 }, uCane: { value: 0 }, uSkin: col('#ffffff'), uNose: col('#ffffff'), uTrim: col('#ffffff'), uHead: { value: new THREE.Vector4(1, 1, 0, 0) }, uFace: { value: dummy }, uKnit: { value: dummy }, ...u } });
  const mesh = (g, m, order) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = order; group.add(o); return o; };
  const mats = () => Array.from({ length: NB }, () => new THREE.Matrix4());
  const faceSize = () => q === 'low' ? 256 : 512;

  // ── the sledge ──
  const o3 = p => { const o = new THREE.Object3D(); if (p) p.add(o); return o; }, root = o3(), spin = o3(root), body = o3(spin), PIVOT = 0.8; spin.position.y = PIVOT;
  const sb = mats(), sledge = mesh(sledgeGeo(), toon({ uB: { value: sb } }), 2);
  const A = { x: 0, y: 0, vx: 0, pvx: 0, vy: 0, init: false, lean: 0, side: 0, face: 0, mode: '', air: 0, tHurt: 9, tWash: 9, tDuck: 9, tLand: 9, tToast: 9, tCheer: 9, tDrink: 9, act: -1, X: new Float32Array(BN.length), V: new Float32Array(BN.length), G: new Float32Array(BN.length) };

  // ── a friend ──
  const atlas = new THREE.CanvasTexture(spriteCanvas()); atlas.colorSpace = THREE.SRGBColorSpace;
  function friend(who) {
    const L = LOOK[who], m = WHO.indexOf(who), face = document.createElement('canvas'); face.width = face.height = faceSize();
    const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }, bones = mats(), faceTex = tex(face), u = { uB: { value: bones }, uFace: { value: faceTex }, uKnit: { value: tex(knitCanvas(L)) }, uTrim: col(L.trim), uHead: { value: new THREE.Vector4(R * L.head[0], R * L.head[1], HEAD_Y, 0) }, uGlass: { value: 0 }, uCane: { value: 0 } };
    const mt = toon(u), hips = o3(body), chest = o3(hips), head = o3(chest), hat = o3(head), f = {
      who, m, L, face, faceTex, bones, mt, mesh: mesh(friendGeo(L, m), mt, 2), hips, chest, head, hat, X: new Float32Array(PN.length), V: new Float32Array(PN.length), G: new Float32Array(PN.length),
      F: blank(), W: blank(), handL: new V3(), handR: new V3(), aimL: new V3(), aimR: new V3(), mouth: new V3(), crown: new V3(), rib: Array.from({ length: RN }, () => ({ p: new V3(), o: new V3() })), ribOn: false,
      tHic: 9, tBurp: 9, tGrin: 9, tShock: 9, tSigh: 9, tDrink: 9, nextHic: 3 + m * 2.5, gag: -1, gk: 0, tint: '#ffffff', tintA: 0, hatUp: 0, card: 0, sing: 0, drink: 0, painted: -9, leads: false, first: true,
    };
    chest.position.y = 0.05; head.position.y = NECK; const Y = R * L.head[1]; hat.position.set(...(L.hat === 'santa' ? [0.44, HEAD_Y + Y * 0.67 + 0.04, 0.22] : [0, HEAD_Y + Y * 0.67 + 0.29, 0.15]));
    f.hatAt = hat.position.clone(); f.set = (n, v) => { f.G[PI[n]] = v; }; f.kick = (n, v) => { f.V[PI[n]] += v; }; f.get = n => f.X[PI[n]]; f.hands = (lx, ly, lz, rx, ry, rz) => { const i = PI.lx, G = f.G; G[i] = lx; G[i + 1] = ly; G[i + 2] = lz; G[i + 3] = rx; G[i + 4] = ry; G[i + 5] = rz; };
    return f;
  }
  const fr = { ari: friend('ari'), markus: friend('markus') }, both = [fr.ari, fr.markus];

  // ── the scarf and the tie ──
  const rg = new THREE.BufferGeometry(), rP = new THREE.BufferAttribute(new Float32Array(RN * 12), 3).setUsage(THREE.DynamicDrawUsage), rT = new THREE.BufferAttribute(new Float32Array(RN * 12), 3).setUsage(THREE.DynamicDrawUsage), rU = [], rI = [];
  for (let m = 0; m < 2; m++) for (let i = 0; i < RN; i++) { const o = (m * RN + i) * 2, kind = LOOK[WHO[m]].wears === 'scarf' ? 0 : 1; rU.push(-1, i / (RN - 1), kind, 1, i / (RN - 1), kind); if (i < RN - 1) rI.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
  rg.setAttribute('position', rP); rg.setAttribute('aT', rT); rg.setAttribute('aU', new THREE.Float32BufferAttribute(rU, 3)); rg.setIndex(rI);
  mesh(rg, new THREE.ShaderMaterial({ vertexShader: RIB_V, fragmentShader: RIB_F, side: THREE.DoubleSide, uniforms: { ...U, uA0: col(LOOK.ari.scarf[0]), uA1: col(LOOK.ari.scarf[1]), uM0: col(LOOK.markus.scarf[0]) } }), 3);

  // ── small things in the air: stars, notes, bubbles, drops, business cards ──
  const sg = new THREE.InstancedBufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); sg.setIndex([0, 1, 2, 0, 2, 3]);
  const sA = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 4), 4).setUsage(THREE.DynamicDrawUsage), sB = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 4), 4).setUsage(THREE.DynamicDrawUsage); sg.setAttribute('iA', sA); sg.setAttribute('iB', sB); sg.instanceCount = 0;
  const sprites = mesh(sg, new THREE.ShaderMaterial({ vertexShader: SPR_V, fragmentShader: SPR_F, transparent: true, depthWrite: false, uniforms: { uMap: { value: atlas } } }), 9), pd = new Float32Array(CAP * SK); let pn = 0, sn = 0;
  function fling(type, x, y, z, vx, vy, vz, size, life, g = 0, turn = 0) { if (pn >= (q === 'low' ? 34 : CAP - 14)) return; const o = pn++ * SK; pd[o] = x; pd[o + 1] = y; pd[o + 2] = z; pd[o + 3] = vx; pd[o + 4] = vy; pd[o + 5] = vz; pd[o + 6] = size; pd[o + 7] = life; pd[o + 8] = life; pd[o + 9] = g; pd[o + 10] = type === SP.blue || type === SP.white || type === SP.hic ? rnd(0.25, -0.25) : rnd(TAU); pd[o + 11] = turn; pd[o + 12] = type; }
  function show(type, x, y, z, size, rot, al, flat = 1) { if (sn >= CAP) return; sA.setXYZW(sn, x, y, z, size); sB.setXYZW(sn++, type, rot, al, flat); }

  // ── bones ──
  const a = new V3(), b = new V3(), c = new V3(), d = new V3(), e = new V3(), hv = new V3(), hint = new V3(), mid = new V3(), ax = new V3(), wp = new V3(), te = new THREE.Euler(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), one = new V3(1, 1, 1), M = new THREE.Matrix4();
  function seg(out, P, Q, side, shift, L) { // from P to Q, hanging down its own -y
    c.subVectors(P, Q); const l = c.length() || 1e-4; c.multiplyScalar(1 / l); d.crossVectors(side, c); if (d.lengthSq() < 1e-6) d.set(1, 0, 0); d.normalize().multiplyScalar(unit); e.crossVectors(d, c); const s = l / L;
    out.set(d.x, c.x * s, -e.x, P.x, d.y, c.y * s, -e.y, P.y, d.z, c.z * s, -e.z, P.z, 0, 0, 0, 1); if (out.determinant() < 0) out.set(-d.x, c.x * s, -e.x, P.x, -d.y, c.y * s, -e.y, P.y, -d.z, c.z * s, -e.z, P.z, 0, 0, 0, 1);
    if (shift) out.multiply(M.makeTranslation(0, shift, 0));
  }
  let unit = 1;
  function limb(bones, P, Q, half, h, bu, bl, reach) { // they are rubber: up to `reach` times their length
    const L = half * unit; ax.subVectors(Q, P); let D = ax.length(); if (D > L * 2 * reach) { Q.copy(P).addScaledVector(ax, L * 2 * reach / D); D = L * 2 * reach; } ax.normalize();
    const k = Math.min(D / 2, L * 0.9975), hh = Math.sqrt(Math.max(0, L * L - k * k)); hint.copy(h).addScaledVector(ax, -h.dot(ax)); if (hint.lengthSq() < 1e-5) hint.set(0, 0, -1); hint.normalize();
    mid.copy(P).addScaledVector(ax, D / 2).addScaledVector(hint, hh + Math.max(0, D / 2 - L) * 0.25); seg(bones[bu], P, mid, h, 0, half); seg(bones[bl], mid, Q, h, half, half);
  }

  // ── what happens to them ──
  function events(S) {
    for (const ev of S.events || []) {
      const mate = fr[lead === 'ari' ? 'markus' : 'ari'], boss = fr[lead];
      switch (ev.type) {
        case 'jump': case 'boost': case 'peakjump': bk('sq', 2.4); bk('pitch', 2.2); for (const f of both) f.kick('y', 1.6); mate.kick('y', 1.2); if (ev.type !== 'jump') { boss.tGrin = mate.tGrin = 0; A.tCheer = 0; } break;
        case 'land': { const h = ev.big ? 1.5 : 1; bk('sq', -3.2 * h); bk('pitch', -1.6 * h); bk('heave', -1.1 * h); for (const f of both) { f.kick('y', -2.4 * h); f.kick('sq', -2.6 * h); f.kick('hz', 5); f.kick('hPitch', -3 * h); } A.tLand = 0; break; }
        case 'collect': case 'lit': A.tCheer = Math.min(A.tCheer, ev.type === 'lit' ? 0 : 0.15); mate.tGrin = 0; mate.kick('ry', 4); if (ev.type === 'lit') { boss.tGrin = 0; mate.kick('y', 1); if (rnd() < 0.45 && A.tHurt > 1.5) mate.tDrink = -0.35; } break;
        case 'stomp': bk('sq', -2); boss.tGrin = mate.tGrin = 0; break;
        case 'near': boss.tShock = 0.35; A.tDuck = 0; break;
        case 'water': for (const f of both) { f.tDrink = 0; f.kick('sq', 2); } break;
        case 'wash': case 'full': A.tWash = ev.type === 'wash' ? 0 : 0.7; boss.tGrin = mate.tGrin = 0; break;
        case 'hurt': if (A.tHurt < 1.4) break; A.tHurt = 0; boss.tShock = mate.tShock = 0; U.uFlash.value = 0.85; bk('roll', 7 * (rnd() < 0.5 ? -1 : 1)); bk('sq', -2);
          mate.hips.getWorldPosition(wp); for (let i = 0; i < 12; i++) { const w = rnd(TAU), s = rnd(4, 1.4), t = mate.who === 'markus' ? (i < 9 ? SP.card : SP.drop) : i % 3 ? SP.blue : SP.drop; fling(t, wp.x, wp.y + 0.6, wp.z, Math.cos(w) * s, rnd(6, 2.5), Math.sin(w) * s * 0.6 + 1, t === SP.card ? 0.24 : 0.2, rnd(1.5, 0.9), 9, rnd(9, -9)); } break;
        case 'wave': case 'end': A.air = 0; for (const f of both) { f.tGrin = 0; f.kick('y', 2); } bk('pitch', 3); break;
        case 'toast': A.tToast = 0; break;
        case 'clink': clink(); break;
        case 'firework': if (S.end > 3.6) { const f = both[rnd() < 0.5 ? 0 : 1]; f.kick('y', 1.6); f.tGrin = 0; } break;
        case 'start': bk('sq', -2.5); for (const f of both) f.tGrin = 0; break;
      }
    }
  }
  function clink() {
    a.addVectors(fr.ari.handL, fr.ari.handR); b.copy(glassAt(fr.ari)).add(glassAt(fr.markus)).multiplyScalar(0.5); b.y += 0.2;
    fling(SP.flash, b.x, b.y, b.z - 0.25, 0, 0, 0, 0.21, 0.13, 0, 5);
    for (let i = 0; i < 13; i++) { const w = i / 13 * TAU + rnd(0.4), s = rnd(2.6, 1.2); fling(i % 4 === 3 ? SP.star : SP.drop, b.x, b.y, b.z, Math.cos(w) * s, rnd(4.4, 1.8), Math.sin(w) * s * 0.5, i % 4 === 3 ? 0.16 : rnd(0.15, 0.08), rnd(0.95, 0.55), 10, rnd(6, -6)); }
    for (const f of both) { f.kick('sq', -1.6); f.kick('hPitch', 2); f.tGrin = 0; }
  }
  const glassAt = f => f.leads ? f.handL : f.handR, bk = (n, v) => { A.V[BI[n]] += v; };
  function hiccup(f, hard = 1) { f.tHic = 0; f.kick('y', 2.9 * hard); f.kick('sq', 2.4); f.kick('hPitch', 2.5); f.kick('hz', 5); fling(SP.hic, f.crown.x + (f.leads ? -0.22 : 0.22) * unit * (A.face > 1.2 ? -1 : 1), f.crown.y + 0.42, f.crown.z, 0, 0.7, 0, 0.36, 0.6); for (let i = 0; i < 3; i++) fling(SP.bubble, f.crown.x + rnd(0.3, -0.3), f.crown.y - 0.1, f.crown.z, rnd(0.8, -0.8), rnd(1.6, 0.9), rnd(0.3, -0.3), rnd(0.13, 0.07), rnd(1.1, 0.7), -0.4); }
  function burp(f) { f.tBurp = 0; f.kick('sq', -2); f.kick('hPitch', 3); }

  // ── the poses: where each wants to be; springs do the rest ──
  function pose(f, S, o, w, dt) {
    const T = clock, P = S.player, boss = f.leads, s = boss ? -1 : 1, side = A.side, L = A.lean, al = Math.abs(L), set = f.set, ph = f.m * 1.7, drunk = w * w * calm, sway = Math.sin(T * 1.5 + ph) * drunk, bob = Math.sin(T * 5.2 + ph) * 0.012, title = S.mode === 'title', still = !P.onGround ? 0 : 1;
    f.gag = -1; f.tintA = 0; f.card = 0; f.hatTo = 0; set('tx', 0); set('tz', 0); set('sq', 0); set('trail', 0); set('gl', 0); set('gr', 0); f.drink = 0; f.sing = 0;
    for (const n of ['tHic', 'tBurp', 'tGrin', 'tShock', 'tSigh', 'tDrink']) f[n] += dt;
    const beat = Math.sin(T * 7.2), mug = Math.sin(T * 2.3 + ph) * 0.03;
    if (side < 0.5) {
      // riding. The one in front sits up on the present and steers by a candy cane; the other sits low behind him with the mugs
      if (boss) {
        set('x', -0.27 + L * 0.13); set('y', 1.03 - al * 0.05 + bob); set('z', -0.36); set('yaw', -L * 0.22); set('pitch', 0.2 + al * 0.1); set('roll', -L * 0.46 + sway * 0.16); set('hYaw', -L * 0.35 + Math.sin(T * 0.6) * 0.12); set('hPitch', -0.06); set('hRoll', L * 0.22 + sway * 0.2);
        set('gr', 1); f.aimR.set(0.5, 0.8, -1.12); f.cane = f.m === 0;
        if (f.cane) f.hands(-0.56 + Math.sin(T * 3.6) * 0.12, 0.62 + Math.abs(Math.sin(T * 3.6)) * 0.2, -0.2, 0.4, 0.3, -0.3); else f.hands(-0.55, 0.46 + mug, -0.24, 0.4, 0.3, -0.3);
        const u = T % 9; if (u > 6.4 && u < 7.7 && still && P.invuln <= 0) { set('hYaw', 1.75); set('yaw', 0.75); set('hPitch', 0.12); } // is he still there?
        if (A.tDuck < 0.3) { set('pitch', 0.8); set('hPitch', -0.1); set('y', 0.96); }
      } else {
        set('x', 0.31 - L * 0.1); set('y', 0.48 + bob); set('z', 0.84); set('yaw', -L * 0.2); set('pitch', 0.12); set('roll', -L * 0.62 + sway * 0.24 - 0.05); set('hYaw', Math.sin(T * 0.83) * 0.5); set('hPitch', 0.02); set('hRoll', L * 0.3 + sway * 0.3); f.cane = false;
        f.hands(-0.5, 0.3, -0.35, 0.56, 0.42 + mug, -0.1); set('gl', 1); a.set(-0.27, 0.42, 0.2).applyMatrix4(o.chest.matrixWorld); f.aimL.copy(a); f.aimLWorld = true;
        // and he cannot leave you out of it
        const u = T % 6.2, n = Math.floor(T / 6.2) % 4; if (u > 3.3 && P.onGround && A.tHurt > 1.6 || A.tCheer < 0.05) {
          const left = n === 1 && u > 3.3; set('yaw', left ? 1.2 : -1.15); set('hYaw', left ? 1.4 : -1.4); set('hPitch', 0.24); set('hRoll', Math.sin(T * 4) * 0.08); set('pitch', -0.04); set('gl', left ? 0 : 0.6);
          if (n === 0) { f.hands(-0.5, 0.3, -0.35, 0.5, 0.66 + Math.abs(beat) * 0.1, -0.22); f.tGrin = Math.min(f.tGrin, 0.1); } else if (left) { f.hands(-0.72 + Math.sin(T * 11) * 0.12, 0.98, 0.28, 0.5, 0.4, -0.2); f.tGrin = Math.min(f.tGrin, 0.1); } else if (n === 2) { if (u < 5.4) f.tDrink = Math.min(f.tDrink, 0.3); } else { f.hands(-0.5, 0.3, -0.35, 0.36, 0.5 + mug, -0.55); f.sing = 1; }
        }
      }
      if (A.tCheer < 0.62) { if (!boss) { set('ry', 1.02); set('rx', 0.42); set('rz', -0.12); } else if (!f.cane) set('ly', 0.95); }
      if (!P.onGround && A.tHurt > 1.3) { // arms up: it is a roller coaster
        const fl = Math.sin(T * 15 + ph) * 0.07, up = P.floating || P.flying; set('gl', 0);
        if (up) { set('gr', 0); f.hands(-0.44 + fl, 1.02 + fl, 0.0, 0.44 + fl, 1.02 - fl, 0.0); set('pitch', -0.16); set('hPitch', 0.24); set('hYaw', 0); if (!boss) { set('y', 0.82 + Math.sin(T * 6) * 0.05); set('z', 0.92); set('trail', 1); } else set('y', 1.12 + Math.sin(T * 6 + 1) * 0.03); }
        else if (boss) { set('y', 1.1); set('pitch', 0.05); set('ly', 0.98); } else { set('y', 0.72); f.hands(-0.46, 0.9, -0.05, 0.46, 0.96, -0.05); set('trail', 0.6); }
        if (P.flying && A.air > 1.35 && A.air < 2.5) { set('hYaw', s * -1.5); set('yaw', s * -0.8); f.hands(-0.64, 0.94 + fl, 0.12, 0.64, 0.94 - fl, 0.12); f.tGrin = Math.min(f.tGrin, 0.1); }
      }
      if (A.tWash < 1.3) { const k = Math.abs(Math.sin(T * 9 + ph)); set('gl', 0); set('gr', 0); f.hands(-0.44, 0.9 + k * 0.14, 0, 0.44, 0.9 + k * 0.14, 0); set('hPitch', 0.3); set('pitch', -0.15); f.tGrin = Math.min(f.tGrin, 0.1); }
      if (A.tHurt < 1.75) hurt(f, boss, s);
      if (f.tDrink > 0 && f.tDrink < 1.05 && (!boss || !f.cane) && P.onGround && A.tHurt > 1.8) { f.drink = 1; set('hPitch', 0.34); }
    } else {
      // side by side on the present, an arm round each other
      const u = A.tToast, sing = S.mode === 'end' && S.end > 3.3, sw = Math.sin(T * (sing ? 2.9 : 1.25)) * (sing ? 0.17 * calm : title ? 0.06 : 0.05 + drunk * 0.12), near = s * 0.445, face = 1 - clamp(big.fly * 1.5); f.cane = false;
      set('x', near + sw * 0.5); set('y', 1.03 + bob + (sing ? Math.abs(Math.sin(T * 2.9)) * 0.05 : 0)); set('z', -0.4); set('yaw', s * 0.16); set('pitch', -0.02); set('roll', -sw + s * 0.03); set('hRoll', s * 0.1 - sw * 0.5 + sway * 0.16); set('hPitch', 0);
      // at the camera, wherever it has got to, as far as a neck goes
      a.setFromMatrixPosition(f.head.matrixWorld); b.copy(camera ? camera.position : a.clone()).sub(a); root.worldToLocal(b.add(root.position)); let yw = Math.atan2(-b.x, -b.z); if (Math.abs(yw) > 1.7) yw = 0; set('hYaw', clamp(yw - f.get('yaw'), -0.9, 0.9)); set('hPitch', clamp(Math.atan2(b.y, Math.hypot(b.x, b.z)) * 0.7, -0.3, 0.35) * face);
      set(boss ? 'gr' : 'gl', 1); a.set(-s * 0.27, 0.5, 0.05).applyMatrix4(o.chest.matrixWorld); (boss ? f.aimR : f.aimL).copy(a); if (boss) f.aimRWorld = true; else f.aimLWorld = true;
      const out = (x, y, z) => { if (boss) f.hands(-x, y, z, 0.3, 0.5, 0); else f.hands(-0.3, 0.5, 0, x, y, z); }; out(0.5, 0.36 + mug, -0.34);
      if (title) { // passing the time
        const k = (T + f.m * 4.1) % 11, j = T % 13; if (k > 1 && k < 3.2) { out(0.5 + Math.sin(T * 9) * 0.1, 0.82, -0.2); f.tGrin = Math.min(f.tGrin, 0.1); } else if (k > 5.4 && k < 6.8) { f.drink = 1; set('hPitch', 0.32); } else if (k > 8 && k < 9.6) set('hYaw', s * 0.75);
        if (j > 9.6 && j < 11.4 && k > 6.8) { f.sing = 1; }
      }
      if (!P.onGround && !title || S.mode === 'end' && S.end < 3.2) { const fl = Math.sin(T * 14 + ph) * 0.06; out(0.7 + fl, 0.98 + fl, 0.02); set('y', 1.16 + Math.sin(T * 6 + ph) * 0.05); set('hPitch', 0.12); f.tGrin = Math.min(f.tGrin, 0.1); }
      else if (sing) { f.sing = 1; const k = Math.sin(T * 2.9 + 0.6); out(0.74, 0.86 + k * 0.12 * s, -0.1); if (S.end > 9 && (S.end + f.m * 3) % 8 > 6.6) { f.drink = 1; set('hPitch', 0.34); f.sing = 0; } }
      else if (S.mode === 'toast' && u < 3.1) toast(f, S, u, s, boss, out, dt);
    }
    if (f.tHic < 0.3) { set('hPitch', 0.3); set('roll', f.G[PI.roll] * 0.4); }
    if (f.drink) { if (boss) { set('gl', 1); f.aimL.copy(f.mouth); f.aimLWorld = true; } else { set('gr', 1); f.aimR.copy(f.mouth); f.aimRWorld = true; } }
    set('sip', f.drink);
  }
  function hurt(f, boss, s) {
    const u = A.tHurt, set = f.set, T = clock;
    if (boss) { if (u < 1.5) { set('yaw', 1.1); set('hYaw', 1.5); set('hPitch', 0.05); set('gr', u < 0.25 ? 1 : 0); set('roll', 0.1); set('pitch', u > 0.9 ? -0.25 : 0.05); const pull = u > 0.85 ? 0.35 : 0; f.hands(-0.42, 0.66 - pull * 0.3, -0.25 - pull * 0.2, 0.1, 0.6, -0.42); } return; }
    // off the back, dragged along by what he wears, and hauled in again
    set('gl', 0); set('gr', 0); set('trail', 1); const k = T * 22, out = sm(0.05, 0.42, u) * (1 - sm(1.02, 1.32, u)), hop = Math.sin(clamp(u / 0.45) * Math.PI) * 1.15 + Math.sin(clamp((u - 1.0) / 0.4) * Math.PI) * 0.85; if (u > 1.4) { set('trail', 0); return; }
    set('x', 0.31 + Math.sin(T * 7) * 0.35 * out + out * 0.25); set('z', 0.84 + out * 1.35); set('y', mix(0.5, 0.2, out) + hop); set('pitch', -0.1); set('hPitch', 0.75 * out); set('hYaw', 0); set('hRoll', Math.sin(T * 9) * 0.2); set('roll', 0);
    set('tx', -1.2 * out - (u < 0.4 ? sm(0, 0.4, u) * 0.4 : 0)); set('tz', Math.sin(T * 8) * 0.3 * out); f.hands(-0.3 + Math.sin(k) * 0.18, 0.72 + Math.cos(k) * 0.22, -0.2, 0.3 + Math.cos(k) * 0.18, 0.72 + Math.sin(k) * 0.22, -0.2);
    if (out > 0.6 && rnd() < 0.5) { wp.setFromMatrixPosition(f.chest.matrixWorld); fling(rnd() < 0.5 ? SP.puff : SP.bubble, wp.x + rnd(0.4, -0.4), wp.y, wp.z, rnd(2, -2), rnd(3, 1.4), rnd(4, 2), rnd(0.24, 0.1), rnd(0.6, 0.35), 8); }
  }
  // glasses up, KIPPIS at .9, down in one, and then what it does to them: a different thing every time
  function toast(f, S, u, s, boss, out, dt) {
    const set = f.set, T = clock, grin = () => { f.tGrin = Math.min(f.tGrin, 0.1); }, inner = (x, y, z) => { set(boss ? 'gr' : 'gl', 1); (boss ? f.aimR : f.aimL).set(x, y, z); if (boss) f.aimRWorld = false; else f.aimLWorld = false; };
    if (u < 0.55) { out(0.56, 0.5 + sm(0.1, 0.5, u) * 0.36, -0.28); set('hPitch', 0.1); grin(); return; }
    if (u < 1.12) { // turned to each other, and the glasses meet in front, below their chins
      const hit = u < 0.9 ? sm(0.6, 0.9, u) : 1 - sm(0.92, 1.1, u) * 0.4; set('x', s * 0.52); set('yaw', s * 0.3); set('hYaw', -s * 0.24); set('roll', s * 0.02); set('hRoll', s * 0.08); set(boss ? 'gl' : 'gr', 1); (boss ? f.aimL : f.aimR).set(s * mix(0.62, 0.135, hit), mix(1.8, 1.28, hit), -1.02); if (boss) f.aimLWorld = false; else f.aimRWorld = false; grin(); return;
    }
    if (u < 1.5) { f.drink = 1; set('hPitch', 0.22 + sm(1.12, 1.45, u) * 0.16); set('hYaw', -s * 0.62); set('pitch', -0.12); return; }
    const k = u - 1.5, n = clamp(S.wave - 2, 0, 4), once = t => k >= t && k - dt < t; f.gag = n; f.gk = k; out(0.52, 0.28, -0.34);
    if (n === 0) { // beer: a white moustache each, a happy sigh, and a fist bump
      if (once(0.02)) f.tSigh = 0.3; if (k < 0.2 && rnd() < 0.4) breath(f); if (k > 0.3 && k < 0.62) set('hYaw', s * 0.55);
      if (k > 0.55 && k < 1.2) { const hit = sm(0.6, 0.8, k), off = sm(0.86, 1.0, k); inner(s * (mix(0.42, 0.1, hit) + off * 0.3), mix(1.2, 1.42, hit) + off * 0.42, -1.04); set('yaw', s * 0.22); }
      if (boss && once(0.82)) { M.copy(body.matrixWorld); a.set(0, 1.45, -1.12).applyMatrix4(M); fling(SP.flash, a.x, a.y, a.z, 0, 0, 0, 0.26, 0.2, 0, 4); for (let i = 0; i < 6; i++) fling(SP.star, a.x, a.y, a.z, (i - 2.5) * 0.9, rnd(2.4, 1), -0.4, 0.13, 0.6, 7, 5); bk('sq', -1.4); }
    } else if (n === 1) { // bubbles: who can hiccup loudest
      const mine = boss ? HIC_A : HIC_B, his = boss ? HIC_B : HIC_A;
      for (let i = 0; i < 2; i++) { if (once(mine[i])) { hiccup(f, 1 + i * 0.25 + f.m * 0.1); for (let j = 0; j < 2 + i * 2; j++) fling(SP.bubble, f.mouth.x - s * 0.34 * unit * (A.face > 1.2 ? 1 : -1), f.mouth.y - 0.12, f.mouth.z, -s * rnd(2.6, 1.5) * (A.face > 1.2 ? 1 : -1), rnd(1.4, 0.5), rnd(-0.1, -0.7), 0.13 + i * 0.09 + rnd(0.06), rnd(1.5, 1), -0.5); } if (k > his[i] && k < his[i] + 0.26) { set('hYaw', s * 0.55); set('roll', -s * 0.12); } }
      if (k > 1.26) { grin(); set('hRoll', s * 0.22); }
    } else if (n === 2) { // the shot hits. A moment of nothing, then all of it
      const j = k - (boss ? 0 : 0.1), on = sm(0.16, 0.3, j) * (1 - sm(1.04, 1.16, j)), go = clamp((j - 0.2) / 0.82) * (HUES.length - 1.001), h = go | 0; f.tintA = on * 0.88; f.tint = mixHex(HUES[h], HUES[h + 1], sm(0.25, 0.75, go - h));
      set('hYaw', f.G[PI.hYaw] * 0.7); set('sq', 0.13 * on); set('hRoll', Math.sin(T * 43 + f.m) * 0.05 * on); set('hPitch', 0.1 * on); f.hatTo = on * 0.2; if (on > 0.5) out(0.6, 0.34 + Math.sin(T * 50) * 0.02, -0.3);
      if (j > 0.42 && j < 1.08 && rnd() < 0.75) for (let e = -1; e < 2; e += 2) { a.set(e * R * 1.12, HEAD_Y + 0.05, 0).applyMatrix4(f.head.matrixWorld); b.set(e, 0.25, 0).transformDirection(f.head.matrixWorld); const v = rnd(3.4, 2); fling(SP.puff, a.x, a.y, a.z, b.x * v, b.y * v + 0.4, 0.3, rnd(0.2, 0.12), 0.42, -2); }
      if (once(boss ? 1.1 : 1.2)) { f.kick('hPitch', -4); f.kick('sq', -2); for (let i = 0; i < 3; i++) breath(f); }
    } else if (n === 3) { // the cocktail comes back up as sound, and gets full marks
      if (boss) { const up = sm(0.02, 0.4, k) * (1 - sm(0.46, 0.52, k)); set('sq', 0.18 * up); set('hPitch', -0.12 * up); if (once(0.48)) { burp(f); f.kick('hPitch', 3); for (let i = 0; i < 9; i++) fling(i % 3 === 0 ? SP.white : i % 3 === 1 ? SP.bubble : SP.star, f.mouth.x, f.mouth.y - 0.1, f.mouth.z, (i % 2 ? 1 : -1) * rnd(4.4, 2.6), rnd(1.6, -0.4), rnd(-0.3, -1.2), rnd(0.24, 0.12), rnd(1, 0.6), 1); } if (k > 0.48 && k < 0.95) set('hRoll', Math.sin(T * 30) * 0.05); if (k > 1) { grin(); set('hPitch', 0.2); } }
      else { if (k < 0.46) set('hYaw', s * 0.5 * sm(0.1, 0.3, k)); else if (k < 0.8) { set('hYaw', -s * 0.25); set('roll', -s * 0.24); set('hRoll', -s * 0.2); f.set('hx', 0.5); } if (k > 0.76) { inner(0.36, 1.2 + sm(0.76, 0.92, k) * 0.1, -1.08); f.card = sm(0.8, 0.92, k); set('roll', -s * 0.06); } }
    } else { // best friends: a weep, a nap on the shoulder, and up again singing
      const weep = k < 0.52, nap = !weep && k < 0.98; set('x', s * 0.52); if (weep) { out(0.7, 0.3, -0.2); set('roll', s * 0.06); set('hRoll', s * 0.2); set('hPitch', Math.abs(Math.sin(T * 16)) * 0.05); if (rnd() < 0.25) fling(SP.tear, f.mouth.x + s * 0.3, f.mouth.y + 0.2, f.mouth.z, s * rnd(1.4, 0.5), rnd(2, 1), -0.2, rnd(0.1, 0.06), 0.7, 9); }
      else if (nap) { if (boss) { set('x', s * 0.6); set('hYaw', s * 0.3); set('hRoll', -s * 0.16); set('hPitch', -0.06); } else { const g = sm(0.52, 0.68, k); set('x', s * 0.46); set('roll', s * 0.12 * g); set('hRoll', s * 0.44 * g); set('hPitch', -0.1); set('y', 1.0 - 0.13 * g); if (once(0.6) || once(0.76) || once(0.92)) fling(SP.zz, f.crown.x - 0.1, f.crown.y + 0.1, f.crown.z, s * 0.5 * (A.face > 1.2 ? -1 : 1), 0.9, 0, 0.2, 0.8, 0); } }
      else { if (once(0.98)) { f.kick('y', boss ? 1.6 : 3.4); f.kick('sq', 2.4); f.tShock = 0; } out(0.72, 0.92 + Math.sin(T * 7) * 0.08, -0.1); set('roll', Math.sin(T * 6) * 0.1); if (k > 1.12) { f.sing = 1; if (rnd() < 0.14) fling(rnd() < 0.5 ? SP.white : SP.blue, f.mouth.x, f.mouth.y, f.mouth.z, s * rnd(1.4, 0.3), rnd(2, 1), -0.3, rnd(0.2, 0.13), 1, -0.4); } }
    }
  }
  const HIC_A = [0.05, 0.68], HIC_B = [0.36, 1.0], HUES = ['#ff5a3c', '#ff2f6a', '#b23cff', '#2f8bff', '#2fd6a0', '#ffd23c', '#ff3c28'];
  function breath(f) { fling(SP.puff, f.mouth.x, f.mouth.y, f.mouth.z - 0.1, (f.leads ? -1 : 1) * rnd(1.3, 0.7), rnd(0.3, -0.1), -0.7, rnd(0.13, 0.08), 0.6, -0.8); }

  // ── what the face does about it ──
  function look(f, S, w, dt) {
    const W = mood(f.W, f.m, w, clock), F = f.F;
    if (f.tGrin < 0.9 && W.wob < 0.6) { const g = 1 - sm(0.5, 0.9, f.tGrin); W.smile = mix(W.smile, 1.25, g); W.open = Math.max(W.open, 0.8 * g); W.wide = Math.max(W.wide, 1.12 * g); W.browL += 0.4 * g; W.browR += 0.4 * g; }
    if (!S.player.onGround && S.mode !== 'title' && (S.player.floating || S.player.flying)) { W.open = Math.max(W.open, 1.05); W.smile = Math.max(W.smile, 1.1); W.wide = 1.2; W.pout = 0; W.wob *= 0.3; W.browL += 0.4; W.browR += 0.4; }
    if (f.sing) { const o = 0.35 + 0.65 * Math.abs(Math.sin(clock * 5.8 + f.m * 0.8)); W.open = o; W.pout = 0.35 * (Math.sin(clock * 2.9 + f.m) > 0.3 ? 1 : 0); W.smile = Math.max(W.smile, 0.7); W.tongue *= 0.3; W.wob *= 0.4; if (Math.sin(clock * 1.45 + f.m * 2) > 0.45) W.joy = 1; }
    if (f.drink) { W.pout = 1; W.open = 0.3; W.joy = 1; W.tongue = 0; W.wob = 0; }
    if (f.tSigh < 0.85) { W.joy = 1; W.smile = 0.9; W.open = 0.35; W.pout = f.tSigh < 0.45 ? 0.6 : 0; W.blush += 0.3; }
    if (f.tShock < 0.75 && A.tHurt < 1.5) { if (f.leads) { W.lidL = W.lidR = W.low = 0; W.size = 0.55; W.pout = 0.7; W.open = 0.9; W.browL = W.browR = 1.4; W.tongue = 0; } else { W.wince = 1; W.smile = -0.7; W.open = 0.9; W.pout = 0; W.wide = 1.1; } }
    if (f.tHic < 0.36) { W.pout = 0.75; W.open = 0.5; W.lidL = W.lidR = W.low = 0; W.size = 0.6; W.browL = W.browR = 1.5; W.tongue = 0; W.puff = 1; W.wob = 0; W.joy = 0; }
    if (f.tBurp < 0.8) { const k = f.tBurp; W.puff = k < 0.18 ? 1 : 0; W.pout = k < 0.18 ? 1 : 0.55; W.open = k < 0.18 ? 0.05 : 1.15; W.wob = k < 0.18 ? 0 : 0.7; W.joy = k > 0.18 ? 0 : 1; W.lidL = W.lidR = 0.45; W.tongue = 0; W.smile = 0; if (k > 0.18 && k < 0.6 && rnd() < 0.55) fling(SP.bubble, f.mouth.x, f.mouth.y, f.mouth.z, (f.leads ? -1 : 1) * rnd(1.9, 0.5), rnd(1.3, 0.1), (A.face > 1 ? 1 : -1) * rnd(1.2, 0.4), rnd(0.15, 0.05), rnd(1.3, 0.7), -0.7); }
    if (S.mode === 'end') { W.green = 0; W.sick *= 0.3; W.spiral *= f.m ? 1 : 0.0; W.stars *= 0.6; W.blush = 1; W.lidL *= 0.4; W.lidR *= 0.4; W.tongue *= 0.3; }
    if (f.gag >= 0) gagFace(f, W, f.gag, f.gk);
    const k = f.first ? 1 : ease(20, dt); f.first = false; for (const n of FK) F[n] = n === 'lidL' || n === 'lidR' || n === 'lookX' || n === 'lookY' || n === 'wince' || n === 'joy' ? W[n] : F[n] + (W[n] - F[n]) * k;
    const skin = f.tintA > 0.01 ? mixHex(skinOf(f.L, F), f.tint, f.tintA) : skinOf(f.L, F), U_ = f.mt.uniforms; U_.uSkin.value.set(skin); U_.uNose.value.set(mixHex(mixHex(f.L.skin, '#ff7a66', 0.45), '#ff1f3f', F.red * 0.9));
    // paint it, if anybody can see it
    a.set(0, 0, -1).transformDirection(f.head.matrixWorld); b.setFromMatrixPosition(f.head.matrixWorld); if (camera) b.subVectors(camera.position, b).normalize(); const seen = !camera || a.dot(b) > -0.25;
    if (!seen || clock - f.painted < (q === 'low' ? 0.07 : 0.03) && clock >= f.painted) return; f.painted = clock;
    const g = f.face.getContext('2d'), n = f.face.width, z = n / 2.12; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = skin; g.fillRect(0, 0, n, n); g.setTransform(z, 0, 0, z, n / 2, n / 2); features(g, f.L, F, clock, f.m, skin); f.faceTex.needsUpdate = true;
  }

  // what the last glass did, on the face
  function gagFace(f, W, n, k) {
    const boss = f.leads;
    if (n === 0) { W.foam = 1 - sm(1.45, 1.6, k); W.tongue = 0; if (k > 0.3) { W.joy = k > 1 ? 1 : 0; W.smile = 1.15; W.open = 0.7; W.pout = 0; W.low = 0.3; W.lidL = W.lidR = 0; W.browL = W.browR = 0.9; } }
    else if (n === 1) { if (f.tHic >= 0.36 && k < 1.26) { W.wob = 0; W.open = 0.04; W.tongue = 0; W.smile = 0.5; W.wide = 0.7; W.puff = 0.9; W.size = 0.8; W.browL = boss ? 1.2 : 0; W.browR = boss ? 0 : 1.2; } else if (k >= 1.26) { W.joy = 1; W.open = 1; } }
    else if (n === 2) { const j = k - (boss ? 0 : 0.1); W.lidL = W.lidR = W.low = 0; W.spiral = 0; W.green = 0; W.sick = 0; W.apart = 0; W.lookX = W.lookY = 0; if (j < 0.2) { W.open = 0; W.smile = 0.1; W.wide = 0.5; W.wob = 0; W.tongue = 0; W.size = 0.85; W.browL = W.browR = 0.5; } else if (j < 1.1) { W.size = 0.42; W.puff = 1; W.pout = 0.3; W.open = 0.1; W.wide = 0.9; W.wob = 1.3; W.tongue = 0; W.smile = 0; W.browL = W.browR = 1.5; W.worry = 1; W.sweat = 1; W.weep = 0; } else { W.tongue = 1; W.open = 1.1; W.smile = 1.1; W.joy = 0; W.lidL = W.lidR = 0.4; W.wob = 0; } }
    else if (n === 3) {
      W.green *= 0.5;
      if (boss) { if (k < 0.48) { W.puff = 1; W.pout = 0.9; W.open = 0.04; W.wob = 0; W.tongue = 0; W.spiral = 0; W.size = 0.55; W.lidL = W.lidR = W.low = 0; W.browL = W.browR = 1.5; W.green = 0.6; } else if (k > 0.98) { W.wob = 0; W.smile = 1.3; W.open = 0.55; W.joy = 1; W.green = 0; } else { W.open = 1.35; W.pout = 0.3; W.wide = 1.2; W.wince = 1; } }
      else if (k < 0.46) { W.spiral = 0; W.wob = 0; W.smile = -0.6; W.open = 0.12; W.size = 0.7; W.worry = 1; W.browL = W.browR = 1; W.lidL = W.lidR = 0; W.tongue = 0; } else if (k < 0.8) { W.wince = 1; W.smile = -0.9; W.open = 0.7; W.tongue = 0; } else { W.spiral = 0; W.wob = 0; W.lidL = W.lidR = 0.42; W.smile = 0.75; W.open = 0; W.skew = -0.5; W.tongue = 0; W.size = 0.95; W.browL = 1.3; W.browR = 0.1; W.green = 0; }
    } else {
      W.spiral = 0; W.green = 0; W.sick = 0.4; W.stars = k < 0.98 ? 0 : 1; W.tongue = 0; W.lidL = W.lidR = 0; W.apart = 0;
      if (k < 0.52) { W.weep = sm(0, 0.14, k); W.worry = 1.3; W.browL = W.browR = 1; W.smile = 0.5; W.open = 0.45; W.wob = 0.9; W.size = 1.3; W.low = 0.12; W.lookY = -0.5; W.blush = 1; }
      else if (k < 0.98) { if (boss) { W.weep = 0.35 * (1 - sm(0.52, 0.8, k)); W.smile = 0.9; W.open = 0; W.skew = 0; W.wob = 0; W.lidL = W.lidR = 0.25; W.size = 1.1; W.worry = 0.8; W.lookX = f.m ? 0.9 : -0.9; W.lookY = 0.3; } else { W.lidL = W.lidR = 1; W.low = 0; W.smile = 0.35; W.wob = 0; W.pout = 0.75; W.open = 0.12 + Math.abs(Math.sin(k * 9)) * 0.3; W.browL = W.browR = 0.2; } }
      else if (k < 1.12) { W.size = 0.5; W.open = 0.9; W.pout = 0.5; W.browL = W.browR = 1.5; W.wince = 0; W.joy = 0; }
    }
  }

  function bodies(f, dt, steps) {
    f.hatUp += ((f.hatTo || 0) - f.hatUp) * ease(18, dt);
    const X = f.X, V = f.V, G = f.G; if (f.first) X.set(G);
    for (let s = 0, h = dt / steps; s < steps; s++) for (let i = 0; i < X.length; i++) { const k = SPR[i][0], z = SPR[i][1]; V[i] += (k * (G[i] - X[i]) - 2 * z * Math.sqrt(k) * V[i]) * h; X[i] += V[i] * h; }
    const sq = clamp(f.get('sq'), -0.28, 0.2); f.hips.position.set(f.get('x'), f.get('y'), f.get('z')); f.hips.rotation.set(f.get('tx'), f.get('yaw'), f.get('tz'), 'YXZ');
    f.chest.rotation.set(-f.get('pitch'), f.get('yaw') * 0.25, f.get('roll'), 'YXZ'); f.chest.scale.set(1 - sq * 0.4, 1 + sq, 1 - sq * 0.4); f.head.rotation.set(f.get('pitch') * 0.7 + f.get('hPitch'), f.get('hYaw'), f.get('hRoll'), 'YXZ'); f.head.scale.set(1 - sq * 0.35, 1 + sq * 0.7, 1 - sq * 0.35);
    f.hat.position.copy(f.hatAt); f.hat.position.x += clamp(f.get('hx'), -0.25, 0.25) * 0.4; f.hat.position.z += clamp(f.get('hz'), -0.3, 0.3) * 0.25; f.hat.position.y += f.hatUp * (1 + Math.sin(clock * 38) * 0.3) - Math.abs(clamp(f.get('hx'), -0.25, 0.25)) * 0.1; f.hat.rotation.set(f.get('hz'), 0, f.get('hx'));
  }
  function limbs(f) {
    const bn = f.bones, ch = f.chest.matrixWorld, hp = f.hips.matrixWorld, F = f.F, Y = R * f.L.head[1], trail = clamp(f.get('trail')), side = A.side;
    bn[B.hips].copy(hp); bn[B.chest].copy(ch); bn[B.head].copy(f.head.matrixWorld); bn[B.hat].copy(f.hat.matrixWorld);
    f.mouth.set(0, HEAD_Y - Y * 0.4, -R * 1.16).applyMatrix4(f.head.matrixWorld); f.crown.set(0, HEAD_Y + Y, 0).applyMatrix4(f.head.matrixWorld);
    // the tongue
    tongueAt(F, f.m, TP); const l = F.tongue; if (l > 0.05) { const tz = -Math.sqrt(Math.max(0.05, 1 - TP.x * TP.x * 0.9 - TP.y * TP.y * 0.82)) * R * 0.97; M.compose(a.set(-TP.x * R * f.L.head[0], HEAD_Y - TP.y * Y, tz), q1.setFromEuler(te.set(-0.25 - Math.max(0, f.V[PI.y]) * 0.1, 0, (f.m ? -1 : 1) * 0.16 + Math.sin(clock * 3.1 + f.m) * 0.12)), b.set(1, 0.35 + l * 0.75, 1)); bn[B.tongue].multiplyMatrices(f.head.matrixWorld, M); } else bn[B.tongue].makeScale(0, 0, 0);
    for (let s = -1; s < 2; s += 2) {
      const lf = s < 0;
      a.set(s * 0.15, 0.0, -0.06).applyMatrix4(hp); const ride = f.leads ? 0.19 : 0.37, swing = Math.sin(clock * 3.3 + s * 1.2 + f.m * 2) * 0.05 * side, sx = f.leads ? -1 : 1;
      b.set(mix(s * ride + (f.leads ? -0.08 : 0.1), sx * 0.425 + s * 0.17, side), mix(0.5, 0.52 + swing, side), mix(f.leads ? -0.98 : 0.26, -1.04 - swing, side)).applyMatrix4(body.matrixWorld); c.set(s * 0.17, -0.42, 0.22 + Math.sin(clock * 15 + s) * 0.1).applyMatrix4(hp); b.lerp(c, trail);
      hv.set(s * 0.45, 0.8, -0.5).transformDirection(body.matrixWorld); limb(bn, a, b, LEG, hv, lf ? B.lLU : B.lRU, lf ? B.lLL : B.lRL, 1.4);
      q1.setFromRotationMatrix(M.extractRotation(trail > 0.5 ? hp : body.matrixWorld)); q2.setFromEuler(te.set(trail * -0.9 + 0.25 * side, -s * 0.2, 0)); q1.multiply(q2); bn[lf ? B.footL : B.footR].compose(b, q1, c.setScalar(unit));
      const H = lf ? f.handL : f.handR, aim = lf ? f.aimL : f.aimR, g = clamp(f.get(lf ? 'gl' : 'gr')); a.set(s * 0.29, 0.43, 0).applyMatrix4(ch); b.set(f.get(lf ? 'lx' : 'rx'), f.get(lf ? 'ly' : 'ry'), f.get(lf ? 'lz' : 'rz')).applyMatrix4(ch);
      if (g > 0.001) { c.copy(aim); if (!(lf ? f.aimLWorld : f.aimRWorld)) c.applyMatrix4(body.matrixWorld); b.lerp(c, g); }
      hv.set(s * 0.8, -0.6, 0.35).transformDirection(ch); limb(bn, a, b, ARM, hv, lf ? B.aLU : B.aRU, lf ? B.aLL : B.aRL, side > 0.5 ? 2 : 1.42); H.copy(b); q1.setFromRotationMatrix(M.extractRotation(bn[lf ? B.aLL : B.aRL])); q2.setFromRotationMatrix(M.extractRotation(ch)); q2.multiply(q1.setFromEuler(te.set(b.y > a.y ? 0 : 0.5, 0, s * 0.3))); bn[lf ? B.handL : B.handR].compose(b, q2, c.setScalar(unit));
    }
    // what is in his hand: upright, more or less, until it is at his lips
    const H = glassAt(f), sip = clamp(f.get('sip')), T = clock, U_ = f.mt.uniforms; q1.setFromRotationMatrix(M.extractRotation(ch)); te.setFromQuaternion(q1, 'YXZ'); te.x *= 0.25; te.z = te.z * 0.4 + (f.leads ? 1 : -1) * 0.06 + (f.cane ? Math.sin(T * 7.2) * 0.45 : Math.sin(T * 3.1) * 0.05); q1.setFromEuler(te); q2.setFromRotationMatrix(M.extractRotation(f.head.matrixWorld)); q2.multiply(fwd.setFromEuler(te.set(1.02, 0, 0))); q1.slerp(q2, sip);
    a.set(0, 0.06, -0.09).applyQuaternion(q1).multiplyScalar(unit).add(H); bn[B.glass].compose(a, q1, c.setScalar(unit * (f.cane ? 1 : 1.12))); U_.uGlass.value = f.cane ? -1 : glass; U_.uCane.value = f.cane ? 1 : 0;
  }
  const fwd = new THREE.Quaternion();

  function ribbon(f, S, dt) {
    const rb = f.rib, m = f.m, s = m ? 1 : -1, tied = A.tHurt > 0.16 && A.tHurt < 1.3 && !f.leads, w = 5 + S.speed * 30, h = Math.min(dt, 0.04) / 2, T = clock, back = A.face > 1.2 ? -1 : 1, puller = fr[lead]; let len = 0.098 * unit; // off his neck, to the side, clear of his name
    a.set(s * 0.17, 0.6, m ? 0.12 : 0.17).applyMatrix4(f.chest.matrixWorld); if (!f.ribOn || rb[0].p.distanceToSquared(a) > 9) { for (let i = 0; i < RN; i++) { rb[i].p.set(a.x + i * 0.04 * s, a.y, a.z + i * 0.06); rb[i].o.copy(rb[i].p); } f.ribOn = true; }
    if (tied) len = Math.max(len * 0.6, a.distanceTo(puller.handR) / (RN - 1));
    for (let n = 0; n < 2; n++) {
      rb[0].p.copy(a);
      for (let i = 1; i < RN; i++) { const k = rb[i], u = i / RN, vx = (k.p.x - k.o.x) * 0.95, vy = (k.p.y - k.o.y) * 0.95, vz = (k.p.z - k.o.z) * 0.95, g = Math.sin(T * 7.5 - i * 0.62 + m * 2) * u, g2 = Math.sin(T * 5.1 - i * 0.5 + m); k.o.copy(k.p); k.p.x += vx + (g * 26 + s * 15 * back * (1 - u * 0.3)) * h * h; k.p.y += vy + (g2 * u * 17 + 5.5 - u * 2) * h * h; k.p.z += vz + w * 0.8 * back * h * h; }
      for (let it = 0; it < 6; it++) { if (tied) rb[RN - 1].p.copy(puller.handR); for (let i = 1; i < RN; i++) { const p0 = rb[i - 1].p, p1 = rb[i].p; b.subVectors(p1, p0); const l = b.length() || 1e-4, k = (l - len) / l; if (i > 1) { p0.addScaledVector(b, k * 0.5); p1.addScaledVector(b, -k * 0.5); } else p1.addScaledVector(b, -k); } }
    }
    for (let i = 0; i < RN; i++) { const p = rb[i].p, o = (m * RN + i) * 2; b.subVectors(rb[Math.min(RN - 1, i + 1)].p, rb[Math.max(0, i - 1)].p).normalize(); for (let j = 0; j < 2; j++) { rP.setXYZ(o + j, p.x, p.y, p.z); rT.setXYZ(o + j, b.x, b.y, b.z); } }
  }

  function air(dt) {
    sn = 0;
    for (let i = 0; i < pn; i++) {
      const o = i * SK; pd[o + 7] -= dt; if (pd[o + 7] <= 0) { pn--; if (i < pn) pd.copyWithin(o, pn * SK, pn * SK + SK); i--; continue; }
      pd[o + 4] -= pd[o + 9] * dt; pd[o] += pd[o + 3] * dt; pd[o + 1] += pd[o + 4] * dt; pd[o + 2] += pd[o + 5] * dt; pd[o + 10] += pd[o + 11] * dt; const u = 1 - pd[o + 7] / pd[o + 8], ty = pd[o + 12]; show(ty, pd[o], pd[o + 1], pd[o + 2], pd[o + 6] * unit * (ty === SP.flash ? 0.6 + u : sm(0, 0.12, u) * (1 - sm(0.82, 1, u) * 0.6)), pd[o + 10], ty === SP.flash ? 1 : 1 - sm(0.75, 1, u), ty === SP.card ? Math.cos(clock * 9 + i) : 1);
    }
    for (const f of both) if (f.card > 0.02) { const h = f.leads ? f.handR : f.handL; show(SP.ten, h.x, h.y + 0.2 * unit, h.z - 0.14 * unit, 0.34 * unit * f.card, Math.sin(clock * 5) * 0.08, 1); }
    for (const f of both) if (f.F.stars > 0.05) for (let i = 0, n = q === 'low' ? 4 : 6; i < n; i++) { const w = clock * 2.2 + i / n * TAU + f.m, r = 0.62 * unit; show(i % 2 ? (f.m ? SP.white : SP.blue) : SP.star, f.crown.x + Math.cos(w) * r, f.crown.y + (0.05 + Math.sin(w * 2 + i) * 0.05) * unit, f.crown.z + Math.sin(w) * r * 0.8, (i % 2 ? 0.17 : 0.13) * unit * Math.min(1, f.F.stars * 1.2), i % 2 ? Math.sin(w * 3) * 0.25 : w, 1); }
    sg.instanceCount = sn; sprites.visible = sn > 0; sA.needsUpdate = sB.needsUpdate = true;
  }

  const focus = { x: 0, y: 2, z: 0 }, eye = new V3();
  function update(S) {
    const dt = clamp(S.dt || 0, 0, 0.05), P = S.player, steps = Math.max(1, Math.min(4, Math.ceil(dt / 0.012))); clock = S.t || 0; U.uT.value = clock; U.uFlash.value = Math.max(0, U.uFlash.value - dt * 6);
    if (S.lead) lead = S.lead; const w = S.woozy || 0; glass = GLASSES.indexOf(GLASSES[clamp((S.wave || 1) - 1, 0, 5)]); for (const f of both) f.leads = f.who === lead; const boss = fr[lead], mate = boss === both[0] ? both[1] : both[0];
    if (A.mode !== S.mode) { A.mode = S.mode; if (S.mode === 'toast') A.tToast = 0; }
    for (const n of ['tHurt', 'tWash', 'tDuck', 'tLand', 'tCheer']) A[n] += dt; if (S.mode === 'toast' && S.toast >= 0) A.tToast = S.toast * 3.4; A.air = P.flying ? A.air + dt : 0;
    const tall = camera ? camera.aspect < 1 : false; unit = tall ? 1.18 : 1.06;

    // the sledge on the water
    const nx = place(wp, P.lane, PLAYER_DEPTH, 0).x, h = heightAt(S.rows, P.lane, PLAYER_DEPTH), first = !A.init; if (first) { A.x = nx; A.y = h; A.init = true; }
    const vx = clamp((nx - A.x) / Math.max(dt, 0.001), -14, 14); A.vx += (vx - A.vx) * ease(14, dt); A.x = nx; A.y += (h - A.y) * ease(P.onGround ? 22 : 8, dt);
    const want = clamp((P.input || 0) * 0.55 + A.vx * 0.075, -1, 1); A.lean += (want - A.lean) * ease(11, dt); const L = A.lean, wob = Math.sin(clock * 1.7) * w * 0.07 * calm;
    const show_ = S.mode === 'title' || S.mode === 'toast' || S.mode === 'end' && S.end > 0.35; A.side += ((show_ ? 1 : 0) - A.side) * ease(show_ ? 9 : 6, dt); if (first) A.side = show_ ? 1 : 0;
    // nobody playing: they turn round, unless the camera has come round already
    const turned = S.mode === 'title' && camera && camera.position.z > 1.5; A.face += ((turned ? Math.PI - 0.28 : 0) - A.face) * (first ? 1 : ease(4, dt));
    const sx = (heightAt(S.rows, P.lane + 0.4, PLAYER_DEPTH) - heightAt(S.rows, P.lane - 0.4, PLAYER_DEPTH)) / (0.8 * LANE_W), sz = (heightAt(S.rows, P.lane, PLAYER_DEPTH - 0.018) - heightAt(S.rows, P.lane, PLAYER_DEPTH + 0.018)) / (0.036 * K), fl = clamp(A.side), G = A.G, vz = P.vz || 0;
    G[0] = -L * 0.42 * (1 - fl * 0.6) + (P.onGround ? clamp(sx, -0.5, 0.5) * 0.55 : -L * 0.2) + wob; G[1] = P.onGround ? clamp(sz, -0.45, 0.45) * 0.8 + 0.02 : clamp(vz * 0.02, -0.26, 0.42); G[2] = -L * 0.34 + wob * 0.6; G[3] = 0; G[4] = Math.sin(clock * 4.1) * 0.02;
    if (P.flying && A.side < 0.5) G[1] = 0.12 + Math.sin(clock * 3) * 0.08;
    for (let s = 0, hd = dt / steps; s < steps; s++) for (let i = 0; i < G.length; i++) { const k = BSP[i][0]; A.V[i] += (k * (G[i] - A.X[i]) - 2 * BSP[i][1] * Math.sqrt(k) * A.V[i]) * hd; A.X[i] += A.V[i] * hd; }
    // thrown over the bar: once round, flat, so that you meet them on the way
    const round = P.flying && S.mode === 'play' && calm === 1 ? sm(0.15, 1.3, A.air) * TAU : 0, sq = clamp(A.X[3], -0.2, 0.16);
    root.position.set(A.x, A.y + (P.up || 0) * big.up, 0); root.rotation.y = A.face; root.scale.setScalar(unit); spin.rotation.set(0, round, 0); body.position.y = -PIVOT + A.X[4]; body.rotation.set(A.X[1], A.X[2], A.X[0], 'YXZ'); body.scale.set(1 - sq * 0.3, 1 + sq, 1 - sq * 0.3);
    // the light comes from wherever you can see it
    const front = camera && camera.position.z < -0.5 ? 1 : 0; sunSide += (front - sunSide) * (first ? 1 : ease(5, dt)); U.uSun.value.set(mix(-0.45, 0.4, sunSide), 0.78, mix(0.55, -0.62, sunSide)).normalize();

    events(S);
    const acc = clamp((A.vx - A.pvx) / Math.max(dt, 0.004), -60, 60), va = clamp((vz - A.vy) / Math.max(dt, 0.004), -120, 120); A.pvx = A.vx; A.vy = vz;
    for (const f of both) {
      f.aimLWorld = f.aimRWorld = false; f.set('hx', acc * 0.006 + A.vx * 0.02); f.set('hz', 0.1 + S.speed * 0.4 + clamp(va * -0.002, -0.2, 0.2));
      f.nextHic -= dt; if (f.nextHic < 0) { f.nextHic = rnd(7, 3.6) - w * 1.5; if (w > 0.45 && A.tHurt > 2 && S.mode !== 'toast') hiccup(f, 0.8); }
      pose(f, S, f === boss ? mate : boss, w, dt);
    }
    root.updateMatrixWorld(true); for (const f of both) bodies(f, dt, steps); root.updateMatrixWorld(true);
    if (first) for (const f of both) f.first = true;
    for (const f of both) { limbs(f); look(f, S, w, dt); }
    for (const f of both) ribbon(f, S, dt); rP.needsUpdate = rT.needsUpdate = true;
    sb[0].copy(body.matrixWorld); sb[1].copy(body.matrixWorld);
    air(dt);
    a.set(0, HEAD_Y, 0).applyMatrix4(fr.ari.head.matrixWorld); b.set(0, HEAD_Y, 0).applyMatrix4(fr.markus.head.matrixWorld); a.add(b).multiplyScalar(0.5).sub(root.position); eye.lerp(a, first ? 1 : ease(7, dt)); focus.x = root.position.x + eye.x; focus.y = root.position.y + eye.y; focus.z = root.position.z + eye.z;   // steady: the camera must not hiccup too
  }
  function setQuality(v) { if (v === q) return; q = v; fine = q === 'low' ? 0.44 : 0.78; sledge.geometry.dispose(); sledge.geometry = sledgeGeo(); for (const f of both) { f.mesh.geometry.dispose(); f.mesh.geometry = friendGeo(f.L, f.m); f.faceTex.dispose(); f.face.width = f.face.height = faceSize(); f.painted = -9; } }
  return { update, setQuality, portrait, focus, group, debug: { A, fr, hiccup, burp } };
}
