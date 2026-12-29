// SANGE on the TV: one flash after another, and then they all fall; a blow turned, the one cut that ends him, and the light he leaves going to an open
// hand; the last swordsman throws the fire of the mask you left, and loses it; a man who
// goes under a sweep, and is met where he comes up; and in the rain, the one with the banner.
// Every blow is a real key press. The fights are set up through handles appended to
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
  { // cut before he struck; then the next one, and the next, while the light lasts. And then they fall
    frames: 84,
    async setup(p) {
      await stage(p, { x: 0, z: 2.4, yaw: Math.PI, seed: 11, foes: [['ronin', 1.6, .1], ['bandit', 3.3, -1.7], ['spear', 4.6, 1.5], ['bandit', 6.2, -.5], ['zombie', 8.6, 1.6], ['zombie', 9, -1.8]] });
      await p.eval(() => { T.players[0].mercy = 0; for (const e of foes) e.ai = () => 0; foes[0].attack('cut'); });
      for (let i = 0; i < 60 && await p.eval(() => { const a = foes[0].atk; return a && a.phase === 'w' && a.dw - a.t > .36; }); i++) await quiet(p, 1000 / 60);
    },
    async frame(p, i) {
      await lens(p, i / 60, [-2.2, 2.7, 1.25, 1.9, -.3, 1.15], [-.6, 3.1, 1.25, 4.2, 0, 1.0]);
      const [left, on, to] = await p.eval(() => { const a = foes[0].atk; return [a && a.phase === 'w' ? a.dw - a.t : 9, !!T.FLASH.by, !!T.FLASH.to]; });
      if (!this.hit && left < .25) { this.hit = i + 1; await tap(p, 'KeyJ'); }
      if (on && to && (this.wait = (this.wait || 0) + 1) >= 2) { this.wait = 0; await tap(p, ['KeyK', 'KeyL', 'KeyJ'][(this.k = (this.k || 0) + 1) - 1] || 'KeyJ'); }
      if (process.env.LOG) console.log(i, left.toFixed(2), on, to, this.hit);
    },
  },
  { // turned, opened, ended; and what he was comes to you
    frames: 54,
    async setup(p) {
      await stage(p, { x: -1, z: 1.4, yaw: Math.PI / 2, seed: 8, foes: [['ronin', 1.75, 0], ['zombie', 4.6, -2.6], ['spear', 5.6, -1.5], ['zombie', 5.2, 1.9]] });
      await p.eval(() => { T.players[0].mercy = 0; const o = foes[0], e = foes[0] = T.plated(o.pos.x, o.pos.z); e.yaw = o.yaw; T.gone(o); e.ai = () => 0; }); await quiet(p, 350); await p.eval(() => foes[0].attack('cut'));
      for (let i = 0; i < 40 && await p.eval(() => { const a = foes[0].atk; return a && a.phase === 'w' && a.dw - a.t > .20; }); i++) await p.run(1000 / 30);
    },
    async frame(p, i) {
      await lens(p, i / 62, [.9, 3.3, 1.2, 1.0, 0, 1.2], [.2, 2.9, .95, 1.1, -.1, 1.15]);
      if (!this.turned && await p.eval(() => { const a = foes[0].atk; return a && a.phase === 'w' && a.dw - a.t < .1; })) { this.turned = i + 1; await tap(p, 'Space'); }
      if (this.turned && i === this.turned + 11) await tap(p, 'KeyJ');
    },
  },
  { // the last swordsman has the mask you left. Through the fire, and off it comes
    frames: 56,
    async setup(p) {
      await p.eval(() => { __reseed(21); T.field(); T.last({ fox: 1 }); }); await quiet(p, 5200); for (let i = 0; i < 60 && !await p.eval(() => T.wrath.now); i++) await quiet(p, 100);
      await p.eval(() => { const e = T.run.marked, q = T.players[0]; window.foes = [e]; e.state = 'fight'; e.atk = null; e.evT = e.stagger = e.showT = 0; e.cd = 9; q.pos.set(0, 0, 2.6); e.pos.set(0, 0, -1.9); e.yaw = 0; q.yaw = Math.PI; T.wrath.t = 9; e.hp = T.wrath.floor(0) + .5; e.think = e.ai; e.ai = () => 0;
        window.at = (f, r) => [r, 2.6 - f]; window.aim = (a, b) => Math.atan2(b.pos.x - a.pos.x, b.pos.z - a.pos.z); }); await quiet(p, 500); await p.eval(() => { T.wrath.t = 0; }); await p.run(330);
    },
    async frame(p, i) {
      await lens(p, i / 62, [-2.6, 1.7, 1.25, 2.4, -.1, 1.25], [.7, 3.5, 1.05, 3.5, -.9, 1.25]); await play(p, i, [[15, 'KeyA', 1], [17, 'ShiftLeft'], [27, 'KeyA', 0]]);
      if (i === 31) { await p.eval(() => { const q = T.players[0]; q.yaw = aim(q, foes[0]); }); await tap(p, 'KeyL'); }
    },
  },
  { // he goes under your sweep; but where he comes up, the next cut is there already
    frames: 46,
    async setup(p) {
      await stage(p, { x: 0, z: 1.6, yaw: Math.PI, seed: 5, foes: [['ronin', 1.7, 0, { clad: 0, iron: false, guards: false, bound: true, hp: 2, maxHp: 2 }], ['bandit', 4.4, -2], ['spear', 4.8, 1.9], ['zombie', 7, .4]] });
      await p.eval(() => { T.NIMBLE.ronin = 99; const q = T.players[0]; q.missT = 0; foes.forEach((e, i) => { if (i) e.ai = () => 0; }); }); await quiet(p, 300); await p.eval(() => { const [e] = foes; [e.pos.x, e.pos.z] = at(1.7, 0); e.windT = 0; e.cd = 9; });
    },
    async frame(p, i) {
      await lens(p, i / 46, [-.3, 3.2, 1.0, 1.0, 0, .95], [.5, 2.7, .95, 1.2, 0, 1.0]); if (i === 3) await tap(p, 'KeyK');
      if (!this.hit && i > 6 && await p.eval(() => foes[0].offT > 0 || foes[0].evDir === 'low' && foes[0].evT > 0 && foes[0].evT < .12)) { this.hit = i; await tap(p, 'KeyJ'); } if (process.env.LOG) console.log(i, this.hit, await p.eval(() => [foes[0].evT, foes[0].offT, foes[0].hp]));
    },
  },
  { // rain, and the one with the banner: up goes his sword, the sky lights up, and two of them come at once
    frames: 36,
    async setup(p) {
      await p.eval(() => { T.sky('rain'); }); await stage(p, { x: 0, z: 2.4, yaw: Math.PI, seed: 17, foes: [['chief', 5.2, -.2], ['bandit', 2.6, -2.6], ['ronin', 2.5, 2.7], ['spear', 7.2, 1.7], ['zombie', 7.6, -2.2]] });
      await p.eval(() => { const q = T.players[0]; q.mercy = 0; foes.forEach((e, i) => { e.bound = true; e.itch = 99; if (i > 2) e.ai = () => 0; }); foes[0].callCD = 99; }); await quiet(p, 700); await p.eval(() => { foes[0].callT = .36; foes[0].calls = 1; });
    },
    async frame(p, i) {
      await lens(p, i / 40, [-1.9, 1.0, 1.0, 4.2, -.2, 1.75], [-1.5, .5, .95, 4.4, -.2, 1.6]); if (i === 7) await p.eval(() => T.sheet());
    },
  },
];

