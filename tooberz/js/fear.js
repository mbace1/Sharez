// FEAR — how scared everybody ought to be, and what their face does instead.
//
// Reads the sim and never writes to it: no three.js, no DOM, and its dice are its
// own, so the logic is tested in bare node. The faces (face.js) and the voices
// (voice.js) both read this, which is what makes a noise and a mouth agree.
//
//   fear   0..1, quick to rise and slow to leave
//   mood   the expression that is on: one of MOODS
//   look   where the head wants to be: the lens, a rival, or a point in the world
//   cues   things worth a noise, taken away by the voices
//
// Real terror is rationed. Six people screaming at every wave is one joke told all
// day; five who do not and one who does is funny each time.

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// strength (1 barely there, 2 medium, 3 the works), seconds it is held, and the noise
// it may come with [cue, how often]
const EXPR = {
  calm:      [1, 1.2, 4],
  slowblink: [1, 1.8, 2.6],
  browcreep: [1, 2.4, 4, 'hm', .4],
  slide:     [1, 2.6, 3.6],
  lipbite:   [1, 1.8, 3.4],
  twitch:    [1, 1.6, 2.6],
  swallow:   [1, 1.5, 2, 'squeak', .25],
  flat:      [1, 2.2, 4, 'grunt', .35],
  grit:      [1, 1, 2],
  tongue:    [2, 2.2, 3.8],
  whistle:   [2, 2.2, 3.4, 'whistle', .8],
  toowide:   [2, 2.6, 4.2],
  peer:      [2, 2.2, 3.4, 'hm', .4],
  cheek:     [2, 2, 3.2, 'flap', .5],
  sneer:     [2, 1.6, 2.8, 'grunt', .6],
  vacant:    [2, 2.4, 4.4],
  holdin:    [2, 1.8, 3, 'squeak', .8],
  taste:     [2, 2.4, 3, 'smack', .8],
  squint:    [2, 2.2, 3.8, 'hm', .5],
  yawn:      [2, 2.2, 2.5, 'yawn', .9],
  puffer:    [2, 1, 9],
  smug:      [2, 1.7, 2.2, 'chuckle', .8],
  relief:    [2, 1.2, 1.8, 'laugh', 1],
  uhoh:      [2, .9, 1.3, 'uhoh', .7],
  serene:    [3, 2.2, 3.6, 'hum', .8],
  stare:     [3, 2, 3],
  apart:     [3, 2.2, 3.4],
  drip:      [3, 2.7, 3.2],
  jelly:     [3, 1.4, 2.4, 'squeak', .6],
  flash:     [3, 2.2, 2.8],
  dazed:     [3, .7, 1.2, 'flap', .3],
  terror:    [3, .6, .8],
  gasp:      [3, .7, .9, 'gasp', 1],
  gargle:    [3, .5, 1.3, 'gargle', 1],
};
export const MOODS = Object.keys(EXPR);
export const tier = m => EXPR[m][0];
const BODY = ['gasp', 'gargle', 'dazed', 'terror'];   // not choices, so not counted against anybody
const SHORT = .36;               // a face nobody had time to see is a flicker
const SHARE = [0, .68, .27, .07]; // of a rider's time, by strength
const ANY = ['slowblink', 'browcreep', 'slide', 'lipbite', 'twitch', 'swallow', 'flat', 'vacant', 'whistle', 'cheek', 'tongue', 'toowide', 'apart', 'drip', 'flash'];

