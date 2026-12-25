// levels/boneyard.js — chapter 4. A yard full of dead machinery with three holes in it:
// a crack in the rock, a lake of quicksand, and forty metres of live sand. There is no
// bridge over any of them. There is the skyhook, and everything Hollis never threw away.
//
// Each crossing has an answer Dot will give you, and several she has not thought of:
// nothing here is scripted, it is only weight, length and what floats.
import { storm } from '../moments/storm.js';
import { dunes, wall, disc, smooth, noise2, fbm2 } from './land.js';

const G1 = 30.22, G2 = 110.32, wob = (x, c) => c + 0.8 * noise2(x * 0.07, c), crack = (x, z, c, w) => smooth(w / 2 + 0.35, w / 2 - 0.35, Math.abs(z - wob(x, c)));
const ISLES = [[-4, 63.5, 3.6], [6.5, 81.5, 3.6]], isle = (x, z) => ISLES.reduce((k, [a, b, r]) => Math.max(k, disc(x, z, a, b, r, 1.6)), 0);
const width = (z) => 21 + 19 * smooth(114, 126, z) - 26 * smooth(170, 180, z), past = (x, z) => Math.max(Math.abs(x) - width(z) + 2.4 * noise2(z * 0.06, x > 0 ? 4 : 8), -z - 22);
const shore = (x, z) => smooth(49.5, 51.5, z + 1.2 * noise2(x * 0.12, 3)) * smooth(92.5, 90.5, z + 1.2 * noise2(x * 0.12, 6));
const bog = (x, z) => shore(x, z) * (1 - isle(x, z)) * smooth(2.4, 1.2, past(x, z));
const STONES = [[-9, 128, 1.0], [8, 141, 1.0], [-7, 154, 1.0], [6, 166, 0.9]];

