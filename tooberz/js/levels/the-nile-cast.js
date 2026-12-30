// Who you meet on the Nile, and what they sit on: heads, the rowers in the hall, the Sphinx, people, a camel, boats.
// Every one is drawn round 0, 0, 0 with its feet at y = 0, looking up the river (+z). b is the kit's builder (LOOKS.md).
import { KIND, wall, mix } from '../look-kit.js?v=44';
const { TRIM, CLAY, WOOD, PLANK, CLOTH, GOLD: SHINY, NEON, PAINT, SIGN } = KIND;
export const SAND = '#e6b66c', SHADE = '#c48f4c', BLUE = '#2458b4', GOLD = '#f4bc3a', INK = '#1d1a22', CREAM = '#fff4dc', RED = '#c8452c', GREEN = '#2f8a63';

// a ring of points: w wide, d deep, e 1 is round, .5 nearly square
const ring = (w, d, y, z = 0, n = 14, e = .72) => Array.from({ length: n }, (_, i) => { const a = i / n * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.abs(c) ** e * w, y, Math.sign(s) * Math.abs(s) ** e * d + z]; });
const eye = (b, x, y, z, k, lid, o = {}) => {              // a white with a pupil, half covered by a lid that is not impressed
  b.oval(x, y, z, .43 * k, .5 * k, .17 * k, '#fffdf4', TRIM, 12, 8); b.oval(x + (o.look || 0) * k, y - .05 * k, z + .13 * k, .19 * k, .24 * k, .08 * k, INK, TRIM, 9, 6); b.oval(x + (o.look || 0) * k + .06 * k, y + .05 * k, z + .2 * k, .055 * k, .06 * k, .02 * k, '#ffffff', NEON, 6, 4);
  b.chunk(x, y + (.52 - lid * .5) * k, z + .02 * k, .48 * k, .27 * k, .23 * k, o.skin || SAND, CLAY, .7, 10, 6);
  const s = Math.sign(x) || 1; b.beam([x + s * .3 * k, y - .1 * k, z + .02 * k], [x + s * .95 * k, y - .22 * k, z - .35 * k], .11 * k, BLUE);
};
/** a king's head with its striped cloth, about 4.4 m from the top to the ends of the cloth. 0, 0, 0 is between the eyes */
export function head(b, o = {}) {
  const { skin = SAND, a = BLUE, c = GOLD, lid = .75, brow = .22, n = 14 } = o, ys = [2.3, 2.12, 1.72, 1.3, .85, .4, -.05, -.5, -.95, -1.4, -1.85];
  const w = y => y > .7 ? 1.82 * Math.sqrt(Math.max(.02, 1 - ((y - .7) / 1.66) ** 2)) : 1.82 + (.7 - y) * .4, d = y => y > .7 ? 1.5 * Math.sqrt(Math.max(.02, 1 - ((y - .7) / 1.66) ** 2)) : 1.5 - (.7 - y) * .22;
  for (let i = 0; i < ys.length - 1; i++) b.loft([ring(w(ys[i]) + .05 * (i % 2), d(ys[i]), ys[i], -.6, n), ring(w(ys[i + 1]) + .05 * (i % 2), d(ys[i + 1]), ys[i + 1], -.6, n)], i % 2 ? c : a, CLAY, false, i === 0 || i === ys.length - 2);
  b.gloss = .12; b.chunk(0, -.15, .5, 1.45, 1.62, 1.25, skin, CLAY, .72, 16, 10);
  b.loft([ring(1.62, 1.3, .98, .42, n), ring(1.6, 1.28, 1.36, .42, n)], c, SHINY, false, false);
  for (const s of [-1, 1]) for (let i = 0; i < 8; i++) b.box(s * 1.72 - .42, -.7 - i * .3, .3, s * 1.72 + .42, -.4 - i * .3, .78 + .02 * (i % 2), i % 2 ? c : a, CLAY);
  for (const s of [-1, 1]) { b.chunk(s * 1.42, -.05, .5, .22, .42, .3, skin, CLAY, .8, 8, 6); eye(b, s * .62, .22, 1.6, 1, lid, { skin, look: o.look });
    b.push(b.m.clone().identity().makeRotationZ(-s * brow).setPosition(s * .64, .88, 1.72)); b.chunk(0, 0, 0, .56, .12, .16, INK, CLAY, .5, 8, 5); b.pop(); }
  if (o.chipped) { b.chunk(0, -.2, 1.76, .24, .3, .2, skin, CLAY, .7, 9, 7); b.chunk(.02, -.5, 1.72, .3, .17, .17, SHADE, CLAY, .4, 7, 5); } else b.chunk(0, -.38, 1.82, .27, .4, .3, skin, CLAY, .75, 9, 7);
  if (o.plaster) for (const r of [.5, -.5]) { b.push(b.m.clone().identity().makeRotationZ(r).setPosition(0, -.34, 2.1)); b.box(-.42, -.1, -.03, .42, .1, .05, '#ffd9b0', TRIM); b.box(-.12, -.1, .05, .12, .1, .065, '#fff2dc', TRIM); b.pop(); }
  const m = o.smile ?? -.09; b.tube([[-.5, -1.02 + m, 1.62], [-.2, -1.02, 1.74], [.2, -1.02, 1.74], [.5, -1.02 + m, 1.62]], [.05, .075, .075, .05], '#7c3f26', CLAY, 6);
  for (let i = 0; i < 5; i++) b.chunk(0, -1.72 - i * .27, 1.28 + i * .05, .3 - i * .015, .16, .27, i % 2 ? c : a, CLAY, .6, 8, 5);
  // where others keep a cobra, he keeps a duck
  b.gloss = .8; b.chunk(0, 1.55, 1.62, .26, .2, .34, c, SHINY, .8, 9, 6); b.oval(0, 1.86, 1.78, .18, .18, .18, c, SHINY, 9, 6); b.chunk(0, 1.84, 1.98, .1, .045, .12, '#ef7d2a', CLAY, .7, 6, 4); b.gloss = .1;
}

