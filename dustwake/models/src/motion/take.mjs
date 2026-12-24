// take.mjs: reads a recording and puts it on the drifter's bones.
//   take('cmu:127_06', a, b)   seconds a..b of a motion capture (.bvh in $CMU/data)
//   take('ual:Sprint_Loop')    a clip of the CC0 animation library ($UAL)
// gives { n, fps, Q: [bone][frame] rotation in the world, H: [frame] the hips' place }, in metres,
// scaled to his legs. Nothing is turned or looped yet: see bake.mjs.
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from '../../../vendor/three/build/three.module.min.js';
import { BONES } from './body.mjs';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();
export const FPS = 60, IX = Object.fromEntries(BONES.map((b, i) => [b[0], i])), REST = BONES.map((b) => V(b[2], b[3], b[4])), PARENT = BONES.map((b) => (b[1] ? IX[b[1]] : -1));
const LEG = REST[IX.legL].distanceTo(REST[IX.shinL]) + REST[IX.shinL].distanceTo(REST[IX.footL]);
// the joint a bone points at, for lining the two skeletons up at rest
const TO = { claL: 'armL', armL: 'foreL', foreL: 'handL', claR: 'armR', armR: 'foreR', foreR: 'handR', legL: 'shinL', shinL: 'footL', footL: 'toeL', legR: 'shinR', shinR: 'footR', footR: 'toeR' };
const CMU = { hips: 'Hips', spine: 'Spine', chest: 'Spine1', neck: 'Neck1', head: 'Head', claL: 'LeftShoulder', armL: 'LeftArm', foreL: 'LeftForeArm', handL: 'LeftHand', legL: 'LeftUpLeg', shinL: 'LeftLeg', footL: 'LeftFoot', toeL: 'LeftToeBase' };
const UAL = { hips: 'DEF-hips', spine: 'DEF-spine.002', chest: 'DEF-spine.003', neck: 'DEF-neck', head: 'DEF-head', claL: 'DEF-shoulder.L', armL: 'DEF-upper_arm.L', foreL: 'DEF-forearm.L', handL: 'DEF-hand.L', legL: 'DEF-thigh.L', shinL: 'DEF-shin.L', footL: 'DEF-foot.L', toeL: 'DEF-toe.L' };
const other = (m, a, b) => { for (const k of Object.keys(m)) if (k.endsWith('L')) m[k.slice(0, -1) + 'R'] = m[k].replace(a, b); }; other(CMU, 'Left', 'Right'); other(UAL, '.L', '.R');

