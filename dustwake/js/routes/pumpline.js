// routes/pumpline.js — route 2, PUMP LINE: from the mast at Kelso Wells to the
// truck that answered, at night. The problem is noise, not footing: there is
// almost no rock, a creeping step carries on cold sand, and four dredgers work
// the line. What you have is louder things than you. A thumper holds them for as
// long as it pounds, wherever it stands; a blast holds them for about ten
// seconds. So the route is a relay: start one, run while they listen to it, and
// have the next one going before it runs dry.
//
// The runs (seconds a thumper pounds) are the tuning: each is a clean run to the
// next one and a few seconds over. test/run.cjs drives the relay end to end.

import { NIGHT } from './looks.js';

const BOUNDS = { x: 54, z0: -24, z1: 412 };
const GOAL = { x: -3, z: 382 };

const SHELVES = [
  { id: 'A', x: 0, z: 0, sx: 1.05, sz: 1.0, rot: 0.15, cp: [1, 2], name: 'THE MAST' },
  { id: 'C', x: -12, z: 194, sx: 0.8, sz: 0.8, rot: -0.2, cp: [-11, 191], name: 'THE TANK' },
  { id: 'E', x: -3, z: 385, sx: 1.0, sz: 0.9, rot: 0.1, name: 'THE TRUCK' },
];

// Two slabs, one at the switch of each far thumper, are all the rock there is between shelves.
const ROCKS = [
  { id: 'B', m: 'slab_b', x: 18.6, y: -0.32, z: 105.9, s: [0.9, 0.9, 0.9], rot: 0.9, cp: [18.6, 105.9], name: 'NUMBER TWO' },
  { id: 'D', m: 'slab_b', x: 16.7, y: -0.32, z: 288.3, s: [0.9, 0.9, 0.9], rot: 2.3, cp: [16.7, 288.3], name: 'NUMBER THREE' },
  // dressing by the mast, and boulders along the foot of the cliffs
  { m: 'boulder_b', x: -12, z: -9, s: 1.2, rot: 0.6 }, { m: 'boulder_a', x: 14, z: -6, s: 1.0, rot: 1.9 },
  { m: 'boulder_c', x: -44, z: 60, s: 1.5, rot: 0.7 }, { m: 'boulder_c', x: 45, z: 158, s: 1.4, rot: 2.2 },
  { m: 'boulder_a', x: -42, z: 170, s: 1.4, rot: 3.3 }, { m: 'boulder_c', x: -45, z: 268, s: 1.5, rot: 1.0 },
  { m: 'boulder_a', x: 44, z: 344, s: 1.3, rot: 5.0 }, { m: 'boulder_c', x: 18, z: 390, s: 1.2, rot: 0.8 },
  { m: 'boulder_b', x: -20, z: 377, s: 1.5, rot: 2.5 },
];

const PROPS = [
  { m: 'mast', x: 11, z: -8, rot: 0.2, lift: -0.15 },
  { m: 'hut_adobe', x: -9, z: 3, rot: Math.PI / 2 - 0.2, on: 'A', lift: -0.2 },
  { m: 'pump', x: -22, z: 27, rot: Math.PI - 0.5, run: 24, name: 'NUMBER ONE' },
  { m: 'pump', x: 24, z: 108, rot: Math.PI + 0.55, run: 18, name: 'NUMBER TWO', says: 'Follow the wire to the tank.' },
  { m: 'water_tower', x: -20.5, z: 201, rot: 0.3 },
  { m: 'hut_shack', x: -14.5, z: 198, rot: Math.PI - 0.2, on: 'C' },
  { m: 'pump', x: 22, z: 291, rot: Math.PI + 0.45, run: 17, name: 'NUMBER THREE', says: 'It will not run long. Go for the headlights.' },
  { m: 'truck', x: GOAL.x, z: GOAL.z, rot: Math.PI + 0.12, on: 'E', hide: ['hood'] },
  { m: 'hut_shack', x: 5.5, z: 388, rot: Math.PI - 0.7, on: 'E', lift: -0.25 },
];

const CRATES = [
  { x: 4.5, z: -1.5, n: 2, on: 'A', rot: 0.4 },
  { x: -7.5, z: 191.5, n: 3, on: 'C', rot: 1.9, refill: 'empty' },
];

const DECOR = [
  { m: 'barrel', x: -5.2, z: -3.4, on: 'A' }, { m: 'barrel', x: -4.4, z: -4, on: 'A' },
  { m: 'barrel', x: -17.5, z: 192.6, on: 'C' }, { m: 'barrel', x: 18.4, z: 113.5 }, { m: 'barrel', x: 17, z: 296 },
  { m: 'fence', x: 10, z: 10, rot: 0.3 }, { m: 'fence', x: 12.8, z: 11.4, rot: -0.6 }, { m: 'fence', x: -27, z: 186, rot: 0.6 },
  { m: 'fence', x: 9, z: 374, rot: -0.3 }, { m: 'fence', x: -15, z: 372, rot: 0.4 },
  { m: 'deadtree', x: 24, z: 20, rot: 0.5, s: 1.2 }, { m: 'deadtree', x: -33, z: 98, rot: 2.1 }, { m: 'deadtree', x: 34, z: 196, rot: 4.0, s: 1.3 },
  { m: 'deadtree', x: -24, z: 300, rot: 1.0 }, { m: 'deadtree', x: 12, z: 356, rot: 3.1, s: 1.1 },
  { m: 'ribs', x: -8, z: 88, rot: 0.8, s: 2.0 }, { m: 'ribs', x: 18, z: 214, rot: 2.3, s: 1.7 }, { m: 'ribs', x: -14, z: 322, rot: 4.0, s: 2.1 },
];

