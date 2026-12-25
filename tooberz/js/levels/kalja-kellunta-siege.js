// KALJA KELLUNTA, the feud as it stands on the river: the sauna village on its rock, the birds on what is left of a jetty.
// Everything here goes round in the piece's own eight seconds (kalja-kellunta-places.js), so the stone you see is the stone you hit.
import * as THREE from '../../vendor/three.module.min.js';
import { KIND, PI, clamp, mix, wall, gable } from '../look-kit.js?v=24';
import { SIEGE, WALL, battle, lean, stoneAt, pailAt, logAt } from './kalja-kellunta-places.js?v=24';
import { elf, whisk, bucket, stoveFeet, stoveBody, stone, ladlePost, ladle, bird, flagArm, PLUME } from './kalja-kellunta-feud.js?v=24';
const { TRIM, CLAY, WOOD, LOG, BIRCH, CLOTH, PLANK, NEON, STONE, GLASS, PAINT, TIN } = KIND, P = SIEGE.every;
const wrap = (t, k = P) => (t % k + k) % k, st = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }, V3 = (...a) => new THREE.Vector3(...a);
const matrix = f => new THREE.Matrix4().compose(V3(f.x, f.y, f.z), new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), f.yaw), V3(f.k, f.k, f.k));
const pose = (o, k = 1) => ({ x: o.x, y: o.y, z: o.z, ry: o.yaw || 0, rx: o.pitch || 0, rz: o.roll || 0, s: k });

