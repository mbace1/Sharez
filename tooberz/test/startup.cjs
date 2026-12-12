// Startup regressions at the same path prefix as GitHub Pages.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.png':'image/png','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{
 const pathname = new URL(req.url, 'http://localhost').pathname;
 if (!pathname.startsWith('/Sharez/')) { res.writeHead(404); res.end(); return; }
 let f = path.join(root, pathname.slice('/Sharez/'.length));
 if(fs.existsSync(f)&&fs.statSync(f).isDirectory()) f=path.join(f,'index.html');
 if(!f.startsWith(root+'/')||!fs.existsSync(f)){res.writeHead(404);res.end();return}
 res.setHeader('content-type',mime[path.extname(f)]||'application/octet-stream');
 fs.createReadStream(f).pipe(res);
});
(async () => {
  let browser;
  try {
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const base = 'http://127.0.0.1:' + server.address().port + '/Sharez/tooberz/';
    browser = await chromium.launch({ args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
    const phone = {viewport:{width:412,height:891},deviceScaleFactor:2.625,hasTouch:true,isMobile:true};
    const p = await browser.newPage(phone);
    const errors = [];
    p.on('pageerror', e => errors.push(e.message));
    await p.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(kind, ...args) {
        if (kind.startsWith('webgl')) return null;
        return get.call(this, kind, ...args);
      };
    });
    let unblock;
    const hold = new Promise(resolve => { unblock = resolve; });
    await p.route('**/vendor/rapier.mjs', async route => { await hold; await route.continue(); });
    await p.goto(base + '?course=dam-break', {waitUntil:'domcontentloaded'});
    assert(await p.locator('#boot-status').isVisible());
    assert(!(await p.locator('#lobby').isVisible()), 'never show a dead lobby while imports are delayed');
    await p.waitForFunction(() => !document.querySelector('#boot-actions').hidden, null, {timeout:14000});
    assert.match(await p.locator('#boot-lite').getAttribute('href'), /course=dam-break&graphics=compatible$/);
    unblock();
    await p.waitForFunction(() => window.__tz?.mode==='lobby' && __tz.view.compatible);
    assert(await p.locator('#graphics-mode').isVisible());
    assert(!(await p.locator('#boot-status').isVisible()));
    await p.locator('#count').tap();
    await p.waitForFunction(() => __tz.seats.includes('touch'));
    if (await p.locator('#count').isVisible()) await p.locator('#count').tap();
    await p.waitForFunction(() => __tz.mode==='play');
    const before = await p.evaluate(() => {
      __tz.debug.advance(200);
      return __tz.sim.tubers[0].s;
    });
    const cdp = await p.context().newCDPSession(p);
    const drag = (type, pts) => cdp.send('Input.dispatchTouchEvent', {type,touchPoints:pts});
    await drag('touchStart', [{x:90,y:720}]);
    await drag('touchMove', [{x:90,y:650}]);
    const after = await p.evaluate(() => {
      __tz.debug.advance(120);
      const view = __tz.view;
      view.update(.033);
      const cam = view.camera;
      const near = view.toScreen(cam.x+2,cam.y-5,cam.z-9);
      const far = view.toScreen(cam.x+2,cam.y-5,cam.z-30);
      const high = view.toScreen(cam.x+2,cam.y-3,cam.z-9);
      const perspective = near.x-view.w/2 > 2*(far.x-view.w/2) && high.y < near.y-10;
      const pix = view.ctx.getImageData(0,0,view.canvas.width,view.canvas.height).data;
      const palette = new Set();
      for (let i=0;i<pix.length;i+=72) palette.add(pix[i]+','+pix[i+1]+','+pix[i+2]);
      return { s:__tz.sim.tubers[0].s, active:__tz.input.touch.mz < 0, perspective, colors:palette.size, course:__tz.R.id,
        overflow:document.documentElement.scrollWidth>innerWidth};
    });
    await drag('touchEnd', []);
    assert(after.s > before + 2 && after.active && after.perspective && after.colors > 12 && after.course === 'dam-break' && !after.overflow, JSON.stringify(after));
    assert.deepEqual(errors,[]);
    console.log('Delayed startup and WebGL-disabled Dam Break: touch joins, steers, and paints in portrait.');
    await p.close();

    const gone = await browser.newPage(phone);
    await gone.route('**/vendor/rapier.mjs', route => route.abort());
    await gone.goto(base, {waitUntil:'domcontentloaded'});
    await gone.waitForFunction(() => document.querySelector('#boot-title').textContent === 'Could not load the river');
    assert(await gone.locator('#boot-retry').isVisible() && !(await gone.locator('#lobby').isVisible()));
    await gone.close();
    console.log('Blocked physics module shows a retry instead of empty controls.');

    const lite = await browser.newPage(phone);
    let touches3D = false;
    await lite.route('**/js/view.js?*', route => { touches3D = true; return route.abort(); });
    await lite.goto(base + '?graphics=compatible', {waitUntil:'domcontentloaded'});
    await lite.waitForFunction(() => window.__tz?.mode==='lobby' && __tz.view.compatible);
    assert(!touches3D);
    assert(await lite.evaluate(() => __tz.view.ctx.getContextAttributes().willReadFrequently));
    await lite.goto(base + '?lite=1', {waitUntil:'domcontentloaded'});
    await lite.waitForFunction(() => window.__tz?.mode==='lobby' && __tz.view.compatible);
    assert(!touches3D, 'old light graphics links still get Compatible 3D');
    await lite.close();
    console.log('Compatible 3D URL boots without requesting WebGL renderer code.');

    const loss = await browser.newPage(phone);
    await loss.goto(base, {waitUntil:'domcontentloaded'});
    await loss.waitForFunction(() => window.__tz?.view?.renderer && __tz.mode==='lobby');
    const initial = await loss.evaluate(() => {
      __tz.debug.start();
      __tz.debug.advance(230);
      window.race = __tz.sim;
      __tz.view.renderer.getContext().getExtension('WEBGL_lose_context').loseContext();
      return __tz.sim.time;
    });
    await loss.waitForFunction(() => __tz.mode==='pause' && __tz.view.compatible, null, {timeout:14000});
    assert(await loss.evaluate(t => race === __tz.sim && __tz.sim.time < t + .5, initial));
    await loss.locator('[data-act=resume]').tap();
    await loss.waitForFunction(() => __tz.mode==='play' && __tz.sim.time > .8);
    await loss.close();
    console.log('Persistent 3D context loss converts the current race to Compatible 3D without restarting.');
  } finally { if (browser) await browser.close(); server.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