export default {
  // where another view is worth having: offers.js
  offers: [
    { at: [0, 41], r: 7, view: 'high', line: 'See the soup from above', see: [1, 63, 60] },
    { at: [0, 116], r: 7, view: 'high', line: 'See the high ground from above', see: [0, 144, 58] },
    { at: [8, 141], r: 5, view: 'third', line: 'Run it from behind him' },
  ],
  id: 'boneyard', n: '4', kicker: 'CHAPTER 4', name: 'The Boneyard', line: 'There is no bridge. There is a great deal of junk.', when: 'Noon, and a storm coming', outro: 'You kept the skyhook. Hollis would have wanted somebody to.', key: 38, look: 'storm', size: [96, 224], z0: -32, wind: [0.48, -0.88], sticks: 0, creep: 0.12,
  weather: { gusts: { every: [9, 15], len: [5, 7.5] }, tumble: 3, thunder: 17, wall: true, devils: { every: [24, 40], x0: -26, x1: 26, z0: 122, z1: 166 }, tell: 'There. When it blows like that they cannot hear a boot. RUN, and stop when it stops.' },
  height(x, z) {
    const d = past(x, z), b = shore(x, z), i = isle(x, z), s1 = smooth(49.5, 44, z), s2 = smooth(90, 96, z) * smooth(118, 113, z), flat = smooth(116, 124, z);
    let y = 2.0 * s1 + 1.7 * s2 - 1.2 * smooth(110, 112, z) * s2 + 0.30 * fbm2(x * 0.16, z * 0.16, 3) * (1 - b); y += (0.12 * noise2(x * 0.3, z * 0.3) - y) * b * (1 - i); y += (0.62 + 0.12 * noise2(x, z) - y) * i * b; y += (1.7 * dunes(x, z, { seed: 21 }) - y) * flat * (1 - smooth(168, 173, z)); y += 1.3 * smooth(168, 174, z);
    y -= 19 * Math.max(crack(x, z, G1, 7.25), crack(x, z, G2, 7.75)); return y + wall(d, x, z, 17, 23);
  },
  rock(x, z) { return Math.max(smooth(-1.4, 0.6, past(x, z) - 2.6 * shore(x, z)), (1 - shore(x, z)) * smooth(118.5, 116.5, z), isle(x, z), smooth(170, 172, z)); }, quick: (x, z) => bog(x, z),
  intro: () => [{ p: [15, 15, 118], l: [0, 1, 84] }, { p: [-12, 9, 46], l: [0, 1, 70] }, { p: [9, 6, 14], l: [-3, 2, 4] }], introLen: 8,
  build(G, W) {
    W.limit = { x0: -44, x1: 44, z0: -20, z1: 188, pit: -9 }; this.said = {}; this.left = []; const L = G.land, S = (t, x, z, o) => G.things.spawn(t, x, z, o), K = (t, x, z, o = {}) => { const s = G.stock(t, x, z, { leash: 500, again: 6, ...o }); this.left.push(s); return s; };
    // ── the shed, and what is on the bench ──
    W.checkpoint({ id: 'a', x: 0, z: -7, yaw: 0, name: '' }); const h = G.build.house({ id: 'shed', x: -8.5, z: 8, rot: Math.PI / 2, nx: 2, nz: 2, front: '.d', back: 'wo', left: 'ww', right: 'wo', facade: null, floor: 0.4 }); h.scrap = true;
    const bx = -1.6, bz = 4.2, by = L.height(bx, bz); W.fixture('kit', ['drum'], bx - 0.75, bz, { shapes: [['cyl', 0.45, 0.3, 0, 0.45, 0]], y: by + 0.45 }); W.fixture('kit', ['drum'], bx + 0.75, bz, { y: by + 0.45 }); const top = W.fixture('yard', ['door'], bx, bz, { y: by + 0.94, rot: Math.PI / 2, shapes: [['box', 0.5, 0.04, 1.05, 0, 0, 0], ['box', 0.4, 0.45, 1.0, 0, -0.5, 0]], surface: 'wood' }); void top;
    const hk = (this.model = G.models.whole('tools', 'hook_body', 'hook_coil', 'hook_dial')); hk.position.set(bx + 0.15, by + 1.10, bz + 0.02); hk.rotation.set(0, Math.PI / 2, 1.45); hk.scale.setScalar(1.25); hk.traverse((o) => { o.castShadow = true; }); W.root.add(hk); const lit = W.lamp(bx, by + 1.5, bz, { color: 0xffa040, power: 0, size: 1.8 }); W.tick(() => { hk.visible = !G.weapons.hook; lit.on = !G.weapons.hook && G.time % 1.2 < 0.7; });
    W.use({ x: bx, z: bz, r: 2.4, label: 'TAKE THE SKYHOOK', when: () => !G.weapons.hook, fn: () => { const w = G.weapons; w.hook = true; w.tool = 'hook'; G.L.kit.hook = true; if (G.L.saved) G.L.saved.hook = true; G.sfx.pick(); G.note('THE SKYHOOK', 2.4); G.goal('Look at something loose and lift it'); this.say(G, 'got', 'You ever been sent to fetch a skyhook? Hollis went and built one. Look at something, and squeeze.'); } });
    // ── the crack ──
    // the old footbridge left its footings: level seats, a boot high, on both rims, so a beam laid over them is seen to be over them
    const sill = (x, z, up) => { const y = L.height(x, z) + up; W.fixture('yard', ['sill', 'sill_iron'], x, z, { y, shapes: [['box', 1.5, 0.65, 0.45, 0, -0.65, 0]], surface: 'rock' }); }; sill(0, 26.0, 0.30); sill(0, 35.0, 0.26); sill(0, 105.5, 0.40); sill(0, 115.0, 0.16);
    K('timber', 7.5, 15, { yaw: 1.35 }); S('girder', 9, 10.5, { yaw: 1.2 }); S('wreck', -13, 19, { yaw: 0.5 }); S('crate', 3.4, 9); S('crate', 4.3, 9.3); S('tyre', 2.4, 13); S('tyre', 2.5, 13.1, {}); S('drum', 5, 12); S('fridge', 13.5, 6, { yaw: -0.6 }); S('juke', 12.5, 3.2, { yaw: -1 }); S('bath', 11.5, 21, { yaw: 0.4 });
    W.zone({ x: 0, z: 23, w: 40, d: 5 }, () => { G.goal('Get across the crack'); this.say(G, 'crack', 'The footbridge went in the spring. There is a mine timber in that pile as long as a bus.'); }); W.fixture('growth', ['pole'], -2.6, 26.0, { s: 0.42 }); W.fixture('growth', ['pole'], 2.2, 35.2, { s: 0.42 });
    // ── the soup ──
    W.checkpoint({ id: 'b', x: 0, z: 38.5, yaw: 0, name: 'THE FAR SIDE', r: 7, fn: () => { G.goal('Cross the soup. Wood floats'); this.say(G, 'soup', 'That is the soup. It has no bottom that anybody found. Wood floats in it. Iron does not. An empty drum floats best of all.'); } });
    K('pallet', -5.5, 44, { yaw: 0.3 }); K('pallet', -5.2, 44.2, { yaw: 0.1 }); K('plank', 3.6, 43.4, { yaw: 1.4 }); K('plank', 3.8, 44.4, { yaw: 1.5 }); for (const [x, z] of [[8, 42], [8.8, 42.4], [8.3, 43.1], [9.4, 43.4]]) K('drum', x, z); K('bath', 0.8, 46.2, { yaw: 0.7 }); K('door', -9.6, 42.5, { yaw: 1.0 }); S('engine', 11.8, 45, { yaw: 0.5 }); S('engine', -12, 40, { yaw: 2 }); S('fridge', -13.5, 45, { yaw: 1.9 }); S('girder', -14, 36.6, { yaw: 1.5 }); S('wreck', 14, 37, { yaw: 2.2 });
    W.checkpoint({ id: 'c', x: ISLES[0][0], z: ISLES[0][1], yaw: 0.45, name: 'HALF WAY', r: 3.6, fn: () => { G.goal('Take your bridge up behind you, and go on'); this.say(G, 'again', 'Now take your bridge up behind you. You are going to want it again.'); } }); S('drum', ISLES[1][0] + 1.5, ISLES[1][1] - 0.5); S('crate', ISLES[1][0] - 1, ISLES[1][1] + 1.2); S('tyre', ISLES[0][0] + 1.8, ISLES[0][1] + 1.4);
    // sunk long ago, and the crane that was supposed to get them out
    W.fixture('sedan', ['sedan', 'sedan_glass', 'sedan_chrome', 'sedan_tyres'], -14, 73, { rot: 2.1, y: -0.35 }).rotation.x = -0.75; W.fixture('sedan', ['sedan', 'sedan_glass', 'sedan_chrome', 'sedan_tyres'], 15, 60, { rot: 0.4, y: -0.55 }).rotation.z = 0.6; W.fixture('truck', ['body', 'hood', 'glass', 'under', 'tyres', 'hubs'], 14.5, 88, { rot: 2.6, y: -1.0 }).rotation.x = 0.35;
    const cx = -15.5, cz = 80, cy = -0.8; W.fixture('yard', ['crane'], cx, cz, { rot: 1.75, y: cy, shapes: [['box', 1.7, 6, 0.14, 0, 5.5, 1.5], ['box', 1.7, 6, 0.14, 0, 5.5, -1.5], ['box', 0.14, 6, 1.7, 1.5, 5.5, 0], ['box', 0.14, 6, 1.7, -1.5, 5.5, 0]] }); const jib = (d) => ({ x: cx + Math.sin(1.75) * d, y: cy + 12.8, z: cz + Math.cos(1.75) * d }); { const a = jib(13.6), b = jib(9.4); const E = S('engine', a.x, a.z, { y: a.y - 8.4, asleep: false }); E.noLift = true; G.tethers.tie({ T: E, o: [0, 0.42, 0] }, a, 7.6).keep = true; const F = S('fridge', b.x, b.z, { y: b.y - 6.4, asleep: false }); F.noLift = true; G.tethers.tie({ T: F, o: [0, 0.78, 0] }, b, 5).keep = true; }
    // ── the balance ──
    W.checkpoint({ id: 'd', x: 0, z: 97, yaw: 0, name: 'DRY LAND', r: 8, fn: () => { G.goal('Get across. Nothing is long enough'); this.say(G, 'bal', 'Nothing there is long enough by itself. So put something heavy on the end you are not standing on, walk out, and jump.'); } }); K('plank', -5, 99.5, { yaw: 1.3 }); K('plank', -5.2, 100.4, { yaw: 1.6 }); K('girder', 6.5, 100, { yaw: 1.5 }); K('engine', 3, 102.5, { yaw: 0.4 }); K('engine', 9.6, 103, { yaw: 1.4 }); S('drum', -9.5, 101); S('drum', -10.2, 100.4); S('wreck', -12, 95.5, { yaw: 1.9 }); S('door', 11.5, 98, { yaw: 0.6 });
    // ── the flats ──
    W.checkpoint({ id: 'e', x: 0, z: 116.2, yaw: 0, name: 'THE FLATS', r: 7, fn: () => { G.goal('Cross the live sand'); this.wait = 0.9; } }); this.moment = storm(G, W);
    STONES.forEach(([x, z, s], i) => { W.rock(['slab_a', 'mesa', 'slab_b', 'slab_a'][i], x, z, { s: i === 1 ? [0.42, 0.3, 0.42] : s * 1.1, rot: i * 1.3 }); }); W.checkpoint({ id: 'f', x: STONES[1][0], z: STONES[1][1], yaw: -0.8, name: 'HIGH GROUND', r: 5, fn: () => { G.weather.front(0.9, 40); G.fx.later(4, () => this.moment.again()); } });
    for (const [t, x, z, o] of [['pallet', -3, 121, { yaw: 0.4 }], ['pallet', 3.5, 121.6, { yaw: 1 }], ['door', 0.5, 120.8, { yaw: 0.2 }], ['pallet', -8, 132.5, { yaw: 0.3 }], ['drum', 9, 146], ['drum', 9.7, 145.5], ['crate', 6.4, 146.2], ['door', -4, 151, { yaw: 1 }], ['plank', -12.4, 146.6, { yaw: 0.5 }]]) S(t, x, z, o); for (const [x, z, r] of [[-19, 139, 0.6], [17, 133, 2.4], [19, 156, 1.1], [-17, 163, 2.8]]) S('wreck', x, z, { yaw: r }); S('fridge', 13, 150, { yaw: 1 }); S('tank', -14, 147); S('fuel', 15, 143); const r2 = G.build.house({ id: 'ruin', x: 19, z: 146, rot: -Math.PI / 2 + 0.2, nx: 2, nz: 2, front: 'w.', back: 'wo', left: 'w.', right: 'ow', porch: false, roof: false, floor: 0.5 }); r2.scrap = true;
    W.zone({ x: 0, z: 178, w: 30, d: 8 }, () => G.win()); W.lamp(0, L.height(0, 176) + 4.4, 176, { color: 0xffc070, power: 60, size: 3 }); W.fixture('town', ['post'], 0, 176, { s: 1.7, surface: 'wood', shapes: [['box', 0.1, 2, 0.1, 0, 2, 0]] });
    // ── dressing ──
    W.wire([[-17, -16], [-18, 10], [-17, 38]]); W.wire([[30, 120], [31, 144], [28, 166]]); W.scatter(71, 60, -38, 120, 38, 168, (x, z) => Math.abs(x) > 14); W.scatter(72, 20, -18, -16, 18, 24, (x, z) => Math.abs(x) > 9); W.pebbles(73, 200, -20, -16, 20, 48); W.pebbles(74, 60, -18, 94, 18, 118); W.buttes([[-210, 360, 1.5, 0.5], [160, 420, 1.7, 2], [330, 140, 1.2, 3], [-360, 60, 1.6, 1]]);
    for (const [x, z, r, s] of [[-17, 26, 1, 0.9], [17, 22, 2, 0.8], [16, 95, 0.4, 0.8], [-17, 104, 2.2, 0.9]]) W.rock('boulder_b', x, z, { s, rot: r, y: -0.3 }); for (const [x, z] of [[-10.5, 57], [12, 70], [-10, 77]]) W.decor('ribs', x, z, { s: 1.8, y: 0.1 }); for (const [x, z, s] of [[12, 66, 1.1], [-12, 60, 0.9], [2, 87.6, 0.8]]) W.decor('deadtree', x, z, { s });
    const C = G.cloths, hh = (x, z) => L.height(x, z); W.fixture('growth', ['pole'], -13.5, 1.5, { s: 0.45 }); W.fixture('growth', ['pole'], -13.5, -4.5, { s: 0.45 }); C.hang(-13.5, hh(-13.5, 0) + 2.7, 1.2, 1.5, 1.7, Math.PI, { color: [0.62, 0.55, 0.46] }); C.hang(-13.5, hh(-13.5, 0) + 2.7, -0.7, 0.9, 1.1, Math.PI, { color: [0.50, 0.12, 0.08] }); C.hang(-13.5, hh(-13.5, 0) + 2.7, -2.0, 1.9, 1.5, Math.PI, { color: [0.30, 0.38, 0.42] });
    // surveyors' flags: they lift before you feel it
    for (const [x, z] of [[-3.4, 24.8], [3, 37], [-7.5, 52 - 3.4], [ISLES[1][0] + 2.4, ISLES[1][1] + 1.6], [4.6, 105], [-11.5, 126.5], [10.6, 142.5], [-9.5, 155.5], [8.4, 167]]) { const y = W.top(x, z); W.fixture('growth', ['pole'], x, z, { y, s: 0.40 }); C.hang(x, y + 2.75, z, 1.25, 0.62, Math.atan2(0.48, -0.88), { pins: 'pole', color: [0.78, 0.16, 0.05], step: 0.2, heavy: 1.5 }); }
    G.birds.vultures(0, 70, 3, 44); G.birds.crows(11, 24, 5); G.birds.crows(ISLES[1][0], ISLES[1][1], 6, { r: 1.8 }); G.birds.crows(-9, 128, 6, { r: 2 }); G.birds.crows(-7, 154, 6, { r: 2 }); G.birds.crows(18, 134, 5, { r: 3 });
    const b = { x0: -34, x1: 34, z0: 121, z1: 168 }; for (const [x, z] of [[-16, 142], [16, 158]]) G.addWorm({ home: { x, z, bounds: { ...b }, asleep: true }, size: 0.95, hp: 5 }); G.goal('Find the skyhook. It is on the bench');
  },
  /** what she has to say about the live sand, once the sky has been seen to */
  flats(G) { this.say(G, 'flat', 'Now. Live sand, and two of them in it. They cannot feel a thing that does not touch it. Set it down soft, walk on it, bring it along.'); this.say(G, 'storm', 'And when it blows, they are deaf.'); },
  onRespawn() { this.moment.reset(); },
  say(G, k, t, o) { if (this.said[k]) return; this.said[k] = 1; G.say('DOT', t, o); },
  start(G) { G.say('DOT', 'So that was our ride. I went back up. I am on the air again.'); G.say('DOT', 'Funny thing. I started talking, and the big one settled right down. I do not care for that.'); G.say('DOT', 'Anyway. That is Hollis\'s boneyard. Everything that ever broke in this valley is in there.'); G.say('DOT', 'He had a thing he lifted engines with. He called it the skyhook. Look on the bench by the shed.'); },
  onLift(G, T) { if (this.said.first) return; this.said.first = 1; G.say('DOT', 'There. Weighs nothing now, does it? You can turn it, push it out, pull it in. Set it down soft, or let it have it.'); void T; },
  update(G, dt) { const M = this.moment, P = G.player; if (this.wait > 0 && !M.over && P.alive && P.ground && !P.onSand && !P.takenBy && (this.wait -= dt) <= 0) M.go(); M.update(dt); if (G.L.cp >= 4) for (const w of G.worms) w.asleep = false; for (const s of this.left) if (!s.T.gone && s.T.p.y < -7) s.T.remove(); },
};
