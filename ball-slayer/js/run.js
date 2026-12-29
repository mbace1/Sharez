// THE RUN. Pure and seeded: no DOM, no three.js, no clock. It owns the table
// and turns what the table says into balls won, spins, tickets and debts.
// One thing holds it together: MULT is how many balls are on the table.
//
// phase: 'shop' → play() → 'play' → ('raise' → raise() → 'play') → 'tally' → next() → 'shop' again, or at the
// third round 'paid' → 'phone' → deal() → 'shop', 'dead', or 'free' at the end.
import { makeRng } from './rng.js?v=3';
import { Table, T } from './table.js?v=3';
import * as D from './data.js?v=3';
import { Wall, Drum, Plank, Green } from './games.js?v=3';

const { CHARMS, PAY, SYMBOLS } = D, SYM = Object.keys(SYMBOLS), JACKPOTS = { wall: Wall, drum: Drum, plank: Plank, green: Green }, t0 = (r, i) => r.table.L.eyes[i].slice(0, 2);

export class Run {
  constructor({ seed = 1, save = null } = {}) {
    Object.assign(this, { seed: seed >>> 0, d: 0, r: 0, bank: 0, tickets: 4, charms: [], deals: [], cup: [], goals: {}, done: [], snow: 0, best: 0, earned: 0, endless: false, shots: 0 });
    if (save) Object.assign(this, save, { charms: [...save.charms], deals: [...save.deals], cup: [...(save.cup ?? [])], goals: { ...save.goals }, done: [...(save.done ?? [])] });
    // three streams, so a bounce never changes what the shop sells
    const at = k => makeRng((this.seed * 31 + this.d * 1009 + this.r * 97 + k * 7919 + (save?.salt ?? 0)) >>> 0);
    this.at = at; this.events = []; this.phase = 'shop'; this.restock(true);
    if (save?.offer) { this.offer = [...save.offer]; this.rolls = save.rolls; this.shopRng.state = save.shop; }
    if (save?.calls) { this.phase = 'phone'; this.calls = [...save.calls]; }
    this.pot = 0; this.mag = 0; this.table = new Table(at(1), {}, this.which); this.reset();
  }
  save() { const { seed, d, r, bank, tickets, charms, deals, snow, best, earned, endless, shots } = this; return { seed, d, r, bank, tickets, charms: [...charms], deals: [...deals], cup: [...this.cup], goals: { ...this.goals }, done: [...this.done], snow, best, earned, endless, shots, ...(this.phase === 'phone' ? { calls: [...this.calls] } : { offer: [...this.offer], rolls: this.rolls, shop: this.shopRng.state }) }; }
  say(t, o = {}) { this.events.push({ t, ...o }); }
  drain() { const e = this.events; this.events = []; return e; }

