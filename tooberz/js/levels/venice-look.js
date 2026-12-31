// VENICE, HOW IT LOOKS. The houses, the people and the one material are the ones of flooded-town-house.js, in other clothes:
// pointed windows, striped poles, stone bridges, lanterns that lie down in the water, a host with a mouth you ride through,
// and fireworks over the lagoon. All of it is one night long.
import * as THREE from '../../vendor/three.module.min.js';
import { LOWS, BIG, MASK, GRAND } from './venice.js?v=58';
import { shine, hazeGeo, hazeMat } from './flooded-town-look.js?v=58';
import { Buf, townMat, house, plain, TILES, pose, clamp, mix, sh, PI, PLASTER, STONE, WOOD, PAINT, CLOTH, BODY, IRON, NEON, BLOOM, leaves, crate, rope, washing, sagAt } from './flooded-town-house.js?v=58';
import { BOARDS, unpack, person, glowAt, HOLD } from './flooded-town-things.js?v=58';

const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const WALLS = ['#d98a6a', '#e8c48a', '#c9756a', '#f0dcc0', '#bb8f9c', '#d4a24e', '#d9a48c', '#c2604e', '#a8b8b8'], SHUTS = ['#1f5a4c', '#2b4a78', '#7a2f3a', '#3a4a34', '#efe4cd'], CREAM = '#f4ead6', MARBLE = '#e9e2d6', INK = '#17181f', IRONC = '#2b3038', GOLD = '#ffcf4a', WARM = ['#ffb03a', '#ff8a5a', '#ffd98a'], POLES = [['#d9304a', '#fbf1dc'], ['#2f6fc0', '#fbf1dc'], ['#2c9a6a', '#fbf1dc']];
const rng = (R, n) => { const f = R.mulberry(n); f.pick = a => a[f() * a.length | 0]; return f; };

export function build(view, add, R, kit) {
  const { phone } = kit; kit.signs(BOARDS); unpack(kit.AT); const mat = townMat(kit.time, kit.sheet), soft = townMat(kit.time, kit.sheet, 1), clear = townMat(kit.time, kit.sheet); clear.fog = false; kit.town = mat; kit.townSoft = soft;
  const K = kit.keep('venice' + phone, () => shape(R, phone, kit.AT)), len = phone ? 63 : 42, reach = 140, FULL = 44;
  for (const { k, g } of K.sets) { const m = add(new THREE.Mesh(g, mat)); m.castShadow = m.receiveShadow = !phone; view.banks.push({ m, s: (k + .5) * len, near: -len / 2 - (phone ? 9 : 14), far: len / 2 + (phone ? FULL : reach) }); }
  for (const { k, g } of K.afar) { const m = add(new THREE.Mesh(g, mat)); view.banks.push({ m, s: (k + .5) * len, near: len / 2 + FULL, far: len / 2 + reach }); }
  const far = add(new THREE.Mesh(K.far, clear)); far.renderOrder = 9; view.banks.push({ m: far, s: 700, near: -200, far: 250 });
  const haze = add(new THREE.Mesh(K.haze, hazeMat(phone))); haze.renderOrder = 6; haze.frustumCulled = false;
  const sky = add(new THREE.Points(kit.keep('fireworks' + phone, () => fireworks(R, phone)), sparkMat(kit.time))); sky.frustumCulled = false; sky.renderOrder = 10; view.sideFalls = [];
  const lights = K.lamps, N = phone ? 4 : 8, uL = { value: Array.from({ length: N }, () => new THREE.Vector4()) }, uC = { value: Array.from({ length: N }, () => new THREE.Vector3()) }, none = { value: new THREE.Vector4(-1e4, 1, 0, 0) }, beam = { value: new THREE.Vector4() }, col = new THREE.Color(); let water = null, was = -1e9;
  return {
    update() {
      if (!water) { water = view.white?.mesh?.material; if (water) shine(water, uL, uC, N, none, beam); }
      const z = view.camera ? -view.camera.position.z : 0; sky.visible = z > 330; sky.material.uniforms.uOn.value = smooth(400, 500, z); if (Math.abs(z - was) < .5) return; was = z;
      const near = [], all = lights.filter(l => -l.z > z + 7 && -l.z < z + 75).sort((a, b) => (-a.z - z) / a.k - (-b.z - z) / b.k), wet = .3 + .4 * smooth(120, 270, z);
      for (const l of all) { if (near.length === N) break; if (!near.some(o => Math.hypot(o.x - l.x, o.z - l.z) < 5)) near.push(l); }
      for (let i = 0; i < N; i++) { const l = near[i]; if (!l) { uL.value[i].w = 0; continue; } const d = -l.z - z; uL.value[i].set(l.x, l.y, l.z, wet * l.k * smooth(7, 13, d) * smooth(75, 50, d)); col.set(l.c); uC.value[i].set(col.r, col.g, col.b); }
    },
    free() { for (const m of [mat, soft, clear, haze.material, sky.material]) m.dispose(); },
  };
}
export const marks = () => false, scatter = () => false;
const FLAGS = ['#c9304a', '#2f6fc0', '#2c9a6a'];
export function piece(id, i, body, kit) {
  if (id !== 'gondola') return; const m = new THREE.Mesh(kit.keep('gondola' + i, () => { const b = new Buf(kit.R, 0); gondola(b, rng(kit.R, 5 + i), FLAGS[i % 3], i); return b.geo(); }), kit.town); m.castShadow = m.receiveShadow = !kit.phone; return m;
}
export function raft(r, kit) {
  const m = new THREE.Mesh(kit.keep('raft' + r.look + r.c + kit.phone, () => { const b = new Buf(kit.R, 0), rnd = rng(kit.R, 31 + r.hx * 10 + r.c.charCodeAt(2)); b.lean = kit.phone; if (r.look === 'boat') { b.push(pose(0, -.15, 0)); gondola(b, rnd, r.c, 3); b.pop(); } else stall(b, rnd, r); return b.geo(); }), kit.townSoft); m.castShadow = m.receiveShadow = !kit.phone; return m;
}

