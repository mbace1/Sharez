// oldmother.js — what makes the last one herself. The others are young. She has a crest
// of broken plates, two tusks gone and one jaw snapped short, scars that healed pale,
// and in her back everything anybody ever tried: harpoons, a cart wheel, a telegraph
// pole. A cactus has had time to take root there.
//
// The body pieces are made straight (head at 0, tail down -y, her back toward -z) and
// bent with the rest of her in worm.js; the head pieces ride on the head and the jaws.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/three/examples/jsm/utils/BufferGeometryUtils.js';

const R = [1.13, 1.17, 1.24, 1.29, 1.32, 1.34, 1.33, 1.30, 1.25, 1.18, 1.10, 1.05, 1.02, 0.99, 0.95, 0.90, 0.85, 0.79, 0.73, 0.66, 0.57, 0.48, 0.38, 0.28, 0.15], thick = (y) => { const k = Math.min(23.9, Math.max(0, -y)), i = Math.floor(k); return R[i] + (R[i + 1] - R[i]) * (k - i); };
const HORN = [0.085, 0.070, 0.066], BONE = [0.50, 0.42, 0.31], RAW = [0.66, 0.58, 0.44], WOOD = [0.20, 0.135, 0.085], IRON = [0.060, 0.055, 0.058], RUST = [0.20, 0.070, 0.030], ROPE = [0.30, 0.23, 0.14], GREEN = [0.055, 0.115, 0.050], PAINT = [0.62, 0.075, 0.045];
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const mixc = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

/** one piece: flat faces, its own colour, already where it goes. paint(x, y, z) → colour, asked before it is moved */
function piece(g, m, paint) {
  g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position, n = p.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i += 3) { const q = typeof paint === 'function' ? paint((p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3) : paint, s = 0.86 + 0.28 * rnd(); for (let k = 0; k < 3; k++) c.set([q[0] * s, q[1] * s, q[2] * s], (i + k) * 3); }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', p.clone()); o.applyMatrix4(m); o.computeVertexNormals(); o.setAttribute('color', new THREE.BufferAttribute(c, 3)); return o;
}
/** a plate of horn h tall, w long, standing on y = 0 and leaning back; cut = where it broke off */
function fin(h, w, d, lean, cut = 1) {
  const g = new THREE.CylinderGeometry(0.001, 1, 1, 6, 4, true); g.translate(0, 0.5, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { let t = p.getY(i); const a = Math.atan2(p.getX(i), p.getZ(i)), jag = 0.10 * Math.sin(a * 3 + h * 9) + 0.06 * Math.sin(a * 7 + w * 11); const top = Math.min(t, cut < 1 ? cut + jag : 1), k = (1 - top) ** 0.62; t = top; const cap = cut < 1 && p.getY(i) > 0.99 ? 0 : 1; p.setXYZ(i, Math.sin(a) * d * k * cap, t * h, Math.cos(a) * w * k * cap - lean * h * t * t); }
  return g;
}
const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3();
/** standing on her side at y, round by a from the middle of her back; its own z runs toward her head */
function on(y, a, { sink = 0.12, tilt = 0, turn = 0, lean = 0 } = {}) { Y.set(Math.sin(a), 0, -Math.cos(a)); Z.set(0, 1, 0); X.crossVectors(Y, Z); const r = thick(y) - sink; return new THREE.Matrix4().makeBasis(X, Y, Z).setPosition(Y.x * r, y, Y.z * r).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(tilt, turn, lean, 'YXZ'))); }
const M = (x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z), by = (m, n) => m.clone().multiply(n);
const rod = (r, l, n = 5, r2 = r) => new THREE.CylinderGeometry(r2, r, l, n).translate(0, l / 2, 0), box = (x, y, z) => new THREE.BoxGeometry(x, y, z);

