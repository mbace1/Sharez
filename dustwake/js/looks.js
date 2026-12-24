// looks.js — times of day, as data. env.js lights the scene with them and post.js
// grades the picture. All colours are linear light.
//
//   sun     [x, y, z] toward the light · sunCol · sunPow       env   how much the sky lights the shade
//   zen, mid, hor   the sky from top to bottom · glow round the sun · disc
//   cloud   [cover 0..1, brightness] · cloudCol lit, cloudShade under
//   fogA    haze away from the sun · fogB toward it · fog [density, fall-off with height, floor]
//   sandA/B, rockA/B   the land's two colours each
//   grade   { lo, hi, sat, con, exp } shadows, highlights, saturation, contrast, exposure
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
    sun: [0.70, 0.105, 0.52], sunCol: [1.0, 0.46, 0.20], sunPow: 2.0, env: 1.00, lamps: 1, storm: 0.2, glint: 0.6,
    zen: [0.012, 0.030, 0.105], mid: [0.060, 0.105, 0.225], hor: [0.44, 0.295, 0.17], glow: [1.15, 0.38, 0.10], disc: [26, 10, 3], cloud: [0.50, 1.0], cloudCol: [0.80, 0.41, 0.19], cloudShade: [0.045, 0.060, 0.115], stars: 0.75,
    fogA: [0.070, 0.105, 0.175], fogB: [0.58, 0.315, 0.115], fog: [0.0058, 0.06, 0], air: 0.0016,
    sandA: [0.52, 0.42, 0.30], sandB: [0.29, 0.215, 0.150], rockA: [0.38, 0.27, 0.195], rockB: [0.15, 0.100, 0.080],
    grade: { lo: [0.86, 0.98, 1.14], hi: [1.04, 1.01, 0.90], sat: 1.06, con: 1.12, exp: 1.24 } },
  // chapter 3: a high moon; everything is silver but what is lit
  night: { ...base,
    sun: [0.46, 0.52, 0.66], sunCol: [0.60, 0.76, 1.0], sunPow: 2.1, env: 1.15, lamps: 1, stars: 1, moon: 1, glint: 0.55, storm: 0.15, rays: 0.5,
    zen: [0.004, 0.009, 0.030], mid: [0.012, 0.026, 0.066], hor: [0.040, 0.068, 0.130], glow: [0.10, 0.15, 0.26], disc: [3.6, 4.0, 4.8], cloud: [0.38, 0.8], cloudCol: [0.10, 0.13, 0.20], cloudShade: [0.010, 0.016, 0.034],
    fogA: [0.018, 0.031, 0.066], fogB: [0.075, 0.11, 0.19], fog: [0.0056, 0.05, 0],
    sandA: [0.58, 0.42, 0.28], sandB: [0.34, 0.21, 0.13], rockA: [0.38, 0.25, 0.18], rockB: [0.15, 0.090, 0.070],
    grade: { lo: [0.86, 0.98, 1.16], hi: [1.0, 1.0, 1.02], sat: 1.04, con: 1.10, exp: 1.45 } },
  // chapter 4: the light a storm has before it: a bruise of a sky, and the sun let down through it in ropes
  storm: { ...base,
    sun: [0.60, 0.36, 0.50], sunCol: [1.0, 0.78, 0.47], sunPow: 7.4, env: 0.74, storm: 0.55, wallFog: 6, shafts: 0.16, shaftsAt: 0.25,
    zen: [0.030, 0.052, 0.085], mid: [0.090, 0.130, 0.175], hor: [0.60, 0.50, 0.34], glow: [1.0, 0.74, 0.36], disc: [16, 12, 7], cloud: [0.74, 0.85], cloudCol: [0.60, 0.55, 0.45], cloudShade: [0.052, 0.070, 0.098],
    fogA: [0.115, 0.150, 0.190], fogB: [0.80, 0.62, 0.36], fog: [0.0052, 0.05, 0],
    sandA: [0.55, 0.385, 0.235], sandB: [0.32, 0.190, 0.105], rockA: [0.41, 0.235, 0.150], rockB: [0.165, 0.092, 0.066],
    grade: { lo: [0.86, 0.99, 1.14], hi: [1.05, 1.0, 0.92], sat: 1.12, con: 1.16, exp: 0.84 } },
  // chapter 5: noon. White rock, black shade, nothing in the sky
  morning: { ...base,
    sun: [0.42, 0.84, 0.34], sunCol: [1.0, 0.94, 0.84], sunPow: 7.4, env: 0.60, storm: 0.6, glint: 1.3,
    zen: [0.050, 0.17, 0.44], mid: [0.22, 0.42, 0.66], hor: [0.86, 0.88, 0.86], glow: [0.9, 0.86, 0.76], disc: [46, 44, 40], cloud: [0.22, 0.9], cloudCol: [1.1, 1.08, 1.02], cloudShade: [0.52, 0.58, 0.66],
    fogA: [0.60, 0.64, 0.66], fogB: [0.92, 0.88, 0.78], fog: [0.0036, 0.045, 0], air: 0.0009,
    sandA: [0.68, 0.50, 0.315], sandB: [0.50, 0.33, 0.185], rockA: [0.72, 0.565, 0.40], rockB: [0.40, 0.275, 0.175],
    grade: { lo: [0.92, 0.99, 1.08], hi: [1.02, 1.0, 0.97], sat: 1.14, con: 1.24, exp: 0.44 } },
  // chapter 6: the ground has gone dark, the sky has gone the colour of bone, and the only red thing in it is her
  blood: { ...base,
    sun: [0.16, 0.24, 0.95], sunCol: [1.0, 0.86, 0.68], sunPow: 4.6, env: 0.80, storm: 1, glint: 1.0,
    zen: [0.17, 0.185, 0.195], mid: [0.40, 0.40, 0.37], hor: [1.10, 0.96, 0.74], glow: [0.95, 0.78, 0.52], disc: [26, 22, 16], cloud: [0.70, 1.0], cloudCol: [0.95, 0.88, 0.74], cloudShade: [0.20, 0.205, 0.205],
    fogA: [0.40, 0.40, 0.375], fogB: [1.05, 0.88, 0.63], fog: [0.0052, 0.045, 0], dust: [0.34, 0.27, 0.19],
    sandA: [0.155, 0.125, 0.105], sandB: [0.066, 0.050, 0.043], rockA: [0.150, 0.118, 0.100], rockB: [0.045, 0.034, 0.031],
    grade: { lo: [0.94, 0.99, 1.06], hi: [1.03, 1.0, 0.94], sat: 1.10, con: 1.22, exp: 0.96 } },
};
