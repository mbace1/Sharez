// levels/mainstreet.js — chapter 2. The town is on stilts and the thing underneath
// knows it. Up is safe until it is not. The way out is a bell, a water tower, and
// the rifle on the roof of the supply store.
import { LAND, buildTown } from './town.js';
import { STANDS } from '../made/gags.js';
import { tower } from '../moments/tower.js';

export default {
  // where another view is worth having: offers.js
  offers: [
    { at: [-13, 13], r: 7, view: 'high', line: 'See the roofs from above', see: [-5, 28, 50], when: (G) => G.player.y > 3 },
    { at: [-13, 25], r: 6, view: 'first', line: 'Look down the sights', back: false, when: (G, L) => L.armed && !L.killed },
    { at: [0, 62], r: 14, view: 'third', line: 'See him run for the hill', when: (G, L) => L.killed },
  ],
  id: 'mainstreet', n: '2', kicker: 'CHAPTER 2', name: 'Main Street', line: 'Five buildings, one street, and all of it on stilts.', when: 'Sundown', outro: 'Somebody answered. They are sending a truck up the pump line.', key: 38, look: 'dusk', sticks: 0, weather: { tumble: 4 }, ...LAND,
  intro: (G) => { const y = G.land.height(0, 60); return [{ p: [20, y + 13, 66], l: [-2, y + 3, 24] }, { p: [5, y + 7, 40], l: [-6, y + 2, 10] }]; }, introLen: 5.5,
  build(G, W) {
    const T = (this.T = buildTown(G, W)); this.killed = false; this.armed = false; this.said = {}; W.limit = { x0: -48, x1: 48, z0: -22, z1: 122 };
    W.checkpoint({ id: 'a', x: 0, z: -3, yaw: -0.5, name: 'THE PUMPS', r: 9 });
    for (const [n, x, z, rot] of [['outhouse', 14, 42, -1.9], ['mailboxes', -5.5, 3.5, 0.6], ['grave', 8.5, 45.5, -2.4]]) W.fixture('home', [n], x, z, { rot, shapes: STANDS[n] });      // the town had a sense of humour
    const dy = T.garage.y; G.stock('crate', -9.9, 15.6, { y: dy + 0.02, leash: 5 }); G.stock('crate', -9.8, 11.4, { y: dy + 0.02, leash: 5 });
    G.stock('plank', -13.4, 14.2, { y: T.garage.roofY + 0.06, yaw: 0, leash: 9 }); W.zone({ x: -13, z: 12.6, w: 5, d: 9, minY: T.garage.roofY - 0.5 }, () => { G.goal('Lay the plank across to the supply store'); this.say(G, 'plank', 'Good. That plank will reach the supply store, if you put it down like you mean it.'); });
    // the rifle, in a crate on the supply store's roof
    const R = (this.box = G.things.spawn('crate', -13.6, 24.6, { y: T.supply.roofY + 0.05, yaw: 0.3 })); R.carry = null; R.def = { ...R.def, breaks: 0 }; const tag = W.lamp(0, 0, 0, { color: 0xffc060, power: 14, size: 1.5 }); W.tick(() => { tag.x = tag.s.position.x = R.p.x; tag.y = tag.s.position.y = R.p.y + 0.8; tag.z = tag.s.position.z = R.p.z; tag.on = !this.armed; });
    W.use({ get x() { return R.p.x; }, get z() { return R.p.z; }, get y() { return R.p.y - 0.4; }, r: 2.2, label: 'TAKE THE RIFLE', when: () => !this.armed, fn: () => { this.armed = true; const w = G.weapons; w.rifle = true; w.ammo = 8; w.spare = 24; w.sticks = 3; G.sfx.pick(); G.sfx.reload(); G.L.saved = { rifle: true, ammo: 8, spare: 24, sticks: 3 }; G.goal('Ring the bell. Bring the tower down on it'); this.say(G, 'gun', 'That was Hank\'s. It will not go through the plates. In the mouth, though, it does not like that.'); this.say(G, 'bell', 'See the bell, down by the water tower? It comes to that like dinner. Now think about the tower.'); } });
    W.use({ x: 0.5, z: 97.0, r: 2.4, label: () => (this.killed ? 'CALL FOR HELP' : null), hint: () => 'NOT WHILE THAT IS DOWN THERE', when: () => !this.done, fn: () => { this.done = true; G.sfx.morse(); G.goal('Calling'); G.win(); } });
    W.checkpoint({ id: 'b', x: -13, z: 24, y: T.supply.roofY, yaw: 0.5, name: 'THE SUPPLY STORE', r: 4, off: false }); W.checkpoint({ id: 'c', x: 0, z: 86, yaw: 0, name: 'THE HILL', r: 9, fn: () => this.say(G, 'mast', 'Mind the cable. That mast has been on for forty years. Hank switched it off once. We do not talk about that night.') });
    G.stock('can', 17.6, 36, { leash: 90 });
    this.w = G.addWorm({ home: { x: 20, z: 46, bounds: { x0: -40, x1: 40, z0: -16, z1: 74 } }, size: 1.0, hp: 7 }); this.moment = tower(G, W, T, this.w); G.goal('Get up on the garage');
  },
  say(G, k, t, o) { if (this.said[k]) return; this.said[k] = 1; G.say('DOT', t, o); },
  start(G) { G.say('DOT', 'I can see you! I am up on the hill with the mast. No, do not wave. Get on a roof.'); G.say('DOT', 'The garage has crates on the porch. Climb.'); },
  update(G, dt) { const t = this.T.tower, M = this.moment; if (t.fell && !t.landed && !M.on && !M.over && M.near()) M.go(); M.update(dt); if (t.landed && !this.killed && !this.missed) { this.late = (this.late || 0) + dt; if (this.late > 2.5) { this.missed = true; G.weapons.sticks = Math.max(G.weapons.sticks, 3); G.goal('Feed it dynamite'); this.say(G, 'miss', 'You MISSED it! All right. It eats what it hears. Give it something with a fuse on.'); } } },
  onRespawn(G, c) { this.moment.reset(); if (c.id === 'b' && this.T.supply.gone) G.stand({ x: 0, z: -3, yaw: 0 }); },
  onKill(G, w, why) { this.killed = true; G.goal('Throw the switch at the mast'); G.world.checkpoints[2].off = false; if (this.moment.on) return; this.moment.lights(); setTimeout(() => this.say(G, 'dead', why === 'tower' ? 'You dropped the TOWER on it. Forty years I have been asking them to take that thing down.' : 'It is dead. I do not believe it. Get up here before it changes its mind.'), 900); },
  onHunt(G) { this.say(G, 'ram', 'It cannot climb, but it can knock. When a floor starts to shake, be on another one.'); },
};
