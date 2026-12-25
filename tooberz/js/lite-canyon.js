// The canyon in Compatible 3D: the one-player camera, rock walls, foam and the light down the run,
// all as flat polygons on a 2D canvas. view-lite.js owns the canvas and the actors; the two older
// rivers never come through here.
import { daylight } from './daylight.js?v=24';
import { room } from './holding.js?v=24';
import { dress, paint } from './level-lite.js?v=24';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), NEAR = 1;
// metres out from the water's edge where the wall is measured: close together where it is steep
const OUT = [-.9, .5, 1.5, 2.3, 3.2, 4.4, 5.6, 7.4, 9.2, 12, 20, 34];
const ROCK = [[.36, .235, .15], [.27, .165, .11], [.43, .3, .19], [.22, .145, .11]], WET = [.075, .06, .055], MOSS = [.13, .2, .05], WHITE = [.86, .95, 1];
const SRGB = Uint8Array.from({ length: 1025 }, (_, i) => Math.round(255 * Math.min(1, 1.055 * (i / 1024) ** (1 / 2.4) - .055 * Math.min(1, i / 3))));
const css = (r, g, b) => `rgb(${SRGB[clamp(r, 0, 1) * 1024 | 0]},${SRGB[clamp(g, 0, 1) * 1024 | 0]},${SRGB[clamp(b, 0, 1) * 1024 | 0]})`;
const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const hash = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

// ONE PLAYER: the same seat as view.js's _chase, close behind the tube and turning with the river.
export function chase(v, t, dt) {
  const R = v.sim.river, p = t.rider.translation(), q = t.rider.linvel(), s = -p.z, first = !v.chasing;
  const e = k => first ? 1 : 1 - Math.exp(-dt * k), f = v.focus, c = v.camera, h = v.head ||= { x: 0, z: -1 };
  v.chasing = true;
  const rx = R.dcx(s + 5), sp = Math.hypot(q.x, q.z), hx = rx + (sp > 2 && q.z < -1 ? clamp(q.x / -q.z - rx, -.5, .5) * .35 : 0), l = 1 / Math.hypot(hx, 1);
  const two = room(v, t, dt), turn = two.hold && !first ? 0 : e(2.6);      // a grip: further back, slid over, never turned
  h.x += (hx * l - h.x) * turn; h.z += (-l - h.z) * turn;
  f.x += (p.x - f.x) * e(11); f.y += (p.y - f.y) * e(5.5); f.z += (p.z - f.z) * e(14);
  const back = (v.tall ? 6.4 : 5) + two.back, up = (v.tall ? 3 : 2.3) + two.up, z = f.z + two.z - h.z * back, hw = R.halfW(-z) - .8, mid = R.cx(-z);
  const x = clamp(f.x + two.x - h.x * back, mid - hw, mid + hw), floor = v.sim.water.height(x, z) + .95, y = Math.max(f.y + up, floor);
  c.x = x; c.z = z; c.y = Math.max(floor - .35, first ? y : c.y + (y - c.y) * e(6));
  const ly = R.surfY(s + 7) + .9 + (f.y - R.surfY(s)) * .35;
  v.lookY = first ? ly : v.lookY + (ly - v.lookY) * e(6);
  v.aim(Math.atan2(h.x, -h.z), Math.atan2(c.y - v.lookY, back + 7), v.tall ? .74 : .8);
}

// Four corners in the world → a polygon on the glass, cut off at the lens rather than dropped,
// because this close the water and the walls always run out past it.
function face(v, pts) {
  const eye = pts.map(p => { const x = p.x - v.camera.x, y = p.y - v.camera.y, z = v.camera.z - p.z, a = x * v.sy + z * v.cy; return [x * v.cy - z * v.sy, y * v.cos + a * v.sin, a * v.cos - y * v.sin]; });
  if (eye.every(e => e[2] < NEAR)) return null;
  const out = [];
  for (let i = 0; i < eye.length; i++) {
    const a = eye[i], b = eye[(i + 1) % eye.length];
    if (a[2] >= NEAR) out.push(a);
    if ((a[2] >= NEAR) !== (b[2] >= NEAR)) { const k = (NEAR - a[2]) / (b[2] - a[2]); out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, NEAR]); }
  }
  return out.map(([x, y, d]) => ({ x: v.w * .5 + x * v.focal / d, y: v.h * .485 - y * v.focal / d, depth: Math.max(1.26, d) }));
}

const steps = (v, fine = 0) => { const out = [], far = v.chasing ? 118 : 123; for (let d = v.chasing ? -5 : 1.9; d < far; d += fine && d > 1 && d < 13 ? fine : d < 17 ? 1.4 : d < 36 ? 2.4 : d < 70 ? 4 : 8) out.push(-v.camera.z + d); return out; };

