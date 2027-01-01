// Lipquids' rules, in bare Node: node lipquids/test/run.mjs [--bots]
// (the two halves, --ways and --rules, run side by side)
import { spawn } from 'node:child_process';
import { createRun, step, copy, drinkOf, PHRASES, LANE_X, TOP, GAP } from '../js/run.js';
let bad = 0; const ok = (c, m, more = '') => { if (!c) bad++; console.log(`${c ? 'ok  ' : 'FAIL'}  ${m}${more ? '  ' + more : ''}`); };
const DT = 1 / 60, ACTS = [{}, { left: 1 }, { right: 1 }, { up: 1 }, { down: 1 }];

// somebody who looks ahead: tries each move, lets it play out with a second one, keeps the best
function look(R, secs, greedy) {
  let best = -1e9, act = ACTS[0]; const worth = r => (r.over ? -1e5 : 0) - r.hits * 4000 + (greedy ? r.gap * 300 : 0) + greedy * (r.score * .25 + r.glass.length * 500 + r.pts * r.n * r.mult * .2);
  for (const a of ACTS) for (const b of ACTS) for (const when of [.18, .42]) {
    if (b === ACTS[0] && when > .2) continue;
    const c = copy(R); step(c, DT, a); let v = 0; const n = Math.round(secs / .033);
    for (let i = 1; i < n; i++) { step(c, .033, i === Math.round(when / .033) ? b : ACTS[0]); if (c.over) break; }
    v = worth(c) - (a === ACTS[0] ? 0 : 6) - (b === ACTS[0] ? 0 : 3); if (v > best) { best = v; act = a; }
  }
  return act;
}
export const BOTS = {
  idle: () => ACTS[0],
  masher: (R, i, r) => i % 6 ? ACTS[0] : ACTS[1 + ((r() * 4) | 0)],
  hopper: (R, i) => R.ground ? ACTS[3] : ACTS[0],
  diver: (R, i) => i % 4 ? ACTS[0] : ACTS[4],
  careful: (R, i) => i % 7 ? ACTS[0] : look(R, .95, 0),        // only wants not to be hit, and picks up what is in the way
  player: (R, i) => i % 7 ? ACTS[0] : look(R, 1.0, 1),          // goes for the glass
};
for (const [n, gap, slip] of [['novice', 17, .3], ['human', 13, .14], ['handy', 10, .05]]) BOTS[n] = (R, i, r) => { if (i % gap) return ACTS[0]; const q = r(); return q < slip * .4 ? ACTS[1 + ((r() * 4) | 0)] : q < slip ? ACTS[0] : look(R, .85, .6); };
export function play(bot, seed, max = 180, tally = null) {
  const R = createRun(seed); let s = seed * 7919 + 1; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; const drinks = {};
  for (let i = 0; i < max * 60 && !R.over; i++) { step(R, DT, BOTS[bot](R, i, r)); for (const e of R.events) { if (tally) { if (e.points) tally[e.type] = (tally[e.type] || 0) + e.points; if (e.type === 'bank') tally['x' + Math.min(9, e.n)] = (tally['x' + Math.min(9, e.n)] || 0) + 1; if (e.type === 'trick') tally['t_' + e.how] = (tally['t_' + e.how] || 0) + 1; if (e.type === 'spill' || e.type === 'house') tally['n_' + (e.why || 'house')] = (tally['n_' + (e.why || 'house')] || 0) + 1; } if (e.type === 'drink') drinks[e.drink] = (drinks[e.drink] || 0) + 1; } }
  return { t: R.t, score: Math.round(R.score), hits: R.hits, drinks, counts: R.counts, n: R.drinks };
}
const med = a => a.sort((x, y) => x - y)[a.length >> 1];
const ARGS = process.argv, HALF = ARGS.includes('--ways') ? 'ways' : ARGS.includes('--rules') ? 'rules' : '';
if (import.meta.url.endsWith('run.mjs')) HALF || ARGS.includes('--bots') ? main() : both();        // imported with a ?query it is only the bots

