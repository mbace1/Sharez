// Policies for the shop and the phone. The hands themselves are in js/auto.js.
import { CHARMS } from '../js/data.js?v=2';

export { hand } from '../js/auto.js?v=2';
export const LIKE = { deep: 9, crowd: 9, hot: 10, luck: 10, blood: 8, lantern: 6, loud: 6, twins: 8, gold: 7, second: 9, snow: 7, long: 6, peg: 7, echo: 6, memory: 8, nails: 6, leye: 5, lbolt: 6, lball: 5, steel: 6, credit: 3, magnet: 4, left: 4, right: 4, last: 5, grave: 4, lock: 4, pair: 3, salt: 3, money: 2, stub: 3 };
export function shop(run, how, rnd = Math.random) {
  if (how === 'none') return;
  for (let n = 0; n < 12; n++) {
    const can = run.offer.filter(c => c && CHARMS[c].cost <= run.tickets); if (!can.length) { if (how === 'sharp' && run.tickets >= run.rollCost + 3 && run.charms.length < run.pockets) { run.roll(); continue; } break; }
    const pick = how === 'sharp' ? can.sort((a, b) => LIKE[b] - LIKE[a])[0] : can[Math.floor(rnd() * can.length)];
    if (run.charms.length >= run.pockets) { if (how !== 'sharp') break; const worst = [...run.charms].sort((a, b) => LIKE[a] - LIKE[b])[0]; if (LIKE[pick] <= LIKE[worst] + 1) break; run.sell(worst); if (!run.buy(pick)) break; } else run.buy(pick);
  }
}
export const DEAL = { match: 6, balls: 7, mult: 9, pocket: 5, greed: 6, bump: 4, bless: 3, swords: 5, tickets: 4 };
