// LAST ONE AFLOAT and THREE SPEEDS. Bare node, about 90 seconds.
//   node test/last.mjs [arches out told hair danger lift bank splat fair races speeds old]
import { createHash } from 'node:crypto';
import { Sim, initPhysics, noInput, DT, WHITEWATER as R, CLASSIC, DAM_BREAK, River, load, suite, bots } from './_game.mjs';
const { LAST, BANK, arches } = await load('last'), { TOUR } = await load('tour'), { atPace, PACES } = River;
await initPhysics();
const { ok, part, end } = suite('last');
const RIVERS = [R, CLASSIC, DAM_BREAK], stay = () => noInput();

// people who do nothing, put where the test wants them. `hold` keeps them there: the river must not decide
function set(at, { river = R, players = at.map(() => ({})), seed = 3 } = {}) {
  const s = new Sim({ seed, players, countdown: 0, river, rowdy: true, last: true }), T = s.tubers, log = [];
  const put = (i, m) => { s.teleport(T[i], river.cx(m) + (i - (at.length - 1) / 2) * 2.2, -m, { x: 0, y: 0, z: 0 }); T[i].s = m; at[i] = m; };
  s.leadS = Math.max(...at); at.forEach((m, i) => put(i, m)); s.events.length = 0;
  return { s, T, L: s.last, log, put, go(secs, inp = [], each = null) { for (let k = 0; k < secs / DT; k++) { T.forEach((t, i) => { if (at[i] !== null && !t.finished) { put(i, at[i]); t.safeT = 0; } }); s.step(inp.map(o => ({ ...noInput(), ...o }))); log.push(...s.events.map(e => ({ ...e, at: s.time }))); s.events.length = 0; if (each?.()) break; } return this; }, saw: k => log.filter(e => e.t === k) };
}

await part('arches', () => {
  for (const r of RIVERS) for (let n = 2; n <= 6; n++) {
    const a = arches(r, n), bad = a.slice(0, -1).filter(s => r.DROPS.some(([d]) => s > d - LAST.room && s < d + 10));
    ok(a.length === n - 1 && a.at(-1) === r.LENGTH, `${r.name}, ${n} riders: one arch fewer than riders, the last over the finish`);
    ok(a.every((s, i) => !i || s - a[i - 1] > 35) && a[0] > r.LENGTH * .25 && !bad.length, `  room between them, none at once, none on a drop (${a.map(s => s | 0)})`);
  }
  // the World Tour: a level keeps its tram line, its hollow tree and its big fall clear (noArch)
  for (const { name, river: r, noArch = [] } of TOUR) for (let n = 2; n <= 8; n++) {
    const a = arches(r, n), bad = a.slice(0, -1).filter(s => r.DROPS.some(([d]) => s > d - LAST.room && s < d + 10) || noArch.some(([p, q]) => s > p && s < q));
    ok(a.length === n - 1 && !bad.length && a.every((s, i) => !i || s - a[i - 1] > 35), `${name}, ${n} riders: ${a.map(s => s | 0)}`);
  }
});

await part('out', () => {
  const p = set([0, 0, 0]), L = p.L, s0 = L.arch.s; p.put(0, s0 - 90); p.put(1, s0 - 94); p.put(2, s0 - 99); p.go(.2);
  ok(L.danger === -1 && !p.saw('danger').length, 'nobody is told anything while the next arch is a long way off');
  p.put(0, s0 - 40); p.put(1, s0 - 45); p.put(2, s0 - 50); p.go(2); ok(L.danger === 2 && p.saw('danger').length === 1 && p.saw('arch').length === 1, 'inside 55 m whoever is last is told, once');
  p.put(0, s0 + 1); p.go(.3); ok(!p.T[2].out && p.saw('through').length === 1, 'the first one through takes nobody out');
  p.put(1, s0 + 1); p.go(.1); const t = p.T[2];
  ok(t.out && t.finished && t.place === 3 && L.at === 1 && p.saw('out')[0]?.place === 3 && p.saw('out')[0].left === 2, 'when the last but one is through, the one behind is out, and places are filled from the back');
  ok(p.s.phase === 'run' && L.afloat().length === 2 && p.s.standings().at(-1) === t, 'the race goes on without them');
  p.put(0, L.arch.s - 20); p.put(1, L.arch.s - 30); p.go(2); p.put(0, L.arch.s + 1); p.go(.1);
  ok(p.s.phase === 'done' && p.T[0].place === 1 && p.T[1].place === 2 && p.saw('finish').length === 1 && p.saw('done').length === 1 && p.saw('out').length === 2, 'the last one afloat wins and the race ends there');
  const at = p.s.time; p.go(1); ok(p.T.map(q => q.place).join() === '1,2,3' && p.saw('out').length === 2 && p.saw('done').length === 1 && p.s.time >= at, 'and nothing is decided twice');
  p.s.free();
});

