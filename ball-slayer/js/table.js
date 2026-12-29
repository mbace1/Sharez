// THE TABLE. Pure: no DOM, no three.js, no clock. A pinball table with a
// pachinko board's nails, stepped at 240 Hz, for up to thirty steel balls.
//
// Units are about a centimetre: x across (-28 .. 28, and the launch lane out to
// 32), y up the table from the drain (0) to the top of the arch (96).
//
// The table decides where balls go and says what they touched. It pays nothing:
// run.js turns what it says into coins.

export const T = {
  W: 28, LANE: 32, ARC: { x: 2, y: 66, r: 30 }, TOP: 96,
  R: 1.2,                 // a ball
  G: 82, DT: 1 / 240, MAX: 30,
  V0: 114.5, V1: 131,     // the spring, a soft pull to a hard one
  FLIP: { y: 14.6, x: 11.6, len: 9.4, r0: 1.25, r1: 0.8, down: -0.5, up: 0.52, rise: 25, fall: 11 },
};
const { R, ARC } = T;

const seg = (ax, ay, bx, by, o = {}) => ({ ax, ay, bx, by, e: o.e ?? 0.4, mu: o.mu ?? 0.03, r: o.r ?? 0, kind: o.kind ?? 'wall', id: o.id, on: o.on ?? true, kick: o.kick ?? 0 });

export function buildTable(mods = {}) {
  const segs = [], pins = [], bumpers = [];
  const line = (pts, o) => { for (let i = 0; i < pts.length - 1; i++) segs.push(seg(...pts[i], ...pts[i + 1], o)); };
  // the walls: up the left side, over the arch, down the launch lane
  segs.push(seg(-28, 0, -28, ARC.y, { e: 0.35 }));
  const N = 48; for (let i = 0; i < N; i++) { const a = Math.PI * (1 - i / N), b = Math.PI * (1 - (i + 1) / N); segs.push(seg(ARC.x + ARC.r * Math.cos(a), ARC.y + ARC.r * Math.sin(a), ARC.x + ARC.r * Math.cos(b), ARC.y + ARC.r * Math.sin(b), { kind: 'arch', e: 0.12, mu: 0.006 })); }
  segs.push(seg(32, 0, 32, ARC.y, { kind: 'lane', e: 0.1, mu: 0.004 }));
  segs.push(seg(28, 0, 28, 71, { e: 0.35 }));
  // the gate over the lane: a ball leaving pushes it open, one coming back rolls off it
  segs.push(seg(28, 71, 31.9, 74.6, { kind: 'gate', e: 0.25, mu: 0.01 }));

  // ── the top: nails, then three lanes ──
  const pin = (x, y, r = 0.38) => pins.push({ x, y, r, e: 0.55 });
  for (const x of [-9, -3, 3, 9]) segs.push(seg(x, 82, x, 85.6, { kind: 'post', r: 0.55, e: 0.35 }));
  for (const [y, xs] of [[88.4, [-12, -6, 0, 6, 12]], [91.8, [-3, 3]], [81.5, [-14.4, 14.4]], [84.8, [-17.6, 17.6]], [78.2, [-17.8, 17.8]]]) for (const x of xs) pin(x, y);

  // ── the skull: a solid head with a cup in its crown and a mouth below ──
  const H = [[-2.7, 77.4], [-8.4, 75], [-12.2, 69], [-12.6, 62], [-10.4, 57.4], [-8.6, 52.2], [-7, 50.4]];
  for (const s of [-1, 1]) line(H.map(([x, y]) => [x * s, y]), { kind: 'skull', r: 0.4, e: 0.35 });
  line([[-2.7, 77.4], [-2.4, 74.4], [2.4, 74.4], [2.7, 77.4]], { kind: 'cup', e: 0.1 });
  line([[-7, 50.4], [0, 49], [7, 50.4]], { kind: 'jaw', id: 'jaw', r: 0.5, e: 0.55 });   // shut teeth
  for (const s of [-1, 1]) segs.push(seg(7 * s, 50.4, 5.4 * s, 57, { kind: 'throat', e: 0.2 }));
  segs.push(seg(-5.4, 57, 5.4, 57, { kind: 'throat', e: 0.1 }));

  // ── bumpers, and nails down both sides of the head ──
  const bump = (x, y, r) => bumpers.push({ id: bumpers.length, x, y, r });
  bump(-18.7, 70.2, 2.9); bump(18.7, 70.2, 2.9); bump(-16.6, 52.6, 2.6); bump(16.6, 52.6, 2.6);
  for (const s of [-1, 1]) for (const [x, y] of [[16.6, 63], [19.8, 60.6], [15.6, 58.6], [23.4, 64.6], [23.6, 57.4], [22.4, 53.4], [14.2, 77.4], [13.2, 73.6], [s < 0 ? 20.9 : 21.6, s < 0 ? 79.6 : 80.4]]) pin(x * s, y);

  // ── six targets on the side walls: S L A · Y E R ──
  const targets = [];
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const y = 45.4 - i * 4, id = targets.length; targets.push({ id, side: s, x: 27.2 * s, y, up: true });
    segs.push(seg(27.2 * s, y - 1.7, 27.2 * s, y + 1.7, { kind: 'target', id, r: 0.4, e: 0.5 }));
  }

  // ── the bottom: outlane, inlane, slingshot ──
  for (const s of [-1, 1]) {
    const at = pts => pts.map(([x, y]) => [x * s, y]);
    line(at([[24.3, 32], [24.3, 22.4], [T.FLIP.x + 0.4, T.FLIP.y + 1]]), { kind: 'guide', r: 0.35, e: 0.25, mu: 0.01 });
    line(at([[20.6, 33], [20.6, 24.6], [14, 20.9]]), { kind: 'guide', r: 0.4, e: 0.3 });
    segs.push(seg(20.6 * s, 33, 14 * s, 20.9, { kind: 'sling', id: s < 0 ? 0 : 1, r: 0.4, e: 0.4, kick: 46 }));
  }
  if (mods.shutLeft) line([[-28, 36], [-24.3, 32]], { kind: 'plug', id: 0, r: 0.4, e: 0.3 });
  if (mods.shutRight) line([[28, 36], [24.3, 32]], { kind: 'plug', id: 1, r: 0.4, e: 0.3 });
  if (mods.peg) pin(0, 7.6, 0.9);

  return { segs, pins, bumpers, targets, lanes: [-6, 0, 6], mods };
}

