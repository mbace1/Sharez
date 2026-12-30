// THE SOUND OF THE WORLD TOUR, in bare node: node test/sound.mjs
// Every tune is good data on every step of the loop, for every stretch and every heat; the old rivers' score has not
// moved by a note; every level has a tune and a place; and the set pieces speak, stay few, and stop.
import { createHash } from 'node:crypto';
import { notes, LOOP, STEP, Score } from '../js/music.js?v=51';
import { TUNES, PLACES, CALLS, BIG, bigOf, airAt, partAt, levelNotes, tuneOf, Place } from '../js/level-sound.js?v=51';
import { TOUR, COURSES } from '../js/tour.js?v=51';
import { suite } from './_game.mjs';
const T0 = suite('SOUND'), end = T0.end, part = name => console.log('  ' + name), ok = (yes, msg, why) => T0.ok(yes, why && !yes ? `${msg}: ${why}` : msg);
const IDS = TOUR.map(l => l.id), MOODS = ['lobby', 'race', 'done'], HEATS = [0, .2, .4, .7, 1];

part('the house score');
{
  const h = createHash('sha256'); for (const mood of MOODS) for (const heat of [0, .1, .25, .26, .5, .55, .56, .8, 1]) for (let i = 0; i < LOOP; i++) h.update(JSON.stringify(notes(i, mood, heat)));
  ok(h.digest('hex') === '6c263e83068cb5894a6cdbc1ccc5b209b0206bb68b813836f6354c037b40b69a', 'notes() is what it was in v23, on every step, mood and heat');
  ok(COURSES.filter(c => !c.river.level).every(c => tuneOf(c.id) === null), 'the old rivers play the house tune');
}

// ── a WebAudio that only counts ────────────────────────────────────────────
function deaf() {
  const c = { currentTime: 0, sampleRate: 44100, state: 'running', live: new Set(), made: 0, bad: [] };
  const val = (v, what) => { if (!Number.isFinite(v)) c.bad.push(what + ' ' + v); return v; };
  const param = name => { const p = { set value(v) { p.v = val(v, name); }, get value() { return p.v || 0; } }; for (const k of ['setValueAtTime', 'linearRampToValueAtTime', 'setTargetAtTime', 'exponentialRampToValueAtTime']) p[k] = (v, t) => { if (k === 'setValueAtTime') p.first = true; val(v, name + '.' + k); val(t, name + ' time'); if (k[0] === 'e' && !(v > 0)) c.bad.push(name + ' ramps to ' + v); return p; }; p.cancelScheduledValues = () => p; p.setValueCurveAtTime = (list, t) => { for (const v of list) val(v, name); val(t, name); return p; }; return p; };
  const node = (src = false) => { const n = { connect: to => { if (!to) c.bad.push('connected to nothing'); return to; }, disconnect() {} }; for (const k of ['gain', 'frequency', 'detune', 'Q', 'pan', 'delayTime', 'playbackRate', 'threshold', 'ratio', 'attack', 'release', 'knee', 'offset']) n[k] = param(k); n.setPeriodicWave = () => {}; if (!src) c.gains?.push(n);
    if (src) { const r = { end: Infinity }; n.start = (t = c.currentTime) => { val(t, 'start'); c.made++; c.live.add(r); }; n.stop = t => { r.end = val(t ?? c.currentTime, 'stop'); }; } return n; };
  for (const k of ['createGain', 'createBiquadFilter', 'createStereoPanner', 'createDelay', 'createDynamicsCompressor', 'createWaveShaper', 'createConvolver']) c['create' + k.slice(6)] = () => node();
  c.createOscillator = c.createBufferSource = c.createConstantSource = () => node(true); c.createPeriodicWave = () => ({}); c.createBuffer = (n, l) => ({ getChannelData: () => new Float32Array(l) });
  c.to = t => { c.currentTime = t; for (const r of c.live) if (r.end <= t) c.live.delete(r); }; c.out = node(); return c;
}

