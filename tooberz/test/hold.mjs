// HOLD ON: the canyon's rules for hands. Bare node, about half a minute.
//   node test/hold.mjs [knock tippy grip shove card out hop hands fair races old]
import { Sim, initPhysics, noInput, WHITEWATER as R, CLASSIC, DAM_BREAK, load, suite, bots } from './_game.mjs';
const { HOLD } = await load('scuffle');
await initPhysics();
const { ok, part, end } = suite('hold');
const near = (a, b, by) => Math.abs(a - b) <= by;

// two people side by side on easy water, and somebody else well ahead
function pair({ river = R, rowdy = true, gap = 2.3, at = 100 } = {}) {
  const s = new Sim({ seed: 3, players: [{}, {}, {}], river, countdown: 0, rowdy }), [a, b, c] = s.tubers, x = river.cx(at);
  s.teleport(a, x - gap / 2, -at, { x: 0, y: 0, z: -5 }); s.teleport(b, x + gap / 2, -at, { x: 0, y: 0, z: -5 }); s.teleport(c, x, -at - 25, { x: 0, y: 0, z: -5 });
  s.step([]); for (const t of s.tubers) t.safeT = 0; s.events.length = 0;
  return { s, a, b, c, log: [], go(n, ia = {}, ib = {}) { for (let i = 0; i < n; i++) { s.step([{ ...noInput(), ...ia }, { ...noInput(), ...ib }, noInput()]); this.log.push(...s.events); s.events.length = 0; } return this; }, saw(t) { return this.log.filter(e => e.t === t); } };
}
const steady = (s, t, is) => { const f = s.scuffle.shaky.bind(s.scuffle); s.scuffle.shaky = (o, k, l) => o === t ? !is : f(o, k, l); };

await part('knock', () => {
  const p = pair(), { s, a, b } = p, S = s.scuffle, hit = () => S.knock(b, .4, 1, 0, { x: 3, y: 1, z: 0 }, a, 'paddle');
  b.tip = .05; ok(!hit() && b.seated && near(b.reelT, HOLD.reel, .01), 'a knock leaves a steady rider reeling for two seconds');
  ok(!hit() && b.seated, 'the same knock cannot count twice in a third of a second');
  p.go(30); ok(b.seated && b.reelT > 1.4 && hit() && !b.seated, 'a second knock while reeling puts them in');
  ok(b.thrown && a.stats.dunks === 1, 'and it is yours');
  const q = pair(); ok(!q.s.scuffle.shaky(q.b) && !q.s.scuffle.knock(q.b, 1, 1, 0, {}, q.a, 'x') && q.b.seated, 'the hardest knock there is leaves a steady rider in: strength is no part of the question'); q.b.reelT = q.b.knockT = 0;
  q.s.scuffle.knock(q.b, 0, 1, 0, {}, q.a, 'x'); q.go(HOLD.reel * 60 + 5); ok(q.b.reelT === 0 && q.b.seated, 'left alone they are steady again');
  for (const k of ['safeT', 'bubbleT']) { const r = pair(); r.b.reelT = 1; r.b[k] = 1; ok(!r.s.scuffle.knock(r.b, 1, 1, 0, {}, r.a, 'x') && r.b.seated, 'nobody is knocked with ' + k); r.s.free(); }
  const m = pair(); m.b.tip = 0; const w = m.b.rider.translation(); m.s._blast(w.x, w.y, w.z, 3.1, 58, 2.6, null, 'mine'); ok(!m.b.seated, 'a duck mine does not ask');
  s.free(); q.s.free(); m.s.free();
});

