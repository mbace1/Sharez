// What the canyon does to ONE rider: nothing keeps you, and leaning at the high side works.
//   node test/canyon-ride.mjs [traps lean]
import { Sim, initPhysics, TUNE, WHITEWATER as R, bots, suite } from './_game.mjs';

const { ok, part, end } = suite('canyon ride');
await initPhysics();

await part('traps', () => {
  // Dropped into the worst place of everything that holds water back, twice: hands off, and
  // paddling for the middle of the river. Holes and pours must let go of you on their own. An eddy
  // or a boulder may keep somebody who does nothing (that is what an eddy is), but only until the
  // airlift, and never a paddler.
  const slow = { free: [0, ''], eddy: [0, ''], paddle: [0, ''] }, seen = {}; let kept = 0, free = 0;
  for (const seed of [2, 3]) for (const paddling of [false, true]) {
    const sim = new Sim({ seed, players: [{}], countdown: 0, river: R, rowdy: true }), t = sim.tubers[0];
    sim.crates.length = sim.mines.length = sim.floats.length = 0;
    sim.step();
    const clear = (x, s) => !sim.rocks.some(k => Math.hypot(k.x - x, k.s - s) < k.r + 1.2);
    const spots = [
      ...R.HOLES.map(h => ['hole', h.s + 2.2 * h.z, h.u]),
      ...R.LEDGES.map(h => ['ledge', h.s + 2.2, -h.gu]),
      ...R.DROPS.map(([s, h]) => ['pour', s + 3 + h * .5, 0]),
      ...sim.water.surge.eddies.map(e => ['eddy', e.s, e.x - R.cx(e.s)]),
      ...sim.rocks.filter(k => k.r > 1.5).map(k => ['boulder', k.s - k.r - 2, k.u]),       // square on to its face
    ].filter(([, at, u]) => clear(R.cx(at) + u, at)).sort((a, b) => a[1] - b[1]);          // downstream only, or the airlift thinks we fell behind
    for (const [kind, at, u] of spots) {
      seen[kind] = (seen[kind] || 0) + 1;
      const hw = R.halfW(at) - 1.4, inp = [{ mx: 0, mz: paddling ? -.8 : 0 }];
      sim.teleport(t, R.cx(at) + Math.max(-hw, Math.min(hw, u)), -at); t.stallT = 0; t.bestS = at;
      let k = 0, out = false;
      for (; k < 60 * 20 && t.s < at + 6 && !out; k++) { if (paddling) inp[0].mx = Math.max(-.7, Math.min(.7, (R.cx(t.s) - t.rider.translation().x) * .3)); sim.step(inp); out = sim.events.some(e => e.t === 'rescue'); sim.events.length = 0; }
      const to = slow[paddling ? 'paddle' : kind === 'eddy' || kind === 'boulder' ? 'eddy' : 'free'];
      if (to === slow.free) { free++; if (k > 480) kept++; }
      if (k / 60 > to[0]) { to[0] = k / 60; to[1] = `${kind} at ${at.toFixed(0)}, seed ${seed}${out ? ', airlifted' : ''}`; }
    }
    sim.free();
  }
  for (const k in slow) console.log(`  ${{ free: 'hands off in a hole or under a pour', eddy: 'hands off in an eddy', paddle: 'paddling, anywhere' }[k]}: ${slow[k][0].toFixed(1)} s at worst (${slow[k][1]})`);
  ok(seen.hole > 20 && seen.pour > 20 && seen.eddy > 60 && seen.boulder > 10 && seen.ledge > 0, 'every hole, ledge, pour, eddy and boulder was tried');
  ok(kept <= free * .06, `holes, ledges and pours let a hands-off rider go inside eight seconds (${kept} of ${free} did not)`);
  ok(slow.eddy[0] < 19, 'nothing keeps one much past the airlift');
  ok(slow.paddle[0] < 8, 'and anybody who paddles is out of anything in eight');
});

await part('lean', () => {
  // The same bots, with one habit changed: what they do with the stick once a wave has tipped them.
  const ride = always => {
    let dunks = 0, saves = 0;
    for (const seed of [1]) {
      const sim = new Sim({ seed, players: bots(6), countdown: 0, river: R, rowdy: true }), bot = sim._bot.bind(sim);
      sim._bot = t => { const i = bot(t); if (t.seated && t.tip > .3) { i.mx = always ? t.tipX : 0; i.mz = always ? t.tipZ : 0; } return i; };
      for (let k = 0; k < 9000 && sim.phase !== 'done'; k++) { sim.step(); for (const e of sim.events) if (e.t === 'dunk' && e.by < 0) dunks++; sim.events.length = 0; }
      for (const t of sim.tubers) saves += t.stats.saves;
      sim.free();
    }
    return { dunks: dunks / 6, saves: saves / 6 };
  };
  const never = ride(false), lean = ride(true);
  console.log(`  the river dunks you ${never.dunks.toFixed(1)} times a run if you never lean, ${lean.dunks.toFixed(1)} if you always do`);
  ok(lean.dunks < never.dunks * .6 && never.dunks > 1, 'leaning at the high side clearly keeps you in the tube');
  ok(lean.saves > never.saves, 'and it is counted as a save');
  ok(TUNE.highSide > 0, 'by a rider throwing their weight, not by luck');
});
end();
