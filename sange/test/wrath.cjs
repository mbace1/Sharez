// node sange/test/wrath.cjs — the second half of each boss. The last swordsman wears the masks you
// walked past, one after another; every one of them shows you where before it hurts; the oni's ground
// is gone through, not run from; the dragon brings the storm down and comes back a second time.
const assert = require('node:assert/strict');
const { launch, open } = require('./kit.cjs');
const SEAM = `window.R = { run, held, wrath, omens, quakes, crescents, offers, giftOf, take, reward, chooseRoad, takeCard, enterStage, get panel(){ return panel; }, get dragon(){ return dragon; } };
window.dice = a => { Math.random = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };          // from the first frame of a case, not from when the page came up
window.P = () => __sange.s.players[0];
window.rest = () => { const S = __sange.s; for (const e of [...S.enemies]) if (e !== R.run.marked) { e.remove(); S.enemies.splice(S.enemies.indexOf(e), 1); } };
window.boss = (stage, host, left = {}) => { const S = __sange.s; for (const e of [...S.enemies]) e.remove(); S.enemies.length = 0; R.run.stage = stage; R.run.left = left; R.enterStage({ type: 'boss', host, view: 0, mask: '' }); tick(140, 1000 / 30, () => { P().hp = 5; P().mercy = 1; R.run.adds = 1e9; rest(); }); const e = R.run.marked; if (e) { e.state = 'fight'; e.fade = 0; } return e; };
window.face = (d) => { const e = R.run.marked, q = P(); q.pos.set(0, 0, 0); q.yaw = 0; e.pos.set(0, 0, d); e.yaw = Math.PI; q.vel && q.vel.set(0, 0, 0); };`;
const start = async b => { const p = await open(b, { w: 480, h: 270, query: '?seed=ASH7&skip&graphics=compatible', seed: 'WRATH', seam: SEAM }); await p.keyboard.press('Enter'); await p.evaluate(() => tick(20)); return p; };

