// FEAR — how scared everybody is, as a number and a mood.
//
// Reads the sim and never writes to it: no three.js, no DOM, no random, so the
// logic is tested in bare node. The faces (face.js) and the voices (voice.js)
// both read this, which is what makes a scream and an open mouth agree.
//
//   fear   0..1, quick to rise and slow to leave
//   mood   calm | uhoh | terror | gargle | gasp | dazed | relief | smug
//   look   where the head wants to be: the lens, a rival, or a point in the world
//   cues   things worth a noise, taken away by the voices

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// who may interrupt whom, and how long a face stays on once it is on
const PRI = { calm: 0, uhoh: 1, smug: 2, relief: 3, dazed: 4, terror: 5, gasp: 6, gargle: 7 };
const HOLD = { calm: .3, uhoh: .75, smug: 1.7, relief: 1.2, dazed: .7, terror: .75, gasp: .6, gargle: .4 };
export const MOODS = Object.keys(PRI);

const SEE = 2.1;                 // seconds ahead a rider worries about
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
    this.riders = sim.tubers.map(tu => ({
      id: tu.id, fear: 0, mood: 'calm', was: 'calm', age: 9, low: 0,
      fallT: 0, falling: false, threat: null, eta: 9, menace: -1,
      rank: tu.rank, rankT: 0, smugT: 0, smugAt: -1, smugCool: 6, reliefT: 0, reliefCool: 0, gulp: 0, reseat: 0, dropAt: -99, screaming: false,
      look: { k: 'ahead', id: -1, x: 0, y: 0, z: 0 }, glT: 0, glCool: tu.bot ? 2 + tu.id * .9 : 0, gl: 'lens', glId: -1, turn: 0,
    }));
    this.cues = [];
  }
  say(k, id, x = {}) { if (this.cues.length < 24) this.cues.push({ k, id, ...x }); }

  event(e) {
    const r = this.riders[e.id], by = this.riders[e.by];
    if (e.t === 'dunk') {
      if (r) { r.reliefT = r.smugT = 0; this.say('yelp', e.id); }
      if (by && by !== r) this._smug(by, e.id, 2.2);
    } else if (e.t === 'bonk' || e.t === 'bump' && e.hard) {
      if (r) { r.fear = Math.max(r.fear, .6); this.say('yelp', e.id); }
      if (e.t === 'bonk' && by && by !== r) this._smug(by, e.id, 1.4);
    } else if (e.t === 'highside' && r) { r.reliefT = 1.6; r.big = 1; }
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
    if (r.falling) { r.fallT += dt; r.dropAt = this.t; }
    else if (was) {
      if (tu.seated && (r.fallT > .7 || r.fallT > .35 && r.reliefCool <= 0)) { r.reliefCool = 6; r.reliefT = Math.max(r.reliefT, 1.1 + Math.min(.6, r.fallT * .4)); r.big = r.fallT > .7 ? 1 : 0; }
      r.fallT = 0;
    }
    const tip = tu.seated ? tu.tip || 0 : 0;
    const under = run && !tu.seated && p.y + .12 < wy;
    r.gulp = under ? Math.min(3, r.gulp + dt) : Math.max(0, r.gulp - dt * 3);
    r.reseat = tu.seated ? r.reseat + dt : 0;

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
    r.reliefT -= dt; r.reliefCool -= dt; r.smugT -= dt;

    const mood = under ? 'gargle'
      : run && !tu.seated || r.was === 'gargle' && r.mood === 'gasp' && r.age < .7 ? 'gasp'
      : r.falling || tip > .6 ? 'terror'
      : tu.dizzyT > .1 ? 'dazed'
      : r.reliefT > 0 ? 'relief'
      : r.smugT > 0 ? 'smug'
      : best > .4 || r.menace >= 0 || tu.bubbleT > 0 || r.fear > .5 ? 'uhoh' : 'calm';
    this._mood(r, tu, mood, dt);
    this._scream(r, tu, tip, s);
    this._look(r, tu, p, dt, lead, run);
  }
  _inDrop(s) { for (const f of this.threats) if (f.k === 'drop' && s > f.s - 1 && s < f.s + 3 + f.h * 1.4) return f.h; return 0; }
  _behind(tu) { const o = this.sim.tubers.find(q => q.rank === tu.rank + 1); return o ? o.id : -1; }

  // A worse thing takes the face at once; a milder one waits for the face to have been
  // seen AND for the worse thing to have stayed away, or a chop flickers it.
  _mood(r, tu, want, dt) {
    r.age += dt;
    if (want === r.mood) { r.low = 0; return; }
    if (PRI[want] > PRI[r.mood]) { if (r.age < .1) return; }
    else { r.low += dt; if (r.age < HOLD[r.mood] || r.low < (want === 'relief' ? .02 : .18)) return; }
    r.was = r.mood; r.mood = want; r.age = 0; r.low = 0; r.turn++;
    if (want === 'uhoh' && r.was === 'calm') this.say('uhoh', r.id);
    else if (want === 'gargle') this.say('gargle', r.id);
    else if (want === 'gasp' && r.was === 'gargle') this.say('gasp', r.id);
    else if (want === 'relief') this.say('laugh', r.id, { big: r.big });
    else if (want === 'smug') this.say('chuckle', r.id);
    if (r.was === 'gargle' && want !== 'gasp') this.say('hush', r.id);
  }
  // the scream is a held note: it starts with the fall and ends when the water does
  _scream(r, tu, tip, s) {
    const lip = r.threat?.k === 'drop' && r.threat.h > 4 && r.eta < .22;
    const on = r.mood === 'terror' && (r.fallT > .26 || lip || tip > .75) || r.screaming && r.falling;
    if (on && !r.screaming) { r.screaming = true; this.say('scream', r.id, { h: this._inDrop(s) || (lip ? r.threat.h : 0) }); }
    else if (!on && r.screaming && (!tu.seated || r.mood !== 'terror' || !r.falling && tip < .5)) { r.screaming = false; this.say('hush', r.id); }
  }

  // Everybody faces downriver, away from the lens, so the joke is in who turns round.
  _look(r, tu, p, dt, lead, run) {
    const L = r.look; r.glCool -= dt; r.glT -= dt;
    const human = !tu.bot, f = r.threat;
    const after = human && r.mood === 'relief' && r.big && r.glCool < LENS - 2.5;      // a big one is worth a second look
    if (r.glT <= 0 && (r.glCool <= 0 || after) && run) {
      let go = 0, k = 'lens', id = -1;
      if (human) {
        // the look before the fall, the plea from the water, the grin after
        if (f && f.k === 'drop' && f.h > 2.4 && r.eta > .3 && r.eta < 1.05) go = .72;
        else if (r.mood === 'gasp' && r.age > .25) go = .9;
        else if (r.mood === 'relief' && r.age > .15) go = .9;
        else if (r.mood === 'smug' && r.age > .1) go = 1;
        if (go) r.glCool = LENS;
      } else if (lead) {
        const gap = tu.s - lead.s;
        if (gap > -1 && gap < 34 && r.mood !== 'gargle') {
          go = r.mood === 'calm' ? 1.1 : 1.5; r.glCool = (r.mood === 'calm' ? 3.6 : 2.4) + (r.id * 7 + r.turn * 3) % 5 * .6;
        }
      } else if (r.mood !== 'calm') { go = 1.1; r.glCool = 5 + r.id * .7; }
      if (go) { r.glT = go; r.gl = k; r.glId = id; }
    }
    L.k = 'ahead'; L.id = -1;
    if (r.menace >= 0 && r.mood === 'uhoh') { L.k = 'rider'; L.id = r.menace; }
    else if (r.glT > 0) { L.k = r.gl; L.id = r.glId; }
    else if (r.mood === 'smug' && r.smugAt >= 0 && r.smugAt !== r.id) { L.k = 'rider'; L.id = r.smugAt; }
    else if (r.falling) { L.k = 'point'; L.x = p.x; L.y = p.y - 3; L.z = p.z - 3.2; }
    else if (f) { L.k = 'point'; L.x = this.sim.river.cx(f.s) + (f.u ?? (p.x - this.sim.river.cx(-p.z))); L.y = this.sim.river.surfY(f.s) - .2; L.z = -f.s - .5; }
    if (L.k === 'rider') { const q = this.sim.tubers[L.id].rider.translation(); L.x = q.x; L.y = q.y + .3; L.z = q.z; }
  }
}
