// How much picture this machine is asked for. There are five amounts of it, from everything to very
// little, and each is a whole picture: how many dots, how many samples to a dot, how fine the shadows
// and the fog. The first time, the machine is timed while the page loads. After that the frames
// themselves say it: late for two seconds running and it goes down, two at a time if it is far off.
//
// After a long quiet stretch it goes back up one, and where that was a mistake it does not go again that night.
// A tablet on low power draws 30 pictures a second whatever is asked of it: when three steps down
// have changed nothing, the trouble was not the picture, and it settles in the middle.
//
// No page, no three.js in here: test/tier.cjs runs it with a clock of its own.
export const LEVELS = {
  slate: [{ px: 3.0e6, ms: 4, sh: 2048, fog: 3, grass: 1 }, { px: 2.1e6, ms: 4, sh: 2048, fog: 4, grass: 1 }, { px: 1.5e6, ms: 4, sh: 1024, fog: 4, grass: .6 }, { px: 1.0e6, ms: 2, sh: 1024, fog: 5, grass: .4, rest: 1 }, { px: .62e6, ms: 0, sh: 512, fog: 5, grass: .25, rest: 1 }],
  phone: [{ px: 1.25e6, ms: 4, sh: 1024, fog: 4, grass: 1 }, { px: .95e6, ms: 4, sh: 1024, fog: 4, grass: .8 }, { px: .72e6, ms: 2, sh: 1024, fog: 5, grass: .6, rest: 1 }, { px: .5e6, ms: 2, sh: 512, fog: 5, grass: .4, rest: 1 }, { px: .36e6, ms: 0, sh: 512, fog: 5, grass: .25, rest: 1 }],
  desk: [{ px: 3.69e6, ms: 4, sh: 2048, fog: 3, grass: 1 }, { px: 2.4e6, ms: 4, sh: 2048, fog: 3, grass: 1 }, { px: 1.6e6, ms: 4, sh: 1024, fog: 4, grass: .7 }, { px: 1.0e6, ms: 2, sh: 1024, fog: 5, grass: .5, rest: 1 }, { px: .6e6, ms: 0, sh: 512, fog: 5, grass: .25, rest: 1 }],
};
const mid = a => [...a].sort((x, y) => x - y)[a.length >> 1];

export function createTier({ last = 4, at = 1, onStep = () => {} } = {}) {
  let now = at, gaps = [], skip = 40, good = 0, roof = -1, tried = false, first = 0, downs = 0, locked = false;
  const go = (to, why) => { to = Math.max(0, Math.min(last, to)); if (to === now) return; now = to; gaps = []; skip = 12; good = 0; onStep(now, why); };
  return {
    get at() { return now; }, get locked() { return locked; },
    pick(to) { locked = false; roof = -1; downs = 0; tried = false; go(to, 'asked'); },
    // one gap between two pictures, in milliseconds
    feed(ms) {
      if (locked || !(ms > 0) || ms > 1000) { gaps = []; skip = Math.max(skip, 6); return; }          // a tab coming back is not a slow machine
      if (skip > 0) { skip--; return; }
      gaps.push(ms); const sum = gaps.reduce((a, b) => a + b, 0), m = mid(gaps);
      if (sum < 1600 && gaps.length < 90) { if (!(m > 45 && gaps.length >= 12)) return; }          // at twenty a second nobody waits two seconds to be sure
      const poor = m > 19 || gaps.filter(g => g > 21).length > gaps.length * .3; gaps = [];
      if (poor) {
        good = 0; if (tried) { roof = now; tried = false; } if (!downs++) first = m;
        if (downs >= 3 && m > 30 && m < 36 && first < 36) { locked = true; now === 2 || go(2, 'power'); return; }          // thirty, and thirty, and thirty
        go(now + (m > 30 ? 2 : 1), 'late');
      } else if ((good += sum) > (tried ? 20000 : 45000)) { good = 0; if (tried) tried = false; else if (now - 1 > roof && now > 0) { go(now - 1, 'room'); tried = true; } }
    },
  };
}
// from how long one picture took at `at`, where to begin: what costs four times as many dots costs about four times as much
export function begin(levels, at, ms, room = 8.5) { const cost = i => ms * (.25 + .75 * levels[i].px * (1 + levels[i].ms * .12) / (levels[at].px * (1 + levels[at].ms * .12))); let i = 0; while (i < levels.length - 1 && cost(i) > room) i++; return i; }
