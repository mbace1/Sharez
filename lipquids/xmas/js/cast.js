// Everything that comes down the river: the drinks, the water, the burnt baking, the
// cork, the reindeer duck, the wave of snow, and what flies when they burst.
// createCast({ scene, quality }) → { update(S), setQuality, group, dispose }.
//
// A glass is ONE mesh: its drink is painted on it by the shader up to a level, so it
// sloshes, empties and keeps its ink outline for one draw call a kind.
import * as THREE from 'three';
import { LANES, LANE_W, PLAYER_DEPTH, K, place, heightAt, bendAt, zOf, depthOf, big } from '../../js/space.js?v=1';

const V3 = THREE.Vector3, TAU = Math.PI * 2, PI = Math.PI;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t;
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const ease = (rate, dt) => 1 - Math.exp(-rate * dt), rnd = (a = 1, b = 0) => b + Math.random() * (a - b);
const lin = h => new THREE.Color(h);
const ARI = '#0047FF', RED = '#e2283f', PINE = '#0f5a3c', CANDLE = '#ffc65a', SNOW = '#f4fbff', INK = '#1b0a38';

// ── geometry kit ─────────────────────────────────────────────────────────────
// weld: a flat-sided piece whose outline must not come apart at the corners
// aM.x, what it is made of: 0 toon  1 burnt  2 snow and foam  4 flat  6 the wave  7 a glass with a drink in it  8 the drink's top  9 a small lamp
// aB.x, how it moves: 1, 2 feet  3 spins about z  6 follows the drink down  7 rolls about x  8 only while full  9 only on a green shot
// For 7 aB.y is the height in drinks (1 = the brim) and aB.z the way across; 9 in aB.y means solid glass.
// how finely round things are cut: 1 up close, less for the far ones and for the wave
let FINE = 1; const cut = (n, least) => FINE < 1 ? Math.max(least, Math.round(n * FINE)) : n;
class Kit {
  constructor() { this.p = []; this.n = []; this.c = []; this.b = []; this.m = []; this.i = []; }
  add(geo, { color = '#fff', at = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], bone = 0, type = 0, gloss = 0, hull = 1, inside = false, weld = false } = {}) {
    geo = geo.clone().applyMatrix4(new THREE.Matrix4().compose(new V3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new V3(...scale)));
    const P = geo.attributes.position, N = geo.attributes.normal, fn = typeof color === 'function' ? color : null, base = fn ? null : lin(color);
    const idx = geo.index ? geo.index.array : Array.from({ length: P.count }, (_, i) => i);
    let W = null; if (weld) { const at = new Map(), key = i => `${P.getX(i).toFixed(3)},${P.getY(i).toFixed(3)},${P.getZ(i).toFixed(3)}`; for (let i = 0; i < P.count; i++) { const v = at.get(key(i)) || new V3(); v.x += N.getX(i); v.y += N.getY(i); v.z += N.getZ(i); at.set(key(i), v); } W = i => at.get(key(i)); for (const v of at.values()) v.normalize(); }
    for (let h = 0; h < (hull ? 2 : 1); h++) {
      const off = this.p.length / 3, flip = h || inside;
      for (let i = 0; i < P.count; i++) {
        const x = P.getX(i), y = P.getY(i), z = P.getZ(i), c = fn ? lin(fn(x, y, z)) : base, s = inside ? -1 : 1;
        const o = h && W ? W(i) : null; this.p.push(x, y, z); o ? this.n.push(o.x, o.y, o.z) : this.n.push(N.getX(i) * s, N.getY(i) * s, N.getZ(i) * s); this.c.push(c.r, c.g, c.b);
        if (typeof bone === 'function') this.b.push(...bone(x, y, z)); else this.b.push(bone, 0, 0);
        this.m.push(type, gloss, h ? hull : 0);
      }
      for (let i = 0; i < idx.length; i += 3) flip ? this.i.push(off + idx[i], off + idx[i + 2], off + idx[i + 1]) : this.i.push(off + idx[i], off + idx[i + 1], off + idx[i + 2]);
    }
    geo.dispose(); return this;
  }
  ball(r, o = {}) { const [w, h] = o.seg || [12, 8]; return this.add(new THREE.SphereGeometry(1, cut(w, 5), cut(h, 3)), { ...o, scale: Array.isArray(r) ? r : [r, r, r] }); }
  // another kit, set still, somewhere in this one
  put(kit, at, rot, s) {
    const M = new THREE.Matrix4().compose(new V3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new V3(s, s, s)), v = new V3(), off = this.p.length / 3;
    for (let i = 0; i < kit.p.length; i += 3) {
      v.set(kit.p[i], kit.p[i + 1], kit.p[i + 2]).applyMatrix4(M); this.p.push(v.x, v.y, v.z);
      v.set(kit.n[i], kit.n[i + 1], kit.n[i + 2]).transformDirection(M); this.n.push(v.x, v.y, v.z);
      this.c.push(kit.c[i], kit.c[i + 1], kit.c[i + 2]); this.b.push(0, kit.b[i + 1], kit.b[i + 2]); this.m.push(kit.m[i], kit.m[i + 1], kit.m[i + 2]);
    }
    for (const j of kit.i) this.i.push(off + j); return this;
  }
  build() {
    const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('aC', f(this.c, 3));
    g.setAttribute('aB', f(this.b, 3)); g.setAttribute('aM', f(this.m, 3)); g.setIndex(this.i);
    return g;
  }
}
const cyl = (a, b, h, s = 14, open = false) => new THREE.CylinderGeometry(a, b, h, cut(s, 8), 1, open);
const torus = (R, r, a, b) => new THREE.TorusGeometry(R, r, cut(a, 3), cut(b, 8));
const lathe = (prof, seg = 18) => new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(...p)), cut(seg, 8));
const caps = (r, l, s = 6) => new THREE.CapsuleGeometry(r, l, FINE < 0.6 ? 1 : 2, cut(s, 4));
const mixHex = (a, b, t) => lin(a).lerp(lin(b), t);
function stick(k, a, b, r, o) { // a round bar from a to b
  const A = new V3(...a), B = new V3(...b), d = B.clone().sub(A), l = d.length(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize()));
  return k.add(caps(r, l, o.sides || 6), { ...o, at: A.add(B).multiplyScalar(0.5).toArray(), rot: [e.x, e.y, e.z] });
}

// ── the glasses ──────────────────────────────────────────────────────────────
const SOLID = () => [0, 9, 0], GLASS = '#d8f1ff';
// the bowl: outside, inside, and the top of the drink. y0..y1 is where the drink stands
function bowl(k, prof, y0, y1, r0, r1, col, o = {}) {
  const seg = o.seg || 14, bone = (x, y) => [0, (y - y0) / (y1 - y0), x];
  k.add(lathe(prof, seg), { type: 7, color: col, bone, gloss: o.fizz || 0, hull: 1.5 });
  k.add(lathe(prof, seg), { type: 7, color: col, bone, scale: [0.92, 1, 0.92], hull: 0, inside: true });
  k.add(new THREE.CircleGeometry(r1 * 0.95, seg).rotateX(-PI / 2), { type: 8, color: (x, y, z) => col(x, y1, z), at: [0, y1, 0], bone: () => [6, y0, r0 / r1], hull: 0 });
  const top = prof[prof.length - 1];
  k.add(torus(top[0], o.lip || 0.036, 4, seg + 2).rotateX(PI / 2), { color: '#ffffff', at: [0, top[1], 0], gloss: 0.6, hull: 0.9 });
}
const foot = (k, prof, seg = 14) => k.add(lathe(prof, seg), { type: 7, color: '#ffffff', bone: SOLID, hull: 1.4 });
function handle(k, x, y, w, h, r) { const c = new THREE.CatmullRomCurve3([[x - 0.04, y + h], [x + w * 0.75, y + h * 0.95], [x + w, y + h * 0.3], [x + w * 0.92, y - h * 0.45], [x + w * 0.5, y - h * 0.9], [x - 0.04, y - h]].map(p => new V3(p[0], p[1], 0))); k.add(new THREE.TubeGeometry(c, cut(9, 5), r, cut(6, 4)), { type: 7, color: '#ffffff', bone: SOLID, hull: 1.4 }); }
function flake(k, x, y, z, r, w, o) { for (let i = 0; i < 3; i++) k.add(caps(w, r * 2, 5), { ...o, at: [x, y, z], rot: [0, 0, i * PI / 3] }); }

function glogiKit() { // hot, red, short and round, with an orange slice as big as itself
  const k = new Kit(), col = (x, y) => mixHex('#b0002c', '#ff2444', sm(0.1, 0.8, y));
  bowl(k, [[0, 0.02], [0.36, 0.02], [0.43, 0.1], [0.45, 0.3], [0.45, 0.72], [0.47, 0.9]], 0.06, 0.78, 0.36, 0.45, col);
  foot(k, [[0, -0.02], [0.4, -0.02], [0.42, 0.03], [0.36, 0.09]]);
  handle(k, 0.44, 0.45, 0.33, 0.25, 0.068);
  flake(k, 0, 0.42, 0.452, 0.15, 0.03, { type: 4, color: '#ffffff', hull: 0 });
  // the orange
  const ox = -0.38, oy = 1.0, oz = 0.1, R = 0.33;
  k.add(cyl(R, R, 0.09, 16), { color: '#ff7a00', at: [ox, oy, oz], rot: [PI / 2, 0, 0], hull: 1.3, bone: 8 });
  k.add(new THREE.CircleGeometry(R * 0.86, 16), { type: 4, color: '#fff2cc', at: [ox, oy, oz + 0.047], hull: 0, bone: 8 });
  for (let i = 0; i < 8; i++) k.add(new THREE.CircleGeometry(R * 0.66, 3, 0.09, TAU / 8 - 0.18), { type: 4, color: '#ffa21f', at: [ox + Math.cos((i + 0.5) * TAU / 8) * R * 0.1, oy + Math.sin((i + 0.5) * TAU / 8) * R * 0.1, oz + 0.052], rot: [0, 0, i * TAU / 8], hull: 0, bone: 8 });
  stick(k, [0.12, 0.6, -0.15], [0.34, 1.24, -0.2], 0.045, { color: '#8a4a1c', bone: 8 });
  for (const [x, z, a] of [[0.12, 0.2, 0.5], [0.26, 0.02, 1.6], [-0.05, 0.3, 2.4]]) k.ball([0.1, 0.045, 0.06], { color: '#ffe3b0', at: [x, 0.8, z], rot: [0, a, 0.2], bone: 8, seg: [6, 5], hull: 0.7 });
  for (const [x, z] of [[0.02, 0.1], [0.3, 0.22], [-0.2, 0.32]]) k.ball(0.05, { color: '#3a0a1c', at: [x, 0.8, z], bone: 8, seg: [6, 5], hull: 0 });
  return k;
}
function beerKit() { // fat, gold, a head on it, and the head has a hat
  const k = new Kit(), col = (x, y) => mixHex('#ff8a00', '#ffc21a', sm(0.1, 1, y));
  bowl(k, [[0, 0.03], [0.4, 0.03], [0.44, 0.1], [0.42, 0.2], [0.46, 0.62], [0.49, 1.0]], 0.05, 0.98, 0.4, 0.47, col, { fizz: 2 });
  foot(k, [[0, -0.03], [0.46, -0.03], [0.48, 0.03], [0.42, 0.1]]);
  handle(k, 0.45, 0.5, 0.38, 0.33, 0.085);
  for (const [x, y, z, r] of [[0, 1.08, 0, 0.42], [0.3, 1.06, 0.2, 0.21], [-0.32, 1.07, 0.18, 0.22], [0.02, 1.05, 0.38, 0.2], [-0.2, 1.08, -0.3, 0.22], [0.25, 1.1, -0.25, 0.22], [-0.44, 0.9, 0.16, 0.12], [-0.36, 0.78, 0.3, 0.085], [0.2, 0.9, 0.43, 0.12], [0.2, 0.76, 0.46, 0.08]]) k.ball([r, r * 0.82, r], { type: 2, at: [x, y, z], bone: 8, seg: r > 0.3 ? [12, 7] : r > 0.15 ? [7, 5] : [6, 4] });
  // the hat, tipped over one ear
  const hx = -0.1, hy = 1.4, t = 0.32, pts = [[0, 0.02, 0.29], [-0.07, 0.2, 0.22], [-0.19, 0.36, 0.13], [-0.34, 0.39, 0.07]];
  for (let i = 0; i < pts.length; i++) { const [x, y, r] = pts[i]; k.ball([r, r * (i ? 0.9 : 0.72), r], { color: '#ff1f3a', at: [hx + x, hy + y, 0.02], rot: [0, 0, t], bone: 8, seg: [10, 6], hull: 1.2 }); }
  k.add(torus(0.27, 0.09, 5, 11).rotateX(PI / 2), { type: 2, at: [hx + 0.01, hy - 0.06, 0.02], rot: [0, 0, 0.12], bone: 8 });
  k.ball(0.13, { type: 2, at: [hx - 0.45, hy + 0.32, 0.03], bone: 8, seg: [8, 6] });
  return k;
}
function bubblyKit() { // tall, thin, pink, a blue bow on its leg
  const k = new Kit(), col = (x, y) => mixHex('#ff2f8e', '#ffc2d2', sm(0.66, 1.62, y));
  foot(k, [[0, -0.02], [0.31, -0.02], [0.32, 0.03], [0.12, 0.08], [0.05, 0.14], [0.045, 0.5], [0.07, 0.6]], 16);
  bowl(k, [[0, 0.56], [0.08, 0.58], [0.2, 0.72], [0.29, 0.96], [0.32, 1.25], [0.3, 1.5], [0.27, 1.72]], 0.6, 1.58, 0.1, 0.285, col, { fizz: 3, seg: 16 });
  for (const s of [-1, 1]) { k.ball([0.17, 0.115, 0.07], { color: ARI, at: [s * 0.17, 0.45, 0.06], rot: [0, 0, s * 0.45], seg: [8, 6], gloss: 0.5 }); k.add(caps(0.05, 0.16, 5), { color: ARI, at: [s * 0.09, 0.28, 0.08], rot: [0, 0, s * 0.4] }); }
  k.ball(0.07, { color: '#3a78ff', at: [0, 0.44, 0.1], seg: [8, 6] });
  for (const [x, z, r] of [[0, 0, 0.16], [0.13, 0.05, 0.1], [-0.13, 0.08, 0.11], [0.02, 0.15, 0.1]]) k.ball([r, r * 0.7, r], { type: 2, at: [x, 1.63, z], bone: 8, seg: [9, 6], hull: 0.8 });
  return k;
}
function shotKit() { // small, eight-sided, mostly its own thick bottom, and electric
  const k = new Kit(), col = (x, y) => mixHex('#0a5cff', '#2fc4ff', sm(0.2, 0.7, y));
  foot(k, [[0, -0.02], [0.35, -0.02], [0.37, 0.04], [0.38, 0.24]], 8);
  bowl(k, [[0.38, 0.24], [0.42, 0.5], [0.46, 0.84]], 0.22, 0.74, 0.37, 0.44, col, { seg: 8, lip: 0.04 });
  // a wedge of lime, on the green ones
  k.add(new THREE.CylinderGeometry(0.25, 0.25, 0.1, 12, 1, false, 0, PI), { color: '#1f9a2a', at: [0.4, 0.86, 0.1], rot: [PI / 2, 0.5, 0], bone: 9 });
  k.add(new THREE.CircleGeometry(0.2, 10, 0, PI), { type: 4, color: '#e6ff9a', at: [0.4, 0.86, 0.16], rot: [0, 0, -0.5 - PI / 2], bone: 9, hull: 0 });
  return k;
}
function cocktailKit() { // everything on it at once
  const k = new Kit(), col = (x, y) => mixHex('#ff2fa8', '#19f0dc', sm(0.72, 1.16, y));
  foot(k, [[0, -0.02], [0.36, -0.02], [0.37, 0.03], [0.14, 0.08], [0.055, 0.15], [0.05, 0.58], [0.08, 0.66]], 16);
  bowl(k, [[0, 0.6], [0.07, 0.62], [0.36, 0.92], [0.68, 1.25]], 0.62, 1.18, 0.06, 0.62, col, { seg: 16 });
  k.add(torus(0.68, 0.06, 5, 18).rotateX(PI / 2), { type: 2, at: [0, 1.26, 0] });
  // the candy cane
  const c = new THREE.CatmullRomCurve3([[0.2, 0.95], [0.3, 1.35], [0.4, 1.78], [0.52, 1.98], [0.7, 1.96], [0.76, 1.8]].map(p => new V3(p[0], p[1], -0.05))), N = 11;
  for (let i = 0; i < N; i++) { const a = c.getPointAt(i / N), b = c.getPointAt((i + 1) / N); { const d = b.clone().sub(a), l = d.length(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize())); k.add(cyl(0.075, 0.075, l * 1.12, 6, i > 0 && i < N - 1), { color: i % 2 ? '#ffffff' : '#ff1f3a', at: a.add(b).multiplyScalar(0.5).toArray(), rot: [e.x, e.y, e.z], bone: 8, hull: 1.1 }); } }
  // the umbrella
  const u = [-0.34, 1.78, 0.02], ur = [0.35, 0, 0.42]; stick(k, [-0.08, 1.05, 0], [-0.36, 1.86, 0.03], 0.022, { color: '#e8c890', bone: 8, hull: 0.6 });
  for (let i = 0; i < 8; i++) k.add(new THREE.ConeGeometry(0.46, 0.24, 1, 1, true, i * TAU / 8, TAU / 8), { color: i % 2 ? '#fff3c4' : '#ff8a1f', at: u, rot: ur, bone: 8, hull: 1.2 });
  k.ball(0.04, { color: '#ff1f3a', at: [u[0] - 0.05, u[1] + 0.13, u[2] + 0.04], bone: 8, seg: [6, 5] });
  // and a cherry
  k.ball(0.15, { color: '#ff0f35', at: [0.06, 1.3, 0.32], gloss: 1, bone: 8, seg: [9, 7] }); stick(k, [0.06, 1.42, 0.32], [0.16, 1.62, 0.28], 0.016, { color: '#2f7a2a', bone: 8, hull: 0.5 });
  return k;
}
function waterKit() { // a tall clean glass, and nothing on it at all
  const k = new Kit(), col = (x, y) => mixHex('#8fd8ff', '#e2f7ff', sm(0.1, 1.2, y));
  bowl(k, [[0, 0.04], [0.33, 0.04], [0.36, 0.1], [0.41, 1.55]], 0.06, 1.24, 0.33, 0.39, col);
  foot(k, [[0, -0.02], [0.35, -0.02], [0.36, 0.03], [0.34, 0.1]]);
  const ice = new THREE.BoxGeometry(0.3, 0.3, 0.3);
  for (const [x, y, z, a, b] of [[-0.13, 1.4, 0.1, 0.5, 0.3], [0.16, 1.46, 0.04, 1.1, -0.35], [-0.02, 1.62, -0.1, 0.2, 0.7]]) k.add(ice, { color: '#c4ecff', at: [x, y, z], rot: [b, a, b], gloss: 1, bone: 8, weld: true });
  return k;
}

