// The flight, and nothing else: no page, no three.js, no clock. You are the missile.
// x is east, y is up, z is south; one degree of latitude is K units, so Finland is about
// six kilometres of flying from Hanko to Inari. test/fly.mjs plays whole flights in node.
import MAP from './map.js?v=1';
import { LAYERS } from './layers.js?v=1';

export const K = 560, FULL = 60;
export const at = (lon, lat) => [(lon - 27.5) * 0.46 * K, (62 - lat) * K];
export const FLY = { speed: 88, boost: 1.6, turn: 1.45, climb: 0.62, roof: 170, floor: 5, start: 50, heart: 0.6, low: 24, radar: 210, seen: 46 };

export const TOWNS = [['LAPPEENRANTA', 28.1, 61.03], ['SAVONLINNA', 28.7, 61.95], ['JOENSUU', 29.85, 62.62], ['KUOPIO', 27.25, 62.98], ['KAJAANI', 27.9, 64.15], ['OULU', 25.75, 64.95], ['ROVANIEMI', 25.8, 66.5], ['INARI', 26.6, 68.75], ['VAASA', 22.0, 62.98], ['JYVASKYLA', 25.5, 62.35], ['TAMPERE', 23.6, 61.6], ['TURKU', 22.6, 60.6], ['HELSINKI', 24.9, 60.38], ['KOTKA', 26.8, 60.65]];
// what a place wants of you: how near, and how low
export const KINDS = {
  sauna: { reach: 62, high: 80, pts: 500 },
  depot: { reach: 62, high: 62, pts: 900 },       // the ammunition goes up as flowers and throws you on
  camp: { reach: 60, high: 80, pts: 600 },        // come in under the radar and it pays double
  fisher: { reach: 42, high: 46, pts: 400 },      // he takes you for a pike, and shares his lunch
};
export const SPOTS = [['depot', 'AMMO DEPOT 7', 30.6, 61.95], ['depot', 'AMMO DEPOT 12', 28.95, 60.9], ['depot', 'AMMO DEPOT 3', 30.6, 64.45],
  ['camp', 'NATO CAMP MOOSE', 27.2, 61.72], ['camp', 'NATO CAMP PINE', 23.7, 63.45], ['camp', 'NATO CAMP FROST', 26.9, 67.45],
  ['fisher', 'FISHERMAN PENTTI', 28.25, 61.27], ['fisher', 'FISHERMAN REIJO', 25.6, 61.9], ['fisher', 'FISHERMAN OLAVI', 27.2, 64.35], ['fisher', 'FISHERMAN AIMO', 27.9, 68.98]];
export const FELLS = [[24.2, 67.7, 150, 70], [23.9, 68.05, 190, 92], [25.2, 67.3, 120, 48], [27.6, 68.1, 140, 60], [28.3, 68.4, 110, 44], [21.9, 68.95, 170, 105], [27.1, 67.1, 95, 38], [29.8, 63.1, 85, 34]].map(([lon, lat, r, h]) => { const [x, z] = at(lon, lat); return { x, z, r, h }; });

