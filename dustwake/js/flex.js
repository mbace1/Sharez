// flex.js — long wood gives. The physics has a plank as one stiff piece, which is right
// for what it will hold and wrong for how it looks: a man on the end of a five metre
// plank bends it, and when he jumps it springs back. This works out how much, from where
// the plank really rests and where he really stands, and hands it to three places: the
// graphics chip (which bends the picture), his boots and the lens (which go down with it).
//
//   flex   in things.js TYPES: how far it gives under him, for its length. 0 or none = stiff

import * as THREE from 'three';
import { GROUPS } from './physics.js';
import { clamp } from './util.js';

const N = 12, MOST = 0.34;                                 // pieces along the length, and the furthest anything ever gives
export const BOW = { uBowC: { value: new THREE.Vector4(0, -1e4, 0, 0) }, uBowY: { value: new Float32Array(N + 1) } };
export const BOW_PARS = /* glsl */`uniform vec4 uBowC; uniform float uBowY[${N + 1}];
  vec2 dwBow(float z) { float f = clamp((z / uBowC.w * 0.5 + 0.5) * ${N}.0, 0.0, ${N - 0.001}); int i = int(f); float a = uBowY[i], b = uBowY[i + 1]; return vec2(mix(a, b, f - float(i)), (b - a) * ${(N / 2).toFixed(1)} / uBowC.w); }
  bool dwBent(mat4 m) { vec3 o = m[3].xyz - uBowC.xyz; return uBowC.w > 0.0 && dot(o, o) < 1e-4; }`;
const IF = (body) => `#ifdef USE_INSTANCING\n if (dwBent(instanceMatrix)) { vec3 up = (vec4(0.0, 1.0, 0.0, 0.0) * instanceMatrix).xyz; vec2 bw = dwBow(position.z); ${body} }\n#endif`;
export const BOW_VERTEX = { normal: IF('objectNormal = normalize(objectNormal - vec3(0.0, 0.0, bw.y * dot(objectNormal, up)));'), position: IF('transformed += up * bw.x;') };
/** the same bend for the shadow it throws */
export function bowDepth() { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, BOW); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + BOW_PARS).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + BOW_VERTEX.position); }; m.customProgramCacheKey = () => 'bowdepth'; return m; }

/** a board modelled as one long box cannot bend: cut every triangle at n - 1 places along z */
export function slice(geo) {
  const g = geo.index ? geo.toNonIndexed() : geo, names = Object.keys(g.attributes), size = names.map((k) => g.attributes[k].itemSize), W = size.reduce((a, b) => a + b, 0), zi = size.slice(0, names.indexOf('position')).reduce((a, b) => a + b, 0) + 2; g.computeBoundingBox(); const half = Math.max(-g.boundingBox.min.z, g.boundingBox.max.z);
  let tris = []; for (let t = 0; t < g.attributes.position.count; t += 3) tris.push([0, 1, 2].map((o) => { const v = []; names.forEach((k, n) => { for (let c = 0; c < size[n]; c++) v.push(g.attributes[k].getComponent(t + o, c)); }); return v; }));
  const mix = (a, b, z) => { const f = (z - a[zi]) / (b[zi] - a[zi]); return a.map((v, i) => v + (b[i] - v) * f); };
  for (let k = 1; k < N; k++) { const z = half * (2 * k / N - 1), next = []; for (const T of tris) { const up = T.map((v) => v[zi] > z + 1e-5), dn = T.map((v) => v[zi] < z - 1e-5); if (!up.some(Boolean) || !dn.some(Boolean)) { next.push(T); continue; } for (const side of [1, -1]) { const poly = []; for (let i = 0; i < 3; i++) { const a = T[i], b = T[(i + 1) % 3], da = (a[zi] - z) * side, db = (b[zi] - z) * side; if (da >= 0) poly.push(a); if ((da > 0 && db < 0) || (da < 0 && db > 0)) poly.push(mix(a, b, z)); } for (let i = 1; i + 1 < poly.length; i++) next.push([poly[0], poly[i], poly[i + 1]]); } } tris = next; }
  const out = new THREE.BufferGeometry(); let o = 0; names.forEach((k, n) => { const arr = new Float32Array(tris.length * 3 * size[n]); let w = 0; for (const T of tris) for (const v of T) for (let c = 0; c < size[n]; c++) arr[w++] = v[o + c]; o += size[n]; out.setAttribute(k, new THREE.BufferAttribute(arr, size[n])); }); void W; out.computeBoundingBox(); out.computeBoundingSphere(); return out;
}

