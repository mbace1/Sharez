// wakelook.js — what a thing moving under the sand does to the top of it: the shape of
// the ridge, for the graphics chip and for the script, and how the turned sand looks.
//
//   the ridge    behind the nearest hunter only: steep in front, a long back that
//                sinks into a trench with raised lips. Eight points along its path
//   four bumps   the others, the hollow and the dome before a strike, a thud from inside
//   two marks    where one is about to come up: ripples shaken flat, sand running in,
//                then cracks
//
// ridge() and dwRidge() are the same sum written twice. Change both or he will wade
// through a hill that is drawn somewhere else.
import * as THREE from 'three';
import { U } from './materials.js';

const N = 8, v4 = (w = 0) => new THREE.Vector4(0, 0, 1, w);
/** how far back along the body the points are, in body sizes */
export const BACK = [0, 1.6, 3.6, 6.4, 10, 15, 21, 29];

export const WAKE = {
  uBulge: U.uBulge,                                              // (x, z, radius, height), one per dredger
  uTrail: { value: Array.from({ length: N }, () => v4()) },      // (x, z, metres behind the head, 0)
  uTrailB: { value: new THREE.Vector4(0, 0, 0, 0) },             // a circle round all of it: (x, z, radius², 1 = on)
  uTrailK: { value: new THREE.Vector4(1, 0, 0, 0) },             // (body size, height at the head, a clock for the ripple along its back, how fresh)
  uTell: { value: [v4(), v4()] },                                // (x, z, radius, how far along 0..1; 0 = off)
};

// ── the shape, in body sizes: d across, s back from the head ──
const PROFILE = /* glsl */`
  float dwRidge(float s, float d) {
    float A = (1.0 - smoothstep(2.0, 15.0, s)) * (1.0 + 0.13 * sin(s * 1.25 - uTrailK.z) * smoothstep(0.5, 3.0, s));
    float T = smoothstep(7.0, 15.0, s) * (1.0 - smoothstep(19.0, 28.0, s)), l = (d - 1.75) / 0.62;
    return uTrailK.y * (A * exp(-d * d / 3.1) + T * (0.15 * exp(-l * l) - 0.26 * exp(-d * d / 1.1)));
  }`;
const sm = (a, b, x) => { const t = x <= a ? 0 : x >= b ? 1 : (x - a) / (b - a); return t * t * (3 - 2 * t); };
function ridge(s, d, K) {
  const A = (1 - sm(2, 15, s)) * (1 + 0.13 * Math.sin(s * 1.25 - K.z) * sm(0.5, 3, s)), T = sm(7, 15, s) * (1 - sm(19, 28, s)), l = (d - 1.75) / 0.62;
  return K.y * (A * Math.exp(-d * d / 3.1) + T * (0.15 * Math.exp(-l * l) - 0.26 * Math.exp(-d * d / 1.1)));
}

/** dwWake(p) -> how much higher the sand is there, and its slope along x and z.
 *  In the vertex shader it also leaves vWk for the picture: across, back, how strong. */
export const WAKE_PARS = /* glsl */`uniform vec4 uBulge[4], uTrail[${N}], uTrailB, uTrailK, uTell[2]; varying vec3 vWk;${PROFILE}
  vec3 dwWake(vec2 p) { vec3 o = vec3(0.0);
    for (int i = 0; i < 4; i++) { if (uBulge[i].w == 0.0) continue; vec2 d = p - uBulge[i].xy; float r2 = uBulge[i].z * uBulge[i].z, q = dot(d, d) / r2; if (q > 9.0) continue; float e = uBulge[i].w * exp(-q); o += vec3(e, -2.0 * d / r2 * e); }
    vec3 k = vec3(9.0, 0.0, 0.0); vec2 m = p - uTrailB.xy;
    if (uTrailB.w > 0.5 && dot(m, m) < uTrailB.z) {
      float best = 1e9, s = 0.0; vec2 off = vec2(0.0), dir = vec2(0.0, 1.0);
      for (int i = 0; i < ${N - 1}; i++) { vec2 a = uTrail[i].xy, e = uTrail[i + 1].xy - a, q = p - a; float L = dot(e, e); if (L < 1e-3) continue; float t = clamp(dot(q, e) / L, 0.0, 1.0); vec2 c = q - e * t; float dd = dot(c, c); if (dd < best) { best = dd; off = c; dir = e / sqrt(L); s = mix(uTrail[i].z, uTrail[i + 1].z, t); } }
      float z = 1.0 / uTrailK.x, d = sqrt(best) * z; s *= z;
      float left = off.x * dir.y - off.y * dir.x < 0.0 ? -1.0 : 1.0; k = vec3(left * min(d, 9.0), s, uTrailK.w * (1.0 - smoothstep(4.0, 5.2, d)));      // fades out before it ends: a side that jumps from left to right between two corners draws a line
      if (d < 4.0) { float h = dwRidge(s, d), hd = (dwRidge(s, d + 0.08) - h) * 12.5, hs = (dwRidge(s + 0.3, d) - h) * 3.33; vec2 n = off / max(sqrt(best), 1e-3); o += vec3(h, (n * hd + dir * hs) * z); }
    }
    #ifdef attribute
    vWk = k;
    #endif
    return o; }`;

