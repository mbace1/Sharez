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
export const weatherOf = (seed, stage) => {
  if (isBoss(stage)) return [{ fall: 2 }, { rain: 1, fall: .5 }, { fall: 3.4 }][Math.min(2, stage / STEPS | 0)];
  return stage === STEPS + (rngFrom(`${seed}/sky`)() * 3 | 0) ? { rain: .5, fall: .7 } : {};
};
export const isBoss = (stage) => stage % STEPS === STEPS - 1;

export const ROADS = {
  rout: { k: '戦', name: 'Rout', goal: 'Cut them all down', pays: 'a blessing' },
  bell: { k: '鐘', name: 'The bell', goal: 'Hold out until the bell stops', pays: 'a blessing · 1 petal' },
  hunt: { k: '仇', name: 'The marked one', goal: 'Find the marked swordsman', pays: 'a rare blessing' },
  shrine: { k: '社', name: 'The shrine', goal: 'Nobody to fight', pays: 'petals' },
  boss: { k: '主', name: 'Boss', goal: '', pays: 'a rare blessing · all petals' },
};
// Who is on the road. Weights, plus the first act each may turn up in.
export const HOSTS = [
  { id: 'dead', name: 'the restless dead', act: 0, w: { zombie: 7, gaki: 2, bandit: 1 }, crowd: 1.25 },
  { id: 'bandits', name: 'hanged men', act: 0, w: { bandit: 6, gaki: 1, archer: 1 }, crowd: 1 },
  { id: 'gate', name: 'the fallen gate guard', act: 0, w: { bandit: 3, ronin: 3, spear: 1, glaive: 1 }, crowd: 0.9 },
  { id: 'hungry', name: 'the hungry ones', act: 0, w: { gaki: 6, zombie: 3 }, lead: ['monk'], crowd: 1.1 },
  { id: 'mountain', name: 'something off the mountain', act: 0, w: { zombie: 4, gaki: 4 }, lead: ['troll'], crowd: 0.85 },
  { id: 'funeral', name: 'a funeral nobody left', act: 1, w: { zombie: 6, ghost: 2 }, lead: ['monk', 'monk'], crowd: 1 },
  { id: 'block', name: 'the execution ground', act: 1, w: { bandit: 5, ghost: 1, zombie: 1 }, lead: ['headless', 'headless'], crowd: 0.9 },
  { id: 'archers', name: 'archers in the trees', act: 1, w: { archer: 3, bandit: 4, zombie: 1 }, crowd: 0.9 },
  { id: 'spears', name: 'a wall of spears', act: 1, w: { spear: 3, glaive: 2, ronin: 2, bandit: 2 }, crowd: 0.85 },
  { id: 'shadows', name: 'shadows', act: 1, w: { shinobi: 4, zombie: 3, ghost: 1 }, crowd: 0.9 },
  { id: 'war', name: 'a war band', act: 2, w: { ronin: 4, spear: 1, glaive: 2, archer: 2, shinobi: 1 }, lead: ['headless', 'oni'], crowd: 0.9 },
  { id: 'hell', name: 'what follows the oni', act: 2, w: { zombie: 5, gaki: 3, shinobi: 1, ghost: 1 }, lead: ['oni', 'troll'], crowd: 1.1 },
];
// The same people, harder to put down, as the night goes on: extra life by act.
// This is what the blessings that do 1 more are for.
export const TOUGH = { bandit: [0, 0, 1], ronin: [0, 1, 2], spear: [0, 1, 2], shinobi: [0, 1, 1], archer: [0, 0, 1], zombie: [0, 0, 1], oni: [0, 4, 8], troll: [0, 5, 10], headless: [0, 0, 2], glaive: [0, 1, 2], monk: [0, 1, 2], ghost: [0, 0, 1] };
export const toughness = (kind, stage) => (TOUGH[kind] || [0, 0, 0])[Math.min(2, Math.floor(stage / STEPS))];
// How many may be striking at once. This, more than the head count, is the difficulty.
export const strikers = (stage, players = 1) => Math.min(8, 2 + Math.floor((stage + 1) / 2) + Math.floor((players - 1) * 1.2));
export const alive = (stage, players = 1, light = false) => Math.min(light ? 11 : 15, 8 + Math.floor(stage * 0.6) + (players - 1) * 2);

