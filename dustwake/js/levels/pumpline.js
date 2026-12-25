// levels/pumpline.js — chapter 3. Night, and cold sand carries: even creeping, they
// hear you. So make a louder noise somewhere else. Two old pumps want fuel, and at
// the end of the line there is an ore cart with a motor in it.
import { dunes, back, wall, disc, smooth, noise2 } from './land.js';
import { taken } from '../taken.js';

const past = (x, z) => Math.abs(x) - 44 + 4 * noise2(z * 0.04, x > 0 ? 12 : 19), PADS = [[0, 0, 11], [13, 70, 5], [0, 131, 9], [0, 278, 10], [0, 340, 13], [-15, 24, 6], [21, 74, 6]];
const TRACK = [[0, 133], [2, 146], [12, 164], [6, 184], [-12, 200], [-10, 220], [6, 236], [6, 252], [0, 268]];
const calm = (x, z) => { let k = 0; for (const [a, b, r] of PADS) k = Math.max(k, disc(x, z, a, b, r, 8)); for (let i = 0; i + 1 < TRACK.length; i++) { const [ax, az] = TRACK[i], [bx, bz] = TRACK[i + 1], L = (bx - ax) ** 2 + (bz - az) ** 2, t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / L)); k = Math.max(k, 0.86 * smooth(9, 4, Math.hypot(x - ax - t * (bx - ax), z - az - t * (bz - az)))); } return k; };
export default {
  // where another view is worth having: offers.js
  offers: [
    { at: [0, 0], r: 8, view: 'high', line: 'See the pumps from above', see: [3, 50, 84] },
    { at: [-13, 26], r: 9, view: 'third', line: 'Run it from behind him', when: (G, L) => L.p1.on },
    { at: [0, 126], r: 7, view: 'first', line: 'Shoot from the cart through his eyes', back: false },
  ],
  id: 'pumpline', n: '3', kicker: 'CHAPTER 3', name: 'Pump Line', line: 'Cold sand carries. Make a louder noise somewhere else.', when: 'After midnight', outro: 'The truck left early. It did not take the road.', key: 36, look: 'night', size: [128, 384], z0: -32, torch: true, creep: 0.34, rifle: true, spare: 24, sticks: 2,
  height: (x, z) => { const d = past(x, z), k = calm(x, z), s = 1 - smooth(-6, 2, d); return ((2.5 * dunes(x, z, { a: 54, b: 19, seed: 9 }) + back(x, z, 48, 3.4, 11, 2) + back(x, z, 102, 4.2, 12, 6)) * (1 - k) + 0.5 * k) * s + wall(d, x, z, 19, 9); }, rock: (x, z) => smooth(-1.4, 0.8, past(x, z)), quick: () => 0,
  intro: (G) => { const y = G.land.height(0, 0); return [{ p: [22, y + 16, 34], l: [0, y + 2, 60] }, { p: [9, y + 6, 12], l: [0, y + 1, 10] }]; }, introLen: 5,
  build(G, W) {
    W.limit = { x0: -42, x1: 42, z0: -20, z1: 348 }; this.said = {}; this.gone = false; this.dim = 1; W.rock('mesa', 0, 0, { s: [0.95, 0.35, 1.0], rot: 0.3 }); W.checkpoint({ id: 'a', x: 0, z: -1, yaw: -0.2, name: 'THE PUMP LINE', spare: 16 });
    const M = G.machines; this.p1 = M.thumper({ x: -15, z: 24, rot: 2.6, run: 27, fuel: 0, name: 'NUMBER ONE', onStart: () => { G.goal('Run for number two'); this.say(G, 'p1', 'There it goes. They are all on it. RUN.'); } }); this.p2 = M.thumper({ x: 21, z: 75, rot: 3.6, run: 27, fuel: 0, name: 'NUMBER TWO', onStart: () => { G.goal('Run for the railhead'); } });
    const y0 = W.top(3, 3); G.stock('can', 3.2, 3.6, { leash: 60, again: 3 }); G.things.spawn('drum', 4.4, -2.6); G.things.spawn('radio', -3.6, 2.8, { yaw: 1 }); void y0;
    W.rock('slab_b', 13, 70, { s: 1.05, rot: 0.8, y: -0.1 }); W.checkpoint({ id: 'b', x: 13, z: 70, yaw: 0.6, name: 'NUMBER TWO', r: 5, fn: () => { if (!this.p2.on) G.goal('Fuel number two. Then run for the railhead'); } }); G.stock('can', 12, 71.4, { leash: 40, again: 3 });
    W.rock('slab_c', -8, 48, { s: 1.1, rot: 1, y: -0.1 }); W.rock('slab_c', 4, 103, { s: 1.1, rot: 2, y: -0.1 });
    // the railhead
    W.rock('mesa', 0, 126, { s: [0.72, 0.30, 0.62], rot: 0.1 }); W.checkpoint({ id: 'c', x: 0, z: 125, yaw: 0, name: 'THE RAILHEAD', r: 7, spare: 24, sticks: 3, fn: () => { G.goal('Get in the cart'); this.say(G, 'cart', 'Ore cart. Hank put a motor in it. He said it was for the grandchildren.'); } }); W.lamp(-3.4, W.top(-3.4, 126) + 3.1, 126, { color: 0xffb05a, power: 60, size: 3 }); W.fixture('town', ['post'], -3.4, 126, { y: W.top(-3.4, 126), shapes: [['box', 0.08, 1.2, 0.08, 0, 1.2, 0]], surface: 'wood', s: 1.25 });
    const t = (this.track = M.track(TRACK)), K = (this.cart = M.cart(t, 1.6)); K.drag = 0.55; K.onGo = () => { K.power = 4.9; K.locked = true; G.goal('Shoot it in the mouth'); this.say(G, 'ride', 'They hear it! Keep them off the back of you!', { now: true }); this.ride = 0.01; for (const w of G.worms) if (w.kind !== 'mother') { w.script = () => ({ tx: K.p1.x, tz: K.p1.z - 4, want: 14, turn: 5, amp: 0.7 }); } };
    K.onEnd = () => { K.off = true; G.sfx.crash(0, 1.2); G.shake(1); G.fx.burst(K.p1.x, K.p1.y, K.p1.z, 1.6); K.leave({ x: 0, y: 7, z: 9 }); G.player.knock(0, 7, 9, 0); this.ride = 0; for (const w of G.worms) { w.script = null; if (w.act && w.act.type === 'chase') w.act.quit = true; } this.end.begin(); };
    // what was waiting
    W.rock('mesa', 0, 280, { s: [0.86, 0.26, 0.74], rot: 0.2 }); W.checkpoint({ id: 'd', x: 0, z: 278, yaw: 0, name: 'THE END OF THE LINE', r: 13 });
    { const S = G.stakes; S.row([[-21, 34], [-19, 70]], { every: 3 }); S.row([[21, 26], [24, 60]], { every: 3 }); S.row([[-11, 80], [-14, 118]], { every: 3 }); S.row([[-14, 250], [-9, 268]], { every: 3 }); }
    W.wire([[-6, -18], [-20, 14], [-18, 44], [2, 72], [26, 92], [14, 118], [18, 150], [20, 184], [4, 210], [16, 240], [12, 274]]); W.scatter(31, 100, -40, -20, 40, 270, (x, z) => calm(x, z) < 0.3); W.pebbles(32, 150, -24, -18, 24, 270); for (const [x, z, s, r] of [[-32, 40, 1.4, 1], [34, 24, 1.2, 2], [-30, 110, 1.5, 3], [32, 128, 1.2, 4], [-30, 190, 1.4, 5], [30, 214, 1.4, 1]]) W.rock('boulder_b', x, z, { s, rot: r, y: -0.3 }); W.rock('arch', 6, 210, { rot: 0.4, s: 1.5, safe: false }); W.rock('pillar', -28, 158, { rot: 1 }); W.buttes([[-190, 460, 1.2, 0.5], [120, 560, 1.5, 2], [330, 300, 1.1, 3], [-360, 200, 1.4, 1]]);
    const b = { x0: -38, x1: 38, z0: 8, z1: 262 }; for (const [x, z] of [[27, 58], [-28, 84], [14, 118]]) G.addWorm({ home: { x, z, bounds: { ...b } }, size: 0.95 }); this.end = taken(G, W, { x: 0, z: 341 }); this.ride = 0; this.nextBite = 2.2; G.goal('Fuel number one and start it');
  },
  say(G, k, t, o) { if (this.said[k]) return; this.said[k] = 1; G.say('DOT', t, o); },
  start(G) { G.say('DOT', 'Truck is at the far end. Trouble is, on a night like this they hear you breathing.'); G.say('DOT', 'So start a pump. There is a can by your feet. While it pounds, they are busy.'); },
  beam(t) { return this.end.beam(t); },
  update(G, dt) {
    this.end.update(dt); if (!this.end.phase || this.end.phase === 'sign') G.sfx.carrier(G.hud.talking ? 0.05 : 0.032);
    if (this.ride && this.cart.s > this.cart.track.len - 24) this.end.hail(); if (!this.ride) return; this.ride += dt; this.nextBite -= dt; const K = this.cart, P = G.player; if (!P.alive) return; const busy = G.worms.some((w) => w.act && w.act.type === 'chase'), three = G.worms.filter((w) => w.kind !== 'mother');
    if (!busy && this.nextBite <= 0 && K.s < K.track.len - 26) { const w = three.filter((o) => !o.dead && o.state !== 'limp' && !o.dying)[(Math.random() * 3) | 0] || three.find((o) => !o.dead && o.state !== 'limp' && !o.dying); this.nextBite = 1.6; if (w && !w.act) { const o = K.track.at(Math.max(0, K.s - 13)); w.x = o.x; w.z = o.z; w.chase(K, { gap: 11, close: 2.9 }); } }
  },
  onRespawn(G, c) { const K = this.cart; this.end.reset(); if (K.off) { const d = G.world.checkpoints.find((o) => o.id === 'd'); if (c !== d) G.player.place(d.x, G.world.top(d.x, d.z) + 0.03, d.z, 0); G.cam.yaw = 0; this.end.begin(); } if (!this.done && c.id === 'c' && !K.off) { K.s = 1.6; K.v = 0; K.power = 0; K.brake = true; K.locked = false; K.rider = null; G.player.ride = null; this.ride = 0; this.nextBite = 2.2; this.said.ride = 0; for (const w of G.worms) w.script = null; } for (const p of [this.p1, this.p2]) { p.on = false; p.fuel = 0; } },
  onHunt(G) { this.say(G, 'hear', 'That is you it is after, not the pump. Keep moving!'); },
};
