// A blow held back: the breath goes into it, and what comes out is another blow; a mask on that move changes it again; and a
// tap is what it always was. node sange/test/held.cjs
const assert = require('assert'), { launch, open } = require('./kit.cjs');
const SEAM = `window.T = { held, spirits, keys, get cres(){ return crescents; }, scene(at, kind = 'ronin', hp = 1) { const p = players[0]; for (const e of [...enemies]) e.remove(); enemies.length = 0; run.queue.length = 0; run.queue.push('zombie'); run.pulse = 1e9; for (const k in held) delete held[k];
  Object.assign(p, { atk: null, buffer: null, stagger: 0, evT: 0, riposteT: 0, ki: 60, hp: 3, mercy: 9, turnBy: null, chainT: 9, sheathed: false, sheath: false, outT: 9, guarding: false, hold: false }); p.pos.set(0, 0, 0); p.yaw = 0; p.kv.set(0, 0, 0);
  return at.map(([x, z]) => { const e = SPAWN[kind](x, z); Object.assign(e, { state: 'fight', riseT: 0, fade: 0, ai: () => 0, guards: false, hp, maxHp: hp }); e.pup.veil = 0; e.pos.set(x, 0, z); e.yaw = Math.atan2(-x, -z); return e; }); } };`;
(async () => {
  const b = await launch(), p = await open(b, { w: 420, h: 300, query: '?seed=ASH7&skip&graphics=compatible', seed: 's', seam: SEAM }); await p.keyboard.press('Enter');
  const r = await p.evaluate(() => {
    tick(120, 16); const P = __sange.s.players[0], ms = 1000 / 60, R = {}, go = (n, f) => tick(n, ms, () => { __sange.s.run.pulse = 1e9; f && f(); });
    const blow = (key, a, n) => { T.keys.add(key); P.acts.push(a); go(n); T.keys.delete(key); const full = !!(P.atk && P.atk.full); go(1); return [full, !!(P.atk && P.atk.big)]; };
    { const [e] = T.scene([[0, 1.6]], 'ronin', 9); R.tap = blow('KeyJ', 'cut', 3); go(40); R.tap.push(P.ki >= 60, e.hp < 9); }
    { const [e] = T.scene([[0, 1.6]], 'ronin', 9); R.soon = blow('KeyJ', 'cut', 22); go(40); R.soon.push(P.ki >= 60, e.hp < 9); }
    { const E = T.scene([[0, 1.6], [0, 4.5], [0, 7]], 'ronin', 3); R.cut = blow('KeyJ', 'cut', 55); R.cut.push(P.ki < 40); go(70); R.cutHit = E.map(e => e.hp < 3 || e.dead); }
    { const E = T.scene([[0, 2.4], [2.2, -.5], [-1.5, -1.8], [0, 5.5]], 'ronin', 9); R.sweep = blow('KeyK', 'sweep', 60); let open = 0; go(45, () => { open = Math.max(open, E.filter(e => e.openT > 0).length); }); R.sweepHit = [open, E[3].hp]; }
    { const E = T.scene([[0, 1.8], [.2, 3.2], [-.2, 4.6]], 'ronin', 9); R.thrust = blow('KeyL', 'thrust', 60); go(45); R.thrustHit = [E.map(e => e.hp < 9), P.pos.z > 3.5, P.hp]; }
    { T.scene([[0, 1.6]], 'ronin', 9); P.ki = 20; R.dry = blow('KeyJ', 'cut', 55); }
    { T.scene([[0, 2]], 'ronin', 9); T.keys.add('KeyJ'); P.acts.push('cut'); go(30); P.acts.push('dodge'); go(2); R.away = [P.evT > 0, P.ki >= 60]; T.keys.delete('KeyJ'); go(40); }
    R.masks = {}; for (const id of ['fox', 'tiger', 'crane', 'hare', 'crow', 'deer']) { const E = T.scene([[0, 1.8], [3.2, 2.4], [-3, 1]], 'ronin', 30); T.held[id + ':sweep'] = 2; T.keys.add('KeyK'); P.acts.push('sweep'); go(20); go(40); T.keys.delete('KeyK'); let moons = 0, sp = 0; go(50, () => { moons = Math.max(moons, T.cres.length); sp = Math.max(sp, E.filter(e => e.sp).length); }); R.masks[id] = { moons, sp, hurt: E.filter(e => e.hp < 30).length, ki: Math.round(P.ki) }; go(60); }
    return R; });
  console.log(JSON.stringify(r)); assert.deepEqual(p.errors, []);
  assert.deepEqual(r.tap, [false, false, true, true]); assert.deepEqual(r.soon, [false, false, true, true]); assert.deepEqual(r.cut, [true, true, true]); assert.deepEqual(r.cutHit, [true, true, true]);
  assert.deepEqual(r.sweep, [true, true]); assert.ok(r.sweepHit[0] >= 3 && r.sweepHit[1] === 9); assert.deepEqual(r.thrust, [true, true]); assert.deepEqual(r.thrustHit, [[true, true, true], true, 3]);
  assert.deepEqual(r.dry, [false, false]); assert.deepEqual(r.away, [true, true]); const m = r.masks; assert.ok(m.crow.hurt === 3 && m.deer.hurt === 2, 'the crow brings him the one who was too far off'); assert.equal(m.hare.moons, 4); assert.equal(m.fox.sp, 3); assert.equal(m.crane.sp, 3); assert.equal(m.tiger.hurt, 3); assert.ok(m.deer.ki > m.fox.ki);
  console.log('ok: a blow held back, and six more ways to let it go'); await b.close(); process.exit(0);
})().catch(e => { console.error(e.message || e); process.exit(1); });