/** runs for every pixel of near sand, after the ripples and the prints and before the rock.
 *  May change c (colour), slope, sAO and sRough; may read p, camD, vBul, uTime and near. */
export const WAKE_SAND = /* glsl */`
  { // sand that has just been turned over: darker, no wind ripples on it, clods in it, and still running down off the back
    float wd_ = abs(vWk.x), ws = vWk.y; vec2 sun = normalize(uSunDir.xz + 1e-4); float low = 1.0 - 0.6 * uSunDir.y;
    vec4 gn = texture2D(tGrain, p * 0.0105), gm = texture2D(tGrain, p * 0.0032 + 0.4);
    if (vWk.z > 0.01) {
      float edge = wd_ + 1.1 * (gm.r - 0.5) + 0.5 * (gn.g - 0.5), back = 1.0 - smoothstep(20.0, 29.0, ws);
      float fresh = vWk.z * (1.0 - smoothstep(2.0, 2.7, edge)) * back, hump = (1.0 - smoothstep(3.0, 14.0, ws)) * vWk.z;
      if (fresh > 0.004) {
        slope = mix(slope, dwGround(p).gb + vBul, fresh * 0.92);
        float run = texture2D(tGrain, vec2(ws * 0.030, wd_ * 0.0085 - uTime * 0.0105)).b, run2 = texture2D(tGrain, vec2(ws * 0.011 + 0.3, wd_ * 0.0045 - uTime * 0.0065)).a, slide = smoothstep(0.25, 0.75, wd_) * (1.0 - smoothstep(1.7, 2.4, wd_)) * hump;
        float e = 0.0016; vec2 lump = vec2(texture2D(tGrain, p * 0.0105 + vec2(e, 0.0)).r - gn.r, texture2D(tGrain, p * 0.0105 + vec2(0.0, e)).r - gn.r); slope += lump * 1.15 * fresh * (1.0 - smoothstep(10.0, 42.0, camD));
        c = mix(c, mix(uSandB * 0.74, uSandB, gn.r), fresh * 0.78);
        c = mix(c, uSandA * 1.08, slide * fresh * smoothstep(0.52, 0.80, run * 0.6 + run2 * 0.5));      // the skirt: lighter, dry sand in ropes
        sAO *= 1.0 - 0.45 * fresh * exp(-wd_ * wd_ * 1.6) * smoothstep(9.0, 15.0, ws);                  // the bottom of the trench
      }
      // the ground throws no real shadow, so its dark side and the shade beyond it are painted
      vec2 up = vBul / max(length(vBul), 1e-3); float lee = dot(up, sun);
      float shade = smoothstep(0.05, 0.50, dot(vBul, sun)) * 0.62 + smoothstep(0.15, 0.8, lee) * smoothstep(1.2, 2.0, wd_) * (1.0 - smoothstep(2.5, 3.9, wd_)) * hump * 0.50;
      shade *= vWk.z * low * back * (0.22 + 0.78 * smoothstep(0.08, 0.38, uSunDir.y));      // with the sun on the horizon the dark side is dark enough already
      c *= 1.0 - min(shade, 0.72); sAO *= 1.0 - 0.45 * min(shade, 0.8);
      c *= 1.0 + 0.22 * vWk.z * smoothstep(0.10, 0.55, -dot(vBul, sun)) * back;
    }
    for (int i = 0; i < 2; i++) { vec4 T = uTell[i]; if (T.w <= 0.0) continue; vec2 q = p - T.xy; float r = length(q) / T.z; if (r > 1.7) continue;
      float a = atan(q.y, q.x), in_ = 1.0 - smoothstep(0.95, 1.2, r + 0.30 * (gm.g - 0.5)), h = smoothstep(0.0, 0.10, T.w), open = smoothstep(0.42, 0.95, T.w);
      slope = mix(slope, dwGround(p).gb + vBul, in_ * h);
      slope += q / max(length(q), 0.05) * 0.20 * sin(r * T.z * 21.0 - uTime * 50.0 + 5.0 * gm.b) * smoothstep(0.10, 0.35, r) * (0.4 + 1.2 * gn.b) * in_ * h * (1.0 - smoothstep(0.25, 0.45, T.w));      // shaking
      float ropes = texture2D(tGrain, vec2(a * 0.052, r * 0.020 + uTime * 0.020)).r * 0.6 + texture2D(tGrain, vec2(a * 0.021 + 0.5, r * 0.012 + uTime * 0.013)).g * 0.5;      // running in
      c = mix(c, mix(uSandB * 0.62, uSandA * 0.95, smoothstep(0.40, 0.72, ropes)), in_ * h * 0.80);
      c *= 1.0 - 0.45 * h * exp(-r * r * 5.0) * (1.0 - open);
      float crack = 0.0; for (int j = 0; j < 2; j++) { float n = j == 0 ? 7.0 : 11.0, jag = texture2D(tGrain, vec2(r * 0.030, 0.13 + T.x * 0.01 + float(j) * 0.3)).r + 0.4 * texture2D(tGrain, p * 0.011).g - 0.7, w = a / 6.2831853 * n + 0.75 * jag, l = abs(fract(w) - 0.5) / n * 6.2831853 * r * T.z, len = open * (0.55 + 0.7 * fract(sin(floor(w) * 12.99 + T.x) * 437.5)) * (j == 0 ? 1.0 : 0.7);
        crack = max(crack, (1.0 - smoothstep(0.4, 1.0, l / (0.012 + 0.075 * open * max(len - r, 0.0)))) * (1.0 - smoothstep(len - 0.1, len, r))); }
      c = mix(c, uSandB * 0.20, crack * 0.92); sAO *= 1.0 - 0.9 * crack; }
  }`;

