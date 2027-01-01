// THE RIVER — pure functions, no three.js, no physics engine, no DOM.
//
// Everything that wants to know about the water asks here: the buoyancy in
// sim.js, the terrain collider, the drawn terrain, the drawn water. One
// function per fact, so what you see is what you float on.
//
// Coordinates: the river runs DOWN -z. `s` is distance downstream, s = -z.
// x is across. y is up. The centreline meanders in x as a function of s.

const smooth = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const clampTilt = v => Math.max(-.14, Math.min(.14, v));

// ── THE COURSES ────────────────────────────────────────────────────────────
// A course is one block of data: its shape, its features and a few dials.
//   fall     surface slope [resting, added by a full rapid]
//   current  speed in the fast line [resting, cap]      chop   small waves, the same way
//   bends    the water banks up the outside of a turn   wall   rock beside the river
const ORIGINAL = {
  name: 'Original River', LENGTH: 620, GATES: [],
  fall: [.006, .075], current: [3, 11], chop: [.05, .2], bed: 1.7, squeeze: 3.2, rocky: 1,
  cx: s => 12 * Math.sin(s * 0.018) + 6 * Math.sin(s * 0.041 + 1.3),
  dcx: s => 12 * 0.018 * Math.cos(s * 0.018) + 6 * 0.041 * Math.cos(s * 0.041 + 1.3),
  width: s => 15 + 2 * Math.sin(s * 0.03 + 2),
  lines: [[58, 0.6], [188, -0.6], [236, 0.65], [372, -0.6], [424, 0.62], [546, -0.6]],
  RAPIDS: [
  [70, 130, 0.6],
  [240, 330, 1.0],
  [430, 520, 0.9],
],
  DROPS: [
  [160, 2.4],
  [350, 4.0],
  [480, 2.2],
],
  WHIRLPOOLS: [
  { s: 205, u: -1.5, r: 5.5, pull: 5.0 },
  { s: 392, u: 2.0, r: 4.5, pull: 4.0 },
],
  TRAINS: [
  { s: 84, uf: 0, w: 3.6, n: 4, L: 5.6, A: 0.55 },
  { s: 168, uf: 0, w: 4.0, n: 3, L: 5.2, A: 0.6 },
  { s: 250, uf: -0.3, w: 3.4, n: 5, L: 5.8, A: 0.85 },
  { s: 286, uf: 0.35, w: 3.2, n: 4, L: 5.6, A: 0.8 },
  { s: 312, uf: 0, w: 3.8, n: 3, L: 6.4, A: 1.05 },
  { s: 360, uf: 0, w: 4.2, n: 4, L: 5.6, A: 0.85 },
  { s: 440, uf: 0.3, w: 3.2, n: 4, L: 5.6, A: 0.8 },
  { s: 488, uf: 0, w: 3.8, n: 5, L: 5.8, A: 0.95 },
  { s: 100, uf: -0.5, w: 3.0, n: 3, L: 5.2, A: 0.5 },
  { s: 266, uf: 0.55, w: 3.0, n: 3, L: 5.4, A: 0.7 },
  { s: 452, uf: -0.5, w: 3.2, n: 4, L: 5.6, A: 0.75 },
  { s: 504, uf: 0.5, w: 3.0, n: 3, L: 5.4, A: 0.7 },
],
  HOLES: [
  { s: 112, uf: -0.5, w: 2.0, k: 0.6 },
  { s: 272, uf: 0.5, w: 2.4, k: 1.0 },
  { s: 303, uf: -0.5, w: 2.6, k: 1.0 },
  { s: 462, uf: -0.45, w: 2.4, k: 0.9 },
  { s: 512, uf: 0.5, w: 2.2, k: 0.8 },
  { s: 96, uf: 0.5, w: 2.2, k: 0.55 },
  { s: 290, uf: -0.15, w: 2.2, k: 0.9 },
  { s: 322, uf: 0.55, w: 2.6, k: 0.9 },
  { s: 447, uf: -0.1, w: 2.2, k: 0.8 },
  { s: 500, uf: -0.5, w: 2.4, k: 0.85 },
],
  LEDGES: [
  { s: 142, guf: 0.35, gw: 3.4, k: 0.7 },
  { s: 414, guf: -0.4, gw: 3.4, k: 0.8 },
  { s: 566, guf: 0.1, gw: 3.8, k: 0.75 },
],
  BOILS: [
  { s: 135, uf: -0.25, r: 3.2 }, { s: 228, uf: 0.3, r: 3.0 }, { s: 338, uf: 0.25, r: 3.6 },
  { s: 398, uf: -0.5, r: 3.0 }, { s: 535, uf: -0.3, r: 3.4 }, { s: 590, uf: 0.35, r: 3.0 },
],
};
const DAM = {
  name: 'Dam Break', LENGTH: 370, GATES: [{ s: 70, phase: 4 }, { s: 224, phase: 10 }],
  fall: [.006, .075], current: [3, 11], chop: [.05, .2], bed: 1.7, squeeze: 2.9, rocky: 1,
  cx: s => 7 * Math.sin(s * .024) + 2.8 * Math.sin(s * .043),
  dcx: s => .168 * Math.cos(s * .024) + .1204 * Math.cos(s * .043),
  width: s => 15 + Math.sin(s * .019) * 2,
  lines: [[43, -.62], [161, .6], [321, .65]],
  RAPIDS: [[90, 133, .78], [166, 207, .58], [248, 301, .9]],
  DROPS: [[127, 2.2], [264, 3.1], [315, 1.65]],
  WHIRLPOOLS: [{s: 153, u: 1.8, r: 4.1, pull: 4}, {s: 337, u: -3.2, r: 4, pull: 3.2}],
  TRAINS: [{s: 100, uf: .3, w: 4, n: 4, L: 5.2, A: .78}, {s: 171, uf: -.2, w: 4, n: 5, L: 5.8, A: .64}, {s: 267, uf: .38, w: 4.8, n: 5, L: 6, A: 1}, {s: 292, uf: -.34, w: 3.5, n: 4, L: 5.2, A: .7}],
  HOLES: [{s: 113, uf: -.4, w: 2.2, k: .7}, {s: 188, uf: .4, w: 2.4, k: .75}, {s: 296, uf: -.35, w: 2.3, k: .9}],
  LEDGES: [{s: 141, guf: -.32, gw: 3.6, k: .67}, {s: 306, guf: .36, gw: 4, k: .78}],
  BOILS: [{s: 135, uf: .33, r: 3.3}, {s: 201, uf: -.36, r: 3}, {s: 280, uf: .2, r: 3.4}],
};
// WHITEWATER CANYON (v19). Half the width of the others and twice as steep, between rock
// walls: waves taller than a rider, a staircase, one drop you can hear from the pool above.
const CANYON = {
  name: 'Whitewater Canyon', LENGTH: 560, GATES: [],
  fall: [.012, .1], current: [3.6, 12], chop: [.07, .3], bed: 3.2, squeeze: 2.2, rocky: .62, bends: true,
  cx: s => 22 * Math.sin(s * .017) + 6 * Math.sin(s * .039 + .8),
  dcx: s => .374 * Math.cos(s * .017) + .234 * Math.cos(s * .039 + .8),
  width: s => 9.8 + 1.1 * Math.sin(s * .031 + 1),
  names: [[52, 'WAKE-UP CALL'], [152, 'THE STAIRCASE'], [250, 'BIG NOPE'], [284, 'WASHING MACHINE'], [420, 'THE LONG SCREAM']],
  RAPIDS: [[62, 120, .75], [160, 232, .85], [292, 372, 1], [428, 530, 1]],
  DROPS: [[136, 2.6], [178, 1.5], [200, 1.7], [222, 1.9], [264, 5.2], [392, 3], [498, 6]],
  WHIRLPOOLS: [{ s: 282, u: 3.2, r: 3.6, pull: 4.5 }],
  TRAINS: [
    { s: 68, uf: 0, w: 4.6, n: 5, L: 8.5, A: 1.05 },
    { s: 146, uf: .1, w: 4, n: 2, L: 7.5, A: .8 },
    { s: 298, uf: -.15, w: 4.8, n: 4, L: 9.5, A: 1.5 },
    { s: 344, uf: .15, w: 4.4, n: 3, L: 9, A: 1.4 },
    { s: 432, uf: 0, w: 5, n: 6, L: 10, A: 1.6 },
    { s: 509, uf: 0, w: 4.6, n: 3, L: 8.5, A: 1.2 },
  ],
  HOLES: [
    { s: 112, uf: -.4, w: 2.2, k: .9, z: 1.3 }, { s: 210, uf: .45, w: 2, k: .8, z: 1.2 },
    { s: 318, uf: .5, w: 2.4, k: 1.1, z: 1.6 }, { s: 338, uf: -.45, w: 2.4, k: 1.1, z: 1.6 },
    { s: 456, uf: -.55, w: 2.2, k: 1, z: 1.5 }, { s: 478, uf: .5, w: 2.4, k: 1.1, z: 1.6 },
  ],
  LEDGES: [{ s: 374, guf: -.35, gw: 3, k: .9 }],
  BOILS: [{ s: 150, uf: -.3, r: 3 }, { s: 276, uf: -.3, r: 3.4 }, { s: 402, uf: .3, r: 3.4 }, { s: 540, uf: 0, r: 3.2 }],
  lines: [],
  side: [-3, -2.2, -1.2, -.3, .6, 1.5, 2.1, 3.1, 4.3, 6.1, 7.6, 10, 12.4, 18, 28, 44],
  // three broken ledges a side, standing back where the river pools
  wall(s, far, side, bump) {
    const tall = .5 + .75 * bump(s * .045, side * 9.3), jag = bump(s * .31, side * 5 + far * .4) - .5;
    const step = 5.5 * smooth(.2, 1.5, far + jag * .8) + 6 * smooth(2.6, 4.8, far + jag * 1.6) + 8 * smooth(6, 9.5, far + jag * 2.4);
    return step * tall + jag * Math.min(1.6, far * .6) + Math.min(far, 40) * .2;
  },
};

