// GRUDGES (js/grudge.js): who got you, and whether you are even.   node test/grudge.mjs
import { load, suite } from './_game.mjs';
const { Grudge } = await load('grudge'), { ok, part, end } = suite('grudge');
await part('grudge', () => {
  const g = new Grudge(), d = (by, id) => g.dunk({ by, id }, 0);
  ok(d(-1, 0) === '' && d(0, 0) === '' && !g.owed.size, 'the river, and yourself, are nobody to be cross with'); ok(d(2, 3) === '' && d(0, 3) === '', 'nor is what others do, and somebody who did nothing is not paid back');
  ok(d(2, 0) === 'them' && d(2, 0) === 'again' && g.owed.has(2), 'once, and again'); ok(/Got you<\/b> twice/.test(g.says(2)), 'it is remembered'); ok(d(0, 2) === 'payback' && !g.owed.has(2) && d(0, 2) === '', 'payback once for it'); ok(/Even<\/b> 2–2/.test(g.says(2)) && g.says(3) === '', 'and then you are even');
});
end();
