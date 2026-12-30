// The radar picture: a real map, some real-looking traffic, one dot that is not answering.
// 3200 × 1940 units, of which a phone sees the middle. Drawn at whatever size is asked for.
import MAP from '../map.js?v=1';
import { PLACES } from './sim.js?v=1';
export const RW = 3200, RH = 1940; const K = 238, k0 = 0.4818, P = (a, b) => [1640 + (a - 30.75) * K * k0, 960 - (b - 61.35) * K];
export const X0 = P(34.1, 0)[0], X1 = P(28.35, 0)[0], Y0 = P(0, 61.45)[1], AREAS = PLACES.map((p) => P(...p.at)), YS = AREAS.map((a) => a[1] - Y0);
const PLANES = [[25.9, 60.45, 0.4, 'FIN 812', '110'], [29.6, 63.1, 2.2, 'AY 437', '340'], [31.6, 63.9, 5.6, 'SAS 72', '370'], [30.0, 59.6, 1, 'KLM 9', '280'], [33.6, 62.8, 4, 'AFL 1301', '330'], [37.4, 61.4, 3.6, 'AY 6', '390'], [22.4, 62.2, 0.9, 'FIN 5', '360'], [33.9, 59.7, 5.2, 'BAW 17', '310']];
let base = null;
function coast() {
  base = document.createElement('canvas'); base.width = RW; base.height = RH; const g = base.getContext('2d', { alpha: false }); g.fillStyle = '#04090c'; g.fillRect(0, 0, RW, RH);
  const lay = (rs, f, s, w) => { for (const q of rs || []) { g.beginPath(); for (let i = 0; i < q.length; i += 2) g.lineTo(...P(q[i], q[i + 1])); g.closePath(); g.fillStyle = f; g.fill(); g.strokeStyle = s; g.lineWidth = w; g.stroke(); } };
  for (const k of Object.keys(MAP)) if (k !== 'lakes') lay(MAP[k], k === 'Finland' ? '#0d181e' : '#0a1115', k === 'Finland' ? '#4a6d7d' : '#22333c', k === 'Finland' ? 2.5 : 1.6); lay(MAP.lakes, '#04090c', '#1b2d36', 1.2);
}
/** o: { t, x, y, way, status, no, seen: [names], near, also } */
export function drawRadar(g, o) {
  if (!base) coast(); const [lx, ly] = P(31.5, 60.85), { t } = o; g.globalAlpha = 1; g.drawImage(base, 0, 0); g.lineWidth = 1.6; for (let i = 1; i < 13; i++) { g.strokeStyle = `rgba(130,185,205,${0.2 - i * 0.013})`; g.beginPath(); g.arc(lx, ly, i * 150, 0, 7); g.stroke(); }
  const sw = t * 1.15 - 1.2; g.save(); g.translate(lx, ly); g.rotate(sw); if (g.createConicGradient) { const q = g.createConicGradient(0, 0, 0); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(0.86, 'rgba(140,220,235,0)'); q.addColorStop(0.999, 'rgba(140,220,235,.2)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 2300, 5.4, 6.2832); g.fill(); } g.strokeStyle = 'rgba(170,235,245,.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(2300, 0); g.stroke(); g.restore();
  const tx = (x, y, l, c, s) => { g.fillStyle = c; g.font = `${s}px Mono`; l.forEach((q, i) => g.fillText(q, x, y + i * s * 1.3)); };
  for (const [a, b, h, n, f] of PLANES) { let [x, y] = P(a, b); x += Math.cos(h) * t * 4; y += Math.sin(h) * t * 4; const s = ((sw - Math.atan2(y - ly, x - lx)) % 6.283 + 6.283) % 6.283, c = `rgba(150,195,210,${0.42 + 0.5 * Math.exp(-s * 0.9)})`; g.strokeStyle = c; g.lineWidth = 2.4; g.strokeRect(x - 7, y - 7, 14, 14); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(h) * 66, y + Math.sin(h) * 66); g.stroke(); tx(x + 24, y - 28, [n, f], c, 24); }
  AREAS.forEach(([x, y], i) => { const on = o.near === i, k = o.seen[i]; g.save(); g.translate(x, y); g.strokeStyle = on ? '#d7f3fa' : 'rgba(170,215,228,.7)'; g.lineWidth = on ? 4 : 2.6; g.setLineDash([16, 12]); g.lineDashOffset = -t * 14; g.beginPath(); g.ellipse(0, 0, 84, 62, 0, 0, 7); g.stroke(); g.setLineDash([]); if (on) { g.fillStyle = 'rgba(170,225,240,.09)'; g.fill(); } g.textAlign = 'center'; tx(0, -4, k ? [k, 'SORRY'] : ['EMPTY', 'AREA'], k ? '#ffb091' : on ? '#e6f8fc' : '#9cc3cf', k ? 25 : 30); g.textAlign = 'left'; g.restore(); });
  const O = '#ff7a5c'; const dot = (x, y, w) => { for (let i = 1; i < w.length; i++) { g.strokeStyle = `rgba(255,122,92,${0.75 * (i / w.length) ** 2})`; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(...w[i - 1]); g.lineTo(...w[i]); g.stroke(); } g.shadowColor = '#ff6a48'; g.shadowBlur = 40; g.strokeStyle = g.fillStyle = O; g.lineWidth = 5; g.beginPath(); g.arc(x, y, 20 + 3 * Math.sin(t * 5), 0, 7); g.stroke(); g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill(); g.shadowBlur = 0; };
  const sx = (x) => X0 + (X1 - X0) * x, x = sx(o.x), y = Y0 + o.y; dot(x, y, o.way.slice(-60).map((w) => [sx(w[0]), Y0 + w[1]]).concat([[x, y]]));
  const bx = Math.max(1640 - o.half + 10, Math.min(1640 + o.half - 470, x - 60)), by = y - 150; g.strokeStyle = O; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 8, y - 22); g.lineTo(bx + 40, by); g.lineTo(bx + 400, by); g.stroke(); tx(bx + 44, by - 62, [`MSL ${String(o.no).padStart(4, '0')}`, o.status], '#ff9a80', 38);
  if (o.also) { const f = (q) => [X0 + 20 - q * 46, Y0 - 90 + q * 8]; const p = f(o.also); dot(...p, [f(Math.max(0, o.also - 3)), p]); tx(p[0] - 40, p[1] - 74, [`MSL ${String(o.no + 1).padStart(4, '0')}`, 'ALSO'], '#ff9a80', 34); }
}
