// THE MENUS: title, what to play, who you are, where you go. One thing to choose at a time, always in front
// of the ball, and back is always one step back. Pressing the big button over and over gets you into a race.
//
// main.js owns the couch (who sits where, which river, how fast) and hands it over as `host`; this file
// decides what a press means at each step and what the ball is doing meanwhile. It never starts a race
// itself: frame() says 'go', and main.js has the wipe closed before anything is torn down.
//
//   title → game → who → where → go         help lies over game
import { makePage, GAMES } from './front-page.js?v=58';

const HOLD = .45, AGAIN = .3;                         // seconds a direction is held before it steps again, and again after that
const GONE = 1.5;                                     // a pad may drop out for a moment and still have its seat
const CHEER = .55;                                    // everybody is ready: long enough to see them be glad about it
const ROWS = [[0], [1], [2], [3, 4], [5, 6]];         // how the games lie on the page
const LOOKS_AT = { classic: null, last: 'flooded-town', daily: 'classic', cup: null };      // the river the ball shows for each; the tour is all of them
const HEADS = { title: '', game: '', who: 'Who are you?', where: '', go: '', help: '' };

export class Front {
  /** host: see `couch` in main.js · step: where to begin */
  constructor({ input, host, step = 'title' }) {
    this.input = input; this.host = host; this.step = ''; this.ball = null; this.Ball = null; this.sel = Math.max(0, GAMES.findIndex(g => g.id === host.type)); this.ready = new Set(); this.away = new Map(); this.cheer = 0; this.lead = null; this.to = 0; this.wait = 0; this.clock = 0; this.leaving = 0; this.dirty = true;
    this.rivers = host.rivers; this.page = makePage({ rivers: this.rivers, waters: host.waters });
    this._fingers(); this.go(step);
  }
  get i() { return Math.max(0, this.rivers.findIndex(r => r.id === this.host.river)); }
  get g() { return this.ball?.g || null; }
  get game() { return GAMES[this.sel].id; }

  // ── the ball ──────────────────────────────────────────────────────────────
  /** the ball is on its way (main.js fetches globe.js and says so), or there will be none */
  hang(Ball, view) {
    this.Ball = Ball; this.order = this.rivers.map(r => Ball.of(r.id));
    this.ball = new Ball(view, { cast: this.host.cast(), ready: g => { this._aim({ snap: true }); g.state.wide = g.state.wideTo; } });
  }
  drop() { this.ball?.close(); this.ball = null; this.page.flat(true); }
  // where it looks, for the step we are at
  _aim(o = {}) {
    const { g, host } = this; if (!g) return; const open = host.open(this.step === 'game' || this.step === 'help' ? this.game : host.type), type = this.step === 'game' || this.step === 'help' ? this.game : host.type;
    const at = id => this.Ball.of(id || host.river);
    if (this.step === 'title') g.go(at(), { ...o, wide: 1 });
    else if (this.step === 'game' || this.step === 'help') { if (type in LOOKS_AT) g.go(at(LOOKS_AT[type]), { ...o, wide: 0 }); else g.go(at(type === 'tour' ? host.route()[0] : null), { ...o, wide: 1 }); }
    else if (this.step === 'who') g.go(at(), { ...o, wide: 1 });
    else if (this.step === 'where') g.go(at(open ? null : host.route()[0]), { ...o, wide: type === 'tour' ? 1 : 0 });
    this._cast(o);
  }
  _cast(o = {}) { this.g?.seat({ help: 'game', go: 'where' }[this.step] || this.step, { ...o, cast: this.host.cast(), sure: this.host.seats.map(d => this.ready.has(d)) }); }

  // ── steps ─────────────────────────────────────────────────────────────────
  go(step) {
    this.step = step; this.cheer = 0; this.dirty = true; if (step !== 'where') this.ready.clear();
    this.page.step(step); this.page.head(HEADS[step]); this._aim(); if (step === 'where') this.host.fetch();
  }
  _to(step, sound = 'join') { this.host.say(sound); this.go(step); }
  _sit(d) { if (this.host.sit(d)) { this.host.say('join'); this.dirty = true; this._cast(); return true; } return false; }

