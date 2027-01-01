// HOPE on the TV: the last evening from the rail; the same few steps across the atrium in
// 2060 and again 220 years later; the window over the dark Earth; and the capsule coming down
// to the same building.
//
// The page's own loop is held and stepped from here, two ticks to a frame, so every take is
// the real game walking at its real speed. A shot says where to stand, then which way to go
// (f, r: the stick) and look (yaw, pitch).

const only = process.env.SHOT && process.env.SHOT.split(',');
const roll = (p, o) => p.eval((o) => { const K = __sky; K.input.bot = { f: o.f || 0, r: o.r || 0, hold: !!o.hold }; if (o.yaw != null) { K.player.yaw = o.yaw; K.player.pitch = o.pitch || 0; } K.frame(1 / 60); K.frame(1 / 60); K.paint(1 / 30); }, o);
const ease = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
const chapter = (p, ch) => p.eval((c) => { __sky.opts.tips = false; __sky.input.bot = { f: 0, r: 0 }; document.querySelector(`[data-ch="${c}"]`).click(); }, ch);
const shots = {
  storm: {
    frames: 60,
    async setup(p) { await chapter(p, 'storm'); await p.eval(() => { const K = __sky; K.G.state.relay = K.G.state.message = true; K.story.startStorm(); K.look(25.7, 5.9, 0, 0.1, 0.2); K.setMood('storm'); K.advance(18 * 60); K.setMood('storm'); K.look(25.7, 5.9, 0, 0.1, 0.2); K.draw(); }); },
    frame: (p, i) => roll(p, { f: 0.3 * (1 - ease((i - 34) / 22)), yaw: 0.26 - 0.22 * ease(i / 60), pitch: 0.25 - 0.13 * ease(i / 60) }),
  },
  then: {
    frames: 42,
    async setup(p) { await chapter(p, '2060'); await p.eval(() => { const K = __sky; K.advance(460); /* the opening card and the door */ K.look(1.0, 3.3, 0, 0.25, 0.07); K.draw(); }); },
    async frame(p, i) { await roll(p, { f: 0.8, yaw: 0.25 - 0.0008 * i, pitch: 0.07 }); if (i === 41) await p.eval(() => { window.__there = [__sky.player.x, __sky.player.y]; }); },   // 2280 starts on the same spot
  },
  now: {
    frames: 50,
    async setup(p) { await chapter(p, 'NONE'); await p.eval(() => { const K = __sky; K.story.enter(K.G.state); K.advance(20); const at = window.__there || [3.2, 3.8]; K.look(at[0], at[1], 0, 0.21, 0.07); K.draw(); }); },
    frame: (p, i) => roll(p, { f: 0.8, yaw: 0.21 - 0.0008 * i, pitch: 0.07 }),
  },
  orbit: {
    frames: 44,
    async setup(p) { await chapter(p, 'ship'); await p.eval(() => { const K = __sky, s = K.G.state, o = K.SH.ORIGIN; s.ship.woke = true; s.ship.battery = 'printer'; K.begin(s); K.look(o[0] + 11.6, o[1] + 11.4, o[2], 0.14, 0); K.advance(60); K.look(o[0] + 11.6, o[1] + 11.4, o[2], 0.14, 0); K.draw(); K.draw(); }); },
    frame: (p, i) => roll(p, { f: 0.32, yaw: 0.14 - 0.12 * ease(i / 44), pitch: 0.01 }),
  },
  down: {
    frames: 44,
    async setup(p) { await chapter(p, 'ship'); await p.eval(() => { const K = __sky, s = K.G.state; Object.assign(s.ship, { woke: true, battery: 'printer', fitting: 'fitted', heard: true, cargo: ['drone', 'power', 'solar'] }); K.begin(s); K.advance(10); K.story.items.find((i) => i.id === 's-seat').act(); K.advance(55 * 20, 1 / 20); K.draw(); }); },
    frame: (p, i) => roll(p, { yaw: 0.02 - 0.05 * ease(i / 44), pitch: -0.02 }),
  },
};
module.exports = {
  url: '?q=high',
  ready: async (p) => { await p.page.waitForFunction(() => window.__sky, null, { timeout: 120000 }); await p.hide('#hud, #touchPause, #touchMap, #map, #scope, #card, #fade, #still, .menu'); await p.eval(() => __sky.hold(true)); },
  shots: Object.entries(shots).filter(([k]) => !only || only.includes(k)).map(([, s]) => s),
  still: 134,
};
