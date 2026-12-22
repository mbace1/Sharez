// lib/input.js — one virtual pad for keyboard, gamepads and touch.
//
//   import { createInput } from '../lib/input.js';
//   const input = createInput();             // pad 0, default keys
//   // every frame, BEFORE reading:
//   input.update();
//   if (input.pressed('a')) jump();          // went down this frame
//   if (input.down('left')) x -= 1;          // is down
//   const { x, y } = input.stick();          // left stick, or the d-pad/keys as a stick
//
// BUTTONS are named after the standard gamepad (W3C "standard" mapping, which
// Xbox, PlayStation, Switch Pro and most USB pads report in Chrome/Firefox/Safari):
//
//   a b x y   lb rb lt rt   select start   ls rs   up down left right
//
// On a PlayStation pad a = cross, b = circle, x = square, y = triangle.
// `input.glyph('a')` gives the right label for the pad in hand.
//
// DEFAULT KEYS (override with createInput({ keys: { a: ['KeyJ'] } })):
//   arrows / WASD  → up down left right      Z, J, Space → a      X, K → b
//   C, L → x       V, I → y                  Q → lb   E → rb      Enter → start
//   Shift → select (left shift)
//
// HOLDING START goes home (hub/shell.js, 750 ms). A tap of start is the game's
// — use it for pause. Do not use a long hold of start for anything else.
//
// Nothing here listens to the mouse, and the touch controls only exist if you
// ask for them (input.touchControls()), so a game keeps the screen for itself.
//
//   input.touchControls(document.body, ['x', 'b', 'a'], { labels: { a: 'FIRE' }, pause: true });
//
// A stick that starts wherever the left thumb lands, up to four buttons in an arc
// where the right thumb rests (the LAST one named is the big one in the corner),
// and with `pause` a II in the top corner that is the start button. A thumb can
// slide from one button to the next. `input.rumble()` shakes the phone too.

import { buzz } from './phone.js';

const BTN = ['a', 'b', 'x', 'y', 'lb', 'rb', 'lt', 'rt', 'select', 'start', 'ls', 'rs', 'up', 'down', 'left', 'right'];
export const BUTTONS = BTN.slice();

const DEFAULT_KEYS = {
  up: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'], left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'],
  a: ['KeyZ', 'KeyJ', 'Space'], b: ['KeyX', 'KeyK'], x: ['KeyC', 'KeyL'], y: ['KeyV', 'KeyI'],
  lb: ['KeyQ'], rb: ['KeyE'], start: ['Enter'], select: ['ShiftLeft'],
};

const GLYPHS = {
  xbox: { a: 'A', b: 'B', x: 'X', y: 'Y', lb: 'LB', rb: 'RB', lt: 'LT', rt: 'RT', select: 'VIEW', start: 'MENU' },
  playstation: { a: '✕', b: '○', x: '□', y: '△', lb: 'L1', rb: 'R1', lt: 'L2', rt: 'R2', select: 'SHARE', start: 'OPTIONS' },
  nintendo: { a: 'B', b: 'A', x: 'Y', y: 'X', lb: 'L', rb: 'R', lt: 'ZL', rt: 'ZR', select: '−', start: '+' },
  keyboard: { a: 'Z', b: 'X', x: 'C', y: 'V', lb: 'Q', rb: 'E', select: 'SHIFT', start: 'ENTER', up: '↑', down: '↓', left: '←', right: '→' },
};

function padFamily(id = '') {
  const s = id.toLowerCase();
  if (/054c|playstation|dualshock|dualsense|wireless controller/.test(s)) return 'playstation';
  if (/057e|nintendo|pro controller|joy-con/.test(s)) return 'nintendo';
  return 'xbox';
}

// A radial deadzone with the remainder rescaled, so half a stick is half speed
// and a resting stick that drifts by 0.1 reads exactly 0.
function dead(x, y, dz) {
  const m = Math.hypot(x, y);
  if (m < dz) return { x: 0, y: 0 };
  const k = Math.min(1, (m - dz) / (1 - dz)) / m;
  return { x: x * k, y: y * k };
}

