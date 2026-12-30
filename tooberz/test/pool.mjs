// PARTY POOLS: is each one quicker than the river it replaced, is there a real choice in it, and does the giant take you or let you by?
//   node test/pool.mjs [level id ...] [--seeds 6] [--pace white]      about 20 s a river
import { Sim, initPhysics, noInput, River, load, suite, bots, WHITEWATER } from './_game.mjs';
const { TOUR } = await load('tour'), { GIANT } = await load('pool'), { placed } = await load('parts');
await initPhysics();
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; }, seeds = +arg('seeds', 6), pace = arg('pace', 'white');
const ids = process.argv.slice(2).filter((a, i, all) => !a.startsWith('--') && !/^--/.test(all[i - 1] || '')); process.argv.length = 2; const { ok, part, end } = suite('pool');
// metres a second over the same water before there was a pool in it, eight whole races each
const WAS = { 'kalja-kellunta': 5.7, 'dinosaur-valley': 5.3, 'the-nile': 5.5, 'west-coast': 6.5, 'flooded-town': 6.1, venice: 7.0, 'the-big-falls': 4.7 };
const mean = a => a.reduce((x, y) => x + y, 0) / (a.length || 1), at = t => -t.rider.translation().z;

ok(TOUR.every(l => !!l.pool === (l.id !== 'vang-vieng')) && !WHITEWATER.pool && !WHITEWATER.level, 'a pool on every tour river but Vang Vieng, which has its bars');
for (const L of TOUR.filter(l => l.pool && (!ids.length || ids.includes(l.id)))) await part(L.id, () => {
  const P = L.pool, R = pace === 'white' ? L.river : River.atPace(L.river, pace), from = P.s - 6, to = P.to + 12, G = P.giant;
  // ── the way is clear ──
  { const s = new Sim({ seed: 2, players: bots(2), river: R, countdown: 0, rowdy: true }), near = (a, b, r) => Math.hypot(a.s - b.s, a.u - b.u) < r, ways = [...P.pads, ...[-6, -3, 0].map(d => ({ s: G.s + d, u: 0 })), { s: G.s + GIANT.L + 3, u: 0 }];
    const things = [...s.rocks.map(k => ({ s: k.s, u: k.u, r: k.r })), ...s.crates.map(k => ({ ...k, r: .5 })), ...s.pieces.rafts.map(k => ({ s: k.s, u: k.u, r: k.hz })), ...placed(R).marks.filter(m => m.parts.some(p => p.hard)).map(m => ({ s: m.s, u: m.x - R.cx(m.s), r: 1 }))];
    const bad = things.filter(o => ways.some(w => near(w, o, 2 + o.r))); ok(!bad.length, 'nothing stands in the way of a board or the giant ' + JSON.stringify(bad)); ok(s.mines.concat(s.floats).every(o => o.s < P.s - 3 || o.s > P.to + 1), 'and nothing loose is left in the pool'); s.free(); }
  // ── six CPUs through it ──
  const T = { pads: [], roll: [], slow: [] }, all = []; let stall = 0, stuck = 0, up = 0, bounce = 0, prize = {}, badPrize = 0, vmax = 0, odd = false, dunks = 0; const toys = { pads: 0, roll: 0, slow: 0 };
  for (let seed = 1; seed <= seeds; seed++) {
    const s = new Sim({ seed, players: bots(6), river: R, countdown: 0, rowdy: true }), t0 = [], t1 = []; s.tubers.forEach((t, i) => { const k = P.s - 26 - 4 * ((i * 5 + seed) % 6); s.teleport(t, R.cx(k) + (i % 3 - 1) * 2.4, -k, { x: 0, y: 0, z: -5 }); });
    for (let k = 0; k < 60 * 60 && t1.filter(Boolean).length < 6; k++) { s.step(); for (const e of s.events) { if (e.t === 'rescue' && e.why === 'stall' && -e.z > from && -e.z < to) stuck++; if (e.t === 'dunk' && -e.z > from && -e.z < to) dunks++; if (e.t === 'pickup' && e.from !== 'river' && -e.z > P.s && -e.z < P.to) toys[s.pieces.pool.line(s.tubers[e.id])]++; if (e.t !== 'party') continue; if (e.what === 'up') up++; if (e.what === 'bounce') bounce++; if (e.what === 'prize') { const q = seed + '/' + e.who; prize[q] = (prize[q] || 0) + 1; if (!s.tubers[e.who].item) badPrize++; } } s.events.length = 0;
      for (const t of s.tubers) { const d = at(t), v = (t.tube?.body || t.rider).linvel(); vmax = Math.max(vmax, Math.hypot(v.x, v.y, v.z)); if (!Number.isFinite(d)) odd = true; if (d > from && t0[t.id] === undefined) t0[t.id] = s.clock; if (d > to && t1[t.id] === undefined) { t1[t.id] = s.clock; const w = s.clock - t0[t.id]; all.push(w); T[s.pieces.pool.line(t)].push(w); } if (d > from && d < to) stall = Math.max(stall, t.stallT || 0); } }
    ok(t1.filter(Boolean).length === 6, `seed ${seed}: everybody gets through`); s.free();
  }
  const m = (to - from) / mean(all), lines = Object.entries(T).map(([k, a]) => [k, mean(a)]), slow = Math.max(...lines.map(l => l[1])), quick = Math.min(...lines.map(l => l[1]));
  console.log(`    ${m.toFixed(1)} m/s (it was ${WAS[L.id]}); ${lines.map(([k, a]) => k + ' ' + a.toFixed(1) + ' s').join(', ')}; ${(up / seeds).toFixed(1)} rides and ${(bounce / seeds).toFixed(1)} bounces a race, ${(dunks / seeds).toFixed(1)} dunks, ${Object.keys(prize).length} prizes, toys found ${Object.values(toys).join('/')}; longest stop ${stall.toFixed(1)} s, top ${vmax.toFixed(1)}`);
  if (pace === 'white') ok(m > WAS[L.id], `quicker than the river was: ${m.toFixed(1)} against ${WAS[L.id]} m/s`); ok(slow - quick < 3, `three lines, ${(slow - quick).toFixed(1)} s between the best and the worst`);
  ok(stall < 5 && !stuck, `nobody gets stuck (${stall.toFixed(1)} s)`); ok(vmax < 25 && !odd, `nobody over 25 m/s (${vmax.toFixed(1)})`); ok(up >= seeds && bounce >= seeds, 'the giant and the boards get used'); ok(Object.values(prize).every(n => n === 1) && !badPrize, 'the crowd pays once a race each');
  // ── one rider, no hands on the stick ──
  const ride = (off, v, seated = true) => { const s = new Sim({ seed: 4, players: [{}, {}], river: R, countdown: 0, rowdy: true }), [t, o] = s.tubers, k = G.s - 9; s.pieces.rafts.length = 0; s.teleport(o, R.cx(8), -8); s.teleport(t, R.cx(k) + off, -k, { x: 0, y: 0, z: -v }); t.safeT = 0; if (!seated) s._unseat(t, { x: 0, y: 0, z: -v }, null, 'bump');
    let got = false, wet = seated ? 0 : 1, high = 0, first = !seated; for (let i = 0; i < 60 * 14 && at(t) < G.s + GIANT.L + 4; i++) { s.step([noInput(), noInput()]); for (const e of s.events) { if (e.t === 'party' && e.what === 'up' && e.who === 0) got = true; if (e.t === 'dunk' && e.id === 0 && !first) wet = 1; } s.events.length = 0; high = Math.max(high, t.rider.translation().y - R.surfY(at(t))); } const far = at(t); s.free(); return { got, wet, high, far }; };
  for (const v of [3, 8]) { const a = [0, 1.4].map(d => ride(d, v)), b = [3, 4].map(d => ride(d, v)); ok(a.every(r => r.got && !r.wet && r.high > 2), `coming in at ${v} m/s it takes you up (${a.map(r => r.high.toFixed(1))} m), and you stay in the tube`); ok(b.every(r => !r.wet && r.far > G.s + GIANT.L), 'beside it you go round, or up it after all, and stay dry'); }
  ok([-1.2, -.4, .4, 1.2].filter(d => ride(d, 4, false).got).length >= 3, 'a swimmer gets a lift too, from wherever they drift in');
  const twice = () => { const s = new Sim({ seed: 9, players: bots(4), river: R, countdown: 0, rowdy: true }); s.tubers.forEach((t, i) => s.teleport(t, R.cx(P.s - 10 - 4 * i), -(P.s - 10 - 4 * i), { x: 0, y: 0, z: -5 })); for (let k = 0; k < 900; k++) { s.step(); s.events.length = 0; } const h = s.tubers.map(t => t.rider.translation().x + ',' + t.rider.translation().z).join(); s.free(); return h; }; ok(twice() === twice(), 'the same seed is the same party');
});
// ── the lens on the way over a giant's back: it can see you from there, and it is not in the way anywhere else (v53) ──
if (!ids.length || ids.includes('all')) await part('lens', async () => {
  const { giantAt, overBack, lift, GIANT } = await load('pool'), g = giantAt(TOUR.find(l => l.pool).river), at = f => ({ x: g.x + g.fx * f, y: g.y + lift(Math.max(0, Math.min(GIANT.L, f))) + .6, z: g.z + g.fz * f }); let hid = 0;
  for (let f = 0; f <= 18; f += .5) { const p = at(f), c = at(f - 6.4), y = Math.max(overBack(g, c.x, c.z, p), g.y + 1); for (let k = 0; k < .85; k += .05) { const q = f - 6.4 * (1 - k); if (q > 0 && q < GIANT.L && y + (p.y + .3 - y) * k < g.y + lift(q)) hid++; } }
  ok(!hid, `nobody goes behind its back (${hid})`); ok(overBack(g, at(-20).x, at(-20).z, at(-14)) === -Infinity && overBack(g, at(30).x, at(30).z, at(36)) === -Infinity, 'and away from it the lens is where it was');
});
// ── all of them together: a party is where the river is wildest, and the crowd says so ──
if (!ids.length || ids.includes('all')) await part('party', () => {
  let grabs = 0, n = 0; for (const L of TOUR.filter(l => l.pool)) for (const seed of [1, 2]) { const R = L.river, P = L.pool, s = new Sim({ seed, players: bots(8), river: R, countdown: 0, rowdy: true }); s.tubers.forEach((t, i) => { const k = P.s - 26 - 4 * ((i * 5 + seed) % 8); s.teleport(t, R.cx(k) + (i % 3 - 1) * 2.4, -k, { x: 0, y: 0, z: -5 }); });
    for (let k = 0; k < 60 * 30 && s.tubers.some(t => at(t) < P.to); k++) { s.step(); for (const e of s.events) if (e.t === 'grab' && -e.z > P.s - 6 && -e.z < P.to) grabs++; s.events.length = 0; } n++; s.free(); }
  ok(grabs / n >= 2.5, `eight at a party: ${(grabs / n).toFixed(1)} grabs each time`);
  const L = TOUR.find(l => l.id === 'the-nile'), R = L.river, P = L.pool, s = new Sim({ seed: 2, players: [{}, {}], river: R, countdown: 0, rowdy: true }), [a, b] = s.tubers, k = P.s + 6; s.teleport(a, R.cx(k) - 1, -k); s.teleport(b, R.cx(k) + 1, -k); const said = () => { const l = s.events.filter(e => e.t === 'party').map(e => e.what).join(); s.events.length = 0; return l; }, C = s.pieces.pool; s.events.length = 0;
  a.item = 'horn'; C.cheer(b, a); const full = said(), kept = a.item; a.item = null; C.cheer(b, a); const first = said(), got = !!a.item; a.item = null; C.cheer(b, a); const again = said(), none = !a.item; C.cheer(b, null); C.cheer(b, b); const nobody = said(); s.free();
  // who climbs back into the tube on the giant is off its books: falling in again far down the river is not being spat out
  { const s = new Sim({ seed: 2, players: [{}, {}], river: R, countdown: 0, rowdy: true }), [t, o] = s.tubers, G = P.giant; s.pieces.rafts.length = 0; s.teleport(o, R.cx(8), -8); s.teleport(t, R.cx(G.s - 9) + .4, 9 - G.s, { x: 0, y: 0, z: -4 }); t.safeT = 0; const tube = t.tube.body; s._unseat(t, { x: 0, y: 0, z: -4 }, null, 'bump'); tube.setTranslation({ x: R.cx(20), y: R.surfY(20) + .4, z: -20 }, true); let i = 0; const go = () => { s.step([noInput(), noInput()]); }, on = s.pieces.pool.giant.on; while (!on.has(t) && i++ < 600) go(); const rode = on.has(t);
    s.teleport(t, R.cx(G.s + 60), -G.s - 60, { x: 0, y: 0, z: -6 }); for (let k = 0; k < 30; k++) go(); s.events.length = 0; t.safeT = 0; s._unseat(t, { x: 0, y: 0, z: 0 }, null, 'bump'); go(); go(); ok(rode && !s.events.some(e => e.t === 'party'), 'and the giant forgets whoever got off'); s.free(); }
  ok(full === 'roar' && kept === 'horn' && first === 'prize' && got && again === 'roar' && none && !nobody, `one present a race, and a roar for every other good one (${[full, first, again, nobody].join(' ')})`);
});
end();
