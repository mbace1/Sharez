// What the Nile looks like up close. Manual: LOOKS.md. Who is in it: the-nile-cast.js. The gate and the tomb: the-nile-tomb.js.
// This file puts them where the level says they are, and moves what moves by the race's own clocks.
import * as THREE from '../../vendor/three.module.min.js';
import { KIND, palm, reeds, pads, tuft, boulder, Buf, limb as bufLimb, clamp, mix } from '../look-kit.js?v=60';
import { heading, smooth } from '../parts.js?v=60';
import { IN, OUT, HALL, HIGH, SPHINX, ROWERS, TORCHES, inHall, roofOver } from './the-nile.js?v=60';
import { SAND, SHADE, BLUE, GOLD, INK, CREAM, RED, GREEN, WHO, head, sphinxHead, sphinxBody, sphinxLeg, sphinxArm, sphinxPaw, rower, rowerEyes, oar, hippo, folk, camel, mudhouse, jar, hull, felucca } from './the-nile-cast.js?v=60';
import { signs, tiled, pyramid, gate, tomb, lit, lamp, fires, daylightAt, glareAt, doorSeen, gloomAt, HOLES } from './the-nile-tomb.js?v=60';
const { TRIM, CLAY, WOOD, PLANK, CLOTH, GOLD: SHINY, PAINT, LOG, STONE } = KIND, PI = Math.PI, { sin, cos } = Math;
const STONES = '#dcae6c', PINK = '#cf8a68', PINK2 = '#b87058';

// ── the ground ─────────────────────────────────────────────────────────────
const inside = s => smooth(IN - 1.5, IN + 1.5, s) * (1 - smooth(OUT - 1.5, OUT + 1.5, s)), C = new THREE.Color(), C2 = new THREE.Color();
let river = null;                                          // whose torches light the walls
export const ground = { carved: 1,
  colour(s, d, h, side) {
    if (inside(s) > .5) { C.set(d < -.2 ? '#4a4038' : inHall(s) && d < 4.2 ? '#c89a5c' : '#cfa062'); if (!river) return '#7a5c3c'; const k = lamp(river, s, Math.max(0, h), side * (river.halfW(s) + d)); return [C.r * k[0], C.g * k[1], C.b * k[2]]; }
    if (s > OUT - 4) return d < -.6 ? '#4a4540' : h < .9 ? '#6d4a40' : h > 4.4 ? '#e0a274' : '#b8705a';
    if (d < -.6) return '#7d7048';
    return d < .9 ? '#8a6a3c' : d < 6.5 ? '#7fae34' : d < 11 ? '#b9b250' : '#f0c67e';   // black mud, green as far as the water reaches, and then sand
  },
  glsl: `float S = -vG.z; if (S > ${IN - 2}. && S < ${OUT + 1}.) { if (h > .2) { vec2 q = vec2(S, h); float r = floor(q.y / 1.3); q.x += mod(r, 2.) * 1.1; vec2 f = vec2(fract(q.x / 2.2) * 2.2, fract(q.y / 1.3) * 1.3); float j = min(min(f.x, 2.2 - f.x), min(f.y, 1.3 - f.y)); col *= (.84 + .30 * gh(vec2(floor(q.x / 2.2), r))) * mix(.42, 1., smoothstep(.02, .09, j)); } }
  else if (S > ${OUT}.) { float steep = smoothstep(.86, .66, abs(normalize(cross(dFdx(vG), dFdy(vG))).y)) * step(.3, h); col = mix(col, carved(col, vec2(vG.x * .8 + vG.z, vG.y) * .8, far), steep); float b = gn(vec2(vG.y * 1.3 + gn(vG.xz * .25) * 3., 2.)); col *= .80 + .34 * b; col = mix(col, vec3(.16, .10, .10), smoothstep(.62, .78, gn(vG.xz * .35 + vG.y * .6)) * .45 * step(.6, h)); }
  else if (d > 9.) { float r = sin(vG.x * 1.9 + vG.z * .9 + 5. * gn(vG.xz * .22)); col *= .95 + .07 * r * (1. - smoothstep(20., 70., length(vViewPosition))); }
  else if (d > 1.) { float g = gn(vG.xz * 2.4) * .6 + gn(vG.xz * 8.) * .4; col = mix(col * vec3(.72, .86, .6), col * vec3(1.18, 1.12, .9), g); }`,
};

// ── plants of our own ──────────────────────────────────────────────────────
function papyrus(rnd) {
  const b = new Buf(), g = new THREE.Color('#5f9a34'), g2 = new THREE.Color('#a9cf4c');
  for (let i = 0; i < 6; i++) { const a = i * 2.4, r = .18 + .4 * rnd(), h = 1.5 + rnd() * 1.2, x = cos(a) * r, z = sin(a) * r, X = x * 2.1, Z = z * 2.1; bufLimb(b, rnd, [x, -.4, z], [X, h, Z], .045, .03, g, 4);
    for (let k = 0; k < 13; k++) { const q = k / 13 * 6.283 + i, l = .42 + .16 * rnd(), w = .035, u = .28 + .3 * rnd(), c = .75 + .5 * rnd(), T = (o, n, y) => b.v(X + cos(q) * o - sin(q) * n, h + y, Z + sin(q) * o + cos(q) * n, g2.r * c, g2.g * c, g2.b * c); const p0 = T(0, 0, 0), p1 = T(l * .7, -w, u), p2 = T(l * .7, w, u), p3 = T(l * 1.25, 0, u * .55); b.tri(p0, p1, p2); b.tri(p1, p3, p2); } }
  return b.geo();
}

// ── what the boats sell. Each is as long and as wide as the raft it is: hx 1.3, hz 3.3, deck .45 above the middle ──
const awning = (b, sign, a) => { for (const x of [-1, 1]) for (const z of [-.7, 1.5]) b.pole([x, .3, z], [x, 2.05, z], .05, .045, '#7a5230', WOOD, 6);
  for (let i = 0; i < 6; i++) { const z = -.9 + i * .44, c = i % 2 ? CREAM : a; b.sway({ dir: [0, .06, 0], from: [0, 2.1, z], to: [1.4, 2, z], hz: .5 }, () => { for (const s of [-1, 1]) b.quad([0, 2.45, z + .44], [s * 1.3, 1.98, z + .44], [s * 1.3, 1.98, z], [0, 2.45, z], c, CLOTH); }); for (const s of [-1, 1]) b.quad([s * 1.3, 1.8, z + .44], [s * 1.3, 1.8, z], [s * 1.3, 1.98, z], [s * 1.3, 1.98, z + .44], c, CLOTH); }
  b.box(-.95, 1.98, 1.74, .95, 2.42, 1.8, '#7a5230', WOOD); b.sign(sign, -.9, 2, .9, 2.4, 1.82); };
