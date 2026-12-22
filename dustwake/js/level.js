// level.js — the routes, and the mask that turns one into sand. A route is a
// plain object in routes/: where the rock is, where the quicksand is, how hard
// the dunes walk, who hunts there, what time of day it is and what it says.
// To add one, write a file next to the others and list it here.
//
//   id, name, metres, when          the title card          sub, rule    the words under the title
//   look       a time of day (looks.js)                     win          the end screen's heading
//   bounds     { x, z0, z1 }: how far you can walk          goal         { x, z, name, kind: 'mast' | 'truck', label }
//   shelves    low sandstone terraces: safe ground. `cp` = [x, z] makes one a checkpoint
//   ledge, fin the two set pieces, or null                  rocks        loose rock; `cp` works here too, with an `id`
//   props      buildings and machines (a pump takes `run`, seconds it pounds for, a `name`, and what the game `says` when it starts)
//   crates     dynamite: n sticks; refill 'fin' (one stick back while the fin stands) or 'empty' (whenever you have none)
//   decor, poles                    dressing, and the wire
//   quick      quicksand: blobs {x, z, rx, rz} and wall-to-wall bands {z0, z1}
//   amp        how hard the dunes walk, south to north: [z, amplitude]
//   calm       still sand, besides the shelves: { x, z, r, w }
//   bedrock    { x, z, r }: where a dredger cannot go or come up
//   worms      dredger territories
//   creep      how loud a sneaking step is (a running step is 1)
//   decoys     true where noise is the tool: the HUD says what they are listening to
//   objective  (checkpoint, world) -> the line at the top; lines: what the game says, and when

import { MASK } from './sand.js';
import wells from './routes/wells.js';
import pumpline from './routes/pumpline.js';

export const ROUTES = [wells, pumpline];
export const routeById = (id) => ROUTES.find((r) => r.id === id);

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

function ampAt(amp, z) {
  for (let i = 1; i < amp.length; i++) if (z <= amp[i][0]) {
    const [z0, a0] = amp[i - 1], [z1, a1] = amp[i];
    return a0 + (a1 - a0) * smooth(z0, z1, z);
  }
  return amp[amp.length - 1][1];
}
export function quickAt(quick, x, z) {
  let q = 0;
  for (const k of quick) {
    if (k.z0 !== undefined) q = Math.max(q, smooth(k.z0 - 1.2, k.z0 + 0.6, z) * (1 - smooth(k.z1 - 0.6, k.z1 + 1.2, z)));
    else { const d = Math.hypot((x - k.x) / k.rx, (z - k.z) / k.rz); q = Math.max(q, 1 - smooth(0.82, 1.08, d)); }
  }
  return q;
}

/** paint the sand's mask for a route: dune amplitude, quicksand, height bias */
export function paintMask(sand, route) {
  const calm = [...route.shelves.map((s) => ({ x: s.x, z: s.z, r: 11.5 * Math.max(s.sx, s.sz), w: 9 })), ...route.calm];
  const d = sand.data;
  for (let j = 0; j < MASK.h; j++) for (let i = 0; i < MASK.w; i++) {
    const x = MASK.x0 + i + 0.5, z = MASK.z0 + j + 0.5;
    let amp = ampAt(route.amp, z);
    for (const c of calm) amp *= smooth(c.r, c.r + c.w, Math.hypot(x - c.x, z - c.z));
    const q = quickAt(route.quick, x, z);
    amp *= 1 - q;
    const p = (j * MASK.w + i) * 4;
    d[p] = Math.round(clamp(amp, 0, 2) * 127.5);
    d[p + 1] = Math.round(q * 255);
    d[p + 2] = 128;
    d[p + 3] = 255;
  }
  sand.commitMask();
}
