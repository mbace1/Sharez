// node sange/test/sky.cjs [folder for pictures] - three kinds of weather: when each comes, and what each does to a fight.
const assert = require('node:assert/strict'), { launch, open } = require('./kit.cjs'), OUT = process.argv[2];
(async () => {
  const { skyOf, SKIES, STEPS, LENGTH } = await import('../run.js?v=25'); const n = { rain: 0, fog: 0, wind: 0 };
  for (let s = 0; s < 300; s++) { let was = ''; for (let i = 0; i < LENGTH; i++) { const w = skyOf('s' + s, i), id = w ? w.id : ''; if (id) { n[id]++; assert.notEqual(id, was); } was = id; if (!i || i % STEPS === STEPS - 1) assert(!w); } for (const a of [0, 1, 2]) assert([0, 1, 2].some(i => skyOf('s' + s, a * STEPS + i)), 'every act has some'); }
  console.log('in 300 nights: ' + JSON.stringify(n)); assert(Math.min(...Object.values(n)) > Math.max(...Object.values(n)) * .8);
  const b = await launch(); try {
    const p = await open(b, { w: 640, h: 360, query: '?seed=ASH7&skip&graphics=compatible', seed: 'sky', seam: 'window.clearField = clearField; window.T = { SPAWN, run, V3, wound, gawk, skyOf, setWeather, enterStage, sky2: () => raining() };' }); await p.keyboard.press('Enter');
    const R = await p.evaluate(() => { const S = __sange.s, q = S.players[0], out = {}; tick(160); window.quiet = () => { q.mercy = 9; T.run.queue[0] = 'zombie'; T.run.queue.length = 1; T.run.pulse = 1e9; };
      window.mk = (k, x, z, more = {}) => { const e = T.SPAWN[k](x, z); Object.assign(e, { state: 'fight', bound: true, cd: 99, clad: 0, iron: false, guards: false, itch: 99, riseT: 0, hp: 9, maxHp: 9, ...more }); e.pos.set(x, 0, z); return e; }; window.clear = () => { for (const e of [...S.enemies]) e.remove(); S.enemies.length = 0; q.pos.set(0, 0, 0); };
      const hit = e => { const h = e.hp; T.wound(e, 1, q, { mid: new T.V3(0, 1, 1), dirv: new T.V3(0, 0, 1), a: { type: 'cut', ch: 0, done: new Set() } }); return h - e.hp; };
      clear(); T.run.sky = 'rain'; let e = mk('bandit', 0, 3); tick(5, 16, quiet); T.gawk(); tick(12, 16, quiet); out.rain = { stands: e.speedNow < .05, more: hit(e) };
      clear(); T.run.sky = 'fog'; e = mk('bandit', 0, 4, { state: 'lurk', riseT: 9 }); tick(20, 16, quiet); const asleep = e.state === 'lurk'; const f = hit(e); T.run.sky = ''; clear(); e = mk('bandit', 0, 4, { state: 'lurk', riseT: 9 }); tick(20, 16, quiet); out.fog = { asleep, more: f, clear: e.state };
      const drift = (sky, gust) => { clear(); T.run.sky = sky; T.run.gustT = gust; const e = mk('bandit', 2.2, 2.2); e.ai = () => 0; const a = [e.pos.clone(), q.pos.clone()]; tick(260, 16, quiet); return [+e.pos.distanceTo(a[0]).toFixed(2), +q.pos.distanceTo(a[1]).toFixed(2)]; }; out.wind = drift('wind', .1); out.still = drift('', 99);
      return out; });
    console.log(JSON.stringify(R)); assert(R.rain.stands && R.rain.more === 2); assert(R.fog.asleep && R.fog.more === 3 && R.fog.clear === 'fight'); assert(R.wind[0] > .5 && R.wind[1] > .1 && R.wind[1] < R.wind[0] * .6 && R.still[0] < .05, 'the storm takes them further than you');
    // somebody who asked for less motion sees a calmer wind, and fights in the same one; and what the weather was does not follow you into another night
    await p.emulateMedia({ reducedMotion: 'reduce' }); const same = await p.evaluate(() => { clear(); T.run.sky = 'wind'; T.run.gustT = .1; const q = __sange.s.players[0], e = mk('bandit', 2.2, 2.2); e.ai = () => 0; const a = e.pos.clone(); tick(260, 16, quiet); const d = e.pos.distanceTo(a); T.run.sky = 'fog'; clearField(); const sky = T.run.sky; __sange.start({ kind: 'kb' }, 'horde'); tick(160); return { d: +d.toFixed(2), sky }; }); await p.emulateMedia({ reducedMotion: 'no-preference' });
    console.log(JSON.stringify(same)); assert(Math.abs(same.d - R.wind[0]) < .2 && same.d > .5, 'the same storm'); assert.equal(same.sky, '');
    if (OUT) for (const [k, stg] of [['rain'], ['fog'], ['wind'], ['']]) { await p.evaluate(k => { clear(); mk('bandit', 1, 3); mk('ronin', -2, 4); mk('zombie', 3, 6); T.run.sky = k; T.run.gustT = .1; T.setWeather({ rain: { rain: 1, dull: 1, fall: .5 }, fog: { fog: 1, fall: .6 }, wind: { fall: 2.9, dull: .4 } }[k] || {}, true); tick(k === 'wind' ? 130 : 60, 16, quiet); paint(); }, k); await p.screenshot({ path: `${OUT}/w-${k || 'clear'}.png` }); }
    assert.deepEqual(p.errors, []); console.log('ok: rain, fog and storm');
  } finally { await b.close(); }
})().catch(e => { console.error((e.stack || e.message).slice(0, 900)); process.exit(1); });
