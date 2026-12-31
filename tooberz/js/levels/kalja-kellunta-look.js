// KALJA KELLUNTA, drawn. Low green banks, birch and spruce, red cottages, and half the parish out on the water on whatever
// floats. Where things stand is the level's own table (kalja-kellunta-places.js); what moves reads the race's own clocks.
//
// Three batches do nearly all of it: what stands or moves, what floats, what grows. Each thing in them is culled by itself
// and turns into its cheap self far off, and a whole batch is one draw.
import * as THREE from '../../vendor/three.module.min.js';
import { Buf, boulder, spruce, scotsPine, scrub, ridgeMat } from '../gorge.js?v=60';
import { KIND, clamp, mix, PI } from '../look-kit.js?v=60';
import { heading } from '../parts.js?v=60';
import { daylight } from '../daylight.js?v=60';
import { pale, FLOATS, RAFTS, JETTIES, RALLY, WALL, DAM, HAY, PLOTS, CARS, WALKERS } from './kalja-kellunta-places.js?v=60';
import * as A from './kalja-kellunta-afloat.js?v=60';
import { cottage, saunaHut, jetty, kiosk, kahvio, pavilion, mill, dam, flagpole, washing, bonfire, moose, runner, rallyRamp, birchPost, hayBarn, plot, parked, toStage } from './kalja-kellunta-ashore.js?v=60';
import { birch, reeds, tuft, lupin, pads, batch, bits, leaves, ridges } from './kalja-kellunta-wild.js?v=60';
import { feud } from './kalja-kellunta-siege.js?v=60';