module.exports = {
  url: '?graphics=full',          // sharp, however slow the machine that films it
  async ready(p) {
    p.page.setDefaultTimeout(120000);          // the first of some things takes a slow machine half a minute
    await p.page.route('**/sange/main.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(MAIN, 'utf8') + `
      const __place = await import('./place.js?v=24'); pacer.due = () => true;                    // the tape has its own clock
      { const R = __place.renderer, real = R.render.bind(R); let blind = false; R.render = (s, c) => { if (!blind) real(s, c); };
        window.T = { FLASH, NIMBLE, sheet, sky(id) { run.sky = id; setWeather({ rain: { rain: 1, dull: 1, fall: .5 }, fog: { fog: 1, fall: .6 } }[id] || {}, true); }, pair() { this.field(); run.stage = 3; run.asPair = true; enterStage({ type: 'boss', host: 'oni', view: 0, mask: '' }); run.adds = 1e9; players[0].mercy = 1e9; }, lords() { return enemies.filter(e => e.kind === 'lord' || e.K.poise); }, get players() { return players; }, get dragon() { return dragon; }, get run() { return run; }, wrath, omens, home(o) { Object.assign(NIGHT, o); for (const e of enemies) e.remove(); enemies.length = 0; start({ kind: 'kb' }, 'horde'); window.__camO = null; }, last(left) { run.stage = 11; run.left = left; enterStage({ type: 'boss', host: 'master', view: 0, mask: '' }); run.adds = 1e9; players[0].mercy = 1e9; }, faces() { const h = dragon.head.position, c = __place.cam, v = h.clone().project(c), d = c.position.clone().sub(h); return Math.abs(v.x) < .75 && v.y > -.3 && v.y < .7 && v.z < 1 && d.length() < 17 && dragon.vel.clone().normalize().dot(d.normalize()) > .15; }, wyrm() { this.field(); run.stage = 7; enterStage(roadsFor(run.seed, 7)[0]); players[0].mercy = 1e9; }, spawn: SPAWN, plated(x, z) { const e = enlist({ x, z, yaw: 0, kind: 'ronin', clad: 2 }, { state: 'fight' }); e.riseT = 0; e.pup.veil = 0; return e; }, gone(e) { enemies.splice(enemies.indexOf(e), 1); e.remove(); }, give(l) { for (const k of Object.keys(held)) delete held[k]; for (const [m, v] of l) held[m + ':' + v] = 1; }, carry(i, id) { spirits.enter(window.foes[i], id, players[0], 1, 0); }, hush(on) { blind = on; }, calm() { hitStop = slowT = shake = 0; },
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
  still: 116,
};
