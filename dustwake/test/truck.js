// truck.js — the end of Pump Line, five ways and in all three views: it plays, she is
// down again within ten seconds, nobody dies or reaches the truck, and the chapter is won.
(() => {
  const G = window.__dw, out = [], ok = (yes, what) => out.push(`${yes ? 'ok  ' : 'FAIL'}  truck: ${what}`);
  for (const [how, view] of [['runs straight in', 'third'], ['hangs back', 'high'], ['wanders off sideways', 'first'], ['skips it', 'third'], ['starts again from the checkpoint', 'first'], ['starts again with her up', 'third']]) {
    G.load('pumpline'); G.setView(view, true); G.cam.intro = null; const P = G.player, lv = G.level, K = lv.cart, e = lv.end; P.god = true; G.step(30); P.place(K.p1.x + 1.2, K.p1.y + 0.2, K.p1.z, 0); G.step(5); const use = () => { G.auto = { mx: 0, my: 0, use: true }; G.step(1); G.auto = null; };
    use(); G.step(20); use(); G.step(20); K.s = K.track.len - 30; K.v = 9; let t = 0, up = 0, down = 0, off = 0, won = 0, near = 99, dead = false, taken = false, again = false; const again_ = () => { again = true; P.god = false; P.die('worm'); for (let i = 0; i < 900 && !(P.alive && G.state === 'play'); i++) G.step(1); up = down = off = 0; };
    for (; t < 60 && !won; t += 1 / 60) {
      const T = e.truck.getWorldPosition(new G.THREE.Vector3()), go = how === 'hangs back' ? 0 : 1; if (!G.cam.intro) G.cam.yaw = how === 'wanders off sideways' ? 1.3 : Math.atan2(T.x - P.x, T.z - P.z); G.auto = { mx: 0, my: e.phase ? go : 0 }; const x = P.x, z = P.z; G.step(1); if (!off && e.phase === 'still') off = t; if (!up && e.phase === 'swell') { up = t; if (G.cam.intro) taken = true; } if (!down && e.phase === 'after') down = t; if (up && !e.held && e.phase === 'swell' && !G.cam.intro) near = Math.min(near, Math.hypot(P.x - T.x, P.z - T.z)); void x; void z;
      if (!P.alive) dead = true; if (how === 'skips it' && e.phase === 'up' && G.cam.intro) G.cam.intro.t = G.cam.intro.len - 0.5; if (!again && ((how.endsWith('checkpoint') && e.phase === 'still' && t > off + 1) || (how.endsWith('up') && e.phase === 'up'))) again_(); if (G.state === 'won' || G.state === 'end') won = t;
    }
    ok(won && !dead && !taken && near > 3 && (how === 'skips it' || (down && down - up < 10 && won - down < 8)), `${how}, ${view}: off the air ${off.toFixed(1)}, up ${up.toFixed(1)}, gone ${down.toFixed(1)}, won ${won.toFixed(1)} s, ${near.toFixed(1)} m from it${dead ? ', DIED' : ''}`);
  }
  return out.join('\n');
})()
