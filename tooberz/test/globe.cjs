// The map in a browser: open it, go round it, pick, go back, let go of the memory, race where you picked.
// node test/globe.cjs            the map in the lobby
// node test/globe.cjs --tour     only the way from one stop of a World Tour to the next
// node test/globe.cjs --slow     only a map that is long on its way, called off and waited for
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');

const ORDER = ['classic', 'canyon', 'dam-break', 'kalja-kellunta', 'dinosaur-valley', 'the-nile', 'vang-vieng', 'west-coast', 'flooded-town', 'the-big-falls'];
const root = path.resolve(__dirname, '../..'), t0 = Date.now(), note = s => console.log(`${((Date.now() - t0) / 1000).toFixed(0).padStart(3)} s  ${s}`);

(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const open = async (options, query = '', net = null) => {
      const p = await b.newPage(options); p.errors = []; p.asked = []; p.net = null;
      p.on('pageerror', e => p.errors.push(e.message)); p.on('console', m => /no map today/.test(m.text()) && p.errors.push(m.text()));
      await p.route('**/*', route => {
        const url = new URL(route.request().url()), file = path.resolve(root, '.' + url.pathname.slice('/Sharez'.length)); p.asked.push(url.pathname + url.search);
        if (!url.pathname.startsWith('/Sharez/') || !file.startsWith(root + path.sep)) return route.abort();
        if (p.net && /globe/.test(file)) return p.net.then(() => route.fulfill({ path: file })).catch(() => {});
        return route.fulfill({ path: file });
      });
      await p.addInitScript(() => {
        localStorage.setItem('tooberzBestTime:canyon', '78.42'); localStorage.setItem('tooberzBestTime', '99'); localStorage.setItem('tooberzBestTime:the-nile:flood', '61.94');
        window.__pads = []; navigator.getGamepads = () => window.__pads;
      });
      p.net = net; await p.goto('http://localhost/Sharez/tooberz/index.html?seed=11&course=canyon' + query);
      p.is = (f, a) => p.waitForFunction(f, a, { timeout: 60000, polling: 30 });
      p.mode = m => p.is(m => window.__tz?.mode === m, m); await p.mode('lobby');
      p.at = () => p.evaluate(() => __tz.map.id);
      p.ready = async () => { await p.mode('map'); await p.is(() => document.querySelector('#globe.up')); };
      p.turn = () => p.evaluate(() => new Promise(r => requestAnimationFrame(() => setTimeout(r))));
      p.press = async key => { await p.keyboard.press(key); await p.turn(); };
      return p;
    };

    if (process.argv.includes('--tour')) {
      const w = await open({ viewport: { width: 640, height: 400 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
      await w.locator('[data-act=tour]').tap(); await w.press('Space'); await w.locator('#count').tap(); await w.is(() => __tz.mode === 'play' && __tz.R.id === 'kalja-kellunta');
      const finish = () => w.evaluate(() => { const { sim, R, debug } = __tz; debug.advance(200); for (const t of sim.tubers) { sim.teleport(t, R.cx(R.LENGTH) + 1, -R.LENGTH - 2); debug.advance(1); } });
      await finish(); await w.mode('results'); await w.locator('#rematch').tap(); await w.ready(); note('on the way to stop two');
      assert.equal(await w.locator('#globe-hop').innerText().then(s => s.replace(/\s+/g, ' ').toUpperCase()), 'STOP 2 OF 7 DINOSAUR VALLEY');
      assert.equal(await w.evaluate(() => [...document.querySelectorAll('#labels, #couch')].some(e => e.checkVisibility())), false, 'the river\'s name tags stay behind');
      await w.is(() => __tz.map?.g.state.moving); await w.is(() => __tz.mode === 'play' && __tz.R.id === 'dinosaur-valley'); note('and it gets there by itself');
      await finish(); await w.mode('results'); await w.locator('#rematch').tap(); await w.mode('map'); await w.press('KeyX'); await w.is(() => __tz.mode === 'play' && __tz.R.id === 'the-nile'); assert.deepEqual(w.errors, []); await w.close(); note('any key skips it');
      return console.log('The map: the way to the next stop, by itself and skipped, passed.');
    }

    // ── the net is slow: the count waits for the map, and back calls it off without costing anybody a seat ──
    const slow = async () => {
      let let_go; const s = await open({ viewport: { width: 480, height: 360 } }, '', new Promise(r => { let_go = r; })), busy = () => s.evaluate(() => document.getElementById('open-map').hasAttribute('aria-busy')), count = () => s.locator('#count').innerText();
      await s.press('Space'); await s.press('KeyG'); assert(await busy()); assert.equal(await count(), 'Start now', 'no number while the map is on its way');
      await s.waitForTimeout(5000); assert.equal(await s.evaluate(() => __tz.mode), 'lobby', 'five seconds of waiting start nothing'); assert.equal(await count(), 'Start now');
      await s.press('Backspace'); assert(!await busy()); assert.deepEqual(await s.evaluate(() => __tz.seats), ['kb1'], 'calling it off keeps the seat'); await s.turn(); assert.match(await count(), /· [34]$/, 'and the count goes on');
      await s.press('KeyG'); assert(await busy()); let_go(); await s.ready(); assert.deepEqual(await s.evaluate(() => __tz.seats), ['kb1']); await s.press('Escape'); await s.mode('lobby'); await s.turn(); assert.deepEqual([await s.evaluate(() => __tz.mode), await s.evaluate(() => __tz.seats), s.errors], ['lobby', ['kb1'], []]); await s.close(); note('a slow net: the count waits, back calls it off, and it opens when it comes');
    };
    await slow(); if (process.argv.includes('--slow')) return;

    // ── a desk ──
    const p = await open({ viewport: { width: 700, height: 440 } });
    const pad = async (buttons = [], x = 0) => {
      for (const on of [true, false]) { await p.evaluate(([buttons, x]) => { __pads[0] = { index: 0, id: 'test', connected: true, mapping: 'standard', timestamp: performance.now(), axes: [x, 0, 0, 0], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: buttons.includes(i), touched: false, value: +buttons.includes(i) })) }; }, on ? [buttons, x] : [[], 0]); await p.turn(); }
    };
    assert(!p.asked.some(u => /globe/.test(u)), 'the first load has nothing of the map in it');
    // what the river holds at the moment the map opens: from here on nothing but the map draws, until it closes
    await p.evaluate(() => { window.__mem = () => { const { memory: m, programs } = __tz.view.renderer.info; return { geometries: m.geometries, textures: m.textures, programs: programs.length }; }; new MutationObserver(l => { if (l.some(r => [...r.addedNodes].some(n => n.id === 'globe'))) window.__was = __mem(); }).observe(document.body, { childList: true }); });
    await p.press('KeyG'); await p.ready(); note('open on G');
    assert(p.asked.filter(u => /globe/.test(u)).every(u => u.endsWith('?v=25')));
    assert.equal(await p.at(), 'canyon'); assert(await p.evaluate(() => __tz.map.g.state.wideTo === 1), 'it opens on the whole ball');
    const clock = await p.evaluate(() => __tz.sim.time), seen = [];
    for (let i = 0; i < ORDER.length; i++) {
      await p.press('ArrowRight'); const id = await p.at(); seen.push(id);
      const said = await p.evaluate(async () => { const { COURSES } = await import('./js/tour.js?v=25'), c = COURSES.find(c => c.id === __tz.map.id), q = s => document.querySelector(s).textContent; return [q('#globe-name') === c.name, q('#globe-brief') === c.brief]; });
      assert.deepEqual(said, [true, true], id);
    }
    assert.deepEqual([...seen].sort(), [...ORDER].sort()); assert.equal(seen.at(-1), 'canyon', 'all of them to the right is once round');
    // held down it goes on by itself, let go it stops
    const from = () => p.evaluate(() => __tz.map.i); const i0 = await from(); await p.keyboard.down('ArrowRight'); await p.is(i => { const n = __tz.map.list.length; return (__tz.map.i - i + n) % n >= 3; }, i0); await p.keyboard.up('ArrowRight'); await p.turn(); const i1 = await from(); await p.waitForTimeout(900); assert.equal(await from(), i1, 'and it stops'); while (await p.at() !== 'canyon') await p.press('ArrowLeft'); note('a held key goes on by itself');
    // the whole ball in any window: no name on it stands in the writing underneath
    for (const [width, height] of [[1280, 800], [1100, 730], [960, 600], [915, 412], [700, 440]]) {
      await p.setViewportSize({ width, height }); await p.turn(); await p.evaluate(() => { const { map } = __tz; map.g.go(map._ball(map.i), { snap: true, wide: 1 }); for (let i = 0; i < 20; i++) map.g.tick(.05); }); await p.turn(); await p.turn();
      const hit = await p.evaluate(() => { const box = e => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); }, low = [...document.querySelectorAll('#globe-name, #globe-row button, #globe .arrow')].filter(e => e.checkVisibility()).map(e => [e.id || e.className || e.dataset.act, e.id === 'globe-name' ? box(e) : e.getBoundingClientRect()]); return [...document.querySelectorAll('.gflag.on span')].flatMap(f => low.filter(([, b]) => { const a = box(f); return a.left < b.right && a.right > b.left && a.bottom > b.top && a.top < b.bottom; }).map(([id]) => f.textContent + ' on ' + id)); });
      assert.deepEqual(hit, [], width + 'x' + height);
    }
    await p.setViewportSize({ width: 700, height: 440 }); await p.evaluate(() => __tz.map.g.world(false)); await p.turn(); note('the names keep clear of the writing');
    const times = () => p.locator('#globe-times b').allTextContents();
    assert.deepEqual(await times(), ['–', '1:18.4', '–']); await p.press('ArrowLeft'); assert.equal(await p.at(), 'classic'); assert.deepEqual(await times(), ['–', '1:39.0', '–']);
    assert.equal(await p.evaluate(() => __tz.sim.time), clock, 'nothing races behind the map');
    const cost = await p.evaluate(() => { const { map } = __tz, most = { calls: 0, triangles: 0 }; for (let i = 0; i < map.list.length; i++) for (const wide of i ? [0] : [1, 0]) { map.g.go(i, { snap: true, wide }); map.g.tick(.03); const c = map.g.info(); for (const k in most) most[k] = Math.max(most[k], c[k]); } return most; });
    assert(cost.calls <= 130 && cost.triangles <= 400000, JSON.stringify(cost)); note(ORDER.length + ' rivers, and the dearest costs ' + JSON.stringify(cost));
    const shut = () => p.evaluate(() => { const { map } = __tz, close = map.close.bind(map); map.close = () => { const open = __mem(); close(); window.__shut = [__was, open, __mem()]; }; });
    await shut(); await pad(); await pad([1]); await p.mode('lobby'); await p.turn();
    assert.equal(await p.evaluate(() => __tz.R.id), 'canyon', 'back changes nothing'); assert.equal(await p.evaluate(() => !!(__tz.map || document.getElementById('globe'))), false);
    const freed = async () => { const m = await p.evaluate(() => __shut), [a, o, z] = m; assert(o.geometries > a.geometries + 30 && o.textures > a.textures + 5 && z.geometries === a.geometries && z.textures === a.textures && z.programs <= a.programs + 6, 'it lets go of everything: ' + JSON.stringify(m)); return m; };      // three keeps a few shadow programs for good
    const first = await freed(); note('left with B, and the memory is back: ' + JSON.stringify(first));

    // a pad: LT opens, the cross and the stick go round, RB is the water, A picks (and B left, just now)
    await pad([6]); await p.ready(); await pad([15]); assert.equal(await p.at(), 'dam-break'); await pad([], 1); assert.equal(await p.at(), 'kalja-kellunta'); await pad([], -1); assert.equal(await p.at(), 'dam-break');
    await pad([5]); assert(await p.evaluate(() => __tz.map.water === 'flood')); await shut(); await pad([0]); await p.mode('lobby');
    const second = await freed(); assert(second[2].programs <= second[0].programs, 'and a second look leaves not even that: ' + JSON.stringify(second));
    await p.is(() => __tz.R.id === 'dam-break' && __tz.R.pace === 'flood'); assert.equal(await p.locator('[data-act=dam]').getAttribute('aria-pressed'), 'true');
    await p.evaluate(() => { __pads = []; }); await p.press('Space'); await p.locator('#count').click(); await p.mode('play'); assert.equal(await p.evaluate(() => __tz.R.id), 'dam-break');
    await p.press('KeyG'); assert.equal(await p.evaluate(() => __tz.mode), 'play', 'no map in a race'); assert.deepEqual(p.errors, []); await p.close(); note('picked, and raced there');

    // ── a phone held upright ──
    const q = await open({ viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
    await q.locator('#open-map').tap(); await q.ready(); await q.is(() => __tz.map.g.state.wideTo === 0 && __tz.map.g.state.wide < .4); note('open under a thumb, and it dives in by itself');
    const small = await q.evaluate(() => [...document.querySelectorAll('#globe button:not(.gflag)')].filter(e => e.offsetParent).map(e => ({ act: e.dataset.act, r: e.getBoundingClientRect() })).filter(({ r }) => r.width < 43.9 || r.height < 43.9 || r.left < 0 || r.right > innerWidth + .5 || r.bottom > innerHeight).map(e => e.act)); assert.deepEqual(small, []);
    assert(await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const touch = await q.context().newCDPSession(q), swipe = async (from, to) => { const at = x => [{ x, y: 300 }]; await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(from) }); for (let i = 1; i < 5; i++) await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(from + (to - from) * i / 4) }); await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await q.turn(); };
    await swipe(320, 90); assert.equal(await q.at(), 'dam-break', 'a finger to the left brings the next one'); await swipe(90, 320); assert.equal(await q.at(), 'canyon');
    const two = async (a, b) => { const at = d => [{ x: 206 - d, y: 300, id: 1 }, { x: 206 + d, y: 320, id: 2 }]; await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(a).slice(0, 1) }); await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(a) }); for (let i = 1; i < 6; i++) await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(a + (b - a) * i / 5) }); await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: at(b).slice(0, 1) }); await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await q.turn(); return q.evaluate(() => [__tz.map.id, __tz.map.g.state.wideTo]); };
    assert.deepEqual(await two(120, 40), ['canyon', 1], 'two fingers together: the whole ball'); assert.deepEqual(await two(40, 130), ['canyon', 0], 'and apart: back in, at the same river');
    await q.locator('#globe .arrow').last().tap(); await q.turn(); await q.locator('#globe .arrow').last().tap(); await q.turn(); assert.equal(await q.at(), 'kalja-kellunta');
    const light = await q.evaluate(() => { const { g } = __tz.map, most = { calls: 0, triangles: 0 }; for (let i = 0; i < __tz.map.list.length; i++) for (const wide of i ? [0] : [1, 0]) { g.go(i, { snap: true, wide }); g.tick(.03); const c = g.info(); for (const k in most) most[k] = Math.max(most[k], c[k]); } return most; });
    assert(light.calls <= 65 && light.triangles <= 200000, JSON.stringify(light));
    await q.locator('#globe-go').tap(); await q.mode('lobby'); await q.is(() => __tz.R.id === 'kalja-kellunta'); assert.deepEqual(await q.evaluate(() => __tz.seats), [], 'the tap that picks does not also join'); note('swipe, arrows and a pick; the dearest costs ' + JSON.stringify(light));

    // ── less motion: no journeys, no dive ──
    await q.emulateMedia({ reducedMotion: 'reduce' }); await q.locator('#open-map').tap(); await q.ready();
    await q.locator('#globe .arrow').last().tap(); await q.turn(); assert.deepEqual(await q.evaluate(() => [__tz.map.id, __tz.map.g.state.t, __tz.map.g.state.wideTo]), ['dinosaur-valley', 1, 0], 'it is there at once, close up'); assert(await q.locator('#globe-marks').isVisible(), 'with its landmarks');
    // the whole ball: a tap on the picture of a place is that place, whoever's name is near
    for (const id of ['dam-break', 'classic', 'west-coast']) { await q.evaluate(() => __tz.map.g.world(true)); await q.turn(); await q.turn(); const at = await q.evaluate(id => { const { map } = __tz, s = map.g.spots[map.ball.indexOf(map.list.findIndex(l => l.id === id))]; return { x: s.x, y: s.y - 34 }; }, id); await q.touchscreen.tap(at.x, at.y); await q.is(id => __tz.map.id === id, id); }
    await q.press('Escape'); await q.mode('lobby'); assert.deepEqual(q.errors, []); await q.close(); note('less motion');

    // ── Compatible: no map, and the row of rivers does the job ──
    const c = await open({ viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }, '&graphics=compatible');
    assert(!await c.locator('#open-map').isVisible()); await c.press('KeyG'); assert.equal(await c.evaluate(() => __tz.mode), 'lobby'); await c.locator('[data-act=the-nile]').tap(); await c.is(() => __tz.R.id === 'the-nile');
    assert(!c.asked.some(u => /globe/.test(u))); assert.deepEqual(c.errors, []); await c.close(); note('Compatible keeps its row');

    console.log('The map: ten rivers by keys, pad and thumb; pick, back, best times, memory, budgets, less motion and Compatible passed.');
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
