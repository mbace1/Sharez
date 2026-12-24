// DUSTWAKE on the TV: it comes up behind a running man; a mine timber, hung from the
// skyhook, goes down over a crack with a storm on its way; the ore cart by night, in
// first person; and how Old Mother leaves.
//
// The page is held (?hold) and stepped from here, two ticks to a frame, so every take is
// the game's own physics at full speed. Each shot is staged first (who stands where) and
// one moment is cued: the breach behind the runner.

const only = process.env.SHOT && process.env.SHOT.split(',');
const go = (p, id) => p.eval((k) => { const G = __dw; G.load(k); G.cam.intro = null; G.player.god = true; G.step(20); window.wide = (px, py, pz, lx, ly, lz) => { const a = { p: [px, py, pz], l: [lx, ly, lz] }; G.cam.intro = { t: 0.5, len: 99, path: [a, a], bare: true }; }; }, id);
const roll = (p) => p.eval(() => { __dw.step(2); __dw.draw(); });
const shots = {
  run: {
    frames: 72,
    async setup(p) { await go(p, 'breakdown'); await p.eval(() => { const G = __dw, P = G.player; P.place(1, G.land.height(1, 108), 108, 0); G.worms[0].place(-6, 90); G.step(4); G.cam.yaw = 0.04; for (let i = 0; i < 40; i++) { G.auto = { mx: 0, my: 1 }; G.step(1); } }); },
    async frame(p, i) { await p.eval((i) => { const G = __dw, P = G.player, w = G.worms[0]; G.auto = { mx: 0, my: 1 }; if (i === 8) { w.place(P.x - 5, P.z - 5, 0.8); w.breach(P.x - 0.9, P.z + 2.2, { show: true, yaw: 0.35, high: 0.9 }); } wide(P.x + 2.6 - i * 0.012, Math.max(P.y + 1.15, G.land.height(P.x + 2.6, P.z + 6.2) + 0.8), P.z + 6.2, P.x - 0.5, P.y + 1.7 + Math.min(1.6, Math.max(0, i - 24) * 0.05), P.z - 1); }, i); await roll(p); },
  },
  hook: {
    frames: 58,
    async setup(p) { await go(p, 'boneyard'); await p.eval(() => { const G = __dw, P = G.player, W = G.weapons, K = G.hook, idle = (n) => { for (let i = 0; i < n; i++) { G.auto = { mx: 0, my: 0 }; G.step(1); } }; W.hook = true; W.tool = 'hook'; G.setFp(true); G.cam.fpK = 1; G.weather.setFront(0.42); P.place(0.5, G.land.height(0.5, 23.7), 23.7, 0); const T = window.T0 = [...G.things.list].find((t) => t.type === 'timber'); T.put(1.5, 4.2, 30); idle(2); K.grab(T); K.turn = 0; K.reach = 5.2; window.aim = (x, y, z) => { const ey = P.y + 1.62; G.cam.yaw = Math.atan2(x - P.x, z - P.z); G.cam.pitch = -Math.atan2(y - ey, Math.hypot(x - P.x, z - P.z)); }; for (let i = 0; i < 80; i++) { aim(2.7, 3.7, 30.2); idle(1); } G.hands.state.hookK = 1; }); },
    async frame(p, i) { await p.eval((i) => { const G = __dw, k = Math.min(1, i / 26), e = k * k * (3 - 2 * k); aim(2.7 - 2.7 * e, 3.7 - 1.05 * e, 30.2 + 0.35 * e); G.hook.reach = 5.2 - 0.1 * e; G.auto = { mx: 0, my: 0, use: i === 31 }; if (i === 40) G.weather.strike(); }, i); await roll(p); },
  },
  cart: {
    frames: 60,
    async setup(p) { await go(p, 'pumpline'); await p.eval(() => { const G = __dw, P = G.player, lv = G.level, K = lv.cart; G.warp(2); P.god = true; G.step(10); K.rider = P; P.ride = K; K.brake = false; K.v = 6; K.onGo(K); G.setFp(true); G.cam.fpK = 1; for (let i = 0; i < 1400; i++) { G.step(1); if (K.s > 34 && G.worms.find((w) => w.act && w.act.type === 'chase' && w.act.t > 0.5)) break; } const w = G.worms.find((w) => w.act && w.act.type === 'chase') || G.worms[0]; window.W0 = w; G.cam.yaw = Math.atan2(w.H.x - P.x, w.H.z - P.z); G.cam.pitch = 0; G.hands.state.gunK = 1; }); },
    async frame(p, i) { await p.eval((i) => { const G = __dw, P = G.player, w = W0, m = w.mouth(new G.THREE.Vector3()), y = Math.atan2(m.x - P.x, m.z - P.z); let d = y - G.cam.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); G.cam.yaw += d * 0.16; G.auto = { mx: 0, my: 0, fire: i === 24 || i === 25 || i === 46 || i === 47 }; }, i); await roll(p); },
  },
  mother: {
    frames: 80,
    async setup(p) { await go(p, 'mother'); await p.eval(() => { const G = __dw; G.setFp(false); const lv = G.level; G.warp(1); G.player.god = true; G.step(20); lv.points = true; lv.fuel = 2; lv.launch(G); for (let i = 0; i < 1500 && lv.phase !== 'over'; i++) G.step(1); const w = G.worms[0]; for (let i = 0; i < 300 && w.H.z < 149; i++) G.step(1); }); },
    async frame(p, i) { await p.eval((i) => wide(25 + i * 0.03, 3 - i * 0.05, 168 + i * 0.04, 0, 0.5 - Math.max(0, i - 26) * 0.18, 158 + Math.max(0, i - 20) * 0.12), i); await roll(p); },
  },
};
module.exports = {
  url: '?hold&debug&quality=low',
  ready: async (p) => { await p.page.waitForFunction(() => window.__dw && window.__dw.ready, null, { timeout: 120000 }); await p.hide('#hud, #touch, .ov, #card, #black'); },
  shots: Object.entries(shots).filter(([k]) => !only || only.includes(k)).map(([, s]) => s),
  still: 62,
  takes: shots,   // by name, for the long film: desktop/dustwake/trailer.cjs
};