part('a tune each');
const seen = new Set();
for (const { id, river } of TOUR) {
  const T = TUNES[id]; ok(!!T, id + ' has a tune'); if (!T) continue;
  const parts = Object.keys(T.parts), form = T.form;
  ok(form[0][0] === 0 && form.every(([s, p], i) => T.parts[p] && s < river.LENGTH && (!i || s > form[i - 1][0])) && parts.every(p => form.some(f => f[1] === p)), `${id}: its parts are in order and all of them are played (${form.map(f => f.join(' ')).join(', ')})`);
  let bad = '', most = 0, loud = 0; const voices = new Set(), c = deaf(), S = new Score(c, c.out, {});
  for (const name of parts) {
    const P = T.parts[name]; for (const key of ['hook', 'calm']) for (const b of P[key] || []) if (b.length > 16) bad ||= `${name}.${key} has a bar of ${b.length}`;
    if (!P.hush) for (const [root, chord] of P.prog) if (!(root > 30 && root < 50) || chord.length !== 3) bad ||= `${name}: a chord of ${chord}`;
    for (const mood of MOODS) for (const heat of HEATS) for (let i = 0; i < LOOP; i++) {
      const list = levelNotes(id, i, mood, heat, name); let sum = 0; most = Math.max(most, list.length);
      for (const [v, n, vol, late, len] of list) { voices.add(v); sum += vol; if (typeof v !== 'string' || !Number.isInteger(n) || n && (n < 30 || n > 96) || !(vol > 0 && vol < .7) || !(late >= 0 && late < STEP) || !(len > 0 && len <= 16)) bad ||= `${name} ${mood} step ${i}: ${[v, n, vol, late, len]}`; }
      loud = Math.max(loud, sum); c.to(c.currentTime + .01); const before = c.made; for (const x of list) { const m = c.made; S.play(x, c.currentTime); if (c.made === m) bad ||= `nobody plays the ${x[0]}`; }
    }
  }
  ok(!bad && !c.bad.length, `${id}: every note of ${parts.length} parts is one the band can play`, bad || c.bad[0]);
  ok(most <= 24, `${id}: at most ${most} notes at once`);
  // as music: nothing outside the key and the chord, and no half step against a chord note on a beat
  let sour = '', rub = ''; const DRUMS = new Set(['kick', 'shaker', 'clap', 'snare', 'tom', 'conga', 'doum', 'tek', 'crash', 'cave doum', 'cave tek']);
  for (const name of parts) { const P = T.parts[name], key = P.scale || T.scale; if (P.hush) continue; for (const heat of [.1, .8]) for (let i = 0; i < LOOP; i++) { const [root, chord] = P.prog[(i >> 4) % P.prog.length], all = [root, ...chord]; for (const [v, n] of levelNotes(id, i, 'race', heat, name)) { if (DRUMS.has(v)) continue; const mine = all.some(c => (n - c) % 12 === 0), at = `${name} bar ${(i >> 4) + 1} step ${i % 16}: ${v} ${n} over ${all}`; if (!mine && !key.includes(n % 12)) sour ||= at; if (!mine && i % 4 === 0 && chord.some(c => [1, 11].includes(Math.abs(n - c) % 12))) rub ||= at; } } }
  ok(!sour, id + ': everybody is in key', sour); ok(!rub, id + ': nothing grinds on the beat', rub);
  const main = parts.find(p => (T.parts[p].hook || []).length === 8), tune = JSON.stringify(T.parts[main]?.hook); ok(!seen.has(tune), id + ': nobody else has its hook'); seen.add(tune);
  const count = (p, mood, heat) => { let n = 0; for (let i = 0; i < LOOP; i++) n += levelNotes(id, i, mood, heat, p).length; return n; };
  ok(parts.every(p => T.parts[p].hush || count(p, 'race', .8) > count(p, 'race', .1)), id + ': rough water lifts every part of it');
  ok(count(form[0][1], 'lobby', 0) > 40 && count(form[0][1], 'lobby', 0) < count(form[0][1], 'race', .8), id + ': the lobby has it too, quieter');
  ok(partAt(id, -20) === form[0][1] && partAt(id, 9999) === form[form.length - 1][1] && partAt(id, 0, 'done') === form[form.length - 1][1], id + ': there is a part for anywhere on the river');
}
{ const F = 'the-big-falls', edge = [450, 500, 560].map(s => partAt(F, s)); ok(edge.every(p => HEATS.every(h => Array.from({ length: LOOP }, (q, i) => levelNotes(F, i, 'race', h, p).length).every(n => n === 0))), 'over the edge of The Big Falls nobody plays at all'); const all = s => Array.from({ length: LOOP }, (q, i) => levelNotes(F, i, 'race', 1, partAt(F, s)).length).reduce((x, y) => x + y); ok(all(575) > 1.8 * all(20), `and at the bottom everybody does (${all(20)} notes a loop at the start, ${all(575)} there)`); }

