// Lipquids, the rules of the run. No picture, no clock, no DOM: everything here is
// worked out from step(R, dt, input), so test/run.mjs plays thousands of runs in Node.
//
// The question, every second: which LANE and which HEIGHT gets the fruit I still need?
//   lanes    -1, 0, 1
//   heights  under the liquid (y -1.1), on it (0), on top of a bottle (1.5), on a rail (1.7), in the air
//
// And a second one, v10: the liquid is the floor. Tricks done without touching it add up into
// a LINE, worth its points times how many there were. Coming down banks it, a knock spills it.
// So: down for the fruit, or up there for one more?
//
// The night goes through five PLACES, and each is about one height.
//
// Everything on the course has `at`, its distance along the bar. R.s is how far the
// rider has come, so a thing is `at - s` ahead of him.

export const LANE_X = 2.5, TOP = 1.5, UNDER = -1.15;
export const JUMP_V = 11.6, GRAV = 31, SLAM = -26, DIVE = .62, HOLD_DIVE = 1.15;
export const V0 = 13.5, V1 = 27, RAMP = 100;              // units a second at the start, at the most, and how long it takes
export const GAP = 3, CREEP = .085;                       // the bouncer: steps behind you, and how fast he gains on somebody who does nothing about it
export const RAIL = 1.7, FLIP = .46;                      // how high a rail is, and how long a flip takes
export const PLACES = [
  { id: 'bar', name: 'THE BAR', about: 'all of it, once' },
  { id: 'ice', name: 'ON ICE', about: 'stay on top' },
  { id: 'dance', name: 'THE DANCE FLOOR', about: 'ride the rails' },
  { id: 'tiki', name: 'TIKI TERRACE', about: 'bounce on the grime' },
  { id: 'kitchen', name: 'THE KITCHEN', about: 'keep your head down' },
];
export const STAY = 25;                                    // seconds in each
// what counts in a line, and for how much before it is multiplied
export const TRICKS = { flip: { name: 'BOTTOMS UP', pts: 60 }, twist: { name: 'WITH A TWIST', pts: 90 }, rail: { name: 'BAR RAIL', pts: 80 }, hop: { name: 'RAIL TO RAIL', pts: 120 }, shelf: { name: 'TOP SHELF', pts: 40 }, bounce: { name: 'SHAKEN', pts: 60 } };
const GRIND = 90, HOUSE = 5;                               // a second on a rail; and a line this long gets the fruit he needs, on the house
export const FRUIT = ['lime', 'cherry', 'ice'];
// three in the glass is a drink, and what is in it decides which
export const DRINKS = {
  mojito: { name: 'MOJITO', say: 'pulls everything in', time: 8 },
  cosmo: { name: 'COSMO', say: 'fly over the lot', time: 5 },
  lagoon: { name: 'BLUE LAGOON', say: 'ride the wave through anything', time: 6 },
  house: { name: 'HOUSE SPECIAL', say: 'everything counts double', time: 10 },
  shot: { name: 'JUST A SHOT', say: 'pushes him back a little', time: 0 },
};
export function drinkOf(g) {
  const [a, b, c] = g; if (a === b && b === c) return ['mojito', 'cosmo', 'lagoon'][a];
  return a !== b && b !== c && a !== c ? 'house' : 'shot';
}

export function rng(seed) { let s = (seed >>> 0) || 1; const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; f.get = () => s; f.set = v => { s = v; }; return f; }

// ── what stands in the way ──
// spike  a broken bottle: too tall to dive under, short enough to jump
// grime  floats: jump it, land on it (it bounces you), or go under it
// beam   a straw across the bar: only the way under is open
// bottle a bottle lying down: go round, jump on top, or up the foam ramp if it has one
// peg    a clip on a rail: hop it, or be on the liquid under it
// (a rail itself never hurts: jump and come down on it, or ride along beneath)
export const SOLID = {
  spike: { lo: -2, hi: 1.05, len: .7 }, grime: { lo: -.45, hi: .62, len: .9 }, beam: { lo: -.35, hi: 3.4, len: .5 }, bottle: { lo: -2, hi: TOP, len: 9 }, peg: { lo: 1.62, hi: 2.3, len: .4 },
};

