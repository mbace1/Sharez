// The rules, in bare node: no browser, no GPU, no clock.
//   node test/core.mjs
import { Sim, initPhysics, DT, noInput, TUNE, WEAPONS, WEAPON_IDS } from '../js/sim.js?v=14';
import { Water } from '../js/water.js?v=14';
import * as R from '../js/river.js?v=14';
import { readFileSync } from 'node:fs';
import { notes, LOOP } from '../js/music.js?v=18';

let fails = 0, n = 0;
const ok = (c, msg) => { n++; if (!c) { fails++; console.log('  FAIL ' + msg); } };
const run = (sim, secs, inputs) => { for (let i = 0; i < secs * 60; i++) { sim.step(typeof inputs === 'function' ? inputs(i) : inputs); } };
const finite = sim => sim.tubers.every(t => { const p = t.rider.translation(), q = t.tube ? t.tube.body.translation() : p; return Number.isFinite(p.x + p.y + p.z + q.x + q.y + q.z); });

await initPhysics();
// hand over a weapon ready to use (a real pickup has a quarter-second before it fires)
const give = (sim, t, kind) => { sim._give(t, kind); t.cool = 0; };

// ── the river ──────────────────────────────────────────────────────────────
{
  let mono = true, lane = true, f = { x: 0, z: 0 }, down = true;
  for (let s = 0; s < R.LENGTH; s += 1) {
    if (R.surfY(s + 1) > R.surfY(s)) mono = false;
    if (R.halfW(s) < 4) lane = false;
    R.flow(R.cx(s), -s, f);
    if (f.z > -1 && !R.WHIRLPOOLS.some(w => Math.abs(w.s - s) < w.r * 2)) down = false;
  }
  ok(mono, 'the water never runs uphill');
  ok(lane, 'the river is never narrower than a lane');
  ok(down, 'mid-stream the current always runs downstream');
  ok(R.surfY(0) - R.surfY(R.LENGTH) > 15, 'the course drops a real height');
  const g = R.terrainGrid();
  ok(g.pos.every(Number.isFinite) && g.idx.length % 3 === 0, 'the terrain grid is whole');
  ok(R.ground(R.cx(100), -100) < R.surfY(100) - 1 && R.ground(R.cx(100) + R.halfW(100) + 3, -100) > R.surfY(100), 'bed under the water, bank above it');
  const a = R.populate(3), b = R.populate(3), c = R.populate(4);
  ok(JSON.stringify(a) === JSON.stringify(b) && JSON.stringify(a) !== JSON.stringify(c), 'a course is its seed');
  ok(a.rocks.every(k => Math.abs(k.u) < R.halfW(k.s)) && a.rocks.length > 15, 'rocks are in the river');
  ok(a.crates.length >= 30 && a.crates[0].s < 45, 'crates all the way down, the first cluster right after the start');
  ok(a.mines.length >= 8 && a.mines.length < a.crates.length, 'wild duck mines are the rarer thing');
  ok(!a.crates.some(c => a.rocks.some(k => Math.hypot(k.s - c.s, k.u - c.u) < k.r + 0.5)), 'no crate is inside a rock');
  ok(!a.rocks.some(k => R.DROPS.some(([d]) => Math.abs(k.s - d) < 7)), 'no rock stands on a drop');
}

