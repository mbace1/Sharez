// MAMA DUCK (js/boss.js): when she comes, whom she wants, how she is hurt and how she goes.   node test/boss.mjs [comes hunts beaten]
import { Sim, initPhysics, WHITEWATER, load, suite, bots } from './_game.mjs';
const { ok, part, end } = suite('boss'), { TOUR } = await load('tour'), { BOSS } = await load('boss'), { leg } = await load('night'); await initPhysics();
const mk = (river, seed, n = 6, o = {}) => new Sim({ seed, players: bots(n), countdown: 0, river, rowdy: true, ...o });
await part('comes', () => {
  let n = 0; for (let seed = 1; seed <= 60; seed++) if (TOUR[3].river.mulberry(seed * 2203 + 5)() < BOSS.often) n++; ok(n > 12 && n < 30, `in ${n} of 60 races`);
  const a = mk(WHITEWATER, 1); ok(!a.boss, 'never on the older rivers'); a.free(); const b = mk(TOUR[3].river, 1, 4, { last: true }); ok(!b.boss, 'nor in Last One Afloat'); b.free();
  const c = mk(leg(TOUR[5].river), 2, 4, { night: 'mama' }); ok(c.boss?.comes, 'always in her own round of a Float Night'); c.free(); const d = mk(leg(TOUR[5].river), 1, 4, { night: 'waves' }); ok(!d.boss.comes, 'and in nobody else’s'); d.free();
});
await part('hunts', () => {
  for (const L of [TOUR[3], TOUR[5], TOUR[2]]) { const s = mk(L.river, 1), log = []; s.boss.comes = true; s.boss.from = 60; let bad = 0, shut = 0, warned = 1, aimT = 0, most = 0;
    for (let k = 0; k < 60 * 60 && s.boss.phase !== 'over'; k++) { s.events.length = 0; s.step(); if (![s.boss.x, s.boss.y, s.boss.z].every(Number.isFinite)) bad++; shut = s.boss.here && s.boss._shut(s.boss.s) && !/sink|gone/.test(s.boss.phase) ? shut + 1 : 0; if (shut > 60) bad++; if (s.boss.here) for (const t of s.tubers) { const v = t.rider.linvel(); most = Math.max(most, Math.hypot(v.x, v.y, v.z)); }
      for (const e of s.events) if (e.t === 'boss') { log.push(e.what); if (e.what === 'aim') { aimT = s.time; if (!s.boss.mark) bad++; } if (e.what === 'down' && s.time - aimT < 1.5) warned = 0; } }
    ok(log[0] === 'up' && log.filter(w => w === 'jump').length >= 1, `${L.river.name}: ${log.join(' ')}`); ok(warned, 'the ring is there a second and a half before she is'); ok(!bad && most < 30, `and nothing goes wrong (${most.toFixed(0)} m/s)`); ok(s.boss.phase === 'over', 'and she leaves'); s.free(); }
});
await part('beaten', () => {
  const s = mk(TOUR[3].river, 1), B = s.boss; B.comes = true; B.from = 60; for (let k = 0; k < 3000 && B.phase !== 'dizzy'; k++) { s.events.length = 0; s.step(); } ok(B.phase === 'dizzy', 'she comes down and sees stars'); for (let k = 0; k < 20; k++) s.step();
  const t = s.tubers.find(t => t.seated && !t.finished), hp = B.hp; B.last.clear(); B.sore = 0; s.teleport(t, B.x + 1.5, B.z + 1, { x: 0, y: 0, z: -12 }); B._hits(); ok(B.hp === hp - 1 && B.helped.has(t.id), 'a tube that rams her costs her one'); B._hits(); ok(B.hp === hp - 1, 'once a go');
  while (B.hp > 0) { B.sore = 0; B.hurt(t); } ok(B.phase === 'gone' && t.surgeT >= BOSS.push, 'and with none left she goes, and whoever helped gets a push'); const o = s.tubers.find(o => !B.helped.has(o.id)); ok(!o || !(o.surgeT >= BOSS.push), 'and nobody else'); for (let k = 0; k < 200; k++) s.step(); ok(B.phase === 'over', 'for good'); s.free();
});
end();
