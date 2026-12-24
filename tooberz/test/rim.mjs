// TAKING A TUBE and THE PLUNGER. Bare node, about a minute.
//   node test/rim.mjs [hang climb answers yank payback fresh gone hands plunger cord boulder swimmer bots fair same old]
import { Sim, initPhysics, noInput, WEAPONS, WEAPON_IDS, WHITEWATER as R, CLASSIC, DAM_BREAK, load, suite, bots } from './_game.mjs';
const { RIM } = await load('rim'), { PLUNGE } = await load('plunger'), { HOLD } = await load('scuffle');
await initPhysics();
const { ok, part, end } = suite('rim');
const near = (a, b, by) => Math.abs(a - b) <= by, len = v => Math.hypot(v.x, v.y ?? 0, v.z);

// a (the swimmer, or whoever has the plunger) beside b on easy water, and c well out of it.
// Nothing else floats about, so a scene is only ever about the two of them.
function pair({ gap = 1.6, at = 128, seed = 3, dz = 0, swim = true } = {}) {
  const s = new Sim({ seed, players: [{}, {}, {}], river: R, countdown: 0, rowdy: true }), [a, b, c] = s.tubers, x = R.cx(at);
  s.crates.length = s.mines.length = s.floats.length = 0;
  s.teleport(a, x - gap / 2, -at + dz, { x: 0, y: 0, z: -4 }); s.teleport(b, x + gap / 2, -at, { x: 0, y: 0, z: -4 }); s.teleport(c, x, -at - 25, { x: 0, y: 0, z: -4 });
  s.step([]); for (const t of s.tubers) t.safeT = 0;
  if (swim) { const k = a.tube; s._unseat(a, { x: 0, y: 0, z: 0 }, null, 'crash'); a.rider.setLinvel(b.tube.body.linvel(), true); a.overT = RIM.wait; away(s, k); }
  s.events.length = 0;
  return { s, a, b, c, log: [], go(n, ia = {}, ib = {}) { for (let i = 0; i < n; i++) { const f = v => ({ ...noInput(), ...(typeof v === 'function' ? v() : v) }); s.step([f(ia), f(ib), noInput()]); this.log.push(...s.events); s.events.length = 0; } return this; }, saw(t) { return this.log.filter(e => e.t === t); } };
}
function away(s, k) { const p = k.body.translation(); k.body.setTranslation({ x: R.cx(-p.z - 12), y: p.y, z: p.z + 12 }, true); }
const toward = (t, o, k = 1) => () => { const p = t.rider.translation(), q = o.rider.translation(), d = Math.hypot(q.x - p.x, q.z - p.z) || 1; return { grab: true, mx: (q.x - p.x) / d * k, mz: (q.z - p.z) / d * k }; };
const sound = s => {   // nobody holds, or is held by, somebody who is not there; and one rider to a tube, one tube to a rider
  for (const t of s.tubers) {
    if (t.rim && (t.seated || t.finished || t.rim.host.guest !== t || !t.rim.host.seated || t.rim.host.tube !== t.rim.tube || t.rim.host.finished)) return 'rim';
    if (t.guest && t.guest.rim?.host !== t) return 'guest';
    if (t.line?.to && (t.line.phase !== 'stuck' || t.line.to.finished || t.finished)) return 'line';
    if (t.seated !== !!t.tube || t.tube && t.tube.rider !== t) return 'seat';
  }
  return s.tubes.filter(k => k.rider).length === s.tubers.filter(t => t.seated).length ? '' : 'tubes';
};

