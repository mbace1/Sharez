// THE MAP SAYS EMPTY, played without a screen: node missiles-with-love/test/empty.mjs
import { PLACES, createWorld, createFlight, stepFlight, createRadar, stepRadar, pilot, nearest, verdict, NEAR, END } from '../js/empty/sim.js';
let bad = 0; const ok = (n, c, i = '') => { console.log(c ? '  ok  ' : '  FAIL', n, i); if (!c) bad++; };
const fly = (p, seed, hands) => { const F = createFlight(createWorld(p, seed)); for (let i = 0; i < 60 * 45 && !F.down; i++) stepFlight(F, 1 / 60, hands(F)); return F; };
const med = (a) => [...a].sort((x, y) => x - y)[a.length >> 1], N = 60;
for (let p = 0; p < 3; p++) {
  const id = PLACES[p].id, run = (h) => Array.from({ length: N }, (_, s) => fly(p, s + 1, h)), good = run((F) => pilot(F)), idle = run(() => ({ x: 0, y: 0 })), glide = run((F) => pilot(F, 0)), dive = run((F) => ({ x: 0, y: -1 }));
  const m = (l) => med(l.map((F) => F.ok ? F.d : 0)).toFixed(0), t = (l) => med(l.map((F) => F.t)).toFixed(1), q = (l) => l.filter((F) => !F.ok).length;
  console.log(`  ${id}: good ${m(good)} m ${t(good)} s (${q(good)} quiet) · hands off ${m(idle)} m ${t(idle)} s (${q(idle)}) · only holding up ${m(glide)} m ${t(glide)} s (${q(glide)}) · straight down ${m(dive)} m ${t(dive)} s`);
  ok(`${id}: every flight comes down`, [...good, ...idle, ...glide, ...dive].every((F) => F.down)); ok(`${id}: a good flight lasts 20 to 30 seconds`, +t(good) > 20 && +t(good) < 30); ok(`${id}: riding the warm air beats leaving it alone`, +m(good) > +m(idle) * 1.35 && +m(good) > +m(glide) * 1.3); ok(`${id}: and it is not safe`, q(idle) + q(glide) > 3); ok(`${id}: a good pilot hardly ever hurts anybody`, q(good) <= N * 0.05);
}
for (let k = 0; k < 3; k++) { const ys = [-300, -80, 104], R = createRadar(); while (R.pick === null) stepRadar(R, 1 / 60, Math.max(-1, Math.min(1, (ys[k] - R.y) / 20)), ys); ok(`the dot can reach ${PLACES[k].id}`, R.pick === k && Math.abs(R.y - ys[k]) < 12, R.y.toFixed(0)); }
{ const W = createWorld(1, 5); ok('the same seed is the same evening', JSON.stringify(W.stops) === JSON.stringify(createWorld(1, 5).stops)); ok('even the marsh has somebody in it', W.people.some((p) => p.z > 560 && p.z < END)); ok('the words', verdict(14.2, 'Aino', true) === 'Missed Aino by 14 metres.' && !/miss/i.test(verdict(3, 'x', false)) && NEAR > 5 && nearest(W, 0, 0).d > 0); }
console.log(bad ? `${bad} FAILED` : 'all ok'); process.exit(bad ? 1 : 0);
