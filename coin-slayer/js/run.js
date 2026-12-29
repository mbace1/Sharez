// THE RUN. Pure and seeded: no DOM, no three.js, no clock. It owns the table
// and turns what the table says into coins, spins, tickets and debts.
//
// phase: 'shop' → play() → 'play' → 'tally' → next() → 'shop' again, or at the
// third round 'paid' → 'phone' → deal() → 'shop', 'dead', or 'free' at the end.
import { makeRng } from './rng.js?v=1';
import { Table, T } from './table.js?v=1';
import * as D from './data.js?v=1';

const { CHARMS, PAY, SYMBOLS } = D, SYM = Object.keys(SYMBOLS);

export class Run {
  constructor({ seed = 1, save = null } = {}) {
    Object.assign(this, { seed: seed >>> 0, d: 0, r: 0, bank: 0, tickets: 4, charms: [], deals: [], snow: 0, kept: 0, best: 0, earned: 0, endless: false, shots: 0 });
    if (save) Object.assign(this, save, { charms: [...save.charms], deals: [...save.deals] });
    // three streams, so a bounce never changes what the shop sells
    const at = k => makeRng((this.seed * 31 + this.d * 1009 + this.r * 97 + k * 7919 + (save?.salt ?? 0)) >>> 0);
    this.at = at; this.events = []; this.phase = 'shop'; this.restock(true);
    if (save?.offer) { this.offer = [...save.offer]; this.rolls = save.rolls; this.shopRng.state = save.shop; }
    if (save?.calls) { this.phase = 'phone'; this.calls = [...save.calls]; }
    this.pot = 0; this.mult = this.startMult; this.mag = 0; this.table = new Table(at(1), {}); this.reset();
  }
  save() { const { seed, d, r, bank, tickets, charms, deals, snow, kept, best, earned, endless, shots } = this; return { seed, d, r, bank, tickets, charms: [...charms], deals: [...deals], snow, kept, best, earned, endless, shots, ...(this.phase === 'phone' ? { calls: [...this.calls] } : { offer: [...this.offer], rolls: this.rolls, shop: this.shopRng.state }) }; }
  say(t, o = {}) { this.events.push({ t, ...o }); }
  drain() { const e = this.events; this.events = []; return e; }

  // ── what you own, and what it adds up to ──
  has(id) { return this.charms.includes(id); }
  deal_(id) { return this.deals.filter(x => x === id).length; }
  get pockets() { return D.POCKETS + this.deal_('pocket'); }
  get vault() { return D.VAULTS[Math.min(this.d, D.VAULTS.length - 1)]; }
  get debt() { const V = D.VAULTS, n = V.length - 1, base = this.d <= n ? V[this.d].debt : V[n].debt * 4 ** (this.d - n); return Math.round(base * 1.15 ** this.deal_('balls') / 10) * 10; }
  get rule() { return this.r === D.ROUNDS - 1 ? D.RULES[this.d < D.RULES.length ? this.d : 1 + this.d % 4] : null; }
  balls(half) { return Math.max(2, (half ? D.HALF : D.FULL) + (this.has('deep') ? 2 : 0) + 2 * this.deal_('balls') - (this.has('blood') ? 2 : 0) - this.deal_('bless')); }
  get startMult() { return 1 + (this.has('blood') ? 2 : 0) + this.deal_('mult') + this.kept; }
  get match() { return Math.min(0.75, (D.MATCH + 0.06 * this.deal_('match')) * (this.has('luck') ? 1.5 : 1)); }
  weights() {
    const w = Object.fromEntries(SYM.map(s => [s, SYMBOLS[s].w])), sw = 2 ** this.deal_('swords');
    if (this.has('lcoin')) w.coin *= 3; if (this.has('leye')) w.eye *= 2; if (this.has('lbolt')) w.bolt *= 2;
    w.sword *= sw; w.skull *= sw; if (this.deal_('bless')) w.skull = 0;
    return w;
  }
  get knocks() { return this.deal_('teeth') ? 2 : D.KNOCKS; }

