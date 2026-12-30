// Everything that stands on the map, made of plain solids in flat inks. A kit collects
// coloured pieces and bakes them into one mesh, so a camp with four tents, a mast and a
// moose costs the phone one draw. Units are metres, more or less; +z is the front door.
import * as T from '../vendor/three.module.min.js';
export const C = { INK: 0x14212e, BIRCH: 0xf3ecd8, RED: 0xd93a2b, DARK: 0xa82920, LOVE: 0xff5c8a, PALE: 0xffc3d2, SUN: 0xffb52e, TEAL: 0x2fb3c4, WHITE: 0xffffff, GREY: 0x56616b, STEEL: 0x8c98a0, WOOD: 0x9a6a42, PLANK: 0xb98a5c, LOG: 0x74492f, OLIVE: 0x6f7a4a, MOSS: 0x525d38, SNOW: 0xf4f8ff, GLOW: 0xffd56a, SKIN: 0xf2c4a0 };
const { INK, BIRCH, RED, DARK, LOVE, PALE, SUN, TEAL, WHITE, GREY, STEEL, WOOD, PLANK, LOG, OLIVE, MOSS, SNOW, GLOW, SKIN } = C, PI = Math.PI;

export function kit() {
  const pos = [], nor = [], col = [], c = new T.Color(), o = new T.Object3D(), stack = [new T.Matrix4()];
  const k = {
    geo(g, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, glow = 0) { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(1, 1, 1); o.updateMatrix(); const f = g.index ? g.toNonIndexed() : g.clone(); f.applyMatrix4(o.matrix).applyMatrix4(stack.at(-1)); f.computeVertexNormals(); pos.push(...f.attributes.position.array); nor.push(...f.attributes.normal.array); c.set(color); const m = 1 + glow; for (let i = 0; i < f.attributes.position.count; i++) col.push(c.r * m, c.g * m, c.b * m); return k; },
    box: (w, h, d, x, y, z, color, ry = 0, rz = 0, glow = 0, rx = 0) => k.geo(new T.BoxGeometry(w, h, d), color, x, y + h / 2, z, rx, ry, rz, glow),
    cyl: (a, b, h, x, y, z, color, n = 8, rx = 0, rz = 0) => k.geo(new T.CylinderGeometry(a, b, h, n), color, x, y + h / 2, z, rx, 0, rz),
    cone: (r, h, x, y, z, color, n = 6, ry = 0) => k.geo(new T.ConeGeometry(r, h, n), color, x, y + h / 2, z, 0, ry, 0),
    ball: (r, x, y, z, color, sy = 1) => { const g = new T.IcosahedronGeometry(r, 1); g.scale(1, sy, 1); return k.geo(g, color, x, y, z); },
    /** a ridge roof: width across, height, length along the ridge */
    roof(w, h, l, x, y, z, color, ry = 0) { const s = new T.Shape(); s.moveTo(-w / 2, 0); s.lineTo(0, h); s.lineTo(w / 2, 0); const g = new T.ExtrudeGeometry(s, { depth: l, bevelEnabled: false }); g.translate(0, 0, -l / 2); return k.geo(g, color, x, y, z, 0, ry, 0); },
    at(x, y, z, ry, fn, s = 1) { o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.scale.set(s, s, s); o.updateMatrix(); stack.push(stack.at(-1).clone().multiply(o.matrix)); fn(); stack.pop(); return k; },
    done() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); return g; },
  };
  return k;
}
const windows = (k, x, y, z, w, h, side) => { side ? k.box(0.5, h, w, x, y, z, GLOW, 0, 0, 0.5) : k.box(w, h, 0.5, x, y, z, GLOW, 0, 0, 0.5); side ? k.box(0.7, h, 0.45, x, y, z, BIRCH).box(0.7, 0.45, w, x, y + h / 2 - 0.2, z, BIRCH) : k.box(0.45, h, 0.7, x, y, z, BIRCH).box(w, 0.45, 0.7, x, y + h / 2 - 0.2, z, BIRCH); };
const person = (k, x, z, coat, o = {}) => k.at(x, o.y || 0, z, o.ry || 0, () => { k.box(1.6, 2, 1, 0, 0, 0, INK); k.box(2.1, 2.5, 1.3, 0, 1.8, 0, coat); k.ball(0.95, 0, 5.1, 0, SKIN); if (o.hat) k.cone(1.05, 1.5, 0, 5.4, 0, o.hat, 7); if (o.helmet) k.ball(1.12, 0, 5.4, 0, o.helmet, 0.75); k.box(0.6, 2, 0.6, 1.4, o.wave ? 3.8 : 2.1, 0, coat, 0, o.wave ? -0.5 : 0.2).box(0.6, 2, 0.6, -1.4, 2.1, 0, coat, 0, -0.2); });
const spruceTub = (k, x, z) => k.cyl(1.1, 0.9, 1.2, x, 0, z, WOOD, 6).cone(1.6, 3.4, x, 1.1, z, 0x3f7263, 6);

