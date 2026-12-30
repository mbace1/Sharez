// BEAT (v51): which of a phone's pictures are worth drawing. The river moves sixty times a second, so a 120 Hz glass
// showed every one of them twice, for twice the battery and a hot phone that then has to slow down. Every second one is
// left out. A paused race is a still picture and the ball turns slowly by itself: neither needs sixty either.
// Pure arithmetic: draw(now, what, touched) says whether to. Nothing pressed is lost, main.js keeps it for the next one.
export const BEAT = { fast: 10.5, look: 24, still: 60, idle: 31, after: 5000 };
export class Beat {
  constructor(phone) { this.phone = phone; this.at = -1e9; this.was = 0; this.gaps = []; this.fast = false; this.odd = false; this.used = 0; }
  /** what: 'race', 'still' (nothing moves) or 'ball' */
  draw(now, what = 'race', touched = false) {
    if (!this.phone) return true;
    const gap = now - this.was; this.was = now; if (touched) this.used = now;
    if (gap > 0 && gap < 100) { this.gaps.push(gap); if (this.gaps.length === BEAT.look) { this.fast = this.gaps.sort((a, b) => a - b)[BEAT.look >> 1] < BEAT.fast; this.gaps = []; } }
    if (touched) { this.at = now; this.slow = false; return true; }
    const least = what === 'still' ? BEAT.still : what === 'ball' && now - this.used > BEAT.after ? BEAT.idle : 0;
    if (least ? now - this.at < least : this.fast && (this.odd = !this.odd)) return false;
    this.slow = !!least; this.at = now; return true;      // slow: on purpose, and nobody is to think the phone cannot keep up
  }
}
