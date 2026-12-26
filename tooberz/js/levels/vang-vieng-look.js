// What Vang Vieng looks like up close. Manual: LOOKS.md. Who and what is in it: vang-vieng-things.js.
// This file puts them where the level says they are, and moves what moves by the race's own clocks.
import * as THREE from '../../vendor/three.module.min.js';
import { KIND, reeds, mix } from '../look-kit.js?v=25';
import { heading, placed, smooth } from '../parts.js?v=25';
import { BARS, BARLIST, BRIDGE, SLIDE, STREET, SALOON, LEDGE, ROOF, ROW, TOWERS, town, inside, mud, jungle, party } from './vang-vieng.js?v=25';
import { CANE, CANE2, OLD, CREAM, PINK, TEAL, SUNNY, RED, BLUE, PLUM, INK, COLOURS, small, clump, guest, tin, bucket, cane, lash, board, line, flag, lantern, ring, bar, gantry, pontoon, spring, deck, karst, bamboo, banana, giant, fernleaf, taro, shrub, balloon, shop, moped, tuktuk, buffalo, buffaloHead, raft as rig, leaf, chandelier, thatch } from './vang-vieng-things.js?v=25';
const { TRIM, BOARD, PLANK, WOOD, CLOTH, CLAY, PAINT, NEON, TIN, GLASS, SIGN } = KIND, PI = Math.PI, { sin, cos } = Math;

// ── the ground ─────────────────────────────────────────────────────────────
export const ground = {
  colour(s, d, h) {
    if (inside(s) > .5) return d < -.2 ? '#5a3a20' : d < LEDGE ? '#8a5c38' : '#6a3a26';
    if (town(s) > .5) return d < -.2 ? '#6a4526' : d < 5.6 ? '#a8744a' : d < 13 ? '#9a6236' : '#6f8a3a';
    if (mud(s) > .3) return d < 1.4 ? '#7a4a26' : h > 6 ? '#5f8f3a' : '#a8642e';
    if (d < -.6) return '#5f6a44';
    if (jungle(s) > .5) return d < 1 ? '#7a6240' : h > 3.6 ? '#4f8a34' : '#416f2e';
    return d < 2.2 ? '#dcc088' : d < 5 ? mix(0, 1, party(s)) > .5 ? '#cba66c' : '#9abf50' : '#6fa53e';
  },
  glsl: `float S = -vG.z; if (S > ${STREET - 1}.) { if (d > 0. && d < 5.6) { float r = floor(S / .42), f = fract(S / .42); col *= (.80 + .34 * gh(vec2(r, floor(vG.x * .35)))) * mix(.40, 1., smoothstep(.0, .12, f)); } else col *= .84 + .3 * gn(vG.xz * 1.3); }
  else if (S > ${SLIDE - 8}.) { float r = gn(vec2(vG.x * .9 + vG.y * .3, vG.y * 2.2)); col *= .72 + .5 * r; col = mix(col, vec3(.80, .46, .20), smoothstep(.64, .78, gn(vec2(S * 1.7, h * .35))) * .45 * step(.5, h)); }
  else if (S > 258. && d > .2) { float g = gn(vG.xz * 1.3 + vG.y * .9), e = gn(vec2(S * .55, h * 1.3)); col *= .58 + .80 * g; col = mix(col, vec3(.34, .22, .12), smoothstep(.52, .72, e) * .6 * (1. - smoothstep(2.6, 4., h))); }
  else if (d > 1.) { float g = gn(vG.xz * 1.9) * .6 + gn(vG.xz * 7.) * .4; col = mix(col * vec3(.66, .80, .58), col * vec3(1.20, 1.14, .92), g); }
  else col *= .9 + .2 * gn(vG.xz * 9.);`,
};

