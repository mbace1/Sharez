// offers.js — "V  Shoot through his eyes". Every chapter can be played over his shoulder. Where
// there is shooting to do his own eyes are better, and the game says so in one line with the
// button on it: at the places the level files name, and once a chapter when he fires the rifle.
// The button that always changes the view goes straight to that one. It never changes by itself.
//
// Where is in the level files:   offers: [{ at: [x, z], r, view, line, see, back, when, over }]
//   see    [x, z, how far off]: from above, the place he is shown first, before it comes down to him
//   back   what the line says when he has left the place and could have his own view again
//   when   (G, level) => is it worth saying now
//   over   (G, level) => has he done what it was for: until then he is not offered his own view back
// Each place is offered once, ever. Two let go by, and it asks about half as often.

import { VIEWS } from './camera.js';
const SHOW = 6, GAP = 22, RIFLE = { shot: true, view: 'first', line: 'Shoot through his eyes', at: [0, 0] }, OWN = { first: 'Back to his own eyes', third: 'Back over his shoulder', high: 'Back up above' };

export function createOffers(G, { save, keep, controls }) {
  const el = document.getElementById('tip'); let list = [], id = '', now = null, t = 0, calm = 0, wait = 0, left = 0, fired = 99, had = 0, asked = false, out = null, html = '';
  const paint = (o) => { const s = o ? (controls.thumb ? '<i></i>' : `<kbd>${controls.label('view')}</kbd>`) + o.line : ''; if (s && s !== html) el.innerHTML = html = s; el.classList.toggle('on', !!o); };
  const name = (o) => `${id}:${list.indexOf(o)}`, seen = (o) => save.offered.includes(name(o)), far = (o) => Math.hypot(G.player.x - o.at[0], G.player.z - o.at[1]);
  const mark = (o) => { if (o.shot) { asked = true; left--; return; } if (!o.own && !seen(o)) { save.offered.push(name(o)); left--; } };
  const hide = () => { now = null; wait = Math.max(wait, 1.5); paint(null); };
  /** somebody talking, a scene, something coming for him, or his hands full: not now */
  const busy = (shooting) => { const P = G.player, T = G.threat, L = G.level, c = G.cam; return G.xr ? 'headset' : G.hud.talking ? 'talk' : G.hush || c.intro || c.heed || (L.moment && L.moment.on) || (L.end && L.end.phase) ? 'scene' : T.onYou || (!shooting && T.d < 40 && (T.state === 'tell' || T.state === 'up')) || (!shooting && G.dangerK > 0.35) || P.takenBy ? 'worm' : P.down || P.mantle || P.aim > 0.3 || (G.hook && G.hook.T) ? 'hands' : ''; };
  return {
    get now() { return now; }, get busy() { return busy(); },
    load(level) { hide(); list = level.offers || []; id = level.id; out = null; calm = 0; fired = 99; had = 0; asked = false; wait = 6; left = save.ignored >= 2 ? 1 : 2; },
    /** the view button was pressed. What was offered, or nothing if there is no offer up */
    take() { if (!now) return null; const o = now; mark(o); if (!o.own) { save.ignored = 0; out = { o, was: G.view, t: 0 }; } hide(); wait = GAP; keep(); return o; },
    update(dt, live) {
      if (!live || !save.tips) { if (now) hide(); calm = 0; return; }
      const n = G.weapons.rifle ? G.weapons.ammo : 0; fired = n === had - 1 ? 0 : fired + dt; had = n; const b = busy(now && now.shot); calm = b ? 0 : calm + dt; wait -= dt; if (out && G.view !== out.o.view) out = null; if (out) out.t += dt;
      if (now) {
        t += dt; if (b || G.view === now.view) { if (t > 2) mark(now); hide(); return; } if (t > SHOW) { mark(now); if (!now.own) { save.ignored++; if (save.ignored === 2) left = Math.min(left, 0); } hide(); wait = GAP; keep(); return; } paint(now); return;
      }
      if (!asked && fired < 1.5 && fired > 0.4 && !out && left > 0 && G.view !== 'first' && !busy(true)) { now = RIFLE; t = 0; paint(now); return; }
      if (calm < 1) return;
      if (out && out.o.back !== false && out.t > 4 && (out.o.shot ? fired > 9 : far(out.o) > out.o.r + 7) && (!out.o.over || out.o.over(G, G.level))) { const o = out; out = null; now = { own: true, view: o.was, line: (o.was === 'first' && o.o.back) || OWN[o.was] }; t = 0; paint(now); return; }
      if (out || wait > 0 || left <= 0) return; const o = list.find((o) => VIEWS.includes(o.view) && o.view !== G.view && far(o) < o.r && !seen(o) && (!o.when || o.when(G, G.level))); if (o) { now = o; t = 0; paint(o); }
    },
  };
}
