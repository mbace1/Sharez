// SANGE on the TV: dawn, the grey wood after dark, the dragon, the kiai at dawn. Every
// blow is a real key press; the fights are set up through the game's own
// spawners and handles appended to main.js as it is served (nothing on disk
// changes), and filmed through its own camera seam, window.__camO. Two of the
// game's own effects are held back for the lens: a kill's white flash is
// thinner and lasts T.flash frames, and T.colour keeps the slow motion from draining the picture.
const fs = require('node:fs'), path = require('node:path');
const MAIN = path.resolve(__dirname, '../../sange/main.js');
const only = process.env.SHOT ? process.env.SHOT.split(',').map(Number) : null;

// a mode and its light, the player at (x, z), and a view that looks along yaw.
// at(f, r) is then f metres away from the camera and r to its right.
const stage = (p, o) => p.eval((o) => {
  T.stage(o.watch); __reseed(o.seed); T.flash = o.flash || 99; T.colour = !!o.colour;
  const q = T.players[0], s = Math.sin(o.yaw), c = Math.cos(o.yaw);
  window.__camO = null;
  window.at = (f, r) => [o.x + s * f - c * r, o.z + c * f + s * r];
  window.aim = (a, b) => Math.atan2(b.pos.x - a.pos.x, b.pos.z - a.pos.z);
  [q.pos.x, q.pos.z] = at(0, 0); q.lastPos = null; q.feetInit = false;
  window.foes = (o.foes || []).map(([kind, f, r, more]) => { const e = T.foe(kind, ...at(f, r)); if (e.state === 'rise') { e.state = 'fight'; e.riseT = 0; } e.yaw = aim(e, q); return Object.assign(e, more || {}); });
  if (foes[0]) q.yaw = aim(q, foes[0]);
}, o);
const quiet = async (p, ms) => { await p.eval(() => T.hush(true)); await p.run(ms); await p.eval(() => { T.hush(false); T.calm(); }); };   // let time pass without drawing it
const tap = async (p, k) => { await p.page.keyboard.down(k); await p.page.keyboard.up(k); };
// [frame, key] taps, [frame, key, true|false] holds and lets go
const play = async (p, i, list) => { for (const [f, k, on] of list) if (f === i) await (on === undefined ? tap(p, k) : on ? p.down(k) : p.up(k)); };
// the camera: from and at, both as [away, right, up], eased from a to b
const lens = (p, u, a, b = a) => p.eval(([u, a, b]) => {
  const e = u * u * (3 - 2 * u), m = a.map((v, i) => v + (b[i] - v) * e), [px, pz] = at(m[0], m[1]), [lx, lz] = at(m[3], m[4]);
  window.__camO = { p: [px, m[2], pz], l: [lx, m[5], lz] };
}, [Math.min(1, Math.max(0, u)), a, b]);