// ── people in masks ────────────────────────────────────────────────────────
const CLOAK = ['#7a2f8f', '#c9304a', '#1f4f8f', '#1f7a5a', '#2a2436', '#d98a1f'];
function masked(b, r, o = {}) {
  const c = o.shirt || r.pick(CLOAK), face = o.face || r.pick(['#fffaf0', '#fffaf0', GOLD, '#e8e4ff']); person(b, r, { hat: 'bald', tash: false, legs: sh(c, .6), ...o, shirt: c }); const wv = b.wv; b.wv = () => .1;
  b.blob(0, 1.17, .2, .3, .17, .16, .8, .9, face, BODY, 5, 10); for (const s of [-1, 1]) { b.blob(s * .13, 1.18, .345, .075, .055, .03, 1, 1, INK, BODY, 4, 7); b.blob(s * .3, 1.32, .2, .08, .12, .05, 1, 1, face, BODY, 4, 6); }
  if (r() < .35) { b.push(pose(0, 1.1, .3, 0, PI / 2 + .25)); b.drum(0, 0, 0, .55, .1, .02, face, BODY, 7, false); b.pop(); }      // the doctor's nose
  if (r() < .5) { b.drum(0, -.02, 1.32, 1.38, .5, .44, INK, BODY, 12); b.drum(0, -.02, 1.38, 1.6, .27, .24, INK, BODY, 10); b.drum(0, -.02, 1.38, 1.43, .28, .28, c, BODY, 10, false); } else for (let i = 0; i < 7; i++) { const a = (i - 3) * .36; b.push(pose(Math.sin(a) * .3, 1.2 + Math.cos(a) * .3, -.06, 0, 0, -a)); b.blob(0, .22, 0, .075, .3, .05, 1, 1, i % 2 ? c : r.pick(['#ff5a7a', GOLD, '#4fd0e0', '#a6ff6a']), BODY, 4, 6); b.pop(); }
  b.wv = wv;
}
// ── a gondola, its bow to local -z ─────────────────────────────────────────
function gondola(b, r, c, seed) {
  const n = 14, P = i => { const f = i / n, z = mix(3.9, -3.9, f), k = Math.sin(PI * mix(.06, .94, f)), y = .34 + 1.25 * Math.abs(f - .5) ** 3 * 6; return [z, .74 * k ** .8, y]; };
  for (let i = 0; i < n; i++) { const [z0, w0, y0] = P(i), [z1, w1, y1] = P(i + 1); for (const s of [-1, 1]) { const a = [s * w0, y0, z0], e = [s * w1, y1, z1], d = [s * w1 * .45, -.32, z1], g = [s * w0 * .45, -.32, z0]; s > 0 ? b.quad(g, d, e, a, INK, PAINT) : b.quad(d, g, a, e, INK, PAINT); const a2 = [s * w0 * .86, y0 + .03, z0], e2 = [s * w1 * .86, y1 + .03, z1]; s > 0 ? b.quad(a, e, e2, a2, GOLD, PAINT) : b.quad(e, a, a2, e2, GOLD, PAINT); }
    b.quad([-w0 * .86, y0 - .12, z0], [w0 * .86, y0 - .12, z0], [w1 * .86, y1 - .12, z1], [-w1 * .86, y1 - .12, z1], i > 2 && i < 11 ? '#6a2432' : INK, WOOD); }
  b.box(-.05, .05, .95, 2.1, -4.05, -3.8, '#dfe6ee', PAINT, 'lrtbkf'); for (let i = 0; i < 6; i++) b.box(-.05, .05, 1.05 + i * .15, 1.13 + i * .15, -4.35, -4.05, '#dfe6ee', PAINT, 'lrtbkf'); b.blob(0, 2.15, -4.08, .07, .2, .3, 1, 1, '#dfe6ee', PAINT, 5, 9); b.rod([0, .9, 3.8], [0, 1.65, 4.15], .07, '#dfe6ee', PAINT, 6);
  b.box(-.55, .55, .3, .62, .5, 1.05, c, CLOTH, 'lrtkf'); b.box(-.6, .6, .55, 1.15, 1.05, 1.2, c, CLOTH, 'lrtkf'); b.blob(0, 1.2, 1.12, .34, .22, .1, 1, 1, GOLD, PAINT, 5, 10);
  for (const s of seed % 2 ? [0] : [-1, 1]) { b.push(pose(s * .27, .55, .72, PI + s * .3)); masked(b, r, { right: [.45, 1.45, .15], hold: s ? HOLD.can : HOLD.hanky }); b.pop(); }
  b.push(pose(.12, .75, 2.55, PI)); b.box(-.17, .17, -.4, .15, -.1, .1, INK, BODY, 'lrf'); person(b, r, { hat: 'boater', shirt: '#fbf1dc', right: [.62, .9, .3], left: [-.3, .75, .5], tash: true }); for (const y of [.26, .44, .62]) b.blob(0, y, 0, .355, .05, .285, .8, .85, '#d9304a', BODY, 4, 12); b.pop();
  b.rod([-.4, 1.9, 2.1], [-1.75, -.7, 3.4], .045, '#9a6a3c', WOOD, 6); b.box(-1.95, -1.6, -1.3, -.6, 3.38, 3.46, '#9a6a3c', WOOD, 'lrtbkf');
  b.rod([0, .5, -2.7], [0, 1.45, -2.7], .03, IRONC); b.blob(0, 1.62, -2.7, .19, .24, .19, 1, 1, '#ffd890', NEON, 6, 9);
}
const STUFF = {
  masks(b, r) { for (let i = 0; i < 8; i++) { const x = -1.25 + i % 4 * .83, y = i > 3 ? 1.95 : 1.3, c = r.pick(['#fffaf0', GOLD, '#ff8fb8', '#9fd0ff', '#c9a6ff']); b.blob(x, y, .74, .24, .28, .1, .9, 1, c, PAINT, 6, 12); for (const s of [-1, 1]) b.blob(x + s * .09, y + .05, .835, .055, .04, .02, 1, 1, INK, PAINT, 4, 7); b.blob(x, y - .12, .84, .06, .025, .02, 1, 1, '#c9304a', PAINT, 3, 7); for (let k = 0; k < 3; k++) b.blob(x + (k - 1) * .11, y + .34, .72, .06, .17, .04, 1, 1, r.pick(BLOOM), PAINT, 4, 6); } b.rod([-1.5, 1.68, .7], [1.5, 1.68, .7], .03, IRONC); b.rod([-1.5, 2.36, .7], [1.5, 2.36, .7], .03, IRONC); },
  lemons(b) { for (let l = 0; l < 4; l++) for (let i = 0; i < 6 - l; i++) b.blob((i - (5 - l) / 2) * .4, 1.08 + l * .3, .6, .2, .18, .18, 1, 1, i % 3 ? '#ffd21f' : '#ff9a3c', PAINT, 6, 10); },
};
function stall(b, r, q) {
  const c = [q.c, '#fbf1dc'], band = q.look === 'band'; b.box(-q.hx, q.hx, -.3, .3, -q.hz, q.hz, '#7a5238', WOOD, 'lrbtkf'); b.box(-q.hx - .05, q.hx + .05, .2, .32, q.hz, q.hz + .06, GOLD, PAINT, 'f');
  if (band) { for (const [i, x] of [[0, -.95], [1, 0], [2, .95]]) { b.push(pose(x, .42, -.1 + .2 * (i % 2))); masked(b, r, { shirt: q.c, left: i === 1 ? [-.3, .5, .5] : [-.35, .75, .4], right: [.3, i === 1 ? .55 : .8, .45], shake: 1, bob: .2 }); if (i === 1) { b.blob(0, .5, .52, .42, .3, .16, .7, .8, '#d9304a', PAINT, 6, 10); b.box(-.3, .3, .3, .7, .66, .7, '#fffaf0', PAINT, 'f'); } else { b.push(pose(-.1, .75, .42, 0, 0, i ? -.9 : .9)); b.blob(0, 0, 0, .16, .24, .07, 1, 1, '#a85a28', PAINT, 6, 10); b.box(-.03, .03, .2, .62, -.02, .03, '#5a3018', PAINT, 'lrtf'); b.pop(); } b.pop(); } }
  else { b.box(-1.4, 1.4, .3, .95, .4, .85, q.c, PAINT, 'lrtbkf'); STUFF[q.look]?.(b, r); b.push(pose(.1, .42, -.35)); masked(b, r, { right: [.5, 1.5, .1], hold: HOLD.hanky }); b.pop(); }
  for (const i of [-1, 1]) for (const j of [-1, 1]) b.rod([i * (q.hx - .1), .3, j * (q.hz - .1)], [i * (q.hx - .1), 2.75, j * (q.hz - .1)], .045, GOLD, PAINT, 6);
  const n = 8, X = q.hx + .1, Z = q.hz + .2; for (let i = 0; i < n; i++) { const a = mix(-X, X, i / n), e = mix(-X, X, (i + 1) / n), k = c[i % 2]; b.both([a, 2.6, Z], [e, 2.6, Z], [0, 3.6, 0], [0, 3.6, 0], k, CLOTH, null, sh(k, .7)); b.both([e, 2.6, -Z], [a, 2.6, -Z], [0, 3.6, 0], [0, 3.6, 0], k, CLOTH, null, sh(k, .7)); b.both([a, 2.35, Z], [e, 2.35, Z], [e, 2.6, Z], [a, 2.6, Z], k, CLOTH); }
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const z = s * mix(-Z, Z, i / 4), z1 = s * mix(-Z, Z, (i + 1) / 4); b.both([s * X, 2.6, z1], [s * X, 2.6, z], [0, 3.6, 0], [0, 3.6, 0], c[i % 2], CLOTH, null, sh(c[i % 2], .7)); }
  b.blob(0, 3.68, 0, .12, .14, .12, 1, 1, GOLD, PAINT, 5, 8); for (const x of [-X + .3, X - .3]) b.blob(x, 2.15, Z, .17, .22, .17, 1, 1, '#ffc060', NEON, 5, 8);
}

