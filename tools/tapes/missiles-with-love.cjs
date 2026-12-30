// MISSILES WITH LOVE on the TV: over Ladoga with the officer on the line, then a busy
// night with a bot that waits for a crowd. The bot and the seed decide what is filmed.
const bot = () => {
  window.__play = () => {
    const G = __mwl.G; if (!G || __mwl.mode !== 'play') return; window.__n = (window.__n || 0) + 1; if (__n % 9) return;
    const ms = G.missiles.filter((m) => m.lost && !m.shock && m.kind !== 'back' && m.travelled > 60 && !G.hearts.some((h) => Math.hypot(h.tx - m.x, h.ty - m.y) < 45) && !G.blooms.some((b) => Math.hypot(b.x - m.x, b.y - m.y) < 40));
    let best = null, n = 0; for (const m of ms) { const c = ms.filter((o) => Math.hypot(o.x - m.x, o.y - m.y) < 60).length + (m.to && Math.hypot(m.to.x - m.x, m.to.y - m.y) < 70 ? 3 : 0); if (c > n) { n = c; best = m; } }
    if (best && n > 1) __mwl.tap(best.x + Math.cos(best.a) * best.speed * 0.35, best.y + Math.sin(best.a) * best.speed * 0.35);
  };
};
module.exports = {
  url: '?seed=11',
  async ready(p) { await p.page.waitForFunction(() => window.__mwl); await p.page.evaluate(() => localStorage.setItem('missilesLove.taught', '1')); await p.page.reload(); await p.page.waitForFunction(() => window.__mwl); },
  async start(p) { await p.hide('.arcade-home, #pauseBtn'); await p.eval(bot); await p.eval(() => __mwl.start()); await p.run(2700); },
  shots: [
    { frames: 105, frame: (p) => p.eval(() => __play()) },
    { frames: 135, async setup(p) { await p.eval(() => { const G = __mwl.G; G.day = 11; G.queue = []; G.missiles.length = 0; }); for (let i = 0; i < 330; i++) await p.eval(() => { __play(); __tape.step(1000 / 30); }); }, frame: (p) => p.eval(() => __play()) },
  ],
  still: 190,
};
