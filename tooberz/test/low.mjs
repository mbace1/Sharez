// LOW BRIDGES (low.js), in bare node: node test/low.mjs
// Sitting down goes under. Off a hop it has you, and it says so first. The computers manage it most of the time, and no other river has one.
import { load, Sim, initPhysics, suite } from './_game.mjs';
const { TOUR, COURSES } = await load('tour'), { LOW } = await load('low');
await initPhysics(); const { ok, part, end } = suite('LOW BRIDGES'), L = TOUR.find(l => l.id === 'venice'), R = L.river, B = L.low;
const make = (o = {}) => new Sim({ seed: 3, players: [{ bot: false }, { bot: false }], countdown: 0, river: R, rowdy: true, ...o });
/** somebody at a bridge, their middle `up` over the water: what it said, and what it did */
function under(b, up) {
  const s = make(), t = s.tubers[0], from = b.s - .9; s.step(); s.teleport(t, R.cx(from), -from, { x: 0, y: 0, z: -8 }); const p = t.rider.translation(), lift = R.surfY(from) + up - p.y;
  for (const q of [t.tube.body, t.rider]) { const o = q.translation(); q.setTranslation({ x: o.x, y: o.y + lift, z: o.z }, true); q.setLinvel({ x: 0, y: 1, z: -8 }, true); }
  const said = []; let v = 0; for (let k = 0; k < 30; k++) { s.step(); for (const e of s.events) if (e.t === 'low' && e.id === 0) { said.push(e.what); if (e.what !== 'soon') v = -t.rider.linvel().z; } s.events.length = 0; } s.free(); return { said, v };
}
await part('sit down or be sat down', () => { for (const b of B) { const low = under(b, .9), high = under(b, 2.3);
  ok(low.said.includes('under') && !low.said.includes('bonk'), `${b.s} m: seated goes under (${low.said})`); ok(high.said.includes('bonk') && !high.said.includes('under'), `${b.s} m: off a hop it has you (${high.said})`); ok(high.said[0] === 'soon', 'and it was said first'); ok(high.v < low.v - 3, `it costs speed: ${high.v.toFixed(1)} against ${low.v.toFixed(1)} m/s`); } });
await part('the computers', () => { let under = 0, bonk = 0, home = 0, n = 0; for (const seed of [2, 5, 9]) { const s = make({ seed, players: Array.from({ length: 6 }, () => ({ bot: true })) }); for (let k = 0; k < 60 * 110 && s.phase !== 'done'; k++) { s.step(); for (const e of s.events) if (e.t === 'low') { if (e.what === 'under') under++; else if (e.what === 'bonk') bonk++; } s.events.length = 0; } home += s.tubers.filter(t => t.finishT > 0).length; n += 6; s.free(); }
  ok(under > 30, `they go under (${under} times in three races)`); ok(bonk >= 1 && bonk < under * .4, `and are caught now and then (${bonk})`); ok(home === n, `and everybody gets home (${home} of ${n})`); });
await part('only here', () => { ok(TOUR.filter(l => l.low).length === 1, 'one river has them'); for (const c of COURSES.filter(c => !c.river.level?.low)) { const s = make({ river: c.river }); ok(!s.low, c.id + ' has none'); s.free(); } ok(B.every(b => (b.h ?? LOW.h) > 1.4 && !R.DROPS.some(([d]) => d > b.s - 9 && d < b.s + 2)), 'and none of them is just under a drop'); });
end();
