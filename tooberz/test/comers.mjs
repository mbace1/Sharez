// WHAT COMES AT YOU, and what comes up under you: the surf, the surfers, the logs, the bungee crew, the geysers and the hippos.
//   node test/comers.mjs                       no browser, under a minute
// Every one of them gives a warning, does its thing to a person once, and can be got out of the way of.
import { Sim, initPhysics, noInput, load, suite } from './_game.mjs';
const { TOUR } = await load('tour'), WC = await load('levels/west-coast');
await initPhysics();
const { ok, part, end } = suite('comers'), river = id => TOUR.find(l => l.id === id).river, SEA = river('west-coast');
const alone = (R, at, u = 0, seed = 3) => { const s = new Sim({ seed, players: [{}, {}], river: R, countdown: 0, rowdy: true }), [a, b] = s.tubers; s.crates.length = s.mines.length = s.rocks.length = 0; if (s.pieces) s.pieces.rafts.length = 0; s.teleport(a, R.cx(at) + u, -at, { x: 0, y: 0, z: -5 }); s.teleport(b, R.cx(at - 6) - 6, -(at - 6), { x: 0, y: 0, z: -5 }); return { s, a, b }; };
const go = (s, n, input, each) => { const got = []; for (let i = 0; i < n; i++) { s.step(input ? input(i) : []); for (const e of s.events) got.push({ ...e, at: s.clock }); s.events.length = 0; each?.(i, got); } return got; };

await part('the surf', () => { let top = 0, low = 9, bad = 0; for (let t = 0; t < 30; t += .37) for (let s = 280; s < 370; s += 1.3) for (const u of [-9, 0, 7]) { const h = SEA.seaAt(u, s, t).h; top = Math.max(top, h); low = Math.min(low, h);
    const up = SEA.seaAt(u, s, t).up, real = (SEA.seaAt(u, s, t + .002).h - SEA.seaAt(u, s, t - .002).h) / .004; if (Math.abs(up - real) > .12) bad++; }
  ok(low >= 0 && top > 1 && top < 1.8, `never under the river, never a wall: ${low.toFixed(2)} to ${top.toFixed(2)} m`); ok(bad < 40, `how fast it says it rises is how fast it rises (${bad} odd ones out of 17000, where one wave hands over to the next)`);
  const a = SEA.breakersAt(20), b = SEA.breakersAt(21); ok(a.length >= 3 && a.every(([k, s]) => { const o = b.find(q => q[0] === k); return !o || Math.abs(s - o[1] - WC.SEA.c) < .01; }), 'every wave comes UP the river, and keeps its number');
  ok(TOUR.filter(l => l.river.SEA).map(l => l.id).join() === 'west-coast' && TOUR.every(l => l.river.SEA || l.river.breakersAt(9).length === 0), 'and no other river has any');
  const { s, a: me } = alone(SEA, 300); let hi = 0; go(s, 500, null, () => { const p = me.rider.translation(); if (-p.z < 360) hi = Math.max(hi, p.y - SEA.surfY(-p.z)); }); ok(hi > 1.1 && hi < 6, `somebody who only sits there goes up and over (${hi.toFixed(1)} m at most)`); s.free(); });

await part('high fives', () => { let fives = 0, races = 0, twice = 0, far = 0; for (const seed of [4, 9]) { const s = new Sim({ seed, players: Array.from({ length: 8 }, () => ({ bot: true })), river: SEA, countdown: 0, rowdy: true }), had = new Map(); races++;
    for (let i = 0; i < 60 * 70; i++) { s.step(); for (const e of s.events) if (e.t === 'piece' && e.what === 'five') { fives++; if (s.clock - (had.get(e.who) ?? -99) < .5) twice++; had.set(e.who, s.clock); const q = s.tubers[e.who]; if (q.surgeT < .8) far++; } s.events.length = 0; } s.free(); }
  ok(fives >= races * 3, `people get them (${(fives / races).toFixed(1)} a race)`); ok(!twice && !far, 'one at a time, and each is a shove down the river'); });

await part('logs', () => { const { s } = alone(SEA, 60); const got = go(s, 60 * 12), calls = got.filter(e => e.id === 'logs' && e.what === 'call'), falls = got.filter(e => e.id === 'logs' && e.what === 'plunge');
  ok(calls.length >= 3 && falls.length >= 2, `they shout, they send it (${calls.length} shouts, ${falls.length} logs)`); ok(falls.every(f => calls.some(c => f.at - c.at > 1.8 && f.at - c.at < 3)), 'two seconds between the shout and the splash'); s.free(); });

await part('off the bridge', () => { let up = 0, n = 0, again = 0, soon = 9; for (const u of [-5, 0, 4]) { const { s, a } = alone(SEA, 372, u); let hi = 0; const got = go(s, 60 * 9, null, () => { const p = a.rider.translation(); if (-p.z > 396 && -p.z < 425) hi = Math.max(hi, p.y - SEA.surfY(-p.z)); }), me = got.filter(e => e.what === 'scoop' && e.who === a.id); if (me.length) { n++; up = Math.max(up, hi); const j = got.filter(e => e.what === 'jump' && e.at < me[0].at && e.i === me[0].i).at(-1); soon = Math.min(soon, me[0].at - j.at); } if (me.length > 1) again++; s.free(); }
  ok(n >= 2, `they find you wherever you are on the river (${n} of 3)`); ok(!again, 'once each'); ok(up > 2 && up < 7, `and up you go (${up.toFixed(1)} m)`); ok(soon > 1.6, `they jump ${soon.toFixed(1)} s before they get to you`); });