// ── the boards ─────────────────────────────────────────────────────────────
// painted by whoever was around, with what was left in the pot
const HANDS = ['"Marker Felt", "Comic Sans MS", "Chalkboard SE", "Arial Black", sans-serif', '"Arial Black", "Liberation Sans", sans-serif', 'Rockwell, "DejaVu Serif", Georgia, serif'];
const FIT = (g, text, s, px, w, x, y, ink, font, line) => { g.font = `900 ${px}px ${font}`; const k = Math.min(1.15, w / g.measureText(s).width); text(s, px, x, y, ink, font, k, line); };
const barSign = ([, , name], i) => ({ id: 'bar' + i, w: 512, h: 112, worn: 1, draw(g, w, h, text) {
  const c = COLOURS[i % 6], light = c === SUNNY, ink = light ? '#8a1f4a' : CREAM, k = i % 4; g.fillStyle = c; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(0,0,0,.10)'; for (let y = 0; y < h; y += 28) g.fillRect(0, y, w, 3);
  if (k === 0) { g.strokeStyle = light ? '#ff7a3a' : SUNNY; g.lineWidth = 9; g.strokeRect(9, 9, w - 18, h - 18); } else if (k === 1) for (let x = 14; x < w; x += 32) for (const y of [11, h - 11]) { g.fillStyle = [SUNNY, CREAM, PINK][(x / 32 | 0) % 3]; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); }
  else if (k === 2) { g.fillStyle = light ? PINK : SUNNY; g.beginPath(); g.arc(46, h / 2, 60, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(46, h / 2, 26, 0, 7); g.fill(); } else { g.fillStyle = light ? TEAL : 'rgba(255,255,255,.25)'; g.beginPath(); g.moveTo(w, 0); g.lineTo(w, h); g.lineTo(w - 90, h); g.lineTo(w - 40, 0); g.fill(); }
  const x = k === 2 ? w / 2 + 40 : k === 3 ? w / 2 - 26 : w / 2; FIT(g, text, name, 70, k === 2 ? 370 : k === 3 ? 380 : 450, x, h * .53, ink, HANDS[i % 3], light ? null : 'rgba(40,16,30,.55)');
} });
const shopSign = (name, i) => ({ id: 'shop' + i, w: 512, h: 112, worn: 2, draw(g, w, h, text) { const [a, b] = [['#8a2a1c', '#ffd98a'], ['#ffc832', '#5a1f1a'], ['#1f5f7a', '#fff2d4'], ['#fff2d4', '#8a2a1c'], ['#2f6a4a', '#ffe08a']][i % 5]; g.fillStyle = a; g.fillRect(0, 0, w, h); g.strokeStyle = b; g.lineWidth = 6; g.strokeRect(9, 9, w - 18, h - 18); FIT(g, text, name, 70, 440, w / 2, h * .54, b, i % 2 ? HANDS[2] : HANDS[1]); } });
const plain = (id, w, h, a, b, s, font = 1, px = .66) => ({ id, w, h, draw(g, W, H, text) { g.fillStyle = a; g.fillRect(0, 0, W, H); FIT(g, text, s, H * px, W * .88, W / 2, H * .54, b, HANDS[font]); } });
const NAMES = [...new Set(ROW.map(h => h.text))];
const signs = () => [
  { id: 'saloon', w: 1024, h: 224, worn: 1, draw(g, w, h, text) { g.fillStyle = '#4a1f14'; g.fillRect(0, 0, w, h); g.strokeStyle = SUNNY; g.lineWidth = 12; g.strokeRect(16, 16, w - 32, h - 32); g.lineWidth = 4; g.strokeRect(34, 34, w - 68, h - 68); FIT(g, text, 'SALOON', 180, 830, w / 2, h * .54, SUNNY, HANDS[2], '#a8301c'); } },
  { id: 'mudstreet', w: 1024, h: 224, worn: 2, draw(g, w, h, text) { g.fillStyle = '#6a3a1e'; g.fillRect(0, 0, w, h); FIT(g, text, 'MUD STREET', 150, 900, w / 2, h * .53, '#ffd98a', HANDS[2], '#2a140c'); g.fillStyle = '#b8743c'; for (let i = 0; i < 26; i++) { const x = (i * 137) % w; g.fillRect(x, h - 26 - (i * 53) % 40, 16 + (i * 31) % 40, 80); } } },
  { id: 'buffalo', w: 1024, h: 112, draw(g, w, h, text) { g.fillStyle = '#8a3a26'; g.fillRect(0, 0, w, h); FIT(g, text, 'THE MUDDY BUFFALO', 78, 900, w / 2, h * .55, CREAM, HANDS[2]); } },
  { id: 'again', w: 1024, h: 112, draw(g, w, h, text) { g.fillStyle = '#3a1a10'; g.fillRect(0, 0, w, h); FIT(g, text, 'SAME AGAIN?', 84, 800, w / 2, h * .55, SUNNY, HANDS[2]); } },
  ...BARLIST.map(barSign), ...NAMES.map(shopSign),
  plain('swing', 512, 112, PINK, CREAM, 'SWING!', 0, .8), plain('fizzy', 512, 112, SUNNY, '#a81f3a', 'FIZZY GRANDE', 0), plain('grill', 512, 112, RED, CREAM, 'ON A STICK', 0), plain('piano', 512, 112, '#5a2a1c', '#ffd98a', 'REQUESTS? NO', 2),
  plain('jump', 512, 112, CREAM, '#a81f3a', 'JUMP HERE', 0), plain('dont', 512, 112, '#a81f3a', CREAM, 'NOT HERE', 0), plain('tubes', 512, 112, TEAL, CREAM, 'TUBES >>>', 1), plain('sorry', 512, 112, CREAM, '#5a3018', 'ROAD CLOSED', 2),
];

// everything the level's own list puts on the banks is drawn in build. Not the rope trees: they are the kit's
export const marks = () => false;
const ME = { };                                            // geometry the pieces share
export function scatter(i, kind, kit) {
  const K = (n, f) => kit.keep(n, f), r = n => kit.rnd(n), P = kit.phone;
  if (i === 0) return { near: K('bamboo', () => [1, 2].map(n => bamboo(r(n)))), far: K('bamboo far', () => bamboo(r(3), true)), at: P ? 30 : 60 };
  if (i === 1) return { near: K('banana', () => [1, 2].map(n => banana(r(n)))), far: P ? null : K('banana far', () => banana(r(3), true)), at: P ? 60 : 55, end: P ? 80 : 130, cast: !P };
  if (i === 2 || i === 6) return { near: K('giant', () => [1, 2].slice(0, P ? 1 : 2).map(n => giant(r(n), P))), far: P ? null : K('giant far', () => giant(r(3), true)), at: 70 };
  if (i === 3) return { near: K('fern', () => [fernleaf(r(1)), fernleaf(r(2))]), end: P ? 45 : 80, cast: false };
  if (i === 4) return { near: K('reeds', () => reeds(r(1), '#9cc04c')), end: P ? 60 : 90, cast: false };
  if (i === 5) return { near: K('shrub', () => [shrub(r(1)), shrub(r(2))].slice(0, P ? 1 : 2)), end: P ? 90 : 150, cast: false };
}
export const raft = (r, kit) => kit.build(b => rig(b, kit.rnd(Math.round(r.home) + 3), r.look, Math.round(r.home) % 6), { at: 'float' });