await part('tippy', () => {
  // the river's half of the rule, with the tilt written in by hand so the clock can be read
  const p = pair(), S = p.s.scuffle, b = p.b, lean = (tip, n) => { let k = 0; for (; k < n && !S.shaky(b); k++) { b.tip = tip; b.tipX = -1; b.tipZ = 0; b.tube.airT = 0; S._tip(b); } return k / 60; };
  ok(lean(.4, 600) === 10 && !b.tippy, 'ordinary chop never makes anybody tippy');
  const t = lean(1, 600); ok(t >= .4 && t < 1, `thrown right over, it still shows for .4 s before a shove counts (${t.toFixed(2)})`);
  ok(S.lean(b)?.x > .3 && S.arms(b, b.rider.translation()), 'and shows: over the low side, which is away from tipX, arms out');
  b.tippy = .3; b.tip = 0; S._tip(b); ok(S.shaky(b), 'it goes away more slowly than the slope does'); b.tippy = HOLD.calm; S._tip(b); ok(!S.shaky(b) , 'and then it is gone');
  b.tippy = 0; b.airWas = .6; b.tip = 0; b.tube.airT = 0; let seen = 0; for (let k = 0; k < 60; k++) { S._tip(b); seen = Math.max(seen, b.tippy); } ok(seen > .5, `a hard landing is felt too (${seen.toFixed(2)})`);
  p.s.free();
  // the real thing: tip the tube with a hand on its rim and compare with where the top of the tube then points
  for (const [x, z] of [[1, 0], [0, 1], [-.7, -.7]]) for (const held of [false, true]) {
    const r = pair({ at: 128 }), o = r.b, G = r.s.scuffle; let low = 0, drawn = 0, n = 0, clear = 0;
    if (held) r.go(3, { grab: true, ax: 1 });
    for (let k = 0; k < 90 && o.seated; k++) {
      const w = o.tube.body.angvel(), q0 = o.tube.body.rotation(), tip = Math.hypot(2 * (q0.x * q0.y - q0.w * q0.z), 2 * (q0.y * q0.z + q0.w * q0.x)), f = 9 * Math.max(0, .75 - tip);
      o.tube.body.applyTorqueImpulse({ x: z * f - .1 * w.x, y: 0, z: -x * f - .1 * w.z }, true); r.go(1, held ? { grab: true, ax: 1 } : {});
      if (!o.seated || !G.shaky(o) || o.reelT > 0 || held && !o.grippedBy) continue;
      const q = o.tube.body.rotation(), ux = 2 * (q.x * q.y - q.w * q.z), uz = 2 * (q.y * q.z + q.w * q.x), l = G.lean(o), P = G.pose(o); if (o.hang < .8) continue;
      n++; low += held || l.x * ux + l.z * uz > 0; drawn += P.ux * ux + P.uz * uz > 0; clear += Math.acos(P.uy) > .63;
    }
    ok(n > 10 && low > n * .9 && drawn > n * .9, `tipped to ${x},${z}${held ? ' in a grip' : ''}: the body goes the way the tube goes (${low} and ${drawn} of ${n})`);
    ok(clear > n * .85, `and far enough to see (${clear} of ${n})`); r.s.free();
  }
  // whatever ends it (the reel runs out, they go in), the drawing swings back and never jumps
  for (const how of ['reel', 'dunk']) {
    const r = pair({ at: 128 }), o = r.b, G = r.s.scuffle, up = q => [2 * (q.x * q.y - q.w * q.z), 1 - 2 * (q.x * q.x + q.z * q.z), 2 * (q.y * q.z + q.w * q.x)], turn = (a, b) => Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])) * 57.3;
    G.reel(o, 1, 0); r.go(how === 'reel' ? Math.round((HOLD.reel - .2) * 60) : 45); let u = null, b = null, worst = 0; if (how === 'dunk') { o.knockT = 0; G.knock(o, 1, 1, 0, { x: 3, y: 2, z: 0 }, r.a, 'paddle'); }
    const was = G.pose(o); u = [was.ux, was.uy, was.uz]; b = up(o.rider.rotation());
    for (let k = 0; k < 40; k++) { r.go(1); const P = G.pose(o), v = [P.ux, P.uy, P.uz], c = up(o.rider.rotation()); worst = Math.max(worst, turn(u, v) - turn(b, c)); u = v; b = c; }
    ok(worst < 16 && (how !== 'dunk' || !o.seated && G.pose(o).k < .02), `the end of a ${how}: the drawn body swings back, it does not jump (${worst.toFixed(0)} degrees a step at most)`); r.s.free();
  }
  // sat still, nothing is added to the drawing
  const c = pair(); c.go(20); ok(c.s.scuffle.shaky(c.b) || c.s.scuffle.pose(c.b).k < .45, 'a steady rider is drawn as they sit'); c.s.free();
  // the word means a shove would work this moment
  const y = pair(), Y = y.s.scuffle; y.b.risky = true; ok(Y.ready(y.b), 'TIPPY! when a shove would do it');
  for (const k of ['knockT', 'safeT', 'bubbleT']) { y.b[k] = 1; ok(!Y.ready(y.b), 'and not during ' + k); y.b[k] = 0; } y.s.free();
  // a noodle: nothing, then a wobble, then the water
  const n = pair(), N = n.s.scuffle, tap = () => N.knock(n.b, .3, 1, 0, { x: 3, y: 1, z: 0 }, n.a, 'noodle', true);
  ok(!tap() && !n.b.reelT, 'a noodle does nothing to a steady rider'); n.b.risky = true; ok(!tap() && n.b.reelT > 0 && n.b.seated, 'sets a tippy one reeling'); n.b.knockT = 0; ok(tap() && !n.b.seated, 'and puts a reeling one in'); n.s.free();
  // the paddle and somebody already swimming
  const w = pair({ gap: 1.6 }), o = w.b; w.s._unseat(o, { x: 0, y: 0, z: 0 }, null, 'crash'); let fast = 0;
  const was = o.rider.applyImpulse.bind(o.rider); o.rider.applyImpulse = (v, k) => { fast = Math.max(fast, Math.hypot(v.x, v.z) / o.rider.mass()); was(v, k); }; for (const kind of ['paddle', 'noodle']) { fast = 0; w.a.aim = { x: 1, z: 0 }; w.s._whack(w.a, kind); ok(fast > 1 && fast < 8, `a ${kind} does not fire a swimmer out of a gun (${fast.toFixed(1)} m/s)`); } w.s.free();
});

