// script.js: what comes when, in seconds. The whole ride can be read and retimed here.
//   ride side slot x | roof lane | iron lane | put kind | gap | hole (7 s away) | hat | jack | say words
// put kinds: low (jump), high (slide), left and right (the side that is blocked is the one on screen)
export const PLACES = { start: 0, posse: 17, tunnel: 32, jack: 62.5 };
const two = (t, a = 14, b = 19) => [[t, 'ride', 1, a, 3.3], [t + 0.3, 'ride', -1, b, 3.7]];
export const SCRIPT = [
  // learn one thing at a time, already at full speed
  [0.6, 'put', 'low'], [1.0, 'ride', 1, 15, 3.4], [3.4, 'put', 'high'], [4.6, 'ride', -1, 16, 3.4], [6.6, 'put', 'left'], [7.6, 'ride', 1, 17, 3.4], [8.0, 'roof', 1], [9.4, 'put', 'low'], [10.0, 'ride', -1, 15, 3.4], [10.4, 'roof', -1], [11.4, 'put', 'high'], [12.4, 'put', 'right'], [12.8, 'ride', 1, 18, 3.4], [13.0, 'gap'], [15.6, 'hat'],
  // the posse
  ...two(17), [18.6, 'put', 'low'], [19.6, 'ride', 1, 21, 3.4], [20.0, 'iron', 0], [21.0, 'put', 'high'], ...two(22.0, 15, 20), [23.4, 'roof', 1], [24.6, 'put', 'left'], [25.4, 'ride', 1, 17, 3.4], [25.8, 'put', 'low'], [26.2, 'roof', -1], [27.4, 'put', 'high'], [28.0, 'iron', 1], ...two(28.6, 20, 14), [30.2, 'put', 'right'], [31.0, 'ride', -1, 16, 3.4], [31.4, 'put', 'low'], [32.0, 'gap'],
  // the tunnel: in at noon, out at night
  [32.2, 'hole'], [35.4, 'roof', -1], [36.2, 'roof', 1], [37.0, 'put', 'high'], [38.2, 'roof', -1], [39.6, 'say', 'NIGHT TRAIN', 1.8], [40.0, 'roof', 1], [41.0, 'put', 'low'], [41.6, 'roof', -1], [42.8, 'iron', 0], [43.8, 'put', 'low'], [44.6, 'roof', 1], [45.6, 'put', 'high'], [47.0, 'hat'],
  // night
  ...two(48.5, 14, 19), [50.0, 'put', 'left'], [51.0, 'put', 'low'], ...two(52, 20, 15), [52.6, 'put', 'high'], [53.4, 'roof', 0], [54.6, 'put', 'right'], [55.2, 'ride', -1, 16, 3.4], [55.6, 'put', 'high'], [56.0, 'iron', -1], [57.0, 'gap'], [57.4, 'ride', 1, 15, 3.4], [58.6, 'ride', -1, 19, 3.4], [59.4, 'put', 'low'], [61.0, 'hat'],
  // Iron Jack
  [62.5, 'jack'],
].sort((a, b) => a[0] - b[0]);
