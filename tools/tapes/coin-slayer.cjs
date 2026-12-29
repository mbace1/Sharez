// COIN SLAYER on the TV: the skull, a handful of balls, three swords, the jaws
// and the coins, then the door. A bot has the flippers.
// the words move by CSS, which does not know about the tape's clock: walk them by hand
const words = (p) => p.eval(() => { for (const a of document.getAnimations()) { if (a.__t === undefined) { a.pause(); a.__t = 0; } a.__t += 1000 / 30; a.currentTime = a.__t; } });
module.exports = {
  url: '?seed=12',
  async ready(p) { await p.page.waitForFunction(() => window.__cs); await p.page.waitForTimeout(400); },
  async start(p) {
    await p.hide('#pause, #tip, #panel, #debt, #charms'); await p.eval(async () => { __cs.skipTips(); const v = __cs.view, size = v.resize.bind(v); size(1); v.resize = () => {}; __cs.hand = (await import('/coin-slayer/test/bot.mjs')).hand; });
  },
  shots: [
    { frames: 36 },
    { frames: 60, frame: words, async setup(p) {
      await p.eval(() => { document.querySelector('[data-do="fresh"]').click(); const r = __cs.run; r.charms = ['gold', 'magnet', 'long']; document.querySelector('[data-do="play:0"]').click(); __cs.view.snap = true; const o = { miss: 0.03, stream: 6 }; __cs.auto = (run) => __cs.hand(run, o); r.mag = r.magMax = 14; });
      await p.run(5200);
    } },
    { frames: 108, frame: words, async setup(p) { await p.eval(() => { const r = __cs.run; r.faces = ['sword', 'sword', 'sword']; for (const e of __cs.view.eyes) e.v = 0; r.mult = 4; r.matched('sword'); }); } },
    { frames: 54, frame: words, async setup(p) { await p.eval(() => { const r = __cs.run; __cs.auto = null; r.feverT = 0; r.mag = 0; r.queue = 0; r.spin = null; r.rain = []; r.spat = []; r.charms = []; r.table.balls.length = 0; r.r = 2; r.bank = 5000; }); await p.run(2600); await p.eval(() => document.querySelector('[data-do="on"]').click()); await p.run(1700); } },
  ],
  still: 128,
};
