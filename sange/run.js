// The run, as data and arithmetic: seed, roads, who comes, what is offered.
// No three.js, no page, no clock, so test/run.mjs can check it in bare node.
//
// Everything here is drawn from the seed. Nothing here may use Math.random():
// two people who type the same seed must be offered the same night.

export function rngFrom(text) {
  let h = 2166136261;
  for (const c of String(text)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  let s = h >>> 0;
  const next = () => {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.int = (n) => Math.floor(next() * n);
  next.pick = (a) => a[next.int(a.length)];
  next.shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = next.int(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  return next;
}
// letters and digits nobody mixes up when reading one out across a room
const SEED_CHARS = 'ACDEFGHJKLMNPQRTUVWXY34679';
export const newSeed = (r = Math.random) => Array.from({ length: 5 }, () => SEED_CHARS[Math.floor(r() * SEED_CHARS.length)]).join('');
export const cleanSeed = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);

export const ACTS = [
  { k: '夕', name: 'Dusk', phase: 1, boss: 'oni', bossName: 'The Gate Oni', bossHint: 'Leave the ground its club falls on, or parry it' },
  { k: '夜', name: 'Night', phase: 2, boss: 'dragon', bossName: 'Ryū of the Grey Wood', bossHint: 'Dodge the dive, leave the burning ring, strike the head at rest' },
  { k: '暁', name: 'Dawn', phase: 3, boss: 'master', bossName: 'The Last Swordsman', bossHint: 'He guards. Sweep breaks it, a parry opens him' },
];
export const STEPS = 4;                              // stages an act, the last a boss
export const LENGTH = ACTS.length * STEPS;
export const actOf = (stage) => ACTS[Math.min(ACTS.length - 1, Math.floor(stage / STEPS))];
export const actAlong = (stage) => stage % STEPS / (STEPS - 1);            // 0 at an act's first stage, 1 at its last
// what the sky does, stage by stage. The dragon brings its rain, the oni a fall of petals, and
// for the last of them everything left on the trees comes down
// Three kinds of weather, and each changes the fight as much as the picture. One of the three stages of every act has some for
// certain, the first stage of all never does, and it is never the same twice running
export const SKIES = [
  { id: 'rain', k: '雨', rain: 1, dull: 1, fall: .5, say: 'Rain. When the sky lights up, the dead stop and look' },
  { id: 'fog', k: '霧', fog: 1, fall: .6, say: 'Thick fog. They see you late. Strike first' },
  { id: 'wind', k: '嵐', blow: 1, dull: .4, fall: 2.9, say: 'A storm. Go with the gusts, not against them' },
];
export const skyOf = (seed, stage) => {
  const rng = rngFrom(`${seed}/sky`); let was = -1, out = null;
  for (let act = 0; act < ACTS.length; act++) { const sure = act ? rng() * 3 | 0 : 1 + (rng() * 2 | 0); for (let i = 0; i < STEPS; i++) { const p = rng(), w = rng(); let k = -1; if (i < STEPS - 1 && act + i > 0 && (i === sure || p < .25)) { k = w * 3 | 0; if (k === was) k = (k + 1) % 3; } was = k; if (act * STEPS + i === stage) out = k < 0 ? null : SKIES[k]; } }
  return out;
};
export const weatherOf = (seed, stage) => {
  if (isBoss(stage)) return [{ fall: 2 }, { rain: 1, fall: .5 }, { fall: 3.4 }][Math.min(2, stage / STEPS | 0)];
  return skyOf(seed, stage) || {};
};
export const isBoss = (stage) => stage % STEPS === STEPS - 1;

export const ROADS = {
  rout: { k: '戦', name: 'Rout', goal: 'Cut them all down', pays: '' },
  bell: { k: '鐘', name: 'The bell', goal: 'Hold out until the bell stops', pays: '1 petal more' },
  hunt: { k: '仇', name: 'The marked one', goal: 'Find the marked swordsman', pays: 'twice as deep' },
  shrine: { k: '社', name: 'The shrine', goal: 'Nobody to fight', pays: 'petals' },
  lamp: { k: '灯', name: 'The lamp bearer', goal: 'See her across before her lamp goes out', pays: 'twice as deep' },
  well: { k: '井', name: 'The well', goal: 'Nobody to fight', pays: 'something for something' },
  boss: { k: '主', name: 'Boss', goal: '', pays: 'all petals · twice as deep' },
};
export const QUIET = new Set(['shrine', 'well']);          // nobody there to fight
// Who is on the road. Weights, plus the first act each may turn up in.
export const HOSTS = [
  { id: 'dead', name: 'the restless dead', act: 0, w: { zombie: 7, gaki: 2, bandit: 1 }, crowd: 1.25 },
  { id: 'bandits', name: 'hanged men', act: 0, w: { bandit: 6, gaki: 1, archer: 1 }, lead: ['chief'], crowd: 1 },
  { id: 'gate', name: 'the fallen gate guard', act: 0, w: { bandit: 3, ronin: 3, spear: 1, glaive: 1 }, lead: ['chief'], crowd: 0.9 },
  { id: 'hungry', name: 'the hungry ones', act: 0, w: { gaki: 6, zombie: 3 }, lead: ['monk'], crowd: 1.1 },
  { id: 'mountain', name: 'something off the mountain', act: 0, w: { zombie: 4, gaki: 4 }, lead: ['troll'], crowd: 0.85 },
  { id: 'funeral', name: 'a funeral nobody left', act: 1, w: { zombie: 6, ghost: 2 }, lead: ['monk', 'monk'], crowd: 1 },
  { id: 'block', name: 'the execution ground', act: 1, w: { bandit: 5, ghost: 1, zombie: 1 }, lead: ['headless', 'headless'], crowd: 0.9 },
  { id: 'archers', name: 'archers in the trees', act: 1, w: { archer: 3, bandit: 4, zombie: 1 }, crowd: 0.9 },
  { id: 'spears', name: 'a wall of spears', act: 1, w: { spear: 3, glaive: 2, ronin: 2, bandit: 2 }, lead: ['chief', 'chief'], crowd: 0.85 },
  { id: 'shadows', name: 'shadows', act: 1, w: { shinobi: 4, zombie: 3, ghost: 1 }, crowd: 0.9 },
  { id: 'war', name: 'a war band', act: 2, w: { ronin: 4, spear: 1, glaive: 2, archer: 2, shinobi: 1 }, lead: ['chief', 'headless', 'oni'], crowd: 0.9 },
  { id: 'hell', name: 'what follows the oni', act: 2, w: { zombie: 5, gaki: 3, shinobi: 1, ghost: 1 }, lead: ['oni', 'troll'], crowd: 1.1 },
];
// The same people, harder to put down, as the night goes on: extra life by act.
// This is what the masks are for: whoever has none by the second act will feel it.
export const TOUGH = { bandit: [0, 1, 2], ronin: [0, 1, 3], spear: [0, 1, 3], shinobi: [0, 1, 2], archer: [0, 0, 1], zombie: [0, 1, 2], gaki: [0, 0, 1], oni: [0, 6, 12], troll: [0, 7, 14], headless: [0, 1, 3], chief: [0, 2, 4], glaive: [0, 1, 3], monk: [0, 1, 3], ghost: [0, 0, 1] };
export const toughness = (kind, stage) => (TOUGH[kind] || [0, 0, 0])[Math.min(2, Math.floor(stage / STEPS))];
// How many of those who can wear armour come in it, by act. A cut does not stop a man in armour, so this is what ends a night of only cutting
export const cladding = (stage, all = false) => all ? 1 : [0, .4, .7][Math.min(2, Math.floor(stage / STEPS))];
// How many may be striking at once. It counts for more than how many of them there are
// It climbs faster from the second act on, when somebody has four gifts and two of them have met
export const strikers = (stage, players = 1) => Math.min(9 + 2 * players, Math.round(Math.min(11, 4 + Math.floor((stage + 1) / 2) + Math.floor(stage / STEPS) + (stage > STEPS + 1 ? 1 : 0)) * (1 + CO.strike * (players - 1))));
export const alive = (stage, players = 1, light = false) => Math.min(light ? 10 + players : 13 + 2 * players, Math.round((10 + Math.floor(stage * 0.4)) * (1 + CO.crowd * (players - 1))));
// What each friend beside you adds: two of you are better than twice one, so it is more than it looks like.
// `boss` and `big` are life, `crowd` how many more stand there and `strike` how many more may come at once. Measured with two and with four (test/run.cjs --measure)
// and `rest`, by how many of you there are, is how much of his breather each of them takes: there is only room for so many on the screen,
// so two of you would meet half as many each. What you get to see before a blow lands is never shorter
export const CO = { boss: 1.5, strike: 0.9, crowd: 0.4, big: 0.6, rest: [1, 1, 0.5, 0.65, 0.8] };

function draw(rng, w) {
  const e = Object.entries(w); let r = rng() * e.reduce((s, [, n]) => s + n, 0);
  for (const [k, n] of e) if ((r -= n) <= 0) return k;
  return e[0][0];
}
// The people of one stage, in the order they come. `players` changes how many,
// never who the seed says they are, so a friend joining does not reroll the road.
export function muster(seed, stage, road, players = 1) {
  const rng = rngFrom(`${seed}/muster/${stage}/${road.type}/${road.host}`), host = HOSTS.find((h) => h.id === road.host) || HOSTS[0];
  const base = (32 + stage * 5) * host.crowd * (road.type === 'hunt' ? 0.8 : road.type === 'bell' ? 2 : road.type === 'lamp' ? 1.5 : 1);
  const n = Math.round(base * (1 + 0.5 * (players - 1))), one = Math.round(base);
  const out = []; for (let i = 0; i < n; i++) out.push(draw(rng, host.w));
  // whoever the rest walk behind. One to a wave, spread through it, never first
  (host.lead || []).forEach((k, i, all) => { out[Math.floor(one * (0.3 + 0.55 * i / all.length))] = k; });
  if (stage === 0) for (let i = 0; i < 4 && i < n; i++) out[i] = 'zombie';   // the first four teach the cut
  return out;
}
// Two roads to choose from. They always differ in what you do or who you meet,
// and a shrine is never the only thing on offer.
export function roadsFor(seed, stage) {
  if (stage >= LENGTH) return [];
  if (isBoss(stage)) return [{ type: 'boss', host: actOf(stage).boss, view: stage % 4, mask: '' }];
  const rng = rngFrom(`${seed}/roads/${stage}`), act = Math.floor(stage / STEPS), step = stage % STEPS;
  const hosts = rng.shuffle(HOSTS.filter((h) => h.act <= act && h.act >= act - 1));
  const who = givers(seed, stage);
  if (stage === 0) return [{ type: 'rout', host: 'dead', view: 0, mask: who[0] }];
  const kinds = step === 0 ? ['rout', rng.pick(['rout', 'bell'])]
    : step === 1 ? [rng.pick(['rout', 'rout', 'lamp']), rng.pick(['bell', 'hunt'])]
      : [rng.pick(['rout', 'bell', 'hunt', 'lamp']), rng.pick(act ? ['shrine', 'well', 'well', 'hunt'] : ['shrine', 'shrine', 'well', 'hunt'])];
  if (kinds[0] === kinds[1] && kinds[0] === 'hunt') kinds[0] = 'bell';
  return rng.shuffle(kinds).map((type, i) => ({ type, host: QUIET.has(type) ? '' : hosts[i % hosts.length].id, view: rng.int(4), mask: QUIET.has(type) ? '' : type === 'hunt' && who[i] === 'smith' ? who[2] : who[i] }));
}

// ---- the masks ----
// Six of the wood's own hang on the roads. Each gives one thing, and gives it to one of your
// moves: whoever that move touches carries it off on him. `does` is what it does, by how deep it is.
export const MASKS = [
  { id: 'fox', k: '狐', name: 'The Fox', gift: 'fire', hex: '#ff8a2b', does: ['Burns whoever it touches', 'Burns them twice as fast', 'Burns them three times as fast'],
    says: ['You smell of smoke already. Come here.', 'Dead men are dry. Had you noticed?', 'I never put anything out.'], fell: ['You went out. I can light you again.', 'Ash is only somebody who hurried.'] },
  { id: 'tiger', k: '虎', name: 'The Tiger', gift: 'thunder', hex: '#8fa8ff', does: ['Puts lightning in them: hurt one, and it jumps to the next', 'The lightning in them does 2', 'The lightning in them does 3'],
    says: ['Hit one. I will see to the one beside him.', 'Count after the flash. Then stop counting.', 'You are standing too far from trouble.'], fell: ['The sky does not sulk when it misses.', 'Louder, tomorrow.'] },
  { id: 'crane', k: '鶴', name: 'The Crane', gift: 'snow', hex: '#a8ecff', does: ['Chills them: slow to move, slow to strike', 'Chills them, colder', 'Chills them almost to a stop'],
    says: ['Be still. Now let them be.', 'Snow is patient. It has buried better swordsmen.', 'Slowly. You have the whole night.'], fell: ['You hurried. We will go again, quietly.', 'It is warm under snow, they say. Get up.'] },
  { id: 'hare', k: '兎', name: 'The Hare', gift: 'moon', hex: '#fff0b8', does: ['Lands twice: the same wound opens again', 'Lands twice, the second time for 2', 'Lands twice, the second time for 3'],
    says: ['Once for him. Once for his shadow.', 'Everything happens twice. Watch the water.', 'I saw this fight already. You did well.'], fell: ['Again, then. I am good at again.', 'The moon falls every night. Look at her.'] },
  { id: 'crow', k: '烏', name: 'The Crow', gift: 'dark', hex: '#b06bff', does: ['Marks them: everything hurts them 1 more', 'Marks them: everything hurts them 2 more', 'Marks them: everything hurts them 3 more'],
    says: ['That one. And that one. I am hungry.', 'I will show you where. You bring the knife.', 'They were ours before they were buried.'], fell: ['We sat with you. Nobody ate. Much.', 'I know where you lie. I will show you.'] },
  { id: 'deer', k: '鹿', name: 'The Deer', gift: 'blossom', hex: '#ff7fb0', does: ['Leaves blossom in them: when they fall, your kiai fills', 'Leaves blossom in them, twice as much', 'Leaves blossom in them, three times as much'],
    says: ['What they do not need, you may have.', 'Things grow here because of what is under them.', 'Eat something. Even now.'], fell: ['You are in the ground already. Good. Grow.', 'Every petal I gave you came back to me.'] },
];
export const maskOf = (id) => MASKS.find((m) => m.id === id);
// The ones you walked past, and how often. Whoever you take something from again has forgotten it.
// The last swordsman comes with the three who mind the most; who was passed first minds more
export const passBy = (left, id) => { if (maskOf(id)) left[id] = (left[id] || 0) + 1; return left; };
export const grudges = (left, n = 3) => Object.entries(left).sort((a, b) => b[1] - a[1]).slice(0, n).map(([id]) => id);
// What a gift can be given to. `k` is stamped on the slip
export const MOVES = [
  { id: 'cut', k: '斬', name: 'The cut' }, { id: 'sweep', k: '薙', name: 'The sweep' }, { id: 'thrust', k: '突', name: 'The thrust' },
  { id: 'parry', k: '弾', name: 'The parry' }, { id: 'dodge', k: '躱', name: 'The dodge' }, { id: 'kiai', k: '気', name: 'The kiai' },
];
// each of them has one move that is its own, and does something more there
export const HOME = { fox: ['sweep', 'It spreads to everyone near him when he falls'], tiger: ['kiai', 'And it comes down out of the sky on each of them'], crane: ['parry', 'And whoever you turned aside freezes where he stands'], hare: ['cut', 'And the third cut of a chain leaves the blade'], crow: ['dodge', 'And your shadow cuts whoever you go through'], deer: ['thrust', 'Gives petals back twice as soon'] };
export const DEEP = 3;                               // how many times one gift can be given again
// Two of them cannot share one body. When the second gets in, both come out, and it has a name
export const PAIRS = {
  'fox+tiger': ['爆', 'Blast'], 'fox+crane': ['霧', 'Steam'], 'fox+hare': ['陽', 'Sunrise'], 'fox+crow': ['灰', 'Ash'], 'fox+deer': ['香', 'Incense'],
  'tiger+crane': ['霰', 'Hail'], 'tiger+hare': ['閃', 'Flash'], 'tiger+crow': ['嵐', 'Storm'], 'tiger+deer': ['芽', 'First thunder'],
  'crane+hare': ['鏡', 'Mirror'], 'crane+crow': ['凍', 'Black ice'], 'crane+deer': ['霜', 'Late frost'],
  'hare+crow': ['蝕', 'Eclipse'], 'hare+deer': ['朧', 'Hazy moon'], 'crow+deer': ['弔', 'Wake'],
};
export const pairOf = (a, b) => PAIRS[`${a}+${b}`] ? `${a}+${b}` : `${b}+${a}`;
// one gift, as a card reads it. `held` is {id: level}; a gift's id is 'fox:cut'
export function giftOf(mask, move, held = {}, more = 1) {
  const M = maskOf(mask), V = MOVES.find((v) => v.id === move), id = `${mask}:${move}`, was = held[id] || 0, to = Math.min(DEEP, was + more);
  const other = MASKS.find((m) => m.id !== mask && held[`${m.id}:${move}`]);
  return { id, mask, move, k: M.k, name: V.name, stamp: V.k, desc: move === 'dodge' && !was ? `${M.does[to - 1].replace('it touches', 'you go through')}` : M.does[to - 1], was, to, own: HOME[mask][0] === move ? HOME[mask][1] : '', over: other ? other.id : '' };
}
// Three gifts from one mask: which moves it will take tonight. A move that already carries
// another's is offered last, because taking it means giving that one up
export function giftsFrom(seed, stage, mask, held = {}, { rare = false } = {}) {
  const rng = rngFrom(`${seed}/mask/${stage}/${mask}`), order = rng.shuffle(MOVES).map((v) => v.id).filter((v) => (held[`${mask}:${v}`] || 0) < DEEP);
  const taken = (v) => MASKS.some((m) => m.id !== mask && held[`${m.id}:${v}`]), free = order.filter((v) => !taken(v)), full = order.filter(taken);
  // the first gift of a night goes on something you do without thinking
  if (!Object.keys(held).some((k) => k.includes(':'))) free.sort((a, b) => ['cut', 'sweep', 'thrust'].includes(b) - ['cut', 'sweep', 'thrust'].includes(a));
  return [...free, ...full].slice(0, 3).map((v) => giftOf(mask, v, held, rare ? 2 : 1));
}
// Who hangs on which road. Two roads never lead to the same one; now and then a road has only the smith,
// and the third is for a hunt that would have led to him: nobody hunts for a whetstone
export function givers(seed, stage) {
  const rng = rngFrom(`${seed}/givers/${stage}`), order = rng.shuffle(MASKS).map((m) => m.id);
  return [...stage && rng() < 0.34 ? rng.shuffle([order[0], 'smith']) : order.slice(0, 2), order[2]];
}

// ---- the smith ----
// No mask and nothing to say: he sees to the sword and whoever is behind it.
// `max` is how many times one can be taken
export const BLESSINGS = [
  { id: 'reach', k: '刃', name: 'Long edge', desc: 'Every strike reaches further', max: 2 },
  { id: 'flow', k: '流', name: 'Flow', desc: 'Strikes come faster', max: 3 },
  { id: 'wind', k: '風', name: 'Wind step', desc: 'Run faster, dodge again sooner', max: 3 },
  { id: 'spirit', k: '息', name: 'Deep breath', desc: 'The kiai fills faster', max: 3 },
  { id: 'heavy', k: '重', name: 'Heavy hand', desc: 'Sweeps do 1 more', max: 2 },
  { id: 'needle', k: '針', name: 'Needle', desc: 'Thrusts do 1 more and go further', max: 2 },
  { id: 'mail', k: '鎧', name: 'Mail', desc: 'The first blow each stage is turned', max: 2 },
  { id: 'petal', k: '花', name: 'Another petal', desc: 'One more petal, for good', max: 3 },
  { id: 'wrist', k: '盾', name: 'Iron wrist', desc: 'Guard holds longer, parry is easier', max: 2 },
  { id: 'breath', k: '起', name: 'Long breath', desc: 'The fallen last longer and rise faster', max: 2, coop: true },
  { id: 'unbroken', k: '連', name: 'Unbroken', desc: 'From a chain of ten, everything does 1 more', max: 1, rare: true },
  { id: 'last', k: '散', name: 'Last petal', desc: 'On your last petal, double damage', max: 1, rare: true },
];
export const PETAL_REST = { id: 'rest', k: '社', name: 'Rest', desc: 'All petals back', max: 99 };
// Three things the smith will do. `held` is {id: level}. A rare one now and then
export function offerFor(seed, stage, held = {}, { coop = false } = {}) {
  const rng = rngFrom(`${seed}/offer/${stage}`), open = BLESSINGS.filter((b) => (held[b.id] || 0) < b.max && (coop || !b.coop));
  // a fixed order for every one, then a filter: taking one never reshuffles the rest
  const order = rng.shuffle(BLESSINGS).filter((b) => open.includes(b)), rares = order.filter((b) => b.rare), plain = order.filter((b) => !b.rare), out = rng() < 0.35 ? [...plain.slice(0, 2), ...rares.slice(0, 1)] : plain.slice(0, 3);
  for (const b of [...plain, ...rares]) if (out.length < 3 && !out.includes(b)) out.push(b);
  return out;
}

// What the one you are sent after is. The first act has only the plain kind
export const TRAITS = {
  iron: { k: '鉄', name: 'in iron', hint: 'No edge goes through it. Take his balance first' },
  two: { k: '双', name: 'and his brother', hint: 'Whichever is left will not be calm about it' },
};
export const traitOf = (seed, stage) => stage < STEPS - 1 ? '' : rngFrom(`${seed}/trait/${stage}`).pick(['', 'iron', 'two']);

// ---- the swords ----
// Four of them, and he carries one. `tempo` stretches a blow, `reach` its length, `turn` how early a guard may go up and still
// turn a blade, `quick` how soon he can dodge again, `push` what it does to whoever it does not kill, `wear` what it does to
// balance. `long` is how it looks: length, and breadth
export const SWORDS = [
  { id: 'first', k: '刀', name: 'The first sword', desc: 'Neither long nor short. It knows your hand: the kiai fills faster', long: [1, 1], breath: 1.25 },
  { id: 'long', k: '長', name: 'The long sword', desc: 'Half as far again, and it throws back whoever it does not kill', price: 'Every blow takes longer', long: [1.42, 1.12], tempo: 1.2, reach: 1.27, push: 1.9, quick: 1.25 },
  { id: 'short', k: '短', name: 'The short sword', desc: 'A quarter faster, and it turns blows no other sword would be in time for', price: 'You have to go in close', long: [.70, .96], tempo: .76, reach: .87, turn: 1.6, quick: .55 },
  { id: 'blunt', k: '鈍', name: 'The blunt sword', desc: 'Never sharpened. Whoever it does not kill is left open, and balance goes twice as fast', price: 'Slower, and shorter', long: [.96, 1.7], tempo: 1.14, reach: .95, wear: 2, opens: 1 },
];

// ---- the oaths ----
// Hung on the tree. One may be sworn for a night: it takes something from the first step to the last, and gives for as long
export const OATHS = [
  { id: 'cup', k: '盃', name: 'The empty cup', price: 'Two petals fewer, all night', desc: 'The first three masks give twice as deep' },
  { id: 'dark', k: '闇', name: 'No lantern', price: 'Nothing on the ground shows where a blow will land', desc: 'The kiai fills twice as fast' },
  { id: 'many', k: '群', name: 'Let them come', price: 'Two more of them may strike at once', desc: 'Every road gives a petal more' },
  { id: 'open', k: '捨', name: 'Lay down the guard', price: 'A raised guard stops nothing. Only the right moment does', desc: 'Every blow you turn opens all who stand near' },
  { id: 'one', k: '一', name: 'One face', price: 'Only one mask walks the wood tonight', desc: 'Every gift tonight is twice as deep' },
];
// three of them hang there, and which three goes round
export const oathsFor = (night) => [0, 1, 2].map((i) => OATHS[(night * 2 + i) % OATHS.length]);

// ---- the well ----
// It gives back something else than went in. `debt` is petals you will not see again tonight
export function tradesFor(seed, stage, held = {}, petals = 5, { coop = false } = {}) {
  const rng = rngFrom(`${seed}/well/${stage}`), who = rng.shuffle(MASKS).map((m) => m.id), out = [], mine = MOVES.map((v) => { const m = MASKS.find((q) => held[`${q.id}:${v.id}`]); return m && { mask: m.id, move: v.id, lv: held[`${m.id}:${v.id}`] }; }).filter(Boolean);
  const deep = giftsFrom(seed, stage, who[0], held, { rare: true })[0];
  if (petals > 2 && deep) out.push({ id: 'petal', gift: deep, debt: 1, price: 'A petal, for good' });
  const swap = mine.length && rng.pick(mine), to = swap && who.find((m) => m !== swap.mask && m !== who[0]);
  if (swap) { const g = giftOf(to, swap.move, {}, Math.min(DEEP, swap.lv + 1)); out.push({ id: 'swap', gift: { ...g, over: '' }, debt: 0, price: `${maskOf(swap.mask).name}, off the same move` }); }
  const rare = rng.shuffle(BLESSINGS.filter((b) => b.rare && (held[b.id] || 0) < b.max && (coop || !b.coop)))[0];
  if (rare && petals > 3 && out.length < 2) out.push({ id: 'steel', bless: rare, debt: 2, price: 'Two petals, for good' });
  out.push({ id: 'drink', heal: 2, debt: 0, price: '' });
  return out;
}

// ---- the one who sweeps ----
// He is there before every night but the first. What he has to say about how you fell, once; and then a little more of the
// rest of it, one thing a night, in this order
export const STORY = [
  'You again. Good. Mind the petals, I have just done that side.',
  'I sweep. They fall. It is not a quarrel. We have simply never agreed.',
  'The tree lends to whoever lies under it. It has never lent to me. I stand.',
  'There were forty of us who came up here to see the dawn. You have met most of them.',
  'The one with the lamp crosses every night, from there to there. She thinks it is far.',
  'When you fall I carry you back here. You are heavier than you look. It is the hat.',
  'The one at the end was the best of us. He saw it come up. Then he would not leave it.',
  'I asked him what it looked like. He said: quiet. He used to talk more.',
  'The well was dug for forty. It has been full ever since. Do not think about that while you drink.',
  'Everyone in this wood is dead but you. Have you wondered who told you that?',
  'One year I stopped sweeping. It came up to the knees. Nobody could find his own grave.',
  'If you see it, do not stand there looking. That is how he was caught. Look, and come back.',
  'The masks are only masks. We hung them up when we came. Something was cold, and got in.',
  'I know what you are going to ask. Yes. I planted it. On the first of us. It seemed a waste of the ground.',
  'I have not been up to look at it myself. Somebody has to do this side.',
];
export const AFTER_DAWN = ['So. What colour was it? No, do not tell me. I can see it on the sword.', 'You came back. He never thought of that.', 'Somebody will stand at the end tonight with your hat on. Be polite. Then be quick.', 'Again? You will wear a path in it.'];
// what the young tree has made of it, the first time he sees it that size
export const TREE = [[1, 'You fed it. I water it every day and it has never once looked at me like that.'], [5, 'It has company now. It leans toward you. I have seen it.'], [10, 'It is taller than you. Do not take it badly. It is also the hat.'], [15, 'Petals. Its own. I shall have to sweep twice.'], [18, 'That is all it wants. It was a stick when you came. So were you.']];
export const PLANT = 'That one is young. Give it what they leave in your hand. Cut, and a stone takes it. Sweep, and the stone turns over.';
// ---- the one with the lamp ----
// Once she has been seen across she knows the way to the tree. She says one thing a night, and how it went the last time first
export const ACROSS = 'We were over before it had burned a finger’s width. I noticed.', WENT_OUT = 'It went out. It does that. I was not angry. I was only dark.';
export const LAMPLIT = [
  'It was you beside me. I took you for the wind, keeping its distance.',
  'I am bringing this across. Somebody asked me to. I expect they are still waiting.',
  'He says it is from there to there. It has never once been that short.',
  'Tie this to you, if you like. It is only the end of a wick. It still knows how to burn.',
  'There used to be forty bowls to carry. I counted them out. Now I count them in.',
  'Your hat is very large. That is good. I can follow it from behind.',
  'I have lit the same lamp every night since. The oil never goes down. I try not to look.',
  'I saw the light at the end once. It was nobody’s. I did not care for it.',
  'He planted a tree on one of us and will not say which. I think it is the one who was going to meet me.',
  'If I ever get there, do not tell me. I would have to put it down.',
];
export const REMARKS = {
  zombie: 'The slow ones had you. They are only slow until you look away.', bandit: 'A hanged man. He was in a hurry the first time, too.', ronin: 'His armour is older than he was. Do not cut at it. Wait for him.', spear: 'A spear is all at one end. You were standing at that end.',
  archer: 'Arrows. Stand behind one of the others. They are past minding.', shinobi: 'You were looking at the ground. That one came from up there.', oni: 'It sat down on you. It does that.', lord: 'The oni at the gate. It never liked guests, not even while it was a gate.', glaive: 'That blade goes all the way round. So did you, nearly.',
  chief: 'He only pointed at you. The other two did the work. It was like that when they were alive.',
  gaki: 'The hungry ones. I counted what was left. It is all there.', headless: 'He is looking for it, you know. He thought it was yours.', monk: 'He does not fight. He asks them, and they get up. Go to him first.', ghost: 'You heard her too late. One always does.', troll: 'A stone that size. I had to roll it off.',
  marked: 'He used to teach. You were an easy lesson.', past: 'Yourself, this time. I did not know which of you to carry.', master: 'You reached him. I could hear it from here.', dragon: 'Fire. I swept you up. I mean that exactly as I say it.',
};
export const remarkFor = (by, won, dawns = 0) => won ? AFTER_DAWN[Math.min(AFTER_DAWN.length - 1, Math.max(0, dawns - 1))] : REMARKS[by] || 'I did not see what it was. Nor did you, I think.';
