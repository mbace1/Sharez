// The game in a real browser: the lobby, a real key press into a real run,
// the pause, a whole river to the results screen.
//   NODE_PATH=$(npm root -g) node test/smoke.cjs
// Everything long is driven with __tz.debug.advance(n) — sim steps, not wall
// clock — because a software-rendered frame can take most of a second.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');

// Serve the whole disk, so the game's ../hub/shell.js (the way home) resolves.
const ROOT = path.resolve(__dirname, '../..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  let f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});

let fails = 0, n = 0;
const ok = (c, msg) => { n++; console.log((c ? '  ok   ' : '  FAIL ') + msg); if (!c) fails++; };

(async () => {
  await new Promise(r => server.listen(0, r));
  const base = `http://localhost:${server.address().port}/tooberz`;
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('response', r => { if (r.status() >= 400) errs.push(r.status() + ' ' + r.url()); });

  await page.goto(base + '/?seed=3', { waitUntil: 'load' });
  await page.waitForFunction(() => window.__tz && window.__tz.mode === 'lobby', null, { timeout: 90000 });
  const vis = id => page.evaluate(i => { const e = document.getElementById(i); return !!e && getComputedStyle(e).display !== 'none'; }, id);

  ok(await vis('lobby') && !(await vis('hud')) && !(await vis('cards')), 'boots to the lobby, with no HUD over it');
  ok(await page.evaluate(() => __tz.sim.tubers.length === 4 && __tz.sim.tubers.every(t => t.bot)), 'the lobby river has four CPU tubers on it');
  const s0 = await page.evaluate(() => { __tz.debug.advance(120); return __tz.sim.leadS; });
  ok(s0 > 10, 'and they are actually going somewhere');
  ok(await page.evaluate(() => {
    const c = document.querySelector('#world canvas'), g = document.createElement('canvas'); g.width = 64; g.height = 36;
    __tz.view.update(0);
    const x = g.getContext('2d'); x.drawImage(c, 0, 0, 64, 36);
    const d = x.getImageData(0, 0, 64, 36).data, seen = new Set();
    for (let i = 0; i < d.length; i += 4) seen.add((d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4));
    return seen.size > 12;
  }), 'the canvas is painted with a scene, not a flat colour');
  ok(await page.locator('.seat').count() === 4, 'four seats are offered');

  // sit down with a REAL key, and let the lobby count itself down
  await page.keyboard.press('Space');
  await page.waitForFunction(() => __tz.seats.length === 1, null, { timeout: 15000 });
  ok(await page.locator('.seat.in').count() === 1, 'SPACE takes the first seat');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => __tz.seats.length === 2, null, { timeout: 15000 });
  ok(true, 'ENTER takes the second, on the same keyboard');
  await page.waitForFunction(() => __tz.mode === 'play', null, { timeout: 60000 });
  ok(await vis('hud') && await vis('cards') && !(await vis('lobby')), 'the lobby drops everyone into a run');
  ok(await page.evaluate(() => { const t = __tz.sim.tubers; return t.length === 4 && !t[0].bot && !t[1].bot && t[2].bot && t[3].bot; }), 'two humans and two CPU tubers');
  ok(await page.locator('.tag').count() === 2, 'each human wears a name tag');

  // through the countdown, then real keys drive the real path
  await page.evaluate(() => __tz.debug.advance(60 * 3 + 30));
  ok(await page.evaluate(() => __tz.sim.phase === 'run'), 'three, two, one, go');
  await page.keyboard.down('KeyA');
  await page.waitForTimeout(300);
  const mv = await page.evaluate(() => { const i = __tz.input.read('kb1', {}, false); return i.mx; });
  ok(mv === -1, 'holding A reads as paddling left');
  const u0 = await page.evaluate(() => { const p = __tz.sim.tubers[0].rider.translation(); return p.x - __tz.R.cx(-p.z); });
  await page.evaluate(() => __tz.debug.advance(90));
  const u1 = await page.evaluate(() => { const p = __tz.sim.tubers[0].rider.translation(); return p.x - __tz.R.cx(-p.z); });
  await page.keyboard.up('KeyA');
  ok(u1 < u0 - 0.8, `and the tube goes left (${u0.toFixed(1)} → ${u1.toFixed(1)})`);

  // empty-handed until a crate: put P1 just upstream of one and let the river do it
  ok(await page.evaluate(() => __tz.sim.tubers.every(t => !t.bot ? t.item === null : true)) && (await page.locator('#it0').textContent()) === 'no weapon', 'the humans start with no weapon, and the card says so');
  const got = await page.evaluate(() => {
    const s = __tz.sim, c = s.crates.find(c => c.respawn <= 0 && c.s > s.leadS + 5);
    s.teleport(s.tubers[0], c.x, c.z + 2.5);
    for (let k = 0; k < 300 && !s.tubers[0].item; k += 10) __tz.debug.advance(10);
    return s.tubers[0].item && s.tubers[0].item.kind;
  });
  await page.waitForTimeout(300);
  const label = await page.locator('#it0').textContent();
  ok(!!got && label !== 'no weapon' && /[●▮]/.test(label), `drifting over a crate arms you (${label})`);
  ok(await page.evaluate(() => __tz.sim.tubers[0].rank >= 1 && /^(1st|2nd|3rd|4th)/.test(document.getElementById('sc0').textContent)), 'and the card shows your place in the race');

  // a real key works a real weapon
  await page.evaluate(() => __tz.debug.give(0, 'sling'));
  await page.keyboard.down('Space');
  await page.waitForTimeout(200);
  await page.evaluate(() => __tz.debug.advance(70));
  const ch = await page.evaluate(() => __tz.sim.tubers[0].charge);
  ok(ch === 1, 'holding SPACE pulls the sling back');
  await page.keyboard.up('Space');
  await page.waitForTimeout(200);
  await page.evaluate(() => __tz.debug.advance(2));
  ok(await page.evaluate(() => __tz.sim.pebbles.length === 1 && __tz.sim.tubers[0].item.uses === 2), 'letting go fires it, and that is one use gone');
  ok(await page.evaluate(() => {
    for (const k of ['paddle', 'noodle', 'horn', 'mine', 'bubble', 'homing', 'balloon', 'squirt']) { __tz.debug.give(0, k); __tz.view.update(0.016); const v = __tz.view.riders[0]; if (!v.held[k].visible) return false; }
    __tz.sim.tubers[0].item = null; __tz.view.update(0.016);
    return Object.values(__tz.view.riders[0].held).every(m => !m.visible);
  }), 'every weapon shows up in the hand that holds it, and an empty hand is empty');

  // pause really stops the river
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => __tz.mode === 'pause', null, { timeout: 15000 });
  const t0 = await page.evaluate(() => __tz.sim.clock);
  await page.waitForTimeout(700);
  ok(await vis('pause') && await page.evaluate(t => __tz.sim.clock === t, t0), 'ESC pauses, and the river holds still');
  // v7: the menu is walked with keys — down twice to Options, ENTER; down to Graphics changes it; ESC backs out
  ok(await page.evaluate(() => __tz.view.quality === 'high' && !!__tz.view.composer), 'a desktop starts on GRAPHICS HIGH, drawn through the composer');
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown');
  await page.waitForFunction(() => document.querySelector('#pause .item.sel')?.dataset.act === 'options', null, { timeout: 15000 });
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => __tz.mode === 'options', null, { timeout: 15000 });
  const mus0 = await page.evaluate(() => __tz.audio.musicVol);
  await page.keyboard.press('Enter');
  await page.waitForFunction(m => __tz.audio.musicVol !== m, mus0, { timeout: 15000 });
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => __tz.view.quality === 'low', null, { timeout: 15000 });
  ok(await page.evaluate(() => localStorage.getItem('tooberzQuality') === 'low' && localStorage.getItem('tooberzMusic') !== null), 'Options: ENTER changes music and graphics, and both are remembered');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => __tz.view.quality === 'high', null, { timeout: 15000 });
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => __tz.mode === 'pause', null, { timeout: 15000 });
  ok(await vis('pause'), 'ESC leaves the options for the pause it came from');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => __tz.mode === 'play', null, { timeout: 15000 });
  ok(true, 'ESC again resumes');

  // the rest of the river: the two idle humans are carried and airlifted along
  const end = await page.evaluate(() => {
    let k = 0;
    while (__tz.sim.phase !== 'done' && k < 60 * 400) { __tz.debug.advance(60); k += 60; }
    const s = __tz.sim;
    return { phase: s.phase, time: s.time, finished: s.tubers.filter(t => t.finishT > 0).length, win: s.standings()[0].id, places: s.tubers.map(t => t.place).sort().join(''), bad: s.tubers.some(t => !Number.isFinite(t.rider.translation().y)) };
  });
  ok(end.phase === 'done' && !end.bad && end.places === '1234', `the race ends (${end.time.toFixed(0)}s, ${end.finished}/4 across the line)`);
  ok(end.finished >= 2, 'the CPU tubers finish');
  await page.waitForFunction(() => __tz.mode === 'results', null, { timeout: 30000 });
  ok(await vis('results') && await page.locator('#res-table tr').count() === 5, 'the results table lists all four');
  ok(/WINS!$/.test(await page.locator('#res-title').textContent()) && (await page.locator('#res-table tr').nth(1).textContent()).startsWith('1st'), 'the winner is named, and the table is in finishing order');
  ok(await page.evaluate(() => +localStorage.getItem('tooberzBestTime') > 30), 'the river record is kept');
  await page.keyboard.press('Space');
  await page.waitForFunction(() => __tz.mode === 'lobby', null, { timeout: 15000 });
  ok(await page.evaluate(() => __tz.seats.length === 2), 'and the couch is still seated for the next river');

  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));

  // portrait still frames the river
  await page.setViewportSize({ width: 420, height: 800 });
  await page.waitForTimeout(400);
  ok(await page.evaluate(() => __tz.view.camera.aspect < 1 && document.documentElement.scrollWidth <= innerWidth), 'a tall window reframes without overflowing');

  // a phone: tap to sit down, a thumb on the glass to paddle, two buttons
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
  const ph = await ctx.newPage();
  const perr = [];
  ph.on('pageerror', e => perr.push(e.message));
  await ph.goto(base + '/?seed=3', { waitUntil: 'load' });
  await ph.waitForFunction(() => window.__tz && window.__tz.mode === 'lobby', null, { timeout: 90000 });
  await ph.touchscreen.tap(300, 200);
  await ph.waitForFunction(() => __tz.seats.includes('touch'), null, { timeout: 20000 });
  ok(await ph.evaluate(() => document.body.classList.contains('touch')), 'a TAP takes a seat, as the touch player');
  await ph.waitForFunction(() => __tz.mode === 'play', null, { timeout: 60000 });
  ok(await ph.evaluate(() => !document.getElementById('touch').hidden), 'and the run shows the glass controls');
  await ph.evaluate(() => __tz.debug.advance(60 * 3 + 30));
  const cdp = await ctx.newCDPSession(ph);
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
  await touch('touchStart', [{ x: 150, y: 250, id: 1 }]);
  await touch('touchMove', [{ x: 80, y: 250, id: 1 }]);
  await ph.waitForTimeout(200);
  const tm = await ph.evaluate(() => __tz.input.read('touch', {}, false).mx);
  ok(tm === -1, 'dragging a thumb left reads as paddling left');
  const tu0 = await ph.evaluate(() => { const p = __tz.sim.tubers[0].rider.translation(); return p.x - __tz.R.cx(-p.z); });
  await ph.evaluate(() => __tz.debug.advance(90));
  const tu1 = await ph.evaluate(() => { const p = __tz.sim.tubers[0].rider.translation(); return p.x - __tz.R.cx(-p.z); });
  ok(tu1 < tu0 - 0.8, `and the tube goes left (${tu0.toFixed(1)} → ${tu1.toFixed(1)})`);
  await ph.evaluate(() => __tz.debug.give(0, 'paddle'));
  const ub = await ph.locator('#tuse').boundingBox();
  await touch('touchStart', [{ x: 80, y: 250, id: 1 }, { x: ub.x + ub.width / 2, y: ub.y + ub.height / 2, id: 2 }]);
  await ph.waitForTimeout(200);
  ok(await ph.evaluate(() => __tz.input.read('touch', {}, false).fire && __tz.input.touch.mx === -1), 'USE is held with a second finger while the first still steers');
  const swung = await ph.evaluate(() => { __tz.debug.advance(30); return __tz.sim.tubers[0].item ? __tz.sim.tubers[0].item.uses : 0; });
  ok(swung < 4, `and holding USE swings the paddle (${swung} of 4 left)`);
  await touch('touchEnd', []);
  await ph.waitForTimeout(200);
  ok(await ph.evaluate(() => !__tz.input.read('touch', {}, false).fire && __tz.input.touch.mx === 0), 'lifting both fingers lets go of everything');
  await ph.touchscreen.tap(844 - 36, 34);
  await ph.waitForFunction(() => __tz.mode === 'pause', null, { timeout: 15000 });
  await ph.locator('[data-act=resume]').tap();
  await ph.waitForFunction(() => __tz.mode === 'play', null, { timeout: 15000 });
  ok(true, 'the pause button pauses, and tapping a menu line resumes');
  ok(await ph.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight), 'nothing overflows a phone held sideways');
  ok(perr.length === 0, 'no page errors on the phone' + (perr.length ? ': ' + perr.slice(0, 3).join(' | ') : ''));

  await browser.close(); server.close();
  console.log(fails ? `\n${fails} of ${n} FAILED` : `\nall ${n} smoke checks passed`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