function harpoon(out, m, l, rope) {
  out.push(piece(rod(0.040, l), m, WOOD), piece(rod(0.055, 0.34, 5, 0.045), m, IRON), piece(rod(0.052, 0.07), by(m, M(0, l - 0.1, 0)), RUST)); if (!rope) return;
  let x = 0, y = l - 0.12, z = 0; for (let i = 0; i < 6; i++) { const L = 0.34, a = 1.9 + i * 0.16, b = 0.5 + 0.25 * Math.sin(i * 1.7 + l * 9); out.push(piece(new THREE.CylinderGeometry(0.022, 0.022, L + 0.03, 3, 1, true).translate(0, L / 2, 0), by(m, M(x, y, z, 0, b, a)), ROPE)); const v = new THREE.Vector3(0, L, 0).applyEuler(new THREE.Euler(0, b, a)); x += v.x; y += v.y; z += v.z; }
}
function wheel(out, m, r) { out.push(piece(new THREE.TorusGeometry(r, 0.050, 4, 13, 5.5), m, (x, y, z) => (Math.hypot(x, y) > r + 0.02 ? RUST : WOOD)), piece(new THREE.CylinderGeometry(0.09, 0.09, 0.20, 7).rotateX(Math.PI / 2), m, IRON)); for (let i = 0; i < 7; i++) if (i !== 2 && i !== 6) out.push(piece(rod(0.024, r, 4), by(m, M(0, 0, 0, 0, 0, i * 0.8976)), WOOD)); }
function cactus(out, m) { const c = (r, l) => new THREE.CapsuleGeometry(r, l, 2, 7).translate(0, l / 2, 0), g = (x, y, z) => mixc(GREEN, [0.12, 0.19, 0.08], 0.5 + 0.5 * Math.sin(Math.atan2(x, z) * 7)); out.push(piece(c(0.13, 0.85), m, g), piece(c(0.075, 0.22).rotateZ(1.45), by(m, M(-0.06, 0.42, 0)), g), piece(c(0.075, 0.34), by(m, M(-0.33, 0.44, 0)), g), piece(c(0.07, 0.16).rotateZ(-1.45), by(m, M(0.06, 0.58, 0)), g), piece(c(0.07, 0.22), by(m, M(0.27, 0.60, 0)), g), piece(new THREE.IcosahedronGeometry(0.06, 0), by(m, M(0, 1.02, 0)), PAINT)); }

