// What two can do that one cannot. Two swords in one body before it has felt the first; two voices in one breath.
//   NODE_PATH=$(npm root -g) node sange/test/pair.cjs        SHOW=dir takes a picture of both
const { launch, open } = require('./kit.cjs'), assert = require('node:assert'), show = process.env.SHOW;
const SEAM = `
window.R = { SPAWN, run, pair, kiaiBurst, joinPlayer, clear() { for (const e of [...enemies]) e.remove(); enemies.length = 0; run.queue.length = 0; run.queue.push('zombie'); run.pulse = 1e9; run.t = 0; } };
window.two = foes => { R.clear(); const [q, m] = players; for (const [p, x] of [[q, -1.25], [m, 1.25]]) { p.pos.set(x, 0, 0); p.yaw = x < 0 ? Math.PI / 2 : -Math.PI / 2; p.atk = p.buffer = null; p.chainT = 9; p.stagger = 0; p.hp = 3; p.mercy = 9; p.ki = 0; p.acts.length = 0; p.kv.set(0, 0, 0); }
  return foes.map(([kind, x, z, o = {}]) => { const e = R.SPAWN[kind](x, z); e.state = 'fight'; e.riseT = 0; e.fade = 0; e.pup.veil = 0; e.pos.set(x, 0, z); e.yaw = 0; e.hp = e.maxHp = 9; e.ai = () => 0; Object.assign(e, { guards: false, guarding: false }, o); return e; }); };
window.run2 = (n, f) => { for (let i = 0; i < n; i++) { if (f) f(i); tick(1, 1000 / 60); } };`;
(async () => {
  const b = await launch(), p = await open(b, { w: show ? 1280 : 320, h: show ? 720 : 200, query: show ? '' : '?graphics=compatible', seed: 'PAIR', seam: SEAM }); await p.keyboard.press('Enter');
  const o = await p.evaluate(() => {
    tick(30, 1000 / 60); R.joinPlayer({ kind: 'pad', index: 3 }); tick(4); const [q, m] = __sange.s.players, out = { players: __sange.s.players.length }, n = () => R.pair.cuts;
    // 1. both at once: it is over for him, both have breath for it, and whoever stood by is thrown back
    { const [e, by] = two([['bandit', 0, 0], ['bandit', .2, 2.4]]), was = n(); q.acts.push('cut'); m.acts.push('cut'); let most = 0; run2(60, () => { most = Math.max(most, by.stagger); }); out.both = { cross: n() - was, dead: e.dead, other: by.hp, thrown: most > .2, ki: [q.ki, m.ki].map(v => v > 9) }; }
    // 2. one after the other is two cuts
    { const [e] = two([['bandit', 0, 0]]), was = n(); q.acts.push('cut'); run2(90, i => { e.pos.set(0, 0, 0); if (i === 45) m.acts.push('cut'); }); out.after = { cross: n() - was, dead: e.dead }; }
    // 3. nor can one man do it by being quick
    { const [e] = two([['bandit', 0, 0]]), was = n(); m.pos.set(9, 0, 9); q.acts.push('cut'); run2(90, i => { e.pos.set(0, 0, 0); if (i === 14 || i === 30) q.acts.push('cut'); }); out.alone = { cross: n() - was, dead: e.dead }; }
    // 4. a big one is not finished by it, only hurt more
    { const one = two([['oni', 0, 0, { hp: 40, maxHp: 40 }]])[0]; q.acts.push('cut'); run2(50, () => one.pos.set(0, 0, 0)); const single = 40 - one.hp, both = two([['oni', 0, 0, { hp: 40, maxHp: 40 }]])[0]; q.acts.push('cut'); m.acts.push('cut'); run2(50, () => both.pos.set(0, 0, 0)); out.big = { single, both: 40 - both.hp, dead: both.dead }; }
    // 5. two voices: further, and a petal back for each. One of them alone gives nobody anything
    { const [f] = two([['bandit', 7, 0]]); q.hp = m.hp = 3; R.kiaiBurst(q, { type: 'kiai', done: new Set() }); const alone = [f.hp, q.hp]; run2(10, () => f.pos.set(7, 0, 0)); R.kiaiBurst(m, { type: 'kiai', done: new Set() }); out.voices = { alone, together: [f.hp < 9, q.hp, m.hp], joined: R.pair.kiai }; run2(120); }
    { two([['bandit', 9, 9]]); q.hp = m.hp = 3; R.kiaiBurst(q, { type: 'kiai', done: new Set() }); run2(110); R.kiaiBurst(m, { type: 'kiai', done: new Set() }); out.late = [q.hp, m.hp]; }
    // 6. four of them, and nobody has to ask which one is him: hat, scarf, petals
    { for (const i of [4, 5]) R.joinPlayer({ kind: 'pad', index: i }); const S = __sange.s.players, M = q.pup.body.model, D = M.col.image, n = D.width * D.height * 4, mean = l => { const t = [0, 0, 0]; for (let i = l * n; i < (l + 1) * n; i += 64) for (let j = 0; j < 3; j++) t[j] += (D.data[i + j] / 255) ** 2.2; return t.map(v => v / (n / 64)); };
      // the colour of a cloth is what it is dyed with, whatever the light: compared by hue alone
      const hue = (p, name) => { const l = M.layers.indexOf(name), c = mean(l), d = p.pup.body.u.uDye.value[l], v = [c[0] * d.x, c[1] * d.y, c[2] * d.z], s = Math.hypot(...v); return v.map(x => x / s); }, apart = f => { let least = 9; for (let i = 0; i < 4; i++) for (let j = 0; j < i; j++) least = Math.min(least, Math.hypot(...f(S[i]).map((v, k) => v - f(S[j])[k]))); return +least.toFixed(2); };
      out.four = { n: S.length, hat: apart(p => hue(p, 'straw')), scarf: apart(p => hue(p, 'scarf')), petals: apart(p => { const c = p.twig.m.material.uniforms.tint.value; return [c.r, c.g, c.b]; }) }; }
    return out;
  });
  if (process.env.LOG) console.log(JSON.stringify(o));
  assert.equal(o.players, 2); assert.deepEqual(o.both, { cross: 1, dead: true, other: 9, thrown: true, ki: [true, true] }, 'two swords in one body at once'); assert.deepEqual(o.after, { cross: 0, dead: false }, 'one after the other'); assert.deepEqual(o.alone, { cross: 0, dead: false }, 'one man alone');
  assert(o.big.both > o.big.single * 2 && !o.big.dead, 'a big one: ' + JSON.stringify(o.big)); assert.deepEqual(o.voices, { alone: [9, 3], together: [true, 4, 4], joined: 1 }, 'two voices'); assert.deepEqual(o.late, [3, 3], 'too late to be one breath');
  assert.equal(o.four.n, 4); for (const k of ['hat', 'scarf', 'petals']) assert(o.four[k] > .24, 'two of the four look the same: ' + JSON.stringify(o.four));
  if (show) for (const [k, f] of [['cross', `two([['ronin', 0, 0], ['bandit', .3, 1.7], ['bandit', -1.2, -2]]); players[0].acts.push('cut'); players[1].acts.push('cut'); { const c = R.pair.cuts; for (let i = 0; i < 80 && R.pair.cuts === c; i++) tick(1, 1000 / 60); } tick(4, 1000 / 60)`], ['voices', `two([['bandit', 2, 2], ['bandit', -3, 1], ['zombie', 1, -3]]); R.kiaiBurst(players[0], { type: 'kiai', done: new Set() }); tick(8, 1000 / 60); R.kiaiBurst(players[1], { type: 'kiai', done: new Set() }); tick(12, 1000 / 60)`]]) { await p.evaluate(f => (0, eval)(f.replace(/players\[/g, '__sange.s.players[')), f); await p.evaluate(() => { paint(); paint(); }); await p.waitForTimeout(150); await p.screenshot({ path: `${show}/${k}.jpg`, type: 'jpeg', quality: 90 }); }
  assert.deepEqual(p.errors, []); await b.close(); console.log(`pair: two at once finish him, a big one loses ${o.big.both} instead of ${o.big.single}, two voices give a petal back`); process.exit(0);
})().catch(e => { console.error(e.message.slice(0, 1200)); process.exit(1); });
