// THE MAP SAYS EMPTY, the page. One minute in four pictures: radar, tower, scan, line.
// The rules are in sim.js; this file decides what is on the glass and what is in your ears.
import * as T from '../../vendor/three.module.min.js';
import { createInput } from '../../../lib/input.js';
import { run } from '../../../lib/loop.js';
import { touch, goFull, keepAwake, buzz, createPacer } from '../../../lib/phone.js';
import { createSound } from '../sound.js?v=3';
import { CUES, NAME } from './words.js?v=1';
import { PLACES, RADAR, TOWER, createWorld, createRadar, stepRadar, createFlight, stepFlight, pilot, verdict, hill } from './sim.js?v=1';
import { drawRadar, RW, RH, YS } from './radar.js?v=1';
import { createTower } from './tower.js?v=1';
import { createScan } from './scan.js?v=1';
import { HOME, compose, drawLine } from './line.js?v=1';

const $ = (id) => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)'), film = window.__film === true, input = createInput(), snd = createSound({ cues: CUES, dir: '../audio/empty/' }), { ctx, beep: b, noise: z } = snd.sfx;
const cl = (x, a = 0, c = 1) => Math.min(c, Math.max(a, x)), u = (t, a, c) => cl((t - a) / (c - a)), ez = (x) => x * x * x * (x * (x * 6 - 15) + 10), mix = (a, c, k) => a + (c - a) * k;
const store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(`missilesLove.empty.${k}`)); localStorage.setItem(`missilesLove.empty.${k}`, JSON.stringify(v)); } catch { /* private mode */ } return null; };
const gl = $('c'), over = $('o'), g = over.getContext('2d'), R = new T.WebGLRenderer({ canvas: gl, antialias: true, powerPreference: 'high-performance' }); R.toneMapping = T.ACESFilmicToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.autoClear = false;
const C = new T.PerspectiveCamera(38, 1, 0.05, 1200), DARK = new T.Color('#03070a'), PAPER = new T.Color('#f4f1ea'), bg = new T.Color(), at = new T.Vector3(), eye = new T.Vector3(0, 48, 30), look = new T.Vector3(), v3 = new T.Vector3();
const rc = document.createElement('canvas'); rc.width = 1600; rc.height = 970; const rg = rc.getContext('2d', { alpha: false });
const seen = store('seen') || [null, null, null], best = store('best') || {}; let runs = store('runs') || 0, scale = 1, W = 1, H = 1, D = 1, tower = null, scan = null;
let mode = 'title', at0 = 0, T0 = 0, A = createRadar(), F = null, L = null, place = 1, seed = 1, call = null, said = {}, drag = null, tag = null, pen = 0, status = 'IN FLIGHT', texAt = -1, beds = {}, playing = null, bedGain = null, near = 99, downT = 0, tick = 0;

// ── the glass ──
function fit() { W = innerWidth; H = innerHeight; D = Math.min(devicePixelRatio || 1, film ? 3 : 2.5); R.setPixelRatio(Math.min(D, 2) * scale * (film ? 1.5 : 0.8)); R.setSize(W, H, false); over.width = Math.round(W * D); over.height = Math.round(H * D); C.aspect = W / H; }
addEventListener('resize', fit);
const cover = () => Math.max(H / RH, W / RW), sheet = () => { const [a, z] = W > H ? [18, 18] : [H < 700 ? 138 : 158, 142], k = Math.min(W / 540, (H - a - z) / 670); return [k, W > H ? W * 0.6 - 270 * k : (W - 540 * k) / 2, a + (H - a - z - 670 * k) / 2 - 132 * k]; };   // the drawing keeps clear of the words above it and the buttons below