// ── the water ──────────────────────────────────────────────────────────────
{
  const rock = { s: 100, u: 0, r: 1.2, x: R.cx(100), z: -100 };
  const w = new Water([rock]), flat = new Water([]), f = { x: 0, z: 0 }, g = { x: 0, z: 0 };
  ok(w.height(rock.x, rock.z + 1.3) > flat.height(rock.x, rock.z + 1.3) + 0.1, 'water piles up on the upstream face of a rock');
  w.flow(rock.x, rock.z - 2.2, f); flat.flow(rock.x, rock.z - 2.2, g);
  ok(Math.abs(f.z) < Math.abs(g.z) * 0.5, 'and goes slack in the eddy behind it');
  w.flow(rock.x + 0.5, rock.z + 1.8, f); flat.flow(rock.x + 0.5, rock.z + 1.8, g);
  ok(f.x > g.x + 0.3, 'the current bends round the rock');
  const [d, h] = R.DROPS[1];
  flat.flow(R.cx(d + 5), -(d + 5), f);
  ok(f.z > 0, 'under a big drop the surface runs back upstream');
  flat.flow(R.cx(d + 14), -(d + 14), f);
  ok(f.z < -2, 'and lets go again a few metres on');
  const x = R.cx(50), h0 = flat.height(x + 3, -50);
  flat.splash(x, -50, 0.6);
  let peak = 0; for (let i = 0; i < 80; i++) { flat.step(DT); peak = Math.max(peak, flat.height(x + 3, -50) - R.waterY(x + 3, -50, flat.t)); }
  ok(peak > 0.12, `a splash sends a ring that lifts the water three metres away (${peak.toFixed(2)})`);
  for (let i = 0; i < 200; i++) flat.step(DT);
  ok(flat.ripples.length === 0, 'and then it is gone');
}

// A boulder's eddy can span more than one 8 m bucket.
{
  const x = R.cx(48), rock = { s: 39.9, x, z: -39.9, r: 2.8 };
  const flow = new Water([rock]).flow(x, -48.1, {});
  const free = new Water().flow(x, -48.1, {});
  ok(Math.abs(flow.z) < 0.8 * Math.abs(free.z), 'the lee of a big rock does not cut out at a bucket boundary');
  const w = new Water();
  for (let i = 0; i < 50; i++) w.splash(x, -48, 0.1);
  w.step(1);
  ok(w.ripples.length === 40 && w.height(x, -48) === R.waterY(x, -48, w.t), 'rings stay bounded and leave still water behind');
}

// ── floating ───────────────────────────────────────────────────────────────
{
  const sim = new Sim({ seed: 2, players: [{}], countdown: 999 });
  run(sim, 3);
  const t = sim.tubers[0], p = t.tube.body.translation(), wy = sim.water.height(p.x, p.z);
  ok(Math.abs(p.y - wy) < 0.45, `a tube rides at the waterline (off by ${(p.y - wy).toFixed(2)})`);
  ok(Math.abs(-p.z - R.START_S) < 1.5, 'nothing drifts during the countdown');
  ok(t.seated && t.tube.upY > 0.9, 'the rider sits in an upright tube');
  const rp = t.rider.translation();
  ok(rp.y > p.y + 0.25, 'the bean sits UP out of the ring, not slumped in it');
  ok(t.item === null, 'everybody starts empty-handed');
  sim.free();
}

// ── surf, skim and glancing impacts ─────────────────────────────────────
{
  const paddle = { ...noInput(), mz: -1 };
  const chase = offset => {
    const sim = new Sim({ seed: 5, players: [{}, {}], countdown: 0 });
    sim.step();
    const [a, b] = sim.tubers, x = R.cx(16), v = { x: 0, y: 0, z: -8 };
    sim.teleport(a, x + offset, -16, v);
    sim.teleport(b, x, -11, v);
    run(sim, 1, [paddle, paddle]);
    const result = { speed: -b.tube.body.linvel().z, surf: b.wakeSurf, s: b.s };
    ok(a.wakeSurf === 0, 'the leader cannot surf a wake behind them');
    sim.step([paddle, noInput()]);
    ok(b.wakeSurf === 0, 'stop paddling and the tow ends');
    sim.free();
    return result;
  };
  const line = chase(0), wide = chase(4);
  ok(line.surf > 0.6 && line.surf <= 1 && wide.surf === 0, 'paddle inside the wake, not just anywhere behind a rival');
  ok(line.speed > wide.speed + 0.7 && line.s > wide.s + 0.4, 'one second in the wake builds real passing speed');

  const sim = new Sim({ seed: 5, players: [{}], countdown: 0 });
  sim.step();
  const t = sim.tubers[0], x = R.cx(12);
  sim.teleport(t, x, -12, { x: 0, y: 0, z: -7 });
  let landing;
  for (let i = 0; i < 90 && !landing; i++) {
    sim.step([{ ...paddle, hop: i === 10 }]);
    landing = sim.events.find(e => e.t === 'splash');
  }
  ok(landing?.skim > 0.2 && t.seated, 'a real hop with the paddle down skims on touchdown');
  ok(sim.water.ripples.some(r => r.age === 0 && r.amp > 0.1 && r.x === landing?.x && r.z === landing?.z),
    'the touchdown sends a physical wave from the contact point');
  // Isolate surface response at the same entry speed.
  const touchdown = upY => {
    sim.teleport(t, x, -12, { x: 0, y: -7, z: -8 });
    t.tube.upY = upY;
    sim._land(t.tube);
    return -t.tube.body.linvel().z;
  };
  ok(touchdown(1) > 8.5 && touchdown(0.6) < 7, 'a powered flat landing carries speed; catching an edge scrubs it');
  sim.free();

  const glance = slip => {
    const s = new Sim({ seed: 5, players: [{}, {}], countdown: 0 });
    const [a, b] = s.tubers;
    s.step();
    s.teleport(a, x, -12, { x: 4, y: 0, z: slip });
    s.teleport(b, x + 2.1, -12);
    for (const tube of s.tubes) tube.v0 = tube.body.linvel();
    s._bumps();
    const spin = s.tubes.map(k => k.body.angvel().y);
    s.free();
    return spin;
  };
  ok(glance(3).every(y => y > 0) && glance(-3).every(y => y < 0) && glance(0).every(y => Math.abs(y) < 1e-5),
    'reversing a sideswipe reverses both spins; a dead-on bump does not twist either');
}

