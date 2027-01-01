// What the masks do, set up by hand: a spirit goes into whoever is touched, leaves a dead body for the next one,
// and two of them in one body come out again. And last night: you are standing where you fell.
//   NODE_PATH=$(npm root -g) node sange/test/spirits.cjs
const { launch, open } = require('./kit.cjs'), assert = require('node:assert');
const SEAM = `
window.R = { start, dawn() { won = true; run.phase = 'over'; gameOver(); },  SPAWN, run, V3, spirits, die, wound, take, giftOf, lvl, omens, spawnPast, reward, enterStage, gameOver, turned, kiaiBurst, clear() { for (const e of [...enemies]) e.remove(); enemies.length = 0; run.queue.length = 0; run.queue.push('zombie'); run.pulse = 1e9; run.t = 0; }, bare() { for (const k of Object.keys(held)) delete held[k]; spirits.sap = 0; }, get past() { return PAST; }, held };
window.scene1 = foes => { R.clear(); const q = players[0]; q.pos.set(0, 0, 0); q.atk = null; q.chain = 0; q.chainT = 9; q.stagger = 0; q.hp = 5; q.mercy = 0; q.buffer = null; q.acts.length = 0; tick(20, 1000 / 60); q.pos.set(0, 0, 0); q.yaw = 0; q.kv.set(0, 0, 0);
  return foes.map(([kind, side, on, o = {}]) => { const e = R.SPAWN[kind](side, on); e.state = 'fight'; e.riseT = 0; e.fade = 0; e.pup.veil = 0; e.pos.set(side, 0, on); e.yaw = Math.atan2(-side, -on); e.hp = e.maxHp = 9; e.itch = 99; if (!o.thinks) e.ai = dt => { R.spirits.tick(e, dt / (e.cold || 1)); return 0; }; Object.assign(e, { guards: false, guarding: false }, o); return e; }); };
window.until = (f, n = 240) => { for (let i = 0; i < n; i++) { if (f(i)) return i; tick(1, 1000 / 60); } return -1; };
window.kill = e => R.die(e, players[0], e.pos.clone(), new R.V3(0, 0, 1));`;
const rules = async (b) => {
  const p = await open(b, { w: 320, h: 200, query: '?graphics=compatible&seed=SPIRIT', seed: 'SPIRIT', seam: SEAM }); await p.keyboard.press('Enter');
  const o = await p.evaluate(() => {
    tick(30, 1000 / 60); const q = __sange.s.players[0], S = R.spirits, out = {}, sp = e => e.sp ? e.sp.id : '', give = (...l) => { R.bare(); for (const [m, v] of l) R.take(R.giftOf(m, v, R.held)); };
    // 1. a cut with the fox on it: he burns, and it is the burning that hurts him afterwards
    { give(['fox', 'cut']); const [a, far] = scene1([['bandit', 0, 1.4], ['bandit', 0, -6]]); q.acts.push('cut'); until(() => a.sp, 90); const h = a.hp; tick(90, 1000 / 60); out.touch = { sp: sp(a), cut: 9 - h, burnt: +(h - a.hp).toFixed(1), far: sp(far) }; }
    // 2. he falls, and it goes into the nearest one standing, and from him to the next, and no further than it was given to
    { give(['fox', 'cut']); const l = scene1([0, 1, 2, 3].map(i => ['bandit', i * 1.8, 4])); S.touch(l[0], 'cut', q); const trail = [sp(l[0])]; for (let i = 0; i < 3; i++) { kill(l[i]); tick(20, 1000 / 60); trail.push(sp(l[i + 1])); } out.hop = trail; }
    // 3. nothing goes into the dead, the far away, or you
    { const [a, c] = scene1([['bandit', 0, 2], ['bandit', 0, 6.5]]); S.enter(a, 'crow', q, 1, 2); S.enter(q, 'crow', q, 1, 2); kill(a); tick(20, 1000 / 60); S.enter(a, 'fox', q, 1); out.not = [sp(a), sp(c), sp(q)]; }
    // 4. one on each move, and the last one to be given is the one that stays
    { give(['fox', 'cut'], ['crane', 'cut'], ['crane', 'sweep']); out.one = Object.keys(R.held).filter(k => k.includes(':')).sort(); }
    // 5. any two in one body: they come out, he and whoever is beside him have it, whoever is far does not
    out.pairs = {}; { const M = ['fox', 'tiger', 'crane', 'hare', 'crow', 'deer']; R.bare(); for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) { const [a, c, d] = scene1([['bandit', 0, 3, { hp: 30 }], ['bandit', 1.6, 3, { hp: 30 }], ['zombie', 0, -9, { hp: 30 }]]); for (const e of [a, c, d]) e.hp = 30; S.enter(a, M[i], q, 1); S.enter(a, M[j], q, 1); tick(24, 1000 / 60); out.pairs[M[i] + '+' + M[j]] = [30 - a.hp, 30 - c.hp, 30 - d.hp].map(x => +x.toFixed(1)); } }
    out.kept = JSON.parse(localStorage.getItem('sange-pairs') || '[]').length;
    // 6. each of them has a move it is at home on
    const own = out.own = {};
    { give(['fox', 'sweep']); const l = scene1([0, 1, 2, 3].map(i => ['bandit', Math.cos(i * 1.57) * (i ? 1.8 : 0), 4 + Math.sin(i * 1.57) * (i ? 1.8 : 0)])); S.touch(l[0], 'sweep', q); kill(l[0]); tick(20, 1000 / 60); own.fox = l.slice(1).map(sp); }
    { give(['tiger', 'kiai']); const l = scene1([['bandit', 0, 1.6], ['bandit', 1.5, 1.2]]); for (const e of l) S.touch(e, 'kiai', q); tick(40, 1000 / 60); own.tiger = l.map(e => 9 - e.hp); }
    { give(['crane', 'parry']); const [a] = scene1([['bandit', 0, 1.4]]); S.touch(a, 'parry', q); own.crane = [+a.stagger.toFixed(1), +a.cold.toFixed(2)]; }
    { give(['hare', 'cut']); const [a] = scene1([['bandit', 0, 1.4]]); a.hp = 30; q.acts.push('cut'); until(() => a.sp, 90); const h = a.hp; tick(40, 1000 / 60); own.hare = { after: +(h - a.hp).toFixed(1) }; let flew = 0; for (let i = 0; i < 200; i++) { if (!q.atk && !q.buffer && !q.acts.length) q.acts.push('cut'); tick(1, 1000 / 60); flew = Math.max(flew, __sange.s.crescents ? __sange.s.crescents.length : 0); } own.hare.flew = flew; }
    { give(['crow', 'dodge']); const [a, c] = scene1([['bandit', 0, 2, { hp: 30 }], ['bandit', 3, 2, { hp: 30 }]]); S.enter(a, 'crow', q, 2); for (const e of [a, c]) { e.hp = 30; R.wound(e, 1, q, { mid: e.pos.clone(), dirv: new R.V3(), push: 0 }); } own.crow = [30 - a.hp, 30 - c.hp]; }
    { give(['deer', 'thrust']); const [a] = scene1([['bandit', 0, 1.6]]); q.ki = 0; q.hp = 3; S.touch(a, 'thrust', q); S.sap = 18; kill(a); own.deer = [q.ki > 0, q.hp]; }
    // 7. it does not stay for ever
    { R.bare(); const [a] = scene1([['bandit', 0, 5]]); S.enter(a, 'crane', q, 2); const c = a.cold; for (let n = 0; n < 600 && sp(a); n++) tick(1, 1000 / 60); /* six seconds of the night's own, and the first blow at you slows the night down */ out.leaves = [+c.toFixed(2), sp(a), a.cold]; }
    // 8. somebody who has what you had. What comes from outside is on the ground a second before, and it does not care who else is there
    const his = out.his = {}, meet = id => { scene1([]); const e = R.spawnPast([id + ':cut']); Object.assign(e, { state: 'fight', riseT: 0, fade: 0, ai: () => 0, guards: false }); e.pup.veil = 0; e.pos.set(0, 0, 1.5); e.yaw = Math.PI; q.hp = 5; q.mercy = 0; q.ki = 50; e.hp = 5; return e; };
    const swing = (e, away) => { e.choose(1.5); const n = R.omens.length; if (away) { q.pos.set(-7, 0, -7); e.atk = null; } until(() => q.hp < 5 || !R.omens.length && !e.atk, 200); return n; };
    for (const id of ['fox', 'tiger']) { const e = meet(id); his[id] = [swing(e, true), q.hp]; const f = meet(id); f.choose(1.5); f.atk = null; q.pos.set(0, 0, 0); let t = until(() => q.hp < 5, 200); his[id].push(q.hp, +(t / 60).toFixed(1)); }
    for (const id of ['crane', 'crow', 'deer']) { const e = meet(id); swing(e); his[id] = [q.hp, +q.cold.toFixed(1), Math.round(q.ki), e.hp]; tick(170, 1000 / 60); his[id].push(q.cold); }
    return out;
  });
  assert.deepEqual(p.errors, []); await p.close(); return o;
};
// two nights running, in one browser
const nights = async (b) => {
  const past = { fell: { at: 1, gifts: ['crow:cut', 'fox:sweep'] }, dawn: null, waits: 'crow' }, out = {};
  const go = async (query, was) => { const p = await open(b, { w: 320, h: 200, query: '?graphics=compatible' + query, seed: 'NIGHTS', seam: SEAM }); await p.evaluate(v => { Object.assign(R.past, v); }, was); await p.keyboard.press('Enter'); return p; };
  const one = await go('', past);
  Object.assign(out, await one.evaluate(() => {
    const out = {}, q = __sange.s.players[0], keep = () => { q.hp = 5; q.mercy = 9; }; tick(10); out.first = R.run.road.mask; R.reward(); out.waited = document.querySelector('#boonHead').innerText; __sange.s.panel = null;
    R.run.stage = 1; R.enterStage({ type: 'rout', host: 'bandits', view: 0, mask: 'fox' }); for (let i = 0; i < 40 && !R.run.past; i++) tick(15, 1000 / 30, keep);
    const e = R.run.past; out.past = e && { kind: e.kind, name: e.name, gifts: e.gifts, hue: !!e.hue0 }; e.state = 'fight'; e.riseT = 0; kill(e); tick(5, 1000 / 30, keep); R.reward(); out.back = [...document.querySelectorAll('#boonList .gift')].map(x => x.innerText.split('\n')[0]); return out;
  }));
  await one.keyboard.press('Digit1'); await one.evaluate(() => { tick(40); }); if (!(out.took = await one.evaluate(() => Object.keys(R.held)))[0]) { await one.keyboard.press('Digit1'); await one.evaluate(() => tick(10)); out.took = await one.evaluate(() => Object.keys(R.held)); }
  Object.assign(out, await one.evaluate(() => { R.run.phase = 'fight'; const q = __sange.s.players[0]; q.mercy = 0; R.die(q, { pos: q.pos.clone() }, q.pos.clone(), new R.V3(0, 0, 1)); tick(160); return { mode: __sange.s.mode, left: JSON.parse(localStorage.getItem('sange-past')), says: document.querySelector('#overMask').innerText }; }));
  // and the tree lends you a petal for it: one more each night you fall, three at the most, and none on a night somebody typed or after a dawn
  Object.assign(out, { lent: await one.evaluate(() => { const got = [], lent = () => [__sange.s.players[0].hp, R.run.lent], fall = () => { const q = __sange.s.players[0]; q.mercy = 0; R.die(q, { pos: q.pos.clone() }, q.pos.clone(), new R.V3(0, 0, 1)); tick(160); }, says = document.querySelector('#overLent').innerText;
    const begin = () => { R.start(null, 'horde'); tick(20); if (R.run.camp) { __sange.s.panel.cards[0].go(); tick(200, 1000 / 30); } };          // every night but the first begins under the tree: out by the gate
    for (let i = 0; i < 4; i++) { begin(); got.push(lent()); if (i < 3) fall(); } R.dawn(); const dawn = [document.querySelector('#overLent').innerText, JSON.parse(localStorage.getItem('sange-night')).lost]; R.start(null, 'horde'); got.push(lent()); return { got, says, dawn }; }) });
  assert.deepEqual(one.errors, []); await one.close();
  // a seed that somebody typed is the same night for everybody
  const typed = await go('&seed=ASH7', past); out.typed = await typed.evaluate(() => { tick(5); return [R.run.ghost, R.run.waits, R.run.lent, __sange.s.players[0].hp]; }); assert.deepEqual(typed.errors, []); await typed.close(); return out;
};
(async () => {
  const b = await launch(), [o, n] = await Promise.all([rules(b), nights(b)]); for (const [k, v] of Object.entries({ ...o, ...n })) console.log(k.padEnd(8), JSON.stringify(v));
  assert(o.touch.sp === 'fox' && o.touch.cut >= 1 && o.touch.burnt >= 1 && !o.touch.far, 'whoever is touched burns, and nobody else');
  assert.deepEqual(o.hop, ['fox', 'fox', 'fox', ''], 'it leaves a dead body for the next one, twice and then it is spent'); assert.deepEqual(o.not, ['', '', ''], 'not into the dead, the far away or you');
  assert.deepEqual(o.one, ['crane:cut', 'crane:sweep'], 'one spirit to a move');
  for (const [k, [a, c, d]] of Object.entries(o.pairs)) assert(a >= 2 && c >= 2 && (k.includes('tiger') ? d <= 2 : d === 0), `${k}: ${[a, c, d]}`); assert.equal(o.kept, 15, 'and the book keeps all fifteen');
  assert.deepEqual(o.own.fox, ['fox', 'fox', 'fox'], 'the fox: to everybody near him'); assert(o.own.tiger.every(x => x >= 2), 'the tiger: down on each of them'); assert(o.own.crane[0] >= 2 && o.own.crane[1] < 1, 'the crane: he stands where he is'); assert(o.own.hare.after >= 1 && o.own.hare.flew >= 1, 'the hare: the cut comes again, and the third one leaves the blade'); assert.deepEqual(o.own.crow, [3, 1], 'the crow: everything hurts him more'); assert(o.own.deer[0] && o.own.deer[1] === 4, 'the deer: something of it comes back to you');
  assert(o.leaves[0] < 1 && o.leaves[1] === '' && o.leaves[2] === 1, 'it does not stay for ever');
  for (const id of ['fox', 'tiger']) { const [n, away, stood, t] = o.his[id]; assert(n === 1 && away === 5 && stood === 4 && t > .85 && t < 1.2, `his ${id}: drawn on the ground for a second, and it is only there`); }
  assert(o.his.crane[0] < 5 && o.his.crane[1] === .6 && o.his.crane[4] === 1, 'his crane: you are slow, for a while'); assert(o.his.crow[0] < 5 && o.his.crow[2] === 0, 'his crow: the breath goes out of you'); assert(o.his.deer[0] < 5 && o.his.deer[3] === 8, 'his deer: it does him good');
  assert.equal(n.first, 'crow'); assert.match(n.waited, /waited for you/i); assert(n.past && n.past.kind === 'past' && n.past.hue && n.past.gifts.length === 2, 'you are standing where you fell'); assert.equal(n.back.length, 2, 'and what he had can be had back');
  assert(n.took.length === 1 && n.mode === 'over' && n.left.fell.at === 1 && n.left.fell.gifts.length === 1 && n.left.waits === n.took[0].split(':')[0] && /waiting/.test(n.says), 'and this night is left for the next'); assert.deepEqual(n.typed, [null, '', 0, 5], 'a typed seed is the same night for everybody');
  assert.deepEqual(n.lent.got, [[6, 1], [7, 2], [8, 3], [8, 3], [5, 0]], 'a petal for every night you fell'); assert(/one petal more/.test(n.lent.says) && n.lent.dawn[0] === '' && n.lent.dawn[1] === 0, 'and dawn takes them back: ' + JSON.stringify(n.lent));
  console.log('ok: the spirits hold'); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
