// PARTS — how a World Tour level describes a thing, once, for everybody who needs it.
//
// A thing is a list of boxes, balls, cylinders and cones. view.js merges it into a mesh,
// Compatible draws the same list as flat polygons, and pieces.js makes a collider of every
// part marked `hard`: so what is drawn is what is hit, on every kind of screen.
// Pure: no three.js, no physics, no clock. Sizes are HALF sizes. Local +z looks up the river,
// at whoever is coming; +x is to their right; y is up from the ground or the water.

export const quat = (x, y, z) => {                                   // Euler XYZ, as three.js reads it
  const a = Math.cos(x / 2), b = Math.cos(y / 2), c = Math.cos(z / 2), d = Math.sin(x / 2), e = Math.sin(y / 2), f = Math.sin(z / 2);
  return { x: d * b * c + a * e * f, y: a * e * c - d * b * f, z: a * b * f + d * e * c, w: a * b * c - d * e * f };
};
export const qmul = (a, b) => ({
  x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y, y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
  z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w, w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z });
export const turn = (q, x, y, z) => {
  const a = 2 * (q.y * z - q.z * y), b = 2 * (q.z * x - q.x * z), c = 2 * (q.x * y - q.y * x);
  return { x: x + q.w * a + q.y * c - q.z * b, y: y + q.w * b + q.z * a - q.x * c, z: z + q.w * c + q.x * b - q.y * a };
};
const ID = { x: 0, y: 0, z: 0, w: 1 };
const part = k => (x, y, z, sx, sy, sz, c, o) => { const { rx = 0, ry = 0, rz = 0, ...rest } = o || {}; return { k, x, y, z, sx, sy, sz, c, q: rx || ry || rz ? quat(rx, ry, rz) : ID, ...rest }; };
export const box = part('box'), ball = part('ball'), cyl = part('cyl'), cone = part('cone');
/** a limb from a to b: legs, branches, necks, ropes. `o.top` is how thick the far end is, as a share. */
export function limb(a, b, r, c, o) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, k = d[1] / l;
  // the turn that takes "up" to where it points
  const q = k < -.9999 ? { x: 1, y: 0, z: 0, w: 0 } : (() => { const w = 1 + k, x = d[2] / l, z = -d[0] / l, n = Math.hypot(x, z, w); return { x: x / n, y: 0, z: z / n, w: w / n }; })();
  return { k: 'cyl', x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: (a[2] + b[2]) / 2, sx: r, sy: l / 2, sz: o?.flat ? .05 : r, c, q, ...o };
}
/** a painted board: `text` in `ink` on `c`, w by h (half sizes), facing up the river */
export const sign = (x, y, z, w, h, text, c, ink, o) => ({ ...box(x, y, z, w, h, .06, c, o), k: 'sign', text, ink });
/** the same things, moved, turned and scaled together */
export const at = (list, x, y, z, yaw = 0, k = 1) => { const q = quat(0, yaw, 0); return list.map(p => { const v = turn(q, p.x * k, p.y * k, p.z * k); return { ...p, x: v.x + x, y: v.y + y, z: v.z + z, sx: p.sx * k, sy: p.sy * k, sz: p.sz * k, q: qmul(q, p.q) }; }); };
export const hard = list => list.map(p => ({ ...p, hard: 1 }));
export const glow = list => list.map(p => ({ ...p, glow: 1 }));

export const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const mix = (a, b, k) => a + (b - a) * k;
export const near = (s, c, w) => Math.exp(-(((s - c) / w) ** 2));
/** the turn a thing needs to stand square across the river at s */
export const heading = (R, s) => -Math.atan(R.dcx(s));
/** a centreline from its own slope, for courses whose bends are easier to say as a steer */
export function walk(turnAt, length) {
  const n = Math.ceil((length + 260) * 4), a = new Float64Array(n); let x = 0;
  for (let i = 0; i < n; i++) { a[i] = x; x += turnAt(-80 + (i + .5) * .25) * .25; }
  return { dcx: turnAt, cx: s => { const f = clamp((s + 80) * 4, 0, n - 1.001), i = f | 0; return a[i] + (a[i + 1] - a[i]) * (f - i); } };
}
/** a chain of stones that divides the river: an island a tube slides along */
export function island(s0, s1, uf, r, o = {}) {
  const out = [], n = Math.max(1, Math.round((s1 - s0) / (r * .95)));
  for (let i = 0; i <= n; i++) { const f = i / n, k = .62 + .38 * Math.sin(Math.PI * clamp(f * 1.1, .12, .95)); out.push({ s: s0 + (s1 - s0) * f, uf: typeof uf === 'function' ? uf(s0 + (s1 - s0) * f) : uf, r: r * k, y: -.42 * r * k, isle: 1, quiet: i < n ? 1 : 0, ...o }); }
  return out;
}

