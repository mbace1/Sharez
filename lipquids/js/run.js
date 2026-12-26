// Lipquids, the rules of the run. No picture, no clock, no DOM: everything here is
// worked out from step(R, dt, input), so test/run.mjs plays thousands of runs in Node.
//
// The question, every second: which LANE and which HEIGHT gets the fruit I still need?
//   lanes    -1, 0, 1
//   heights  under the liquid (y -1.1), on it (0), on top of a bottle (1.5), in the air
//
// Everything on the course has `at`, its distance along the bar. R.s is how far the
// rider has come, so a thing is `at - s` ahead of him.

export const LANE_X = 2.5, TOP = 1.5, UNDER = -1.15;
export const JUMP_V = 11.6, GRAV = 31, SLAM = -26, DIVE = .62, HOLD_DIVE = 1.15;
export const V0 = 13.5, V1 = 27, RAMP = 100;              // units a second at the start, at the most, and how long it takes
export const GAP = 3, CREEP = .085;                       // the bouncer: steps behind you, and how fast he gains on somebody who does nothing about it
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
export const SOLID = {
  spike: { lo: -2, hi: 1.05, len: .7 }, grime: { lo: -.45, hi: .62, len: .9 }, beam: { lo: -.35, hi: 3.4, len: .5 }, bottle: { lo: -2, hi: TOP, len: 9 },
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
];
const byId = Object.fromEntries(PHRASES.map(p => [p.id, p]));

export function createRun(seed = 1, only = null) {
  const R = {
    seed, rnd: rng(seed), only, t: 0, s: 0, v: V0, x: 0, lane: 0, from: 0, y: 0, vy: 0, ground: true, on: null, dive: 0, want: 0, wantT: 0, boost: 0,
    gap: GAP, safe: 1.5, glass: [], drink: null, left: 0, mult: 1, score: 0, fizz: 0, drinks: 0, run: 0, hits: 0, over: false, near: 0,
    things: [], next: 26, id: 1, bag: [], last: '', lastFruit: [-1, -1], events: [], counts: {}, lesson: only ? 9 : 0,
  };
  fill(R); return R;
}
// a copy to think ahead with; the things themselves are shared until one is taken
export function copy(R) { const c = { ...R, things: R.things.map(t => ({ ...t })), glass: R.glass.slice(), events: [], bag: R.bag.slice(), lastFruit: R.lastFruit.slice(), counts: {}, rnd: rng(1), ahead: true }; c.rnd.set(R.rnd.get()); c.on = R.on && c.things.find(t => t.id === R.on.id) || null; return c; }

const put = (R, kind, lane, at, more) => { const t = { id: R.id++, kind, lane, at, y: 0, ...more }; if (SOLID[kind]) t.len ??= SOLID[kind].len; R.things.push(t); return t; };

function pick(R) {
  if (R.only) return byId[R.only];
  const sec = R.t + (R.next - R.s) / R.v;
  const first = ['hello', 'hop', 'duck', 'greasy'][R.lesson]; if (first) { R.lesson++; return byId[first]; }
  if (!R.bag.length) { const fit = PHRASES.filter(p => p.from <= sec && !(sec > 45 && p.id === 'hello')); for (const p of fit) { R.bag.push(p.id); if (p.from > 20 && sec > 40) R.bag.push(p.id); } for (let i = R.bag.length - 1; i > 0; i--) { const j = (R.rnd() * (i + 1)) | 0; [R.bag[i], R.bag[j]] = [R.bag[j], R.bag[i]]; } }
  let id = R.bag.pop(); if (id === R.last && R.bag.length) { const o = R.bag.pop(); R.bag.push(id); id = o; }
  return byId[id];
}
// the fruit comes in runs, so three alike is there to be had by whoever stays on it
function fruit(R) { const w = R.lastFruit; let c = (R.rnd() * 3) | 0; if (w[0] >= 0 && R.rnd() < .45) c = w[0]; w[1] = w[0]; w[0] = c; return c; }

