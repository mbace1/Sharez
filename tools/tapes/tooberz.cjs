// TOOBERZ on the TV: the World Tour through the game's own camera, one shot for
// each river, in tour order.
//
// These are real races. A seed always runs the same, so a moment is named by its
// seed and its step (the river runs at 60 steps a second). Player one's seat is
// steered by the game's own CPU brain, plus hands that go looking for a grab.
// For each shot the page is loaded again with that seed, the race is stepped to
// a little before the moment, and from there the game's own loop runs on the
// tape's clock, hit-stop and all.

const SHOTS = [
  { frames: 38, course: 'kalja-kellunta', seed: 205, at: 4050 },   // Finland: the birds take the castle on
  { frames: 38, course: 'dinosaur-valley', seed: 205, at: 2110 },  // the flyer comes down over the herd
  { frames: 38, course: 'the-nile', seed: 202, at: 1990 },         // the Sphinx puts a paw in
  { frames: 38, course: 'west-coast', seed: 206, at: 4134 },       // a ride on the whale
  { frames: 38, course: 'flooded-town', seed: 202, at: 5160 },     // the town has gone neon
  { frames: 38, course: 'the-big-falls', seed: 205, at: 4470 },    // over the big one
];
const LEAD = 40;                              // pictures run unfilmed first, so spray and camera settle

// everything but the river, and the words the game shouts over a hit
const HIDE = '.arcade-home, #hud, #cards, .card, #big, #split, #flash, #touch, #recovery, #results, #graphics-mode, .tag, .wob, .panel';

async function load(p, s) {
  const url = new URL(`?seed=${s.seed}&post=1&course=${s.course}`, p.page.url()).href;
  for (let k = 0; k < 6; k++) {
    await p.page.goto(url, { waitUntil: 'load' });
    await p.page.waitForFunction(() => window.__tz && __tz.mode === 'lobby', null, { timeout: 120000 });
    await p.page.waitForFunction(() => !__tz.view.lookReady || __tz.view.lookReady(__tz.R), null, { timeout: 60000 }).catch(() => {});      // a river's real drawing comes in its own file
    if (await p.eval(() => !!__tz.view.post)) break;    // a loaded machine can boot without the finishing pass
  }
  await p.hide(HIDE);
  await p.hold();
  await p.eval(stage, { at: s.at, lead: LEAD });
  await p.run(LEAD * 1000 / 30);
  await p.eval(() => __show(true));
}

// in the page: start the race with somebody who came to fight in seat one, and run it to just before the shot
function stage({ at, lead }) {
  const v = __tz.view, r = v.renderer, draw = r.render.bind(r), post = v.post && v.post.render.bind(v.post);
  window.__show = (on) => { r.render = on ? draw : () => {}; if (v.post) v.post.render = on ? post : () => {}; };
  __show(false);
  __tz.debug.start(['kb1'], 5);
  const sim = __tz.sim, step = sim.step.bind(sim), h = { cool: 1, hold: 0, lane: 0, laneT: 1, ax: 0, az: -1 };
  function hands(t, n) {
    if (sim.phase !== 'run' || t.finished || !t.seated) return;
    n.grab = false;
    const p = t.rider.translation(), live = sim.tubers.filter((o) => o !== t && !o.finished && o.seated);
    const go = (o, k) => { const q = o.rider.translation(), dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz) || 1; n.mx = dx / d * k; n.mz = dz / d * k; };
    if (t.grip) { const g = t.grip; n.hop = false; h.rest = sim.clock + 2; go(g.other, -1); n.grab = !(g.age > (h.wait ||= 1.15) && sim.scuffle.card(t) === 'LET GO!') && g.age < 1.9; return; }
    h.wait = .95 + (sim.clock * 7 % 1) * .5;
    if (t.grippedBy) { n.hop = false; return; }
    const R = sim.river, wild = R.rapid(t.s) > .8 || R.DROPS.some(([d]) => d - t.s > -3 && d - t.s < 12);
    let best = null, bd = 9;
    for (const o of live) { const q = o.rider.translation(), d = Math.hypot(q.x - p.x, q.z - p.z) + (sim.scuffle.ready(o) ? -2 : 0); if (d < bd && !o.grip && !o.grippedBy) { bd = d; best = o; } }
    if (best && !wild && !(h.rest > sim.clock)) { go(best, 1); if (bd < 3) n.grab = true; }
    else if (!wild && live.length && live.every((o) => o.s < t.s + 1)) n.mz = Math.max(n.mz, -.15);
  }
  let steps = 0;
  sim.step = (inputs = []) => { inputs = inputs.slice(); const t = sim.tubers[0]; t.bot = h; const n = sim._bot(t); t.bot = null; hands(t, n); inputs[0] = n; steps++; return step(inputs); };
  while (steps < at - 2 * lead) __tz.debug.advance(2);
}

module.exports = {
  async start(p) {
    // sparks and spray fall the same way every time
    await p.page.addInitScript(() => { let a = 12345; Math.random = () => (a = (a * 48271) % 2147483647) / 2147483647; });
    // the finishing pass adds film grain, which is most of the bits in a small film: leave it off
    await p.page.route('**/tooberz/js/post.js*', async (r) => {
      const res = await r.fetch();
      await r.fulfill({ response: res, body: (await res.text()).replace('- 0.5) * 0.035', '- 0.5) * 0.0') });
    });
  },
  shots: SHOTS.map((s) => ({ frames: s.frames, setup: (p) => load(p, s) })),
  still: 3,
};
