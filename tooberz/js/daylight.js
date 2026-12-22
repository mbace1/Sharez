// DAYLIGHT — in the canyon the time of day is a PLACE (v19). You put in at misty dawn, run the
// middle at golden hour, and the storm breaks over the last big drop. Pure: metres in, light out.
// The view applies it; the sim never knows what the weather is.

const DAWN = {
  sun: '#ffd9c4', si: 2.9, dir: [-22, 13, -20], h1: '#d3d8ff', h2: '#9a7480', hi: 1.0, env: .5,
  fog: '#d9bccb', fn: 16, ff: 105, w1: '#6fd0bd', w2: '#1f5766', exp: 1.0,
  sky: ['#6f8fd0', '#c4b1d6', '#f7d3c8'], cloud: '#fff1ea', puff: .7, rain: 0,
};
const MORNING = {
  sun: '#fff0d4', si: 3.5, dir: [18, 24, -21], h1: '#cfe6ff', h2: '#c98d63', hi: 1.15, env: .6,
  fog: '#a9cbdc', fn: 40, ff: 170, w1: '#4fd6bb', w2: '#0a5660', exp: .98,
  sky: ['#1f62bd', '#7fb6dd', '#cfe6ee'], cloud: '#fffdf6', puff: .85, rain: 0,
};
const GOLD = {
  sun: '#ffa04a', si: 4.8, dir: [24, 13, -16], h1: '#a5a4f0', h2: '#c06a3e', hi: 1.15, env: .5,
  fog: '#efa273', fn: 38, ff: 165, w1: '#38bba8', w2: '#0b3f5e', exp: 1.02,
  sky: ['#33509c', '#cf8390', '#ffc472'], cloud: '#ffd3a0', puff: .8, rain: 0,
};
const DUSKY = {
  sun: '#e8a888', si: 2.7, dir: [10, 18, -20], h1: '#92a0c8', h2: '#7c4f48', hi: 1.05, env: .5,
  fog: '#94808e', fn: 26, ff: 130, w1: '#46a99c', w2: '#0c3848', exp: 1.0,
  sky: ['#323f63', '#7a7088', '#c98f7e'], cloud: '#6e6674', puff: 1.2, rain: .15,
};
const STORM = {
  sun: '#c9dbef', si: 2.1, dir: [-14, 22, -18], h1: '#9fb9d2', h2: '#5d4a46', hi: 1.15, env: .55,
  fog: '#647c8a', fn: 20, ff: 115, w1: '#4fa394', w2: '#0c343c', exp: 1.02,
  sky: ['#26343f', '#4c606e', '#7b919c'], cloud: '#34434f', puff: 1.5, rain: 1,
};
// where on the river each light has fully arrived
const HOURS = [[20, DAWN], [130, MORNING], [235, GOLD], [345, GOLD], [415, DUSKY], [485, STORM], [600, STORM]];

const hex = c => { const n = parseInt(c.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => ((v / 255 + .055) / 1.055) ** 2.4); };   // mix as light, not as paint
const parsed = HOURS.map(([s, m]) => [s, Object.fromEntries(Object.entries(m).map(([k, v]) => [k, typeof v === 'string' ? hex(v) : k === 'sky' ? v.map(hex) : v]))]);
const mix = (a, b, k) => Array.isArray(a) ? a.map((v, i) => mix(v, b[i], k)) : a + (b - a) * k;

/** The light s metres down the canyon. Colours are linear [r, g, b]. */
export function daylight(s) {
  let i = 0;
  while (i < parsed.length - 2 && s > parsed[i + 1][0]) i++;
  const [s0, a] = parsed[i], [s1, b] = parsed[i + 1], t = Math.max(0, Math.min(1, (s - s0) / (s1 - s0))), k = t * t * (3 - 2 * t);
  const out = {};
  for (const key in a) out[key] = mix(a[key], b[key], k);
  return out;
}
