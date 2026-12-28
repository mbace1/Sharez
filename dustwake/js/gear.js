// gear.js — what Dot makes for him. Every chapter finished is worth one thing, and he
// picks it from three. Each one changes how he plays, not how big a number is, and he
// keeps it for good. Nothing in a chapter needs any of them.
//
//   has('soles')        is he wearing it
//   offer(id, done)     three to pick from after a chapter, or none
//   take(id, chapter)   he has it now
import { save, keep } from './save.js';

export const GEAR = [
  { id: 'soles', name: 'Felt soles', line: 'Sneak nearly twice as fast, and just as quietly.' },
  { id: 'coat', name: 'Hide coat', line: 'Knocks and blasts hurt half as much.' },
  { id: 'belt', name: 'Blasting belt', line: 'Room for two more sticks, and never fewer than two at a rock.' },
  { id: 'rod', name: 'Dowsing rod', line: 'An arrow to the nearest one, always.' },
  { id: 'spurs', name: 'Spurs', line: 'Ride one nearly twice as long, and catch it from further off.', after: 3 },
  { id: 'slugs', name: 'Hot slugs', line: 'One round takes a plate off a dredger, not two.', after: 1 },
];
export const has = (id) => save.gear.includes(id);
/** done: how many chapters are finished. What he could use by now comes first */
export function offer(chapter, done) { if (save.paid.includes(chapter)) return []; const free = GEAR.filter((g) => !has(g.id) && (g.after || 0) < done); return [...free.filter((g) => g.after), ...free.filter((g) => !g.after)].slice(0, 3); }
export function take(id, chapter) { if (!has(id)) save.gear.push(id); if (!save.paid.includes(chapter)) save.paid.push(chapter); keep(); }
