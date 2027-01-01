// Two brothers at the gate: both have to fall, and whoever is left goes for the other's light. node sange/test/brothers.cjs
const assert = require('assert'), { launch, open } = require('./kit.cjs');
const SEAM = `window.T = { enterStage, souls, die, V3, bossGone: () => bossGone() };`;
(async () => {
  const b = await launch(), p = await open(b, { w: 420, h: 300, query: '?seed=ASH7&skip&graphics=compatible', seed: 's', seam: SEAM }); await p.keyboard.press('Enter');
  const r = await p.evaluate(() => {
    tick(120, 16); const R = {}, P = __sange.s.players[0], run = __sange.s.run, kill = e => T.die(e, P, new T.V3(e.pos.x, 1.5, e.pos.z), new T.V3(0, 0, 1), { type: 'cut', ch: 0 }), go = (n, f) => tick(n, 1000 / 60, () => { P.mercy = 9; run.adds = 99; f && f(); });
    const fight = (far) => { run.asPair = true; run.stage = 3; T.enterStage({ type: 'boss', host: 'oni', view: 3, mask: '' }); go(150); const red = run.marked, blue = run.twin; blue.hp = 10; if (far) P.pos.set(red.pos.x, 0, red.pos.z + 9); go(1); if (far) { P.pos.set(0, 0, -10); red.pos.set(-1, 0, 4); blue.pos.set(-5, 0, 3); red.atk = blue.atk = null; } kill(red); return [red, blue]; };
    { const [red, blue] = fight(true); R.two = [red.name, blue.name, blue.blue, red.K !== blue.K]; R.over = T.bossGone(); go(5); R.left = [run.marked === blue, run.twin, blue.thirst > 0, blue.quakes]; go(420, () => { P.pos.set(0, 0, -10); }); R.drank = blue.hp > 10; R.hp = [blue.hp, blue.maxHp, T.souls.all.length]; kill(blue); go(5); R.end = T.bossGone(); go(400); R.phase = run.phase; }
    run.asPair = false; run.stage = 3; T.enterStage({ type: 'boss', host: 'oni', view: 3, mask: '' }); go(60); R.one = [run.marked.name, run.twin];
    return R; });
  console.log(JSON.stringify(r)); assert.deepEqual(p.errors, []); assert.deepEqual(r.two, ['The Red One', 'The Blue One', true, true]); assert.equal(r.over, false); assert.deepEqual(r.left, [true, null, true, true]); assert.ok(r.drank); assert.equal(r.end, true); assert.notEqual(r.phase, 'fight'); assert.deepEqual(r.one, ['The Gate Oni', null]);
  console.log('ok: two brothers'); await b.close(); process.exit(0);
})().catch(e => { console.error(e.message || e); process.exit(1); });