let made = null;
/** what goes on the body, one list of geometries to be merged with the hide */
export function oldBody() {
  if (made) return made; seed = 7; const out = [], horn = (h) => (x, y) => mixc(HORN, BONE, Math.min(1, Math.max(0, y / h - 0.12)) ** 1.7);
  // the crest: two rows, out of step, and the tallest are over the shoulders. [how far back, side, height, where it broke]
  for (let [y, a, h, cut] of [[-1.0, 0.24, 0.62, 1], [-1.9, -0.25, 0.92, 1], [-2.9, 0.26, 1.30, 0.55], [-3.9, -0.24, 1.42, 1], [-5.0, 0.25, 1.48, 1], [-6.1, -0.27, 1.40, 0.42], [-7.1, 0.24, 1.32, 1], [-8.2, -0.24, 1.18, 1], [-9.2, 0.25, 1.06, 0.60], [-10.3, -0.24, 0.96, 1], [-11.4, 0.23, 0.86, 1], [-12.6, -0.22, 0.74, 0.5], [-13.8, 0.2, 0.66, 1], [-15.2, -0.2, 0.56, 1], [-16.8, 0.18, 0.44, 1]]) {
    h *= 1.3; const m = on(y, a, { lean: -a * 0.5, sink: 0.16 }); out.push(piece(fin(h, 0.62 + 0.16 * h, 0.17, 0.62, cut), m, cut < 1 ? (x, t) => (t > (cut - 0.13) * h ? RAW : horn(h)(x, t)) : horn(h)));
    out.push(piece(fin(h * 0.40, 0.42, 0.13, 0.5), on(y - 0.45, a + Math.sign(a) * 0.52, { lean: -a, sink: 0.10 }), horn(h * 0.5)));
  }
  // barnacles: stone that has grown on, in patches
  for (let i = 0; i < 36; i++) { const y = -1.2 - 9.5 * rnd(), a = (rnd() < 0.5 ? 1 : -1) * (0.75 + 1.1 * rnd()), r = 0.07 + 0.13 * rnd() * rnd(); out.push(piece(new THREE.CylinderGeometry(r * 0.55, r, r * 1.1, 5), on(y, a, { sink: 0.02, tilt: rnd() * 0.4 }), mixc([0.13, 0.11, 0.10], [0.30, 0.25, 0.20], rnd()))); }
  // and everything that did not work
  harpoon(out, on(-1.6, 0.95, { tilt: -0.75, lean: 0.10 }), 1.55, true); harpoon(out, on(-2.7, -1.05, { tilt: -0.9, lean: -0.2 }), 1.35, true); harpoon(out, on(-3.3, -0.80, { tilt: -0.5, lean: 0.25 }), 1.75, false); harpoon(out, on(-4.7, 1.15, { tilt: -0.85, lean: -0.1 }), 1.4, true); harpoon(out, on(-6.6, -1.0, { tilt: -0.7 }), 1.5, false);
  wheel(out, on(-3.4, 1.18, { tilt: -1.15, turn: 0.5, sink: -0.10 }), 0.52); wheel(out, on(-7.6, -1.2, { tilt: -1.3, sink: -0.08 }), 0.40);
  { const m = on(-5.6, -0.72, { tilt: -0.62, lean: -0.22 }); out.push(piece(rod(0.075, 2.5, 6, 0.06), m, WOOD), piece(box(1.05, 0.085, 0.07), by(m, M(0, 2.12, 0.06, 0, 0, 0.12)), WOOD), piece(box(0.72, 0.075, 0.06), by(m, M(0.05, 1.78, 0.06, 0, 0, -0.10)), WOOD)); for (const x of [-0.42, -0.2, 0.22, 0.44]) out.push(piece(rod(0.035, 0.11, 5), by(m, M(x, 2.16 + x * 0.12, 0.06)), [0.10, 0.30, 0.28])); }
  { const m = on(-2.3, 1.30, { tilt: -1.0, lean: 0.5, sink: 0.05 }); out.push(piece(rod(0.035, 0.85, 4), m, WOOD), piece(box(0.62, 0.34, 0.03), by(m, M(0, 0.80, 0.03, 0, 0, 0.35)), (x, y) => (Math.abs(y) < 0.05 && Math.abs(x) < 0.24 ? PAINT : [0.52, 0.44, 0.33]))); }
  { const m = on(-4.5, -0.50, { tilt: -0.10, sink: 0.04 }); m.scale(new THREE.Vector3(1.45, 1.45, 1.45)); cactus(out, m); }
  for (const g of out) g.deleteAttribute('uv'); return (made = out);
}

