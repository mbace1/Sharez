// Rope swings: reach for one and it takes you, tube and all, over what comes next. No browser.
//   node test/swings.mjs [--races]
import { load, Sim, initPhysics } from './_game.mjs';
const { TOUR } = await load('tour'), { ROPE } = await load('swings'), { atPace } = await load('river');
await initPhysics();
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) bad++; console.log((c ? '  ok   ' : '  FAIL ') + m); };

// a rider put on the line under the first rope, ten metres up the river; `hands(k, r)` says when they hold
function go(level, hands, { secs = 6, item = 0, beside = 5, speed = 5 } = {}) {
  const R = level.river, sim = new Sim({ seed: 5, players: [{ bot: false }, { bot: false }], countdown: 0, river: R, rowdy: true }), [t, o] = sim.tubers, r = sim.pieces.swings.list[0], out = { top: 0, ev: [], r, sat: true, s: 0, at: 0 };
  const put = (k, u, ds) => sim.teleport(k, R.cx(r.s - ds) + u, -(r.s - ds), { x: 0, y: 0, z: -speed }); go.sim = sim; put(t, r.u, 9); put(o, r.u - Math.sign(r.u) * beside, 9); for (const k of [t, o]) k.safeT = 0; if (item) sim._give(t, 'balloon'); for (const m of sim.mines) m.alive = false;
  let near = 9; for (let k = 0; k < secs * 60; k++) { near = Math.min(near, Math.hypot(t.rider.translation().x - r.end.x, t.rider.translation().z - r.end.z)); const u = t.rider.translation().x - R.cx(t.s), inp = { mx: Math.max(-1, Math.min(1, (r.u - u) * .8 * +(t.s < r.s))), mz: 0, ax: 0, az: 0, fire: !!hands(t, r, sim), hop: false, grab: false }; sim.step([inp, null]);
    out.top = Math.max(out.top, t.rider.translation().y - sim.water.height(t.rider.translation().x, t.rider.translation().z)); for (const e of sim.events) if (e.t === 'rope') { if (e.who === 0) out.ev.push(e); } else if (e.t === 'dunk' && e.id === 0) out.sat = e.why; else if (e.t === 'grab' && e.by === 0) out.grabbed = 1; sim.events.length = 0; }
  out.ahead = t.s; out.near = near; out.what = out.ev.map(e => e.what).join(' '); sim.free(); return out;
}
for (const L of TOUR) {
  const good = go(L, (t, r) => t.rope ? t.rope.th < .75 : r.s - t.s < 2.6), idle = go(L, () => 0);
  ok(good.what === 'near on off' && good.ev[2].good, `${L.name}: reach, swing, let go (${good.what}, ${good.near.toFixed(1)} m)`);
  ok(good.top > 2.2 && good.sat === true, `  ${good.top.toFixed(1)} m up and down again, still in the tube (${good.sat}); ${(good.ahead - idle.ahead).toFixed(1)} m on drifting, this time`);
  ok(!/on/.test(idle.what), '  hands in your lap: it leaves you alone');
}
{ let up = 0; for (const L of TOUR.slice(0, 3)) up += go(L, (t, r) => t.rope ? t.rope.th < .75 : r.s - t.s < 2.6, { secs: 4 }).ahead - go(L, () => 0, { secs: 4 }).ahead; ok(up / 3 > 3, `it is worth reaching for: ${(up / 3).toFixed(1)} m over three rivers, after four seconds`); }
{ const L = TOUR[3], long = go(L, () => 1); ok(/^near on off/.test(long.what) && long.ev[2].good !== true || long.ev.length > 3, `hang on for ever and it brings you back (${long.what}, ${(long.ahead).toFixed(1)} m)`);
  const held = go(L, (t, r) => t.rope ? t.rope.th < .75 : r.s - t.s < 2.6, { item: 1 }); ok(held.what === 'near on off', `with a balloon in the other hand too (${held.what})`); }
{ const race = L => { const s = new Sim({ seed: 11, players: Array.from({ length: 6 }, () => ({ bot: true })), countdown: 0, river: L.river, rowdy: true }), c = {}; let h = 0; for (let k = 0; k < 60 * 45 && s.tailS < L.river.level.ropes[0].s + 40; k++) { s.step(); for (const e of s.events) if (e.t === 'rope') c[e.what + (e.good ? '+' : '')] = (c[e.what + (e.good ? '+' : '')] || 0) + 1; s.events.length = 0; } for (const t of s.tubers) h += t.s * (t.id + 1); s.free(); return [JSON.stringify(c), h]; };
  const a = race(TOUR[4]), b = race(TOUR[4]); ok(a[0] === b[0] && a[1] === b[1], `same seed, same race: ${a[0]}`); }