// ── what is underneath ── 0 sea, 1 Finland, 2 Russia, 3 a neighbour, 4 a lake
const CELL = 8, [X0, Z0] = at(9, 71.6), [X1, Z1] = at(43, 58.2), NX = Math.ceil((X1 - X0) / CELL), NZ = Math.ceil((Z1 - Z0) / CELL);
let mask = null;
function fill(ring, v) {
  const p = []; let lo = 1e9, hi = -1e9; for (let i = 0; i < ring.length; i += 2) { const [x, z] = at(ring[i], ring[i + 1]), q = [(x - X0) / CELL, (z - Z0) / CELL]; p.push(q); lo = Math.min(lo, q[1]); hi = Math.max(hi, q[1]); }
  for (let j = Math.max(0, Math.ceil(lo - 0.5)); j < Math.min(NZ, hi); j++) { const y = j + 0.5, xs = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; if (a[1] <= y !== b[1] <= y) xs.push(a[0] + (y - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); } xs.sort((a, b) => a - b); for (let k = 0; k + 1 < xs.length; k += 2) { const a = Math.max(0, Math.round(xs[k])), b = Math.min(NX, Math.round(xs[k + 1])); if (b > a) mask.fill(v, j * NX + a, j * NX + b); } }
}
export function under(x, z) {
  if (!mask) { mask = new Uint8Array(NX * NZ); for (const n of ['Norway', 'Sweden', 'Estonia', 'Latvia', 'Lithuania', 'Belarus', 'Denmark']) (MAP[n] || []).forEach((r) => fill(r, 3)); MAP.Russia.forEach((r) => fill(r, 2)); MAP.Finland.forEach((r) => fill(r, 1)); MAP.lakes.forEach((r) => fill(r, 4)); }
  const i = Math.floor((x - X0) / CELL), j = Math.floor((z - Z0) / CELL); return i < 0 || j < 0 || i >= NX || j >= NZ ? 0 : mask[j * NX + i];
}
export function ground(x, z) { let y = 0; for (const f of FELLS) { const d = Math.hypot(x - f.x, z - f.z); if (d < f.r) y = Math.max(y, f.h * (1 - d / f.r)); } return y; }

/** the nearest open water to a point, with room round it: where a fisherman sits */
export function water(x, z) {
  for (let r = 0; r < 700; r += 12) for (let k = 0; k < Math.max(1, r / 6); k++) { const a = k * 2.4, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (under(px, pz) !== 4) continue; let open = true; for (let i = 0; i < 8; i++) if (under(px + Math.cos(i * 0.785) * 26, pz + Math.sin(i * 0.785) * 26) !== 4) open = false; if (open) return [px, pz]; }
  return [x, z];
}
// ── the woods ── one tree or none to a square, always the same one
export const WOOD = 25;
const hash = (i, j, k = 0) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 2147483629) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const homes = [...TOWNS.map(([, lon, lat]) => [...at(lon, lat), 82]), ...SPOTS.filter((s) => s[0] !== 'fisher').map(([, , lon, lat]) => [...at(lon, lat), 74])];
/** the main road goes round the towns in order, and so do the hearts */
export const ROADS = TOWNS.map(([, lon, lat], i) => { const [ax, az] = at(lon, lat), n = TOWNS[(i + 1) % TOWNS.length], [bx, bz] = at(n[1], n[2]), l = Math.hypot(bx - ax, bz - az); return { ax, az, bx, bz, l, ux: (bx - ax) / l, uz: (bz - az) / l }; });
export const offRoad = (x, z) => { let d = 1e9; for (const r of ROADS) { const u = Math.max(0, Math.min(r.l, (x - r.ax) * r.ux + (z - r.az) * r.uz)); d = Math.min(d, Math.hypot(r.ax + r.ux * u - x, r.az + r.uz * u - z)); } return d; };
export function tree(i, j) {
  const thick = 0.42 + 0.34 * Math.sin(i * 0.19 + Math.sin(j * 0.13) * 2) * Math.cos(j * 0.17); if (hash(i, j) > thick) return null;
  const x = (i + 0.15 + hash(i, j, 1) * 0.7) * WOOD, z = (j + 0.15 + hash(i, j, 2) * 0.7) * WOOD, on = under(x, z); if (on === 0 || on === 4) return null;
  for (const [a, b, c] of homes) if (Math.abs(a - x) < c && Math.abs(b - z) < c && Math.hypot(a - x, b - z) < c) return null;
  if (offRoad(x, z) < 11) return null;
  const y = ground(x, z); if (y > 26) return null;
  return { x, y, z, h: 11 + hash(i, j, 3) * 13 - y * 0.2, on, birch: on !== 2 && hash(i, j, 4) < 0.2 };
}

