// made/kit.js — the workbench. Draws boards, pipes, sheets and panels into one mesh and
// writes down, for every corner, what it is made of and how far it is from the edges of
// its face. The material (skin.js) uses that to round the edges, drive the nails, chip the
// paint and run the rust, so a plain box of twelve triangles looks like carpentry.
//
// Metres, y up, front toward +z. Every face carries:
//   aFace   u, v, and the size of the face in u and v (0 = that way has no edge). u runs along the grain
//   aMat    kind, flags, roughness, sand at its foot (metres / 2)
//   aMat2   seed, dust, wear, spare            aUv   where on the sign sheet, when it is printed

import * as THREE from 'three';

export const K = { PLAIN: 0, WOOD: 1, PAINTWOOD: 2, METAL: 3, PAINT: 4, RUBBER: 5, GLASS: 6, LIT: 7, CHROME: 8, CLOTH: 9, ENAMEL: 10, STONE: 11 };
export const F = { UP: 1, NAIL: 2, RIVET: 4, END: 8, VARY: 16, PRINT: 32, WEEP: 64 };
const ROUGH = [0.8, 0.92, 0.8, 0.62, 0.5, 0.92, 0.08, 0.4, 0.2, 0.96, 0.28, 0.95], col = new THREE.Color();
// anything round enough to be meant as round gets as many sides as it takes to look it from an arm's length away
const fine = (n, r) => (n < 8 ? n : Math.max(n, r > 0.16 ? 28 : r > 0.05 ? 18 : 12));
const v3 = (x, y, z) => new THREE.Vector3(x, y, z), A = v3(), B = v3(), N = v3(), P = v3();