export const HOMES = {
  // the red one with the white corners, its porch, its woodpile and its towel
  sauna(k) {
    k.box(25, 1.4, 18, 0, 0, 0, STEEL).box(24, 12, 17, 0, 1.2, 0, RED); for (let y = 3; y < 13; y += 2.1) k.box(24.3, 0.35, 17.3, 0, y, 0, DARK); for (const x of [-12, 12]) for (const z of [-8.5, 8.5]) k.box(1.3, 12.2, 1.3, x, 1.2, z, BIRCH);
    k.roof(20.5, 9, 27, 0, 12.8, 0, INK, PI / 2).roof(17, 7, 24.2, 0, 13, 0, RED, PI / 2); k.box(28, 0.8, 1, 0, 21.4, 0, GREY);
    k.box(3, 9, 3, 6, 17, -3, 0x9a4a3a).box(3.8, 1, 3.8, 6, 26, -3, INK); windows(k, 5.5, 5.6, 8.6, 6, 4.6); windows(k, 12.1, 5.6, 0, 6, 4.6, true); windows(k, -12.1, 5.6, 1, 5, 4.6, true); k.box(5, 8, 0.6, -5, 1.6, 8.6, BIRCH).box(3.8, 7, 0.8, -5, 1.6, 8.6, TEAL);
    k.box(13, 0.8, 7, -4, 1, 12, PLANK); for (const x of [-10, 2]) k.box(0.8, 7.6, 0.8, x, 1.4, 15, BIRCH); k.box(15, 0.7, 8.5, -4, 9.6, 12, INK, 0, 0, 0, 0.16); k.box(6, 1.6, 1.8, 6.5, 0.6, 11, PLANK);
    for (let i = 0; i < 9; i++) k.cyl(0.8, 0.8, 4, -15 - (i % 3) * 0.1, 0.8 + Math.floor(i / 3) * 1.5, -5 + (i % 3) * 1.7, i % 2 ? WOOD : PLANK, 6, 0, PI / 2);
    k.box(0.5, 7, 0.5, 15, 0, 6, WOOD).box(0.5, 7, 0.5, 15, 0, 14, WOOD).box(0.2, 0.2, 8, 15, 6.6, 10, INK).box(0.3, 4, 2.6, 15, 2.8, 8.6, WHITE).box(0.3, 4, 2.6, 15, 2.8, 11.8, TEAL); person(k, 9, 14, WHITE, { wave: 1, ry: 0.4 });
  },
  // a lake cottage in the rain: a veranda, a barrel under the gutter, two people and one umbrella
  cottage(k) {
    k.box(24, 1.6, 17, 0, 0, 0, GREY).box(23, 10, 16, 0, 1.4, 0, 0xd8b45a); for (let x = -10; x <= 10; x += 2.5) k.box(0.4, 10, 16.4, x, 1.4, 0, 0xbd9743); for (const x of [-11.5, 11.5]) for (const z of [-8, 8]) k.box(1.2, 10.2, 1.2, x, 1.4, z, BIRCH);
    k.roof(21, 7.5, 27, 0, 11, 0, 0x3a4650, PI / 2); for (let x = -12; x <= 12; x += 3) k.roof(21.3, 7.7, 0.5, x, 11, 0, 0x2a343d, PI / 2); k.box(3, 8, 3, -6, 14, -2, 0x9a4a3a);
    windows(k, 6, 4.6, 8.1, 7, 5); windows(k, -6.5, 4.6, 8.1, 3.6, 5); windows(k, 11.6, 4.6, 0, 7, 5, true); windows(k, -11.6, 4.6, 0, 7, 5, true); k.box(3.8, 7.6, 0.8, -1, 1.6, 8.2, BIRCH);
    k.box(24, 0.9, 7, 0, 1, 11.5, WOOD); for (const x of [-11.5, -4, 4, 11.5]) k.box(0.7, 6.9, 0.7, x, 1.8, 14.6, BIRCH); k.box(26, 0.6, 9, 0, 9.4, 11.6, 0x3a4650, 0, 0, 0, 0.2); k.cyl(1.7, 1.5, 4, 14, 0, 7, 0x4d7f8c, 9); k.box(0.5, 9, 0.5, 13.2, 3.2, 8, STEEL);
    person(k, -14, 15, SUN, { ry: 0.3 }); person(k, -16.5, 15.5, TEAL); k.box(0.25, 6, 0.25, -15.2, 3, 15.2, INK).cone(4.4, 2.2, -15.2, 8, 15.2, RED, 8); spruceTub(k, 10, 18); k.box(5, 1.4, 11, 18, 0.2, 18, PLANK, 0.3).box(3.4, 0.4, 9, 18, 1.3, 18, INK, 0.3);
  },
  // a log cabin under more snow than cabin, with skis by the door and a path dug to it
  cabin(k) {
    for (let i = 0; i < 6; i++) { const y = 1.6 + i * 1.85; for (const z of [-8, 8]) k.cyl(1, 1, 27, 0, y - 12.6, z, i % 2 ? LOG : 0x855638, 7, 0, PI / 2); for (const x of [-11, 11]) k.cyl(1, 1, 20, x, y - 9.1, 0, i % 2 ? 0x855638 : LOG, 7, PI / 2); }
    k.box(21, 11, 15, 0, 0.6, 0, LOG).roof(20.5, 9, 26, 0, 11.8, 0, INK, PI / 2).roof(23, 10.4, 27.5, 0, 12.8, 0, SNOW, PI / 2); k.box(28, 1.8, 2.4, 0, 12.2, 11, SNOW).box(28, 1.8, 2.4, 0, 12.2, -11, SNOW); for (let x = -12; x <= 12; x += 2.4) k.geo(new T.ConeGeometry(0.4, 2.6 + (x * x % 3), 5), 0xbfe2f5, x, 11.2, 12, PI);
    k.box(3.6, 9, 3.6, 6, 18, -3, STEEL).box(4.6, 1.4, 4.6, 6, 27, -3, SNOW); windows(k, 5.5, 4, 9.1, 6.4, 5); windows(k, -6.5, 4.4, 9.1, 3.6, 4); windows(k, 12.1, 4.2, 0, 6, 5, true); windows(k, -12.1, 4.2, 0, 6, 5, true); k.box(4.4, 8, 0.9, -1, 0.6, 8.9, RED).ball(0.5, 0.4, 4.6, 9.6, GLOW);
    for (const x of [-10, -9]) k.box(0.6, 11, 0.4, x, 0, 10, x === -10 ? RED : SUN, 0, 0.06); k.ball(7, -16, 0, 4, SNOW, 0.5).ball(6, 16, 0, -4, SNOW, 0.5).ball(5, 14, 0, 11, SNOW, 0.45); k.cyl(0.6, 0.7, 5, -4.6, 0, 13, STEEL, 6).ball(1, -4.6, 5.6, 13, GLOW).cyl(0.6, 0.7, 5, 2.6, 0, 13, STEEL, 6).ball(1, 2.6, 5.6, 13, GLOW);
    k.ball(2.3, 10, 1.8, 17, WHITE).ball(1.7, 10, 4.8, 17, WHITE).ball(1.15, 10, 7, 17, WHITE).cone(0.35, 1.7, 10, 6.4, 18.2, SUN, 5).cyl(0.9, 0.9, 1.4, 10, 7.8, 17, INK, 8).cyl(1.5, 1.5, 0.3, 10, 7.8, 17, INK, 8); person(k, -9, 15, RED, { hat: TEAL, wave: 1 });
  },
};