// ── the village ────────────────────────────────────────────────────────────
// granite with a meadow on it, as far out as the solid block and no further
function rock(b, rnd) {
  const x0 = -7.5, x1 = 7.5, z0 = -5, z1 = 4, G = ['#a59c98', '#958d8c', '#b3a8a0', '#8b8486']; b.box(x0 + .5, -6.8, z0, x1, -.4, z1 - .5, '#7d7678', STONE, 'u');
  for (let r = 0; r < 5; r++) { const y = -.95 - r * 1.35, o = .30 - r * .03; for (let i = 0; i < 8; i++) b.chunk(mix(x0 + .8, x1 - .5, (i + (r % 2) * .5) / 7.5), y + rnd() * .2, z1 - .55, 1.12 + rnd() * .22, .82, .56 + o * .2, G[(i * 3 + r) % 4], CLAY, .62, 9, 6); for (let i = 0; i < 5; i++) b.chunk(x0 + .55, y + rnd() * .2, mix(z0 + .6, z1 - .8, (i + (r % 2) * .4) / 4.6), .58, .82, 1.15 + rnd() * .2, G[(i + r * 3) % 4], CLAY, .62, 9, 6); }
  b.box(x0 + .2, -.45, z0, x1, -.02, z1 - .2, '#6f9a3a', CLOTH, 'u'); for (let i = 0; i < 22; i++) { const x = mix(x0 + .4, x1 - .3, i / 21); b.oval(x, -.10, z1 - .28, .55, .16 + rnd() * .08, .30, ['#66833a', '#5c7734', '#718f42'][i % 3], CLAY, 9, 6); } for (let i = 0; i < 13; i++) b.oval(x0 + .30, -.10, mix(z0, z1 - .4, i / 12), .30, .16 + rnd() * .08, .55, ['#66833a', '#5c7734', '#718f42'][i % 3], CLAY, 9, 6);
  for (let i = 0; i < 34; i++) { const x = mix(x0 + .6, x1 - .4, rnd()), z = mix(z0 + 2, z1 - .5, rnd()); b.oval(x, .05, z, .05, .05, .05, ['#ffffff', '#ffd23c', '#9a6fe0'][i % 3], CLAY, 5, 4); }
}
/** a log sauna: w wide, h high, its door in front */
function hut(b, rnd, w, h, d, o = {}) {
  const x = w / 2, z = d / 2, c = o.col || '#c98a4c', n = Math.round(h / .30); for (const [s, l, turn] of [[1, x, 0], [-1, x, 0], [1, z, 1], [-1, z, 1]]) for (let i = 0; i < n; i++) { const y = (i + (turn ? .5 : 0)) * .30 + .15, e = .26; if (y > h) continue; turn ? b.pole([s * x, y, -l - e], [s * x, y, l + e], .165, .165, c, LOG, 8, '#f0c88e') : b.pole([-l - e, y, s * z], [l + e, y, s * z], .165, .165, c, LOG, 8, '#f0c88e'); }
  b.box(-.42, .05, z + .02, .42, h * .80, z + .22, o.door || '#7a2f22', PLANK); b.tor(.26, h * .42, z + .25, .07, .02, '#3a3330', CLAY, 0, 5, 9); for (const s of [-1, 1]) if (x > 1) { b.box(s * (x * .68) - .28, h * .40, z + .12, s * (x * .68) + .28, h * .72, z + .20, '#fff3da', PAINT); b.quad([s * (x * .68) - .20, h * .44, z + .21], [s * (x * .68) + .20, h * .44, z + .21], [s * (x * .68) + .20, h * .68, z + .21], [s * (x * .68) - .20, h * .68, z + .21], [.4, 1, 0], GLASS, [0, 0, 1, 1]); }
  // turf on top, thick, with the summer still growing in it
  gable(b, w + .3, h, h * .42, d + .3, .30, '#7aa03c', c, LOG, '#8a5a30', CLOTH); const rise = h * .42, D = (d + .3) / 2; for (let i = 0; i < (o.few ? 10 : 18); i++) { const s = i % 2 ? 1 : -1, f = .1 + .85 * rnd(), a = (rnd() - .5) * (w + .4); b.oval(a, h + rise * (1 - f) + .16, s * f * (D + .2), .34, .13, .30, ['#86ad44', '#6f963a', '#9bbd55'][i % 3], CLAY, 8, 5); }
  const px = o.px ?? x * .5; b.box(px - .17, h + .1, -.32, px + .17, h + rise + .75, .02, '#8f8a88', STONE); b.box(px - .23, h + rise + .75, -.38, px + .23, h + rise + .87, .08, '#6f6a6a', TRIM); b.emit('steam', [px, h + rise + 1.0, -.15], { n: 6, up: 2.6, r0: .16, r1: .95, a: .6, wind: .8 });
}
const billet = (b, x, y, z, r, i) => b.pole([x, y, z - .42], [x, y, z + .42], r, r, i % 3 ? '#efe8da' : '#c98f52', i % 3 ? BIRCH : LOG, 8, ['#f3cf98', '#e9bd80', '#f7dcaa'][i % 3]);
const billetLow = (b, i) => b.pole([-.34, 0, 0], [.34, 0, 0], .12, .12, i % 2 ? '#efe8da' : '#c98f52', i % 2 ? BIRCH : LOG, 8, '#f3cf98');
/** a wall of firewood, split and stacked and very proud of itself */
function halkopino(b, rnd, x0, x1, h) { const r = .175, n = Math.floor((x1 - x0) / (r * 2)); let k = 0; for (let j = 0; j * r * 1.75 < h; j++) for (let i = 0; i < n - (j % 2); i++) billet(b, x0 + r + i * r * 2 + (j % 2) * r, r + j * r * 1.75, -.1 + (rnd() - .5) * .08, r * (.92 + rnd() * .1), k++); }
function campfire(b, rnd) {
  for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; b.chunk(Math.cos(a) * .72, .10, Math.sin(a) * .72, .22, .16, .20, i % 2 ? '#9c96a0' : '#b3abb0', CLAY, .7, 8, 5); } for (let i = 0; i < 5; i++) { const a = i * 1.256; b.pole([Math.cos(a) * .5, .06, Math.sin(a) * .5], [Math.cos(a + 3) * .1, .5, Math.sin(a + 3) * .1], .09, .08, '#8a4a1e', LOG, 7, '#f3cf98'); } b.emit('campfire', [0, .22, 0]);
  // and the coffee. There is always coffee
  for (const s of [-1, 1]) b.pole([s * .95, 0, 0], [s * .85, 1.75, 0], .05, .045, '#e9e2d4', BIRCH, 6); b.pole([-1.05, 1.68, 0], [1.05, 1.68, 0], .045, .045, '#8a5a30', WOOD, 6); b.pole([0, 1.66, 0], [0, 1.45, 0], .02, .02, '#2f2f33', CLAY, 4); b.gloss = .7; b.cyl(0, .92, 0, .27, 1.34, .19, 14, '#2f5f9c', CLAY); b.oval(0, 1.36, 0, .17, .07, .17, '#2f5f9c', CLAY, 10, 5); b.tube([[.22, 1.02, 0], [.38, 1.14, 0], [.44, 1.30, 0]], [.07, .05, .04], '#2f5f9c', CLAY, 7); b.tor(-.26, 1.14, 0, .13, .03, '#2f5f9c', CLAY, 0, 5, 12); b.gloss = 0; b.emit('steam', [.46, 1.36, 0], { n: 4, up: 1.3, r0: .06, r1: .40, a: .5, wind: .3, life: 2.4 });
}
/** a tray of buns by the fire. This is what the war is about, if you ask the gull */
const buns = b => { b.box(-.62, .62, -.34, .62, .70, .34, '#d9a060', PLANK); for (const x of [-.5, .5]) for (const z of [-.24, .24]) b.pole([x, 0, z], [x, .64, z], .04, .04, '#8a5a30', WOOD, 5); for (let i = 0; i < 7; i++) bun(b, -.42 + (i % 4) * .28 + (i > 3 ? .14 : 0), .78, i > 3 ? .14 : -.12); };
export const bun = (b, x, y, z, k = 1) => { b.gloss = .4; b.oval(x, y, z, .15 * k, .11 * k, .15 * k, '#d9883c', CLAY, 9, 6); b.oval(x, y + .06 * k, z, .075 * k, .06 * k, .075 * k, '#fff1d0', CLAY, 7, 5); b.gloss = 0; };

