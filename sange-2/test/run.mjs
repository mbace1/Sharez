// node sange-2/test/run.mjs — the run's rules, in bare node.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LENGTH, STEPS, HOSTS, ROADS, BLESSINGS, rngFrom, newSeed, cleanSeed, roadsFor, muster, offerFor, isBoss, actOf, strikers, alive } from '../run.js';

assert(!/Math\.random\(\)/.test(readFileSync(new URL('../run.js', import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, '')), 'the run is drawn from the seed alone');
const seeds = Array.from({ length: 400 }, (_, i) => newSeed(rngFrom(i)));
assert(new Set(seeds).size > 398 && seeds.every((s) => cleanSeed(s) === s), 'seeds are distinct and survive being typed');
assert.equal(cleanSeed(' ash-7 !'), 'ASH7');

const met = { roads: new Set(), hosts: new Set(), offered: new Set() };
for (const seed of seeds) {
  for (let stage = 0; stage < LENGTH; stage++) {
    const roads = roadsFor(seed, stage);
    assert.deepEqual(roads, roadsFor(seed, stage), 'the same seed gives the same roads');
    if (isBoss(stage)) { assert.equal(roads.length, 1); assert.equal(roads[0].host, actOf(stage).boss); continue; }
    if (stage) {
      assert.equal(roads.length, 2);
      assert(roads[0].type !== roads[1].type || roads[0].host !== roads[1].host, `${seed} stage ${stage}: a choice between two of the same is no choice`);
      assert(roads.some((r) => r.type !== 'shrine'), 'there is always a road to fight on');
    }
    for (const r of roads) {
      assert(ROADS[r.type], r.type); met.roads.add(r.type);
      if (r.type === 'shrine') continue;
      const host = HOSTS.find((h) => h.id === r.host); assert(host.act <= Math.floor(stage / STEPS), 'nobody turns up before their act'); met.hosts.add(host.id);
      const one = muster(seed, stage, r, 1), four = muster(seed, stage, r, 4);
      assert(one.length >= 10 && four.length > one.length * 1.8, 'a band meets more of them');
      assert.deepEqual(four.slice(0, one.length), one, 'a friend joining adds people, it does not reroll them');
      assert(one.filter((k) => k === 'oni').length <= 2);
    }
  }
  const held = {};
  for (let stage = 0; stage < 40; stage++) {
    const rare = stage % 4 === 3, o = offerFor(seed, stage, held, { rare });
    assert.deepEqual(o.map((b) => b.id), offerFor(seed, stage, held, { rare }).map((b) => b.id));
    assert.equal(new Set(o).size, o.length, 'never the same blessing twice in one offer');
    assert(o.every((b) => (held[b.id] || 0) < b.max && !b.coop), 'nothing already full, and nothing for a band of one');
    if (stage < LENGTH) { assert.equal(o.length, 3); if (rare) assert(o.every((b) => b.rare)); }
    for (const b of o) met.offered.add(b.id);
    if (o.length) held[o[stage % o.length].id] = (held[o[stage % o.length].id] || 0) + 1;
  }
}
assert.equal(met.roads.size, 4, 'every road turns up'); assert.equal(met.hosts.size, HOSTS.length, 'every host turns up');
assert.equal(met.offered.size, BLESSINGS.filter((b) => !b.coop).length, 'every blessing is offered to somebody');
for (let s = 1; s < LENGTH; s++) assert(strikers(s) >= strikers(s - 1) && alive(s) >= alive(s - 1), 'it never gets easier by itself');
const distinct = new Set(seeds.map((s) => JSON.stringify(Array.from({ length: LENGTH }, (_, i) => roadsFor(s, i)))));
assert(distinct.size > 395, 'two seeds are two different nights');
console.log(`run: ${seeds.length} seeds × ${LENGTH} stages · ${met.hosts.size} hosts · ${met.offered.size} blessings offered · ${distinct.size} distinct nights`);
