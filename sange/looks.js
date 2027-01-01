// The same clearing in another season. Each of these is a direction, not a skin: the
// air, what the trees are holding, what is lying on the ground and what is coming down.
// `?look=maple` and so on. `air` is laid over every hour in place.js.
const FLOWER = [[345, 64, 66], [348, 70, 85], [350, 70, 92]];
const BASE = { name: 'Blossom in the mist', air: {}, flower: FLOWER, spread: [5, -14, 8], core: 'hsl(338,60%,46%)', leaf: false, crown: 0xf0dce0, fallen: null, snow: 0, flake: { color: [.92, .56, .62], grav: .85, size: 1, rate: 1 }, plume: [1, 1, 1], grass: [1, 1, 1], ink: 0, flood: null, rain: 0 };
export const LOOKS = {
  blossom: {},
  maple: { name: 'Burning maples', air: { fog: 0xbf9a78, glow: [1.5, .74, .26], sky: 0xd6b48c, gnd: 0x5a3a22, hemi: 1.15, sun: 0xffb45e, sunI: 6.2, el: .30, rim: 0xffc890, rimI: 1.2, low: .42, near: 8.6, far: 31, exp: .98, tint: [1.03, .99, .94], lamp: 8 },
    flower: [[8, 88, 26], [14, 92, 42], [30, 94, 54]], spread: [16, 0, 8], core: 'hsl(12,80%,24%)', leaf: true, crown: 0xffe6d0, fallen: [1.15, .36, .07], flake: { color: [1.0, .30, .06], grav: 1.1, size: 1.35, rate: .9 }, plume: [1.05, .86, .56], grass: [2.1, 1.35, .7] },
  snow: { name: 'Red on white', air: { fog: 0xb9c3d0, glow: [.34, .33, .36], sky: 0xcfdcf0, gnd: 0x8d97a8, hemi: 1.35, sun: 0xf2f0ff, sunI: 2.5, el: .52, rim: 0xc4d6ff, rimI: 1.0, low: .62, near: 7.8, far: 28, exp: .93, tint: [.98, 1, 1.03], lamp: 14 },
    flower: [[352, 92, 26], [354, 94, 38], [356, 90, 48]], spread: [4, 0, 8], core: 'hsl(44,90%,58%)', crown: 0xffd8d4, fallen: [1.25, .05, .06], snow: 1, flake: { color: [.86, .90, .98], grav: .75, size: .8, rate: 3.4 }, plume: [.72, .74, .80], grass: [.8, .75, .8] },
  moon: { name: 'The drowned shrine', air: { fog: 0x2c3d56, glow: [.22, .34, .56], sky: 0x6d8cc0, gnd: 0x18202e, hemi: .95, sun: 0xbcd2ff, sunI: 4.2, el: .62, rim: 0x86a8ff, rimI: 2.2, low: .50, near: 7.4, far: 25, exp: 1.16, tint: [.95, 1, 1.05], lamp: 34 },
    flower: [[226, 22, 72], [230, 30, 88], [230, 30, 95]], spread: [6, 0, 5], core: 'hsl(230,20%,60%)', crown: 0xdfe6ff, fallen: [.52, .58, .74], flake: { color: [.62, .70, .92], grav: .7, size: 1, rate: .7 }, plume: [.62, .74, 1.0], grass: [.6, .8, 1.1], flood: .035 },
  storm: { name: 'Black rain', air: { fog: 0x4c5c56, glow: [.16, .22, .19], sky: 0x84a094, gnd: 0x222a24, hemi: 1.05, sun: 0xcfe4d8, sunI: 2.6, el: .66, rim: 0xb4e0d0, rimI: 1.8, low: .72, near: 6.8, far: 23, exp: 1.3, tint: [.96, 1.02, .98], lamp: 30 },
    flower: [[118, 40, 14], [112, 42, 24], [96, 40, 34]], spread: [10, 0, 6], core: 'hsl(100,40%,16%)', leaf: true, crown: 0xc8e0c0, fallen: [.075, .10, .035], flake: { color: [.20, .28, .12], grav: 2.4, size: 1.1, rate: .5 }, plume: [.40, .48, .38], grass: [.9, 1.3, .8], rain: 1 },
  ink: { name: 'Ink, and one red', air: { fog: 0xc6c4be, glow: [.30, .29, .27], sky: 0xd8d8d8, gnd: 0x4c4a48, hemi: 1.0, sun: 0xffffff, sunI: 3.4, el: .5, rim: 0xffffff, rimI: .5, low: .62, near: 6.6, far: 21, exp: 1.0, tint: [1, 1, 1], lamp: 6 },
    flower: [[0, 0, 5], [0, 0, 14], [0, 0, 26]], spread: [0, 0, 8], core: 'hsl(0,0%,4%)', crown: 0xffffff, fallen: [.42, .41, .39], flake: { color: [.06, .06, .06], grav: .85, size: .9, rate: .6 }, plume: [.5, .5, .5], grass: [.5, .5, .5], ink: 1 },
};
export const LOOK = { ...BASE, ...(LOOKS[typeof location === 'undefined' ? '' : new URLSearchParams(location.search).get('look')] || {}) };
