// After you are home: skip ahead, how close you were, who got you, and straight on to the next river.
//   NODE_PATH=$(npm root -g) node test/onward.cjs
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), root = path.join(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' }; let bad = 0; const ok = (on, what) => { console.log((on ? '  ok   ' : '  FAIL ') + what); if (!on) bad++; };
(async () => {
  const server = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(e ? '' : d); }); });
  await new Promise(r => server.listen(0, r)); const base = `http://localhost:${server.address().port}/tooberz/?graphics=compatible&seed=7&course=flooded-town`, SHOT = process.env.SHOT;
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  await Promise.all([['desk', 1280, 720], ['side', 844, 390, 1], ['up', 360, 640, 1]].map(async ([k, width, height, glass]) => {
    const p = await (await browser.newContext({ viewport: { width, height }, hasTouch: !!glass, isMobile: !!glass })).newPage(), errors = []; p.setDefaultTimeout(70000); p.on('pageerror', e => errors.push(e.message));
    await p.goto(base); await p.waitForFunction(() => window.__tz?.mode === 'lobby', null, { polling: 100 }); await p.evaluate(t => __tz.debug.start([t], 5), glass ? 'touch' : 'kb1'); await p.waitForFunction(() => __tz.mode === 'play', null, { polling: 100 });
    await p.evaluate(() => { const { sim, debug } = __tz; debug.advance(200); sim.tubers[0].safeT = 0; sim._unseat(sim.tubers[0], { x: 2, y: 1, z: 0 }, sim.tubers[2], 'crash'); });
    const who = await p.waitForFunction(() => /^[A-Z ]+ GOT YOU!$/.test(document.getElementById('st0').textContent) && document.getElementById('st0').textContent, null, { polling: 30, timeout: 15000 }).then(h => h.jsonValue(), () => ''); ok(who, `${k}: it says who knocked you in (${who})`);
    await p.evaluate(() => { const { sim } = __tz, root = document.getElementById('labels'); window.__said = []; new MutationObserver(m => m.forEach(r => r.addedNodes.forEach(n => __said.push(n.textContent)))).observe(root, { childList: true }); sim.events.push({ t: 'dunk', id: 2, by: 0, why: 'toss', ...(({ x, y, z }) => ({ x, y, z }))(sim.tubers[0].rider.translation()) }); });
    ok(await p.waitForFunction(() => __said.some(t => /^(PAYBACK!|EVEN!|REVENGE!)$/.test(t)), null, { polling: 30, timeout: 15000 }).then(() => true, () => false), `${k}: putting them in is payback`);
    // four of them home half a second before you, the last still far up the river
    await p.evaluate(() => { const { sim, R, debug } = __tz; debug.advance(200); const home = t => sim.teleport(t, R.cx(R.LENGTH) + 1, -R.LENGTH - 2), [me, a, b, c] = sim.tubers; for (const t of [a, b, c]) { home(t); debug.advance(1); } debug.advance(30); home(me); debug.advance(2); });
    await p.waitForFunction(() => /SKIP AHEAD/.test(document.getElementById('st0').textContent)); const t0 = await p.evaluate(() => __tz.sim.time); ok(true, `${k}: it offers to skip ahead`);
    // counted in pictures, because a busy machine is slow either way: at most four steps go to one, and eight once you skip
    if (glass) await p.touchscreen.tap(width / 2, height / 3); else await p.keyboard.press('Space'); const [ran, pics] = await p.evaluate(() => new Promise(done => { let n = 0, was = __tz.sim.time; const from = was; let drawn = 0; const look = () => { const t = __tz.sim.time; n++; if (t > was) drawn++; was = t; if (__tz.sim.phase === 'done' || n > 4000) done([t - from, drawn]); else requestAnimationFrame(look); }; look(); })), each = ran * 60 / pics;
    ok(each > 5, `${k}: and the rest of it goes by ${each.toFixed(1)} steps to a picture`);
    await p.waitForFunction(() => __tz.mode === 'results', null, { polling: 100 }); await p.waitForTimeout(700); if (SHOT) await p.screenshot({ path: `${SHOT}on-${k}.png` });
    const s = await p.evaluate(() => { const c = document.getElementById('results'), r = c.getBoundingClientRect(), b = [...c.querySelectorAll('.replay button')].map(e => ({ t: e.textContent, h: e.offsetHeight, over: e.scrollWidth - e.clientWidth })); return { medal: document.getElementById('res-medal').textContent, b, over: [c.scrollHeight - c.clientHeight, c.scrollWidth - c.clientWidth], in: r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth }; });
    ok(/^(Only )?[\d.]+ s from bronze$/.test(s.medal), `${k}: how close it was (${s.medal})`); ok(s.b.length === 3 && s.b.every(b => b.h >= 44 && b.over <= 0) && s.in && s.over.every(o => o <= 1), `${k}: three buttons fit (${JSON.stringify(s.b)}, ${s.over})`);
    if (glass) await p.locator('#results-next').tap(); else { await p.keyboard.press('ArrowRight'); await p.waitForFunction(() => document.querySelector('#results .sel').id === 'results-next'); await p.keyboard.press('Space'); }
    await p.waitForFunction(() => __tz.mode === 'play' && __tz.R.id === 'kalja-kellunta', null, { polling: 100 }); ok(await p.evaluate(() => JSON.parse(localStorage.getItem('tooberz:last')).river === 'kalja-kellunta'), `${k}: Next river is the next river, and it is remembered`);
    ok(!errors.length, `${k}: no errors ${errors.slice(0, 2)}`);
  }));
  await browser.close(); server.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
