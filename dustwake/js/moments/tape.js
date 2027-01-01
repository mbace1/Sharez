// moments/tape.js — chapter 7. The two hours of Dot run out. The tape clicks off, and for
// once there is nothing on the air at all. Then every small dredger there is comes over the
// sand toward him as hard as it can go, and past him, because of what is behind them.
import { smooth } from '../util.js';
import { moment } from '../moment.js';

const CLICK = 2.5, WAKE = 3.35, HER = [5, 47];
/** where each of them starts and where it is going: one down each side of his rock */
const RUN = [[-10, 40, -12, -90, 1.0], [15, 52, 12, -90, 1.1], [13, 40, 13, 20, 1.15]];

export function tape(G, w, talk) {
  const P = G.player, S = { on: false, pups: [], up: false, by: null }, mouth = new G.THREE.Vector3();
  const quiet = (on, secs) => { S.on = on; G.hush = on; G.sfx.still(on, secs); };
  const gone = () => { for (const o of S.pups) { o.dispose(); G.worms.splice(G.worms.indexOf(o), 1); } S.pups.length = 0; };
  const M = moment(G, {
    secs: 9.6, rate: 3,
    aim(o, t) { const wide = G.camera.aspect > 1, k = smooth(6.0, 7.4, t), y = P.y; o[0] = P.x + (wide ? 2.4 : 1.3); o[1] = y + 1.9; o[2] = P.z - (wide ? 6.0 : 7.4); o[3] = P.x - 1 + 3 * k; o[4] = y + 2 + (wide ? 8 : 9) * k; o[5] = HER[1]; },
    // the one that comes out of the sand in front of him, while it is in front of him; and then her
    gaze(o, t) {
      const j = S.by, A = j && j.act, leap = A && A.type === 'breach' && t < 6.9, y = G.land.height(HER[0], HER[1]);
      if (leap) { o.x = A.live ? j.H.x : A.x; o.z = A.live ? j.H.z : A.z; o.y = A.live ? Math.max(P.y + 1.6, j.H.y) : P.y + 1; o.fit = 0.35; } else { o.x = HER[0]; o.z = HER[1]; o.y = t > 6 ? Math.max(y + 5, Math.min(y + 24, w.H.y + 1.5)) : y + 3; o.fit = t > 6 ? 0.1 : 0.5; }
      o.narrow = G.camera.aspect > 1 ? 0.30 * smooth(7.2, 8.2, t) : 0;
    },
    beats: [
      [CLICK, () => { G.hud.hush(); quiet(true, 0.03); G.sfx.clack(); }],
      [WAKE, () => { quiet(false, 0.9); G.shake(0.2, undefined, undefined, true); S.pups.forEach((o, i) => { const [x, z, tx, tz] = RUN[i]; o.asleep = false; o.place(x, z, Math.atan2(tx - x, tz - z)); o.script = () => ({ tx, tz, want: 19, turn: 1.6, amp: 0.62 }); }); }],
      // and two of them cannot get there fast enough underneath: one down his left side, one clean across in front
      [3.75, () => { const o = (S.by = S.pups[0]); if (!o) return; o.breach(-6.5, 25, { show: true, yaw: Math.atan2(-9.5 + 6.5, 4 - 25), high: 1.0 }); o.act.tell = 0.45; }],
      [4.75, () => { const o = (S.by = S.pups[2]); if (!o) return; const x = 13, z = 21; o.breach(x, z, { show: true, yaw: Math.atan2(-13 - x, 12 - z), high: 1.25 }); o.act.tell = 0.5; }],
      [6.6, () => { S.up = true; G.sfx.sting('hunt'); w.asleep = false; w.act = null; w.place(HER[0], HER[1] + 8, Math.PI); w.howl(HER[0], HER[1], P, { hold: 1.8, tell: 0.5 }); }],
    ],
    step() { M.still(); for (const o of G.worms) { o.lose(); o.deaf = Math.max(o.deaf, 1); if (o.act) o.act.near = false; } },
    draw() { if (S.up && w.act && w.act.type === 'howl') { const y = G.land.height(HER[0], HER[1]); w.maw(mouth); w.open = Math.max(w.open, 1.15 * smooth(y + 1, y + 8, mouth.y)); } },
    done(skip) { if (S.on) quiet(false, 0.1); gone(); w.asleep = false; w.deaf = 5; if (skip && w.act) { w.act = null; w.place(30, 60); } talk(skip); },
  });
  M.begin = () => {
    G.hud.hush(); G.say('DOT, ON TAPE', '…and that is every wasp I ever met. Well! This has been Dot.', { now: true, secs: 2.3 });
    RUN.forEach(([x, z, , , size], i) => S.pups.push(G.addWorm({ index: i + 1, kind: 'pup', size, hp: 9, home: { x, z, asleep: true, bounds: { x0: -60, x1: 60, z0: -120, z1: 140 } } })));
  };
  const reset = M.reset; M.reset = () => { reset(); if (S.on) quiet(false, 0.1); };
  return M;
}
