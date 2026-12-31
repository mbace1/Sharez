// COUCH HUD — the words over a shared screen, all of them big enough to read from a sofa: each
// player's card in their own corner, name tags just over the heads, a mark over the pane's own
// player, the next drop in the last 25 metres, and an arrow for anybody the one lens left out.
// Goes with panes.js. A colour here always belongs to the person, never to the tube they sit in.

import { shouts } from './shouts.js?v=58';
import { urgent, idle, bankWord, inDanger, toArch } from './words.js?v=58';

const out = { x: 0, y: 0, on: false, depth: 0, side: 0 };
const el = (cls, to) => { const d = document.createElement('div'); d.className = cls; to.appendChild(d); return d; };

// what fits on a card half a phone wide
export const SHORT = { plunger: 'Plunger', sling: 'Sling', balloon: 'Balloon', squirt: 'Squirt', mine: 'Mine', noodle: 'Noodle', horn: 'Horn', bubble: 'Bubble', homing: 'Duck', fizz: 'Rocket', brolly: 'Brolly', bun: 'Bun', whisk: 'Whisk', anvil: 'Anvil', plug: 'Plug', beach: 'Big Ball' };
const WARN = 25, NEAR = 6;
const up = { x: 0, y: 0, z: 0 };
const crown = (t, S) => { const o = S?.pose(t); if (o?.k > .01) { up.x = o.hx + 1.2 * o.ux; up.y = o.hy + 1.2 * o.uy + .2; up.z = o.hz + 1.2 * o.uz; return up; } const q = t.rider.rotation(), p = t.rider.translation(); up.x = p.x + 2 * (q.x * q.y - q.w * q.z); up.y = p.y + 1 - 2 * (q.x * q.x + q.z * q.z); up.z = p.z + 2 * (q.y * q.z + q.w * q.x); return up; };