await part('hang', () => {
  const p = pair(), { s, a, b } = p; a.overT = .2; p.go(5, { grab: true }); ok(!a.rim, 'not in the first half second in the water');
  a.overT = RIM.wait; p.go(2, { grab: true }); ok(a.rim?.host === b && b.guest === a && a.rim.tube === b.tube, 'HANDS near an occupied tube: a hand on the rim');
  const e = p.saw('rim')[0]; ok(e?.id === 1 && e.by === 0 && Number.isFinite(e.x + e.y + e.z), 'and it is said, with a place');
  const over = a.overT; let dip = 0, far = 0; for (let k = 0; k < 50 && a.rim; k++) { p.go(1, { grab: true }); if (!a.rim) break; const q = b.tube.body.rotation(), m = a.rim; dip += 2 * (q.x * q.y - q.w * q.z) * -m.nx + 2 * (q.y * q.z + q.w * q.x) * -m.nz; const u = a.rider.translation(), v = b.tube.body.translation(); far = Math.max(far, Math.hypot(u.x - v.x, u.z - v.z)); }
  ok(a.rim && far < 2.4, `they are towed along (${far.toFixed(1)} m at most)`); ok(dip > 0, 'and that side of the tube goes down'); ok(a.overT === over, 'the clock on being overboard waits'); ok(near(Math.hypot(a.rim.nx, a.rim.nz), 1, .01) && a.rim.k > 0 && a.rim.age > .7, 'which way, how far in and how long, for the drawing');
  s.free();
  for (const [k, why] of [['finished', 'finished'], ['bubbleT', 'in a bubble'], ['safeT', 'just climbed in']]) { const q = pair(); q.b[k] = 1; q.go(4, { grab: true }); ok(!q.a.rim, 'nobody hangs on somebody ' + why); q.s.free(); }
  const t = pair(); t.s.teleport(t.c, t.b.tube.body.translation().x + 1.6, t.b.tube.body.translation().z); const k = t.c.tube; t.s._unseat(t.c, { x: 0, y: 0, z: 0 }, null, 'crash'); t.c.overT = 1; away(t.s, k);
  t.go(3, { grab: true }); ok(t.a.rim && t.s.scuffle.rim.near(t.c) !== t.b, 'one guest to a tube'); t.s.free();
});

await part('climb', () => {
  const time = (mine, theirs) => { const p = pair(), { a, b } = p, tube = b.tube; let k = 0, bad = '', side = null; for (; k < 260 && !a.seated && !(k > 5 && !a.rim); k++) { p.go(1, mine ? toward(a, b) : { grab: true }, () => theirs && a.rim ? { mx: a.rim.nx, mz: a.rim.nz } : {}); bad ||= sound(p.s); if (a.rim) side = [a.rim.nx, a.rim.nz]; } return { p, k: k / 60, tube, bad, side, in: a.seated }; };
  const o = time(true, false), { p, tube } = o, { a, b } = p;
  ok(o.in && near(o.k, RIM.push, .15), `pushing toward it they are in after ${o.k.toFixed(2)} s`); ok(!o.bad, 'never two in one tube, nor half a hold: ' + o.bad);
  ok(a.tube === tube && tube.rider === a && !b.seated && !b.tube, 'they have the tube and the owner has the river'); ok(b.thrown && a.stats.dunks === 1 && p.saw('dunk').some(e => e.id === 1 && e.by === 0 && e.why === 'steal'), 'and it is their doing');
  const e = p.saw('steal')[0]; ok(e?.id === 1 && e.by === 0 && !a.rim && !b.guest, 'STEAL'); ok(a.safeT > 1.3, 'left alone for a moment');
  const out = () => { const q = b.rider.translation(), T = tube.body.translation(); return (q.x - T.x) * o.side[0] + (q.z - T.z) * o.side[1]; }, d0 = out(); p.go(12); ok(d0 > .5 && out() > d0 + .2, `out of the far side (${d0.toFixed(1)} then ${out().toFixed(1)} m)`); p.go(100, { grab: true }); ok(sound(p.s) === '', 'all in order afterwards'); p.s.free();
  const slow = time(false, false); ok(slow.in && slow.k > o.k + .1 && slow.k < 1.9, `just hanging on takes a little longer (${slow.k.toFixed(2)} s)`);
  const lean = time(true, true); ok(lean.in && lean.k > o.k * 1.6, `an owner leaning away about halves it (${lean.k.toFixed(2)} s)`);
  const both = time(false, true); ok(!both.in && both.p.saw('rimoff').some(e => e.why === 'tired'), 'and against somebody who only hangs there, that is enough: three seconds and they slip off');
  ok(near(both.k, RIM.longest, .2), `(${both.k.toFixed(2)} s)`); both.p.go(30, { grab: true }); ok(!both.p.a.rim, 'arms gone: not again at once'); for (const x of [slow, lean, both]) x.p.s.free();
});

