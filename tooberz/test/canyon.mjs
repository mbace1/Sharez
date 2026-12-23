// Whitewater Canyon in bare node: the course, its light, its water, whole races.
//   node test/canyon.mjs [facts light water races company]
import { Sim, initPhysics, DT, Water, CLASSIC, WHITEWATER as R, daylight, bots, suite } from './_game.mjs';

const { ok, part, end } = suite('canyon');
const TUBE = 1.2;                                  // a tube is 2.4 m across
await initPhysics();

await part('facts', () => {
  let narrow = 99, uphill = 0;
  for (let s = 0; s <= R.LENGTH; s += .5) { narrow = Math.min(narrow, R.halfW(s)); if (R.surfY(s + .5) > R.surfY(s)) uphill++; }
  ok(narrow > 3.5 * TUBE, `two tubes can always pass, with room to steer (narrowest ${(2 * narrow).toFixed(1)} m)`);
  ok(!uphill && R.surfY(0) - R.surfY(R.LENGTH) > 45, 'it only ever goes down, and a long way');
  const inside = (f, w) => Math.abs(f.u) + w * .5 < R.halfW(f.s) + .6;
  ok(R.TRAINS.every(f => inside(f, f.w)) && R.HOLES.every(f => inside(f, f.w)) && R.BOILS.every(f => inside(f, f.r)) && R.WHIRLPOOLS.every(f => inside(f, f.r)), 'waves, holes, boils and whirlpools are between the banks');
  ok(R.LEDGES.every(f => Math.abs(f.gu) + f.gw * .6 < R.halfW(f.s)), 'the gap in a ledge is in the river');
  ok(R.HOLES.every(f => R.halfW(f.s) - f.w * 1.1 + Math.abs(f.u) > 2.4 * TUBE), 'every hole has a way past it');
  const all = [...R.TRAINS, ...R.HOLES, ...R.LEDGES, ...R.BOILS, ...R.WHIRLPOOLS].map(f => f.s).concat(R.DROPS.map(d => d[0]));
  ok(all.every(s => s > R.START_S + 20 && s < R.LENGTH), 'nothing stands on the start or past the finish');
  const names = R.NAMES.map(n => n[0]);
  ok(names.length >= 5 && names.every((s, i) => s > (names[i - 1] ?? 0) && s < R.LENGTH) && new Set(R.NAMES.map(n => n[1])).size === names.length, 'the rapids are named once each, in river order');
  ok(names.every(s => [...R.RAPIDS, ...R.DROPS].some(([a]) => a - s > 2 && a - s < 20)), 'and each name is said just before the thing it names');
  for (const seed of [1, 2, 3]) {
    const P = R.populate(seed), shut = [];
    ok(P.rocks.length > 8 && [...P.rocks, ...P.crates, ...P.floats, ...P.mines].every(k => Math.abs(k.u) < R.halfW(k.s)), `seed ${seed}: everything in the river is in the river`);
    // walk the rows: somewhere across there must be a gap a tube fits through
    for (let s = 30; s < R.LENGTH; s += 1) {
      const near = P.rocks.filter(k => Math.abs(k.s - s) < k.r); let gap = 0, best = 0;
      for (let u = -R.halfW(s); u <= R.halfW(s); u += .2) { gap = near.some(k => Math.hypot(k.s - s, k.u - u) < k.r) ? 0 : gap + .2; best = Math.max(best, gap); }
      if (best < 3) shut.push(s);
    }
    ok(!shut.length, `seed ${seed}: rocks never shut the river ${shut.slice(0, 4)}`);
  }
});

await part('light', () => {
  const flat = o => Object.fromEntries(Object.entries(o).flatMap(([k, v]) => [v].flat(2).map((x, i) => [k + i, x])));
  const at = s => flat(daylight(s)), keys = Object.keys(at(0)), rows = [];
  for (let s = -60; s <= R.LENGTH + R.RUNOUT + 60; s += .5) rows.push(at(s));
  ok(rows.every(r => Object.keys(r).length === keys.length && keys.every(k => Number.isFinite(r[k]))), 'there is a whole light at every metre, and past both ends');
  const jumps = keys.filter(k => {
    const v = rows.map(r => r[k]), range = Math.max(...v) - Math.min(...v);
    return range > 0 && v.some((x, i) => i && Math.abs(x - v[i - 1]) > range * .025);       // half a metre may move it a fortieth of the way
  });
  ok(!jumps.length, 'the light never jumps: ' + jumps.slice(0, 5));
  ok(rows.every(r => r.dir1 > 5), 'the sun never goes under the horizon on its way across');
  const [a, b, c] = [daylight(20), daylight(R.LENGTH * .5), daylight(R.LENGTH)];
  ok(a.rain === 0 && b.rain === 0 && c.rain > .9, 'the storm is at the end, not before');
  const far = (p, q) => Math.hypot(...p.map((x, i) => x - q[i]));
  ok(far(a.fog, b.fog) > .1 && far(b.fog, c.fog) > .1, 'put-in, middle and take-out are three different hours');
});

