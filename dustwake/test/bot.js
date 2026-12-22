// bot.js — somebody to play the game for run.cjs. It is loaded into the page and
// plays the way a person at a keyboard does: real key events go in, G.step()
// moves the clock, and nothing about the run is ever set by hand. It sees what a
// player sees (where the ground swells, what is going past) and has a reaction
// time. Waypoints are its map of each route.

window.Bot = function Bot({ react = 0.35, limit = 420 } = {}) {
  const G = window.__dustwake, P = G.player, down = {};
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const far = (x, z) => Math.hypot(x - P.x, z - P.z);
  let frames = 0;
  const bot = {
    swells: 0, taken: [],
    key(code, on) { if (!!down[code] === !!on) return; down[code] = on; dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code, key: code, bubbles: true, cancelable: true })); },
    tap(code) { this.key(code, true); this.step(2); this.key(code, false); this.step(1); },
    letGo() { for (const c in down) this.key(c, false); },
    step(n = 1) {
      while (n-- > 0) {
        G.step(1); frames++;
        for (const w of G.worms) { if (w.state === 'lunge' && w.was !== 'lunge' && w.onYou) this.swells++; w.was = w.state; }
      }
    },
    get up() { return G.state === 'play' && P.alive; },
    get late() { return frames > limit * 60; },

    /** turn the lens with the arrow keys; returns what is left to turn */
    turn(want) { const d = wrap(want - G.camYaw); this.key('ArrowLeft', d > 0.04); this.key('ArrowRight', d < -0.04); return d; },
    stand() { for (const c of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) this.key(c, false); },
    /** the WASD pair nearest to a heading, turning the lens to match meanwhile */
    walk(want) {
      const k = Math.round(this.turn(want) / (Math.PI / 4));
      this.key('KeyW', Math.abs(k) < 2); this.key('KeyS', Math.abs(k) > 2); this.key('KeyA', k > 0 && k < 4); this.key('KeyD', k < 0 && k > -4);
    },
    /** one frame of getting to (x, z): round things, stock still while one goes past, sideways off a swell */
    toward(x, z) {
      let want = Math.atan2(x - P.x, z - P.z);
      if (!P.rock) for (const w of G.worms) {
        const d = far(w.x, w.z);
        if (w.state === 'hunt' && !w.onYou && (d < 6.5 || (d < 11 && Math.cos(w.dir - Math.atan2(P.x - w.x, P.z - w.z)) > 0.5))) { this.stand(); this.turn(want); this.step(); return; }
        if (w.state === 'lunge' && w.t > react && far(w.E.x, w.E.z) < 6) {
          const at = Math.atan2(w.E.x - P.x, w.E.z - P.z);
          want = at + (wrap(want - at) >= 0 ? 1 : -1) * (far(w.E.x, w.E.z) < 2.4 ? Math.PI : Math.PI / 2);
        }
      }
      for (const c of G.world.colliders) {
        if (far(c.x, c.z) > c.r + 1.7 || Math.hypot(c.x - x, c.z - z) < c.r + 0.3) continue;
        const d = wrap(want - Math.atan2(c.x - P.x, c.z - P.z));
        if (Math.abs(d) < 1.25) want += (d >= 0 ? 1 : -1) * (1.45 - Math.abs(d));
      }
      this.walk(want); this.step();
    },
    /** along a list of points; false if it was taken on the way */
    go(points, near = 1.5) {
      for (const [x, z] of points) {
        const t = frames;
        while (far(x, z) > near) { if (!this.up || this.late || frames - t > 1500) return false; this.toward(x, z); }
      }
      return true;
    },
    until(test, secs) { this.stand(); let n = secs * 60; while (this.up && !test() && n-- > 0) this.step(); return this.up && test(); },
    use() { this.stand(); this.tap('KeyE'); },
    pump(i) { const p = G.world.pumps[i]; if (p.on) return true; if (!this.go([[p.sw.x, p.sw.z]], 1.6)) return false; this.use(); return p.on; },
    /** hold SPACE, turn, bring the ring in or out, let go */
    lob(yaw, range) {
      this.stand(); this.key('Space', true);
      for (let i = 0; i < 150 && this.up; i++) {
        const out = G.dynamite.range < range - 0.6, back = G.dynamite.range > range + 0.6;
        this.key('ArrowUp', out); this.key('ArrowDown', back);
        if (Math.abs(this.turn(yaw)) < 0.08 && !out && !back && i > 20) break;
        this.step();
      }
      for (const c of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space']) this.key(c, false);
      this.step(2);
    },

    /** from the title or a fresh run to the end of the route; legs[checkpoint id]() plays on from there */
    play(legs, stopAt) {
      if (G.state === 'title') { this.step(5); this.tap('Enter'); }
      while (G.state !== 'win' && !this.late && this.taken.length < 10) {
        if (this.up) {
          const id = G.world.checkpoints[G.cp].id;
          if (id === stopAt) break;
          legs[id](); continue;
        }
        if (G.state === 'dead') this.taken.push(`${P.cause} at ${P.x | 0},${P.z | 0}`);
        this.letGo(); while (G.state === 'dead') this.step();              // the card, then back to the checkpoint
      }
      this.letGo();
      return { state: G.state, time: G.stats.time, taken: this.taken, swells: this.swells, left: Math.round(G.world.goal.z - P.z), splits: G.info().splits, recorded: G.info().recorded };
    },
  };

  // KELSO WELLS: rock to rock, the thumper for the pan, a dune onto the ledge, the fin for a bridge
  const W = G.world, crate = (i, x, z, near) => !W.crates[i].left || P.dyn >= 6 || bot.go([[x, z]], near);
  bot.wells = {
    A: () => crate(0, -3.2, 0.2, 0.8) && bot.go([[-5, 21], [5, 32], [-6, 43], [3, 54], [-3, 65], [-1, 76]]),
    B: () => bot.pump(0) && bot.go([[4, 110], [-9, 130], [14, 152], [2, 176], [2, 180]]),
    C: () => crate(2, 3.4, 187.4, 1.1) && bot.go([[2, 197], [0, 207], [0, 216.3]], 0.7)
      && bot.until(() => { bot.turn(0); return W.ground(0, 220.5).y - P.y < 0.55; }, 70)
      && bot.go([[0, 222]], 0.8) && P.y > W.ledgeTop - 0.4
      && bot.go([[0, 232], [0, 243.6]], 0.8) && bot.go([[1, 261], [-5, 272], [0, 282]]),
    D: () => {
      if (W.fin.state === 'up') { if ((!P.dyn && !bot.go([[-3.4, 281.3]], 0.7)) || !bot.go([[0, 282.6]], 0.5)) return; bot.lob(0, 8.6); }
      if (bot.until(() => W.fin.state === 'down', 7)) bot.go([[0, 290], [0, 296], [0, 304], [0, 311]], 0.7);
    },
    E: () => bot.go([[-11, 334], [8, 351], [-5, 368], [6, 386], [0, 404]]),
    F: () => { if (bot.go([[W.goal.use.x, W.goal.use.z]], 2)) bot.use(); },
  };
  // PUMP LINE: the relay
  bot.pumpline = {
    A: () => crate(0, 4, -1, 0.8) && bot.pump(0) && bot.go([[-10, 42], [-6, 58], [8, 90], [18.6, 105.9]]),
    B: () => bot.pump(1) && bot.go([[17, 112], [12, 152], [-9, 184], [-11, 191]]),
    C: () => {
      if (!crate(1, -7.6, 189.8, 0.6)) return;
      if (P.dyn) { bot.lob(1.4, 30); bot.until(() => !G.dynamite.sticks.length, 5); }        // a long way east, then go west about
      bot.go([[-6, 203], [-10, 240], [-2, 256], [16.7, 288.3]]);
    },
    D: () => { if (bot.pump(2) && bot.go([[12, 296], [2, 340], [-3, 374]]) && bot.go([[W.goal.use.x, W.goal.use.z]], 3.4)) bot.use(); },
  };
  return bot;
};
