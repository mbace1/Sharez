// THE TOUR'S OWN TOYS: the rocket, the brolly, the bun and the whisk. Bare node, about a minute.
//   node test/tour-toys.mjs [where fizz brolly bun whisk anvil plug beach giant same]
import { Sim, initPhysics, noInput, WHITEWATER, CLASSIC, load, suite, bots } from './_game.mjs';
const { ANVIL, PLUG, BEACH } = await load('big-toys'), { FIZZ, BROLLY, BUN, WHISK } = await load('tour-toys'), { TOUR } = await load('tour');
await initPhysics();
const { ok, part, end } = suite('tour toys'), river = id => TOUR.find(l => l.id === id).river, KK = river('kalja-kellunta'), NILE = river('the-nile');

// two people on easy water side by side or one behind the other, a third far ahead, and nothing else about
function pair({ R = KK, dx = 1.8, dz = 0, at = 60, kind = '' } = {}) {
  const s = new Sim({ seed: 3, players: [{}, {}, {}], river: R, countdown: 0, rowdy: true }), [a, b, c] = s.tubers, x = R.cx(at); s.crates.length = s.mines.length = s.floats.length = s.rocks.length = 0; if (s.pieces) s.pieces.rafts.length = 0;
  const calm = () => { for (const t of [a, b]) { t.safeT = 0; t.grabCool = t.bot ? 9 : t.grabCool; } };
  const put = () => { s.teleport(a, x - dx / 2, -at, { x: 0, y: 0, z: -5 }); s.teleport(b, x + dx / 2, -at + dz, { x: 0, y: 0, z: -5 }); for (const t of [a, b]) { t.reelT = t.knockT = t.safeT = 0; } };
  s.teleport(c, x, -at - 45, { x: 0, y: 0, z: -5 }); put(); s.step([]); if (kind) { s._give(a, kind); a.cool = 0; } s.events.length = 0;
  return { s, a, b, c, put, log: [], go(n, ia = {}, ib = {}) { for (let i = 0; i < n; i++) { calm(); s.step([{ ...noInput(), ...ia }, { ...noInput(), ...ib }, noInput()]); this.log.push(...s.events); s.events.length = 0; } return this; }, saw(t, f = () => 1) { return this.log.filter(e => e.t === t && f(e)); }, use(ax = 1, az = 0) { a.aim = { x: ax, z: az }; a.cool = 0; s._use(a, .2); this.log.push(...s.events); s.events.length = 0; return this; } };
}
const gap = (a, b) => { const p = a.rider.translation(), q = b.rider.translation(); return Math.hypot(p.x - q.x, p.z - q.z); }, fast = t => { const v = (t.tube?.body || t.rider).linvel(); return Math.hypot(v.x, v.y, v.z); };

await part('where', () => {
  for (const R of [CLASSIC, WHITEWATER]) { const s = new Sim({ seed: 1, players: bots(3), river: R, rowdy: true, countdown: 0 }), got = new Set(); for (let i = 0; i < 2000; i++) { s.tubers[0].rank = 1 + i % 3; got.add(s._roll(s.tubers[0])); } ok(!s.scuffle?.extra && !['fizz', 'brolly', 'bun', 'whisk', 'anvil', 'plug', 'beach'].some(k => got.has(k)), `none of them on ${R.id}`); s.free(); }
  for (const [R, n] of [[KK, 15], [NILE, 14]]) { const s = new Sim({ seed: 1, players: bots(3), river: R, rowdy: true, countdown: 0 }), got = new Set(); for (let i = 0; i < 2000; i++) { s.tubers[0].rank = 1 + i % 3; got.add(s._roll(s.tubers[0])); } ok(got.size === n && got.has('whisk') === (n === 15) && !got.has('bubble') && ['anvil', 'plug', 'beach'].every(k => got.has(k)), `${n} kinds on ${R.id} (${got.size})`); s.free(); }
});

