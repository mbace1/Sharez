// SHAREZ smoke gate:  NODE_PATH=$(npm root -g) node test/smoke.cjs
//
// Serves the repo on a free port, opens the launcher in Chromium, and checks
// what a person would: one entry per catalogue program, every cover painted,
// every game folder answering, the version read off each game's own log,
// keyboard selection and RUN, F2, a phone with no sideways scroll, 44px
// targets — and that a game launched from here gets its way home.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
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

(async () => {
  await new Promise((r) => server.listen(0, r));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 860 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/fonts\.(googleapis|gstatic)/.test(m.text())) errors.push(m.text()); });
  await page.addInitScript(() => { try { sessionStorage.setItem('sharezBooted', '1'); } catch {} });
  await page.goto(base, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__sharez);
  const { GAMES } = await import(path.join(ROOT, 'hub/games.js')).catch(() => ({ GAMES: null })) || {};
  const games = GAMES || await page.evaluate(() => __sharez.GAMES.map((g) => ({ ...g })));

  console.log('the listing');
  ok(`one entry per program (${games.length})`, await page.locator('.item').count() === games.length && games.length > 0);
  for (const g of games) {
    const r = await page.request.get(base + g.dir);
    ok(`${g.exe} opens (${g.dir})`, r.status() === 200, String(r.status()));
  }
  await page.waitForFunction((n) => Object.keys(__sharez.versions).length >= n, games.filter((g) => g.log).length, { timeout: 5000 }).catch(() => {});
  const vers = await page.evaluate(() => __sharez.versions);
  ok('each version is read off the game\'s own log', games.every((g) => !g.log || (vers[g.id] && /^\d/.test(vers[g.id].v))), JSON.stringify(vers));

  console.log('\nthe covers');
  for (let i = 0; i < games.length; i++) {
    await page.evaluate((j) => __sharez.select(j), i);
    const lit = await page.evaluate(() => {
      const c = document.getElementById('cover'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      const seen = new Set(); let on = 0;
      for (let p = 0; p < d.length; p += 4) { seen.add((d[p] << 16) | (d[p + 1] << 8) | d[p + 2]); if (d[p] | d[p + 1] | d[p + 2]) on++; }
      return { on: on / (d.length / 4), colours: [...seen].map((n) => '#' + n.toString(16).padStart(6, '0')) };
    });
    ok(`${games[i].exe}: the cover is painted`, lit.on > 0.15, String(lit.on));
    ok(`${games[i].exe}: in the four CGA colours only`, lit.colours.every((c) => ['#000000', '#55ffff', '#ff55ff', '#ffffff'].includes(c)), lit.colours.join(' '));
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
  await phone.waitForFunction(() => window.__sharez);
  const over = await phone.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  ok('no sideways scroll at 390px', over <= 0, `${over}px over`);
  const small = await phone.evaluate(() => [...document.querySelectorAll('.item, .run, .fkeys button')]
    .map((e) => e.getBoundingClientRect()).filter((r) => r.width && r.height < 44).length);
  ok('every control is a 44px target', small === 0, `${small} small`);
  await phone.close();

  console.log('\nRUN');
  await page.evaluate(() => __sharez.select(0));
  await page.keyboard.press('Enter');
  await page.waitForURL(new RegExp(games[0].dir.replace(/\//g, '\\/') + '$'), { timeout: 5000 }).catch(() => {});
  ok('ENTER runs the selected program', page.url().endsWith(games[0].dir), page.url());
  await page.waitForSelector('.arcade-home', { timeout: 8000 }).catch(() => {});
  ok('the game gets a ◄ SHAREZ button home', await page.locator('.arcade-home').count() === 1);
  await page.locator('.arcade-home').click();
  await page.waitForURL((u) => u.href.split('#')[0] === base, { timeout: 5000 }).catch(() => {});
  ok('...which comes back here', page.url().split('#')[0] === base, page.url());

  ok('no errors on the launcher', errors.length === 0, errors.join(' | '));
  console.log(`\n${pass}/${pass + fail} passed`);
  await browser.close(); server.close();
  process.exit(fail ? 1 : 0);
})();
