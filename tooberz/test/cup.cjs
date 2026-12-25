// Float Cup in a browser. Use the actual keyboard, touch and scoring paths.
// node test/cup.cjs [--webgl]
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');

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
    await p.goto('http://localhost/Sharez/tooberz/index.html?seed=11' + (webgl ? '' : '&graphics=compatible'));
    const mode = m => p.waitForFunction(m => window.__tz?.mode === m, m);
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
    await press('Space'); await press('Enter'); await press('KeyR'); await press('KeyR'); await press('KeyR');      // past Last one afloat and the World Tour
    assert.equal(await p.locator('[data-act=cup]').getAttribute('aria-pressed'), 'true');
    assert.equal(await p.locator('#cup-route li').count(), 3);
    await p.locator('#count').click();
    await heat(1, 'dam-break', [0, 0, 0, 0]);
    await finish([0, 1, 2, 3]);
    await p.evaluate(() => __tz.debug.results()); // redisplaying scores cannot add them twice
    await press('Space');
    await heat(2, 'classic', [8, 5, 4, 3]);
    await press('Escape'); await mode('pause'); await press('KeyR');
    await heat(2, 'classic', [8, 5, 4, 3]);
    assert(await p.evaluate(() => !document.body.classList.contains('couch') && !__tz.view.panes?.on));    // the cup's rivers keep their own camera
    await finish([1, 2, 0, 3]);
    await p.locator('#rematch').click();
    await heat(3, 'dam-break', [12, 13, 9, 6]);
    await finish([2, 0, 1, 3]);
    assert.match(await p.locator('#res-title').textContent(), /TIE/);
    assert.deepEqual(await p.locator('.cup-leader td:last-child').allTextContents(), ['17', '17', '17']);
    await p.setViewportSize({ width: 360, height: 740 });
    assert(await p.evaluate(() => document.getElementById('results').scrollWidth <= document.getElementById('results').clientWidth));
    await p.locator('#rematch').tap();
    await heat(1, 'dam-break', [0, 0, 0, 0]);
    for (let i = 0; i < 3; i++) {
      if (i) { await press('Space'); await mode('play'); }
      await finish([1, 0, 2]);
    }
    assert.equal(await p.locator('#res-title').textContent(), 'P2 WINS!');
    assert.deepEqual(await p.locator('#res-table td:last-child').allTextContents(), ['24', '15', '12', '0']);
    assert.equal(await p.locator('#res-table tr:last-child td.current').textContent(), 'DNF');
    assert.equal(await p.evaluate(() => localStorage.getItem('tooberzBestTime')), null);
    assert.equal(await p.evaluate(() => localStorage.getItem('tooberzBestTime:canyon')), null);
    await press('KeyQ'); assert.equal(await p.evaluate(() => __tz.mode), 'results');      // Q is HOP: it never leaves anything
    await press('Escape'); await mode('lobby');
    await p.locator('[data-act=classic]').tap();
    await p.waitForFunction(() => __tz.R.id === 'canyon');    // back to the couch, and to the river the couch had picked
    await p.locator('#count').tap(); await mode('play');
    // back in the canyon with friends: close cameras again (Compatible 3D has only the one)
    assert.equal(await p.evaluate(() => document.body.classList.contains('couch')), webgl);
    assert.equal(await p.locator('.cup-score').count(), 0);
    // THE WORLD TOUR: the same table over all of its rivers, in order, on the water you picked
    await press('Escape'); await mode('pause'); await p.locator('[data-act=lobby]:visible').click(); await mode('lobby');
    await p.locator('[data-act=tour]').tap(); await press('KeyV');
    const stops = await p.locator('#cup-route li').allTextContents(); assert.equal(stops.length, 7);
    await p.locator('#count').tap();
    const TOUR = ['kalja-kellunta', 'dinosaur-valley', 'the-nile', 'vang-vieng', 'west-coast', 'flooded-town', 'the-big-falls'], n = await p.evaluate(() => __tz.sim.tubers.length);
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
    await p.locator('#rematch').tap(); await p.waitForFunction(() => __tz.mode === 'play' && __tz.R.id === 'kalja-kellunta');
    assert.equal(await p.evaluate(() => parseInt(document.querySelector('.cup-score').textContent)), 0);
    assert.deepEqual(errors, []);
    console.log('World Tour: seven stops in order, points carried, the picked water kept, a champion and a new tour passed.');
    console.log('Float Cup: two complete series, both rivers, points, restart, tie, DNF, rematch and return to couch passed.');
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
