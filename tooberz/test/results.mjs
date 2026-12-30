// what the end of a race says: node test/results.mjs
import assert from 'node:assert/strict';
import { ORD, cupTable, fame, table } from '../js/results.js?v=49';
import { CREW } from '../js/palette.js?v=49';

const rider = (id, stats = {}, more = {}) => ({ id, color: id, bot: id > 0, place: id + 1, finished: true, finishT: 80 + id, stats: { dunks: 0, swims: 1, hits: 0, crates: 0, saves: 0, before: 0, ...stats }, ...more });
const nameOf = t => t.bot ? CREW[t.color].name : 'You';
{
  const got = fame([rider(0, { dunks: 4, hits: 9 }), rider(1, { dunks: 4 }), rider(2, { hits: 9, swims: 0 }), rider(3, { tricks: 12, dunks: 9 })]);
  assert.equal(got.get(3)[0], 'Trick machine'); assert.equal(got.get(2)[0], 'Never got wet');
  assert(!got.has(1), 'four dunks are nothing to be known for next to nine');
  assert.equal(got.get(0)[0], 'Trouble', 'nine hits each: the person has it');
  assert.equal(new Set([...got.values()].map(g => g[0])).size, got.size);
}
for (let n = 0; n < 400; n++) {        // whatever the river counted: one name each at the most, and never one that is not true
  const r = () => Math.random() * 9 | 0, T = Array.from({ length: 1 + n % 8 }, (_, i) => rider(i, { dunks: r(), swims: r(), hits: r(), crates: r(), saves: r(), tricks: r() })), got = fame(T);
  assert.equal(new Set([...got.values()].map(g => g[0])).size, got.size);
  for (const [id, [name, say]] of got) if (name === 'Dunk machine') { const d = T.find(t => t.id === id).stats.dunks; assert(d >= 3 && T.every(t => t.stats.dunks <= d) && say.startsWith(d + ' ')); }
}
const T = [rider(0), rider(1), rider(2, {}, { finishT: 0, finished: false })], html = table(T, { nameOf, clock: s => s.toFixed(2) });
assert.equal(html.match(/<tr/g).length, 3); assert(html.includes('80.00') && html.includes('+1.00') && html.includes('DNF') && html.includes('1 swim<') && !html.includes('undefined') && !html.includes('NaN'));
assert.equal(html.match(/class="me"/g).length, 1); assert(html.includes('>You<') && html.includes(CREW[1].name));
const L = table([rider(0), rider(1, { hits: 5, before: 2 }, { out: true, outT: 31 })], { nameOf, clock: s => s + 's', last: true });
assert(L.includes('last afloat') && L.includes('3 bank hits') && L.includes('31s'));
const c = cupTable([{ t: T[1], total: 17 }, { t: T[0], total: 17 }, { t: T[2], total: 0 }], { nameOf, heats: [[8, 5, 0], [9, 12, 0]], labels: ['A', 'B', 'C'], round: 1, title: 'Cup' });
assert.equal(c.match(/<tr/g).length, 4); assert.equal(c.match(/cup-leader/g).length, 2); assert.equal(c.match(/<b>1st/g).length, 2); assert(c.includes('+12') && c.includes('DNF') && c.includes('–') && ORD.length === 8);
console.log('Results: names for what they did, one each and always true; a race, Last One Afloat and a cup passed.');
