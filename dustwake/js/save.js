// save.js — what is remembered, in this browser only: options, and the best run of each chapter.
const KEY = 'dustwake2', DEF = { done: {}, last: '', sens: 1, invert: false, music: 0.7, sfx: 1, shake: true, quality: 'auto', fov: 1, flinch: !matchMedia('(prefers-reduced-motion: reduce)').matches, view: 'third', chose: false, bob: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1, subs: true, vrTurn: 'snap', vrEdge: true, tips: true, offered: [], ignored: 0, best: 0, gear: [], paid: [] };
export const save = { ...DEF, offered: [], gear: [], paid: [] };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* private mode */ }
if (!save.chose) save.view = DEF.view;      // nobody has picked one: over his shoulder
export function keep() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private mode */ } }
/** a finished chapter: { t, deaths }. Returns { old, best } */
export function record(id, run) { const old = save.done[id] || null, best = !old || run.t < old.t; if (best) save.done[id] = { t: run.t, deaths: run.deaths }; keep(); return { old, best }; }
export const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
