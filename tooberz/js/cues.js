// CUES (v35): what every event sounds like, as a list of foley.js sounds. Pure data and a little arithmetic, so
// test/foley.mjs can ask for all of them. A cue is [sound, how loud, how high, s to wait, how loose the pitch is].
// The rule: the thing itself first (water, wood, rubber), a note only when something is worth a note.
const up = n => 2 ** (n / 12), C = 0;
const notes = (list, vol, gap, from = 0) => list.map((n, i) => ['mallet', vol, up(n), from + i * gap, 0]);

const PICK = {                                     // a crate says what was in it
  sling: ['twang', .2, 1.3], plunger: ['suck', .28, 1.2], balloon: ['slosh', .3, 1.5], paddle: ['wood', .28, .9], noodle: ['foam', .3, 1], squirt: ['shake', .4, .9], mine: ['duck', .24, 1], homing: ['duck', .28, 1.25],
  horn: ['honk', .12, 1.5], bubble: ['gurgle', .22, 1.7], fizz: ['shake', .4, 1.2], brolly: ['flap', .3, 1.2], bun: ['splat', .2, .8], whisk: ['leaves', .3, 1], anvil: ['tin', .34, .6], plug: ['suck', .3, .8], beach: ['boing', .26, .8],
};
const WHY = { anvil: [['tin', .4, .5]], plug: [['gurgle', .34, .8]], beach: [['boing', .36, .7]], squirt: [['splat', .4]], paddle: [['wood', .3, .9]], mine: [], bridge: [['thump', .3]], noodle: [['foam', .4, .8]], mama: [['thump', .4, .7], ['duck', .2, .5, .12]], sling: [['bonk', .3, .9]], crash: [['thump', .4]], toss: [['fling', .24]] };

