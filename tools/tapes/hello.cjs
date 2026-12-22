// HELLO on the TV: fly the ship about and fire
module.exports = {
  async ready(p) { await p.page.waitForFunction(() => window.__hello); },
  async start(p) { await p.pad({}); await p.run(1500); },
  shots: [{
    frames: 210,
    async frame(p, i) {
      const t = i / 30;
      await p.pad({ a: i % 9 < 3, axes: [Math.sin(t * 1.8), Math.cos(t * 1.3) * 0.7, 0, 0] });
    },
  }],
  still: 60,
};
