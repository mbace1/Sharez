// Eight on a World Tour river, six on the finished ones.   node test/eight.mjs [six|people|rules]
// `six` pins whole races of six CPUs on the three finished rivers: seats seven and eight must not move them.
// (The races of eight themselves are test/tour.mjs.)
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { Sim, initPhysics, WHITEWATER, CLASSIC, DAM_BREAK, bots, load, suite } from './_game.mjs';
const { seatsOn, MAX_TUBERS } = await load('sim'), { TOUR } = await load('tour'), { COLORS, CREW } = await load('palette'), { TEMPER, MOODS } = await load('fear'), { MANNERS } = await load('scuffle'), { homeMood } = await load('homecoming'), text = f => readFileSync(new URL('../js/' + f, import.meta.url), 'utf8');
const { ok, part, end } = suite('EIGHT'); await initPhysics();

await part('people', () => {
  ok(CREW.length === MAX_TUBERS && [COLORS, TEMPER, MANNERS].every(l => l.length === CREW.length), 'everybody has a colour, a temper and manners');
  const cast = text('voice.js').split('CAST')[1].split('];')[0].match(/f0:/g).length; ok(cast === CREW.length, 'and a voice', cast);
  ok(new Set(COLORS).size === 8 && new Set(CREW.map(c => c.hat)).size === 8 && new Set(CREW.map(c => c.fizz)).size === 8, 'no two share a tube, a head or a can');
  const face = text('face.js'), row = (table, hat) => new RegExp(`${hat}\\b *[:(]`).test(face.split(`const ${table} = {`)[1].split('\n};')[0].split('};')[0] || '');
  for (const { name, hat } of CREW) ok(row('IDLE', hat) && row('TWIST', hat) && row('AIM', hat), `${name}: a face of their own (${hat})`);
  ok(CREW.every((_, i) => MOODS.includes(homeMood(7, i, 2))), 'and a face for coming in seventh'); ok(new Set(CREW.map((_, i) => homeMood(7, i, 2))).size === 8, 'each a different one');
});

await part('rules', () => {
  ok([WHITEWATER, CLASSIC, DAM_BREAK].every(r => seatsOn(r) === 6) && TOUR.every(l => seatsOn(l.river) === 8), 'eight on the tour, six on the finished rivers');
  for (const { name, river: R } of TOUR) {
    const S = new Sim({ seed: 3, players: bots(8), countdown: 3, river: R, rowdy: true }), at = S.tubers.map(t => t.tube.body.translation());
    ok(at.every((p, i) => Math.abs(p.x - R.cx(-p.z)) + 1.05 < R.halfW(-p.z) && at.every((q, j) => i === j || Math.hypot(p.x - q.x, p.z - q.z) > 2.1)), `${name}: eight on the start line, all in the water, nobody in a lap`);
    if (name === TOUR[0].name) {
      const [a, b] = [S.tubers[6], S.tubers[7]], K = S.scuffle, R2 = K.rim; ok(K._key(a, b) < K.pair.length && K._key(S.tubers[0], a) !== K._key(S.tubers[1], S.tubers[0]), 'seven and eight fit in the book of who fought whom');
      const keys = new Set(); for (const p of S.tubers) for (const q of S.tubers) if (p.id < q.id) keys.add(K._key(p, q)); ok(keys.size === 28, 'and every pair has a page of its own', keys.size);
      a.seated = false; a.bubbleT = 0; a.overT = 99; b.safeT = 0; ok(!!R2._open(a, b), 'seven may take eight\'s tube'); }
    S.free();
  }
});

await part('six', () => {
  for (const [R, want] of [[WHITEWATER, '849bd66ba085'], [CLASSIC, '3b2ce72803db'], [DAM_BREAK, 'a87b6da93fd0']]) {
    const S = new Sim({ seed: 11, players: bots(6), countdown: 0, river: R, rowdy: true, last: false }), h = createHash('sha1'); let k = 0;
    for (; k < 18000 && S.phase !== 'done'; k++) { S.step(); S.events.length = 0; if (k % 20 === 0) for (const t of S.tubers) { const p = t.rider.translation(); h.update(`${p.x},${p.y},${p.z};`); } }
    const got = h.digest('hex').slice(0, 12); ok(got === want && S.phase === 'done', `${R.name}: six race as they did in v24 (${got}, was ${want})`); S.free();
  }
});
end();
