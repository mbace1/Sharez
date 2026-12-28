// node sange/test/keep.cjs — what is left when a night is over, in the browser.
// The rules of it are in run.mjs; here is whether they happen: that a soul in your hand is a soul at home,
// that a stone takes and turns and its two sides do what is written on them, that a sword learns, that a
// charm is worn and works, that a darker night is darker, and that a typed seed knows nothing about any of it.
const assert = require('node:assert/strict');
const { launch, open } = require('./kit.cjs');
const SEAM = `window.K = { V3, get run(){ return run; }, get enemies(){ return enemies; }, get players(){ return players; }, get folk(){ return folk; }, offers, souls, get panel(){ return panel; }, get night(){ return NIGHT; }, held, start, enterStage, reward, wound, worn, turned, blow, harm, power, strikeCap: () => strikeCap(), petalsMax: () => petalsMax(), gainKi, spawnMarked, SPAWN, wield, gameOver, root, deed, die, reach: () => palms()[0].r, card: () => document.querySelector('#boonList .on')?.innerText || '', goal: () => document.querySelector('#goal').textContent,
  alone(){ for (const e of [...enemies]) e.remove(); enemies.length = 0; run.queue.length = 0; run.queue.push('zombie'); run.pulse = 1e9; },
  ready(q = players[0]){ Object.assign(q, { atk: null, stagger: 0, sheath: false, sheathed: false, buffer: null, chainT: 9, ki: 0, evCD: 0, evT: 0, riposteT: 0, afterT: 0, guarding: false, state: 'fight', mercy: 0, hp: petalsMax(), dead: false, down: false }); q.pos.set(0, 0, 0); q.yaw = 0; return q; },
  foe(kind, x, z, hp = 9){ const e = kind === 'marked' ? spawnMarked('x', hp) : SPAWN[kind](x, z); Object.assign(e, { state: 'fight', riseT: 0, fade: 0, hp, maxHp: hp, ai() {}, openT: 0, guards: false }); e.pos.set(x, 0, z); return e; } };`;