// ── drifting, paddling, the sling ──────────────────────────────────────────
{
  const sim = new Sim({ seed: 2, players: [{}, {}], countdown: 0 });
  sim.crates.length = 0;
  run(sim, 4);
  const [a, b] = sim.tubers;
  ok(a.s > R.START_S + 6, 'the current carries an idle tube downstream');
  const x0 = a.rider.translation().x - R.cx(a.s);
  const left = noInput(); left.mx = -1;
  run(sim, 1.5, [left]);
  ok(a.rider.translation().x - R.cx(a.s) < x0 - 1, 'paddling left goes left');
  const hold = noInput(); hold.fire = true; hold.ax = 0; hold.az = -1; hold.assist = 0;
  const free = noInput(); free.ax = 0; free.az = -1; free.assist = 0;
  run(sim, 0.5, [hold]); sim.step([free]);
  ok(sim.pebbles.length === 0 && a.charge === 0, 'with no weapon, fire does nothing');
  give(sim, a, 'sling');
  run(sim, 1.3, [hold]);
  ok(a.charge === 1, 'holding the sling pulls it all the way back');
  const vz0 = a.tube.body.linvel().z;
  sim.events.length = 0;
  sim.step([free]);
  ok(sim.pebbles.length === 1 && sim.events.some(e => e.t === 'twang'), 'letting go fires one pebble');
  ok(sim.pebbles[0].power > 0.95 && a.charge === 0, 'a full pull is a full-power shot');
  ok(a.tube.body.linvel().z > vz0 + 0.5, 'and the recoil shoves your own tube back');
  ok(sim.pebbles[0].body.linvel().z < -25, 'a pebble flies where it was aimed');
  ok(a.item && a.item.uses === 2, 'a shot is one use');
  for (let k = 0; k < 2; k++) { run(sim, 0.5, [hold]); sim.step([free]); }
  ok(a.item === null, 'three shots and the sling is spent');
  run(sim, 5);
  ok(sim.pebbles.length === 0, 'pebbles do not live forever');
  ok(finite(sim), 'nothing went to NaN');
  sim.free();
}