const heap = (b, x, z, c, q, n) => { b.box(x - .42, .3, z - .34, x + .42, .62, z + .34, '#a9774a', PLANK); for (let i = 0; i < n; i++) { const a = i * 2.4, d = .3 * Math.sqrt(i / n); b.oval(x + cos(a) * d, .62 + q * .6 + .16 * (1 - i / n), z + sin(a) * d * .8, q, q, q, i % 3 ? c : '#f0b040', CLAY, 7, 5); } };
const roll = (b, x, y, z, l, c, c2) => { b.pole([x, y, z - l], [x, y, z + l], .2, .2, c, CLOTH, 10); for (const k of [-.7, .7]) b.pole([x, y, z + k * l - .08], [x, y, z + k * l + .08], .215, .215, c2, CLOTH, 10); };
export function raft(r, kit) {
  if (r.sells === 'coffin') return kit.build(b => {        // a coffin that floats, and whose it is
    const W = [[-1.9, .45], [-1.5, .72], [-.6, .82], [.55, .95], [1.1, .88], [1.55, .6], [1.9, .5]], R = ([z, w], y0, y1, k) => [[-w * k, y0, z], [w * k, y0, z], [w, y1, z], [-w, y1, z]];
    b.loft(W.map(q => R(q, -.42, .12, .8)), BLUE, PAINT); b.loft(W.map(q => R(q, .12, .2, 1)), GOLD, SHINY); b.box(-.7, .2, -1.2, .7, .26, 1.3, RED, CLOTH);
    // it is a mummy, it is relaxed, it has a drink
    b.gloss = .05; b.chunk(0, .5, -.7, .42, .26, .9, '#efe4c8', CLAY, .8, 10, 7); b.chunk(0, .85, .35, .46, .55, .4, '#efe4c8', CLAY, .85, 12, 8); b.chunk(0, 1.62, .42, .42, .42, .4, '#efe4c8', CLAY, .9, 12, 8);
    for (let i = 0; i < 5; i++) b.tor(0, .6 + i * .3, .38, .44 - .02 * Math.abs(i - 2), .03, '#c9b88e', CLAY, PI / 2 + .3 * sin(i * 2.3), 5, 14); b.box(-.3, 1.58, .74, .3, 1.8, .82, INK, TRIM); for (const k of [-1, 1]) b.oval(k * .14, 1.68, .83, .1, .09, .03, '#ffffff', TRIM, 8, 6); b.oval(-.12, 1.67, .86, .04, .05, .02, INK, TRIM, 6, 4); b.oval(.16, 1.67, .86, .04, .05, .02, INK, TRIM, 6, 4);
    b.tube([[.4, 1.15, .4], [.75, 1.05, .6], [.8, 1.4, .8]], [.13, .11, .1], '#efe4c8', CLAY, 7); b.cyl(.82, 1.35, .86, .13, 1.75, .13, 10, RED, CLAY); b.cyl(.82, 1.47, .86, .135, 1.62, .135, 10, CREAM, CLAY); b.sway({ dir: [.2, 0, .1], from: [-.4, 1.8, .2], to: [-.4, .8, -.6], hz: .8 }, () => b.quad([-.36, 1.82, .1], [-.5, 1.8, .1], [-.62, .8, -.7], [-.48, .82, -.7], '#efe4c8', CLOTH));
  }, { at: 'float' });
  return kit.build(b => {
    const n = r.sells;
    if (n === 'jars') { felucca(b, '#2f8a63', RED, 3.3); for (const [x, z, k, c] of [[-.55, 1.6, .8, '#c0673c'], [.5, 1.9, .9, BLUE], [-.1, 2.4, .6, GOLD], [.55, -.6, .7, '#c0673c'], [-.55, -.4, .85, GREEN], [.3, -1.6, .8, '#d8954c']]) jar(b, x, z, k, c, .3); b.box(-1.18, .5, -.9, -1.1, .85, 1.1, CREAM, TRIM); b.move(-1.2, 0, 0, -PI / 2); b.sign('jars', -.95, .5, .95, .88, .02); b.pop(); b.move(1.2, 0, 0, PI / 2); b.sign('jars', -.95, .5, .95, .88, .02); b.pop(); b.move(-.2, .3, -2.1, .3); folk(b, { robe: '#4f9fc4', hat: 'turban', up: 1, tache: 1 }); b.pop(); return; }
    hull(b, 3.3, 1.3, n === 'carpets' ? '#b8325c' : '#2f7f9e', '#f2c14e');
    if (n === 'carpets') { awning(b, 'rugs', '#2458b4'); for (const [x, y, z, c, c2] of [[-.7, .52, 1.9, RED, GOLD], [-.2, .52, 1.9, BLUE, CREAM], [.3, .52, 1.9, GREEN, GOLD], [.8, .52, 1.9, '#e8862c', INK], [-.45, .88, 1.9, '#7a4fc0', GOLD], [.05, .88, 1.9, GOLD, RED], [.55, .88, 1.9, CREAM, BLUE]]) roll(b, x, y, z, .75, c, c2);
      b.sway({ dir: [.1, 0, 0], from: [1.32, 1.9, 0], to: [1.32, .6, 0], hz: .5 }, () => { for (const k of [-1, 1]) for (let i = 0; i < 4; i++) b.quad([k * 1.33, 1.85 - i * .3, -.6], [k * 1.33, 1.85 - i * .3, .4], [k * 1.33, 1.55 - i * .3, .4], [k * 1.33, 1.55 - i * .3, -.6], [RED, GOLD, BLUE, GOLD][i], CLOTH); }); b.move(0, .3, -1.9, .2); folk(b, { robe: CREAM, hat: 'fez', up: 2, sash: BLUE, tache: 1 }); b.pop(); return; }
    awning(b, 'fruit', RED); b.gloss = .5; heap(b, -.6, 2.1, '#e8862c', .14, 12); heap(b, .55, 2.2, '#5fa044', .2, 6); heap(b, -.6, .1, '#d8402e', .12, 12); heap(b, .6, -.2, '#8a3f8e', .13, 11); jar(b, .5, -1.5, .85, '#c0673c', .3); jar(b, -.5, -1.2, .6, '#d9a066', .3); b.move(0, .3, -2.1, .1); folk(b, { robe: '#e9c46a', hat: 'straw', up: 2, sash: GREEN }); b.pop();
  }, { at: 'float' });
}

// everything the level's own list puts on the banks is drawn in build
export const marks = () => false, scatter = () => false;

