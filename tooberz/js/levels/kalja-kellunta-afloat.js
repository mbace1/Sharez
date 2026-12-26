// WHAT FLOATS — strangers, and the things they have called boats.
import * as THREE from '../../vendor/three.module.min.js';
import { KIND, clamp, mix, PI, wall, gable } from '../look-kit.js?v=25';
const { TRIM, BOARD, LOG, TIN, GLASS, PLANK, BIRCH, PAINT, CLOTH, SKIN, SIGN, NEON, RUBBER, STONE } = KIND, INK = '#2b2026';
const SK = ['#f0b48c', '#e39a72', '#f3c3a0', '#b9734a', '#8a5136', '#eaa47e'], HOT = ['#ee8f74', '#f09a80', '#e8836a'], pick = (rnd, a) => a[rnd() * a.length | 0];

// ── people ─────────────────────────────────────────────────────────────────
// Same family as the crew: a head like a potato, a big nose, eyes that are not quite with you.
// The origin is what they sit on. pose: wave cheer lap hold lounge sip   face: half wide shut happy tongue
export const FOLK = {};
export function folk(b, rnd, o = {}) {
  const skin = o.skin || pick(rnd, SK), top = o.top, shorts = o.shorts || pick(rnd, ['#2f5f8a', '#c8452f', '#e2a32c', '#3f7f5c', '#6d4a86']), hair = o.hair || pick(rnd, ['#e7c76e', '#8a5a34', '#c98a3f', '#54382a', '#d9d2c4']), w = o.wide ?? (.95 + rnd() * .3), S = o.lod ? [9, 6] : [14, 10];
  const stand = o.stand ? .62 : 0; if (stand) for (const s of [-1, 1]) { b.pole([s * .17, .0, 0], [s * .19, stand + .1, 0], .10, .13, skin, SKIN, 7); b.oval(s * .17, .05, .09, .11, .07, .19, o.shoe || skin, SKIN, 8, 5); }
  else if (o.legs !== false) for (const s of [-1, 1]) { b.oval(s * .23, .15, .30, .17, .16, .34, shorts, CLOTH, 9, 6); b.pole([s * .24, .15, .48], [s * .26, -.12, .82], .11, .09, skin, SKIN, 7); b.oval(s * .26, -.10, .92, .10, .15, .09, skin, SKIN, 7, 5); }
  const ph = rnd(); b.move(0, stand, 0, o.turn || 0, o.lean || 0, o.tip || 0); const torso = () => {
  b.oval(0, .20, 0, .40 * w, .24, .34, shorts, CLOTH, ...S); b.oval(0, .46, 0, .41 * w, .46, .35, top || skin, top ? CLOTH : SKIN, ...S);
  if (o.stripe) for (const y of [.32, .50, .68]) { const q = Math.sqrt(1 - ((y - .46) / .46) ** 2); b.tor(0, y, 0, .41 * w * q + .005, .032, o.stripe, CLOTH, PI / 2, 4, 14); }
  if (!top) { b.oval(0, .33, .335, .03, .03, .02, '#a85c48', SKIN, 5, 4); }
  if (o.towel) { b.tor(0, .22, 0, .40 * w, .12, o.towel, CLOTH, PI / 2, 6, 14); }
  // head
  b.move(0, 1.06, .02, o.look || 0, o.nod || 0, o.cock ?? (rnd() - .5) * .3); const f = o.face || pick(rnd, ['half', 'half', 'wide', 'happy', 'shut']);
  b.oval(0, 0, 0, .38, .40, .36, skin, SKIN, ...S); b.oval(0, -.16, .19, .20, .13, .17, skin, SKIN, 9, 6); b.oval(0, -.03, .37, .085, .078, .08, new THREE.Color(skin).lerp(new THREE.Color('#e0503c'), .28).toArray(), SKIN, 8, 6); for (const s of [-1, 1]) { b.oval(s * .37, -.03, 0, .07, .09, .06, skin, SKIN, 7, 5); b.oval(s * .23, -.09, .27, .06, .04, .04, '#e8745c', SKIN, 6, 5); }
  const R = f === 'wide' ? .115 : .098; for (const s of [-1, 1]) { const x = s * .135, y = .095, z = .285; if (f === 'shut' || f === 'happy') { b.tor(x, y - (f === 'happy' ? .03 : -.02), z + .055, .062, .016, INK, TRIM, 0, 4, 8, f === 'happy' ? PI : -PI); continue; }
    b.oval(x, y, z, R, R, .085, '#fffaf0', SKIN, 10, 8); b.oval(x + (o.gaze ?? .02), y + (f === 'wide' ? 0 : -.022), z + .075, .037, .042, .022, INK, TRIM, 7, 6); if (f !== 'wide') b.oval(x, y + .040, z + .004, R * 1.07, R * .80, .089, new THREE.Color(skin).multiplyScalar(.84).toArray(), SKIN, 10, 7); b.beam([x - .08, y + .15 + s * .02, z + .04], [x + .08, y + .15 - s * .02 + (f === 'wide' ? .04 : 0), z + .04], .032, o.brow || new THREE.Color(hair).multiplyScalar(.6).toArray()); }
  if (f === 'wide' || f === 'happy') { b.oval(0, -.21, .325, .115, f === 'wide' ? .075 : .085, .05, '#5c0f22', TRIM, 9, 6); b.oval(0, -.17, .355, .08, .022, .03, '#fffdf2', TRIM, 7, 5); b.oval(.01, -.25, .35, .06, .03, .03, '#ff6f7d', TRIM, 7, 5); } else if (f === 'tongue') { b.oval(0, -.21, .345, .08, .02, .03, '#5c0f22', TRIM, 8, 5); b.oval(.03, -.26, .37, .045, .06, .025, '#ff6f7d', SKIN, 7, 6); } else b.beam([-.075, -.215, .345], [.085, -.20, .345], .022, '#5c1f22');
  // what is on it
  const h = o.hat; if (h === 'felt') { b.cyl(0, .20, -.01, .44, .235, .42, 14, '#d5d0c4', CLOTH); b.cyl(0, .22, -.01, .365, .62, .10, 14, '#ded9cd', CLOTH); b.oval(0, .62, -.01, .10, .07, .10, '#ded9cd', CLOTH, 8, 5); b.cyl(0, .225, -.01, .372, .29, .345, 14, '#b3372a', CLOTH, false); }
  else { b.oval(0, .11, -.10, .375, .33, .32, hair, CLOTH, ...S);
    if (h === 'crown') { for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI, x = Math.cos(a) * .36, z = Math.sin(a) * .34, c = ['#fff6e4', '#ffd23f', '#e85d8a', '#7a63d8'][i % 4]; b.oval(x, .24 + .03 * (i % 2), z, .095, .085, .095, c, CLOTH, 7, 5); b.oval(x * 1.02, .19, z * 1.02, .10, .05, .10, '#4f8a3a', CLOTH, 6, 4); } }
    else if (h === 'bucket') { const c = o.hatC || '#4f7f9a'; b.cyl(0, .16, 0, .50, .27, .37, 14, c, CLOTH, false); b.cyl(0, .26, 0, .37, .50, .30, 14, c, CLOTH); }
    else if (h === 'beanie') { const c = o.hatC || '#c8452f'; b.oval(0, .20, -.02, .385, .30, .37, c, CLOTH, 12, 7); b.tor(0, .17, -.02, .365, .055, '#fff4dc', CLOTH, PI / 2, 6, 16); b.oval(0, .53, -.02, .09, .09, .09, '#fff4dc', CLOTH, 7, 5); }
    else if (h === 'cap') { const c = o.hatC || '#2f5f8a'; b.oval(0, .17, -.02, .385, .24, .37, c, CLOTH, 12, 6); b.oval(0, .16, .36, .25, .03, .22, c, CLOTH, 9, 4); } }
  if (o.beard) b.oval(0, -.25, .16, .27, .22, .20, hair, CLOTH, 10, 7);
  if (o.specs) for (const s of [-1, 1]) b.oval(s * .135, .095, .37, .10, .085, .03, '#1d2a3a', PAINT, 9, 6);
  b.pop();
  // arms
  const arm = (s, el, ha, th) => { const sh = [s * .37 * w, .66, 0]; const c = top && !o.vest ? top : skin; b.pole(sh, el, .098, .085, c, c === skin ? SKIN : CLOTH, 7); b.oval(...el, .088, .088, .088, c, c === skin ? SKIN : CLOTH, 7, 5); b.pole(el, ha, .082, .066, skin, SKIN, 7); b.oval(...ha, .098, .105, .085, skin, SKIN, 8, 6); b.oval(ha[0] - s * .06, ha[1] + .07, ha[2] + .02, .032, .06, .032, skin, SKIN, 5, 4); if (th) th(ha); };
  const P = o.pose || 'lap', W = s => b.sway({ dir: P === 'cheer' ? [s * .07, .15, 0] : [s * .21, -.05, 0], from: [s * .37 * w, .72, 0], to: [s * .72, 1.42, .1], hz: P === 'cheer' ? 2 + ph * .5 : 1.4 + ph * .5, ph }, () => arm(s, [s * .74 * w, .92, .06], [s * (.70 + .10 * rnd()), 1.42, .10])), L = s => arm(s, [s * .56 * w, .36, .10], [s * .30, .22, .40]), H = (s, th) => arm(s, [s * .54 * w, .42, .16], [s * .34, .62, .48], th);
  if (P === 'cheer') { W(-1); W(1); } else if (P === 'wave') { W(o.arm || 1); L(-(o.arm || 1)); } else if (P === 'hold') { H(-1); H(1, o.thing); } else if (P === 'sip') { H(o.arm || 1, h => can(b, h[0], h[1] + .06, h[2] + .06, o.can)); L(-(o.arm || 1)); } else if (P === 'lounge') { for (const s of [-1, 1]) arm(s, [s * .72, .98, -.12], [s * .30, 1.05, -.30]); } else { L(-1); L(1); }
  }; b.sway({ dir: o.hop ? [0, o.hop, 0] : [.035, 0, .02], ...(o.hop ? {} : { from: [0, .1, 0], to: [0, 1.3, 0] }), hz: o.hop ? 1.8 + ph * .6 : .35 + ph * .2, ph }, torso); b.pop();
}
// Fizzy Grande, and nothing else, is what people drink here
export function can(b, x, y, z, c = '#f0b21c') { b.cyl(x, y - .16, z, .085, y + .16, .085, 10, c, PAINT); b.cyl(x, y + .16, z, .085, y + .19, .07, 10, '#dfe3e2', PAINT); b.cyl(x, y - .03, z, .088, y + .05, .088, 10, '#fff4dc', PAINT, false); }

