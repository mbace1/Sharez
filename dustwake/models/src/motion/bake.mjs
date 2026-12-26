// bake.mjs: cuts the recordings into the clips the game plays and packs them into js/clips.js.
//
//   CMU=<clone of una-dinosauria/cmu-mocap> UAL=<clone of gltf-universal-animation-library> node bake.mjs
//
// Neither source is in this repository; what comes out of them is, so nobody has to run
// this to run the game. How to choose a piece: look.mjs draws one as stick figures.
//
// A walk is one cycle, its left boot coming down at 0. An act is a piece of time. Both are
// kept in place: he is moved by the game, and a clip only says how he stands over that spot.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as THREE from '../../../vendor/three/build/three.module.min.js';
import { take, joints, IX, REST, PARENT, FPS } from './take.mjs';
import { BONES } from './body.mjs';

const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (t) => t * t * (3 - 2 * t);

// ── what to take ── loops: from, to (roughly one cycle or a few), frames kept. acts: from, to, seconds it should last
const WALKS = {
  run: ['cmu:127_07', 0.05, 1.21, 26], jog: ['cmu:16_35', 0.05, 1.3, 28], walk: ['cmu:136_20', 3.4, 6.2, 30], creep: ['cmu:120_12', 1.0, 6.4, 40], panic: ['ual:Sprint_Loop', 0, 0.667, 24, { whole: true }],
};
const STANDS = {   // loops that go nowhere
  idle: ['ual:Idle_Loop', 0, 2.5, 20], wary: ['cmu:79_73', 3.2, 5.7, 26], low: ['cmu:77_01', 5.0, 8.2, 30], swim: ['ual:Swim_Idle_Loop', 0, 3.333, 24], push: ['ual:Push_Loop', 0, 9, 30],
};
const ACTS = {
  skid: ['cmu:127_05', 0.42, 2.05, 1.05], leap: ['cmu:127_25', 0.40, 1.20, 0.80], hop: ['cmu:143_06', 1.25, 1.78, 0.6], fall: ['ual:Jump_Loop', 0, 1.2, 1.2], land: ['ual:Jump_Land', 0.06, 1.0, 0.8], crash: ['cmu:82_03', 12.12, 14.7, 1.5],
  roll: ['cmu:128_10', 0.72, 2.45, 1.0], stumble: ['cmu:104_13', 0.62, 1.68, 0.85], cower: ['cmu:77_09', 2.0, 4.3, 1.9], climb: ['cmu:81_14', 16.0, 12.4, 1.0],
  risef: ['cmu:140_01', 2.0, 4.6, 1.15], riseb: ['cmu:140_08', 3.0, 5.2, 1.15], flat: ['cmu:140_01', 0.4, 2.2, 1.0], flail: ['cmu:104_13', 2.0, 4.5, 1.6], hit: ['ual:Hit_Chest', 0, 9, 0.5],
};
const RATE = 30;

/** turn a take so that he faces, or goes, along +z, and put him over the origin */
function straighten(T, along) {
  const a = T.H[0], b = T.H[T.n - 1]; let yaw = Math.atan2(b.x - a.x, b.z - a.z);
  if (!along) { const s = V(); for (let f = 0; f < T.n; f++) s.add(V().set(1, 0, 0).applyQuaternion(T.Q[0][f])); yaw = Math.atan2(-s.z, s.x); }   // his left is +x
  const q = Q().setFromAxisAngle(UP, -yaw), o = a.clone().setY(0); T.H = T.H.map((h) => h.clone().sub(o).applyQuaternion(q)); T.Q = T.Q.map((b) => b.map((r) => r.clone().premultiply(q))); return T;
}
/** the pose a fraction of a frame in */
const at = (T, f) => { const i = clamp(Math.floor(f), 0, T.n - 1), j = Math.min(i + 1, T.n - 1), u = clamp(f - i, 0, 1); return { H: T.H[i].clone().lerp(T.H[j], u), Q: T.Q.map((b) => b[i].clone().slerp(b[j], u)) }; };
const local = (p) => p.Q.map((q, i) => (PARENT[i] < 0 ? q.clone() : p.Q[PARENT[i]].clone().invert().multiply(q)));
/** the boots of one frame: [left, right] of { x, y, z } under the ball of the foot, y the height of the sole */
const boots = (T, f) => { const P = joints(T, f); return ['L', 'R'].map((s) => { const a = P[IX['foot' + s]], t = P[IX['toe' + s]]; return { x: (a.x + t.x) / 2, y: Math.min(a.y - 0.09, t.y - 0.03), z: (a.z + t.z) / 2 }; }); };

function floorOf(T) { let m = []; for (let f = 0; f < T.n; f++) for (const b of boots(T, f)) m.push(b.y); m.sort((a, b) => a - b); return m[Math.floor(m.length * 0.06)]; }