  _draw() {
    this.dirty = false; const { host, page, step, input } = this, touch = input.touch.seen && !input.pads.some(Boolean);
    page.fresh(!!host.fresh); if (step === 'game' || step === 'help') page.game(this.sel);
    if (step === 'who') {
      const worn = host.cast(), seats = host.seats.map((d, i) => ({ crew: worn[i], ready: this.ready.has(d), keys: input.keys(d) })), all = seats.length > 0 && seats.every(s => s.ready);
      page.tube(host.tube);
      page.who({ seats, open: host.room - seats.length, join: touch ? 'Another pad or keyboard: press to join' : 'Press <b>SPACE</b>, <b>ENTER</b> or <b>A</b> to join', bots: host.hasBots ? host.bots : null, go: all ? 'Here we go!' : seats.length ? "I'm ready" : 'Join in' });
    }
    if (step === 'where') {
      page.tally(host.open() ? host.tally?.() || '' : '');
      const open = host.open(), r = this.rivers[this.i], w = host.waters.findIndex(x => x.id === host.water);
      page.where({ pick: open, i: this.i, route: host.type === 'tour' ? host.route() : null, medals: open ? this.rivers.map(x => host.finest(x.id)) : [], here: open ? host.waters.map(y => host.medal(r.id, y.id)) : [], raced: this.rivers.map(x => host.waters.some(y => host.best(x.id, y.id))), water: w, go: open ? 'GO!' : host.type === 'tour' ? 'Start the tour' : host.type === 'cup' ? 'Start the night' : 'GO!',
        ...(open ? { name: r.name, brief: host.type === 'last' ? 'An arch for all but one of you. Last to each is out, and throws things from the bank.' : r.brief, marks: r.marks, best: host.waters.map(x => host.best(r.id, x.id)) } : { ...host.trip(), best: host.type === 'tour' ? host.waters.map(() => '') : null }) });
    }
    page.keys({ game: '<b>↑ ↓</b> choose · <b>SPACE</b> / <b>A</b> pick · <b>O</b> options · <b>B</b> / <b>Y</b> badges', who: '<b>← →</b> who you are · <b>SPACE</b> / <b>ENTER</b> / <b>A</b> ready · <b>B</b> CPU riders · <b>T</b> / <b>RB</b> tube', where: (host.open() ? '<b>← →</b> river · ' : '') + (host.type === 'daily' || host.type === 'cup' ? '' : '<b>↑ ↓</b> water · ') + '<b>G</b> / <b>Y</b> whole ball · <b>SPACE</b> / <b>A</b> go' }[step] || '');
  }

