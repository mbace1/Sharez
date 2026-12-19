// level.js — the run from the dead truck (A) to the mast at Kelso Wells (B), as
// data. +Z is north, the way to go; X is across the valley. Heights are filled
// in by world.js from the sand's base level.

import { MASK } from './sand.js';

export const BOUNDS = { x: 54, z0: -24, z1: 436 };
export const GOAL = { x: 3, z: 424 };

// Shelves: low sandstone terraces (the mesa model squashed to 0.96 m). Safe
// ground, with still sand around them. `cp` makes one a checkpoint.
export const SHELVES = [
  { id: 'A', x: 0, z: 0, sx: 1.15, sz: 1.1, rot: 0.2, cp: [0, -1], name: 'THE BREAKDOWN' },
  { id: 'B', x: -4, z: 80, sx: 0.95, sz: 0.95, rot: -0.15, cp: [-1, 76], name: 'LINE SHACK' },
  { id: 'C', x: 3, z: 184, sx: 1.25, sz: 1.1, rot: 0.1, cp: [2, 180], name: 'DRY FORK' },
  { id: 'D', x: 0, z: 283.5, sx: 0.95, sz: 0.85, rot: 0.05, cp: [0, 282], name: 'THE FIN' },
  { id: 'E', x: 0, z: 311, sx: 1.0, sz: 0.95, rot: -0.1, cp: [0, 311], name: 'NORTH BANK' },
  { id: 'F', x: -2, z: 407, sx: 1.5, sz: 1.25, rot: 0.08, cp: [0, 404], name: 'KELSO WELLS' },
  { id: 'G', x: 3, z: 424, sx: 1.2, sz: 1.0, rot: -0.2 },
];

// The ledge: a tall mesa lying north-south across the quicksand of the Drift.
// Too high to climb from bare sand; a dune has to lift you.
export const LEDGE = { x: 0, z: 232, sx: 1.6, sy: 0.8, sz: 0.8, rot: Math.PI / 2 };

// The fin: stands on the south bank of the trench until someone breaks it.
export const FIN = { x: 0, z: 292.2 };

// Loose rock. m = model in rocks.glb, s = scale (or [sx, sy, sz]), y = lift.
export const ROCKS = [
  // the Stones: stepping slabs between the truck and the line shack
  { m: 'slab_c', x: -5, z: 21, s: 1.1, rot: 0.4 }, { m: 'slab_a', x: 5, z: 32, s: 1.0, rot: 1.9 },
  { m: 'slab_d', x: -6, z: 43, s: 1.25, rot: 0.9 }, { m: 'slab_c', x: 3, z: 54, s: 1.15, rot: 2.6 },
  { m: 'slab_a', x: -3, z: 65, s: 1.0, rot: 4.1 },
  { m: 'boulder_c', x: 22, z: 30, s: 1.0, rot: 0.7 }, { m: 'boulder_a', x: 25, z: 33, s: 0.9, rot: 2.2 },
  { m: 'boulder_a', x: -24, z: 50, s: 1.2, rot: 1.1 }, { m: 'boulder_b', x: -21, z: 53, s: 1.0, rot: 0.3 },
  // the Pan: one stone in the middle of a lot of nothing
  { m: 'slab_b', x: -9, z: 130, s: 0.9, rot: 0.6 }, { m: 'slab_d', x: 14, z: 152, s: 1.2, rot: 2.0 },
  { m: 'boulder_c', x: 30, z: 112, s: 1.3, rot: 3.3 }, { m: 'boulder_b', x: 27, z: 116, s: 1.4, rot: 1.0 },
  { m: 'boulder_a', x: -34, z: 150, s: 1.3, rot: 5.0 },
  // the Drift: stones the dunes bury and give back
  { m: 'slab_b', x: -10, z: 206, s: [1.0, 1.5, 1.0], rot: 1.2 }, { m: 'slab_a', x: 12, z: 207, s: [1.0, 1.4, 1.0], rot: 0.2 },
  { m: 'slab_b', x: 1, z: 261, s: [1.0, 1.6, 1.0], rot: 2.4 }, { m: 'slab_a', x: -5, z: 272, s: [1.0, 1.3, 1.0], rot: 0.9 },
  { m: 'boulder_c', x: 34, z: 236, s: 1.5, rot: 0.5 }, { m: 'boulder_c', x: -36, z: 250, s: 1.4, rot: 2.9 },
  // the last mile
  { m: 'slab_b', x: -11, z: 334, s: 1.0, rot: 0.3 }, { m: 'slab_a', x: 8, z: 351, s: 1.1, rot: 1.7 },
  { m: 'slab_c', x: -5, z: 368, s: 1.2, rot: 2.8 }, { m: 'slab_a', x: 6, z: 386, s: 1.0, rot: 4.4 },
  { m: 'boulder_c', x: 28, z: 340, s: 1.2, rot: 1.3 }, { m: 'boulder_a', x: -27, z: 360, s: 1.4, rot: 0.2 },
  { m: 'boulder_b', x: 24, z: 388, s: 1.6, rot: 2.0 },
  // dressing by the truck and the Wells
  { m: 'boulder_b', x: -13, z: -9, s: 1.2, rot: 0.6 }, { m: 'boulder_a', x: 15, z: 7, s: 1.0, rot: 1.9 },
  { m: 'boulder_a', x: 19, z: 414, s: 1.3, rot: 0.8 }, { m: 'boulder_c', x: -22, z: 422, s: 1.2, rot: 2.5 },
];

