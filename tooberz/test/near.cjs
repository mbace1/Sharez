// What happens near you is felt, and what happens round the bend is not: the stop, the shake, the light and the sound. And words never land on words.
//   NODE_PATH=$(npm root -g) node test/near.cjs
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), root = path.join(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.css': 'text/css', '.woff2': 'font/woff2' };
let bad = 0; const ok = (on, what) => { console.log((on ? '  ok   ' : '  FAIL ') + what); if (!on) bad++; };
(async () => {
  const server = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(e ? '' : d); }); });
  await new Promise(r => server.listen(0, r)); const base = `http://localhost:${server.address().port}/tooberz/`;
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await browser.newContext({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 })).newPage(), wrong = []; p.on('pageerror', e => wrong.push(e.message)); p.setDefaultTimeout(60000);
  await p.goto(base + '?seed=7&course=kalja-kellunta'); await p.waitForFunction(() => window.__tz?.mode === 'lobby', null, { polling: 100 });
  await p.evaluate(() => __tz.debug.start(['kb1'], 7)); await p.waitForFunction(() => __tz.mode === 'play' && !__tz.view.warming, null, { polling: 100 });
  await p.evaluate(() => __tz.debug.advance(60 * 8)); await p.waitForFunction(() => __tz.view.chasing, null, { polling: 100 });
  await p.evaluate(() => { __tz.sim.step = () => {}; __tz.audio._say = function (e) { (window.__heard ||= []).push([e.t, this.loud, this.side]); }; });      // from here on only what the test says happens
  // one thing happens `off` metres down the river and `aside` across it, to somebody else or to you
  const happen = async (t, off, aside = 0, more = {}) => { await p.waitForFunction(() => !(__tz.stopped.for > 0) && !__tz.stopped.again, null, { polling: 50 }); return p.evaluate(([t, off, aside, more]) => {
    const { sim, view } = __tz, q = sim.tubers[0].rider.translation(); view.shake = view.kick = 0; __heard = []; document.getElementById('flash').classList.remove('go'); sim.clock += 5;
    sim.events.push({ t, id: 3, by: 4, r: 4, hard: true, power: .9, x: q.x + aside, y: q.y, z: q.z - off, ...more }); __tz.debug.advance(1);
    return { stop: __tz.stopped.for > 0, shake: Math.max(view.shake, view.kick), flash: document.getElementById('flash').classList.contains('go'), loud: __heard[0]?.[1] ?? 0, side: __heard[0]?.[2] ?? 0 };
  }, [t, off, aside, more]); }, say = r => `stop ${r.stop}, shake ${r.shake.toFixed(2)}, light ${r.flash}, loud ${r.loud.toFixed(2)}`;
  await p.evaluate(() => { window.__heard = []; });
  let r = await happen('boom', 3); ok(r.stop && r.shake > .5 && r.flash && r.loud > .7, `a blast beside you is felt (${say(r)})`);
  r = await happen('boom', 25); ok(!r.stop && r.shake < .1 && !r.flash && r.loud > 0 && r.loud < .3, `one round the bend is only heard (${say(r)})`);
  r = await happen('dunk', 25); ok(!r.stop && r.shake < .1 && !r.loud, `somebody in the water a long way off is none of your business (${say(r)})`);
  r = await happen('dunk', 25, 0, { by: 0 }); ok(r.stop && r.loud === 1, `unless you did it (${say(r)})`);
  r = await happen('bump', 2); ok(!r.stop && r.loud > .5, `two others hitting each other beside you do not stop the picture (${say(r)})`);
  const left = await happen('bump', 2, -8), right = await happen('bump', 2, 8); ok(left.side < -.2 && right.side > .2, `left is heard on the left and right on the right (${left.side.toFixed(2)}, ${right.side.toFixed(2)})`);
  const words = await p.evaluate(() => { const { sim } = __tz, q = sim.tubers[0].rider.translation(); document.querySelectorAll('.pop').forEach(e => e.remove()); for (const t of ['bubbled', 'dunk', 'slipgrip', 'mend', 'grab']) sim.events.push({ t, id: 0, by: 3, why: 'tip', x: q.x, y: q.y, z: q.z - 3 }); __tz.debug.advance(1);
    return [...document.querySelectorAll('.pop')].map(e => ({ top: parseFloat(e.style.top), left: parseFloat(e.style.left), h: e.offsetHeight, w: e.offsetWidth, says: e.textContent })); });
  const on = words.flatMap((a, i) => words.slice(i + 1).filter(b => Math.abs(a.top - b.top) < (a.h + b.h) * .4 && Math.abs(a.left - b.left) < (a.w + b.w) / 2).map(b => a.says + ' on ' + b.says));
  ok(words.length >= 4 && !on.length, `${words.length} words at one place, one over the other (${on.join(', ') || words.map(w => w.says).join(' ')})`);
  // two of them going over: a word each, a different one, and what pops up where one of those is goes over it
  const over = await p.evaluate(async () => { const { sim } = __tz, [a, b] = sim.tubers, S = sim.scuffle, was = S.ready; S.ready = t => t === a || t === b; const p = b.rider.translation(), q = a.rider.translation(); b.rider.setTranslation({ x: q.x + 2.6, y: q.y, z: q.z - 2 }, true); b.s = a.s + 2; b.tube?.body.setTranslation({ x: q.x + 2.6, y: q.y - .4, z: q.z - 2 }, true);
    const see = () => [...document.querySelectorAll('.wob:not([hidden]):not(.last)')]; for (let k = 0; k < 12 && see().length < 2; k++) await new Promise(r => requestAnimationFrame(() => setTimeout(r)));
    const says = see().map(e => e.textContent), R = e => { const x = parseFloat(e.style.left), y = parseFloat(e.style.top), w = e.offsetWidth, h = e.offsetHeight, up = e.classList.contains('wob') ? 1 : .5; return { l: x - w / 2, r: x + w / 2, t: y - h * up, b: y + h * (1 - up), says: e.textContent }; };
    document.querySelectorAll('.pop').forEach(e => e.remove()); const w = see()[0], at = R(w), v = __tz.view, had = v.toScreen; v.toScreen = (x, y, z, o) => { o.x = (at.l + at.r) / 2; o.y = (at.t + at.b) / 2; o.on = true; return o; }; sim.events.push({ t: 'grab', id: 0, by: 3, x: 0, y: 0, z: 0 }); __tz.debug.advance(1); v.toScreen = had; const pop = document.querySelector('.pop'), o = pop && R(pop); S.ready = was;
    return { says, pop: o?.says, clear: !!o && o.b < at.t + (at.b - at.t) * .35 }; });
  ok(over.says.length === 2 && over.says[0] !== over.says[1], 'two people going over have a word each: ' + over.says.join(' '));
  ok(over.clear, `and ${over.pop} goes over it, not on it`);
  ok(!wrong.length, 'no page errors ' + wrong.join(' | '));
  await p.context().close(); await browser.close(); server.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL', e.message.slice(0, 400)); process.exit(1); });
