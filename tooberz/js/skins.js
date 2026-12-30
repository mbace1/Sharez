// TUBES TO EARN (v41): a medal (medals.js) is worth something you can sit in. How many you have is the only thing
// that is counted, nothing is ever taken away, and none of them floats any better than another.
// Only what they look like: the paint for view.js (`_tube`) and a picture of it for the menus.
const KEY = 'tooberz:tube', INK = '#343136', CREAM = '#fff8dc', TAU = Math.PI * 2;
const round = (n, arc, c, at = 0) => Array.from({ length: n }, (_, i) => [at + i * TAU / n, arc, Array.isArray(c) ? c[i % c.length] : c]);
/** need: medals. base: the vinyl, null for your own colour. arcs: [from, how far round, colour, null for your own]. icing: poured over the top of it */
export const SKINS = [
  { id: 'classic', name: 'Classic', need: 0 },
  { id: 'candy', name: 'Candy stripe', need: 1, base: null, arcs: round(9, TAU / 18, CREAM) },
  { id: 'bee', name: 'Bumblebee', need: 3, base: '#ffc928', arcs: round(7, TAU / 14, INK) },
  { id: 'melon', name: 'Watermelon', need: 6, base: '#58c25c', arcs: round(11, TAU / 27, '#1c6b3a'), icing: '#ff5a62', bits: ['#2b1a1c'] },
  { id: 'donut', name: 'Donut', need: 9, base: '#dd9a55', icing: null, bits: ['#fff8dc', '#ffd23f', '#35b6ff', '#5fe08a'] },
  { id: 'rainbow', name: 'Rainbow', need: 14, base: '#ff4d5e', arcs: ['#ff9a3d', '#ffd93d', '#4fd66b', '#3da5ff', '#a86bff'].map((c, i) => [(i + 1) * TAU / 6, TAU / 6, c]) },
  { id: 'gold', name: 'Solid gold', need: 21, base: '#ffc21f', arcs: round(4, .16, '#fff3b8', .3) },
];
export const skin = id => SKINS.find(s => s.id === id) || SKINS[0];
/** the ones that many medals have earned */
export const earned = n => SKINS.filter(s => s.need <= n);
/** the next one, or nothing */
export const toCome = n => SKINS.find(s => s.need > n) || null;
/** what is worn: never one that is not earned */
export function worn(n) { let id = null; try { id = localStorage.getItem(KEY); } catch { /* storage disabled */ } const s = skin(id); return s.need <= n ? s : SKINS[0]; }
export function wear(id) { try { localStorage.setItem(KEY, id); } catch { /* until the tab closes */ } }
/** the one after this one, round and round */
export function after(n, step = 1) { const list = earned(n), i = list.indexOf(worn(n)); return list[(i + step + list.length) % list.length]; }

const arc = (from, to, r) => { const p = a => `${(20 + r * Math.cos(a)).toFixed(2)} ${(20 + r * Math.sin(a)).toFixed(2)}`; return `M${p(from)}A${r} ${r} 0 ${to - from > Math.PI ? 1 : 0} 1 ${p(to)}`; };
/** from above, in a 40 by 40 box */
export function picture(s, mine) {
  const line = (d, w, c) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`, ring = (r, w, c) => `<circle cx="20" cy="20" r="${r}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
  const arcs = s.id === 'classic' ? round(4, .39, CREAM, .47) : s.arcs || [], seeds = s.bits ? Array.from({ length: 16 }, (_, i) => { const a = i * TAU / 16, r = i % 2 ? 14.4 : 10.6; return `<circle cx="${(20 + r * Math.cos(a)).toFixed(1)}" cy="${(20 + r * Math.sin(a)).toFixed(1)}" r="1.1" fill="${s.bits[i % s.bits.length]}"/>`; }).join('') : '';
  return `<svg viewBox="0 0 40 40" aria-hidden="true">${ring(12.5, 13, '#1b1440')}${ring(12.5, 9.6, s.base || mine)}${arcs.map(([a, w, c]) => line(arc(a, a + w, 12.5), 9.6, c || mine)).join('')}${s.icing !== undefined ? ring(12.5, 6.8, s.icing || mine) : ''}${seeds}</svg>`;
}