const shots = [
  { // dawn, the last watch: the oni's club is turned, and the answer ends him
    frames: 62, speed: 1,
    async setup(p) {
      await stage(p, { watch: 3, x: 0, z: 1, yaw: 0, seed: 5, flash: 3, foes: [['oni', .3, 2.3, { cd: 9 }]] });
      await quiet(p, 700);
      await p.eval(() => { const e = foes[0]; [e.pos.x, e.pos.z] = at(.2, 2.35); e.hp = 2; e.cd = 0; });
      await quiet(p, 330); this.did = 0; this.speed = 1;
    },
    async frame(p, i) {
      await lens(p, i / 60, [-3.5, .5, .95, 0, .8, 1.3], [-2.7, .9, .9, 0, 1.2, 1.1]);
      const s = await p.eval(() => { const e = foes[0], a = e.atk; return { left: a && a.phase === 'w' ? a.dw - a.t : 9, rip: T.players[0].riposteT, dead: e.dead }; });
      if (this.did === 0 && s.left < .07) { await p.down('Space'); this.did = 1; }
      else if (this.did === 1 && s.rip > 0) { this.did = 2; this.at = i; await p.up('Space'); }
      if (this.did === 2 && i === this.at + 5) await tap(p, 'KeyJ');
      if (this.did === 2 && s.dead) { this.did = 3; this.end = i; }
      if (this.did === 3 && i > this.end + 8) this.speed = 2;      // the game holds the last blow for over a second
    },
  },
  { // the grey wood after dark: the dead close in, and three sweeps go through them
    frames: 58,
    async setup(p) {
      await stage(p, { x: 0, z: 0, yaw: .6, seed: 11, foes: [['zombie', .2, 1.75], ['zombie', 1.1, 1.5], ['zombie', -.7, 2.1], ['zombie', 1.6, 2.6], ['zombie', .3, 3], ['zombie', 1.9, .4], ['zombie', 2.6, 3.4], ['zombie', 1, 4], ['zombie', 3.2, 1.6], ['zombie', 0, 5]].map((e) => [...e, { cd: 3 }]) });
      await quiet(p, 330);
    },
    async frame(p, i) { await lens(p, i / 58, [-3.2, .1, .85, 0, .8, 1.2], [-2.9, .8, .85, 0, 1.2, 1.15]); await play(p, i, [[1, 'KeyK'], [17, 'KeyK'], [31, 'KeyK']]); },
  },
  { // the dragon dives, and is cut down out of the air
    frames: 48, speed: 1,
    async setup(p) {
      await stage(p, { x: 2.5, z: 0, yaw: 0, seed: 5, flash: 2, colour: true });
      await p.eval(() => { T.spawnDragon(); T.hush(true); T.players[0].yaw = -Math.PI / 2; });
      for (let i = 0; i < 900; i++) {
        await p.run(33);
        // it circles the glade; it dives once it is on the side the camera wants
        if (await p.eval(() => { const d = T.dragon, h = d.head.position; if (d.state === 'circle') { d.cycle = 1; d.stT = Math.abs(h.z - 1) < 1.5 && h.x < -5 ? 9 : 0; } return d.state === 'swoop' && h.distanceTo(T.players[0].pos) < 9.8; })) break;
      }
      await p.eval(() => { T.hush(false); T.calm(); T.dragon.hp = 1; }); this.speed = 1; this.end = this.did = 0;
    },
    async frame(p, i) {
      await lens(p, i / 44, [-5.3, .3, .6, 0, 1.5, 1.65], [-3.9, .8, .7, 0, 1.1, 1.25]);
      const [d, dead] = await p.eval(() => [T.dragon.head.position.distanceTo(T.players[0].pos), T.dragon.dead]);
      if (!this.did && d < 6.4) { this.did = 1; await tap(p, 'KeyJ'); }
      if (dead && !this.end) this.end = i;
      if (this.end && i > this.end + 8) { await p.eval(() => T.slow(0)); this.speed = 1.5; }    // the slow motion holds the cut, then the body comes down
    },
  },
  { // dawn again: surrounded, and the kiai, one cut that goes all the way round
    frames: 44, speed: 1,
    async setup(p) {
      await stage(p, { watch: 3, x: 0, z: 1, yaw: Math.PI / 4, seed: 5, flash: 2, colour: true, foes: [['ronin', .3, 1.9], ['ronin', .2, -1.9], ['spear', 1.7, 1.2], ['ronin', 1.8, -1], ['ronin', .9, -1.3], ['ronin', 2.4, .35]].map((e) => [...e, { cd: 3 }]) });
      await p.eval(() => { T.players[0].ki = 100; T.horde(); });      // the watches clear away all but four bodies; Horde keeps ten
      await quiet(p, 330); await tap(p, 'KeyG'); await quiet(p, 90); this.end = 0;
      await p.eval(() => {                                  // they circle while they wait: back to their marks, or the ring is different every time
        const q = T.players[0], marks = [[.4, 1.7], [.3, -1.65], [1.5, 1.35], [2.3, -.75], [1.4, -1.5], [2.5, .5]];
        [q.pos.x, q.pos.z] = at(0, 0);
        foes.forEach((e, i) => { [e.pos.x, e.pos.z] = at(...marks[i]); e.yaw = aim(e, q); e.kv.set(0, 0, 0); e.evT = 0; e.evCD = 9; e.atk = null; e.lastPos = null; e.feetInit = false; });
      });
    },
    async frame(p, i) {
      await lens(p, i / 40, [-3.4, -.05, 1, 0, .05, 1.1], [-3.05, .4, .85, 0, .2, 1]);
      if (!this.end && await p.eval(() => foes.some((e) => e.dead))) this.end = i;
      if (this.end && i > this.end + 8) await p.eval(() => T.slow(0));
    },
  },
];