// ── what hurts: burnt, brown, never a light in it ────────────────────────────
const NM = '#6e3818', EDGE = '#230d08', ICE = '#d8bd8c';
const outline = (pts, n, shrink = 0) => { // a closed soft line through the points, drawn in by shrink
  const c = new THREE.CatmullRomCurve3(pts.map(p => new V3(p[0], p[1], 0)), true, 'catmullrom', 0.5).getSpacedPoints(n).slice(0, -1), out = [];
  for (let i = 0; i < c.length; i++) { const a = c[(i + c.length - 1) % c.length], b = c[(i + 1) % c.length], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1; out.push(new THREE.Vector2(c[i].x - dy / l * shrink, c[i].y + dx / l * shrink)); }
  return THREE.ShapeUtils.isClockWise(out) ? out.reverse() : out;
};
const slab = (pts, depth, bevel) => new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel * 0.8, bevelSegments: 1, curveSegments: 1 }).translate(0, 0, -depth / 2);
function gingerKit() { // a gingerbread man, forgotten in the oven and furious about it
  const k = new Kit(), body = [[0.12, 1.5], [0.27, 1.4], [0.35, 1.22], [0.31, 1.02], [0.21, 0.93], [0.36, 0.92], [0.56, 1.08], [0.76, 1.2], [0.87, 1.08], [0.8, 0.9], [0.58, 0.72], [0.4, 0.6], [0.4, 0.42], [0.5, 0.2], [0.56, 0.02], [0.44, -0.08], [0.25, -0.05], [0.12, 0.14], [0, 0.22],
    [-0.12, 0.14], [-0.25, -0.05], [-0.44, -0.08], [-0.56, 0.02], [-0.5, 0.2], [-0.4, 0.42], [-0.4, 0.6], [-0.56, 0.64], [-0.78, 0.5], [-0.9, 0.6], [-0.84, 0.78], [-0.6, 0.88], [-0.36, 0.92], [-0.21, 0.93], [-0.31, 1.02], [-0.36, 1.17], [-0.25, 1.21], [-0.23, 1.3], [-0.13, 1.29], [-0.08, 1.4], [0.02, 1.38]];
  const feet = (x, y) => [y < 0.4 ? (x < 0 ? 1 : 2) : 0, 0, sm(0.4, 0.05, y)];
  const all = body.slice().reverse();
  k.add(slab(outline(all, 58, 0), 0.2, 0.05), { type: 1, color: EDGE, bone: feet, hull: 1.7, weld: true });
  k.add(slab(outline(all, 58, 0.075), 0.31, 0.02), { type: 1, color: NM, bone: feet, hull: 0 });
  const f = 0.19, ic = { type: 4, color: ICE, hull: 0 }, ink = { type: 4, color: '#120507', hull: 0 };
  for (const s of [-1, 1]) {
    k.ball([0.095, 0.105, 0.04], { type: 4, color: '#f6e6c4', at: [s * 0.13, 1.14, f], seg: [10, 7], hull: 0.5 }); k.ball([0.04, 0.05, 0.02], { ...ink, at: [s * 0.1, 1.12, f + 0.04], seg: [8, 6] });
    stick(k, [s * 0.03, 1.2, f + 0.04], [s * 0.25, 1.31, f + 0.03], 0.032, ink);
    for (let i = 0; i < 3; i++) { const x = s * (0.28 + i * 0.085); stick(k, [x, i % 2 ? 0.16 : 0.24, f - 0.005], [x + s * 0.085, i % 2 ? 0.24 : 0.16, f - 0.005], 0.02, { ...ic, bone: () => [s < 0 ? 1 : 2, 0, 0.6] }); }
  }
  const mouth = [[-0.16, 0.95], [-0.08, 1.0], [0, 0.95], [0.08, 1.0], [0.16, 0.95]]; for (let i = 0; i < 4; i++) stick(k, [...mouth[i], f + 0.01], [...mouth[i + 1], f + 0.01], 0.023, ic);
  for (const y of [0.72, 0.52]) k.ball([0.06, 0.06, 0.035], { type: 1, color: '#8a1020', at: [0, y, f], seg: [8, 6], hull: 0.5 });
  const cuffR = [[0.62, 1.0], [0.7, 0.93], [0.68, 1.05], [0.77, 0.98]]; for (let i = 0; i < 3; i++) stick(k, [...cuffR[i], f - 0.005], [...cuffR[i + 1], f - 0.005], 0.018, ic);
  return k;
}
function tartKit() { // joulutorttu: four folded points round the jam. The pastry spins, the scowl does not
  const k = new Kit(), spin = () => [3, 0, 0];
  // a square cut in from its corners, every other half-corner folded to the middle
  const Q = 0.74, sail = [[0, 0], [1, 1], [0.06, 0.98], [-0.46, 0.5]].map(p => [p[0] * Q, p[1] * Q]), flap = [[0.0, 0.93], [-0.4, 0.5], [0.05, 0.06]].map(p => [p[0] * Q, p[1] * Q]);
  const inset = (pts, by) => { const n = pts.length, v = pts.map(p => new THREE.Vector2(...p)); return v.map((p, i) => { const a = v[(i + n - 1) % n], b = v[(i + 1) % n], e = p.clone().sub(a).normalize(), f = b.clone().sub(p).normalize(), m = new THREE.Vector2(-e.y - f.y, e.x + f.x).normalize(); return p.clone().addScaledVector(m, by / Math.max(0.35, m.x * -e.y + m.y * e.x)); }); };
  for (let i = 0; i < 4; i++) {
    const rot = [0, 0, i * PI / 2], o = { type: 1, rot, bone: spin, weld: true };
    k.add(slab(inset(sail, 0.03), 0.16, 0.05), { ...o, color: '#1e0b08', hull: 1.7 });
    k.add(slab(inset(sail, 0.1), 0.27, 0.02), { ...o, color: '#7a3d17', hull: 0 });
    k.add(slab(inset(flap, 0.02), 0.13, 0.04), { ...o, at: [0, 0, 0.16], color: '#2a100a', hull: 0.7 });
    k.add(slab(inset(flap, 0.08), 0.24, 0.02), { ...o, at: [0, 0, 0.16], color: '#b8712f', hull: 0 });
  }
  k.ball([0.31, 0.31, 0.17], { type: 1, color: '#4a0a3c', at: [0, 0, 0.22], gloss: 1, seg: [16, 10], hull: 1 });
  for (const s of [-1, 1]) {
    k.ball([0.08, 0.075, 0.03], { type: 4, color: '#f6e6c4', at: [s * 0.115, 0.02, 0.37], seg: [10, 7], hull: 0.5 }); k.ball([0.034, 0.042, 0.02], { type: 4, color: '#120507', at: [s * 0.09, 0.01, 0.4], seg: [8, 6], hull: 0 });
    stick(k, [s * 0.03, 0.07, 0.405], [s * 0.21, 0.17, 0.38], 0.03, { type: 4, color: '#120507', hull: 0 });
  }
  return k;
}
function corkKit() { // nose first along +z: the metal cap has the face, the wire cage holds it on
  const k = new Kit(), R = [PI / 2, 0, 0];
  k.add(lathe([[0, -0.62], [0.26, -0.62], [0.31, -0.55], [0.27, -0.2], [0.28, 0.0], [0.44, 0.1], [0.47, 0.26], [0.4, 0.4], [0, 0.42]], 18), { type: 1, color: (x, y, z) => (Math.sin(x * 31 + z * 23) * Math.sin(z * 37 - x * 11) > 0.35 ? '#6b3f1a' : '#b07a3e'), rot: R, hull: 1.8 });
  k.add(cyl(0.34, 0.4, 0.09, 18), { type: 1, color: '#4a0f16', at: [0, 0, 0.43], rot: R, gloss: 0.8, hull: 1.1 });
  const w = { type: 1, color: '#6d6a72', gloss: 1, hull: 0.7, sides: 5 };
  for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4, c = Math.cos(a), s = Math.sin(a); stick(k, [c * 0.36, s * 0.36, 0.46], [c * 0.5, s * 0.5, 0.2], 0.028, w); stick(k, [c * 0.5, s * 0.5, 0.2], [c * 0.31, s * 0.31, -0.06], 0.028, w); }
  k.add(torus(0.31, 0.034, 6, 18), { ...w, at: [0, 0, -0.06] }); k.add(torus(0.11, 0.03, 5, 10), { ...w, at: [0.42, -0.02, -0.06], rot: [PI / 2, 0, 0] });
  for (const s of [-1, 1]) {
    k.ball([0.1, 0.095, 0.03], { type: 4, color: '#f6e6c4', at: [s * 0.13, 0.04, 0.48], seg: [10, 7], hull: 0.5 }); k.ball([0.042, 0.05, 0.02], { type: 4, color: '#120507', at: [s * 0.1, 0.03, 0.51], seg: [8, 6], hull: 0 });
    stick(k, [s * 0.03, 0.09, 0.52], [s * 0.25, 0.2, 0.5], 0.034, { type: 4, color: '#120507', hull: 0 });
  }
  stick(k, [-0.1, -0.15, 0.49], [0.1, -0.15, 0.49], 0.022, { type: 4, color: '#120507', hull: 0 });
  return k;
}

