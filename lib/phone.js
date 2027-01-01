// lib/phone.js — what a game needs to feel at home on an upright phone.
//
//   import { touch, goFull, keepAwake, buzz, createPacer } from '../lib/phone.js';
//
//   startButton.addEventListener('click', () => { goFull(); keepAwake(true); start(); });
//   buzz(12);                                  // a short tick under the thumb
//
//   const pacer = createPacer({ name: 'mygame', onScale: (s) => resize(s) });
//   function frame(now) { requestAnimationFrame(frame); if (!pacer.due(now)) return; … }
//
// UPRIGHT MEANS 9:16 TO 9:21. A Pixel 10 Pro is about 410 × 914 in CSS pixels
// (3.1 device pixels to one), 9:20 with the whole screen and near 9:17 under
// Chrome's address bar. Fill whatever height there is; keep what matters inside
// the middle 9:16, and keep buttons clear of env(safe-area-inset-*), because the
// camera is a hole in the top of the picture. The page needs
// <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">.
//
// Everything here does nothing on a desk, and nothing where the browser lacks it.

const nav = navigator, has = (q) => matchMedia(q).matches;
const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } };

/** the first pointer is a finger */
export const touch = has('(pointer: coarse)');
/** opened from the home screen: there are no browser bars to hide */
export const installed = has('(display-mode: fullscreen)') || has('(display-mode: standalone)') || nav.standalone === true;

// ── the whole screen ──
// Call from a click, pointerup or touchend: a browser refuses it anywhere else.
// Somebody who leaves full screen meant to, so it is not asked for again in this tab.
let ours = false;
export function goFull() {
  const el = document.documentElement;
  if (!touch || installed || document.fullscreenElement || !el.requestFullscreen) return false;
  try { if (sessionStorage.getItem('sharezNoFull')) return false; } catch { /* private mode */ }
  try { const p = el.requestFullscreen({ navigationUI: 'hide' }); if (p && p.then) p.then(() => { ours = true; }, () => {}); return true; } catch { return false; }
}
document.addEventListener('fullscreenchange', () => {
  if (document.fullscreenElement || !ours) return;
  // leaving the page also leaves full screen, and that is not a "no": by then this never runs
  setTimeout(() => { if (ours && !document.hidden && !document.fullscreenElement) { ours = false; try { sessionStorage.setItem('sharezNoFull', '1'); } catch { /* private mode */ } } }, 400);
});
addEventListener('pagehide', () => { ours = false; });

// ── the screen stays lit while you play ──
let want = false, lock = null;
async function light() { if (!want || lock || document.hidden || !nav.wakeLock) return; try { lock = await nav.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); if (!want) lock.release(); } catch { lock = null; } }
export function keepAwake(on = true) { want = on; if (on) light(); else if (lock) lock.release().catch(() => {}); }
document.addEventListener('visibilitychange', light);

// ── a tick under the thumb ──
// Milliseconds, or a pattern [on, off, on]. Off for good with buzz.off = true.
let quiet = read('sharezBuzz') === '0';
export function buzz(ms = 10) { if (touch && !quiet && nav.vibrate) try { nav.vibrate(ms); } catch { /* not allowed yet */ } }
Object.defineProperty(buzz, 'off', { get: () => quiet, set: (v) => { quiet = !!v; write('sharezBuzz', v ? '0' : '1'); } });

// ── a steady picture ──
// A phone's screen can run at 120 and a 3D game on it mostly cannot: half the
// frames then arrive late, the picture judders and the phone gets hot. So on a
// phone every other frame is skipped on purpose (hz: 60), and if 60 is still too
// much the game is told to draw fewer pixels. What worked is remembered per game,
// so the second visit starts where the first one settled.
//
//   due(now)   call first in every animation frame; false = skip this one
//   onScale(s) draw the picture at s (min … 1) of its full sharpness
//   fps, scale what is happening now, for a pause menu
//   prove      a smaller picture that is no faster was not the trouble (a tablet on low power
//              draws 30 frames whatever you do): the sharpness comes back, and is left alone a minute,
//              then two, then four
export function createPacer({ name = '', hz = touch ? 60 : 0, min = 0.5, start = 1, prove = false, onScale = () => {} } = {}) {
  const key = name && touch ? `sharezScale:${name}` : '', step = hz ? 1000 / hz : 0, late = hz ? step * 1.22 : 24, fine = hz ? step * 1.06 : 13;
  let scale = Math.min(1, Math.max(min, +(key && read(key)) || start)), next = 0, last = 0, avg = step || 16, seen = 0, good = 0, roof = 1, roofT = 0, tried = null, excuse = 0, grace = 60000;
  const set = (s, now) => { scale = s; seen = good = 0; if (key) write(key, s.toFixed(3)); onScale(s, now); };
  return {
    get scale() { return scale; }, get fps() { return Math.round(1000 / avg); },
    due(now) {
      if (step) { if (now < next - 2.5 && next - now < 100) return false; next = now - next > step ? now + step : next + step; }
      const ms = now - last; last = now; if (ms > 200 || ms <= 0 || document.hidden) return true;      // a tab coming back is not a slow frame
      avg += (ms - avg) * 0.04; if (++seen < 90) return true;
      if (avg <= late) tried = null;
      if (prove && avg > late && now < excuse) return true;
      if (prove && avg > late && tried && avg > tried.avg * 0.94) { const s = tried.from; tried = null; excuse = now + grace; grace *= 2; roof = 1; set(s, now); return true; }
      if (avg > late && scale > min) { if (!tried) tried = { from: scale, avg }; else tried.avg = avg; roof = scale * 0.96; roofT = now; set(Math.max(min, scale * 0.86), now); }
      else if (avg < fine && scale < 1) { if (now - roofT > 60000) roof = 1; if (++good > 600 && scale * 1.1 <= roof) set(Math.min(1, scale * 1.1), now); }
      else good = 0;
      return true;
    },
  };
}
