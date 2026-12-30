// FLOAT NIGHT (js/night.js): five sprints, a twist in each.   node test/night.mjs [draw legs twists points]
import { Sim, initPhysics, load, suite, bots } from './_game.mjs';
const { ok, part, end } = suite('night'), { TOUR } = await load('tour'), { tonight, leg, worth, TWISTS, NIGHT, FROM } = await load('night'); await initPhysics();
const rivers = TOUR.map(l => l.river), hand = { mx: 0, mz: -1, ax: 0, az: 0, fire: false, hop: false, grab: false };
await part('draw', () => {
  const seen = new Set(); let bad = 0, same = JSON.stringify(tonight(rivers, 5).map(h => h.twist)) === JSON.stringify(tonight(rivers, 5).map(h => h.twist));
  for (let s = 1; s <= 200; s++) { const n = tonight(rivers, s); if (n.length !== NIGHT.rounds || new Set(n.map(h => h.river.id)).size !== 5 || new Set(n.map(h => h.twist)).size !== 5 || n.at(-1).twist !== 'final') bad++; n.forEach(h => seen.add(h.twist).add(h.river.id)); }
  ok(!bad && same, 'five different rivers, five different twists, the double one last, and the same night for the same number'); ok(seen.size === rivers.length + Object.keys(TWISTS).length, 'and all of them come up'); ok(TOUR.every(l => FROM[l.id]), 'every river has a last stretch');
});
await part('legs', () => {
  for (const l of TOUR) { const R = leg(l.river), s = new Sim({ seed: 3, players: bots(6), countdown: 0, river: R, rowdy: true, night: 'final' }); let wet = 0, k = 0;
    ok(s.tubers.every(t => !s.rocks.some(r => Math.hypot(r.x - t.rider.translation().x, r.z - t.rider.translation().z) < r.r + 1.2)), `${l.name}: nobody starts on a rock`);
    for (; k < 60 * 110 && s.phase !== 'done'; k++) { s.events.length = 0; s.step(); if (s.time < 2.5) wet += s.events.filter(e => e.t === 'dunk').length; }
    ok(s.phase === 'done' && s.firstFinishT > 18 && s.firstFinishT < 62 && wet <= 1, `${l.name}: ${R.LENGTH - R.START_S} m, first home in ${s.firstFinishT.toFixed(0)} s, ${wet} in before it has begun`); s.free(); }
});
await part('twists', () => {
  for (const id of Object.keys(TWISTS)) { const s = new Sim({ seed: 4, players: [{}, ...bots(4)], countdown: 0, river: leg(rivers[2]), rowdy: true, night: id }), w = TWISTS[id], got = new Set(); let up = 0, had = 0, n = 0;
    for (let k = 0; k < 60 * 26; k++) { s.events.length = 0; s.step([hand]); for (const e of s.events) { if (e.t === 'pickup') got.add(e.kind); if (e.t === 'bore' && e.what === 'up') up++; } if (s.time > 4) for (const t of s.tubers) if (t.seated && !t.finished) { n++; had += !!t.item; } }
    if (w.kind) ok(got.size === 1 && got.has(w.kind) && had / n > .6, `${w.name}: ${[...got]} and nothing else, in hand ${(had / n * 100).toFixed(0)}% of the time`); ok(w.waves ? up >= 2 : up <= 1, `${w.name}: ${up} big waves`); s.free(); }
});
await part('points', () => { const t = { stats: { dunks: 3 } }; ok(worth('final', 8, t) === 16 && worth('dunks', 5, t) === 8 && worth('paddle', 5, t) === 5 && worth('dunks', 0, t) === 3, 'double, one for each dunk, and otherwise the place'); });
end();
