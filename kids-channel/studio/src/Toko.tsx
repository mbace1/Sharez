// Kid Toko: cut-out rig. The face is the owner's master artwork (traced outlines in tokoFace.ts), worn on a magenta egg head
// (canon BRAND.md 2c: egg head + round neck, face in white in the upper half, no human face showing).
// Canon rule: the master face has no pupils; it acts only by squashing/lifting the eyes and breathing the smile. No lip-sync.
import React from 'react';
import {FACE} from './tokoFace';
export const TK = {magenta: '#F0027F', white: '#FFFFFF', black: '#111111', yellow: '#FFCC00', sky: '#33B2D2'};
export type Expr = 'happy' | 'curious' | 'surprised' | 'laughing' | 'thinking' | 'proud';
export type Pose = 'idle' | 'wave' | 'point' | 'curious';
type E = {lr: number; ll: number; sqL: number; sqR: number; tiltL: number; tiltR: number; gx: number; gy: number; gRot: number; headTilt: number};
const EX: Record<Expr, E> = {
  happy: {ll: 0, lr: 0, sqL: 1, sqR: 1, tiltL: 0, tiltR: 0, gx: 1, gy: 1, gRot: 0, headTilt: 0},
  curious: {ll: -26, lr: 4, sqL: 1.12, sqR: 0.85, tiltL: -9, tiltR: 3, gx: 0.8, gy: 0.75, gRot: -7, headTilt: -6},
  surprised: {ll: -34, lr: -34, sqL: 1.2, sqR: 1.2, tiltL: 0, tiltR: 0, gx: 0.58, gy: 0.9, gRot: 0, headTilt: 0},
  laughing: {ll: 8, lr: 8, sqL: 0.55, sqR: 0.55, tiltL: 6, tiltR: -6, gx: 1.14, gy: 1.35, gRot: 0, headTilt: 4},
  thinking: {ll: -4, lr: 8, sqL: 0.9, sqR: 0.8, tiltL: 10, tiltR: 10, gx: 0.6, gy: 0.6, gRot: 9, headTilt: 7},
  proud: {ll: 0, lr: 0, sqL: 0.8, sqR: 0.8, tiltL: 0, tiltR: 0, gx: 1.08, gy: 1.05, gRot: 0, headTilt: -4},
};
const blink = (t: number, seed: number) => {
  const P = 3.1, k = Math.floor((t + seed) / P), ph = (t + seed) - k * P - (0.8 + ((k * 7919) % 10) / 12);
  return ph > 0 && ph < 0.16 ? 1 - Math.sin((ph / 0.16) * Math.PI) * 0.85 : 1;
};
const rad = (d: number) => (d * Math.PI) / 180;
// two-bone arm: angles in degrees, 0 = +x (screen right), 90 = down
const arm = (sx: number, sy: number, a1: number, a2: number, l1 = 58, l2 = 52) => {
  const ex = sx + Math.cos(rad(a1)) * l1, ey = sy + Math.sin(rad(a1)) * l1;
  return {ex, ey, hx: ex + Math.cos(rad(a2)) * l2, hy: ey + Math.sin(rad(a2)) * l2};
};
export const Toko: React.FC<{expr?: Expr; pose?: Pose; t: number; seed?: number}> = ({expr = 'happy', pose = 'idle', t, seed = 0}) => {
  const e = EX[expr], bl = blink(t, seed), breathe = 1 + Math.sin(t * 2.6) * 0.012, bob = Math.sin(t * 2.6) * 2;
  // right arm (screen right) and left arm (with watch)
  let rA: [number, number] = [74 + Math.sin(t * 2.6) * 2, 86];
  let lA: [number, number] = [106 - Math.sin(t * 2.6) * 2, 94];
  if (pose === 'wave') rA = [-52, -95 + Math.sin(t * 11) * 24];
  if (pose === 'point') { rA = [-4 + Math.sin(t * 3) * 2, 2]; }
  if (pose === 'curious') lA = [150, -70 + Math.sin(t * 3) * 3];
  const R = arm(272, 352, rA[0], rA[1]), L = arm(128, 352, lA[0], lA[1]);
  const s = 0.31, fx = 200 - 350 * s, fy = 178 - 374 * s;
  const eye = (d: string, cx: number, ll: number, sq: number, tilt: number) => (
    <g transform={`translate(0 ${ll}) rotate(${tilt} ${cx} 300) translate(${cx} 320) scale(1 ${sq * bl}) translate(${-cx} -320)`}><path d={d} fill={TK.white} /></g>
  );
  return (
    <svg viewBox="0 0 400 600" width="100%" height="100%" style={{overflow: 'visible'}}>
      <g transform={`translate(0 ${bob})`}>
        {/* legs + sneakers */}
        <rect x="152" y="455" width="40" height="86" rx="16" fill={TK.black} />
        <rect x="208" y="455" width="40" height="86" rx="16" fill={TK.black} />
        <ellipse cx="166" cy="552" rx="36" ry="17" fill={TK.white} stroke={TK.black} strokeWidth="4" /><ellipse cx="234" cy="552" rx="36" ry="17" fill={TK.white} stroke={TK.black} strokeWidth="4" />
        <rect x="132" y="560" width="68" height="5" rx="2.5" fill={TK.magenta} /><rect x="200" y="560" width="68" height="5" rx="2.5" fill={TK.magenta} />
        {/* hood behind neck */}
        <ellipse cx="200" cy="322" rx="92" ry="34" fill={TK.black} />
        {/* back arm (left) first, then torso so sleeves tuck under the vest */}
        {[['l', L, 128, 352]].map(([k, A, sx, sy]: any) => (
          <g key={k}>
            <polyline points={`${sx},${sy} ${A.ex},${A.ey} ${A.hx},${A.hy}`} fill="none" stroke={TK.black} strokeWidth="40" strokeLinecap="round" strokeLinejoin="round" />
            {/* Club Watch on the wrist */}
            <g transform={`translate(${A.hx - Math.cos(rad(lA[1])) * 22} ${A.hy - Math.sin(rad(lA[1])) * 22}) rotate(${lA[1]})`}>
              <rect x="-9" y="-22" width="18" height="44" rx="8" fill={TK.sky} /><circle r="15" fill={TK.sky} stroke={TK.black} strokeWidth="3" /><circle r="10.5" fill={TK.white} />
              <path d={`M0 0 L${6 * Math.cos(t * 2)} ${6 * Math.sin(t * 2)}`} stroke={TK.black} strokeWidth="2.4" strokeLinecap="round" /><path d={`M0 0 L${0} -8`} stroke={TK.magenta} strokeWidth="2.4" strokeLinecap="round" />
              <circle cx="14" cy="-12" r="3.4" fill={TK.magenta} />
            </g>
            <circle cx={A.hx} cy={A.hy} r="19" fill={TK.magenta} />
          </g>
        ))}
        <g transform={`translate(200 470) scale(1 ${breathe}) translate(-200 -470)`}>
          <rect x="116" y="318" width="168" height="160" rx="46" fill={TK.black} />
          <path d="M126 336 H182 V472 H134 Q124 472 124 462 Z" fill={TK.yellow} /><path d="M274 336 H218 V472 H266 Q276 472 276 462 Z" fill={TK.yellow} />
          <rect x="140" y="418" width="30" height="8" rx="4" fill={TK.black} opacity="0.85" /><rect x="230" y="418" width="30" height="8" rx="4" fill={TK.black} opacity="0.85" />
          <circle cx="200" cy="390" r="19" fill={TK.white} /><circle cx="200" cy="390" r="15" fill={TK.magenta} /><path d="M193 390 q7 -9 14 0" stroke={TK.white} strokeWidth="3" fill="none" strokeLinecap="round" />
        </g>
        <rect x="174" y="276" width="52" height="56" rx="24" fill={TK.magenta} />
        {/* head */}
        <g transform={`rotate(${e.headTilt + Math.sin(t * 1.7) * 1.2} 200 290)`}>
          <path d="M200 16 C 282 16, 304 150, 304 196 C 304 258, 258 296, 200 296 C 142 296, 96 258, 96 196 C 96 150, 118 16, 200 16 Z" fill={TK.magenta} />
          <g transform={`translate(${fx} ${fy}) scale(${s})`}>
            {eye(FACE.eyeL, 200, e.ll, e.sqL, e.tiltL)}
            {eye(FACE.eyeR, 496, e.lr, e.sqR, e.tiltR)}
            <g transform={`rotate(${e.gRot} 350 350) translate(350 350) scale(${e.gx * (1 + Math.sin(t * 2.6) * 0.012)} ${e.gy}) translate(-350 -350)`}>
              <path d={FACE.mouthOuter} fill={TK.white} /><path d={FACE.mouthInner} fill={TK.white} />
            </g>
          </g>
        </g>
        {/* front arm (right) */}
        <polyline points={`272,352 ${R.ex},${R.ey} ${R.hx},${R.hy}`} fill="none" stroke={TK.black} strokeWidth="40" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx={R.hx} cy={R.hy} r="19" fill={TK.magenta} />
        {pose === 'point' && <ellipse cx={R.hx + 14} cy={R.hy - 2} rx="15" ry="6.5" fill={TK.magenta} />}
      </g>
    </svg>
  );
};