// ── the line ──
for (const k of ['open', 'scan', 'line']) if (ctx) fetch(new URL(`../../audio/empty/bed-${k}.mp3`, import.meta.url)).then((r) => r.arrayBuffer()).then((x) => ctx.decodeAudioData(x)).then((x) => { beds[k] = x; }).catch(() => {});
function bed(k, fade = 0.5) { if (!ctx) return; if (playing) { const p = playing; p.g.gain.setTargetAtTime(0, ctx.currentTime, fade / 3); setTimeout(() => { try { p.s.stop(); } catch { /* gone */ } }, fade * 1500); playing = null; } if (!k || !beds[k]) return; const s = ctx.createBufferSource(), q = ctx.createGain(); s.buffer = beds[k]; q.gain.value = 0.8; s.connect(q).connect(bedGain ||= (() => { const n = ctx.createGain(); n.connect(snd.sfx.master); return n; })()); s.start(); playing = { s, g: q }; }
function say(k) { if (said[k]) return; said[k] = 1; snd.say(k); call = { k, who: CUES[k].who, t: 0, i: -1 }; $('cap').className = `on ${call.who}`; $('who').textContent = NAME[call.who]; $('say').textContent = ''; }
function talk(dt) { if (bedGain) bedGain.gain.setTargetAtTime(call ? 0.5 : 1, ctx.currentTime, 0.15); if (!call) return; const c = CUES[call.k]; call.t += dt; let i = call.i; while (i + 1 < c.cues.length && c.cues[i + 1][0] <= call.t + 0.05) i++; if (i !== call.i) { call.i = i; $('say').textContent = c.cues[i][1]; } if (call.t > c.t + 0.5) { call = null; $('cap').className = ''; } }
const quiet = () => { snd.hush(); snd.air(0); call = null; $('cap').className = ''; };

// ── the minute ──
function setMode(m) { mode = m; T0 = 0; document.body.className = m; for (const k of ['title', 'pause', 'over']) $(k).hidden = k !== m; if (m === 'title' || m === 'over' || m === 'pause') { drag = null; $('knob').hidden = true; if (input.device !== 'touch') { const f = $({ title: 'go', pause: 'resume', over: 'again' }[m]); if (f && !f.hidden) f.focus({ preventScroll: true }); } } }
function start() { A = createRadar(); F = L = null; said = {}; tag = null; status = 'IN FLIGHT'; near = 99; texAt = -1; $('tag').className = ''; seed = window.__seed || (Math.random() * 1e9) | 0; quiet(); setMode('radar'); bed('open'); goFull(); keepAwake(true); hint(input.device === 'pad' ? 'Stick up or down: choose an empty area' : touch || input.device === 'touch' ? 'Drag up or down: choose an empty area' : 'Up or down: choose an empty area'); }
let was = null, hinted = ''; const playingNow = () => ['radar', 'tower', 'scan', 'land', 'line'].includes(mode);
function pause() { if (!playingNow()) return; was = [mode, T0]; setMode('pause'); if (ctx) ctx.suspend(); keepAwake(false); }
function resume() { if (mode !== 'pause') return; if (ctx) ctx.resume(); const [m, t] = was; setMode(m); T0 = t; keepAwake(true); }
const hint = (s) => { if (s !== hinted) { hinted = s; $('hint').textContent = s; $('hint').className = s ? 'on' : ''; } };
const no = () => 7 + runs;

