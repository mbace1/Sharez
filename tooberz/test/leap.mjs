// THE LEAP (js/leap.js): over the edge of the Big Falls, steered, and down in a ring or not.   node test/leap.mjs [where flies steers]
import { Sim, initPhysics, WHITEWATER, load, suite, bots } from './_game.mjs';
const { ok, part, end } = suite('leap'), { TOUR } = await load('tour'), { atPace } = await load('river'), { LEAP } = await load('leap'); await initPhysics();
const FALLS = TOUR.at(-1).river, AT = TOUR.at(-1).leap, hand = o => ({ mx: 0, mz: -1, ax: 0, az: 0, fire: false, hop: false, grab: false, ...o });
const up = (river, seed, players, u = i => (i % 3 - 1) * 3) => { const s = new Sim({ seed, players, countdown: 0, river, rowdy: true }); s.tubers.forEach((t, i) => s.teleport(t, river.cx(AT.s - 30 + i * 2.4) + u(i), -(AT.s - 30 + i * 2.4), { x: 0, y: 0, z: -12 })); return s; };
await part('where', () => { ok(TOUR.filter(l => l.leap).length === 1 && AT, 'one river has it'); for (const R of [WHITEWATER, TOUR[3].river]) { const s = new Sim({ seed: 1, players: bots(2), river: R, rowdy: true }); ok(!s.leap, `none on ${R.name}`); s.free(); } });
await part('flies', () => {
  for (const pace of ['lazy', 'white', 'flood']) { let off = 0, down = 0, bull = 0, most = 0, bad = 0, air = []; const at = {};
    for (const seed of [1, 2, 3, 4]) { const s = up(atPace(FALLS, pace), seed, bots(6)); for (let k = 0; k < 60 * 22 && s.phase !== 'done'; k++) { s.events.length = 0; s.step(); for (const t of s.tubers) { const v = t.rider.linvel(), q = Math.hypot(v.x, v.y, v.z); most = Math.max(most, q); if (!Number.isFinite(q)) bad++; } for (const e of s.events) if (e.t === 'leap') { if (e.what === 'off') { off++; at[e.id] = s.time; } else { down++; air.push(s.time - at[e.id]); if (e.what === 'bull') bull++; if (Math.abs(-e.z - AT.to) > 20) bad++; } } } s.free(); }
    ok(off >= 14 && down >= off * .7, `${pace}: ${off} go over and ${down} come down in their tubes`); ok(Math.min(...air) > 2 && Math.max(...air) < 5, `after ${Math.min(...air).toFixed(1)} to ${Math.max(...air).toFixed(1)} s`); ok(!bad && most < 30, `all near the rings, nobody fired off (${most.toFixed(0)} m/s)`); ok(bull > 0 && bull < down * .8, `${bull} of them in a ring: not everybody`); }
});
await part('steers', () => {
  const to = mx => { const s = up(FALLS, 2, [{}], () => 0), t = s.tubers[0]; for (const m of s.mines) m.alive = false; let u = null; for (let k = 0; k < 900 && u === null; k++) { s.events.length = 0; s.step([hand({ mx: t.leap ? mx : 0 })]); for (const e of s.events) if (e.t === 'leap' && e.what !== 'off') u = e.x - FALLS.cx(-e.z); } s.free(); return u; };
  const l = to(-1), m = to(0), r = to(1); ok(l !== null && m !== null && r !== null && l < m - 5 && r > m + 5, `left, nothing, right: ${[l, m, r].map(v => v?.toFixed(1)).join(', ')}`); ok(Math.max(-l, r) < FALLS.halfW(AT.to) - 1, 'and never into the wall');
});
end();
