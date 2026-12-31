// FLOODED TOWN, HOW IT LOOKS — a sunny high street with the river in it, a storm, and a mile of neon.
//
// The street is laid out house by house from a seeded generator, so it is the same every time. The fronts stand
// a hand's width in front of the wall the river really has. Everything solid in it is one material
// (flooded-town-house.js), cut into stretches; people, stalls and boards are in flooded-town-things.js.
import * as THREE from '../../vendor/three.module.min.js';
import { U, UNI } from '../gorge.js?v=57';
import { JUNCTION as J, SHED, CARS, roadAt } from './flooded-town.js?v=57';
import { Buf, townMat, house, plain, TILES, pose, clamp, mix, sh, PI, PLASTER, STONE, WOOD, PAINT, CLOTH, BODY, COBBLE, IRON, NEON, TILE, LEAF, SIGNS, STRIPES, BLOOM, leaves, parasol, chair, crate, car, skiff, tower, arrow, scooter, cypress, rope, flags, washing, sagAt } from './flooded-town-house.js?v=57';
import { BOARDS, DAYS, LONGS, TALLS, PICS, RAFTS, HOLD, unpack, signal, tram, wheel, person, glowAt, PINK, CYAN, LIME, AMBER, RED, VIOLET } from './flooded-town-things.js?v=57';

const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const PLACES = [
  { s: -60, floors: [2, 3], shop: .92, bunting: 1 },          // the high street, sun out
  { s: 84, floors: [2, 3], shop: .85, bunting: 1 },           // the fish market
  { s: 137, floors: [3, 4], shop: .3, lane: 1 },              // under the washing
  { s: 194, floors: [2, 4], shop: .4, bunting: 1 },           // the steps
  { s: 250, floors: [2, 3], shop: .9 },                       // the crossing
  { s: 300, floors: [3, 4], shop: .35 },                      // the storm
  { s: 402, floors: [2, 4], shop: .6, lamps: 1 },             // more steps, by lantern
  { s: 466, floors: [3, 4], shop: .95, neon: 1, lamps: 1 },   // the neon mile
];
const placeAt = s => { let i = 0; while (i < PLACES.length - 1 && s >= PLACES[i + 1].s) i++; return PLACES[i]; };
const lit = s => .8 * smooth(236, 330, s), DAYW = ['#f0a27e', '#f7d27a', '#ec8f8f', '#a9cf9a', '#8cc3d9', '#f4e3c0', '#e0785a', '#c9a6d4', '#f6b7a0', '#ffe3a0', '#7fc4b4'], NIGHTW = ['#c96a8a', '#7a6ac0', '#d98a6a', '#5a8ac0', '#b46ab4', '#e0b070', '#5aa0a0'];
const SHUTS = ['#1f6b58', '#22639a', '#2b8f92', '#8e3140', '#f1ece0', '#c98a1f', '#3f5f3a', '#334f7c'], CREAM = '#efe4cd';
const GLOWS = [PINK, CYAN, AMBER, LIME, VIOLET, RED];
const rng = (R, n) => { const f = R.mulberry(n); f.pick = a => a[f() * a.length | 0]; return f; };

export function build(view, add, R, kit) {
  const { phone } = kit; kit.signs(BOARDS); unpack(kit.AT); const mat = townMat(kit.time, kit.sheet), soft = townMat(kit.time, kit.sheet, 1); kit.town = mat; kit.townSoft = soft;
  const K = kit.keep('town' + phone, () => shape(R, phone, kit.AT)), len = phone ? 63 : 42;
  // the weather hides what is far down the street, so it is not drawn. A phone sees the houses near it in full and those beyond as plain fronts
  const reach = k => k * len > 290 ? (k * len > 430 ? 108 : 100) : k * len > 180 ? 125 : 165, FULL = 44;
  for (const { k, g } of K.sets) { const m = add(new THREE.Mesh(g, mat)); m.castShadow = m.receiveShadow = !phone; view.banks.push({ m, s: (k + .5) * len, near: -len / 2 - (phone ? 9 : 14), far: len / 2 + (phone ? FULL : reach(k)) }); }
  for (const { k, g } of K.afar) { const m = add(new THREE.Mesh(g, mat)); view.banks.push({ m, s: (k + .5) * len, near: len / 2 + FULL, far: len / 2 + reach(k) }); }
  const clear = townMat(kit.time, kit.sheet); clear.fog = false; const far = add(new THREE.Mesh(K.wheel, clear)); far.renderOrder = 9; view.banks.push({ m: far, s: 700, near: -200, far: 260 });      // after the sky, which is a ball only 160 m wide
  const haze = add(new THREE.Mesh(K.haze, hazeMat(phone))); haze.renderOrder = 6; haze.frustumCulled = false;
  const spray = add(new THREE.Mesh(K.spouts, spoutMat(kit.time))); spray.renderOrder = 2; view.banks.push({ m: spray, s: 330, near: -90, far: 120 });
  view.sideFalls = SPOUTS.map(([s, side, , w]) => ({ s, x: R.cx(s) + side * (R.halfW(s) - 1), w }));
  // the crossing's own red lamps: they take turns from the moment the tram sets off, and the water before the rails goes red with them
  const warn = add(new THREE.Mesh(K.warn[0][0], mat)), uWarn = { value: new THREE.Vector4(J - 7, 5, 0, 0) }, uBeam = { value: new THREE.Vector4() }; let blush = 0; warn.visible = false; const line = view.sim?.pieces?.list?.find(p => p.id === 'tram');
  const lights = K.lamps, N = phone ? 4 : 8, uL = { value: Array.from({ length: N }, () => new THREE.Vector4()) }, uC = { value: Array.from({ length: N }, () => new THREE.Vector3()) }, col = new THREE.Color(); let water = null, was = -1e9, hot = false;
  return {
    update(dt, t) {
      if (!water) { water = view.white?.mesh?.material; if (water) shine(water, uL, uC, N, uWarn, uBeam); }
      const on = !!line && line.tau > 0 && line.tau < 9.5, phase = Math.floor(t / .34) % 2; warn.visible = on; if (on) warn.geometry = K.warn[line.run % 2][phase];
      blush += ((on ? phase ? .45 : 1 : 0) - blush) * Math.min(1, dt * 16); uWarn.value.z = blush;
      if (on) { const a = line.bodies[0].at, dir = line.run % 2 ? -1 : 1; uBeam.value.set(a.x + dir * 3.4, a.z, dir, smooth(.3, 1.3, line.tau)); } else uBeam.value.w = 0;
      const z = view.camera ? -view.camera.position.z : 0, red = warn.visible && z > J - 60 && z < J - 9; if (Math.abs(z - was) < .5 && red === hot) return; was = z; hot = red;
      // the boards just ahead are the ones the water doubles
      const near = [], all = lights.filter(l => -l.z > z + 7 && -l.z < z + 75).sort((a, b) => (-a.z - z) / a.k - (-b.z - z) / b.k), wet = .03 + .13 * smooth(290, 330, z) + .84 * smooth(400, 465, z);
      for (const l of all) { if (near.length === N) break; if (!near.some(o => Math.hypot(o.x - l.x, o.z - l.z) < 4.5)) near.push(l); }
      for (let i = 0; i < N; i++) { const l = red && i > N - 4 ? K.red[N - 1 - i] : near[i]; if (!l) { uL.value[i].w = 0; continue; } const d = -l.z - z; uL.value[i].set(l.x, l.y, l.z, (l.red ?? wet) * l.k * smooth(7, 13, d) * smooth(75, 50, d)); col.set(l.c); uC.value[i].set(col.r, col.g, col.b); }
    },
    free() { for (const m of [mat, soft, clear, haze.material, spray.material]) m.dispose(); },
  };
}