function bvh(name) {
  const root = process.env.CMU, f = path.join(root, 'data', name.split('_')[0].padStart(3, '0'), name + '.bvh'), [h, m] = fs.readFileSync(f, 'latin1').split('MOTION'), J = [], st = []; let cur = null, k = 0;
  for (const ln of h.split('\n')) { const w = ln.trim().split(/\s+/); if (w[0] === 'ROOT' || w[0] === 'JOINT') { cur = { n: w[1], p: st.at(-1) || null }; J.push(cur); } else if (w[0] === 'End') cur = { n: '_', p: st.at(-1), end: true }; else if (w[0] === '{') st.push(cur); else if (w[0] === '}') st.pop(); else if (w[0] === 'OFFSET') cur.o = V(+w[1], +w[2], +w[3]); else if (w[0] === 'CHANNELS') { cur.c = w.slice(2); cur.k = k; k += cur.c.length; } }
  const L = m.trim().split('\n'), dt = +L[1].split(/\s+/).pop(), D = L.slice(2).filter((l) => l.trim()).map((l) => l.trim().split(/\s+/).map(Number)), ax = { X: V(1), Y: V(0, 1), Z: V(0, 0, 1) }, q1 = Q();
  for (const j of J) { j.rp = j.p ? j.p.rp.clone().add(j.o) : V(); j.rq = Q(); }
  return { J, secs: (D.length - 1) * dt, at(t) { const d = D[Math.min(D.length - 1, Math.max(1, Math.round(t / dt)))]; for (const j of J) { j.q = Q(); j.t = j.o.clone(); j.c.forEach((c, i) => { const v = d[j.k + i]; if (c.endsWith('position')) j.t.setComponent('XYZ'.indexOf(c[0]), v); else j.q.multiply(q1.setFromAxisAngle(ax[c[0]], v * Math.PI / 180)); }); if (j.p) { j.t.applyQuaternion(j.p.q).add(j.p.t); j.q.premultiply(j.p.q); } } } };
}
let G = null;
function ual(name) {
  const dir = path.join(process.env.UAL, 'glTF'), F = path.join(dir, 'AnimationLibrary_Godot_Standard.gltf'); G ||= (() => { const g = JSON.parse(fs.readFileSync(F)); g.bin = g.buffers.map((b) => (b.uri.startsWith('data:') ? Buffer.from(b.uri.split(',')[1], 'base64') : fs.readFileSync(path.join(dir, decodeURIComponent(b.uri))))); return g; })();
  const acc = (i) => { const a = G.accessors[i], b = G.bufferViews[a.bufferView], n = { SCALAR: 1, VEC3: 3, VEC4: 4 }[a.type], s = G.bin[b.buffer], o = (b.byteOffset || 0) + (a.byteOffset || 0); return new Float32Array(s.buffer.slice(s.byteOffset + o, s.byteOffset + o + a.count * n * 4)); };
  const J = G.nodes.map((n) => ({ n: n.name, o: V(...(n.translation || [0, 0, 0])), r: Q().set(...(n.rotation || [0, 0, 0, 1])), ch: n.children || [], p: null })); J.forEach((j) => j.ch.forEach((c) => (J[c].p = j)));
  const ord = []; const walk = (j) => { ord.push(j); j.ch.forEach((c) => walk(J[c])); }; J.filter((j) => !j.p).forEach(walk); for (const j of ord) { j.rq = j.p ? j.p.rq.clone().multiply(j.r) : j.r.clone(); j.rp = j.p ? j.o.clone().applyQuaternion(j.p.rq).add(j.p.rp) : j.o.clone(); }
  const A = G.animations.find((a) => a.name === name); if (!A) throw new Error(name); let secs = 0; const T = A.channels.map((c) => { const s = A.samplers[c.sampler], t = acc(s.input), v = acc(s.output); secs = Math.max(secs, t.at(-1)); return { j: J[c.target.node], w: c.target.path, t, v, n: c.target.path === 'rotation' ? 4 : 3 }; }), a = Q(), b = Q();
  return { J: ord, secs, at(t) { for (const j of ord) { j.lt = j.o.clone(); j.lq = j.r.clone(); } for (const c of T) { if (c.w === 'scale') continue; let i = 0; while (i < c.t.length - 2 && c.t[i + 1] <= t) i++; const u = c.t.length < 2 ? 0 : Math.min(1, Math.max(0, (t - c.t[i]) / (c.t[i + 1] - c.t[i]))), e = Math.min(i + 1, c.t.length - 1); if (c.n === 4) { a.fromArray(c.v, i * 4); b.fromArray(c.v, e * 4); c.j.lq.copy(a.slerp(b, u)); } else c.j.lt.fromArray(c.v, i * 3).lerp(V().fromArray(c.v, e * 3), u); } for (const j of ord) { j.q = j.p ? j.p.q.clone().multiply(j.lq) : j.lq; j.t = j.p ? j.lt.applyQuaternion(j.p.q).add(j.p.t) : j.lt; } } };
}
export function take(what, a = 0, b = Infinity, fps = FPS) {
  const [kind, name] = what.split(':'), S = kind === 'cmu' ? bvh(name) : ual(name), M = kind === 'cmu' ? CMU : UAL, by = Object.fromEntries(S.J.map((j) => [j.n, j])), src = BONES.map((x) => by[M[x[0]]]), fix = [];
  const len = (x, y) => by[M[x]].rp.distanceTo(by[M[y]].rp), s = LEG / (len('legL', 'shinL') + len('shinL', 'footL'));
  BONES.forEach(([n], i) => { const to = TO[n], A = Q(); if (to) { const d0 = by[M[to]].rp.clone().sub(src[i].rp).normalize(), m0 = REST[IX[to]].clone().sub(REST[i]).normalize(); A.setFromUnitVectors(d0, m0); } fix[i] = src[i].rq.clone().invert().multiply(A.invert()); });   // R = S(t) * S0^-1 * A^-1
  b = Math.min(b, S.secs); const n = Math.max(1, Math.round((b - a) * fps) + 1), q = BONES.map(() => []), H = []; const mid = V();
  // our hips stand where the two leg joints are, plus what the rest pose has above them
  const up = REST[0].y - REST[IX.legL].y;
  for (let f = 0; f < n; f++) { S.at(a + f / fps); src.forEach((j, i) => q[i].push(j.q.clone().multiply(fix[i]).normalize())); mid.copy(by[M.legL].t).add(by[M.legR].t).multiplyScalar(0.5 * s); H.push(V(0, up, 0).applyQuaternion(q[0][f]).add(mid)); }
  return { n, fps, Q: q, H, secs: S.secs, name: what };
}
/** where every joint is, for one frame */
export function joints(T, f) { const P = []; BONES.forEach((b, i) => { const p = PARENT[i]; P.push(p < 0 ? T.H[f].clone() : REST[i].clone().sub(REST[p]).applyQuaternion(T.Q[p][f]).add(P[p])); }); return P; }