// ── stone ──────────────────────────────────────────────────────────────────
/** a row of pointed windows with light behind them, standing out from a wall: from x0 to x1, its sill at y */
function loggia(b, x0, x1, y, h, z, lit) {
  const n = Math.max(2, Math.round((x1 - x0) / .82)), w = (x1 - x0) / n; b.box(x0 - .14, x1 + .14, y - .16, y, z - .1, z + .34, MARBLE, STONE, 'lrtbf'); b.box(x0 - .14, x1 + .14, y + h + .42, y + h + .62, z - .05, z + .22, MARBLE, STONE, 'lrtbf');
  for (let i = 0; i < n; i++) { const a = x0 + i * w, m = a + w / 2, e = a + w, k = lit ? (i * 7 % 5 ? '#ffbe62' : '#ff9a48') : '#22304e', H = y + h, T = H + .42; b.quad([a, y, z + .02], [e, y, z + .02], [e, H, z + .02], [a, H, z + .02], k, lit ? NEON : PAINT);
    // the point: two curves that meet, and the stone round them
    const L = [[a + .06, H - .3], [a + .1, H - .02], [a + w * .3, H + .16], [m, T - .06]]; for (let j = 0; j < 3; j++) { const [p, q] = L[j], [s, t] = L[j + 1]; b.quad([p, q, z + .02], [m, q, z + .02], [m, t, z + .02], [s, t, z + .02], k, lit ? NEON : PAINT); b.quad([2 * m - s, t, z + .02], [m, t, z + .02], [m, q, z + .02], [2 * m - p, q, z + .02], k, lit ? NEON : PAINT);
      b.quad([a, q, z + .12], [p, q, z + .12], [s, t, z + .12], [a, t, z + .12], MARBLE, STONE); b.quad([2 * m - p, q, z + .12], [e, q, z + .12], [e, t, z + .12], [2 * m - s, t, z + .12], MARBLE, STONE); } }
  for (let i = 0; i <= n; i++) { const x = x0 + i * w; b.drum(x, z + .12, y, y + h - .24, .075, .065, MARBLE, STONE, 7, false); b.box(x - .13, x + .13, y + h - .3, y + h - .16, z, z + .26, MARBLE, STONE, 'lrbf'); }
  if (!b.lean) for (let i = 0; i < n * 2; i++) b.drum(x0 + (i + .5) * w / 2, z + .3, y, y + .5, .05, .05, MARBLE, STONE, 5, false); b.box(x0 - .05, x1 + .05, y + .5, y + .6, z + .2, z + .38, MARBLE, STONE, 'lrtbf');
}
/** an arch over the water, its feet in it: half span w, spring y0, crown y1, half as thick as T, the road above it top + rise */
function span(b, w, y0, y1, T, rise, c) {
  const n = b.lean ? 10 : 18, p = i => { const a = PI * (1 - i / n); return [Math.cos(a) * w, y0 + Math.sin(a) * (y1 - y0)]; }, road = x => y1 + .5 + rise * (1 - Math.min(1, Math.abs(x) / (w + 1.6)) ** 2) - rise * .55, W = w + 1.7;
  for (let i = 0; i < n; i++) { const [a, e] = p(i), [g, h] = p(i + 1), ta = road(a), tg = road(g), v = sh(c, .82 + .3 * ((i * 5) % 4) / 4), k = 1.09, o = ([x, y]) => [x * k, y0 + (y - y0) * k + .06];
    b.quad([a, e, T], [g, h, T], [g, tg, T], [a, ta, T], c, STONE); b.quad([g, h, -T], [a, e, -T], [a, ta, -T], [g, tg, -T], c, STONE); b.quad([g, h, T], [a, e, T], [a, e, -T], [g, h, -T], sh(c, .55), STONE); const u = o([a, e]), q = o([g, h]); b.quad([a, e, T + .1], [g, h, T + .1], [...q, T + .1], [...u, T + .1], sh(MARBLE, .85 + .2 * (i % 2)), STONE); b.quad([q[0], q[1], T + .1], [u[0], u[1], T + .1], [u[0], u[1], T], [q[0], q[1], T], MARBLE, STONE); }
  for (const s of [-1, 1]) { const q = [s * w, y0], z = s > 0 ? [w, W] : [-W, -w]; b.quad([z[0], -3, T], [z[1], -3, T], [z[1], road(W), T], [z[0], road(w), T], c, STONE); b.quad([z[1], -3, -T], [z[0], -3, -T], [z[0], road(w), -T], [z[1], road(W), -T], c, STONE); s > 0 ? b.quad([q[0], -3, -T], [q[0], -3, T], [q[0], y0, T], [q[0], y0, -T], sh(c, .7), STONE) : b.quad([q[0], -3, T], [q[0], -3, -T], [q[0], y0, -T], [q[0], y0, T], sh(c, .7), STONE); }
  const m = 14; for (let i = 0; i < m; i++) { const a = mix(-W, W, i / m), g = mix(-W, W, (i + 1) / m), ya = road(a), yg = road(g); b.quad([a, ya, T], [g, yg, T], [g, yg, -T], [a, ya, -T], '#b9a88f', STONE);
    for (const s of [1, -1]) { const z = s * T, q = [[a, ya + .82, z + .1], [g, yg + .82, z + .1], [g, yg + .98, z + .1], [a, ya + .98, z + .1]]; b.quad(...q, MARBLE, STONE); b.quad([a, ya + .98, z + .1], [g, yg + .98, z + .1], [g, yg + .98, z - .1], [a, ya + .98, z - .1], MARBLE, STONE); b.quad([a, ya, z + .1], [g, yg, z + .1], [g, yg + .13, z + .1], [a, ya + .13, z + .1], MARBLE, STONE); for (const f of b.lean ? [.5] : [.17, .5, .83]) b.drum(mix(a, g, f), z, mix(ya, yg, f), mix(ya, yg, f) + .84, .075, .075, MARBLE, STONE, 5, false); } }
  return road;
}
const dome = (b, x, y, z, r, c = '#8fb0b4') => { b.drum(x, z, y - r * .7, y, r * .94, r * .94, MARBLE, STONE, 16, false); if (!b.lean) for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI; b.blob(x + Math.cos(a) * r * .95, y - r * .36, z + Math.sin(a) * r * .95, r * .1, r * .22, r * .1, 1, 1, '#ffbe62', NEON, 4, 6); } b.blob(x, y, z, r * 1.04, r * 1.1, r * 1.04, 1, 1, c, PAINT, 8, 18, (s, u) => Math.cos(u * 8) > .82 ? [sh(c, .7), PAINT] : null, 0); b.drum(x, z, y + r * 1.05, y + r * 1.45, r * .2, r * .16, MARBLE, STONE, 8); b.blob(x, y + r * 1.5, z, r * .2, r * .24, r * .2, 1, 1, c, PAINT, 5, 9, null, 0); b.rod([x, y + r * 1.7, z], [x, y + r * 2.1, z], r * .03, GOLD, PAINT); b.blob(x, y + r * 2.1, z, r * .08, r * .08, r * .08, 1, 1, GOLD, PAINT, 5, 7); };
function belfry(b, h, c) { b.box(-2, 2, -4, h, -2, 2, c, PLASTER, 'lrkf'); for (const s of [-1, 1]) { b.box(s * 1.75 - .22, s * 1.75 + .22, -4, h, 2, 2.12, sh(c, 1.12), STONE, 'lrf'); } for (const y of [h * .4, h * .7]) b.box(-2.1, 2.1, y, y + .25, -2.1, 2.1, MARBLE, STONE, 'lrkftb'); b.box(-2.3, 2.3, h, h + .5, -2.3, 2.3, MARBLE, STONE, 'lrkftb'); b.box(-1.8, 1.8, h + .5, h + 4, -1.8, 1.8, '#ffb860', NEON, 'lrkf'); for (let k = 0; k < 4; k++) { b.push(pose(0, 0, 0, k * PI / 2)); for (const x of [-1.9, -.65, .65, 1.9]) b.drum(x, 1.9, h + .5, h + 4, .2, .18, MARBLE, STONE, 7, false); b.pop(); } b.box(-2.3, 2.3, h + 4, h + 4.6, -2.3, 2.3, MARBLE, STONE, 'lrkftb'); b.push(pose(0, 0, 0, PI / 4)); b.drum(0, 0, h + 4.6, h + 11, 2.9, .05, '#3f8f86', PAINT, 4, false); b.pop(); b.blob(0, h + 11.2, 0, .28, .3, .28, 1, 1, GOLD, PAINT, 6, 9); }

