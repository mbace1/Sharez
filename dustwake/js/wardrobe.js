// wardrobe.js: what he wears, as data. There is one body and one way of moving; a look
// is a list of clothes and their colours. The clothes are parts of models/hero.glb, and
// which bones move each part is written here once, so a new look is a new line in LOOKS.
//
//   build(models, look)  one geometry: skinned, coloured, ready for one draw call
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/three/examples/jsm/utils/BufferGeometryUtils.js';
import { smooth } from './util.js';
import { BONES, IX, REST } from './motion.js';

// the bones that only clothes hang from: name, hangs from, and where (his left is +x, he faces +z)
export const LOOSE = [
  ['hat', 'head', 0, 1.755, -0.005],
  ['tailL1', 'hips', 0.12, 0.98, -0.12], ['tailL2', 'tailL1', 0.14, 0.70, -0.18], ['tailR1', 'hips', -0.12, 0.98, -0.12], ['tailR2', 'tailR1', -0.14, 0.70, -0.18],
  ['scarfA1', 'chest', 0.045, 1.53, -0.118], ['scarfA2', 'scarfA1', 0.045, 1.29, -0.125], ['scarfA3', 'scarfA2', 0.045, 1.03, -0.13], ['scarfB1', 'chest', -0.055, 1.53, -0.118], ['scarfB2', 'scarfB1', -0.055, 1.27, -0.125],
  ['bag', 'hips', 0.255, 1.03, -0.06],
];
export const ALL = [...BONES, ...LOOSE], AT = ALL.map((b) => new THREE.Vector3(b[2], b[3], b[4])), ID = Object.fromEntries(ALL.map((b, i) => [b[0], i]));
void REST; void IX;

const lin = (h) => new THREE.Color(h);
const BASE = ['leg_l', 'leg_r', 'seat', 'belt', 'boot_l', 'boot_r', 'sole_l', 'sole_r', 'shirt', 'glove_l', 'glove_r', 'sleeve_l', 'sleeve_r', 'jacket', 'head', 'hair'];
export const LOOKS = {
  // the desert drifter: the one you play
  drifter: { wear: [...BASE, 'skirt_l', 'skirt_r', 'cape', 'scarf', 'scarf_a', 'scarf_b', 'goggles', 'lenses', 'hat', 'hatband', 'satchel', 'bedroll', 'rollend', 'straps', 'canteen'], tint: {} },
  // proof that a look is only data: the same man out of the wind
  driller: { wear: [...BASE, 'scarf', 'goggles', 'lenses', 'hat', 'hatband', 'satchel', 'straps'], tint: { coat: '#7a3d1c', cloth_dark: '#3d4a5c', scarf: '#c9b48a', felt: '#8a6a42' } },
};
export const LOOK = 'drifter';

