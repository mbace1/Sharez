// The words that get shouted: enough of them, short enough, never the same twice running, and only ever a reaction.
//   node test/shouts.mjs
import { SHOUTS, LOCAL, LONG, Shouts } from '../js/shouts.js?v=32';
import { TOUR } from '../js/tour.js?v=32';
import fs from 'node:fs';
let bad = 0, n = 0; const ok = (is, what) => { n++; if (!is) bad++; console.log((is ? '  ok   ' : '  FAIL ') + what); };
const every = [...Object.values(SHOUTS).flat(), ...Object.values(LOCAL).flatMap(l => Object.values(l).flat())];
ok(every.every(w => w.length <= LONG && w === w.toUpperCase().replace(/ X(\d)$/, ' x$1')), `${every.length} words, all in capitals and at most ${LONG} letters: ` + every.filter(w => w.length > LONG).join(', '));
ok(Object.entries(SHOUTS).every(([, l]) => l.length >= 2 && new Set(l).size === l.length), 'everything that happens has more than one, and no list says one twice');
ok(SHOUTS.tippy.length >= 6 && SHOUTS.tippy[0] === 'TIPPY!', 'the one you see most has the most, and starts with what the help calls it');
const ids = TOUR.map(l => l.river.id);
ok(ids.every(id => LOCAL[id]?.tippy) && Object.keys(LOCAL).every(id => ids.includes(id)), 'every river of the tour has some of its own, and nowhere else does');
ok(Object.values(LOCAL).every(l => Object.entries(l).every(([k, w]) => SHOUTS[k] && w.every(x => !SHOUTS[k].includes(x)))), 'for things that do happen, and new ones');
ok(!every.some(w => /BEER|DRUNK|BOOZE|KALJA/.test(w)), 'nobody shouts about beer');
const orders = ['LET GO!', 'PULL AWAY!', 'HOP TO BREAK!', 'HOP!', 'GRAB THE ROPE!', 'CLIMB!', 'HANG ON!', 'HOLD ON!', 'SHAKE IT!', 'THROW!'];
ok(!every.some(w => orders.includes(w)), 'a word that says what to press is not one of them');
let twice = 0, all = 0, first = 0;
for (const id of [null, ...ids]) for (let seed = 1; seed < 40; seed++) { const s = new Shouts(); s.begin(id, seed); for (const k of Object.keys(SHOUTS)) { const w = s.words(k), said = Array.from({ length: w.length * 3 }, () => s.say(k)); if (said.some((x, i) => i && x === said[i - 1])) twice++; if (new Set(said.slice(0, w.length)).size !== w.length || new Set(said.slice(w.length, w.length * 2)).size !== w.length) all++; if (said[0] !== w[0]) first++; } }
ok(!twice, 'never the same one twice running'); ok(!all, 'and all of them before any comes round again'); ok(!first, 'the plain one first, so a joke is never the first thing you read');
{ const s = new Shouts(); s.begin('kalja-kellunta', 5); const own = LOCAL['kalja-kellunta'].tippy; s.say('tippy'); ok(own.includes(s.say('tippy')) && s.say('cheers') === 'CHEERS!' && s.say('cheers') === 'KIPPIS!', 'and this river’s own straight after it'); }
const a = new Shouts(), b = new Shouts(); a.begin('the-nile', 7); b.begin('the-nile', 7); const go = s => Array.from({ length: 30 }, () => s.say('tippy')).join(); const x = go(a); ok(x === go(b), 'the same race says the same things'); b.begin('the-nile', 8); ok(x !== go(b), 'and another race others');
a.begin('the-nile', 3); const h = a.hold(1, 'tippy', 5); ok(a.hold(1, 'tippy', 5) === h && a.hold(2, 'tippy', 5) !== h && a.hold(1, 'tippy', 9) !== h, 'a word stays for as long as it is true, two people have two, and the next time it is another');
const src = fs.readFileSync(new URL('../js/main.js', import.meta.url), 'utf8'), keys = [...src.matchAll(/say\(([^()]*(?:\([^()]*\))?[^()]*)\)/g)].flatMap(m => [...m[1].matchAll(/'([a-z][a-z:]*)'/g)].map(q => q[1])).filter(k => !['hop', 'time', 'go', 'trick', 'in:'].includes(k));
ok(keys.length > 20 && keys.every(k => SHOUTS[k]), `the page asks for ${keys.length}, and there are words for each: ` + keys.filter(k => !SHOUTS[k]).join(' '));
const asked = new Set([...keys, 'tippy', 'swim', 'trick1', 'trick2', 'trick3', 'trick4']); ok(Object.keys(SHOUTS).every(k => k.startsWith('in:') || asked.has(k)), 'and none that nobody asks for: ' + Object.keys(SHOUTS).filter(k => !k.startsWith('in:') && !asked.has(k)).join(' '));
console.log(bad ? `${bad} of ${n} failed` : `all ${n} shouts checks passed`); process.exit(bad ? 1 : 0);
