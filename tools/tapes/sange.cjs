// SANGE on the TV: the dead walk out of the mist, the fox is on the cut and the crane on the
// sweep, and the two meet in one of them; two of you put your swords in one man at once; the
// last swordsman throws the fire of the mask you left, and loses it; and the dragon's storm.
// Every blow is a real key press, but for the second player's: he has no keys here. The fights are set up through handles appended to
// main.js as it is served (nothing on disk changes) and filmed through the game's
// own camera seam, window.__camO.
const fs = require('node:fs'), path = require('node:path');
const MAIN = path.resolve(__dirname, '../../sange/main.js');
const only = process.env.SHOT ? process.env.SHOT.split(',').map(Number) : null;

// the player at (x, z) facing yaw; at(f, r) is f metres away from the camera and r to its right
const stage = (p, o) => p.eval((o) => {
  __reseed(o.seed); T.field(); T.give(o.gifts || []); const q = T.players[0], s = Math.sin(o.yaw), c = Math.cos(o.yaw);
  window.at = (f, r) => [o.x + s * f - c * r, o.z + c * f + s * r]; window.aim = (a, b) => Math.atan2(b.pos.x - a.pos.x, b.pos.z - a.pos.z);
  [q.pos.x, q.pos.z] = at(0, 0); q.ki = o.ki || 0;
  window.foes = o.foes.map(([kind, f, r, more]) => { const e = T.spawn[kind](...at(f, r)); if (e.state !== 'fight') { e.state = 'fight'; e.riseT = 0; } e.yaw = aim(e, q); e.cd = 9; return Object.assign(e, more || {}); });
  q.yaw = aim(q, foes[0]);
}, o);
const quiet = async (p, ms) => { await p.eval(() => T.hush(true)); await p.run(ms); await p.eval(() => { T.hush(false); T.calm(); }); };
const tap = async (p, k) => { await p.page.keyboard.down(k); await p.page.keyboard.up(k); };
const play = async (p, i, list) => { for (const [f, k, on] of list) if (f === i) await (on === undefined ? tap(p, k) : on ? p.down(k) : p.up(k)); };
const lens = (p, u, a, b = a) => p.eval(([u, a, b]) => {
  const e = u * u * (3 - 2 * u), m = a.map((v, i) => v + (b[i] - v) * e), [px, pz] = at(m[0], m[1]), [lx, lz] = at(m[3], m[4]);
  window.__camO = { p: [px, m[2], pz], l: [lx, m[5], lz] };
}, [Math.min(1, Math.max(0, u)), a, b]);

const shots = [
  { // out of the mist, and through them
    frames: 74,
    async setup(p) { await stage(p, { x: 0, z: 1, yaw: Math.PI, seed: 11, gifts: [['fox', 'cut'], ['crane', 'sweep']], foes: [['ronin', 1.7, .5], ['bandit', 2, -.9], ['zombie', 2.7, 1.5], ['zombie', 4.2, .3], ['spear', 5, 1.8], ['zombie', 5.6, -1.3], ['bandit', 6.4, .9]] }); await quiet(p, 500); },
    async frame(p, i) { await lens(p, i / 74, [-1.9, -3.3, 1.25, 1.4, .6, 1.1], [-.9, -3.7, .98, 2.5, -.1, 1.1]); await play(p, i, [[8, 'KeyJ'], [22, 'KeyK'], [42, 'KeyJ'], [56, 'KeyL']]); },
  },
  { // two of you, and one of him: both swords in one body at the same moment
    frames: 46,
    async setup(p) {
      await p.eval(() => { T.field(); T.friend(); });
      await stage(p, { x: -1.5, z: 1, yaw: Math.PI / 2, seed: 5, foes: [['ronin', 1.5, 0], ['zombie', 2.5, -1.7], ['bandit', .3, -2.1], ['spear', 3.9, -3.2], ['zombie', -.9, -3.6]] });
      await p.eval(() => { const m = T.players[1]; m.pos.set(1.5, 0, 1); m.yaw = -Math.PI / 2; m.mercy = 1e9; T.players[0].yaw = Math.PI / 2; Object.assign(foes[0], { hp: 6, maxHp: 6, guards: false, yaw: 0 }); foes[0].ai = () => 0; }); await quiet(p, 350);
    },
    async frame(p, i) { await lens(p, i / 46, [1.5, 4.1, 1.15, 1.5, 0, 1.15], [1.0, 3.5, .95, 1.5, 0, 1.2]); if (i === 9) { await tap(p, 'KeyJ'); await p.eval(() => T.players[1].acts.push('cut')); } },
  },
  { // the last swordsman has the mask you left. Through the fire, and off it comes
    frames: 76,
    async setup(p) {
      await p.eval(() => { __reseed(21); T.alone(); T.last({ fox: 1 }); }); await quiet(p, 5200); for (let i = 0; i < 60 && !await p.eval(() => T.wrath.now); i++) await quiet(p, 100);
      await p.eval(() => { const e = T.run.marked, q = T.players[0]; window.foes = [e]; e.state = 'fight'; e.atk = null; e.evT = e.stagger = e.showT = 0; e.cd = 9; q.pos.set(0, 0, 2.6); e.pos.set(0, 0, -1.9); e.yaw = 0; q.yaw = Math.PI; T.wrath.t = 9; e.hp = T.wrath.floor(0) + .5; e.think = e.ai; e.ai = () => 0;
        window.at = (f, r) => [r, 2.6 - f]; window.aim = (a, b) => Math.atan2(b.pos.x - a.pos.x, b.pos.z - a.pos.z); }); await quiet(p, 500); await p.eval(() => { T.wrath.t = 0; });
    },
    async frame(p, i) {
      await lens(p, i / 76, [-2.6, 1.7, 1.25, 2.4, -.1, 1.25], [.7, 3.5, 1.05, 3.5, -.9, 1.25]); await play(p, i, [[25, 'KeyA', 1], [27, 'ShiftLeft'], [37, 'KeyA', 0]]);
      if (i === 41) { await p.eval(() => { const q = T.players[0]; q.yaw = aim(q, foes[0]); }); await tap(p, 'KeyL'); }
    },
  },
  { // the storm the dragon brings, and you under it. Seen the way the player sees it
    frames: 60,
    async setup(p) {
      await p.eval(() => { __reseed(21); T.wyrm(); }); await quiet(p, 5200);
      await p.eval(() => { const d = T.dragon; d.hp = d.maxHp * .45; }); for (let i = 0; i < 500 && !await p.eval(() => T.omens.length && T.omens[0].t > .35 && T.omens[0].t < .55 && T.faces()); i++) await quiet(p, 66);          // until lightning is on its way and her face is in the picture
    },
    async frame(p, i) { await play(p, i, [[4, 'KeyA', 1], [9, 'ShiftLeft'], [26, 'KeyA', 0], [30, 'KeyD', 1], [34, 'ShiftLeft'], [50, 'KeyD', 0]]); },
  },
];

