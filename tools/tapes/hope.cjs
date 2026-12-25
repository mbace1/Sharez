// HOPE on the TV: the last evening from the rail; the same few steps across the atrium in
// 2060 and again 220 years later; and the live pool on the coast path.
//
// The page's own loop is held and stepped from here, two ticks to a frame, so every take is
// the real game walking at its real speed. A shot says where to stand, then which way to go
// (f, r: the stick) and look (yaw, pitch).

const only = process.env.SHOT && process.env.SHOT.split(',');
const roll = (p, o) => p.eval((o) => { const K = __sky; K.input.bot = { f: o.f || 0, r: o.r || 0, hold: !!o.hold }; if (o.yaw != null) { K.player.yaw = o.yaw; K.player.pitch = o.pitch || 0; } K.frame(1 / 60); K.frame(1 / 60); K.paint(1 / 30); }, o);
const ease = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
const chapter = (p, ch) => p.eval((c) => { __sky.input.bot = { f: 0, r: 0 }; document.querySelector(`[data-ch="${c}"]`).click(); }, ch);
const shots = {
  storm: {
    frames: 70,
    async setup(p) { await chapter(p, 'storm'); await p.eval(() => { const K = __sky; K.G.state.relay = K.G.state.message = true; K.story.startStorm(); K.look(25.7, 5.9, 0, 0.1, 0.2); K.setMood('storm'); K.advance(18 * 60); K.setMood('storm'); K.look(25.7, 5.9, 0, 0.1, 0.2); K.draw(); }); },
    frame: (p, i) => roll(p, { f: 0.3 * (1 - ease((i - 40) / 24)), yaw: 0.26 - 0.22 * ease(i / 70), pitch: 0.25 - 0.13 * ease(i / 70) }),
  },
  then: {
    frames: 50,
    async setup(p) { await chapter(p, '2060'); await p.eval(() => { const K = __sky; K.advance(20); K.look(1.0, 3.3, 0, 0.25, 0.07); K.draw(); }); },
    async frame(p, i) { await roll(p, { f: 0.8, yaw: 0.25 - 0.0008 * i, pitch: 0.07 }); if (i === 49) await p.eval(() => { window.__there = [__sky.player.x, __sky.player.y]; }); },   // 2280 starts on the same spot
  },
  now: {
    frames: 58,
    async setup(p) { await chapter(p, 'NONE'); await p.eval(() => { const K = __sky; K.story.enter(K.G.state); K.advance(20); const at = window.__there || [3.2, 3.8]; K.look(at[0], at[1], 0, 0.21, 0.07); K.draw(); }); },
    frame: (p, i) => roll(p, { f: 0.8, yaw: 0.21 - 0.0008 * i, pitch: 0.07 }),
  },
  coast: {
    frames: 60,
    async setup(p) { await chapter(p, 'land'); await p.eval(() => { const K = __sky; K.look(23.4, -43.4, -4.9, 1.66, -0.08); K.advance(20); K.look(23.4, -43.4, -4.9, 1.66, -0.08); K.story.story.pulse = 2.6; K.draw(); }); },   // the lamp, then the cable
    frame: (p, i) => roll(p, { f: 0.35 * (1 - ease((i - 30) / 20)), yaw: 1.66 + 0.06 * ease(i / 60), pitch: -0.08 + 0.03 * ease(i / 60) }),
  },
};
module.exports = {
  url: '?q=high',
  ready: async (p) => { await p.page.waitForFunction(() => window.__sky, null, { timeout: 120000 }); await p.hide('#hud, #touchPause, #touchMap, #map, #scope, #card, #fade, #still, .menu'); await p.eval(() => __sky.hold(true)); },
  shots: Object.entries(shots).filter(([k]) => !only || only.includes(k)).map(([, s]) => s),
  still: 134,
};
