// levels/mast.js — chapter 5. The moon coming up, one lit window, and a hill with a road up
// it that goes over two shelves of sand. Every pole has a horn on it and every horn is Dot:
// pick up a telephone and she sings, and what lives in the sand goes to hear it. At the top
// she is sitting at the table where she has always sat. Then the mast.
import { dunes, wall, disc, smooth, noise2, fbm2 } from './land.js';
import { bigMast, TOP, MAST, EDGE, RIM } from '../mast.js';
import { silence } from '../moments/silence.js';
import { dotsRoom } from '../dot.js';

const STEP = 5, wob = (x) => 1.7 * noise2(x * 0.06, 5), past = (x, z) => Math.max(Math.abs(x) - 41 + 3.4 * noise2(z * 0.045, x > 0 ? 6 : 15), -z - 22);
// the road up: from the sand to the first shelf on the left, from there on the right, and round to the top on the left again. [x, z, height] at each end
const ROADS = [[[13, 55, 0.35], [31, 68, 5.05]], [[-13, 77.5, 5.0], [-31, 90, 10.05]], [[13, 98, 10.0], [31, 111, 15.0]]];
const road = (x, z) => { let k = 0, y = 0; for (const [[ax, az, ay], [bx, bz, by]] of ROADS) { const L = (bx - ax) ** 2 + (bz - az) ** 2, t = Math.max(-0.12, Math.min(1.12, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / L)), d = Math.hypot(x - ax - t * (bx - ax), z - az - t * (bz - az)), q = smooth(3.4, 2.3, d); if (q > k) { k = q; y = ay + (by - ay) * Math.max(0, Math.min(1, t)); } } return { k, y }; };
const step = (x, z, at) => smooth(at, at + 2.4, z + wob(x)), hill = (x, z) => STEP * (step(x, z, 65) + step(x, z, 87) + step(x, z, 108));
/** the gully across the second shelf, where the water went when there was any. It runs out onto the first, so whoever falls in walks out */
const GULLY = 1.5, gully = (x, z) => smooth(3.7, 2.9, Math.abs(x - GULLY - 0.9 * noise2(z * 0.12, 3))) * smooth(86.6, 88.4, z + wob(x)) * smooth(109.5, 107.5, z + wob(x));
const valley = (x, z) => smooth(EDGE - 2.6, EDGE, z + 1.4 * noise2(x * 0.09, 9)) * smooth(RIM, RIM - 2.6, z + 1.2 * noise2(x * 0.1, 21));
const shelf = (x, z) => smooth(69.4, 70.6, z + wob(x)) * smooth(84.6, 83.4, z + wob(x)) * smooth(28.5, 26, Math.abs(x));
const ISLES = [[0, 0, 9], [-9, 24, 0], [6, 40, 0]];

