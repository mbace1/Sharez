// LAST ONE AFLOAT and THREE SPEEDS in a browser: the lobby, and being out, by keyboard, pad and thumb.
//   NODE_PATH=$(npm root -g) node test/last.cjs [lobby first bank couch speeds]
const { chromium } = require('playwright'), path = require('path');
const ROOT = path.resolve(__dirname, '../..'), only = process.argv.slice(2), want = k => !only.length || only.includes(k);
let n = 0, bad = 0;
const ok = (c, m) => { n++; if (!c) bad++; console.log((c ? '  ok   ' : '  FAIL ') + m); };

(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const open = async (q, o) => {
    const p = await b.newPage(o), errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.route('**/*', r => { const u = new URL(r.request().url()), f = path.resolve(ROOT, '.' + u.pathname.slice('/Sharez'.length)); return u.pathname.startsWith('/Sharez/') && f.startsWith(ROOT + path.sep) ? r.fulfill({ path: f }) : r.abort(); });
    await p.addInitScript(() => {
      let cbs = [], now = 0; window.requestAnimationFrame = f => cbs.push(f); window.__pump = k => { while (k--) { now += 1000 / 60; const c = cbs; cbs = []; for (const f of c) f(now); } };
      window.__pads = [null, null, null, null]; navigator.getGamepads = () => __pads; window.__plug = i => { __pads[i] = { connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }; };
    });
    await p.goto('http://localhost/Sharez/tooberz/index.html' + q + (/course=/.test(q) ? '' : (q ? '&' : '?') + 'course=canyon')); await p.waitForFunction(() => window.__tz?.mode === 'lobby', null, { polling: 100, timeout: 60000 });
    const pump = k => p.evaluate(k => __pump(k), k), cdp = await p.context().newCDPSession(p);
    const btn = (i, d) => p.evaluate(([i, d]) => { __pads[0].buttons[i] = { pressed: d, value: +d }; }, [i, d]);
    const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
    const mid = async id => { const q = await p.locator(id).boundingBox(); return { x: q.x + q.width / 2, y: q.y + q.height / 2, id: 3 }; };
    return { p, errs, pump, key: async k => { await p.keyboard.press(k); await pump(2); }, pad: async i => { await btn(i, true); await pump(2); await btn(i, false); await pump(2); }, tap: async id => { await touch('touchStart', [await mid(id)]); await pump(2); await touch('touchEnd', []); await pump(3); }, btn, touch, mid };
  };
  const water = p => p.evaluate(() => { const e = document.querySelector('#f-water [aria-pressed=true]'); return e?.checkVisibility() ? e.textContent.trim() : ''; });
  // asleep until they are out: whoever does not paddle is last at the first arch
  const out = (p, seats, bots, type = 'last') => p.evaluate(([seats, bots, type]) => {
    __tz.debug.start(seats, bots, type); __pump(2); const s = __tz.sim, me = s.tubers.filter(t => !t.bot); let k = 0; while (!me[0].out && k++ < 9000) { __tz.debug.advance(1); if (k % 60 === 0) __pump(1); }
    for (let i = 0; i < 40; i++) { __tz.debug.advance(6); __pump(1); } return { out: me[0].out, at: s.time, left: s.last.afloat().length };
  }, [seats, bots, type]);
  const ready = p => p.evaluate(() => { const b = __tz.sim.tubers[0].bank; let k = 0; while (!(b.at.ok && b.cool <= 0 && !b.held && __tz.sim.tubers[0].item) && k++ < 900 && __tz.sim.phase === 'run') __tz.debug.advance(1); __pump(1); return b.at.ok; });
  const lobs = p => p.evaluate(() => __tz.sim.tubers[0].stats.lobs || 0);

  if (want('lobby')) {
    const { p, errs, key, pad, pump } = await open('?graphics=compatible', { viewport: { width: 1100, height: 700 } }), menu = require('./_menu.cjs')(p, { pump }), at = () => p.evaluate(() => __tz.R.id + ':' + __tz.R.pace);
    await key('Space'); await menu.at('game'); const seen = [], sel = () => p.evaluate(() => document.querySelector('#f-games .sel').dataset.act.slice(4)); for (let i = 0; i < 6; i++) { seen.push(await sel()); await key('ArrowDown'); } ok(seen.join(' ') === 'classic tour last daily options classic', 'down: ' + seen.join(' '));
    await key('ArrowDown'); await key('ArrowDown'); await key('ArrowRight'); ok(await sel() === 'cup', 'and to the side: ' + await sel()); await key('ArrowUp'); await key('Space'); await menu.at('who'); await menu.ready();
    const w = [await water(p)]; for (let i = 0; i < 3; i++) { await key('KeyV'); w.push(await water(p)); } ok(/Whitewater/.test(w[0]) && /Flash Flood/.test(w[1]) && /Lazy River/.test(w[2]) && w[3] === w[0], 'V: ' + w.join(', '));
    await key('ArrowUp'); await key('ArrowUp'); ok(/Lazy River/.test(await water(p)), 'up is calmer, and stops at the top'); await key('ArrowDown'); await p.evaluate(() => __plug(0)); await pump(2); await pad(5); ok(/Flash Flood/.test(await water(p)), 'RB on a pad too');
    ok(await p.evaluate(() => __tz.front.host.type) === 'last' && await at() === 'canyon:flood', 'Last one afloat, and it is that water you will race on');
    await key('ArrowRight'); const other = await at(); ok(/:flood$/.test(other) && !/^canyon/.test(other), `on any of the rivers (${other})`);
    for (const [id, name] of [['daily', 'Daily Rush'], ['cup', 'the Float Night']]) { await menu.game(id); await menu.ready(); await key('KeyV'); ok(await water(p) === '' && /:white$/.test(await at()), `${name} has one speed, and it is Whitewater`); }
    await menu.game('last'); await menu.ready(); ok(/:flood$/.test(await at()), 'yours is still there afterwards');
    const two = []; for (const id of ['classic', 'tour', 'last', 'cup']) { await menu.game(id); await menu.ready(['Enter']); two.push(await p.evaluate(() => __tz.front.host.type + __tz.seats.length)); await menu.hit('f:back'); await menu.at('who'); } ok(two.join() === 'classic2,tour2,last2,cup2', 'two on the couch can play ' + two);
    await menu.game('daily'); await key('Enter'); ok(await p.evaluate(() => __tz.seats.join()) === 'kb1' && !await p.locator('#f-cpu').isVisible(), 'the Daily Rush is for one'); await menu.game('last'); ok(await p.evaluate(() => __tz.seats.join()) === 'kb1,kb2', 'and the other one is back afterwards');
    const few = []; for (let i = 0; i < 7; i++) { await key('KeyB'); few.push(+await p.locator('#f-cpu b').textContent()); } for (const [act, by] of [['f:less', -1], ['f:more', 1]]) { for (let i = 0; i < 6; i++) await menu.hit(act); const n = +await p.locator('#f-cpu b').textContent(); few.push(n); ok(n === (by < 0 ? 1 : 4), `${act.slice(2)}: it stops at ${n}`); }
    ok(Math.min(...few) >= 1 && Math.max(...few) === 4, `never fewer than three riders, never more than six (${[...new Set(few)]} CPUs with two people)`);
    ok(!errs.length, 'no page errors ' + errs.join(' | ')); await p.close();
  }

  // a phone nobody has touched yet: the first finger lands on what it was put on, and nothing moves away from under the next
  if (want('first')) for (const [w, h] of [[360, 640], [412, 915], [667, 375]]) {
    const { p, errs, tap, pump } = await open('?graphics=compatible', { viewport: { width: w, height: h }, hasTouch: true, isMobile: true }), menu = require('./_menu.cjs')(p, { pump, tap: true });
    const look = () => p.evaluate(() => { const R = e => e.getBoundingClientRect(), B = [...document.querySelectorAll('#front button')].filter(e => e.checkVisibility()); return { small: B.filter(e => e.offsetHeight < 44 || e.offsetWidth < 44 || e.scrollWidth > e.clientWidth + 1).map(e => e.dataset.act), off: B.filter(e => R(e).left < -1 || R(e).top < 0 || R(e).right > innerWidth + 1 || R(e).bottom > innerHeight + 1).map(e => e.dataset.act), wide: document.documentElement.scrollWidth <= innerWidth, tops: Object.fromEntries(B.map(e => [e.dataset.act, R(e).top])) }; });
    const fine = async what => { const o = await look(); ok(!o.small.length && !o.off.length && o.wide, `  ${what}: all of it on the glass, nothing under 44 px, nothing cut off, no sideways scroll ${o.small} ${o.off}`); return o.tops; };
    await tap('#f-any'); await menu.at('game'); ok(true, `${w} x ${h}: the first touch there has ever been starts it`); const a = await fine('the games'); await tap('[data-act="f:g-last"]'); await menu.at('who');
    ok(await p.evaluate(() => __tz.front.host.type + __tz.seats.join()) === 'lasttouch', '  one tap is Last one afloat, and a seat'); await p.waitForTimeout(500); await pump(3); const c = await fine('who'); await tap('[data-act="f:c-5"]'); const d = await fine('who, changed'); ok(await p.evaluate(() => __tz.crew.join()) === '5' && Math.abs(c['f:go'] - d['f:go']) < 2, '  a tap on somebody makes you them, and Ready stays where it was');
    await tap('#f-go'); await menu.at('where'); await fine('where'); await tap('[data-act="f:w-flood"]'); ok(/Flash Flood/.test(await water(p)), '  the water by thumb'); const z = await fine('where, changed'); ok(Math.abs(z['f:go'] - d['f:go']) < 24, `  and GO is where Ready was (${(z['f:go'] - d['f:go']).toFixed(0)} px)`);
    await tap('#f-go'); let shut = 3; while (shut < 600 && await p.evaluate(() => __tz.busy || __tz.mode !== 'play')) { await pump(3); shut += 3; } ok(shut > 90 && shut < 200, `  the ring closes, says where, and opens again in ${(shut / 60).toFixed(1)} s`); ok(await p.evaluate(() => __tz.sim.last && __tz.R.pace) === 'flood', '  off you go');
    ok(!errs.length, '  no page errors ' + errs.join(' | ')); await p.close();
  }

  if (want('bank')) {
    for (const dev of ['touch', 'kb1', 'pad0']) {
      const { p, errs, pump, btn, touch, mid, tap } = await open('?graphics=compatible&seed=5', dev === 'touch' ? { viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true } : { viewport: { width: 900, height: 600 } });
      await p.evaluate(dev => { if (dev === 'pad0') __plug(0); if (dev === 'touch') __tz.input.onTouch(__tz.input.touch.seen = true); }, dev);
      const o = await out(p, [dev], 5), T = await p.evaluate(() => ({ route: document.getElementById('route').textContent, card: document.querySelector('#cards .card:not(.cpu)').textContent, use: document.getElementById('tuse').textContent, hop: document.getElementById('thop').textContent, grab: document.getElementById('tgrab').offsetParent !== null }));
      ok(o.out && o.left === 5 && T.route === 'ON THE BANK', `${dev}: asleep, out at the first arch after ${o.at.toFixed(0)} s, and on the bank`);
      if (dev === 'touch') ok(T.use === 'THROW' && T.hop === 'NEXT' && !T.grab, 'the thumbs say THROW and NEXT'); else ok(/THROW|RELOADING|TOO FAR/.test(T.card), 'the card says what a hand can do now');
      const hit = { touch: async (id, on) => on ? touch('touchStart', [await mid(id === 'fire' ? '#tuse' : '#thop')]) : touch('touchEnd', []), kb1: async (id, on) => p.keyboard[on ? 'down' : 'up'](id === 'fire' ? 'Space' : 'KeyQ'), pad0: async (id, on) => btn(id === 'fire' ? 7 : 0, on) }[dev];
      const was = await p.evaluate(() => __tz.sim.tubers[0].bank.target); await hit('hop', true); await pump(2); await hit('hop', false); await pump(2); const now = await p.evaluate(() => __tz.sim.tubers[0].bank.target); ok(was !== now && now >= 0, `${dev}: the hop button is the next one along`);
      const c0 = await lobs(p); await ready(p); await hit('fire', true); await pump(3); await hit('fire', false); await pump(3); const c1 = await lobs(p); await hit('fire', true); await pump(3); await hit('fire', false); await pump(3); const c2 = await lobs(p);
      ok(c1 === c0 + 1 && c2 === c1, `${dev}: one press is one throw, and a second press at once is none (${c0} ${c1} ${c2})`);
      if (dev === 'touch') { const small = await p.evaluate(() => ['tuse', 'thop'].map(i => document.getElementById(i)).filter(e => e.scrollWidth > e.clientWidth || e.offsetHeight < 44).map(e => [e.id, e.textContent, e.scrollWidth, e.clientWidth, e.offsetHeight].join(' '))); ok(!small.length, 'and the words fit their buttons ' + small); }
      // to the end, and what it says there
      const e = await p.evaluate(() => { const s = __tz.sim; let k = 0; while (s.phase !== 'done' && k++ < 12000) { __tz.debug.advance(1); if (k % 60 === 0) __pump(1); } __tz.debug.results(); __pump(2); return { mode: __tz.mode, title: document.getElementById('res-title').textContent, team: document.getElementById('res-team').textContent, head: document.getElementById('res-table').textContent, rows: document.querySelectorAll('#res-table tr').length, last: [...document.querySelectorAll('#res-table tr')].at(-1).textContent, keys: Object.keys(localStorage).filter(k => /BestTime/.test(k)).join(), wide: document.getElementById('results').scrollWidth <= document.getElementById('results').clientWidth + 1 }; });
      ok(e.mode === 'results' && /^YOU CAME 6TH$/.test(e.title) && /Last one afloat of 6/.test(e.team) && /bank hit/.test(e.head) && /last afloat/.test(e.head) && e.rows === 6 && /^6th/.test(e.last) && /You/.test(e.last), `${dev}: the results have everybody in the order they lasted (${e.title} ${e.last})`); ok(e.keys === '' && e.wide, 'no record comes of it, and the table fits');
      if (dev === 'touch') { await tap('#rematch'); await require('./_menu.cjs')(p, { pump, tap: true }).mode('play'); await pump(2); ok(await p.evaluate(() => __tz.mode === 'play' && !!__tz.sim.last && document.getElementById('tuse').textContent === 'HANDS' && !document.body.classList.contains('ashore')), 'Rematch: the same again, with the ordinary buttons back'); }
      ok(!errs.length, 'no page errors ' + errs.join(' | ')); await p.close();
    }
  }

  // split screen, with one of them out and then both
  if (want('couch')) {
    const { p, errs } = await open('?seed=4&couch=split', { viewport: { width: 640, height: 360 } });
    const o = await out(p, ['kb1', 'kb2'], 4), look = () => p.evaluate(() => { __pump(3); const v = __tz.view, P = v.panes, T = __tz.sim.tubers; return { panes: P.shown.length, banks: P.shown.map(s => s.e.bank), out: T.map(t => t.out), words: [...document.querySelectorAll('#cards .card:not(.cpu)')].map(e => e.textContent.replace(/\s+/g, ' ')), sane: P.shown.every(s => { const q = (s.e.cam || s.e.camera || v.camera).position; return Number.isFinite(q.x + q.y + q.z); }) }; });
    const a = await look(); ok(o.out && a.panes === 2 && a.sane, 'one of two is out: still a picture each');
    const both = await p.evaluate(() => { const s = __tz.sim, me = s.tubers.slice(0, 2); let k = 0; while (!me.every(t => t.out) && s.phase === 'run' && k++ < 9000) { __tz.debug.advance(1); if (k % 60 === 0) __pump(1); } for (let i = 0; i < 30; i++) { __tz.debug.advance(6); __pump(1); } return me.every(t => t.out) && s.phase; });
    const z = await look(); ok(both === 'run' && z.panes === 2 && z.sane && z.banks.filter(i => i >= 0).length >= 1, `both out and the race goes on: two pictures from the bank (${z.banks})`);
    const e = await p.evaluate(() => { const s = __tz.sim; let k = 0; while (s.phase !== 'done' && k++ < 9000) { __tz.debug.advance(1); if (k % 60 === 0) __pump(1); } __pump(200); return { phase: s.phase, one: s.tubers.filter(t => t.place === 1).length }; });
    ok(e.phase === 'done' && e.one === 1, 'and on to a winner, and the raft'); ok(!errs.length, 'no page errors ' + errs.join(' | ')); await p.close();
  }

  // a record for each speed, and the old ones where they were
  if (want('speeds')) {
    const { p, errs } = await open('?graphics=compatible&seed=3', { viewport: { width: 900, height: 600 } });
    await p.evaluate(() => { localStorage.setItem('tooberzBestTime:canyon', '40'); localStorage.setItem('tooberzBestTime', '41'); });
    const race = (type, water) => p.evaluate(([type, water]) => { __tz.debug.start(['kb1'], 3, type, water); __pump(2); const s = __tz.sim; let k = 0; while (s.phase !== 'done' && k++ < 14000) { __tz.debug.advance(2); if (k % 60 === 0) __pump(1); } __tz.debug.results(); __pump(2); return { pace: __tz.R.pace, team: document.getElementById('res-team').textContent, keys: Object.fromEntries(Object.entries(localStorage).filter(([k]) => /BestTime/.test(k))) }; }, [type, water]);
    const f = await race('classic', 'flood'), w = await race('classic', 'white');
    ok(f.pace === 'flood' && +f.keys['tooberzBestTime:canyon:flood'] > 30 && /Flash Flood/.test(f.team), `Flash Flood keeps its own record (${f.team})`);
    ok(w.pace === 'white' && w.keys['tooberzBestTime:canyon'] === '40' && w.keys.tooberzBestTime === '41' && Object.keys(w.keys).length === 3, 'and the records from before are Whitewater\'s, untouched');
    ok(!errs.length, 'no page errors ' + errs.join(' | ')); await p.close();
  }
  await b.close(); console.log(bad ? `\n${bad} of ${n} FAILED` : `\nall ${n} checks passed`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
