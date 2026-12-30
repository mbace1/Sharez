// THE FIRST FLOAT (lesson.js), in bare node: node test/lesson.mjs
// Somebody who does what the card says gets to the end of it inside a minute and a half; somebody who does nothing stays where they are and nothing happens to them.
import { load, Sim, initPhysics, suite, noInput } from './_game.mjs';
const { Lesson, pond, ROWS } = await load('lesson'); await initPhysics(); const { ok, part, end } = suite('THE FIRST FLOAT'), DT = 1 / 60;
function float(seed, hands, limit = 120) {
  const R = pond(), s = new Sim({ seed, players: [{ bot: false }, { bot: true }], countdown: .5, river: R, rowdy: true }), L = new Lesson(s), at = {}, inp = [noInput()]; let fell = 0, wide = 0;
  for (let k = 0; k < limit / DT && !L.over; k++) { const t = s.tubers[0], i = inp[0] = noInput(); hands(L.at.id, i, s, L, k); s.step(inp); for (const e of s.events) if (e.t === 'dunk' && e.id === 0) fell++; L.see(i, s.events); s.events.length = 0; at[L.at.id] ??= s.time; const p = t.rider.translation(); wide = Math.max(wide, -p.z); if (!Number.isFinite(p.x)) throw Error('lost'); }
  const out = { over: L.over, at, id: L.at.id, time: s.time, fell, s: wide, brought: Math.hypot(s.tubers[0].rider.translation().x - s.tubers[1].rider.translation().x, s.tubers[0].rider.translation().z - s.tubers[1].rider.translation().z) }; s.free(); return out;
}
// what the card says, and no more than that
const pupil = slow => (id, i, s, L, k) => { const t = s.tubers[0], m = s.tubers[1], p = t.rider.translation(), q = m.rider.translation(), d = Math.hypot(q.x - p.x, q.z - p.z) || 1, to = [(q.x - p.x) / d, (q.z - p.z) / d]; if (k % 60 < slow) return;
  if (id === 'paddle') i.mx = Math.sin(k / 30) > 0 ? 1 : -1; else if (id === 'hop') i.hop = k % 40 === 39; else if (id === 'grab') { i.mx = to[0]; i.mz = to[1]; i.ax = to[0]; i.az = to[1]; i.fire = i.grab = d < 3; }
  else if (id === 'shove') { i.mx = -to[0]; i.mz = -to[1]; i.fire = i.grab = !m.risky; } else if (id === 'throw') { i.ax = to[0]; i.az = to[1]; i.fire = k % 50 > 25; } else if (id === 'swim') { const near = s.tubes.filter(b => !b.rider).map(b => b.body.translation()).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; if (near) { i.mx = Math.sign(near.x - p.x); i.mz = Math.sign(near.z - p.z); } i.fire = i.grab = true; } };
await part('doing what it says', () => { for (const seed of [7, 8, 9]) for (const slow of [0, 25]) { const r = float(seed, pupil(slow)); ok(r.over && r.time < 90, `seed ${seed}${slow ? ', slowly' : ''}: through it in ${r.time.toFixed(0)} s (${r.id}; ${ROWS.map(x => x.id + ' ' + (r.at[x.id]?.toFixed(0) ?? '-')).join(', ')}), ${r.fell} swims, ${r.s.toFixed(0)} m`); ok(ROWS.every(x => r.at[x.id] !== undefined || x.id === 'shove'), 'and every row was up'); } });
await part('doing nothing', () => { const r = float(7, () => {}, 60); ok(r.id === 'paddle' && !r.fell, `a minute later it still says paddle, and nobody fell (${r.id}, ${r.fell})`); ok(r.s < 200, `and they have not drifted off (${r.s.toFixed(0)} m)`); });
await part('lost', () => { let n = 0; const r = float(7, (id, i, s, L, k) => { if (id === 'grab') { n++; i.mx = 1; } else pupil(0)(id, i, s, L, k); }, 40); ok(n > 600 && r.brought < 9, `paddling off the wrong way brings the friend along (${r.brought.toFixed(1)} m)`); });
await part('the pond', () => { const R = pond(); ok(!R.RAPIDS.length && !R.TRAINS.length && R.DROPS[0][0] > 250, 'flat water, and the first drop is a long way off'); ok(pond() === R, 'and one of it'); });
end();
