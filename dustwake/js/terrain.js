// terrain.js — the desert floor: one grid of heights, half a metre to a cell, that
// the physics stands on and the graphics chip draws. It is not a picture of sand,
// it is sand: a blast leaves a hole, a dredger leaves a furrow, a dune walks, and
// everything on top finds out. The wind puts it back over a minute or two.
//
//   level.height(x, z)   the land        level.rock(x, z)   0..1, bare rock (quiet, safe, cannot be dug)
//   level.quick(x, z)    0..1, quicksand                    level.dunes   dunes that walk
//
// On the GPU the grid is one texture, RGBA16F: height, slope x, slope z, and what it
// is made of (1 rock, 0 sand, -1 quicksand). Near things that are too small for the
// grid (a boot, a dragged barrel) are pressed into prints.js instead.
//
// Three things ask how high the ground is and all three must get the same answer, or
// things look sunk or floating: the solid ground (Rapier cuts every cell from corner
// 1,0 to corner 0,1), height(), and the picture. So both of the others cut it that way.

import * as THREE from 'three';
import { RAPIER, GROUPS } from './physics.js';
import { U, GLSL, LIGHTS, DW_SUN, HAZE_FRAG } from './materials.js';
import { clamp, smooth, duneRidge } from './util.js';

const CELL = 0.5, CH = 32, TILE = CH * CELL;             // a chunk is 16 m: one collider, one tile of the picture
const half = THREE.DataUtils.toHalfFloat;

