// made/station.js — Dot's hill. The big mast, in lengths that bolt together (js/mast.js
// stacks them, and later takes them apart again); the landings and ladders up the side of
// it; the box at the top; the telephones along the road; and the table she has sat at for
// forty years, with everything on it that a voice needs to get out of a valley.
import * as THREE from 'three';
import { K, F, make } from './kit.js';
import { C } from './town.js';

const PI = Math.PI, v = (x, y, z) => new THREE.Vector3(x, y, z);
/** the mast: how tall one length is, how wide it is at the foot, and how much narrower each length is than the one under it, once it narrows */
export const LEN = 4.3, WIDE = 1.5, THIN = 0.8945, PLAIN = 5, COUNT = 14, UP = LEN / 2, DEEP = 1.5;
const RED = 0xb23a22, BONE = 0xd9cfba;
const bar = (m, a, b, w, d = w, o = {}) => { const A = v(...a), B = v(...b), q = new THREE.Quaternion().setFromUnitVectors(v(0, 1, 0), B.clone().sub(A).normalize()), e = new THREE.Euler().setFromQuaternion(q); m.at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, [e.x, e.y, e.z], () => m.box(0, 0, 0, w, A.distanceTo(B), d, { skip: 'yY', ...o })); };

/** one length of it: four legs of angle iron, two rows of crosses, plates and bolts where they meet; and up the south side the boards the cable runs on, which one day are a road */
const length = (hex, r) => make((m) => {
  m.r = 71; const w = (y) => WIDE * (1 + (r - 1) * y / LEN), P = [[-1, -1], [1, -1], [1, 1], [-1, 1]], at = (i, y) => { const [x, z] = P[(i + 4) % 4], k = w(y); return [x * k, y, z * k]; }, paint = (o = {}) => m.use(K.PAINT, hex, { fl: F.WEEP, wear: 0.62, foot: 0, ...o });
  for (let i = 0; i < 4; i++) {
    paint({ fl: F.WEEP | F.RIVET }); const [sx, sz] = P[i], a = at(i, 0), b = at(i, LEN); bar(m, [a[0] - sx * 0.07, 0, a[2]], [b[0] - sx * 0.07, LEN, b[2]], 0.17, 0.022); bar(m, [a[0], 0, a[2] - sz * 0.07], [b[0], LEN, b[2] - sz * 0.07], 0.022, 0.17);
    for (let h = 0; h < 2; h++) { const y0 = h * LEN / 2, y1 = y0 + LEN / 2; paint({ wear: 0.7 }); bar(m, at(i, y0 + 0.06), at(i + 1, y1 - 0.06), 0.065, 0.02); bar(m, at(i + 1, y0 + 0.06), at(i, y1 - 0.06), 0.02, 0.065); bar(m, at(i, y1), at(i + 1, y1), 0.085, 0.05);
      const [x, , z] = at(i, y1); m.use(K.METAL, C.iron, { fl: F.RIVET, wear: 0.7, foot: 0 }); m.box(x - sx * 0.12, y1, z + sz * 0.014, 0.30, 0.26, 0.018); m.box(x + sx * 0.014, y1, z - sz * 0.12, 0.018, 0.26, 0.30); }
    m.use(K.METAL, C.iron, { fl: F.RIVET, wear: 0.8, foot: 0 }); m.box(a[0] - sx * 0.08, 0.02, a[2] - sz * 0.08, 0.30, 0.05, 0.30);
  }
  // the boards, and the cables beside them
  const face = (x, y, o) => [x, y, -w(y) - o], half = (y) => Math.min(0.86, w(y) * 0.92); m.use(K.WOOD, C.grey, { fl: F.NAIL, foot: 0 });
  for (let i = 0; i < 9; i++) { const y = (i + 0.5) * LEN / 9 + (m.rnd() - 0.5) * 0.03, h = half(y) + (m.rnd() - 0.5) * 0.08, t = Math.atan2(w(LEN) - w(0), LEN); m.box(...face((m.rnd() - 0.5) * 0.05, y, 0.075), h * 2, LEN / 9 - 0.045, 0.05, { r: [t, 0, (m.rnd() - 0.5) * 0.02], grain: 'x' }); }
  m.use(K.METAL, C.iron, { wear: 0.6, foot: 0 }); for (const s of [-1, 1]) bar(m, face(s * half(0) * 0.8, 0, 0.02), face(s * half(LEN) * 0.8, LEN, 0.02), 0.05, 0.05);
  m.use(K.RUBBER, C.black, { foot: 0 }); for (const x of [-0.30, -0.22, 0.05]) m.tube([face(x, 0, -0.04), face(x + 0.03, LEN * 0.4, -0.07), face(x - 0.02, LEN * 0.7, -0.03), face(x, LEN, -0.04)], 0.024, 6, { caps: false });
});
/** a landing: an iron grating along one side and round the corner, a rail to lean on, a ladder up to it. x along the side, z out from the mast; hole: some of the floor is gone */
const landing = (hole) => make((m) => {
  m.r = 37; const x0 = -WIDE, x1 = WIDE + DEEP, W = x1 - x0; m.use(K.METAL, 0x6e6257, { wear: 0.85, foot: 0 });
  for (let i = 0; i < 30; i++) { const x = x0 + (i + 0.5) * W / 30; if (hole && x > hole[0] && x < hole[1]) continue; m.box(x, -0.03, DEEP / 2, 0.026, 0.055, DEEP - 0.06, { skip: 'y' }); } for (const z of [0.25, 0.55, 0.85, 1.15]) { if (hole) { m.box((x0 + hole[0]) / 2, -0.035, z, hole[0] - x0, 0.03, 0.014); m.box((hole[1] + x1) / 2, -0.035, z, x1 - hole[1], 0.03, 0.014); } else m.box((x0 + x1) / 2, -0.035, z, W, 0.03, 0.014); }
  m.use(K.PAINT, 0xc08a2e, { fl: F.WEEP, wear: 0.72, foot: 0 }); for (const z of [0.03, DEEP - 0.03]) m.box((x0 + x1) / 2, -0.06, z, W, 0.13, 0.05); for (const x of [x0 + 0.03, x1 - 0.03]) m.box(x, -0.06, DEEP / 2, 0.05, 0.13, DEEP);
  for (const x of [x0 + 0.5, 0.2, WIDE]) bar(m, [x, -0.08, DEEP - 0.1], [x, -1.0, 0.02], 0.05);
  // the rail: along the outside and round the end
  const post = (x, z) => m.box(x, 0.5, z, 0.045, 1.0, 0.045); for (const x of [x0 + 0.03, x0 + W / 3, x0 + W * 2 / 3, x1 - 0.03]) post(x, DEEP - 0.03); post(x1 - 0.03, 0.05); for (const y of [0.52, 1.0]) { m.tube([[x0, y, DEEP - 0.03], [x0 + W / 3, y - 0.012, DEEP - 0.02], [x0 + W * 2 / 3, y + 0.008, DEEP - 0.035], [x1 - 0.03, y, DEEP - 0.03]], 0.022, 7); m.box(x1 - 0.03, y, DEEP / 2, 0.04, 0.04, DEEP - 0.08); }
  // the ladder at the near end, up from the landing before
  m.use(K.PAINT, 0xc8b48a, { fl: F.WEEP, wear: 0.7, foot: 0 }); for (const z of [0.16, 1.32]) m.box(x0 - 0.05, -UP / 2 + 0.36, z, 0.05, UP + 0.80, 0.06); m.use(K.METAL, 0x8d8478, { wear: 0.6, foot: 0 }); for (let i = 0; i < 7; i++) m.cyl(x0 - 0.05, -UP + 0.28 + i * 0.29, 0.16, 0.019, 0.019, 1.16, 7, { axis: 'z' });
});
export const big = {
  red: () => length(RED, 1), bone: () => length(BONE, 1), redthin: () => length(RED, THIN), bonethin: () => length(BONE, THIN), landing: () => landing(null), broken: () => landing([-0.15, 1.35]),
  // what stands on the very top
  crown: () => make((m) => { m.use(K.METAL, C.galv, { wear: 0.5, foot: 0 }); m.cyl(0, 0, 0, 0.09, 0.05, 5.2, 10); for (let i = 0; i < 8; i++) { const h = 0.9 + 0.55 * i, s = 1.5 - 0.13 * i; m.box(0, h, 0, s * 2, 0.045, 0.045); for (const q of [-1, 1]) m.cyl(q * s, h - 0.05, 0, 0.05, 0.05, 0.1, 8); } m.use(K.LIT, 0xff2a10, { glow: 5, foot: 0, dust: 0 }); m.lathe(0, 5.35, 0, [[0.14, -0.2], [0.22, -0.12], [0.23, 0.05], [0.15, 0.18], [0, 0.23]], 14); }),
  // four feet of concrete with bolts in them
  foot: () => make((m) => { m.use(K.STONE, 0xa09383, { foot: 0.5 }); m.box(0, 0.1, 0, 1.15, 0.7, 1.15, { taper: [0.78, 0.78], skip: 'y' }); m.use(K.METAL, C.iron, { wear: 0.8, foot: 0 }); m.box(0, 0.47, 0, 0.62, 0.05, 0.62); for (const x of [-1, 1]) for (const z of [-1, 1]) m.cyl(x * 0.24, 0.49, z * 0.24, 0.03, 0.03, 0.12, 6); }),
  // the box the wires of the whole valley come in to; its door hangs open
  box: () => make((m) => {
    m.r = 19; m.use(K.PAINT, 0x5d6b4c, { fl: F.RIVET | F.WEEP, wear: 0.5, foot: 0 }); m.box(0, 1.15, 0, 0.92, 1.25, 0.06); for (const x of [-0.45, 0.45]) m.box(x, 1.15, 0.17, 0.03, 1.25, 0.34); for (const y of [0.54, 1.76]) m.box(0, y, 0.17, 0.92, 0.03, 0.34); m.at(-0.46, 1.15, 0.34, [0, -2.0, 0], () => m.box(0.45, 0, 0, 0.9, 1.22, 0.025));
    for (let i = 0; i < 3; i++) for (let j = 0; j < 6; j++) { m.use(K.CHROME, C.brass, { foot: 0 }); m.cyl(-0.33 + j * 0.13, 1.58 - i * 0.16, 0.03, 0.026, 0.026, 0.05, 10, { axis: 'z' }); if ((i * 5 + j * 3) % 4) { m.use(K.RUBBER, [0x8e2015, 0x20201e, 0xb98a35][(i + j) % 3], { foot: 0 }); const x = -0.33 + j * 0.13, y = 1.58 - i * 0.16; m.tube([[x, y, 0.08], [x + 0.03, y - 0.12, 0.2], [x * 0.7, y - 0.35, 0.18], [x * 0.5, 0.62, 0.1]], 0.012, 5); } }
    m.use(K.WOOD, 0x6b4a2c, { foot: 0 }); m.box(0, 0.70, 0.18, 0.78, 0.04, 0.30); m.use(K.LIT, 0xffc070, { glow: 2.2, foot: 0, dust: 0 }); m.lathe(0.33, 1.02, 0.1, [[0.0, 0.06], [0.035, 0.05], [0.04, 0]].reverse(), 12, { axis: 'z' }); m.use(K.CHROME, 0xa39a8a, { foot: 0 }); m.box(0.30, 0.86, 0.06, 0.10, 0.14, 0.05); }),
  // a telephone on a pole, in a box with a roof on
  phone: () => make((m) => {
    m.r = 23; m.use(K.WOOD, C.tar, { foot: 0.5 }); m.box(0, 0.9, 0, 0.13, 2.0, 0.13); m.use(K.PAINT, 0x2f6d72, { fl: F.WEEP, wear: 0.6, foot: 0 }); m.box(0, 1.42, 0.09, 0.44, 0.60, 0.04); for (const x of [-0.21, 0.21]) m.box(x, 1.42, 0.22, 0.025, 0.60, 0.28); m.box(0, 1.13, 0.22, 0.44, 0.025, 0.28); m.at(0, 1.76, 0.22, [0.22, 0, 0], () => m.box(0, 0, 0, 0.56, 0.03, 0.42));
    m.use(K.RUBBER, C.black, { foot: 0 }); m.box(0, 1.42, 0.17, 0.20, 0.26, 0.11, { taper: [0.8, 0.7] }); m.tube([[-0.13, 1.58, 0.27], [-0.10, 1.61, 0.28], [0.10, 1.61, 0.28], [0.13, 1.58, 0.27]], 0.019, 8); for (const x of [-0.13, 0.13]) m.cyl(x, 1.53, 0.275, 0.036, 0.030, 0.05, 12); m.tube([[-0.13, 1.53, 0.27], [-0.17, 1.30, 0.27], [-0.06, 1.20, 0.26], [0.02, 1.30, 0.20]], 0.009, 5); m.use(K.CHROME, C.brass, { foot: 0 }); m.lathe(0, 1.40, 0.215, [[0, 0.014], [0.045, 0.014], [0.052, 0]].reverse(), 16, { axis: 'z' });
    m.use(K.METAL, C.iron, { foot: 0 }); m.tube([[0, 1.72, 0.05], [0.05, 2.1, 0.02], [0.02, 2.5, 0]], 0.012, 5); }),
  // what comes out of the poles: a horn as long as an arm
  speaker: () => make((m) => { m.use(K.METAL, C.iron, { foot: 0 }); m.box(0, 0, -0.16, 0.10, 0.30, 0.10); m.use(K.PAINT, 0xb08a3a, { fl: F.WEEP, wear: 0.62, foot: 0 }); const o = [[0.06, -0.12], [0.075, 0.05], [0.12, 0.28], [0.22, 0.48], [0.38, 0.62], [0.40, 0.63]]; m.lathe(0, 0, 0, o, 18, { axis: 'z' }); m.use(K.PAINT, 0x3a2b20, { wear: 0.4, foot: 0 }); m.lathe(0, 0, 0, [[0.38, 0.62], [0.21, 0.47], [0.11, 0.27], [0, 0.10]], 18, { axis: 'z' }); m.use(K.METAL, C.black, { foot: 0 }); m.cyl(0, 0, -0.30, 0.10, 0.10, 0.2, 14, { axis: 'z' }); }),
};
export const dots = {
  // the table: a door on two filing cabinets, and forty years of wireless on it. She sits at z -0.9 and looks along +z, out of the window
  table: (S) => make((m) => {
    m.r = 41; m.use(K.PAINTWOOD, 0x7f9a86, { wear: 0.55, foot: 0.02 }); m.box(0, 0.76, 0, 2.3, 0.05, 0.82, { grain: 'x' }); m.use(K.PAINT, 0x586049, { fl: F.WEEP, wear: 0.45, foot: 0.1 }); for (const x of [-0.92, 0.92]) { m.box(x, 0.37, 0.02, 0.42, 0.72, 0.62); for (let i = 0; i < 3; i++) { m.box(x, 0.62 - i * 0.23, -0.30, 0.38, 0.21, 0.02); } } m.use(K.CHROME, 0xa39a8a, { foot: 0 }); for (const x of [-0.92, 0.92]) for (let i = 0; i < 3; i++) m.box(x, 0.65 - i * 0.23, -0.32, 0.12, 0.02, 0.02);
    m.at(0.72, 0, 0.02, [0, 0.42, 0], () => { m.at(-0.12, 0, 0, [0, 0, 0], () => {
    // the set: walnut, a lit dial as wide as a loaf, five knobs
    m.use(K.WOOD, 0x6a3a1c, { foot: 0 }); m.box(0.12, 1.04, 0.20, 0.86, 0.50, 0.34); m.box(0.12, 1.30, 0.20, 0.92, 0.035, 0.40); m.use(K.CLOTH, 0x8b6f45, { foot: 0 }); m.box(-0.13, 1.12, 0.02, 0.30, 0.26, 0.015); m.use(K.LIT, 0xffb85c, { glow: 1.5, foot: 0, dust: 0 }); m.quad(v(0.50, 1.02, 0.025), v(0.08, 1.02, 0.025), v(0.08, 1.24, 0.025), v(0.50, 1.24, 0.025), { print: S.radio }); m.use(K.CHROME, C.brass, { foot: 0 }); m.box(0.29, 1.255, 0.02, 0.45, 0.018, 0.03); m.box(0.29, 1.005, 0.02, 0.45, 0.018, 0.03);
    m.use(K.RUBBER, 0x1b1512, { foot: 0 }); for (let i = 0; i < 5; i++) m.lathe(-0.22 + i * 0.17, 0.89, 0.03, [[0.034, 0], [0.032, 0.03], [0.022, 0.036], [0, 0.036]], 16, { axis: "z" });
    }); m.at(-0.84, 0.545, 0, [0, 0, 0], () => {
    // needles that swing when she talks, in a grey box
    m.use(K.PAINT, 0x6b7068, { fl: F.RIVET, wear: 0.4, foot: 0 }); m.box(0.84, 0.98, 0.20, 0.50, 0.36, 0.26); for (let i = 0; i < 2; i++) { m.use(K.LIT, 0xffe0a0, { glow: 1.3, foot: 0, dust: 0 }); m.at(0.73 + i * 0.23, 1.08, 0.005, [0, PI, 0], () => m.dial(0, 0, 0, 0.088, 18, S.gauge)); m.use(K.CHROME, 0x8f857a, { foot: 0 }); m.at(0.73 + i * 0.23, 1.08, 0.01, [0, PI, 0], () => m.lathe(0, 0, -0.01, [[0.086, 0.012], [0.095, 0.022], [0.104, 0.014], [0.105, 0]].reverse(), 18, { axis: 'z' })); }
    for (let i = 0; i < 5; i++) { m.use(K.LIT, i === 1 ? 0xff4020 : i === 3 ? 0x60ff80 : 0xffa040, { glow: 2, foot: 0, dust: 0 }); m.cyl(0.68 + i * 0.08, 0.88, 0.0, 0.012, 0.010, 0.02, 8, { axis: 'z' }); }
    // valves with the lid off, because they get hot
    for (let i = 0; i < 4; i++) { m.use(K.LIT, 0xff8a30, { glow: 1.6, foot: 0, dust: 0 }); m.lathe(0.68 + i * 0.105, 1.21, 0.2, [[0.030, 0], [0.034, 0.06], [0.028, 0.10], [0.0, 0.125]], 12); }
    }); });
    // what is on it besides: a cup, a tin of pencils, papers, a lamp with a green shade, a cactus in a can
    m.use(K.ENAMEL, 0x9fb7b4, { foot: 0 }); m.lathe(-0.30, 0.785, -0.22, [[0.036, 0], [0.042, 0.02], [0.043, 0.085], [0.038, 0.085], [0.036, 0.02], [0, 0.015]], 16); m.tube([[-0.345, 0.85, -0.22], [-0.375, 0.845, -0.22], [-0.375, 0.81, -0.22], [-0.343, 0.80, -0.22]], 0.006, 6);
    m.use(K.CLOTH, 0xd8ccac, { foot: 0 }); for (let i = 0; i < 7; i++) m.box(-0.02 + (m.rnd() - 0.5) * 0.3, 0.788 + i * 0.002, -0.24 + (m.rnd() - 0.5) * 0.14, 0.21, 0.0015, 0.28, { r: [0, (m.rnd() - 0.5) * 1.1, 0] });
    m.use(K.METAL, C.tin, { foot: 0 }); m.cyl(-0.95, 0.785, 0.16, 0.055, 0.055, 0.13, 14); m.use(K.PLAIN, 0x5f7d46, { foot: 0 }); m.lathe(-0.95, 0.90, 0.16, [[0.03, 0], [0.05, 0.05], [0.048, 0.12], [0.03, 0.17], [0, 0.185]], 10); m.use(K.CHROME, C.brass, { foot: 0 }); m.cyl(-0.68, 0.785, 0.24, 0.075, 0.07, 0.02, 18); m.tube([[-0.68, 0.79, 0.24], [-0.68, 1.12, 0.25], [-0.65, 1.2, 0.18], [-0.60, 1.21, 0.08]], 0.010, 8); m.use(K.ENAMEL, 0x2f6b4e, { foot: 0 }); m.lathe(-0.59, 1.10, 0.05, [[0.13, 0], [0.12, 0.03], [0.06, 0.09], [0.02, 0.11], [0, 0.11]], 20); m.use(K.LIT, 0xffd9a0, { glow: 3.4, foot: 0, dust: 0 }); m.lathe(-0.59, 1.09, 0.05, [[0, -0.02], [0.03, 0], [0.028, 0.03], [0, 0.05]], 12); }),
  // the thing itself, on a sprung arm: chrome, ribbed, as big as a fist
  mike: () => make((m) => { m.use(K.CHROME, 0xc9c2b4, { foot: 0 }); m.cyl(0, 0, 0, 0.085, 0.075, 0.022, 20); m.cyl(0, 0.02, 0, 0.011, 0.010, 0.24, 10); m.use(K.METAL, C.black, { foot: 0 }); m.lathe(0, 0.27, 0, [[0.030, 0], [0.043, 0.03], [0.045, 0.09], [0.036, 0.125], [0, 0.138]], 18); m.use(K.CHROME, 0xd8d2c4, { foot: 0 }); for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2; m.tube([[Math.sin(a) * 0.034, 0.272, Math.cos(a) * 0.034], [Math.sin(a) * 0.050, 0.31, Math.cos(a) * 0.050], [Math.sin(a) * 0.049, 0.36, Math.cos(a) * 0.049], [Math.sin(a) * 0.024, 0.405, Math.cos(a) * 0.024]], 0.0052, 6, { caps: false }); } m.lathe(0, 0.325, 0, [[0.051, 0], [0.054, 0.007], [0.051, 0.014]], 20); }),
  // a car seat on a swivel, mended with tape
  seat: () => make((m) => { m.r = 13; m.use(K.CHROME, 0x9a9184, { foot: 0.02 }); for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; bar(m, [0, 0.12, 0], [Math.sin(a) * 0.30, 0.05, Math.cos(a) * 0.30], 0.035, 0.045); m.cyl(Math.sin(a) * 0.30, 0, Math.cos(a) * 0.30, 0.03, 0.03, 0.05, 10); } m.cyl(0, 0.1, 0, 0.03, 0.03, 0.26, 12); let k = m.n; m.use(K.CLOTH, 0x8c2f22, { foot: 0 }); m.box(0, 0.41, 0.0, 0.52, 0.11, 0.50, { taper: [0.94, 0.94] }); m.at(0, 0.72, -0.25, [-0.16, 0, 0], () => m.box(0, 0, 0, 0.50, 0.56, 0.10)); m.soft(k, 100); m.use(K.CLOTH, 0xb8b4a6, { foot: 0 }); m.box(0.11, 0.469, 0.05, 0.07, 0.004, 0.36, { r: [0, 0.2, 0] }); }),
  // two wheels of tape on a box with a handle: two hours of her
  machine: () => make((m) => { m.r = 29; m.use(K.PAINT, 0x4c6a70, { wear: 0.45, foot: 0 }); m.box(0, 0.10, 0, 0.42, 0.20, 0.32); m.use(K.CHROME, 0xb0a48e, { foot: 0 }); m.box(0, 0.205, 0, 0.40, 0.012, 0.30); m.tube([[-0.15, 0.13, -0.165], [-0.15, 0.13, -0.21], [0.15, 0.13, -0.21], [0.15, 0.13, -0.165]], 0.011, 7); m.use(K.LIT, 0xff4020, { glow: 2, foot: 0, dust: 0 }); m.cyl(0.0, 0.21, 0.12, 0.010, 0.008, 0.012, 8); m.use(K.RUBBER, 0xd8ccac, { foot: 0 }); for (let i = 0; i < 4; i++) m.box(-0.08 + i * 0.05, 0.217, -0.12, 0.036, 0.02, 0.03); }),
  // one wheel of it, drawn about its own middle
  reel: () => make((m) => { m.use(K.CHROME, 0xcfc8ba, { foot: 0 }); for (const y of [0, 0.022]) for (let i = 0; i < 3; i++) { const a = i / 3 * PI * 2; m.at(0, y, 0, [0, a, 0], () => m.box(0, 0, 0.045, 0.030, 0.002, 0.07)); } m.lathe(0, 0, 0, [[0.082, 0], [0.084, 0.001], [0.084, 0.003], [0.080, 0.003]], 24); m.lathe(0, 0.021, 0, [[0.082, 0], [0.084, 0.001], [0.084, 0.003], [0.080, 0.003]], 24); m.cyl(0, 0, 0, 0.018, 0.018, 0.03, 12); m.use(K.RUBBER, 0x4a2a18, { foot: 0 }); m.cyl(0, 0.003, 0, 0.062, 0.062, 0.018, 24); }),
};