await part('grip', () => {
  const p = pair(), { s, a, b } = p;
  p.go(12, { grab: true, ax: 1 }); ok(a.grip?.other === b && b.grippedBy === a, 'a hand on somebody close');
  ok(Math.hypot(b.tipX ?? 0, b.tipZ ?? 0) > 0 && a.tip + b.tip > .02, 'and both tubes feel it');
  p.go(5, {}); ok(!a.grip && b.seated && !(b.reelT > 0) && p.saw('ungrab').length === 1, 'letting go at once does nothing at all');
  p.go(20, { grab: true, ax: 1 }); ok(!a.grip, 'the same two rest for half a second');
  p.go(20); p.go(3, { grab: true, ax: 1 }); ok(a.grip, 'and then may start again');
  let n = 0; while (a.grip && n < 200) { p.go(1, { grab: true, ax: 1 }); n++; }
  ok(near(n / 60, HOLD.longest, .12) || p.saw('snap').length, `an arm lasts two seconds (${(n / 60).toFixed(2)})`);
  p.go(70, { grab: true, ax: 1 }); ok(!a.grip, 'a tired arm wants the button let go first');
  s.free();
  // hold on for too long while wound up
  const q = pair({ at: 128 }); steady(q.s, q.a, true); let brace = 0;                       // in the pool: no rock to end it early
  for (let k = 0; k < 150 && !q.saw('armsout').length; k++) { const g = q.a.grip; if (g) g.brace = brace = .6; q.go(1, { grab: true, ax: 1 }); }
  ok(q.saw('armsout').length === 1 && q.a.reelT > 1 && q.b.seated, 'wound up and never let go: your own arms give out and you are the one reeling'); q.s.free();
  // their lean is half yours
  const f = lean => { const r = pair(); r.a.move = { x: lean, z: 0 }; r.b.move = { x: 0, z: 0 }; let got = 0; r.b.tube.body.rotation = () => ({ x: 0, y: 0, z: -.2, w: .98 }); r.b.tube.body.applyTorqueImpulse = v => { got += v.z; }; r.s.scuffle._share(r.a, r.b, 1, 0, { brace: 0 }); r.s.free(); return got; };
  ok(Math.abs(f(1) - f(-1)) > .01, 'your lean reaches the tube on the other end of your arm');
});