  // ── what you own, and what it adds up to ──
  has(id) { return this.charms.includes(id); }
  deal_(id) { return this.deals.filter(x => x === id).length; }
  get pockets() { return D.POCKETS + this.deal_('pocket'); }
  get vault() { return D.VAULTS[Math.min(this.d, D.VAULTS.length - 1)]; }
  get debt() { const V = D.VAULTS, n = V.length - 1, base = this.d <= n ? V[this.d].debt : V[n].debt * 4 ** (this.d - n); return Math.round(base * 1.15 ** this.deal_('balls') / 10) * 10; }
  get rule() { return this.r === D.ROUNDS - 1 ? D.RULES[this.d < D.RULES.length ? this.d : 1 + this.d % 4] : null; }
  balls(half) { return Math.max(2, (half ? D.HALF : D.FULL) + (this.has('deep') ? 2 : 0) + 2 * this.deal_('balls') - (this.has('blood') ? 3 : 0) - this.deal_('bless')); }
  get which() { return this.d < D.TABLES.length ? this.d : this.d % D.TABLES.length; }
  get T() { return D.TABLES[this.which]; }
  get need() { return Math.max(2, this.T.need - (this.has('lock') ? 1 : 0)); }
  // everything pays times this: the balls rolling, the balls locked, and what charms pretend
  get mult() { return Math.max(1, this.table.balls.length + this.held + (this.has('crowd') ? 2 : 0) + this.deal_('mult')); }
  get price() { return Math.max(1, Math.round(this.debt * D.RAISE.price * 2 ** this.raised * (this.has('credit') ? 0.5 : 1))); }
  get match() { return Math.min(0.75, (D.MATCH + 0.06 * this.deal_('match')) * (this.has('luck') ? 1.5 : 1)); }
  weights() {
    const w = Object.fromEntries(SYM.map(s => [s, SYMBOLS[s].w])), sw = 2 ** this.deal_('swords');
    if (this.has('lball')) w.ball *= 3; if (this.has('leye')) w.eye *= 2; if (this.has('lbolt')) w.bolt *= 2;
    w.sword *= sw; w.skull *= sw; if (this.deal_('bless')) w.skull = 0;
    return w;
  }
  get knocks() { return D.KNOCKS; }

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
  reset() { Object.assign(this, { lit: [false, false, false], knock: 0, queue: 0, spin: null, spat: [], rain: [], jawT: 0, feverT: 0, acc: 0, fired: 0, late: 0, back: 0, gap: 0, time: 0, faces: ['skull', 'eye', 'skull'], held: 0, multi: false, jack: 0, hot: 0, raised: 0, staked: 0, most: 0, multis: 0, burn: {}, safeT: 0, wingT: 0, wingN: 0, feast: 0, fed: 0, again_: false, supers: 0, heart: null, grateT: 0, game: null, bowlAt: 0, upT: 0 }); }
  play(half = false) {
    if (this.phase !== 'shop') return false;
    const rule = this.rule?.id; this.half = half; this.reset();
    this.rng = this.at(3); this.table = new Table(this.at(1), { heavy: rule === 'heavy', short: rule === 'short', long: this.has('long'), peg: this.has('peg'), shutLeft: this.has('left'), shutRight: this.has('right') }, this.which);
    this.mag = this.magMax = this.balls(half); this.pot = 0; this.top = 0; this.hits = {}; this.phase = 'play'; if (this.has('memory') && this.need > 1) this.lock(-1);
    this.say('round', { rule: this.rule }); return true;
  }
  get canFire() { return this.phase === 'play' && this.mag > 0 && this.gap <= 0 && this.table.balls.length < T.MAX && !this.table.balls.some(b => b.lane && b.y < 14); }
  fire(p) {
    if (!this.canFire) return false;
    this.fired++; this.shots++; this.mag--; this.gap = 0.22;
    const gold = this.has('gold') && this.shots % 4 === 0, last = this.mag === 0;
    const kind = this.cup[(this.fired - 1) % Math.max(1, this.cup.length)] ?? 'steel'; this.table.launch(p, { kind, worth: D.BALLS[kind].worth, gold, last: last && this.has('last') }); this.say('fire', { p, gold, last }); return true;
  }
  hold(side, on) { if (this.phase === 'play') this.table.hold(side, on); }

  // ── the goals ── what is broken stays broken till the vault is paid, or till you sell it
  get aims() { return D.GOALS[this.which] ?? []; }
  toward(id, n = 1) {
    const g = this.aims.find(g => g.id === id); if (!g || this.done.includes(id)) return;
    const v = this.goals[id] = Math.min(g.n, (this.goals[id] ?? 0) + n); this.say('goal', { id, v, n: g.n }); if (v < g.n) return;
    this.done.push(id); this.pay('seal', PAY.seal, null, 0, 60); this.say('seal', { id, k: this.done.length }); if (this.done.length === this.aims.length) this.slay();
  }
  get offerNow() { return this.done.length && !this.heart ? Math.max(1, Math.round(this.debt * D.LADDER[this.done.length])) : 0; }
  sellBones(x, y) { const v = this.offerNow; if (!v) return 0; this.done = []; this.goals = {}; this.pay('bones', v, null, x, y, true); this.say('sold', { v }); return v; }
  // all five: the heart comes up through the floor with every ball there is
  slay() { this.heart = { hp: D.SLAY.hp, t: D.SLAY.secs }; this.table.L.heart.on = true; this.release(this.held + D.SLAY.out); this.safeT = D.SAFE * 2; this.say('slay'); }
  beat(b, e) {
    const h = this.heart; if (!h) return; this.pay('heart', this.debt * D.SLAY.hit, null, e.x, e.y, true); if (--h.hp > 0) return;
    this.heart = null; this.table.L.heart.on = false; this.done = []; this.goals = {}; this.pay('heart', this.debt * D.SLAY.kill, null, 0, this.table.L.heart.y, true); this.say('slain'); this.super();
  }

