// ---------- what is left when a night is over ----------
// Everything that outlives one: the young tree and the stones round it, the second face of each sword, the charms people give
// you, and how dark you want it. Pure data and arithmetic, as run.js is: no screen, no clock. What a thing does when it is
// in force is main.js; this only says what there is, what it takes to have it, and how much of it there is.
// A seed that somebody typed is the same night for everybody, so none of this is in force there.
import { MASKS, SWORDS, maskOf } from './run.js?v=24';

// ---- the stones ----
// What the dead leave in your hand you may carry back and give to the tree. Six stones stand round it and each has two sides.
// Which side is up can be changed for nothing: what you gave went into the stone, not into a side of it. `is` is how much
// that side does when the stone is one, two or three deep
export const COST = [50, 180, 450];
export const ROOTS = [
  { id: 'life', k: '命', sides: [
    { id: 'bloom', name: 'Another petal', is: [1, 2, 3], says: (n) => `${n > 1 ? `${n} petals` : 'One petal'} more, every night` },
    { id: 'rise', name: 'Not yet', is: [1, 2, 4], says: (n) => `Once a night you fall and get up again, with ${n > 1 ? `${n} petals` : 'one petal'}` }] },
  { id: 'air', k: '息', sides: [
    { id: 'drawn', name: 'A breath in hand', is: [25, 45, 70], says: (n) => `The kiai is ${n}% full wherever you arrive` },
    { id: 'close', name: 'Close enough to feel', is: [6, 10, 15], says: (n) => `Every blow you slip through fills the kiai by ${n}%` }] },
  { id: 'step', k: '足', sides: [
    { id: 'light', name: 'Light foot', is: [.85, .72, .58], says: (n) => `The wait after a dodge is ${Math.round((1 - n) * 100)}% shorter` },
    { id: 'after', name: 'Out of nowhere', is: [.5, .9, 1.4], says: (n) => `For ${n === .5 ? 'half a second' : n === .9 ? 'a second' : 'a second and a half'} after a dodge your blow does one more` }] },
  { id: 'steel', k: '刃', sides: [
    { id: 'weigh', name: 'Weight behind it', is: [1.2, 1.4, 1.65], says: (n) => `The strong lose their footing ${Math.round((n - 1) * 100)}% faster` },
    { id: 'clean', name: 'Clean work', is: [9, 7, 5], says: (n) => `Every ${{ 9: 'ninth', 7: 'seventh', 5: 'fifth' }[n]} time you end one who is open, a petal comes back` }] },
  { id: 'palm', k: '掌', sides: [
    { id: 'sure', name: 'Sure hand', is: [1.12, 1.24, 1.38], says: (n) => `The moment to turn a blow is ${Math.round((n - 1) * 100)}% longer` },
    { id: 'far', name: 'Open hand', is: [1.5, 2, 2.6], says: (n) => `What they leave comes to you from ${n === 1.5 ? 'half as far again' : n === 2 ? 'twice as far' : 'almost anywhere'}, and is worth more breath` }] },
  { id: 'luck', k: '縁', sides: [
    { id: 'deep', name: 'Good company', is: [.12, .22, .34], says: (n) => `One gift in ${Math.round(1 / n)} is twice as deep` },
    { id: 'smith', name: 'The smith owes you', is: [1, 2, 3], says: (n) => `You begin with ${n > 1 ? `${n} pieces` : 'a piece'} of his work` }] },
];
export const DEPTH = COST.length, FULL = ROOTS.length * DEPTH;
// `kept` is {life: [depth, side], …}
export const stoneOf = (kept = {}, id) => { const [lv = 0, side = 0] = kept[id] || []; return { lv: Math.max(0, Math.min(DEPTH, lv | 0)), side: side ? 1 : 0 }; };
export const costOf = (kept, id) => COST[stoneOf(kept, id).lv] ?? 0;          // what the next depth takes; nothing when it is full
export const grown = (kept = {}) => ROOTS.reduce((n, r) => n + stoneOf(kept, r.id).lv, 0);
// how much a side does tonight: 0 if it is face down, or if nothing was ever given to it
export function gives(kept, side) { for (const r of ROOTS) { const j = r.sides.findIndex((s) => s.id === side); if (j < 0) continue; const s = stoneOf(kept, r.id); return s.side === j && s.lv ? r.sides[j].is[s.lv - 1] : 0; } return 0; }
// feed it, turn it. Both give back a new book, or null when that cannot be done
export function feed(kept, id, souls) { const s = stoneOf(kept, id), c = costOf(kept, id); return c && souls >= c ? { kept: { ...kept, [id]: [s.lv + 1, s.side] }, souls: souls - c } : null; }
export const over = (kept, id) => { const s = stoneOf(kept, id); return { ...kept, [id]: [s.lv, 1 - s.side] }; };