await part('shove', () => {
  const wound = (they, you) => { const p = pair(); p.go(3, { grab: true, ax: 1 }); steady(p.s, p.b, they); const f = p.s.scuffle.shaky; p.s.scuffle.shaky = (t, k, l) => t === p.a ? !you : f(t, k, l); for (let k = 0; k < 24; k++) { if (p.a.grip) p.a.grip.brace = .5; p.go(1, { grab: true, ax: 1, mx: -.4 }); } p.held = !!p.a.grip; const T = p.b.tube, x = T.body.linvel().x; p.go(1); p.kick = T.body.linvel().x - x; return p; };
  let p = wound(true, true); ok(p.held && p.b.seated && p.a.seated && p.b.reelT > 1.4 && p.kick > .3, 'let go wound up: a steady friend is shoved and reels'); ok(p.saw('toss')[0]?.in === false, 'and the game says so'); p.s.free();
  p = wound(false, true); ok(!p.b.seated && p.a.seated && p.b.thrown, 'a wobbly one swims'); let k = 0; while (!p.b.seated && k < 600) { p.go(1); k++; } ok(k >= HOLD.thrown * 60 - 2, `and is in the water a little longer for it (${(k / 60).toFixed(1)} s)`); ok(k < 240 && p.b.climbT > 0 && p.b.tube.wallow, 'then hauls out, tube wallowing'); p.go(60); ok(!p.b.tube.wallow && p.b.climbT <= 0, 'and is off again'); p.s.free();
  p = wound(true, false); ok(p.b.seated && !p.a.seated && p.saw('dunk').some(e => e.why === 'recoil'), 'you are asked too'); p.s.free();
  p = wound(false, false); ok(!p.b.seated && !p.a.seated, 'and it can be both of you'); p.s.free();
});

await part('card', () => {
  const p = pair(); p.go(3, { grab: true, ax: 1 }); const S = p.s.scuffle, g = p.a.grip, say = (brace, age, they, you) => { g.brace = brace; g.age = age; p.a.risky = you; p.b.risky = they; return S.card(p.a); };
  ok(say(0, .1, true, false) === 'PULL AWAY!', 'not wound up: pull'); ok(say(.5, .6, false, false) === 'PULL...', 'wound up, they are steady: not yet');
  ok(say(.5, .6, true, false) === 'LET GO!', 'they are tippy: now'); ok(say(.5, .6, true, true) === "YOU'RE TIPPY!", 'unless you are too'); ok(say(.5, 1.7, false, false) === 'ARMS GOING!', 'and arms do not last');
  p.b.knockT = 1; ok(say(.5, .6, true, false) !== 'LET GO!', 'nor in the moment after a knock'); p.s.free();
});

await part('out', () => {
  // thrown in with every tube taken away: three seconds and somebody comes for you
  const p = pair(), b = p.b, t = b.tube; p.s._unseat(b, { x: 0, y: 0, z: 0 }, p.a, 'toss'); p.s.scuffle.threw(b, t);
  let k = 0; for (; !b.seated && k < 400; k++) { for (const u of p.s.tubes) if (!u.rider) { const q = b.rider.translation(); u.body.setTranslation({ x: q.x, y: q.y + 6, z: q.z + 9 }, true); u.body.setLinvel({ x: 0, y: 0, z: 0 }, true); } p.go(1); }
  ok(b.seated && k <= 190, `never more than about three seconds in the water (${(k / 60).toFixed(1)})`); p.s.free();
});

await part('hop', () => {
  for (const [brace, reel] of [[0, false], [.4, true]]) {
    const p = pair(); p.go(10, { grab: true, ax: 1 }); steady(p.s, p.a, true); if (p.a.grip) p.a.grip.brace = brace; p.go(1, { grab: true, ax: 1 }, { hop: true });
    ok(!p.a.grip && p.b.seated && p.saw('slipgrip')[0]?.back === reel && p.a.reelT > 0 === reel, reel ? 'hop out of a wound-up grip and it is they who reel' : 'hop out of a slack one and you are simply free'); p.s.free();
  }
});