  // ── what was pressed ──────────────────────────────────────────────────────
  /** the hands that pressed the big button in this picture; a click is the hand it came from */
  _press(act) {
    const { input } = this, list = input.devices().filter(d => d !== 'touch' && (input.pressed(d, 'join') || d.startsWith('pad') && input.pressed(d, 'pause')));
    if (act) { const d = this._hand(), { seats } = this.host; list.push(seats.includes(d) || !seats.length ? d : seats.find(s => !this.ready.has(s)) || seats[0]); } return list;
  }
  // a finger is somebody of its own; a mouse belongs to whoever is at the keyboard, or to the first one there is
  _hand() { const { seats } = this.host, d = this.input.clicked === 'touch' ? 'touch' : 'kb1'; return d === 'touch' || seats.includes(d) || !seats.length ? d : seats.find(s => s.startsWith('kb')) || seats[0]; }
  // which way a key, a cross or a stick is held, for as long as it was first pushed
  _held(dt, d) {
    const { input } = this, on = (keys, b, s) => keys.some(k => input.down.has(k)) || input.pads.some((p, i) => p && (input.padPrev[i][b] || input.stickX[i] === s)), to = on(['ArrowRight', 'KeyD'], 15, 1) - on(['ArrowLeft', 'KeyA'], 14, -1);
    if (d) { this.to = to === d ? d : 0; this.wait = HOLD; return 0; }
    if (!to || to !== this.to) { this.to = 0; return 0; }
    if ((this.wait -= Math.min(.1, dt)) > 0) return 0; this.wait = AGAIN; return to;
  }
  /** once a picture. act: a button that was tapped. What came of it: '' | 'go' (once) | 'failed' (the ball did not make it) */
  frame(dt, act, live = true) {
    const { input, host, page, step } = this, key = (...c) => c.some(k => input.hit.has(k)), pad = b => input.padHit.some(h => h[b]); let did = ''; this.clock += dt;
    if (this.ball?.failed) { console.warn('Tooberz has no ball today:', this.ball.failed); this.drop(); did = 'failed'; }
    const swipe = this.swipe, tapped = this.tapped, zoom = this.zoom; this.swipe = 0; this.tapped = null; this.zoom = '';
    if (live) {
      const back = act === 'f:back' || key('Escape'), press = this._press(act === 'f:go' || act === 'f:on');
      if (step === 'title') {
        const any = act || pad(9) || [0, 1, 2, 3, 12, 13].some(pad) || [...input.hit].some(k => !/^(Shift|Control|Alt|Meta|Escape|F\d|Tab|KeyM)/.test(k)); if (any) { this.lead = press[0] || (key('Enter', 'ArrowUp', 'ArrowDown') ? 'kb2' : null); this._to('game'); }
      } else if ((step === 'game' || step === 'help') && (act === 'f:learn' || key('KeyL') || pad(2))) { const d = act ? this._hand() : key('KeyL') ? 'kb1' : 'pad' + input.padHit.findIndex(h => h[2]); this.step = 'go'; host.learn(d); return '';
      } else if (step === 'help') { if (act || back || press.length || key('Backspace') || pad(1)) { this._race(); this._to('game', 'plop'); } }
      else if (step === 'game') this._game(act, press, back || key('Backspace') || pad(1));
      else if (step === 'who') this._who(dt, act, press, back);
      else if (step === 'where') did = this._where(dt, act, press, back || key('Backspace') || pad(1), { swipe, tapped, zoom }) || did;
      this._gone(dt);
    }
    if (this.dirty) this._draw();
    const { g } = this; if (g) { this.ball.frame(dt); if (this.ball.shown === 2) page.flat(false); if (this.ball) page.place(g, this.order, g.state.wide > .5); }
    return did;
  }
  // a pad that is not there any more cannot say it is ready, and nobody could say it for them: after a moment the seat is free again
  _gone(dt) {
    const { host, input, away } = this; if (this.step === 'title' || this.step === 'go') return;
    for (const d of host.seats.filter(d => d.startsWith('pad'))) {
      if (input.pads[+d.slice(3)]) { away.delete(d); continue; }
      const t = (away.get(d) || 0) + Math.min(.1, dt); if (t < GONE) { away.set(d, t); continue; }
      away.delete(d); this.ready.delete(d); host.leave(d); this.dirty = true;
      if (this.step === 'where' && !host.seats.length) this._to('who', 'plop'); else { host.say('plop'); this._cast(); }
    }
  }
  // the help and the options are read once: the big button is on a race again afterwards
  _race() { this.sel = Math.max(0, GAMES.findIndex(g => g.id === this.host.type)); this.dirty = true; }
  _card(album) { this.page.card(album); this._to('help', 'plop'); }
  _game(act, press, back) {
    const { input } = this; if (back) return this._to('title', 'plop');
    if (act === 'f:badges' || input.hit.has('KeyB') || input.padHit.some(h => h[3])) return this._card(true);
    let sel = this.sel; const row = ROWS.findIndex(r => r.includes(sel)), col = ROWS[row].indexOf(sel), up = input.navStep(), side = input.devices().reduce((s, d) => s || (d === 'touch' ? 0 : input.sideStep(d)), 0);
    if (up) { const r = ROWS[(row + up + ROWS.length) % ROWS.length]; sel = r[Math.min(col, r.length - 1)]; }
    if (side) sel = ROWS[row][Math.max(0, Math.min(ROWS[row].length - 1, col + side))];
    if (this.over !== undefined) { sel = this.over; this.over = undefined; }
    const hit = act.startsWith('f:g-') ? GAMES.findIndex(g => g.id === act.slice(4)) : -1; if (hit >= 0) sel = hit;
    if (sel !== this.sel) { this.sel = sel; this.dirty = true; if (hit < 0) this.host.say('plop'); if (this.host.plays(this.game)) this._aim(); }
    if (hit < 0 && !press.length) return;
    if (this.game === 'options') { this._race(); return this.host.options(); }
    if (this.game === 'help') return this._card(false);
    this.host.type = this.game; if (!this.host.seats.length) this.host.sit(hit >= 0 ? this._hand() : press[0]); this._to('who');
  }
  _who(dt, act, press, back) {
    const { input, host, ready } = this, seats = host.seats.slice();
    // back: first you are not ready any more, then you are not in, and the first of you takes everybody a step back
    for (const d of seats) if (input.pressed(d, 'back') || back && d === seats[0]) {
      if (ready.delete(d)) { host.say('plop'); this.dirty = true; } else if (d !== seats[0]) { host.leave(d); host.say('plop'); this.dirty = true; } else return this._to('game', 'plop');
      this._cast(); return;
    }
    if (back || !seats.length && (input.hit.has('Backspace') || input.padHit.some(h => h[1]))) return this._to('game', 'plop');
    const near = act.startsWith('f:c-') ? +act.slice(4) : -1;
    if (near >= 0) {                                    // tapped somebody: that is who you are; tapped yourself: ready
      let d = this._hand(); if (!host.seats.includes(d) && !this._sit(d)) d = host.seats[0]; const i = host.seats.indexOf(d), worn = host.cast();
      if (worn[i] === near) { if (seats.includes(d)) press.push(d); } else if (!host.seats.some((_, k) => worn[k] === near)) { ready.delete(d); host.pick(i, near); host.say('join'); this.dirty = true; this._cast(); }
    }
    for (const d of press) { if (!host.seats.includes(d)) { this._sit(d); continue; } if (seats.includes(d) && !ready.has(d)) { ready.add(d); host.say('ready'); this.dirty = true; this._cast(); } }
    // left and right change who you are, and up and down where they sit in two rows. Alone on a keyboard, either half will do
    host.seats.forEach((d, i) => {
      if (!seats.includes(d) || ready.has(d) || d === 'touch') return; const solo = host.seats.length === 1 && d.startsWith('kb'), of = f => f(d) || (solo ? f(d === 'kb1' ? 'kb2' : 'kb1') : 0), two = !this.page.root.classList.contains('flat') && this.g?.rows === 2 || this.page.root.classList.contains('flat');
      const step = of(x => input.sideStep(x)) || (two ? 4 * of(x => input.rowStep(x)) : 0); if (step) { host.change(i, step); host.say('plop'); this.dirty = true; this._cast(); }
    });
    if (host.tube?.many && (act === 'f:tube' || input.hit.has('KeyT') || input.padHit.some(h => h[5]))) { host.retube(); host.say('join'); this.dirty = true; }
    const n = act === 'f:less' ? -1 : act === 'f:more' ? 1 : input.anyPressed('bot') ? 0 : null; if (n !== null && host.hasBots) { host.count(n); host.say('plop'); this.dirty = true; }
    if (host.seats.length && host.seats.every(d => ready.has(d))) { if ((this.cheer += dt) > CHEER) this._to('where', 'step'); } else this.cheer = 0;
  }
  _where(dt, act, press, back, { swipe, tapped, zoom }) {
    const { input, host, g } = this, key = (...c) => c.some(k => input.hit.has(k)), pad = b => input.padHit.some(h => h[b]), open = host.open(), step = (d, o = {}) => { const n = this.rivers.length; to(((this.i + d) % n + n) % n, { dir: d, ...o }); };
    const to = (i, o) => { if (i !== this.i) { host.river = this.rivers[i].id; host.fetch(); host.say('step'); this.dirty = true; } g?.go(this.Ball.of(host.river), o); };
    if (back) return void this._to('who', 'plop');
    const late = press.find(d => d.startsWith('pad') && !host.seats.includes(d)); if (late && host.seats.length < host.room) { this._to('who'); this._sit(late); return; }      // somebody else picked up a pad
    const w = act.startsWith('f:w-') ? act.slice(4) : null, ws = host.waters, wi = ws.findIndex(x => x.id === host.water), up = input.navStep();
    if (host.type !== 'daily' && host.type !== 'cup') { const n = w ? ws.findIndex(x => x.id === w) : key('KeyV') || pad(5) ? (wi + 1) % ws.length : up ? Math.max(0, Math.min(ws.length - 1, wi + up)) : wi; if (n !== wi) { host.water = ws[n].id; host.fetch(); host.say('step'); this.dirty = true; } }
    const wide = g?.state.wideTo === 1;
    if (g && (act === 'f:world' || key('KeyG') || pad(3) || pad(6))) { g.world(!wide); host.say('plop'); } else if (g && zoom) g.world(zoom === 'out');
    if (open) {
      const d = act === 'f:prev' || key('ArrowLeft', 'KeyA') || pad(14) ? -1 : act === 'f:next' || key('ArrowRight', 'KeyD') || pad(15) ? 1 : swipe || 0, more = this._held(dt, act || swipe ? 0 : d);
      if (d) step(d); else if (more) step(more, { run: true }); else if (act.startsWith('f:r-')) to(+act.slice(4), { wide: 0 });
      else if (tapped && g) {                              // on a place: go there; on the one you are at: that one
        const s = g.state; if (!wide && s.t > .8 && Math.hypot(tapped.x - s.cx, tapped.y - s.cy) < s.cr) return this._leave();
        // on the picture of it, or on its name
        let hit = -1, near = 60; this.order.forEach((k, i) => { const p = g.spots[k], l = Math.min(Math.hypot(p.x - tapped.x, p.y - 34 - tapped.y), Math.hypot(p.x - tapped.x, p.y + 6 - tapped.y)); if (p.on && l < near) { near = l; hit = i; } }); if (hit >= 0) to(hit, { wide: 0 });
      }
    }
    if (press.length) return this._leave();
  }
  _leave() { this.host.say('go'); this.step = 'go'; this.page.step('go'); this.g?.dive(); return 'go'; }
  /** the middle of the place we are going to, on the glass */
  get aim() { const s = this.g?.state; return s?.cx ? { x: s.cx, y: s.cy } : { x: innerWidth / 2, y: innerHeight * .45 }; }

