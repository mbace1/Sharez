// A tablet with a pad in the lap: node test/pad.cjs — what is on the glass follows what is in the hands. A pad
// brings its own signs and takes every thumb control away; it never makes two people out of one; and a tablet draws at its full size.
const assert = require('assert'), { launch, open } = require('./kit.cjs');
const DUAL = 'DualSense Wireless Controller Extended Gamepad', XBOX = 'Xbox Wireless Controller Extended Gamepad';
const plug = p => p.evaluate(() => {
  const made = (index, id) => ({ index, id, mapping: 'standard', connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 18 }, () => ({ pressed: false, value: 0, touched: false })) });
  window.PADS = []; navigator.getGamepads = () => PADS; window.plug = (i, id) => { PADS[i] = made(i, id); };
  window.hit = (i, b) => { PADS[i].buttons[b].pressed = true; tick(1, 16); PADS[i].buttons[b].pressed = false; tick(1, 16); };
  window.pull = i => { const gamepad = PADS[i]; PADS[i] = null; const e = new Event('gamepaddisconnected'); e.gamepad = gamepad; dispatchEvent(e); };
});
const seen = p => p.evaluate(() => { const on = s => { const e = document.querySelector(s); return !!e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0; }, signs = s => [...document.querySelectorAll(s + ' svg.pg')].map(e => e.getAttribute('aria-label'));
  return { hand: ['touch', 'pad'].filter(c => document.body.classList.contains(c)).join(), stick: on('#stickZone'), buttons: on('#btns button'), pause: on('#pauseBtn'), key: on('#padkey'), signs: signs('#padkey'), begin: signs('[data-go=begin]'), drawn: on('#title .padcard svg'), players: __sange.s.players.map(q => q.input.kind + (q.input.index ?? '')), paused: __sange.s.paused, mode: __sange.s.mode }; });
(async () => { const b = await launch(), out = {};
  { // ---- a tablet, held wide, on its full number of dots
    const p = await open(b, { w: 1194, h: 834, tablet: true, dpr: 2, seed: 'pad' }); await plug(p);
    out.size = await p.evaluate(() => { const c = document.querySelector('#c'); return [c.width, c.height]; }); assert(out.size[0] * out.size[1] >= 1.45e6 && out.size[0] * out.size[1] <= 3.1e6 && Math.abs(out.size[0] / out.size[1] - 1194 / 834) < .01, 'it starts at a million and a half dots or more, and no higher than an iPad can hold: ' + out.size);
    let s = await seen(p); assert.equal(s.hand, 'touch'); assert(!s.drawn);
    await p.evaluate(D => { plug(0, D); hit(0, 8); }, DUAL); await p.getByText('How to play', { exact: true }).tap(); s = await seen(p); out.title = s.begin;
    assert.equal(s.hand, 'pad'); assert.deepEqual(s.begin, ['Cross'], 'a DualSense is spoken to in its own signs'); assert(s.drawn, 'and drawn under How to play'); assert(!s.buttons && !s.stick);
    const box = await p.locator('#title .padcard svg').boundingBox(); assert(box.y >= 0 && box.y + box.height <= 834 && box.x + box.width <= 1194, 'all of it on the screen');
    // begun with a finger, played with the pad: one person
    await p.locator('.modeBtn:visible').first().tap(); await p.evaluate(() => tick(40, 16)); s = await seen(p); out.begun = s.players;
    assert.deepEqual(s.players, ['pad0'], 'tapping Begin with a pad in the lap begins for the pad'); assert(!s.stick && !s.buttons, 'nothing for a thumb on the glass'); assert(s.key); assert.deepEqual(s.signs, ['L1', 'R1', 'Triangle', 'Square', 'Circle', 'Cross']);
    // a finger on the glass brings the pause, and the pause only
    await p.waitForTimeout(100); await p.touchscreen.tap(600, 400); s = await seen(p); assert(s.pause && !s.stick && !s.buttons && s.hand === 'pad', 'a finger brings the pause and the way home, no more');
    // it runs dry: everything waits, and the thumbs get their controls back
    await p.evaluate(() => { PADS[0].axes[1] = -1; tick(5, 16); }); assert(await p.evaluate(() => Math.abs(__sange.s.players[0].pad.z) > .5)); await p.evaluate(() => pull(0)); s = await seen(p); out.pulled = s;
    assert(s.paused, 'a pad that goes away stops the night'); assert.equal(s.hand, 'touch'); assert.deepEqual(s.players, ['kb']); assert.equal(await p.evaluate(() => __sange.s.players[0].pad.z), 0, 'nobody walks on by himself');
    await p.locator('#pause button', { hasText: 'Resume' }).tap(); s = await seen(p); assert(!s.paused && s.stick && s.buttons, 'on again, by thumb: ' + JSON.stringify(s));
    // and back: the same swordsman
    await p.waitForTimeout(1600); await p.evaluate(D => { plug(0, D); hit(0, 2); }, DUAL); s = await seen(p); out.back = s.players; assert.deepEqual(s.players, ['pad0'], 'picked up again it is still one person'); assert(!s.stick && s.hand === 'pad');
    // another pad is another person, with other signs on it
    await p.evaluate(X => { plug(1, X); hit(1, 0); }, XBOX); s = await seen(p); assert.deepEqual(s.players, ['pad0', 'pad1']); out.two = s.signs; assert.equal(s.signs[5], 'A'); await p.evaluate(() => { PADS[0].axes[0] = 1; tick(2, 16); PADS[0].axes[0] = 0; }); assert.equal((await seen(p)).signs[5], 'Cross', 'the signs are those of whoever moved last');
    out.pause = await p.evaluate(() => { hit(0, 9); return document.querySelector('#pausePic').innerText; }); assert.match(out.pause, /picture \d of 5 · \d+ frames a second · \d+ × \d+/); assert.deepEqual(p.errors, []); await p.close(); }
  { // ---- a thumb on the glass when somebody else presses a pad: that is a second person
    const p = await open(b, { w: 834, h: 1194, tablet: true, dpr: 1, seed: 'pad' }); await plug(p); await p.locator('.modeBtn:visible').first().tap(); await p.evaluate(() => tick(10, 16));
    const cdp = await p.context().newCDPSession(p), send = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints }); await send('touchStart', { x: 90, y: 1090, id: 1 }); await send('touchMove', { x: 90, y: 1030, id: 1 });
    await p.evaluate(D => { plug(0, D); hit(0, 0); }, DUAL); let s = await seen(p); out.beside = s.players; assert.deepEqual(s.players, ['kb', 'pad0'], 'a thumb and a pad are two people'); assert(s.stick && s.buttons, 'and the thumb keeps its controls'); await send('touchEnd'); assert.deepEqual(p.errors, []); await p.close(); }
  { // ---- and at a desk
    const p = await open(b, { w: 640, h: 360, seed: 'pad' }); await plug(p); await p.evaluate(X => { plug(0, X); hit(0, 8); }, XBOX); let s = await seen(p); assert.deepEqual(s.begin, ['A']); await p.keyboard.press('KeyH'); s = await seen(p); assert.equal(s.hand, ''); assert.match(await p.locator('[data-go=begin]').innerText(), /Enter/); await p.evaluate(() => hit(0, 0)); s = await seen(p); assert.deepEqual(s.players, ['pad0']); assert.deepEqual(p.errors, []); }
  console.log(JSON.stringify(out)); await b.close(); process.exit(0); })().catch(e => { console.log(e.stack.slice(0, 1500)); process.exit(1); });