export function feud(K) {
  const { R, rnd, trails, bits } = K, B = battle(R), F = matrix(B.fort), N = matrix(B.nest), inFort = (...p) => V3(...p).applyMatrix4(F), inNest = (...p) => V3(...p).applyMatrix4(N), ONE = new THREE.Matrix4(), cue = 'siege', o = { x: 0, y: 0, z: 0 };
  const water = (s, u) => V3(R.cx(s) + u, R.surfY(s) + .1, -s), out = V3(0, 0, 1).transformDirection(F);
  // ── what a landing looks like ──
  const burst = (at, birth, q = {}) => { const base = { birth, cue: q.cue || cue, every: q.cue ? 0 : P }, floor = at.y - (q.drop ?? 2.2), c = q.plume || ['#ffffff'];
    for (let i = 0; i < (q.wood ?? 8); i++) { const a = i * 2.399, r = rnd(); bits.push({ ...base, kind: 'plank', at: [at.x + Math.cos(a) * .4, at.y + r * .4, at.z + Math.sin(a) * .4], go: [out.x * 3 + Math.cos(a) * 2.2, 3.4 + 3 * rnd(), out.z * 3 + Math.sin(a) * 2.2], life: 1.8 + r * .5, r: .22 + r * .10, col: ['#efe8da', '#f3cf98', '#c98f52'][i % 3], floor: floor - 3 }); }
    for (let i = 0; i < (q.buns ?? 3); i++) { const a = i * 2.1 + 1; bits.push({ ...base, kind: 'bun', at: at.toArray(), go: [out.x * 2 + Math.cos(a) * 2.4, 4.6 + 2.4 * rnd(), out.z * 2 + Math.sin(a) * 2.4], life: 1.9, r: .2, col: '#d9883c', floor }); }
    for (let i = 0; i < (q.feathers ?? 9); i++) { const a = i * 2.399; bits.push({ ...base, kind: 'feather', at: at.toArray(), go: [Math.cos(a) * 4, 3 + 3.4 * rnd(), Math.sin(a) * 4], life: 2.6 + rnd(), r: .17 + rnd() * .08, col: c[i % c.length], floor }); }
    for (let i = 0; i < 9; i++) { const a = i * 2.399; trails.push({ ...base, at: at.toArray(), go: [Math.cos(a) * 1.9 + out.x, .9 + Math.sin(a) * 1.1, out.z + Math.sin(a * 1.7)], r0: .5, r1: 1.7, a: 1, life: .6, col: [1.4, 1.36, 1.25] }); } };
  const splash = K.splash = (at, birth, q = {}) => { const base = { birth, cue: q.cue || cue, every: q.cue ? q.every || 0 : P }, k = q.k || 1; for (let i = 0; i < 2 * (q.n || 26); i++) { const a = i * 2.399, r = rnd(); bits.push({ ...base, kind: 'drop', at: [at.x + Math.cos(a) * .35 * k, at.y, at.z + Math.sin(a) * .35 * k], go: [Math.cos(a) * (.7 + 2.1 * r) * k, (3.6 + 4.4 * rnd()) * Math.sqrt(k), Math.sin(a) * (.7 + 2.1 * r) * k], life: 1.25 + r * .4, r: (.025 + .055 * rnd() * rnd()) * Math.sqrt(k), col: i % 3 ? '#fff6e4' : '#a9d8c8', floor: at.y - .3 }); }
    for (let i = 0; i < 8; i++) { const a = i * .785; trails.push({ ...base, at: [at.x + Math.cos(a) * .4, at.y + .2, at.z + Math.sin(a) * .4], go: [Math.cos(a) * .9 * k, (1.7 + rnd()) * k, Math.sin(a) * .9 * k], r0: .3 * k, r1: .85 * k, a: .5, life: .8, col: [1.1, 1.12, 1.14] }); } };

  // ── the village on its rock ──
  K.land(SIEGE.s, F, b => { rock(b, rnd);
    // three saunas, one on top of the other. It started as one
    b.move(3.2, 0, -2.0, -.42); hut(b, rnd, 3.7, 1.95, 2.9, { px: 1.35 }); b.move(-.15, 2.78, 0, .34, 0, .07); b.box(-1.85, -.12, -1.5, 1.85, .02, 1.5, '#8a5a30', PLANK); hut(b, rnd, 2.7, 1.55, 2.2, { col: '#b9743c', door: '#2f6f8c', px: -.8, few: 1 }); b.move(.18, 2.22, 0, -.6, 0, -.13); b.box(-1.35, -.12, -1.2, 1.35, .02, 1.2, '#8a5a30', PLANK); hut(b, rnd, 1.85, 1.20, 1.6, { col: '#d29a5a', door: '#c7412f', px: .5, few: 1 }); b.pop(); b.pop();
      for (const [x, z, y] of [[-2.0, 1.3, 2.7], [1.9, 1.3, 2.7]]) b.pole([x * 1.12, 0, z + .5], [x, y, z], .10, .085, '#c98a4c', LOG, 7, '#f0c88e'); for (let i = 0; i < 8; i++) b.pole([-2.25, .3 + i * .34, 1.62 - i * .04], [-1.70, .3 + i * .34, 1.62 - i * .04], .035, .035, '#e8c89a', WOOD, 5); for (const x of [-2.25, -1.70]) b.pole([x, 0, 1.68], [x, 3.0, 1.36], .045, .045, '#c98a4c', WOOD, 6);
      b.move(-.1, 2.05, 1.86); b.box(-.85, -.02, 0, .85, .50, .05, '#7a5230', PLANK); b.sign('loylya', -.80, .02, .80, .46, .06); b.pop(); b.pop();
    // the firewood. Its two posts are the ones that go
    halkopino(b, rnd, -7.1, -4.25, 1.75); halkopino(b, rnd, -2.85, -1.75, 1.35); halkopino(b, rnd, 1.45, 2.6, .9); halkopino(b, rnd, 5.0, 7.1, 1.35);
    // a tub, and it is hot
    b.move(-4.7, 0, -2.2); b.cyl(0, 0, 0, 1.35, 1.25, 1.5, 22, '#c98a4c', LOG, false); b.tor(0, .35, 0, 1.42, .05, '#5f5a58', CLAY, PI / 2, 5, 24); b.tor(0, .95, 0, 1.49, .05, '#5f5a58', CLAY, PI / 2, 5, 24); b.tor(0, 1.25, 0, 1.45, .10, '#e8b878', WOOD, PI / 2, 6, 24); b.gloss = 1; b.cyl(0, 1.08, 0, 1.4, 1.10, 1.4, 20, '#8fdcea', CLAY); b.gloss = 0; b.emit('steam', [0, 1.2, 0], { n: 9, up: 2.4, r0: .4, r1: 1.4, a: .5, wind: .8 }); b.pop();
    b.move(-5.0, 0, 2.75, .2); campfire(b, rnd); b.pop(); b.move(-6.6, 0, 1.65, .5); buns(b); b.pop();
    b.move(4.55, 0, 2.55, -.62, 0, 0, 1.10); ladlePost(b); b.pop(); b.move(6.35, 0, 2.7); bucket(b); b.pop(); b.move(5.75, 0, 3.2, .4); bucket(b); b.pop(); });
  K.keepOut(B.fort, [[0, 0], [-5, 3], [5, -3], [4, 3], [-4, -4], [8, 0], [0, 6]], 5);
  // their star, and the stone on its head
  const S = matrix(B.stove); K.land(SIEGE.s, S, stoveFeet); K.mover(SIEGE.s, S, stoveBody, t => { const c = wrap(t), h = Math.abs(Math.sin(c * 3.93)); return { y: 1.52 + (lean(c) > .3 ? 0 : .03 * h), rx: lean(c) }; }, { cue });
  K.mover(SIEGE.s, ONE, b => { b.move(0, 0, 0, 0, 0, 0, .93 / .92); stone(b); b.pop(); }, t => { const q = stoneAt(R, B, wrap(t), o); return q.k > .01 ? pose(q, q.k) : null; }, { cue });
  for (let i = 0; i < 20; i++) { const c = SIEGE.stone.t + .1 + i / 20 * (SIEGE.stone.fly - .15), q = stoneAt(R, B, c, o); trails.push({ cue, every: P, birth: c, at: [q.x + (rnd() - .5) * .8, q.y + .3, q.z + (rnd() - .5) * .8], go: [.3, 1.1, 0], r0: .45, r1: 1.05, a: .45, life: .9, col: [1.2, 1.14, 1.06] }); }      // steam off it, all the way over
  splash(water(SIEGE.stone.s, SIEGE.stone.u), SIEGE.stone.t + SIEGE.stone.fly, { k: 1.6, n: 44 });
  // the ladle: wound back, a bucket in it, and over
  const Lm = matrix(B.ladle), every = SIEGE.pail.every, q0 = t => wrap(wrap(t) - SIEGE.pail.t, every), swing = q => q > every - .16 ? mix(-1.15, 1.13, ((q - every + .16) / .16) ** 2) : 1.13 + .12 * Math.sin(q * 22) * Math.exp(-q * 6) - 2.28 * st(.55, 2.0, q);
  K.mover(SIEGE.s, Lm, ladle, t => ({ y: 1.0, rx: swing(q0(t)) }), { cue }); const A = new THREE.Matrix4(), rot = new THREE.Matrix4();
  K.mover(SIEGE.s, Lm, b => { b.move(0, -.42, 0, 0, 0, 0, 1.05); bucket(b); b.pop(); }, t => { const q = q0(t); return q < 2.2 ? null : { y: .28, s: st(2.2, 2.5, q) * .98 + .02 }; }, { cue, pre: t => A.makeTranslation(0, 1.0, 0).multiply(rot.makeRotationX(swing(q0(t)))).multiply(rot.makeTranslation(0, 1.055, 0)) });
  K.mover(SIEGE.s, ONE, b => { b.move(0, -.55, 0, 0, 0, 0, 1.18); bucket(b, 0); b.pop(); }, t => { const q = pailAt(R, B, wrap(t), o); return q.k ? pose(q) : null; }, { cue }); for (let r = 0; r < 2; r++) splash(water(SIEGE.pail.s, SIEGE.pail.u), SIEGE.pail.t + SIEGE.pail.fly + r * every, { n: 24 });
  // the elves. Every one of them is helping
  const E = (x, z, a, k, look, path, y = 0) => { const m = F.clone().multiply(new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), a), V3(k, k, k))); path ? K.mover(SIEGE.s, m, b => elf(b, rnd, look), path, { cue }) : K.land(SIEGE.s, m, b => elf(b, rnd, look)); };
  const up = [[[-.64, 1.0, .10], [-.56, 1.40, .18]], [[.70, .98, .14], [.62, 1.36, .22]]], carry = [[[-.60, .62, .22], [-.28, .50, .50]], [[.60, .62, .22], [.28, .50, .50]]];
  const hop = (hz, ph, h = .45) => t => { const f = wrap(t * hz + ph, 1), j = Math.sin(f * PI); return { y: h * j, rz: .08 * Math.sin(t * 4.2 + ph * 6), s: [1 - .06 * j, 1 + .10 * j, 1 - .06 * j] }; }, duck = (at, hz = 1.25) => t => { const c = wrap(t - at), k = c < 1.0 ? 0 : st(1.0, 1.15, c) * (1 - st(1.9, 2.1, c)), f = wrap(t, 1 / hz) * hz; return { y: (1 - k) * .10 * Math.sin(f * PI), s: [1 + .18 * k, 1 - .38 * k, 1 + .18 * k], rz: .05 * Math.sin(f * 2 * PI) * (1 - k) }; };
  E(-3.1, 2.7, .22, 1.35, { hat: '#8c9a5a', beard: '#f4eee0', grin: 1, bend: -.7, arms: [[[-.66, .60, .16], [-.40, .46, .42]], up[1]], held: b => whisk(b) }, hop(1.25, 0, .22));
  E(2.75, 2.75, -.14, 1.2, { hat: '#c98b3c', plait: '#d9803a', band: '#2f6fb0', bend: .7, stripe: '#c7412f', arms: carry }, duck(6)); E(-6.35, 3.0, .30, 1.15, { hat: '#6f8f9c', beard: '#c9763a', bend: .5, arms: up, stripe: '#3f7f5c' }, hop(1.25, .5));
  E(6.9, .9, -.2, 1.1, { hat: '#b5553a', plait: '#f2d27a', band: '#f7f0e2', bend: -.6, arms: up, stripe: '#e2a32c' }, hop(1.0, .3)); E(1.55, 3.3, .1, 1.05, { hat: '#b9b2a2', beard: '#8a6a4a', bend: .6, arms: [[[-.66, .60, .16], [-.40, .46, .42]], up[1]] }, duck(0, 1));
  for (const [a, h, q] of [[-.5, '#c98b3c', { beard: '#f4eee0' }], [.6, '#6f8f9c', { plait: '#8a5a34' }]]) E(-4.7 + Math.sin(a) * .75, -2.2 + Math.cos(a) * .75, a, 1.2, { hat: h, bend: a, arms: up, ...q }, null, .45);
  E(1.95, -.55, -.1, 1.05, { hat: '#c7412f', beard: '#fff6e6', bend: .8, arms: up, held: b => whisk(b), band: '#fff6e6' }, t => ({ rz: .07 * Math.sin(t * 5.5) }), 2.72);

  // ── the birds, on what the ice left of a jetty ──
  const tilt = .25, PV = [1.5, .62, -.15], HALF = 2.5, AIM = .33, dir = [Math.cos(AIM), -Math.sin(AIM)], end = (k, th) => [PV[0] + dir[0] * k * HALF * Math.cos(th), PV[1] + HALF * k * Math.sin(th) + .1, PV[2] + dir[1] * k * HALF * Math.cos(th)];      // k +1 is the end toward the village
  K.land(399.5, N, b => { for (const x of [-3.9, -1.3, 1.2, 2.9]) for (const z of [-1.4, 1.45]) { b.pole([x, -7.2, z], [x, .22, z], .20, .18, '#7a6248', LOG, 8, '#e2c08a'); b.foot(x, z, .2); } for (const z of [-1.4, 1.45]) b.beam([-4.1, -.28, z], [3.1, -.28, z], .22, '#6f5a42', PLANK); for (let i = 0; i < 15; i++) { const x = -4.2 + i * .494, e = (rnd() - .5) * .16; b.box(x, -.14, -1.70 + e, x + .455, 0, 1.70 + e, i % 4 === 1 ? '#b89c74' : '#c9b088', PLANK); }
    // the log the plank goes over, a stump to jump off, reeds for a nest
    b.pole([PV[0] - .75 * dir[1] * -1, .32, PV[2] - .75 * dir[0]], [PV[0] + .75 * dir[1] * -1, .32, PV[2] + .75 * dir[0]], .33, .33, '#efe8da', BIRCH, 12, '#f3cf98'); b.cyl(2.35, 0, 1.15, .52, .95, .46, 12, '#8a6a48', LOG); b.cyl(2.35, .95, 1.15, .46, .97, .44, 12, '#f3cf98', CLAY); for (let i = 0; i < 26; i++) { const a = i * 2.4; b.tor(-2.4, .14 + (i % 3) * .09, .55, .78 + (i % 4) * .04, .045, ['#c9b06a', '#b39a54', '#d9c27c'][i % 3], CLAY, PI / 2 + .12 * Math.sin(a), 4, 13); if (i > 1) break; } for (let i = 0; i < 3; i++) b.oval(-2.6 + i * .24, .20, .5 + (i % 2) * .2, .15, .20, .15, '#e9f0e2', CLAY, 9, 7);
    b.move(-3.75, 0, -.85, .62); bird(b, 'kurki'); b.pop(); });
  { const p = V3(-1, 0, 0).applyMatrix4(N); K.keepOut({ x: p.x, z: p.z }, [[0, 0]], 4); }
  // the referee: up goes the flag, one long whistle, and THEN the stone is allowed to go
  { const T = SIEGE.stone.t, k = 1.3, c = Math.cos(.62), s = Math.sin(.62), W = (x, y, z) => [-3.75 + k * (x * c + z * s), k * y, -.85 + k * (z * c - x * s)], sh = W(.33, 1.92, .22), up = t => { const c = wrap(t); return st(T - 1.5, T - 1.05, c) * (1 - st(T + .55, T + .95, c)); };
    K.mover(399.5, N, flagArm, t => { const u = up(t); return { x: sh[0], y: sh[1], z: sh[2], ry: .25, rz: mix(-2.35, -.16, u) + .13 * Math.sin(t * 13) * u, s: k }; }, { cue });
    const beak = inNest(...W(0, 3.72, 1.62)), f = V3(.55, .12, .82).transformDirection(N); for (const q of [T - 1.0, T - .72, T - .1]) for (let i = 0; i < 7; i++) trails.push({ cue, every: P, birth: q + i * .03, at: beak.toArray(), go: [f.x * (1.3 + .25 * i), f.y + .5 + .1 * i, f.z * (1.3 + .25 * i)], r0: .12, r1: .55, a: .9, life: .75, col: [1.5, 1.5, 1.5] }); }
  // the plank. Down goes the goose, up goes whoever is on the other end
  const beat = 2, th = t => { const c = wrap(t, beat); return c < .07 ? mix(tilt, -tilt, c / .07) : c < .34 ? -tilt : mix(-tilt, tilt, st(.34, .60, c)); }, yaw = Math.atan2(dir[0], dir[1]);
  K.mover(399.5, N, b => { b.box(-.30, .02, -HALF - .15, .30, .12, HALF + .15, '#e0a860', PLANK); for (const z of [-HALF, HALF]) b.box(-.34, .10, z - .22, .34, .16, z + .22, '#c7412f', CLAY); }, t => ({ x: PV[0], y: PV[1], z: PV[2], ry: yaw, rx: -th(t) }), { cue });
  const toward = Math.PI / 2 + .3; K.mover(399.5, N, b => bird(b, 'hanhi'), t => { const c = wrap(t, beat), ST = [2.35, .97, 1.15], L = end(1, -tilt); const g = c < .28 ? 0 : c < .75 ? st(.28, .75, c) : 1, a = c > 1.62 ? (c - 1.62) / .38 : 0, k = .72;
    if (a) return { x: mix(ST[0], L[0], a), y: mix(ST[1], L[1], a) + 4 * 1.15 * a * (1 - a), z: mix(ST[2], L[2], a), ry: mix(2.4, toward, a), rx: .15 * Math.sin(a * PI * 2), s: [k, k * (1 + .12 * Math.sin(a * PI)), k] };
    const sq = c < .28 ? Math.exp(-c * 12) * .45 : c > 1.35 ? .24 * st(1.35, 1.55, c) : 0; return { x: mix(L[0], ST[0], g), y: mix(end(1, th(t))[1], ST[1], g) + 1.6 * g * (1 - g) * 4 * .28, z: mix(L[2], ST[2], g), ry: mix(toward, 2.4, g), s: [k * (1 + sq * .6), k * (1 - sq), k * (1 + sq * .6)] }; }, { cue });
  for (let r = 0; r < 4; r++) { const p = inNest(...end(1, -tilt)); for (let i = 0; i < 5; i++) { const a = i * 1.256; trails.push({ cue, every: P, birth: r * beat, at: p.toArray(), go: [Math.cos(a) * 1.1, .4, Math.sin(a) * 1.1], r0: .15, r1: .5, a: .6, life: .5, col: [1.1, 1.0, .85] }); } }
  // four of them, one every two seconds: off, there, a bang, and home the long way round. They could always fly. It is a matter of principle
  [['uikku', .80, 0, [3.4, 3.4, -.7], 1.7, 2.6, [-1.35, .75, 1.2]], ['haahka', .80, 2, [-5.6, 1.5, .4], 1.65, 2.8, [-.15, 1.05, 1.5]], ['joutsen', .66, 4, [3.2, 5.6, -1.6], 1.8, 1.8, [-2.0, -.95, 1.3]], ['lokki', .95, 6, [-6.4, .95, 1.8], 1.8, 3.0, [-.65, -1.0, 1.4]]].forEach(([id, k, L, hit, fly, h, [qx, qz, qa]]) => {
    const [ax, ay, az] = end(-1, tilt), a = inNest(ax, ay + .55 * k, az), goal = inFort(...hit), home = inNest(qx, .55 * k, qz), H = Math.atan2(goal.x - a.x, goal.z - a.z), back = goal.clone().add(V3(0, 1.2, 0)), Hb = Math.atan2(home.x - goal.x, home.z - goal.z), LOAD = P - 1.35, thief = id === 'lokki', tag = fly + (thief ? .05 : .42), T = 2.7; burst(goal, L + fly, { plume: PLUME[id], wood: thief ? 0 : id === 'haahka' ? 12 : 8, buns: thief ? 5 : 2 });
    const at = (c, o) => { if (c < fly) { const f = c / fly; return Object.assign(o, { x: mix(a.x, goal.x, f), y: mix(a.y, goal.y, f) + 4 * h * f * (1 - f), z: mix(a.z, goal.z, f), ry: H, rx: -Math.atan2(goal.y - a.y + 4 * h * (1 - 2 * f), Math.hypot(goal.x - a.x, goal.z - a.z)), rz: thief ? 0 : 2 * PI * st(.05, .5, f) }); }
      if (c < tag) { const f = (c - fly) / (tag - fly); return Object.assign(o, { x: goal.x, y: goal.y + 1.2 * Math.sin(f * PI / 2), z: goal.z, ry: H + f * (Hb - H), rx: -.5, rz: f * 6.28 }); } if (c < tag + T) { const f = (c - tag) / T, g = f * f * (3 - 2 * f); return Object.assign(o, { x: mix(back.x, home.x, g) - 2.5 * Math.sin(g * PI) * Math.cos(Hb), y: mix(thief ? goal.y : back.y, home.y, g) + 4 * 2.2 * g * (1 - g), z: mix(back.z, home.z, g) + 2.5 * Math.sin(g * PI) * Math.sin(Hb), ry: Hb - .5 * Math.cos(g * PI), rx: .25 * Math.cos(g * PI) * -1, rz: .35 * Math.sin(g * PI) }); } return null; };
    const box = {}; K.mover(405, ONE, b => bird(b, id, 1), t => { const q = at(wrap(t - L), box); if (q) q.s = k; return q; }, { cue }); if (thief) K.mover(405, ONE, b => bun(b, 0, 0, 0, 1.7), t => { const c = wrap(t - L), q = c >= fly && at(c, box); if (!q) return null; const r = 1.65 * k, cp = Math.cos(q.rx); return { x: q.x + Math.sin(q.ry) * r * cp, y: q.y + .1 - Math.sin(q.rx) * r, z: q.z + Math.cos(q.ry) * r * cp, s: 1 }; }, { cue });
    K.mover(399.5, N, b => bird(b, id), t => { const c = wrap(t - L); if (c < tag + T) return null; const s0 = c < tag + T + .3 ? 1 - .25 * Math.exp(-(c - tag - T) * 14) : 1; if (c < LOAD) return { x: qx, z: qz, ry: qa, y: .03 * Math.abs(Math.sin(t * 3 + L)), s: [k * (2 - s0), k * s0, k * (2 - s0)] };
      const e = end(-1, th(t)), f = st(LOAD, LOAD + .38, c); return { x: mix(qx, e[0], f), y: mix(0, e[1], f) + 4 * .5 * f * (1 - f), z: mix(qz, e[2], f), ry: mix(qa, toward, f), s: k }; }, { cue }); });

  // ── and underneath, once you are over ──
  { // one of ours went over the edge with his bucket and is not going to say so
    const m = F.clone().multiply(new THREE.Matrix4().compose(V3(-7.95, -.05, 2.75), new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), -.5), V3(1.5, 1.5, 1.5)));
    K.mover(SIEGE.s, m, b => { b.move(0, -1.62, 0); elf(b, rnd, { hat: '#c7412f', beard: '#f4eee0', bend: -.9, stripe: '#c7412f', arms: [[[-.60, 1.08, .06], [-.42, 1.58, .02]], [[.60, 1.08, .06], [.42, 1.58, .02]]] }); b.pop(); }, t => ({ rz: .16 * Math.sin(t * 2.36), rx: .07 * Math.sin(t * 3.9) }), { cue });
    // his bucket, on its rope
    K.land(SIEGE.s, F, b => { b.pole([-6.3, .1, 3.2], [-6.3, .75, 4.9], .10, .08, '#c98a4c', LOG, 7, '#f0c88e'); b.pole([-6.3, 0, 2.6], [-6.3, .5, 3.9], .09, .09, '#8a5a30', LOG, 7); });
    K.mover(SIEGE.s, F, b => { b.pole([0, 0, 0], [0, -1.55, 0], .035, .035, '#f2e4c4', CLOTH, 5); b.move(0, -2.75, 0, 0, 0, 0, 1.2); bucket(b); b.pop(); }, t => ({ x: -6.3, y: .70, z: 4.8, rz: .20 * Math.sin(t * 1.57), rx: .10 * Math.sin(t * 2.36) }), { cue }); }
  // the low bank below the rock: first aid for one side, spoils for the other, and all of them looking back up at it
  K.ashore(424, 1, 1.7, 34, 4.5, b => { const l = t => ({ y: .10 * Math.abs(Math.sin(t * 3.1)) });
    b.pole([-2.4, .55, -.5], [.9, .55, -.5], .20, .19, '#efe8da', BIRCH, 9, '#f3cf98'); for (const x of [-2, .5]) b.pole([x, -.2, -.5], [x, .45, -.5], .17, .17, '#8a5a30', LOG, 7);
    b.move(-1.7, .28, .1, .25, 0, .10, 1.45); elf(b, rnd, { hat: '#fff6e6', band: '#c7412f', beard: '#c9763a', bend: .9, stripe: '#c7412f' }); b.pop(); b.move(-.1, 0, .35, -.1, 0, 0, 1.5); K.mover(424, b.m, b => elf(b, rnd, { hat: '#e2a32c', plait: '#8a5a34', bend: -.6, stripe: '#3f7f5c', arms: up, held: b => whisk(b, 1.2) }), l); b.pop();
    b.move(1.7, 0, .9, .1, 0, 0, 1.3); bucket(b); b.pop(); b.move(2.6, 0, .3, -.35, 0, 0, 1.0); bird(b, 'haahka', 0, { cock: .15 }); b.pop(); });
  K.ashore(408, -1, .8, 42, 2, b => { b.pole([0, -3.5, 0], [0, 1.7, 0], .34, .30, '#7a6248', LOG, 10, '#e2c08a'); b.pole([-.9, -3.5, -.7], [-.8, .9, -.6], .28, .25, '#7a6248', LOG, 9, '#e2c08a'); b.move(0, 1.7, 0, -.1, 0, 0, 1.25); bird(b, 'uikku', 0, { nod: .1 }); b.pop(); });
  // the gull, low across in front of you with somebody's bun, twice a round
  { const A0 = water(416, 9.5), A1 = water(409, -9.5), H = Math.atan2(A1.x - A0.x, A1.z - A0.z), at = t => { const c = wrap(t, P / 2) / 2.4; return c > 1 ? null : { x: mix(A0.x, A1.x, c), y: mix(A0.y, A1.y, c) + 3.4 + 1.4 * (2 * c - 1) ** 2, z: mix(A0.z, A1.z, c), ry: H, rx: .22 * (1 - 2 * c), rz: .22 * Math.sin(c * 6) }; };
    K.mover(412, ONE, b => { b.move(0, 0, 0, 0, 0, 0, 1.35); bird(b, 'lokki', 1); b.pop(); bun(b, 0, -.14, 2.05, 1.9); }, at, { cue }); for (let i = 0; i < 12; i++) { const c = .08 + i * .075, q = at(c * 2.4); bits.push({ cue, every: P / 2, birth: c * 2.4, kind: 'feather', at: [q.x, q.y - .1, q.z], go: [(rnd() - .5) * 1.6, .4, (rnd() - .5) * 1.6], life: 2.4, r: .17, col: PLUME.lokki[i % 2], floor: q.y - 3.3 }); } }
  // feathers and split wood, going down the river with everybody else
  for (let i = 0; i < 9; i++) { const s0 = 399 + i * 3.4, u = -3 + ((i * 2.7) % 7), f = i % 3 === 0; K.mover(s0, ONE, b => f ? billetLow(b, i) : b.oval(0, 0, 0, .13, .035, .42, ['#ffffff', '#8a745c', '#fbf3e4'][i % 3], CLOTH, 8, 5), t => { const q = wrap(t * 1.1 + i * 2.1, 16), s = s0 + q, x = R.cx(s) + u + .4 * Math.sin(q * .7 + i); return { x, y: R.surfY(s) + .10 + .05 * Math.sin(t * 2 + i), z: -s, ry: q * .4 + i, rz: f ? 0 : .15 * Math.sin(t * 2.2 + i), s: Math.min(1, q * 1.5, (16 - q) * 1.5) + .001 }; }, { cue }); }

  // ── the wall gives way ──
  { const hit = inFort(-3.55, 1.4, .3); burst(hit, 0, { cue: 'wall', wood: 22, buns: 4, feathers: 0, drop: 7 }); WALL.logs.forEach((l, i) => { splash(water(l.s, l.u), l.fly, { cue: 'wall', k: 1.7, n: 44 }); K.mover(l.s, ONE, b => { b.pole([0, -1.06, 0], [0, 1.06, 0], .38, .37, '#efe8da', BIRCH, 13, '#f3cf98'); for (const y of [-.7, .7]) b.tor(0, y, 0, .385, .035, '#c7412f', CLOTH, PI / 2, 5, 14); }, t => t > WALL.logs[i].fly + 17 ? null : pose(logAt(R, B, i, t, o)), { cue: 'wall' }); }); }
}
