// THE JACKPOT GAMES. Pure, like the table: no page, no clock, no picture. A
// jackpot stops the table, the balls you had rolling fall into one of these,
// and every one of them ends the same way: a flood of balls into the tray.
//
// Each has W × H units (y up), balls, `left` seconds, `won` balls, `over`, and
// step(dt, hand) where hand = { x, y, down, hit, let, side } in the same units.
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), hyp = Math.hypot;
const DT = 1 / 240;

class Game {
  constructor(rng, balls, W, H, left) { Object.assign(this, { rng, W, H, left, n0: balls, balls: [], won: 0, over: false, events: [], acc: 0, t: 0, end: 0 }); }
  say(t, o = {}) { this.events.push({ t, ...o }); }
  drain() { const e = this.events; this.events = []; return e; }
  pay(v, x, y) { v = Math.max(1, Math.round(v)); this.won += v; this.say('pay', { v, x, y }); }
  update(dt, hand = {}) {
    if (this.over) return; this.acc += Math.min(dt, 0.05); let first = true;
    while (this.acc >= DT && !this.over) { this.acc -= DT; this.t += DT; this.step(DT, first ? hand : { ...hand, hit: false, let: false }); first = false; if (!this.end) { this.left -= DT; if (this.left <= 0 || this.done()) { this.end = 1.2; this.finish?.(); this.say('end'); } } else if ((this.end -= DT) <= 0) this.over = true; }
  }
  done() { return !this.balls.length; }
  add(x, y, vx, vy, o = {}) { if (this.balls.length < 60) this.balls.push({ x, y, vx, vy, r: 1.2, ...o }); }
  pairs(e = 0.8) { const B = this.balls; for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const a = B[i], b = B[j], dx = b.x - a.x, dy = b.y - a.y, d = hyp(dx, dy), rr = a.r + b.r; if (d >= rr || d < 1e-9) continue; const nx = dx / d, ny = dy / d, o = (rr - d) / 2; a.x -= nx * o; a.y -= ny * o; b.x += nx * o; b.y += ny * o; const v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (v < 0) { const k = -(1 + e) * v / 2; a.vx -= nx * k; a.vy -= ny * k; b.vx += nx * k; b.vy += ny * k; if (k > 8) this.say('click', { x: a.x, y: a.y }); } } }
}
// a ball against a box, and against a line with a thickness
function box(b, x0, y0, x1, y1, e = 1) { const cx = clamp(b.x, x0, x1), cy = clamp(b.y, y0, y1), dx = b.x - cx, dy = b.y - cy, d = hyp(dx, dy); if (d >= b.r) return false; let nx, ny, o; if (d > 1e-6) { nx = dx / d; ny = dy / d; o = b.r - d; } else { const q = [b.x - x0, x1 - b.x, b.y - y0, y1 - b.y], i = q.indexOf(Math.min(...q)); nx = [-1, 1, 0, 0][i]; ny = [0, 0, -1, 1][i]; o = q[i] + b.r; } b.x += nx * o; b.y += ny * o; const v = b.vx * nx + b.vy * ny; if (v < 0) { b.vx -= (1 + e) * v * nx; b.vy -= (1 + e) * v * ny; } return true; }
function bar(b, s, e = 0.6) { const dx = s[2] - s[0], dy = s[3] - s[1], k = clamp(((b.x - s[0]) * dx + (b.y - s[1]) * dy) / (dx * dx + dy * dy), 0, 1), ex = b.x - s[0] - dx * k, ey = b.y - s[1] - dy * k, d = hyp(ex, ey), rr = b.r + 0.5; if (d >= rr || d < 1e-9) return false; const nx = ex / d, ny = ey / d; b.x += nx * (rr - d); b.y += ny * (rr - d); const v = b.vx * nx + b.vy * ny; if (v < 0) { b.vx -= (1 + e) * v * nx; b.vy -= (1 + e) * v * ny; } return true; }