await part('hands', () => {
  let p = pair(); p.go(2, { fire: true, ax: 1 }); ok(p.a.grip, 'empty hands: the one button grabs at once'); p.s.free();
  p = pair(); p.s.debug?.give?.(p.a, 'squirt'); p.a.item ||= { id: 'squirt', uses: 3 }; const it = p.a.item;
  p.go(6, { fire: true, ax: 1 }); ok(!p.a.grip && p.a.reach?.to === p.b, 'something in them: the arm goes out first'); p.go(8, { fire: true, ax: 1 }); ok(p.a.grip?.other === p.b && p.a.item === it, 'and a hold grabs without using it'); p.s.free();
  p = pair({ gap: 6 }); p.a.item = { id: 'squirt', uses: 3 }; p.go(20, { fire: true, ax: 1 }); ok(!p.a.grip && !p.a.reach, 'nobody near: the button is the item\'s'); p.s.free();
  p = pair(); p.go(2, { grab: true, ax: 1 }); ok(p.a.grip, 'the old grab key still grabs'); p.s.free();
});

await part('fair', () => {
  // bots and one person: who starts on whom, and when
  let on = [], all = 0, early = 0, dry = 0;
  for (const seed of [2, 5, 9]) {
    const s = new Sim({ seed, players: [{}, ...bots(5)], river: R, countdown: 0, rowdy: true }), me = s.tubers[0], B = { cool: 1, hold: 0, lane: 0, laneT: 1, ax: 0, az: -1 }; let seat = -9; const mine = [];
    me.peace = true;
    for (let k = 0; k < 7200 && s.phase !== 'done'; k++) {
      me.bot = B; const i = s._bot(me); me.bot = null; s.step([{ ...i, grab: false }]);
      for (const e of s.events) { if (e.t === 'remount' && e.id === 0) seat = s.clock; if (e.t !== 'grab') continue; if (e.id !== 0) all++; else { mine.push(s.clock); if (s.time < 8) early++; if (s.clock - seat < 2.9) dry++; } }
      s.events.length = 0;
    }
    ok(mine.every((t, i) => !i || t - mine[i - 1] >= 7) && mine.length <= 6, `seed ${seed}: never two in seven seconds, never more than six (${mine.length})`); on.push(...mine); s.free();
  }
  ok(!early, 'nobody touches you in the first eight seconds'); ok(!dry, 'nor in the three after you climb back in'); ok(all >= on.length * 2, `most of it is with each other (${all} and ${on.length})`);
});

await part('races', () => {
  const run = (seed, stop = 7200) => { const s = new Sim({ seed, players: bots(6), countdown: 0, river: R, rowdy: true }), r = { grips: 0, wob: 0, wet: 0, bad: 0, fast: 0, sum: 0 }; for (let k = 0; k < stop && s.phase !== 'done'; k++) { s.step(); for (const e of s.events) { if (e.t === 'grab') r.grips++; if (e.t === 'toss') e.in ? r.wet++ : r.wob++; } s.events.length = 0; for (const t of s.tubers) { const g = t.grip; if (g && (g.other.grippedBy !== t || !g.other.seated && ++r.bad > 1 || g.age > 2.05)) r.bad += 9; const v = (t.tube?.body || t.rider).linvel(); if (Math.hypot(v.x, v.y, v.z) > 35) r.fast++; r.sum = (r.sum * 31 + t.s * 1000) % 1e9; } } r.t = s.time; r.done = s.phase === 'done'; s.free(); return r; };
  const A = [run(11), run(12)];
  for (const r of A) { ok(r.done && r.t < 115, `six bots get home (${r.t.toFixed(0)} s)`); ok(r.grips >= 6 && r.grips < 40, `they scrap, and not all day (${r.grips})`); ok(!r.bad, 'no arm holds a person who is not there'); ok(!r.fast, 'nothing flies'); }
  ok(A.some(r => r.wob) && A.some(r => r.wet), 'some wobble, some swim');
  ok(run(4, 1800).sum === run(4, 1800).sum, 'a seed plays the same twice');
});

await part('old', () => {
  for (const river of [CLASSIC, DAM_BREAK]) { const s = new Sim({ seed: 1, players: bots(2), river, rowdy: true }); ok(s.scuffle === null, 'the older rivers have never heard of any of this'); s.free(); }
  const s = new Sim({ seed: 1, players: bots(2), river: R, rowdy: false }); ok(s.scuffle === null, 'nor has a race against the clock'); s.free();
});
end();
