// THE SOUNDS OF THINGS (v35): every one is made and measured, and every event of the game asks for some that exist.
import { readFileSync, readdirSync } from 'fs'; import { load, suite } from './_game.mjs';
const { SOUNDS, TAKES, takesOf, make } = await load('foley'), { cues, HEARD } = await load('cues'), { Ease, LADDER } = await load('ease');
const { ok, part, end } = suite('foley'), RATE = 32000;
await part('waves', () => {
  let ms = 0; const bad = [], seen = new Map(); for (const n of SOUNDS) for (let k = 0; k < takesOf(n); k++) { const t = performance.now(), w = make(n, k, RATE); ms += performance.now() - t; let pk = 0, dc = 0; for (const v of w) { if (!Number.isFinite(v)) { bad.push(n); break; } pk = Math.max(pk, Math.abs(v)); dc += v; } if (pk < .85 || pk > .92 || Math.abs(dc / w.length) > .01) bad.push(`${n}${k} ${pk.toFixed(2)}`); if (n !== 'hose' && Math.abs(w.at(-1)) > .01) bad.push(n + ' ends in a click'); seen.set(n + k, w); }
  ok(!bad.length, `${seen.size} waves, all as loud as each other, no clicks, no NaN ${bad}`); ok(ms < 4000, `made in ${ms.toFixed(0)} ms, a few at a time`);
  const a = seen.get('splash0'), b = seen.get('splash1'); ok(TAKES > 1 && a.some((v, i) => Math.abs(v - (b[i] || 0)) > .1), 'two splashes are not the same splash'); ok(make('thump', 0, RATE).every((v, i) => v === seen.get('thump0')[i]), 'and the same one is the same every time');
  const h = seen.get('hose0'); ok(Math.abs(h[0] - h.at(-1)) < .5, 'the hose goes round');
});
await part('cues', () => {
  const src = readdirSync(new URL('../js/', import.meta.url)).filter(f => f.endsWith('.js')).map(f => readFileSync(new URL('../js/' + f, import.meta.url), 'utf8')).join('\n'), kinds = [...new Set([...src.matchAll(/events\.push\(\{ t: '(\w+)'/g)].map(m => m[1]))];
  const silent = new Set(['piece', 'tippy', 'reel', 'done', 'highside', 'beer']), miss = kinds.filter(k => !HEARD.includes(k) && !silent.has(k)); ok(!miss.length, `every event has a sound or is known to have none ${miss}`);
  const odd = []; for (const t of HEARD) for (const o of [{}, { kind: 'paddle', hit: true }, { kind: 'squirt' }, { kind: 'plunger', from: 'river' }, { kind: 'noodle', was: 'horn' }, { what: 'half' }, { what: 'shake' }, { what: 'go' }, { what: 'up', n: 3 }, { what: 'on' }, { what: 'off', good: 1 }, { what: 'bounce', high: 1 }, { what: 'deck' }, { clean: true, n: 5 }, { hard: true, power: 1 }, { slam: 1 }, { big: true }, { why: 'balloon' }, { why: 'crash' }, { why: 'time' }, { place: 1 }, { place: 7 }, { depth: 4, power: 1 }]) { const l = cues({ t, ...o }); let sum = 0; for (const [n, v, r = 1, d = 0] of l) { if (!SOUNDS.includes(n) || !(v > 0 && v <= .7) || !(r > .3 && r < 4) || !(d >= 0 && d < 1.2)) odd.push(`${t}:${n} ${v} ${r} ${d}`); if (d < .05) sum += v; } if (sum > .95) odd.push(`${t} too loud at once (${sum.toFixed(2)})`); }
  ok(!odd.length, `${HEARD.length} events, every cue a real sound at a sane level ${odd.slice(0, 5)}`); ok(cues({ t: 'nothing' }).length === 0, 'and something nobody has heard of is silent');
});
await part('ease', () => {
  const run = (phone, cost, secs = 60) => { const e = new Ease(phone); let t = 0; while (t < secs) { const ms = cost(e.level, t); t += ms / 1000; e.tick(ms); } return e; }, d = [50, 40, 30, 22, 18, 14], p = [40, 31, 22, 17];
  ok(run(false, () => 16.7).level === 0 && run(true, () => 16.7).level === 0, 'a machine that keeps up keeps the whole picture'); ok(run(false, l => d[l]).level === 3, 'a slow one goes down until it keeps up'); ok(run(true, l => p[l]).level === 2, 'so does a phone'); const c = run(false, () => 33.3), q = run(true, () => 33.3); ok(c.level === 0 && c.done && q.level === 0, 'a screen that shows thirty a second gets everything back, and is left alone'); ok(run(false, l => d[l] * 3).level === LADDER.desk.length - 1, 'and the slowest of all gets the plainest'); const e = new Ease(false); for (let i = 0; i < 60; i++) e.tick(i % 20 ? 16 : 200); ok(e.level === 0, 'one hiccup is nothing');
  const f = run(false, (l, t) => t > 10 && t < 13 ? 40 : 16.7); ok(f.level === 1 && f.begin() && f.level === 0, 'a bad minute is forgiven at the next race');
});
await part('medals', async () => {
  const box = {}; globalThis.localStorage = { getItem: k => box[k] ?? null, setItem: (k, v) => { box[k] = String(v); } }; const M = await load('medals');
  let a = M.award('x', 'white', 3, 7); ok(a.won && a.now === 3 && M.medal('x', 'white') === 3, 'third is bronze'); a = M.award('x', 'white', 5, 7); ok(!a.won && a.now === 3, 'fifth takes nothing away'); a = M.award('x', 'white', 1, 7); ok(a.won && a.was === 3 && M.medal('x', 'white') === 1, 'and first is gold'); a = M.award('x', 'white', 2, 7); ok(!a.won && a.now === 1 && M.verdict(a, 1, 21) === '', 'second after that leaves it gold'); ok(M.award('x', 'lazy', 1, 2) === null, 'against two computers there is none'); ok(M.finest('x', ['lazy', 'white']) === 1 && M.count(['x', 'y'], ['lazy', 'white']) === 1, 'the flag shows the best'); ok(JSON.parse(box['tooberz:medals'])['x:white'] === 1, 'and it is kept'); ok(/Gold medal, up from bronze! 1 of 21/.test(M.verdict({ won: true, was: 3, now: 1 }, 1, 21)), 'in words');
});
end();