/** the big one's: the same workshop, another customer. Red and gold cloth, a collar, and a nose it does not discuss */
export function sphinxHead(b, o = {}) { head(b, { a: '#b93a26', c: GOLD, n: 16, chipped: 1, lid: .82, brow: -.12, smile: -.05, ...o }); b.gloss = .7; b.loft([ring(1.5, 1.2, -2, -.35, 14, .9), ring(1.72, 1.42, -2.5, -.35, 14, .9)], GOLD, SHINY, false, false); b.gloss = .1; }

/** the Sphinx without its head, legs and river-side arm: chest at z -4.4, its feet at y = 0 */
export function sphinxBody(b) {
  b.gloss = .1; const B = [[5.9, .5, .7, 5.3], [5.3, 1.7, 1.8, 5], [4, 2.4, 2.35, 4.9], [2, 2.25, 1.95, 5.1], [0, 2.05, 1.8, 5.2], [-2, 2.3, 2.1, 5.2], [-3.9, 2.55, 2.6, 5.1], [-5.1, 2, 2.3, 5.2], [-5.7, .9, 1.3, 5.4]];
  b.loft(B.map(([z, w, h, y]) => Array.from({ length: 14 }, (_, i) => { const a = i / 14 * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.abs(c) ** .85 * w, y + s * h, z]; })), SAND, CLAY);
  for (const s of [-1, 1]) { b.chunk(s * 1.9, 4.2, 3.7, 1.05, 2, 1.8, SAND, CLAY, .85, 12, 8); b.chunk(s * 1.95, 4.6, -3.9, .95, 1.9, 1.45, SAND, CLAY, .85, 12, 8); }
  b.chunk(0, 7.2, -4.7, 1.35, 1.7, 1.2, SAND, CLAY, .85, 12, 8);
  // the collar, the blanket it did not ask for, and cracks where the sand gets in
  for (const [r, c, y] of [[1.95, BLUE, 7], [2.2, GOLD, 6.65], [2.4, RED, 6.3]]) b.loft([ring(r * .93, r * .82, y + .2, -4.7, 14, .9), ring(r, r * .9, y - .18, -4.7, 14, .9)], c, CLAY, false, false);
  for (const [z, w] of [[1.4, 1.35], [1.4, 1.1]]) b.loft([-1, -.5, 0, .5, 1].map(f => { const x = Math.sin(f * 1.35) * 2.32, y = 5.15 + Math.cos(f * 1.35) * (w > 1.2 ? 1.98 : 2.04); return [[x, y, z - w - .1], [x, y, z + w]]; }), w > 1.2 ? RED : GOLD, CLOTH, true);
  b.tube([[0, 5.6, 5.6], [.3, 6.2, 6.8], [1, 7.6, 7.5], [.7, 9, 7.6], [-.2, 9.5, 7.3]], [.42, .34, .3, .28, .26], SHADE, CLAY, 9); b.chunk(-.45, 9.45, 7.1, .5, .62, .5, BLUE, CLAY, .85, 9, 7);
  for (const [x, y, z, l] of [[2.3, 5.6, .2, 1.3], [-2.3, 5.2, -1, 1.5], [2.2, 4.6, -1.6, .8]]) b.beam([x, y, z], [x * 1.01, y - l * .7, z + l * .5], .07, '#8a5f30');
}
/** a leg from the hip down: 4.4 long, the paw looks where it is going (-z) */
export function sphinxLeg(b) { b.gloss = .1; b.loft([[.3, .8, 1.1, .1], [-.9, .84, 1.02, -.12], [-1.75, .7, .76, -.36], [-2.15, .66, .66, -.3], [-3.1, .56, .54, .2], [-3.7, .6, .6, .16], [-4.1, .68, .76, -.05]].map(([y, w, d, z]) => ring(w, d, y, z, 12, .9)), SAND, CLAY); b.loft([ring(.69, .67, -2.95, .13, 12, .9), ring(.68, .68, -3.35, .19, 12, .9)], GOLD, SHINY, false, false); b.chunk(0, -1.85, -.86, .5, .42, .34, '#eec27c', CLAY, .8, 9, 6); paw(b, 0, -4.05, -.4, .86); }
function paw(b, x, y, z, k) { b.chunk(x, y, z, 1.02 * k, .62 * k, 1.25 * k, SAND, CLAY, .8, 12, 8); for (const t of [-1, 0, 1]) { b.chunk(x + t * .62 * k, y - .16 * k, z - 1.05 * k, .36 * k, .42 * k, .5 * k, '#eec27c', CLAY, .85, 9, 6); b.chunk(x + t * .62 * k, y - .2 * k, z - 1.5 * k, .1 * k, .14 * k, .16 * k, INK, CLAY, .8, 6, 4); } }
/** its arm over the river, along +x from 0 to 1 (it is stretched), as thick as what you bump into */
export function sphinxArm(b) { b.gloss = .1; const oval = (x, h, y) => Array.from({ length: 12 }, (_, i) => { const a = i / 12 * 2 * Math.PI; return [x, y + Math.sin(a) * h, Math.cos(a) * 1.16]; }); b.loft([oval(0, 1.12, .5), oval(.05, 1.3, .42), oval(.13, 1.2, .24), oval(.24, 1.02, .12), oval(.6, .93, .1), oval(.9, .92, .1), oval(1, 1.05, .1)], SAND, CLAY); b.loft([oval(.76, .98, .1), oval(.86, .99, .1)], GOLD, SHINY, true); b.loft([oval(.7, .975, .1), oval(.75, .98, .1)], BLUE, CLAY, true); }
/** and the paw at the end of it: the ball is what hits, 1.9 round and 1.15 high */
export function sphinxPaw(b) { b.gloss = .1; b.chunk(12.7, 0, 0, 1.92, 1.15, 1.9, SAND, CLAY, .9, 16, 10); for (const z of [-1.1, 0, 1.1]) { b.chunk(14, -.2, z, .62, .66, .56, '#eec27c', CLAY, .85, 10, 7); b.chunk(14.55, -.25, z, .22, .24, .17, INK, CLAY, .8, 7, 5); } for (const z of [-.55, .55]) b.beam([13.6, .55, z], [14.4, .1, z * 1.05], .09, '#9a6a34'); }

