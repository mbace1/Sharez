// THE FIRST THREE THINGS: paddle, hands, hop, with the keys of whatever is being held. Each goes when it has been
// done once, and none of it ever comes back in this browser. One player only: a couch has somebody to ask.
const KEYS = { kb1: ['W A S D', 'SPACE', 'Q'], kb2: ['↑ ← ↓ →', 'ENTER', '.'], pad: ['L STICK', 'RT', 'A'] }, KEY = 'tooberz:knows';
const WHAT = [['paddle', 'Paddle'], ['hands', 'Hold to grab, tap to use'], ['hop', 'Hop, best as a wave throws you up']], CLEAR = .9;       // s one stays, ticked off

export class Coach {
  constructor(root) { this.root = root; this.on = false; this.knows = new Set(); try { for (const k of (localStorage.getItem(KEY) || '').split(' ')) if (k) this.knows.add(k); } catch { /* every time, then */ } }
  /** a race: whose hands, or null when there is more than one of them */
  begin(dev) {
    this.rows = null; this.held = 0; this.left = WHAT.map(() => 0); this.dev = dev; this.touch = dev === 'touch'; this.on = !!dev && WHAT.some(([k]) => !this.knows.has(k)) && !(this.touch && this.knows.has('paddle'));
    this.root.hidden = !this.on; if (!this.on) { this.root.textContent = ''; return; }
    // the buttons on the glass say what they are; the stick is the one thing there that nobody can see
    if (this.touch) this.root.innerHTML = '<div data-k="paddle"><b class="ring"><i></i></b><span>Drag here to paddle</span></div>';
    else { const K = KEYS[dev] || KEYS.pad; this.root.innerHTML = WHAT.map(([k, say], i) => this.knows.has(k) ? '' : `<div data-k="${k}"><b>${K[i].split(' ').map(c => dev[0] === 'k' ? `<kbd>${c}</kbd>` : c).join(' ')}</b><span>${say}</span></div>`).join(''); }
    this.root.classList.toggle('glass', this.touch); this.rows = [...this.root.children];
  }
  /** what they just did with it: `inp` is the hand's, once a step */
  see(inp, dt, running) {
    if (!this.on) return; const did = { paddle: Math.hypot(inp.mx, inp.mz) > .4, hands: running && inp.fire, hop: running && inp.hop }; let up = 0;
    for (const e of this.rows) { const k = e.dataset.k, i = WHAT.findIndex(w => w[0] === k);
      if (k === 'paddle' && did.paddle && running && (this.held += dt) < .6) did.paddle = false;
      if (did[k] && !this.left[i] && (k !== 'paddle' || running)) { this.left[i] = CLEAR; e.classList.add('did'); this.knows.add(k); try { localStorage.setItem(KEY, [...this.knows].join(' ')); } catch { /* until the tab closes */ } }
      else if (this.left[i] > 0 && (this.left[i] -= dt) <= 0) { this.left[i] = -1; e.hidden = true; }
      if (!e.hidden) up++; }
    if (!up) { this.on = false; this.root.hidden = true; }
  }
  /** they have been shown everything, or say so */
  all() { for (const k of ['paddle', 'hands', 'hop', 'float']) this.knows.add(k); try { localStorage.setItem(KEY, [...this.knows].join(' ')); } catch { /* until the tab closes */ } }
  end() { this.on = false; this.root.hidden = true; }
}
