// The World Tour, raced by bots, with no browser.
//   node test/tour.mjs [level id ...] [--seeds 3] [--pace white,lazy,flood] [--quick]
// Every level at every speed: everybody can finish it, nobody sticks, nothing passes 25 m/s, the same
// seed is the same race, and its set piece touches people sometimes and never without warning.
// One level takes about a minute; with no id it does them all, one after the other.
import { createHash } from 'node:crypto';
import { load, Sim, initPhysics, River, TUNE } from './_game.mjs';
const { TOUR, COURSES } = await load('tour');
const { placed, turn } = await load('parts');
const { WHITEWATER, CLASSIC, atPace, PACES } = River;

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const quick = process.argv.includes('--quick');
const seeds = +arg('seeds', quick ? 1 : 3), paces = arg('pace', quick ? 'white' : 'white,lazy,flood').split(',');
const ids = process.argv.slice(2).filter((a, i, all) => !a.startsWith('--') && !/^--(seeds|pace)$/.test(all[i - 1] || ''));
let n = 0, fails = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('  FAIL ' + m); } };
await initPhysics();

export function race(river, seed, { players = 8, track = null, limit = 300 } = {}) {
  const s = new Sim({ seed, players: Array.from({ length: players }, () => ({ bot: true })), countdown: 0, river, rowdy: true }), h = createHash('sha1');
  const out = { t: 0, first: 0, vmax: 0, stall: 0, rescues: {}, hits: {}, bumps: {}, crashes: 0, nan: false, ms: 0, at: [], stalls: [], ride: 0 };
  const t0 = performance.now();
  for (let k = 0; k < limit * 60 && s.phase !== 'done'; k++) {
    s.step();
    for (const e of s.events) {
      if (e.t === 'rescue') { out.rescues[e.why] = (out.rescues[e.why] || 0) + 1; out.at.push(e.why + '@' + Math.round(-e.z)); }
      if (e.t === 'piece' && e.what === 'hit') out.hits[e.id] = (out.hits[e.id] || 0) + 1;
      if (e.t === 'piece' && e.what === 'bump') out.bumps[e.id] = (out.bumps[e.id] || 0) + 1;
      if (e.t === 'finish' && e.place === 1) out.first = s.time;
      if (e.t === 'drop' || e.t === 'dunk') out.crashes++;
    }
    s.events.length = 0;
    for (const t of s.tubers) {
      const p = t.rider.translation(), v = t.rider.linvel(), q = (t.tube?.body || t.rider).linvel();
      if (!Number.isFinite(p.x + p.y + p.z)) out.nan = true;
      const fast = Math.max(Math.hypot(v.x, v.y, v.z), Math.hypot(q.x, q.y, q.z));
      if (!t.finished && fast > out.vmax) { out.vmax = fast; out.vat = Math.round(-p.z); }
      if (!t.finished && t.stallT > out.stall) out.stall = t.stallT;
      if (t.deck && t.deckT > out.ride) out.ride = t.deckT;
      if (!t.finished && Math.abs(t.stallT - 6) < .009) out.stalls.push(Math.round(-p.z));
      if (k % 20 === 0) h.update(`${p.x},${p.y},${p.z};`);
    }
    track?.(s, k);
  }
  out.ms = (performance.now() - t0) / Math.max(1, s.time * 60); out.t = s.time; out.done = s.phase === 'done';
  out.home = s.tubers.filter(t => t.finishT > 0).length; out.hash = h.digest('hex').slice(0, 10); s.free();
  return out;
}

// every place a hard part of a set piece fills at head height, as stretches across the river
function filled(sim, p, tau, run) {
  const R = sim.river, out = [], a = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0 };
  for (const b of p.bodies) {
    b.pose(tau, a, run); const q = facing(a);
    for (const k of b.parts) if (k.hard) for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (let l = -2; l <= 2; l++) {
      if (k.k !== 'box' && i * i + l * l + (k.k === 'ball' ? j * j : 0) > 4.4) continue;
      const o = turn(k.q, i / 2 * k.sx, j / 2 * k.sy, l / 2 * k.sz), w = turn(q, k.x + o.x, k.y + o.y, k.z + o.z), x = a.x + w.x, y = a.y + w.y, s = -(a.z + w.z), top = y - R.surfY(s), u = x - R.cx(s);
      if (top > -.35 && top < 1.5 && Math.abs(u) < R.halfW(s) - .8) out.push([s, u]);
    }
  }
  return out;
}
const { quat, qmul } = await load('parts');
const facing = a => qmul(quat(0, a.yaw, 0), quat(a.pitch, 0, a.roll));