// SIX PEOPLE, by colour. bad: what danger does to them, and it is the wrong thing.
// like: what their face does when left alone. after: they lived. back: the look into
// the lens. nerve: how often a really big fall gets a real scream. slow: how late.
export const TEMPER = [
  { bad: ['toowide', 'holdin', 'flash', 'jelly'], like: ['toowide', 'lipbite', 'holdin', 'browcreep'], after: ['relief', 'toowide', 'flash'], back: ['toowide', 'flash', 'browcreep', 'slowblink', 'sneer', 'lipbite'], nerve: .6, slow: .2 },     // Deckhand: delighted
  { bad: ['yawn', 'flat', 'slowblink', 'whistle'], like: ['flat', 'slowblink', 'whistle', 'yawn', 'sneer'], after: ['flat', 'slowblink', 'yawn'], back: ['flat', 'slowblink', 'sneer', 'toowide'], nerve: .35, slow: .7 },   // Mustache: bored
  { bad: ['serene', 'whistle', 'peer'], like: ['whistle', 'peer', 'slide', 'cheek'], after: ['peer', 'serene', 'smug'], back: ['peer', 'serene', 'browcreep', 'flash'], nerve: .3, slow: .4 },                          // Aviator: at peace
  { bad: ['squint', 'sneer', 'taste', 'twitch'], like: ['squint', 'taste', 'slide', 'sneer'], after: ['taste', 'squint', 'drip'], back: ['squint', 'browcreep', 'sneer', 'toowide'], nerve: .5, slow: .3 },               // Sunburn: does not trust the water
  { bad: ['tongue', 'cheek', 'lipbite', 'jelly'], like: ['tongue', 'cheek', 'lipbite', 'swallow'], after: ['relief', 'vacant', 'drip'], back: ['vacant', 'tongue', 'toowide', 'swallow', 'flash'], nerve: .7, slow: .25 },        // Dad Bod: working very hard
  { bad: ['stare', 'browcreep', 'vacant', 'apart'], like: ['browcreep', 'stare', 'vacant', 'twitch'], after: ['stare', 'slowblink', 'apart'], back: ['stare', 'browcreep', 'slowblink', 'flash'], nerve: .3, slow: .5 }, // After Hours: looks at you
  { bad: ['sneer', 'whistle', 'flat', 'cheek'], like: ['sneer', 'whistle', 'browcreep', 'flat'], after: ['flat', 'whistle', 'smug'], back: ['sneer', 'flat', 'whistle', 'browcreep'], nerve: .15, slow: .1 },       // Aqua Fit: has seen better rivers
  { bad: ['jelly', 'drip', 'holdin', 'toowide'], like: ['drip', 'toowide', 'jelly', 'lipbite'], after: ['jelly', 'relief', 'flash'], back: ['jelly', 'drip', 'flash', 'toowide'], nerve: .85, slow: .15 },          // Birthday: this was going to be such a nice day
];

const SEE = 2.1;                 // seconds ahead a rider worries about
const PUFFY = ['holdin', 'puffer'];
const LENS = 8;                  // the least time between two looks into the lens, for the player

export class Fear {
  constructor(sim) {
    this.sim = sim; this.t = 0; this.due = 0;
    const R = sim.river;
    this.threats = [
      ...R.DROPS.map(([s, h]) => ({ k: 'drop', s, h, sev: clamp(.42 + h * .1, 0, 1) })),
      ...R.HOLES.map(f => ({ k: 'hole', s: f.s, u: f.u, w: f.w + .6, h: 0, sev: .3 + .3 * f.k })),
      ...R.LEDGES.map(f => ({ k: 'ledge', s: f.s, gap: f.gu, w: f.gw / 2, h: 0, sev: .35 + .3 * f.k })),
      ...R.TRAINS.filter(f => f.A > .9).map(f => ({ k: 'wave', s: f.s, u: f.u, w: f.w, h: 0, sev: .2 + .25 * f.A })),
      ...R.WHIRLPOOLS.map(f => ({ k: 'whirl', s: f.s, u: f.u, w: f.r, h: 0, sev: .55 })),
    ].sort((a, b) => a.s - b.s);
    let n = Math.imul((sim.seed | 0) + 11, 0x9E3779B1) >>> 0;                 // its own dice: the sim's are gameplay
    this.rnd = () => { n = n + 0x6D2B79F5 >>> 0; let q = Math.imul(n ^ n >>> 15, 1 | n); q ^= q + Math.imul(q ^ q >>> 7, 61 | q); return ((q ^ q >>> 14) >>> 0) / 4294967296; };
    this.riders = sim.tubers.map(tu => ({
      id: tu.id, fear: 0, mood: 'calm', was: 'calm', age: 0, hold: 1 + this.rnd() * 3, own: TEMPER[(tu.color ?? tu.id) % TEMPER.length],
      spent: [0, 4, 0, 0], recent: [], danger: false, dangerT: 0, due: -1, wetT: 0, sunk: 0, gasped: false, screams: 0, flying: false, noted: false,
      fallT: 0, falling: false, threat: null, eta: 9, menace: -1,
      rank: tu.rank, rankT: 0, smugT: 0, smugAt: -1, smugCool: 6, afterT: 0, afterCool: 0, big: 0, screaming: false,
      look: { k: 'ahead', id: -1, x: 0, y: 0, z: 0 }, glT: 0, glCool: tu.bot ? 2 + tu.id * .9 : 0, gl: 'lens', glId: -1, turn: 0, shown: [],
    }));
    const top = Math.max(0, ...R.DROPS.map(d => d[1])); this.huge = top > 4.5 ? 4.5 : Math.max(2.5, top);
    this.cues = [];
  }
  say(k, id, x = {}) { if (this.cues.length < 24) this.cues.push({ k, id, ...x }); }

