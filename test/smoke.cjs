// SHAREZ smoke gate:  NODE_PATH=$(npm root -g) node test/smoke.cjs
// (in CI, playwright is installed next to the repo and found without NODE_PATH)
//
// Generates hub/disk.json, serves the repo, and checks in Chromium what a
// person would: one entry per program, every program opening, versions read,
// every cover painted in the four CGA colours, keyboard selection, F1/F2, a
// phone with no sideways scroll and 44px targets, RUN into a program and
// ◄ SHAREZ back out — and that lib/input.js reads a gamepad, through the
// starter, with a fake pad plugged in.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.md': 'text/markdown', '.png': 'image/png', '.jpg': 'image/jpeg', '.wasm': 'application/wasm', '.mp4': 'video/mp4', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('404'); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});

let pass = 0, fail = 0;
const ok = (name, cond, info = '') => { if (cond) { pass++; console.log('  ok  ', name); } else { fail++; console.log('  FAIL', name, info); } };
const CGA4 = ['#000000', '#55ffff', '#ff55ff', '#ffffff'];

(async () => {
  const { writeDisk } = await import(pathToFileURL(path.join(ROOT, 'tools/disk.mjs')).href);
  const disk = writeDisk();
  await new Promise((r) => server.listen(0, r));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 860 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/fonts\.(googleapis|gstatic)/.test(m.text())) errors.push(m.text()); });
  await page.addInitScript(() => { window.sharezGlass = true; try { sessionStorage.setItem('sharezBooted', '1'); } catch {} });
  await page.goto(base, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__sharez && window.__sharez.ready);
  await page.evaluate(() => __sharez.ready);

  const games = await page.evaluate(() => __sharez.GAMES);      // in the order the launcher shows them

  console.log('the listing');
  ok(`one entry per program (${games.length})`, await page.locator('.item').count() === disk.length && games.length === disk.length && disk.length > 0);
  const dates = games.filter((g) => !g.starter).map((g) => (g.version ? g.version.date : ''));
  ok('newest first, the starter last', dates.every((d, i) => !i || d <= dates[i - 1]) && games.findIndex((g) => g.starter) === games.length - 1, games.map((g) => g.id).join(' '));
  for (const g of games) {
    const r = await page.request.get(base + g.dir);
    ok(`${g.exe} opens (${g.dir})`, r.status() === 200, String(r.status()));
  }
  ok('every program with a log shows its version', games.every((g) => !g.log || g.version), JSON.stringify(games.map((g) => [g.id, g.version])));

  console.log('\nthe covers (each channel\'s label)');
  for (const g of games) {
    const lit = await page.evaluate(async (id) => {
      const c = document.querySelector(`#item-${id} canvas`), look = () => {
        const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, seen = new Set(); let on = 0;
        for (let p = 0; p < d.length; p += 4) { seen.add('#' + ((d[p] << 16) | (d[p + 1] << 8) | d[p + 2]).toString(16).padStart(6, '0')); if (d[p] | d[p + 1] | d[p + 2]) on++; }
        return { on: on / (d.length / 4), colours: [...seen] };
      };
      for (let i = 0; i < 40 && look().on < 0.05; i++) await new Promise((r) => setTimeout(r, 50));      // cover.js loads after the row is drawn
      return look();
    }, g.id);
    ok(`${g.exe}: the cover is painted`, lit.on > 0.05, String(lit.on));
    ok(`${g.exe}: in the four CGA colours only`, lit.colours.every((c) => CGA4.includes(c)), lit.colours.join(' '));
  }

  console.log('\nthe TV');
  const glass = await page.evaluate(() => __sharez.tv.glass);
  ok('the picture is drawn on glass (WebGL)', glass);
  await page.evaluate(() => __sharez.press('F2'));             // glass off: compare the picture itself
  for (let i = 0; i < games.length; i++) {
    const g = games[i];
    await page.evaluate((j) => __sharez.select(j), i);
    const up = await page.waitForFunction((id) => { const r = __sharez.reels.get(id); return r && (r.video ? r.video.ok : !__sharez.GAMES[__sharez.sel].tape && !!r.cover); }, g.id, { timeout: 8000 }).then(() => true, () => false);
    ok(`${g.exe}: ${g.tape ? 'its tape plays' : 'no tape, so its cover is the picture'}`, up);
    if (glass) {
      await page.waitForTimeout(500);
      const px = await page.evaluate(() => __sharez.tv.probe());
      ok(`${g.exe}: and there is a picture on the screen`, new Set(px.map((c) => c.join())).size > 1 && px.some((c) => c[0] + c[1] + c[2] > 60), JSON.stringify(px.slice(0, 4)));
    }
  }
  await page.evaluate(() => __sharez.press('F2'));
  ok('only the channel you are on is playing', await page.evaluate(() => [...document.querySelectorAll('.deck video')].filter((v) => !v.paused).length <= 1));
  const taped = games.findIndex((g) => g.tape);
  if (taped >= 0) {
    await page.evaluate((i) => { __sharez.select(i); }, taped); await page.waitForTimeout(300);
    await page.keyboard.press('Space');
    ok('SPACE holds the picture', await page.evaluate(() => __sharez.held && [...document.querySelectorAll('.deck video')].every((v) => v.paused)));
    await page.keyboard.press('Space');
    ok('...and lets it go', await page.waitForFunction(() => !__sharez.held && [...document.querySelectorAll('.deck video')].some((v) => !v.paused), null, { timeout: 4000 }).then(() => true, () => false));
  }
  await page.evaluate(() => { __sharez.select(0); __sharez.drift(); });
  ok('left alone, it changes channel by itself and leaves the address alone', await page.evaluate((id) => __sharez.auto && __sharez.sel === 1 && location.hash === `#${id}`, games[0].id));
  await page.keyboard.press('Shift');
  ok('...until somebody touches something', await page.evaluate(() => !__sharez.auto));

  console.log('\nkeys');
  await page.evaluate(() => __sharez.select(0));
  await page.keyboard.press('ArrowRight');
  const after = await page.evaluate(() => location.hash);
  ok('→ changes channel', after === `#${games[1 % games.length].id}`, after);
  await page.keyboard.press('F2');
  ok('F2 turns the tube off', await page.evaluate(() => document.documentElement.classList.contains('flat')));
  await page.keyboard.press('F2');
  ok('...and on', !(await page.evaluate(() => document.documentElement.classList.contains('flat'))));
  await page.keyboard.press('F1');
  ok('F1 opens help', await page.locator('#help').isVisible());
  await page.keyboard.press('Escape');
  ok('...and any key closes it', !(await page.locator('#help').isVisible()));
  await page.keyboard.press('3');
  ok('a number goes straight to that channel', games.length < 3 || await page.evaluate(() => __sharez.sel === 2));
  await page.keyboard.press('F3');
  const card = await page.locator('#card').innerText();
  ok('F3 opens the card, with how to play', await page.locator('#card').isVisible() && card.includes(games[Math.min(2, games.length - 1)].keys[0]), card.slice(0, 200));
  for (let i = 0; i < 5; i++) await page.keyboard.press('Tab');
  ok('...which keeps the focus inside it', await page.evaluate(() => !!document.activeElement.closest('#card')));
  await page.keyboard.press('Escape');
  ok('...and Escape closes it', !(await page.locator('#card').isVisible()));

  console.log('\na phone');
  const phone = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await phone.addInitScript(() => { try { sessionStorage.setItem('sharezBooted', '1'); } catch {} });
  await phone.goto(base, { waitUntil: 'load' });
  await phone.waitForFunction(() => window.__sharez && window.__sharez.ready);
  await phone.evaluate(() => __sharez.ready);
  for (const [w, h, name] of [[390, 844, 'a phone'], [360, 640, 'a small phone'], [844, 390, 'a phone on its side'], [320, 568, 'the smallest one']]) {
    await phone.setViewportSize({ width: w, height: h }); await phone.waitForTimeout(150);
    const m = await phone.evaluate(() => ({ over: document.documentElement.scrollWidth - innerWidth,
      small: [...document.querySelectorAll('.item, .slot, .run, .ghost, .fkeys button')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.height < 44 || r.width < 44); }).map((e) => e.id || e.textContent),
      run: document.getElementById('run').getBoundingClientRect().bottom <= innerHeight }));
    ok(`${name} (${w}x${h}): no sideways scroll`, m.over <= 0, `${m.over}px over`);
    ok(`${name}: every control is a 44px target`, m.small.length === 0, m.small.join(' '));
    ok(`${name}: RUN is on the first screen`, m.run);
  }
  await phone.setViewportSize({ width: 390, height: 844 });
  await phone.evaluate(() => {
    __sharez.select(0);
    const t = (type, x) => { const o = new Touch({ identifier: 1, target: document.getElementById('osd'), clientX: x, clientY: 200 }); document.getElementById('osd').dispatchEvent(new TouchEvent(type, { bubbles: true, touches: type === 'touchend' ? [] : [o], changedTouches: [o] })); };
    t('touchstart', 300); t('touchend', 120);
  });
  ok('a swipe on the picture changes channel', await phone.evaluate(() => __sharez.sel === 1 % __sharez.GAMES.length));
  await phone.close();

  console.log('\nnew since your last visit');
  const back = await browser.newContext({ viewport: { width: 1280, height: 860 } });
  const visit = await back.newPage();
  await visit.addInitScript(() => { try { sessionStorage.setItem('sharezBooted', '1'); } catch {} });
  const arrive = async (p) => { await p.goto(base, { waitUntil: 'load' }); await p.waitForFunction(() => window.__sharez && window.__sharez.ready); await p.evaluate(() => __sharez.ready); };
  const marked = (p) => p.evaluate(() => Object.fromEntries([...document.querySelectorAll('.item')].map((b) => [b.id.slice(5), b.querySelector('.mark').textContent]).filter((x) => x[1])));
  await arrive(visit);
  ok('a first visit marks nothing', Object.keys(await marked(visit)).length === 0, JSON.stringify(await marked(visit)));
  // the next visit is a new tab, with one program it never saw and one that has moved on
  const [fresh, moved2] = [games[0].id, games[1].id];
  await visit.evaluate(([a, b]) => { const s = JSON.parse(localStorage.getItem('sharezSeen')); delete s[a]; s[b] = '0'; localStorage.setItem('sharezSeen', JSON.stringify(s)); }, [fresh, moved2]);
  const again = await back.newPage();
  await again.addInitScript(() => { try { sessionStorage.setItem('sharezBooted', '1'); } catch {} });
  await arrive(again);
  const m1 = await marked(again);
  ok('the next one marks what is NEW and what is UPDATED, and nothing else', m1[fresh] === 'NEW' && m1[moved2] === 'UPDATED' && Object.keys(m1).length === 2, JSON.stringify(m1));
  const left = await again.evaluate((id) => { __sharez.run(0); const b = document.getElementById(`item-${id}`); return b.querySelector('.mark').textContent + b.getAttribute('aria-label'); }, fresh);
  ok('and takes it off the page it leaves behind, for the Back button', !/NEW|since your last visit/.test(left), left);
  await again.waitForURL(new RegExp(games[0].dir.replace(/\//g, '\\/') + '$'), { timeout: 5000 }).catch(() => {});
  await arrive(again);
  const m2 = await marked(again);
  ok('running one clears its mark and leaves the other', !m2[fresh] && m2[moved2] === 'UPDATED', JSON.stringify(m2));
  const many = games.findIndex((g) => g.players === '1-4');
  if (many >= 0) { await again.evaluate((i) => __sharez.select(i), many); ok('the info window says how many can play', /1–4 players/.test(await again.locator('#meta').textContent()), await again.locator('#meta').textContent()); }
  await back.close();

  console.log('\nasked for less motion, and no 3D');
  const calm = await browser.newPage({ viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' });
  await calm.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { return /webgl/.test(k) ? null : g.call(this, k, ...a); }; });
  await arrive(calm); await calm.waitForTimeout(500);
  ok('nothing plays by itself', await calm.evaluate(() => __sharez.held && !document.querySelector('.deck video') && document.getElementById('boot').hidden));
  ok('without WebGL the picture is still there', await calm.evaluate(() => { const e = document.querySelector('.deck.on > .up'); return !__sharez.tv.glass && !!e && (e.naturalWidth || e.width) > 0; }));
  await calm.close();

  console.log('\na pad on the launcher');
  const couch = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await couch.addInitScript(() => {
    try { sessionStorage.setItem('sharezBooted', '1'); } catch {}
    const btn = (p) => ({ pressed: p, touched: p, value: p ? 1 : 0 });
    window.__p = { down: [9], x: 0 };                              // START still held from the game that sent you home
    navigator.getGamepads = () => [{ connected: true, mapping: 'standard', buttons: Array.from({ length: 17 }, (_, i) => btn(window.__p.down.includes(i))), axes: [window.__p.x, 0, 0, 0] }];
  });
  await arrive(couch);
  const tapPad = async (d) => { await couch.evaluate((x) => { __p.down = x; }, d); await couch.waitForTimeout(120); await couch.evaluate(() => { __p.down = []; }); await couch.waitForTimeout(120); };
  const s0 = await couch.evaluate(() => __sharez.sel);
  await tapPad([]); await tapPad([15]);
  ok('the d-pad changes channel, one press one channel', await couch.evaluate((a) => __sharez.sel === (a + 1) % __sharez.GAMES.length, s0));
  await tapPad([3]); ok('Y opens the card', await couch.locator('#card').isVisible());
  await tapPad([1]); ok('B closes it', !(await couch.locator('#card').isVisible()));
  ok('the bar has a lamp for the pad', (await couch.locator('#pads').textContent()) === 'P1');
  await tapPad([0]); await couch.waitForURL((u) => /\/[a-z0-9-]+\/$/.test(u.pathname), { timeout: 5000 }).catch(() => {});
  ok('A runs it', /\/[a-z0-9-]+\/$/.test(new URL(couch.url()).pathname), couch.url());
  await couch.close();

  console.log('\nlib/input.js reads a gamepad (through hello/)');
  if (games.some((g) => g.id === 'hello')) {
    const pad = await browser.newPage({ viewport: { width: 960, height: 600 } });
    const perr = [];
    pad.on('pageerror', (e) => perr.push(e.message));
    // a fake standard-mapping pad: A held, left stick pushed right
    await pad.addInitScript(() => {
      const btn = (p) => ({ pressed: p, touched: p, value: p ? 1 : 0 });
      window.__fakePad = { a: false, x: 0 };
      navigator.getGamepads = () => [{ id: 'Fake Pad (STANDARD GAMEPAD)', index: 0, connected: true, mapping: 'standard',
        buttons: Array.from({ length: 17 }, (_, i) => btn(i === 0 && window.__fakePad.a)), axes: [window.__fakePad.x, 0, 0, 0] }];
    });
    await pad.goto(base + 'hello/', { waitUntil: 'load' });
    await pad.waitForFunction(() => window.__hello);
    const x0 = await pad.evaluate(() => __hello.ship.x);
    await pad.evaluate(() => { __fakePad.x = 1; });
    await pad.waitForTimeout(400);
    const moved = await pad.evaluate(() => ({ x: __hello.ship.x, device: __hello.input.device }));
    ok('the left stick flies the ship', moved.x > x0 + 5, `${x0} -> ${moved.x}`);
    ok('...and the device reads "pad"', moved.device === 'pad', moved.device);
    await pad.evaluate(() => { __fakePad.a = true; });
    await pad.waitForTimeout(100);
    const shots = await pad.evaluate(() => __hello.shots.length);
    ok('A fires (one press, one shot)', shots === 1, String(shots));
    ok('the starter runs without errors', perr.length === 0, perr.join(' | '));
    await pad.close();
  } else ok('hello/ is on the disk (the starter and pad test)', false);

  console.log('\nRUN');
  await page.evaluate(() => __sharez.select(0));
  await page.keyboard.press('Enter');
  await page.waitForURL(new RegExp(games[0].dir.replace(/\//g, '\\/') + '$'), { timeout: 5000 }).catch(() => {});
  ok('ENTER runs the selected program', page.url().endsWith(games[0].dir), page.url());
  await page.waitForSelector('.arcade-home', { timeout: 8000 }).catch(() => {});
  ok('the program gets a ◄ SHAREZ button home', await page.locator('.arcade-home').count() === 1);
  await page.locator('.arcade-home').click();
  await page.waitForURL((u) => u.href.split('#')[0] === base, { timeout: 5000 }).catch(() => {});
  await page.waitForFunction(() => window.__sharez && window.__sharez.ready); await page.evaluate(() => __sharez.ready);
  ok('...which comes back here', page.url().split('#')[0] === base, page.url());
  ok('...on the channel you left', await page.evaluate((id) => __sharez.GAMES[__sharez.sel].id === id, games[0].id));

  ok('no errors on the launcher', errors.length === 0, errors.join(' | '));
  console.log(`\n${pass}/${pass + fail} passed`);
  await browser.close(); server.close();
  process.exit(fail ? 1 : 0);
})();
