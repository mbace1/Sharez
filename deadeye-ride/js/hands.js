// hands.js: one thumb on a phone, a pad with an aim of its own, or keys and a mouse.
// Phone:  drag to move, flick aside to roll, flick or tap up to jump, flick down to slide. The gun looks after itself.
// Pad:    left stick moves, right stick aims, RT fires, A jumps, B rolls, X slides, LT is Deadeye.
// Keys:   A D move, mouse aims and fires, Space jumps, S slides, Shift rolls, right button is Deadeye.
import { createInput } from '../../lib/input.js';
const FLICK = 34, QUICK = 0.16, REACH = 3.6;                    // px, seconds, metres of roof for a full screen of thumb
export function createHands(ui, act) {
  const H = { kind: matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys', move: 0, slide: 0, aimX: 0.5, aimY: 0.42, fire: false, eye: false, drag: 0 };
  const pad = createInput({ keys: Object.fromEntries(['a', 'b', 'x', 'y', 'lb', 'rb', 'lt', 'rt', 'select', 'start', 'ls', 'rs', 'up', 'down', 'left', 'right'].map((b) => [b, []])) }), down = new Set();
  // times are the event's own: when the finger moved, not when a slow frame got round to it
  let th = null; const now = (e) => e.timeStamp / 1000, at = (e) => { const r = ui.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, r.width, r.height]; };
  ui.addEventListener('pointerdown', (e) => { e.preventDefault(); act.wake(); try { ui.setPointerCapture(e.pointerId); } catch { /* a made-up pointer */ } const [x, y, w, h] = at(e);
    if (e.pointerType === 'mouse') { H.kind = 'keys'; H.aimX = x; H.aimY = y; if (e.button === 2) H.eye = true; else H.fire = true; return; }
    H.kind = 'touch'; if (!th) th = { id: e.pointerId, t0: now(e), px: x * w, moved: false, trail: [[now(e), x * w, y * h]] }; });
  ui.addEventListener('pointermove', (e) => { const [x, y, w, h] = at(e); if (e.pointerType === 'mouse') { H.kind = 'keys'; H.aimX = x; H.aimY = y; return; } if (!th || e.pointerId !== th.id) return;
    const X = x * w, Y = y * h, t = now(e), tr = th.trail; tr.push([t, X, Y]); while (tr.length > 2 && t - tr[0][0] > QUICK) tr.shift(); const dx = X - tr[0][1], dy = Y - tr[0][2]; act.drag((X - th.px) / w * REACH); th.px = X; if (Math.hypot(dx, dy) > 10) th.moved = true;
    if (th.rest && t < th.rest) return; let did = true; if (dy < -FLICK && -dy > Math.abs(dx) * 1.1) act.jump(); else if (dy > FLICK && dy > Math.abs(dx) * 1.1) act.slide(); else if (Math.abs(dx) > FLICK * 1.35 && Math.abs(dx) > Math.abs(dy)) act.roll(Math.sign(dx)); else did = false;
    if (did) { th.rest = t + 0.18; th.flicked = true; th.trail = [[t, X, Y]]; } });
  const up = (e) => { if (e.pointerType === 'mouse') { if (e.button === 2) H.eye = false; else H.fire = false; return; } if (!th || e.pointerId !== th.id) return; if (!th.moved && !th.flicked && e.type === 'pointerup' && now(e) - th.t0 < 0.3) act.jump(); th = null; };
  ui.addEventListener('pointerup', up); ui.addEventListener('pointercancel', up); ui.addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('keydown', (e) => { if (e.repeat || e.target.closest?.('button,textarea,input')) { if (e.repeat) return; } const c = e.code; down.add(c); if (/^(Key[ADSW]|Arrow|Space|Shift)/.test(c)) H.kind = 'keys'; if (!act.live()) return; if (c === 'Space' || c === 'KeyW' || c === 'ArrowUp') { e.preventDefault(); act.jump(); } if (c === 'KeyS' || c === 'ArrowDown') { e.preventDefault(); act.slide(); } if (c.startsWith('Shift')) act.roll(keyX() || 0); });
  addEventListener('keyup', (e) => down.delete(e.code)); addEventListener('blur', () => { down.clear(); H.fire = H.eye = false; th = null; });
  const keyX = () => (down.has('KeyD') || down.has('ArrowRight') ? 1 : 0) - (down.has('KeyA') || down.has('ArrowLeft') ? 1 : 0); let padEye = false;
  H.pad = pad; H.update = (dt) => {
    pad.update(); const l = pad.stick(), r = pad.stick('right'), any = Math.abs(l.x) + Math.abs(l.y) + Math.abs(r.x) + Math.abs(r.y) > 0.3 || ['a', 'b', 'x', 'y', 'rt', 'lt', 'rb', 'start'].some((b) => pad.down(b)); if (any) { H.kind = 'pad'; if (!H.woke) { H.woke = 1; act.wake(); } }
    if (H.kind !== 'pad') { H.move = keyX(); if (padEye) padEye = H.eye = H.fire = false; return; }
    H.move = l.x; H.aimX = Math.min(0.98, Math.max(0.02, H.aimX + r.x * Math.abs(r.x) * dt * 1.7)); H.aimY = Math.min(0.9, Math.max(0.05, H.aimY + r.y * Math.abs(r.y) * dt * 1.2)); H.fire = pad.down('rt') || pad.down('rb'); padEye = true; H.eye = pad.down('lt') || pad.down('y');
    if (pad.pressed('start') || pad.pressed('a')) if (act.menu()) return; if (pad.pressed('a')) act.jump(); if (pad.pressed('b')) act.roll(Math.abs(l.x) > 0.25 ? Math.sign(l.x) : 0); if (pad.pressed('x')) act.slide();
  };
  return H;
}
