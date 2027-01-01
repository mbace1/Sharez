// MOLT on the TV: a swarm coming over the wet floor by day, sunset in the freight yard with the
// robots, the staff corridor with only a flashlight, and the queen in the storm.
//
// The page's own loop is held and stepped from here, two ticks to a frame, so every take is the
// real game at its real speed. The player is steered: it turns towards the nearest one and fires.

const only = process.env.SHOT && process.env.SHOT.split(',');
const place = (p, o) => p.eval((o) => {
  const m = __molt, G = m.G; m.hold(true); m.save.learned = 1; Object.assign(m.opts, { tips: false, n: 1, level: o.level }); m.opts.crew[0] = 'warden'; m.begin(); m.step(20); G.pauseQuiet = true;
  const q = G.crew[0]; q.god = true; G.foes.clear(); m.K.setMood(m.moodFor(o.level, o.mood), 0); G.power(!o.dark, true);
  if (o.gun) { if (!q.guns.some((g) => g.id === o.gun)) G.give(q, o.gun); q.gun = o.gun; }
  q.x = o.at[0]; q.y = o.at[1]; q.z = m.nav.floor(q.x, q.y); q.yaw = o.at[2]; q.pitch = o.at[3] || -0.05; q.lampOn = !!o.lamp;
  const c = Math.cos(q.yaw), s = Math.sin(q.yaw);
  for (const [id, a, b] of o.foes) { const n = m.nav.near(q.x + c * a - s * b, q.y + s * a + c * b, 3); if (n < 0) continue; const x = q.x + c * a - s * b, y = q.y + s * a + c * b, z = m.nav.floor(x, y); if (Number.isFinite(z)) G.foes.spawn(id, x, y, z, { yaw: q.yaw + Math.PI }); }
  m.step(o.lead || 30); m.draw();
}, o);
// drawing the first frame builds every surface; wait for it here, not inside a screenshot
const settle = (p) => p.eval(() => { const g = __molt.K.renderer.getContext(); __molt.draw(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); });
const roll = (p, o) => p.eval((o) => {
  const m = __molt, G = m.G, q = G.crew[0]; let t = null, d = 1e9;
  for (const f of G.foes.list) if (!f.dead) { const e = Math.hypot(f.x - q.x, f.y - q.y); if (e < d) { d = e; t = f; } }
  if (t) { const w = (a) => Math.atan2(Math.sin(a), Math.cos(a)); q.yaw += w(Math.atan2(t.y - q.y, t.x - q.x) - q.yaw) * 0.13; q.pitch += (Math.atan2(t.z + t.def.tall * 0.5 - q.eye, d) - q.pitch) * 0.13; }
  m.input.bots[0] = () => ({ f: o.f || 0, r: o.r || 0, fire: !!o.fire, shot: !!o.fire }); m.step(2); m.draw();
}, o);
// a held look: two slow shots where the aim must not chase anything
const still = (p, o) => p.eval((o) => { const m = __molt, q = m.G.crew[0]; q.yaw = o.yaw; q.pitch = o.pitch; m.input.bots[0] = () => ({ f: o.f || 0, r: 0, fire: !!o.fire, shot: !!o.fire }); m.step(2); m.draw(); }, o);
const ring = (id, n, a, w) => Array.from({ length: n }, (_, i) => [id, a + (i % 3) * 1.3, (i / Math.max(1, n - 1) - 0.5) * w]);
const shots = {
  day: { frames: 66, setup: async (p) => { await place(p, { level: 'day', mood: 'clear', at: [3.4, 6.2, 0.02], foes: [...ring('skitter-', 14, 8, 6), ['skitter', 9, 1], ['skitter', 10, -1.5], ['ram', 12, 0.5]] }); await settle(p); }, frame: (p, i) => roll(p, { fire: i > 8 }) },
  yard: { frames: 54, setup: async (p) => { await place(p, { level: 'eve', mood: 'gold', at: [-15.2, 16.2, -2.6], foes: [['droid', 5.5, 1.4], ['brute', 7, -0.6]] }); await settle(p); }, frame: (p, i) => roll(p, { fire: i > 20 }) },
  dark: { frames: 60, setup: async (p) => { await place(p, { level: 'night', mood: 'storm', dark: 1, lamp: 1, at: [-8.6, 21.5, 0, -0.06], foes: [['husk', 4.6, 0.3], ['husk', 6.6, -0.5], ['husk', 9, 0.3]] }); await settle(p); }, frame: (p, i) => still(p, { yaw: 0.05 * Math.sin(i / 14), pitch: -0.06, f: i < 24 ? 0.2 : -0.35, fire: i > 28 }) },
  queen: { frames: 66, setup: async (p) => { await place(p, { level: 'night', mood: 'storm', dark: 1, lamp: 1, at: [4, 5.2, 0.12, 0.03], foes: [['queen', 9.5, 0]] }); await settle(p); }, frame: (p, i) => still(p, { yaw: 0.12 + 0.03 * Math.sin(i / 17), pitch: 0.04, fire: i > 26 }) },
};
module.exports = {
  url: '?q=mid&fixed',
  ready: async (p) => { p.page.setDefaultTimeout(240000); await p.page.waitForFunction(() => window.__molt?.nav, null, { timeout: 120000 }); await p.hide('.slots,.gn,.ask,#banner,.tip,.vit,.gun,#top,#topl,.note,.lesson,#boss'); await p.eval(() => __molt.hold(true)); },
  shots: Object.entries(shots).filter(([k]) => !only || only.includes(k)).map(([, v]) => v),
  still: 188,
};