// Buildings and machines. rot is about Y; a model's front (-Y in Sculta) faces +Z at rot 0.
export const PROPS = [
  { m: 'truck', x: 4, z: -2.5, rot: 2.75, on: 'A' },
  { m: 'hut_shack', x: -8, z: 82.5, rot: Math.PI + 0.25, on: 'B' },
  { m: 'pump', x: 17, z: 87, rot: Math.PI + 0.5 },
  { m: 'hut_adobe', x: -4, z: 187.5, rot: Math.PI - 0.1, on: 'C' },
  { m: 'hut_adobe', x: 9.5, z: 184, rot: Math.PI + 1.2, on: 'C' },
  { m: 'water_tower', x: 18.5, z: 194, rot: 0.3 },
  { m: 'hut_adobe', x: -11, z: 409, rot: Math.PI / 2, on: 'F' },
  { m: 'hut_adobe', x: 7.5, z: 404.5, rot: Math.PI - 0.5, on: 'F' },
  { m: 'hut_shack', x: -7.5, z: 421.5, rot: Math.PI - 0.6, on: 'G', lift: -0.25 },
  { m: 'water_tower', x: 16, z: 420, rot: 1.0 },
  { m: 'mast', x: GOAL.x, z: GOAL.z + 2.2, rot: Math.PI, on: 'G' },
];

// Dynamite crates: n sticks each. `refill` keeps one stick there while the fin stands.
export const CRATES = [
  { x: -3.5, z: 1.5, n: 3, on: 'A', rot: 0.4 },
  { x: 0.5, z: 83.5, n: 2, on: 'B', rot: 1.3 },
  { x: 3.5, z: 189, n: 2, on: 'C', rot: 2.2 },
  { x: -4, z: 281.5, n: 2, on: 'D', rot: 0.2, refill: true },
  { x: 3, z: 313, n: 2, on: 'E', rot: 1.0 },
];

// Small dressing. m = part (or group prefix) in props.glb.
export const DECOR = [
  { m: 'sign', x: 3.2, z: 288.2, rot: Math.PI + 0.25, on: 'D' },
  { m: 'sign', x: 10.5, z: 83.2, rot: Math.PI - 0.9 },
  { m: 'barrel', x: 6.2, z: 0.8, on: 'A' }, { m: 'barrel', x: -9.5, z: 78.3, on: 'B' }, { m: 'barrel', x: -8.7, z: 78.9, on: 'B' },
  { m: 'barrel', x: 13.5, z: 181, on: 'C' }, { m: 'barrel', x: 4.5, z: 400.5, on: 'F' }, { m: 'barrel', x: 5.3, z: 401.1, on: 'F' },
  { m: 'fence', x: -13, z: 178.5, rot: 0.2 }, { m: 'fence', x: -15.8, z: 180.3, rot: 0.95 },
  { m: 'fence', x: 19, z: 399, rot: -0.3 }, { m: 'fence', x: 21.6, z: 397.6, rot: -0.75 }, { m: 'fence', x: -21, z: 400, rot: 0.5 },
  { m: 'deadtree', x: -18, z: 14, rot: 0.5 }, { m: 'deadtree', x: 21, z: 70, rot: 2.1, s: 1.2 }, { m: 'deadtree', x: -26, z: 170, rot: 4.0 },
  { m: 'deadtree', x: 25, z: 300, rot: 1.0, s: 1.3 }, { m: 'deadtree', x: -17, z: 322, rot: 3.1 }, { m: 'deadtree', x: 23, z: 408, rot: 5.2, s: 1.1 },
  { m: 'ribs', x: 9, z: 108, rot: 0.8, s: 1.6 }, { m: 'ribs', x: -15, z: 346, rot: 2.3, s: 2.0 }, { m: 'ribs', x: 16, z: 258, rot: 4.0, s: 1.4 },
];

// The wire: telegraph poles from the truck to the Wells.
export const POLES = [];
for (let z = -18, i = 0; z < 400; z += 30, i++) {
  let x = 11 + 5 * Math.sin(z / 55);
  if (z > 210 && z < 260) x = 23;                       // clear of the ledge and its quicksand
  POLES.push({ x, z: z + (i % 2) * 2 });
}

