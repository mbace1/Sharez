// Puppets: what a fighter looks like. The game decides (where he stands, what he is
// doing, how far through it he is); a puppet reads that and never decides anything.
//
// One rule holds it together: a strike lands when the rules say, so the clock of a
// blow is the game's and the body is told which moment of its move to show.
import * as THREE from './vendor/three.module.min.js';
import { COLS, LIE, STAINS, WHO, few, ground, pall } from './place.js?v=20';
import { forged, loadWardrobe, loadMoves, teach, Body } from './body.js?v=20';
import { Stroke } from './ink.js?v=20';
import { HUE } from './spirits.js?v=20';

const V3 = THREE.Vector3, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = u => u * u * (3 - 2 * u), lerp = (a, b, t) => a + (b - a) * t;
const angDiff = (a, b) => { let d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const rand = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0], some = p => Math.random() < p;

let stuff = null;
export async function loadPuppets(base, light) {
  const at = n => globalThis.SANGE_MODELS?.[n] || base + n + new URL(import.meta.url).search;   // the same ?v= as the code, or old moves meet new code out of a cache. The single-file build carries them inside
  const [moves, [ronin, , crowd, troll]] = await Promise.all([loadMoves(at('moves.bin')), loadWardrobe(['ronin.glb', 'dead.glb', 'crowd.glb', 'troll.glb'].map(at), { size: light ? 256 : 512, aniso: light ? 1 : 8 })]);
  Object.assign(moves.clips.Hurl, { load: 1.24, live: [1.33, 1.42] }); Object.assign(moves.clips.DieBack, { hits: [[.52, 1]], end: [0, -.8] }); Object.assign(moves.clips.Wail, { hits: [], end: [0, 0] });
  for (const n in CONTACT) moves.clips[n].hit = CONTACT[n];
  for (const n of FALLS) { const c = moves.clips[n]; moves.clips[n + '~'] = { ...c, flip: true, end: [-c.end[0], c.end[1]] }; }
  moves.clips.Broom.beat = [.16]; moves.clips.Scrape.beat = [.80, .88, .96, 1.04, 1.12];
  for (const n of BOTH) { const c = moves.clips[n]; moves.clips[n + '~'] = { ...c, flip: true, ...c.down && { down: [c.down[1], c.down[0]] } }; }
  for (const m of [ronin, crowd, troll]) teach(m, moves); return stuff = { ronin, crowd, troll, moves };
}

// ---------- what they wear ----------
// Red belongs to the living. The dead are bone, rust, indigo gone grey.
const RIBS = ['bone', 'bonein', 'sinew'], BONES = [...RIBS, 'ember', 'void', 'skull', 'jaw'], SWORD = ['blade', 'ito'], HAT = ['straw', 'strawin'], HELM = ['helm', 'neckguard'], ARMOUR = ['lame', 'iron', 'leather'];
const IRON = { lame: [.34, .38, .44], iron: [.40, .44, .50], helm: [.36, .40, .46], neckguard: [.34, .38, .44], leather: [.30, .32, .36], coat: [.26, .29, .34] }, RUST = { blade: [.42, .34, .28] }, GREY = () => { const g = rand(.5, .95); return [g, g * .97, g * .88]; };
// what shines has not been cut through yet: whoever comes in this does not stop for a blow
const LACED = { lame: [7.5, 30, 13], iron: [9, 7.4, 4.4], helm: [15, 11.6, 6.2], neckguard: [7.5, 30, 13], leather: [5, 11, 6] }, CLAD = [...ARMOUR, ...HELM, 'crest'], clad = (f, d) => f && f.clad ? { ...d, wear: [...new Set([...d.wear.filter(w => !HAT.includes(w)), ...CLAD])], torn: d.torn * .6, eyes: 2, dye: { ...d.dye, ...LACED } } : d;
const BIG = ['hide', 'bone', 'void', 'ember', 'tusk', 'skirt', 'rope'];
const DEAD = {
  zombie: () => ({ wear: [...BONES, 'hakama', ...some(.5) ? ['sash'] : [], ...some(.3) ? ['kimono'] : [], ...some(.4) ? ['wrap'] : []], torn: rand(.62, .86) }),
  bandit: f => clad(f, { wear: [...BONES, ...SWORD, 'hakama', 'sash', ...some(.7) ? ['kimono'] : [], ...some(.10) ? HAT : [], ...some(.5) ? ['wrap', 'zori'] : []], torn: rand(.45, .72) }),
  ronin: f => clad(f, { wear: [...BONES, ...SWORD, 'hakama', 'coat', 'collar', 'sash', 'wrap', 'tabi', ...some(.45) ? ['lame', 'leather'] : [], ...some(.55) ? HELM : []], torn: rand(.35, .6) }),
  spear: f => clad(f, { wear: [...BONES, 'haft', 'spike', 'hakama', 'kimono', 'sash', 'wrap', 'zori', ...some(.55) ? ['helm'] : [], ...some(.4) ? ['lame'] : []], torn: rand(.4, .65) }),
  archer: () => ({ wear: [...BONES, 'bow', 'hakama', 'sash', 'wrap', ...some(.3) ? HAT : [], ...some(.5) ? ['kimono'] : []], torn: rand(.5, .7) }),
  shinobi: () => ({ wear: [...BONES, 'sai', 'saiwrap', 'cowl', 'hakama', 'wrap', 'collar', 'sash', 'tabi', ...some(.45) ? ['kimono'] : []], torn: rand(.3, .55), dark: .5, dye: { tabi: [.6, .6, .8] } }),
  glaive: f => clad(f, { wear: [...BONES, 'haft', 'glaive', 'hakama', 'coat', 'collar', 'sash', 'wrap', 'tabi', 'helm', ...some(.35) ? ['lame', 'leather'] : []], torn: rand(.35, .55) }),
  chief: f => ({ wear: [...BONES, ...SWORD, 'hakama', 'coat', 'collar', 'sash', 'wrap', 'tabi', ...ARMOUR, ...HELM, 'crest'], torn: rand(.25, .4) }),
  monk: () => ({ wear: [...RIBS, 'skull', 'jaw', 'basket', 'basketin', 'staff', 'rings', 'beads', 'coat', 'kimono', 'hakama', 'sash', 'wrap', 'zori'], torn: rand(.35, .5), dark: .7 }),
  headless: () => ({ wear: [...RIBS, 'nodachi', 'longito', 'tsuba', 'trophy', 'trophyeye', 'trophyvoid', 'trophyhair', 'wisp', 'hakama', 'kimono', 'sash', 'wrap', 'tabi', ...ARMOUR], torn: rand(.35, .5), dye: { lame: [.75, .22, .16] } }),
  keeper: () => ({ wear: [...RIBS, 'skull', 'jaw', ...HAT, 'staff', 'coat', 'collar', 'kimono', 'hakama', 'sash', 'wrap', 'zori'], torn: .16, eyes: .5, dye: { hakama: [3.4, 3.0, 2.5], kimono: [13, 9.5, 4.6], coat: [8.5, 7.2, 4.4], sash: [1.6, .9, .8], collar: [7, 6, 4], straw: [.62, .60, .58], strawin: [.5, .48, .45] } }),
  bearer: () => ({ wear: [...RIBS, 'skull', 'jaw', ...HAT, 'staff', 'beads', 'coat', 'collar', 'kimono', 'hakama', 'sash', 'wrap', 'zori'], torn: .30, eyes: .5, dye: { hakama: [6.4, 6.0, 5.4], kimono: [22, 17, 9], coat: [20, 17, 10.5], sash: [2.2, .7, .6], collar: [12, 11, 8], straw: [1.0, .95, .84], strawin: [.8, .76, .68], wrap: [1.4, 1.35, 1.25] } }),
  gaki: () => ({ wear: [...BONES, 'gskin', ...some(.7) ? ['sash'] : []], torn: rand(.5, .8), dye: { hide: [[.95, .9, .8], [.72, .78, .70], [.85, .72, .66]][Math.random() * 3 | 0] } }),
  ghost: () => ({ wear: [...RIBS, 'skull', 'shroud', 'shroudbelt', 'longhair'], torn: .4, dye: { sash: [1.25, 1.32, 1.4], collar: [.7, .75, .8], hair: [.55, .6, .7] } }),
  troll: () => ({ of: 'troll', wear: [...BIG, 'moss', 'twig', 'bloom', 'stuck', 'log'], torn: 0, dye: { hide: [.86, .9, .86] } }),
  oni: () => ({ of: 'troll', wear: [...BIG, 'horn', 'mane', 'kanabo', 'kstud', 'kgrip'], torn: 0, dye: { hide: some(.5) ? [.92, .40, .32] : [.42, .52, .74] } }),
  lord: f => ({ of: 'troll', wear: [...BIG, 'horn', 'mane', 'kanabo', 'kstud', 'kgrip', 'stuck'], torn: 0, dye: { hide: f && f.blue ? [.26, .42, .86] : [.98, .30, .22] } }),
  marked: f => ({ ...f && f.iron && { dark: .5, dye: IRON }, wear: [...BONES, ...SWORD, 'hakama', 'coat', 'collar', 'sash', 'wrap', 'tabi', ...ARMOUR, ...HELM, 'crest'], torn: .3, eyes: 3 }),
};
// the players: the same man in four hats. You look for yourself by the hat, the scarf and the petals at your feet, and all three say the same
const LIVE = [
  { scarf: [1.9, .62, .5], sash: [1.8, .7, .6], kimono: [1.7, 1.25, 1.2] },
  { straw: [1.12, .17, .24], strawin: [1.1, .2, .3], scarf: [5.2, 62, 80], sash: [1.5, 1.6, 2.1], lame: [.32, .8, .9], coat: [1.9, 1.2, .8], hakama: [.8, .62, .55], kimono: [2.6, 1.6, 1] },
  { straw: [.20, 1.08, 2.1], strawin: [.2, 1, 1.8], scarf: [.55, 44, 44], sash: [.4, 1.5, 2], lame: [.18, 4.4, 4.4], coat: [.6, 1.7, 1.15], hakama: [.55, 1, .95], kimono: [.7, 2, 1.2] },
  { straw: [.66, .56, 4.5], strawin: [.6, .55, 3.4], scarf: [3.1, 34, 110], sash: [1.1, 1, 3.2], lame: [.9, 2.6, 7.5], coat: [2, 1.2, 2.1], hakama: [.85, .75, 1.3], kimono: [2, 1.3, 2.2] }];
