// hud.js — what is drawn over the game: the objective and the distance left,
// the sticks you carry, the seismograph (how loud you are to the nearest
// dredger, and what it is doing about it), the run clock, prompts, and the overlays.

import { clock, delta } from './times.js';

export function createHud() {
  const $ = (id) => document.getElementById(id);
  const el = { hud: $('hud'), obj: $('obj'), dist: $('dist'), sticks: $('sticks'), seisBox: $('seisBox'), seis: $('seis'), seisLbl: $('seisLbl'),
    threat: $('threat'), toast: $('toast'), prompt: $('prompt'), title: $('title'), pause: $('pause'), dead: $('dead'), win: $('win'),
    go: $('go'), loadBar: $('loadBar'), load: $('load'), deadH: $('deadH'), deadS: $('deadS'), winStats: $('winStats'), mute: $('muteBtn'),
    clock: $('clock'), split: $('split'), hears: $('hears'), sub: $('sub'), rule: $('rule'), routes: $('routes'), winH: $('winH'), winS: $('winS'), winBest: $('winBest') };
  const g = el.seis.getContext('2d');
  const trace = new Float32Array(el.seis.width);
  let toastT = 0, lastDyn = -1, lastMax = -1, lastObj = '', lastDist = -1, queue = [], goalName = '', lastClock = '', lastHears = '', splitT = 0, up = 0, shown = null, wait = 0, next = null;

  return {
    el,
    show(on) { el.hud.classList.toggle('hide', !on); },
    loading(p) { el.loadBar.style.width = `${Math.round(p * 100)}%`; },
    ready() { el.load.classList.add('hide'); el.go.textContent = document.body.classList.contains('thumb') ? 'TAP TO START' : 'TAP · ENTER · A'; },
    overlay(name) { for (const n of ['title', 'pause', 'dead', 'win']) el[n].classList.toggle('hide', n !== name); },
    objective(text) { if (text !== lastObj) { lastObj = text; el.obj.textContent = text; } },
    distance(m) { const d = Math.max(0, Math.round(m)); if (d !== lastDist) { lastDist = d; el.dist.textContent = `${goalName} ${d} m`; } },
    /** the words that change with the route: the title, the goal, the end screen */
    route(r) {
      goalName = r.goal.name; lastDist = -1;
      el.sub.innerHTML = r.sub; el.rule.textContent = r.rule; el.winH.innerHTML = r.win.h1; el.winS.textContent = r.win.sub;
      for (const c of el.routes.children) c.setAttribute('aria-pressed', c.dataset.route === r.id);
    },
    /** the route cards on the title; best(id) is a record or null */
    cards(routes, best) {
      el.routes.innerHTML = routes.map((r, i) => { const b = best(r.id); return `<button type="button" data-route="${r.id}"><b>${i + 1} · ${r.name}</b><span>${r.metres} m · ${r.when}</span><i>${b ? `BEST ${clock(b.t)}` : 'NO TIME YET'}</i></button>`; }).join('');
      return [...el.routes.children];
    },
    /** the run clock */
    time(t) { const s = clock(t, 1); if (s !== lastClock) { lastClock = s; el.clock.textContent = s; } },
    /** a checkpoint: how far off the best run, for a few seconds. best is undefined when there is nothing to compare with */
    split(name, t, best) {
      const d = best === undefined ? null : t - best;
      el.split.textContent = d === null ? `${name} ${clock(t, 1)}` : `${name} ${delta(d)}`;
      el.split.classList.toggle('behind', d !== null && d > 0); el.split.classList.add('on'); splitT = 6;
    },
    /** what they are listening to (a route with decoys); null hides it */
    hears(text, you) { const s = text || ''; if (s !== lastHears) { lastHears = s; el.hears.textContent = s; el.hears.classList.toggle('hot', !!you); } },
    sticks(n, max) {
      if (n === lastDyn && max === lastMax) return;
      lastDyn = n; lastMax = max;
      el.sticks.innerHTML = Array.from({ length: max }, (_, i) => `<i class="${i < n ? '' : 'off'}"></i>`).join('');
    },
    /** a line of text for a few seconds; lines queue rather than stamp on each other */
    toast(text, secs = 4.2, { now = false, drop = null } = {}) {
      if (now) {          // about this moment, so it does not wait: what was waiting is dropped, and told so (drop) in case it wants another go
        clearTimeout(wait); if (next) queue.push(next); if (up < 1.5) shown?.();
        for (const q of queue) q[2]?.();
        queue = []; next = null; toastT = 0;
      }
      if (toastT > 0 && el.toast.textContent !== text) { if (!queue.some((q) => q[0] === text)) queue.push([text, secs, drop]); return; }
      el.toast.textContent = text; el.toast.classList.add('on'); toastT = secs; up = 0; shown = drop;
    },
    get talking() { return toastT > 0 || !!next; },
    prompt(text) { el.prompt.classList.toggle('on', !!text); if (text) el.prompt.textContent = text; },
    /** bearing to the dredger that is after you, relative to where the camera looks; null hides it */
    threat(angle) { el.threat.classList.toggle('on', angle !== null); if (angle !== null) el.threat.style.transform = `rotate(${angle}rad)`; },
    dead(cause) {
      el.deadH.textContent = cause === 'sand' ? 'SWALLOWED' : cause === 'blast' ? 'TOO CLOSE' : 'TAKEN';
      el.deadS.textContent = cause === 'sand' ? 'The quicksand closed over you.' : cause === 'blast' ? 'That was your own dynamite.' : 'It heard you, and it came up.';
      this.overlay('dead');
    },
    /** the end of a run. res = { recorded, isBest, old }: old is the best before this one, or null */
    win(s, res) {
      const best = res.isBest || !res.old ? null : res.old.t;
      el.winBest.textContent = !res.recorded ? 'DEBUG RUN: NOT RECORDED' : !res.old ? 'FIRST TIME ON THE BOARD' : res.isBest ? `NEW BEST BY ${(res.old.t - s.time).toFixed(2)} s` : `${(s.time - res.old.t).toFixed(2)} s OFF YOUR BEST`;
      el.winBest.classList.toggle('new', res.recorded && res.isBest);
      const rows = [['TIME', clock(s.time)], ...(best ? [['BEST', clock(best)]] : res.recorded && res.old ? [['WAS', clock(res.old.t)]] : []),
        ['TIMES TAKEN', s.deaths], ['STICKS THROWN', s.thrown], ['DREDGERS KILLED', `${s.kills} of ${s.of}`]];
      el.winStats.innerHTML = rows.map(([k, v]) => `<b>${k}</b><span>${v}</span>`).join('');
      this.overlay('win');
    },
    muteLabel(muted) { el.mute.textContent = `SOUND: ${muted ? 'OFF' : 'ON'}`; },
    /** level 0..1 is how loud you are to the nearest one; state is what it is doing */
    update(dt, level, state) {
      if (splitT > 0 && (splitT -= dt) <= 0) el.split.classList.remove('on');
      if (toastT > 0) { toastT -= dt; up += dt; if (toastT <= 0) { el.toast.classList.remove('on'); shown = null; if (queue.length) { const n = next = queue.shift(); toastT = -0.4; wait = setTimeout(() => { if (next === n) next = null; this.toast(n[0], n[1], { drop: n[2] }); }, 380); } } }
      trace.copyWithin(0, 2); const n = trace.length;
      const amp = Math.min(1, level) * (0.6 + 0.4 * Math.random());
      trace[n - 2] = amp * (Math.random() < 0.5 ? -1 : 1); trace[n - 1] = -trace[n - 2] * 0.7;
      const hot = state === 'hunt' || state === 'lunge' || state === 'breach';
      const col = hot ? '#ff55ff' : state === 'curious' || state === 'search' ? '#ffffff' : '#55ffff';
      const W = el.seis.width, H = el.seis.height;
      g.clearRect(0, 0, W, H); g.strokeStyle = col; g.lineWidth = 2; g.beginPath();
      for (let i = 0; i < n; i++) { const y = H / 2 + trace[i] * (H / 2 - 3); i ? g.lineTo(i, y) : g.moveTo(i, y); }
      g.stroke();
      const lbl = hot ? 'HUNTING' : state === 'curious' ? 'LISTENING' : state === 'search' ? 'SEARCHING' : state === 'flee' ? 'DRIVEN OFF' : state === 'drawn' ? 'DRAWN OFF' : state === 'dead' ? 'DEAD' : 'QUIET';
      if (el.seisLbl.textContent !== lbl) { el.seisLbl.textContent = lbl; el.seisBox.classList.toggle('hot', hot); }
    },
  };
}
