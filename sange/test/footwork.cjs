// node sange/test/footwork.cjs - somebody close: you go round him, or back, and look at him while you do; at him, you dive past; nobody there, you just go.
const assert = require('node:assert/strict'), { launch, open } = require('./kit.cjs'), OUT = process.argv[2];
(async () => {
  const b = await launch(); try {
    const p = await open(b, { w: 480, h: 300, query: '?seed=ASH7&skip&graphics=compatible', seed: 'foot', seam: 'window.T = { SPAWN, run };' }); await p.keyboard.press('Enter');
    await p.evaluate(() => { const S = __sange.s; tick(160); window.quiet = () => { S.players[0].mercy = 9; T.run.queue[0] = 'zombie'; T.run.queue.length = 1; T.run.pulse = 1e9; };
      window.go = (wx, wz, foe = true) => { const q = S.players[0]; for (const e of [...S.enemies]) e.remove(); S.enemies.length = 0; tick(60, 16, quiet); Object.assign(q, { atk: null, evCD: 0, evT: 0, state: 'fight', sheathed: false, outT: 9 }); q.pos.set(0, 0, 0); q.yaw = Math.atan2(wx, wz);
        if (foe) { const e = T.SPAWN.bandit(0, 2.4); Object.assign(e, { state: 'fight', bound: true, ai: () => 0, yaw: Math.PI }); e.pos.set(0, 0, 2.4); } window.__camO = { p: [3.4, 1.6, 3.6], l: [0, .8, .7] }; const ok = q.evade('fwd', wx, wz); let clip = '', jump = 0, was = q.yaw + q.pup.turn;
        return { ok, run(n) { for (let i = 0; i < n; i++) { tick(1, 16, quiet); if (q.evT > 0) clip = q.pup.key[0] === 'e' ? q.evDir + (q.eyes ? '*' : '') : clip; const y = q.pup.body.root.rotation.y; let d = Math.abs(y - was) % 6.283; d = Math.min(d, 6.283 - d); if (i) jump = Math.max(jump, d); was = y; } return { clip, jump: +jump.toFixed(2), face: +(((q.yaw % 6.283) + 9.425) % 6.283 - 3.1416).toFixed(2), x: +q.pos.x.toFixed(1), z: +q.pos.z.toFixed(1) }; } }; }; });
    const R = {}; for (const [k, a] of Object.entries({ left: [1, 0], right: [-1, 0], back: [0, -1], at: [0, 1], alone: [1, 0, false] })) R[k] = await p.evaluate(a => { const g = go(...a); return { ok: g.ok, ...g.run(26) }; }, a);
    console.log(JSON.stringify(R));
    if (OUT) { let n = 0; for (const a of [[1, 0], [-1, 0], [0, -1]]) { await p.evaluate(a => { window.G = go(...a); }, a); for (let i = 0; i < 7; i++) { await p.evaluate(() => { G.run(4); paint(); }); await p.screenshot({ path: `${OUT}/f${n++}.png` }); } } }
    assert(R.left.clip === 'left*' && Math.abs(R.left.face) < .8 && R.left.x > 1.5, 'to his left, facing him'); assert(R.right.clip === 'right*' && R.right.x < -1.5, 'to his right'); assert(R.back.clip === 'back*' && R.back.z < -1.5 && Math.abs(R.back.face) < .1, 'back');
    assert(R.at.clip === 'fwd', 'at him: past him'); assert(R.alone.clip === 'fwd', 'nobody there'); for (const k in R) assert(R[k].ok && R[k].jump < .9, k + ' turns, and does not snap'); assert.deepEqual(p.errors, []); console.log('ok: he goes round you and looks at you');
  } finally { await b.close(); }
})().catch(e => { console.error(e.message.slice(0, 900)); process.exit(1); });
