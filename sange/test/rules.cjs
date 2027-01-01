// One set of rules, and it holds for everybody. A fight here is worked out from what is in the wood, so each
// rule is set up once, by hand, and has to come out the same way every time.
//   NODE_PATH=$(npm root -g) node sange/test/rules.cjs
const { launch, open } = require('./kit.cjs'), assert = require('node:assert');
const SEAM = `
window.novice = yes => { if (yes) { known.delete('dodge'); patience = 3; } else known.add('dodge'); }; novice(false);          // no first night here, where the first blow is slow: read.cjs looks at that one
window.R = { SPAWN, run, V3, arrows, loose, clear() { for (const e of [...enemies]) e.remove(); enemies.length = 0; for (const a of arrows) a.m.removeFromParent(); arrows.length = 0; run.queue.length = 0; run.queue.push('zombie'); run.pulse = 1e9; run.t = 0; } };
// him in the middle facing up the clearing, and these around him, standing where they are put
window.scene1 = foes => { R.clear(); const q = players[0]; q.pos.set(0, 0, 0); q.vx = q.vz = 0; q.atk = null; q.chainT = 9; q.riposteT = 0; q.guardP = 1; q.stagger = 0; q.hp = 5; q.mercy = 0; q.buffer = null; q.want = 0; q.sheath = q.sheathed = false; tick(20, 1000 / 60); q.pos.set(0, 0, 0); q.yaw = 0; q.kv.set(0, 0, 0);
  return foes.map(([kind, side, on, o = {}]) => { const e = R.SPAWN[kind](side, on); e.state = 'fight'; e.riseT = 0; e.fade = 0; e.pup.veil = 0; e.pos.set(side, 0, on); e.yaw = Math.atan2(-side, -on); e.hp = e.maxHp = 9; e.itch = 99; if (!o.thinks) e.ai = () => 0; Object.assign(e, { guards: false, guarding: false }, o); return e; }); };
window.until = (f, n = 240) => { for (let i = 0; i < n; i++) { if (f(i)) return i; tick(1, 1000 / 120); } return -1; };`;
(async () => {
  const b = await launch(), p = await open(b, { w: 320, h: 200, query: '?graphics=compatible', seed: 'RULES', seam: SEAM }); await p.keyboard.press('Enter');
  const o = await p.evaluate(() => {
    tick(30, 1000 / 60); const q = __sange.s.players[0], out = {}, still = l => l.forEach(e => { e.kv.set(0, 0, 0); });
    // 1. the blade comes to one and then to the next, the way it is going
    for (const [name, n, press] of [['drawn', 0, ['cut']], ['cut', 0, ['cut']], ['cut back', 1, ['cut', 'cut']], ['sweep', 0, ['sweep']]]) {
      const l = scene1([-.6, 0, .6].map(u => ['bandit', Math.sin(u) * 1.45, Math.cos(u) * 1.45])), at = l.map(() => null); q.chain = 0; if (name === 'drawn') q.sheath = q.sheathed = true; let k = 0;
      until(() => { if (k < press.length && (!q.atk || q.atk.phase === 'r') && !q.buffer) { if (k === 1) l.forEach((e, i) => { const u = (i - 1) * .6; e.hp = 9; e.kv.set(0, 0, 0); e.pos.set(q.pos.x + Math.sin(u) * 1.45, 0, q.pos.z + Math.cos(u) * 1.45); }); q.yaw = 0; q.acts.push(press[k++]); }
        const a = q.atk; if (a && a.ch === n) { q.pos.set(q.pos.x, 0, q.pos.z); l.forEach((e, i) => { if (at[i] === null && a.done.has(e)) at[i] = Math.round(1000 * (a.phase === 'w' ? a.t - a.dw : a.phase === 'a' ? a.t : a.da + a.t)); }); } return k === press.length && a && a.ch === n && a.phase === 'r' && a.t > .05; }); out[name] = at; }
    // 2. a guard stops a cut: it comes back, and whoever is behind that guard is not touched. A sweep goes through
    { const [r, z] = scene1([['ronin', -.25, 1.4, { guards: true, guarding: true, guardP: 1 }], ['bandit', .8, 1.3]]); q.acts.push('cut'); let bounced = false; until(() => { r.guarding = r.guardP > 0; if (q.atk && q.atk.bounce) bounced = true; return bounced && !q.atk; }); out.stopped = { bounced, ronin: r.hp, other: z.hp };
      q.chainT = 9; q.acts.push('sweep'); until(i => i > 90); out.stopped.broke = r.guardP <= 0 || !r.guarding; }
    // 3. whoever is sent backwards goes into the one behind him
    { const [a, c] = scene1([['bandit', 0, 1.3], ['bandit', 0, 2.62, { atk: null }]]); q.acts.push('cut'); let most = 0; until(i => { most = Math.max(most, c.stagger); return i > 100; }); out.shoved = { first: a.hp, second: c.hp, stagger: +most.toFixed(2), moved: +(c.pos.z - 2.62).toFixed(2) }; }
    // 4. a club does not care who it was for
    { const [g, z] = scene1([['oni', 0, 2.2, { yaw: Math.PI }], ['zombie', .5, .5, { hp: 1 }]]); q.pos.set(0, 0, -2.5); g.attack('smash'); until(() => !g.atk); out.club = { dead: z.dead }; }
    // 5. an arrow goes into the first back in its way
    { const [a, z] = scene1([['archer', 0, 8, { yaw: Math.PI }], ['zombie', 0, 3]]); q.pos.set(0, 0, 0); tick(2, 16); const hp = q.hp; R.loose(a, q); let hit = 0; until(i => { hit = Math.max(hit, z.stagger); return i > 90; }); out.arrow = { you: hp - q.hp, stagger: +hit.toFixed(2), flying: R.arrows.length };
      const [a2] = scene1([['archer', 0, 8, { yaw: Math.PI }]]); q.pos.set(0, 0, 0); tick(2, 16); const h2 = q.hp; R.loose(a2, q); until(i => i > 90); out.arrow.clear = h2 - q.hp; }
    // 6. cut a man while his arms are on their way up, and it is the hands you cut (the last moment before he strikes is the flash, and flash.cjs's)
    { const [r] = scene1([['ronin', 0, 1.4]]); r.attack('cut'); until(() => r.atk && r.atk.t > r.atk.dw * .3); q.acts.push('cut'); until(i => i > 40); out.hands = { bare: !!r.bare, fell: (r.pup.dropped || []).length, hp: r.hp }; until(i => i > 200); const d = r.pup.dropped && r.pup.dropped[0]; out.hands.lies = d ? d.stuck ? 0 : +(d.mesh.position.y).toFixed(2) : 9;          // lying there, or standing there with its point in the ground
      r.stagger = 0; r.ai = Object.getPrototypeOf(r).ai; q.mercy = 9; let how = ''; until(() => { q.mercy = 9; if (r.atk) how = r.atk.type; return how; }, 900); out.hands.then = how;
      const [s] = scene1([['ronin', 0, 1.4]]); q.acts.push('cut'); until(i => i > 60); out.hands.standing = !!s.bare; }
    // and it is the same rule on a first night, only slower
    { novice(true); const [r] = scene1([['ronin', 0, 1.4]]); r.attack('cut'); until(() => r.atk && r.atk.t > r.atk.dw * .3); q.acts.push('cut'); const n = until(() => r.bare, 400); out.novice = { bare: !!r.bare, hp: r.hp, frames: n }; novice(false); }
    // 7. a guard asked for a moment too soon still comes, and is as good as one on time
    { scene1([['bandit', 0, 1.4]]); dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyJ', key: 'j', bubbles: true })); until(() => q.atk && q.atk.phase === 'a'); dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ', bubbles: true })); const n = until(() => q.guarding, 60); out.guard = { ms: Math.round(n * 1000 / 120), parry: +q.parryT.toFixed(2) }; for (const code of ['KeyJ', 'Space']) dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true })); }
    // 8. what goes past close enough to feel is felt; the mindless do not mind
    { const [r, z] = scene1([['bandit', -.3, 3.0], ['zombie', .5, 3.0]]); q.go.set(0, 0, 0); q.attack('cut', { yaw: 0, step: 0, on: .84 }); until(i => i > 90); out.past = { bandit: +(Math.hypot(r.pos.x, r.pos.z) - Math.hypot(.3, 3)).toFixed(2), zombie: +(Math.hypot(z.pos.x, z.pos.z) - Math.hypot(.5, 3)).toFixed(2), hp: r.hp }; }
    // 9. your guard stops his blade, and you are pushed back by it
    { const [r] = scene1([['bandit', 0, 1.5]]); dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ', bubbles: true })); tick(40, 1000 / 60); const z0 = q.pos.z; r.attack('cut'); let back = false; until(() => { if (r.atk && r.atk.bounce) back = true; return !r.atk; }, 500); out.held = { back, hp: q.hp, slid: +(z0 - q.pos.z).toFixed(2) }; dispatchEvent(new KeyboardEvent('keyup', { code: 'Space', bubbles: true })); }
    return out;
  });
  for (const k in o) console.log(k.padEnd(10), JSON.stringify(o[k]));
  if (process.argv[2] !== '--look') {
    const inOrder = l => l.every((x, i) => x !== null && (!i || x >= l[i - 1])) && l[2] - l[0] > 60;
    assert(inOrder(o.cut), 'a cut comes to them from his right to his left'); assert(inOrder([...o.drawn].reverse()), 'out of the scabbard it goes the other way'); assert(inOrder([...o['cut back']].reverse()), 'the cut back, the other way'); assert(inOrder(o.sweep), 'and a sweep');
    for (const k of ['cut', 'cut back', 'sweep']) assert(Math.abs(o[k][1]) <= 20, `${k}: the one in the middle is met when it is said he is`);
    assert(o.stopped.bounced && o.stopped.ronin === 9 && o.stopped.other === 9 && o.stopped.broke, 'a guard stops a cut and not a sweep');
    assert(o.shoved.first < 9 && o.shoved.second === 9 && o.shoved.stagger > .3 && o.shoved.moved > .1, 'whoever is behind goes back too');
    assert(o.club.dead, 'a club lands on whoever is there');
    assert(!o.arrow.you && o.arrow.stagger > .3 && !o.arrow.flying && o.arrow.clear === 1, 'an arrow stops in the first back in its way, and is an arrow if there is none');
    assert(o.hands.bare && o.hands.fell && o.hands.hp > 0 && o.hands.lies < .4 && o.hands.then === 'claw' && !o.hands.standing, 'a sword held high can be cut out of a hand'); assert(o.novice.bare && o.novice.hp > 0 && o.novice.frames > 40, 'on a first night too: ' + JSON.stringify(o.novice));
    assert(o.guard.ms >= 0 && o.guard.ms < 220 && o.guard.parry < .05, 'a guard asked for during a blow still comes');
    assert(o.past.bandit > .12 && Math.abs(o.past.zombie) < .03 && o.past.hp === 9, 'what goes past is felt');
    assert(o.held.back && o.held.hp === 5 && o.held.slid > .1, 'your guard stops his blade, and it pushes you');
    assert.deepEqual(p.errors, []); console.log('ok: the rules hold for everybody');
  }
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
