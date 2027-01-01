// People on rafts who are not racing: kind if you are, and a bucket if you are not. No browser.
//   node test/folk.mjs
import { load, Sim, initPhysics } from './_game.mjs';
const { TOUR } = await load('tour'), { FOLK } = await load('folk');
await initPhysics();
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) bad++; console.log((c ? '  ok   ' : '  FAIL ') + m); };
const R = TOUR.find(l => l.id === 'kalja-kellunta').river;

// one raft with people on it, one rider beside it. `hold` keeps the rider where the scene wants them
function scene({ folk = 1, item = false } = {}) {
  const sim = new Sim({ seed: 5, players: [{ bot: false }], countdown: 0, river: R, rowdy: true }), t = sim.tubers[0], raft = sim.pieces.rafts.reduce((a, b) => b.hx * b.hz > a.hx * a.hz ? b : a);
  sim.pieces.rafts = [raft]; raft.folk = folk; raft.i = 0; for (const c of sim.crates || []) c.respawn = 1e9;
  const seen = [];
  const step = (k, hold) => { while (k--) { hold?.(); sim.step([]); for (const e of sim.events) if (e.t === 'piece' && e.id === (raft.id || 'raft')) seen.push({ ...e, at: sim.clock }); sim.events.length = 0; } };
  const go = (du, ds = 0) => sim.teleport(t, raft.x + du, raft.z - ds);
  go(0, -14); step(4); sim.tubers[0].item = null;
  const beside = gap => { const p = raft.body.translation(), a = raft.turn, w = raft.hx + 1.02 + gap; return { x: p.x + Math.cos(a) * w, z: p.z - Math.sin(a) * w }; };
  const drift = gap => () => { const b = t.seated ? t.tube.body : t.rider, q = beside(gap), r = b.translation(), v = raft.body.linvel(); b.setLinvel({ x: v.x + (q.x - r.x) * 3, y: b.linvel().y, z: v.z + (q.z - r.z) * 3 }, true); };
  const ram = speed => { const b = t.tube.body, r = b.translation(), p = raft.body.translation(), d = Math.hypot(p.x - r.x, p.z - r.z); b.setLinvel({ x: (p.x - r.x) / d * speed, y: 0, z: (p.z - r.z) / d * speed }, true); t.rider.setLinvel(b.linvel(), true); };
  const put = gap => { const q = beside(gap); sim.teleport(t, q.x, q.z); if (item) sim._give(t, sim._roll(t)); };
  return { sim, t, raft, seen, step, drift, ram, put, what: () => seen.map(e => e.what).filter(w => w !== 'bump').join(' ') };
}
{ const S = scene(); S.put(.5); S.step(150, S.drift(.5)); ok(S.what() === 'gift' && !!S.t.item, `alongside, gently, empty hands: they hand you something (${S.t.item?.kind})`);
  S.t.item = null; S.step(200, S.drift(.5)); ok(S.what() === 'gift', 'once a race, however long you hang about'); S.sim.free(); }
{ const S = scene({ item: true }); S.put(.5); S.step(120, S.drift(.5)); ok(S.what() === '', 'hands full: nothing'); S.sim.free(); }
{ const S = scene({ folk: 0 }); S.put(.5); S.step(120, S.drift(.5)); ok(S.what() === '', 'a raft with nobody on it does nothing'); S.sim.free(); }
{ const S = scene({ item: true }); S.put(2.2); for (let i = 0; i < 14; i++) { S.ram(6); S.step(5); } S.step(90);
  const cross = S.seen.find(e => e.what === 'cross'), wet = S.seen.find(e => e.what === 'bucket');
  ok(cross && wet && wet.at - cross.at > FOLK.wind - .05, `rammed: they shout, and ${cross && wet ? (wet.at - cross.at).toFixed(2) : '?'} s later comes the bucket`);
  ok(S.seen.filter(e => e.what === 'bucket').length === 1, 'one bucket for one ram'); ok(!S.what().includes('gift'), 'and no presents'); S.sim.free(); }
// one honest ram, hands empty, and the river does the rest: they must not thank you for it (they did, until somebody tried)
{ const got = {}; for (const speed of [4.5, 6, 7.5]) { const S = scene(); S.put(2.4); for (let i = 0; i < 90 && !S.seen.length && S.t.seated; i++) S.step(1, () => S.ram(speed)); S.step(75); got[speed] = S.what(); S.sim.free(); }
  ok(Object.values(got).every(w => w.startsWith('cross')), `rammed once with empty hands: ${Object.entries(got).map(([k, v]) => `${k} m/s ${v || 'nothing'}`).join('; ')}`); }
{ const S = scene({ item: true }); S.put(2.2); let n = 0; while (!S.seen.some(e => e.what === 'cross') && n++ < 20) { S.ram(6); S.step(5); } const { sim, t, raft } = S;
  sim.teleport(t, raft.x + 1, raft.z - 22); S.step(80); const wet = S.seen.find(e => e.what === 'bucket'); ok(wet && wet.who === -1 && t.seated, 'gone before they swing: it misses'); S.sim.free(); }
{ const run = () => { const s = new Sim({ seed: 9, players: Array.from({ length: 5 }, () => ({ bot: true })), countdown: 0, river: R, rowdy: true }), n = {}; for (const b of s.pieces.rafts) b.folk = 1; let h = 0;
    for (let k = 0; k < 9000 && s.phase !== 'done'; k++) { s.step(); for (const e of s.events) if (e.t === 'piece') n[e.what] = (n[e.what] || 0) + 1; s.events.length = 0; }
    for (const t of s.tubers) h += t.finishT * (t.id + 1); s.free(); return { n, h }; };
  const a = run(), b = run(); ok(a.h === b.h, 'the same seed is the same race'); ok(a.n.gift > 0, `five bots on the whole river: ${a.n.gift || 0} presents, ${a.n.cross || 0} crews annoyed, ${a.n.bucket || 0} buckets`); }
console.log(bad ? `${bad} of ${n} folk checks FAILED` : `all ${n} folk checks passed`); process.exitCode = +!!bad;