// ── THE WALL ── bricks. Every ball you brought is in play at once, some bricks
// are full of more, and a brick pays as many balls as there are on the glass.
export class Wall extends Game {
  static title = 'THE WALL'; static how = 'Slide the bat. Break bricks. Some are full of balls.';
  constructor(rng, balls = 4) {
    super(rng, balls, 60, 84, 32); this.bat = { x: 30, y: 7, w: 13 }; this.bricks = []; this.fall = 0;
    for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) { const u = rng.next(), kind = r === 6 && c === 4 ? 'heart' : u < 0.09 ? 'balls' : u < 0.14 ? 'bomb' : u < 0.2 ? 'gold' : u < 0.45 ? 'iron' : 'brick'; this.bricks.push({ x: 3.4 + c * 5.92, y: 44 + r * 4, w: 5.5, h: 3.5, kind, hp: kind === 'iron' ? 2 : kind === 'heart' ? 4 : 1 }); }
    for (let i = 0; i < balls; i++) this.add(30 + rng.wobble(12), 14 + i * 1.5, rng.wobble(30), 48);
  }
  smash(k, x, y) {
    if (--k.hp > 0) return this.say('crack', { x, y }); const i = this.bricks.indexOf(k); if (i < 0) return; this.bricks.splice(i, 1); const cx = k.x + k.w / 2, cy = k.y + k.h / 2;
    this.pay(this.balls.length * ({ gold: 5, heart: 25 }[k.kind] ?? 1), cx, cy); this.say('brick', { x: cx, y: cy, kind: k.kind });
    if (k.kind === 'balls') this.add(cx, cy, this.rng.wobble(40), -40); if (k.kind === 'heart') for (let j = 0; j < 8; j++) this.add(cx, cy, Math.cos(j) * 50, Math.sin(j) * 50);
    if (k.kind === 'bomb') for (const o of [...this.bricks]) if (hyp(o.x + o.w / 2 - cx, o.y + o.h / 2 - cy) < 9) { o.hp = 1; this.smash(o, cx, cy); }
  }
  step(dt, h) {
    const p = this.bat; if (h.x !== undefined) p.x += clamp(clamp(h.x, p.w / 2, 60 - p.w / 2) - p.x, -150 * dt, 150 * dt);
    if (Math.floor(this.t / 5) > this.fall) { this.fall++; for (const k of this.bricks) k.y -= 2; this.say('down'); }
    for (const b of this.balls) {
      b.x += b.vx * dt; b.y += b.vy * dt; if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx); } if (b.x > 60 - b.r) { b.x = 60 - b.r; b.vx = -Math.abs(b.vx); } if (b.y > 84 - b.r) { b.y = 84 - b.r; b.vy = -Math.abs(b.vy); }
      if (b.vy < 0 && box(b, p.x - p.w / 2, p.y - 0.8, p.x + p.w / 2, p.y + 0.8)) { const a = clamp((b.x - p.x) / p.w * 2, -1, 1) * 1.05; b.vx = Math.sin(a) * 58; b.vy = Math.cos(a) * 58; this.say('bat', { x: b.x, y: b.y }); }
      for (const k of this.bricks) if (box(b, k.x, k.y, k.x + k.w, k.y + k.h)) { this.smash(k, b.x, b.y); break; }
      const v = hyp(b.vx, b.vy), w = 50 + this.t * 0.8; b.vx *= w / v; b.vy *= w / v; if (Math.abs(b.vy) < 12) b.vy = Math.sign(b.vy || 1) * 12;
    }
    this.balls = this.balls.filter(b => b.y > -2);
  }
  done() { return !this.balls.length || !this.bricks.length; }
  finish() { if (this.balls.length) this.pay(this.balls.length * 10 + (this.bricks.length ? 0 : 200), 30, 40); }
}