await part('water', () => {
  const energy = S => { let e = 0; for (let j = S.j0; j < S.j1; j++) for (let i = 0, W = S.eta.length / S.rows; i < W; i++) { const c = j * W + i; if (S.deep[c] > 0) e += S.eta[c] ** 2; } return e; };
  // one splash in the quiet pool at the top, with everything that makes its own waves switched off
  const quiet = () => { const w = new Water([], R); w.surge.feats.length = 1; w.surge.walls.length = 0; w.focus(24, 24); return w; };
  const w = quiet(), x = R.cx(24), E = [];
  w.splash(x, -24, .6);
  let near = 0, far = 0;
  for (let k = 0; k < 360; k++) {
    w.step(DT); E.push(energy(w.surge));
    if (k === 8) near = Math.abs(w.surge.height(x, -24));
    far = Math.max(far, w.surge.height(R.cx(29), -29));
  }
  const top = Math.max(...E);
  ok(near > .15 && far > .02, `a splash digs a hole and sends a wave away (${near.toFixed(2)} m, ${far.toFixed(3)} m five metres off)`);
  ok(E.indexOf(top) < 30 && E[120] < top * .5 && E[359] < top * .03, `and it dies: ${(E[120] / top * 100).toFixed(0)}% after two seconds, ${(E[359] / top * 100).toFixed(1)}% after six`);
  const calm = quiet(); for (let k = 0; k < 120; k++) calm.step(DT);
  ok(energy(calm.surge) < 1e-9, 'water nobody touches stays flat');
  // a wave stays in the river it was made in
  ok(Math.abs(w.surge.height(x + 30, -24)) === 0, 'and never climbs out over the rock');
  // places where an eddy up the wall used to feed one corner until it stood 60 m high (v19)
  for (const [seed, at] of [[3, 420], [16, 336], [22, 524], [30, 343]]) {
    const v = new Water(R.populate(seed).rocks, R); v.focus(at, at + 4); let top = 0;
    for (let k = 0; k < 1500; k++) { if (k % 30 === 0 && k < 600) v.splash(R.cx(at + k % 47) + k / 30 * 7 % 13 - 6, -(at + k % 47), .6); v.step(DT); }
    for (const y of v.surge.eta) if (y > top || y < -top) top = Math.abs(y);
    ok(top < .8, `seed ${seed}: fifteen seconds after the last splash the water at ${at} m has settled (${top.toFixed(2)} m)`);
  }
  // two minutes of the roughest water with six tubes hammering it
  const P = R.populate(2), r = new Water(P.rocks, R); r.focus(440, 470);
  let hi = 0, e1 = 0, e2 = 0, bad = false;
  for (let k = 0; k < 7200; k++) {
    if (k % 20 === 0) r.splash(R.cx(450 + k % 40) + (k % 7) - 3, -(450 + k % 40), .8);
    r.press(R.cx(460), -460, 1, 4, -9);
    r.step(DT);
    if (k % 60 === 0) {
      const S = r.surge, e = energy(S); if (!Number.isFinite(e)) bad = true;
      if (k < 3600) e1 = Math.max(e1, e); else e2 = Math.max(e2, e);
      for (const y of S.eta) if (y > hi || y < -hi) hi = Math.abs(y);
    }
  }
  ok(!bad && hi < 2.5, `hammered for two minutes, no wave stands higher than ${hi.toFixed(2)} m`);
  ok(e2 < e1 * 1.5, `and the second minute holds no more energy than the first (${e1.toFixed(0)}, ${e2.toFixed(0)})`);
});