await part('told', () => {
  // overtaken on the line: b was ahead of c until just now
  const p = set([0, 0, 0]), L = p.L, s0 = L.arch.s; p.put(0, s0 - 10); p.put(1, s0 - 12); p.put(2, s0 - 16); p.go(3); ok(L.danger === 2, 'c has been last for three seconds');
  p.put(0, s0 + 2); p.put(2, s0 + 1); p.put(1, s0 - 5); const t0 = p.s.time; p.go(1.2); ok(L.danger === 1 && !p.T[1].out && p.saw('photo').length === 1, 'c slips through and b, who had no warning, is told and not yet out');
  p.go(3, [], () => p.T[1].out); ok(p.T[1].out && Math.abs(p.s.time - t0 - LAST.told) < .1, `and is out ${LAST.told} s after being told (${(p.s.time - t0).toFixed(2)})`); p.s.free();
  const q = set([s0 + 2, s0 - 5, s0 + 1]); q.go(1); q.put(1, s0 + 4); q.put(0, s0 + 9); q.go(1.7); ok(!q.T[1].out && q.L.danger !== 1, 'those seconds are there to be used: paddle past somebody and it is them'); q.s.free();
});

await part('hair', () => {
  const p = set([0, 0, 0]), s0 = p.L.arch.s; p.put(0, s0 - 5); p.put(1, s0 - 6); p.put(2, s0 - 7.2); p.go(3); p.put(0, s0 + 8); p.put(1, s0 + .4); p.put(2, s0 - .6);
  p.go(3); ok(!p.T[2].out && p.saw('photo').length === 1, 'a metre is too close to call: the arch waits, and says so');
  p.put(1, s0 + 2); p.put(2, s0 + 1.4); p.go(1); ok(!p.T.some(t => t.out), 'through together, and still nobody is out');
  p.put(1, s0 + 9); p.go(.1); ok(p.T[2].out, 'until one of them is clearly behind'); p.s.free();
  const q = set([0, 0, 0]); q.put(0, s0 + 8); q.put(1, s0 + 1); q.put(2, s0 + .6); q.go(20, [], () => q.T.some(t => t.out));
  ok(!q.T.some(t => t.out), 'closer than half a metre nobody is ever out'); q.put(1, s0 + 1.1); q.go(1); ok(q.T[2].out, 'but the longer it waits the less it takes'); q.s.free();
});

await part('danger', () => {
  const p = set([0, 0, 0]), s0 = p.L.arch.s; p.put(0, s0 - 20); p.put(1, s0 - 30); p.put(2, s0 - 30.2); p.go(.5); const first = p.L.danger;
  for (let k = 0; k < 20; k++) { p.put(1, s0 - 30 - .2 * (k % 2)); p.put(2, s0 - 30 - .2 * ((k + 1) % 2)); p.go(.1); }
  ok(p.L.danger === first && p.saw('danger').length === 1, 'two riders neck and neck do not make the warning flicker');
  p.put(first, s0 - 25); p.go(.1); ok(p.L.danger === 3 - first && p.saw('danger').length === 2, 'and it moves as soon as one is ahead'); p.s.free();
});

