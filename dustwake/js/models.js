// models.js — loads the Sculta-built models and gets them ready: every material is
// dressed (materials.js) by its name, and stone, which leaves Sculta as smooth big
// shapes, is roughened here with layered noise so no two metres of it are alike.

import * as THREE from 'three';
import { GLTFLoader } from '../vendor/three/examples/jsm/loaders/GLTFLoader.js';
import { dress } from './materials.js';
import { BOW, BOW_PARS, BOW_VERTEX, bowDepth, slice } from './flex.js';
import { fbm3, noise3, smooth, clamp } from './util.js';
import { makeThings } from './made/index.js';

// what grows, lives or lies about. What people made is drawn in js/made
const FILES = ['hero', 'tools', 'gloves', 'dredger', 'stone', 'growth', 'plants', 'props', 'dot'];
const woodY = [5, 0.55, 5], woodZ = [5, 5, 0.45], woodX = [0.45, 5, 5];
// material name -> how to dress it
export const LOOK = {
  ...Object.fromEntries(Object.entries({ heldmetal: 'toolbrass toolsteel toolcase toollead toolcopper', heldblue: 'toolblue', heldpaint: 'toolred', heldwood: 'toolwood', heldskin: 'toolglove toolleather toolstrap toolhide', heldcloth: 'toolcanvas', heldplain: 'toolrubber toolclay tooltooth toolpaper toolwax toolfuse toollabel toolstitch' }).flatMap(([kind, n]) => n.split(' ').map((m) => [m, { kind, foot: 0, dust: 0 }]))), ...Object.fromEntries(Object.entries({ heldcloth: 'dotcard dotblouse dotskirt', heldplain: 'dotskin dotlip dotstock dothair', heldskin: 'dotshoe dotphone', heldmetal: 'dotmetal', none: 'dotframe doteye dotiris dotpencil' }).flatMap(([kind, n]) => n.split(' ').map((m) => [m, kind === 'none' ? { foot: 0, dust: 0 } : { kind, foot: 0, dust: 0 }]))), toolink: { foot: 0, dust: 0 }, coilglow: { foot: 0, dust: 0 }, dialglow: { foot: 0, dust: 0 },
  denim: { kind: 'cloth', foot: 0 }, canvas: { kind: 'cloth', foot: 0 }, canvas2: { kind: 'cloth', foot: 0 }, shirt: { kind: 'cloth', foot: 0 }, bandana: { kind: 'cloth', foot: 0, dust: 0.1 }, wool: { kind: 'cloth', foot: 0 }, felt: { kind: 'cloth', foot: 0, dust: 0.45 }, glove: { kind: 'cloth', foot: 0 }, leather: { kind: 'cloth', foot: 0, dust: 0.2 }, boot: { kind: 'cloth', foot: 0.12, dust: 0.35 }, skin: { foot: 0, dust: 0 }, eyes: { foot: 0, dust: 0 }, hair: { foot: 0, dust: 0.1 },
  hide: { kind: 'hide' }, plate: { kind: 'chitin', foot: 0.3 }, beak: { kind: 'chitin', foot: 0 }, horn: { foot: 0, dust: 0.3 }, bone: { foot: 0.15, dust: 0.3 }, gullet: { foot: 0, dust: 0 },
  drum: { kind: 'metal', wear: 0.5, grain: [1, 1, 1], foot: 0.12 }, drumred: { kind: 'metal', wear: 0.35, foot: 0.12 }, tankwhite: { kind: 'metal', wear: 0.15, foot: 0.1 }, tankred: { kind: 'metal', wear: 0.1, foot: 0 }, canred: { kind: 'metal', wear: 0.2, foot: 0.08 },
  plank: { kind: 'wood', grain: woodZ, foot: 0.02 }, polewood: { kind: 'wood', grain: woodY, foot: 0, dust: 0 }, tape: { foot: 0, dust: 0 }, rubber: { foot: 0.1, dust: 0.5 }, cratewood: { kind: 'wood', grain: [1.2, 2.6, 1.2], foot: 0.1 }, radiobody: { foot: 0, dust: 0.3 }, radioface: { foot: 0, dust: 0 },
  cartiron: { kind: 'metal', wear: 0.8, foot: 0 }, iron: { kind: 'metal', wear: 0.35, foot: 0.1 }, brass: { foot: 0, dust: 0.2 }, tarwood: { kind: 'wood', grain: woodY, foot: 0.45 }, jukewood: { foot: 0, dust: 0.1 }, jukelit: { foot: 0, dust: 0 }, ballrust: { kind: 'metal', wear: 0.9, foot: 0 },
  clap: { kind: 'wood', grain: [4.2, 0.45, 4.2], foot: 0.55, dust: 0.4 }, tin: { kind: 'metal', wear: 0.75, grain: [0.7, 0.7, 0.35], foot: 0.2, dust: 0.45 }, deckwood: { kind: 'wood', grain: [4.2, 4.2, 0.45], foot: 0.1, dust: 0.5 }, signboard: { kind: 'wood', grain: woodX, foot: 0 }, signpaint: { foot: 0, dust: 0 }, neon: { foot: 0, dust: 0 }, redpaint: { foot: 0, dust: 0 },
  gateiron: { kind: 'metal', wear: 0.8, foot: 0.4 }, concrete: { kind: 'cloth', foot: 0.8 }, sillstone: { kind: 'cloth', foot: 0.16, dust: 0.5 }, staves: { kind: 'wood', grain: woodY, foot: 0 }, pumpred: { kind: 'metal', wear: 0.35, foot: 0.3 }, lampglass: { foot: 0, dust: 0 }, taillamp: { foot: 0, dust: 0 }, galv: { kind: 'metal', wear: 0.55, foot: 0.4 }, railiron: { kind: 'metal', wear: 0.8, foot: 0.05 },
  carpaint: { kind: 'metal', wear: 0.42, grain: [0.5, 0.5, 0.5], foot: 0.4, dust: 0.65 }, glass: { foot: 0, dust: 0.5 }, chrome: { kind: 'metal', wear: 0.3, foot: 0, dust: 0.3 },
  yucca: { kind: 'heldblade', foot: 0.12, dust: 0.1 }, cactus: { kind: 'heldcactus', foot: 0.35, dust: 0.05 }, oldbone: { kind: 'heldbone', foot: 0.30, dust: 0.35 }, bark: { kind: 'heldbark', foot: 0.3, dust: 0.25 }, spine: { foot: 0, dust: 0 }, sageleaf: { kind: 'heldblade', foot: 0, dust: 0.1 }, deadwood: { kind: 'wood', grain: woodY, foot: 0.35 }, sage: { kind: 'leaf', foot: 0.1 }, straw: { kind: 'leaf', foot: 0 }, glassgreen: { foot: 0, dust: 0 },
  rock: { kind: 'rock', foot: 0.75, dust: 0.8 },
  paint: { kind: 'metal', wear: 0.45, foot: 0.4, dust: 0.6 }, paint2: { kind: 'metal', wear: 0.45, foot: 0 }, chassis: { kind: 'metal', wear: 0.6, foot: 0.3 }, jerry: { kind: 'metal', wear: 0.3, foot: 0 },
  oilgreen: { kind: 'metal', wear: 0.5, foot: 0.5 }, rust: { kind: 'metal', wear: 0.9, foot: 0 }, panel: { kind: 'metal', wear: 0.3, foot: 0 }, red: { foot: 0, dust: 0 }, steel: { kind: 'metal', wear: 0.5, foot: 0.5 }, cable: { foot: 0, dust: 0 }, olive: { kind: 'metal', wear: 0.4, foot: 0.3 }, dial: { foot: 0, dust: 0 }, beacon: { foot: 0, dust: 0 }, letter: { kind: 'metal', wear: 0.6, grain: [0.4, 0.4, 0.4], foot: 0.5, dust: 0.5 },
  timber: { kind: 'wood', grain: woodZ, foot: 0.02 }, palletwood: { kind: 'wood', grain: woodZ, foot: 0.02 }, engineiron: { kind: 'metal', wear: 0.34, foot: 0 }, enginecover: { kind: 'metal', wear: 0.42, foot: 0 }, enamel: { kind: 'metal', wear: 0.22, grain: [0.6, 0.6, 0.6], foot: 0, dust: 0.4 }, enamel2: { kind: 'metal', wear: 0.18, grain: [0.6, 0.6, 0.6], foot: 0, dust: 0.4 }, girder: { kind: 'metal', wear: 0.8, foot: 0 }, doorpaint: { kind: 'wood', grain: woodZ, foot: 0 }, craneiron: { kind: 'metal', wear: 0.85, grain: [0.6, 0.6, 0.6], foot: 0.3 }, brass2: { foot: 0, dust: 0.1 }, coilglow: { foot: 0, dust: 0 }, dialglow: { foot: 0, dust: 0 },
  tnt: { foot: 0, dust: 0 }, fuse: { foot: 0, dust: 0 }, crate: { kind: 'wood', grain: woodX, foot: 0.1 }, stencil: { foot: 0, dust: 0 },
};