/** the host: a mask as wide as the canal with its mouth open. w: half the river */
function host(b, w, r) {
  const n = b.lean ? 16 : 30, T = .8, mw = w - 1.1, my = 6.7, top = 15.6, out = i => { const a = PI * (1 - i / n), x = Math.cos(a), y = Math.sin(a); return [x * (w + 1.5 + .6 * y), -1 + (top + 1) * y ** .72]; }, mouth = i => { const a = PI * (1 - i / n), x = Math.cos(a), y = Math.sin(a); return [x * mw, 1.4 + (my - 1.4) * Math.abs(y) ** .8 - .9 * Math.exp(-(((x) / .3) ** 2))]; };
  const M = 7, at = (i, j) => { const o = out(i), q = mouth(i), f = j / M; return [mix(q[0], o[0], f), mix(q[1], o[1], f), T + 1.7 * Math.sin(PI * clamp(f * 1.02, 0, 1)) ** .7]; }, skin = (x, y) => y < 7.8 && Math.abs(Math.abs(x) - w * .78) < 1.5 && y > 4.6 ? '#ff9f98' : '#fff6e4';
  for (let i = 0; i < n; i++) for (let j = 0; j < M; j++) { const a = at(i, j), c = at(i + 1, j), d = at(i + 1, j + 1), e = at(i, j + 1), m = [(a[0] + d[0]) / 2, (a[1] + d[1]) / 2]; b.quad(a, c, d, e, j === 0 ? '#d9304a' : skin(...m), PAINT); }
  for (let i = 0; i < n; i++) { const q = mouth(i), p = mouth(i + 1); b.quad([p[0], p[1], T], [q[0], q[1], T], [q[0], q[1], -1.4], [p[0], p[1], -1.4], '#8f1f34', PAINT); const o = out(i), v = out(i + 1); b.quad([o[0], o[1], T], [v[0], v[1], T], [v[0], v[1], -1.4], [o[0], o[1], -1.4], '#d8ccb8', PAINT); b.quad([v[0], v[1], -1.4], [o[0], o[1], -1.4], [q[0], q[1], -1.4], [p[0], p[1], -1.4], '#6a4a6a', PAINT); }
  for (let i = 0; i < 7; i++) { const x = (i - 3) * mw * .19, y = 1.4 + (my - 1.4) * Math.sqrt(1 - (x / mw) ** 2) ** .8 - .9 * Math.exp(-((x / mw / .3) ** 2)); b.blob(x, y - .12, T + .2, mw * .088, .5, .3, .5, .7, '#ffffff', PAINT, 6, 10); }      // teeth
  for (const s of [-1, 1]) { const x = s * w * .42, y = 10.4, z = 2.15; b.push(pose(x, y, z, 0, 0, s * .16)); b.blob(0, 0, 0, w * .27, 1.35, .55, 1, 1, s > 0 ? '#c9304a' : '#2f6fc0', PAINT, 8, 18); b.blob(0, 0, .3, w * .2, .92, .45, 1, 1, INK, PAINT, 7, 16); b.blob(0, -.05, .62, .62, .66, .3, 1, 1, '#ffd060', NEON, 6, 12); b.blob(0, -.05, .86, .24, .5, .12, 1, 1, INK, PAINT, 6, 10); b.box(-w * .26, w * .26, 1.45, 1.8, .2, .55, INK, PAINT, 'lrtbf'); b.pop(); glowAt(b, x, y, z + 1, '#ffc060', 4, 1.6);
    // half a jester's hat on each side, with a bell on it
    const c = s > 0 ? '#c9304a' : '#2f6fc0', H = [[s * w * .35, 14.2, 0, 2.7], [s * w * .75, 17, -.2, 2], [s * (w + .8), 18.2, -.2, 1.3], [s * (w + 2.6), 16.6, 0, .7]]; for (let j = 0; j < 3; j++) { const [x0, y0, z0, r0] = H[j], [x1, y1, z1, r1] = H[j + 1], d = new THREE.Vector3(x1 - x0, y1 - y0, z1 - z0), l = d.length(); b.push(new THREE.Matrix4().compose(new THREE.Vector3(x0, y0, z0), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1))); b.drum(0, 0, 0, l * 1.02, r0, r1, null, PAINT, 14, true, k => k % 4 < 2 ? c : sh(c, .72)); b.pop(); } b.blob(s * (w + 2.9), 15.9, 0, .85, .85, .85, 1, 1, GOLD, PAINT, 8, 14); glowAt(b, s * (w + 2.9), 15.9, 0, '#ffcf6a', 2.6, .8); }
  b.push(pose(0, 14.6, 0)); b.drum(0, -.2, 0, 5.4, 2.7, .7, null, PAINT, 16, true, k => k % 4 < 2 ? '#7a3fb0' : '#ffcf4a'); b.blob(0, 5.9, -.2, .9, .9, .9, 1, 1, GOLD, PAINT, 8, 14); b.pop(); for (let i = 0; i < 15; i++) { const x = mix(-w - .6, w + .6, i / 14); b.blob(x, 13.1 + 1.5 * Math.sqrt(Math.max(0, 1 - (x / (w + 2)) ** 2)), 1.25, .5, .5, .5, 1, 1, i % 2 ? GOLD : '#fff6e4', i % 2 ? PAINT : NEON, 5, 9); }
  b.blob(0, 8.4, 2.9, .75, 1.35, .9, 1, 1, '#fff0d8', PAINT, 8, 14);
}