function update(dt) {
  input.update(); at0 += dt; const go = input.pressed('a') || input.pressed('start');
  if (!playingNow()) { if (mode === 'pause' && input.pressed('start')) return resume(); if (mode === 'title') { A.t += dt; A.x = 0.04 + 0.03 * Math.sin(at0 * 0.4); } if (!walk() && go && !/^(BUTTON|A)$/.test(document.activeElement.tagName)) mode === 'pause' ? resume() : mode === 'over' && $('again').hidden ? 0 : start(); return; }
  if (input.pressed('start')) return pause(); T0 += dt; talk(dt); const s = input.stick(), c = drag ? { x: drag.dx, y: -drag.dy } : { x: s.x, y: -s.y };
  if (mode === 'radar') {
    const t = T0, r0 = A.near; stepRadar(A, dt, -c.y, YS); if (r0 !== undefined && A.near !== r0) { b({ freq: 740, dur: 0.09, type: 'sine', vol: 0.1 }); buzz(12); }
    if (t > 0.6) say('head'); if (t > 3.5) say('darn'); if (t > 7.3 && !said.turn && !said.straight) say(A.turns ? 'turn' : 'straight'); if (t > 10.7) say('empty'); if (t > 5 || A.turns > 1) hint('');
    status = t < 0.7 ? 'IN FLIGHT' : t < 3.4 ? 'CONFIRM HEADING' : t < 5.4 ? 'NO REPLY' : Math.abs(c.y) > 0.3 ? (c.y > 0 ? 'TURNING. WHY' : 'TURNING AGAIN') : t < 8 ? 'THINKING ABOUT IT' : t < 10.7 ? 'NO REPLY' : 'EMPTY AREA. FINE';
    if (A.pick !== null) { place = A.pick; const w = createWorld(place, seed); F = createFlight(w); scan.begin(w); eye.set(0, 49, 38); setMode('tower'); }
  } else if (mode === 'tower') { if (T0 > 1.0) say('inform'); scan.work(film ? 400 : 5); if (T0 > TOWER) { while (!scan.work(50)); setMode('scan'); bed('scan', 1.4); } }
  else if (mode === 'scan') {
    stepFlight(F, dt, c); near += (F.near - near) * Math.min(1, dt * 9); snd.air(0.7 + F.lift * 0.6 + Math.abs(F.vy) / 26); if (T0 > 1.5 && T0 < 6.5 && !F.lifted) hint('Warm air lifts you. It comes from people.'); else if (T0 > 9 && T0 < 14 && !store('knows')) hint('Push down to land. Far from everybody.'); else hint('');
    if (T0 > 1.7) say(`f${place}`); if (T0 > 13 && F.y < 24 && !call) say('low');
    for (const e of [...F.events]) { if (e.type === 'lift') { z({ dur: 1.1, vol: 0.2, cutoff: 900 }); b({ freq: 196, to: 392, dur: 0.9, type: 'sine', vol: 0.09 }); buzz([15, 30, 15]); input.rumble(300, 0.2, 0.4); } else if (e.type === 'meet') { tag = { s: e.s, t: 0 }; b({ freq: 587, dur: 0.5, type: 'sine', vol: 0.05 }); } else if (e.type === 'down') land(e); }
    if (F.near < 26 && F.y < 34 && T0 - tick > 0.12 + F.near / 60) { tick = T0; b({ freq: 1180 - F.near * 14, dur: 0.05, type: 'sine', vol: 0.05 }); }
  } else if (mode === 'land') { if (F.ok && T0 > 0.35) hint(''); if (T0 > (F.ok ? 1.5 : 0.9)) { setMode('line'); if (F.ok) bed('line', 0.8); } }
  else if (mode === 'line') {
    const t = T0, end = L.pts.length - 1; pen = t < 2.1 ? L.desk : F.ok ? mix(L.desk, end, u(t, 2.1, 7.0)) : mix(L.desk, L.land, u(t, 2.1, 4.6)); if (t > 2.1 && t < 7 && F.ok && T0 - tick > 0.09) { tick = T0; z({ dur: 0.08, vol: 0.05 + 0.03 * Math.sin(t * 9), cutoff: 5200 }); }
    if (F.ok) { if (t > 6.6) say(runs % 4 === 3 ? 'rec' : runs > 1 ? 'sorry' : `s${place}`); if (t > 9.4) say('okay'); if (t > 7.4 && $('verdict').textContent === '') { $('verdict').textContent = verdict(F.d, F.who.who, true); $('verdict').className = 'on'; } if (t > 12.6) finish(); } else { if (t > 6.6 && $('verdict').textContent === '') { $('verdict').textContent = verdict(0, '', false); $('verdict').className = 'on'; } if (t > 8.6) finish(); }
  }
  if (tag) { tag.t += dt; if (tag.t > 3.4 || mode !== 'scan') { tag = null; $('tag').className = ''; } }
}
function land(e) {
  tick = 0; hint(''); L = compose(A.way, F.way, F.ok, F.W.stops); $('verdict').textContent = ''; $('verdict').className = ''; downT = 0; snd.air(0); setMode('land'); store('knows', 1);
  if (F.ok) { z({ dur: 0.5, vol: 0.4, cutoff: 260 }); b({ freq: 90, to: 48, dur: 0.4, type: 'sine', vol: 0.4 }); buzz(50); input.rumble(260, 0.6, 0.3); } else { quiet(); if (bedGain) bed(null, 0.1); } void e;
}
function finish() { call = null; $('cap').className = ''; const P = PLACES[place]; seen[place] = P.name; store('seen', seen); runs++; store('runs', runs); let text = ''; if (F.ok) { const d = Math.round(F.d), old = best[P.id] || 0; if (d > old) { best[P.id] = d; store('best', best); } text = old && d > old ? `Your furthest from ${P.about}.` : old ? `Your furthest from ${P.about}: ${best[P.id]} m.` : ''; const n = seen.filter(Boolean).length; if (!old) text = n < 3 ? `${3 - n === 1 ? 'One area is' : 'Two areas are'} still marked empty.` : 'Nothing on the map is marked empty now.'; } $('sum').textContent = text; $('share').hidden = !F.ok; $('share').textContent = 'Share my line'; setMode('over'); keepAwake(false); }

