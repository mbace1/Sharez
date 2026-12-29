// The race display for one player on every size of screen: where you are, what is in your hand and what to do now, all readable and nothing on top of anything.
//   NODE_PATH=$(npm root -g) node test/hud.cjs [wide tv side phone small]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), root = path.join(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.css': 'text/css', '.woff2': 'font/woff2' }, SIZES = { wide: [1280, 720], tv: [1024, 576], side: [844, 390, 1], phone: [412, 915, 1], small: [360, 640, 1] };
const only = process.argv.slice(2), list = Object.keys(SIZES).filter(k => !only.length || only.includes(k)); let bad = 0; const ok = (on, what) => { console.log((on ? '  ok   ' : '  FAIL ') + what); if (!on) bad++; };
(async () => {
  const server = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(e ? '' : d); }); });
  await new Promise(r => server.listen(0, r)); const base = `http://localhost:${server.address().port}/tooberz/`;
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const k of list) {
    const [width, height, touch] = SIZES[k], p = await (await browser.newContext({ viewport: { width, height }, hasTouch: !!touch, isMobile: !!touch, deviceScaleFactor: 1, reducedMotion: 'reduce' })).newPage(), errors = []; p.setDefaultTimeout(60000); p.on('pageerror', e => errors.push(e.message));
    await p.goto(base + '?seed=7&course=kalja-kellunta'); await p.waitForFunction(() => window.__tz?.mode === 'lobby', null, { polling: 100 });
    await p.evaluate(t => __tz.debug.start([t], 7), touch ? 'touch' : 'kb1'); await p.waitForFunction(() => __tz.mode === 'play', null, { polling: 100 });
    if (touch) await p.touchscreen.tap(width / 2, height * .4); await p.evaluate(() => __tz.debug.advance(60 * 8)); await p.waitForFunction(() => __tz.view.chasing && __tz.sim.time > 4, null, { polling: 100 }); await p.waitForTimeout(300);
    const look = () => p.evaluate(() => {
      const box = e => { if (!e || !e.checkVisibility()) return null; const r = e.getBoundingClientRect(); if (!r.width) return null; return [r.left, r.top, r.right, r.bottom].map(Math.round); }, q = s => box(document.querySelector(s));
      return { w: innerWidth, h: innerHeight, place: q('#sc0'), size: parseFloat(getComputedStyle(document.querySelector('#sc0')).fontSize), says: document.querySelector('#sc0').textContent, item: q('#it0'), words: q('#st0'), bar: q('#cd0 .pull'),
        clock: q('.clock'), track: q('.course'), hop: q('#thop'), use: q('#tuse'), pause: q('#tpause'), home: q('.arcade-home'), pic: q(document.body.classList.contains('touch') ? '#tuse .ic svg' : '#it0 .ic svg'), it: document.querySelector('#it0').textContent,
        tag: [...document.querySelectorAll('.tag')].some(e => e.checkVisibility()), cpus: [...document.querySelectorAll('.card.cpu')].some(e => e.checkVisibility()) };
    });
    const hit = (a, b) => a && b && a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3], names = ['place', 'item', 'words', 'bar', 'clock', 'track', 'hop', 'use', 'pause', 'home'];
    const clash = o => { const out = []; names.forEach((a, i) => names.slice(i + 1).forEach(b => { if (hit(o[a], o[b])) out.push(a + ' on ' + b); })); for (const a of names) if (o[a] && (o[a][0] < 0 || o[a][1] < 0 || o[a][2] > o.w || o[a][3] > o.h)) out.push(a + ' off the glass'); return out; };
    const a = await look(); ok(/^\d(st|nd|rd|th)$/.test(a.says) && a.size >= 20 && a.place && !clash(a).length, `${k}: your place is up, big (${a.says}, ${a.size.toFixed(0)}px) and clear of everything (${clash(a)})`);
    ok(!a.cpus && !a.tag, `${k}: nobody has to be told who they are, and the computers have no cards`);
    const C = () => p.evaluate(() => { const c = document.getElementById('coach'), r = c.getBoundingClientRect(); return { on: c.checkVisibility(), says: c.innerText.replace(/\s+/g, ' '), rows: [...c.children].filter(e => !e.hidden && !e.classList.contains('did')).length, r: [r.left, r.top, r.right, r.bottom] }; });
    const c = await C(); ok(c.on && (touch ? /drag here/i.test(c.says) : /W A S D/.test(c.says) && /SPACE/.test(c.says) && /Q/.test(c.says)) && !['place', 'clock', 'track', 'hop', 'use'].some(n => hit(a[n], c.r)), `${k}: a first race says what to press (${c.says})`);
    if (touch) { const z = [width * .27, height * .7], cdp = await p.context().newCDPSession(p); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: z[0], y: z[1] }] }); for (let i = 1; i < 6; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: z[0], y: z[1] - i * 12 }] });
      await p.waitForFunction(() => document.getElementById('coach').hidden, null, { polling: 100, timeout: 60000 }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
    else { for (const key of ['KeyW', 'Space', 'KeyQ']) { const n = (await C()).rows; await p.keyboard.down(key); await p.waitForFunction(n => [...document.getElementById('coach').children].filter(e => !e.hidden && !e.classList.contains('did')).length < n, n, { polling: 100, timeout: 60000 }); await p.keyboard.up(key); } await p.waitForFunction(() => document.getElementById('coach').hidden, null, { polling: 100, timeout: 60000 }); }
    ok(await p.evaluate(() => localStorage.getItem('tooberz:knows').includes('paddle')), `${k}: and each of them goes once it has been done, for good`);
    // the longest thing it ever says, with a full bar under it, and something in the hand
    await p.evaluate(() => { __tz.debug.give(0, 'squirt'); const st = document.getElementById('st0'), pl = document.getElementById('pl0'); st.textContent = 'STUCK! PADDLE TOGETHER!'; pl.style.width = '100%'; Object.defineProperty(st, 'textContent', { set() {}, get: () => '' }); Object.defineProperty(pl.style, 'width', { set() {} }); });
    await p.waitForFunction(() => document.querySelector(document.body.classList.contains('touch') ? '#tuse .ic svg' : '#it0 .ic svg'), null, { polling: 100 }); await p.waitForTimeout(200);
    const b = await look(); ok(b.words && b.bar && b.pic && b.pic[2] - b.pic[0] >= 30 && !clash(b).length, `${k}: what is in your hand is a picture (${b.pic && b.pic[2] - b.pic[0]}px), and the longest word fits (${clash(b)})`);
    if (k === 'wide') {
      const kinds = await p.evaluate(async () => { const [{ icon }, { WEAPONS }] = await Promise.all([import('./js/icons.js?v=32'), import('./js/sim.js?v=32')]); return Object.keys(WEAPONS).filter(w => !icon(w)); });
      ok(!kinds.length, `everything a crate can hold has a drawing (${kinds})`);
      const up = await p.evaluate(async () => { const { sim } = __tz, order = []; for (const n of [1, 2, 3, 8]) { const old = sim.step; sim.step = () => {}; sim.tubers[0].rank = n; await new Promise(r => setTimeout(r, 0)); const t = performance.now(); while (document.getElementById('sc0').textContent[0] !== String(n) && performance.now() - t < 9000) await new Promise(r => setTimeout(r, 30)); order.push([document.getElementById('sc0').textContent, document.getElementById('cd0').dataset.place, getComputedStyle(document.getElementById('sc0')).color]); sim.step = old; } return order; });
      ok(up.every(([s, p], i) => s[0] === String([1, 2, 3, 8][i]) && p === s[0]) && new Set(up.map(u => u[2])).size === 4, `first is gold, and second, third and the rest are not (${up.map(u => u[0] + ' ' + u[2])})`);
    }
    ok(!errors.length, `${k}: no errors ${errors}`); await p.close();
  }
  await browser.close(); server.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
