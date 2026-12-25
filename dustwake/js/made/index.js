// made/index.js — builds every made thing at start-up and hands them over under the names
// the rest of the game asks for: made.town.wall, made.kit.drum and so on. A thing that used
// to be several parts is one mesh now; the names of the parts it swallowed still answer, with
// a mesh that is never drawn, so nobody has to know.

import * as THREE from 'three';
import { madeSkin } from './skin.js';
import { paintSigns } from './signs.js';
import { wall, house, signs, place } from './town.js';
import { kit, yard, pump, mast, letters } from './yard.js';
import { truck, sedan, half } from './cars.js';
import { home } from './home.js';
import { gags } from './gags.js';
import { big, dots } from './station.js';

const MADE = { kit, town: { ...wall, ...house, ...signs, ...place }, yard, pump, mast, letters, truck, sedan, home: { ...home, ...half, ...gags }, big, dots };
const GONE = {
  kit: ['tank_band', 'pole_tape', 'radio_face', 'juke_lit', 'cart_wheels'], town: ['town_word', 'town_strike', 'word_diner', 'word_store', 'word_garage', 'word_motel', 'gaspump_face', 'tower_iron', 'tower_brace', 'sleepers'], yard: ['engine_cover', 'fridge_trim', 'sill_iron'],
  truck: ['glass', 'under', 'tyres', 'hubs'], sedan: ['sedan_glass', 'sedan_chrome', 'sedan_tyres'], mast: ['braces'],
};
// what turns or swings is drawn about the point it turns on
const PIVOT = { town: { wheel: [31, 7.72, -11.3] }, pump: { beam: [0, 2.78, 0], crank: [-2.2, 1.25, 0], lever: [1.2, 1.2, 1.62] }, mast: { lever: [0.52, 0.95, 2.26] } };
const BENDS = new Set(['plank', 'timber']), LIGHT = new Set(['beacon', 'sedan_lamps', 'sedan_tail', 'dials']);

export async function makeThings() {
  const S = await paintSigns(), skin = madeSkin(S.tex), none = new THREE.MeshBasicMaterial({ visible: false }), dot = new THREE.BufferGeometry(); none.name = 'none'; dot.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); dot.setIndex([0, 1, 2]); dot.computeBoundingBox(); dot.computeBoundingSphere();
  const out = {}; for (const [file, parts] of Object.entries(MADE)) {
    const g = out[file] = new THREE.Group(); g.name = 'made_' + file; const add = (name, geo, mat) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = mat !== none && !LIGHT.has(name); m.receiveShadow = mat !== none; const p = PIVOT[file] && PIVOT[file][name]; if (p) m.position.set(...p); g.add(m); };
    for (const [name, f] of Object.entries(parts)) add(name, f(S.at), BENDS.has(name) ? skin.bow : skin.made); for (const name of GONE[file] || []) add(name, dot, none);
  }
  return out;
}
