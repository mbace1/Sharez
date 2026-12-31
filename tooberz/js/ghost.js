// YOUR GHOST (v56): the quickest you have been down a river, going down it again beside you. It is a run written
// down six times a second and played back; it has no body, nobody can touch it and it touches nobody. Kept in this
// browser and nowhere else, one for each river at each speed of water, and one for today's Daily Rush.
// Pure: no three.js, no clock of its own. ghost-view.js draws it, level-lite.js does for the flat drawing.
import { ball, box, cyl } from './parts.js?v=60';

export const RATE = 6, LONGEST = 300;                          // times a second; and the longest run worth keeping, in seconds
const KEY = 'tooberz:ghost:', cm = v => Math.round(v * 100), kept = new Map();
export const nameOf = (river, water, day = '') => river + ':' + water + (day && ':' + day);

/** a run being written down: how far, how far across, and how high over the water */
export class Taking {
  constructor() { this.p = []; }
  see(sim, t) {
    if (sim.time <= 0 || t.finished || this.p.length > LONGEST * RATE * 3) return;
    while (this.p.length / 3 <= sim.time * RATE) { const q = t.rider.translation(); this.p.push(cm(-q.z), cm(q.x - sim.river.cx(-q.z)), cm(q.y - sim.water.height(q.x, q.z))); }
  }
  done(time, river) { return { time, long: river.LENGTH, p: this.p }; }
}
const good = (g, river) => !!g && g.time > 0 && g.time <= LONGEST && g.long === river.LENGTH && Array.isArray(g.p) && g.p.length > 9 && g.p.length % 3 === 0 && g.p.length <= (LONGEST * RATE + 2) * 3 && g.p.every(Number.isFinite);
/** the one kept under that name, or null */
export function recall(name, river) {
  if (!kept.has(name)) { let g = null; try { g = JSON.parse(localStorage.getItem(KEY + name)); } catch { /* none, then */ } kept.set(name, g); }
  const g = kept.get(name); return good(g, river) ? g : null;
}
/** kept only if it is the quickest there has been */
export function keep(name, run, river) {
  const was = recall(name, river); if (!good(run, river) || was && was.time <= run.time) return false;
  kept.set(name, run);
  try {
    // yesterday's Daily Rush is no use to anybody
    const day = name.match(/^(.*:)\d{4}-\d\d-\d\d$/); if (day) for (const k of Object.keys(localStorage)) if (k.startsWith(KEY + day[1]) && k !== KEY + name) localStorage.removeItem(k);
    localStorage.setItem(KEY + name, JSON.stringify(run));
  } catch { /* until the tab closes */ }
  return true;
}
const curve = (a, b, c, d, f) => b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));      // through every point, without corners
/** where it was, t seconds in: { s, u, h }, in metres */
export function where(run, t) {
  const n = run.p.length / 3, k = Math.max(0, Math.min(n - 1, t * RATE)), i = Math.min(n - 2, Math.floor(k)), f = k - i, at = (j, o) => run.p[Math.max(0, Math.min(n - 1, j)) * 3 + o], v = o => curve(at(i - 1, o), at(i, o), at(i + 1, o), at(i + 2, o), f) / 100;
  return { s: v(0), u: v(1), h: v(2) };
}
/** how many seconds in it first got that far */
export function when(run, s) {
  const n = run.p.length / 3, S = s * 100; if (S <= run.p[0]) return 0;
  for (let i = 1; i < n; i++) if (run.p[i * 3] >= S) { const a = run.p[i * 3 - 3], b = run.p[i * 3]; return (i - 1 + (b > a ? (S - a) / (b - a) : 1)) / RATE; }
  return run.time;
}
/** an old bed sheet with two holes in it, in a swim ring, for the flat drawing. It looks toward +z */
export const parts = [box(0, 0, 0, .95, .16, .95, '#cfe6ff'), cyl(0, .55, 0, .42, .5, .42, '#eef6ff', { top: .8 }), ball(0, 1.1, 0, .38, .38, .38, '#ffffff'), box(-.14, 1.14, .36, .06, .1, .05, '#2b2145'), box(.14, 1.14, .36, .06, .1, .05, '#2b2145')];