let uid = 1;
export class Table {
  constructor(rng, mods = {}) {
    this.rng = rng; this.L = buildTable(mods); this.mods = mods; this.g = this.g0 = T.G * (mods.heavy ? 1.22 : 1);
    this.balls = []; this.events = []; this.t = 0; this.jaws = false;
    const len = T.FLIP.len * (mods.short ? 0.84 : 1) * (mods.long ? 1.1 : 1);
    this.flippers = [-1, 1].map(side => ({ side, x: T.FLIP.x * side, y: T.FLIP.y, len, a: T.FLIP.down, w: 0, held: false }));
    this.jawSegs = this.L.segs.filter(s => s.id === 'jaw');
    this.targetSegs = this.L.segs.filter(s => s.kind === 'target');
    for (const s of this.L.segs) { const m = R + s.r + 0.05; s.x0 = Math.min(s.ax, s.bx) - m; s.x1 = Math.max(s.ax, s.bx) + m; s.y0 = Math.min(s.ay, s.by) - m; s.y1 = Math.max(s.ay, s.by) + m; }
  }
  ball(x, y, vx, vy, o = {}) {
    if (this.balls.length >= T.MAX) return null;
    const b = { id: uid++, x, y, vx, vy, r: R, age: 0, still: 0, kicks: 0, worth: 1, gold: false, flips: 0, spin: 0, ...o };
    this.balls.push(b); return b;
  }
  launch(p, o) { return this.ball(30, 6, 0, T.V0 + (T.V1 - T.V0) * Math.max(0, Math.min(1, p)) + this.rng.wobble(1.1), { lane: true, ...o }); }
  setJaws(on) { if (this.jaws === on) return; this.jaws = on; for (const s of this.jawSegs) s.on = !on; this.events.push({ t: 'jaws', on }); }
  setTarget(i, up) { this.L.targets[i].up = up; this.targetSegs[i].on = up; }
  hold(side, on) { const f = this.flippers[side]; if (on && !f.held) this.events.push({ t: 'flip', side }); f.held = on; }
  tip(f) { const a = f.a; return [f.x - f.side * Math.cos(a) * f.len, f.y + Math.sin(a) * f.len]; }