// ── where everything stands ────────────────────────────────────────────────
// A level's `dress(R)` gives { scatter, marks }. A scatter is one thing many times over:
//   { parts, from, to, every, side (0 both), d: [near, far] metres from the water, k: [small, big], chance, tints }
// A mark is one thing in one place: { parts, s, side, d } on the bank, or { s, u } in the river;
//   y lifts it, `wet` stands it on the water instead of the ground, yaw turns it, k scales it.
const KEPT = new WeakMap();
export function placed(R) {
  if (KEPT.has(R)) return KEPT.get(R);
  const D = R.level.dress?.(R) || {}, rnd = R.mulberry(4177), kinds = [], marks = [];
  const put = (s, side, d, u, m) => {
    const x = R.cx(s) + (u ?? side * (R.halfW(s) + d));
    return { s, x, y: (m.wet || u !== undefined && m.wet !== 0 ? R.surfY(s) : R.ground(x, -s)) + (m.y || 0), z: -s, yaw: heading(R, s) + (m.yaw || 0), k: m.k || 1 };
  };
  for (const c of D.scatter || []) {
    const list = [];
    for (let s = c.from ?? -24; s < (c.to ?? R.LENGTH + R.RUNOUT + 10); s += c.every) for (const side of c.side ? [c.side] : [-1, 1]) {
      const [a, b, e, f, g] = [rnd(), rnd(), rnd(), rnd(), rnd()];                            // always five, so one thing never moves another
      if (a > (c.chance ?? 1)) continue;
      const p = put(s + (b - .5) * c.every, side, mix(c.d[0], c.d[1], e * (c.far ? 1 : e)), undefined, { y: c.y || 0, wet: c.wet, yaw: c.yaw ?? f * 6.28, k: mix(...(c.k || [.8, 1.25]), g) });
      p.tint = c.tints ? c.tints[f * c.tints.length | 0] : null; list.push(p);
    }
    kinds.push({ parts: c.parts, list, low: c.low, sway: c.sway || 0 });
  }
  for (const m of D.marks || []) marks.push({ ...m, ...put(m.s, m.side || 1, m.d ?? 3, m.side ? undefined : m.u ?? 0, m), parts: m.parts });
  // the tree a rope swing hangs from: it leans out from its bank (swings.js)
  for (const r of R.level.ropes || []) {
    const side = r.side || Math.sign(r.u) || 1, H = r.H ?? 7.1, bx = side * (R.halfW(r.s) + 2.6) - r.u, foot = R.ground(R.cx(r.s) + side * (R.halfW(r.s) + 2.6), -r.s) - R.surfY(r.s), c = r.c || '#8a6a4a', leaf = r.leaf || '#6f9a3c';
    const e = [bx * .42, H * .82, 0];
    // on the Nile it is a shaduf, the crane they lift water with: two mud posts, a long beam, a stone on the end of it
    if (r.tree === 'shaduf') { const top = foot + 5.2, x = bx * .9, tip = [-side * .3, H + .12, 0], l = (top - tip[1]) / (x - tip[0]), back = [x + side * 2.6, top + l * side * 2.6, 0]; marks.push({ s: r.s, u: r.u, rope: 1, ...put(r.s, 1, 0, r.u, { wet: 1 }), parts: [limb([x, foot - 1, -.95], [x, top + .5, -.8], .34, leaf, { top: .24 }), limb([x, foot - 1, .95], [x, top + .5, .8], .34, leaf, { top: .24 }), limb([x, top, -1.15], [x, top, 1.15], .13, c), limb(back, tip, .2, c, { top: .1 }), ball(back[0], back[1] - .75, 0, .8, .7, .8, '#a89878'), limb([back[0], back[1] + .1, 0], [back[0], back[1] - .5, 0], .09, '#e6cb95'), ball(x, top + .05, 0, .34, .3, .34, '#e6cb95')] }); continue; }
    // in a town it is the hoist they pull pianos up with: a beam out of a house front, a strut under it, a wheel at the end
    if (r.tree === 'hoist') { const x = side * (R.halfW(r.s) + 1.4) - r.u, y = H + .22, n = -side * .55; marks.push({ s: r.s, u: r.u, rope: 1, ...put(r.s, 1, 0, r.u, { wet: 1 }), parts: [box((x + n) / 2, y, 0, Math.abs(x - n) / 2, .17, .17, c), box(n, y, 0, .12, .24, .24, leaf), limb([x - side * .3, y - 2.5, 0], [x * .42, y - .15, 0], .11, leaf), limb([x - side * .3, y + 1.9, 0], [x * .3, y + .15, 0], .05, leaf), box(x - side * .2, y - .3, 0, .14, 2.5, .32, leaf), cyl(0, y - .3, 0, .3, .1, .3, '#e2b43c')] }); continue; }
    marks.push({ s: r.s, u: r.u, rope: 1, tree: leaf === 'none' ? null : { side, H, bx, foot, c, leaf }, ...put(r.s, 1, 0, r.u, { wet: 1 }), parts: [limb([bx, foot - 1, 0], e, .42, c, { top: .72 }), limb(e, [-side * .7, H + .12, 0], .3, c, { top: .5 }), limb(e, [bx * .7, H * 1.5, .5], .2, c, { top: .4 }),
      ...(leaf === 'none' ? [] : [ball(bx * .72, H * 1.55, .4, 2.1, 1.3, 1.8, leaf), ball(bx * .32, H * 1.22, -.5, 1.5, .9, 1.4, leaf), ball(-side * .9, H + .5, .1, .9, .55, .8, leaf)])] });
  }
  for (const m of R.level.pool?.crowd(R) || []) marks.push({ ...m, ...put(m.s, m.side || 1, m.d ?? 3, m.side ? undefined : m.u ?? 0, m) });      // last, so nothing before them changes its number
  const out = { kinds, marks }; KEPT.set(R, out); return out;
}