await part('fizz', () => {
  const run = on => { const p = pair({ kind: 'fizz' }); let top = 0; if (on) p.use(0, -1); for (let k = 0; k < 360; k++) { p.go(1); top = Math.max(top, fast(p.a)); } const z = -p.a.rider.translation().z; p.s.free(); return [z, top]; }, [far, top] = run(true), [plain] = run(false);
  ok(far - plain > 2, `one go is worth ${(far - plain).toFixed(1)} m after 6 s`); ok(top < 15, `and is never faster than a drop (${top.toFixed(1)} m/s)`);
  { const p = pair({ kind: 'fizz' }); p.use(0, -1); p.go(10); ok(p.a.fizz?.phase === 'shake', 'it is shaken first'); p.a.reelT = 2; p.go(2); ok(!p.a.fizz && p.saw('fizz', e => e.what === 'burst').length === 1, 'and a knock in the shaking bursts it'); p.s.free(); }
  { const push = (dx, dz) => { const v = on => { const p = pair({ dx, dz, kind: 'fizz' }); if (on) p.use(0, -1); p.go(FIZZ.shake * 60 + 20 | 0); const z = p.b.tube.body.linvel().z; p.s.free(); return z; }; return v(true) - v(false); }, back = push(0, 2.4), side = push(3, 0); ok(back > .3 && back > side * 3, `it kicks whoever is behind (${back.toFixed(2)} m/s) and not whoever is beside (${side.toFixed(2)})`); }
});

await part('brolly', () => {
  // whoever knocks, from the front and from behind
  for (const why of ['paddle', 'noodle', 'balloon', 'bun', 'hands']) for (const front of [true, false]) {
    const p = pair({ kind: 'brolly' }), { a, b, s } = p, X = s.scuffle.extra; a.brolly = { T: 2, x: front ? 1 : -1, z: 0 };
    const got = X.guard(a, -1, 0, b, why); ok(got === front, `${why} from ${front ? 'the front bounces' : 'behind does not'}`); s.free();
  }
  { const p = pair({ kind: 'brolly' }); p.use(1, 0); ok(!!p.a.brolly && p.a.brolly.x > .9, 'it opens towards whoever is near'); let n = 0; while (p.a.item && n < 9) { p.a.brolly = { T: 2, x: 1, z: 0 }; p.s.scuffle.extra.guard(p.a, -1, 0, p.b, 'paddle'); n++; } ok(n === 3 && p.s.events.concat(p.log).some(e => e.t === 'snapitem' && e.kind === 'brolly'), `three things bounce off it and then it is inside out (${n})`); p.s.free(); }
  { const p = pair({ kind: 'brolly' }); p.use(1, 0); const was = p.b.reelT; p.s.scuffle.extra.guard(p.a, -1, 0, p.b, 'paddle'); ok(p.b.reelT > was, 'and whoever hit it wobbles'); p.go(BROLLY.open * 60 + 5 | 0); ok(!p.a.brolly && p.a.item?.kind === 'brolly', 'it shuts by itself, and is still yours'); p.s.free(); }
  { const p = pair({ kind: 'brolly', dx: 9 }); let n = 0; while (p.a.item && n < 12) { p.use(1, 0); p.go(BROLLY.open * 60 + 5 | 0); p.put(); n++; } ok(n === 6, `opened for nothing it lasts six times (${n})`); p.s.free(); }
  { const p = pair({ kind: 'brolly' }); p.a.brolly = { T: 2, x: 1, z: 0 }; ok(p.s.scuffle.extra.snag(p.b, p.a, { vx: -9, vz: 0 }) && !p.a.item && p.s.toys.some(t => t.kind === 'brolly'), 'a plunger has it out of your hands, into the water'); p.s.free(); }
});