// ── the course, in phrases ──
// Written for a rider at speed 1 (V0); distances stretch with the speed so the time
// between two things stays honest. [distance, kind, lanes, more]
const L = -1, M = 0, R_ = 1, ALL = [-1, 0, 1];
export const PHRASES = [
  { id: 'hello', from: 0, len: 20, c: [[4, 'spike', [M]], [13, 'spike', [L, M]]], f: [[8, L], [15, R_]] },
  { id: 'hop', from: 0, len: 17, c: [[8, 'spike', ALL]], f: [[8, M, 'arc'], [14, L]] },
  { id: 'duck', from: 0, len: 19, c: [[8, 'beam', ALL]], f: [[8, M, 'under'], [15, R_]] },
  { id: 'greasy', from: 0, len: 21, c: [[6, 'grime', [L, M]], [15, 'grime', [M, R_]]], f: [[6, R_], [15, M, 'under'], [18, L]] },
  { id: 'climb', from: 8, len: 30, c: [[9, 'bottle', [M], { ramp: 1 }], [13, 'spike', [L]], [16, 'spike', [R_]]], f: [[15, M, 'top'], [16, L], [24, R_]] },
  { id: 'split', from: 14, len: 30, c: [[7, 'bottle', [L], { ramp: 1 }], [7, 'bottle', [R_]], [15, 'spike', [M]]], f: [[13, L, 'top'], [11, M], [20, M, 'arc'], [26, R_]] },
  { id: 'fence', from: 14, len: 25, c: [[6, 'spike', [L]], [6, 'beam', [M, R_]], [17, 'spike', [R_]], [17, 'beam', [L, M]]], f: [[6, M, 'under'], [11, L], [17, L, 'under'], [22, R_]] },
  { id: 'hopduck', from: 22, len: 27, c: [[6, 'spike', ALL], [17, 'beam', ALL]], f: [[6, L, 'arc'], [17, R_, 'under'], [23, M]] },
  { id: 'rooftops', from: 26, len: 42, c: [[6, 'bottle', [L], { ramp: 1 }], [14, 'bottle', [M]], [22, 'bottle', [R_]], [16, 'spike', [R_]], [27, 'grime', [L]]], f: [[11, L, 'top'], [19, M, 'top'], [27, R_, 'top'], [12, R_], [24, L]] },
  { id: 'crowd', from: 30, len: 34, c: [[5, 'grime', [L, R_]], [12, 'grime', [M]], [12, 'spike', [L]], [19, 'grime', [L, R_]], [27, 'beam', [M, R_]], [27, 'spike', [L]]], f: [[5, M], [12, R_], [19, M], [27, M, 'under']] },
  { id: 'corridor', from: 36, len: 38, c: [[6, 'bottle', [L]], [6, 'bottle', [R_]], [11, 'spike', [M]], [18, 'bottle', [L]], [18, 'bottle', [M], { ramp: 1 }], [21, 'beam', [R_]]], f: [[11, M, 'arc'], [24, M, 'top'], [21, R_, 'under'], [32, L]] },
  { id: 'tower', from: 44, len: 44, c: [[6, 'bottle', ALL, { ramp: 1 }], [16, 'bottle', [L, R_]], [22, 'spike', [M]], [27, 'beam', [M]], [34, 'grime', ALL]], f: [[10, M, 'top'], [20, L, 'top'], [27, M, 'under'], [34, R_, 'under']] },
  { id: 'saw', from: 50, len: 42, c: [[5, 'spike', [L, M]], [14, 'spike', [M, R_]], [23, 'spike', [L, R_]], [32, 'spike', ALL]], f: [[5, R_], [14, L], [23, M], [32, M, 'arc'], [38, L]] },
  { id: 'lastorders', from: 60, len: 50, c: [[5, 'beam', ALL], [14, 'spike', ALL], [24, 'bottle', [L]], [24, 'bottle', [M]], [24, 'spike', [R_]], [31, 'beam', [R_]], [41, 'beam', ALL]], f: [[5, L, 'under'], [14, R_, 'arc'], [29, L, 'top'], [31, R_, 'under'], [41, M, 'under']] },
  { id: 'handrail', from: 9, len: 34, c: [[6, 'rail', [M], 22], [13, 'spike', [M, L]], [22, 'spike', [M, R_]]], f: [[10, M, 'rail'], [18, M, 'rail'], [13, R_], [24, M, 'rail'], [31, L]] },
  { id: 'changeover', from: 24, len: 42, c: [[5, 'rail', [L], 15], [17, 'rail', [M], 17], [12, 'spike', [L, M]], [24, 'spike', [M]], [28, 'peg', [M]]], f: [[9, L, 'rail'], [15, L, 'rail'], [21, M, 'rail'], [24, R_], [32, M, 'rail'], [39, L]] },
  // ON ICE: slab to slab, and no reason to come down
  { id: 'floes', in: 'ice', len: 46, c: [[5, 'bottle', [L], { ramp: 1 }], [15, 'bottle', [M]], [25, 'bottle', [R_]], [35, 'bottle', [M]], [11, 'spike', [R_]], [21, 'spike', [L]], [31, 'spike', [L]]], f: [[10, L, 'top'], [20, M, 'top'], [30, R_, 'top'], [40, M, 'top'], [15, R_]] },
  { id: 'shelf', in: 'ice', len: 44, c: [[5, 'bottle', [M], { ramp: 1 }], [16, 'rail', [M], 18], [17, 'bottle', [L]], [27, 'bottle', [R_]], [22, 'spike', [M]], [32, 'spike', [M]]], f: [[10, M, 'top'], [19, M, 'rail'], [26, M, 'rail'], [22, L, 'top'], [38, M]] },
  { id: 'icewall', in: 'ice', len: 40, c: [[6, 'bottle', ALL, { ramp: 1 }], [17, 'spike', ALL], [24, 'bottle', [L, M], { ramp: 1 }], [28, 'spike', [R_]]], f: [[10, L, 'top'], [17, M, 'arc'], [29, M, 'top'], [29, L, 'top'], [36, R_]] },
  // THE DANCE FLOOR: rail to rail
  { id: 'strobe', in: 'dance', len: 48, c: [[5, 'rail', [L], 15], [16, 'rail', [M], 15], [27, 'rail', [R_], 16], [13, 'spike', ALL], [24, 'spike', ALL], [35, 'spike', [L, R_]]], f: [[10, L, 'rail'], [17, L, 'rail'], [22, M, 'rail'], [29, M, 'rail'], [36, R_, 'rail'], [45, M]] },
  { id: 'longone', in: 'dance', len: 50, c: [[5, 'rail', [M], 38], [16, 'peg', [M]], [28, 'peg', [M]], [12, 'spike', [L]], [18, 'spike', [M, R_]], [26, 'spike', [L]], [34, 'spike', [M, R_]]], f: [[10, M, 'rail'], [22, M, 'rail'], [12, R_], [33, M, 'rail'], [40, M, 'rail'], [27, R_]] },
  { id: 'twins', in: 'dance', len: 46, c: [[6, 'rail', [L, M], 30], [15, 'peg', [L]], [23, 'peg', [M]], [31, 'peg', [L]], [12, 'spike', [M, R_]], [24, 'beam', [R_]], [30, 'spike', [L, M]]], f: [[10, L, 'rail'], [18, M, 'rail'], [27, L, 'rail'], [20, R_], [33, M, 'rail'], [42, R_]] },
  // TIKI TERRACE: from grime to grime
  { id: 'stepping', in: 'tiki', len: 46, c: [[7, 'grime', ALL], [18, 'grime', ALL], [29, 'grime', ALL], [13, 'spike', [M]], [24, 'spike', [L, R_]]], f: [[12, L, 'arc'], [18, R_, 'under'], [23, M, 'arc'], [29, L, 'under'], [38, R_]] },
  { id: 'hotcoals', in: 'tiki', len: 42, c: [[7, 'grime', [L, M]], [13, 'spike', ALL], [20, 'grime', [M, R_]], [27, 'spike', [M, R_]], [34, 'grime', [L, M]]], f: [[7, R_], [13, M, 'arc'], [20, L], [27, M, 'arc'], [38, R_]] },
  { id: 'canopy', in: 'tiki', len: 44, c: [[7, 'grime', [M]], [15, 'rail', [M], 18], [7, 'spike', [L]], [20, 'grime', [L, R_]], [26, 'spike', [M]], [38, 'grime', [L, M]]], f: [[11, M, 'arc'], [19, M, 'rail'], [27, M, 'rail'], [20, R_, 'under'], [40, R_]] },
  // THE KITCHEN: under, and back up in time
  { id: 'hatches', in: 'kitchen', len: 46, c: [[6, 'beam', ALL], [18, 'spike', [M, R_]], [18, 'beam', [L]], [29, 'beam', ALL], [39, 'spike', [L, M]]], f: [[6, M, 'under'], [12, L], [18, L, 'under'], [29, R_, 'under'], [39, R_]] },
  { id: 'lowceiling', in: 'kitchen', len: 38, c: [[6, 'beam', ALL], [11, 'beam', [M, R_]], [11, 'bottle', [L]], [25, 'beam', [L, M]], [25, 'spike', [R_]]], f: [[6, R_, 'under'], [11, M, 'under'], [18, R_], [25, M, 'under'], [33, L]] },
  { id: 'cutlery', in: 'kitchen', len: 44, c: [[5, 'spike', [L, R_]], [14, 'beam', [M]], [14, 'spike', [L]], [23, 'spike', ALL], [34, 'beam', ALL]], f: [[5, M], [14, M, 'under'], [14, R_], [23, L, 'arc'], [34, M, 'under'], [40, R_]] },
];
const byId = Object.fromEntries(PHRASES.map(p => [p.id, p]));

