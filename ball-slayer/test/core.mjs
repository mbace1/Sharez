// node ball-slayer/test/core.mjs : the rules, in bare node.
import { readFileSync, readdirSync } from 'node:fs';
import { Run } from '../js/run.js?v=3';
import { Table, T, buildTable } from '../js/table.js?v=3';
import { makeRng } from '../js/rng.js?v=3';
import * as D from '../js/data.js?v=3';
import { hand, shop } from './bot.mjs';
import { HAND } from '../js/auto.js?v=3';
import { GAMES } from '../js/games.js?v=3';
let n = 0, bad = 0; const ok = (name, c, info = '') => { n++; if (!c) { bad++; console.log('FAIL', name, info); } else console.log('  ok', name); };
// one frame of a round: the table, a jackpot game, or the offer of four more
const tick = (r, o) => { if (r.phase === 'raise') r.cash(); else if (r.game) { if (o.g !== r.game) { o.g = r.game; o.k = { bad: 0.4, rnd: o.rnd }; } r.update(1 / 60, HAND[r.game.constructor.title](r.game, o.k)); } else { hand(r, o); r.update(1 / 60); } };
const busy = r => ['play', 'game', 'raise'].includes(r.phase), play = (r, o, max = 60 * 400) => { const seen = []; for (let k = 0; busy(r) && k < max; k++) { tick(r, o); seen.push(...r.drain()); } return seen; };
const empty = r => { r.mag = r.queue = r.held = 0; r.spin = null; r.spat.length = r.rain.length = r.table.balls.length = 0; };

