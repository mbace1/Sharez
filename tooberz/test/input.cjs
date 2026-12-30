// A press is never lost and never counted twice, however fast the screen and even in a hit-stop.
// Real keys, a stubbed pad and real touches; frames are pumped by hand at 60, 120 and 144 a second.
//   NODE_PATH=$(npm root -g) node test/input.cjs
const { chromium } = require('playwright'), path = require('path');
const ROOT = path.resolve(__dirname, '../..');
let n = 0, bad = 0;
const ok = (c, m) => { n++; if (!c) bad++; console.log((c ? '  ok   ' : '  FAIL ') + m); };

(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true }), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.route('**/*', r => {
    const u = new URL(r.request().url()), f = path.resolve(ROOT, '.' + u.pathname.slice('/Sharez'.length));
    return u.pathname.startsWith('/Sharez/') && f.startsWith(ROOT + path.sep) ? r.fulfill({ path: f }) : r.abort();
  });
  await p.addInitScript(() => {
    let cbs = [], now = 0; window.requestAnimationFrame = f => cbs.push(f); window.__hz = 60;
    window.__pump = k => { while (k--) { now += 1000 / __hz; const c = cbs; cbs = []; for (const f of c) f(now); } };
    window.__pads = [null, null, null, null]; navigator.getGamepads = () => __pads;
  });
  await p.goto('http://localhost/Sharez/tooberz/index.html?seed=3&course=canyon&graphics=compatible');
  await p.waitForFunction(() => window.__tz?.mode === 'lobby', null, { polling: 100, timeout: 60000 });
  const pump = k => p.evaluate(k => __pump(k), k), cdp = await p.context().newCDPSession(p);
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
  const at = async id => { const q = await p.locator(id).boundingBox(); return { x: q.x + q.width / 2, y: q.y + q.height / 2, id: 3 }; };
  const start = dev => p.evaluate(dev => {
    if (dev === 'pad0') __pads[0] = { connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
    if (dev === 'touch') __tz.input.onTouch(__tz.input.touch.seen = true);
    __tz.debug.start([dev], 1); __tz.debug.advance(200); __pump(2);
    // what every physics step was given, and nothing happening to anybody meanwhile
    const s = __tz.sim, st = s.step.bind(s); window.__log = [];
    s.step = i => { __log.push([+i[0].hop, +i[0].fire, +i[0].grab]); return st(i); };
  }, dev);
  const seen = (from = 0) => p.evaluate(from => { const L = __log.splice(0), edge = (k, to) => L.filter((x, i) => x[k] === to && (i ? L[i - 1][k] : from) !== to).length; return { hop: L.filter(x => x[0]).length, down: edge(1, 1), up: edge(1, 0), grab: edge(2, 1), let: edge(2, 0), steps: L.length }; }, from);
  const stop = () => p.evaluate(() => { const s = __tz.sim, q = s.tubers[0].rider.translation(); __pump(60); s.events.push({ t: 'boom', x: q.x, y: q.y, z: q.z, r: .1, why: 'mine' }); __hz = 60; let k = 0; const at = () => __log.length; let was; do { was = at(); __pump(1); } while (at() !== was && k++ < 9); __log.length = 0; return k < 9; });

  const hands = {
    kb1: { hop: [() => p.keyboard.down('KeyQ'), () => p.keyboard.up('KeyQ')], fire: [() => p.keyboard.down('Space'), () => p.keyboard.up('Space')], grab: [() => p.keyboard.down('KeyE'), () => p.keyboard.up('KeyE')] },
    pad0: Object.fromEntries([['hop', 0], ['fire', 7], ['grab', 6]].map(([k, i]) => [k, [true, false].map(d => () => p.evaluate(([i, d]) => { __pads[0].buttons[i] = { pressed: d, value: +d }; }, [i, d]))])),
    touch: { hop: [async () => touch('touchStart', [await at('#thop')]), () => touch('touchEnd', [])], fire: [async () => touch('touchStart', [await at('#tuse')]), () => touch('touchEnd', [])] },
  };
  for (const dev in hands) {
    await start(dev);
    const { hop, fire, grab } = hands[dev];
    for (const hz of [60, 120, 144]) {
      await p.evaluate(h => { __hz = h; __pump(5); __log.length = 0; }, hz);
      // 12 of each, each one down for a single frame, at every phase of the step
      for (let i = 0; i < 12; i++) { await hop[0](); await pump(1); await hop[1](); await pump(4 + i % 3); }
      const a = await seen(); ok(a.hop === 12, `${dev} at ${hz} Hz: 12 hops, ${a.hop} arrive`);
      for (let i = 0; i < 12; i++) { await fire[0](); await pump(1); await fire[1](); await pump(4 + i % 3); }
      const f = await seen(); ok(f.down === 12 && f.up === 12, `${dev} at ${hz} Hz: 12 taps of the item, ${f.down} down and ${f.up} up`);
    }
    ok(await stop(), `${dev}: a blast stops the river for a moment`);
    await hop[0](); await pump(1); await hop[1](); await pump(1); await fire[0](); await pump(1); await fire[1](); await pump(1);
    const z = await p.evaluate(() => __log.length); await pump(12);
    const h = await seen(); ok(z === 0 && h.hop === 1 && h.down === 1 && h.up === 1, `${dev} in a hit-stop: one hop and one tap wait for the first step (${JSON.stringify(h)})`);
    // holding on, and letting go and grabbing again inside the stop: the letting go still counts
    const g = grab || fire, D = grab ? 'grab' : 'down', U = grab ? 'let' : 'up';
    await g[0](); await pump(4); await stop(); await g[1](); await pump(1); await g[0](); await pump(1); await pump(12); await g[1](); await pump(4);
    const r = await seen(1); ok(r[U] === 2 && r[D] === 1, `${dev}: a grip let go and taken again in a hit-stop is let go once (${JSON.stringify(r)})`);
  }

  // NEARLY IS CLOSE ENOUGH: a thumb beside a button, on either side of the glass, and one that wanders off with the ring
  await start('touch'); await pump(5); await p.evaluate(() => { __log.length = 0; });
  const by = async (id, dx, dy) => { const q = await p.locator(id).boundingBox(); return { x: q.x + q.width / 2 + dx * (q.width / 2 + 26), y: q.y + q.height / 2 + dy * (q.height / 2 + 26), id: 5 }; };
  for (const [id, dx, dy, what] of [['#tuse', 0, -1, 'down'], ['#thop', 0, -1, 'hop'], ['#thop', -1, 0, 'hop']]) { await touch('touchStart', [await by(id, dx, dy)]); await pump(3); await touch('touchEnd', []); await pump(4); const q = await seen(); ok(q[what] === 1, `a thumb 26 px off ${id} (${dx}, ${dy}) presses it: ${JSON.stringify(q)}`); }
  await touch('touchStart', [{ x: 700, y: 120, id: 5 }]); await pump(3); await touch('touchEnd', []); await pump(3); { const q = await seen(); ok(!q.hop && !q.down, 'and one nowhere near does nothing'); }
  const T = () => p.evaluate(() => [__tz.input.touch.mx, __tz.input.touch.mz]);
  await touch('touchStart', [{ x: 150, y: 200, id: 7 }]); await touch('touchMove', [{ x: 330, y: 200, id: 7 }]); ok((await T())[0] === 1, 'the stick, all the way right'); await touch('touchMove', [{ x: 262, y: 200, id: 7 }]); const back = (await T())[0]; ok(back < -.15, `and 68 px back is already left (${back.toFixed(2)}), wherever it began`);
  { const u = await by('#thop', 0, 0); await touch('touchStart', [{ x: 262, y: 200, id: 7 }, { ...u, id: 8 }]); await pump(3); const q = await seen(); ok(q.hop === 1 && (await T())[0] === back, 'a hop with the other thumb leaves the stick alone'); } await touch('touchEnd', []); await pump(2); ok((await T())[0] === 0, 'and it lets go');

  // menus. The presses that work a menu are not the river's, and a hop on the way out is forgotten
  await start('kb1');
  await p.keyboard.press('KeyQ'); await p.keyboard.press('Escape'); await pump(3);
  ok(await p.evaluate(() => __tz.mode) === 'pause', 'ESC pauses');
  await p.evaluate(() => { __log.length = 0; }); await p.keyboard.press('KeyQ'); await pump(2);
  ok(await p.evaluate(() => __tz.mode) === 'pause', 'Q is HOP and does not leave the pause menu');
  await p.keyboard.down('Space'); await pump(8); await p.keyboard.up('Space'); await pump(80);      // and the second of READY?, when the river stands still
  let l = await seen(); ok(await p.evaluate(() => __tz.mode) === 'play' && l.steps > 5 && !l.hop && !l.down && !l.grab, `the SPACE that resumes fires nothing, and no hop came along (${JSON.stringify(l)})`);
  await p.keyboard.down('Space'); await pump(4); await p.keyboard.press('Escape'); await pump(2); await p.keyboard.up('Space'); await pump(2); await p.keyboard.press('Escape'); await pump(80);
  l = await seen(); ok(l.down === 1 && l.up === 1, `an item held into the pause and let go there is let go once on the way back (${JSON.stringify(l)})`);
  await start('pad0');
  await p.evaluate(() => { __tz.debug.lobby(); }); await pump(2);
  await hands.pad0.hop[0](); await pump(2); await hands.pad0.hop[1](); await pump(1); await start('pad0'); await pump(6);
  l = await seen(); ok(!l.hop && !l.down, 'the A that joined is not a hop in the race');
  await p.evaluate(() => { __pads[0].buttons[9] = { pressed: true, value: 1 }; }); await pump(1); await p.evaluate(() => { __pads[0].buttons[9] = { pressed: false, value: 0 }; __log.length = 0; }); await pump(2);
  await hands.pad0.hop[0](); await pump(5); await hands.pad0.hop[1](); await pump(80);
  l = await seen(); ok(await p.evaluate(() => __tz.mode) === 'play' && l.steps > 3 && !l.hop, 'nor is the A that resumes');
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); console.log(bad ? `\n${bad} of ${n} FAILED` : `\nall ${n} input checks passed`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
