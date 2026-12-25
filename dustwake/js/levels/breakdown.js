// levels/breakdown.js — chapter 1. The truck has died a mile short of Kelso Wells.
// It teaches everything by letting you watch it happen to something else first:
// noise gets a car taken; stones are quiet; a pole is worth eight metres; a drum
// thrown left means you can run right; and the thing that wants to eat you is also
// the strongest pair of hands in the valley.
import { dunes, back, wall, disc, ell, smooth, noise2 } from './land.js';
import { STANDS } from '../made/gags.js';
import { brake } from '../moments/brake.js';

const half = (z) => 41 - 27 * smooth(172, 206, z) - 8.6 * smooth(204, 216, z) + 40 * smooth(228, 252, z);       // how wide the canyon is, from the middle
const past = (x, z) => Math.abs(x) - half(z) + 3.5 * noise2(z * 0.045, x > 0 ? 2 : 9) * smooth(226, 205, z);
const SHELF = [[0, 1, 11], [0, 54, 8], [0, 99, 9], [0, 151, 9], [0, 196, 9]];
const QUICK = [[-19, 170, 11, 7], [17, 178, 9, 8], [22, 30, 8, 10], [-24, 76, 9, 8]];
const calm = (x, z) => SHELF.reduce((k, [a, b, r]) => Math.max(k, disc(x, z, a, b, r, 9)), QUICK.reduce((k, q) => Math.max(k, ell(x, z, q[0], q[1], q[2] + 3, q[3] + 3)), disc(x, z, 0, 214, 9, 6)));
const TALK = (G, who, t, o) => G.say(who, t, o);