export function piece(id, i, body, kit) {
  const land = (n, f, o) => kit.mesh(kit.keep(n, () => kit.build(f, { at: 'land' })), o);
  if (id === 'board') {                                    // it gives when you land on it, and it takes a moment to calm down
    const g = new THREE.Group(), top = land('spring', spring), base = kit.mesh(kit.keep('pontoon', () => kit.build(pontoon, { at: 'float' })), { cast: false }), hinge = new THREE.Group(); hinge.position.set(0, .2, 1.45); top.position.set(0, -.2, -1.45); hinge.add(top); g.add(base, hinge); g.userData.wet = [{ x: 0, y: -.1, z: 0, L: 1.6, H: 1.6 }];
    g.userData.tick = (t, dt, p) => { const q = kit.sim.clock - p.board.hit, a = q >= 0 && q < 2.4 ? Math.exp(-q * 2.6) : 0; hinge.rotation.x = -.30 * a * cos(q * 17) + .012 * sin(t * 2.1 + p.s); base.rotation.x = .05 * a * sin(q * 11); };
    return g;
  }
  if (id === 'deck') {
    if (!i) return land('deck', b => deck(b, 2.75, 1.55));
    const k = body.rope; return land('rope' + k, b => { for (const s of [-1, 1]) { b.gloss = 0; b.pole([s * 2.65, 0, 0], [s * 2.65, -6.4, 0], .065, .065, '#f0dcae', CLAY, 6); for (let j = 0; j < (kit.phone ? 0 : 9); j++) b.pole([s * 2.65, -.5 - j * .65, 0], [s * 2.65, -.62 - j * .65, 0], .085, .085, '#c9a86a', CLAY, 6); for (let j = 0; j < 3; j++) b.oval(s * 2.65, -2.4 - j * 1.3, 0, .15, .15, .15, COLOURS[(j * 2 + (k > 0 ? 1 : 0)) % 6], CLAY, 7, 5); } });
  }
  if (id === 'buffalo') {
    const g = new THREE.Group(), trunk = land('buffalo', buffalo, { soft: 1 }), head = land('buffalo head', buffaloHead, { soft: 1 }), neck = new THREE.Group(); neck.position.set(0, .82, 1.72); neck.add(head); g.add(trunk, neck); g.userData.wet = [{ x: 0, y: -.1, z: .1, L: 1.75, H: 1.1 }];
    // chewing, and turning to see who that is
    g.userData.tick = (t, dt, p, body) => { const c = kit.view.camera.position, dx = c.x - body.at.x, dz = c.z - body.at.z, near = Math.hypot(dx, dz) < 26 ? 1 : 0, y = body.at.yaw, want = near * Math.max(-.9, Math.min(.9, Math.atan2(sin(Math.atan2(dx, dz) - y), cos(Math.atan2(dx, dz) - y)))); neck.rotation.y += (want - neck.rotation.y) * Math.min(1, (dt || 0) * 3); neck.rotation.x = .05 * sin(t * 1.4 + i) - .10 * near; neck.rotation.z = .03 * sin(t * 6.3 + i); };
    return g;
  }
  if (id === 'doors') return land('leaf' + body.k, b => leaf(b, body.w, body.h, body.k));
}

