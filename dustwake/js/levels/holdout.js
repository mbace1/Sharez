// levels/holdout.js — Holdout. The town after dark, a rifle, and nobody coming. Waves
// come up out of the street; big ones take the buildings down, small ones jump onto
// the roofs with you. Supplies land between waves.
import { LAND, buildTown } from './town.js';
import { save, keep } from '../save.js';

export default {
  // where another view is worth having: offers.js
  offers: [
    { at: [-13, 26], r: 9, view: 'high', line: 'See every roof from above', see: [-3, 36, 56] },
  ],
  id: 'holdout', n: '', kicker: 'HOLDOUT', name: 'Holdout', line: 'The town after dark, a rifle, and nobody coming.', when: '', outro: '', key: 36, look: 'night', ...LAND, rifle: true, hook: true, spare: 40, sticks: 3, torch: true, tension: 0.32, weather: { thunder: 30, tumble: 3, tell: false },
  build(G, W) {
    this.T = buildTown(G, W, { planks: true }); W.limit = { x0: -46, x1: 46, z0: -20, z1: 84 }; this.wave = 0; this.t = 5; this.queue = []; this.phase = 'rest'; this.crates = []; this.dead = [];
    W.checkpoint({ id: 'a', x: -12.6, z: 26.6, y: this.T.supply.roofY, yaw: 1.5, name: '' }); for (const [x, z] of [[-8, 18.6], [-9, 30], [8, 27], [2, 6]]) G.things.spawn('tank', x, z); for (const [x, z] of [[4, 14], [-5, 24], [3, 36], [-2, 42]]) G.things.spawn('fuel', x, z); G.goal('Hold');
  },
  start(G) { G.say('DOT', 'They come to noise. Make it somewhere you are not. And watch the little ones: they jump.'); },
  drop(G) { const roofs = [this.T.garage, this.T.supply, this.T.motel, this.T.diner, this.T.shack].filter((h) => !h.gone && !h.falling), h = roofs[(Math.random() * roofs.length) | 0], x = h ? h.x + (Math.random() - 0.5) * 2.4 : (Math.random() - 0.5) * 6, z = h ? h.z + (Math.random() - 0.5) * 3 : (Math.random() - 0.5) * 6, y = (h ? h.roofY : G.land.height(x, z)) + 9; const T = G.things.spawn('crate', x, z, { y, yaw: Math.random() * 6, asleep: false }); T.carry = null; T.def = { ...T.def, breaks: 0 }; const l = G.world.lamp(x, y, z, { color: 0x7fe0c0, power: 26, size: 3 }); this.crates.push({ T, l }); return T; },
  update(G, dt) {
    const P = G.player, W = G.weapons; for (const c of [...this.crates]) { const T = c.T; if (T.gone) { c.l.on = false; this.crates.splice(this.crates.indexOf(c), 1); continue; } c.l.x = T.p.x; c.l.y = T.p.y + 0.8; c.l.z = T.p.z; c.l.s.position.set(T.p.x, T.p.y + 0.8, T.p.z); if (P.alive && Math.hypot(P.x - T.p.x, P.z - T.p.z) < 1.7 && Math.abs(P.y - T.p.y) < 1.8) { W.spare = Math.min(80, W.spare + 16); W.sticks = Math.min(W.maxSticks, W.sticks + 2); P.hp = 100; G.sfx.pick(); G.note('+16 ROUNDS  +2 DYNAMITE', 1.6); T.remove(); c.l.on = false; } }
    if (!P.alive) return; for (const w of [...G.worms]) if (w.state === 'limp' && w.t > 7) { w.dispose(); G.worms.splice(G.worms.indexOf(w), 1); this.free(w.index); }
    this.t -= dt; const alive = G.worms.filter((w) => w.state !== 'limp' && !w.dying).length;
    if (this.phase === 'rest') { G.hud.wave(this.wave ? `NEXT IN ${Math.max(0, Math.ceil(this.t))}` : ''); if (this.t <= 0) this.next(G); }
    else { G.hud.wave(`WAVE ${this.wave}`); if (this.queue.length && this.t <= 0) { const max = G.quality.name === 'LOW' ? 2 : 4; if (alive < Math.min(max, 1 + Math.ceil(this.wave / 2)) && G.worms.length < 4) { this.come(G, this.queue.shift()); this.t = 2.2; } } if (!this.queue.length && !alive) { this.phase = 'rest'; this.t = 9; G.sfx.sting('solve'); G.note(`WAVE ${this.wave} HELD`, 2.4); this.drop(G); if (this.wave % 2 === 0) this.drop(G); if (this.wave > save.best) { save.best = this.wave; keep(); } } }
    // the big ones go for the buildings whether you are quiet or not
    this.nag = (this.nag || 0) - dt; if (this.nag <= 0) { this.nag = 1.5; for (const w of G.worms) if (w.state !== 'flee') w.hear(P.x, P.z, w.kind === 'pup' ? 3.2 : 2.6, 'machine', P); }
  },
  ids: [], free(i) { this.ids = this.ids.filter((k) => k !== i); },
  next(G) { this.wave++; this.phase = 'fight'; this.t = 0.5; const n = this.wave, q = []; for (let i = 0; i < 1 + Math.floor(n * 1.3); i++) q.push('pup'); for (let i = 0; i < Math.floor((n + 1) / 2); i++) q.splice((Math.random() * (q.length + 1)) | 0, 0, 'dredger'); this.queue = q; G.sfx.sting('hunt'); G.note(`WAVE ${n}`, 2.2); G.weather.front(n >= 3 ? Math.min(0.62, 0.16 + 0.10 * (n - 2)) : 0, 30); },
  come(G, kind) { const used = G.worms.map((w) => w.index); let index = 0; while (used.includes(index)) index++; const a = Math.random() * 6.28, x = Math.cos(a) * 34, z = 26 + Math.sin(a) * 34, b = { x0: -42, x1: 42, z0: -14, z1: 74 }; const w = kind === 'pup' ? G.addWorm({ index, kind, size: 0.36, hp: 1.0, home: { x, z, bounds: b } }) : G.addWorm({ index, size: 0.9 + 0.12 * Math.random(), hp: 4 + this.wave * 0.5, home: { x, z, bounds: b, learned: this.wave >= 4 } }); w.fury = 1 + this.wave * 0.04; w.soft = Math.min(1, 0.46 + this.wave * 0.08); },
  onDeath(G) { G.hud.wave(''); setTimeout(() => { if (G.state === 'dead' || G.state === 'wait') G.over(); }, 1500); },
  over(G) { const n = Math.max(0, this.wave - 1); return { rows: [['Waves held', n, n >= save.best && n > 0], ['Best', save.best], ['Killed', G.stats.kills], ['Time', `${Math.floor(G.stats.time / 60)}:${String(Math.floor(G.stats.time % 60)).padStart(2, '0')}`]], kicker: 'HOLDOUT', head: n ? `${n} wave${n > 1 ? 's' : ''}` : 'Taken', line: n >= 5 ? 'Not bad for a town with a population of 41.' : 'They will be back tomorrow night. So will you.' }; },
};
