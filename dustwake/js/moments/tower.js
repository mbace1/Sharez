// moments/tower.js — chapter 2. The water tower comes down on it with its mouth open. It
// has been lying on the town's power line, so every lamp goes out, and then they come back
// one by one down the whole street, and strings of bulbs nobody has seen lit in a while.
// Kill it some other way and the lights come on all the same.
import { clamp, lerp, smooth, wrapAngle } from '../util.js';
import { glowTex } from '../world.js';
import { moment } from '../moment.js';

const BULBS = 13;

/** strings of bulbs over the street, dark until somebody frees the line. at: [house, z, house, z], … */
function strings(G, W, at) {
  const T3 = G.THREE, wire = new T3.LineBasicMaterial({ color: 0x15110d, transparent: true, opacity: 0.8 }), bulb = new T3.PointsMaterial({ map: glowTex(), color: new T3.Color(2.2, 1.25, 0.5), size: 1.7, transparent: true, depthWrite: false, blending: T3.AdditiveBlending, fog: false, toneMapped: false });
  return at.map(([h1, z1, h2, z2]) => {
    const a = new T3.Vector3(h1.x + 4.6, h1.y + 3.5, z1), b = new T3.Vector3(h2.x - 4.6, h2.y + 3.5, z2), p = [], q = [], v = new T3.Vector3(), put = (o, k) => { v.lerpVectors(a, b, k); v.y -= 1.35 * 4 * k * (1 - k); o.push(v.x, v.y, v.z); };
    for (let i = 0; i < 24; i++) { put(p, i / 24); put(p, (i + 1) / 24); } for (let i = 0; i < BULBS; i++) put(q, (i + 0.5) / BULBS);
    const g = (o) => new T3.BufferGeometry().setAttribute('position', new T3.Float32BufferAttribute(o, 3)), L = new T3.LineSegments(g(p), wire), B = new T3.Points(g(q), bulb); B.visible = false; B.renderOrder = 18; W.root.add(L, B); for (const h of [h1, h2]) { const was = h.onFall; h.onFall = (x) => { L.visible = false; S.gone = true; B.visible = false; if (was) was(x); }; }
    const S = { z: (z1 + z2) / 2, gone: false, lit(k) { B.visible = !S.gone && k > 0; B.geometry.setDrawRange(0, Math.round(k * BULBS)); } }; return S;
  });
}

