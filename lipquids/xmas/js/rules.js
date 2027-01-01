// PIKKUJOULUT, the rules. One level of about two and a half minutes, pure: no
// DOM, no clock, the same from the same seed. The river, the jump, the lit one
// and the wall of foam are Lipquids' own (the game of v8 and before); what is new is that it
// ends, nobody dies, and every round there is more to drink.

export const LANES = 9, MID = 4, PLAYER_DEPTH = 0.88, JUMP_UNITS = 0.62;
const SLICES = 31, SPACING = 0.036, GAP = 0.052;
const GRAVITY = 48, JUMP_V = 14, BOOST_V = 22, FLOAT_G = 12, MOVE = 7.2;
const NEAR = 0.862, PAST = 0.906, HURT_NEAR = 0.868, HURT_PAST = 0.891;
const FLIGHT = 3.4, FLIGHT_Z = 6.6, TOAST = 3.4, CLINK = 0.9;

// len: seconds before the wall of foam comes up over the horizon (it takes about five more to arrive).
// first: what the round opens with. pour: what is in the glasses. book: which phrases, and how often. woozy: at the round's start.
export const ROUNDS = [
  { name: 'HAPPY HOUR', len: 16, speed: 0.17, woozy: 0, first: 'glogi', pour: ['glogi'], book: { trail: 5, weave: 3, arc: 4, guard: 2 } },
  { name: "BEER O'CLOCK", len: 16, speed: 0.19, woozy: 0.15, first: 'beer', pour: ['glogi', 'beer', 'beer'], book: { trail: 3, weave: 4, arc: 4, guard: 4, duck: 2 } },
  { name: 'BUBBLY', len: 17, speed: 0.21, woozy: 0.35, first: 'bubbly', pour: ['beer', 'bubbly', 'bubbly'], book: { weave: 3, arc: 3, guard: 3, duck: 2.4, corks: 4, pair: 4 } },
  { name: 'SHOTS?', len: 18, speed: 0.225, woozy: 0.55, first: 'shot', pour: ['shot', 'shot', 'beer', 'bubbly'], book: { weave: 2, arc: 3, guard: 3, duck: 2, corks: 2, gate: 3, rack: 6, pair: 3 } },
  { name: 'WHOSE IDEA WAS THIS', len: 19, speed: 0.235, woozy: 0.8, first: 'cocktail', pour: ['cocktail', 'shot', 'bubbly', 'beer', 'glogi'], book: { arc: 3, guard: 2, duck: 2, corks: 2, gate: 2.4, swarm: 2, rack: 5, parade: 6 } },
  { name: 'LAST ORDER', len: 10, speed: 0.225, woozy: 1, pour: ['cocktail', 'bubbly', 'shot', 'beer', 'glogi'], book: { rack: 3, parade: 5, duck: 1 } },
];
export const DRINKS = ['glogi', 'beer', 'bubbly', 'shot', 'cocktail'];
const isDrink = k => DRINKS.includes(k), isBad = k => k === 'crawler' || k === 'spike' || k === 'dart';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const LEVEL_SECONDS = ROUNDS.reduce((a, r) => a + r.len + 1.06 / r.speed, 0) + FLIGHT * 6 + TOAST * 5;