// ── the canals ─────────────────────────────────────────────────────────────
function shape(R, phone, AT) {
  const CH = phone ? 63 : 42, r = rng(R, 5151), sets = new Map(), afar = new Map(), lamps = [], END = 566;
  const at = s => { const k = Math.floor(s / CH); if (!sets.has(k)) { const b = new Buf(R); b.lean = phone; b.lamps = lamps; sets.set(k, b); } return sets.get(k); };
  const plainAt = s => { const k = Math.floor(s / CH); if (!afar.has(k)) { const b = new Buf(R); b.lean = true; afar.set(k, b); } return afar.get(k); }, both = s => phone ? [at(s), plainAt(s)] : [at(s)];
  const X = (s, side, d) => R.cx(s) + side * (R.halfW(s) + d), yaw = s => -Math.atan(R.dcx(s)), wide = s => Math.hypot(1, R.dcx(s)), hw = s => R.halfW(s) / wide(s), clear = s => R.surfY(s - 11) + 6.4, isDrop = (s, a = 6, c = a) => R.DROPS.some(([d]) => s > d - a && s < d + c), bridged = (s, a) => [...LOWS, BIG, MASK].some(q => Math.abs(q - s) < a);
  const front = (s0, s1, side, d) => { const a = new THREE.Vector3(X(s0, side, d), 0, -s0), c = new THREE.Vector3(X(s1, side, d), 0, -s1), u = c.clone().sub(a), W = u.length(); u.normalize(); if (side > 0) u.negate(); const n = new THREE.Vector3().crossVectors(u, new THREE.Vector3(0, 1, 0)), m = a.add(c).multiplyScalar(.5); return { W, M: y => new THREE.Matrix4().makeBasis(u, new THREE.Vector3(0, 1, 0), n).setPosition(m.x, y, m.z) }; };
  const across = (s, y = 0) => pose(R.cx(s), R.surfY(s) + y, -s, yaw(s));

  const cuts = [...R.DROPS.flatMap(([d]) => [d - 2.2, d + 2.4]), ...LOWS.flatMap(s => [s - 1.6, s + 1.6]), BIG - 3, BIG + 3, MASK - 1.6, MASK + 1.6].sort((a, b) => a - b); let hs = 0;
  for (const side of [-1, 1]) { let last = '', s = -34; while (s < END) {
    const big = s > GRAND[0] - 12 && s < 402; let W = 5.4 + r() * 3.6 + (big ? 1.6 : 0); const cut = cuts.find(c => c > s + .5 && c < s + W + 2.4); if (cut) W = cut - s;
    const e = s + W, b = at(s), y = Math.min(R.surfY(e), R.surfY((s + e) / 2)) + .05; let wall; do wall = r.pick(WALLS); while (wall === last); last = wall;
    const f = front(s, e, side, -.3), flat = r() < .2, o = { floors: big ? 3 : 2 + (r() * 2.4 | 0), fh: 2.8 + r() * .35, bay: phone ? 2.7 : 2.1 + r() * .5, D: 8, wall, shut: r.pick(SHUTS), trim: MARBLE, frame: '#e8dcc8', shop: false, night: .8, lit: .62, hood: r() < .5, course: r() < .6, quoins: !phone && r() < .4, flat, rise: 1.5 + r() * .7, vine: r() < .14, pipe: r() < .3, lane: s > 180 && s < 262, folk: 0, tile: TILES[hs++ * 7 % 4], still: false };
    b.push(f.M(y)); house(b, r, f.W, o, AT);
    if (W > 4.6 && r() < (big ? .95 : .62)) { const m = Math.min(f.W * .36, 2.5), fl = big && r() < .6 ? [0, 1] : [0]; for (const q of fl) loggia(b, -m, m, 2.75 + q * o.fh + .55, 1.35, .06, r() < .85); glowAt(b, 0, 4.3, .8, '#ffa850', 2.6, .55);
      if (r() < (phone ? .3 : .7)) for (const x of [-m * .55, m * .4]) if (r() < .75) { b.push(pose(x, 2.85 + .55, .5, (r() - .5) * .8)); masked(b, r, { right: r() < .6 ? [.5, 1.5, .15] : undefined, hold: r() < .4 ? HOLD.can : r() < .5 ? HOLD.hanky : undefined }); b.pop(); } }
    // steps down to the water, and a lamp over the door
    if (r() < .55 && !isDrop(s + W / 2, 4)) { b.box(-1, 1, -3, .18, 0, .55, '#9aa08e', STONE, 'lrtf'); b.box(-1, 1, -3, -.12, .55, .95, '#7f8a78', STONE, 'lrtf'); }
    if (r() < .5) { b.rod([1.1, 2.35, 0], [1.1, 2.6, .5], .03, IRONC); b.blob(1.1, 2.2, .5, .17, .23, .17, 1, 1, '#ffc870', NEON, 5, 8); glowAt(b, 1.1, 2.2, .5, '#ffb050', 1.7, .8); }
    b.pop(); if (phone) { const q = plainAt(s); q.push(f.M(y)); plain(q, f.W, o, AT); q.pop(); } s = e;
  } }
  // over the roofs: domes and bell towers, one to each straight
  for (const [s, side, d, h, c] of [[62, 1, 11, 20, '#c9756a'], [176, -1, 11, 23, '#d98a6a'], [300, 1, 13, 27, '#c9684e'], [402, -1, 15, 30, '#c9604a'], [520, 1, 12, 22, '#d98a6a']]) for (const b of both(s)) { b.push(pose(X(s, side, d), R.surfY(s) + 3, -s, .3 * side)); belfry(b, h, c); b.pop(); }
  for (const [s, side, d, q] of [[116, -1, 14, 5], [250, 1, 15, 6.4], [326, -1, 15, 7], [470, 1, 14, 5.6]]) for (const b of both(s)) dome(b, X(s, side, d), R.surfY(s) + 13 + q * .4, -s, q);

  // the low ones. Whoever is up there is waiting to see somebody's hat come off
  LOWS.forEach((s, i) => { for (const b of both(s)) { const w = hw(s) - .15; b.push(across(s)); const road = span(b, w, .7, 3.15, 1.35, 1.2, ['#b89a86', '#a8998a', '#c0a088', '#a89a94'][i]); for (const k of [-1, 1]) { b.box(k * 5.1 - .62, k * 5.1 + .62, -3, Math.min(3, .7 + 2.45 * Math.sqrt(Math.max(0, 1 - (5.1 / w) ** 2)) + .2), -1.35, 1.35, '#a8998a', STONE, 'lrkf'); b.push(pose(k * 5.1, 0, 1.3)); b.drum(0, 0, -3, 1.4, .72, .3, '#9a8c80', STONE, 6); b.pop();
      const x = k * w * .56; b.rod([x, road(x), 1.35], [x, road(x) + 2.3, 1.35], .055, IRONC); b.blob(x, road(x) + 2.5, 1.35, .22, .3, .22, 1, 1, '#ffd08a', NEON, 6, 9); glowAt(b, x, road(x) + 2.5, 1.35, '#ffb860', 2.6, 1.3); }
    b.box(-1.7, 1.7, 3.3, 3.95, 1.46, 1.56, '#ffcf4a', PAINT, 'lrtbf'); for (let q = -4; q <= 4; q++) b.quad([q * .38 - .12, 3.32, 1.58], [q * .38 + .08, 3.32, 1.58], [q * .38 + .24, 3.93, 1.58], [q * .38 + .04, 3.93, 1.58], INK, PAINT);      // the yellow and black of anything you can hit your head on
    if (b === at(s)) for (const x of phone ? [1.2] : [-2.3, -.4, 2]) { b.push(pose(x, road(x) + .5, .75, (r() - .5) * .5)); masked(b, r, { right: [.5, 1.5, .15], left: r() < .5 ? [-.5, 1.5, .1] : undefined, hold: r() < .6 ? HOLD.can : HOLD.hanky }); b.pop(); } b.pop(); } });
  // the big one, with its shops
  for (const b of both(BIG)) { const s = BIG, w = hw(s) + .1; b.push(across(s)); const road = span(b, w, 1.6, 6.4, 2.6, 2.4, '#dcd0bc'); for (const z of [1, -1]) for (let i = 0; i < 7; i++) { const x = (i - 3) * w * .27, y = road(x) + .95; if (i === 3) { b.box(x - 1.5, x + 1.5, y - .9, y + 3.3, -1.7, 1.7, MARBLE, STONE, 'lrkf'); b.quad([x - 1.9, y + 3.3, 1.8 * z], [x + 1.9, y + 3.3, 1.8 * z], [x, y + 5, 1.8 * z], [x, y + 5, 1.8 * z], MARBLE, STONE); b.blob(x, y + 1.2, 1.7 * z, .8, 1.5, .12, .8, 1, '#ffb860', NEON, 8, 14); glowAt(b, x, y + 1.2, 2.2, '#ffb050', 4, 1.6); continue; }
      b.box(x - w * .125, x + w * .125, y - 1.1, y + 1.7, -1.4, 1.4, '#e8d8bc', PLASTER, 'lrkf'); b.box(x - w * .085, x + w * .085, y - .6, y + 1, 1.4 * z - .04, 1.4 * z + .04, i % 2 ? '#ffbe62' : '#ff9a58', NEON, 'kf'); const k = i % 2 ? '#c9304a' : '#2c9a6a'; b.both([x - w * .12, y + .85, 2.15 * z], [x + w * .12, y + .85, 2.15 * z], [x + w * .12, y + 1.35, 1.42 * z], [x - w * .12, y + 1.35, 1.42 * z], k, CLOTH); if (z > 0) for (const q of [-1, 1]) b.quad([x - w * .14, y + 1.7, 1.6 * q], [x + w * .14, y + 1.7, 1.6 * q], [x + w * .14, y + 2.5, 0], [x - w * .14, y + 2.5, 0], '#a8583e', PAINT), b.quad([x + w * .14, y + 1.7, 1.6 * q], [x - w * .14, y + 1.7, 1.6 * q], [x - w * .14, y + 2.5, 0], [x + w * .14, y + 2.5, 0], '#a8583e', PAINT); }
    if (b === at(s) && !phone) for (const x of [-w * .7, -w * .4, w * .16, w * .55]) { b.push(pose(x, road(x) + .5, 2.15, (r() - .5) * .5)); masked(b, r, { right: [.5, 1.5, .15] }); b.pop(); } b.pop(); }
  for (const b of both(MASK)) { b.push(across(MASK)); host(b, hw(MASK), r); b.pop(); }

  // lanterns over the water, washing in the alley of the cats
  const bulbs = (b, a, c, k, n) => { rope(b, a, c, k); for (let i = 1; i < n; i++) { const p = sagAt(a, c, i / n, k), q = WARM[i % 3]; b.blob(p[0], p[1] - .34, p[2], .24, .32, .24, 1, 1, q, NEON, 5, 9); if (i % 2) lamps.push({ x: p[0], y: p[1] - .34, z: p[2], c: q, r: 1.6, k: .5 }); } };
  for (let s = 20, i = 0; s < 560; i++, s += phone ? 24 : 15) { if (bridged(s, 6) || isDrop(s, 2, 8) || s > 400 && s < 456) continue; const y = clear(s) + .7 + r() * .5, a = [X(s, -1, -.2), y, -s], c = [X(s + 1.5, 1, -.2), y + (r() - .5) * .6, -s - 1.5]; if (s > 188 && s < 250 && i % 2) { washing(at(s), r, a, c); continue; } bulbs(at(s), a, c, 1.1, 10); if (phone) { const n = lamps.length; bulbs(plainAt(s), a, c, 1.1, 6); lamps.length = n; } }
  // poles to tie up to, and what is tied to them
  for (let s = 18, i = 0; s < 560; s += (phone ? 9 : 5.5) + r() * 3, i++) for (const side of [-1, 1]) { if (bridged(s, 4) || isDrop(s, 4) || r() < .3) continue; const [c, k] = POLES[(i + (side > 0 ? 1 : 0)) % 3], b = at(s), y = R.surfY(s), z = -s; b.push(pose(X(s, side, -.75), y, z, 0, (r() - .5) * .08, (r() - .5) * .08)); const n = phone ? 6 : 10, h = 2.7 + r() * .7; for (let j = 0; j < n; j++) b.drum(0, 0, mix(-.6, h, j / n), mix(-.6, h, (j + 1) / n), .13, .13, null, PAINT, 8, false, q => (q + j) % 8 < 4 ? c : k); b.drum(0, 0, -3, -.6, .13, .13, '#3a4a40', PAINT, 6, false); b.blob(0, h + .12, 0, .2, .2, .2, 1, 1, GOLD, PAINT, 5, 8); b.pop(); }
  for (const [s, side] of [[30, 1], [58, -1], [110, 1], [160, -1], [208, 1], [272, 1], [290, -1], [312, 1], [330, -1], [396, 1], [472, 1], [522, -1], [550, 1]]) { if (isDrop(s, 6)) continue; const b = at(s); b.bob = true; b.push(pose(X(s, side, -.95), R.surfY(s) - .1, -s, yaw(s) + .04)); moored(b, r); b.pop(); b.bob = false; }
  for (let s = 26; s < 556; s += phone ? 34 : 17) for (const side of [-1, 1]) if (!bridged(s, 5) && !isDrop(s, 5) && r() < .6) { const b = at(s); b.push(pose(X(s, side, -.6), R.surfY(s) - .4, -s)); b.drum(0, 0, -1, .9, .32, .42, '#b86a4a', STONE, 12); leaves(b, r, 0, 1.3, 0, .42, r.pick(BLOOM), 3); b.pop(); }

  // the lagoon: a quay each side of the finish, everybody on it, and boats behind them
  for (let s = 574; s < 648; s += phone ? 5 : 3.2) for (const side of [-1, 1]) { const b = at(s), y = R.surfY(s); for (const d of phone ? [1.2] : [1.1, 2.4]) if (r() < .85) { b.push(pose(X(s + r(), side, d + r() * .5), y + 1.2, -s - r(), -side * PI / 2 + (r() - .5) * .7)); b.box(-.17, .17, -.45, .1, -.1, .1, INK, BODY, 'lrf'); masked(b, r, { right: [.5, 1.5, .15], left: r() < .5 ? [-.5, 1.5, .1] : undefined, hold: r() < .4 ? HOLD.can : r() < .6 ? HOLD.hanky : undefined }); b.pop(); } }
  for (let s = 572, i = 0; s < 650; s += 13, i++) for (const side of [-1, 1]) { const b = at(s), y = R.surfY(s), [c, k] = POLES[(i + side + 1) % 3]; b.push(pose(X(s, side, .5), y, -s)); for (let j = 0; j < 12; j++) b.drum(0, 0, .6 + j * .4, 1 + j * .4, .16, .16, null, PAINT, 8, false, q => (q + j) % 8 < 4 ? c : k); b.blob(0, 5.6, 0, .34, .42, .34, 1, 1, '#ffd08a', NEON, 6, 10); glowAt(b, 0, 5.6, 0, '#ffb860', 3, 1.2); b.pop(); if (i % 2) { b.push(pose(X(s + 5, side, 11), y - .1, -s - 5, yaw(s) + side * .4)); moored(b, r); b.pop(); } }
  for (const side of [-1, 1]) { const b = at(610), y = R.surfY(655) - .28, x0 = side * 7, x1 = side * 190, C = R.cx(610); for (const [a, e] of [[566, 648]]) { const w = R.halfW(600), p = [C + side * (w + 6.5), y, -a], q = [C + x1, y, -a], u = [C + x1, y, -e], v = [C + side * (w + 6.5), y, -e]; side > 0 ? b.quad(p, q, u, v, '#1a2f78', PAINT) : b.quad(q, p, v, u, '#1a2f78', PAINT); } }
  // past the finish the canal opens, and there is the basilica with all of its lamps lit
  const far = new Buf(R); far.lamps = lamps; far.lean = phone; { const y = R.surfY(655), x = R.cx(655) + R.dcx(650) * 45, z = -735, Y = y - .3; far.quad([x - 220, Y, -646], [x + 220, Y, -646], [x + 220, Y, -1050], [x - 220, Y, -1050], '#101a48', NEON);
    for (let i = 0; i < 60; i++) { const u = (r() - .5) * 2, zz = -652 - i * 1.3, w = .5 + r() * 2.4, c = sh(r.pick(WARM), .4); far.quad([x + u * 26 - w, Y + .05, zz + .12], [x + u * 26 + w, Y + .05, zz + .12], [x + u * 26 + w, Y + .05, zz - .12], [x + u * 26 - w, Y + .05, zz - .12], c, NEON); }
    far.push(pose(x, y, z)); far.box(-34, 34, -1, 1.2, -8, 12, '#7a6a80', STONE, 'lrtf'); far.box(-19, 19, 1.2, 15, -8, 3, '#d9c8b4', STONE, 'lrf'); for (let i = 0; i < 5; i++) { const q = (i - 2) * 7.4, w = i === 2 ? 3 : 2.4, h = i === 2 ? 9 : 7.4; far.blob(q, 1.2 + h * .45, 3.05, w, h * .62, .3, 1, 1, MARBLE, STONE, 10, 18); far.blob(q, 1.2 + h * .42, 3.3, w * .72, h * .5, .3, 1, 1, '#ffb050', NEON, 10, 18); glowAt(far, q, 5, 5, '#ffa040', 7, .8); far.blob(q, 15, 3, 3.5, 3.4, .5, 1, 1, MARBLE, STONE, 8, 18, null, 0); far.blob(q, 15.2, 3.4, 2.7, 2.6, .4, 1, 1, '#ffca5a', NEON, 8, 16, null, 0); far.drum(q + 3.7, 3, 15, 19.5, .55, .05, MARBLE, STONE, 6); }
    dome(far, 0, 23, -5, 7.4, '#a8c4c0'); dome(far, -13, 20, -5, 5, '#a8c4c0'); dome(far, 13, 20, -5, 5, '#a8c4c0'); far.push(pose(29, 0, -2, .1, 0, 0, 1.5)); belfry(far, 25, '#c9604a'); far.pop(); for (let i = 0; i < 26; i++) { const q = (i - 12.5) * 4.4; if (Math.abs(q) < 20) continue; const h = 6 + r() * 5; far.box(q - 2.1, q + 2.1, 0, h, -6, 2, r.pick(WALLS), PLASTER, 'lrf'); far.box(q - 2.2, q + 2.2, h, h + 1.1, -6, 2.3, '#8f4a3a', PAINT, 'lrtf'); for (let k = 0; k < 5; k++) far.box(q - 1.6 + (k % 3) * 1.3, q - 1 + (k % 3) * 1.3, 2 + (k / 3 | 0) * 2.6, 3.4 + (k / 3 | 0) * 2.6, 2, 2.05, r() < .7 ? '#ffbe62' : '#22304e', r() < .7 ? NEON : PAINT, 'f'); }
    far.pop(); far.blob(x - 62, y + 74, -860, 9, 9, 1, 1, 1, '#fff4d0', NEON, 12, 22); }
  const geos = m => [...m].map(([k, b]) => ({ k, g: b.geo() }));
  return { sets: geos(sets), afar: geos(afar), lamps, far: far.geo(), haze: hazeGeo(lamps) };
}
function moored(b, r) { const lean = b.lean; b.lean = true; const c = r.pick(FLAGS); const n = 8, P = i => { const f = i / n, k = Math.sin(PI * mix(.06, .94, f)); return [mix(3.4, -3.4, f), .55 * k ** .8, .3 + 7 * Math.abs(f - .5) ** 3]; }; for (let i = 0; i < n; i++) { const [z0, w0, y0] = P(i), [z1, w1, y1] = P(i + 1); for (const s of [-1, 1]) { const a = [s * w0, y0, z0], e = [s * w1, y1, z1], d = [s * w1 * .45, -.35, z1], g = [s * w0 * .45, -.35, z0]; s > 0 ? b.quad(g, d, e, a, INK, PAINT) : b.quad(d, g, a, e, INK, PAINT); } b.quad([-w0, y0, z0], [w0, y0, z0], [w1, y1, z1], [-w1, y1, z1], i > 1 && i < 6 ? c : INK, CLOTH); } for (const e of [-3.5, 3.5]) b.box(-.05, .05, .9, 1.9, e - .1, e + .1, '#dfe6ee', PAINT, 'lrtbkf'); b.lean = lean; }

