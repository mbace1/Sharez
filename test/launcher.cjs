// The launcher under real hands and bad luck: skipping the boot, held keys,
// double taps, four pads, a line that drops, a disk that will not load.
// Every check here is something that once went wrong.
//
//   NODE_PATH=$(npm root -g) node test/launcher.cjs
//
// Separate from smoke.cjs so the two can run side by side.

const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.mp4': 'video/mp4', '.woff2': 'font/woff2' };
let pass = 0, fail = 0;
const ok = (name, good, detail = '') => { if (good) pass++; else fail++; console.log(`  ${good ? 'ok  ' : 'FAIL'} ${name}${good || !detail ? '' : `  (${detail})`}`); };

(async () => {
  const { writeDisk } = await import('../tools/disk.mjs'); writeDisk();
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
  });
  await new Promise((r) => server.listen(0, r));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const errors = [];
  // the glass is smoke.cjs's subject; without it this box is quick
  const open = async ({ phone = false, w = 1280, h = 720, boot = false, pads = 0, hash = '', init = null } = {}) => {
    const c = await browser.newContext({ viewport: { width: phone ? 390 : w, height: phone ? 844 : h }, hasTouch: phone, isMobile: phone });
    const p = await c.newPage(); p.on('pageerror', (e) => errors.push(e.message));
    await p.addInitScript((b) => { try { sessionStorage.setItem('sharezGlass', '3'); if (!b) sessionStorage.setItem('sharezBooted', '1'); } catch {} }, boot);
    if (pads) await p.addInitScript((n) => {
      window.__p = Array.from({ length: n }, () => ({ down: [], x: 0 }));
      const btn = (v) => ({ pressed: v, touched: v, value: v ? 1 : 0 });
      navigator.getGamepads = () => window.__p.map((s, i) => ({ index: i, id: 'Fake (STANDARD GAMEPAD)', connected: true, mapping: 'standard', buttons: Array.from({ length: 17 }, (_, k) => btn(s.down.includes(k))), axes: [s.x, 0, 0, 0] }));
    }, pads);
    if (init) await init(p);
    await p.goto(base + hash, { waitUntil: 'load' });
    if (!boot) await ready(p);
    return p;
  };
  const ready = async (p) => { await p.waitForFunction(() => window.__sharez && window.__sharez.ready); await p.evaluate(() => __sharez.ready); };
  const home = (p) => new URL(p.url()).pathname === '/';
  const sel = (p) => p.evaluate(() => __sharez.sel);
  const done = (p) => p.context().close();

  console.log('the boot');
  for (const [how, go] of [['Enter', (p) => p.keyboard.press('Enter')], ['Space', (p) => p.keyboard.press('Space')], ['a tap where RUN is', (p) => p.touchscreen.tap(130, 660)]]) {
    const p = await open({ boot: true, phone: /tap/.test(how) });
    await p.waitForFunction(() => window.__sharez); const up = await p.evaluate(() => !document.getElementById('boot').hidden);
    await go(p); await ready(p); await p.waitForTimeout(700);
    ok(`${how} skips it, and does nothing else`, up && home(p) && await p.evaluate(() => document.getElementById('boot').hidden && !__sharez.held && !document.body.classList.contains('leaving')), `${up} ${p.url()}`);
    await done(p);
  }

  console.log('\nkeys held too long');
  {
    const p = await open(); await p.focus('#info');
    await p.keyboard.down('Enter'); for (let i = 0; i < 4; i++) { await p.keyboard.down('Enter'); await p.waitForTimeout(30); } await p.keyboard.up('Enter'); await p.waitForTimeout(600);
    ok('holding Enter on INFO opens the card and stays there', home(p) && await p.locator('#card').isVisible());
    await p.keyboard.press('Escape'); await p.keyboard.press('F1'); await p.keyboard.press('Shift');
    ok('Shift does not close help', await p.locator('#help').isVisible());
    await p.keyboard.down('Enter'); await p.keyboard.down('Enter'); await p.keyboard.up('Enter'); await p.waitForTimeout(600);
    ok('the Enter that closes help does not also run a game', home(p) && !(await p.locator('#help').isVisible()));

    console.log('\nchanging channel');
    await p.evaluate(() => { location.hash = '#' + __sharez.GAMES[2].id; }); await p.waitForTimeout(150);
    ok('a link pasted into the open tab changes the channel', await sel(p) === 2);
    await p.evaluate(() => { document.getElementById('item-' + __sharez.GAMES[2].id).focus(); __sharez.drift(); });
    ok('when it flips by itself the focus goes along', await p.evaluate(() => document.activeElement.id === 'item-' + __sharez.GAMES[__sharez.sel].id && __sharez.auto));
    await p.evaluate(() => { __sharez.select(0); }); await p.mouse.move(900, 300); await p.mouse.wheel(0, 120); await p.waitForFunction(() => __sharez.sel !== 0, null, { timeout: 4000 }).catch(() => {}); await p.waitForTimeout(150);
    ok('one notch of the wheel is one channel', await sel(p) === 1, String(await sel(p)));
    await p.evaluate(() => { __sharez.select(0); __sharez.drift(); __sharez.run(); }); await p.waitForURL((u) => u.pathname !== '/', { timeout: 6000 }).catch(() => {});
    const want = await p.evaluate(() => sessionStorage.getItem('sharezLast'));
    ok('RUN as it flips runs the one you were looking at', new URL(p.url()).pathname === `/${want}/` && want === (await (await fetch(base + 'hub/disk.json')).json()).programs.map((g) => g).sort((a, b) => (!!a.starter - !!b.starter) || (b.version?.date || '').localeCompare(a.version?.date || '') || a.title.localeCompare(b.title))[0].id, p.url());
    await done(p);
    const q = await open();
    const picked = await q.evaluate(() => { __sharez.select(0); __sharez.drift(); __sharez.select(3); const id = __sharez.GAMES[3].id; __sharez.run(); return id; }); await q.waitForURL((u) => u.pathname !== '/', { timeout: 6000 }).catch(() => {});
    ok('...unless you have picked another one since', new URL(q.url()).pathname === `/${picked}/`, q.url());
    await done(q);
  }

  console.log('\nthumbs');
  {
    const p = await open({ phone: true });
    const sizes = [];
    for (let i = 0; i < await p.evaluate(() => __sharez.GAMES.length); i++) { await p.evaluate((j) => __sharez.select(j), i); await p.waitForTimeout(60); sizes.push(await p.evaluate(() => document.getElementById('tvbox').offsetHeight)); }
    ok('the picture is the same size on every channel', Math.max(...sizes) - Math.min(...sizes) <= 1, sizes.join(' '));
    await p.evaluate(() => { __sharez.select(0); document.getElementById('strip').scrollLeft = 0; });
    // until the row has lain still for longer than a double tap takes: a slow machine is not done after a fixed wait
    await p.evaluate(() => new Promise((done) => { const s = document.getElementById('strip'); let x = -1, since = 0; const look = () => { const t = performance.now(); if (s.scrollLeft !== x) { x = s.scrollLeft; since = t; } t - since > 700 ? done() : requestAnimationFrame(look); }; look(); }));
    // the last cover that shows at all: the very edge of the screen can fall in the gap between two
    const at = await p.evaluate(() => { const r = [...document.querySelectorAll('.item')].map((b) => b.getBoundingClientRect()).filter((b) => b.left + 12 <= innerWidth - 6).pop(); return { x: r.left + 12, y: r.top + 30 }; });
    const name = await p.evaluate(({ x, y }) => document.elementFromPoint(x, y).closest('.item').id.slice(5), at);
    await p.touchscreen.tap(at.x, at.y); await p.waitForTimeout(140); await p.touchscreen.tap(at.x, at.y);
    await p.waitForURL((u) => u.pathname !== '/', { timeout: 6000 }).catch(() => {});
    ok('a double tap on a cover at the edge runs that program, not what slid under it', new URL(p.url()).pathname === `/${name}/`, p.url());
    await done(p);
    const q = await open({ phone: true }); await q.touchscreen.tap(195, 200); await q.waitForURL((u) => u.pathname !== '/', { timeout: 6000 }).catch(() => {});
    ok('a tap on the picture runs it', !home(q)); await done(q);
    for (const [w, h] of [[390, 844], [320, 568], [844, 390]]) {
      const s = await open({ phone: true }); await s.setViewportSize({ width: w, height: h });
      const bad = [];
      for (let i = 0; i < await s.evaluate(() => __sharez.GAMES.length); i++) { await s.evaluate((j) => { __sharez.select(j); __sharez.press('F3'); }, i); if (!await s.evaluate(() => ['card-run', 'copy', 'card-close'].every((k) => { const r = document.getElementById(k).getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.right <= innerWidth + 1; }))) bad.push(i); await s.evaluate(() => __sharez.press('F3')); }
      ok(`the card's buttons are on the screen at ${w}x${h}, for every program`, !bad.length, bad.join(' ')); await done(s);
    }
  }

  {
    const p = await open(), bad = [];
    for (const [w, h] of [[960, 540], [1024, 768], [1280, 600], [1366, 650], [1920, 1080], [2560, 1440], [390, 844], [360, 640], [320, 568], [844, 390], [667, 375]]) {
      await p.setViewportSize({ width: w, height: h });
      for (let i = 0; i < await p.evaluate(() => __sharez.GAMES.length); i++) { const o = await p.evaluate((j) => { __sharez.select(j); const c = document.getElementById('clock').getBoundingClientRect(); return [document.documentElement.scrollHeight - innerHeight, document.documentElement.scrollWidth - innerWidth, innerWidth - c.right > innerWidth * .06 ? 1 : 0]; }, i); if (o.some((n) => n > 0)) bad.push(`${w}x${h}#${i}:${o}`); }
    }
    ok('everything fits on one screen at eleven sizes, for every program', !bad.length, bad.join(' ')); await done(p);
  }

  console.log('\npads');
  {
    // until the page has seen it: a slow machine may draw only a few frames a second
    const lit = (p, i, on) => p.waitForFunction(([i, on]) => document.getElementById('pads').children[i].classList.contains('lit') === on, [i, on], { timeout: 8000 });
    const p = await open({ pads: 4 }), first = await sel(p);
    ok('four pads, four lamps', (await p.locator('#pads').textContent()) === 'P1P2P3P4');
    await p.evaluate(() => { __p[2].x = 1; }); await p.waitForFunction((n) => __sharez.sel !== n, first, { timeout: 8000 }).catch(() => {}); await p.evaluate(() => { __p[2].x = 0; }); await p.waitForTimeout(100);
    ok('anybody can change the channel', await sel(p) === first + 1);
    ok('and the bottom line now speaks pad', await p.evaluate(() => getComputedStyle(document.querySelector('.fkeys .pad')).display !== 'none'));
    // the light one: whichever program happens to be next on the list may need half a minute to draw
    // without a graphics card. The big ones hold START in their own tests.
    await p.evaluate(() => __sharez.select(__sharez.GAMES.findIndex((g) => g.id === 'hello')));
    await p.evaluate(() => { __p[3].down = [9]; }); await lit(p, 3, true); await p.evaluate(() => { __p[3].down = []; });
    await p.waitForURL((u) => u.pathname !== '/', { timeout: 6000 }).catch(() => {});
    ok('a tap of START runs it', !home(p), p.url());
    await p.waitForSelector('.arcade-home'); await p.evaluate(() => dispatchEvent(new Event('gamepadconnected')));
    await p.evaluate(() => { __p[2].down = [9]; }); await p.waitForURL((u) => u.pathname === '/', { timeout: 25000 }).catch(() => {});      // with no graphics card a big program can take this long to draw its first frames
    ok('player 3 can hold START to go home', home(p), p.url());
    await done(p);
    const q = await open({ pads: 1, hash: '#hello', init: (x) => x.addInitScript(() => { window.__p[0].x = 1; window.__p[0].down = [0]; }) });
    await q.waitForTimeout(900);
    ok('a stick and a button still held on arrival do nothing', home(q) && await q.evaluate(() => __sharez.GAMES[__sharez.sel].id === 'hello'), q.url()); await done(q);
  }

  console.log('\ntoko');
  {
    // plays by itself, a sixtieth of a second at a time: under the ball until `stop` says so, then away from it
    const bot = (p, stop) => p.evaluate((stop) => { const G = __sharez.game; let i = 0; for (; i < 60 * 400 && G.on; i++) { const s = G.state; if (stop === 'level' && s.level > 0 && s.ball && s.ball.on) break; if (s.ball) G.aim(stop === 'lose' ? (s.ball.x > s.W / 2 ? 0 : s.W) : s.ball.x + Math.sin(i * .013) * s.pad.w * .4); G.step(1 / 60); } return { ...G.state, on: G.on, sel: __sharez.sel }; }, stop);
    const p = await open(), was = await sel(p);
    ok('he sits on the title', await p.evaluate(() => { const a = document.getElementById('toko').getBoundingClientRect(), t = document.getElementById('title').getBoundingClientRect(); return a.width >= 44 && Math.abs(a.bottom - t.top) < 14 && a.right <= t.right + 14; }));
    await p.locator('#toko').click(); await p.waitForTimeout(100);
    ok('press him and the title is bricks', await p.evaluate(() => __sharez.game.on && __sharez.game.state.whole > 40 && getComputedStyle(document.getElementById('screen')).visibility === 'hidden'));
    // held until he is there: he goes by the picture, and a busy box may draw two of them in half a second
    await p.keyboard.down('ArrowRight'); await p.waitForFunction(() => __sharez.game.state.pad.x > innerWidth * .55, null, { timeout: 8000 }).catch(() => {}); await p.keyboard.up('ArrowRight');
    ok('the arrows move him, not the channel', await sel(p) === was && await p.evaluate(() => __sharez.game.state.pad.x > innerWidth * .55));
    const up = await bot(p, 'level');
    ok('break a title and the next channel comes up', up.level === 1 && up.sel === (was + 1) % await p.evaluate(() => __sharez.GAMES.length) && up.score > 500, JSON.stringify(up));
    const end = await bot(p, 'lose'); await p.waitForTimeout(250);
    ok('three drops and the score is on the screen', !end.on && await p.locator('#result').isVisible() && (await p.locator('#result-n').getAttribute('aria-label')) === `${end.score} points`);
    ok('and it is remembered', await p.evaluate(() => +localStorage.sharezToko) === end.score);
    await p.keyboard.press('Enter'); await p.waitForTimeout(100);
    ok('Enter plays again, and does not run a program', home(p) && await p.evaluate(() => __sharez.game.on && document.getElementById('result').hidden));
    await p.keyboard.press('Escape'); await p.waitForTimeout(100);
    ok('Escape gives the TV back', await p.evaluate(() => !__sharez.game.on && document.getElementById('play').hidden && getComputedStyle(document.getElementById('screen')).visibility === 'visible'));
    await p.evaluate(() => { location.hash = '#toko=4200'; }); await p.waitForTimeout(150);
    ok('a dare opens on the score to beat', await p.locator('#result').isVisible() && (await p.locator('#result-n').getAttribute('aria-label')) === '4200 points');
    await done(p);
    const q = await open({ phone: true }); await q.locator('#toko').tap(); await q.waitForTimeout(100);
    const x0 = await q.evaluate(() => __sharez.game.state.pad.x), cdp = await q.context().newCDPSession(q), touch = (type, x) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x === null ? [] : [{ x, y: 700 }] });
    await touch('touchStart', 300); for (const x of [280, 250, 220, 200]) { await touch('touchMove', x); await q.waitForTimeout(40); } await q.waitForTimeout(250);
    const x1 = await q.evaluate(() => __sharez.game.state.pad.x); await touch('touchEnd', null); await q.waitForTimeout(100);
    ok('a thumb drags him from wherever it is, and letting go serves', x1 < x0 - 60 && await q.evaluate(() => __sharez.game.on && !__sharez.game.state.ball.on), `${x0} -> ${x1}`);
    await q.locator('#play-x').tap(); await q.waitForTimeout(150);
    ok('X stops, and runs nothing', home(q) && await q.evaluate(() => !__sharez.game.on)); await done(q);
    const r = await open({ pads: 1 }); await r.waitForTimeout(200); await r.evaluate(() => { __p[0].down = [2]; }); await r.waitForFunction(() => __sharez.game.on, null, { timeout: 8000 }).catch(() => {}); await r.evaluate(() => { __p[0].down = []; __p[0].x = -1; }); await r.waitForTimeout(500);
    ok('on a pad: X, and the stick', await r.evaluate(() => __sharez.game.on && __sharez.game.state.pad.x < innerWidth * .45));
    await r.evaluate(() => { __p[0].x = 0; __p[0].down = [1]; }); await r.waitForFunction(() => !__sharez.game.on, null, { timeout: 8000 }).catch(() => {}); await r.evaluate(() => { __p[0].down = []; }); await r.waitForTimeout(200);
    ok('B stops', home(r) && await r.evaluate(() => !__sharez.game.on && !document.body.classList.contains('leaving'))); await done(r);
  }

  console.log('\nthe way home');
  {
    const p = await open({ hash: '#hello' }); const n = await p.evaluate(() => history.length);
    for (let i = 0; i < 2; i++) { await p.evaluate(() => __sharez.run()); await p.waitForSelector('.arcade-home', { timeout: 8000 }); if (!i) {
      const b = await p.locator('.arcade-home').boundingBox();
      await p.mouse.move(600, 400); await p.mouse.down(); await p.mouse.move(b.x + 20, b.y + 20); await p.mouse.up(); await p.waitForTimeout(700);
      ok('letting go of a drag over the button does not leave the game', !home(p)); }
      await p.locator('.arcade-home').click(); await p.waitForURL((u) => u.pathname === '/', { timeout: 6000 }); await ready(p); }
    ok('two games later there is one step of history, not four', await p.evaluate(() => history.length) <= n + 1, `${n} -> ${await p.evaluate(() => history.length)}`);
    await p.goForward(); await p.waitForSelector('.arcade-home', { timeout: 8000 }); await p.waitForTimeout(900);
    ok('the browser\'s Forward goes back into the game, and stays there', !home(p), p.url());
    await p.goBack(); await p.waitForURL((u) => u.pathname === '/', { timeout: 6000 }); await ready(p);
    ok('and RUN is ready again', await p.evaluate(() => document.getElementById('run').textContent === 'RUN' && !document.body.classList.contains('leaving')));
    await done(p);
  }

  console.log('\nbad luck');
  {
    const p = await open({ init: (x) => x.route(/tape\.(mp4|jpg)/, (r) => r.abort()) });
    const wrong = [];
    for (let i = 0; i < await p.evaluate(() => __sharez.GAMES.length); i++) { await p.evaluate((j) => __sharez.select(j), i); await p.waitForTimeout(250); const up = await p.evaluate(() => { const e = document.querySelector('.deck > .up'), g = __sharez.GAMES[__sharez.sel]; return e && (e.dataset.dir || e.src).includes(g.dir); }); if (!up) wrong.push(i); }
    ok('with no tapes at all, every channel shows its own cover', !wrong.length, wrong.join(' '));
    await p.unroute(/tape\.(mp4|jpg)/); await p.evaluate(() => { __sharez.select(0); __sharez.select(1); });
    ok('and when the line comes back, so do the tapes', await p.waitForFunction(() => { const g = __sharez.GAMES[__sharez.sel]; return !g.tape || document.querySelector('.deck > .up').tagName !== 'CANVAS'; }, null, { timeout: 5000 }).then(() => true, () => false));
    await done(p);
    const q = await open({ init: (x) => x.route(/disk\.json/, (r) => r.abort()) });
    ok('a disk that will not load says so and offers RETRY, with no dead buttons', await q.locator('#retry').isVisible() && !(await q.locator('#run').isVisible()) && (await q.locator('#blurb').textContent()).length > 10); await done(q);
    const r = await open({ init: (x) => x.route(/\/hello\/$/, () => {}), hash: '#hello' });
    await r.evaluate(() => __sharez.run()); await r.waitForTimeout(800); await r.keyboard.press('Escape'); await r.waitForTimeout(200);
    ok('a program that never answers can be called off', await r.evaluate(() => !document.body.classList.contains('leaving') && document.getElementById('run').textContent === 'RUN')); await done(r);
    const t = await open();
    const odd = await t.evaluate(() => ['ÄÄNEKOSKI', 'HEX, LIES & VIDEO', 'UNTITLED (JAM #7)', 'NØRREBRO ŁÓDŹ', '日本語'].map((x) => { const c = document.createElement('canvas'); __sharez.letters(c, [x]); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) n += d[i] > 0; return n; }));
    ok('titles with accents, brackets or another alphabet are drawn', odd.every((n) => n > 60), odd.join(' ')); await done(t);
  }

  ok('no errors on the page', !errors.length, errors.join(' | '));
  console.log(`\n${pass}/${pass + fail} passed`);
  await browser.close(); server.close(); process.exit(fail ? 1 : 0);
})();