export function createLevel({ seed = 11, lead = 'ari' } = {}) {
  let s = seed % 2147483647 || 1;
  const rand = () => (s = (s * 16807) % 2147483647, (s - 1) / 2147483646);
  const pick = n => { const x = Math.sin(n * 127.1 + 31.7) * 43758.5453; return x - Math.floor(x); };

  const L = { mode: 'title', t: 0, round: 1, clock: 0, score: 0, drinks: 0, best: 0, combo: 0, mult: 1, suds: 0, woozy: 0, sober: 0, spilled: 0, toast: -1, end: -1, played: 0 };
  const player = { lane: MID, z: 0, vz: 0, onGround: true, floating: false, boostUntil: 0, invuln: 0, input: 0 };
  let vel = 0, buffer = 0, slices = [], far = -1, things = [], ids = 0, spawn = 0.2, lit = null, last = '', travelled = 0, events = [];
  let surge = null, warned = false, flight = 0, flown = 0, clinked = false, served = false, clean = false, waters = 0, bang = 0, nearAt = 0, taught = 0, via = 'key';
  const round = () => ROUNDS[L.round - 1];
  const say = (type, more) => events.push(Object.assign({ type, lane: player.lane, depth: PLAYER_DEPTH, up: player.z * JUMP_UNITS, via }, more));
  const speed = () => (L.mode === 'play' ? round().speed : L.mode === 'toast' ? 0.1 : L.mode === 'end' ? 0.07 : 0.12);

  // ── the water ──────────────────────────────────────────────────────────────
  function height(lane, row) {
    const w = row * 0.22;
    if (surge !== null && row >= surge - 3 && row < surge + 9) { const up = (surge + 9 - row) / 9; return row < surge ? 0.1 : 0.1 + 0.54 * up * up * (0.94 + 0.06 * Math.sin(lane * 2.3 + row)); }
    let h = 0.1 + 0.05 * Math.sin(w * 0.5 + lane * 0.65) + 0.04 * Math.sin(w * 1.1 - lane * 0.9) + 0.03 * Math.sin(w * 0.21 + lane * 0.35);
    if (L.mode !== 'play') return h;
    const block = Math.floor(row / 15), ahead = 14 - (row - block * 15);
    if (ahead < 6) { const side = Math.abs(lane - Math.floor(pick(block * 2) * LANES)); if (side < 2) h = Math.max(h, (0.14 + 0.5 * Math.pow((ahead + 1) / 6, 1.2)) * (side ? 0.5 : 1)); }
    return clamp(h, 0, 0.64);
  }
  function slice(depth, row) { const heights = [], peak = []; for (let i = 0; i < LANES; i++) { const h = height(i, row); heights.push(h); peak.push(h > 0.4); } return { depth, row, heights, peak }; }
  function fill() {
    if (!slices.length) { for (let i = 0; i < SLICES; i++) slices.push(slice(i * SPACING, i)); far = -1; }
    while (slices.length < SLICES) slices.push(slice(Math.min(...slices.map(r => r.depth)) - SPACING, far--));
  }
  function waterAt(lane, depth) {
    let a = null, b = null;
    for (const r of slices) { if (r.depth <= depth && (!a || r.depth > a.depth)) a = r; if (r.depth >= depth && (!b || r.depth < b.depth)) b = r; }
    a ||= b; b ||= a; const lo = clamp(Math.floor(lane), 0, LANES - 1), hi = Math.min(LANES - 1, lo + 1), f = clamp(lane - lo, 0, 1), at = r => r.heights[lo] * (1 - f) + r.heights[hi] * f;
    return a === b ? at(a) : at(a) + (at(b) - at(a)) * (depth - a.depth) / (b.depth - a.depth);
  }

  // ── what comes down it ─────────────────────────────────────────────────────
  function put(kind, lane, back = 0, up = 0, fly = false) {
    const th = { id: ++ids, kind, up, fly, lit: false, lane: clamp(lane, 0, LANES - 1), depth: -0.01 - back, alive: true, phase: rand() * 12, speed: kind === 'dart' ? 1.22 : 1 };
    things.push(th); return th;
  }
  const pour = () => round().pour[Math.floor(rand() * round().pour.length)];
  // each phrase is a small arrangement with an answer in it, and returns the water it takes up
  const PHRASES = {
    trail(l) { const d = l > MID ? -1 : 1, k = pour(); for (let i = 0; i < 5; i++) put(k, l + d * i * 0.5, i * GAP); return 5; },
    weave(l) { const k = pour(); for (let i = 0; i < 6; i++) put(k, l + Math.sin(i * 1.05) * 1.6, i * GAP); return 6; },
    arc(l) { const k = pour(); put('crawler', l, 2 * GAP); [0.5, 1.5, 1.9, 1.5, 0.5].forEach((u, i) => put(k, l, i * GAP * 0.9, u)); return 5; },
    guard(l) { const o = l + (l > MID ? -2 : 2); put('crawler', l); put(pour(), l, GAP * 1.6); put('crawler', o, GAP * 2.4); put(pour(), o, GAP * 4); return 5; },
    duck(l) { const k = pour(); put('boost', l); [2.2, 2.9, 2.9, 2.2].forEach((u, i) => put(k, l, GAP * (0.9 + i * 0.9), u)); return 5; },
    corks(l) { for (let i = -1; i <= 1; i++) put('dart', l + i, 0.19, 1.3); put('bubbly', l, 0.4 * GAP); put('bubbly', l, 1.6 * GAP); return 3; },
    pair(l) { const d = l > MID ? -1 : 1; for (let i = 0; i < 4; i++) { const k = pour(); put(k, l, i * GAP * 1.2); put(k, l + d * 1.2, i * GAP * 1.2); } return 5; },
    gate(l) { const g = clamp(Math.round(l + (rand() < 0.5 ? -2 : 2)), 1, LANES - 2); for (let i = 0; i < LANES; i++) if (Math.abs(i - g) > 0.5 && (i % 2 === g % 2 || Math.abs(i - l) < 1)) put('spike', i); for (let i = 0; i < 3; i++) put(pour(), g, i * GAP); return 4; },
    swarm(l) { for (let i = 0; i < 4; i++) put('crawler', l - 1.5 + i, (i % 2) * GAP * 1.4); put(pour(), l, GAP * 3); put(pour(), l, GAP * 4); return 5; },
    // a tray of them, right across
    rack(l) { const from = clamp(l - 2, 0, LANES - 5), k = pour(); for (let j = 0; j < 2; j++) for (let i = 0; i < 5; i++) put(k, from + i, j * GAP * 2.2); return 4; },
    parade(l) { for (let i = 0; i < 7; i++) { const c = l + Math.sin(i * 0.8) * 1.8; put(pour(), c - 0.9, i * GAP * 0.95); put(pour(), c + 0.9, i * GAP * 0.95); if (i % 3 === 1) put(pour(), c, i * GAP * 0.95, 1.6); } return 7; },
  };
  // a line of the round's own, the first already at `from`; two abreast once it is that sort of night
  function serve(from, n) {
    for (let i = 0; i < n; i++) { const c = MID + Math.sin(i * 0.75) * 1.5, k = round().first || pour(); for (const o of L.round < 4 ? [0] : [-0.6, 0.6]) put(k, c + o).depth = from - i * GAP * 1.25; }
  }
  function phrase(forced) {
    const book = Object.entries(L.mode === 'title' ? { trail: 1, weave: 1, pair: 1 } : round().book).filter(([n]) => n !== last);
    let n = rand() * book.reduce((a, b) => a + b[1], 0), name = book[0][0];
    for (const [k, w] of book) { n -= w; if (n <= 0) { name = k; break; } }
    last = name = forced || name;
    const mine = rand() < 0.5 + L.round * 0.03, l = mine ? Math.round(player.lane) : Math.floor(rand() * LANES), room = PHRASES[name](l);
    // from the third round on there is water too, away from where you are
    if (L.mode === 'play' && L.round >= 3 && L.round < 6 && waters < 2 && L.clock > (waters + 0.6) * round().len / 2.6) { waters++; put('water', l > MID ? l - 3 : l + 3, GAP * 2); }
    return room;
  }
  // the lit one: one at a time, always one you can get to from here
  function light() {
    if (lit && lit.alive) return;
    lit = null; let best = null; const v = speed();
    for (const th of things) {
      if (!th.alive || !isDrink(th.kind) || (best && th.depth < best.depth)) continue;
      if (flight) { if (!th.fly || th.depth > 0.8) continue; }
      else if (th.depth > 0.52 || th.depth < 0.02 || th.up > 2.2 || Math.abs(th.lane - player.lane) - 0.6 > 6 * ((PLAYER_DEPTH - th.depth) / v - 0.3)) continue;
      best = th;
    }
    if (best) { best.lit = true; lit = best; }
  }

  // ── what it pays ───────────────────────────────────────────────────────────
  const pay = n => { const got = Math.round(n * L.mult); L.score += got; return got; };
  const chainUp = () => { L.combo++; L.best = Math.max(L.best, L.combo); L.mult = Math.min(8, 1 + Math.floor(L.combo / 2)); };
  // a missed one costs half the chain, a hit all of it
  const chainOff = (keep = 0) => { L.combo = keep; L.mult = Math.min(8, 1 + Math.floor(L.combo / 2)); };
  const cheer = n => { if (L.suds < 1) { L.suds = Math.min(1, L.suds + n); if (L.suds >= 1) say('full'); } };

  const arc = k => FLIGHT_Z * Math.pow(Math.sin(Math.PI * clamp(k, 0, 1)), 0.62);
  function launch() {
    surge = null; const over = L.round === ROUNDS.length;
    flight = FLIGHT; flown = 0; player.onGround = false; player.floating = true; player.boostUntil = L.t + FLIGHT; player.vz = BOOST_V;
    for (const th of things) if (!isDrink(th.kind) && th.depth > 0.3) th.alive = false;
    say('peakjump', { points: 0, big: true });
    if (over) { L.mode = 'end'; L.end = 0; bang = 0; things = []; lit = null; say('end'); return; }
    L.round++; L.clock = 0; waters = 0;
    const v = speed(), from = player.lane, side = from > MID ? -1 : 1;
    for (let i = 0; i < 13; i++) { const when = 0.62 + i * 0.18; put(pour(), MID + (from - MID) * Math.max(0, 1 - i / 4) + side * Math.sin(i * 0.52) * 2.6, 0, arc(when / FLIGHT) * JUMP_UNITS, true).depth = PLAYER_DEPTH - v * when; }
    if (lit) { lit.lit = false; lit = null; }
    spawn = 0.02; say('wave', { big: true });
  }
  function wash() {
    L.suds = 0; let n = 0;
    for (const th of things) if (th.alive && isBad(th.kind) && th.depth > 0) { th.alive = false; n++; }
    say('wash', { points: pay(300 + n * 150) });
  }
  function hurt(kind) {
    if (player.invuln > 0) return;
    const n = Math.min(3, L.drinks); L.drinks -= n; L.spilled += n; player.invuln = 1.7; chainOff(); say('hurt', { kind, spilled: n });
  }

  // ── moving ─────────────────────────────────────────────────────────────────
  function jump(how) {
    if (how) via = how;
    if (L.mode !== 'play' || flight) return;
    if (!player.onGround) { buffer = 0.13; return; }
    buffer = 0; const peak = waterAt(player.lane, PLAYER_DEPTH) > 0.4;
    player.vz = peak ? BOOST_V : JUMP_V; player.onGround = false; player.floating = peak;
    if (peak) { player.boostUntil = L.t + 0.55; cheer(0.04); say('peakjump', { points: pay(50) }); } else say('jump');
  }
  function fall(dt) {
    if (player.onGround) return false;
    if (flight) {
      flight = Math.max(0, flight - dt); const z = arc(1 - flight / FLIGHT);
      player.vz = (z - player.z) / Math.max(dt, 1e-3); player.z = z; if (flight) return false; player.z = 0;
    }
    player.vz -= (player.floating && player.vz < 0 && L.t < player.boostUntil + 0.6 ? FLOAT_G : GRAVITY) * dt; player.z += player.vz * dt;
    if (player.z > 0) return false;
    player.z = 0; player.vz = 0; player.onGround = true; player.floating = false; return true;
  }

  function step(dt, input = 0, how) {
    if (how) via = how;
    L.t += dt; const travel = speed() * dt; travelled += travel;
    for (const r of slices) r.depth += travel;
    slices = slices.filter(r => r.depth < 1.08); fill();
    if (L.mode !== 'title') L.played += dt;

    // how far gone they are: the round, and how far through it, and a glass of water takes the edge off
    if (L.sober > 0) L.sober -= dt;
    const here = round().woozy, next = ROUNDS[Math.min(ROUNDS.length - 1, L.round)].woozy;
    let want = L.mode === 'title' ? 0 : L.mode === 'end' ? 1 : here + (next - here) * clamp(L.clock / round().len, 0, 1);
    if (L.sober > 0) want *= 0.25;
    L.woozy += (want - L.woozy) * (1 - Math.exp(-dt * (L.sober > 0 ? 3 : 0.9)));

    for (const th of things) {
      if (!th.alive) continue;
      th.depth += travel * th.speed; th.phase += dt * 6;
      if (th.kind === 'crawler') th.lane = clamp(th.lane + Math.sin(th.phase * 0.35) * 0.32 * dt, 0, LANES - 1);
      if (th.lit && th.depth > PAST) { th.lit = false; lit = null; if (L.mode === 'play' && !th.fly) { if (L.combo > 1) say('miss', { lane: th.lane, up: th.up }); chainOff(L.combo >> 1); } }
      if (th.depth > 1.05) th.alive = false;
    }

    if (L.mode === 'title') {
      spawn -= travel; if (spawn <= 0) spawn = phrase() * GAP + 0.2;
      const was = player.lane; player.lane = MID + Math.sin(L.t * 0.5) * 2; player.input = clamp((player.lane - was) / Math.max(dt, 1e-3), -1, 1);
      if (player.onGround && Math.sin(L.t * 0.9) > 0.995) { player.vz = JUMP_V; player.onGround = false; say('jump'); }
      if (fall(dt)) say('land');
      for (const th of things) if (th.alive && isDrink(th.kind) && th.depth > NEAR && Math.abs(th.lane - player.lane) < 0.8 && Math.abs(th.up - player.z * JUMP_UNITS) < 1) { th.alive = false; say('collect', { lane: th.lane, depth: th.depth, up: th.up, kind: th.kind, points: 0 }); }
      things = things.filter(th => th.alive); light(); return;
    }

    if (L.mode === 'toast' || L.mode === 'end') {
      const home = MID - player.lane; player.lane += home * (1 - Math.exp(-dt * 3)); player.input = clamp(home * 0.4, -0.4, 0.4);
      if (fall(dt)) say('land', { big: true });
      things = things.filter(th => th.alive);
      if (L.mode === 'end') {
        L.end += dt; bang -= dt;
        if (bang <= 0) { bang = 0.28 + rand() * 0.4; say('firework', { lane: rand() * LANES, depth: 0.2 + rand() * 0.35, up: 7 + rand() * 7 }); }
        return;
      }
      L.toast += dt / TOAST;
      if (!clinked && L.toast * TOAST >= CLINK) { clinked = true; L.drinks += 2; say('clink', { points: pay(200), clean }); }
      // the round's first drinks set off while you are looking at the faces, or the river is empty for four seconds
      if (!served && L.toast > 0.45) { served = true; serve(0.38, 8); }
      if (L.toast >= 1) { L.toast = -1; L.mode = 'play'; spawn = 0.02; }
      return;
    }

    // ── play ──
    if (!flight) L.clock += dt;
    if (surge === null && !flight && L.clock > round().len) { surge = far - 5; warned = false; }
    if (surge !== null) {
      const top = slices.find(r => r.row === surge);
      if (top && !warned && PLAYER_DEPTH - top.depth < speed() * 2) { warned = true; say('surge'); }
      if (top && top.depth >= PLAYER_DEPTH) launch();
      if (L.mode !== 'play') return;
    }
    input = clamp(input, -1.7, 1.7); player.input = clamp(input, -1, 1);      // past 1 is a thumb, which the sledge keeps up with
    // the sledge has had a few too: it drifts, never faster than you can steer
    const sway = Math.sin(L.t * 1.3) * 0.7 + Math.sin(L.t * 2.1 + 1) * 0.3, gone = Math.max(0, L.woozy - 0.2);
    vel += (input * MOVE * (player.onGround || flight ? 1 : 0.72) - vel) * Math.min(1, dt * ((input ? 18 : 24) - gone * 11));
    player.lane = clamp(player.lane + (vel + (player.onGround ? sway * gone * 1.5 : 0)) * dt, 0, LANES - 1);
    if (player.lane === 0 || player.lane === LANES - 1) vel = 0;

    if (buffer > 0) { buffer -= dt; if (player.onGround) jump(); }
    const flew = flight > 0;
    if (fall(dt)) {
      say('land', { big: flew });
      if (flew) {
        clean = flown >= 13; if (clean) say('perfect', { points: pay(2000) });
        things = []; lit = null; L.mode = 'toast'; L.toast = 0; clinked = served = false; buffer = 0; vel = 0; say('toast'); return;      // a full tank waits for a river that needs it
      }
      if (L.suds >= 1) wash(); if (buffer > 0) jump();
    }
    if (player.invuln > 0) player.invuln -= dt;

    spawn -= travel; if (spawn <= 0 && surge === null) spawn = phrase() * GAP + Math.max(0.03, 0.15 - L.round * 0.022);
    light();
    if (taught < 3 && player.onGround) {
      const v = speed(), th = things.find(x => x.alive && x.kind === 'crawler' && !x.told && Math.abs(x.lane - player.lane) < 0.7 && x.depth > PLAYER_DEPTH - v * 0.75 && x.depth < PLAYER_DEPTH - v * 0.3);
      if (th) { th.told = true; taught++; say('teach'); }
    }

    const high = player.z * JUMP_UNITS;
    for (const th of things) {
      if (!th.alive || th.depth < NEAR || th.depth > PAST) continue;
      const off = Math.abs(th.lane - player.lane), at = { lane: th.lane, depth: th.depth, up: th.up, kind: th.kind };
      if (isBad(th.kind)) {
        if (flight) continue;
        if (off < 0.95) th.close = true;
        const over = th.kind === 'crawler' && player.vz < -1 && player.z > 0.12;
        if (over) {
          if (off > 0.72) continue;
          th.alive = false; player.vz = JUMP_V * 0.72; player.z = Math.max(player.z, 0.3); chainUp(); taught = 3; cheer(0.06); say('stomp', { ...at, points: pay(240), chain: L.combo }); continue;
        }
        if (off > 0.5 || th.depth < HURT_NEAR || th.depth > HURT_PAST) continue;
        if ((th.kind === 'crawler' ? player.z < 0.4 : th.kind === 'dart' ? player.z > 0.75 && player.z < 3.2 : player.z < 1.3) && player.invuln <= 0) { th.alive = false; hurt(th.kind); }
        continue;
      }
      if (off > 0.78) continue;                                  // two of them reach further than one
      if (th.kind === 'boost') {
        if (high > 1.4) continue;
        th.alive = false; player.vz = Math.max(player.vz, BOOST_V * 0.8); player.onGround = false; player.floating = true; player.boostUntil = L.t + 0.5; cheer(0.06); say('boost', { ...at, points: pay(200) });
      } else if (Math.abs(th.up - high) <= 1.05) {
        th.alive = false;
        if (th.kind === 'water') { L.sober = 5; say('water', { ...at, points: pay(300) }); continue; }
        L.drinks++; if (th.lit) { chainUp(); lit = null; } if (flight && th.up > 1) flown++;
        cheer(th.lit ? 0.07 : 0.02); say(th.lit ? 'lit' : 'collect', { ...at, points: pay(th.lit ? 200 : 100), big: th.lit, chain: L.combo });
      }
    }
    for (const th of things) if (th.close && th.alive && th.depth > PAST) { th.close = false; if (player.invuln <= 0) { cheer(0.02); const got = pay(25); if (L.t - nearAt > 0.35) { nearAt = L.t; say('near', { lane: th.lane, up: th.up, kind: th.kind, points: got }); } } }
    things = things.filter(th => th.alive);
  }

  function start(who = lead, how) {
    if (how) via = how; lead = who;
    Object.assign(L, { mode: 'play', round: 1, clock: 0, score: 0, drinks: 0, best: 0, combo: 0, mult: 1, suds: 0, woozy: 0, sober: 0, spilled: 0, toast: -1, end: -1, played: 0 });
    Object.assign(player, { lane: MID, z: 0, vz: 0, onGround: true, floating: false, invuln: 0, input: 0, boostUntil: 0 });
    s = seed % 2147483647 || 1; vel = buffer = flight = flown = waters = 0; surge = lit = null; things = []; slices = []; far = -1; last = ''; fill(); spawn = 0.1;
    serve(0.52, 8);                                              // already on its way
    say('start');
  }

  const S = { player: {} };
  // what the picture and the sound are handed. `events` are given once.
  function state(dt, quality = 'high') {
    slices.sort((a, b) => a.depth - b.depth);
    Object.assign(S, { mode: L.mode, t: L.t, dt, wave: L.round, k: clamp(L.clock / round().len, 0, 1), progress: clamp(L.played / LEVEL_SECONDS, 0, 1), woozy: L.woozy, drinks: L.drinks, toast: L.toast, end: L.end, lead,
      speed: speed(), travel: travelled, rows: slices, things, mult: L.mult, chain: L.combo, suds: L.suds, events, quality });
    Object.assign(S.player, { lane: player.lane, up: player.z * JUMP_UNITS, vz: player.vz, onGround: player.onGround, floating: player.floating, input: player.input, invuln: player.invuln, boosting: L.t < player.boostUntil, flying: flight > 0 });
    events = []; return S;
  }
  fill();
  return { step, jump, start, state, L, player, get things() { return things; }, get lit() { return lit; }, get flight() { return flight; }, say,
    // for the tests and the film rig
    debug: { round(n) { L.round = n; L.clock = 0; L.woozy = ROUNDS[n - 1].woozy; things = []; lit = null; flight = 0; surge = null; waters = 0; L.mode = 'play'; }, late() { L.clock = round().len; }, phrase, clear() { things = []; lit = null; } } };
}