// ---- the other face of a sword ----
// It learns something from what has been done with it. `deed` is what is counted, `need` how often; after that it can be
// turned over, back and forth, for nothing. Each of them changes what a move does and takes something for it
export const FORMS = [
  { id: 'first2', of: 'first', k: '抜', name: 'The first sword, unhurried', need: 1, deed: 'gate', ask: () => 'Fell the oni at the gate with it', desc: 'Stand still for a breath and it goes home. What it does coming out again is worth three', price: 'The kiai fills no faster', breath: 1, home: .45, draw: 2 },
  { id: 'long2', of: 'long', k: '薙', name: 'The long sword, swung wide', need: 12, deed: 'three', ask: (n) => `Strike three with one stroke, twelve times. ${n} so far`, desc: 'Every sweep goes all the way round', price: 'Slower still', tempo: 1.3, round: 1 },
  { id: 'short2', of: 'short', k: '返', name: 'The short sword, turned over', need: 25, deed: 'turned', ask: (n) => `Turn twenty-five blows with it. ${n} so far`, desc: 'Whatever you turn goes back into whoever sent it', price: 'A raised guard holds one blow, not two', back: 2, frail: 2.2 },
  { id: 'blunt2', of: 'blunt', k: '震', name: 'The blunt sword, let fall', need: 12, deed: 'broke', ask: (n) => `Take the footing from twelve of the strong. ${n} so far`, desc: 'When you end one of them the ground shakes, and all who stand near are open', price: 'It throws nobody back', push: .35, quake: 3.4 },
].map((f) => ({ ...SWORDS.find((s) => s.id === f.of), ...f }));
export const formOf = (sword) => FORMS.find((f) => f.of === (sword.of || sword.id));
export const knows = (deeds = {}, form) => (deeds[form.id] || 0) >= form.need;
export const swordOf = (id) => SWORDS.find((s) => s.id === id) || FORMS.find((f) => f.id === id) || SWORDS[0];

// ---- the charms ----
// Given, not bought, and one of them is worn for a night. Three people give one; and each of the masks, once you have
// taken what it had four times, leaves you something by which it finds you first
const HERS = 4;
export const CHARMS = [
  { id: 'straw', k: '箒', name: 'A straw from his broom', from: 'The one who sweeps', desc: 'The first blow in every place does nothing', has: (n) => (n.nights || 0) >= 5 },
  { id: 'wick', k: '灯', name: 'An end of her wick', from: 'The one with the lamp', desc: 'You see it coming: every blow of theirs takes a little longer to fall', has: (n) => (n.across || 0) >= 1 },
  { id: 'cord', k: '己', name: 'The cord off your own sword', from: 'You, the night before', desc: 'Half as much again of what they leave stays in your hand', has: (n) => (n.self || 0) >= 1 },
  ...MASKS.map((m) => ({ id: 'by-' + m.id, k: m.k, mask: m.id, name: `Something of ${m.name.toLowerCase()}’s`, from: m.name, desc: `${m.name} waits at the end of the first road, and what is given there is twice as deep`, has: (n) => ((n.worn || {})[m.id] || 0) >= HERS })),
];
export const charmsOf = (night) => CHARMS.filter((c) => c.has(night));
export const charmOf = (id) => CHARMS.find((c) => c.id === id) || null;

// ---- how dark ----
// After the first dawn the night can be made worse, one thing at a time and always in this order. All that is below a step
// is in it too. It is counted in lanterns that are not lit
export const DARK = [
  { id: 'crowd', name: 'Nobody waits his turn', desc: 'Two more of them may strike at once' },
  { id: 'clad', name: 'They came in armour', desc: 'Everyone who can wear it does, from the first road on' },
  { id: 'swift', name: 'They have done this before', desc: 'Every blow of theirs comes a fifth sooner' },
  { id: 'spare', name: 'Nothing comes back by itself', desc: 'No petal for a road walked to its end' },
  { id: 'names', name: 'The named ones have heard', desc: 'Marked men wear iron or bring a brother, and the bosses begin the way they used to finish' },
  { id: 'lean', name: 'It was a hard winter', desc: 'Two petals fewer' },
  { id: 'faces', name: 'He wears more than you left him', desc: 'The last of them has three masks, whatever you did' },
  { id: 'bare', name: 'And you are only you', desc: 'Three petals to begin with, whatever has grown' },
];
export const PER = .25;          // and each of them is worth a quarter more of what they leave
export const deepest = (night) => Math.max(-1, ...Object.values(night.dawns || {}));          // the darkest night that has been seen out: -1 is none
export const mayGo = (night) => night.wins ? Math.min(DARK.length, Math.max(0, deepest(night)) + 1) : 0;
export const dark = (level, id) => { const i = DARK.findIndex((d) => d.id === id); return i >= 0 && i < level; };
export const worth = (n, level = 0, more = 1) => n * (1 + PER * level) * more;
export const waitsFor = (charm) => { const c = charmOf(charm); return c && maskOf(c.mask) ? c.mask : ''; };
