// The dead want the lights too: a hungry ghost leaves you for one, grows, and gives it all back; a strong one drinks them.
// node sange/test/hungry.cjs
const assert = require('assert'), { launch, open } = require('./kit.cjs');
const SEAM = `window.T = { souls, die, V3, scene(kind, z, boss) { const p = players[0]; for (const e of [...enemies]) e.remove(); enemies.length = 0; souls.clear(); run.queue.length = 0; run.queue.push('zombie'); run.pulse = 1e9; Object.assign(p, { atk: null, stagger: 0, evT: 0, ki: 0, hp: 3, mercy: 99 }); p.pos.set(0, 0, -6);
  const e = boss ? enlist({ x: 0, z, kind, S: 1.08, name: 'Somebody' }, { quick: 1, hp: 40 }) : SPAWN[kind](0, z); Object.assign(e, { state: 'fight', riseT: 0, fade: 0, cd: 99 }); e.pup.veil = 0; e.pos.set(0, 0, z); return e; } };`;
(async () => {
  const b = await launch(), p = await open(b, { w: 420, h: 300, query: '?seed=ASH7&skip&graphics=compatible', seed: 's', seam: SEAM }); await p.keyboard.press('Enter');
  const r = await p.evaluate(() => {
    tick(120, 16); const R = {}, go = (n, f) => tick(n, 1000 / 60, () => { __sange.s.run.pulse = 1e9; f && f(); });
    { const e = T.scene('gaki', 2), S = e.S, hp = e.hp; for (const x of [-1, 1, 3, 4.5]) T.souls.leave(x, 5, 1, 2); go(420, () => { e.cd = 99; }); R.ate = [e.fed, e.S > S * 1.6, e.hp > hp + 4, e.pup.body.root.scale.x === e.S, T.souls.all.length]; go(1); T.die(e, __sange.s.players[0], new T.V3(e.pos.x, 1, e.pos.z), new T.V3(0, 0, 1), { type: 'cut', ch: 0 }); R.back = T.souls.all.length; }
    { const e = T.scene('marked', 2, true); e.ai = () => 0; e.hp = 20; e.maxHp = 40; T.souls.leave(.8, 2.6, 1, 2); go(150); R.drank = [e.hp, T.souls.all.length]; }
    { const e = T.scene('bandit', 2); e.ai = () => 0; T.souls.leave(.5, 2.4, 1, 2); go(120); R.others = T.souls.all.length; }
    return R; });
  console.log(JSON.stringify(r)); assert.deepEqual(p.errors, []); assert.deepEqual(r.ate, [3, true, true, true, 1]); assert.equal(r.back, 6); assert.deepEqual(r.drank, [21, 0]); assert.equal(r.others, 1);
  console.log('ok: a light on the ground is somebody\'s supper'); await b.close(); process.exit(0);
})().catch(e => { console.error(e.message || e); process.exit(1); });