// ── drawing ──
function radarState() { return { t: mode === 'title' ? at0 + 1 : A.t + (mode === 'tower' ? T0 : 0), x: A.x, y: A.y, way: A.way, status, no: no(), seen, near: mode === 'title' ? -1 : A.near, half: W / 2 / cover(), also: mode === 'tower' && T0 > 3.6 ? T0 - 3.5 : 0 }; }
function draw() {
  if (!scan) return; const px = gl.height / H, t = T0, m = mode === 'pause' ? was[0] : mode, tt = mode === 'pause' ? was[1] : t; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, over.width, over.height);
  if (m === 'title' || m === 'radar') { const k = cover() * D; g.setTransform(k, 0, 0, k, over.width / 2 - RW / 2 * k, over.height / 2 - RH / 2 * k); drawRadar(g, radarState()); return; }
  R.setRenderTarget(null);
  if (m === 'tower') {
    const ft = 6.1 + tt * 1.13; R.setClearColor(DARK, 1); R.clear(); if (texAt < 0 || film || tt - texAt > 1 / 12) { texAt = tt; rg.setTransform(0.5, 0, 0, 0.5, 0, 0); drawRadar(rg, radarState()); tower.tex.needsUpdate = true; } C.fov = W / H > 1.65 ? 30 : 38; tower.draw(C, ft, 1.72 / 2 / Math.tan(C.fov * Math.PI / 360) * (H / RH) / cover()); return;
  }
  const o = m === 'scan' || m === 'land' ? 0 : tt, ink = m === 'line' ? ez(u(o, 0.35, 1.5)) : m === 'over' ? 1 : 0, fold = m === 'line' ? u(o, 0, 1.9) : 1; bg.lerpColors(DARK, PAPER, ink); R.setClearColor(bg, 1); R.clear();
  const [k, ox, oy] = sheet();
  if (F && m !== 'over' && !(m === 'line' && o > 2.4)) {
    const f = F, S = scan, dt = 1 / 60, wide = W / H; at.set(f.x, f.y, -f.z); S.mis.position.copy(at); v3.set(f.x + f.vx, f.y + f.vy * 0.9, -f.z - 25); S.mis.lookAt(at.clone().multiplyScalar(2).sub(v3)); S.mis.rotateZ(calm.matches ? 0 : f.vx * 0.028); S.mis.visible = true;
    const back = m === 'land' ? 30 + tt * 3 : 30; eye.x += (f.x * 0.97 - eye.x) * 0.16; eye.y += (Math.max(f.y + 6.5, 9) - eye.y) * 0.1; eye.z = -f.z + back; C.position.copy(eye); look.set(f.x * 0.97 + f.vx * 0.1, eye.y - 12.5, -f.z - 26); C.lookAt(look); C.fov = wide > 1 ? 46 : 60; C.updateProjectionMatrix(); void dt;
    S.set({ wave: m === 'scan' ? (u(tt, 0.1, 3.4) ** 1.5) * 420 : 420, fold: m === 'line' ? fold : 0, ink, pix: px, at, fit: [540 * k / W, 960 * k / H, (ox + 270 * k) / W * 2 - 1, 1 - (oy + 480 * k) / H * 2] }); S.move(f.t + (m === 'land' ? tt : 0)); R.toneMappingExposure = 1; R.render(S.S, C); if (m === 'scan' || m === 'land') instruments(m, tt);
  }
  if (m === 'line' || m === 'over') { g.setTransform(D * k, 0, 0, D * k, ox * D, oy * D); g.globalAlpha = m === 'over' ? 1 : u(o, 1.4, 2.0); if (ox > 1) { g.strokeStyle = '#191919'; g.lineWidth = 1.9; g.beginPath(); g.moveTo(W > H ? Math.max(-ox / k, -70) : -ox / k - 5, 792); g.lineTo(-18, 792); g.stroke(); } drawLine(g, L, m === 'over' ? 1e9 : pen, m === 'over' ? 1 : u(o, 1.7, 2.3), F.ok ? (m === 'over' ? 9999 : Math.max(0, o - 7) * 130) : 0); g.globalAlpha = 1; }
}
const spot = (x, y, zz) => { v3.set(x, y, -zz).project(C); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H, v3.z < 1]; };
function instruments(m, tt) {                                                 // a line to the ground, and how far the nearest person is
  const f = F, h0 = hill(f.W, f.x, f.z), a = Math.min(1, m === 'scan' ? u(tt, 1.2, 2) : 1 - u(tt, 1.1, 1.5)), hot = cl(1 - (near - 9) / 34), col = `rgb(${mix(150, 255, hot) | 0},${mix(225, 128, hot) | 0},${mix(238, 88, hot) | 0})`; g.setTransform(D, 0, 0, D, 0, 0); g.globalAlpha = a; g.strokeStyle = g.fillStyle = col; g.lineWidth = 1.6;
  const p0 = spot(f.x, f.y - 1.4, f.z), p1 = spot(f.x, h0 + 0.3, f.z); g.setLineDash([3, 5]); g.beginPath(); g.moveTo(p0[0], p0[1]); g.lineTo(p1[0], p1[1]); g.stroke(); g.setLineDash([]); g.beginPath(); const rr = m === 'land' ? 3 + tt * 16 : 3; for (let i = 0; i <= 28; i++) { const q = i / 28 * 6.2832, s = spot(f.x + Math.cos(q) * rr, h0 + 0.3, f.z + Math.sin(q) * rr); i ? g.lineTo(s[0], s[1]) : g.moveTo(s[0], s[1]); } g.stroke();
  if (f.who && (near < 60 || m === 'land') && (m !== 'land' || f.ok)) { const w = spot(f.who.x, h0 + 1, f.who.z); if (w[2]) { g.globalAlpha = a * (m === 'land' ? 1 : 0.55); g.beginPath(); g.moveTo(p1[0], p1[1]); g.lineTo(w[0], w[1]); g.stroke(); } }
  g.globalAlpha = a; if (m === 'land' && !f.ok) return; const size = m === 'land' ? 46 : 30, x = cl(p0[0] + 34, 16, W - 104), y = m === 'land' ? cl(p1[1] - 26, 90, H * 0.7) : Math.min(p0[1] + 78, H * 0.66); g.font = `500 ${size}px Inter`; g.shadowColor = '#000'; g.shadowBlur = 10; g.fillText(`${Math.round(m === 'land' ? f.d : near)} m`, x, y); g.shadowBlur = 0; if (m === 'scan' && tt < 7) { g.font = '400 13px Inter'; g.fillText('to the nearest person', x, y + 18); }
  g.globalAlpha = 1; if (tag && m === 'scan') { const s = tag.s, q = spot(s.x, hill(f.W, s.x, s.z) + 11, s.z), e = $('tag'); if (q[2] && q[1] > 0) { const n = Math.ceil(s.tag.length * u(tag.t, 0.1, 0.8)); e.textContent = s.tag.slice(0, n); e.className = 'on'; const w = e.offsetWidth, X = cl(q[0] - w / 2, 14, W - w - 14), Y = cl(q[1] - 58, 72, H * 0.4); e.style.transform = `translate(${X}px,${Y}px)`; g.globalAlpha = 0.9 * (1 - u(tag.t, 2.9, 3.4)); e.style.opacity = g.globalAlpha; g.strokeStyle = '#ffc79c'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(cl(q[0], X, X + w), Y + 27); g.stroke(); g.globalAlpha = 1; } else e.className = ''; }
}

