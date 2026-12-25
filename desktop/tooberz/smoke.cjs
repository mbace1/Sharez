const assert = require('node:assert/strict');
const {mkdtemp, rm} = require('node:fs/promises');
const {tmpdir} = require('node:os');
const {join, resolve} = require('node:path');
const {_electron} = require('playwright');
(async () => {
  const profile = await mkdtemp(join(tmpdir(), 'tooberz-smoke-'));
  let game;
  try {
    const forceCompatible = process.argv.includes('--compatible-3d');
    const flags = ['--user-data-dir=' + profile];
    if (forceCompatible) flags.push('--compatible-3d');
    if (process.platform === 'linux') flags.push('--ozone-platform=headless',
      '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader');
    game = await _electron.launch({executablePath: resolve(process.argv[2]), args: flags, timeout: 35000});
    const p = await game.firstWindow();
    const errors = [];
    const net = [];
    p.on('pageerror', e => errors.push(e.message));
    p.on('request', r => { if (/^https?:/.test(r.url())) net.push(r.url()); });
    p.on('console', m => { if (['error','warning'].includes(m.type())) console.log(m.text()); });
    await p.waitForFunction(() => window.__tz?.mode === 'lobby', null, {timeout: 20000});
    assert.equal(new URL(p.url()).protocol, 'tooberz:');
    // the lobby is up and whole: its name and the button that says how to join are inside the window with no scrolling
    // (the FLOAT CLUB badge gives way to them on a window this low, so it is not what says the lobby is here)
    for (const id of ['#lobby h1', '#count']) {
      const at = await p.locator(id).boundingBox(), high = await p.evaluate(() => innerHeight);
      assert(at && at.y >= 0 && at.y + at.height <= high, id + ' ' + JSON.stringify({at, high}));
    }
    if (forceCompatible) assert(await p.evaluate(() => __tz.view.compatible));
    assert.equal(await p.evaluate(() => typeof require), 'undefined');
    assert.equal(await p.evaluate(async () => (await fetch('/does-not-exist.js')).status), 404);
    assert.equal(await p.evaluate(() => __tz.R.id), 'canyon');   // the river the couch gets unless it asks
    await p.locator('[data-act=dam]').click();
    await p.waitForFunction(() => __tz.R.id === 'dam-break');
    await p.keyboard.press('Space'); // keyboard player joins
    if (await p.locator('#lobby').isVisible()) await p.keyboard.press('Space');
    if (await p.locator('#lobby').isVisible()) await p.locator('#count').click();
    await p.waitForFunction(() => __tz.mode === 'play');
    const before = await p.evaluate(() => { __tz.debug.advance(200); return __tz.sim.tubers[0].s; });
    await p.keyboard.down('w');
    const after = await p.evaluate(() => { __tz.debug.advance(140); return __tz.sim.tubers[0].s; });
    await p.keyboard.up('w');
    assert(after > before+2, JSON.stringify({before,after}));
    await p.keyboard.press('Escape');
    await p.waitForFunction(() => __tz.mode === 'pause');
    await p.keyboard.press('Escape');
    await p.waitForFunction(() => __tz.mode === 'play');
    assert.deepEqual(errors,[]);
    assert.deepEqual(net,[]);
    console.log('Packaged desktop offline launch, secure context, keyboard race and pause passed:',
      await p.evaluate(() => __tz.view.compatible ? 'Compatible 3D' : 'WebGL 3D'));
  } finally {
    if (game) await game.close();
    await rm(profile,{recursive:true,force:true,maxRetries:4});
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
