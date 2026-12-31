// CONSTRUCTION KARTS on the TV: four courses in eight seconds.
//
// Real racing: the game's own rivals on a fixed seed, run forward without
// drawing until one of them is where the shot wants it, then filmed through the
// game's own chase camera. window.__ck is the game's seam.
const open = (track, at, o = {}) => async (p) => {
  const r = await p.eval(async ([track, at, o]) => {
    const C = window.__ck, { rivals } = await import('./js/sim.js?v=5');
    C.blind = 1;
    if (!C.run || C.run.o.attract) C.start({ kind: 'single', track, cls: 'rush' });
    const run = C.run, seed = o.seed ?? 5, A = new run.constructor({ track, cls: 'rush', mode: 'race', seed, who: rivals(seed, 24, []).map((w, i) => ({ ...w, uid: i })), attract: true, warm: 0 });
    Object.assign(run, A, { tv: null, hud: null, plate: null, done: false });
    const M = run.T.main, V = C.view.cams[0];
    let k = null, n = 0;
    for (; n < 60 * 150 && !k; n++) { run.tick(); if (run.R.t > (o.from ?? 2)) k = run.R.karts.filter((q) => q.rank >= (o.rank ?? 5) && q.rank <= (o.rank ?? 5) + 8 && !q.out && M.u[q.mi] >= at && M.u[q.mi] < at + 0.35).sort((a, b) => b.rank - a.rank)[0]; }
    run.focus = k ?? run.R.karts[4]; run.me = [run.focus]; run.t = 0; run.acc = 0;
    V.init = false; for (let i = 0; i < 40; i++) { run.tick(); C.view.update(1, 1 / 60, 10 + i / 60); V.update(run.focus, C.view.karts[run.focus.id], 1 / 60, 10 + i / 60, C.view.W, {}); }
    document.querySelector('#ui').textContent = '';
    C.blind = 0;
    return [track, 'found', !!k, 'rank', run.focus.rank, 't', run.R.t.toFixed(1)];
  }, [track, at, o]);
  console.log(JSON.stringify(r));
};
module.exports = {
  async ready(p) {
    await p.page.evaluate(() => localStorage.setItem('construction-karts', JSON.stringify({ quality: 'mid', lang: 'en' })));
    await p.page.reload({ waitUntil: 'load' }); await p.hide('.arcade-home, #menu, #ui, #veil, #pauseBtn, #touch');
    await p.page.waitForFunction(() => window.__ck?.mode === 'menu', null, { timeout: 90000 });
  },
  shots: [
    { frames: 50, setup: open('pipeworks', 6) },         // down the water slide
    { frames: 50, setup: open('grove', 18.4) },          // off the top of the tree
    { frames: 44, setup: open('nightshift', 11.2) },     // the toy streets, the weights
    { frames: 50, setup: open('nightshift', 3.2) },      // the road of light
    { frames: 46, setup: open('groundworks', 0.7) },     // and the pack off the line
  ],
  still: 70,
};
