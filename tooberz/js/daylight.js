// DAYLIGHT — in the canyon the time of day is a PLACE (v19). You put in at misty dawn, run the
// middle at golden hour, and the storm breaks over the last big drop. Pure: metres in, light out.
// The view applies it; the sim never knows what the weather is.

const DAWN = {
  sun: '#ffd9c4', si: 3.6, dir: [22, 20, -7], h1: '#cfdcff', h2: '#a08078', hi: 1.0, lift: 1.15, env: .5,
  fog: '#d9bccb', fn: 16, ff: 105, w1: '#6fd0bd', w2: '#1f5766', exp: 1.0,
  // lift is how far you can see into the shaded rock
  sky: ['#6f8fd0', '#c4b1d6', '#f7d3c8'], cloud: '#fff1ea', puff: .7, rain: 0, shaft: .8,
};
const MORNING = {
  sun: '#fff0d4', si: 3.5, dir: [21, 24, -3], h1: '#cfe6ff', h2: '#c98d63', hi: 1.15, lift: .95, env: .6,
  fog: '#a9cbdc', fn: 40, ff: 170, w1: '#4fd6bb', w2: '#0a5660', exp: .98,
  sky: ['#1f62bd', '#7fb6dd', '#cfe6ee'], cloud: '#fffdf6', puff: .85, rain: 0, shaft: 1,
};
const GOLD = {
  sun: '#ffb260', si: 4.8, dir: [23, 21, -3], h1: '#a9c0e2', h2: '#c47e52', hi: 1.2, lift: .95, env: .5,
  fog: '#efa273', fn: 38, ff: 165, w1: '#48cdb8', w2: '#136680', exp: 1.02,
  sky: ['#33509c', '#cf8390', '#ffc472'], cloud: '#ffd3a0', puff: .8, rain: 0, shaft: .8,
};
const DUSKY = {
  sun: '#f0a27c', si: 5, dir: [17, 29, 5], h1: '#a2b4cc', h2: '#9a7266', hi: 1.3, lift: 1.1, env: .5,
  fog: '#96888c', fn: 26, ff: 130, w1: '#4ab3a5', w2: '#125062', exp: 1.0,
  sky: ['#2f3a66', '#84688c', '#ec7a62'], cloud: '#6e6674', puff: 1.2, rain: .15, shaft: .5,
};
const STORM = {
  sun: '#d3e2ea', si: 2.7, dir: [11, 27, 9], h1: '#a4bccb', h2: '#7e7468', hi: 1.35, lift: 1.05, env: .55,
  fog: '#647c8a', fn: 20, ff: 115, w1: '#4fa394', w2: '#0c343c', exp: 1.02,
  sky: ['#26343f', '#4c606e', '#7b919c'], cloud: '#34434f', puff: 1.5, rain: 1, shaft: 0,
};
// where on the river each light has fully arrived
const HOURS = [[20, DAWN], [130, MORNING], [235, GOLD], [345, GOLD], [415, DUSKY], [485, STORM], [600, STORM]];

const hex = c => { const n = parseInt(c.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => ((v / 255 + .055) / 1.055) ** 2.4); };   // mix as light, not as paint
const parse = hours => hours.map(([s, m]) => [s, Object.fromEntries(Object.entries(m).map(([k, v]) => [k, typeof v === 'string' ? hex(v) : k === 'sky' ? v.map(hex) : v]))]);
const canyon = parse(HOURS), LIT = new Map();        // a World Tour level brings a table of its own
const ease = (a, b, s) => { const t = Math.max(0, Math.min(1, (s - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, k) => Array.isArray(a) ? a.map((v, i) => mix(v, b[i], k)) : a + (b - a) * k;

/** The light s metres down the canyon. Colours are linear [r, g, b]. */
export function daylight(s, river = null) {
  const own = river?.level?.light; if (own && !LIT.has(own)) LIT.set(own, parse(own));
  const parsed = own ? LIT.get(own) : canyon; let i = 0;
  while (i < parsed.length - 2 && s > parsed[i + 1][0]) i++;
  const [s0, a] = parsed[i], [s1, b] = parsed[i + 1], t = Math.max(0, Math.min(1, (s - s0) / (s1 - s0))), k = t * t * (3 - 2 * t);
  const out = {};
  for (const key in a) out[key] = mix(a[key], b[key], k);
  // the sun has left the river and still has the tops of the walls
  out.rim = own ? 0 : ease(352, 395, s) * (1 - ease(446, 478, s));
  return out;
}

/** The light on the podium: whatever the weather was, the sun comes out, and it comes from where you are
 *  standing, so it is on their faces. The canyon has its golden hour back; a tour river keeps its own colours. */
const FACES = [13, 19, -22];
export function won(L, k, river = null) {
  if (!(k > 0)) return L;
  const warm = canyon.find(h => h[1].si === GOLD.si)[1], to = river?.level ? { si: Math.max(L.si, 3.3), hi: Math.max(L.hi, 1.2), sun: mix(L.sun, warm.sun, .25), rain: L.rain * .2 } : { ...warm, fog: mix(warm.fog, L.fog, .35) }, out = { ...L }, e = k * k * (3 - 2 * k);
  for (const key in to) if (key in L) out[key] = mix(L[key], to[key], e);
  out.dir = mix(L.dir, FACES, e); if ('rim' in L) out.rim = L.rim * (1 - e);
  return out;
}