await part('answers', () => {
  const p = pair(), { a, b } = p; p.go(30, { grab: true }); ok(a.rim, 'hanging'); b.hopCool = 0; p.go(1, { grab: true }, { hop: true });
  ok(!a.rim && !b.guest && b.seated && p.saw('rimoff')[0]?.why === 'hop' && p.saw('rimoff')[0].id === 0 && p.saw('rimoff')[0].by === 1, 'a hop throws them off');
  const at = p.s.clock; let on = 0; for (let k = 0; k < 90; k++) { const q = b.tube.body.translation(); a.rider.setTranslation({ x: q.x - 1.4, y: q.y, z: q.z }, true); p.go(1, () => ({ grab: k % 4 > 0 })); if (a.rim) { on = p.s.clock - at; break; } }
  ok(on >= RIM.rest - .05 && on < RIM.rest + .2, `and no rim is theirs for a second (${on.toFixed(2)})`); p.s.free();
  for (const kind of ['paddle', 'noodle']) { const q = pair(); q.go(20, { grab: true }); q.b.item = { kind, uses: 2, max: 2 }; q.b.cool = 0; q.go(14, { grab: true }, () => q.a.rim ? { fire: true, ax: -q.a.rim.nx, az: -q.a.rim.nz } : {}); ok(!q.a.rim && q.saw('rimoff')[0]?.why === 'hit', `a ${kind} does too`); q.s.free(); }
  const h = pair(); h.go(20, { grab: true }); h.s.scuffle._shove(h.c, h.b, 1, 0, .5, h.b.rider.translation()); ok(!h.a.rim && h.a.rimCool > 0, 'and so does somebody shoving the tube they hang on'); h.s.free();
});

await part('yank', () => {
  const p = pair(); p.go(8, { grab: true }); p.go(2); ok(!p.a.rim && !p.saw('yank').length && !(p.b.reelT > 0), 'let go at once and nothing happened'); p.s.free();
  const q = pair(); q.go(30, { grab: true }); q.b.risky = false; q.b.tippy = 0; const nx = q.a.rim.nx; q.s.scuffle.shaky = () => false; q.go(1); let e = q.saw('yank')[0];
  ok(e?.id === 1 && e.by === 0 && e.in === false && q.b.seated && q.b.reelT > 1.5 && q.b.reelX * nx < 0, 'let go after a moment: a yank, and a steady owner reels toward you'); q.s.free();
  const r = pair(); r.go(30, { grab: true }); r.b.reelT = 1; r.b.knockT = 0; r.go(1); e = r.saw('yank')[0]; ok(e?.in === true && !r.b.seated && r.b.thrown && r.a.stats.dunks === 1, 'a shaky one goes in'); r.s.free();
});

// a robs b, and b is left beside the tube
const robbed = () => { const p = pair(); let k = 0; while (!p.a.seated && k++ < 200) p.go(1, toward(p.a, p.b)); return p; };
await part('payback', () => {
  const p = robbed(), { s, a, b, c } = p; ok(a.safeT > 1 && b.robbed?.by === 0, 'robbed');
  let k = 0; while (!b.rim && k < 90) { p.go(1, {}, toward(b, a)); k++; } ok(b.rim?.host === a && k < 60 && a.safeT > 0, `hitting back needs no waiting and no permission (${(k / 60).toFixed(2)} s)`);
  ok(!s.scuffle.rim._open(c, a) , 'and nobody else may: they are left alone'); while (b.rim && !b.seated) p.go(1, {}, toward(b, a));
  ok(b.seated && !a.seated && p.saw('steal').length === 2, 'robbed back'); a.overT = 1; b.safeT = 0; k = 0; let again = false;
  for (; k < 60 * 6; k++) { if (a.seated) { const t = a.tube; s._unseat(a, { x: 0, y: 0, z: 0 }, null, 'crash'); away(s, t); a.overT = 1; } const q = b.tube.body.translation(); if (k % 30 === 0) a.rider.setTranslation({ x: q.x - 1.4, y: q.y, z: q.z }, true); p.go(1, () => ({ grab: k % 5 > 0 })); again ||= !!a.rim; }
  ok(!again, 'and there it ends: not the same two again for some seconds'); s.scuffle.rim.ban.fill(0); ok(s.scuffle.rim.truce === undefined && RIM.truce >= 5, 'which is a number'); s.free();
  const y = robbed(); y.go(1); k = 0; while (!y.b.rim && k++ < 90) y.go(1, {}, toward(y.b, y.a)); y.go(26, {}, toward(y.b, y.a)); y.a.reelT = 1; y.a.knockT = 0; y.go(1); ok(y.saw('yank').some(e => e.by === 1 && e.in), 'a yank pays them back as well'); y.s.free();
});