export function createRun(seed = 1, only = null) {
  const R = {
    seed, rnd: rng(seed), only, t: 0, s: 0, v: V0, x: 0, lane: 0, from: 0, y: 0, vy: 0, ground: true, on: null, dive: 0, want: 0, wantT: 0, boost: 0,
    gap: GAP, safe: 1.5, glass: [], drink: null, left: 0, mult: 1, score: 0, fizz: 0, drinks: 0, run: 0, hits: 0, over: false, near: 0,
    rail: null, trick: 0, how: '', sideT: 9, n: 0, pts: 0, seen: 0, used: '', lines: 0, bestLine: 0, place: 0, laid: 0, gateAt: STAY + 2, duck: false,
    things: [], next: 26, id: 1, bag: [], last: '', lastFruit: [-1, -1], events: [], counts: {}, lesson: only ? 9 : 0,
  };
  fill(R); return R;
}
// a copy to think ahead with; the things themselves are shared until one is taken
export function copy(R) { const c = { ...R, things: R.things.map(t => ({ ...t })), glass: R.glass.slice(), events: [], bag: R.bag.slice(), lastFruit: R.lastFruit.slice(), counts: {}, rnd: rng(1), ahead: true }; c.rnd.set(R.rnd.get()); c.on = R.on && c.things.find(t => t.id === R.on.id) || null; c.rail = R.rail && c.things.find(t => t.id === R.rail.id) || null; return c; }