  event(e) {
    const r = this.riders[e.id], by = this.riders[e.by];
    if (e.t === 'dunk') {
      if (r) { r.afterT = r.smugT = 0; this.say('yelp', e.id); }
      if (by && by !== r) this._smug(by, e.id, 2.2);
    } else if (e.t === 'bonk' || e.t === 'bump' && e.hard) {
      if (r) { r.fear = Math.max(r.fear, .6); this.say('yelp', e.id); }
      if (e.t === 'bonk' && by && by !== r) this._smug(by, e.id, 1.4);
    } else if (e.t === 'reel') {
      if (r) { r.fear = Math.max(r.fear, .7); r.reeling = true; this.say('whoa', e.id); if (r.age > SHORT && !BODY.includes(r.mood) && this.rnd() < .35) this._put(r, 'uhoh'); }
    } else if (e.t === 'steal') {                                             // theirs now, and look at that face
      if (by) { by.glee = 1.8; by.gladOf = e.id; by.smugT = 0; }
    } else if (e.t === 'rim') { if (r) r.fear = Math.max(r.fear, .7); if (by) { by.strain = .8; this.say('grunt', e.by); }
    } else if (e.t === 'thunk') { if (r) { r.fear = Math.max(r.fear, .6); this.say('yelp', e.id); }
    } else if (e.t === 'stick') { if (r) { r.fear = Math.max(r.fear, .5); this.say('yelp', e.id); } if (by) this._smug(by, e.id, 1.6);
    } else if (e.t === 'whisk') { for (const id of e.who || []) { const q = this.riders[id]; if (q) { q.fear = 0; if (!BODY.includes(q.mood)) this._put(q, 'smug'); } }      // that did them good
    } else if (e.t === 'highside' && r) { r.afterT = .8; r.big = 1; }
    else if (e.t === 'boom') for (const q of this.riders) {
      const p = this.sim.tubers[q.id].rider.translation();
      if (Math.hypot(p.x - e.x, p.z - e.z) < e.r * 1.6) q.fear = Math.max(q.fear, .9);
    }
  }
  _smug(r, id, t) {
    if (r.smugCool > 0) return;
    r.smugT = t; r.smugAt = id; r.smugCool = 6;
  }

  // called once a sim step; the reading itself runs at 30 a second
  step(dt) {
    if ((this.due += dt) < 1 / 31) return;
    dt = this.due; this.due = 0; this.t += dt;
    const sim = this.sim, R = sim.river, lead = this._player();
    for (const tu of sim.tubers) this._read(this.riders[tu.id], tu, dt, sim, R, lead);
  }
  // the one human everybody plays to, when there is only one
  _player() {
    let one = null;
    for (const tu of this.sim.tubers) if (!tu.bot && !tu.finished) { if (one) return null; one = tu; }
    return one;
  }

  _read(r, tu, dt, sim, R, lead) {
    const p = tu.rider.translation(), v = tu.rider.linvel(), s = -p.z, sp = Math.max(1.5, -v.z), run = sim.phase === 'run' && !tu.finished;
    const u = p.x - R.cx(s), wy = sim.water.height(p.x, p.z);

    // what is coming, and how soon
    let best = 0; r.threat = null; r.eta = 9;
    if (run && tu.seated) for (const f of this.threats) {
      const a = f.s - s;
      if (a < -.6) continue;
      if (a > 30) break;
      const eta = a / sp;
      if (eta > SEE) continue;
      if (f.k === 'ledge' ? Math.abs(u - f.gap) < f.w : f.u !== undefined && Math.abs(u - f.u) > f.w) continue;
      const k = f.sev * (1 - .45 * Math.max(0, eta) / SEE);
      if (k > best) { best = k; r.threat = f; r.eta = Math.max(0, eta); }
    }
    // somebody close with something in their hand, or a hand on you
    r.menace = -1;
    if (run) {
      if (tu.grippedBy) r.menace = tu.grippedBy.id ?? -1;
      else for (const o of sim.tubers) {
        if (o === tu || !o.seated || o.finished || !o.item) continue;
        const q = o.rider.translation(), dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz);
        const near = o.item.kind === 'paddle' || o.item.kind === 'noodle' ? 3.6 : o.charging ? 9 : 0;
        if (d < near && dx * o.aim.x + dz * o.aim.z > d * .5) { r.menace = o.id; break; }
      }
    }

