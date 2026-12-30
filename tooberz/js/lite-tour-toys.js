// The tour's toys for the flat renderer (tour-box.js does the real picture): the same shapes and colours as tour-box.js, in flat strips.
import { COLORS } from './palette.js?v=55';
import { strip, spin } from './lite-toys.js?v=55';
const INK = '#2b2229', WOOD = '#c98a45', DOUGH = '#e0a05a', CRUST = '#a8622c', ICING = '#fff6ea', TAU = Math.PI * 2;
export function tourGear(v, t, turn) {
  const it = t.item, sim = v.sim, p = t.rider.translation();
  if (it) { const q = turn.q(t.arms[1].rotation()), o = turn(t.arms[1].translation()), d = spin(q, 0, -1, 0), at = l => ({ x: o.x + d.x * (l + .3), y: o.y + d.y * (l + .3), z: o.z + d.z * (l + .3) });
    if (it.kind === 'fizz' && t.fizz?.phase !== 'jet') { const j = t.fizz ? .1 * Math.sin(v.sim.water.t * 50) : 0; strip(v, at(.05 + j), at(.68 + j), .19, '#ff4d3d'); strip(v, at(.26 + j), at(.48 + j), .2, '#ffffff', .02); strip(v, at(.68 + j), at(.95 + j), .1, '#5ec8ff', .02); }
    if (it.kind === 'brolly' && !t.brolly) { strip(v, at(-.1), at(1.3), .035, WOOD); strip(v, at(.5), at(1.25), .11, '#ff5d8f', .02); strip(v, at(.7), at(.9), .11, '#ffffff', .03); }
    if (it.kind === 'bun') { const c = at(.38); v.mesh(...v.BALL, c.x, c.y, c.z, .38, .26, .38, DOUGH); v.mesh(...v.BALL, c.x, c.y + .12, c.z, .3, .16, .3, ICING); }
    if (it.kind === 'whisk') { strip(v, at(-.05), at(.3), .05, '#8d5a28'); for (let i = 0; i < Math.ceil(it.uses); i++) strip(v, at(.26 + .1 * i), at(.62 + .1 * i), .2 - .02 * i, ['#6fae3a', '#8cc152', '#558b2f', '#6fae3a'][i], .02 + .01 * i); } }
  const B = t.brolly; if (B) { // a fan of eight wedges on the near side of what it stops
    const c = { x: p.x + B.x * 1.25, y: p.y + .75, z: p.z + B.z * 1.25 }, rim = i => { const w = i * TAU / 8, s = Math.cos(w) * 1.15, u = Math.sin(w) * 1.15; return { x: c.x - B.x * .55 - B.z * s - B.x * u * .4, y: c.y + u * .9, z: c.z - B.z * .55 + B.x * s - B.z * u * .4 }; }, own = !t.bot;
    const T = q => v.toScreen(q.x, q.y, q.z), m = T(c); for (let i = 0; i < 8; i++) { const a = T(rim(i)), b = T(rim(i + 1)); if (Math.min(a.depth, b.depth, m.depth) < 1.25) continue; if (own && i % 2) continue; v.faces.push({ d: m.depth - .1, c: i % 2 ? '#fff8ea' : COLORS[t.color % COLORS.length], f: [m, a, b] }); } for (let i = 0; i < 8; i++) strip(v, rim(i), rim(i + 1), .04, INK, .2); strip(v, p, c, .04, WOOD); }
  const f = t.fizz; if (f?.phase === 'jet') { const k = v.sim.water.t; for (let i = 0; i < 4; i++) { const l = 1.2 + i * .75, u = l + .8, y = p.y + .05 + .1 * Math.sin(k * 40 + i); strip(v, { x: p.x - f.x * l, y, z: p.z - f.z * l }, { x: p.x - f.x * u, y, z: p.z - f.z * u }, .16 + .17 * i, i % 2 ? '#ffffff' : '#fff0bd'); } strip(v, { x: p.x - f.x * .6, y: p.y + .1, z: p.z - f.z * .6 }, { x: p.x - f.x * 1.2, y: p.y + .1, z: p.z - f.z * 1.2 }, .19, '#ff4d3d', .1); }
  const P = t.bun; if (P && P.a === t) { const q = P.b.rider.translation(), x = (p.x + q.x) / 2, y = (p.y + q.y) / 2, z = (p.z + q.z) / 2, d = Math.hypot(q.x - p.x, q.z - p.z) || 1, nx = -(q.z - p.z) / d, nz = (q.x - p.x) / d;
    for (let s = -2; s <= 2; s++) { const w = s * .28, a = { x: p.x + (x - p.x) * .5 + nx * w, y: p.y + .1, z: p.z + (z - p.z) * .5 + nz * w }, b = { x: q.x + (x - q.x) * .5 + nx * w, y: q.y + .1, z: q.z + (z - q.z) * .5 + nz * w }, m = { x: x + nx * w, y: y - .1, z: z + nz * w }; strip(v, a, m, .06, ICING, .1); strip(v, m, b, .06, ICING, .1); }
    v.mesh(...v.BALL, x, y + .2, z, .5, .3, .5, DOUGH); v.mesh(...v.BALL, x, y + .36, z, .38, .18, .38, ICING); }
}
/** Mama Duck: a body, a head, a beak, a cap and two brows; and the ring she will land in */
export function mama(v) {
  const b = v.sim.boss; if (!b?.here) return; const k = b.phase === 'gone' ? Math.max(.12, 1 - b.t * .42) : 1, s = Math.sin(b.yaw), c = Math.cos(b.yaw), hot = b.sore > 0 || b.phase === 'aim' && Math.sin(b.t * 22) > 0;
  const q = { x: 0, y: Math.sin(b.yaw / 2), z: 0, w: Math.cos(b.yaw / 2) }, put = (g, x, y, z, sx, sy, sz, col) => v.mesh(...g, b.x + (x * c + z * s) * k, b.y - .3 + y * k, b.z + (z * c - x * s) * k, sx * k, sy * k, sz * k, col, q);
  put(v.BALL, 0, .8, 0, 1.9, 1.3, 2.3, hot ? '#ff9a2a' : '#ffd21f'); put(v.BALL, 0, 2.75, .9, 1.25, 1.2, 1.2, hot ? '#ff9a2a' : '#ffd21f'); put(v.BALL, 0, 2.45, 2.1, .8, .24, .7, '#ff7a1f'); put(v.BALL, 0, 3.45, .7, 1.35, .75, 1.3, '#ff7fb4'); for (const e of [-1, 1]) { put(v.BALL, .5 * e, 2.95, 1.95, .28, .34, .2, '#ffffff'); put(v.BALL, .45 * e, 2.93, 2.12, .14, .18, .1, '#1d1b2a'); put(v.BALL, .5 * e, 3.32, 2.05, .4, .1, .12, '#1d1b2a'); }
  const m = b.mark; if (m) for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, x = m.x + 3.4 * Math.cos(a), z = m.z + 3.4 * Math.sin(a); v.mesh(...v.BALL, x, v.sim.water.height(x, z) + .3, z, .4, .14, .4, '#ff2a3c'); }
}
export function tourAir(v) { for (const h of v.sim.scuffle.extra.flying) { v.mesh(...v.BALL, h.x, h.y, h.z, .42, .3, .42, DOUGH); v.mesh(...v.BALL, h.x, h.y + .14, h.z, .32, .17, .32, ICING); } }