const heartGeo = (s, d) => { const h = new T.Shape(); h.moveTo(0, -s); h.bezierCurveTo(-s * 1.75, s * 0.1, -s * 0.75, s * 1.3, 0, s * 0.42); h.bezierCurveTo(s * 0.75, s * 1.3, s * 1.75, s * 0.1, 0, -s); const g = new T.ExtrudeGeometry(h, { depth: d, bevelEnabled: false, curveSegments: 7 }); g.translate(0, 0, -d / 2); return g; };
export { heartGeo };

export function depot(k, w) {                                     // three bunkers, crates, shells standing in rows, a tower with nobody awake in it
  const top = w.cap ? SNOW : MOSS; k.box(92, 0.3, 74, 0, 0, 0, w.cap ? 0xd3dcea : 0xb9a582);
  for (const [i, x] of [-28, 0, 28].entries()) k.at(x, 0, -22, 0, () => { const h = new T.Shape(); h.absarc(0, 0, 11, 0, PI, false); const g = new T.ExtrudeGeometry(h, { depth: 24, bevelEnabled: false, curveSegments: 9 }); k.geo(g, top, 0, 0, -12); k.box(19, 9, 1.4, 0, 0, 12, STEEL).box(9, 7.4, 1, 0, 0, 12.6, i === 1 ? RED : GREY).box(0.5, 7.4, 1.4, 0, 0, 12.7, INK).box(3, 2.2, 1.2, 6.8, 5, 12.5, SUN); });
  for (const [x, z, n] of [[-30, 6, 4], [-16, 10, 3], [30, 4, 4], [17, 22, 3]]) for (let i = 0; i < n; i++) for (let j = 0; j <= (i + n) % 3; j++) { const a = x + (i % 2) * 6.4, b = z + (i >> 1) * 5.6; k.box(6, 3.6, 5, a, j * 3.7, b, i % 2 ? OLIVE : 0x7f8a58, 0.05 * i).box(6.2, 0.5, 5.2, a, j * 3.7 + 1.5, b, MOSS, 0.05 * i); if (w.cap && j === (i + n) % 3) k.box(6.2, 0.7, 5.2, a, j * 3.7 + 3.6, b, SNOW, 0.05 * i); }
  for (let i = 0; i < 15; i++) { const x = -4 + (i % 5) * 3, z = 6 + Math.floor(i / 5) * 4; k.cyl(1, 1, 5, x, 0.2, z, SUN, 8).cone(1, 2.4, x, 5.2, z, RED, 8).cyl(1.06, 1.06, 0.6, x, 1, z, INK, 8); }
  k.at(40, 0, 28, -0.6, () => { for (const x of [-3, 3]) for (const z of [-3, 3]) k.box(0.8, 17, 0.8, x, 0, z, WOOD); k.box(9, 0.8, 9, 0, 16, 0, PLANK).box(8, 4, 8, 0, 16.6, 0, OLIVE).roof(11, 4, 11, 0, 23.5, 0, w.cap ? SNOW : INK); for (const x of [-3.4, 3.4]) for (const z of [-3.4, 3.4]) k.box(0.5, 4, 0.5, x, 20, z, WOOD); person(k, 0, 0, MOSS, { y: 16.8, helmet: MOSS }); });
  for (let i = 0; i < 26; i++) { const a = i / 26, s = a < 0.31 ? [-46 + a / 0.31 * 92, -37] : a < 0.5 ? [46, -37 + (a - 0.31) / 0.19 * 74] : a < 0.81 ? [46 - (a - 0.5) / 0.31 * 92, 37] : [-46, 37 - (a - 0.81) / 0.19 * 74]; if (i === 16 || i === 17) continue; k.box(0.7, 6, 0.7, s[0], 0, s[1], GREY); }
  for (const y of [2.4, 4.8]) k.box(92, 0.22, 0.22, 0, y, -37, INK).box(0.22, 0.22, 74, 46, y, 0, INK).box(0.22, 0.22, 74, -46, y, 0, INK).box(30, 0.22, 0.22, 31, y, 37, INK).box(44, 0.22, 0.22, -24, y, 37, INK);
  k.at(-30, 0, 24, 0.5, () => { k.box(7, 6, 6, 0, 2, 7, OLIVE).box(6, 2.4, 0.6, 0, 4.8, 10, 0xbfe2f5).box(8, 7, 14, 0, 2.4, -4, MOSS).box(7.4, 1, 21, 0, 1.6, 0, INK); for (const x of [-3.6, 3.6]) for (const z of [-8, -3.5, 7]) k.geo(new T.CylinderGeometry(1.8, 1.8, 1.3, 9), INK, x, 1.8, z, 0, 0, PI / 2); });
}
export function camp(k, w) {                                      // tents in a ring, a fire, a flag, a sauna tent (of course), a truck
  const canvas = w.cap ? 0xe6edf8 : OLIVE, side = w.cap ? 0xc6d2e6 : MOSS; k.cyl(36, 38, 0.3, 0, 0, 0, w.cap ? 0xdbe4f2 : 0xc9b98e, 20);
  for (const [i, a] of [0.5, 1.6, 2.7, 3.9, 5.1].entries()) k.at(Math.cos(a) * 26, 0, Math.sin(a) * 26, -a - PI / 2, () => { k.roof(15, 10, 17, 0, 0, 0, i % 2 ? canvas : side).roof(5, 7, 17.4, 0, 0, 0, INK).box(0.5, 12, 0.5, 0, 0, 8.8, WOOD).box(0.5, 12, 0.5, 0, 0, -8.8, WOOD); for (const x of [-9.4, 9.4]) for (const z of [-7, 7]) k.box(0.4, 1.8, 0.4, x, 0, z, WOOD); if (w.cap) k.roof(8, 5.6, 17.6, 0, 5, 0, SNOW); });
  for (let i = 0; i < 6; i++) k.cyl(0.5, 0.5, 6, Math.cos(i) * 1.4, 0, Math.sin(i) * 1.4, LOG, 5, Math.sin(i) * 0.6, Math.cos(i) * -0.6); k.cone(2, 5, 0, 0.5, 0, SUN, 6).cone(1.2, 6.6, 0.4, 0.5, 0.3, RED, 5); for (const [x, z, r] of [[-7, 2, 1.4], [7, -1, -1.4], [1, -8, 0], [-3, 8, 3]]) { person(k, x, z, i2(x, w), { ry: r, helmet: x > 0 ? canvas : null, hat: x < 0 ? TEAL : null }); } k.cyl(1.2, 1.2, 8, 0, -3.4, -10, WOOD, 7, 0, PI / 2);
  k.cyl(0.4, 0.6, 32, 12, 0, 12, WHITE, 6).box(12, 7.4, 0.3, 18, 23.5, 12, 0x1d4fa0).geo(star(3.2), WHITE, 18, 27.2, 11.6);
  k.at(-14, 0, 14, 0.8, () => { k.cyl(3, 4, 3, 0, 0, 0, GREY, 8).cyl(0.7, 0.7, 9, 0, 3, 0, STEEL, 6); }); k.at(24, 0, 41, 1.7, () => { k.box(7, 4, 13, 0, 2, 0, canvas).box(6.4, 3.6, 6, 0, 6, -1, side).box(6, 2.2, 0.5, 0, 6.6, 2, 0xbfe2f5); for (const x of [-3.4, 3.4]) for (const z of [-4, 4]) k.geo(new T.CylinderGeometry(1.9, 1.9, 1.4, 9), INK, x, 1.9, z, 0, 0, PI / 2); });
  k.at(-32, 0, -6, 1.2, () => { k.cyl(4.4, 5, 7, 0, 0, 0, canvas, 8).cone(6, 4, 0, 7, 0, side, 8).cyl(0.6, 0.6, 7, 2, 7, 0, GREY, 6); });
}
const star = (s) => { const h = new T.Shape(); for (let i = 0; i < 8; i++) { const a = i * PI / 4, l = i % 2 ? s * 0.28 : s; h.lineTo(Math.sin(a) * l, Math.cos(a) * l); } return new T.ExtrudeGeometry(h, { depth: 0.8, bevelEnabled: false }); };
const i2 = (x, w) => (x === 1 ? SUN : w.cap ? 0xd2dcec : MOSS);
/** the dish on the camp's truck: turned by world.js */
export const dish = () => { const k = kit(); k.geo(new T.CylinderGeometry(6.4, 1.6, 2.4, 12, 1, false), WHITE, 0, 0, 1.2, PI / 2).cone(0.6, 4, 0, -2, 3, RED, 6).box(1.4, 3.4, 1.4, 0, -3.2, -0.6, STEEL); return k.done(); };