const FULL = { nights: 9, wins: 2, lost: 0, plant: 1, seen: 18, told: 99, lit: 0, by: 'oni' };
(async () => {
  const b = await launch(), out = {};
  try {
    // ---- under the tree, with the keys
    const camp = async () => {
      const p = await open(b, { w: 480, h: 300, query: '?graphics=compatible', seed: 'KEEP', seam: SEAM }); await p.keyboard.press('Enter'); const run = f => p.evaluate(f), key = async (c, n = 60) => { await p.keyboard.down(c); await p.evaluate(() => tick(3)); await p.keyboard.up(c); await p.evaluate(n => tick(n), n); };
      // what they leave, in the hand
      out.hand = await run(() => { tick(80); const q = K.players[0], n = () => K.run.souls; q.mercy = 99; for (let i = 0; i < 3; i++) K.souls.leave(q.pos.x + .5, q.pos.z + .4, 1, 2, 0); const was = n(); tick(150, 1000 / 60, () => { q.mercy = 9; }); return { was, now: n() }; });
      out.home = await run(() => { K.run.souls = 57.4; K.gameOver(); return { souls: K.night.souls, saved: JSON.parse(localStorage.getItem('sange-night')).souls, says: document.querySelector('#overLent .home')?.textContent }; });
      out.stones = await run(() => { const r = {}; for (const nights of [1, 2, 3, 9]) { Object.assign(K.night, { nights }); K.start(null, 'horde'); r[nights] = K.panel.cards.filter(c => c.root).length; } return r; });
      await p.evaluate(f => { Object.assign(K.night, f, { souls: 230, roots: {}, deeds: {}, worn: { fox: 4, hare: 2 }, across: 1, self: 0, dawns: { first: 0 }, lamp: 'out' }); K.start(null, 'horde'); tick(60); }, FULL);
      const stand = (what, off = 1.4) => p.evaluate(([what, off]) => { const i = K.panel.cards.findIndex(c => typeof what === 'string' ? c.k === what || c.root && c.root.id === what || c[what] : 0), o = K.offers.all.find(o => o.i === i), q = K.players[0]; q.pos.set(o.x + Math.sin(o.yaw) * off * (o.g && K.panel.cards[i].root ? .8 : 0), 0, o.z + off); q.yaw = Math.atan2(o.x - q.pos.x, o.z - q.pos.z); q.atk = null; q.kv.set(0, 0, 0); tick(24); return K.card(); }, [what, off]);
      out.stone = await stand('life', 1.1); const petals = await run(() => K.petalsMax()); await key('KeyJ'); out.gave = await run(() => ({ kept: K.night.roots.life, souls: K.night.souls, petals: K.petalsMax(), hp: K.players[0].hp, goal: K.goal(), tree: +K.run.sap.much.toFixed(3) })); out.gave.was = petals;
      await key('KeyK'); out.turned = await run(() => ({ kept: K.night.roots.life, petals: K.petalsMax(), rise: K.root('rise') })); await key('KeyK'); await key('KeyJ'); await key('KeyJ'); out.short = await run(() => ({ kept: K.night.roots.life, souls: K.night.souls }));
      out.charm = await stand('charm'); await key('KeyJ'); out.wears = await run(() => ({ charm: K.run.charm, saved: K.night.charm })); await key('KeyK'); await key('KeyK'); out.third = await run(() => K.card()); await key('KeyJ'); out.waits = await run(() => { const c = K.panel.cards[0]; return { charm: K.run.charm, gate: c.desc, all: K.panel.cards.find(c => c.charm) && K.night.worn }; });
      out.dark = await stand('暗'); await key('KeyJ'); await key('KeyJ'); out.darker = await run(() => ({ dark: K.run.dark, kept: K.night.dark })); await key('KeyK'); out.lighter = await run(() => K.run.dark);
      out.her = await run(() => { const q = K.players[0], w = K.folk[1], said = []; q.pos.set(w.pos.x + 1.2, 0, w.pos.z + 1.2); for (let i = 0; i < 700; i++) { tick(1); const s = document.querySelector('#boonHead q')?.textContent; if (s && said.at(-1) !== s) said.push(s); } return { said, lit: K.night.lit, lamp: K.night.lamp, name: document.querySelector('#boonHead i')?.textContent }; });
      // the sword, once it has learned something
      await run(() => { K.night.deeds = { long2: 12 }; K.start(null, 'horde'); tick(60); }); out.steel = await stand('長'); await key('KeyK'); out.face = await run(() => ({ card: K.card(), face: K.night.face, sword: K.players[0].sword.id })); await key('KeyJ'); out.took = await run(() => ({ sword: K.players[0].sword.id, saved: K.night.swords[0], stands: K.offers.all.filter(o => o.sword).length })); out.not = await stand('短');
      out.off = await run(() => { K.panel.cards[0].go(K.players[0]); tick(260); return { phase: K.run.phase, road: K.run.road.mask, sword: K.players[0].sword.id, sap: K.run.sap, souls: K.run.souls }; });
      assert.deepEqual(p.errors, []); await p.close();
    };
    // ---- and what each of them does
    const does = async () => {
      const p = await open(b, { w: 200, h: 140, query: '?graphics=compatible', seed: 'KEEP', seam: SEAM }); await p.keyboard.press('Enter');
      out.roots = await p.evaluate(f => { const r = {}; tick(60); Object.assign(K.night, f); const q = K.players[0], N = K.night, both = (id, side, fn) => { N.roots = {}; const a = fn(); N.roots = { [id]: [2, side] }; const b = fn(); N.roots = {}; return [a, b]; };
        r.bloom = both('life', 0, K.petalsMax);
        r.rise = both('life', 1, () => { K.alone(); K.ready(); K.run.phase = 'fight'; q.risen = false; q.hp = 1; K.harm(q, 'cut', new K.V3(0, 0, 2), 1); const v = [q.dead, q.hp]; return v; });
        return r; }, FULL);
      // a new night for the rest: the one before ended there
      Object.assign(out.roots, await p.evaluate(f => { const r = {}; Object.assign(K.night, f, { roots: {} }); K.start(null, 'horde'); K.panel.cards[0].go(K.players[0]); tick(260); const N = K.night, both = (id, side, fn) => { N.roots = {}; const a = fn(K.players[0]); N.roots = { [id]: [2, side] }; const b = fn(K.players[0]); N.roots = {}; return [a, b]; };
        r.again = both('life', 1, q => { K.alone(); K.ready(); q.risen = true; return K.root('rise'); });
        r.close = both('air', 1, q => { K.alone(); K.ready(); const e = K.foe('bandit', 0, 1.3); e.atk = { spec: { heavy: 0, hurt: 1 }, type: 'cut' }; q.evT = .2; K.blow(e, e.atk, q); e.atk = null; return +q.ki.toFixed(1); });
        r.light = both('step', 0, q => { K.ready(); q.evade('back', 0, -1); return +q.evCD.toFixed(3); });
        r.after = both('step', 1, q => { K.ready(); q.evade('back', 0, -1); tick(30); return K.power(q, { type: 'cut', ch: 0 }); });
        r.weigh = both('steel', 0, q => { K.alone(); K.ready(); const m = K.foe('marked', 0, 2, 40), was = m.poise; K.wound(m, 1, q, { mid: new K.V3(), dirv: new K.V3(0, 0, 1), a: { type: 'cut', ch: 0 } }); return +(was - m.poise).toFixed(2); });
        const turns = (q, t) => { K.ready(); q.guarding = true; q.guardP = 1; q.parryT = t; K.turned(q, new K.V3(0, 0, 1.5), null); return q.riposteT > 0; }; r.sure = both('palm', 0, q => { let v = 0; for (let t = .02; t < .6; t += .01) if (turns(q, t)) v = +t.toFixed(2); return v; });
        r.far = both('palm', 1, () => +K.reach().toFixed(1));
        r.drawn = both('air', 0, q => { q.ki = 0; K.enterStage({ type: 'rout', host: 'gate', view: 0, mask: 'fox' }); return q.ki; });
        r.smith = both('luck', 1, () => { K.start(null, 'horde'); K.panel.cards[0].go(K.players[0]); return Object.values(K.held).reduce((a, b) => a + b, 0); });
        return r; }, FULL));
      out.forms = await p.evaluate(f => { const r = {}; Object.assign(K.night, f, { roots: {}, deeds: { first2: 1, long2: 12, short2: 25, blunt2: 12 } }); K.start(null, 'horde'); K.panel.cards[0].go(K.players[0]); tick(260); const q = K.players[0], blow = a => ({ mid: new K.V3(), dirv: new K.V3(0, 0, 1), a });
        // unhurried: it goes home by itself, and comes out harder
        K.alone(); K.wield(q, 'first2'); K.ready(); const quiet = K.foe('bandit', 6, 6); tick(100); const home = q.sheath; K.wield(q, 'first'); K.ready(); tick(100); r.first = [q.sheath, home, K.power(q, { type: 'cut', ch: 0, iai: true })]; K.wield(q, 'first2'); r.first.push(K.power(q, { type: 'cut', ch: 0, iai: true }));
        // all the way round: somebody behind him
        r.long = ['long', 'long2'].map(id => { K.alone(); K.wield(q, id); K.ready(); const e = K.foe('zombie', 0, -1.7); q.attack('sweep', { yaw: 0, step: 0 }); tick(50); return e.hp; });
        r.short = ['short', 'short2'].map(id => { K.alone(); K.wield(q, id); K.ready(); const e = K.foe('bandit', 0, 1.4); q.guarding = true; q.guardP = 1; q.parryT = .02; K.turned(q, e.pos, e); return e.hp; });
        r.blunt = ['blunt', 'blunt2'].map(id => { K.alone(); K.wield(q, id); K.ready(); const e = K.foe('oni', 0, 1.4, 40), o = K.foe('bandit', 1.6, 2.2); e.openT = 2; q.attack('cut', { yaw: 0, step: 0 }); let open = false; tick(110, 1000 / 60, () => { open ||= o.openT > 0; }); return open; });
        // and how it learns
        K.night.deeds = {}; K.alone(); K.wield(q, 'long'); K.ready(); for (const x of [-.8, 0, .8]) K.foe('zombie', x, 1.5); q.attack('sweep', { yaw: 0, step: 0 }); tick(60); const three = K.night.deeds.long2 || 0; K.wield(q, 'first'); K.deed(q, 'three'); K.deed(q, 'gate'); r.deeds = { three, all: { ...K.night.deeds } }; K.wield(q, 'long2'); r.early = q.sword.id; return r; }, FULL);
      out.charms = await p.evaluate(f => { const r = {}; Object.assign(K.night, f, { roots: {}, across: 1, self: 1, worn: { crane: 4 } }); const go = (charm, dark = 0) => { Object.assign(K.night, { charm, dark, dawns: { first: 8 } }); K.start(null, 'horde'); const mask = K.panel.cards[0].desc; K.panel.cards[0].go(K.players[0]); tick(260); return mask; }, q = () => K.players[0];
        const wind = () => { K.alone(); const e = K.foe('bandit', 0, 5); e.quick = 1; e.attack('cut'); return +e.atk.dw.toFixed(3); };
        go(''); r.plain = { mail: q().mail, wind: wind(), cap: K.strikeCap(), max: K.petalsMax() }; go('straw'); r.straw = q().mail; go('wick'); r.wick = wind(); go('cord'); K.run.souls = 0; K.souls.leave(q().pos.x + .4, q().pos.z + .3, 1, 2, 0); tick(150); r.cord = K.run.souls; r.face = go('by-crane'); r.road = K.run.road.mask; K.alone(); K.run.phase = 'won'; K.reward(); tick(5); r.deep = K.panel && K.panel.cards.map(c => c.desc).join(' / ');
        go('', 8); const m = (K.alone(), K.foe('marked', 0, 2, 40)), was = m.poise; K.wound(m, 1, q(), { mid: new K.V3(), dirv: new K.V3(0, 0, 1), a: { type: 'cut', ch: 0 } }); r.dark = { wind: wind(), cap: K.strikeCap(), max: K.petalsMax(), firm: +(was - m.poise).toFixed(2) }; K.run.souls = 0; K.souls.leave(q().pos.x + .4, q().pos.z + .3, 1, 2, 0); tick(150); r.dark.worth = K.run.souls;
        const stage = K.run.stage; K.run.stage = 7; K.enterStage({ type: 'hunt', host: 'gate', view: 0, mask: 'fox' }); r.named = K.run.trait; K.run.stage = 3; K.enterStage({ type: 'boss', host: 'lord', view: 0, mask: '' }); const keep = () => { q().mercy = 9; q().hp = 5; }; tick(560, 1000 / 60, keep); r.whole = { woke: !!(K.run.marked && K.run.marked.woke), hp: K.run.marked && K.run.marked.hp === K.run.marked.maxHp }; return r; }, FULL);
      assert.deepEqual(p.errors, []); await p.close();
    };
    const typed = async () => { const p = await open(b, { w: 200, h: 140, query: '?graphics=compatible&seed=ASH7', seed: 'KEEP', seam: SEAM }); await p.evaluate(f => Object.assign(K.night, f, { roots: { life: [3, 0], luck: [3, 1], air: [3, 0] }, charm: 'straw', dark: 1, dawns: { first: 3 } }), FULL); await p.keyboard.press('Enter'); out.typed = await p.evaluate(() => { tick(30); const q = K.players[0]; K.deed(q, 'gate'); return { phase: K.run.phase, max: K.petalsMax(), mail: q.mail, ki: q.ki, held: Object.keys(K.held).length, cap: K.strikeCap(), deeds: K.night.deeds || null }; }); assert.deepEqual(p.errors, []); await p.close(); };
    await Promise.all([camp(), does(), typed()]);
    for (const k in out) console.log(k.padEnd(7), JSON.stringify(out[k]));
    assert.deepEqual(out.hand, { was: 0, now: 3 }, 'a soul in the hand'); assert(out.home.souls === 57 && out.home.saved === 57 && /57/.test(out.home.says), 'is a soul at home'); assert.deepEqual(out.stones, { 1: 2, 2: 4, 3: 6, 9: 6 }, 'two stones a night');
    assert(/Another petal/.test(out.stone) && /Give it 60/.test(out.stone) && /Not yet/.test(out.stone)); assert.deepEqual([out.gave.kept, out.gave.souls, out.gave.petals - out.gave.was, out.gave.hp], [[1, 0], 170, 1, out.gave.petals]); assert(out.gave.tree > 0 && /170/.test(out.gave.goal), 'and it grows');
    assert.deepEqual(out.turned, { kept: [1, 1], petals: out.gave.was, rise: 1 }, 'turned over'); assert.deepEqual(out.short, { kept: [2, 0], souls: 10 }, 'and no deeper than you can pay for');
    assert(/broom/.test(out.charm) && out.wears.charm === 'straw' && out.wears.saved === 'straw' && /fox/.test(out.third) && out.waits.charm === 'by-fox' && /The Fox/.test(out.waits.gate) && out.off.road === 'fox', 'one charm, and who gave it waits'); assert(/lanterns lit/.test(out.dark) && out.darker.dark === 1 && out.darker.kept === 1 && out.lighter === 0, 'one step past the last dawn and no further');
    assert(out.her.said.length && out.her.lit === 1 && !out.her.lamp && /lamp/.test(out.her.name), 'she knows the way here'); assert(/Turn it over/.test(out.steel) && /swung wide/.test(out.face.card) && out.face.sword === 'first' && out.took.sword === 'long2' && out.took.saved === 'long2' && out.took.stands === 3 && /Turn twenty-five/.test(out.not), 'a sword that has learned something'); assert(out.off.phase === 'fight' && out.off.sword === 'long2' && !out.off.sap && !out.off.souls);
    const r = out.roots; assert.deepEqual([r.bloom[1] - r.bloom[0], r.rise, r.after[1] - r.after[0], r.smith, r.drawn], [2, [[true, 0], [false, 2]], 1, [0, 2], [0, 45]]); assert(r.close[1] - r.close[0] > 9 && r.light[1] < r.light[0] && r.weigh[1] === r.weigh[0] * 1.4 && r.sure[1] > r.sure[0] && r.far[1] === r.far[0] * 2);
    const f = out.forms; assert.deepEqual(f.first, [false, true, 2, 4], 'it goes home by itself'); assert(f.long[0] === 9 && f.long[1] < 9 && f.short[1] === f.short[0] - 2, JSON.stringify(f)); assert.deepEqual(f.blunt, [false, true]); assert.deepEqual(f.deeds, { three: 1, all: { long2: 1, first2: 1 } }); assert.equal(f.early, 'long', 'not before the deed');
    const c = out.charms, d = c.dark; assert(c.straw === c.plain.mail + 1 && c.wick > c.plain.wind * 1.1 && c.cord === 1.5 && /Crane/.test(c.face) && c.road === 'crane' && /colder/.test(c.deep), 'the charms'); assert(d.wind < c.plain.wind && d.cap === c.plain.cap + 1 && d.max === c.plain.max - 2 && d.firm === 0.75 && d.worth === 3 && ['iron', 'two'].includes(c.named) && c.whole.woke && c.whole.hp, 'and the dark');
    assert.deepEqual(out.typed, { phase: 'fight', max: 5, mail: 0, ki: 0, held: 0, cap: out.typed.cap, deeds: null }, 'a typed seed knows nothing of it');
    console.log('ok: souls come home, six stones take and turn, four swords learn, charms are worn, and it can be darker');
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
