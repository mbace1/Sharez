// hud.js — what is drawn over the game: the objective and the distance left,
// the sticks you carry, the seismograph (how loud you are to the nearest
// dredger, and what it is doing about it), prompts, and the overlays.

export function createHud() {
  const $ = (id) => document.getElementById(id);
  const el = { hud: $('hud'), obj: $('obj'), dist: $('dist'), sticks: $('sticks'), seisBox: $('seisBox'), seis: $('seis'), seisLbl: $('seisLbl'),
    threat: $('threat'), toast: $('toast'), prompt: $('prompt'), title: $('title'), pause: $('pause'), dead: $('dead'), win: $('win'),
    go: $('go'), loadBar: $('loadBar'), load: $('load'), deadH: $('deadH'), deadS: $('deadS'), winStats: $('winStats'), mute: $('muteBtn') };
  const g = el.seis.getContext('2d');
  const trace = new Float32Array(el.seis.width);
  let toastT = 0, lastDyn = -1, lastMax = -1, lastObj = '', lastDist = -1, queue = [];

  return {
    el,
    show(on) { el.hud.classList.toggle('hide', !on); },
    loading(p) { el.loadBar.style.width = `${Math.round(p * 100)}%`; },
    ready() { el.load.classList.add('hide'); el.go.textContent = 'TAP · ANY KEY · A'; },
    overlay(name) { for (const n of ['title', 'pause', 'dead', 'win']) el[n].classList.toggle('hide', n !== name); },
    objective(text) { if (text !== lastObj) { lastObj = text; el.obj.textContent = text; } },
    distance(m) { const d = Math.max(0, Math.round(m)); if (d !== lastDist) { lastDist = d; el.dist.textContent = `KELSO WELLS ${d} m`; } },
    sticks(n, max) {
      if (n === lastDyn && max === lastMax) return;
      lastDyn = n; lastMax = max;
      el.sticks.innerHTML = Array.from({ length: max }, (_, i) => `<i class="${i < n ? '' : 'off'}"></i>`).join('');
    },
    /** a line of text for a few seconds; lines queue rather than stamp on each other */
    toast(text, secs = 4.2) { if (toastT > 0 && el.toast.textContent !== text) { if (!queue.some((q) => q[0] === text)) queue.push([text, secs]); return; } el.toast.textContent = text; el.toast.classList.add('on'); toastT = secs; },
    prompt(text) { el.prompt.classList.toggle('on', !!text); if (text) el.prompt.textContent = text; },
    /** bearing to the dredger that is after you, relative to where the camera looks; null hides it */
    threat(angle) { el.threat.classList.toggle('on', angle !== null); if (angle !== null) el.threat.style.transform = `rotate(${angle}rad)`; },
    dead(cause) {
      el.deadH.textContent = cause === 'sand' ? 'SWALLOWED' : cause === 'blast' ? 'TOO CLOSE' : 'TAKEN';
      el.deadS.textContent = cause === 'sand' ? 'The quicksand closed over you.' : cause === 'blast' ? 'That was your own dynamite.' : 'It heard you, and it came up.';
      this.overlay('dead');
    },
    win(s) {
      const mm = Math.floor(s.time / 60), ss = String(Math.floor(s.time % 60)).padStart(2, '0');
      el.winStats.innerHTML = `<b>TIME</b><span>${mm}:${ss}</span><b>STICKS THROWN</b><span>${s.thrown}</span><b>TIMES TAKEN</b><span>${s.deaths}</span><b>DREDGERS KILLED</b><span>${s.kills} of 2</span>`;
      this.overlay('win');
    },
    muteLabel(muted) { el.mute.textContent = `SOUND: ${muted ? 'OFF' : 'ON'}`; },
    /** level 0..1 is how loud you are to the nearest one; state is what it is doing */
    update(dt, level, state) {
      if (toastT > 0) { toastT -= dt; if (toastT <= 0) { el.toast.classList.remove('on'); if (queue.length) { const [t, s] = queue.shift(); toastT = -0.4; setTimeout(() => this.toast(t, s), 380); } } }
      trace.copyWithin(0, 2); const n = trace.length;
      const amp = Math.min(1, level) * (0.6 + 0.4 * Math.random());
      trace[n - 2] = amp * (Math.random() < 0.5 ? -1 : 1); trace[n - 1] = -trace[n - 2] * 0.7;
      const hot = state === 'hunt' || state === 'lunge' || state === 'breach';
      const col = hot ? '#ff55ff' : state === 'curious' || state === 'search' ? '#ffffff' : '#55ffff';
      const W = el.seis.width, H = el.seis.height;
      g.clearRect(0, 0, W, H); g.strokeStyle = col; g.lineWidth = 2; g.beginPath();
      for (let i = 0; i < n; i++) { const y = H / 2 + trace[i] * (H / 2 - 3); i ? g.lineTo(i, y) : g.moveTo(i, y); }
      g.stroke();
      const lbl = hot ? 'HUNTING' : state === 'curious' ? 'LISTENING' : state === 'search' ? 'SEARCHING' : state === 'flee' ? 'DRIVEN OFF' : state === 'dead' ? 'DEAD' : 'QUIET';
      if (el.seisLbl.textContent !== lbl) { el.seisLbl.textContent = lbl; el.seisBox.classList.toggle('hot', hot); }
    },
  };
}
