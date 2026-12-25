// moment.js — one thing in every chapter that is worth stopping to look at, and the
// little it takes to show it: a lens put down by hand that eases to where it is asked to
// be, a press that skips it, and the picture handed back to him at the end. The truck at
// the end of Pump Line (taken.js) is made of the same thing.
//
// While one is on nothing can hurt him, and however it ends (played out, skipped, or the
// chapter begun again) `done` runs once and leaves the world as the chapter wants it.
import { clamp } from './util.js';

/** aim(w): fill in where the lens should be (0 1 2) and what it should look at (3 4 5) */
export function film(G, aim, { rate = 5, twice = true } = {}) {
  const calm = !!G.cam.calm, w = [0, 0, 0, 0, 0, 0], L = { p: [0, 0, 0], l: [0, 0, 0] }; let seen = 0, out = null;
  const ease = (k) => { aim(w); for (let i = 0; i < 3; i++) { L.p[i] += (w[i] - L.p[i]) * k; L.l[i] += (w[i + 3] - L.l[i]) * k; } };
  const F = {
    t: 0, len: 99, bare: true, stay: true, twice, lens: true, path: [L], rate, ease,
    open() { F.t = 0; ease(1); seen = G.time; G.cam.intro = F; return F; },
    /** go there now, instead of easing there: a cut */
    cut() { ease(1); },
    get on() { return G.cam.intro === F; },
    /** once a step: has he asked for the end of it? */
    skipped() { if (!F.on) return false; if (F.t > 50) return true; F.t = Math.min(F.t, 5); return false; },
    /** once a picture */
    draw() { if (!F.on) return; const n = G.time - seen; seen = G.time; ease(calm ? 1 : 1 - Math.exp(-F.rate * clamp(n, 0, 0.3))); },
    /** back to wherever his own eyes are, in whichever view he plays */
    close(secs = 0.9) { if (F.on) G.cam.intro = out = { t: 0, len: calm ? 0.02 : secs, bare: true, path: [{ p: [...L.p], l: [...L.l] }] }; },
    drop() { if (F.on || (out && G.cam.intro === out)) G.cam.intro = null; },
  };
  return F;
}

/** beats: [[second, what], …]. step(t, dt): every step. done(skipped): once, at the end, whatever the end was.
 *  Behind his own eyes there is no lens to put down: it happens in front of him, he goes on walking and looking
 *  as he likes, and his head only turns to it (gaze, into {x, y, z, and if it likes fit: how near the middle, narrow: how hard he looks}) for as long as he leaves the stick alone.
 *  From outside, aim is where the lens goes */
export function moment(G, { secs, beats = [], aim, gaze, step, draw, done, rate, back = 0.9 }) {
  let next = 0, god = false; const cam = G.cam;
  const M = { on: false, over: false, eyes: false, t: 0, calm: !!cam.calm, film: null, safe: 0, later: null, back, heed: null,
    go() {
      if (M.on || M.over) return; M.on = true; M.t = 0; next = 0; god = G.player.god; G.player.god = true; M.eyes = G.view === 'first'; if (M.begin) M.begin();
      if (M.eyes) { M.heed = { x: 0, y: 0, z: 0, at: G.real }; gaze(M.heed, 0); cam.heed = M.heed; } else M.film = film(G, (w) => aim(w, M.t), { rate }).open();
    },
    /** nothing else hunts him while he is made to look */
    still(but) { for (const w of G.worms) if (w !== but && !w.dead && !w.asleep) { w.lose(); w.deaf = Math.max(w.deaf, 0.4); } },
    /** where it is being seen from */
    from() { return M.eyes ? [G.player.x, G.player.y + 1.6, G.player.z] : M.film ? M.film.path[0].p : [G.camera.position.x, G.camera.position.y, G.camera.position.z]; },
    update(dt) {
      if (!M.on) { if (M.safe > 0 && (M.safe -= dt) <= 0) G.player.god = god; if (M.later && (M.later[0] -= dt) <= 0) { const f = M.later[1]; M.later = null; f(); } return; } if (M.film && M.film.skipped()) { M.end(true); return; }
      M.t += dt; while (M.on && next < beats.length && M.t >= beats[next][0]) beats[next++][1](); if (M.on && step) step(M.t, dt); if (M.on && M.t >= secs) M.end(false);
    },
    end(skip) {
      if (!M.on) return; M.on = false; M.over = true; M.safe = 1.6; if (skip) { G.hud.hush(); G.slowT = 0; } if (done) done(skip); if (cam.heed === M.heed) { if (cam.heed) cam.fold(G.player, true); cam.heed = null; } if (M.film) M.film.close(Math.min(M.back, skip ? 0.4 : 9));
    },
    /** later: [seconds, what], for something that goes on a little after it.  reset: the chapter has been begun again from a checkpoint */
    reset() { M.end(true); if (M.film) M.film.drop(); if (M.safe > 0) { M.safe = 0; G.player.god = god; } if (M.later) M.later[0] = 0; },
  };
  G.drawn.push({ draw: (a) => { if (M.on) { if (M.eyes) gaze(M.heed, M.t); else M.film.draw(); if (draw) draw(M.t, a); } } });
  return M;
}
