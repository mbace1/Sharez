// BADGES (v57): a dozen silly things to have done, each one a sticker. Once you have one it is yours. Kept in this
// browser and nowhere else; a page that has a drawer of its own for them (Patch does) is told as well, and one that
// has not is never asked. Pure: main.js says what happened, front-page.js shows the album, badge.js the new ones.
const KEY = 'tooberz:badges', INK = '#23314f';
const pic = s => `<svg viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${s}</svg>`;
const tube = (x, y, r, c = '#ff5fa2') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x}" cy="${y}" r="${r * .42}" fill="#dff6ff"/><path d="M${x - r} ${y}h${r * .58}M${x + r} ${y}h-${r * .58}M${x} ${y - r}v${r * .58}M${x} ${y + r}v-${r * .58}" stroke="#fff" stroke-width="${r * .3}" stroke-linecap="butt"/><circle cx="${x}" cy="${y}" r="${r}"/><circle cx="${x}" cy="${y}" r="${r * .42}"/>`;
const wave = (y, c = '#35b6ff') => `<path d="M4 ${y}q7-8 14 0t14 0 14 0 14 0v${60 - y}H4z" fill="${c}"/>`, star = (x, y, r, c) => `<path d="${Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * .45 : r; return (i ? 'L' : 'M') + (x + q * Math.cos(a)).toFixed(1) + ' ' + (y + q * Math.sin(a)).toFixed(1); }).join('')}z" fill="${c}"/>`;
export const RULE = { dunks: 5, swims: 6, trick: 3, rivals: 3 };
export const BADGES = [
  { id: 'got-there', name: 'Got There', say: 'Finish a race', art: tube(32, 33, 25) },
  { id: 'top-can', name: 'Top Can', say: `Win against ${RULE.rivals} CPU riders or more`, art: '<path d="M18 14l3-6h22l3 6v36l-3 6H21l-3-6z" fill="#ffd23f"/><path d="M18 14h28M18 50h28"/><path d="M28 27l6-4v18" stroke-width="6"/><path d="M27 41h13" stroke-width="5"/>' },
  { id: 'bone-dry', name: 'Bone Dry', say: 'Finish a race without one swim', art: '<path d="M32 8v43q0 7-6 7t-6-6" stroke-width="5"/><path d="M5 34Q8 9 32 9t27 25q-5-6-9 0-4-6-9 0-4-6-9 0-4-6-9 0-4-6-9 0-4-6-9 0z" fill="#ffd23f"/><path d="M32 9Q22 18 23 34M32 9q10 9 9 25" stroke-width="3"/>' },
  { id: 'submarine', name: 'Submarine', say: `Swim ${RULE.swims} times and still get home`, art: '<path d="M36 21V9h11" stroke-width="6"/><path d="M27 21h17v11H27z" fill="#ff8a2e"/><ellipse cx="31" cy="41" rx="24" ry="14" fill="#ffd23f"/><circle cx="20" cy="41" r="4.500" fill="#dff6ff"/><circle cx="35" cy="41" r="4.500" fill="#dff6ff"/><path d="M54 34l7-6v26l-7-6z" fill="#ff8a2e"/>' },
  { id: 'splash-damage', name: 'Splash Damage', say: `Put ${RULE.dunks} riders in the water in one race`, art: '<path d="M24 34L20 7M40 34l4-27" stroke-width="13"/><path d="M24 34L20 7M40 34l4-27" stroke="#c98a5c" stroke-width="6"/>' + wave(38) + '<path d="M9 27l-4-7M55 27l4-7M32 25v-9" stroke="#35b6ff" stroke-width="5"/>' },
  { id: 'flat-spin', name: 'Flat Spin', say: `Land a clean x${RULE.trick} trick`, art: '<ellipse cx="32" cy="34" rx="20" ry="9" fill="#ff5fa2"/><ellipse cx="32" cy="32" rx="8" ry="3" fill="#dff6ff"/><path d="M10 22Q32 3 54 21M55 9v13H42M54 47Q32 64 10 47M9 59V46h13" stroke-width="5"/>' },
  { id: 'duck-off', name: 'Duck Off', say: 'Send Mama Duck packing', art: '<path d="M10 40q0-8 10-8h6q-4-5-4-10 0-14 14-14t14 14q0 6-4 10 8 4 8 12 0 13-20 13T10 46z" fill="#ffd23f"/><path d="M49 20l11 4-11 5z" fill="#ff8a2e"/><path d="M34 17l8 4" stroke-width="5"/><circle cx="40" cy="24" r="1.500" fill="#23314f"/><path d="M24 43q8 6 16-2"/>' },
  { id: 'payback', name: 'Payback', say: 'Dunk whoever dunked you', art: '<path d="M14 24q0-5 5-5t5 5v-5q0-5 5-5t5 5v0q0-5 5-5t5 5v5q0-4 4-4t4 5v11q0 19-19 19T14 41z" fill="#ff8a2e"/><path d="M24 24v9M34 20v12M44 24v8M14 41q10-6 20-3" stroke-width="3.500"/>' },
  { id: 'boo', name: 'Boo!', say: 'Beat your own ghost', art: '<path d="M12 56V29Q12 8 32 8t20 21v27l-7-6-6 6-7-6-7 6-6-6z" fill="#f3f8ff"/><circle cx="25" cy="27" r="3.500" fill="#23314f"/><circle cx="39" cy="27" r="3.500" fill="#23314f"/><ellipse cx="32" cy="38" rx="4" ry="5" fill="#23314f"/>' },
  { id: 'comeback', name: 'Comeback Can', say: 'Last at half way, first at the line', art: '<path d="M7 53h50" stroke-width="5"/><path d="M9 45q20 1 24-14" stroke-width="13"/><path d="M9 45q20 1 24-14" stroke="#5fe08a" stroke-width="5.500"/><path d="M20 30L37 7l12 26z" fill="#5fe08a"/>' + star(51, 16, 8, '#ffd23f') },
  { id: 'been-everywhere', name: 'Been Everywhere', say: 'Finish all eight tour rivers', art: '<path d="M22 19v-7q0-4 4-4h12q4 0 4 4v7" stroke-width="5"/><rect x="7" y="19" width="50" height="36" rx="6" fill="#c97b45"/><path d="M17 19v36M47 19v36" stroke-width="3.500"/>' + star(32, 37, 10, '#ffd23f') },
  { id: 'round-the-world', name: 'Round the World', say: 'Win a World Tour', art: '<circle cx="32" cy="32" r="25" fill="#17b3aa"/><path d="M33 9q12 0 20 12l-5 9q-7 3-11-2t-10-3-3-9z" fill="#ff5fa2" stroke-width="3"/><path d="M9 35q9-7 17-1t5 11-10 6q-9-5-12-16z" fill="#ffd23f" stroke-width="3"/><circle cx="32" cy="32" r="25"/>' },
].map(b => ({ ...b, art: pic(b.art) }));
const ids = BADGES.map(b => b.id);