export class Maker {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.face = []; this.mat = []; this.mat2 = []; this.uv = []; this.idx = []; this.M = new THREE.Matrix4(); this.stack = []; this.n = 0; this.r = 1; this.use(K.WOOD, 0x8a6a48); }
  /** what the next pieces are made of */
  use(kind, hex, { fl = 0, rough = ROUGH[kind], foot = 0.05, dust = 0.45, wear = 0.5, seed = null, glow = 1 } = {}) { col.set(hex); this.p = { kind, c: [col.r, col.g, col.b], fl, rough: kind === K.LIT ? glow / 12 : rough, foot, dust, wear, seed }; return this; }
  rnd() { this.r = (this.r * 16807) % 2147483647; return this.r / 2147483647; }
  /** draw f somewhere else, turned: at(x, y, z, [rx, ry, rz], f) */
  at(x, y, z, r, f) { if (typeof r === 'function') { f = r; r = [0, 0, 0]; } this.stack.push(this.M.clone()); this.M.multiply(new THREE.Matrix4().compose(v3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), v3(1, 1, 1))); f(this); this.M = this.stack.pop(); return this; }
  vert(p, n, u, v, w, h, fl, sd, uv) {
    P.copy(p).applyMatrix4(this.M); N.copy(n).transformDirection(this.M); const m = this.p; this.pos.push(P.x, P.y, P.z); this.nor.push(N.x, N.y, N.z); this.col.push(...m.c); this.face.push(u, v, w, h);
    this.mat.push(m.kind, fl, Math.round(m.rough * 255), Math.round(Math.min(1, m.foot / 2) * 255)); this.mat2.push(Math.round(sd * 255), Math.round(m.dust * 255), Math.round(m.wear * 255), 0); this.uv.push(uv ? uv[0] : 0, uv ? uv[1] : 0); return this.n++;
  }
  /** four corners, a to b along u, a to d along v. o: { n: [4 normals], w, h, u0, v0, fl, print: [x0, y0, x1, y1] on the sheet } */
  quad(a, b, c, d, o = {}) {
    const w = o.w ?? a.distanceTo(b), h = o.h ?? a.distanceTo(d), u0 = o.u0 || 0, v0 = o.v0 || 0, u1 = o.u1 ?? u0 + a.distanceTo(b), v1 = o.v1 ?? v0 + a.distanceTo(d), sd = o.seed ?? this.p.seed ?? this.rnd(), fl = (o.fl ?? 0) | this.p.fl | (o.print ? F.PRINT : 0), q = o.print;
    N.subVectors(c, a).cross(B.subVectors(d, b)).normalize(); const nn = N.clone(), n = o.n || [nn, nn, nn, nn], U = q ? [[q[0], q[1]], [q[2], q[1]], [q[2], q[3]], [q[0], q[3]]] : [0, 0, 0, 0];
    const i = this.vert(a, n[0], u0, v0, w, h, fl, sd, U[0]); this.vert(b, n[1], u1, v0, w, h, fl, sd, U[1]); this.vert(c, n[2], u1, v1, w, h, fl, sd, U[2]); this.vert(d, n[3], u0, v1, w, h, fl, sd, U[3]);
    this.idx.push(i, i + 1, i + 2, i, i + 2, i + 3); return this;
  }
  /**
   * a box about (x, y, z). grain: the long way of the wood. skip: faces nobody sees, of 'xXyYzZ' (small = the low side).
   * taper: [x, z] scale of the top. print: { z: [x0, y0, x1, y1] } picture on a face
   */
  box(x, y, z, w, h, d, { r = null, grain = null, skip = '', taper = null, print = null, bow = 0 } = {}) {
    if (r) return this.at(x, y, z, r, () => this.box(0, 0, 0, w, h, d, { grain, skip, taper, print, bow }));
    const g = grain || (w >= h && w >= d ? 'x' : h >= d ? 'y' : 'z'), wood = this.p.kind === K.WOOD || this.p.kind === K.PAINTWOOD, tx = taper ? taper[0] : 1, tz = taper ? taper[1] : 1, sd = this.p.seed ?? this.rnd();
    const c = (sx, sy, sz) => v3(x + sx * w / 2 * (sy > 0 ? tx : 1), y + sy * h / 2, z + sz * d / 2 * (sy > 0 ? tz : 1));
    const D = { X: v3(1, 0, 0), Y: v3(0, 1, 0), Z: v3(0, 0, 1) };
    for (const f of 'xXyYzZ') {
      if (skip.includes(f)) continue; const ax = f.toLowerCase(), s = f === ax ? -1 : 1, others = ['x', 'y', 'z'].filter((k) => k !== ax);
      let u = wood ? (others.includes(g) ? g : ax === 'y' ? 'x' : others.find((k) => k !== 'y')) : ax === 'y' ? 'x' : others.find((k) => k !== 'y'), v = others.find((k) => k !== u);
      // keep a, b, c, d going round the right way
      const eu = D[u.toUpperCase()], ev = D[v.toUpperCase()], en = D[ax.toUpperCase()]; const flip = A.crossVectors(eu, ev).dot(en) * s < 0 ? -1 : 1;
      const k = (i, j) => { const o = { x: 0, y: 0, z: 0 }; o[ax] = s; o[u] = i * flip; o[v] = j; return c(o.x, o.y, o.z); };
      this.quad(k(-1, -1), k(1, -1), k(1, 1), k(-1, 1), { fl: (u === 'y' ? F.UP : 0) | (wood && ax === g ? F.END : 0), seed: sd, print: print && print[f] });
    }
    return this;
  }
  /** a round thing standing on (x, y, z), or lying along x or z */
  cyl(x, y, z, r0, r1, len, segs = 12, { axis = 'y', caps = 3, print = null, from = 0, to = 1 } = {}) {
    segs = Math.ceil(fine(segs, Math.max(r0, r1)) * Math.max(0.3, Math.abs(to - from))); if (axis !== 'y') return this.at(x, y, z, axis === 'x' ? [0, 0, -Math.PI / 2] : [Math.PI / 2, 0, 0], () => this.cyl(0, 0, 0, r0, r1, len, segs, { caps, print, from, to }));
    const wood = this.p.kind === K.WOOD || this.p.kind === K.PAINTWOOD, sd = this.p.seed ?? this.rnd(), sl = (r0 - r1) / len, R = Math.max(r0, r1), pt = (i, top) => { const a = (from + (to - from) * i / segs) * Math.PI * 2; return v3(x + Math.sin(a) * (top ? r1 : r0), y + (top ? len : 0), z + Math.cos(a) * (top ? r1 : r0)); }, nm = (i) => { const a = (from + (to - from) * i / segs) * Math.PI * 2; return v3(Math.sin(a), sl, Math.cos(a)).normalize(); };
    const step = (to - from) * Math.PI * 2 * R / segs;
    for (let i = 0; i < segs; i++) {
      const a = pt(i, 0), b = pt(i + 1, 0), c = pt(i + 1, 1), d = pt(i, 1), n0 = nm(i), n1 = nm(i + 1);
      if (wood) this.quad(b, c, d, a, { n: [n1, n1, n0, n0], w: len, h: 0, u0: 0, u1: len, v0: (i + 1) * step, v1: i * step, fl: F.UP, seed: sd });
      else this.quad(a, b, c, d, { n: [n0, n1, n1, n0], w: 0, h: len, u0: i * step, u1: (i + 1) * step, v0: 0, v1: len, seed: sd, print: print && [print[0] + (print[2] - print[0]) * i / segs, print[1], print[0] + (print[2] - print[0]) * (i + 1) / segs, print[3]] });
    }
    if (caps & 1) this.disc(x, y, z, r0, segs, -1, sd); if (caps & 2) this.disc(x, y + len, z, r1, segs, 1, sd); return this;
  }
  /** a flat round face; u counts in from the rim so that the edge is where the edge is */
  disc(x, y, z, r, segs = 12, s = 1, sd = this.rnd()) {
    if (r < 1e-4) return this; segs = fine(segs, r); const n = v3(0, s, 0), fl = this.p.fl | (this.p.kind === K.WOOD || this.p.kind === K.PAINTWOOD ? F.END : 0), c = this.vert(v3(x, y, z), n, r, 0, 99, 0, fl, sd);
    for (let i = 0; i <= segs; i++) { const a = i / segs * Math.PI * 2; this.vert(v3(x + Math.sin(a) * r, y, z + Math.cos(a) * r), n, 0, a * r * 0.5, 99, 0, fl, sd); if (i) this.idx.push(...(s > 0 ? [c, c + i, c + i + 1] : [c, c + i + 1, c + i])); } return this;
  }
  /** a round picture facing +z */
  dial(x, y, z, r, segs, print) { const n = v3(0, 0, 1), cx = (print[0] + print[2]) / 2, cy = (print[1] + print[3]) / 2, rx = (print[2] - print[0]) / 2, ry = (print[3] - print[1]) / 2, sd = this.rnd(), c = this.vert(v3(x, y, z), n, r, 0, 99, 0, this.p.fl | F.PRINT, sd, [cx, cy]); for (let i = 0; i <= segs; i++) { const a = i / segs * Math.PI * 2, s = Math.sin(a), k = Math.cos(a); this.vert(v3(x + k * r, y + s * r, z), n, 0, a * r, 99, 0, this.p.fl | F.PRINT, sd, [cx + k * rx, cy + s * ry]); if (i) this.idx.push(c, c + i, c + i + 1); } return this; }
  /** turned on a lathe: [[radius, height], …] from the bottom up. crease: keep the corners hard */
  lathe(x, y, z, prof, segs = 14, { crease = false, axis = 'y' } = {}) {
    segs = fine(segs, Math.max(...prof.map((p) => p[0]))); if (axis !== 'y') return this.at(x, y, z, axis === 'x' ? [0, 0, -Math.PI / 2] : [Math.PI / 2, 0, 0], () => this.lathe(0, 0, 0, prof, segs, { crease }));
    const sd = this.p.seed ?? this.rnd(), R = Math.max(...prof.map((p) => p[0])), nn = []; for (let j = 0; j + 1 < prof.length; j++) { const dr = prof[j + 1][0] - prof[j][0], dy = prof[j + 1][1] - prof[j][1], l = Math.hypot(dr, dy) || 1; nn.push([dy / l, -dr / l]); } let v = 0;
    const at = (i, p) => { const a = i / segs * Math.PI * 2; return v3(x + Math.sin(a) * p[0], y + p[1], z + Math.cos(a) * p[0]); }, no = (i, m) => { const a = i / segs * Math.PI * 2; return v3(Math.sin(a) * m[0], m[1], Math.cos(a) * m[0]).normalize(); }, mid = (a, b) => (a && b ? [a[0] + b[0], a[1] + b[1]] : a || b);
    for (let j = 0; j + 1 < prof.length; j++) { const l = Math.hypot(prof[j + 1][0] - prof[j][0], prof[j + 1][1] - prof[j][1]), lo = crease ? nn[j] : mid(nn[j - 1], nn[j]), hi = crease ? nn[j] : mid(nn[j], nn[j + 1]), st = R * Math.PI * 2 / segs;
      for (let i = 0; i < segs; i++) this.quad(at(i, prof[j]), at(i + 1, prof[j]), at(i + 1, prof[j + 1]), at(i, prof[j + 1]), { n: [no(i, lo), no(i + 1, lo), no(i + 1, hi), no(i, hi)], w: 0, h: crease ? l : 0, u0: i * st, u1: (i + 1) * st, v0: crease ? 0 : v, v1: (crease ? 0 : v) + l, seed: sd }); v += l; }
    return this;
  }
  /** pipe, rod or wire through points */
  tube(pts, r, segs = 6, { caps = true } = {}) {
    const p = pts.map((q) => v3(...q)), n = p.length, t = p.map((_, i) => v3().subVectors(p[Math.min(i + 1, n - 1)], p[Math.max(i - 1, 0)]).normalize()), side = v3(), up = v3(); let ref = Math.abs(t[0].y) > 0.9 ? v3(1, 0, 0) : v3(0, 1, 0); const sd = this.p.seed ?? this.rnd(), rr = (i) => (Array.isArray(r) ? r[i] : r), ring = [], nor = [], wood = this.p.kind === K.WOOD || this.p.kind === K.PAINTWOOD;
    for (let i = 0; i < n; i++) { side.crossVectors(ref, t[i]).normalize(); up.crossVectors(t[i], side).normalize(); ref = up.clone(); const R = [], M = []; for (let k = 0; k <= segs; k++) { const a = k / segs * Math.PI * 2, d = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a)); M.push(d); R.push(p[i].clone().addScaledVector(d, rr(i))); } ring.push(R); nor.push(M); }
    let u = 0; for (let i = 0; i + 1 < n; i++) { const l = p[i].distanceTo(p[i + 1]), st = rr(i) * Math.PI * 2 / segs; for (let k = 0; k < segs; k++) this.quad(ring[i][k + 1], ring[i + 1][k + 1], ring[i + 1][k], ring[i][k], { n: [nor[i][k + 1], nor[i + 1][k + 1], nor[i + 1][k], nor[i][k]], w: 0, h: 0, u0: u, u1: u + l, v0: (k + 1) * st, v1: k * st, seed: sd, fl: wood || Math.abs(t[i].y) > 0.7 ? F.UP : 0 }); u += l; }
    if (caps) for (const [i, s] of [[0, -1], [n - 1, 1]]) { const nn = t[i].clone().multiplyScalar(s), c = this.vert(p[i], nn, rr(i), 0, 99, 0, this.p.fl | (wood ? F.END : 0), sd); for (let k = 0; k <= segs; k++) { this.vert(ring[i][k], nn, 0, 0, 99, 0, this.p.fl | (wood ? F.END : 0), sd); if (k) this.idx.push(...(s < 0 ? [c, c + k + 1, c + k] : [c, c + k, c + k + 1])); } }
    return this;
  }
  /** a sheet bent over a grid: f(i, j) -> [x, y, z], i to nu, j to nv. both: seen from behind too */
  sheet(nu, nv, f, { w = 1, h = 1, both = false, edges = true, fl = 0, print = null, flip = false } = {}) {
    const g = [], nn = [], sd = this.p.seed ?? this.rnd(); for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) g.push(v3(...f(i, j))); const G = (i, j) => g[Math.min(Math.max(j, 0), nv) * (nu + 1) + Math.min(Math.max(i, 0), nu)];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { A.subVectors(G(i + 1, j), G(i - 1, j)); B.subVectors(G(i, j + 1), G(i, j - 1)); nn.push(v3().crossVectors(A, B).normalize().multiplyScalar(flip ? -1 : 1)); }
    for (const s of both ? [1, -1] : [1]) for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], q = k.map(([a, b]) => this.vert(G(a, b), nn[b * (nu + 1) + a].clone().multiplyScalar(s), a / nu * w, b / nv * h, edges ? w : 0, edges ? h : 0, this.p.fl | fl | (print ? F.PRINT : 0), sd, print && [print[0] + (print[2] - print[0]) * a / nu, print[1] + (print[3] - print[1]) * b / nv])); this.idx.push(...((s > 0) !== flip ? [q[0], q[1], q[2], q[0], q[2], q[3]] : [q[0], q[2], q[1], q[0], q[3], q[2]])); }
    return this;
  }
  /** a flat outline [[x, y], …] going round to the left, pushed from z0 to z1 */
  slab(pts, z0, z1, { front = true, back = true } = {}) {
    const n = pts.length, sd = this.p.seed ?? this.rnd(), tri = THREE.ShapeUtils.triangulateShape(pts.map((p) => new THREE.Vector2(...p)), []), fl = this.p.fl;
    for (const [z, s, on] of [[z1, 1, front], [z0, -1, back]]) { if (!on) continue; const b = this.n, nn = v3(0, 0, s); for (const [x, y] of pts) this.vert(v3(x, y, z), nn, x, y, 0, 0, fl, sd); for (const [a, c, d] of tri) this.idx.push(...(s > 0 ? [b + a, b + c, b + d] : [b + a, b + d, b + c])); }
    for (let i = 0; i < n; i++) { const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % n]; this.quad(v3(ax, ay, z1), v3(ax, ay, z0), v3(bx, by, z0), v3(bx, by, z1), { seed: sd }); } return this;
  }
  /** skins stretched over ribs: rings of equal length [x, y, z]; then soft() to round it */
  loft(rings, { closed = true, flip = false } = {}) {
    const m = rings[0].length, sd = this.p.seed ?? this.rnd(); let z = 0; for (let j = 0; j + 1 < rings.length; j++) { const a = rings[j].map((p) => v3(...p)), b = rings[j + 1].map((p) => v3(...p)); let u = 0; const dz = a[0].distanceTo(b[0]) || 0.01; for (let i = 0; i < (closed ? m : m - 1); i++) { const k = (i + 1) % m, l = Math.max(a[i].distanceTo(a[k]), b[i].distanceTo(b[k])); if (l < 1e-5) continue; const q = flip ? [a[k], a[i], b[i], b[k]] : [a[i], a[k], b[k], b[i]]; this.quad(...q, { w: 0, h: 0, u0: flip ? u + l : u, u1: flip ? u : u + l, v0: z, v1: z + dz, seed: sd }); u += l; } z += dz; } return this;
  }
  /** round off every fold gentler than `deg` among what was drawn since vertex `from` */
  soft(from, deg = 40) {
    const k = Math.cos(deg * Math.PI / 180), at = new Map(), I = this.idx, p = (i, o) => o.fromArray(this.pos, i * 3), C = v3(), key = (i) => `${Math.round(this.pos[i * 3] * 2000)},${Math.round(this.pos[i * 3 + 1] * 2000)},${Math.round(this.pos[i * 3 + 2] * 2000)}`, fn = [];
    for (let t = 0; t < I.length; t += 3) { if (I[t] < from) continue; p(I[t], A); p(I[t + 1], B).sub(A); p(I[t + 2], C).sub(A); const n = v3().crossVectors(B, C); if (n.lengthSq() < 1e-14) continue; for (const i of [I[t], I[t + 1], I[t + 2]]) { const q = key(i); if (!at.has(q)) at.set(q, []); at.get(q).push(n); (fn[i] || (fn[i] = v3())).add(n); } }
    for (let i = from; i < this.n; i++) { if (!fn[i]) continue; const me = fn[i].clone().normalize(), s = v3(); for (const n of at.get(key(i))) if (C.copy(n).normalize().dot(me) > k) s.add(n); s.normalize(); this.nor[i * 3] = s.x; this.nor[i * 3 + 1] = s.y; this.nor[i * 3 + 2] = s.z; } return this;
  }
  /** how much of the sky each corner sees: what is tucked in under something else keeps its dirt (skin.js). A coarse grid of what is full, and a few short walks out from every corner */
  hollow() {
    const C = 0.045, full = new Set(), key = (x, y, z) => ((x + 512) * 1024 + y + 512) * 1024 + z + 512, p = this.pos, I = this.idx, at = (k) => [p[k * 3], p[k * 3 + 1], p[k * 3 + 2]];
    for (let t = 0; t < I.length; t += 3) { const a = at(I[t]), b = at(I[t + 1]), c = at(I[t + 2]), e = Math.max(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]), Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2])), n = Math.min(60, Math.ceil(e / C)); for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const u = i / n, v = j / n, w = 1 - u - v; full.add(key(Math.floor((a[0] * w + b[0] * u + c[0] * v) / C), Math.floor((a[1] * w + b[1] * u + c[1] * v) / C), Math.floor((a[2] * w + b[2] * u + c[2] * v) / C))); } }
    const D = []; for (let i = 0; i < 14; i++) { const y = 1 - 2 * (i + 0.5) / 14, r = Math.sqrt(1 - y * y), a = i * 2.39996; D.push([Math.cos(a) * r, y, Math.sin(a) * r]); }
    const N = this.nor; for (let k = 0; k < this.n; k++) { const n = [N[k * 3], N[k * 3 + 1], N[k * 3 + 2]], q = at(k); let hit = 0, all = 0;
      for (const d of D) { const c = d[0] * n[0] + d[1] * n[1] + d[2] * n[2]; if (c < 0.12) continue; all += c; for (let s = 0; s < 4; s++) { const l = C * (1.7 + s * 1.15); if (full.has(key(Math.floor((q[0] + n[0] * C * 0.9 + d[0] * l) / C), Math.floor((q[1] + n[1] * C * 0.9 + d[1] * l) / C), Math.floor((q[2] + n[2] * C * 0.9 + d[2] * l) / C)))) { hit += c * (1 - s * 0.2); break; } } }
      this.mat2[k * 4 + 3] = Math.round(255 * hit / Math.max(all, 0.01)); }
  }
  build() {
    this.hollow();
    const g = new THREE.BufferGeometry(), f = (n, a, k) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), k)), b = (n, a) => g.setAttribute(n, new THREE.BufferAttribute(new Uint8Array(a), 4)); f('position', this.pos, 3); f('normal', this.nor, 3); f('color', this.col, 3); f('aFace', this.face, 4); b('aMat', this.mat); b('aMat2', this.mat2); f('aUv', this.uv, 2);
    g.setIndex(this.idx); g.computeBoundingBox(); g.computeBoundingSphere(); return g;
  }
}
/** make(f): draw with f and hand back the mesh data */
export const make = (f) => { const m = new Maker(); f(m); return m.build(); };