// A box with every edge rolled over.
function soapGeo(hx, hy, hz, e = 0.5, seg = 26) {
  const g = new THREE.SphereGeometry(1, seg, 12), P = g.attributes.position, N = g.attributes.normal, s = (v, p) => Math.sign(v) * Math.pow(Math.abs(v), p);
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); P.setXYZ(i, s(x, e) * hx, s(y, 0.42) * hy, s(z, e) * hz); N.setXYZ(i, s(x, 2 - e) / hx, s(y, 1.58) / hy, s(z, 2 - e) / hz); }
  g.normalizeNormals(); return g;
}
function duckKit() { // the rubber duck, promoted
  const k = new Kit(), y = '#ffd60a';
  k.ball([0.46, 0.3, 0.52], { color: y, at: [0, 0.24, -0.06], gloss: 0.7, seg: [16, 10], hull: 1.4 });
  k.add(new THREE.ConeGeometry(0.2, 0.42, 10), { color: y, at: [0, 0.46, -0.52], rot: [-0.7, 0, 0], gloss: 0.4 });
  for (const s of [-1, 1]) k.ball([0.08, 0.17, 0.3], { color: '#ffb800', at: [s * 0.42, 0.31, -0.1], rot: [0.35, 0, s * 0.25], gloss: 0.5 });
  k.ball(0.32, { color: y, at: [0, 0.76, 0.12], gloss: 0.7, seg: [16, 10], hull: 1.3 });
  k.ball([0.2, 0.06, 0.18], { color: '#ff7a1a', at: [0, 0.65, 0.44], gloss: 0.8 }); k.ball([0.16, 0.05, 0.13], { color: '#e85a08', at: [0, 0.595, 0.42] });
  k.ball(0.12, { type: 9, color: '#ff0a22', at: [0, 0.76, 0.5], seg: [12, 8], hull: 1 });
  for (const s of [-1, 1]) {
    k.ball([0.075, 0.09, 0.04], { type: 4, color: '#ffffff', at: [s * 0.14, 0.88, 0.395], hull: 0.6, seg: [10, 7] }); k.ball([0.036, 0.05, 0.02], { type: 4, color: '#14102e', at: [s * 0.125, 0.88, 0.432], hull: 0, seg: [8, 6] });
    const b = { color: '#8a4f22', hull: 1.2, sides: 6 }, p = (x, yy, z = 0.04) => [s * x, yy, z]; // antlers, a head and a half wide
    stick(k, p(0.13, 1.0), p(0.3, 1.3), 0.05, b); stick(k, p(0.3, 1.3), p(0.36, 1.66), 0.045, b); stick(k, p(0.3, 1.3), p(0.58, 1.42), 0.042, b); stick(k, p(0.58, 1.42), p(0.66, 1.62), 0.036, b); stick(k, p(0.34, 1.5), p(0.18, 1.66), 0.034, b);
  }
  k.add(torus(0.28, 0.06, 8, 20).rotateX(PI / 2), { color: ARI, at: [0, 0.5, 0.08], rot: [0.25, 0, 0] });
  k.ball([0.12, 0.13, 0.12], { color: '#ffc21a', at: [0, 0.38, 0.4], gloss: 1, seg: [12, 8] }); k.ball(0.04, { color: '#5a2a08', at: [0, 0.27, 0.42], seg: [6, 5], hull: 0 });
  return k;
}

const dice = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const PARTY = [ARI, RED, '#ffc21a', '#ffffff', ARI, '#1f9a5c'];
// the wash: one long roll of snow, picking the party up as it goes
function rollKit() {
  const k = new Kit(), r = dice(5), roll = () => [7, 1.05, 0], g = new THREE.CylinderGeometry(1, 1, 12.6, 26, 22).rotateZ(PI / 2), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), a = Math.atan2(P.getZ(i), P.getY(i)), q = 1 + 0.09 * Math.sin(x * 2.1 + a * 2) + 0.07 * Math.sin(x * 4.7 - a * 3) + 0.05 * Math.sin(a * 5 + x); P.setY(i, P.getY(i) * q); P.setZ(i, P.getZ(i) * q); }
  g.computeVertexNormals(); k.add(g, { type: 2, gloss: 1, at: [0, 1.05, 0], bone: roll, hull: 2 });
  const stuck = (x, a, rad) => [x, 1.05 + Math.cos(a) * rad, Math.sin(a) * rad];
  for (let i = 0; i < 26; i++) { const x = (i / 25 * 2 - 1) * 6, a = r() * TAU; k.ball(0.22 + r() * 0.16, { type: 2, at: stuck(x, a, 1.0), bone: roll, seg: [7, 5] }); }
  for (let i = 0; i < 15; i++) { const x = (i / 14 * 2 - 1) * 5.8 + r() * 0.3, a = r() * TAU; k.ball(0.24, { color: PARTY[i % 6], at: stuck(x, a, 1.1), bone: roll, gloss: 1, seg: [12, 8], hull: 1.4 }); }
  for (let i = 0; i < 30; i++) k.ball(0.3 + r() * 0.3, { type: 2, at: [(i / 29 * 2 - 1) * 6.5, 0.1 + r() * 0.2, 0.9 + r() * 0.5], seg: [7, 5] });
  return k;
}

// THE BIG ONE: a wave of snow from bank to bank, hollow in front, with the whole party in it
const wallTop = x => 1 + 0.10 * Math.sin(x * 0.55 + 0.6) + 0.05 * Math.sin(x * 1.7);
function wallKit(kits) {
  const k = new Kit(), prof = new THREE.CatmullRomCurve3([[3.4, -0.6], [1.5, 0.4], [0.2, 1.9], [-0.5, 3.8], [-0.3, 5.7], [0.8, 7.3], [2.4, 8.0], [3.7, 7.5], [4.2, 6.6]].map(p => new V3(0, p[1], p[0])));
  const nx = 48, ny = 22, pos = [], idx = [], r = dice(11);
  const on = (u, x, out = 0) => { const p = prof.getPoint(u), t = wallTop(x); return [x, p.y * t, p.z * (0.8 + 0.2 * t) + x * x * 0.018 + out]; };
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) pos.push(...on(j / ny, (i / nx * 2 - 1) * 11.5));
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); k.add(g, { type: 6, hull: 0 });
  for (let i = 0; i < 46; i++) { const x = (i / 45 * 2 - 1) * 11.6, p = on(0.97, x), R = 0.62 + r() * 0.5; k.ball(R, { at: [p[0], p[1] + r() * 0.3, p[2]], type: 2, seg: [10, 7], hull: 2 }); if (i % 2) k.ball(R * 0.6, { at: [p[0], p[1] - 0.8 - r() * 0.9, p[2] + 0.25], type: 2, seg: [9, 6], hull: 2 }); if (i % 2 === 0) { const q = on(0.78, x); k.ball(0.75 + r() * 0.5, { at: [q[0], q[1] + 0.35, q[2] - 0.2], type: 2, seg: [10, 7], hull: 2 }); } }
  for (let i = 0; i < 30; i++) { const x = (i / 29 * 2 - 1) * 11.4; k.ball(0.5 + r() * 0.75, { at: [x, 0.35 + r() * 0.3, 2.9 + x * x * 0.018 + r()], type: 2, seg: [10, 7], hull: 1.6 }); }
  // fairy lights, torn down off the bar and strung across it
  const bulb = ['#2f74ff', '#ff3048', '#ffd23a', '#ffffff', '#2f74ff', '#38e08a'];
  for (const [u0, sag, ph] of [[0.3, 0.05, 0], [0.47, 0.055, 1.4], [0.64, 0.045, 0.6]]) {
    const at = i => { const x = (i / 27 * 2 - 1) * 9.6; return on(u0 + sag * Math.cos(x * 1.25 + ph), x, 0.3); };
    for (let i = 0; i < 28; i++) { const p = at(i); if (i < 27) stick(k, p, at(i + 1), 0.045, { type: 4, color: INK, hull: 0, sides: 4 }); k.ball([0.25, 0.32, 0.25], { type: 9, color: bulb[i % 6], at: [p[0], p[1] - 0.3, p[2] + 0.08], bone: () => [0, i * 0.7 + ph * 5, 0], seg: [9, 6], hull: 1 }); }
  }
  for (let i = 0; i < 17; i++) { const x = (i / 16 * 2 - 1) * 9, p = on([0.26, 0.56, 0.4, 0.68, 0.33][i % 5], x, 0.55), R = 0.55 + r() * 0.42, c = PARTY[i % 6]; k.ball(R, { color: c, at: p, gloss: 1, seg: [16, 11], hull: 2.2 }); k.add(cyl(R * 0.26, R * 0.26, R * 0.3, 10), { color: '#ffc21a', at: [p[0], p[1] + R * 1.05, p[2]], hull: 1.4 }); }
  const stuck = [['beer', -6.6, 0.5, 0.5], ['cocktail', -3.6, 0.66, -0.5], ['glogi', -1.4, 0.36, 0.7], ['bubbly', 1.6, 0.58, -0.8], ['shot', 4, 0.32, 0.4], ['cocktail', 6.4, 0.44, 0.6], ['beer', 4.6, 0.7, -0.4], ['glogi', -8.4, 0.3, -0.6], ['bubbly', 8.2, 0.66, 0.7]];
  for (const [n, x, u, a] of stuck) { const p = on(u, x, 0.35); k.put(kits[n], [p[0], p[1] - 1.1, p[2] + 0.35], [0.45, 0, a], 2.2); }
  // two of somebody's Christmas trees
  for (const [x, u, a] of [[-5, 0.8, 0.9], [2.9, 0.86, -0.7]]) { const T = new Kit(); for (let i = 0; i < 3; i++) { T.add(new THREE.ConeGeometry(0.95 - i * 0.24, 1.1, 9), { color: i % 2 ? '#1d8a55' : '#14704a', at: [0, 0.6 + i * 0.6, 0], hull: 1.8 }); for (let j = 0; j < 6; j++) { const b = j * TAU / 6 + i, R = 0.8 - i * 0.23; T.ball(0.1, { type: 9, color: bulb[(i + j) % 6], at: [Math.cos(b) * R, 0.24 + i * 0.6, Math.sin(b) * R], seg: [6, 5], hull: 0 }); } } T.add(cyl(0.16, 0.16, 0.5, 8), { color: '#6a3a18', at: [0, -0.1, 0] }); T.ball(0.2, { type: 9, color: '#ffd23a', at: [0, 2.5, 0], seg: [8, 6] }); const p = on(u, x, 0.5); k.put(T, p, [0.5, 0, a], 1.15); }
  return k;
}