function fill(R) {
  while (R.next < R.s + 110) {
    const slowly = R.lesson < 4 ? 1.35 : 1, p = pick(R), k = slowly * (1 + (Math.max(V0, R.v) / V0 - 1) * .86), flip = R.rnd() < .5 ? -1 : 1, o = R.next; R.last = p.id;
    for (const [d, kind, lanes, more] of p.c) for (const l of lanes) put(R, kind, l * flip, o + d * k, { ...more, wide: kind === 'beam' ? lanes.length : 1, len: kind === 'bottle' ? 9 * k : undefined });
    // two things to want at once, in different places: fruit, and the fizz between
    const spots = p.f; let prev = null;
    for (const [d, l, how] of spots) {
      const at = o + d * k, lane = l * flip, y = how === 'top' ? TOP + .55 : how === 'under' ? UNDER + .1 : how === 'arc' ? 2.05 : .55; if (R.lesson < 4 || R.rnd() < .55) put(R, 'fruit', lane, at, { c: fruit(R), y }); else for (let i = -1; i < 2; i++) put(R, 'fizz', lane, at + i * 1.1, { y: how === 'arc' ? y - Math.abs(i) * .25 : y });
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

function hit(R, t, soft = false) {
  if (R.safe > 0) return;
  if (R.drink === 'lagoon') { smash(R, t); return; }
  if (R.shield) { R.shield = false; R.safe = 1.2; smash(R, t); say(R, 'saved'); return; }
  R.hits++; R.counts[t.kind] = (R.counts[t.kind] || 0) + 1; R.gap -= soft ? .55 : 1; R.safe = soft ? .7 : 1.5; R.run = 0; R.mult = Math.max(1, Math.floor(R.mult / 2)); const lost = soft ? undefined : R.glass.pop();
  say(R, 'hit', { kind: t.kind, soft, lost, gap: R.gap }); if (!soft && t.kind !== 'bottle') t.gone = true;
  if (R.gap <= 0) { R.over = true; say(R, 'over', { kind: t.kind }); }
}
function smash(R, t) { if (t.gone) return; t.gone = true; const p = 150 * R.mult; R.score += p; say(R, 'smash', { kind: t.kind, points: p, id: t.id }); }

function pour(R) {
  const d = drinkOf(R.glass); R.glass = []; R.drinks++; R.run++; R.mult = Math.min(20, R.mult + (d === 'shot' ? 0 : 2)); R.gap = Math.min(GAP, R.gap + (d === 'house' ? 1.6 : d === 'shot' ? .35 : .9));
  const p = (d === 'shot' ? 300 : 1000) * R.mult; R.score += p; say(R, 'drink', { drink: d, points: p, mult: R.mult });
  if (d !== 'shot') { R.drink = d; R.left = DRINKS[d].time; if (d === 'house') R.shield = true; if (d === 'cosmo') { R.ground = false; R.on = null; R.dive = 0; skyway(R); } }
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
  if (side && Math.abs(R.lane + side) <= 1) { R.from = R.lane; R.lane += side; say(R, 'steer', { side }); }
  const tx = R.lane * LANE_X, dx = tx - R.x; R.x += Math.sign(dx) * Math.min(Math.abs(dx), (16 + R.v * .22) * dt);
  if (Math.abs(R.x - R.from * LANE_X) > 1.2 && Math.abs(dx) > .05) for (const t of R.things) if (t.kind === 'bottle' && !t.gone && t.lane === R.lane && R.s > t.at + .9 && R.s < t.at + t.len && R.y < TOP - .4 && !fly) {
    if (R.drink === 'lagoon') { smash(R, t); break; }
    const l = R.lane; R.lane = R.from; R.from = l; hit(R, t, true); break;
  }

  // up and down. A press a moment early still counts.
  if (input.up) { R.want = 1; R.wantT = .16; } else if (input.down) { R.want = -1; R.wantT = .16; }
  if (R.wantT > 0) R.wantT -= dt; else R.want = 0;
  const fl = floorAt(R, R.x, R.s), base = fl.h;
  if (fly) { R.y += (5 - R.y) * (1 - Math.exp(-5 * dt)); R.vy = 0; R.ground = false; R.dive = 0; R.want = 0; }
  else {
    if (R.want === 1 && (R.ground || R.dive > 0)) { R.vy = JUMP_V * (R.y < -.4 ? 1.12 : 1); R.ground = false; R.dive = 0; R.want = 0; R.jumpS = R.s; say(R, 'jump'); }
    else if (R.want === -1) { if (!R.ground && R.dive <= 0) { R.vy = Math.min(R.vy, SLAM); } else if (R.dive <= 0) { R.dive = DIVE; R.dived = 0; R.want = 0; say(R, 'dive', { top: base > .3 }); } }
    if (R.dive > 0) { R.dived += dt; R.dive -= dt; if (R.dive <= .05 && input.hold && R.dived < HOLD_DIVE) R.dive = .05; if (R.dive <= 0) say(R, 'rise'); }
    if (R.ground) {
      const to = R.dive > 0 && base < .3 ? UNDER : base, was_ = R.y;
      if (base < was_ - .5 && was_ > .5) { R.ground = false; R.vy = 0; }                 // ran off the end of a bottle
      else R.y += (to - R.y) * (1 - Math.exp(-(R.dive > 0 ? 17 : 13) * dt)); if (base > .3 && R.dive <= 0) R.y = Math.max(R.y, base);
    } else {
      R.vy -= GRAV * dt; R.y += R.vy * dt;
      if (R.vy <= 0 && R.y <= base) { const hard = R.vy < SLAM + 1; R.y = base; R.vy = 0; R.ground = true; say(R, 'land', { top: base > .3, hard }); if (R.want === -1 && base < .3) { R.dive = DIVE; R.dived = 0; R.want = 0; say(R, 'dive', {}); } }
    }
  }
  R.on = R.ground && base > .3 ? fl.who : null;

  // what he runs into. Swept over the step, so 30 frames a second and 120 agree.
  const low = R.y + (R.dive > 0 ? 0 : 0), high = R.y + (R.dive > 0 ? .55 : 1.5), pull = R.drink === 'mojito';
  for (const t of R.things) {
    if (t.gone) continue; const k = SOLID[t.kind];
    if (k) {
      const near = t.at - .45, far = t.at + (t.kind === 'bottle' ? .6 : t.len) + .1;
      if (R.s < near || was > far || t.done) continue; const off = Math.abs(t.lane * LANE_X - R.x); if (off > 1.28) { if (was <= t.at && R.s > t.at && off < 2.9 && R.safe <= 0 && !fly && t.kind !== 'bottle' && Math.abs(dx) > .4) { t.done = true; R.score += 40 * R.mult; R.gap = Math.min(GAP, R.gap + .03); say(R, 'near', { points: 40 * R.mult }); } continue; }
      if (fly) continue;
      if (t.kind === 'bottle') { if (t.ramp || R.y > TOP - .5 || t.bumped) continue; if (R.y > TOP - .95 && R.vy < 6 && !R.ground) { R.y = TOP; R.vy = 0; R.ground = true; say(R, 'land', { top: true }); continue; } t.bumped = true; if (R.drink === 'lagoon' || R.shield) { hit(R, t); continue; } hit(R, t); if (!R.over) { t.gone = true; say(R, 'smash', { kind: t.kind, points: 0, id: t.id }); } continue; }
      if (high < k.lo || low > k.hi) continue;
      if (t.kind === 'grime' && R.vy < -1 && low > -.1) { t.gone = true; R.vy = 12.5; R.ground = false; R.dive = 0; const p = 120 * R.mult; R.score += p; R.gap = Math.min(GAP, R.gap + .12); say(R, 'stomp', { points: p, id: t.id }); continue; }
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
