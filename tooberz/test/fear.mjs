// Faces and voices (js/fear.js) in bare node: what each rider does with their face, that
// fright stays rare, and that nobody's race pays for it.
//   node test/fear.mjs [moods races]
import { readFileSync } from 'node:fs';
import { Sim, initPhysics, WHITEWATER, CLASSIC, DAM_BREAK, load, suite } from './_game.mjs';
const { Fear, MOODS, TEMPER, tier } = await load('fear'), { CREW } = await load('palette');

const { ok, part, end } = suite('fear');

await part('moods', () => {
ok(!/three|document|window|Math\.random|sim\.rnd|Date\.now|performance/.test(readFileSync(new URL('../js/fear.js', import.meta.url), 'utf8').replace(/\/\/.*/g, '')), 'fear.js is pure: no three, DOM, clock or random');

// a made-up river and one rider we can put anywhere
const body = (x = 0, y = 1, z = 0) => ({ p: { x, y, z }, v: { x: 0, y: 0, z: -8 }, translation() { return this.p; }, linvel() { return this.v; } });
const flat = { DROPS: [[100, 5]], HOLES: [], LEDGES: [], TRAINS: [], WHIRLPOOLS: [], cx: () => 0, surfY: () => 0 };
const mk = (o = {}) => { const tu = { id: 0, rank: 2, s: 0, seated: true, tube: { airT: 0, wet: 8 }, tip: 0, dizzyT: 0, bubbleT: 0, finished: false, bot: null, item: null, aim: { x: 0, z: -1 }, rider: body(), ...o };
  const sim = { seed: 20 + (o.color || 0), river: flat, tubers: [tu], phase: 'run', time: 20, water: { height: () => .5 } }; return { tu, sim, f: new Fear(sim) }; };
const go = (f, s) => { for (let i = 0; i < s * 60; i++) f.step(1 / 60); };
const deny = MOODS.filter(m => m === 'terror' || m === 'uhoh'), brave = f => { f.riders[0].own = { ...f.riders[0].own, nerve: -9 }; }, chicken = f => { f.riders[0].own = { ...f.riders[0].own, nerve: 9 }; };
const log = (f, s, each) => { const out = []; for (let i = 0; i < s * 60; i++) { each?.(i); f.step(1 / 60); const m = f.riders[0].mood; if (m !== out[out.length - 1]?.[0]) out.push([m, i / 60]); } return out; };
ok(['calm','uhoh','terror','gargle','gasp','dazed','relief','smug'].every(m => MOODS.includes(m)) && MOODS.length >= 24, 'the old names are all still there, among ' + MOODS.length);
ok([1, 2, 3].every(T => MOODS.filter(m => tier(m) === T).length >= 6), 'three strengths, six or more of each');
ok(TEMPER.length === CREW.length && TEMPER.every((q, i) => ['bad', 'like', 'after', 'back'].every(k => q[k].every(m => MOODS.includes(m))) && TEMPER.every((o, j) => i === j || o.bad[0] !== q.bad[0])), 'eight temperaments, eight different first reactions');
{ const { f } = mk(), m = log(f, 60); ok(!m.some(x => deny.includes(x[0])) && new Set(m.map(x => x[0])).size >= 6, 'a minute of flat water frightens nobody and still has six faces in it: ' + [...new Set(m.map(x => x[0]))]);
  ok(f.riders[0].fear < .05, 'and fear itself is nothing'); }
for (const c of [0, 1, 2, 3, 4, 5, 6, 7]) { const { tu, f } = mk({ color: c }), r = f.riders[0]; go(f, 1); r.hold = 9; r.mood = 'calm'; r.age = 1; tu.rider.p.z = -86; const m = log(f, 1.6, () => { r.spent = [0, 4, 0, 0]; }); void tu;
  ok(m.some(x => TEMPER[c].bad.includes(x[0]) || TEMPER[c].back.includes(x[0]) || x[0] === 'uhoh') || m.length === 1, `rider ${c} sees a 5 m drop coming: ${m.map(x => x[0] + '@' + x[1].toFixed(1)).join(' ')}`); }
const fall = (prep, h = 5) => { const { tu, sim, f } = mk({ color: 0 }), r = f.riders[0]; if (h !== 5) sim.river = { ...flat, DROPS: [[100, h], [900, 6]] }; const g = h !== 5 ? new Fear(sim) : f; prep(g); go(g, 1); g.cues.length = 0; tu.rider.p.z = -101; tu.rider.v.y = -6; tu.tube.airT = .3; go(g, .8); const q = g.riders[0], out = { mood: q.mood, n: g.cues.filter(c => c.k === 'scream').length, hush: g.cues.some(c => c.k === 'hush') }; tu.rider.v.y = 0; tu.tube.airT = 0; tu.rider.p.z = -110; g.cues.length = 0; go(g, .6); out.after = g.riders[0].mood; out.stop = g.cues.some(c => c.k === 'hush'); void r; return out; };
{ const o = fall(chicken); ok(o.mood === 'terror' && o.n === 1, 'somebody without the nerve screams once down a 5 m drop'); ok(o.stop && o.after !== 'terror', 'and stops at the bottom (' + o.after + ')'); }
{ const o = fall(brave); ok(o.mood !== 'terror' && !o.n, 'somebody with it does not (' + o.mood + ')'); }
{ const o = fall(chicken, 2.5); ok(o.mood !== 'terror' && !o.n, 'a 2.5 m drop is not worth a scream (' + o.mood + ')'); }
{ const { tu, f } = mk(); chicken(f); let n = 0; for (let k = 0; k < 8; k++) { tu.rider.p.z = -101; tu.rider.v.y = -6; tu.tube.airT = .3; go(f, 1); tu.rider.v.y = 0; tu.tube.airT = 0; tu.rider.p.z = -110; go(f, 1); n += f.cues.filter(c => c.k === 'scream').length; f.cues.length = 0; } ok(n === 2, 'two screams a run is all anybody gets (' + n + ')'); }
{ const { tu, f } = mk(); const m = log(f, 20, i => { tu.tip = i % 8 < 4 ? .7 : .2; }); const gaps = m.slice(2).map((x, i) => x[1] - m[i + 1][1]); ok(Math.min(...gaps) >= .35 && m.length < 24, `twenty seconds of chatter: ${m.length} faces, shortest ${Math.min(...gaps).toFixed(2)} s`); }
{ const { tu, f } = mk(); go(f, .5); f.cues.length = 0; tu.seated = false; tu.tube = null; tu.rider.p.y = 0; f.event({ t: 'dunk', id: 0, by: -1 }); go(f, .7); const r = f.riders[0]; ok(r.mood === 'gargle', 'under water is a gargle'); go(f, 2.5); ok(r.mood === 'puffer', 'and staying there is cheeks'); tu.rider.p.y = .7; go(f, .5); ok(f.cues[0].k === 'yelp' && r.mood === 'gasp', 'up again is a gasp (' + r.mood + ')'); go(f, 2.5); ok(f.cues.filter(c => c.k === 'gasp').length === 1 && r.mood !== 'gasp', 'once (' + r.mood + ')'); }
{ const { tu, f } = mk(), r = f.riders[0]; tu.dizzyT = 2; go(f, .6); ok(r.mood === 'dazed', 'a noodle to the head is dazed'); }
{ const { tu, f } = mk({ color: 5 }), r = f.riders[0]; tu.rider.p.z = -93; go(f, .6); ok(r.look.k === 'lens' && r.mood !== 'calm', 'the player looks into the lens before the lip, with a face on (' + r.mood + ')'); }

{ // the looks back, as the camera gets them
  let all = [], twice = 0, puffy = 0; const P = m => m === 'holdin' || m === 'puffer';
  for (const color of [0, 1, 2, 3, 4, 5, 6, 7]) for (let k = 0; k < 4; k++) { const { f, sim } = mk({ color }); void sim; for (let j = 0; j < k * 97; j++) f.rnd(); const r = f.riders[0], seen = []; let on = false;
    for (let i = 0; i < 90 * 60; i++) { f.step(1 / 60); const now = r.glT > 0; if (now && !on) seen.push(r.mood); on = now; } seen.forEach((m, i) => { if (i && m === seen[i - 1]) twice++; if (P(m)) puffy++; }); all.push(...seen); }
  ok(all.length > 60 && !twice, `the player never looks back twice with the same face (${all.length} looks, ${new Set(all).size} faces)`);
  ok(puffy / all.length < .2, `blown cheeks are ${(100 * puffy / all.length).toFixed(0)}% of looks back`); }
});