export function createFlex({ G, physics, land }) {
  const q = new THREE.Quaternion(), ax = new THREE.Vector3(), up = new THREE.Vector3(), Y = BOW.uBowY.value, shape = new Float32Array(N + 1), want = new Float32Array(N + 1); let B = null, k = 0, v = 0, on = false, t = 0; Y.fill(0); BOW.uBowC.value.set(0, -1e4, 0, 0);
  const F = {
    get beam() { return B; }, shape, get k() { return k; },
    /** where along it something is holding it up, nearest to u on either side; null = nothing that way */
    rests(T, u, half, hh) {
      let lo = null, hi = null; for (let i = 0; i <= 26; i++) { const s = half * (i / 13 - 1) * 0.995, x = T.p.x + ax.x * s, y = T.p.y + ax.y * s, z = T.p.z + ax.z * s; let gap = y - hh - (land.quickAt(x, z) > 0.12 ? -99 : land.height(x, z)); if (gap > 0.05) { const h = physics.cast(x, y, z, 0, -1, 0, hh + 0.06, GROUPS.R_SOLID, T); if (h) gap = 0; } if (gap > 0.05) continue; if (s <= u) lo = s; if (s >= u && hi === null) hi = s; } return [lo, hi]; },
    step(dt) {
      const P = G.player, T = P.alive && P.ground && !P.ride ? P.onThing : null, d = T && T.def; on = !!(d && d.flex && !T.float);
      if (on && T !== B) { B = T; k = 0; v = 0; shape.fill(0); t = 0; }
      if (!B) return; if (B.gone || B.float || B.held) { this.stop(); return; }
      const half = B.def.half, hh = B.def.box[1]; q.set(B.q.x, B.q.y, B.q.z, B.q.w); ax.set(0, 0, 1).applyQuaternion(q); const u = clamp(((P.x - B.p.x) * ax.x + (P.y - B.p.y) * ax.y + (P.z - B.p.z) * ax.z), -half, half);
      if (on && (t -= dt) <= 0) { t = 0.05; const [lo, hi] = this.rests(B, u, half, hh), f = B.def.flex; let top = 0;
        for (let i = 0; i <= N; i++) { const s = half * (2 * i / N - 1); let y = 0; if (lo !== null && hi !== null) { const L = hi - lo; if (L > 0.5) { let a = u - lo, x = s - lo; if (x > 0 && x < L) { if (x > a) { a = L - a; x = L - x; } const b = L - a; y = f * b * x * (L * L - b * b - x * x) / (6 * L); } } } else if (lo !== null || hi !== null) { const g = lo !== null ? 1 : -1, o = lo !== null ? lo : hi, a = (u - o) * g, x = (s - o) * g; if (x > 0) y = x < a ? f * x * x * (3 * a - x) / 6 : f * a * a * (3 * x - a) / 6; } want[i] = y; top = Math.max(top, y); }
        const c = top > MOST ? MOST / top : 1; for (let i = 0; i <= N; i++) want[i] *= c; }
      if (on) for (let i = 0; i <= N; i++) shape[i] += (want[i] - shape[i]) * Math.min(1, dt * 14);
      // it goes past where it will stop, and comes back: a board is a spring
      const w = 2 * Math.PI * (on ? 2.6 : 4.4), z = on ? 0.30 : 0.085; v += (w * w * ((on ? 1 : 0) - k) - 2 * z * w * v) * dt; k = clamp(k + v * dt, -1.2, 1.7);
      P.sag = on ? -this.at(u) * k : (P.sag || 0) * (P.ground ? 0.7 : 0.8); if (!on && Math.abs(k) < 0.012 && Math.abs(v) < 0.2) this.stop();
    },
    /** he came down on it, or pushed off */
    kick(s) { v += s; },
    at(u) { const f = clamp((u / B.def.half * 0.5 + 0.5) * N, 0, N - 1e-3), i = f | 0; return shape[i] + (shape[i + 1] - shape[i]) * (f - i); },
    stop() { B = null; k = v = 0; BOW.uBowC.value.set(0, -1e4, 0, 0); Y.fill(0); G.player.sag = 0; },
    draw() { if (!B || B.gone) return; const o = B.obj.position; BOW.uBowC.value.set(o.x, o.y, o.z, B.def.half); for (let i = 0; i <= N; i++) Y[i] = -shape[i] * k; },
  };
  void up; return F;
}