function walk(name, [src, a, b, N, o = {}]) {
  let T = take(src, a, b); if (!o.whole) straighten(T, true); else straighten(T, false);
  const lo = floorOf(T); T.H.forEach((h) => (h.y -= lo)); let f0 = 0, per = T.n - 1;
  const J = []; for (let f = 0; f < T.n; f++) J.push(joints(T, f).map((p) => p.clone().sub(T.H[f])));
  if (!o.whole) {            // the cycle that comes back closest to where it began
    let best = 1e9; const min = o.min || 0.5; for (let p = Math.round(min * FPS); p < T.n; p++) for (let s = 0; s + p < T.n; s++) { let e = 0; for (const k of [-1, 0, 1]) { const x = clamp(s + k, 0, T.n - 1), y = clamp(s + p + k, 0, T.n - 1); for (let j = 1; j < J[0].length; j++) e += J[x][j].distanceToSquared(J[y][j]); } e *= 1 + p * 0.004; if (e < best) { best = e; f0 = s; per = p; } }
  }
  // how far a cycle goes: the way itself, or for a clip made in place, how fast the boot that is down goes back
  let go = T.H[Math.min(T.n - 1, f0 + per)].z - T.H[f0].z; const B = []; for (let f = 0; f <= per; f++) B.push(boots(T, f0 + f));
  if (o.whole) { const v = []; for (let f = 1; f <= per; f++) for (const s of [0, 1]) if (B[f][s].y < 0.035 && B[f - 1][s].y < 0.035) v.push(B[f - 1][s].z - B[f][s].z); v.sort((x, y) => x - y); go = v[Math.floor(v.length / 2)] * per; }
  const vf = go / per, down = [[], []]; for (let f = 0; f < per; f++) for (const s of [0, 1]) { const p = B[(f - 1 + per) % per][s], q = B[(f + 1) % per][s]; let dz = f > 0 && f < per - 1 ? (q.z - p.z) / 2 : (B[Math.min(per, f + 1)][s].z - B[Math.max(0, f - 1)][s].z) / (Math.min(per, f + 1) - Math.max(0, f - 1)); if (o.whole) dz += vf; down[s].push(B[f][s].y < 0.06 && Math.abs(dz) < vf * 0.42); }
  // the longest stretch each boot is down
  const span = down.map((d) => { let best = [0, 0]; for (let s = 0; s < per; s++) { let n = 0; while (n < per && d[(s + n) % per]) n++; if (n > best[1] && !d[(s - 1 + per) % per]) best = [s, n]; } return best; });
  // the right boot comes down half way round in every clip, so that any two can be mixed
  const zero = span[0][0], half = ((span[1][0] - zero + per) % per) / per, warp = (u) => (u < 0.5 ? u * 2 * half : half + (u - 0.5) * 2 * (1 - half)), back = (k) => (k < half ? k / half / 2 : 0.5 + (k - half) / (1 - half) / 2), pose = []; for (let i = 0; i < N; i++) { const u = warp(i / N) * per, p = at(T, f0 + (zero + u) % per), k = (zero + u) % per; p.H.x -= lerp(T.H[f0].x, T.H[f0 + per].x, k / per); p.H.z -= T.H[f0].z + (o.whole ? 0 : k * vf); pose.push(p); }
  // the seam: what is left over at the end is shared out over the last quarter
  if (!o.whole) { const A = at(T, f0), Z = at(T, f0 + per), w = 0.3; for (let i = 0; i < N; i++) { const k = ((zero + warp(i / N) * per) % per) / per; if (k < 1 - w) continue; const u = ease((k - 1 + w) / w); pose[i].Q.forEach((q, j) => { const d = A.Q[j].clone().multiply(Z.Q[j].clone().invert()); q.premultiply(Q().slerp(d, u)); }); pose[i].H.y += (A.H.y - Z.H.y) * u; } }
  const mx = pose.reduce((s, p) => s + p.H.x, 0) / N, mz = pose.reduce((s, p) => s + p.H.z, 0) / N; pose.forEach((p) => { p.H.x -= mx; p.H.z -= mz; });
  const g = (s) => { const a = s ? 0.5 : 0, k = (half * s + span[s][1] / per); return [a, k > 1 ? 1 - a + back(k - 1) : back(k) - a].map((v) => +v.toFixed(3)); };
  console.log(name.padEnd(8), src.padEnd(20), `cycle ${(per / FPS).toFixed(2)}s  ${go.toFixed(2)} m  ${(go / per * FPS).toFixed(2)} m/s  left ${g(0)}  right ${g(1)}`);
  return { kind: 'walk', n: N, secs: +(per / FPS).toFixed(3), go: +go.toFixed(3), down: [g(0), g(1)], pose };
}
const lerp = (a, b, t) => a + (b - a) * t;
function stand(name, [src, a, b, N]) {
  const T = straighten(take(src, a, b), false), lo = floorOf(T); T.H.forEach((h) => (h.y -= lo)); const per = T.n - 1, mix = src.startsWith('ual') ? 0 : 0.35, pose = [];
  for (let i = 0; i < N; i++) { const k = i / N, p = at(T, k * per * (1 - mix) + mix * per); if (mix && k > 1 - mix / (1 - mix)) { const u = ease((k - 1 + mix / (1 - mix)) / (mix / (1 - mix))), e = at(T, (k - 1) * per * (1 - mix) + mix * per); p.H.lerp(e.H, u); p.Q.forEach((q, j) => q.slerp(e.Q[j], u)); } pose.push(p); }
  const m = V(); pose.forEach((p) => m.add(p.H)); m.divideScalar(N); pose.forEach((p) => { p.H.x -= m.x; p.H.z -= m.z; }); console.log(name.padEnd(8), src); return { kind: 'stand', n: N, secs: +((T.n - 1) / FPS * (1 - mix)).toFixed(3), pose };
}
function act(name, [src, a, b, secs]) {
  const back = b < a, T = take(src, Math.min(a, b), Math.max(a, b)); if (back) { T.H.reverse(); T.Q.forEach((q) => q.reverse()); }
  // straight: the way he went if he went anywhere, or else the way he faces at the end he comes back to
  const far = Math.hypot(T.H.at(-1).x - T.H[0].x, T.H.at(-1).z - T.H[0].z), l = V().set(1, 0, 0).applyQuaternion(T.Q[0].at(name === 'flat' ? 0 : -1)); let yaw = far > 1.4 ? Math.atan2(T.H.at(-1).x - T.H[0].x, T.H.at(-1).z - T.H[0].z) : Math.atan2(-l.z, l.x);
  const q0 = Q().setFromAxisAngle(UP, -yaw), o = T.H[0].clone().setY(0); T.H = T.H.map((h) => h.clone().sub(o).applyQuaternion(q0)); T.Q = T.Q.map((x) => x.map((r) => r.clone().premultiply(q0)));
  const lo = name === 'climb' ? boots(T, T.n - 1)[0].y : floorOf(T); T.H.forEach((h) => (h.y -= lo));
  const N = Math.max(2, Math.round(secs * RATE) + 1), pose = [], bits = []; for (let i = 0; i < N; i++) { const f = i / (N - 1) * (T.n - 1); pose.push(at(T, f)); const k = Math.round(f), B = boots(T, k), C = boots(T, Math.min(T.n - 1, k + 2)), D = boots(T, Math.max(0, k - 2)); bits.push(B.reduce((s, x, j) => s | (x.y < 0.05 && Math.hypot(C[j].x - D[j].x, C[j].z - D[j].z) * FPS / 4 < 0.7 ? 1 << j : 0), 0)); }
  // his way through it, smoothed: the clip keeps only what he does about that line
  const go = pose.at(-1).H.z, w = Math.round(N * 0.35), line = pose.map((_, i) => { const s = V(); let n = 0; for (let k = -w; k <= w; k++) { const j = clamp(i + k, 0, N - 1); s.add(pose[j].H); n++; } return s.divideScalar(n); }); pose.forEach((p, i) => { p.H.x -= line[i].x; p.H.z -= line[i].z; });
  console.log(name.padEnd(8), src.padEnd(20), `${secs}s from ${Math.abs(b - a).toFixed(2)}s, ${go.toFixed(2)} m, down ${bits.join('')}`); return { kind: 'act', n: N, secs, bits: bits.join(''), pose };
}
const out = {}; for (const [k, f, W] of [['w', walk, WALKS], ['s', stand, STANDS], ['a', act, ACTS]]) { void k; for (const n of Object.keys(W)) out[n] = f(n, W[n]); }

