// THE WORLD TOUR — every course there is, in one list. The lobby, the three speeds, the cup and the
// globe all read this, so a new level is a file in levels/ and one line here. `noArch: [[from, to]]` in a level
// keeps the arches of Last one afloat off a stretch: a tram line, a tree you ride through, a fall.
import { CLASSIC, DAM_BREAK, WHITEWATER, addCourse } from './river.js?v=52';
import kellunta from './levels/kalja-kellunta.js?v=52';
import dinosaurs from './levels/dinosaur-valley.js?v=52';
import nile from './levels/the-nile.js?v=52';
import vangVieng from './levels/vang-vieng.js?v=52';
import westCoast from './levels/west-coast.js?v=52';
import floodedTown from './levels/flooded-town.js?v=52';
import venice from './levels/venice.js?v=52';
import bigFalls from './levels/the-big-falls.js?v=52';

const made = L => Object.assign(L, { river: addCourse(L.id, { GATES: [], WHIRLPOOLS: [], LEDGES: [], BOILS: [], HOLES: [], lines: [], wall: true, name: L.name, ...L.course, level: L }) });
/** The eight, in the order you travel them. */
export const TOUR = [kellunta, dinosaurs, nile, vangVieng, westCoast, floodedTown, venice, bigFalls].map(made);
/** Everything you can race on: { id, name, short, brief, river }. */
export const COURSES = [
  { id: 'canyon', name: 'Whitewater Canyon', short: 'Canyon', river: WHITEWATER, brief: 'Whitewater between rock walls. When a wave tips you, lean at the HIGH side.' },
  { id: 'classic', name: 'Original River', short: 'Original', river: CLASSIC, brief: '1–4 players · Fizzy Grandes, warm water, questionable steering.' },
  { id: 'dam-break', name: 'Dam Break', short: 'Dam Break', river: DAM_BREAK, brief: 'Two spillways. Ride green on the right, or take the left bypass.' },
  ...TOUR,
];
export const courseOf = id => COURSES.find(c => c.id === id);