// Two tubers side by side on calm water, a aiming at b. Crates and mines off.
const duel = (seed = 5, gap = 2.6) => {
  const sim = new Sim({ seed, players: [{}, {}, {}], countdown: 0 });
  sim.crates.length = 0; sim.mines.length = 0;
  run(sim, 1.5);
  const [a, b] = sim.tubers;
  const place = () => { const p = a.tube.body.translation(), v = a.tube.body.linvel(); sim.teleport(a, R.cx(-p.z) - gap / 2, p.z, v); sim.teleport(b, R.cx(-p.z) + gap / 2, p.z, v); sim.teleport(sim.tubers[2], R.cx(-p.z + 30), p.z + 30); };
  const aim = (fire = false) => { const p = a.rider.translation(), q = b.rider.translation(), d = Math.hypot(q.x - p.x, q.z - p.z); const i = noInput(); i.ax = (q.x - p.x) / d; i.az = (q.z - p.z) / d; i.assist = 0.6; i.fire = fire; return i; };
  const until = (pred, max = 240, fire = () => false) => { for (let i = 0; i < max; i++) { sim.step([aim(fire(i))]); const e = sim.events.find(pred); if (e) return e; sim.events.length = 0; } return null; };
  place(); run(sim, 0.3); sim.events.length = 0;
  return { sim, a, b, aim, until, place };
};

// ── the dunk, and getting back in ──────────────────────────────────────────
{
  const { sim, a, b, aim, until, place } = duel(5, 4);
  give(sim, a, 'sling');
  sim.step([aim(true)]);
  const bonk = until(e => e.t === 'bonk', 40);
  ok(bonk && b.seated, 'a tapped pebble is a bonk that does not unseat anyone');
  run(sim, 4); place(); run(sim, 0.3); sim.events.length = 0;     // the river shears two tubes apart: line them up again
  const dunk = until(e => e.t === 'dunk', 140, i => i < 66);
  ok(dunk && dunk.why === 'shot' && dunk.id === 1 && dunk.by === 0, 'a full pull knocks a rider out of their tube');
  ok(!b.seated && b.tube === null && sim.tubes[1].rider === null, 'and the tube is left empty');
  ok(a.stats.dunks === 1 && b.stats.swims === 1, 'the dunk is counted');
  let back = false;
  for (let i = 0; i < 60 * TUNE.overboardMax && !back; i++) {
    const p = b.rider.translation(), q = sim.tubes[1].body.translation(), d = Math.hypot(q.x - p.x, q.z - p.z) || 1;
    const sw = noInput(); sw.mx = (q.x - p.x) / d; sw.mz = (q.z - p.z) / d;
    sim.step([noInput(), sw]);
    back = b.seated;
  }
  ok(back && b.stats.rescues === 0, 'a swimmer who reaches an empty tube climbs back in — a dunk costs time and nothing else');
  ok(finite(sim), 'nothing went to NaN');
  sim.free();
}

// ── crates ─────────────────────────────────────────────────────────────────
{
  const sim = new Sim({ seed: 4, players: [{}, {}], countdown: 0 });
  const [a, b] = sim.tubers, c = sim.crates[0];
  sim.mines.length = 0;
  sim.step(); sim.teleport(a, c.x, c.z + 3);
  let got = null;
  for (let i = 0; i < 240 && !got; i++) { sim.step(); got = sim.events.find(e => e.t === 'pickup'); sim.events.length = 0; }
  ok(got && got.id === 0 && a.item && WEAPONS[a.item.kind] && a.item.uses === WEAPONS[a.item.kind].uses, 'drifting over a crate hands you a weapon with a few uses');
  ok(c.respawn > 0, 'the crate is gone');
  const kind = a.item.kind;
  sim.teleport(a, sim.crates[1].x, sim.crates[1].z + 1);
  run(sim, 1);
  ok(a.item && a.item.kind === kind && sim.crates[1].respawn <= 0, 'one weapon at a time: a second crate is left alone');
  let back = false;                       // somebody else may drift over it the moment it is back
  for (let i = 0; i < 60 * 8; i++) { sim.step(); sim.events.length = 0; if (c.respawn <= 0) back = true; }
  ok(back, 'and a crate comes back for whoever is next');
  // the back of the race is handed the mean ones
  const tally = rank => { const n = {}; a.rank = rank; for (let i = 0; i < 4000; i++) { const k = sim._roll(a); n[k] = (n[k] || 0) + 1; } return n; };
  const first = tally(1), last = tally(2);
  ok(!first.homing && !first.bubble && last.homing > 600, 'the leader never draws a homing duck; last place often does');
  ok(first.mine > last.mine * 3, 'and the leader draws mines to leave behind');
  ok(WEAPON_IDS.length === 9 && WEAPON_IDS.every(k => (first[k] || 0) + (last[k] || 0) > 0), 'all nine weapons can come out of a crate');
  sim.free();
}

