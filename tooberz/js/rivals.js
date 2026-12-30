// THE RACE FOR FIRST (v35). On a World Tour river, at Whitewater and Flash Flood, two of the computers are your
// RIVALS: they want to be where you are, a little in front, and the river gives them a little more or less water for
// it. The rest race for the places behind you and ease off when they are out in front of you. So a fair run ends
// second or third, and first is won in the last stretch, where the rivals stop being helped.
// With nobody on the couch, on Lazy River, on the older rivers and in Last One Afloat, none of this happens.
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

export const RIVAL = {
  want: [4, .5],              // m in front of you each would like to be
  near: 6,                    // m out of place at which they get all of the help
  help: .5,  ease: .42,       // of the current: the most more they get, and the most less
  pack: .42, slack: 2.5, by: 7,      // the others: how much less in front of you, from how many metres on, and over how many
  sprint: 70, fair: .7,      // the last metres, and what is left of the rivals' help in them
  flood: 1.25,                // Flash Flood: this much more of everything the rivals do
};

/** whichever two computers are furthest down the river: one goes in, the next one takes over */
export function rivalsOf(sim) {
  let a = null, b = null;
  for (const t of sim.tubers) { if (!t.bot || t.finished || t.out) continue; if (!a || t.s > a.s) { b = a; a = t; } else if (!b || t.s > b.s) b = t; }
  return [a, b];
}

/** a share of the current to add for this computer, this step */
export function rivalry(sim, t) {
  if (!t.bot || !sim.scuffle?.extra || sim.last || sim.river.pace === 'lazy' || !t.seated) return 0;
  let you = null; for (const o of sim.tubers) if (!o.bot && !o.out && (!you || o.s > you.s)) you = o;
  if (!you || you.finished) return 0;
  const k = rivalsOf(sim).indexOf(t), lead = t.s - you.s, left = sim.river.LENGTH - Math.max(you.s, t.s);
  if (k < 0) return -RIVAL.pack * clamp((lead - RIVAL.slack) / RIVAL.by, 0, 1);
  const out = clamp((RIVAL.want[k] - lead) / RIVAL.near, -1, 1), hard = sim.river.pace === 'flood' ? RIVAL.flood : 1;
  return out > 0 ? out * RIVAL.help * hard * (left < RIVAL.sprint ? RIVAL.fair : 1) : out * RIVAL.ease;
}