export function createTerrain({ physics, renderer, scene, level, quality }) {
  const W = level.size[0], D = level.size[1], x0 = -W / 2, z0 = level.z0 ?? -20;
  const cx = Math.round(W / TILE), cz = Math.round(D / TILE), nx = cx * CH + 1, nz = cz * CH + 1;
  const base = new Float32Array(nx * nz), delta = new Float32Array(nx * nz), H = new Float32Array(nx * nz), rock = new Float32Array(nx * nz), quick = new Float32Array(nx * nz), moved = new Float32Array(nx * nz);
  const px = new Uint16Array(nx * nz * 4);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i, x = x0 + i * CELL, z = z0 + j * CELL;
    base[k] = level.height(x, z); rock[k] = level.rock ? clamp(level.rock(x, z), 0, 1) : 0; quick[k] = level.quick ? clamp(level.quick(x, z), 0, 1) : 0;
  }
  // bare rock wherever the land is too steep to hold sand
  for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nx - 1; i++) { const k = j * nx + i, s = Math.hypot(base[k + 1] - base[k - 1], base[k + nx] - base[k - nx]) / (2 * CELL); rock[k] = Math.max(rock[k], smooth(0.95, 1.5, s)); }

  const tex = new THREE.DataTexture(px, nx, nz, THREE.RGBAFormat, THREE.HalfFloatType);
  tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping; tex.colorSpace = THREE.NoColorSpace;
  U.tGround.value = tex; U.uRect.value.set(x0 - CELL / 2, z0 - CELL / 2, 1 / (nx * CELL), 1 / (nz * CELL));

  // ── walking dunes: { x, z, rx, rz, h, v: [vx, vz], from, to } ──
  const dunes = (level.dunes || []).map((d) => ({ ...d, x: d.x, z: d.z, t: 0, last: null }));
  function duneAt(d, x, z) {
    const L = Math.hypot(d.v[0], d.v[1]) || 1, ux = d.v[0] / L, uz = d.v[1] / L, a = ((x - d.x) * ux + (z - d.z) * uz) / d.rz, b = ((x - d.x) * uz - (z - d.z) * ux) / d.rx;
    const side = 1 - b * b; if (side <= 0) return 0; const p = a + 0.35 * b * b; if (p <= -1 || p >= 1) return 0;       // horns trail downwind, like a barchan's
    return d.h * side * side * duneRidge((p + 1) / 2 * 0.999, 0.74) ** 0.9;
  }

  function put(i0, j0, i1, j1) {
    i0 = Math.max(0, i0); j0 = Math.max(0, j0); i1 = Math.min(nx - 1, i1); j1 = Math.min(nz - 1, j1);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * nx + i; H[k] = base[k] + delta[k] + moved[k]; }
    i0 = Math.max(0, i0 - 1); j0 = Math.max(0, j0 - 1); i1 = Math.min(nx - 1, i1 + 1); j1 = Math.min(nz - 1, j1 + 1);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const k = j * nx + i, l = i ? H[k - 1] : H[k], r = i < nx - 1 ? H[k + 1] : H[k], u = j ? H[k - nx] : H[k], d = j < nz - 1 ? H[k + nx] : H[k];
      px[k * 4] = half(H[k]); px[k * 4 + 1] = half((r - l) / (2 * CELL)); px[k * 4 + 2] = half((d - u) / (2 * CELL)); px[k * 4 + 3] = half(quick[k] > 0.02 ? -quick[k] * (1 - rock[k]) : rock[k]);
    }
    return [i0, j0, i1, j1];
  }
  put(0, 0, nx - 1, nz - 1); tex.needsUpdate = true; renderer.initTexture(tex);
  // only the part that changed goes to the graphics chip
  const gl = renderer.getContext(); let up = null;
  const grow = (r) => { up = up ? [Math.min(up[0], r[0]), Math.min(up[1], r[1]), Math.max(up[2], r[2]), Math.max(up[3], r[3])] : r.slice(); };
  function upload() {
    if (!up) return; const [a, b, c, d] = up; up = null;
    const t = renderer.properties.get(tex).__webglTexture; if (!t) { tex.needsUpdate = true; return; }
    renderer.state.activeTexture(gl.TEXTURE0); renderer.state.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH, nx); gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, a); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, b);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, a, b, c - a + 1, d - b + 1, gl.RGBA, gl.HALF_FLOAT, px);
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0); gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
    renderer.state.unbindTexture();
  }

  // ── what the physics stands on ──
  const cols = new Array(cx * cz).fill(null), stale = new Set(), live = new Set(), touched = new Float32Array(cx * cz);
  const buf = new Float32Array((CH + 1) * (CH + 1));
  const DEEP = 2.6, under = (k) => (quick[k] > 0.02 ? DEEP * smooth(0.30, 0.72, quick[k]) * (1 - rock[k]) : 0);     // under quicksand the real floor is lower: soup.js holds things up
  function solidify(ci, cj) {
    const n = cj * cx + ci;
    for (let i = 0; i <= CH; i++) for (let j = 0; j <= CH; j++) { const k = (cj * CH + j) * nx + ci * CH + i; buf[i * (CH + 1) + j] = H[k] - under(k); }
    const d = RAPIER.ColliderDesc.heightfield(CH, CH, new Float32Array(buf), { x: TILE, y: 1, z: TILE }, RAPIER.HeightFieldFlags.FIX_INTERNAL_EDGES).setTranslation(x0 + (ci + 0.5) * TILE, 0, z0 + (cj + 0.5) * TILE);
    const old = cols[n]; cols[n] = physics.fixed(d, { kind: 'ground', surface: 'sand' }, GROUPS.GROUND); cols[n].setFriction(1.0); if (old) physics.drop(old);
  }
  for (let j = 0; j < cz; j++) for (let i = 0; i < cx; i++) solidify(i, j);
  const mark = (r, solid = true) => { for (let cj = Math.max(0, Math.floor((r[1] - 1) / CH)); cj <= Math.min(cz - 1, Math.floor(r[3] / CH)); cj++) for (let ci = Math.max(0, Math.floor((r[0] - 1) / CH)); ci <= Math.min(cx - 1, Math.floor(r[2] / CH)); ci++) { const n = cj * cx + ci; if (solid) stale.add(n); } };

  /** change the sand inside a circle: f(distance, k) -> metres to add */
  function dig(x, z, r, f, solid = true) {
    const i0 = Math.max(0, Math.floor((x - r - x0) / CELL)), i1 = Math.min(nx - 1, Math.ceil((x + r - x0) / CELL)), j0 = Math.max(0, Math.floor((z - r - z0) / CELL)), j1 = Math.min(nz - 1, Math.ceil((z + r - z0) / CELL));
    if (i0 > i1 || j0 > j1) return;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const d = Math.hypot(x0 + i * CELL - x, z0 + j * CELL - z); if (d > r) continue;
      const k = j * nx + i, soft = 1 - rock[k]; if (soft <= 0) continue;
      delta[k] = clamp(delta[k] + f(d, k) * soft, -3.2, 1.6);
    }
    const R = put(i0, j0, i1, j1); grow(R); mark(R, solid);
    for (let cj = Math.floor(j0 / CH); cj <= Math.min(cz - 1, Math.floor(j1 / CH)); cj++) for (let ci = Math.floor(i0 / CH); ci <= Math.min(cx - 1, Math.floor(i1 / CH)); ci++) live.add(cj * cx + ci);
  }

  const T = {
    W, D, x0, z0, dunes, level,
    inside: (x, z) => x > x0 + 1 && x < -x0 - 1 && z > z0 + 1 && z < z0 + D - 1,
    height(x, z) {
      const fx = clamp((x - x0) / CELL, 0, nx - 1.001), fz = clamp((z - z0) / CELL, 0, nz - 1.001), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * nx + i, b = H[k + 1], c = H[k + nx];
      if (u + v <= 1) return H[k] + (b - H[k]) * u + (c - H[k]) * v; const d = H[k + nx + 1]; return d + (c - d) * (1 - u) + (b - d) * (1 - v);
    },
    at(a, x, z) { const i = clamp(Math.round((x - x0) / CELL), 0, nx - 1), j = clamp(Math.round((z - z0) / CELL), 0, nz - 1); return a[j * nx + i]; },
    rockAt(x, z) { return this.at(rock, x, z); }, quickAt(x, z) { return this.at(quick, x, z); }, dugAt(x, z) { return this.at(delta, x, z); },
    normal(x, z, out) { const e = 0.5, l = this.height(x - e, z), r = this.height(x + e, z), u = this.height(x, z - e), d = this.height(x, z + e); return out.set(l - r, 2 * e, u - d).normalize(); },
    /** a blast hole with a lip thrown up round it */
    crater(x, z, r = 2.6, depth = 1.1) { dig(x, z, r * 1.9, (d) => { const q = d / r; return -depth * Math.exp(-q * q * 1.6) + depth * 0.34 * Math.exp(-((q - 1.25) ** 2) * 7); }); },
    /** a sink: the sand goes down and nothing comes up round it */
    sink(x, z, r, depth) { dig(x, z, r * 1.6, (d) => -depth * Math.exp(-((d / r) ** 2) * 1.4)); },
    /** the ridge something leaves when it goes by underneath */
    furrow(x, z, r, h) { dig(x, z, r * 1.5, (d, k) => { const want = h * Math.exp(-((d / r) ** 2) * 1.6); return delta[k] < want ? (want - delta[k]) * 0.5 : 0; }, false); },
    dig, base, rock, quick, delta,
    frame: 0,
    update(dt) {
      this.frame++;
      // the wind fills holes back in, a chunk at a time
      if (live.size) { let n = 2; for (const c of live) { if (n-- <= 0) break; live.delete(c); if (this.heal(c)) live.add(c); } }
      for (const d of dunes) this.walk(d, dt);
      // at most three pieces of ground a step: a blast touches four and is done in two
      let n = 3; for (const c of stale) { if (n-- <= 0) break; stale.delete(c); solidify(c % cx, (c / cx) | 0); }
      if (this.frame % 2 === 0) upload();
    },
    settle() { for (const c of stale) solidify(c % cx, (c / cx) | 0); stale.clear(); upload(); },
    heal(c) {
      const t = this.frame / 60, dt = Math.min(4, t - touched[c]); if (dt < 0.35) return true; touched[c] = t;
      const ci = c % cx, cj = (c / cx) | 0, f = Math.exp(-dt / 42); let most = 0, big = 0;
      for (let j = cj * CH; j <= cj * CH + CH; j++) for (let i = ci * CH; i <= ci * CH + CH; i++) { const k = j * nx + i, was = delta[k]; if (!was) continue; delta[k] = Math.abs(was) < 0.012 ? 0 : was * f; most = Math.max(most, Math.abs(delta[k])); big = Math.max(big, Math.abs(was - delta[k])); }
      const R = put(ci * CH, cj * CH, ci * CH + CH, cj * CH + CH); grow(R); if (big > 0.004 && (this.frame / 21 | 0) % 3 === 0) mark(R);
      return most > 0;
    },
    walk(d, dt) {
      d.t += dt; if (d.go === false) return;
      d.x += d.v[0] * dt; d.z += d.v[1] * dt;
      if (d.wrap) { const L = Math.hypot(d.v[0], d.v[1]), a = (d.x - d.from[0]) * d.v[0] / L + (d.z - d.from[1]) * d.v[1] / L; if (a > d.wrap) { d.x = d.from[0]; d.z = d.from[1]; } }
      d.acc = (d.acc || 0) + dt; if (d.acc < 0.1 && d.last) return; d.acc = 0;
      const R = Math.max(d.rx, d.rz) + 1, r = [Math.floor((d.x - R - x0) / CELL), Math.floor((d.z - R - z0) / CELL), Math.ceil((d.x + R - x0) / CELL), Math.ceil((d.z + R - z0) / CELL)];
      const q = d.last ? [Math.min(r[0], d.last[0]), Math.min(r[1], d.last[1]), Math.max(r[2], d.last[2]), Math.max(r[3], d.last[3])] : r; d.last = r;
      for (let j = Math.max(0, q[1]); j <= Math.min(nz - 1, q[3]); j++) for (let i = Math.max(0, q[0]); i <= Math.min(nx - 1, q[2]); i++) { const k = j * nx + i; if (rock[k] >= 1) continue; let s = 0; for (const e of dunes) s = Math.max(s, duneAt(e, x0 + i * CELL, z0 + j * CELL)); moved[k] = s * (1 - rock[k]) * (1 - quick[k]); }
      const g = put(...q); grow(g); mark(g);
    },
    dispose() { for (const c of cols) physics.drop(c); tex.dispose(); bakeTex.dispose(); for (const g of geos) g.dispose(); apron.geometry.dispose(); sand.dispose(); sandFar.dispose(); scene.remove(root); },
  };

  // ── the long shadows, worked out once: R = sees the sun, G = sees the sky, B = R but only for things far away ──
  const bw = Math.round(W), bh = Math.round(D), bakePx = new Uint8Array(bw * bh * 4), bakeTex = new THREE.DataTexture(bakePx, bw, bh); bakeTex.minFilter = bakeTex.magFilter = THREE.LinearFilter; U.tBake.value = bakeTex;
  T.bakeLight = (sun, tall = []) => {
    // tall: things that stand on the land and throw shade, as { x, z, r, y1 }
    const top = new Float32Array(bw * bh); for (let j = 0; j < bh; j++) for (let i = 0; i < bw; i++) top[j * bw + i] = T.height(x0 + i + 0.5, z0 + j + 0.5);
    const g0 = top.slice();
    for (const t of tall) for (let j = Math.max(0, Math.floor(t.z - t.r - z0)); j <= Math.min(bh - 1, Math.ceil(t.z + t.r - z0)); j++) for (let i = Math.max(0, Math.floor(t.x - t.r - x0)); i <= Math.min(bw - 1, Math.ceil(t.x + t.r - x0)); i++) if (Math.hypot(x0 + i + 0.5 - t.x, z0 + j + 0.5 - t.z) < t.r) top[j * bw + i] = Math.max(top[j * bw + i], t.y1);
    const L = Math.hypot(sun.x, sun.z) || 1e-3, ux = sun.x / L, uz = sun.z / L, rise = sun.y / L, dirs = []; for (let a = 0; a < 8; a++) dirs.push([Math.cos(a * Math.PI / 4), Math.sin(a * Math.PI / 4)]);
    const read = (x, z) => { const i = x | 0, j = z | 0; return i < 0 || j < 0 || i >= bw || j >= bh ? level.height(x0 + x, z0 + z) : top[j * bw + i]; };
    for (let j = 0; j < bh; j++) for (let i = 0; i < bw; i++) {
      const k = j * bw + i, h = g0[k] + 0.15; let see = 1, big = 1;
      for (let s = 1.5; s < 130; s *= 1.09, s += 0.4) { const over = read(i + 0.5 + ux * s, j + 0.5 + uz * s) - (h + rise * s); if (over > 40) { see = big = 0; break; } const soft = clamp(0.5 - over / (0.25 + s * 0.035), 0, 1); see = Math.min(see, soft); if (s > 34) big = Math.min(big, soft); if (see <= 0 && s > 34 && big <= 0) break; if (h + rise * s > 60) break; }
      let sky = 0; for (const [dx, dz] of dirs) { let m = 0; for (const s of [1.5, 3, 6, 11, 20]) m = Math.max(m, (read(i + 0.5 + dx * s, j + 0.5 + dz * s) - h) / s); sky += 1 - m / Math.hypot(1, m); }
      bakePx[k * 4] = see * 255; bakePx[k * 4 + 1] = clamp(sky / 8, 0, 1) * 255; bakePx[k * 4 + 2] = big * 255; bakePx[k * 4 + 3] = 255;
    }
    bakeTex.needsUpdate = true;
  };

  // ── the picture: tiles, finer near the lens, with a skirt to hide the seams ──
  const root = new THREE.Group(); root.name = 'land'; scene.add(root);
  const sand = sandMaterial({ tiles: true }), sandFar = sandMaterial({ tiles: false });
  const geos = [], lods = quality.landLods.map((seg) => {
    const g = new THREE.InstancedBufferGeometry(), n = seg + 3, pos = new Float32Array(n * n * 3), idx = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const sk = i === 0 || j === 0 || i === n - 1 || j === n - 1, k = (j * n + i) * 3; pos[k] = clamp((i - 1) / seg, 0, 1) * TILE; pos[k + 1] = sk ? -3 : 0; pos[k + 2] = clamp((j - 1) / seg, 0, 1) * TILE; }
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, b = a + 1, c = a + n, d = c + 1; idx.push(a, c, b, b, c, d); }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx);
    const off = new THREE.InstancedBufferAttribute(new Float32Array(cx * cz * 2), 2).setUsage(THREE.DynamicDrawUsage); g.setAttribute('aTile', off); g.instanceCount = 0;
    const m = new THREE.Mesh(g, sand); m.frustumCulled = false; m.receiveShadow = true; m.renderOrder = 1; root.add(m); geos.push(g);
    return { g, off, seg };
  });
  // round the edge the same land goes on, coarser and coarser, to the horizon
  const apron = new THREE.Mesh(apronGeometry(level, x0, z0, W, D), sandFar); apron.frustumCulled = false; apron.receiveShadow = false; apron.renderOrder = 2; root.add(apron);

  const fr = new THREE.Frustum(), pm = new THREE.Matrix4(), box = new THREE.Box3(), lo = new Float32Array(cx * cz), hi = new Float32Array(cx * cz);
  for (let cj = 0; cj < cz; cj++) for (let ci = 0; ci < cx; ci++) { let a = 1e9, b = -1e9; for (let j = 0; j <= CH; j += 2) for (let i = 0; i <= CH; i += 2) { const h = H[(cj * CH + j) * nx + ci * CH + i]; a = Math.min(a, h); b = Math.max(b, h); } lo[cj * cx + ci] = a - 3.5; hi[cj * cx + ci] = b + 5; }
  T.cull = (cam) => {
    fr.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    for (const l of lods) l.n = 0;
    for (let cj = 0; cj < cz; cj++) for (let ci = 0; ci < cx; ci++) {
      const n = cj * cx + ci, X = x0 + ci * TILE, Z = z0 + cj * TILE; box.min.set(X, lo[n], Z); box.max.set(X + TILE, hi[n], Z + TILE);
      if (!fr.intersectsBox(box)) continue;
      const d = Math.hypot(Math.max(0, Math.abs(cam.position.x - X - TILE / 2) - TILE / 2), Math.max(0, Math.abs(cam.position.z - Z - TILE / 2) - TILE / 2), Math.max(0, cam.position.y - hi[n]));
      const steep = hi[n] - lo[n] > 14 ? 1 : 0, l = lods[Math.max(0, (d < quality.landNear ? 0 : d < quality.landNear * 3.2 ? 1 : d < quality.landNear * 8 ? 2 : 3) - (d > quality.landNear ? steep : 0))]; l.off.array[l.n * 2] = X; l.off.array[l.n * 2 + 1] = Z; l.n++;
    }
    for (const l of lods) { l.g.instanceCount = l.n; l.off.needsUpdate = true; }
  };
  return T;
}

