// KEEPERS AND BANGS: how long a toy lasts in the canyon with friends. Bare node, about a minute.
//   node test/toys.mjs [give wear miss rhythm gun cup drop drift pick crate hands gone bots same old]
import { Sim, initPhysics, noInput, WEAPONS, WHITEWATER as R, CLASSIC, DAM_BREAK, load, suite, bots } from './_game.mjs';
const { TOYS } = await load('toys');
await initPhysics();
const { ok, part, end } = suite('toys');
const near = (a, b, by) => Math.abs(a - b) <= by, len = v => Math.hypot(v.x, v.y, v.z), KEEP = ['paddle', 'noodle', 'squirt', 'plunger'], BANG = { balloon: 3, mine: 2, horn: 2, bubble: 1, homing: 1 };

// two people side by side on easy water, somebody else well ahead, and nothing else about
function pair({ river = R, rowdy = true, gap = 1.7, at = 100, kind = '' } = {}) {
  const s = new Sim({ seed: 3, players: [{}, {}, {}], river, countdown: 0, rowdy }), [a, b, c] = s.tubers, x = river.cx(at);
  s.crates.length = s.mines.length = s.floats.length = s.rocks.length = 0;
  const put = () => { s.teleport(a, x - gap / 2, -at, { x: 0, y: 0, z: -5 }); s.teleport(b, x + gap / 2, -at, { x: 0, y: 0, z: -5 }); for (const t of [a, b]) { t.safeT = 0; t.reelT = t.knockT = 0; t.hopCool = 9; } };
  s.teleport(c, x, -at - 40, { x: 0, y: 0, z: -5 }); put(); s.step([]); if (kind) { s._give(a, kind); a.cool = 0; } s.events.length = 0;
  return { s, a, b, c, put, log: [], go(n, ia = {}, ib = {}) { for (let i = 0; i < n; i++) { a.safeT = 0; s.step([{ ...noInput(), ...ia }, { ...noInput(), ...ib }, noInput()]); this.log.push(...s.events); s.events.length = 0; } return this; }, saw(t) { return this.log.filter(e => e.t === t); } };
}
const swing = (p, ax = 1) => { p.a.cool = 0; p.s._whack(p.a, p.a.item.kind); p.go(1, { ax }); };
const adrift = (p, x, z, o = {}) => { p.s.toys.push({ id: 90 + p.s.toys.length, kind: 'paddle', wear: 3 / 7, uses: 4, max: 7, x, y: p.s.water.height(x, z) + .08, z, age: 1, ang: 0, by: -1, vx: 0, vy: 0, vz: 0, up: false, ...o }); return p.s.toys.at(-1); };

await part('give', () => {
  const p = pair();
  for (const k of KEEP) { p.s._give(p.a, k); const it = p.a.item; ok(it.wear === 0 && it.uses === it.max && it.uses === TOYS.life[k] && (k === 'squirt') === (it.tank === 1), `a new ${k} has no wear on it`); }
  for (const k in BANG) { p.s._give(p.a, k); ok(p.a.item.uses === BANG[k] && p.a.item.wear === undefined, `a ${k} is ${BANG[k]} and gone`); }
  p.s._give(p.a, 'horn'); p.a.cool = 0; p.go(3, { fire: true, ax: -1 }); p.a.grabCool = 9; p.s._use(p.a, .2); ok(!p.a.item && !p.saw('snapitem').length, 'and gone it is'); p.s.free();
});

await part('wear', () => {
  for (const [kind, n] of [['paddle', 7], ['noodle', 8]]) {
    const p = pair({ kind }); let k = 0, was = 0, up = true;
    while (p.a.item && k < 12) { p.put(); p.a.aim = { x: 1, z: 0 }; k++; if (k === n) { p.b.reelT = 1; p.b.knockT = 0; } p.s._whack(p.a, kind); if (p.a.item) { up &&= p.a.item.wear > was && p.a.item.uses === n - k; was = p.a.item.wear; } p.go(1); }
    ok(k === n && up && near(was, 1 - 1 / n, 1e-9), `a ${kind} wears a little with every hit, and lasts ${n} (${k})`);
    ok(p.saw('snapitem').length === 1 && p.saw('snapitem')[0].kind === kind && p.saw('snapitem')[0].id === 0 && !p.b.seated, 'the last one snaps it, and still counts'); p.s.free();
  }
});