// who was walked past, who forgives, and what is left of him when they are gone
const story = async b => {
  const p = await start(b), out = {};
  out.passed = await p.evaluate(() => { rest(); __sange.s.enemies.length = 0; R.run.queue = []; R.run.stage = 1; R.run.left = {}; R.chooseRoad(); tick(6); const cards = R.panel.cards.map(c => c.mask); R.takeCard(0); tick(4); return [cards, { ...R.run.left }]; });
  out.forgiven = await p.evaluate(() => { R.run.left = { fox: 2, crow: 1 }; R.take(R.giftOf('fox', 'cut')); return { ...R.run.left }; });
  out.worn = await p.evaluate(() => { const e = boss(11, 'master', { crane: 1, crow: 3, fox: 2, deer: 1 }), seen = [], log = []; let n = 0, was = '';
    while (!e.woke && n++ < 2400) { tick(1, 1000 / 30, () => { P().hp = 5; P().mercy = 1; R.run.adds = 1e9; rest(); }); const now = R.wrath.now; if (now !== was) { if (now) seen.push(now); else log.push(+(e.hp / e.maxHp).toFixed(2), +e.stagger.toFixed(1)); was = now; } if (now && R.wrath.t < 1.2) e.hp = R.wrath.floor(R.wrath.i) - .1; }
    return { ids: R.wrath.ids, seen, log, woke: e.woke, half: R.run.half, mask: e.mask || '', dead: e.dead, shed: R.wrath.shed.length, bar: document.querySelectorAll('#bossCuts b').length }; });
  out.dry = await p.evaluate(() => { boss(11, 'master', { deer: 1 }); R.wrath.drink = 2; R.wrath.clear(); const e = boss(11, 'master', { fox: 1 }); return [R.wrath.drink, e.hp <= e.maxHp]; });
  out.bare = await p.evaluate(() => { const e = boss(11, 'master', {}); return [R.wrath.e === null, e.hp === e.maxHp, document.querySelectorAll('#bossCuts b').length]; });
  assert.deepEqual(p.errors, []); await p.close(); return out;
};
// each of them: how long it is on the ground before it can hurt, what it does to somebody who stands there, and to somebody who does not
const masks = async (b, ids) => {
  const p = await start(b), out = {};
  for (const id of ids) out[id] = await p.evaluate(id => { const go = away => { dice(7); const e = boss(11, 'master', { [id]: 1 }), q = P(); let n = 0; while (!R.wrath.now && n++ < 200) tick(1, 1000 / 30, () => { q.hp = 5; q.mercy = 1; e.cd = 9; e.atk = null; rest(); }); face(4); tick(3, 1000 / 30, () => { q.mercy = 1; e.cd = 9; }); e.stagger = e.showT = e.hid = R.wrath.drink = R.omens.length = 0; e.fade = 0; for (const c of R.crescents) c.t = 9; /* what he threw before we were ready */ e.plan.length = 0; q.cold = 1; const hp0 = e.hp = e.maxHp * .8;
        let began = false, warned = -1, hurt = -1, cold = -1; for (let i = 0; i < 90; i++) { q.mercy = 0; q.stagger = 0; const was = q.hp, y0 = q.pos.x; tick(1, 1000 / 30, () => { e.cd = 9; e.atk = null; R.run.adds = 1e9; rest(); if (!away) q.pos.set(0, 0, 0); else if (warned >= 0) { const a = Math.min(4.4, (i - warned) * .05); id === 'crane' ? q.pos.set(0, 0, -(i - warned) * .16) : q.pos.set(4 * Math.sin(a), 0, 4 - 4 * Math.cos(a)); } /* round him, at a run */ R.wrath.t = Math.max(R.wrath.t, 2); if (!began) { R.wrath.t = 0; e.plan.length = 0; e.showT = e.stagger = e.evT = 0; } });
          began ||= e.showT > 0 || e.hid > 0; if (warned < 0 && (R.omens.some(o => o.t >= 0) || R.wrath.drink > 0)) warned = i; if (hurt < 0 && q.hp < was) { hurt = i; q.hp = 5; } if (cold < 0 && q.cold < 1) cold = i; if (id === 'deer' && away && i === 25) e.hp -= 3; }
        return { warned, hurt, cold, more: +(e.hp - hp0).toFixed(1), stag: e.stagger }; }; return [go(false), go(true)]; }, id);
  assert.deepEqual(p.errors, []); await p.close(); return out;
};
const beasts = async b => {
  const p = await start(b), out = {};
  out.oni = await p.evaluate(() => { const go = (hp, how) => { dice(7); const e = boss(3, 'oni'), q = P(); e.hp = e.maxHp * hp; tick(2, 1000 / 30, () => { q.hp = 5; q.mercy = 1; e.cd = 9; }); face(6.5); e.atk = null; e.stagger = 0; e.attack('smash'); let n = 0, rings = 0, hurt = 0, met = 0; q.hp = 5;
      while (n++ < 130) { q.mercy = 0; const was = q.hp; tick(1, 1000 / 30, () => { e.cd = 9; if (e.atk && e.atk.type !== 'smash') e.atk = null; rest(); R.run.adds = 1e9; const w = R.quakes.list[0]; q.stagger = 0; if (!w || how !== 'dodge') q.pos.set(0, 0, 0); if (w) { const gap = Math.hypot(q.pos.x - w.x, q.pos.z - w.z) - w.r; if (how === 'dodge' && gap < .8 && gap > 0 && q.evT <= 0) q.evT = .3; if (how === 'parry' && gap < .75 && gap > 0) { q.parryT = 0; q.guarding = true; q.yaw = 0; } } }); rings = Math.max(rings, R.quakes.list.length); if (q.hp < was) hurt++; if (R.quakes.list.length === 0 && rings) met = 1; }
      return [rings, hurt]; }; return { first: go(1, 'stand'), stand: go(.5, 'stand'), dodge: go(.5, 'dodge'), parry: go(.5, 'parry') }; });
  out.dragon = await p.evaluate(() => { const go = hp => { dice(7); boss(7, 'dragon'); const D = R.dragon; D.hp = D.maxHp * hp; let bolts = 0, dives = 0, was = '', legs = 0, first = -1, hurt = -1, n = 0; D.setState('circle'); const seen = new Set(); while (n++ < 700 && dives < 3) { P().mercy = 1; P().hp = 5; tick(1, 1000 / 30, () => { R.run.adds = 1e9; rest(); }); for (const o of R.omens) if (!seen.has(o)) { seen.add(o); bolts++; } const s = D.state + (D.state === 'swoop' ? (D.again ? 2 : 1) : ''); if (s !== was) { if (s === 'swoop2') legs++; if (/swoop/.test(s)) dives++; was = s; } if (D.state === 'rest') D.setState('circle'); } return { storm: !!D.storm, bolts, again: legs }; }; return { calm: go(1), storm: go(.5) }; });
  assert.deepEqual(p.errors, []); await p.close(); return out;
};
(async () => {
  const b = await launch(); try {
    const [s, m, k, g] = await Promise.all([story(b), masks(b, ['fox', 'tiger', 'crane']), masks(b, ['hare', 'crow', 'deer']), beasts(b)]); if (process.env.SHOW) console.log(JSON.stringify({ s, m, k, g }, null, 1)); const a = { ...m, ...k };
    const [cards, left] = s.passed; if (cards.filter(Boolean).length === 2 && cards[0] !== cards[1]) assert.deepEqual(left, { [cards[1]]: 1 }, 'the one you did not go to remembers'); assert.deepEqual(s.dry, [0, true], 'the next one does not go on drinking for the last'); assert.deepEqual(s.forgiven, { crow: 1 }, 'take something from it and it forgives you');
    assert.deepEqual(s.worn.ids, ['crow', 'fox', 'crane'], 'the three who mind the most'); assert.deepEqual(s.worn.seen, ['crow', 'fox', 'crane'], 'one after another'); assert.ok(s.worn.log.filter((v, i) => i % 2).every(v => v > 1.4), `each breaking gives you a moment: ${s.worn.log}`); assert.ok(s.worn.woke && s.worn.half && !s.worn.mask && !s.worn.dead && s.worn.shed === 3 && s.worn.bar === 3, JSON.stringify(s.worn)); assert.deepEqual(s.bare, [true, true, 0], 'nobody was left behind, so he is only himself');
    for (const id of ['fox', 'tiger', 'hare', 'crow']) { const [stand, away] = a[id]; assert.ok(stand.warned >= 0 && stand.hurt - stand.warned >= 23, `${id}: seen for ${(stand.hurt - stand.warned) / 30} s before it hurts`); assert.equal(away.hurt, -1, `${id}: nobody there, nobody hurt`); }
    assert.ok(a.crane[0].cold - a.crane[0].warned > 30 && a.crane[0].hurt < 0, 'the crane slows, and takes nothing'); assert.equal(a.crane[1].cold, -1, 'step out of the ring and it is only snow'); assert.ok(a.deer[0].more > 8 && a.deer[1].more < 6 && a.deer[1].more > -3.1, `the deer gives it back until somebody hits him: ${a.deer.map(q => q.more)}`);
    assert.deepEqual(g.oni, { first: [0, 0], stand: [1, 1], dodge: [1, 0], parry: [1, 0] }, JSON.stringify(g.oni)); assert.ok(!g.dragon.calm.storm && !g.dragon.calm.bolts && !g.dragon.calm.again, JSON.stringify(g.dragon.calm)); assert.ok(g.dragon.storm.storm && g.dragon.storm.bolts >= 4 && g.dragon.storm.again >= 1, JSON.stringify(g.dragon.storm));
    console.log('wrath: three masks, six ways to be sorry, the ground, and the storm');
  } finally { await b.close(); }
})().catch(e => { console.error(e.message.slice(0, 1500)); process.exit(1); });