// A bot that plays it properly: for the film, the tests and the title.
export function bot(level) {
  const { player, things, lit, flight } = level;
  if (level.L.mode !== 'play') return { input: 0, jump: false };
  let to = lit ? lit.lane : player.lane, jump = false;
  const v = ROUNDS[level.L.round - 1].speed;
  if (!flight) {
    for (const th of things) {
      const eta = (PLAYER_DEPTH - th.depth) / (v * th.speed); if (eta < 0 || eta > 0.62) continue;
      const off = th.lane - player.lane;
      if (th.kind === 'crawler' && Math.abs(off) < 0.95 && eta < 0.46 && eta > 0.18 && player.onGround) jump = true;
      if (th.kind === 'spike' && Math.abs(off) < 0.8) { let g = null; for (let i = 0; i < LANES; i++) if (!things.some(o => o.kind === 'spike' && Math.abs(o.depth - th.depth) < 0.03 && Math.abs(o.lane - i) < 0.8) && (g === null || Math.abs(i - player.lane) < Math.abs(g - player.lane))) g = i; if (g !== null) to = g; }
    }
    if (lit && lit.up > 1.1 && player.onGround && Math.abs(lit.lane - player.lane) < 0.7) { const eta = (PLAYER_DEPTH - lit.depth) / v; if (eta < 0.3 && eta > 0.1) jump = true; }
  }
  return { input: clamp((to - player.lane) * 2.2, -1, 1), jump };
}
