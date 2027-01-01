// dot.js — Dot, and the porch she does it all from. She sits where the wires come in, with
// the whole valley in front of her: a table, a wireless, two needles that jump when she
// talks. She looks round when somebody comes up her steps, and moves a hand when she
// speaks. The model is models/src/dot.py; the table is made/station.js.
import { smooth, clamp, wrapAngle } from './util.js';

/** x, z: the middle of the house. say(key, text, {…}): once each */
export function dotsRoom(G, W, { x, z, rot = 2.36, say }) {
  const T3 = G.THREE, H = G.build.house({ x, z, rot, nx: 3, nz: 2, front: 'wdo', back: 'wow', left: 'ww', right: 'ow', id: 'dots', floor: 0.5 }), P = G.player, root = new T3.Group(), c = Math.cos(rot), s = Math.sin(rot), w = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
  const TX = 1.78, TZ = 3.12, [ox, oz] = w(TX, TZ), part = (f, n) => { const g = G.models.group(f, n); g.traverse((m) => { m.castShadow = m.receiveShadow = true; }); return g; };
  root.position.set(ox, H.y, oz); root.rotation.y = rot; W.root.add(root); const R = { x: ox, z: oz, y: H.y, here: true, tape: true, met: false, H }, put = (g, a, b, d, r = 0) => { g.position.set(a, b, d); g.rotation.y = r; root.add(g); return g; };
  put(part('dots', 'table'), 0, 0, 0); put(part('dots', 'mike'), 0.0, 0.785, -0.30); const seat = put(part('dots', 'seat'), 0, 0, -0.70), box = put(part('dots', 'machine'), -0.86, 0.785, -0.18, 0.22), reels = [-1, 1].map((k) => { const g = part('dots', 'reel'); g.position.set(k * 0.098, 0.216, 0.02); box.add(g); return g; });
  const C = G.physics.RAPIER.ColliderDesc, q = new T3.Quaternion().setFromAxisAngle(new T3.Vector3(0, 1, 0), rot), solid = (hx, hy, hz, lx, ly, lz, kind) => { const [a, b] = w(TX + lx, TZ + lz); return G.physics.fixed(C.cuboid(hx, hy, hz).setTranslation(a, H.y + ly, b).setRotation(q), { kind, surface: 'wood' }); }; solid(1.15, 0.40, 0.42, 0, 0.40, 0, 'post'); solid(0.40, 0.42, 0.2, 0.72, 1.2, 0.05, 'post'); const her = solid(0.27, 0.66, 0.32, 0, 0.66, -0.62, 'post');
  const lampAt = w(TX - 0.59, TZ + 0.05), L = W.lamp(lampAt[0], H.y + 1.02, lampAt[1], { color: 0xffc27a, power: 1.5, size: 0.5 }), roof = w(-0.2, 3.0), L2 = W.lamp(roof[0], H.y + 2.05, roof[1], { color: 0xffa850, power: 4.2, size: 0.9 });
  // herself, from five pieces, each turning about where it is joined on
  const dot = new T3.Group(); dot.position.set(0, 0, -0.70); root.add(dot); const J = {}; for (const [n, up] of [['body'], ['head'], ['upL'], ['lowL', 'upL'], ['upR'], ['lowR', 'upR']]) { const src = G.models.get('dot', 'dot_' + n), g = new T3.Group(), m = G.models.group('dot', 'dot_' + n); m.traverse((o) => { o.castShadow = o.receiveShadow = true; }); g.add(m); g.position.copy(src.position); if (up) { g.position.sub(G.models.get('dot', 'dot_' + up).position); J[up].add(g); } else dot.add(g); J[n] = g; }
  let yaw = 0, pitch = 0, talk = 0, t = Math.random() * 9, hand = 0, near = 0;
  const stand = w(-0.15, 2.75);
  // coming up the steps: the one quiet minute there is
  W.zone({ x: stand[0], z: stand[1], r: 2.3, maxY: H.y + 1.6 }, () => { if (!R.here) return; R.met = true; const go = () => { if (G.view === 'first' && !G.xr && !G.cam.heed) { const p = new T3.Vector3(); J.head.getWorldPosition(p); R.look = { x: p.x, y: p.y + 0.08, z: p.z, at: G.real }; G.cam.heed = R.look; R.lookT = 2.4; } say('hello', 'Oh. You are shorter than you sound.', { now: true, secs: 2.6 }); G.say('YOU', 'You sound exactly like you.', { secs: 2.2 }); G.say('DOT', 'Forty years at this table, and you are the first one up those steps. I would have swept.', { secs: 4 }); G.say('DOT', 'This hill will not last the week. So I have made a tape. Two hours of me, talking about wasps.', { secs: 4.4 }); G.say('DOT', 'Put it in the box at the top of the mast, and I can go and live somewhere with a neighbour.', { secs: 4.2 }); G.goal('Take the tape'); }; go(); }, { again: true });
  const U = w(TX - 1.25, TZ - 0.35); W.use({ x: U[0], z: U[1], y: H.y, r: 1.7, when: () => R.met && R.tape && R.here && G.player.y < H.y + 1.6, label: 'TAKE THE TAPE', fn: () => { R.take(); G.sfx.click(); G.sfx.grab('metal'); say('took', 'Mind it. It is the only one, and I am not doing the wasps again.', { now: true, secs: 3.4 }); G.say('DOT', 'Up the outside. The ladders are good. Mostly the ladders are good.', { secs: 3.4 }); } });
  Object.assign(R, {
    take() { R.tape = false; box.visible = false; G.goal('Climb the mast'); if (R.onTake) R.onTake(); },
    /** she has gone out the back to her car */
    leave() { if (!R.here) return; R.here = false; dot.visible = false; seat.rotation.y = 0.9; G.physics.drop(her); },
    /** begun again from here */
    back() { if (!R.tape) return; box.visible = true; },
    update(dt) {
      t += dt; if (R.look && (R.lookT -= dt) <= 0) { if (G.cam.heed === R.look) { G.cam.fold(P, true); G.cam.heed = null; } R.look = null; } G.polite = R.here && Math.hypot(P.x - ox, P.z - oz) < 5.5; if (!R.here) return; const dx = P.x - ox, dz = P.z - oz, d = Math.hypot(dx, dz); near = d; if (d > 40) return; const on = d < 9 && P.y > H.y - 1.5, lx = dx * c - dz * s, lz = dx * s + dz * c + 0.70, want = on ? clamp(wrapAngle(Math.atan2(lx, lz)), -1.25, 1.25) : 0.10 * Math.sin(t * 0.31), k = 1 - Math.exp(-3.2 * dt); yaw += (want - yaw) * k; pitch += ((on ? clamp(-(P.y + 1.6 - H.y - 1.2) / Math.max(d, 0.8), -0.45, 0.35) : 0.10) - pitch) * k; const sp = G.hud.talking ? 1 : 0; talk += (sp - talk) * (1 - Math.exp(-7 * dt)); hand += ((sp && on ? smooth(-0.2, 0.7, Math.sin(t * 0.9)) : 0) - hand) * (1 - Math.exp(-3 * dt))
    },
    draw() {
      if (!R.here || near > 40) return; const b = Math.sin(t * 1.5), n = talk * (0.5 * Math.sin(t * 8.3) + 0.5 * Math.sin(t * 5.1 + 1)); J.body.scale.set(1 + 0.004 * b, 1 + 0.0035 * b, 1 + 0.010 * b); J.head.rotation.set(pitch + 0.035 * n + 0.012 * b, yaw * 0.86, 0.05 * Math.sin(t * 0.7) - 0.10 * yaw * talk + 0.02 * n, 'YXZ'); J.head.position.y = 1.045 + 0.003 * b; J.body.rotation.y = yaw * 0.10; for (const k of ['upL', 'upR']) J[k].position.y = 0.985 + 0.003 * b;
      J.upR.rotation.set(-0.30 * hand, 0, -0.10 * hand); J.lowR.rotation.set(-0.62 * hand + 0.05 * n * hand, -0.35 * hand, -0.35 * hand); J.lowL.rotation.set(0.012 * b + 0.02 * talk * Math.max(0, Math.sin(t * 4.2)), 0, 0); reels.forEach((r, i) => { r.rotation.y = 0.4 + i; }); if (L.s) L.s.visible = true;
    },
  });
  G.drawn.push({ draw: () => R.draw() }); return R;
}