// ── boats, so called ───────────────────────────────────────────────────────
const drum = (b, x, z, l, c) => { b.move(x, .10, z, 0, 0, PI / 2); b.cyl(0, -l / 2, 0, .36, l / 2, .36, 14, c, PAINT); for (const y of [-.26, 0, .26]) b.tor(0, y * l, 0, .362, .02, c, PAINT, PI / 2, 4, 14); b.pop(); };
const deck = (b, x0, z0, x1, z1, y = .44, c = '#b39a78') => { b.box(x0, y - .10, z0, x1, y, z1, c, PLANK); for (const z of [z0 + .1, z1 - .1]) b.box(x0 - .04, y - .26, z - .07, x1 + .04, y - .1, z + .07, '#7a6650', PLANK); };
const flagOn = (b, x, y0, z, h) => { b.pole([x, y0, z], [x, y0 + h, z], .035, .025, '#f2efe6', PAINT, 6); b.oval(x, y0 + h, z, .05, .05, .05, '#d8b04a', PAINT, 6, 5); const n = 7, W = 1.15, H = .70, A = b.AT.flag, P = k => [x + .04 + k / n * W * .97, Math.sin(k * 1.1) * .07 * k / n - .05 * (k / n) ** 2 * 2, z + Math.sin(k * 1.25 + .6) * .13 * (k / n)]; b.sway({ dir: [0, .03, .16], from: [x, y0 + h, z], to: [x + W, y0 + h, z], hz: 1.1, run: 1.1, ph: rnd01(x + z) }, () => { for (let k = 0; k < n; k++) { const a = P(k), c = P(k + 1), y = y0 + h - .06; b.quad([a[0], y - H + a[1], a[2]], [c[0], y - H + c[1], c[2]], [c[0], y + c[1], c[2]], [a[0], y + a[1], a[2]], '#ffffff', SIGN, [mix(A[0], A[2], k / n), A[1], mix(A[0], A[2], (k + 1) / n), A[3]]); } }); };
const rnd01 = v => (Math.sin(v * 12.9898) * 43758.5453 % 1 + 1) % 1;
export { flagOn };
const lifering = (b, x, y, z, r = .3) => { for (let k = 0; k < 4; k++) { b.move(x, y, z, 0, 0, k * PI / 2); b.tor(0, 0, 0, r, .075, '#e8432c', RUBBER, 0, 7, 7, PI / 4); b.move(0, 0, 0, 0, 0, PI / 4); b.tor(0, 0, 0, r, .078, '#fff8ea', RUBBER, 0, 7, 7, PI / 4); b.pop(); b.pop(); } };
const vihta = (b, x, y, z, s = 1, rz = 0) => { b.move(x, y, z, 0, 0, rz, s); b.pole([0, 0, 0], [0, .3, 0], .03, .035, '#e9e2d4', BIRCH, 6); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .05 + .05 * (i % 3); b.oval(Math.cos(a) * r, .42 + (i % 4) * .07, Math.sin(a) * r, .10, .15, .08, i % 2 ? '#6f9c3a' : '#8bb84a', CLOTH, 6, 4); } b.pop(); };
export { vihta };
const pail = (b, x, y, z, s = 1) => { b.cyl(x, y, z, .15 * s, y + .30 * s, .19 * s, 11, '#c79a5e', PLANK); for (const k of [.06, .22]) b.tor(x, y + k * s, z, (.158 + k * .14) * s, .012, '#4a4a48', PAINT, PI / 2, 4, 12); };