for (const [id, what, where] of [['dinosaur-valley', 'geyser', [182, 217, 232]], ['the-nile', 'hippo', [398, 443, 502]]]) {
  await part(what === 'geyser' ? 'geysers' : 'hippos', () => { const R = river(id); let hit = 0, warned = 9, hi = 0, over = 0, more = 0, wet = 0;
  for (const at of where) { const { s, a } = alone(R, at, R.thal(at) * R.halfW(at) * .3); let mine = null; const got = go(s, 60 * 6, null, (i, g) => { mine ||= g.find(e => e.id === what && e.what === 'thrown' && e.who === a.id); if (mine && s.clock - mine.at < 1.2) { const p = a.rider.translation(); hi = Math.max(hi, p.y - R.surfY(-p.z)); } });
    if (mine) { hit++; const w = got.filter(e => e.what === 'rises' && e.at < mine.at && Math.abs(e.z - mine.z) < 4).at(-1); warned = Math.min(warned, mine.at - w.at); const spots = got.filter(e => e.what === 'thrown' && e.who === a.id).map(e => Math.round(e.z / 5)); if (new Set(spots).size < spots.length) more++; if (got.some(e => e.t === 'dunk' && e.id === a.id && e.at - mine.at < 1.6)) wet++; } s.free(); }
  ok(hit >= 2, `one is there when you are (${hit} of ${where.length})`); ok(warned > 1.1, `${warned.toFixed(2)} s of bubbles first`); ok(hi > 1.8 && hi < 7, `it throws you ${hi.toFixed(1)} m up`); ok(!more, 'the same one never throws you twice'); ok(!wet, 'and you come down the right way up');
  // seen in time, it can be missed
  for (const at of where) { const { s, a } = alone(R, at, R.thal(at) * R.halfW(at) * .3); let side = 0, from = 0, thrown = 0, z = 0; go(s, 60 * 6, () => { const p = a.rider.translation(); const i = noInput(); if (side && s.clock - from < 1.7) { i.mx = side; } return [i]; }, (i, g) => { for (const e of g.slice(-6)) if (e.what === 'rises' && !side) { side = a.rider.translation().x > e.x ? 1 : -1; from = s.clock; z = e.z; } if (side && s.clock - from < 2.2 && g.slice(-3).some(e => e.what === 'thrown' && e.who === a.id && Math.abs(e.z - z) < 4)) thrown = 1; }); over += thrown; s.free(); }
  ok(over <= 1, `${what}: steer away when it bubbles and it misses you (${where.length - over} of ${where.length})`);
  });
}

await part('the Sunday Cruise', () => { const R = river('the-big-falls'); let crash = 0, bounced = 0, soon = 0, past = 0, n = 0; for (const seed of [17, 34, 51]) { const s = new Sim({ seed, players: Array.from({ length: 8 }, () => ({ bot: true })), river: R, countdown: 0, rowdy: true }), had = new Map();
    for (let i = 0; i < 60 * 95 && !s.tubers.every(t => t.s > 425); i++) { s.step(); for (const e of s.events) { const t = s.tubers[e.who ?? e.id]; if (e.t === 'dunk' && e.why === 'crash' && t.s > 395 && t.s < 425) crash++; if (e.what === 'bounced') { bounced++; if (s.clock - (had.get(e.who) ?? -99) < .75) soon++; had.set(e.who, s.clock); } } s.events.length = 0; }
    n += 8; past += s.tubers.filter(t => t.s > 425).length; s.free(); }
  ok(bounced >= 6, `people run into it (${bounced} bounces, ${n} riders)`); ok(crash <= n * .25, `and it throws them off, not in (${crash} of ${n} went over)`); ok(!soon, 'one bounce at a time'); ok(past === n, 'and nobody is left behind it'); });

await part('a moment to sit down', () => { const s = new Sim({ seed: 5, players: Array.from({ length: 8 }, () => ({ bot: true })), river: SEA, countdown: 0, rowdy: true }), sat = new Map(); let n = 0, bad = 0; for (let i = 0; i < 60 * 60; i++) { s.step(); for (const e of s.events) { if (e.t === 'mount') { n++; sat.set(e.id, s.clock); } if (e.t === 'dunk' && s.clock - (sat.get(e.id) ?? -99) < 2.4) bad++; } s.events.length = 0; } s.free();
  ok(n > 5 && !bad, `nobody is knocked in again before they have sat down (${n} got back in)`); });

await part('the same race twice', () => { for (const id of ['dinosaur-valley', 'the-nile', 'west-coast']) { const run = () => { const s = new Sim({ seed: 21, players: Array.from({ length: 4 }, () => ({ bot: true })), river: river(id), countdown: 0, rowdy: true }); let h = ''; for (let i = 0; i < 60 * 45; i++) { s.step(); for (const e of s.events) if (e.t === 'piece') h += e.id + e.what + (e.who ?? '') + ','; s.events.length = 0; } for (const t of s.tubers) { const p = t.rider.translation(); h += p.x + ' ' + p.y + ' ' + p.z; } s.free(); return h; }; ok(run() === run(), id); } });
end();