// ── fireworks: all of them are one draw, and the clock does the rest ───────
function fireworks(R, phone) {
  const r = R.mulberry(77), N = phone ? 9 : 14, n = phone ? 60 : 110, p = [], d = [], c = [], C = new THREE.Color(), HUE = ['#ff5a7a', '#ffd24a', '#5fe0ff', '#a6ff6a', '#ff8aff', '#fff0c0'], x = R.cx(655) + R.dcx(650) * 30, y = R.surfY(655);
  for (let i = 0; i < N; i++) { const X = x + (r() - .5) * 90, Y = y + 34 + r() * 26, Z = -680 - r() * 50, big = 11 + r() * 10, hue = HUE[i % 6], two = HUE[(i + 2) % 6], ring = i % 4 === 3; for (let k = 0; k < n; k++) { const u = ring ? 0 : r() * 2 - 1, a = r() * 6.283, l = Math.sqrt(1 - u * u), q = ring ? 1 : .55 + .45 * Math.cbrt(r()); p.push(X, Y, Z); d.push(Math.cos(a) * l * big * q, u * big * q, Math.sin(a) * l * big * q * .4, i / N + r() * .004); C.set(k % 3 ? hue : two); c.push(C.r, C.g, C.b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aD', new THREE.Float32BufferAttribute(d, 4)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g;
}
const sparkMat = time => new THREE.ShaderMaterial({ uniforms: { uTime: time, uOn: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: `uniform float uTime, uOn; attribute vec4 aD; attribute vec3 color; varying vec4 vC; void main(){ float T = 5.2, f = fract(uTime / T + aD.w), t = f * T, up = .9, b = max(0., t - up); vec3 p = position;
  if (t < up) { p.y -= 34. * pow(1. - t / up, 2.); p += aD.xyz * .012; } else { float k = 1. - exp(-b * 2.6); p += aD.xyz * k; p.y -= 1.6 * b * b; }
  float a = t < up ? .5 : exp(-b * 1.1) * smoothstep(3.6, 2.2, b) * (b > 1.2 ? .55 + .45 * sin(uTime * 40. + aD.x * 9.) : 1.); vC = vec4(color * (t < up ? .8 : 1.6) + (b < .12 && t > up ? .9 : 0.), a * uOn); vec4 m = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * m; gl_PointSize = clamp((t < up ? 260. : 420. * (1. - b * .16)) / -m.z, 1.5, 9.) * (a > .004 ? 1. : 0.); }`,
  fragmentShader: 'varying vec4 vC; void main(){ float a = smoothstep(.5, .1, length(gl_PointCoord - .5)); gl_FragColor = vec4(vC.rgb * vC.a * a, 1.); }' });