// the last of them wears what you wear, and has worn it longer
const PALE = { coat: [2.6, 2.5, 2.4], hakama: [.45, .42, .42], kimono: [1.7, 1.6, 1.5], scarf: [.22, .2, .24], straw: [.5, .46, .44], strawin: [.4, .4, .4], lame: [.35, .32, .35], collar: [.5, .5, .5] };

// you, a night in the ground: everything you wore, with the red gone out of it
const GONE = { coat: [1.5, 1.6, 1.75], hakama: [.8, .85, .95], kimono: [1.2, 1.25, 1.4], scarf: [.5, .52, .6], sash: [.6, .62, .7], straw: [.62, .62, .62], strawin: [.5, .5, .5], lame: [.6, .62, .7], collar: [.7, .7, .75] };

// ---------- which move is which strike ----------
const MOVE = { cut: ['Cut', 'Cut2', 'Cut3'], sweep: ['Sweep', 'Sweep2', 'Sweep'], thrust: ['Thrust', 'Thrust2', 'Thrust'], kiai: ['Kiai'], smash: ['Cut3'], swipe: ['Sweep'], claw: ['Cut'], pike: ['Thrust'] };
const DMOVE = { cut: ['DCut', 'DSweep', 'DClaw'], sweep: ['DSweep', 'DCut', 'DSweep'], thrust: ['DCut'], claw: ['DClaw'], smash: ['DClaw'], swipe: ['DSweep'], pike: ['DPike'], kiai: ['DSweep'] };
// the ones with a way of their own: how they stand, how they go, what each blow is
const OWN = {
  shinobi: { stand: 'SaiIdle', go: ['SaiWalk', 'SaiRun'], block: 'SaiIdle', caught: 'SaiCatch', saix: ['SaiX'], stab: ['SaiStab'], leap: ['SaiLeap'], edge: 'sai' },
  headless: { stand: 'NodIdle', nodsweep: ['NodSweep'], nodcut: ['NodCut'], edge: 'nodachi' }, glaive: { stand: 'PikeIdle', reap: ['PikeSweep'], pike: ['DPike'], edge: 'glaive' },
  monk: { stand: 'MonkIdle', edge: 'staff' }, keeper: { stand: 'Broom', edge: 'staff' }, bearer: { stand: 'MonkIdle', edge: 'staff' }, ghost: { stand: 'Float', float: true, wail: ['Wail'], fell: 'Wail', edge: 'blade' },
  chief: { edge: 'blade' },
  gaki: { stand: 'CrawlIdle', go: ['Crawl'], four: true, hit: 'CrawlIdle', pounce: ['Pounce'], fell: 'Heap', edge: 'blade' },
  ...Object.fromEntries(['troll', 'oni', 'lord'].map(k => [k, { stand: 'Hulk', go: ['Tread'], smash: ['Slam'], swipe: ['Haul'], hurl: ['Hurl'], big: true, edge: k === 'troll' ? 'log' : 'kanabo' }])),
};
// the ways out of a blow, eyes on whoever strikes it: to his left, to his right, back, and under it
const HIS = { left: 'DodgeL', right: 'DodgeR', back: 'LeapB' };
const OUTS = { any: { left: 'SideL', right: 'SideR', back: 'HopB', low: 'Ducks' }, glaive: { left: 'PikeL', right: 'PikeR', back: 'PikeB' }, shinobi: { left: 'SaiL', right: 'SaiR', back: 'SaiB' }, gaki: { back: 'HopG' } }; OUTS.archer = OUTS.monk = OUTS.glaive;
const WALKS = ['Shamble1', 'Shamble2', 'Shamble3', 'Reach'];
// No two of them are the same dead man. Whoever has nothing in his hands is as often the other way round
const BOTH = ['DHit', 'LegHit', 'DClaw', 'DClaw2', 'Sway', 'Hang', ...WALKS], either = n => some(.5) ? n : n + '~';
const STANDS = { zombie: ['Sway', 'Hang', 'Sway~', 'Hang~'], bandit: ['Sway', 'Hang', 'Lean', 'LowG'], ronin: ['LowG', 'LowG', 'Sway', 'Lean'], marked: ['LowG', 'HighG'] }, CARRIED = new Set(['LowG']);
// The instant in each blow when the steel is where the enemy is: read off the moves themselves, and
// test/motion.cjs reads it again. The game's own instant (the end of the wind-up) is laid on this one,
// so what is felt, heard and seen is one thing.
const HEFT = { smash: 1.9, swipe: 1.3, nodcut: 1.6, nodsweep: 1.3, reap: 1.25, pike: 1.15 };
export const CONTACT = { Cut: 1.545, Cut2: .465, Cut3: .525, Sweep: 1.668, Sweep2: .465, Thrust: 1.485, Thrust2: .465, Rush: .525, Answer: .465, Iai: .525, Kiai: .46, Fell: .525, Pass: .525, Home: .465, DCut: 1.315, DCut2: 1.285, DSweep: 1.33, DClaw: .88, DClaw2: .85, DPike: .84, SaiX: .52, SaiStab: .45, SaiLeap: .45, NodSweep: 1.045, NodCut: 1.085, PikeSweep: .92, Wail: .79, Pounce: .58, Slam: 1.345, Haul: 1.345, Hurl: 1.33 };
const VARY = { DCut: ['DCut', 'DCut2'], DClaw: ['DClaw', 'DClaw2'] };
// what they do when it is not their turn, and you are looking
const SHOWS = { zombie: ['Cracks'], bandit: ['Points', 'Cracks'], ronin: ['Points', 'Cracks'], archer: ['Cracks'], marked: ['Points'], spear: ['Stamps'], glaive: ['Stamps'], shinobi: ['Scrape'], gaki: ['Shakes', 'Sniffs'], headless: ['ShouldersIt'], ghost: ['Weeps'], troll: ['Roars'], oni: ['Roars'], lord: ['Roars'] };
export function showOf(kind) { const l = SHOWS[kind]; if (!l) return null; const n = pick(l); return { n, T: stuff.crowd.clips[n].T - .12 }; }
// and he, when nobody is near enough to matter
const SMALL = ['HatTip', 'LooksRound', 'Shoulder', 'Wipes'], LOW = new Set(['Lift', 'Lands']);
// ---------- how they are hit ----------
// `f.hitX`, `f.hitZ`: which way he was sent; `f.hitA`: with what. No blow at all is a parry, or a guard that broke
function hitOf(f, own, hero, long) {
  if (f.unmasked) { f.unmasked = false; return 'Unmask'; }                             // his mask has just been struck off him
  if (own.big) return long > 1.2 ? 'Reels' : 'DHit'; if (own.hit) return own.hit; const x = f.hitX || 0, z = f.hitZ || 0, l = Math.hypot(x, z); if (l < .1) return hero ? 'Hit' : 'DHit';
  const s = Math.sin(f.yaw), c = Math.cos(f.yaw), side = (x * c - z * s) / l, on = (x * s + z * c) / l; if (hero) return on > .5 ? 'HitBack' : side > .45 ? 'SideHit' : 'Hit';
  if (own.float) return 'DHit'; if (on > .5) return 'BackHit'; const a = f.hitA; return a === 'thrust' ? 'GutHit' : a === 'sweep' ? f.kind === 'zombie' ? either('LegHit') : 'LegHit' : f.kind === 'zombie' && f.hitCh === 1 ? 'DHit~' : 'DHit';
}
// ---------- how they go ----------
// Every walk was made at one speed. In between two of them it is some of both, in step with each
// other; and what is left over is shared: half of it a longer stride, half of it a quicker one.
const wrap = v => v - Math.floor(v), rampTo = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
function gaitAt(C, set, v, was, dt) {
  let i = 0; while (i < set.length - 2 && v > C[set[i + 1]].speed) i++; let a = C[set[i]], b = C[set[i + 1]], w = b ? rampTo(Math.min(a.speed * 1.45, b.speed * .6), b.speed * .84, v) : 0;
  // from one walk to the next takes him a step, however fast he is off
  let m = i + w; if (was !== undefined) { m = was + clamp(m - was, -5 * dt, 5 * dt); i = Math.min(m | 0, Math.max(0, set.length - 2)); w = m - i; a = C[set[i]]; b = C[set[i + 1]]; }
  const beat = b ? (1 - w) / a.T + w / b.T : 1 / a.T, own = b ? (a.speed * a.T * (1 - w) + b.speed * b.T * w) * beat : a.speed, q = v / own; return { a, b: w > 0 ? b : null, w, m, k: clamp(Math.sqrt(q), .55, 1.36), rate: beat * clamp(q / clamp(Math.sqrt(q), .55, 1.36), .3, 1.7) };
}
const CARRY = { Jog: 1, Run: 1, Lope: 1, SaiRun: 1, Reach: 2 };        // how a sword goes along: in front of him; 1 behind him, in one hand; 2 held out
const LONG = new Set(['spear', 'glaive', 'archer', 'monk', 'keeper', 'bearer']);       // what is long is carried in both hands, also at a run
const ENDS = { cut: 'Fell', sweep: 'Pass', thrust: 'Home' };
const HERO = ['Walk', 'Jog', 'Run'], DOWN = [[[0, .6]], [[.5, 1.1]]], onOf = c => (c.down || DOWN)[0][0][0], bears = (c, ph, side) => (c.down || DOWN)[side].some(([on, off]) => wrap(ph + onOf(c) - on) < off - on);
// ---------- how they fall ----------
// The blow decides. Each of these was let happen to a body with weight in it (models/fall.py), and each of
// them also exists the other way round, for a cut that comes from the other side
const FALLS = ['Flung', 'Tumble', 'Folds', 'Spun', 'Crumple', 'LegGone', 'ToKnees', 'Kneels', 'OnFace', 'Rolls', 'Heap', 'DieBack', 'Timber', 'Topples'], lately = [];
// `x`, `z`: which way he is sent. `ran`: he was on his way somewhere
export function fallOf(f, x, z, a, ran) {
  const kind = f.kind, C = stuff.crowd.clips, s = Math.sin(f.yaw), c = Math.cos(f.yaw), side = x * c - z * s, on = x * s + z * c, type = a ? a.type : '', cut = type === 'cut', behind = on > .45, own = OWN[kind] || {};
  if (f.isPlayer || kind === 'master' || kind === 'past') return 'Die'; if (own.fell) return own.fell === 'Heap' && some(.5) ? 'Heap~' : own.fell;
  let l = own.big ? behind ? ['Topples'] : type === 'thrust' || type === 'kiai' ? ['Timber'] : ['Timber', 'Topples'] : type === 'strings' ? ['Crumple'] : !type ? ['Crumple', 'Kneels', 'ToKnees'] : type === 'kiai' ? ['Tumble', 'Flung', 'Tumble']
    : ran ? behind || type !== 'thrust' ? ['OnFace', 'Rolls', ...type === 'sweep' ? ['Rolls', 'LegGone'] : []] : ['Flung', 'Folds'] : behind ? ['OnFace', 'ToKnees'] : type === 'thrust' ? ['Folds', 'Flung', 'Kneels'] : type === 'sweep' ? ['LegGone', 'LegGone', 'Folds']
      : cut && a.ch === 2 ? ['Kneels', 'Flung', 'ToKnees', 'Crumple', 'DieBack'] : ['Spun', 'Spun', 'ToKnees', 'Folds', 'DieBack', 'Crumple'];
  // the blade goes across him from his left, the second cut from his right; and he does not fall into a tree
  const way = Math.abs(side) > .5 ? side > 0 : cut || type === 'sweep' ? a.back : some(.5), clear = n => { const e = (C[n] || C.Flung).end, r = .35 * f.S, X = f.pos.x + (e[0] * c + e[1] * s) * f.S, Z = f.pos.z + (e[1] * c - e[0] * s) * f.S; return !COLS.some(o => Math.hypot(o.x - X, o.z - Z) < o.r + r); };
  l = l.map(n => way ? n + '~' : n); const free = l.filter(clear), from = free.length ? free : l, fresh = from.filter(n => !lately.includes(n)), n = pick(fresh.length ? fresh : from); lately.push(n); if (lately.length > 2) lately.shift(); return n;
}
// what is seen here and heard elsewhere: `land` when a body or a thing meets the ground
// `beat` when a move has a sound in it
export const told = { land() {}, beat() {} };

