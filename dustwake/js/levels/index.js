// levels/index.js — the chapters, in order. A chapter is one file. What goes in it:
//
//   id, n, kicker, name, line, when, outro     words: the card, the menu, the end screen
//   look        a time of day (looks.js)       key     what the guitar is tuned to
//   size, z0    [width, length] in metres, multiples of 16; z0 = where it starts (south)
//   height(x, z), rock(x, z), quick(x, z)      the land: metres, 0..1, 0..1. They must
//               work for any x, z, because the horizon is made from the same functions
//   dunes       dunes that walk: { x, z, rx, rz, h, v: [vx, vz], from, wrap }
//   sticks, rifle, hook, spare, torch, creep   what you start with
//   weather     gusts, storm, dust devils: see weather.js
//   build(G, W) puts everything down, with the calls in world.js, machines.js, things.js
//   start(G)    the first thing that happens   update(G, dt)   every step
//   onHunt, onKill, onSwallow, onVibe, ...     hooks; main.js calls them
import title from './title.js';
import breakdown from './breakdown.js';
import mainstreet from './mainstreet.js';
import pumpline from './pumpline.js';
import boneyard from './boneyard.js';
import mast from './mast.js';
import quarry from './quarry.js';
import mother from './mother.js';
import holdout from './holdout.js';

export const CHAPTERS = [breakdown, mainstreet, pumpline, boneyard, mast, quarry, mother];
export { title, holdout };
export const byId = (id) => (id === 'title' ? title : id === 'holdout' ? holdout : CHAPTERS.find((c) => c.id === id));
