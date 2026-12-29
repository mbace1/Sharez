// EASE (v35): a computer or a phone that cannot keep up gets a plainer picture by itself, a step at a time, before
// anybody has to look for an option. For one lens; two or more people have panes.js. Pure arithmetic: tick(ms) is
// told how long each picture took and says when the level has changed; the view does what the level asks.
//
// Turning the finishing passes off makes every shader in the scene over again, which is a freeze, so that step (`next`)
// is never taken in a race: a computer that needed the whole ladder starts its next race with it.
//
// The rules: judge the middle frame of a second and a half, never one hiccup. A step has to PAY, a tenth off the
// frame, or the next is tried on top of it. If the whole ladder does not help, the frames were never ours to begin
// with (a screen or a battery saver that shows thirty pictures a second): everything goes back and it is left alone.
export const LADDER = {
  desk: [{ res: 1, fine: 1, post: 1 }, { res: 1, fine: 0, post: 1 }, { res: .8, fine: 0, post: 1 }, { res: .66, fine: 0, post: 1 }, { res: .5, fine: 0, post: 1 }, { res: .5, fine: 0, post: 0, next: 1 }],
  phone: [{ res: 1, fine: 0, post: 0 }, { res: .85, fine: 0, post: 0 }, { res: .7, fine: 0, post: 0 }, { res: .58, fine: 0, post: 0 }],
};
const SLOW = 23, LOOK = 1.5, SETTLE = .7;          // under about 43 pictures a second is slow
const middle = a => a.slice().sort((x, y) => x - y)[a.length >> 1];

export class Ease {
  constructor(phone) { this.steps = LADDER[phone ? 'phone' : 'desk']; this.level = 0; this.done = false; this.last = this.steps.findIndex(s => s.next) - 1; if (this.last < 0) this.last = this.steps.length - 1; this.begin(); }
  get now() { return this.steps[this.level]; }
  /** a new race: a minute that was bad for some other reason is forgiven, once */
  begin() {
    let moved = false;
    this.trial = null;
    if (this.owed) { this.owed = false; this.level = this.steps.length - 1; moved = true; }
    else if (this.level && this.smooth > 20 && !this.forgiven) { this.level--; this.forgiven = moved = true; }
    this.took = []; this.t = 0; this.wait = SETTLE; this.smooth = 0; return moved;
  }
  /** how long the last picture took, in ms. True when `now` is something else than it was */
  tick(ms) {
    if (this.done || ms > 400) return false;                           // a hidden tab is not a slow machine
    ms = Math.min(ms, 250); if (this.wait > 0) { this.wait -= ms / 1000; return false; }
    this.took.push(ms); this.t += ms / 1000; if (this.t < LOOK) return false;
    const was = middle(this.took), T = this.trial; this.took = []; this.t = 0;
    if (T) {
      if (was <= T.was * .9) { this.trial = null; if (was <= SLOW) { this.smooth += LOOK; return false; } return this._down(was, this.level); }
      if (this.level < this.last) return this._down(T.was, T.from);
      this.level = T.from; this.trial = null; this.done = true; return true;
    }
    if (was <= SLOW) { this.smooth += LOOK; return false; }
    this.smooth = 0; return this._down(was, this.level);
  }
  _down(was, from) { if (this.level >= this.last) { this.done = true; this.owed = this.last < this.steps.length - 1; return false; } this.trial = { was, from }; this.level++; this.wait = SETTLE; return true; }
}
