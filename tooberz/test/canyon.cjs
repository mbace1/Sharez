// What v19 changed for the player, in a browser: the canyon is the river you get, one player has
// their own camera, everybody has a face and a voice, and a pad that drops out stops the race once.
//   NODE_PATH=$(npm root -g) node test/canyon.cjs [picker crew lobby finish line late pace glass solo pad phone classic lite]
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
const only = process.argv.slice(2), want = k => !only.length || only.includes(k);

(async () => {
  await new Promise(r => server.listen(0, r));
  const base = `http://localhost:${server.address().port}/tooberz/`;
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });

  // Frames are pumped by hand: a software-drawn canyon takes a second a frame, and nothing here is
  // about how fast it draws. pump(n) is n frames of the real loop, 1/30 s apart.
  const open = async (url, opts = { viewport: { width: 640, height: 360 } }) => {
    const p = await b.newPage(opts), errs = [];
    p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
    await p.addInitScript(() => {
      window.__cbs = []; let now = 0;
      window.requestAnimationFrame = f => window.__cbs.push(f);
      window.__pump = k => { while (k--) { now += 1000 / 30; const c = window.__cbs; window.__cbs = []; for (const f of c) f(now); } };
      window.__pads = [null, null, null, null]; navigator.getGamepads = () => window.__pads;
      window.__plug = i => { window.__pads[i] = { connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }; };
    });
    await p.goto(base + url + (/course=/.test(url) ? '' : (/\?/.test(url) ? '&' : '?') + 'course=canyon'));
    await p.waitForFunction(() => window.__tz?.mode === 'lobby', null, { timeout: 60000, polling: 100 });
    // draw one frame in ten; the canvas is only looked at where a check says so
    await p.evaluate(() => { const v = __tz.view; if (!v.renderer) return; const r = v.renderer.render.bind(v.renderer); let k = 0; v.renderer.render = (a, c) => { if (window.__draw || ++k % 10 === 0) r(a, c); }; });
    const pump = (k = 1) => p.evaluate(k => __pump(k), k);
    return { p, errs, pump,
      key: async k => { await p.keyboard.down(k); await pump(2); await p.keyboard.up(k); await pump(2); },
      press: async (i, btn) => { await p.evaluate(([i, x]) => { __pads[i].buttons[x].pressed = true; }, [i, btn]); await pump(2); await p.evaluate(([i, x]) => { __pads[i].buttons[x].pressed = false; }, [i, btn]); await pump(2); },
      river: () => p.evaluate(() => __tz.R.id),
      race: (who, cpus) => p.evaluate(([w, c]) => { __tz.debug.start(w, c); __tz.debug.advance(200); }, [who, cpus]) };
  };
  // how many different colours are on the screen, and how light the middle of it is
  const look = p => p.evaluate(() => {
    window.__draw = true; __tz.view.update(.016); window.__draw = false;
    const g = document.createElement('canvas'); g.width = 64; g.height = 36; const x = g.getContext('2d');
    x.drawImage(__tz.view.canvas || __tz.view.renderer.domElement, 0, 0, 64, 36);
    const d = x.getImageData(0, 0, 64, 36).data, seen = new Set();
    for (let i = 0; i < d.length; i += 4) seen.add((d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4));
    return seen.size;
  });

  if (want('picker')) {
    const { p, errs, key, press, pump, river } = await open('?graphics=compatible'), menu = require('./_menu.cjs')(p, { pump }); await menu.game(); await menu.ready();
    ok(await river() === 'canyon', 'you get the canyon without asking: ' + await river());
    const seen = []; for (let i = 0; i < 11; i++) { await key('ArrowRight'); seen.push(await river()); }
    ok(seen[0] === 'classic' && seen[1] === 'dam-break' && seen[10] === 'canyon', 'to the right it goes canyon, original, dam ... and round again');
    ok(seen.slice(2, 10).join() === 'kalja-kellunta,dinosaur-valley,the-nile,vang-vieng,west-coast,flooded-town,venice,the-big-falls', 'and past the eight stops of the World Tour: ' + seen.slice(2, 10).join(' '));
    await p.evaluate(() => __plug(0)); await pump(2); await press(0, 15); ok(await river() === 'classic', 'the cross does the same from a pad'); await press(0, 14); ok(await river() === 'canyon', 'and back');
    await menu.hit('f:r-2'); ok(await river() === 'dam-break' && await p.locator('[data-act="f:r-2"][aria-current=true]').count() > 0, 'and so does pressing one'); await menu.hit('f:r-0'); ok(await river() === 'canyon', 'either way');
    await pump(3); ok(await p.evaluate(() => __tz.sim.river === __tz.R && __tz.view.sim === __tz.sim), 'the river behind the menu is the one you picked');
    ok(!errs.length, 'no page errors ' + errs.join(' | ')); await p.close();
  }

  // two or more people in the canyon: panes.js. Close lenses, each with its own person in it.
  const couch = async (p, race, pump) => {
    const seen = () => p.evaluate(() => { const v = __tz.view, P = v.panes, T = __tz.sim.tubers, o = {};
      return { on: P.on, mode: P.mode, people: P.people.length, solo: document.body.classList.contains('solo'), css: document.body.className, lens: (P.shown || []).map(({ e, who, r, spare }, i) => {
        const men = spare ? [] : who < 0 ? P.people : [who];
        return { who, spare: !!spare, x: r.x, y: r.y, men: men.map(id => { const q = T[id].rider.translation(), c = e.camera.position; P.project(i, q.x, q.y + .3, q.z, o); return { on: o.on, d: Math.hypot(c.x - q.x, c.y - q.y, c.z - q.z) }; }) }; }),
        ring: P.rings.map(o => o.m.visible) }; });
    const apart = (n, gap) => p.evaluate(([n, gap]) => { const s = __tz.sim; for (let i = 0; i < n; i++) { const at = 60 + i * gap; s.teleport(s.tubers[i], __tz.R.cx(at) + i, -at, { x: 0, y: 0, z: -5 }); } }, [n, gap]);
    const close = l => l.men.every(m => m.on && m.d < 9);
    await race(['kb1', 'kb2'], 3); await pump(45);
    let two = await seen();
    ok(two.on && two.mode === 'mix' && !two.solo && /couch/.test(two.css) && two.lens.length === 1 && two.lens[0].men.length === 2 && two.lens[0].men.every(m => m.on), 'two players together: one lens holds both, and the couch HUD');
    ok(two.lens[0].men.some(m => m.d < 9), `and it is a close one, ${two.lens[0].men.map(m => m.d.toFixed(1)).join(' and ')} m off`);
    // while somebody is in a grip nothing may split
    await apart(2, 18); await p.evaluate(() => { __tz.sim.tubers[0].grippedBy = __tz.sim.tubers[2]; for (let i = 0; i < 60; i++) { __tz.sim.clock += 1 / 60; __tz.view.panes.follow(1 / 60, __tz.sim.clock); } });
    ok(await p.evaluate(() => __tz.view.panes.want === 0), 'no split while one of them is being held');
    await p.evaluate(() => { __tz.sim.tubers[0].grippedBy = null; for (let i = 0; i < 150; i++) __tz.view.panes.follow(1 / 60, __tz.sim.clock); });
    two = await seen();
    ok(two.lens.length === 2 && two.lens.every(close) && two.lens[0].who === 0 && two.lens[0].x === 0 && two.lens[1].x > 0, 'eighteen metres apart: a close pane each, the first player on the left');
    await race(['kb1', 'kb2', 'pad0', 'pad1'], 2); await pump(20); await apart(4, 3); await pump(12);
    const four = await seen();
    ok(four.mode === 'split' && four.lens.length === 4 && four.lens.every(close) && four.lens.map(l => l.who).join() === '0,1,2,3' && /quarters/.test(four.css), 'four players: a close corner each, in seat order');
    ok(new Set(four.lens.map(l => l.x + ':' + l.y)).size === 4 && four.ring.every(Boolean), 'four different corners, and a ring under everybody');
    await race(['kb1', 'kb2', 'pad0'], 3); await pump(20); await apart(3, 3); await pump(12);
    const three = await seen();
    ok(three.lens.length === 4 && three.lens.filter(l => !l.spare).every(close) && three.lens[3].spare, 'three players: the fourth corner looks at whatever is going on');
    ok(await look(p) > 12, 'and it draws a scene');
  };

  if (want('crew')) {
    const { p, errs, key, press, pump } = await open('?graphics=compatible'), menu = require('./_menu.cjs')(p, { pump });
    const crew = () => p.evaluate(() => __tz.crew.join(' ')), names = () => p.evaluate(() => [...document.querySelectorAll('.seat.in strong')].map(e => e.textContent).join(', '));
    await menu.game(); ok(await crew() === '0' && await names() === 'Deckhand', 'P1 sits down as the Deckhand');
    await key('KeyD'); ok(await crew() === '1' && await names() === 'Mustache', 'D makes them the next one');
    await key('ArrowLeft'); await key('ArrowLeft'); ok(await crew() === '7', 'alone, the arrows do it too, and it goes round the end: ' + await names());
    await key('ArrowRight'); await key('ArrowRight'); await key('Enter');
    ok(await crew() === '1 0', 'P2 gets somebody else: ' + await names());
    await key('ArrowRight'); ok(await crew() === '1 2', 'and steps over the one that is taken');
    await p.evaluate(() => __plug(0)); await pump(2); await press(0, 0); ok(await crew() === '1 2 0', 'a pad sits down as the first one free');
    await press(0, 15); ok(await crew() === '1 2 3', 'its d-pad steps over two');
    await p.evaluate(() => { __pads[0].axes[0] = -1; }); await pump(6); await p.evaluate(() => { __pads[0].axes[0] = 0; }); await pump(2);
    ok(await crew() === '1 2 0', 'one push of the stick is one step');
    await menu.hit('f:c-6'); ok(await crew() === '6 2 0' && await menu.step() === 'who', 'the mouse belongs to the keyboard: pressing somebody makes P1 them');
    await menu.hit('f:c-2'); ok(await crew() === '6 2 0', 'but not somebody who is taken');
    for (let i = 0; i < 9; i++) { await key('KeyD'); await key('ArrowRight'); }
    ok(await p.evaluate(() => new Set(__tz.crew).size === 3), 'however long you press, never the same one twice');
    await key('Space'); const sure = await crew(); await key('KeyD'); ok(await crew() === sure && await p.locator('.seat.ready').count() === 1, 'whoever is ready stays who they are'); await key('Backspace'); ok(await p.locator('.seat.ready').count() === 0 && await p.evaluate(() => __tz.seats.length) === 3, 'until they take it back, which costs nobody a seat');
    await key('Enter'); await press(0, 0); await pump(60); ok(await menu.step() === 'who', 'two of three ready is not enough'); await key('Space'); await menu.at('where'); ok(true, 'with the third one it goes on by itself'); await menu.go();
    ok(await p.evaluate(() => { const c = __tz.sim.tubers.map(t => t.color); return new Set(c).size === c.length && __tz.crew.every((k, i) => c[i] === k); }), 'the race has those people in it, and the CPUs are the others');
    const was = (await crew()).split(' ');
    const again = async () => { await p.reload(); await p.waitForFunction(() => window.__tz?.mode === 'lobby', null, { timeout: 60000, polling: 100 }); await menu.game(); };
    await again(); ok(await crew() === was[0], 'and it is remembered next time');
    await p.evaluate(() => { localStorage.setItem('tooberz:who', '{"kb1":99,"last":"x"}'); }); await again(); ok(await crew() === '0', 'nonsense in storage is the Deckhand');
    for (const junk of ['5', '[]', '"x"', 'null']) {
      await p.evaluate(j => localStorage.setItem('tooberz:who', j), junk); await again();
      await key('KeyD'); ok(await crew() === '1' && await p.evaluate(() => localStorage.getItem('tooberz:who')[0] === '{'), `and so is ${junk}, which can still be changed`);
    }
    ok(!errs.length, 'no page errors ' + errs.join(' | ')); await p.close();
  }

  // four people round one phone: with the ball and without it, everything is on the glass, big enough, and on top of nothing
  if (want('lobby')) for (const [w, h, q] of [[667, 375, ''], [844, 390, ''], [360, 640, ''], [390, 780, ''], [360, 640, '?graphics=compatible'], [667, 375, '?graphics=compatible']]) {
    const { p, key, press, pump } = await open(q, { viewport: { width: w, height: h }, hasTouch: true, isMobile: true }), menu = require('./_menu.cjs')(p, { pump, tap: true });
    if (!q) await menu.is(() => { if (__tz.front.ball?.failed) throw __tz.front.ball.failed; return __tz.front.ball?.shown > 3; }); await menu.game(); await key('Space'); await p.evaluate(() => { __plug(0); __plug(1); }); await pump(2); await press(0, 0); await press(1, 0); await pump(60);
    const o = await p.evaluate(() => { const R = e => e.getBoundingClientRect(), vis = e => e.checkVisibility(), all = s => [...document.querySelectorAll(s)].filter(vis), B = all('#f-go, #f-cpu button, #f-back, .head.here'), low = all('.seat, #f-cpu, #f-go'), over = (a, b) => { a = R(a); b = R(b); return a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1; };
      return { n: __tz.seats.length, off: [...B, ...low].filter(e => { const r = R(e); return !e.classList.contains('head') && (r.left < 0 || r.top < 0 || r.right > innerWidth + .5 || r.bottom > innerHeight + .5); }).map(e => e.id || e.className), small: B.filter(e => Math.min(R(e).width, R(e).height) < 43.9).map(e => e.id || e.className), hit: low.flatMap((a, i) => low.slice(i + 1).filter(b => over(a, b)).map(b => (a.id || a.className) + ' on ' + (b.id || b.className))), heads: all('.head.here').length || all('.flat .head').length }; });
    ok(o.n === 4 && o.heads === 8 && !o.off.length && !o.small.length && !o.hit.length, `${w} x ${h}${q ? ', no ball' : ''}, four seats: eight to choose from, and Ready in reach ${[...o.off, ...o.small, ...o.hit]}`); await p.close();
  }

  // a real race down to the line with a bot's hands on the paddle, watched frame by frame
  if (want('line')) for (const [seed, last, calm] of [[3, false, false], [6, true, false], [2, false, true], [8, false, false]]) {
    const { p, errs } = await open('?seed=' + seed, { viewport: { width: 640, height: 360 }, reducedMotion: calm ? 'reduce' : 'no-preference' });
    const o = await p.evaluate(last => {
      __tz.debug.start(['kb1'], 5); const s = __tz.sim, me = s.tubers[0], hands = { cool: 1, hold: 0, lane: 0, laneT: 1, ax: 0, az: -1 }, st = s.step.bind(s), L = __tz.R.LENGTH, v = __tz.view, cam = v.camera;
      s.step = i => { if (!me.finished && s.phase === 'run') { me.bot = hands; const q = s._bot(me); me.bot = null; i = i.slice(); i[0] = q; if (last && s.finished < 5 && me.s > L - 25) { q.mz = 1; q.hop = false; } } return st(i); };
      let k = 0; while (me.s < L - 22 && k++ < 9000) __tz.debug.advance(1); v.chasing = false;
      const look = () => { cam.updateMatrixWorld(); return cam.getWorldDirection(cam.position.clone()); }, out = { turn: [], cuts: [], head: 99 };
      const seen = () => s.tubers.filter(t => s.phase === 'done' || !t.finished).filter(t => { const g = v.riders[t.id].g.position, d = g.distanceTo(cam.position), q = g.clone().project(cam); return q.z < 1 && Math.abs(q.x) < 1 && Math.abs(q.y) < 1 && d < 60; }).length;
      let n, since = 99, was = look(), at = cam.position.clone(), home = false, pod = false, cut = null;
      for (k = 0, n = 0; k < 1500 && n < 40; k++) {
        __pump(1); const d = look(), a = Math.acos(Math.min(1, d.dot(was))) * 57.3, m = cam.position.distanceTo(at); was = d; at.copy(cam.position);
        if (v.home) out.turn.push(a);
        if (cut) { cut.drift = m; cut = null; }                       // the frame after a cut
        since++;
        if (home && !v.home || !v.home && v.podium && !pod) { out.cuts.push(cut = { gap: since, moved: m, seen: seen(), fov: cam.fov }); since = 0; }
        home = !!v.home; if (!home && v.podium) { pod = true; for (const t of s.standings().slice(0, 3)) out.head = Math.min(out.head, v.riders[t.id].g.position.distanceTo(cam.position)); n++; }
      }
      return { ...out, place: me.place };
    }, last);
    const worst = Math.max(...o.turn.slice(calm ? 1 : 0));
    ok(o.turn.length > 60 && worst < (calm ? .5 : 5.5), calm ? `reduced motion: cut to the front, and nothing turns after it (${worst.toFixed(1)} degrees)` : `seed ${seed}, place ${o.place}: over the line the lens never turns more than ${worst.toFixed(1)} degrees in a frame`);
    ok(o.cuts.length && o.cuts.every(c => c.moved > 5 && c.drift < .3 && c.seen && c.fov < 46), 'then a real cut, with riders in it at once: ' + o.cuts.map(c => `${c.moved.toFixed(0)} m, ${c.seen} in the picture`).join('; '));
    ok(o.cuts.every(c => c.gap >= 29), 'and nothing is only glimpsed between two cuts: ' + o.cuts.map(c => c.gap).join(', ') + ' frames');
    ok(o.head > 5, `and the lens never goes through the winners (${o.head.toFixed(1)} m)`);
    ok(!errs.length, 'no page errors ' + errs.join(' | ')); await p.close();
  }

  // two on one lens may drift apart, but not for long
  if (want('late')) for (const seed of [1, 2, 3, 4, 5, 7, 10]) {
    const { p, errs } = await open('?seed=' + seed);
    const far = await p.evaluate(() => {
      __tz.debug.start(['kb1', 'kb2'], 2); const s = __tz.sim, q = __tz.view.panes; for (let i = 0; i < 2; i++) s.tubers[i].bot = { cool: 1, hold: 0, lane: 0, laneT: 1, ax: 0, az: -1 };
      let k = 0, n = 0, worst = 0; while (s.phase !== 'done' && k++ < 4000) { __tz.debug.advance(2); if (!q.live()) continue; q.follow(1 / 30, s.clock); n = q.apart === 0 && q.gap > 18 ? n + 1 : 0; worst = Math.max(worst, n / 30); }
      return worst;
    });
    ok(far < 3 && !errs.length, `seed ${seed}: never more than ${far.toFixed(1)} s on one lens over 18 m apart`); await p.close();
  }

  if (want('pace')) {
    const { p, errs } = await open('?seed=2');
    // hz: what the display shows. gain: how much shorter a frame gets with each step
    // direct: only the judge, without the rest of the frame round it
    const run = (hz, gain, n = 2, direct = false) => p.evaluate(([hz, gain, n, direct]) => {
      const v = __tz.view, q = v.panes; let clk = 1e6; performance.now = () => clk; v.post.on = true; q.level = 0; q.known = {};
      const T = 1000 / 60, ms = () => Array.isArray(gain) ? Math.ceil(gain[q.level] / T - 1e-6) * T : 1000 / hz * gain ** q.level;     // a list: the work in each step, shown on a 60 Hz screen
      const pump = k => { while (k--) { clk += ms(); direct ? q._pace(0) : __pump(1); } };
      __tz.debug.start(['kb1', 'kb2', 'pad0', 'pad1'].slice(0, n), 2); if (direct) { __tz.debug.advance(200); __pump(3); } const from = q.level, seen = new Set(); for (const end = clk + 24000; clk < end && !(q.fixed[q.count] && q.level === from);) { pump(1); seen.add(q.level); }
      const at = q.level, s = __tz.sim; s.phase = 'done'; s.tubers.forEach((t, i) => { t.finished = true; t.place = i + 1; t.finishT = 60 + i; }); pump(direct ? 0 : 300); const post = v.post.on, slow = v.ease.level;
      __tz.debug.lobby(); const lobby = q.level; __tz.debug.start(['kb1'], 2); return { from, at, most: Math.max(...seen), post, slow, kept: lobby === at && q.level === at };
    }, [hz, gain, n, direct]);
    const slow = await run(20, .75), four = await run(30, 1, 4, true), cap = await run(30, 1);
    const again = await p.evaluate(() => { const v = __tz.view, q = v.panes; q.level = 0; let clk = performance.now(), most = 0; performance.now = () => clk; __tz.debug.start(['kb1', 'kb2'], 2); __tz.debug.advance(200); __pump(3); for (let i = 0; i < 300; i++) { clk += 1000 / 30; q._pace(0); most = Math.max(most, q.level); } return most; }), c40 = await run(40, 1, 2, true);
    ok([cap, four, c40].every(o => o.at === o.from) && cap.from === 0 && four.from === 1, 'a display held at 30 or 40 a second: nothing helps, and every step is taken back');
    ok(again === 0, 'and the next race does not try it all again');
    // the work a slow machine does in each step, in ms, rounded up to whole ticks of a 60 Hz screen
    for (const [w, k] of [[[45, 30, 29, 20, 15], 2], [[0, 30, 25, 19, 15], 4], [[0, 40, 39, 28, 15], 4], [[48, 47, 46, 30, 16], 2]]) {
      const o = await run(0, w, k, true); ok(Math.ceil(w[o.at] / 16.67) === 1, `${k} players on a screen that rounds up, ${w.slice(k > 2 ? 1 : 0).join(' ')} ms: the steps that do nothing do not stop it (step ${o.at})`);
    }
    // Several races in a row, only the judge. work: ms a frame in each step, or a function of the race,
    // the seconds gone and the lenses up. Back comes, for each race: the step it ended on, the ms there, how often it moved.
    const races = (work, k = 2, count = 6) => p.evaluate(([work, k, count]) => {
      const q = __tz.view.panes, f = typeof work === 'string' ? (0, eval)(work) : () => work; let clk = 1e6; performance.now = () => clk; q.level = 0; q.known = {}; const out = [], grade = q._grade; q._grade = () => {};
      __tz.debug.start(['kb1', 'kb2', 'pad0', 'pad1'].slice(0, k), 2);
      for (let r = 0; r < count; r++) {
        q.begin(__tz.sim); const seen = [q.level]; let ms = 0;
        for (let t = 0; t < 40; t += ms / 1000) { const n = k > 2 ? k : t > 15 && t < 30 ? 2 : 1; q.shown = { length: n }; ms = f(r, t, n)[q.level]; clk += ms; q._pace(0); if (seen.at(-1) !== q.level) seen.push(q.level); }
        q.shown = null; out.push({ at: q.level, ms, moves: seen.length - 1 });
      }
      q._grade = grade; return out;
    }, [typeof work === 'function' ? work.toString() : work, k, count]);
    const say = o => o.map(r => `${r.at}:${r.ms.toFixed(0)}`).join(' ');
    for (const w of [[36, 31, 27.5, 24, 23.5], [66, 60, 50, 47, 44], [45, 41, 40, 40, 40], [30, 26, 25.5, 25, 24.5]]) for (const k of [2, 4]) {
      const o = await races(w, k); ok(o[0].at > 0 && o.every(r => r.ms <= o[0].ms * 1.02) && o.slice(1).every(r => r.moves <= 1 + (r.at === 4)), `${k} players, six races, ${w.join(' ')} ms: none ends slower than the first, and none tries it all again (${say(o)})`);
    }
    for (const c of [33.4, 25]) for (const k of [2, 4]) { const o = await races([c, c, c, c, c], k); ok(o.every(r => r.at === (k > 2 ? 1 : 0)) && o.slice(1).every(r => !r.moves), `${k} players, six races on a display held at ${c} ms: full quality, and no steps after the first race`); }
    // a held display with one heavy stretch a race, where a frame misses a tick: the picture comes back, and is not tried for in vain again
    for (const k of [2, 4]) { const o = await races((r, t, n) => [1, .93, .8, .7, .6].map(g => (t > 16 && t < 20 ? 1.25 : .8) * g > 1 ? 66.7 : 33.3), k); ok(o.every(r => r.at === (k > 2 ? 1 : 0)) && o.slice(3).every(r => !r.moves), `${k} players, a held display with a heavy stretch in every race: full quality at the end (${say(o)}, ${o.map(r => r.moves).join(' ')} moves)`); }
    const two = await races((r, t, n) => n < 2 ? [30, 29.5, 29, 28.8, 28.6] : [44, 36, 31, 26, 25.5]);
    ok(two.every(r => r.ms <= two[0].ms * 1.02) && two.slice(2).every(r => r.moves <= 2), `what one lens could not use does not keep two lenses from it (${say(two)})`);
    const bad1 = await races((r, t) => r < 1 ? [55, 44, 36, 34, 34] : [34, 34, 34, 34, 34]);
    ok(bad1[0].at > 1 && bad1.at(-1).at === 0 && bad1.slice(1).every(r => r.moves < 1), `after one bad race a held display gets its picture back, a step a race (${say(bad1)})`);
    ok(slow.at > 1, `a slow machine still gets its steps (${slow.at})`);
    ok([cap, four, slow].every(o => o.post && !o.slow), 'a couch race never costs the finishing pass, podium and all');
    ok(slow.kept, 'and what it can carry is remembered through the lobby and a race alone');
    ok(!errs.length, 'no page errors ' + errs.join(' | ')); await p.close();
  }

  if (want('glass')) {
    // half a phone wide: every item name in full and every mark, for a leader and in the cup too
    for (const [w, h] of [[360, 640], [390, 844]]) {
      const { p, errs, pump, race } = await open('?seed=2', { viewport: { width: w, height: h }, hasTouch: true, isMobile: true });
      await p.evaluate(() => { __tz.input.touch.seen = true; document.body.classList.add('touch'); __plug(0); __plug(1); }); const cut = [];
      for (const n of [2, 3, 4]) {
        await race(['touch', 'pad0', 'pad1', 'kb1'].slice(0, n), 2); await pump(20);
        cut.push(...await p.evaluate(n => { const out = [], C = [...document.querySelectorAll('#cards .card:not(.cpu)')];
          for (const cup of [0, 1]) { if (cup) for (const c of C) c.querySelector('small').innerHTML += ' <span class="cup-score">30 pt</span>';
            for (const k of ['sling', 'plunger', 'balloon', 'paddle', 'squirt', 'mine', 'noodle', 'horn', 'bubble', 'homing']) for (const lead of [0, 1, 2]) {
              for (let i = 0; i < n; i++) __tz.debug.give(i, k); __pump(1); if (lead) for (const c of C) { c.classList.add('lead'); c.querySelector('b').textContent = lead < 2 ? '1st' : '2nd'; if (lead > 1) c.classList.remove('lead'); }
              for (const c of C) { const R = c.getBoundingClientRect(), it = c.querySelector('.it'), am = it.querySelector('.am'); if (!(am?.textContent || am?.children.length) || [it, ...it.children].some(e => e.scrollWidth > e.clientWidth || e.getBoundingClientRect().right > R.right) || R.right > innerWidth) out.push(n + (cup ? ' cup ' : ' ') + it.textContent); }
            } }
          return out; }, n));
      }
      ok(!cut.length && !errs.length, `${w} x ${h}, 2 to 4 players, all ten items: no name and no mark is cut ${[...new Set(cut)].join(', ')}`); await p.close();
    }
    const boxes = p => p.evaluate(() => { const R = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }, on = q => [...document.querySelectorAll(q)].filter(e => e.offsetWidth); return { cards: on('#cards .card').map(R), words: on('#cards .st').map(R), rest: on('.tbtn, .arcade-home').map(R), hud: R(document.getElementById('hud')), w: innerWidth, h: innerHeight }; });
    const hit = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
    const clear = o => { const all = [...o.cards, ...o.words, ...o.rest]; return all.every((a, i) => all.every((b, j) => i >= j || !hit(a, b))) && o.cards.every(c => c[0] >= 0 && c[2] <= o.w); };
    for (const [w, h] of [[844, 390], [390, 844], [1180, 820]]) for (const n of [2, 4]) {
      const { p, errs, pump, race } = await open('?seed=2', { viewport: { width: w, height: h }, hasTouch: true, isMobile: true });
      await p.evaluate(() => { __tz.input.touch.seen = true; document.body.classList.add('touch'); __plug(0); __plug(1); }); await race(['touch', 'pad0', 'pad1', 'kb1'].slice(0, n), 2); await pump(20);
      const hint = await p.evaluate(() => /GRAB/i.test(document.getElementById('it0').textContent));
      await p.evaluate(n => { for (let i = 0; i < n; i++) { __tz.debug.give(i, 'squirt'); __tz.sim.tubers[i].dizzyT = 3; } }, n); await pump(2);
      const o = await boxes(p);
      ok(o.cards.length === n && o.words.length === n && clear(o) && o.cards.every(c => c[3] < h * .4) && !hint && !errs.length, `touch, ${n} players, ${w} x ${h}: cards at the top, nothing on top of anything`); await p.close();
    }
    // small glass: the countdown and the podium keep the middle free, and every card is one line
    for (const [w, h] of [[667, 375], [360, 640]]) for (const n of [3, 4]) {
      const { p, errs, pump, race } = await open('?seed=2', { viewport: { width: w, height: h }, hasTouch: true, isMobile: true }), all = ['touch', 'pad0', 'pad1', 'kb1'].slice(0, n);
      await p.evaluate(() => { __tz.input.touch.seen = true; document.body.classList.add('touch'); __plug(0); __plug(1); });
      const row = o => new Set(o.cards.map(c => Math.round(c[1]))).size === 1 && Math.max(...o.cards.map(c => c[3] - c[1])) < 44, whole = () => p.evaluate(() => [...document.querySelectorAll('#cards .card b')].every(b => { const r = b.getBoundingClientRect(), c = b.closest('.card').getBoundingClientRect(); return r.right <= c.right + 1 && b.scrollWidth <= b.clientWidth + 1; }));
      const big = () => p.evaluate(() => { const e = document.getElementById('big'), r = e.getBoundingClientRect(), air = (r.height - .8 * parseFloat(getComputedStyle(e).fontSize)) / 2; return [r.left, r.top + air, r.right, r.bottom - air]; });      // the figure, not the air in its line
      await p.evaluate(d => __tz.debug.start(d, 2), all); await pump(40); const c = await boxes(p), g = await big();
      ok(c.cards.length === n && row(c) && clear(c) && c.cards.every(x => !hit(x, g)) && await whole(), `touch, ${n} players, ${w} x ${h}: one row over the countdown`);
      await race(all, 2); await pump(20); const r = await boxes(p); ok(clear(r) && await whole() && Math.max(...r.cards.map(x => x[3] - x[1])) < 44, 'nothing wraps in the race');
      await p.evaluate(() => { const s = __tz.sim; s.tubers.forEach((t, i) => { t.finished = true; t.place = i + 1; t.finishT = 60 + i; }); s.phase = 'done'; }); await pump(5);
      const o = await boxes(p), free = await p.evaluate(() => { const v = __tz.view; v.camera.updateMatrixWorld(); return __tz.sim.standings().slice(0, 3).map(t => { const q = v.riders[t.id].g.position.clone().project(v.camera); return (1 - q.y) / 2 * innerHeight; }); });
      ok(row(o) && clear(o) && await whole() && o.cards.every(x => x[1] > Math.max(...free) + 10 && x[3] <= h) && await p.evaluate(() => ['tuse', 'thop', 'tgrab'].every(i => !document.getElementById(i).offsetWidth)) && !errs.length, 'and one row under the podium, where nothing is left to press'); await p.close();
    }
    for (const [w, h] of [[1180, 820], [1366, 768], [820, 1180]]) {
      const { p, pump, race } = await open('?seed=2&post=1&couch=split', { viewport: { width: w, height: h }, hasTouch: true });
      await p.evaluate(() => { __tz.input.touch.seen = true; document.body.classList.add('touch'); __plug(0); __plug(1); }); await race(['touch', 'pad0', 'pad1'], 2); await pump(20);
      const o = await p.evaluate(() => { const R = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }; return { split: document.body.classList.contains('quarters'), strip: ['time', 'course'].map(i => document.getElementById(i)).filter(Boolean).map(R), hud: R(document.getElementById('hud')), hands: ['tuse', 'thop'].map(i => R(document.getElementById(i))) }; });
      ok(o.split && o.hands.every(b => !hit(b, o.hud)) && o.hud[1] > h / 2 - 2 && o.hud[3] < h * .75, `three on split glass, ${w} x ${h}: the clock is at the top of the empty corner, clear of the thumb`); await p.close();
    }
    const { p, errs, pump, race } = await open('?seed=2&post=1', { viewport: { width: 1280, height: 720 } });
    await p.evaluate(() => __tz.debug.start(['kb1', 'kb2', 'pad0'], 3)); await pump(20); const low = o => o.cards.slice(0, 3).every(c => c[1] > o.h * .85);
    ok(low(await boxes(p)), 'three players: the cards wait along the bottom through the countdown');
    await race(['kb1', 'kb2', 'pad0'], 3); await pump(30); ok(!low(await boxes(p)), 'go to their corners for the race');
    await p.evaluate(() => { const s = __tz.sim; s.tubers.forEach((t, i) => { t.finished = true; t.place = i + 1; t.finishT = 60 + i; }); s.phase = 'done'; }); await pump(5); ok(low(await boxes(p)), 'and are back there for the podium');
    await race(['kb1', 'kb2', 'pad0'], 3); await pump(30);
    await p.evaluate(() => document.querySelector('[data-act=compatible]').click()); await pump(5);
    ok(await p.evaluate(() => __tz.view.compatible && !/couch|quarters/.test(document.body.className) && !document.querySelector('#couch').children.length && [...document.querySelectorAll('.card')].every(c => !c.style.left && !c.style.bottom) && !document.querySelector('#hud').style.left), 'and when the picture is lost, nothing of the split is left over the plain one');
    ok(!errs.length, 'no page errors ' + errs.join(' | ')); await p.close();
  }

  if (want('finish')) {
    // the moment you cross the line belongs to you, wherever you came
    const { p, errs, pump, race } = await open('?seed=3');
    const home = () => p.evaluate(() => { const v = __tz.view, c = v.camera.position, q = __tz.sim.tubers[0].rider.translation(), d = v.camera.getWorldDirection(c.clone()), l = Math.hypot(q.x - c.x, q.y - c.y, q.z - c.z);
      return { d: l, aimed: ((q.x - c.x) * d.x + (q.y + .4 - c.y) * d.y + (q.z - c.z) * d.z) / l, front: (q.z - c.z) / l, mood: v.riders[0].face.on, home: !!v.home, phase: __tz.sim.phase, place: __tz.sim.tubers[0].place, seated: __tz.sim.tubers[0].seated, over: v.camera.position.y - __tz.sim.water.height(c.x, c.z) }; });
    // everybody but `ahead` CPUs is held back; swim: they come in without a tube
    const cross = (ahead, swim) => p.evaluate(([ahead, swim]) => { const s = __tz.sim, L = __tz.R.LENGTH, at = (t, m) => s.teleport(t, __tz.R.cx(m), -m, { x: 0, y: 0, z: -6 });
      __pump(3); while (s.phase === 'count') __tz.debug.advance(6);
      for (let i = 1; i <= ahead; i++) { at(s.tubers[i], L + 4 + i * 5); __tz.debug.advance(2); } for (let i = ahead + 1; i < s.tubers.length; i++) at(s.tubers[i], L - 45 - i);
      at(s.tubers[0], L - (swim ? 2.5 : 9)); __tz.view.setSim(s); if (swim) s._unseat(s.tubers[0], { x: 0, y: 1, z: -4 }, null, 'test');
      let k = 0; while (!s.tubers[0].finished && k++ < 240) __pump(1); }, [ahead, swim]);
    for (const [ahead, swim, what] of [[0, false, 'first'], [2, true, 'third, swimming'], [5, false, 'last']]) {
      await race(['kb1'], 5); await cross(ahead, swim);
      const at0 = await home(); await pump(3); const soon = await home(); await pump(ahead ? 66 : 90); const later = await home();
      ok(at0.place === ahead + 1 && at0.seated === !swim, `${what}: over the line in place ${at0.place}${at0.seated ? '' : ', with no tube'}`);
      ok(soon.home && soon.d < 9 && later.home && later.d < 6 && soon.aimed > .8 && later.aimed > .97, `the lens stays with them (${soon.d.toFixed(1)} m, then ${later.d.toFixed(1)} m)`);
      ok(later.front > .6 && later.over > .4, `from the front, above the water (${later.front.toFixed(2)})`);
      ok(ahead < 3 ? later.mood === 'relief' : later.mood === 'drip', 'with a big face on: ' + later.mood);
      await pump(45); ok(!(await home()).home, 'and then it goes to see the others');
    }
    await race(['kb1', 'kb2'], 3); await cross(0, false); await pump(3); ok(!(await home()).home, 'two on the couch keep the couch camera');
    ok(!errs.length, 'no page errors ' + errs.join(' | ')); await p.close();
  }

  if (want('solo')) {
    const { p, errs, pump, race } = await open('?seed=3');
    const state = () => p.evaluate(() => { const v = __tz.view, c = v.camera.position, q = __tz.sim.tubers[0].rider.translation(); return { chase: !!v.chasing, yaw: v.yaw, solo: document.body.classList.contains('solo'), d: Math.hypot(c.x - q.x, c.y - q.y, c.z - q.z), id: __tz.R.id }; });
    await race(['kb1'], 5); await pump(45);
    const one = await state();
    ok(one.id === 'canyon' && one.chase && one.solo && one.d < 8, `one player: the chase camera, ${one.d.toFixed(1)} m off, and the solo HUD`);
    ok(await look(p) > 12, 'and it draws a scene');
    // the camera turns with the river, so "up" on the stick has to turn with it
    const turned = await p.evaluate(() => {
      const v = __tz.view, s = __tz.sim, t = s.tubers[0]; let best = 0;
      for (let k = 0; k < 40; k++) { const at = 60 + k * 10; s.teleport(t, __tz.R.cx(at), -at, { x: 0, y: 0, z: -6 }); for (let i = 0; i < 10; i++) { v._chase(t, .1, 0); } if (Math.abs(v.yaw) > Math.abs(best)) best = v.yaw; }
      return best;
    });
    ok(Math.abs(turned) > .15, `which turns with the river (${turned.toFixed(2)} rad)`);
    await couch(p, race, pump);

    // faces and voices, in the race the player is actually in
    await race(['kb1'], 5);
    const felt = await p.evaluate(async () => {
      const { audio, voices, sim, fear } = __tz, A = audio; A.wake(); if (A.ctx.state !== 'running') await A.ctx.resume();
      const moods = new Set(), from = voices.nth;
      sim.tubers[0].bot = { cool: 1, hold: 0, lane: 0, laneT: 1, ax: 0, az: -1 };
      for (let k = 0; k < 420; k++) { __tz.debug.advance(4); __pump(1); fear.riders.forEach(r => moods.add(r.mood)); }
      return { on: A.ctx.state, riders: fear.riders.length, moods: [...moods], said: voices.nth - from };
    });
    ok(felt.riders === 6 && felt.moods.length >= 4, 'everybody has feelings about it: ' + felt.moods.join(' '));
    ok(felt.on === 'running' && felt.said > 3, `and says so out loud (${felt.said} noises)`);
    ok(!errs.length, 'no page errors ' + errs.join(' | ')); await p.close();
  }

  if (want('pad')) {
    const { p, errs, pump, race, press } = await open('?graphics=compatible&seed=3');
    const mode = () => p.evaluate(() => __tz.mode), clock = () => p.evaluate(() => __tz.sim.clock);
    await p.evaluate(() => { __plug(0); __plug(1); }); await pump(3);
    await race(['pad0', 'kb1'], 2); await pump(5);
    ok(await mode() === 'play', 'a race with a pad and a keyboard');
    await p.evaluate(() => { __pads[1] = null; }); await pump(3);
    ok(await mode() === 'play', 'somebody else\'s pad going to sleep is nothing to do with it');
    await p.evaluate(() => { __pads[0].connected = false; }); await pump(3);
    const at = await clock(); await pump(10);
    ok(await mode() === 'pause' && await clock() === at, 'yours dropping out stops the river');
    await p.keyboard.down('Escape'); await pump(2); await p.keyboard.up('Escape'); await pump(80);
    ok(await mode() === 'play' && await clock() > at, 'you can go on without it, and it does not stop you again');
    await p.evaluate(() => __plug(0)); await pump(10);
    ok(await mode() === 'play', 'coming back does not stop it either');
    await p.evaluate(() => { __pads[0].axes[0] = 1; }); await pump(2);
    ok(await p.evaluate(() => __tz.input.read('pad0', {}, false).mx) > .9, 'and it steers again');
    await p.evaluate(() => { __pads[0].axes[0] = 0; __pads[0] = null; }); await pump(3);
    ok(await mode() === 'pause', 'dropping out a second time is a second pause');
    ok(!errs.length, 'no page errors ' + errs.join(' | ')); await p.close();
  }

  const phone = { viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true };
  if (want('phone')) {
    const { p, errs, pump, race } = await open('?seed=3', phone);
    await race(['touch'], 5); await pump(20);
    ok(await p.evaluate(() => __tz.view.phone && __tz.view.chasing && !__tz.view.renderer.shadowMap.enabled && !(__tz.view.post && __tz.view.post.on)), 'a phone gets the chase camera, without shadows or post');
    // drive the whole river with somebody at the wheel, drawing as it goes
    const end = await p.evaluate(() => {
      const s = __tz.sim, t = s.tubers[0]; t.bot = { cool: 1, hold: 0, lane: 0, laneT: 1, ax: 0, az: -1 };
      let k = 0; while (s.phase !== 'done' && k < 60 * 150) { __tz.debug.advance(28); __pump(1); k += 28; }
      return { phase: s.phase, s: t.s, finite: Number.isFinite(__tz.view.camera.position.x + __tz.view.camera.position.y) };
    });
    ok(end.phase === 'done' && end.finite, `and gets all the way down (${end.s.toFixed(0)} m)`);
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'nothing overflows');
    ok(!errs.length, 'no page errors on the phone ' + errs.slice(0, 3).join(' | ')); await p.close();
  }

  if (want('classic')) {
    const { p, errs, pump, race } = await open('?seed=3&couch=classic');
    await race(['kb1', 'kb2'], 3); await pump(45);
    const two = await p.evaluate(() => { const v = __tz.view, c = v.camera.position, q = __tz.sim.tubers[0].rider.translation(); return { chase: !!v.chasing, yaw: v.yaw, on: v.panes.on, solo: document.body.classList.contains('solo'), d: Math.hypot(c.x - q.x, c.y - q.y, c.z - q.z) }; });
    ok(!two.chase && !two.on && two.yaw === 0 && !two.solo && two.d > 8, `?couch=classic: the old couch view, ${two.d.toFixed(1)} m off, and the couch HUD`);
    ok(!errs.length, 'no page errors ' + errs.join(' | ')); await p.close();
  }

  if (want('lite')) {
    const { p, errs, pump, race } = await open('?graphics=compatible&seed=3', phone);
    await race(['touch'], 5); await pump(30);
    const near = await p.evaluate(() => { const v = __tz.view, q = __tz.sim.tubers[0].rider.translation(); return { solo: v.camera.z - q.z, chase: !!v.chasing, o: v.toScreen(q.x, q.y, q.z, {}), w: v.w, h: v.h }; });
    ok(near.chase && near.solo < 8 && near.o.x > 0 && near.o.x < near.w && near.o.y > 0 && near.o.y < near.h, `Compatible 3D: one player is close up too (${near.solo.toFixed(1)} m)`);
    const hours = await p.evaluate(() => [60, 240, 500].map(at => {
      const v = __tz.view, s = __tz.sim; s.tubers.forEach((t, i) => s.teleport(t, __tz.R.cx(at + i * 2), -at - i * 2)); __pump(12);
      v.landscape();                                   // the sky and the river, before the rock goes in front
      const d = v.ctx.getImageData(0, 0, v.canvas.width, Math.max(1, v.canvas.height * .06 | 0)).data; let r = 0, b = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; b += d[i + 2]; }
      return { r: r / d.length * 4, b: b / d.length * 4 };
    }));
    ok(hours[0].b > hours[0].r * 1.2 && hours[1].r > hours[1].b * 1.2 && hours[2].r + hours[2].b < (hours[0].r + hours[0].b) * .85, 'and its sky goes from blue to gold to a dark storm ' + hours.map(h => `${h.r.toFixed(0)}/${h.b.toFixed(0)}`).join(' '));
    ok(await look(p) > 12, 'and it draws a scene');
    await race(['kb1', 'touch'], 4); await pump(30);
    ok(await p.evaluate(() => !__tz.view.chasing && __tz.view.camera.z - __tz.sim.tubers[0].rider.translation().z > 8), 'two players share the couch view');
    ok(!errs.length, 'no page errors ' + errs.join(' | ')); await p.close();
  }
  await b.close(); server.close();
  console.log(bad ? `\n${bad} of ${n} FAILED` : `\nall ${n} canyon browser checks passed`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
