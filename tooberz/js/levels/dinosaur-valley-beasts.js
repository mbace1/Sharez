// The animals of Dinosaur Valley: one skin over a few bones each. Everything that can touch you (feet, tail)
// stands exactly where the piece says; only what is over your head bends by itself.
import * as THREE from '../../vendor/three.module.min.js';
import { KIND } from '../look-kit.js?v=24';
import { smooth, clamp, mix } from '../parts.js?v=24';
import { FLY, T, clock, COATS, JOINT } from './dinosaur-valley.js?v=24';
const { CLAY, CLOTH, WOOD } = KIND, PI = Math.PI, V = new THREE.Vector3(), D = new THREE.Vector3(), Q = new THREE.Quaternion(), Z = new THREE.Vector3();
export const lin = h => new THREE.Color(h).toArray(), blend = (a, b, k) => [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * k);

/** a body: rings along a spine [x, y, half height, half width] that lies in the x, y plane. paint(x, y, up) gives its colour, up 1 on the back and -1 on the belly */
export function hide(b, spine, paint, o = {}) {
  const n = o.n || 14, sub = o.sub || 3, P = [], at = (i, f) => { const q = [i - 1, i, i + 1, i + 2].map(k => spine[clamp(k, 0, spine.length - 1)]); return [0, 1, 2, 3].map(k => { const [a, c, d, e] = q.map(v => v[k]); return .5 * (2 * c + (d - a) * f + (2 * a - 5 * c + 4 * d - e) * f * f + (3 * c - a - 3 * d + e) * f ** 3); }); };
  for (let i = 0; i < spine.length - 1; i++) for (let k = 0; k < sub; k++) P.push(at(i, k / sub)); P.push(spine.at(-1));
  const z0 = o.z || 0, first = b.n;
  P.forEach(([x, y, h, w], i) => { const [ax, ay] = P[Math.max(0, i - 1)], [bx, by] = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(bx - ax, by - ay) || 1, ux = -(by - ay) / l, uy = (bx - ax) / l;
    for (let k = 0; k <= n; k++) { const a = PI + k / n * 2 * PI, up = Math.cos(a), q = Math.max(.02, h) * up; b.col(paint(x, y, up, i)); b.v(x + ux * q, y + uy * q, z0 + Math.sin(a) * Math.max(.02, w), o.kind ?? CLAY, 0, 0); } b.wt?.(x, y); });
  for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < n; k++) { const a = first + i * (n + 1) + k, c = a + n + 1; b.i.push(a, c, a + 1, a + 1, c, c + 1); }
}
/** build(b, put) draws it at rest; put(i, j, w) says who moves what was drawn since: bone i, and bone j by w */
function skinned(kit, bones, draw) {
  const W = [], geo = kit.build(b => { const put = (i, j = i, w = 0) => { while (W.length < b.n) W.push([i, j, w]); }; draw(b, put, (i, w) => W.push([i, 0, w])); put(0); }, { at: 'float' });
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(W.flatMap(w => [w[0], w[1], 0, 0]), 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(W.flatMap(w => [1 - w[2], w[2], 0, 0]), 4));
  geo.userData.bones = bones; return geo;
}
const ALIVE = new Set();
function live(kit, geo) {
  const m = new THREE.SkinnedMesh(geo, kit.paint({ soft: 2 })), B = geo.userData.bones.map(([p, x, y, z]) => { const o = new THREE.Bone(), q = p < 0 ? [0, 0, 0, 0] : geo.userData.bones[p]; o.position.set(x - q[1], y - q[2], z - q[3]); return o; });
  geo.userData.bones.forEach(([p], i) => (p < 0 ? m : B[p]).add(B[i])); m.updateMatrixWorld(true); const s = new THREE.Skeleton(B); m.bind(s); ALIVE.add(s); m.frustumCulled = false; m.castShadow = !kit.phone; m.receiveShadow = !kit.phone; m.userData.bones = B; m.userData.home = B.map(b => b.position.clone()); return m;
}
export const free = () => { for (const s of ALIVE) s.dispose(); ALIVE.clear(); };
function eye(b, put, bone, x, y, z, r, side, white = '#fffdf2') { b.gloss = 1; b.oval(x, y, z, r, r, r, white, CLAY, 12, 9); b.oval(x, y, z + side * r * .62, r * .56, r * .56, r * .46, '#141018', CLAY, 10, 7); b.oval(x + r * .16, y + r * .26, z + side * r * 1.03, r * .15, r * .15, r * .08, '#ffffff', CLAY, 6, 5); put(bone); b.gloss = .3; }
/** turn an eye (its pupil on local z * side) at the lens, as far as an eye goes; blink closes it */
function look(bone, side, lens, shut) { bone.parent.worldToLocal(D.copy(lens)).sub(bone.position).normalize(); if (D.z * side < .45) { D.z = .45 * side; D.normalize(); } bone.quaternion.setFromUnitVectors(Z.set(0, 0, side), D); bone.scale.set(1, shut ? .12 : 1, 1); }

