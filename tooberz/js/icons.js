// WHAT IS IN YOUR HAND, AS A PICTURE: one drawing for everything a crate can hold, in the menus' line.
// Text says it too (main.js), so nobody has to know a drawing to play.
import { INK } from './logo.js?v=58';

const svg = s => `<svg viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="${INK}" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round">${s}</svg>`;
const duck = (body, more = '') => `<path d="M8 40q3 16 24 16t25-17q-7 4-14-1q4-4 3-11a12 12 0 0 0-24 0q0 6 4 10q-9 5-18 3z" fill="${body}"/><path d="M22 24L10 27q2 7 12 5z" fill="#ff8a2e"/><path d="M32 22v.2" stroke-width="7"/>${more}`;
export const ICONS = {
  sling: '<path d="M32 58V40M32 40Q15 36 15 16M32 40Q49 36 49 16" stroke-width="14"/><path d="M32 58V40M32 40Q15 36 15 16M32 40Q49 36 49 16" stroke="#c98d5a" stroke-width="6"/><path d="M15 14Q32 34 49 14" stroke="#ff5fa2" stroke-width="5"/><circle cx="32" cy="24" r="6" fill="#fff"/>',
  plunger: '<path d="M31 34L54 10" stroke-width="13"/><path d="M31 34L54 10" stroke="#f0c27e" stroke-width="5"/><path d="M8 40Q15 20 35 29Q44 48 25 56Q8 56 8 40z" fill="#f0374a"/><path d="M8 40Q23 38 25 56" stroke-width="3.6"/>',
  balloon: '<path d="M32 8c13 9 21 19 21 30a21 20 0 0 1-42 0C11 27 19 17 32 8z" fill="#35b6ff"/><path d="M20 38q1 9 9 11" stroke="#fff"/><path d="M27 8l5-4 5 4-5 4z" fill="#ff5fa2"/>',
  paddle: '<path d="M24 40L52 12" stroke-width="12"/><path d="M24 40L52 12" stroke="#f0c27e" stroke-width="4.5"/><path d="M47 7l10 10" stroke-width="8"/><path d="M27 29Q9 35 8 56Q29 55 35 37z" fill="#ff7a4a"/>',
  squirt: '<path d="M8 24h40v11H33l-3 21H17l2-21H8z" fill="#ff8a2e"/><path d="M48 26h8v6h-8z" fill="#ffd23f"/><path d="M15 12h20v12H15z" fill="#35b6ff"/><path d="M34 35q8 1 6 9h-7" />',
  mine: duck('#ffd23f', '<path d="M46 14l9-8M47 22l11-1M39 9l2-6" stroke="#f0374a" stroke-width="4.6"/>'),
  noodle: '<path d="M12 54Q8 30 28 32T52 10" stroke-width="18"/><path d="M12 54Q8 30 28 32T52 10" stroke="#ff5fa2" stroke-width="9.5"/><path d="M52 10v.2" stroke="#fff" stroke-width="4"/>',
  horn: '<path d="M27 24L56 9v32L27 31z" fill="#f0374a"/><path d="M11 25h16v31H11z" fill="#fff"/><path d="M11 40h16" stroke="#35b6ff" stroke-width="7"/><path d="M15 25v-7h8v7" fill="#ffd23f"/>',
  bubble: '<circle cx="38" cy="25" r="17" fill="#c9f6ff"/><path d="M29 21q3-7 10-7" stroke="#fff"/><path d="M26 37L11 55" stroke-width="10"/><path d="M26 37L11 55" stroke="#b06cff" stroke-width="3.6"/><circle cx="53" cy="49" r="5" fill="#c9f6ff" stroke-width="3.4"/>',
  homing: duck('#ffd23f', '<path d="M47 6a11 11 0 1 1 0 22a11 11 0 1 1 0-22zM47 2v9M47 23v9M32 17h9M53 17h9" stroke="#f0374a" stroke-width="3.8"/>'),
  fizz: '<path d="M20 16h24v36H20z" fill="#ffd23f"/><path d="M20 27h24v12H20z" fill="#8b3fe0"/><path d="M22 10h20l2 6H20z" fill="#e9f1f8"/><path d="M27 52l-5 9M32 53v9M37 52l5 9" stroke="#35b6ff" stroke-width="5"/><path d="M27 33h10" stroke="#fff"/>',
  brolly: '<path d="M32 12v38q0 8-8 7" stroke-width="5"/><path d="M6 33a26 23 0 0 1 52 0q-6-5-13 0q-6-5-13 0q-6-5-13 0q-7-5-13 0z" fill="#ff5fa2"/><path d="M19 33q1-14 13-22M45 33q-1-14-13-22" stroke-width="3.4"/><path d="M32 10V5"/>',
  bun: '<circle cx="32" cy="35" r="23" fill="#e8a552"/><path d="M32 36q-1-6 5-6q8 2 6 10q-4 9-14 7q-12-4-9-16q5-11 18-9" stroke="#8a4a1f" stroke-width="4.6"/><path d="M14 22q4-11 14-9t17-1q8 3 6 11q-4 4-7-1q-5 4-10 0q-5 6-10 1q-5 5-10-1z" fill="#fff"/>',
  anvil: '<path d="M4 16h52v9q-12 2-17 9v8h9v11H16V42h7v-8Q8 32 4 16z" fill="#8fa6c8"/><path d="M13 21h30" stroke="#fff" stroke-width="4"/>',
  plug: '<path d="M34 28q14-2 12-12t12-9" stroke-width="9"/><path d="M34 28q14-2 12-12t12-9" stroke="#e9f1f8" stroke-width="3" stroke-dasharray="1 6"/><path d="M8 34q0-8 22-8t22 8l-6 20q-2 5-16 5t-16-5z" fill="#f0374a"/><ellipse cx="30" cy="34" rx="22" ry="8" fill="#ff7a86"/>',
  beach: '<circle cx="32" cy="32" r="26" fill="#fff"/><path d="M32 6a26 26 0 0 1 24 16Q42 24 32 32Q36 18 32 6z" fill="#ff5fa2"/><path d="M52 49a26 26 0 0 1-32 6Q30 44 32 32Q39 45 52 49z" fill="#35b6ff"/><path d="M7 40a26 26 0 0 1 8-28Q20 25 32 32Q18 32 7 40z" fill="#ffd23f"/><circle cx="32" cy="32" r="26"/>',
  whisk: '<path d="M44 20L56 8" stroke-width="12"/><path d="M44 20L56 8" stroke="#ff8a2e" stroke-width="4.6"/><path d="M45 19Q17 12 8 38Q8 56 26 56Q52 47 45 19z" fill="#e6feff"/><path d="M45 19Q26 22 14 52M45 19Q42 38 26 56M45 19Q20 24 9 42" stroke-width="3.4"/>',
};
/** one of them, whole; nothing at all for a thing with no drawing */
export const icon = kind => ICONS[kind] ? svg(ICONS[kind]) : '';
