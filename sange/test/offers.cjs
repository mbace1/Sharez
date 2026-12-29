// node sange/test/offers.cjs — what hangs in the wood. A mask is struck and the gift goes on the
// move that struck it; a gate is walked through; nothing comes down where it cannot be reached.
const assert = require('node:assert/strict');
const { launch, open } = require('./kit.cjs');
const SEAM = `window.R = { run, held, offers, giftOf, take, reward, chooseRoad, openPanel, enterStage, joinPlayer, MOVES, MASKS, place: __place, get panel(){ return panel; }, clear: () => { for (const e of [...enemies]) e.remove(); enemies.length = 0; run.queue.length = 0; run.phase = 'won'; run.t = 99; for (const k in held) delete held[k]; closePanel(); offers.clear(); } };`;
const KEY = { cut: 'KeyJ', sweep: 'KeyK', thrust: 'KeyL', dodge: 'KeyV', parry: 'Space', kiai: 'KeyG' };
const start = async (b, o = {}) => { const p = await open(b, { w: 480, h: 270, query: '?seed=ASH7&skip&graphics=compatible', seed: 'HANG', seam: SEAM, ...o }); if (o.phone) await p.locator('[data-m=horde]').tap(); else await p.keyboard.press('Enter'); await p.evaluate(() => { tick(20); R.clear(); window.put = (x, z) => { const q = __sange.s.players[0]; q.pos.set(x, 0, z); q.wv.set(0, 0, 0); q.atk = null; q.evT = 0; }; put(0, 0); }); return p; };
// a mask, offered for three moves, and somebody standing in front of it
const mask = (p, moves) => p.evaluate(moves => { R.clear(); put(0, 0); const S = __sange.s, go = m => () => { R.take(R.giftOf('fox', m)); window.took = m; }; window.took = ''; const g = moves.map(m => R.giftOf('fox', m)); R.openPanel('bless', '<q>Come here.</q>', g.map((g, i) => ({ k: g.k, mask: g.mask, move: g.move, stamp: g.stamp, name: g.name, desc: g.desc, go: go(moves[i]) }))); tick(60); const o = R.offers.all[0]; put(o.x - Math.sin(S.view.yaw) * 1.5, o.z - Math.cos(S.view.yaw) * 1.5); S.players[0].yaw = S.view.yaw; tick(2); return [R.offers.all.length, document.querySelectorAll('#boonList button').length, document.querySelector('#boonList kbd')?.innerText]; }, moves);

