// THE BALL, ON ITS WAY AND ON THE SCREEN. globe-scene.js makes it; this blows it up without holding up the
// page, keeps it going on a machine that is slow, and lets go of it. The menus (front.js) stand in front of
// it, and Hop is the three seconds between two stops of a World Tour.
import { makeGlobe, ORDER } from './globe-scene.js?v=53';
export { ORDER };

const HOP = 3.3;                                      // seconds, from one stop of the tour to the next
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export class Ball {
  /** cast: who is in, by their number in CREW · ready(g): it is there, and has not been drawn yet */
  constructor(view, { cast, ready = () => {} }) {
    this.view = view; this.g = null; this.failed = null; this.shown = 0; this.still = calm();
    const breathe = async () => { await new Promise(r => setTimeout(r)); if (this.closed) throw Error('the ball was let go'); };
    makeGlobe(view, { still: this.still, cast, breathe }).then(g => { if (this.closed) return g.dispose(); this.g = g; ready(g); g.tick(0); }).catch(e => { if (!this.closed) this.failed = e; });
  }
  /** where a river is in the ball's own order */
  static of(id) { return Math.max(0, ORDER.findIndex(o => o.id === id)); }
  frame(dt) {
    const { g } = this; if (!g) return;
    g.tick(Math.min(.05, dt)); if (dt > .05) for (let left = Math.min(.25, dt) - .05; left > 0; left -= .05) g.tick(Math.min(.05, left));      // a slow machine sees fewer pictures of the same journey
    g.render(this.shown > 4 && !this.view.unhurried ? dt * 1000 : 0); this.shown++;
  }
  close() { if (this.closed) return; this.closed = true; this.g?.dispose(); this.g = null; }
}

export class Hop {
  /** from, to: the ids of two rivers · small: the line over the name · name: of the one you are going to */
  constructor({ view, from, to, small, name, cast, say = () => {} }) {
    this.to = to; this.say = say; this.left = HOP; this.late = 0; this.gone = false;
    // two lines over the ball. style.css has the look of them
    const root = this.root = document.createElement('section'), a = document.createElement('small'), b = document.createElement('b'); root.id = 'hop'; root.setAttribute('aria-label', 'On the way to the next river'); a.textContent = small; b.textContent = name; b.className = 'inked'; root.append(a, b); document.body.append(root);
    this.ball = new Ball(view, { cast, ready: g => { g.seat('where'); g.go(Ball.of(from), { snap: true }); g.state.wide = g.state.wideTo = 0; } });
  }
  get g() { return this.ball.g; }
  get failed() { return this.ball.failed; }
  /** once a picture. any: somebody is in a hurry. What came of it: '' | 'done' | 'failed' */
  frame(dt, any) {
    const { ball } = this; if (ball.failed) return 'failed'; if (any) return 'done';
    if (!ball.g) return (this.late += dt) > 6 ? 'done' : '';      // nobody waits long for a picture of a trip
    if (ball.shown > 2 && !this.gone) { this.gone = true; ball.g.go(Ball.of(this.to), { dir: 1 }); this.say('step'); }
    ball.frame(dt); if (ball.shown === 2) this.root.classList.add('up');
    return this.gone && (this.left -= dt) <= 0 ? 'done' : '';
  }
  close() { this.root.remove(); this.ball.close(); }
}
