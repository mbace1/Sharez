// levels/town.js — Kelso Wells itself, used by chapter 2 and by Holdout: one street,
// five buildings on stilts, a water tower, and a hill with a mast on it.
import { dunes, wall, disc, smooth, noise2, fbm2 } from './land.js';

const past = (x, z) => Math.max(Math.abs(x) - 50 + 3 * noise2(z * 0.05, 4), -z - 24 + 2 * noise2(x * 0.06, 8), 0 * x);
const HILL = [0, 98], hill = (x, z) => { const d = Math.hypot((x - HILL[0]) * 0.86, z - HILL[1]) + 1.6 * noise2(x * 0.12, z * 0.12); return 5.2 * smooth(21, 9, d) + 0.5 * fbm2(x * 0.2, z * 0.2, 2) * smooth(21, 16, d); };
export const LAND = {
  size: [128, 176], z0: -40,
  height: (x, z) => { const d = Math.max(Math.abs(x) - 50 + 3 * noise2(z * 0.05, 4), -z - 24 + 2 * noise2(x * 0.06, 8)), flat = Math.max(disc(x, z, 0, 0, 9, 8), 0.72 * smooth(30, 12, Math.abs(x)) * smooth(74, 60, z)); return 2.2 * dunes(x, z, { seed: 6 }) * (1 - flat) * (1 - smooth(-6, 2, d)) + 0.45 * flat + wall(d, x, z, 13, 5) + hill(x, z); },
  rock: (x, z) => Math.max(smooth(-1.4, 0.8, Math.max(Math.abs(x) - 50 + 3 * noise2(z * 0.05, 4), -z - 24 + 2 * noise2(x * 0.06, 8))), smooth(20.5, 19, Math.hypot((x - HILL[0]) * 0.86, z - HILL[1]) + 1.6 * noise2(x * 0.12, z * 0.12)), smooth(9.4, 8.6, Math.hypot(x, z) + 0.8 * noise2(x * 0.3, z * 0.3))),
  quick: () => 0,
};
void past;
const E = -Math.PI / 2, WE = Math.PI / 2;
export function buildTown(G, W, { planks = false } = {}) {
  const T = { lamps: [] }, B = G.build, L = G.land;
  // the filling station: a slab of concrete, and that is why it is still here
  for (const [x, z] of [[-1.6, 2.6], [1.6, 2.6]]) W.fixture('town', ['gaspump', 'gaspump_face'], x, z, { rot: Math.PI / 2, shapes: [['box', 0.35, 1.1, 0.28, 0, 1.1, 0]] }); W.lamp(0, L.height(0, 2.6) + 2.3, 2.6, { color: 0xffc070, power: 40, size: 2.6 });
  T.garage = B.house({ id: 'garage', x: -13, z: 12.6, rot: WE, nx: 4, nz: 2, front: 'wdow', back: 'wwww', left: 'ww', right: 'ow', facade: 1.02, sign: 'sign_garage', tint: [0.92, 0.72, 0.56] });
  T.supply = B.house({ id: 'supply', x: -13, z: 24.0, rot: WE, nx: 4, nz: 2, front: 'odow', back: 'wowo', left: 'ww', right: 'ww', facade: 1.02, sign: 'sign_store', tint: [0.74, 0.86, 0.80] });
  T.motel = B.house({ id: 'motel', x: -13, z: 35.4, rot: WE, nx: 4, nz: 2, front: 'odod', back: 'wwww', left: 'ww', right: 'ww', facade: null, tint: [1.0, 0.90, 0.72] });
  T.diner = B.house({ id: 'diner', x: 13, z: 20, rot: E, nx: 4, nz: 2, front: 'oodo', back: 'wwww', left: 'ow', right: 'ow', facade: true, sign: 'sign_diner', tint: [0.95, 0.62, 0.50] });
  T.shack = B.house({ id: 'shack', x: 13, z: 33, rot: E, nx: 2, nz: 2, front: 'do', back: 'ww', left: 'ww', right: 'ww', tint: [0.86, 0.84, 0.76] });
  for (const [h, x, z, y] of [[T.garage, -8.6, 13.6, 2.1], [T.supply, -8.6, 24, 2.1], [T.motel, -8.6, 33, 2.1], [T.diner, 8.6, 20, 2.1], [T.diner, 10, 16.6, 3.1], [T.shack, 8.6, 33, 2.1]]) { const l = W.lamp(x, h.y + y, z, { color: 0xffa24a, power: 46, size: 2.2, flicker: h === T.shack ? 0.04 : 0 }), was = h.onFall; T.lamps.push(l); h.onFall = (b) => { l.on = false; if (was) was(b); }; }
  T.lamps.push(W.lamps.find((l) => l.z === 2.6)); T.tower = G.machines.tower({ x: 4.5, z: 53, rot: 0.2 }); T.bell = G.machines.bell({ x: 0.2, z: 48.6, rot: 0.6 });
  // the mast on its hill
  const my = L.height(0, 100); W.fixture('mast', ['tower', 'braces', 'feet', 'wires', 'beacon', 'cabinet', 'dials', 'horn'], 0, 100, { rot: Math.PI, y: my, shapes: [['box', 0.9, 4, 0.9, 0, 4, 0], ['box', 0.65, 0.8, 0.36, 0, 0.8, 1.9]] }); T.beacon = W.lamp(0, my + 15.6, 100, { color: 0xff3a20, power: 0, size: 6 }); W.tick(() => { T.beacon.on = G.time % 1.6 < 0.8; }); W.lamp(0.2, my + 2.3, 97.6, { color: 0xffd08a, power: 30, size: 1.8 }); W.tall.push({ x: 0, z: 100, r: 1, y1: my + 13 });
  // the windmill, turning
  const wy = L.height(-30, 52); W.fixture('town', ['windmill'], -30, 52, { rot: 2.4, y: wy, shapes: [['box', 0.7, 3.8, 0.7, 0, 3.8, 0]] }); const wh = G.models.group('town', 'wheel'), a = 2.4; wh.position.set(-30 + Math.sin(a) * 0.7, wy + 7.72, 52 + Math.cos(a) * 0.7); wh.rotation.y = a; W.root.add(wh); W.tick((dt) => { wh.children[0].rotation.z += dt * (0.8 + 2 * G.env.gust); });
  // loose boards in the street that jump when something goes under them, and a yard fence behind each row of shops
  const K = G.stakes; K.row([[1.6, 8], [-1.8, 27], [2.2, 44]], { kind: 'board', every: 3.3 }); K.row([[-20.5, 4], [-20, 44]], { every: 3 }); K.row([[20.5, 8], [20, 42]], { every: 3 });
  if (planks) { const y = T.garage.roofY + 0.09; for (const [x, z] of [[-13, 18.8], [-13, 29.6]]) G.things.spawn('plank', x, z, { y, yaw: 0 }); }
  W.wire([[-22, -20], [-20, 4], [-20.5, 30], [-20, 56], [-12, 80], [-6, 96]]); W.scatter(21, 70, -46, -20, 46, 118, (x, z) => (Math.abs(x) > 21 || z > 60) && Math.hypot(x, z - 98) > 22 && Math.hypot(x - 4, z - 52) > 9 && Math.hypot(x + 30, z - 52) > 3); W.pebbles(22, 120, -24, -18, 24, 84);
  for (const [x, z, s, r] of [[-38, 14, 1.3, 1], [36, 6, 1.2, 2], [34, 62, 1.5, 3], [-36, 80, 1.3, 5]]) W.rock('boulder_b', x, z, { s, rot: r, y: -0.3 }); W.rock('pillar', 38, 40, { rot: 0.6 }); W.rock('arch', -40, 104, { rot: 0.9 }); W.buttes([[-220, 380, 1.2, 0.5], [130, 460, 1.5, 2], [330, 240, 1.1, 3], [-380, 120, 1.4, 1], [60, -300, 1.2, 0.2]]);
  for (const [t, x, z, o] of [['drum', 3.6, -3.4, {}], ['tyre', 4.6, -2.6, { lie: false }], ['drum', 17.8, 28, {}], ['crate', 18, 14, {}], ['tumble', 2, 30, {}], ['tumble', -4, 44, {}], ['tank', 9.4, 15.4, { y: T.diner.y + 0.02 }], ['tank', -9.6, 38.6, { y: T.motel.y + 0.02 }], ['fuel', -17.6, 9, {}]]) G.things.spawn(t, x, z, o);
  return T;
}
