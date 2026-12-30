// THE FIRST FLOAT (v52): a minute on flat water with one friend who does not fight back. One thing to do at a time, the
// thing itself and not a page about it, and it only goes on when you have done it. Rules only: main.js draws the card.
//   see(input, events) once a step. `at` is the row we are on, `n` how often it has changed, `done` when that was all
import { addCourse } from './river.js?v=56';
import { HOLD } from './scuffle.js?v=56';
import kellunta from './levels/kalja-kellunta.js?v=56';

/** key, what it says, what it says when you are in the water instead of on it. HANDS and HOP become the key in your hand */
export const ROWS = [
  { id: 'paddle', say: 'Paddle!', how: { glass: 'Drag on the left side', keys: 'PADDLE left and right' } },
  { id: 'hop', say: 'Hop!', how: 'Press HOP' },
  { id: 'grab', say: 'Grab your friend', how: 'Go close. Hold HANDS' },
  { id: 'shove', say: 'Tip them in!', how: 'Keep holding and pull away. Let go at TIPPY!' },
  { id: 'throw', say: 'Throw something', how: 'Tap HANDS' },
  { id: 'done', say: 'That’s all of it!', how: 'Now do it to somebody who minds' },
];
export const SWIM = { id: 'swim', say: 'Get back on!', how: 'Swim to a tube. Hold HANDS' };
const DT = 1 / 60, BY = 2.6, FAR = 6.5, DONE = 3;

let water = null;
/** flat, slow and with nothing in it: the start of Kalja Kellunta, as it would be on a Sunday */
export const pond = () => water ||= addCourse(kellunta.id, { GATES: [], WHIRLPOOLS: [], LEDGES: [], lines: [], wall: true, name: 'First Float', ...kellunta.course, level: { ...kellunta, pieces: null }, current: [1.5, 2.2], chop: [.04, .08], RAPIDS: [], TRAINS: [], HOLES: [], BOILS: [] });

export class Lesson {
  constructor(sim, me = 0, mate = 1) {
    this.sim = sim; this.me = me; this.mate = mate; this.i = 0; this.n = 0; this.t = 0; this.paddled = 0; this.done = false; this.over = false; this.swim = false;
    const m = sim.tubers[mate]; m.idle = true; for (const list of [sim.mines, sim.floats]) for (const o of list) o.alive = false; sim.crates.length = 0; sim.boss = null;
  }
  get at() { return this.swim ? SWIM : ROWS[this.i]; }
  _next(i = this.i + 1) { this.i = i; this.n++; this.t = 0; const S = this.sim, t = S.tubers[this.me];
    if (ROWS[i].id === 'throw') { S._give(t, 'balloon'); this._bring(5, 1); }
    if (ROWS[i].id === 'grab') this._bring(0, BY);
    if (ROWS[i].id === 'done') this.done = true; }
  /** the friend, back beside you: `ahead` metres down the river and `aside` to the side with more room */
  _bring(ahead, aside) {
    const S = this.sim, R = S.river, t = S.tubers[this.me], m = S.tubers[this.mate], p = t.rider.translation(), v = t.rider.linvel(), s = -p.z + ahead, u = p.x - R.cx(-p.z); if (m.grippedBy || t.grippedBy) return;
    S.teleport(m, R.cx(s) + u + (u > 0 ? -aside : aside), -s, { x: v.x, y: 0, z: v.z }); m.safeT = 0;
  }
  see(input, events) {
    if (this.over) return; const S = this.sim, { me, mate } = this, t = S.tubers[me], m = S.tubers[mate]; this.t += DT; if (S.phase !== 'run') return;
    m.stallT = t.stallT = 0;
    if (this.swim !== !t.seated) { this.swim = !t.seated; this.n++; }
    const saw = f => events.some(f), id = ROWS[this.i].id;
    if (id === 'done') { if (this.t > DONE) this.over = true; return; }
    if (saw(e => e.t === 'dunk' && e.id === mate) && (id === 'grab' || id === 'shove')) return this._next(4);        // however they did it
    if (!t.seated) return;
    if (id === 'paddle') { if (Math.hypot(input.mx, input.mz) > .4 && (this.paddled += DT) > 1.1) this._next(); }
    else if (id === 'hop') { if (input.hop) this._next(); }
    else if (id === 'grab') { if (t.grip?.other === m) return this._next(); this._near(); }
    else if (id === 'shove') { const g = t.grip;
      // flat water tips nobody: a proper pull does it here, and your arms last until you have seen it
      if (g) { g.age = Math.min(g.age, HOLD.longest - .5); if (g.brace >= HOLD.wound && g.age >= HOLD.quick) { m.tippy = HOLD.full; m.risky = true; } }
      if (!t.grip && this.t > .4 && !m.tippy && m.seated && (this.loose = (this.loose || 0) + DT) > 1.2) { this.loose = 0; this._next(2); } else if (t.grip) this.loose = 0; }
    else if (id === 'throw') { if (saw(e => e.t === 'throw' && e.id === me)) return this._next(); if (!t.item) S._give(t, 'balloon'); }
  }
  // the river has a mind of its own, and the lesson is not about catching up
  _near() { const a = this.sim.tubers[this.me].rider.translation(), m = this.sim.tubers[this.mate], b = m.rider.translation(); if (!m.seated ? this.t > 3 : Math.hypot(a.x - b.x, a.z - b.z) > FAR) { this.t = 0; this._bring(0, BY); } }
}