    // falling: off the water, or going down a drop faster than a river does
    const tb = tu.tube, air = tb ? tb.airT : 0;
    const was = r.falling, down = tu.seated && v.y < -2.6;
    r.falling = run && tu.seated && !(tu.bubbleT > 0) && (air > .2 && (air > .42 || v.y < -1) || down && (was || this._inDrop(s)));
    if (r.falling) { r.fallT += dt; if (!was) r.flying = false; }
    else if (was) {
      if (tu.seated && r.fallT > .35 && r.afterCool <= 0) { r.afterCool = 5; r.afterT = .8; r.big = r.fallT > .7 ? 1 : 0; }
      r.fallT = 0;
    }
    const tip = tu.seated ? tu.tip || 0 : 0;
    const under = run && !tu.seated && p.y + .12 < wy;
    let want = Math.max(best, r.menace >= 0 ? .55 : 0, tu.dizzyT > 0 ? .4 : 0, tu.bubbleT > 0 ? .6 : 0);
    if (tip > .3) want = Math.max(want, .4 + tip * .7);
    if (r.falling) want = Math.max(want, .72 + Math.min(.28, r.fallT * .5));
    if (run && !tu.seated) want = Math.max(want, .75);
    if (!run) want = 0;
    want = clamp(want, 0, 1);
    r.fear += (want - r.fear) * (1 - Math.exp(-dt * (want > r.fear ? 9 : 1.3)));

    // passing somebody, once it has stuck for half a second
    r.smugCool -= dt;
    if (tu.rank < r.rank && sim.time > 8 && run) { if ((r.rankT += dt) > .5) { this._smug(r, this._behind(tu), 1.8); r.rank = tu.rank; r.rankT = 0; } }
    else { r.rankT = 0; r.rank = tu.rank; }
    if (r.reeling && !(tu.reelT > 0)) { r.reeling = false; this.say('hush', r.id); if (tu.seated && run) this.say('chuckle', r.id); }      // steady again, and pleased about it
    r.afterT -= dt; r.afterCool -= dt; r.smugT -= dt;
    r.wetT = run && !tu.seated ? r.wetT + dt : 0;
    r.sunk = under ? Math.min(.6, r.sunk + dt) : Math.max(0, r.sunk - dt);      // a chop over the chin is not a dunking
    if (!r.wetT) r.gasped = false;

