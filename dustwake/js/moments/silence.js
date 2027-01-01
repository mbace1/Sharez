// moments/silence.js — chapter 5. He pulls Dot's plug out and puts the tape in, and the tape
// does not start. For the first time in forty years nobody is talking on that hill. It is
// quiet for as long as it takes to notice. Then what was asleep under it is not.
//
// It takes the mast down with him on it, and he runs along it to the far side while it goes
// to pieces behind him, and she comes up beside it to see who stopped. Then the tape starts.
import { clamp, lerp, smooth } from '../util.js';
import { moment } from '../moment.js';
import { TOP, MAST, RIM } from '../mast.js';

const ACROSS = RIM + 3.5, FEET = MAST[1] + 1.5;

export function silence(G, W, level) {
  const P = G.player, mast = level.mast, X = { w: null, q: false, stage: 'up', t: 0, cp: W.checkpoints.findIndex((c) => c.id === 'e'), said: 0 }, wide = () => G.camera.aspect > 1;
  const quiet = (on, secs) => { X.q = on; G.hush = on; G.sfx.still(on, secs); }, her = () => { if (!X.w) { X.w = G.addWorm({ kind: 'mother', home: { x: 34, z: 180, asleep: true, bounds: { x0: -46, x1: 46, z0: 158, z1: 203 } }, size: 1.75, hp: 99 }); X.w.keep = true; } return X.w; };
  // ── the plug, the quiet, and over it goes ──
  const M = (X.fall = moment(G, {
    secs: 14, rate: 3.4, back: 0.5,
    // behind him and a little under, so that he is a small man against the sky with the moon beside him; then the whole of it leans away from the lens
    aim(o, t) { const k = clamp(mast.a / 1.57, 0, 1), e = lerp(wide() ? 7.5 : 10.5, wide() ? 15 : 19, smooth(0.03, 0.6, k)); o[0] = P.x + e * lerp(0.42, 0.38, k); o[1] = Math.max(P.y + lerp(0.5, 5.5, smooth(0.12, 0.95, k)), TOP + 5); o[2] = P.z - e * 0.88; o[3] = P.x - 0.7; o[4] = P.y + lerp(1.7, 1.2, k); o[5] = P.z + lerp(1.0, 6, k); void t; },
    gaze(o, t) { const down = t < 2.9; o.x = down ? 0.5 : 0; o.y = down ? P.y - 4 * smooth(1.2, 2.6, t) + 1.6 : lerp(P.y + 1.2, TOP + 4, smooth(0.3, 1.3, mast.a)); o.z = down ? P.z - 9 : FEET + lerp(30, 58, smooth(0.2, 1.4, mast.a)); o.fit = down ? 0.35 : 0.22; o.narrow = 0; },
    beats: [
      [2.35, () => { G.hud.hush(); quiet(false, 0.05); G.sfx.boom(G.earAt(0, 160), 0.7); G.shake(0.55, undefined, undefined, true); mast.knock(0.8); }],
      [2.55, () => G.say('YOU', 'Dot?', { now: true, secs: 1.2 })],
      [3.05, () => { mast.knock(1.5); mast.snap(0); mast.snap(3); G.shake(0.5, undefined, undefined, true); }], [3.3, () => mast.snap(6)], [3.5, () => { mast.snap(1); mast.snap(7); }], [3.7, () => { mast.snap(4); mast.go(P); X.stage = 'lean'; }], [4.1, () => mast.snap(2)], [4.7, () => mast.snap(5)],
    ],
    step() { M.still(X.w); G.weather.gustNow(0); if (X.q) G.env.blow = 0; },
    done() { if (X.q) quiet(false, 0.05); if (X.again) return; if (mast.state !== 'down') { mast.lie(false); const p = mast.road(20.6); P.ride = null; P.place(0, p.y + 0.05, p.z, 0); } begin(); },
  }));
  M.begin = () => { her(); level.room.leave(); G.hud.hush(); quiet(true, 0.08); P.let(); X.stage = 'quiet'; };
  mast.onDown = () => { if (M.on) M.end(false); };
  // ── along it ──
  const begin = () => {
    X.stage = 'run'; X.t = 0; X.seen = 0; W.limit.z0 = FEET + 3; mast.on = false; G.keepAt(X.cp); if (G.view === 'first' || !G.cam.calm) { G.cam.yaw = 0; G.cam.pitch = 0.06; } mast.run(1.7, 0.78, 2, 11); G.goal('RUN'); G.say('DOT', 'It has STOPPED, why has it— run, love. Along it. RUN.', { now: true, secs: 2.6 });
    const w = her(); w.asleep = false; w.deaf = 99; w.lose(); w.place(12, 170, 0); w.script = () => ({ tx: 9.5, tz: clamp(P.z + 7, 168, 198), want: 11, turn: 1.4, amp: 0.8 });
  };
  // ── and then the tape starts ──
  const E = (X.end = moment(G, {
    secs: 8.6, rate: 2.4, back: 0.02,
    aim(o, t) { const e = wide() ? 7.5 : 9.5, k = smooth(0, 5, t); o[0] = P.x - 2.4 - 1.2 * k; o[1] = P.y + 2.0 + 0.6 * k; o[2] = P.z + e; o[3] = lerp(P.x, 1.5, 0.7); o[4] = P.y + lerp(1.8, 3.6, smooth(0.2, 1.5, t)) - 1.8 * smooth(5.4, 7.4, t); o[5] = 187; },
    gaze(o, t) { const w = X.w; o.x = w ? w.H.x : 0; o.z = 187; o.y = w ? clamp(w.H.y - 1, TOP - 2, TOP + 7) : TOP + 3; o.fit = 0.18; o.narrow = 0.12 * smooth(3, 5, t); },
    beats: [
      [0.15, () => { const w = X.w; w.script = null; w.act = null; w.place(2.5, 186, 0); w.howl(2.5, 187, P, { hold: 6.0, tell: 0.05 }); }],
      [1.5, () => { G.sfx.radio(); for (const H of level.horns) if (!H.dead) H.lamp.on = true; G.say('TAPE', '…is it on? It is on. Good evening. Wasps.', { now: true, secs: 2.6 }); }],
      [4.2, () => { G.say('TAPE', 'There are nine hundred kinds, and I have met most of them.', { secs: 2.6 }); }], [6.1, () => { G.hud.hush(); G.say('DOT', 'She stopped. She is… listening to me.', { now: true, secs: 2.4 }); }],
    ],
    step(t, dt) { M.still(X.w); if (X.w) { X.w.lose(); X.w.deaf = 9; } void t; void dt; },
    // she shuts her mouth to hear it better
    draw(t) { const w = X.w; if (w) w.open *= 1 - 0.80 * smooth(2.4, 4.8, t); },
    done() { if (X.again) return; if (X.w) { X.w.asleep = true; X.w.script = null; } G.goal(''); G.hud.hush(); G.say('DOT', 'Forty years I thought I was keeping people company. I was singing a baby to sleep.', { now: true, secs: 4.4 }); if (G.state === 'play') G.win({ wait: 4600 }); },
  }));

  const box = W.use({ x: mast.top.x, z: mast.top.z, y: mast.top.y, r: 1.9, when: () => mast.state === 'up' && !M.on && X.stage === 'up' && P.y > mast.top.y - 1.2, label: () => (level.room.tape ? null : 'PULL HER OUT, PUT THE TAPE IN'), hint: () => (level.room.tape ? 'THE TAPE IS STILL ON HER TABLE' : null), fn: () => { G.sfx.click(); M.over = false; M.go(); } }); void box;
  Object.defineProperties(X, { on: { get: () => M.on || E.on }, over: { get: () => E.over }, eyes: { get: () => (E.on ? E.eyes : M.eyes) }, film: { get: () => (E.on ? E.film : M.film) } });
  return Object.assign(X, {
    go: () => M.go(), reset() { M.reset(); E.reset(); },
    update(dt) {
      M.update(dt); E.update(dt); if (X.stage === 'up') { if (P.y > TOP + 9 && level.room.here && !level.room.tape && !M.on) { level.room.leave(); level.say(G, 'car', 'That is me off, down the back road. I have got the handset. Do not look down, there is nothing there you need.', { secs: 4 }); } if (P.y > TOP + 14.5 && !level.room.tape && !X.half) { X.half = true; level.say(G, 'half', 'You will see two plugs. One is me. Pull me out and put the tape in, quick as you like.', { secs: 3.6 }); } return; }
      if (X.stage !== 'run') return; X.t += dt; const w = X.w;
      // she looks him over twice on the way across: high enough to be seen, never in the way
      if (w && !w.act && X.seen < 2 && X.t > [0.7, 3.0][X.seen]) { const side = X.seen ? -1 : 1, z = clamp(P.z + 21, 178, 195); X.seen++; w.script = null; w.place(side * 14, z - 1, side > 0 ? -1.5 : 1.5); w.howl(side * 14, z, P, { hold: 1.0, tell: 0.05 }); G.shake(0.4, side * 14, z, true); }
      if (P.alive && P.z > ACROSS && P.ground && !E.on && !E.over) { X.stage = 'over'; mast.running = false; E.go(); }
    },
    /** begun again: at the near end of it if he has got that far, and with the mast standing if he has not */
    back(c) { X.again = true; M.reset(); E.reset(); X.again = false; M.over = E.over = false; if (X.q) quiet(false, 0.1); if (X.w) { X.w.act = null; X.w.script = null; } if (c.id === 'e') { mast.lie(false); begin(); } else { X.stage = 'up'; W.limit.z0 = -18; if (mast.state !== 'up') mast.up(); if (X.w) { X.w.asleep = true; X.w.place(34, 180); } } },
  });
}