  // ── the shop ──
  restock(free) {
    if (free) { this.rolls = 0; this.shopRng = this.at(2); }
    const g = this.shopRng, out = [], ids = Object.keys(CHARMS).filter(c => !this.has(c));
    while (out.length < 3 && ids.length) {
      const u = g.next(), r = u < D.ODDS[2] ? 2 : u < D.ODDS[2] + D.ODDS[1] ? 1 : 0, of = ids.filter(c => CHARMS[c].r === r && !out.includes(c));
      if (of.length) out.push(g.pick(of)); else if (!ids.some(c => !out.includes(c))) break;
    }
    this.offer = out;
  }
  get rollCost() { return 1 + this.rolls; }
  roll() { if (this.phase !== 'shop' || this.tickets < this.rollCost) return false; this.tickets -= this.rollCost; this.rolls++; this.restock(false); return true; }
  buy(id) {
    const i = this.offer.indexOf(id), c = CHARMS[id]; if (this.phase !== 'shop' || i < 0 || this.tickets < c.cost || this.charms.length >= this.pockets) return false;
    this.tickets -= c.cost; this.charms.push(id); this.offer[i] = null; if (id === 'snow') this.snow = 0; this.say('bought', { id }); return true;
  }
  sell(id) { const i = this.charms.indexOf(id); if (this.phase !== 'shop' || i < 0) return false; this.charms.splice(i, 1); this.tickets += CHARMS[id].cost >> 1; return true; }
  // the debt, paid before it is due: a round skipped is worth tickets
  get canPayEarly() { return this.phase === 'shop' && this.bank >= this.debt; }
  payEarly() { if (!this.canPayEarly) return false; this.tickets += D.TICKETS.early * (D.ROUNDS - this.r); this.settle(); return true; }

  // ── a round ──
  reset() { this.lit = [false, false, false]; this.knock = 0; this.queue = 0; this.spin = null; this.spat = []; this.rain = []; this.jawT = 0; this.feverT = 0; this.acc = 0; this.fired = 0; this.late = 0; this.back = 0; this.gap = 0; this.time = 0; this.faces = ['skull', 'eye', 'skull']; }
  play(half = false) {
    if (this.phase !== 'shop') return false;
    const rule = this.rule?.id; this.half = half; this.reset(); this.kept0 = this.kept;
    this.rng = this.at(3); this.table = new Table(this.at(1), { heavy: rule === 'heavy', short: rule === 'short', long: this.has('long'), peg: this.has('peg'), shutLeft: this.has('left'), shutRight: this.has('right') });
    this.mag = this.magMax = this.balls(half); this.pot = 0; this.mult = this.startMult; this.top = 0; this.hits = {}; this.phase = 'play';
    this.say('round', { rule: this.rule }); return true;
  }
  get canFire() { return this.phase === 'play' && this.mag > 0 && this.gap <= 0 && this.table.balls.length < T.MAX && !this.table.balls.some(b => b.lane && b.y < 14); }
  fire(p) {
    if (!this.canFire) return false;
    this.fired++; this.shots++; this.mag--; this.gap = 0.22;
    const gold = this.has('gold') && this.shots % 4 === 0, last = this.mag === 0;
    this.table.launch(p, { gold, last: last && this.has('last') }); this.say('fire', { p, gold, last }); return true;
  }
  hold(side, on) { if (this.phase === 'play') this.table.hold(side, on); }

  pay(kind, base, ball, x, y) {
    let v = base * this.mult;
    if (ball) v *= ball.worth * (ball.gold ? 3 : 1) * (ball.last ? 3 : 1);
    if (this.has('crowd')) v *= 1 + 0.08 * this.table.balls.length;
    if (this.feverT > 0) v *= 2;
    v = Math.max(1, Math.round(v)); this.pot += v; this.top = Math.max(this.top, v); this.hits[kind] = (this.hits[kind] ?? 0) + v;
    this.say('pay', { v, kind, x, y, gold: !!ball?.gold }); return v;
  }
  ask(why) { if (this.queue >= 4) return this.pay('full', PAY.full, null, 0, 64); this.queue++; this.say('ask', { why }); }

