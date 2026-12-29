// node sange/test/motion.cjs — the same blow at any frame rate.
// Every strike the player owns, and every dodge, at 20, 30, 60 and 120 frames a second:
// the phases come in order, the step carries the same distance, the sole on the ground
// stays where it was put, and the blade is moving fastest while it can cut. And everyone's
// walk: planted feet do not slide, nobody starts or stops in no time, no club is in the ground.
// And the steel is there when the hit is: his strikes and theirs, within a sixteenth of a second.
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
    // and each of the dead, let loose for fifteen seconds with their own head on, longer if the one thing he is known for has not come up
    const loose = await Promise.all([['zombie', 'bandit', 'ronin', 'spear', 'archer'], ['shinobi', 'oni', 'glaive', 'gaki', 'headless'], ['monk', 'ghost', 'troll']].map(async kinds => {
      const p = await open(b, { w: 320, h: 200, query: '?graphics=compatible', seed: 'LOOSE', seam: 'window.wild = { SPAWN, enemies, players: () => players, run, rocks };' }); await p.keyboard.press('Enter');
      const r = await p.evaluate(kinds => Object.fromEntries(kinds.map(k => {
        for (const e of [...__sange.s.enemies]) e.remove(); __sange.s.enemies.length = 0; const R = __sange.s.run, a = __sange.s.players[0]; R.queue.length = 0; R.queue.push('zombie'); R.pulse = 1e9; R.t = 0; a.pos.set(0, 0, 4); a.hp = 5;
        const e = __sange.spawn[k](0, k === 'troll' ? -7 : -2.5), did = new Set(); let ok = true, near = 99, rocks = 0; const must = { monk: 'ring', ghost: 'vanish', troll: 'rock', shinobi: 'saix', headless: 'nodsweep', gaki: 'pounce' }[k]; for (let i = 0; i < 450 || must && !did.has(must) && i < 1350; i++) { a.mercy = 9; R.pulse = 1e9; tick(1); if (__sange.s.rocks.length) did.add('rock'); if (e.atk) did.add(e.atk.type); if (e.ringT > 0) did.add('ring'); if (e.fade > .5) did.add('vanish'); if (e.drawT > 0) did.add('draw'); rocks = Math.max(rocks, __sange.s.rocks.length); near = Math.min(near, e.pos.distanceTo(a.pos)); ok = ok && e.pup.body.root.matrixWorld.elements.every(Number.isFinite) && Math.hypot(e.pos.x, e.pos.z) < 40; }
        if (rocks) did.add('rock'); return [k, { ok, near, did: [...did] }];
      })), kinds); assert.deepEqual(p.errors, [], kinds.join()); await p.close(); return r;
    }));
    // a foot that is down stays where it was put, whoever he is and whichever way he goes; nobody starts
    // or stops in no time; and what they carry is on top of the ground
    const walked = await Promise.all([['hero', 'zombie', 'ronin'], ['headless', 'troll', 'glaive', 'oni']].map(async kinds => {
      const p = await open(b, { w: 320, h: 200, query: '?graphics=compatible', seed: 'WALK', seam: 'window.wild = { run };' }); await p.keyboard.press('Enter');
      const r = await p.evaluate(kinds => Object.fromEntries(kinds.map(k => {
        for (const e of [...__sange.s.enemies]) e.remove(); __sange.s.enemies.length = 0; const R = __sange.s.run, a = __sange.s.players[0], hero = k === 'hero', keys = ['KeyD', 'KeyS', 'KeyA', 'KeyW'], key = (c, d) => dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code: c, key: c, bubbles: true })); R.queue.length = 0; R.queue.push('zombie'); a.pos.set(0, 0, 0);
        let e = a; if (!hero) { e = __sange.spawn[k](0, -8); e.state = 'fight'; e.riseT = 0; e.cd = 9; } const V = a.pos.constructor, last = [null, null], slip = [], at = new V().copy(e.pos), v = new V(), was = new V(); let push = 0, low = 9, on = 0;
        tick(360, 1000 / 60, () => { R.pulse = 1e9; a.mercy = 9; a.hp = 5; if (!hero) e.cd = 9; else if (on % 90 === 0) { keys.forEach(c => key(c, 0)); key(keys[on / 90 % 4], 1); } on++;
          const P = e.pup, F = P.body.sole2; v.subVectors(e.pos, at).multiplyScalar(60); at.copy(e.pos); if (on > 3 && !hero && !e.stagger) push = Math.max(push, v.distanceTo(was) * 60); was.copy(v);
          if (on > 20 && P.tipW) low = Math.min(low, P.tipW.y - __place.ground(P.tipW.x, P.tipW.z));
          if (F) F.forEach((f, i) => { const down = f.mode === 1 && P.way && P.way.down && P.way.down[i], q = down ? new V().setFromMatrixPosition(f.toe.matrixWorld) : null; if (q && last[i]) slip.push(Math.hypot(q.x - last[i].x, q.z - last[i].z) * 60 / e.S); last[i] = q; }); });
        keys.forEach(c => key(c, 0)); slip.sort((x, y) => x - y); return [k, { n: slip.length, slip: slip[slip.length * .9 | 0], push, low }];
      })), kinds); assert.deepEqual(p.errors, [], kinds.join()); await p.close(); return r;
    }));
    // the hit is counted while the blade lies across the one it hits
    const steel = await (async () => {
      const p = await open(b, { w: 320, h: 200, query: '?graphics=compatible', seed: 'STEEL', seam: `window.G = { n: 0, spawn: SPAWN, clear() { for (const e of enemies) e.remove(); enemies.length = 0; run.queue.length = 0; run.queue.push('zombie'); run.pulse = 1e9; run.t = 0; } }; { const s0 = struck, b0 = blow; struck = (...x) => { G.n++; return s0(...x); }; blow = (...x) => { G.n++; x[2].mercy = 9; return b0(...x); }; }` }); await p.keyboard.press('Enter');
      const r = await p.evaluate(() => {
        const S = __sange.s, out = {}, ms = 1000 / 120, a = S.players[0]; tick(5);
        const gap = (f, d) => { const t = f.pup.tipW, k = f.S, bx = d.pos.x - f.pos.x, bz = d.pos.z - f.pos.z, l = Math.hypot(bx, bz) || 1, x = t.x - f.pos.x, z = t.z - f.pos.z, on = (x * bx + z * bz) / l / k, h = t.y / k; return Math.abs(x * bz - z * bx) / l / k + Math.max(0, h - 1.7) + Math.max(0, .6 - h) + Math.max(0, .95 - on); };
        const go = (f, d, start) => { const n = G.n, L = []; let hit = -1, clock = 0; start(); for (let i = 0; i < 420 && (f.atk || i < 4) && !(hit >= 0 && clock > hit + .07); i++) { tick(1, ms); clock += f.dtN ?? ms / 1000; if (hit < 0 && G.n > n) hit = clock; L.push([clock, gap(f, d)]); } return hit < 0 ? 9 : Math.min(...L.filter(x => Math.abs(x[0] - hit) < .0625).map(x => x[1])); };
        for (const type of ['cut', 'sweep', 'thrust']) for (const ch of type === 'sweep' ? [0, 1] : [0, 1, 2]) { G.clear(); Object.assign(a, { atk: null, stagger: 0, evT: 0, mercy: 9, yaw: 0, vx: 0, vz: 0 }); const e = G.spawn.bandit(0, 1.6); Object.assign(e, { state: 'fight', riseT: 0, hp: 99, ai: () => 0, guards: false }); tick(30, ms); a.pos.set(0, 0, 0); e.pos.set(0, 0, 1.6); a.yaw = 0; a.chain = ch - 1; a.chainT = ch ? 0 : 9; out['his ' + type + ch] = go(a, e, () => a.attack(type, { yaw: 0, step: .1 })); }
        // out of the scabbard, out of a parry, out of a run
        for (const [n, z, step, o] of [['draw', 1.6, .1, { sheathed: true, outT: 0 }], ['answer', 1.6, .1, { riposteT: .9 }], ['rush', 3.3, 2, {}]]) { G.clear(); Object.assign(a, { atk: null, stagger: 0, evT: 0, mercy: 9, vx: 0, vz: 0 }); const e = G.spawn.bandit(0, z); Object.assign(e, { state: 'fight', riseT: 0, hp: 99, ai: () => 0, guards: false }); tick(30, ms); a.pos.set(0, 0, 0); e.pos.set(0, 0, z); a.yaw = 0; a.chainT = 9; Object.assign(a, o); out['his ' + n] = go(a, e, () => a.attack('cut', { yaw: 0, step })); }
        for (const [k, type, r] of [['bandit', 'cut', 1.5], ['ronin', 'cut', 1.5], ['ronin', 'sweep', 1.5], ['spear', 'pike', 2.4], ['glaive', 'reap', 1.5], ['shinobi', 'saix', 1.5], ['shinobi', 'stab', 1.5], ['headless', 'nodsweep', 1.5], ['headless', 'nodcut', 1.5], ['troll', 'swipe', 1.9], ['oni', 'swipe', 1.9]]) { G.clear(); Object.assign(a, { atk: null, mercy: 0, hp: 5, guarding: false, parryT: 9 }); a.pos.set(0, 0, 0); const e = G.spawn[k](0, -r); Object.assign(e, { state: 'fight', riseT: 0, ai: () => 0 }); tick(40, ms); a.pos.set(0, 0, 0); a.vel.set(0, 0, 0); e.pos.set(0, 0, -r); e.yaw = 0; e.stagger = 0; out[k + ' ' + type] = go(e, a, () => e.attack(type)); }
        return out;
      });
      // what stops the two of them when steel goes in stops nothing else: his guard goes up at once and time goes on behind it
      await p.evaluate(() => { G.clear(); const a = __sange.s.players[0]; tick(60, 1000 / 60); Object.assign(a, { atk: null, stagger: 0, evT: 0, mercy: 0, hp: 5 }); }); await p.keyboard.down('Space');
      const up = await p.evaluate(() => { const a = __sange.s.players[0]; tick(30, 1000 / 60); return { up: a.guarding, for: a.parryT }; }); await p.keyboard.up('Space');
      assert(up.up, 'he does not guard'); assert(Math.abs(up.for - .5) < .04, `half a second behind his guard is ${up.for.toFixed(2)} s to him`);
      assert.deepEqual(p.errors, []); await p.close(); return r;
    })();
    for (const [k, v] of Object.entries(steel)) assert(v < .45, `${k}: the hit is counted with the blade ${v.toFixed(2)} m away`);
    const steps = Object.assign({}, ...walked); for (const [k, v] of Object.entries(steps)) { assert(v.n > 60, `${k} hardly walked: ${v.n}`); assert(v.slip < .4, `${k}: a planted foot slides at ${v.slip.toFixed(2)} m/s`); assert(v.push < 40, `${k} starts at ${v.push.toFixed(0)} m/s²`); assert(v.low > -.08, `${k} has his weapon ${(-v.low).toFixed(2)} m in the ground`); }
    const all = Object.assign({}, ...loose); for (const [k, v] of Object.entries(all)) { assert(v.ok, k + ' came apart or walked off'); assert(v.did.length, k + ' did nothing in fifteen seconds'); }
    for (const [k, t] of [['monk', 'ring'], ['ghost', 'vanish'], ['troll', 'rock'], ['shinobi', 'saix'], ['headless', 'nodsweep'], ['gaki', 'pounce']]) assert(all[k].did.includes(t), `${k} never did ${t}: ${all[k].did}`);
    const [, , ref] = got;
    for (const [i, r] of got.entries()) for (const k in r) {
      const hz = [20, 30, 60, 120][i], v = r[k]; assert.notEqual(v, 'refused', k); assert(v.ok, `${k} at ${hz}`);
      if (v.seen !== undefined) { assert.equal(v.seen, 'war', `${k} at ${hz}: ${v.seen}`); assert(Math.abs(v.secs - ref[k].secs) < .14, `${k} takes ${v.secs}s at ${hz}, ${ref[k].secs}s at 60`); } else assert.notEqual(v.went, false, k);
      assert(Math.abs(v.far - ref[k].far) < .22 + ref[k].far * .12, `${k} goes ${v.far.toFixed(2)} m at ${hz}, ${ref[k].far.toFixed(2)} m at 60`);
    }
    console.log(Object.entries(ref).map(([k, v]) => `${k} ${v.far.toFixed(2)}m${v.secs ? ' ' + v.secs.toFixed(2) + 's' : ''}`).join(' · ') + ' — the same at 20, 30, 60 and 120');
    console.log('planted feet: ' + Object.entries(steps).map(([k, v]) => `${k} ${v.slip.toFixed(2)}`).join(' · ') + ' m/s');
    console.log('steel from the hit, m: ' + Object.entries(steel).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(' · '));
    console.log('let loose: ' + Object.entries(all).map(([k, v]) => `${k} ${v.did.join('+')}`).join(' · '));
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
