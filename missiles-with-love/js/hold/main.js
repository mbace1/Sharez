// PLEASE HOLD, the page: it runs the call (call.js), shows the right set, moves the mouths,
// plays the line, and keeps the last thirteen seconds for you to send to somebody.
import { createInput } from '../../../lib/input.js';
import { run } from '../../../lib/loop.js';
import { touch, goFull, keepAwake, buzz, createPacer } from '../../../lib/phone.js';
import { createSound } from '../sound.js?v=3';
import { CUES, NAME, END, SHOTS, SAUNA, PICKUP, shotAt, flying, createCall, step, pilot, verdict } from './call.js?v=1';
import { createStudio } from './look.js?v=1';
import { kitchen, control } from './rooms.js?v=1';
import { land } from './land.js?v=1';
import { createTune } from './tune.js?v=1';

const $ = (id) => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)'), snd = createSound({ cues: CUES, dir: '../audio/hold/' }), b = snd.sfx.beep, z = snd.sfx.noise, tune = createTune(snd.sfx), input = createInput();
const film = window.__film === true;
let F = createCall(), mode = 'title', T = 0, scale = 1, call = null, hum = 0, ringAt = 0, flash = 0, hint = '', drag = null, sets = null, last = -1;
const studio = createStudio($('c'));

// ── the sets ──
const build = () => { sets = { kitchen: kitchen(), summer: land('summer'), control: control(), winter: land('winter') }; };
const tall = () => innerWidth < innerHeight; const fit = () => studio.size(innerWidth, innerHeight, Math.min(devicePixelRatio || 1, 2) * scale * (film ? 1 : 0.8)); addEventListener('resize', fit);

// ── the line ──
const click = (v = 1) => { z({ dur: 0.03, vol: 0.4 * v, cutoff: 5200 }); b({ freq: 210, to: 90, dur: 0.06, type: 'square', vol: 0.12 * v }); };
const TONE = { 1: [697, 1209], 2: [697, 1336], 3: [697, 1477] }, key = (n) => { for (const f of TONE[n] || []) b({ freq: f, dur: 0.24, type: 'sine', vol: 0.2 }); };
const bell = (v = 1) => { for (let i = 0; i < 9; i++) { b({ freq: i % 2 ? 1960 : 1570, dur: 0.07, type: 'triangle', vol: 0.15 * v, when: i * 0.045 }); b({ freq: i % 2 ? 3230 : 2790, dur: 0.05, type: 'sine', vol: 0.05 * v, when: i * 0.045 }); } };
const purr = () => { for (const f of [425, 450]) b({ freq: f, dur: 0.75, type: 'sine', vol: 0.09 }); };
function say(k) { snd.say(k); call = { k, who: CUES[k].who, t: 0, i: -1 }; $('cap').className = `on ${call.who}`; document.body.classList.toggle('air', !!flying(F)); $('who').textContent = NAME[call.who]; $('say').textContent = ''; }
const words = () => (call && call.i >= 0 ? CUES[call.k].cues[call.i][1] : '');
function talk(dt) { if (!call) return 0; const c = CUES[call.k]; call.t += dt; let i = -1; while (i + 1 < c.cues.length && c.cues[i + 1][0] <= call.t + 0.05) i++; if (i !== call.i) { call.i = i; $('say').textContent = words(); } if (call.t > c.t + 0.55) { call = null; $('cap').className = ''; return 0; } if (i < 0 || call.t > c.t) return 0; const m = snd.mouth(), len = 0.35 + c.cues[i][1].length * 0.055; return m >= 0 ? m : call.t - c.cues[i][0] < len ? 0.35 + 0.65 * Math.abs(Math.sin(call.t * 13)) : 0; }
const tell = (s) => { if (s === hint) return; hint = s; $('hint').textContent = s; $('hint').className = s ? 'on' : ''; };
const badge = (n) => { $('queue').textContent = n ? `YOU ARE NUMBER ${n} IN THE QUEUE` : ''; $('queue').className = n ? 'on' : ''; };

