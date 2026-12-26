// looks.js — times of day, as data. env.js lights the scene with them and post.js
// grades the picture. All colours are linear light.
//
//   sun     [x, y, z] toward the light · sunCol · sunPow       env   how much the sky lights the shade
//   zen, mid, hor   the sky from top to bottom · glow round the sun · disc
//   cloud   [cover 0..1, brightness] · cloudCol lit, cloudShade under
//   fogA    haze away from the sun · fogB toward it · fog [density, fall-off with height, floor]
//   sandA/B, rockA/B   the land's two colours each
//   grade   { lo, hi, sat, con, exp } shadows, highlights, saturation, contrast, exposure
//   coin    how big the sun is, bone how much haze the great bones on the horizon stand in, smoke how brightly dust takes the sun
//   back    what the sky behind you throws on the near side of things
//   air     how fast the great dunes past the edge go to haze · shafts, shaftsAt   light let down through dust, and which way
//   stars, glint, lamps (whether lamps matter), storm (blown dust, 0..1)

const base = { stars: 0, glint: 1, lamps: 0, storm: 0.25, env: 1.0, rays: 1, bloom: 1, moon: 0, sandA: [0.66, 0.375, 0.160], sandB: [0.42, 0.175, 0.062], rockA: [0.50, 0.215, 0.100], rockB: [0.22, 0.078, 0.040] };