await part('lift', () => {
  const p = set([200, 160, 120]), t = p.T[2]; p.s.leadS = 200;
  p.s._rescue(t, 185, 'behind'); let at = -t.rider.translation().z; ok(at <= 160 - LAST.lift + .1 && at > 130, `an airlift stops short of whoever is next (${at | 0})`);
  p.put(2, 158); p.s._rescue(t, 190, 'swim'); at = -t.rider.translation().z; ok(at < 159, `and never passes them, however it was asked (${at.toFixed(1)})`); p.s.free();
  let passed = 0, n = 0; for (const seed of [4, 9]) { const s = new Sim({ seed, players: [{}, {}, ...bots(4)], countdown: 0, river: R, rowdy: true, last: true }); let was = new Map();
    for (let k = 0; k < 60 * 50 && s.phase !== 'done'; k++) { was = new Map(s.tubers.map(t => [t.id, t.s])); s.step([]); for (const e of s.events) if (e.t === 'rescue') { n++; const t = s.tubers[e.id]; if (s.tubers.some(o => o !== t && !o.finished && was.get(o.id) > was.get(t.id) + .5 && t.s > o.s)) passed++; } s.events.length = 0; } s.free(); }
  ok(n > 0 && !passed, `${n} airlifts in two races with two people asleep, nobody passed by one (${passed})`); ok(n < 30, 'and one airlift at a time, not one a frame');
});

// one rider out on the bank, two to throw at, held in the river ahead of the next arch
function heckler(river = R, players = [{}, {}, {}]) {
  const p = set([0, 0, 0], { river, players }), s0 = p.L.arch.s; p.put(0, s0 - 6); p.put(1, s0 - 9); p.put(2, s0 - 12); p.go(2.5); p.put(0, s0 + 12); p.put(1, s0 + 9); p.go(.2, [{}, {}, { fire: true }]); if (!p.T[2].out) throw Error('nobody went out');
  p.log.length = 0; return p;
}
await part('bank', () => {
  for (const river of RIVERS) {
    const p = heckler(river), t = p.T[2], N = {}; p.go(2, [N, N, { fire: true }]);
    ok(t.seated && t.tube.perch && !p.saw('throw').length, `${river.name}: whoever is out sits in a tube, and a button still down from the race throws nothing`);
    p.go(4, [N, N, N]); const s = -t.tube.body.translation().z, u = Math.abs(t.tube.body.translation().x - river.cx(s)) - river.halfW(s), o = p.T[t.bank.target];
    ok(u > 0 && u < 2 && Math.abs(s - o.s - BANK.ahead) < 3, `  at the water's edge, a little downriver of whoever they are after (${u.toFixed(1)} m out, ${(s - o.s).toFixed(1)} ahead)`);
    ok(t.bank.at.ok && t.item?.kind === 'balloon' && !p.saw('throw').length, '  with a balloon in hand, throwing nothing by themselves');
    p.go(3 / 60, [N, N, { fire: true }]); ok(p.saw('throw').length === 1 && p.saw('throw')[0].lob, '  one press is one throw');
    p.go(BANK.cool - .3, [N, N, N]); let n = 0; for (let k = 0; k < 8; k++) p.go(.1, [N, N, { fire: k % 2 === 1 }]), n = p.saw('throw').length; ok(n === 2, `  and then ${BANK.cool} s until the next (${n - 1})`);
    p.go(BANK.cool + .2, [N, N, N]); ok(t.item?.kind === 'mine', '  the third is a duck'); p.go(.1, [N, N, { fire: true }]); p.go(2, [N, N, N]); ok(p.s.mines.some(m => m.lobbed && m.owner === t), '  which floats where it lands');
    p.s.free();
  }
  // aiming: HOP goes along the line, a stick picks whoever is that way
  const p = heckler(), t = p.T[2], N = {}; p.go(1, [N, N, N]); const a = t.bank.target; p.go(1 / 60, [N, N, { hop: true }]); ok(t.bank.target === 1 - a, 'HOP: the next one along'); p.go(1, [N, N, N]); p.put(1 - a, p.T[a].s + 9); p.go(.1, [N, N, N]);
  const q = t.rider.translation(), w = p.T[a].rider.translation(), l = Math.hypot(w.x - q.x, w.z - q.z), m = p.T[1 - a].rider.translation(), l2 = Math.hypot(m.x - q.x, m.z - q.z);
  p.go(.2, [N, N, { ax: (w.x - q.x) / l, az: (w.z - q.z) / l }]); const one = t.bank.target; p.go(.2, [N, N, { mx: (m.x - q.x) / l2, mz: (m.z - q.z) / l2 }]); ok(one === a && t.bank.target === 1 - a, 'aim, or paddle, towards somebody: them'); p.s.free();
});

