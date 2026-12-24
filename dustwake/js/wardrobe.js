// wardrobe.js: what he wears, as data. There is one body and one way of moving; a look
// is a list of clothes and their colours. The clothes are parts of models/hero.glb, and
// which bones move each part is written here once, so a new look is a new line in LOOKS.
//
//   build(models, look)  one geometry: skinned, coloured, ready for one draw call
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/three/examples/jsm/utils/BufferGeometryUtils.js';
import { smooth } from './util.js';
import { BONES } from './motion.js';
import { dress } from './materials.js';

// the bones that only clothes hang from: name, hangs from, and where (his left is +x, he faces +z)
export const LOOSE = [
  ['hat', 'head', 0, 1.755, -0.005],
  ['tailL1', 'hips', 0.12, 0.98, -0.12], ['tailL2', 'tailL1', 0.14, 0.70, -0.18], ['tailR1', 'hips', -0.12, 0.98, -0.12], ['tailR2', 'tailR1', -0.14, 0.70, -0.18],
  ['scarfA1', 'chest', 0.045, 1.53, -0.118], ['scarfA2', 'scarfA1', 0.045, 1.29, -0.125], ['scarfA3', 'scarfA2', 0.045, 1.03, -0.13], ['scarfB1', 'chest', -0.055, 1.53, -0.118], ['scarfB2', 'scarfB1', -0.055, 1.27, -0.125],
  ['bag', 'hips', 0.255, 1.03, -0.06],
];
export const ALL = [...BONES, ...LOOSE], AT = ALL.map((b) => new THREE.Vector3(b[2], b[3], b[4])), ID = Object.fromEntries(ALL.map((b, i) => [b[0], i]));

const lin = (h) => new THREE.Color(h);
const BASE = ['leg_l', 'leg_r', 'seat', 'belt', 'boot_l', 'boot_r', 'sole_l', 'sole_r', 'shirt', 'glove_l', 'glove_r', 'sleeve_l', 'sleeve_r', 'jacket', 'head', 'hair'];
export const LOOKS = {
  // the desert drifter: the one you play
  drifter: { wear: [...BASE, 'skirt_l', 'skirt_r', 'cape', 'scarf', 'scarf_a', 'scarf_b', 'goggles', 'lenses', 'hat', 'hatband', 'satchel', 'bedroll', 'rollend', 'straps', 'canteen', 'beard', 'satchel2', 'cup', 'rope', 'collar', 'halfbelt', 'buttons', 'flap_l', 'flap_r', 'patch_l', 'patch_r'], tint: {} },
  // proof that a look is only data: the same man out of the wind
  driller: { wear: [...BASE, 'scarf', 'goggles', 'lenses', 'hat', 'hatband', 'satchel', 'straps', 'satchel2', 'beard', 'rope'], tint: { coat: '#7a3d1c', cloth_dark: '#3d4a5c', scarf: '#c9b48a', felt: '#8a6a42' } },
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
  sleeve_l: ['sleeve', 'L'], sleeve_r: ['sleeve', 'R'], glove_l: ['glove', 'L'], glove_r: ['glove', 'R'], head: ['head'], hair: ['head'], goggles: ['face'], lenses: ['face'], hat: ['hat'], hatband: ['hat'], satchel: ['bag'], satchel2: ['bag'], cup: ['bag'], rope: ['hips'], beard: ['face'], collar: ['chest'], halfbelt: ['trunk'], buttons: ['trunk'], flap_l: ['skirt', 'L'], flap_r: ['skirt', 'R'], patch_l: ['sleeve', 'L'], patch_r: ['sleeve', 'R'], bedroll: ['trunk'], rollend: ['trunk'], straps: ['trunk'], canteen: ['hips'],
};
// what each stuff is: [kind, how rough, metal]. kinds: 0 woven, 1 leather, 2 skin, 3 felt and hair, 4 hard
const STUFF = { leather: [1, 0.70, 0], boot: [1, 0.72, 0], glove: [1, 0.7, 0], patch: [1, 0.62, 0], skin: [2, 0.56, 0], hair: [3, 0.8, 0], beard: [3, 0.85, 0], felt: [3, 0.95, 0], brass: [4, 0.42, 0.5], lens: [4, 0.10, 0.75], tin: [4, 0.36, 0.8], horn: [4, 0.35, 0] };
const LOOSELY = { skirt_l: 0.016, skirt_r: 0.016, flap_l: 0.016, flap_r: 0.016, scarf_a: 0.034, scarf_b: 0.034 };          // how far the wind ripples it, metres at the hem