const table = [];
for (const L of TOUR.filter(l => !ids.length || ids.includes(l.id))) {
  console.log(L.name);
  // ── the set piece, on paper ──
  const sim = new Sim({ seed: 1, players: [{ bot: true }], countdown: 0, river: L.river, rowdy: true }), R = L.river;
  ok(sim.pieces.list.length || sim.pieces.rafts.length, 'has a set piece');
  { const all = [...sim.pieces.list.flatMap(p => p.bodies.flatMap(b => b.parts)), ...sim.pieces.rafts.flatMap(b => b.parts || []), ...placed(R).marks.flatMap(m => m.parts || [])], odd = all.filter(k => !/^#([0-9a-f]{3}){1,2}$/i.test(k.c));
    ok(!odd.length, `all ${all.length} simple parts have a colour to be drawn in${odd.length ? ` (${odd.length} do not: ${odd.slice(0, 3).map(k => k.k + ' ' + k.c)})` : ''}`); }
  for (const p of sim.pieces.list) {
    let first = 1e9, tight = 1e9, when = 0; const T = p.every || 40, runs = p.short ? 3 : 1;
    for (let run = 0; run < runs; run++) for (let tau = 0; tau < T; tau += .1) {
      const f = filled(sim, p, tau, run); if (!f.length) continue;
      first = Math.min(first, tau);
      for (const s0 of new Set(f.map(([s]) => Math.round(s)))) {
        const us = f.filter(([s]) => Math.abs(s - s0) < 1).map(([, u]) => u).sort((a, b) => a - b), hw = R.halfW(s0); let gap = us[0] + hw;
        for (let i = 1; i < us.length; i++) gap = Math.max(gap, us[i] - us[i - 1]); gap = Math.max(gap, hw - us.at(-1));
        if (gap < tight) { tight = gap; when = tau; }
      }
    }
    if (!p.always && first < 1e9) ok(first >= Math.min(p.warn, 1.2) - .11 && p.warn >= 1.2, `${p.id}: ${p.warn} s of warning before it can touch anybody (${first.toFixed(1)} s)`);
    ok(tight > 3, `${p.id}: always a way past (${tight.toFixed(1)} m at ${when.toFixed(1)} s)`);
  }
  // ── the start is clear ──
  const S0 = R.START_S, stuff = [...sim.rocks.map(k => [k.s, k.u, k.r]), ...sim.pieces.rafts.map(b => [b.s, b.u, Math.max(b.hx, b.hz)]), ...sim.pieces.posts.map(b => [-b.z, b.x - R.cx(-b.z), b.r])];
  ok(!stuff.some(([s, u, r]) => s < S0 + 22 && Math.abs(u) < 5.4 + r), 'the first 22 m are clear');
  sim.free();
  // ── races ──
  for (const pace of paces) {
    const river = atPace(R, pace), runs = [], count = pace === 'white' ? seeds : Math.max(1, seeds - 1);
    ok(river !== R || pace === 'white', `${L.name} has a ${pace} speed`);
    for (let i = 0; i < count; i++) runs.push(race(river, 11 + i * 17));
    const all = k => runs.map(r => r[k]), sum = k => runs.reduce((o, r) => { for (const [a, b] of Object.entries(r[k])) o[a] = (o[a] || 0) + b; return o; }, {});
    ok(runs.every(r => r.done && r.home === 8), `${pace}: all eight get home (${all('home')})`);
    ok(!runs.some(r => r.nan), `${pace}: no NaN`);
    ok(Math.max(...all('vmax')) < 25, `${pace}: nobody over 25 m/s (${Math.max(...all('vmax')).toFixed(1)})`);
    ok(!runs.some(r => r.rescues.stall), `${pace}: nobody stuck for 12 s (${runs.flatMap(r => r.at.filter(a => /stall/.test(a)))})`);
    if (river.level.decks) ok(Math.max(...all('ride')) < 5, `${pace}: a swinging deck lets go of everybody (${Math.max(...all('ride')).toFixed(1)} s at most)`);
    const mean = all('first').reduce((a, b) => a + b, 0) / runs.length;
    if (pace === 'white') ok(mean >= 60 && mean <= 110, `${mean.toFixed(0)} s to win, 60 to 110 wanted`);
    table.push([L.name, PACES[pace].name, mean.toFixed(0), Math.max(...all('t')).toFixed(0), Math.max(...all('vmax')).toFixed(1), Math.max(...all('stall')).toFixed(1), JSON.stringify(sum('rescues')).replace(/[{}"]/g, ''), (runs.reduce((a, r) => a + r.crashes, 0) / runs.length).toFixed(0), (JSON.stringify(sum('hits')) + ' ' + JSON.stringify(sum('bumps'))).replace(/[{}"]/g, '').trim() || '-', (Math.max(...all('ms'))).toFixed(2)]);
    if (process.argv.includes('--where')) console.log(pace, 'rescues', runs.flatMap(r => r.at).join(' '), '| fastest at', runs.map(r => r.vmax.toFixed(0) + '@' + r.vat).join(' '), '| 6 s stalls', runs.flatMap(r => r.stalls).join(' '));
    if (pace === 'white') {
      const hits = Object.values(sum('hits')).reduce((a, b) => a + b, 0), people = 8 * runs.length;
      const bumps = Object.values(sum('bumps')).reduce((a, b) => a + b, 0);
      if (!quick) ok(hits + bumps > 0, 'the set piece touches somebody sometimes'); ok(hits < people * 1.5, `and not everybody, every time (${hits} touches, ${people} riders)`);
      ok(race(river, 11).hash === runs[0].hash, 'the same seed is the same race');
    }
  }
}
const head = ['level', 'speed', 'win s', 'race s', 'top m/s', 'worst stall', 'rescues', 'spills', 'piece hits', 'ms/step'], w = head.map((h, i) => Math.max(h.length, ...table.map(r => String(r[i]).length)));
console.log('\n' + [head, ...table].map(r => r.map((c, i) => String(c).padEnd(w[i])).join('  ')).join('\n'));
console.log(fails ? `\n${fails} of ${n} FAILED` : `\nall ${n} tour checks passed`);
process.exit(fails ? 1 : 0);
