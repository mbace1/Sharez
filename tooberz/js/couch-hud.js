// COUCH HUD — the words over a shared screen: the dark lines between panes, each player's small
// card in their own corner, name tags in every pane they can be seen from, and an arrow at the
// edge for anybody the shared lens had to leave out. Goes with panes.js, and draws nothing in 3D.

const out = { x: 0, y: 0, on: false, depth: 0, side: 0 };
const el = (cls, to) => { const d = document.createElement('div'); d.className = cls; to.appendChild(d); return d; };

export class CouchHud {
  constructor(world) { this.root = document.createElement('div'); this.root.id = 'couch'; world.after(this.root); }
  begin(view, sim, colors) {
    this.root.textContent = ''; this.panes = null; this.tags = new Map(); this.sim = sim; this.colors = colors; this.map = null;
    const n = view.panes?.people.length ?? 0; document.body.classList.toggle('couch', n > 1); document.body.classList.toggle('quarters', n > 2 && view.panes.mode !== 'shared');
  }
  color(id) { return this.colors[this.sim.tubers[id].color % this.colors.length]; }
  update(view, sim, cards) {
    const P = view.panes, on = !!P?.on && !!P.shown; this.root.hidden = !on; if (!on) return;
    const n = P.people.length;
    if (!this.panes) {
      this.panes = P.people.map(() => el('pane', this.root)); this.all = el('pane', this.root);
      this.bars = [el('bar', this.root), el('bar', this.root)];
      if (n === 3 && P.mode !== 'shared') { this.map = document.createElement('canvas'); this.map.className = 'map'; this.root.appendChild(this.map); }
    }
    const split = P.shown.length > 1, k = split ? (P.apart < 1 ? P.shown[0].e.vig : 1) : 0;
    this.panes.forEach((d, i) => { const r = P.rects[i]; d.hidden = !split; d.style.cssText = `left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px;--me:${this.color(P.people[i])};--k:${k}`; });
    this.all.hidden = split; this.all.style.cssText = `left:0;top:0;width:${P.W}px;height:${P.H}px`;
    const wide = P.rects[0].w < P.W, tall = P.rects[0].h < P.H;
    this.bars[0].style.cssText = `display:${split && wide ? '' : 'none'};left:${P.W / 2 - 2}px;top:0;width:4px;height:100%;opacity:${k}`;
    this.bars[1].style.cssText = `display:${split && tall ? '' : 'none'};top:${P.H / 2 - 2}px;left:0;height:4px;width:100%;opacity:${k}`;
    // the card sits at the foot of your own pane, and along the bottom while everybody shares one
    P.people.forEach((id, i) => { const r = P.rects[i], c = cards(id); if (!c) return; const y = split ? P.H - r.y - r.h : 0, x = split || n < 3 && wide ? r.x : P.W / n * i; c.style.left = (!split && n === 2 && i ? P.W - c.offsetWidth - 20 : x) + 10 + 'px'; c.style.bottom = y + 10 + 'px'; });
    this.seen = new Set();
    if (split) P.shown.forEach((s, i) => { for (const id of P.people) if (id !== s.e.mine) this._tag(P, i, id, this.panes[i]); });
    else for (const id of P.people) this._tag(P, 0, id, this.all, true);
    for (const [key, d] of this.tags) if (!this.seen.has(key)) d.hidden = true;
    if (this.map) { this.map.hidden = !split; if (split) this._map(P, sim); }
  }
  _tag(P, pane, id, host, arrow) {
    const t = this.sim.tubers[id], p = t.rider.translation(), key = host === this.all ? 'a' + id : pane + ':' + id; if (t.finished && arrow) return;
    let d = this.tags.get(key); if (!d) { d = el('tag', host); d.style.background = this.color(id); this.tags.set(key, d); }
    const r = P.shown[pane].r; P.project(pane, p.x, p.y + 1.15, p.z, out);
    // on your own lens there is no body to hang a name on: it has been taken out of the way
    const lost = !!arrow && !out.on; d.hidden = !arrow && (!out.on || out.depth < 3.4); this.seen.add(key);
    d.classList.toggle('lost', lost); d.classList.toggle('far', !lost && out.depth > 22);
    if (!lost) { d.textContent = t.name + (out.depth > 30 ? ' ' + Math.round(out.depth) + ' m' : ''); d.style.left = out.x + 'px'; d.style.top = Math.max(24, out.y) + 'px'; return; }
    // left out: say who, which way, and how far
    const back = out.depth < 1, x = back ? r.w / 2 + Math.max(-1, Math.min(1, out.side / 6)) * r.w * .3 : out.x, y = back ? r.h - 96 : out.y;
    d.textContent = (back ? '▼ ' : x < r.w / 2 ? '◀ ' : '▶ ') + t.name + ' ' + Math.round(Math.hypot(out.side, out.depth)) + ' m';
    d.style.left = Math.max(58, Math.min(r.w - 58, x)) + 'px'; d.style.top = Math.max(110, Math.min(r.h - 96, y)) + 'px';
  }
  // three players: the quarter nobody sits in shows the whole river and who is where on it
  _map(P, sim) {
    const c = this.map, R = sim.river, w = P.W / 2, h = P.H / 2, q = Math.min(2, devicePixelRatio || 1), L = R.LENGTH;
    if (c.width !== Math.round(w * q)) { c.width = Math.round(w * q); c.height = Math.round(h * q); c.style.cssText = `left:${w}px;top:${h}px;width:${w}px;height:${h}px`; }
    const g = c.getContext('2d'); g.setTransform(q, 0, 0, q, 0, 0); g.fillStyle = '#1b2740'; g.fillRect(0, 0, w, h);
    let lo = 1e9, hi = -1e9; for (let s = 0; s <= L; s += 4) { lo = Math.min(lo, R.cx(s)); hi = Math.max(hi, R.cx(s)); }
    const X = s => 26 + s / L * (w - 52), Y = s => h * .5 + ((R.cx(s) - lo) / (hi - lo || 1) - .5) * h * .3, font = (k, b = 800) => `${b} ${k}px ui-rounded,"Arial Rounded MT Bold",system-ui,sans-serif`;
    g.lineCap = g.lineJoin = 'round';
    for (const [width, col] of [[17, '#0d1526'], [11, '#2f9fc4']]) { g.beginPath(); for (let s = 0; s <= L; s += 4) g.lineTo(X(s), Y(s)); g.lineWidth = width; g.strokeStyle = col; g.stroke(); }
    g.textAlign = 'center'; g.fillStyle = '#ffd23f'; for (const [s] of R.DROPS) { g.beginPath(); g.moveTo(X(s), Y(s) - 7); g.lineTo(X(s) + 5, Y(s)); g.lineTo(X(s), Y(s) + 7); g.lineTo(X(s) - 5, Y(s)); g.fill(); }
    g.font = font(10, 700); g.fillStyle = '#a9bbdb'; R.NAMES.forEach(([s, name], i) => g.fillText(name, Math.max(52, Math.min(w - 52, X(s))), Y(s) + (i % 2 ? -46 : 56)));
    const T = [...sim.tubers].sort((a, b) => a.bot === b.bot ? a.s - b.s : a.bot ? -1 : 1);
    let k = 0; for (const t of T) { const s = Math.max(0, Math.min(L, t.finished ? L : t.s)), r = t.bot ? 5 : 11; g.beginPath(); g.arc(X(s), Y(s), r, 0, 7); g.fillStyle = this.color(t.id); g.fill(); g.lineWidth = t.bot ? 1.5 : 3; g.strokeStyle = '#fff'; g.stroke(); if (!t.bot) { g.fillStyle = '#fff'; g.font = font(14); g.fillText(t.name, X(s), Y(s) + (k++ % 2 ? 26 : -17)); } }
  }
  /** a word off the river, in every pane that can see it */
  spots(view, x, y, z) {
    const P = view.panes; if (!P?.on || !P.shown || !this.panes) return null; const a = [];
    P.shown.forEach((s, i) => { P.project(i, x, y, z, out); if (out.on && out.depth < 45) a.push({ x: out.x, y: out.y, host: P.shown.length > 1 ? this.panes[i] : this.all }); });
    return a;
  }
}