// ── packed ── per frame: the hips' place in 1/4 mm, then for every bone the x, y and z of its turn from its parent
const total = Object.values(out).reduce((s, c) => s + c.n, 0), W = 3 + BONES.length * 3, D = new Int16Array(total * W); let k = 0; const head = {};
for (const [n, c] of Object.entries(out)) { head[n] = { at: k / W, n: c.n, secs: c.secs, ...(c.go !== undefined ? { go: c.go, down: c.down } : {}), ...(c.bits ? { bits: c.bits } : {}), loop: c.kind !== 'act' }; for (const p of c.pose) { D[k++] = Math.round(p.H.x * 4000); D[k++] = Math.round((p.H.y - REST[0].y) * 4000); D[k++] = Math.round(p.H.z * 4000); for (const q of local(p)) { const s = q.w < 0 ? -32767 : 32767; D[k++] = Math.round(q.x * s); D[k++] = Math.round(q.y * s); D[k++] = Math.round(q.z * s); } } }
const js = `// clips.js: made by models/src/motion/bake.mjs, do not edit. How a person really moves, on the drifter's bones.
// The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.
// Also: Universal Animation Library by Quaternius, CC0 1.0.
export const BONES = ${JSON.stringify(BONES)};
export const CLIPS = ${JSON.stringify(head)};
export const DATA = '${Buffer.from(D.buffer).toString('base64')}';
`;
const file = fileURLToPath(new URL('../../../js/clips.js', import.meta.url)); fs.writeFileSync(file, js); console.log(`${total} frames, ${(js.length / 1024).toFixed(0)} kB`);
