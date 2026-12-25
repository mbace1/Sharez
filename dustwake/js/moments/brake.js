// moments/brake.js — chapter 1. His own truck lets go of its brake, follows him off the
// rock with its horn stuck on, and is taken out of the air in front of him like a stick.
// It says two things at once: stay on the rock, and they are bigger than you think.
import { clamp, lerp, smooth } from '../util.js';
import { U } from '../materials.js';
import { moment } from '../moment.js';

const ROLL = 0.25, FALL = 20, AX = 1.55;                          // when it starts, how hard things fall, half the wheelbase

/** truck: the fixture. path: where it rolls, backwards, [x, z] by [x, z]; the last is on the sand */
export function brake(G, W, truck, path) {
  const T3 = G.THREE, w = G.worms[0], P = G.player, v = new T3.Vector3(), a = new T3.Vector3(), b = new T3.Vector3(), c = new T3.Vector3(), m = new T3.Matrix4(), q = new T3.Quaternion(), root = truck.parent;
  // the way it goes, a point every few centimetres, so that the wheels can be put on it
  const curve = new T3.CatmullRomCurve3(path.map(([x, z]) => new T3.Vector3(x, 0, z))), LEN = curve.getLength(), end = path[path.length - 1], at = (s, o) => curve.getPointAt(clamp(s / LEN, 0, 1), o);
  const S = { s: 0, v: 0, front: null, back: null, phase: '', side: 1, horn: 0 };
  const ear = () => G.earAt(truck.position.x, truck.position.z), ground = (x, z) => W.top(x, z, 30);
  const wheel = (o, x, z, dt) => { const g = ground(x, z); o.v -= FALL * dt; o.y += o.v * dt; if (o.y <= g) { const hit = -o.v; o.y = g; o.v = hit > 5 ? hit * 0.22 : 0; return hit; } return 0; };

  const M = moment(G, {
    secs: 9, aim(o, t) {
      const wide = G.camera.aspect > 1, X = end[0], Z = end[1], dx = P.x - X, dz = P.z - Z, D = Math.hypot(dx, dz) || 1, ux = dx / D, uz = dz / D, there = D < 23, far = there ? Math.max(wide ? 14 : 18, D + (wide ? 4.6 : 7)) : wide ? 11 : 14, e = S.phase === 'roll' ? clamp(D - 3.4, 7, 9.5) : far, k = there && S.phase === 'gone' ? smooth(0.3, 1.5, S.t) : 0, off = (wide ? 3.7 : 2.0) * S.side, x = X + ux * e + uz * off, z = Z + uz * e - ux * off;
      o[0] = x; o[2] = z; o[1] = Math.max(ground(x, z), G.land.height(x, z)) + (S.phase === 'roll' ? 0.9 : 1.7);
      const up = S.phase === 'up', h = w.H, lx = up ? h.x : truck.position.x, ly = up ? Math.max(h.y, G.land.height(h.x, h.z) + 1) : truck.position.y + 1.0, lz = up ? h.z : truck.position.z; // both of them in it: him to one side, it to the other
      const mid = S.phase === 'roll' || !there ? 0 : (wide ? 0.20 : 0.09) * e * S.side; o[3] = lerp(S.phase === 'gone' ? S.x : lx, P.x, k * 0.6) - uz * mid * (1 - k); o[4] = lerp(S.phase === 'gone' ? S.y : ly, P.y + 1.1, k); o[5] = lerp(S.phase === 'gone' ? S.z : lz, P.z, k * 0.6) + ux * mid * (1 - k);
    },
    gaze(o) { const p = S.phase === 'up' ? w.H : S.phase === 'gone' ? S : truck.position; o.x = p.x; o.z = p.z; o.y = S.phase === 'gone' ? S.y + 1 : Math.max(p.y + 0.8, G.land.height(p.x, p.z) + 1); o.fit = S.phase === 'up' ? 0.12 : 0.3; },
    step(t, dt) {
      M.still(); S.t += dt; if (w.script && S.phase !== 'gone') w.script = null;
      if (S.phase === 'roll' && t > ROLL) {
        if (!S.v) { G.sfx.creak && G.sfx.creak(ear(), 1); S.v = 1.4; } S.v = Math.min(9, S.v + dt * (S.s < LEN - 5 ? 6 : 0)); if (S.s > LEN - 4.2) S.v = Math.max(0, S.v - dt * 13); S.s = Math.min(LEN, S.s + S.v * dt);
        at(S.s, a); const n = curve.getTangentAt(clamp(S.s / LEN, 0, 1), b); S.yaw = Math.atan2(-n.x, -n.z); const sx = Math.sin(S.yaw), cz = Math.cos(S.yaw), h1 = wheel(S.front, a.x + sx * AX, a.z + cz * AX, dt), h2 = wheel(S.back, a.x - sx * AX, a.z - cz * AX, dt), hit = Math.max(h1, h2);
        if (hit > 4) { G.sfx.crash(ear(), 0.5 + hit * 0.05); G.sfx.knock('metal', ear(), 1); G.shake(0.35, a.x, a.z); G.fx.dust(a.x - sx * 1.6, S.back.y, a.z - cz * 1.6, 12, 1.8); if (!S.horn) S.horn = 1; }
        const belly = Math.max(0, ground(a.x, a.z) - 0.35 - (S.front.y + S.back.y) / 2); truck.position.set(a.x, (S.front.y + S.back.y) / 2 + belly, a.z); truck.rotation.set(-Math.atan2(S.front.y - S.back.y, 2 * AX), S.yaw, 0.02 * Math.sin(S.s * 5) * Math.min(1, S.v / 4), 'YXZ'); if (Math.random() < dt * 3 * S.v) G.fx.dust(a.x - sx * 2, S.back.y, a.z - cz * 2, 1, 0.8);
        if (S.s >= LEN - 0.02 || (S.v <= 0.05 && S.s > LEN - 4)) { S.phase = 'sit'; S.t = 0; S.horn = 1; S.at = truck.position.clone(); S.q = truck.quaternion.clone(); if (P.alive && !M.eyes) P.yaw = P.moveYaw = Math.atan2(end[0] - P.x, end[1] - P.z); }
      } else if (S.phase === 'sit' && S.t > 0.55) {
        // over the top, at the lens but past it, so that all of the mouth is seen and what is in it
        S.phase = 'up'; S.t = 0; const C = M.from(), q = M.eyes ? 0.5 : 0.75, x = S.at.x, z = S.at.z, f = Math.atan2(C[0] - x, C[2] - z); if (w.act) w.act = null; w.place(x - 5, z - 9, f); w.breach(x, z, { show: true, high: 1.15, yaw: w.over(x, z, f - S.side * q, 1.15) ?? f - S.side * q }); S.act = w.act;
      } else if (S.phase === 'up') {
        const A = w.act; if (S.held && !S.jolt) { S.jolt = 1; G.sfx.crash(ear(), 1.1); G.sfx.knock('metal', ear(), 1); G.slowT = 1.0; w.maw(v); for (let i = 0; i < 14; i++) G.fx.chip(v.x, v.y, v.z, Math.random() - 0.5, 0.7, Math.random() - 0.5, 'metal'); }
        if (S.held && w.H.y < G.land.height(w.H.x, w.H.z) - 1.2 || A !== S.act) { S.phase = 'gone'; S.t = 0; S.x = w.H.x; S.z = w.H.z; S.y = G.land.height(S.x, S.z) + 1; w.deaf = 6; const tx = S.x > P.x ? 60 : -60; w.script = () => ({ tx, tz: S.z - 12, want: 15, turn: 4, amp: 0.8 }); }
      } else if (S.phase === 'gone') { if (S.t > 0.9 && S.horn) { S.horn = 0; G.sfx.gulp(G.earAt(S.x, S.z)); } if (S.t > 0.7 && !S.said) { S.said = true; G.say('YOU', 'That was my truck.', { now: true, secs: 1.7 }); G.say('DOT', 'Then you are walking. Keep me on. I talk all day.', { secs: 3 }); } if (S.t > 1.4) M.end(false); }
      G.sfx.stuck(S.horn, S.phase === 'gone' ? smooth(0, 0.9, S.t) : 0, ear());
    },
    draw() {
      const A = w.act;
      if (S.phase === 'up' && A && A === S.act && !S.held) { const B = U.uBulge.value[w.index & 3], k = clamp(A.t / A.tell, 0, 1); truck.position.y = S.at.y + Math.max(-0.4, B.w * 0.9); if (!M.calm) truck.rotation.z = 0.10 * smooth(0.4, 1, k) * Math.sin(A.t * 11); if (A.live && w.H.y + 1.0 * w.size > truck.position.y) { S.held = true; w.head.updateMatrixWorld(true); w.head.attach(truck); S.p0 = truck.position.clone(); S.q0 = truck.getWorldQuaternion(new T3.Quaternion()); S.g0 = A.t; } }
      if (S.held) {
        // crosswise: along it, whatever way is level; and its wheels the way she is not going
        const k = A ? smooth(0, 0.22, A.t - S.g0) : 1; a.set(-Math.cos(w.yaw), 0, Math.sin(w.yaw)); b.copy(w.dir).addScaledVector(a, -w.dir.dot(a)).normalize(); c.crossVectors(b, a).normalize(); m.makeBasis(c, b, a); q.setFromRotationMatrix(m); q.slerpQuaternions(S.q0, q, k); truck.quaternion.copy(w.head.getWorldQuaternion(new T3.Quaternion()).invert()).multiply(q); truck.position.lerpVectors(S.p0, v.set(0, 1.18, 0), k); w.open = A && A.vy > 0 ? 0.95 - 0.45 * k : 0.46;
      }
    },
    /** gone, however it went */
    done(skip) { if (skip && w.act && w.act === S.act) { w.act = null; w.place(w.home.x, w.home.z); } truck.visible = false; S.held = false; G.sfx.stuck(0, 0, 0); w.deaf = 5; M.later = [4, () => { w.script = null; }]; if (skip) G.say('YOU', 'That was my truck.', { now: true, secs: 1.7 }); S.phase = 'over'; },
  });
  M.begin = () => {
    for (const k of truck.userData.cols || []) G.physics.drop(k); truck.userData.cols = []; S.phase = 'roll'; S.t = 0; const y = truck.position.y; S.front = { y, v: 0 }; S.back = { y, v: 0 }; S.side = P.x >= end[0] ? 1 : -1; if (!M.eyes && Math.hypot(P.x - end[0], P.z - end[1]) > 23) M.back = 0.02;      // from that far off it is a cut, not a flight if (w.act) w.act.quit = true;
    G.say('DOT', 'Is that your truck? It is following you.', { now: true, secs: 2.6 }); G.sfx.click();
  };
  return M;
}