let kept = null;
const read = () => { if (kept) return kept; let o = null; try { o = JSON.parse(localStorage.getItem(KEY)); } catch { /* none, then */ } const list = v => Array.isArray(v) ? [...new Set(v.filter(x => typeof x === 'string'))] : []; return kept = { have: list(o?.have).filter(x => ids.includes(x)), seen: list(o?.seen).slice(0, 40) }; };
const write = () => { try { localStorage.setItem(KEY, JSON.stringify(kept)); } catch { /* until the tab closes */ } };
export const have = id => read().have.includes(id);
export const count = () => read().have.length;
/** the badge, if it is new; nothing if you had it */
export function earn(id) { const b = BADGES.find(b => b.id === id); if (!b || have(id)) return null; read().have.push(id); write(); tell(id); return b; }
/** another river finished: true when that was the last of them */
export function been(river, all) { const r = read(); if (!r.seen.includes(river)) { r.seen.push(river); write(); } return all.every(x => r.seen.includes(x)); }

/** what one race was worth to somebody who got home in it */
export function home({ place, swims, dunks, rivals, last }) {
  const out = ['got-there']; if (place === 1 && rivals >= RULE.rivals) { out.push('top-can'); if (last) out.push('comeback'); }
  if (!swims) out.push('bone-dry'); if (swims >= RULE.swims) out.push('submarine'); if (dunks >= RULE.dunks) out.push('splash-damage'); return out;
}

// the page's own drawer, where there is one: nothing is loaded for it and nothing waits for it
let loud = () => 1; export const volume = f => { loud = f; };
const drawer = async () => { try { const p = globalThis.patch; return p?.has?.('achievements') && await p.getPlayer() ? p : null; } catch { return null; } };
async function tell(id) { try { const p = await drawer(); if (p) await p.unlock(id, { volume: loud() }); } catch { /* it keeps its own; so do we */ } }
/** what was earned before it had a drawer, or before anybody had signed in */
export async function hand() { const p = read().have.length && await drawer(); if (!p) return; try { const got = new Set((await p.achievements()).filter(a => a.unlockedAt || a.unlocked_at || a.unlocked).map(a => a.key)); for (const id of read().have) if (!got.has(id)) await p.unlock(id, { volume: 0 }); } catch { /* another day */ } }