const mix2 = (a, b, k) => (k <= 0 ? [[a, 1]] : k >= 1 ? [[b, 1]] : [[a, 1 - k], [b, k]]);
const trunk = (y) => (y < 1.12 ? mix2('hips', 'spine', smooth(0.99, 1.12, y)) : mix2('spine', 'chest', smooth(1.14, 1.32, y)));
const two = (A, B, k) => { const m = {}; for (const [n, w] of A) m[n] = (m[n] || 0) + w * (1 - k); for (const [n, w] of B) m[n] = (m[n] || 0) + w * k; return Object.entries(m).filter((e) => e[1] > 0.01).sort((a, b) => b[1] - a[1]).slice(0, 4); };
// which bones move a point of each part, by where the point is at rest: [[bone, weight], ...]
const MOVES = {
  leg: (s) => (x, y) => (y > 0.70 ? mix2('leg' + s, 'hips', smooth(0.86, 1.0, y) * 0.75) : mix2('shin' + s, 'leg' + s, smooth(0.445, 0.565, y))),
  seat: () => (x, y) => { const k = smooth(0.96, 0.85, y) * 0.55; return [['hips', 1 - k], [x > 0 ? 'legL' : 'legR', k]]; },
  boot: (s) => (x, y, z) => (z > 0.09 && y < 0.14 ? mix2('foot' + s, 'toe' + s, smooth(0.09, 0.16, z)) : mix2('foot' + s, 'shin' + s, smooth(0.09, 0.17, y))),
  sleeve: (s) => (x, y) => (y > 1.30 ? two(mix2('arm' + s, 'cla' + s, smooth(1.42, 1.50, y) * 0.6), [['chest', 1]], smooth(1.44, 1.51, y) * 0.35) : mix2('fore' + s, 'arm' + s, smooth(1.11, 1.225, y))),
  glove: (s) => (x, y) => mix2('hand' + s, 'fore' + s, smooth(0.90, 0.95, y)),
  head: () => (x, y) => mix2('neck', 'head', smooth(1.53, 1.61, y)), face: () => () => [['head', 1]], hat: () => () => [['hat', 1]], neck: () => (x, y) => two([['chest', 1]], mix2('neck', 'head', smooth(1.53, 1.60, y) * 0.5), smooth(1.46, 1.55, y)),
  trunk: () => (x, y) => trunk(y), coat: () => (x, y) => (y > 1.34 && Math.abs(x) > 0.13 ? two(trunk(y), [[x > 0 ? 'claL' : 'claR', 1]], smooth(0.13, 0.22, Math.abs(x)) * 0.7) : trunk(y)), chest: () => () => [['chest', 1]], hips: () => () => [['hips', 1]],
  // the skirt of the coat: hung from the belt, the front of it goes with his legs and the back of it blows
  skirt: (s) => (x, y, z) => { const t = smooth(1.02, 0.84, y), back = smooth(0.06, -0.07, z), tail = mix2('tail' + s + '2', 'tail' + s + '1', smooth(0.62, 0.78, y)), leg = mix2('shin' + s, 'leg' + s, 0.45 + 0.55 * smooth(0.44, 0.60, y)); return two([['hips', 1]], two(leg, tail, back), t * (0.78 + 0.22 * back)); },
  cape: () => (x, y) => { const k = smooth(0.13, 0.27, Math.abs(x)) * smooth(1.50, 1.36, y), s = x > 0 ? 'L' : 'R'; return two(two([['chest', 1]], [['cla' + s, 1]], smooth(0.08, 0.2, Math.abs(x)) * 0.6), [['arm' + s, 1]], k * 0.72); },
  endA: () => (x, y) => (y > 1.16 ? mix2('scarfA2', 'scarfA1', smooth(1.22, 1.36, y)) : mix2('scarfA3', 'scarfA2', smooth(0.96, 1.10, y))), endB: () => (x, y) => mix2('scarfB2', 'scarfB1', smooth(1.20, 1.34, y)), bag: () => () => [['bag', 1]],
};
const PARTS = {
  leg_l: ['leg', 'L'], leg_r: ['leg', 'R'], seat: ['seat'], belt: ['hips'], boot_l: ['boot', 'L'], boot_r: ['boot', 'R'], sole_l: ['boot', 'L'], sole_r: ['boot', 'R'], jacket: ['coat'], shirt: ['trunk'], skirt_l: ['skirt', 'L'], skirt_r: ['skirt', 'R'], cape: ['cape'], scarf: ['neck'], scarf_a: ['endA'], scarf_b: ['endB'],
  sleeve_l: ['sleeve', 'L'], sleeve_r: ['sleeve', 'R'], glove_l: ['glove', 'L'], glove_r: ['glove', 'R'], head: ['head'], hair: ['head'], goggles: ['face'], lenses: ['face'], hat: ['hat'], hatband: ['hat'], satchel: ['bag'], bedroll: ['trunk'], rollend: ['trunk'], straps: ['trunk'], canteen: ['hips'],
};
export function build(models, look = LOOKS[LOOK]) {
  const gs = []; models.out.hero.updateMatrixWorld(true);
  for (const name of look.wear) {
    const [kind, side] = PARTS[name], src = models.get('hero', name), g = src.geometry.clone().applyMatrix4(src.matrixWorld), p = g.attributes.position, n = p.count, f = MOVES[kind](side), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), col = new Float32Array(n * 3), t = look.tint[src.material.name], c = t ? lin(t) : src.material.color, vc = g.attributes.color;
    for (let i = 0; i < n; i++) { const w = f(p.getX(i), p.getY(i), p.getZ(i)); let s = 0; for (const e of w) s += e[1]; w.forEach(([b, k], j) => { si[i * 4 + j] = ID[b]; sw[i * 4 + j] = k / s; }); col[i * 3] = c.r * (vc ? vc.getX(i) : 1); col[i * 3 + 1] = c.g * (vc ? vc.getY(i) : 1); col[i * 3 + 2] = c.b * (vc ? vc.getZ(i) : 1); }
    for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal') g.deleteAttribute(a);
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); if (!g.index) g.setIndex([...Array(n).keys()]); gs.push(g);
  }
  return mergeGeometries(gs);
}