  // what a thing is worth, poured into the tray as that many steel balls
  pay(kind, base, ball, x, y, flat = false) {
    let v = base * (flat ? 1 : this.mult * (this.has('blood') ? 2 : 1));
    if (ball) v *= ball.worth * (ball.gold ? 3 : 1) * (ball.last ? 3 : 1);
    if (this.feverT > 0 && !flat) v *= 2; if (this.done.length && this.aims.some(g => g.of.includes(kind) && this.done.includes(g.id))) v *= D.BROKEN;
    if (ball && !flat) {
      const at = `${Math.round(x / 3)},${Math.round(y / 3)}`; if (this.burn[at] > this.time) v *= 2; if (ball.kind === 'ember') this.burn[at] = this.time + 5;
      if (ball.kind === 'volt') { let o = null, bd = 1e9; for (const q of this.table.balls) if (q !== ball) { const d = Math.hypot(q.x - ball.x, q.y - ball.y); if (d < bd) { bd = d; o = q; } } if (o) { v *= 2; this.say('arc', { x: ball.x, y: ball.y, x2: o.x, y2: o.y }); } }
      ball.hits = (ball.hits ?? 0) + 1; if (ball.kind === 'glass' && ball.hits >= 30) ball.broken = true; if (ball.kind === 'pearl' && ball.hits % 20 === 0) ball.lay = true;
    }
    v = Math.max(1, Math.round(v)); this.pot += v; this.top = Math.max(this.top, v); this.hits[kind] = (this.hits[kind] ?? 0) + v;
    if (this.multi && !flat) this.jack += v * D.JACK * (this.has('steel') ? 2 : 1);
    this.say('pay', { v, kind, x, y, gold: !!ball?.gold }); return v;
  }
  // ── locks and multiball ──
  // a ball in the lock is a ball bet: it still counts for MULT, but it is not on the flippers
  lock(slot) {
    this.held++; const L = this.table.L; if (slot >= 0) { if (L.wheel) L.wheel.full.push(slot); if (L.heads[slot]) L.heads[slot].full = true; } else if (L.wheel) L.wheel.full.push([0, 3, 6, 9, 1, 2].find(i => i < L.wheel.n && !L.wheel.full.includes(i))); else { const h = L.heads.find(h => !h.full); if (h) h.full = true; }
    this.say('lock', { n: this.held, need: this.need, slot }); if (this.held >= this.need) this.release(this.T.out + 2 * this.deal_('greed'));
  }
  release(n) {
    n = Math.max(n, this.held); this.held = 0; const L = this.table.L; if (L.wheel) L.wheel.full.length = 0; for (const h of L.heads) h.full = false;
    for (let i = 0; i < n; i++) this.spat.push({ in: 0.9 + i * 0.13, i, n, o: { free: true } });
    if (!this.multi) { this.multi = true; this.jack = 0; this.hot = 0; } this.jack += 5 * n; this.multis++; this.safeT = D.SAFE; if (L.skull) this.open(D.JAWS); this.say('multi', { n });
  }
  collect(x, y) { this.hot = Math.min(5, this.hot + 1); const v = this.pay('jackpot', this.jack * (0.5 + this.hot * 0.5), null, x, y, true); this.say('pour', { v, hot: this.hot, x, y }); this.jack = 0; if (this.hot >= D.SUPER) this.super(); }
  // a jackpot worth stopping for: the table waits while everything on it falls into a smaller game
  super() {
    if (this.supers || this.phase !== 'play') return; this.supers++; const id = this.T.game ?? this.rng.pick(Object.keys(JACKPOTS));
    this.game = new JACKPOTS[id](this.at(5), Math.max(3, Math.min(12, this.table.balls.length + this.spat.length))); this.game.id = id; this.phase = 'game'; this.say('super', { id });
  }
  over() { const v = Math.round(this.game.won * (this.has('blood') ? 2 : 1)); this.pot += v; this.top = Math.max(this.top, v); this.hits.game = (this.hits.game ?? 0) + v; this.game = null; this.phase = 'play'; this.safeT = D.SAFE; this.say('superpaid', { v }); }
  ask(why) { if (this.queue >= 4) return this.pay('full', PAY.full, null, 0, 76 + this.table.L.lift); this.queue++; this.say('ask', { why }); }

