// body.mjs: the drifter's bones, the way js/rig.js has them. Facing +z, left is +x, arms down.
export const BONES = [
  ['hips', null, 0, 0.97, 0], ['spine', 'hips', 0, 1.10, 0], ['chest', 'spine', 0, 1.28, 0], ['neck', 'chest', 0, 1.52, 0], ['head', 'neck', 0, 1.60, 0],
  ['claL', 'chest', 0.04, 1.455, 0], ['armL', 'claL', 0.222, 1.43, 0], ['foreL', 'armL', 0.230, 1.165, 0], ['handL', 'foreL', 0.230, 0.91, 0],
  ['claR', 'chest', -0.04, 1.455, 0], ['armR', 'claR', -0.222, 1.43, 0], ['foreR', 'armR', -0.230, 1.165, 0], ['handR', 'foreR', -0.230, 0.91, 0],
  ['legL', 'hips', 0.104, 0.93, 0], ['shinL', 'legL', 0.104, 0.505, 0], ['footL', 'shinL', 0.104, 0.09, 0], ['toeL', 'footL', 0.104, 0.03, 0.135],
  ['legR', 'hips', -0.104, 0.93, 0], ['shinR', 'legR', -0.104, 0.505, 0], ['footR', 'shinR', -0.104, 0.09, 0], ['toeR', 'footR', -0.104, 0.03, 0.135],
];
