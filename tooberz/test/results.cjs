// The end of a race on every size of screen: the card and the podium both have to be seen.
//   NODE_PATH=$(npm root -g) node test/results.cjs [wide tv side phone small]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), root = path.join(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.css': 'text/css', '.woff2': 'font/woff2' }, SIZES = { wide: [1280, 720], tv: [1024, 576], side: [844, 390, 1], phone: [412, 915, 1], small: [360, 640, 1] };
const only = process.argv.slice(2), list = Object.keys(SIZES).filter(k => !only.length || only.includes(k)); let bad = 0; const ok = (on, what) => { console.log((on ? '  ok   ' : '  FAIL ') + what); if (!on) bad++; };
(async () => {
  const server = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(e ? '' : d); }); });
  await new Promise(r => server.listen(0, r)); const base = `http://localhost:${server.address().port}/tooberz/`;
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const k of list) {
    const [width, height, touch] = SIZES[k], p = await (await browser.newContext({ viewport: { width, height }, hasTouch: !!touch, isMobile: !!touch, deviceScaleFactor: 1, reducedMotion: 'reduce' })).newPage(), errors = []; p.setDefaultTimeout(60000); p.on('pageerror', e => errors.push(e.message));
    await p.goto(base + '?seed=7&course=kalja-kellunta'); await p.waitForFunction(() => window.__tz?.mode === 'lobby', null, { polling: 100 });
    await p.evaluate(t => __tz.debug.start([t], 7), touch ? 'touch' : 'kb1'); await p.waitForFunction(() => __tz.mode === 'play', null, { polling: 100 });
    await p.evaluate(() => { const { sim, R, debug } = __tz; debug.advance(200); for (const t of sim.tubers) { sim.teleport(t, R.cx(R.LENGTH) + 1, -R.LENGTH - 2); debug.advance(1); } });
    await p.waitForFunction(() => __tz.mode === 'results' && __tz.view.podium && __tz.view.cheer > .3, null, { polling: 100 }); await p.waitForTimeout(900);
    const s = await p.evaluate(() => {
      const card = document.getElementById('results'), r = card.getBoundingClientRect(), cam = __tz.view.camera; cam.updateMatrixWorld();
      const seen = __tz.view.podium.spots.map(v => { const q = v.clone(); q.y += .5; q.project(cam); return [(q.x + 1) / 2 * innerWidth, (1 - q.y) / 2 * innerHeight]; });
      const text = [...card.querySelectorAll('strong, small, b, h2, p, button')].filter(e => e.checkVisibility());
      return { r: [r.left, r.top, r.right, r.bottom].map(Math.round), w: innerWidth, h: innerHeight, scroll: [card.scrollHeight - card.clientHeight, card.scrollWidth - card.clientWidth], rows: card.querySelectorAll('tr').length, seen,
        out: text.filter(e => { const q = e.getBoundingClientRect(); return q.left < r.left - 1 || q.right > r.right + 1; }).map(e => e.textContent), cut: [...card.querySelectorAll('button')].map(e => Math.round(e.getBoundingClientRect().height)), title: document.getElementById('res-title').textContent, keys: card.querySelectorAll('button small').length,
        over: [...card.querySelectorAll('tr')].filter(t => { const a = t.querySelector('.who small').getBoundingClientRect(), b = t.querySelector('.tm').getBoundingClientRect(), n = t.querySelector('.tm b').getBoundingClientRect(); return a.right > n.left && a.top < b.bottom && a.bottom > b.top; }).length };
    });
    ok(s.r[0] >= 0 && s.r[1] >= 0 && s.r[2] <= s.w && s.r[3] <= s.h && s.scroll[0] <= 1 && s.scroll[1] <= 1 && s.rows === 8, `${k}: the card and all eight of them are on the screen (${s.r} of ${s.w}x${s.h}, scroll ${s.scroll})`);
    ok(!s.out.length && !s.over && s.cut.every(h => h >= 44), `${k}: nothing written runs out of it or into something else, and the buttons are big enough (${s.cut}) ${s.out}`);
    ok(s.seen.every(([x, y]) => x > 0 && x < s.w && y > 0 && y < s.h && (x < s.r[0] || y < s.r[1])), `${k}: all three winners can be seen beside it (${s.seen.map(a => a.map(Math.round))})`);
    ok(/^YOU (WIN!|CAME \d)/.test(s.title) && s.keys === (touch ? 1 : 3), `${k}: it says how you did (${s.title}), and names keys only where there are some`);
    if (k === 'wide') {
      const lit = () => p.evaluate(() => document.querySelector('#results .sel').id); const first = await lit(); await p.keyboard.press('ArrowRight'); await p.waitForFunction(() => document.querySelector('#results .sel').id === 'results-next', null, { polling: 50, timeout: 8000 }).catch(() => {}); await p.waitForTimeout(250); await p.keyboard.up('ArrowRight'); await p.keyboard.press('ArrowRight'); await p.waitForFunction(() => document.querySelector('#results .sel').id === 'results-lobby', null, { polling: 50, timeout: 8000 }).catch(() => {});
      ok(first === 'rematch' && await lit() === 'results-lobby', 'an arrow steps to the other button'); await p.keyboard.press('Space'); await require('./_menu.cjs')(p).at('where'); ok(true, 'and SPACE takes the one that is lit');
    }
    if (k === 'phone') { await p.touchscreen.tap(200, 200); await p.waitForTimeout(400); ok(await p.evaluate(() => __tz.mode === 'results'), 'a thumb on the picture leaves nothing'); await p.locator('#rematch').tap(); await require('./_menu.cjs')(p, { tap: true }).mode('play'); ok(true, 'and Rematch is one tap'); }
    ok(!errors.length, `${k}: no errors ${errors.slice(0, 2)}`); await p.context().close();
  }
  await browser.close(); server.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