const CUES = {
  // ── hands and tubes ──
  tell: () => [['creak', .07, 1.3]],
  snap: () => [['pop', .16, .9]], ungrab: () => [['pop', .14, 1.1]],
  armsout: () => [['creak', .2, 1.2], ['slosh', .16, .8, .08]],
  grab: () => [['grip', .34]],
  slipgrip: () => [['squeak', .2, 1.3], ['pop', .12, 1.3, .1]],
  toss: () => [['grip', .2, .85], ['fling', .42]],
  rim: () => [['grip', .3], ['grip', .26, 1.12, .09]],
  rimoff: () => [['squeak', .18], ['splish', .26, 1, .06]],
  steal: () => [['pop', .24, .8], ['boing', .18, 1.3, .06], ...notes([C, 4, 9], .11, .09, .1)],
  yank: () => [['suck', .3, 1.1], ['whoosh', .24, 1.1, .03]],
  freshtube: () => [['pop', .28, .7], ['boing', .16, 1.1, .05], ['splish', .24, .9, .1]],
  bump: e => e.hard ? [['thump', .46, 1 - .12 * (e.power ?? 0)], ['squeak', .11, .8, .05], ...((e.power ?? 0) > .55 ? [['splish', .24, .9, .03]] : [])] : [['thud', .26], ['squeak', .05, 1.1, .03]],
  pileup: e => [['thump', .3 + .2 * (e.power ?? .5), 1.06 - .05 * (e.depth ?? 2)], ['squeak', .13, .9 + .08 * (e.depth ?? 2), .04], ['splash', .14 + .14 * (e.power ?? .5), 1.1, .05]],
  mount: () => [['boing', .22, 1.15], ['slosh', .16, 1.1, .05]],
  hop: () => [['boing', .22], ['splish', .14, 1.2, .02]],
  // ── water ──
  splash: e => (e.slam ?? 0) > .4 ? [['plunge', .2 + .26 * e.slam, 1.25 - .2 * e.slam]] : e.big ? [['splash', .36]] : [['splish', .24]],
  dunk: e => [['plunge', .54], ...(WHY[e.why] || [])],
  plop: () => [['plop', .2]], skip: () => [['drip', .24, 1.1]],
  soak: e => e.what === 'half' ? [['splat', .34, 1.05], ['gurgle', .18, 1.2, .06]] : [['splat', .22, 1.25]],
  // ── what you are holding ──
  pickup: e => e.from === 'river' ? [['splish', .26], ['pop', .16, 1.1, .1], ...notes([7], .1, .1, .12)] : [['crate', .4], PICK[e.kind] ? [PICK[e.kind][0], PICK[e.kind][1], PICK[e.kind][2], .11] : ['pop', .2, 1, .11], ...notes(e.was ? [7, 4, 12] : [4, 7, 12], .11, .065, .07)],
  dropitem: () => [['plop', .22, .8, .05]],
  mend: () => [['grip', .2, 1.3], ...notes([C, 4, 7], .1, .06, .04)],
  snapitem: e => [e.kind === 'brolly' ? ['flap', .4, .8] : e.kind === 'paddle' ? ['crack', .46] : e.kind === 'squirt' ? ['tin', .26, 1.3] : e.kind === 'plunger' ? ['suck', .34, .8] : ['foam', .36, .8], ['plop', .14, 1, .22]],
  twang: e => [['twang', .3, .85 + .5 * (e.power ?? .5)], ['whoosh', .14, 1.5, .02]],
  windup: () => [['whoosh', .12, .8]],
  whack: e => e.kind === 'paddle' ? e.hit ? [['wood', .4], ['splat', .3, 1, .01]] : [['whoosh', .26, .95], ['splish', .2, 1, .08]] : e.hit ? [['foam', .5], ['squeak', .1, 1.3, .03]] : [['whoosh', .24, 1.2]],
  bonk: e => e.kind === 'paddle' ? [['wood', .42, .8], ['thump', .34, 1.1, .01]] : e.kind === 'noodle' ? [['foam', .42, .85], ['squeak', .2, 1.5, .04], ['splat', .14, 1.3, .02]] : [['bonk', .34], ['thud', .2, 1.4]],
  gotem: () => [['block', .22, 2, .03, 0], ...notes([7, 12], .13, .06, .05)],                // that was you
  throw: e => [['whoosh', .28, e.kind === 'homing' ? 1.3 : 1], ...(e.kind === 'homing' ? [['duck', .2, 1.2, .08]] : e.kind === 'balloon' ? [['slosh', .14, 1.6]] : [])],
  drop: () => [['plop', .24, .9], ['duck', .22, .9, .1]],
  boom: e => e.why === 'balloon' ? [['burst', .56]] : e.why === 'horn' ? [['thump', .3, .8]] : e.why === 'anvil' ? [['tin', .5, .42], ['tin', .3, .6, .05], ['boom', .5, 1.1]] : [['boom', .6], ['duck', .16, .7, .05]],
  honk: () => [['honk', .42, 1, 0, .015]],
  bubbled: () => [['gurgle', .3, 1.25], ['slosh', .18, 1.5]], unbubble: () => [['pop', .36, 1.2], ['splish', .18, 1.4, .02]],
  plunge: () => [['suck', .24, 1.4], ['whoosh', .22, 1.2]], thunk: () => [['suck', .42, .85], ['thud', .26, 1.1]],
  taut: () => [['creak', .2, 1.1], ['twang', .1, .8, .05]], plungeoff: e => e.why === 'miss' ? [['plop', .1, 1.3]] : [['pop', .36, .8], ['suck', .16, 1.3, .02]],
  fizz: e => e.what === 'shake' ? [0, .13, .26, .39, .52].map((d, i) => ['shake', .3, 1 + .08 * i, d]) : e.what === 'go' ? [['pop', .34, .8], ['fizz', .4, 1, .02]] : [['suck', .2, .7], ['gurgle', .2, .8, .05]],
  brolly: () => [['flap', .4]], block: () => [['boing', .3, 1.3], ['flap', .2, 1.3]],
  stick: () => [['splat', .4, .75], ['suck', .22, .9, .06]], unstick: e => e.why === 'time' ? notes([C, 4, 7], .14, .11) : [['suck', .36, 1.2], ['pop', .22, .9, .05]],
  anvil: () => [['boing', .34, .75], ['whoosh', .24, .8, .05]],
  plug: e => e.what === 'pull' ? [['pop', .4, .6], ['gurgle', .44, .7, .08], ['gurgle', .34, .6, .7]] : e.what === 'spit' ? [['splat', .3, 1.2], ['suck', .2, 1.3]] : [['gurgle', .24, 1]],
  beach: e => e.what === 'pop' ? [['burst', .24, 1.4]] : [['boing', .4, .62], ['foam', .24, .6]],
  whisk: e => [['leaves', .4], ['leaves', .34, 1.1, .14], ...(e.n ? [['fizz', .1, 1.4, .2]] : [])],
  beer: e => [['tin', .14, 1.3], ['fizz', .1, 1.5, .03], ['drip', .1, 1.2, .2]],
  // ── places ──
  rope: e => e.what === 'on' ? [['creak', .24, .8], ['grip', .2, .9]] : e.what === 'off' ? [['fling', e.good ? .34 : .16, e.good ? 1.1 : .9]] : [],
  party: e => e.what === 'bounce' ? [['boing', .36, e.high ? 1.2 : .95], ['wood', .12, .7]] : e.what === 'deck' ? [['wood', .3, .6], ['creak', .12, .7, .08]] : e.what === 'fling' ? [['fling', .34, 1.15]] : [],
  boss: e => ({ up: [['duck', .45, .42], ['splash', .3, .6]], aim: [['duck', .5, .5]], jump: [['whoosh', .4, .6]], hit: [['duck', .45, .62], ['thump', .3, 1]], beaten: [['duck', .4, .8], ['whoosh', .3, .5, .2], ...notes([C, C + 4, C + 7, C + 12], .14, .09)] })[e.what] || [],      // Mama Duck: a duckling's squeak, an octave and more down
  low: e => e.what === 'bonk' ? [['bonk', .4, .7], ['thump', .4, .8, .02]] : e.what === 'under' ? [['whoosh', .2, .6]] : [],
  leap: e => e.what === 'off' ? [['fling', .4, .7]] : [['splash', .5, .6], ...(e.what === 'bull' ? notes([C + 4, C + 7, C + 12, C + 16], .2, .07) : [])],      // over the edge, and down
  bore: e => e.what === 'up' ? [] : [['splash', .4, .55], ['fling', .2, .6]],                 // the big one, right behind you
  trick: e => e.what === 'lip' ? [] : e.what === 'up' ? [['fling', .26, 1 + .07 * Math.min(3, (e.n || 1) - 1)]] : e.clean ? [['splash', .28, 1.15], ...notes([C, 4, 7, 12, 16].slice(0, 1 + Math.min(4, e.n || 1)).map(n => n + 2 * Math.min(3, (e.n || 1) - 1)), .14, .055)] : [['splash', .3, .85], ['thud', .2, .9]],
  rescue: () => [['flap', .22, 1.1], ...notes([C, 7], .13, .1, .04)],
  // ── the race ──
  tick: () => [['block', .34, 1, 0, 0]], go: () => [['honk', .3, 1.5, 0, 0], ['block', .3, 1.5, 0, 0]],
  join: () => notes([C, 7], .16, .07), split: e => notes(e.ahead ? [4, 11] : [4, 4], .14, .09),
  arch: () => notes([-5, C], .15, .12), danger: () => [['block', .26, .75, 0, 0], ['block', .26, .75, .16, 0]], through: () => notes([4, 11], .12, .06),
  out: () => [...notes([-5, -7, -9, -12], .15, .16), ['plunge', .3, .8, .5]],
  finish: e => e.place > 3 ? notes([C, 4, 7], .13, .1) : [...notes([C, 4, 7, 12], .17, .1), ['splash', .2, 1.1, .3]],
};
export const HEARD = Object.keys(CUES);
/** what `e` is made of; nothing at all for an event nobody has a sound for */
export const cues = e => CUES[e.t]?.(e) || [];
