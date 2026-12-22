// run.cjs — DUSTWAKE's test:   NODE_PATH=$(npm root -g) node dustwake/test/run.cjs
//
// Both routes are played to the end by bot.js, with real key events, on a clock
// the test moves itself (?hold and G.step), so a minute and a half of desert
// takes a second or two. Around that: what the sand hears, the best time, what
// is not recorded, pausing, the pad, a phone, and that the sand you see (GLSL)
// is the sand you stand on (JS) on both routes. Chance is seeded, so a failure
// happens again. --seed=n tries another. Four pages of one browser at once.

const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '../..');
const SEED = +(process.argv.find((a) => a.startsWith('--seed=')) || '--seed=7').slice(7);
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary' };
const bot = fs.readFileSync(path.join(__dirname, 'bot.js'), 'utf8');

let failed = 0, passed = 0;
const check = (ok, name, more = '') => { if (ok) passed++; else failed++; console.log(`${ok ? '  ok ' : 'FAIL '} ${name}${more !== '' ? `   ${more}` : ''}`); };
const errors = [];

const serve = () => new Promise((done) => {
  const s = http.createServer((q, a) => {
    let f = path.normalize(path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname)));
    if (!f.startsWith(ROOT)) { a.writeHead(403); return a.end(); }
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    if (!fs.existsSync(f)) { a.writeHead(404); return a.end(); }
    a.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
    fs.createReadStream(f).pipe(a);
  }).listen(0, '127.0.0.1', () => done(s));
});

// in every page: seeded chance, and a pad that is only there once a test plugs it in
function init(seed) {
  let s = seed;
  Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  window.seed = (n) => { s = n; };
  window.pad = null; navigator.getGamepads = () => (window.pad ? [window.pad] : []);
}