export default {
  // where another view is worth having: offers.js
  offers: [
    { at: [0, 99], r: 8, view: 'high', line: 'See the crossing from above', see: [0, 124, 56] },
    { at: [0, 151], r: 8, view: 'high', line: 'See the wet sand from above', see: [0, 174, 54] },
    { at: [0, 196], r: 8, view: 'high', line: 'Watch the drum from above', see: [0, 206, 34], when: (G, L) => !L.open },
  ],
  id: 'breakdown', n: '1', kicker: 'CHAPTER 1', name: 'Breakdown', line: 'The truck is dead. So is whoever stopped to help.', when: 'Late afternoon', outro: 'Population 41. It said so on the sign, before somebody crossed it out.', key: 40,
  look: 'golden', size: [128, 304], z0: -32, sticks: 0, weather: { tumble: 2, devils: { every: [32, 55], x0: -32, x1: 32, z0: 50, z1: 150 } },
  height: (x, z) => { const d = past(x, z), k = calm(x, z), s = 1 - smooth(-6, 2, d); return ((2.7 * dunes(x, z, { a: 54, b: 19 }) + back(x, z, 30, 2.6, 9, 1) + back(x, z, 77, 3.8, 11, 4) + back(x, z, 126, 4.6, 12, 7)) * (1 - k) + 0.55 * k) * s + wall(d, x, z, 21, 1); },
  rock: (x, z) => smooth(-1.4, 0.8, past(x, z)), quick: (x, z) => QUICK.reduce((m, q) => Math.max(m, ell(x, z, ...q)), 0),
  // The first picture: low on the open sand, the truck small on its rock, and a line of old fence that goes down post by post toward the lens
  intro: (G) => { const y = G.land.height(0, 0), h = G.land.height(-13.5, 35); return [{ p: [-14.4, h + 0.8, 36.5], l: [-11.5, y + 1.9, 4] }, { p: [-14.2, h + 0.8, 35.5], l: [-11.8, y + 1.9, 4] }, { p: [-14, h + 1.1, 34.5], l: [-12.5, y + 1.6, 6] }, { p: [-13, y + 7, 17], l: [-2, y + 1, 1] }]; }, introLen: 6,

  build(G, W) {
    W.limit = { x0: -60, x1: 60, z0: -26, z1: 262 };
    // the breakdown
    W.rock('mesa', 0, 1, { s: [1.05, 0.34, 1.12], rot: 0.2 }); const y0 = W.top(4, -2);
    const truck = W.fixture('truck', ['body', 'hood', 'glass', 'under', 'tyres', 'hubs', 'cans'], 4.4, -3.2, { rot: 2.7, y: y0, shapes: [['box', 0.95, 0.75, 2.6, 0, 0.8, 0]] }); W.checkpoint({ id: 'a', x: -1.2, z: -2, yaw: 0, name: 'THE TRUCK' });
    G.things.spawn('tyre', 1.6, -5.4, { lie: false }); G.things.spawn('can', 6.8, -1.2, { yaw: 1 });
    // the stones: every gap is a jump
    for (const [m, x, z, s, r] of [['slab_a', -2.2, 16.6, 1, 0.4], ['slab_c', 3.0, 23.2, 1.12, 1.9], ['slab_a', -2.6, 30.4, 1.02, 2.6], ['slab_b', 3.2, 39.0, 0.94, 0.9]]) W.rock(m, x, z, { s, rot: r, y: -0.12 });
    // the lay-by, and a pole somebody was using for a washing line
    W.rock('mesa', 0, 54, { s: [0.76, 0.36, 0.86], rot: 0.5 }); W.checkpoint({ id: 'b', x: 0, z: 52, yaw: 0, name: 'THE LAY-BY', r: 7, fn: () => { G.goal('Take the pole. Run, and jump'); TALK(G, 'DOT', 'There should be a pole there. Take a run at it. We all do it that way now.'); TALK(G, 'DOT', 'Forty years I have been on this radio, day and night. You get used to it. Everything out here has.'); } });
    const py = W.top(-2, 55); G.stock('pole', -2.1, 56.2, { lie: true, yaw: 0.35, y: py + 0.05, leash: 4 }); W.decor('deadtree', 4.6, 53.2, { y: 1.0, s: 0.9 }); G.things.spawn('drum', -4.2, 52.4);
    W.rock('slab_b', 0.4, 71.2, { s: [1, 1, 0.98], rot: 0, y: -0.1 }); W.rock('slab_b', -0.8, 83.9, { s: [1, 1.05, 0.95], rot: 0, y: -0.1 });
    // the scrapyard: everything here is loud
    W.rock('mesa', 0, 99, { s: [0.86, 0.36, 0.92], rot: -0.3 }); W.checkpoint({ id: 'c', x: 0, z: 97, yaw: 0, name: 'THE SCRAPYARD', r: 7.5, fn: () => { G.goal('Throw something loud one way. Run the other'); TALK(G, 'DOT', 'Fifty metres of open sand past there. Throw something noisy off to one side and leg it.'); } });
    G.stock('radio', 3.4, 99.4, { yaw: 0.8, leash: 3, again: 6, data: { on: true, label: 'RADIO' } }); for (const [x, z, t] of [[-4.6, 99, 'drum'], [-5.3, 100.2, 'drum'], [-4.2, 101.0, 'fuel'], [5.4, 96.6, 'drum'], [2.2, 103.6, 'tyre']]) G.stock(t, x, z, { leash: 8, again: 9 });
    W.rock('slab_c', 13, 124, { s: 1.1, rot: 0.3, y: -0.1 }); W.rock('boulder_b', -20, 118, { rot: 2 }); W.rock('boulder_a', -17.5, 121.5, { rot: 1 });
    // dry fork: a crate of what the road crew left
    W.rock('mesa', 0, 151, { s: [0.84, 0.36, 0.90], rot: 0.9 }); const cy = W.top(3.4, 152); W.fixture('props', ['crate_box', 'crate_tnt', 'crate_mark'], 3.6, 152.4, { rot: 2.4, y: cy, s: 1.0, shapes: [['box', 0.5, 0.3, 0.36, 0, 0.3, 0]], surface: 'wood' });
    W.use({ x: 3.6, z: 152.4, r: 2.3, label: 'TAKE DYNAMITE', when: () => G.weapons.sticks < 3, fn: () => { G.weapons.sticks = 3; G.sfx.pick(); if (!this.told) { this.told = true; TALK(G, 'DOT', 'Road crew left that. It burns for near three seconds. It will come to the bang, too.'); } } });
    W.checkpoint({ id: 'd', x: 0, z: 149, yaw: 0, name: 'DRY FORK', r: 7.5, sticks: 0, fn: () => { G.goal('Cross to the gate. Mind the wet sand'); G.level.sticks = 3; } });
    W.rock('slab_a', -4.2, 166.5, { rot: 1, y: -0.1 }); W.rock('slab_c', 3.4, 176.4, { s: 1.2, rot: 0.2, y: -0.1 });
    // the gate, and the drum on the end of its chain
    W.rock('mesa', 0, 196, { s: [0.80, 0.36, 0.86], rot: 0.1 }); const gate = G.machines.gate({ x: 0, z: 216, w: 8.4 }); this.gate = gate; this.open = false;
    W.checkpoint({ id: 'e', x: 0, z: 194, yaw: 0, name: 'THE GATE', r: 7, fn: () => { const w = G.worms[0]; w.home.x = -8; w.home.z = 176; this.fetch = true; G.goal('The gate is chained to a drum. Give the drum to the sand'); TALK(G, 'DOT', 'Gate is rusted shut. It is chained to that drum there. You will not shift it. Something else might.'); } });
    const hook = { T: gate, o: [-2.6, 0.9, -0.12] }; const chain = (T) => { T.tied = { list: [] }; T.label = 'CHAINED DRUM'; const t = G.tethers.tie({ T, o: [0, 0.2, 0.3] }, hook, 25); t.keep = false; t.onPull = (over) => { if (T.swallowed && !this.open) { this.open = true; gate.release(); gate.awake = true; gate.push(0, 500, -gate.mass * 7); G.sfx.crash(G.earAt(0, 216), 1.2); G.sfx.sting('solve'); G.shake(0.9, 0, 212); G.goal('Go'); G.fx.dust(0, G.land.height(0, 215) + 1, 215, 20, 2.4); G.slowT = 0.7; TALK(G, 'DOT', 'Ha! Did it just open the gate for you?'); } }; T.tied.list.push(t); };
    G.stock('fuel', -4.4, 199.6, { leash: 9, again: 5, onMake: (T) => { T.def = { ...T.def, boom: 0 }; if (!this.open) chain(T); this.drum = T; } }); this.clank = 0;
    // the car
    this.car = null; { const g = G.models.group('sedan', 'sedan', 'sedan_glass', 'sedan_chrome', 'sedan_lamps', 'sedan_tail', 'sedan_tyres'); const x = -11, z = 27, R = G.physics.RAPIER.ColliderDesc; G.scene.add(g); this.car = G.physics.thing({ shapes: [R.cuboid(0.92, 0.28, 2.45), R.cuboid(0.68, 0.25, 0.75).setTranslation(0, 0.5, -0.35)], obj: g, x, y: G.land.height(x, z) + 0.66, z, q: new G.THREE.Quaternion().setFromAxisAngle(new G.THREE.Vector3(0, 1, 0), 2.2), mass: 1100, asleep: true, kind: 'car', surface: 'metal', noise: 1, data: { r: 1.6, h: 0.6, def: { loud: 1.5 } } }); this.horn = 0; }
    this.wet = 0; for (const [x, z, a, b] of QUICK) W.zone({ x, z, w: 2 * a + 8, d: 2 * b + 8 }, () => { if (!this.wet++) TALK(G, 'DOT', 'Mind the dark sand. It is wet, and it does not give people back.'); });
    W.zone({ x: 0, z: 9, w: 30, d: 8 }, () => { if (!this.car.gone && !this.horn) { this.horn = 0.01; TALK(G, 'DOT', 'That is Earl\'s car. Earl! EARL, GET OFF THE HORN.', { now: true }); } });
    // the town limit
    const ty = G.land.height(5, 240); W.fixture('town', ['town_sign', 'town_word', 'town_strike'], 5.4, 240, { rot: Math.PI - 0.3, y: ty, shapes: [['box', 2.1, 1.3, 0.1, 0, 1.6, 0.05]], surface: 'wood' }); W.zone({ x: 0, z: 240, w: 60, d: 16 }, () => { G.goal('Kelso Wells'); G.win(); });
    // dressing
    W.wire([[14, -22], [15, 6], [17, 34], [16, 62], [18, 90], [17, 118], [16, 146], [11, 172], [6.8, 196], [5.6, 224], [9, 250]]);
    W.scatter(11, 120, -40, -24, 40, 236, (x, z) => Math.abs(x) > 6 && !SHELF.some(([a, b, r]) => Math.hypot(x - a, z - b) < r + 1.5) && past(x, z) < -2); W.pebbles(12, 170, -26, -20, 26, 236);
    for (const [x, z, s, r] of [[-33, 14, 1.2, 1], [31, 52, 1.4, 2], [-31, 96, 1.5, 3], [32, 108, 1.1, 4], [-30, 146, 1.4, 5], [30, 150, 1.3, 1.4]]) W.rock('boulder_b', x, z, { s, rot: r, y: -0.3 }); W.rock('pillar', -27, 44, { rot: 0.3 }); W.rock('pillar', 29, 84, { rot: 2, s: 0.86 }); W.rock('arch', 22, 134, { rot: 1.2 });
    W.buttes([[-190, 420, 1.1, 0.5], [90, 520, 1.5, 2], [260, 400, 1.0, 3], [-360, 300, 1.4, 1], [320, 120, 1.2, 0.2]]);
    G.addWorm({ home: { x: -24, z: 62, bounds: { x0: -38, x1: 38, z0: 10, z1: 206 } }, size: 0.95 });
    // old fence lines and a surveyor's flags: they go down as it passes, and that is how you see it from the stones
    const K = G.stakes; K.row([[-17.5, 6], [-16.5, 38]], { every: 2.7 }); K.row([[-9, 62], [-12, 78], [-9, 92]], { every: 2.9 }); K.row([[9.5, 64], [8, 80], [10, 92]], { kind: 'flag', every: 3.4 }); K.row([[-9, 108], [-12, 126], [-9, 142]], { every: 2.9 }); K.row([[7, 108], [6, 124], [8, 142]], { kind: 'flag', every: 3.4 });
    // and when he has got clear of it, his own truck comes after him
    this.truck = truck; this.moment = brake(G, W, truck, [[4.4, -3.2], [3.0, 0.6], [3.4, 6], [5.6, 13.2]]); this.clear = 0;
    // what the county put up to help, and one more that somebody added
    W.fixture('home', ['beware'], 4.5, 46, { rot: 2.8, shapes: STANDS.beware });
    G.goal('Cross the sand to Kelso Wells');
  },
  start(G) { if (G.cam.intro && !G.L.cp) { const w = G.worms[0]; w.place(-18.4, -5, 0.05); this.under = true; w.script = () => ({ tx: -16.6, tz: 60, want: 15, turn: 4, amp: 0.95 }); } TALK(G, 'DOT', 'Truck on Route 9, this is Dot at Kelso Wells. Stay up on that rock.'); TALK(G, 'YOU', 'It is only sand.'); TALK(G, 'DOT', 'It is NOT only sand.'); },
  update(G, dt) {
    if (this.under && !G.cam.intro) { this.under = false; const w = G.worms[0]; w.script = null; w.lose(); w.deaf = 5; if (Math.hypot(w.x - G.player.x, w.z - G.player.z) < 24) w.place(-26, 64); }
    if (G.L.cp >= 3) { G.weather.cfg.devils = null; G.weather.devils.length = 0; } // from here it has to come to the drum, not go after a whirlwind
    { const w = G.worms[0], D = this.drum; if (D && D.swallowed && !this.open && !w.dead) { if (!this.off) { this.off = true; w.script = () => ({ tx: -13, tz: 172, want: 9, turn: 2.4, amp: 0.6 }); } } else if (this.off) { this.off = false; w.script = null; } } // it makes off with what it has caught, and the chain comes with it
    if (this.fetch && !G.worms[0].act) { this.fetch = false; const w = G.worms[0]; if (!w.dead && Math.hypot(w.x, w.z - 186) > 46) { w.lose(); w.place(-22, 168); } }
    // out on the sand the chained drum will not lie still, and that is the point of it
    const D = this.drum; if (D && !this.open && !D.gone && !D.held && !D.swallowed && (this.clank -= dt) <= 0) { this.clank = 0.8; if (D.p.y - D.h - G.land.height(D.p.x, D.p.z) < 0.5 && G.land.rockAt(D.p.x, D.p.z) < 0.5) { G.vibe(D.p.x, D.p.z, 2.8, 'thing', D); G.sfx.knock('metal', G.earAt(D.p.x, D.p.z), 0.3); D.push((Math.random() - 0.5) * D.mass, D.mass * 0.8, (Math.random() - 0.5) * D.mass); } }
    // he is on a stone with the first lesson over: now the second
    { const M = this.moment, P = G.player; if (!M.over && !M.on) { this.clear = this.car.gone && P.alive && P.ground && !P.onSand && P.z > 18.5 && P.z < 64 && !(G.worms[0].act && G.worms[0].act.live) ? this.clear + dt : 0; if (this.clear > 0.5) M.go(); } M.update(dt); if (M.on) return; }
    // Earl's car: the horn, and what comes of it
    if (this.horn && this.car && !this.car.gone) { const c = this.car, was = this.horn; this.horn += dt; const t = this.horn; if (t < 2.6 && G.view !== 'high' && !G.cam.intro && G.cam.idle > 0.4) { const P = G.player, a = Math.atan2(c.p.x - P.x, c.p.z - P.z) - G.cam.yaw; G.cam.yaw += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 1.5); } // look over there, unless you are looking somewhere yourself
      if (t < 5.2 && Math.floor(t * 2.2) !== Math.floor(was * 2.2)) { G.sfx.horn ? G.sfx.horn(G.ear(c.p)) : 0; G.vibe(c.p.x, c.p.z, 5, 'machine', c); }
      const w = G.worms[0]; if (t > 2.4 && !this.took) { this.took = 1; w.place(c.p.x - 14, c.p.z + 9, 2.1); w.script = () => ({ tx: c.p.x, tz: c.p.z, want: 13, turn: 4, amp: 0.8 }); }
      if (this.took === 1 && (Math.hypot(w.x - c.p.x, w.z - c.p.z) < 2.6 || t > 5)) { this.took = 2; this.sunk = 0; w.script = null; w.snap(c.p.x, c.p.z, { show: true, reach: 1.7, tell: 0.55 }); this.at = { ...c.p }; }
      if (this.took === 2) { this.sunk += dt; const s = this.sunk; if (s > 0.62 && !this.pull) { this.pull = 1; c.body.setBodyType(G.physics.RAPIER.RigidBodyType.KinematicPositionBased, true); c.awake = true; G.sfx.crash(G.ear(c.p), 1); G.land.crater(c.p.x, c.p.z, 3.2, 1.0); G.shake(0.7, c.p.x, c.p.z); this.q0 = new G.THREE.Quaternion(c.q.x, c.q.y, c.q.z, c.q.w); }
        if (this.pull) { const k = Math.min(1, (s - 0.62) / 3.0), y = this.at.y + 0.5 * Math.sin(Math.min(1, k * 5) * Math.PI) - 4.6 * k * k; const q = this.q0.clone().multiply(new G.THREE.Quaternion().setFromAxisAngle(new G.THREE.Vector3(1, 0, 0), -1.25 * Math.min(1, k * 1.5) + 0.05 * Math.sin(s * 30))); c.body.setNextKinematicTranslation({ x: this.at.x, y, z: this.at.z }); c.body.setNextKinematicRotation(q); if (Math.random() < dt * 30) G.fx.dust(this.at.x + (Math.random() - 0.5) * 4, G.land.height(this.at.x, this.at.z) + 0.2, this.at.z + (Math.random() - 0.5) * 4, 2, 1.6); if (Math.random() < dt * 5) G.land.sink(this.at.x, this.at.z, 2.6, 0.12); if (k >= 1) { c.remove(); G.sfx.gulp(G.earAt(this.at.x, this.at.z)); w.place(w.x, w.z); w.lose(); w.deaf = 6; w.home.x = 24; TALK(G, 'YOU', '...', { secs: 1.2 }); TALK(G, 'DOT', 'It hears you through the sand. Rock is quiet. So stay on rock.'); G.goal('Hop from stone to stone'); } } }
    }
  },
  onRespawn(G) { const w = G.worms[0]; this.moment.reset(); if (this.took === 1 || this.took === 2) return; w.home.x = G.player.x > 0 ? -26 : 26; w.home.z = Math.max(20, Math.min(196, G.player.z + 22)); w.place(w.home.x, w.home.z); },
  onHunt(G) { if (!this.first) { this.first = true; G.say('DOT', 'It has you. When the ground swells, stop dead or swerve.', { now: true }); } },
};