// ── something to send ──
function card() { const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const q = c.getContext('2d'); q.fillStyle = '#f4f1ea'; q.fillRect(0, 0, 1080, 1350); q.fillStyle = '#191919'; q.font = '62px News'; const l = ['']; for (const w of `My missile missed ${F.who.who} by ${Math.round(F.d)} metres.`.split(' ')) { const n = `${l.at(-1)} ${w}`.trim(); if (q.measureText(n).width > 940) l.push(w); else l[l.length - 1] = n; } l.forEach((s, i) => q.fillText(s, 70, 118 + i * 72)); q.save(); q.translate(118, 60); q.scale(1.56, 1.56); q.translate(0, -26); drawLine(q, L, 1e9, 1, 9999); q.strokeStyle = '#191919'; q.lineWidth = 1.9; q.beginPath(); q.moveTo(-90, 792); q.lineTo(-18, 792); q.stroke(); q.restore(); q.font = '26px Inter'; q.fillStyle = '#7a7366'; q.fillText('Missiles with Love · the map said empty', 70, 1385 - 70); return c; }
async function share() { const c = card(), blob = await new Promise((r) => c.toBlob(r, 'image/png')), file = new File([blob], 'my-missile.png', { type: 'image/png' }); try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file] }); return; } } catch (e) { if (e.name === 'AbortError') return; } const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); $('share').textContent = 'Saved'; }

