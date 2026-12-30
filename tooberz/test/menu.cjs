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
  p.on('pageerror', e => errs.push(e.stack.split('\n').slice(0, 3).join(' '))); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.addInitScript(() => {
    window.__pad = { connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
    navigator.getGamepads = () => [window.__pad];
  });
  const url = `http://localhost:${server.address().port}/tooberz/?seed=3&course=canyon`;
  const until = f => p.waitForFunction(f, null, { timeout: 60000 }).then(() => true, () => false);
  const boot = async () => { await p.goto(url); await until(() => window.__tz?.mode === 'lobby'); };
  const frames = k => p.evaluate(k => new Promise(r => { const f = () => k-- ? requestAnimationFrame(f) : r(); f(); }), k);
  const pad = async i => { await p.evaluate(i => { __pad.buttons[i].pressed = true; }, i); await frames(2); await p.evaluate(i => { __pad.buttons[i].pressed = false; }, i); await frames(2); };
  const stick = async y => { await p.evaluate(y => { __pad.axes[1] = y; }, y); await frames(4); await p.evaluate(() => { __pad.axes[1] = 0; }); await frames(2); };
  const key = async k => { await p.keyboard.press(k); await frames(2); };
  const at = m => p.evaluate(m => document.querySelector(`#${m} .item.sel`)?.dataset.act, m);
  const mode = () => p.evaluate(() => __tz.mode);

  await boot();
  const menu = require('./_menu.cjs')(p), step = () => p.evaluate(() => __tz.front?.step);
  // the button is called what it is called where you will press it, and the help says which is which
  const button = i => p.evaluate(i => { const f = __tz.front.host; f.river = f.rivers[i].id; __tz.debug.start(['touch'], 1); const o = { on: document.querySelector('#tuse').textContent, grab: !document.querySelector('#tgrab').hidden }; __tz.debug.lobby('title'); return o; }, i);
  for (const [i, name] of [[1, 'USE'], [0, 'HANDS']]) { const h = await button(i); ok(h.on === name && h.grab === (name === 'USE'), `river ${i}: the button says ${name}`); }
  await boot(); await key('KeyX'); await menu.at('game'); await p.locator('[data-act="f:g-help"]').click(); await menu.at('help');
  const help = await p.locator('#f-help').innerText(); ok(['WASD', 'SPACE', 'ENTER', 'RT', 'HANDS', 'TIPPY!', 'USE', 'GRAB'].every(w => help.includes(w)) && !/left side of the screen/.test(help), 'the help has the keys, and nothing about glass where there is none');
  await key('Space'); ok(await step() === 'game' && await p.evaluate(() => __tz.seats.length + __tz.front.game) === '0classic', 'any press leaves the help, nobody is in yet, and the next press is a race');
  await key('Escape'); ok(await step() === 'title', 'and back is one step at a time'); await key('Escape'); ok(await step() === 'title', 'as far as the title');
  await pad(0); ok(await step() === 'game', 'A starts it from a pad'); await pad(1); ok(await step() === 'title', 'B is back'); await pad(9); ok(await step() === 'game', 'START does too');
  await pad(0); ok(await step() === 'who' && await p.evaluate(() => __tz.seats.join()) === 'pad0', 'whoever picks the game sits down by it'); await key('Enter'); ok(await p.evaluate(() => __tz.seats.join()) === 'pad0,kb2', 'and anybody else presses their button');
  await key('Backspace'); ok(await p.evaluate(() => __tz.seats.join()) === 'pad0,kb2', 'BACKSPACE is the other half of the keyboard'); await key('Delete'); ok(await p.evaluate(() => __tz.seats.join()) === 'pad0' && await step() === 'who', 'DELETE gets up again, and the rest stay'); await pad(1); ok(await step() === 'game', 'the first of them takes everybody back');
  await boot(); await key('Space'); await menu.at('game');

  await key('KeyO'); ok(await mode() === 'options' && await at('options') === 'o-music', 'O opens the options on the first line');
  await key('Enter'); ok(await p.evaluate(() => __tz.audio.musicVol) === 0.6, 'ENTER changes the line once, not twice');
  await key('Space'); ok(await p.evaluate(() => __tz.audio.musicVol) === 0.3, 'SPACE does the same');
  await key('ArrowUp'); ok(await at('options') === 'o-back', 'up from the top wraps to Done');
  await key('Escape'); ok(await mode() === 'lobby' && await step() === 'game', 'ESC goes back to the menu, where it was');
  ok(await until(() => __tz.audio.score?.on && __tz.audio.score.mood === 'lobby'), 'the menu music plays');

  await pad(8); await pad(13); await stick(1); ok(await at('options') === 'o-mute', 'SELECT opens; d-pad and stick step one line a push');
  const down = async to => { for (let i = 0; i < 14 && await at('options') !== to; i++) await stick(1); };      // one line a push, past whatever else is in the list
  await down('o-post'); await pad(0); ok(await p.evaluate(() => !__tz.view.post.on), 'A turns the screen effects off');
  await stick(1); await pad(0); ok(await at('options') === 'o-shake' && await p.evaluate(() => !__tz.view.shakeOn && !__tz.view.post.on), 'camera shake off, and the effects stay off');
  await down('o-couch'); const views = []; for (let i = 0; i < 3; i++) { await pad(0); views.push(await p.locator('#o-couch').textContent()); }
  ok(views.join() === 'SPLIT,SHARED,AUTO', 'the couch view goes split, shared and back to auto'); await pad(0);
  await pad(1); ok(await mode() === 'lobby' && await p.evaluate(() => __tz.seats.length) === 0, 'B goes back, and nobody joined by accident');
  await boot(); await key('KeyX'); await menu.at('game');
  ok(await p.evaluate(() => __tz.audio.musicVol === 0.3 && !__tz.view.post.on && !__tz.view.shakeOn && __tz.view.panes.pref === 'split'), 'all of it survives a reload');

  await p.evaluate(() => { __tz.audio.wake(); __tz.debug.start(['pad0'], 1); });
  ok(await until(() => __tz.audio.score?.mood === 'race'), 'the race has its own music');
  await pad(9); ok(await mode() === 'pause' && await at('pause') === 'resume', 'START pauses on "back to the river"');
  await pad(1); ok(await mode() === 'play', 'B goes back to the race instead of throwing it away');
  await pad(9); await pad(13); await pad(13); await pad(0); ok(await mode() === 'options', 'the options open from the pause');
  await pad(1); ok(await mode() === 'pause', '...and go back to it');
  await pad(0); ok(await mode() === 'play' && await p.evaluate(() => !document.activeElement.classList.contains('item')), 'A resumes, and no line is left holding the keyboard');
  await p.goto(url.replace('&course=canyon', '')); await until(() => window.__tz?.mode === 'lobby');
  ok(await p.evaluate(() => __tz.R.id + ' ' + __tz.front.host.bots) === 'kalja-kellunta 7', 'nobody asked for a river: the first race is stop one of the tour, with eight in it');
  ok(!errs.length, 'no page errors ' + errs.join(' | '));
  await b.close(); server.close();
  console.log(bad ? `\n${bad} of ${n} FAILED` : `\nall ${n} menu checks passed`); process.exit(bad ? 1 : 0);
})();