/** push a smooth shape about until it is stone. flat: 0..1 how much the top is left walkable */
function roughen(geo, seed, size, { flat = 1, amp = 1 } = {}) {
  const p = geo.attributes.position, n = geo.attributes.normal; geo.computeBoundingBox(); const top = geo.boundingBox.max.y;
  const map = new Map(), out = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), key = `${Math.round(x * 500)},${Math.round(y * 500)},${Math.round(z * 500)}`; let q = map.get(key);
    if (!q) {
      const s = 1 / size, nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i), up = smooth(0.55, 0.95, ny) * smooth(top - 0.5 * size, top - 0.05 * size, y) * flat;
      // broken along upright joints, and stepped where harder beds stick out
      const big = fbm3(x * 0.42 * s + seed, y * 0.20 * s, z * 0.42 * s, 2), joint = 1 - Math.abs(noise3(x * 0.95 * s + 9.1, y * 0.24 * s + seed, z * 0.95 * s)) * 1.7, fine = fbm3(x * 2.3 * s, y * 2.3 * s + seed, z * 2.3 * s, 3);
      const t = (((y * 0.78 * s + 0.30 * noise3(x * 0.3 * s, seed, z * 0.3 * s)) % 1) + 1) % 1, bed = smooth(0.0, 0.10, t) * (1 - smooth(0.62, 0.95, t));
      const side = 1 - Math.abs(ny), d = (big * 0.34 - 0.20 * Math.max(0, joint) ** 3 * side + fine * 0.10 + side * (bed - 0.6) * 0.15) * amp * size * (1 - up * 0.93);
      q = [x + nx * d, y + ny * d + up * fine * 0.05 * size, z + nz * d]; map.set(key, q);
    }
    out.set(q, i * 3);
  }
  geo.setAttribute('position', new THREE.BufferAttribute(out, 3));
  // smooth normals over welded points
  const idx = geo.index, N = new Map(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), k3 = (i) => `${Math.round(out[i * 3] * 500)},${Math.round(out[i * 3 + 1] * 500)},${Math.round(out[i * 3 + 2] * 500)}`, cnt = idx ? idx.count : p.count;
  for (let t = 0; t < cnt; t += 3) { const i = [0, 1, 2].map((o) => (idx ? idx.getX(t + o) : t + o)); a.fromArray(out, i[0] * 3); b.fromArray(out, i[1] * 3).sub(a); c.fromArray(out, i[2] * 3).sub(a); b.cross(c); for (const v of i) { const k = k3(v); let m = N.get(k); if (!m) N.set(k, m = new THREE.Vector3()); m.add(b); } }
  for (let i = 0; i < p.count; i++) { const m = N.get(k3(i)); a.copy(m).normalize(); n.setXYZ(i, a.x, a.y, a.z); }
  n.needsUpdate = true; geo.computeBoundingSphere(); geo.computeBoundingBox();
}
const STONE = { slab_a: [1, 1], slab_b: [2, 1.2], slab_c: [3, 0.8], mesa: [4, 2.2], boulder_a: [5, 0.8, { flat: 0.4 }], boulder_b: [6, 1.3, { flat: 0.3 }], round: [7, 0.5, { flat: 0, amp: 0.7 }], pillar: [8, 1.7, { flat: 0.3 }], arch: [9, 1.9, { flat: 0.4 }], butte: [10, 11, { flat: 0.6 }], fin: [11, 1.4, { flat: 0 }] };