await part('fresh', () => {
  let slow = 0, wet = 0, n = 0, bad = 0;
  for (const at of [70, 100, 128, 160, 200, 246, 300, 352, 412, 470]) for (const u of [-3, 3]) {
    const s = new Sim({ seed: at, players: [{}, {}], river: R, countdown: 0, rowdy: true }), [a, b] = s.tubers; if (s.rocks.some(k => Math.hypot(k.x - R.cx(at) - u, k.z + at) < k.r + 3)) { s.free(); continue; }
    s.crates.length = 0; s.teleport(b, R.cx(at) + u, -at, { x: 0, y: 0, z: -3 }); s.teleport(a, R.cx(at) - u, -at - 6); s.step([]); const k0 = a.tube; s._unseat(a, { x: 0, y: 0, z: 0 }, null, 'crash'); away(s, k0);
    a.overT = 1; b.safeT = 0; s.scuffle.rim._take(a, b); a.rim.k = 1; const q = b.tube.body.translation(); a.rider.setTranslation({ x: q.x - 1, y: q.y, z: q.z }, true); s.events.length = 0; s.step([{ ...noInput(), grab: true }]);
    if (!s.events.some(e => e.t === 'steal')) { s.free(); continue; }
    n++; const free = s.tubes.filter(k => !k.rider); if (free.length !== 1) bad++; let up = 0;
    for (let k = 1; k < 420 && !b.seated; k++) {
      s.events.length = 0; s.step([]); if (!up) for (const t of free) if (!t.rider && !t.bobT) away1(s, t, b);
      const e = s.events.find(e => e.t === 'freshtube'); if (e) { up = k / 60; slow = Math.max(slow, up); const T = s.tubes.find(t => t.meant === 1).body.translation(), P = b.rider.translation();
        if (e.id !== 1 || Math.hypot(T.x - P.x, T.z - P.z) > 2 || s.rocks.some(r => Math.hypot(r.x - T.x, r.y - T.y, r.z - T.z) < r.r + 1) || R.ground(T.x, T.z) > T.y - .2 || Math.abs(T.x - R.cx(-T.z)) > R.halfW(-T.z) - 1) bad++; }
      if (b.seated) wet = Math.max(wet, k / 60);
    }
    if (!b.seated || sound(s)) bad++; s.free();
  }
  ok(n >= 10 && slow > RIM.fresh - .05 && slow < 2.95, `robbed anywhere on the river: a tube comes up inside ${slow.toFixed(1)} s (${n} places)`); ok(!bad, `never in a rock, the bank or the bed, and always one free (${bad})`); ok(wet < 3.6, `and they are sitting in one ${wet.toFixed(1)} s after, at worst`);
  const p = robbed(); p.go(3); let k = 0; while (!p.b.rim && k++ < 90) p.go(1, {}, toward(p.b, p.a)); p.a.move.x = 0; const m = p.b.rim; if (m) { p.s.clock += 3; p.go(20, {}, { grab: true }); } ok(m && !p.saw('freshtube').length, 'not while they have a hand on a rim'); p.s.free();
});
function away1(s, k, b) { const p = b.rider.translation(); k.body.setTranslation({ x: R.cx(-p.z - 9), y: p.y, z: p.z + 9 }, true); k.body.setLinvel({ x: 0, y: 0, z: 0 }, true); }

