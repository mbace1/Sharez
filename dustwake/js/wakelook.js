// wakelook.js — what a thing moving under the sand does to the top of it: the shape of
// the ridge, for the graphics chip and for the script, and how the turned sand looks.
import { U } from './materials.js';

/** the uniforms: a bump per dredger, (x, z, radius, height) */
export const WAKE = { uBulge: U.uBulge };

/** dwWake(p) -> how much higher the sand is there, and its slope along x and z */
export const WAKE_PARS = /* glsl */`uniform vec4 uBulge[4];
  vec3 dwWake(vec2 p) { vec3 o = vec3(0.0); for (int i = 0; i < 4; i++) { vec2 d = p - uBulge[i].xy; float r2 = uBulge[i].z * uBulge[i].z, e = uBulge[i].w * exp(-dot(d, d) / r2); o += vec3(e, -2.0 * d / r2 * e); } return o; }`;

/** runs for every pixel of near sand, after the ripples and the prints and before the rock.
 *  May change c (colour), slope, sAO and sRough; may read p, camD, vBul, uTime and near. */
export const WAKE_SAND = '';

/** the same height as dwWake(p).x, for whoever stands on it */
export function swell(x, z) { let h = 0; for (const b of WAKE.uBulge.value) if (b.w) { const dx = x - b.x, dz = z - b.y; h += b.w * Math.exp(-(dx * dx + dz * dz) / (b.z * b.z)); } return h; }