let spots = null;
export function createFlight({ layer = 'summer' } = {}) {
  spots ||= SPOTS.map(([kind, name, lon, lat]) => { const [a, b] = at(lon, lat), [x, z] = kind === 'fisher' ? water(a, b) : [a, b]; return { kind, name, x, z }; });
  const [x, z] = at(35.15, 60.7), saunas = TOWNS.map(([name, lon, lat]) => { const [sx, sz] = at(lon, lat); return { kind: 'sauna', name, x: sx, z: sz, got: false }; }), places = [...saunas, ...spots.map((s) => ({ ...s, got: false, seen: false }))];
  const hearts = []; saunas.forEach((s, i) => { const n = saunas[(i + 1) % saunas.length], d = Math.hypot(n.x - s.x, n.z - s.z), c = Math.min(9, Math.round(d / 75)); for (let k = 1; k <= c; k++) { const u = 0.5 + (k - (c + 1) / 2) * 34 / d, side = Math.sin(k / (c + 1) * Math.PI * 2) * 22; hearts.push({ x: s.x + (n.x - s.x) * u - (n.z - s.z) / d * side, z: s.z + (n.z - s.z) * u + (n.x - s.x) / d * side, y: 0, got: false }); } });
  for (const [i, h] of hearts.entries()) h.y = ground(h.x, h.z) + 30 + Math.sin(i * 0.9) * 8;
  const strays = [[28.5, 61.5], [28.9, 62.35], [26.9, 63.6], [26.4, 65.8], [26.3, 67.6], [23.8, 62.6], [24.6, 61.9], [23.7, 60.9], [26.0, 60.8], [24.7, 64.2]].map(([lon, lat], i) => { const [cx, cz] = at(lon, lat); return { cx, cz, x: cx, y: 45, z: cz, h: 0, a: i, r: 48 + i % 3 * 14, w: i % 2 ? 1 : -1, with: 0 }; });
  return { layer, rules: LAYERS[layer].rules, places, windX: 0, windZ: 0, free: 0, km: 0, t: 0, mode: 'launch', x, y: 4, z, h: -1.5, p: 0.5, roll: 0, v: 40, fuel: FLY.start, score: 0, best: 1, hearts, strays, friends: 0, got: 0, stun: 0, shock: 0, boost: false, past: [], events: [], end: '', on: 2, told: {}, chute: 0 };
}
const wrap = (a) => ((a + Math.PI) % 6.283185 + 6.283185) % 6.283185 - Math.PI;
export const bearing = (f, o) => wrap(Math.atan2(o.x - f.x, f.z - o.z) - f.h);
export const nearest = (f) => f.places.filter((s) => !s.got).sort((a, b) => Math.hypot(a.x - f.x, a.z - f.z) - Math.hypot(b.x - f.x, b.z - f.z))[0] || null;
function land(f, end) { if (f.end) return; f.end = end; f.mode = 'land'; f.chute = 0; if (end === 'all') f.score += Math.round(f.fuel) * 50; if (end === 'home') f.score += 1500; f.events.push({ type: 'land', end }); }