/** her head: the tusks she has left, the crowns of her jaws, and one of the jaws snapped short */
export function oldHead(models, mat, head, jaws) {
  seed = 11; const out = [], T = [], shadow = (g, to) => { const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; to.add(m); T.push(g); return m; };
  head.traverse((o) => { if (o.name === 'tusks') o.visible = false; });
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + 0.52, gone = i === 1 || i === 4, l = gone ? 0.85 : 1.9 + 0.35 * (i % 3), g = fin(l, 0.21, 0.21, 0, gone ? 0.42 : 1), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const t = p.getY(k) / l; p.setZ(k, p.getZ(k) + 0.95 * t * (1 - t) * l * 0.55); }     // they bow out and come in again at the point
    const o = new THREE.Vector3(Math.sin(a), 0, Math.cos(a)), up = new THREE.Vector3(0, 1, 0), m = new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(up, o), up, o).setPosition(o.x * 1.20, -0.30, o.z * 1.20).multiply(M(0, 0, 0, 0.40)); out.push(piece(g, m, (x, y) => (gone && y > l * 0.30 ? RAW : mixc([0.16, 0.115, 0.080], [0.62, 0.52, 0.37], Math.min(1, y / l * 1.25))))); }
  for (let i = 0; i < 20; i++) { const a = rnd() * 6.283, r = 0.07 + 0.10 * rnd(); out.push(piece(new THREE.CylinderGeometry(r * 0.5, r, r * 1.2, 5).rotateX(Math.PI / 2), new THREE.Matrix4().makeRotationY(a).multiply(M(0, -0.45 + 0.7 * rnd(), 1.36)), mixc([0.13, 0.11, 0.10], [0.30, 0.25, 0.20], rnd()))); }
  shadow(mergeGeometries(out), head);
  jaws.forEach((j, i) => {
    const o = j.position.clone().setY(0).normalize(), side = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), o), v = new THREE.Vector3(), SNAP = i === 1 ? 1.95 : 9, bits = []; let shell = null;
    for (const m of j.children) { const was = m.geometry, c = was.attributes.color, g = was.clone(), p = g.attributes.position, tint = m.material.color, col = new Float32Array(p.count * 3), fang = m.name.startsWith('fangs');
      for (let k = 0; k < p.count; k++) { const y = p.getY(k), r = tint.r * (c ? c.getX(k) : 1), gr = tint.g * (c ? c.getY(k) : 1), b = tint.b * (c ? c.getZ(k) : 1), meat = g.attributes.mw.getX(k) > 0.5; const l = (r + gr + b) / 3, q = fang ? [r * 0.90, gr * 0.84, b * 0.76] : meat ? [0.62, 0.85, 1.15] : mixc([r, gr, b], mixc([0.115, 0.095, 0.090], [0.42, 0.35, 0.27], Math.min(1, Math.max(0, y / 2.7)) ** 2), 0.85); if (SNAP < 5) { v.fromBufferAttribute(p, k); const e = SNAP + 0.16 * Math.sin(v.dot(side) * 11) + 0.09 * Math.sin(v.dot(side) * 23); if (y > e) { if (!fang) { p.setY(k, e); q[0] = RAW[0]; q[1] = RAW[1]; q[2] = RAW[2]; } } } col.set(q, k * 3); }
      if (SNAP < 5 && fang && g.index) { const I = [], ix = g.index; for (let k = 0; k < ix.count; k += 3) if (Math.max(p.getY(ix.getX(k)), p.getY(ix.getX(k + 1)), p.getY(ix.getX(k + 2))) < SNAP - 0.05) I.push(ix.getX(k), ix.getX(k + 1), ix.getX(k + 2)); g.setIndex(I); }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3)); if (SNAP < 5) g.computeVertexNormals(); m.geometry = g; T.push(g); if (!fang) shell = was; }
    // a crown of spikes up the outside of each: where the shell is, asked of the shell
    const edge = (y) => { let best = -9; const p = shell.attributes.position; for (let k = 0; k < p.count; k++) { v.fromBufferAttribute(p, k); if (Math.abs(v.y - y) < 0.30 && Math.abs(v.dot(side)) < 0.34) best = Math.max(best, v.dot(o)); } return best; };
    for (const [y, w, h, cut] of [[0.35, -0.55, 0.42, 1], [0.35, 0.55, 0.46, 1], [0.62, 0, 0.72, i === 2 ? 0.5 : 1], [1.12, -0.34, 0.40, 1], [1.12, 0.34, 0.36, 0.6], [1.42, 0, 0.62, i === 0 ? 0.55 : 1], [2.02, 0, 0.44, 1]]) { if (y > SNAP - 0.25) continue; const e = edge(y) - 0.10 - Math.abs(w) * 0.12, B = new THREE.Matrix4().makeBasis(side, o, new THREE.Vector3(0, -1, 0).negate()); B.setPosition(o.x * e + side.x * w, y, o.z * e + side.z * w); bits.push(piece(fin(h, 0.24, 0.15, 0.75, cut), B, (x, t) => (cut < 1 && t > (cut - 0.13) * h ? RAW : mixc(HORN, BONE, Math.min(1, t / h) ** 1.4)))); }
    if (i === 2) { const e = edge(1.3); harpoon(bits, new THREE.Matrix4().makeBasis(side, o, new THREE.Vector3(0, 1, 0)).setPosition(o.x * e + side.x * 0.3, 1.25, o.z * e + side.z * 0.3).multiply(M(0, -0.12, 0, -0.8, 0, -0.25)), 1.5, true); }
    for (const g of bits) g.deleteAttribute('uv'); shadow(mergeGeometries(bits), j);
  });
  return () => { for (const g of T) g.dispose(); };
}