// Quicksand: blobs {x, z, rx, rz} and wall-to-wall bands {z0, z1}.
export const QUICK = [
  { x: -27, z: 118, rx: 9, rz: 7 },
  { z0: 224, z1: 244 },
  { x: -32, z: 205, rx: 7, rz: 8 }, { x: 33, z: 209, rx: 8, rz: 9 },
  { x: -18, z: 259, rx: 8, rz: 6.5 }, { x: 17, z: 266, rx: 9, rz: 7 },
  { z0: 294, z1: 302.5 },
  { x: -21, z: 349, rx: 7, rz: 9 }, { x: 22, z: 371, rx: 9, rz: 7 },
];

// How hard the dunes walk, south to north: [z, amplitude].
const AMP = [[-40, 0.35], [8, 0.3], [20, 0.25], [70, 0.25], [90, 0.12], [170, 0.12], [196, 0.2], [207, 1.0], [272, 1.0],
  [279, 0.25], [306, 0.25], [322, 0.5], [392, 0.5], [400, 0.2], [480, 0.4]];

// Where a dredger cannot go or come up: bedrock under the shelves and the ledge.
export const BEDROCK = [
  ...SHELVES.map((s) => ({ x: s.x, z: s.z, r: 9.5 * Math.max(s.sx, s.sz) })),
  { x: 0, z: 222, r: 8 }, { x: 0, z: 232, r: 8 }, { x: 0, z: 242, r: 8 },
];

// Dredger territories.
export const WORMS = [
  { x: 28, z: 120, z0: 16, z1: 276, name: 'south' },
  { x: -26, z: 350, z0: 306, z1: 396, name: 'north' },
];

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

function ampAt(z) {
  for (let i = 1; i < AMP.length; i++) if (z <= AMP[i][0]) {
    const [z0, a0] = AMP[i - 1], [z1, a1] = AMP[i];
    return a0 + (a1 - a0) * smooth(z0, z1, z);
  }
  return AMP[AMP.length - 1][1];
}
export function quickAt(x, z) {
  let q = 0;
  for (const k of QUICK) {
    if (k.z0 !== undefined) q = Math.max(q, smooth(k.z0 - 1.2, k.z0 + 0.6, z) * (1 - smooth(k.z1 - 0.6, k.z1 + 1.2, z)));
    else { const d = Math.hypot((x - k.x) / k.rx, (z - k.z) / k.rz); q = Math.max(q, 1 - smooth(0.82, 1.08, d)); }
  }
  return q;
}

/** paint the sand's mask: dune amplitude, quicksand, height bias */
export function paintMask(sand) {
  const calm = [
    ...SHELVES.map((s) => ({ x: s.x, z: s.z, r: 11.5 * Math.max(s.sx, s.sz), w: 9 })),
    { x: 17, z: 87, r: 6, w: 6 }, { x: 18.5, z: 194, r: 4, w: 5 }, { x: 16, z: 420, r: 4, w: 5 },
    { x: FIN.x, z: FIN.z, r: 4, w: 4 },
  ];
  const d = sand.data;
  for (let j = 0; j < MASK.h; j++) for (let i = 0; i < MASK.w; i++) {
    const x = MASK.x0 + i + 0.5, z = MASK.z0 + j + 0.5;
    let amp = ampAt(z);
    for (const c of calm) amp *= smooth(c.r, c.r + c.w, Math.hypot(x - c.x, z - c.z));
    const q = quickAt(x, z);
    amp *= 1 - q;
    const p = (j * MASK.w + i) * 4;
    d[p] = Math.round(clamp(amp, 0, 2) * 127.5);
    d[p + 1] = Math.round(q * 255);
    d[p + 2] = 128;
    d[p + 3] = 255;
  }
  sand.commitMask();
}

// What the game says, and when.
export const LINES = {
  start: 'The truck is dead. The mast at Kelso Wells is 430 m north: follow the wire.',
  sand: 'Sand carries sound. Run and it hears you. Rock is quiet.',
  crate: 'Dynamite. Hold THROW to aim, let go to throw. A blast draws them off.',
  B: 'LINE SHACK. The old thumper east of the shack still runs: throw its switch.',
  pump: 'The thumper is pounding. Go, while it listens.',
  C: 'DRY FORK. Quicksand ahead, and the dunes walk. Let one lift you onto the ledge.',
  ledge: 'On the ledge. Keep to the rock.',
  D: 'THE FIN. Somebody marked the crack. The trench is quicksand, wall to wall.',
  fin: 'It went over. That is a bridge.',
  E: 'NORTH BANK. Last mile, and there are two of them now.',
  F: 'KELSO WELLS. Throw the lever at the mast.',
  quick: 'Quicksand. Move slowly and get out: thrashing sinks you.',
  hunted: 'It has you marked. Get to rock.',
  close: 'It is close. Stand still: it feels what moves.',
};