await part('miss', () => {
  for (const kind of ['paddle', 'noodle']) {
    const p = pair({ kind, gap: 5 }); for (let k = 0; k < 12; k++) swing(p, -1); ok(p.a.item?.wear === 0 && p.a.item.uses === TOYS.life[kind], `hitting nobody does not wear a ${kind}`); p.s.free();
  }
  const turn = (kind, hit) => { const p = pair({ kind, gap: hit ? 1.7 : 6, at: 128 }); let t = 0; for (let k = 0; k < 150; k++) { p.go(1, { ax: 1, fire: k > 1 && k < 4 }); if (p.a.tube) t += p.a.tube.body.angvel().y / 60 * 57.3; } p.s.free(); return Math.abs(t); };
  const m = turn('paddle', false), n = turn('noodle', false); ok(m > 110 && m < 330, `a paddle that hits nobody takes you a good way round (${m.toFixed(0)} degrees)`); ok(n < 90, `a noodle does not (${n.toFixed(0)})`);
  let out = 0; for (const at of [60, 90, 128, 150, 246]) { const p = pair({ kind: 'paddle', gap: 6, at }); swing(p, -1); p.go(60); if (!p.a.seated) out++; p.s.free(); } ok(out === 0, 'and never puts you in by itself on easy water');
});

await part('rhythm', () => {
  // somebody leaning on the button as fast as it goes
  for (const [kind, rest] of [['paddle', .9], ['noodle', 1]]) {
    const p = pair({ kind, gap: 6 }), at = []; for (let k = 0; k < 420; k++) { const n = p.saw('whack').length; p.go(1, { ax: -1, fire: k % 4 < 2 }); if (p.saw('whack').length > n) at.push(k / 60); }
    const g = at.slice(1).map((t, i) => t - at[i]); ok(g.length >= 4 && Math.min(...g) >= rest && Math.max(...g) < rest + .4, `${kind}: ${Math.min(...g).toFixed(2)} s between swings however fast you press`);
    const q = p.log.length; p.go(120, { ax: -1, fire: true }); ok(p.log.slice(q).filter(e => e.t === 'whack').length <= 1, 'and holding it down is one swing'); p.s.free();
  }
  const p = pair({ kind: 'plunger', gap: 6 }), T = []; let back = -9, least = 9; for (let k = 0; k < 600; k++) { const had = !!p.a.line; p.go(1, { ax: -1, fire: k % 4 < 2 }); if (had && !p.a.line) back = k; if (!had && p.a.line) { T.push(k); if (back > 0) least = Math.min(least, (k - back) / 60); } }
  ok(T.length >= 3 && least >= 1.2 && least < 1.5, `plunger: ${least.toFixed(2)} s after it is back`); ok(p.a.item.uses === 5 && p.saw('plungeoff').every(e => e.why === 'miss'), 'and all those misses were free'); p.s.free();
});

await part('gun', () => {
  const p = pair({ kind: 'squirt', gap: 7 }), on = { ax: -1, fire: true }; let n = 0; for (let k = 0; k < 300; k++) { p.go(1, on); if (p.a.squirting) n++; }
  ok(near(n / 60, TOYS.tank, .05), `the tank is ${(n / 60).toFixed(2)} s of water, and then the trigger has to come up`); ok(near(p.a.item.wear, TOYS.tank / 14, .01), 'which wears it by as much');
  p.go(1); p.a.item.tank = 0; p.go(105, { ax: -1 }); ok(near(p.a.item.tank, .5, .03), 'it fills from the river while you are not squirting'); p.go(120, { ax: -1 }); ok(p.a.item.tank === 1, `and is full ${TOYS.refill} s after it was dry`);
  let wet = 0; for (let k = 0; k < 9000 && p.a.item; k++) { if (k % 100 === 0) { p.s.teleport(p.c, R.cx(140), -140); p.put(); p.s.leadS = 140; } p.go(1, { ax: -1, fire: k % 300 < 90 }); if (p.a.squirting) wet++; } ok(!p.a.item && near((n + wet) / 60, 14, .1), `about ${((n + wet) / 60).toFixed(1)} s of squirting in all`); ok(p.saw('snapitem')[0]?.kind === 'squirt', 'and then it is done'); p.s.free();
});

