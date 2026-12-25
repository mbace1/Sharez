// run.cjs — Dustwake, played. Three parts:
//   1. the bot (bot.js) finishes every chapter and holds a house in Holdout
//   2. the moment in each chapter plays, is skipped and is begun again (moments.js; Pump Line's is truck.js); nothing goes through anything (solid.js): beams, boards, dredgers and what lies about
//   3. a phone-sized page and a desktop one, driven by real taps and keys: start,
//      move, change the view, pause, resume; nothing throws, nothing is off screen
// node dustwake/test/run.cjs [chapter | solid | glass]      needs playwright; CHROMIUM=/path to use another browser
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '../..'), only = process.argv[2];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
let bad = 0; const ok = (yes, what) => { console.log(`${yes ? 'ok  ' : 'FAIL'}  ${what}`); if (!yes) bad++; };
(async () => {
  await new Promise((r) => server.listen(0, r)); const base = `http://127.0.0.1:${server.address().port}/dustwake/?debug&quality=low`;
  const guess = ['/usr/bin/google-chrome', '/opt/pw-browsers/chromium'].find((p) => fs.existsSync(p) && fs.statSync(p).isFile()), exe = process.env.CHROMIUM || (fs.existsSync(chromium.executablePath()) ? undefined : guess);
  const browser = await chromium.launch({ executablePath: exe, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const open = async (opts, q) => { const c = await browser.newContext(opts), p = await c.newPage(), errors = []; p.on('pageerror', (e) => errors.push(e.message)); p.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); }); await p.goto(base + q); await p.waitForFunction(() => window.__dw && window.__dw.ready, null, { timeout: 120000 }); return { c, p, errors }; };
  const bot = fs.readFileSync(path.join(__dirname, 'bot.js'), 'utf8');
  for (const id of ['breakdown', 'mainstreet', 'pumpline', 'boneyard', 'quarry', 'mother', 'holdout']) {
    if (only && only !== id) continue; let won = false, log = '', tries = 0, errs = [];
    while (!won && tries++ < 6) { const { c, p, errors } = await open({ viewport: { width: 480, height: 270 } }, `&hold&chapter=${id}`); await p.evaluate(bot); log = await p.evaluate((k) => PLAYS[k](), id).catch((e) => `threw ${e.message}`); won = /^end: won|^WON$/m.test(log); errs = errors; await c.close(); if (errors.length) break; }
    ok(won && !errs.length, `${id}: played to the end${tries > 1 ? ` (try ${tries})` : ''}`); if (!won || errs.length) console.log(log, errs);
  }
  for (const id of ['breakdown', 'mainstreet', 'boneyard', 'quarry', 'mother']) { if (only && only !== id) continue; const { c, p, errors } = await open({ viewport: { width: 480, height: 270 } }, `&hold&chapter=${id}`); await p.evaluate(fs.readFileSync(path.join(__dirname, 'moments.js'), 'utf8')); const log = await p.evaluate((k) => MOMENT(k), id).catch((e) => `FAIL  ${id}'s moment: threw ${e.message}`); console.log(log); bad += (log.match(/^FAIL/gm) || []).length; ok(!errors.length, `${id}'s moment: nothing threw`); await c.close(); }
  if (!only || only === 'pumpline') { const { c, p, errors } = await open({ viewport: { width: 480, height: 270 } }, '&hold&chapter=pumpline'), log = await p.evaluate(fs.readFileSync(path.join(__dirname, 'truck.js'), 'utf8')).catch((e) => `FAIL  truck: threw ${e.message}`); console.log(log); bad += (log.match(/^FAIL/gm) || []).length; ok(!errors.length, 'truck: nothing threw'); await c.close(); }
  if (!only || only === 'solid') { const { c, p, errors } = await open({ viewport: { width: 320, height: 180 } }, '&hold&chapter=boneyard'), log = await p.evaluate(`(() => {${fs.readFileSync(path.join(__dirname, 'solid.js'), 'utf8')}})()`).catch((e) => `FAIL  solid: threw ${e.message}`); console.log(log); bad += (log.match(/^FAIL/gm) || []).length; ok(!errors.length, 'solid: nothing threw'); await c.close(); }
  if (!only || only === 'glass') for (const [name, opts, touch] of [['phone 412x915', { viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }, true], ['desktop 1280x720', { viewport: { width: 1280, height: 720 } }, false]]) {
    const { c, p, errors } = await open(opts, ''), press = async (sel) => { const r = await p.evaluate((s) => { const e = document.querySelector(s), b = e.getBoundingClientRect(), x = b.x + b.width / 2, y = b.y + b.height / 2, t = document.elementFromPoint(x, y); return { x, y, hit: !!t && (t === e || e.contains(t)), w: b.width, h: b.height, in: b.left >= -1 && b.right <= innerWidth + 1 && b.top >= -1 && b.bottom <= innerHeight + 1 }; }, sel); ok(r.hit && r.in && r.w >= 43 && r.h >= 43, `${name}: ${sel} can be pressed`); if (touch) await p.touchscreen.tap(r.x, r.y); else await p.mouse.click(r.x, r.y); };
    const until = (f, what) => p.waitForFunction(f, null, { timeout: 60000 }).then(() => ok(true, `${name}: ${what}`), () => ok(false, `${name}: ${what}`));
    await until(() => __dw.info().state === 'title', 'title'); await press('#goBtn'); await until(() => __dw.info().state === 'play', 'plays'); await p.evaluate(() => { __dw.cam.intro = null; __dw.player.god = true; }); await p.waitForTimeout(1500);
    if (touch) { await press('#bView'); await until(() => __dw.info().fp, 'first person'); await press('#pauseBtn'); await until(() => __dw.info().state === 'pause', 'paused'); await press('#resumeBtn'); }
    else { const z = await p.evaluate(() => { window.z0 = __dw.player.z; }); void z; await p.keyboard.down('KeyW'); await until(() => __dw.player.z > window.z0 + 1.5, 'walks'); await p.keyboard.up('KeyW'); await p.keyboard.press('KeyV'); await until(() => __dw.info().fp, 'first person'); await p.keyboard.press('Escape'); await until(() => __dw.info().state === 'pause', 'paused'); await p.keyboard.press('Escape'); }
    await until(() => __dw.info().state === 'play', 'resumes'); ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name}: no sideways scroll`); ok(!errors.length, `${name}: nothing threw`); if (errors.length) console.log(errors); await c.close();
  }
  await browser.close(); server.close(); console.log(bad ? `\n${bad} failed` : '\nall good'); process.exitCode = bad ? 1 : 0;
})().catch((e) => { console.error(e); process.exit(1); });
