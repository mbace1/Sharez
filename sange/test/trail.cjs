// node sange/test/trail.cjs - the path of a blade is a curve, at sixty pictures a second and at thirty: no corner anywhere along it.
const assert = require('node:assert/strict'), { launch, open } = require('./kit.cjs');
(async () => {
  const b = await launch(); try {
    const p = await open(b, { w: 420, h: 300, query: '?seed=ASH7&skip&graphics=compatible', seed: 'trail', seam: 'window.T = { run, enemies };' }); await p.keyboard.press('Enter');
    const R = await p.evaluate(() => {
      const q = __sange.s.players[0], out = []; tick(120); const quiet = () => { q.mercy = 9; for (const e of [...T.enemies]) e.remove(); T.enemies.length = 0; T.run.queue[0] = 'zombie'; T.run.queue.length = 1; T.run.pulse = 1e9; };
      for (const fps of [60, 30]) for (const type of ['cut', 'sweep']) for (let ch = 0; ch < 3; ch++) {
        tick(70, 1000 / 60, quiet); q.yaw = 0; q.chainT = 9; let worst = 0; const N = ch + 1; let n = 0, was = null;
        q.acts.push(type); for (let i = 0; i < 1.6 * fps * N; i++) { tick(1, 1000 / fps, quiet); if (q.atk && q.atk !== was) { was = q.atk; n++; } if (n && n < N && q.atk && q.atk.phase === 'r') q.acts.push(type);
          const t = q.pup.trail; if (!t.m.visible || t.on < .3 || n < N) continue; const A = t.A, P = t.P, K = 5, rows = P.length / 3 / K, pt = []; for (let r = 0; r < rows; r++) { const o = (r * K + 4) * 3; if (A[o + 2] < .65 * t.on) break; const v = [P[o], P[o + 1], P[o + 2]], l = pt[pt.length - 1]; if (!l || Math.hypot(v[0] - l[0], v[1] - l[1], v[2] - l[2]) > .05) pt.push(v); }
          for (let j = 2; j < pt.length; j++) { const u = pt[j - 1].map((x, k) => x - pt[j - 2][k]), w = pt[j].map((x, k) => x - pt[j - 1][k]), lu = Math.hypot(...u), lw = Math.hypot(...w); if (lu < .12 && lw < .12) continue; worst = Math.max(worst, Math.acos(Math.max(-1, Math.min(1, (u[0] * w[0] + u[1] * w[1] + u[2] * w[2]) / lu / lw))) * 57.3); } }
        out.push([fps, type, ch, Math.round(worst)]);
      } return out;
    });
    console.log(R.map(r => r.join(' ')).join(' | ')); for (const [fps, type, ch, w] of R) assert(w < (fps === 60 ? 30 : 40), `${type} ${ch} at ${fps}: a corner of ${w} degrees`);
    assert.deepEqual(p.errors, []); console.log('ok: no corners in the path of a blade');
  } finally { await b.close(); }
})().catch(e => { console.error(e.message.slice(0, 900)); process.exit(1); });