/** input: x and y from -1 to 1 (y up climbs), boost */
export function fly(f, dt, input = {}) {
  f.events.length = 0; f.t += dt; const ev = (type, o) => f.events.push({ type, ...o });
  let sx = Math.max(-1, Math.min(1, input.x || 0)), sy = Math.max(-1, Math.min(1, input.y || 0)); f.boost = false;
  const [lx] = at(31.7, 60.9), [, lz] = at(31.7, 60.9);
  if (f.mode === 'over') return f;
  if (f.mode === 'launch') {                                    // under control: it goes where it was told, near enough
    sx = sx * 0.35 + Math.max(-1, Math.min(1, bearing(f, { x: lx, z: lz }) * 2)); sy = f.t < 2.2 ? 0.9 : (62 - f.y) / 40 + sy * 0.3;
    if (f.x < lx + 90) { f.mode = 'lost'; f.shock = 2.6; ev('lost'); }
  } else if (f.mode === 'lost') {                               // nobody is flying it
    f.shock -= dt; sx = Math.max(-1, Math.min(1, bearing(f, f.places[0]))) * 0.6 + Math.sin(f.t * 5) * 0.8; sy = (60 - f.y) / 50 + Math.sin(f.t * 7) * 0.7;
    if (f.shock <= 0) { f.mode = 'free'; ev('free'); }
  } else if (f.mode === 'free') { f.boost = !!input.boost || f.free > 0; f.fuel -= f.free > 0 ? 0 : dt * (f.boost ? 2 : 1) * f.rules.burn; f.free = Math.max(0, f.free - dt); if (f.fuel <= 0) { f.fuel = 0; land(f, 'fuel'); } }
  // a light hand on the stick: nearly pointing at a place is pointing at it
  if (f.mode === 'free' && Math.abs(sx) < 0.6) for (const s of f.places) { if (s.got) continue; const d = Math.hypot(s.x - f.x, s.z - f.z); if (d > 420 || d < 60) continue; const b = bearing(f, s); if (Math.abs(b) < 0.3) { sx += b * 1.3; break; } }
  if (f.stun > 0) { f.stun -= dt; sy = 0.9; }

  const g0 = ground(f.x, f.z);
  if (f.mode === 'land') {
    f.chute += dt; f.v += (16 - f.v) * 2.2 * dt; f.h += 0.25 * dt; f.p += (-0.1 - f.p) * 2 * dt; f.roll *= 1 - 2 * dt; f.y += (g0 + 7 - f.y) * Math.min(1, 0.75 * dt) - 3 * dt; if (f.y < g0 + 5) f.y = g0 + 5;
    if (f.chute > 5.2) { f.mode = 'over'; ev('over'); }
  } else {
    // the map ends in weather: it turns you round
    const [w, n] = at(14, 70.6), [e, s] = at(38.5, 59.0); if (f.mode === 'free' && (f.x < w || f.x > e || f.z < n || f.z > s)) { const b = bearing(f, { x: 0, z: -500 }); if (Math.abs(b) > 0.5) sx = Math.sign(b) * 1.3; if (!f.edge) { f.edge = true; ev('edge'); } } else f.edge = false;
    f.h = wrap(f.h + sx * FLY.turn * dt * (f.boost ? 0.8 : 1)); f.roll += (sx * 0.85 - f.roll) * 5 * dt; f.p += (sy * FLY.climb - f.p) * 4.5 * dt;
    f.v += (FLY.speed * (f.boost ? FLY.boost : 1) * (f.stun > 0 ? 0.6 : 1) - f.v) * (f.mode === 'launch' ? 0.9 : 3) * dt; f.y += Math.sin(f.p) * f.v * dt;
    const g = ground(f.x, f.z) + FLY.floor; if (f.y < g) { f.y = g; f.p = Math.max(f.p, 0); } if (f.y > FLY.roof) { f.y = FLY.roof; f.p = Math.min(f.p, 0); }
  }
  const c = f.mode === 'land' ? 1 : Math.cos(f.p); f.x += Math.sin(f.h) * c * f.v * dt; f.z -= Math.cos(f.h) * c * f.v * dt; if (f.mode === 'free') f.km += f.v * dt * 0.22;
  const gust = f.mode === 'free' ? f.rules.wind * Math.max(0, Math.sin(f.t * 0.7) + Math.sin(f.t * 1.9) * 0.6) : 0; f.windX = gust * 0.9; f.windZ = gust * Math.sin(f.t * 0.23) * 0.6; f.x += f.windX * dt; f.z += f.windZ * dt;
  f.past.push([f.x, f.y, f.z, f.h]); if (f.past.length > 240) f.past.shift();

  for (const m of f.strays) {
    if (m.with) { const row = Math.ceil(m.with / 2), b = f.past[Math.max(0, f.past.length - 1 - row * 4)], side = (m.with % 2 ? 1 : -1) * (8 + row * 9),   // a V, out of the camera's way
      tx = b[0] + Math.cos(b[3]) * side, tz = b[2] + Math.sin(b[3]) * side, k = Math.min(1, 7 * dt); m.x += (tx - m.x) * k; m.y += (b[1] + 2 - m.y) * k; m.z += (tz - m.z) * k; m.h = b[3]; continue; }
    m.a += m.w * 0.9 * dt; m.x = m.cx + Math.cos(m.a) * m.r; m.z = m.cz + Math.sin(m.a) * m.r; m.y = ground(m.x, m.z) + 40 + Math.sin(m.a * 2.3) * 8; m.h = m.a + (m.w > 0 ? Math.PI : 0);
    if (f.mode === 'free' && !(m.wait > f.t) && Math.hypot(m.x - f.x, m.y - f.y, m.z - f.z) < 27) { m.with = ++f.friends; f.best = Math.max(f.best, 1 + f.friends); f.score += 200; ev('friend', { m }); }
  }
  const on = under(f.x, f.z); if (on !== f.on) { f.on = on; if (on === 3 && f.mode === 'free' && f.x < at(24, 60)[0] && f.z < at(24, 59.8)[1] && !f.told.swe) { f.told.swe = true; ev('sweden'); } }
  if (f.mode !== 'free') return f;

  for (const s of f.places) {
    if (s.got) continue; const d = Math.hypot(s.x - f.x, s.z - f.z), k = KINDS[s.kind];
    if (s.kind === 'camp' && !s.seen && d < FLY.radar && f.y > FLY.seen) { s.seen = true; ev('seen', { s }); }
    if (d > k.reach || f.y > k.high) continue;
    s.got = true; f.got++; const low = s.kind === 'sauna' && f.y < FLY.low, sneak = s.kind === 'camp' && !s.seen, pts = (k.pts * (sneak ? 2 : 1) + (low ? 250 : 0)) * (1 + f.friends); f.score += pts;
    f.fuel = Math.min(FULL, f.fuel + (s.kind === 'fisher' ? 7 : s.kind === 'sauna' ? f.rules.warm : 3)); if (s.kind === 'depot') f.free = 4;
    ev('place', { s, pts, low, sneak }); if (f.got === f.places.length) { land(f, 'all'); return f; }
  }
  for (const h of f.hearts) if (!h.got && Math.abs(h.x - f.x) < 15 && Math.abs(h.z - f.z) < 15 && Math.abs(h.y - f.y) < 15) { h.got = true; f.score += 50; f.fuel = Math.min(FULL, f.fuel + FLY.heart); ev('heart', { h }); }
  if (f.y < 30 + g0 && f.stun <= 0) {
    const i = Math.floor(f.x / WOOD), j = Math.floor(f.z / WOOD);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const t = tree(i + a, j + b); if (t && f.stun <= 0 && f.y < t.y + t.h && Math.hypot(t.x - f.x, t.z - f.z) < 2.2 + (1 - (f.y - t.y) / t.h) * 2.6) { f.stun = 0.7; f.fuel = Math.max(0.1, f.fuel - f.rules.tree); const m = f.strays.find((q) => q.with === f.friends && q.with); if (m) { m.with = 0; m.cx = f.x; m.cz = f.z; m.wait = f.t + 4; f.friends--; } ev('tree', { t, lost: !!m }); } }
  }
  if (f.got && f.x > at(33.4, 61)[0] && f.on === 2) land(f, 'home');
  return f;
}