// ── everything that stands still ───────────────────────────────────────────
export function build(view, add, R, kit) {
  const { phone, sim } = view, rnd = kit.rnd(31), D = placed(R); small(phone); kit.signs(signs());
  const X = (s, side, d) => R.cx(s) + side * (R.halfW(s) + d), G = (s, side, d) => R.ground(X(s, side, d), -s), Y = s => R.surfY(s);
  const bits = [], put = (s, side, d, draw, o = {}) => bits.push({ s, draw, x: X(s, side, d), y: (o.wet ? Y(s) : G(s, side, d)) + (o.y || 0), yaw: heading(R, s) + (o.yaw ?? -side * PI / 2), k: o.k || 1, roll: o.roll || 0, pitch: o.pitch || 0 }), across = (s, draw, o = {}) => bits.push({ s, draw, x: R.cx(s), y: Y(s) + (o.y || 0), yaw: heading(R, s), k: 1, roll: 0, pitch: 0 }), at = (m, draw) => bits.push({ s: m.s, draw, x: m.x, y: m.y, yaw: m.yaw, k: m.k, roll: 0, pitch: 0 });
  const only = (m, s, near, far) => { add(m); view.banks.push({ m, s, near, far }); return m; }, crowd = (s, side, d, n, o = {}) => { for (let i = 0; i < n; i++) put(s + (i - (n - 1) / 2) * 1.05 + .3 * sin(i * 3 + s), side, d + .8 * Math.abs(sin(i * 5 + s)), b => guest(b, rnd, o), { yaw: -side * (PI / 2 + .5 * sin(i * 2.3 + s)), k: .94 + .14 * rnd() }); };

  // 1. the towers. Near ones a stretch at a time; and the ones behind them, which the mist does most of the work on
  { const LEN = phone ? 260 : 180, by = new Map(); for (const [j, m] of D.marks.filter(m => m.tower).entries()) { const k = Math.floor(m.s / LEN); by.has(k) ? by.get(k).push([m, j]) : by.set(k, [[m, j]]); }
    for (const [k, some] of by) { const o = only(kit.mesh(kit.keep('towers ' + k, () => kit.build(b => { for (const [m, j] of some) { const [, , , h, r] = TOWERS[j]; b.move(m.x, m.y, m.z, j * 1.7); karst(b, kit.rnd(70 + j), h, r); b.pop(); } })), { cast: false }), (k + .5) * LEN, -80 - LEN / 2, 250 + LEN / 2); o.renderOrder = 8; }
    const far = only(kit.mesh(kit.keep('range', () => kit.build(b => { const q = kit.rnd(7); for (let i = 0; i < 26; i++) { const s = -40 + i * 31 + 14 * q(), side = i % 2 ? 1 : -1, d = 105 + 85 * q(), h = 70 + 70 * q(); b.move(X(s, side, d), -26 + Y(s), -s, i); karst(b, q, h, h * (.24 + .10 * q()), 1); b.pop(); } })), { cast: false }), 320, -900, 900); far.renderOrder = 8; }

  // 2. the bars, and what is on the river in front of them
  for (const m of D.marks) {
    if (m.bar !== undefined) { const [, side, , up] = BARLIST[m.bar]; at(m, b => bar(b, kit.rnd(200 + m.bar), m.bar, up, side)); }
    else if (m.gantry) at(m, b => gantry(b, kit.rnd(90), 8.3, 3.7));
    else if (m.tuktuk) at(m, b => tuktuk(b, kit.rnd(m.s | 0), [RED, TEAL, BLUE][(m.s | 0) % 3]));
    else if (m.shop !== undefined) { const h = ROW.find(h => h.s === m.s && h.side === m.side); at(m, b => shop(b, kit.rnd(300 + (m.s | 0) + (m.side > 0 ? 7 : 0)), { ...h, sign: NAMES.indexOf(h.text), lit: h.s > 545 })); }
  }
  for (let s = 102, i = 0; s < 236; s += 13, i++) if (!R.level.decks.some(d => Math.abs(d.s - s) < 6)) { const w = R.halfW(s) + 1.4; across(s, b => { const A = [-w, 8.4, 0], B = [w, 8.4, .6]; for (const k of [-1, 1]) cane(b, [k * w, -1.4, k > 0 ? .6 : 0], [k * w, 8.7, k > 0 ? .6 : 0], .10, CANE2); line(b, A, B, 2.2, phone ? 15 : 25, flag(b, A, B)); }); }
  // tubes for hire, the way in, and the first people who are not going anywhere
  put(-6, 1, 3, b => { for (let i = 0; i < 3; i++) for (let j = 0; j < 5 - i; j++) ring(b, -2.6 + j * 1.35 + i * .66, .30 + i * .40, 0, .62, COLOURS[(i * 2 + j) % 6], 0, PI / 2); board(b, 'tubes', 0, 2.5, -.9, 1.9, .42, -.05); for (const x of [-1.6, 1.6]) cane(b, [x, -.4, -1], [x, 3.1, -1], .09, OLD); }); put(4, -1, 3.2, b => { for (let j = 0; j < 4; j++) for (let i = 0; i < 4 - (j % 2); i++) ring(b, -1.5 + j * 1.3, .28 + i * .38, .3 * (j % 2), .60, COLOURS[(i + j) % 6], 0, PI / 2); });
  crowd(-2, -1, 2.2, 4); crowd(12, 1, 2, 4); crowd(24, -1, 1.8, 3); crowd(36, 1, 2, 3);
  for (const [s, side, n] of [[52, 1, 3], [82, -1, 4], [118, -1, 4], [131, -1, 3], [148, 1, 4], [176, 1, 4], [206, 1, 4], [206, -1, 3], [212, -1, 3], [232, 1, 4]]) crowd(s, side, 1.6, phone ? n - 1 : n);
  for (const [s, side] of [[20, 1], [74, -1], [98, -1], [131, 1], [174, -1], [206, 1]]) put(s, side, 4.4, b => { for (let j = 0; j < 3; j++) ring(b, -.9 + j * .9, .34, 0, .52, COLOURS[(j + s) % 6], .3 * j, .25); });
  for (const [s, side, id] of [[108, 1, 'jump'], [121, -1, 'dont'], [164, -1, 'jump'], [201, 1, 'dont']]) put(s, side, 1.4, b => { cane(b, [-.9, -.6, 0], [-.9, 2.7, 0], .06, OLD, 0); cane(b, [.9, -.6, 0], [.9, 2.7, 0], .06, OLD, 0); board(b, id, 0, 2.2, .1, 1.25, .30, .06); }, { yaw: -side * .9 });

  // 3. the bridge: one plank wide, and somebody is always standing on it
  across(BRIDGE, b => { const hw = R.halfW(BRIDGE), W = hw + 5, n = phone ? 12 : 22, y = x => 4.35 + .5 * (x / W) ** 2 * (1 - .3 * cos(x * .9)); for (let i = 0; i < n; i++) { const a = -W + 2 * W * i / n, c = a + 2 * W / n; b.quad([a, y(a), 1], [c - .06, y(c), 1], [c - .06, y(c), -1], [a, y(a), -1], i % 3 ? CANE : '#e8c670', PLANK); b.quad([a, y(a) - .12, 1], [c, y(c) - .12, 1], [c, y(c), 1], [a, y(a), 1], OLD, PLANK); }
    for (const j of [-1, 1]) for (let i = 0; i < 8; i++) { const a = -W + W * i / 4, c = a + W / 4; cane(b, [a, y(a) + 1.05, j], [c, y(c) + 1.05, j], .06, CANE, 0); cane(b, [a, y(a), j], [a, y(a) + 1.15, j], .06, OLD, 0); b.beam([a, y(a) + 1.05, j], [c, y(c) + .05, j], .05, CANE2, CLAY); }
    for (const k of [-1, 1]) { for (const j of [-1, 1]) cane(b, [k * (hw - 3.2), -3, j * .9], [k * (hw - 3.2), y(hw - 3.2) + 1.2, j * .9], .16, CANE2); cane(b, [k * (hw - 3.2), .9, -.9], [k * (hw - 3.2), 4, .9], .08, OLD, 0); cane(b, [k * (hw - 3.2), .9, .9], [k * (hw - 3.2), 4, -.9], .08, OLD, 0); for (const j of [-1, 1]) lash(b, k * (hw - 3.2), 4.3, j * .9, .24); }
    for (const [x, o] of [[-4.4, { do: 'rail' }], [-2.6, { do: 'wave' }], [.4, { do: 'bucket' }], [1.6, { do: 'up' }], [4.2, { do: 'rail', hat: 'cone', skin: '#a86a42' }]]) { b.move(x, y(x), .55, (rnd() - .5) * .6); guest(b, rnd, o); b.pop(); } });

  // 4. the bank that has gone: tongues of mud, a tree in it, half a moped, and a man with a spade who has given up
  for (const [s, side, d, k] of [[447, 1, .8, 1.1], [453, -1, 1, 1.3], [459, 1, 1.4, 1.2], [464, -1, .8, 1], [469, 1, 1, 1.1], [474, -1, 1.2, .9]]) put(s, side, d, b => { b.gloss = .5; for (let i = 0; i < (phone ? 3 : 6); i++) clump(b, rnd, (i - 2.5) * .75 + rnd() * .5, G(s + (i - 2.5) * .75, side, d + rnd()) - G(s, side, d) - .10, rnd() * 1.4 - .6, k * (.34 + .34 * rnd()), ['#6b4a30', '#5a3c26', '#7a5636', '#8a8074'][i % 4], .6, 1); for (let i = 0; i < 3; i++) b.tube([[-1.4 + i, -.3, -.8], [-1 + i * 1.1, .5 + .3 * rnd(), .1], [-.7 + i * 1.3, .1, 1.1]], [.09, .07, .02], '#5a4028', WOOD, 5); });
  for (const [s, side, roll] of [[450, -1, .55], [466, 1, -.62], [478, 1, .4]]) put(s, side, 3.6, b => { b.pole([0, -1, 0], [.4, 6, .4], .36, .18, '#7a5c3e', WOOD, 7); for (let i = 0; i < (phone ? 7 : 14); i++) { const a = i * 2.4, q = 2 * Math.sqrt(i / 14); clump(b, rnd, .4 + cos(a) * q, 6.3 + .5 * sin(i * 2) - q * .3, .4 + sin(a) * q, 1 + rnd() * .5, ['#4f8a38', '#3f7a34', '#62a040'][i % 3], .62); } for (let i = 0; i < 5; i++) b.pole([0, -.4, 0], [cos(i * 1.3) * 1.5, .2 - rnd(), sin(i * 1.3) * 1.5], .16, .04, '#6a4a30', WOOD, 5); }, { roll, pitch: .35 });
  put(461, -1, 1.2, b => { b.move(0, .2, 0, .6, -.7, .3); moped(b, 0, 0, 0, 0, PINK); b.pop(); }); put(456, 1, 1.6, b => { guest(b, rnd, { do: 'rail', hat: 'cone', skin: '#a86a42', top: BLUE, legs: '#8a5a34', specs: false }); b.pole([.24, -.1, .5], [.24, 1.35, .46], .03, .03, OLD, TRIM, 5); }, { yaw: -1.1 }); put(471, 1, 1.5, b => { for (const x of [-.8, .8]) b.pole([x, -.6, 0], [x, 2, 0], .07, .06, '#8a5636', WOOD, 6); board(b, 'sorry', 0, 1.6, .1, 1.4, .34, -.12); }, { yaw: -.6 });
  crowd(476, -1, 1.8, 3);

  // 5. the town
  { const s = STREET + 1, w = R.halfW(s) + .9; across(s, b => { for (const k of [-1, 1]) { b.gloss = .2; b.pole([k * w, -1.6, 0], [k * w, 8.6, 0], .30, .24, '#8a5636', CLAY, 8); b.beam([k * w, 5.6, 0], [k * (w - 2), 7.5, 0], .22, '#8a5636', CLAY); lantern(b, '#ffb040', .32)([k * (w - .8), 6.4, .3], k + 1); } b.beam([-w - 1, 7.7, 0], [w + 1, 7.7, 0], .46, '#8a5636', CLAY); b.box(-5, 5.95, -.1, 5, 7.45, .1, '#6a3a1e', PLANK); b.sign('mudstreet', -4.9, 6, 4.9, 7.4, .12); for (const x of [-4, 4]) b.pole([x, 7.4, 0], [x, 7.8, 0], .05, .05, INK, TRIM, 4);
      // horns, off somebody who had finished with them
      b.gloss = .4; b.chunk(0, 8.3, .1, .36, .45, .3, CREAM, CLAY, .7, 9, 7); for (const k of [-1, 1]) b.tube([[k * .3, 8.55, .1], [k * 1.3, 8.7, .1], [k * 1.9, 9.4, .1]], [.17, .13, .03], CREAM, CLAY, 7); }); }
  for (let s = STREET + 10, i = 0; s < SALOON - 4; s += 11, i++) { const w = R.halfW(s) + 1; across(s, b => line(b, [-w, 6.6, 0], [w, 6.6, 0], 1.3, 6, lantern(b, [RED, SUNNY, '#ff7a3a', PINK], .30), .03, INK)); }
  for (const [s, side, n] of [[508, -1, 3], [530, 1, 3], [562, -1, 3], [580, 1, 4], [608, -1, 5], [616, 1, 5]]) crowd(s, side, 1.2, n);

  // 6. the saloon: the front of it, the room, and a full house
  { const hw = R.halfW(SALOON), W = hw + 6, C = '#b8502e', T = CREAM; across(SALOON, b => {
      for (const k of [-1, 1]) { const a = k > 0 ? hw + .1 : -W, c = k > 0 ? W : -hw - .1; b.box(a, -1, -.5, c, 6.9, .5, C, BOARD); const m = k * (hw + 3.1); b.box(m - 1.25, 1.9, .5, m + 1.25, 4.5, .62, T, CLAY); b.quad([m - 1.1, 2.05, .64], [m + 1.1, 2.05, .64], [m + 1.1, 4.35, .64], [m - 1.1, 4.35, .64], [.3, 1, 0], GLASS, [0, 0, 1, 1]); b.box(m - .05, 2.05, .62, m + .05, 4.35, .7, T, CLAY); b.box(m - 1.1, 3.15, .62, m + 1.1, 3.25, .7, T, CLAY);
        b.gloss = .25; b.box(k * hw - .42 + k * .3, -1.2, -.6, k * hw + .42 + k * .3, 6.9, .75, '#7a3a24', CLAY); b.box(k * hw - .56 + k * .3, 5.9, -.6, k * hw + .56 + k * .3, 6.2, .9, T, CLAY); lantern(b, '#ffb040', .36)([k * (hw + .35), 5.4, 1.3], k + 1); b.beam([k * (hw + .35), 5.45, .7], [k * (hw + .35), 5.45, 1.4], .08, INK); }
      // the balcony over the doors
      b.box(-W, 6.7, -.5, W, 6.95, 2, '#8a5636', PLANK); b.box(-W - .1, 6.5, 1.85, W + .1, 6.98, 2.05, T, CLAY); for (let i = 0; i <= (phone ? 12 : 26); i++) { const x = -W + 2 * W * i / (phone ? 12 : 26); b.gloss = .2; b.pole([x, 6.95, 1.95], [x, 7.75, 1.95], .06, .06, T, CLAY, 5); } b.box(-W, 7.75, 1.86, W, 7.9, 2.04, T, CLAY);
      for (let i = 0; i < (phone ? 7 : 13); i++) { const x = -W + 1 + (2 * W - 2) * i / (phone ? 6 : 12); if (Math.abs(x) < 3.4) continue; b.move(x + rnd() * .5, 6.95, .9 + rnd() * .5, (rnd() - .5) * .6); guest(b, rnd, { hat: ['cowboy', 'flower', '', 'cowboy', 'straw'][i % 5], do: ['up', 'wave', 'can', 'up', 'bucket'][i % 5] }); b.pop(); }
      // the front above it
      b.box(-W, 6.9, -.5, W, 12, .1, C, BOARD); b.box(-W * .62, 12, -.5, W * .62, 13.8, .1, C, BOARD); for (const k of [-1, 1]) b.tri([k * W * .62, 12, .08], [k * W * .62, 13.6, .08], [k * W * .86, 12, .08], C, BOARD); b.gloss = .25; b.box(-W - .3, 11.9, -.6, W + .3, 12.2, .5, T, CLAY); b.box(-W * .62 - .2, 13.7, -.6, W * .62 + .2, 14, .5, T, CLAY); for (let i = 0; i < (phone ? 8 : 17); i++) { const x = -W + .4 + (2 * W - .8) * i / (phone ? 7 : 16); b.box(x - .14, 11.45, .1, x + .14, 11.92, .42, T, CLAY); }
      b.box(-5.9, 8.75, .1, 5.9, 11.35, .34, '#3a1a10', PLANK); b.sign('saloon', -5.75, 8.85, 5.75, 11.25, .36, SIGN, [2.6, 2.2, 1.7]); b.sign('buffalo', -5, 12.4, 5, 13.45, .12, SIGN, [1.7, 1.5, 1.3]); for (let i = 0; i < 26; i++) { const f = i / 26 * 4, e = Math.floor(f), g = f - e, x = [-6.1 + 12.2 * g, 6.1, 6.1 - 12.2 * g, -6.1][e], y = [11.5, 11.5 - 2.9 * g, 8.6, 8.6 + 2.9 * g][e]; b.oval(x, y, .42, .17, .17, .17, i % 2 ? '#ffd35a' : '#ff8a3a', NEON, 6, 5); }
    });
    // the leaves hang on these
    for (let s = SALOON + 2.4, i = 0; s < 678; s += 8, i++) { const H = R.halfW(s) + LEDGE, l = 4; across(s, b => {
      for (const k of [-1, 1]) { const x = k * (H - .12), q = (a, c, y0, y1, col, kind) => b.quad([x, y0, k > 0 ? c : a], [x, y0, k > 0 ? a : c], [x, y1, k > 0 ? a : c], [x, y1, k > 0 ? c : a], col, kind, [k > 0 ? c : a, y0, k > 0 ? a : c, y1]); q(-l, l, .6, 2, '#7a3a24', PLANK); q(-l, l, 2, ROOF + .6, i % 2 ? '#c46a3a' : '#b85f36', BOARD); b.gloss = .25; b.box(Math.min(x, x - k * .16), 1.95, -l, Math.max(x, x - k * .16), 2.15, l, T, CLAY); b.box(k * (H - .75) - .22, .6, -l + .2, k * (H - .75) + .22, ROOF, -l + .7, '#8a4a2c', CLAY); lantern(b, '#ffc050', .26)([k * (H - 1.1), 5.2, -l + .5], i);
        // a gallery all along, and nobody up there is sitting down
        b.box(Math.min(k * H, k * (H - 1.7)), 4.9, -l, Math.max(k * H, k * (H - 1.7)), 5.1, l, '#8a5636', PLANK); b.box(k * (H - 1.7) - .07, 5.8, -l, k * (H - 1.7) + .07, 5.94, l, T, CLAY); for (let j = 0; j < (phone ? 5 : 11); j++) b.pole([k * (H - 1.7), 5.1, -l + .4 + j * 7.2 / (phone ? 4 : 10)], [k * (H - 1.7), 5.85, -l + .4 + j * 7.2 / (phone ? 4 : 10)], .05, .05, T, CLAY, 5);
        for (const z of phone ? [0] : [-2.6, 0, 2.4]) { b.move(k * (H - 1.1), 5.1, z + rnd() * .5, -k * (PI / 2 - .7)); guest(b, rnd, { hat: rnd() < .4 ? 'cowboy' : undefined, do: rnd() < .7 ? 'up' : 'wave' }); b.pop(); } }
      b.box(-H, ROOF + .5, -l, H, ROOF + .7, l, '#6a3a26', PLANK); b.box(-H, ROOF - .1, -l + .1, H, ROOF + .55, -l + .7, '#7a4a2e', PLANK); if (i % 2) { b.move(0, ROOF - 2.7, 0); chandelier(b, 1.9); b.pop(); } }); }
    across(671.5, b => { b.box(-13, -1, -.6, 13, ROOF + 1, 0, '#a84a2c', BOARD); b.box(-4.4, 6.1, 0, 4.4, 7.2, .16, '#3a1a10', PLANK); b.sign('again', -4.2, 6.2, 4.2, 7.1, .18); for (const y of [2.6, 3.5, 4.4]) { b.box(-5, y, 0, 5, y + .1, .5, '#8a5636', PLANK); for (let i = 0; i < (phone ? 9 : 20); i++) { b.gloss = .8; b.cyl(-4.7 + i * 9.4 / (phone ? 8 : 19), y + .1, .26, .13, y + .56, .10, 7, [RED, '#3cb06a', SUNNY, PLUM, TEAL, '#ff7a3a'][(i * 5 + (y * 2 | 0)) % 6], CLAY); } } });
    // on the floor: a piano that has been in the river, card tables, and a bar as long as the room
    put(631, 1, 2.3, b => { b.gloss = .4; b.box(-1.15, 0, -.45, 1.15, 1.7, .2, '#6a2f1c', PLANK); b.chunk(0, 1.74, -.1, 1.25, .08, .42, '#8a4a2c', CLAY, .3, 10, 4); b.box(-1.05, .85, .2, 1.05, .97, .6, '#fff8ea', TRIM); for (let k = 0; k < 11; k++) b.box(-.95 + k * .18, .97, .2, -.87 + k * .18, 1.02, .44, INK, TRIM); for (const x of [-.8, .75]) { b.cyl(x, 1.8, -.05, .06, 2.1, .06, 6, CREAM, CLAY); b.oval(x, 2.22, -.05, .09, .15, .09, '#ffcf6a', NEON, 6, 5); } b.cyl(0, 0, 1.2, .3, .5, .3, 9, '#8a5636', CLAY); b.move(0, .5, 1.2, PI); guest(b, rnd, { sit: 1, do: 'keys', hat: 'cowboy', top: CREAM }); b.pop(); });
    for (const [s, side] of [[633, -1], [641, 1], [649, -1], [657, 1]]) put(s, side, 1.9, b => { b.gloss = .3; b.cyl(0, 0, 0, .14, .78, .14, 8, '#6a4630', CLAY); b.cyl(0, .78, 0, .95, .88, .95, 14, '#b8783e', CLAY); tin(b, -.4, 1.02, .2, RED); tin(b, .45, 1.02, -.2, PLUM); bucket(b, .1, 1.06, .35, TEAL, 1.1); for (const [x, z, y] of [[-1.35, -.1, PI / 2], [1.35, 0, -PI / 2], [0, -1.3, 0]]) { b.cyl(x, 0, z, .28, .46, .28, 9, '#8a5636', CLAY); b.move(x, .46, z, y); guest(b, rnd, { sit: 1, hat: rnd() < .6 ? 'cowboy' : undefined, do: rnd() < .5 ? 'up' : 'can' }); b.pop(); } }); }

  const LEN = 62, by = new Map(); for (const p of bits) { const k = Math.floor(p.s / LEN); by.has(k) ? by.get(k).push(p) : by.set(k, [p]); }
  // twice: as it is, and the half of it that can be told from fifty metres off
  const heap = (b, some) => { for (const p of some) { b.move(p.x, p.y, -p.s, p.yaw, p.pitch, p.roll, p.k); p.draw(b); b.pop(); } }, CLOSE = LEN / 2 + (phone ? 15 : 52);
  for (const [k, some] of by) { const mid = (k + .5) * LEN; only(kit.mesh(kit.keep('bank ' + k, () => kit.build(b => phone ? b.coarse(.6, () => heap(b, some)) : heap(b, some)))), mid, kit.near - LEN / 2, CLOSE);
    small(phone, true); const m = kit.mesh(kit.keep('far ' + k, () => { const g = kit.build(b => b.coarse(.5, () => heap(b, some))); g.userData.wet = []; return g; }), { cast: false }); small(phone); only(m, mid, CLOSE, kit.far + LEN / 2); }

  // the green bit gets a roof: old trees leaning out over the water from both sides, and big wet leaves under them
  { const g = kit.keep('leaner', () => giant(kit.rnd(9))), list = []; for (let s = 262, i = 0; s < SLIDE - 6; s += phone ? 9 : 11.5, i++) { const side = i % 2 ? 1 : -1, d = 3 + 1.6 * rnd(); list.push({ s, side, x: X(s, side, d), y: G(s, side, d) - .3, tilt: .34 + .16 * rnd(), yaw: rnd() * 6, k: .82 + .3 * rnd() }); }
    const q = new THREE.Quaternion(), e = new THREE.Euler(), M = new THREE.Matrix4(), by = new Map(); for (const p of list) { const k = Math.floor(p.s / LEN); by.has(k) ? by.get(k).push(p) : by.set(k, [p]); }
    for (const [k, some] of by) { const m = new THREE.InstancedMesh(g, kit.leaf(.001), some.length); some.forEach((p, i) => { q.setFromEuler(e.set(0, heading(R, p.s), p.side * p.tilt)); m.setMatrixAt(i, M.compose(new THREE.Vector3(p.x, p.y, -p.s), q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.yaw)), new THREE.Vector3(p.k, p.k, p.k))); }); m.castShadow = m.receiveShadow = !phone; m.computeBoundingSphere(); kit.place(m, (k + .5) * LEN, LEN / 2); }
    kit.scatter(kit.along({ from: 254, to: SLIDE - 8, every: phone ? 1.7 : 1.5, d: [.2, 4.5], k: [.7, 1.6], chance: .85, seed: 17 }), kit.keep('taro', () => taro(kit.rnd(5))), null, { sway: 1, end: phone ? 60 : 95, cast: false });
    if (phone) kit.scatter(kit.along({ from: 256, to: SLIDE - 6, every: 2.1, d: [2, 15], k: [1, 2.6], chance: .9, seed: 18 }), kit.keep('thicket', () => [shrub(kit.rnd(8)), banana(kit.rnd(8))]), null, { end: 85, cast: false }); }

  // 7. what floats past of a morning: they all go up and down together, a little
  const up = D.marks.filter(m => m.balloon).map((m, j) => { const c = m.parts[0].c, o = only(kit.mesh(kit.keep('balloon ' + j, () => kit.build(b => balloon(b, kit.rnd(50 + j), c), { at: 'land' })), { cast: false }), m.s, -40, 330); o.position.set(m.x, m.y, m.z); return { o, y: m.y, x: m.x, j }; });

  // 8. air: mist on the morning water, smoke off the grills, and sun through the leaves
  const air = []; for (const [s, side, d] of [[8, -1, -2], [30, 1, -2.4], [54, -1, -1.6], [72, 1, -1.6], [90, -1, -2]]) air.push(...kit.steam(X(s, side, d), Y(s) + .2, -s, 1.1, 5).map(p => ({ ...p, a: .22, col: [1, .95, .82] }))); for (const r of sim.pieces.rafts) if (r.look === 'grill') air.push(...kit.smoke(R.cx(r.home) + (r.u || 0), Y(r.home) + 1.6, -r.home, .5, 6, [.8, .78, .76]));
  for (const s of [STREET + 22, 540, 566]) air.push(...kit.smoke(X(s, s === 540 ? -1 : 1, 7), G(s, 1, 7) + 6.4, -s, .8, 7, [.62, .52, .56])); kit.puffs(air);
  if (!phone) kit.beams([[278, -3, .3], [286, 4, .1], [296, -1, .25], [306, 5, -.1], [316, -4, .2], [326, 2, .1]].map(([s, u, x], i) => ({ from: [R.cx(s) + u - 5, Y(s) + 15, -s + 3], dir: [.42 + x * .2, -1, -.22], r: .7 + .3 * (i % 3), len: 19, k: .34 })));
  kit.flames([[STREET + 14, -1], [540, 1], [574, -1], [600, 1]].map(([s, side]) => ({ at: [X(s, side, .35), Y(s) + 2.1, -s], w: .20, h: .42, k: .55 })));
  return { update(dt, t) { for (const q of up) { q.o.position.y = q.y + 1.3 * sin(t * .21 + q.j * 2); q.o.position.x = q.x + 1.6 * sin(t * .09 + q.j); q.o.rotation.y = .3 * sin(t * .07 + q.j); } } };
}
