// node sange/test/run.mjs — the run's rules, in bare node.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { QUIET, TRAITS, SWORDS, OATHS, STORY, REMARKS, traitOf, swordOf, oathsFor, tradesFor, remarkFor, LENGTH, STEPS, HOSTS, ROADS, BLESSINGS, MASKS, MOVES, HOME, PAIRS, DEEP, maskOf, pairOf, giftOf, giftsFrom, rngFrom, newSeed, cleanSeed, roadsFor, muster, offerFor, isBoss, actOf, strikers, alive, CO } from '../run.js';

assert(!/Math\.random\(\)/.test(readFileSync(new URL('../run.js', import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, '')), 'the run is drawn from the seed alone');
const seeds = Array.from({ length: 400 }, (_, i) => newSeed(rngFrom(i)));
assert(new Set(seeds).size > 398 && seeds.every((s) => cleanSeed(s) === s), 'seeds are distinct and survive being typed');
assert.equal(cleanSeed(' ash-7 !'), 'ASH7');

const met = { roads: new Set(), hosts: new Set(), offered: new Set(), masks: new Set(), gifts: new Set() };
for (const seed of seeds) {
  for (let stage = 0; stage < LENGTH; stage++) {
    const roads = roadsFor(seed, stage);
    assert.deepEqual(roads, roadsFor(seed, stage), 'the same seed gives the same roads');
    if (isBoss(stage)) { assert.equal(roads.length, 1); assert.equal(roads[0].host, actOf(stage).boss); continue; }
    if (stage) {
      assert.equal(roads.length, 2);
      assert(roads[0].type !== roads[1].type || roads[0].host !== roads[1].host, `${seed} stage ${stage}: a choice between two of the same is no choice`);
      assert(roads.some((r) => !QUIET.has(r.type)), 'there is always a road to fight on');
      const [a, b] = roads.map((r) => r.mask); assert(!a || a !== b, 'the two roads do not lead to the same one');
    }
    for (const r of roads) {
      assert(ROADS[r.type], r.type); met.roads.add(r.type);
      if (QUIET.has(r.type)) { assert(!r.mask && !r.host, 'nobody hangs where there is nobody to fight'); continue; }
      assert(r.mask === 'smith' || maskOf(r.mask), r.mask); met.masks.add(r.mask);
      const host = HOSTS.find((h) => h.id === r.host); assert(host.act <= Math.floor(stage / STEPS), 'nobody turns up before their act'); met.hosts.add(host.id);
      const one = muster(seed, stage, r, 1), four = muster(seed, stage, r, 4);
      assert(one.length >= 10 && four.length > one.length * 1.8, 'a band meets more of them');
      assert.deepEqual(four.slice(0, one.length), one, 'a friend joining adds people, it does not reroll them');
      assert(one.filter((k) => k === 'oni').length <= 2);
    }
  }
  const held = {};
  for (let stage = 0; stage < 40; stage++) {
    const o = offerFor(seed, stage, held);
    assert.deepEqual(o.map((b) => b.id), offerFor(seed, stage, held).map((b) => b.id));
    assert.equal(new Set(o).size, o.length, 'never the same blessing twice in one offer');
    assert(o.every((b) => (held[b.id] || 0) < b.max && !b.coop), 'nothing already full, and nothing for a band of one');
    if (stage < 6) assert.equal(o.length, 3);
    for (const b of o) met.offered.add(b.id);
    if (o.length) held[o[stage % o.length].id] = (held[o[stage % o.length].id] || 0) + 1;
  }
}
// ---- what the masks give: three of six moves, never one that is already as deep as it goes
for (const seed of seeds.slice(0, 120)) {
  const held = {}, rng = rngFrom(seed + '/bot');
  for (let stage = 0; stage < 60; stage++) {
    const M = MASKS[Math.floor(rng() * 6)], g = giftsFrom(seed, stage, M.id, held, { rare: stage % 4 === 3 });
    assert.deepEqual(g, giftsFrom(seed, stage, M.id, held, { rare: stage % 4 === 3 }), 'the same seed and the same hands are given the same');
    assert.equal(new Set(g.map((x) => x.move)).size, g.length); const left = MOVES.filter((v) => (held[`${M.id}:${v.id}`] || 0) < DEEP).length; assert.equal(g.length, Math.min(3, left), 'three, while there are three left to give');
    if (!stage) assert(['cut', 'sweep', 'thrust'].includes(g[0].move), 'the first one goes on a strike');
    for (const x of g) { assert(x.to > x.was && x.to <= DEEP && x.desc, x.id); met.gifts.add(x.id); }
    if (!g.length) continue; const x = g[Math.floor(rng() * g.length)]; for (const m of MASKS) if (m.id !== x.mask) delete held[`${m.id}:${x.move}`]; held[x.id] = x.to;
    assert(MOVES.every((v) => MASKS.filter((m) => held[`${m.id}:${v.id}`]).length <= 1), 'one spirit to a move');
  }
}
assert.equal(met.masks.size, 7, 'every mask and the smith turn up'); assert.equal(met.gifts.size, 36, 'every mask gives on every move');
for (const m of MASKS) { assert(m.does.length === DEEP && MOVES.some((v) => v.id === HOME[m.id][0]), m.id); assert.equal(giftOf(m.id, HOME[m.id][0]).own, HOME[m.id][1]); }
assert.equal(new Set(MASKS.map((m) => HOME[m.id][0])).size, 6, 'each of the six is at home on a move of its own');
const twos = MASKS.flatMap((a, i) => MASKS.slice(i + 1).map((b) => pairOf(a.id, b.id))); assert(twos.length === 15 && twos.every((k) => PAIRS[k]) && new Set(twos.map((k) => PAIRS[k][0])).size === 15, 'any two of them have something to say to each other, and no two pairs the same');
assert.equal(met.roads.size, 6, 'every road turns up'); assert.equal(met.hosts.size, HOSTS.length, 'every host turns up');
assert.equal(met.offered.size, BLESSINGS.filter((b) => !b.coop).length, 'every blessing is offered to somebody');
for (let s = 1; s < LENGTH; s++) assert(strikers(s) >= strikers(s - 1) && alive(s) >= alive(s - 1), 'it never gets easier by itself');
// what a friend adds: more of them for each of you, life for a boss, and never more bodies than a machine can carry; one alone has the night he always had
assert.deepEqual([0, 3, 5, 8, 11].map(s => [strikers(s), alive(s), alive(s, 1, true)].join('/')), ['2/8/8', '4/9/9', '6/11/11', '9/12/11', '11/14/11'], 'one alone');
for (let s = 0; s < LENGTH; s++) for (let n = 2; n <= 4; n++) { assert(strikers(s, n) > strikers(s, n - 1) || strikers(s, n) === 9 + 2 * n, `stage ${s}: ${n} of you are pressed no harder than ${n - 1}`); assert(alive(s, n) >= alive(s, n - 1) && alive(s, n) <= 21 && alive(s, n, true) <= 14, 'a crowd, not a crash'); assert(CO.rest[n] < 1 && CO.boss * (n - 1) > 0); }
const distinct = new Set(seeds.map((s) => JSON.stringify(Array.from({ length: LENGTH }, (_, i) => roadsFor(s, i)))));
assert(distinct.size > 395, 'two seeds are two different nights');
// ---- somebody you are sent after is of a kind, and not in the first act
{ const kinds = new Set(); for (const seed of seeds) for (let stage = 0; stage < LENGTH; stage++) { const t = traitOf(seed, stage); assert(!t || TRAITS[t]); if (stage < STEPS - 1) assert.equal(t, ''); kinds.add(t); } assert.equal(kinds.size, 1 + Object.keys(TRAITS).length); }
// ---- swords: each gives up something for what it has, and nobody is left without one
assert.equal(swordOf('nothing').id, 'first'); assert.equal(new Set(SWORDS.map((s) => s.k)).size, 4); for (const s of SWORDS.slice(1)) assert(s.price && s.desc, s.id);
// ---- oaths: three a night, and all of them in the end
{ const all = new Set(); for (let n = 0; n < 5; n++) { const o = oathsFor(n); assert.equal(new Set(o).size, 3); o.forEach((x) => all.add(x.id)); } assert.equal(all.size, OATHS.length); }
// ---- the well: always a drink for nothing, never more than there is to pay with, and never the thing that went in
for (const seed of seeds) for (const petals of [1, 2, 3, 5]) { const held = { 'fox:cut': 2, 'hare:dodge': 1 }, t = tradesFor(seed, 6, held, petals); assert.deepEqual(t, tradesFor(seed, 6, held, petals)); assert.equal(t.at(-1).id, 'drink'); assert(t.length > 1 && t.length < 4);
  for (const x of t) { assert(petals - x.debt >= (petals < 2 ? petals : 2), `${petals} petals and ${x.debt} to pay`); if (x.id !== 'drink') assert(x.price && (x.gift || x.bless)); } const s = t.find((x) => x.id === 'swap'); assert(s && !held[s.gift.id] && held[Object.keys(held).find((k) => k.endsWith(s.gift.move))] < s.gift.to, 'deeper, and somebody else'); }
assert.equal(tradesFor('ABCDE', 5, {}, 5).some((x) => x.id === 'swap'), false, 'nothing to give up');
// ---- and somebody who has something to say
assert.equal(new Set(STORY).size, STORY.length); for (const h of HOSTS) for (const k of [...Object.keys(h.w), ...(h.lead || [])]) assert(REMARKS[k], k + ': he says nothing about it'); assert(remarkFor('', false) && remarkFor('', true, 9));
console.log(`run: ${seeds.length} seeds × ${LENGTH} stages · ${met.hosts.size} hosts · ${met.offered.size} from the smith, ${met.gifts.size} from the masks · ${distinct.size} distinct nights`);
