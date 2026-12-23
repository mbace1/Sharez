// quality.js — what each tier draws. `auto` picks by the machine and then the pacer in
// lib/phone.js trims the resolution until the frame rate holds.
const T = {
  low: { name: 'LOW', landLods: [32, 16, 8, 4], landNear: 15, shadow: 1024, shadowFar: 38, shadowSoft: 1, msaa: 0, ao: false, bloom: 3, puffs: 420, clods: 90, clodShadow: false, ring: 16, fxk: 0.45, bake: 512, prints: 512, dpr: 1.25, far: 0.55 },
  medium: { name: 'MEDIUM', landLods: [48, 24, 12, 6], landNear: 16, shadow: 1024, shadowFar: 52, shadowSoft: 1.2, msaa: 2, ao: false, bloom: 4, puffs: 800, clods: 160, clodShadow: false, ring: 26, fxk: 0.7, bake: 1024, prints: 1024, dpr: 1.75, far: 0.8 },
  high: { name: 'HIGH', landLods: [64, 32, 16, 8], landNear: 18, shadow: 2048, shadowFar: 78, shadowSoft: 1.4, msaa: 4, ao: true, bloom: 5, puffs: 1600, clods: 280, clodShadow: true, ring: 40, fxk: 1, bake: 1024, prints: 1024, dpr: 2, far: 1 },
};
export const TIERS = ['auto', 'low', 'medium', 'high'];
export function pickQuality(want, touch) { if (T[want]) return T[want]; if (touch) return (navigator.hardwareConcurrency || 4) >= 8 ? T.medium : T.low; return (navigator.hardwareConcurrency || 4) >= 6 ? T.high : T.medium; }
