// BEAT (beat.js), in bare node: node test/beat.mjs
// Which pictures a phone draws: sixty a second on a fast glass, all of them on an ordinary one, fewer when nothing moves, and always the one with a press in it.
import { load, suite } from './_game.mjs';
const { Beat } = await load('beat'), { ok, part, end } = suite('BEAT');
/** pictures a second over the last `s` of a run at hz */
const run = (hz, what, { phone = true, s = 4, warm = 8, touch = () => false } = {}) => { const b = new Beat(phone); let n = 0, t = 1000, lost = 0; const gaps = []; let at = 0; b.draw(t, what, true); for (let k = 1; k < (warm + s) * hz; k++) { t += 1000 / hz; const press = touch(k), d = b.draw(t, what, press); if (press && !d) lost++; if (d && k >= warm * hz) { n++; if (at) gaps.push(t - at); at = t; } } return { fps: n / s, lost, gaps, slow: b.slow }; };
await part('a race', () => { for (const [hz, want] of [[60, 60], [90, 90], [120, 60], [144, 72], [30, 30]]) { const r = run(hz, 'race'); ok(Math.abs(r.fps - want) < 1.5, `${hz} Hz: ${r.fps.toFixed(0)} a second`); ok(Math.max(...r.gaps) - Math.min(...r.gaps) < .01, 'and evenly'); ok(!r.slow, 'and nobody calls it slow'); } });
await part('nothing moving', () => { const s = run(60, 'still'), b = run(120, 'ball'); ok(s.fps < 17 && s.fps > 12, `paused: ${s.fps} a second`); ok(b.fps > 26 && b.fps < 34, `the ball by itself: ${b.fps} a second`); ok(s.slow && b.slow, 'and it says it was on purpose'); const used = run(60, 'ball', { warm: 1, s: 3 }); ok(used.fps > 58, `while somebody is there: ${used.fps.toFixed(0)}`); });
await part('nothing is lost', () => { for (const what of ['race', 'still', 'ball']) { const r = run(120, what, { touch: k => k % 37 === 0 }); ok(!r.lost, `${what}: every press gets a picture`); } });
await part('a desk', () => { for (const what of ['race', 'still']) ok(run(144, what, { phone: false }).fps > 143, `${what}: all of them`); });
end();