module.exports = {
  async ready(p) {
    await p.page.route('**/sange/main.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(MAIN, 'utf8') + `
      postMat.uniforms.time = { get value() { return 0; }, set value(v) { if (T.colour) drama = 0; clearLens(); } };   // film grain that changes every frame costs a third of the file
      { let f = 0, n = 0; postMat.uniforms.flash = { get value() { return f; }, set value(v) { n = v > .02 ? n + 1 : 0; f = n > T.flash ? 0 : Math.min(v, .36); } }; }
      const fall = scene.children.find((o) => o.isInstancedMesh && o.count === 650), petal = new THREE.Matrix4(), petalAt = new V3();
      function clearLens() {                                                     // a petal right by the lens is a flat pink square: fold away the ones within two metres
        for (let i = 0; i < 650; i++) {
          fall.getMatrixAt(i, petal); const k = Math.min(1, Math.max(0, petalAt.setFromMatrixPosition(petal).distanceTo(cam.position) - 1.8) / .8);
          if (k < 1) { petal.scale(new V3(k, k, k)); fall.setMatrixAt(i, petal); }
        }
      }
      { const draw = renderer.render.bind(renderer);
        items.push = (it) => { it.g.visible = false; return Array.prototype.push.call(items, it); };   // what a kill drops glows like a lamp this close
        const tag = players => { for (const q of players) if (q.tag) q.tag.layers.set(31); };          // and so do the numbers over a band's heads
        const SPAWN = { zombie: spawnZombie, oni: spawnOni, archer: spawnArcher, spear: spawnSpear, shinobi: spawnShinobi,
          ronin(x, z) { const o = roninOpts(4, x, z, 0), e = new Fighter(o); e.opts = o; skill(e, 4); e.skill *= .7; enemies.push(e); return e; } };   // spawnHordeOne's swordsman
        window.T = {
          horde() { gameMode = 'horde'; horde.wave = 5; horde.rest = 9999; horde.toSpawn = 1; },
          flash: 99, colour: false, slow(s) { slowT = Math.min(slowT, s); },
          get players() { return players; }, get dragon() { return dragon; }, spawnDragon,
          foe: (kind, x, z) => SPAWN[kind](x, z),
          stage(watch) {
            start({ kind: 'kb' }, watch === undefined ? 'horde' : 'watches');
            if (watch === undefined) { horde.wave = 5; horde.rest = 9999; horde.toSpawn = 1; } else { watchN = watch; setPhase(watch, true); watchRun.wait = 0; watchRun.elapsed = 90; watchRun.splits = [20, 45, 70].slice(0, watch); }
            envSnap = true; this.calm();
          },
          calm() { hitStop = slowT = shake = flash = drama = 0; for (const P of [blood, sparks, fire, dust]) { P.l.fill(0); P.p.fill(-100); } },
          hush(on) { tag(players); renderer.render = on ? () => {} : draw; },
        }; }` }));
    await p.page.addInitScript(() => {
      let a = 1; window.__reseed = (n) => { a = n * 7919 | 0; };
      Math.random = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    });
    await p.page.reload({ waitUntil: 'load' });
    await p.page.waitForFunction(() => window.T && window.__sange && document.querySelector('.sange-boot')?.hidden !== false, null, { polling: 100, timeout: 60000 });
    await p.hide('.arcade-home, .sange-boot, .sange-quality, #title, #hud, #card, #msg, #boons, #touch, #tune, #tuneBtn, #over, #pause');
  },
  shots: only ? only.map((i) => shots[i]) : shots,
  still: 134,
};
