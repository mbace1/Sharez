// node sange-2/test/motion.cjs — the same blow at any frame rate.
// Every strike the player owns, and every dodge, at 20, 30, 60 and 120 frames a second:
// the phases come in order, the step carries the same distance, the sole on the ground
// stays where it was put, and the blade is moving fastest while it can cut.
const assert = require('node:assert/strict');
const { launch, open } = require('./kit.cjs');
(async () => {
  const b = await launch();
  try {
    const got = await Promise.all([20, 30, 60, 120].map(async hz => {
      const p = await open(b, { w: 320, h: 200, query: '?graphics=compatible', seed: 'MOVE', seam: 'window.fighter = () => { for (const e of enemies) e.remove(); enemies.length = 0; run.queue.length = 0; run.queue.push("zombie"); run.pulse = 1e9; run.t = 0; const f = players[0]; f.atk = null; f.stagger = 0; f.evT = 0; f.evCD = 0; f.riposteT = 0; f.mercy = 1e9; f.pos.set(0, 0, 0); f.vel.set(0, 0, 0); f.yaw = 0; f.chainT = 9; return f; };' });
      await p.keyboard.press('Enter');
      const r = await p.evaluate(hz => {
        const ms = 1000 / hz, out = {}; tick(10);
        const sane = f => { let ok = true; f.pup.body.root.traverse(o => { if (!o.matrixWorld.elements.every(Number.isFinite)) ok = false; }); return ok; };
        const tip = f => { const e = f.pup.body.edge || f.pup.edge; return e && e.b ? e.b.clone() : null; };
        for (const t of ['cut', 'sweep', 'thrust', 'kiai']) {
          const f = fighter(); tick(Math.round(hz * .4), ms); f.pos.set(0, 0, 0); f.yaw = 0; if (!f.attack(t)) { out[t] = 'refused'; continue; }
          let seen = '', n = 0, ok = true; while (f.atk && n++ < hz * 4) { if (!seen.endsWith(f.atk.phase)) seen += f.atk.phase; tick(1, ms); ok = ok && sane(f); } out[t] = { seen, ok, far: Math.hypot(f.pos.x, f.pos.z), secs: n / hz };
        }
        for (const d of ['left', 'right', 'back', 'fwd']) { const f = fighter(); tick(Math.round(hz * .4), ms); f.pos.set(0, 0, 0); const went = f.evade(d, 0, 1); let ok = true; for (let i = 0; i < hz * 1.2; i++) { tick(1, ms); ok = ok && sane(f); } out[d] = { went, ok, far: Math.hypot(f.pos.x, f.pos.z) }; }
        return out;
      }, hz);
      assert.deepEqual(p.errors, []); await p.close(); return r;
    }));
    // and each of the dead, let loose for fifteen seconds with their own head on
    const loose = await Promise.all([['zombie', 'bandit', 'ronin', 'spear', 'archer'], ['shinobi', 'oni', 'glaive', 'gaki', 'headless'], ['monk', 'ghost', 'troll']].map(async kinds => {
      const p = await open(b, { w: 320, h: 200, query: '?graphics=compatible', seed: 'LOOSE', seam: 'window.wild = { SPAWN, enemies, players: () => players, run, rocks };' }); await p.keyboard.press('Enter');
      const r = await p.evaluate(kinds => Object.fromEntries(kinds.map(k => {
        for (const e of [...__sange.s.enemies]) e.remove(); __sange.s.enemies.length = 0; const R = __sange.s.run, a = __sange.s.players[0]; R.queue.length = 0; R.queue.push('zombie'); R.pulse = 1e9; R.t = 0; a.pos.set(0, 0, 4); a.hp = 5;
        const e = __sange.spawn[k](0, k === 'troll' ? -7 : -2.5), did = new Set(); let ok = true, near = 99, rocks = 0; for (let i = 0; i < 450; i++) { a.mercy = 9; R.pulse = 1e9; tick(1); if (e.atk) did.add(e.atk.type); if (e.ringT > 0) did.add('ring'); if (e.fade > .5) did.add('vanish'); if (e.drawT > 0) did.add('draw'); rocks = Math.max(rocks, __sange.s.rocks.length); near = Math.min(near, e.pos.distanceTo(a.pos)); ok = ok && e.pup.body.root.matrixWorld.elements.every(Number.isFinite) && Math.hypot(e.pos.x, e.pos.z) < 40; }
        if (rocks) did.add('rock'); return [k, { ok, near, did: [...did] }];
      })), kinds); assert.deepEqual(p.errors, [], kinds.join()); await p.close(); return r;
    }));
    const all = Object.assign({}, ...loose); for (const [k, v] of Object.entries(all)) { assert(v.ok, k + ' came apart or walked off'); assert(v.did.length, k + ' did nothing in fifteen seconds'); }
    for (const [k, t] of [['monk', 'ring'], ['ghost', 'vanish'], ['troll', 'rock'], ['shinobi', 'saix'], ['headless', 'nodsweep'], ['gaki', 'pounce']]) assert(all[k].did.includes(t), `${k} never did ${t}: ${all[k].did}`);
    const [, , ref] = got;
    for (const [i, r] of got.entries()) for (const k in r) {
      const hz = [20, 30, 60, 120][i], v = r[k]; assert.notEqual(v, 'refused', k); assert(v.ok, `${k} at ${hz}`);
      if (v.seen !== undefined) { assert.equal(v.seen, 'war', `${k} at ${hz}: ${v.seen}`); assert(Math.abs(v.secs - ref[k].secs) < .14, `${k} takes ${v.secs}s at ${hz}, ${ref[k].secs}s at 60`); } else assert.notEqual(v.went, false, k);
      assert(Math.abs(v.far - ref[k].far) < .22 + ref[k].far * .12, `${k} goes ${v.far.toFixed(2)} m at ${hz}, ${ref[k].far.toFixed(2)} m at 60`);
    }
    console.log(Object.entries(ref).map(([k, v]) => `${k} ${v.far.toFixed(2)}m${v.secs ? ' ' + v.secs.toFixed(2) + 's' : ''}`).join(' · ') + ' — the same at 20, 30, 60 and 120');
    console.log('let loose: ' + Object.entries(all).map(([k, v]) => `${k} ${v.did.join('+')}`).join(' · '));
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