await part('bun', () => {
  const stuck = (o = {}) => { const p = pair({ kind: 'bun', dx: 2.6, ...o }); p.use(1, 0); for (let k = 0; k < 40 && !p.a.bun; k++) p.go(1); return p; };
  { const p = pair({ kind: 'bun', dx: 6 }); p.use(1, 0); p.go(50); ok(p.a.bun && p.a.bun === p.b.bun && p.saw('stick').length === 1, 'it finds somebody 6 m off'); p.s.free(); }
  { const p = pair({ kind: 'bun', dx: 6 }); p.use(-1, 0); p.go(75); ok(!p.a.bun && p.saw('plop').length === 1, 'thrown at nobody it is a plop'); p.s.free(); }
  { const p = stuck(); let near = 9, top = 0; for (let k = 0; k < 80 && p.a.bun; k++) { p.go(1, { hop: k === 40 }); near = Math.min(near, gap(p.a, p.b)); top = Math.max(top, fast(p.a)); } ok(!!p.a.bun, 'nobody gets loose in the first second and a half'); ok(near > 1.2 && top < 25, `they touch and do not overlap (${near.toFixed(2)} m, ${top.toFixed(1)} m/s)`);
    p.go(20); p.a.hopCool = 0; const v = p.a.surgeT; p.go(1, { hop: true }); p.go(1); const u = p.saw('unstick')[0]; ok(!p.a.bun && u?.why === 'hop' && u.first === 0, 'after that the first to hop is free'); ok(p.a.surgeT > v && p.b.reelT > 0, 'with a kick, and the other wobbles'); p.s.free(); }
  { const p = stuck(); for (let k = 0; k < 420 && p.a.bun; k++) p.go(1, { mz: -1 }, { mz: -1 }); const u = p.saw('unstick')[0]; ok(u?.why === 'time' && p.a.surgeT > 0 && p.b.surgeT > 0, `nobody hops for ${BUN.last} s: friends, and both ride (${u?.why})`); p.s.free(); }
  { const p = stuck(); p.go(30, { mz: -1 }, { mz: -1 }); ok(p.a.lift === BUN.ride && p.b.lift === BUN.ride, 'the same way is faster'); p.go(5, { mz: -1 }, { mx: 1 }); ok(p.a.lift === 0, 'two ways is not'); p.s.free(); }
  for (const [why, f] of [['a bubble', p => p.s._bubble(p.b, p.c)], ['an airlift', p => p.s._rescue(p.b, 90, 'dry')], ['the finish', p => { p.b.finished = true; }]]) { const p = stuck(); f(p); p.go(2); ok(!p.a.bun && !p.b.bun && p.a.lift === 0, `${why} lets the other one go`); p.s.free(); }
  { const p = stuck(); ok(p.s.scuffle.paused(p.a, p.b), 'and a pair does not grab itself'); p.s.free(); }
});

await part('anvil', () => {
  const run = (dx, reel = 0) => { const p = pair({ kind: 'anvil', dx }), y0 = p.a.rider.translation().y; p.b.reelT = reel; let top = 0; p.use(0, -1); for (let k = 0; k < 110; k++) { p.go(1); top = Math.max(top, p.a.rider.translation().y - y0); } return { p, top }; };
  { const { p, top } = run(2.6); ok(top > 2 && top < 4.5, `up ${top.toFixed(1)} m`); ok(p.saw('boom', e => e.why === 'anvil').length === 1 && p.saw('reel', e => e.id === 1).length === 1, 'and down, once, and whoever is near wobbles'); ok(p.a.seated && !p.a.anvil && !(p.a.reelT > 0), 'and you do not'); ok(p.a.item?.uses === 1, 'one gone, one left'); p.s.free(); }
  { const { p } = run(2.6, 2); ok(!p.b.seated && p.saw('dunk', e => e.why === 'anvil' && e.by === 0).length === 1, 'somebody who was wobbling is in'); p.s.free(); }
  { const { p } = run(7); ok(!p.saw('reel', e => e.id === 1).length, 'nobody seven metres off minds'); p.s.free(); }
  { const p = pair({ kind: 'anvil' }); p.use(0, -1); p.go(8); ok(!p.s._swaps(p.a), 'a crate does not take it out of your hands up there'); p.s._unseat(p.a, { x: 0, y: 0, z: 0 }, null, 'crash'); p.go(3); ok(!p.a.anvil, 'out of your tube it is only an anvil'); p.s.free(); }
});

