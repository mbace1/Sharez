// THE TREE A ROPE SWING HANGS FROM, drawn in the look kit's paint: a bent trunk with roots, boughs that go
// somewhere, and leaves in clumps on the ends of them. parts.js decides where it stands and how far it leans;
// Compatible draws the plain sticks it lists.
import * as THREE from '../vendor/three.module.min.js';
import { KIND } from './look-kit.js?v=24';

const ICO = [new THREE.IcosahedronGeometry(1, 0), new THREE.IcosahedronGeometry(1, 1)], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), A = new THREE.Color(), B = new THREE.Color();

/** `t`: the tree's own numbers from parts.js, round the point on the water the rope hangs over */
export function ropeTree(kit, t) {
  const { side, H, bx, foot, c, leaf } = t, rnd = kit.rnd(Math.round(41 + H * 10 + Math.abs(bx) * 97)), birch = A.set(c).getHSL({}).l > .75, bark = birch ? KIND.BIRCH : KIND.WOOD, hi = '#' + B.set(c).offsetHSL(0, 0, .1).getHexString();
  return kit.build(b => {
    // one curve from the bank to right above the rope
    const base = [bx, foot - 1, 0], knee = [bx * .93, foot + (H - foot) * .38, .12], elbow = [bx * .56, H * .84, .1], wrist = [bx * .2, H + .1, 0], tip = [-side * .55, H + .16, 0], K = birch ? .72 : 1;
    b.tube([base, knee, elbow, wrist, tip], [.6 * K, .42 * K, .31 * K, .2 * K, .1], c, bark, 8);
    for (let i = 0; i < 5; i++) { const a = i * 1.26 + rnd() * .5, q = (.95 + rnd() * .5) * K; b.pole([bx + Math.cos(a) * .3 * K, foot + .55, Math.sin(a) * .3 * K], [bx + Math.cos(a) * q, foot - .35, Math.sin(a) * q], .22 * K, .07, c, bark, 5); }
    const ends = [[tip[0] * .9 - side * .5, H + .35, .1, .7]];
    const bough = (from, to, r, k) => { const mid = [(from[0] + to[0]) / 2 + (rnd() - .5) * .5, (from[1] + to[1]) / 2 + .35, (from[2] + to[2]) / 2 + (rnd() - .5) * .5]; b.tube([from, mid, to], [r, r * .7, r * .35], birch ? c : hi, bark, 6); ends.push([...to, k]); };
    bough(elbow, [bx * .5, H * 1.42, -.6], .2 * K, 1.35); bough(elbow, [bx * .82, H * 1.3, 1], .18 * K, 1.2); bough(knee, [bx * 1.2, H * 1.12, -1.3], .2 * K, 1.25); bough(wrist, [bx * .1, H * 1.2, -.9], .12 * K, .85); bough(knee, [bx * 1.32, H * .84, 1.3], .15 * K, .95);
    // clumps, never one alone: a big flat one and its neighbours, lighter on top
    b.gloss = 0; A.set(leaf); const hsl = A.getHSL({});
    for (const [x, y, z, k] of ends) for (let i = 0; i < 6; i++) {
      const a = i * 2.4 + rnd(), q = i ? k * (.62 + rnd() * .35) : 0, up = i ? (rnd() - .42) * k * .75 : .12 * k, r = k * (i ? .5 + rnd() * .22 : .86);
      B.setHSL(hsl.h + (rnd() - .5) * .025, hsl.s, Math.min(.8, hsl.l * (.8 + .42 * (up / k + .4) + rnd() * .12)));
      b.geom(ICO[kit.phone ? 0 : i % 3 ? 0 : 1], '#' + B.getHexString(), KIND.CLAY, M.clone().compose(P.set(x + Math.cos(a) * q, y + up, z + Math.sin(a) * q), Q.setFromEuler(E.set(rnd() * .5, rnd() * 6, rnd() * .5)), S.set(r * 1.12, r * .66, r * 1.12)));
    }
  }, { at: 'land' });
}