async function both() {
  const out = await Promise.all(['--rules', '--ways'].map(h => new Promise(done => { let t = ''; const c = spawn(process.execPath, [ARGS[1], h], { stdio: ['ignore', 'pipe', 'inherit'] }); c.stdout.on('data', d => t += d); c.on('close', code => done([t, code])); })));
  for (const [t] of out) process.stdout.write(t); process.exit(out.some(o => o[1]) ? 1 : 0);
}
function main() {

if (process.argv.includes('--bots')) {
  const only = process.argv[3]; for (const b of only ? only.split(',') : Object.keys(BOTS)) { const n = +process.argv[4] || (['idle', 'masher', 'hopper', 'diver'].includes(b) ? 40 : 12), rs = Array.from({ length: n }, (_, i) => play(b, i + 1, +process.argv[5] || 150)); const sum = {}, c = {}; for (const r of rs) { for (const k in r.drinks) sum[k] = (sum[k] || 0) + r.drinks[k]; for (const k in r.counts) c[k] = (c[k] || 0) + r.counts[k]; }
    console.log(b.padEnd(8), 'lasts', med(rs.map(r => r.t)).toFixed(0) + 's', ' score', med(rs.map(r => r.score)), ' per min', Math.round(rs.reduce((a, r) => a + r.score, 0) / rs.reduce((a, r) => a + r.t, 0) * 60), ' drinks', JSON.stringify(sum), ' hits', JSON.stringify(c)); }
  process.exit();
}

// every phrase, both ways round, slow and at full speed: there is a way through without a scratch
function through(id, speedT, seed) {
  const R = createRun(seed, id); R.t = speedT; R.gap = GAP; R.safe = 0; R.things.length = 0; R.next = 30; R.bag = []; step(R, DT); const end = R.next === 30 ? 60 : null;
  const len = PHRASES.find(p => p.id === id).len, k = 1 + (R.v / 13.5 - 1) * .86, stop = 30 + len * k; R.things = R.things.filter(t => t.at < stop + 1);
  // a beam of states: keep the clean ones, spread over lane and height
  let set = [R]; const key = r => `${r.lane}|${r.x.toFixed(0)}|${(r.y * 2).toFixed(0)}|${Math.sign(r.vy)}|${r.ground}|${(r.dive * 5) | 0}`;
  while (set.length) { const next = new Map(); for (const r of set) for (const a of ACTS) { const c = copy(r); c.gap = GAP; step(c, DT, a); for (let i = 0; i < 5 && !c.hits; i++) step(c, DT); if (c.hits) continue; if (c.s > stop) return true; const q = key(c); if (!next.has(q)) next.set(q, c); } set = [...next.values()].slice(0, 90); }
  return false;
}
if (HALF === 'ways') { for (const p of PHRASES) { const r = [[0, 1], [0, 4], [100, 1], [100, 4]].map(([t, s]) => through(p.id, t, s)); ok(r.every(Boolean), `there is a clean way through "${p.id}"`, r.every(Boolean) ? '' : r.join(' ')); } console.log(bad ? `\n${bad} FAILED` : 'every stretch can be ridden clean'); process.exit(bad ? 1 : 0); }

// the three heights
{ const R = createRun(1); R.things.length = 0; R.next = 1e9; let top = 0, low = 0; step(R, DT, { up: 1 }); for (let i = 0; i < 60; i++) { step(R, DT); top = Math.max(top, R.y); } ok(top > TOP + .4 && top < 3 && R.ground, 'a jump clears a bottle and comes down inside a second', top.toFixed(2)); step(R, DT, { down: 1 }); for (let i = 0; i < 20; i++) { step(R, DT); low = Math.min(low, R.y); } ok(low < -.95, 'down goes under the liquid', low.toFixed(2)); for (let i = 0; i < 60; i++) step(R, DT); ok(Math.abs(R.y) < .05, 'and he comes back up by himself'); }
const one = (kind, act, when, more = {}) => { const R = createRun(1); R.things.length = 0; R.next = 1e9; R.safe = 0; R.things.push({ id: 9, kind, lane: 0, at: 20, y: 0, len: kind === 'bottle' ? 9 : .7, ...more }); let ev = []; for (let i = 0; i < 160; i++) { step(R, DT, R.s > when && !R.did ? (R.did = 1, act) : {}); ev.push(...R.events.map(e => e.type)); } return { R, ev }; };
ok(one('spike', { down: 1 }, 17).R.hits === 1 && one('spike', { up: 1 }, 15).R.hits === 0, 'broken glass: jump it, never dive it');
ok(one('beam', { up: 1 }, 15).R.hits === 1 && one('beam', { down: 1 }, 17).R.hits === 0, 'a straw: dive it, never jump it');
ok(one('grime', { down: 1 }, 17).R.hits === 0 && one('grime', { up: 1 }, 11).ev.includes('stomp'), 'grime: under it, or land on it');
ok(one('bottle', {}, 1, { ramp: 1 }).R.hits === 0 && one('bottle', {}, 1).R.hits === 1 && one('bottle', { up: 1 }, 16).R.hits === 0, 'a bottle: up the ramp, jump on, or bang');
// the glass
ok(drinkOf([0, 0, 0]) === 'mojito' && drinkOf([1, 1, 1]) === 'cosmo' && drinkOf([2, 2, 2]) === 'lagoon' && drinkOf([2, 0, 1]) === 'house' && drinkOf([2, 0, 2]) === 'shot', 'three alike, one of each, or just a shot');
// frame rate
{ const run = dt => { const R = createRun(3); let j = 0; for (let k = 0; k < 40 / (1 / 30) && !R.over; k++) { const a = k % 23 === 0 ? ACTS[1 + (k / 23 | 0) % 4] : {}; for (let q = 0; q < Math.round(1 / 30 / dt); q++) step(R, dt, q ? {} : a); } return R; }; const a = run(1 / 30), b = run(1 / 120); ok(Math.abs(a.t - b.t) < 1.5 && Math.abs(a.hits - b.hits) <= 1, 'the same presses at 30 and at 120 frames a second end the same', `${a.t.toFixed(1)}s/${a.hits} ${b.t.toFixed(1)}s/${b.hits}`); }
// what habits are worth
{ const go = (b, n, max) => { const r = Array.from({ length: n }, (_, i) => play(b, i + 1, max)); return { t: med(r.map(x => x.t)), s: med(r.map(x => x.score)) }; }; const idle = go('idle', 30), mash = go('masher', 30), hop = go('hopper', 30), dive = go('diver', 30), safe = go('careful', 5, 75), pro = go('player', 5, 75);
  ok(idle.t < 14, 'doing nothing is caught quickly', `${idle.t.toFixed(0)}s`); ok(Math.max(mash.t, hop.t, dive.t) < 45, 'so is hammering one thing', `mash ${mash.t.toFixed(0)} hop ${hop.t.toFixed(0)} dive ${dive.t.toFixed(0)}`);
  ok(pro.t >= 74, 'somebody good is still riding after seventy-five seconds', `${pro.t.toFixed(0)}s`); ok(pro.s > 12 * Math.max(idle.s, mash.s, hop.s, dive.s), 'and playing well pays far more', `${pro.s} against ${Math.max(idle.s, mash.s, hop.s, dive.s)}`); ok(pro.s > 1.5 * safe.s, 'going for the glass beats only staying safe', `${pro.s} against ${safe.s} (${safe.t.toFixed(0)}s)`); }
// tricks, and the line they add up to
{
  const go = (R, s, inp = () => ({})) => { const ev = []; for (let i = 0; i < s * 60; i++) { step(R, DT, inp(R, i)); ev.push(...R.events.map(e => ({ ...e }))); } return ev; }, bare = c => { const R = createRun(1, 'hello'); R.next = 1e5; R.things = c.flatMap(([at, kind, lanes, len], i) => lanes.map(lane => ({ id: 900 + i * 3 + lane, kind, lane, at, len }))); return R; };
  const once = (...at) => (R, i) => ({ up: at.includes(i) });
  let e = go(bare([]), 1.5, once(2, 10)); ok(e.some(x => x.type === 'trick' && x.how === 'flip') && e.some(x => x.type === 'bank' && x.n === 1), 'jump again in the air: a flip, banked on the way down');
  e = go(bare([]), 1.5, once(2, 24)); ok(!e.some(x => x.type === 'bank') && !e.some(x => x.type === 'trick'), 'too late for a flip and it is not one');
  const rail = bare([[14, 'rail', [-1, 0, 1], 30]]); let on = 0; e = go(rail, 6, R => { const t = R.things.find(q => q.kind === 'rail' && q.lane === R.lane && q.at + q.len > R.s); if (R.rail) on++; return { up: R.ground && !R.rail && t && t.at - R.s < 5 && t.at > R.s - 3 }; });
  ok(on > 60 && e.some(x => x.how === 'rail'), 'jump and come down on a rail, and he rides it', (on / 60).toFixed(1) + 's'); ok(!e.some(x => x.type === 'hit'), 'and under a rail or on one, nothing hurts');
  e = go(bare([[14, 'rail', [-1, 0, 1], 60]]), 5, (R, i) => ({ up: R.ground && R.s > 34 || R.ground && R.things.some(t => t.kind === 'rail' && t.lane === R.lane && t.at - R.s < 4 && t.at > R.s) })); const rides = e.filter(x => x.type === 'trick' && x.how === 'rail').length, lands = e.filter(x => x.type === 'grind').length; ok(lands > rides && rides <= 2, 'hopping on and off one rail counts once', `${lands} landings, ${rides} counted`);
  const R = bare([]); R.n = 3; R.pts = 200; R.ground = false; R.y = 1; R.vy = -3; const was = R.score; e = go(R, .3); ok(e.some(x => x.type === 'bank' && x.points === 600) && R.score >= was + 600, 'three tricks on the liquid: the points times three');
  e = go(bare([[14, 'rail', [-1, 0, 1], 60], [36, 'peg', [-1, 0, 1]]]), 5, R => { if (R.rail && R.n === 1) R.n = 3; return { up: R.ground && !R.rail && R.s > 9 && R.s < 20 }; }); ok(e.some(x => x.type === 'spill' && x.why === 'hit' && x.n > 1) && e.some(x => x.type === 'hit'), 'riding a rail into a clip: a knock, and the line is spilled');
  const P = createRun(3, null); P.gap = 3; const seen = new Set(); for (let i = 0; i < 60 * 140; i++) { P.gap = 3; P.over = false; step(P, DT, {}); seen.add(P.place); } ok([0, 1, 2, 3, 4, 5].every(k => seen.has(k)), 'the night goes through all five places and round again', P.place);
}
console.log(bad ? `\n${bad} FAILED` : '\nall good'); process.exit(bad ? 1 : 0);
}