  update(dt, hand) {
    if (this.phase === 'game') { this.game.update(dt, hand); if (this.game.over) this.over(); return; }
    if (this.phase !== 'play') return;
    this.acc += Math.min(dt, 0.05);
    while (this.acc >= T.DT && this.phase === 'play') { this.acc -= T.DT; this.tick(T.DT); }
  }
  tick(dt) {
    const t = this.table; this.time += dt; if (this.gap > 0) this.gap -= dt; if (this.safeT > 0) this.safeT -= dt;
    if (this.has('magnet')) for (const b of t.balls) { const dx = -b.x, dy = 77 + t.L.lift - b.y, d = Math.hypot(dx, dy); if (d < 13 && d > 1 && b.y > 79.6 + t.L.lift) b.vx += dx * 300 * (1 - d / 13) / d * dt; }
    // the last ball has been out a long time: the table leans, more every second
    if (!this.mag && (this.late += dt) > D.LEAN) { if (this.late - dt <= D.LEAN) this.say('lean'); t.g = t.g0 * Math.min(2.6, 1 + (this.late - D.LEAN) * 0.02); }
    t.step(dt); for (const e of t.drain()) this.heard(e);
    for (let i = t.balls.length - 1; i >= 0; i--) { const b = t.balls[i]; if (b.lay) { b.lay = false; t.ball(b.x, b.y + 0.3, -b.vx, b.vy, { free: true }); this.say('laid', { x: b.x, y: b.y }); } if (b.broken) { t.balls.splice(i, 1); this.say('broke', { x: b.x, y: b.y }); } }
    if (t.L.moth) this.wings(dt);
    if (this.upT > 0 && (this.upT -= dt) <= 0) { t.g = t.g0; this.say('down'); }
    const live = t.balls.length, more = this.spat.length + this.rain.length; this.most = Math.max(this.most, live);
    if (this.multi && live <= 1 && !more) { this.multi = false; this.say('single', { lost: Math.round(this.jack) }); this.jack = 0; t.L.teeth.forEach(q => t.setTooth(q.id, true)); }
    for (const g of this.aims) if (g.slip && this.goals[g.id] && !this.done.includes(g.id)) { const v = this.goals[g.id], q = g.n / 4; this.goals[g.id] = Math.max(Math.floor(v / q + 1e-6) * q, v - g.slip * dt); }   // it slips, but never past a quarter
    if (this.heart && (this.heart.t -= dt) <= 0) { this.heart = null; t.L.heart.on = false; const id = this.done.pop(); this.goals[id] = 0; this.say('missed', { id }); }
    if (this.jawT > 0 && !(this.multi && live > 1) && (this.jawT -= dt) <= 0) { t.setJaws(false); for (const e of t.drain()) this.events.push(e); }
    if (this.feverT > 0 && (this.feverT -= dt) <= 0) this.say('cool');
    for (const l of [this.spat, this.rain]) for (let i = l.length - 1; i >= 0; i--) {
      const s = l[i]; if ((s.in -= dt) > 0 || t.balls.length >= T.MAX) continue; l.splice(i, 1);
      if (l === this.spat) { const b = s.rail !== undefined ? t.board(s.rail, s.o) : s.at ? t.ball(...s.at, s.o) : t.spit(s.i ?? 0, s.n ?? 1, s.o); this.say('spit', { x: b?.x ?? 0, y: b?.y ?? 47 }); }
      else { t.ball(this.rng.range(-13, 13), 92 + t.L.lift, this.rng.wobble(24), 0, { free: true }); this.say('drop', {}); }
    }
    this.eyes(dt);
    if (this.mag || t.balls.length || this.spin || this.queue || this.spat.length || this.rain.length) return;
    if (this.held) return this.release(this.held);      // nothing left to fire: it gives back what it holds
    if (this.pot >= this.price) { this.phase = 'raise'; this.say('raise', { price: this.price }); } else this.finish();
  }
  // the moth's wings: so many beats from a starter, or a feast that goes on while a V keeps coming
  wings(dt) {
    if (this.wingN <= 0 && this.feast <= 0) return; const F = D.FEAST, m = this.table.L.moth; this.wingT -= dt;
    if (this.wingT <= 0) { if (m.want) { this.table.setWings(false); this.wingT = F.shut; if (this.feast <= 0) this.wingN--; else if (++this.beats > 9) this.feasted(); } else { this.table.setWings(true); this.wingT = this.feast > 0 ? F.open : 0.75; } }
  }
  feasted() { if (this.again_ && this.feast < D.FEAST.rounds) { this.feast++; this.say('feast', { n: this.feast }); if (this.feast >= D.FEAST.super) this.super(); } else { this.feast = 0; this.wingN = 0; this.table.setWings(false); this.say('fed'); } this.fed = 0; this.beats = 0; this.again_ = false; }
  // four more balls out of your own tray, dearer every time, or take what is in it
  raise() { if (this.phase !== 'raise' || this.pot < this.price) return false; const p = this.price; this.pot -= p; this.staked += p; this.raised++; this.mag = this.magMax = D.RAISE.balls; this.late = 0; this.table.g = this.table.g0; this.upT = 0; this.phase = 'play'; this.say('raised', { p }); return true; }
  cash() { if (this.phase !== 'raise') return false; this.finish(); return true; }
  again(b) { return { kind: b.kind, hits: b.hits, worth: b.worth, gold: b.gold, last: b.last, free: b.free, flips: b.flips, split: b.split, saved: b.saved }; }
  heard(e) {
    const b = e.ball, t = this.table; this.events.push(e);
    switch (e.t) {
      case 'nail': if (this.has('nails')) this.pay('nail', 1, b, e.x, e.y); break;
      case 'bumper': {
        this.pay('bumper', ((this.has('loud') ? 3 : PAY.bumper) + (this.has('snow') ? this.snow >> 1 : 0)) * 2 ** this.deal_('bump'), b, e.x, e.y);
        this.toward('lungs'); if (this.has('twins') && !b.split) { b.split = true; if (this.rng.next() < 1 / 3) { const n = t.ball(b.x, b.y + 0.1, -b.vx, b.vy, { ...this.again(b), split: true }); if (n) this.say('twin', { x: b.x, y: b.y }); } }
        break;
      }
      case 'sling': this.pay('sling', PAY.sling, b, e.x, e.y); break;
      case 'shot': if (this.has('hot')) b.worth *= 1.15; break;
      case 'flip': this.lit.push(this.lit.shift()); if (e.side === 0) this.lit.push(this.lit.shift()); break;
      case 'over': this.pay('over', PAY.over, b, e.x, e.y); this.ask('over'); break;
      case 'teeth': this.pay('teeth', PAY.teeth, b, e.x, e.y); if (++this.knock >= this.knocks) { this.knock = 0; this.open(D.JAWS); } break;
      case 'ramp': if (t.L.rails[e.id].feed) break; this.pay('ramp', PAY.ramp, b, e.x, e.y); this.ask('ramp'); this.toward('horns'); break;
      case 'tooth': this.pay('tooth', PAY.tooth, b, e.x, e.y); this.toward('teeth'); if (t.L.teeth.every(q => !q.up)) this.say('gap'); break;
      case 'heart': this.beat(b, e); break;
      case 'wings': break;
      case 'whirl': this.pay('whirl', PAY.whirl * e.n, b, e.x, e.y); this.toward('chain', e.n); if (t.L.moth && this.feast <= 0) this.wingN = Math.max(this.wingN, e.n > 3 ? 2 : 1); break;
      case 'split': {
        const s = t.L.splits[e.split]; s.shut = this.multi ? 16 : 8; this.pay('split', PAY.split, b, e.x, e.y);
        for (const k of [-1, 1]) t.ball(s.x + k * 3.4, s.y - 0.6, k * 34, 12, { ...this.again(b), flips: b.flips }); this.say('splits', { x: s.x, y: s.y, id: s.id }); break;
      }
      case 'lane': {
        this.pay('lane', PAY.lane, b, e.x, e.y); this.lit[e.id] = true;
        if (this.lit.every(Boolean)) { this.lit = [false, false, false]; this.fall(this.has('lantern') ? 2 : 1); this.say('lanes'); }
        break;
      }
      case 'target': {
        this.pay('target', PAY.target, b, e.x, e.y);
        if (t.L.targets.every(x => !x.up)) { t.L.targets.forEach((x, i) => t.setTarget(i, true)); this.pay('slayer', PAY.slayer, null, 0, 40); this.say('slayer'); this.multi ? this.fall(1) : this.release(this.held + 3); }
        break;
      }
      case 'crown': this.pay('crown', PAY.crown, b, 0, 76 + t.L.lift); this.ask('crown'); this.spat.push({ in: 0.75, o: this.again(b) }); break;
      // into the machine: a jackpot in a multiball, else a ball in the lock
      case 'caught': {
        const back = () => this.spat.push({ in: 0.5, i: e.bowl ?? 0, n: 3, o: this.again(b) });
        if (e.cup !== undefined) { this.pay('tulip', PAY.tulip, b, e.x, e.y); t.setCup(e.cup, !t.L.cups[e.cup].open); this.spat.push({ in: 0.7, at: [-28.45, 41, 0, -24], o: this.again(b) }); break; }   // through the bone, to the left flipper
        if (e.grate) {                                 // the first knock asks, a second in time sells
          if (this.offerNow && this.grateT > this.time) { this.grateT = 0; this.sellBones(e.x, e.y); } else { this.pay('grate', PAY.grate, b, e.x, e.y); this.ask('grate'); if (this.offerNow) { this.grateT = this.time + D.KNOCK2; this.say('offer', { v: this.offerNow }); } }
          this.spat.push({ in: 0.8, rail: 2, o: this.again(b) }); break; }
        if (e.mouth && e.v === false) { this.pay('lick', PAY.lick, b, e.x, e.y); this.say('spat', {}); back(); break; }
        if (e.belly) {                                 // the moth eats: a V starts the feast, and another V keeps it going
          this.pay('lock', this.feast ? D.FEAST.each : PAY.lock, b, e.x, e.y); if (e.v) { back(); this.say('vee', {}); }
          if (this.feast) { if (e.v) this.again_ = true; if (++this.fed >= D.FEAST.count) this.feasted(); } else if (e.v) { this.feast = 1; this.fed = this.beats = 0; this.again_ = false; this.wingT = 0; this.release(this.T.out + 2 * this.deal_('greed')); this.say('feast', { n: 1 }); }
          break;
        }
        if (e.bowl !== undefined) {                    // the wrong hole drops out below, the right one leads on
          this.pay('bowl', e.good ? [10, 30, 90][e.bowl] : 4, b, e.x, e.y); this.say('hole', { bowl: e.bowl, good: e.good, x: e.x, y: e.y });
          if (!e.good) back(); else if (e.bowl < 2) { if (e.bowl && this.multi) this.super(); const w = t.L.bowls[e.bowl + 1]; t.ball(w.x + w.r * 0.8, w.y, 0, 40, this.again(b)); } else if (this.multi) this.collect(e.x, e.y); else { back(); this.release(this.T.out + 2 * this.deal_('greed')); this.upT = 5; t.g = -t.g0 * 0.55; this.say('up'); this.super(); }
          break;
        }
        if (this.multi) { this.collect(e.x, e.y); break; }   // it pours, and keeps the ball: MULT is one less
        this.pay('lock', t.L.wheel?.kind === 'bones' ? D.WHEEL[e.pocket] : PAY.lock, b, e.x, e.y); this.lock(e.pocket ?? e.head ?? -1); break;
      }
      case 'short': this.mag++; break;
      case 'drain': if (this.safeT > 0) { this.spat.push({ in: 0.4, i: 0, n: 1, o: this.again(b) }); this.say('safe', { x: b.x }); break; } if (this.has('second') && this.back < 3 && !b.free) { this.back++; this.mag++; this.say('back', { x: b.x }); } break;
    }
  }
  open(s) { this.jawT = Math.max(this.jawT, s); this.table.setJaws(true); }