export default {
  offers: [{ at: [27, 70], r: 6, view: 'first', line: 'Shoot through his eyes', when: (G) => G.worms.some((w) => w.shelf && !w.dead), over: (G) => G.worms.every((w) => !w.shelf || w.dead) }, { at: [-3.4, 145.8], r: 3.2, view: 'first', line: 'Look where you put your feet', when: (G) => !G.level.room.tape && G.player.y > TOP + 1.5, over: (G) => G.level.mast.state !== 'up' }],
  id: 'mast', n: '5', kicker: 'CHAPTER 5', name: 'The Mast', line: 'Follow the wires. Wipe your feet.', when: 'Moonrise', outro: 'Forty years she sang it to sleep. She never once knew there was anybody listening.', key: 41, look: 'moonrise', size: [128, 288], z0: -32, torch: true, creep: 0.2, rifle: true, hook: true, spare: 24, sticks: 3, weather: { tumble: 2 },
  height(x, z) {
    const d = past(x, z), low = smooth(62, 54, z), far = smooth(RIM - 4, RIM, z); let y = 1.9 * dunes(x, z, { seed: 14 }) * low * (1 - 0.8 * disc(x, z, 0, 0, 9, 8)) + 0.4 * disc(x, z, 0, 0, 9, 8); const h = hill(x, z); y += h + 0.28 * fbm2(x * 0.17, z * 0.17, 3) * smooth(0.5, 3, h) + 0.45 * shelf(x, z) * dunes(x, z, { a: 18, b: 7, seed: 3 });
    const r = road(x, z); y += (r.y + 0.1 * noise2(x * 0.5, z * 0.5) - y) * r.k; y -= 4.9 * gully(x, z) * (1 - r.k); y += (TOP + 0.12 * fbm2(x * 0.1, z * 0.1, 2) - y) * smooth(112, 116, z) * (1 - far) * smooth(EDGE + 1, EDGE - 2, z); y += (15.7 + 0.035 * (z - RIM) + 0.5 * dunes(x, z, { seed: 5 }) * smooth(RIM + 8, RIM + 24, z) - y) * far; const k = valley(x, z); y += (-4.6 + 1.5 * dunes(x, z, { a: 30, b: 11, seed: 8 }) - y) * k; return y + wall(d, x, z, 16, 13) * (1 - 0.5 * k);
  },
  rock(x, z) { const d = past(x, z), h = hill(x, z), u = z + wob(x); return Math.max(smooth(-1.2, 0.8, d), (smooth(0.15, 0.6, h) * (1 - shelf(x, z)) * (1 - valley(x, z))) * smooth(RIM + 26, RIM + 18, z), road(x, z).k > 0.5 ? 1 : 0, u > 220 ? 0 : 0); }, quick: () => 0,
  intro: (G) => { const y = G.land.height(0, 0); return [{ p: [30, 40, 214], l: [0, 34, 148] }, { p: [27, 25, 118], l: [-4, 17, 132] }, { p: [6, y + 5, -9], l: [0, y + 8, 60] }]; }, introLen: 8,

  build(G, W) {
    W.limit = { x0: -44, x1: 44, z0: -18, z1: 236, pit: -2.3 }; this.said = {}; this.tape = false; this.met = false; const L = G.land, S = (t, x, z, o) => G.things.spawn(t, x, z, o); this.horns = [];
    // ── the sand, three rocks and two telephones ──
    W.rock('mesa', 0, 0, { s: [0.66, 0.24, 0.66], rot: 0.5 }); W.checkpoint({ id: 'a', x: 0, z: -1, yaw: 0.05, name: 'DOT\'S ROAD' }); W.rock('slab_b', -9, 24, { s: 1.1, rot: 0.6, y: -0.1 }); W.rock('slab_a', 6, 40.5, { s: 1.15, rot: 1.9, y: -0.1 });
    const a = this.horn(G, W, 27, 21, -2.2), b = this.horn(G, W, -28, 45, 1.9), c = this.horn(G, W, 36, 76, -1.7);
    this.phone(G, W, 2.6, 4.2, 0.3, a, W.top(2.6, 4.2)); this.phone(G, W, 6.6, 41.2, -0.5, b, W.top(6.6, 41.2)); S('radio', -2.6, 3.2, { yaw: 1 }); S('drum', 17, 52); S('drum', 17.8, 53.1);
    // ── the first shelf: sand again, and a small one that has it to itself ──
    W.checkpoint({ id: 'b', x: 29, z: 68.2, yaw: -1.5, name: 'THE FIRST SHELF', r: 6, spare: 16, sticks: 2, fn: () => { G.goal('Get along the shelf to the road up'); G.weapons.tool = 'rifle'; this.say(G, 'shelf', 'There is one lives on that shelf by itself. It has very strong opinions. Ring me and I will keep it company.'); } }); this.phone(G, W, 27.4, 71.6, 2.4, c, null, 'shelf'); W.rock('slab_c', 5, 76.5, { s: 0.95, rot: 1, y: -0.1 });
    // ── the second: rock, and a gully with no bridge on it any more. There was one. It is lying about ──
    W.checkpoint({ id: 'c', x: -29.5, z: 91.5, yaw: 1.2, name: 'THE SECOND SHELF', r: 6, fn: () => { G.goal('Bridge the gully'); G.weapons.tool = 'hook'; this.say(G, 'gully', 'My bridge went down the gully in the rain. The spare timber is by the fence. You have Hollis\'s hook, have you not? Well then.'); } }); G.stock('timber', -13, 99.5, { yaw: 1.4, leash: 60, again: 6 }); G.stock('plank', -10.5, 93.6, { yaw: 0.5, leash: 60, again: 6 }); S('crate', -17, 104); S('tyre', -19, 95); S('drum', 12, 105.6); G.stakes.row([[-24, 103.5], [-6, 106]], { every: 2.6 });
    // ── the top ──
    this.mast = bigMast(G, W, { x: MAST[0], z: MAST[1], y: TOP }); this.room = dotsRoom(G, W, { x: -10.5, z: 129, say: (k, t, o) => this.say(G, k, t, o) }); W.checkpoint({ id: 'd', x: 25, z: 116, yaw: -0.7, name: 'DOT\'S PLACE', r: 8, spare: 16, fn: () => { G.goal('Go in and say hello'); this.say(G, 'in', 'I can hear you on the gravel. The door is open. It is not that sort of place, there is no door.'); } });
    W.checkpoint({ id: 'e', x: 0, z: 171, yaw: 0, y: TOP + 3.2, name: '', r: 2, off: true });
    this.lights(G, W); this.dress(G, W);
    // ── what lives here ──
    const s = { x0: -36, x1: 36, z0: -12, z1: 57 }; for (const [x, z] of [[18, 34], [-22, 12]]) G.addWorm({ home: { x, z, bounds: { ...s } }, size: 0.95 }); const w = G.addWorm({ kind: 'pup', home: { x: -8, z: 77, bounds: { x0: -24, x1: 25, z0: 71.5, z1: 82 } }, size: 0.8, hp: 5 }); w.shelf = true;
    this.moment = silence(G, W, this); G.goal('Follow the wires');
  },
  // a pole with two horns on it. What is in the sand goes to it, stays while she sings, and then has it for supper
  horn(G, W, x, z, yaw) {
    const T3 = G.THREE, y = G.land.height(x, z), g = new T3.Group(); g.position.set(x, y, z); for (const n of [['growth', 'pole', 'pole_caps']]) g.add(G.models.group(...n)); for (const [t, h] of [[yaw, 5.7], [yaw + 1.9, 5.2]]) { const s = G.models.group('big', 'speaker'); s.position.set(Math.sin(t) * 0.25, h, Math.cos(t) * 0.25); s.rotation.y = t; g.add(s); } g.traverse((m) => { m.castShadow = m.receiveShadow = true; }); W.root.add(g);
    const lamp = W.lamp(x + Math.sin(yaw) * 0.3, y + 6.5, z + Math.cos(yaw) * 0.3, { color: 0xffc070, power: 26, size: 1.8 }), H = { x, z, g, y, lamp, left: 0, n: 0, beat: 0, by: null, eaten: 0, dead: false, inside: 0 }; lamp.on = false; this.horns.push(H); return H;
  },
  phone(G, W, x, z, rot, H, y = null) {
    y = y ?? G.land.height(x, z); const g = G.models.group('big', 'phone'); g.position.set(x, y - 0.1, z); g.rotation.y = rot; g.traverse((m) => { m.castShadow = m.receiveShadow = true; }); W.root.add(g); G.physics.fixed(G.physics.RAPIER.ColliderDesc.cuboid(0.12, 1, 0.12).setTranslation(x, y + 0.9, z), { kind: 'post', surface: 'wood' });
    const l = W.lamp(x + Math.sin(rot) * 0.3, y + 2.05, z + Math.cos(rot) * 0.3, { color: 0x9fe0d0, power: 12, size: 0.9 }); W.tick(() => { l.on = !H.dead && !H.left; });
    W.use({ x: x + Math.sin(rot) * 0.5, z: z + Math.cos(rot) * 0.5, y, r: 1.9, label: () => (H.dead || H.left > 0 ? null : 'RING DOT'), hint: () => (H.dead ? 'IT HAS EATEN HER HORN' : H.left > 0 ? 'SHE IS SINGING' : null), fn: () => { H.left = 15; H.beat = 0.5; H.n = 0; G.sfx.click(); G.sfx.radio(); this.say(G, 'sing', 'All right. This is the only one I know.', { now: true, secs: 1.8 }); G.solved('start'); } });
  },
  /** what each horn is doing */
  sing(G, dt) {
    for (const H of this.horns) {
      H.lamp.on = H.left > 0 && !H.dead; if (H.left > 0) { H.left -= dt; H.beat -= dt; if (H.beat <= 0) { H.beat = 0.52; G.sfx.sing(G.earAt(H.x, H.z), H.n++); G.vibe(H.x, H.z, 3.5, 'machine', H); G.fx.ring(H.x, H.y + 5.5, H.z, 0.4, 0.12); }
        if (H.left < 5.5 && !H.by) { const w = G.worms.filter((o) => !o.dead && !o.act && o.state !== 'limp' && !o.dying && !o.keep).map((o) => [Math.hypot(o.x - H.x, o.z - H.z), o]).sort((p, q) => p[0] - q[0])[0]; if (w && w[0] < 13) { H.by = w[1]; w[1].breach(H.x + 0.4, H.z, { show: false, high: 1.0 }); H.eaten = 0; } }
        const A = H.by && H.by.act; if (A && A.live && !H.dead && A.t - A.tell > 0.16) { H.dead = true; H.left = 0; H.inside = 24; H.g.visible = false; G.fx.splinters(H.x, H.y + 3, H.z, 0, 5, 0, 10); G.sfx.crash(G.earAt(H.x, H.z), 0.9); this.say(G, 'ate', 'It has eaten the horn. I am still going, though. I can hear myself.', { now: true }); } if (H.left <= 0) H.by = H.dead ? H.by : null; }
      else if (H.inside > 0 && H.by && !H.by.dead) { H.inside -= dt; H.beat -= dt; if (H.beat <= 0) { H.beat = 0.58; const w = H.by; G.sfx.sing(G.earAt(w.x, w.z), H.n++, 1); for (const o of G.worms) if (o !== w) G.vibe(w.x, w.z, 2.2, 'machine', H); w.lose(); } }
    }
  },
  lights(G, W) { // lamps up the road, so that you can see from the bottom where it goes
    for (const [x, z] of [[17.5, 54.5], [32, 63.5], [-17, 77], [-33.5, 86], [17, 97.5], [33, 107], [14, 118], [3, 123]]) { const y = G.land.height(x, z); W.fixture('town', ['post'], x, z, { y: y - 0.1, shapes: [['box', 0.08, 1.2, 0.08, 0, 1.2, 0]], surface: 'wood', s: 1.1 }); W.lamp(x, y + 2.85, z, { color: 0xffb05a, power: 34, size: 2.1, flicker: x === -17 ? 0.05 : 0 }); } },
  dress(G, W) {
    W.wire([[-12, -16], [-20, 8], [-19, 34], [-12, 58]]); W.scatter(51, 80, -38, -18, 38, 60, (x, z) => Math.hypot(x, z) > 10); W.scatter(52, 26, -26, 70, 26, 83); W.pebbles(53, 170, -30, -16, 30, 125); W.pebbles(54, 60, -20, 198, 20, 230); W.scatter(55, 40, -30, 208, 30, 234, (x) => Math.abs(x) > 5);
    for (const [x, z, s, r] of [[-33, 24, 1.4, 1], [34, 38, 1.2, 2], [-24, 100, 0.9, 3], [28, 128, 1.1, 5], [-27, 142, 1.2, 2], [18, 208, 1.1, 4], [-20, 214, 1.3, 1]]) W.rock('boulder_b', x, z, { s, rot: r, y: -0.3 }); W.rock('pillar', 33, 8, { rot: 1 }); W.rock('arch', -34, 178, { rot: 1.5, s: 1.3, safe: false }); W.buttes([[-200, 520, 1.3, 0.5], [170, 560, 1.5, 2], [330, 300, 1.1, 3], [-360, 220, 1.4, 1]]);
    // the back of her: what forty years on a hill leaves lying about
    for (const [n, x, z, r] of [['outhouse', -22, 121, 1.2]]) W.fixture('home', [n], x, z, { rot: r }); for (const [t, x, z] of [['tank', -14.5, 123.6], ['tank', -15.4, 124.2], ['tyre', 3, 131], ['crate', -4.4, 122.6]]) G.things.spawn(t, x, z);
  },
  say(G, k, t, o) { if (this.said[k]) return; this.said[k] = 1; G.say('DOT', t, o); },
  start(G) { G.say('DOT', 'You got the hook! Now come up here. Follow the wires, they all come to me.'); G.say('DOT', 'Two of them in the sand below. See that telephone? Every pole has a horn on it, and every horn is me. Ring, and I will give them a song.'); },
  update(G, dt) { this.dim = G.player.y > TOP + 1.2 && G.player.z > 140 ? 0.3 : 1; { const w = G.worms.find((o) => o.shelf), z = G.player.z; if (w && !w.dead && !w.act && (z > 88 || z < 64)) { w.lose(); w.deaf = Math.max(w.deaf, 0.5); if (w.z > 86 || w.z < 66) w.place(w.home.x, w.home.z); } } this.sing(G, dt); this.mast.update(dt); this.room.update(dt); this.moment.update(dt); if (!G.hush) G.sfx.carrier(G.hud.talking ? 0.04 : 0.02); },
  onRespawn(G, c) { for (const H of this.horns) { H.left = H.inside = H.beat = 0; H.by = null; H.dead = false; H.g.visible = true; } this.moment.back(c); },
  onKill(G, w) { if (w.shelf) this.say(G, 'pup', 'Oh. Well. It was never very friendly.'); },
};
