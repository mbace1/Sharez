// Every kind of the dead has one thing it has no answer to. This walks up to each of them,
// does that thing through the game's own rules, and checks that it falls (or, for the big
// ones, loses its balance), that it is written down, and that the ordinary cut does not do it.
const assert = require('node:assert/strict'), { launch, open } = require('./kit.cjs');
const SEAM = `
window.fight = (kind, x = 0, z = 1.6, more = {}) => {
  for (const e of [...enemies]) e.remove(); enemies.length = 0; run.queue.length = 0; run.pulse = 99; run.phase = 'fight'; run.t = 0; closePanel(); timers.length = 0; book.read.clear();
  const p = players[0]; Object.assign(p, { hp: 5, ki: 0, mercy: 0, atk: null, evT: 0, evCD: 0, stagger: 0, riposteT: 0, past: null, chain: 0, chainT: 9, buffer: null, state: 'fight' }); p.pos.set(0, 0, 3); p.yaw = VIEW.yaw;
  const f = Math.sin(VIEW.yaw), c = Math.cos(VIEW.yaw), e = SPAWN[kind](p.pos.x + f * z - c * x, p.pos.z + c * z + f * x);
  Object.assign(e, { state: 'fight', cd: 99, riseT: 0, hp: 20, guarding: false, guards: false, think: 99, strafe: 0 }, more); e.pup.veil = 0; e.yaw = Math.atan2(p.pos.x - e.pos.x, p.pos.z - e.pos.z); tick(2, 16); return [p, e];
};
window.until = (ok, most = 90, each) => { let n = 0; while (!ok() && n++ < most) tick(1, 16, each); return n <= most; };
window.fresh = () => { patience = 3; };
Object.assign(window, { known, LOUD, book, aimFor, loose, arrows, KINDS, meet, learn, setPause });`;
(async () => {
  const b = await launch(), p = await open(b, { w: 320, h: 200, query: '?graphics=compatible', seed: 'READ', seam: SEAM });
  await p.evaluate(() => { __sange.start({ kind: 'kb' }, 'horde'); tick(20); });
  const out = await p.evaluate(() => {
    const R = {}, still = e => () => { if (!e.atk) e.speedNow = 0; e.cd = 99; };
    const tell = (k, e) => { R[k] = { fell: e.dead || e.hp <= (e.K.poise ? 16 : 14), read: book.read.has(k), hp: e.hp }; };
    let P, e;
    // the ordinary cut is only a cut
    [P, e] = fight('spear'); P.attack('cut', aimFor(P, 'cut')); until(() => !P.atk); R.plain = { hp: e.hp, read: book.read.size };
    // turned aside, and answered
    [P, e] = fight('ronin'); P.riposteT = 1; P.attack('cut', aimFor(P, 'cut')); until(() => !P.atk); tell('ronin', e);
    [P, e] = fight('spear', 0, 2.6); P.mercy = 9; e.attack('pike'); until(() => e.atk && e.atk.phase === 'r', 200); P.attack('thrust', aimFor(P, 'thrust')); until(() => !P.atk); tell('spear', e);
    [P, e] = fight('archer', 0, 5); loose(e, P); until(() => arrows.length && arrows[0].m.position.distanceTo(P.pos) < 1.6, 200); P.parryT = 0; until(() => e.dead || !arrows.length, 200); tell('archer', e);
    [P, e] = fight('shinobi', 0, 1.6, { guards: true, guarding: true, guardP: 0.6, evCD: 99 }); P.attack('sweep', aimFor(P, 'sweep')); until(() => !P.atk, 90, () => { e.guarding = !e.dead && e.hp === 20; }); tell('shinobi', e);
    [P, e] = fight('glaive', 0, 2.2); e.attack('reap'); until(() => e.atk && e.atk.phase === 'w' && e.atk.t > e.atk.dw - 0.05, 200); P.evade('fwd', e.pos.x - P.pos.x, e.pos.z - P.pos.z); until(() => P.past === e || !e.atk, 60); until(() => P.evT <= 0); P.attack('cut', aimFor(P, 'cut')); until(() => !P.atk); tell('glaive', e);
    [P, e] = fight('gaki', 0, 2.6); P.mercy = 9; e.attack('pounce'); until(() => e.atk && e.atk.t > e.atk.dw - 0.13 && e.atk.phase === 'w', 200); P.attack('cut', aimFor(P, 'cut')); until(() => !P.atk); tell('gaki', e);
    [P, e] = fight('headless', 0, 1.7); until(() => e.speedNow === 0, 5); e.K = { ...e.K, turn: 0 }; e.yaw += Math.PI; P.attack('cut', aimFor(P, 'cut')); until(() => !P.atk); tell('headless', e);
    [P, e] = fight('monk', 0, 1.6); e.cd = 99; e.ringT = 0.62; P.attack('cut', aimFor(P, 'cut')); until(() => !P.atk); tell('monk', e);
    [P, e] = fight('chief', 0, 1.6); e.cd = 99; e.guards = false; e.callT = 0.3; P.attack('cut', aimFor(P, 'cut')); until(() => !P.atk); tell('chief', e);
    [P, e] = fight('ghost', 0, 1.8); P.mercy = 9; e.attack('wail'); P.attack('cut', aimFor(P, 'cut')); until(() => !P.atk); tell('ghost', e);
    [P, e] = fight('oni', 0, 2.4); P.mercy = 9; e.attack('smash'); until(() => e.atk && e.atk.phase === 'r', 200); P.attack('thrust', aimFor(P, 'thrust')); until(() => !P.atk); tell('oni', e); R.oni.fell = e.hp <= 16 && e.stagger > 0;
    [P, e] = fight('troll', 0, 2.6); P.mercy = 9; e.attack('hurl'); until(() => !!e.rock, 200); P.attack('cut', aimFor(P, 'cut')); until(() => !P.atk); tell('troll', e); R.troll.fell = e.hp <= 13 && e.stagger > 0 && !e.rock;
    R.kinds = KINDS; return R;
  });
  assert.equal(out.plain.read, 0, 'an ordinary cut taught something'); assert.ok(out.plain.hp >= 18, 'an ordinary cut did more than cut');
  const bad = out.kinds.filter(k => !out[k] || !out[k].fell || !out[k].read);
  console.log(out.kinds.map(k => `${k} ${out[k].read ? 'read' : 'NOT READ'} ${out[k].fell ? 'fell' : 'STOOD at ' + out[k].hp}`).join(' · '));
  if (bad.length) console.log(JSON.stringify(out)); assert.deepEqual(bad, []);
  // the book asks until it knows
  const shown = await p.evaluate(() => { book.met.clear(); book.read.clear(); meet('oni'); meet('ghost'); learn('ghost'); setPause(true); const t = [...document.querySelectorAll('#bookList li')].map(l => [l.className, l.textContent]); return { t, n: document.querySelector('#bookN').textContent }; });
  assert.equal(shown.t.length, 2); assert.ok(shown.t.some(([c, t]) => c === 'read' && /raises her arms/.test(t)) && shown.t.some(([c, t]) => !c && /Iron is heavy/.test(t)), JSON.stringify(shown)); assert.match(shown.n, /^1 of 12/);
  // the first blow that ever comes at you is slow, red from the first moment, and says which button; once you have stepped out of one, or used up three seconds, it is like any other
  const first = await p.evaluate(() => {
    setPause(false); const went = () => { const [q, e] = fight('ronin'); q.mercy = 9; e.ai = () => 0; e.attack('cut'); tick(2, 16); const t0 = e.atk.t; tick(6, 16); return +((e.atk.t - t0) / .096).toFixed(2); }, says = () => document.querySelector('#prompt').innerText.replace(/\s+/g, ' ');
    known.clear(); fresh(); const out = { slow: went(), loud: LOUD.value > .4, says: says() }; known.add('dodge'); known.add('guard'); out.then = went(); tick(30, 16); out.quiet = LOUD.value < .05; known.clear(); for (let i = 0; i < 40; i++) went();  out.spent = went(); return out;
  });
  console.log('the first blow: ' + JSON.stringify(first)); assert(first.slow < .45 && first.loud && /Shift dodge out of the red/.test(first.says), 'the first one'); assert(first.then > .8 && first.quiet && first.spent > .8, 'and then no more');
  assert.deepEqual(p.errors, []); console.log('the book: a question for each one met, an answer for each one read'); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
