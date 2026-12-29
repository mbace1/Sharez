// The rules, and nothing else: no page, no canvas, no clock, no sound. The same seed and
// the same taps give the same game, which is what lets test/core.mjs play whole weeks in
// bare node. Distances are "stage" units: a phone is 360 of them wide, and H tall.
//
//   const g = createGame({ seed, H });
//   tap(g, x, y);  step(g, 1 / 60);  for (const e of g.events) …   (events last one step)

export const HEARTS = 3, SAUNAS = 5;
export const TUNE = {
  heartSpeed: 460, bloomR: 44, chainR: 35, grow: 0.2, hold: 0.5, fade: 0.22,
  speed: 27, perDay: 1.085, maxSpeed: 150, chainForSauna: 4, sulk: 2.2, shock: 1.5,
};

// longitude, latitude → stage. The camera stands over the Baltic and looks north, so the
// south is near and wide. x does not depend on H; y is stretched to the glass.
export function project(lon, lat, H = 780) {
  const Z = Math.max(5, lat - 50);
  return [180 + (lon - 27.5) * 0.46 * 670 / Z, (-335 + 10094 / Z) * H / 780];
}
const SITES = [[26.4, 61.25], [23.4, 61.6], [27.4, 62.95], [25.5, 64.75], [25.9, 66.6]];
export const LADOGA = [31.5, 60.85];

export const DAYS = [
  ['MONDAY', 'One missile. Maybe two.'],
  ['TUESDAY', 'Cloudy, with missiles.'],
  ['WEDNESDAY', 'Some have started to loop.'],
  ['THURSDAY', 'Blue ones go home. Let them.'],
  ['FRIDAY', 'Parts may fall off.'],
  ['SATURDAY', 'Quick ones. It is the weekend.'],
  ['SUNDAY', 'A big one. It needs two hearts.'],
];
const LATER = ['More of the same.', 'The forecast is missiles.', 'Coffee is on.', 'Still under control, they say.', 'Bring the washing in.', 'Sauna at six.', 'It is only weather.'];
// what each day throws, in the first week: every new kind gets a day to itself
const WEEK = [
  ['plain', 'plain'],
  ['plain', 'plain', 'plain', 'plain'],
  ['loop', 'plain', 'loop', 'plain', 'plain'],
  ['back', 'plain', 'plain', 'back', 'loop', 'plain'],
  ['split', 'plain', 'split', 'plain', 'split', 'back'],
  ['quick', 'quick', 'plain', 'quick', 'loop', 'quick', 'quick'],
  ['plain', 'loop', 'big', 'plain', 'quick', 'split', 'plain'],
];
// the officer: the whole sentence on the first day and every third day after, less and less between
export const callFor = (day) => (day % 3 === 0 ? 'line' : ['also', 'offon', 'short', 'cansee', 'again'][(day - 1 - Math.floor(day / 3)) % 5]);

