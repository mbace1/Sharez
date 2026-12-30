// The toybox for the flat renderer: hands on a rim, what is in the fist and how worn it is, a cord,
// and whatever is adrift. Boxes and lines, the same shapes and colours as toybox.js.
import { COLORS } from './palette.js?v=45';
import { belly, climber, cord, grasp, leant } from './holding.js?v=45';

const INK = '#2b2229', WOOD = '#c98a45', RED = '#ee2f2f', PINK = '#ff7ad1', TAU = Math.PI * 2, still = v => v; still.q = q => q;
const T = { x: 0, y: 1, z: 0 }, D = { x: 0, y: 0, z: 0 }, A = {}, pts = [];
export const spin = (q, x, y, z) => { const a = 2 * (q.y * z - q.z * y), b = 2 * (q.z * x - q.x * z), c = 2 * (q.x * y - q.y * x); return { x: x + q.w * a + q.y * c - q.z * b, y: y + q.w * b + q.z * a - q.x * c, z: z + q.w * c + q.x * b - q.y * a }; };

/** the body of somebody on a rim, tipped up at it */
export function climb(t, clock) {
  const c = climber(t, clock), sy = Math.sin(c.yaw / 2), cy = Math.cos(c.yaw / 2), sx = Math.sin(c.tip / 2), cx = Math.cos(c.tip / 2);
  return { p: c, q: { x: cy * sx, y: sy * cx, z: -sy * sx, w: cy * cx }, turn: still };
}
// a flat strip that always faces you, from a to b, `r` metres either side
export function strip(v, a, b, r, col, near = 0) {
  const p = v.toScreen(a.x, a.y, a.z), q = v.toScreen(b.x, b.y, b.z), dx = q.x - p.x, dy = q.y - p.y, l = Math.hypot(dx, dy) || 1, nx = -dy / l * r * v.focal, ny = dx / l * r * v.focal, P = Math.max(1.25, p.depth), Q = Math.max(1.25, q.depth);
  v.faces.push({ d: (p.depth + q.depth) / 2 - near, c: col, f: [{ x: p.x + nx / P, y: p.y + ny / P, depth: p.depth }, { x: q.x + nx / Q, y: q.y + ny / Q, depth: q.depth }, { x: q.x - nx / Q, y: q.y - ny / Q, depth: q.depth }, { x: p.x - nx / P, y: p.y - ny / P, depth: p.depth }] });
}
// a toy with its grip at `o`, pointing along `d`; `k` is its size and `side` the way its blade is wide
function toy(v, kind, o, d, k, wear, tank, cup, side) {
  const at = (l, s = 0, up = 0) => ({ x: o.x + (d.x * l + side.x * s) * k, y: o.y + (d.y * l + side.y * s + up) * k, z: o.z + (d.z * l + side.z * s) * k });
  if (kind === 'paddle') {
    strip(v, at(-.05), at(.86), .04 * k, WOOD); strip(v, at(.82), at(1.24), .21 * k, '#ff5a4d', .02); strip(v, at(.82), at(.92), .21 * k, '#ffffff', .03);
    const cracks = [[[.92, .2], [1.03, .1], [1.1, 0]], [[1.0, -.2], [1.06, -.06], [.92, .02]], [[1.16, -.2], [1.1, -.06], [1.15, .2]]];
    cracks.forEach((c, i) => { if (wear > [.12, .4, .68][i]) for (let j = 1; j < c.length; j++) strip(v, at(...c[j - 1]), at(...c[j]), .022 * k, INK, .06); });
  } else if (kind === 'noodle') {
    let p = at(0), a = 0; const n = 7, by = .3 + 2 * wear;
    for (let i = 0; i < n; i++) { a += by / n; const l = 2.2 / n * k, c = Math.cos(a), s = Math.sin(a), q = { x: p.x + d.x * c * l, y: p.y + (d.y * c - s) * l, z: p.z + d.z * c * l }; strip(v, p, q, .085 * k, i === 1 || i === n - 1 ? '#ffffff' : PINK, .02); p = q; }
  } else if (kind === 'brolly') { strip(v, at(-.1), at(1.3), .035 * k, WOOD); strip(v, at(.5), at(1.25), .11 * k, '#ff5d8f', .02); strip(v, at(.7), at(.9), .11 * k, '#ffffff', .03);
  } else if (kind === 'plunger') { strip(v, at(-.05), at(.72), .04 * k, WOOD); if (cup) bell(v, at(.74), d, k, wear); }
  else { strip(v, at(-.05), at(.6), .11 * k, '#ff7a1f'); strip(v, at(.2), at(.42), .115 * k, '#ffd52e', .01); strip(v, at(.58), at(.94), .06 * k, '#ffffff'); strip(v, at(.92), at(1.04), .11 * k, '#ff3f6e', .01); strip(v, at(.05, 0, .23), at(.53, 0, .23), .165 * k, '#ff3f6e', .02); strip(v, at(.1, 0, .23), at(.48, 0, .23), .15 * k, '#f2fcff', .03); if (tank > .03) strip(v, at(.48 - .36 * tank, 0, .23), at(.47, 0, .23), .13 * k, '#2a9dff', .04); }
}
function bell(v, o, d, k, wear) {
  const at = l => ({ x: o.x + d.x * l * k, y: o.y + d.y * l * k, z: o.z + d.z * l * k }); v.mesh(...v.BALL, o.x + d.x * .12 * k, o.y + d.y * .12 * k, o.z + d.z * .12 * k, .22 * k, .22 * k, .22 * k, RED); strip(v, at(-.03), at(.1), .12 * k, RED, .04); strip(v, at(.08), at(.27), .24 * k, RED, .05); strip(v, at(.24), at(.29), .25 * k, '#b51c25', .06);
  [.15, .35, .55].forEach((w, i) => { if (wear > w) { const p = at(.12 + .05 * i); p.y += (i - 1) * .1 * k; strip(v, p, { x: p.x + d.x * .1 * k, y: p.y + .06 * k, z: p.z + d.z * .1 * k }, .05 * k, '#ffd24a', .09); } });
}
/** in the hand, and both hands of somebody on a rim */
export function gear(v, t, turn, close, person) {
  if (t.rim) { const c = climber(t, v.sim.water.t); for (const s of [-1, 1]) { const h = grasp(t, s, A), a = { x: c.x + s * .36 * t.rim.nz, y: c.y + .2, z: c.z - s * .36 * t.rim.nx }; strip(v, a, h, .12, person.skin, .1); v.mesh(...v.BALL, h.x, h.y, h.z, .17, .13, .17, person.skin); } return; }
  const it = t.item, c = t.line; if (!close || !(it?.wear !== undefined || c)) return;
  const q = turn.q(t.arms[1].rotation()), p = turn(t.arms[1].translation()), d = spin(q, 0, -1, 0), side = spin(q, 1, 0, 0);
  if (t.squirting && t.jet) {                                              // and the water: a blue band with a white middle, ending in a splash
    const n = 6, o = { x: p.x + d.x * 1.3, y: p.y + d.y * 1.3, z: p.z + d.z * 1.3 }, h = t.jet.hit?.rider.translation(), e = h || { x: o.x + t.aim.x * t.jet.d, y: v.sim.water.height(o.x + t.aim.x * t.jet.d, o.z + t.aim.z * t.jet.d), z: o.z + t.aim.z * t.jet.d }, w = i => { const u = i / n; return { x: o.x + (e.x - o.x) * u, y: o.y + (e.y - o.y) * u + 1.1 * u * (1 - u), z: o.z + (e.z - o.z) * u }; };
    for (let i = 0; i < n; i++) { const r = .07 + .1 * i / n; strip(v, w(i), w(i + 1), r, '#45b4ff', .1); strip(v, w(i), w(i + 1), r * .45, '#f4fdff', .14); } v.mesh(...v.BALL, e.x, e.y + .15, e.z, .34, .28, .34, '#dff6ff');
  }
  toy(v, it?.wear !== undefined ? it.kind : 'plunger', { x: p.x + d.x * .3, y: p.y + d.y * .3, z: p.z + d.z * .3 }, d, 1, it?.wear ?? 1, it?.tank ?? 1, !c, side);
}
/** a cord, its owner's colour on a dark edge, and the cup on the end of it */
export function line(v, t) {
  const c = t.line; if (!c || t.finished) return; const S = v.sim.scuffle, { turn } = leant(S, t), p = turn(t.arms[1].translation()), d = spin(turn.q(t.arms[1].rotation()), 0, -1, 0), a = { x: p.x + d.x, y: p.y + d.y, z: p.z + d.z };
  const b = { x: c.x, y: c.y, z: c.z }; if (c.to) { const q = leant(S, c.to).p; b.x = q.x; b.y = q.y + .1; b.z = q.z; }
  const l = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) || 1; D.x = (b.x - a.x) / l; D.y = (b.y - a.y) / l; D.z = (b.z - a.z) / l; const off = c.to ? .7 : c.rock ? .33 : 0; b.x -= D.x * off; b.y -= D.y * off; b.z -= D.z * off;
  const n = 12, col = COLORS[t.color % COLORS.length], r = c.phase === 'stuck' ? .046 - .018 * Math.min(1, c.taut * 3) : .046; cord(a, b, belly(c), v.sim.water, n, pts);
  for (let i = 0; i < n; i++) { strip(v, pts[i], pts[i + 1], r + .025, INK, .1); strip(v, pts[i], pts[i + 1], r, col, .14); }
  bell(v, b, D, 1.2, t.item?.kind === 'plunger' ? t.item.wear : 1);
}
/** toys on the water, each on its ring */
export function adrift(v, visible) {
  const t = v.sim.water.t, W = v.sim.water;
  for (const o of v.sim.toys) {
    if (!visible(-o.z) || o.age > 8 && Math.sin(t * (o.age > 9 ? 26 : 16)) < -.1) continue;
    const k = o.kind === 'noodle' ? 1.15 : o.kind === 'squirt' ? 2 : 1.5, c = Math.cos(o.ang), s = Math.sin(o.ang), up = o.kind === 'noodle' ? 0 : .62, f = Math.sqrt(1 - up * up), d = { x: s * f, y: up, z: c * f }, h = { paddle: .75, plunger: .45, squirt: .3, noodle: 1, brolly: .6 }[o.kind] * k;
    toy(v, o.kind, { x: o.x - d.x * h, y: o.y + .12 - d.y * h * .7, z: o.z - d.z * h }, d, k, o.wear, 1, true, { x: c, y: 0, z: -s });
    if (o.up) continue; const n = 18, at = i => { const w = i / n * TAU, x = o.x + Math.cos(w) * 1.1, z = o.z + Math.sin(w) * 1.1; return v.toScreen(x, W.height(x, z) + .06, z); };
    const g = v.ctx; g.beginPath(); for (let i = 0; i <= n; i++) { const p = at(i); if (p.depth < 1.3) break; i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y); } g.lineWidth = Math.max(2, .16 * v.focal / Math.max(2, v.toScreen(o.x, o.y, o.z).depth)); g.strokeStyle = 'rgba(255,224,90,.75)'; g.stroke();
  }
}