    // only the big ones: a five metre drop, or being thrown a very long way
    const huge = r.falling && (this._inDrop(s) >= this.huge && r.fallT > .2 || r.fallT > 1.15);
    if (huge && !r.flying) {
      r.flying = true;
      r.brave = r.screams >= 2 || this.rnd() > r.own.nerve + (tu.bot ? 0 : .35) || tu.bot && this._near(r, 9).includes('terror');
      if (!r.brave) r.screams++;
    }
    this._face(r, tu, dt, { run, under, scream: huge && !r.brave, bad: best > .4 || r.falling || tip > .5 || r.menace >= 0 || tu.bubbleT > 0 });
    this._scream(r, tu);
    this._look(r, tu, p, dt, lead, run);
  }
  /** whoever has a plunger on them */
  _hook(tu) { return this.sim.scuffle && this.sim.tubers.find(o => o.line?.to === tu) || null; }
  _inDrop(s) { for (const f of this.threats) if (f.k === 'drop' && s > f.s - 1 && s < f.s + 3 + f.h * 1.4) return f.h; return 0; }
  _behind(tu) { const o = this.sim.tubers.find(q => q.rank === tu.rank + 1); return o ? o.id : -1; }

  // what the people around are wearing
  _near(r, far) {
    const p = this.sim.tubers[r.id].rider.translation(), out = [];
    for (const q of this.riders) if (q !== r) { const o = this.sim.tubers[q.id].rider.translation(); if (Math.hypot(o.x - p.x, o.z - p.z) < far) out.push(q.mood); }
    return out;
  }

  // Bodies interrupt (water in the mouth, a noodle, the big fall). Everything else is a
  // person having a face, held as long as it likes: late, too long, or about nothing.
  _face(r, tu, dt, { run, under, scream, bad }) {
    r.age += dt; if (!BODY.includes(r.mood)) r.spent[tier(r.mood)] += dt;
    if (bad && !r.danger) r.due = r.own.slow * (.5 + this.rnd());          // the penny takes a while to drop
    r.danger = bad; if (bad) r.dangerT += dt; else r.dangerT = 0;
    if (r.due > 0) r.due -= dt;
    if (tu.rim && (r.strain -= dt) < 0) { r.strain = .75; this.say('grunt', r.id); }      // up, and up
    const hook = this._hook(tu)?.seated && tu.seated;
    if (r.age < SHORT && !(r.glee > 1.75)) return;

    if (r.glee > 0) {
      if (r.glee > 1.75) { this._put(r, 'smug'); r.smugAt = r.gladOf; r.hold = 1.8; if (!tu.bot) { r.gl = 'lens'; r.glT = 1.7; r.glCool = LENS; } }
      r.glee -= dt; if (tu.seated) return; r.glee = 0;
    }
    const must = tu.rim ? tu.rim.k > .72 ? 'toowide' : 'grit'                 // nearly up, and they know it
      : r.wetT && !r.gasped && (under || r.sunk > .08 && r.mood !== 'puffer') ? r.wetT < 1.6 ? 'gargle' : 'puffer'
      : r.wetT && under && r.sunk > .35 ? 'puffer'
      : r.wetT && !r.gasped ? 'gasp'
      : scream ? 'terror'
      : tu.dizzyT > .1 ? 'dazed' : tu.guest || hook ? 'uhoh' : '';
    if (must) { if (must === 'gasp') r.gasped = true; if (must !== r.mood) this._put(r, must); return; }
    if (r.mood === 'gargle' || r.mood === 'puffer') return r.sunk > .2 ? undefined : this._pick(r, r.own.like, .8);
    if (r.glT > 0 && !tu.bot && r.mood !== 'terror') return;               // the player is showing you this one
    if (r.mood === 'terror' || r.mood === 'dazed') r.hold = Math.min(r.hold, r.age + .25);

    if (r.smugT > 0 && r.smugAt >= 0) { r.smugT = 0; if (this.rnd() < .3) return this._put(r, 'smug'); }
    if (r.afterT > 0) { r.afterT = 0; if (tier(r.mood) < 3 || r.mood === 'terror') return this._pick(r, r.own.after, 1); }
    // danger, when it finally arrives upstairs: their own wrong reaction, or once in a while the right one
    if (r.due <= 0 && r.due > -1) {
      r.due = -1;
      if (run && (r.danger || this.rnd() < .5) && r.age > .8) {
        if (r.menace >= 0 && this.rnd() < .3 || r.threat?.h > 2.4 && this.rnd() < .22) return this._put(r, 'uhoh');
        return this._pick(r, r.own.bad, .85);
      }
    }
    if (r.age < r.hold) return;
    if (r.mood !== 'calm' && this.rnd() < (run ? .66 : .9)) return this._put(r, 'calm');
    this._pick(r, r.danger ? r.own.bad : r.own.like, .7);
  }
  // Mostly small, now and then not: the strength they have had least of, of late, is the
  // likeliest. Never what a neighbour is wearing, nor what they wore themselves a moment ago.
  _pick(r, list, fond) {
    const sum = r.spent[1] + r.spent[2] + r.spent[3], next = this._near(r, 13);
    const from = this.rnd() < fond ? list : ANY, pool = [];
    let all = 0;
    for (const m of from) {
      if (next.includes(m) || r.recent.includes(m) || m === r.mood || m === 'peer' && r.own !== TEMPER[2]) continue;
      const T = tier(m), short = SHARE[T] - r.spent[T] / sum, w = Math.max(T === 3 ? 0 : .02, SHARE[T] * .5 + short * 4) * (m === list[0] ? 1.8 : 1);
      if (w > 0) pool.push([m, all += w]);
    }
    if (!pool.length) { if (from !== ANY) return this._pick(r, ANY, 0); return this._put(r, 'calm'); }
    const q = this.rnd() * all;
    this._put(r, pool.find(x => q <= x[1])[0]);
  }
  _put(r, m) {
    const [, lo, hi, cue, often] = EXPR[m];
    if (r.noted) { this.say('hush', r.id); r.noted = false; }
    r.was = r.mood; r.mood = m; r.age = 0; r.turn++; r.hold = lo + (hi - lo) * this.rnd();
    if (m !== 'calm') { r.recent.push(m); if (r.recent.length > 2) r.recent.shift(); }
    if (cue && this.rnd() < often) { this.say(cue, r.id, m === 'relief' ? { big: r.big } : {}); r.noted = true; }
  }
  // the scream is a held note: it starts with the fall and ends when the water does
  _scream(r, tu) {
    const on = r.mood === 'terror' && r.falling;
    if (on && !r.screaming) { r.screaming = true; this.say('scream', r.id, { h: 5 }); }
    else if (!on && r.screaming) { r.screaming = false; this.say('hush', r.id); }
  }

  // Everybody faces downriver, away from the lens, so the joke is in who turns round.
  _look(r, tu, p, dt, lead, run) {
    const L = r.look; r.glCool -= dt; r.glT -= dt;
    const human = !tu.bot, f = r.threat, T = tier(r.mood);
    if (r.glT <= 0 && r.glCool <= 0 && run) {
      let go = 0, k = 'lens', id = -1;
      if (human) {
        // the look before the fall, the plea from the water, and any face too good to waste
        if (r.age > SHORT && f && f.k === 'drop' && f.h > 2.4 && r.eta > .3 && r.eta < 1.05) go = 1.2;
        else if (r.mood === 'gasp' && r.age > .25 && !r.shown.slice(-3).includes('gasp')) go = .9;
        else if (T > 1 && r.age > .2 && r.age < .9 && !BODY.includes(r.mood) && r.mood !== 'uhoh') go = 1.7;
        if (go) {
          r.glCool = LENS;
          // the same face twice running is a broken toy, and blown cheeks are soon old
          if (r.mood !== 'gasp' && (T < 2 || r.mood === r.shown[r.shown.length - 1] || PUFFY.includes(r.mood) && r.shown.slice(-4).some(m => PUFFY.includes(m)))) {
            const own = r.own.back.filter(m => !r.shown.slice(-2).includes(m)); this._put(r, own[Math.floor(this.rnd() * own.length)]);
          }
          if (r.mood === 'flash') go = 1.9;                  // stay for the part where it is gone
          if (r.mood !== 'gasp') r.hold = Math.max(r.hold, r.age + go + .3);
          r.shown.push(r.mood); if (r.shown.length > 4) r.shown.shift();
        }
      } else if (lead) {
        // a rival turns round when there is something on the face to see
        const gap = tu.s - lead.s;
        if (gap > -1 && gap < (T > 1 ? 34 : 9) && r.mood !== 'gargle' && r.mood !== 'calm' && r.age > .15 && r.age < 1.2) {
          go = T > 1 ? 1.9 : 1.6; r.glCool = go + .8 + this.rnd() * 1.6;
        }
      } else if (T > 1 && r.age > .15) { go = 1.5; r.glCool = 4 + this.rnd() * 3; }
      if (go) { r.glT = go; r.gl = k; r.glId = id; }
    }
    L.k = 'ahead'; L.id = -1;
    const hand = this.sim.scuffle && (tu.rim?.host || tu.seated && (tu.grip?.other || tu.grippedBy || tu.guest || tu.line?.to || this._hook(tu) || tu.reach?.to));
    if (hand) { L.k = 'rider'; L.id = hand.id; }                             // hands on each other: eyes on each other
    else if (r.mood === 'stare' && r.age > .1 && (human ? r.age < 1.9 : lead)) L.k = 'lens';
    else if (r.menace >= 0 && r.mood === 'uhoh') { L.k = 'rider'; L.id = r.menace; }
    else if (r.glT > 0) { L.k = r.gl; L.id = r.glId; }
    else if (r.mood === 'smug' && r.smugAt >= 0 && r.smugAt !== r.id) { L.k = 'rider'; L.id = r.smugAt; }
    else if (r.mood === 'slide' || r.mood === 'serene' || r.mood === 'whistle' || r.mood === 'yawn') { /* nothing to see down there */ }
    else if (r.falling) { L.k = 'point'; L.x = p.x; L.y = p.y - 3; L.z = p.z - 3.2; }
    else if (f) { L.k = 'point'; L.x = this.sim.river.cx(f.s) + (f.u ?? (p.x - this.sim.river.cx(-p.z))); L.y = this.sim.river.surfY(f.s) - .2; L.z = -f.s - .5; }
    if (L.k === 'rider') { const q = this.sim.tubers[L.id].rider.translation(); L.x = q.x; L.y = q.y + .3; L.z = q.z; }
  }
}
