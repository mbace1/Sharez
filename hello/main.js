// HELLO — the SHAREZ starter. Everything a demo here needs, in one page:
//   lib/screen.js  a pixel canvas with a 5×7 font: 320×200 on a desk, 180 wide and
//                  as tall as the glass on a phone held upright
//   lib/input.js   keyboard + any gamepad + on-screen controls as one virtual pad
//   lib/loop.js    a fixed 60 Hz update, drawn once per display frame
//   lib/audio.js   synthesised blips through one master gain
//   lib/phone.js   full screen, a screen that stays lit, a tick under the thumb
// Copy this folder (node tools/new-game.mjs <dir> "<Title>") and change it.

import { createScreen, CGA } from '../lib/screen.js';
import { createInput, BUTTONS } from '../lib/input.js';
import { run } from '../lib/loop.js';
import { createAudio } from '../lib/audio.js';
import { touch, goFull, keepAwake } from '../lib/phone.js';

const scr = createScreen(320, 200, { upright: [180, 320] });
const input = createInput();
const sfx = createAudio();
if (touch) {
  input.touchControls(document.body, ['b', 'a'], { labels: { a: 'FIRE', b: 'SND' } });
  addEventListener('pointerup', () => { goFull(); keepAwake(); });      // a browser only allows it from a tap
}

// where things go: read every frame, because a phone can turn
function place() {
  const tall = scr.h > scr.w, top = tall ? Math.max(28, scr.safe.top + 26) : 0;       // an upright phone keeps its top corner for ◄ SHAREZ
  return { tall, W: scr.w, H: scr.h, title: top + 18, bars: top + 40, scroll: top + 86, pad: top + 100, floor: tall ? scr.h - 108 - scr.safe.bottom : scr.h - 12 };
}

const stars = Array.from({ length: 160 }, (_, i) => ({ x: ((i * 97) % 320) / 320, y: ((i * 61) % 199) / 199, z: 1 + (i % 3) }));
const ship = { u: 0.5, v: 0.6, x: 0, y: 0 };        // u, v: across and down the part it can fly in; x, y: the pixel that is
const shots = [];
let t = 0;
const SCROLL = '   GREETINGS FROM SHAREZ  ***  COPY THIS FOLDER AND MAKE IT YOURS  ***  PUSH YOUR BUILD, SHARE IT WITH THE CREW  ***  ';

run({
  update(dt) {
    input.update();
    t += dt;
    const p = place(), left = 100, w = p.W - left - 8, h = p.floor - p.pad;
    for (const s of stars) { s.x -= s.z * 30 * dt / p.W; if (s.x < 0) s.x += 1; }
    const { x, y } = input.stick();
    ship.u = Math.max(0, Math.min(1, ship.u + x * 120 * dt / w));
    ship.v = Math.max(0, Math.min(1, ship.v + y * 120 * dt / h));
    ship.x = left + ship.u * w; ship.y = p.pad + ship.v * h;
    if (input.pressed('a')) { shots.push({ x: ship.x, y: ship.y - 6 }); sfx.beep({ freq: 880, to: 1760, dur: 0.07 }); input.rumble(80, 0.4, 0.3); }
    if (input.pressed('b')) sfx.mute(!sfx.muted);
    for (const s of shots) s.y -= 240 * dt;
    while (shots.length && shots[0].y < p.scroll + 10) shots.shift();
  },
  draw() {
    const p = place(), { W, H } = p;
    scr.cls(CGA.k);
    for (const s of stars) scr.px(s.x * W, s.y * H, s.z === 3 ? CGA.w : s.z === 2 ? CGA.c : CGA.b);
    // copper bars, swinging
    [[CGA.c, 0], [CGA.m, 2.1], [CGA.w, 4.2]].forEach(([col, ph]) => {
      const y = p.bars + Math.sin(t * 1.6 + ph) * 26;
      for (let i = -3; i <= 3; i++) if (Math.abs(i) < 2 || (Math.floor(y) + i) % 2 === 0) scr.rect(0, y + i, W, 1, col);
    });
    scr.text('HELLO', W / 2, p.title, CGA.w, { scale: 3, align: 'center' });
    // the scroller
    const off = (t * 50) % (SCROLL.length * 6);
    scr.text(SCROLL, -off, p.scroll, CGA.m); scr.text(SCROLL, -off + SCROLL.length * 6, p.scroll, CGA.m);
    // the ship and its shots
    scr.rect(ship.x - 6, ship.y, 12, 4, CGA.w); scr.rect(ship.x - 2, ship.y - 4, 4, 4, CGA.w); scr.rect(ship.x - 8, ship.y + 4, 16, 2, CGA.c);
    for (const s of shots) scr.rect(s.x - 1, s.y, 2, 4, CGA.m);
    // the pad readout: every button, lit while held
    scr.rect(0, p.pad, 92, 100, 'rgba(0,0,0,.6)');
    scr.text(input.device, 4, p.pad + 4, CGA.c);
    BUTTONS.forEach((b, i) => {
      const x = 4 + (i % 4) * 22, y = p.pad + 16 + Math.floor(i / 4) * 12, on = input.down(b);
      if (on) scr.rect(x - 1, y - 1, 21, 9, CGA.m);
      scr.text(input.glyph(b).slice(0, 3), x, y, on ? CGA.k : CGA.g);
    });
    const s = input.stick();
    scr.text(`X${s.x >= 0 ? '+' : ''}${s.x.toFixed(2)} Y${s.y >= 0 ? '+' : ''}${s.y.toFixed(2)}`, 4, p.pad + 68, CGA.w);
    scr.text(sfx.muted ? 'SOUND OFF' : 'SOUND ON', 4, p.pad + 80, sfx.muted ? CGA.g : CGA.c);
  },
});

window.__hello = { input, ship, shots, scr };