// ── THE DRUM ── a round maze that never stops turning. You choose which way it
// turns; the balls only fall. Beads on the way, a heart in a ring of gems, and OUT.
const DRUM = ['####O#######O####', '#..o....b....o..#', '#.##.o##.##o.##.#', '#.#..#.....#..#.#', 'O...#..ggg..#...O', '#.o...ggggg...o.#', '#.#..gg...gg..#.#', '#..#.g.....g.#..#', '#b...g..H..g...b#', '#..#.g.....g.#..#', '#.#..gg...gg..#.#', '#.o...ggggg...o.#', 'O...#..ggg..#...O', '#.#..#.....#..#.#', '#.##.o##.##o.##.#', '#..o....b....o..#', '####O#######O####'];
export class Drum extends Game {
  static title = 'THE DRUM'; static how = 'Hold left or right to turn the drum. Break in to the heart. Stay out of the red.';
  constructor(rng, balls = 3) { super(rng, balls, 60, 60, 40); this.a = 0; this.w = 0.7; this.cell = 3.45; this.map = DRUM.map(r => [...r]); this.hit = new Map(); for (let i = 0; i < Math.min(balls, 6); i++) this.add(-24.2 + (i % 2) * 48.4, 13.8 - Math.floor(i / 2) * 3.45, 0, 0, { r: 1.05 }); }
  at(c, r) { const n = this.map.length, k = this.cell; return [(c - (n - 1) / 2) * k, ((n - 1) / 2 - r) * k]; }
  step(dt, h) {
    const n = this.map.length, k = this.cell, want = h.side === undefined || h.side < 0 ? Math.sign(this.w) * 0.55 : h.side ? -1.25 : 1.25; this.w += clamp(want - this.w, -5 * dt, 5 * dt); this.a += this.w * dt;
    const gx = -Math.sin(this.a) * 58, gy = -Math.cos(this.a) * 58;
    for (const b of this.balls) {
      b.vx += gx * dt; b.vy += gy * dt; const v = hyp(b.vx, b.vy); if (v > 62) { b.vx *= 62 / v; b.vy *= 62 / v; } b.x += b.vx * dt; b.y += b.vy * dt; const c0 = Math.round(b.x / k + (n - 1) / 2), r0 = Math.round((n - 1) / 2 - b.y / k);
      for (let r = r0 - 1; r <= r0 + 1; r++) for (let c = c0 - 1; c <= c0 + 1; c++) {
        const q = this.map[r]?.[c]; if (!q || q === '.') continue; const [x, y] = this.at(c, r), d = hyp(b.x - x, b.y - y), id = r * 20 + c;
        if (q === 'o') { if (d < 2.2) { this.map[r][c] = '.'; this.pay(2 * this.balls.length, x, y); } }
        else if (q === 'H') { if (d < 2.6) { this.map[r][c] = '.'; this.pay(120 * this.balls.length, x, y); this.say('heart', { x, y }); this.left = Math.min(this.left, 1.5); } }
        else if (q === 'O') { if (box(b, x - k / 2, y - k / 2, x + k / 2, y + k / 2)) { b.out = true; this.say('out', { x, y }); } }
        else if (q === 'b') { if (d < b.r + 1.5) { const nx = (b.x - x) / d, ny = (b.y - y) / d; b.x = x + nx * (b.r + 1.5); b.y = y + ny * (b.r + 1.5); b.vx = nx * 46; b.vy = ny * 46; this.pay(1, x, y); this.say('bump', { x, y }); } }
        else if (q !== 'h' && box(b, x - k / 2, y - k / 2, x + k / 2, y + k / 2, 0.35) && q === 'g' && !(this.hit.get(id) > this.t)) { this.hit.set(id, this.t + 0.16); this.map[r][c] = 'h'; this.say('crack', { x, y }); } else if (q === 'h' && !(this.hit.get(id) > this.t) && box(b, x - k / 2, y - k / 2, x + k / 2, y + k / 2, 0.35)) { this.map[r][c] = '.'; this.pay(this.balls.length, x, y); this.say('gem', { x, y }); }
      }
    }
    this.pairs(0.6); this.balls = this.balls.filter(b => !b.out && hyp(b.x, b.y) < 48);
  }
  finish() { if (this.balls.length) this.pay(10 * this.balls.length, 0, 0); }
}