await part('cup', () => {
  const p = pair({ kind: 'plunger', gap: 5 }); let k = 0; for (; p.a.item && k < 9; k++) { p.a.line = null; p.b.grippedBy = p.a.grip = null; p.put(); const u = p.a.item.uses; p.a.item.uses = u; p.a.cool = 0; p.a.press = ''; p.go(1, { ax: 1 }); p.a.cool = 0; p.go(16, { ax: 1, fire: true }); }
  ok(k === 5 && p.saw('thunk').length === 5 && p.saw('snapitem')[0]?.kind === 'plunger', `a plunger is good for five that stick (${k})`); ok(p.a.line?.to === p.b && !p.a.item, 'and the fifth is still holding'); p.s.free();
});

await part('drop', () => {
  for (const how of ['yank', 'steal', 'toss']) for (const kind of KEEP) {
    const p = pair({ kind }), it = p.a.item; it.uses = it.max / 2; it.wear = .5; const q = p.a.rider.translation();
    if (how === 'steal') { p.s._unseat(p.b, { x: 0, y: 0, z: 0 }, null, 'flip'); p.a.guest = p.b; p.b.rim = { host: p.a, tube: p.a.tube, k: 1, age: 1, nx: -1, nz: 0 }; p.s.scuffle.rim._steal(p.b, p.b.rim); } else p.s._unseat(p.a, { x: 0, y: 0, z: 0 }, p.b, how);
    const o = p.s.toys[0], e = p.s.events.find(e => e.t === 'dropitem'); ok(!p.a.item && p.s.toys.length === 1 && o.kind === kind && o.wear === .5 && e?.id === 0 && e.kind === kind && Number.isFinite(e.x + e.y + e.z), `${how}: the ${kind} floats off as worn as it was`); ok(Math.hypot(o.x - q.x, o.z - q.z) < .5, 'from where they were'); p.s.free();
  }
  // anything but a pair of hands, and you come up still holding it, exactly as worn. And it works from the water
  for (const [why, who] of [['flip', 0], ['crash', 0], ['bump', 1], ['mine', 1], ['paddle', 1], ['squirt', 1], ['recoil', 1]]) for (const kind of KEEP) {
    const p = pair({ kind }), it = p.a.item; it.uses = it.max / 2; it.wear = .5; p.s._unseat(p.a, { x: 0, y: 0, z: 0 }, who ? p.b : null, why); p.go(20);
    ok(!p.a.seated && p.a.item === it && it.wear === .5 && !p.s.toys.length, `${why}: the ${kind} stays in your hand`); p.s.free();
  }
  { const p = pair({ kind: 'paddle' }), it = p.a.item; p.s._unseat(p.a, { x: 0, y: 0, z: 0 }, p.a, 'toss'); ok(p.a.item === it, 'and your own doing never costs you it'); p.s.free(); }
  for (const kind in BANG) { const p = pair({ kind }); p.s._unseat(p.a, { x: 0, y: 0, z: 0 }, null, 'flip'); ok(p.a.item?.kind === kind && !p.s.toys.length, `a ${kind} stays with you, as it always has`); p.s.free(); }
  const w = pair({ kind: 'paddle', gap: 1.7 }); w.go(3, { ax: -1, fire: true }); if (!w.a.wind) w.s._use(w.a, .2); w.s._unseat(w.a, { x: 0, y: 0, z: 0 }, null, 'flip'); w.go(30); ok(!w.saw('whack').length, 'a swing that was on its way goes with it'); w.s.free();
  const m = pair({ gap: 6 }), sank = []; for (let k = 0; k < 6; k++) { m.s._give(m.a, 'noodle'); m.s.scuffle.toys.drop(m.a); sank.push(m.s.toys.length); } ok(Math.max(...sank) === TOYS.most && m.s.toys[0].id === 2, 'four afloat at most: the oldest sinks'); m.s.free();
  const h = pair({ kind: 'paddle' }); h.a.finished = true; h.s.scuffle.toys.drop(h.a); ok(!h.s.toys.length, 'nobody drops anything past the line'); h.s.free();
});

