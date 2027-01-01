// THE WAY ROUND (js/tour.js, trip): a new one every time.   node test/trip.mjs
import { load, suite } from './_game.mjs';
const { TOUR, trip } = await load('tour'), { ok, end } = suite('way round'), ids = l => l.map(x => x.id).join(), all = TOUR.map(l => l.id).sort().join();
const L = Array.from({ length: 400 }, (_, i) => trip(i + 1)), firsts = {}; for (const l of L) firsts[l[0].id] = (firsts[l[0].id] || 0) + 1;
ok(L.every(l => l.map(x => x.id).sort().join() === all), 'every river once');
ok(L.every(l => l.at(-1).id === 'the-big-falls'), 'the Big Falls last');
ok(Object.keys(firsts).length === 7 && Math.min(...Object.values(firsts)) > 30, 'any of the others first: ' + JSON.stringify(firsts));
ok(new Set(L.map(ids)).size > 350, 'and hardly ever the same way twice');
ok(L.every((l, i) => { const m = trip(i + 1, l[0].id); return m[0].id !== l[0].id && m.length === 8 && m.at(-1).id === 'the-big-falls' && new Set(ids(m).split(',')).size === 8; }), 'never the start you had last time');
ok(ids(trip(5)) === ids(trip(5)), 'one number, one way');
end();