const strikes = async b => {
  const p = await start(b), out = {};
  for (const m of Object.keys(KEY)) { const other = Object.keys(KEY).filter(k => k !== m && k !== 'kiai').slice(0, 2); assert.deepEqual((await mask(p, [m, ...other])).slice(0, 2), [1, 3], 'one mask and three slips');
    if (m === 'dodge') await p.keyboard.down('KeyW'); await p.keyboard.press(KEY[m]); await p.evaluate(() => tick(24)); if (m === 'dodge') await p.keyboard.up('KeyW'); out[m] = await p.evaluate(() => [window.took, !!R.panel, Object.keys(R.held).join()]); }
  // the wrong move: it swings, it is still there, and nothing was given
  await mask(p, ['cut', 'sweep', 'dodge']); await p.keyboard.press('KeyL'); out.wrong = await p.evaluate(() => { tick(12); const o = R.offers.all[0]; return [window.took, !!R.panel, Math.hypot(o.sx, o.sz) > .05]; });
  // too far away is too far away, and so is facing the other way
  out.far = await p.evaluate(() => { R.panel && 0; put(R.offers.all[0].x - 6 * Math.sin(__sange.s.view.yaw), R.offers.all[0].z - 6 * Math.cos(__sange.s.view.yaw)); __sange.s.players[0].acts.push('cut'); tick(24); return window.took; });
  // and for whoever would rather not walk, the numbers and the slips themselves
  await mask(p, ['cut', 'sweep', 'dodge']); await p.keyboard.press('Digit2'); out.digit = await p.evaluate(() => { tick(4); return window.took; });
  await mask(p, ['cut', 'sweep', 'dodge']); await p.click('#boonList button:nth-child(3)'); out.click = await p.evaluate(() => { tick(4); return window.took; });
  // three things in a row: the one you hit
  out.row = await p.evaluate(() => { R.clear(); put(0, 0); window.took = ''; R.openPanel('bless', '', ['a', 'b', 'c'].map(n => ({ k: '刃', name: n, desc: '', go: () => { window.took = n; } }))); tick(60); const o = R.offers.all[2], y = __sange.s.view.yaw; put(o.x - Math.sin(y) * 1.4, o.z - Math.cos(y) * 1.4); tick(2); const lit = [...document.querySelectorAll('#boonList button')].findIndex(b => b.classList.contains('on')); __sange.s.players[0].acts.push('sweep'); tick(24); return [R.offers.all.length, lit, window.took]; });
  assert.deepEqual(p.errors, []); await p.close(); return out;
};
const gates = async b => {
  const p = await start(b), out = {};
  // wherever you happen to stand, whatever hangs is inside the clearing, not in a tree, and not on top of you
  out.bad = await p.evaluate(() => { const bad = [], C = R.place.COLS; for (const tall of [false, true]) for (let v = 0; v < 4; v++) for (let r = 0; r <= 13; r += 3.25) for (let a = 0; a < (r ? 8 : 1); a++) for (const [kind, n] of [['road', 2], ['moves', 1], ['row', 3]]) {
      const c = { x: Math.sin(a * .785) * r, z: Math.cos(a * .785) * r }, yaw = [Math.PI, 0, Math.PI / 2, -Math.PI / 2][v]; R.offers.hang(kind, Array.from({ length: n }, () => ({ k: '戦', mask: kind === 'moves' ? 'fox' : '', move: 'cut', stamp: '斬' })), c, yaw, tall);
      for (const o of R.offers.all) { const why = Math.hypot(o.x, o.z) > 13 ? 'outside' : C.some(q => Math.hypot(q.x - o.x, q.z - o.z) < q.r + (kind === 'road' ? .9 : .4)) ? 'in something' : Math.hypot(o.x - c.x, o.z - c.z) < 1.2 ? 'on top of him' : ''; if (why) bad.push([kind, tall, v, +c.x.toFixed(1), +c.z.toFixed(1), why]); } R.offers.clear(); } return bad; });
  // two or four of you, spread over the clearing: not on top of any of them either
  out.crowd = await p.evaluate(() => { const bad = [], C = R.place.COLS; let n = 0; for (const many of [2, 4]) for (let k = 0; k < 60; k++) for (const [kind, m] of [['road', 2], ['moves', 1], ['row', 3]]) {
      const at = j => { const q = Math.sin(k * 127.1 + j * 311.7 + many) * 43758.5, w = Math.sin(k * 269.5 + j * 183.3) * 43758.5; return [(q - Math.floor(q)) * 6.283, Math.sqrt(w - Math.floor(w)) * 11]; }, who = Array.from({ length: many }, (_, j) => { const [a, r] = at(j); return { x: Math.sin(a) * r, z: Math.cos(a) * r }; }), c = { x: who.reduce((s, q) => s + q.x, 0) / many, z: who.reduce((s, q) => s + q.z, 0) / many };
      R.offers.hang(kind, Array.from({ length: m }, () => ({ k: '戦', mask: kind === 'moves' ? 'fox' : '', move: 'cut', stamp: '斬' })), c, [Math.PI, 0, Math.PI / 2, -Math.PI / 2][k % 4], false, who); n++;
      for (const o of R.offers.all) { const why = Math.hypot(o.x, o.z) > 13 ? 'outside' : C.some(q => Math.hypot(q.x - o.x, q.z - o.z) < q.r + .4) ? 'in something' : who.some(q => Math.hypot(o.x - q.x, o.z - q.z) < (kind === 'road' ? 1.9 : 1.1)) ? 'on top of one of them' : ''; if (why) bad.push([kind, many, k, why]); } R.offers.clear(); } return { n, bad }; });
  // walked through, and it is the one that was walked through
  out.walk = []; for (const i of [0, 1]) { await p.evaluate(i => { R.clear(); put(0, 0); window.took = -1; R.openPanel('road', '', [0, 1].map(n => ({ k: '戦', name: 'Rout', desc: '', go: way => { window.took = n; window.way = way; } }))); tick(60); const o = R.offers.all[i]; put(o.x - Math.sin(o.yaw) * 1.6, o.z - Math.cos(o.yaw) * 1.6); __sange.s.players[0].stood = { x: 0, z: 0 }; }, i); out.walk.push(await p.evaluate(() => { tick(20); return window.took; })); await p.keyboard.down('KeyW'); await p.evaluate(() => tick(45)); await p.keyboard.up('KeyW'); out.walk.push(await p.evaluate(() => [window.took, R.offers.all.length])); }
  // the real thing: a stage is won, one is struck, the roads come up, one is walked down
  out.night = await p.evaluate(() => { R.clear(); put(0, 0); R.run.stage = 1; R.run.road = { type: 'rout', mask: 'fox' }; R.reward(); const a = [R.run.phase, R.panel.moves]; tick(60); __sange.takeCard(0); tick(4); a.push(!!R.panel); tick(40); a.push(R.panel && R.panel.kind); return a; });
  // straight at every stone, trunk and post there is, from all round it, and he gets by; and nobody runs on the spot at the edge of the wood
  out.round = await p.evaluate(() => { R.clear(); const q = __sange.s.players[0], COLS = R.place.COLS, bad = [], dt = 1 / 60; for (const c of COLS) for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283, dx = Math.sin(a), dz = Math.cos(a), far = c.r + 1.6, sx = c.x - dx * far, sz = c.z - dz * far; if (Math.hypot(sx, sz) > 12.8 || Math.hypot(c.x + dx * far, c.z + dz * far) > 12.8 || [-1, 1].some(e => COLS.some(o => Math.hypot(o.x - c.x - e * dx * far, o.z - c.z - e * dz * far) < o.r + .32))) continue;
      q.pos.set(sx, 0, sz); q.bend = 0; let n = 0; while (n < 300 && Math.hypot(q.pos.x - c.x - dx * far, q.pos.z - c.z - dz * far) > .5) { const x = c.x + dx * far - q.pos.x, z = c.z + dz * far - q.pos.z, l = Math.hypot(x, z); q.walk(x / l * 4.8 * dt, z / l * 4.8 * dt); n++; } window.rounds = (window.rounds || 0) + 1; if (n >= 300) bad.push([c.x, c.z, k].map(v => +v.toFixed(1))); }
    q.pos.set(0, 0, 13.4); q.bend = 0; return [bad, window.rounds > 60, +q.walk(0, .08).toFixed(2)]; });
  // and two of them: whoever strikes it, it is for both
  out.two = await p.evaluate(() => { R.clear(); R.joinPlayer({ kind: 'pad', index: 0 }); const [, q] = __sange.s.players; R.run.road = { type: 'rout', mask: 'fox' }; R.reward(); tick(60); const o = R.offers.all[0], y = __sange.s.view.yaw; q.pos.set(o.x - Math.sin(y) * 1.4, 0, o.z - Math.cos(y) * 1.4); q.yaw = y; const m = R.panel.cards.find(c => ['cut', 'sweep', 'thrust'].includes(c.move)); if (!m) return 'none'; q.acts.push(m.move); tick(24); return [__sange.s.players.length, !!R.held['fox:' + m.move]]; });
  assert.deepEqual(p.errors, []); await p.close(); return out;
};
const thumbs = async b => {
  const out = {}; for (const [w, h] of [[412, 915], [915, 412]]) { const p = await start(b, { phone: true, w, h }); await mask(p, ['cut', 'sweep', 'thrust']); await p.evaluate(() => { put(0, 0); tick(40); paint(); }); await p.waitForTimeout(300);
    out[w] = await p.evaluate(() => { const box = q => { const r = q.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }, over = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]; const slips = [...document.querySelectorAll('#boonList button')].map(box), btns = [...document.querySelectorAll('#btns button')].map(box), o = R.offers.all[0], v = new __sange.V3(o.x, o.g.position.y - .5, o.z).project(__sange.camera.cam), m = [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight];
      return { on: slips.every(r => r[0] >= 0 && r[2] <= innerWidth && r[3] <= innerHeight), tall: Math.min(...slips.map(r => r[3] - r[1])), clash: slips.some(s => btns.some(q => over(s, q))), hidden: slips.some(r => over(r, [m[0] - 20, m[1] - 20, m[0] + 20, m[1] + 20])), seen: m[1] > 0 && m[1] < innerHeight * .6, lit: document.querySelectorAll('#btns .ask').length }; });
    await p.evaluate(() => { const o = R.offers.all[0], y = __sange.s.view.yaw; put(o.x - Math.sin(y) * 1.4, o.z - Math.cos(y) * 1.4); }); const at = await p.locator('#btns [data-a=sweep]').boundingBox(); await p.touchscreen.tap(at.x + at.width / 2, at.y + at.height / 2); out[w].took = await p.evaluate(() => { tick(24); return window.took; });
    // a key pressed on a phone or a tablet: the thumb controls make way for it, and a finger brings them back
    const shown = () => p.evaluate(() => getComputedStyle(document.querySelector('#touch')).display !== 'none'); await p.keyboard.press('KeyH'); const key = await shown(); await p.touchscreen.tap(w / 2, h * .4); out[w].hands = [key, await shown()]; assert.deepEqual(p.errors, []); await p.close(); }
  return out;
};
(async () => {
  const b = await launch(); try {
    const [s, g, t] = await Promise.all([strikes(b), gates(b), thumbs(b)]); if (process.env.SHOW) console.log(JSON.stringify({ s, g, t }));
    for (const m of Object.keys(KEY)) assert.deepEqual(s[m], [m, false, 'fox:' + m], `struck with ${m}: ${s[m]}`);
    assert.deepEqual(s.wrong, ['', true, true], 'the wrong move only sets it swinging'); assert.equal(s.far, '', 'not from over there'); assert.equal(s.digit, 'sweep'); assert.equal(s.click, 'dodge'); assert.deepEqual(s.row, [0, 2, 'c'], 'the one in front of you');
    assert.deepEqual(g.bad.slice(0, 6), [], `${g.bad.length} of them hang somewhere nobody can get to`); assert.deepEqual(g.crowd.bad.slice(0, 6), [], `${g.crowd.bad.length} of ${g.crowd.n} times something comes down on one of you`); assert.deepEqual(g.walk, [-1, [0, 0], -1, [1, 0]], 'the gate you walked through'); assert.deepEqual(g.night, ['bless', true, false, 'road'], 'a moment with it in your hand, and then the roads'); assert.deepEqual(g.two, [2, true], 'either of you may take it'); assert.deepEqual(g.round, [[], true, 0], 'he goes round what is in his way');
    for (const w of [412, 915]) { const q = t[w]; assert.ok(q.on && q.tall >= 44 && !q.clash && !q.hidden && q.seen, `phone ${w} wide: ${JSON.stringify(q)}`); assert.equal(q.lit, 3, 'the buttons it wants are lit'); assert.equal(q.took, 'sweep', 'struck with a thumb'); assert.deepEqual(q.hands, [false, true], 'thumb controls go for a key and come back for a finger'); }
    console.log('offers: six moves, two gates, two thumbs, and nothing hangs in a tree');
  } finally { await b.close(); }
})().catch(e => { console.error(e.message.slice(0, 1500)); process.exit(1); });