// found by somebody trying to break it: what the screen says and what the button does have to be one thing
const asTold = (t, r) => t.rope ? t.rope.th < .75 : go.sim.pieces.swings.near(t) || t.grabHeld;
{ const L = TOUR[3], a = go(L, asTold, { item: 1 }); ok(a.what === 'near on off', `press when it says GRAB THE ROPE, balloon in hand: you get the rope (${a.what})`);
  const b = go(L, asTold, { item: 1, beside: 2.2 }); ok(b.what === 'near on off' && !b.grabbed, `with somebody right beside you: still the rope, not them (${b.what}${b.grabbed ? ', grabbed them' : ''})`); }
{ const s = new Sim({ seed: 1, players: Array.from({ length: 6 }, () => ({ bot: true })), countdown: 0, river: TOUR[3].river, rowdy: true }); let least = 9, most = 0;
  for (let seed = 1; seed < 11; seed++) { s.seed = seed; for (const r of s.pieces.swings.list) { const k = s.tubers.slice(0, 5).filter(t => s.pieces.swings.fancies(t, r)).length; least = Math.min(least, k); most = Math.max(most, k); } } s.free();
  ok(least === 2 && most === 2, `two computer riders in five fancy any rope, on any seed (${least} to ${most})`); }
{ let up = 0; const T = []; for (const L of TOUR) { const f = { ...L, river: atPace(L.river, 'flood') }, d = go(f, asTold, { secs: 4, speed: 12 }).ahead - go(f, () => 0, { secs: 4, speed: 12 }).ahead; T.push(d.toFixed(1)); up += d; } ok(up / TOUR.length > 1, `in a flash flood it still gains: ${T.join(', ')} m, ${(up / TOUR.length).toFixed(1)} on average`); }
{ let close = []; for (const L of TOUR) { const s = new Sim({ seed: 3, players: [{ bot: true }], countdown: 0, river: L.river, rowdy: true }); for (const r of L.ropes) for (const k of s.rocks) if (r.s - k.s > -8 && r.s - k.s < 22 && k.r > 1.35 && Math.abs(k.u - r.u) < k.r + 1.1) close.push(L.id + ' ' + r.s + ' by ' + k.s.toFixed(0)); s.free(); } ok(!close.length, 'the way in under every rope is clear of rock' + (close.length ? ': ' + close.slice(0, 4).join(', ') : '')); }
{ const L = TOUR[5], s = new Sim({ seed: 5, players: [{ bot: true }], countdown: 0, river: L.river, rowdy: true }), t = s.tubers[0], r = s.pieces.swings.list[0], at = r.s - 7;
  s.pieces.swings.fancies = () => true; s.teleport(t, L.river.cx(r.s - 14) + r.u + .4, -(r.s - 14), { x: 0, y: 0, z: -5 }); t.safeT = 0; for (const c of s.crates) c.respawn = 1e9;
  const to = s._bot(t).mx, duck = { body: { translation: () => ({ x: L.river.cx(at) + r.u, y: 0, z: -at }) } }; s.mines.push(duck); const away = s._bot(t).mx; ok(away > to + .5, `a computer rider steers round a duck on the way to the rope (${to.toFixed(2)}, with a duck ${away.toFixed(2)})`); s.mines.pop(); s.free(); }
// the long pair in Vang Vieng, out over the highest drop in the jungle
for (const pace of ['lazy', 'white', 'flood']) { const R = atPace(TOUR[0].river, pace), up = []; let clean = 0;
  for (const i of [0, 1]) { const sim = new Sim({ seed: 5, players: [{ bot: false }], countdown: 0, river: R, rowdy: true }), t = sim.tubers[0], r = sim.pieces.swings.list.filter(r => r.L > 7)[i]; for (const m of sim.mines) m.alive = false;
    sim.teleport(t, R.cx(r.s - 12) + r.u, -(r.s - 12), { x: 0, y: 0, z: { lazy: -5, white: -8, flood: -12 }[pace] }); t.safeT = 0; let top = 0, off = 0, wet = 0;
    for (let k = 0; k < 270; k++) { for (const m of sim.mines) m.alive = false; const u = t.rider.translation().x - R.cx(t.s), h = t.rope ? t.rope.th < .75 : !off && sim.pieces.swings.near(t); sim.step([{ mx: Math.max(-1, Math.min(1, ((t.s < r.s ? r.u : 0) - u) * .5)), mz: 0, ax: 0, az: 0, fire: false, grab: !!h, hop: false }]); const p = t.rider.translation(); top = Math.max(top, p.y - sim.water.height(p.x, p.z)); for (const e of sim.events) { if (e.t === 'rope' && e.what === 'off') off = e.good ? 1 : 2; if (e.t === 'dunk') wet = 1; } sim.events.length = 0; }
    up.push(top); clean += off === 1 && !wet; sim.free(); }
  ok(clean === 2 && Math.min(...up) > 6, `the long ropes (${pace}): ${up.map(x => x.toFixed(1)).join(' and ')} m up, and down again the right way up`); }
console.log(bad ? `${bad} of ${n} swing checks FAILED` : `all ${n} swing checks passed`); process.exitCode = +!!bad;
