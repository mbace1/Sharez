// routes/looks.js — a time of day, as data. fx.js (sky, light, haze, dust) and
// post.js (the grade) read these; nothing about how the sand is shaped does.
//
//   sun       direction to the light, its colour and strength (the moon, at night)
//   hemi      sky colour, ground colour, strength        haze     fog colour, and [density, extra in a gust]
//   sky       zenith, middle, horizon away from and toward the light, cloud, halo, disc colours;
//             size = [outer, inner] cosines of the disc; stars 0..1
//   air       what the dust colours are multiplied by: dust is not lit by the scene, so night has to say so
//   grade     [shadows, highlights] colour multipliers    rays     how much the light smears
//   glint     how hard the grains of sand catch the light
//   lamps     whether pumps and headlamps light the ground

export const DAY = {
  // late afternoon: the sun low and ahead of you, so everything throws a long shadow back toward the lens
  sun: [-0.50, 0.27, 0.82], sunColor: 0xffc98a, sunPower: 4.3, hemi: [0xb9c9f2, 0xc8884e, 1.15],
  haze: 0xcf9d6c, fog: [0.0030, 0.0013], exposure: 0.92,
  sky: {
    zen: [0.10, 0.22, 0.52], mid: [0.40, 0.52, 0.74], away: [0.86, 0.60, 0.52], toward: [1.0, 0.70, 0.40],
    cloud: [0.22, 0.1364, 0.0924], halo: [1.0, 0.66, 0.34], disc: [9.0, 8.37, 7.2], size: [0.9988, 0.9996], stars: 0,
  },
  air: [1, 1, 1], grade: [[0.90, 0.97, 1.10], [1.09, 1.0, 0.86]], rays: 1, glint: 1.3, lamps: false,
};

export const NIGHT = {
  // a high three-quarter moon ahead of you: the same long shadows, in silver
  sun: [0.42, 0.40, 0.81], sunColor: 0xa9c4ff, sunPower: 2.5, hemi: [0x5d78c4, 0x2b2740, 1.25],
  haze: 0x1d2947, fog: [0.0046, 0.0012], exposure: 1.05,
  sky: {
    zen: [0.012, 0.022, 0.065], mid: [0.035, 0.060, 0.145], away: [0.05, 0.07, 0.15], toward: [0.12, 0.17, 0.30],
    cloud: [0.030, 0.040, 0.070], halo: [0.16, 0.22, 0.36], disc: [5.2, 5.6, 6.4], size: [0.99905, 0.99925], stars: 1,
  },
  air: [0.19, 0.26, 0.44], grade: [[0.92, 0.98, 1.10], [0.96, 1.0, 1.06]], rays: 0.5, glint: 0.16, lamps: true,
};