// Each course owns its flow tables and scratch state. No global track switch.
function makeRiver(id, K) {
const { name, GATES } = K;
const dam = GATES.length > 0;
const gatePeriod = 16, releaseFor = 7;

function gateState(g, t) {
  const phase = ((t + g.phase) % gatePeriod + gatePeriod) % gatePeriod;
  const open = phase < releaseFor;
  return { open, seconds: (open ? releaseFor : gatePeriod) - phase,
    lift: smooth(0, .85, phase) * (1 - smooth(releaseFor - .6, releaseFor, phase)) };
}
function activeGate(s) {
  for (const g of GATES) if (s >= g.s - 34 && s <= g.s + 43) return g;
}
function gateLane(s) { return halfW(s) * .46; }
function channel(s, u, g) {
  const d = s - g.s;
  if (d <= -4 || d >= 43 || u <= 1 || u >= halfW(s) - 1) return 0;
  return smooth(-4, 2, d) * (1 - smooth(29, 43, d)) *
    Math.exp(-(((u - gateLane(s)) / 3.8) ** 4));
}
function release(s, t, g) {
  // The headgate starts the release; its front takes time to travel.
  const phase = ((t + g.phase - Math.max(0, s - g.s) * .09) % gatePeriod + gatePeriod) % gatePeriod;
  return smooth(0, .9, phase) * (1 - smooth(releaseFor - .7, releaseFor, phase));
}
function spill(s, u, t) {
  const g = activeGate(s);
  return g ? channel(s, u, g) * release(s, t, g) : 0;
}

const LENGTH = K.LENGTH;  // the finish line, in s
const RUNOUT = 60;       // river that exists past the finish
const START_S = 8;

// ── the course, as data ────────────────────────────────────────────────────
// rapids: [from, to, strength 0..1]. drops: [s, height]. A drop is a chute
// four metres long, so a 4 m drop is a 45° slide and a tube leaves the lip.
const RAPIDS = K.RAPIDS;
const DROPS = K.DROPS;
const WHIRLPOOLS = K.WHIRLPOOLS;

function rapid(s) {
  let r = 0;
  for (const [a, b, k] of RAPIDS) {
    r = Math.max(r, k * smooth(a - 8, a + 8, s) * (1 - smooth(b - 8, b + 8, s)));
  }
  return r;
}

// slope of the water surface (positive = falling downstream)
function slopeAt(s) {
  let m = K.fall[0] + K.fall[1] * rapid(s);
  if (K.pour) m += K.pour(s);                    // a level's own fall: a river that steepens, one long slide
  for (const [d, h] of DROPS) {
    const t = (s - (d - 2)) / 4;
    if (t > 0 && t < 1) m += h / 4 * 6 * t * (1 - t);   // d/ds of a smoothstep
  }
  return m;
}

// surface height is the integral of the slope: tabulated once, lerped after.
const STEP = 0.25;
const N = Math.ceil((LENGTH + RUNOUT + 80) / STEP) + 2;
const SURF = new Float32Array(N);
const S0 = -40;
{
  let y = 0;
  for (let i = 0; i < N; i++) {
    SURF[i] = y;
    y -= slopeAt(S0 + (i + 0.5) * STEP) * STEP;
  }
}
function surfY(s) {
  const f = Math.max(0, Math.min(N - 1.001, (s - S0) / STEP));
  const i = f | 0, t = f - i;
  return SURF[i] + (SURF[i + 1] - SURF[i]) * t;
}
const slope = slopeAt;

const { cx, dcx } = K;
// wide where it is lazy, squeezed where it is steep: the squeeze is the rapid
const halfW = s => K.width(s) - K.squeeze * rapid(s);
// The THALWEG: the fast water does not run down the middle, it swings from
// bank to bank. Beside it the river is slack, and that is where things collect.
const thal = K.thal ? s => K.thal(s) * (halfW(s) - 3) : s => 0.42 * Math.sin(s * 0.021 + 0.7) * (halfW(s) - 3);

// speed of the current down the middle
const speed = s => Math.min(K.current[1], K.current[0] + 60 * slopeAt(s));
// A fast bend leans: the river climbs its outside bank by v²κ/g. Slope across, per metre.
const tilt = K.bends ? s => { const v = Math.min(9.5, speed(s)); return clampTilt(-(dcx(s + .5) - dcx(s - .5)) * v * v / 14); } : () => 0;

// ── rapids, as FEATURES ────────────────────────────────────────────────────
// A rapid is not noise. It is a few things water does over a steep bed, each
// in a place, each with a line through or round it:
//   a wave TRAIN   standing haystacks down the fast water: steep faces that
//                  throw a tube up and drop it, slower on the crests
//   a HOLE         water pouring over a ledge: a smooth hump, a trough, then
//                  a foam pile whose surface runs back UPSTREAM. Hit it fast
//                  and you punch through; hit it slow and it keeps you
//   LATERALS       diagonal waves off both banks that meet in a V and shove
//                  whatever rides them toward the middle
// `uf` is the place across the river, -1..1. Trains sit below each drop too.
const TRAINS = K.TRAINS;
const HOLES = K.HOLES;
// a LEDGE is a hole the whole width of the river, with one gap in it
const LEDGES = K.LEDGES;
// a BOIL is water coming up from the bed: a dome that shoves everything outward
const BOILS = K.BOILS;
for (const f of TRAINS) f.u = f.uf * halfW(f.s);
for (const f of HOLES) f.u = f.uf * halfW(f.s);
for (const f of LEDGES) f.gu = f.guf * halfW(f.s);
for (const f of BOILS) { f.u = f.uf * halfW(f.s); f.x = cx(f.s) + f.u; }

const peaky = c => 0.72 * c + 0.28 * (2 * c * c - 1);     // sharp crest (1), wide trough (-0.44)
const gs = (d, c, w) => Math.exp(-(((d - c) / w) ** 2));

// Height of the features at (u, s). Leaves in featFlow what they do to the
// current along the river: below 1 is slower, below 0 is running back upstream.
let featFlow = 1;
function features(u, s, t) {
  let h = 0, ff = 1;
  for (const f of TRAINS) {
    const d = s - f.s + 0.25 * Math.sin(t * 1.1 + f.s), len = f.n * f.L;
    if (d <= -f.L * 0.5 || d >= len) continue;
    const q = (u - f.u) / f.w;
    if (q * q > 6) continue;
    const dd = d + f.L * 0.5;
    const env = smooth(0, f.L * 0.7, dd) * (1 - 0.5 * dd / (len + f.L * 0.5)) * (1 - smooth(len - f.L * 0.6, len, d)) * Math.exp(-q * q);
    const sh = peaky(Math.cos(2 * Math.PI * d / f.L));
    h += f.A * (1 + 0.12 * Math.sin(t * 1.7 + f.s)) * env * sh;
    ff += env * (0.2 - 0.2 * sh);          // the train IS the fast water: the quick line is the rough one
  }
  for (const f of HOLES) {
    const z = f.z ?? 1, d = (s - f.s) / z;                     // z: a bigger hole, the same shape
    if (d < -2.6 || d > 6.5) continue;
    const q = (u - f.u) / f.w, q4 = q * q * q * q;
    if (q4 > 8) continue;
    const k = f.k * (0.8 + 0.2 * Math.sin(t * 0.9 + f.s)) * Math.exp(-q4);   // it surges, which is when it lets go
    h += z * k * (0.2 * gs(d, -0.9, 0.8) - 0.6 * gs(d, 0.9, 0.75) + 0.5 * gs(d, 2.9, 1.0) * (0.8 + 0.2 * Math.sin(t * 8 + u * 3) * Math.sin(t * 6.1 + s * 2)));
    ff += k * (0.35 * gs(d, 0.1, 0.9) - 1.45 * gs(d, 2.5, 1.2));
  }
  for (const f of LEDGES) {
    const d = s - f.s;
    if (d < -2.6 || d > 6.5) continue;
    const q = (u - f.gu) / f.gw, gap = Math.exp(-q * q * q * q);
    const k = f.k * (0.85 + 0.15 * Math.sin(t * 0.8 + f.s)) * (1 - gap) * (1 - smooth(0.82, 1.02, Math.abs(u) / halfW(s)));
    h += k * (0.2 * gs(d, -0.9, 0.8) - 0.55 * gs(d, 0.9, 0.75) + 0.45 * gs(d, 2.9, 1.0) * (0.8 + 0.2 * Math.sin(t * 8 + u * 3) * Math.sin(t * 6.1 + s * 2)));
    ff += k * (0.35 * gs(d, 0.1, 0.9) - 1.3 * gs(d, 2.5, 1.2)) + 0.45 * gap * gs(d, 0.5, 2.5);   // the gap is a chute
  }
  for (const f of BOILS) {
    const d = s - f.s;
    if (d < -f.r * 2 || d > f.r * 2) continue;
    const r2 = (d * d + (u - f.u) * (u - f.u)) / (f.r * f.r);
    if (r2 < 4) h += 0.24 * (0.6 + 0.4 * Math.sin(t * 1.4 + f.s)) * Math.exp(-r2 * 1.6);
  }
  featFlow = ff;
  return h;
}

// ── waves ──────────────────────────────────────────────────────────────────
// The chop between the features, and the laterals off the banks. Rapids are
// STANDING waves (the water moves, the shape mostly stays), so the phase
// drifts slowly rather than travelling at the current's speed.
// THE SEA (a level's `breakers`): waves that come UP the river at you, out of open water, one every so often.
// Each stands highest at a place of its own across the river and has a shoulder on either side of it.
//   from, to   between where (s): they rise at `to` and are spent at `from`      every  s between two
//   c          m/s, up the river      A  metres      w  how wide the high part is      peak(k)  where it is, for wave k
const SEA = K.breakers || null, sea = { h: 0, up: 0, k: 0 };
const size = k => .8 + .4 * Math.abs(Math.sin(k * 5.3 + 1));
/** the sea at (u, s): height, how fast the water there is rising, and which wave it is, in `sea` */
function seaAt(u, s, t) {
  sea.h = sea.up = 0;
  if (!SEA || s < SEA.from - 6 || s > SEA.to + 4) return sea;
  const L = SEA.c * SEA.every, q = s - SEA.to + SEA.c * t, k = Math.round(q / L), ds = q - k * L;
  const w = ds < 0 ? 1.9 : 3.3, e = (ds / w) ** 2; sea.k = k; if (e > 9) return sea;
  const env = smooth(SEA.from - 5, SEA.from + 9, s) * (1 - smooth(SEA.to - 26, SEA.to + 3, s)), lat = .34 + .66 * Math.exp(-(((u - SEA.peak(k)) / SEA.w) ** 2));
  sea.h = SEA.A * size(k) * env * lat * Math.exp(-e); sea.up = -2 * ds / (w * w) * sea.h * SEA.c;
  return sea;
}
/** where wave after wave stands at time t: [k, s, u, how high its top is] for each one in the water */
function breakersAt(t) {
  const out = []; if (!SEA) return out;
  const L = SEA.c * SEA.every; for (let k = Math.ceil((SEA.from - SEA.to + SEA.c * t) / L); ; k++) { const s = SEA.to - SEA.c * t + k * L; if (s > SEA.to) break; const u = SEA.peak(k); out.push([k, s, u, seaAt(u, s, t).h]); }
  return out;
}

function wave(x, s, t) {
  const rp = rapid(s), amp = K.chop[0] + K.chop[1] * rp;
  let h = amp * (
    0.5 * Math.sin(s * 0.9 - t * 2.1 + x * 0.6) +
    0.3 * Math.sin(s * 1.7 + t * 1.3 - x * 1.1) +
    0.2 * Math.sin(x * 2.1 + s * 0.5 - t * 3.0));
  const u = x - cx(s);
  if (rp > 0.05) {
    const k = Math.abs(u) / halfW(s);
    h += 0.34 * rp * smooth(0.4, 0.9, k) * (1 - smooth(1.0, 1.15, k)) * peaky(Math.cos((s - Math.abs(u) * 1.3) * 1.15 + t * 0.5));
  }
  if (K.bends) h += tilt(s) * u;
  if (K.swell) h += K.swell(x, s, t);
  if (SEA) h += seaAt(u, s, t).h;
  return h + features(u, s, t) + (dam ? spill(s, u, t) * (0.27 + .42 * peaky(Math.cos(s * 1.12 - t * 5.5))) : 0);
}

function whirl(x, s, out) {
  // returns the dip; writes swirl velocity into out (x, z)
  let dip = 0;
  for (const w of WHIRLPOOLS) {
    const dx = x - (cx(w.s) + w.u), dz = -(s - w.s);     // z = -s
    const r2 = dx * dx + dz * dz;
    if (r2 > w.r * w.r * 6) continue;
    const g = Math.exp(-r2 / (w.r * w.r * 0.5));
    dip += 0.7 * g;
    if (out) {
      const r = Math.sqrt(r2) + 0.4;
      // tangential (counter-clockwise seen from above) plus a pull inward
      out.x += (-dz / r * w.pull - dx / r * 1.6) * g;
      out.z += (dx / r * w.pull - dz / r * 1.6) * g;
    }
  }
  return dip;
}

function waterY(x, z, t) {
  const s = -z;
  return surfY(s) + wave(x, s, t) - whirl(x, s, null);
}

// The current at a point, written into out {x, z}. Fastest down the middle,
// slow at the banks, and it leans back toward the middle near an edge so
// nothing drifts ashore and stays there.
function flow(x, z, out, t = 0) {
  const s = -z, u = x - cx(s), hw = halfW(s);
  const k = Math.abs(u) / hw;
  if (k > 1.25) { out.x = 0; out.z = 0; return out; }
  const rp = rapid(s);
  features(u, s, t);
  // a rapid boils: the current pulses along the river and shoulders sideways
  const boil = rp > 0.05 ? 1 + 0.14 * rp * Math.sin(s * 0.4 - t * 1.1 + x * 0.5) : 1;
  const dt = (u - thal(s)) / (0.42 * hw);
  const ev = K.even ? K.even(s) : 0;                 // a pool runs nearly as fast at its sides
  const sp = speed(s) * (0.5 + .3 * ev + (0.85 - .3 * ev) * Math.exp(-dt * dt)) * Math.max(0.2, 1 - (0.6 - .35 * ev) * k * k) * featFlow * boil;
  const tx = dcx(s), il = 1 / Math.hypot(tx, 1);
  out.x = tx * il * sp - Math.sign(u) * (1.2 + 1.4 * rp) * smooth(0.6, 1, k) + 1.3 * rp * Math.sin(s * 0.55 + t * 1.3) * Math.sin(x * 0.7 - t * 0.9);
  out.z = -il * sp;
  for (const f of BOILS) {
    const dz = z + f.s;
    if (dz < -f.r * 2 || dz > f.r * 2) continue;
    const dx = x - f.x, r2 = (dx * dx + dz * dz) / (f.r * f.r);
    if (r2 >= 4) continue;
    const p = 2.6 * (0.6 + 0.4 * Math.sin(t * 1.4 + f.s)) * Math.exp(-r2 * 1.2) / f.r;
    out.x += dx * p; out.z += dz * p;
  }
  if (dam) {
    const gate = activeGate(s);
    const lane = gate ? channel(s, u, gate) : 0;
    // The left bypass carries a modest, steady current regardless of gates.
    if (gate && u < -1) out.z -= .9 * channel(s, -u, gate);
    if (lane > 0) {
      const feed = release(s, t, gate), jet = lane * feed;
      out.z *= 1 - .55 * lane * (1 - feed);  // slack in the side channel between releases
      out.z -= 6.4 * jet;
      out.x += jet * (.75 * Math.sin(s * .43 - t * 3.5) + .35 * (gateLane(s) - u));
    }
  }
  whirl(x, s, out);
  return out;
}

// ── the ground ─────────────────────────────────────────────────────────────
const hash = (a, b) => {
  const h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return h - Math.floor(h);
};
function bump(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

const BED = K.bed;       // depth of the river bed below the surface

// height of the ground, given how far outside the bank a point is (d < 0 is
// in the river)
function groundAt(s, d, x) {
  const base = surfY(s);
  if (K.land) return base + K.land(s, d, x > cx(s) ? 1 : -1, BED, bump);      // a level's own banks, above or below the water
  if (d < -2.2) return base - BED;
  if (d < 1.5) return base - BED + (BED + 1.1) * smooth(-2.2, 1.5, d);
  if (K.wall) return base + 1.1 + K.wall(s, d - 1.5, x > cx(s) ? 1 : -1, bump);
  const far = Math.min(d - 1.5, 40);
  return base + 1.1 + far * 0.1 + bump(x * 0.09, s * 0.09) * far * 0.22;
}
function ground(x, z) {
  const s = -z;
  return groundAt(s, Math.abs(x - cx(s)) - halfW(s), x);
}

// One grid, used for BOTH the drawn terrain and its collider.
const SIDE = K.side || [-3, -2.2, -1.2, -0.3, 0.6, 1.5, 3, 6, 12, 22, 40];
function terrainGrid(ds = 2) {
  const rows = Math.ceil((LENGTH + RUNOUT + 30) / ds) + 1;
  const cols = SIDE.length * 2 + 3;
  const pos = new Float32Array(rows * cols * 3);
  const dist = new Float32Array(rows * cols);            // bank distance, for colouring
  for (let r = 0; r < rows; r++) {
    const s = -30 + r * ds, c0 = cx(s), hw = halfW(s);
    const us = [];
    for (let i = SIDE.length - 1; i >= 0; i--) us.push(-(hw + SIDE[i]));
    us.push(-(hw - 3) * 0.5, 0, (hw - 3) * 0.5);
    for (let i = 0; i < SIDE.length; i++) us.push(hw + SIDE[i]);
    for (let c = 0; c < cols; c++) {
      const x = c0 + us[c], d = Math.abs(us[c]) - hw, k = (r * cols + c) * 3;
      pos[k] = x; pos[k + 1] = groundAt(s, d, x); pos[k + 2] = -s;
      dist[r * cols + c] = d;
    }
  }
  const idx = new Uint32Array((rows - 1) * (cols - 1) * 6);
  let n = 0;
  for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols - 1; c++) {
    const a = r * cols + c, b = a + 1, e = a + cols, f = e + 1;
    idx[n++] = a; idx[n++] = b; idx[n++] = e;
    idx[n++] = b; idx[n++] = f; idx[n++] = e;
  }
  return { pos, idx, dist, rows, cols };
}

// ── what is IN the river ───────────────────────────────────────────────────
function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Keep both outlets clear around the headworks. Play starts at the same
// upstream point; all later rocks, mines and crates use this course's profile.
const nearDrop = s => DROPS.some(([d]) => Math.abs(s - d) < 7) ||
  GATES.some(g => s > g.s - 9 && s < g.s + 21);

// Rocks, wild duck-mines, barrels, logs and weapon crates — one table per
// course, from a seed.
function populate(seed = 1) {
  const rnd = mulberry(seed);
  const rocks = [], mines = [], floats = [], crates = [];
  // a level's own fixed stones and islands come first, and the loose ones keep out of its places
  if (K.isles) for (const k of K.isles) { const u = k.u ?? k.uf * halfW(k.s); rocks.push({ spin: k.s % 6, ...k, u, x: cx(k.s) + u, z: -k.s, y: surfY(k.s) + (k.y ?? -.3 * k.r) }); }
  const pool = K.pool && (s => s > K.pool.s - 3 && s < K.pool.to + 1);          // a party pool puts its own things out
  for (let s = 40; s < LENGTH - 15; s += 3.2) {
    const r = rapid(s);
    if (nearDrop(s) || pool && pool(s) || K.bare?.(s)) continue;
    for (let n = 0; n < 2; n++) if (rnd() < K.rocky * (0.10 + 0.4 * r)) {
      const big = rnd() < 0.26;                     // a boulder: a pillow in front, a pool behind
      const rad = big ? 1.7 + rnd() * 1.1 : 0.6 + rnd() * 0.9;
      const hw = halfW(s), v = (rnd() * 2 - 1) * (hw - 1.2 - rad * 0.5), gap = hw - Math.abs(v) - rad, u = K.level && gap < 2.4 ? Math.sign(v) * (hw + .1 - rad * .3) : v;      // on the tour a stone a tube cannot get behind belongs to the bank: that gap is a trap
      // leave a lane: no two rocks side by side closing the river
      if (rocks.some(k => Math.abs(k.s - s) < 4 + rad + k.r && Math.abs(k.u - u) < 2.4 + rad + k.r)) continue;
      if (LEDGES.some(f => s > f.s - 7 && s < f.s + 9)) continue;
      if (HOLES.some(f => s > f.s - 5 && s < f.s + 8 && Math.abs(u - f.u) < f.w + 1.5)) continue;
      if (TRAINS.some(f => s > f.s - 4 && s < f.s + f.n * f.L && Math.abs(u - f.u) < f.w * 0.8)) continue;
      rocks.push({ s, u, r: rad, x: cx(s) + u, z: -s, y: surfY(s) + tilt(s) * u - rad * (big ? 0.45 : 0.25), spin: rnd() * 6 });
    }
  }
  const clear = (s, u, pad = 1) => !rocks.some(k => Math.abs(k.s - s) < k.r + pad && Math.abs(k.u - u) < k.r + pad);
  // crates come in clusters of two or three, and come back: the first one is
  // close enough to the start that nobody races empty-handed for long
  for (let s = 30; s < LENGTH - 25; s += 40) {
    let ss = s + rnd() * 8;
    while (nearDrop(ss)) ss += 5;
    if (pool && pool(ss)) continue;
    const n = s === 30 ? 3 : 2 + (rnd() < 0.5 ? 1 : 0), hw = halfW(ss);
    const mid = (rnd() * 2 - 1) * Math.max(0, hw - 2 - n * 1.2);
    for (let i = 0; i < n; i++) {
      const u = mid + (i - (n - 1) / 2) * 2.4, sj = ss + (rnd() - 0.5) * 1.5;
      if (clear(sj, u, 0.8)) crates.push({ s: sj, u });
    }
  }
  if (K.pool) for (const [s, u] of K.pool.treats || []) crates.push({ s, u });
  const free = (s, u) => !(pool && pool(s)) && clear(s, u) && !crates.some(c => Math.abs(c.s - s) < 5 && Math.abs(c.u - u) < 2.5);
  // wild ducks are rare, and they are mines
  for (let s = 55; s < LENGTH - 20; s += 21) {
    const ss = s + rnd() * 14, u = (rnd() * 2 - 1) * (halfW(ss) - 1.8);
    if (nearDrop(ss) || rnd() < 0.3 || !free(ss, u)) continue;
    mines.push({ s: ss, u });
  }
  for (let s = 55; s < LENGTH - 30; s += 26) {
    const ss = s + rnd() * 14;
    if (nearDrop(ss)) continue;
    const u = (rnd() * 2 - 1) * (halfW(ss) - 2.5);
    if (!free(ss, u)) continue;
    floats.push({ s: ss, u, kind: rnd() < 0.5 ? 'log' : 'barrel', yaw: rnd() * 3.14 });
  }
  // toys: beach balls that go wherever the water goes, and buoy lines that
  // stream out in the current from a post — both there to SHOW the flow
  for (let s = 46; s < LENGTH - 20; s += 11) {
    const ss = s + rnd() * 8;
    if (nearDrop(ss)) continue;
    const u = (rnd() * 2 - 1) * (halfW(ss) - 2);
    if (clear(ss, u) && !(pool && pool(ss))) floats.push({ s: ss, u, kind: 'ball', yaw: rnd() * 6 });
  }
  const lines = [];
  for (const [s, uf] of K.lines) {
    const u = uf * halfW(s);
    if (clear(s, u, 2)) lines.push({ s, u });
  }
  return { rocks, mines, floats, crates, lines };
}

return Object.freeze({ id, name, pace: K.pace || 'white', NAMES: K.names || [], canyon: !!K.wall, tilt, GATES, gatePeriod, gateState, activeGate, gateLane, spill,
  LENGTH, RUNOUT, START_S, RAPIDS, DROPS, WHIRLPOOLS, rapid, surfY, slope, cx, dcx, halfW, thal, speed, TRAINS, HOLES, LEDGES, BOILS, SEA, seaAt, breakersAt, wave, waterY, flow, BED, groundAt, ground, terrainGrid, mulberry, populate, level: K.level || null });
}