await part('gone', () => {
  const ends = {
    'the owner is lifted off': p => p.s._rescue(p.b, 140, 'stall'), 'the guest is lifted off': p => p.s._rescue(p.a, 140, 'stall'), 'the owner is moved': p => p.s.teleport(p.b, R.cx(140), -140), 'the owner goes in': p => p.s._unseat(p.b, { x: 0, y: 0, z: 0 }, null, 'flip'),
    'the owner is bubbled': p => p.s._bubble(p.b, null), 'the guest is bubbled': p => p.s._bubble(p.a, null), 'the owner gets home': p => { p.s.river = { ...R, LENGTH: 100 }; }, 'a mine': p => { const q = p.b.rider.translation(); p.s._blast(q.x, q.y, q.z, 3.3, 66, 1.9, null, 'mine'); },
  };
  for (const k in ends) for (const swim of [true, false]) {
    const p = pair({ swim, gap: swim ? 1.6 : 4 }), { a, b, s } = p;
    if (swim) p.go(20, { grab: true }); else { a.item = { kind: 'plunger', uses: 2, max: 2 }; a.cool = 0; p.go(20, { fire: true, ax: 1 }); }
    const had = swim ? !!a.rim : a.line?.to === b; ends[k](p); p.go(2, swim ? { grab: true } : { fire: true, ax: 1 }); s.river = R;
    const e = sound(s); ok(had && !(swim ? a.rim || b.guest : a.line?.to) && !e, `${swim ? 'a hand' : 'a cord'}, and ${k}: nobody holds anything (${had} ${e})`); s.free();
  }
});

await part('hands', () => {
  const p = pair(), it = p.a.item = { kind: 'plunger', uses: 2, max: 2 }; p.go(6, { fire: true }); ok(!p.a.rim && !p.a.line, 'something in your hand: a tap is not yet a hold'); p.go(8, { fire: true }); ok(p.a.rim && p.a.item === it && it.uses === 2 && !p.a.line, 'a hold takes the rim and does not use it'); p.s.free();
  const q = pair(); q.go(2, { fire: true }); ok(q.a.rim, 'empty hands: the one button does it at once'); q.s.free();
});

await part('plunger', () => {
  ok(WEAPONS.plunger.uses === 5 && !WEAPON_IDS.includes('plunger') && WEAPON_IDS.length === 9, 'the other rivers never hear of it');
  const roll = (river, rowdy) => { const s = new Sim({ seed: 3, players: [{}, {}], river, rowdy }), n = [{}, {}]; for (const i of [0, 1]) { s.tubers[0].rank = i + 1; for (let k = 0; k < 3000; k++) { const w = s._roll(s.tubers[0]); n[i][w] = (n[i][w] || 0) + 1; } } s.free(); return n; };
  const n = roll(R, true); ok(!n[0].sling && !n[1].sling && n[0].plunger > 100 && n[1].plunger > n[0].plunger * 1.2, `in the canyon it is where the slingshot was, and likelier at the back (${n[0].plunger} and ${n[1].plunger} of 3000)`);
  for (const [r, rowdy] of [[CLASSIC, true], [DAM_BREAK, true], [R, false]]) { const m = roll(r, rowdy); ok(!m[0].plunger && !m[1].plunger && m[0].sling > 100, 'and nowhere else'); }
});

