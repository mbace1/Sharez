// TRICKS (js/tricks.js): hop on the lip of a wave, land it flat, shoot forward.
//   node test/tricks.mjs [lip] [pays] [steer] [where]
import { Sim, initPhysics, CLASSIC, WHITEWATER, load, suite, bots } from './_game.mjs';
const { ok, part, end } = suite('TRICKS'), { TOUR } = await load('tour'), { TRICK } = await load('tricks');
await initPhysics();
const hand = o => ({ mx: 0, mz: 0, ax: 0, az: 0, fire: false, hop: false, grab: false, ...o }), KALJA = TOUR[0].river;
const race = (seed, river = KALJA, n = 1) => new Sim({ seed, players: [{}, ...bots(n)], countdown: 0, river, rowdy: true });
const speed = t => { const v = t.tube.body.linvel(); return Math.hypot(v.x, v.z); };

await part('lip', async () => {
  const s = race(1), t = s.tubers[0]; let ups = 0, hops = 0, told = 0;
  for (let k = 0; k < 90; k++) s.step([hand({ mz: -1 })]);
  // on water that is not throwing anybody, a hop is a hop, on the very step it is asked for
  for (let k = 0; k < 600 && (t.lipT < .4 || Math.abs(t.tube.body.linvel().y) > .25 || t.tube.wet < 6); k++) s.step([hand({})]);
  s.events.length = 0; s.step([hand({ hop: true })]); hops = s.events.filter(e => e.t === 'hop').length; ups = s.events.filter(e => e.t === 'trick' && e.what === 'up').length;
  ok(hops === 1 && !ups, `a hop on quiet water is a plain one, at once (${hops} hops, ${ups} tricks)`);
  for (let k = 0; k < 120; k++) s.step([hand({ mz: -1 })]);
  let n = 0; for (let k = 0; k < 1800 && n < 3; k++) { s.events.length = 0; const go = t.seated && t.lipT > 0 && t.lipT < .1 && t.hopCool <= 0; s.step([hand({ mz: -1, hop: go })]); for (const e of s.events) if (e.t === 'trick' && !e.id) { if (e.what === 'up') { ok(go, 'a trick starts on the press that asked for it'); n++; } if (e.what === 'lip') told++; } }
  ok(n === 3, `a hop just as the wave lets go is a trick (${n})`); ok(told >= 1 && told < 20, `and somebody new is told when (${told})`);
  s.free();
});

await part('pays', async () => {
  const gain = []; let best = 0, n = 0;
  for (const seed of [2, 3, 5]) { const s = race(seed), t = s.tubers[0], brain = { cool: 1, hold: 0, lane: 0, laneT: 1, ax: 0, az: -1 }; let last = 0;
    for (let k = 0; k < 60 * 25 && !t.finished; k++) { s.events.length = 0; last = t.seated ? speed(t) : 0; t.bot = brain; const i = s._bot(t); t.bot = null; i.fire = i.grab = false; i.hop = t.seated && t.lipT < .12 && t.hopCool <= 0; s.step([i]);
      for (const e of s.events) if (e.t === 'trick' && !e.id && e.what === 'land') { best = Math.max(best, e.n); if (e.clean && t.seated) gain.push(speed(t) - last); } }
    s.free(); }
  const s = race(6), t = s.tubers[0]; t.chain = 3; t.chainT = 9; t.lipT = 9; for (let k = 0; k < 200 && !n; k++) { t.hopCool = 0; s.events.length = 0; const go = t.lipT > .4 && t.tube.wet > 5; s.step([hand({ hop: go })]); if (s.events.some(e => e.t === 'hop')) n = 1; if (t.lipT < .1) t.lipT = 9; }
  ok(n && !t.chain, 'a plain hop breaks the run of them');
  { const b = t.tube.body; for (let k = 0; k < 200 && (t.lipT < .3 || t.tube.wet < 6 || !t.seated); k++) s.step([hand({})]); t.hopCool = 0; t.stallT = 3; b.setLinvel({ x: 0, y: 2, z: 0 }, true); s.events.length = 0; s.step([hand({ hop: true })]); ok(!s.events.some(e => e.t === 'trick' && e.what === 'up' && !e.id), 'held in one place there is nothing to do a trick off'); }
  ok(gain.length > 5, `tricks get landed (${gain.length})`); ok(gain.reduce((a, b) => a + b, 0) / gain.length > .6, `a flat landing shoots you forward (${(gain.reduce((a, b) => a + b, 0) / gain.length).toFixed(2)} m/s)`);
  ok(best >= 2 && best <= TRICK.most, `and one after another counts up (${best})`); s.free();
});

await part('steer', async () => {
  // it answers a turn quicker, and going straight is worth just what it was
  const s = race(3), t = s.tubers[0], T = s.tricks; for (let k = 0; k < 120; k++) s.step([hand({ mz: -1 })]);
  const f = {}, p = t.tube.body.translation(); s.water.flow(p.x, p.z, f); const l = Math.hypot(f.x, f.z), ax = -f.z / l, az = f.x / l, go = (k, dt = 0) => { t.tube.body.setLinvel({ x: f.x * (1 - dt) + ax * k, y: 0, z: f.z * (1 - dt) + az * k }, true); };
  const push = (x, z, who = t) => { const e = T.drive(who, x, z); return { across: e.x * ax + e.z * az, along: e.x * f.x / l + e.z * f.z / l }; };
  go(-2); ok(push(ax, az).across > 1.5, 'the first stroke against your own slide bites'); t.pushT = 1; go(2); ok(Math.abs(push(ax, az).across) < .01, 'held the way you are going it is worth what it was');
  t.pushT = 1; go(0, .5); const e = push(f.x / l, f.z / l); ok(!e.across && !e.along, 'and going straight down the river is never worth more'); go(-2); const d = push((f.x / l + ax) * .7, (f.z / l + az) * .7); ok(Math.abs(d.along) < 1e-6 && d.across > .5, 'on a slant only the part across is');
  ok(!push(-ax, -az, s.tubers[1]).across, 'the CPUs paddle as they did'); s.free();
});

await part('where', async () => {
  const daily = new Sim({ seed: 1, players: [{}], countdown: 0, river: CLASSIC }), old = new Sim({ seed: 1, players: bots(2), countdown: 0, river: CLASSIC, rowdy: true });
  ok(!daily.tricks && !old.tricks, 'none in the Daily Rush, none on the Original River'); daily.free(); old.free();
  const run = (river) => { const s = race(4, river, 3); let n = 0, h = ''; for (let k = 0; k < 1500; k++) { s.events.length = 0; s.step([hand({ mz: -1, hop: k % 40 === 0 })]); n += s.events.filter(e => e.t === 'trick' && e.id).length; } for (const t of s.tubers) { const p = t.rider.translation(); h += p.x + ',' + p.z + ';'; } s.free(); return [n, h]; };
  const a = run(KALJA), b = run(KALJA), c = run(WHITEWATER); ok(a[0] > 0, `CPUs on the tour do them (${a[0]})`); ok(a[1] === b[1], 'the same seed and hands make the same race'); ok(c[0] === 0, 'CPUs in the canyon ride as they always did');
});
end();
