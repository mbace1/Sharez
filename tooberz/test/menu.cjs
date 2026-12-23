// The options and the walkable menus, by keyboard and by a stubbed gamepad.
//   NODE_PATH=$(npm root -g) node test/menu.cjs
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css' };
const server = http.createServer((q, r) => {
  let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
let n = 0, bad = 0;
const ok = (c, m) => { n++; if (!c) bad++; console.log((c ? '  ok   ' : '  FAIL ') + m); };
(async () => {
  await new Promise(r => server.listen(0, r));
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 640, height: 480 } }), errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.addInitScript(() => {
    window.__pad = { connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
    navigator.getGamepads = () => [window.__pad];
  });
  const url = `http://localhost:${server.address().port}/tooberz/?seed=3`;
  const until = f => p.waitForFunction(f, null, { timeout: 60000 }).then(() => true, () => false);
  const boot = async () => { await p.goto(url); await until(() => window.__tz?.mode === 'lobby'); };
  const frames = k => p.evaluate(k => new Promise(r => { const f = () => k-- ? requestAnimationFrame(f) : r(); f(); }), k);
  const pad = async i => { await p.evaluate(i => { __pad.buttons[i].pressed = true; }, i); await frames(2); await p.evaluate(i => { __pad.buttons[i].pressed = false; }, i); await frames(2); };
  const stick = async y => { await p.evaluate(y => { __pad.axes[1] = y; }, y); await frames(4); await p.evaluate(() => { __pad.axes[1] = 0; }); await frames(2); };
  const key = async k => { await p.keyboard.press(k); await frames(2); };
  const at = m => p.evaluate(m => document.querySelector(`#${m} .item.sel`)?.dataset.act, m);
  const mode = () => p.evaluate(() => __tz.mode);

  await boot();
  // the help calls every button what it is called where you will press it
  const says = course => p.evaluate(c => { document.querySelector(`[data-act=${c}]`).click(); }, course).then(() => frames(3)).then(() => p.evaluate(() => { const on = q => { const e = document.querySelector(q).cloneNode(true); e.querySelectorAll(document.body.classList.contains('hands') ? '.no-hands' : '.in-hands').forEach(x => x.remove()); return e.textContent; }; return { keys: on('#grip-help'), touch: on('#lobby-touch'), button: document.querySelector('#tuse').textContent, grab: !document.querySelector('#tgrab').hidden }; }));
  for (const [course, name] of [['river', 'USE'], ['canyon', 'HANDS']]) { const h = await says(course); ok(h.button === name && h.touch.includes(name) && h.touch.includes('GRAB') === h.grab && h.keys.includes('SPACE') && !(name === 'HANDS' ? /\bUSE\b/ : /HANDS/).test(h.keys + h.touch), `${course}: the lobby and the button both say ${name}`); }
  const race = () => p.evaluate(() => document.querySelector('[data-act=classic]').textContent);
  await key('Space'); ok(await race() === 'Race', 'one seat taken: a Race');
  await key('Enter'); ok(await race() === 'Couch race', 'two: a Couch race');
  await p.evaluate(() => { document.querySelector('[data-act=river]').click(); }); await boot();

  await key('KeyO'); ok(await mode() === 'options' && await at('options') === 'o-music', 'O opens the options on the first line');
  await key('Enter'); ok(await p.evaluate(() => __tz.audio.musicVol) === 0.6, 'ENTER changes the line once, not twice');
  await key('Space'); ok(await p.evaluate(() => __tz.audio.musicVol) === 0.3, 'SPACE does the same');
  await key('ArrowUp'); ok(await at('options') === 'o-back', 'up from the top wraps to Done');
  await key('Escape'); ok(await mode() === 'lobby', 'ESC goes back to the lobby');
  ok(await until(() => __tz.audio.score?.on && __tz.audio.score.mood === 'lobby'), 'the lobby music plays');

  await pad(8); await pad(13); await stick(1); ok(await at('options') === 'o-mute', 'SELECT opens; d-pad and stick step one line a push');
  await stick(1); await pad(0); ok(await p.evaluate(() => !__tz.view.post.on), 'A turns the screen effects off');
  await stick(1); await pad(0); ok(await p.evaluate(() => !__tz.view.shakeOn && !__tz.view.post.on), 'camera shake off, and the effects stay off');
  await stick(1); const views = []; for (let i = 0; i < 3; i++) { await pad(0); views.push(await p.locator('#o-couch').textContent()); }
  ok(views.join() === 'SPLIT,SHARED,AUTO', 'the couch view goes split, shared and back to auto'); await pad(0);
  await pad(1); ok(await mode() === 'lobby' && await p.evaluate(() => __tz.seats.length) === 0, 'B goes back, and nobody joined by accident');
  await boot();
  ok(await p.evaluate(() => __tz.audio.musicVol === 0.3 && !__tz.view.post.on && !__tz.view.shakeOn && __tz.view.panes.pref === 'split'), 'all of it survives a reload');

  await p.evaluate(() => { __tz.audio.wake(); __tz.debug.start(['pad0'], 1); });
  ok(await until(() => __tz.audio.score?.mood === 'race'), 'the race has its own music');
  await pad(9); ok(await mode() === 'pause' && await at('pause') === 'resume', 'START pauses on "back to the river"');
  await pad(1); ok(await mode() === 'play', 'B goes back to the race instead of throwing it away');
  await pad(9); await pad(13); await pad(13); await pad(0); ok(await mode() === 'options', 'the options open from the pause');
  await pad(1); ok(await mode() === 'pause', '...and go back to it');
  await pad(0); ok(await mode() === 'play' && await p.evaluate(() => !document.activeElement.classList.contains('item')), 'A resumes, and no line is left holding the keyboard');
  ok(!errs.length, 'no page errors ' + errs.join(' | '));
  await b.close(); server.close();
  console.log(bad ? `\n${bad} of ${n} FAILED` : `\nall ${n} menu checks passed`); process.exit(bad ? 1 : 0);
})();
