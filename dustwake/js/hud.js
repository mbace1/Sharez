// hud.js — the words on the glass. One line for what to do, one trace for what is
// listening, a voice on the radio, and a button name when there is something to press.

import { clamp } from './util.js';
const $ = (id) => document.getElementById(id);
export function createHud() {
  const el = {}; for (const i of ['stage', 'hud', 'chap', 'obj', 'ear', 'seis', 'earWord', 'tnt', 'ammo', 'tool', 'wave', 'cross', 'mark', 'threat', 'prompt', 'radio', 'note', 'card', 'black', 'title', 'chapters', 'pause', 'options', 'dead', 'deadH', 'deadS', 'deadGo', 'end', 'boot', 'bootMsg', 'goal', 'hint']) el[i] = $(i);
  const g = el.seis.getContext('2d'), N = 90, tr = new Float32Array(N); let at = 0, seisT = 0, word = '', tnt = '', am = '', pr = null, noteT = 0; const queue = []; let talk = null;
  const H = {
    el, show: (on) => el.hud.classList.toggle('hide', !on),
    goal(chap, text) { if (el.chap.textContent !== chap) el.chap.textContent = chap; if (el.obj.textContent !== text) el.obj.textContent = text; },
    /** level 0..1 of noise, how bad 0..2, and a word */
    ear(dt, level, bad, w) {
      seisT += dt; if (seisT > 0.033) { seisT = 0; at = (at + 1) % N; tr[at] = level * (0.6 + 0.4 * Math.random()) * (at & 1 ? 1 : -1) + (Math.random() - 0.5) * 0.05; const W = el.seis.width, Hh = el.seis.height; g.clearRect(0, 0, W, Hh); g.lineWidth = 3; g.lineJoin = 'round'; const c = bad > 1 ? '#ff6a3d' : bad > 0 ? '#ffb13d' : '#f4e6c8'; g.strokeStyle = 'rgba(20,8,2,.55)'; for (const p of [0, 1]) { if (p) { g.strokeStyle = c; g.lineWidth = 2.4; } else g.lineWidth = 5; g.beginPath(); for (let i = 0; i < N; i++) { const v = tr[(at + 1 + i) % N], x = i / (N - 1) * W, e = Math.sin(i / (N - 1) * Math.PI) ** 0.5; const y = Hh / 2 + clamp(v, -1, 1) * Hh * 0.46 * e; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); } }
      if (w !== word) { word = w; el.earWord.textContent = w; el.ear.className = bad > 1 ? 'hunt' : bad > 0 ? 'near' : ''; }
    },
    kit(sticks, max, rifle, ammo, spare) { const k = max ? `${sticks}/${max}` : ''; if (k !== tnt) { tnt = k; el.tnt.innerHTML = max ? Array.from({ length: max }, (_, i) => `<i class="${i < sticks ? '' : 'no'}"></i>`).join('') : ''; } const a = rifle ? `${ammo}<small> / ${spare}</small>` : ''; if (a !== am) { am = a; el.ammo.innerHTML = a; } },
    cine(on) { if (on !== this.cined) { this.cined = on; el.hud.classList.toggle('cine', on); } },
    wave(t) { el.wave.classList.toggle('hide', !t); if (t) el.wave.textContent = t; },
    cross(on, lift) { el.cross.classList.toggle('on', on); el.cross.classList.toggle('lift', !!lift && on); }, tool(t) { if (el.tool.textContent !== t) el.tool.textContent = t; }, mark(good) { el.mark.style.setProperty('--c', good ? '#ffb13d' : '#fff'); el.mark.classList.remove('hit'); void el.mark.offsetWidth; el.mark.classList.add('hit'); },
    threat(a, k = 1) { el.threat.style.opacity = a === null ? 0 : k; if (a !== null) el.threat.style.transform = `rotate(${a}rad)`; },
    prompt(key, text, dim) { const s = text ? (key ? `<kbd>${key}</kbd>` : '') + (dim ? `<em>${text}</em>` : text) : ''; if (s !== pr) { pr = s; el.prompt.innerHTML = s; } },
    /** somebody on the radio. who: 'DOT', 'YOU', ... now = cut in */
    say(who, text, { secs = 0, now = false } = {}) { const q = { who, text, t: secs || 1.6 + text.length * 0.058 }; if (now) { queue.length = 0; talk = null; } queue.push(q); }, hush() { queue.length = 0; talk = null; el.radio.classList.remove('on'); }, get talking() { return !!talk; },
    note(text, secs = 2) { el.note.textContent = text; el.note.classList.add('on'); noteT = secs; },
    card(small, big, line) { const c = el.card; c.querySelector('small').textContent = small; { const h = c.querySelector('h2'); h.textContent = big; h.style.fontSize = ''; requestAnimationFrame(() => { const k = Math.max(...[...h.childNodes].map((n) => { const r = document.createRange(); r.selectNodeContents(n); return r.getBoundingClientRect().width; })) / (c.clientWidth * 0.90); if (k > 1) h.style.fontSize = `${parseFloat(getComputedStyle(h).fontSize) / k}px`; }); } c.querySelector('p').textContent = line; c.classList.add('hide'); void c.offsetWidth; c.classList.remove('hide'); clearTimeout(H._c); H._c = setTimeout(() => c.classList.add('hide'), 4700); },
    black: (on) => el.black.classList.toggle('on', on),
    overlay(n) { el.hud.style.visibility = n && n !== 'dead' ? 'hidden' : ''; for (const k of ['title', 'pause', 'options', 'dead', 'end']) el[k].classList.toggle('hide', k !== n); },
    update(dt, onTalk) { if (noteT > 0 && (noteT -= dt) <= 0) el.note.classList.remove('on'); if (talk) { talk.t -= dt; if (talk.t <= 0) { talk = null; el.radio.classList.remove('on'); } } if (!talk && queue.length) { talk = queue.shift(); el.radio.querySelector('b').textContent = talk.who; el.radio.querySelector('span').textContent = talk.text; el.radio.classList.toggle('you', talk.who === 'YOU'); el.radio.classList.add('on'); if (onTalk) onTalk(talk); } },
    load(p, msg) { $('bar').firstElementChild.style.width = `${Math.round(p * 100)}%`; if (msg) el.bootMsg.textContent = msg; }, booted() { el.boot.classList.add('gone'); setTimeout(() => el.boot.classList.add('hide'), 700); }, fail(m) { el.boot.classList.remove('gone', 'hide'); el.bootMsg.textContent = m; $('bar').style.display = 'none'; },
  };
  return H;
}
