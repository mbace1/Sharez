// THE MAP: every river there is, on one beach ball. Opened from the lobby to choose one, and for three
// seconds between two stops of a World Tour to show the way there. main.js fetches this file once the lobby
// has settled, calls frame() instead of the river's own drawing, and close() gives everything back.
import { makeGlobe, ORDER } from './globe-scene.js?v=25';
import { makePage } from './globe-page.js?v=25';

const HOP = 3.3;                                      // seconds, from one stop of the tour to the next
const HOLD = .45, AGAIN = .3;                         // seconds a direction is held before it steps again, and again after that

export class Chart {
  /** rivers: { id, name, brief, marks } · at: the id it opens on · waters: { id, name } · best(id, water): '' or a time
   *  hop: the id to travel to, and `label` over its name · crew: who is in the boat, and who is in the pool · say(what): a sound */
  constructor({ view, rivers, at, waters, water, best, hop = null, label = '', crew, say = () => {} }) {
    const still = this.still = matchMedia('(prefers-reduced-motion: reduce)').matches, of = id => rivers.find(r => r.id === id);
    this.list = ORDER.filter(o => of(o.id)).map(o => ({ ...of(o.id), no: o.no })); this.ball = ORDER.map(o => this.list.findIndex(l => l.id === o.id));
    this.i = this.at_(at); this.hop = hop && this.at_(hop); this.waters = waters; this.water = water; this.best = best; this.say = say; this.left = HOP; this.late = 0; this.g = null; this.failed = null; this.shown = 0; this.tapped = false; this.zoom = ''; this.to = 0; this.wait = 0;
    const page = this.page = makePage({ stops: this.list, waters, hop: hop && { small: label, big: of(hop).name } });
    this._label(); page.raced(this.list.map(l => waters.some(w => best(l.id, w.id))));
    // a finger across the glass, two fingers apart or together, a tap on a place
    let from = null, swiped = -1e9, apart = 0; const el = page.root, down = new Map(), gap = () => { const [a, b] = down.values(); return Math.hypot(a.x - b.x, a.y - b.y); };
    el.addEventListener('pointerdown', e => { if (e.isPrimary) { down.clear(); apart = 0; } down.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (down.size === 1 && !apart) from = { x: e.clientX, y: e.clientY }; else { from = null; if (down.size === 2) apart = Math.max(40, gap()); } });
    el.addEventListener('pointermove', e => { const f = down.get(e.pointerId); if (!f) return; f.x = e.clientX; f.y = e.clientY; if (!apart || down.size !== 2) return; const d = gap(); if (d > apart * 1.25 || d < apart * .8) { this.zoom = d > apart ? 'in' : 'out'; apart = Math.max(40, d); } });
    el.addEventListener('pointercancel', e => { down.delete(e.pointerId); from = null; });
    el.addEventListener('pointerup', e => { down.delete(e.pointerId); if (apart) swiped = e.timeStamp; if (!from) return; const dx = e.clientX - from.x, dy = e.clientY - from.y; from = null; if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { this.swipe = dx < 0 ? 1 : -1; swiped = e.timeStamp; } });
    // a tap is the click: acting on the finger going up would leave the click to land on the lobby behind
    el.addEventListener('click', e => { if (e.detail && e.timeStamp - swiped < 80) e.stopPropagation(); else if (!e.target.closest('button')) this.tapped = { x: e.clientX, y: e.clientY }; }, true);      // a drag that began on a button is a drag
    const breathe = async k => { page.air(k); await new Promise(r => setTimeout(r)); if (this.closed) throw Error('the map was closed'); };
    makeGlobe(view, { still, crewIds: crew, breathe }).then(g => {
      if (this.closed) return g.dispose(); this.g = g;
      g.go(this._ball(this.i), { snap: true, wide: !hop && !still }); if (!hop && !still) g.state.intro = 1.9; if (hop) g.state.wide = g.state.wideTo = 0; g.tick(0);
    }).catch(e => { if (!this.closed) this.failed = e; });
  }
  at_(id) { return Math.max(0, this.list.findIndex(l => l.id === id)); }
  _ball(i) { return this.ball.indexOf(i); }
  get id() { return this.list[this.i].id; }
  _label() { this.page.stop(this.i, this.waters.map(w => this.best(this.id, w.id)), this.waters.findIndex(w => w.id === this.water)); }
  _go(i, o = {}) { const n = this.list.length; i = (i % n + n) % n; const same = i === this.i; this.i = i; this.g.go(this._ball(i), o); if (!same) { this._label(); this.say('step'); } }
  _step(d) { this._go(this.i + d, { dir: d, ...(this.g.state.intro > 0 ? { wide: 0 } : null) }); }
  // which way a key, a cross or a stick is held, for as long as it was first pushed with the map up
  _held(input, dt, d) {
    const on = (keys, b, s) => keys.some(k => input.down.has(k)) || input.pads.some((p, i) => p && (input.padPrev[i][b] || input.stickX[i] === s)), to = on(['ArrowRight', 'KeyD'], 15, 1) - on(['ArrowLeft', 'KeyA'], 14, -1);
    if (d) { this.to = to === d ? d : 0; this.wait = HOLD; return 0; }
    if (!to || to !== this.to) { this.to = 0; return 0; }
    if ((this.wait -= Math.min(.1, dt)) > 0) return 0; this.wait = AGAIN; return to;
  }
  /** once a picture. dt: seconds since the last one · act: a button that was tapped. What came of it: '' | 'back' | 'pick' | 'done' | 'failed' */
  frame(dt, act, input) {
    if (this.failed) return 'failed';
    const key = (...c) => c.some(x => input.hit.has(x)), pad = b => input.padHit.some(h => h[b]), { swipe = 0, tapped, zoom } = this; this.swipe = 0; this.tapped = false; this.zoom = '';
    if (this.hop !== null) {
      const any = act || swipe || zoom || tapped || input.hit.size && !key('KeyM') || input.padHit.some(h => Object.values(h).some(Boolean));
      if (any) return 'done'; if (!this.g) return (this.late += dt) > 6 ? 'done' : '';      // nobody waits long for a picture of a trip
      if (this.shown === 3) { this.g.go(this._ball(this.hop), { dir: 1 }); this.say('step'); }
      if (this.shown > 3 && (this.left -= dt) <= 0) return 'done';
    } else {
      if (act === 'g:back' || key('Escape', 'Backspace') || pad(1)) return 'back';
      if (act === 'g:go' || key('Enter', 'Space') || pad(0)) return 'pick';
      const w = act.startsWith('g:w-') ? act.slice(4) : key('KeyV') || pad(5) ? this.waters[(this.waters.findIndex(x => x.id === this.water) + 1) % this.waters.length].id : '';
      if (w && w !== this.water) { this.water = w; this._label(); this.say('step'); }
      if (!this.g) return '';
      const s = this.g.state, wide = s.wideTo === 1, d = act === 'g:less' || key('ArrowLeft', 'KeyA') || pad(14) ? -1 : act === 'g:more' || key('ArrowRight', 'KeyD') || pad(15) ? 1 : swipe;
      const more = this._held(input, dt, act || swipe ? 0 : d);
      if (d) this._step(d);
      else if (more) this._go(this.i + more, { dir: more, run: true });
      else if (/^g:\d+$/.test(act)) this._go(+act.slice(2), { wide: 0 });
      else if (act === 'g:world' || pad(3)) this.g.world(!wide);
      else if (zoom === 'out' || key('ArrowUp', 'KeyW') || pad(12)) this.g.world(true);
      else if (zoom === 'in' || key('ArrowDown', 'KeyS') || pad(13)) this.g.world(false);
      else if (tapped) {                              // on a place: go there; on the one you are at: that one
        if (!wide && s.t > .8 && Math.hypot(tapped.x - s.cx, tapped.y - s.cy) < s.cr) return 'pick';
        let hit = -1, near = 60; this.g.spots.forEach((p, k) => { const l = Math.hypot(p.x - tapped.x, p.y - 34 - tapped.y); if (p.on && l < near) { near = l; hit = this.ball[k]; } }); if (hit >= 0) this._go(hit, { wide: 0 });
      }
    }
    this.g.tick(Math.min(.05, dt)); if (dt > .05) for (let left = Math.min(.25, dt) - .05; left > 0; left -= .05) this.g.tick(Math.min(.05, left));      // a slow machine sees fewer pictures of the same journey
    const { spots, state } = this.g; this.page.place(this.ball.map((_, k) => spots[this._ball(k)]), state.wide > .5, !!state.moving && !this.still);
    this.g.render(this.shown > 4 ? dt * 1000 : 0); if (++this.shown === 2) this.page.up();
    return '';
  }
  close() { if (this.closed) return; this.closed = true; this.page.close(); this.g?.dispose(); this.g = null; }
}
