// smoke.cjs — starts the packaged program and plays a few seconds of it with real keys.
//   node desktop/dustwake/smoke.cjs dist/Dustwake/Dustwake.exe
const assert = require('node:assert/strict');
const { mkdtemp, rm } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');
const { _electron } = require('playwright');
(async () => {
  const profile = await mkdtemp(join(tmpdir(), 'dustwake-smoke-')); let game;
  try {
    const flags = ['--test', '--windowed', '--user-data-dir=' + profile];
    if (process.platform === 'linux') flags.push('--no-sandbox', '--ozone-platform=headless', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'); else flags.push('--enable-unsafe-swiftshader');
    game = await _electron.launch({ executablePath: resolve(process.argv[2]), args: flags, timeout: 60000 });
    const p = await game.firstWindow(), errors = [], net = [];
    p.on('pageerror', (e) => errors.push(e.message)); p.on('request', (r) => { if (/^https?:/.test(r.url())) net.push(r.url()); }); p.on('console', (m) => { if (m.type() === 'error') { console.log(m.text()); if (/Content Security|Refused/.test(m.text())) errors.push(m.text()); } });
    await p.waitForFunction(() => window.__dw && window.__dw.ready && __dw.info().state === 'title', null, { timeout: 90000 });
    assert.equal(new URL(p.url()).protocol, 'dustwake:');
    assert.equal(await p.evaluate(() => typeof require), 'undefined');
    assert.equal(await p.evaluate(async () => (await fetch('/does-not-exist.js')).status), 404);
    assert.equal(await p.evaluate(() => !!document.querySelector('#bk-exit, .shz-home')), false, 'the launcher button stays behind');
    assert.equal(await p.evaluate(() => getComputedStyle(document.getElementById('quitBtn')).display !== 'none'), true, 'a way out');
    assert.equal(await p.evaluate(() => document.fonts.check('20px Bowlby')), true, 'its own lettering');
    const at = await p.evaluate(() => { const b = document.getElementById('goBtn').getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; });
    await p.mouse.click(...at); await p.waitForFunction(() => __dw.info().state === 'play', null, { timeout: 60000 });
    await p.evaluate(() => { __dw.cam.intro = null; __dw.player.god = true; }); const z = await p.evaluate(() => __dw.player.z);
    await p.keyboard.down('KeyW'); await p.waitForFunction((a) => __dw.player.z > a + 2, z, { timeout: 60000 }); await p.keyboard.up('KeyW');
    await p.keyboard.press('Escape'); await p.waitForFunction(() => __dw.info().state === 'pause', null, { timeout: 30000 });
    await p.keyboard.press('Escape'); await p.waitForFunction(() => __dw.info().state === 'play', null, { timeout: 30000 });
    await p.evaluate(() => localStorage.setItem('dustwake-smoke', '1')); assert.equal(await p.evaluate(() => localStorage.getItem('dustwake-smoke')), '1');
    assert.deepEqual(errors, []); assert.deepEqual(net, []);
    console.log('Packaged Dustwake: starts offline, plays from the keyboard, pauses, saves.');
  } finally { if (game) await game.close(); await rm(profile, { recursive: true, force: true, maxRetries: 4 }); }
})().catch((error) => { console.error(error); process.exitCode = 1; });