// a sauna on drums: log cabin, tin roof, a stovepipe going like a train
export function raftSauna(b, rnd, o = {}) {
  const c = o.col || '#a9713f', dc = '#2f6fb0'; for (const z of [-1.25, 1.25]) for (const x of [-2.05, -.68, .68, 2.05]) drum(b, x, z, 1.24, dc); deck(b, -2.9, -1.8, 2.9, 1.8);
  const x0 = -.95, x1 = 2.45, z0 = -1.35, z1 = 1.3, y0 = .44, y1 = 2.46, red = o.col ? BOARD : LOG, W = x1 - x0, cx = (x0 + x1) / 2, lit = 1.1;
  b.move(cx, 0, 0); const h = W / 2, d1 = z1, trim = '#f6f0e2';
  wall(b, rnd, -h, h, y0, y1, d1, c, red, [{ x0: -.95, y0: 1.20, x1: -.10, y1: 1.92, lit }, { x0: .55, y0: 1.20, x1: 1.15, y1: 1.92, lit }], trim);
  b.move(0, 0, 0, PI); wall(b, rnd, -h, h, y0, y1, -z0, c, red, [{ x0: -.4, y0: 1.3, x1: .4, y1: 1.9, lit }], trim); b.pop();
  b.move(-h, 0, 0, -PI / 2); wall(b, rnd, z0, z1, y0, y1, 0, c, red, [{ x0: -.45, y0: y0 + .06, x1: .42, y1: 2.16, door: '#2f5f7a' }], trim); b.pop(); b.move(h, 0, 0, PI / 2); wall(b, rnd, -z1, -z0, y0, y1, 0, c, red, [], trim); b.pop();
  if (red === LOG) for (const x of [-h, h]) for (const z of [z0, z1]) for (let y = y0 + .13; y < y1; y += .27) b.pole([x - .17, y, z], [x + .17, y, z], .125, .125, '#8a5a32', TRIM, 7, '#e2b67c'); else for (const x of [-h, h]) for (const z of [z0, z1]) b.box(x - .09, y0, z - .09, x + .09, y1, z + .09, trim);
  b.move(0, 0, (z0 + z1) / 2); gable(b, W, y1 - .02, .82, z1 - z0, .34, o.roof || '#3f4a50', c, red, trim); b.pop();
  // the pipe
  const px = .75, pz = -.35; b.cyl(px, y1 + .3, pz, .13, y1 + 1.75, .13, 10, '#8f9496', TIN); b.tor(px, y1 + 1.0, pz, .14, .03, '#4b5052', PAINT, PI / 2, 4, 10); b.cyl(px, y1 + 1.86, pz, .27, y1 + 2.02, .02, 10, '#5b6062', PAINT); for (let k = 0; k < 3; k++) { const a = k * 2.1; b.pole([px + Math.cos(a) * .12, y1 + 1.7, pz + Math.sin(a) * .12], [px + Math.cos(a) * .16, y1 + 1.88, pz + Math.sin(a) * .16], .012, .012, '#4b5052', PAINT, 4); }
  b.emit('steam', [px, y1 + 1.95, pz], { r0: .2, r1: 1.5 * (o.steam ? 1.25 : 1), up: 3.3, n: 11, a: .62, wind: 1.6 }); if (o.steam) b.emit('steam', [-h - .1, 1.7, .1], { r0: .3, r1: 1.2, up: 1.5, n: 7, a: .42, wind: -.9, life: 3.4 });
  b.sign(o.col ? 'loylya' : 'sauna', -1.25, y1 + .06, 1.25, y1 + .66, z1 + .46); b.box(-1.31, y1, z1 + .37, 1.31, y1 + .72, z1 + .45, '#7a5230', PLANK);
  vihta(b, .22, 1.9, z1 + .12, 1.05, PI); pail(b, 1.35, y0, z1 + .28); b.pop();
  // the veranda, where one cools off
  for (const [x, z] of [[-2.78, 1.66], [-2.78, -1.66], [-.95, 1.66], [2.78, 1.66]]) b.pole([x, .44, z], [x, 1.36, z], .045, .04, '#e9e2d4', BIRCH, 6); b.pole([-2.78, 1.32, -1.66], [-2.78, 1.32, 1.66], .04, .04, '#e9e2d4', BIRCH, 6); b.pole([-2.78, 1.32, 1.66], [-2.05, 1.32, 1.66], .04, .04, '#e9e2d4', BIRCH, 6);
  b.box(-2.5, .84, -1.2, -1.95, .92, 1.1, '#c9a878', PLANK); for (const z of [-1, .9]) b.box(-2.4, .44, z - .05, -2.05, .84, z + .05, '#a98a5e', PLANK);
  b.move(-2.2, .92, .62, .25); folk(b, rnd, { hat: 'felt', skin: HOT[0], towel: '#fff4e4', pose: 'wave', arm: -1, face: 'half', legs: true }); b.pop(); b.move(-2.2, .92, -.55, -.1); folk(b, rnd, { hat: 'felt', skin: HOT[1], towel: '#c8452f', pose: 'sip', face: 'shut', beard: 1, hair: '#d9d2c4' }); b.pop();
  lifering(b, 2.0, 1.1, 1.52, .27); if (o.flag !== 0) flagOn(b, 2.76, .44, -1.55, 3.0); b.box(-1.5, .02, 1.78, -1.42, 1.1, 1.86, '#dfe3e2', PAINT); b.box(-1.05, .02, 1.78, -.97, 1.1, 1.86, '#dfe3e2', PAINT); for (const y of [.12, .4, .7]) b.box(-1.5, y, 1.79, -.97, y + .06, 1.85, '#dfe3e2', PAINT);
}
export function raftPool(b, rnd) {
  const c = ['#35b6e8', '#ffd23f', '#ff6b8f']; for (let k = 0; k < 3; k++) b.tor(0, .16 + k * .25, 0, 1.36 + (k === 1 ? .05 : 0), .155, c[k], RUBBER, PI / 2, 9, 30); b.cyl(0, .30, 0, 1.3, .31, 1.3, 22, '#7fdcf0', RUBBER);
  const who = [{ hat: 'crown', pose: 'cheer', face: 'happy', top: '#f6f0e2' }, { hat: 'bucket', pose: 'sip', face: 'half', hatC: '#e2a32c' }, { hat: 'cap', pose: 'wave', face: 'wide', arm: -1 }]; who.forEach((w, i) => { const a = -1.0 + i * 1.15 + .6 * (rnd() - .5); b.move(Math.sin(a) * .72, .30, -Math.cos(a) * .55 + .1, -a * .45, 0, 0, .93); folk(b, rnd, { ...w, legs: true }); b.pop(); });
  b.oval(-.5, .52, .95, .20, .16, .16, '#ffd23f', RUBBER, 9, 7); b.oval(-.5, .70, 1.05, .12, .12, .12, '#ffd23f', RUBBER, 9, 7); b.oval(-.5, .69, 1.18, .06, .03, .05, '#f2782a', RUBBER, 6, 4);
}
// a palju: a wooden hot tub, on a tyre float, with its stove still lit
export function raftTub(b, rnd) {
  b.tor(0, .05, 0, 1.28, .26, '#2b2b2e', RUBBER, PI / 2, 9, 26); b.cyl(0, -.1, 0, 1.08, 1.0, 1.18, 26, '#b9834a', BOARD, false); b.cyl(0, .80, 0, 1.08, .81, 1.08, 22, '#8fd0d8', RUBBER); b.tor(0, 1.0, 0, 1.16, .07, '#8a5a32', PLANK, PI / 2, 6, 26); for (const y of [.25, .72]) b.tor(0, y, 0, 1.13 + y * .04, .025, '#5b6062', PAINT, PI / 2, 4, 26);
  b.cyl(1.02, .8, -.35, .10, 2.1, .10, 8, '#8f9496', TIN); b.cyl(1.02, 2.14, -.35, .2, 2.26, .02, 8, '#5b6062', PAINT); b.emit('smoke', [1.02, 2.2, -.35], { r1: .8, n: 6 }); b.emit('steam', [-.1, 1.75, -.7], { r0: .35, r1: 1.0, up: 1.5, n: 6, a: .30 });
  [{ hat: 'felt', pose: 'sip', skin: HOT[1], face: 'half' }, { hat: 'crown', pose: 'cheer', face: 'happy', skin: HOT[2] }, { hat: 'beanie', pose: 'lap', face: 'half', skin: HOT[0], beard: 1 }].forEach((w, i) => { const a = -1.05 + i * 1.05; b.move(Math.sin(a) * .66, .52, -.25 - Math.cos(a) * .32, -a * .5); folk(b, rnd, { ...w, legs: false }); b.pop(); });
}
export function raftPallet(b, rnd) {
  for (const x of [-1.35, 0, 1.35]) drum(b, x, -.8, 1.2, '#2f6fb0'); for (const x of [-1.35, 0, 1.35]) drum(b, x, .8, 1.2, '#2f6fb0'); for (const x of [-1.4, 0, 1.4]) { for (let k = 0; k < 6; k++) b.box(x - .68, .46, -1.36 + k * .47, x + .68, .53, -1.0 + k * .47, '#cfa66c', PLANK); for (const q of [-.6, 0, .6]) b.box(x + q - .06, .34, -1.36, x + q + .06, .46, 1.35, '#a67f4c', PLANK); }
  b.quad([-1.9, .545, 1.1], [1.0, .545, 1.1], [1.0, .545, -.2], [-1.9, .545, -.2], '#b3372a', CLOTH); b.quad([-1.75, .55, .97], [.85, .55, .97], [.85, .55, -.07], [-1.75, .55, -.07], '#e6c27a', CLOTH);
  // the good sofa
  const F = b.AT.floral, q = (x0, y0, z0, x1, y1, z1) => { b.box(x0, y0, z0, x1, y1, z1, '#c98a24', CLOTH); b.quad([x0, y0, z1 + .005], [x1, y0, z1 + .005], [x1, y1, z1 + .005], [x0, y1, z1 + .005], '#ffffff', SIGN, F); }; q(-1.35, .56, -.95, 1.15, .92, -.05); q(-1.35, .92, -1.05, 1.15, 1.62, -.72); q(-1.62, .56, -1.0, -1.32, 1.22, -.02); q(1.12, .56, -1.0, 1.42, 1.22, -.02); b.pole([-1.35, 1.62, -.88], [1.15, 1.62, -.88], .13, .13, '#c98a24', CLOTH, 8); for (const x of [-1.47, 1.27]) b.pole([x, 1.22, -1], [x, 1.22, 0], .15, .15, '#c98a24', CLOTH, 8);
  b.move(-.72, .92, -.38, .18); folk(b, rnd, { hat: 'bucket', hatC: '#d8d2c0', pose: 'lounge', face: 'half', specs: 1, top: '#e85d8a', stripe: '#ffd23f' }); b.pop(); b.move(.42, .92, -.38, -.15); folk(b, rnd, { hat: 'crown', pose: 'wave', face: 'happy', top: '#3fa7a0', wide: 1.2 }); b.pop();
  // and the lamp from the front room
  b.cyl(1.75, .53, -.7, .20, .58, .18, 10, '#6a4a2c', PAINT); b.pole([1.75, .56, -.7], [1.75, 2.25, -.7], .03, .03, '#c9a04a', PAINT, 6); b.cyl(1.75, 2.05, -.7, .40, 2.55, .22, 14, '#ffd98a', NEON, false); b.emit('glow', [1.75, 2.3, -.7], { r: 1.7 }); b.cyl(-1.78, .53, -.9, .18, .85, .23, 10, '#a8512f', TRIM); for (let i = 0; i < 8; i++) { const a = i * 2.4; b.oval(-1.78 + Math.cos(a) * .2, 1.15 + (i % 4) * .17, -.9 + Math.sin(a) * .2, .17, .13, .15, i % 2 ? '#6f9c3a' : '#8bb84a', CLOTH, 6, 5); }
}
export function raftGrill(b, rnd) {
  for (const z of [-1.0, 1.0]) for (const x of [-1.2, 0, 1.2]) drum(b, x, z, 1.1, '#d2602a'); deck(b, -1.95, -1.45, 1.95, 1.45);
  // the grill, and what is on it
  for (const [x, z] of [[-.45, .15], [.45, .15], [0, .75]]) b.pole([x * .9, .44, z], [x * .6, 1.1, .42 + (z - .42) * .5], .03, .03, '#3a3c40', PAINT, 5); b.oval(0, 1.16, .42, .62, .30, .62, '#26282c', PAINT, 16, 8); b.cyl(0, 1.2, .42, .64, 1.24, .64, 18, '#c8c4ba', PAINT); for (let i = 0; i < 5; i++) { b.move(-.36 + i * .18, 1.30, .42, .15); b.pole([0, 0, -.32], [0, 0, .32], .062, .062, i % 2 ? '#a8482a' : '#c05a30', PAINT, 7); b.pop(); } b.emit('glow', [0, 1.25, .5], { r: 1.3 }); b.emit('smoke', [0, 1.45, .42], { r0: .25, r1: 1.2, up: 3.2, a: .6, n: 9, wind: 1.4 });
  b.move(-.95, .44, -.1, .35); folk(b, rnd, { stand: 1, hat: 'cap', hatC: '#ffcf2e', top: '#fff6e4', pose: 'hold', face: 'half', beard: 1, wide: 1.35, thing: h => { b.pole([h[0], h[1], h[2]], [h[0] + .28, h[1] + .22, h[2] + .45], .02, .02, '#c8c4ba', PAINT, 5); b.pole([h[0] + .12, h[1] + .2, h[2] + .52], [h[0] + .48, h[1] + .26, h[2] + .40], .075, .075, '#b04f2c', PAINT, 8); } }); b.pop();
  b.move(1.2, .44, -.2, -.3); folk(b, rnd, { stand: 1, hat: 'crown', pose: 'wave', face: 'wide', top: '#7a63d8' }); b.pop();
  b.pole([1.5, .44, -1.1], [1.5, 3.1, -1.1], .035, .03, '#f2efe6', PAINT, 6); for (let k = 0; k < 10; k++) { const a = k / 10 * 2 * PI, c = (k + 1) / 10 * 2 * PI, r = 1.35; b.tri([1.5 + Math.cos(a) * r, 2.65, -1.1 + Math.sin(a) * r], [1.5 + Math.cos(c) * r, 2.65, -1.1 + Math.sin(c) * r], [1.5, 3.2, -1.1], k % 2 ? '#e8432c' : '#fff6e4', CLOTH); }
}
export function rowboat(b, rnd) {
  const n = 9, L = 1.95; b.col('#a3402c'); let last = null; for (let i = 0; i <= n; i++) { const f = i / n * 2 - 1, w = .66 * Math.sqrt(Math.max(.02, 1 - f * f * (f > 0 ? .98 : .55))), y = .52 + .16 * f * f, x = f * L, r = []; b.col('#a3402c'); for (const [u, q] of [[-1, y], [-.78, .10], [0, -.10], [.78, .10], [1, y]]) r.push(b.v(x, q, u * w, BOARD, x * 1.2, q)); if (last) for (let k = 0; k < 4; k++) b.i.push(last[k], r[k], r[k + 1], last[k], r[k + 1], last[k + 1]); last = r; }
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const P = f => [f * L, .54 + .16 * f * f, s * .66 * Math.sqrt(Math.max(.02, 1 - f * f * (f > 0 ? .98 : .55)))]; b.beam(P(i / n * 2 - 1), P((i + 1) / n * 2 - 1), .07, '#f6f0e2'); } for (const x of [-1.0, .15]) b.box(x - .14, .36, -.6, x + .14, .42, .6, '#c9a878', PLANK);
  b.move(-1.0, .42, 0, PI / 2 + .3); folk(b, rnd, { hat: 'bucket', pose: 'wave', face: 'half', top: '#e2a32c' }); b.pop(); b.move(.15, .42, 0, -PI / 2 + 1.0); folk(b, rnd, { hat: 'beanie', pose: 'hold', face: 'shut', top: '#2f5f8a', stripe: '#fff4dc', thing: h => { b.pole(h, [h[0] + .3, h[1] + 1.2, h[2] + 1.9], .025, .01, '#4a3a28', PAINT, 5); b.pole([h[0] + .3, h[1] + 1.2, h[2] + 1.9], [h[0] + .4, h[1] - .7, h[2] + 2.5], .006, .006, '#f2efe6', TRIM, 3); } }); b.pop();
}
// silly floats, and all of them things you would know from home
export function floatSausage(b, rnd) {      // a ring of lenkkimakkara, four metres of it, and a stripe of mustard
  b.move(0, .22, 0, .5, .04); const R = 1.18, t = .36, N = 40, P = a => [Math.cos(a) * R, 0, Math.sin(a) * R]; b.tor(0, 0, 0, R, t, '#a83f24', RUBBER, PI / 2, 14, 46, PI * 1.86); for (const a of [0, -PI * 1.86]) { const p = P(-a); b.oval(...p, t, t, t, '#a83f24', RUBBER, 12, 8); const g = a ? -1 : 1; b.pole([p[0], .05, p[2]], [p[0] - Math.sin(-a) * -.42 * g, .22, p[2] + Math.cos(-a) * -.42 * g], .05, .09, '#e7d3a8', CLOTH, 6); }
  for (let k = 0; k < N; k++) { const f = k => { const a = .15 + k / N * PI * 1.7, r = R + .15 * (k % 2 ? 1 : -1); return [Math.cos(a) * r, t * .93, Math.sin(a) * r]; }; b.pole(f(k), f(k + 1), .055, .055, '#ffc91f', RUBBER, 6); }
  b.pop(); b.move(-.05, .16, -.85, .1); folk(b, rnd, { hat: 'bucket', hatC: '#fff6e4', pose: 'cheer', face: 'happy', top: '#2f8a6a', stripe: '#fff4dc', wide: 1.25 }); b.pop();
}
export function floatBun(b, rnd) {          // korvapuusti: a cinnamon bun with pearl sugar, lying on its side
  const c = '#c9803a', d = '#7a3f1c'; for (let k = 0; k < 3; k++) { const r = 1.3 - k * .42; b.tor(0, .22 + k * .10, 0, r, .27, k % 2 ? '#d8924a' : c, RUBBER, PI / 2, 10, 32); b.tor(0, .40 + k * .10, 0, r - .21, .055, d, RUBBER, PI / 2, 6, 30); } b.oval(0, .46, 0, .30, .22, .30, c, RUBBER, 12, 8); for (let i = 0; i < 46; i++) { const a = i * 2.4, r = .2 + 1.25 * Math.sqrt(i / 46), k = Math.min(2, Math.max(0, Math.round((1.3 - r) / .42))); b.box(Math.cos(a) * r - .035, .47 + k * .1, Math.sin(a) * r - .035, Math.cos(a) * r + .035, .55 + k * .1, Math.sin(a) * r + .035, '#fffdf4', PAINT); }
  b.move(-.32, .60, -.15, .25); folk(b, rnd, { hat: 'crown', pose: 'wave', face: 'half', top: '#e85d8a' }); b.pop(); b.move(.58, .58, .02, -.2); folk(b, rnd, { hat: 'cap', hatC: '#c8452f', pose: 'sip', face: 'tongue' }); b.pop();
}
export function floatPike(b, rnd) {         // a blown-up pike with one opinion
  const g = '#6f9a4a', n = 12; let last = null; for (let i = 0; i <= n; i++) { const f = i / n, x = -2.2 + f * 4.5, r = .10 + .46 * Math.sin(Math.min(1, f * 1.25 + .06) * PI * .62) * (f > .72 ? 1 - (f - .72) * 1.7 : 1), k = 12, y = .34, R0 = []; for (let j = 0; j <= k; j++) { const a = j / k * 2 * PI, up = Math.sin(a); b.col(up < -.25 ? '#f0e8c4' : (i + j) % 3 === 0 && up > .1 ? '#c4cf7a' : g); R0.push(b.v(x, y + up * r * .92, Math.cos(a) * r, RUBBER, a, x)); } if (last) for (let j = 0; j < k; j++) b.i.push(last[j], last[j + 1], R0[j + 1], last[j], R0[j + 1], R0[j]); last = R0; }
  b.slab([[-2.1, .34], [-2.8, .95], [-2.55, .34], [-2.8, -.25]], .07, .1, '#c8622f', RUBBER); b.slab([[-1.5, .7], [-1.75, 1.15], [-1.0, .8]], .06, .1, '#c8622f', RUBBER); for (const s of [-1, 1]) { b.oval(1.35, .62, s * .32, .15, .15, .10, '#fffaf0', RUBBER, 10, 8); b.oval(1.39, .62, s * .40, .06, .07, .04, INK, TRIM, 7, 6); b.oval(1.33, .69, s * .325, .165, .11, .105, '#54783a', RUBBER, 10, 6); b.move(.5, .22, s * .5, 0, s * .5); b.oval(0, 0, 0, .28, .04, .22, '#c8622f', RUBBER, 8, 4); b.pop(); } for (let i = 0; i < 6; i++) for (const s of [-1, 1]) b.tri([1.7 + i * .09, .30, s * .19], [1.78 + i * .09, .30, s * .18], [1.74 + i * .09, .40, s * .19], '#fffdf4', TRIM);
  b.move(-.35, .76, 0, PI / 2 - .5); folk(b, rnd, { hat: 'beanie', hatC: '#1766b5', pose: 'cheer', face: 'wide', top: '#ffcf2e' }); b.pop();
}
export function floatSwan(b, rnd) {
  b.tor(0, .2, 0, 1.0, .36, '#fdfbf4', RUBBER, PI / 2, 12, 34); let p = [0, .3, 1.0]; for (let i = 1; i <= 8; i++) { const f = i / 8, q = [0, .3 + 1.75 * f, 1.0 + .42 * Math.sin(f * 3.1) - .1 * f]; b.pole(p, q, .24 - .10 * f, .23 - .10 * f, '#fdfbf4', RUBBER, 10); p = q; } b.oval(0, 2.15, 1.05, .22, .2, .27, '#fdfbf4', RUBBER, 12, 9); b.oval(0, 2.10, 1.34, .115, .085, .2, '#ffd21e', RUBBER, 9, 6); b.oval(0, 2.07, 1.50, .09, .055, .12, INK, RUBBER, 8, 5); for (const s of [-1, 1]) { b.oval(s * .17, 2.2, 1.16, .05, .05, .05, INK, TRIM, 6, 5); b.move(s * 1.05, .5, -.3, 0, -.4, s * .3); b.oval(0, .1, 0, .16, .42, .62, '#f2efe6', RUBBER, 10, 7); b.pop(); }
  b.move(0, .2, -.25); folk(b, rnd, { hat: 'cap', hatC: '#e85d8a', pose: 'lounge', face: 'shut', specs: 1, wide: 1.3 }); b.pop();
}
export function bather(b, rnd, o = {}) { b.move(0, -.55, 0); folk(b, rnd, { legs: false, pose: 'wave', ...o }); b.pop(); }