// ── something to send: the end of your call, as a vertical clip ──
const clip = { rec: null, c: null, g: null, url: null, blob: null, type: ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find((t) => window.MediaRecorder && MediaRecorder.isTypeSupported(t)) || '', to: null };
function roll() {
  if (film || clip.rec || !clip.type || !HTMLCanvasElement.prototype.captureStream || !snd.sfx.ctx) return;
  try {
    clip.c ||= document.createElement('canvas'); clip.c.width = 540; clip.c.height = 960; clip.g = clip.c.getContext('2d', { alpha: false }); paint(); const s = clip.c.captureStream(30); if (!clip.to) { clip.to = snd.sfx.ctx.createMediaStreamDestination(); snd.sfx.master.connect(clip.to); } for (const a of clip.to.stream.getAudioTracks()) s.addTrack(a.clone());
    const bits = [], r = clip.rec = new MediaRecorder(s, { mimeType: clip.type, videoBitsPerSecond: 5e6 }); r.ondataavailable = (e) => { if (e.data.size) bits.push(e.data); }; r.onstop = () => { for (const t of s.getTracks()) t.stop(); clip.rec = null; if (r.dropped) return; clip.blob = new Blob(bits, { type: clip.type.split(';')[0] }); $('share').hidden = !clip.blob.size; }; r.onerror = () => { r.dropped = true; }; r.start(500);
  } catch { clip.rec = null; }
}
const cutRoll = (drop) => { if (clip.rec && clip.rec.state !== 'inactive') { clip.rec.dropped = drop; clip.rec.stop(); } };
function paint() {
  const g = clip.g, src = $('c'), W = 540, H = 960, k = Math.max(W / src.width, H / src.height), w = src.width * k, h = src.height * k; g.drawImage(src, (W - w) / 2, (H - h) / 2, w, h);
  g.textAlign = 'center'; g.font = "19px 'Russo One', sans-serif"; const top = verdict(F).replace('You', 'Finland').toUpperCase(); g.fillStyle = '#cf3126'; const tw = g.measureText(top).width; g.fillRect((W - tw) / 2 - 16, 54, tw + 32, 38); g.fillStyle = '#fbf3df'; g.fillText(top, W / 2, 80);
  const s = words(); if (s) { g.font = "34px 'Russo One', sans-serif"; const l = ['']; for (const q of s.split(' ')) { const t = `${l.at(-1)} ${q}`.trim(); if (g.measureText(t).width > 460 && l.at(-1)) l.push(q); else l[l.length - 1] = t; } l.forEach((t, i) => { const y = 725 + i * 46; g.lineWidth = 9; g.lineJoin = 'round'; g.strokeStyle = '#15110f'; g.strokeText(t, W / 2, y); g.fillStyle = call.who === 'fi' ? '#fff' : call.who === 'ru' ? '#ffb7a6' : '#ffe08a'; g.fillText(t, W / 2, y); }); }
}
async function share() {
  if (!clip.blob) return; const mp4 = clip.blob.type.includes('mp4'), file = new File([clip.blob], `please-hold.${mp4 ? 'mp4' : 'webm'}`, { type: clip.blob.type });
  try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], text: 'Which one?' }); return; } } catch (e) { if (e.name === 'AbortError') return; }
  const a = document.createElement('a'); if (clip.url) URL.revokeObjectURL(clip.url); a.href = clip.url = URL.createObjectURL(clip.blob); a.download = file.name; a.click(); $('share').textContent = 'SAVED';
}