export const CLASSIC = makeRiver('classic', ORIGINAL);
export const DAM_BREAK = makeRiver('dam-break', DAM);
export const WHITEWATER = makeRiver('canyon', CANYON);
// THREE SPEEDS (v23): the same river with more or less water coming down it. Same bed, same rocks, same
// drops; only the current is another one. `white` is the river itself, the very object, so nothing about it
// can drift. Never raise a cap without test/last.mjs: nobody may go faster than 25 m/s.
export const PACES = {
  lazy: { name: 'Lazy River', rest: .48, cap: .52 },
  white: { name: 'Whitewater' },
  flood: { name: 'Flash Flood', rest: 2.3, cap: 1.4 },
};
const MADE = new Map(), DATA = new Map([[CLASSIC, ORIGINAL], [DAM_BREAK, DAM], [WHITEWATER, CANYON]]);
/** A World Tour level's river (tour.js): made, and known to the three speeds. */
export function addCourse(id, K) { const R = makeRiver(id, K); DATA.set(R, K); return R; }
export function atPace(river, pace = 'white') {
  const P = PACES[pace], K = DATA.get(river);
  if (!P?.cap || !K) return river;
  const key = river.id + ':' + pace;
  if (!MADE.has(key)) MADE.set(key, makeRiver(river.id, { ...K, pace, current: [K.current[0] * P.rest, K.current[1] * P.cap] }));
  return MADE.get(key);
}
export const { LENGTH, RUNOUT, START_S, RAPIDS, DROPS, WHIRLPOOLS, rapid, surfY, slope, cx, dcx, halfW, thal, speed, TRAINS, HOLES, LEDGES, BOILS, wave, waterY, flow, BED, groundAt, ground, terrainGrid, mulberry, populate } = CLASSIC;