// sky, far mesas and the river
export function river(v) {
  const c = v.ctx, w = v.w, h = v.h, { river: R } = v.sim, D = v.day = daylight(-v.focus.z, R);
  const horizon = h * .485 - v.focal * v.sin / v.cos, sky = c.createLinearGradient(0, Math.min(0, horizon - h * .5), 0, Math.max(8, horizon));
  D.sky.forEach((k, i) => sky.addColorStop([0, .62, 1][i], css(...k)));
  c.fillStyle = sky; c.fillRect(0, 0, w, h);
  const [dx, dy, dz] = D.dir, sun = v.toScreen(v.camera.x + dx * 9, v.camera.y + dy * 9, v.camera.z + dz * 9);
  if (sun.depth > 2 && D.rain < .5) for (const [r, a] of [[.17, .16], [.1, .3], [.052, 1]]) { c.globalAlpha = a; c.fillStyle = css(...mix(D.sun, WHITE, .5)); c.beginPath(); c.arc(sun.x, sun.y, h * r, 0, 7); c.fill(); }
  c.globalAlpha = 1;
  for (let layer = 0; layer < 2; layer++) {
    c.fillStyle = css(...mix(D.fog, mix(D.h1, D.w2, .5), .16 + layer * .16));
    c.beginPath(); c.moveTo(0, h);
    for (let x = 0; x < w + 24; x += 24) { const t = x / v.focal * 5 + v.yaw * 5 + layer * 4; c.lineTo(x, horizon + 6 - h * (.05 + .05 * Math.round(1.5 + 1.5 * Math.sin(t) * Math.sin(t * .37 + 2)) * (1 - layer * .4))); }
    c.lineTo(w, h); c.fill();
  }
  water(v);
}

// the river's surface; `to`: only this far down it, laid again over what an edge hides (a level's `lip`)
export function water(v, to = Infinity) {
  const { river: R, water } = v.sim, D = v.day;
  const cols = v.chasing ? 22 : 14, rows = steps(v, v.chasing ? .75 : 0).filter(s => s < to).map(s => Array.from({ length: cols + 1 }, (_, i) => { const u = i / cols * 2 - 1, x = R.cx(s) + u * (R.halfW(s) + .7); return { x, y: water.height(x, -s), z: -s, s, u }; }));
  for (let i = rows.length - 2, w = 2; i >= 0; i--, w = rows[i]?.[0].s + v.camera.z > 24 ? 2 : 1) for (let j = 0; j < cols; j += w) {      // far off, half as many across
    const a = rows[i][j], b = rows[i][j + w], n = rows[i + 1][j + w], m = rows[i + 1][j], f = face(v, [a, b, n, m]);
    if (!f) continue;
    const s = (a.s + m.s) / 2, x = (a.x + n.x) / 2, len = m.s - a.s;
    // a face that leans at you is the back of a wave and shows the light through it
    const lean = clamp((m.y + n.y - a.y - b.y) / (2 * len) * 1.5 + .42 + .1 * Math.sin(s * .9 + a.u * 7 - water.t * 3), 0, 1);
    let foam = water.foamAt(x, -s) - .22 * hash(Math.round(s / .75), j); foam = foam > .6 ? .94 : foam > .38 ? .55 : foam > .16 ? .25 : 0;      // cut-paper white, three weights of it
    const near = Math.abs(a.u + b.u) > 1.8 ? .55 : 1;                                                        // the walls' shadow on the edge of it
    let k = mix(D.w2, D.w1, Math.round(lean * 6) / 6); k = [k[0] * near, k[1] * near, k[2] * near];
    const pale = mix(WHITE, D.h1, .3), hollow = .58 + .42 * clamp(Math.round(lean * 5) / 3, 0, 1);         // white water has a dark side too
    k = mix(k, [pale[0] * hollow, pale[1] * hollow, pale[2] * hollow], foam);
    v.polygon(f, css(...mix(k, D.fog, clamp((s + v.camera.z - D.fn) / (D.ff - D.fn), 0, .92))), true);
  }
  // streaks lying on the current, so the speed shows where the water is smooth
  const f = { x: 0, z: 0 }, start = -v.camera.z + 2, white = css(...mix(WHITE, D.h1, .25)), dim = css(...mix(D.w1, WHITE, .35));
  for (let s = Math.ceil(start / 2.6) * 2.6, n = 0; s < Math.min(to, start + 60); s += 2.6, n++) for (let j = 0; j < 5; j++) {
    const u = (j / 2 - 1) * .84 + Math.sin(s * 7 + j * 67) * .1, x0 = R.cx(s) + u * R.halfW(s);
    water.flow(x0, -s, f);
    const sp = clamp(-f.z, 0, 12); if (sp < 2.5) continue;
    const ss = s + (water.t * sp * .27 + j * .7 + s * .13) % 2.6, x = R.cx(ss) + u * R.halfW(ss), l = .4 + sp * .17, wd = .04 + sp * .013, r = R.dcx(ss);
    const at = (a, b) => { const X = x + a + b * r, Z = -ss - b; return { x: X, y: water.height(X, Z) + .06, z: Z }; }, g = face(v, [at(-wd, 0), at(wd, 0), at(0, l)]);
    if (g) v.polygon(g, sp > 6 ? white : dim);
  }
}