const put = (R, kind, lane, at, more) => { const t = { id: R.id++, kind, lane, at, y: 0, ...more }; if (SOLID[kind]) t.len ??= SOLID[kind].len; R.things.push(t); return t; };

function pick(R) {
  if (R.only) return byId[R.only];
  const sec = R.t + (R.next - R.s) / R.v;
  const first = ['hello', 'hop', 'duck', 'greasy'][R.lesson]; if (first) { R.lesson++; return byId[first]; }
  if (!R.bag.length) {          // this place's own stretches twice, and a handful of the others
    const here = PLACES[R.laid % PLACES.length].id, shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = (R.rnd() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const own = PHRASES.filter(p => p.in === here).map(p => p.id), rest = shuffle(PHRASES.filter(p => !p.in && p.from <= sec && !(sec > 45 && p.id === 'hello')).map(p => p.id)).slice(0, own.length ? 4 : 9);
    R.bag = shuffle([...own, ...own, ...rest]);
  }
  let id = R.bag.pop(); if (id === R.last && R.bag.length) { const o = R.bag.pop(); R.bag.push(id); id = o; }
  return byId[id];
}
// the fruit comes in runs, so three alike is there to be had by whoever stays on it
function fruit(R) { const w = R.lastFruit; let c = (R.rnd() * 3) | 0; if (w[0] >= 0 && R.rnd() < .45) c = w[0]; w[1] = w[0]; w[0] = c; return c; }

function fill(R) {
  while (R.next < R.s + 125) {
    // the way into the next place: an open stretch, and a gate across it
    if (!R.only && R.t + (R.next - R.s) / R.v > R.gateAt) { R.gateAt += STAY; R.laid++; R.bag = []; put(R, 'gate', 0, R.next + 7, { place: R.laid }); R.next += 15 * Math.max(1, R.v / V0); }
   
    const slowly = R.lesson < 4 ? 1.35 : 1, p = pick(R), k = slowly * (1 + (Math.max(V0, R.v) / V0 - 1) * .86), flip = R.rnd() < .5 ? -1 : 1, o = R.next; R.last = p.id;
    for (const [d, kind, lanes, more] of p.c) for (const l of lanes) put(R, kind, l * flip, o + d * k, { ...(more > 0 ? null : more), wide: kind === 'beam' ? lanes.length : 1, len: kind === 'bottle' ? 9 * k : kind === 'rail' ? more * k : undefined });
    // two things to want at once, in different places: fruit, and the fizz between
    const spots = p.f; let prev = null;
    for (const [d, l, how] of spots) {
      const at = o + d * k, lane = l * flip, y = how === 'top' ? TOP + .55 : how === 'rail' ? RAIL + .6 : how === 'under' ? UNDER + .1 : how === 'arc' ? 2.05 : .55; if (R.lesson < 4 || R.rnd() < .55) put(R, 'fruit', lane, at, { c: fruit(R), y }); else for (let i = -1; i < 2; i++) put(R, 'fizz', lane, at + i * 1.1, { y: how === 'arc' ? y - Math.abs(i) * .25 : y });
      if (prev) { const n = Math.max(2, Math.min(6, Math.round((at - prev.at) / k / 1.7))); for (let i = 1; i < n; i++) { const u = i / n, ln = u < .5 ? prev.lane : lane, z = prev.at + (at - prev.at) * u; if (!clash(R, ln, z)) put(R, 'fizz', ln, z, { y: .5 }); } }
      prev = { at, lane };
    }
    R.next = o + p.len * k + (slowly > 1 ? 7 : 0);
  }
}
const clash = (R, lane, at) => { for (const t of R.things) if (SOLID[t.kind] && t.lane === lane && at > t.at - 1.6 && at < t.at + t.len + 1.6) return true; return false; };

const say = (R, type, more) => { if (!R.ahead) R.events.push({ type, x: R.x, y: R.y, ...more }); };

/** what is under his feet at this lane and distance: 0 the liquid, up to TOP on a bottle or its ramp */
export function floorAt(R, x, s) {
  let h = 0, who = null;
  for (const t of R.things) if (t.kind === 'bottle' && Math.abs(t.lane * LANE_X - x) < 1.3) { const d = s - t.at; if (d >= 0 && d < t.len) { if (TOP > h) { h = TOP; who = t; } } else if (t.ramp && d >= -3.4 && d < 0) { const r = TOP * (1 + d / 3.4); if (r > h) { h = r; who = t; } } }
  return { h, who };
}

// ── the line ──
function link(R, how, more = 0) { if (R.drink === 'cosmo') return; const T = TRICKS[how], again = (R.seen >> { flip: 0, twist: 4, rail: 8, hop: 12, shelf: 16, bounce: 20 }[how]) & 15, p = T.pts / (1 + again * .4) + more; if (again < 15) R.seen += 1 << { flip: 0, twist: 4, rail: 8, hop: 12, shelf: 16, bounce: 20 }[how]; R.n++; R.pts += p; say(R, 'trick', { how, n: R.n }); }
// a rail or a bottle counts once a line, however often he hops on it
const fresh = (R, t) => { if (!t || R.used.includes(' ' + t.id + ' ')) return false; R.used += ' ' + t.id + ' '; return true; };
function bank(R) {
  if (!R.n) return; const n = R.n, p = Math.round(R.pts) * n * R.mult * (R.drink === 'house' ? 2 : 1); R.score += p; R.lines++; R.bestLine = Math.max(R.bestLine, p); if (n > 1) R.gap = Math.min(GAP, R.gap + Math.min(.6, .07 * n));
  R.n = R.pts = R.seen = 0; R.used = ''; say(R, 'bank', { points: p, n });
  if (n >= HOUSE && !R.drink) { const g = R.glass, c = g.length === 2 ? (g[0] === g[1] ? g[0] : 3 - g[0] - g[1]) : g.length ? g[0] : (R.rnd() * 3) | 0; g.push(c); say(R, 'house', { c }); if (g.length === 3) pour(R); }
}
function spill(R, why) { if (R.n > 1 || why === 'sloppy') say(R, 'spill', { why, n: R.n, points: Math.round(R.pts) * R.n * R.mult }); R.n = R.pts = R.seen = 0; R.used = ''; R.trick = 0; }
// down on something: a flip that is not round yet is a mess
function touch(R, wet) { if (R.trick > .07) spill(R, 'sloppy'); else if (R.trick > 0) { R.trick = 0; link(R, R.how); } if (wet) bank(R); }

function hit(R, t, soft = false) {
  if (R.safe > 0) return;
  if (R.drink === 'lagoon') { smash(R, t); return; }
  if (R.shield) { R.shield = false; R.safe = 1.2; smash(R, t); say(R, 'saved'); return; }
  spill(R, 'hit'); if (t.kind === 'peg') { R.rail = null; R.ground = false; R.vy = 3; }
  R.hits++; R.counts[t.kind] = (R.counts[t.kind] || 0) + 1; R.gap -= soft ? .55 : 1; R.safe = soft ? .7 : 1.5; R.run = 0; R.mult = Math.max(1, Math.floor(R.mult / 2)); const lost = soft ? undefined : R.glass.pop();
  say(R, 'hit', { kind: t.kind, soft, lost, gap: R.gap }); if (!soft && t.kind !== 'bottle') t.gone = true;
  if (R.gap <= 0) { R.over = true; say(R, 'over', { kind: t.kind }); }
}
function smash(R, t) { if (t.gone) return; t.gone = true; const p = 150 * R.mult; R.score += p; say(R, 'smash', { kind: t.kind, points: p, id: t.id }); }

function pour(R) {
  const d = drinkOf(R.glass); R.glass = []; R.drinks++; R.run++; R.mult = Math.min(20, R.mult + (d === 'shot' ? 0 : 2)); R.gap = Math.min(GAP, R.gap + (d === 'house' ? 1.6 : d === 'shot' ? .35 : .9));
  const p = (d === 'shot' ? 300 : 1000) * R.mult; R.score += p; say(R, 'drink', { drink: d, points: p, mult: R.mult });
  if (d !== 'shot') { R.drink = d; R.left = DRINKS[d].time; if (d === 'house') R.shield = true; if (d === 'cosmo') { bank(R); R.ground = false; R.on = R.rail = null; R.dive = R.trick = 0; skyway(R); } }
}
// flying leaves a road of fizz to follow, with fruit on it
function skyway(R) { let l = R.lane; const v = R.v, n = Math.floor(DRINKS.cosmo.time * v / 2.6) - 5; for (let i = 0; i < n; i++) { if (i % 6 === 5) l = l === 0 ? (R.rnd() < .5 ? -1 : 1) : 0; const at = R.s + v * .7 + i * 2.6; put(R, i % 13 === 8 ? 'fruit' : 'fizz', l, at, { y: 5.2, c: i % 13 === 8 ? fruit(R) : 0 }); } }

/** input: { left, right, up, down } true on the step it was asked for, `hold` while down is held */
export function step(R, dt, input = {}) {
  if (!R.ahead) R.events.length = 0; if (R.over) return R;
  R.t += dt; R.v = V0 + (V1 - V0) * (1 - Math.exp(-R.t / RAMP * 1.9)) / (1 - Math.exp(-1.9)); if (R.v > V1) R.v = V1;
  const v = R.v * (R.drink === 'lagoon' ? 1.18 : 1), was = R.s; R.s += v * dt; R.safe = Math.max(0, R.safe - dt);
  R.score += v * dt * 2 * R.mult * (R.drink === 'house' ? 2 : 1);
  if (R.t > 4) R.gap -= CREEP * (1 + Math.min(1.6, R.t / 70)) * dt; if (R.gap <= 0) { R.over = true; say(R, 'over', { kind: 'slow' }); return R; }
  if (R.drink && (R.left -= dt) <= 0) { const d = R.drink; R.drink = null; R.shield = false; say(R, 'dry', { drink: d }); if (d === 'cosmo') R.safe = Math.max(R.safe, 1); if (d === 'lagoon') R.safe = Math.max(R.safe, .8); }
  const fly = R.drink === 'cosmo';

  // sideways: a lane a press, and into the side of a bottle is a bump, not a wreck
  const side = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (side && Math.abs(R.lane + side) <= 1) { R.from = R.lane; R.lane += side; R.sideT = 0; say(R, 'steer', { side });
    if (R.trick > FLIP * .35) R.how = 'twist'; if (R.rail) { R.rail = null; R.ground = false; R.vy = 7.4; R.from_ = 1; } }
  R.sideT += dt;
  const tx = R.lane * LANE_X, dx = tx - R.x; R.x += Math.sign(dx) * Math.min(Math.abs(dx), (16 + R.v * .22) * dt);
  if (Math.abs(R.x - R.from * LANE_X) > 1.2 && Math.abs(dx) > .05) for (const t of R.things) if (t.kind === 'bottle' && !t.gone && t.lane === R.lane && R.s > t.at + .9 && R.s < t.at + t.len && R.y < TOP - .4 && !fly) {
    if (R.drink === 'lagoon') { smash(R, t); break; }
    const l = R.lane; R.lane = R.from; R.from = l; hit(R, t, true); break;
  }

  // up and down. A press a moment early still counts.
  if (input.up) { R.want = 1; R.wantT = .16; } else if (input.down) { R.want = -1; R.wantT = .16; }
  if (R.wantT > 0) R.wantT -= dt; else R.want = 0;
  if (R.rail && (R.rail.gone || R.s > R.rail.at + R.rail.len)) { R.rail = null; if (R.ground) { R.ground = false; R.vy = 7; R.from_ = 0; } }      // off the end of one, with a kick
  const fl = R.rail ? { h: RAIL, who: null } : floorAt(R, R.x, R.s), base = fl.h;
  if (fly) { R.y += (5 - R.y) * (1 - Math.exp(-5 * dt)); R.vy = 0; R.ground = false; R.dive = 0; R.want = 0; }
  else {
    if (R.want === 1 && !R.ground && R.dive <= 0 && R.trick <= 0 && !fly) {       // again, in the air: a flip, if there is any air left; if not it is a jump, a moment early
      const h = R.y - base, left = (R.vy + Math.sqrt(Math.max(0, R.vy * R.vy + 2 * GRAV * Math.max(0, h)))) / GRAV;
      if (left > .2 && R.vy > SLAM + 2) { R.trick = FLIP; R.how = R.sideT < .22 ? 'twist' : 'flip'; R.want = 0; say(R, 'flip', { how: R.how }); }
    }
    if (R.want === 1 && (R.ground || R.dive > 0)) { R.vy = JUMP_V * (R.y < -.4 ? 1.12 : 1); R.ground = false; R.dive = 0; R.want = 0; R.rail = null; R.from_ = 0; R.jumpS = R.s; say(R, 'jump'); }
    else if (R.want === -1) { if (R.rail) { R.rail = null; R.ground = false; R.vy = SLAM; } else if (!R.ground && R.dive <= 0) { R.vy = Math.min(R.vy, SLAM); } else if (R.dive <= 0) { R.dive = DIVE; R.dived = 0; R.want = 0; say(R, 'dive', { top: base > .3 }); } }
    if (R.dive > 0) { R.dived += dt; R.dive -= dt; if (R.dive <= .05 && input.hold && R.dived < HOLD_DIVE) R.dive = .05; if (R.dive <= 0) say(R, 'rise'); }
    if (R.trick > 0 && (R.trick -= dt) <= 0) { R.trick = 0; link(R, R.how); }
    if (R.rail) { R.y = RAIL; R.vy = 0; R.pts += GRIND * dt; }
    else if (R.ground) {
      const to = R.dive > 0 && base < .3 ? UNDER : base, was_ = R.y;
      if (base < was_ - .5 && was_ > .5) { R.ground = false; R.vy = 0; }                 // ran off the end of a bottle
      else R.y += (to - R.y) * (1 - Math.exp(-(R.dive > 0 ? 17 : 13) * dt)); if (base > .3 && R.dive <= 0) R.y = Math.max(R.y, base);
    } else {
      R.vy -= GRAV * dt; R.y += R.vy * dt;
      // coming down on a rail: a little early and a little to the side both count
      if (R.vy <= 0 && R.vy > SLAM && R.y <= RAIL + .05 && R.y > RAIL - .6) for (const t of R.things) if (t.kind === 'rail' && !t.gone && t.lane === R.lane && Math.abs(t.lane * LANE_X - R.x) < 1.15 && R.s > t.at - .4 && R.s < t.at + t.len - 1.5) { R.rail = t; R.y = RAIL; R.vy = 0; R.ground = true; R.on = null; touch(R, false); if (fresh(R, t)) link(R, R.from_ && R.n ? 'hop' : 'rail'); R.from_ = 0; say(R, 'grind'); break; }
      if (R.rail) { /* got it */ } else
      if (R.vy <= 0 && R.y <= base) { const hard = R.vy < SLAM + 1; R.y = base; R.vy = 0; R.ground = true; touch(R, base < .3); if (base > 1.2 && R.n && fresh(R, fl.who)) link(R, 'shelf'); say(R, 'land', { top: base > .3, hard }); if (R.want === -1 && base < .3) { R.dive = DIVE; R.dived = 0; R.want = 0; say(R, 'dive', {}); } }
    }
  }
  if (R.ground && !R.rail && base < .3 && R.y < .3 && R.n) bank(R);
  R.on = R.ground && base > .3 ? fl.who : null; R.duck = false;

  // what he runs into. Swept over the step, so 30 frames a second and 120 agree.
  const low = R.y + (R.dive > 0 ? 0 : 0), high = R.y + (R.dive > 0 ? .55 : 1.5), pull = R.drink === 'mojito';
  for (const t of R.things) {
    if (t.gone) continue; const k = SOLID[t.kind];
    if (t.kind === 'gate') { if (was <= t.at && R.s > t.at) { R.place = t.place; say(R, 'place', { place: t.place }); } continue; }
    if (t.kind === 'rail') { if (R.s > t.at - 1 && R.s < t.at + t.len && Math.abs(t.lane * LANE_X - R.x) < 1.2 && R.y < .6) R.duck = true; continue; }
    if (k) {
      const near = t.at - .45, far = t.at + (t.kind === 'bottle' ? .6 : t.len) + .1;
      if (R.s < near || was > far || t.done) continue; const off = Math.abs(t.lane * LANE_X - R.x); if (off > 1.28) { if (was <= t.at && R.s > t.at && off < 2.9 && R.safe <= 0 && !fly && t.kind !== 'bottle' && t.kind !== 'peg' && Math.abs(dx) > .4) { t.done = true; R.score += 40 * R.mult; R.gap = Math.min(GAP, R.gap + .03); say(R, 'near', { points: 40 * R.mult }); } continue; }
      if (fly) continue;
      if (t.kind === 'bottle') { if (t.ramp || R.y > TOP - .5 || t.bumped) continue; if (R.y > TOP - .95 && R.vy < 6 && !R.ground) { R.y = TOP; R.vy = 0; R.ground = true; touch(R, false); if (R.n && fresh(R, t)) link(R, 'shelf'); say(R, 'land', { top: true }); continue; } t.bumped = true; if (R.drink === 'lagoon' || R.shield) { hit(R, t); continue; } hit(R, t); if (!R.over) { t.gone = true; say(R, 'smash', { kind: t.kind, points: 0, id: t.id }); } continue; }
      if (high < k.lo || low > k.hi) continue;
      if (t.kind === 'grime' && R.vy < -1 && low > -.1) { t.gone = true; R.vy = 12.5; R.ground = false; R.dive = 0; const p = 120 * R.mult; R.score += p; R.gap = Math.min(GAP, R.gap + .12); link(R, 'bounce'); say(R, 'stomp', { points: p, id: t.id }); continue; }
      hit(R, t);
    } else {
      const d = t.at - R.s; if (d < -1.2) continue;
      if (pull && d < 13 && Math.abs(t.y - R.y) < 7) { t.px = (t.px ?? t.lane * LANE_X); t.px += (R.x - t.px) * Math.min(1, 9 * dt); t.y += (R.y + .6 - t.y) * Math.min(1, 9 * dt); }
      if (R.s < t.at - .75 || was > t.at + .75) continue;
      if (Math.abs((t.px ?? t.lane * LANE_X) - R.x) > 1.25 || t.y < low - .75 || t.y > high + .75) continue;
      t.gone = true;
      if (t.kind === 'fizz') { R.fizz++; const p = 10 * R.mult; R.score += p; R.gap = Math.min(GAP, R.gap + .015); say(R, 'fizz', { points: p, id: t.id, px: t.px }); }
      else { R.glass.push(t.c); const p = 100 * R.mult; R.score += p; R.gap = Math.min(GAP, R.gap + .12); say(R, 'fruit', { c: t.c, points: p, id: t.id }); if (R.glass.length === 3) pour(R); }
    }
    if (R.over) return R;
  }
  for (let i = R.things.length - 1; i >= 0; i--) { const t = R.things[i]; if (t.gone && !R.ahead || R.s > t.at + (t.len || 0) + 7) R.things.splice(i, 1); }
  if (!R.ahead) fill(R);
  return R;
}
