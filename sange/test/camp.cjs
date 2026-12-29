// node sange/test/camp.cjs — between two nights.
// Nobody's first night begins under the tree; every one after that does. The one who sweeps has something
// to say about how you fell, a sword can be changed and stays changed, an oath takes and gives, and the
// night starts at the gate and not before. A seed that was typed in is the same night for everybody: no tree.
// And the roads that are not a fight, or not only one: the lamp, the well, a man in iron, two brothers.
const assert = require('node:assert/strict');
const { launch, open } = require('./kit.cjs');
const SEAM = `window.C = { V3, get run(){ return run; }, get enemies(){ return enemies; }, get players(){ return players; }, get folk(){ return folk; }, offers, get panel(){ return panel; }, get night(){ return NIGHT; }, held, start, enterStage, reward, wound, worn, turned, foeOf, strikeCap: () => strikeCap(), petalsMax: () => petalsMax(), gainKi, spawnMarked, SPAWN, wield, gameOver, sworn, cam, marks, keeperSays: () => document.querySelector('#boonHead q')?.textContent || '', card: () => document.querySelector('#boonList .on')?.innerText || '',
  alone(){ for (const e of [...enemies]) e.remove(); enemies.length = 0; run.queue.length = 0; run.queue.push('zombie'); run.pulse = 1e9; } };`;
