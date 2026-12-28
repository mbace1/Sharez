// The way through the menus the way a hand goes, for tests that want to be somewhere in them or on a river.
//   const menu = require('./_menu.cjs')(page, { pump, tap })
// pump(n): n frames by hand, for a page whose requestAnimationFrame is the test's. tap: a finger instead of the mouse.
module.exports = (p, { pump = null, tap = false } = {}) => {
  const turn = (n = 2) => pump ? pump(n) : p.evaluate(n => new Promise(r => { const f = () => n-- > 0 ? requestAnimationFrame(f) : setTimeout(r); f(); }), n);
  const is = async (f, a, what = f) => { const end = Date.now() + 60000; while (!await p.evaluate(f, a)) { if (Date.now() > end) throw Error('the menu never got to ' + what + ' ' + (a ?? '') + ', but ' + await p.evaluate(() => [__tz.mode, __tz.front?.step, __tz.busy, __tz.seats].join())); await turn(); } };
  const m = {
    turn, is, at: step => is(s => __tz.mode === 'lobby' && __tz.front?.step === s && !__tz.busy, step),
    mode: want => is(w => __tz.mode === w && !__tz.busy, want),
    step: () => p.evaluate(() => __tz.front?.step),
    press: async key => { await p.keyboard.press(key); await turn(); },
    hit: async act => { const e = p.locator(act[0] === '#' ? act : `[data-act="${act}"]:visible`).first(); await (tap ? e.tap() : e.click()); await turn(); },
    /** from wherever the menus are to who is who, with the first one of you sat down by the press that picked the game */
    async game(id = 'classic') { if (await m.step() === 'title') await m.hit('f:on'); while (!['game', 'who'].includes(await m.step())) await m.hit('f:back'); if (await m.step() === 'who') await m.hit('f:back'); await m.at('game'); await m.hit('f:g-' + id); await m.at('who'); },
    /** more: the join keys of whoever comes along. Everybody says they are ready, and the next page comes by itself */
    async ready(more = []) { for (const k of more) await m.press(k); await m.hit('f:go'); for (const k of more) await m.press(k); await m.at('where'); },
    async go() { await m.hit('f:go'); await m.mode('play'); },
    async race(id, more) { await m.game(id); await m.ready(more); await m.go(); },
  };
  return m;
};
