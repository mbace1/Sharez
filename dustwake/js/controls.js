// controls.js — keys and mouse, a pad, or two thumbs, folded into one answer a step.
// Keys and pads come through the disk's lib/input.js, so the pad works like every
// other program here. The stick and the buttons on the glass are this file's.
//
//   read(dt)      what the player wants this step: move, jump, sneak, use, ...
//   look()        how far to turn the lens since the last picture: call once a frame

import { createInput } from '../../lib/input.js';
import { buzz } from '../../lib/phone.js';
import { clamp } from './util.js';
import { rumble } from '../../lib/rumble.js';

export function createControls(stage, opts) {
  const input = createInput({ deadzone: 0.16, keys: { up: ['KeyW'], down: ['KeyS'], left: ['KeyA'], right: ['KeyD'], a: ['Space'], b: ['ShiftLeft', 'ShiftRight'], x: ['KeyE'], y: ['KeyG'], lb: ['KeyQ'], rb: ['KeyR'], start: ['Escape', 'KeyP'], select: ['KeyV'], ls: ['KeyC'] } });
  const $ = (id) => document.getElementById(id), touch = $('touch'), zone = $('stickZone'), stick = $('stick'), knob = $('knob'), lookEl = $('look');
  const B = { fire: $('bFire'), jump: $('bJump'), use: $('bUse'), sneak: $('bSneak'), tnt: $('bTnt'), view: $('bView'), swap: $('bSwap'), far: $('bFar'), near: $('bNear'), tip: $('tip') };
  // a key can go down and up between two pictures: remember that it did
  const QUICK = { Space: 'jump', KeyE: 'use', KeyV: 'view', KeyR: 'reload', Escape: 'pause', KeyP: 'pause' };
  const held = {}, went = {}; let lx = 0, ly = 0, ts = { x: 0, y: 0 }, sneakOn = false, any = false, dev = opts.touch ? 'touch' : 'keyboard', wheel = 0, mL = false, mR = false, locked = false, ok = false, back = false, navX = 0, navY = 0;
  let dimmed = false; const arrows = new Set(); let nav0 = '', nearK = false, farK = false;

  // ── the stick: it centres where the thumb lands ──
  let sid = null, ox = 0, oy = 0; const Rr = () => stick.offsetWidth * 0.5;
  zone.addEventListener('pointerdown', (e) => { if (sid !== null) return; sid = e.pointerId; zone.setPointerCapture(sid); const r = zone.getBoundingClientRect(); ox = e.clientX; oy = e.clientY; stick.style.left = ox - r.left + 'px'; stick.style.top = oy - r.top + 'px'; stick.classList.add('on'); dev = 'touch'; any = true; e.preventDefault(); });
  zone.addEventListener('pointermove', (e) => { if (e.pointerId !== sid) return; let dx = e.clientX - ox, dy = e.clientY - oy; const m = Math.hypot(dx, dy), r = Rr(); if (m > r) { dx *= r / m; dy *= r / m; } knob.style.transform = `translate(${dx}px, ${dy}px)`; const k = Math.min(1, m / r), dz = 0.12; ts = k < dz ? { x: 0, y: 0 } : { x: dx / r * ((k - dz) / (1 - dz)) / k, y: dy / r * ((k - dz) / (1 - dz)) / k }; });
  const sEnd = (e) => { if (e.pointerId !== sid) return; sid = null; ts = { x: 0, y: 0 }; knob.style.transform = ''; stick.style.left = stick.style.top = ''; stick.classList.remove('on'); }; zone.addEventListener('pointerup', sEnd); zone.addEventListener('pointercancel', sEnd);

  // ── dragging: the open glass turns the lens, and so does a thumb that is holding a button ──
  function drag(el, down, up) { let id = null, x = 0, y = 0; el.addEventListener('pointerdown', (e) => { if (id !== null || (e.pointerType === 'mouse' && el === lookEl)) return; id = e.pointerId; el.setPointerCapture(id); x = e.clientX; y = e.clientY; if (e.pointerType !== 'mouse') dev = 'touch'; any = true; if (down) down(); e.preventDefault(); }); el.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; const k = opts.save.sens * 0.0052; lx += (e.clientX - x) * k; ly += (e.clientY - y) * k; x = e.clientX; y = e.clientY; }); const end = (e) => { if (e.pointerId !== id) return; id = null; if (up) up(); }; el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); }
  drag(lookEl);
  for (const [n, el] of Object.entries(B)) if (el) drag(el, () => { buzz(8); el.classList.add('on'); held[n] = true; went[n] = true; if (n === 'sneak') { sneakOn = !sneakOn; el.classList.toggle('lit', sneakOn); } }, () => { el.classList.remove('on'); held[n] = false; });

  // ── the mouse: locked to the picture while you play ──
  const lock = () => { if (opts.touch || locked || !stage.requestPointerLock) return; try { const p = stage.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch { /* not from here */ } };
  document.addEventListener('pointerlockchange', () => { const was = locked; locked = document.pointerLockElement === stage; if (locked) lockedAt = performance.now(); /* a lock the system takes straight back is not somebody leaving */ if (was && !locked && opts.onUnlock && performance.now() - lockedAt > 700) opts.onUnlock(); }); let lockedAt = 0;
  addEventListener('mousemove', (e) => { if (!locked) return; dev = 'keyboard'; const k = opts.save.sens * 0.0021; lx += e.movementX * k; ly += e.movementY * k; });
  addEventListener('mousedown', (e) => { if (!opts.playing()) return; if (!locked) { lock(); } if (e.target.closest && e.target.closest('button, .ov')) return; dev = 'keyboard'; if (e.button === 0) { mL = true; went.mL = true; } if (e.button === 2) { mR = true; went.mR = true; } });
  addEventListener('mouseup', (e) => { if (e.button === 0) mL = false; if (e.button === 2) mR = false; });
  stage.addEventListener('contextmenu', (e) => e.preventDefault()); stage.addEventListener('wheel', (e) => { wheel += e.deltaY; }, { passive: true });
  stage.addEventListener('pointerdown', (e) => { any = true; if (e.pointerType === 'touch') dev = 'touch'; });
  addEventListener('keydown', (e) => { if (/^Arrow/.test(e.code)) { arrows.add(e.code); e.preventDefault(); } if (e.repeat) return; dev = 'keyboard'; if (!/^(Shift|Control|Alt|Meta|Tab|F\d)/.test(e.code)) any = true; if (e.code === 'Enter' || e.code === 'Space') ok = true; if (e.code === 'Escape' || e.code === 'Backspace') back = true; if (e.code === 'ArrowLeft' || e.code === 'KeyA') navX = -1; if (e.code === 'ArrowRight' || e.code === 'KeyD') navX = 1; if (e.code === 'ArrowUp' || e.code === 'KeyW') navY = -1; if (e.code === 'ArrowDown' || e.code === 'KeyS') navY = 1; if (e.code === 'Digit1') went.d1 = true; if (e.code === 'Digit2') went.d2 = true; if (e.code === 'KeyF') went.torch = true; const w = QUICK[e.code]; if (w) went[w] = true; });
  addEventListener('keydown', (e) => { if (e.code === 'KeyZ') nearK = true; if (e.code === 'KeyX') farK = true; }); addEventListener('keyup', (e) => { arrows.delete(e.code); if (e.code === 'KeyZ') nearK = false; if (e.code === 'KeyX') farK = false; }); addEventListener('blur', () => { nearK = farK = false; arrows.clear(); mL = mR = false; });

  const out = {}; let rs = { x: 0, y: 0 }, hush = false;
  return {
    input, lock, unlock() { if (locked) document.exitPointerLock(); }, get locked() { return locked; },
    forced: '', get device() { return this.forced || dev; }, get thumb() { return this.device === 'touch'; },
    label(k) { if (this.forced === 'xr') return { use: 'GRIP', jump: 'A', fire: 'TRIGGER', tnt: 'LEFT TRIGGER', sneak: 'LEFT STICK', view: '', turn: 'X', swap: 'B', lift: 'TRIGGER' }[k]; if (dev === 'touch') return { use: 'GRAB', jump: 'JUMP', fire: 'THROW', tnt: 'TNT', sneak: 'SNEAK', view: 'VIEW', turn: 'TURN', swap: 'SWAP', lift: 'LIFT' }[k]; if (dev === 'pad') return { use: input.glyph('x'), jump: input.glyph('a'), fire: input.glyph('rt'), tnt: input.glyph('y'), sneak: input.glyph('b'), view: input.glyph('select'), turn: input.glyph('rb'), swap: input.glyph('lb'), lift: input.glyph('rt') }[k]; return { use: 'E', jump: 'SPACE', fire: 'LEFT MOUSE', tnt: 'G or RIGHT MOUSE', sneak: 'SHIFT', view: 'V', turn: 'R', swap: 'Q', lift: 'LEFT MOUSE' }[k]; },
    show(on) { touch.classList.toggle('hide', !on || this.device !== 'touch'); }, button(n) { return B[n]; }, /** a scene is on: no thumbs over it */ dim(on) { if (on !== dimmed) { dimmed = on; touch.classList.toggle('dim', on); } },
    quiet() { hush = true; sneakOn = false; if (B.sneak) B.sneak.classList.remove('lit'); for (const k in went) went[k] = false; mL = mR = false; },
    read(dt) {
      input.update(); if (input.device === 'pad' && (input.stick().x || input.stick().y || input.stick('right').x || input.stick('right').y || ['a', 'b', 'x', 'y', 'rt', 'lt', 'start', 'rb', 'lb'].some((b) => input.down(b)))) dev = 'pad';
      const s = input.stick(); out.mx = ts.x || s.x; out.my = ts.x || ts.y ? -ts.y : -s.y; rs = input.stick('right'); const pad = dev === 'pad';
      out.jump = input.pressed('a') || !!went.jump; out.jumpHeld = input.down('a') || !!held.jump; if (pad && input.pressed('b')) { sneakOn = !sneakOn; } if (input.pressed('ls') && !pad) sneakOn = !sneakOn; out.sneak = sneakOn || (!pad && input.down('b')); out.use = input.pressed('x') || !!went.use; out.useHeld = input.down('x') || !!held.use;
      out.fire = mL || !!held.fire || input.down('rt'); out.fired = !!went.mL || !!went.fire || (out.fire && !out.wasFire); out.wasFire = out.fire; out.tnt = mR || !!held.tnt || input.down('y') || input.down('lt'); out.view = input.pressed('select') || !!went.view || !!went.tip; out.reload = input.pressed('rb') || !!went.reload; out.torch = !!went.torch || input.pressed('up') && pad; out.pause = input.pressed('start') || !!went.pause; out.swap = input.pressed('lb') || !!went.d1 || !!went.d2 || !!went.swap; out.turn = out.reload || (out.tnt && !out.wasTnt); out.wasTnt = out.tnt; out.near = (held.near || nearK || (pad && input.down('down')) ? 1 : 0) - (held.far || farK || (pad && input.down('up')) ? 1 : 0); if (pad && opts.lifting && opts.lifting() && ['up', 'down', 'left', 'right'].some((b) => input.down(b)) && Math.max(Math.abs(out.mx), Math.abs(out.my)) > 0.69) { const g = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find((q) => q && q.connected), a = g ? g.axes : [0, 0]; if (Math.hypot(a[0], a[1]) < 0.3) out.mx = out.my = 0; /* the cross is pushing the load, not walking */ }
      if (hush) { if (out.fire || out.tnt || out.jumpHeld) { out.fire = out.fired = out.tnt = out.jump = false; } else hush = false; }
      const padOk = pad && input.pressed('a'), padBack = pad && input.pressed('b'); out.ok = ok || padOk || (pad && input.pressed('start')); out.back = back || padBack; out.any = any || ok || (pad && ['a', 'b', 'x', 'y', 'start'].some((b) => input.pressed(b)));
      const dir = (pad ? (input.down('left') || s.x < -0.6 ? 'l' : input.down('right') || s.x > 0.6 ? 'r' : input.down('up') || s.y < -0.6 ? 'u' : input.down('down') || s.y > 0.6 ? 'd' : '') : ''); if (dir && dir !== nav0) { if (dir === 'l') navX = -1; if (dir === 'r') navX = 1; if (dir === 'u') navY = -1; if (dir === 'd') navY = 1; } nav0 = dir; out.navX = navX; out.navY = navY; navX = navY = 0;
      out.wheel = wheel; wheel = 0; ok = back = any = false; for (const k in went) went[k] = false; out.device = dev; return out;
    },
    /** radians since last time: { x, y } */
    look(dt) { const k = opts.save.sens, ax = (arrows.has('ArrowRight') ? 1 : 0) - (arrows.has('ArrowLeft') ? 1 : 0), ay = (arrows.has('ArrowDown') ? 1 : 0) - (arrows.has('ArrowUp') ? 1 : 0), cv = (v) => v * Math.abs(v) * 0.6 + v * 0.4; const o = { x: lx + (cv(rs.x) * 3.1 * k + ax * 2.1) * dt, y: (ly + (cv(rs.y) * 2.1 * k + ay * 1.5) * dt) * (opts.save.invert ? -1 : 1) }; lx = ly = 0; o.used = !!(o.x || o.y); return o; },
    rumble(ms, a, b) { if (dev === 'touch') { if (opts.save.shake && a > 0.18) buzz(Math.round(8 + 34 * clamp(a, 0, 1))); } else rumble.play([[0, clamp(a, 0, 1), clamp(b, 0, 1), 34, 'flat'], [34, clamp(a, 0, 1), clamp(b, 0, 1) * 0.7, Math.max(40, ms), 'hit']]); },
  };
}