await part('splat', () => {
  const p = heckler(), t = p.T[2], N = {}; let landed = null; p.go(6, [N, N, N]); const o = p.T[t.bank.target], y = o.rider.linvel().y;
  p.T.forEach(q => q.tippy = 0); p.go(3 / 60, [N, N, { fire: true }]); const sh = p.s.shots.find(h => h.lob), T = sh.T;
  ok(T >= .8 && T <= 1.25, `a throw is about a second in the air (${T.toFixed(2)})`); p.go(T + .3, [N, N, N], () => !p.s.shots.includes(sh));
  landed = Math.hypot(sh.x - sh.tx, sh.z - sh.tz); ok(landed < 1.6, `and comes down where it was shown to (${landed.toFixed(2)} m off)`);
  ok(o.spareT > BANK.spare - .3, 'it lands on somebody who is not going anywhere'); const hits = t.stats.hits; ok(hits > 0, 'which counts as a hit');
  const n = o.stats.swims || 0, was = o.seated; for (let k = 0; k < 4; k++) { p.s.shots.push({ kind: 'balloon', lob: true, owner: t, age: 0, T: 1, x: o.rider.translation().x, y: o.rider.translation().y + 1, z: o.rider.translation().z, vx: 0, vy: -3, vz: 0 }); p.go(.4, [N, N, N]); }
  ok(o.seated === was && (o.stats.swims || 0) === n, `${BANK.spare} s before anything from the bank can knock them again`); void y; p.s.free();
});

const races = {};
await part('races', () => {
  const S = { len: [], first: [], warn: [], bank: 0, dunks: 0, lobs: 0, atDanger: 0, fast: 0, close: 1e9 };
  const race = (river, seed, n = 6, people = 0) => {
    const s = new Sim({ seed, players: Array.from({ length: n }, (_, i) => i < people ? {} : { bot: true }), countdown: 0, river, rowdy: true, last: true }), told = {}, h = createHash('sha1'); let outs = 0, bad = '', last = -9;
    for (let k = 0; k < 60 * 200 && s.phase !== 'done'; k++) {
      const A = s.last.afloat(), dn = s.last.danger; s.step([]);
      for (const e of s.events) {
        if (e.t === 'danger') told[e.id] ??= s.time;
        if (e.t === 'dunk') { S.dunks++; if (s.tubers[e.by]?.out && /balloon|mine/.test(e.why)) S.bank++; if (s.tubers[e.id].out) bad = 'dunked while out'; }
        if (e.t === 'throw' && e.lob) { S.lobs++; if (s.time - last < BANK.turn - .02) bad = 'two CPUs at once'; last = s.time; if (e.to === dn && A.length > 2) S.atDanger++; }
        if (e.t === 'out') { outs++; const t = s.tubers[e.id]; S.warn.push(s.time - told[e.id]); if (!(s.time - told[e.id] >= LAST.told - .02)) bad = 'out unwarned'; if (outs === 1) S.first.push(s.time); const ahead = Math.min(...s.tubers.filter(o => !o.out).map(o => o.s)); S.close = Math.min(S.close, ahead - t.s); for (const i in told) delete told[i]; }
      }
      s.events.length = 0;
      if (k % 10 === 0) for (const t of s.tubers) { const v = t.rider.linvel(), w = t.tube?.body.linvel() || v, p = t.rider.translation(); S.fast = Math.max(S.fast, Math.hypot(v.x, v.y, v.z), Math.hypot(w.x, w.y, w.z)); h.update(`${p.x},${p.z};`); }
    }
    if (s.phase !== 'done') bad = 'never ended'; if (outs !== n - 1 || s.tubers.map(t => t.place).sort().join('') !== '12345678'.slice(0, n)) bad ||= 'places'; if (s.tubers.some(t => t.out && t.s > s.river.LENGTH + s.river.RUNOUT)) bad ||= 'off the end';
    S.len.push(s.time); const hash = h.digest('hex'); s.free(); return { bad, hash, time: s.time };
  };
  for (const [river, seed, n, ppl] of [[R, 1, 6], [R, 2, 6, 2], [CLASSIC, 3, 5], [DAM_BREAK, 4, 6], [DAM_BREAK, 5, 3, 1], [atPace(R, 'flood'), 6, 6], [atPace(DAM_BREAK, 'lazy'), 7, 4]]) { const r = race(river, seed, n, ppl); ok(!r.bad, `${river.name} ${river.pace || ''} seed ${seed}, ${n} riders: ${r.bad}`); }
  const a = race(DAM_BREAK, 4), b = race(DAM_BREAK, 4); ok(a.hash === b.hash && a.time === b.time, 'the same seed is the same race');
  const mean = x => x.reduce((p, q) => p + q, 0) / x.length;
  ok(S.len.every(t => t > 35 && t < 130), `a race is ${Math.min(...S.len).toFixed(0)} to ${Math.max(...S.len).toFixed(0)} s`);
  ok(mean(S.first) > 15, `nobody is sent to the bank early (first out at ${mean(S.first).toFixed(0)} s)`);
  ok(S.close >= LAST.hair, `nobody has gone out by less than ${LAST.hair} m (${S.close.toFixed(2)})`);
  ok(S.lobs > 20 && S.bank < S.dunks * .35, `the bank teases, the river decides: ${S.bank} of ${S.dunks} swims are its doing, ${S.lobs} throws`);
  ok(!S.atDanger, `CPUs leave whoever is in danger alone (${S.atDanger})`); ok(S.fast < 25, `nothing over 25 m/s (${S.fast.toFixed(1)})`);
});

