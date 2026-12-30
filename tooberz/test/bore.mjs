// THE BIG ONE (js/bore.js): it comes, it lifts, it carries, it is over; and only on the World Tour.   node test/bore.mjs
import { Sim, initPhysics, WHITEWATER, CLASSIC, load, suite, bots } from './_game.mjs';
const { ok, part, end } = suite('bore'), { TOUR } = await load('tour'); await initPhysics();
const hand = { mx: 0, mz: -1, ax: 0, az: 0, fire: false, hop: false, grab: false }, race = (o = {}) => new Sim({ seed: 4, players: [{}, ...bots(4)], countdown: 0, river: TOUR[5].river, rowdy: true, ...o });
await part('where', () => {
  for (const [river, what] of [[WHITEWATER, 'the canyon'], [CLASSIC, 'the old river']]) { const s = race({ river }); ok(!s.water.bore, `none on ${what}`); s.free(); }
  for (const l of TOUR) { const s = race({ river: l.river }); ok(s.water.bore, `one on ${l.name}`); s.free(); } const s = race({ last: true }); ok(!s.water.bore, 'and none in Last One Afloat'); s.free();
});
await part('rides', () => {
  const s = race(), b = s.water.bore, t = s.tubers[0]; let ups = 0, near = 0, was = false, ends = 0, high = 0, lifted = 0, most = 0, bad = 0;
  for (let k = 0; k < 60 * 110 && !t.finished; k++) { s.events.length = 0; s.step([hand]); for (const e of s.events) if (e.t === 'bore') e.what === 'up' ? ups++ : near++; if (was && !b.on) ends++; was = b.on; high = Math.max(high, b.h);
    if (b.on && Math.abs(b.s - t.s) < 1 && b.h > .5) lifted = Math.max(lifted, t.tube?.body.linvel().y || 0); for (const o of s.tubers) { const v = o.rider.linvel(), q = Math.hypot(v.x, v.y, v.z); most = Math.max(most, q); if (!Number.isFinite(q)) bad++; } }
  ok(ups >= 2 && ups <= 3 && near >= 1, `it comes ${ups} times, and is said when it is behind you (${near})`); ok(ends >= ups - 1, `and goes again (${ends})`); ok(high > 1 && high < 1.6, `it is ${high.toFixed(2)} m high`); ok(!bad && most < 40, `nobody is fired off by it (${most.toFixed(0)} m/s at the most)`); s.free();
});
await part('same', () => { const at = () => { const s = race(); for (let k = 0; k < 2200; k++) { s.events.length = 0; s.step([hand]); } const p = s.tubers.map(t => t.rider.translation()).map(p => [p.x, p.y, p.z].join()).join(); s.free(); return p; }; ok(at() === at(), 'the same race twice is the same wave'); });
end();