{ // a gain left at 1 until its first event ticks when the source starts a sample early: on the tour every one starts from nothing
  const c = deaf(), S = new Score(c, c.out, {}), river = TOUR[0].river, P = new Place(c, c.out, {}, { river, pieces: { list: [] } }), quiet = (what, f) => { c.gains = []; f(); const n = c.gains.filter(g => g.gain.first && g.gain.v !== 0 && g.gain.v !== .5).length; c.gains = null; ok(!n, what, n); };
  S.update('race', .7, tuneOf(TOUR[0].id), 0); quiet('no note of the tour can tick', () => { for (const { id } of TOUR) for (const name in TUNES[id].parts) for (let i = 0; i < LOOP; i++) for (const n of levelNotes(id, i, 'race', .8, name)) S.play(n, 1); });
  quiet('nor anything that lives there', () => { for (const f of Object.values(CALLS)) f(P.kit, c.out, 1); for (const B of Object.values(BIG)) for (const k of ['beat', 'say', 'start', 'hit', 'thud', 'turn', 'toss', 'bump', 'flop', 'surface', 'up', 'out']) B[k]?.(P.kit, c.out, 1, 1); });
}

part('a place each');
for (const { id, river } of TOUR) {
  ok(!!PLACES[id], id + ' has a place'); let bad = '', top = 0;
  for (let s = -20; s < river.LENGTH + 40; s += 3) { const A = airAt(id, s); for (const [f, v] of A.beds) { if (!(f > 30 && f < 12000 && v >= 0)) bad ||= `at ${s}: ${f} ${v}`; if (id !== 'the-big-falls') top = Math.max(top, v); } for (const c in A.calls) if (!CALLS[c] || !(A.calls[c] >= 0)) bad ||= `who is ${c}?`; }
  ok(!bad && top < .1, id + ': quiet, and everybody in it is known', bad || top);
}
ok(airAt('nowhere', 50).beds.length === 3, 'a level nobody has written a place for gets a fair one');
{ const v = s => airAt('the-big-falls', s).beds[0][1]; let up = true; for (let s = 5; s <= 530; s += 5) if (v(s) < v(s - 5) - 1e-9) up = false; ok(up && v(20) < .04 && v(530) > .5, 'the falls are there from the start and only ever get nearer'); }