(async () => {
  const b = await launch(), out = {};
  try {
    const one = async () => {
      const p = await open(b, { w: 480, h: 300, query: '?graphics=compatible', seed: 'CAMP', seam: SEAM }); await p.keyboard.press('Enter');
      out.first = await p.evaluate(() => { tick(30); return { phase: C.run.phase, folk: C.folk.length, sword: C.players[0].sword.id }; });
      // three nights lost, the last of them to a spearman
      const night = async o => p.evaluate(o => { Object.assign(C.night, { nights: undefined }, o); C.start(null, 'horde'); tick(60); const r = C.run; return { phase: r.phase, camp: r.camp, stage: r.stage, enemies: C.enemies.length, queue: r.queue.length, cards: C.panel.cards.map(c => c.k).join(''), swords: C.panel.cards.filter(c => c.sword).length, oaths: C.panel.cards.filter(c => c.oath).length }; }, o);
      out.second = await night({ wins: 0, lost: 1, nights: 1, by: 'spear' }); out.later = await night({ lost: 3, nights: 3, by: 'spear', told: 2 });
      out.still = await p.evaluate(() => { tick(400); return C.run.phase + C.enemies.length; });
      out.talk = await p.evaluate(() => { const q = C.players[0], k = C.folk[0], said = []; q.pos.set(k.pos.x - 1.5, 0, k.pos.z + 1.5); for (let i = 0; i < 900; i++) { tick(1); const s = C.keeperSays(); if (s && said[said.length - 1] !== s) said.push(s); } q.pos.set(-2, 0, 0); tick(80); return { said, after: C.keeperSays(), told: C.night.told, looks: k.lock === null }; });
      // the long sword, taken with a cut through the keys
      const spot = k => p.evaluate(k => { const i = C.panel.cards.findIndex(c => c.k === k), o = C.offers.all.find(o => o.i === i), q = C.players[0]; q.pos.set(o.x, 0, o.z + 1.4); q.yaw = Math.PI; q.vx = q.vz = 0; tick(20); return C.card(); }, k);
      const key = async (c, n = 60) => { await p.keyboard.down(c); await p.evaluate(() => tick(3)); await p.keyboard.up(c); await p.evaluate(n => tick(n), n); };
      out.card = await spot('長'); await key('KeyJ');
      out.took = await p.evaluate(() => { const q = C.players[0]; return { id: q.sword.id, armed: q.pup.armed, tip: +q.pup.tip.length().toFixed(2), kept: C.night.swords[0], saved: JSON.parse(localStorage.getItem('sange-night')).swords[0], stands: C.offers.all.filter(o => o.sword).length, all: C.panel.cards.filter(c => c.sword).length, held: document.querySelector('#held .steel')?.textContent }; });
      // and an oath, sworn, taken back, and sworn again
      const oath = await p.evaluate(() => C.panel.cards.find(c => c.oath).k); out.oathCard = await spot(oath); await p.evaluate(() => tick(60)); await key('KeyJ'); const on = await p.evaluate(() => C.run.oath); await key('KeyJ'); const off = await p.evaluate(() => C.run.oath); await key('KeyJ'); out.oath = { on, off, again: await p.evaluate(() => C.run.oath), held: await p.evaluate(() => document.querySelector('#held .oath')?.textContent) };
      // through the gate, on foot
      out.gate = await p.evaluate(() => { const q = C.players[0]; q.pos.set(0, 0, -7); q.yaw = Math.PI; tick(20); return C.card(); }); await p.keyboard.down('KeyW'); await p.evaluate(() => tick(60)); await p.keyboard.up('KeyW');
      out.off = await p.evaluate(() => { const was = C.run.phase, t = tick(220); return { was, phase: C.run.phase, stage: C.run.stage, folk: C.folk.length, hung: C.offers.all.length, oath: C.run.oath, sword: C.players[0].sword.id, road: C.run.road.type, foes: C.enemies.length + C.run.queue.length }; });
      out.end = await p.evaluate(() => { const q = C.players[0]; q.lastBy = 'oni'; C.gameOver(); const n = JSON.parse(localStorage.getItem('sange-night')); C.start(null, 'horde'); tick(30); return { nights: n.nights, by: n.by, phase: C.run.phase, oath: C.run.oath, sword: C.players[0].sword.id }; });
      assert.deepEqual(p.errors, []); await p.close();
    };
    const typed = async () => { const p = await open(b, { w: 200, h: 140, query: '?graphics=compatible&seed=ASH7', seed: 'CAMP', seam: SEAM }); await p.evaluate(() => Object.assign(C.night, { nights: 9, lost: 3, swords: ['long'] })); await p.keyboard.press('Enter'); out.typed = await p.evaluate(() => { tick(30); return { phase: C.run.phase, sword: C.players[0].sword.id }; }); assert.deepEqual(p.errors, []); await p.close(); };
    // ---- what the swords and the oaths do
    const rules = async () => {
      const p = await open(b, { w: 200, h: 140, query: '?graphics=compatible&seed=ASH7', seed: 'CAMP', seam: SEAM }); await p.keyboard.press('Enter');
      out.swords = await p.evaluate(() => { const r = {}; tick(60); C.night.nights = 9; for (const id of ['first', 'long', 'short', 'blunt']) { C.alone(); const q = C.players[0]; C.wield(q, id); Object.assign(q, { atk: null, stagger: 0, sheath: false, sheathed: false, buffer: null, chainT: 9, ki: 0, evCD: 0, riposteT: 0 }); tick(30); q.pos.set(0, 0, 0); q.yaw = 0;
        q.attack('cut'); const swing = q.atk.dw + q.atk.dr; q.atk = null; let far = 0; for (let d = 2; d < 4.2; d += .1) { C.alone(); q.chainT = 9; const e = C.SPAWN.zombie(0, d); Object.assign(e, { state: 'fight', riseT: 0, fade: 0, hp: 9, maxHp: 9, ai() {} }); e.pos.set(0, 0, d); q.pos.set(0, 0, 0); q.yaw = 0; q.atk = null; q.attack('cut', { yaw: 0, step: 0 }); tick(40); if (e.hp < 9) { far = +d.toFixed(1); r[id] = { opened: e.openT > 0 || e.openN > 0, back: +(e.pos.z - d).toFixed(2) }; } else break; }
        C.alone(); const m = C.spawnMarked('x', 60); Object.assign(m, { state: 'fight', fade: 0, guards: false }); const was = m.poise; q.atk = null; C.wound(m, 1, q, { mid: new C.V3(), dirv: new C.V3(0, 0, 1), a: { type: 'cut', ch: 0 } }); const wears = was - m.poise; q.ki = 0; C.gainKi(q, 10); const ki = q.ki;
        const turns = t => { q.atk = null; q.stagger = 0; q.state = 'fight'; q.guarding = true; q.guardP = 1; q.parryT = t; q.riposteT = 0; m.pos.set(0, 0, 1.5); q.yaw = 0; C.turned(q, m.pos, null); return q.riposteT > 0; }; let turn = 0; for (let t = .02; t < .6; t += .02) if (turns(t)) turn = +t.toFixed(2); q.guarding = false; q.evT = q.evCD = 0; q.atk = null; q.evade('back', 0, -1); const again = q.evCD; tick(40);
        r[id] = { ...r[id], swing: +swing.toFixed(2), far, wears, ki, turn, again: +again.toFixed(2) }; } return r; });
      out.oaths = await p.evaluate(() => { const r = {}, q = C.players[0], with1 = (id, f) => { C.run.oath = id; const v = f(); C.run.oath = ''; return v; }, both = (id, f) => [f(), with1(id, f)]; C.wield(q, 'first');
        r.cup = both('cup', C.petalsMax); r.many = both('many', C.strikeCap); r.dark = both('dark', () => { q.ki = 0; C.gainKi(q, 10); return q.ki; });
        r.open = both('open', () => { C.alone(); const m = C.SPAWN.bandit(0, 1.4), o = C.SPAWN.bandit(1.5, .6); for (const e of [m, o]) Object.assign(e, { state: 'fight', fade: 0, riseT: 0, openT: 0 }); Object.assign(q, { atk: null, stagger: 0, state: 'fight', guarding: true, guardP: 1, parryT: 1 }); q.pos.set(0, 0, 0); q.yaw = 0; const held = C.turned(q, m.pos, null); q.parryT = 0; C.turned(q, m.pos, m); q.guarding = false; return [held, o.openT > 0]; }); C.alone(); return r; });
      // ---- iron, and two of them
      out.iron = await p.evaluate(() => { const q = C.players[0], cut = m => C.wound(m, 2, q, { mid: new C.V3(), dirv: new C.V3(0, 0, 1), a: { type: 'cut', ch: 0 } }); C.alone(); C.wield(q, 'first'); const m = C.spawnMarked('x', 40, true); Object.assign(m, { state: 'fight', fade: 0 }); const hp = []; for (let i = 0; i < 4 && !(m.openT > 0); i++) { cut(m); hp.push(m.hp); } const open = m.openT > 0; cut(m); return { hp, open, then: m.hp }; });
      out.two = await p.evaluate(() => { const r = C.run; r.stage = 5; const seed = r.seed; let n = 0; while (n < 400) { r.seed = 'T' + n++; C.enterStage({ type: 'hunt', host: 'gate', view: 0, mask: 'fox' }); if (r.trait === 'two') break; } const q = C.players[0], keep = () => { q.mercy = 9; q.hp = 5; }; tick(400, 1000 / 60, keep); const pair = [r.marked && r.marked.name, r.twin && r.twin.name], quick = r.twin.quick; for (const e of [...C.enemies]) if (e.kind !== 'marked') { e.remove(); C.enemies.splice(C.enemies.indexOf(e), 1); } const left = r.twin; C.wound(r.marked, 999, null, { mid: new C.V3(), dirv: new C.V3(0, 0, 1) }); tick(30, 1000 / 60, keep); const rage = left.quick / quick, going = r.phase; C.wound(left, 999, null, { mid: new C.V3(), dirv: new C.V3(0, 0, 1) }); r.queue.length = 0; tick(260, 1000 / 60, keep); r.seed = seed; return { pair, rage: +rage.toFixed(2), going, then: r.phase }; });
      assert.deepEqual(p.errors, []); await p.close();
    };
    // ---- the lamp, and the well
    const roads = async () => {
      const p = await open(b, { w: 240, h: 160, query: '?graphics=compatible&seed=ASH7', seed: 'CAMP', seam: SEAM }); await p.keyboard.press('Enter');
      const lamp = { type: 'lamp', host: 'gate', view: 0, mask: 'fox' };
      out.lamp = await p.evaluate(lamp => { const r = C.run, q = C.players[0], keep = () => { q.mercy = 9; q.hp = 5; }; tick(30); r.stage = 2; C.enterStage(lamp); r.queue.length = 0; const w = r.ward, from = w.pos.clone(); let n = 0; while (r.ward && n++ < 4000) tick(1, 1000 / 60, keep); const far = w.pos.distanceTo(from); tick(240, 1000 / 60, keep); return { secs: +(n / 60).toFixed(0), far: +far.toFixed(1), out: r.lampOut, phase: r.phase, deep: C.panel ? C.panel.cards.every(c => c.rare) : null, folk: C.folk.length }; }, lamp);
      out.dim = await p.evaluate(lamp => { const r = C.run, q = C.players[0], keep = () => { q.mercy = 9; q.hp = 5; }; r.stage = 2; C.enterStage(lamp); C.alone(); const w = r.ward; w.pos.set(0, 0, 0); let after = 0; for (let i = 0; i < 6; i++) { const e = C.SPAWN.bandit(0, 1.4); Object.assign(e, { state: 'fight', fade: 0, riseT: 0, wants: true, bound: true }); } q.pos.set(9, 0, 0); const wants = C.foeOf(C.enemies[0]) === w; let n = 0; while (r.ward && n++ < 3600) tick(1, 1000 / 60, () => { keep(); q.pos.set(9, 0, 0); r.pulse = 1e9; }); const light = w.light; for (const e of [...C.enemies]) C.wound(e, 99, null, { mid: new C.V3(), dirv: new C.V3(0, 0, 1) }); r.queue.length = 0; tick(420, 1000 / 60, keep); return { wants, light, out: r.lampOut, phase: r.phase, deep: C.panel ? C.panel.cards.every(c => c.rare) : null, gone: C.folk.length }; }, lamp);
      out.well = await p.evaluate(() => { const r = C.run, q = C.players[0]; for (const k in C.held) delete C.held[k]; C.held['fox:cut'] = 1; r.stage = 6; q.hp = 5; C.enterStage({ type: 'well', host: '', view: 1, mask: '' }); const foes = r.queue.length; tick(200); const cards = C.panel.cards.map(c => c.name + ' / ' + (c.foot || '')), i = C.panel.cards.findIndex(c => /for good/.test(c.foot || '')), max = C.petalsMax(); const b = document.querySelectorAll('#boonList button')[i]; b.click(); tick(20); return { foes, cards, max, then: C.petalsMax(), hp: q.hp, took: r.took.slice(-1)[0], well: !!r.well }; });
      assert.deepEqual(p.errors, []); await p.close();
    };
    const all = process.argv.includes('--quick') ? [one()] : [one(), typed(), rules(), roads()]; await Promise.all(all);
    for (const k in out) console.log(k.padEnd(9), JSON.stringify(out[k]));
    if (all.length === 1) return;
    assert.deepEqual(out.first, { phase: 'fight', folk: 0, sword: 'first' }, 'the first night starts in the fight'); assert.deepEqual(out.typed, { phase: 'fight', sword: 'first' }, 'a typed seed is the same night for everybody');
    assert(out.second.camp && out.second.swords === 2 && !out.second.oaths, 'the second night: one more sword'); assert(out.later.swords === 4 && out.later.oaths === 3 && out.later.stage === 0); assert.equal(out.still, 'camp0', 'nothing begins until you go');
    assert(/one end/.test(out.talk.said[0]), 'he knows what it was'); assert.equal(out.talk.said.length, 4); assert.equal(out.talk.told, 3); assert(!out.talk.after && out.talk.looks);
    assert(/The long sword/i.test(out.card) && out.took.id === 'long' && out.took.armed === 'long' && out.took.tip > 1.05 && out.took.saved === 'long' && out.took.stands === 3 && out.took.all === 4 && out.took.held === '長', 'he has it');
    assert(out.oath.on && !out.oath.off && out.oath.again === out.oath.on && out.oath.held); assert(/Into the night/i.test(out.gate));
    assert(out.off.was === 'travel' && out.off.phase === 'fight' && out.off.stage === 0 && !out.off.folk && !out.off.hung && out.off.oath === out.oath.on && out.off.sword === 'long' && out.off.foes > 5, 'the night, with what you chose');
    assert(out.end.nights === 4 && out.end.by === 'oni' && out.end.phase === 'camp' && !out.end.oath && out.end.sword === 'long', 'and the next one: the sword stays, the oath does not');
    const s = out.swords; assert(s.long.far > s.first.far && s.short.far < s.first.far && s.long.swing > s.first.swing && s.short.swing < s.first.swing && s.long.back > s.first.back); assert(s.blunt.wears === s.first.wears * 2 && s.blunt.opened && !s.first.opened); assert(s.first.ki > s.long.ki && s.short.turn > s.first.turn && s.short.again < s.first.again && s.long.again > s.first.again);
    const o = out.oaths; assert(o.cup[1] === o.cup[0] - 2 && o.many[1] === o.many[0] + 2 && o.dark[1] === o.dark[0] * 2); assert.deepEqual(o.open, [[true, false], [false, true]]);
    assert(out.iron.hp.every(h => h === 40) && out.iron.open && out.iron.then < 40, 'no edge goes through iron, until he has no balance left'); assert(out.two.pair[1] === 'His brother' && out.two.rage === 1.25 && out.two.going === 'fight' && out.two.then !== 'fight');
    assert(!out.lamp.out && out.lamp.far > 15 && out.lamp.secs > 12 && out.lamp.deep && out.lamp.phase === 'bless'); assert(out.dim.wants && out.dim.light === 0 && out.dim.out && out.dim.deep === false && !out.dim.gone);
    assert(!out.well.foes && out.well.well && out.well.cards.some(c => /Only a drink/.test(c)) && out.well.then < out.well.max && out.well.hp <= out.well.then && out.well.took);
    console.log('ok: between two nights, four swords, five oaths, a lamp and a well');
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
