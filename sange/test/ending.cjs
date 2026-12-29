// Balance and what comes after it: a guard's stroke that turns a blow, the three endings, what they take of the strong, and
// the light that goes to an open hand; men in armour, and what fills the breath. node sange/test/ending.cjs
const assert = require('assert'), { launch, open } = require('./kit.cjs');
const SEAM = `window.T = {
  get known(){ return known; }, get kills(){ return kills; }, die, wound, V3, souls, worn, coming, keys,
  scene(kind, z, o = {}) { const p = players[0]; for (const e of [...enemies]) e.remove(); enemies.length = 0; souls.clear(); run.queue.length = 0; run.queue.push('zombie'); run.pulse = 1e9; Object.assign(p, { atk: null, buffer: null, stagger: 0, evT: 0, riposteT: 0, ki: 0, hp: 3, mercy: 9, turnBy: null, nextT: 0, chainT: 9, sheath: false, sheathed: false, guardP: 1, guardT: 9, state: 'fight' }); p.pos.set(0, 0, 0); p.yaw = 0;
    const e = (SPAWN[kind] || ((x, z) => T.strong(kind, x, z)))(0, z); Object.assign(e, { state: 'fight', riseT: 0, fade: 0, ai: () => 0, guards: false }, o); e.pup.veil = 0; e.pos.set(0, 0, z); e.yaw = Math.PI; tick(20, 1000 / 60, () => { run.pulse = 1e9; }); e.pos.set(0, 0, z); return e; },
  strong: (kind, x, z) => enlist({ x, z, kind, S: 1.08, blade: 1.12, name: 'Somebody' }, { quick: 1, hp: 40 }),
  more(kind, x, z, o = {}) { const e = SPAWN[kind](x, z); Object.assign(e, { state: 'fight', riseT: 0, fade: 0, ai: () => 0, guards: false }, o); e.pup.veil = 0; e.pos.set(x, 0, z); return e; },
  mailed(z) { const [was] = enemies.splice(0, 1); was.remove(); const e = enlist({ x: 0, z, yaw: Math.PI, kind: 'ronin', clad: 2 }, { state: 'fight' }); Object.assign(e, { riseT: 0, fade: 0, ai: () => 0, yaw: Math.PI }); e.pup.veil = 0; return e; } };
`;
(async () => {
  const b = await launch(), p = await open(b, { w: 420, h: 300, query: '?seed=ASH7&skip&graphics=compatible', seed: 's', seam: SEAM }); await p.keyboard.press('Enter');
  const r = await p.evaluate(() => {
    const keys = T.keys; tick(120, 16); const P = __sange.s.players[0], R = {}, ms = 1000 / 60, go = (n, f) => tick(n, ms, () => { __sange.s.run.pulse = 1e9; f && f(); }), shown = () => P.pup.now;
    // ---- the strong: blows wear them down, a parry most
    { const e = T.scene('headless', 1.7), hp = e.hp; R.poise = [e.poise]; T.worn(e, 2); R.poise.push(e.poise, e.openT > 0); T.worn(e, 2); R.broke = [e.openT > 2, e.stagger > 2, e.K.poise === e.poise]; go(40); R.kneels = e.pup.key; }
    // ---- three ways to end it
    for (const t of ['cut', 'sweep', 'thrust']) {
      const e = T.scene('marked', 1.7), hp = e.hp, K = { ...e.K }; T.worn(e, 99); go(12); P.acts.push(t); let fin = false, gone = false, stood = 0; const y0 = P.yaw; go(26, () => { fin ||= !!(P.atk && P.atk.fin === e); if (e.doomed) stood++; }); go(70, () => { if (e.doomed) stood++; }); const side = P.pos.z > e.pos.z;
      R[t] = { fin, took: +(hp - e.hp).toFixed(1), stood: stood > 4, lost: [...e.lost || []].join(), wind: +(e.K.wind / K.wind).toFixed(2), run: +(e.K.run / K.run).toFixed(2), past: side };
    }
    // ---- a parry opens those who are nobody, and what comes next is the end of them
    { const e = T.scene('bandit', 1.5); P.mercy = 0; e.attack('cut'); let i = 0; while (i++ < 200 && !(e.atk && e.atk.phase === 'w' && e.atk.dw - e.atk.t < .12)) go(1); keys.add('Space'); P.acts.push('guard'); let was = false; go(40, () => { was ||= e.openT > 0; }); R.parry = [was, P.hp]; e.openT = Math.max(e.openT, .6); e.stagger = Math.max(e.stagger, .6); keys.delete('Space'); P.acts.push('cut'); let two = 0; go(60, () => { two = Math.max(two, T.souls.all.length); }); R.answer = [e.dead, two]; }
    // ---- behind a guard: strike as it lands
    { const e = T.scene('ronin', 1.6); P.mercy = 0; keys.add('Space'); P.acts.push('guard'); go(30); R.up = P.guarding; e.attack('cut'); let i = 0; while (i++ < 260 && !(e.atk && e.atk.phase === 'w' && e.atk.dw - e.atk.t < .2)) go(1); R.coming = T.coming(P); P.acts.push('sweep'); go(1); R.waits = [P.turnBy, !!P.atk]; let how = ''; go(110, () => { if (P.atk && P.atk.fin) how = P.atk.type; }); keys.delete('Space'); R.turned = [how, e.dead, P.hp]; }
    // and if nothing is coming it is an ordinary blow, at once
    { const e = T.scene('ronin', 1.6); keys.add('Space'); P.acts.push('guard'); go(30); P.acts.push('cut'); go(1); R.once = !!P.atk; keys.delete('Space'); }
    // ---- home goes on into the one behind; past throws back whoever is near
    { const e = T.scene('bandit', 1.5), q = T.more('ronin', 0, 3.2); e.openT = e.openN = e.stagger = 1.2; P.acts.push('thrust'); go(50); R.behind = q.dead || q.hp < 2; }
    { const e = T.scene('bandit', 1.5), q = T.more('ronin', 1.3, 2.6); e.openT = e.openN = e.stagger = 1.2; P.acts.push('sweep'); let most = 0; go(40, () => { most = Math.max(most, q.stagger); }); R.beside = most > 0; }
    // ---- light: it hangs, it comes to a hand that is open, and it is worth what he was
    { const e = T.scene('ronin', 2.6); e.hp = 0; const ki = P.ki; R.light = []; __sange.s.enemies; T.souls.leave(0, 2.4, 1, 7); let reach = 0; go(60); go(50, () => { reach = Math.max(reach, P.pup.give || 0); }); R.light = [P.ki - ki > 6, reach > .6, T.souls.all.length]; }
    { T.scene('zombie', 9); T.souls.leave(0, 6, 1, 7); go(100); R.far = [P.ki, T.souls.all.length]; T.souls.clear(); T.souls.leave(0, 1.5, 1, 0, 1); P.hp = 3; go(90); R.pink = P.hp; }
    // ---- in armour: he swings through a cut, the point goes in, a blow turned has it off him at once, and off is off
    { const plated = z => { T.scene('ronin', z); return T.mailed(z); }, hit = (e, type, ch = 0) => T.wound(e, 1, P, { mid: new T.V3(0, 1.2, e.pos.z), dirv: new T.V3(0, 0, 1), push: 0, a: { type, ch, done: new Set() } });
      { const e = plated(1.6), hp = e.hp; e.attack('cut'); go(4); hit(e, 'cut'); R.through = [!!e.atk, e.stagger, e.hp === hp, e.clad]; hit(e, 'cut'); R.off = [!e.atk, e.openT > .5, e.clad, e.pup.body.wear.some(w => /^(lame|helm)/.test(w)), (e.pup.plates || []).length > 0]; }
      { const e = plated(1.6); hit(e, 'thrust'); R.point = [e.clad, e.openT > .5]; }
      { const e = plated(1.5); P.mercy = 0; e.attack('cut'); let i = 0; while (i++ < 200 && !(e.atk && e.atk.phase === 'w' && e.atk.dw - e.atk.t < .12)) go(1); keys.add('Space'); P.acts.push('guard'); go(34); R.bare = [e.clad, P.hp]; keys.delete('Space'); } }
    // ---- the breath: a shout pays nothing towards the next, a blow turned pays most
    { const e = T.scene('ronin', 1.2), q = T.more('bandit', .8, 1.4), w = T.more('bandit', -.8, 1.4); for (const f of [e, q, w]) f.hp = 1; T.souls.clear(); P.ki = 100; P.acts.push('kiai'); go(50); R.shout = [e.dead && q.dead && w.dead]; const worth = T.souls.all.filter(k => k.many); R.kept = [worth.length > 0, worth.every(k => k.hang > 0 && !k.ki)]; go(90); R.shout.push(+P.ki.toFixed(1)); }
    return R; });
  console.log(JSON.stringify(r)); assert.deepEqual(p.errors, []);
  assert.ok(r.broke.every(Boolean)); assert.equal(r.poise[2], false);
  for (const t of ['cut', 'sweep', 'thrust']) assert.ok(r[t].fin && r[t].stood && r[t].took >= 4, t + ' ' + JSON.stringify(r[t])); assert.ok(r.thrust.took > r.cut.took); assert.ok(r.cut.wind > 1.1 && r.sweep.run < .8); assert.ok(r.sweep.past, 'he goes by'); assert.ok(!r.cut.past);
  assert.deepEqual(r.parry, [true, 3]); assert.deepEqual(r.answer, [true, 2]); assert.ok(r.up && r.coming); assert.deepEqual(r.waits, ['sweep', false]); assert.deepEqual(r.turned, ['sweep', true, 3]); assert.ok(r.once); assert.ok(r.behind && r.beside);
  assert.deepEqual(r.light, [true, true, 0]); assert.deepEqual(r.far, [0, 1]); assert.equal(r.pink, 4);
  assert.deepEqual(r.through, [true, 0, true, 1], 'he does not stop for a cut'); assert.deepEqual(r.off, [true, true, 0, false, true], 'and then it is off him'); assert.deepEqual(r.point, [0, true]); assert.deepEqual(r.bare, [0, 3]); assert.deepEqual(r.shout, [true, 0], 'a shout does not pay for the next'); assert.deepEqual(r.kept, [true, true], 'but what they leave can still be carried home');
  console.log('ok: three ways to end it, a stroke behind a guard, light in an open hand, armour that comes off, and a breath that is worth something'); await b.close(); process.exit(0);
})().catch(e => { console.error(e.message || e); process.exit(1); });