const armed = (o = {}) => { const p = pair({ swim: false, gap: 5, ...o }); p.a.item = { kind: 'plunger', uses: 2, max: 2 }; p.a.cool = 0; return p; };
await part('cord', () => {
  let p = armed(); p.go(1, { fire: true, ax: 1 }); ok(p.a.line?.phase === 'out' && p.a.item.uses === 2 && p.saw('plunge').length === 1, 'a press fires it, there and then, and costs nothing yet');
  let k = 0; while (p.a.line?.phase === 'out' && k++ < 40) p.go(1, { fire: true, ax: 1 }); ok(p.a.line?.to === p.b && k < 16 && p.saw('thunk')[0]?.id === 1 && p.saw('thunk')[0].by === 0 && p.a.item.uses === 1, `and it sticks to them, which is what wears it (${(k / 60).toFixed(2)} s)`);
  const d0 = p.a.line.len; p.go(40, { fire: true, ax: 1 }); ok(p.a.line?.to === p.b && p.a.line.len < d0 - .5 && p.a.line.taut > 0 && p.a.item.uses === 1, 'still holding: it holds on, winds in, and does not fire again');
  p.go(80, { fire: true, ax: 1 }); ok(p.a.grip?.other === p.b && !p.a.line && p.saw('plungeoff')[0]?.why === 'hand' || p.saw('plungeoff')[0]?.why === 'tired', 'all the way in it is a hand'); p.go(160, { fire: true, ax: 1 }); ok(p.a.item?.uses === 1 && !p.a.line, 'and the button does nothing more until it is let go'); p.s.free();
  p = armed(); p.go(3, { fire: true, ax: 1 }); p.go(40, { ax: 1 }); ok(p.saw('plungeoff')[0]?.why === 'letgo' && p.b.seated && !(p.b.reelT > 0) && !p.a.line, 'let go unwound: it comes off, and that is all'); p.s.free();
  p = armed({ gap: 5 }); p.go(2, { fire: true, ax: -1 }); k = 0; while (p.a.line && k++ < 90) p.go(1, { fire: true, ax: -1 }); ok(p.saw('plungeoff')[0]?.why === 'miss' && !p.saw('thunk').length && k > 20 && k < 65 && p.a.item.uses === 2, `nobody there: a miss, which is free, and it is reeled in (${(k / 60).toFixed(2)} s in all)`); p.s.free();
  p = armed(); p.a.item.uses = 1; p.go(40, { fire: true, ax: 1 }); ok(!p.a.item && p.a.line?.to === p.b && !p.a.grip, 'the last one holds on too, with nothing left in your hand'); p.go(200, { fire: true, ax: 1 }); p.go(3); ok(!p.a.line && !p.a.tired, 'and your hands are your own again after'); p.s.free();
  // wound up and let go
  for (const shaky of [false, true]) {
    p = armed({ gap: 6 }); p.go(14, { fire: true, ax: 1 }); p.go(40, { fire: true, ax: 1, mx: -1 }); const c = p.a.line; ok(c?.to === p.b && c.brace > PLUNGE.brace, `pull away and it winds up (${c?.brace.toFixed(2)})`); p.b.knockT = 0; p.s.scuffle.shaky = t => shaky && t === p.b; const v = p.b.tube.body.linvel().x; p.go(1, { ax: 1, mx: -1 });
    const e = p.saw('yank')[0]; ok(e?.line === true && e.by === 0 && e.id === 1 && e.in === shaky && p.b.seated === !shaky, shaky ? 'let go: a shaky one goes in' : 'let go: a steady one reels'); ok(shaky ? p.a.stats.dunks === 1 && p.b.rider.linvel().x < 0 : p.b.reelT > 1.5 && p.b.tube.body.linvel().x < v - .5, 'toward you, and your doing'); p.s.free();
  }
  p = armed(); p.go(20, { fire: true, ax: 1 }); p.b.hopCool = 0; p.go(1, { fire: true, ax: 1 }, { hop: true }); ok(p.saw('plungeoff')[0]?.why === 'hop' && p.a.line?.phase === 'back' && p.b.seated, 'a hop pops it off'); p.s.free();
  p = armed({ gap: 6 }); p.go(20, { fire: true, ax: 1 }); p.s.scuffle._free = () => false; k = 0; while (p.a.line?.phase === 'stuck' && k++ < 260) p.go(1, { fire: true, ax: 1 }); ok(p.a.line && k < 190, `it does not last for ever (${(k / 60).toFixed(1)} s)`); p.s.free();
  p = armed(); p.go(20, { fire: true, ax: 1 }); const q = p.b.rider.translation(); p.s.teleport(p.a, q.x, q.z + 14); ok(!p.a.line, 'moved: no cord'); p.s.free();
  p = armed(); p.go(20, { fire: true, ax: 1 }); p.a.rider.translation = () => ({ x: q.x, y: 60, z: q.z }); p.go(1, { fire: true }); ok(p.saw('plungeoff')[0]?.why === 'snap', 'over a big drop it goes'); p.s.free();
});

