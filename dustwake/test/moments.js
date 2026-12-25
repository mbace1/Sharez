// moments.js — the thing worth stopping for in each chapter (js/moments), five ways and in
// all three views: it begins by itself, is over inside ten seconds, can be skipped, can be
// begun again in the middle, can be walked away from, gives him his eyes and his feet back, and kills nobody.
window.MOMENT = (id) => {
  const G = window.__dw, out = [], ok = (yes, what) => out.push(`${yes ? 'ok  ' : 'FAIL'}  ${id}'s moment: ${what}`), W = () => G.world, stand = (x, z, up = 0.1) => { G.player.place(x, W().top(x, z, 30) + up, z, 0); G.cam.yaw = 0; };
  // from: put him where it happens.  walk: what he does until it does
  const AT = {
    breakdown: { from(i) { const lv = G.level; lv.car.remove(); lv.horn = 99; lv.took = 3; stand(...[[3, 23.2], [0, 52], [-2.6, 30.4], [3.2, 39]][i]); }, after: () => (G.level.truck.visible ? 'the truck is still there' : '') },
    mainstreet: { from(i) { const T = G.level.T, t = T.tower, b = T.bell, w = G.worms[0], from = [[-12.6, 27.2], [4.5, 20], [12, 60], [-12.6, 27.2]][i]; G.player.god = true; stand(-12.6, 27.2, 0.2); for (let k = 0; k < 3600 && Math.hypot(w.H.x - b.x, w.H.z - b.z) > 5; k++) { if (k % 600 === 0) b.ring(1); G.step(1); } G.player.god = false; t.strike(t.x + (from[0] - t.x) * 0.1, t.z + (from[1] - t.z) * 0.1); }, after: () => (!G.level.killed ? 'it is not dead' : !G.level.T.tower.landed ? 'the tower is still up' : G.level.T.lamps.some((l) => !l.on) ? 'a lamp is out' : '') },
    boneyard: { from() { G.warp(4); G.world.checkpoints[4].fn(); }, after: () => (!G.level.said.flat ? 'she never said what the sand is' : '') },
    quarry: { from() { const lv = G.level; lv.cutDone = lv.down = true; lv.moment.ready(); for (const p of lv.wall) p.remove ? p.remove() : G.build.free(p, 0, 300, 1200); stand(0, 130); }, walk: (t, M, i) => ({ mx: 0, my: !M.on || (i === 5 && M.t > 1.5 && M.t < 2.5) || M.over ? 1 : 0 }), after: (how) => (G.hush ? 'it never got loud again' : how !== 'is begun again' && !/won|end/.test(G.state) ? 'he is not out' : '') },
    mother: { from() {}, after: () => (G.hush ? 'it never got loud again' : G.worms.length !== 1 ? 'the small ones are still there' : '') },
  }[id];
  [['plays', 'third'], ['plays', 'high'], ['plays', 'first'], ['is skipped', 'third'], ['is begun again', 'first'], ['is walked and looked away from', 'first']].forEach(([how, view], i) => {
    G.load(id); G.setView(view, true); if (!AT.intro) G.cam.intro = null; const P = G.player; P.god = false; G.auto = { mx: 0, my: 0 }; G.step(30); if (AT.from) AT.from(i % 4); let t = 0, on = 0, off = 0, back = 0, dead = '', again = 0, n = 0, at = [0, 0], away = 0, went = 0; const M = G.level.moment, won = () => G.state === 'won' || G.state === 'end';
    for (; t < 30 && !(back && t > back + 1); t += 1 / 60) {
      G.auto = AT.walk ? AT.walk(t, M, i) : { mx: 0, my: i === 5 && M.on && M.t > 1.5 && M.t < 2.5 ? 1 : 0 }; G.step(1); if (++n % 10 === 0) G.draw(1 / 6); if (!on && M.on) { on = t; at = [P.x, P.z]; } if (M.on && view === 'first' && G.cam.intro) dead = 'his eyes were taken';
      if (M.on && i === 5) { if (M.t > 2 && !away) { G.draw(1 / 60); away = G.cam.heed ? 1 : 0.5; G.cam.turn({ x: 0.2, y: 0, used: true }, 1 / 60, P); G.draw(1 / 60); G.draw(1 / 60); if (G.cam.heed) dead = 'he cannot look away'; } if (M.t > 2.6 && !went) went = Math.hypot(P.x - at[0], P.z - at[1]); } if (M.on && how === 'is skipped' && M.t > 0.9 && G.cam.intro) G.cam.intro.t = G.cam.intro.len - 0.5;
      if (M.on && how === 'is begun again' && M.t > 3.5 && !again) { again = t; P.god = false; P.die('worm'); for (let k = 0; k < 900 && !(P.alive && G.state === 'play'); k++) G.step(1); if (M.on || G.cam.intro) dead = 'still on after a new start'; }
      if (!P.alive) dead = `he died of ${P.cause}`; if (on && !off && M.over) off = t; if (off && !back && !G.cam.intro) back = t; if (won() && off && !back) back = t;
    }
    if (back && !won()) for (let k = 0; k < 150; k++) G.step(1); G.draw(1 / 60); const wrong = dead || (!on ? 'it never began' : !off ? 'it never ended' : off - on > 10 ? 'too long' : how === 'is skipped' && off - on > 3 ? 'it was not skipped' : !back || back - off > 1.5 ? 'his eyes were not given back'  : i === 5 && !AT.stuck && went < 1.2 ? `he could not walk (${went.toFixed(1)} m)` : i === 5 && away < 1 ? 'nothing to look at' : P.god && !won() ? 'he cannot be killed any more' : (AT.after && AT.after(how)) || '');
    ok(!wrong, `${how}, ${view}: ${(off - on).toFixed(1)} s${wrong ? `, ${wrong.toUpperCase()}` : ''}`); G.auto = null;
  });
  return out.join('\n');
};
