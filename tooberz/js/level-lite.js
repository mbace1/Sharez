// A World Tour level in Compatible 3D: the same part lists as level-look.js, as flat polygons.
import { where, parts as sheet } from './ghost.js?v=58';
import { placed, quat, qmul, turn } from './parts.js?v=58';

const BOX = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], BOX_F = [[0, 3, 2, 1], [4, 5, 6, 7], [0, 4, 7, 3], [1, 2, 6, 5], [3, 7, 6, 2], [0, 1, 5, 4]];
const OCT = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1], [0, -1, 0]], OCT_F = [[0, 2, 1], [0, 3, 2], [0, 4, 3], [0, 1, 4], [5, 1, 2], [5, 2, 3], [5, 3, 4], [5, 4, 1]];
const PYR = [[-.8, -1, -.8], [.8, -1, -.8], [.8, -1, .8], [-.8, -1, .8], [0, 1, 0]], PYR_F = [[3, 2, 4], [2, 1, 4], [1, 0, 4], [0, 3, 4]];
const TUBE = [], TUBE_F = [];
for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; TUBE.push([Math.cos(a), -1, Math.sin(a)], [Math.cos(a), 1, Math.sin(a)]); const j = (i + 1) % 6; TUBE_F.push([i * 2, i * 2 + 1, j * 2 + 1, j * 2]); }
TUBE_F.push([11, 9, 7, 5, 3, 1]);
const MESH = { box: [BOX, BOX_F], sign: [BOX, BOX_F], ball: [OCT, OCT_F], cone: [PYR, PYR_F], cyl: [TUBE, TUBE_F] };
const LIN = new Map(), lin = h => { let v = LIN.get(h); if (!v) { const c = h || '#c9c9c9', n = parseInt(c.length === 4 ? c[1] + c[1] + c[2] + c[2] + c[3] + c[3] : c.slice(1), 16); LIN.set(h, v = [n >> 16 & 255, n >> 8 & 255, n & 255].map(k => ((k / 255 + .055) / 1.055) ** 2.4)); } return v; };

/** the colour of the ground d metres from the water, as light */
export const paint = (R, s, d, h, side) => lin(R.level.ground(s, d, h, side));

// the hour, on a painted thing: its own colour, the light's, and the haze it stands in
const SEEN = new Map();
function lit(v, c, depth, glow) {
  const D = v.day, f = Math.round(Math.max(0, Math.min(.92, (depth - D.fn) / (D.ff - D.fn))) * 8) / 8, key = c + f + (glow ? 'g' : '') + v.hour;
  let out = SEEN.get(key); if (out) return out;
  const k = lin(c), a = [0, 1, 2].map(i => { const l = glow ? 1.15 : (D.sun[i] * D.si * .16 + (D.h1[i] * .6 + D.h2[i] * .4) * D.hi * .5) * D.exp; const x = Math.min(1, k[i] * l) * (1 - f) + D.fog[i] * f; return Math.round(255 * (1.055 * Math.min(1, x) ** (1 / 2.4) - .055)); });
  if (SEEN.size > 6000) SEEN.clear();
  SEEN.set(key, out = '#' + a.map(x => Math.max(0, x).toString(16).padStart(2, '0')).join('')); return out;
}
function thing(v, parts, x, y, z, q, k = 1, far = 0, sea = -1e9) {
  for (const p of parts) {
    if (p.hide || far && Math.max(p.sx, p.sy, p.sz) * k < far) continue;
    const o = turn(q, p.x * k, p.y * k, p.z * k), [pts, faces] = MESH[p.k] || MESH.box, X = x + o.x, Y = y + o.y, Z = z + o.z, depth = v.camera.z - Z; if (Y < sea) continue;          // under the water: painted water cannot cover it
    v.mesh(pts, faces, X, Y, Z, p.sx * k, p.sy * k, p.sz * k, lit(v, p.c, depth, p.glow), qmul(q, p.q));
    if (p.k === 'sign') { const c = turn(q, 0, 0, p.sz * k + .1), t = v.toScreen(X + c.x, Y + c.y, Z + c.z), size = v.focal * Math.min(p.sy * 1.4, p.sx * 2.6 / p.text.length) * k / t.depth; if (t.on && size > 6 && c.z > 0) v.labels.push({ p: t, size, text: p.text, max: 60, ink: p.ink }); }
  }
}
/** your own best run, going by (ghost.js) */
export function haunt(v) {
  const { sim, ghostRun: g } = v; if (!g || v.ghostOff || sim.time > g.time + 1 || sim.phase === 'done') return;
  const q = where(g, sim.time), x = sim.river.cx(q.s) + q.u, z = -q.s, me = sim.tubers[0].rider.translation(); if (Math.hypot(me.x - x, me.z - z) < 1.5) return;
  thing(v, sheet, x, sim.water.height(x, z) + Math.max(-.1, q.h) - .3, z, quat(0, Math.atan2(me.x - x, me.z - z), 0));
}
export function dress(v) {
  const { sim } = v, R = sim.river, D = placed(R), s0 = -v.camera.z, W = sim.water; v.hour = Math.round(s0 / 12);
  for (const kind of D.kinds) for (let i = 0; i < kind.list.length; i++) {
    const p = kind.list[i], d = p.s - s0; if (d < 1 || d > (kind.low ? 26 : 74) || d > 40 && i % 2) continue;
    thing(v, kind.parts, p.x, p.y, p.z, quat(0, p.yaw, 0), p.k, d > 34 ? .3 : 0);
  }
  for (const m of D.marks) { const d = m.s - s0; if (d > -8 && d < 92 + (m.reach || 0)) thing(v, m.parts, m.x, m.y, m.z, quat(0, m.yaw, 0), m.k, d > 45 ? .22 : 0); }
  for (const p of sim.pieces.list) if (!p.done) for (const b of p.bodies) { const d = -b.at.z - s0; if (d > -8 && d < 95) thing(v, b.parts, b.at.x, b.at.y, b.at.z, b.q, 1, d > 50 ? .2 : 0, R.surfY(-b.at.z) - .5); }
  for (const D of sim.pieces.party?.doors || []) for (const b of D.leaves) { const d = -b.at.z - s0; if (d > -8 && d < 95) thing(v, b.parts, b.at.x, b.at.y, b.at.z, b.q, 1, 0, R.surfY(-b.at.z) - .5); }
  for (const r of sim.pieces.rafts) { const d = r.home - s0; if (r.gone || d < -8 || d > 85) continue; const b = r.body, p = b ? b.translation() : { x: r.x, y: W.height(r.x, r.z) + .1, z: r.z }; thing(v, r.parts, p.x, p.y, p.z, b ? b.rotation() : quat(0, r.turn, 0), 1, d > 30 ? .2 : 0); }
}
