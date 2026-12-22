// node test/watches.cjs — keyboard, touch and all Four Watches via Sange's
// existing state seam. Draw the first scene; step the rest without GPU waits.
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { chromium } = require('playwright');

(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM_BINARY, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const p = await b.newPage({ viewport: { width: 1100, height: 720 } });
    const errors = [];
    p.on('pageerror', e => { errors.push(e.message); console.error(e.message); });
    const root = path.resolve(__dirname, '../..');
    await p.route('**/*', route => {
      const url = new URL(route.request().url()), prefix = '/Sharez/';
      const file = path.resolve(root, url.pathname.slice(prefix.length));
      if (!url.pathname.startsWith(prefix) || !file.startsWith(root + path.sep)) return route.abort();
      if (file !== path.join(root, 'sange/main.js')) return route.fulfill({ path: file });
      const step = `
        window.tick = (n, paint = false) => {
          const draw = renderer.render;
          renderer.render = () => {};
          try { for (let i = 0; i < n; i++) frame(last + 50); }
          finally { renderer.render = draw; }
          if (paint) frame(last + 1);
        };`;
      return route.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(file, 'utf8') + step });
    });
    await p.addInitScript(() => {
      const raf = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = cb => cb.name === 'frame' ? 1 : raf(cb);
    });
    const url = 'http://localhost/Sharez/sange/index.html';
    const load = async () => {
      await p.goto(url);
      await p.waitForFunction(() => window.__sange && window.tick, null, { polling: 100 });
      await p.evaluate(() => tick(1, true));
    };
    const mode = () => p.evaluate(() => __sange.s.mode);
    const gm = () => p.evaluate(() => __sange.s.gameMode);
    const stage = async kinds => {
      const result = await p.evaluate(() => {
        for (let i = 0; i < 80 && !__sange.s.enemies.length; i++) tick(1);
        tick(3);
        return [__sange.s.players[0].mail, __sange.s.enemies.map(e => e.kind)];
      });
      assert.deepEqual(result, [1, kinds]);
    };
    const clear = () => p.evaluate(() => {
      const { s, die, V3 } = __sange;
      for (const e of [...s.enemies]) die(e, s.players[0], e.pos.clone(), new V3(0, 0, 1));
      tick(1);
    });
    await load();
    await p.keyboard.press('w'); await p.keyboard.press('Enter');
    assert.equal(await gm(), 'watches');
    await stage(['zombie', 'zombie']);
    await p.keyboard.press('Escape');
    assert(await p.evaluate(() => { const t = __sange.s.watchRun.elapsed; tick(10); return __sange.s.paused && t === __sange.s.watchRun.elapsed; }));
    await p.keyboard.press('Escape');
    assert(await p.evaluate(() => {
      const q = __sange.s.players[0]; __sange.harm(q, 'smash', new __sange.V3(0, 0, -5));
      return q.mail === 0 && q.hp === 5;      // the mail took it, not a petal
    }));
    await clear(); await stage(['zombie', 'archer']);
    await clear(); await stage(['spear', 'shinobi']);
    await clear(); await stage(['oni']);
    await clear(); await p.evaluate(() => tick(35));
    assert.equal(await mode(), 'over');
    assert.equal(await p.locator('#watchSplits div').count(), 4);
    assert(await p.evaluate(() => JSON.parse(localStorage.getItem('sange-watches')).solo > 0 && !localStorage.getItem('sange-best')));
    await p.locator('#againBtn').click();
    assert(await p.evaluate(() => __sange.s.mode === 'play' && !__sange.s.watchRun.splits.length && !__sange.s.kills));
    await p.keyboard.press('Escape'); await p.locator('#titleBtn').click();
    await p.keyboard.press('u'); await p.keyboard.press('Enter');
    assert.equal(await gm(), 'duel');
    assert(await p.evaluate(() => { tick(28); return __sange.s.enemies.length === 1 && !__sange.s.watchRun; }));
    await p.keyboard.press('Escape'); await p.locator('#titleBtn').click();
    await p.keyboard.press('h'); await p.keyboard.press('Enter');
    assert.equal(await gm(), 'horde');
    assert(await p.evaluate(() => { tick(35); return __sange.s.run.stage === 0 && __sange.s.run.queue.length > 0 && !__sange.s.watchRun; }));

    // Select on a virtual controller, join from the keyboard, and recover a
    // fallen companion between watches. Team times cannot replace solo times.
    await p.keyboard.press('Escape'); await p.locator('#titleBtn').click();
    const solo = await p.evaluate(() => JSON.parse(localStorage.getItem('sange-watches')).solo);
    await p.evaluate(() => {
      const pad = { index: 0, axes: [0, 0], buttons: Array.from({ length: 16 }, () => ({ pressed: false })) };
      Object.defineProperty(navigator, 'getGamepads', { value: () => [pad], configurable: true });
      window.pressPad = i => { pad.buttons[i].pressed = true; tick(1); pad.buttons[i].pressed = false; tick(1); };
      pressPad(1); pressPad(0);
    });
    assert.equal(await gm(), 'watches');
    await p.keyboard.press('Enter');
    await stage(['zombie', 'zombie']);
    const fall = () => p.evaluate(() => {
      const { s, die, V3 } = __sange, q = s.players[1] || s.players[0];
      die(q, s.enemies[0], q.pos.clone(), new V3(0, 0, 1));
      tick(1);
      return q.down;
    });
    assert(await fall());
    await clear(); await stage(['zombie', 'archer']);
    assert(await p.evaluate(() => { const q = __sange.s.players[1]; return !q.down && !q.dead && q.mail === 1; }));
    await clear(); await stage(['spear', 'shinobi']);
    await clear(); await stage(['oni']);
    await clear(); await p.evaluate(() => tick(35));
    const records = () => p.evaluate(() => JSON.parse(localStorage.getItem('sange-watches')));
    const after = await records();
    assert.equal(after.solo, solo); assert(after.band > 0);
    await p.evaluate(() => pressPad(1));
    assert.equal(await mode(), 'title');
    await p.keyboard.press('w'); await p.keyboard.press('Enter');
    await stage(['zombie', 'zombie']); await fall(); await p.evaluate(() => tick(60));
    assert.equal(await mode(), 'over');
    assert.match(await p.locator('#overStat').textContent(), /0 \/ 4/);
    assert.deepEqual(await records(), after);

    // Run the same menu on portrait and landscape touch devices.
    const cdp = await p.context().newCDPSession(p);
    await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    for (const [width, height] of [[360, 740], [844, 390]]) {
      await p.setViewportSize({ width, height }); await load();
      assert(await p.evaluate(() => [...document.querySelectorAll('.modeBtn')].every(b => {
        const r = b.getBoundingClientRect();
        return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight && r.height >= 44;
      }) && getComputedStyle(document.getElementById('touch')).display === 'none'));
      const tap = async selector => {
        const r = await p.locator(selector).boundingBox();
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: r.x + r.width / 2, y: r.y + r.height / 2 }] });
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      };
      await tap('[data-m=watches]');
      await p.waitForFunction(() => __sange.s.mode === 'play');
      assert.equal(await gm(), 'watches');
      await tap('[data-a=pause]');
      await p.waitForFunction(() => __sange.s.paused);
      await tap('#titleBtn');
      await p.waitForFunction(() => __sange.s.mode === 'title');
    }
    assert.deepEqual(errors, []);
    console.log('Four Watches: keyboard, touch ×2, pause, ward, four encounters, splits, solo/band records, virtual pad, revival, loss, replay, Duel and Horde passed.');
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