const rnd = (g) => { g.s = (g.s + 0x6d2b79f5) | 0; let t = Math.imul(g.s ^ (g.s >>> 15), 1 | g.s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

export function createGame({ seed = 1, H = 780 } = {}) {
  const g = { s: seed | 0, H, t: 0, day: -1, state: 'play', score: 0, loved: 0, lost: 0, best: 0, missiles: [], hearts: [], blooms: [], sulks: [], queue: [], events: [], id: 0, gap: 0, called: false,
    saunas: SITES.map(([lon, lat]) => ({ lon, lat, x: 0, y: 0, up: true })) };
  layout(g, H); nextDay(g); return g;
}
/** a phone turned, or the address bar went: everything keeps its place on the map */
export function layout(g, H) {
  const k = H / g.H; g.H = H;
  for (const s of g.saunas) [s.x, s.y] = project(s.lon, s.lat, H);
  for (const o of [...g.missiles, ...g.blooms]) o.y *= k;
  for (const h of g.hearts) { h.y *= k; h.ty *= k; h.sy *= k; }
}
export const dayName = (day) => DAYS[day % 7][0];
export const dayLine = (day) => (day < 7 ? DAYS[day][1] : LATER[(day * 5) % LATER.length]);

function nextDay(g) {
  g.day++; g.called = false;
  let list = WEEK[g.day];
  if (!list) {
    const n = Math.min(70, 6 + Math.round((g.day - 6) * 1.5)), bag = ['plain', 'plain', 'loop', 'loop', 'back', 'split', 'quick', 'quick', 'big'];
    list = Array.from({ length: n }, () => bag[Math.floor(rnd(g) * bag.length)]);
  }
  // they come in bunches, and the bunches get tighter: that is where a chain is
  let t = g.day === 0 ? 0.7 : 2.4; const bunch = Math.min(6, 1 + Math.floor((g.day + 1) / 2));
  g.queue = list.map((kind, i) => { const at = t; t += (i + 1) % bunch ? Math.max(0.18, 0.8 - g.day * 0.035) : g.day === 0 ? 8.5 : Math.max(0.9, 4.6 - g.day * 0.22); return { kind, at }; });
  g.dayT = 0; g.events.push({ type: 'day', day: g.day });
}

function spawn(g, kind) {
  const [lx, ly] = project(...LADOGA, g.H), spread = (rnd(g) - 0.5) * 44, y = ly + (30 + rnd(g) * 70) * g.H / 780;
  const speed = Math.min(TUNE.maxSpeed, TUNE.speed * Math.pow(TUNE.perDay, g.day)) * ({ quick: 1.65, big: 0.62, back: 1.1, bit: 1.2 }[kind] || 1);
  const m = { id: ++g.id, kind, x: 455, y, lost: false, speed, hp: kind === 'big' ? 2 : 1, r: kind === 'big' ? 17 : kind === 'bit' ? 7 : 10, lakeX: lx + 8, lakeY: ly + spread * 0.6, age: 0, wob: rnd(g) * 6.28, wobF: 1.6 + rnd(g) * 1.3, a: 0, turn: 0, travelled: 0, home: false, safe: 0, shock: 0 };
  m.a = Math.atan2(m.lakeY - y, m.lakeX - m.x); g.missiles.push(m); g.events.push({ type: 'launch', m });
  return m;
}
const pick = (g) => { const up = g.saunas.filter((s) => s.up); return up[Math.floor(rnd(g) * up.length)] || null; };
const turnTo = (a, b, max) => { let d = ((b - a + Math.PI) % 6.283185 + 6.283185) % 6.283185 - Math.PI; return a + Math.max(-max, Math.min(max, d)); };

/** send a heart to a place. False when there is none to send. */
export function tap(g, x, y) {
  if (g.state !== 'play') return false;
  if (!g.missiles.some((m) => m.lost)) { g.events.push({ type: 'early', x, y }); return false; }   // it is still under control, they say
  if (heartsLeft(g) <= 0) { g.events.push({ type: 'empty', x, y }); return false; }
  let from = null, best = 1e9;
  for (const s of g.saunas) if (s.up) { const d = Math.hypot(s.x - x, s.y - y); if (d < best) { best = d; from = s; } }
  if (!from) return false;
  const h = { id: ++g.id, x: from.x, y: from.y, sx: from.x, sy: from.y, tx: x, ty: y, d: Math.max(1, best), gone: 0 };
  g.hearts.push(h); g.events.push({ type: 'send', h }); return true;
}
export const heartsLeft = (g) => HEARTS - g.hearts.length - g.blooms.filter((b) => b.own).length - g.sulks.length;
export const radius = (b) => (b.t < TUNE.grow ? b.r * (1 - (1 - b.t / TUNE.grow) ** 2) : b.t < TUNE.grow + TUNE.hold ? b.r : b.r * Math.max(0, 1 - (b.t - TUNE.grow - TUNE.hold) / TUNE.fade));

function love(g, m, b) {
  m.safe = 0.45; m.hp--; b.met = true;
  if (m.hp > 0) { g.events.push({ type: 'half', m }); return; }
  m.dead = true;
  const c = b.chain; c.n++;
  if (m.home || m.kind === 'back') { c.n--; g.events.push({ type: 'pity', m }); return; }
  const pts = 100 * c.n * (m.kind === 'split' || m.kind === 'big' ? 2 : 1);
  g.score += pts; g.loved++; g.best = Math.max(g.best, c.n);
  g.events.push({ type: 'loved', m, n: c.n, pts });
  g.blooms.push({ x: m.x, y: m.y, r: TUNE.chainR, t: 0, own: false, chain: c });
  if (c.n === TUNE.chainForSauna) {
    const s = g.builtDay !== g.day && g.saunas.find((q) => !q.up);     // one a day: they are not made of nothing
    if (s) { s.up = true; g.builtDay = g.day; g.events.push({ type: 'built', s }); } else { g.score += 500; g.events.push({ type: 'bonus', x: m.x, y: m.y }); }
  }
}

export function step(g, dt) {
  g.events.length = 0; g.t += dt;
  if (g.state !== 'play') return g;
  g.dayT += dt;
  while (g.queue.length && g.queue[0].at <= g.dayT) spawn(g, g.queue.shift().kind);

  for (const h of g.hearts) {
    h.gone += TUNE.heartSpeed * dt; const k = Math.min(1, h.gone / h.d); h.x = h.sx + (h.tx - h.sx) * k; h.y = h.sy + (h.ty - h.sy) * k;
    if (k >= 1) { h.done = true; const b = { x: h.tx, y: h.ty, r: TUNE.bloomR, t: 0, own: true, chain: { n: 0 } }; g.blooms.push(b); g.events.push({ type: 'bloom', b }); }
  }
  g.hearts = g.hearts.filter((h) => !h.done);

  for (const m of [...g.missiles]) {
    m.age += dt; m.safe = Math.max(0, m.safe - dt); m.shock = Math.max(0, m.shock - dt); m.travelled += m.speed * dt;
    let v = m.speed;
    if (!m.lost) {
      v = 62;                                                   // in their own air it flies like the brochure
      m.a = turnTo(m.a, Math.atan2(m.lakeY - m.y, m.lakeX - m.x), 2 * dt);
      if (m.x <= m.lakeX) {
        m.lost = true; m.travelled = 0; m.to = pick(g); m.a += (rnd(g) - 0.5) * 2.4; m.shock = TUNE.shock;      // off it goes, any way at all, and no heart gets through the sparks yet m.loopAt = 34 + rnd(g) * 30;
        m.via = m.kind === 'back' ? null : { x: 120 + rnd(g) * 215, y: g.H * (0.45 + rnd(g) * 0.5), until: 40 + rnd(g) * 70 };       // somewhere else first
        g.events.push({ type: 'lost', m, first: !g.called }); g.called = true;
      }
    } else {
      if (m.to && !m.to.up) m.to = pick(g);
      m.wob += m.wobF * dt;
      if (m.via && (m.travelled > m.via.until || Math.hypot(m.via.x - m.x, m.via.y - m.y) < 20)) m.via = null;
      const tx = m.via ? m.via.x : m.home ? 520 : m.to ? m.to.x : 180, ty = m.via ? m.via.y : m.home ? m.homeY : m.to ? m.to.y : 200;
      const far = Math.hypot(tx - m.x, ty - m.y), want = Math.atan2(ty - m.y, tx - m.x) + Math.sin(m.wob) * 0.85 * Math.min(1, far / 90) * (m.kind === 'quick' ? 0.5 : 1);
      if (m.loop > 0) { const w = 3.4 * dt; m.a += w * m.loopDir; m.loop -= w; v *= 1.25; }
      else m.a = turnTo(m.a, want, (m.home ? 2.4 : 1.9 + v / 40) * dt);
      if (m.kind === 'loop' && !(m.loop > 0) && m.travelled > m.loopAt && far > 60) { m.loop = 6.283; m.loopDir = rnd(g) < 0.5 ? -1 : 1; m.loopAt = m.travelled + 80 + rnd(g) * 40; }
      if (m.kind === 'back' && !m.home && (m.travelled > 95 || far < 48)) { m.home = true; m.homeY = m.y; g.events.push({ type: 'turn', m }); }
      if (m.kind === 'split' && (m.travelled > 75 || (!m.via && far < 45))) {
        m.dead = true; g.events.push({ type: 'split', m });
        for (const d of [-1, 1]) { const b = spawn(g, 'bit'); g.events.pop(); Object.assign(b, { x: m.x, y: m.y, a: m.a + d * 0.9, lost: true, to: pick(g), safe: 0.25, shock: 0, via: null, loopAt: 1e9 }); }
        continue;
      }
      if (m.home && m.x > 390) { m.dead = true; g.score += 300; g.events.push({ type: 'returned', m }); continue; }
      if (!m.home && !m.via && m.kind !== 'back' && m.to && far < 11) {
        m.dead = true; m.to.up = false; g.lost++; g.events.push({ type: 'hit', m, s: m.to });
        if (!g.saunas.some((s) => s.up)) { g.state = 'over'; g.events.push({ type: 'over' }); }
        continue;
      }
    }
    m.x += Math.cos(m.a) * v * dt; m.y += Math.sin(m.a) * v * dt;
  }

  for (const b of [...g.blooms]) {
    b.t += dt; const r = radius(b);
    if (b.t < TUNE.grow + TUNE.hold) for (const m of g.missiles) if (!m.dead && m.lost && !m.safe && !m.shock && Math.hypot(m.x - b.x, m.y - b.y) < r + m.r * 0.8) love(g, m, b);
  }
  // a heart that found nobody takes longer to come back: aiming beats covering one spot by the lake
  g.sulks = g.sulks.map((t) => t - dt).filter((t) => t > 0);
  for (const b of g.blooms) if (b.own && !b.chain.n && !b.met && b.t >= TUNE.grow + TUNE.hold + TUNE.fade) g.sulks.push(TUNE.sulk);
  g.blooms = g.blooms.filter((b) => b.t < TUNE.grow + TUNE.hold + TUNE.fade);
  g.missiles = g.missiles.filter((m) => !m.dead);
  if (g.state === 'play' && !g.queue.length && !g.missiles.length && !g.hearts.length) { g.events.push({ type: 'cleared', day: g.day }); nextDay(g); }
  return g;
}
