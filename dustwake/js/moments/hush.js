// moments/hush.js — chapter 5. Out of the far side of the hill, and there is nothing there:
// no wind, no radio, no birds, not even the noise the game makes when it is quiet. One
// pebble comes down behind him. Then, a long way off, the whole plain gets up, goes by,
// and lies down again, and that makes no sound either.
import { clamp, lerp, smooth } from '../util.js';
import { moment } from '../moment.js';

/** where the cut lets go of him, and the line on the plain that she goes by on */
export const OUT = 134.5, LINE = 172;

export function hush(G, W) {
  const P = G.player, X = { w: null, x: 0, dir: 1, tok: false, on: false }, wide = () => G.camera.aspect > 1;
  const quiet = (on, secs) => { X.on = on; G.hush = on; G.sfx.still(on, secs); };
  const M = moment(G, {
    secs: 8.2, rate: 2.0, back: 0.02,
    // from outside: low behind him, then up over his head until he is a mark on a sheet of paper
    aim(o, t) { const k = smooth(0.4, 5.0, t), e = lerp(5.5, wide() ? 12 : 15, k), h = lerp(1.7, wide() ? 5.5 : 7.5, k); o[0] = P.x * 0.6 + 1.2; o[1] = P.y + h; o[2] = Math.max(P.z, OUT) - e; o[3] = P.x * 0.6; o[4] = P.y + lerp(1.7, 0.4, k); o[5] = LINE; },
    // his head goes round after it, and not until it has shown itself
    gaze(o, t) { const w = X.w, on = w && t > 2.7 && w.ridge > 0.5; o.x = on ? clamp(w.x, -46, 46) : P.x * 0.6; o.z = on ? w.z : LINE; o.y = G.land.height(0, LINE) + (on ? 3 : 2); o.fit = on ? 0.12 : 0.4; o.narrow = 0.30 * smooth(3.0, 4.4, t); },
    beats: [
      // one stone, off the top of the hill and on to another one
      [1.7, () => { G.sfx.tok(); const y = G.land.height(P.x, P.z); G.fx.lump(P.x - 1.1, y + 1.6, P.z + 1.5, 0.3, -2, 0.5, 0.07); }],
      [2.15, () => G.sfx.tok(0.45)], [2.4, () => G.sfx.tok(0.2)],
      [2.6, () => { const w = X.w; if (!w) return; X.dir = P.x > 0 ? -1 : 1; w.asleep = false; w.place(-X.dir * 40, LINE, X.dir * Math.PI / 2); w.deaf = 99; w.script = () => ({ tx: X.dir * 200, tz: LINE + 6, want: 17, turn: 0.4, amp: M.t > 6.6 || !M.on ? 0.02 : 0.72 }); }],
      [6.6, () => G.say('YOU', '…You keep talking, Dot.', { now: true, secs: 2.2 })],
    ],
    step() { M.still(X.w); G.weather.gustNow(0); G.env.blow = 0; if (X.w) { X.w.lose(); X.w.deaf = 9; } },
    done() { quiet(false, 0.06); if (X.w) { X.w.asleep = true; X.w.script = null; } if (G.state === 'play' && !X.again) G.win(); },
  });
  /** she is put to bed out there while the boards are still in the air, so that nothing is made while he stands and looks */
  M.ready = () => { if (!X.w) X.w = G.addWorm({ kind: 'mother', home: { x: -46, z: LINE, asleep: true, bounds: { x0: -90, x1: 90, z0: LINE - 8, z1: LINE + 12 } }, size: 1.75, hp: 60 }); };
  M.begin = () => { M.ready(); G.hud.hush(); quiet(true, 0.5); };
  const reset = M.reset; M.reset = () => { X.again = true; reset(); X.again = false; if (X.on) quiet(false, 0.1); };
  void W; return M;
}