// healed scars, pale and proud of the hide: [how far back, round from the back, length, slant]. And a low sun behind her burns along every edge
const CUTS = [[-2.2, 0.75, 1.9, 0.55], [-2.35, 0.98, 2.1, 0.52], [-2.6, 1.22, 1.7, 0.58], [-4.6, -0.95, 2.4, -0.35], [-3.2, -1.45, 1.3, 1.15], [-6.4, 1.25, 1.9, -0.7], [-7.9, -0.9, 1.6, 0.4], [-1.2, -0.95, 1.0, -0.9]];
export const F_OLD = /* glsl */`{ diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.45))) * vec3(1.10, 0.98, 0.94) + 0.012, 0.62); float an_ = atan(vO.x, -vO.z), cut = 0.0, rag = texture2D(tGrain, vec2(an_ * 0.20, vO.y * 0.06)).r - 0.5; vec4 K[${CUTS.length}]; ${CUTS.map((c, i) => `K[${i}] = vec4(${c.map((n) => n.toFixed(3)).join(', ')});`).join(' ')}
  for (int i = 0; i < ${CUTS.length}; i++) { vec2 q = vec2((an_ - K[i].y) * 1.25, vO.y - K[i].x); float s = sin(K[i].w), c = cos(K[i].w); q = vec2(q.x * c - q.y * s, q.x * s + q.y * c); q.x += 0.10 * sin(q.y * 2.6 + float(i)) + rag * 0.16; float e = 1.0 - q.y * q.y / (K[i].z * K[i].z * 0.25); if (e > 0.0) { float w = 0.115 * sqrt(e), st = i == 3 || i == 6 ? smoothstep(0.035, 0.0, abs(fract(q.y * 2.2) - 0.5) * 0.45) * smoothstep(0.24, 0.19, abs(q.x)) * step(0.15, e) : 0.0; cut = max(cut, max(smoothstep(w, w * 0.35, abs(q.x)), st * 0.75)); diffuseColor.rgb *= 1.0 - 0.55 * smoothstep(0.10, 0.0, abs(abs(q.x) - w * 1.35)) * e; } }
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.50, 0.30, 0.25) * (0.8 + 0.6 * (rag + 0.5)), cut * 0.88); }`;
export const F_OLDHEAD = /* glsl */`{ float meat = step(diffuseColor.g * 3.0, diffuseColor.r), a = texture2D(tGrain, vec2((vO.x + vO.z * 0.7) * 0.34, vO.y * 0.045 + 0.1)).r, b = texture2D(tGrain, vec2((vO.x - vO.z) * 0.9 + vO.y * 0.22, vO.y * 0.12 + 0.4)).g; diffuseColor.rgb *= 0.62 + 0.72 * a; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.46, 0.38, 0.29), (1.0 - meat) * 0.35 * smoothstep(0.64, 0.74, b)); }`;
export const F_RIM = /* glsl */`{ vec3 v_ = normalize(vW - cameraPosition), n_ = normalize(vWN); float to = max(dot(v_, uSunDir), 0.0); totalEmissiveRadiance += uSunCol * (0.10 + diffuseColor.rgb) * 1.9 * pow(1.0 - abs(dot(n_, v_)), 3.0) * (0.15 + 0.85 * to * to) * smoothstep(-0.55, 0.35, dot(n_, uSunDir)); }`;
