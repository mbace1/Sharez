// FLOAT NIGHT (v44): five sprints down the last stretch of five rivers, each with one thing changed and the last one
// worth double. A minute a round, points for every place. The stretch is the river itself with the start moved down it, so
// the finish, the crowd and everything on the way are the ones that river has always had. The rules are here, and hang
// off the sim as sim.night: nothing outside a Float Night can have one.
import { DT } from './sim.js?v=60';
import { WHITEWATER } from './river.js?v=60';
// where each sprint starts: wide quiet water, 220 to 300 m from home (test/night.mjs)
export const FROM = { 'kalja-kellunta': 306, 'dinosaur-valley': 300, 'the-nile': 340, 'vang-vieng': 402, 'west-coast': 372, 'flooded-town': 358, venice: 372, 'the-big-falls': 392 };
export const TWISTS = {
  paddle: { name: 'Paddle Fight', tag: 'Paddles', say: 'Everybody gets a paddle. It never runs out.', kind: 'paddle' },
  homing: { name: 'Duck Storm', tag: 'Ducks', say: 'Nothing but homing ducks.', kind: 'homing' },
  balloon: { name: 'Balloon Fight', tag: 'Balloons', say: 'Water balloons for everybody, all the way.', kind: 'balloon' },
  fizz: { name: 'Rocket Race', tag: 'Rockets', say: 'Everybody gets fizz rockets. Hold on tight.', kind: 'fizz' },
  waves: { name: 'Wave After Wave', tag: 'Waves', say: 'The big one, over and over. Surf it.', waves: true },
  dunks: { name: 'Dunk Derby', tag: 'Dunks', say: 'One more point for everybody you put in.', dunks: true },
  mama: { name: 'Mama Duck', tag: 'Mama', say: 'She is furious. Ram her when she is dizzy.', boss: true },
  final: { name: 'Double Points', tag: 'x2', say: 'Last round. Everything counts twice.', twice: true },
};
export const NIGHT = { rounds: 5, first: 1, again: 1.1 };       // s after GO that everybody has one, and before the next
const LEGS = new Map();
/** the last stretch of a river, for a sprint: the same one every time it is asked for */
export function leg(river) { if (!FROM[river.id]) return river; if (!LEGS.has(river)) LEGS.set(river, Object.freeze({ ...river, START_S: FROM[river.id], sprint: true })); return LEGS.get(river); }
/** tonight's five: no river twice, no twist twice, the double one last */
export function tonight(rivers, seed) {
  const r = WHITEWATER.mulberry(seed * 613 + 41), mix = l => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [l[i], l[j]] = [l[j], l[i]]; } return l; };
  const where = mix(rivers), what = mix(Object.keys(TWISTS).filter(k => k !== 'final')).slice(0, NIGHT.rounds - 1).concat('final');
  return what.map((id, i) => ({ river: leg(where[i % where.length]), twist: id, label: TWISTS[id].tag }));
}
/** what a round is worth to somebody */
export const worth = (id, points, t) => { const w = TWISTS[id]; return points * (w?.twice ? 2 : 1) + (w?.dunks ? t.stats.dunks : 0); };
export class Night {
  constructor(sim, id) { this.sim = sim; this.id = id; this.rule = TWISTS[id]; this.kind = this.rule.kind || null; this.empty = sim.tubers.map(() => NIGHT.again); if (sim.water.bore) sim.water.bore.often = !!this.rule.waves; }
  step() {
    const { sim, kind } = this; if (!kind || sim.time < NIGHT.first) return;
    for (const t of sim.tubers) { if (t.item || t.finished || !t.seated || t.bubbleT > 0 || !sim._swaps(t)) { this.empty[t.id] = 0; continue; } if ((this.empty[t.id] += DT) >= NIGHT.again || sim.time < NIGHT.first + DT) { this.empty[t.id] = 0; sim._give(t, kind); } }
  }
}
