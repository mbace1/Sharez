// Nothing is made ready in the middle of a race: every shader is there when the ring opens, all the way down to the podium.
//   NODE_PATH=$(npm root -g) node test/warm.cjs [river ...]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), root = path.join(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
const RIVERS = process.argv.length > 2 ? process.argv.slice(2) : ['vang-vieng', 'west-coast', 'flooded-town', 'kalja-kellunta', 'dinosaur-valley', 'the-nile', 'venice', 'the-big-falls', 'canyon']; let bad = 0; const ok = (on, what) => { console.log((on ? '  ok   ' : '  FAIL ') + what); if (!on) bad++; };
(async () => {
  const server = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(e ? '' : d); }); });
  await new Promise(r => server.listen(0, r)); const base = `http://localhost:${server.address().port}/tooberz/`;
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const river of RIVERS) {
    const p = await (await browser.newContext({ viewport: { width: 320, height: 180 }, deviceScaleFactor: 1 })).newPage(), errors = []; p.setDefaultTimeout(60000); p.on('pageerror', e => errors.push(e.message));
    await p.goto(base + '?seed=7&course=' + river); await p.waitForFunction(() => window.__tz?.mode === 'lobby', null, { polling: 100 });
    await p.evaluate(() => __tz.debug.start(['kb1'], 7)); await p.waitForFunction(() => __tz.mode === 'play' && !__tz.view.cold && !__tz.view.warming, null, { polling: 100 });
    const r = await p.evaluate(async () => {
      const { view, sim, R, debug } = __tz, G = view.renderer, frame = () => new Promise(r => setTimeout(r, 0)).then(() => new Promise(requestAnimationFrame)), have = () => G.info.programs.map(q => q.cacheKey), two = async () => { await frame(); await frame(); };
      await two(); const had = new Set(have()), late = []; const look = where => { for (const q of G.info.programs) if (!had.has(q.cacheKey)) { had.add(q.cacheKey); late.push(where + ' ' + (q.name || q.type)); } };
      debug.advance(60 * 4); const W = Object.keys((await import('./js/sim.js?v=54')).WEAPONS); let k = 0;
      for (let s = 40; s < R.LENGTH - 12; s += 34) { sim.tubers.forEach((t, i) => sim.teleport(t, R.cx(s - i * 2) + (i % 3 - 1) * 2.4, -(s - i * 2), { x: 0, y: 0, z: -5 })); debug.give(k % 2, W[k++ % W.length]); debug.advance(24); sim.tubers[k % 2].item && (sim.tubers[k % 2].charge = 1); debug.advance(6); await two(); look(Math.round(s)); }
      for (const t of sim.tubers) { sim.teleport(t, R.cx(R.LENGTH) + 1, -R.LENGTH - 2); debug.advance(1); } for (let n = 0; n < 200 && __tz.mode !== 'results'; n++) await frame(); for (let n = 0; n < 6; n++) await frame(); look('the podium');
      return { late, n: had.size, mode: __tz.mode };
    });
    ok(!r.late.length && !errors.length && r.mode === 'results', `${river}: ${r.n} shaders, all of them before the start (late: ${r.late.join(', ') || 'none'}) ${errors.slice(0, 2)}`); await p.context().close();
  }
  await browser.close(); server.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