// ── the long-necks ──
const KNEE = 4.7, LEGS = [[2.5, 1.25], [2.5, -1.25], [-2.5, 1.25], [-2.5, -1.25]];
const NECK_BONES = [[-1, 0, 0, 0], [0, 3.2, 8.6, 0], [1, 5.5, 11.3, 0], [2, 7.3, 14.8, 0], [0, -4.2, 7.5, 0], [4, -8, 7, 0], ...LEGS.map(([x, z]) => [0, x, -2.4, z]), ...LEGS.map(([x, z]) => [0, x, KNEE, z]), [3, 8.55, 16.15, .74], [3, 8.55, 16.15, -.74]];
function neckGeo(kit, [skin, dark, belly]) {
  const S = lin(skin), K = lin(dark), B = lin(belly), WET = blend(K, [.01, .02, .03], .72), rnd = kit.rnd(9), spots = Array.from({ length: 26 }, () => [-5 + rnd() * 9.5, rnd() * .8 + .15, .3 + rnd() * .45]);
  const paint = (x, y, up) => { let c = blend(S, B, smooth(-.35, -.75, up)); if (up > .25) c = blend(c, K, smooth(.25, .95, up) * .55); if (up > -.2 && Math.sin(x * 2.1 + (y > 9 ? y * 1.9 : 0) + 1.2 * up) > .62) c = blend(c, K, .85); return c; };
  return skinned(kit, NECK_BONES, (b, put, put1) => {
    b.gloss = .1;
    b.wt = (x, y) => { if (x < -3.4) x < -7 ? put(4, 5, smooth(-7, -9.4, x)) : put(0, 4, smooth(-3.4, -5.6, x)); else if (x > 2.4 && y > 7.9) y > 13.8 ? put(2, 3, smooth(13.8, 15, y)) : y > 10.4 ? put(1, 2, smooth(10.4, 12.2, y)) : put(0, 1, smooth(2.4, 4, x)); else put(0); };
    hide(b, [[-14, 8.9, .08, .08], [-12, 7.9, .26, .24], [-9.8, 7.1, .5, .46], [-7.6, 6.9, .8, .74], [-5.6, 7.1, 1.25, 1.2], [-3.8, 7.6, 1.85, 1.75], [-1.6, 7.9, 2.35, 2.2], [.8, 7.9, 2.35, 2.2], [2.6, 8.2, 1.9, 1.8], [3.9, 9.2, 1.4, 1.35], [4.9, 10.5, 1.08, 1.05], [5.7, 12, .9, .88], [6.4, 13.5, .8, .8], [7, 14.8, .78, .8], [7.4, 15.5, .6, .66]], paint, { n: kit.phone ? 10 : 16, sub: kit.phone ? 2 : 3 });
    // knobs along the back
    for (let i = 0; i < 9; i++) { const x = -4.6 + i * .95, y = 9 + 1.15 * Math.sin(clamp((x + 5) / 8, 0, 1) * PI) + (x > 2.4 ? (x - 2.4) * .8 : 0); b.oval(x, y, 0, .34, .3, .22, dark, CLAY, 7, 5); b.wt(x, x > 2.4 ? 8.4 : 7.5); }
    b.gloss = .3;
    // the head: a big soft loaf with a grin, two nubs, and lunch hanging out of it
    b.oval(8.1, 15.5, 0, 1.2, .98, 1.02, skin, CLAY, 14, 10); b.chunk(9.55, 15.15, 0, 1.2, .66, .9, skin, CLAY, .72, 14, 9); b.chunk(9.35, 14.62, 0, 1.12, .36, .8, belly, CLAY, .7, 12, 7);
    b.tube([[8.3, 15.05, 1], [9, 14.78, .97], [9.9, 14.76, .84], [10.55, 14.86, .45], [10.72, 14.9, 0], [10.55, 14.86, -.45], [9.9, 14.76, -.84], [9, 14.78, -.97], [8.3, 15.05, -1]], [.08, .07, .07, .07, .07, .07, .07, .07, .08], '#1d2a4a', CLAY, 5);
    for (const s of [-1, 1]) { b.oval(10.5, 15.5, s * .34, .13, .1, .1, '#1d2a4a', CLAY, 7, 5); b.oval(8.6, 15, s * .98, .3, .22, .12, '#ff8fa8', CLAY, 8, 5); b.pole([7.9, 16.2, s * .34], [7.65, 17, s * .46], .17, .13, dark, CLAY, 7); b.oval(7.65, 17.05, s * .46, .24, .22, .24, '#ffd25a', CLAY, 8, 6); }
    for (const [i, z] of [[0, .5], [1, .66], [2, .4]]) b.quad([10.2, 14.8, z], [10.4 + .2 * i, 14.75, z + .3], [10.5 + .3 * i, 13.7 - .3 * i, z + .5], [10.2 + .2 * i, 13.9 - .3 * i, z + .2], i % 2 ? '#8fd040' : '#5aa62e', CLOTH);
    for (const s of [-1, 1]) { b.oval(8.5, 16.3, s * .72, .56, .5, .5, dark, CLAY, 10, 7); } put(3);
    for (const [k, s] of [[14, 1], [15, -1]]) eye(b, put, k, 8.55, 16.15, s * .86, .46, s);
    // legs: a post from the sole to well over your head, and it slides up into a big soft thigh with folds at the knee
    b.gloss = 0; const MARK = blend(S, B, .3), n = kit.phone ? 9 : 14, spot = (y, a, j) => y > 2 && Math.sin(y * 1.55 + j * 2.1) + Math.sin(a * 2 + y * .5 + j * 1.3) > .85;
    const post = (Y, R, at) => { const first = b.n; Y.forEach((y, i) => { for (let k = 0; k <= n; k++) at(y, R[i], k / n * 2 * PI, i, k); }); for (let i = 0; i < Y.length - 1; i++) for (let k = 0; k < n; k++) { const a = first + i * (n + 1) + k, c = a + n + 1; b.i.push(a, c, a + 1, a + 1, c, c + 1); } };
    LEGS.forEach(([x, z], j) => {
      post([-2.4, -2.2, -1.6, -.4, .4, 1, 1.35, 1.7, 2.1, 2.7, 3.3, 3.9, 4.6, 5.9], [.82, .92, .88, .79, .78, .78, .78, .79, .8, .81, .82, .83, .83, .8], (y, r, a) => { const drip = 1.5 + .22 * Math.sin(a * 2 + j) + .14 * Math.sin(a * 5 + j * 2); b.col(y < drip ? WET : y < drip + .3 ? MARK : spot(y, a, j) ? K : S); b.v(x + Math.cos(a) * r, y, z + Math.sin(a) * r, CLAY, 0, 0); }); put(6 + j);
      const Y = [4.3, 4.34, 4.5, 4.66, 4.74, 4.9, 5.08, 5.16, 5.5, 6.1, 6.9, 7.7, 8.4, 9]; post(Y, [.8, .94, 1.02, .97, .9, 1.06, 1.06, .98, 1.12, 1.36, 1.5, 1.42, 1, .05], (y, r, a, i) => { const l = smooth(5, 8.8, y); b.col(i === 0 || i === 4 || i === 7 ? blend(S, K, .7) : spot(y, a, j) ? K : S); b.v(x * (1 - .1 * l) + Math.cos(a) * r, y, z * (1 - .34 * l) + Math.sin(a) * r, CLAY, 0, 0); });
      Y.forEach(y => { for (let k = 0; k <= n; k++) put1(10 + j, smooth(5.1, 8, y)); });
      b.cyl(x, -2.4, z, .8, -2.39, .8, n, '#c9b48a', CLAY); b.gloss = .8; for (const q of [-.6, 0, .6]) b.oval(x + Math.cos(q) * .8, -2.12, z + Math.sin(q) * .8, .2, .24, .24, '#fff0cc', CLAY, 7, 5);
      if (!kit.phone) for (let q = 0; q < 6; q++) { const a = q * 1.05 + j; b.oval(x + Math.cos(a) * .79, .45 + (q * 7 % 5) * .24, z + Math.sin(a) * .79, .05, .15, .05, '#c8f4ff', CLAY, 5, 4); } b.gloss = 0; put(6 + j); });
  });
}
const PAINT = COATS;
export function longNeck(kit, h, H) {
  const [, , k] = H, geo = kit.keep('neck' + PAINT[h][0], () => neckGeo(kit, PAINT[h])), m = live(kit, geo), g = new THREE.Group(), B = m.userData.bones; m.scale.setScalar(k); g.add(m); let yaw = 0, close = 0;
  g.userData.tick = (t, dt, piece, body) => {
    const lens = kit.view.camera.position, many = (kit.view.panes?.lenses?.length || 0) > 1; m.material = kit.paint(many ? { soft: 2 } : {}); Q.copy(body.q).invert();
    for (let j = 0; j < 4; j++) { const a = piece.bodies[h * 5 + 1 + j].at; V.set(a.x - body.at.x, a.y - body.at.y, a.z - body.at.z).applyQuaternion(Q).divideScalar(k); const up = clamp((V.y + 2.4) / 2.7, 0, 1); B[6 + j].position.copy(V); B[10 + j].position.set(V.x + .25 * up, KNEE + .35 * up, LEGS[j][1]);
      // right in front of the lens a leg goes away altogether, shadow and all; with several lenses it thins out for each by itself
      const o = piece.bodies[h * 5 + 1 + j].at, s = many ? 1 : Math.max(.0001, smooth(2.6, 3.3, Math.hypot(o.x - lens.x, o.z - lens.z) - .8 * k)); B[6 + j].scale.setScalar(s); B[10 + j].scale.setScalar(s); }
    // it has seen you: the neck comes round and down
    V.set(lens.x - body.at.x, lens.y - body.at.y, lens.z - body.at.z).applyQuaternion(Q); const d = V.length(), e = 1 - Math.exp(-dt * 1.6), want = d < 52 && V.z > -4 ? clamp(Math.atan2(-V.z, V.x - 6 * k), -2.3, 2.3) : 0;
    yaw += (want - yaw) * e; const c = clock(H, piece.tau); close += (smooth(62, 36, d) * (want ? 1 : 0) * smooth(6, 11, c) * smooth(T - 6, T - 9, c) - close) * e; const s = Math.sin(t * .8 + h * 2), w = Math.sin(t * 1.23 + h);
    B[1].rotation.set(0, yaw * .3 + .06 * s, .05 * w - .8 * close); B[2].rotation.set(0, yaw * .32 + .05 * w, .04 * s - .3 * close); B[3].rotation.set(.08 * s + .22 * close * Math.sin(t * .5 + h), yaw * .38, -.1 + .05 * w + .86 * close, 'YZX');
    B[4].rotation.set(0, .2 * s, .05 * w); B[5].rotation.set(0, .3 * Math.sin(t * .8 + h * 2 - .8), .06 * s);
    g.updateMatrixWorld(true); const shut = (t * .31 + h * .37) % 1 > .96; look(B[14], 1, lens, shut); look(B[15], -1, lens, shut);
  };
  return g;
}

