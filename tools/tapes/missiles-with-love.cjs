// MISSILES WITH LOVE on the TV: a summer depot, a rainy cottage, a snow cabin under the
// northern lights. The game's own pilot flies; the page and the picture are the game's.
const cut = (layer, kind, low, frames) => ({
  frames,
  async setup(p) {
    await p.eval(([layer, kind]) => {
      __fly.sky(layer); __fly.start(); const F = __fly.F; F.mode = 'free'; const s = F.places.filter((x) => x.kind === kind)[kind === 'sauna' ? 2 : 0]; F.x = s.x - 120; F.z = s.z + 190; F.y = 50; F.h = 0.56; F.v = 88; F.fuel = 50; F.aim = s;
      for (const m of F.strays.slice(0, 3)) { m.with = ++F.friends; m.x = F.x; m.z = F.z + 20; m.y = 50; }
    }, [layer, kind]); await p.run(60);
  },
  frame: (p) => p.eval((low) => { const c = __fly.pilot(__fly.F, { low }), k = (code, on) => window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code })); k('ArrowLeft', c.x < -0.15); k('ArrowRight', c.x > 0.15); k('ArrowUp', c.y > 0.2); k('ArrowDown', c.y < -0.2); }, low),
});
module.exports = {
  url: '?layer=summer',
  async ready(p) { await p.page.waitForFunction(() => window.__fly); },
  async start(p) { await p.hide('.arcade-home, #pauseBtn, .pad, #map, #hint, #mark, #call'); },
  shots: [cut('summer', 'depot', 30, 85), cut('rain', 'sauna', 34, 75), cut('snow', 'sauna', 34, 90)],
  still: 205,
};