// ── the ten in the hall ──
const beast = {
  king(b, s) { b.move(0, 0, .15, 0, 0, 0, .62); head(b, { skin: s, lid: .95, brow: .05, n: 10, a: '#3a4a7a', c: '#c89a4a' }); b.pop(); },
  cat(b, s) { b.chunk(0, 0, .3, 1.15, .95, .95, s, CLAY, .8, 12, 8); b.chunk(0, -.3, 1.15, .5, .34, .3, '#d8b888', CLAY, .8, 9, 6); b.chunk(0, -.12, 1.42, .14, .1, .08, RED, CLAY, .7, 6, 4); for (const k of [-1, 1]) { b.loft([ring(.42, .22, 0, 0, 8), ring(.05, .05, 1.1, 0, 8)].map(r => r.map(([x, y, z]) => [x + k * (.68 + y * .16), y + .62, z + .1])), s, CLAY); b.tor(k * 1.28, .45, .1, .2, .05, GOLD, SHINY, 0, 6, 12); for (const y of [-.2, -.36]) b.beam([k * .4, y, 1.3], [k * 1.35, y + .1, 1.1], .04, CREAM); } },
  duck(b, s) { b.chunk(0, .05, .2, 1, 1, .95, s, CLAY, .9, 12, 8); b.chunk(0, -.3, 1.45, .72, .16, .7, '#d9822e', CLAY, .8, 10, 6); b.chunk(0, -.52, 1.3, .6, .12, .55, '#b8641e', CLAY, .8, 10, 6); b.tube([[0, .95, 0], [0, 1.35, -.1], [.1, 1.6, -.4]], [.12, .09, .04], s, CLAY, 6); },
  hippo(b, s) { b.chunk(0, .3, .1, .95, .8, .8, s, CLAY, .8, 12, 8); b.chunk(0, -.35, 1, 1.2, .72, .85, s, CLAY, .75, 12, 8); for (const k of [-1, 1]) { b.oval(k * .45, .15, 1.65, .15, .11, .1, INK, TRIM, 7, 5); b.box(k * .55 - .12, -.75, 1.6, k * .55 + .12, -.4, 1.82, CREAM, TRIM); b.chunk(k * .8, 1, 0, .26, .3, .16, s, CLAY, .85, 8, 6); } },
  croc(b, s) { b.chunk(0, .2, .1, .95, .72, .85, s, CLAY, .75, 12, 8); b.chunk(0, -.15, 1.5, .62, .3, 1.3, s, CLAY, .7, 12, 7); b.chunk(0, -.55, 1.35, .55, .16, 1.15, '#8a7a4a', CLAY, .7, 10, 6); for (const k of [-1, 1]) for (let i = 0; i < 5; i++) b.box(k * .5 - .07, -.55, 1 + i * .36, k * .5 + .07, -.33, 1.14 + i * .36, CREAM, TRIM); for (const k of [-1, 1]) b.oval(k * .24, .12, 2.65, .1, .08, .08, INK, TRIM, 6, 4); },
};
export const WHO = ['cat', 'duck', 'hippo', 'croc', 'king'];
const EYES = { cat: [.45, .15, 1.16], duck: [.42, .32, 1.02], hippo: [.42, .55, .86], croc: [.42, .55, .8], king: [.39, .1, 1.28] };
/** one of the rowers on its throne, 6.7 m tall; side is which hand has the oar (+1 its own left, the river on the left bank) */
export function rower(b, who, side, awake, phone) {
  const s = awake ? '#c79a5e' : '#a98a5c', w = 1.45; b.gloss = .06;
  b.box(-w, 0, -1.6, w, 2.1, 1.1, '#a3804e', TRIM); b.box(-w - .12, 0, -1.7, w + .12, .35, 1.25, '#7d6040', TRIM); b.box(-w - .1, 2.05, -1.7, w + .1, 2.3, 1.2, awake ? GOLD : '#8d7440', CLAY); b.box(-w, 2.3, -1.7, w, 4.3, -1.25, '#a3804e', TRIM);
  b.sign('glyphs', -w + .1, .45, w - .1, 1.95, 1.115);
  for (const k of [-1, 1]) { b.chunk(k * .62, 2.45, .75, .48, .45, 1.15, s, CLAY, .7, 10, 7); b.chunk(k * .62, 1.2, 1.65, .4, 1.25, .42, s, CLAY, .7, 10, 7); b.chunk(k * .62, .22, 1.95, .44, .24, .75, s, CLAY, .7, 10, 6); }
  b.chunk(0, 2.55, .5, 1.2, .4, 1.05, awake ? CREAM : '#b8a888', CLAY, .6, 12, 6); b.box(-.24, 1.5, 1.52, .24, 2.6, 1.62, awake ? BLUE : '#56607c', TRIM);
  b.chunk(0, 3.7, -.1, 1.22, 1.3, .82, s, CLAY, .72, 14, 9);
  for (const [r, c, y] of [[.78, awake ? BLUE : '#56607c', 4.72], [1, awake ? GOLD : '#8d7440', 4.52], [1.2, awake ? RED : '#7c5244', 4.3]]) b.loft([ring(r * .9, r * .72, y + .1, 0, 12, .9), ring(r, r * .8, y - .12, 0, 12, .9)], c, CLAY, false, false);
  // the hand on its knee, and the arm that goes to the oar
  b.tube([[-side * 1.2, 4.25, 0], [-side * 1.5, 3.2, .3], [-side * .75, 2.95, 1.3]], [.42, .36, .3], s, CLAY, 8);
  b.tube([[side * 1.2, 4.25, 0], [side * 1.85, 3.3, .5], [side * 2.6, 2.75, .3]], [.42, .36, .34], s, CLAY, 8);
  b.move(0, 5.75, .1); if (who !== 'king') { const A = awake ? BLUE : '#4c5470', C = awake ? GOLD : '#8d7440'; for (let i = 0; i < 6; i++) { const y = 1.05 - i * .42, f = v => .95 + .18 * Math.max(0, .9 - v) + (v > .8 ? -.35 : 0); b.loft([ring(f(y) * 1.1, .7, y, -.35, 10), ring(f(y - .42) * 1.1, .7, y - .42, -.35, 10)], i % 2 ? C : A, CLAY, false, i === 0); } } beast[who](b, s);
  if (who !== 'king') for (const k of [-1, 1]) { const [x, y, z] = EYES[who]; b.oval(k * x, y, z, .3, .2, .1, '#2a1c1c', TRIM, 9, 6); } b.pop();
}
/** what lights up when it is going to */
export function rowerEyes(b, who) { const [x, y, z] = EYES[who]; b.move(0, 5.75, .1); for (const k of [-1, 1]) { b.oval(k * x, y, z + .06, .27, .17, .1, '#ffd23c', NEON, 10, 6); b.oval(k * x, y, z + .13, .09, .16, .07, '#ff6a1c', NEON, 7, 5); } b.pop(); }
/** the oar: hand at 0, blade at 8.9, just as long and thick as what hits you */
export function oar(b) {
  b.pole([-1.6, 0, 0], [8.2, 0, 0], .17, .15, '#a8683a', WOOD, 8); for (let i = 0; i < 6; i++) b.pole([1.3 + i, 0, 0], [1.62 + i, 0, 0], .2, .2, i % 2 ? GOLD : BLUE, CLAY, 8); b.gloss = .6;
  b.chunk(8.9, 0, 0, 1.7, .3, 1.05, GOLD, SHINY, .85, 14, 8); b.chunk(8.95, 0, 0, 1.2, .32, .62, BLUE, CLAY, .8, 12, 6); b.oval(9, 0, 0, .42, .35, .3, CREAM, TRIM, 10, 6); b.oval(9, 0, 0, .2, .38, .17, INK, TRIM, 8, 6); b.gloss = .06; for (const x of [-.25, .3]) b.chunk(x, 0, 0, .34, .4, .42, '#c79a5e', CLAY, .8, 9, 6);
}