// ── the weapons, one at a time ─────────────────────────────────────────────
{
  let d = duel(5, 1.9); give(d.sim, d.a, 'paddle');
  let e = d.until(e => e.t === 'dunk', 30, i => i === 0);
  ok(e && e.why === 'paddle' && e.by === 0 && d.a.item.uses === 3, 'a paddle bonk at arm\'s length dunks');
  d.sim.free();

  d = duel(5, 4); give(d.sim, d.a, 'paddle');
  e = d.until(e => e.t === 'dunk', 30, i => i === 0);
  ok(!e && d.a.item.uses === 3, 'and misses from four metres');
  d.sim.free();

  d = duel(5, 2.8); give(d.sim, d.a, 'noodle');
  d.sim.step([d.aim(true)]);
  ok(d.a.wind && d.b.dizzyT <= 0, 'a swing is wound up before it lands');
  let wy = 0;
  for (let i = 0; i < 12; i++) { d.sim.step([d.aim()]); wy = Math.max(wy, Math.abs(d.b.tube.body.angvel().y)); }
  ok(wy > 4 && d.b.seated && d.b.dizzyT > 1, `the noodle reaches further and spins the tube (${wy.toFixed(1)} rad/s) without dunking`);
  d.sim.free();

  d = duel(5, 3.5); give(d.sim, d.a, 'squirt');
  const x0 = d.b.rider.translation().x - d.a.rider.translation().x;
  for (let i = 0; i < 40; i++) d.sim.step([d.aim(true)]);
  const x1 = d.b.rider.translation().x - d.a.rider.translation().x;
  ok(x1 > x0 + 0.8 && d.a.squirting, `the squirt gun pushes a tube away (${(x1 - x0).toFixed(1)} m)`);
  for (let i = 0; i < 200; i++) d.sim.step([d.aim(true)]);
  ok(d.a.item === null, 'and its tank runs dry');
  d.sim.free();

  d = duel(5, 3); give(d.sim, d.a, 'horn');
  const v0 = d.b.tube.body.linvel().x;
  e = d.until(e => e.t === 'honk', 5, i => i === 0);
  ok(e && d.b.tube.body.linvel().x > v0 + 2 && d.b.seated, 'the air horn shoves everyone nearby and dunks nobody');
  ok(d.sim.water.ripples.length > 0, 'and leaves a ring on the water');
  d.sim.free();

  d = duel(5, 5); give(d.sim, d.a, 'balloon');
  e = d.until(e => e.t === 'boom' || e.t === 'dunk', 200, i => i < 11);
  ok(e && d.sim.events.concat([e]).some(x => x.why === 'balloon'), 'a water balloon bursts where it lands');
  const gap = () => Math.hypot(d.sim.tubes[1].body.translation().x - d.sim.tubes[0].body.translation().x, d.sim.tubes[1].body.translation().z - d.sim.tubes[0].body.translation().z);
  const g0 = gap(), bx = Math.hypot(e.x - d.sim.tubes[1].body.translation().x, e.z - d.sim.tubes[1].body.translation().z);
  run(d.sim, 0.6);
  ok(bx < 3.1 && (!d.b.seated || Math.abs(gap() - g0) > 0.4), `and the splash throws a tube about (landed ${bx.toFixed(1)} m off)`);
  d.sim.free();

  d = duel(5, 5); give(d.sim, d.a, 'bubble');
  e = d.until(e => e.t === 'bubbled', 120, i => i === 0);
  ok(e && e.id === 1 && d.b.bubbleT > 0, 'the bubble wand traps a tuber');
  run(d.sim, 1.5, [d.aim()]);
  const bp = d.b.tube.body.translation();
  ok(bp.y > d.sim.water.height(bp.x, bp.z) + 0.8 && d.b.seated, 'who floats up off the river, still in their tube');
  run(d.sim, 3, [d.aim()]);
  ok(d.b.bubbleT <= 0, 'for a few seconds');
  run(d.sim, 2, [d.aim()]);
  ok(d.b.seated && d.b.tube.wet > 0, 'and is set back down');
  d.sim.free();

  // a mine is dropped behind, arms, and goes off under whoever finds it
  d = duel(5, 6); give(d.sim, d.a, 'mine');
  d.sim.step([d.aim(true)]);
  const m = d.sim.mines[0], ap = d.a.rider.translation();
  ok(m && m.body && m.body.translation().z > ap.z + 1 && !m.wild, 'a duck mine is dropped behind you');
  run(d.sim, 1.2, [d.aim()]);
  const mp = m.body.translation();
  d.sim.teleport(d.b, mp.x + 0.6, mp.z);
  e = d.until(e => e.t === 'dunk', 30);
  ok(e && e.why === 'mine' && e.id === 1 && e.by === 0 && !m.alive, 'and it dunks the tuber who runs over it');
  d.sim.free();

  // a homing duck goes for the tuber ahead
  d = duel(5, 2.6);
  const ap2 = d.a.tube.body.translation();
  d.sim.teleport(d.b, R.cx(-ap2.z + 16), ap2.z - 16);
  run(d.sim, 0.5); d.sim.events.length = 0;
  give(d.sim, d.a, 'homing');
  const away = noInput(); away.fire = true; away.ax = 1; away.az = 0;       // fired sideways on purpose
  d.sim.step([away]);
  ok(d.sim.shots.length === 1 && d.sim.shots[0].kind === 'homing', 'a homing duck is launched');
  e = d.until(e => e.t === 'boom', 400);
  ok(e && e.why === 'homing' && Math.hypot(e.x - d.b.rider.translation().x, e.z - d.b.rider.translation().z) < 4, 'and finds the tuber ahead of you by itself');
  d.sim.free();
}

