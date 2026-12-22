// TOKO DROP 2.0 on the TV: three worlds, a crowd in each, a dash through it, a boss.
//
// Played through the game's own seam (window.__toko): `capPlay(think, seed)`
// hands the pad to a player of our own on a fixed seed, as the game's clip
// scripts do, and `start(mode, { resume })` opens a run at a later world.
// in the page: a player who weaves, shoots the nearest gel, and dashes at the
// thickest line of them (or, on the frames in `dash`, whether or not it is thick)
function player() {
  const d = window.__toko;
  window.__film = {
    dash: [], n: 0, want: null, log: [],
    think(w) {
      const F = window.__film, h = w.hero, gels = w.gels.filter((g) => g.alive && g.state === 'active');
      w.pk.bounty = { arm: false, id: null, t: 0 };   // no BOUNTY tag: words over the floor are noise at this size
      const near = gels.slice().sort((a, b) => Math.hypot(a.x - h.x, a.z - h.z) - a.r - (Math.hypot(b.x - h.x, b.z - h.z) - b.r));
      const boss = F.boss && gels.find((g) => g.isBoss), aimAt = near.find((g) => g !== boss) ?? near[0];   // (a boss under fire flashes white all the time: shoot its court)
      let want = F.want ?? { x: 0, z: 0 };
      if (F.circle) { const a = F.circle.a += 0.09; want = { x: F.circle.x + Math.cos(a) * 5.5, z: F.circle.z + Math.sin(a) * 4.5 }; }
      if (boss) { const l = Math.hypot(h.x - boss.x, h.z - boss.z) || 1; want = { x: boss.x + (h.x - boss.x) / l * 3.8, z: boss.z + (h.z - boss.z) / l * 3.8 }; }
      let best = null, bs = -1e9;
      for (let i = 0; i < 17; i++) {
        const a = i / 16 * Math.PI * 2, k = i === 16 ? 0 : 1, mx = Math.cos(a) * k, mz = Math.sin(a) * k;
        let s = 0;
        for (const t of [0.08, 0.18, 0.32, 0.5]) {
          const x = h.x + mx * 9 * t, z = h.z + mz * 9 * t;
          for (const b of w.bullets) if (!b.hero && !b.dead) { const q = Math.hypot(b.x + b.vx * t - x, b.z + b.vz * t - z); if (q < 1.3) s -= (1.3 - q) * 14; }
          for (const g of gels) { const q = Math.hypot(g.x - x, g.z - z) - g.r; if (q < 2.2) s -= (2.2 - q) * 7; }
          s -= Math.max(0, Math.abs(x) - w.hx + 1.5) * 8 + Math.max(0, Math.abs(z) - w.hz + 1.5) * 8;
        }
        s -= Math.hypot(h.x + mx * 3 - want.x, h.z + mz * 3 - want.z) * 0.9;
        if (F.last) s += (mx * F.last[0] + mz * F.last[1]) * 1.2;
        if (s > bs) { bs = s; best = [mx, mz]; }
      }
      F.last = best;
      let [mx, mz] = best, dash = false;
      // from each frame in `dash` on: the first good line, or whatever there is 14 frames later
      if (F.n >= F.dash[0] && !(h.dash > 0) && !(h.dashCd > 0)) {
        let bc = -1, bx = 0, bz = 0;
        for (let i = 0; i < 48; i++) {
          const a = i / 48 * Math.PI * 2, x = Math.cos(a), z = Math.sin(a), ex = h.x + x * 5.2, ez = h.z + z * 5.2;
          let c = Math.abs(ex) > w.hx - 1 || Math.abs(ez) > w.hz - 1 ? -2 : 0;
          for (const g of gels) { const u = (g.x - h.x) * x + (g.z - h.z) * z, v = Math.abs((g.z - h.z) * x - (g.x - h.x) * z); if (u > 0 && u < 5.4 && v < g.r + 0.5) c += g.isBoss ? 6 : 1; }
          if (c > bc) { bc = c; bx = x; bz = z; }
        }
        if (bc >= (F.boss ? 6 : 3) || F.n >= F.dash[0] + 14) { mx = bx; mz = bz; dash = true; F.log.push(`dash@${F.n} through ${bc}`); F.dash.shift(); F.dashed = F.n; F.quiet = false; }
      }
      if (F.hits !== undefined && w.hits > F.hits) F.log.push(`HIT@${F.n}`);
      F.hits = w.hits; F.n++;
      const ax = aimAt ? aimAt.x - h.x : 1, az = aimAt ? aimAt.z - h.z : 0, l = Math.hypot(ax, az) || 1;
      return { mx, mz, ax: ax / l, az: az / l, aim: true, fire: !F.quiet, dash };
    },
  };
}

