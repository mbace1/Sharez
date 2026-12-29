// node coin-slayer/test/core.mjs : the rules, in bare node.
import { readFileSync, readdirSync } from 'node:fs';
import { Run } from '../js/run.js?v=1';
import { Table, T, buildTable } from '../js/table.js?v=1';
import { makeRng } from '../js/rng.js?v=1';
import * as D from '../js/data.js?v=1';
import { hand, shop } from './bot.mjs';
let n = 0, bad = 0; const ok = (name, c, info = '') => { n++; if (!c) { bad++; console.log('FAIL', name, info); } else console.log('  ok', name); };
const play = (r, o, max = 60 * 400) => { let k = 0; const seen = []; for (; r.phase === 'play' && k < max; k++) { hand(r, o); r.update(1 / 60); seen.push(...r.drain()); } return seen; };

{ // the same run from the same seed
  const go = () => { const r = new Run({ seed: 42 }), g = makeRng(1); shop(r, 'some', g.next); r.play(); const e = play(r, { miss: 0.2, rnd: g.next }); return JSON.stringify([r.pot, r.bank, r.charms, e.length, r.time]); };
  const a = go(), b = go(); ok('one seed, one run', a === b, a + ' ' + b); const r = new Run({ seed: 43 }); r.play(); play(r, { miss: 0.2, rnd: makeRng(1).next }); ok('another seed, another run', r.pot !== JSON.parse(a)[0]);
}
{ // nothing can trap a ball: forty rounds, any charms, every twist
  let stuck = 0, freed = 0, out = 0, long = 0; for (let i = 0; i < 40; i++) { const g = makeRng(i), r = new Run({ seed: 7000 + i }); r.tickets = 60; for (let q = 0; q < 3; q++) { shop(r, 'some', g.next); r.roll(); } r.r = i % 3; r.d = i % 5; r.play(); for (let k = 0; r.phase === 'play' && k < 60 * 400; k++) { hand(r, { miss: 0.2, rnd: g.next }); r.update(1 / 60); for (const e of r.drain()) if (e.t === 'freed') freed++; for (const b of r.table.balls) if (!(b.x > -29 && b.x < 33 && b.y < 97.5)) out++; } if (r.phase === 'play') stuck++; long = Math.max(long, r.time); }
  ok(`every round ends, the longest in ${Math.round(long)} s`, !stuck && long < 240, stuck); ok('no ball needs freeing more than once in forty rounds', freed <= 1, freed); ok('no ball leaves the table', !out, out);
}
{ // the spring: soft falls right, hard goes over
  const land = p => { let l = 0; for (let s = 0; s < 30; s++) { const t = new Table(makeRng(s), {}); t.launch(p, {}); let hi = null; for (let i = 0; i < 240 * 6 && hi === null; i++) { t.step(); for (const e of t.drain()) if (e.t === 'lane') hi = e.id; if (!t.balls.length) break; } l += hi === 0 ? 1 : 0; } return l; };
  ok('a harder shot reaches the left lane more often than a soft one', land(0.86) > land(0.3), `${land(0.86)} ${land(0.3)}`);
}
{ // every gap is wider than a ball or shut
  const L = buildTable({}), nar = []; for (const a of L.pins) for (const b of L.pins) if (a !== b) { const g = Math.hypot(a.x - b.x, a.y - b.y) - a.r - b.r; if (g < T.R * 2 && g > 0) nar.push([a.x, a.y, b.x, b.y, +g.toFixed(2)]); } ok('no two nails almost let a ball through', !nar.length, JSON.stringify(nar.slice(0, 4)));
  for (const p of L.pins) for (const b of L.bumpers) { const g = Math.hypot(p.x - b.x, p.y - b.y) - p.r - b.r; if (g < T.R * 2) nar.push([p.x, p.y, b.x, b.y, g]); } ok('nor a nail and a bumper', !nar.length, JSON.stringify(nar.slice(0, 4)));
}
{ // the shop
  const r = new Run({ seed: 5 }); r.tickets = 50; const id = r.offer.find(Boolean), c = D.CHARMS[id].cost; ok('a charm costs what it says', r.buy(id) && r.tickets === 50 - c && r.has(id)); const t = r.tickets; r.sell(id); ok('and sells for half', r.tickets === t + (c >> 1) && !r.has(id));
  r.tickets = 0; ok('no tickets, no charm', !r.buy(r.offer.find(Boolean)) && !r.charms.length); r.tickets = 500; r.charms = Object.keys(D.CHARMS).slice(0, r.pockets); ok('no pocket, no charm', !r.buy(r.offer.find(Boolean)));
}
{ // the debt
  const r = new Run({ seed: 9 }); const end = () => { r.play(); r.mag = 0; r.queue = 0; r.table.balls.length = 0; for (let k = 0; k < 600 && r.phase === 'play'; k++) r.update(1 / 60); }; end(); ok('a round with nothing left ends', r.phase === 'tally'); r.next(); end(); r.next(); ok('two rounds, still no bill', r.phase === 'shop' && r.r === 2); end(); r.bank = r.debt + 11; r.next(); { const c = new Run({ save: JSON.parse(JSON.stringify(r.save())) }); ok('a caller waits for you to come back', c.phase === 'phone' && c.calls.join() === r.calls.join()); } ok('pay and the phone rings', r.phase === 'phone' && r.bank === 11, `${r.phase} ${r.bank}`); r.deal(r.calls[0]); ok('and you are in the next vault', r.d === 1 && r.r === 0 && r.phase === 'shop');
  r.r = 2; end(); r.bank = r.debt - 1; r.next(); ok('one coin short is short', r.phase === 'dead');
  const f = new Run({ seed: 3 }); f.d = 4; f.r = 2; f.play(); f.mag = 0; f.table.balls.length = 0; for (let k = 0; k < 600 && f.phase === 'play'; k++) f.update(1 / 60); f.bank = 1e6; f.next(); ok('five doors and you are out', f.phase === 'free'); f.goOn(); f.deal(f.calls[0]); ok('or you stay, for more', f.phase === 'shop' && f.debt > D.VAULTS[4].debt * 3, f.debt);
}
{ // the eyes
  const r = new Run({ seed: 11 }); r.play(); r.pot = 100; r.mult = 3; r.matched('gem'); ok('gems double MULT', r.mult === 6); r.matched('skull'); ok('skulls take half', r.pot === 50); r.matched('eye'); ok('eyes open the jaws', r.table.jaws); const q = r.table.balls.length + r.mag; r.matched('sword'); const m = r.mult; for (let i = 0; i < 240; i++) r.update(1 / 60); ok('swords are the jackpot', m === 8 && r.feverT > 0 && r.shots >= 0 && r.table.balls.length + r.mag >= q);
}
{ // saved between rounds
  const r = new Run({ seed: 21 }), g = makeRng(2); r.tickets = 30; shop(r, 'some', g.next); r.bank = 77; const s = JSON.parse(JSON.stringify(r.save())), t = new Run({ save: s }); ok('a run comes back as it was', t.bank === 77 && t.charms.join() === r.charms.join() && t.tickets === r.tickets && t.offer.join() === r.offer.join() && t.rollCost === r.rollCost); r.tickets = t.tickets = 40; r.roll(); t.roll(); ok('and the shop has not been shaken for free', r.offer.join() === t.offer.join()); r.drain(); t.drain(); r.play(); t.play(); const a = play(r, { miss: 0.1, rnd: makeRng(4).next }).length, b = play(t, { miss: 0.1, rnd: makeRng(4).next }).length; ok('down to the bounce', a === b && r.pot === t.pot, `${r.pot} ${t.pot}`);
}
{ // words and files
  const text = JSON.stringify([D.CHARMS, D.DEALS, D.RULES, D.VAULTS, D.SYMBOLS]); ok('nothing says undefined', !/undefined|NaN/.test(text)); ok('every charm fits its row', Object.values(D.CHARMS).every(c => c.text.length <= 72 && c.name.length <= 16), Object.values(D.CHARMS).filter(c => c.text.length > 72 || c.name.length > 16).map(c => c.name).join());
  const art = readFileSync(new URL('../js/art.js', import.meta.url), 'utf8'); ok('every charm has a picture', Object.keys(D.CHARMS).every(k => new RegExp(`\\b${k}:`).test(art)));
  const v = new Set(); for (const f of readdirSync(new URL('../js/', import.meta.url))) for (const m of readFileSync(new URL('../js/' + f, import.meta.url), 'utf8').matchAll(/from '(\.\/[^']+)'/g)) v.add(m[1].split('?')[1] ?? 'none'); ok('one version on every import', v.size === 1, [...v].join());
}
console.log(`\n${n - bad} ok, ${bad} failed`); process.exit(bad ? 1 : 0);