(async () => {
  const t0 = Date.now(), server = await serve(), base = `http://127.0.0.1:${server.address().port}/dustwake/`;
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

  async function lane(options) {
    const ctx = await browser.newContext(options);
    await ctx.route((u) => u.hostname !== '127.0.0.1', (r) => r.abort());          // the webfont: not this test's business
    await ctx.addInitScript(init, SEED);
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text().slice(0, 300)); });
    const ready = async () => {
      await page.waitForFunction(() => window.__dustwake && window.__dustwake.ready, null, { timeout: 60000, polling: 50 });
      await page.evaluate(bot + '\nwindow.G = window.__dustwake; window.bot = Bot(); seed(' + SEED + ');');
    };
    const open = async (query) => { await page.goto(base + query); await ready(); };
    const text = (id) => page.evaluate((i) => document.getElementById(i).innerText, id);
    const fits = () => page.evaluate(() => {
      const w = innerWidth, out = [...document.querySelectorAll('body *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && getComputedStyle(e).visibility !== 'hidden' && !e.closest('#threat') && (r.right > w + 1 || r.left < -1); });
      return document.documentElement.scrollWidth <= w && !out.length ? '' : `${document.documentElement.scrollWidth} px wide; ${out.map((e) => e.id || e.tagName).join(' ')}`;
    });
    return { page, ctx, ready, open, text, fits, best: (r) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), `dustwake-best-${r}`) };
  }
  const ran = (r) => `${r.time.toFixed(1)} s, taken ${r.taken.length}${r.taken.length ? ` (${r.taken.join('; ')})` : ''}, ${r.swells} swells dodged, ${r.left} m left`;

  // ── KELSO WELLS, end to end ──
  async function wells() {
    const L = await lane({ viewport: { width: 640, height: 400 } });
    await L.open('?hold');
    const r = await L.page.evaluate(() => { const before = G.state; const r = bot.play(bot.wells); G.step(5); G.render(); return { ...r, before }; });
    check(r.before === 'title' && r.state === 'win', 'KELSO WELLS can be finished from the title, by keyboard', ran(r));
    check(['B', 'C', 'D', 'E', 'F'].every((k, i, a) => r.splits[k] > (i ? r.splits[a[i - 1]] : 0)), 'it is split at all five shelves, in order', JSON.stringify(r.splits));
    const b = await L.best('wells');
    check(b && Math.abs(b.t - r.time) < 0.01 && b.splits.F === r.splits.F && b.taken === r.taken.length, 'the best time is saved with its splits', JSON.stringify(b));
  }

  // ── PUMP LINE, end to end, on a phone's frame; then what the best time is for ──
  async function pumpline() {
    const L = await lane({ viewport: { width: 390, height: 844 } }), { page } = L;
    await L.open('?hold');
    const picked = await page.evaluate(() => { G.step(5); bot.tap('ArrowRight'); return { route: G.info().route, card: document.querySelector('#routes [aria-pressed=true]').innerText, state: G.state }; });
    check(picked.route === 'pumpline' && /PUMP LINE/.test(picked.card) && picked.state === 'title', 'an arrow key picks the second route', picked.card.replace(/\s+/g, ' '));
    await page.reload(); await L.ready();
    check(await page.evaluate(() => G.info().route) === 'pumpline', 'the pick is remembered');
    check(/NO TIME YET/.test(await L.text('routes')), 'no time on the card yet');

    const r = await page.evaluate(() => { const r = bot.play(bot.pumpline); G.step(70); G.render(); return { ...r, pumps: G.world.pumps.filter((p) => p.used).length }; });
    check(r.state === 'win', 'PUMP LINE can be finished from the title, by keyboard', ran(r));
    check(r.pumps === 3, 'by running the relay: all three thumpers used');
    const end = (await L.text('win')).replace(/\s+/g, ' '), b = await L.best('pumpline');
    check(/PUMP LINE/.test(end) && /FIRST TIME/.test(end) && /TIME \d:\d\d\.\d\d/.test(end) && /TIMES TAKEN \d/.test(end), 'the end screen says so', end);
    check(await L.fits() === '', 'the end screen fits a phone', await L.fits());

    await Promise.all([page.waitForNavigation(), page.evaluate(() => { bot.tap('Enter'); })]);         // RUN IT AGAIN
    await L.ready();
    const again = await page.evaluate(() => { const was = G.state; bot.step(180); const r = bot.play(bot.pumpline, 'B');          // three seconds slow off the mark
      return { was, at: r.splits.B, says: document.getElementById('split').textContent }; });
    const off = again.at - b.splits.B;
    check(again.was === 'play', 'RUN IT AGAIN goes straight back in');
    check(off > 1.5 && again.says === `NUMBER TWO +${off.toFixed(1)}`, 'a checkpoint is timed against the best run', again.says);
    await L.open('?hold');
    const card = (await L.text('routes')).replace(/\s+/g, ' '), m = Math.floor(b.t / 60);
    check(card.includes(`BEST ${m}:${(Math.floor((b.t - m * 60) * 100) / 100).toFixed(2).padStart(5, '0')}`), 'and the title reads it back', card);

    // a worse run leaves it alone, a better one takes its place
    const kept = await page.evaluate(async () => { const T = await import('./js/times.js'); const a = T.saveBest('pumpline', { t: 999, splits: {}, taken: 0 }), t1 = T.loadBest('pumpline').t; const c = T.saveBest('pumpline', { t: 9, splits: {}, taken: 0 }); localStorage.setItem('dustwake-best-pumpline', '{"t":"x"'); return [a.isBest, t1, c.isBest, T.loadBest('pumpline')]; });
    check(!kept[0] && kept[1] === b.t && kept[2] && kept[3] === null, 'only a better time replaces it, and rubbish in storage is no time at all');
  }

  // ── the rules ──
  async function rules() {
    const L = await lane({ viewport: { width: 480, height: 320 } }), { page } = L;
    await L.open('?hold&route=wells');
    const c = await page.evaluate(() => {
      const t = () => G.stats.time, out = {};
      G.step(120); out.title = t();
      bot.tap('Enter'); G.step(120); out.opening = t();
      G.step(120); out.play = t();
      bot.tap('Escape'); out.paused = G.state; const p = t(); G.step(180); out.during = t() - p;
      bot.tap('Escape'); G.step(60); out.after = t() - p; out.state = G.state;
      return out;
    });
    check(c.title === 0 && c.opening === 0 && c.play > 0.5, 'the clock waits for the title and the opening shot', JSON.stringify(c));
    check(c.paused === 'pause' && c.during === 0 && c.state === 'play' && c.after > 0.9, 'pause stops the clock, and it goes on after');

    // out on open sand, running straight and stopping for nothing
    const sand = await page.evaluate(() => {
      let hunted = 0, n = 0; bot.key('KeyW', true);
      while (P().alive && n++ < 60 * 60) { G.step(1); if (!hunted && G.worms.some((w) => w.onYou)) hunted = n / 60; }
      const at = G.stats.time, cause = P().cause; bot.letGo(); G.step(60 * 9);
      return { hunted, cause, secs: n / 60, card: G.stats.time - at, state: G.state, deaths: G.stats.deaths };
      function P() { return G.player; }
    });
    check(sand.hunted > 0 && sand.cause === 'worm', 'running on open sand draws a dredger, and it takes you', `heard after ${sand.hunted.toFixed(1)} s, taken after ${sand.secs.toFixed(1)}`);
    check(sand.state === 'play' && sand.deaths === 1 && sand.card > 1, 'the clock runs on through a retry', `${sand.card.toFixed(1)} s since`);

    // the same noise, but onto a stone, and still
    const rock = await page.evaluate(() => {
      let n = 0, hunted = false, near = 1e9;
      while (n++ < 60 * 30 && !hunted) { bot.walk(G.player.z < 30 ? 0.9 : Math.PI); bot.step(); hunted = G.worms.some((w) => w.onYou); }
      const there = bot.go([[-6, 43]], 1);
      bot.stand();
      for (n = 0; n < 60 * 25 && G.player.alive; n++) { bot.step(); for (const w of G.worms) near = Math.min(near, Math.hypot(w.x - G.player.x, w.z - G.player.z)); }
      bot.letGo();
      return { hunted, there, rock: G.player.rock, alive: G.player.alive, near };
    });
    check(rock.hunted && rock.there && rock.rock && rock.alive && rock.near < 25, 'standing on rock is safe, with one right there', `it came within ${rock.near.toFixed(1)} m`);

    // the sand on the screen is the sand underfoot, on both routes
    for (const id of ['wells', 'pumpline']) {
      const d = await page.evaluate(heights, id);
      check(d.route === id && d.max < 0.06 && d.span > 1.5, `${id}: GLSL and JS agree on the height of the sand`, `worst ${(d.max * 100).toFixed(1)} cm of ${d.n} points`);
    }

    // anything from ?debug keeps a run off the board
    await L.open('?hold&debug&route=wells');
    const dbg = await page.evaluate(() => {
      bot.step(5); bot.tap('Enter'); const clean = G.info().recorded;
      dispatchEvent(new KeyboardEvent('keydown', { code: 'Digit6', key: '6' })); dispatchEvent(new KeyboardEvent('keyup', { code: 'Digit6', key: '6' }));
      const r = bot.play(bot.wells); G.step(5);
      return { clean, state: r.state, recorded: r.recorded, says: document.getElementById('winBest').textContent, stored: localStorage.getItem('dustwake-best-wells') };
    });
    check(dbg.clean && dbg.state === 'win' && !dbg.recorded && /NOT RECORDED/.test(dbg.says) && dbg.stored === null, 'a run that warped is finished but not recorded', dbg.says);
    await L.open('?hold&debug&route=pumpline');
    const god = await page.evaluate(() => { bot.step(5); bot.tap('Enter'); const clean = G.info().recorded; bot.tap('KeyG'); bot.tap('KeyG'); return [clean, G.player.god, G.info().recorded]; });
    check(god[0] && !god[1] && !god[2], 'nor is one that was unkillable, even for a moment');

    // a pad: the d-pad picks, A starts and is not a throw, START pauses and goes on
    await L.open('?hold&route=wells');
    const pad = await page.evaluate(() => {
      const btn = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), out = [];
      window.pad = { id: 'test', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: btn, timestamp: 1 };
      const press = (i) => { btn[i].pressed = true; btn[i].value = 1; G.step(3); btn[i].pressed = false; btn[i].value = 0; G.step(3); };
      G.step(5); press(15); out.push(G.info().route); press(14); out.push(G.info().route); press(15);
      btn[0].pressed = true; btn[0].value = 1; G.step(30); out.push(G.state, G.player.aim < 0.01); btn[0].pressed = false; btn[0].value = 0; G.step(3);
      press(9); out.push(G.state); press(9); out.push(G.state);
      // aim, pause with the button still down, come back: nothing leaves the hand
      G.player.dyn = 1; const hold = (on) => { btn[0].pressed = on; btn[0].value = +on; };
      hold(true); G.step(30); const aimed = G.player.aim > 0.4; press(9); press(9); G.step(5); hold(false); G.step(5); out.push(aimed, G.state, G.player.dyn);
      window.pad = null;
      return out;
    });
    check(JSON.stringify(pad) === '["pumpline","wells","play",true,"pause","play",true,"play",1]', 'a pad picks, starts, pauses and resumes, and pausing mid-aim throws nothing', pad.join(' '));

    // that valley was swapped in under the title, there and back: it has to be the whole route, manners and all
    const swap = await page.evaluate(() => {
      const sw = G.world.pumps[0].sw; bot.go([[sw.x, sw.z]], 1.6); G.hud.toast('a line that is still up', 9);
      const on = bot.pump(0); G.step(1);
      return { on, worms: G.worms.length, pumps: G.world.pumps.length, fin: G.world.fin.state, says: document.getElementById('toast').textContent, hears: document.getElementById('hears').textContent };
    });
    check(swap.on && swap.worms === 4 && swap.pumps === 3 && swap.fin === 'none' && /^It pounds/.test(swap.says) && /NUMBER ONE/.test(swap.hears), 'a route picked on the title is all there, and says things as they happen', JSON.stringify(swap));
  }

  // ── a phone, with a thumb, on the real clock ──
  async function phone() {
    const L = await lane({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }), { page } = L;
    await L.open('');
    check(await L.fits() === '', 'phone: the title fits', await L.fits());
    const small = await page.evaluate(() => [...document.querySelectorAll('button')].filter((b) => b.getBoundingClientRect().width).filter((b) => { const r = b.getBoundingClientRect(); return r.width < 44 || r.height < 44; }).map((b) => b.id || b.innerText));
    check(!small.length, 'phone: every button on the title is 44 px or more', small.join(' '));
    await page.locator('#routes button').nth(1).tap();
    await page.waitForFunction(() => window.__dustwake.info().route === 'pumpline', null, { timeout: 5000 }).catch(() => {});
    const s1 = await page.evaluate(() => [G.info().route, G.state]);
    check(s1[0] === 'pumpline' && s1[1] === 'title', 'phone: a tap on a card picks it and does not start', s1.join(' '));
    await page.touchscreen.tap(195, 700);
    await page.waitForFunction(() => window.__dustwake.stats.time > 0.2, null, { timeout: 30000 }).catch(() => {});
    const s2 = await page.evaluate(() => [G.state, G.stats.time]);
    check(s2[0] === 'play' && s2[1] > 0.2, 'phone: a tap anywhere else starts, and the game runs by itself', s2.join(' '));
    check(await L.fits() === '', 'phone: the HUD fits', await L.fits());
    await page.locator('#pauseBtn').tap();
    await page.waitForFunction(() => window.__dustwake.state === 'pause', null, { timeout: 5000 }).catch(() => {});
    const p = await page.evaluate(async () => { const t = G.stats.time; await new Promise((r) => setTimeout(r, 600)); return [G.state, G.stats.time - t]; });
    check(p[0] === 'pause' && p[1] === 0, 'phone: II pauses, and the clock stands');
    check(await L.fits() === '', 'phone: the pause menu fits', await L.fits());
    await page.locator('#titleBtn').focus();                     // by TAB, say
    const aimed = await page.evaluate(() => [...document.querySelectorAll('.sel')].map((e) => e.id).filter((id) => id !== 'againBtn').join());
    await page.keyboard.press('Enter'); await page.waitForFunction(() => window.__dustwake?.state === 'title', null, { timeout: 9000 }).catch(() => {});
    const went = await page.evaluate(() => window.__dustwake?.state);
    check(aimed === 'titleBtn' && went === 'title', 'the button that has the focus is the one ENTER presses', `${aimed} -> ${went}`);
  }

  await Promise.all([wells, pumpline, rules, phone].map((f) => f().catch((e) => check(false, `${f.name} ran to its end`, e.message.split('\n')[0]))));
  check(!errors.length, 'no page errors', [...new Set(errors)].join(' | '));
  await browser.close(); server.close();
  console.log(`\n${passed} passed, ${failed} failed, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  process.exit(failed ? 1 : 0);
})();

/** in the page: ask the shader for its height at a grid of points, and compare with sand.height() */
async function heights(id) {
  const THREE = await import('three');
  if (G.state !== 'title') { G.step(1); }
  const { routeById, paintMask } = await import('./js/level.js');
  paintMask(G.sand, routeById(id));
  G.sand.setTime(37.3); G.sand.addCrater(-8, 60, 3, 1.4);
  G.sand.setBulge(0, 12, 140, 2.4, 0.9); G.sand.update(0);
  // the vertex shader's own functions, taken from the material rather than copied here
  const sh = { uniforms: {}, vertexShader: '#include <common>', fragmentShader: '' };
  G.sand.mesh.material.onBeforeCompile(sh);
  const N = 128, lib = sh.vertexShader.replace('#include <common>', '').replace(/varying [^;]*;/g, '');
  const mat = new THREE.ShaderMaterial({ uniforms: sh.uniforms, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `${lib}\nvoid main() { vec2 k = (gl_FragCoord.xy - 0.5) / ${N - 1}.0; vec2 p = vec2(-60.0 + 120.0 * k.x, -30.0 + 490.0 * k.y); float c; gl_FragColor = vec4(sHeight(p, sMask(p), c), 0.0, 0.0, 1.0); }` });
  const rt = new THREE.WebGLRenderTarget(N, N, { type: THREE.FloatType }), scene = new THREE.Scene(), out = new Float32Array(N * N * 4);
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));
  G.renderer.setRenderTarget(rt); G.renderer.render(scene, new THREE.Camera()); G.renderer.readRenderTargetPixels(rt, 0, 0, N, N, out); G.renderer.setRenderTarget(null);
  let max = 0, lo = 1e9, hi = -1e9;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const h = G.sand.height(-60 + 120 * i / (N - 1), -30 + 490 * j / (N - 1));
    max = Math.max(max, Math.abs(h - out[(j * N + i) * 4])); lo = Math.min(lo, h); hi = Math.max(hi, h);
  }
  return { route: id, max, span: hi - lo, n: N * N };
}
