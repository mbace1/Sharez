// looks.js — times of day, as data. env.js lights the scene with them and post.js
// grades the picture. All colours are linear light.
//
//   sun     [x, y, z] toward the light · sunCol · sunPow       env   how much the sky lights the shade
//   zen, mid, hor   the sky from top to bottom · glow round the sun · disc
//   cloud   [cover 0..1, brightness] · cloudCol lit, cloudShade under
//   fogA    haze away from the sun · fogB toward it · fog [density, fall-off with height, floor]
//   sandA/B, rockA/B   the land's two colours each
//   grade   { lo, hi, sat, con, exp } shadows, highlights, saturation, contrast, exposure
//   stars, glint, lamps (whether lamps matter), storm (blown dust, 0..1)

const base = { stars: 0, glint: 1, lamps: 0, storm: 0.25, env: 1.0, rays: 1, bloom: 1, moon: 0, sandA: [0.66, 0.375, 0.160], sandB: [0.42, 0.175, 0.062], rockA: [0.50, 0.215, 0.100], rockB: [0.22, 0.078, 0.040] };

export const LOOKS = {
  // chapter 1: late afternoon, sun low and ahead
  golden: { ...base,
    sun: [-0.52, 0.30, 0.80], sunCol: [1.0, 0.70, 0.40], sunPow: 7.2, env: 0.72,
    zen: [0.085, 0.20, 0.46], mid: [0.33, 0.46, 0.62], hor: [0.98, 0.62, 0.34], glow: [1.0, 0.52, 0.20], disc: [40, 28, 16], cloud: [0.46, 1.0], cloudCol: [1.25, 0.80, 0.50], cloudShade: [0.40, 0.30, 0.34],
    fogA: [0.56, 0.42, 0.36], fogB: [1.25, 0.74, 0.36], fog: [0.0052, 0.055, 0],
    grade: { lo: [0.93, 0.98, 1.08], hi: [1.05, 1.0, 0.90], sat: 1.18, con: 1.12, exp: 0.66 } },
  // chapter 2: the sun has just gone; lamps coming on
  dusk: { ...base,
    sun: [0.62, 0.17, 0.58], sunCol: [1.0, 0.42, 0.22], sunPow: 4.4, env: 1.35, lamps: 1, storm: 0.2, glint: 0.7,
    zen: [0.045, 0.075, 0.21], mid: [0.22, 0.19, 0.36], hor: [1.05, 0.40, 0.20], glow: [1.2, 0.36, 0.12], disc: [34, 14, 5], cloud: [0.58, 1.0], cloudCol: [1.45, 0.52, 0.30], cloudShade: [0.20, 0.13, 0.22], stars: 0.35,
    fogA: [0.25, 0.20, 0.32], fogB: [1.10, 0.42, 0.20], fog: [0.0060, 0.06, 0],
    sandA: [0.62, 0.36, 0.20], sandB: [0.36, 0.155, 0.085],
    grade: { lo: [0.92, 0.96, 1.14], hi: [1.07, 0.98, 0.92], sat: 1.14, con: 1.08, exp: 1.02 } },
  // chapter 3: a high moon
  night: { ...base,
    sun: [0.46, 0.52, 0.66], sunCol: [0.56, 0.72, 1.0], sunPow: 1.75, env: 1.5, lamps: 1, stars: 1, moon: 1, glint: 0.45, storm: 0.15, rays: 0.5,
    zen: [0.006, 0.012, 0.036], mid: [0.018, 0.032, 0.078], hor: [0.050, 0.075, 0.135], glow: [0.10, 0.15, 0.26], disc: [3.6, 4.0, 4.8], cloud: [0.40, 0.8], cloudCol: [0.10, 0.13, 0.20], cloudShade: [0.012, 0.018, 0.036],
    fogA: [0.026, 0.038, 0.074], fogB: [0.075, 0.11, 0.19], fog: [0.0060, 0.05, 0],
    grade: { lo: [0.90, 0.98, 1.14], hi: [0.99, 1.0, 1.04], sat: 1.05, con: 1.06, exp: 1.45 } },
  // chapter 4: noon, gone the colour of an old penny, with the storm standing on the horizon
  storm: { ...base,
    sun: [-0.60, 0.40, -0.46], sunCol: [1.0, 0.74, 0.44], sunPow: 6.0, env: 0.85, storm: 0.55, wallFog: 6,
    zen: [0.085, 0.115, 0.135], mid: [0.25, 0.27, 0.25], hor: [0.72, 0.52, 0.30], glow: [1.0, 0.66, 0.32], disc: [18, 13, 8], cloud: [0.66, 0.85], cloudCol: [0.80, 0.66, 0.48], cloudShade: [0.15, 0.145, 0.15],
    fogA: [0.38, 0.32, 0.25], fogB: [0.86, 0.60, 0.34], fog: [0.0056, 0.05, 0],
    sandA: [0.58, 0.36, 0.17], sandB: [0.34, 0.16, 0.07], rockA: [0.40, 0.22, 0.125], rockB: [0.19, 0.088, 0.05],
    grade: { lo: [0.94, 1.0, 1.02], hi: [1.04, 1.0, 0.91], sat: 1.10, con: 1.14, exp: 0.80 } },
  // chapter 5: a white morning with the wind getting up
  morning: { ...base,
    sun: [0.66, 0.46, 0.42], sunCol: [1.0, 0.86, 0.66], sunPow: 6.2, env: 0.95, storm: 0.7,
    zen: [0.17, 0.30, 0.50], mid: [0.52, 0.60, 0.66], hor: [0.98, 0.84, 0.64], glow: [1.0, 0.80, 0.52], disc: [36, 30, 22], cloud: [0.34, 0.9], cloudCol: [1.1, 1.0, 0.88], cloudShade: [0.52, 0.52, 0.56],
    fogA: [0.62, 0.52, 0.44], fogB: [1.10, 0.82, 0.52], fog: [0.0058, 0.045, 0],
    sandA: [0.70, 0.44, 0.23], sandB: [0.50, 0.28, 0.135], rockA: [0.60, 0.36, 0.215], rockB: [0.33, 0.165, 0.092],
    grade: { lo: [0.98, 1.0, 1.03], hi: [1.03, 1.0, 0.94], sat: 1.18, con: 1.15, exp: 0.70 } },
  // chapter 6: a red evening under a wall of dust
  blood: { ...base,
    sun: [0.10, 0.20, 0.97], sunCol: [1.0, 0.36, 0.13], sunPow: 6.4, env: 1.2, storm: 1, glint: 0.8,
    zen: [0.095, 0.050, 0.085], mid: [0.34, 0.115, 0.085], hor: [1.25, 0.36, 0.11], glow: [1.5, 0.36, 0.08], disc: [44, 15, 4], cloud: [0.72, 1.0], cloudCol: [1.5, 0.42, 0.15], cloudShade: [0.16, 0.055, 0.060],
    fogA: [0.36, 0.13, 0.095], fogB: [1.35, 0.42, 0.13], fog: [0.0088, 0.045, 0],
    sandA: [0.62, 0.32, 0.155], sandB: [0.35, 0.130, 0.060],
    grade: { lo: [0.96, 0.96, 1.07], hi: [1.08, 0.97, 0.88], sat: 1.12, con: 1.12, exp: 0.88 } },
};
