// What v19 changed for the player, in a browser: the canyon is the river you get, one player has
// their own camera, everybody has a face and a voice, and a pad that drops out stops the race once.
//   NODE_PATH=$(npm root -g) node test/canyon.cjs [picker crew solo finish pad phone lite]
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
    await p.goto(base + url);
    await p.waitForFunction(() => window.__tz?.mode === 'lobby', null, { timeout: 60000, polling: 100 });
    // draw one frame in ten; the canvas is only looked at where a check says so
    await p.evaluate(() => { const v = __tz.view; if (!v.renderer) return; const r = v.renderer.render.bind(v.renderer); let k = 0; v.renderer.render = (a, c) => { if (window.__draw || ++k % 10 === 0) r(a, c); }; });
    const pump = (k = 1) => p.evaluate(k => __pump(k), k);
    return { p, errs, pump,
      key: async k => { await p.keyboard.down(k); await pump(2); await p.keyboard.up(k); await pump(2); },
      press: async (i, btn) => { await p.evaluate(([i, x]) => { __pads[i].buttons[x].pressed = true; }, [i, btn]); await pump(2); await p.evaluate(([i, x]) => { __pads[i].buttons[x].pressed = false; }, [i, btn]); await pump(2); },
      river: () => p.evaluate(() => [__tz.R.id, ...document.querySelectorAll('[data-act=canyon],[data-act=river],[data-act=dam]')].map(e => e.dataset ? e.dataset.act + ':' + e.getAttribute('aria-pressed') : e).join(' ')),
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
    const { p, errs, key, press, pump, river } = await open('?graphics=compatible');
    ok(await river() === 'canyon canyon:true river:false dam:false', 'you get the canyon without asking: ' + await river());
    const seen = [];
    for (let i = 0; i < 3; i++) { await key('KeyC'); seen.push(await river()); }
    ok(seen.join('|') === 'classic canyon:false river:true dam:false|dam-break canyon:false river:false dam:true|canyon canyon:true river:false dam:false', 'C goes canyon, original, dam and round again');
    await p.evaluate(() => __plug(0)); await pump(2); await press(0, 4);
    ok((await river()).startsWith('classic'), 'LB does the same from a pad');
    await p.locator('[data-act=dam]').click(); await pump(2); ok((await river()).startsWith('dam-break'), 'and so does pressing one');
    await p.locator('[data-act=canyon]').click(); await pump(2); ok((await river()).startsWith('canyon'), 'either way');
    ok(await p.evaluate(() => __tz.sim.river === __tz.R && __tz.view.sim === __tz.sim), 'the river behind the lobby is the one you picked');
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
    const { p, errs, key, press, pump } = await open('?graphics=compatible');
    const crew = () => p.evaluate(() => __tz.crew.join(' ')), names = () => p.evaluate(() => [...document.querySelectorAll('.seat.in .who')].map(e => e.textContent.replace(/[‹›]/g, '')).join(', '));
    await key('Space'); ok(await crew() === '0' && await names() === 'Deckhand', 'P1 sits down as the Deckhand');
    await key('KeyD'); ok(await crew() === '1' && await names() === 'Mustache', 'D makes them the next one, and does not change the race');
    ok(await p.evaluate(() => document.querySelector('[data-act=classic]').getAttribute('aria-pressed') === 'true'), 'still a quick race');
    await key('ArrowLeft'); await key('ArrowLeft'); ok(await crew() === '5', 'alone, the arrows do it too, and it goes round the end: ' + await names());
    await key('ArrowRight'); await key('ArrowRight'); await key('Enter');
    ok(await crew() === '1 0', 'P2 gets somebody else: ' + await names());
    await key('ArrowRight'); ok(await crew() === '1 2', 'and steps over the one that is taken');
    await p.evaluate(() => __plug(0)); await pump(2); await press(0, 0); ok(await crew() === '1 2 0', 'a pad sits down as the first one free');
    await press(0, 15); ok(await crew() === '1 2 3', 'its d-pad steps over two');
    await p.evaluate(() => { __pads[0].axes[0] = -1; }); await pump(6); await p.evaluate(() => { __pads[0].axes[0] = 0; }); await pump(2);
    ok(await crew() === '1 2 0', 'one push of the stick is one step');
    await p.locator('.seat.in').nth(1).click(); await pump(2); ok(await crew() === '1 3 0', 'pressing a card changes that seat');
    for (let i = 0; i < 9; i++) { await key('KeyD'); await key('ArrowRight'); }
    ok(await p.evaluate(() => new Set(__tz.crew).size === 3), 'however long you press, never the same one twice');
    await p.locator('#count').click(); await pump(3);
    ok(await p.evaluate(() => { const c = __tz.sim.tubers.map(t => t.color); return new Set(c).size === c.length && __tz.crew.every((k, i) => c[i] === k); }), 'the race has those people in it, and the CPUs are the others');
    const was = (await crew()).split(' ');
    await p.reload(); await p.waitForFunction(() => window.__tz?.mode === 'lobby', null, { timeout: 60000, polling: 100 });
    await key('Space'); ok(await crew() === was[0], 'and it is remembered next time');
    await key('Backspace'); await p.evaluate(() => { localStorage.setItem('tooberz:who', '{"kb1":99,"last":"x"}'); }); await p.reload(); await p.waitForFunction(() => window.__tz?.mode === 'lobby', null, { timeout: 60000, polling: 100 });
    await key('Space'); ok(await crew() === '0', 'nonsense in storage is the Deckhand');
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
    await p.keyboard.down('Escape'); await pump(2); await p.keyboard.up('Escape'); await pump(30);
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