export function boat(k) {                                         // one man, one rod, one thermos
  const h = new T.Shape(); h.moveTo(0, 13); h.quadraticCurveTo(6.4, 6, 5.4, -10); h.lineTo(-5.4, -10); h.quadraticCurveTo(-6.4, 6, 0, 13); k.geo(new T.ExtrudeGeometry(h, { depth: 4, bevelEnabled: false }), BIRCH, 0, 3.4, 0, PI / 2); k.geo(new T.ExtrudeGeometry(h, { depth: 1.2, bevelEnabled: false }), RED, 0, 4.4, 0, PI / 2); const inn = new T.CircleGeometry(4.6, 14); inn.scale(0.92, 1.9, 1); k.geo(inn, LOG, 0, 4.46, 0, -PI / 2); for (const z of [-4, 3]) k.box(9.4, 0.7, 2.2, 0, 4.4, z, PLANK);
  k.at(0, 4.6, -3, 0, () => { k.box(2.6, 1.4, 3, 0, 0, 0.8, INK).box(3, 3.6, 2, 0, 1, 0, SUN).ball(1.3, 0, 5.8, 0, SKIN).cyl(2.4, 2.4, 0.4, 0, 6.3, 0, 0x4f8069, 9).cyl(1.3, 1.4, 1.4, 0, 6.5, 0, 0x4f8069, 8).box(1.6, 1.2, 0.6, 0, 4.6, 1.1, WHITE); }); k.geo(new T.CylinderGeometry(0.12, 0.25, 17, 5), INK, 4.5, 11, 5, 0.9, 0, -0.35); k.cyl(0.9, 0.9, 2.4, -2.6, 4.8, 3, TEAL, 7).box(3, 2.2, 2.4, 2.4, 4.6, -7.4, 0x7f8a58); k.box(1, 0.3, 15, -6.8, 4.6, 0, PLANK, 0.35).box(1, 0.3, 15, 6.8, 4.6, 0, PLANK, -0.35); k.box(2, 4.6, 2, 0, 2.6, -11, INK);
}
export function ice(k) {                                          // the same man in January
  k.cyl(15, 15, 0.3, 0, 0, 0, 0xc6e2f2, 14).cyl(3.4, 3.4, 0.5, 0, 0.1, 7, 0x16365a, 12); for (let i = 0; i < 9; i++) k.ball(1.1, Math.cos(i * 0.7) * 4.4, 0.4, 7 + Math.sin(i * 0.7) * 4.4, SNOW, 0.6);
  k.box(4.4, 3.4, 4, 0, 0, -2, WOOD); k.at(0, 3, -2, 0, () => { k.box(2.8, 1.6, 4, 0, 0, 1, INK).box(3.4, 3.8, 2.4, 0, 1, 0, RED).ball(1.35, 0, 6, 0, SKIN).ball(1.7, 0, 6.8, -0.1, WHITE, 0.7).box(4, 1.4, 1, 0, 5.4, -0.4, WHITE); }); k.geo(new T.CylinderGeometry(0.12, 0.2, 7, 5), INK, 1.6, 6, 3.4, 1.1); k.geo(new T.CylinderGeometry(0.06, 0.06, 6, 4), INK, 1.6, 3.2, 6.6);
  k.at(-11, 0, -6, 0.5, () => { k.roof(9, 9, 9, 0, 0, 0, 0xff8a3d).roof(3, 6, 9.3, 0, 0, 0, INK); }); k.at(11, 0, -3, -0.3, () => { k.box(4, 2.6, 9, 0, 1, 0, TEAL).box(3.4, 1.4, 4, 0, 3.4, -1.6, INK).box(3.6, 2.4, 0.5, 0, 3.4, 3, 0xbfe2f5, 0, 0, 0, -0.4).box(5, 0.8, 11, 0, 0, 0, INK).box(1.2, 0.6, 5, 0, 0.2, 6, RED); }); for (const x of [-6, -4.4]) k.geo(new T.ConeGeometry(0.9, 3.4, 5), 0x7f98a8, x, 0.7, 8, PI / 2, x);
}

