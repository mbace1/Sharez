// The ball behind the menus, in a browser: eleven rivers on it, by keys, pad and thumb; what it costs, and that it lets go.
//   NODE_PATH=$(npm root -g) node test/globe.cjs [desk names pad phone calm slow lite tour]      (nothing: all of them, one after the other)
const assert = require('node:assert/strict'), path = require('node:path'), { chromium } = require('playwright');
const ORDER = ['canyon', 'classic', 'dam-break', 'kalja-kellunta', 'dinosaur-valley', 'the-nile', 'vang-vieng', 'west-coast', 'flooded-town', 'venice', 'the-big-falls'];
const root = path.resolve(__dirname, '../..'), t0 = Date.now(), note = s => console.log(`${((Date.now() - t0) / 1000).toFixed(0).padStart(3)} s  ${s}`);
const only = process.argv.slice(2).map(a => a.replace(/^--/, '')), want = k => !only.length || only.includes(k);
const DESK = { calls: 130, triangles: 560000 }, PHONE = { calls: 65, triangles: 250000 };      // under what a race may cost (LOOKS.md): this is what is on the screen the longest

(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const open = async (options, query = '', net = null) => {
      const p = await b.newPage(options); p.errors = []; p.asked = [];
      p.on('pageerror', e => p.errors.push(e.message)); p.on('console', m => /no ball today/.test(m.text()) && p.errors.push(m.text()));
      await p.route('**/*', route => {
        const url = new URL(route.request().url()), file = path.resolve(root, '.' + url.pathname.slice('/Sharez'.length)); p.asked.push(url.pathname + url.search);
        if (!url.pathname.startsWith('/Sharez/') || !file.startsWith(root + path.sep)) return route.abort();
        return net && /globe/.test(file) ? net.then(() => route.fulfill({ path: file })).catch(() => {}) : route.fulfill({ path: file });
      });
      await p.addInitScript(() => {
        localStorage.setItem('tooberzBestTime:canyon', '78.42'); localStorage.setItem('tooberzBestTime', '99'); localStorage.setItem('tooberzBestTime:the-nile:flood', '61.94');
        window.__pads = []; navigator.getGamepads = () => window.__pads;
        window.__mem = () => { const { memory: m, programs } = __tz.view.renderer.info; return { geometries: m.geometries, textures: m.textures, programs: programs.length }; };
        // the dearest picture of all: every step, every river, close by and the whole of it
        window.__dearest = () => { const { front } = __tz, { g } = front, most = { calls: 0, triangles: 0 }, look = () => { for (let i = 0; i < 30; i++) g.tick(.05); const c = g.info(); for (const k in most) most[k] = Math.max(most[k], c[k]); };
          for (const seat of ['title', 'game', 'who', 'where']) { g.seat(seat, { snap: true }); for (let i = 0; i < 11; i++) { g.go(i, { snap: true, wide: seat === 'title' || seat === 'who' ? 1 : 0 }); look(); if (seat === 'title' || seat === 'who') { if (i > 2) break; } } } g.go(0, { snap: true, wide: 1 }); look(); return most; };
      });
      await p.goto('http://localhost/Sharez/tooberz/index.html?seed=11&course=canyon' + query); await p.waitForFunction(() => window.__tz?.mode === 'lobby', null, { timeout: 60000 });
      const menu = p.menu = require('./_menu.cjs')(p, { tap: !!options.hasTouch }); p.is = menu.is; p.turn = menu.turn; p.press = menu.press; p.at = () => p.evaluate(() => __tz.R.id);
      p.ball = () => p.is(() => { if (__tz.front.ball?.failed) throw __tz.front.ball.failed; return __tz.front.ball?.shown > 3 && !document.querySelector('#front.flat'); });
      return p;
    };
    const upright = { viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 };

    if (want('desk')) {
      const p = await open({ viewport: { width: 700, height: 440 } }); await p.ball();
      assert(p.asked.filter(u => /globe/.test(u)).every(u => u.endsWith('?v=52'))); assert.equal(new Set(p.asked).size, p.asked.length, 'nothing is asked for twice'); note('the ball is there at the title');
      await p.menu.game(); await p.menu.ready(); await p.press('KeyG'); assert(await p.evaluate(() => __tz.front.g.state.wideTo === 1), 'G is the whole ball'); await p.press('KeyG'); assert(await p.evaluate(() => __tz.front.g.state.wideTo === 0));
      const seen = []; for (let i = 0; i < ORDER.length; i++) {
        await p.press('ArrowRight'); const id = await p.at(); seen.push(id);
        assert.deepEqual(await p.evaluate(async () => { const { COURSES } = await import('./js/tour.js?v=52'), { ORDER } = await import('./js/globe.js?v=52'), c = COURSES.find(c => c.id === __tz.R.id), q = s => document.querySelector(s).textContent; return [q('#f-name') === c.name, q('#f-brief') === c.brief, ORDER[__tz.front.g.state.i].id === c.id]; }), [true, true, true], id + ': its name, what it is, and the ball at it');
      }
      assert.deepEqual(seen, [...ORDER.slice(1), ORDER[0]], 'all of them to the right is once round');
      // held down it goes on by itself, let go it stops
      const from = () => p.evaluate(() => __tz.front.i); const i0 = await from(); await p.keyboard.down('ArrowRight'); await p.is(i => (__tz.front.i - i + 10) % 10 >= 3, i0); await p.keyboard.up('ArrowRight'); await p.turn(); const i1 = await from(); await p.waitForTimeout(900); assert.equal(await from(), i1, 'and it stops'); while (await p.at() !== 'canyon') await p.press('ArrowLeft'); note('eleven rivers round it, and a held key goes on by itself');
      const times = () => p.locator('#f-water b').allTextContents(); assert.deepEqual(await times(), ['–', '1:18.4', '–']); await p.press('ArrowRight'); assert.equal(await p.at(), 'classic'); assert.deepEqual(await times(), ['–', '1:39.0', '–']); await p.press('ArrowLeft');
      assert.equal(await p.evaluate(() => __tz.sim), null, 'nothing races behind the ball');
      await p.menu.hit('f:back'); await p.menu.at('who'); await p.menu.ready(); assert.equal(await p.at(), 'canyon', 'back changes nothing');
      await p.press('Space'); await p.menu.mode('play'); assert.equal(await p.at(), 'canyon'); await p.press('KeyG'); assert.equal(await p.evaluate(() => [__tz.mode, !!__tz.front].join()), 'play,false', 'no ball in a race'); assert.deepEqual(p.errors, []); await p.close(); note('back, best times, and raced where it was');
    }

    if (want('names')) {
      const p = await open({ viewport: { width: 700, height: 440 } }); await p.ball(); await p.menu.game(); await p.menu.ready();
      // the whole ball in any window: no name on it stands in the writing underneath, and nothing is off the glass or on top of something else
      for (const [width, height, i] of [[1920, 1080, 8], [1280, 800, 0], [1280, 720, 4], [1100, 730, 8], [960, 600, 0], [915, 412, 0], [844, 390, 8], [700, 440, 4]]) {
        await p.setViewportSize({ width, height }); await p.turn(); await p.evaluate(i => { const f = __tz.front, { g } = f; f.host.river = f.rivers[i].id; f.dirty = true; g.go(f.order[i], { snap: true, wide: 1 }); for (let i = 0; i < 40; i++) g.tick(.05); }, i); await p.turn(); await p.turn();
        const hit = await p.evaluate(() => { const box = e => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); }, over = (a, b) => a.left < b.right && a.right > b.left && a.bottom > b.top && a.top < b.bottom, all = s => [...document.querySelectorAll(s)].filter(e => e.checkVisibility()), low = all('#f-name, #f-water button, #front .arrow, #f-go').map(e => [e.id || e.dataset.act, e.id === 'f-name' ? box(e) : e.getBoundingClientRect()]);
          return [...all('.gflag.on span').flatMap(f => low.filter(([, b]) => over(box(f), b)).map(([id]) => f.textContent + ' on ' + id)), ...low.flatMap(([a, r], i) => [...(r.left < 0 || r.right > innerWidth || r.bottom > innerHeight ? [a + ' off'] : []), ...low.slice(i + 1).filter(([, q]) => over(r, q)).map(([id]) => a + ' on ' + id)])]; });
        assert.deepEqual(hit, [], width + 'x' + height);
      }
      await p.setViewportSize({ width: 700, height: 440 }); await p.evaluate(() => { const f = __tz.front; f.host.river = 'canyon'; f.dirty = true; f.g.go(f.order[0], { snap: true, wide: 0 }); }); await p.turn(); note('the names keep clear of the writing');
      assert.deepEqual(p.errors, []); await p.close();
    }

    if (want('pad')) {
      const p = await open({ viewport: { width: 700, height: 440 } }); await p.ball();
      const pad = async (buttons = [], x = 0) => { for (const on of [true, false]) { await p.evaluate(([buttons, x]) => { __pads[0] = { index: 0, id: 'test', connected: true, mapping: 'standard', timestamp: performance.now(), axes: [x, 0, 0, 0], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: buttons.includes(i), touched: false, value: +buttons.includes(i) })) }; }, on ? [buttons, x] : [[], 0]); await p.turn(); } };
      // what the ball holds, and that it lets go of it. One river first, so that what three keeps of a race for good is there already
      const race = async () => { await p.evaluate(() => { __tz.debug.start(['pad0'], 1); __tz.debug.advance(5); }); await p.turn(8); return p.evaluate(() => __mem()); }, back = async () => { await p.evaluate(() => __tz.debug.lobby('title')); await p.ball(); return p.evaluate(() => __mem()); };
      const cost = await p.evaluate(() => __dearest()); assert(cost.calls <= DESK.calls && cost.triangles <= DESK.triangles, JSON.stringify(cost)); note('the dearest costs ' + JSON.stringify(cost));
      const a = await race(), o = await back(), z = await race(), said = JSON.stringify([a, o, z]); await back(); const y = await race();
      assert(o.geometries > z.geometries + 20 && z.geometries <= a.geometries && z.textures <= a.textures && y.geometries === z.geometries && y.textures === z.textures && y.programs <= z.programs + 1, 'it lets go of everything: ' + said + JSON.stringify(y)); note('and lets go of all of it for a race: ' + said);
      // A and START begin, the cross and the stick go round, RB is the water, LT and Y the whole ball, B is back
      await back(); await pad([9]); await p.menu.at('game'); await pad([0]); await p.menu.at('who'); await pad([0]); await p.menu.at('where');
      await pad([15]); assert.equal(await p.at(), 'classic'); await pad([], 1); assert.equal(await p.at(), 'dam-break'); await pad([], -1); assert.equal(await p.at(), 'classic'); await pad([], 1);
      const water = () => p.evaluate(() => __tz.R.pace), wide = () => p.evaluate(() => __tz.front.g.state.wideTo); await pad([5]); assert.equal(await water(), 'flood'); await pad([12]); assert.equal(await water(), 'white'); await pad([13]); assert.equal(await water(), 'flood');
      await pad([6]); assert.equal(await wide(), 1); await pad([3]); assert.equal(await wide(), 0); await pad([1]); await p.menu.at('who'); await pad([0]); await p.menu.at('where');
      // somebody else picks up a pad while you are choosing: they get to say who they are first, and the river stays
      const other = async on => { await p.evaluate(on => { __pads[1] = { index: 1, id: 'test', connected: true, mapping: 'standard', timestamp: performance.now(), axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: on && !i, touched: false, value: +(on && !i) })) }; }, on); await p.turn(); };
      await other(false); await other(true); await other(false); assert.deepEqual(await p.evaluate(() => [__tz.front.step, __tz.seats.join()]), ['who', 'pad0,pad1']); await other(true); await other(false); await pad([0]); await p.menu.at('where');
      // and a pad that goes flat does not keep everybody waiting: not while they say who they are, nor for its own seat
      await pad([1]); await p.menu.at('who'); await pad([0]); const seats = () => p.evaluate(() => __tz.seats.join()); assert.equal(await seats(), 'pad0,pad1');
      await p.evaluate(() => { __pads[1] = null; }); await p.menu.at('where'); assert.equal(await seats(), 'pad0');
      await p.evaluate(() => { window.__was = __pads[0]; __pads[0] = null; }); await p.menu.at('who'); assert.equal(await seats(), ''); await p.evaluate(() => { __pads[0] = __was; }); await pad([0]); await pad([0]); await p.menu.at('where');
      await other(false); await other(true); await other(false); await other(true); await other(false); await pad([0]); await p.menu.at('where');
      await pad([0]); await p.menu.mode('play'); assert.deepEqual(await p.evaluate(() => [__tz.R.id, __tz.R.pace, __tz.seats.join()]), ['dam-break', 'flood', 'pad0,pad1']); assert.deepEqual(p.errors, []); await p.close(); note('by pad, and raced where it was picked');
    }

    if (want('phone')) {
      const q = await open(upright); await q.ball(); await q.menu.game(); await q.menu.ready(); await q.is(() => __tz.front.g.state.wide < .4);
      const small = await q.evaluate(() => [...document.querySelectorAll('#front button:not(.gflag)')].filter(e => e.checkVisibility()).map(e => ({ act: e.dataset.act, r: e.getBoundingClientRect() })).filter(({ r }) => r.width < 43.9 || r.height < 43.9 || r.left < 0 || r.right > innerWidth + .5 || r.bottom > innerHeight).map(e => e.act)); assert.deepEqual(small, []);
      assert(await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      const touch = await q.context().newCDPSession(q), swipe = async (from, to) => { const at = x => [{ x, y: 330 }]; await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(from) }); for (let i = 1; i < 5; i++) await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(from + (to - from) * i / 4) }); await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await q.turn(); };
      await swipe(320, 90); assert.equal(await q.at(), 'classic', 'a finger to the left brings the next one'); await swipe(90, 320); assert.equal(await q.at(), 'canyon'); assert.equal(await q.menu.step(), 'where', 'and a swipe is not a tap');
      const two = async (a, b) => { const at = d => [{ x: 206 - d, y: 300, id: 1 }, { x: 206 + d, y: 320, id: 2 }]; await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(a).slice(0, 1) }); await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(a) }); for (let i = 1; i < 6; i++) await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(a + (b - a) * i / 5) }); await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: at(b).slice(0, 1) }); await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await q.turn(); return q.evaluate(() => [__tz.R.id, __tz.front.g.state.wideTo]); };
      assert.deepEqual(await two(120, 40), ['canyon', 1], 'two fingers together: the whole ball'); assert.deepEqual(await two(40, 130), ['canyon', 0], 'and apart: back in, at the same river'); note('swipe and pinch');
      for (let i = 0; i < 3; i++) await q.menu.hit('f:next'); assert.equal(await q.at(), 'kalja-kellunta');
      const light = await q.evaluate(() => { const c = __dearest(); __tz.front.go('where'); return c; }); assert(light.calls <= PHONE.calls && light.triangles <= PHONE.triangles, JSON.stringify(light)); note('the dearest costs ' + JSON.stringify(light));
      // a tap on the place you are at is GO
      await q.evaluate(() => { const { g } = __tz.front; g.go(g.state.i, { snap: true, wide: 0 }); for (let i = 0; i < 40; i++) g.tick(.05); }); await q.turn(); const at = await q.evaluate(() => { const s = __tz.front.g.state; return { x: s.cx, y: s.cy }; }); await q.touchscreen.tap(at.x, at.y); await q.menu.mode('play'); assert.deepEqual(await q.evaluate(() => [__tz.R.id, __tz.seats.join()]), ['kalja-kellunta', 'touch']); assert.deepEqual(q.errors, []); await q.close(); note('and a tap on the place is GO');
    }

    if (want('calm')) {      // less motion: no journeys, no dive
      const q = await open(upright); await q.emulateMedia({ reducedMotion: 'reduce' }); await q.evaluate(() => __tz.debug.lobby('title')); await q.ball(); await q.menu.game(); await q.menu.ready();
      await q.menu.hit('f:next'); assert.deepEqual(await q.evaluate(() => [__tz.R.id, __tz.front.g.state.t, __tz.front.g.state.wideTo]), ['classic', 1, 0], 'it is there at once, close up'); assert(await q.locator('#f-marks').isVisible(), 'with its landmarks');
      // the whole ball: a tap on the picture of a place is that place, whoever's name is near
      for (const id of ['dam-break', 'canyon', 'west-coast']) { await q.evaluate(() => __tz.front.g.world(true)); await q.turn(); await q.turn(); const at = await q.evaluate(id => { const { front: f } = __tz, s = f.g.spots[f.order[f.rivers.findIndex(l => l.id === id)]]; return { x: s.x, y: s.y - 34 }; }, id); await q.touchscreen.tap(at.x, at.y); await q.is(id => __tz.R.id === id, id); }
      await q.menu.go(); assert.deepEqual(q.errors, []); await q.close(); note('less motion, and a tap on a place');
    }

    if (want('slow')) {      // the net is slow: the menus do not wait for the ball, and it comes in behind whatever is open
      let let_go; const s = await open({ viewport: { width: 480, height: 360 } }, '', new Promise(r => { let_go = r; })), flat = () => s.evaluate(() => document.querySelector('#front').classList.contains('flat'));
      assert(await flat()); await s.menu.game(); await s.menu.ready(); await s.press('ArrowRight'); await s.press('KeyG'); assert.equal(await s.at(), 'classic'); await s.menu.go(); note('raced before it came');
      await s.evaluate(() => __tz.debug.lobby()); await s.menu.at('where'); assert(await flat()); let_go(); await s.ball(); assert.deepEqual(await s.evaluate(async () => { const { ORDER } = await import('./js/globe.js?v=52'), { state } = __tz.front.g; return [__tz.front.step, ORDER[state.i].id, state.seat, __tz.seats.join()]; }), ['where', 'classic', 'where', 'kb1']); assert.deepEqual(s.errors, []); await s.close(); note('and there it is, at the river you are at');
    }

    if (want('lite')) {      // Compatible: no ball, and a list does the job
      const c = await open(upright, '&graphics=compatible'); await c.menu.game(); assert.equal(await c.locator('.head').evaluateAll(l => l.filter(e => e.checkVisibility()).length), 8); await c.menu.hit('f:c-3'); await c.menu.ready(); assert(!await c.locator('#f-world').isVisible());
      await c.press('KeyG'); assert.equal(await c.menu.step(), 'where'); await c.locator('#f-dots').getByText('The Nile').tap(); await c.is(() => __tz.R.id === 'the-nile'); await c.menu.go(); assert.deepEqual(await c.evaluate(() => [__tz.R.id, __tz.crew.join()]), ['the-nile', '3']);
      assert(!c.asked.some(u => /globe/.test(u))); assert.deepEqual(c.errors, []); await c.close(); note('Compatible has its list');
    }

    if (want('tour')) {
      const w = await open({ viewport: { width: 640, height: 400 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }); await w.ball(); await w.menu.game('tour'); await w.menu.ready(); await w.menu.go(); assert.equal(await w.at(), 'kalja-kellunta');
      const finish = async () => { await w.evaluate(() => { const { sim, R, debug } = __tz; debug.advance(200); for (const t of sim.tubers) { sim.teleport(t, R.cx(R.LENGTH) + 1, -R.LENGTH - 2); debug.advance(1); } }); await w.menu.mode('results'); };
      await finish(); await w.locator('#rematch').tap(); await w.is(() => __tz.mode === 'map' && document.querySelector('#hop.up')); note('on the way to stop two');
      assert.equal(await w.locator('#hop').innerText().then(s => s.replace(/\s+/g, ' ').toUpperCase()), 'STOP 2 OF 7 DINOSAUR VALLEY');
      assert.equal(await w.evaluate(() => [...document.querySelectorAll('#labels, #couch')].some(e => e.checkVisibility())), false, 'the river\'s name tags stay behind');
      await w.is(() => __tz.hop?.g.state.moving || __tz.mode === 'play'); await w.menu.mode('play'); assert.equal(await w.at(), 'dinosaur-valley'); note('and it gets there by itself');
      await finish(); await w.locator('#rematch').tap(); await w.menu.mode('map'); const at = Date.now(); await w.press('KeyX'); await w.menu.mode('play'); assert.equal(await w.at(), 'the-nile'); assert.deepEqual(w.errors, []); await w.close(); note(`any key skips it (${((Date.now() - at) / 1000).toFixed(1)} s)`);
    }
    console.log(`The ball (${only.join(' ') || 'all of it'}): passed.`);
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