/** every part of what he can hold */
export const RIFLE = ['rifle_body', 'rifle_bolt', 'rifle_lever', 'rifle_hammer', 'rifle_charm', ...Array.from({ length: 8 }, (_, i) => `rifle_shell${i}`)], HOOK = ['hook_body', 'hook_coil', 'hook_dial'];

export async function loadModels(onProgress = () => {}) {
  const loader = new GLTFLoader(), out = {}, mats = new Map(); let done = 0;
  await Promise.all(FILES.map(async (f) => { out[f] = (await loader.loadAsync(new URL(`../models/${f}.glb`, import.meta.url).href)).scene; onProgress(++done / FILES.length); }));
  // one material per name, whichever file it came in; tints from vertex colours are kept apart
  for (const f of FILES) out[f].traverse((o) => {
    if (!o.isMesh) return; const m = o.material, key = `${m.name}|${!!o.geometry.attributes.color}|${f === 'dredger'}|${m.color.getHexString()}`;
    if (!mats.has(key)) { const bends = m.name === 'plank' || m.name === 'timber'; if (bends) { m.userData.extra = BOW; m.userData.depth = bowDepth(); } dress(m, { ...(LOOK[m.name] || {}), key: m.name, ...(bends ? { pars: BOW_PARS, vertex: BOW_VERTEX } : {}) }); m.envMapIntensity = 1; if (m.emissive && (m.emissive.r + m.emissive.g + m.emissive.b) > 0) m.userData.glow = m.emissiveIntensity; mats.set(key, m); }
    if (f === 'plants' && /yucca|spine|sageleaf/.test(m.name)) mats.get(key).side = THREE.DoubleSide;
    o.material = mats.get(key); o.castShadow = true; o.receiveShadow = true;
  });
  Object.assign(out, await makeThings());
  for (const [f, n] of [['kit', 'plank'], ['yard', 'timber']]) { const m = out[f].getObjectByName(n); m.geometry = slice(m.geometry); }
  for (const [name, [seed, size, o]] of Object.entries(STONE)) { const m = out.stone.getObjectByName(name); roughen(m.geometry, seed * 7.31, size, o); }
  const get = (file, name) => { const o = out[file].getObjectByName(name); if (!o) throw new Error(`no model ${file}/${name}`); return o; };
  return {
    out, mats, get,
    /** a fresh copy of some parts, standing on the origin together */
    copy(file, ...names) { const g = new THREE.Group(); for (const n of names) { const m = get(file, n).clone(); m.position.set(0, 0, 0); g.add(m); } return names.length === 1 ? g.children[0] : g; },
    /** parts as they sit on the whole thing */
    whole(file, ...names) { const g = new THREE.Group(); for (const n of names) g.add(get(file, n).clone()); return g; },
    group(file, ...names) { const g = new THREE.Group(); for (const n of names) { const m = get(file, n).clone(); m.position.set(0, 0, 0); g.add(m); } return g; },
    material(name) { for (const [k, m] of mats) if (k.startsWith(name + '|')) return m; return null; },
    clampN: clamp,
  };
}