export class CouchHud {
  constructor(world) { this.root = document.createElement('div'); this.root.id = 'couch'; world.after(this.root); }
  begin(view, sim, colors) {
    this.root.textContent = ''; this.panes = null; this.tags = new Map(); this.sim = sim; this.colors = colors;
    const n = view.panes?.people.length ?? 0, c = document.body.classList; c.toggle('couch', n > 1); c.toggle('quarters', n > 2 && view.panes.mode !== 'shared');
    const s = document.getElementById('hud').style; s.left = s.top = s.bottom = '';
    for (const d of document.querySelectorAll('#cards .card')) { d.style.left = d.style.top = d.style.bottom = d.style.maxWidth = ''; d.classList.remove('right', 'small', 'tight'); }
    document.body.style.removeProperty('--under');
  }
  color(id) { return this.colors[this.sim.tubers[id].color % this.colors.length]; }
  /** the one thing a player has to know right now */
  word(t) { return t.out ? bankWord(this.sim, t) : t.finished ? 'HOME!' : t.bubbleT > 0 ? 'BUBBLED!' : urgent(this.sim, t, true) || (this.sim.pieces?.swings?.word(t) ? t.rope ? t.rope.th > .5 ? 'LET GO!' : 'HOLD ON!' : 'ROPE!' : '') || this.sim.pieces?.party?.word(t) || (t.grip ? (this.sim.scuffle?.card(t) ?? (t.grip.brace >= .24 ? 'LET GO!' : 'PADDLE!')) : t.grippedBy ? (t.hopCool > 0 ? 'HANG ON!' : 'HOP!') : !t.seated ? 'SWIM!' : t.climbT > 0 ? 'CLIMB!' : this.sim.scuffle?.ready(t) ? 'TIPPY!' : t.dizzyT > 0 ? 'DIZZY!' : '') || idle(this.sim, t); }
  update(view, sim, cards, strip) {
    const P = view.panes, on = !!P?.on && !!P.shown, n = P?.people.length ?? 0; this.root.hidden = !on; if (n < 2) return;
    if (!this.panes) {
      this.panes = P.people.map(() => el('pane', this.root)); this.all = el('pane', this.root); this.third = el('pane', this.root);
      this.bars = [el('bar', this.root), el('bar', this.root)]; this.drops = P.people.map((_, i) => el('drop', this.panes[i])); this.drop = el('drop', this.all);
    }
    // the card sits at the foot of your own pane, and along the bottom while everybody shares one picture:
    // the one lens, the countdown, the podium
    const split = on && P.shown.length > 1, half = P.rects[0].w < P.W;
    const touch = document.body.classList.contains('touch'); if (touch) this._glass(P, cards, split, sim); else
    P.people.forEach((id, i) => {
      const r = P.rects[i], c = cards(id); if (!c) return; const right = !split && n === 2 && i === 1;
      c.style.setProperty('--me', this.color(id)); c.classList.toggle('right', right);
      c.style.left = (right ? P.W - c.offsetWidth - 24 : split || n < 3 && half ? r.x : P.W / n * i) + 12 + 'px'; c.style.bottom = (split ? P.H - r.y - r.h : 0) + 12 + 'px';
    });
    // one clock for everybody. With three players it lives in the quarter nobody sits in,
    // at the foot of it, or at its top when the foot belongs to a thumb.
    const q = split && P.corner; strip.style.left = q ? q.x + q.w / 2 + 'px' : ''; strip.style.top = q ? touch ? q.y + 14 + 'px' : 'auto' : ''; strip.style.bottom = q && !touch ? '14px' : '';
    if (!on) return;
    const k = split ? (P.apart < 1 ? P.shown[0].e.vig : 1) : 0;
    const box = (d, r) => { d.style.left = r.x + 'px'; d.style.top = r.y + 'px'; d.style.width = r.w + 'px'; d.style.height = r.h + 'px'; };
    this.panes.forEach((d, i) => { box(d, P.rects[i]); d.hidden = !split; d.style.setProperty('--me', this.color(P.people[i])); d.style.setProperty('--k', k); });
    this.third.hidden = !q; if (q) box(this.third, P.corner);
    this.all.hidden = split; box(this.all, { x: 0, y: 0, w: P.W, h: P.H });
    const wide = P.rects[0].w < P.W, tall = P.rects[0].h < P.H;
    this.bars[0].style.cssText = `display:${split && wide ? '' : 'none'};left:${P.W / 2 - 3}px;top:0;width:6px;height:100%;opacity:${k}`;
    this.bars[1].style.cssText = `display:${split && tall ? '' : 'none'};top:${P.H / 2 - 3}px;left:0;height:6px;width:100%;opacity:${k}`;
    const T = sim.tubers;
    if (split) this.drops.forEach((d, i) => this._warn(d, sim, [T[P.shown[i].e.mine]])); else this._warn(this.drop, sim, P.people.map(i => T[i]));
    this.seen = new Set();
    if (split) P.shown.forEach((s, i) => { this.set = []; const host = s.spare ? this.third : this.panes[i]; if (!s.spare) { this._mark(P, i, s.e.mine, host); this._tippy(P, i, [s.e.mine], host); } this._last(P, i, host); for (const id of P.people) if (id !== s.e.mine) this._tag(P, i, id, host); this._apart(P.shown[i].r, s.spare ? null : this.drops[i]); });
    else { this.set = []; for (const id of P.people) this._tag(P, 0, id, this.all, true); this._last(P, 0, this.all); this._tippy(P, 0, P.people, this.all); this._apart(P.shown[0].r, this.drop); }
    for (const [key, d] of this.tags) if (!this.seen.has(key)) d.hidden = true;
  }
  // On glass the bottom belongs to the thumbs: cards go up under the way home, in columns that hold
  // still whatever is written in them, and the drop warning goes under the cards.
  // The countdown and the podium have something in the middle to look at: one row then, over the
  // number, and under the winners once the buttons have gone.
  _glass(P, cards, split, sim) {
    const n = P.people.length, home = document.querySelector('.arcade-home')?.getBoundingClientRect(), top = Math.max(home ? home.bottom : 0, 58) + 8;
    const over = sim.phase === 'done', one = over || sim.phase === 'count' || sim.time < .9;      // GO! is still up
    // u is --u in style.css, the size of the words
    const u = Math.max(15, Math.min(P.H * .0334, P.W * .026, 54)), cols = split || one || P.W >= Math.max(700, n * 10 * u) ? n : 2, small = !split && P.W / cols < 125, pad = small ? 4 : 10, high = []; let under = 0;
    P.people.forEach((id, i) => { const c = cards(id), row = split ? 0 : i / cols | 0; if (!c) return; c.classList.toggle('small', small); c.classList.toggle('tight', (split ? P.rects[i].w : P.W / cols) < 15 * u); high[row] = Math.max(high[row] || 0, c.offsetHeight); });
    P.people.forEach((id, i) => {
      const c = cards(id); if (!c) return; const r = P.rects[i], w = split ? r.w : P.W / cols, x = split ? r.x : i % cols * w, row = split ? 0 : i / cols | 0, h = high[row];
      c.style.setProperty('--me', this.color(id)); c.classList.remove('right'); c.style.maxWidth = w - 2 * pad + 'px'; c.style.left = x + pad + 'px';
      if (over) { c.style.top = 'auto'; c.style.bottom = '12px'; return; }
      c.style.bottom = 'auto';
      const y = split && r.y > 0 ? 12 : top; const at = y + (row ? high[0] * 1.9 + 8 : 0); c.style.top = (split ? r.y : 0) + at + 'px';      // never more than two rows
      under = Math.max(under, at + h * 1.9);
    });
    document.body.style.setProperty('--under', Math.round(under) + 'px');
  }
  _warn(d, sim, men) {
    // the arch that takes the last one matters more than a drop, to whoever is last and to nobody else
    const bad = men.find(t => inDanger(sim, t)); d.classList.toggle('last', !!bad);
    if (bad) { d.hidden = false; const m = toArch(sim, bad), text = (men.length > 1 ? bad.name + ' IS LAST' : 'YOU ARE LAST') + (m ? ' ' + m : '!'); if (d.textContent !== text) d.textContent = text; d.classList.toggle('now', m < 15); return; }
    let best = null; for (const t of men) if (!t.finished) for (const [s, h] of sim.river.DROPS) { const m = s - t.s; if (m > 0 && m <= WARN && (!best || m < best.m)) best = { m, h }; }
    d.hidden = !best; if (!best) return;
    const text = (best.h >= 3 ? 'BIG DROP ' : 'DROP ') + Math.ceil(best.m); if (d.textContent !== text) d.textContent = text; d.classList.toggle('now', best.m < 9);
  }
  _get(key, cls, host, id) { let d = this.tags.get(key); if (!d) { d = el(cls, host); d.style.setProperty('--me', this.color(id)); d.style.background = cls === 'tag' ? this.color(id) : ''; this.tags.set(key, d); } this.seen.add(key); return d; }
  // LAST! over whoever the next arch would take, for everybody to see
  _last(P, pane, host) {
    const t = this.sim.last && this.sim.tubers[this.sim.last.danger]; if (!t || !inDanger(this.sim, t) || P.shown[pane].e.drawn?.[t.id] === false) return;
    const c = crown(t, this.sim.scuffle); P.project(pane, c.x, c.y + .1, c.z, out); if (!out.on || out.depth < 1) return;
    const d = this._get(pane + 'last', 'wob last', host, t.id); d.textContent = 'LAST!'; d.hidden = false; this.set.push({ d, x: out.x, y: out.y, z: -3 });
  }
  // over the pane's own player: an arrowhead in their colour
  _mark(P, pane, id, host) {
    const t = this.sim.tubers[id], d = this._get(pane + 'me' + id, 'mine', host, id), c = crown(t, this.sim.scuffle); P.project(pane, c.x, c.y + .3, c.z, out); d.hidden = !out.on || t.finished;
    if (!d.hidden) this.set.push({ d, x: out.x, y: out.y, z: -1 });
  }
  // TIPPY! over whoever a shove would put in, for as long as it would: the two nearest to whoever this
  // lens belongs to (themselves first), bots and people alike
  _tippy(P, pane, mine, host) {
    const S = this.sim.scuffle, T = this.sim.tubers; if (!S || this.sim.phase !== 'run') return;
    const far = t => { const p = t.rider.translation(); let d = 99; for (const i of mine) { const m = T[i]; if (!m || m.finished) continue; const q = m.rider.translation(); d = Math.min(d, Math.hypot(p.x - q.x, p.z - q.z)); } return d; };
    let first = null; for (const { t } of T.filter(t => S.ready(t)).map(t => ({ t, d: far(t) })).filter(o => o.d < NEAR).sort((a, b) => a.d - b.d)) {
      // somebody sat on the lens is not drawn, and gets no word either
      if (P.shown[pane].e.drawn?.[t.id] === false) continue;
      const c = crown(t, S); P.project(pane, c.x, c.y + .1, c.z, out);
      if (!out.on || out.depth < 1) { const b = t.rider.translation(); P.project(pane, b.x, b.y + .6, b.z, out); if (!out.on || out.depth < 1) continue; }      // the head hangs out of the picture: over the body, then
      const d = this._get(pane + 'wob' + t.id, 'wob', host, t.id); d.textContent = shouts.hold(t.id, 'tippy', t.tippyAt); d.hidden = false; const w = d.offsetWidth, h = d.offsetHeight;
      if (first && Math.abs(first.x - out.x) < w && Math.abs(first.y - out.y) < h * 1.6) { d.hidden = true; continue; }       // two on one spot are one word
      this.set.push({ d, x: out.x, y: out.y, z: first ? -1.5 : -2 }); if (first) break; first = { x: out.x, y: out.y };
    }
  }
  _tag(P, pane, id, host, arrow) {
    const t = this.sim.tubers[id], r = P.shown[pane].r, c = crown(t, this.sim.scuffle); if (t.finished && !t.out && arrow) return;
    P.project(pane, c.x, c.y + (t.rim ? 1 : .2), c.z, out);
    // on your own lens there is no body to hang a name on: it has been taken out of the way
    const d = this._get((arrow ? 'a' : pane + ':') + id, 'tag', host, id), lost = !!arrow && !out.on; d.hidden = !arrow && (!out.on || out.depth < 2.6); if (d.hidden) return;
    d.classList.toggle('lost', lost);
    if (!lost) { d.textContent = t.name + (out.depth > 30 ? ' ' + Math.round(out.depth) + ' m' : ''); this.set.push({ d, x: out.x, y: out.y, z: out.depth }); return; }
    // left out: say who, which way, and how far
    const back = out.depth < 1, x = back ? r.w / 2 + Math.max(-1, Math.min(1, out.side / 6)) * r.w * .3 : out.x, y = back ? r.h - 120 : out.y;
    d.textContent = (back ? '▼ ' : x < r.w / 2 ? '◀ ' : '▶ ') + t.name + ' ' + Math.round(Math.hypot(out.side, out.depth)) + ' m';
    d.style.left = Math.max(80, Math.min(r.w - 80, x)) + 'px'; d.style.top = Math.max(110, Math.min(r.h - 120, y)) + 'px';
  }
  // the nearest keeps its place; one that would cover it goes up over it
  _apart(r, drop) {
    const done = drop && !drop.hidden ? [{ x: r.w / 2, y: drop.offsetTop + drop.offsetHeight, w: drop.offsetWidth, h: drop.offsetHeight }] : [];     // nothing covers the drop
    for (const o of this.set.sort((a, b) => a.z - b.z)) {
      const w = o.w = o.d.offsetWidth, h = o.h = o.d.offsetHeight; o.x = Math.max(w / 2 + 8, Math.min(r.w - w / 2 - 8, o.x)); o.y = Math.max(h + 50, o.y);
      for (let k = 0; k < 4; k++) { const hit = done.find(q => Math.abs(q.x - o.x) < (q.w + w) / 2 + 3 && o.y > q.y - q.h - 3 && o.y - h < q.y + 3); if (!hit) break; if (hit.y - hit.h - 4 - h > 44) o.y = hit.y - hit.h - 4; else o.x = hit.x + (o.x < hit.x ? -1 : 1) * ((hit.w + w) / 2 + 4); }
      // no room left for somebody that far off: better no name than half of one
      if (o.z > 20 && (o.x < w / 2 || o.x > r.w - w / 2 || done.some(q => Math.abs(q.x - o.x) < (q.w + w) / 2 && o.y > q.y - q.h && o.y - h < q.y))) { o.d.hidden = true; continue; }
      o.d.style.left = o.x + 'px'; o.d.style.top = o.y + 'px'; done.push(o);
    }
  }
  /** a word off the river, in every pane that can see it */
  spots(view, x, y, z) {
    const P = view.panes; if (!P?.on || !P.shown || !this.panes) return null; const a = [];
    P.shown.forEach((s, i) => { P.project(i, x, y, z, out); if (!out.on || out.depth >= 45) return; const host = P.shown.length < 2 ? this.all : s.spare ? this.third : this.panes[i]; let up = out.y;
      for (const d of host.querySelectorAll('.wob:not([hidden])')) { const wx = parseFloat(d.style.left), wy = parseFloat(d.style.top); if (Math.abs(wx - out.x) < 110 && up > wy - d.offsetHeight - 14 && up < wy + 14) up = Math.max(20, wy - d.offsetHeight - 14); }      // over a standing TIPPY!, never on it
      a.push({ x: out.x, y: up, host }); });
    return a;
  }
}
