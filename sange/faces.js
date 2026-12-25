// The six of them, as the wood carved them: paper-white wood, black lacquer, one colour each.
// Half of a face is written down and the other half is its mirror, which is how a mask is made.
import { MASKS } from './run.js?v=15';

const INK = '#17110e', WOOD = '#f3ead8', SHADE = '#cdbfa6';
const line = (d, w = 2.4, c = INK) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`, fill = (d, c) => `<path d="${d}" fill="${c}"/>`;
// `back`, then both halves, then what sits in the middle
const mask = ({ back = '', half, mid = '' }) => c => `${back.replaceAll('$c', c)}<g>${half.replaceAll('$c', c)}</g><g transform="matrix(-1 0 0 1 140 0)">${half.replaceAll('$c', c)}</g>${mid.replaceAll('$c', c)}`;
const five = (x, y, r, c) => `<g transform="translate(${x} ${y})">${[0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="${-r * .62}" rx="${r * .46}" ry="${r * .58}" fill="${c}" transform="rotate(${a})"/>`).join('')}<circle r="${r * .22}" fill="#7a1230"/></g>`;

const FACE = {
  // narrow, and smiling at something you said
  fox: mask({
    half: fill('M70 146C61 145 57 134 50 121C42 110 24 104 19 84C15 68 18 52 17 38C16 26 14 16 15 6C27 12 41 25 49 36C56 33 63 32 71 32L71 146Z', WOOD) + fill('M21 18C30 24 38 32 43 40C35 43 28 49 23 58C22 44 22 30 21 18Z', '$c') + fill('M19 84C24 104 42 110 50 121C57 134 61 145 70 146C64 138 62 126 55 116C48 106 28 100 19 84Z', SHADE)
      + line('M71 32C63 32 56 33 49 36C41 25 27 12 15 6C14 16 16 26 17 38C18 52 15 68 19 84C24 104 42 110 50 121C57 134 61 145 70 146', 2.8) + fill('M27 72C36 66 50 70 58 85C47 85 35 82 27 72Z', INK) + fill('M38 74C43 73 49 76 52 81C46 81 41 79 38 74Z', '#e8b43a') + line('M24 66C35 57 51 62 61 78', 3.4, '$c') + line('M29 95C36 97 42 98 48 98', 2.6, '$c') + line('M33 103C39 104 44 104 49 103', 2.4, '$c') + line('M57 132C62 129 66 131 70 134', 2.2),
    mid: fill('M70 143C63 142 62 135 70 135C78 135 77 142 70 143Z', INK) + fill('M70 40C78 48 80 55 75 61C78 53 72 52 70 46C68 52 62 53 65 61C60 55 62 48 70 40Z', '$c') }),
  // the sky, with teeth
  tiger: mask({
    half: fill('M71 24C56 23 45 27 38 33C31 20 14 22 12 36C11 46 17 52 22 55C14 74 16 98 28 112C38 126 52 138 71 140Z', WOOD) + fill('M34 36C29 28 19 29 18 37C17 44 21 48 26 50C28 45 31 40 34 36Z', '$c') + fill('M28 112C38 126 52 138 71 140L71 132C54 132 40 124 28 112Z', SHADE)
      + line('M71 24C56 23 45 27 38 33C31 20 14 22 12 36C11 46 17 52 22 55C14 74 16 98 28 112C38 126 52 138 71 140', 2.8) + fill('M52 27L62 44L56 43L62 58L44 40L51 41Z', INK) + fill('M18 66L36 68L31 72L45 77L20 76Z', INK) + fill('M17 88L33 90L29 94L41 100L22 100Z', INK) + fill('M30 80C40 72 52 74 60 86C49 90 37 88 30 80Z', INK) + `<circle cx="46" cy="82" r="4.6" fill="$c"/><circle cx="46" cy="82" r="1.8" fill="${INK}"/>` + line('M27 74C38 64 53 66 62 78', 3.2, '$c') + line('M70 112C64 121 54 121 48 114', 2.6) + fill('M53 119L59 121L57 131Z', '#fffaf0') + line('M53 119L57 131L60 120', 1.6),
    mid: fill('M58 97C64 93 76 93 82 97C80 106 75 110 70 112C65 110 60 106 58 97Z', '$c') + line('M58 97C64 93 76 93 82 97C80 106 75 110 70 112C65 110 60 106 58 97Z', 2) + fill('M66 30L74 30L71 47L77 46L66 68L69 52L63 53Z', '$c') }),
  // all beak and silence
  crane: mask({
    half: fill('M71 14C48 14 32 32 32 56C32 72 42 84 52 92C60 98 64 112 71 150Z', WOOD) + fill('M32 56C32 72 42 84 52 92C60 98 64 112 71 150C66 118 60 104 50 97C36 87 28 72 32 56Z', SHADE) + fill('M71 82C62 82 57 86 55 93C62 101 66 120 71 150Z', '#4a4238') + fill('M34 46C40 58 44 70 43 84C34 77 30 60 34 46Z', INK)
      + line('M71 14C48 14 32 32 32 56C32 72 42 84 52 92C60 98 64 112 71 150', 2.8) + fill('M44 64C50 59 58 61 62 68C55 71 49 70 44 64Z', INK) + `<circle cx="54" cy="65.500" r="1.700" fill="$c"/>` + line('M41 60C48 53 58 54 64 61', 3, '$c') + line('M71 98C69 110 70 126 71 142', 1.4, '#8d8170'),
    mid: fill('M50 27C54 15 86 15 90 27C84 41 78 46 70 47C62 46 56 41 50 27Z', '#c9221d') + [[14, 28, 7], [122, 40, 8.500], [18, 104, 9], [118, 112, 7]].map(([x, y, r]) => `<g transform="translate(${x} ${y})" stroke="$c" stroke-width="2" stroke-linecap="round">${[0, 60, 120].map(a => `<path d="M0 ${-r}V${r}" transform="rotate(${a})"/>`).join('')}</g>`).join('') }),
  // listening
  hare: mask({
    half: fill('M71 60C64 60 60 61 56 63C60 44 56 16 44 6C32 16 32 46 41 70C27 80 22 98 28 114C36 132 54 142 71 142Z', WOOD) + fill('M45 17C38 28 39 48 46 64C51 48 51 28 45 17Z', '$c') + fill('M28 114C36 132 54 142 71 142L71 135C52 135 38 126 28 114Z', SHADE)
      + line('M71 60C64 60 60 61 56 63C60 44 56 16 44 6C32 16 32 46 41 70C27 80 22 98 28 114C36 132 54 142 71 142', 2.8) + fill('M34 97C40 88 54 88 59 98C53 105 41 105 34 97Z', INK) + `<circle cx="47" cy="96" r="4.400" fill="#c9221d"/><circle cx="48.500" cy="94.500" r="1.400" fill="#fff"/>` + line('M32 90C40 81 54 82 61 91', 2.6, INK) + line('M70 121C66 127 60 128 56 124', 2.2) + line('M46 117L28 113', 1.6) + line('M46 121L27 122', 1.6),
    mid: fill('M64 114C66 111 74 111 76 114C75 119 72 121 70 121C68 121 65 119 64 114Z', '#d88a86') + line('M70 121V126', 2) + `<circle cx="70" cy="77" r="9" fill="$c" stroke="${INK}" stroke-width="1.800"/><path d="M73 69A9 9 0 0 1 73 85A10.500 10.500 0 0 0 73 69Z" fill="${SHADE}"/>` }),
  // it has been here longer than you
  crow: mask({
    back: fill('M8 60L30 44L18 34L42 30L38 14L60 24L70 8L80 24L102 14L98 30L122 34L110 44L132 60L112 66L122 82L98 84L70 90L42 84L18 82L28 66Z', '#0d0a10') + line('M8 60L30 44L18 34L42 30L38 14L60 24L70 8L80 24L102 14L98 30L122 34L110 44L132 60', 1.8, '$c'),
    half: fill('M71 26C48 26 34 42 34 62C34 78 46 86 54 92C61 100 65 122 71 148Z', '#241d2a') + fill('M71 78C61 79 54 84 52 91C60 98 65 120 71 148Z', '#0e0b11') + line('M71 26C48 26 34 42 34 62C34 78 46 86 54 92C61 100 65 122 71 148', 2.6, '#000') + line('M56 90C62 97 66 112 69 134', 2, '$c') + `<circle cx="51" cy="63" r="8.500" fill="${WOOD}"/><circle cx="52.500" cy="64" r="4.800" fill="${INK}"/><circle cx="54" cy="62.300" r="1.600" fill="#fff"/>` + line('M38 53C46 46 58 50 65 62', 3.4, '$c') + line('M40 78C44 82 48 84 52 85', 1.8, '$c'),
    mid: fill('M70 34L75 44L70 58L65 44Z', '$c') }),
  // something growing out of him
  deer: mask({
    back: `<g fill="none" stroke="#4b3527" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M56 52C46 42 34 40 26 26C22 18 22 10 24 5M36 37C28 38 18 36 11 28M29 30C32 22 36 16 42 12"/><path d="M84 52C94 42 106 40 114 26C118 18 118 10 116 5M104 37C112 38 122 36 129 28M111 30C108 22 104 16 98 12"/></g>`,
    half: fill('M71 46C60 46 53 49 48 54C38 50 24 54 16 66C26 74 36 74 44 70C44 90 50 104 55 118C58 132 62 143 71 146Z', WOOD) + fill('M24 65C31 60 39 60 45 63C39 69 31 70 24 65Z', '$c') + fill('M55 118C58 132 62 143 71 146L71 140C64 138 60 128 55 118Z', SHADE)
      + line('M71 46C60 46 53 49 48 54C38 50 24 54 16 66C26 74 36 74 44 70C44 90 50 104 55 118C58 132 62 143 71 146', 2.8) + fill('M48 82C53 75 61 78 64 87C58 91 51 89 48 82Z', INK) + `<circle cx="58" cy="82.500" r="1.700" fill="#fff"/>` + line('M46 76C52 69 61 72 66 81', 2.4, INK) + `<circle cx="52" cy="99" r="4.500" fill="$c" opacity=".75"/>` + line('M70 138C66 140 63 139 60 136', 2),
    mid: fill('M61 127C64 122 76 122 79 127C78 133 74 136 70 136C66 136 62 133 61 127Z', INK) + `<g fill="$c"><circle cx="70" cy="58" r="3.400"/><circle cx="62" cy="63" r="2.300"/><circle cx="78" cy="63" r="2.300"/><circle cx="66" cy="70" r="1.900"/><circle cx="74" cy="70" r="1.900"/></g>` + [[24, 6, 9], [11, 27, 8], [43, 12, 7], [116, 6, 8], [129, 28, 9], [97, 13, 7]].map(([x, y, r]) => five(x, y, r, '$c')).join('') }),
};
export const faceOf = id => { const m = MASKS.find(m => m.id === id); return m ? `<svg class="face" viewBox="-2 -4 144 158" aria-hidden="true">${FACE[id](m.hex)}</svg>` : ''; };