part('the big things');
for (const { id, river } of TOUR) {
  const set = river.level.pieces?.(river) || {}, c = deaf(), sim = { river, pieces: { list: (set.moving || []).map(p => ({ every: 0, until: 26, warn: 0, ...p, on: p.always ? 0 : -1, tau: p.always ? 0 : -1, run: 0, done: false, bodies: p.bodies.map(b => ({ ...b, at: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0 } })) })) } };
  const list = sim.pieces.list; for (const p of list) for (const b of p.bodies) b.pose(0, b.at, 0);
  const P = new Place(c, c.out, {}, sim), H = 1 / 30, spoke = new Set(), once = P._once.bind(P); P._once = (f, x, z, B, ...r) => { spoke.add(B); return once(f, x, z, B, ...r); }; let most = 0, s = 0;
  for (let k = 0; s < river.LENGTH; k++) {
    const t = k * H; c.to(t); s = t * 10;
    for (const p of list) { if (p.done) continue; if (s > p.s + p.until) { p.done = true; continue; } if (p.on < 0 && p.s - s < p.wake) { p.on = t; P.event({ t: 'piece', id: p.id, what: 'starts' }); } if (p.on < 0) continue; const since = t - p.on; p.run = p.every ? Math.floor(since / p.every) : 0; p.tau = since - p.run * p.every; for (const b of p.bodies) b.pose(p.tau, b.at, p.run); }
    P.update({ x: river.cx(s), y: 0, z: -s }); most = Math.max(most, c.live.size);
    if (k % 90 === 0) for (const what of ['hit', 'bump']) P.event({ t: 'piece', id: list[k / 90 % list.length | 0]?.id || 'raft', what, x: river.cx(s), y: 0, z: -s - 3 });
  }
  for (const what of ['starts', 'hit', 'bump', 'flop', 'sings']) for (const b of set.afloat || []) P.event({ t: 'piece', id: b.id || 'raft', what, x: P.at.x, y: 0, z: P.at.z - 3 });
  ok(!c.bad.length, id + ': nothing it says is out of range', c.bad[0]); ok(most <= 60, `${id}: at most ${most} sounds alive at once, set pieces and creatures together`);
  const mute = list.filter(p => p.bodies.length && !spoke.has(bigOf(p.id)) && !bigOf(p.id).live); ok(!mute.length, `${id}: every set piece is heard (${[...new Set(list.map(p => p.id))].join(', ')})`, mute.map(p => p.id).join());
  P.stop(); c.to(c.currentTime + 6); ok(c.live.size === 0, id + ': leave the race and nothing is left running', c.live.size);
}
{
  const c = deaf(), river = TOUR[0].river, sim = { river, pieces: { list: [{ id: 'nobody-knows', s: 20, on: 0, tau: 0, run: 0, warn: 1, every: 0, bodies: [{ parts: [{}], at: { x: river.cx(20), y: 9, z: -20, yaw: 0 } }] }, { id: 'hollow', s: 20, on: 0, tau: 0, bodies: [] }] } }, P = new Place(c, c.out, {}, sim); let threw = '';
  try { for (let k = 1; k < 300; k++) { c.to(k / 30); sim.pieces.list[0].bodies[0].at.y = 9 - (k % 60) * .15; P.update({ x: 0, y: 0, z: -15 }); } for (const what of ['starts', 'hit', 'bump', 'sings', 'reach', 'tune']) for (const id of ['nobody-knows', 'hollow', 'gone', undefined]) P.event({ t: 'piece', id, what }); } catch (e) { threw = e.message; }
  ok(!threw && !c.bad.length && c.made > 20, 'a set piece this file never heard of still sounds, and breaks nothing', threw || c.bad[0]); ok(bigOf('ice-cream-boat') === BIG.cruise && bigOf('zeppelin') === BIG['*'], 'a boat sounds like a boat, a stranger like a stranger');
}
{ // the party pools: the crowd comes up as you get there, goes up again for a ride, and is gone when you leave
  const pools = TOUR.filter(({ river }) => river.level.pool); ok(pools.length === 7, 'seven rivers have a party pool', pools.length); let bad = '';
  for (const { id, river } of pools) { const Q = river.level.pool, c = deaf(), P = new Place(c, c.out, {}, { river, pieces: { list: [] } }), at = s => { c.to(c.currentTime + .05); P.update({ x: river.cx(s), y: 0, z: -s }); return P._party(airAt(id, s), s, 0); }; const far = at(Q.s - 60).beds[1][1] - airAt(id, Q.s - 60).beds[1][1], mid = (Q.s + Q.to) / 2, in0 = at(mid).beds[1][1] - airAt(id, mid).beds[1][1];
    const made = c.made; for (const what of ['up', 'out', 'prize', 'roar', 'bounce', 'nobody']) { c.to(c.currentTime + 1.2); at(mid); P.event({ t: 'party', what, x: river.cx(mid), y: 0, z: -mid }); } const loud = at(mid).beds[1][1] - airAt(id, mid).beds[1][1]; if (far || !(in0 > .01) || !(loud > in0) || c.bad.length || c.made < made + 20) bad ||= [id, far, in0, loud, c.bad[0], c.made - made].join(' '); P.stop(); c.to(c.currentTime + 6); if (c.live.size) bad ||= id + ' leaves ' + c.live.size + ' running'; }
  ok(!bad, 'each crowd is louder inside, louder still after a ride, and quiet when you go', bad);
}
end();