await part('plug', () => {
  { const p = pair({ kind: 'plug', dx: 0, dz: -6 }); p.use(0, -1); const w = p.s.scuffle.extra.big.pools[0], q = p.b.rider.translation(); ok(w && Math.hypot(w.x - q.x, w.z - q.z) < .8, 'it opens under whoever you aimed at'); let round = 0, was = null; for (let k = 0; k < 200; k++) { p.go(1); const r = p.b.rider.translation(), a = Math.atan2(r.z - w.z, r.x - w.x); if (was !== null) { let d = a - was; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; if (Math.abs(d) < 1) round += d; } was = a; }
    ok(p.saw('plug', e => e.what === 'in' && e.id === 1).length === 1 && p.saw('plug', e => e.what === 'spit' && e.id === 1).length === 1, `they go in, round (${round.toFixed(1)}) and out, once`); ok(p.saw('reel', e => e.id === 1).length === 1, 'and come out wobbling'); ok(!p.saw('plug', e => e.id === 0 && e.what !== 'pull').length, 'whoever threw it is let through'); p.go(PLUG.last * 60 | 0); ok(!p.s.scuffle.extra.big.pools.length, 'and it closes'); p.s.free(); }
  { const p = pair({ kind: 'plug', dx: 9 }); for (let i = 0; i < 5; i++) { p.s._give(p.a, 'plug'); p.use(0, -1); } ok(p.s.scuffle.extra.big.pools.length === PLUG.most, `never more than ${PLUG.most} at once`); p.s.free(); }
});

await part('beach', () => {
  { const p = pair({ kind: 'beach', dx: 0, dz: -6 }), n = p.s.world.bodies.len(); p.use(0, -1); let top = 0; for (let k = 0; k < 90; k++) { p.go(1); top = Math.max(top, fast(p.b)); } const e = p.saw('beach', e => e.what === 'bonk' && e.id === 1); ok(e.length >= 1 && p.saw('reel', e => e.id === 1).length === 1, 'it bowls into whoever is in front, and they wobble'); ok(top < 20, `not faster than anything else does (${top.toFixed(1)} m/s)`); ok(!p.saw('reel', e => e.id === 0).length, 'and not into you'); p.go(BEACH.last * 60 | 0); ok(!p.s.scuffle.extra.big.balls.length && p.saw('beach', e => e.what === 'pop').length === 1 && p.s.world.bodies.len() <= n, 'it pops, and leaves nothing in the world'); p.s.free(); }
  { const p = pair({ kind: 'beach', dx: 9 }), n = p.s.world.bodies.len(); for (let i = 0; i < 5; i++) { p.s._give(p.a, 'beach'); p.use(0, -1); p.go(6); } ok(p.s.scuffle.extra.big.balls.length === BEACH.most && p.s.world.bodies.len() === n + BEACH.most, `never more than ${BEACH.most}`); p.s.free(); }
});

await part('whisk', () => {
  const p = pair({ kind: 'whisk', dx: 2 }), { a, b } = p; a.reelT = b.reelT = 2; a.dizzyT = b.dizzyT = 1; p.use(1, 0); ok(!a.reelT && !b.reelT && !a.dizzyT && !b.dizzyT, 'it steadies you and whoever is near'); ok(Math.abs(b.surgeT - WHISK.lift) < 1e-9, 'and both go'); p.s.free();
  const q = pair({ kind: 'whisk', dx: 3.4 }); q.b.reelT = 2; q.use(1, 0); ok(q.b.reelT === 2 && Math.abs(q.a.surgeT - WHISK.alone) < 1e-9, 'not somebody three metres off, and alone it is half as good'); q.s.free();
});

