// The way home — one line in a game's index.html and it gets a button back to
// the launcher:
//
//   <script type="module" src="../hub/shell.js"></script>
//
// Toko Drop 2.0 already asks for `../hub/shell.js` when it stands in a
// `/toko-drop-2/` folder (it was built for an arcade with this same seam), so
// the copy needed no edit: this file is what answers.
//
// A ◄ SHAREZ button top-left (class `arcade-home`, 44px tall — the game moves
// its score box down for exactly that class) and a HOLD on a pad's Start or
// Back: 750 ms, the button filling as it goes, because Start is the pause
// button in half these games and a plain press would steal it.
//
// On a narrow upright phone it says ◄ SHAREZ for four seconds and then folds to
// the arrow alone, 44 × 44: a third of the screen's width is where a game's score goes.
//
// It navigates on pointerup AND touchend, never on click: games that
// preventDefault every touch kill the synthesised click, and one that cancels
// touchstart in the capture phase cancels the pointer stream too. touchend
// survives both. Nothing else is listened to outside the button.

const HOME = new URL('../', location.href).href;
const HOLD_MS = 750;

const style = document.createElement('style');
style.textContent = `
.arcade-home {
  position: fixed; top: max(10px, env(safe-area-inset-top)); left: max(10px, env(safe-area-inset-left));
  z-index: 2147483000; box-sizing: border-box; display: inline-flex; align-items: center; gap: 8px;
  min-height: 44px; padding: 8px 12px; overflow: hidden;
  font: 20px/1 'VT323', 'Lucida Console', ui-monospace, monospace; letter-spacing: .08em;
  color: #55ffff; background: rgba(0, 0, 0, .7); text-decoration: none;
  border: 3px double #55ffff; opacity: .5; transition: opacity .15s;
  -webkit-tap-highlight-color: transparent; touch-action: manipulation;
}
.arcade-home:hover, .arcade-home:focus-visible { opacity: 1; color: #fff; outline: none; border-color: #ff55ff; }
.arcade-home .fill { position: absolute; inset: 0 auto 0 0; width: 0%; background: #ff55ff; opacity: .55; }
.arcade-home span { position: relative; white-space: nowrap; }
.arcade-home .word { display: inline-block; max-width: 7em; overflow: hidden; vertical-align: bottom; transition: max-width .35s; }
@media (max-width: 520px) and (orientation: portrait) {
  .arcade-home.folded { min-width: 44px; justify-content: center; padding: 8px 0; } .arcade-home.folded .word { max-width: 0; }
}
@media (prefers-reduced-motion: reduce) { .arcade-home .word { transition: none; } }
`;
document.head.appendChild(style);

const a = document.createElement('a');
a.className = 'arcade-home';
a.href = HOME;
a.setAttribute('aria-label', 'Back to SHAREZ');
a.innerHTML = '<i class="fill"></i><span>◄<span class="word">&nbsp;SHAREZ</span></span>';
const fill = a.querySelector('.fill');

let gone = false;
const go = (e) => { if (e) { e.preventDefault(); e.stopPropagation(); } if (!gone) { gone = true; location.href = HOME; } };
a.addEventListener('pointerup', go);
a.addEventListener('touchend', go, { passive: false });
a.addEventListener('click', go);
a.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') go(e); });

const mount = () => document.body.appendChild(a);
setTimeout(() => a.classList.add('folded'), 4000);
if (document.body) mount(); else addEventListener('DOMContentLoaded', mount);

// the pad: hold Start (9) or Back (8)
let held = 0;
function poll(t) {
  const pad = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(Boolean);
  const down = pad && (pad.buttons[9]?.pressed || pad.buttons[8]?.pressed);
  if (down) {
    if (!held) held = t;
    const k = Math.min(1, (t - held) / HOLD_MS);
    fill.style.width = `${k * 100}%`;
    a.style.opacity = '1';
    if (k >= 1) go();
  } else if (held) {
    held = 0; fill.style.width = '0%'; a.style.opacity = '';
  }
  requestAnimationFrame(poll);
}
addEventListener('gamepadconnected', () => requestAnimationFrame(poll), { once: true });