// a neon board lies down in the water as a long shaking streak of its own colour
export function shine(mat, uL, uC, N, uWarn, uBeam) {
  const before = mat.onBeforeCompile, key = mat.customProgramCacheKey?.bind(mat); mat.customProgramCacheKey = () => (key ? key() : '') + 'neon' + N;
  mat.onBeforeCompile = (s, r) => { before.call(mat, s, r); const mark = '// ── foam'; if (!s.fragmentShader.includes(mark)) return; s.uniforms.uNeon = uL; s.uniforms.uNeonC = uC; s.uniforms.uWarn = uWarn; s.uniforms.uBeam = uBeam;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform vec4 uNeon[${N}], uWarn, uBeam; uniform vec3 uNeonC[${N}];`).replace(mark, `{ float band = smoothstep(uWarn.y, uWarn.y * .6, abs(vWp.z + uWarn.x)) * uWarn.z; water = mix(water, vec3(.95, .05, .04) * (.55 + .9 * clamp(rip.x + rip.y + .5, 0., 1.)), band * .62);
  vec2 q = vec2((vWp.x - uBeam.x) * uBeam.z, abs(vWp.z - uBeam.y)); water += vec3(1., .8, .36) * uBeam.w * (.16 + 1.1 * smoothstep(.02, .3, abs(rip.x + rip.y))) * smoothstep(-1., 1., q.x) * smoothstep(19., 3., q.x) * smoothstep(1.3 + q.x * .16, .2 + q.x * .05, q.y); }
  for (int i = 0; i < ${N}; i++) { vec3 f = uNeon[i].xyz - vWp; float L = length(f); vec3 rr = reflect(-toEye, normalize(N + vec3(rip.x * .5, 0., rip.y) * (chop * 1.4)));
  float k = pow(max(dot(normalize(rr * vec3(1., .33, 1.)), normalize(f * vec3(1., .26, 1.))), 0.), 130.); water += uNeonC[i] * uNeon[i].w * (k * 1.25 + .05 * exp(-L * .16)); }\n` + mark); };
  mat.needsUpdate = true;
}

/** what the river knows as a tram, a raft or a mark, as we draw it */
export const marks = () => false, scatter = () => false;
export function piece(id, i, body, kit) {
  if (id !== 'tram') return; const m = new THREE.Mesh(kit.keep('tram', () => { const b = new Buf(kit.R, 0); tram(b, rng(kit.R, 5), kit.AT); return b.geo(); }), kit.town); m.castShadow = m.receiveShadow = !kit.phone; return m;
}
export function raft(r, kit) {
  const draw = RAFTS[r.look]; if (!draw) return; const m = new THREE.Mesh(kit.keep('raft' + r.look + kit.phone, () => { const b = new Buf(kit.R, 0); b.lean = kit.phone; draw(b, rng(kit.R, 31 + r.hx * 10), kit.AT, r); return b.geo(); }), kit.townSoft); m.castShadow = m.receiveShadow = !kit.phone; return m;
}

// ── the street ─────────────────────────────────────────────────────────────
const SPOUTS = [[318, -1, 3.4, .7], [331, 1, 3.3, .7], [338.4, -1, 3.1, 1.7], [338.4, 1, 3.1, 1.7], [357, -1, 3.4, .7], [368, 1, 3.6, .9], [381, -1, 3.4, .7], [393, 1, 3.3, .7]];
function shape(R, phone, AT) {
  const CH = phone ? 63 : 42, r = rng(R, 4242), sets = new Map(), afar = new Map(), lamps = [], END = R.LENGTH + R.RUNOUT + 6;
  const at = s => { const k = Math.floor(s / CH); if (!sets.has(k)) { const b = new Buf(R); b.lean = phone; b.lamps = lamps; sets.set(k, b); } return sets.get(k); };
  const plainAt = s => { const k = Math.floor(s / CH); if (!afar.has(k)) { const b = new Buf(R); b.lean = true; afar.set(k, b); } return afar.get(k); }, both = s => phone ? [at(s), plainAt(s)] : [at(s)], nobody = new Buf(R); nobody.lean = phone;
  const X = (s, side, d) => R.cx(s) + side * (R.halfW(s) + d), yaw = s => -Math.atan(R.dcx(s)), wide = s => Math.hypot(1, R.dcx(s)), hw = s => R.halfW(s) / wide(s), clear = s => R.surfY(s - 11) + 6.6;
  const front = (s0, s1, side, d) => { const a = new THREE.Vector3(X(s0, side, d), 0, -s0), c = new THREE.Vector3(X(s1, side, d), 0, -s1), u = c.clone().sub(a), W = u.length(); u.normalize(); if (side > 0) u.negate(); const n = new THREE.Vector3().crossVectors(u, new THREE.Vector3(0, 1, 0)), m = a.add(c).multiplyScalar(.5);
    return { W, M: y => new THREE.Matrix4().makeBasis(u, new THREE.Vector3(0, 1, 0), n).setPosition(m.x, y, m.z) }; };
  const across = (s, y = 0) => pose(R.cx(s), R.surfY(s) + y, -s, yaw(s)), isDrop = (s, a = 6, c = a) => R.DROPS.some(([d]) => s > d - a && s < d + c);

  // arrow boards on the outside of the bends: known first, so that no awning is hung behind one
  const arrows = []; for (let s = 36; s < 560; s += 13) { const turn = R.dcx(s + 12) - R.dcx(s - 8); if (Math.abs(turn) < .17 || isDrop(s, 6) || Math.abs(s - J) < 14 || Math.abs(s - 338) < 8) continue; arrows.push({ s, side: turn > 0 ? -1 : 1, way: turn > 0 ? 1 : -1 }); }
  // the name over a shop: the list walks down the street, the other bank half a list on; where that is too close to its twin, the one heard longest ago
  const said = []; const nameAt = (s, side) => { const n = DAYS.length, near = k => said.reduce((m, q) => q.k === k ? Math.min(m, Math.abs(q.s - s)) : m, 1e9); let best = side ? (Math.floor((s + 60) / 6.6) + (side > 0 ? n >> 1 : 0)) % n : 0, far = near(best); if (!side || far < 62) for (let i = 0; i < DAYS.length; i++) { const k = (i * 7 + said.length) % DAYS.length, d = near(k); if (d > far) { far = d; best = k; } } said.push({ k: best, s }); return DAYS[best]; };

  // the houses, a front at a time
  const cuts = [...R.DROPS.flatMap(([d]) => [d - 2.2, d + 2.4]), J - 7, J + 7].sort((a, b) => a - b), kinds = ['cone', 'fish', 'cup', 'lemon', 'duck']; let hs = 0, sg = 0, nn = 0, bl = 0;
  for (const side of [-1, 1]) { let last = '', s = -34; while (s < END) {
    if (s > J - 7.5 && s < J + 6) { s = J + 7; continue; }
    const P = placeAt(s); let W = (P.neon ? 5.4 : 5.2) + r() * 3.4; const cut = cuts.find(c => c > s + .5 && c < s + W + 2.6); if (cut) W = cut - s;
    const e = s + W, b = at(s), L = lit(s), y = Math.min(R.surfY(e), R.surfY((s + e) / 2)) + .05; let wall; do wall = r.pick(P.neon ? NIGHTW : DAYW); while (wall === last); last = wall;
    const f = front(s, e, side, -.3), shop = W > 4.4 && r() < P.shop, shut = r.pick(SHUTS), flat = r() < (P.neon ? .5 : .26);
    const o = { floors: P.floors[0] + (r() * (P.floors[1] - P.floors[0] + 1) | 0), fh: 2.75 + r() * .3, bay: phone ? 2.7 : 2.1 + r() * .5, D: 8, wall, shut, trim: r() < .75 ? CREAM : sh(wall, 1.15), frame: r() < .7 ? '#fff6e6' : shut, shop, word: shop ? (P.neon ? LONGS[nn++ % LONGS.length] : nameAt((s + e) / 2, side)) : 0, night: P.neon ? 1 : L * .5, lit: L, hood: r() < .4, course: r() < .4, quoins: !phone && r() < .3, flat, rise: 1.5 + r() * .8, vine: !P.neon && r() < .3, pipe: r() < .5, lane: P.lane,
      sign: !P.neon && !P.lamps && shop && f.W > 5.4 && sg++ % 2 === 0 ? kinds[(sg >> 1) % 5] : null, folk: (P.neon ? .5 : .62) * (phone ? .42 : 1), storm: s > 296 && s < 440, tile: TILES[hs * 7 % 4], stripe: STRIPES[(hs++ * 5 + (side > 0 ? 2 : 0)) % 6] };
    // what stands in front of it: a board, a flight of steps, the crossing's lamps
    const sign = arrows.some(q => q.side === side && q.s > s - 1.7 && q.s < e + 1.7); o.mute = sign; o.still = e > J - 20 && e < J - 6; o.bare = sign || o.still || R.DROPS.some(([d]) => e > d - 3.6 && s < d + 2.3);
    if (P.neon || (P.lamps && r() < .5)) { const q = bl++; o.blade = q % 5 % 2 ? PICS[(q * 3 + 1 + (q >> 3)) % 8] : TALLS[(q * 3) % 8]; o.bladeAt = -side; }      // on the corner you reach first, so each stands clear of the last
    b.push(f.M(y)); house(b, r, f.W, o, AT); if (phone) { const q = plainAt(s); q.push(f.M(y)); plain(q, f.W, o, AT); q.pop(); }
    if (P.neon) for (const q of both(s)) { const b = q; if (phone) b.push(f.M(y)); const c = GLOWS[(nn + (side > 0 ? 2 : 0)) % 6], c2 = GLOWS[(nn + 3) % 6], H = (shop ? 3 : 2.75) + o.fh * o.floors; for (const x of [-f.W / 2 + .1, f.W / 2 - .1]) b.box(x - .05, x + .05, 3.3, H - .2, .12, .2, c, NEON, 'lrf'); b.box(-f.W / 2 + .1, f.W / 2 - .1, H - .35, H - .24, .3, .4, c, NEON, 'btf'); b.box(-f.W / 2 + .3, f.W / 2 - .3, 2.98, 3.06, .3, .38, c2, NEON, 'btf'); if (phone) b.pop(); else glowAt(b, 0, 3, .5, c2, 2.4, .7); }
    b.pop(); s = e;
  } }
  // the town behind, climbing the hill
  if (!phone) for (const side of [-1, 1]) for (let s = -20 + r() * 5; s < END; s += 9.5 + r() * 3) { if (Math.abs(s - J) < 20) continue; const f = front(s, s + 7.5, side, 13 + r() * 2), b = at(s); b.lean = true; b.push(f.M(R.surfY(s + 4) + 5.4)); house(b, r, f.W, { simple: 1, floors: 1 + (r() * 2 | 0), fh: 2.8, bay: 2.6, D: 6, wall: r.pick(DAYW), shut: r.pick(SHUTS), trim: CREAM, frame: '#fff6e6', rise: 1.8, lit: lit(s) }, AT); if (r() < .5) { b.push(pose(f.W / 2 + 1.2, 0, 1)); cypress(b, r); b.pop(); } b.pop(); b.lean = phone; }
  // a tower at the end of every straight, so each bend has a name
  for (const [s, side, d, h, c, cap] of [[131, 1, 9, 27, '#fbe7bd', '#1f9a93'], [178, -1, 9, 24, '#f0b79a', '#c25a38'], [256, 1, 9, 30, '#fff0d2', '#2a7fae'], [330, -1, 9, 27, '#c9c4d4', '#4a6a8a'], [394, 1, 9, 26, '#d9c4b0', '#1f9a93'], [468, -1, 9, 26, '#8a7ac0', '#ff4fb0'], [552, 1, 9, 30, '#7a8ad0', '#35b0d0']]) for (const b of both(s)) { b.push(pose(X(s, side, d), R.surfY(s) + 3, -s, .2 * side)); tower(b, r, h, c, cap); if (s > 460) { for (const y of [.55, .8]) b.box(-2.6, 2.6, h * y, h * y + .16, -2.6, 2.6, GLOWS[(s >> 2) % 6], NEON); } b.pop(); }

  // over the street
  const bulbs = (b, a, c, k, n) => { rope(b, a, c, k); for (let i = 1; i < n; i++) { const p = sagAt(a, c, i / n, k), q = GLOWS[i % 6]; b.blob(p[0], p[1] - .3, p[2], .24, .3, .24, 1, 1, q, NEON, 5, 9); if (i % 2) lamps.push({ x: p[0], y: p[1] - .3, z: p[2], c: q, r: 1.5, k: .5 }); } };
  for (let s = 14, i = 0; s < 640; i++) { const P = placeAt(s); if (!isDrop(s, 2, 8) && Math.abs(s - J) > 13 && !(s > 101 && s < 112) && !(s > 322 && s < 350) && Math.abs(s - 476) > 5) { const b = at(s), y = clear(s) + (P.lane ? 1.5 : .8) + r() * .5, a = [X(s, -1, -.2), y, -s], c = [X(s + 1.5, 1, -.2), y + (r() - .5) * .6, -s - 1.5];
      if (P.lamps) { bulbs(b, a, c, 1.1, 11); if (phone) { const n = lamps.length; bulbs(plainAt(s), a, c, 1.1, 7); lamps.length = n; } } else if (P.lane) washing(b, r, a, c); else if (P.bunting) flags(b, r, a, c, .9); else if (s > 300 && i % 2) { rope(b, a, c, .8); const p = sagAt(a, c, .5, .8); b.push(pose(p[0], p[1] - 1.5, p[2], .3, 0, .4)); HOLD.brolly(b, [r.pick(['#e2453f', '#ffd23f', '#f0719a']), '#fff1dc']); b.pop(); } }
    s += P.lane ? (phone ? 15 : 10) : P.lamps ? (phone ? 24 : 14) : phone ? 24 : 16; }
  // street lamps on the walls, burning from the storm on
  for (let s = 296, i = 0; s < 640; s += phone ? 30 : 17, i++) { if (isDrop(s, 3)) continue; const side = i % 2 ? 1 : -1, b = at(s), f = front(s - .5, s + .5, side, -.34); b.push(f.M(R.surfY(s))); b.rod([0, 3.4, 0], [0, 4.1, 1.1], .06, IRONC); b.drum(0, 1.15, 3.95, 4.15, .3, .08, IRONC, IRON, 8); b.blob(0, 3.8, 1.15, .24, .28, .24, 1, 1, '#ffd890', NEON, 6, 9); glowAt(b, 0, 3.8, 1.15, '#ffb860', 2.3, .8); b.pop(); }

  // LOW STREET: the biggest cone in town, and the can that pays for it
  for (const b of both(46)) { const s = 46; b.push(pose(X(s, 1, -1.1), R.surfY(s) + 7.2, -s, yaw(s) - .3, 0, .12, 2.5)); SIGNS.cone(b); b.pop(); b.push(pose(X(26, -1, .7), R.surfY(26) + 8.4, -26, yaw(26) + .5, 0, .06)); b.drum(0, 0, 0, .35, 1.55, 1.75, '#c7d0d4', PAINT, 22); b.drum(0, 0, .35, 5, 1.78, 1.78, '#2fae48', PAINT, 22, false); b.drum(0, 0, 1.6, 3.5, 1.82, 1.82, '#ffe14d', PAINT, 22, false); b.drum(0, 0, 5, 5.35, 1.78, 1.5, '#c7d0d4', PAINT, 22); b.sign(AT, 'fizzy', -1.62, 1.85, 1.62, 3.25, 1.83, .1); b.pop(); }
  // FISH MARKET: today's catch, over the street on two ropes
  for (const b of both(107)) { const s = 107, y = clear(s) - R.surfY(s) + 1.1; b.push(across(s, y)); const w = hw(s); for (const e of [-1, 1]) for (const k of [-.7, .5]) b.rod([e * (w + .2), 2.6, 0], [e * 2.4 + k, 1.1, 0], .05, '#f0e6d0', PAINT); b.push(pose(0, 0, 0, 0, 0, -.08, 3.3)); SIGNS.fish(b); b.pop(); b.pop(); }
  // STORM DRAIN: the old stone bridge with the drains let into it
  for (const b of both(338)) { const s = 338, w = hw(s) + .2, y0 = 2.7, H = 6.3, top = 8.1, n = 16, T = 2.1; b.push(across(s)); const p = i => { const a = PI * (1 - i / n); return [Math.cos(a) * (w - 1.1), y0 + Math.sin(a) * (H - y0)]; };
    for (const e of [-1, 1]) b.box(e < 0 ? -w - 1.5 : w - 1.1, e < 0 ? -w + 1.1 : w + 1.5, -4, y0, -T, T, '#a8a294', STONE, 'lrkf');
    for (let i = 0; i < n; i++) { const [x0, a] = p(i), [x1, c] = p(i + 1), g = sh('#b8b2a4', .84 + .3 * ((i * 5) % 4) / 4); b.quad([x0, a, T], [x1, c, T], [x1, top, T], [x0, top, T], '#a8a294', STONE); b.quad([x1, c, -T], [x0, a, -T], [x0, top, -T], [x1, top, -T], '#a8a294', STONE); b.quad([x1, c, T], [x0, a, T], [x0, a, -T], [x1, c, -T], '#6f6c68', STONE);
      const k = 1.13, u = [x0 * k, y0 + (a - y0) * k], v = [x1 * k, y0 + (c - y0) * k]; b.quad([x0, a, T + .12], [x1, c, T + .12], [v[0], v[1], T + .12], [u[0], u[1], T + .12], g, STONE); b.quad([x1, c, T + .12], [x0, a, T + .12], [x0, a, T], [x1, c, T], g, STONE); }
    b.box(-w - 1.5, w + 1.5, top, top + .25, -T - .2, T + .2, '#d0c8b4', STONE, 'lrbtkf'); for (const z of [-T, T]) b.box(-w - 1.5, w + 1.5, top + .25, top + 1, z - .16, z + .16, '#a8a294', STONE, 'tkf'); b.sign(AT, 'drain', -2.5, 6.62, 2.5, 7.8, T + .14, .25);
    [-w * .62, w * .55, w * .2].forEach((x, i) => { if (phone && i > 1 || b !== at(s)) return; b.push(pose(x, top + .55, .6, (i - 1) * .3)); person(b, r, { hat: ['sou', 'curlers', 'boater'][i], right: [.45, .85, .3], hold: HOLD.brolly }); b.pop(); }); for (const x of [-w + 1.4, w - 1.4]) { b.blob(x, top + 1.5, T, .26, .3, .26, 1, 1, '#ffd890', NEON, 6, 9); glowAt(b, x, top + 1.5, T, '#ffb860', 2.6, 1); } b.pop(); }
  // NEON MILE: the gate, and a duck nobody asked for, lit from inside
  for (const b of both(511)) { const s = 511, w = hw(s); b.push(across(s, clear(s) - R.surfY(s) + .3)); b.box(-5.2, 5.2, 0, 2.6, -.2, .2, '#1a1430', PAINT, 'lrtbkf'); b.sign(AT, 'mile', -5.2, 0, 5.2, 2.6, .22, 1); for (const [y, c] of [[-.16, CYAN], [2.76, PINK]]) b.rod([-5.4, y, .1], [5.4, y, .1], .08, c, NEON, 6); for (const e of [-1, 1]) { b.rod([e * 5.2, 1.9, 0], [e * (w + .4), 1.9, 0], .1, IRONC); b.rod([e * 5.2, .6, 0], [e * (w + .4), .6, 0], .1, IRONC); } for (const x of [-3.6, 0, 3.6]) glowAt(b, x, 1.3, .3, x ? PINK : CYAN, 3.4, 1.5); b.pop(); }
  for (const b of both(545)) { const s = 545; b.push(across(s, clear(s) - R.surfY(s) + 2)); const w = hw(s); const n0 = b.n; b.push(pose(0, 0, 0, 0, 0, 0, 2.6)); SIGNS.duck(b); b.pop(); for (let i = n0; i < b.n; i++) { b.t[i * 4 + 1] = BODY; b.t[i * 4 + 2] = b.t[i * 4 + 3] = 0; for (let k = 0; k < 3; k++) b.c[i * 3 + k] *= 1.7; } for (const [x, y, c] of [[-1, 2.6, PINK], [1.3, 3.6, CYAN]]) b.rod([x, y - 1.2, 0], [x, y + 3, 0], .04, IRONC); for (let i = 0; i < 26; i++) { const a = i / 26 * 2 * PI; b.blob(Math.cos(a) * 4.4 + .3, Math.sin(a) * 3.1 + .6, .1, .16, .16, .16, 1, 1, i % 2 ? PINK : AMBER, NEON, 4, 7); } for (const e of [-1, 1]) b.rod([e * 4.5, .6, 0], [e * (w + .3), 1.2, 0], .07, IRONC); glowAt(b, 0, .8, .8, AMBER, 5, 1.5); b.pop(); }

  // the steps: at each drop the pavement goes down beside you, with a rail to hold
  R.DROPS.forEach(([d, h], q) => { const n = Math.max(6, Math.round(h / .28)); for (const side of [-1, 1]) { const b = at(d); let prev = null, rail = d > 400 ? GLOWS[q % 6] : IRONC;
    for (let i = 0; i <= n; i++) { const s = mix(d - 2.2, d + 2.3, i / n), f = front(s, s + 4.6 / n, side, -.72), y = Math.max(R.surfY(s + 4.6 / n) + .22, mix(R.surfY(d - 2.4), R.surfY(d + 2.6), i / n) + .12); b.push(f.M(y)); b.box(-f.W / 2, f.W / 2, -3, 0, -.6, .3, i % 2 ? '#e8d6b4' : '#d9c39c', STONE, 'lrtf'); b.box(-f.W / 2, f.W / 2, -.08, .02, .3, .38, '#fffaf0', PAINT, 'lrtbf'); b.pop();
      const p = [X(s, side, -.86), y + .95, -s]; if (i % 2 === 0) b.rod([p[0], y, p[2]], p, .035, IRONC); if (prev) b.rod(prev, p, d > 400 ? .055 : .045, rail, d > 400 ? NEON : IRON); prev = p; }
    { const s = d - 3, y = R.surfY(s); b.push(pose(X(s, side, -.55), y, -s, yaw(s))); b.box(-.34, .34, -4, 1.5, -.34, .34, '#efe0c0', STONE, 'lrkf'); b.box(-.46, .46, 1.5, 1.68, -.46, .46, CREAM, STONE, 'lrkftb'); if (d > 300) { b.blob(0, 2.02, 0, .32, .34, .32, 1, 1, '#ffe0a0', NEON, 7, 12); glowAt(b, 0, 2.02, 0, '#ffb860', 1.8, .9); } else { b.drum(0, 0, 1.68, 2.05, .3, .42, '#c96a45', STONE, 12); leaves(b, r, 0, 2.3, 0, .42, BLOOM[q % 5], 4); } b.pop(); } } });

  // THE CROSSING: a flat road from shed to shed with the tram's rails in it
  crossing(at(J - 7), R, r, AT, phone, X, phone && plainAt(J - 7), nameAt);
  for (const b of both(J - 7)) { b.push(across(J - 3, HANG)); signal(b, AT); const w = hw(J - 3); b.rod([-w - .5, 2.7, 0], [w + .5, 2.7, 0], .03, IRONC); for (const x of [-1.9, 1.9]) b.rod([x, 1.88, 0], [x, 2.7, 0], .035, IRONC); b.pop(); }

  for (const { s, side, way } of arrows) for (const b of both(s)) { b.push(pose(X(s, side, -.8), R.surfY(s) + .95, -s, yaw(s) + side * -.5)); arrow(b, way); b.pop(); }
  // on the water along the fronts: what the high street left out overnight
  for (let s = 16; s < 590; s += (phone ? 6 : 3) + r() * 2.4) for (const side of [-1, 1]) { if (isDrop(s, 7) || Math.abs(s - J) < 9 || Math.abs(s - 338) < 5 || r() > .62) continue; const d = -.95 + r() * .3, k = r(), y = R.surfY(s), b = k < .74 && R.RAPIDS.some(([a, c]) => s > a - 4 && s < c + 4) ? nobody : at(s); b.bob = k < .74;      // it rides the swell, and rough water has long since taken it
    if (k < .3) { b.push(pose(X(s, side, d), y - .42 - r() * .2, -s, r() * 6, (r() - .5) * .9, (r() - .5) * .9)); chair(b, r, r.pick(['#e2453f', '#2b8fd0', '#ffc42e', '#fff4e0', '#2c9a6a'])); b.pop(); }
    else if (k < .42) { b.push(pose(X(s, side, d - .1), y - .5, -s, r() * 6, -.35, .5)); scooter(b, r.pick(['#e2453f', '#19a3a6', '#ffc42e'])); b.pop(); }
    else if (k < .62) { b.push(pose(X(s, side, d), y - .16, -s, r() * 6, .1, .12)); crate(b, r); b.pop(); }
    else if (k < .74) { b.push(pose(X(s, side, d + .2), y - 1.05, -s, r() * 6, (r() - .5) * .2, side * -.12)); parasol(b, r, 0, 0, 0, 1.1, 2.9); b.pop(); }
    else { b.push(pose(X(s, side, -.62), y - 1, -s)); b.drum(0, 0, 0, 1.3, .3, .42, '#c96a45', STONE, 12); leaves(b, r, 0, 1.7, 0, .42, '#3f7f3a', 4); for (let q = 0; q < 5; q++) b.blob((r() - .5) * .9, 1.5 + r() * .7, (r() - .5) * .9, .1, .1, .1, 1, 1, r.pick(BLOOM), PAINT, 4, 6); b.pop(); } b.bob = false; }
  for (const [s, side] of [[20, 1], [64, -1], [156, 1], [244, -1]]) { const b = at(s); b.bob = true; b.push(pose(X(s, side, -1.12), R.surfY(s) - .18, -s, Math.atan2(1, R.dcx(s)) + .1)); skiff(b, 3.6, r.pick(['#e2453f', '#2b8fd0', '#19a3a6'])); b.pop(); b.bob = false; }
  // parked cars. The river knows each as a boulder, or as a hole where it pours over one
  const PAINTS = ['#ffc42e', '#e23d33', '#2b8fd0', '#f7efe0', '#54b98a', '#ff8a3c', '#f08db0'];
  CARS.forEach(([s, uf], i) => { const b = at(s); b.push(pose(R.cx(s) + uf * R.halfW(s), R.surfY(s) - .1, -s, Math.atan2(1, R.dcx(s)) + .5 - i * .25, .08, (i % 2 ? .1 : -.08))); car(b, r, 1.6, PAINTS[i % 7], { rack: i % 2, board: i % 3 === 0 }); if (s > 296) { for (const z of [-.62, .62]) glowAt(b, 1.9, .7, z, '#fff0b0', .8, .3); } b.pop(); });
  R.HOLES.forEach((h, i) => { const b = at(h.s), s = h.s - .7; b.push(pose(R.cx(s) + h.u, R.surfY(s) - 1.12, -s, Math.atan2(1, R.dcx(s)) + .35, 0, .1)); car(b, r, 1.55, PAINTS[(i + 3) % 7], {}); b.pop(); });

  // past the finish: the pier, and the big wheel turning its lights on the town
  const far = new Buf(R); far.lamps = lamps; far.lean = phone; { const s = 690, x = R.cx(655) + (R.dcx(650) * 35), y = R.surfY(655); far.push(pose(x, y + 21, -s - 14, yaw(650))); wheel(far, 15); far.pop();
    const Y = y - .3, z = -R.LENGTH - R.RUNOUT + 2; far.quad([x - 190, Y, z + 34], [x + 190, Y, z + 34], [x + 190, Y, z - 420], [x - 190, Y, z - 420], '#0b0826', NEON); for (let i = 0; i < 46; i++) { const u = (r() - .5) * 2, zz = z - 6 - i * 1.2, w = .6 + r() * 2.6, c = sh(GLOWS[i % 6], .34); far.quad([x + u * 14 - w, Y + .05, zz + .12], [x + u * 14 + w, Y + .05, zz + .12], [x + u * 14 + w, Y + .05, zz - .12], [x + u * 14 - w, Y + .05, zz - .12], c, NEON); }      // the open sea, with the fair lying in it
    far.push(pose(x, y, -s - 9)); far.box(-26, 26, 1.6, 2.3, -4, 4, '#3a2a6a', PAINT, 'lrtbf'); far.box(-26, 26, 2.3, 2.42, 3.9, 4.05, PINK, NEON, 'tf'); for (let i = -6; i <= 6; i++) { far.rod([i * 4, -2, 3.4], [i * 4, 1.6, 3.4], .22, '#2a1e50', PAINT, 6); far.blob(i * 4, 3.3, 3.7, .3, .3, .3, 1, 1, GLOWS[(i + 6) % 6], NEON, 5, 8); } for (const [q, c] of [[-13, CYAN], [12, AMBER]]) { far.drum(q, 0, 2.3, 4.6, 2.6, 2.6, '#4a3a88', PAINT, 14, false); far.drum(q, 0, 4.6, 7.4, 3.3, .1, c, CLOTH, 12, false, j => j % 2 ? c : '#fff1ff'); } far.pop(); lamps.push({ x, y: y + 21, z: -s - 13, c: PINK, r: 13, k: 2 }, { x, y: y + 34, z: -s - 13, c: CYAN, r: 9, k: 1 }); }
  // the lit half of every lamp: [from the left, from the right][which lamp of the two]
  const warn = [-1, 1].map(from => [0, 1].map(phase => { const w = new Buf(R), k = phase ? 1 : -1; for (const e of [-1, 1]) { w.push(pose(X(J - 7.6, e, -.75) + k * .34, R.surfY(J) + 4.25, -(J - 7.9))); w.blob(0, 0, .2, .33, .33, .16, 1, 1, '#c4100a', NEON, 7, 12); w.pop(); } w.push(across(J - 3, HANG)); signal(w, AT, from, phase); w.pop(); return w.geo(); }));
  const geos = m => [...m].map(([k, b]) => ({ k, g: b.geo() }));
  return { sets: geos(sets), afar: geos(afar), lamps, wheel: far.geo(), warn, red: [{ x: R.cx(J - 3), y: R.surfY(J) + HANG + 1.3, z: 3 - J, c: '#ff2a1a', k: 1, red: .8 }, ...[-1, 1].map(e => ({ x: X(J - 7.6, e, -.75), y: R.surfY(J) + 4.2, z: -(J - 7.9), c: '#ff2a1a', k: 1, red: .5 }))], haze: hazeGeo(lamps), spouts: spoutGeo(R, X) };
}
const IRONC = '#2b3338', HANG = 4.1;      // how high the tram's signal hangs over the river

function crossing(b, R, r, AT, phone, X, afar, nameAt) {
  const hw = R.halfW(J), cx = R.cx(J), y = R.surfY(J), D = [-1.4, -.3, .05, .5, 1.2, 2.1, 3.4, 5, 7.6, 12, SHED + 6];
  for (const e of [-1, 1]) {
    const P = (d, z, up = .04) => [X(J - z, e, d), R.surfY(J - z) + roadAt(Math.max(d, -.3)) - (d < -.3 ? 1.4 * (-.3 - d) : 0) + up, -J + z], flat = (d0, d1, z0, z1, c, k, up) => { const q = [P(d0, z1, up), P(d1, z1, up), P(d1, z0, up), P(d0, z0, up)]; if (e < 0) q.reverse(); b.quad(...q, c, k); };
    for (let i = 0; i + 1 < D.length; i++) { for (let z = -7.6; z < 7.5; z += 1.9) flat(D[i], D[i + 1], z, z + 1.9, '#a8947c', COBBLE, .04); for (const z of [-1.0, 1.0]) flat(D[i], D[i + 1], z - .07, z + .07, '#dfe6ea', PAINT, .075); for (const z of [-4.9, 4.9]) flat(D[i], D[i + 1], z - .12, z + .12, '#ffd23f', PAINT, .07); }
    // houses down both sides of the side street, dry from the knees up
    for (const k of [-1, 1]) for (let d = e * (X(J + k * 7, e, 0) - cx) - hw + .05, i = 0; d < SHED - 1; i++) { const W = i || SHED - d < 11 ? SHED - d + .4 : (SHED - d) * .52; const M = pose(cx + e * (hw + d + W / 2), y + .1, -J - k * 6.95, k > 0 ? 0 : PI), o = { floors: 2 + (i + (k > 0 ? 1 : 0)) % 2, fh: 2.8, bay: 2.4, D: 6, wall: DAYW[(i * 3 + k + e + 9) % 11], shut: SHUTS[(i + e + 3) % 8], trim: CREAM, frame: '#fff6e6', shop: 1, word: nameAt(J), lit: .45, night: .15, hood: 1, folk: .8, rise: 1.7, tile: TILES[(i + e + k + 6) % 4], stripe: STRIPES[(i * 2 + e + k + 5) % 6] }; b.push(M); house(b, r, W, o, AT); b.pop(); if (afar) { afar.push(M); plain(afar, W, o, AT); afar.pop(); } d += W; }
    // the tram shed at the end of it: a dark arch, two green doors and a clock that is wrong
    b.push(pose(cx + e * (hw + SHED), y - 1, -J, e * -PI / 2)); const w = 2.5, h = 7.2, W = 7.1, H = 10.4, wall = '#d9704a', dark = '#1a1820';
    for (const s of [-1, 1]) b.box(s < 0 ? -W : w, s < 0 ? -w : W, -1, H, -.4, 0, wall, PLASTER, 'f'); b.box(-w, w, h, H, -.4, 0, wall, PLASTER, 'f'); for (let i = 0; i < 8; i++) { const a0 = PI * i / 8, a1 = PI * (i + 1) / 8, p = (a, q) => [-Math.cos(a) * w * q, h - 1.6 + Math.sin(a) * 1.6 * q]; b.quad([...p(a0, 1), .1], [...p(a1, 1), .1], [...p(a1, 1.2), .1], [...p(a0, 1.2), .1].map(v => v), CREAM, STONE); b.quad([...p(a1, 1), .02], [...p(a0, 1), .02], [p(a0, 1)[0], h + .1, .02], [p(a1, 1)[0], h + .1, .02], wall, PLASTER); }
    for (const s of [-1, 1]) { b.quad([s * w, -1, s > 0 ? 0 : -12], [s * w, -1, s > 0 ? -12 : 0], [s * w, h, s > 0 ? -12 : 0], [s * w, h, s > 0 ? 0 : -12], dark, STONE); b.box(s * w * 1.0 - (s > 0 ? 0 : 1.5), s * w + (s > 0 ? 1.5 : 0), .8, h - 1.9, 0, .3, '#1f6b58', WOOD, 'lrtf'); b.box(s * (W - .35) - .35, s * (W - .35) + .35, -1, H, 0, .25, CREAM, STONE); }
    b.quad([-w, -1, -12], [w, -1, -12], [w, h, -12], [-w, h, -12], dark, STONE); b.quad([-w, h, 0], [-w, h, -12], [w, h, -12], [w, h, 0], dark, STONE); b.sign(AT, 'depot', -2.4, h + .45, 2.4, h + 1.65, .08, .3); b.quad([-W, H, .3], [W, H, .3], [W * .1, H + 3, -3], [-W * .1, H + 3, -3], '#c25a38', TILE);
    b.push(pose(0, H + 1, .5, 0, PI / 2)); b.drum(0, 0, -.2, .1, 1.05, 1.05, CREAM, STONE, 18); b.drum(0, 0, .1, .13, .85, .85, '#fff6d8', NEON, 18); b.box(-.05, .05, .13, .17, -.65, .05, '#1c1a22', PAINT); b.box(-.05, .45, .13, .17, -.05, .05, '#1c1a22', PAINT); b.pop(); b.pop();
    // the crossing light, the wire, and those who wait
    b.push(pose(X(J - 7.6, e, -.75), y, -(J - 7.9))); b.rod([0, -2, 0], [0, 5, 0], .1, '#ffd23f', PAINT, 8); b.box(-.72, .72, 3.9, 4.6, -.12, .12, '#1c1a22', PAINT, 'lrtbkf'); b.sign(AT, 'stop', -1.35, 4.75, 1.35, 5.5, .1, .4); b.push(pose(0, 2.6, .06, 0, 0, PI / 4)); for (const q of [0, 1]) { b.push(pose(0, 0, q * .03, 0, 0, q * PI / 2)); b.box(-.95, .95, -.14, .14, 0, .05, '#fff4e0', PAINT, 'lrtbkf'); for (const x of [-.6, 0, .6]) b.box(x - .13, x + .13, -.14, .14, .05, .06, '#e2453f', PAINT, 'f'); b.pop(); } b.pop(); b.pop();
    b.rod([cx, y + 5.95, -J], [cx + e * (hw + SHED), y + 5.95, -J], .035, IRONC); b.rod([cx + e * (hw + .3), y + 6.3, -J - 6.9], [cx + e * (hw + .3), y + 6.3, -J + 6.9], .03, IRONC);
    for (const [d, z, hat, pr] of phone ? [[2.6, 4.6, 'sou', 'brolly']] : [[2.6, 4.6, 'sou', 'brolly'], [3.6, -5, 'curlers', 'hanky'], [5.4, 5.5, 'boater', 'can']]) { b.push(pose(cx + e * (hw + d), y + .4, -J + z, -e * PI / 2 + .5 * e * Math.sign(z))); b.drum(0, 0, -.7, .1, .3, .32, '#ffd23f', PAINT, 10); person(b, r, { hat, right: pr === 'brolly' ? [.42, .85, .3] : [.5, 1.5, .1], hold: HOLD[pr] }); b.pop(); }
  }
}

// ── light in the air, and water coming off the roofs ───────────────────────
export function hazeGeo(lamps) { const p = [], q = [], c = [], ix = [], C = new THREE.Color(); lamps.forEach((l, i) => { C.set(l.c); for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(l.x, l.y, l.z); q.push(x, y, l.r); c.push(C.r * l.k, C.g * l.k, C.b * l.k); } ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(q, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); return g; }
export const hazeMat = phone => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: 'attribute vec3 aQ; attribute vec3 color; varying vec2 vQ; varying vec3 vC; void main(){ vQ = aQ.xy; vec4 m = modelViewMatrix * vec4(position, 1.); float d = -m.z; m.xy += aQ.xy * aQ.z; m.z += .7; vC = color * smoothstep(170., 60., d) * smoothstep(2., 9., d); gl_Position = projectionMatrix * m; if (d > 175. || d < 1.) gl_Position = vec4(2., 2., 2., 1.); }',
  fragmentShader: 'varying vec2 vQ; varying vec3 vC; void main(){ float a = max(0., 1. - length(vQ)); gl_FragColor = vec4(vC * a * a * ' + (phone ? '.42, 1.); }' : '.34, 1.);\n#include <colorspace_fragment>\n}') });
function spoutGeo(R, X) { const pos = [], uv = [], ix = []; let base = 0; for (const [s, side, h, w] of SPOUTS) { const surf = R.surfY(s), T = Math.sqrt(h / 4.9), n = 13; for (let i = 0; i < n; i++) { const t = i / (n - 1) * (T + .06), d = -.1 - 2 * t, y = surf + h - 4.9 * t * t, f = i / (n - 1); for (let c = 0; c <= 6; c++) { const u = c / 6 - .5; pos.push(X(s, side, d) - side * (1 - 4 * u * u) * .25, y, -s + u * w * (.8 + .5 * f)); uv.push(u * w, f * 3.5, c / 6, f + .06); } } for (let i = 0; i < n - 1; i++) for (let c = 0; c < 6; c++) { const a = base + i * 7 + c; ix.push(a, a + 1, a + 7, a + 1, a + 8, a + 7); } base += n * 7; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aF', new THREE.Float32BufferAttribute(uv, 4)); g.setIndex(ix); return g; }
const spoutMat = time => new THREE.ShaderMaterial({ uniforms: { uTime: time, ...U }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  vertexShader: 'attribute vec4 aF; varying vec4 vF; varying float vD; void main(){ vF = aF; vec4 m = modelViewMatrix * vec4(position, 1.); vD = -m.z; gl_Position = projectionMatrix * m; }',
  fragmentShader: UNI + `uniform float uTime; varying vec4 vF; varying float vD;
float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
void main(){ float a = n(vec2(vF.x * 4., vF.y * 1.5 - uTime * 5.2)), k = n(vec2(vF.x * 11., vF.y * 3. - uTime * 9.)), e = min(vF.z, 1. - vF.z) * 2., body = smoothstep(0., .55, e + (a - .5) * .7), strand = smoothstep(.2, .8, a * .7 + k * .3);
  vec3 c = mix(vec3(.34, .56, .66), vec3(.95, .99, 1.), strand) * (uSkyC * .7 + uSunC * .22 + .16);
  gl_FragColor = vec4(mix(c, uFogC, smoothstep(50., 160., vD) * .7), body * (.62 + .38 * strand) * smoothstep(0., .05, vF.w));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
