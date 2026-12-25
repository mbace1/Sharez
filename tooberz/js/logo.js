// THE LOGO: seven inflatables going over a waterfall. The two Os are swim rings with an eye in each, and
// they have seen where the river goes. Drawn here and nowhere else, so every place that shows it (the title,
// the loading page, the disk's cover, a film's last card) shows the same one, and no font has to be there.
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
// an O with an eye in it, looking at (x, y): down, and over the edge
function eye(R, W, c, x, y, turn) {
  const q = ring(R, W, c, CREAM, 4, turn), e = R - W / 2 + 7;
  return { back: q.back, front: q.front + `<circle r="${e}" fill="#c9d8ee" stroke="${INK}" stroke-width="5"/><circle cx="-1.5" cy="-2.5" r="${e - 3.5}" fill="#fff"/><g class="lg-eye"><circle cx="${x}" cy="${y}" r="${e * .34}" fill="${INK}"/><circle cx="${x - 3.5}" cy="${y - 3.5}" r="${e * .11}" fill="#fff"/></g>` };
}

// the river under the word, along and over the edge with it
const BED = [[-24, 178], [60, 176], [160, 175], [262, 174], [352, 178], [436, 194], [512, 226], [572, 276], [606, 330]];
function mid(t) {
  const q = t * (BED.length - 1), k = Math.min(BED.length - 2, q | 0), u = q - k, g = n => BED[Math.max(0, Math.min(BED.length - 1, n))];
  return [0, 1].map(m => { const [A, B, C, D] = [g(k - 1)[m], g(k)[m], g(k + 1)[m], g(k + 2)[m]]; return .5 * (2 * B + (C - A) * u + (2 * A - 5 * B + 4 * C - D) * u * u + (3 * B - A - 3 * C + D) * u ** 3); });
}
const side = (o, wave, a = 0, b = 1, N = 48) => Array.from({ length: N + 1 }, (_, i) => {
  const t = a + (b - a) * i / N, [x, y] = mid(t), [x2, y2] = mid(Math.min(1, t + .004)), [x1, y1] = mid(Math.max(0, t - .004)), n = Math.hypot(x2 - x1, y2 - y1), w = o + wave * Math.sin(t * 58);
  return (x - (y2 - y1) / n * w).toFixed(1) + ' ' + (y + (x2 - x1) / n * w).toFixed(1);
});
const strip = (a, b, wa, wb, c, x = '') => `<path d="M${side(a, wa).join('L')}L${side(b, wb).reverse().join('L')}Z" fill="${c}" ${x}/>`;
const streak = (o, a, b, c) => line('M' + side(o, 0, a, b, 14).join('L'), 5.5, c);
const river = () => {
  const edge = `stroke="${INK}" stroke-width="18" stroke-linejoin="round"`, dot = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`;
  const foam = [[545, 344, 21], [578, 330, 28], [618, 326, 30], [656, 342, 22]].map(f => dot(...f)).join(''), drops = [[676, 296, 7], [694, 318, 5], [522, 316, 6], [664, 270, 5]].map(f => dot(...f)).join('');
  return strip(-12, 38, 3.4, 0, INK, edge + ' transform="translate(0 7)"') + strip(-12, 38, 3.4, 0, INK, edge) + strip(-12, 38, 3.4, 0, '#0d8fb8') + strip(-12, 21, 3.4, 0, '#22c9e2') + strip(-12, -3, 3.4, 3.4, '#e6feff')
    + `<g class="lg-run">${[[9, .06, .16], [9, .2, .24], [10, .36, .5], [9, .62, .74], [10, .8, .95]].map(([o, a, b]) => streak(o, a, b, '#b9f6ff')).join('') + [[28, .1, .3], [28, .44, .52], [27, .58, .82]].map(([o, a, b]) => streak(o, a, b, '#49d7ea')).join('')}</g>`
    + `<g class="lg-foam"><g fill="#fff" stroke="${INK}" stroke-width="18">${foam + drops}</g><g fill="#fff">${foam + drops}</g><g fill="#c9eef7">${dot(570, 344, 9) + dot(618, 344, 12) + dot(648, 350, 7)}</g></g>`;
};

const WORD = () => [['T', 30, 46, -9, 1.14, '#8f6bff'], [156, 92, eye(44, 27, '#ff4f9a', 11, 11, .35)], [268, 86, eye(51, 30, '#19c3b5', 13, 15, .1)],
  ['B', 353, 44, 6, 1.12, '#ff5f6d'], ['E', 443, 59, 13, 1.08, '#ff8a2e'], ['R', 523, 87, 24, 1.08, '#ffac25'], ['Z', 602, 141, 40, 1.14, '#ffd23f']]
  .map(l => typeof l[0] === 'string' ? { x: l[1], y: l[2], r: l[3], s: l[4], g: letter(l[0], l[5]) } : { x: l[0], y: l[1], r: 0, s: 1, g: l[2] });

export function logo({ still = false, label = 'Tooberz' } = {}) {
  const list = WORD(), put = (body, dy = 0) => list.map((l, i) => `<g class="lg" style="--i:${i}"><g transform="translate(${l.x} ${l.y + dy}) rotate(${l.r}) scale(${l.s})">${body(l.g)}</g></g>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-46 -10 760 388" class="logo${still ? '' : ' alive'}" role="img" aria-label="${label}">${put(g => g.back(17), 9)}${put(g => g.back(17))}${put(g => g.front)}${river()}</svg>`;
}