module.exports = {
  url: '?graphics=full',          // sharp, however slow the machine that films it
  async ready(p) {
    await p.page.route('**/sange/main.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(MAIN, 'utf8') + `
      const __place = await import('./place.js?v=16'); pacer.due = () => true;                    // the tape has its own clock
      { const R = __place.renderer, real = R.render.bind(R); let blind = false; R.render = (s, c) => { if (!blind) real(s, c); };
        window.T = { get players() { return players; }, get dragon() { return dragon; }, get run() { return run; }, wrath, omens, friend() { if (players.length < 2) joinPlayer({ kind: 'pad', index: 3 }); }, alone() { this.field(); while (players.length > 1) { const p = players.pop(); roster.pop(); p.remove(); } }, last(left) { run.stage = 11; run.left = left; enterStage({ type: 'boss', host: 'master', view: 0, mask: '' }); run.adds = 1e9; players[0].mercy = 1e9; }, faces() { const h = dragon.head.position, c = __place.cam, v = h.clone().project(c), d = c.position.clone().sub(h); return Math.abs(v.x) < .75 && v.y > -.3 && v.y < .7 && v.z < 1 && d.length() < 17 && dragon.vel.clone().normalize().dot(d.normalize()) > .15; }, wyrm() { this.field(); run.stage = 7; enterStage(roadsFor(run.seed, 7)[0]); players[0].mercy = 1e9; }, spawn: SPAWN, give(l) { for (const k of Object.keys(held)) delete held[k]; for (const [m, v] of l) held[m + ':' + v] = 1; }, carry(i, id) { spirits.enter(window.foes[i], id, players[0], 1, 0); }, hush(on) { blind = on; }, calm() { hitStop = slowT = shake = 0; },
          field() { if (mode !== 'play') start({ kind: 'kb' }, 'horde'); for (const e of enemies) e.remove(); enemies.length = 0; run.queue.length = 0; run.queue.push('zombie'); run.pulse = 1e9; run.t = 0; players[0].mercy = 1e9; players[0].atk = null; window.__camO = null; } }; }` }));
    await p.page.addInitScript(() => {
      let a = 1; window.__reseed = (n) => { a = n * 7919 | 0; };
      Math.random = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    });
    await p.page.reload({ waitUntil: 'load' });
    await p.page.waitForFunction(() => window.T && window.__sange && document.querySelector('.sange-boot')?.hidden !== false, null, { polling: 100, timeout: 60000 });
    await p.hide('.arcade-home, .sange-boot, .sange-quality, #title, #hud, #card, #msg, #boons, #touch, #tune, #tuneBtn, #over, #pause, #edges, #floaters');
  },
  // a night opens with the camera coming down into the clearing: let it land first
  async start(p) { await p.eval(() => T.field()); await quiet(p, 2600); },
  shots: only ? only.map((i) => shots[i]) : shots,
  still: 90,
};
