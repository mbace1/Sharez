// THE WATER GUN and THE FIGHT FOR FIRST on the World Tour (v35). Bare node, under a minute.
//   node test/hose.mjs [soak dry blind tank rivals]
import { Sim, initPhysics, noInput, load, suite } from './_game.mjs';
const { TOUR } = await load('tour'), { HOSE } = await load('hose'), { RIVAL, rivalry, rivalsOf } = await load('rivals'), { atPace } = await load('river');
await initPhysics(); const { ok, part, end } = suite('hose');
const R = TOUR[0].river;
function duel(far, side = 0, seed = 3) {
  const s = new Sim({ seed, players: [{}, {}, {}], river: R, countdown: 0, rowdy: true }), [a, b, c] = s.tubers, at = 120, x = R.cx(at), log = [];
  s.crates.length = s.mines.length = s.floats.length = s.rocks.length = 0; const put = () => { s.teleport(a, x, -at, { x: 0, y: 0, z: -5 }); s.teleport(b, x + side, -at - far, { x: 0, y: 0, z: -5 }); a.safeT = b.safeT = 0; }; s.teleport(c, x, -at - 60, { x: 0, y: 0, z: -5 }); put(); s.step([]); s._give(a, 'squirt'); a.cool = 0; s.events.length = 0;
  return { s, a, b, log, go(n, fire, held = false) { for (let i = 0; i < n; i++) { if (held) put(); const p = a.rider.translation(), q = b.rider.translation(), d = Math.hypot(q.x - p.x, q.z - p.z) || 1; s.step([{ ...noInput(), ax: (q.x - p.x) / d, az: (q.z - p.z) / d, fire }, noInput(), noInput()]); log.push(...s.events); s.events.length = 0; if (!b.seated) return (i + 1) / 60; } return 0; } };
}
await part('soak', () => {
  for (const far of [4, 6, 8]) { let n = 0, sum = 0; for (let k = 1; k <= 6; k++) { const p = duel(far, 0, k), t = p.go(110, true); if (t) { n++; sum += t; } p.s.free(); } ok(n >= 5 && sum / n < 1.75, `at ${far} m one squeeze puts them in, ${n} of 6, after ${(sum / n).toFixed(2)} s`); }
  const p = duel(5); p.go(110, true); const w = p.log.filter(e => e.t === 'soak'); ok(w.map(e => e.what).join() === 'start,half' && w.every(e => e.id === 1 && e.by === 0), 'and it says when it starts and when it is half done'); ok(p.log.some(e => e.t === 'dunk' && e.id === 1 && e.by === 0 && e.why === 'squirt'), 'the one who squirted gets the credit'); p.s.free();
  const q = duel(HOSE.reach + 3); q.go(110, true, true); ok(q.b.seated && !(q.b.soakT > 0), 'out of reach is out of reach'); q.s.free();
});
await part('dry', () => { const p = duel(5); p.go(40, true); const w = p.b.soakT; ok(w > .3 && w < 1, `half a squeeze is half wet (${w.toFixed(2)})`); p.go(240, false); ok(!(p.b.soakT > .01), 'and dries off'); p.s.free(); });
await part('tank', () => { const p = duel(HOSE.reach + 4); let n = 0; for (let k = 0; k < 200; k++) { p.go(1, true, true); if (p.a.squirting) n++; } ok(Math.abs(n / 60 - HOSE.tank) < .06, `a tank is ${(n / 60).toFixed(2)} s, more than it takes`); p.s.free(); });
await part('rivals', () => {
  const field = (river, human = true, o = {}) => new Sim({ seed: 5, players: Array.from({ length: 8 }, (_, i) => ({ bot: i > 0 || !human })), river, countdown: 0, rowdy: true, ...o });
  const s = field(R), you = s.tubers[0]; s.tubers.forEach((t, i) => { t.s = 100 + [0, -20, -9, -2, -30, -31, -32, -33][i]; });
  const [a, b] = rivalsOf(s); ok(a === s.tubers[3] && b === s.tubers[2], 'the two furthest down the river are the rivals'); ok(rivalry(s, a) > .3 && rivalry(s, b) > .3, 'behind you, they get more of the river'); a.s = 120; ok(rivalry(s, a) < 0, 'well in front, less'); b.s = 118; s.tubers[4].s = 115; ok(rivalry(s, s.tubers[4]) < 0, 'so does anybody else out there'); ok(rivalry(s, s.tubers[5]) === 0 && rivalry(s, you) === 0, 'and nobody behind you, nor you'); a.s = 90; b.s = 89; const far = rivalry(s, a); you.s = R.LENGTH - 20; a.s = R.LENGTH - 30; b.s = R.LENGTH - 31; ok(rivalry(s, a) < far, 'less help at the end, so first can be won there'); s.free();
  const none = field(R, false); none.tubers.forEach((t, i) => t.s = 100 - i * 9); ok(none.tubers.every(t => rivalry(none, t) === 0), 'computers alone race fair'); none.free(); const l = field(atPace(R, 'lazy')); l.tubers.forEach((t, i) => t.s = 100 - i * 9); ok(l.tubers.every(t => rivalry(l, t) === 0), 'and on Lazy River they let you win'); l.free();
});
end();
