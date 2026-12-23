// node lipquids/xmas/test/rules.mjs   The level itself, in bare node.
import { createLevel, bot, ROUNDS, DRINKS, LEVEL_SECONDS } from '../js/rules.js';
let bad = 0; const ok = (n, c, more = '') => { if (!c) bad++; console.log(c ? '  ok  ' : '  FAIL', n, more); };
const STEP = 1 / 60;
function run(seed, play) {
  const L = createLevel({ seed }); L.start('ari'); const seen = {}, per = {}, kinds = new Set(), log = []; let t = 0, worst = 0, high = [];
  while (L.L.end < 6 && t < 400) {
    const b = play(L); if (b.jump) L.jump(); L.step(STEP, b.input); const S = L.state(STEP); t += STEP;
    for (const th of S.things) { kinds.add(th.kind); if (!th.counted && DRINKS.includes(th.kind)) { th.counted = 1; per[S.wave] = (per[S.wave] || 0) + 1; } }
    for (const e of S.events) { seen[e.type] = (seen[e.type] || 0) + 1; if (e.type === 'toast' || e.type === 'end') high.push([S.wave, +S.woozy.toFixed(2)]); }
    log.push(S.player.lane.toFixed(4)); worst = Math.max(worst, Math.abs(S.player.lane - 4));
  }
  return { t, L: L.L, seen, per, kinds, high, log: log.join() };
}
const good = run(11, bot), idle = run(11, () => ({ input: 0, jump: false })), again = run(11, bot);
const long = good.t - 6;
ok('it lasts two to three minutes', long > 125 && long < 180, long.toFixed(1) + ' s to the end');
ok('and knows how long it is', Math.abs(long - LEVEL_SECONDS) < 4, LEVEL_SECONDS.toFixed(1));
ok('doing nothing gets to the end too', idle.L.mode === 'end', (idle.t - 6).toFixed(1));
ok('the same seed is the same level', good.log === again.log && good.L.score === again.L.score);
ok('five toasts, five clinks, one end', good.seen.toast === 5 && good.seen.clink === 5 && good.seen.end === 1);
const pr = [1, 2, 3, 4, 5].map(n => good.per[n] / (ROUNDS[n - 1].len + 3)), late = good.per[6] / ROUNDS[5].len;
ok('more and more drinks', pr.every((v, i) => !i || v > pr[i - 1] * 0.98) && pr[4] > pr[0] * 1.6 && late > pr[0] * 1.6, pr.concat(late).map(v => v.toFixed(1)).join(' ') + ' a second');
ok('further gone every round', good.high.every((h, i) => !i || h[1] >= good.high[i - 1][1] - 0.02) && good.high[0][1] < 0.2 && good.high.at(-1)[1] > 0.85, JSON.stringify(good.high));
ok('every kind turns up', [...DRINKS, 'water', 'boost', 'crawler', 'spike', 'dart'].every(k => good.kinds.has(k)), [...good.kinds].join(' '));
ok('playing well beats sitting there', good.L.score > idle.L.score * 2, `${good.L.score} to ${idle.L.score}, ${good.L.drinks} drinks to ${idle.L.drinks}`);
const many = [3, 77, 1234, 98765].map(s => run(s, bot));
ok('a decent player is seldom hit', many.every(r => (r.seen.hurt || 0) <= 14), many.map(r => r.seen.hurt || 0).join());
ok('other nights are as long', many.every(r => r.t > 130 && r.t < 185), many.map(r => (r.t - 6) | 0).join());
{ const L = createLevel({ seed: 5 }); L.start('markus'); L.debug.round(5); let drift = 0; for (let i = 0; i < 600; i++) { L.step(STEP, L.player.lane < 4 ? 0.6 : -0.6); drift = Math.max(drift, Math.abs(L.player.lane - 4)); } ok('you can hold a line when they are far gone', drift < 1.2, drift.toFixed(2)); }
{ const L = createLevel(); L.start(); for (let i = 0; i < 60; i++) L.step(STEP); ok('events are handed over once', L.state(STEP).events.length > 0 && L.state(STEP).events.length === 0); }
// how it plays, for more than one kind of player
const nights = [11, 3, 77, 42, 512, 9001];
{ // never an empty river: the wait for the next thing, from the end of a toast or from the last thing
  let worst = 0; for (const seed of nights) { const L = createLevel({ seed }), met = new Set(); L.start('ari'); let since = 0;
    while (L.L.end < .1) { const b = bot(L); if (b.jump) L.jump(); L.step(STEP, b.input); const S = L.state(STEP); since += STEP; if (S.mode !== 'play' || S.surge || L.flight) { since = 0; continue; } for (const th of S.things) if (th.depth > .8 && !met.has(th.id)) { met.add(th.id); worst = Math.max(worst, since); since = 0; } } }
  ok('something is always coming', worst < 1.9, `longest wait ${worst.toFixed(1)} s`); }
{ // no jumping, only looking 1.2 s ahead: everything that hurts can be steered round
  const steer = l => { if (l.L.mode !== 'play' || l.flight) return { input: 0 }; const v = ROUNDS[l.L.round - 1].speed, me = l.player.lane; let best = me, low = 1e9;
    for (let c = 0; c <= 8; c += .25) { let cost = Math.abs(c - me) * .5; for (const x of l.things) { if (x.kind !== 'crawler' && x.kind !== 'spike') continue; const eta = (.88 - x.depth) / v; if (eta < -.1 || eta > 1.2) continue; if (Math.abs(x.lane - c) < .85) cost += 20 * (1.5 - eta / 1.2); else if (Math.abs(me - c) > .3 && eta < Math.abs(x.lane - me) / 6.5 + .1 && (x.lane - me) * (x.lane - c) < 0) cost += 12; } if (cost < low) { low = cost; best = c; } }
    return { input: Math.max(-1, Math.min(1, (best - me) * 2.5)) }; };
  const hits = nights.map(s => run(s * 37, steer).seen.hurt || 0); ok('steering alone gets you round everything', hits.reduce((a, b) => a + b) <= 2, hits.join()); }
{ // the same bot, a fifth of a second late and wandering
  const late = () => { const q = []; let n = 0; return l => { const b = bot(l); q.push(b); n++; const d = q.length > 12 ? q.shift() : { input: 0 }; return n % 600 < 60 ? { input: Math.sin(n / 9) * .6 } : d; }; };
  const avg = nights.map(s => run(s, late())), sum = f => avg.reduce((a, r) => a + f(r), 0) / avg.length, best = nights.map(s => run(s, bot)).reduce((a, r) => a + r.L.score, 0) / nights.length;
  ok('a slower hand has a good night too, and room to do better', sum(r => r.L.score) > best * .3 && sum(r => r.L.score) < best * .85, `${(sum(r => r.L.score) / 1000) | 0}k to ${(best / 1000) | 0}k, ${sum(r => r.seen.hurt || 0).toFixed(1)} hits`); }
{ // the chain: a missed drink costs half of it, a knock costs all of it
  const L = createLevel({ seed: 11 }); L.start('ari'); let was = 0, half = 0, none = 0, misses = 0, knocks = 0, t = 0;
  while (t < 160 && L.L.end < .1) { const b = t % 9 < 6 ? bot(L) : { input: 0, jump: false }; if (b.jump) L.jump(); L.step(STEP, b.input); t += STEP; const e = L.state(STEP).events, only = e.length === 1;
    if (only && e[0].type === 'miss') { misses++; if (L.L.combo === was >> 1) half++; } if (only && e[0].type === 'hurt') { knocks++; if (L.L.combo === 0) none++; } was = L.L.combo; }
  ok('a missed drink costs half the chain, a knock all of it', misses > 3 && half === misses && knocks > 0 && none === knocks, `${misses} missed, ${knocks} knocks`); }
{ // a full tank waits for the river
  const L = createLevel({ seed: 11 }); L.start('ari'); L.debug.late(); let kept = null; for (let i = 0; i < 900 && L.L.mode === 'play'; i++) { L.step(STEP); if (L.flight) L.L.suds = 1; } kept = L.L.suds; ok('the flight does not spend a full tank', L.L.mode === 'toast' && kept === 1); }
console.log(bad ? `${bad} FAILED` : 'all rules checks passed'); process.exit(bad ? 1 : 0);
