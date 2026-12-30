// MEDALS (v35): something to go back for when you race alone. First, second and third against at least three
// computers is gold, silver and bronze, for each World Tour river at each speed of water: twenty-one in all.
// The best you have done is kept in this browser and nowhere else. The page of the globe shows them.
const KEY = 'tooberz:medals';
export const METALS = ['', 'Gold', 'Silver', 'Bronze'], LEAST = 3;

let kept = null;
const read = () => { if (kept) return kept; try { const o = JSON.parse(localStorage.getItem(KEY)); kept = o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch { kept = {}; } return kept; };
/** 1 gold, 2 silver, 3 bronze, 0 none yet */
export const medal = (river, water) => { const m = read()[river + ':' + water]; return m === 1 || m === 2 || m === 3 ? m : 0; };
/** the best of a river's, whatever the water */
export const finest = (river, waters) => waters.reduce((b, w) => { const m = medal(river, w); return m && (!b || m < b) ? m : b; }, 0);
export const count = (rivers, waters) => rivers.reduce((n, r) => n + waters.filter(w => medal(r, w)).length, 0);

/** after a race: { won, now, was }, with `won` true when it is better than what was there; null when there was none to win */
export function award(river, water, place, computers) {
  if (computers < LEAST || !(place > 0)) return null;
  const was = medal(river, water), got = place <= 3 ? place : 0, won = !!got && (!was || got < was);
  if (won) { read()[river + ':' + water] = got; try { localStorage.setItem(KEY, JSON.stringify(kept)); } catch { /* until the tab closes */ } }
  return { won, was, now: won ? got : was };
}
/** what the results say about it, in one line */
export function verdict(a, total, all, short = 0) {
  if (!a) return '';
  if (a.won) return `${METALS[a.now]} medal${a.was ? ', up from ' + METALS[a.was].toLowerCase() : ''}! ${total} of ${all}`;
  const near = short > 0 && short < 10 ? `${short < 1 ? 'Only ' : ''}${short.toFixed(short < 1 ? 2 : 1)} s from ` : '';
  if (near) return near + (a.now ? METALS[a.now - 1].toLowerCase() : 'bronze') + (a.now ? `. Your medal here: ${METALS[a.now]}` : '');
  return a.now === 1 ? '' : a.now ? `Your medal here: ${METALS[a.now]}. ${a.now === 2 ? 'Win' : 'Come second'} to beat it` : 'Finish in the first three for a medal';
}