// ---------- what goes on under the moves ----------
// The moves are what he means to do. This is what happens to him anyway: he breathes, his
// weight goes from one foot to the other, a blow goes through him and he sways after it,
// and in the dead something now and then pulls the wrong string.
const spring = (s, dt, w, z, to = 0) => { const n = Math.max(1, Math.ceil(dt / .012)), h = dt / n; for (let i = 0; i < n; i++) { s.v += ((to - s.x) * w * w - 2 * z * w * s.v) * h; s.x += s.v * h; } return s.x; };
const POKE = { pike: 1, thrust: 1, stab: 1 }, WIDE = { sweep: 1, reap: 1, swipe: 1, nodsweep: 1 }, HELD = { kiai: 1, draw: 1, hurl: 1, ring: 1, vanish: 1, wail: 1, leap: 1, pounce: 1 };
class Nerves {
  constructor(p) { this.p = p; for (const k of ['pitch', 'roll', 'twist', 'nod', 'tip', 'turn', 'hx', 'hy', 'hz']) this[k] = { x: 0, v: 0 }; this.ph = rand(0, 9); this.air = rand(0, 6); this.work = 0; this.next = rand(1, 6); this.was = 0; this.phase = ''; this.acc = new V3(); this.v0 = new V3(); this.tilt = p.hero || p.own.big ? 0 : rand(-.24, .24); this.droop = p.hero || p.own.big ? 0 : rand(0, .16); }
  // struck: `x`, `z` is which way, in his own frame
  struck(x, z, k) { this.pitch.v += z * 7.5 * k; this.roll.v -= x * 6.5 * k; this.twist.v += (Math.abs(x) > .3 ? Math.sign(x) : pick([-1, 1])) * 3.2 * k; this.nod.v -= z * 9 * k; this.tip.v += x * 7 * k; this.turn.v += rand(-3, 3) * k; this.hx.v += x * 1.15 * k; this.hz.v += z * 1.15 * k; this.hy.v -= 1.25 * k; }
  update(dt) {
    const p = this.p, f = p.f, b = p.body, big = p.own.big, a = f.atk; if (dt <= 0 && !this.on) return; const on = !f.dead && !f.down && f.state !== 'rise' && f.state !== 'lurk'; this.on = on; const s = Math.sin(f.yaw), c = Math.cos(f.yaw);
    // a blow arrives
    if (f.flinch > this.was + .25) { const l = Math.hypot(f.kv.x, f.kv.z) || 1, x = f.kv.x / l, z = f.kv.z / l; this.struck(x * c - z * s, x * s + z * c, (big ? .42 : f.isPlayer ? 1.75 : 1.1) * Math.min(1, f.flinch) * (l > .4 ? 1 : .6)); } this.was = f.flinch;
    // and one is given: the arms stop, and the rest of him has not yet
    const ph = a ? a.phase : ''; if (ph !== this.phase) { if (ph === 'r' && a.bounce) { this.pitch.v -= 2.6; this.nod.v += 1.6; this.hz.v -= .7; this.twist.v += rand(-2, 2); } else if (ph === 'r' && this.phase === 'a') { const k = big ? .5 : 1; if (a.type === 'sweep' || a.type === 'reap' || a.type === 'swipe') { this.twist.v += 2.2 * k; this.hx.v -= .30 * k; } else this.pitch.v += (a.type === 'thrust' || a.type === 'pike' ? 1.1 : 2.4) * k; this.hy.v -= .55 * k; this.nod.v += 1.2 * k; this.work = Math.min(1, this.work + .3); } this.phase = ph; }
    this.work *= Math.exp(-.16 * dt); this.air += dt * (1.7 + 3.4 * this.work); this.ph += dt;
    // starting, stopping, turning on the spot: the body is late
    if (dt > 0) { _a.subVectors(p.vel, this.v0).divideScalar(dt); this.v0.copy(p.vel); this.acc.lerp(_a, 1 - Math.exp(-11 * dt)); } const ax = clamp((this.acc.x * c - this.acc.z * s) * .0105, -.2, .2), az = clamp((this.acc.x * s + this.acc.z * c) * .0105, -.24, .24), free = !a && f.evT <= 0 ? 1 : .25;
    // the dead: a head that snaps over, a shoulder that jumps
    if (!p.hero && !big && p.kind !== 'ghost' && on && (this.next -= dt) <= 0) { this.next = rand(1.2, 6.5) * (some(.3) ? .12 : 1); const k = rand(.5, 1.2) * pick([-1, 1]); if (some(.65)) { this.tip.v += 11 * k; this.turn.v += rand(-5, 5); } else { this.twist.v += 4.5 * k; this.roll.v += 3 * k; } }
    // before a blow the weight goes back and down, and shakes a little at the end of it; then all of it goes in, over feet that stay where they are
    let ez = 0, ey = 0, ep = 0, et = 0, go = 0; if (a && ph && !HELD[a.type] && f.evT <= 0) { const T = POKE[a.type] ? 1 : 0, W = WIDE[a.type] ? 1 : 0, m = p.hero ? .34 : big ? .8 : 1;
      if (ph === 'w') { const u = clamp(a.t / (a.dw * .82), 0, 1), k = u * u * (3 - 2 * u) * m, q = u > .7 ? (u - .7) * .055 * m : 0; ez = -(.15 + .13 * T) * k; ey = -(.06 + .04 * T) * k; ep = (T ? .10 : -.20) * k + q * Math.sin(this.ph * 61); et = (W ? -.42 : T ? -.12 : -.10) * k + q * Math.sin(this.ph * 47); }
      else { const k = (ph === 'a' ? 1 : (1 - clamp(a.t / (a.dr * .8), 0, 1)) ** 2) * m; go = ph === 'a' ? 1 : 0; ez = (.17 + .11 * T) * k; ey = -(.09 + .05 * T) * k; ep = (T ? .20 : .26) * k; et = (W ? .30 : .06) * k; } }
    const w = big ? 8.5 : 14.5, z = big ? .5 : .34; spring(this.pitch, dt, w + go * 9, z + go * .3, az * free + ep); spring(this.roll, dt, w, z, -ax * free); spring(this.twist, dt, w + go * 9, z + go * .3, et); spring(this.nod, dt, w * .8, .3, -this.pitch.x * .55); spring(this.tip, dt, w * .8, .3, this.tilt - this.roll.x * .5); spring(this.turn, dt, w * .8, .4); spring(this.hx, dt, 11, .55); spring(this.hy, dt, 12 + go * 14, .6, ey); spring(this.hz, dt, 11 + go * 20, .55 + go * .25, ez);
    if (!on) return;
    const still = clamp(1 - p.speed * 1.4, 0, 1) * (a ? .15 : 1), br = Math.sin(this.air), hold = big ? .7 : 1, lift = .5 + .5 * br, C = v => clamp(v, -.62, .62);
    const sx = still * (.044 * Math.sin(this.ph * .62) + .014 * Math.sin(this.ph * 1.47 + 1)), sz = still * (.030 * Math.sin(this.ph * .47 + 2) + .010 * Math.sin(this.ph * 1.13)), sy = -still * (.006 + .008 * (1 - lift)) * (1 + this.work);
    const hx = clamp(this.hx.x + sx, -.16, .16), hy = clamp(this.hy.x + sy, -.17, .03), hz = clamp(this.hz.x + sz, -.30, .30);
    if (Math.abs(hx) + Math.abs(hy) + Math.abs(hz) > (few && !p.hero ? .03 : .003) && p.kind !== 'ghost' && p.kind !== 'gaki' && f.evT <= 0) b.shift(hx, hy, hz);
    const P = C(this.pitch.x) - .030 * br * (1 + 1.6 * this.work) * hold, R = C(this.roll.x) - sx * 1.6 * hold, Y = C(this.twist.x) + still * .03 * Math.sin(this.ph * .39);
    b.bend('spine', P * .45, Y * .4, R * .45); b.bend('chest', P * .55, Y * .6, R * .55); const sh = (.026 + .026 * this.work) * br * hold; b.bend('clavL', 0, 0, sh); b.bend('clavR', 0, 0, -sh);
    b.bend('neck', C(this.nod.x) * .4 + this.droop * .5, C(this.turn.x) * .4, C(this.tip.x) * .4); b.bend('head', C(this.nod.x) * .6 + this.droop * .5 + .012 * br, C(this.turn.x) * .6, C(this.tip.x) * .6);
  }
}