// ── THE PLANK ── a crowd of balls on a tilting board with no sides. Roll them
// home; each one in pays more than the one before it.
export class Plank extends Game {
  static title = 'THE PLANK'; static how = 'Drag to tilt. Bring the whole crowd home. Every ball in pays more than the last.';
  constructor(rng, balls = 12) {
    super(rng, balls, 60, 90, 38); this.tx = this.ty = 0; this.home = 0; this.floor = [[12, 2, 48, 24], [6, 16, 28, 46], [6, 38, 54, 56], [34, 48, 54, 78], [12, 66, 54, 88]]; this.posts = [[30, 47, 2], [16, 32, 1.6], [43, 60, 1.8]]; this.goal = [19, 78, 3.6]; this.beads = [[12, 40], [20, 47], [40, 47], [48, 47], [42, 56], [48, 70], [38, 78], [30, 74]].map(([x, y]) => ({ x, y }));
    for (let i = 0; i < Math.max(8, balls); i++) this.add(23 + (i % 5) * 3.4, 6 + Math.floor(i / 5) * 3.2, 0, 0);
  }
  step(dt, h) {
    const wx = h.down ? clamp((h.x - 30) / 16, -1, 1) : 0, wy = h.down ? clamp((h.y - 45) / 22, -1, 1) : 0, k = Math.min(1, dt * 7); this.tx += (wx - this.tx) * k; this.ty += (wy - this.ty) * k;
    this.gate = 45 + Math.sin(this.t * 1.5) * 5;
    for (const b of this.balls) {
      if (b.fall) { b.fall += dt; continue; } b.vx += this.tx * 44 * dt; b.vy += this.ty * 44 * dt; const f = Math.exp(-1.1 * dt), ox = b.x, oy = b.y, on = (x, y) => this.floor.some(([x0, y0, x1, y1]) => x > x0 && x < x1 && y > y0 && y < y1); b.vx *= f; b.vy *= f; b.x += b.vx * dt; b.y += b.vy * dt;
      // a low lip round the edge: it holds a slow ball, and a fast one jumps it
      if (!on(b.x, b.y)) { if (!on(b.x, oy) && Math.abs(b.vx) < 15) { b.x = ox; b.vx *= -0.3; } if (!on(ox, b.y) && Math.abs(b.vy) < 15) { b.y = oy; b.vy *= -0.3; } }
      for (const [x, y, r] of this.posts) { const d = hyp(b.x - x, b.y - y), rr = b.r + r; if (d < rr && d > 0) { const nx = (b.x - x) / d, ny = (b.y - y) / d, v = b.vx * nx + b.vy * ny; b.x = x + nx * rr; b.y = y + ny * rr; if (v < 0) { b.vx -= 1.8 * v * nx; b.vy -= 1.8 * v * ny; } } }
      box(b, this.gate - 2.4, 64, this.gate + 2.4, 65.4, 0.6);
      for (let i = this.beads.length - 1; i >= 0; i--) if (hyp(b.x - this.beads[i].x, b.y - this.beads[i].y) < 2.2) { this.beads.splice(i, 1); this.pay(2 * this.balls.length, b.x, b.y); }
      const g = this.goal, gd = hyp(b.x - g[0], b.y - g[1]); if (gd < 9 && gd > 0.1) { b.vx -= (b.x - g[0]) / gd * 46 * dt; b.vy -= (b.y - g[1]) / gd * 46 * dt; } if (hyp(b.x - g[0], b.y - g[1]) < g[2]) { b.in = true; this.home++; this.pay(12 * this.home, b.x, b.y); this.say('home', { n: this.home }); continue; }
      if (!on(b.x, b.y)) { b.fall = 0.001; this.say('gone', { x: b.x, y: b.y }); }
    }
    const up = this.balls.filter(b => b.fall), on = this.balls.filter(b => !b.fall && !b.in); this.balls = on; this.pairs(0.5); this.balls = [...on, ...up.filter(b => b.fall < 0.6)];
  }
}

// ── THE GREEN ── three strokes at a pack of balls. Four cups; the number on a
// cup is what a ball in it pays, times how many have dropped so far.
export class Green extends Game {
  static title = 'THE GREEN'; static how = 'Pull back anywhere and let go. Three strokes. Sink the pack.';
  constructor(rng, balls = 8) {
    super(rng, balls, 60, 88, 60); this.strokes = 3; this.sunk = 0; this.mill = 0;
    this.walls = [[4, 4, 56, 4], [4, 4, 4, 84], [56, 4, 56, 84], [4, 84, 56, 84], [4, 36, 14, 42], [56, 36, 46, 42], [24, 73, 36, 73]]; this.cups = [{ x: 9, y: 79, n: 40 }, { x: 51, y: 79, n: 40 }, { x: 30, y: 79, n: 100 }, { x: 9, y: 50, n: 25 }, { x: 51, y: 50, n: 25 }];
    this.add(30, 14, 0, 0, { cue: true, r: 1.5 }); let i = 0; for (let r = 0; r < 5; r++) for (let c = 0; c <= r && i < Math.max(8, balls); c++, i++) this.add(30 + (c - r / 2) * 2.5, 36 + r * 2.2, 0, 0);
  }
  get still() { return this.balls.every(b => hyp(b.vx, b.vy) < 1.2); }
  step(dt, h) {
    this.mill += dt * 1.7; const cue = this.balls.find(b => b.cue); this.aim = null;
    if (this.still && this.strokes > 0 && cue) { for (const b of this.balls) b.vx = b.vy = 0; if (h.hit) this.from = [h.x, h.y]; if (this.from && h.x !== undefined) { const dx = this.from[0] - h.x, dy = this.from[1] - h.y, d = Math.min(26, hyp(dx, dy)); if (h.down) this.aim = { x: cue.x, y: cue.y, dx, dy, p: d / 26 }; else { if (d > 2) { const a = Math.atan2(dy, dx); cue.vx = Math.cos(a) * d * 6.4; cue.vy = Math.sin(a) * d * 6.4; this.strokes--; this.say('putt'); } this.from = null; } } }
    const mill = [0, 1].map(i => { const a = this.mill + i * Math.PI / 2; return [30 - Math.cos(a) * 7, 63 - Math.sin(a) * 7, 30 + Math.cos(a) * 7, 63 + Math.sin(a) * 7]; }); this.blades = mill;
    for (const b of this.balls) {
      const v = hyp(b.vx, b.vy); if (v > 0) { const k = Math.max(0, v - 9 * dt) / v; b.vx *= k; b.vy *= k; } b.x += b.vx * dt; b.y += b.vy * dt; for (const s of this.walls) if (bar(b, s, 0.75) && v > 10) this.say('knock', { x: b.x, y: b.y }); for (const s of mill) if (bar(b, s, 0.4)) { const rx = b.x - 30, ry = b.y - 63; b.vx += -ry * 1.7 * dt * 60; b.vy += rx * 1.7 * dt * 60; }
      for (const c of this.cups) { const d = hyp(b.x - c.x, b.y - c.y); if (d < 2.6 && v < 75) { if (b.cue) { b.x = 30; b.y = 14; b.vx = b.vy = 0; } else { b.in = true; this.sunk++; this.pay(c.n * this.sunk, c.x, c.y); this.say('sunk', { n: this.sunk, x: c.x, y: c.y }); } } else if (d < 4.4 && v < 45) { b.vx -= (b.x - c.x) * 60 * dt / d; b.vy -= (b.y - c.y) * 60 * dt / d; } }
    }
    this.pairs(0.92); this.balls = this.balls.filter(b => !b.in);
  }
  done() { return this.balls.length < 2 || (!this.strokes && this.still); }
}