  // a finger across the glass, two fingers apart or together, a tap on a place, and the mouse over a game
  _fingers() {
    const el = this.page.root, down = new Map(), gap = () => { const [a, b] = down.values(); return Math.hypot(a.x - b.x, a.y - b.y); }; let from = null, swiped = -1e9, apart = 0; this.swipe = 0; this.tapped = null; this.zoom = '';
    el.addEventListener('pointerdown', e => { if (e.isPrimary) { down.clear(); apart = 0; } down.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (down.size === 1 && !apart) from = { x: e.clientX, y: e.clientY }; else { from = null; if (down.size === 2) apart = Math.max(40, gap()); } });
    el.addEventListener('pointermove', e => {
      if (e.pointerType === 'mouse' && !e.buttons && this.step === 'game') { const b = e.target.closest('#f-games .puff'); if (b && +b.dataset.i !== this.sel) this.over = +b.dataset.i; }
      const f = down.get(e.pointerId); if (!f) return; f.x = e.clientX; f.y = e.clientY; if (!apart || down.size !== 2) return; const d = gap(); if (d > apart * 1.25 || d < apart * .8) { this.zoom = d > apart ? 'in' : 'out'; apart = Math.max(40, d); }
    });
    el.addEventListener('pointercancel', e => { down.delete(e.pointerId); from = null; });
    el.addEventListener('pointerup', e => { down.delete(e.pointerId); if (apart) swiped = e.timeStamp; if (!from) return; const dx = e.clientX - from.x, dy = e.clientY - from.y; from = null; if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) && this.step === 'where') { this.swipe = dx < 0 ? 1 : -1; swiped = e.timeStamp; } });
    // a tap is the click: acting on the finger going up would leave the click to land on whatever comes next
    el.addEventListener('click', e => { if (e.detail && e.timeStamp - swiped < 80) e.stopPropagation(); else { const b = e.target.closest('button'), name = e.detail && b?.classList.contains('gflag'); if (!b || name) this.tapped = { x: e.clientX, y: e.clientY }; if (name) e.stopPropagation(); } }, true);      // a drag that began on a button is a drag, and a name that lies over the picture of another place is not that place
  }
  close() { this.ball?.close(); this.ball = null; this.page.close(); }
}
