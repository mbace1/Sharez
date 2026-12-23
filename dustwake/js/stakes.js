// stakes.js — light things that stand in the sand so that you can see what goes by
// underneath: fence posts, survey flags, boards on the ground. They shake, lean and
// fall over as the ridge passes. A chapter places them; worm.js sets them going.
export function createStakes({ G, scene, models, physics, land, flock }) {
  void G; void scene; void models; void physics; void land; void flock;
  return {
    /** a line of posts through [[x, z], ...]; kind: 'fence' | 'flag' | 'board' */
    row(points, { kind = 'fence', every = 2.6 } = {}) { void points; void kind; void every; },
    /** something big went by at (x, z), heading that way: r is how wide, k how hard, 0..1 */
    pass(x, z, r, k, yaw) { void x; void z; void r; void k; void yaw; },
    update() {}, draw() {},
    /** back up, for another try */
    reset() {}, dispose() {},
  };
}