// ── shaders ──────────────────────────────────────────────────────────────────
// iP: phase, how full 0..1, how far the drink leans, and 1 for the other colour (a green shot)
const TOON_V = `
attribute vec3 aC, aB, aM; attribute vec4 iP; varying vec3 vC, vN, vW, vL, vM, vB; varying vec4 vI; uniform float uT;
void main(){
  vec3 p = position, n = normal; vL = position; vC = aC; vM = aM; vB = aB; vI = iP;
  mat4 m = instanceMatrix; float ph = iP.x, b = aB.x;
  if (b > .5 && b < 2.5) { float s = b < 1.5 ? 0. : 3.1416; p.y += max(0., sin(ph * 2. + s)) * .2 * aB.z; p.z += cos(ph * 2. + s) * .16 * aB.z; }
  else if (b > 2.5 && b < 3.5) { float a = uT * 7. + ph; mat2 r = mat2(cos(a), sin(a), -sin(a), cos(a)); p.xy = r * p.xy; n.xy = r * n.xy; }
  else if (b > 5.5 && b < 6.5) { float l = clamp(iP.y, 0., 1.); p.xz *= mix(aB.z, 1., l) * step(.02, l); p.y = mix(aB.y, p.y, l) + iP.z * p.x * .9; }
  else if (b > 6.5 && b < 7.5) { float a = -uT * 11.; mat2 r = mat2(cos(a), sin(a), -sin(a), cos(a)); p.y -= aB.y; p.yz = r * p.yz; n.yz = r * n.yz; p.y += aB.y; }
  else if (b > 7.5 && b < 8.5) p = mix(vec3(0., .1, 0.), p, step(.45, iP.y));
  else if (b > 8.5) p = mix(vec3(0., .1, 0.), p, step(.45, iP.y) * step(.5, iP.w));
  vec4 w = m * vec4(p, 1.); vec3 wn = normalize(mat3(m) * n);
  if (aM.z > 0.) w.xyz += wn * aM.z * (.013 + .0016 * distance(cameraPosition, w.xyz));
  vN = wn; vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
}`;
const TOON_F = `
varying vec3 vC, vN, vW, vL, vM, vB; varying vec4 vI;
uniform vec3 uRim, uFog, uInk, uDeep, uWater; uniform float uT;
void main(){
  vec3 n = normalize(vN), v = normalize(cameraPosition - vW), col = vC; float ty = vM.x, dist = length(cameraPosition - vW);
  if (vM.z > 0.) col = uInk;
  else {
    float d = dot(n, normalize(vec3(-.45, .75, .55))) * .5 + .5, ndv = max(0., dot(n, v));
    float band = smoothstep(.40, .45, d) * .62 + smoothstep(.70, .76, d) * .38;
    float rim = smoothstep(.52, .74, 1. - ndv) * smoothstep(-.35, .35, n.y + n.x * .5);
    float s = dot(n, normalize(normalize(vec3(-.45, .75, .55)) + v));
    if (ty < .5) { col = mix(col * vec3(.5, .36, .62), col * 1.06, band); col += uRim * .34 * rim + vM.y * .6 * smoothstep(.955, .97, s); }
    else if (ty < 1.5) { // burnt: flat, dull, scorched in patches
      float q = sin(vL.x * 13. + sin(vL.y * 9.)) * sin(vL.y * 15. - vL.x * 5.) + .5 * sin(vL.x * 31. + vL.y * 27.);
      col *= mix(1., .5, smoothstep(.45, .6, q)); col = mix(col * vec3(.5, .34, .4), col * 1.12, band); col += vec3(.30, .15, .06) * rim + vM.y * .45 * smoothstep(.965, .98, s);
    }
    else if (ty < 2.5) { // snow
      float e = dot(n, normalize(vec3(-.6, .78, .16))) * .5 + .5; vec3 snow = vec3(1.);
      if (vM.y > .5) snow = mix(vec3(.72, .86, 1.), snow, smoothstep(-.5, .2, sin(atan(vL.z, vL.y - 1.05) * 5. + vL.x * 1.1 + sin(vL.x * 3.) * .8)));
      col = mix(vec3(.30, .45, .86), vec3(.62, .81, 1.), smoothstep(.36, .43, e)); col = mix(col, snow, smoothstep(.56, .62, e)); col += uRim * rim * .16;
    }
    else if (ty < 4.5) {}
    else if (ty < 6.5) { // water sucked up the face of it, and snow torn into strings
      float x = vL.x, y = vL.y, w = sin(x * 1.9 + sin(y * .8 + x * .6) * 1.1) + .6 * sin(x * 4.3 - y * .5 + 2.) + .35 * sin(y * 2.6 - uT * 9. + x * 1.3);
      col = mix(uDeep, uWater, smoothstep(.5, 3.4, y)); col = mix(col, uWater * 1.35 + uRim * .12, smoothstep(3.6, 4.1, y + w * .35)); col = mix(col, uWater * 1.1 + uRim * .42, smoothstep(5.4, 5.8, y + w * .3));
      float foam = smoothstep(.95, 1.1, w + smoothstep(4., 8., y) * .5); foam = max(foam, smoothstep(6.6, 6.8, y + w * .5)); foam = max(foam, 1. - smoothstep(1., 1.25, y - w * .3));
      col = mix(col, mix(vec3(.66, .84, 1.), vec3(1.), smoothstep(1.1, 1.5, w + y * .06)), foam);
    }
    else if (ty < 8.5) { // glass, and the drink standing in it
      vec3 lq = mix(vC, vC.rbg, vI.w); float h = ty > 7.5 ? 0. : vB.y + vI.z * vB.z * 1.6 + .02 * sin(vL.x * 11. + uT * 7. + vI.x), lev = vI.y;
      vec3 nv = (viewMatrix * vec4(n, 0.)).xyz; float f = 1. - ndv;
      vec3 gl = mix(vec3(.13, .27, .62), vec3(.80, .93, 1.), .18 + .82 * smoothstep(.12, .75, f)); if (vB.y > 8.) gl = mix(gl, vec3(.74, .90, 1.), .55) * (.8 + .25 * band);
      vec3 L = lq * (.80 + .42 * smoothstep(.1, .9, 1. - f)) + lq * lq * .28; L = mix(L, L * .72, smoothstep(.62, .9, f));
      L = mix(L, min(L * 1.1 + .28, vec3(1.35)), smoothstep(lev - .10, lev - .07, h));
      if (vM.y > 1.5) { // bubbles going up
        vec2 q = vec2(atan(vL.x, vL.z) * 3.2, vL.y * 6. - uT * (vM.y > 2.5 ? 3.4 : 1.6) - vI.x); vec2 id = floor(q); float k = fract(sin(dot(id, vec2(12.7, 78.2))) * 4373.5);
        L = mix(L, vec3(1.3, 1.25, 1.15), .85 * (1. - smoothstep(.16, .24, length(fract(q) - vec2(.3 + .4 * k, .5)))) * step(.4, k)); }
      if (ty > 7.5) L = lq * 1.12 + .16 + .10 * sin(length(vL.xz) * 26. - uT * 6. + vI.x);
      col = mix(gl, L, ty > 7.5 ? 1. : 1. - smoothstep(lev - .02, lev, h));
      if (ty < 7.5) { float a = (1. - smoothstep(.085, .115, abs(nv.x + .52))) * .85 + (1. - smoothstep(.03, .05, abs(nv.x - .66))) * .6; col = mix(col, vec3(1.2), a * step(-.55, nv.y)); }
    }
    else col = vC * (1.15 + .55 * sin(uT * 5. + vB.y)) + .5 * smoothstep(.975, .985, s) + .03; // a small lamp
  }
  col = mix(col, uFog, smoothstep(30., 80., dist) * .16);
  gl_FragColor = vec4(col, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
// Billboards. 0 drop 1 bubble 2 puff 3 ring 4 crumb 5 sparkle 6 streak 7 beam 8 the gold ring 9 far-off warning
// 10 glow 11 steam 12 flame 13 confetti 14 gold star 15 the note, white 16 the note, blue on white 17 streamer 18 snowflake 19 smoke 20 a dark disc
const PAR_V = `
attribute vec4 iA, iC, iD; attribute vec3 iV; varying vec2 vU; varying vec4 vC, vD;
void main(){
  vU = position.xy; vC = iC; vD = iD; float ty = iD.x; vec4 mv = viewMatrix * vec4(iA.xyz, 1.); vec2 q = position.xy * iA.w;
  if (ty > 5.5 && ty < 6.5) { vec4 e = viewMatrix * vec4(iA.xyz - iV, 1.); vec2 d = normalize((mv.xy / mv.z - e.xy / e.z) + 1e-5); mv = mix(mv, e, position.y * .5 + .5); mv.xy += vec2(-d.y, d.x) * position.x * iA.w; }
  else if (ty > 6.5 && ty < 7.5) { mv.x += position.x * iA.w; vec4 u = viewMatrix * vec4(0., 1., 0., 0.); mv.xyz += u.xyz * (position.y * .5 + .5) * iV.y; }
  else if (ty > 10.5 && ty < 12.5) { mv.x += position.x * iA.w * .5; vec4 u = viewMatrix * vec4(0., 1., 0., 0.); mv.xyz += u.xyz * (position.y * .5 + .5) * iA.w * 1.7; }
  else { float a = iD.y; if (ty > 14.5 && ty < 16.5) a = sin(a) * .22; if (ty > 12.5 && ty < 13.5) { q.x *= .55 * cos(a * 2.3 + iD.w * 9.); a *= .5; vC.rgb *= .72 + .4 * abs(cos(a * 2.3 + iD.w * 9.)); } if (ty > 13.5 && ty < 14.5) q.x *= .35 + .65 * abs(cos(a * .9 + iD.w * 5.)); float c = cos(a), s = sin(a); mv.xy += mat2(c, s, -s, c) * q; }
  if (abs(ty - 3.) < .5 || abs(ty - 8.) < .5) mv.xyz *= 1. - min(.4, iA.w * (ty > 7. ? 1.7 : .7) / length(mv.xyz)); // the ray stays, the water stops cutting it
  if (ty < 5.5 || ty > 12.5) vC.a *= smoothstep(1.2, 2.8, -mv.z); // nothing smears across the lens
  gl_Position = projectionMatrix * mv; if (abs(ty - 3.) < .5) gl_Position.z = -.9 * gl_Position.w; // a pop is never half under water
}`;
const PAR_F = `
varying vec2 vU; varying vec4 vC, vD; uniform float uT;
float box(vec2 p, vec2 a, vec2 b){ vec2 q = step(a, p) * step(p, b); return q.x * q.y; }
float note(vec2 u){ vec2 p = vec2(u.x * 268.5 + 189.5, 268.5 - u.y * 268.5); // the AriTunes pixel note, off assets/icon.svg
  return min(1., box(p, vec2(0., 385.), vec2(152., 536.7)) + box(p, vec2(151.6, 0.), vec2(227., 536.7)) + box(p, vec2(226.9, 73.9), vec2(302.8, 150.2)) + box(p, vec2(302.5, 150.2), vec2(378.6, 301.7))); }