await part('boulder', () => {
  let n = 0, worst = 0, turned = 0, kept = 0, stuck = 0;
  for (const seed of [2, 3, 4]) {
    const s = new Sim({ seed, players: [{}], river: R, countdown: 0, rowdy: true }), a = s.tubers[0]; s.crates.length = s.mines.length = s.floats.length = 0; s.step([]);
    for (const k of s.rocks.filter(k => k.r > 1.1 && k.y + k.r > s.water.height(k.x, k.z) + .8)) {
      const side = k.u > 0 ? -1 : 1, x = k.x + side * (k.r + 2.6), z = k.z + 1.5; if (Math.abs(x - R.cx(-z)) > R.halfW(-z) - 1.5 || R.DROPS.some(([d]) => Math.abs(d + z) < 9) || s.rocks.some(o => o !== k && Math.hypot(o.x - x, o.z - z) < o.r + 1.5)) continue;
      s.teleport(a, x, z, { x: 0, y: 0, z: -5 }); a.safeT = 9; a.item = { kind: 'plunger', uses: 2, max: 2 }; a.cool = 0; a.hopCool = 9; s.step([]); s.events.length = 0;
      let on = 0, last = null; for (let i = 0; i < 200; i++) { const p = a.rider.translation(), l = Math.hypot(k.x - p.x, k.z - p.z); s.step([{ ...noInput(), fire: true, ax: (k.x - p.x) / l, az: (k.z - p.z) / l }]); if (a.line?.rock) { on += 1 / 60; last = a.line; } worst = Math.max(worst, len(a.rider.linvel()), a.tube ? len(a.tube.body.linvel()) : 0); }
      if (!on) continue; n++; kept = Math.max(kept, on); if (Math.abs(last.turn) > .5) turned++; const e = s.events.find(e => e.t === 'thunk'); if (e?.id !== -1 || e.by !== 0) stuck++; if (a.line?.rock) stuck++;
      s.events.length = 0;
    }
    s.free();
  }
  ok(n >= 8 && !stuck, `it sticks to boulders (${n})`); ok(turned > n * .4, `and swings you round them (${turned} of ${n})`); ok(kept <= PLUNGE.round + .05, `never for longer than ${kept.toFixed(2)} s`); ok(worst < 20, `and throws nobody (${worst.toFixed(0)} m/s)`);
});

await part('swimmer', () => {
  const p = pair({ swim: false, gap: 6 }), { s, a, b } = p, k = b.tube; s._unseat(b, { x: 0, y: 0, z: 0 }, null, 'crash'); b.rider.setLinvel(a.rider.linvel(), true); away(s, k); a.item = { kind: 'plunger', uses: 2, max: 2 }; a.cool = 0; const gap = () => { const u = a.rider.translation(), v = b.rider.translation(); return Math.hypot(u.x - v.x, u.z - v.z); }, g0 = gap();
  p.go(14, { fire: true, ax: 1 }); ok(a.line?.to === b, 'it takes hold of a swimmer'); let on = 0; while (a.line?.to && on++ < 200 && !b.seated) p.go(1, { fire: true, ax: 1 }); ok(gap() < g0 * .6, `and lands them (${g0.toFixed(1)} to ${gap().toFixed(1)} m)`); ok(!p.saw('yank').length && !p.saw('dunk').some(e => e.by === 0), 'without a knock'); s.free();
});

await part('bots', () => {
  // whole races: it happens, not all day, and nothing is ever left pointing at nobody
  const n = { rim: 0, steal: 0, rimoff: 0, plunge: 0, thunk: 0, yank: 0, freshtube: 0 }; let bad = '', fast = 0, held = 0;
  for (const seed of [6, 11, 12, 21]) {
    const s = new Sim({ seed, players: bots(6), countdown: 0, river: R, rowdy: true });
    for (let k = 0; k < 7200 && s.phase !== 'done'; k++) { s.step(); for (const e of s.events) { if (e.t in n) n[e.t]++; if (['rim', 'steal', 'rimoff', 'yank', 'freshtube', 'plunge', 'thunk', 'plungeoff'].includes(e.t) && !Number.isFinite(e.x + e.y + e.z)) bad = 'no place for ' + e.t; } s.events.length = 0; for (const t of s.tubers) { if (t.rim) held = Math.max(held, t.rim.age); fast = Math.max(fast, len(t.rider.linvel()), t.tube ? len(t.tube.body.linvel()) : 0); if (t.line?.phase === 'stuck' && t.line.age > PLUNGE.longest + .1) bad = 'cord'; } }
    for (const t of s.tubers) if (t.rim || t.guest || t.line) bad = 'left over at the end'; ok(s.phase === 'done' && s.firstFinishT < 105, `they get home (${s.firstFinishT.toFixed(0)} s)`); s.free();
  }
  ok(!bad, 'every hold has somebody at both ends: ' + bad); ok(fast < 25, `nothing flies (${fast.toFixed(0)} m/s)`); ok(held <= RIM.longest + .05, 'nobody hangs for ever');
  ok(n.rim >= 8 && n.rim < 60 && n.steal >= 1 && n.steal < 24, `rims ${n.rim} and steals ${n.steal} in four races`); ok(n.rimoff > 0 && n.freshtube > 0, `some shaken off (${n.rimoff}), some sent a fresh tube (${n.freshtube})`); ok(n.plunge > 6 && n.thunk > n.plunge * .4 && n.yank > 0, `plungers ${n.plunge}, stuck ${n.thunk}, yanks of either kind ${n.yank}`);
});

