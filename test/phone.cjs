// SHAREZ on a phone held upright:  NODE_PATH=$(npm root -g) node test/phone.cjs [program]
//
// Every program on the disk, by touch, on a Pixel 10 Pro's glass (410 × 914 CSS pixels
// with the whole screen, camera hole and home bar included), under Chrome's address bar
// (410 × 780), and on the smallest plain 9:16 (360 × 640). Each must open without an
// error, fill the glass, never scroll sideways, and keep the way home a thumb wide. Then
// the starter is played with two real fingers, because every new program copies it.
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const { pathToFileURL } = require('node:url'), { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.wasm': 'application/wasm' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('404'); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
let pass = 0, fail = 0; const ok = (name, cond, info = '') => { if (cond) { pass++; console.log('  ok  ', name); } else { fail++; console.log('  FAIL', name, info); } };
const GLASS = [[410, 914, 44, 20], [410, 780, 0, 0], [360, 640, 0, 0]];

(async () => {
  const { writeDisk } = await import(pathToFileURL(path.join(ROOT, 'tools/disk.mjs')).href);
  const only = process.argv[2], games = writeDisk().filter((g) => !only || g.id === only);
  await new Promise((r) => server.listen(0, r)); const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const phone = async ([w, h, top, bottom], dir) => {
    const c = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: true, hasTouch: true }), p = await c.newPage(), errors = [];
    p.on('pageerror', (e) => errors.push(e.message)); await p.route(/fonts\.(googleapis|gstatic)/, (r) => r.abort());
    p.cdp = await c.newCDPSession(p); if (top) await p.cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top, topMax: top, bottom, bottomMax: bottom } }).catch(() => {});
    await p.goto(base + dir, { waitUntil: 'load' }); p.errors = errors; return p;
  };

  // three pages at a time: a phone page is a whole 3D game, and this machine is not a phone
  const jobs = games.flatMap((g) => GLASS.map((s) => [g, s]));
  const lines = {};
  await Promise.all(Array.from({ length: 3 }, async () => {
    for (let j; (j = jobs.shift());) {
      const [g, s] = j, p = await phone(s, g.dir), at = `${s[0]}×${s[1]}`; let r = null;
      for (let i = 0; i < 100; i++) {   // up to 25 s: beside two other games a slow machine folds the button late
        r = await p.evaluate(() => {
          const c = [...document.querySelectorAll('canvas')].map((e) => e.getBoundingClientRect()).sort((a, b) => b.width * b.height - a.width * a.height)[0], home = document.querySelector('.arcade-home');
          return { over: document.documentElement.scrollWidth - innerWidth, wide: c ? c.width / innerWidth : 0, tall: c ? c.height / innerHeight : 0, home: home && home.classList.contains('folded') ? home.getBoundingClientRect().toJSON() : null, cover: /viewport-fit=cover/.test(document.querySelector('meta[name=viewport]')?.content || '') };
        }).catch(() => null);
        if (r && r.home && r.home.width <= 60 && r.tall > 0.5) break; await p.waitForTimeout(250);
      }
      (lines[g.id] ||= []).push([at, r, p.errors.slice()]); await p.context().close();
    }
  }));
  for (const g of games) for (const [at, r, errors] of lines[g.id]) {
    console.log(`${g.exe} on ${at}`);
    ok('opens without an error', !errors.length, errors.join(' | '));
    ok('fills the glass', r && r.wide > 0.95 && r.tall > 0.95, r && `${(r.wide * 100).toFixed(0)}% × ${(r.tall * 100).toFixed(0)}%`);
    ok('no sideways scroll', r && r.over <= 0, r && `${r.over}px`);
    ok('the way home is a thumb wide, no wider, below the camera hole', r && r.home && r.home.width >= 44 && r.home.width <= 60 && r.home.height >= 44 && r.home.height <= 60 && (!/914/.test(at) || r.home.top >= 44), r && JSON.stringify(r.home));
    ok('draws to the edges (viewport-fit=cover)', r && r.cover);
  }

  if (!only || only === 'hello') {
    console.log('HELLO.EXE, two thumbs'); const p = await phone(GLASS[0], 'hello/'); await p.waitForFunction(() => window.__hello);
    const spot = (n) => p.evaluate((n) => { const e = [...document.querySelectorAll('.sz-btn')].find((b) => b.textContent === n), r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width }; }, n), fire = await spot('FIRE'), snd = await spot('SND');
    ok('FIRE is at least 64 px across', fire.w >= 64, String(fire.w));
    const touch = (type, ...pts) => p.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([id, x, y]) => ({ id, x, y })) });
    const x0 = await p.evaluate(() => __hello.ship.x), L = [1, 90, 780]; await touch('touchStart', L); await touch('touchMove', [1, 140, 780]); await touch('touchStart', [1, 140, 780], [2, fire.x, fire.y]); await p.waitForTimeout(250);
    const both = await p.evaluate(() => ({ x: __hello.ship.x, shots: __hello.shots.length, dev: __hello.input.device })); ok('the left thumb flies while the right one fires', both.x > x0 + 4 && both.shots >= 1 && both.dev === 'touch', JSON.stringify([x0, both]));
    await touch('touchMove', [1, 140, 780], [2, snd.x, snd.y]); await p.waitForTimeout(120); const slid = await p.evaluate(() => [__hello.input.down('a'), __hello.input.down('b')]); ok('a thumb slides from FIRE to SND', !slid[0] && slid[1], String(slid));
    await touch('touchEnd'); await p.waitForTimeout(120); const up = await p.evaluate(() => [__hello.input.down('b'), __hello.input.stick().x]); ok('and lifting both lets go of everything', !up[0] && up[1] === 0, String(up)); ok('no errors', !p.errors.length, p.errors.join());
    const full = () => p.evaluate(() => !!document.fullscreenElement); ok('a tap takes the whole screen', await full());
    await p.evaluate(() => document.exitFullscreen()); await p.waitForTimeout(700); await p.touchscreen.tap(200, 300); await p.waitForTimeout(300); ok('and leaving it is not argued with', !(await full())); await p.context().close();
  }
  if (!only) {
    console.log('the launcher'); const p = await phone(GLASS[0], ''); await p.waitForFunction(() => window.__sharez && window.__sharez.ready); await p.evaluate(() => __sharez.ready); await p.waitForTimeout(300);
    const run = await p.evaluate(() => { const r = document.getElementById('run').getBoundingClientRect(); return [r.top, r.bottom, r.height, innerHeight]; }); ok('RUN is on the first screen', run[1] <= run[3] && run[2] >= 44, String(run));
    const m = await p.evaluate(async () => { const l = document.querySelector('link[rel=manifest]').href, m = await (await fetch(l)).json(); return { d: m.display, icons: await Promise.all(m.icons.map(async (i) => (await fetch(new URL(i.src, l))).status)) }; }); ok('it can go on the home screen, with no browser bars', m.d === 'fullscreen' && m.icons.every((s) => s === 200), JSON.stringify(m)); await p.context().close();
  }
  await browser.close(); server.close(); console.log(`\n${pass} ok, ${fail} failed`); process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
