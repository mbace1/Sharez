// node sange/test/steel.cjs — how a weapon is held.
// Through real keys: both hands are on the hilt when a move is a two-handed one, the
// blade never comes round faster than an arm brings it, and it does not go through the
// man who holds it. And everyone else who is armed, left to fight: no blade snaps.
const assert = require('node:assert/strict');
const { launch, open } = require('./kit.cjs');
const SEAM = `
window.V3 = V3; window.THREE = THREE; const PALM = .0974, Q4 = THREE.Quaternion;
window.clear = () => { for (const e of [...enemies]) e.remove(); enemies.length = 0; run.queue.length = 0; run.queue.push('zombie'); run.pulse = 1e9; };
window.alone = () => { clear(); run.t = 0; };
const posed = (B, names) => { const pos = new V3(), quat = new Q4(); for (const n of names) { const id = B.i[n]; pos.add(new V3().fromArray(n === 'sword' ? B.tp : B.model.rest.p, id * 3).applyQuaternion(quat)); quat.multiply(new Q4().fromArray(B.tq, id * 4)); } return { pos, quat }; };
const onShaft = (hp, hq, u, tall) => { const m = new V3(0, PALM * tall, 0).applyQuaternion(hq).add(hp), along = m.dot(u); return [m.addScaledVector(u, -along).length() * 100, along * 100]; };
const apart = (a, b, c, d) => { let m = 9; const e = d.clone().sub(c); for (let i = 0; i <= 24; i++) { const p = a.clone().lerp(b, i / 24), k = Math.max(0, Math.min(1, p.clone().sub(c).dot(e) / e.lengthSq())); m = Math.min(m, p.distanceTo(c.clone().addScaledVector(e, k))); } return m; };
// the left palm where it is and where the move has it (cm off the shaft, cm along it; some moves open that hand, and then it is the opening hand that is followed), the blade in his own frame, and how far it is outside him
window.steelOf = (f, body) => { const P = f.pup, B = P.body, s = P.bone('sword'), u = P.tip.clone().normalize(), tall = B.model.tall; B.root.updateMatrixWorld(true); const Q = s.getWorldQuaternion(new Q4()), qi = Q.clone().invert(), h = P.bone('handL');
  const W = posed(B, ['clavR', 'armR', 'foreR', 'handR', 'sword']), wi = W.quat.clone().invert(), L = posed(B, ['clavL', 'armL', 'foreL', 'handL']), out = { key: P.key, T: P.T, phase: f.atk ? f.atk.phase : '', blade: B.root.getWorldQuaternion(new Q4()).invert().multiply(Q), is: onShaft(s.worldToLocal(h.getWorldPosition(new V3())), qi.clone().multiply(h.getWorldQuaternion(new Q4())), u, tall), want: onShaft(L.pos.sub(W.pos).applyQuaternion(wi), wi.clone().multiply(L.quat), u, tall) };
  if (body) { const at = n => P.bone(n).getWorldPosition(new V3()), a = s.localToWorld(P.tip.clone().multiplyScalar(.12)), t = s.localToWorld(P.tip.clone()), o = { back: apart(a, t, at('hips'), at('chest').lerp(at('neck'), .8)) - .12, head: apart(a, t, at('head'), at('head').add(new V3(0, .12, 0))) - .09, thigh: Math.min(apart(a, t, at('thighL'), at('shinL')), apart(a, t, at('thighR'), at('shinR'))) - .075 }, k = Object.keys(o).sort((x, y) => o[x] - o[y])[0]; out.out = o[k] * 100; out.where = k; } return out; };
window.film = (f, n, each, body) => { const rows = []; for (let i = 0; i < n; i++) { const c0 = f.pup.clock; if (f.dead) break; each && each(i); tick(1, 1000 / 60); const w = steelOf(f, body), was = f.was0; rows.push({ dt: f.pup.clock - c0, key: w.key, T: +w.T.toFixed(2), phase: w.phase, turn: was ? was.blade.angleTo(w.blade) * 57.29578 * 60 : 0, off: !(f.pup.give > .01) && w.want[0] < 6 && w.want[1] > -26 && !(w.want[1] > 0 && /nuki|noto/.test(w.key)) ? Math.hypot(w.is[0] - (w.want[0] < 2 ? 0 : w.want[0]), w.is[1] - w.want[1]) * (w.want[0] < 2 ? 1 : .5) : -1, firm: w.want[0] < 2, out: w.out, where: w.where }); f.was0 = w; } return rows; };
window.him = (n, met) => { const q = players[0]; return film(q, n, () => { q.hp = 5; q.mercy = 9; if (!met) clear(); }, true); };
window.meet = (kind, o) => { alone(); const q = players[0]; q.atk = null; q.was0 = null; q.chainT = 9; q.stagger = 0; tick(40, 1000 / 60, alone); q.pos.set(0, 0, 0); q.yaw = 0; q.kv.set(0, 0, 0); const e = SPAWN[kind](0, 1.45); e.state = 'fight'; e.riseT = 0; e.fade = 0; e.pup.veil = 0; e.pos.set(0, 0, 1.45); e.yaw = Math.PI; e.ai = () => 0; Object.assign(e, o); };
window.foe = (kind, n) => { alone(); const q = players[0]; q.pos.set(0, 0, 0); const e = SPAWN[kind](0, 3); e.state = 'fight'; e.riseT = 0; e.fade = 0; e.pup.veil = 0; e.hp = 99; e.itch = 0; e.guards = true; return film(e, n, i => { q.hp = 5; q.mercy = 9; e.hp = 99; if (i % 240 === 100) q.pos.set(Math.sin(i) * 3, 0, Math.cos(i * 1.7) * 3); if (i % 200 === 199) e.stagger = Math.max(e.stagger, .36); }); };`;
const enter = async (b, seed) => { const p = await open(b, { w: 160, h: 100, query: '?graphics=compatible', seed, seam: SEAM }); await p.keyboard.press('Enter'); await p.evaluate(() => { tick(40, 16.67); alone(); }); return p; };
const say = (k, x) => `${k}: ${x.key} at ${x.T}${x.phase ? ' (' + x.phase + ')' : ''}`;

