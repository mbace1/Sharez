// LIPQUIDS on the TV: one night (seed 4), played by a bot that looks half a second
// ahead: the bar, through the gate to the ice, the rails on the dance floor, and the
// tiki terrace. `at` is the second of the run a shot starts on; change js/run.js and
// the night changes with it, so look at a --draft first.
const SEED = 4;
function rider() {
  const L = window.__lip, moves = [{}, { left: 1 }, { right: 1 }, { up: 1 }, { down: 1 }], keys = ['', 'left', 'right', 'up', 'down'];
  const worth = (r) => (r.over ? -1e5 : 0) - r.hits * 4000 + r.gap * 300 + r.score * 0.25 + r.glass.length * 500 + r.pts * r.n * r.mult * 0.2;
  window.__ride = () => {
    const R = L.R; if (!R || L.mode !== 'play') return;
    let best = -1e9, act = 0;
    for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) for (const when of [0.18, 0.42]) {
      if (!b && when > 0.2) continue;
      const c = L.copy(R); L.step(c, 1 / 60, moves[a]);
      for (let i = 1; i < 30; i++) { L.step(c, 0.033, i === Math.round(when / 0.033) ? moves[b] : moves[0]); if (c.over) break; }
      const v = worth(c) - (a ? 6 : 0) - (b ? 3 : 0); if (v > best) { best = v; act = a; }
    }
    if (act) L.press[keys[act]] = 1;
  };
  // on to a moment without drawing what is in between
  window.__until = (t) => { const w = L.world, draw = w.render; w.render = () => {}; while (L.mode === 'play' && L.R.t < t) { __ride(); __tape.step(1000 / 30); } w.render = draw; };
}
const shot = (at, frames) => ({ frames, setup: (p) => p.eval((t) => __until(t), at), frame: (p) => p.eval(() => __ride()) });
module.exports = {
  url: '?q=high',
  async ready(p) {
    const up = () => p.page.waitForFunction(() => window.__lip && document.body.classList.contains('ready'), null, { polling: 100, timeout: 60000 });
    await up(); await p.eval(() => localStorage.setItem('lipquids.runs', 9)); await p.page.reload(); await up();   // somebody who knows the moves: no hints
  },
  async start(p) {
    await p.hide('.arcade-home, #pause, #sound, #build');   // again: the page was loaded twice
    await p.eval(rider); await p.eval((s) => __lip.start(s), SEED);
  },
  shots: [shot(4.4, 36), shot(26.4, 40), shot(59.4, 84), shot(82.8, 56)],
  still: 92,
};
