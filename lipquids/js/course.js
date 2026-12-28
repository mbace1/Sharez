// What the run needs that the river never had: bottles to ride on, bar towels to
// dive under, the fruit, and the man with the mop. Same ink and paint as the cast.
import * as THREE from 'three';
import { Kit, soapGeo } from './cast.js?v=3';
import { bendAt } from './space.js?v=3';
import { TOP, LANE_X, UNDER, GAP, RAIL } from './run.js?v=2';

const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = (r, dt) => 1 - Math.exp(-r * dt);
const cyl = (a, b, h, s = 24, hs = 1, open = false) => new THREE.CylinderGeometry(a, b, h, s, hs, open);
const V2 = (x, y) => new THREE.Vector2(x, y);
export const FRUIT_COL = ['#a6ff3a', '#ff3b6b', '#7fe3ff'];

// lies along -z from its flat end at z 0; one unit long here, stretched to fit, so the
// two ends are separate pieces that never stretch
function bottleBody() {
  const k = new Kit(), g = cyl(1.1, 1.1, 1, 30, 1, true).rotateX(Math.PI / 2).translate(0, 0, -.5);
  k.add(g, { color: '#17b06f', gloss: 1, hull: 1.4 });
  k.add(cyl(1.13, 1.13, .46, 30, 1, true).rotateX(Math.PI / 2).translate(0, 0, -.52), { color: (x, y) => Math.abs(Math.atan2(x, y)) < .16 ? '#ff4fa3' : '#fff3dc', gloss: .2, hull: 0 });
  for (const z of [-.27, -.77]) k.add(cyl(1.145, 1.145, .025, 30, 1, true).rotateX(Math.PI / 2).translate(0, 0, z), { color: '#ff4fa3', hull: 0 });
  return k.build();
}
function bottleNeck() {
  const k = new Kit(), p = [[1.1, 0], [1.02, .5], [.78, 1.1], [.46, 1.6], [.4, 2.6], [.48, 2.64], [.48, 2.9], [0, 2.92]].map(q => V2(...q));
  k.add(new THREE.LatheGeometry(p, 26).rotateX(-Math.PI / 2), { color: '#17b06f', gloss: 1, hull: 1.4 });
  k.add(cyl(.55, .55, .3, 20).rotateX(Math.PI / 2).translate(0, 0, -2.95), { color: '#ffd166', gloss: .6 });
  return k.build();
}
// the same thing to ride, made of what each place is made of
function slab() { const k = new Kit(); k.add(new THREE.BoxGeometry(2.24, 2.05, 1, 1, 1, 6).translate(0, -.02, -.5), { color: (x, y, z) => ['#7fd4ff', '#a4e4ff', '#5fc2f8'][Math.abs(Math.round(z * 6)) % 3], gloss: 1, hull: 1.4 }); k.add(new THREE.BoxGeometry(2.32, .2, 1).translate(0, 1.02, -.5), { color: '#ffffff', hull: 1.2 }); return k.build(); }
function slabEnd() { const k = new Kit(); k.add(soapGeo(1.12, 1.02, 1.3, .3, 16), { color: '#8fdcff', at: [0, -.02, -1.2], gloss: 1, hull: 1.4 }); k.add(soapGeo(1.17, .16, 1.34, .4, 12), { color: '#ffffff', at: [0, 1.0, -1.2], hull: 1.2 }); for (const [x, h] of [[-.6, .8], [.1, 1.1], [.7, .7]]) k.add(new THREE.ConeGeometry(.2, h, 6).rotateX(Math.PI), { color: '#dff8ff', at: [x, .8 - h / 2, -2.45], gloss: 1 }); return k.build(); }
function amp() { const k = new Kit(); k.add(new THREE.BoxGeometry(2.24, 2.2, 1).translate(0, 0, -.5), { color: '#33206a', gloss: .4, hull: 1.4 }); for (const s of [-1, 1]) for (const z of [-.18, -.5, -.82]) { k.add(new THREE.BoxGeometry(.05, 1.3, .2), { type: 4, color: z === -.5 ? '#ff4fa3' : '#35e8d8', at: [s * 1.13, 0, z], hull: 0 }); } for (const x of [-.55, .55]) k.add(new THREE.BoxGeometry(.16, .04, 1), { type: 4, color: '#35e8d8', at: [x, 1.12, -.5], hull: 0 }); return k.build(); }
function ampEnd() { const k = new Kit(); k.add(new THREE.BoxGeometry(2.24, 2.2, 2.3).translate(0, 0, -1.15), { color: '#33206a', gloss: .4, hull: 1.4 }); for (const x of [-.55, .55]) k.add(new THREE.BoxGeometry(.16, .04, 2.2), { type: 4, color: '#35e8d8', at: [x, 1.12, -1.1], hull: 0 }); for (const s of [-1, 1]) k.add(new THREE.TorusGeometry(.62, .1, 6, 20).rotateY(Math.PI / 2), { type: 4, color: '#ff4fa3', at: [s * 1.13, 0, -1.15], hull: 0 }); return k.build(); }
function bamboo() { const k = new Kit(); k.add(cyl(1.08, 1.08, 1, 14, 1, true).rotateX(Math.PI / 2).translate(0, 0, -.5), { color: '#8fcf4a', gloss: .7, hull: 1.4 }); for (const z of [-.04, -.36, -.68]) k.add(cyl(1.15, 1.15, .035, 14, 1).rotateX(Math.PI / 2).translate(0, 0, z), { color: '#d8f08a', hull: 0 }); return k.build(); }
function bambooEnd() { const k = new Kit(); k.add(cyl(1.08, 1.08, 2.4, 14).rotateX(Math.PI / 2).translate(0, 0, -1.2), { color: '#8fcf4a', gloss: .7, hull: 1.4 }); k.add(cyl(1.16, 1.16, .2, 14).rotateX(Math.PI / 2).translate(0, 0, -2.4), { color: '#d8f08a', hull: 1 }); for (const [x, a] of [[.7, .5], [-.5, -.4], [.1, .1]]) k.ball([.2, .75, .06], { color: '#2fc47a', at: [x, 1.5, -1.6 + x * .5], rot: [-.4, 0, -a] }); return k.build(); }
function pin() { const k = new Kit(); k.add(cyl(1.1, 1.1, 1, 26, 1, true).rotateX(Math.PI / 2).translate(0, 0, -.5), { color: '#ffd9a0', gloss: .5, hull: 1.4 }); for (const z of [-.05, -.95]) k.add(cyl(1.13, 1.13, .03, 26, 1).rotateX(Math.PI / 2).translate(0, 0, z), { color: '#35c8a8', hull: 0 }); return k.build(); }
function pinEnd() { const k = new Kit(); k.add(new THREE.LatheGeometry([[1.1, 0], [1.02, .35], [.4, .5], [.3, .8], [.46, 1.3], [.52, 2.1], [.3, 2.7], [0, 2.75]].map(q => V2(...q)), 22).rotateX(-Math.PI / 2), { color: (x, y, z) => z < -.7 ? '#35c8a8' : '#ffd9a0', gloss: .8, hull: 1.4 }); return k.build(); }
// the bar rail: a unit long here, laid end to end so it can follow the river
function railGeo() { const k = new Kit(); k.add(cyl(.15, .15, 1.02, 12).rotateX(Math.PI / 2).translate(0, 0, -.5), { color: '#ffd34a', gloss: 1, hull: 1.5 }); k.add(cyl(.05, .05, 1.02, 6).rotateX(Math.PI / 2).translate(0, .13, -.5), { type: 4, color: '#fffbe0', hull: 0 }); return k.build(); }
function railPost() { const k = new Kit(); k.add(cyl(.09, .12, 2.6, 10), { color: '#e8a52a', at: [0, -1.35, 0], gloss: 1, hull: 1.3 }); k.ball(.24, { color: '#ffd34a', at: [0, -.02, 0], gloss: 1, hull: 1.3 }); return k.build(); }
function railEnd() { const k = new Kit(); k.add(new THREE.TorusGeometry(.62, .15, 10, 20, Math.PI).rotateY(Math.PI / 2).rotateX(Math.PI / 2), { color: '#ffd34a', at: [0, -.62, 0], gloss: 1, hull: 1.5 }); k.ball(.34, { color: '#35e8d8', at: [0, -1.24, 0], gloss: 1, hull: 1.5 }); return k.build(); }
function pegGeo() {          // a clip on the rail, and it says hop
  const k = new Kit(); k.add(soapGeo(.66, .5, .16, .35, 14), { type: 5, color: '#d6301c', at: [0, .4, 0], gloss: .6, hull: 1.7 });
  k.add(new THREE.BoxGeometry(.17, .46, .05), { type: 4, color: '#fff6e0', at: [0, .28, .19], hull: 0 }); for (const s of [-1, 1]) k.add(new THREE.BoxGeometry(.17, .46, .05), { type: 4, color: '#fff6e0', at: [s * .14, .58, .2], rot: [0, 0, s * .8], hull: 0 });
  for (const s of [-1, 1]) k.add(cyl(.09, .09, .6, 8).rotateX(Math.PI / 2), { color: '#8a1a10', at: [s * .2, -.05, 0], hull: 1 }); return k.build();
}
function bottleEnd() {       // the end you run into says so
  const k = new Kit();
  k.add(cyl(1.13, 1.13, .22, 30).rotateX(Math.PI / 2), { type: 5, color: '#d63a12', gloss: .5, hull: 1.6 });
  k.add(cyl(.86, .86, .04, 30).rotateX(Math.PI / 2).translate(0, 0, .12), { type: 5, color: '#ffe9c8', hull: 0 });
  for (const s of [-1, 1]) { k.ball([.17, .19, .05], { color: '#1a0b1a', at: [s * .3, .12, .15], type: 4, hull: 0 }); k.add(new THREE.CapsuleGeometry(.07, .34, 4, 8), { color: '#1a0b1a', at: [s * .33, .42, .16], rot: [0, 0, Math.PI / 2 + s * .5], type: 4, hull: 0 }); }
  k.add(new THREE.TorusGeometry(.24, .055, 6, 14, Math.PI), { color: '#1a0b1a', at: [0, -.42, .15], type: 4, hull: 0 });
  return k.build();
}
function rampGeo() {         // foam, with the way up written on it
  const k = new Kit(), n = 6, L = 3.4;
  const sh = new THREE.Shape(); sh.moveTo(0, -.5); sh.lineTo(L, -.5); sh.lineTo(L, TOP); sh.lineTo(0, 0); sh.lineTo(0, -.5);
  k.add(new THREE.ExtrudeGeometry(sh, { depth: 2.1, bevelEnabled: false }).rotateY(Math.PI / 2).translate(-1.05, -.02, L), { type: 0, color: '#eafcff', hull: 1 });
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const u = (i + .4) / n; k.ball([.32 + (i % 2) * .08, .26, .34], { type: 2, color: '#ffffff', at: [s * 1.05, u * TOP - .1, L - u * L], seg: [10, 8] }); }
  const a = Math.atan2(TOP, L);
  for (const u of [.2, .47, .74]) for (const s of [-1, 1]) k.add(new THREE.BoxGeometry(.72, .05, .2), { type: 4, color: '#0e7fb0', at: [s * .27, u * TOP + .03, L - u * L], rot: [a, s * -.62, 0], hull: 0 });
  return k.build();
}
function towelGeo(cloth = '#d6301c', stripe = '#ffe9c8') {        // a wet bar towel over a straw: nothing gets over it, and there is room beneath
  const k = new Kit(), g = new THREE.BoxGeometry(2.36, 3.3, .1, 10, 12, 1), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), d = (1.65 - y) / 3.3; P.setZ(i, P.getZ(i) + Math.sin(x * 4.2) * .13 * d); P.setY(i, y + Math.sin(x * 5 + 1) * .05 * d); } g.computeVertexNormals();
  k.add(g, { type: 5, color: (x, y) => (y > 1.0 && y < 1.28) || (y > .62 && y < .78) || y < -1.32 ? stripe : cloth, at: [0, 1.62, 0], hull: 1.5 });
  // a big arrow, down
  k.add(new THREE.BoxGeometry(.3, .9, .06), { type: 4, color: '#fff6e0', at: [0, 1.55, .2], hull: 0 });
  for (const s of [-1, 1]) k.add(new THREE.BoxGeometry(.3, .86, .06), { type: 4, color: '#fff6e0', at: [s * .24, 1.08, .21], rot: [0, 0, s * -.78], hull: 0 });
  k.add(cyl(.13, .13, 2.52, 12).rotateZ(Math.PI / 2), { color: x => Math.sin(x * 11) > 0 ? '#ffffff' : '#ff4fa3', at: [0, 3.3, 0], gloss: .7, hull: 1.2 });
  for (const s of [-1, 1]) k.add(soapGeo(.09, .22, .1, .6, 10), { color: '#ffd166', at: [s * .7, 3.36, .1] });
  return k.build();
}
function limeGeo() {
  const k = new Kit(); k.add(cyl(.56, .56, .2, 30).rotateX(Math.PI / 2), { color: '#2fb81f', gloss: .6, hull: 1.5 });
  for (const s of [-1, 1]) { k.add(cyl(.49, .49, .02, 28).rotateX(Math.PI / 2), { color: '#f6ffd8', at: [0, 0, s * .105], hull: 0 }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; k.add(new THREE.CircleGeometry(.43, 6, -.31, .62), { color: '#a6f52c', at: [Math.cos(a) * .04, Math.sin(a) * .04, s * .13], rot: [s < 0 ? Math.PI : 0, 0, s < 0 ? -a : a], hull: 0, type: 4 }); } }
  return k.build();
}
function cherryGeo() {
  const k = new Kit(); for (const [x, y] of [[-.28, -.2], [.27, -.28]]) { k.ball(.33, { color: '#ff2350', at: [x, y, 0], gloss: 1, seg: [18, 12], hull: 1.5 }); k.ball([.08, .06, .03], { color: '#ffffff', at: [x - .11, y + .14, .27], type: 4, hull: 0 }); }
  for (const [x, r] of [[-.15, -.42], [.16, .36]]) k.add(cyl(.035, .035, .72, 8), { color: '#3f8f2a', at: [x, .3, 0], rot: [0, 0, r] });
  k.ball([.26, .09, .13], { color: '#58d63a', at: [.18, .64, 0], rot: [0, 0, .4] }); return k.build();
}
function iceGeo() {
  const k = new Kit(); k.add(soapGeo(.45, .45, .45, .32, 22), { color: (x, y, z) => y > .2 ? '#dffaff' : '#4fc4ff', gloss: 1, hull: 1.6, rot: [.5, .6, 0] });
  k.ball([.1, .14, .05], { color: '#ffffff', at: [-.16, .18, .42], type: 4, hull: 0 }); k.ball([.05, .06, .04], { color: '#ffffff', at: [.12, -.1, .47], type: 4, hull: 0 }); return k.build();
}
// the man with the mop: a wardrobe in a black T-shirt, seen from behind like everybody he throws out
function manGeo() {
  const k = new Kit(), skin = '#e8a478', tee = '#1d1633';
  k.ball([1.12, 1.0, .72], { color: tee, at: [0, 1.75, 0], seg: [22, 16], hull: 1.8 }); k.ball([.92, .9, .64], { color: tee, at: [0, .95, 0], seg: [18, 12], hull: 1.8 });
  k.add(new THREE.BoxGeometry(1.24, .3, .06), { color: '#ffe27a', at: [0, 1.98, .7], rot: [-.22, 0, 0], hull: 0 }); for (let i = -2; i <= 2; i++) k.add(new THREE.BoxGeometry(.13, .16, .06), { color: '#1d1633', at: [i * .22, 1.99, .735], rot: [-.22, 0, 0], hull: 0 });
  k.add(cyl(.42, .5, .4, 16), { color: skin, at: [0, 2.62, 0] }); k.ball([.55, .6, .56], { color: skin, at: [0, 3.05, -.04], gloss: 1, seg: [22, 16], hull: 1.8 });
  for (const y of [2.72, 2.86]) k.add(new THREE.CapsuleGeometry(.05, .56, 4, 8), { color: '#c77e55', at: [0, y, .47 + (y - 2.72) * .3], rot: [0, 0, Math.PI / 2], hull: 0 });
  for (const s of [-1, 1]) k.ball([.12, .17, .1], { color: skin, at: [s * .55, 3.02, 0] });
  k.add(cyl(.03, .03, .5, 6), { color: '#ffffff', at: [.56, 2.75, .12], hull: 0 }); return k.build();
}
function armGeo(mop) {       // hangs from the shoulder at 0,0,0
  const k = new Kit(), skin = '#e8a478';
  k.add(new THREE.CapsuleGeometry(.4, .5, 6, 12), { color: '#1d1633', at: [0, -.3, 0], hull: 1.7 }); k.add(new THREE.CapsuleGeometry(.3, .8, 6, 12), { color: skin, at: [0, -1.05, 0], hull: 1.7 }); k.ball(.34, { color: skin, at: [0, -1.68, 0], hull: 1.7 });
  if (mop) { k.add(cyl(.075, .075, 3.4, 10).rotateX(Math.PI / 2), { color: '#ffd166', at: [0, -1.68, -1.1], hull: 1.4 }); k.add(cyl(.5, .3, .3, 14).rotateX(Math.PI / 2), { color: '#d6301c', at: [0, -1.68, -2.85], hull: 1.5 }); for (let i = 0; i < 11; i++) { const a = i / 11 * TAU, r = i % 2 ? .22 : .4; k.add(new THREE.CapsuleGeometry(.14, .75, 4, 7), { color: i % 2 ? '#fff6e0' : '#d8cbb2', at: [Math.cos(a) * r, -1.68 + Math.sin(a) * r, -3.35], rot: [Math.PI / 2 + Math.sin(a) * .3, 0, Math.cos(a) * .3], hull: .9 }); } }
  return k.build();
}

