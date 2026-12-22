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
  '.json': 'application/json', '.md': 'text/markdown', '.png': 'image/png', '.jpg': 'image/jpeg', '.wasm': 'application/wasm' };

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
  const games = writeDisk();
  await new Promise((r) => server.listen(0, r));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 860 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/fonts\.(googleapis|gstatic)/.test(m.text())) errors.push(m.text()); });
  await page.addInitScript(() => { try { sessionStorage.setItem('sharezBooted', '1'); } catch {} });
  await page.goto(base, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__sharez && window.__sharez.ready);
  await page.evaluate(() => __sharez.ready);

  console.log('the listing');
  ok(`one entry per program (${games.length})`, await page.locator('.item').count() === games.length && games.length > 0);
  for (const g of games) {
    const r = await page.request.get(base + g.dir);
    ok(`${g.exe} opens (${g.dir})`, r.status() === 200, String(r.status()));
  }
  ok('every program with a log shows its version', games.every((g) => !g.log || g.version), JSON.stringify(games.map((g) => [g.id, g.version])));

  console.log('\nthe covers');
  for (let i = 0; i < games.length; i++) {
    await page.evaluate((j) => __sharez.select(j), i);
    await page.waitForTimeout(250);                     // a cover module loads on first show
    const lit = await page.evaluate(() => {
      const c = document.getElementById('cover'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      const seen = new Set(); let on = 0;
      for (let p = 0; p < d.length; p += 4) { seen.add('#' + ((d[p] << 16) | (d[p + 1] << 8) | d[p + 2]).toString(16).padStart(6, '0')); if (d[p] | d[p + 1] | d[p + 2]) on++; }
      return { on: on / (d.length / 4), colours: [...seen] };
    });
    ok(`${games[i].exe}: the cover is painted`, lit.on > 0.05, String(lit.on));
    ok(`${games[i].exe}: in the four CGA colours only`, lit.colours.every((c) => CGA4.includes(c)), lit.colours.join(' '));
  }

  console.log('\nkeys');
  await page.evaluate(() => __sharez.select(0));
  await page.keyboard.press('ArrowDown');
  const after = await page.evaluate(() => location.hash);
  ok('↓ moves the selection (and wraps)', after === `#${games[1 % games.length].id}`, after);
  await page.keyboard.press('F2');
  ok('F2 turns the tube off', await page.evaluate(() => document.documentElement.classList.contains('flat')));
  await page.keyboard.press('F2');
  ok('...and on', !(await page.evaluate(() => document.documentElement.classList.contains('flat'))));
  await page.keyboard.press('F1');
  ok('F1 opens help', await page.locator('#help').isVisible());
  await page.keyboard.press('Escape');
  ok('...and any key closes it', !(await page.locator('#help').isVisible()));

  console.log('\na phone');
  const phone = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await phone.addInitScript(() => { try { sessionStorage.setItem('sharezBooted', '1'); } catch {} });
  await phone.goto(base, { waitUntil: 'load' });
  await phone.waitForFunction(() => window.__sharez && window.__sharez.ready);
  await phone.evaluate(() => __sharez.ready);
  const over = await phone.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  ok('no sideways scroll at 390px', over <= 0, `${over}px over`);
  const small = await phone.evaluate(() => [...document.querySelectorAll('.item, .run, .fkeys button')]
    .map((e) => e.getBoundingClientRect()).filter((r) => r.width && r.height < 44).length);
  ok('every control is a 44px target', small === 0, `${small} small`);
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
  ok('...which comes back here', page.url().split('#')[0] === base, page.url());

  ok('no errors on the launcher', errors.length === 0, errors.join(' | '));
  console.log(`\n${pass}/${pass + fail} passed`);
  await browser.close(); server.close();
  process.exit(fail ? 1 : 0);
})();