await part('drift', () => {
  // from all over the river: it stays on the water, off the rocks and off the bank, and it gets somewhere
  let n = 0, bank = 0, rock = 0, air = 0, bad = 0, slow = 0, far = 0;
  for (const seed of [2, 5]) {
    const s = new Sim({ seed, players: [{}], river: R, countdown: 0, rowdy: true }), S = s.scuffle.toys; s.step([]);
    for (let at = 30; at < R.LENGTH - 40; at += 17) for (const side of [-.95, 0, .95]) {
      const z = -at, x = R.cx(at) + side * R.halfW(at); s.toys.length = 0; const o = adrift({ s }, x, z, { by: -1, age: 0 }); n++;
      for (let k = 0; k < 480; k++) { s.water.t += 1 / 60; S._drift(o); const w = R.halfW(-o.z), top = s.water.height(o.x, o.z); if (Math.abs(o.x - R.cx(-o.z)) > w - .95) bank++; if (k > 5 && s.rocks.some(r => r.y + r.r > o.y - .5 && Math.hypot(r.x - o.x, r.z - o.z) < r.r + .1)) rock++; if (o.y > top + 3.5 || o.y < top - .01) air++; if (!Number.isFinite(o.x + o.y + o.z)) bad++; }
      const gone = -o.z - at; far += gone; if (gone < 4) slow++;
    }
    s.free();
  }
  ok(!bad && !bank, `never up the bank (${n} places, ${bank})`); ok(!rock, `nor through a rock (${rock})`); ok(!air, `always on the water, or falling to it (${air})`); ok(slow < n * .15 && far / n > 15, `and off down the river: ${(far / n).toFixed(0)} m in 8 s, ${slow} of them hardly moved`);
  const p = pair({ gap: 6, kind: 'paddle' }); p.s.scuffle.toys.drop(p.a); let k = 0; p.a.item = p.b.item = p.c.item = { kind: 'horn', uses: 2, max: 2 }; while (p.s.toys.length && k++ < 900) p.go(1); ok(near(k / 60, TOYS.afloat, .1), `it sinks after ${(k / 60).toFixed(1)} s`); p.s.free();
});

