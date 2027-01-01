// INPUT — two halves of one keyboard, up to four gamepads and one touch
// screen, each a DEVICE.
// A device is a seat on the couch; main.js decides which tuber it drives.
// Every pad is read here, not just the first: this is a couch.

const DEAD = 0.2;
const dz = v => (Math.abs(v) < DEAD ? 0 : (v - Math.sign(v) * DEAD) / (1 - DEAD));

// hop2: tapping Shift five times opens Sticky Keys on Windows, in the middle of a race
const KB = {
  kb1: { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', fire: 'Space', grab: 'KeyE', hop: 'ShiftLeft', hop2: 'KeyQ', label: 'WASD' },
  kb2: { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', fire: 'Enter', grab: 'Slash', hop: 'ShiftRight', hop2: 'Period', label: 'ARROWS' },
};
const BLOCK = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', 'Slash']);

const DEVICES = ['kb1', 'kb2', 'pad0', 'pad1', 'pad2', 'pad3', 'touch'];

// A button the sim holds. A frame is not a step: at 144 Hz most frames have no step at all, and a
// hit-stop is nine without one. So every press and every release waits here until a step has read it.
class Hold {
  constructor() { this.down = this.on = this.deaf = false; this.queue = []; }
  set(down, live) {
    if (down === this.down) return;
    this.down = down;
    if (down ? !live : this.deaf) { this.deaf = down; return; }       // a press meant for a menu, and the letting go of it
    this.queue.push(down);
    if (this.queue.length > 5) this.queue.splice(1, 2);               // hammered: drop a whole press, never half of one
  }
  read() { if (this.queue.length) this.on = this.queue.shift(); return this.on; }
  // leaving play: a press nobody read is forgotten, a release still counts when play goes on
  leave() { const q = this.queue; if (q.length) { this.deaf = this.down; this.queue = this.on ? [false] : []; } }
  reset() { this.on = false; this.queue = []; this.deaf = this.down; }
}

export class Input {
  constructor() {
    this.live = false; this.keep = {}; for (const d of DEVICES) this.keep[d] = { fire: new Hold(), grab: new Hold(), hop: false };
    this.down = new Set(); this.hit = new Set();
    this.padPrev = [{}, {}, {}, {}]; this.padHit = [{}, {}, {}, {}]; this.stickY = [0, 0, 0, 0]; this.stickX = [0, 0, 0, 0]; this.pads = [null, null, null, null]; this.dropped = [];
    addEventListener('keydown', e => {
      if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
      if ((e.code === 'Space' || e.code === 'Enter') && e.target?.matches?.('button[data-act]')) return;
      if (BLOCK.has(e.code)) e.preventDefault();
      if (!e.repeat) this.hit.add(e.code);
      this.down.add(e.code);
      for (const d in KB) { const k = KB[d]; this._hold(d, 'fire', this.down.has(k.fire)); this._hold(d, 'grab', this.down.has(k.grab)); if (!e.repeat && (e.code === k.hop || e.code === k.hop2)) this._hop(d); }
    });
    const up = () => { for (const d in KB) { this._hold(d, 'fire', this.down.has(KB[d].fire)); this._hold(d, 'grab', this.down.has(KB[d].grab)); } };
    addEventListener('keyup', e => { this.down.delete(e.code); up(); });
    addEventListener('blur', () => { this.down.clear(); up(); });
    this.touch = { seen: false, mx: 0, mz: 0, tap: false, pause: false, id: null, ox: 0, oy: 0 };
    addEventListener('touchstart', e => {
      const T = this.touch;
      if (!T.seen) { T.seen = true; if (this.onTouch) this.onTouch(); }
      if (!(e.target instanceof Element && e.target.closest('[data-act], .tbtn'))) T.tap = true;
    }, { passive: true });
  }
  _hold(dev, what, down) { this.keep[dev][what].set(down, this.live); }
  _hop(dev) { if (this.live) this.keep[dev].hop = true; }
  /** main.js says when the buttons are the river's (play) and when they are a menu's */
  play(live) {
    if (this.live && !live) for (const d of DEVICES) { const k = this.keep[d]; k.fire.leave(); k.grab.leave(); k.hop = false; }
    this.live = live;
  }
  /** a new race: whatever is still held was pressed for something else */
  fresh() { for (const d of DEVICES) { const k = this.keep[d]; k.fire.reset(); k.grab.reset(); k.hop = false; } }
  // A floating stick on the left of the glass, two buttons on the right.
  // main.js owns the elements; this only reads fingers off them.
  attachTouch({ zone, miss, base, knob, use, hop, grab, pause }) {
    const T = this.touch, R0 = 56;
    const place = (x, y) => { knob.style.transform = `translate(${T.mirror ? -x : x}px, ${y}px)`; };      // the whole glass is turned round for a left hand (style.css)
    const seat = () => { base.style.left = (T.mirror ? innerWidth - T.ox : T.ox) + 'px'; base.style.top = T.oy + 'px'; };
    const end = e => {
      for (const c of e.changedTouches) if (c.identifier === T.id) { T.id = null; T.mx = T.mz = 0; base.style.opacity = 0; place(0, 0); }
    };
    zone.addEventListener('touchstart', e => {
      e.preventDefault();
      const c = [...e.changedTouches].find(c => !near(c)); if (T.id !== null || !c) return;
      T.id = c.identifier; T.ox = c.clientX; T.oy = c.clientY; seat(); base.style.opacity = 1;
    }, { passive: false });
    zone.addEventListener('touchmove', e => {
      e.preventDefault();
      for (const c of e.changedTouches) {
        if (c.identifier !== T.id) continue;
        let dx = (c.clientX - T.ox) / R0, dy = (c.clientY - T.oy) / R0;
        const l = Math.hypot(dx, dy);
        // a thumb that has wandered off takes the ring with it, so turning back is a turn and not a journey
        if (l > 1) { dx /= l; dy /= l; T.ox = c.clientX - dx * R0; T.oy = c.clientY - dy * R0; seat(); }
        T.mx = Math.abs(dx) < 0.15 ? 0 : dx; T.mz = Math.abs(dy) < 0.15 ? 0 : dy;
        place(dx * R0, dy * R0);
      }
    }, { passive: false });
    zone.addEventListener('touchend', end); zone.addEventListener('touchcancel', end);
    const hold = (el, on, off) => {
      const down = () => { el.classList.add('on'); on(); }, up = () => { el.classList.remove('on'); if (off) off(); };
      el.addEventListener('touchstart', e => { e.preventDefault(); down(); }, { passive: false });
      for (const what of ['touchend', 'touchcancel']) el.addEventListener(what, e => { e.preventDefault(); up(); }, { passive: false });
      if (el !== pause) thumbs.push({ el, down, up });
    };
    // NEARLY IS CLOSE ENOUGH: a thumb that comes down beside a button has pressed the nearest one. Nobody looks at their thumbs.
    const thumbs = [], held = new Map(), REACH = 46;
    const near = c => {
      let best = null, d = REACH; for (const b of thumbs) { const r = b.el.getBoundingClientRect(); if (!r.width) continue; const k = Math.hypot(c.clientX - r.x - r.width / 2, c.clientY - r.y - r.height / 2) - r.width / 2; if (k < d) { d = k; best = b; } }
      if (best) { held.set(c.identifier, best); best.down(); } return best;
    };
    miss.addEventListener('touchstart', e => { e.preventDefault(); for (const c of e.changedTouches) near(c); }, { passive: false });
    const let_go = e => { for (const c of e.changedTouches) { held.get(c.identifier)?.up(); held.delete(c.identifier); } };
    for (const el of [zone, miss]) for (const what of ['touchend', 'touchcancel']) el.addEventListener(what, let_go);
    this.releaseTouch = () => {
      T.id = null; T.mx = T.mz = 0; held.clear();
      T.tap = T.pause = false; this._hold('touch', 'fire', false); this._hold('touch', 'grab', false);
      base.style.opacity = 0; place(0, 0);
      for (const el of [use, hop, grab, pause]) el.classList.remove('on');
    };
    hold(use, () => this._hold('touch', 'fire', true), () => this._hold('touch', 'fire', false));
    hold(grab, () => this._hold('touch', 'grab', true), () => this._hold('touch', 'grab', false));
    hold(hop, () => this._hop('touch'));
    hold(pause, () => { T.pause = true; });
  }
  // the off switch every game here shares (lib/rumble.js keeps it in the same place)
  get rumbleOn() { try { return localStorage.getItem('arcadeRumble') !== 'off'; } catch { return true; } }
  set rumbleOn(v) { try { localStorage.setItem('arcadeRumble', v ? 'on' : 'off'); } catch { /* session only */ } }
  // a buzz in the hand of whoever it happened to
  rumble(dev, ms = 120, strong = 0.6) {
    try {
      if (dev === 'touch') { if (navigator.vibrate) navigator.vibrate(ms); return; }
      const p = dev && dev.startsWith('pad') ? this.pads[+dev.slice(3)] : null;
      if (p && p.vibrationActuator && this.rumbleOn) p.vibrationActuator.playEffect('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: strong * 0.6 });
    } catch { /* a pad without a motor is fine */ }
  }
  // once per frame, before anything asks
  poll() {
    const list = navigator.getGamepads ? navigator.getGamepads() : [];
    this.dropped = [];                    // pads that went away this frame: said once, so a dead pad cannot hold the pause
    for (let i = 0; i < 4; i++) {
      const p = list[i] && list[i].connected ? list[i] : null;
      if (this.pads[i] && !p) this.dropped.push('pad' + i);
      this.pads[i] = p;
      const now = {}, hit = {};
      if (p) for (const b of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 12, 13, 14, 15]) { now[b] = !!(p.buttons[b] && (p.buttons[b].pressed || p.buttons[b].value > 0.4)); hit[b] = now[b] && !this.padPrev[i][b]; }
      // the stick is a d-pad in menus: one step a push, re-armed near the centre
      for (const [axis, stick, less, more] of [[1, this.stickY, 12, 13], [0, this.stickX, 14, 15]]) {
        const y = p ? p.axes[axis] || 0 : 0, was = stick[i], to = Math.abs(y) > 0.6 ? Math.sign(y) : Math.abs(y) < 0.3 ? 0 : was;
        if (to && to !== was) hit[to < 0 ? less : more] = true;
        stick[i] = to;
      }
      this.padPrev[i] = now; this.padHit[i] = hit;
      this._hold('pad' + i, 'fire', !!(now[7] || now[5] || now[2])); this._hold('pad' + i, 'grab', !!now[6]); if (hit[0]) this._hop('pad' + i);
    }
  }
  // a step up (-1) or down (1) a menu, from any key or pad
  navStep() {
    const k = (...c) => c.some(x => this.hit.has(x)), b = n => this.padHit.some(h => h[n]);
    return k('ArrowUp', 'KeyW') || b(12) ? -1 : k('ArrowDown', 'KeyS') || b(13) ? 1 : 0;
  }
  // the same sideways, but only from the hands on this one device
  sideStep(dev) {
    const k = KB[dev], h = k ? null : this.padHit[+dev.slice(3)];
    if (k) return this.hit.has(k.left) ? -1 : this.hit.has(k.right) ? 1 : 0;
    return h?.[14] ? -1 : h?.[15] ? 1 : 0;
  }
  // up and down the same way: for whoever sits in the row behind
  rowStep(dev) { const k = KB[dev], h = k ? null : this.padHit[+dev.slice(3)]; return k ? this.hit.has(k.up) ? -1 : this.hit.has(k.down) ? 1 : 0 : h?.[12] ? -1 : h?.[13] ? 1 : 0; }
  endFrame() { this.hit.clear(); const T = this.touch; T.tap = T.pause = false; }
  devices() { const d = ['kb1', 'kb2']; this.pads.forEach((p, i) => p && d.push('pad' + i)); if (this.touch.seen) d.push('touch'); return d; }
  label(dev) { return KB[dev] ? KB[dev].label : dev === 'touch' ? 'TOUCH' : 'PAD ' + (+dev.slice(3) + 1); }
  /** the three things there are to press, for a seat card */
  keys(dev) { return dev === 'kb1' ? 'WASD · SPACE · Q' : dev === 'kb2' ? 'ARROWS · ENTER · .' : dev === 'touch' ? 'Tap who you want to be' : this.label(dev) + ' · RT · A'; }
  /** what the item button is called on what you are holding; on glass it says so itself */
  hopName(dev) { return dev === 'kb1' ? 'Q' : dev === 'kb2' ? '.' : 'A'; }
  name(dev, hands) { return dev === 'kb1' ? 'SPACE' : dev === 'kb2' ? 'ENTER' : dev === 'touch' ? hands ? 'HANDS' : 'USE' : 'RT'; }
  // menu-level edges: 'join' | 'back' | 'bot' | 'pause'
  pressed(dev, what) {
    if (KB[dev]) {
      if (what === 'join') return this.hit.has(KB[dev].fire);
      if (what === 'back') return dev === 'kb1' ? this.hit.has('Backspace') : this.hit.has('Delete');
      if (what === 'bot') return dev === 'kb1' && this.hit.has('KeyB');
      if (what === 'pause') return dev === 'kb1' && this.hit.has('Escape');
      return false;
    }
    if (dev === 'touch') return what === 'join' ? this.touch.tap : what === 'pause' ? this.touch.pause : false;
    const h = this.padHit[+dev.slice(3)];
    return !!h[{ join: 0, back: 1, bot: 3, pause: 9 }[what]];
  }
  anyPressed(what) { return this.devices().some(d => this.pressed(d, what)); }
  // the control struct sim.js reads, once a step: what it takes from `keep` it takes for good
  read(dev, out) {
    const held = this.keep[dev];
    out.mx = out.mz = out.ax = out.az = 0; out.fire = held.fire.read(); out.grab = held.grab.read(); out.hop = held.hop; held.hop = false;
    if (KB[dev]) {
      const k = KB[dev], d = this.down;
      out.mx = (d.has(k.right) ? 1 : 0) - (d.has(k.left) ? 1 : 0);
      out.mz = (d.has(k.down) ? 1 : 0) - (d.has(k.up) ? 1 : 0);
      out.aimMove = true; out.assist = 0.5;         // no aim stick: aim where you paddle, and get more help
      return out;
    }
    if (dev === 'touch') {
      const T = this.touch;
      out.mx = T.mx; out.mz = T.mz;
      out.aimMove = true; out.assist = 0.55;
      return out;
    }
    const i = +dev.slice(3), p = this.pads[i];
    if (!p) return out;
    out.mx = dz(p.axes[0] || 0); out.mz = dz(p.axes[1] || 0);
    out.ax = dz(p.axes[2] || 0); out.az = dz(p.axes[3] || 0);
    out.aimMove = true; out.assist = 0.24;
    return out;
  }
}
