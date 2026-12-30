// The options that make the game fit whoever is playing: a left hand, bigger buttons, bigger words, no flashes.
//   NODE_PATH=$(npm root -g) node test/hands.cjs
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), root = path.join(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' }; let bad = 0; const ok = (on, what) => { console.log((on ? '  ok   ' : '  FAIL ') + what); if (!on) bad++; };
(async () => {
  const server = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(e ? '' : d); }); });
  await new Promise(r => server.listen(0, r)); const base = `http://localhost:${server.address().port}/tooberz/?graphics=compatible`, errors = [], SHOT = process.env.SHOT;
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const [k, width, height, glass] of [['desk', 1280, 720], ['side', 844, 390, 1], ['up', 412, 915, 1], ['tiny', 360, 640, 1]]) {
    const c = await browser.newContext({ viewport: { width, height }, hasTouch: !!glass, isMobile: !!glass }), p = await c.newPage(); p.setDefaultTimeout(60000); p.on('pageerror', e => errors.push(e.message));
    const cdp = await c.newCDPSession(p), touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
    const race = async () => { await p.evaluate(g => { if (g) __tz.input.touch.seen = true; __tz.debug.start([g ? 'touch' : 'kb1'], 5); }, glass); await p.waitForFunction(() => __tz.mode === 'play'); };
    await p.goto(base); await p.waitForFunction(() => window.__tz?.mode === 'lobby', null, { polling: 100 }); await race();
    if (glass) { const b = await p.locator('#tpause').boundingBox(); await p.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); } else await p.keyboard.press('Escape');
    await p.waitForFunction(() => __tz.mode === 'pause'); await p.evaluate(() => document.querySelector('#pause [data-act="options"]').click()); await p.waitForFunction(() => __tz.mode === 'options');
    if (SHOT) await p.screenshot({ path: `${SHOT}opt-${k}.png` });
    const o = await p.evaluate(() => { const e = document.getElementById('options'), r = e.getBoundingClientRect(), b = [...e.querySelectorAll('.item')].filter(x => x.checkVisibility()); return { over: e.scrollHeight - e.clientHeight, top: r.top, acts: b.map(x => x.dataset.act), low: Math.min(...b.map(x => x.offsetHeight)), wide: b.filter(x => x.scrollWidth > x.clientWidth + 1).length }; });
    ok(o.over <= 1 && o.top >= 0 && o.low >= 44 && !o.wide, `${k}: all ${o.acts.length} options are on the screen (${o.over} over, lowest ${o.low} px)`);
    ok(o.acts.includes('o-left') === !!glass && !o.acts.includes('o-rumble') && o.acts.at(-1) === 'o-back', `${k}: and only the ones there is something to do about`);
    if (k === 'desk') {
      const at = () => p.evaluate(() => document.querySelector('#options .sel').dataset.act), was = await at(); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(200); const over = await at();
      const same = await p.evaluate(([a, b]) => { const y = i => document.querySelector(`#options [data-act="${i}"]`).getBoundingClientRect(); return Math.abs(y(a).top - y(b).top) < 9 && y(b).left > y(a).left + 100; }, [was, over]); ok(same, `right goes to the other column (${was} to ${over})`);
      await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(200); ok(await at() === was, 'and left comes back');
    }
    if (k === 'up') {
      const pick = a => p.evaluate(a => new Promise(r => { document.querySelector(`#options [data-act="${a}"]`).click(); setTimeout(r, 250); }), a), box = i => p.locator(i).boundingBox(); for (const a of ['o-left', 'o-thumbs', 'o-large', 'o-flash']) await pick(a);
      await p.reload(); await p.waitForFunction(() => window.__tz?.mode === 'lobby', null, { polling: 100 }); await race(); await p.waitForFunction(() => __tz.sim.phase === 'run', null, { polling: 100 });
      if (SHOT) await p.screenshot({ path: `${SHOT}left-${k}.png` });
      const use = await box('#tuse'), hop = await box('#thop'), stop = await box('#tpause');
      ok(use.x < 40 && hop.x > use.x + use.width - 1 && hop.x + hop.width < width * .75 && stop.x > width - 80, `a left hand has the buttons on the left, pause stays (${[use.x, hop.x, stop.x].map(Math.round)})`); ok(use.width > 125, `and big ones are bigger (${Math.round(use.width)} px)`);
      await touch('touchStart', [[330, 600]]); await touch('touchMove', [[370, 600]]); const s = await p.evaluate(() => { const b = document.getElementById('tbase').getBoundingClientRect(), n = document.getElementById('tknob').getBoundingClientRect(); return { mx: __tz.input.touch.mx, x: b.left + b.width / 2, knob: n.left + n.width / 2 }; }); await touch('touchEnd', []);
      ok(s.mx > .5 && Math.abs(s.x - 330) < 3 && s.knob > s.x + 25, `the stick is under the right thumb and right is right (${s.mx.toFixed(2)}, at ${Math.round(s.x)}, knob ${Math.round(s.knob)})`);
      await touch('touchStart', [[use.x + use.width / 2, use.y + use.height / 2]]); ok(await p.evaluate(() => __tz.input.keep.touch.fire.down), 'HANDS works where it is'); await touch('touchEnd', []);
      ok(await p.evaluate(() => document.body.classList.contains('large') && __tz.view.flashOn === false), 'big words and no flashes are remembered');
    }
    await c.close();
  }
  ok(!errors.length, 'no errors ' + errors.slice(0, 2)); await browser.close(); server.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
