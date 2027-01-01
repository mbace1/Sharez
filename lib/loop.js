// lib/loop.js — a fixed-step game loop.
//
//   import { run } from '../lib/loop.js';
//   const stop = run({ update(dt) { ... }, draw(alpha) { ... } }, { hz: 60 });
//
// update() always gets the same dt (1/hz), however fast or slow the display
// is, so a game plays the same on a 60 Hz laptop and a 144 Hz monitor. draw()
// runs once per display frame with `alpha`, how far between two updates we are
// (0..1), for anyone who wants to interpolate. A long stall (a background tab,
// a breakpoint) is clamped rather than replayed as a burst of updates, and the
// loop pauses itself while the tab is hidden.
//
// { due } decides which display frames are drawn at all: hand it a pacer from
// lib/phone.js to hold a heavy game at a steady 60 on a 120 Hz phone. Updates
// are not affected, only how often the picture is made.

export function run({ update, draw }, { hz = 60, maxSteps = 5, due = null } = {}) {
  const dt = 1 / hz;
  let acc = 0, last = performance.now(), raf = 0, stopped = false, frame = 0;
  function tick(now) {
    if (stopped) return;
    if (due && !due(now)) { raf = requestAnimationFrame(tick); return; }
    acc += Math.min(0.25, (now - last) / 1000);
    last = now;
    let steps = 0;
    while (acc >= dt && steps < maxSteps) { update(dt, frame++); acc -= dt; steps++; }
    if (steps === maxSteps) acc = 0;
    if (draw) draw(acc / dt);
    raf = requestAnimationFrame(tick);
  }
  const vis = () => { if (!document.hidden) last = performance.now(); };
  document.addEventListener('visibilitychange', vis);
  raf = requestAnimationFrame(tick);
  return () => { stopped = true; cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', vis); };
}