// ── wild mines, and bumping ────────────────────────────────────────────────
{
  const sim = new Sim({ seed: 5, players: [{}, {}], countdown: 0 });
  sim.crates.length = 0;
  const m = sim.mines[0], a = sim.tubers[0];
  sim.step(); sim.teleport(a, R.cx(m.s - 12), -(m.s - 12)); run(sim, 0.3);
  ok(m.wild && m.body, 'wild ducks are waiting in the river');
  const mp = m.body.translation();
  sim.teleport(a, mp.x, mp.z + 2.5);
  let boom = null;
  for (let i = 0; i < 300 && !boom; i++) { sim.step(); boom = sim.events.find(e => e.t === 'boom'); sim.events.length = 0; }
  ok(boom && boom.why === 'mine' && a.stats.swims === 1, 'and they are mines');
  sim.free();

  const ram = speed => {
    const d = duel(5, 2.4);
    const v = d.b.tube.body.linvel();
    const ap = d.a.tube.body.translation(); d.sim.teleport(d.a, ap.x, ap.z, { x: v.x + speed, y: 0, z: v.z });
    let bump = null, tilt = 1, dunk = null;
    for (let i = 0; i < 150; i++) { d.sim.step(); bump ??= d.sim.events.find(e => e.t === 'bump'); dunk ??= d.sim.events.find(e => e.t === 'dunk' && e.id === 1); d.sim.events.length = 0; tilt = Math.min(tilt, d.sim.tubes[1].upY); }
    d.sim.free();
    return { bump, tilt, dunk };
  };
  const slow = ram(1.5), mid = ram(4), fast = ram(7.5);
  ok(!slow.bump && slow.tilt > 0.9, 'a gentle nudge is nothing');
  ok(mid.bump && !mid.bump.hard && mid.tilt < 0.93 && !mid.dunk, `a fast hit wobbles the other tube (tilt ${mid.tilt.toFixed(2)})`);
  ok(fast.bump && fast.bump.hard && fast.dunk && fast.dunk.by === 0, `a ram flips it (tilt ${fast.tilt.toFixed(2)}, ${fast.dunk && fast.dunk.why})`);
}