const C = new THREE.Color(), C2 = new THREE.Color(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler(), M = new THREE.Matrix4(), ONE = new THREE.Vector3(1, 1, 1), I0 = new THREE.Matrix4();
const BRIDGE = 482, SINK = .13;                // a raft's body sits this far above its own waterline
let now = null;                                // this race's rafts and shadow, handed from build to raft() and piece()

export const ground = { smooth: 1,
  colour: (s, d) => { C.set(d < -1 ? '#4b4a38' : '#86a040'); if (d >= -1) { const k = pale(s); if (k > .01) C.lerp(C2.set('#6f8f62'), k); } return C.toArray(); },
  glsl: `float a1 = gn(vG.xz * .32), a2 = gn(vG.xz * 1.5 + 9.), a3 = gn(vG.xz * 7. + 3.), g0 = h + (a2 - .5) * .22;
  vec3 mead = col * mix(vec3(.72,.86,.70), vec3(1.22,1.10,.92), smoothstep(.3,.7,a1)) * (.82 + .36 * a3); mead = mix(mead, vec3(.20,.27,.10), smoothstep(.62,.8,a2) * .35);
  vec3 sand = vec3(.44,.36,.25) * (.8 + .4 * a3), mud = vec3(.10,.085,.06); col = mix(mix(mud, sand, smoothstep(.02,.16,g0)), mead, smoothstep(.24,.42,g0));` };

// ── the boards ─────────────────────────────────────────────────────────────
const SLAB = 'Rockwell, "DejaVu Serif", Georgia, serif', SANS = '"Arial Black", "Liberation Sans", "DejaVu Sans", Arial, sans-serif';
const board = (id, s, bg, fg, font = SANS, w = 1024, h = 192, rim = fg) => ({ id, w, h, draw(g) {
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = rim; g.lineWidth = h * .045; g.strokeRect(h * .07, h * .07, w - h * .14, h - h * .14); g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `900 100px ${font}`; const q = g.measureText(s).width, px = Math.min(h * .72, 100 * (w - h * .5) / q), sq = Math.min(1.3, (w - h * .5) / (q * px / 100)); g.save(); g.translate(w / 2, h * .54); g.scale(sq, 1); g.font = `900 ${px}px ${font}`; g.fillStyle = fg; g.fillText(s, 0, 0); g.restore(); } });
const word = (g, s, px, x, y, c, sq = 1, edge) => { g.save(); g.translate(x, y); g.scale(sq, 1); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${px}px ${SANS}`; if (edge) { g.strokeStyle = edge; g.lineJoin = 'round'; g.lineWidth = px * .16; g.strokeText(s, 0, 0); } g.fillStyle = c; g.fillText(s, 0, 0); g.restore(); };
const SIGNS = [
  board('sauna', 'SAUNA', '#f4ead2', '#a3281d', SLAB, 768), board('makkaraa', 'MAKKARAA', '#ffcf2e', '#b3231a'), board('kahvio', 'KAHVIO', '#1f5a8c', '#fff6de', SLAB, 768), board('uimaranta', 'UIMARANTA', '#1766b5', '#ffffff'),
  board('tervetuloa', 'TERVETULOA', '#fff4dc', '#b3231a', SLAB, 1280, 224, '#1766b5'), board('tanssilava', 'TANSSILAVA', '#b3231a', '#ffe9b4', SLAB), board('mylly', 'MYLLY', '#f4ead2', '#2b2a28', SLAB, 640), board('erikoiskoe', 'ERIKOISKOE 7', '#ffd21e', '#17130f'), board('kokko', 'KOKKO', '#f4ead2', '#a3281d', SLAB, 640), board('loylya', 'LÖYLYÄ!', '#f4ead2', '#1f5a8c', SLAB, 640),
  { id: 'putous', w: 1024, h: 384, draw(g, w, h) { g.fillStyle = '#ffd21e'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c9201a'; g.lineWidth = 26; g.strokeRect(20, 20, w - 40, h - 40); word(g, 'VAARA', 110, w / 2, h * .27, '#c9201a', 1.2); word(g, 'PUTOUS', 200, w / 2, h * .66, '#17130f', 1.05); } },
  { id: 'flag', w: 360, h: 220, draw(g, w, h) { g.fillStyle = '#fbfdff'; g.fillRect(0, 0, w, h); g.fillStyle = '#12438f'; g.fillRect(w * 5 / 18, 0, w * 3 / 18, h); g.fillRect(0, h * 4 / 11, w, h * 3 / 11); } },
  { id: 'hirvi', w: 256, h: 230, draw(g, w, h) { g.fillStyle = '#888'; g.fillRect(0, 0, w, h); g.fillStyle = '#c9201a'; g.beginPath(); g.moveTo(w / 2, 4); g.lineTo(w - 2, h - 4); g.lineTo(2, h - 4); g.fill(); g.fillStyle = '#ffd21e'; g.beginPath(); g.moveTo(w / 2, 46); g.lineTo(w - 44, h - 26); g.lineTo(44, h - 26); g.fill(); g.fillStyle = '#17130f'; for (const q of [[96, 130, 62, 30], [98, 150, 8, 46], [118, 150, 8, 40], [140, 150, 8, 46], [148, 112, 26, 18], [138, 118, 16, 24], [140, 98, 34, 6]]) g.fillRect(...q); } },
  { id: '84', w: 256, h: 256, draw(g, w, h) { g.fillStyle = '#fffaf0'; g.fillRect(0, 0, w, h); word(g, '84', 190, w / 2, h * .55, '#17233f'); } },
  { id: 'fizzy', w: 640, h: 192, draw(g, w, h) { g.fillStyle = '#f6b01e'; g.fillRect(0, 0, w, h); word(g, 'FIZZY GRANDE', 84, w / 2, h * .55, '#17233f', .92, '#fff4d8'); } },
  { id: 'floral', w: 256, h: 256, draw(g, w, h) { g.fillStyle = '#c98a24'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { const X = 42 + i % 3 * 86, Y = 42 + (i / 3 | 0) * 86; for (let k = 0; k < 6; k++) { g.fillStyle = i % 2 ? '#7a3a1c' : '#f3d9a0'; g.beginPath(); g.arc(X + Math.cos(k * 1.05) * 19, Y + Math.sin(k * 1.05) * 19, 13, 0, 7); g.fill(); } g.fillStyle = '#e8622a'; g.beginPath(); g.arc(X, Y, 11, 0, 7); g.fill(); } } },
  { id: 'towel', w: 128, h: 256, draw(g, w, h) { g.fillStyle = '#fff6e4'; g.fillRect(0, 0, w, h); for (const [y, q, c] of [[20, 26, '#1766b5'], [60, 14, '#d8362a'], [190, 14, '#d8362a'], [214, 26, '#1766b5']]) { g.fillStyle = c; g.fillRect(0, y, w, q); } } },
  { id: 'pool', w: 512, h: 96, draw(g, w, h) { g.fillStyle = '#35b6e8'; g.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { g.fillStyle = ['#ffd23f', '#ff6b6b', '#fff6e4', '#5ad28a'][i % 4]; g.beginPath(); g.arc(32 + i * 64, h * .5 + (i % 2 ? 14 : -10), 17, 0, 7); g.fill(); } } },
];

// ── the river, worked out once ─────────────────────────────────────────────
function shape(kit, R, phone) {
  const rnd = R.mulberry(1907), END = R.LENGTH + R.RUNOUT + 24, shore = [], movers = [], feet = [], P = [], F = [], BM = [], mist = [], fires = [], keep = [], rocks = new Map(), CHUNK = phone ? 126 : 62;
  const X = (s, side, d) => R.cx(s) + side * (R.halfW(s) + d), head = s => heading(R, s), drawn = (s, side, d) => R.ground(X(s, side, d), -s), w = new THREE.Vector3();
  const smoke = (at, o = {}) => { const n = o.n || 7, c = o.col || [.78, .78, .80]; for (let i = 0; i < n; i++) P.push({ at, go: [(o.wind ?? .9) * (.7 + rnd() * .6), (o.up ?? 3.4) * (.8 + rnd() * .5), (rnd() - .3) * .8], r0: o.r0 ?? .16, r1: (o.r1 ?? 1.05) * (.8 + rnd() * .5), a: o.a ?? .55, seed: i / n + rnd() * .05, col: c, life: o.life ?? 5 }); };
  const glow = (at, r) => F.push({ at, w: r, h: r, seed: 0, kind: 1 });
  const emit = (kind, at, o = {}) => {
    if (kind === 'smoke') smoke(at, o); else if (kind === 'steam') smoke(at, { col: [1.05, 1.06, 1.1], up: 2, wind: .7, r1: 1.3, a: .5, n: 8, life: 4.4, ...o });
    else if (kind === 'fire') { fires.push(at); const k = o.k || 1; for (let i = 0; i < 18; i++) { const a = i * 2.4, r = i ? 1.75 * k * Math.sqrt(i / 18) : 0; F.push({ at: [at[0] + Math.cos(a) * r, at[1] - 1.0 * k, at[2] + Math.sin(a) * r], w: (1.75 - i * .055) * k, h: (8.6 - i * .34 + rnd() * 1.2) * k, seed: rnd() }); } glow([at[0], at[1] + 1.8 * k, at[2]], 9.5 * k); smoke([at[0], at[1] + 3.2 * k, at[2]], { up: 9 * k, wind: 4, r0: .7 * k, r1: 3.1 * k, n: 12, life: 7, col: [.5, .46, .46], a: .42 }); for (let i = 0; i < 26; i++) glow([at[0] + (rnd() - .4) * 4.5 * k, at[1] + 1.5 + rnd() * 6 * k, at[2] + (rnd() - .5) * 2.5], .06); }
    else if (kind === 'campfire') { for (let i = 0; i < 6; i++) { const a = i * 2.4, r = i ? .22 : 0; F.push({ at: [at[0] + Math.cos(a) * r, at[1] - .1, at[2] + Math.sin(a) * r], w: .42 - i * .03, h: 1.5 - i * .16, seed: rnd() }); } glow([at[0], at[1] + .5, at[2]], 2.4); } else if (kind === 'glow') glow(at, o.r || 1);
    else if (kind === 'puff') P.push({ at, go: o.go || [0, 0, 0], r0: o.r, r1: o.r1 || o.r, a: o.a, seed: o.seed ?? .35, col: o.col, life: o.life ?? 0 }); else if (kind === 'beam') BM.push({ from: at, ...o }); };
  /** something that moves by itself, drawn round 0 and put where path(seconds) says: null is nowhere. cue: whose seconds */
  const mover = (s, m, draw, path, o = {}) => { const still = (b, d, p) => { const q = p(0) || {}; b.move(q.x || 0, q.y || 0, q.z || 0, q.ry, q.rx, q.rz); d(b); b.pop(); }; movers.push({ s, m: (o.frame || m).clone(), g: kit.build(b => { b.emit = () => {}; b.mover = still; draw(b); }, { at: 'land' }), path, ...o }); };
  /** something that stands, drawn in the frame m */
  const land = (s, m, draw) => { const g = kit.build(b => { b.push(m); b.emit = (kind, p, o) => emit(kind, w.set(...p).applyMatrix4(b.m).toArray(), o); b.mover = (b, d, p, o) => mover(s, b.m, d, p, o); draw(b); b.pop(); }); if (!g.index?.count) return; feet.push(...(g.userData.wet || [])); shore.push({ s, g }); };
  const at = (x, y, z, a) => new THREE.Matrix4().makeRotationY(a).setPosition(x, y, z);
  // on the bank: local z looks upstream, turned toward the river by `turn` degrees. Nothing else grows where something stands
  const ashore = (s, side, d, turn, clear, draw, dy = 0) => { const x = X(s, side, d); land(s, at(x, drawn(s, side, d) + dy, -s, head(s) - side * turn * PI / 180), draw); if (clear) keep.push([x, -s, clear]); };
  const inwater = (s, u, turn, draw, dy = 0) => land(s, at(R.cx(s) + u, R.surfY(s) + dy, -s, head(s) + turn * PI / 180), draw);
  const pier = (s, side, draw) => { inwater(s, side * (R.halfW(s) + .9), -side * 82, draw); keep.push([X(s, side, .5), -s, 2]); };
  const K = { R, rnd, phone, land, mover, ashore, inwater, X, drawn, head, keep, mist, smoke, emit, trails: [], bits: [], open: (s, draw) => land(s, I0, draw), keepOut: (f, list, r) => { for (const [dx, dz] of list) keep.push([f.x + dx, f.z + dz, r]); } };

  // the put-in: half the parish is already here
  ashore(33, -1, 7, 50, 6, b => saunaHut(b, rnd)); JETTIES.forEach((j, i) => pier(j.s, -1, b => { jetty(b, rnd, j.len, j.sign ? { sign: j.sign } : {}); runner(b, rnd, K, j.s, j.len, 'dip' + i); }));
  ashore(53, -1, 5.6, 48, 6.5, b => cottage(b, rnd, { w: 8 })); ashore(47, -1, 1.4, 20, 1, b => flagpole(b)); ashore(64, -1, 4.4, 30, 3, b => washing(b, rnd)); ashore(42, 1, 4.6, 46, 5, b => kiosk(b, rnd)); ashore(63, 1, 8, 50, 7.5, b => pavilion(b, rnd)); ashore(78, -1, 8, 55, 6, b => cottage(b, rnd, { w: 7, roof: 'turf' })); ashore(92, -1, 3.0, 40, 4, b => bonfire(b, rnd, 1)); inwater(66, 0, 0, b => birchPost(b, rnd, R.halfW(66)));
  // the quiet reach: steam, reeds, a moose
  ashore(158, 1, 7, 50, 6.5, b => cottage(b, rnd, { w: 8 })); ashore(182, -1, 7.5, 52, 5, b => saunaHut(b, rnd)); ashore(200, -1, 2.6, 40, 4, b => bonfire(b, rnd, 1)); ashore(185, 1, 5, 46, 5, b => kahvio(b, rnd)); inwater(191, -7.0, 52, b => moose(b), -.72);
  // hay on the left, allotments on the right, and then the whole parish is walking the same way
  ashore(238, -1, 8, 46, 7.5, b => hayBarn(b, rnd, HAY)); PLOTS.forEach(([s, d, c], i) => ashore(s, 1, d, 46, 4.4, b => plot(b, rnd, c, i))); CARS.forEach(([s, d, c], i) => ashore(s, -1, d, 82, 2.6, b => parked(b, rnd, c, i))); toStage(K, WALKERS);
  // special stage: the gravel road comes to the river, and has not noticed
  rallyRamp(K, RALLY.s);
  // the mill, its dam, and the war beside it
  dam(K, DAM); ashore(419, -1, 2.2, 40, 7, b => mill(b, rnd), -.4); feud(K); ashore(436, -1, 7, 50, 6, b => cottage(b, rnd, { w: 7.6 })); ashore(452, 1, 6, 46, 5, b => kiosk(b, rnd));
  // the old bridge, and the way home
  inwater(BRIDGE, 0, 0, b => stoneBridge(b, rnd, R.halfW(BRIDGE), K)); { const x = R.cx(BRIDGE); for (const k of [-1, 1]) for (let i = 0; i < 9; i++) keep.push([x + k * (R.halfW(BRIDGE) + 2 + i * 2.4), -BRIDGE, i > 3 ? 4.5 : 3]); }
  ashore(520, 1, 8, 50, 7.5, b => pavilion(b, rnd)); ashore(530, -1, 3, 40, 4, b => bonfire(b, rnd, 1));
  for (const [s, side] of [[556, 1], [554, -1]]) ashore(s, side, 4, 55, 4, b => { for (let i = 0; i < 6; i++) { b.move((i - 2.5) * 1.05, 0, (i % 2) * .7, (rnd() - .5) * .8); A.folk(b, rnd, { stand: 1, hop: .08, hat: ['beanie', 'cap', 'bucket', 'crown'][i % 4], pose: ['cheer', 'wave', 'sip'][i % 3], face: i % 2 ? 'happy' : 'wide', top: ['#e85d8a', '#1766b5', '#ffcf2e', '#3f7f5c'][i % 4] }); b.pop(); } });

  // ── what floats: drawn round its own waterline. Its smoke starts where it is moored ──
  const boats = FLOATS.map(([kind, s, u, turn, o]) => { const m = at(R.cx(s) + u, R.surfY(s), -s, head(s) + turn * PI / 180), g = kit.build(b => { b.mover = (b, d, p) => { const q = p(0) || {}; b.move(q.x || 0, q.y || 0, q.z || 0, q.ry, q.rx, q.rz); d(b); b.pop(); }; b.emit = (k, p, q) => emit(k, w.set(...p).applyMatrix4(b.m).applyMatrix4(m).toArray(), q); A[kind](b, rnd, o || {}); }, { at: 'float' }); return { s, g }; });

  // ── the wild part ──
  const free = (x, z, r = 0) => keep.every(([a, c, q]) => (a - x) ** 2 + (c - z) ** 2 > (q + r) ** 2), rchunk = s => { const k = Math.floor(s / CHUNK); if (!rocks.has(k)) rocks.set(k, new Buf()); return rocks.get(k); };
  const sp = [], pi = [], bi = [], b2 = [], re = [], gr = [], lu = [], pa = [], sc = [], T = phone ? .5 : 1, pick = a => a[rnd() * a.length | 0], CA = new THREE.Color(), CB = new THREE.Color();
  const dark = ['#2f6246', '#3c7646', '#28564a', '#567f42'], dim = ['#2c5548', '#37614f', '#254a44', '#436b56'], hue = (a, b, s) => { const i = rnd() * a.length | 0, k = pale(s); return k < .01 ? a[i] : '#' + CA.set(a[i]).lerp(CB.set(b[i % b.length]), k).getHexString(); };      // what grows in the mist is greyer
  const wild = (s, side) => .5 + .5 * Math.sin(s * .031 + side * 1.7) * Math.sin(s * .013 + side);      // meadow here, forest there
  for (const side of [-1, 1]) for (let s = -30; s < END; s += phone ? 1.5 : .62) {
    const w = wild(s, side), f = rnd();
    if (rnd() < .42 + .35 * w) { const d = mix(9, 5, w) + rnd() * rnd() * 34, x = X(s, side, d), y = drawn(s, side, d) - .1, k = (.85 + rnd() * .75) * (1 + Math.min(.55, d * .018)); if (free(x, -s, 1.4)) { const r = rnd(); if (r < .40) (rnd() < .5 ? bi : b2).push([x, y, -s, k, k * (.95 + rnd() * .35), rnd() * 6, pick(['#ffffff', '#fbf4e2', '#f2f6e6'])]); else if (r < .56) pi.push([x, y, -s, k * 1.05, k * 1.2, rnd() * 6, '#ffffff']); else sp.push([x, y, -s, k * (.85 + rnd() * .35), k * (1.05 + rnd() * .55), rnd() * 6, hue(dark, dim, s)]); } }
    if (Math.sin(s * .14 + side * 2.1) + .8 * Math.sin(s * .053 + side) > .25 && R.rapid(s) < .3 && rnd() < .75) for (let i = 0; i < 2; i++) { const d = -1.5 + rnd() * 1.9, x = X(s, side, d); if (free(x, -s, .2)) { re.push([x, R.surfY(s) - .1, -s, .85 + rnd() * .4, .8 + rnd() * .55, rnd() * 6, hue(['#9ab450', '#84a146', '#b9b658'], ['#9fb583', '#8aa878', '#b3bd8c'], s)]); if (i && rnd() < .12) feet.push({ x, z: -s, r: .22 }); } }
    else if (R.rapid(s) < .2 && rnd() < .05 && Math.sin(s * .14 + side * 2.1) > -.6) pa.push([X(s, side, -2.6 - rnd() * 1.6), R.surfY(s) + .02, -s, 1, 1, rnd() * 6, pick(['#5f8f4a', '#6f9c4e'])]);
    for (let i = 0; i < 3 * T; i++) { const d = .5 + rnd() * rnd() * 9, x = X(s, side, d); if (free(x, -s, -.8)) gr.push([x, drawn(s, side, d) - .05, -s + rnd() * .6, .7 + rnd() * .8, .55 + rnd() * .75, rnd() * 6, hue(['#8fae42', '#7a9c3c', '#b4b04c'], ['#86a874', '#759a6c', '#9cb388'], s)]); }
    if (Math.sin(s * .19 + side * 3) > .15 && f < .85 * T) { const d = 1.2 + rnd() * 4.5, x = X(s, side, d); if (free(x, -s, .1)) lu.push([x, drawn(s, side, d) - .04, -s, 1.0 + rnd() * .5, 1.0 + rnd() * .5, rnd() * 6, pick(['#8a5fd0', '#a872dc', '#e07fc0', '#6f63d6', '#f0b8dc'])]); }
    if (f > .93) { const d = 3 + rnd() * 6, x = X(s, side, d); if (free(x, -s, .4)) sc.push([x, drawn(s, side, d), -s, .7 + rnd() * .7, .6 + rnd() * .5, rnd() * 6, pick(['#6f9446', '#7f9c4c', '#557f42'])]); }
    if (rnd() < .10) { const d = .5 + rnd() * rnd() * 8, r = .3 + rnd() * rnd() * 1.5, x = X(s, side, d); if (free(x, -s, r * .4)) boulder(rchunk(s), rnd, x, drawn(s, side, d) + r * .2, -s, r * 1.2, r * .85, r, C.set(pick(['#a8a09a', '#9a9590', '#b3a598'])), R.surfY(s), .5, phone || r < .6 ? 1 : 2, 6); }
  }
  // the shoal the moose has its breakfast on
  for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 1.5 + 1.7 * rnd(), s = 191 + Math.sin(a) * r * 1.3, x = R.cx(s) - 7 + Math.cos(a) * r; if (Math.sin(a) > -.35 || Math.abs(Math.cos(a)) > .8) re.push([x, R.surfY(s) - .1, -s, .8 + rnd() * .3, .5 + rnd() * .35, rnd() * 6, pick(['#9fb583', '#8aa878'])]); }
  const tint = (g, c) => { const a = g.attributes.color; CA.set(c); for (let i = 0; i < a.count; i++) if (Math.abs(a.getX(i) - a.getY(i)) < .02) a.setXYZ(i, a.getX(i) * CA.r, a.getY(i) * CA.g, a.getZ(i) * CA.b); return g; };
  const bt = g => { const a = g.attributes.color, c = CA.set('#8aa845'); for (let i = 0; i < a.count; i++) { const r = a.getX(i), q = a.getY(i), l = a.getZ(i); if (q >= r * .999 && l < q * .95) a.setXYZ(i, r * c.r * 1.12, q * c.g * 1.12, l * c.b * 1.12); } return g; }, L = n => R.mulberry(n);
  // each kind near to and far off; `at` is where one becomes the other, `thin` where every second one stops, `end` where they all do
  const plants = [
    { geo: spruce(rnd, phone ? 5 : 8), far: spruce(L(3), phone ? 4 : 5), list: sp, sway: .0035, at: phone ? 26 : 32 }, { geo: tint(scotsPine(L(4), phone), '#4f8046'), far: tint(scotsPine(L(4), 1), '#4f8046'), list: pi, sway: .0035, at: 40, thin: phone ? 40 : 80 },
    { geo: bt(birch(L(5), 1, phone ? 1 : 0)), far: bt(birch(L(5), 1, 1)), list: bi, sway: .007, at: phone ? 36 : 30 }, { geo: bt(birch(L(6), 1.15, phone ? 1 : 0)), far: bt(birch(L(6), 1.15, 1)), list: b2, sway: .007, at: phone ? 36 : 30 },
    { geo: reeds(rnd), list: re, sway: .05, at: 1e9, thin: phone ? 30 : 75, end: phone ? 80 : 0 }, { geo: tuft(rnd), list: gr, sway: .1, at: 1e9, thin: phone ? 22 : 45, end: phone ? 45 : 95 }, { geo: lupin(L(7), phone), far: lupin(L(7), 1), list: lu, sway: .06, at: 24, thin: phone ? 40 : 80, end: phone ? 80 : 150 }, { geo: pads(rnd), list: pa, sway: 0, at: 1e9, end: 70 }, { geo: scrub(rnd), list: sc, sway: .02, at: 1e9, end: phone ? 70 : 130 },
  ].filter(k => k.list.length);
  for (const k of plants) for (const g of [k.geo, k.far]) if (g && !g.attributes.aSway) g.setAttribute('aSway', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(k.sway), 1));
  // the mist off the saunas is a place: one long reach of the river
  for (let i = 0; i < 34; i++) { const s = 138 + rnd() * 112; mist.push([s, (rnd() * 2 - 1) * 1.15, .5 + rnd() * .9, 5 + rnd() * 6, .34 * pale(s) + .05]); } for (let i = 0; i < 16; i++) mist.push([rnd() * R.LENGTH, (rnd() < .5 ? -1 : 1) * (1 + rnd() * .4), .5 + rnd() * .8, 4 + rnd() * 4, .13]);
  for (const [s, uf, y, r, a] of mist) { const L = daylight(s, R), c = L.fog; P.push({ at: [R.cx(s) + uf * R.halfW(s), R.surfY(s) + y, -s], go: [0, 0, 0], r0: r, r1: r, a, seed: rnd() * .3 + .12, col: [.55 + c[0] * .5, .55 + c[1] * .5, .6 + c[2] * .5], life: 0 }); }
  return { shore, movers, boats, feet, plants, rocks: [...rocks].map(([k, b]) => ({ s: (k + .5) * CHUNK, g: b.geo() })), P, F, BM, fires, trails: K.trails, bits: K.bits, ridge: ridges(R) };
}
/** one arch of the old post road, moss and all. Its piers are where the level's are, and the bank comes up to meet both ends */
function stoneBridge(b, rnd, hw, K) {
  const G = ['#b5aa9c', '#a59b90', '#c2b6a6', '#998f86'], CL = 17, MORTAR = '#6d5a4a', top = 7.1, D = 2, A0 = hw + .1, y0 = 3.35, H = 3.2, END = hw + 9, faces = K.phone ? [D] : [-D, D], [qa, qh] = K.phone ? [6, 4] : [9, 6], { R } = K;
  const bank = x => R.ground(R.cx(BRIDGE) + x, -BRIDGE) - R.surfY(BRIDGE), Y = x => y0 + H * Math.sqrt(Math.max(0, 1 - (x / A0) ** 2)), N = 26, X = i => mix(-A0, A0, i / N);
  // the piers, up to where the arch springs
  for (const k of [-1, 1]) { for (let r = 0; r < 4; r++) for (let i = 0; i < 2; i++) for (const z of [-1.05, 1.05]) b.chunk(k * (hw + 1.5) + (i - .5) * 1.6, -1.6 + r * 1.42, z, .98, .82, 1.12, G[(r * 3 + i + (z > 0) * 2) % 4], CL, .66, qa, qh); for (const z of [-1.05, 1.05]) b.chunk(k * (hw + 1.75), 3.42, z, 1.95, .36, 1.16, G[2], CL, .5, qa + 2, qh); b.foot(k * (hw + 1.5), 1.9, 1.3); b.foot(k * (hw + 1.5), -1.9, 1.3); }
  for (const z of faces) {
    for (let i = 0; i < N; i++) { const a = z > 0 ? [X(i), X(i + 1)] : [X(i + 1), X(i)]; b.quad([a[0], Y(a[0]) + .1, z * .93], [a[1], Y(a[1]) + .1, z * .93], [a[1], top + .4, z * .93], [a[0], top + .4, z * .93], MORTAR, KIND.STONE); }
    // cut stones round the arch, each square to it, and the wall in courses from there to the corner stones, right down into the grass
    const n = 21; for (let i = 0; i < n; i++) { const a = PI * (i + .5) / n, x = Math.cos(a) * A0, y = y0 + H * Math.sin(a), nx = Math.cos(a) / A0, ny = Math.sin(a) / H, l = Math.hypot(nx, ny), w = PI / n * Math.hypot(Math.sin(a) * A0, Math.cos(a) * H) / 2; b.move(x, y, z, 0, 0, Math.atan2(-nx / l, ny / l)); b.chunk(0, .44, 0, w * 1.04, i === n >> 1 ? .74 : .56, .30, i === n >> 1 ? '#cdbfa8' : G[(i * 3 + 1) % 4], CL, .7, qa, qh); b.pop(); }
    for (const k of [-1, 1]) for (let r = 0; r < 11; r++) { const y = 7.05 - r * .74, u = (y - y0) / (H + .95), a = u > 1 ? 0 : u > 0 ? (A0 + .95) * Math.sqrt(1 - u * u) - .12 : y > 2.9 ? A0 + .75 : hw + 3.0, e = END - (r % 2 ? .95 : .55), m = Math.max(1, Math.round((e - a) / 1.36)), w = (e - a) / (m + (r % 2 ? .5 : 0)); let x = a;
      for (let i = 0; i <= m && x < e - .05; i++) { const g = Math.min(e - x, r % 2 && !i ? w * .5 : w), c = x + g / 2; x += g; if (y + .4 < bank(k * c) - .1) continue; b.chunk(k * c, y, z * .95, g * .53, .41, .30, G[(i * 5 + r * 3 + (k > 0 ? 1 : 0)) % 4], CL, .62, qa, qh); } } }
  // the corners: long one, short one, all the way down
  for (const k of [-1, 1]) for (let r = 0; r < 9; r++) { const y = 7.02 - r * .93, l = r % 2 ? .82 : .58; if (y + .5 > bank(k * END) - .2) b.chunk(k * (END + .12 - l), y, 0, l, .52, D + .34, G[(r * 3 + 2) % 4], CL, .5, qa + 2, qh); }
  for (let i = 0; i < N; i++) { const x0 = X(i), x1 = X(i + 1); b.quad([x0, Y(x0) + .1, -D], [x1, Y(x1) + .1, -D], [x1, Y(x1) + .1, D], [x0, Y(x0) + .1, D], '#8f857a', CL, null, .7); }
  for (const k of [-1, 1]) b.box(k > 0 ? hw + .2 : .2 - END, -1.5, -D * .93, k > 0 ? END - .2 : -hw - .2, top + .4, D * .93, MORTAR, KIND.STONE); b.box(-END - .3, top + .4, -D - .1, END + .3, top + .62, D + .1, '#a39684', CL);
  { const n = 30; for (const z of [-D, D]) for (let i = 0; i < n; i++) { const x = mix(.6 - END, END - .6, i / (n - 1)); b.chunk(x, top + .95, z, .68, .42, .30, G[(i * 5) % 4], CL, .66, qa, qh); if (rnd() < .4) b.oval(x, top + 1.34, z, .5, .10, .26, '#6d8a3a', 8, 8, 5); } }
  // and the road goes down into the meadow behind a shoulder of grass
  for (const k of [-1, 1]) { const st = [[-1.7, -.6, .2], [-.4, 3.9, 1.1], [1.6, 6.6, 1.9], [4.5, 7.2, 2.3], [9, 5.2, 2.3], [15, 2.4, 2.2]], S = st.map(([d, h, w]) => { const x = k * (END + d), g = bank(x) - .5, t = Math.max(g + .1, h); return [[-w - (t - g) * .95 - .8, g], [-w - (t - g) * .34, mix(g, t, .62)], [-w * .7, t - .08], [0, t], [w * .7, t - .08], [w + (t - g) * .34, mix(g, t, .62)], [w + (t - g) * .95 + .8, g]].map(([z, y]) => [x, y, z]); });
    for (let i = 0; i + 1 < S.length; i++) for (let j = 0; j < 6; j++) { const q = [S[i][j], S[i][j + 1], S[i + 1][j + 1], S[i + 1][j]]; if (k < 0) q.reverse(); b.quad(...q, ['#7f9a3e', '#789339', '#86a040'][(i + j) % 3], 8); }
    for (let i = 0; i < 26; i++) { const f = rnd() * 3.6, a = f | 0, j = 3 + rnd() * 3, c = j | 0, P = S[a][c], Q = S[a + 1][Math.min(6, c + 1)], x = mix(P[0], Q[0], f - a), y = mix(P[1], Q[1], f - a), z = mix(P[2], Q[2], f - a), l = .4 + rnd() * .5; b.tri([x - .09, y - .1, z], [x + .09, y - .1, z + .05], [x + (rnd() - .5) * .4, y + l, z + .15], ['#8fae4a', '#6f8c36', '#a3b552'][i % 3], 8); } }
  // somebody is always fishing off it
  for (const [x, a] of [[-3.2, .1], [3.8, -.2]]) { b.move(x, top + .62, D - .7, a); A.folk(b, rnd, { stand: 1, hat: 'bucket', pose: 'hold', face: 'shut', top: x < 0 ? '#3f7f5c' : '#c8452f' }); b.pop(); b.pole([x + .3, top + 1.6, D - .3], [x + .6, top + 2.6, D + 3.2], .035, .015, '#d8b04a', 0, 5); b.pole([x + .6, top + 2.6, D + 3.2], [x + .6, .3, D + 3.4], .012, .012, '#fffaf0', 0, 3); }
}

export function build(view, add, R, kit) {
  const { phone, sim } = view, shade = !phone, time = view.fallTime, away = phone ? 122 : 185, near = phone ? -70 : -46, W = sim.water;
  kit.signs(SIGNS); const K = kit.keep('all', () => shape(kit, R, phone)), pieces = Object.fromEntries(sim.pieces.list.map(p => [p.id, p])); for (const f of K.feet) kit.foot(f);
  const extra = (fill, g = new THREE.Group()) => { fill(Object.assign(Object.create(kit), { add: o => (g.add(o), o) })); return g; };

  // ── what stands and what moves ──
  const live = K.movers.map(k => { const q = { ...k, geos: [k.g], M: new THREE.Matrix4().copy(k.m), end: k.cue === 'rally' ? away : phone ? 95 : 150 }; if (k.beams || k.glow) { const g = q.o = add(extra(p => { if (k.beams && !phone) p.beams(k.beams); if (k.glow) p.flames(k.glow.map(f => ({ ...f, k: 0 })), false); })); g.matrixAutoUpdate = false; g.visible = false;
    if (k.dim && k.beams && !phone) { const m = g.children[0].material; m.uniforms.uK = q.uK = { value: 1 }; m.fragmentShader = 'uniform float uK; ' + m.fragmentShader.replace('* f.y', '* f.y * uK'); } } return q; });
  const shore = batch(add, kit.paint(), [...K.shore.map(k => ({ geos: [k.g], M: I0, end: away })), ...live], shade);
  const boats = batch(add, kit.paint({ soft: 1 }), K.boats.map(f => ({ geos: [f.g], M: new THREE.Matrix4(), end: away })), shade); boats.items.forEach((q, i) => { q.path = true; q.s = K.boats[i].s; q.r = 6; });
  const leaf = leaves(phone, time), green = batch(add, leaf, K.plants.flatMap(k => k.list.map((t, i) => ({ geos: k.far ? [k.geo, k.far] : [k.geo], at: k.at, end: Math.min(away, k.end || away), col: t[6], thin: i % 2 ? k.thin : 0, M: new THREE.Matrix4().compose(V.set(t[0], t[1], t[2]), Q.setFromEuler(E.set(0, t[5], 0)), S.set(t[3], t[4], t[3])) }))), shade);
  for (const { s, g } of K.rocks) kit.place(kit.mesh(g, { rock: 1 }), s, phone ? 63 : 31);

  // ── air ──
  const big = K.F.filter(f => !(phone && f.kind && f.w > 3)), lit = K.fires.slice(0, 4).map(at => ({ at: [at[0], at[1] - 1, at[2]], w: 1.75, h: 7, seed: .2, k: .3 })); kit.flames([...lit, ...big.map(f => ({ ...f, k: 0 }))], false); if (!phone) kit.beams(K.BM);
  // mist (life 0) lies on the water: its foot is soft, so the river never cuts it off in a line, and it thins out at the lens
  { const m = add(extra(p => p.puffs(K.P))).children[0].material; m.vertexShader = m.vertexShader.replace('varying vec3 vC;', 'varying vec3 vC; varying float vM;').replace('void main(){', 'void main(){ vM = aCo.w == 0. ? 1. : 0.;').replace('t = vP + f * 1.1;', 't = (vP + f * 1.1) * (1. - vM);');
    m.fragmentShader = m.fragmentShader.replace('varying vec3 vC;', 'varying vec3 vC; varying float vM;').replace('smoothstep(1.2, 4., vD)', 'mix(smoothstep(1.2, 4., vD), smoothstep(5., 17., vD) * smoothstep(-.14, .22, q.y), vM)'); }
  // everything thrown runs on the clock of whatever threw it, and is only drawn near it
  const HOME = { siege: 405, rally: RALLY.s + 12, wall: 402, dip0: JETTIES[0].s, dip1: JETTIES[1].s }, clocks = {}; for (const n of [...Object.keys(HOME), 'moose']) clocks[n] = { value: n === 'rally' || n === 'wall' ? -99 : 0 };
  const thrown = [], by = new Map(); for (const q of K.trails) { const k = 'puff|' + q.cue; by.has(k) ? by.get(k).push(q) : by.set(k, [q]); } for (const q of K.bits) { const k = q.kind + '|' + q.cue; by.has(k) ? by.get(k).push(q) : by.set(k, [q]); }
  for (const [k, list] of by) { const [kind, cue] = k.split('|'); thrown.push({ s: HOME[cue], o: add(kind === 'puff' ? extra(p => p.puffs(list, clocks[cue])) : bits(kind, phone ? list.filter((_, i) => i % 2) : list, clocks[cue])) }); }

  // ── the hills a long way back, and the sun on them ──
  add(new THREE.Mesh(K.ridge, ridgeMat())).renderOrder = 7;
  const sunU = { uC: { value: new THREE.Vector3() }, uK: { value: 0 } }, sun = add(new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.ShaderMaterial({ uniforms: sunU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: 'varying vec2 q; void main(){ q = position.xy / 60.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 q; uniform vec3 uC; uniform float uK; void main(){ float r = length(q); if (r > 1.) discard; gl_FragColor = vec4(uC * uK * (smoothstep(.115, .100, r) * 1.6 + .30 * exp(-r * 7.) * (1. - r)), 1.);\n#include <colorspace_fragment>\n}' }))); sun.frustumCulled = false; sun.renderOrder = 8;

  // where the stone is going to come down: dark on the water, and darker
  const RN = 18, dark = new THREE.BufferGeometry(), dp = new Float32Array((RN * 3 + 1) * 3), di = [], da = new Float32Array(RN * 3 + 1); for (let r = 0; r < 3; r++) for (let i = 0; i < RN; i++) { da[1 + r * RN + i] = r === 2 ? 0 : 1; const j = (i + 1) % RN, a = 1 + r * RN; if (!r) di.push(0, 1 + j, 1 + i); else di.push(a - RN + i, a - RN + j, a + i, a - RN + j, a + j, a + i); } da[0] = 1;
  dark.setIndex(di); dark.setAttribute('position', new THREE.BufferAttribute(dp, 3)); dark.setAttribute('aA', new THREE.BufferAttribute(da, 1)); const darkU = { uK: { value: 0 } }, spot = add(new THREE.Mesh(dark, new THREE.ShaderMaterial({ uniforms: darkU, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'attribute float aA; varying float a; void main(){ a = aA; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying float a; uniform float uK; void main(){ gl_FragColor = vec4(.01, .05, .07, a * uK); }' }))); spot.frustumCulled = false; spot.renderOrder = 4;

  now = { rafts: [] }; const X0 = new THREE.Matrix4(), X1 = new THREE.Matrix4(), DOWN = new THREE.Matrix4().makeTranslation(0, -SINK, 0), last = { t: null };
  const update = (dt, t) => {
    const lens = view.camera, cs = -lens.position.z, step = last.t === null ? 0 : clamp(t - last.t, 0, .1); last.t = t;
    // the race's clocks. A piece that has not started yet stands still; one that has finished runs on by itself, for whoever looks back
    for (const n in clocks) { const p = pieces[n]; if (!p) continue; if (p.on >= 0 && !p.done) clocks[n].value = n === 'rally' ? p.tau - RALLY.lead : n === 'wall' ? p.tau - WALL.lead : p.tau + p.run * (p.every || 0); else if (p.on >= 0) clocks[n].value += step; }
    const turned = view.eye?.turned || !view.chasing, lo = turned ? -90 : -6; for (const q of [shore, boats, green]) q.look(cs, lo);
    for (const k of live) { if (!k.near) { shore.show(k, false); if (k.o) k.o.visible = false; continue; } const sec = k.cue ? clocks[k.cue].value : t, q = k.path(sec); shore.show(k, !!q); if (k.o) k.o.visible = !!q; if (!q) continue;
      X0.compose(V.set(q.x || 0, q.y || 0, q.z || 0), Q.setFromEuler(E.set(q.rx || 0, q.ry || 0, q.rz || 0, k.order || 'YXZ')), Array.isArray(q.s) ? S.set(...q.s) : S.setScalar(Math.max(1e-3, q.s ?? 1))); if (k.pre) X0.premultiply(k.pre(sec)); k.M.multiplyMatrices(k.m, X0); shore.mesh.setMatrixAt(k.id, k.M); if (k.o) { k.o.matrix.copy(k.M); k.o.matrixWorldNeedsUpdate = true; if (k.uK) { V.setFromMatrixColumn(k.M, 0).normalize(); S.setFromMatrixPosition(k.M).sub(lens.position).normalize(); k.uK.value = k.dim(sec) * clamp(1.4 + 2 * V.dot(S), 0, 1); k.o.children[0].visible = k.uK.value > .01; } } }
    now.rafts.forEach((g, i) => { const q = boats.items[i], on = g.visible && q.near; boats.show(q, on); if (on) boats.mesh.setMatrixAt(q.id, X1.compose(g.position, g.quaternion, ONE).multiply(DOWN)); });
    for (const f of thrown) f.o.visible = f.s - cs > -14 && f.s - cs < 95;
    const L = daylight(-view.focus.z, R); if (L.disc) { V.set(...L.disc).normalize(); sun.position.copy(lens.position).addScaledVector(V, 400); sun.quaternion.copy(lens.quaternion); sunU.uC.value.set(...L.sun); sunU.uK.value = L.ball; sun.visible = L.ball > .02; }
    const sg = pieces.siege, b = sg.bodies[2].at, c = sg.tau, up = sg.on >= 0 && !sg.done && c > 2.2 && c < 4.15; spot.visible = up; if (up) { const f = clamp((c - 2.2) / 1.95, 0, 1), r = mix(3.4, 1.7, f); darkU.uK.value = .22 + .5 * f; const put = (i, x, z) => { dp[i * 3] = x; dp[i * 3 + 1] = W.height(x, z) + .10; dp[i * 3 + 2] = z; }; put(0, b.x, b.z); for (let k = 0; k < 3; k++) for (let i = 0; i < RN; i++) { const a = i / RN * 2 * PI, q = r * (k + 1) / 3; put(1 + k * RN + i, b.x + Math.cos(a) * q, b.z + Math.sin(a) * q); } dark.attributes.position.needsUpdate = true; }
  };
  return { update, free() { now = null; } };
}
// everything below is drawn in build: these only say so, and say where the water meets it
const empty = wet => { const o = new THREE.Object3D(); if (wet) o.userData.wet = wet; return o; };
export const raft = r => { const o = empty([{ x: 0, y: -SINK, z: 0, L: r.hx, H: r.hz, dx: 1, dz: 0 }]); now.rafts[r.i] = o; return o; };
export const piece = (id, i) => id === 'moose' ? empty([[-.34, .75], [.36, -.88], [.34, .82], [-.36, -.95]].map(([x, z]) => ({ x, y: .72, z, r: .16 }))) : id === 'wall' ? empty([{ x: 0, y: 0, z: 0, L: 1.06, H: .38, dx: 0, dz: 1 }]) : false;
export const marks = (i, m) => false;
export const scatter = () => false;