// the giant carries people about by itself: whatever somebody does to them on it, they come off the other end
await part('giant', () => {
  const at = t => -t.rider.translation().z, hold = (s, a, b) => { b.grip = { other: a, age: 0, brace: 0, pull: 0 }; a.grippedBy = b; }, beside = { off: 5.2, back: 0 };
  const ACTS = { nothing: () => {}, rocket: (s, a) => s.scuffle.extra.use(a, 'fizz'), 'bun behind': (s, a, b) => s.scuffle.extra._stick(a, b), 'bun beside': [(s, a, b) => s.scuffle.extra._stick(a, b), beside], 'a grip behind': hold, 'a grip beside': [hold, { off: 4, back: 2 }], 'a grip that will not let go': [hold, { off: 0, back: -2.4, keep: 1 }], bubble: (s, a) => { a.bubbleT = 3; }, 'a dunk': (s, a, b) => s._unseat(a, { x: 7, y: 3.2, z: 0 }, b, 'knockout'), 'brolly and whisk': (s, a, b) => { s.scuffle.extra.use(a, 'brolly', 1); s.scuffle.extra.use(b, 'whisk', 1); } };
  for (const L of [TOUR.find(l => l.id === 'the-nile'), TOUR.find(l => l.id === 'kalja-kellunta')]) { const R = L.river, G = L.pool.giant; let top = 0, stall = 0, short = [], idle = [];
    for (const [name, A] of Object.entries(ACTS)) { const [act, { off = 0, back = -2.4, keep = 0 } = {}] = Array.isArray(A) ? A : [A];
      { const seed = 1, s = new Sim({ seed, players: [{}, {}, {}], river: R, countdown: 0, rowdy: true }), [a, b, c] = s.tubers, k = G.s - 5; s.teleport(c, R.cx(8), -8); s.pieces.rafts.length = 0; s.teleport(a, R.cx(k), -k, { x: 0, y: 0, z: -6 }); s.teleport(b, R.cx(k + back) + off, -k - back, { x: 0, y: 0, z: -6 }); a.safeT = b.safeT = 0; let did = false;
        for (let i = 0; i < 60 * 12 && Math.min(at(a), at(b)) < G.s + 14; i++) { s.step([noInput(), { ...noInput(), grab: !!(keep && did) }, noInput()]); s.events.length = 0; if (!did && a.tube && s.pieces.pool.giant.on.has(a.tube) && at(a) > G.s + 3) { did = true; act(s, a, b); } if (did) { top = Math.max(top, fast(a), fast(b)); stall = Math.max(stall, a.stallT, b.stallT); } }
        if (!did) idle.push(name); if (Math.min(at(a), at(b)) < G.s + 14) short.push(name); s.free(); } }
    ok(!idle.length && !short.length, `${L.id}: whatever happens on the giant, both come out past it ${[...idle, ...short].join(', ')}`); ok(top < 17 && stall < 4, `and nobody is fired off it or stuck on it (${top.toFixed(1)} m/s, ${stall.toFixed(1)} s)`); }
});
await part('same', () => {
  const race = () => { const s = new Sim({ seed: 21, players: bots(6), river: KK, countdown: 0, rowdy: true }), used = {}; let h = 0, top = 0; for (let k = 0; k < 2400; k++) { if (k % 240 === 0) for (const [i, w] of ['fizz', 'brolly', 'bun', 'whisk'].entries()) { const t = s.tubers[(k / 240 + i) % 6]; if (t.seated && !t.finished && !t.item) s._give(t, w); } s.step(); for (const e of s.events) if (['fizz', 'block', 'stick', 'unstick', 'whisk', 'brolly'].includes(e.t)) used[e.t] = (used[e.t] || 0) + 1; s.events.length = 0; for (const t of s.tubers) { const p = t.rider.translation(); h = (h * 31 + Math.round((p.x + p.y + p.z) * 1e6)) % 2147483647; top = Math.max(top, fast(t)); if (!Number.isFinite(p.x)) h = -1; } } s.free(); return [h, JSON.stringify(used), top]; }, A = race(), B = race();
  ok(A[0] === B[0] && A[1] === B[1] && A[0] !== -1, 'the same seed is the same race with all of them in it'); ok(['fizz', 'brolly', 'stick', 'whisk'].every(k => A[1].includes(k)), `and the CPUs use them all ${A[1]}`); ok(A[2] < 25, `nobody over 25 m/s (${A[2].toFixed(1)})`);
});
end();
