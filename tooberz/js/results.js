// THE END OF A RACE: who came where, with a face, and what each of them will be remembered for.
// Only words and markup, from what the river counted (sim.js: t.stats); main.js puts it on the page, and
// the lens (view.js) keeps the podium in whatever part of the screen the card leaves free.
import { COLORS, CREW } from './palette.js?v=50';
import { portrait } from './portrait.js?v=50';

export const ORD = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];
const some = (n, one, more = one + 's') => `${n} ${n === 1 ? one : more}`;

// what there is to be known for, best first: [the name, what it counts, how much it takes, how to say it]
const FAMOUS = [
  ['Trick machine', s => s.tricks || 0, 4, n => some(n, 'trick')],
  ['Dunk machine', s => s.dunks, 3, n => some(n, 'dunk')],
  ['Never got wet', s => s.swims ? 0 : 1, 1, () => 'no swims'],
  ['Cat reflexes', s => s.saves || 0, 3, n => some(n, 'save')],
  ['Trouble', s => s.hits, 7, n => some(n, 'hit')],
  ['Shopaholic', s => s.crates, 5, n => some(n, 'crate')],
  ['Sore loser', s => s.lobs || 0, 3, n => some(n, 'throw')],
  ['Swim team', s => s.swims, 5, n => some(n, 'swim')],
];
/** t.id → [name, how much]. Nobody has two, nobody shares one, and a person goes before a computer who did as much. */
export function fame(tubers) {
  const got = new Map(), most = (a, b, of) => of(b.stats) - of(a.stats) || !!a.bot - !!b.bot || a.id - b.id;
  for (const [name, of, least, say] of FAMOUS) {
    const t = tubers.filter(o => !got.has(o.id)).sort((a, b) => most(a, b, of))[0];
    // it has to be the most of anybody, not of whoever is left
    if (t && of(t.stats) >= least && tubers.every(o => of(o.stats) <= of(t.stats))) got.set(t.id, [name, say(of(t.stats))]);
  }
  return got;
}

const line = (t, got, says) => {
  const s = says?.(t); if (s) return s;                // what there is between the two of you comes before anything else
  const f = got.get(t.id);
  return f ? `<b>${f[0]}</b> ${f[1]}` : `${some(t.stats.dunks, 'dunk')} · ${some(t.stats.swims, 'swim')}`;
};
/** the start of everybody's line: the place, the face, the name, and what they did */
function who(t, k, { place, name, got, more = '', says }) {
  return `<tr style="--c:${COLORS[t.color % COLORS.length]};--i:${k}" class="${[t.bot ? '' : 'me', more].join(' ').trim()}"><td class="pl"><b>${place}</b></td>` +
    `<td class="who"><span class="pic">${portrait(t.color % CREW.length, { bust: true })}</span><span><strong>${name}</strong> <small>${line(t, got, says)}</small></span></td>`;
}

/** a race down one river. `clock` writes a time; `last` is Last One Afloat, where the time is how long you lasted */
export function table(rows, { nameOf, clock, last = false, says }) {
  const got = fame(rows), first = rows[0]?.finishT;
  return rows.map((t, k) => {
    const time = last ? clock(t.out ? t.outT : t.finishT) : t.finishT > 0 ? clock(t.finishT) : 'DNF';
    const small = last ? t.out ? some(t.stats.hits - t.stats.before, 'bank hit') : 'last afloat' : k && t.finishT > 0 && first > 0 ? '+' + (t.finishT - first).toFixed(2) : '';
    return who(t, k, { place: ORD[t.place - 1] || '–', name: nameOf(t), got, says }) + `<td class="tm"><b>${time}</b>${small ? `<small>${small}</small>` : ''}</td></tr>`;
  }).join('');
}

/** a cup or the World Tour: a column for every heat, and the total. `heats[i][id]` is what a rider got in heat i */
export function cupTable(board, { nameOf, heats, labels, round, title }) {
  const got = fame(board.map(r => r.t)), top = board[0].total, now = i => i === round ? ' class="current"' : '';
  return `<tr><th></th><th>${title}</th>${labels.map((l, i) => `<th${now(i)}>${l}</th>`).join('')}<th>Total</th></tr>` + board.map(({ t, total }, k) =>
    who(t, k, { place: total ? ORD[board.findIndex(r => r.total === total)] : '–', name: nameOf(t), got, more: total && total === top ? 'cup-leader' : '' }) +
    labels.map((_, i) => { const p = heats[i]?.[t.id]; return `<td${now(i)}>${p == null ? '–' : p ? '+' + p : 'DNF'}</td>`; }).join('') + `<td class="tm"><b>${total}</b></td></tr>`).join('');
}
