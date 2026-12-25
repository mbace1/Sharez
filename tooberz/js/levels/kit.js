// Things more than one level uses, in simple shapes. Grey box: right size, right place, right colour.
import { box, ball, cyl, cone, limb, smooth } from '../parts.js?v=24';

export const spruce = (c = '#2f5f45', c2 = '#3c7450') => [cyl(0, .7, 0, .16, .8, .16, '#5b4435'), cone(0, 2.2, 0, 1.5, 1.3, 1.5, c), cone(0, 3.6, 0, 1.15, 1.2, 1.15, c2), cone(0, 5, 0, .75, 1.1, .75, c)];
export const birch = (c = '#9dbb45') => [limb([0, 0, 0], [.2, 4, 0], .13, '#e9e6dc', { top: .5 }), ball(.2, 4.3, 0, 1.15, 1.5, 1.15, c), ball(-.4, 3.3, .4, .8, .9, .8, c), box(.05, 1.3, .1, .14, .07, .05, '#3a3733'), box(.1, 2.3, .1, .12, .06, .05, '#3a3733')];
export const bush = (c = '#5c8a3c') => [ball(0, .35, 0, .8, .6, .8, c), ball(.6, .25, .2, .5, .42, .5, c)];
export const reeds = (c = '#a9a94e') => [0, 1, 2, 3, 4].map(i => cone(Math.sin(i * 2.4) * .3, .8, Math.cos(i * 2.4) * .3, .05, .9 + .2 * (i % 3), .05, c, { rz: Math.sin(i * 5) * .14 }));
export const stone = (c = '#8d8a82') => [ball(0, .1, 0, .9, .6, .75, c), ball(.6, 0, .3, .5, .4, .5, c)];
export const palm = (h = 5, c = '#5f9a3c') => [limb([0, 0, 0], [.5, h, 0], .2, '#9a7850', { top: .6 }), ...Array.from({ length: 7 }, (_, i) => { const a = i * .9, x = Math.cos(a), z = Math.sin(a); return limb([.5, h, 0], [.5 + x * 1.9, h - .3 - .3 * (i % 2), z * 1.9], .3, c, { top: .15, flat: 1 }); })];
export const house = (w, h, d, c, roof, trim = '#f4efe2') => [box(0, h, 0, w, h, d, c), box(0, 2 * h + .55 * w * .55, 0, w * .72, w * .06, d + .25, roof, { rz: 0 }),
  box(-w * .5, 2 * h + w * .28, 0, w * .62, .1, d + .3, roof, { rz: .55 }), box(w * .5, 2 * h + w * .28, 0, w * .62, .1, d + .3, roof, { rz: -.55 }), box(0, 2 * h + w * .18, 0, w * .5, w * .2, d * .98, c),
  box(0, h * .7, d + .03, .42, h * .7, .04, trim), box(-w * .58, h * 1.1, d + .03, .32, .4, .04, trim), box(w * .58, h * 1.1, d + .03, .32, .4, .04, trim)];
export const people = (n, seed = 1, colours = ['#e2574c', '#f2c14e', '#3f7fc1', '#f4f0e6', '#4c9c6b']) => Array.from({ length: n }, (_, i) => { const x = (i - (n - 1) / 2) * .62, z = Math.sin(i * 7.3 + seed) * .35, c = colours[Math.floor(i * 3 + seed) % colours.length]; return [box(x, .62, z, .17, .32, .12, c), ball(x, 1.12, z, .15, .16, .15, '#e8b893'), box(x, .16, z, .14, .18, .1, '#39405a')]; }).flat();
export const pier = (r, h, c) => [cyl(0, h / 2 - 2, 0, r, h / 2 + 2, r, c, { hard: 1 })];
/** the usual shore: the bed comes up to `low` metres above the water at the edge */
export const shore = (d, bed, low = .6) => -bed + (bed + low) * smooth(-2.8, 1.5, d);
/** 1 between a and b, easing in and out over w metres */
export const between = (s, a, b, w = 14) => smooth(a - w / 2, a + w / 2, s) * (1 - smooth(b - w / 2, b + w / 2, s));
export const steam = (c = '#f2f5f2', k = 1) => [ball(0, .8 * k, 0, 1 * k, .8 * k, 1 * k, c), ball(.5 * k, 2.3 * k, 0, 1.3 * k, 1.1 * k, 1.2 * k, c), ball(-.2 * k, 4.1 * k, .2, 1.7 * k, 1.3 * k, 1.5 * k, c)];
export const fern = (c = '#5c9440') => Array.from({ length: 7 }, (_, i) => { const a = i * .9, x = Math.cos(a), z = Math.sin(a); return limb([0, 0, 0], [x * 1.3, 1.1 - .3 * (i % 2), z * 1.3], .26, c, { top: .2, flat: 1 }); });
export const treeFern = (h = 4.6, c = '#4f8a3a') => [limb([0, 0, 0], [.3, h, 0], .24, '#5e4a38', { top: .7 }), ...Array.from({ length: 8 }, (_, i) => { const a = i * .785, x = Math.cos(a), z = Math.sin(a); return limb([.3, h, 0], [.3 + x * 2.1, h + .5 - .5 * (i % 2), z * 2.1], .36, c, { top: .12, flat: 1 }); })];