// ── the Sphinx ─────────────────────────────────────────────────────────────
const { AT, LAP, STOPS, WALK, UP, DOWN, LIFT, WAKES } = SPHINX, S0 = AT[0], V = new THREE.Vector3(), W3 = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);
let cat = null;                                            // its body, while its arm asks where the shoulder is
function sphinx(i, kit) {
  const g = new THREE.Group(), part = (name, draw, at) => { const m = kit.mesh(kit.keep('sphinx ' + name, () => kit.build(draw, { at: 'land' })), { soft: 1, cast: !name.startsWith('leg') && name !== 'upper' }), o = new THREE.Group(); o.add(m); if (at) o.position.set(...at); g.add(o); return o; };
  if (i === 0) {
    part('body', sphinxBody); const HIPS = [[-1.9, 3.7], [1.9, 3.7], [-1.95, -3.9], [1.95, -3.9]], legs = HIPS.map(([x, z]) => part('leg', sphinxLeg, [x, 4.45, z])), still = n => part('leg' + n, b => { for (const [x, z] of HIPS.slice(0, n)) { b.move(x, 4.45, z); sphinxLeg(b); b.pop(); } }), four = still(4), three = still(3),      // standing still they are one thing to draw, not four
      asleep = part('nap', b => sphinxHead(b, { lid: 1.08, brow: .02, smile: .03 }), [0, 9.7, -4.6]), awake = part('head', b => sphinxHead(b, { look: .1 }), [0, 9.7, -4.6]), cross = part('cross', b => sphinxHead(b, { lid: .98, brow: -.36, smile: -.16, look: .06 }), [0, 9.7, -4.6]), heads = [asleep, awake, cross];   // cross: for as long as it has a wet paw
    for (const h of heads) h.scale.setScalar(1.2); let yaw = .5, pitch = .4; cat = { g, legs };
    g.userData.tick = (t, dt, p, body) => {
      const { t: T, c, s: where, walks } = SPHINX.day(p.tau), up = T > -1.5, wet = c > UP + .3 && c < LIFT + .5, lean = SPHINX.lean(c); asleep.visible = !up; awake.visible = up && !wet; cross.visible = up && wet;
      const step = (where - S0) / 8.6 * 2 * PI, swing = walks ? .5 * smooth(0, .5, c) * (1 - smooth(WALK - .6, WALK, c)) : 0;
      legs.forEach((l, j) => { const q = step + (j === 0 || j === 3 ? 0 : PI); l.rotation.set(swing * sin(q), 0, 0); l.position.y = 4.45 + (walks ? .35 * Math.max(0, cos(q)) * swing * 2.4 : 0); });
      const reach = SPHINX.reach(c) >= .1; for (const l of legs) l.visible = walks && !reach; four.visible = !walks && !reach; three.visible = reach;
      // it walks looking where it goes, stops, looks at the thing in the water, pats it, and shakes its head about it
      const shake = T > -1.5 && T < .1 ? .22 * sin(T * 24) * smooth(.1, -.5, T) : 0, tut = c > DOWN + .5 && c < LIFT ? .16 * sin((c - DOWN) * 7) : 0;
      const wantY = (!up ? .5 : walks ? mix(1.15, .5, smooth(WALK - 1.4, WALK, c)) : c > UP - .4 && c < LIFT ? .8 : .55) + .6 * lean, wantX = !up ? .30 : c > UP - .4 && c < DOWN + .6 ? .34 : .10, a = 1 - Math.exp(-4 * Math.min(dt || 1, .1) - (dt ? 0 : 9));
      yaw += (wantY - yaw) * a; pitch += (wantX - pitch) * a; for (const h of heads) h.rotation.set(pitch + .03 * sin(t * 1.3), yaw + tut + shake, shake * .5, 'YXZ'); g.rotateZ(shake * .35);
      asleep.position.y = 9.7 + .06 * sin(t * 1.6);
    };
  } else {
    const fore = part('arm', sphinxArm), hand = part('paw', sphinxPaw), upper = part('upper', b => { b.gloss = .1; const O = (z, r) => Array.from({ length: 12 }, (_, i) => { const a = i / 12 * 2 * PI; return [cos(a) * r, sin(a) * r, z]; }); b.loft([O(0, 1.05), O(.35, 1.08), O(.75, .98), O(1, 1.05)], SAND, CLAY); });
    g.userData.wet = [{ x: 7, y: -.5, z: 0, L: 5.4, H: 1.1, dx: 1, dz: 0 }, { x: 12.7, y: -.5, z: 0, r: 1.7 }];
    g.userData.tick = (t, dt, p) => {
      const { c } = SPHINX.day(p.tau), on = SPHINX.reach(c) >= .1 && cat; fore.visible = hand.visible = upper.visible = !!on; if (!on) return;
      cat.g.updateMatrixWorld(); g.updateMatrixWorld(); V.set(1.7, 5, -3.9).applyMatrix4(cat.g.matrixWorld); g.worldToLocal(V);
      const x = clamp(V.x + .9, -.2, 1.2); fore.position.set(x, 0, 0); fore.scale.set(12.5 - x, 1, 1); W3.set(x + .5, .5, 0).sub(V); const L = W3.length(); upper.position.copy(V); upper.quaternion.setFromUnitVectors(Z, W3.divideScalar(L)); upper.scale.set(1, 1, L);
    };
  }
  return g;
}
export function piece(id, i, body, kit) {
  if (id === 'sphinx') return i < 2 ? sphinx(i, kit) : false;
  if (id === 'hippo') { const g = new THREE.Group(), m = kit.mesh(kit.keep('hippo' + i % 3, () => kit.build(b => hippo(b, i, kit.phone), { at: 'float' }))); g.add(m); g.userData.wet = [{ x: 0, y: 0, z: .1, L: 1.9, H: 1.1, dx: 0, dz: 1 }];
    g.userData.tick = (t, dt, p, body) => { const up = body.at.y - kit.R.surfY(-body.at.z); g.visible = g.visible && up > -2.45; m.rotation.set(.12 * clamp(-up, 0, 1.4), .05 * sin(t * 2 + i), .03 * sin(t * 3 + i)); }; return g; }
  if (id === 'colossus') { if (i > 4) return false; const m = kit.mesh(lift(kit.keep('oar', () => kit.build(oar, { at: 'land' }))), { cast: false }); m.userData.wet = [{ x: 8.9, y: 0, z: 0, L: 1.6, H: 1, dx: 1, dz: 0 }]; const g = new THREE.Group(); g.userData.wet = m.userData.wet; m.userData.wet = null; g.add(m); g.userData.tick = () => { m.visible = -kit.view.camera.position.z > IN - 46; }; return g; }      // behind the dark door nobody sees them
}
// torchlit things that move cannot be lit corner by corner: they are simply a little warmer
const lift = g => { if (!g.userData.lifted) { g.userData.lifted = 1; const c = g.attributes.color; for (let i = 0; i < c.count; i++) c.setXYZ(i, c.getX(i) * 1.15, c.getY(i) * .98, c.getZ(i) * .8); } return g; };

