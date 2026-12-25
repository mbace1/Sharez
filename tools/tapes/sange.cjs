// SANGE on the TV: the dead walk out of the mist, the fox is on the cut and the crane on the
// sweep, and the two meet in one of them; the troll swings and misses; the kiai with the tiger
// on it, all the way round; and the dragon, at night, in the rain.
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
  { // out of the mist, and through them
    frames: 74,
    async setup(p) { await stage(p, { x: 0, z: 1, yaw: Math.PI, seed: 11, gifts: [['fox', 'cut'], ['crane', 'sweep']], foes: [['ronin', 1.7, .5], ['bandit', 2, -.9], ['zombie', 2.7, 1.5], ['zombie', 4.2, .3], ['spear', 5, 1.8], ['zombie', 5.6, -1.3], ['bandit', 6.4, .9]] }); await quiet(p, 500); },
    async frame(p, i) { await lens(p, i / 74, [-3.5, -.9, 1.35, .8, .25, 1.15], [-2.9, -.2, 1.0, 1, .35, 1.1]); await play(p, i, [[8, 'KeyJ'], [22, 'KeyK'], [42, 'KeyJ'], [56, 'KeyL']]); },
  },
  { // the troll brings his log down where you were
    frames: 62,
    async setup(p) { await stage(p, { x: 0, z: 1, yaw: Math.PI, seed: 5, foes: [['troll', 2.9, .3]] }); await quiet(p, 600); await p.eval(() => { const e = foes[0]; e.atk = null; e.attack('smash'); }); await quiet(p, 500); },
    async frame(p, i) {
      await lens(p, i / 62, [-3.7, 1.5, .8, 1.3, .25, 1.75], [-3.3, 1.2, 1, 1.4, .2, 1.5]);
      const left = await p.eval(() => { const a = foes[0].atk; return a && a.phase === 'w' ? a.dw - a.t : 9; });
      if (!this.did && left < .2) { this.did = i; await p.down('KeyD'); await tap(p, 'ShiftLeft'); }
      if (this.did && i === this.did + 5) await p.up('KeyD');
      if (this.did && i === this.did + 14) await tap(p, 'KeyK');
    },
  },
  { // surrounded, and the kiai
    frames: 50,
    async setup(p) { await stage(p, { x: 0, z: 1, yaw: Math.PI, seed: 5, ki: 100, gifts: [['tiger', 'kiai']], foes: [['ronin', 1.5, .9], ['zombie', .5, 1.8], ['bandit', 1.6, -.9], ['zombie', .3, -1.7], ['gaki', 2.3, 0], ['spear', 2.9, 1.7], ['zombie', 3, -1.7]] }); await quiet(p, 300); await p.eval(() => { T.carry(0, 'fox'); T.carry(5, 'deer'); }); await quiet(p, 60); },
    async frame(p, i) { await lens(p, i / 50, [-3.4, .1, 1.7, .4, .2, .95], [-3.9, .5, 2.0, .4, .2, .9]); await play(p, i, [[4, 'KeyG']]); },
  },
  { // the dragon breathes, and you are not there. Seen the way the player sees it
    frames: 62,
    async setup(p) {
      await p.eval(() => { __reseed(21); T.wyrm(); }); await quiet(p, 5200);
      for (let i = 0; i < 90 && !await p.eval(() => T.dragon.state === 'breathe' && T.dragon.phase === 'warn' && T.dragon.pT > .25); i++) await quiet(p, 100);
    },
    async frame(p, i) { await play(p, i, [[12, 'KeyD', 1], [16, 'ShiftLeft'], [34, 'KeyD', 0]]); },
  },
];

module.exports = {
  url: '?graphics=full',          // sharp, however slow the machine that films it
  async ready(p) {
    await p.page.route('**/sange/main.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(MAIN, 'utf8') + `
      const __place = await import('./place.js?v=15'); pacer.due = () => true;                    // the tape has its own clock
      { const R = __place.renderer, real = R.render.bind(R); let blind = false; R.render = (s, c) => { if (!blind) real(s, c); };
        window.T = { get players() { return players; }, get dragon() { return dragon; }, wyrm() { this.field(); run.stage = 7; enterStage(roadsFor(run.seed, 7)[0]); players[0].mercy = 1e9; }, spawn: SPAWN, give(l) { for (const k of Object.keys(held)) delete held[k]; for (const [m, v] of l) held[m + ':' + v] = 1; }, carry(i, id) { spirits.enter(window.foes[i], id, players[0], 1, 0); }, hush(on) { blind = on; }, calm() { hitStop = slowT = shake = 0; },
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
  still: 36,
};
