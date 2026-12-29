// WHAT COMES UP UNDER YOU. A row of things on the river bed that wait for somebody, give fair warning, and go up:
// the geysers of Dinosaur Valley, the hippos of the Nile. Whoever is over one is thrown, on down the river, the
// right way up, with time for a trick. A level says where they are and how they behave; the rule is all here.
//
//   lifters(R, { id, at: [[s, u], ...], warn, hold, again, up, on, r, reach, deep, high, parts })
//     warn     s between the first bubbles and going up       hold  how long it stays up       again  s before the next
//     up, on   m/s given to whoever is over it: into the air, and down the river
//     r        how near is over it (m)         reach  how far it can move across to be under somebody (m)
//     deep, high   where its middle is, from the surface: waiting, and all the way up
//   gives a set piece for a level's pieces(): bodies[i] is one of them, and piece.jets says which are up now, for the view.
// Events: { t: 'piece', id, what: 'rises' | 'blows' | 'thrown', who }.
import { heading, smooth, mix, clamp } from './parts.js?v=34';
const G = 14;                                      // the sim's (sim.js says so too; importing it from there would go round in a circle)

export function lifters(R, { id, at, warn = 1.2, hold = .9, again = 4, up = 7.6, on = 1.4, r = 2, reach = 3, deep = -5, high = 0, parts }) {
  const all = at.map(([s, u], i) => ({ i, s, home: u, u, t0: -99, who: -1, met: new Set() })), full = warn + hold + .7;
  // 0 waiting, a little of it showing while it warns, 1 all the way up
  const out = q => q < 0 || q > full ? 0 : .2 * smooth(0, .5, q) + .8 * smooth(warn - .08, warn + .16, q) - smooth(warn + hold, full, q);
  const spot = (o, a) => { const h = heading(R, o.s); a.x = R.cx(o.s) + o.u * Math.cos(h); a.z = -o.s - o.u * Math.sin(h); return h; };
  const bodies = all.map(o => ({ parts, pose(t, a) { const k = out(t - o.t0), h = spot(o, a); a.y = R.surfY(o.s) + mix(deep, high, k); a.yaw = h; a.pitch = a.roll = 0; } }));
  const first = Math.min(...at.map(a => a[0])), last = Math.max(...at.map(a => a[0])), p = { x: 0, z: 0 };
  const jets = [];
  return { id, s: first, always: 1, wake: 62, until: last - first + 16, warn, bodies, jets, lifts: all,
    act(tau, before, sim) {
      jets.length = 0;
      for (const o of all) {
        let q = tau - o.t0;
        if (q > full + again) {                                       // waiting: is somebody about to be here?
          let best = 9;
          for (const t of sim.tubers) {
            if (t.finished || !t.seated || t.bubbleT > 0 || o.met.has(t.id)) continue;
            const c = t.rider.translation(), v = t.rider.linvel(), eta = (o.s + c.z) / Math.max(2.5, -v.z); if (eta < warn - .1 || eta > warn + .35 || eta > best) continue;
            const u = c.x - R.cx(-c.z) + (v.x + v.z * R.dcx(-c.z)) * eta * .4; if (Math.abs(u - o.home) > reach + r) continue;
            best = eta; o.who = t.id; o.u = clamp(u, o.home - reach, o.home + reach);
          }
          if (best > 8) continue;
          o.t0 = tau; q = 0; spot(o, p); sim.events.push({ t: 'piece', id, what: 'rises', x: p.x, y: R.surfY(o.s) + .4, z: p.z });
        }
        const k = out(q); if (k <= 0) continue; spot(o, p); jets.push({ x: p.x, z: p.z, k, up: q > warn && q < warn + hold });
        if (q >= warn && q - 1 / 60 < warn) { sim.water.splash(p.x, p.z, .7, 5, r * 1.2); sim.events.push({ t: 'piece', id, what: 'blows', x: p.x, y: R.surfY(o.s) + .4, z: p.z }); }
        if (q > warn && q < warn + hold) for (const t of sim.tubers) {
          const T = t.tube?.body; if (!T || !t.seated || t.finished || t.bubbleT > 0 || o.met.has(t.id)) continue;
          const c = T.translation(); if (Math.hypot(c.x - p.x, c.z - p.z) > r || c.y - R.surfY(o.s) > 2.6) continue;
          o.met.add(t.id); const v = T.linvel(), w = { x: v.x * .6, y: up, z: Math.min(v.z, -4) - on };
          T.setLinvel(w, true); t.rider.setLinvel(w, true); t.reelT = t.tippy = 0; t.padT = 2 * up / G;
          sim.events.push({ t: 'piece', id, what: 'thrown', who: t.id, x: c.x, y: c.y + .5, z: c.z });
        }
      }
    } };
}
