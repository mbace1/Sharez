// controls.js — keyboard, mouse, gamepad and the on-screen controls, folded
// into one answer per frame. Keys and pads come through the disk's shared
// lib/input.js (so pad conventions match every other program here); the stick,
// buttons and look-drag on the stage are this file's own, because they have to
// sit inside the 9:16 stage rather than across the whole window.

import { createInput } from '../../lib/input.js';
import { buzz } from '../../lib/phone.js';

export function createControls(stage) {
  const input = createInput({
    keys: {
      up: ['KeyW'], down: ['KeyS'], left: ['KeyA'], right: ['KeyD'],
      a: ['Space', 'KeyJ'], b: ['ShiftLeft', 'ShiftRight', 'KeyK'], x: ['KeyE', 'KeyF'], y: ['KeyC'],
      lb: ['KeyQ'], rb: [], start: ['Enter', 'Escape', 'KeyP'], select: [],
    },
  });
  const $ = (id) => document.getElementById(id);
  const touch = $('touch'), zone = $('stickZone'), stick = $('stick'), knob = $('knob');
  const bThrow = $('btnThrow'), bSneak = $('btnSneak'), bUse = $('btnUse'), look = $('look');

  let lookX = 0, lookY = 0;               // pixels dragged since the last frame
  let tStick = { x: 0, y: 0 }, tThrow = false, tUse = false, sneakToggle = false, anyTap = false, wheel = 0;
  const arrows = new Set();
  let lastDevice = 'keyboard', anyKey = false, padAny = false, goKey = false, enter = false, navX = 0, navY = 0, held = false;
  const NOT_GO = /^(Arrow|Key[WASDM]$|Shift|Control|Alt|Meta|Tab|CapsLock|Escape|F\d)/;        // keys that pick, or mean something else

  // ── the stick: it centres where the thumb lands ──
  let sid = null, ox = 0, oy = 0;
  const R = () => stick.offsetWidth * 0.5;
  zone.addEventListener('pointerdown', (e) => {
    sid = e.pointerId; zone.setPointerCapture(sid);
    const r = zone.getBoundingClientRect();
    ox = e.clientX; oy = e.clientY;
    stick.style.left = (ox - r.left) + 'px'; stick.style.bottom = (r.bottom - oy) + 'px'; stick.style.opacity = '0.9';
    lastDevice = e.pointerType === 'mouse' ? 'mouse' : 'touch'; anyTap = true; e.preventDefault();
  });
  zone.addEventListener('pointermove', (e) => {
    if (e.pointerId !== sid) return;
    let dx = e.clientX - ox, dy = e.clientY - oy; const m = Math.hypot(dx, dy), r = R();
    if (m > r) { dx *= r / m; dy *= r / m; }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    const k = Math.min(1, m / r), dz = 0.14;
    tStick = k < dz ? { x: 0, y: 0 } : { x: dx / r * ((k - dz) / (1 - dz)) / k, y: dy / r * ((k - dz) / (1 - dz)) / k };
  });
  const sEnd = (e) => { if (e.pointerId !== sid) return; sid = null; tStick = { x: 0, y: 0 }; knob.style.transform = ''; stick.style.left = stick.style.bottom = stick.style.opacity = ''; };
  zone.addEventListener('pointerup', sEnd); zone.addEventListener('pointercancel', sEnd);

  // ── drag to look: the open stage, and the THROW button while it is held ──
  function dragLook(el, onDown, onUp) {
    let id = null, px = 0, py = 0;
    el.addEventListener('pointerdown', (e) => {
      id = e.pointerId; el.setPointerCapture(id); px = e.clientX; py = e.clientY;
      lastDevice = e.pointerType === 'mouse' ? 'mouse' : 'touch'; anyTap = true; onDown && onDown(); e.preventDefault();
    });
    el.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; lookX += e.clientX - px; lookY += e.clientY - py; px = e.clientX; py = e.clientY; });
    const end = (e) => { if (e.pointerId !== id) return; id = null; onUp && onUp(); };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  }
  dragLook(look);
  dragLook(bThrow, () => { tThrow = true; bThrow.classList.add('on'); }, () => { tThrow = false; bThrow.classList.remove('on'); });
  bSneak.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') buzz(8); sneakToggle = !sneakToggle; bSneak.classList.toggle('on', sneakToggle); anyTap = true; e.preventDefault(); });
  bUse.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') buzz(8); tUse = true; anyTap = true; e.preventDefault(); });
  stage.addEventListener('pointerdown', (e) => { anyTap = true; if (e.pointerType === 'touch') touch.classList.remove('desk'); });
  stage.addEventListener('wheel', (e) => { wheel += e.deltaY; e.preventDefault(); }, { passive: false });
  stage.addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('keydown', (e) => { if (e.code.startsWith('Arrow')) { arrows.add(e.code); e.preventDefault(); } if (!e.repeat) { anyKey = true; if (e.code === 'Enter') enter = true; if (!NOT_GO.test(e.code)) goKey = true; } });
  addEventListener('keyup', (e) => arrows.delete(e.code));
  addEventListener('blur', () => arrows.clear());

  const out = { mx: 0, my: 0, yaw: 0, pitch: 0, range: 0, sneak: false, aim: false, release: false, use: false, pause: false, any: false,
    go: false, ok: false, navX: 0, navY: 0, device: 'keyboard' };         // menus: start, press, and one step per push of a direction
  let wasAim = false;
  return {
    input,
    get thumb() { return lastDevice === 'touch'; },
    showUse(on) { bUse.classList.toggle('hide', !on); },
    // the stick and buttons are drawn only for a thumb: a mouse still drags the open stage to look
    showTouch(on) { touch.classList.toggle('hide', !on); touch.classList.toggle('desk', lastDevice !== 'touch' && !matchMedia('(pointer: coarse)').matches); },
    /** ignore the throw button until it is let go: the press that closed a menu is not a throw */
    swallow() { held = true; wasAim = false; },
    /** call once per update step */
    read(dt, aiming) {
      input.update();
      const s = input.stick();
      let mx = s.x, my = -s.y;
      if (tStick.x || tStick.y) { mx = tStick.x; my = -tStick.y; }
      out.mx = mx; out.my = my;
      // look: pixels from drags, rates from the right stick and the arrow keys
      const rs = input.stick('right');
      const ax = (arrows.has('ArrowRight') ? 1 : 0) - (arrows.has('ArrowLeft') ? 1 : 0), ay = (arrows.has('ArrowDown') ? 1 : 0) - (arrows.has('ArrowUp') ? 1 : 0);
      const px = lastDevice === 'touch' ? 0.0062 : 0.0045;
      out.yaw = -lookX * px - (rs.x * 2.7 + ax * 2.2) * dt;
      const vy = lookY * px + (rs.y * 1.8 + ay * 1.6) * dt;
      // while aiming, up and down set how far the throw goes instead of tilting the camera
      out.pitch = aiming ? 0 : vy;
      out.range = aiming ? -lookY * 0.085 - (rs.y + ay) * 20 * dt - wheel * 0.02 : 0;
      lookX = lookY = 0; wheel = 0;
      if (input.pressed('b') && input.device === 'pad') { sneakToggle = !sneakToggle; bSneak.classList.toggle('on', sneakToggle); }
      if (input.pressed('y')) { sneakToggle = !sneakToggle; bSneak.classList.toggle('on', sneakToggle); }
      out.sneak = sneakToggle || (input.device === 'keyboard' && input.down('b'));
      const throwing = tThrow || input.down('a') || input.down('rt');
      if (!throwing) held = false;
      const aim = throwing && !held;
      out.aim = aim; out.release = wasAim && !aim; wasAim = aim;
      out.use = tUse || input.pressed('x');
      out.pause = input.pressed('start');
      padAny = input.device === 'pad' && (input.pressed('a') || input.pressed('start'));
      out.any = anyTap || anyKey || padAny;
      out.go = anyTap || goKey || padAny;
      out.ok = enter || input.pressed('a');
      const nx = Math.sign(Math.round(s.x) || ax), ny = Math.sign(Math.round(s.y) || ay);
      out.navX = nx !== navX ? nx : 0; out.navY = ny !== navY ? ny : 0; navX = nx; navY = ny;
      tUse = false; anyTap = false; anyKey = false; goKey = false; enter = false;
      out.device = input.device === 'pad' ? 'pad' : lastDevice === 'touch' ? 'touch' : 'keyboard';
      if (input.device === 'keyboard' && (mx || my)) lastDevice = 'keyboard';
      return out;
    },
    resetSneak() { sneakToggle = false; bSneak.classList.remove('on'); },
  };
}