// ── THE DROP ── the plain gamble. Tip part of your tray down a field of nails
// and watch what comes out. Twenty-four balls stand for the stake.
export class Drop extends Game {
  static title = 'THE DROP'; static how = 'Move the chute, then hold to pour. The stake is yours; so is what lands.';
  constructor(rng, stake = 60) {
    super(rng, 24, 60, 88, 22); this.stake = stake; this.chute = 30; this.toGo = 24; this.each = stake / 24; this.wait = 0; this.pins = []; this.slots = [0, 3, 0, 1, 0, 7, 0, 1, 0, 3, 0]; this.got = this.slots.map(() => 0); this.wf = 60 / this.slots.length;
    for (let r = 0; r < 12; r++) for (let c = 0; c < 11 + (r % 2); c++) { const x = (c + (r % 2 ? 0 : 0.5)) * this.wf; this.pins.push([x, 18 + r * 4.7, 0.5]); }
  }
  step(dt, h) {
    if (h.x !== undefined) this.chute += clamp(clamp(h.x, 5, 55) - this.chute, -60 * dt, 60 * dt); this.wait -= dt; if ((h.down || this.left < 10) && this.toGo && this.wait <= 0) { this.toGo--; this.wait = 0.16; this.add(this.chute + this.rng.wobble(1), 85, this.rng.wobble(6), 0, { r: 0.95 }); }
    for (const b of this.balls) {
      b.vy -= 70 * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) * 0.6; } if (b.x > 60 - b.r) { b.x = 60 - b.r; b.vx = -Math.abs(b.vx) * 0.6; }
      for (const [x, y, r] of this.pins) { const dx = b.x - x, dy = b.y - y, rr = b.r + r; if (dx > rr || dx < -rr || dy > rr || dy < -rr) continue; const d = hyp(dx, dy); if (d < rr && d > 0) { const nx = dx / d, ny = dy / d, v = b.vx * nx + b.vy * ny; b.x = x + nx * rr; b.y = y + ny * rr; if (v < 0) { b.vx -= 1.5 * v * nx; b.vy -= 1.5 * v * ny; b.vx += this.rng.wobble(4); this.say('nail', { x, y }); } } }
      if (b.y < 8) { b.in = true; const i = clamp(Math.floor(b.x / this.wf), 0, this.slots.length - 1), m = this.slots[i]; this.got[i]++; if (m) { this.back = (this.back ?? 0) + m * this.each; const v = Math.floor(this.back); if (v) { this.back -= v; this.pay(v, b.x, 6); } } this.say('slot', { i, m }); }
    }
    this.pairs(0.4); this.balls = this.balls.filter(b => !b.in);
  }
  done() { return !this.toGo && !this.balls.length; }
}
export const GAMES = [Wall, Drum, Plank, Green, Drop];
