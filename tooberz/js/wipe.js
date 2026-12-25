// THE WIPE: from the ball into the river and back. A swim ring closes round the place you are going to, the
// name of it stands there while the river is built behind, and it opens again on the water.
//
//   wipe.shut({ x, y, title, tip })   closes in on x, y (pixels)      wipe.open()   and out again
//   wipe.tick(dt)                     once a picture                  wipe.shutNow  nothing of the picture is left
import { ring } from './logo.js?v=25';

const IN = .62, OUT = .55;                       // seconds
const HOLE = 21 / 60;                            // of half the drawing: where the ring's hole ends
const RING = (() => { const r = ring(37, 32, '#ff4f9a', '#fff8ec', 4, .4); return `<svg viewBox="-60 -60 120 120" aria-hidden="true">${r.back(10)}${r.front}</svg>`; })();

export class Wipe {
  constructor() {
    this.k = 0; this.to = 0; this.still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const el = this.el = document.createElement('div'); el.id = 'wipe'; el.hidden = true;
    el.innerHTML = `<div class="w-ink"></div><div class="w-ring">${RING}</div><div class="w-card" role="status"><i>${RING}</i><b></b><p></p></div>`;
    document.body.append(el); this.ink = el.children[0]; this.tube = el.children[1]; this.card = el.children[2];
  }
  get busy() { return this.k > 0 || this.to > 0; }
  get shutNow() { return this.to === 1 && this.k === 1; }
  shut({ x = innerWidth / 2, y = innerHeight / 2, title = '', tip = '' } = {}) { this.x = x; this.y = y; this.to = 1; this.card.children[1].textContent = title; this.card.children[2].textContent = tip; if (this.still) this.k = 1; this._draw(); }
  open() { this.to = 0; this.x = innerWidth / 2; this.y = innerHeight / 2; this._draw(); }
  clear() { this.k = this.to = 0; this._draw(); }
  tick(dt) { if (this.k === this.to) return; const d = Math.min(.05, dt); this.k = this.to ? Math.min(1, this.k + d / IN) : Math.max(0, this.k - (this.still ? d / .2 : d / OUT)); this._draw(); }
  _draw() {
    const { el, k, to, x, y, still } = this; el.hidden = !this.busy; if (el.hidden) return;
    const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)), e = to ? 1 - (1 - k) ** 2 : k * k * (3 - 2 * k), r = still ? 0 : far * 1.02 * (1 - e), size = 2 * r / HOLE;
    el.classList.toggle('shut', k > .92); this.ink.style.opacity = still && !to ? k : 1;
    const m = `radial-gradient(circle at ${x}px ${y}px, transparent ${Math.max(0, r - 1)}px, #000 ${r}px)`; this.ink.style.webkitMaskImage = m; this.ink.style.maskImage = r > 0 ? m : 'none'; if (!(r > 0)) this.ink.style.webkitMaskImage = 'none';
    this.tube.style.width = this.tube.style.height = size + 'px'; this.tube.style.transform = `translate(${x - size / 2}px, ${y - size / 2}px) rotate(${(e * 80).toFixed(1)}deg)`; this.tube.hidden = !(r > 2);
  }
}
