// THE LOGO: seven pool toys in a row. The two Os are swim rings, and somebody is in one of them, having a time.
// Drawn here and nowhere else, so every place that shows it (the title,
// the loading page, a film's last card) shows the same one, and no font has to be there.
//
//   el.innerHTML = logo()          the whole thing, as wide as the box it is in
//   logo({ still: true })          one picture: nothing in it moves (style.css moves the letters and the eyes)
export const INK = '#23314f';
const DARK = '#1b1440', CREAM = '#fff8ec';
// every letter is one bent tube: the line down the middle of it
const TUBES = {
  T: 'M0 0H54M27 0V84', B: 'M0 0V84M0 0H24a20 20 0 0 1 0 40H0M24 40h4a22 22 0 0 1 0 44H0', E: 'M42 0H0V84H42M0 42H35',
  R: 'M0 84V0H25a21.5 21.5 0 0 1 0 43H0M21 43L46 84', Z: 'M0 0H48L0 84H48',
};
const mix = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
const line = (d, w, c, x = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;

/** a letter: `back` is its outline, w wider than it is, `front` the vinyl with the light on it */
function letter(ch, c, W = 31) {
  const d = TUBES[ch], hi = mix(c, '#ffffff', .42);
  return { back: w => line(d, W + w, INK), front: line(d, W, mix(c, DARK, .34)) + line(d, W - 7, c, 'transform="translate(-1.2 -3)"') + line(d, W * .36, hi, 'transform="translate(-3.4 -7)" opacity=".85"') + line(d, W * .13, '#fff', 'transform="translate(-5 -9.5)" stroke-dasharray="26 11 7 400" stroke-dashoffset="-3" opacity=".95"') };
}
const arc = (r, a, b) => `M${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}A${r} ${r} 0 0 1 ${(r * Math.cos(b)).toFixed(2)} ${(r * Math.sin(b)).toFixed(2)}`;
/** a swim ring round 0,0: R to the middle of the tube, W thick, 2n panels in two colours */
export function ring(R, W, c1, c2 = CREAM, n = 4, turn = .4) {
  const st = Math.PI / n, seg = (w, f, x = '') => `<g ${x}>${Array.from({ length: 2 * n }, (_, i) => `<path d="${arc(R, turn + i * st, turn + (i + 1) * st + .012)}" fill="none" stroke="${f(i % 2 ? c2 : c1)}" stroke-width="${w}"/>`).join('')}</g>`;
  return { back: w => `<circle r="${R}" fill="none" stroke="${INK}" stroke-width="${W + w}"/>`,
    front: `<circle r="${R}" fill="none" stroke="${mix(c1, DARK, .34)}" stroke-width="${W}"/>` + seg(W, c => mix(c, DARK, .3)) + seg(W - 7, c => c, 'transform="translate(-1 -3)"') + seg(W * .34, c => mix(c, '#ffffff', .5), 'transform="translate(-3 -6)" opacity=".8"') + `<path d="${arc(R + 1, Math.PI * 1.08, Math.PI * 1.42)}" transform="translate(-3 -6)" fill="none" stroke="#fff" stroke-width="${W * .16}" stroke-linecap="round"/>` };
}
// whoever is in it: head size r, eyes looking at (x, y)
function face(r, skin, x, y) {
  const e = r * .42, X = x * e * .4, Y = y * e * .4, white = (cx, m) => `<circle cx="${cx}" cy="${-r * .22}" r="${e * m}" fill="#fff" stroke="${INK}" stroke-width="${r * .1}"/>`, dot = cx => `<circle cx="${cx + X}" cy="${-r * .22 + Y}" r="${e * .27}" fill="${INK}"/>`;
  return `<circle r="${r}" fill="${mix(skin, DARK, .25)}" stroke="${INK}" stroke-width="${r * .2}"/><circle cx="${-r * .05}" cy="${-r * .08}" r="${r * .88}" fill="${skin}"/>${white(-r * .42, 1)}${white(r * .42, 1.14)}<g class="lg-eye">${dot(-r * .42)}${dot(r * .42)}</g>`
    + `<path d="M${-r * .38} ${r * .4}q${r * .38} ${-r * .2} ${r * .76} 0q${r * .06} ${r * .52} ${-r * .38} ${r * .52}t${-r * .38} ${-r * .52}z" fill="#7d1637" stroke="${INK}" stroke-width="${r * .09}" stroke-linejoin="round"/><ellipse cy="${r * .78}" rx="${r * .2}" ry="${r * .11}" fill="#ff6f8f"/>`;
}
const PINK = '#ff4f9a', SKIN = '#c98a57', STRAW = '#ffe08a', felt = `stroke="${INK}" stroke-width="4" stroke-linejoin="round"`;
const HAT = `<path d="M-27 -22q27 -14 54 0l3 9q-30 -12 -60 0z" fill="${STRAW}" ${felt}/><path d="M-17 -25q0 -20 17 -20t17 20q-17 -8 -34 0z" fill="${STRAW}" ${felt}/><path d="M-17 -27q17 -8 34 0" fill="none" stroke="${PINK}" stroke-width="6"/>`;
const at = (x, y, r, s, body, c = '') => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><g ${c}>${body}</g></g>`;
const arm = (x, r, c) => at(x, 84, r, 1.2, line('M0 0q-6 -34 4 -62', 19, INK) + line('M0 0q-6 -34 4 -62', 12, SKIN), `class="${c}"`);

const WORD = () => [['T', 30, 52, -9, 1.12, '#35a6ff'], [151, 96, ring(37, 32, PINK, CREAM, 4, .4)], [254, 88, ring(37, 32, '#ffc928', CREAM, 4, .1)],
  ['B', 328, 41, -3, 1.08, '#19c3b5'], ['E', 415, 44, 4, 1.02, '#ff8a2e'], ['R', 493, 44, 3, 1.04, '#8f6bff'], ['Z', 581, 52, 10, 1.14, PINK]]
  .map(l => typeof l[0] === 'string' ? { x: l[1], y: l[2], r: l[3], s: l[4], g: letter(l[0], l[5]) } : { x: l[0], y: l[1], r: 0, s: 1, g: l[2] });

export function logo({ still = false, label = 'Tooberz' } = {}) {
  const list = WORD(), bob = (i, body) => `<g class="lg" style="--i:${i}">${body}</g>`, put = (body, dy = 0) => list.map((l, i) => bob(i, at(l.x, l.y + dy, l.r, l.s, body(l.g)))).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-12 -4 708 222" class="logo${still ? '' : ' alive'}" role="img" aria-label="${label}">${bob(2, arm(220, -22, 'lg-arm') + arm(281, 13, 'lg-arm two'))}${put(g => g.back(17), 9)}${put(g => g.back(17))}${put(g => g.front)}${bob(2, at(254, 78, 6, 1.06, face(27, SKIN, .7, .5) + HAT, 'class="lg-head"'))}</svg>`;
}
