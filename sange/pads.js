// ---------- the pad in your hands ----------
// What is printed on it, drawn: a DualSense says cross and circle, an Xbox pad A and B. The game
// only ever knows a button by its place (the W3C order); this knows what stands on it.

export const family = id => /dual ?(sense|shock)|playstation|sony|054c/i.test(id || '') ? 'ps' : /nintendo|joy-?con|pro controller|057e/i.test(id || '') ? 'nin' : 'xbox';

const FACE = { xbox: ['A', 'B', 'X', 'Y'], nin: ['B', 'A', 'Y', 'X'] }, HUES = { ps: ['#9dbdff', '#ff8d8a', '#f3a9da', '#86e3c6'], xbox: ['#9fdc8b', '#ff9187', '#93bdff', '#f5d678'], nin: ['#efe6dc', '#efe6dc', '#efe6dc', '#efe6dc'] };
const SIGN = ['<path d="M8 8l8 8M16 8l-8 8"/>', '<circle cx="12" cy="12" r="4.7"/>', '<rect x="7.7" y="7.7" width="8.6" height="8.6"/>', '<path d="M12 6.9l5.2 8.9H6.8z"/>'];
const TOP = { ps: { 4: 'L1', 5: 'R1', 6: 'L2', 7: 'R2' }, xbox: { 4: 'LB', 5: 'RB', 6: 'LT', 7: 'RT' }, nin: { 4: 'L', 5: 'R', 6: 'ZL', 7: 'ZR' } };
const NAME = { ps: ['Cross', 'Circle', 'Square', 'Triangle'], 9: { ps: 'Options', xbox: 'Menu', nin: 'Plus' } };
export const nameOf = (fam, i) => i === 9 ? NAME[9][fam] : i < 4 ? (fam === 'ps' ? NAME.ps[i] : FACE[fam][i]) : TOP[fam][i] || 'Left stick';

// the inside of one button, 24 by 24
function inner(fam, i) {
  if (i < 4) return `<circle cx="12" cy="12" r="11" fill="#0d0c12" fill-opacity=".82" stroke="#efe6dc" stroke-opacity=".5"/>` + (fam === 'ps' ? `<g fill="none" stroke="${HUES.ps[i]}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${SIGN[i]}</g>` : `<text x="12" y="16.4" text-anchor="middle" font-size="12.5" fill="${HUES[fam][i]}">${FACE[fam][i]}</text>`);
  if (i === 9) return '<rect x="6.5" y="2.5" width="11" height="19" rx="5.5" fill="#0d0c12" fill-opacity=".82" stroke="#efe6dc" stroke-opacity=".5"/><path d="M9.5 9h5M9.5 12h5M9.5 15h5" stroke="#efe6dc" stroke-width="1.3" stroke-linecap="round"/>';
  if (i === 'stick') return '<circle cx="12" cy="12" r="11" fill="#0d0c12" fill-opacity=".82" stroke="#efe6dc" stroke-opacity=".5"/><circle cx="12" cy="12" r="6.2" fill="#efe6dc" fill-opacity=".22" stroke="#efe6dc" stroke-width="1.2"/>';
  return `<rect x="1" y="4.5" width="22" height="15" rx="5" fill="#0d0c12" fill-opacity=".82" stroke="#efe6dc" stroke-opacity=".5"/><text x="12" y="15.9" text-anchor="middle" font-size="10.5" fill="#efe6dc">${TOP[fam][i]}</text>`;
}
/** one button, as large as the writing it stands in */
export const glyph = (fam, i) => `<svg class="pg" viewBox="0 0 24 24" role="img" aria-label="${nameOf(fam, i)}">${inner(fam, i)}</svg>`;

/** the whole pad, and what each thing on it does. `does` = { button: [character, word, hue?] } */
export function drawing(fam, does) {
  const at = { 3: [430, 112], 2: [402, 140], 1: [458, 140], 0: [430, 168], 4: [170, 60], 5: [430, 60], 9: [388, 98], stick: [238, 186] }, up = fam !== 'ps', L = up ? [[170, 140], [234, 190]] : [[238, 186], [170, 140]], R = [362, 186];
  if (up) at.stick = L[0];
  const put = (i, s = 1) => `<g transform="translate(${at[i][0] - 12 * s} ${at[i][1] - 12 * s}) scale(${s})">${inner(fam, i)}</g>`;
  // a line from the thing to its name, at the side it is on
  const say = (i, x, y, right) => { const d = does[i]; if (!d) return ''; const [ax, ay] = at[i], s = right ? 1 : -1, r = i === 4 || i === 5 ? 15 : 13; return `<g${d[2] ? ` style="--hue:${d[2]}"` : ''}><path class="lead" d="M${ax + s * r} ${ay}L${x - s * 26} ${y}H${x - s * 8}"/>${d[0] ? `<text class="k" x="${x}" y="${y + 7}" text-anchor="${right ? 'start' : 'end'}">${d[0]}</text>` : ''}<text class="w" x="${x + s * (d[0] ? 27 : 0)}" y="${y + 5}" text-anchor="${right ? 'start' : 'end'}">${d[1]}</text></g>`; };
  const dpad = L[1], pad = `<path d="M${dpad[0] - 6} ${dpad[1] - 20}h12v14h14v12h-14v14h-12v-14h-14v-12h14z"/>`;
  return `<svg class="pad" viewBox="0 0 640 316" role="img" aria-label="The controller: ${Object.entries(does).map(([i, d]) => `${nameOf(fam, i === 'stick' ? 99 : +i)} ${d[1]}`).join(', ')}">
    <g class="shell"><path class="arm" d="M138 74q30-22 66-10M396 64q36-12 66 10"/>
    <path class="body" d="M204 78C172 70 140 78 128 108C108 158 92 214 98 262C102 292 136 298 158 270C176 246 186 226 212 220H388C414 226 424 246 442 270C464 298 498 292 502 262C508 214 492 158 472 108C460 78 428 70 396 78Z"/>
    ${fam === 'ps' ? '<path class="mid" d="M222 78h156q8 0 6 9l-9 43q-2 8-10 8H235q-8 0-10-8l-9-43q-2-9 6-9z"/>' : ''}
    <circle cx="${L[0][0]}" cy="${L[0][1]}" r="25"/><circle cx="${R[0]}" cy="${R[1]}" r="25"/><circle class="cap" cx="${L[0][0]}" cy="${L[0][1]}" r="16"/><circle class="cap" cx="${R[0]}" cy="${R[1]}" r="16"/>${pad}</g>
    ${put(4, 1.25)}${put(5, 1.25)}${[0, 1, 2, 3].map(i => put(i, 1.06)).join('')}${put(9, .82)}
    ${say(4, 74, 44)}${say('stick', 74, up ? 140 : 204)}${say(5, 540, 30, 1)}${say(3, 540, 78, 1)}${say(1, 540, 130, 1)}${say(2, 540, 180, 1)}${say(0, 540, 230, 1)}${does[9] ? `<path class="lead" d="M388 86V26"/><text class="w" x="388" y="19" text-anchor="middle">${does[9][1]}</text>` : ''}
  </svg>`;
}