await part('pick', () => {
  const over = (o = {}) => { const p = pair({ gap: 6 }), t = p.a.tube.body.translation(); adrift(p, t.x + .8, t.z, o); return p; };
  let p = over(); p.go(1); const e = p.saw('pickup')[0]; ok(p.a.item?.kind === 'paddle' && p.a.item.uses === 4 && near(p.a.item.wear, 3 / 7, 1e-9) && p.a.item.max === 7 && !p.s.toys.length, 'touch it with empty hands and it is yours, as worn as it was'); ok(e?.from === 'river' && e.id === 0 && e.kind === 'paddle', 'and the game says where from'); p.s.free();
  p = over(); p.s._give(p.a, 'horn'); p.go(10); ok(p.a.item.kind === 'horn' && p.s.toys.length === 1, 'never swapped for what you have'); p.s.free();
  p = over({ age: 0 }); p.go(20); ok(!p.a.item, 'not in the moment it leaves somebody\'s hand'); p.s.free();
  p = pair({ gap: 6 }); const b = p.a; p.s._unseat(b, { x: 0, y: 0, z: 0 }, null, 'flip'); b.rider.setLinvel({ x: 0, y: 0, z: -4 }, true); b.overT = -9; let q = b.rider.translation(); p.go(20); q = b.rider.translation(); adrift(p, q.x + .5, q.z, { y: q.y }); p.go(1); ok(b.item?.kind === 'paddle' && !b.seated, 'swimming, too'); p.s.free();
  // whoever dropped it waits two seconds; anybody else does not
  for (const [who, least, most] of [[0, 1.95, 2.1], [1, .35, .5]]) { p = pair({ gap: 6, kind: 'noodle' }); p.s.scuffle.toys.drop(p.a); const t = who ? p.b : p.a; let k = 0; while (!t.item && k++ < 200) { const w = t.tube.body.translation(), o = p.s.toys[0]; o.x = w.x; o.z = w.z; o.y = w.y; o.up = false; p.go(1); } ok(k / 60 > least && k / 60 < most, `${who ? 'somebody else has it after' : 'whoever dropped it waits'} ${(k / 60).toFixed(2)} s`); p.s.free(); }
  p = over(); p.a.bubbleT = 2; p.go(5); ok(!p.a.item, 'not from inside a bubble'); p.s.free();
  p = pair({ gap: 6 }); const x = p.a.tube.body.translation(); adrift(p, x.x + .3, x.z, { kind: 'squirt', uses: 6, max: 14, wear: 8 / 14 }); p.go(1); ok(p.a.item?.tank === 1, 'a squirt gun comes out of the river full'); p.s.free();
});

await part('crate', () => {
  const at = (kind, wear) => { const p = pair({ gap: 6, kind }), it = p.a.item; if (wear !== undefined) { it.wear = wear; it.uses = it.max * (1 - wear); } const t = p.a.tube.body.translation(); p.s.crates.push({ id: 0, s: -t.z, u: 0, x: t.x, z: t.z, respawn: 0 }); p.it = it; p.go(1); return p; };
  // v35: a crate always changes what you hold, for something else, however good what you had was
  for (const kind of [...KEEP, 'horn', 'balloon']) for (const wear of KEEP.includes(kind) ? [5 / 7, 0] : [undefined]) {
    const p = at(kind, wear), got = p.saw('pickup')[0]; ok(p.a.item && p.a.item !== p.it && p.a.item.kind !== kind && got?.kind === p.a.item.kind && got.was === kind && p.s.crates[0].respawn > 6 && !p.saw('mend').length, `a crate swaps a ${wear ? 'worn ' : ''}${kind} for a ${p.a.item?.kind}`); p.s.free();
  }
  { const p = at('paddle', 0); p.s.free(); const q = pair({ gap: 6, kind: 'squirt' }), t = q.a.tube.body.translation(); q.a.item.tank = 1; q.go(4, { ax: -1, fire: true }); const it = q.a.item; const w = q.a.tube.body.translation(); q.s.crates.push({ id: 0, s: -w.z, u: 0, x: w.x, z: w.z, respawn: 0 }); q.go(1, { ax: -1, fire: true }); ok(q.a.item === it && q.s.crates[0].respawn <= 0, 'but never out of your hands in the middle of using it'); q.s.free(); }
  const q = pair({ gap: 6 }), t = q.a.tube.body.translation(); q.s.crates.push({ id: 0, s: -t.z, u: 0, x: t.x, z: t.z, respawn: 0 }); q.go(1); ok(q.a.item && q.saw('pickup')[0] && !q.saw('pickup')[0].from, 'empty hands get a toy, as ever'); q.s.free();
});

await part('hands', () => {
  for (const kind of KEEP) { const p = pair({ kind, gap: 2.3 }), it = p.a.item; p.go(14, { ax: 1, fire: true }); ok(p.a.grip?.other === p.b && p.a.item === it && it.wear === 0, `a ${kind} in your hand: a hold still grabs a friend, and does not use it`); p.s.free(); }
});