{ // the same run from the same seed
  const go = () => { const r = new Run({ seed: 42 }), g = makeRng(1); shop(r, 'some', g.next); r.play(); const e = play(r, { miss: 0.2, rnd: g.next }); return JSON.stringify([r.pot, r.bank, r.charms, e.length, r.time]); };
  const a = go(), b = go(); ok('one seed, one run', a === b, a + ' ' + b); const r = new Run({ seed: 43 }); r.play(); play(r, { miss: 0.2, rnd: makeRng(1).next }); ok('another seed, another run', r.pot !== JSON.parse(a)[0]);
}
{ // nothing can trap a ball: seven machines, any charms, any ball, every twist
  for (let d = 0; d < 7; d++) {
    let stuck = 0, freed = 0, out = 0, long = 0, multi = 0, most = 0; for (let i = 0; i < 6; i++) { const g = makeRng(i + d * 50), r = new Run({ seed: 7000 + i }), o = { miss: 0.3, rnd: g.next }; r.tickets = 60; for (let q = 0; q < 2; q++) { shop(r, 'some', g.next); r.roll(); } r.r = i % 3; r.d = d; r.cup = [Object.keys(D.BALLS)[(i + d) % 8], 'steel']; r.play(); for (let k = 0; busy(r) && k < 60 * 420; k++) { tick(r, o); for (const e of r.drain()) { if (e.t === 'freed') freed++; if (e.t === 'multi') multi++; } if (!r.game) { most = Math.max(most, r.table.balls.length); for (const b of r.table.balls) if (!(b.x > -r.table.L.W - 4 && b.x < r.table.L.W + 5 && b.y < 104 + r.table.L.lift)) out++; } } if (busy(r)) stuck++; long = Math.max(long, r.time); }
    ok(`${D.TABLES[d].name}: six rounds end (longest ${Math.round(long)} s), no ball trapped or lost outside, ${multi} multiballs, ${most} balls at once`, !stuck && freed <= 2 && !out && multi > 0 && most > 4, `stuck ${stuck} freed ${freed} out ${out}`);
  }
}
{ // the spring: soft falls right, hard goes over
  const land = p => { let l = 0; for (let s = 0; s < 30; s++) { const t = new Table(makeRng(s), {}, 0); t.launch(p, {}); let hi = null; for (let i = 0; i < 240 * 6 && hi === null; i++) { t.step(); for (const e of t.drain()) if (e.t === 'lane') hi = e.id; if (!t.balls.length) break; } l += hi === 0 ? 1 : 0; } return l; };
  ok('a harder shot reaches the left lane more often than a soft one', land(0.86) > land(0.3), `${land(0.86)} ${land(0.3)}`);
}
{ // every gap is wider than a ball or shut
  for (let w = 0; w < 7; w++) { const L = buildTable(w), nar = []; for (const a of L.pins) for (const b of L.pins) if (a !== b) { const g = Math.hypot(a.x - b.x, a.y - b.y) - a.r - b.r; if (g < T.R * 2 && g > 0) nar.push([a.x, a.y, b.x, b.y, +g.toFixed(2)]); } ok(`${L.name}: no two nails almost let a ball through`, !nar.length, JSON.stringify(nar.slice(0, 4)));
  for (const p of L.pins) for (const b of L.bumpers) { const g = Math.hypot(p.x - b.x, p.y - b.y) - p.r - b.r; if (g < T.R * 2) nar.push([p.x, p.y, b.x, b.y, g]); } ok(`${L.name}: nor a nail and a bumper`, !nar.length, JSON.stringify(nar.slice(0, 4))); }
}
{ // the shop
  const r = new Run({ seed: 5 }); r.tickets = 50; const id = r.offer.find(Boolean), c = D.CHARMS[id].cost; ok('a charm costs what it says', r.buy(id) && r.tickets === 50 - c && r.has(id)); const t = r.tickets; r.sell(id); ok('and sells for half', r.tickets === t + (c >> 1) && !r.has(id));
  r.tickets = 0; ok('no tickets, no charm', !r.buy(r.offer.find(Boolean)) && !r.charms.length); r.tickets = 500; r.charms = Object.keys(D.CHARMS).slice(0, r.pockets); ok('no pocket, no charm', !r.buy(r.offer.find(Boolean)));
}
{ // the debt
  const r = new Run({ seed: 9 }); const end = () => { r.play(); empty(r); for (let k = 0; k < 600 && busy(r); k++) tick(r, { rnd: Math.random }); }; end(); ok('a round with nothing left ends', r.phase === 'tally'); r.next(); end(); r.next(); ok('two rounds, still no bill', r.phase === 'shop' && r.r === 2); end(); r.bank = r.debt + 11; r.next(); { const c = new Run({ save: JSON.parse(JSON.stringify(r.save())) }); ok('a caller waits for you to come back', c.phase === 'phone' && c.calls.join() === r.calls.join()); } ok('pay and the phone rings', r.phase === 'phone' && r.bank === 11, `${r.phase} ${r.bank}`); r.deal(r.calls[0]); ok('and you are in the next vault', r.d === 1 && r.r === 0 && r.phase === 'shop');
  r.r = 2; end(); r.bank = r.debt - 1; r.next(); ok('one ball short is short', r.phase === 'dead');
  const f = new Run({ seed: 3 }); f.d = 4; f.r = 2; f.play(); empty(f); for (let k = 0; k < 600 && busy(f); k++) tick(f, { rnd: Math.random }); f.bank = 1e6; f.next(); ok('five doors and you are out', f.phase === 'free'); f.goOn(); f.deal(f.calls[0]); ok('or you stay, for more', f.phase === 'shop' && f.debt > D.VAULTS[4].debt * 3, f.debt);
}
{ // more balls, more pay
  const r = new Run({ seed: 11 }); r.play(); const t = r.table; t.balls.length = 0; for (let i = 0; i < 5; i++) t.ball(-10 + i * 5, 30, 0, 0, {}); ok('MULT is the balls on the table', r.mult === 5); const p = r.pot; r.pay('bumper', 1, t.balls[0], 0, 0); ok('and a bumper pays that many', r.pot - p === 5);
  r.lock(-1); ok('a locked ball still counts', r.mult === 6 && r.held === 1); r.lock(-1); r.lock(-1); ok('the third lock lets them all go', r.multi && r.held === 0 && r.spat.length === D.TABLES[0].out);
  const j = r.jack; r.pay('bumper', 100, null, 0, 0); ok('a multiball builds a jackpot', Math.round(r.jack - j) === Math.round(500 * D.JACK)); const q = r.pot, due = Math.round(r.jack); r.collect(0, 50); ok('which pays into the tray, once', r.pot - q === due && r.jack === 0 && r.phase === 'play'); r.collect(0, 50); r.collect(0, 50); ok('the third opens the jackpot game', r.phase === 'game' && r.game.id === 'wall');
  const before = r.pot; r.game.won = 321; r.game.left = 0; for (let k = 0; k < 200 && r.phase === 'game'; k++) r.update(1 / 60, {}); ok('and that pays into the tray too', r.phase === 'play' && r.pot - before >= 321, r.pot - before); r.super(); ok('once a round', r.phase === 'play');
}
{ // the main table: teeth one at a time, five goals, and what they are worth
  const r = new Run({ seed: 31 }); r.play(); const t = r.table, L = t.L; ok('five teeth, two tulips, three lungs, a chain and a grate', L.teeth.length === 5 && L.cups.length === 2 && L.bumpers.length === 3 && L.spinners.length === 1 && L.rails.length === 4 && L.bats.length === 2 && !!L.grate && r.aims.length === 5);
  t.balls.length = 0; t.ball(0, 84, 0, 90, {}); for (let i = 0; i < 40; i++) r.update(1 / 60); ok('a ball knocks out the tooth it hits and no other', L.teeth.filter(q => !q.up).length === 1 && !L.teeth[2].up && r.goals.teeth === 1);
  t.balls.length = 0; t.ball(0, 84, 0, 90, {}); let lick = false; for (let i = 0; i < 30; i++) { r.update(1 / 60); lick ||= t.balls.some(b => b.lick); } ok('and the next goes through the gap, onto the tongue', lick);
  t.balls.length = 0; const p0 = r.pot; r.pay('ramp', 10, null, 0, 0, true); const one = r.pot - p0; r.goals.horns = r.aims.find(g => g.id === 'horns').n - 1; r.toward('horns'); const p1 = r.pot; r.pay('ramp', 10, null, 0, 0, true); ok('a goal done breaks that part, and it pays three times', r.done.join() === 'horns' && r.pot - p1 === one * D.BROKEN);
  r.goals.chain = 9; const v = r.goals.chain; for (let i = 0; i < 600; i++) { t.balls.length = 0; t.ball(-20, 50, 0, 0, {}); r.update(1 / 60); } ok('the chain slips, no further than its last quarter', r.goals.chain >= 0 && r.goals.chain < v);
  const s = new Run({ save: JSON.parse(JSON.stringify(r.save())) }); ok('goals last from round to round', s.done.join() === r.done.join() && s.goals.teeth === r.goals.teeth);
  const g = new Run({ seed: 32 }); g.play(); g.done = ['horns', 'eyes']; const knock = () => { g.table.balls.length = 0; g.table.ball(31.1, 70, 0, 60, {}); g.update(1 / 60); for (let i = 0; i < 20; i++) g.update(1 / 60); }; knock(); ok('one knock on the grate only asks', g.done.length === 2 && g.grateT > g.time); const q = g.pot; knock(); ok('a second in time sells the lot', !g.done.length && g.pot - q >= Math.round(g.debt * D.LADDER[2]));
  const h = new Run({ seed: 33 }); h.play(); h.done = ['teeth', 'horns', 'lungs', 'eyes']; h.goals.chain = 39; h.toward('chain', 5); ok('the fifth wakes the heart, with twelve balls', !!h.heart && h.table.L.heart.on && h.spat.length === D.SLAY.out); const w = h.pot; for (let i = 0; i < D.SLAY.hp; i++) h.beat(null, { x: 0, y: 59 }); ok('sixty hits kill it, for more than the debt', !h.heart && h.pot - w > h.debt && h.phase === 'game');
  const m = new Run({ seed: 34 }); m.play(); m.done = ['teeth', 'horns', 'lungs', 'eyes', 'chain']; m.slay(); m.heart.t = 0.01; m.update(1 / 60); ok('too slow, and one part heals', !m.heart && m.done.length === 4 && !m.table.L.heart.on);
}
{ // four more, out of your own tray
  const r = new Run({ seed: 4 }); r.play(); r.pot = 1000; empty(r); r.update(1 / 60); const p = r.price; ok('out of balls, it offers four more', r.phase === 'raise' && p === Math.round(r.debt * D.RAISE.price)); r.raise(); ok('for part of the tray', r.phase === 'play' && r.mag === 4 && r.pot === 1000 - p); empty(r); r.update(1 / 60); ok('and twice that the next time', r.price === p * 2); r.cash(); ok('or you keep it', r.phase === 'tally' && r.bank >= 1000 - p);
}
{ // the eyes
  const r = new Run({ seed: 11 }); r.play(); r.fire(0.6); r.table.balls[0].lane = false; r.matched('gem'); ok('gems split every ball', r.table.balls.length === 2); r.pot = 100; r.matched('skull'); ok('skulls take half', r.pot === 50); r.matched('eye'); ok('eyes lock a ball', r.held === 1); r.matched('sword'); ok('swords are the big one', r.multi && r.spat.length === 12 && r.feverT > 0);
}
{ // the balls
  const r = new Run({ seed: 2 }), t = r.table; r.play(); const T1 = r.table; T1.balls.length = 0; const pay = kind => { T1.balls.length = 0; const b = T1.ball(0, 30, 0, 0, { kind, worth: D.BALLS[kind].worth }), p = r.pot; r.pay('x', 10, b, Math.random() * 20, 40); return r.pot - p; };
  ok('gold pays three, glass six, lead two', pay('steel') === 10 && pay('gold') === 30 && pay('glass') === 60 && pay('lead') === 20); const g = T1.ball(5, 30, 0, 0, { kind: 'glass', worth: 6 }); for (let i = 0; i < 30; i++) r.pay('x', 1, g, 0, 0); ok('glass breaks on the thirtieth', g.broken);
}
for (const G of GAMES) { let bad = 0, sum = 0; for (let i = 0; i < 6; i++) { const g = new G(makeRng(i + 1), G.title === 'THE DROP' ? 600 : 6), k = { bad: 0.4, rnd: makeRng(i + 9).next }; let f = 0; for (; !g.over && f < 60 * 80; f++) { g.update(1 / 60, HAND[G.title](g, k)); g.drain(); if (g.balls.some(b => !Number.isFinite(b.x + b.y))) bad++; } if (!g.over) bad++; sum += g.won; } ok(`${G.title} always ends and always pays (${Math.round(sum / 6)} on average)`, !bad && sum > 0); }
{ // the plan of every table says what the rules do
  const { PLANS, map, SKILL } = await import('../js/maps.js'); ok('seven plans, five goals each, one of every kind', PLANS.length === 7 && PLANS.every((p, i) => p.name === D.TABLES[i].name && p.goals.length === 5 && new Set(p.goals.map(g => g[1])).size === 5 && p.goals.every(g => SKILL[g[1]]) && map(i).startsWith('<svg') && !/NaN|undefined/.test(map(i))));
  ok('and the built one names the same goals', PLANS[0].goals.every(([n]) => D.GOALS[0].some(g => g.name === n)));
}
{ // saved between rounds
  const r = new Run({ seed: 21 }), g = makeRng(2); r.tickets = 30; shop(r, 'some', g.next); r.bank = 77; const s = JSON.parse(JSON.stringify(r.save())), t = new Run({ save: s }); ok('a run comes back as it was', t.bank === 77 && t.charms.join() === r.charms.join() && t.tickets === r.tickets && t.offer.join() === r.offer.join() && t.rollCost === r.rollCost); r.tickets = t.tickets = 40; r.roll(); t.roll(); ok('and the shop has not been shaken for free', r.offer.join() === t.offer.join()); r.drain(); t.drain(); r.play(); t.play(); const a = play(r, { miss: 0.1, rnd: makeRng(4).next }).length, b = play(t, { miss: 0.1, rnd: makeRng(4).next }).length; ok('down to the bounce', a === b && r.pot === t.pot, `${r.pot} ${t.pot}`);
}
{ // words and files
  const text = JSON.stringify([D.CHARMS, D.DEALS, D.RULES, D.VAULTS, D.SYMBOLS, D.TABLES, D.BALLS]); ok('nothing says undefined', !/undefined|NaN/.test(text)); ok('every charm fits its row', Object.values(D.CHARMS).every(c => c.text.length <= 72 && c.name.length <= 16), Object.values(D.CHARMS).filter(c => c.text.length > 72 || c.name.length > 16).map(c => c.name).join());
  const art = readFileSync(new URL('../js/art.js', import.meta.url), 'utf8'); ok('every charm has a picture', Object.keys(D.CHARMS).every(k => new RegExp(`\\b${k}:`).test(art)));
  const v = new Set(); for (const f of readdirSync(new URL('../js/', import.meta.url))) for (const m of readFileSync(new URL('../js/' + f, import.meta.url), 'utf8').matchAll(/from '(\.\/[^']+)'/g)) v.add(m[1].split('?')[1] ?? 'none'); ok('one version on every import', v.size === 1, [...v].join());
}
console.log(`\n${n - bad} ok, ${bad} failed`); process.exit(bad ? 1 : 0);
