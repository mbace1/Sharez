// WHAT HANGS LOW OVER THE MIDDLE OF A RIVER: [metres down it, metres over the water], every six metres. Measured, never
// typed: node test/ceilings.cjs --write. The lens stays under them (view.js, _chase).
export const CEILINGS = {
  'kalja-kellunta': [[66,3.9],[72,5.2],[264,3.1],[276,3.1],[474,3.1],[480,3.3]],
  'dinosaur-valley': [[96,3.4],[138,5.5],[162,5.5],[168,5.5]],
  'the-nile': [[78,2.9],[96,3.5],[216,3.3],[276,3.8],[282,4.1],[312,3.6],[318,4.7],[360,3.6],[366,4.1],[372,3],[378,5.2],[384,3.4]],
  'vang-vieng': [[42,2.8],[48,5],[90,2.7],[102,5.6],[114,5.6],[120,3.2],[126,5.6],[138,2.7],[156,5.6],[168,5.6],[180,5.6],[186,2.7],[192,5.6],[204,5.6],[222,5.6],[234,5.6],[252,4.2],[276,3.6],[288,3.4],[294,3.4],[300,4],[318,3.4],[324,3.3],[330,3.9],[432,2.8],[438,2.8],[444,5.6],[492,4.5],[504,4.5],[516,4.4],[522,4.9],[528,4.5],[534,4.5],[540,4.5],[546,4.5],[558,4.5],[570,4.5],[582,4.5],[588,5],[594,4.5],[600,4.5],[606,4.5]],
  'west-coast': [[24,4.9],[48,5.1],[90,4.3],[114,4],[144,4.6],[156,4.9],[162,4.7],[168,3.3],[174,3.3],[180,3.5],[186,4],[222,3.9],[246,5],[486,4.3],[492,4.2],[510,4.7],[534,4.7],[558,4.7],[576,4.7],[600,4.7],[624,4.7]],
  'flooded-town': [[276,4.1],[282,4.1],[318,5.1],[336,5.4]],
  'venice': [[54,5.5],[72,2.7],[78,2.9],[120,2.8],[126,2.9],[168,2.7],[174,2.9],[216,2.8],[222,2.9],[348,5.4],[432,2.9],[504,5.2]],
  'the-big-falls': [[96,3.5],[192,2.8],[300,3.6],[318,3.9],[420,3.4],[456,3.8],[480,4],[498,2.8],[510,4],[540,3.5],[552,3.1],[558,2.8],[564,2.8],[576,3.1]],
};
const NEAR = 3.4, FAR = 9, CLEAR = .5;
/** how high over the water a lens may be at s, so that it passes under what is there and is on its way down before it */
export function ceiling(id, s) {
  let top = 99; for (const [at, h] of CEILINGS[id] || []) { const d = Math.abs(at - s); if (d < FAR) top = Math.min(top, h - CLEAR + Math.max(0, d - NEAR) * .8); } return top;
}
/** how far from the bank a lens keeps: where houses or walls stand in the water itself, clear of the signs and balconies on them */
export function keep(id, s, tall = 0) {
  if (id === 'flooded-town' || id === 'venice') return 3.3 - .8 * tall;           // an upright picture is narrow: further off and you would be out of it
  if (id === 'the-nile') return .8 + 1.6 * Math.max(0, Math.min(1, (s - 200) / 14, (396 - s) / 14));       // the tomb
  return .8;
}
