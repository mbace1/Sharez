// A FACE FOR A CARD: the eight you can be, drawn flat from the same facts the river draws them from
// (palette.js). For the seat cards, and for the whole choice where there is no 3D to choose in.
import { COLORS, CREW } from './palette.js?v=25';
import { INK, ring } from './logo.js?v=25';

const oval = (x, y, a, b, c, w = 2.6) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${c}"${w ? ` stroke="${INK}" stroke-width="${w}"` : ''}/>`;
const path = (d, c, w = 2.6) => `<path d="${d}" fill="${c}" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
const HATS = {
  bucket: (p, c) => path('M-19 -17q19 -11 38 0l5 7q-24 -9 -48 0z', '#f0d9a2') + path('M-14 -19q1 -13 14 -13t14 13q-14 -6 -28 0z', '#f0d9a2') + `<path d="M-14 -20q14 -6 28 0" fill="none" stroke="${c}" stroke-width="3.4"/>`,
  trucker: (p, c) => path('M-19 -13q0 -19 19 -19t19 19q-19 -7 -38 0z', c) + path('M-15 -14q15 -7 30 0l3 6q-18 -7 -36 0z', '#fff8dc'),
  visor: (p, c) => path('M-19 -13q19 -10 38 0l3 7q-22 -9 -44 0z', c) + path('M-17 -16q1 -13 17 -13t17 13q-17 -7 -34 0z', p.hair),
  bandana: (p, c) => path('M-20 -10q0 -21 20 -21t20 21q-20 -10 -40 0z', c) + path('M18 -13l11 -4l-3 9l5 6l-12 -3z', c),
  glasses: p => path('M-18 -14q-1 -17 18 -17t18 17q-9 -8 -18 -8t-18 8z', p.hair),
  braid: p => path('M-20 -8q-1 -23 20 -23t20 23q-7 -12 -20 -13t-20 13z', p.hair) + path('M19 -8q9 4 5 13t2 13q-10 0 -9 -11t2 -15z', p.hair),
  perm: p => [[-19, -9], [19, -9], [-15, -20], [15, -20], [0, -26], [-7, -23], [8, -23]].map(([x, y]) => oval(x, y, 8.6, 8.2, p.hair)).join('') + oval(0, -21, 13, 7, p.hair, 0),
  cone: (p, c) => path('M-17 -12q0 -14 17 -14t17 14q-17 -8 -34 0z', p.hair) + path('M-10 -23L0 -48L10 -23q-10 -4 -20 0z', c) + oval(0, -48, 4.4, 4.4, '#ffd23f', 2.2),
};
/** i: a number in CREW. `bust`: only the head, for a small card */
export function portrait(i, { bust = false } = {}) {
  const p = CREW[i], c = COLORS[i % COLORS.length], tube = ring(27, 15, c, '#fff8ec', 4, .5), eye = x => oval(x, -5, 6.4, 7.2, '#fff', 2.2) + `<circle cx="${x + .8}" cy="-3.6" r="2.7" fill="${INK}"/>`;
  const head = oval(0, 0, 21, 22, p.skin) + (p.hat === 'glasses' ? `<path d="M-17 -6h34" stroke="${INK}" stroke-width="3"/>` + oval(-8, -4, 7.4, 6, '#2f3a5c') + oval(8, -4, 7.4, 6, '#2f3a5c') + `<path d="M-12 -6l4 -2M4 -6l4 -2" stroke="#9fd2ff" stroke-width="2" stroke-linecap="round"/>` : eye(-8) + eye(8))
    + (p.name === 'Mustache' ? path('M-12 9q6 -6 12 -2q6 -4 12 2q-6 5 -12 1q-6 4 -12 -1z', p.hair, 1.6) : `<path d="M-8 8q8 ${i % 3 ? 9 : 5} 16 0" fill="#7d1637" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>`) + (HATS[p.hat] || HATS.trucker)(p, c);
  const body = `<g transform="translate(0 38) scale(1 .5)">${tube.back(5)}${tube.front}</g>` + path('M-14 12h28l3 28q-17 10 -34 0z', p.suit || p.skin);
  return `<svg viewBox="${bust ? '-30 -54 60 80' : '-40 -54 80 114'}" aria-hidden="true">${bust ? '' : body}${head}</svg>`;
}