await part('speeds', () => {
  for (const r of RIVERS) { ok(atPace(r, 'white') === r && atPace(r) === r && atPace(r, 'nonsense') === r, `${r.name} at Whitewater is the river itself, not a copy`); for (const k of ['lazy', 'flood']) { const v = atPace(r, k); ok(v !== r && v === atPace(r, k) && v.id === r.id && v.pace === k && v.LENGTH === r.LENGTH && v.DROPS === r.DROPS, `  ${k}: the same river, other water`); } }
  // the second seed only runs to the winner
  const time = (river, seed) => { const s = new Sim({ seed, players: bots(4), countdown: 0, river, rowdy: true }); let top = 0; for (let k = 0; k < 60 * 200 && s.phase !== 'done' && !(seed > 1 && s.firstFinishT > 0); k++) { s.step(); s.events.length = 0; if (k % 6 === 0) for (const t of s.tubers) { const v = t.rider.linvel(); top = Math.max(top, Math.hypot(v.x, v.y, v.z)); } } const T = { win: s.firstFinishT, all: seed > 1 || s.tubers.every(t => t.finishT > 0), top }; s.free(); return T; };
  for (const r of RIVERS) {
    const T = Object.keys(PACES).map(k => [k, [1, 2].map(seed => time(atPace(r, k), seed))]), w = Object.fromEntries(T.map(([k, a]) => [k, (a[0].win + a[1].win) / 2]));
    ok(T.every(([, a]) => a.every(x => x.all)), `${r.name}: every CPU gets to the end at every speed`);
    ok(w.flood < w.white * .9 && w.lazy > w.white * 1.08, `  flood ${w.flood.toFixed(0)} s, white ${w.white.toFixed(0)} s, lazy ${w.lazy.toFixed(0)} s`);
    ok(T.every(([, a]) => a.every(x => x.top < 25)), `  nobody over 25 m/s (${Math.max(...T.flatMap(([, a]) => a.map(x => x.top))).toFixed(1)})`);
  }
});

await part('old', () => {
  const s = new Sim({ seed: 1, players: bots(4), river: R, rowdy: true }); ok(s.last === null && s.tubers.every(t => !t.out && !t.bank), 'no other race has arches, danger or a bank'); s.free(); void stay;
});
end();