// ── the small things there are many of ──
export function house(k, w) { k.box(12, 7, 9, 0, 0, 0, WHITE).roof(11.5, 5, 13.4, 0, 7, 0, w.cap ? SNOW : 0x4a3f45, PI / 2).box(1.8, 4, 1.8, 3, 9, 0, GREY).box(2.4, 4.6, 0.5, -3, 0, 4.5, INK).box(3, 2.4, 0.5, 2.4, 2.6, 4.5, GLOW, 0, 0, 0.4).box(0.5, 2.4, 3.4, 6, 2.6, 0, GLOW, 0, 0, 0.4).box(0.5, 2.4, 3.4, -6, 2.6, 0, GLOW, 0, 0, 0.4); }
export function car(k) { k.box(4.4, 2, 9, 0, 0.8, 0, WHITE).box(3.8, 1.8, 4.6, 0, 2.7, -0.4, 0x2c3a46).box(3.9, 0.4, 4.4, 0, 4.4, -0.4, WHITE).box(3.4, 0.7, 0.3, 0, 1.6, 4.5, GLOW, 0, 0, 1).box(3.4, 0.6, 0.3, 0, 1.6, -4.5, 0xff4a3a, 0, 0, 0.6); for (const x of [-2.1, 2.1]) for (const z of [-2.8, 2.8]) k.geo(new T.CylinderGeometry(1, 1, 0.7, 8), INK, x, 1, z, 0, 0, PI / 2); }
export function moose(k) { k.box(3.4, 4, 7.6, 0, 5, 0, 0x5a4030).box(2.6, 3.4, 3, 0, 7, 4, 0x5a4030).box(1.8, 2, 4.4, 0, 8.6, 6.2, 0x6b4c39).box(1.4, 1.3, 1.2, 0, 7.8, 8, 0x3d2b20); for (const x of [-1.2, 1.2]) for (const z of [-3, 3]) k.box(0.8, 5.2, 0.8, x, 0, z, 0xb7a692); for (const s of [-1, 1]) { k.box(4, 0.6, 2.4, s * 2.8, 11.4, 5, PLANK, 0, s * 0.35); for (const z of [4, 5, 6]) k.box(0.5, 2, 0.5, s * 4.4, 12, z, PLANK); } }
export function pole(k) { k.box(0.7, 15, 0.7, 0, 0, 0, LOG).box(7, 0.6, 0.6, 0, 13, 0, LOG); for (const x of [-3, 3]) k.box(0.5, 1, 0.5, x, 13.6, 0, WHITE); }
export function ferry(k, w) { const h = new T.Shape(); h.moveTo(0, 60); h.quadraticCurveTo(13, 42, 13, 10); h.lineTo(12, -52); h.lineTo(-12, -52); h.lineTo(-13, 10); h.quadraticCurveTo(-13, 42, 0, 60); const hull = (d, y, c) => k.geo(new T.ExtrudeGeometry(h, { depth: d, bevelEnabled: false }), c, 0, y, 0, PI / 2); hull(5, 5, RED); hull(6, 11, WHITE); k.box(22, 6, 78, 0, 11, -8, WHITE).box(20, 5, 64, 0, 17, -10, WHITE).box(22, 4, 10, 0, 22, 18, WHITE); for (const [y, l] of [[13, 74], [19, 60]]) k.box(22.4, 1.8, l, 0, y, -9, w.cap ? GLOW : 0x2c4a5c); k.box(8, 9, 11, 0, 22, -24, RED).box(8.3, 2, 11.3, 0, 27, -24, INK).geo(heartGeo(3, 1), PALE, 4.3, 26, -24, 0, PI / 2); }