  // ── the three eyes ──
  // The answer is drawn first and the picture is built to show it.
  eyes(dt) {
    if (!this.spin) {
      if (!this.queue) return;
      this.queue--; const g = this.rng, w = this.weights(), sum = SYM.reduce((a, s) => a + w[s], 0);
      const one = () => { let u = g.next() * sum; for (const s of SYM) if ((u -= w[s]) < 0) return s; return 'ball'; };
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
      if (f === 'skull') { if (this.has('grave')) this.pay('grave', 8, null, ...t0(this, s.n - 1)); if (this.rule?.id === 'hungry' && !s.won) this.lose(0.04); }
    }
    if (s.t < s.end) return;
    this.spin = null; if (s.won) this.matched(s.won); else if (this.has('pair') && new Set(s.f).size === 2) this.pay('pair', 10, null, ...t0(this, 1));
    if (this.has('echo') && !s.echo && this.rng.next() < 1 / 3) { this.queue = Math.min(4, this.queue + 1); this.say('echo'); }
  }
  lose(k) { const v = Math.floor(this.pot * k); if (v) { this.pot -= v; this.say('lose', { v }); } }
  matched(s) {
    this.toward('eyes');
    this.say('match', { s });
    const t = this.table, at = t0(this, 1);
    if (s === 'ball') this.pay('ball', this.has('lball') ? 50 : PAY.ball, null, ...at);
    if (s === 'bolt') this.fall(4);
    if (s === 'eye') this.multi ? this.collect(...at) : this.need > 1 ? this.lock(-1) : this.release(this.T.out >> 1);
    if (s === 'gem') for (const b of [...t.balls]) if (!b.lane && !b.rail) t.ball(b.x, b.y + 0.2, -b.vx + this.rng.wobble(6), b.vy, { ...this.again(b), free: true });
    if (s === 'skull') this.has('salt') ? this.pay('salt', 50, null, ...at) : this.lose(0.5);
    if (s === 'sword') { this.feverT = Math.max(this.feverT, 0) + D.FEVER; this.release(12); this.say('jackpot'); this.super(); }
  }
  fall(n) { for (let i = 0; i < n; i++) this.rain.push({ in: 0.15 + i * 0.16 }); }