await part('fair', () => {
  // one person and five bots: whose hands are on them, and when
  let early = 0, two = 0, soon = 0, on = 0;
  for (const seed of [2, 5, 9]) {
    const s = new Sim({ seed, players: [{}, ...bots(5)], river: R, countdown: 0, rowdy: true }), me = s.tubers[0], B = { cool: 1, hold: 0, lane: 0, laneT: 1, ax: 0, az: -1 }; me.peace = true; let last = -99;
    for (let k = 0; k < 7200 && s.phase !== 'done'; k++) {
      me.bot = B; const i = s._bot(me); me.bot = null; s.step([{ ...i, grab: false, fire: false }]);
      for (const e of s.events) if (e.id === 0 && (e.t === 'rim' || e.t === 'thunk')) { on++; if (s.time < 8) early++; if (s.clock - last < 6.9) soon++; last = s.clock; }
      if (s.tubers.filter(o => o !== me && (o.rim?.host === me || o.line?.to === me || o.grip?.other === me)).length > 1) two++; s.events.length = 0;
    }
    s.free();
  }
  ok(!early, 'nobody touches you in the first eight seconds'); ok(!two, 'never two of them at once'); ok(!soon, `with a rest in between (${on} in three races)`);
});

await part('swim', () => {
  // however they got there, the river gives them a tube back
  const s = new Sim({ seed: 3, players: [{}, {}], river: R, countdown: 0, rowdy: true }), t = s.tubers[0]; s.crates.length = 0; s.teleport(t, R.cx(60), -60);
  s._unseat(t, { x: 0, y: 0, z: 0 }, null, 'crash'); let k = 0; for (; k < 600 && !t.seated; k++) { const q = t.rider.translation(); for (const o of s.tubes) if (!o.rider) o.body.setTranslation({ x: q.x, y: o.body.translation().y, z: q.z + 30 }, true); s.step([]); }
  ok(t.seated && k / 60 > 5.8 && k / 60 < 6.3, `nobody swims for longer than six seconds (${(k / 60).toFixed(1)})`); s.free();
});

await part('same', () => {
  const run = () => { const s = new Sim({ seed: 21, players: bots(6), countdown: 0, river: R, rowdy: true }); let h = 0, n = 0; for (let k = 0; k < 3600; k++) { s.step(); n += s.events.filter(e => e.t === 'rim' || e.t === 'thunk').length; s.events.length = 0; for (const t of s.tubers) { const p = t.rider.translation(); h = Math.imul(h ^ Math.round(p.x * 1e6) ^ Math.round(p.z * 1e6), 16777619); } } s.free(); return h + ':' + n; };
  const a = run(); ok(a === run() && !a.endsWith(':0'), 'a seed plays the same twice, hangs and cords and all: ' + a);
});

await part('old', () => {
  for (const [river, rowdy] of [[CLASSIC, true], [DAM_BREAK, true], [R, false]]) { const s = new Sim({ seed: 1, players: bots(2), river, rowdy }), t = s.tubers[0]; ok(s.scuffle === null && !('rim' in t) && !('line' in t), 'nobody there has a rim or a cord'); s.free(); }
});
end();
