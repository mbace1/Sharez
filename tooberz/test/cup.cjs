// Float Night in a browser. Use the actual keyboard, touch and scoring paths.
// node test/cup.cjs [cup tour] [--webgl]      (nothing: both, one after the other)
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');

const only = process.argv.slice(2).filter(a => !a.startsWith('--')), want = k => !only.length || only.includes(k);

(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const p = await b.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true });
    const errors = [];
    p.on('pageerror', e => errors.push(e.message));
    // Keep this test independent of a dev server and of any installed browser cache.
    const root = path.resolve(__dirname, '../..');
    await p.route('**/*', route => {
      const url = new URL(route.request().url());
      const file = path.resolve(root, '.' + url.pathname.slice('/Sharez'.length));
      if (!url.pathname.startsWith('/Sharez/') || !file.startsWith(root + path.sep)) return route.abort();
      return route.fulfill({ path: file });
    });
    const webgl = process.argv.includes('--webgl');
    await p.goto('http://localhost/Sharez/tooberz/index.html?seed=11&course=canyon' + (webgl ? '' : '&graphics=compatible'));
    const mode = m => p.waitForFunction(m => window.__tz?.mode === m && !__tz.busy, m);
    const press = async key => { await p.keyboard.press(key); await p.evaluate(() => new Promise(requestAnimationFrame)); };
    const heat = async (round, river, scores) => {
      await mode('play');
      const info = await p.evaluate(() => ({
        seed: __tz.sim.seed, river: __tz.R.id, seats: __tz.seats,
        scores: [...document.querySelectorAll('.cup-score')].map(e => parseInt(e.textContent)),
        gates: document.querySelectorAll('#gates i').length, drops: __tz.R.DROPS.length
      }));
      assert.equal(info.river, river);
      assert.equal(info.seed, 10 + round);
      assert.equal(info.gates, info.drops);
      assert.deepEqual(info.seats, ['kb1', 'kb2']);
      assert.deepEqual(info.scores, scores);
    };
    const finish = async order => {
      const phase = await p.evaluate(order => {
        const { sim, R, debug } = __tz;
        debug.advance(200);
        // Seat the jointed bodies just across the line, one per tick. The sim
        // still assigns every finish and place. Any omitted rider times out.
        for (const id of order) {
          sim.teleport(sim.tubers[id], R.cx(R.LENGTH) + (id - (sim.tubers.length - 1) / 2) * 1.6, -R.LENGTH - 2);
          debug.advance(1);
        }
        if (order.length < sim.tubers.length) { sim.time = 301; debug.advance(1); }
        return sim.phase;
      }, order);
      assert.equal(phase, 'done');
      await mode('results');
    };
    await mode('lobby');
    assert.equal(!!await p.evaluate(() => __tz.view.compatible), !webgl);
    const menu = require('./_menu.cjs')(p), thumb = require('./_menu.cjs')(p, { tap: true });
    if (want('cup')) {
    await menu.game('cup'); await menu.ready(['Enter']);
    assert.equal(await p.locator('#f-marks span').count(), 5); assert.equal(await p.locator('#f-name').textContent(), 'Float Night');
    // what a night should add up to, kept here by hand from who came where
    const SIX = [8, 5, 4, 3, 2, 1], night = () => p.evaluate(() => __tz.front.host.route());
    let route = await night(), sum = [0, 0, 0, 0, 0, 0], names = [];
    const round = async (n, order, check = true) => {
      if (check) await heat(n, route[n - 1], sum); else await mode('play');
      const name = await p.locator('#twist b').textContent(); names.push(name); assert.match(await p.locator('#twist small').textContent(), new RegExp(`Round ${n} of 5`));
      await finish(order); assert(await p.evaluate(() => document.getElementById('twist').hidden), 'the card goes when they do');
      const got = await p.evaluate(n => __tz.cup.heats[n - 1], n);      // the people somebody put in: one each, which only the game was there to count
      sum = sum.map((v, id) => { const at = order.indexOf(id), place = (at < 0 ? 0 : SIX[at]) * (name === 'Double Points' ? 2 : 1); assert(name === 'Dunk Derby' ? got[id] >= place : got[id] === place, `${name}: ${got}`); return v + got[id]; });
      assert.deepEqual(await p.locator('#res-table td:last-child').allTextContents(), sum.slice().sort((x, y) => y - x).map(String), name);
      const box = await p.evaluate(() => { const r = document.getElementById('results'); return r.scrollWidth <= r.clientWidth; }); assert(box, 'the table fits');
    };
    await menu.hit('f:go');
    await round(1, [0, 1, 2, 3, 4, 5]);
    await p.evaluate(() => __tz.debug.results()); // redisplaying scores cannot add them twice
    await press('Space');
    await mode('play'); await press('Escape'); await mode('pause'); await press('KeyR');      // starting a round again keeps what you had
    await round(2, [1, 2, 0, 3, 5, 4]);
    await p.locator('#rematch').click(); await round(3, [2, 0, 1, 3, 4, 5]);
    await p.setViewportSize({ width: 360, height: 740 });
    await p.locator('#rematch').tap(); await round(4, [1, 0, 2, 3, 4]);                               // one of them never comes home
    await p.locator('#rematch').tap(); await round(5, [1, 0, 2, 3, 4, 5]);
    assert.equal(names.at(-1), 'Double Points'); assert.equal(new Set(names).size, 5);
    const top = Math.max(...sum); assert.match(await p.locator('#res-title').textContent(), sum.filter(v => v === top).length > 1 ? /TIE/ : new RegExp(`P?${sum.indexOf(top) + 1}? ?WINS!`)); assert.match(await p.locator('#rematch').textContent(), /New night/);
    // another night: other rounds, nothing carried over; and a tie is a tie
    await p.locator('#rematch').tap(); await mode('play'); assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll('.cup-score')].map(e => parseInt(e.textContent))), [0, 0, 0, 0, 0, 0]);
    sum = [0, 0, 0, 0, 0, 0]; await round(1, [0, 1, 2, 3, 4, 5], false);
    assert.equal(await p.evaluate(() => localStorage.getItem('tooberzBestTime')), null);
    assert.deepEqual(await p.evaluate(() => Object.keys(localStorage).filter(k => /BestTime|medal/i.test(k))), [], 'a sprint is no record and no medal');
    await press('KeyQ'); assert.equal(await p.evaluate(() => __tz.mode), 'results');      // Q is HOP: it never leaves anything
    await press('Escape'); await menu.at('game');
    await thumb.hit('f:g-classic'); await menu.at('who'); assert.deepEqual(await p.evaluate(() => __tz.seats), ['kb1', 'kb2'], 'a thumb on the menu takes nobody\'s seat and none of its own'); await press('Space'); await press('Enter'); await menu.at('where');
    await p.waitForFunction(() => __tz.R.id === 'canyon');    // back to the couch, and to the river the couch had picked
    await thumb.go();
    // back in the canyon with friends: close cameras again (Compatible 3D has only the one)
    assert.equal(await p.evaluate(() => document.body.classList.contains('couch')), webgl);
    assert.equal(await p.locator('.cup-score').count(), 0);
    await press('Escape'); await mode('pause'); await p.locator('[data-act=lobby]:visible').click(); await menu.at('where');
    console.log('Float Night: five rounds and five twists, points, a round again, somebody who never comes home, the double one, another night and return to couch passed.');
    }
    if (want('tour')) {
    // THE WORLD TOUR: the same table over all of its rivers, in order, on the water you picked
    await menu.game('tour'); if (await p.evaluate(() => __tz.seats.length) < 2) await press('Enter'); await press('Space'); await press('Enter'); await menu.at('where'); await press('KeyV');
    assert.match(await p.locator('#f-brief').textContent(), /^8 rivers/);
    await thumb.hit('f:go');
    const TOUR = ['vang-vieng', 'west-coast', 'flooded-town', 'kalja-kellunta', 'dinosaur-valley', 'the-nile', 'venice', 'the-big-falls'], n = await p.evaluate(() => __tz.sim.tubers.length);
    for (const [i, id] of TOUR.entries()) {
      await p.waitForFunction(id => __tz.mode === 'play' && __tz.R.id === id, id, { timeout: 60000 });
      assert.equal(await p.evaluate(() => __tz.R.pace), 'flood');
      assert.equal(await p.evaluate(() => parseInt(document.querySelector('.cup-score').textContent)), 8 * i);
      await finish(Array.from({ length: n }, (_, k) => k));
      assert.match(await p.locator('#res-title').textContent(), i < TOUR.length - 1 ? new RegExp(`STOP ${i + 1} / ${TOUR.length}`) : /WINS!/);
      assert(await p.evaluate(() => document.getElementById('results').scrollWidth <= document.getElementById('results').clientWidth), 'the table fits at ' + id);
      if (i < TOUR.length - 1) await p.locator('#rematch').tap();
    }
    assert.match(await p.locator('#res-team').textContent(), new RegExp(`World Tour champion · ${8 * TOUR.length} points`));
    assert.match(await p.locator('#rematch').textContent(), /New tour/);
    await p.locator('#rematch').tap(); await p.waitForFunction(() => __tz.mode === 'play' && __tz.R.id !== 'the-big-falls', null, { timeout: 60000 });
    const again = await p.evaluate(() => __tz.route()); assert.equal(await p.evaluate(() => __tz.R.id), again[0], 'the new tour starts where it says'); assert.notEqual(again[0], TOUR[0], 'and somewhere else'); assert.equal(again.at(-1), 'the-big-falls'); assert.deepEqual([...again].sort(), [...TOUR].sort());
    assert.equal(await p.evaluate(() => parseInt(document.querySelector('.cup-score').textContent)), 0);
    console.log('World Tour: eight stops in order, points carried, the picked water kept, a champion and a new way round passed.');
    }
    assert.deepEqual(errors, []);
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
