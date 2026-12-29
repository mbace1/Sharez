// node test/balance.mjs [sharp|casual|clumsy|none] [runs] : how far does each
// kind of player get? An instrument, never a gate.
import { Run } from '../js/run.js?v=3';
import { makeRng } from '../js/rng.js?v=3';
import { hand, shop, DEAL } from './bot.mjs';
export const WHO = { sharp: { miss: 0.12, lag: 0.02, stream: 3, shop: 'sharp' }, casual: { miss: 0.35, lag: 0.05, stream: 2, shop: 'some' }, clumsy: { miss: 0.6, lag: 0.07, stream: 2, shop: 'some' }, none: { miss: 0.25, lag: 0.03, stream: 3, shop: 'none' } };
const who = process.argv[2] ?? 'casual', N = +(process.argv[3] ?? 24), from = +(process.argv[4] ?? 0), W = WHO[who], left = [0, 0, 0, 0, 0, 0], pots = [], secs = [], kinds = {}, sec = [];
for (let n = 0; n < N; n++) {
  const r = new Run({ seed: 100 + from + n }), g = makeRng(900 + from + n), rnd = g.next;
  while (!['dead', 'free'].includes(r.phase)) {
    if (r.phase === 'phone') { r.deal([...r.calls].sort((a, b) => DEAL[b] - DEAL[a])[W.shop === 'sharp' ? 0 : g.int(3)]); continue; }
    if (r.phase === 'tally') { r.next(); continue; }
    shop(r, W.shop, rnd); if (W.shop === 'sharp' && r.canPayEarly && r.r === 2) { r.payEarly(); continue; }
    const i = r.d * 3 + r.r; r.play(false); const o = { ...W, rnd };
    for (let k = 0; r.phase === 'play' && k < 60 * 400; k++) { hand(r, o); r.update(1 / 60); r.drain(); }
    if (r.phase === 'play') { console.log('ROUND NEVER ENDS', r.seed, r.d, r.r, r.table.balls.length); process.exit(1); }
    (pots[i] ??= []).push(r.pot); (sec[i] ??= []).push(r.time); for (const k in r.hits) kinds[k] = (kinds[k] ?? 0) + r.hits[k] / N;
  }
  left[r.phase === 'free' ? 5 : r.d]++;
}
const med = a => a.sort((x, y) => x - y)[a.length >> 1];
console.log(who, 'ended at debt 1..5, free:', left.join(' '), '| median pot', pots.map(med).join(' '), '| secs', sec.map(a => Math.round(med(a))).join(' '));
console.log('  from', Object.entries(kinds).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${Math.round(v)}`).join(' '));