void main(){
  float r = length(vU), t = vD.x, a = 0., add = 0.; vec3 c = vC.rgb;
  if (t < .5) { a = 1. - smoothstep(.86, 1., r); c = mix(c, c * vec3(.55, .5, .8), smoothstep(.68, .8, length(vU - vec2(-.2, .25)))); c = mix(c, vec3(1.), 1. - smoothstep(.2, .28, length(vU - vec2(-.32, .36)))); }
  else if (t < 1.5) { a = smoothstep(.62, .86, r) * (1. - smoothstep(.92, 1., r)) + .12 * (1. - step(1., r)); float h = 1. - smoothstep(.16, .24, length(vU - vec2(-.35, .4))); a = max(a, h); c = mix(c * 1.1, vec3(1.2), h); }
  else if (t < 2.5) { float an = atan(vU.y, vU.x), e = .74 + .22 * abs(sin(an * 3. + vD.w * 9.)); a = 1. - smoothstep(e - .05, e, r); float d = vU.y - vU.x * .5; c = mix(vec3(.56, .74, 1.), vec3(1.), smoothstep(-.35, -.15, d)) * mix(vec3(1.), c, .5); }
  else if (t < 3.5) { float w = mix(.30, .05, vD.z), e = .93 + .04 * sin(atan(vU.y, vU.x) * 6. + vD.w * 7.); a = smoothstep(e - w, e - w * .4, r) * (1. - smoothstep(e - .02, e + .03, r)); c = mix(c * 1.2, vec3(1.2), .25); add = .35; }
  else if (t < 4.5) { float an = atan(vU.y, vU.x), e = .66 + .30 * abs(fract(an / 6.2832 * 4. + vD.w * 5.) * 2. - 1.); a = 1. - smoothstep(e - .05, e, r); c = mix(c * .4, c, 1. - smoothstep(e - .3, e - .22, r)); c = mix(c, c * 1.5, step(.0, vU.y - vU.x * .4)); }
  else if (t < 5.5) { vec2 q = abs(vU); float s = max(0., 1. - (q.x * q.y * 26. + r)); a = smoothstep(0., .35, s); c *= 1.5; add = .8; }
  else if (t < 6.5) { a = (1. - abs(vU.x)) * smoothstep(-1., -.4, vU.y) * (1. - smoothstep(.0, 1., vU.y)); add = .5; }
  else if (t < 7.5) { float y = vU.y * .5 + .5, w = 1. - abs(vU.x); a = (smoothstep(0., .9, w) * .5 + smoothstep(.55, .9, w) * .5) * pow(1. - y, 1.1); c = mix(c * 1.25, vec3(1.4, 1.25, .8), smoothstep(.7, 1., w) * (1. - y)); a = min(1., a * 1.5); c = mix(vec3(1., .70, .06), c, smoothstep(.1, .5, w)); add = .15; }
  else if (t < 8.5) { // a solid gold ring with a turning row of lamps on it, inked, over a warm glow
    float an = atan(vU.y, vU.x), seg = abs(fract(an / 6.2832 * 10.) - .5) * 2., rr = abs(r - .84), ring = 1. - smoothstep(.062, .075, rr), ink = 1. - smoothstep(.10, .12, rr), lamp = (1. - smoothstep(.05, .07, length(vec2(rr, (1. - seg) * .26))));
    float glow = .5 * (1. - smoothstep(.6, .99, r)) * smoothstep(.58, .74, r); a = max(ink, glow); c = mix(vec3(1., .74, .12), vec3(.16, .05, .34), ink); c = mix(c, vec3(1.25, .80, .06), ring); c = mix(c, vec3(1.5, 1.45, 1.1), lamp); add = .25 * (1. - ink); }
  else if (t < 9.5) { // burnt things a long way off: a dark jagged patch with a hot edge, so it reads before its face does
    float an = atan(vU.y, vU.x), e = .70 + .26 * abs(fract(an / 6.2832 * 9.) * 2. - 1.); a = 1. - smoothstep(e - .04, e, r); c = mix(vec3(.06, .015, .02), c, smoothstep(e - .17, e - .13, r)); }
  else if (t < 10.5) { a = max(0., 1. - r); a *= a; add = .85; }
  else if (t < 11.5) { float y = vU.y * .5 + .5, k = sin(y * 6. - uT * 4. + vD.w * 40.) * .30 * y, k2 = sin(y * 5. - uT * 3.3 + vD.w * 23. + 2.) * .34 * y; a = (1. - smoothstep(.07, .2 + y * .12, abs(vU.x + .24 - k))) + (1. - smoothstep(.06, .18 + y * .12, abs(vU.x - .26 - k2))); a = min(1., a) * smoothstep(0., .16, y) * (1. - smoothstep(.35, 1., y)); }
  else if (t < 12.5) { float y = vU.y * .5 + .5, x = vU.x + sin(uT * 17. + y * 5. + vD.w * 30.) * .18 * y, w = .62 * pow(max(0., 1. - y), .62) * smoothstep(-.04, .22, y) * (.92 + .08 * sin(uT * 31. + vD.w * 9.)); float k = abs(x) / max(w, .001); a = 1. - smoothstep(.86, 1., k); c = mix(vec3(1.3, .42, .04), vec3(1.5, 1.05, .22), 1. - smoothstep(.45, .7, k + y * .4)); c = mix(vec3(.25, .6, 1.5), c, smoothstep(.06, .24, y)); }
  else if (t < 13.5) a = 1.;
  else if (t < 14.5) { float an = atan(vU.x, vU.y), m = abs(fract(an / 6.2832 * 5. + .5) - .5) * 2., e = mix(.98, .46, m); a = 1. - smoothstep(e - .05, e, r); c = mix(vec3(.45, .16, .06), mix(c, vec3(1.3, 1.2, .7), step(0., vU.y - vU.x) * .5), 1. - smoothstep(e - .22, e - .16, r)); }
  else if (t < 15.5) { a = note(vU); c = vec3(1.1); }
  else if (t < 16.5) { a = 1. - smoothstep(.94, 1., r); c = mix(vec3(1.02), vec3(0., .0630, 1.), note(vU * 1.55 + vec2(-.12, 0.))); }
  else if (t < 17.5) { float w = vU.y * 8. + vD.w * 30. + uT * 5., k = (vU.x - sin(w) * .24) / sqrt(1. + 3.7 * cos(w) * cos(w)); a = (1. - smoothstep(.10, .13, abs(k))) * step(abs(vU.y), .96); c *= .62 + .5 * smoothstep(-.25, .25, cos(w)); }
  else if (t < 18.5) { float an = atan(vU.y, vU.x), m = abs(fract(an / 6.2832 * 6. + .5) - .5) * 1.0472 * 2.; vec2 p = vec2(cos(m), sin(m)) * r; a = 1. - smoothstep(.06, .11, p.y); a = max(a, 1. - smoothstep(.05, .10, abs(p.y - (.78 - p.x) * 1.2) + step(p.x, .5) + step(.8, p.x))); a *= 1. - smoothstep(.93, 1., r); }
  else if (t < 19.5) { a = max(0., 1. - r); a = a * .8; }
  else a = 1. - smoothstep(.80, .84, r);
  a *= vC.a; if (a < .004) discard;
  gl_FragColor = vec4(c, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb *= a; gl_FragColor.a = a * (1. - add);
}`;
// Marks lying on the water, tilted to it. 0 shadow + foam collar, 1 splash ring, 2 a gold ring on the water, 3 the shadow of something overhead
const DEC_V = `
attribute vec4 iA, iD; attribute vec2 iS; attribute vec3 iC; varying vec2 vU; varying vec4 vD; varying vec3 vC;
void main(){ vU = position.xy; vD = iD; vC = iC; vec2 q = position.xy * iA.w; vec3 w = iA.xyz + vec3(q.x, q.x * iS.x + q.y * iS.y + .045, q.y); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`;
const DEC_F = `
varying vec2 vU; varying vec4 vD; varying vec3 vC; uniform float uT;
void main(){
  float r = length(vU), an = atan(vU.y, vU.x), a, k = vD.z; vec3 c = vC;
  float wob = sin(an * 7. + uT * 2. + vD.w * 6.) * .04 + sin(an * 13. - uT * 3. + vD.w) * .025;
  if (vD.x < .5) { float ring = smoothstep(.66 + wob, .71 + wob, r) * (1. - smoothstep(.88 + wob, .93 + wob, r)); ring *= .8 + .2 * sin(an * 9. + vD.w * 5. + uT); float sh = (1. - smoothstep(.45, .8, r)) * .62; a = max(ring * .95, sh); c = mix(vec3(.01, .01, .06), vC, step(sh, ring * .95)); }
  else if (vD.x < 1.5) { float w = mix(.2, .03, k); a = smoothstep(.92 - w + wob, .96 - w * .6 + wob, r) * (1. - smoothstep(.93 + wob, .98 + wob, r)); a *= smoothstep(-.5, .3, sin(an * 11. + vD.w * 9.) + sin(an * 5. - vD.w * 4.) * .6 + 1.1 - k * 1.4); }
  else if (vD.x < 2.5) { float p = fract(uT * 1.3 + vD.w), e = mix(.5, 1., p); a = (1. - smoothstep(.0, .05, abs(r - .55))) + (1. - smoothstep(.0, .07, abs(r - e))) * (1. - p); a = min(1., a + .35 * (1. - smoothstep(.1, .55, r))); }
  else { float ring = smoothstep(.74, .78, r) * (1. - smoothstep(.92, .96, r)) * step(0., sin(an * 6. + uT * 3.)); a = max((1. - smoothstep(.3, .62, r)) * .7, ring * .9); c = mix(vec3(.02, .0, .04), vC, ring); }
  a *= vD.y; if (a < .01) discard; gl_FragColor = vec4(c, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
// The sledge's wake: churned snow, two clean runner tracks, and an AriTunes-blue edge
const WAKE_V = `attribute vec2 aU; attribute float aA; varying vec2 vU; varying float vA; void main(){ vU = aU; vA = aA; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`;
const WAKE_F = `
varying vec2 vU; varying float vA; uniform vec3 uFoam;
float h(vec2 p){ p.y = mod(p.y, 97.); return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float cell(vec2 p){ vec2 i = floor(p), f = fract(p); float d = 1.; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 g = vec2(x, y); float r = h(i + g); d = min(d, length(g + vec2(r, fract(r * 57.)) - f) - r * .22); } return d; }
void main(){
  float age = vU.y, x = abs(vU.x), e = x + (.09 * sin(vA * 4.3 + vU.x * 2.) + .07 * sin(vA * 9.7 - vU.x * 3.)) * (.4 + age) + .08; vec2 p = vec2(vU.x * (1.6 + age * 2.4), vA) * 3.4;
  float c = cell(p), edge = smoothstep(.55, .8, e) * (1. - smoothstep(.93, 1., e)), mid = (1. - smoothstep(.2, .75, e));
  float a = step(c, .16 + .5 * edge + mid * .30 * (1. - age)) * smoothstep(1., .9, e), run = (1. - smoothstep(.05, .08, abs(x - .42 * (1. - age * .4)))) * (1. - smoothstep(.2, .75, age));
  float blue = smoothstep(.84, .88, e) * (1. - smoothstep(.97, 1., e)) * (1. - smoothstep(.5, .9, age));
  a = max(a, run); a = max(a, blue) * (1. - age * age) * .9;
  if (a < .01) discard; vec3 col = mix(uFoam * vec3(.72, .86, 1.), uFoam, max(run, step(c, .12 + .3 * edge))); gl_FragColor = vec4(mix(col, vec3(.02, .12, 1.15), blue), a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// ── what each glass is, to the rest of this file ─────────────────────────────
// s: size on the water.  col: splashes.  glow: the light round it.  h: how tall it stands
const DRINK = {
  glogi: { kit: glogiKit, s: 1.2, h: 1.2, col: '#ff2a48', glow: '#ff3a3a' },
  beer: { kit: beerKit, s: 1.12, h: 1.75, col: '#ffb01a', glow: '#ff9a1a' },
  bubbly: { kit: bubblyKit, s: 1.2, h: 1.9, col: '#ff86b8', glow: '#ff5aa8' },
  shot: { kit: shotKit, s: 1.22, h: 1.1, col: '#2f9aff', glow: '#1f8aff' },
  cocktail: { kit: cocktailKit, s: 1.0, h: 1.9, col: '#30f0dc', glow: '#ff4fd0' },
  water: { kit: waterKit, s: 1.12, h: 1.7, col: '#cdf1ff', glow: '#9fdcff' },
};
const BAD = { crawler: gingerKit, spike: tartKit, dart: corkKit };

export function createCast({ scene, quality = 'high' }) {
  const group = new THREE.Group(); group.name = 'cast'; scene.add(group);
  const trash = [], keep = x => (trash.push(x), x);
  let q = quality, clock = 0;
  const U = { uT: { value: 0 }, uRim: { value: lin('#7fb4ff') }, uFog: { value: lin('#1a2a66') }, uInk: { value: lin(INK) }, uFoam: { value: lin(SNOW) }, uDeep: { value: lin('#071a5a') }, uWater: { value: lin('#1a5cff') } };
  const shader = (v, f, extra = {}) => keep(new THREE.ShaderMaterial({ vertexShader: v, fragmentShader: f, uniforms: U, ...extra }));
  const mesh = (g, m, order = 0) => { const o = new THREE.Mesh(keep(g), m); o.frustumCulled = false; o.renderOrder = order; group.add(o); return o; };

  // ── solid things, instanced ──
  const toon = shader(TOON_V, TOON_F), M4 = new THREE.Matrix4();
  const solid = (kit, cap) => {
    const g = keep(kit.build()), m = new THREE.InstancedMesh(g, toon, cap); m.cap = cap; m.count = 0; m.frustumCulled = false; group.add(m);
    m.iP = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('iP', m.iP); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); return m;
  };
  const solids = {}, look = {};
  for (const n in DRINK) { const d = DRINK[n]; solids[n] = solid(d.kit(), n === 'water' ? 8 : 72); look[n] = { s: d.s, h: d.h, col: lin(d.col), glow: lin(d.glow).lerp(lin('#fff4d8'), 0.38), drink: n !== 'water' }; }
  FINE = 0.5; const coarse = {}; for (const n in DRINK) if (n !== 'water') coarse[n] = solid(DRINK[n].kit(), 72); FINE = 1;
  look.lime = { s: 1.22, h: 1.1, col: lin('#4dff3a'), glow: lin('#35ff4a'), drink: true };
  for (const n in BAD) solids[n] = solid(BAD[n](), 28);
  solids.boost = solid(duckKit(), 8);
  FINE = q === 'low' ? 0.5 : 0.6; const mid = {}; for (const n in DRINK) mid[n] = DRINK[n].kit();
  const crest = solid(rollKit(), 1), wall = solid(wallKit(mid), 1); FINE = 1; const ALL = [...Object.values(solids), ...Object.values(coarse)];

  // ── instanced quads ──
  const pre = { transparent: true, depthWrite: false, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
  const quad = (cap, defs, mat, order) => {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const at = {}; for (const [n, s] of defs) { at[n] = new THREE.InstancedBufferAttribute(new Float32Array(cap * s), s).setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, at[n]); }
    g.instanceCount = 0; const m = mesh(g, mat, order); m.at = at; m.cap = cap; return m;
  };
  const send = (m, n) => { m.geometry.instanceCount = n; m.visible = n > 0; for (const k in m.at) { const a = m.at[k]; a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; } };
  const PCAP = 640, PX = 260, par = quad(PCAP + PX, [['iA', 4], ['iC', 4], ['iD', 4], ['iV', 3]], shader(PAR_V, PAR_F, { ...pre, side: THREE.DoubleSide }), 8);
  const DCAP = 150, dec = quad(DCAP, [['iA', 4], ['iD', 4], ['iS', 2], ['iC', 3]], shader(DEC_V, DEC_F, { transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }), 1);

  // ── particles: struct of arrays, dead ones swapped out ──
  const S_ = 17, pd = new Float32Array(PCAP * S_); let pn = 0;           // x y z vx vy vz size grow r g b type rot spin life max grav
  function puff(type, x, y, z, vx, vy, vz, size, grow, c, life, grav) {
    if (pn >= (q === 'low' ? 260 : PCAP)) return;
    const o = pn++ * S_; pd[o] = x; pd[o + 1] = y; pd[o + 2] = z; pd[o + 3] = vx; pd[o + 4] = vy; pd[o + 5] = vz; pd[o + 6] = size; pd[o + 7] = grow; pd[o + 8] = c.r; pd[o + 9] = c.g; pd[o + 10] = c.b;
    pd[o + 11] = type; pd[o + 12] = rnd(TAU); pd[o + 13] = rnd(5, -5); pd[o + 14] = pd[o + 15] = life; pd[o + 16] = grav;
  }
  const RINGS = 18, rg = new Float32Array(RINGS * 8); let rp = 0;         // x z size life max - seed  (they ride away with the water)
  function ring(x, z, size, life) { const o = (rp++ % RINGS) * 8; rg[o] = x; rg[o + 1] = z; rg[o + 2] = size; rg[o + 3] = rg[o + 4] = life; rg[o + 6] = Math.random(); }
  const WHITE = lin('#ffffff'), GOLD = lin('#ffcf3a'), NIGHT = lin('#12062e'), HOT = lin('#ff5a1f'), EMBER = lin('#7a1408'), SMOKE = lin('#2a1a24'), BURNT = lin('#7a3c16'), DARK = lin('#3a1808'), ICING = lin('#e8cfa0'), CORK = lin('#c08a48'), COOL = lin('#9fdcff'), PAPER = ['#ff2a48', '#ffc21a', '#ffffff', '#1a5cff', '#27c070', '#ff5fae', '#1a5cff', '#ffffff'].map(lin);
  const cap = n => q === 'low' ? Math.ceil(n * 0.45) : Math.round(n);
  function spray(type, n, x, y, z, sp, up, size, c, life = 0.6, grav = 12, flat = 1) { n = cap(n); for (let i = 0; i < n; i++) { const a = (i + Math.random()) / n * TAU, s = sp * rnd(1.15, 0.55); puff(type, x + Math.cos(a) * 0.12, y, z + Math.sin(a) * 0.12, Math.cos(a) * s, up * rnd(1.2, 0.4), Math.sin(a) * s * flat, size * rnd(1.35, 0.6), 0, c, life * rnd(1.2, 0.7), grav); } }
  // paper: confetti, with a streamer in every six and a note or two
  function paper(n, x, y, z, vx, vy, vz, wide, life = 2) { n = cap(n); for (let i = 0; i < n; i++) { const k = i % 12, t = k === 5 || k === 11 ? 17 : k === 3 ? 14 : k === 8 ? 15 + (i >> 2) % 2 : 13; puff(t, x, y, z, vx + rnd(wide, -wide), vy * rnd(1.2, 0.5), vz + rnd(wide, -wide), t === 17 ? rnd(0.5, 0.32) : t === 14 ? 0.2 : t > 14 ? 0.24 : rnd(0.2, 0.12), 0, t === 14 ? GOLD : PAPER[(i * 5 + (Math.random() * 8 | 0)) % 8], life * rnd(1.2, 0.7), 5); } }
  // two party crackers, one off each bank
  function crackers(n, y, z, up = 11) { for (const s of [-1, 1]) { paper(n, J.x + s * 5, y, z, -s * 5.5, up, 0, 3, 2.4); spray(5, 3, J.x + s * 5, y, z, 2, 3, 0.4, GOLD, 0.4, 0); spray(2, 5, J.x + s * 5, y, z, 2, 3, 0.3, WHITE, 0.5, 4); } }

  // ── wake: where the sledge has been, carried back by the water ──
  const WN = 26, wk = new Float32Array(WN * 3), wg = new THREE.BufferGeometry(), wPos = new THREE.BufferAttribute(new Float32Array(WN * 6), 3), wA = new THREE.BufferAttribute(new Float32Array(WN * 2), 1), wU = new Float32Array(WN * 4), wI = [];
  for (let i = 0; i < WN; i++) { wU.set([-1, i / (WN - 1), 1, i / (WN - 1)], i * 4); if (i < WN - 1) wI.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
  wg.setAttribute('position', wPos); wg.setAttribute('aA', wA); wg.setAttribute('aU', new THREE.BufferAttribute(wU, 2)); wg.setIndex(wI);
  mesh(wg, shader(WAKE_V, WAKE_F, { transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }), 1);

  // ── the sledge, as far as this file needs it ──
  const J = { x: 0, y: 0, wy: 0, vx: 0, lean: 0, init: false, tHurt: 9, spray: 0, streak: 0, rush: 0, rain: 0, wacc: 0, wn: 0, wall: false, tDrink: 9 };
  const wp = new V3(), tq = new THREE.Quaternion(), te = new THREE.Euler(), sc = new V3(), col = new THREE.Color();
  function sledge(S, dt) {
    const P = S.player, nx = place(wp, P.lane, PLAYER_DEPTH, 0).x, h = heightAt(S.rows, P.lane, PLAYER_DEPTH); J.tHurt += dt; J.tDrink += dt;
    if (!J.init) { J.init = true; J.x = nx; J.y = h; }
    const vx = clamp((nx - J.x) / Math.max(dt, 0.001), -14, 14); J.vx += (vx - J.vx) * ease(14, dt); J.x = nx; J.y += (h - J.y) * ease(P.onGround ? 22 : 8, dt); J.wy = J.y + (P.up || 0) * big.up;
    J.lean += (clamp((P.input || 0) * 0.55 + J.vx * 0.075, -1, 1) - J.lean) * ease(12, dt);
  }
  const waterY = (S, x, z) => { const bd = bendAt(z); return heightAt(S.rows, clamp((x - bd.x) / LANE_W + 4, 0, LANES - 1), depthOf(z)) + bd.y; };
  function stepWake(S, dt) {
    const flow = Math.max(5, S.speed * K), step = 0.32; J.wacc += flow * dt;
    while (J.wacc > step) { J.wacc -= step; for (let i = WN - 1; i > 0; i--) { wk[i * 3] = wk[i * 3 - 3]; wk[i * 3 + 1] = wk[i * 3 - 2]; wk[i * 3 + 2] = wk[i * 3 - 1]; } wk[2] = ++J.wn; }
    wk[0] = J.x; wk[1] += ((S.player.onGround ? 1 : 0) - wk[1]) * ease(20, dt);
    for (let i = 0; i < WN; i++) { const z = 0.75 + i * step + (i ? J.wacc : 0), u = i / (WN - 1), w = (0.62 + u * 1.25) * Math.max(0, wk[i * 3 + 1] * 1.25 - 0.25), x = wk[i * 3], yy = waterY(S, x, z) + 0.05; wPos.setXYZ(i * 2, x - w, yy, z); wPos.setXYZ(i * 2 + 1, x + w, yy, z); const v = wk[i * 3 + 2] * step - (i ? 0 : -J.wacc); wA.setX(i * 2, v); wA.setX(i * 2 + 1, v); }
    wPos.needsUpdate = wA.needsUpdate = true;
  }
  function splash(x, y, n, up = 5) { spray(0, n, x, y + 0.15, 0.1, 3, up, 0.09, U.uFoam.value, 0.6, 15); spray(2, n * 0.7, x, y + 0.1, 0.1, 2.6, up * 0.45, 0.19, WHITE, 0.5, 6); ring(x, 0.1, 1.9, 0.5); }

  // ── the empties: thrown over the shoulder, then a little fleet of them trailing the sledge ──
  const ET = 26, tail = []; for (let i = 0; i < ET; i++) tail.push({ on: false, kind: 'glogi', alt: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, fly: 0, spin: 0, side: 1, age: 0, wide: 1, ph: i * 1.7, level: 0 });
  const fleet = S => S.wave < 3 && S.mode !== 'end' ? 0 : Math.min(ET, 3 + Math.floor(S.drinks * 0.4)); let ep = 0;
  function empty(kind, alt, x, y, z, level = 0) {
    const e = tail[ep++ % ET], s = Math.random() < 0.5 ? -1 : 1; e.on = true; e.kind = kind; e.alt = alt; e.x = x; e.y = y; e.z = z; e.side = s; e.vx = s * rnd(6, 3.6); e.vy = rnd(4.6, 2.6); e.vz = rnd(3, 1.2); e.fly = 1; e.spin = rnd(12, 7) * s; e.age = 0; e.level = level; e.wide = rnd(2.3, 1.15);
  }
  const KINDS = ['glogi', 'beer', 'bubbly', 'shot', 'cocktail'];
  function seedFleet(S) { // the toast looks back up the river, so there has to be something on it
    const n = fleet(S); for (let i = 0; i < ET; i++) { const e = tail[i]; e.on = i < n; e.fly = 0; e.kind = KINDS[(i * 7 + S.wave) % Math.min(5, S.wave)]; e.alt = i % 2; e.side = i % 2 ? 1 : -1; e.wide = 1.3 + ((i * 0.618) % 1) * 3.6; e.x = J.x + e.side * e.wide; e.z = 2.2 + i * 0.55; e.age = -0.7; e.level = i % 4 === 3 ? 0.35 : 0; }
  }
  function drawFleet(S, dt) {
    const front = S.mode === 'toast' || S.mode === 'end', T = clock, n = fleet(S), room = 1 - clamp(big.fly * 1.6, 0, 1); let live = 0;
    for (const e of tail) {
      if (!e.on) continue; e.age += dt;
      if (e.fly) {
        e.vy -= 19 * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt; e.level = Math.max(0, e.level - dt * 1.4); if (e.level > 0.05 && Math.random() < dt * 30) puff(0, e.x, e.y + 0.4, e.z, rnd(1, -1), 1, rnd(1, -1), 0.09, 0, tint(e.kind, e.alt).col, 0.5, 12);
        const h = waterY(S, e.x, e.z); if (e.y < h && e.vy < 0) { e.fly = 0; ring(e.x, e.z, 1, 0.4); spray(0, 4, e.x, h + 0.1, e.z, 1.2, 3, 0.07, U.uFoam.value, 0.4, 14); }
      } else { // caught in the tow: they drop back slowly, and more slowly the more there are
        e.z += dt * (front ? 0.5 : lerp(3.4, 1.7, n / ET)); e.x += (J.x + e.side * (e.wide + e.z * 0.1) - e.x) * ease(front ? 0.2 : 1.6, dt); e.y = waterY(S, e.x, e.z);
      }
      if (++live > n || e.z > (front ? 19 : 6.2)) { if (e.z > (front ? 19 : 6.2) || !e.fly) { e.on = false; continue; } }
      const m = coarse[e.kind] || solids[e.kind], i = m.n; if (i >= m.cap) continue; m.n++; const L = tint(e.kind, e.alt), s = L.s * (front ? 0.86 : lerp(0.66, 0.42, clamp(e.z / 5, 0, 1))) * clamp(e.age * 8 + 0.4, 0, 1) * (front ? 1 : clamp((6.2 - e.z) * 1.6, 0, 1)) * (e.fly ? 1 : room);
      if (e.fly) putSolid(m, i, e.x, e.y, e.z, e.age * e.spin * 0.6, e.ph, e.age * e.spin, s, s, s, e.ph, e.level, 0, e.alt);
      else { const roll = 1.15 * e.side + Math.sin(T * 2.3 + e.ph) * 0.3; putSolid(m, i, e.x, e.y + 0.16 + Math.sin(T * 3 + e.ph) * 0.06, e.z, 0.25 + Math.sin(T * 1.9 + e.ph) * 0.15, e.ph * 2 + T * 0.4, roll, s, s, s, e.ph, e.level, 0, e.alt); putDec(S, 0, e.x, e.y, e.z, 0.72 * s, 0.7, 0, e.ph * 0.37 % 1, U.uFoam.value); }
    }
  }

  // ── the things, remembered by id so they can move and die properly ──
  const recs = [], pool = []; let front = 9, washT = 9, dn = 0, xn = 0;
  const tint = (kind, alt) => kind === 'shot' && alt ? look.lime : look[kind];
  const isGlass = k => k in DRINK;
  function stars(n, x, y, z, up = 4.5) { n = cap(n); for (let i = 0; i < n; i++) puff(14, x, y, z, rnd(3.2, -3.2), rnd(up * 1.2, up * 0.5), rnd(1, -1.5), rnd(0.2, 0.12), 0, GOLD, rnd(0.7, 0.45), 10); }
  function notes(n, x, y, z) { for (let i = 0; i < n; i++) puff(Math.random() < 0.5 ? 15 : 16, x, y, z, rnd(2, -2), rnd(4, 2.2), rnd(0.6, -0.8), rnd(0.24, 0.17), 0.05, WHITE, rnd(0.95, 0.65), 1.5); }
  function crumbs(n, x, y, z, c = BURNT) { spray(4, n, x, y, z, 4, 5.4, 0.17, c, 0.75, 16); spray(4, n * 0.5, x, y, z, 3, 6, 0.12, DARK, 0.75, 16); spray(4, n * 0.4, x, y, z, 3.4, 4.6, 0.07, ICING, 0.7, 15); }
  function burst(ev, r, x, y, z) {
    if (ev === 'sip' || ev === 'gulp') {
      const L = ev === 'gulp', c = tint(r ? r.kind : 'glogi', r && r.alt).col; J.tDrink = 0;
      puff(3, x, y, z, 0, 0, 1, 0.4, L ? 8.5 : 5, L ? GOLD : c, L ? 0.4 : 0.26, 0); if (L) { puff(3, x, y, z, 0, 0, 1, 0.3, 5, WHITE, 0.3, 0); puff(5, x, y, z, 0, 0, 0, 1.6, 4, GOLD, 0.24, 0); }
      spray(0, L ? 18 : 10, x, y, z, L ? 4.4 : 3.2, L ? 5.4 : 4.4, 0.105, c, 0.6, 14); stars(L ? 8 : 2, x, y, z, L ? 6 : 4.5); if (L) notes(3, x, y + 0.5, z); ring(x, z, L ? 2.6 : 1.5, 0.45);
    } else if (ev === 'water') { puff(3, x, y, z, 0, 0, 1, 0.4, 7, COOL, 0.5, 0); puff(3, x, y, z, 0, 0, 1, 0.2, 4, WHITE, 0.6, 0); spray(0, 22, x, y, z, 3.6, 6, 0.12, COOL, 0.8, 13); spray(18, 8, x, y + 0.4, z, 2, 2.6, 0.2, WHITE, 1.1, 1); ring(x, z, 3, 0.6); }
    else if (ev === 'boost') { spray(0, 14, x, y, z, 3.2, 6, 0.1, U.uFoam.value, 0.7, 14); stars(8, x, y + 0.5, z, 6); notes(3, x, y + 0.6, z); spray(2, 10, x, y + 0.2, z, 2.6, 3, 0.22, WHITE, 0.6, 6); ring(x, z, 2.4, 0.5); }
    else if (ev === 'crawler') { crumbs(20, x, y + 0.25, z); spray(2, 9, x, y + 0.1, z, 3.4, 1.8, 0.26, WHITE, 0.5, 3); stars(5, x, y + 0.5, z, 6); ring(x, z, 2.3, 0.45); }
    else { crumbs(14, x, y + 0.4, z, ev === 'dart' ? CORK : BURNT); if (ev === 'dart') spray(2, 8, x, y, z, 3, 3, 0.2, WHITE, 0.5, 6); }
  }
  function events(S) {
    for (const ev of S.events) {
      const lane = ev.lane ?? S.player.lane, dep = ev.depth ?? PLAYER_DEPTH; place(wp, lane, dep, 0); wp.y += heightAt(S.rows, lane, dep); const x = wp.x, y = wp.y, z = wp.z;
      switch (ev.type) {
        case 'jump': splash(x, y, 11, 4.6); break;
        case 'peakjump': // a plume as tall as they go
          for (let i = 0, m = cap(34); i < m; i++) { const r = rnd(0.6), an = rnd(TAU); puff(i % 3 ? 2 : 0, x + Math.cos(an) * r, y + 0.1, 0.25 + Math.sin(an) * r, Math.cos(an) * 1.3, rnd(13, 4), Math.sin(an) * 1.3, i % 3 ? rnd(0.34, 0.18) : 0.11, 0.12, i % 3 ? WHITE : U.uFoam.value, rnd(0.9, 0.5), 15); }
          stars(6, x, y + 0.6, z, 9); ring(x, 0.2, 3, 0.6); break;
        case 'land': splash(J.x, J.y, ev.big ? 26 : 16, ev.big ? 7 : 4.8); if (ev.big) { ring(J.x, 0, 4.2, 0.7); spray(18, 8, J.x, J.y + 0.3, 0, 3, 5, 0.18, WHITE, 1, 4); } break;
        case 'collect': case 'lit': cause(ev.kind || '', lane, dep, 'sip', ev.type === 'lit' ? 'gulp' : 'sip', x, y + 0.9, z); break;
        case 'water': cause('water', lane, dep, 'sip', 'water', x, y + 0.9, z); break;
        case 'boost': cause('boost', lane, dep, 'duck', 'boost', x, y + 0.3, z); break;
        case 'stomp': cause('crawler', lane, dep, 'splat', 'crawler', x, y, z); break;
        case 'miss': cause('', lane, dep, 'grey', '', x, y, z); break;
        case 'hurt': if (J.tHurt > 0.3) { // the tray goes up
          J.tHurt = 0; cause(ev.kind || '', lane, dep, 'smash', ev.kind || 'spike', x, y + 0.4, z); const hy = J.wy + 1.7;
          for (let i = 0, n = Math.min(3, ev.spilled || 0) + 1; i < n; i++) { const k = KINDS[(S.drinks + i) % Math.min(5, S.wave + 1)]; empty(k, i % 2, J.x, hy, 0.4, 1); spray(0, 7, J.x, hy, 0, 3.4, 5, 0.12, tint(k, i % 2).col, 0.8, 12); }
          spray(2, 12, J.x, J.wy + 0.6, 0, 3.6, 4.4, 0.24, WHITE, 0.8, 7); splash(J.x, J.y, 12); } break;
        case 'wash': washT = 0; front = PLAYER_DEPTH; ring(x, 0, 6, 0.7); ring(x, 0, 3.4, 0.5); spray(2, 16, x, y + 0.2, 0, 7, 3, 0.28, WHITE, 0.6, 9); spray(18, 14, x, y + 1, 0, 5, 7, 0.24, WHITE, 1.3, 5); paper(26, x, y + 1.4, 0, 0, 8, -2, 5, 1.6); break;
        case 'full': stars(12, J.x, J.wy + 1.8, 0, 8); paper(24, J.x, J.wy + 2, 0, 0, 7, -1, 4, 1.5); break;
        case 'wave': crackers(26, J.wy + 1, -3, 14); paper(40, J.x, J.wy + 2, -2, 0, 11, -6, 6, 2.8); notes(6, J.x, J.wy + 2, -1); break;
        case 'toast': seedFleet(S); break;
        case 'clink': { // the light goes off behind their heads, and nothing flies across their faces
          const ty = J.wy + 2.6; puff(10, J.x, ty, 1.6, 0, 0, 0, 2.2, 7, GOLD, 0.5, 0); puff(5, J.x, ty, 1.5, 0, 0, 0, 3.4, 5, GOLD, 0.4, 0); stars(12, J.x, ty + 0.6, 1.4, 8);
          for (let i = 0; i < 6; i++) puff(i % 2 ? 15 : 16, J.x + (i - 2.5) * 0.7, ty + 0.4, 1.3, (i - 2.5) * 1.2, rnd(5, 3), 0.4, 0.26, 0.05, WHITE, rnd(1.3, 0.9), 2); crackers(24, J.wy + 0.4, 2.6, 11); break; }
        case 'perfect': crackers(22, J.wy + 0.5, 0.5, 13); stars(16, J.x, J.wy + 2, 0, 9); break;
        case 'end': crackers(34, J.wy + 1, -2, 15); break;
        case 'near': spray(5, 3, J.x, J.wy + 1, 0, 2.2, 2, 0.16, WHITE, 0.35, 0); break;
        case 'start': J.tHurt = 9; for (const e of tail) e.on = false; splash(J.x, J.y, 14); paper(26, J.x, J.wy + 1.6, -1, 0, 8, -2, 4, 1.8); break;
      }
    }
  }
  // the thing an event is about: nearest of its kind, dying or not
  function cause(kind, lane, dep, how, fx, x, y, z) {
    let best = null, bd = 1.6; for (const r of recs) if (!r.how && (!r.seen || how === 'grey') && (kind ? r.kind === kind : look[r.kind]?.drink)) { const dd = Math.abs(r.lane - lane) + Math.abs(r.depth - dep) * 8; if (dd < bd) { bd = dd; best = r; } }
    if (best) { best.how = how; best.age = 0; x = best.pos.x; z = best.pos.z; y = best.pos.y + best.wy + (isGlass(best.kind) ? 0.9 + best.up * (best.up > 0.6 ? big.up : 1) : 0.2); best.x0 = x; best.y0 = y - 0.5; best.z0 = z; } if (fx) burst(fx, best, x, y, z);
  }

  function putSolid(m, i, x, y, z, rx, ry, rz, sx, sy, sz, ph, level = 1, slosh = 0, alt = 0) { M4.compose(wp.set(x, y, z), tq.setFromEuler(te.set(rx, ry, rz)), sc.set(sx, sy, sz)); m.setMatrixAt(i, M4); m.iP.setXYZW(i, ph, level, slosh, alt); }
  function putDec(S, type, x, y, z, size, al, age, seed, c, slope = true) {
    if (dn >= DCAP) return; let sx = 0, sz = 0; if (slope && z > -26) { const r = Math.min(size, 0.6); sx = (waterY(S, x + r, z) - waterY(S, x - r, z)) / (2 * r); sz = (waterY(S, x, z + r) - waterY(S, x, z - r)) / (2 * r); }
    const A = dec.at; A.iA.setXYZW(dn, x, y, z, size); A.iD.setXYZW(dn, type, al, age, seed); A.iS.setXY(dn, sx, sz); A.iC.setXYZ(dn, c.r, c.g, c.b); dn++;
  }
  function putPar(i, type, x, y, z, size, c, al, rot, age, seed, vx, vy, vz) { const A = par.at; A.iA.setXYZW(i, x, y, z, size); A.iC.setXYZW(i, c.r, c.g, c.b, al); A.iD.setXYZW(i, type, rot, age, seed); A.iV.setXYZ(i, vx, vy, vz); }
  const xs = new Float32Array(PX * 12); // billboards that belong to a thing, asked for while it is drawn
  function extra(type, x, y, z, size, c, al, rot = 0, tall = 0, seed = 0) { if (xn >= PX) return; const o = xn++ * 12; xs[o] = type; xs[o + 1] = x; xs[o + 2] = y; xs[o + 3] = z; xs[o + 4] = size; xs[o + 5] = c.r; xs[o + 6] = c.g; xs[o + 7] = c.b; xs[o + 8] = al; xs[o + 9] = rot; xs[o + 10] = tall; xs[o + 11] = seed; }

  const byDepth = (m, r) => m.depth - r.depth;
  function things(S, dt) {
    for (const r of recs) r.seen = false;
    for (const t of S.things) {
      let r = null; for (const k of recs) if (k.id === t.id && !k.dead) { r = k; break; }
      if (!r) { r = pool.pop() || { vel: new V3(), pos: new V3() }; r.id = t.id; r.kind = t.kind; r.lane = t.lane; r.age = 0; r.how = ''; r.dead = false; r.lit = t.lit ? 1 : 0; r.wy = heightAt(S.rows, t.lane, t.depth); r.grow = 0; r.vel.set(0, 0, 0); r.tossed = false; r.ph = t.phase || 0; r.alt = t.kind === 'shot' && t.id % 2 ? 1 : 0; r.tilt = 0; r.plop = false; recs.push(r); }
      r.seen = true; const was = r.lane; r.lane += (t.lane - r.lane) * ease(18, dt); r.vl = (r.lane - was) / Math.max(dt, 0.001); r.depth = t.depth; r.ph = t.phase ?? r.ph + dt * 6; r.want = t.lit ? 1 : 0; r.up = t.up || 0;
      place(wp, r.lane, r.depth); r.pos.copy(wp);
    }
  }

  function drawGlass(S, r, dt) {
    const T = clock, id = r.id, L = tint(r.kind, r.alt), m = r.pos.z < (q === 'low' ? -8 : -13) && r.lit < 0.3 && coarse[r.kind] || solids[r.kind], x = r.pos.x, z = r.pos.z, wy = r.pos.y + r.wy, seed = id * 0.37 % 1;
    if (m.n >= m.cap) return; const s0 = L.s * r.grow;
    if (r.how === 'sip') { // up to their faces, and down in one
      const D = 0.36, u = Math.min(1, r.age / D), k = sm(0, 1, u), side = id % 2 ? 1 : -1, tx = J.x + side * 0.85, ty = J.wy + 1.9, y = lerp(r.y0, ty, k) + Math.sin(u * PI) * 0.7, s = s0 * lerp(1.15, 0.5, k);
      putSolid(m, m.n++, lerp(r.x0, tx, k), y, lerp(r.z0, -0.35, k), lerp(0.3, 0.2, k), 0, -side * sm(0.25, 0.9, u) * 1.7, s, s, s, r.ph, 1 - sm(0.3, 0.95, u) * 1.05, 0, r.alt);
      if (u >= 1 && !r.done) { r.done = true; if (S.wave >= 3 && r.kind !== 'water' && big.fly < 0.1) empty(r.kind, r.alt, tx, ty, 0); else stars(2, tx, ty, -0.3, 4); } return;
    }
    const fade = r.how === 'fade' ? Math.max(0, 1 - r.age / 0.14) : 1, high = r.up > 0.6, hi = high ? r.up * big.up : r.up, far = clamp((-z - 4) / 40, 0, 1), near = clamp((3.6 - z) / 2, 0, 1);
    let s = s0 * fade * near * (1.06 + far * 0.95) * (1 + r.lit * ((S.wave > 2 ? 0.32 : 0.22) + 0.04 * Math.sin(T * 6))), y = wy + (high ? hi + 0.05 : hi * 0.8 - 0.06) + Math.sin(T * 2.6 + id) * 0.07, level = 1;
    const calm = r.kind === 'water' ? 0.45 : 1, wob = (Math.sin(T * 2.9 + id * 1.3) * 0.13 + Math.sin(T * 1.7 + id) * 0.06) * calm; r.tilt += (clamp(-r.vl * 0.18, -0.4, 0.4) + wob - r.tilt) * ease(9, dt);
    let rz = r.tilt, rx = 0.2 + Math.sin(T * 2.1 + id * 0.7) * 0.07 * calm + (high ? 0.12 : 0), ry = Math.sin(T * 0.9 + id) * 0.35 * calm;
    if (r.how === 'grey') { rz += Math.min(2.2, r.age * 7) * (id % 2 ? 1 : -1); y -= r.age * r.age * 5; level = Math.max(0, 1 - r.age * 2.4); if (y < wy - 0.5) { if (!r.plop) { r.plop = true; ring(x, z, 1.4, 0.5); spray(0, 6, x, wy + 0.1, z, 1.6, 4, 0.1, L.col, 0.5, 14); } return; } }
    putSolid(m, m.n++, x, y, z, rx, ry, rz, s, s, s, r.ph, level, -rz * 0.75 + Math.sin(T * 5.2 + id * 2) * 0.09 * calm, r.alt);
    putDec(S, r.lit > 0.5 && !high ? 2 : 0, x, wy, z, (high ? 0.4 : r.lit > 0.5 ? 1.5 : 0.78) * s0 * fade, high ? 0.45 : 0.85, 0, seed, r.lit > 0.5 ? GOLD : U.uFoam.value);
    if (r.how) return;
    const a = near * r.grow, mid = y + L.h * 0.45 * s; extra(10, x, mid, z - 0.35, (1.55 + far * 0.5) * s, r.kind === 'water' ? COOL : L.glow, (r.kind === 'water' ? 0.5 : 0.72) * a);
    const detail = q !== 'low' || z > -24;
    if (detail) {
      if (r.kind === 'glogi') extra(11, x, y + 0.86 * s, z - 0.05, 0.72 * s, WHITE, 0.55 * a, 0, 0, seed);
      else if (r.kind === 'shot' && !r.alt) extra(12, x, y + 0.66 * s, z, 0.62 * s, WHITE, a, 0, 0, seed);
      else if (r.kind === 'bubbly') { const u = (T * 1.4 + seed * 5) % 1; extra(5, x + Math.sin(id * 3 + Math.floor(T * 1.4 + seed * 5) * 2.4) * 0.3 * s, y + (1.2 + u * 0.7) * s, z + 0.35, 0.42 * s * Math.sin(u * PI), WHITE, a, T); }
    }
    if (r.lit > 0.05) { // a beam and a ring from far off, and a dark patch behind so it stands out of a crowd; all of it lets go before it gets to them
      const f2 = clamp(-z / 50, 0, 1), come = sm(-2.6, -9, z), k = r.lit * sm(-2.2, -6.5, z), R = ((L.h * 0.62 + 0.42) * L.s * (1.22 + f2 * 0.9) + Math.sin(T * 5) * 0.06) * (0.55 + 0.45 * come);
      extra(7, x, high ? y - 0.4 : wy, z - 0.2, 0.62 + f2 * 0.6 + S.woozy * 0.25, GOLD, 0.95 * k, 0, 8 + f2 * 6); if (S.wave > 2) extra(20, x, mid, z - 1.1, R * 1.02, NIGHT, 0.62 * k); extra(8, x, mid, z, R, GOLD, k, T * 0.7);
    }
  }

  function draw(S, dt) {
    for (const m of ALL) m.n = 0; dn = 0; xn = 0; const flow = S.speed, T = clock; recs.sort(byDepth);
    for (let i = recs.length - 1; i >= 0; i--) {
      const r = recs[i]; r.age += dt;
      if (!r.seen && !r.dead) { r.dead = true; if (!r.how) r.how = washT < 1.4 && r.kind in BAD ? 'toss' : 'fade'; if (r.how !== 'grey') r.age = 0; r.done = false; }
      const life = !r.how ? 1e9 : r.how === 'splat' ? 0.5 : r.how === 'duck' ? 0.7 : r.how === 'toss' ? 3 : r.how === 'grey' ? 1.2 : r.how === 'sip' ? 0.4 : 0.14;
      if (r.dead && (r.age > life || r.depth > 1.12)) { recs.splice(i, 1); pool.push(r); }
    }
    for (const r of recs) {
      if (r.dead && !r.tossed && r.how !== 'sip') { r.depth += flow * dt; place(r.pos, r.lane, r.depth); }
      if (r.how === 'smash') continue;
      const h = heightAt(S.rows, r.lane, r.depth); r.wy += (h - r.wy) * ease(25, dt); r.grow += (1 - r.grow) * ease(6, dt); r.lit += ((r.want || 0) - r.lit) * ease(8, dt);
      if (isGlass(r.kind)) { drawGlass(S, r, dt); continue; }
      const m = solids[r.kind]; if (!m || m.n >= m.cap) continue;
      const f = r.how === 'fade' ? Math.max(0, 1 - r.age / 0.14) : 1, g = r.grow * f, x = r.pos.x, z = r.pos.z, wy = r.pos.y + r.wy, ph = r.ph, seed = r.id * 0.37 % 1;
      // drawn larger the further off it is, true to size by the time it can touch you
      const far = clamp((-z - 4) / 40, 0, 1), bad = r.kind !== 'boost' && !r.how; if (!r.tossed) r.big = 1 + far * (bad ? 1.1 : 0.9);
      if (bad && far > 0.02) extra(9, x, wy + (r.kind === 'dart' ? 1.85 : 0.75) * r.big, z - 1.1, (1.1 + far * 0.2) * r.big * g, EMBER, 0.72 * clamp(far * 5 - 0.6, 0, 1) * f, 0.17);
      let rx = 0, ry = 0, rz = 0, sx = g * r.big, sy = sx, sz = sx, y = wy, px = x, pz = z, shadow = 1;
      if (r.how === 'toss') { // the wash throws it up as the roll goes by
        if (!r.tossed && r.depth > PLAYER_DEPTH + 0.02) { r.depth = 9; continue; }
        if (!r.tossed && front < r.depth) { r.tossed = true; r.age = 0; r.vel.set(rnd(5, -5), rnd(13, 8), rnd(-2, -9)); spray(2, 4, x, wy + 0.3, z, 3, 5, 0.3, WHITE, 0.5, 9); crumbs(6, x, wy + 0.4, z); }
        if (r.tossed) { r.vel.y -= 22 * dt; r.pos.addScaledVector(r.vel, dt); px = r.pos.x; y = r.pos.y + r.wy; pz = r.pos.z; rx = r.age * 9; rz = r.age * 7; shadow = 0; sx = sy = sz = clamp(1.5 - r.age * 1.1, 0, 1); }
      }
      if (r.kind === 'crawler') {
        const w = Math.sin(ph);
        if (r.how === 'splat') { const u = r.age / 0.5; rx = -PI / 2 + 0.12; sx *= 1.35 + u * 0.35; sy = sx; sz = 0.3 * (1 - u * u); y += 0.08; if (u > 0.8) { sx *= (1 - u) * 5; sy = sx; } }
        else { rz += w * 0.24; ry += Math.sin(ph * 0.5) * 0.28; rx += 0.1; y += Math.abs(Math.cos(ph)) * 0.12 - 0.02; px += w * 0.07; if (!r.how && z > -20 && Math.random() < dt * 5) puff(19, x + rnd(0.3, -0.3), wy + 1.5, z, 0, 1.4, 1, 0.16, 0.4, SMOKE, 0.7, -1); }
        if (shadow) putDec(S, 0, x, wy, z, 0.98 * g, 0.9, 0, seed, U.uFoam.value);
      } else if (r.kind === 'spike') { ry += Math.sin(T * 1.6 + r.id) * 0.32; rz += Math.sin(T * 2 + r.id) * 0.08; y += (0.84 + Math.sin(T * 2.1 + r.id) * 0.05) * r.big; if (shadow) putDec(S, 0, x, wy, z, 0.98 * g, 0.9, 0, seed, U.uFoam.value); if (!r.how && z > -22 && Math.random() < dt * 9) puff(2, x + rnd(0.4, -0.4), wy + 0.1, z + 0.2, rnd(2, -2), 3.4, 1, 0.13, 0, WHITE, 0.4, 13); }
      else if (r.kind === 'dart') {
        if (!r.tossed) { y += 1.85 + Math.sin(T * 6 + r.id) * 0.06; px += Math.sin(T * 4 + r.id) * 0.05; rx += 0.16 + Math.sin(T * 5 + r.id) * 0.12; ry += 0.62 * (r.id % 2 ? 1 : -1) + Math.sin(T * 3 + r.id) * 0.18; rz += Math.sin(T * 7 + r.id) * 0.3; }
        if (!r.how && z > -46) { r.foam = (r.foam || 0) + dt * (q === 'low' ? 14 : 34); while (r.foam > 1) { r.foam--; puff(Math.random() < 0.7 ? 2 : 0, px - Math.sin(ry) * 0.8 * r.big + rnd(0.12, -0.12), y + 0.1 + rnd(0.14, -0.14), z - 0.8 * r.big, -Math.sin(ry) * 2, rnd(1.2, -0.4), rnd(-1, -4), rnd(0.28, 0.13) * r.big, 0.25, WHITE, rnd(0.5, 0.28), 3); } }
        if (shadow) putDec(S, 3, x, wy, z, 0.85 * g, 0.95, 0, seed, HOT); sx *= 1.1; sy *= 1.1; sz *= 1.1;
      } else {
        rz += Math.sin(T * 3 + r.id) * 0.1; rx += Math.sin(T * 2.3 + r.id) * 0.08; ry += Math.sin(T * 1.1 + r.id) * 0.4; y += Math.sin(T * 3.4 + r.id) * 0.05 - 0.02; sx *= 1.12; sy *= 1.12; sz *= 1.12;
        if (r.how === 'duck') { ry += r.age * 26; y += Math.sin(Math.min(1, r.age / 0.7) * PI) * 1.3; const u = clamp((0.7 - r.age) / 0.2, 0, 1); sx *= u; sz *= u; sy *= u * (1 + Math.sin(r.age * 40) * 0.2); } else if (!r.how) extra(10, x, y + 0.86 * sy, z + 0.55, 0.5 * sx, HOT, 0.32 + 0.14 * Math.sin(T * 6));
        if (shadow) putDec(S, 0, x, wy, z, 0.98 * g, 0.9, 0, seed, U.uFoam.value);
      }
      putSolid(m, m.n++, px, y, pz, rx, ry, rz, sx, sy, sz, ph);
    }

    // the wash: a roll of snow going up the river
    washT += dt; if (washT < 1.5) {
      front = PLAYER_DEPTH - Math.pow(washT / 1.35, 1.5) * PLAYER_DEPTH; const z = zOf(front), bd = bendAt(z), u = washT / 1.35, s = Math.min(1.25, washT * 8 + 0.2) * (1 + u * 0.9) * clamp((1.5 - washT) * 6, 0, 1); let hh = 0; for (let l = 0; l < LANES; l += 2) hh = Math.max(hh, heightAt(S.rows, l, front));
      crest.count = 1; crest.visible = true; putSolid(crest, 0, bd.x, bd.y + hh * 0.6, z, 0, 0, Math.sin(T * 20) * 0.01, 1, s, s, 0); crest.instanceMatrix.needsUpdate = crest.iP.needsUpdate = true;
      for (let i = cap(6); i--;) { const k = Math.random(); puff(k > 0.35 ? 2 : k > 0.15 ? 18 : 13, bd.x + rnd(6, -6), bd.y + hh + 1.2 * s, z, rnd(2, -2), rnd(8, 3), rnd(3, 0), k > 0.15 ? rnd(0.3, 0.12) * (1 + u) : 0.18, 0, k > 0.15 ? WHITE : PAPER[(Math.random() * 8) | 0], 0.7, 12); }
    } else { crest.count = 0; crest.visible = false; front = 9; }

    // the big one: it grows as it comes, and breaks under the sledge
    if (big.wall < 0) {
      const z = big.wall, bd = bendAt(z), fall = clamp((z + 7) / 7, 0, 1), s = (1.05 + 0.4 * clamp((z + 60) / 45, 0, 1)) * (1 - 0.8 * fall * fall);
      wall.count = 1; wall.visible = true; putSolid(wall, 0, bd.x, bd.y + Math.sin(T * 7) * 0.12, z, 0, 0, Math.sin(T * 5) * 0.012, 1.12, s, 1.15, 0); wall.instanceMatrix.needsUpdate = wall.iP.needsUpdate = true;
      for (let i = cap(4); i--;) { const k = Math.random(); puff(k > 0.45 ? 2 : k > 0.2 ? 18 : 13, bd.x + rnd(11, -11), bd.y + 7.6 * s, z + 4, rnd(1, -1), rnd(5, 1), rnd(7, 2), k > 0.2 ? rnd(0.6, 0.22) : 0.2, 0, k > 0.2 ? WHITE : PAPER[(Math.random() * 8) | 0], 1, 10); }
      J.wall = true;
    } else { wall.count = 0; wall.visible = false; if (J.wall) { J.wall = false; for (let i = cap(50); i--;) puff(i % 5 === 4 ? 18 : i % 3 ? 2 : 0, J.x + rnd(6, -6), J.y + rnd(1), rnd(0, -3), rnd(3, -3), rnd(15, 4), rnd(-2, -9), rnd(0.6, 0.18), 0, WHITE, rnd(1.2, 0.6), 14); } }

    drawFleet(S, dt);
    for (const m of ALL) { m.count = m.n; m.visible = m.n > 0; if (m.n) { m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, m.n * 16); m.iP.clearUpdateRanges(); m.iP.addUpdateRange(0, m.n * 4); m.instanceMatrix.needsUpdate = m.iP.needsUpdate = true; } }
    // the sledge's own shadow
    const upH = Math.max(0, J.wy - J.y); putDec(S, upH > 0.25 ? 3 : 0, J.x, J.y, 0.05, upH > 0.25 ? 0.95 + upH * 0.08 : 1.3, 0.85, 0, 0.3, U.uFoam.value);
    for (let i = 0; i < RINGS; i++) { const o = i * 8; if (rg[o + 3] <= 0) continue; rg[o + 3] -= dt; rg[o + 1] += flow * K * dt * 0.6; const u = 1 - Math.max(0, rg[o + 3]) / rg[o + 4], s = rg[o + 2] * (1 - (1 - u) * (1 - u)); putDec(S, 1, rg[o], waterY(S, rg[o], rg[o + 1]), rg[o + 1], 0.2 + s, 1 - u * u, u, rg[o + 6], U.uFoam.value); }
    send(dec, dn);
  }

  function particles(S, dt) {
    const low = q === 'low' ? 0.5 : 1;
    // snow off the runners, more off the one being leant on, and streaks when the river runs fast
    if (S.player.onGround) {
      J.spray += dt * (12 + S.speed * 50 + Math.abs(J.lean) * 60) * low;
      while (J.spray > 1) { J.spray--; const side = Math.abs(J.lean) > 0.25 ? Math.sign(J.lean) : Math.random() < 0.5 ? -1 : 1, hard = Math.abs(J.lean); puff(Math.random() < 0.6 ? 2 : 0, J.x + side * 0.55, J.y + 0.05, rnd(1.2, 0.3), side * rnd(2, 0.8) * (0.5 + hard), rnd(2.8, 1.2) * (0.6 + hard * 1.1), rnd(4.5, 2), rnd(0.18, 0.08) * (0.8 + hard * 0.6), 0.1, WHITE, rnd(0.5, 0.28), 11); }
    }
    const fast = clamp((S.speed - 0.17) / 0.16, 0, 1); if (S.mode === 'play') J.streak += dt * (3 + fast * 26) * low;
    while (J.streak > 1) { J.streak--; const s = Math.random() < 0.5 ? -1 : 1; puff(6, s * rnd(8.5, 3.2), rnd(3.4, 0.5), rnd(-14, -26), 0, 0, 24 + fast * 26, 0.018 + fast * 0.014, 0, U.uFoam.value, 0.8, 0); }
    if (big.fly > 0.2 && S.mode === 'play') { J.rush += dt * 60 * low; while (J.rush > 1) { J.rush--; const an = rnd(TAU), R = rnd(9, 3.4); puff(6, J.x + Math.cos(an) * R * 1.3, J.wy + 0.8 + Math.sin(an) * R * 0.8, rnd(-18, -34), 0, 0, 62, 0.035, 0, U.uFoam.value, 0.65, 0); } }
    // paper coming down on the last round and all through the end
    const raining = S.mode === 'end' ? 62 : S.mode === 'play' && S.wave === 6 ? 14 : 0;
    if (raining) { J.rain += dt * raining * low; while (J.rain > 1) { J.rain--; const k = Math.random(), end = S.mode === 'end'; puff(k < 0.7 ? 13 : k < 0.82 ? 17 : k < 0.92 ? 14 : 15 + (Math.random() * 2 | 0), J.x + rnd(9, -9), J.wy + (end ? rnd(9, 3) : rnd(9, 6)), end ? rnd(12, 1.1) : rnd(-4, -20), rnd(1, -1), -1, end ? 0 : rnd(6, 2), k < 0.7 ? 0.17 : k < 0.82 ? 0.45 : 0.23, 0, k >= 0.82 && k < 0.92 ? GOLD : PAPER[(Math.random() * 8) | 0], 3, 2.4); } }
    for (let i = 0; i < pn; i++) {
      const o = i * S_; pd[o + 14] -= dt;
      if (pd[o + 14] <= 0) { pn--; if (i < pn) pd.copyWithin(o, pn * S_, pn * S_ + S_); i--; continue; }
      const ty = pd[o + 11], leaf = ty > 12.5 && ty < 18.5, dr = 1 - (leaf ? 2.2 : 1.2) * dt; pd[o + 4] -= pd[o + 16] * dt; if (ty !== 6) { pd[o + 3] *= dr; pd[o + 5] *= dr; } if (leaf) { pd[o + 4] *= dr; pd[o + 3] += Math.sin(clock * 6 + i) * 3 * dt; }
      pd[o] += pd[o + 3] * dt; pd[o + 1] += pd[o + 4] * dt; pd[o + 2] += pd[o + 5] * dt; pd[o + 6] += pd[o + 7] * dt; pd[o + 12] += pd[o + 13] * dt * (leaf || ty === 5 || ty === 4 ? 1 : 0.15);
    }
    // the toast looks at their faces: no snow in front of them
    if (S.mode === 'toast' || S.mode === 'end') for (let i = 0; i < pn; i++) { const o = i * S_, t = pd[o + 11]; if ((t === 2 || t === 18) && pd[o + 2] < 0.9) pd[o + 14] = Math.min(pd[o + 14], pd[o + 15] * 0.12); }
    for (let i = 0; i < pn; i++) { const o = i * S_, u = 1 - pd[o + 14] / pd[o + 15], ty = pd[o + 11], solid = ty === 0 || ty === 2 || ty === 4 || (ty > 12.5 && ty < 18.5), fade = ty === 3 ? 1 - u : u > 0.7 ? (1 - u) / 0.3 : 1, sh = solid ? 0.25 + 0.75 * fade : 1; col.setRGB(pd[o + 8], pd[o + 9], pd[o + 10]); putPar(i, ty, pd[o], pd[o + 1], pd[o + 2], pd[o + 6] * sh * Math.min(1, u * 9 + 0.4), col, solid ? 1 : fade, ty < 3 ? 0 : pd[o + 12], u, (pd[o + 13] * 0.618 + 5) % 1, pd[o + 3] * 0.05, pd[o + 4] * 0.05, pd[o + 5] * 0.05); }
    for (let k = 0; k < xn; k++) { const o = k * 12; col.setRGB(xs[o + 5], xs[o + 6], xs[o + 7]); putPar(pn + k, xs[o], xs[o + 1], xs[o + 2], xs[o + 3], xs[o + 4], col, xs[o + 8], xs[o + 9], 0, xs[o + 11], 0, xs[o + 10], 0); }
    send(par, pn + xn);
  }

  function update(S) {
    const dt = clamp(S.dt || 0, 0, 0.05); clock += dt; U.uT.value = clock; if (S.quality && S.quality !== q) q = S.quality;
    sledge(S, dt); things(S, dt); events(S); stepWake(S, dt); draw(S, dt); particles(S, dt);
  }
  return { update, group, setQuality(v) { q = v; }, dispose() { scene.remove(group); for (const t of trash) t.dispose(); }, debug: { J, crest, wall, coarse, tail, solids, puff, get counts() { return { particles: pn, extras: xn, marks: dn, tris: ALL.concat(crest, wall).reduce((a, m) => a + m.count * m.geometry.index.count / 3, 0) }; } } };
}