(async () => {
  const b = await launch();
  try {
    // ---- his own, through the keys
    const hand = async () => { const p = await enter(b, 'STEEL'), f = n => p.evaluate(n => him(n), n), key = async (c, n) => { await p.keyboard.down(c); const r = await f(3); await p.keyboard.up(c); return r.concat(await f(n)); }; return { p, f, key }; };
    // no time to draw first: the cut comes straight out of the scabbard
    const early = async () => { const { p, key } = await hand(), o = { 'cut from the scabbard': await key('KeyJ', 50) }; assert.deepEqual(p.errors, []); await p.close(); return o; };
    const mine = async () => { const { p, f, key } = await hand(); const o = {};
      o.draw = await f(80); o.chain = [].concat(await key('KeyJ', 15), await key('KeyJ', 18), await key('KeyJ', 60)); o.sweep = await key('KeyK', 60); o.thrust = await key('KeyL', 60); o['cut, sweep'] = [].concat(await key('KeyJ', 15), await key('KeyK', 60)); o['cut, thrust'] = [].concat(await key('KeyJ', 15), await key('KeyL', 60));
      await p.keyboard.down('Space'); o.guard = await f(40); await p.keyboard.up('Space'); o['guard down'] = await f(40);
      // and into somebody: he leans into it, and then everything stands still for as long as it takes to see
      const into = async (n, c, kind, o1) => { await p.evaluate(([k, o]) => meet(k, o), [kind, o1]); await p.keyboard.down(c); o[n] = await p.evaluate(() => him(3, true)); await p.keyboard.up(c); o[n] = o[n].concat(await p.evaluate(() => him(70, true))); assert.ok(o[n].filter(x => x.dt < .004).length > 2, n + ': nothing was hit'); };
      await into('cut into one', 'KeyJ', 'zombie', { hp: 1, maxHp: 1 }); await into('sweep into one', 'KeyK', 'zombie', { hp: 1, maxHp: 1 }); await into('thrust into one', 'KeyL', 'zombie', { hp: 1, maxHp: 1 }); await into('a cut stopped', 'KeyJ', 'ronin', { guards: true, guarding: true, guardP: 1 });
      for (const [n, k] of [['right', 'KeyD'], ['up', 'KeyW']]) { await p.keyboard.down(k); o['run ' + n] = await f(50); o['run, cut ' + n] = await key('KeyJ', 40); o['run, sweep ' + n] = await key('KeyK', 40); await p.keyboard.up(k); o['stop ' + n] = await f(40); }
      assert.deepEqual(p.errors, []); await p.close(); return o; };
    const theirs = async kinds => { const p = await enter(b, 'STEEL'), o = {}; for (const k of kinds) o[k] = await p.evaluate(k => foe(k, 700), k); assert.deepEqual(p.errors, []); await p.close(); return o; };
    const [m, early1, t1, t2] = await Promise.all([mine(), early(), theirs(['bandit', 'ronin', 'spear', 'archer']), theirs(['shinobi', 'glaive', 'oni', 'headless', 'monk'])]), his = { ...m, ...early1 }, foes = { ...t1, ...t2 };
    let grip = [0], fast = [0], deep = [99];
    for (const [k, F] of Object.entries(his)) {
      let both = 0; F.forEach((x, i) => { both = x.off >= 0 && i && F[i - 1].key === x.key ? both + x.dt : 0; if (both > .14 && x.off > grip[0]) grip = [x.off, say(k, x)]; });      // a seventh of a second of his own time for the hand to get there. While it is held out for what they leave (ending.cjs looks at that) it is not on the hilt
      for (const x of F) { if (x.phase !== 'a' && x.turn > fast[0]) fast = [x.turn, say(k, x)]; if (x.out < deep[0]) deep = [x.out, say(k, x) + ', ' + x.where]; } }
    assert.ok(Object.values(his).flat().filter(x => x.off >= 0 && x.firm).length > 300, 'he hardly has both hands on it');
    assert.ok(grip[0] < 2, `his left hand is ${grip[0].toFixed(1)} cm from where it holds: ${grip[1]}`);
    assert.ok(fast[0] < 3000, `his blade comes round at ${fast[0].toFixed(0)} degrees a second: ${fast[1]}`);
    assert.ok(deep[0] > -4, `his blade is ${(-deep[0]).toFixed(1)} cm into him: ${deep[1]}`);
    console.log(`his: left hand at most ${grip[0].toFixed(1)} cm off (${grip[1]}) · blade at most ${fast[0].toFixed(0)}°/s between blows (${fast[1]}) · nearest to himself ${deep[0].toFixed(1)} cm (${deep[1]})`);
    const row = []; for (const [k, F] of Object.entries(foes)) { const x = F.filter(x => x.phase !== 'a').sort((a, b) => b.turn - a.turn)[0]; assert.ok(F.length > 300, `${k} did not last`); assert.ok(x.turn < 4500, `the steel snaps, ${x.turn.toFixed(0)} degrees a second: ${say(k, x)}`); row.push(`${k} ${x.turn.toFixed(0)}`); }
    console.log('theirs, °/s: ' + row.join(' · ')); console.log('ok: steel is held');
  } finally { await b.close(); }
})().then(() => process.exit(0), e => { console.error(e.message || e); process.exit(1); });
