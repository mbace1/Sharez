// A pair of hands for the machine, for the tests and for a machine left alone.
// `miss` is how often it does not flip at a ball it should have, `lag` how late.
import { Wall, Drum, Plank, Green, Drop } from './games.js?v=3';

export function hand(run, o = {}) {
  const { miss = 0.25, lag = 0.03, power = 0.6, stream = 3, rnd = Math.random } = o, st = o.st ??= { until: [0, 0], seen: new Map(), think: 0 };
  const t = run.table, now = run.time;
  if (run.canFire && t.balls.filter(b => !b.free).length < stream && now > (st.nextFire ?? 0)) { run.fire(power + (rnd() - 0.5) * 0.08); st.nextFire = now + 0.5 + rnd() * 0.6; }
  for (const s of [0, 1]) {
    const f = t.flippers[s];
    for (const b of t.balls) {
      const d = (f.x - b.x) * f.side, soon = b.y + b.vy * lag;
      if (d > 1.5 && d < 10.4 && soon < 16.8 && b.y > 8.6 && b.vy < 6) {
        const k = b.id * 2 + s, last = st.seen.get(k); if (last && now - last < 0.5) continue; st.seen.set(k, now);
        if (rnd() >= miss) st.until[s] = now + 0.14;
      }
    }
    // the small bats up the sides go with the same finger
    const u = t.flippers[s + 2]; if (u) for (const b of t.balls) { const d = (u.x - b.x) * u.side; if (d > 2 && d < 8 && b.y + b.vy * lag < u.y + 1.6 && b.y > u.y - 5 && b.vy < 6) { const k = `${b.id}u${s}`; if (now - (st.seen.get(k) ?? -9) < 0.5) continue; st.seen.set(k, now); if (rnd() >= miss) st.until[s] = now + 0.14; } }
    run.hold(s, now < st.until[s]);
  }
}
// and one for each jackpot game; k = { bad: 0..1, rnd }
export const HAND = {
  [Wall.title]: (g, k) => { const b = g.balls.filter(b => b.vy < 0).sort((a, b) => a.y - b.y)[0]; return { x: b ? b.x + (k.off ??= 0) + Math.sin(g.t * 3) * k.bad * 9 : 30 }; },
  [Drum.title]: (g, k) => { const b = g.balls[0]; if (!b) return {}; if ((k.next ?? 0) < g.t) { k.next = g.t + 0.3 + k.bad; const sx = b.x * Math.cos(g.a) - b.y * Math.sin(g.a); k.side = k.rnd() < k.bad ? (k.rnd() < 0.5 ? 0 : 1) : sx > 0 ? 0 : 1; } return { side: k.side }; },
  [Plank.title]: (g, k) => { const on = g.balls.filter(b => !b.fall); if (!on.length) return {}; const last = (k.i ?? 0) >= 7, near = on.slice().sort((a, b) => Math.hypot(a.x - 19, a.y - 78) - Math.hypot(b.x - 19, b.y - 78))[0], c = last ? [near.x, near.y] : on.reduce((a, b) => [a[0] + b.x / on.length, a[1] + b.y / on.length], [0, 0]), v = on.reduce((a, b) => [a[0] + b.vx / on.length, a[1] + b.vy / on.length], [0, 0]), way = [[18, 14], [15, 28], [15, 47], [36, 51], [47, 52], [48, 72], [34, 78], [19, 78]]; k.i ??= 0; if (Math.hypot(c[0] - way[k.i][0], c[1] - way[k.i][1]) < 4 && k.i < way.length - 1) k.i++; const w = way[k.i], q = 1 - k.bad * 0.6; return { down: true, x: 30 + ((w[0] - c[0]) * 1.6 - v[0] * 1.5 * q), y: 45 + ((w[1] - c[1]) * 2.2 - v[1] * 2 * q) }; },
  [Green.title]: (g, k) => { k.f ??= 0; if (!g.still || !g.strokes) { k.f = 0; return { x: 30, y: 60 }; } k.f++; const c = g.balls.find(b => b.cue), t = g.balls.find(b => !b.cue); if (!c || !t) return {}; if (k.f === 1) k.a = Math.atan2(t.y - c.y, t.x - c.x) + (k.rnd() - 0.5) * k.bad * 0.5; const p = 26; if (k.f === 1) return { x: 30, y: 60, down: true, hit: true }; if (k.f < 6) return { x: 30 - Math.cos(k.a) * p, y: 60 - Math.sin(k.a) * p, down: true }; return { x: 30 - Math.cos(k.a) * p, y: 60 - Math.sin(k.a) * p, down: false }; },
  [Drop.title]: (g, k) => ({ x: 30 + (k.off ??= k.bad * (k.rnd() - 0.5) * 50), y: 50, down: g.t > 1 }),
};
