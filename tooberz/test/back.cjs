// Coming back: what the menus remember between visits, and what a pause gives you.
//   NODE_PATH=$(npm root -g) node test/back.cjs
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), root = path.join(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' }; let bad = 0; const ok = (on, what) => { console.log((on ? '  ok   ' : '  FAIL ') + what); if (!on) bad++; };
(async () => {
  const server = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(e ? '' : d); }); });
  await new Promise(r => server.listen(0, r)); const base = `http://localhost:${server.address().port}/tooberz/`;
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await browser.newContext({ viewport: { width: 640, height: 360 } })).newPage(), errors = []; p.setDefaultTimeout(60000); p.on('pageerror', e => errors.push(e.message));
  const lobby = () => p.waitForFunction(() => window.__tz?.mode === 'lobby', null, { polling: 100 }), step = s => p.waitForFunction(s => __tz.front?.step === s, s, { polling: 50 });
  await p.goto(base + '?graphics=compatible'); await lobby();
  ok(await p.evaluate(() => __tz.front.host.river === 'vang-vieng' && __tz.front.host.water === 'white'), 'a first visit starts at stop one, on Whitewater');
  await p.keyboard.press('Space'); await step('game'); await p.keyboard.press('Space'); await step('who'); await p.keyboard.press('Space'); await step('where');
  await p.keyboard.press('ArrowRight'); await p.waitForTimeout(300); await p.keyboard.press('ArrowRight'); await p.waitForFunction(() => __tz.front.host.river === 'flooded-town'); await p.keyboard.press('ArrowDown'); await p.waitForFunction(() => __tz.front.host.water === 'flood');
  await p.keyboard.press('Space'); await p.waitForFunction(() => __tz.mode === 'play' && __tz.sim.phase === 'run', null, { polling: 100 });
  await p.keyboard.press('Escape'); await p.waitForFunction(() => __tz.mode === 'pause');
  ok(/WASD.*Space.*Q/s.test(await p.textContent('#pause-keys')), 'the pause card says what your hands do'); ok(await p.evaluate(() => { const e = document.getElementById('pause'); return e.scrollHeight <= e.clientHeight + 1; }), 'and all of it fits');
  const t = await p.evaluate(() => __tz.sim.clock); await p.keyboard.press('Escape'); await p.waitForFunction(() => __tz.mode === 'play');
  const held = await p.evaluate(() => new Promise(r => requestAnimationFrame(() => r([__tz.sim.clock, document.getElementById('big').textContent])))); ok(held[0] === t && held[1] === 'READY?', `the river waits for you (${held[1]})`);
  await p.waitForFunction(t => __tz.sim.clock > t + .1, t); ok(await p.evaluate(() => document.getElementById('big').textContent !== 'READY?'), 'and then goes on');
  await p.goto(base + '?graphics=compatible'); await lobby(); ok(await p.evaluate(() => __tz.front.host.river === 'flooded-town' && __tz.front.host.water === 'flood'), 'the next visit starts where this one was');
  await p.goto(base + '?graphics=compatible&course=vang-vieng&water=lazy'); await lobby(); ok(await p.evaluate(() => __tz.front.host.river === 'vang-vieng' && __tz.front.host.water === 'lazy'), 'an address that names a river wins');
  await p.evaluate(() => localStorage.setItem('tooberz:last', '{"river":"gone","water":7,"bots":-3,"type":"x"}')); await p.goto(base + '?graphics=compatible'); await lobby(); ok(await p.evaluate(() => __tz.front.host.river === 'vang-vieng' && __tz.front.host.water === 'white'), 'and nonsense is forgotten');
  ok(!errors.length, 'no errors ' + errors.slice(0, 2)); await browser.close(); server.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
