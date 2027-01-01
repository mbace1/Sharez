// WHAT A PHONE HAS TO DRAW, on every river of the tour, in a real race with everybody in it.
//   node tooberz/test/budget.cjs [river ...] [--desk]      --desk: the same on a desktop, with its own limits
// The limits are the ones in LOOKS.md. A race is stepped by hand and only the pictures that are measured are drawn.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const ROOT = path.join(__dirname, '..', '..'), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const DESK = process.argv.includes('--desk'), CALLS = DESK ? 190 : 107, TRIANGLES = DESK ? 900000 : 280000, AT = [48, 170, 330, 450, 540];
const serve = () => new Promise(done => { const s = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname)); fs.readFile(f.endsWith(path.sep) ? f + 'index.html' : f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[path.extname(f)] || (f.endsWith(path.sep) ? 'text/html' : 'application/octet-stream') }); r.end(d); }); }); s.listen(0, () => done(s)); });
(async () => {
  const s = await serve(), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let bad = 0;
  const named = process.argv.slice(2).filter(a => a !== '--desk'), rivers = named.length ? named : ['vang-vieng', 'west-coast', 'flooded-town', 'kalja-kellunta', 'dinosaur-valley', 'the-nile', 'venice', 'the-big-falls'];
  const one = async id => {
    const p = await b.newPage(DESK ? { viewport: { width: 1280, height: 720 } } : { viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }), errors = []; p.on('pageerror', e => errors.push(e.message));
    p.on('console', m => { if (/Tooberz look/.test(m.text()) && errors.length < 2) errors.push(m.text().slice(0, 160).replace(/\s+/g, ' ')); });      // a look that breaks shows the plain drawing and says so here, and nowhere else
    await p.addInitScript(() => { window.__cbs = []; window.__now = 0; window.requestAnimationFrame = cb => { __cbs.push(cb); return 1; }; window.__tick = n => { for (let i = 0; i < n; i++) { __now += 1000 / 30; const c = __cbs; __cbs = []; c.forEach(f => f(__now)); } }; });
    await p.goto(`http://localhost:${s.address().port}/tooberz/?seed=7&course=${id}`); await p.waitForFunction(() => window.__tz && __tz.mode === 'lobby', null, { timeout: 60000, polling: 200 });
    await p.evaluate(() => { window.__t = setInterval(() => __tick(1), 50); }); await p.waitForFunction(() => __tz.view.lookReady(__tz.R), null, { timeout: 60000, polling: 200 });
    const out = await p.evaluate(at => {
      clearInterval(__t); const v = __tz.view, r = v.renderer, draw = r.render.bind(r); r.render = () => {}; __tz.debug.start([v.phone ? 'touch' : 'kb1'], 99); r.info.autoReset = false;
      const S = __tz.sim, T = S.tubers, h = { cool: 1, hold: 0, lane: 0, laneT: 1, ax: 0, az: -1 }, step = S.step.bind(S); S.step = (inp = []) => { inp = inp.slice(); T[0].bot = h; const n = S._bot(T[0]); T[0].bot = null; inp[0] = n; return step(inp); };
      const Q = __tz.R.level.pool, seen = []; for (const n of at.concat(Q ? [Q.s + 8, Q.giant.s - 3, Q.giant.s + 3, Q.giant.s + 16] : []).sort((a, b) => a - b)) {      // and inside the party, above all at the giant
        let k = 0; while (T[0].s < n && !T[0].finished && k++ < 1500) __tick(1); r.info.reset(); r.render = draw; __tick(1); r.render = () => {}; seen.push([Math.round(T[0].s), r.info.render.calls, r.info.render.triangles]); }
      // a rider who is not in the picture has no size in the one draw either, and comes back whole
      const crew = v.course.children.find(o => o.name === 'one-draw'), size = () => { crew.skeleton.update(); return v.riders[1].solid.reduce((a, m) => { const i = crew.skeleton.bones.indexOf(m); return a + Math.abs(crew.skeleton.boneMatrices[i * 16 + 15]); }, 0); };
      const g = v.riders[1].g, was = g.visible; g.visible = true; const all = size(); g.visible = false; const less = size(); g.visible = was;
      return { seen, racers: T.length, all, less, own: v.riders.every(q => q.solid.every(m => !m.layers.test(v.camera.layers))) };
    }, AT);
    const over = out.seen.filter(o => o[1] > CALLS || o[2] > TRIANGLES), ok = !over.length && !errors.length && out.own && out.less < out.all; if (!ok) bad++;
    console.log(ok ? 'ok  ' : 'FAIL', id.padEnd(16), out.racers, 'racers;', out.seen.map(o => `${o[0]}m ${o[1]}/${Math.round(o[2] / 1000)}k`).join('  '), errors.join(' '), out.own ? '' : 'pieces drawn twice', out.less < out.all ? '' : 'a hidden rider is still drawn'); await p.close(); };
  const left = rivers.slice(); await Promise.all([0, 1].map(async () => { while (left.length) await one(left.shift()); }));
  await b.close(); s.close(); assert.equal(bad, 0); console.log(`${rivers.length} rivers within ${CALLS} calls and ${TRIANGLES / 1000}k triangles on a ${DESK ? 'desktop' : 'phone'}`);
})().catch(e => { console.error(e); process.exit(1); });
