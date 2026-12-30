// THE MAP SAYS EMPTY, the rules: no screen, no sound, no clock of its own. Metres and seconds.
// x is right, y is up, z is the way it is going. You cannot stop and you cannot climb by
// yourself: only the warm air over chimneys, saunas and fires lifts you, and that is where
// the people are. The score is how far from the nearest person you came down.
export const RADAR = 13.4, TOWER = 7.2, SPEED = 25, TOP = 60, WIDE = 52, NEAR = 9, END = 690;
export function rng(s) { return () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const mix = (a, b, k) => a + (b - a) * k, cl = (x, a, b) => Math.min(b, Math.max(a, x));

// Three areas the map calls empty. `at` is lon, lat. A stop is [kind, tag, who, how many, how they move]
export const PLACES = [
  { id: 'wedding', at: [28.25, 62.55], name: 'A WEDDING', about: 'a wedding', stops: [['house', 'SOMEBODY IS HOME', 'a man watering plants', 1, 'walk'], ['church', 'THE CHURCH', 'the organist', 2, 'stand'], ['cars', '41 CARS', 'the parking attendant', 2, 'walk'], ['dance', 'THE DANCE FLOOR', 'the bride', 9, 'ring'], ['kitchen', 'SALMON SOUP', 'the cook', 3, 'stand'], ['table', 'THE LONG TABLE', 'the best man', 8, 'sit'], ['fire', 'THE UNCLES', 'an uncle', 4, 'stand']], last: ['THE PHOTOGRAPHER', 'the photographer'] },
  { id: 'sauna', at: [28.1, 61.68], name: 'SAUNA NIGHT', about: 'a sauna night', stops: [['house', 'SOMEBODY IS HOME', 'somebody at home', 1, 'walk'], ['sauna', 'AINO IS 71. SAUNA', 'Aino', 4, 'sit'], ['lake', 'SWIMMING. IT IS 4 DEGREES', 'a swimmer', 3, 'ring'], ['fire', 'SAUSAGES', 'a man with a sausage', 5, 'stand'], ['boat', 'TOPI IS FISHING', 'Topi', 1, 'float'], ['sauna', 'ANOTHER SAUNA', 'the neighbours', 4, 'sit'], ['house', 'PIHLA AND A DOG', 'Pihla and a dog', 2, 'walk']], last: ['THE BERRY PICKER', 'the berry picker'] },
  { id: 'school', at: [28.5, 60.95], name: 'A SCHOOL TRIP', about: 'a school trip', stops: [['bus', 'CLASS 3B', 'the bus driver', 2, 'stand'], ['fire', 'HOT CHOCOLATE', 'a teacher', 6, 'stand'], ['lake', 'SKATING', 'a skater', 9, 'ring'], ['house', 'A KIOSK', 'the kiosk lady', 2, 'stand'], ['play', 'HIDE AND SEEK', 'a very good hider', 6, 'run'], ['kitchen', 'PANCAKES', 'the pancake queue', 6, 'queue'], ['tent', 'SOMEBODY IS ASLEEP', 'somebody asleep', 1, 'stand']], last: ['THE ONE WHO GOT LOST', 'the one who got lost'] },
];
export const WARM = { house: 1, sauna: 1.25, fire: 1.1, kitchen: 1.2, tent: 0 }, GAP = [88, 158, 226, 298, 366, 436, 506];

export function createWorld(place, seed) {
  const r = rng(seed), P = PLACES[place], stops = [], people = [], lifts = []; let side = r() < 0.5 ? -1 : 1;
  P.stops.forEach(([kind, tag, who, n, move], i) => {
    const s = { kind, tag, who, x: side * (WARM[kind] ? 14 + r() * 15 : 2 + r() * 22), z: GAP[i] + (r() - 0.5) * 16, r: { lake: 24, dance: 9, table: 11, cars: 12, play: 13 }[kind] || 8, i }; if (r() < 0.82) side = -side; stops.push(s);
    if (WARM[kind]) lifts.push({ x: s.x, z: s.z, r: 12.5, k: WARM[kind] });
    for (let k = 0; k < n; k++) { const a = k / n * 6.283 + r(), R = { ring: s.r * 0.62, sit: 7.5, stand: 6.5, queue: 0, walk: 11, run: 12, float: 0 }[move]; people.push({ stop: i, who, move, a, R: move === 'ring' ? R * (kind === 'lake' ? 0.5 + r() * 0.5 : 1) : R, sp: move === 'ring' ? (kind === 'lake' ? 0.22 : 0.5) * (r() < 0.2 ? -1 : 1) : 0.3 + r() * 0.5, ox: move === 'queue' ? 7 + k * 1.7 : move === 'sit' && kind === 'table' ? -7 + k * 2 : 0, oz: move === 'queue' ? 2 : kind === 'table' ? (k % 2 ? 2.2 : -2.2) : 0, cx: s.x, cz: s.z, x: 0, z: 0, wave: 0, kid: P.id === 'school' && k > 0 }); }
  });
  // and the emptiest part of the map has one person in it
  const m = { kind: 'marsh', tag: P.last[0], who: P.last[1], x: (r() < 0.5 ? -1 : 1) * (12 + r() * 26), z: 590 + r() * 60, r: 0, i: stops.length }; stops.push(m); people.push({ stop: m.i, who: m.who, move: 'walk', a: r() * 6, R: 8, sp: 0.4, ox: 0, oz: 0, cx: m.x, cz: m.z, x: 0, z: 0, wave: 0, kid: P.id === 'school' });
  const W = { P, place, seed, stops, people, lifts }; W.lakes = stops.filter((s) => s.kind === 'lake' || s.kind === 'boat').map((s) => [s.x, s.z, 27, 24]); crowd(W, 0, null); return W;
}
export function crowd(W, t, m) {
  for (const p of W.people) {
    let x = p.cx + p.ox, z = p.cz + p.oz; if (p.move === 'ring') { const a = p.a + t * p.sp; x += Math.cos(a) * p.R; z += Math.sin(a) * p.R; } else if (p.move === 'walk') { x += Math.cos(p.a + t * 0.09) * p.R; z += Math.sin(p.a + t * 0.09) * p.R; } else if (p.move === 'run') { x += Math.cos(p.a + t * p.sp) * p.R * (0.6 + 0.4 * Math.sin(t * 0.7 + p.a)); z += Math.sin(p.a + t * p.sp) * p.R; } else if (p.move === 'stand' || (p.move === 'sit' && !p.ox && !p.oz)) { x += Math.cos(p.a) * p.R; z += Math.sin(p.a) * p.R; }
    p.x = x; p.z = z; if (m) { const d = Math.hypot(m.x - x, m.z - z); p.wave += ((d < 62 ? 1 : 0) - p.wave) * 0.12; }
  }
}
export const inLake = (W, x, z) => W.lakes.some(([a, b, c, d]) => ((x - a) / c) ** 2 + ((z - b) / d) ** 2 < 1);
export function hill(W, x, z) { const e = Math.max(0, Math.abs(x) - 55); let h = Math.sin(x * 0.03 + z * 0.017) * 1.6 + Math.sin(x * 0.07 - z * 0.041) * 0.8 + e * 0.16 + Math.max(0, z - 760) * 0.06; for (const [a, b, c, d] of W.lakes) { const q = Math.sqrt(((x - a) / c) ** 2 + ((z - b) / d) ** 2); h = mix(-1.2, h, cl((q - 0.9) / 0.5, 0, 1)); } if (z > 560 && z < 740) h *= 0.3; return h; }
export function nearest(W, x, z) { let b = null, d = 1e9; for (const p of W.people) { const q = Math.hypot(p.x - x, p.z - z); if (q < d) { d = q; b = p; } } return { p: b, d }; }

// ── the radar: the dot goes west by itself, and you say which empty area ──
export const createRadar = () => ({ t: 0, x: 0, y: 0, vy: 0, way: [], turns: 0, pick: null });
/** x runs 0 → 1. `ys` is where the three areas are, in the same measure as y. */
export function stepRadar(R, dt, stick, ys) {
  R.t += dt; R.x = cl(R.t / RADAR, 0, 1); let i = 0; ys.forEach((y, k) => { if (Math.abs(y - R.y) < Math.abs(ys[i] - R.y)) i = k; }); R.near = i;
  const pull = cl((R.x - 0.72) / 0.2, 0, 1), want = mix(stick * 62, (ys[i] - R.y) * 2.4, pull); if (Math.abs(stick) > 0.35 && !R.held) R.turns++; R.held = Math.abs(stick) > 0.35;
  R.vy += (want - R.vy) * Math.min(1, dt * 5); R.y = cl(R.y + R.vy * dt, Math.min(...ys) - 30, Math.max(...ys) + 30); if (!R.way.length || R.t - R.way.at(-1)[2] > 0.1) R.way.push([R.x, R.y, R.t]); if (R.x >= 1) R.pick = i;
}

// ── the flight ──
export const createFlight = (W) => ({ W, t: 0, x: 0, y: 44, z: 0, vx: 0, vy: -1, lift: 0, near: 99, who: null, way: [], events: [], closest: 1e9, closestWho: null, met: -1, lifted: 0, down: false, d: 0 });
export function stepFlight(F, dt, c) {
  F.events.length = 0; if (F.down) return; const W = F.W; F.t += dt; crowd(W, F.t, F);
  const hold = F.t < 1.2, sx = hold ? 0 : c.x, sy = hold ? 0 : c.y; F.vx += ((sx * 25 - Math.max(0, Math.abs(F.x) - WIDE + 8) * Math.sign(F.x) * 2.4) - F.vx) * Math.min(1, dt * 3.4);
  let L = 0; for (const l of W.lifts) { const q = Math.hypot(l.x - F.x, (l.z + 3 - F.z) * 0.75); if (q < l.r) L = Math.max(L, l.k * (1 - (q / l.r) ** 2 * 0.55)); } if (L > 0 && !F.lift) { F.events.push({ type: 'lift' }); F.lifted++; } F.lift = L;
  const sink = hold ? -1 : sy >= 0 ? mix(-3.7, -2.5, sy) : mix(-3.7, -14, -sy), late = Math.max(0, F.z - END + 60) * 0.12, want = L ? 27 * L * cl((TOP - F.y) / 14, 0, 1) + (sy < 0 ? sy * 14 : 0) : sink - late; F.vy += (want - F.vy) * Math.min(1, dt * (L ? 4.2 : 2.6));
  F.x += F.vx * dt; F.y += F.vy * dt; F.z += SPEED * dt; const n = nearest(W, F.x, F.z); F.near = n.d; F.who = n.p; const low = Math.hypot(n.d, F.y * 0.8); if (low < F.closest) { F.closest = low; F.closestWho = n.p; }
  for (const s of W.stops) if (s.i > F.met && s.z - F.z < 78) { F.met = s.i; F.events.push({ type: 'meet', s }); }
  if (!F.way.length || F.t - F.way.at(-1)[3] > 0.12) F.way.push([F.x, F.y, F.z, F.t]);
  const g = hill(W, F.x, F.z), roof = W.stops.find((s) => ['house', 'sauna', 'church', 'kitchen', 'bus'].includes(s.kind) && Math.abs(s.x - F.x) < 5.5 && Math.abs(s.z - F.z) < 5 && F.y < g + (s.kind === 'church' ? 13 : 6));
  if (F.y <= g + 0.6 || roof) { F.down = true; F.y = Math.max(F.y, g + 0.6); F.d = roof ? 0 : n.d; F.ok = !roof && n.d >= NEAR; F.way.push([F.x, F.y, F.z, F.t]); F.events.push({ type: 'down', ok: F.ok, d: F.d, who: n.p.who }); }
}
/** a pair of hands for the tests and the film: rides the warm air, then looks for room */
export function pilot(F, skill = 1) {
  const W = F.W, up = W.lifts.filter((l) => l.z > F.z - 2 && l.z < F.z + 105).sort((a, b) => a.z - b.z)[0]; let gx, sy = 1;
  if (skill && up && F.y < 47 && F.z < 540) gx = up.x; else { const zz = F.z < 520 ? F.z + 45 : F.z + 26; let best = -1; gx = 0; for (let x = -44; x <= 44; x += 4) { const d = nearest(W, x, zz).d - Math.abs(x - F.x) * 0.15; if (d > best) { best = d; gx = x; } } if (skill && F.z > 535) { const t = Math.max(0.3, F.y / 14), n = nearest(W, F.x, F.z + SPEED * t).d; if (n > 58 || F.z > 660) sy = -1; } }
  if (!skill) gx = 0; return { x: cl((gx - F.x) / 9 - F.vx * 0.045, -1, 1), y: sy };
}
export function verdict(d, who, ok) { return ok ? `Missed ${who} by ${Math.round(d)} metre${Math.round(d) === 1 ? '' : 's'}.` : 'The map said empty.'; }