/** the same height as dwWake(p).x, for whoever stands on it */
export function swell(x, z) {
  let h = 0; for (const b of WAKE.uBulge.value) if (b.w) { const dx = x - b.x, dz = z - b.y, q = (dx * dx + dz * dz) / (b.z * b.z); if (q < 9) h += b.w * Math.exp(-q); }
  const B = WAKE.uTrailB.value; if (B.w < 0.5 || (x - B.x) ** 2 + (z - B.y) ** 2 >= B.z) return h;
  const T = WAKE.uTrail.value, K = WAKE.uTrailK.value; let best = 1e9, s = 0;
  for (let i = 0; i < N - 1; i++) { const a = T[i], b = T[i + 1], ex = b.x - a.x, ez = b.y - a.y, L = ex * ex + ez * ez; if (L < 1e-3) continue; const qx = x - a.x, qz = z - a.y, t = Math.min(1, Math.max(0, (qx * ex + qz * ez) / L)), dd = (qx - ex * t) ** 2 + (qz - ez * t) ** 2; if (dd < best) { best = dd; s = a.z + (b.z - a.z) * t; } }
  const d = Math.sqrt(best) / K.x; return d < 4 ? h + ridge(s / K.x, d, K) : h;
}

// ── whose ridge it is: the nearest one that is on the move, handed over by letting one sink before the next rises ──
const own = { w: null, k: 0, next: null, d: 999 };
/** each dredger, each step: at(s, o) is its path, h how high it is pushing the sand (0 = not), run how far it has run since it last came up, d how far off he is.
 *  returns how much of its ridge is being drawn this way, 0..1; the rest it must show as a plain bump */
export function trail(w, dt, { at, size, h, run, d, clock }) {
  if (own.w !== w) { if (h > 0.05 && (!own.w || d < own.d - 7 || own.h <= 0.05)) own.next = w; if (!own.w) { own.w = w; own.k = 0; own.next = null; } else return 0; }
  own.d = d; own.h = h; own.k += ((own.next ? 0 : 1) - own.k) * Math.min(1, dt * 7); if (own.next && own.k < 0.06) { own.w = null; own.next = null; WAKE.uTrailB.value.w = 0; return 0; }
  const B = WAKE.uTrailB.value, K = WAKE.uTrailK.value, H = h * own.k; if (H < 0.02 || run < 0.5) { B.w = 0; return own.k; }
  const T = WAKE.uTrail.value; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < N; i++) { const s = Math.min(run, BACK[i] * size); at(s, tmp); T[i].set(tmp.x, tmp.z, s, 0); x0 = Math.min(x0, tmp.x); x1 = Math.max(x1, tmp.x); z0 = Math.min(z0, tmp.z); z1 = Math.max(z1, tmp.z); }
  const R = Math.hypot(x1 - x0, z1 - z0) / 2 + 5.4 * size; B.set((x0 + x1) / 2, (z0 + z1) / 2, R * R, 1); K.set(size, H, clock, Math.min(1, H / (0.35 * size))); return own.k;
}
/** it has gone: a new chapter, or it died */
export function letGo(w) { if (own.w === w || !w) { own.w = own.next = null; own.k = 0; WAKE.uTrailB.value.w = 0; } if (own.next === w) own.next = null; }
const tmp = new THREE.Vector3();

/** a mark where something is coming up; which = 0 or 1. p 0 takes it away */
export function tell(which, x, z, r, p) { WAKE.uTell.value[which & 1].set(x, z, r, p); }