// ── the flyers ──
const WING = (s) => [[0, .35, .25, s * .45], [0, .35, .25, s * .45]];
const FLY_BONES = [[-1, 0, 0, 0], [0, .3, .25, .45], [1, .5, .35, 3], [0, .3, .25, -.45], [3, .5, .35, -3], [0, 1.5, .6, 0], [5, 2.75, 1.5, .3], [5, 2.75, 1.5, -.3], [0, -.3, -.35, .3], [0, -.3, -.35, -.3]];
function flyGeo(kit) {
  const S = lin('#8f45d0'), K = lin('#54208c'), B = lin('#ffd9a8'), PINK = lin('#ff5fa2'), HOT = lin('#ff9a4a');
  return skinned(kit, FLY_BONES, (b, put) => {
    b.gloss = .35; b.wt = x => x > 1 ? put(0, 5, smooth(1, 1.9, x)) : put(0);
    hide(b, [[-2.5, .1, .06, .1], [-1.6, 0, .24, .3], [-.5, 0, .56, .6], [.5, .12, .58, .6], [1.2, .5, .36, .36], [1.8, 1, .28, .28], [2.3, 1.3, .3, .3]], (x, y, up) => up < -.3 ? B : Math.sin(x * 5) > .5 && up > .3 ? K : S, { n: 10 });
    b.oval(2.55, 1.35, 0, .56, .46, .42, '#8f45d0', CLAY, 12, 8); put(5);
    b.loft([[2.8, .34, .3], [3.6, .24, .2], [4.7, .05, .05]].map(([x, h, w]) => [[x, 1.2 + h, 0], [x, 1.2, w], [x, 1.16, 0], [x, 1.2, -w]]), '#ffb52e', CLAY); b.loft([[2.8, .2, .24], [3.5, .13, .16], [4.3, .03, .04]].map(([x, h, w]) => [[x, 1.1, 0], [x, 1.08, w], [x, 1.08 - h, 0], [x, 1.08, -w]]), '#f08a28', CLAY); put(5);
    b.slab([[2.5, 1.7], [1.9, 2], [.7, 2.35], [1.5, 1.6], [2.1, 1.35]], .08, .2, '#ff5fa2', CLAY); put(5); for (const [k, s] of [[6, 1], [7, -1]]) eye(b, put, k, 2.75, 1.55, s * .36, .27, s);
    // wings: an arm along the front, skin hung from it in scallops
    for (const s of [1, -1]) { const one = s > 0 ? 1 : 3, two = one + 1, n = 12, F = []; for (let i = 0; i <= n; i++) { const f = i / n, z = .45 + 5.9 * f; F.push([mix(.75, 1.5, Math.sin(Math.min(1, f * 1.7) * PI / 2)) - 2.3 * f * f, .3 + .25 * Math.sin(f * PI), s * z, (2.5 * (1 - f ** 1.4) + .1) * (.86 + .14 * Math.cos(f * 4 * 2 * PI)), f]); }
      const w = f => f < .3 ? put(0, one, smooth(-.02, .06, f)) : put(one, two, smooth(.34, .52, f)); const o = b.n;
      for (const [x, y, z, c, f] of F) { for (let k = 0; k <= 3; k++) { b.col(blend(blend(PINK, HOT, k / 3), K, k === 3 ? .55 : f > .9 ? .3 : 0)); b.v(x - c * k / 3, y - .16 * Math.sin(k / 3 * PI), z, CLAY, 0, 0); } w(f); }
      for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const a = o + i * 4 + k; b.i.push(a, a + 4, a + 1, a + 1, a + 4, a + 5); }
      const arm = b.n, q = 7; for (const [x, y, z, , f] of F) { const R = .2 - .14 * f; for (let k = 0; k <= q; k++) { const a = k / q * 2 * PI; b.col(blend(S, K, .5 - .5 * Math.sin(a))); b.v(x + Math.cos(a) * R, y + Math.sin(a) * R, z, CLAY, 0, 0); } w(f); }
      for (let i = 0; i < n; i++) for (let k = 0; k < q; k++) { const a = arm + i * (q + 1) + k, c = a + q + 1; s < 0 ? b.i.push(a, c, a + 1, a + 1, c, c + 1) : b.i.push(a, a + 1, c, a + 1, c + 1, c); }
      for (const i of [3, 6, 9]) { const [x, y, z, c, f] = F[i]; b.pole([x, y, z], [x - c * .95, y - .06, z], .05, .02, '#54208c', CLAY, 4); w(f); } }
    // the feet that take hold of you
    for (const [k, s] of [[8, 1], [9, -1]]) { b.pole([-.3, -.3, s * .3], [-.15, -1.25, s * .42], .15, .1, '#ffb52e', CLAY, 7); for (const a of [-.7, 0, .7, 3.1]) b.tube([[-.15, -1.25, s * .42], [-.15 + Math.cos(a) * .4, -1.4, s * .42 + Math.sin(a) * .4], [-.15 + Math.cos(a) * .42, -1.72, s * .42 + Math.sin(a) * .42]], [.09, .08, .02], '#ffb52e', CLAY, 5); put(k); }
  });
}
export function flyer(kit) {
  const m = live(kit, kit.keep('flyer', () => flyGeo(kit))), g = new THREE.Group(), B = m.userData.bones; m.rotation.y = PI / 2; g.add(m); let beat = 0;
  g.userData.tick = (t, dt, piece, body) => {
    const u = piece.tau, { DOWN, UP, DROP } = FLY, dive = smooth(1.7, 2.1, u) * (1 - smooth(DOWN - .25, DOWN, u)), work = u > DOWN - .2 && u < 6 ? 1 : .35; beat += dt * (7 + 7 * work);
    const f = Math.sin(beat) * (.22 + .5 * work) * (1 - dive) + .12 + .95 * dive, tip = Math.sin(beat - .9) * (.2 + .45 * work) * (1 - dive) - .15 - .5 * dive;
    B[1].rotation.x = -f; B[2].rotation.x = -tip; B[3].rotation.x = f; B[4].rotation.x = tip; B[5].rotation.set(0, .12 * Math.sin(t * 2), -.35 * smooth(1.2, DOWN, u) * (1 - smooth(UP, UP + .5, u)) + .08 * Math.sin(beat)); const open = u > DOWN - .7 && u < DOWN || u > DROP ? 0 : .5; B[8].rotation.z = B[9].rotation.z = open * .2 - .4 * smooth(DOWN - .7, DOWN - .3, u) * (1 - smooth(DOWN, DOWN + .2, u));
    // nobody: it looks at its own empty feet
    if (!body.G?.got) { const o = smooth(UP + .2, UP + .6, u) * (1 - smooth(DROP + .6, DROP + 1.2, u)); B[5].rotation.z -= 1.5 * o; B[5].rotation.y += .5 * o * Math.sin(t * 9); B[8].rotation.z += .6 * o; B[9].rotation.z += .6 * o; }
    g.updateMatrixWorld(true); const shut = (t * .4) % 1 > .95; look(B[6], 1, kit.view.camera.position, shut); look(B[7], -1, kit.view.camera.position, shut);
  };
  return g;
}
/** its shadow lies on the river, wave by wave: a pale line round it from the start, wide and soft while it looks, dark and sharp once it has chosen */
export function shadow(kit) {
  const nx = 14, nz = 9, geo = new THREE.PlaneGeometry(11.6, 8, nx, nz).rotateX(-PI / 2), dark = { value: 0 }, rim = { value: 0 }, beat = { value: 0 }, mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { dark, rim, beat },
    vertexShader: 'varying vec2 q; void main(){ q = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 q; uniform float dark, rim, beat;
    float seg(vec2 p, vec2 a, vec2 b, float r0, float r1){ vec2 e = b - a; float h = clamp(dot(p - a, e) / dot(e, e), 0., 1.); return length(p - a - e * h) - mix(r0, r1, h); }
    void main(){ vec2 p = q * vec2(5.8, 4.); p.y += .5; float w = mix(1.25, .92, beat), a = abs(p.x) * w, f = a / 4.9, front = 1.15 + .5 * sin(min(1., f * 1.8) * 1.57) - 1.9 * f * f + .3 * beat, back = front - 2.5 * (1. - pow(min(1., f), 1.5)) * (.84 + .16 * cos(f * 25.));
      float d = max(max(p.y - front, back - p.y), a - 4.9);                                                  // wings, scalloped behind
      d = min(d, seg(p, vec2(0., -1.7), vec2(0., 1.2), .22, .62)); d = min(d, seg(p, vec2(0., 1.2), vec2(.12, 2.5), .40, .52));      // body, neck and head
      d = min(d, seg(p, vec2(.18, 2.6), vec2(.75, 4.1), .34, .03)); d = min(d, seg(p, vec2(.05, 2.5), vec2(-.95, 1.55), .32, .05));     // beak, and the crest the other way
      float soft = mix(.8, .16, dark), A = smoothstep(soft, -soft * .5, d) * mix(.40, .84, dark), line = rim * smoothstep(.02, .06, d) * smoothstep(.20, .12, d); gl_FragColor = vec4(mix(vec3(.0, .02, .045), vec3(.86, 1., .93), line / max(.001, line + A * .35)), max(A, line)); }` });
  const m = new THREE.Mesh(geo, mat), g = new THREE.Group(), base = geo.attributes.position.array.slice(); m.frustumCulled = false; m.renderOrder = 3; g.add(m); let turn = 0;
  g.userData.tick = (t, dt, piece, body) => { const u = piece.tau, W = kit.sim.water, P = geo.attributes.position, sea = kit.R.surfY(-body.at.z); m.visible = body.at.y - sea < 1; if (!m.visible) return; const { FOLLOW, LOCK, DOWN } = FLY; dark.value = smooth(LOCK - .6, LOCK + .15, u) * (1 - .5 * smooth(DOWN + .3, DOWN + .9, u)); rim.value = smooth(FOLLOW, FOLLOW + .3, u) * (.55 + .45 * dark.value) * (1 - smooth(DOWN + .2, DOWN + .8, u)); turn += dt * 11; beat.value = u > LOCK + .5 && u < DOWN ? 1 : .5 + .5 * Math.sin(turn); const k = 1.4 - .4 * dark.value;
    for (let i = 0; i < P.count; i++) { const x = base[i * 3] * k, z = base[i * 3 + 2] * k; P.setXYZ(i, x, W.height(body.at.x + x, body.at.z + z) + .09 - body.at.y, z); } P.needsUpdate = true; };
  g.userData.free = () => mat.dispose(); return g;
}

// ── the red one with the big mouth: its joints go where the piece's own do ──
const { hip, neck, head, jaw } = JOINT, RED_BONES = [[-1, 0, 0, 0], [0, ...hip, 0], [1, ...neck, 0], [2, ...head, 0], [3, ...jaw, 0], [3, 4.9, 12.5, .95], [3, 4.9, 12.5, -.95]];
export function biter(kit) {
  const S = lin('#e8543a'), K = lin('#8a2440'), B = lin('#ffe0a0'), geo = kit.keep('biter', () => skinned(kit, RED_BONES, (b, put) => {
    b.gloss = .3; const paint = (x, y, up) => up < -.45 ? B : Math.sin(x * 1.9 + y * .8) > .45 && up > .1 ? K : S;
    b.wt = (x, y) => y < 6.2 ? put(1, 2, smooth(4.4, 7.4, y)) : y < 9 ? put(1, 2, smooth(4.4, 7.4, y)) : put(2, 3, smooth(9, 10.5, y));
    hide(b, [[-7.5, 2.4, .3, .3], [-5, 2.6, 1, .9], [-2.4, 3.6, 2, 1.9], [0, 5, 2.4, 2.2], [1.8, 7, 2, 1.8], [2.7, 9, 1.6, 1.5], [3.3, 10.4, 1.4, 1.4]], paint, { n: kit.phone ? 11 : 16 });
    for (const q of [-1, 1]) { b.chunk(-.6, 2.4, q * 1.8, 1.4, 2.2, .95, '#e8543a', CLAY, .8, 12, 8); put(0, 1, .4); b.chunk(.2, .3, q * 1.9, 1.5, .45, .8, '#8a2440', CLAY, .7, 10, 6); for (const z of [-.45, 0, .45]) b.oval(1.6, .2, q * 1.9 + z, .24, .22, .18, '#fff0c8', CLAY, 7, 5); put(0);
      b.tube([[2.6, 6.6, q * 1.7], [3.6, 5.9, q * 2], [4.1, 6.5, q * 1.9]], [.3, .22, .2], '#e8543a', CLAY, 7); for (const a of [-.2, .2]) b.pole([4.1, 6.5, q * 1.9 + a], [4.4, 6.9, q * 1.9 + a * 1.6], .1, .03, '#fff0c8', CLAY, 5); put(1, 2, .8); }
    b.chunk(4.2, 11.4, 0, 1.7, 1.5, 1.6, '#e8543a', CLAY, .78, 14, 10); b.chunk(6.6, 11, 0, 2, 1, 1.35, '#e8543a', CLAY, .72, 14, 9); b.quad([4.4, 10.05, -1.2], [8.3, 10.05, -1.1], [8.3, 10.05, 1.1], [4.4, 10.05, 1.2], '#7a1f38', CLAY);
    for (const q of [-1, 1]) { b.oval(8.35, 11.5, q * .5, .2, .16, .16, '#3a1424', CLAY, 7, 5); for (let k = 0; k < 5; k++) b.pole([5 + k * .75, 10.15, q * (1.2 - .04 * k)], [5 + k * .75, 9.45, q * (1.12 - .04 * k)], .2, .03, '#fff8e0', CLAY, 5); b.move(4.9, 13.05, q * .95, 0, q * .2, -.25); b.chunk(0, 0, 0, .75, .2, .65, '#8a2440', CLAY, .7, 9, 5); b.pop(); } put(3);
    for (const [k, q] of [[5, 1], [6, -1]]) eye(b, put, k, 4.9, 12.5, q * .95, .62, q);
    for (let k = 0; k < 7; k++) { const [x, y] = [[-4, 3.8], [-2.4, 5.6], [-.6, 7.1], [.7, 8.7], [1.4, 10.2], [2.4, 12], [3.6, 13]][k]; b.pole([x, y - .3, 0], [x - .5, y + .8, 0], .42, .06, '#ffc93a', CLAY, 6); y > 11 ? put(3) : b.wt(x, y); }
    b.chunk(6.3, 9.5, 0, 2.3, .42, 1.2, '#ffe0a0', CLAY, .7, 12, 7); b.chunk(6.6, 9.88, 0, 1.6, .16, .7, '#ff7a9a', CLAY, .8, 10, 6); for (const q of [-1, 1]) for (let k = 0; k < 4; k++) b.pole([5.4 + k * .8, 9.75, q * 1.05], [5.4 + k * .8, 10.4, q * 1], .17, .03, '#fff8e0', CLAY, 5); put(4);
  })), m = live(kit, geo), g = new THREE.Group(), J = m.userData.bones; m.material = kit.paint(); g.add(m);
  g.userData.tick = (t, dt, piece) => {
    const a = piece.bodies.map(b => b.at.roll), still = 1 - smooth(.02, .12, Math.abs(a[1]) + Math.abs(a[4] - a[3] + .06)), y = smooth(.3, .9, Math.sin(t * .9)) * still;
    J[1].rotation.z = a[1] + .02 * Math.sin(t * 1.4); J[2].rotation.z = a[2] - a[1] + .03 * Math.sin(t * 1.4 - .6) + .12 * y; J[3].rotation.z = a[3] - a[2]; J[4].rotation.z = a[4] - a[3] - .34 * y;
    g.updateMatrixWorld(true); const shut = (t * .27) % 1 > .96 || y > .7; look(J[5], 1, kit.view.camera.position, shut); look(J[6], -1, kit.view.camera.position, shut);
  };
  return g;
}

// ── the armoured one ──
const BAND = ['#ffc93a', '#6f3aa8'];
export const tail = kit => kit.keep('tail', () => kit.build(b => {
  b.gloss = .4; const Y = lin(BAND[0]), P = lin(BAND[1]);
  hide(b, [[-1.2, .15, .95, .95], [0, .2, .85, .85], [2, .35, .76, .76], [4, .5, .67, .67], [6, .53, .6, .6], [7.6, .55, .54, .54], [9.2, .58, .5, .5], [10.6, .6, .48, .48]], (x, y, up) => up < -.55 ? lin('#ffe6b0') : Math.floor(x * .8 + 10) % 2 ? Y : P, { n: 12, sub: 4 });
  b.chunk(11.1, .6, 0, 1, .8, 1.1, '#ff6a3a', CLAY, .8, 14, 9); for (const [x, y, z] of [[11.2, 1.3, .3], [10.9, 1.3, -.4], [11.9, .8, 0], [11.4, .7, .95], [11.4, .7, -.95]]) b.oval(x, y, z, .24, .24, .24, '#fff0c8', CLAY, 7, 5);
  for (let i = 0; i < 6; i++) { const x = .6 + i * 1.55, y = .9 - x * .015; for (const s of [-1, 1]) b.loft([[[x - .32, y, s * .3], [x + .32, y, s * .3], [x, y, s * .12]], [[x - .1, y + .55, s * .42], [x - .02, y + .55, s * .42], [x - .06, y + .55, s * .38]]], '#fff0c8', CLAY); }
}, { at: 'float' }));
/** its body on the bank: it faces away and looks back at you. x from the river, z up it */
export const armoured = kit => kit.keep('armour', () => kit.build(b => {
  const S = lin('#2fae8e'), K = lin('#17685c'), B = lin('#ffe6b0'); b.gloss = .35;
  hide(b, [[-4.6, 1.4, .7, .8], [-3.6, 2, 1.5, 1.9], [-1.8, 2.5, 2.1, 2.7], [.4, 2.6, 2.2, 2.9], [2.4, 2.3, 1.7, 2.2], [3.6, 2, 1.1, 1.4], [4.2, 2, .7, .9]], (x, y, up) => up < -.3 ? B : up > .1 ? blend(S, K, .35) : S, { n: 16 });
  for (let i = -3; i <= 3; i++) for (let j = -2; j <= 2; j++) { const x = i * .95 + (j % 2 ? .45 : 0), a = j * .5, h = 2.45 - .11 * x * x, w = 2.9 - .13 * x * x, y = 2.5 + Math.cos(a) * h * .95, z = Math.sin(a) * w; b.move(x, y, z, 0, a, 0); b.chunk(0, -.05, 0, .46, .24, .46, (i + j) & 1 ? '#8f4fc4' : '#6f3aa8', CLAY, .7, 8, 5); if ((i + j) % 2 === 0) b.pole([0, .1, 0], [0, .85, 0], .2, .03, '#fff0c8', CLAY, 6); b.pop(); }
  for (const [x, z] of [[-2, 1.9], [-2, -1.9], [2, 1.7], [2, -1.7]]) { b.cyl(x, -.4, z, .8, 1.6, .7, 9, '#2fae8e', CLAY); for (const q of [-.4, 0, .4]) b.oval(x + .1 + q, .12, z + .75, .16, .16, .14, '#fff0c8', CLAY, 6, 4); }
  // the head, turned back up the river
  b.move(3.7, 2.2, 1.5, -.5); b.chunk(0, 0, .5, 1.25, .92, 1.25, '#2fae8e', CLAY, .75, 14, 9); b.chunk(0, -.3, 1.5, .95, .55, .7, '#7fd8b0', CLAY, .7, 12, 7); b.tube([[-.85, -.42, 1.75], [0, -.3, 2.18], [.85, -.42, 1.75]], [.07, .07, .07], '#1d2a4a', CLAY, 5);
  for (const s of [-1, 1]) { b.oval(s * .3, -.02, 2.12, .1, .1, .07, '#1d2a4a', CLAY, 6, 4); b.gloss = 1; b.oval(s * .62, .55, 1.3, .4, .4, .36, '#fffdf2', CLAY, 10, 8); b.oval(s * .56, .52, 1.6, .2, .22, .14, '#141018', CLAY, 8, 6); b.gloss = .3; b.move(s * .64, .92, 1.3, 0, 0, s * .32); b.chunk(0, 0, 0, .5, .16, .46, '#6f3aa8', CLAY, .7, 8, 5); b.pop(); b.pole([s * .95, .5, .2], [s * 1.8, 1, -.1], .26, .04, '#fff0c8', CLAY, 7); } b.pop();
}, { at: 'land' }));
