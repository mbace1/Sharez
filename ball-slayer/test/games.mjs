// node test/games.mjs [runs] : do the jackpot games end, and what do they pay
// for a poor hand and a good one? The gate is that they end and never lose a ball
// out of the world; the numbers are for reading.
import { GAMES, Wall, Drum, Plank, Green, Drop } from '../js/games.js?v=2';
import { makeRng } from '../js/rng.js?v=2';
const N = +(process.argv[2] ?? 30), med = a => a.sort((x, y) => x - y)[a.length >> 1]; let bad = 0;
import { HAND } from '../js/auto.js?v=2';
if (process.argv[1].endsWith('games.mjs')) {
  for (const G of GAMES) { const line = [G.title.padEnd(10)]; for (const off of [0.7, 0.1]) { const won = [], secs = []; for (let i = 0; i < N; i++) { const r = makeRng(i + 1), g = G === Drop ? new G(r, 600) : new G(r, 6), k = { bad: off, rnd: makeRng(i + 50).next }; let n = 0; for (; !g.over && n < 60 * 90; n++) { g.update(1 / 60, HAND[G.title](g, k)); g.drain(); for (const b of g.balls) if (!Number.isFinite(b.x + b.y)) { bad++; g.over = true; } } if (!g.over) { bad++; line.push('NEVER ENDS'); } won.push(g.won); secs.push(g.t); } line.push(`${off > 0.5 ? 'poor' : 'good'} hand ${med(won)} (${won[0]}..${won.at(-1)}) in ${Math.round(med(secs))} s`); } console.log(line.join('  ')); }
  console.log(bad ? `${bad} FAILED` : 'all of them end'); process.exit(bad ? 1 : 0);
}
