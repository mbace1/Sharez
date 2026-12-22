// DUSTWAKE on the TV: a dredger comes up under a running man, dynamite, and
// the same thing by moonlight.
//
// The runner is driven by the fake pad. Each shot is staged first (where he
// stands, where the dredger is and that it is already after him) through
// window.__dustwake; in the first and last the dredger hunts and breaches by
// itself from there, in the dynamite shot the moment it comes up is cued.
// ?post=1 keeps the finishing pass on: at 30 frames a second of tape the game
// would think the machine is slow and drop it.

const only = process.env.SHOT && process.env.SHOT.split(',');
const ready = async (p) => {
  await p.page.waitForFunction(() => window.__dustwake && window.__dustwake.ready, null, { timeout: 60000 });
  await p.hide('#hud, #touch, .ov');
  await p.eval(() => {
    let s = 7; Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const G = window.__dustwake;
    /** the runner at (x, z) facing yaw, the lens where we want it */
    window.stand = (cp, x, z, yaw, cam) => {
      G.warp(cp); G.player.place(x, z, yaw); G.player.god = true;
      for (const w of G.worms) { w.x = 50; w.z = -20; w.state = 'patrol'; w.alert = 0; w.amp = 0; }
      G.cam(...cam);
    };
    /** dredger i at (x, z), already on the runner's footsteps */
    window.hunt = (i, x, z) => {
      const w = G.worms[i], P = G.player;
      Object.assign(w, { x, z, dir: Math.atan2(P.x - x, P.z - z), state: 'hunt', t: 0, alert: 3, ix: P.x, iz: P.z, iS: 1, iAge: 0, iKind: 'step', speed: 10.4, amp: 0.62, sinceLunge: 9 });
    };
    /** the same, by where it shows: on a line across the lens from the left, `out` metres past the runner,
        `tilt` toward us, `run` metres still to go */
    window.from = (i, out, tilt, run) => {
      const P = G.player, y = G.camYaw, f = [Math.sin(y), Math.cos(y)], r = [-f[1], f[0]];
      const e = [r[0] - f[0] * tilt, r[1] - f[1] * tilt], L = Math.hypot(...e);
      hunt(i, P.x + f[0] * out - e[0] / L * run, P.z + f[1] * out - e[1] / L * run);
      G.worms[i].dir = Math.atan2(e[0], e[1]);
    };
  });
};
const stick = (p, x, y, more = {}) => p.pad({ axes: [x, y, more.rx || 0, more.ry || 0], ...more });
const log = (p, i) => process.env.LOG && i % 6 === 0 && p.eval(() => JSON.stringify({ ...__dustwake.info().worms[0], ...(({ x, z }) => ({ px: x, pz: z }))(__dustwake.player), w1: __dustwake.worms[1].state, dyn: __dustwake.player.dyn, st: __dustwake.dynamite.sticks.map((q) => [q.p.x | 0, q.p.z | 0, !!q.inside, q.fuse]) })).then((s) => console.log(i, s));

const shots = {
  // the Pan, late light: the swell, he turns and runs at us, and it goes up behind him
  pan: {
    frames: 84,
    async setup(p) {
      await p.eval(() => { stand(1, 2, 141, 2.5, [2.5, 0.1, 10.5]); __dustwake.player.speed = 6.4; from(0, 4, 0.4, 10); });
      await stick(p, 0, -1); await p.eval(() => __dustwake.step(46)); await p.eval(() => __dustwake.snap());
    },
    async frame(p, i) { await stick(p, i > 6 ? -0.25 : 0, i > 6 ? 1 : -1, { rx: i > 33 && i < 46 ? 0.35 : 0 }); await log(p, i); },
  },
  // off the end of the ledge, into the sun: a stick is burning down there already, he throws the next, and
  // the dredger comes up between them. It starts as the stick leaves his hand (no aiming marks)
  boom: {
    frames: 27,
    async setup(p) {
      await p.eval(() => { const G = __dustwake; stand(2, -0.5, 243.6, -0.35, [-0.35, 0.17, 8]); G.player.dyn = 3; G.dynamite.range = 11; G.step(2); });
      await stick(p, 0, 0, { a: 1 }); await p.eval(() => __dustwake.step(24));
      await stick(p, 0, 0); await p.eval(() => { __dustwake.step(40); __dustwake.cam(-0.16, 0.19, 7.6); __dustwake.dynamite.range = 11; });
      await stick(p, 0, 0, { a: 1 });
      await p.eval(() => {
        const G = __dustwake, w = G.worms[0];
        G.step(21); w.dir = -0.55 - 1.57 - 0.5; w.startLunge(-7.9, 258.8, G);
        G.step(15); G.snap();
      });
      await stick(p, 0, 0);
    },
    async frame(p, i) { await log(p, i); },
  },
  // the same take, half speed while the jaws come up past the sun. It ends with them whole in the frame, a
  // moment before the first stick goes off inside it: dead, a dredger is suddenly a hump in the sand
  jaws: { frames: 17, speed: 0.5 },
  // PUMP LINE, by the moon: it has gone to the thumper, and he has not waited. Once it is over
  // he bears off to our right, which keeps a telegraph pole out of the near left; past frame 90 bones come in
  night: {
    frames: 90,
    async setup(p) {
      await p.page.goto(p.page.url().replace('wells', 'pumpline'), { waitUntil: 'load' });
      await p.hide('.arcade-home'); await ready(p); await p.hold(); await enter(p);
      await p.eval(() => {
        const G = __dustwake, m = G.world.pumps[1];
        stand(1, 20.8, 96.5, 0.5, [0.5, 0.1, 7]); m.start(); G.player.speed = 6.4;
        from(0, 11.5, 0.1, 8); Object.assign(G.worms[0], { ix: m.x, iz: m.z, iKind: 'pump', iS: 3 });
        G.cam(0.62, 0.1, 7.4);
      });
      await stick(p, 0, 1); await p.eval(() => { __dustwake.step(50); __dustwake.snap(); });
    },
    async frame(p, i) { await stick(p, i > 34 ? 0.66 : 0, i > 34 ? 0.75 : 1); await log(p, i); },
  },
};
async function enter(p) { await p.pad({}); await p.eval(() => __dustwake.step(10)); await p.press('Enter', 100); await p.eval(() => __dustwake.step(260)); }

module.exports = {
  url: '?post=1&route=wells',
  ready,
  start: enter,
  shots: Object.entries(shots).filter(([k]) => !only || only.includes(k)).map(([, s]) => s),
  still: 66,
};
