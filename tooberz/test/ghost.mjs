// YOUR GHOST (js/ghost.js): a run written down and played back. No browser.   node test/ghost.mjs
import { load, suite, Sim, initPhysics } from './_game.mjs';
const { Taking, keep, recall, where, when, nameOf, RATE } = await load('ghost'), { TOUR } = await load('tour'), { ok, end } = suite('ghost');
await initPhysics(); const box = new Map(); globalThis.localStorage = new Proxy({ getItem: k => box.has(k) ? box.get(k) : null, setItem: (k, v) => box.set(k, String(v)), removeItem: k => box.delete(k) }, { ownKeys: () => [...box.keys()], getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) });
const R = TOUR[0].river, go = (seed, write, far = 260) => { const sim = new Sim({ seed, players: [{ bot: true }, { bot: true }], countdown: 0, river: R, rowdy: true }), t = sim.tubers[0], g = new Taking(), saw = []; for (let k = 0; k < 60 * 90 && t.s < far; k++) { sim.step(); if (write) g.see(sim, t); sim.events.length = 0; const p = t.rider.translation(); saw.push([sim.time, -p.z, p.x - R.cx(-p.z), p.y - sim.water.height(p.x, p.z)]); } const time = sim.time; sim.free(); return { g, saw, time }; };
const a = go(3, true), b = go(3, false);
ok(JSON.stringify(a.saw.at(-1)) === JSON.stringify(b.saw.at(-1)), 'writing it down changes nothing in the race');
const run = a.g.done(a.time, R), off = a.saw.map(([t, s, u, h]) => { const q = where(run, t); return Math.hypot(q.s - s, q.u - u, q.h - h); }), worst = Math.max(...off), mean = off.reduce((x, y) => x + y) / off.length;
ok(mean < .12 && worst < 1.6, `played back where you were: ${(mean * 100).toFixed(0)} cm out as a rule, ${worst.toFixed(2)} m at the worst`);
{ let q = where(run, 0), jump = 0; for (let t = 1 / 60; t < a.time; t += 1 / 60) { const n = where(run, t); jump = Math.max(jump, Math.hypot(n.s - q.s, n.u - q.u)); q = n; } ok(jump < .8, `and it goes smoothly: ${jump.toFixed(2)} m in the longest sixtieth of a second`); }
ok([40, 120, 200].every(s => Math.abs(where(run, when(run, s)).s - s) < 1.2) && when(run, 1e4) === run.time && when(run, -50) === 0, 'it knows when it was anywhere');
const text = JSON.stringify(run).length, whole = text / 260 * 640; ok(whole < 16000, `a whole river of it is ${(whole / 1000).toFixed(1)} kB`);
const N = nameOf('vang-vieng', 'white'); ok(recall(N, R) === null, 'no ghost before there has been a race');
ok(keep(N, run, R) && recall(N, R).time === run.time, 'the first run home is the ghost');
ok(!keep(N, { ...run, time: run.time + 1 }, R) && recall(N, R).time === run.time, 'a slower one is not');
ok(keep(N, { ...run, time: run.time - 1 }, R) && recall(N, R).time === run.time - 1, 'a quicker one is');
ok(recall(N, TOUR[1].river) === null, 'a river that has changed its length has no ghost');
for (const junk of ['{', '7', '{"time":3}', '{"time":9,"long":640,"p":["a"]}']) { box.set('tooberz:ghost:x' + junk, junk); ok(recall('x' + junk, R) === null, 'rubbish in the drawer is no ghost: ' + junk); }
keep(nameOf('daily', 'white', '2026-01-01'), run, R); keep(nameOf('daily', 'white', '2026-01-02'), run, R); ok([...box.keys()].filter(k => k.includes('daily')).length === 1, 'one Daily Rush is kept, and that is today\'s');
globalThis.localStorage = { getItem() { throw 1; }, setItem() { throw 1; } }; ok(keep('y', run, R) && recall('y', R), 'with nowhere to keep it, it is there until the tab closes'); ok(RATE === 6, 'six times a second');
end();
