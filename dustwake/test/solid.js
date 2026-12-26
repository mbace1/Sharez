// solid.js — nothing goes through anything. Measured, not looked at: run.cjs runs these
// in the page after the bots have been round. Each returns lines that start with ok or FAIL.
const G = __dw, T3 = G.THREE, R = [], ok = (yes, what) => R.push(`${yes ? 'ok  ' : 'FAIL'}  solid: ${what}`), P = () => G.player, random = Math.random;
const dice = (s) => { Math.random = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }, idle = (n) => { for (let i = 0; i < n; i++) { G.auto = { mx: 0, my: 0 }; G.step(1); } };
const up = (id, cp = 0) => { G.load(id); G.cam.intro = null; P().god = true; if (G.level.moment) G.level.moment.over = true; G.step(20); if (cp) G.warp(cp); }, put = (T, x, y, z, yaw = 0) => T.put(x, y, z, { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }), near = (t, x, z) => [...G.things.list].filter((k) => k.type === t && !k.noLift).sort((a, b) => Math.hypot(a.p.x - x, a.p.z - z) - Math.hypot(b.p.x - x, b.p.z - z))[0], along = (T, s) => new T3.Vector3(0, 0, s).applyQuaternion(new T3.Quaternion(T.q.x, T.q.y, T.q.z, T.q.w)).add(new T3.Vector3(T.p.x, T.p.y, T.p.z));

{ // the ground he is told about is the ground that is there
  up('boneyard'); let worst = 0; dice(5); for (let i = 0; i < 6000; i++) { const x = (Math.random() - 0.5) * 80, z = Math.random() * 200 - 18; if (G.land.quickAt(x, z) > 0.01) continue; const h = G.physics.cast(x, 90, z, 0, -1, 0, 140, (0xffff << 16) | 1); if (h) worst = Math.max(worst, Math.abs(h.y - G.land.height(x, z)) * Math.max(0.05, h.ny)); }
  ok(worst < 0.06, `height() and the solid ground agree (${(worst * 100).toFixed(1)} cm at worst)`); }

{ // a beam over the crack: laid square, askew, off to one side, he gets over; and both ends are on the rock
  let over = 0, seated = 0, n = 0; for (const [x, yaw, sx] of [[0, 0, 0], [0.2, -0.1, 0], [0.3, 0.12, 0], [0, 0.2, 0], [0.5, 0, -0.2], [0.8, 0, 0], [-0.7, -0.1, 0]]) {
    up('boneyard', 1); const T = near('timber', 7, 15); put(T, x, 2.45, 30.5, yaw); P().place(sx, 2.0, 24.2, 0); idle(90); n++; const Y = 2 * Math.atan2(T.q.y, T.q.w), ex = T.p.x + Math.tan(Y) * 6, nx = T.p.x - Math.tan(Y) * 5; if ([5.1, -5.1].every((s) => { const e = along(T, s); return G.land.height(e.x, e.z) > 1.5 && e.y - 0.12 > G.land.height(e.x, e.z) - 0.02; })) seated++;
    for (let i = 0; i < 260 && P().z < 37 && P().alive; i++) { const a = P().z < 25.5; G.cam.yaw = Math.atan2((a ? nx : ex) - P().x, (a ? 26 : 36.5) - P().z); G.auto = { mx: 0, my: 1 }; G.step(1); } if (P().alive && P().z > 36) over++; }
  ok(seated === n, `the timber reaches: ${seated} of ${n} lie on both rims`); ok(over === n, `and carries him: ${over} of ${n}`); }

{ // a board over the edge does what the weights on it say
  const run = (back) => { up('boneyard', 3); const T = near('plank', -5, 100), E = near('engine', 3, 102); put(T, 0, G.land.height(0, 105) + 0.52, 105.35); put(E, 0, G.land.height(0, 95) + 0.5, 94); idle(40); if (back) { const e = along(T, -back); put(E, e.x, e.y + 0.46, e.z, 0.2); } idle(60); let z = 106, sag = 0; for (; z < 107.75; z += 0.25) { const y = along(T, (z - T.p.z)).y; P().place(0, y + 0.06, z, 0); for (let i = 0; i < 34; i++) { idle(1); sag = Math.min(sag, P().sag); } if (P().y < G.land.height(0, 105) - 0.6 || !P().alive) return { z, sag }; } return { z: 99e9, sag }; };
  const none = run(0), good = run(1.95); ok(none.z < 107.5, `a plank with nothing on its tail tips him off (at ${(none.z - 106).toFixed(2)} m out)`); ok(good.z > 1e9, 'with an engine on the tail it holds him to the end'); ok(good.sag < -0.05, `and bends under him (${(-good.sag * 100).toFixed(0)} cm)`); }

for (const id of ['breakdown', 'mainstreet', 'pumpline', 'boneyard', 'mast', 'quarry', 'mother', 'holdout']) {
  up(id); dice(11); const V = new T3.Vector3(), p = P(); p.hurt = () => {}; p.knock = () => {}; let shown = 0, rock = 0; const cps = G.world.checkpoints; for (const w of G.worms) w.asleep = false;
  for (let t = 0; t < 60 * 30; t++) { if (t % 400 === 0) { const c = cps[(t / 400) % cps.length], s = G.world.spot(c.x, c.z, 1, 14) || c; p.place(s.x, G.world.top(s.x, s.z) + 0.05, s.z, 0); } if (t % 90 === 0) G.cam.yaw += 1.3 * (Math.random() - 0.3); G.auto = { mx: 0, my: 1 }; G.step(1); if (G.state === 'won' || G.state === 'end') break;
    if (t % 3 === 0) for (const w of G.worms) if (w.act && w.act.live && w.act.type !== 'plunge') for (let s = -1.6; s < 14; s++) { if (s < 0) V.copy(w.H).addScaledVector(w.dir, -s * w.size); else w.at(s * w.size, V); if (V.y < G.land.height(V.x, V.z) + 0.2) continue; shown++; const h = G.physics.cast(V.x, 60, V.z, 0, -1, 0, 90, (0xffff << 16) | 2); if (h && h.who.kind === 'stone' && h.y > V.y + 0.35) rock++; } }
  let deep = 0, what = ''; for (const T of G.things.list) if (!T.held && !T.swallowed) for (const c of T.colliders) G.physics.world.contactPairsWith(c, (o) => { const w = G.physics.owner.get(o.handle) || {}; if (w.kind !== 'ground' && w.kind !== 'stone') return; G.physics.world.contactPair(c, o, (m) => { for (let i = 0; i < m.numContacts(); i++) if (-m.contactDist(i) > deep && T.speed < 0.5) { deep = -m.contactDist(i); what = T.type; } }); });
  ok(rock <= shown * 0.004, `${id}: no dredger in the rock (${rock} of ${shown} points)`); ok(deep < 0.08, `${id}: nothing lying in the ground (${(deep * 100).toFixed(1)} cm ${what})`);
}
for (const id of ['breakdown', 'mainstreet', 'pumpline', 'boneyard', 'mast', 'quarry', 'mother', 'holdout']) { let twice = true; try { up(id); } catch (e) { twice = e.message; } if (twice !== true) ok(false, `${id}: will not start a second time (${twice})`); } ok(true, 'every chapter was started twice in one sitting');
Math.random = random; return R.join('\n');
