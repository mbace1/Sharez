// One flash after another: strike as he strikes and he is cut before he has struck; then the next one, and the next, while the
// light lasts; and when it is out they all fall. node sange/test/flash.cjs
const assert = require('assert'), { launch, open } = require('./kit.cjs');
const SEAM = `window.T = { FLASH, get kills(){ return kills; }, scene(at, kind = 'bandit') { const p = players[0]; for (const e of [...enemies]) e.remove(); enemies.length = 0; run.queue.length = 0; run.queue.push('zombie'); run.pulse = 1e9;
  Object.assign(p, { atk: null, buffer: null, stagger: 0, evT: 0, riposteT: 0, ki: 0, hp: 3, mercy: 0, turnBy: null, chainT: 9, sheathed: false, outT: 9, guarding: false, hold: false }); p.pos.set(0, 0, 0); p.yaw = 0; p.kv.set(0, 0, 0);
  const all = at.map(([x, z], i) => { const e = (SPAWN[i ? 'bandit' : kind])(x, z); Object.assign(e, { state: 'fight', riseT: 0, fade: 0, ai: () => 0, guards: false }); e.pup.veil = 0; e.pos.set(x, 0, z); e.yaw = Math.atan2(-x, -z); return e; }); tick(2, 16); return all; } };`;
(async () => {
  const b = await launch(), p = await open(b, { w: 420, h: 300, query: '?seed=ASH7&skip&graphics=compatible', seed: 's', seam: SEAM }); await p.keyboard.press('Enter');
  const r = await p.evaluate(() => {
    tick(120, 16); const P = __sange.s.players[0], ms = 1000 / 60, R = {}, go = (n, f) => tick(n, ms, () => { __sange.s.run.pulse = 1e9; f && f(); });
    const three = [[0, 1.5], [2.4, 3], [-1.5, 4.6]];
    // he strikes; you strike so that it lands `left` seconds before his does
    const meet = (e, left) => { e.attack('cut'); let i = 0; P.acts.push('cut'); go(1); const need = P.atk.dw; P.atk = null; while (i++ < 200 && e.atk && e.atk.dw - e.atk.t > left + need) go(1); P.acts.push('cut'); };
    { const E = T.scene(three); meet(E[0], .05); let n = 0; while (n++ < 30 && !T.FLASH.by) go(1); R.first = [!!T.FLASH.by, E[0].doomed, T.FLASH.to === E[1], P.hp];
      const t0 = T.FLASH.T; go(8); P.acts.push('sweep'); go(20); R.second = [E[1].doomed, T.FLASH.n, T.FLASH.T < t0, Math.hypot(P.pos.x - 2.4, P.pos.z - 3) < 1.7]; R.stand = E.filter(e => e.dead).length;
      P.acts.push('thrust'); go(20); R.third = E[2].doomed || E[2].dead; go(90); R.all = [E.every(e => e.dead), P.hp, !T.FLASH.by]; }
    // let the light go out: the one falls, and the others are where they were
    { const E = T.scene(three); meet(E[0], .05); go(160); R.alone = [E[0].dead, E[1].dead, E[2].dead, P.hp]; }
    // too soon is an ordinary blow
    { const E = T.scene(three); E[0].hp = E[0].maxHp = 9; meet(E[0], .4); let any = false; go(45, () => { any ||= !!T.FLASH.by; }); R.early = [any, E[0].hp < 9]; }
    // the strong are where it ends, and it costs them; a dodge puts it out
    { const E = T.scene(three, 'oni'), hp = E[0].hp; E[0].attack('cut'); let n = 0; R.big = []; meet(E[0], .05); while (n++ < 30 && !T.FLASH.by) go(1); R.big.push(T.FLASH.to === null); go(80); R.big.push(hp - E[0].hp >= 5, !E[0].doomed); }
    { const E = T.scene(three); meet(E[0], .05); let n = 0; while (n++ < 30 && !T.FLASH.by) go(1); P.acts.push('dodge'); go(2); R.out = !T.FLASH.by; go(60); }
    return R; });
  console.log(JSON.stringify(r)); assert.deepEqual(p.errors, []);
  assert.deepEqual(r.first, [true, true, true, 3]); assert.deepEqual(r.second, [true, 2, true, true]); assert.equal(r.stand, 0, 'nobody falls before the end'); assert.ok(r.third); assert.deepEqual(r.all, [true, 3, true]);
  assert.deepEqual(r.alone, [true, false, false, 3]); assert.deepEqual(r.early, [false, true]); assert.deepEqual(r.big, [true, true, true]); assert.ok(r.out);
  console.log('ok: a flash, the next one, and the one after'); await b.close(); process.exit(0);
})().catch(e => { console.error(e.message || e); process.exit(1); });
