// node missiles-with-love/test/core.mjs — the rules, and whole games played by three hands
import { createGame, step, tap, layout, project, callFor, heartsLeft, TUNE, DAYS } from '../js/sim.js';
let ok = 0, bad = 0; const is = (n, c, i = '') => { c ? ok++ : bad++; console.log(c ? '  ok  ' : '  FAIL', n, c ? '' : i); };
const D = 1 / 60, until = (g, f, s = 60) => { for (let i = 0; i < s * 60; i++) { step(g, D); if (f(g)) return true; } return false; };
const has = (t) => (g) => g.events.some((e) => e.type === t);

{ const g = createGame({ seed: 3 }); step(g, D);
  is('a tap before anything is lost sends nothing', !tap(g, 200, 400) && g.hearts.length === 0);
  is('the first missile is lost over Ladoga', until(g, has('lost')) && Math.hypot(g.missiles[0].x - project(31.5, 60.85)[0], g.missiles[0].y - project(31.5, 60.85)[1]) < 40);
  is('and that is the call', g.called && callFor(0) === 'line');
  is('three hearts and no more', tap(g, 60, 60) && tap(g, 60, 80) && tap(g, 60, 100) && !tap(g, 60, 120) && heartsLeft(g) === 0);
  is('they come back', until(g, (q) => heartsLeft(q) === 3, 5));
  const m = g.missiles[0]; m.shock = 0; g.blooms.push({ x: m.x, y: m.y, r: 44, t: 0.2, own: false, chain: { n: 0 } }); step(g, D);
  is('a bloom loves a missile', g.loved === 1 && g.score === 100); }
{ const g = createGame({ seed: 5 }); until(g, has('lost')); const m = g.missiles[0]; m.shock = 0; g.queue = []; g.saunas[0].up = false;
  for (let i = 1; i < 4; i++) g.missiles.push({ ...m, id: 90 + i, x: m.x - i * 30, kind: 'plain', lost: true, shock: 0 });
  g.blooms.push({ x: m.x + 20, y: m.y, r: 44, t: 0.2, own: false, chain: { n: 0 } }); until(g, (q) => q.loved === 4, 4);
  is('a chain of four pays 100+200+300+400 and builds a sauna', g.score === 1000 && g.saunas[0].up, `${g.score} ${g.loved}`); }
{ const g = createGame({ seed: 2 }); until(g, has('lost')); g.missiles[0].kind = 'back'; const s = g.score; is('a blue one left alone goes home and pays', until(g, has('returned'), 30) && g.score === s + 300 && g.lost === 0); }
{ const g = createGame({ seed: 2 }); until(g, has('lost')); const a = project(26.4, 61.25, 640); layout(g, 640); is('turning the phone keeps the map in step', Math.abs(g.saunas[0].y - a[1]) < 1e-9); }
{ const run = () => { const g = createGame({ seed: 9 }); for (let i = 0; i < 6000; i++) { step(g, D); if (i % 90 === 0) tap(g, 100 + (i % 160), 500); } return [g.score, g.lost, g.day, g.s].join(); }; is('the same seed and taps give the same game', run() === run()); }
is('every day has a line, and the whole sentence comes back every third day', DAYS.length === 7 && [0, 3, 6, 9].every((d) => callFor(d) === 'line') && Array.from({ length: 40 }, (_, d) => callFor(d)).every(Boolean));

// how long does somebody last? `wait` is how long they take between taps, `miss` how far off they are, `see` whether they know the blue ones
function play(seed, { wait, miss, see, camp, H = 780 }) {
  const g = createGame({ seed, H }); let t = 0, r = seed * 7919; const rn = () => ((r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff) - 0.5;
  while (g.state === 'play' && g.t < 900) {
    step(g, D); t -= D; if (!wait || t > 0) continue;
    if (camp) { tap(g, ...camp); t = wait; continue; }
    const list = g.missiles.filter((m) => m.lost && m.shock < 0.4 && m.x < 350 && !(see && m.kind === 'back') && !g.hearts.some((h) => Math.hypot(h.tx - m.x, h.ty - m.y) < 40) && !g.blooms.some((b) => Math.hypot(b.x - m.x, b.y - m.y) < 40));
    if (!list.length) continue;
    list.sort((a, b) => (a.to ? Math.hypot(a.to.x - a.x, a.to.y - a.y) / a.speed : 99) - (b.to ? Math.hypot(b.to.x - b.x, b.to.y - b.y) / b.speed : 99));
    const m = list[0]; tap(g, m.x + Math.cos(m.a) * m.speed * 0.4 + rn() * miss * 2, m.y + Math.sin(m.a) * m.speed * 0.4 + rn() * miss * 2); t = wait;
  }
  return g;
}
// somebody who never aims, and keeps one spot by the lake covered
const camps = [[262, 592], [240, 575], [222, 560], [250, 620], [270, 560], [205, 540]].map((camp) => { const gs = Array.from({ length: 10 }, (_, i) => play(i + 1, { wait: 0.31, camp })); return [camp.join(), gs.map((g) => g.t).sort((a, b) => a - b)[5] | 0]; });
console.log('camping, seconds:', camps.join(' | '));
const mid = (a) => a.sort((x, y) => x - y)[a.length >> 1], table = {};
for (const [name, h] of Object.entries({ asleep: { wait: 0 }, slow: { wait: 1.5, miss: 55, see: false }, fair: { wait: 0.9, miss: 38, see: true }, sharp: { wait: 0.45, miss: 16, see: true } })) {
  const gs = Array.from({ length: 24 }, (_, i) => play(i + 1, h)); table[name] = { day: mid(gs.map((g) => g.day)), secs: Math.round(mid(gs.map((g) => g.t))), score: mid(gs.map((g) => g.score)), over: gs.filter((g) => g.state === 'over').length };
}
console.table(table);
is('nobody at the controls loses in the first days', table.asleep.over === 24 && table.asleep.day <= 4);
is('a slow hand sees past Wednesday', table.slow.day >= 3);
is('a fair hand sees the whole first week', table.fair.day >= 6);
is('better hands last longer', table.sharp.day > table.fair.day && table.fair.day > table.slow.day);
is('the game of a fair hand ends, inside ten minutes', table.fair.over === 24 && table.fair.secs < 600, JSON.stringify(table.fair));
is('covering one spot is no way to play', camps.every((c) => c[1] < table.slow.secs * 0.7), camps.join(' | '));
console.log(`${ok} ok, ${bad} failed`); process.exit(bad ? 1 : 0);