export function createInput({ pad = 0, keys = {}, deadzone = 0.2, target = window } = {}) {
  const map = { ...DEFAULT_KEYS, ...keys };
  const byCode = {};
  for (const [b, codes] of Object.entries(map)) for (const c of codes) (byCode[c] ||= []).push(b);

  const keyDown = new Set();             // buttons held on the keyboard
  const touchDown = new Set();           // buttons held on the on-screen controls
  let touchStick = { x: 0, y: 0 };
  let now = {}, prev = {};
  let sticks = { left: { x: 0, y: 0 }, right: { x: 0, y: 0 } };
  let triggers = { lt: 0, rt: 0 };
  let device = 'keyboard', family = 'keyboard', padId = '';

  const onKey = (down) => (e) => {
    const bs = byCode[e.code];
    if (!bs) return;
    if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    e.preventDefault();                  // arrows and space would scroll the page
    for (const b of bs) down ? keyDown.add(b) : keyDown.delete(b);
    if (down) device = 'keyboard';
  };
  const kd = onKey(true), ku = onKey(false);
  const blur = () => keyDown.clear();    // alt-tab must not leave a key stuck down
  target.addEventListener('keydown', kd);
  target.addEventListener('keyup', ku);
  window.addEventListener('blur', blur);

  function update() {
    prev = now; now = {};
    for (const b of keyDown) now[b] = true;
    for (const b of touchDown) now[b] = true;
    const gp = (navigator.getGamepads ? [...navigator.getGamepads()] : []).filter(Boolean)[pad];
    sticks = { left: { x: 0, y: 0 }, right: { x: 0, y: 0 } };
    triggers = { lt: 0, rt: 0 };
    if (gp) {
      padId = gp.id;
      family = padFamily(gp.id);
      gp.buttons.forEach((btn, i) => {
        const name = BTN[i];
        if (!name) return;
        const v = typeof btn === 'object' ? btn.value : btn;
        const on = typeof btn === 'object' ? btn.pressed || v > 0.5 : v > 0.5;
        if (name === 'lt' || name === 'rt') triggers[name] = v || 0;
        if (on) { now[name] = true; device = 'pad'; }
      });
      sticks.left = dead(gp.axes[0] || 0, gp.axes[1] || 0, deadzone);
      sticks.right = dead(gp.axes[2] || 0, gp.axes[3] || 0, deadzone);
      if (Math.hypot(sticks.left.x, sticks.left.y) + Math.hypot(sticks.right.x, sticks.right.y) > 0) device = 'pad';
    }
    if (touchStick.x || touchStick.y) {
      sticks.left = { x: touchStick.x, y: touchStick.y }; device = 'touch';
    }
    if (touchDown.size) device = 'touch';
    return api;
  }

  const api = {
    update,
    /** is held */
    down: (b) => !!now[b],
    /** went down this frame */
    pressed: (b) => !!now[b] && !prev[b],
    /** came up this frame */
    released: (b) => !now[b] && !!prev[b],
    /** -1..1 on an axis: the left stick if it is moved, else the d-pad / keys */
    axis(which = 'x') {
      const s = sticks.left[which] || 0;
      if (s) return s;
      return which === 'x' ? (now.right ? 1 : 0) - (now.left ? 1 : 0) : (now.down ? 1 : 0) - (now.up ? 1 : 0);
    },
    /** {x, y} for 'left' (falls back to d-pad / keys, normalised) or 'right' */
    stick(which = 'left') {
      if (which === 'right') return { ...sticks.right };
      const x = api.axis('x'), y = api.axis('y'), m = Math.hypot(x, y);
      return m > 1 ? { x: x / m, y: y / m } : { x, y };
    },
    /** 0..1 analogue trigger, 'lt' or 'rt' */
    trigger: (t) => triggers[t] || (now[t] ? 1 : 0),
    /** 'keyboard' | 'pad' | 'touch' — what was used last */
    get device() { return device; },
    /** the connected pad's id string, or '' */
    get padId() { return padId; },
    /** a label for a button on the device in hand: glyph('a') → '✕' on a DualSense */
    glyph(b) { const g = GLYPHS[device === 'pad' ? family : 'keyboard']; return (g && g[b]) || b.toUpperCase(); },
    /** a short rumble, where the pad and browser support it (Chrome, Edge) */
    rumble(ms = 120, strong = 0.6, weak = 0.4) {
      if (device === 'touch') return buzz(Math.round(Math.min(60, ms * Math.max(strong, weak) * 0.35)));
      const gp = (navigator.getGamepads ? [...navigator.getGamepads()] : []).filter(Boolean)[pad];
      const act = gp && gp.vibrationActuator;
      if (act && act.playEffect) act.playEffect('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: weak }).catch(() => {});
    },
    /** an on-screen stick (left) and buttons (right) for phones. Returns a remover. */
    touchControls(parent = document.body, buttons = ['b', 'a'], opts = {}) {
      return mountTouch(parent, buttons, touchDown, (s) => { touchStick = s; }, opts);
    },
    /** stop listening */
    dispose() {
      target.removeEventListener('keydown', kd); target.removeEventListener('keyup', ku);
      window.removeEventListener('blur', blur);
    },
  };
  return api;
}

// ── on-screen controls: a stick on the left half, buttons bottom right ──
// Where each button sits, in button widths from the corner: the last one named is
// the corner, the others go round it the way a thumb swings.
const ARC = [[0, 0.1], [1.12, 0], [0.86, 1.06], [-0.04, 1.3]];
function mountTouch(parent, buttons, touchDown, setStick, { labels = {}, pause = false, stick = true } = {}) {
  const css = document.createElement('style');
  css.textContent = `
  .sz-touch { position: fixed; inset: 0; z-index: 50; pointer-events: none; touch-action: none; --b: clamp(64px, 19vmin, 84px); -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; }
  .sz-stick { position: absolute; left: 0; bottom: 0; width: 48%; height: 58%; pointer-events: auto; touch-action: none; }
  .sz-knob { position: absolute; width: 104px; height: 104px; margin: -52px 0 0 -52px; border: 3px double #55ffff; left: 88px;
    top: calc(100% - 88px - env(safe-area-inset-bottom)); border-radius: 50%; opacity: .35; transition: opacity .1s; }
  .sz-knob.on { opacity: 1; }
  .sz-knob i { position: absolute; left: 50%; top: 50%; width: 44px; height: 44px; margin: -22px 0 0 -22px;
    border-radius: 50%; background: #55ffff; opacity: .7; }
  .sz-btns { position: absolute; right: max(14px, env(safe-area-inset-right)); bottom: max(18px, calc(env(safe-area-inset-bottom) + 8px)); }
  .sz-btn { position: absolute; width: var(--b); height: var(--b); border-radius: 50%; border: 3px double #ff55ff; background: rgba(0,0,0,.45); pointer-events: auto; touch-action: none;
    color: #ff55ff; font: 22px/1 'VT323', ui-monospace, monospace; display: flex; align-items: center; justify-content: center; text-align: center; }
  .sz-btn.on { background: #ff55ff; color: #000; }
  .sz-pause { right: max(10px, env(safe-area-inset-right)); top: max(10px, env(safe-area-inset-top)); width: 44px; height: 44px; border-radius: 0; border-color: #55ffff; color: #55ffff; opacity: .6; }`;
  const root = document.createElement('div');
  root.className = 'sz-touch';
  root.innerHTML = `<div class="sz-stick"><div class="sz-knob"><i></i></div></div><div class="sz-btns"></div>`;
  const zone = root.querySelector('.sz-stick'), knob = root.querySelector('.sz-knob'), nub = knob.querySelector('i');
  if (!stick) zone.remove();
  let id = null, ox = 0, oy = 0;
  const R = 52;
  zone.addEventListener('pointerdown', (e) => {
    if (id !== null) return;
    id = e.pointerId; ox = e.clientX; oy = e.clientY; zone.setPointerCapture(id);
    const r = zone.getBoundingClientRect();
    knob.style.left = ox - r.left + 'px'; knob.style.top = oy - r.top + 'px'; knob.classList.add('on');
    e.preventDefault();
  });
  zone.addEventListener('pointermove', (e) => {
    if (e.pointerId !== id) return;
    let dx = e.clientX - ox, dy = e.clientY - oy; const m = Math.hypot(dx, dy);
    if (m > R) { dx *= R / m; dy *= R / m; }
    nub.style.transform = `translate(${dx}px, ${dy}px)`;
    setStick(dead(dx / R, dy / R, 0.15));
  });
  const end = (e) => { if (e.pointerId !== id) return; id = null; knob.classList.remove('on'); knob.style.left = knob.style.top = ''; nub.style.transform = ''; setStick({ x: 0, y: 0 }); };
  zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end);

  // each finger holds one button, and takes the next when it slides onto it
  const btns = root.querySelector('.sz-btns'), els = [], held = new Map();
  const free = (b) => ![...held.values()].some((o) => o && o.b === b);
  const hold = (pid, o) => {
    const was = held.get(pid); if (was === o) return;
    held.set(pid, o);
    if (was && free(was.b)) { touchDown.delete(was.b); was.el.classList.remove('on'); }
    if (o) { touchDown.add(o.b); o.el.classList.add('on'); buzz(8); }
  };
  const under = (e) => els.find((o) => { const r = o.el.getBoundingClientRect(); return Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) < r.width * 0.56; });
  const add = (b, cls, home, text) => {
    const o = { b, el: document.createElement('div') }; els.push(o);
    o.el.className = cls; o.el.textContent = text; o.el.setAttribute('role', 'button'); o.el.setAttribute('aria-label', text);
    o.el.addEventListener('pointerdown', (e) => { e.preventDefault(); o.el.setPointerCapture(e.pointerId); hold(e.pointerId, o); });
    o.el.addEventListener('pointermove', (e) => { if (held.has(e.pointerId)) { const n = under(e); if (n) hold(e.pointerId, n); } });
    const off = (e) => { if (held.has(e.pointerId)) { hold(e.pointerId, null); held.delete(e.pointerId); } };
    o.el.addEventListener('pointerup', off); o.el.addEventListener('pointercancel', off);
    home.appendChild(o.el); return o.el;
  };
  buttons.slice(-ARC.length).reverse().forEach((b, i) => {
    const el = add(b, 'sz-btn', btns, labels[b] || b.toUpperCase());
    el.style.right = `calc(var(--b) * ${ARC[i][0]})`; el.style.bottom = `calc(var(--b) * ${ARC[i][1]})`;
  });
  if (pause) add('start', 'sz-btn sz-pause', root, 'II').setAttribute('aria-label', 'Pause');
  document.head.appendChild(css); parent.appendChild(root);
  return () => { root.remove(); css.remove(); touchDown.clear(); setStick({ x: 0, y: 0 }); };
}