function apronGeometry(level, x0, z0, W, D) {
  const out = [0]; { let s = 4, d = 0; while (d < 1500) { d += s; out.push(d); s *= 1.32; } }
  const axis = (a, L) => { const n = Math.round(L), p = []; for (let i = out.length - 1; i > 0; i--) p.push(a - out[i]); for (let i = 0; i <= n; i++) p.push(a + L * i / n); for (let i = 1; i < out.length; i++) p.push(a + L + out[i]); return p; };
  const xs = axis(x0, W), zs = axis(z0, D), n = xs.length, m = zs.length, pos = new Float32Array(n * m * 3), rk = new Float32Array(n * m), idx = [];
  const inX = (i) => xs[i] >= x0 - 0.01 && xs[i + 1] <= x0 + W + 0.01, inZ = (j) => zs[j] >= z0 - 0.01 && zs[j + 1] <= z0 + D + 0.01;
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const k = j * n + i, deep = xs[i] > x0 + 2 && xs[i] < x0 + W - 2 && zs[j] > z0 + 2 && zs[j] < z0 + D - 2; pos[k * 3] = xs[i]; pos[k * 3 + 1] = deep ? 0 : level.height(xs[i], zs[j]); pos[k * 3 + 2] = zs[j]; rk[k] = !deep && level.rock ? level.rock(xs[i], zs[j]) : 0; }
  for (let j = 0; j < m - 1; j++) for (let i = 0; i < n - 1; i++) { if (inX(i) && inZ(j)) continue; const a = j * n + i, b = a + 1, c = a + n, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aRock', new THREE.BufferAttribute(rk, 1)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

// ── what sand looks like ──
function sandMaterial({ tiles }) {
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.96, metalness: 0, envMapIntensity: 0.9 });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n varying vec3 vW; varying float vRk; ${tiles ? 'attribute vec2 aTile; uniform sampler2D tGround; uniform vec4 uRect; uniform vec4 uBulge[4]; varying vec2 vBul;\n vec4 dwCell(vec2 p) { ivec2 n = textureSize(tGround, 0); vec2 g = clamp((p - uRect.xy) * uRect.zw * vec2(n) - 0.5, vec2(0.0), vec2(n) - 1.001), f = fract(g); ivec2 i = ivec2(g); vec4 b = texelFetch(tGround, i + ivec2(1, 0), 0), c = texelFetch(tGround, i + ivec2(0, 1), 0); if (f.x + f.y <= 1.0) { vec4 a = texelFetch(tGround, i, 0); return a + (b - a) * f.x + (c - a) * f.y; } vec4 d = texelFetch(tGround, i + 1, 0); return d + (c - d) * (1.0 - f.x) + (b - d) * (1.0 - f.y); }' : 'attribute float aRock;'}`)
      .replace('#include <beginnormal_vertex>', tiles ? `vec2 sp = position.xz + aTile; vec4 sg = dwCell(sp); vBul = vec2(0.0); float bh = 0.0; for (int i = 0; i < 4; i++) { vec2 d = sp - uBulge[i].xy; float r2 = uBulge[i].z * uBulge[i].z, e = uBulge[i].w * exp(-dot(d, d) / r2) * (1.0 - clamp(sg.a, 0.0, 1.0)); bh += e; vBul -= 2.0 * d / r2 * e; } vec3 objectNormal = normalize(vec3(-sg.g - vBul.x, 1.0, -sg.b - vBul.y));` : 'vec3 objectNormal = normal;')
      .replace('#include <begin_vertex>', tiles ? 'vec3 transformed = vec3(sp.x, sg.r + bh + position.y, sp.y); vRk = sg.a;' : 'vec3 transformed = position; vRk = aRock;')
      .replace('#include <project_vertex>', '#include <project_vertex>\n vW = transformed;')
      .replace('#include <fog_vertex>', '');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n varying vec3 vW; varying float vRk; ${tiles ? 'varying vec2 vBul;' : ''}\n${GLSL}\n vec3 sN = vec3(0.0, 1.0, 0.0); float sAO = 1.0, sRough = 0.96, sQuick = 0.0, sRockK = 0.0, sPress = 0.0;`)
      .replace('#include <shadowmap_pars_fragment>', `#include <shadowmap_pars_fragment>\n${DW_SUN}`)
      .replace('#include <color_fragment>', /* glsl */`
      {
        vec2 p = vW.xz; float camD = length(vW - cameraPosition);
        ${tiles ? 'vec4 g = dwGround(p); vec2 slope = g.gb + vBul; float kind = g.a;' : 'vec3 gn = normalize(cross(dFdx(vW), dFdy(vW))); if (gn.y < 0.0) gn = -gn; vec2 slope = -gn.xz / max(gn.y, 0.2); float kind = vRk;'}
        vec4 broad = texture2D(tDetail, p * 0.0125), mid = texture2D(tDetail, p * 0.071 + 0.3), fine = texture2D(tDetail, p * 0.63);
        float steep = length(slope), rock = smoothstep(0.30, 0.62, max(kind, 0.0) + 0.42 * (mid.b - 0.5) + 0.16 * (fine.b - 0.5)); sQuick = smoothstep(0.35, 0.75, -kind + 0.3 * (mid.b - 0.5)); sRockK = rock;
        // ── sand ──
        vec2 wd = normalize(uWindDir), wp = vec2(dot(p, vec2(-wd.y, wd.x)), dot(p, wd));
        vec4 r1 = texture2D(tRipple, wp * 0.34 + 0.02 * (mid.rg - 0.5)), r2 = texture2D(tRipple, wp * 0.113 + vec2(0.3, uTime * 0.0006));
        float calm = (1.0 - smoothstep(0.35, 0.75, steep)) * (1.0 - sQuick), strong = smoothstep(0.30, 0.72, r2.a + 0.45 * (broad.a - 0.4)), near = 1.0 - smoothstep(18.0, 75.0, camD);
        vec2 rs = (r1.rg - 0.5) * 1.25 * strong * calm * near + (r2.rg - 0.5) * 0.24 * calm * (1.0 - smoothstep(60.0, 190.0, camD));
        slope += rs.x * vec2(-wd.y, wd.x) + rs.y * wd;
        slope += (texture2D(tRipple, p.yx * 0.021 + 0.4).rg - 0.5) * 0.12 * (1.0 - sQuick);
        float crest = r1.b * strong * near;
        vec3 c = mix(uSandB, uSandA, clamp(0.60 + 0.55 * (broad.b - 0.5) + 0.30 * (mid.a - 0.5) + 0.22 * (crest - 0.35), 0.0, 1.0));
        c *= 0.94 + 0.12 * fine.b; vec4 gr = texture2D(tGrain, p * 3.1); c *= 1.0 + 0.10 * (gr.r - 0.5) * (1.0 - smoothstep(3.0, 16.0, camD));
        // grit gathers in the lee
        c = mix(c, uSandB * 0.82, 0.30 * smoothstep(0.42, 0.10, crest) * strong * near * calm);
        // loose sand on the move
        float along = dot(p, wd), across = dot(p, vec2(-wd.y, wd.x)); float rib = texture2D(tDetail, vec2(across * 0.045, along * 0.006 - uTime * (0.030 + 0.03 * uGust))).b * texture2D(tDetail, vec2(across * 0.11 + 0.4, along * 0.012 - uTime * 0.055)).b;
        c = mix(c, uSandA * 1.18, smoothstep(0.30, 0.44, rib) * (0.20 + 0.45 * uGust) * (1.0 - rock) * (1.0 - sQuick));
        ${tiles ? /* glsl */`
        // ── prints ──
        { vec2 q = p - uPrint.xy; float in_ = (1.0 - smoothstep(uPrint.z * 0.36, uPrint.z * 0.47, max(abs(q.x), abs(q.y)))) * uPrint.w;
          if (in_ > 0.01) { vec2 u = p / uPrint.z; float e = 0.030 / uPrint.z; vec2 a = texture2D(tPrint, u).rg, b = texture2D(tPrint, u + vec2(e, 0.0)).rg, d = texture2D(tPrint, u + vec2(0.0, e)).rg;
            float ha = a.g * 0.55 - a.r, hb = b.g * 0.55 - b.r, hd = d.g * 0.55 - d.r; slope += vec2(hb - ha, hd - ha) * 4.6 * in_ * (1.0 - rock); sPress = a.r * in_ * (1.0 - rock); sAO *= 1.0 - 0.42 * sPress; c = mix(c, uSandB * 0.95, 0.42 * sPress); } }` : ''}
        // ── quicksand: wet, flat, slowly turning ──
        float sw = texture2D(tDetail, p * 0.05 + 0.035 * vec2(sin(uTime * 0.21 + p.y * 0.23), cos(uTime * 0.17 + p.x * 0.21))).b; c = mix(c, uSandB * (0.30 + 0.42 * sw), sQuick * 0.92); slope = mix(slope, (texture2D(tDetail, p * 0.09 + 0.02 * sin(uTime * 0.3 + p.yx * 0.2)).rg - 0.5) * 0.35, sQuick); sRough = mix(0.96, 0.42, sQuick);
        sN = normalize(vec3(-slope.x, 1.0, -slope.y));
        // ── rock ──
        if (rock > 0.01) {
          vec3 n0 = normalize(vec3(-slope.x, 1.0, -slope.y)), nf = normalize(cross(dFdx(vW), dFdy(vW))), w = pow(abs(mix(n0, nf.y < 0.0 ? -nf : nf, smoothstep(0.5, 1.4, steep))), vec3(4.0)); w /= w.x + w.y + w.z;      // on a lip, go by the face itself or the picture smears down it
          vec4 dx = texture2D(tDetail, vW.zy * vec2(0.13, 0.15)), dy = texture2D(tDetail, vW.xz * 0.14), dz = texture2D(tDetail, vW.xy * vec2(0.13, 0.15)), d = dx * w.x + dy * w.y + dz * w.z;
          vec4 gx = texture2D(tDetail, vW.zy * vec2(0.052, 0.016)), gz = texture2D(tDetail, vW.xy * vec2(0.052, 0.016)); vec4 flute = gx * w.x + gz * w.z + vec4(0.5) * w.y; d = mix(d, flute, 0.42 * (1.0 - w.y));
          vec4 fx = texture2D(tDetail, vW.zy * 0.62), fz = texture2D(tDetail, vW.xy * 0.62), f = fx * w.x + texture2D(tDetail, p * 0.62) * w.y + fz * w.z;
          float y = vW.y * 0.42 + texture2D(tDetail, p * 0.011).a * 4.0 + d.a * 0.5, band = texture2D(tDetail, vec2(y * 0.115, 0.37)).b, thin = 0.5 + 0.5 * sin(y * 7.0 + 3.0 * band);
          vec3 rc = mix(uRockB, uRockA, smoothstep(0.36, 0.60, band)); rc = mix(rc, uRockA * vec3(1.28, 1.22, 1.12), 0.55 * smoothstep(0.60, 0.80, band)); rc *= 0.84 + 0.22 * thin * (1.0 - w.y); rc *= 0.36 + 0.86 * smoothstep(0.12, 0.62, d.b) + 0.24 * (f.b - 0.45);
          vec3 gg = vec3(0.0, dx.g - 0.5, dx.r - 0.5) * w.x + vec3(dy.r - 0.5, 0.0, dy.g - 0.5) * w.y + vec3(dz.r - 0.5, dz.g - 0.5, 0.0) * w.z + 1.5 * (vec3(0.0, 0.3 * (gx.g - 0.5), gx.r - 0.5) * w.x + vec3(gz.r - 0.5, 0.3 * (gz.g - 0.5), 0.0) * w.z) + 0.5 * (vec3(0.0, fx.g - 0.5, fx.r - 0.5) * w.x + vec3(fz.r - 0.5, fz.g - 0.5, 0.0) * w.z);
          float dust = smoothstep(0.80, 0.97, n0.y) * smoothstep(0.45, 0.62, fine.b * 0.5 + mid.b * 0.6);
          c = mix(c, mix(rc, mix(uSandB, uSandA, 0.6), dust * 0.75), rock); sN = normalize(mix(sN, normalize(n0 - gg * 2.4 * (1.0 - 0.6 * dust)), rock)); sAO *= mix(1.0, smoothstep(0.02, 0.55, d.b), rock * 0.8);
        }
        vec3 bk = texture2D(tBake, (p - uRect.xy) * uRect.zw).rgb; sAO *= mix(1.0, 0.30 + 0.70 * bk.g, dwInside(p));
        diffuseColor.rgb = c;
      }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = sRough;')
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(mat3(viewMatrix) * sN); vec3 nonPerturbedNormal = normal;')
      .replace('#include <lights_fragment_begin>', LIGHTS)
      .replace('#include <aomap_fragment>', /* glsl */`
        reflectedLight.indirectDiffuse *= sAO; reflectedLight.indirectSpecular *= sAO * mix(0.35, 1.0, sQuick);
        { // grains that happen to face you flash; and sand looks brighter edge-on toward the sun
          vec3 V = normalize(cameraPosition - vW); float camD = length(cameraPosition - vW), lit = clamp(dot(reflectedLight.directDiffuse, vec3(0.6)), 0.0, 1.0);
          vec3 gk = texture2D(tGrain, vW.xz * 1.9).rgb * 2.0 - 1.0; float s = max(dot(normalize(sN * 0.55 + gk), normalize(V + uSunDir)), 0.0);
          float spark = smoothstep(0.985, 1.0, s) * step(0.80, texture2D(tGrain, vW.xz * 0.83 + 0.21).a) * (1.0 - smoothstep(3.0, 17.0, camD)) * (1.0 - sRockK) * (1.0 - sQuick);
          reflectedLight.directSpecular += uSunCol * spark * uGlint * 2.6 * lit;
          float graze = pow(1.0 - max(dot(sN, V), 0.0), 5.0) * pow(max(dot(-V, uSunDir), 0.0), 2.0); reflectedLight.directSpecular += uSunCol * uSandA * graze * 0.30 * lit * (1.0 - sRockK);
        }`)
      .replace('#include <fog_fragment>', HAZE_FRAG);
  };
  mat.customProgramCacheKey = () => 'dwsand' + tiles;
  return mat;
}
