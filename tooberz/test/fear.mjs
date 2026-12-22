// Faces and voices (js/fear.js) in bare node: what frightens a rider, and that nobody pays for it.
//   node test/fear.mjs [moods races]
import { readFileSync } from 'node:fs';
import { Fear, MOODS, Sim, initPhysics, WHITEWATER, CLASSIC, DAM_BREAK, bots, suite } from './_game.mjs';

const { ok, part, end } = suite('fear');

await part('moods', () => {
  const src = readFileSync(new URL('../js/fear.js', import.meta.url), 'utf8').replace(/\/\/.*/g, '');
  ok(!/three|document|window|Math\.random|Date\.now|performance/.test(src), 'fear.js is pure: no three, DOM, clock or random');

  // a made-up river and one rider we can put anywhere
  const body = (x = 0, y = 1, z = 0) => ({ p: { x, y, z }, v: { x: 0, y: 0, z: -8 }, translation() { return this.p; }, linvel() { return this.v; } });
  const flat = { DROPS: [[100, 5]], HOLES: [], LEDGES: [], TRAINS: [], WHIRLPOOLS: [], cx: () => 0, surfY: () => 0 };
  const mk = (o = {}) => { const tu = { id: 0, rank: 2, s: 0, seated: true, tube: { airT: 0, wet: 8 }, tip: 0, dizzyT: 0, bubbleT: 0, finished: false, bot: null, item: null, aim: { x: 0, z: -1 }, rider: body(), ...o };
    const sim = { river: flat, tubers: [tu], phase: 'run', time: 20, water: { height: () => .5 } }; return { tu, sim, f: new Fear(sim) }; };
  const go = (f, s) => { for (let i = 0; i < s * 60; i++) f.step(1 / 60); };
  { const { tu, f } = mk(), r = f.riders[0]; go(f, 1);
    ok(r.mood === 'calm' && r.fear < .05, 'flat water is calm');
    tu.rider.p.z = -86; go(f, .4); ok(r.mood === 'uhoh' && f.cues.some(c => c.k === 'uhoh'), 'a 5 m drop 1.75 s away is an uh-oh, with a noise');
    tu.rider.p.z = -94; go(f, .2); ok(r.look.k === 'lens', 'and the player looks into the lens before the lip');
    f.cues.length = 0; tu.rider.p.z = -101; tu.rider.v.y = -6; tu.tube.airT = .3; go(f, .5);
    ok(r.mood === 'terror' && r.fear > .7 && f.cues.filter(c => c.k === 'scream').length === 1, 'the fall is terror and one scream');
    ok(!f.cues.some(c => c.k === 'hush'), 'which lasts as long as the fall');
    tu.rider.v.y = 0; tu.tube.airT = 0; tu.rider.p.z = -110; go(f, .3);
    ok(f.cues.some(c => c.k === 'hush') && r.mood === 'relief' && f.cues.some(c => c.k === 'laugh'), 'landing it stops the scream and is a relief');
    go(f, 4); ok(r.mood === 'calm', 'and then calm again'); }
  { const { tu, f } = mk(), r = f.riders[0]; let flips = 0, last = 'calm';
    for (let i = 0; i < 600; i++) { tu.tip = i % 8 < 4 ? .6 : .2; f.step(1 / 60); if (r.mood !== last) { flips++; last = r.mood; } }
    ok(flips === 1, `ten seconds of chatter across the tip line changes the face once (${flips})`); }
  { const { tu, f } = mk(), r = f.riders[0]; go(f, .5); tu.seated = false; tu.tube = null; tu.rider.p.y = 0; f.event({ t: 'dunk', id: 0, by: -1 }); go(f, .6);
    ok(r.mood === 'gargle', 'under water is a gargle'); tu.rider.p.y = .7; go(f, .6); ok(r.mood === 'gasp' && f.cues.map(c => c.k).join() === 'yelp,gargle,gasp', 'yelp, gargle, gasp: ' + f.cues.map(c => c.k)); }
  { const { f } = mk(), r = f.riders[0]; f.event({ t: 'highside', id: 0 }); go(f, .3); ok(r.mood === 'relief', 'a high-side save is a relief'); }
  { const { tu, f } = mk(), r = f.riders[0]; go(f, 7); tu.rank = 1; go(f, 1); ok(r.mood === 'smug', 'passing somebody is smug'); 
    tu.rank = 2; go(f, .1); tu.rank = 1; go(f, 3); ok(f.cues.filter(c => c.k === 'chuckle').length === 1, 'but trading places does not chuckle every time'); }
  { const { tu, f } = mk(), r = f.riders[0]; tu.dizzyT = 2; go(f, .3); ok(r.mood === 'dazed', 'a noodle to the head is dazed'); }
});

// Real races: reading the race must not change it, and every mood must turn up.
await initPhysics();
const race = (river, watch) => {
  const s = new Sim({ seed: 3, players: bots(6), countdown: 0, river, rowdy: true }), f = watch && new Fear(s);
  const n = s.tubers.length, last = Array(n).fill('calm'), since = Array(n).fill(0), from = Array(n).fill(0);
  const st = { mood: {}, flips: 0, brief: 0, scream: 0 }; let hash = 0;
  for (let k = 0; k < 60 * 75 && s.phase !== 'done'; k++) {
    s.step();
    if (f) {
      for (const e of s.events) f.event(e);
      f.step(1 / 60);
      for (const c of f.cues) { if (c.k === 'scream') from[c.id] = k; if (c.k === 'hush' && from[c.id]) { st.scream = Math.max(st.scream, (k - from[c.id]) / 60); from[c.id] = 0; } }
      f.cues.length = 0;
      f.riders.forEach((r, i) => { st.mood[r.mood] = (st.mood[r.mood] || 0) + 1; if (r.mood !== last[i]) { st.flips++; if (k - since[i] < 12) st.brief++; since[i] = k; last[i] = r.mood; } });
    }
    s.events.length = 0;
    for (const t of s.tubers) { const p = t.rider.translation(); hash = Math.imul(hash ^ Math.round(p.x * 1e5) ^ Math.round(p.z * 1e5), 16777619); }
  }
  s.free();
  return [hash, st];
};
await part('races', () => {
  for (const [name, river] of [['canyon', WHITEWATER], ['classic', CLASSIC], ['dam', DAM_BREAK]]) {
    const [alone] = race(river, false), [seen, st] = race(river, true), tot = Object.values(st.mood).reduce((a, b) => a + b, 0);
    console.log(`  ${name}: ${MOODS.map(m => `${m} ${(100 * (st.mood[m] || 0) / tot).toFixed(0)}%`).join(' ')}, ${st.brief}/${st.flips} faces under 0.2 s, longest scream ${st.scream.toFixed(1)} s`);
    ok(alone === seen, `${name}: the race is the same with fear watching`);
    ok(st.flips > 40 && st.brief / st.flips < .12, `${name}: few faces are too short to see`);
    ok(st.scream > 0 && st.scream < 4, `${name}: people scream, and stop`);
    if (river === WHITEWATER) ok(MOODS.every(m => st.mood[m]), 'the canyon gets every mood out of them');
  }
});
end();
