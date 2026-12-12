// HELLO — the SHAREZ starter. Everything a demo here needs, in one page:
//   lib/screen.js  a 320×200 canvas scaled by whole pixels, with a 5×7 font
//   lib/input.js   keyboard + any gamepad + touch as one virtual pad
//   lib/loop.js    a fixed 60 Hz update, drawn once per display frame
//   lib/audio.js   synthesised blips through one master gain
// Copy this folder (node tools/new-game.mjs <dir> "<Title>") and change it.

import { createScreen, CGA } from '../lib/screen.js';
import { createInput, BUTTONS } from '../lib/input.js';
import { run } from '../lib/loop.js';
import { createAudio } from '../lib/audio.js';

const W = 320, H = 200;
const scr = createScreen(W, H);
const input = createInput();
const sfx = createAudio();
if (matchMedia('(pointer: coarse)').matches) input.touchControls();

const stars = Array.from({ length: 90 }, (_, i) => ({ x: (i * 97) % W, y: (i * 61) % H, z: 1 + (i % 3) }));
const ship = { x: W / 2, y: 150 };
const shots = [];
let t = 0;
const SCROLL = '   GREETINGS FROM SHAREZ  ***  COPY THIS FOLDER AND MAKE IT YOURS  ***  PUSH YOUR BUILD, SHARE IT WITH THE CREW  ***  ';

run({
  update(dt) {
    input.update();
    t += dt;
    for (const s of stars) { s.x -= s.z * 30 * dt; if (s.x < 0) s.x += W; }
    const { x, y } = input.stick();
    ship.x = Math.max(8, Math.min(W - 8, ship.x + x * 120 * dt));
    ship.y = Math.max(100, Math.min(H - 12, ship.y + y * 120 * dt));
    if (input.pressed('a')) { shots.push({ x: ship.x, y: ship.y - 6 }); sfx.beep({ freq: 880, to: 1760, dur: 0.07 }); input.rumble(80, 0.4, 0.3); }
    if (input.pressed('b')) sfx.mute(!sfx.muted);
    for (const s of shots) s.y -= 240 * dt;
    while (shots.length && shots[0].y < 96) shots.shift();
  },
  draw() {
    scr.cls(CGA.k);
    for (const s of stars) scr.px(s.x, s.y, s.z === 3 ? CGA.w : s.z === 2 ? CGA.c : CGA.b);
    // copper bars, swinging
    [[CGA.c, 0], [CGA.m, 2.1], [CGA.w, 4.2]].forEach(([col, ph]) => {
      const y = 40 + Math.sin(t * 1.6 + ph) * 26;
      for (let i = -3; i <= 3; i++) if (Math.abs(i) < 2 || (Math.floor(y) + i) % 2 === 0) scr.rect(0, y + i, W, 1, col);
    });
    scr.text('HELLO', W / 2, 18, CGA.w, { scale: 3, align: 'center' });
    // the scroller
    const off = (t * 50) % (SCROLL.length * 6);
    scr.text(SCROLL, -off, 86, CGA.m); scr.text(SCROLL, -off + SCROLL.length * 6, 86, CGA.m);
    // the ship and its shots
    scr.rect(ship.x - 6, ship.y, 12, 4, CGA.w); scr.rect(ship.x - 2, ship.y - 4, 4, 4, CGA.w); scr.rect(ship.x - 8, ship.y + 4, 16, 2, CGA.c);
    for (const s of shots) scr.rect(s.x - 1, s.y, 2, 4, CGA.m);
    // the pad readout: every button, lit while held
    scr.rect(0, 100, 92, 100, 'rgba(0,0,0,.6)');
    scr.text(input.device, 4, 104, CGA.c);
    BUTTONS.forEach((b, i) => {
      const x = 4 + (i % 4) * 22, y = 116 + Math.floor(i / 4) * 12, on = input.down(b);
      if (on) scr.rect(x - 1, y - 1, 21, 9, CGA.m);
      scr.text(input.glyph(b).slice(0, 3), x, y, on ? CGA.k : CGA.g);
    });
    const s = input.stick();
    scr.text(`X${s.x >= 0 ? '+' : ''}${s.x.toFixed(2)} Y${s.y >= 0 ? '+' : ''}${s.y.toFixed(2)}`, 4, 168, CGA.w);
    scr.text(sfx.muted ? 'SOUND OFF' : 'SOUND ON', 4, 180, sfx.muted ? CGA.g : CGA.c);
  },
});

window.__hello = { input, ship, shots };