export function createCourse({ cast }) {
  const M = { body0: bottleBody(), neck0: bottleNeck(), body1: slab(), neck1: slabEnd(), body2: amp(), neck2: ampEnd(), body3: bamboo(), neck3: bambooEnd(), body4: pin(), neck4: pinEnd(), end: bottleEnd(), ramp: rampGeo(),
    towel0: towelGeo(), towel1: towelGeo('#c22a4a', '#dff4ff'), towel2: towelGeo('#e0186a', '#ffe27a'), towel3: towelGeo('#d8481c', '#ffd166'), towel4: towelGeo('#d6301c', '#ffffff'), rail: railGeo(), post: railPost(), tip: railEnd(), peg: pegGeo(), f0: limeGeo(), f1: cherryGeo(), f2: iceGeo(), man: manGeo(), armL: armGeo(false), armR: armGeo(true) };
  for (const k in M) { M[k] = cast.solid(M[k], k === 'rail' ? 90 : k === 'post' ? 40 : 24); M[k].renderOrder = -1; }
  const m4 = new THREE.Matrix4(), base = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), n = {}, col = FRUIT_COL.map(c => new THREE.Color().setStyle(c));
  const put = (k, x, y, z, rx, ry, rz, sx = 1, sy = sx, sz = sx, parent = null) => { const m = M[k], i = n[k]; if (i >= m.instanceMatrix.count) return; n[k]++; m4.compose(p.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), s.set(sx, sy, sz)); if (parent) m4.premultiply(parent); m.setMatrixAt(i, m4); m.iP.setXYZ(i, 0, 0, 0); };
  let clock = 0, mx = 0, mz = 12, side = 1, swing = 0, caught = 0; const flying = [], marks = [], gold = new THREE.Color('#ffd34a');

  function update(S, R) {
    const dt = Math.min(S.dt || 0, .05), T = clock += dt; for (const k in M) n[k] = 0; marks.length = 0; S.marks = marks;
    if (R) {
      const gates = R.things.filter(t => t.kind === 'gate'); const skin = at => { let k = R.place; for (const g of gates) if (at > g.at) k = Math.max(k, g.place); return k % 5; };
      for (const t of R.things) {
        const z = R.s - t.at; if (t.gone || z < -96 && t.kind !== 'rail') continue; const b = bendAt(z), slope = z < -8 ? (b.x - bendAt(z + 1).x) : 0, x = (t.px ?? t.lane * LANE_X) + b.x, grow = clamp((z + 96) / 14, 0, 1);
        if (t.kind === 'rail') {
          const n4 = Math.ceil(t.len / 4), step = t.len / n4, X = t.lane * LANE_X, Y = RAIL - .08;
          for (let i = 0; i < n4; i++) { const z0 = z - i * step, z1 = z0 - step; if (z1 > 12 || z0 < -96) continue; const a = bendAt(z0), c = bendAt(z1), g = clamp((z0 + 96) / 14, 0, 1); put('rail', X + a.x, Y + a.y, z0, Math.atan2(c.y - a.y, step), Math.atan2(-(c.x - a.x), step), 0, g, g, step); if (i % 2 === 1) put('post', X + a.x, Y + a.y, z0, 0, 0, 0, g); }
          if (z > -96 && z < 12) { put('tip', X + b.x, Y + b.y, z, 0, 0, 0, grow); if (z < 0 && cast.room() > 6) cast.glow(8, X + b.x, Y + b.y, z, 1.5 + Math.sin(T * 6) * .15, gold, .7 * grow, T * .5, 0); if (z < -1) marks.push({ type: 1, x: X + bendAt(z - 2).x, y: .05 + b.y, z: z - 2, size: 1 + Math.sin(T * 5) * .12, al: .85, col: gold }); }
          const e = bendAt(z - t.len); if (z - t.len > -96 && z - t.len < 12) put('tip', X + e.x, Y + e.y, z - t.len, 0, Math.PI, 0, grow);
        } else if (t.kind === 'peg') put('peg', x, RAIL - .02 + b.y, z, Math.sin(T * 5 + t.id) * .06, 0, 0, 1.15 * grow);
        else if (t.kind === 'bottle') {
          const K = skin(t.at), solid = K === 1 || K === 2 ? 0 : 1;
          const bob = Math.sin(T * 1.6 + t.id) * .05, roll = Math.sin(T * 1.1 + t.id * 2) * (solid ? .05 : .015), y = TOP - 1.12 + b.y + bob, far = bendAt(z - t.len).x - b.x, ry = Math.atan2(-far, t.len), rx = Math.atan2(bendAt(z - t.len).y - b.y, t.len);
          put('body' + K, x, y, z, rx, ry, roll, grow, grow, t.len - 2.4); base.compose(p.set(x, y, z), q.setFromEuler(e.set(rx, ry, roll)), s.set(1, 1, 1)); put('neck' + K, 0, 0, -(t.len - 2.4), 0, 0, 0, grow, grow, grow, base.clone());
          if (t.ramp) put('ramp', x, b.y + bob * .5, z, 0, ry, 0, grow); else put('end', x, y, z + .1, rx, ry, roll, grow);
          if (z > -40) marks.push({ type: 0, x, y: .02 + b.y, z: z + .4, size: 1.5, al: .8 });
        } else if (t.kind === 'beam') put('towel' + skin(t.at), x, b.y - .05 + Math.sin(T * 2 + t.id) * .03, z, Math.sin(T * 2.4 + t.id) * .05, 0, 0, grow);
        else if (t.kind === 'fruit') {
          const y = t.y + b.y + Math.sin(T * 3 + t.id) * .1, w = S.want[t.c] ? 1 : 0, near = clamp((3 - z) / 3, 0, 1), k = (1.28 + w * .2 * (1 + Math.sin(T * 7) * .3)) * grow * (1 + clamp((-z - 20) / 60, 0, .5));
          put('f' + t.c, x, y + .1, z, 0, Math.sin(T * 1.7 + t.id) * .7, Math.sin(T * 2.3 + t.id) * .16, k);
          if (cast.room() > 4 && near) { cast.glow(8, x, y + .1, z - .3, 1.5 + w * 1.1, col[t.c], (w ? .95 : .38) * near, T * .5, 0); if (w && t.y > 0) cast.glow(7, x, y - .3, z, .4, col[t.c], .75 * near, 0, 6); }
          if (t.y < 0) marks.push({ type: 1, x, y: .05 + b.y, z, size: .95 + Math.sin(T * 4) * .12, al: .9, col: col[t.c] }); else if (t.y < 1) marks.push({ type: 0, x, y: .03 + b.y, z, size: .7, al: .7 });
        }
      }
      // broken bottles tumble away
      for (const v of S.events) if (v.type === 'smash' && v.kind) { for (let i = 0; i < (v.kind === 'bottle' ? 2 : 1); i++) flying.push({ k: v.kind === 'bottle' ? ['body', 'neck'][i] + R.place % 5 : v.kind === 'beam' ? 'towel' + R.place % 5 : v.kind === 'peg' ? 'peg' : 'neck0', x: R.x, y: 1, z: -1 - i, vx: (Math.random() - .5) * 9, vy: 11 + Math.random() * 5, vz: -9 - Math.random() * 9, a: 0, s: v.kind === 'bottle' ? .8 : .7 }); }
      for (let i = flying.length; i--;) { const f = flying[i]; f.a += dt; f.vy -= 24 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; if (f.a > 1.5) { flying.splice(i, 1); continue; } const g = f.s * clamp((1.5 - f.a) * 2, 0, 1); put(f.k, f.x, f.y, f.z, f.a * 7, f.a * 5, f.a * 3, g, g, f.k.startsWith('body') ? g * 3 : g); }
      // him: a head and a mop at the bottom of the picture, larger as he gains
      const tall = innerWidth < innerHeight, g = clamp(R.gap, 0, GAP), over = S.mode === 'over'; caught = over ? Math.min(1, caught + dt * 1.6) : 0;
      const far = tall ? 6.6 : 5.4, wz = over ? 2.1 - caught * .5 : 1.9 + clamp((g - .25) / 1.75, 0, 1.6) * (far - 1.9); mz += (wz - mz) * ease(g < 2 ? 5 : 2.4, dt);
      if (R.lane !== 0) side = -R.lane; mx += (R.x * .55 + side * (over ? 1.35 : 2.75) - mx) * ease(3.4, dt);
      for (const v of S.events) if (v.type === 'hit') swing = 1; swing = Math.max(0, swing - dt * 1.7);
      if (g < 2.6 || over) {
        const step = Math.sin(T * 9), y = -1.05 + Math.abs(step) * .12 - clamp((g - 1.8) / .8, 0, 1) * 2.6 * (over ? 0 : 1), lean = -.22, sw = over ? Math.sin(caught * Math.PI) * 1.2 : swing * Math.sin(swing * 9);
        base.compose(p.set(mx, y, mz), q.setFromEuler(e.set(lean, 0, step * .05)), s.set(1, 1, 1)); const B = base.clone();
        put('man', 0, 0, 0, 0, 0, 0, 1, 1, 1, B); put('armL', -side * -1.2 * 1, 2.15, 0, .5 + step * .6, 0, side * .42, 1, 1, 1, B); put('armR', -side * 1.2, 2.15, 0, 1.15 + sw * .8 - step * .12, 0, side * .55 - side * sw * .9, 1, 1, 1, B);
        if (y > -2 && Math.random() < .5) cast.spray(2, 2, mx + side * .2, .2, mz - .5, 2.6, 3, .2, cast.U.uFoam.value, .5, 10);
      }
      if (R.drink === 'lagoon') for (let i = 0; i < 3; i++) { const a = Math.random() < .5 ? -1 : 1; cast.puff(Math.random() < .6 ? 2 : 0, R.x + a * (1 + Math.random() * 1.6), .3 + Math.random() * 1.3, -1.6 - Math.random(), a * 3.5, 4 + Math.random() * 4, 8, .3 + Math.random() * .3, 0, cast.U.uFoam.value, .7, 14); }
    }
    for (const k in M) { const m = M[k]; m.count = n[k]; m.visible = n[k] > 0; m.instanceMatrix.needsUpdate = m.iP.needsUpdate = true; }
  }
  return { update, get man() { return { x: mx, z: mz }; } };
}
