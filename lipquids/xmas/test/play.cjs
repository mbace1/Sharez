// NODE_PATH=$(npm root -g) node lipquids/xmas/test/play.cjs [--full]
// The real page in its own loop, played by hand: keys, two thumbs, a pad. Title, a round, the wall, a toast, the end card,
// and round again. Most frames are not painted (a machine with no graphics card paints four a second), the rest is as it ships.
// --full also plays the whole level through on the keyboard, in real time: about three minutes more.
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '../../..'), T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png' };
const s = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'text/plain' }); r.end(fs.readFileSync(f)); });
const t0 = Date.now(), errors = [];
let bad = 0, n = 0; const ok = (what, c, more = '') => { n++; if (!c) bad++; console.log(c ? '  ok  ' : '  FAIL', ((Date.now() - t0) / 1000).toFixed(1).padStart(5), what, c ? '' : more); };

s.listen(0, async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=user-gesture-required'] }), base = `http://127.0.0.1:${s.address().port}/lipquids/`;
  async function open(w, h, touch, extra) {
    const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch }), p = await c.newPage();
    p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    if (extra) await p.addInitScript(extra);
    await p.goto(base + 'xmas.html?q=low'); await p.waitForFunction(() => window.__xmas && document.querySelector('.arcade-home'), null, { timeout: 20000 });
    await p.evaluate(async () => { const X = window.__xmas, draw = X.world.render; let i = 0; X.world.render = () => { if (i++ % 90 === 30) draw(); }; window.bot = (await import(new URL('xmas/js/rules.js?v=1', location.href).href)).bot; });
    const cdp = await c.newCDPSession(p); p.finger = (type, ...pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([id, x, y]) => ({ id, x, y })) });
    return p;
  }
  const see = p => p.evaluate(() => { const X = __xmas, L = X.level.L, P = X.level.player; return { mode: L.mode, round: L.round, t: L.t, lane: P.lane, z: P.z, score: L.score, drinks: L.drinks, held: document.body.classList.contains('held'), card: document.getElementById('overlay').className === 'show end', who: localStorage.getItem('lipquids.xmas.who'), focus: document.activeElement.id || document.activeElement.dataset.who || '', banner: document.getElementById('banner').textContent }; });
  const until = (p, f, arg, ms = 15000) => p.waitForFunction(f, arg, { timeout: ms, polling: 20 }).then(() => true, () => false);
  const flew = (p, act) => Promise.all([until(p, () => __xmas.level.player.z > .3, null, 2500), act()]).then(r => r[0]);
  const down = p => until(p, () => __xmas.level.player.onGround || __xmas.level.L.mode !== 'play', null, 4000);
  const mode = (p, m, ms) => until(p, m => __xmas.level.L.mode === m, m, ms);
  const rested = p => p.evaluate(() => { __xmas.level.L.end += .8; });
  const calm = p => p.evaluate(() => __xmas.level.debug.clear());
  // every control: on the glass, 44 points or more, with a name, and not under the way home or one another
  const controls = p => p.evaluate(() => {
    const all = [...document.querySelectorAll('button, a')].filter(e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden').map(e => ({ n: e.getAttribute('aria-label') || e.textContent.trim(), r: e.getBoundingClientRect() })), out = [];
    all.forEach((a, i) => { if (!a.n) out.push('no name'); if (a.r.width < 44 || a.r.height < 44) out.push(`${a.n} is ${a.r.width | 0}x${a.r.height | 0}`); if (a.r.left < 0 || a.r.top < 0 || a.r.right > innerWidth + 1 || a.r.bottom > innerHeight + 1) out.push(`${a.n} is off the glass`); for (const c of all.slice(i + 1)) if (a.r.left < c.r.right - 6 && c.r.left < a.r.right - 6 && a.r.top < c.r.bottom - 6 && c.r.top < a.r.bottom - 6) out.push(`${a.n} is under ${c.n}`); });
    return out.join(', ');
  });
  const ending = async (p) => { await p.evaluate(() => { __xmas.level.debug.round(6); __xmas.level.debug.late(); }); await mode(p, 'end'); await p.evaluate(() => { __xmas.level.L.end = 6.3; }); return until(p, () => document.getElementById('overlay').className === 'show end', null, 20000); };

  const keyboard = async () => {
  let p = await open(1280, 720, false), v;
  ok('the title is up, its controls fit', (await see(p)).mode === 'title' && !await controls(p), await controls(p));
  await p.keyboard.press('ArrowRight'); ok('right puts Markus in front', (await see(p)).focus === 'markus');
  await p.keyboard.press('m'); ok('M mutes', await p.evaluate(() => __xmas.sound.muted && document.getElementById('sound').getAttribute('aria-pressed') === 'false')); await p.keyboard.press('m');
  await p.focus('#sound'); await p.keyboard.press('Space'); ok('Space on the sound button is the sound button', await p.evaluate(() => __xmas.sound.muted) && (await see(p)).mode === 'title'); await p.keyboard.press('Space');
  await p.focus('[data-who=markus]'); await p.keyboard.press('Enter'); v = await see(p); ok('Enter starts, Markus in front', v.mode === 'play' && v.who === 'markus', JSON.stringify(v));
  await p.keyboard.down('ArrowLeft'); ok('left goes left', await until(p, () => __xmas.level.player.lane < 2)); await p.keyboard.up('ArrowLeft');
  await p.keyboard.down('d'); ok('D goes right', await until(p, () => __xmas.level.player.lane > 6)); await p.keyboard.up('d');
  await down(p); ok('Space jumps', await flew(p, () => p.keyboard.press('Space'))); await down(p);
  await p.keyboard.press('p'); v = await see(p); await p.waitForTimeout(250); ok('P stops everything', v.held && (await see(p)).t === v.t); ok('the controls fit there too', !await controls(p), await controls(p));
  await p.keyboard.press('Space'); ok('Space goes on, without a jump', await until(p, t => __xmas.level.L.t > t + .1, v.t) && !(await see(p)).held);
  await p.click('#pause'); ok('the button stops it', (await see(p)).held); await p.click('#pause'); ok('and the same button goes on', !(await see(p)).held);
  await p.focus('#pause'); await p.keyboard.press('Enter'); ok('and so it does from the keyboard', (await see(p)).held); await p.keyboard.press('Enter'); ok('both ways', !(await see(p)).held);
  await p.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); ok('looking away stops it', (await see(p)).held);
  await p.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); }); ok('and coming back does not start it on its own', (await see(p)).held); await p.keyboard.press('Escape');
  await p.evaluate(() => __xmas.level.debug.late()); ok('the wall throws them up', await until(p, () => __xmas.level.flight > 0, null, 25000)); ok('a toast', await mode(p, 'toast', 9000));
  ok('KIPPIS', await until(p, () => /KIPPIS/.test(document.getElementById('banner').textContent), null, 3000)); ok('round two, with a drink already coming', await mode(p, 'play') && await p.evaluate(() => __xmas.level.L.round === 2 && __xmas.level.things.length >= 6), JSON.stringify(await see(p)));
  await p.evaluate(() => { __xmas.level.debug.round(6); __xmas.level.debug.late(); }); await mode(p, 'end'); await until(p, () => __xmas.level.L.end > 4.3); await p.keyboard.press('Space'); ok('Space at the fireworks brings the card', await until(p, () => document.getElementById('overlay').className === 'show end', null, 1000));
  await p.keyboard.press('Space'); v = await see(p); ok('hammering Space does not skip it', v.mode === 'end', JSON.stringify(v)); ok('and it fits', !await controls(p), await controls(p)); await rested(p);
  ok('the keyboard is on ONE MORE ROUND', v.focus === 'again', v.focus); await p.keyboard.press('Enter'); v = await see(p); ok('Enter goes again, from nothing', v.mode === 'play' && v.round === 1 && v.score < 1000 && !v.held, JSON.stringify(v));
  if (process.argv.includes('--full')) {
    const keys = {}, hold = async (k, on) => { if (!!keys[k] !== on) { keys[k] = on; await p.keyboard[on ? 'down' : 'up'](k); } }; let hits = 0, seen = new Set();
    while (!(v = await p.evaluate(() => { const b = bot(__xmas.level), L = __xmas.level.L; return { i: b.input, j: b.jump, mode: L.mode, round: L.round, card: document.getElementById('overlay').className === 'show end', t: L.played }; })).card) { seen.add(v.mode + v.round); await hold('ArrowLeft', v.i < -.4); await hold('ArrowRight', v.i > .4); if (v.j) { await p.keyboard.press('Space'); hits++; } }
    ok(`the whole level on the keyboard: ${v.t.toFixed(0)} s, ${hits} jumps`, v.round === 6 && seen.size === 12, [...seen].join()); console.log('      ', await p.evaluate(() => document.getElementById('p-end').innerText.replace(/\n+/g, ' / ')));
  }
  await p.context().close(); };

  const thumbs = async () => {
  let v, p = await open(390, 844, true); ok('the title fits', !await controls(p), await controls(p));
  await p.tap('[data-who=ari]'); v = await see(p); ok('a tap on Ari starts', v.mode === 'play' && v.who === 'ari');
  await p.finger('touchStart', [1, 200, 600]); await p.finger('touchMove', [1, 260, 600]); await p.finger('touchMove', [1, 320, 600]); ok('a drag steers', await until(p, () => __xmas.level.player.lane > 6)); await down(p); await calm(p);
  ok('a flick up jumps', await flew(p, async () => { await p.finger('touchMove', [1, 320, 560]); })); await down(p); await calm(p);
  await p.finger('touchMove', [1, 320, 575]); ok('and again, from wherever the thumb is', await flew(p, () => p.finger('touchMove', [1, 320, 540]))); await down(p); await calm(p);
  ok('the other thumb jumps', await flew(p, () => p.finger('touchStart', [1, 320, 540], [2, 80, 600]))); await p.finger('touchEnd'); await down(p); await calm(p);
  ok('a tap jumps', await flew(p, async () => { await p.finger('touchStart', [3, 120, 500]); await p.finger('touchEnd'); })); await down(p);
  await p.tap('#pause'); v = await see(p); ok('the pause button', v.held && !await controls(p), await controls(p)); await p.touchscreen.tap(200, 300); ok('a tap goes on', !(await see(p)).held);
  await p.setViewportSize({ width: 844, height: 390 }); await p.waitForTimeout(100); ok('turned on its side it still fills the glass', await p.evaluate(() => { const r = document.getElementById('gl').getBoundingClientRect(); return r.width === innerWidth && r.height === innerHeight && document.documentElement.scrollWidth <= innerWidth; }) && !await controls(p), await controls(p));
  const x0 = (await see(p)).lane; await p.finger('touchStart', [1, 400, 250]); await p.finger('touchMove', [1, x0 > 4 ? 250 : 550, 250]); ok('and steers', await until(p, a => Math.abs(__xmas.level.player.lane - a) > 1.5, x0)); await p.finger('touchEnd');
  ok('the end card', await ending(p)); ok('and it fits', !await controls(p), await controls(p)); await rested(p); await p.tap('#swap'); v = await see(p); ok('the other one in front, and off again', v.mode === 'play' && v.who === 'markus', JSON.stringify(v)); await p.context().close();

  p = await open(844, 390, false, () => { window.__p = { on: [], x: 0 }; navigator.getGamepads = () => [null, { connected: true, mapping: 'standard', axes: [window.__p.x, 0, 0, 0], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: window.__p.on.includes(i), value: 0 })) }]; });
  const pad = async (on, x = 0) => { await p.evaluate(([on, x]) => { __p.on = on; __p.x = x; }, [on, x]); await p.evaluate(() => new Promise(r => { let n = 0; const f = () => (++n > 3 ? r() : requestAnimationFrame(f)); f(); })); }, tap = async i => { await pad([i]); await pad([]); };
  await pad([], 1); await pad([]); await tap(0); v = await see(p); ok('stick to choose, A to start', v.mode === 'play' && v.who === 'markus', JSON.stringify(v)); await pad([], -1); ok('the stick steers', await until(p, () => __xmas.level.player.lane < 2)); await pad([]); await down(p);
  ok('A jumps', await flew(p, () => tap(0))); await tap(9); ok('START stops', (await see(p)).held); await tap(9); ok('and goes on', !(await see(p)).held);
  ok('the end card', await ending(p)); await rested(p); await tap(0); ok('A goes again', (await see(p)).mode === 'play'); await p.context().close(); };
  await Promise.all([keyboard(), thumbs()]);

  ok('no errors', !errors.length, [...new Set(errors)].join(' | '));
  console.log(bad ? `${bad} of ${n} FAILED` : `all ${n} play checks passed`, `(${((Date.now() - t0) / 1000).toFixed(0)} s)`); await b.close(); s.close(); process.exit(bad ? 1 : 0);
});