// ---------- what comes off ----------
// The blow that kills him takes the hat off his head. It turns over in the air, comes down, and settles
// the way such a thing does: a hat on its rim or its crown, a basket on its side, rolling
const OFF = [HAT, ['basket', 'basketin'], ['helm', 'neckguard', 'crest']], _s = new V3(), _w = new THREE.Quaternion(), _y = new THREE.Quaternion(), YUP = new V3(0, 1, 0);
class Loose {
  constructor(scene, mesh, S, long, vx, vz) { Object.assign(this, { scene, mesh, S, long, t: 0, down: false, roll: 0 }); this.v = new V3(vx + rand(-.5, .5), rand(2.3, 3.4), vz + rand(-.5, .5)); this.w = new V3(rand(-1, 1), rand(-.5, .5), rand(-1, 1)).normalize().multiplyScalar(rand(4, 8)); this.flip = some(.45) ? -1 : 1; scene.add(mesh); }
  update(dt) {
    const { mesh: m, v } = this, p = m.position; if (dt <= 0 || this.still) return; this.t += dt;
    const [h, r] = m.half.map(n => n * this.S), lie = this.long ? r : h; v.y -= 9.8 * dt; p.addScaledVector(v, dt); const g = ground(p.x, p.z) + lie * .92;
    if (p.y < g) { p.y = g; if (v.y < -1.2) { v.y *= -.30; v.x *= .7; v.z *= .7; } else v.y = 0; this.down = true; }
    if (!this.down) { const a = this.w.length() * dt; m.quaternion.premultiply(_w.setFromAxisAngle(_s.copy(this.w).normalize(), a)); return; }
    const sp = Math.hypot(v.x, v.z), drag = Math.exp(-(this.long ? 1.3 : 4) * dt); v.x *= drag; v.z *= drag; if (sp > .05) this.go = Math.atan2(v.x, v.z); else if (this.t > 2.2) this.still = true;
    // where it wants to come to rest: its own height up or down, or along the ground and across the way it rolls
    this.roll += sp * dt / r; _w.setFromUnitVectors(m.up0, YUP); if (this.long) { _s.set(Math.cos(this.go || 0), 0, -Math.sin(this.go || 0)); _w.premultiply(_y.setFromUnitVectors(YUP, _s)).premultiply(_y.setFromAxisAngle(_s, this.roll)); }
    else { this.spin ??= rand(0, 6); this.spin += sp * dt * 2; _w.premultiply(_y.setFromAxisAngle(_s.set(1, 0, 0), this.flip < 0 ? Math.PI - .16 : .10)).premultiply(_y.setFromAxisAngle(YUP, this.spin)); }
    m.quaternion.slerp(_w, 1 - Math.exp(-8 * dt));
  }
  free() { this.scene.remove(this.mesh); this.mesh.material.dispose(); }
}

// ---------- the banner on a back ----------
// A pole tied to his shoulders and a long cloth on it. It is how you find him in a crowd
const POLE = new THREE.CylinderGeometry(.011, .014, 1.75, 6), ARM = new THREE.CylinderGeometry(.008, .008, .36, 5);
let clothT = null, woodM = null;
function banner() {
  if (clothT) return clothT; const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 96; c.height = 320; g.fillStyle = '#e4d8c0'; g.fillRect(0, 0, 96, 320); g.fillStyle = '#272c48'; g.fillRect(0, 0, 96, 40); g.fillRect(0, 262, 96, 58); g.beginPath(); g.arc(48, 104, 33, 0, 7); g.fill(); g.fillStyle = '#e4d8c0'; g.beginPath(); g.arc(56, 98, 21, 0, 7); g.fill();
  g.fillStyle = 'rgba(40,26,20,.16)'; for (let i = 0; i < 90; i++) g.fillRect(Math.random() * 96, Math.random() * 320, 2 + Math.random() * 14, 1 + Math.random() * 5); g.globalCompositeOperation = 'destination-out'; for (const [x, y, r] of [[96, 200, 13], [0, 316, 22], [40, 322, 16], [84, 318, 25], [18, 236, 6]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  clothT = new THREE.CanvasTexture(c); clothT.colorSpace = THREE.SRGBColorSpace; woodM = new THREE.MeshStandardMaterial({ color: 0x2c1c14, roughness: .9 }); return clothT;
}
class Flag {
  constructor(scene) {
    const t = banner(); this.scene = scene; this.g = new THREE.Group(); this.geo = new THREE.PlaneGeometry(.34, 1.12, 2, 7); this.at = Float32Array.from(this.geo.attributes.position.array); this.v = new V3(); this.was = new V3(); this.t = rand(0, 9); this.b = 0;
    this.m = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: .16, alphaTest: .5, side: THREE.DoubleSide, roughness: 1 }); const pole = new THREE.Mesh(POLE, woodM), arm = new THREE.Mesh(ARM, woodM); this.cloth = new THREE.Mesh(this.geo, this.m); pole.position.y = .72; arm.rotation.z = Math.PI / 2; arm.position.set(.17, 1.55, 0); this.cloth.position.set(.18, .98, 0); this.cloth.castShadow = pole.castShadow = true; this.g.add(pole, arm, this.cloth); scene.add(this.g);
  }
  update(dt, p, f) {
    const c = p.bone('chest').getWorldPosition(_a), up = p.bone('neck').getWorldPosition(_s).sub(c).normalize(), g = this.g, x = this.x ||= new V3(), z = this.z ||= new V3(), y = p.body.root.rotation.y;
    z.set(Math.sin(y), 0, Math.cos(y)); up.addScaledVector(z, -.16).normalize(); z.addScaledVector(up, -z.dot(up)); if (z.lengthSq() < .01) z.set(Math.cos(y), 0, -Math.sin(y)); z.normalize(); x.crossVectors(up, z); g.matrixAutoUpdate = false; g.matrix.makeBasis(x, up, z).setPosition(c.addScaledVector(z, -.17 * f.S)).scale(this.k ||= new V3(f.S, f.S, f.S)); g.matrixWorldNeedsUpdate = true;
    if (dt > 0) { const go = Math.min(4, this.was.distanceTo(c) / dt); this.was.copy(c); this.b += (clamp(go * .16, 0, .5) - this.b) * Math.min(1, 5 * dt); this.t += dt * (2.2 + go * 1.4); const P = this.geo.attributes.position; for (let i = 0; i < P.count; i++) { const d = .56 - this.at[i * 3 + 1], u = this.at[i * 3] + .17; P.setZ(i, -this.b * d * d * .7 + Math.sin(this.t - d * 5 - u * 4) * .045 * d - u * this.b * .3); } P.needsUpdate = true; }
    const gone = f.dead ? p.body.u.uGone.value : f.fade || p.veil || 0; g.visible = f.state !== 'rise' && gone < .45;
  }
  free() { this.scene.remove(this.g); this.geo.dispose(); this.m.dispose(); }
}

// ---------- what falls out of a hand ----------
// Two weights with a stick between them, and nothing else: that is enough for a sword to turn over, land on
// one end, slap down on the other and lie flat. Now and then a point goes in, and it stands there
const HANDS = [[['blade', 'ito'], 'sword'], [['haft', 'spike', 'glaive'], 'sword'], [['nodachi', 'longito', 'tsuba'], 'sword'], [['staff', 'rings'], 'sword'], [['sai', 'saiwrap'], 'sword'], [['sai', 'saiwrap'], 'handL'], [['log'], 'sword'], [['kanabo', 'kstud', 'kgrip'], 'sword'], [['bow'], 'handL']], WOODEN = new Set(['staff', 'log', 'bow']), POINT = new Set(['blade', 'haft', 'nodachi', 'sai']), _d = new V3(), _e = new V3();
class Dropped {
  constructor(scene, mesh, S, what, a, b, va, vb) {
    const h = mesh.geometry.hold; Object.assign(this, { scene, mesh, S, what, h, p: [a, b], v: [va, vb], L: h.half * 2 * S, r: Math.max(.012, h.thick) * S, t: 0, calm: 0, heard: 0, on: [false, false] }); this.dir = _d.subVectors(b, a).normalize().clone(); this.roll = h.round ? 0 : rand(-7, 7); scene.add(mesh);
  }
  update(dt) {
    if (dt <= 0 || this.still) return; this.t += dt; const { p, v, L, r } = this, n = Math.max(1, Math.ceil(dt / .009)), h = dt / n;
    if (this.stuck) { const k = Math.exp(-3.2 * this.t) * .16 * Math.sin(this.t * 38); _d.copy(this.dir).addScaledVector(this.stuck, k).normalize(); this.lay(_d, 0); this.mesh.position.copy(p[1]).addScaledVector(_d, -L / 2); if (this.t > 1.6) this.still = true; return; }
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 2; k++) {
        const q = p[k], w = v[k]; w.y -= 9.8 * h; q.addScaledVector(w, h); const y = ground(q.x, q.z) + r; if (q.y > y) { this.on[k] = false; continue; }
        const hit = -w.y; if (hit > 1.1) { if (!this.heard++ || hit > 2.2 && this.heard < 3) told.land(WOODEN.has(this.what) ? 'wood' : 'steel', q, Math.min(1, hit / 5) * this.S);
          _e.subVectors(p[1], p[0]).normalize(); if (k === 1 && hit > 2 && POINT.has(this.what) && _e.y < -.72 && !this.stood) { this.stood = true; if (some(.6)) { q.y = y - r - Math.min(.16, L * .14); this.dir.copy(_e); this.stuck = new V3(w.x, 0, w.z).normalize(); if (!this.stuck.lengthSq()) this.stuck.set(1, 0, 0); this.t = 0; return; } }
          w.y *= -.26; w.x *= .62; w.z *= .62; } else { w.y = Math.max(0, w.y); const f = Math.exp(-(this.h.round ? 3 : 9) * h); w.x *= f; w.z *= f; } q.y = y; this.on[k] = true;
      }
      _d.subVectors(p[1], p[0]); const l = _d.length() || 1e-4; _d.divideScalar(l); const e = (l - L) / 2; p[0].addScaledVector(_d, e); p[1].addScaledVector(_d, -e); const u = _e.subVectors(v[1], v[0]).dot(_d) / 2; v[0].addScaledVector(_d, u); v[1].addScaledVector(_d, -u);
    }
    for (let k = 0; k < 2; k++) { const y = ground(p[k].x, p[k].z) + r; if (p[k].y < y) p[k].y = y; }
    this.lay(_d.subVectors(p[1], p[0]).normalize(), dt); this.mesh.position.lerpVectors(p[0], p[1], .5);
    this.calm = v[0].lengthSq() + v[1].lengthSq() < .05 && this.on[0] && this.on[1] ? this.calm + dt : 0; if (this.calm > .35) this.still = true;
  }
  // along `d`, and once it is down, on its flat side
  lay(d, dt) {
    const q = this.mesh.quaternion; _s.copy(this.h.u).applyQuaternion(q); q.premultiply(_w.setFromUnitVectors(_s, d)); const down = this.on[0] && this.on[1]; if (this.h.round || this.stuck) return;
    if (!down && !this.on[0] && !this.on[1]) { q.premultiply(_w.setFromAxisAngle(d, this.roll * dt)); return; }
    _s.copy(this.h.flat).applyQuaternion(q); const up = _y.identity() && _e.copy(YUP).addScaledVector(d, -d.y).normalize(); if (_s.dot(up) < 0) up.negate(); _w.setFromUnitVectors(_s, up); q.premultiply(_y.slerp(_w, 1 - Math.exp(-(down ? 14 : 5) * dt)));
  }
  free() { this.scene.remove(this.mesh); this.mesh.material.dispose(); }
}

