// A pair of hands for the machine. `miss` is how often it does not flip at a
// ball it should have, `lag` how late it is, in seconds. Policies for the shop.
import { CHARMS } from '../js/data.js?v=1';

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
    run.hold(s, now < st.until[s]);
  }
}
export const LIKE = { deep: 9, crowd: 9, hot: 10, luck: 10, blood: 8, lantern: 6, loud: 6, twins: 8, gold: 7, second: 9, snow: 7, long: 6, peg: 7, echo: 6, memory: 8, nails: 6, leye: 5, lbolt: 6, lcoin: 5, magnet: 4, left: 4, right: 4, last: 5, grave: 4, lock: 4, pair: 3, salt: 3, money: 2, stub: 3 };
export function shop(run, how, rnd = Math.random) {
  if (how === 'none') return;
  for (let n = 0; n < 12; n++) {
    const can = run.offer.filter(c => c && CHARMS[c].cost <= run.tickets); if (!can.length) { if (how === 'sharp' && run.tickets >= run.rollCost + 3 && run.charms.length < run.pockets) { run.roll(); continue; } break; }
    const pick = how === 'sharp' ? can.sort((a, b) => LIKE[b] - LIKE[a])[0] : can[Math.floor(rnd() * can.length)];
    if (run.charms.length >= run.pockets) { if (how !== 'sharp') break; const worst = [...run.charms].sort((a, b) => LIKE[a] - LIKE[b])[0]; if (LIKE[pick] <= LIKE[worst] + 1) break; run.sell(worst); if (!run.buy(pick)) break; } else run.buy(pick);
  }
}
export const DEAL = { match: 6, balls: 7, mult: 9, pocket: 5, teeth: 6, bump: 4, bless: 3, swords: 5, tickets: 4 };