  step(dt = T.DT) {
    this.t += dt;
    for (const f of this.flippers) {
      const to = f.held ? T.FLIP.up : T.FLIP.down, d = to - f.a, v = (f.held ? T.FLIP.rise : T.FLIP.fall) * dt;
      const na = Math.abs(d) <= v ? to : f.a + Math.sign(d) * v; f.w = (na - f.a) / dt; f.a = na;
    }
    const bs = this.balls;
    for (const b of bs) {
      b.age += dt; b.vy -= this.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.spin += b.vx * dt / b.r;
      this.statics(b);
      for (const f of this.flippers) this.flipper(b, f);
      const v = Math.hypot(b.vx, b.vy); if (v > 175) { b.vx *= 175 / v; b.vy *= 175 / v; }
    }
    this.pairs();
    for (let i = bs.length - 1; i >= 0; i--) this.resolve(bs[i], i, dt);
  }
  statics(b) {
    const L = this.L;
    for (const s of L.segs) {
      if (!s.on || b.x < s.x0 || b.x > s.x1 || b.y < s.y0 || b.y > s.y1) continue;
      if (s.kind === 'gate' && (b.lane || b.vy > 0 && b.x > 27.5 && b.y < 74.6)) continue;
      const dx = s.bx - s.ax, dy = s.by - s.ay, k = Math.max(0, Math.min(1, ((b.x - s.ax) * dx + (b.y - s.ay) * dy) / (dx * dx + dy * dy)));
      const ex = b.x - s.ax - dx * k, ey = b.y - s.ay - dy * k, d = Math.hypot(ex, ey), rr = b.r + s.r;
      if (d >= rr || d < 1e-9) continue;
      const nx = ex / d, ny = ey / d, hit = this.contact(b, nx, ny, rr - d, s.e, s.mu, 0, 0);
      if (!hit) continue;
      // nothing balances on the end of a post
      if ((k === 0 || k === 1 || s.kind === 'jaw') && ny > 0.98 && Math.abs(b.vx) < 0.8) b.vx += (this.rng.next() < 0.5 ? -1 : 1) * 2;
      if (s.kind === 'target' && hit > 9) { this.setTarget(s.id, false); this.events.push({ t: 'target', id: s.id, ball: b, x: b.x, y: b.y }); }
      else if (s.kind === 'sling' && k > 0.08 && k < 0.92 && hit > 8 && !(b.sling > this.t)) { b.sling = this.t + 0.12; b.vx += nx * s.kick; b.vy += ny * s.kick; this.events.push({ t: 'sling', id: s.id, ball: b, x: b.x, y: b.y }); }
      else if (s.kind === 'jaw' && hit > 20 && b.vy < 0 && b.y < 50 && !(b.teethT > this.t)) { b.teethT = this.t + 0.4; this.events.push({ t: 'teeth', ball: b, x: b.x, y: b.y, v: hit }); }
      else if (hit > 14 && s.kind !== 'arch' && s.kind !== 'lane') this.events.push({ t: 'knock', what: s.kind, v: hit, x: b.x, y: b.y });
    }
    for (const p of L.pins) {
      const dx = b.x - p.x, dy = b.y - p.y, rr = b.r + p.r; if (dx > rr || dx < -rr || dy > rr || dy < -rr) continue;
      const d = Math.hypot(dx, dy); if (d >= rr || d < 1e-9) continue;
      const hit = this.contact(b, dx / d, dy / d, rr - d, p.e, 0.05, 0, 0);
      if (dy / d > 0.98 && Math.abs(b.vx) < 0.8) b.vx += (this.rng.next() < 0.5 ? -1 : 1) * 2;
      if (hit > 6) this.events.push({ t: 'nail', ball: b, x: p.x, y: p.y, v: hit });
    }
    for (const p of L.bumpers) {
      const dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy), rr = b.r + p.r; if (d >= rr || d < 1e-9) continue;
      const nx = dx / d, ny = dy / d; this.contact(b, nx, ny, rr - d, 0.5, 0.02, 0, 0);
      const out = b.vx * nx + b.vy * ny, want = 62 + this.rng.next() * 14; if (out < want) { b.vx += nx * (want - out); b.vy += ny * (want - out); }
      this.events.push({ t: 'bumper', id: p.id, ball: b, x: b.x, y: b.y });
    }
  }
  flipper(b, f) {
    if (b.y > 27 || b.y < 3) return;
    const [tx, ty] = this.tip(f), dx = tx - f.x, dy = ty - f.y, k = Math.max(0, Math.min(1, ((b.x - f.x) * dx + (b.y - f.y) * dy) / (dx * dx + dy * dy)));
    const px = f.x + dx * k, py = f.y + dy * k, ex = b.x - px, ey = b.y - py, d = Math.hypot(ex, ey), rr = b.r + T.FLIP.r0 + (T.FLIP.r1 - T.FLIP.r0) * k;
    if (d >= rr || d < 1e-9) return;
    // the bat's own speed where it meets the ball: angles run mirrored on the right
    const w = f.w * -f.side, ux = -w * (py - f.y), uy = w * (px - f.x);
    const hit = this.contact(b, ex / d, ey / d, rr - d, f.w > 0 ? 0.3 : 0.22, 0.05, ux, uy);
    if (hit > 22 && f.w > 0 && !(b.flipT > this.t)) { b.flipT = this.t + 0.2; b.flips++; this.events.push({ t: 'shot', side: f.side < 0 ? 0 : 1, ball: b, x: b.x, y: b.y, v: hit }); }
    b.onFlip = this.t;
  }
  contact(b, nx, ny, depth, e, mu, ux, uy) {
    b.x += nx * depth; b.y += ny * depth;
    const rx = b.vx - ux, ry = b.vy - uy, vn = rx * nx + ry * ny; if (vn >= 0) return 0;
    const jn = -(1 + (vn < -4 ? e : 0)) * vn, tx = -ny, ty = nx, vt = rx * tx + ry * ty, jt = -Math.sign(vt) * Math.min(Math.abs(vt), mu * jn);
    b.vx += nx * jn + tx * jt; b.vy += ny * jn + ty * jt; return jn;
  }
  pairs() {
    const bs = this.balls;
    for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) {
      const a = bs[i], b = bs[j], dx = b.x - a.x, dy = b.y - a.y, rr = a.r + b.r; if (dx > rr || dx < -rr || dy > rr || dy < -rr) continue;
      const d = Math.hypot(dx, dy); if (d >= rr || d < 1e-9) continue;
      const nx = dx / d, ny = dy / d, o = (rr - d) / 2; a.x -= nx * o; a.y -= ny * o; b.x += nx * o; b.y += ny * o;
      const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (vn >= 0) continue;
      const k = -(1 + 0.8) * vn / 2; a.vx -= nx * k; a.vy -= ny * k; b.vx += nx * k; b.vy += ny * k;
      if (k > 12) this.events.push({ t: 'click', v: k, x: a.x + nx * a.r, y: a.y + ny * a.r });
    }
  }
  take(i, ev) { const [b] = this.balls.splice(i, 1); this.events.push({ ball: b, x: b.x, y: b.y, ...ev }); }
  resolve(b, i, dt) {
    if (b.lane && (b.x < 27 || b.y > 77)) { b.lane = false; this.events.push({ t: 'in', ball: b }); }
    if (b.lane && b.vy < 0 && b.y < 8) return this.take(i, { t: 'short' });
    // rolling over one of the three lanes at the top
    if (b.y < 83.8 && b.py >= 83.8 && Math.abs(b.x) < 9) this.events.push({ t: 'lane', id: b.x < -3 ? 0 : b.x > 3 ? 2 : 1, ball: b, x: b.x, y: b.y });
    // sent up one side from a flipper and right over the arch
    if (b.flips && b.y > 89 && b.px !== undefined && (b.px - 2) * (b.x - 2) <= 0 && !(b.overT > this.t)) { b.overT = this.t + 0.6; this.events.push({ t: 'over', ball: b, x: b.x, y: b.y }); }
    b.py = b.y; b.px = b.x;
    if (Math.abs(b.x) < 2.6 && b.y < 76.4 && b.y > 74) return this.take(i, { t: 'crown' });
    // swallowed, or bitten on as the jaws shut
    if (Math.abs(b.x) < 6.6 && b.y > (this.jaws ? 52.5 : 50.8) && b.y < 57) return this.take(i, { t: 'eaten' });
    if (b.y < 2.4) return this.take(i, { t: 'drain', out: Math.abs(b.x) > 20 });
    // a ball that has stopped is freed; one held up on a flipper is the player's
    const slow = Math.hypot(b.vx, b.vy) < 3; b.still = slow ? b.still + dt : 0;
    if (b.still > (b.onFlip > this.t - 0.1 ? 7 : 1.2)) { b.still = 0; b.kicks++; b.vx += this.rng.wobble(30 + 16 * b.kicks); b.vy += 26 + 8 * Math.min(6, b.kicks); this.events.push({ t: 'freed', ball: b, x: b.x, y: b.y }); }
    if (!(Math.abs(b.x) < 40 && b.y < 110)) this.take(i, { t: 'drain', lost: true });
  }
  drain() { const e = this.events; this.events = []; return e; }
}