// ── the call ──
function setMode(m) { mode = m; document.body.className = m; $('title').hidden = m !== 'title'; $('pause').hidden = m !== 'pause'; $('over').hidden = m !== 'over'; if (m !== 'play') { drag = null; $('knob').hidden = true; } if (input.device !== 'touch') { const f = { title: 'dial', pause: 'resume', over: 'again' }[m]; if (f) $(f).focus({ preventScroll: true }); } }
function start() { cutRoll(true); clip.blob = null; $('share').hidden = true; $('share').textContent = 'SHARE MY CALL'; F = createCall(); for (const k of ['summer', 'winter']) sets[k].reset(); call = null; $('cap').className = ''; badge(0); tell(''); last = -1; ringAt = 0; flash = 0; tune.on(false); snd.hush(); setMode('play'); goFull(); keepAwake(true); purr(); }
const quiet = () => { tune.on(false); snd.hush(); snd.air(0); };
function pause() { if (mode !== 'play') return; setMode('pause'); if (snd.sfx.ctx) snd.sfx.ctx.suspend(); if (clip.rec && clip.rec.state === 'recording') clip.rec.pause(); keepAwake(false); }
function resume() { if (mode !== 'pause') return; if (snd.sfx.ctx) snd.sfx.ctx.resume(); if (clip.rec && clip.rec.state === 'paused') clip.rec.resume(); setMode('play'); keepAwake(true); }
function happen(e) {
  if (e.type === 'cut') { flash = 0.5; const fl = e.to === 'summer' || e.to === 'winter'; if (fl) { snd.launch(); if (e.to === 'summer') tell(input.device === 'pad' ? 'You are the missile. Use the stick.' : touch ? 'You are the missile. Drag.' : 'You are the missile. Use the arrows.'); } else { tell(''); snd.air(0); if (e.i === 2) bell(); } if (e.i === 3) b({ freq: 330, to: 200, dur: 0.5, type: 'sine', vol: 0.12 }); }
  else if (e.type === 'say') { if (e.k === 'm1') tell('Fly through a number'); say(e.k); if (e.k === 'q4') badge(4); if (e.k === 'q5') badge(5); }
  else if (e.type === 'tune') { tune.on(e.on); if (e.on) click(0.6); }
  else if (e.type === 'press') { tell(''); if (e.n) { key(e.n); buzz(30); input.rumble(120, 0.4, 0.6); const s = sets[flying(F)]; if (s) { s.burst(16); s.kick(0.35); } } else b({ freq: 170, dur: 0.2, type: 'square', vol: 0.07 }); }
  else if (e.type === 'heart') { snd.pick(); const s = sets[e.h.shot]; s.burst(3); }
  else if (e.type === 'sauna') { snd.steam(); snd.thunk(); buzz([20, 20, 40]); sets.summer.kick(0.7); sets.summer.burst(12); }
  else if (e.type === 'pickup') { click(); badge(0); }
  else if (e.type === 'another') { b({ freq: 900, to: 260, dur: 1.2, type: 'sine', vol: 0.05 }); }
  else if (e.type === 'hangup') { click(1.2); }
  else if (e.type === 'over') { quiet(); keepAwake(false); $('verdict').textContent = `Waiting since June.\n${verdict(F)}`; const go = () => { cutRoll(false); setMode('over'); }; if (film) go(); else { tune.on(true); tune.close(0); setTimeout(go, 700); } }
}
function noises() {                                                          // what the rooms sound like
  const t = F.t, i = shotAt(t), s = SHOTS[i][1], fl = flying(F); if (fl) { snd.air(0.75 + Math.hypot(F.vx, F.vy) / 40, fl === 'winter' ? 'snow' : null); tune.close(call ? 0.55 : 0.95, call ? 0.55 : 0); } else tune.close(s === 'kitchen' ? 0.12 : 0, call ? 0.4 : 0);
  if (i === 2 && t > ringAt) { ringAt = t + 1.15; if (t > 23.4) bell(t > 26 ? 0.8 : 0.45); } if (i === 0 && t > 1.0 && hum < 1) { hum = 1; z({ dur: 1.5, vol: 0.34, cutoff: 1500 }); b({ freq: 210, to: 82, dur: 1.7, type: 'sawtooth', vol: 0.09 }); for (let k = 0; k < 6; k++) b({ freq: 2900 + k * 170, dur: 0.05, type: 'sine', vol: 0.05, when: 0.5 + k * 0.09 }); } if (t < 0.5) hum = 0;
  if (i === 4 && Math.floor(t * 2) !== Math.floor((t - 1 / 60) * 2)) snd.tock(); if (i === 4 && t > 46.95 && hum < 2) { hum = 2; snd.sip(); } if (i >= 5 && t > 57 && hum < 3) { hum = 3; z({ dur: 1.6, vol: 0.06, cutoff: 700 }); }
}
function update(dt) {
  input.update(); T += dt; const go = input.pressed('a') || input.pressed('start'); flash = Math.max(0, flash - dt * 5);
  if (mode !== 'play') { if (mode === 'pause' && input.pressed('start')) return resume(); if (mode === 'title') F.t = 0.4; if (!walk() && go && !/^(BUTTON|A)$/.test(document.activeElement.tagName)) mode === 'title' || mode === 'over' ? start() : resume(); return; }
  if (input.pressed('start')) return pause();
  const s = input.stick(), c = drag ? { x: drag.dx, y: -drag.dy } : { x: s.x, y: -s.y }; step(F, dt, c); for (const e of [...F.events]) happen(e); if (mode !== 'play') return;
  if (F.t > PICKUP - 1 && !clip.rec && !clip.done) { clip.done = true; roll(); } if (F.t < 1) clip.done = false;
  if ((F.t > 31 && F.t < 41) || F.t > 47) badge(0); if (hint && F.t > 12.6 && F.t < 14) tell(''); noises(); tune.tick(); F.talk = talk(dt);
}
function draw() {
  if (!sets) return; const t = F.t, i = shotAt(t), s = SHOTS[i][1], S = sets[s], who = call && call.who, mouth = F.talk || 0, dt = Math.min(0.05, Math.max(0, t - (last < 0 ? t : last))), idle = mode === 'title' ? T : t; last = t;
  if (s === 'kitchen') S.update({ t: mode === 'title' ? 5 + (T % 40) * 0.2 : t, i, winter: i > 0, talk: who === 'fi' ? mouth : 0, listening: who === 'iv', calm: calm.matches }); else if (s === 'control') S.update({ t, i, talk: who === 'ru' ? mouth : 0 }); else S.update({ f: F, dt, calm: calm.matches }); void idle;
  S.camera(studio.cam, { f: F, t, i, tall: tall(), calm: calm.matches }); studio.u.night.value = i >= 3 && s !== 'control' ? 0.75 : 0; studio.u.flash.value = calm.matches ? 0 : flash * 0.5; studio.draw(S.S, S.focus, S.blur, T); if (clip.rec) paint();
}