await part('races', async () => {
// real races: reading must not change the sim, and every mood must turn up
await initPhysics();
const hash = (R, withFear) => { const s = new Sim({ seed: 3, players: Array.from({ length: 6 }, (_, i) => ({ bot: true, name: 'b' + i })), countdown: 0, river: R, rowdy: true }), f = withFear && new Fear(s);
  const st = { mood: {}, flips: 0, cues: {}, lens: 0, secs: 0, short: 0, longest: 0 }; let h = 0, sc = {}; const last = s.tubers.map(() => 'calm'), at = s.tubers.map(() => 0);
  for (let k = 0; k < 60 * 100 && s.phase !== 'done'; k++) { s.step(); if (f) { for (const e of s.events) f.event(e); f.step(1 / 60);
      for (const c of f.cues) { st.cues[c.k] = (st.cues[c.k] || 0) + 1; if (c.k === 'scream') sc[c.id] = k; if (c.k === 'hush' && sc[c.id]) { st.longest = Math.max(st.longest, (k - sc[c.id]) / 60); sc[c.id] = 0; } } f.cues.length = 0;
      f.riders.forEach((r, i) => { st.mood[r.mood] = (st.mood[r.mood] || 0) + 1 / 60; if (r.mood !== last[i]) { if (k - at[i] < 20) st.short++; at[i] = k; last[i] = r.mood; st.flips++; } }); }
    s.events.length = 0; for (const t of s.tubers) { const p = t.rider.translation(); h = Math.imul(h ^ Math.round(p.x * 1e5) ^ Math.round(p.z * 1e5), 16777619); } st.secs = k / 60; }
  s.free(); return [h, st]; };
for (const [nm, R] of [['canyon', WHITEWATER], ['classic', CLASSIC], ['dam', DAM_BREAK]]) {
  const [a] = hash(R, false), [b, st] = hash(R, true);
  ok(a === b, nm + ': the race is the same with fear watching');
  const tot = Object.values(st.mood).reduce((x, y) => x + y, 0);
  console.log('     ' + nm, st.secs.toFixed(0) + ' s;', MOODS.filter(m => st.mood[m]).map(m => `${m} ${(100 * (st.mood[m] || 0) / tot).toFixed(1)}%`).join(' '), `| changes per rider-second ${(st.flips / tot).toFixed(2)}, faces under 0.33 s ${st.short}/${st.flips}, longest scream ${st.longest.toFixed(1)} s`, JSON.stringify(st.cues));
  ok(st.short === 0, nm + ': no face is too short to see');
  ok((st.mood.terror || 0) / tot < .06 && (st.mood.uhoh || 0) / tot < .12, nm + ': fright is rare');
  if (nm === 'canyon') ok(MOODS.filter(m => !st.mood[m]).length <= 3, 'canyon: nearly everything turns up in one race; missing: ' + MOODS.filter(m => !st.mood[m]));
}
});
end();