  update(dt) {
    if (this.phase !== 'play') return;
    this.acc += Math.min(dt, 0.05);
    while (this.acc >= T.DT && this.phase === 'play') { this.acc -= T.DT; this.tick(T.DT); }
  }
  tick(dt) {
    const t = this.table; this.time += dt; if (this.gap > 0) this.gap -= dt;
    if (this.has('magnet')) for (const b of t.balls) { const dx = -b.x, dy = 77 - b.y, d = Math.hypot(dx, dy); if (d < 13 && d > 1 && b.y > 79.6) b.vx += dx * 300 * (1 - d / 13) / d * dt; }
    // the last ball has been out a long time: the table leans, more every second
    if (!this.mag && (this.late += dt) > D.LEAN) { if (this.late - dt <= D.LEAN) this.say('lean'); t.g = t.g0 * Math.min(2.6, 1 + (this.late - D.LEAN) * 0.02); }
    t.step(dt); for (const e of t.drain()) this.heard(e);
    if (this.jawT > 0 && (this.jawT -= dt) <= 0) { t.setJaws(false); for (const e of t.drain()) this.events.push(e); }
    if (this.feverT > 0 && (this.feverT -= dt) <= 0) this.say('cool');
    for (const l of [this.spat, this.rain]) for (let i = l.length - 1; i >= 0; i--) {
      const s = l[i]; if ((s.in -= dt) > 0 || t.balls.length >= T.MAX) continue; l.splice(i, 1);
      if (l === this.spat) { t.ball(this.rng.wobble(3), 46.6, this.rng.wobble(46), -26 - this.rng.next() * 18, s.o); this.say('spit', { x: 0, y: 47 }); }
      else { t.ball(this.rng.range(-13, 13), 92, this.rng.wobble(24), 0, { free: true }); this.say('drop', {}); }
    }
    this.eyes(dt);
    if (!this.mag && !t.balls.length && !this.spin && !this.queue && !this.spat.length && !this.rain.length) this.finish();
  }
  again(b) { return { worth: b.worth, gold: b.gold, last: b.last, free: b.free, flips: b.flips, split: b.split, saved: b.saved }; }
  heard(e) {
    const b = e.ball, t = this.table; this.events.push(e);
    switch (e.t) {
      case 'nail': if (this.has('nails')) this.pay('nail', 1, b, e.x, e.y); break;
      case 'bumper': {
        this.pay('bumper', ((this.has('loud') ? 5 : PAY.bumper) + (this.has('snow') ? this.snow : 0)) * 2 ** this.deal_('bump'), b, e.x, e.y);
        if (this.has('twins') && !b.split) { b.split = true; if (this.rng.next() < 1 / 3) { const n = t.ball(b.x, b.y + 0.1, -b.vx, b.vy, { ...this.again(b), split: true }); if (n) this.say('twin', { x: b.x, y: b.y }); } }
        break;
      }
      case 'sling': this.pay('sling', PAY.sling, b, e.x, e.y); break;
      case 'shot': if (this.has('hot')) b.worth *= 1.15; break;
      case 'flip': this.lit.push(this.lit.shift()); if (e.side === 0) this.lit.push(this.lit.shift()); break;
      case 'over': this.pay('over', PAY.over, b, e.x, e.y); this.ask('over'); break;
      case 'teeth': this.pay('teeth', PAY.teeth, b, e.x, e.y); if (++this.knock >= this.knocks) { this.knock = 0; this.ask('teeth'); } break;
      case 'lane': {
        this.pay('lane', PAY.lane, b, e.x, e.y); this.lit[e.id] = true;
        if (this.lit.every(Boolean)) { this.lit = [false, false, false]; this.addMult(this.has('lantern') ? 2 : 1, 'lanes'); }
        break;
      }
      case 'target': {
        this.pay('target', PAY.target, b, e.x, e.y);
        if (t.L.targets.every(x => !x.up)) { t.L.targets.forEach((x, i) => t.setTarget(i, true)); this.pay('slayer', PAY.slayer, null, 0, 40); this.say('slayer'); this.open(D.JAWS); }
        break;
      }
      case 'crown': this.pay('crown', PAY.crown, b, 0, 76); this.ask('crown'); this.spat.push({ in: 0.75, o: this.again(b) }); break;
      case 'eaten': this.pay('eaten', PAY.eaten, b, 0, 50); this.spat.push({ in: 0.5, o: this.again(b) }); break;
      case 'short': this.mag++; break;
      case 'drain': if (this.has('second') && this.back < 3 && !b.free) { this.back++; this.mag++; this.say('back', { x: b.x }); } break;
    }
  }
  addMult(n, why) { this.mult += n; this.say('mult', { mult: this.mult, why }); }
  open(s) { this.jawT = Math.max(this.jawT, 0) + s * (this.has('lock') ? 2 : 1); this.table.setJaws(true); }