// ── thumbs and keys ──
$('c').addEventListener('pointerdown', (e) => { if (mode !== 'play' || drag) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; try { $('c').setPointerCapture(e.pointerId); } catch { /* it has gone */ } const k = $('knob'); k.hidden = false; k.style.left = `${e.clientX}px`; k.style.top = `${e.clientY}px`; k.firstChild.style.transform = ''; });
addEventListener('pointermove', (e) => { if (!drag || e.pointerId !== drag.id) return; const dx = (e.clientX - drag.x) / 56, dy = (e.clientY - drag.y) / 56, m = Math.max(1, Math.hypot(dx, dy)); drag.dx = dx / m; drag.dy = dy / m; $('knob').firstChild.style.transform = `translate(${drag.dx * 38}px, ${drag.dy * 38}px)`; });
const up = (e) => { if (drag && e.pointerId === drag.id) { drag = null; $('knob').hidden = true; } }; addEventListener('pointerup', up); addEventListener('pointercancel', up); $('c').addEventListener('contextmenu', (e) => e.preventDefault());
$('dial').onclick = start; $('again').onclick = start; $('restart').onclick = () => { if (snd.sfx.ctx) snd.sfx.ctx.resume(); start(); }; $('resume').onclick = resume; $('pauseBtn').onclick = pause; $('share').onclick = share;
const mute = () => { snd.sfx.mute(!snd.sfx.muted); $('sound').textContent = snd.sfx.muted ? 'SOUND OFF' : 'SOUND ON'; }; $('sound').onclick = mute; $('sound').textContent = snd.sfx.muted ? 'SOUND OFF' : 'SOUND ON';
addEventListener('keydown', (e) => { if (e.repeat) return; if (e.code === 'KeyP' || e.code === 'Escape') mode === 'pause' ? resume() : pause(); if (e.code === 'KeyM') mute(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
function walk() { const l = [...document.querySelectorAll(`#${mode} button, #${mode} a`)].filter((q) => q.getClientRects().length), d = (input.pressed('down') || input.pressed('right') ? 1 : 0) - (input.pressed('up') || input.pressed('left') ? 1 : 0); if (d && l.length) l[(l.indexOf(document.activeElement) + d + l.length) % l.length].focus(); if (input.device === 'pad' && input.pressed('a') && /^(BUTTON|A)$/.test(document.activeElement.tagName)) { document.activeElement.click(); return true; } return false; }

document.fonts.load("20px 'Russo One'").catch(() => {}).then(() => {
  const pacer = createPacer({ name: 'please-hold', prove: true, onScale: (s) => { scale = s; fit(); } }); scale = film ? 1 : pacer.scale; build(); fit(); setMode('title');
  if (!film) for (const k of ['summer', 'control', 'winter']) studio.R.compile(sets[k].S, studio.cam);
  run({ update, draw }, { due: pacer.due });
  window.__hold = { get F() { return F; }, get mode() { return mode; }, get call() { return call; }, get T() { return T; }, get clip() { return clip; }, sets, studio, snd, pilot, start, update, draw, END, SAUNA };
});