// The wire goes from thumper to thumper: follow it and you find the next one.
const LINE = [[-5.5, 4], [-17, 22], [29, 103], [-6, 184], [27, 286], [6, 372]];
const POLES = [];
for (let k = 0; k + 1 < LINE.length; k++) {
  const [x0, z0] = LINE[k], [x1, z1] = LINE[k + 1], n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 28);
  for (let i = 0; i < n; i++) POLES.push({ x: x0 + (x1 - x0) * i / n, z: z0 + (z1 - z0) * i / n });
}
POLES.push({ x: LINE[LINE.length - 1][0], z: LINE[LINE.length - 1][1] });

// Pans that lie across the straight lines, so leaving a thumper is a choice of side.
const QUICK = [
  { x: 16, z: 58, rx: 14, rz: 9 },
  { x: -4, z: 150, rx: 12, rz: 8 },
  { x: 6, z: 240, rx: 12, rz: 9 }, { x: 40, z: 252, rx: 8, rz: 9 },
  { x: -28, z: 340, rx: 20, rz: 8 }, { x: 28, z: 344, rx: 15, rz: 8 },
];

const AMP = [[-40, 0.3], [10, 0.25], [40, 0.35], [90, 0.3], [130, 0.4], [180, 0.2], [210, 0.4], [270, 0.6], [310, 0.45], [365, 0.3], [480, 0.45]];

const CALM = [
  { x: -22, z: 27, r: 6, w: 7 }, { x: 24, z: 108, r: 7, w: 7 }, { x: 18.6, z: 105.9, r: 6, w: 6 }, { x: -20.5, z: 201, r: 4, w: 5 },
  { x: 22, z: 291, r: 7, w: 7 }, { x: 16.7, z: 288.3, r: 6, w: 6 }, { x: 0, z: -7.5, r: 5, w: 5 },
];

const BEDROCK = SHELVES.map((s) => ({ x: s.x, z: s.z, r: 9.5 * Math.max(s.sx, s.sz) }));

// Three have the run of the whole line, so every thumper calls them all. The
// fourth keeps to the north: no thumper you can reach from the tank brings it
// close enough to matter, which is what the dynamite there is for.
const WORMS = [
  { x: 36, z: 92, z0: 16, z1: 366 },
  { x: -36, z: 128, z0: 16, z1: 366 },
  { x: 30, z: 236, z0: 16, z1: 366 },
  { x: -20, z: 270, z0: 206, z1: 366 },
];

const OBJECTIVES = { A: 'START THE FIRST THUMPER', B: 'START NUMBER TWO, THEN RUN FOR THE TANK', C: 'DRAW THEM OFF, THEN NUMBER THREE', D: 'START NUMBER THREE. THE TRUCK IS NEXT' };

const LINES = {
  start: 'Somebody answered. A truck is waiting 380 m up the pump line, lights on.',
  sand: 'Cold sand carries. Even creeping, they hear you. Make something louder.',
  crate: 'Dynamite. Throw it away from where you are going: they go to the blast.',
  pump: 'It pounds. Get clear before they come to it, and have the next one going before it runs dry.',
  B: 'NUMBER TWO. Start it while the last one still pounds, and they stay behind you.',
  C: 'THE TANK. One of them keeps to the north. A blast holds it about ten seconds: throw wide, and run the other way.',
  D: 'NUMBER THREE. It is short of fuel: start it, and go for the headlights.',
  quick: 'Quicksand. Move slowly and get out: thrashing sinks you.',
  hunted: 'It is after you, not the noise. Stop or swerve when the ground swells.',
  drawn: 'They have gone to the noise.',
  close: 'It is close. Stand still: it feels what moves.',
};

export default {
  id: 'pumpline', name: 'PUMP LINE', metres: 380, when: 'NIGHT',
  sub: 'Somebody answered. A truck waits 380 m on.<br>There is hardly any rock, and four of them.',
  rule: 'Even creeping carries at night. Start a thumper and run while they listen to it.',
  win: { h1: 'PUMP <span>LINE</span>', sub: 'The door shuts. It pulls away before you sit down.' },
  look: NIGHT, bounds: BOUNDS, creep: 0.42, decoys: true,
  goal: { ...GOAL, name: 'THE TRUCK', kind: 'truck', label: 'GET IN' },
  shelves: SHELVES, ledge: null, fin: null, rocks: ROCKS, props: PROPS, crates: CRATES, decor: DECOR, poles: POLES,
  quick: QUICK, amp: AMP, calm: CALM, bedrock: BEDROCK, worms: WORMS, lines: LINES,
  objective: (cp, world) => {
    const id = world.checkpoints[cp].id, near = { A: 0, B: 1, D: 2 }[id];
    return world.pumps[near] && world.pumps[near].on ? { A: 'RUN FOR NUMBER TWO', B: 'RUN FOR THE TANK', D: 'RUN FOR THE HEADLIGHTS' }[id] : OBJECTIVES[id];
  },
};