function draw(rng, w) {
  const e = Object.entries(w); let r = rng() * e.reduce((s, [, n]) => s + n, 0);
  for (const [k, n] of e) if ((r -= n) <= 0) return k;
  return e[0][0];
}
// The people of one stage, in the order they come. `players` changes how many,
// never who the seed says they are, so a friend joining does not reroll the road.
export function muster(seed, stage, road, players = 1) {
  const rng = rngFrom(`${seed}/muster/${stage}/${road.type}/${road.host}`), host = HOSTS.find((h) => h.id === road.host) || HOSTS[0];
  const base = (24 + stage * 3) * host.crowd * (road.type === 'hunt' ? 0.8 : road.type === 'bell' ? 2 : 1);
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
  if (isBoss(stage)) return [{ type: 'boss', host: actOf(stage).boss, view: stage % 4 }];
  const rng = rngFrom(`${seed}/roads/${stage}`), act = Math.floor(stage / STEPS), step = stage % STEPS;
  const hosts = rng.shuffle(HOSTS.filter((h) => h.act <= act && h.act >= act - 1));
  if (stage === 0) return [{ type: 'rout', host: 'dead', view: 0 }];
  const kinds = step === 0 ? ['rout', rng.pick(['rout', 'bell'])]
    : step === 1 ? ['rout', rng.pick(['bell', 'hunt'])]
      : [rng.pick(['rout', 'bell', 'hunt']), rng() < 0.75 ? 'shrine' : 'hunt'];
  if (kinds[0] === kinds[1] && kinds[0] === 'hunt') kinds[0] = 'bell';
  return rng.shuffle(kinds).map((type, i) => ({ type, host: type === 'shrine' ? '' : hosts[i % hosts.length].id, view: rng.int(4) }));
}

// ---- blessings ----
// `max` is how many times one can be taken. Rare ones change what a button does.
export const BLESSINGS = [
  { id: 'reach', k: '刃', name: 'Long edge', desc: 'Every strike reaches further', max: 2 },
  { id: 'flow', k: '流', name: 'Flow', desc: 'Strikes come faster', max: 3 },
  { id: 'wind', k: '風', name: 'Wind step', desc: 'Run faster, dodge again sooner', max: 3 },
  { id: 'spirit', k: '気', name: 'Spirit', desc: 'The kiai fills faster', max: 3 },
  { id: 'heavy', k: '重', name: 'Heavy hand', desc: 'Sweeps do 1 more', max: 2 },
  { id: 'needle', k: '突', name: 'Needle', desc: 'Thrusts do 1 more and go further', max: 2 },
  { id: 'mail', k: '鎧', name: 'Mail', desc: 'The first blow each stage is turned', max: 2 },
  { id: 'petal', k: '花', name: 'Another petal', desc: 'One more petal, for good', max: 3 },
  { id: 'wrist', k: '盾', name: 'Iron wrist', desc: 'Guard holds longer, parry is easier', max: 2 },
  { id: 'breath', k: '息', name: 'Long breath', desc: 'The fallen last longer and rise faster', max: 2, coop: true },
  { id: 'crescent', k: '月', name: 'Crescent', desc: 'The third cut of a chain flies', max: 2, rare: true },
  { id: 'ember', k: '炎', name: 'Ember', desc: 'Sweeps set foes alight, and it spreads', max: 2, rare: true },
  { id: 'echo', k: '響', name: 'Echo', desc: 'A parry rings out and cuts all around you', max: 2, rare: true },
  { id: 'shade', k: '影', name: 'Shade', desc: 'Dodging through a foe cuts them', max: 2, rare: true },
  { id: 'dew', k: '露', name: 'Dew', desc: 'Every 25 kills gives back a petal', max: 2, rare: true },
  { id: 'storm', k: '雷', name: 'Storm', desc: 'Every tenth hit calls lightning', max: 2, rare: true },
  { id: 'unbroken', k: '連', name: 'Unbroken', desc: 'From a chain of ten, everything does 1 more', max: 1, rare: true },
  { id: 'last', k: '散', name: 'Last petal', desc: 'On your last petal, double damage', max: 1, rare: true },
];
export const PETAL_REST = { id: 'rest', k: '社', name: 'Rest', desc: 'All petals back', max: 99 };
// Three to choose from. `held` is {id: level}. A rare offer is rare throughout
// while there are rares left; an ordinary one has about one chance in three of
// showing a rare, so a build can start on any road.
export function offerFor(seed, stage, held = {}, { rare = false, coop = false } = {}) {
  const rng = rngFrom(`${seed}/offer/${stage}/${rare ? 'rare' : 'plain'}`);
  const open = BLESSINGS.filter((b) => (held[b.id] || 0) < b.max && (coop || !b.coop));
  // a fixed order for every blessing, then a filter: taking one never reshuffles the rest
  const order = rng.shuffle(BLESSINGS), lucky = rng() < 0.35;
  const rares = order.filter((b) => b.rare && open.includes(b)), plain = order.filter((b) => !b.rare && open.includes(b));
  const out = rare ? rares.slice(0, 3) : lucky ? [...plain.slice(0, 2), ...rares.slice(0, 1)] : plain.slice(0, 3);
  for (const b of [...plain, ...rares]) if (out.length < 3 && !out.includes(b)) out.push(b);
  return out;
}
