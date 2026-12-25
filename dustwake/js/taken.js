// taken.js — the end of Pump Line. A truck has come, with its lights on and room for
// two. Dot says she is switching off and coming down, and then she does.
//
//   sign     the cart has crashed. Dot talks, he runs, three of them run with him
//   still    she is off the air. They stop, turn round and go. The truck toots
//   swell    the sand goes up under the truck. Up to here he is steered by the player
//   up       Old Mother has it, lights and horn and all. She shows it to him
//   after    dark. What she did not want comes back, and he says one thing
//
// He cannot die in any of it and cannot get to the truck: she comes up when he is near,
// or when he has stood about long enough. A press jumps to the end.
import { clamp, lerp, smooth } from './util.js';
import { U } from './materials.js';
import { film } from './moment.js';

const TELL = 1.5, NEAR = 14, LONG = 7.5;
const LIT = /* glsl */`varying vec2 vB; varying float vF; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vec3 n = normalize(mat3(modelMatrix) * normal); vF = abs(dot(n, normalize(cameraPosition - w.xyz))); vB = uv; gl_Position = projectionMatrix * viewMatrix * w; }`;
// a beam is brightest at the lamp and through its middle, and comes out between the teeth in fingers
const BEAM = /* glsl */`varying vec2 vB; varying float vF; uniform float uK, uTeeth, uT; void main() { float d = 1.0 - vB.y, a = vB.x * 6.2832; float f = pow(1.0 - d, 2.2) * smoothstep(0.0, 0.03, d) * pow(vF, 1.6); f *= mix(1.0, 0.25 + 1.1 * smoothstep(-0.1, 0.5, sin(a * 4.0 + 0.6)) * (0.7 + 0.3 * sin(a * 9.0 + 2.0)), uTeeth); gl_FragColor = vec4(vec3(1.0, 0.88, 0.62) * f * uK, 1.0); }`;