// ── everything that stands still ───────────────────────────────────────────
export function build(view, add, R, kit) {
  river = R; const { phone, sim } = view, rnd = kit.rnd(21), LEN = phone ? 126 : 104;
  kit.signs(signs(R));
  const X = (s, side, d) => R.cx(s) + side * (R.halfW(s) + d), G = (s, side, d) => R.ground(X(s, side, d), -s);
  const bits = []; const put = (s, side, d, draw, o = {}) => bits.push({ s, draw, x: X(s, side, d), y: (o.wet ? R.surfY(s) : G(s, side, d)) + (o.y || 0), yaw: heading(R, s) + (o.yaw ?? -side * .95), k: o.k || 1, roll: o.roll || 0, pitch: o.pitch || 0 });
  const only = (o, s, near, far) => { add(o); view.banks.push({ m: o, s, near, far }); return o; }, take = f => { let o = null; const was = kit.add; kit.add = m => (o = m); try { f(); } finally { kit.add = was; } return o; };

  // 1. what you see from the start: three pyramids, the hill the tomb is in, and the way in
  const afar = only(kit.mesh(kit.keep('afar', () => kit.build(b => {
    for (const [s, side, d, w, h, yaw, n] of [[152, -1, 50, 34, 46, .1, 12], [198, -1, 84, 24, 32, .1, 10], [92, -1, 66, 17, 23, .1, 8], [172, 1, 72, 26, 35, -.1, 10]]) { b.move(X(s, side, d), G(s, side, d) - 3, -s, yaw); pyramid(b, w, h, n, phone ? 14 : 9); b.pop(); }
    gate(b, R);
    const at = (s, u, y) => [R.cx(s) + u, R.surfY(s) + y, -s], top = (s, u) => 12.4 + 6.4 * smooth(IN, IN + 40, s) + 1.2 * sin(s * .11 + u * .2) - Math.max(0, Math.abs(u) - 15) * .32; for (let s = IN - 1; s < OUT - 8; s += 12) for (let u = -30; u < 30; u += 10) b.quad(at(s, u, top(s, u)), at(s, u + 10, top(s, u + 10)), at(s + 12, u + 10, top(s + 12, u + 10)), at(s + 12, u, top(s + 12, u)), '#eec27c', TRIM);
  }))), IN, -8, 520); afar.renderOrder = 9;                          // after the sky, or the sky's own ball (160 m) cuts through it

  // 2. the tomb, lit by its own torches
  for (const [a, z, n] of [[IN - 1, HALL[0], 'a'], [HALL[0], HALL[1] + 1, 'b'], [HALL[1] + 1, OUT + 2, 'c']]) only(kit.mesh(kit.keep('tomb ' + n, () => lit(kit.build(b => tomb(b, R, a, z, phone, kit.rnd(a | 0))), R)), { cast: false }), (a + z) / 2, -46 - (z - a) / 2, Math.min((n === 'a' ? 150 : 112) + (z - a) / 2, (a + z) / 2 - IN + 46));       // nothing behind the dark door is drawn while it is dark
 
  const burn = take(() => kit.flames(fires(R))); add(burn); only(daylightAt(R), OUT, -2, 60); only(gloomAt(R), IN, -2, 520); const glare = only(glareAt(R), OUT, 3, 60);
  const shafts = HOLES.map(([s, r]) => { const m = take(() => kit.beams([(() => { const h = roofOver(s), A = h * 1.36, L = A + h + 11, D = [0, -1, -.12]; return { from: [R.cx(s), R.surfY(s) + h + A, -s + (h + A) * .12], dir: D, r: .95 * r * L / (A + h), len: L, k: phone ? .7 : .85 }; })()])); add(m); return { m, s, r, x: R.cx(s), from: IN + 6 }; });
  { const m = take(() => kit.beams([[-4.6, -.10, 1.5, .26], [.4, .05, 1.9, .30], [4.8, .16, 1.3, .24]].map(([u, x, r, k]) => ({ from: [R.cx(OUT + 4) + u, R.surfY(OUT) + 9.4, -OUT - 4], dir: [x, -.40, 1], r, len: 27, k })))); add(m); shafts.push({ m, s: OUT - 11, r: 5, x: R.cx(OUT), from: OUT - 46 }); }
  const eyes = ROWERS.s.map((s, i) => { const k = ROWERS.side[i], m = add(kit.mesh(kit.keep('eyes ' + i, () => kit.build(b => { b.move(R.cx(s) + k * (R.halfW(s) + 2.35), R.surfY(s) + 1, -s, -Math.atan(R.dcx(s)) - k * .42); rowerEyes(b, WHO[i]); b.pop(); })), { cast: false })); m.visible = false; return m; });
  // the way out
  only(kit.mesh(kit.keep('out', () => kit.build(b => { const s = OUT + 1, hw = R.halfW(s) - .3; b.move(R.cx(s), R.surfY(s), -s, -Math.atan(R.dcx(s))); for (const k of [-1, 1]) { const p = [k * (hw + .1), k * (hw + 9)].sort((a, c) => a - c); b.box(p[0], -3, -1.6, p[1], 15, .3, '#8a6040', TRIM); } b.box(-hw - 1, 7.4, -1.6, hw + 1, 15, .3, '#8a6040', TRIM); b.box(-hw - 1, 7.1, -1.5, hw + 1, 7.5, .5, GOLD, CLAY); b.pop(); })), { cast: false }), OUT, -6, 150);

  // 3. the lazy bit: a village that sells things to people going past
  const MUD = ['#e2b074', '#f2d49c', '#e9946a', '#6fb2cc', '#f7ead0', '#d89a58'], DOOR = [BLUE, GREEN, '#d8502c', '#2f7f9e'];
  [[-8, 1, 7, 2.6, 4.2], [4, -1, 6.4, 2.2, 3], [12, 1, 6, 2.1, 2.8, 1], [18, -1, 7.4, 2.8, 4.4, 0, 1], [23, 1, 8, 2.8, 4.4, 1], [31, -1, 5.8, 2, 2.8, 1], [35, 1, 6, 2.2, 3], [41, -1, 9, 2.6, 4.3], [46, 1, 9.4, 2.9, 4.5, 0, 1], [52, 1, 5.6, 2, 2.8, 1], [57, -1, 6, 2.3, 3.1], [69, 1, 7, 2.6, 4.2, 1], [74, -1, 7, 2.4, 3], [84, 1, 6, 2.1, 2.9], [90, 1, 10, 2.7, 4.4, 0, 1], [94, -1, 8.4, 2.6, 3.1], [103, 1, 6.6, 2.2, 3, 1]]
    .forEach(([s, side, d, w, h, awn, dome], i) => put(s, side, d + w * .4, b => mudhouse(b, kit.rnd(40 + i), w, h, 1.9 + .2 * (i % 3), MUD[(i * 5 + 1) % 6], DOOR[i % 4], { awning: awn ? [RED, BLUE, '#e8862c'][i % 3] : 0, dome, trim: [BLUE, CREAM, '#2f7f9e'][i % 3] }), { y: -.25 }));
  // boats pulled up on the mud
  [[9, 1, '#2f7f9e', RED], [28, -1, '#c8452c', BLUE], [40, 1, '#f2b92c', '#2f7f9e'], [63, -1, '#2f8a63', RED], [80, 1, '#b8325c', GOLD], [99, -1, '#2458b4', '#e8862c'], [109, 1, '#c8452c', GREEN]].forEach(([s, side, c, st]) => put(s, side, 1.5, b => { felucca(b, c, st); b.hull(0, 0, 3.4, 1.2); }, { yaw: .12 * side, roll: side * .06, y: .18 }));
  // jetties: planks from the bank to the edge of the water, with somebody on them
  for (const [s, side] of [[16, 1], [36, -1], [58, 1], [88, -1]]) put(s, side, 0, b => { b.box(-1.1, .55, -.6, 3.4, .68, .6, '#b98a54', PLANK); for (const [x, z] of [[-.9, -.5], [-.9, .5], [1.4, -.5], [1.4, .5]]) { b.pole([x, -1.6, z], [x, .95, z], .1, .09, '#7a5230', LOG); b.foot(x, z, .1); } b.move(.4, .68, 0, PI / 2 * -1 + .5); folk(b, { robe: [CREAM, '#4f9fc4', '#e9c46a'][s % 3], hat: ['fez', 'turban', 'straw'][s % 3], up: 2, can: [RED, '#7a4fc0', '#3c9a62'][s % 3] }); b.pop(); }, { wet: 1, yaw: side < 0 ? PI : 0 });
  // people, jars, carpets on a line, a camel that has seen your sort before
  const ROBE = [CREAM, '#4f9fc4', '#e9c46a', '#d8607a', '#8fc06a', '#f7f0e0'], HAT = ['fez', 'turban', 'straw', 'fez', ''], SKIN = ['#a86a42', '#8a5232', '#c08a5c', '#6e4028'];
  const crowd = (s, side, d, n, seed) => { for (let i = 0; i < n; i++) { const q = seed * 7 + i; put(s + (i - n / 2) * 1.15 + .3 * sin(q * 3), side, d + .7 * Math.abs(sin(q * 5)), b => folk(b, { robe: ROBE[q % 6], hat: HAT[q % 5], skin: SKIN[q % 4], up: q % 3, sash: [RED, BLUE, GREEN][q % 3], tache: q % 4 === 1, can: q % 3 && q % 2 ? [RED, '#7a4fc0', GOLD][q % 3] : 0 }), { yaw: -side * (.75 + .3 * sin(q)), k: 1 + .14 * sin(q * 2.3) }); } };
  crowd(2, 1, 2.2, 4, 1); crowd(24, -1, 2.4, 4, 2); crowd(47, 1, 2.3, 3, 3); crowd(70, -1, 2.4, 3, 4); crowd(94, 1, 2.2, 4, 5);
  for (const [s, side, n] of [[8, -1, 5], [30, 1, 5], [55, -1, 4], [76, 1, 5], [105, -1, 4]]) put(s, side, 2.5, b => { for (let i = 0; i < n; i++) jar(b, (i % 3 - 1) * .8 + .2 * (i > 2), i > 2 ? .7 : 0, .75 + .3 * ((i * 7) % 3) / 2, ['#c0673c', BLUE, '#d9a066', GREEN, '#e8862c'][i % 5]); });
  for (const [s, side] of [[20, 1], [50, -1], [86, 1]]) put(s, side, 3, b => { for (const x of [-2.2, 2.2]) b.pole([x, -.3, 0], [x, 2.5, 0], .08, .07, '#7a5230', WOOD); b.beam([-2.2, 2.4, 0], [2.2, 2.4, 0], .05, '#7a5230'); [[-1.5, RED, GOLD], [-.05, BLUE, CREAM], [1.4, '#7a4fc0', '#f0b040']].forEach(([x, c, e], i) => b.sway({ dir: [0, 0, .22], from: [x, 2.4, 0], to: [x, .6, 0], hz: .5, ph: i * .3 }, () => { for (let j = 0; j < 5; j++) b.quad([x - .62, 2.05 - j * .36, .02], [x + .62, 2.05 - j * .36, .02], [x + .62, 2.41 - j * .36, .02], [x - .62, 2.41 - j * .36, .02], j % 2 ? e : c, CLOTH); })); });
  put(64, 1, 3.2, camel, { yaw: -.7 }); put(66.6, 1, 2.4, b => { b.pole([0, -.3, 0], [0, 2.2, 0], .09, .08, '#7a5230', WOOD); b.box(-1.25, 1.5, .06, 1.25, 2.2, .14, '#7a5230', WOOD); b.sign('camels', -1.2, 1.54, 1.2, 2.16, .16); }, { yaw: -.5 }); put(6, -1, 4, camel, { yaw: .9, k: .92 });
  // on the first sandbank: somebody asleep on somebody else's river
  { const isle = sim.rocks.filter(k => k.isle && k.s < 80).sort((a, c) => c.r - a.r)[0]; if (isle) bits.push({ s: isle.s, x: isle.x, y: isle.y + isle.r * .93, yaw: .5, k: 1, roll: 0, pitch: 0, draw: b => { const c = '#6f9a3a', d = '#a9b860'; b.gloss = .25; b.chunk(0, .26, 0, .55, .3, 1.15, c, CLAY, .8, 12, 7); b.chunk(0, .34, 1.35, .34, .2, .62, c, CLAY, .7, 10, 6); b.chunk(0, .18, 1.3, .3, .1, .55, d, CLAY, .7, 9, 5); b.tube([[0, .24, -1], [.2, .16, -1.7], [.65, .12, -2.1]], [.34, .2, .05], c, CLAY, 8); for (let i = 0; i < 6; i++) b.chunk(0, .56 - .03 * Math.abs(i - 2), .8 - i * .36, .09, .12, .13, '#4d7a2c', CLAY, .6, 6, 4); for (const k of [-1, 1]) { b.chunk(k * .17, .56, 1.12, .12, .11, .1, c, CLAY, .85, 7, 5); b.box(k * .17 - .15, .52, 1.2, k * .17 + .15, .64, 1.25, INK, TRIM); for (const z of [-.6, .6]) b.tube([[k * .45, .2, z], [k * .8, .08, z + .1]], [.13, .1], c, CLAY, 6); } b.cyl(.75, .02, 1.3, .12, .42, .12, 9, RED, CLAY); } }); }

  // 4. somebody is awake. Where it lay, its smaller relations on the other bank, and nobody else within reach
  put(S0, -1, 4, b => { for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; b.chunk(cos(a) * 4.4, -.5, sin(a) * 6.6, 2.2, 1.2 + .4 * sin(i * 3), 2.6, '#f0c67e', TRIM, .95, 10, 6); } }, { yaw: 0 });
  const LOOKS = [[.95, 0, .02], [.7, .12, -.12], [.55, -.12, .26], [1.05, 0, 0], [.6, .1, -.28], [.8, -.08, .1], [.95, .05, -.05], [.4, -.2, .3]]; for (let i = 0; i < 8; i++) put(121 + i * 10.4, 1, 3.4, b => { b.box(-1.15, -.6, -1.9, 1.15, 1, 1.7, STONES, TRIM); b.box(-1.3, .9, -2.05, 1.3, 1.15, 1.85, GOLD, CLAY); b.sign('glyphs', -1.05, 0, 1.05, .85, 1.71); b.gloss = .08; b.chunk(0, 1.75, -.7, .78, .72, 1.3, SAND, CLAY, .8, 11, 7); b.chunk(0, 2.1, .3, .66, .95, .6, SAND, CLAY, .85, 11, 7); for (const k of [-1, 1]) b.chunk(k * .42, 1.4, 1.15, .27, .24, .75, SAND, CLAY, .75, 8, 5); b.move(0, 3.35, .35, 0, 0, 0, .52); head(b, { lid: LOOKS[i][0], smile: LOOKS[i][1], brow: LOOKS[i][2], n: 10, plaster: i === 5, a: i % 2 ? GREEN : BLUE }); b.pop(); }, { yaw: -.62 });
  crowd(133, 1, 7.5, 3, 6); crowd(166, 1, 7.4, 3, 8);

  // 5. the cataracts: what the river has done to a very nice temple
  const low = (s, side, d, w) => Math.min(...[-w, w].flatMap(i => [-w, w].map(j => G(s + i, side, d + j)))) - G(s, side, d);      // stand it on the lowest ground under it
  const column = (b, r, h, broken) => { b.cyl(0, -2.6, 0, r * 1.3, .45, r * 1.3, 12, PINK2, CLAY); b.cyl(0, .45, 0, r, h, r * .94, 12, PINK, TRIM); for (let i = 0; i < 3; i++) b.cyl(0, h * (.55 + i * .08), 0, r * 1.02, h * (.62 + i * .08), r * 1.02, 12, [BLUE, GOLD, RED][i], CLAY, false); if (broken) for (let i = 0; i < 4; i++) b.chunk(cos(i * 1.7) * r * .5, h, sin(i * 1.7) * r * .5, r * .5, .3 + .3 * sin(i * 2) ** 2, r * .5, PINK, CLAY, .4, 6, 4); else { b.cyl(0, h, 0, r * .95, h + .9, r * 1.5, 12, GREEN, CLAY); b.box(-r * 1.4, h + .9, -r * 1.4, r * 1.4, h + 1.4, r * 1.4, GOLD, CLAY); } };
  const rowY = (s, side) => { const at = [[396, 414, 1], [470, 482, 1], [546, 558, -1], [590, 608, 1]].find(q => q[2] === side && s >= q[0] && s <= q[1]) || [s, s]; let y = 1e9; for (let q = at[0]; q <= at[1]; q += 6) y = Math.min(y, G(q, side, 3.5) + low(q, side, 3.5, 1)); return y + .1; };      // a row of them stands level, or its beam floats
  for (const [s, side, d, h, br] of [[396, 1, 3, 6.4], [402, 1, 3.2, 4, 1], [408, 1, 3, 6.4], [414, 1, 3.4, 2.4, 1], [398, -1, 4, 3, 1], [470, 1, 3.6, 5.6, 1], [476, 1, 3.6, 7], [482, 1, 3.6, 7], [546, -1, 3.4, 7], [552, -1, 3.4, 4.4, 1], [558, -1, 3.4, 7], [590, 1, 3.6, 7], [596, 1, 3.6, 7], [602, 1, 3.6, 7], [608, 1, 3.6, 7]]) put(s, side, d, b => column(b, .95, h, br), { yaw: 0, roll: br ? .05 * side : 0, y: rowY(s, side) - G(s, side, d) });
  for (const [s, side, a, z] of [[405, 1, 396, 408], [479, 1, 476, 482], [599, 1, 590, 608]]) { const e = (q, y) => [X(q, side, 3.6), rowY(a, side) + y, -q]; if (s !== 405) bits.push({ s, raw: b => { b.beam(e(a - 1.4, 8.95), e(z + 1.4, 8.95), 2.2, PINK, TRIM, 1.2); b.beam(e(a - 1.6, 9.75), e(z + 1.6, 9.75), 2.7, GOLD, CLAY, .4); } }); }
  // fallen: drums of them in a row along the bank, where they rolled to
  for (const [s, side, d, n] of [[424, -1, 2.2, 5], [448, 1, 2.4, 4], [500, -1, 2.2, 5], [534, 1, 2.4, 5], [574, -1, 2.4, 4]]) for (let i = 0; i < n; i++) put(s + (i - 1) * 2.05, side, d + .25 * sin(i * 2.7), b => { b.pole([-.82, 0, 0], [.82, 0, 0], .92, .92, i % 2 ? PINK : '#d99a76', TRIM, 12); b.pole([-.2, 0, 0], [.2, 0, 0], .95, .95, [BLUE, GOLD, RED][i % 3], CLAY, 12); }, { yaw: PI / 2 + .16 * sin(i * 4), y: .55 });
  // the temple's own steps, cut stone in courses down to the water on both sides: broken, slipped, and here and there still painted
  { const q = kit.rnd(71), CUT = [PINK, PINK2, '#d99a76', '#e0a274', '#c47c60'], busy = [[442, 1], [512, 1], [584, -1], [596, -1], [604, -1], [612, 1], [618, -1], [628, 1], [628, -1]];
    for (const side of [-1, 1]) for (let s = OUT + 7; s < 640; s += 3 + 3.4 * q()) {
      const n = busy.some(([a, k]) => k === side && Math.abs(a - s) < 5) ? 1 : 1 + Math.floor(q() * 3.2), l = 1.2 + 1.3 * q();
      for (let j = 0; j < n; j++) { const d = .5 + j * 1.45 + .35 * q(), w = .8 + .3 * q(), g = G(s, side, d + w), top = Math.max(R.surfY(s) + .5 + .35 * q() + j * 1.05, g + .3 + .3 * q()), L = l * (1 - .16 * j), c = CUT[Math.floor(q() * 5)], paint = q(), h = Math.max(1.6, top - Math.min(g, R.surfY(s)) + 1), yaw = .16 * (q() - .5), roll = .10 * (q() - .5), chip = q();
        bits.push({ s, x: X(s + (q() - .5), side, d + w), y: top, yaw: heading(R, s) + yaw, k: 1, roll, pitch: .10 * (q() - .5), draw: b => { b.box(-w, -h, -L, w, 0, L, c, TRIM); b.box(-w - .07, -.24, -L - .07, w + .07, .02, L + .07, chip < .5 ? '#e8b48c' : c, CLAY); if (paint < .3) b.sign(paint < .15 ? 'glyphs' : 'frieze', -w + .1, -1.15, w - .1, -.32, L + .02); if (chip > .7) b.chunk((chip - .85) * 5 * w, .1, L * .4, .42, .3, .5, c, CLAY, .35, 6, 4); } }); }
    } }
  // needles
  for (const [s, side, d, h, roll] of [[430, -1, 9, 13, 0], [520, 1, 8, 12, -.16], [606, -1, 7, 13, 0], [388, 1, 12, 11, .1]]) put(s, side, d, b => { b.box(-1.7, -2.6, -1.7, 1.7, 1, 1.7, PINK2, TRIM); const w = [1.05, .72]; for (let q = 0; q < 4; q++) { b.move(0, 0, 0, q * PI / 2); for (let j = 0; j < 3; j++) { const f = j / 3, g = (j + 1) / 3, a = mix(w[0], w[1], f), c = mix(w[0], w[1], g); tiled(b, 'glyphs', [-a, 1 + f * (h - 1), a], [a, 1 + f * (h - 1), a], [c, 1 + g * (h - 1), c], [-c, 1 + g * (h - 1), c], 1, 1, '#ffd0b0'); } b.tri([-w[1], h, w[1]], [w[1], h, w[1]], [0, h + 1.5, 0], GOLD, SHINY); b.pop(); } }, { yaw: .3 * side, roll, y: low(s, side, d, 1.6) + .1 });
  // kings, up to their chins in it: each is the stone you would hit
  for (const [i, [s, uf]] of [[458, .55], [516, -.6], [568, -.5]].entries()) bits.push({ s, x: R.cx(s) + uf * R.halfW(s), y: R.surfY(s) + 1.45, yaw: heading(R, s) + [-.25, .3, .2][i], k: 1.08, roll: [.12, -.14, .08][i], pitch: -.12, draw: b => { head(b, { skin: '#dc9a72', lid: [.55, .8, .35][i], brow: [.3, .1, -.25][i], smile: [-.16, -.05, .1][i], plaster: i === 0, look: [.1, 0, -.12][i] }); b.foot(0, 0, 2.35); } });
  // a hand that would not let go of its drink, and a face with a view of the sky
  put(442, 1, 4.6, b => { b.gloss = .06; b.pole([0, -1.4, 0], [.2, 2, 0], 1.35, 1.1, PINK, CLAY, 12); b.pole([.05, 1.0, 0], [.1, 1.6, 0], 1.32, 1.28, GOLD, CLAY, 12); b.chunk(.2, 3, 0, 1.5, 1.35, 1.1, PINK, CLAY, .75, 12, 8); b.cyl(.2, 2.6, 1.35, .95, 6, .95, 16, RED, CLAY); b.cyl(.2, 3.5, 1.35, .98, 5, .98, 16, CREAM, CLAY); b.cyl(.2, 6, 1.35, .95, 6.2, .75, 16, '#d9d4c8', TRIM); for (let i = 0; i < 4; i++) b.tube([[1.35, 2.3 + i * .55, .5], [1.35, 2.35 + i * .55, 1.9], [.5, 2.35 + i * .55, 2.5], [-.1, 2.35 + i * .55, 2.45]], [.34, .34, .32, .26], PINK, CLAY, 8); b.tube([[-1.1, 3.3, .3], [-1.2, 3.7, 1.5], [-.7, 4, 2.2]], [.42, .38, .3], PINK, CLAY, 8); }, { yaw: -.75, roll: -.12 });
  put(490, -1, 7.5, b => { b.move(0, 3.1, 0, 0, 0, 1.15, 1.9); head(b, { skin: '#dc9a72', lid: .9, brow: .05, smile: .08 }); b.pop(); }, { yaw: .7 });
  put(540, 1, 7, b => { b.move(0, 2.2, 0, 0, -.3, 0, 1.5); head(b, { skin: '#dc9a72', lid: .3, brow: -.3, smile: -.2 }); b.pop(); b.chunk(0, -.6, -.5, 5, 1.6, 3, '#e0a274', TRIM, .9, 12, 7); }, { yaw: -.65 });
  // and everybody who came the dry way round to see it
  crowd(436, 1, 8.4, 2, 9); crowd(512, 1, 4, 3, 10); crowd(584, -1, 3, 5, 11); crowd(604, -1, 3, 6, 12); crowd(612, 1, 2.6, 5, 13); crowd(628, 1, 3, 5, 14); crowd(628, -1, 3, 5, 15); put(596, -1, 5.6, camel, { yaw: .8 }); put(618, -1, 5, camel, { yaw: .9, k: .9 });

  const by = new Map(); for (const p of bits) { const k = Math.floor(p.s / LEN); by.has(k) ? by.get(k).push(p) : by.set(k, [p]); }
  for (const [k, some] of by) kit.place(kit.mesh(kit.keep('bank ' + k, () => kit.build(b => { for (const p of some) { if (p.raw) { p.raw(b); continue; } b.move(p.x, p.y, -p.s, p.yaw, p.pitch, p.roll, p.k); p.draw(b); b.pop(); } }))), (k + .5) * LEN, LEN / 2);

  // 6. what grows, and what has fallen
  const cat0 = p => p.side < 0 && p.s > S0 - 12 && p.s < IN && p.d < 10, houses = p => bits.some(q => q.draw && Math.hypot(q.x - p.x, q.s - p.s) < (p.s > OUT ? 2.7 : 2.2)),
    steep = p => Math.abs(G(p.s, p.side, p.d + .8) - G(p.s, p.side, p.d - .8)) > 1.1 * (p.k > 1.6 ? .8 : 1);
  const palms = [...kit.along({ from: -24, to: IN - 12, every: 4.6, d: [2.6, 13], k: [.85, 1.6], chance: .8, seed: 5 }), ...kit.along({ from: OUT + 38, every: 11, d: [4, 10], k: [.8, 1.3], chance: .55, seed: 6 }).filter(p => !steep(p))].filter(p => !cat0(p) && !houses(p));
  kit.scatter(palms, kit.keep('palms', () => [1, 2].map(n => palm(kit.rnd(n), phone, '#5a9a30'))), phone ? null : kit.keep('palms far', () => palm(kit.rnd(4), true, '#5a9a30')), { sway: 1, at: phone ? 26 : 50 });
  const wild = p => bits.every(q => !q.draw || Math.abs(q.s - p.s) > 2.6 || Math.hypot(q.x - p.x, q.s - p.s) > 3);
  kit.scatter(kit.along({ from: -24, to: IN - 9, every: 2, d: [-.5, 1.2], k: [.6, 1.15], chance: .7, seed: 7 }).filter(wild), kit.keep('papyrus', () => [papyrus(kit.rnd(3)), reeds(kit.rnd(4), '#8fb03e')]), null, { sway: 1, end: phone ? 70 : 95, cast: false });
  if (!phone) kit.scatter(kit.along({ from: -24, to: IN - 9, every: 1.6, d: [1.2, 6], k: [.8, 1.9], chance: .8, seed: 8, tints: ['#ffffff', '#d8f0a0', '#fff0a0'] }), kit.keep('tufts', () => tuft(kit.rnd(5), '#7fae34')), null, { sway: 1, end: phone ? 40 : 60, cast: false });
  if (!phone) kit.scatter(kit.along({ from: -20, to: IN - 26, every: 6, d: [-2.4, -.4], k: [.8, 1.5], chance: .45, seed: 9, wet: 1 }), kit.keep('pads', () => pads(kit.rnd(6), '#5f9a4a')), null, { end: phone ? 40 : 70, cast: false });
  { const TINT = ['#c77a5e', '#a45f4c', '#d8946e', '#8a5044'], by = new Map(), list = [...kit.along({ from: OUT + 9, every: 1.9, d: [.1, 1.5], k: [.4, 1.05], chance: .6, tints: TINT, seed: 12 }), ...kit.along({ from: OUT + 10, every: 3.2, d: [4, 16], k: [1, 2.9], chance: .9, tints: TINT, seed: 13 }).filter(p => !houses(p) && !steep(p) && palms.every(q => Math.hypot(q.x - p.x, q.s - p.s) > 1 + p.k)), ...phone ? [] : kit.along({ from: -20, to: IN - 20, every: 9, d: [12, 34], k: [.6, 1.7], chance: .6, tints: ['#e8c080', '#d8a868'], seed: 14 })];
    for (const p of list) { const k = Math.floor(p.s / LEN); by.has(k) ? by.get(k).push(p) : by.set(k, [p]); } for (const [k, some] of by) kit.place(kit.mesh(kit.keep('stones ' + k, () => { const b = new Buf(), r = kit.rnd(k + 60); for (const p of some) boulder(b, r, p.x, p.y + (p.s > OUT ? p.k > 1 ? -.42 : -.12 : .1) * p.k, p.z, .95 * p.k, .8 * p.k, .85 * p.k, C2.set(p.tint), R.surfY(p.s), 0, phone || p.k < 1.4 ? 1 : 2, 7); return b.geo(); }), { rock: 1, cast: (k + 1) * LEN > OUT }), (k + .5) * LEN, LEN / 2); }

  // 7. sand off its back, sand under its feet, and what the paw does to the river: all on its own clock
  const clock = { value: 0 }, air = [], sand = [1, .82, .52], from = (s, d, h) => [X(s, -1, d), Math.max(G(s, -1, d), R.surfY(s)) + h, -s];
  const fly = (at, go, r0, r1, a, birth, life, col = sand) => air.push({ at, go, r0, r1, a, col, birth, life });
  for (let i = 0; i < 34; i++) { const z = -6 + 12 * rnd(), k = rnd() < .5 ? -1 : 1; fly(from(S0 - z, 3.6 + k * 2.4, 1.6 + 3.6 * rnd()), [-k * (1.5 + 2.5 * rnd()), -.6 - rnd(), 1.5 * rnd()], .4, 1.7 + rnd(), .62, .7 + 2 * rnd(), 1.6 + rnd()); }
  for (let n = 0; n < STOPS; n++) { for (let j = 0; j < 9; j++) { const c = .4 + j * .4, s = mix(AT[n], AT[n + 1], smooth(0, WALK, c)) + (j % 2 ? 4 : -4); fly(from(s, j % 4 < 2 ? 1.8 : 5.4, .2), [.4, 1.1, .3], .4, 1.5, .5, WAKES + n * LAP + c, 1.4); }
    const s = AT[n + 1] + 4.3; for (let j = 0; j < 14; j++) { const u = -11.2 + 11 * (j / 13), a = j * 2.1; fly(from(s + 1.3 * sin(a), u, .1), [1.4 * cos(a), 2.4 + 1.6 * rnd(), 1.6 * sin(a)], .35, 1.5, .8, WAKES + n * LAP + DOWN - .05 + .02 * j, 1.1 + .5 * rnd(), [1, 1, 1]); } }
  const dust = take(() => kit.puffs(air, clock)); add(dust);
  // motes in the shafts, mist under the drops
  const mist = take(() => kit.puffs([...HOLES.flatMap(([s]) => kit.steam(R.cx(s), R.surfY(s) + .3, -s, .8, 4).map(p => ({ ...p, a: .16, col: [1, .86, .6] }))), ...[OUT + 10, 440, 490, 546].flatMap(s => [-1, 1].flatMap(k => kit.spray(R.cx(s) + k * (R.halfW(s) - 1.4), R.surfY(s + 3), -s - 3, 1.4, 5)))])); add(mist);

  // where each blade is going to land: the eyes throw it on the water, from the wall out, and it is gone when the blade is down
  const crew = sim.pieces.list.find(p => p.id === 'colossus'), NR = 10, NA = 4, spots = (() => {
    const P = [], Q = [], I = []; for (let i = 0; i < 5; i++) { const s = ROWERS.s[i], k = ROWERS.side[i], h = heading(R, s), u0 = k * (R.halfW(s) + ROWERS.back), x = R.cx(s) + u0 * cos(h), z = -s - u0 * sin(h), o = P.length / 3;
      for (let a = 0; a <= NA; a++) for (let j = 0; j <= NR; j++) { const l = mix(1.7, 10.7, j / NR), pull = mix(-.15, .54, a / NA), y = k < 0 ? h + pull : h + PI - pull; P.push(x + cos(y) * l, R.surfY(s) + .2, z - sin(y) * l); Q.push(j / NR, a / NA, i); }
      for (let a = 0; a < NA; a++) for (let j = 0; j < NR; j++) { const q = o + a * (NR + 1) + j; I.push(q, q + 1, q + NR + 2, q, q + NR + 2, q + NR + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(Q, 3)); g.setIndex(I);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -60, uniforms: { uC: { value: [-1, -1, -1, -1, -1] } },
      vertexShader: 'attribute vec3 aQ; varying vec2 q; varying float c; uniform float uC[5]; void main(){ q = aQ.xy; c = uC[int(aQ.z + .5)]; gl_Position = c < 0. ? vec4(2., 2., 2., 1.) : projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec2 q; varying float c; void main(){ float front = smoothstep(0., 1.1, c) * 1.08, on = smoothstep(front, front - .06, q.x) * smoothstep(${(ROWERS.down + .12).toFixed(2)}, ${(ROWERS.down - .1).toFixed(2)}, c), e = min(min(q.y, 1. - q.y) * 3.4, 1. - q.x), rim = 1. - smoothstep(.05, .13, e), beat = c > ${ROWERS.warn.toFixed(2)} ? .5 + .5 * sin(c * 30.) : .35;
  float bar = step(.55, fract(q.x * 5. + abs(q.y - .5) * 1.2 - c * 1.6)); vec3 col = mix(vec3(1., .26, .02), vec3(1., .60, .07), max(rim, bar * .7)); gl_FragColor = vec4(col, on * max(rim * .95, .30 + .26 * bar + .22 * beat)); 
  #include <colorspace_fragment>
}` })); m.frustumCulled = false; m.renderOrder = 2; m.visible = false; add(m); return m; })();
  // the four torches nearest the lens lie on the water, not the first four on the river
  const FIRES = kit.fires.map(f => f.at); let lying = null;
  const beast = sim.pieces.list.find(p => p.id === 'sphinx'), seen = Array.from({ length: 48 }, (_, i) => doorSeen(R, OUT - 47 + i)), door = [R.cx(OUT + 1), R.surfY(OUT) + 4.6, -OUT - 1], TORCH = [1, .36, .07], DAYLIGHT = [1, .62, .26];
  return { update(dt, t) {
    const s = -view.camera.position.z; if (kit.wet) lying ||= view.renderer.properties.get(view.white.mesh.material)?.uniforms?.uFire?.value;
    const k = s < OUT - 47 || s > OUT ? 0 : seen[clamp(Math.floor(s - OUT + 47), 0, 47)] * smooth(OUT - 47, OUT - 38, s); glare.material.uniforms.uK.value = .62 * k * (1 - smooth(OUT - 12, OUT - 4, s)); glare.quaternion.copy(view.camera.quaternion);
    if (lying) { const first = Math.max(0, FIRES.findIndex(f => -f[2] > s + 3)); for (let i = 0; i < lying.length; i++) { const f = FIRES[Math.min(FIRES.length - 1, first + i)]; lying[i].set(f[0], f[1], f[2], s < OUT ? 2.4 * smooth(IN - 6, IN + 8, s) : 0); }
      if (k > 0) { lying[0].set(door[0], door[1], door[2], 5 * k); lying[1].set(door[0] - 4, door[1], door[2], 2.6 * k); } kit.wet.fire.setRGB(...TORCH.map((c, i) => mix(c, DAYLIGHT[i], k))); }
    for (const f of shafts) { const q = smooth(f.r + 1, f.r + 9, f.s - s); f.m.visible = q > .02 && s > f.from && f.s - s < 90; f.m.scale.x = q; f.m.position.x = f.x * (1 - q); }   // they close as you come up to them: a lens inside one sees only haze
    burn.visible = s > IN - 66 && s < OUT; afar.castShadow = !phone && s > IN - 70; mist.visible = s > IN; if (beast) { clock.value = beast.on >= 0 ? beast.tau : 0; dust.visible = beast.on >= 0 && !beast.done && s < 230; }
    spots.visible = false; for (let i = 0; i < 5; i++) { const c = crew && crew.on >= 0 && !crew.done ? ROWERS.at(crew.tau, crew.run, i) : 0;
      const lands = c > .02 && c < ROWERS.down + .12 && Math.abs(ROWERS.s[i] - s) < 60; spots.material.uniforms.uC.value[i] = lands ? c : -1; if (lands) { spots.visible = true; const P = spots.geometry.attributes.position, n = (NR + 1) * (NA + 1); for (let j = i * n; j < i * n + n; j++) P.setY(j, sim.water.height(P.getX(j), P.getZ(j)) + .14); P.needsUpdate = true; } eyes[i].visible = c > .02 && c < ROWERS.out && !(c < .5 && Math.floor(c * 12) % 2) && Math.abs(ROWERS.s[i] - s) < 90; }
  }, free() { river = river === R ? null : river; cat = null; } };
}