// ── rescue, and the race order ─────────────────────────────────────────────
{
  const sim = new Sim({ seed: 6, players: [{}, { bot: true }], countdown: 0 });
  const [a, b] = sim.tubers;
  run(sim, 1);
  a.tube.body.setTranslation({ x: R.cx(20) + 60, y: 30, z: -20 }, true);     // thrown into the hills
  a.rider.setTranslation({ x: R.cx(20) + 60, y: 30.5, z: -20 }, true);
  let res = false;
  for (let i = 0; i < 60 * 8 && !res; i++) { sim.step(); res = sim.events.some(e => e.t === 'rescue' && e.id === 0); sim.events.length = 0; }
  ok(res && a.seated, 'a tuber who leaves the river is put back in it');
  const p = a.rider.translation();
  ok(Math.abs(p.x - R.cx(-p.z)) < R.halfW(-p.z), 'and lands on water');
  const up = noInput(); up.mz = 1;
  let caught = false;
  for (let i = 0; i < 60 * 60 && !caught; i++) { sim.step([up]); caught = sim.events.some(e => e.t === 'rescue' && e.id === 0); sim.events.length = 0; }
  sim.step();
  ok(caught && a.s < sim.leadS - 15 && a.s > sim.leadS - TUNE.straggle, 'a tuber left far behind is airlifted — to the back of the race, not the front');
  ok(b.rank === 1 && a.rank === 2 && sim.standings()[0] === b, 'the race order is who is furthest down the river');
  sim.free();
}

// ── whole runs: four bots, three seeds ─────────────────────────────────────
for (const seed of [1, 2, 3]) {
  const sim = new Sim({ seed, players: [{ bot: 1 }, { bot: 1 }, { bot: 1 }, { bot: 1 }], countdown: 1 });
  const ev = {};
  let good = true, steps = 0;
  while (sim.phase !== 'done' && steps < 60 * 400) {
    sim.step(); steps++;
    for (const e of sim.events) ev[e.t] = (ev[e.t] || 0) + 1;
    sim.events.length = 0;
    if (steps % 30 === 0 && !finite(sim)) { good = false; break; }
  }
  const swims = sim.tubers.reduce((k, t) => k + t.stats.swims, 0), crates = sim.tubers.reduce((k, t) => k + t.stats.crates, 0);
  const win = sim.standings()[0];
  console.log(`  seed ${seed}: winner ${win.finishT.toFixed(0)}s, finished ${sim.tubers.filter(t => t.finishT).length}/4, crates ${crates}, booms ${ev.boom || 0}, bumps ${ev.bump || 0}, dunks ${ev.dunk || 0}, rescues ${ev.rescue || 0}`);
  ok(good, `seed ${seed}: the run stayed finite`);
  ok(sim.phase === 'done' && sim.tubers.filter(t => t.finishT).length >= 3, `seed ${seed}: the race ends, with nearly everyone across`);
  ok(win.finishT > 70 && win.finishT < 170, `seed ${seed}: a race is about two minutes (${win.finishT.toFixed(0)}s)`);
  ok(crates >= 12, `seed ${seed}: crates get picked up (${crates})`);
  ok((ev.boom || 0) + (ev.whack || 0) + (ev.twang || 0) + (ev.honk || 0) >= 10, `seed ${seed}: and what is in them gets used`);
  ok(swims >= 4 && swims <= 70, `seed ${seed}: mayhem, but not a swim meet (${swims} swims)`);
  ok((ev.rescue || 0) <= 14, `seed ${seed}: the river mostly looks after itself (${ev.rescue || 0} rescues)`);
  ok(win.place === 1 && new Set(sim.tubers.map(t => t.place)).size === 4 && sim.tubers.every(t => t.place >= 1 && t.place <= 4), `seed ${seed}: first across wins, four distinct places`);
  sim.free();
}

// ── determinism: a run is its seed ─────────────────────────────────────────
{
  const go = () => { const s = new Sim({ seed: 9, players: [{ bot: 1 }, { bot: 1 }], countdown: 0 }); run(s, 20); const p = s.tubers.map(t => t.rider.translation()).map(p => [p.x, p.y, p.z]); s.free(); return JSON.stringify(p); };
  ok(go() === go(), 'the same seed plays out the same way twice');
}