// Six bots, three seeds. `look` is a viewer reading water far ahead of the race, which must change nothing.
const race = (seed, look) => {
  const sim = new Sim({ seed, players: bots(6), countdown: 0, river: R, rowdy: true }), S = sim.water.surge;
  let n = 0, seated = 0, sig = 0, eta = 0, sane = true, rescues = 0, k = 0;
  const add = v => { sig = Math.imul(sig ^ Math.round(v * 1e6), 16777619) + (v * 1e3 | 0) | 0; };
  for (; k < 60 * 150 && sim.phase !== 'done'; k++) {
    sim.step();
    if (look && k % 7 === 0) { const z = -sim.leadS - k * 13 % 200; sim.water.foamAt(R.cx(-z), z); sim.water.breakAt(R.cx(-z), z); sim.water.height(R.cx(-z), z); }
    for (const e of sim.events) if (e.t === 'rescue') rescues++;
    sim.events.length = 0;
    for (const t of sim.tubers) if (!t.finished) { n++; if (t.seated) seated++; }
    if (k % 30 === 0) { for (const t of sim.tubers) { const p = t.rider.translation(); if (!Number.isFinite(p.x + p.y + p.z)) sane = false; add(p.x); add(p.y); add(p.z); } }
    if (k % 60 === 0) for (const y of S.eta) if (y > eta || y < -eta) eta = Math.abs(y);
  }
  for (const y of S.foam) add(y);
  for (const y of S.eta) add(y);
  const out = { sig, sane, eta, rescues, seated: seated / n, times: sim.tubers.map(t => t.finishT) };
  sim.free();
  return out;
};
await part('races', () => {
  for (const seed of [1, 2, 3]) {
    const r = race(seed);
    console.log(`  seed ${seed}: ${r.times.map(t => Math.round(t)).join('/')} s, seated ${(r.seated * 100).toFixed(0)}%, rescues ${r.rescues}, tallest wave ${r.eta.toFixed(2)} m`);
    ok(r.sane && r.eta < 2.5, `seed ${seed}: riders and water stay finite`);
    ok(r.times.every(t => t > 45 && t < 130), `seed ${seed}: all six finish, in a sane time`);
    ok(r.seated > .75, `seed ${seed}: and mostly in their tubes`);
    ok(r.rescues <= 12, `seed ${seed}: the river mostly looks after itself (${r.rescues} rescues)`);
    if (seed === 1) ok(race(1, true).sig === r.sig, 'the same seed again is the same race, wave for wave and foam for foam, whoever is looking');
  }
});

// One of the six has a player's hands (moved by the same brain): the others should be near them.
const ride = (seed, river = R) => {
  const sim = new Sim({ seed, players: [{}, ...bots(5)], countdown: 0, river, rowdy: true }), me = sim.tubers[0], brain = { cool: 1, hold: 0, lane: 0, laneT: 1, ax: 0, az: -1 };
  const near = []; let most = 0, towed = 0;
  for (let k = 0; k < 60 * 150 && !me.finished; k++) {
    me.bot = brain; const inp = sim._bot(me); me.bot = null; sim.step([inp]); sim.events.length = 0;
    if (k % 30 || sim.time < 8) continue;
    const others = sim.tubers.filter(t => t.bot && !t.finished); most = Math.max(most, others.filter(t => sim._company(t, t.s) === me).length);
    near.push(Math.min(...others.map(t => Math.abs(t.s - me.s)), 99)); if (sim.tubers.some(t => t.wakeSurf > .1)) towed++;
  }
  sim.free(); return { near, most, towed: towed / near.length, time: me.finishT };
};
await part('company', () => {
  const all = [2, 5, 8, 11].map(s => ride(s)), near = all.flatMap(r => r.near).sort((a, b) => a - b), mid = near[near.length >> 1], far = near.filter(d => d > 12).length / near.length;
  ok(mid < 6 && far < .25, `somebody is beside you most of the way down (half the time within ${mid.toFixed(1)} m, further than 12 m ${(far * 100).toFixed(0)}%)`);
  ok(all.every(r => r.most <= 2) && all.some(r => r.most > 0), 'two of them race you at a time, never the whole river');
  ok(all.every(r => r.time > 70 && r.time < 110), 'and the run is as long as it was: ' + all.map(r => r.time.toFixed(0)).join(' '));
  // the long tow is the canyon's: a tube 15 m back feels a wake here and nothing on the old river
  const tow = river => { const sim = new Sim({ seed: 3, players: [{}, {}], countdown: 0, river, rowdy: true }), [a, b] = sim.tubers; let got = 0;
    for (let k = 0; k < 30; k++) sim.step([]);
    const s = 60; for (const [t, x] of [[a, s + 15], [b, s]]) { const l = t.tube.wakeLine; Object.assign(l, { x: river.cx(s), y: 0, z: -x, nx: 0, nz: -1, strength: t === a ? 1 : 0, speed: 6 }); }
    Object.assign(b, { seated: true, bubbleT: 0 }); b.tube.wet = 8; b.tube.upY = 1; b.move.x = 0; b.move.z = -1; sim._surf(b); got = b.wakeSurf; sim.free(); return got; };
  const here = tow(R), there = tow(CLASSIC);
  ok(here > .3 && there === 0, `a wake pulls from 15 m back in the canyon (${here.toFixed(2)}), and not on the Original River (${there})`);
});
end();