export function tower(G, W, T, w) {
  const T3 = G.THREE, P = G.player, t = T.tower, S = { d: [-0.8, -0.6], x: 0, z: 0, a: 0, phase: '', t: 0 }, H = new T3.Vector3(), ss = strings(G, W, [[T.motel, 32.6, T.shack, 33], [T.supply, 24, T.diner, 22.6], [T.garage, 13.6, T.diner, 16.6]]);
  // the lights: out, a breath, then one after another from the tower to the pumps
  const row = [...T.lamps.map((l) => ({ z: l.z, l })), ...ss.map((s) => ({ z: s.z, s }))].sort((a, b) => b.z - a.z), was = T.lamps.map((l) => l.on), run = { t: -1 };
  const lights = () => { if (run.t >= 0) return; run.t = 0; T.lamps.forEach((l, i) => { was[i] = l.on; l.on = false; }); G.sfx.knock('metal', G.earAt(0, 30), 0.6); };
  const light = (r, k) => { if (r.s) r.s.lit(k); else if (k > 0 && !r.l.on && was[T.lamps.indexOf(r.l)] && !r.done) { r.done = true; r.l.on = true; r.l.power *= 1.35; r.l.flicker = 0; } };
  W.tick((dt) => { if (run.t < 0 || run.t > 16) return; /* only so many lamps can light the sand at once: for now, the ones he is looking at */ if (M.eyes) for (const l of T.lamps) l.far = l.x > 0 ? lerp(0.4, 1, smooth(8, 15, run.t)) : 1; const b = run.t; run.t += dt; row.forEach((r, i) => { const at = 1.8 + i * 0.2; if (run.t > at) { if (b <= at) { G.sfx.click(); G.sfx.knock('metal', G.earAt(0, r.z), 0.35); } light(r, clamp((run.t - at) / (r.s ? 0.55 : 0.01), 0, 1)); } }); });

  const M = moment(G, {
    secs: 8, rate: 4, aim(o, n) {
      // low, up the street from it, with the whole town behind; then up over what is left of it and in under the bulbs
      const wide = G.camera.aspect > 1, k = S.phase === 'down' ? smooth(1.0, 3.6, S.t) : 0, e = wide ? 18.4 : 21, x = S.x + Math.sin(S.a) * e, z = S.z + Math.cos(S.a) * e, g = Math.max(G.land.height(x, z), W.top(x, z, 30)), y = G.land.height(S.x, S.z), up = smooth(0.1, 0.9, n);
      o[0] = lerp(x, wide ? 1.5 : 7, k); o[1] = lerp(g + 0.9, y + (wide ? 7.2 : 8.4), k) + 1.8 * Math.sin(Math.PI * k); o[2] = lerp(z, S.z - (wide ? 2 : 8), k); const q = wide ? 1.4 : 0.7; o[3] = lerp(S.x + Math.cos(S.a) * q, wide ? 0 : -7.5, k); o[4] = lerp(y + lerp(3.2, wide ? 5.9 : 5.6, up), y + (wide ? 3.2 : 3.6), k); o[5] = lerp(S.z, 16, smooth(0, 0.8, k));
    },
    // the head of it and what is falling on it; then the wreck; then the length of the street
    gaze(o) { const y = G.land.height(S.x, S.z); if (S.phase === 'down' && S.t > 1.7) { const far = Math.hypot(P.x, P.z - 22) < 16; o.narrow = 0; o.fit = 0.3; o.x = far ? 8 : 0; o.z = far ? 21 : 22; o.y = G.land.height(0, 20) + 3.2; } else { o.x = S.x; o.z = S.z; o.y = S.phase === 'down' ? y + 2.5 : Math.max(y + 3, Math.min(y + 8, w.H.y + 0.8)); o.fit = 0.2; /* and it is a street away: he screws his eyes up */ o.narrow = clamp((Math.hypot(P.x - S.x, P.z - S.z) - 14) / 40, 0, 0.42); } },
    step(n, dt) {
      M.still(w); S.t += dt; const A = w.act;
      if (S.phase === 'up') { if (!S.slow && n > 0.72) { S.slow = true; G.slowT = 1.5; } if (t.landed) { S.phase = 'down'; S.t = 0; if (!w.dead && !w.dying && w.state !== 'limp') w.hurt(99, 'tower'); G.slowT = 0.5; G.sfx.crash(G.earAt(S.x, S.z), 1.2); } else if (n > 4.5) { M.end(false); return; } if (!A && !t.landed && n > 2.6) w.howl(S.x, S.z, t, { hold: 2, tell: 0.05 }); }
      else if (S.phase === 'down') { if (S.t > 0.25) lights(); if (S.t > 0.4 && !S.said) { S.said = true; G.say('DOT', 'You dropped the TOWER on it.', { now: true, secs: 1.7 }); G.say('DOT', 'And off the power line. Look at that. Main Street.', { secs: 3 }); } if (S.t > 5.0) M.end(false); }
    },
    draw() { if (S.phase === 'up' && w.act && w.act.type === 'howl') { const y = G.land.height(S.x, S.z); w.maw(H); w.open = Math.max(w.open, 1.15 * smooth(y - 1, y + 2.5, H.y)); } },
    done(skip) { if (skip && !S.said) G.say('DOT', 'You dropped the TOWER on it! It was lying on the power line. Look at that. Main Street.', { now: true }); if (!w.dead && !w.dying && w.state !== 'limp') w.hurt(99, 'tower'); S.phase = 'over'; lights(); if (skip) run.t = Math.max(run.t, 1.7); },
  });
  M.begin = () => {
    const v = t.body.angvel(), l = Math.hypot(v.x, v.z) || 1; S.d = [-v.z / l, v.x / l]; S.x = t.x + S.d[0] * 5; S.z = t.z + S.d[1] * 5; S.phase = 'up'; S.t = 0; w.act = null; { const a = Math.atan2(-S.d[0], -S.d[1]), f = wrapAngle(0.24 - a); S.a = Math.abs(f) < 0.95 ? a + (f < 0 ? -0.95 : 0.95) : 0.24; }      // never with the tower itself in the way
    w.lose(); w.place(S.x - S.d[0] * 2, S.z - S.d[1] * 2, Math.atan2(S.d[0], S.d[1])); w.howl(S.x, S.z, t, { hold: 2.4, tell: 0.35 }); G.hud.hush();
  };
  M.lights = lights;
  /** the tower has let go: is it near enough to be under it? */
  M.near = () => !w.dead && !w.dying && w.state !== 'limp' && Math.hypot(w.H.x - t.x, w.H.z - t.z) < 14;
  return M;
}
