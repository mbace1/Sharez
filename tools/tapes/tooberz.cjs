// TOOBERZ on the TV: four hits, each filmed from in front of the riders so you
// see their faces go.
//
// These are real CPU races. A seed always runs the same, so a moment is named
// by its seed and its step (the river runs at 60 steps a second). For each shot
// the page is loaded again with that seed, the game's own loop is taken off the
// clock, the race is stepped to just before the hit with __tz.debug.advance,
// and from there every filmed frame is: step, place the camera, draw.
//
// A value written [a, b] eases from a to b over the shot.
//   seed, course, at   which race, and the step the shot starts on
//   on                 the tubers the camera follows (their average)
//   deg, dist, h, fov  where the camera stands: 180 is dead ahead of them
//   right, up          metres they sit right of / above the middle of the frame
//   slow               [from frame, to frame, speed]: the hit, in slow motion

const SHOTS = [
  // under the dam: a paddle to the head
  { frames: 57, seed: 4, course: 'dam', at: 1436, on: [0, 3], deg: [165, 195], dist: [7.2, 6.2], h: [1.4, 1], right: .8, up: .2, slow: [16, 42, .4] },
  // GO, and somebody is thrown clean out of the pack
  { frames: 47, seed: 6, at: 181, on: [2], deg: [192, 172], dist: [7.4, 6], h: [2.3, 1.9], right: [.8, 2], up: .2, slow: [13, 40, .5] },
  // the wild duck is a mine
  { frames: 56, seed: 6, at: 2047, on: [4], deg: [196, 178], dist: [5.8, 6.4], h: [1.6, 1.1], right: .8, up: [.7, -.3], slow: [17, 48, .4] },
  // tossed off the blue tube, over the camera's shoulder
  { frames: 50, seed: 5, at: 2384, on: [1, 0], deg: [196, 172], dist: [6.8, 7.4], h: [1.4, 1.2], right: [.8, -.4], up: .2, slow: [15, 40, .4] },
];

// everything but the river, and the words the game shouts over a hit
const HIDE = '.arcade-home, #hud, #cards, #big, #split, #flash, #touch, .tag, .panel';

const DRAFT = process.argv.includes('--draft');         // the tool keeps every third frame: do not draw the others

async function load(p, s) {
  const url = new URL(`?seed=${s.seed}&post=1${s.course === 'dam' ? '&course=dam-break' : ''}`, p.page.url()).href;
  for (let k = 0; k < 6; k++) {
    await p.page.goto(url, { waitUntil: 'load' });
    await p.page.waitForFunction(() => window.__tz && __tz.mode === 'lobby', null, { timeout: 60000 });
    if (await p.eval(() => !!__tz.view.post)) break;    // a loaded machine can boot without the finishing pass
  }
  await p.hide(HIDE);
  await p.page.addStyleTag({ content: '.pop { font-size: 46px !important; -webkit-text-stroke-width: 9px !important; animation-play-state: paused !important; translate: 0 -70px; }' });
  await p.eval(() => { window.requestAnimationFrame = () => 0; });      // the game's loop ends here
  await p.page.waitForTimeout(200);
  await p.hold();
}

// in the page: start the race, run it to the shot, and leave window.__film(i, speed, draw)
function stage(s) {
  const v = __tz.view, cam = v.camera, at = {};
  const ease = (f, u) => (Array.isArray(f) ? f[0] + (f[1] - f[0]) * u * u * (3 - 2 * u) : f);
  let u = 0, dt = 1 / 30, eye = null, owed = 0, said = null, age = 0;
  function place() {
    const m = { x: 0, y: 0, z: 0 };
    for (const i of s.on) { const t = __tz.sim.tubers[i].rider.translation(); for (const k in m) m[k] += t[k] / s.on.length; }
    const k = eye ? 1 - Math.exp(-dt * 7) : 1;
    eye = eye || { ...m };
    eye.x += (m.x - eye.x) * k; eye.y += (m.y - eye.y) * k * .7; eye.z += (m.z - eye.z) * k;
    const a = ease(s.deg, u) * Math.PI / 180, d = ease(s.dist, u), r = ease(s.right || 0, u);
    const x = eye.x + Math.sin(a) * d, z = eye.z + Math.cos(a) * d;
    cam.position.set(x, Math.max(eye.y + ease(s.h, u), __tz.sim.water.height(x, z) + .55), z);
    const shake = v.shake * v.shake * .3, n = performance.now();
    cam.lookAt(eye.x - Math.cos(a) * r + Math.sin(n) * shake, eye.y + .3 - ease(s.up || 0, u) + Math.cos(n * 1.3) * shake, eye.z + Math.sin(a) * r);
    cam.fov = ease(s.fov || 42, u); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  }
  // the view moves its own camera and then builds the water in front of it, so ours goes in between
  // (the water is built as if from further upstream: the game never looks back this way)
  const water = v._updateWater.bind(v);
  v._updateWater = (t) => { place(); const z = cam.position.z; cam.position.z = z + 28; water(t); cam.position.z = z; v.bars = 0; };
  const shout = /DUNKED|BONK|SOAKED|QUACK|SPLOOSH|RAMMED|FLIPPED|WIPEOUT|OVERBOARD|KNOCKED/;
  window.__film = (i, speed, draw) => {
    u = i / (s.frames - 1); dt = speed / 30; owed += 2 * speed;
    const n = Math.floor(owed + 1e-6); owed -= n;
    if (n) __tz.debug.advance(n);
    const { render } = v.post;
    if (!draw) v.post.render = () => {};
    v.post.on = true; v.update(dt); v.post.render = render;
    // keep the first shout of the shot, above the heads; a copy, because the game's own is on a timer
    for (const el of document.querySelectorAll('.pop:not(.kept)')) {
      if (!said && draw !== null && shout.test(el.textContent)) { said = el.cloneNode(true); said.classList.add('kept'); said.style.top = Math.max(150, parseFloat(el.style.top)) + 'px'; el.after(said); }
      el.remove();
    }
    if (said) for (const a of said.getAnimations()) a.currentTime = (age += age < 150 || age > 290 ? 28 : 8);   // in fast, held to be read, out fast
  };
  __tz.debug.start([], 6);                              // nobody playing: CPU tubers only
  for (let left = s.at - 6; left > 0; left -= 60) __tz.debug.advance(Math.min(left, 60));
  for (let k = 0; k < 3; k++) { eye = null; window.__film(0, 1, null); }   // lets the spray and the camera settle
  eye = null; owed = 0;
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
  shots: SHOTS.map((s) => ({
    frames: s.frames,
    async setup(p) { await load(p, s); await p.eval(stage, s); },
    async frame(p, i) {
      const [a, b, v] = s.slow;
      await p.eval(([i, speed, draw]) => __film(i, speed, draw), [i, i >= a && i < b ? v : 1, !DRAFT || i % 3 === 0]);
    },
  })),
  still: 36,
};