export function taken(G, W, { x: X0, z: Z0 }) {
  let X = X0, Z = Z0, y0 = G.land.height(X, Z);
  const T3 = G.THREE, still = !!G.cam.calm, v = new T3.Vector3(), u = new T3.Vector3(), q = new T3.Quaternion(), NOSE = new T3.Quaternion().setFromAxisAngle(new T3.Vector3(1, 0, 0), -Math.PI / 2).premultiply(new T3.Quaternion().setFromAxisAngle(new T3.Vector3(0, 1, 0), 0.5)), P = G.player;
  const truck = W.fixture('truck', ['body', 'glass', 'under', 'tyres', 'hubs'], X, Z, { rot: Math.PI, y: y0 }), root = truck.parent;
  const cone = new T3.ConeGeometry(5.6, 30, 28, 1, true).rotateX(-Math.PI / 2).translate(0, 0, 15), mats = [], lamps = [-0.62, 0.62].map((s) => {
    const L = W.lamp(0, 0, 0, { color: 0xfff0c8, power: 90, size: 4 }), m = new T3.ShaderMaterial({ vertexShader: LIT, fragmentShader: BEAM, uniforms: { uK: { value: 0 }, uTeeth: { value: 0 }, uT: { value: 0 } }, transparent: true, depthWrite: false, blending: T3.AdditiveBlending, side: T3.DoubleSide, toneMapped: false }), b = new T3.Mesh(cone, m); b.position.set(s, 0.95, 2.7); b.rotation.x = 0.03; b.renderOrder = 17; b.frustumCulled = false; truck.add(b); L.s.position.set(s, 0.95, 2.75); truck.add(L.s); mats.push(m); return Object.assign(L, { side: s, b }); });
  const tyre = G.models.group('kit', 'tyre'); tyre.visible = false; tyre.traverse((o) => { o.castShadow = o.receiveShadow = true; }); root.add(tyre);
  const w = G.addWorm({ kind: 'mother', home: { x: X, z: Z - 40, asleep: true, bounds: { x0: X - 60, x1: X + 60, z0: 0, z1: Z + 40 } }, size: 1.75, hp: 60 }); w.keep = true;
  const S = { phase: '', t: 0, w, truck, k: 1, warm: 0.4, film: null };
  // drawn once under the sand while the chapter is still dark, so that nothing has to be got ready when she comes up
  w.place(4, 40, 0); w.mesh.visible = w.head.visible = true;
  const hold = () => { X = X0; Z = Z0; y0 = G.land.height(X, Z); S.roll_ = 0; root.add(truck); truck.position.set(X, y0, Z); truck.rotation.set(0, Math.PI, 0); truck.scale.setScalar(1); truck.visible = true; S.held = false; S.k = 1; S.horn = 0; for (const L of lamps) { L.on = true; L.flicker = 0; } }; hold();
  const go = (p) => { S.phase = p; S.t = 0; }, d = () => Math.hypot(P.x - X, P.z - Z), ear = () => G.earAt(X, Z), rest = () => { w.act = null; w.asleep = true; w.above = false; w.place(X, Z - 40, 0); w.hush = 0; };

  // ── the three of them ──
  const three = () => G.worms.filter((o) => o !== w && !o.dead && !o.dying && o.state !== 'limp'), SIDE = [[-10, 18], [6.5, 24], [13, 15]];
  const run = () => three().forEach((o, i) => { const [a, b] = SIDE[i % 3]; if (o.act) o.act.quit = true; o.lose(); o.asleep = false; o.home.bounds.z1 = o.bounds.z1 = Z - 14; if (!o.act) o.place(P.x + Math.sign(a) * 17, P.z - 8 - 3 * i, 0); o.script = () => { o.lose(); const by = o.z < Z0 - 48; /* wide of the rock he is standing on, or they come out under his feet */ return { tx: by ? P.x + Math.sign(a) * 17 : P.x + a, tz: by ? Z0 - 40 : Math.min(P.z + b, Z0 - 20), want: 17, turn: 4, amp: 0.85 }; }; });
  const flee = () => three().forEach((o, i) => { const sx = P.x + [-6.5, 6.5, 12][i % 3] * (G.camera.aspect > 1 ? 1 : 0.62), sz = P.z + [15, 19, 11][i % 3]; let t = 0, up = false; if (o.act) o.act.quit = true; o.deaf = 20;
    o.script = (_, dt) => { t += dt; o.lose(); if (!up) { if (t < 0.75 + 0.12 * i) { o.hush = 1; o.speed *= 0.8; return { tx: o.x, tz: o.z + 9, want: 0, turn: 0, amp: 0.7 }; } up = true; o.place(sx, sz, Math.PI); o.peek(sx, sz, P); return { tx: sx, tz: sz - 9, want: 0, turn: 0, amp: 0 }; }
      const past = o.z < P.z - 6; if (o.z < P.z - 70) { o.asleep = true; o.hide(); } return { tx: past ? o.x + Math.sign(sx - P.x) : sx, tz: P.z - 200, want: 24, turn: 9, amp: 1 }; }; });

  Object.assign(S, {
    /** from the cart, before it hits the end */
    hail() { if (S.hailed) return; S.hailed = true; G.say('DOT', 'Lights! That is them! And room for two!', { now: true, secs: 2.9 }); },
    begin() { S.hail(); go('sign'); P.god = true; G.weather.gustNow(0); run(); G.goal('The truck'); S.said = 0; },
    /** if he will not come to the truck, the truck comes to him */
    drive(dt, on) { S.roll_ += ((on ? 8 : 0) - S.roll_) * Math.min(1, dt * 2); if (S.roll_ < 0.05) return; Z -= S.roll_ * dt; X += clamp(P.x - X, -1, 1) * 0.08 * S.roll_ * dt; y0 = G.land.height(X, Z); truck.position.set(X, y0, Z); truck.rotation.set(-Math.atan2(G.land.height(X, Z - 1.6) - G.land.height(X, Z + 1.6), 3.2), Math.PI, 0); if (Math.random() < dt * 12) G.fx.dust(X + (Math.random() - 0.5) * 2, y0, Z + 2, 2, 0.6); },
    /** she is off the air, and everything knows it before he does */
    off() { go('still'); G.level.gone = true; S.toot = 0; G.hud.hush(); G.sfx.click(); G.sfx.carrier(0); G.sfx.hushMusic(30); G.note('OFF THE AIR', 1.8); flee(); },
    swell() {
      go('swell'); w.asleep = false; w.place(X, Z, Math.PI); G.goal(''); const D = d() || 1, e = Math.min(D, 32); S.ux = (P.x - X) / D; S.uz = (P.z - Z) / D; S.D = e; S.side = Math.abs(P.x - X) > 4 ? -Math.sign(P.x - X) : 1; S.ax = X + S.ux * e; S.az = Z + S.uz * e; w.lift(X, Z, { x: S.ax, z: S.az }, { tell: TELL, calm: still, far: G.camera.aspect > 1 ? 0.75 : 0.45 }); },
    /** the lens is where he is: low behind him, with all of her in front */
    cut() { if (G.view === 'first') { S.eyes = { x: X, y: y0 + 2, z: Z, fit: 0.2, at: G.real }; G.cam.heed = S.eyes; return; } if (S.D < 31) { S.ax = P.x; S.az = P.z; } S.film = film(G, (w) => S.aim(w)).open(); P.yaw = P.moveYaw = Math.atan2(X - P.x, Z - P.z); },
    /** and behind his own eyes there is no lens: he stands there with his hands up and looks. The truck, her, the wheel */
    gaze(o) { if (S.phase === 'after') { const k = tyre.visible && S.t < 4.2; o.x = k ? tyre.position.x : X; o.z = k ? tyre.position.z : Z; o.y = k ? Math.min(tyre.position.y, P.y + 6) : y0 + 3; o.fit = 0.35; o.narrow = 0; } else { const h = S.held; o.x = h ? w.H.x : X; o.z = h ? w.H.z : Z; o.y = h ? Math.max(y0 + 2, w.H.y + 1.5) : truck.position.y + 2; o.fit = h ? 0.12 : 0.25; } },
    blink() { if (S.eyes && G.cam.heed === S.eyes) { G.cam.fold(P, true); G.cam.heed = null; } S.eyes = null; },
    aim(want) {
      const wide = G.camera.aspect > 1, A = w.act, after = S.phase === 'after', in_ = after ? smooth(0.3, 2.0, S.t) : 0, up = after ? 1 - smooth(0.1, 1.8, S.t) : still ? 1 : A ? smooth(-0.1, 1.2, A.t - A.tell) : 0, out = still ? 1 : after ? 1 : 0.45 + 0.55 * smooth(-1, 1, A ? A.t - A.tell : 0), B = lerp(Math.max(12, (wide ? 32 : 43) - S.D) * out, wide ? 5.6 : 7.4, in_), C = lerp(8 * out, wide ? 2.4 : 1.7, in_) * S.side;
      const ax = lerp(S.ax, P.x, in_), az = lerp(S.az, P.z, in_), bx = ax + S.ux * B + S.uz * C, bz = az + S.uz * B - S.ux * C, by = Math.max(G.land.height(bx, bz), G.world.top(bx, bz)) + 1.1, m = 0.15 + 0.6 * in_, off = lerp((wide ? 0.6 : 0.35) * C, -0.1 * S.side, in_);
      want[0] = bx; want[1] = by; want[2] = bz; want[3] = lerp(X, ax, m) - S.uz * off; want[4] = y0 + lerp(lerp(wide ? 2.6 : 3.2, 1.0, in_), wide ? 9.8 : 9, up); want[5] = lerp(Z, az, m) + S.ux * off;
    },
    /** as it is when all of this is over */
    end(wait) { if (S.phase === 'won') return; go('won'); S.blink(); S.horn = 0; if (S.skip) { rest(); truck.visible = false; S.k = 0; } G.win({ wait }); },
    reset() { hold(); G.level.gone = false; G.level.dim = 1; S.hailed = false; rest(); tyre.visible = false; if (S.film) S.film.drop(); S.film = null; S.blink(); S.phase = ''; },
    update(dt) {
      if (S.warm > 0 && (S.warm -= dt) <= 0) rest(); if (!S.phase) return; S.t += dt; const t = S.t, A = w.act;
      if (S.film && S.phase !== 'won' && S.film.skipped()) { S.skip = true; S.end(350); return; }
      if (S.phase === 'sign') { if (S.said < 1 && t > 0.5) { S.said = 1; G.say('DOT', 'I am coming down. First time in forty years.', { secs: 3.1 }); G.say('DOT', 'Switching off now.', { secs: 1.7 }); } if (t > 5.9 || d() < 36) S.off(); }
      else if (S.phase === 'still') { if (t > 3.3 + 3.4 * S.toot) { S.toot++; S.beep = 0.62; } if (S.beep > 0) { const b = S.beep; S.beep -= dt; for (const k of [0.6, 0.3]) if (b > k && S.beep <= k) G.sfx.horn(ear()); } S.k = S.beep > 0 && (S.beep % 0.3) < 0.13 ? 0.15 : 1; S.drive(dt, t > 2.8 && d() > 20 && Z > Z0 - 36); if (d() < 9 || (G.view === 'first' && t > 2.2 && d() < (G.camera.aspect > 1 ? 24 : 31)) || (t > 3.8 && d() < NEAR) || (t > 5 && d() < 27) || t > LONG) S.swell(); }
      else if (S.phase === 'swell' || S.phase === 'up') {
        if (!S.film && !S.eyes && t > 0.5) S.cut(); if (A && A.live && S.phase === 'swell') { S.phase = 'up'; S.up = 0; if (S.D < 24 && P.down <= 0) P.knock(S.ux * 6.5 - S.uz * S.side * 2.2, 5, S.uz * 6.5 + S.ux * S.side * 2.2, 0); } if (S.phase === 'up') { S.up += dt; /* his feet are his own: but nobody walks up to that */ if (S.eyes && P.down <= 0 && Math.hypot(P.x - w.x, P.z - w.z) < (G.camera.aspect > 1 ? 13 : 19)) { const a = P.x - w.x, b = P.z - w.z, l = Math.hypot(a, b) || 1; P.knock(a / l * 6.5, 5, b / l * 6.5, 0); } } const e = ear(); S.k = 1; S.horn = A && A.t > 0.95 ? 1 : 0;
        if (S.held && A) { const a = A.t - A.tell; for (const c of A.bites) if (a > c && a - dt <= c) { G.sfx.crash(e, 0.6); G.sfx.knock('metal', e, 1); w.maw(v); for (let i = 0; i < 10; i++) G.fx.chip(v.x, v.y, v.z, Math.random() - 0.5, 0.6, Math.random() - 0.5, 'metal'); S.jolt = 0.34; } if (A.away) { S.k = clamp((w.H.y - y0 + 3.2 * w.size) / (2.2 * w.size), 0, 1); S.muf = clamp((y0 + 3.4 * w.size - w.H.y) / (3.6 * w.size), 0, 1); } } S.jolt = Math.max(0, (S.jolt || 0) - dt); if (S.jolt > 0 && Math.random() < 0.5) S.k *= 0.25;
        if (!A) { go('after'); G.level.dim = 0.1; S.k = 0; truck.visible = false; w.asleep = true; w.hide(); S.muf = 1; S.fall = null; S.fx = null; }
      } else if (S.phase === 'after') {
        // the horn is still going, a long way down, until it is swallowed. Then a wheel
        S.horn = t < 1.0 ? 0.8 : 0; if (t > 1.0 && !S.gulp) { S.gulp = true; G.sfx.gulp(G.earAt(X, Z)); } S.roll(t - 0.7, dt); if (t > 3.9 && !S.last) { S.last = true; S.beepT = 0.5; } if (S.beepT > 0) { S.beepT -= dt; S.horn = S.beepT > 0.2 ? 0.7 : 0; } if (t > 4.4 && !S.line) { S.line = true; G.say('YOU', 'Dot? ... Do not come down.', { secs: 3 }); } if (t > 6.6) S.end(1300);
      }
      w.lose(); if (S.phase !== 'after' && S.phase !== 'won') { S.gulp = S.last = S.line = false; S.beepT = 0; } G.sfx.stuck(S.horn, S.muf || 0, ear());
    },
    /** a wheel comes down by itself, looks for somewhere to go, and lies down */
    roll(t, dt) {
      if (t < 0) return; const R = 0.40, T1 = 0.75, T2 = 2.6; tyre.visible = true; tyre.scale.setScalar(1.08); let x, z, h, lean = 0, yaw, spin;
      const k = clamp((t - T1) / T2, 0, 1), s = 1 - (1 - k) ** 2, ang = -1.5 + 4.6 * s, r = lerp(2.0, 0.5, s), l = G.camera.aspect > 1 ? 2.9 : 1.5, fw = S.eyes ? 4.6 : 1.0, sd = S.eyes ? 0.6 : l; if (S.eyes && !S.fx) S.fx = [P.x, P.z]; const [fx, fz] = S.eyes ? S.fx : [P.x, P.z], cx = fx - S.ux * fw + S.uz * S.side * sd, cz = fz - S.uz * fw - S.ux * S.side * sd; x = cx + Math.sin(ang) * r; z = cz + Math.cos(ang) * r; yaw = ang; spin = ang * r / R;
      if (t < T1) { const e = t / T1; h = 16 * (1 - e * e); spin = -9 * (1 - e); } else { const b = t - T1; h = b < 0.5 ? 1.2 * Math.sin(b / 0.5 * Math.PI) : 0; lean = 0.18 + (Math.PI / 2 - 0.18) * smooth(0.72, 1, k) + 0.10 * Math.sin(k * 30) * smooth(0.6, 0.8, k) * (1 - smooth(0.92, 1, k)); }
      const g = Math.max(G.land.height(x, z), G.world.top(x, z)); tyre.position.set(x, g + h + lerp(R, 0.12, Math.sin(lean) ** 2), z); tyre.quaternion.setFromAxisAngle(v.set(0, 1, 0), yaw).multiply(q.setFromAxisAngle(v.set(1, 0, 0), lean - Math.PI / 2 + Math.PI)).multiply(q.setFromAxisAngle(v.set(0, 1, 0), spin));
      if (!S.fall && t >= T1) { S.fall = 1; G.sfx.thud(G.earAt(x, z), 0.9, 'sand'); G.sfx.knock('rubber', G.earAt(x, z), 0.8); G.fx.dust(x, g, z, 9, 1.2); } if (S.fall === 1 && t > T1 + 0.5) { S.fall = 2; G.sfx.thud(G.earAt(x, z), 0.45, 'sand'); G.fx.dust(x, g, z, 4, 0.8); } if (S.fall === 2 && k >= 1) { S.fall = 3; G.sfx.thud(G.earAt(x, z), 0.5, 'hide'); G.fx.dust(x, g, z, 5, 0.7); }
    },
    /** the truck goes where the ground goes, and then where she goes */
    draw() {
      const A = w.act, B = U.uBulge.value[w.index & 3];
      if (!S.held && A && (S.phase === 'swell' || S.phase === 'up')) {
        const k = clamp(A.t / TELL, 0, 1), sh = still ? 0 : smooth(0.3, 1, k); truck.position.y = y0 + B.w * 0.92; truck.rotation.set(-0.30 * smooth(0.5, 1, k) + 0.05 * sh * Math.sin(A.t * 31), Math.PI, 0.14 * smooth(0.4, 1, k) * Math.sin(A.t * 9)); w.maw(v);
        if (A.live && w.H.y + 0.9 * w.size > truck.position.y) { S.held = true; w.head.updateMatrixWorld(true); w.head.attach(truck); S.p0 = truck.position.clone(); S.q0 = truck.quaternion.clone(); S.g0 = A.t; }
      }
      if (S.held && A) { const k = smooth(0, 0.32, A.t - S.g0), j = S.jolt || 0; truck.position.lerpVectors(S.p0, u.set(0.05, 1.25 + 0.10 * Math.sin(j * 30) * j, 0), k); truck.quaternion.slerpQuaternions(S.q0, NOSE, k); if (j > 0) truck.rotateZ(Math.sin(j * 40) * 0.3 * j); }
      const sun = G.env.sun; if (S.moon === undefined) S.moon = sun.intensity; sun.intensity = S.moon * (S.phase === 'up' ? lerp(1, 0.22, smooth(0, 0.8, S.up)) : S.phase === 'after' ? lerp(0.22, 1, smooth(0.6, 2.4, S.t)) : 1);
      truck.updateWorldMatrix(true, true); const C = G.camera.position, up = S.held;
      for (const L of lamps) { L.s.getWorldPosition(v); L.x = v.x; L.y = v.y; L.z = v.z; L.b.getWorldDirection(u); const f = u.dot(q_.subVectors(C, v).normalize()); L.on = S.k > 0.05; L.power = 90 * S.k * (up ? 0.4 : 1); L.s.scale.setScalar(4 * (0.35 + 0.65 * S.k) * (up ? 1.0 + 2.2 * smooth(0.82, 0.99, f) : 1)); L.b.visible = S.k > 0.02 && !!S.phase; L.b.material.uniforms.uK.value = S.k * (up ? 0.95 : 0.34); L.b.material.uniforms.uTeeth.value = up ? 1 : 0; }
      if (S.film && S.phase !== 'won') S.film.draw(); else if (S.eyes) S.gaze(S.eyes);
    },
    /** the one real beam there is leaves his hand and goes to the truck */
    beam(t) { if ((!S.film && !S.eyes) || S.phase === 'won' || S.phase === 'after') { t.distance = 46; t.angle = 0.42; return false; } truck.updateWorldMatrix(true, false); t.position.set(0, 0.95, 3.0).applyMatrix4(truck.matrixWorld); t.target.position.set(0, 0.55, 14).applyMatrix4(truck.matrixWorld); t.target.updateMatrixWorld(); t.distance = 95; t.angle = 0.46; t.intensity = 400 * S.k; return true; },
  });
  const q_ = new T3.Vector3(); G.drawn.push({ draw: () => S.draw() }); S.dispose = () => { cone.dispose(); for (const m of mats) m.dispose(); };
  return S;
}
