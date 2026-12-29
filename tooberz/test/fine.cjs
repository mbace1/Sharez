// The mirror in the river, the beams in the air and the clouds: there on a computer, gone when a machine asks, never on a phone, and no complaints from the GPU.
//   NODE_PATH=$(npm root -g) node test/fine.cjs
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), root = path.join(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.css': 'text/css', '.woff2': 'font/woff2' };
let bad = 0; const ok = (on, what) => { console.log((on ? '  ok   ' : '  FAIL ') + what); if (!on) bad++; };
(async () => {
  const server = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(e ? '' : d); }); });
  await new Promise(r => server.listen(0, r)); const base = `http://localhost:${server.address().port}/tooberz/`;
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const wrong = [], open = async (o, query, who, at) => { const p = await (await browser.newContext({ deviceScaleFactor: 1, ...o })).newPage(); p.setDefaultTimeout(90000); p.on('pageerror', e => wrong.push(e.message));
    p.on('console', m => { const t = m.text(); if (/THREE\.WebGL|GL_INVALID|shader/i.test(t) && !/ReadPixels/.test(t)) wrong.push(t.slice(0, 200)); });
    await p.goto(base + '?seed=7&post=1&' + query); await p.waitForFunction(() => window.__tz?.mode === 'lobby', null, { polling: 100 });
    await p.evaluate(who => __tz.debug.start(who, 8 - who.length), who); await p.waitForFunction(() => __tz.mode === 'play' && !__tz.view.warming, null, { polling: 100 }); await p.evaluate(n => __tz.debug.advance(60 * n), at); return p; };
  const see = p => p.evaluate(async () => { const n = __tz.view.renderer.info.render.frame; await new Promise(r => { const w = () => __tz.view.renderer.info.render.frame > n + 14 ? r() : requestAnimationFrame(w); w(); }); const v = __tz.view, w = v.white.U; return { mirror: w.uPastK.value, air: v.post ? v.post.U.uAir.value.r : -1, clouds: v.skyU.uFine.value }; });
  const small = { viewport: { width: 480, height: 300 } }, p = await open(small, 'course=the-big-falls', ['kb1'], 8);
  await p.waitForFunction(() => __tz.view.post.mirror.ready, null, { polling: 100 });
  let r = await see(p); ok(r.mirror === 1 && r.air > 0 && r.clouds === 1, `on a river all three are there (${JSON.stringify(r)})`);
  // the picture the river looks itself up in says how far away things are, in metres
  const far = await p.evaluate(() => { const v = __tz.view, m = v.post.mirror, q = __tz.sim.tubers[0].rider.translation(), at = v.camera.position.clone().set(q.x, q.y, q.z).applyMatrix4(m.lens); return { x: at.x, y: at.y, w: v.camera.position.distanceTo(q) }; });
  ok(Math.abs(far.x) < 1 && Math.abs(far.y) < 1 && far.w < 14, `and the lens it remembers is the one you look through (you are at ${far.x.toFixed(2)}, ${far.y.toFixed(2)} in it)`);
  await p.evaluate(() => { __tz.view.post.fine = false; }); r = await see(p); ok(!r.mirror && !r.air && !r.clouds, `a machine that finds them heavy has none (${JSON.stringify(r)})`);
  await p.evaluate(() => { __tz.view.post.fine = true; __tz.view.post.on = false; }); r = await see(p); ok(!r.mirror && !r.clouds, `nor has one without the finishing pass (${JSON.stringify(r)})`); await p.context().close();
  const two = await open({ viewport: { width: 640, height: 360 } }, 'course=west-coast', ['kb1', 'kb2'], 8); const both = []; for (const apart of [0, 60]) { await two.evaluate(far => { const [a, b] = __tz.sim.tubers, R = __tz.R; if (far) for (const o of [b.tube?.body, b.rider]) if (o) { const s = a.s + far; o.setTranslation({ x: R.cx(s), y: R.surfY(s) + 1, z: -s }, true); } }, apart); await two.waitForFunction(n => __tz.view.panes.order?.length === n, apart ? 2 : 1, { polling: 100 }).catch(() => {}); r = await see(two); both.push({ ...r, lenses: await two.evaluate(() => __tz.view.panes.order.length) }); }
  ok(both.some(q => q.lenses > 1) && both.every(q => q.mirror === (q.lenses > 1 ? 0 : 1)), `two on the couch have the mirror while they share a picture, and not one another's when they do not (${JSON.stringify(both)})`); await two.context().close();
  const ph = await open({ viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true }, 'course=the-nile', ['touch'], 8); r = await see(ph); ok(!r.mirror && r.air === -1 && !r.clouds, `a phone has its light picture as before (${JSON.stringify(r)})`); await ph.context().close();
  ok(!wrong.length, 'no page errors ' + wrong.join(' | '));
  await p.context().close(); await browser.close(); server.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL', e.message.slice(0, 400)); process.exit(1); });