  // ── the three eyes ──
  // The answer is drawn first and the picture is built to show it.
  eyes(dt) {
    if (!this.spin) {
      if (!this.queue) return;
      this.queue--; const g = this.rng, w = this.weights(), sum = SYM.reduce((a, s) => a + w[s], 0);
      const one = () => { let u = g.next() * sum; for (const s of SYM) if ((u -= w[s]) < 0) return s; return 'coin'; };
      let f, won = null;
      if (g.next() < this.match) { won = one(); f = [won, won, won]; }
      else if (g.next() < 0.42) { const a = one(); let b; do b = SYM[g.int(SYM.length)]; while (b === a || !w[b]); f = g.next() < 0.6 ? [a, a, b] : g.next() < 0.5 ? [a, b, a] : [b, a, a]; }
      else { const p = g.shuffle(SYM.filter(s => w[s])); f = p.slice(0, 3); }
      const reach = f[0] === f[1], q = this.queue > 1 ? 0.7 : 1;
      this.spin = { f, won, reach, t: 0, n: 0, stops: [0.7 * q, 1.05 * q, (reach ? 2.7 : 1.4) * q], end: (reach ? 3.1 : 1.75) * q };
      this.say('spin', { reach }); return;
    }
    const s = this.spin; s.t += dt;
    while (s.n < 3 && s.t >= s.stops[s.n]) {
      const f = s.f[s.n]; this.faces[s.n] = f; this.say('stop', { i: s.n, f, reach: s.n === 1 && s.reach }); s.n++;
      if (f === 'skull') { if (this.has('grave')) this.pay('grave', 12, null, (s.n - 2) * 8, 64); if (this.rule?.id === 'hungry' && !s.won) this.lose(0.04); }
    }
    if (s.t < s.end) return;
    this.spin = null; if (s.won) this.matched(s.won); else if (this.has('pair') && new Set(s.f).size === 2) this.pay('pair', 15, null, 0, 64);
    if (this.has('echo') && !s.echo && this.rng.next() < 1 / 3) { this.queue = Math.min(4, this.queue + 1); this.say('echo'); }
  }
  lose(k) { const v = Math.floor(this.pot * k); if (v) { this.pot -= v; this.say('lose', { v }); } }
  matched(s) {
    this.say('match', { s });
    if (s === 'coin') this.pay('coin', this.has('lcoin') ? 60 : PAY.coin, null, 0, 60);
    if (s === 'bolt') this.fall(4);
    if (s === 'eye') this.open(D.JAWS);
    if (s === 'gem') { this.mult *= 2; this.say('mult', { mult: this.mult, why: 'gem' }); }
    if (s === 'skull') this.has('salt') ? this.pay('salt', 66, null, 0, 60) : this.lose(0.5);
    if (s === 'sword') { this.addMult(2, 'sword'); this.fall(12); this.open(D.FEVER); this.feverT = Math.max(this.feverT, 0) + D.FEVER; this.say('jackpot'); }
  }
  fall(n) { for (let i = 0; i < n; i++) this.rain.push({ in: 0.15 + i * 0.16 }); }

  finish() {
    this.table.setJaws(false); this.phase = 'tally'; this.earned += this.pot; this.best = Math.max(this.best, this.pot);
    const interest = Math.floor(this.bank * (this.has('money') ? 0.15 : D.INTEREST)), tickets = D.TICKETS[this.half ? 'half' : 'full'] + (this.has('stub') ? 2 : 0);
    this.bank += this.pot + interest; this.tickets += tickets; this.kept = this.has('memory') ? Math.floor(this.mult / 2) : 0; if (this.has('snow')) this.snow++;
    this.tally = { pot: this.pot, interest, tickets, mult: this.mult, top: this.top, due: this.r === D.ROUNDS - 1, ok: this.bank >= this.debt }; this.say('tally', this.tally);
  }
  next() {
    if (this.phase !== 'tally') return this.phase;
    if (this.r < D.ROUNDS - 1) { this.r++; this.phase = 'shop'; this.restock(true); } else if (this.bank >= this.debt) this.settle(); else { this.phase = 'dead'; this.say('dead'); }
    return this.phase;
  }
  settle() {
    this.bank -= this.debt; this.say('paid', { d: this.d }); this.last = !this.endless && this.d === D.VAULTS.length - 1;
    if (this.last) { this.phase = 'free'; this.say('free'); return; }
    this.phase = 'phone'; const g = this.at(4), one = ['balls', 'swords', 'match', 'mult', 'tickets', 'bump'];
    this.calls = g.shuffle(Object.keys(D.DEALS).filter(x => one.includes(x) || !this.deals.includes(x))).slice(0, 3);
  }
  deal(id) {
    if (this.phase !== 'phone' || !this.calls.includes(id)) return false;
    if (id === 'tickets') this.tickets += 8; else this.deals.push(id);
    this.d++; this.r = 0; this.phase = 'shop'; this.restock(true); return true;
  }
  // past the last door, for as long as you like: every debt four times the one before
  goOn() { if (this.phase !== 'free') return false; this.endless = true; this.phase = 'phone'; this.calls = this.at(4).shuffle(Object.keys(D.DEALS)).slice(0, 3); return true; }
}