await part('bots', () => {
  // whole races: it all happens, nothing is left behind, and nobody holds two things
  const n = { dropitem: 0, snapitem: 0, mend: 0, river: 0, grab: 0 }; let bad = '', fast = 0, hand = 0, all = 0, most = 0;
  for (const seed of [6, 11, 12, 21]) {
    const s = new Sim({ seed, players: bots(6), countdown: 0, river: R, rowdy: true });
    for (let k = 0; k < 7200 && s.phase !== 'done'; k++) {
      s.step(); for (const e of s.events) { if (e.t in n) n[e.t]++; if (e.t === 'pickup' && e.from) n.river++; if (['dropitem', 'snapitem', 'mend', 'pickup'].includes(e.t) && (!Number.isFinite(e.x + e.y + e.z) || !WEAPONS[e.kind])) bad = 'no place for ' + e.t; } s.events.length = 0;
      most = Math.max(most, s.toys.length); for (const o of s.toys) if (!Number.isFinite(o.x + o.y + o.z) || o.wear < 0 || o.wear > 1 || Math.abs(o.x - R.cx(-o.z)) > R.halfW(-o.z)) bad = 'a toy out of the river';
      for (const t of s.tubers) { fast = Math.max(fast, len(t.rider.linvel())); if (t.finished) { if (t.item) bad = 'home with a toy'; continue; } all++; const it = t.item; if (!it) continue; hand++; if (!(it.uses > 0) || it.uses > it.max || KEEP.includes(it.kind) && !near(it.wear, 1 - it.uses / it.max, 1e-6)) bad = `${it.kind} ${it.uses} ${it.wear}`; }
    }
    ok(s.phase === 'done' && s.firstFinishT < 105, `they get home (${s.firstFinishT.toFixed(0)} s)`); s.free();
  }
  ok(!bad, 'everything adds up: ' + bad); ok(fast < 25, `nothing flies (${fast.toFixed(0)} m/s)`); ok(most <= TOYS.most, `never more than four afloat (${most})`); ok(hand / all > .4 && hand / all < .75, `something in hand ${(100 * hand / all).toFixed(0)}% of the race`);
  ok(n.dropitem > 3 && n.river > 1 && n.mend > 2 && n.snapitem > 3, `in four races: dropped ${n.dropitem}, fished out ${n.river}, mended ${n.mend}, worn out ${n.snapitem}`); ok(n.grab > 36, `and hands are still the main event (${n.grab} grips)`);
});

await part('same', () => {
  const run = () => { const s = new Sim({ seed: 11, players: bots(6), countdown: 0, river: R, rowdy: true }); let h = 0, n = 0; const mix = v => { h = Math.imul(h ^ Math.round(v * 1e6), 16777619); }; for (let k = 0; k < 4200; k++) { s.step(); n += s.events.filter(e => e.t === 'dropitem').length; s.events.length = 0; for (const t of s.tubers) { const p = t.rider.translation(); mix(p.x); mix(p.z); mix(t.item?.wear || 0); } for (const o of s.toys) { mix(o.x); mix(o.z); } } s.free(); return h + ':' + n; };
  const a = run(); ok(a === run() && !a.endsWith(':0'), 'a seed plays the same twice, floating toys and all: ' + a);
});

await part('old', () => {
  for (const [river, rowdy] of [[CLASSIC, true], [DAM_BREAK, true], [R, false], [CLASSIC, false]]) {
    const s = new Sim({ seed: 1, players: [{}, {}], river, rowdy, countdown: 0 }), t = s.tubers[0]; s.step([]);
    for (const k of KEEP.slice(0, 3)) { s._give(t, k); ok(t.item.uses === WEAPONS[k].uses && !('wear' in t.item) && !('tank' in t.item), `${river.id}${rowdy ? '' : ', against the clock'}: a ${k} is what it always was`); }
    s._give(t, 'paddle'); t.cool = 0; s._use(t, .2); ok(t.item.uses === 3, 'and a miss costs a swing'); s._unseat(t, { x: 0, y: 0, z: 0 }, null, 'flip'); ok(t.item?.kind === 'paddle' && !s.toys.length, 'and nobody drops anything'); s.free();
  }
});
end();