// ── along the banks ──
/** somebody. o: robe, skin, hat ('fez' 'turban' 'straw' ''), up (arms: 0 down, 1 one, 2 both), can */
export function folk(b, o = {}) {
  const { robe = CREAM, skin = '#a86a42', hat = 'fez', up = 1, sash = RED } = o; b.gloss = .15;
  b.loft([[0, .4, .34], [.5, .37, .32], [.95, .36, .3], [1.2, .2, .18]].map(([y, w, d]) => ring(w, d, y, 0, 10, .95)), robe, CLOTH); b.loft([ring(.385, .335, .68, 0, 10, .95), ring(.385, .33, .82, 0, 10, .95)], sash, CLAY, false, false);
  b.chunk(0, 1.5, .02, .33, .37, .32, skin, CLAY, .85, 12, 8); b.oval(0, 1.45, .36, .1, .09, .1, skin, CLAY, 7, 5);
  for (const k of [-1, 1]) { b.oval(k * .14, 1.58, .29, .1, .12, .05, '#ffffff', TRIM, 9, 6); b.oval(k * .13, 1.57, .335, .045, .055, .02, INK, TRIM, 6, 4); const a = up > (k > 0 ? 0 : 1); b.tube(a ? [[k * .3, 1.1, 0], [k * .62, 1.3, .08], [k * .66, 1.78, .12]] : [[k * .3, 1.1, 0], [k * .5, .85, .1], [k * .42, .6, .22]], [.1, .09, .08], robe, CLOTH, 6); b.oval(k * (a ? .66 : .42), a ? 1.86 : .54, a ? .12 : .24, .1, .1, .1, skin, CLAY, 7, 5); }
  b.tube([[-.13, 1.33, .29], [0, 1.28, .33], [.13, 1.33, .29]], [.025, .03, .025], '#5a2418', CLAY, 5); if (o.tache) b.chunk(0, 1.375, .36, .2, .045, .05, INK, CLAY, .7, 7, 4);
  if (hat === 'fez') { b.cyl(0, 1.78, 0, .25, 2.1, .2, 10, RED, CLAY); b.pole([.05, 2.1, 0], [.26, 1.98, .08], .015, .03, INK); } if (hat === 'turban') { b.chunk(0, 1.86, -.02, .37, .17, .36, CREAM, CLOTH, .9, 10, 6); b.chunk(.05, 1.98, 0, .24, .14, .24, CREAM, CLOTH, .9, 9, 5); } if (hat === 'straw') { b.cyl(0, 1.76, 0, .55, 1.8, .52, 12, '#e8c46a', WOOD); b.cyl(0, 1.8, 0, .28, 2.05, .24, 10, '#e8c46a', WOOD); }
  if (o.can) { b.cyl(.66, 1.86, .16, .1, 2.18, .1, 9, o.can, CLAY); b.cyl(.66, 1.95, .16, .105, 2.08, .105, 9, CREAM, CLAY); }
}
/** a camel in sunglasses, 3.4 m to the top of its opinion */
export function camel(b) {
  const c = '#d59a58', d = '#b87c40'; b.gloss = .1; for (const [x, z] of [[-.42, -1], [.42, -1], [-.42, .9], [.42, .9]]) { b.pole([x, .1, z], [x, 1.7, z], .13, .2, c, CLAY, 7); b.chunk(x, .1, z + .06, .19, .12, .25, d, CLAY, .8, 7, 5); b.oval(x, .95, z, .18, .16, .18, c, CLAY, 7, 5); }
  b.chunk(0, 2.05, 0, .78, .72, 1.55, c, CLAY, .85, 12, 8); b.chunk(0, 2.85, -.15, .5, .62, .62, c, CLAY, .95, 10, 7); b.chunk(0, 2.55, -.1, .66, .36, .82, RED, CLOTH, .8, 10, 6); b.chunk(0, 2.62, -.1, .6, .4, .5, GOLD, CLOTH, .8, 10, 6); for (const k of [-1, 1]) for (let i = 0; i < 5; i++) b.pole([k * .74, 2.35, -.7 + i * .3], [k * .8, 2, -.7 + i * .3], .05, .07, i % 2 ? BLUE : GOLD, CLOTH, 5);
  b.tube([[0, 2.2, 1.35], [0, 2, 1.95], [0, 2.4, 2.45], [0, 3.1, 2.6]], [.38, .3, .24, .24], c, CLAY, 9); b.chunk(0, 3.35, 2.85, .3, .32, .5, c, CLAY, .8, 10, 7); b.chunk(0, 3.22, 3.3, .24, .22, .26, '#e6b478', CLAY, .8, 9, 6); for (const k of [-1, 1]) { b.chunk(k * .28, 3.66, 2.6, .09, .16, .08, c, CLAY, .8, 6, 5); b.chunk(k * .17, 3.46, 3.2, .15, .1, .06, INK, CLAY, .6, 7, 5); b.beam([k * .3, 3.48, 3.18], [k * .32, 3.5, 2.7], .04, INK); }
  b.beam([-.1, 3.48, 3.24], [.1, 3.48, 3.24], .04, INK); b.tube([[-.18, 3.12, 3.48], [0, 3.06, 3.56], [.2, 3.14, 3.46]], [.025, .03, .025], '#6a3a20', CLAY, 5); b.tube([[0, 2.2, -1.5], [.1, 1.8, -1.75], [.05, 1.4, -1.7]], [.07, .05, .1], d, CLAY, 6);
}
/** a mud brick house, w wide and d deep (half sizes), h high, its door to the river */
export function mudhouse(b, rnd, w, h, d, c, door, o = {}) {
  const t = '#fff0d0'; b.box(-w, 0, -d, w, h, d, c, TRIM, 'f'); const holes = [{ x0: -w * .2, x1: w * .3, y0: 0, y1: 1.9, door }]; if (w > 1.7) { holes.push({ x0: -w * .82, x1: -w * .46, y0: .95, y1: 1.75, lit: .2 }); if (h > 3.6) for (const x of [-.7, .15]) holes.push({ x0: x * w, x1: x * w + .8, y0: 2.7, y1: 3.5, lit: .3 }); }
  wall(b, rnd, -w, w, 0, h, d, c, TRIM, holes, o.trim || BLUE); b.box(-w - .12, h, -d - .12, w + .12, h + .32, d + .12, t, TRIM); for (let i = 0; i < 5; i++) { const x = mix(-w + .3, w - .3, i / 4); b.pole([x, h - .28, d - .1], [x, h - .28, d + .45], .08, .08, '#7a5230', WOOD, 6); b.box(x - .2, h + .32, d - .1, x + .2, h + .6, d + .12, t, TRIM); }
  if (o.awning) for (let i = 0; i < 5; i++) { const x = mix(-w * .5, w * .75, i / 5), e = w * .25; b.quad([x, 2, d + 1.3], [x + e, 2, d + 1.3], [x + e, 2.45, d + .05], [x, 2.45, d + .05], i % 2 ? CREAM : o.awning, CLOTH); b.quad([x, 1.78, d + 1.3], [x + e, 1.78, d + 1.3], [x + e, 2, d + 1.3], [x, 2, d + 1.3], i % 2 ? CREAM : o.awning, CLOTH); }
  if (o.dome) { b.gloss = 0; b.oval(w * .1, h + .3, -d * .2, w * .62, w * .55, w * .62, CREAM, TRIM, 14, 8); b.cyl(w * .1, h + .3 + w * .52, -d * .2, .05, h + .9 + w * .55, .02, 5, GOLD, SHINY); }
}
export function jar(b, x, z, k, c, y = 0) { b.gloss = .25; b.loft([[0, .16], [.16, .3], [.5, .4], [.82, .26], [.95, .15], [1.1, .22]].map(([h, r]) => ring(r * k, r * k, y + h * k, 0, 10, 1).map(p => [p[0] + x, p[1], p[2] + z])), c, CLAY); b.loft([ring(.385 * k, .385 * k, y + .56 * k, 0, 10, 1), ring(.35 * k, .35 * k, y + .66 * k, 0, 10, 1)].map(r => r.map(p => [p[0] + x, p[1], p[2] + z])), CREAM, TRIM, false, false); }
/** a hull, L long and W wide (half sizes), its rail at y .45 */
export function hull(b, L, W, c, rim) {
  const at = [-1.06, -.94, -.7, -.33, 0, .33, .7, .94, 1.06].map(z => z * L), ring = z => { const k = Math.abs(z) / L, w = W * (1 - Math.min(1.1, k) ** 3 * .8), up = .5 * k ** 3 * (L / 3.3); return [[-w, .45 + up, z], [-w * .92, -.05 + up * .7, z], [-w * .5, -.42 + up * .5, z], [w * .5, -.42 + up * .5, z], [w * .92, -.05 + up * .7, z], [w, .45 + up, z]]; };
  b.loft(at.map(ring), c, WOOD, true); for (const k of [0, 5]) b.tube(at.map(z => ring(z)[k]), at.map(() => .085), rim, PAINT, 6); b.box(-W * .84, .2, -L * .78, W * .84, .3, L * .78, '#b98a54', PLANK);
}
/** a felucca: that hull, a mast and one tall slanting sail */
export function felucca(b, c, stripe, L = 3.6) {
  hull(b, L, 1.3, c, CREAM); b.pole([0, .3, .5], [0, 5.2, .7], .11, .08, '#7a5230', WOOD, 7); const A = [0, .9, 3.4], T = [0, 10.4, -1.9], K = [0, 1.2, -2.9]; b.pole([0, .7, 3.6], [0, 10.7, -2.05], .09, .05, '#8a6038', WOOD, 6);
  const P = (f, g) => { const y = mix(mix(A[1], T[1], f), mix(A[1] + .1, K[1], f), g), z = mix(mix(A[2], T[2], f), mix(A[2], K[2], f), g); return [.95 * Math.sin(Math.PI * Math.min(1, f * 1.05)) * Math.sin(Math.PI * (.12 + g * .8)) + .1, y, z]; }, n = 9;
  b.sway({ dir: [.18, 0, 0], from: [0, 1, 0], to: [0, 9, 0], hz: .35 }, () => { for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) b.quad(P(i / n, j / 4), P(i / n, (j + 1) / 4), P((i + 1) / n, (j + 1) / 4), P((i + 1) / n, j / 4), i === 5 || i === 7 ? stripe : CREAM, CLOTH); });
}
/** a hippo who was asleep: only its back, its head and what lives on it, since that is all that ever comes up */
export function hippo(b, i, phone) {
  const C = ['#8d7288', '#7f7a94', '#9a7480'][i % 3], P = '#c99aa0', D = '#5d4a5c', n = phone ? 12 : 20, m = phone ? 8 : 13; b.gloss = .7;
  b.oval(0, -.05, -.55, 1.28, 1, 1.95, C, CLAY, n, m); b.oval(0, .16, -1.5, 1.02, .8, 1, C, CLAY, n, m); b.oval(0, .28, .75, .92, .78, .8, C, CLAY, n, m);
  b.chunk(0, .45, 1.3, .74, .62, .78, C, CLAY, .8, n, m); b.chunk(0, .2, 2, .9, .5, .62, P, CLAY, .72, n, m); b.chunk(0, -.16, 1.9, .78, .26, .6, D, CLAY, .7, n, m);
  for (const s of [-1, 1]) {
    b.oval(s * .36, .62, 2.36, .2, .15, .17, P, CLAY, 10, 7); b.oval(s * .36, .66, 2.5, .085, .065, .05, '#3a2834', TRIM, 7, 5);
    b.oval(s * .4, 1.02, 1.3, .25, .24, .22, C, CLAY, 11, 8); b.oval(s * .41, 1.04, 1.43, .17, .165, .11, '#ffffff', TRIM, 10, 7); b.oval(s * .39, .99, 1.52, .075, .085, .04, '#171216', TRIM, 7, 5);
    b.oval(s * .41, 1.15, 1.41, .2, .115, .15, C, CLAY, 10, 6); b.beam([s * .6, 1.2, 1.5], [s * .22, 1.27, 1.52], .06, D, TRIM, .05);        // not properly awake, and not pleased
    b.oval(s * .66, 1.05, .82, .13, .21, .1, C, CLAY, 9, 7); b.oval(s * .67, 1.05, .88, .08, .14, .06, P, CLAY, 8, 6);
    b.oval(s * .3, .06, 2.52, .085, .15, .07, '#fff6dc', TRIM, 7, 5); b.oval(s * .5, .32, 2.45, .16, .1, .1, P, CLAY, 7, 5);
  }
  for (let q = 0; q < 3; q++) b.tor(0, .1 - q * .03, .42 - q * .17, 1.02 + q * .05, .1, [GOLD, BLUE, GOLD][q], PAINT, .16, 7, phone ? 16 : 26);
  for (const [x, z, r] of [[.5, -.6, .16], [-.62, -1.1, .2], [.2, -1.7, .14]]) b.oval(x, .92 - Math.abs(x) * .34 - (z < -1.4 ? .12 : 0), z, r, .05, r, D, CLAY, 7, 4);
  if (i % 3 === 1) { b.cyl(.05, 1.02, -.4, .5, 1.06, .52, 12, '#5f9a4a', CLOTH); b.oval(.05, 1.18, -.4, .2, .15, .2, '#f6a6c0', CLOTH, 8, 6); b.oval(.05, 1.27, -.4, .09, .1, .09, '#f2c14e', CLOTH, 7, 5); }
  else { const x = .1, z = -.7; for (const s of [-1, 1]) b.pole([x + s * .07, .9, z], [x + s * .05, 1.3, z], .025, .025, '#e0913a', TRIM, 4); b.oval(x, 1.5, z - .05, .17, .2, .3, '#fdfaf2', CLOTH, 10, 7); b.tube([[x, 1.6, z + .14], [x, 1.86, z + .26], [x, 1.98, z + .2]], [.075, .06, .06], '#fdfaf2', CLOTH, 6); b.oval(x, 2.04, z + .22, .1, .1, .12, '#fdfaf2', CLOTH, 8, 6); b.pole([x, 2.03, z + .32], [x, 1.98, z + .58], .035, .008, '#e0913a', TRIM, 5); for (const s of [-1, 1]) b.oval(x + s * .075, 2.07, z + .27, .025, .03, .025, '#171216', TRIM, 5, 4); }
  return b;
}