// The rock goes in with the actors, so a bend hides whoever has gone round it.
export function walls(v) {
  const R = v.sim.river, D = v.day, L = Math.hypot(...D.dir), sun = D.dir.map(k => k / L), rows = steps(v);
  const lit = (rock, nx, ny, nz, depth) => {
    const d = Math.round(Math.max(0, nx * sun[0] + ny * sun[1] + nz * sun[2]) * 4) / 4 * D.si * .52, up = .5 + .5 * ny, k = clamp((depth - D.fn) / (D.ff - D.fn), 0, .92);
    return css(...mix([0, 1, 2].map(i => rock[i] * (D.sun[i] * d + (D.h1[i] * up + D.h2[i] * (1 - up)) * D.hi * .62) * D.exp), D.fog, k));
  };
  for (const side of [-1, 1]) {
    let last = null;
    for (const s of rows) {
      const c0 = R.cx(s), hw = R.halfW(s), town = R.level?.fronts?.(s), now = OUT.map(o => { const x = c0 + side * (hw + o); return { x, y: o < 0 || town && o < 3 ? R.surfY(s) - .8 : R.ground(x, -s), z: -s }; });      // houses that stand in the water have no bank before them
      if (last) for (let i = town ? 3 : 0; i < OUT.length - 1; i++) {
        const a = last[i], b = last[i + 1], c = now[i + 1], d = now[i], f = face(v, side < 0 ? [b, a, d, c] : [a, b, c, d]);
        if (!f || f.every(p => p.x < -5) || f.every(p => p.x > v.w + 5) || f.every(p => p.y < -5)) continue;
        const ux = b.x - a.x, uy = b.y - a.y, wx = c.x - a.x, wy = c.y - a.y, wz = c.z - a.z;
        let nx = uy * wz, ny = -ux * wz, nz = ux * wy - uy * wx; const l = (ny < 0 ? -1 : 1) / (Math.hypot(nx, ny, nz) || 1); nx *= l; ny *= l; nz *= l;
        const at = Math.floor(s / 2.8), rnd = hash(at, i + side * 20), flat = ny > .72;
        const rock = R.level ? paint(R, s, OUT[i + 1], c.y - R.surfY(s), side) : i < 1 ? WET : flat && rnd < .8 ? MOSS : ROCK[(i + (rnd > .7 ? 1 : 0)) % 4], wob = .8 + .4 * rnd, depth = f.reduce((q, p) => q + p.depth, 0) / f.length;
        v.faces.push({ f, d: depth, c: lit([rock[0] * wob, rock[1] * wob, rock[2] * wob], nx, ny, nz, depth) });
      }
      last = now;
    }
  }
}

// pines on the ledges and scrub at the foot: the dark shapes that say how high the rock is
export function trees(v, box, round) {
  const R = v.sim.river, s0 = -v.camera.z; if (R.level) return dress(v);
  for (let n = Math.ceil(s0 / 3.4); n * 3.4 < s0 + 88; n++) for (const side of [-1, 1]) {
    const g = hash(n, side), s = n * 3.4, low = g < .3, x = R.cx(s) + side * (R.halfW(s) + (low ? .9 + g : 6 + g * 6)), y = R.ground(x, -s), k = low ? .5 : .8 + 1.1 * hash(n, side + 5);
    if (g > .72) continue;
    if (low) { round(x, y + .15, -s, .55 + g, .5 + g, .8, g < .15 ? '#4c7a2e' : '#38682f'); continue; }
    box(x, y + .7 * k, -s, .13 * k, k, .13 * k, '#4d3526');
    for (let i = 0; i < 3; i++) round(x, y + (1.6 + i * 1.15) * k, -s + i * .02, (1.25 - i * .33) * k, 1.15 * k, (1.25 - i * .33) * k, i ? '#2c6340' : '#214f38');
  }
}

export function rain(v) {
  if (v.day.rain < .2) return;
  const c = v.ctx; c.globalAlpha = .34 * v.day.rain; c.strokeStyle = '#dcebf4'; c.lineWidth = 1.3; c.beginPath();
  for (let i = 0; i < 70; i++) { const x = Math.random() * v.w, y = Math.random() * v.h, l = 14 + Math.random() * 30; c.moveTo(x, y); c.lineTo(x - l * .18, y + l); }
  c.stroke(); c.globalAlpha = 1;
}