// ── thumbs and keys ──
over.addEventListener('pointerdown', (e) => { if (!playingNow() || drag) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; try { over.setPointerCapture(e.pointerId); } catch { /* it has gone */ } if (mode === 'line' || mode === 'land') return; const k = $('knob'); k.hidden = false; k.style.left = `${e.clientX}px`; k.style.top = `${e.clientY}px`; k.firstChild.style.transform = ''; });
addEventListener('pointermove', (e) => { if (!drag || e.pointerId !== drag.id) return; const dx = (e.clientX - drag.x) / 54, dy = (e.clientY - drag.y) / 54, m = Math.max(1, Math.hypot(dx, dy)); drag.dx = dx / m; drag.dy = dy / m; $('knob').firstChild.style.transform = `translate(${drag.dx * 34}px, ${drag.dy * 34}px)`; });
const up = (e) => { if (drag && e.pointerId === drag.id) { drag = null; $('knob').hidden = true; } }; addEventListener('pointerup', up); addEventListener('pointercancel', up); over.addEventListener('contextmenu', (e) => e.preventDefault());
// a lifted finger is enough: some browsers never make a click out of it right after a drag
function press(id, fn) { const e = $(id); let done = -1e9; e.addEventListener('pointerup', (q) => { if (q.pointerType === 'mouse' || document.elementFromPoint(q.clientX, q.clientY) !== e) return; done = performance.now(); fn(); }); e.addEventListener('click', () => { if (performance.now() - done > 700) fn(); }); }
press('go', start); press('again', start); press('restart', () => { if (ctx) ctx.resume(); start(); }); press('resume', resume); press('pauseBtn', pause); press('share', share);
const mute = () => { snd.sfx.mute(!snd.sfx.muted); $('sound').textContent = snd.sfx.muted ? 'Sound is off' : 'Sound is on'; }; press('sound', mute); $('sound').textContent = snd.sfx.muted ? 'Sound is off' : 'Sound is on';
addEventListener('keydown', (e) => { if (e.repeat) return; if (e.code === 'KeyP' || e.code === 'Escape') mode === 'pause' ? resume() : pause(); if (e.code === 'KeyM') mute(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
function walk() { const l = [...document.querySelectorAll(`#${mode} button, #${mode} a`)].filter((q) => q.getClientRects().length), d = (input.pressed('down') || input.pressed('right') ? 1 : 0) - (input.pressed('up') || input.pressed('left') ? 1 : 0); if (d && l.length) l[(l.indexOf(document.activeElement) + d + l.length) % l.length].focus(); if (input.device === 'pad' && input.pressed('a') && /^(BUTTON|A)$/.test(document.activeElement.tagName)) { document.activeElement.click(); return true; } return false; }

Promise.all(['24px Mono', '400 24px Inter', '500 24px Inter', '24px News', 'italic 24px News'].map((f) => document.fonts.load(f))).catch(() => {}).then(() => {
  const pacer = createPacer({ name: 'map-says-empty', prove: true, onScale: (s) => { scale = s; fit(); } }); scale = film ? 1 : pacer.scale; fit(); setMode('title'); draw();
  rg.setTransform(0.5, 0, 0, 0.5, 0, 0); tower = createTower(R, rc); scan = createScan(HOME, touch && !film ? 0.75 : 1); R.compile(tower.S, C); R.compile(scan.S, C);
  run({ update, draw }, { due: pacer.due });
  window.__empty = { get mode() { return mode; }, get F() { return F; }, get A() { return A; }, get L() { return L; }, get T() { return T0; }, get call() { return call; }, update, draw, start, card, pilot, scan, tower, R, YS, seen, best, set runs(v) { runs = v; } };
});