// one drawn once, too small to see, so that the first real one does not stop the picture
// one of the swords by itself, for standing in the ground. `u` is which way its point is
export function lone({ id, long }) { const b = new Body(forged(stuff.ronin, id, ...long), { dye: LIVE[0] }), m = b.shed(['blade', 'ito', 'iron', 'gold'], 'sword'); m.castShadow = true; return m; }
export function rehearse(scene) { const b = new Body(stuff.crowd, { wear: ['basket', 'basketin'] }), m = b.shed(['basket', 'basketin']); if (!m) return; m.scale.setScalar(1e-4); m.position.set(0, 1, 0); m.frustumCulled = false; scene.add(m); setTimeout(() => scene.remove(m), 4000); }

// ---------- one puppet ----------
const _a = new V3(), _b = new V3(), blob = new THREE.RingGeometry(0, 1, 20, 3).rotateX(-Math.PI / 2);
const blobM = new THREE.ShaderMaterial({ transparent: true, ...STAINS, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { k: { value: 1 } }, vertexShader: LIE + 'varying vec2 u; void main(){ u = position.xz; gl_Position = projectionMatrix * viewMatrix * lie(modelMatrix * vec4(position, 1.), .03); }', fragmentShader: 'uniform float k; varying vec2 u; void main(){ float d = 1. - length(u); gl_FragColor = vec4(.01, .012, .02, .55 * d * d * k); }' });
export class Puppet {
  constructor(scene, f) {
    this.f = f; this.scene = scene; const kind = f.isPlayer || f.display ? 'live' : f.kind; const man = kind === 'live' || kind === 'master' || kind === 'past'; this.hero = man || kind === 'marked';
    if (man) this.body = new Body(stuff.ronin, { dye: kind === 'master' ? PALE : kind === 'past' ? GONE : LIVE[f.slot || 0], old: kind === 'live' ? [0, 0, 0, 0] : kind === 'past' ? [.7, .22, .35, .5] : [.4, .32, .55, .35], rim: kind === 'master' ? [1, .3, .2, .5] : kind === 'past' ? [.75, .85, 1, .55] : [.62, .7, .92, .30] });
    else { const d = (DEAD[kind] || DEAD.bandit)(f), k = d.dark || 1, g = GREY(); this.body = new Body(stuff[d.of || 'crowd'], { wear: d.wear, old: [Math.random(), d.torn, rand(.55, .9), rand(.1, .4)], rim: [.5, .58, .75, .4], dye: { ...RUST, hakama: g.map(v => v * k), kimono: GREY().map(v => v * k), coat: GREY().map(v => v * .85), wrap: [.62 * k, .58 * k, .5 * k], straw: [.62, .56, .5], strawin: [.6, .55, .5], bone: [.86, .8, .7], lame: [.8, .72, .7], ...d.dye } }); this.eyes = d.eyes || 1; }
    if (kind !== 'live') this.body.u.uWho.value = WHO; if (f.clad) this.body.u.uRim.value.set(1.5, 1.08, .5, .7);
    this.eye = kind === 'live' ? 0 : ({ oni: 2.2, lord: 3.6, marked: 2.6, master: 2, past: 1.6 })[kind] || 1; if (this.eye) this.body.u.uLit.value = (this.lit = this.body.model.lit).map(v => v.clone().multiplyScalar(this.eye)); this.veil = f.state === 'lurk' ? 1 : 0; if (this.veil) this.body.u.uAsh.value.set(0, 0, 0);
    const b = this.body, own = this.own = man ? {} : OWN[kind] || {}, w = this.weapon = kind === 'spear' ? 'spear' : own.edge || 'blade'; this.kind = kind; b.root.scale.setScalar(f.S); scene.add(b.root);
    const tip = b.model.edge[w] || new V3(0, 1, 0); this.tip = tip.clone(); this.base = tip.clone().multiplyScalar(w === 'spear' ? .84 : w === 'glaive' ? .74 : .36);
    this.outs = f.isPlayer || f.display ? null : OUTS[kind] || (w === 'spear' ? OUTS.glaive : OUTS.any);
    this.high = new Set([...Array(b.B).keys()].filter(j => !b.low.has(j)));
    this.shadow = new THREE.Mesh(blob, blobM); this.shadow.scale.setScalar((own.big ? .9 : .62) * f.S); scene.add(this.shadow);
    if (kind === 'ghost') { this.body.limp = true; this.body.u.uHem.value = .92; for (const n of ['shinL', 'shinR']) this.bone(n).scale.setScalar(.02); }      // the drowned have no feet, and there is less of them the further down you look
    if (kind === 'chief') this.flag = new Flag(scene);
    this.trail = ['zombie', 'archer', 'monk', 'keeper', 'bearer', 'ghost', 'gaki'].includes(kind) ? null : new Stroke(scene, f.isPlayer || f.display);
    this.stand0 = STANDS[kind] ? pick(STANDS[kind]) : null; this.gaits = [kind === 'zombie' ? either(pick(WALKS)) : pick(WALKS), 'Stride', 'Lope']; this.wait = 0; this.wait1 = rand(3, 6); this.acts = 0; this.beat = 0; this.off = rand(0, 5); this.T = 0; this.key = ''; this.clock = rand(0, 3); this.vel = new V3(); this.last = null; this.yawV = 0; this.lean = 0; this.look = 0; this.hip = 0; this.evT = 0; this.evA = 9; this.stag = 0; this.n = 0; this.up = 9; this.up0 = false; this.rise = f.kind === 'zombie' && !f.isPlayer ? pick(['Rise1', 'Rise3', 'Rise2']) : 'Rise1'; this.fell = null; this.step = 0;
    if (kind === 'archer') this.string = this.strung(); this.nerves = new Nerves(this);
  }
  strung() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xb8ae9a, transparent: true, opacity: .8 })); l.frustumCulled = false; this.scene.add(l); return l; }
  bone(n) { return this.body.bone(n); }
  // another sword in his hand
  arm({ id, long }) { if (this.armed === id || !this.hero || this.kind === 'marked') return; this.armed = id; const m = forged(stuff.ronin, id, ...long); this.body.arm(m); this.tip.copy(m.edge.blade); this.base.copy(m.edge.blade).multiplyScalar(.36); }
  // the clip, the moment in it, and how long to take getting there
  // steel does not go into the ground: a club too long for the arm that carries it trails along on top
  above(sword) {
    const o = _a.setFromMatrixPosition(sword.matrixWorld), t = this.tipG = sword.localToWorld((this.tipG || new V3()).copy(this.tip)), y = ground(t.x, t.z) + (this.own.big ? .055 * this.f.S : .015); if (t.y >= y) return;
    // a blade that hangs nearly straight down has no side to go out to: then the hand comes up, and only what is left of it is turned
    const steep = rampTo(.7, .92, (o.y - t.y) / (o.distanceTo(t) || 1)); if (steep > 0) { this.body.lift((y - t.y) * steep); o.setFromMatrixPosition(sword.matrixWorld); sword.localToWorld(t.copy(this.tip)); if (t.y >= y - .001) return; }
    const d = t.sub(o), L = d.length(), up = clamp(y - o.y, -L * .995, L * .6), flat = Math.hypot(d.x, d.z) || 1e-4, k = Math.sqrt(L * L - up * up) / flat; _s.copy(d).divideScalar(L); d.set(d.x * k, up, d.z * k).divideScalar(L); this.body.aim(sword, _s, d);
  }
  choose(dt) {
    const f = this.f, a = f.atk, b = this.body, C = b.model.clips, hero = this.hero, own = this.own, S = f.S, sp = this.speed;
    const go = (key, fade, rate = 1) => { if (key !== this.key) { this.key = key; this.T = 0; this.fade = fade; } else this.T += dt * rate; return this.T; };
    const say = (clip, t, extra) => ({ clip, t, ...extra });
    if (f.dead) {
      if (!this.fell) { this.fell = f.fell && C[f.fell] ? f.fell : fallOf(f, -Math.sin(f.yaw), -Math.cos(f.yaw), null); this.unhat(); this.open(); }
      if (this.fell === 'Wail') return say('Wail', Math.min(.7, go('dead', .15, .8)));
      return say(this.fell, go('dead', own.big ? .22 : .11));
    }
    if (f.down) { this.up0 = true; const t = go('down', .12, 1); return t < C.Fall.T ? say('Fall', t) : say('Down', t - C.Fall.T); }
    if (this.up0) { this.up0 = false; this.up = 0; }
    this.up += dt; if (this.up < 1 && !a && f.evT <= 0 && (sp < .6 || this.up < .3)) return say('Stand', go('stand', .1, 1.1));
    if (f.state === 'drop') { go('drop', 0); return say('Lands', Math.max(0, f.dropT - f.landT + .30)); }
    if (f.state === 'rise') { const c = C[this.rise]; go('rise', 0); return say(this.rise, c.T * (1 - clamp(f.riseT / (f.riseN ||= f.riseT), 0, 1)) ** .9); }
    if (a) {
      if (a !== this.a) { this.a = a; this.n++; this.vary = Math.random(); }
      const set = own[a.type] || (hero ? MOVE : DMOVE)[a.type] || MOVE.cut, name = a.fin && hero ? ENDS[a.type] : a.iai ? 'Iai' : a.type === 'cut' && hero && a.rip ? 'Answer' : a.dash && a.type === 'cut' ? hero ? 'Rush' : 'DSweep' : set[Math.min(a.ch, set.length - 1)], ways = VARY[name], one = ways ? ways[this.vary * ways.length | 0] : name, clip = this.kind === 'zombie' && name === 'DClaw' && this.vary * 7 % 1 < .5 ? one + '~' : one, c = C[clip], quick = f.isPlayer || a.ch > 0 || a.dash; go('a' + this.n, quick ? .13 : .26);
      const from = f.isPlayer ? c.load - .04 : a.ch ? Math.max(0, c.load - .35) : Math.min(.12, c.load); let t;
      // a blow is played at the speed it was made, counted back from the steel arriving
      const rem = a.dw - a.t, fall = c.hit - c.load;
      if (a.bounce) return say(clip, c.hit + a.bt - .12 * (1 - Math.exp(-a.t * 7)));          // stopped by steel: back the way it came, slower than it went in
      if (a.phase === 'w') t = f.isPlayer ? Math.max(from, c.hit - rem) : rem < fall ? c.hit - rem : lerp(from, c.load, ease(clamp(a.t / Math.max(.05, a.dw - fall) / .9, 0, 1)));     // the dead raise it, hold it there a moment, and then
      else if (a.phase === 'a') t = c.hit + a.t;
      else { const rate = clamp((c.T - c.hit - a.da) / Math.max(.2, a.dr), .9, f.isPlayer ? 1.15 : 1.5), w = HEFT[a.type] || 1; t = c.hit + a.da + a.dr * rate * Math.pow(Math.min(1, a.t / a.dr), w); }          // what is heavy lies where it landed, and then has to be heaved out
      return say(clip, t);
    }
    if (f.evT > 0 || this.evA < .5) {
      const out = this.outs, back = f.evDir === 'back'; if (f.evT > 0 || sp < 1.2 && this.evA < .5) { const t = this.evA; go('e' + this.evN, .11); return say(out ? out[f.evDir] || out.back : f.eyes ? HIS[f.evDir] : back ? 'DodgeB' : 'DodgeF', t < f.evTot ? t / f.evTot * .44 : .44 + (t - f.evTot) * 1.2); }
    }
    if (f.openN > 1.6 && f.stagger > 0 && !own.big && !own.hit && !f.isPlayer) { if (f.openT < .75 && !f.doomed && !f.fin) return say('Stand', Math.min(C.Stand.T, go('brokeup' + f.brokeN, .12, 1.15))); const t = go('broke' + f.brokeN, .10, 1.15); return t < C.Fall.T ? say('Fall', t) : say('Down', t - C.Fall.T); }
    if (f.stagger > 0) { const clip = this.hitC || (hero ? 'Hit' : 'DHit'), t = go('h' + this.hits, .10); return say(clip, t * clamp(C[clip].T / Math.max(.3, this.stagN), .45, 1.5)); }
    if (f.riposteT > .75 && f.isPlayer) return say('Parry', go('parry', .08) + .1);
    if (f.state === 'busy' && f.busyKeys) return say('Flick', go('flick', .2, 1.25));
    if (f.drawT > 0) return say('Draw', (go('draw', .2), f.drawT)); if (this.key === 'draw' && this.T < .7) return say('Draw', 1.15 + (this.T += dt));
    if (f.callT > 0) return say('Order', (go('order' + f.calls, .16), f.callT));
    if (f.ringT > 0) return say('Ring', (go('ring', .2), f.ringT));
    if (f.showT > 0 && (f.speedNow || 0) < .13) return say(f.show, Math.min(C[f.show].T, go('s' + f.shows, .24)));
    if (hero && f.lifting && sp < .22) return say('Lift', go('lift', .24));
    // it is over: the blade goes home. And when it is not over any more, out again
    if (hero && f.sheath && sp < .22 && !f.guarding) { const t = go('noto', f.sheathed ? this.key[0] === 'W' ? .4 : .02 : .34, 1.12); f.notoT = f.sheathed ? 0 : t; if (t > C.Noto.T - .1) f.sheathed = true; return say('Noto', f.sheathed ? C.Noto.T : Math.min(C.Noto.T, t)); }
    if (hero && sp < .6 && !f.guarding && (this.key === 'noto' && (this.T > 1.5 || f.sheathed) || this.key === 'nuki' && this.T < C.Nuki.T - .04)) { if (this.key === 'noto') f.drawn = true; return say('Nuki', go('nuki', .06)); }
    const guard = f.guarding, bow = !!this.string, stand = own.stand || (this.weapon === 'spear' ? 'PikeIdle' : bow ? 'BowIdle' : this.stand0);
    if (guard && f.guardT < (own.caught ? .5 : .28)) return own.caught ? say(own.caught, go('bh' + f.guardP.toFixed(2), .03)) : say('BlockHit', go('bh' + f.guardP.toFixed(2), .03));
    if (sp > (guard ? .12 : .22)) {
      if (own.float) { go('stay', .42); return say(stand, this.T + this.off); }
      const set = own.go || (hero ? HERO : this.gaits), was = this.key, g = gaitAt(C, set, sp / S, was.slice(0, 3) === 'way' && this.mixOf === set ? this.mix : undefined, dt); this.mix = g.m; this.mixOf = set; go(guard ? 'wayg' : 'way', hero ? .20 : .30); if (was !== this.key && was.slice(0, 3) !== 'way') this.beat = Math.random() < .5 ? .28 : .78;      // the first step is one already begun
      this.beat = wrap(this.beat + dt * g.rate * (this.backwards ? -1 : 1)); this.step += dt * g.rate; const fast = g.b && g.w > .6, on = side => (g.w > .85 || bears(g.a, this.beat, side)) && (g.w < .15 || bears(g.b, this.beat, side)); g.down = own.four ? null : [on(0), on(1)];
      return say(g.a.name, (this.beat + onOf(g.a)) * g.a.T, { gait: g, topT: hero && f.sheath && f.sheathed ? C.Noto.T : null, top: hero && f.sheath && f.sheathed ? 'Noto' : guard ? own.block || 'Block' : own.go || fast && !LONG.has(this.kind) || this.stand0 && !CARRIED.has(stand) ? null : stand, moving: !own.four });
    }
    if (guard && !own.block) return say('Block', go('block', hero ? .07 : .22)); this.step = 0;
    // a moment to himself. It is over the instant it has to be
    if (f.isPlayer && f.quiet) {
      if (this.key === 'q' + this.acts && this.T < C[this.act].T - .2) return say(this.act, go(this.key, .3));
      if ((this.wait += dt) > this.wait1) { this.wait = 0; this.wait1 = rand(4, 9); this.act = pick(SMALL.filter(n => n !== this.act)); return say(this.act, go('q' + ++this.acts, .32)); }
    } else this.wait = 0;
    return say(stand || (hero ? 'Guard' : 'Sway'), go('stay', .42) + this.off);
  }
  update(dt, wind) {
    const f = this.f, b = this.body, S = f.S; if (this.still) return;
    if (!this.last || this.last.distanceToSquared(f.pos) > 9) { this.last = f.pos.clone(); this.vel.set(0, 0, 0); this.yaw0 = f.yaw; b.wet = null; }
    if (dt > 0) { _a.subVectors(f.pos, this.last).divideScalar(dt); if (_a.lengthSq() < 400) this.vel.lerp(_a, 1 - Math.exp(-14 * dt)); } this.last.copy(f.pos);
    // what the game walked him at, not what a crowd shoved him by
    this.speed = Math.min(Math.hypot(this.vel.x, this.vel.z), (f.speedNow || 0) + .5) * (f.speedNow > .05 || f.isPlayer || f.display ? 1 : 0);
    if (f.evT > this.evT + .05) { this.evA = 0; this.evN = (this.evN || 0) + 1; } else this.evA += dt; this.evT = f.evT;
    if (f.stagger > this.stag + .08) { this.hits = (this.hits || 0) + 1; this.stagN = f.stagger; this.hitC = hitOf(f, this.own, this.hero, f.stagger); } this.stag = f.stagger;
    const p = this.choose(dt), quick = 1 - Math.exp(-10 * dt); let top = null; const beats = b.model.clips[p.clip].beat;
    if (beats && !f.hush) { p.t %= b.model.clips[p.clip].T + 1e-3; const from = this.key === this.beatK && p.t >= this.beatT ? this.beatT : -1; for (let i = 0; i < beats.length; i++) if (from < beats[i] && p.t >= beats[i]) told.beat(p.clip, i, f, this); this.beatK = this.key; this.beatT = p.t; }
    b.read(p.clip, p.t); const G = p.gait, B = G && G.b;
    // half in both hands and half trailing from one is no way to carry a sword: the legs go over from a walk to a run by degrees, the arms all at once
    const cA = G && CARRY[G.a.name] || 0, cB = B && CARRY[B.name] || 0;
    if (B) { const t = (this.beat + onOf(B)) * B.T; if (cA === cB) { b.read(B.name, t, G.w); this.carry = cA; } else { this.carry = G.w > (this.carry === cB ? .35 : .6) ? cB : cA; b.read(B.name, t, G.w, b.rest); if (this.carry === cB) b.read(B.name, t, 1, b.arms); } } else this.carry = cA; if (p.top) { top = p.top; b.read(top, p.topT ?? this.clock, 1, this.high); }
    // how fast the steel may come round into this: in a blow as fast as it has to be there, otherwise as fast as arms do it. Struck, his body goes first and the steel comes after
    const at = f.atk, hot = at && at.phase === 'w', empty = !!this.dropped || this.weapon === 'hands' || f.kind === 'zombie' || f.kind === 'gaki'; b.settle(dt, this.key + (top || '') + (this.carry && !top ? '_' + this.carry : ''), this.fade, empty ? null : hot ? { w: 14, t: Math.max(0, at.dw - at.t - .05) } : at || f.evT > 0 || f.dead ? null : f.stagger > 0 ? { w: 9, t: .26 } : { w: this.own.big ? 3.5 : 6, t: .5 }, !empty && !f.dead && !f.down && f.state !== 'rise' && f.state !== 'lurk', at ? 0 : f.stagger > 0 ? 22 : 28);
    // ---- where he faces, and where his hips go when he does not walk where he faces
    let yaw = f.yaw + (f.spin || 0), hip = 0; this.backwards = false;
    if (this.key[0] === 'e' && f.evT + .12 > 0 && this.evA < .5) { if (f.eyes) this.turn = (this.turn || 0) * Math.exp(-20 * dt); else { const to = Math.atan2(f.evV.x, f.evV.z) + (f.evDir === 'back' ? Math.PI : 0); this.turn = this.outs ? 0 : angDiff(to, f.yaw); } } else this.turn = (this.turn || 0) * Math.exp(-9 * dt); yaw += this.turn;
    if (p.moving && this.speed > .15) { hip = angDiff(Math.atan2(this.vel.x, this.vel.z), f.yaw); if (Math.abs(hip) > (this.back0 ? 1.35 : 1.85)) { hip = angDiff(hip, Math.PI); this.backwards = true; } } this.back0 = this.backwards;
    this.hip += clamp((hip - this.hip) * quick, -9 * dt, 9 * dt);
    b.root.position.set(f.pos.x, ground(f.pos.x, f.pos.z) + (f.alt || 0), f.pos.z); b.root.rotation.set(0, yaw, 0); b.root.updateMatrixWorld(true); b.follow();
    if (f.dead) this.lies(p.clip, yaw);
    // ---- his feet, where the move has them; they are put on the ground at the end
    const own = this.own, firm = !own.float && !own.four && !f.dead && !f.down && this.up > .9 && f.state !== 'rise' && f.state !== 'lurk' && !LOW.has(p.clip); if (firm) b.feet(); else b.loose();
    if (Math.abs(this.hip) > .02 && !f.dead) { const h = firm ? this.hip * .5 : clamp(this.hip, -1.15, 1.15); b.bend('hips', 0, h, 0); b.bend('spine', 0, -h * .55, 0); b.bend('chest', 0, -h * .45, 0); }
    // a giant is made stooping: to roar he has to come up out of all of that
    if (p.clip === 'Roars') { const k = rampTo(.45, .85, p.t) * (1 - rampTo(1.95, 2.6, p.t)), q = .05 * Math.sin(p.t * 41) * k; b.bend('spine', -.24 * k, 0, 0); b.bend('chest', -.28 * k, 0, 0); b.bend('neck', .30 * k, q, 0); b.bend('head', .26 * k, q, 0); }
    // ---- he leans into a turn and a start, and looks at whoever matters
    if (dt > 0) { const w = clamp(angDiff(f.yaw, this.yaw0) / dt, -8, 8); this.yaw0 = f.yaw; this.yawV += (w - this.yawV) * quick; }
    const calm = !f.atk && !f.dead && !f.down && f.stagger <= 0 && f.state !== 'rise' ? 1 : 0; this.lean += (clamp(-this.yawV * this.speed * .012, -.22, .22) * calm - this.lean) * quick;
    if (Math.abs(this.lean) > .01) b.bend('spine', 0, 0, this.lean);
    const tired = calm && !f.isPlayer && f.K && f.K.poise ? 1 - clamp(f.poise / f.K.poise, 0, 1) : 0; this.tired = (this.tired || 0) + (tired - (this.tired || 0)) * (1 - Math.exp(-4 * dt)); if (this.tired > .02) { const q = this.tired * (1 + .22 * Math.sin(this.clock * 5.2)); b.bend('spine', .16 * q, 0, .05 * q); b.bend('chest', .14 * q, 0, 0); b.bend('neck', -.08 * q, 0, 0); }
    const o = calm ? f.lock : null; let look = 0; if (o && !o.dead) { look = angDiff(Math.atan2(o.pos.x - f.pos.x, o.pos.z - f.pos.z), yaw); look = Math.abs(look) > 1.9 ? 0 : clamp(look, -.75, .75); }
    this.look += (look - this.look) * (1 - Math.exp(-5 * dt)); if (Math.abs(this.look) > .03) { b.bend('neck', 0, this.look * .45, 0); b.bend('head', 0, this.look * .45, 0); }
    this.nerves.update(dt);
    this.way = firm ? p.gait : null; if (firm) { const g = p.gait; b.stand(dt, g ? { S, down: g.down, k: g.k, turn: this.hip, dir: yaw + this.hip } : { S, free: this.key[0] === 'e' && f.evT > 0, busy: !!f.atk || f.stagger > 0 }, ground); }
    // ---- steel, and both hands on it
    const sword = this.bone('sword'), a = f.atk; sword.updateWorldMatrix(true, false); if (f.state !== 'rise' && f.state !== 'lurk' && !this.dropped) { this.above(sword); if (!empty && !this.hold) b.grip(dt, this.tip, LONG.has(f.kind) || this.own.big ? 2 : .26, this.key === 'nuki' || this.key === 'noto' ? 0 : 2); }
    if (b.digits) { this.opens(dt); this.fingers(dt); } this.clock += dt; b.swing(dt, wind); sword.updateWorldMatrix(true, false); this.tipW = sword.localToWorld((this.tipW || new V3()).copy(this.tip)); if (dt > .004) { this.tipO ||= this.tipW.clone(); (this.tipV ||= new V3()).subVectors(this.tipW, this.tipO).divideScalar(dt); this.tipO.copy(this.tipW); } this.baseW = sword.localToWorld((this.baseW || new V3()).copy(this.base));
    if (this.trail && f.atk) this.trail.tint(f.hue);          // whatever is on the move is on the stroke
    if (f.hue0 && !this.dyed) { this.dyed = true; b.layer('scarf', [f.hue0.x * 2.2 + .1, f.hue0.y * 2.2 + .1, f.hue0.z * 2.2 + .1]); }
    if (this.trail) this.trail.step(dt, this.baseW, this.tipW, a && (a.phase === 'a' || a.phase === 'w' && a.t > a.dw - .09 || a.phase === 'r' && a.t < .03) ? 1 : this.key === 'flick' && this.T > .3 && this.T < .52 || this.key === 'nuki' && this.T > .36 && this.T < .56 ? .5 : 0, f.pos.x - Math.sin(f.yaw) * .3, f.pos.z - Math.cos(f.yaw) * .3);
    if (this.flag) this.flag.update(dt, this, f);
    if (this.hold) this.slip(dt); if (this.string) this.draw(); if (this.loose) this.loose.update(dt); if (this.plates) for (const l of this.plates) l.update(dt); if (this.dropped) for (const d of this.dropped) d.update(dt);
    this.bone('hips').getWorldPosition(_a); this.shadow.position.set(_a.x, .018, _a.z); this.shadow.visible = f.state !== 'rise'; blobM.uniforms.k.value = (1 - pall.k) ** 3;
    // ---- light from inside: a blow, the kiai, the last few in the row
    const u = b.u; u.uGlow.value.w = f.flinch ** 3 * (f.isPlayer ? .22 : .13); if (f.sp) { const h = HUE[f.sp.id]; u.uGlow.value.set(h.x * 1.3, h.y * 1.3, h.z * 1.3, .20 + .06 * Math.sin(this.clock * 7) + f.flinch * .25); } else if (f.hue0) { const h = f.hue0; u.uGlow.value.set(h.x + .25, h.y + .25, h.z + .25, .16 + .04 * Math.sin(this.clock * 3) + f.flinch ** 3 * .13); } else if (!f.isPlayer) { u.uGlow.value.x = 1; u.uGlow.value.y = .9; u.uGlow.value.z = .85; } if (f.isPlayer) u.uGlow.value.w += f.ki >= 100 ? .05 + .03 * Math.sin(this.clock * 5) : 0;
    // ---- some are not there, and then are
    if (this.veil > 0 && !f.dead) { if (f.state !== 'lurk' || f.riseN) this.veil = Math.max(0, this.veil - dt * .8); u.uGone.value = this.veil; if (!this.veil) u.uAsh.value.set(...this.kind === 'ghost' ? [.10, .20, .30] : [1.5, .40, .13]); this.shadow.visible = this.veil < .5; } else if (!f.dead) { u.uGone.value = f.fade; if (f.fade > 0) this.shadow.visible = f.fade < .5; }
    // ---- the eyes: brighter as the arm goes back
    if (this.eye) { const a = f.atk, k = this.eye * (f.dead ? Math.max(0, 1 - f.deadT * 1.6) : a && a.phase === 'w' ? 1 + 2.6 * a.t / a.dw : f.state === 'lurk' ? .8 + .3 * Math.sin(this.clock * 2) : 1); if (Math.abs(k - this.lk) > .02 || this.lk === undefined) { this.lk = k; u.uLit.value.forEach((v, i) => v.copy(this.lit[i]).multiplyScalar(k)); } }
    if (f.dead && !f.isPlayer) { const g = clamp((f.deadT - (f.lie ?? 4.5)) / 1.5, 0, 1); u.uGone.value = g; this.shadow.visible = g < .4; if (g === 0 && this.T > this.body.model.clips[this.fell || 'DieBack'].T + .1 && (!this.loose || this.loose.still) && !this.hold && (!this.dropped || this.dropped.every(d => d.still))) this.rest = true; }
  }
  // Something is on its way to him, and he holds out his hand for it: the left, open, a little to the side of where he is going.
  // It shuts on what came
  opens(dt) {
    const f = this.f, b = this.body, may = f.catchT > 0 && !f.atk && !f.guarding && f.stagger <= 0 && f.evT <= 0 && !f.dead && !f.down && this.key !== 'noto' && this.key !== 'nuki' && f.state === 'fight'; if (f.catchT > 0) f.catchT -= dt; f.tookT = (f.tookT ?? 9) + dt;
    this.give = clamp((this.give || 0) + dt * (may ? 5.5 : -4.5), 0, 1); if (this.give > .004) b.offer(ease(this.give), .035 * Math.sin(this.clock * 3.1));
  }
  // What his fingers do. Nobody holds a sword the way a vice does: it lies in them, the last two carry it, and now and then
  // they let go one after the other and take hold afresh. They shut on it as it lands. A hand that has let go is open, and is open again just before it takes hold
  fingers(dt) {
    const b = this.body, [L, R] = b.digits, f = this.f, a = f.atk, G = b.held, on = G && G.on && !this.dropped, home = this.key === 'noto' || this.key === 'nuki' || a && a.iai && a.phase === 'w', T = this.grasp ||= { off: 9, next: rand(1.5, 4), t: 9 };
    T.off = on ? 0 : T.off + dt; if ((T.next -= dt) < 0) { T.next = rand(2.6, 6.5); T.t = 0; } T.t += dt; const still = !a && f.stagger <= 0 && !f.dead, wind = a && a.phase === 'w' && !home ? 1 : 0, hit = a && a.phase === 'a' ? 1 : 0;
    const again = (i, d) => { const u = (T.t - d - i * .075) / .42; return still && u > 0 && u < 1 ? .42 * Math.sin(u * Math.PI) ** 2 : 0; };
    const out = ease(this.give || 0), shut = out * Math.max(0, 1 - Math.abs(f.tookT - .16) / .16) * .75;
    for (let i = 0; i < 5; i++) {
      const n = i === 4 ? 0 : i, loose = [.20, .13, .04, 0][n]; R.to[i] = this.dropped && !this.hold ? .42 + .07 * n : 1 - (still ? loose * .6 : wind * loose * 1.3) - again(n, 0) + hit * .05;
      L.to[i] = on ? 1 - (still ? loose * .5 : wind * loose) - again(n, .30) + hit * .05 : home ? .88 : f.dead ? .46 + .06 * n : G && G.far < .20 && T.off > .12 ? .16 : lerp(.02 + .04 * n, .40 + .08 * n, clamp((T.off - .25) / .5, 0, 1)); if (out > .02) L.to[i] = lerp(L.to[i], .10 + .05 * n + shut, out);
    }
    b.hands(dt, [on ? 34 : a ? 26 : 12, a ? 30 : 14]);
  }
  // A fall was made on a floor, and this is a wood: he comes to lie along the ground that is there. And where he meets it, it is heard
  lies(clip, yaw) {
    const f = this.f, S = f.S, c = this.body.model.clips[clip], root = this.body.root, hits = c.hits || [], t = this.key === 'dead' ? this.T : 0, main = hits.reduce((m, h) => h[1] > m[1] ? h : m, [.6, 0])[0], w = ease(clamp((t - .15) / Math.max(.2, main - .15), 0, 1));
    if (!this.bed) { const s = Math.sin(yaw), k = Math.cos(yaw), [x, z] = c.end || [0, 0], X = f.pos.x + (x * k + z * s) * S, Z = f.pos.z + (z * k - x * s) * S, r = .5 * S, g = ground; this.bed = { x: X - f.pos.x, z: Z - f.pos.z, up: g(X, Z), n: new V3((g(X - r, Z) - g(X + r, Z)) / (2 * r), 1, (g(X, Z - r) - g(X, Z + r)) / (2 * r)).normalize() }; this.hitN = 0; }
    this.body.slack = clamp((t - .2) / .5, 0, 1); this.body.bed = lerp(root.position.y, this.bed.up, w); const b = this.bed, X = f.pos.x + b.x, Z = f.pos.z + b.z, y = root.position.y; _w.setFromUnitVectors(YUP, b.n); _y.identity().slerp(_w, w); _a.set(-b.x, 0, -b.z).applyQuaternion(_y); root.position.set(X + _a.x, y + _a.y + (b.up - y) * w, Z + _a.z); root.quaternion.premultiply(_y); if (this.own.big) { const k = w * w; root.position.y += .085 * S * k; if (clip.startsWith('Topples')) { this.body.bend('neck', -.42 * k, .25 * k, 0); this.body.bend('head', -.42 * k, .35 * k, 0); } } root.updateMatrixWorld(true);      // a giant is thicker than the man who fell for him
    if (this.hatOn && !this.loose && t > 1.36) this.unhat();      // yours stays on until you go forward
    while (this.hitN < hits.length && t >= hits[this.hitN][0]) { this.bone('hips').getWorldPosition(_a); _a.y = ground(_a.x, _a.z); told.land('body', _a, hits[this.hitN++][1], f); }
  }
  // the hands open: a moment after he is hit, and by then what was in them is on its way somewhere
  open() {
    const f = this.f, big = this.own.big, wait = big ? .30 : this.hero ? .62 : f.fell && /^(Kneels|ToKnees)/.test(f.fell) ? rand(.35, .62) : rand(.09, .26);
    this.hold = HANDS.filter(([p]) => this.body.wear.includes(p[0]) || this.body.wear.includes(p[1])).map(([parts, bone]) => ({ parts, bone, wait: wait + (bone === 'handL' ? rand(0, .12) : 0), a: new V3(), b: new V3(), a0: new V3(), b0: new V3(), n: 0 })); if (!this.hold.length) this.hold = null;
  }
  // alive, and with his hands empty: from here on he fights like the ones who never had anything in them
  lets(dirv) {
    if (this.hold || this.dropped) return false; this.open(); if (!this.hold) return false; for (const h of this.hold) h.wait = rand(.0, .04);
    this.flung = new V3(dirv.x * 1.2 + rand(-1, 1), rand(2.2, 3.4), dirv.z * 1.2 + rand(-1, 1)); this.own = {}; this.weapon = 'hands'; this.stand0 = pick(STANDS.zombie); this.gaits[0] = either(pick(WALKS)); if (this.trail) { this.trail.free(); this.trail = null; } return true;
  }
  // his armour, off him: the coat of plates one way and the helmet another
  strip(x, z) { const f = this.f; for (const [w, bone] of [[ARMOUR, 'chest'], ...few ? [] : [[['lame'], 'armL'], [['lame'], 'armR']], [[...HELM, 'crest'], 'head']]) { const m = this.body.shed(w, bone); if (!m) continue; m.castShadow = !few; const l = new Loose(this.scene, m, f.S, false, x * 1.6 + rand(-.8, .8), z * 1.6 + rand(-.8, .8)); l.v.y *= .8; (this.plates ||= []).push(l); } this.body.drop(CLAD); this.body.u.uRim.value.set(.5, .58, .75, .4); }
  slip(dt) {
    const b = this.body, S = this.f.S; if (dt <= 0) return;
    this.hold = this.hold.filter(h => {
      h.a0.copy(h.a); h.b0.copy(h.b); if (!b.ends(h.parts, h.bone, h.a, h.b)) return false; if (h.n++ < 1 || this.T < h.wait) return true;
      const v = (p, q) => { const o = p.clone().sub(q).divideScalar(dt), l = o.length(), m = 5.5 * Math.sqrt(S); if (l > m) o.multiplyScalar(m / l); return o; }, m = b.shed(h.parts, h.bone); if (!m) return false; const va = v(h.a, h.a0), vb = v(h.b, h.b0), up = this.own.big ? 0 : rand(.2, 1.1);
      va.y += up; vb.y += up * rand(.2, 1.6); va.x += rand(-.3, .3); va.z += rand(-.3, .3); if (this.flung) { va.add(this.flung); vb.addScaledVector(this.flung, rand(.3, 1.5)); } m.castShadow = !few; (this.dropped ||= []).push(new Dropped(this.scene, m, S, h.parts[0], h.a, h.b, va, vb)); if (h.parts[0] === 'bow' && this.string) this.string.visible = false; return false; });
    if (!this.hold.length) this.hold = null;
  }
  unhat() {
    const f = this.f, b = this.body; if (this.hero && !this.hatOn) { this.hatOn = true; return; } if (this.own.big) return; const what = OFF.find(o => o.some(p => b.wear.includes(p))); if (!what || what[0] === 'helm' && some(.4)) return;
    const m = b.shed(what); if (m) { const k = this.hero ? -.9 : 1.3; this.loose = new Loose(this.scene, m, f.S, what[0] === 'basket', -Math.sin(f.yaw) * k, -Math.cos(f.yaw) * k); if (this.hero) { this.loose.v.y = .5; this.loose.w.multiplyScalar(.3); this.loose.flip = 1; } }
  }
  // the bowstring, from tip to tip by way of the hand that draws it
  draw() {
    if (this.dropped) return; const h = this.bone('handL'), P = this.string.geometry.attributes.position, S = this.f.S, W = this.body.model.W[this.body.i.handL];
    this.ends ||= bowEnds(this.body.model).map(e => e.clone().sub(W.p).applyQuaternion(W.q.clone().invert()));
    h.updateWorldMatrix(false, false); const [p, q] = this.ends.map(e => h.localToWorld(e.clone())), drawn = this.f.drawT > .3 && !this.f.dead, m = drawn ? this.bone('handR').getWorldPosition(_b).addScaledVector(_a.set(Math.sin(this.f.yaw), 0, Math.cos(this.f.yaw)), .06 * S) : _b.lerpVectors(p, q, .5);
    P.setXYZ(0, p.x, p.y, p.z); P.setXYZ(1, m.x, m.y, m.z); P.setXYZ(2, q.x, q.y, q.z); P.needsUpdate = true; this.string.visible = !(this.f.dead && this.f.deadT > 3);
  }
  free() { if (this.flag) this.flag.free(); this.scene.remove(this.body.root, this.shadow); this.body.free(); if (this.loose) this.loose.free(); if (this.plates) for (const l of this.plates) l.free(); if (this.dropped) for (const d of this.dropped) d.free(); if (this.trail) this.trail.free(); if (this.string) { this.scene.remove(this.string); this.string.geometry.dispose(); this.string.material.dispose(); } }
}
function bowEnds(m) {
  if (m.bowEnds) return m.bowEnds; const r = m.parts.bow, P = m.geo.attributes.position, I = m.geo.index.array, lo = new V3(0, 9, 0), hi = new V3(0, -9, 0), v = new V3();
  // the ends are the two points farthest from the grip, either side
  const g = m.W[m.at.handL].p, w = new V3(0, 0, 0); let best = 0; for (let i = r[0]; i < r[0] + r[1]; i++) { v.fromBufferAttribute(P, I[i]); const d = v.distanceToSquared(g); if (d > best) { best = d; hi.copy(v); } }
  best = 0; for (let i = r[0]; i < r[0] + r[1]; i++) { v.fromBufferAttribute(P, I[i]); if (w.subVectors(v, g).dot(_a.subVectors(hi, g)) > 0) continue; const d = v.distanceToSquared(g); if (d > best) { best = d; lo.copy(v); } }
  return m.bowEnds = [hi.clone(), lo.clone()];
}