  finish() {
    this.table.setJaws(false); this.multi = false; this.phase = 'tally'; this.earned += this.pot; this.best = Math.max(this.best, this.pot);
    const interest = Math.floor(this.bank * (this.has('money') ? 0.15 : D.INTEREST)), tickets = D.TICKETS[this.half ? 'half' : 'full'] + (this.has('stub') ? 2 : 0);
    this.bank += this.pot + interest; this.tickets += tickets; if (this.has('snow')) this.snow++;
    this.tally = { pot: this.pot, interest, tickets, most: this.most, multis: this.multis, top: this.top, due: this.r === D.ROUNDS - 1, ok: this.bank >= this.debt }; this.say('tally', this.tally);
  }
  next() {
    if (this.phase !== 'tally') return this.phase;
    if (this.r < D.ROUNDS - 1) { this.r++; this.phase = 'shop'; this.restock(true); } else if (this.bank >= this.debt) this.settle(); else { this.phase = 'dead'; this.say('dead'); }
    return this.phase;
  }
  settle() {
    this.bank -= this.debt; this.say('paid', { d: this.d }); this.last = !this.endless && this.d === D.VAULTS.length - 1;
    if (this.last) { this.phase = 'free'; this.say('free'); return; }
    this.phase = 'phone'; const g = this.at(4), one = ['balls', 'swords', 'match', 'mult', 'tickets', 'bump', 'greed'];
    this.calls = g.shuffle(Object.keys(D.DEALS).filter(x => one.includes(x) || !this.deals.includes(x))).slice(0, 3);
  }
  deal(id) {
    if (this.phase !== 'phone' || !this.calls.includes(id)) return false;
    if (id === 'tickets') this.tickets += 8; else this.deals.push(id);
    this.d++; this.r = 0; this.goals = {}; this.done = []; this.phase = 'shop'; this.restock(true); return true;
  }
  // past the last door, for as long as you like: every debt four times the one before
  goOn() { if (this.phase !== 'free') return false; this.endless = true; this.phase = 'phone'; this.calls = this.at(4).shuffle(Object.keys(D.DEALS)).slice(0, 3); return true; }
}