// ── Dam Break: two viable lines, one clock ─────────────────────────────────
{
  const c = R.DAM_BREAK;
  ok(c.LENGTH === 370 && c.GATES.length === 2, 'Dam Break is a separate 370 m course with two spillways');
  ok(c.cx(115) !== R.cx(115) && c.terrainGrid().rows < R.terrainGrid().rows, 'Dam Break has different terrain and river profile');
  ok(Math.abs(c.dcx(80) - (c.cx(80.01) - c.cx(79.99)) / .02) < .001, 'flow follows the Dam Break centreline');
  const w = new Water([], c);
  for (const gate of c.GATES) {
    const s = gate.s + 10, x = c.cx(s), right = x + c.gateLane(s), left = x - c.gateLane(s);
    const on = c.gatePeriod - gate.phase + 3, off = c.gatePeriod - gate.phase + 11;
    const flow = (x, t) => { w.t = t; return -w.flow(x, -s, {}).z; };
    ok(c.gateState(gate, on).open && !c.gateState(gate, off).open, 'each gate has a repeatable green/amber cycle');
    ok(flow(right, on) > flow(left, on) + 2.5, 'the live jet materially rewards choosing the right lane');
    ok(flow(left, off) > flow(right, off) + .4 && flow(right, off) > .3, 'bypass beats slack water and neither lane blocks the race');
    ok(Math.abs(flow(left, on) - flow(left, off)) < 1.15 && c.spill(s, right - x, on) > .9, 'the surge stays on the marked side');
    ok(c.populate(1).rocks.every(k => Math.abs(k.s - gate.s) >= 9), 'rocks do not block arrivals at the spillway');
  }
  const go = seed => {
    const sim = new Sim({river: c, seed, players: Array.from({length: 4}, () => ({bot: true})), countdown: 3});
    let steps = 0, sane = true;
    while (sim.phase !== 'done' && steps++ < 60 * 190) {
      sim.step(); sim.events.length = 0;
      if (steps % 45 === 0 && !finite(sim)) { sane = false; break; }
    }
    const times = sim.tubers.map(t => t.finishT);
    sim.free();
    return { sane, times };
  };
  for (const seed of [1, 2, 3]) {
    const result = go(seed);
    console.log('  Dam Break seed', seed, result.times.map(t => Math.round(t)));
    ok(result.sane && result.times.every(t => t > 35 && t < 180), 'Dam Break seed ' + seed + ': all four CPU racers finish');
  }
  ok(JSON.stringify(go(2)) === JSON.stringify(go(2)), 'spillway races replay deterministically with the same seed and countdown');
}

// ── the score, as data ─────────────────────────────────────────────────────
{
  const voices = (mood, heat) => { const v = new Set(); for (let i = 0; i < LOOP; i++) for (const x of notes(i, mood, heat)) v.add(x[0]); return v; };
  const lobby = voices('lobby', 0), calm = voices('race', 0), hot = voices('race', 1);
  ok(lobby.has('pad') && !lobby.has('kick'), 'the lobby has pads and no drums');
  ok(calm.has('kick') && !calm.has('lead') && hot.has('lead'), 'a race has drums, and the tune waits for rough water');
  let inKey = true;
  for (let i = 0; i < LOOP; i++) for (const [v, n] of notes(i, 'race', 1)) if (n && ![0, 2, 4, 5, 7, 9, 10].includes(n % 12)) inKey = false;
  ok(inKey, 'every pitched note is in F major');
}

// ── one version, everywhere it is written ──────────────────────────────────
{
  const dir = new URL('..', import.meta.url);
  const log = +/^## v(\d+)/m.exec(readFileSync(new URL('VERSIONS.md', dir), 'utf8'))[1];
  const code = +/export const VERSION = (\d+)/.exec(readFileSync(new URL('js/main.js', dir), 'utf8'))[1];
  ok(log === code, `VERSIONS.md (v${log}) and main.js (v${code}) agree`);
}

console.log(fails ? `\n${fails} of ${n} FAILED` : `\nall ${n} core checks passed`);
process.exit(fails ? 1 : 0);