/** what he is made of: woven cloth, scuffed leather, felt, and the desert in all of it from the hem up */
export function surface(flut) {
  const mat = dress(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }), {
    kind: 'plain', foot: 0.08, dust: 0.22, key: 'hero', pars: 'attribute vec4 aStuff; varying vec4 vStuff; uniform vec2 uFlut;',
    vertex: { position: 'vStuff = aStuff; if (aStuff.w > 0.0) transformed += normalize(normal) * aStuff.w * uFlut.x * (sin(position.y * 15.0 + position.x * 11.0 + uFlut.y) + 0.5 * sin(position.y * 27.0 - position.x * 19.0 + uFlut.y * 1.7));' } });
  mat.userData.extra = { uFlut: flut }; const was = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh) => {
    was(sh); sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec4 vStuff; float hvH = 0.0;')
      .replace('#include <opaque_fragment>', 'diffuseColor.a = 1.0;\n#include <opaque_fragment>')   // he is drawn late from above, and must be no less solid for it
      .replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
      { vec3 an = abs(vON); vec2 u = an.x > max(an.y, an.z) ? vO.zy : (an.y > an.z ? vO.xz : vO.xy); float ty = vStuff.x;
        float a1 = texture2D(tDetail, u * 1.3 + 0.13).a, a2 = texture2D(tDetail, u * 4.7).a, a3 = texture2D(tDetail, u * 15.0 + 0.4).a, far = length(vViewPosition);
        float woven = 1.0 - step(0.5, ty), lea = step(0.5, ty) * (1.0 - step(1.5, ty)), soft = step(2.5, ty) * (1.0 - step(3.5, ty)), th = 1.0 - smoothstep(2.0, 6.0, far);
        float tw = sin((u.x + u.y) * 900.0) * th * woven;                                    // twill, only as near as it can be drawn
        diffuseColor.rgb *= 1.0 + (0.62 * (a1 - 0.5) + 0.50 * (a2 - 0.5)) * (woven + lea + soft) + (0.55 * (a3 - 0.5) + 0.07 * tw) * (woven + lea * 0.6 + soft * 1.2);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.9 + 0.03, lea * 0.7 * smoothstep(0.54, 0.70, a2 * 0.5 + a3 * 0.5));   // scuffed
        diffuseColor.rgb *= 1.0 - 0.45 * woven * (1.0 - smoothstep(0.0018, 0.0045, abs(vO.x))) * step(0.02, vO.z) * step(1.09, vO.y) * th;     // the seam down his back
        float low = smoothstep(0.98, 0.34, vO.y + 0.34 * (a1 - 0.5) + 0.22 * (a2 - 0.5)), top = smoothstep(0.35, 0.95, vON.y) * smoothstep(0.40, 0.62, a1 * 0.6 + a2 * 0.4);
        diffuseColor.rgb = mix(diffuseColor.rgb, uSandA * 0.62, (0.50 * low + 0.34 * top) * (woven + lea * 0.75 + soft * 0.6));
        float ndv = clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0.0, 1.0); diffuseColor.rgb *= 1.0 + 1.1 * (woven + soft) * pow(1.0 - ndv, 3.0);  // the nap catches the light at the edge of him
        hvH = 0.010 * a1 * woven + (0.0045 * a2 + 0.0016 * a3) * (woven + lea + soft) + 0.00022 * tw; }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = vStuff.y;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor = vStuff.z;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1), m = abs(det); vec3 g = sign(det) * (dFdx(hvH) * r1 + dFdy(hvH) * r2) * (1.0 - smoothstep(4.0, 16.0, length(vViewPosition))); normal = normalize(m * normal - g * min(1.0, m * 0.9 / (length(g) + 1e-12))); }`);
  }; return mat;
}
const SMALL = new Set(['rope', 'cup', 'buttons', 'halfbelt', 'flap_l', 'flap_r', 'patch_l', 'patch_r', 'satchel2', 'collar']);          // left off where every triangle counts
export function build(models, look = LOOKS[LOOK], light = false) {
  const gs = []; models.out.hero.updateMatrixWorld(true);
  for (const name of look.wear) { if (light && SMALL.has(name)) continue;
    const [kind, side] = PARTS[name], src = models.get('hero', name), g = src.geometry.clone().applyMatrix4(src.matrixWorld), p = g.attributes.position, n = p.count, f = MOVES[kind](side), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), col = new Float32Array(n * 3), stuff = new Float32Array(n * 4), S = STUFF[src.material.name] || [0, src.material.roughness, 0], L = LOOSELY[name] || 0, t = look.tint[src.material.name], c = t ? lin(t) : src.material.color, vc = g.attributes.color;
    for (let i = 0; i < n; i++) { const w = f(p.getX(i), p.getY(i), p.getZ(i)); let s = 0; for (const e of w) s += e[1]; stuff.set([S[0], S[1], S[2], L * (name[0] === 's' && name[1] === 'c' ? smooth(1.50, 0.95, p.getY(i)) : smooth(0.98, 0.45, p.getY(i)) * smooth(-0.10, 0.12, p.getZ(i)))], i * 4); w.forEach(([b, k], j) => { si[i * 4 + j] = ID[b]; sw[i * 4 + j] = k / s; }); col[i * 3] = c.r * (vc ? vc.getX(i) : 1); col[i * 3 + 1] = c.g * (vc ? vc.getY(i) : 1); col[i * 3 + 2] = c.b * (vc ? vc.getZ(i) : 1); }
    for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal') g.deleteAttribute(a);
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aStuff', new THREE.BufferAttribute(stuff, 4)); if (!g.index) g.setIndex([...Array(n).keys()]); gs.push(g);
  }
  return mergeGeometries(gs);
}