/** a pilot for the title screen, the film and the tests: goes to the nearest thing it can turn to */
export function pilot(f, { low = 34, wobble = 0, boost = false, home = false, gain = 2.2 } = {}) {
  if (f.mode !== 'free') return {}; let to = f.aim;
  if (!to || to.got) { let best = 1e9; to = null; for (const s of f.places) if (!s.got) { const d = Math.hypot(s.x - f.x, s.z - f.z) * (1 + Math.abs(bearing(f, s)) * 0.35); if (d < best) { best = d; to = s; } } f.aim = to; f.wide = false; }
  if (home && f.got >= 2) { const [x, z] = at(35, 61); to = { x, z }; } if (!to) return {};
  const off = bearing(f, to), d = Math.hypot(to.x - f.x, to.z - f.z); if (d < 130 && Math.abs(off) > 0.9) f.wide = true; else if (d > 190) f.wide = false;   // too close to turn in: go past, come round
  const b = (f.wide ? 0 : off) + Math.sin(f.t * 1.7) * wobble, near = d < 170 && to.kind === 'fisher' ? 24 : low;
  return { x: b * gain, y: (near + ground(f.x + Math.sin(f.h) * 90, f.z - Math.cos(f.h) * 90) - f.y) / 18, boost: boost && Math.abs(b) < 0.2 };
}