export const LOOKS = {
  // chapter 1: late afternoon, long gold light and blue shade, the sun low and ahead
  golden: { ...base,
    sun: [-0.42, 0.27, 0.86], sunCol: [1.0, 0.68, 0.36], sunPow: 8.2, env: 0.80,
    zen: [0.050, 0.17, 0.50], mid: [0.24, 0.43, 0.72], hor: [0.95, 0.66, 0.40], glow: [1.0, 0.54, 0.20], disc: [44, 30, 16], cloud: [0.42, 1.0], cloudCol: [1.30, 0.86, 0.56], cloudShade: [0.34, 0.34, 0.46],
    fogA: [0.36, 0.41, 0.52], fogB: [1.25, 0.76, 0.36], fog: [0.0044, 0.050, 0],
    rockA: [0.56, 0.245, 0.110], rockB: [0.25, 0.085, 0.045],
    grade: { lo: [0.86, 0.97, 1.16], hi: [1.06, 1.0, 0.88], sat: 1.20, con: 1.14, exp: 0.66 } },
  // chapter 2: the sun is on its way under; a slate sky, an ember along the bottom of it, and every lamp in town worth walking to
  dusk: { ...base,
    sun: [0.70, 0.105, 0.52], sunCol: [1.0, 0.42, 0.15], sunPow: 4.4, env: 0.86, back: [0.05, 0.10, 0.24], lamps: 1, storm: 0.2, glint: 0.6,
    zen: [0.012, 0.030, 0.105], mid: [0.060, 0.105, 0.225], hor: [0.56, 0.250, 0.10], glow: [1.45, 0.40, 0.08], disc: [26, 10, 3], cloud: [0.50, 1.0], cloudCol: [1.05, 0.38, 0.13], cloudShade: [0.045, 0.060, 0.115], stars: 0.75,
    fogA: [0.046, 0.078, 0.160], fogB: [0.66, 0.255, 0.070], fog: [0.0036, 0.06, 0], air: 0.0010,
    sandA: [0.56, 0.36, 0.205], sandB: [0.30, 0.165, 0.090], rockA: [0.43, 0.235, 0.145], rockB: [0.16, 0.080, 0.058],
    grade: { lo: [0.86, 0.98, 1.14], hi: [1.04, 1.01, 0.90], sat: 1.16, con: 1.20, exp: 1.06 } },
  // chapter 3: a high moon; everything is silver but what is lit
  night: { ...base,
    sun: [0.46, 0.52, 0.66], sunCol: [0.60, 0.76, 1.0], sunPow: 3.1, env: 0.98, lamps: 1, stars: 1, moon: 1, glint: 0.55, storm: 0.15, rays: 0.5,
    zen: [0.004, 0.009, 0.030], mid: [0.010, 0.026, 0.074], hor: [0.040, 0.068, 0.130], glow: [0.10, 0.15, 0.26], disc: [3.6, 4.0, 4.8], cloud: [0.38, 0.8], cloudCol: [0.15, 0.20, 0.31], cloudShade: [0.010, 0.016, 0.034],
    fogA: [0.018, 0.031, 0.066], fogB: [0.075, 0.11, 0.19], fog: [0.0040, 0.05, 0],
    sandA: [0.56, 0.44, 0.33], sandB: [0.28, 0.20, 0.15], rockA: [0.38, 0.25, 0.18], rockB: [0.15, 0.090, 0.070],
    grade: { lo: [0.86, 0.98, 1.16], hi: [1.0, 1.0, 1.02], sat: 1.10, con: 1.22, exp: 1.36 } },
  // chapter 4: the light a storm has before it: a bruise of a sky, and the sun let down through it in ropes
  storm: { ...base,
    sun: [0.60, 0.36, 0.50], sunCol: [1.0, 0.70, 0.34], sunPow: 9.4, env: 0.66, storm: 0.55, wallFog: 6, shafts: 0.16, shaftsAt: 0.25,
    zen: [0.030, 0.052, 0.085], mid: [0.062, 0.115, 0.175], hor: [0.66, 0.46, 0.24], glow: [1.0, 0.74, 0.36], disc: [16, 12, 7], cloud: [0.74, 0.85], cloudCol: [0.40, 0.31, 0.215], cloudShade: [0.018, 0.034, 0.064],
    fogA: [0.075, 0.120, 0.175], fogB: [0.88, 0.58, 0.26], fog: [0.0034, 0.05, 0],
    sandA: [0.60, 0.365, 0.175], sandB: [0.35, 0.175, 0.075], rockA: [0.47, 0.225, 0.120], rockB: [0.18, 0.082, 0.054],
    grade: { lo: [0.86, 0.99, 1.14], hi: [1.05, 1.0, 0.92], sat: 1.18, con: 1.22, exp: 0.78 } },
  // chapter 5: the moon coming up at the end of the valley, as big and as red as it ever gets, and one lit window on the hill
  moonrise: { ...base,
    sun: [0.16, 0.20, 0.96], sunCol: [1.0, 0.66, 0.40], sunPow: 2.7, env: 0.90, lamps: 1, stars: 1, moon: 1, glint: 0.7, storm: 0.12, rays: 0.7, coin: 0.0030, back: [0.05, 0.09, 0.22], air: 0.0009,
    zen: [0.005, 0.010, 0.040], mid: [0.020, 0.034, 0.100], hor: [0.130, 0.062, 0.085], glow: [0.46, 0.17, 0.07], disc: [2.3, 1.25, 0.60], cloud: [0.34, 0.8], cloudCol: [0.34, 0.19, 0.16], cloudShade: [0.012, 0.016, 0.036],
    fogA: [0.026, 0.038, 0.088], fogB: [0.15, 0.075, 0.062], fog: [0.0038, 0.06, 0],
    sandA: [0.50, 0.38, 0.30], sandB: [0.24, 0.165, 0.135], rockA: [0.36, 0.225, 0.165], rockB: [0.13, 0.075, 0.062],
    grade: { lo: [0.84, 0.97, 1.18], hi: [1.05, 1.0, 0.93], sat: 1.14, con: 1.20, exp: 1.12 } },
  // chapter 6: noon. White rock, black shade, nothing in the sky
  morning: { ...base,
    sun: [0.42, 0.84, 0.34], sunCol: [1.0, 0.91, 0.76], sunPow: 8.6, env: 0.62, storm: 0.6, glint: 1.3,
    zen: [0.030, 0.15, 0.50], mid: [0.16, 0.39, 0.72], hor: [0.86, 0.88, 0.86], glow: [0.9, 0.86, 0.76], disc: [46, 44, 40], cloud: [0.22, 0.9], cloudCol: [1.1, 1.08, 1.02], cloudShade: [0.52, 0.58, 0.66],
    fogA: [0.42, 0.55, 0.68], fogB: [0.92, 0.88, 0.78], fog: [0.0028, 0.045, 0], air: 0.0009,
    sandA: [0.70, 0.480, 0.270], sandB: [0.52, 0.300, 0.145], rockA: [0.74, 0.545, 0.355], rockB: [0.40, 0.235, 0.135],
    grade: { lo: [0.92, 0.99, 1.08], hi: [1.02, 1.0, 0.97], sat: 1.18, con: 1.24, exp: 0.44 } },
  // chapter 7: the last of the light. The sun is going down inside the ribs of a dead one, everything it does not touch is wine and violet, and there is nothing else like it in the game
  blood: { ...base,
    sun: [-0.03, 0.075, 1], sunCol: [1.0, 0.36, 0.13], sunPow: 9.0, env: 0.90, storm: 0.10, glint: 1.2, coin: 0.0036, bone: 0.20, back: [0.15, 0.27, 0.62], stars: 0.9, smoke: 0.26,
    zen: [0.003, 0.005, 0.022], mid: [0.016, 0.017, 0.074], hor: [0.085, 0.034, 0.085], glow: [1.35, 0.22, 0.042], disc: [13, 3.6, 0.8], cloud: [0.46, 0.72], cloudCol: [0.86, 0.12, 0.045], cloudShade: [0.008, 0.009, 0.034],
    fogA: [0.022, 0.024, 0.066], fogB: [0.44, 0.085, 0.024], fog: [0.0020, 0.05, 0], air: 0.0006, dust: [0.20, 0.085, 0.06],
    sandA: [0.25, 0.195, 0.175], sandB: [0.075, 0.066, 0.074], rockA: [0.070, 0.068, 0.084], rockB: [0.021, 0.022, 0.034],
    grade: { lo: [0.80, 0.96, 1.20], hi: [1.05, 1.0, 0.92], sat: 1.10, con: 1.20, exp: 1.36 } },
};