// open a run at a world and let its crowd gather with the gun quiet
const open = (o) => async (p) => {
  const r = await p.eval((o) => {
    const d = window.__toko, F = window.__film;
    d.capPlay(F.think, o.seed);
    d.camera.zoom = 1; d.camera.clearViewOffset();   // as the game left it: start() fits its view to the camera it finds
    d.start(o.mode ?? 'arcade', { resume: { world: o.world, lives: 3, score: 41200, weapon: o.gun ? { fam: o.gun, level: o.level ?? 2 } : null, dashLevel: 2, heat: 3 } });
    const w = d.world, h = w.hero;
    if (o.boss) d.bossWave();
    else if (o.wave) { w.dir.wave = o.wave - 1; w.dir.gapT = 1e-9; }
    h.grace = 1e9; h.fireCd = 1e9;
    d.advance(o.gather);
    if (o.at) { h.x = h.px = o.at[0]; h.z = h.pz = o.at[1]; }
    const B = o.near && w.gels.find((g) => g.isBoss);
    if (B) { h.x = h.px = B.x + o.near[0]; h.z = h.pz = B.z + o.near[1]; }
    h.fireCd = 0; h.grace = o.grace ?? 0;
    Object.assign(F, { n: 0, dash: [...(o.dash ?? [])], want: o.want ? { x: o.want[0], z: o.want[1] } : null, boss: !!o.boss, last: null, log: [], hits: undefined, dashed: -99, circle: null, quiet: !!o.hush });
    // closer than a run is played from, and the hero right of the middle: the launcher's words are on the left
    d.camera.zoom = o.zoom ?? 1.35;
    d.camera.setViewOffset(innerWidth, innerHeight, -(o.right ?? 90), 0, innerWidth, innerHeight);
    return [w.wave, w.gels.map((g) => `${g.kind}${g.isBoss ? '*' + g.hp : ''}`).join(' '), w.over];
  }, o);
  console.log(`world ${o.world}:`, JSON.stringify(r));
  await p.run(o.pre ?? 100);
};
const tell = (n) => async (p, i) => { if (i === n - 1) console.log(await p.eval(() => { const w = __toko.world; return JSON.stringify({ log: __film.log, left: w.gels.map((g) => g.kind + (g.isBoss ? g.hp : '')).join(' '), kills: w.kills, state: __toko.state }); })); };

const shots = [
  { frames: 58, setup: open({ world: 1, wave: 5, seed: 17, gather: 20, gun: 'spread', want: [2, 0], dash: [10, 40], pre: 330, grace: 1.4 }), frame: tell(58) },
  { frames: 66, setup: open({ world: 7, wave: 51, seed: 48, gather: 16, gun: 'spread', hush: 1, grace: 2.3, want: [2, 0], dash: [12, 40] }), frame: tell(66) },
  // The boss: one dash through the middle of it, and it goes up. An ENDURANCE
  // boss is outlasted, so its clock is run out as the dash lands. Its own two
  // seconds of dying are cut to half of one, and lit steadily in its own colour:
  // the game strobes it white faster and faster, which full screen is unpleasant.
  { frames: 86, async setup(p) {
    await open({ world: 5, boss: true, seed: 3, gather: 5, gun: 'spread', hush: 1, near: [-4.2, -1.6], grace: 3, dash: [], pre: 200, zoom: 1.45, right: -60 })(p);
    await p.eval(async () => {
      const { TUNING: T } = await import('./js/tuning.js?v=188'), F = window.__film, w = window.__toko.world, h = w.hero, b = w.gels.find((g) => g.isBoss);
      Object.assign(T.bossDeath, { dur: 0.5, flash: [0.7, 0.7], whiten: 0, crackEvery: 0.05, crackLen: 2.4, cracks: 9, crackGoo: { rad: 0.12, vol: 0.02 }, pops: [0.1, 0.22, 0.32, 0.4, 0.46] });
      T.death.jelly.max = 9;
      F.n = 0; F.boss = false; F.gone = false; F.weave = F.think;
      const l = Math.hypot(b.x - h.x, b.z - h.z), away = [(b.x - h.x) / l, (b.z - h.z) / l];
      F.think = (w) => {   // stand off, through the middle, and on out the far side
        const h = w.hero, b = w.gels.find((g) => g.isBoss), n = F.n++;
        if (n === 0) window.__toko.world.pk.bounty = { arm: false, id: null, t: 0 };
        if (b) { const d = Math.hypot(b.x - h.x, b.z - h.z) || 1, x = (b.x - h.x) / d, z = (b.z - h.z) / d;
          if (n < 10) { const k = n < 6 ? 0.55 : -0.5; return { mx: -z * k, mz: x * k, ax: x, az: z, aim: true, fire: false, dash: false }; }
          if (n === 10) { away[0] = x; away[1] = z; F.log.push(`dash@${n} d ${d.toFixed(1)}`); return { mx: x, mz: z, ax: x, az: z, aim: true, fire: false, dash: true }; }
          b.flash = Math.min(b.flash, 0.05); }
        const run = n < 34 ? 1 : 0.35;
        return { mx: away[0] * run, mz: away[1] * run, ax: away[0], az: away[1], aim: true, fire: false, dash: false };
      };
      window.__toko.capPlay(F.think);
    });
  }, async frame(p, i) {
    await p.eval((i) => { const F = window.__film, w = window.__toko.world, B = w.fight; if (i === 14 && B) { B.t = B.hold; F.log.push(`end@${F.n}`); } if (i % 6 === 0) { const b = w.gels.find((g) => g.isBoss); F.log.push([w.hero.x, w.hero.z, b?.x, b?.z, w.hx, w.hz].map((v) => +(v ?? 0).toFixed(1)).join()); } for (const t of window.__toko.actors.throes) t.v.mat.emissiveIntensity = 0.3; }, i);
    this.speed = i > 28 && i < 56 ? 0.6 : 1;
    await tell(86)(p, i);
  } },
];
module.exports = {
  url: '?nointro',
  async ready(p) { await p.page.waitForFunction(() => window.__toko?.ready, null, { timeout: 60000 }); },
  async start(p) {
    await p.hide('#hud, #hudr, #scorebox, #pausebtn, #banner, #card, #ver, #backend, #sticks');
    await p.eval(() => localStorage.setItem('toko2.gateUsed', '1'));   // no DASH THROUGH! tag
    await p.eval(player);
  },
  shots: process.env.ONLY ? [shots[process.env.ONLY]] : shots,
  still: 88,   // the ice crowd just burst, the hero in the middle of it
};
