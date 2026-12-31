// node sange/test/phone.cjs — the fight, by two real thumbs, on an upright phone. And the place between two nights: a sword, a stone, the rope of lanterns, and out by the gate.
const assert = require('node:assert/strict');
const { launch, open } = require('./kit.cjs');
const SEAM = `window.did = []; { const real = Fighter.prototype.attack; Fighter.prototype.attack = function (t) { const r = real.call(this, t); if (r && this.isPlayer) did.push(t); return r; }; }
window.field = () => { for (const e of enemies) e.remove(); enemies.length = 0; run.queue.length = 0; run.queue.push('zombie'); run.pulse = 1e9; run.t = 0; const p = players[0]; p.mercy = 1e9; p.pos.set(0, 0, 0); return p; };
window.eye = (x, y, z) => { cam.updateMatrixWorld(); const v = new V3(x, y, z).project(cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; };
window.want = () => ({ tx: inp.tx, tz: inp.tz, guard: inp.guard });`;
(async () => {
  const b = await launch();
  try {
    const run = async ([w, h, dpr]) => {
      const p = await open(b, { w, h, dpr, phone: true, seam: SEAM, seed: 'THUMB' }), cdp = await p.context().newCDPSession(p), at = `${w}×${h}`;
      const touch = async (type, ...pts) => { await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([id, x, y]) => ({ id, x, y })) }); await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r())))); };      // a browser hands moves over once a frame
      await p.locator('[data-m=horde]').tap(); await p.evaluate(() => { field(); tick(80); });
      const box = await p.evaluate(() => Object.fromEntries([...document.querySelectorAll('#btns button,#pauseBtn')].map(e => { const r = e.getBoundingClientRect(); return [e.dataset.a, { x: r.x + r.width / 2, y: r.y + r.height / 2, r: r.width / 2, in: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight }]; })));
      const names = Object.keys(box); assert.equal(names.length, 7); for (const n of names) assert(box[n].in, `${n} is off the glass on ${at}`);
      for (const n of names) for (const m of names) if (n < m) assert(Math.hypot(box[n].x - box[m].x, box[n].y - box[m].y) >= box[n].r + box[m].r - 1, `${n} and ${m} overlap on ${at}`);
      assert(box.cut.r >= 36 && names.every(n => box[n].r >= 22)); assert(names.every(n => n === 'cut' || box[n].r < box.cut.r), 'the cut is the big one');
      // both thumbs at once, then the right one rolls from the cut to the sweep, and on to the guard
      const L = [1, 80, h - 100], C = [2, box.cut.x, box.cut.y]; await touch('touchStart', L); await touch('touchMove', [1, 80, h - 160]); await touch('touchStart', [1, 80, h - 160], C);
      await p.evaluate(() => tick(3)); let w0 = await p.evaluate(() => want()); assert(w0.tz > .9 && Math.abs(w0.tx) < .1, 'the stick pushes away: ' + JSON.stringify(w0)); assert.deepEqual(await p.evaluate(() => did), ['cut']);
      await p.evaluate(() => tick(40)); await touch('touchMove', [1, 80, h - 160], [2, box.sweep.x, box.sweep.y]); await p.evaluate(() => tick(3)); assert.deepEqual(await p.evaluate(() => did), ['cut', 'sweep'], 'a thumb rolls from cut to sweep');
      await touch('touchMove', [1, 80, h - 160], [2, box.guard.x, box.guard.y]); assert((await p.evaluate(() => want())).guard, 'and on to the guard'); await touch('touchEnd'); w0 = await p.evaluate(() => want()); assert(!w0.guard && !w0.tx && !w0.tz, 'and lifting lets go of everything');
      // the fight stands above the thumbs, and clear of the top row
      const [feet, hat] = await p.evaluate(() => { const a = field(); tick(90); return [eye(a.pos.x, 0, a.pos.z), eye(a.pos.x, 1.9, a.pos.z)]; }); assert(feet[1] < box.kiai.y - box.kiai.r + 24, `your feet are under the buttons on ${at}: ${feet[1] | 0} against ${box.kiai.y - box.kiai.r | 0}`); assert(hat[1] > 110, 'your hat is under the top row');
      // somebody outside the picture, then swinging
      const edge = await p.evaluate(() => { field(); const e = __sange.spawn.bandit(-4.6, .2); e.state = 'fight'; e.cd = 99; const see = () => [...document.querySelectorAll('#edges i.on')].map(i => i.className); tick(2); const a = see(); e.atk = null; e.attack('cut'); tick(2); return [a, see()]; });
      assert.deepEqual(edge[0], ['on'], 'a petal at the left edge'); assert.deepEqual(edge[1], ['on hot'], 'and a red one once they swing');
      const px = await p.evaluate(() => { paint(); const c = document.getElementById('c'); return c.width * c.height; }); assert(px <= 1.3e6, `${px} pixels is too many for a phone`);
      await p.touchscreen.tap(box.pause.x, box.pause.y); assert(await p.evaluate(() => __sange.s.paused)); assert.match(await p.locator('#pausePic').innerText(), /picture \d of 5 · \d+ frames a second/i);
      const row = await p.evaluate(() => [...document.querySelectorAll('#pause .btnRow button')].every(e => { const r = e.getBoundingClientRect(); return r.height >= 44 && r.left >= 0 && r.right <= innerWidth; })); assert(row); await p.locator('#resumeBtn').tap(); assert(!await p.evaluate(() => __sange.s.paused));
      assert.deepEqual(p.errors, []); await p.close(); return `${at} ${(px / 1e6).toFixed(2)} Mpx, feet at ${Math.round(feet[1] / h * 100)}%`;
    };
    const camp = async () => { const w = 412, h = 915, p = await open(b, { w, h, phone: true, seed: 'THUMB', query: '?graphics=compatible', seam: 'window.C = { get run(){ return run; }, get players(){ return players; }, offers, get panel(){ return panel; }, get night(){ return NIGHT; } };' }), cdp = await p.context().newCDPSession(p), go = n => p.evaluate(n => tick(n), n);
      const touch = async (type, ...pts) => { await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([id, x, y]) => ({ id, x, y })) }); await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r())))); };
      await p.evaluate(() => { Object.assign(C.night, { nights: 5, wins: 2, lost: 3, by: 'spear', told: 9, plant: 1, souls: 600, roots: { life: [1, 0] }, dawns: { first: 2 }, dark: 0 }); }); await p.locator('[data-m=horde]').tap(); await go(300);
      const at = await p.evaluate(() => Object.fromEntries([...document.querySelectorAll('#btns button')].map(e => { const r = e.getBoundingClientRect(); return [e.dataset.a, [r.x + r.width / 2, r.y + r.height / 2]]; }))), card = () => p.evaluate(() => document.querySelector('#boonList .on')?.innerText || '');
      const walk = async (x, z, near = .5, most = 60) => { await touch('touchStart', [1, 85, h - 110]); for (let i = 0; i < most; i++) { const [a, c] = await p.evaluate(([x, z]) => { const q = C.players[0].pos; return [x - q.x, z - q.z]; }, [x, z]), d = Math.hypot(a, c); if (d < near) break; await touch('touchMove', [1, 85 + a / d * 55, h - 110 + c / d * 55]); await go(d > 2 ? 8 : 3); } await touch('touchEnd'); await go(25); };
      const tap = async k => { await touch('touchStart', [2, ...at[k]]); await go(3); await touch('touchEnd'); await go(70); }, long = await p.evaluate(() => { const i = C.panel.cards.findIndex(c => c.sword && c.k === '長'), o = C.offers.all.find(o => o.i === i); return [o.x, o.z]; });
      await walk(long[0], long[1] + 1.2); assert.match(await card(), /long sword/); await tap('cut'); assert.equal(await p.evaluate(() => C.players[0].sword.id), 'long');
      const stone = await p.evaluate(() => { const i = C.panel.cards.findIndex(c => c.k === '足'), o = C.offers.all.find(o => o.i === i); return [o.x, o.z]; }); await walk(stone[0], stone[1] + 1, .3); assert.match(await card(), /Light foot/); await tap('cut'); await tap('sweep'); assert.deepEqual(await p.evaluate(() => [C.night.souls, C.night.roots.step]), [550, [1, 1]]);
      await walk(0, -5.4, .6); await walk(3.15, -7.4); assert.match(await card(), /lanterns/); await tap('cut'); assert.equal(await p.evaluate(() => C.night.dark), 1); await walk(0, -6.4, .6); await walk(0, -11, .5, 40); await go(200); assert.deepEqual(await p.evaluate(() => [C.run.phase, C.run.camp]), ['fight', false]); assert.deepEqual(p.errors, []); await p.close(); };
    await camp(); console.log('two thumbs in the camp: ok'); console.log('two thumbs: ' + (await Promise.all([[410, 914, 3.125], [410, 780, 3.125], [360, 640, 2]].map(run))).join(' · '));
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
