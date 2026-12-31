// MAIN — the couch: who is sitting where, what they are playing, the HUD, the loop.
// The menus are front.js and its page, the sim owns the rules, the view the look; the rest of the DOM is touched here.

import { Beat } from './beat.js?v=58';
import { Sim, initPhysics, DT, noInput, seatsOn, WEAPONS } from './sim.js?v=58';
import { ViewCompatible } from './view-lite.js?v=58';
import { COLORS, CREW } from './palette.js?v=58';
import { Input } from './input.js?v=58';
import { Audio, LEVELS } from './audio.js?v=58';
import { Fear } from './fear.js?v=58';
import { Voices } from './voice.js?v=58';
import { CouchHud, SHORT } from './couch-hud.js?v=58';
import { SHOUTS, shouts } from './shouts.js?v=58';
import { bankWord, effort, idle, inDanger, marks, urgent } from './words.js?v=58';
import { homeLeft } from './homecoming.js?v=58';
import { CLASSIC, DAM_BREAK, PACES, atPace } from './river.js?v=58';
import { COURSES as LIST, TOUR, trip } from './tour.js?v=58';
import { Ease } from './ease.js?v=58';
import { award, count, finest, medal, verdict } from './medals.js?v=58';
import { Front } from './front.js?v=58';
import { Wipe } from './wipe.js?v=58';
import { ORD, cupTable, table } from './results.js?v=58';
import { icon } from './icons.js?v=58';
import { after as nextTube, earned, picture, toCome, wear, worn as tubeWorn } from './skins.js?v=58';
import { TWISTS, tonight, worth } from './night.js?v=58';
import { Grudge } from './grudge.js?v=58';
import { Lesson, pond } from './lesson.js?v=58';
import { Coach } from './coach.js?v=58';
import { Behind } from './behind.js?v=58';
import * as badges from './badges.js?v=58';
import { show as showBadge } from './badge.js?v=58';
import { Taking, keep, nameOf as ghostName, recall, when, where } from './ghost.js?v=58';

export const VERSION = 58;
const $ = id => document.getElementById(id);
const qs = new URLSearchParams(location.search);

const input = new Input(), audio = new Audio(), voices = new Voices(audio), wipe = new Wipe();
const coach = new Coach($('coach')), behind = new Behind($('labels')); const couchHud = new CouchHud($('world'));   // panes, cards, tags and drop warnings for two or more in the canyon
let view, sim = null, mode = 'boot';     // lobby (the menus) | play | pause | options | results | map (on the way to the next stop of a tour)
let fear = null;                         // how scared everybody is (fear.js); the faces and the voices read it
let seats = [];                          // device ids, in the order they sat down
let who = {};                            // device id → which of the crew it plays (their colour, face, temper and voice)
try { const w = JSON.parse(localStorage.getItem('tooberz:who')); if (w && typeof w === 'object' && !Array.isArray(w)) who = w; } catch { /* the first in line */ }
let bots = null, crowd = null;                 // CPU tubers filling the river, and LAST ONE AFLOAT, where more is better
let seedN = +(qs.get('seed') || 0) || (Date.now() % 9973) + 1;
let devOf = [];                          // tuber id → device (or null for a bot)
let acc = 0, last = 0, lastCount = 9;
let freeze = 0, freezeCool = 0, slow = 0;   // hit-stop and the winner's slow motion: the LOOP's time, never the sim's
let prevRank = [], rankPopT = [];
const inputs = [];
let heard = 0;                            // the last thunder we played
let pendingAct = '';                     // a tapped menu line, handled on the next frame
let optFrom = 'lobby';                   // the screen the options go back to
const sel = { pause: 0, options: 0, results: 0 };    // the highlighted line of each menu
const pref = { post: true, shake: true, flash: true, ghost: true, left: false, large: false };
for (const k in pref) try { const v = localStorage.getItem('tooberz:' + k); if (v !== null) pref[k] = v !== '0'; } catch { /* defaults */ }
const THUMBS = ['small', 'normal', 'big'];         // the buttons on the glass
pref.thumbs = 'normal'; try { const t = localStorage.getItem('tooberz:thumbs'); if (THUMBS.includes(t)) pref.thumbs = t; } catch { /* default */ }
const COUCH = ['auto', 'split', 'shared'];         // how two or more people share the screen (panes.js)
pref.couch = 'auto'; try { const c = localStorage.getItem('tooberz:couch'); if (COUCH.includes(c)) pref.couch = c; } catch { /* default */ }
let grabbed = false;                     // somebody on this couch has grabbed somebody: no more telling how
const scr = { x: 0, y: 0, on: false };

// Daily Rush uses the same fixed-step race as couch play. Save one coarse
// distance trace locally, not an input replay or a second physics simulation.
const today = () => new Date().toISOString().slice(0, 10);
// Daily Rush stays on the original course and preserves v7 records.
const dailyKey = 'tooberzDaily:7';
// every river there is comes from one list (tour.js); a level of the World Tour is a button of its own
const COURSES = LIST.map(c => c.river);
let couchCourse = COURSES.find(c => c.id === qs.get('course')) || TOUR[0].river;      // the first race anybody sees is stop one of the tour, with everybody in it
let R = couchCourse;
// how fast the water runs, in a race and in LAST ONE AFLOAT. The clock and the points keep to Whitewater
const SPEEDS = Object.keys(PACES);
let pace = SPEEDS.includes(qs.get('water')) ? qs.get('water') : 'white';
let raceType = 'classic', trial = null, taking = null, haunted = null, resultsAt = 0, splitUntil = 0, dayBest = null;
// A cup keeps the same seats (including CPU ids) across its heats: five for the Float Night, and the
// WORLD TOUR is one too, down all of its rivers: in their own order for somebody who has never raced, and after
// that in a new one every time (tour.js, trip).
// Store each heat once, by racer id. Reopening the table never adds points.
let toured = false; try { toured = !!localStorage.getItem('tooberz:last'); } catch { /* a first visit, then */ }
const CUPS = {
  // five sprints, drawn again for every night (night.js)
  cup: { name: 'Float Night', get heats() { if (this.of !== seedN) { this.of = seedN; this.five = tonight(TOUR.map(l => l.river), seedN); } return this.five; } },
  tour: {
    name: 'World Tour', n: 0, legs: null,
    get heats() { return this.legs ||= (toured ? trip(seedN + this.n * 977, this.from) : TOUR).map(l => ({ river: l.river, label: l.short === 'Dinosaurs' ? 'Dinos' : l.short.split(' ').pop(), short: l.short })); },
    /** the next one goes another way */
    again() { this.from = this.heats[0].river.id; this.n++; this.legs = null; toured = true; },
  },
};
const heatsOf = () => CUPS[raceType]?.heats;                                // nothing unless a cup is on
// one for whoever is last, one more for each place, and two more for winning. Six or fewer always count from six: 8 5 4 3 2 1
const pointsFor = (place, n = sim.tubers.length) => Math.max(6, n) - place + 1 + (place === 1 ? 2 : 0);
const scale = n => Array.from({ length: Math.max(6, n) }, (_, i) => pointsFor(i + 1, n)).join('/');
// what you raced last time is what the menus offer this time (v36). An address that names a river still wins
const LAST = 'tooberz:last';
try {
  const l = JSON.parse(localStorage.getItem(LAST)) || {}, n = (v, to) => Number.isInteger(v) && v >= 0 && v <= to ? v : null;
  if (!qs.has('course') && !qs.has('auto')) couchCourse = R = COURSES.find(c => c.id === l.river) || couchCourse;
  if (!qs.has('water') && SPEEDS.includes(l.water)) pace = l.water;
  if (!qs.has('course') && ['classic', 'last', 'tour'].includes(l.type)) raceType = l.type;
  bots = n(l.bots, 7); crowd = n(l.crowd, 7);
} catch { /* the first race, then */ }
function remember() { try { localStorage.setItem(LAST, JSON.stringify({ river: couchCourse.id, water: pace, type: raceType, bots, crowd })); } catch { /* until the tab closes */ } }
let cup = null, going = false;           // going: on to the next river, as soon as it is drawn
let learning = false, lesson = null, taught = 0;                // the first float (lesson.js), and which of its rows is on the card
const twistNow = () => raceType === 'cup' && cup ? heatsOf()[cup.round].twist : null;
const cupTotal = id => cup.heats.reduce((sum, heat) => sum + heat[id], 0);
const selectedRiver = () => learning ? pond() : raceType === 'cup' ? CUPS.cup.heats[cup?.round ?? 0].river : raceType === 'tour' ? atPace(CUPS.tour.heats[cup?.round ?? 0].river, pace) : raceType === 'daily' ? CLASSIC : atPace(couchCourse, pace);
const open = (type = raceType) => type === 'classic' || type === 'last';     // the two that go down any river
const minBots = () => raceType === 'last' ? Math.max(0, 3 - Math.max(1, seats.length)) : heatsOf() && seats.length < 2 ? 1 : 0;
const maxBots = () => seatsOn(selectedRiver()) - Math.max(1, seats.length);
// nobody has pressed CPU yet: a tour river is full (six on a phone and in the flat drawing), the canyon and the old rivers are as they were
const usual = () => selectedRiver().level ? (view.compatible || view.phone ? 6 : 8) - Math.max(1, seats.length) : raceType === 'last' ? 5 : 2;
const cpuCount = () => Math.min(maxBots(), Math.max((raceType === 'last' ? crowd : bots) ?? usual(), minBots()));
const nextSeed = n => (n * 31 + 7) % 9973 + 1;
const progress = s => Math.max(0, Math.min(100, (s - R.START_S) / (R.LENGTH - R.START_S) * 100)) + '%';
const delta = d => Math.abs(d) < 0.005 ? 'EVEN' : (d < 0 ? '−' : '+') + Math.abs(d).toFixed(2) + 's';
const hundredths = s => {
  const ticks = Math.round(s * 100);
  return Math.floor(ticks / 6000) + ':' + String(Math.floor(ticks / 100) % 60).padStart(2, '0') + '.' + String(ticks % 100).padStart(2, '0');
};
function bestToday(day) {
  try {
    const b = JSON.parse(localStorage.getItem(dailyKey));
    if (b?.day === day && Number.isFinite(b.time) && b.time > 0 && b.time <= 301 &&
        Array.isArray(b.trace) && b.trace.length > 0 && b.trace.length <= 604 && b.trace.every(Number.isFinite) &&
        Array.isArray(b.splits) && b.splits.length === R.DROPS.length && b.splits.every(Number.isFinite) && (!dayBest || dayBest.day !== day || b.time < dayBest.time)) dayBest = b;
  } catch { /* Without storage a record still lasts until the tab closes. */ }
  return dayBest?.day === day ? dayBest : null;
}
function makeTrial() {
  const day = today();
  return { day, seed: Number(day.replaceAll('-', '')), best: bestToday(day),
    splits: [], trace: [R.START_S], time: 0, fresh: false };
}
function trackRun() {
  const p = sim.tubers[0], a = trial;
  if (a.time || sim.time <= 0) return;
  if (sim.time + 0.0001 >= a.trace.length / 2) a.trace.push(Math.round(p.s * 10) / 10);
  while (a.splits.length < R.DROPS.length && p.s >= R.DROPS[a.splits.length][0]) {
    const i = a.splits.length;
    a.splits.push(sim.time);
    const gain = a.best ? sim.time - a.best.splits[i] : 0;
    $('split').textContent = 'DROP ' + (i + 1) + '   ·   ' + hundredths(sim.time) + (a.best ? '   ' + delta(gain) : '');
    $('split').classList.toggle('ahead', !!a.best && gain < 0);
    splitUntil = sim.time + 2.8;
    audio.event({ t: 'split', ahead: gain < 0 });
  }
  if (!p.finished || p.finishT <= 0) return;
  a.time = p.finishT;
  a.fresh = !a.best || a.time < a.best.time - 0.0001;
  if (a.fresh) {
    dayBest = { day: a.day, splits: a.splits.slice(), time: a.time, trace: a.trace.slice() };
    try { localStorage.setItem(dailyKey, JSON.stringify(dayBest)); } catch { /* session only */ }
  }
}
// a badge, if it is one you did not have (badges.js)
function badge(id, wait = 0) { if (learning || mode !== 'play') return; const b = badges.earn(id); if (b) { showBadge(b, wait); setTimeout(() => audio.event({ t: 'mend' }), wait); } }
badges.volume(() => audio.muted ? 0 : audio.sfxVol);
// somebody on this couch got home: what was it worth?
function gotHome(t) {
  for (const id of badges.home({ place: t.place, swims: t.stats.swims, dunks: t.stats.dunks, rivals: sim.tubers.filter(o => o.bot).length, last: t.wasLast })) badge(id, 1500);
  if (R.level && !learning && badges.been(R.id, STOPS)) badge('been-everywhere', 1500);
}
// what your ghost needs to know: where you are, six times a second, and how it ended
function written() {
  const me = sim.tubers[0]; taking.see(sim, me); if (!me.finished || taking.over) return;
  taking.over = true; taking.beat = haunted && pref.ghost && me.finishT > 0 ? haunted.time - me.finishT : null; if (taking.beat > 0) badge('boo', 1500); if (me.finishT > 0) keep(taking.name, taking.done(me.finishT, R), R);
}
// going past it, and it going past you: said once each time, and not while the two of you are neck and neck
function overtaken(gap) {
  const now = gap > .35 ? 1 : gap < -.35 ? -1 : 0; if (!now || now === haunted.up) return;
  const was = haunted.up; haunted.up = now; if (!was || sim.time < 4 || sim.time < (haunted.said || 0) + 5) return;
  haunted.said = sim.time; const p = sim.tubers[0].rider.translation(); pop(now > 0 ? 'SEE YA, GHOST!' : 'BOO!', { x: p.x, y: p.y + .6, z: p.z }, now > 0 ? 'gold' : 'dim');
}
function paceAt(b, t) {
  if (t >= b.time) return R.LENGTH;
  const i = Math.floor(t * 2), here = b.trace[i] ?? R.LENGTH;
  const next = b.trace[i + 1] ?? R.LENGTH;
  const span = Math.min(0.5, b.time - i / 2);
  return here + (next - here) * ((t - i / 2) / span);
}
const courseLandmarks = river => [
  ...river.NAMES,                                              // the canyon's rapids have names
  ...(river.canyon ? [] : river.RAPIDS).map(([s]) => [s, 'RAPIDS']),
  ...river.DROPS.map(([s], i) => [s, 'DROP ' + (i + 1)]),
  ...river.GATES.map(g => [g.s, 'SPILLWAY']),
  ...river.WHIRLPOOLS.map(({ s }) => [s, 'WHIRLPOOL']),
  [river.LENGTH, 'FINISH']
].sort((a, b) => a[0] - b[0]);
// what the map says is on a river: its own names, or for the two rivers without any, what there is to count
const highlights = r => r.NAMES.length ? r.NAMES.map(n => n[1]) : [['RAPID', r.RAPIDS], ['DROP', r.DROPS], ['SPILLWAY', r.GATES], ['WHIRLPOOL', r.WHIRLPOOLS]].filter(([, l]) => l.length).map(([w, l]) => l.length + ' ' + w + (l.length > 1 ? 'S' : ''));
let landmarks = courseLandmarks(R);
function courseHud() {
  const p = sim.tubers[0], s = seats.length === 1 ? p.s : sim.leadS;
  const next = landmarks.find(l => l[0] > s);
  const end = p.finished && seats.length === 1;
  if (sim.last) return lastHud(p, s);
  $('route').textContent = end ? 'FINISHED' : next ? next[1] + ' · ' + Math.ceil(next[0] - s) + ' m' : 'FINISH';
  $('progress').style.width = progress(end ? R.LENGTH : s);
  $('split').hidden = !(trial && sim.time < splitUntil && !end && mode === 'play');
  if (trial?.best) {
    const ghostS = paceAt(trial.best, trial.time || sim.time);
    $('ghost').style.left = progress(ghostS);
    const diff = Math.round(s - ghostS);
    $('pace').textContent = end ? delta(trial.time - trial.best.time) :
      diff === 0 ? 'PB · EVEN' : Math.abs(diff) + ' m ' + (diff > 0 ? 'AHEAD' : 'BEHIND');
  } else if (trial) $('pace').textContent = 'DAILY RUSH';
  else {
    const gate = R.activeGate(s), pace = $('pace');
    const status = gate && R.gateState(gate, sim.water.t);
    const heat = cup ? `${raceType === 'tour' ? 'TOUR' : 'ROUND'} ${cup.round + 1}/${heatsOf().length}` : '';
    let ghost = ''; if (haunted && pref.ghost && !cup) { const gap = when(haunted, s) - sim.time, at = when(haunted, R.LENGTH); $('ghost').style.left = progress(sim.time >= at ? R.LENGTH : where(haunted, sim.time).s); if (!end) overtaken(gap); const g = end && taking?.beat != null ? taking.beat : gap; ghost = sim.phase !== 'run' && !end ? 'YOUR GHOST IS HERE' : Math.abs(g) < .05 ? 'LEVEL WITH GHOST' : `${Math.abs(g).toFixed(1)} s ${g > 0 ? 'AHEAD OF' : 'BEHIND'} GHOST`; }
    pace.textContent = !status || end ? heat || ghost : status.open ? 'SURGE RIGHT' : 'BYPASS LEFT';
    if (status && !end) pace.textContent += ' · ' + Math.ceil(status.seconds) + 's';
    pace.classList.toggle('release', !!status?.open);
    pace.classList.toggle('bypass', !!status && !status.open);
  }
}

// LAST ONE AFLOAT: how far to the next arch, how many it lets through, and whether you would be one of them
function lastHud(p, s) {
  const L = sim.last, me = seats.length === 1 ? p : null, arch = L.arch, at = me?.out ? me.bank.s : s, chip = $('pace'), next = landmarks.find(l => l[0] > at);
  const you = me && inDanger(sim, me), left = L.arches.length - L.at, m = arch ? Math.max(0, Math.ceil(arch.s - (me?.out ? sim.leadS : s))) : 0;
  $('route').textContent = me?.out ? 'ON THE BANK' : next && next[0] < L.arches.at(-1).s ? next[1] + ' · ' + Math.ceil(next[0] - at) + ' m' : 'THE LAST ARCH';
  $('progress').style.width = progress(at);
  chip.textContent = !arch ? '' : L.photo ? 'TOO CLOSE TO CALL' : (you ? 'YOU ARE LAST' : left > 1 ? left + ' GO ON' : 'ONE GOES ON') + (m ? ' · ' + m + ' m' : '');
  chip.classList.toggle('bypass', !!you); chip.classList.toggle('release', !!me && L.near && !you && !me.out);
}

// the two buttons under the results, and the part of the screen the card leaves to the podium
const RIVALS = badges.RULE.rivals;
const REPLAY = ['rematch', 'results-next', 'results-lobby'];          // left to right; the middle one is only there after a single race of the tour's
function lit(i) { sel.results = i; REPLAY.forEach((id, k) => $(id).classList.toggle('sel', k === i)); }
const after = () => { const i = STOPS.indexOf(R.id); return !cup && !trial && R.level && i >= 0 && TOUR[(i + 1) % STOPS.length] || null; };
function makeRoom() {
  const on = mode === 'results', r = on && $('results').getBoundingClientRect(), beside = r && r.left > innerWidth * .3;
  view.beside = !on ? null : beside ? { x: r.left / innerWidth, y: 1 } : { x: 1, y: Math.max(.2, r.top / innerHeight) };       // the left of it, or the top
}

// ── screens ────────────────────────────────────────────────────────────────
// back from a pause: the river waits a second while you find your hands. Not before the start, which counts by itself
const READY = 1.1; 
function resume() { ready = sim.phase === 'run' ? READY : 0; show('play'); if (ready) { big('READY?'); bigUntil = sim.time + .001; } }
function show(m) {
  if (m !== 'lobby' && !(m === 'options' && optFrom === 'lobby')) noFront();
  mode = m; input.play(m === 'play');
  $('pause').hidden = m !== 'pause';
  $('results').hidden = m !== 'results';
  $('options').hidden = m !== 'options';
  // a line left focused would swallow the next Space, and Space is fire
  if (document.activeElement?.classList.contains('item')) document.activeElement.blur();
  if (m === 'pause' || m === 'options') { sel[m] = 0; drawMenu(m); }
  if (m === 'pause') $('pause-keys').innerHTML = holding();
  if (m === 'results') lit(0);
  makeRoom();
  $('hud').hidden = $('cards').hidden = !(m === 'play' || m === 'pause'); $('coach').hidden = m !== 'play' || !coach.on;
  const ball = m === 'map' || !!front; $('labels').hidden = ball; if (ball) couchHud.root.hidden = true;      // the river's name tags are not the ball's (the couch's own come back by themselves)
  if (front) front.page.root.inert = m !== 'lobby';
  if (m !== 'play') {
    $('big').textContent = '';
    $('split').hidden = true;
    input.releaseTouch();
  }
  $('touch').hidden = !(m === 'play' && seats.includes('touch'));
  document.body.classList.toggle('touch', input.touch.seen);
}

// what your hands do, for whoever is on this couch, on the pause card
const DOES = { kb1: ['WASD', 'Space', 'Q'], kb2: ['Arrows', 'Enter', '.'], pad: ['Left stick', 'RT', 'A'], touch: ['', 'HANDS', 'HOP'] };
function holding() {
  return [...new Set(seats.map(d => d.startsWith('pad') ? 'pad' : d))].map(d => { const [, hand, hop] = DOES[d], go = DOES[d][0] || 'Drag on the ' + (pref.left ? 'right' : 'left');
    return sim.scuffle ? `<span><b>${go}</b> paddle</span><span><b>${hand}</b> tap: use, hold: grab</span><span><b>${hop}</b> hop</span>` : `<span><b>${go}</b> paddle</span><span><b>${d === 'touch' ? 'USE' : hand}</b> use</span><span><b>${hop}</b> hop</span>`; }).map(l => `<div>${l}</div>`).join('');
}
// the whole screen, where the page is allowed to ask for it (a phone's browser and some pages are not)
const canFill = () => !!document.fullscreenEnabled, filled = () => !!document.fullscreenElement;
function fill() { (filled() ? document.exitFullscreen() : document.documentElement.requestFullscreen({ navigationUI: 'hide' }))?.catch?.(() => {}); }
document.addEventListener('fullscreenchange', () => { if (mode === 'options') drawMenu(); });

// ── menus (v18): a line is a tap, a click, a key and a pad press ───────────
const lines = m => [...$(m).querySelectorAll('.item')].filter(el => !el.hidden);
const pct = v => v ? Math.round(v * 100) + '%' : 'OFF';
const onOff = v => v ? 'ON' : 'OFF';
function drawMenu(m = mode) {
  $('o-music').textContent = pct(audio.musicVol);
  $('o-sfx').textContent = pct(audio.sfxVol);
  $('mute').textContent = onOff(!audio.muted);
  $('o-post').textContent = onOff(view.post?.on);
  $('o-shake').textContent = onOff(pref.shake);
  $('o-rumble').textContent = onOff(input.rumbleOn);
  $('o-couch').textContent = (view.panes?.chosen || pref.couch).toUpperCase();
  $('o-fill').textContent = onOff(filled()); $('o-fill').parentElement.hidden = !canFill();
  $('o-couch').parentElement.hidden = !view.panes;
  // phones and Compatible 3D have no finishing pass, and Compatible 3D never shakes
  $('o-post').parentElement.hidden = !view.post;
  $('o-shake').parentElement.hidden = !!view.compatible;
  $('o-flash').textContent = onOff(pref.flash); $('o-ghost').textContent = onOff(pref.ghost); $('o-large').textContent = pref.large ? 'BIG' : 'NORMAL'; $('o-left').textContent = pref.left ? 'LEFT' : 'RIGHT'; $('o-thumbs').textContent = pref.thumbs.toUpperCase();
  // only what there is something to do about: a glass, a controller, a couch
  const glass = input.touch.seen, pad = input.pads.some(Boolean); $('o-left').parentElement.hidden = $('o-thumbs').parentElement.hidden = !glass; $('o-rumble').parentElement.hidden = !pad; if (glass && !pad) $('o-couch').parentElement.hidden = true;
  $('options').style.setProperty('--rows', Math.ceil((lines('options').length - 1) / 2));
  if (!(m in sel)) return;
  const items = lines(m); if (!items.length) return;
  sel[m] = Math.min(sel[m], items.length - 1);
  items.forEach((el, i) => el.classList.toggle('sel', i === sel[m]));
  items[sel[m]].focus({ preventScroll: false });
}
// what was picked this frame, if anything. Enter and Space on the focused line arrive as a click.
function menu(m, act) {
  const items = lines(m); let step = input.navStep();
  if (!step && m === 'options' && getComputedStyle($(m)).display === 'grid') {      // two columns: across is the same line in the other one
    const side = input.devices().reduce((s, d) => s || (d === 'touch' ? 0 : input.sideStep(d)), 0), rows = Math.ceil((items.length - 1) / 2), at = sel[m], to = at + side * rows; if (side && at < items.length - 1 && to >= 0 && to < items.length - 1) step = side * rows;
  }
  if (step) { sel[m] = (sel[m] + step + items.length) % items.length; drawMenu(m); audio.event({ t: 'plop' }); }
  if (!act && (input.hit.has('Enter') || input.hit.has('Space') || input.padHit.some(h => h[0]))) act = items[sel[m]].dataset.act;
  const i = items.findIndex(el => el.dataset.act === act);
  if (i >= 0) sel[m] = i;
  return i >= 0 ? act : '';
}
const wantsOptions = act => act === 'options' || input.hit.has('KeyO') || input.padHit.some(h => h[8]);
function openOptions() { optFrom = mode; show('options'); }
function setPref(k, v) { pref[k] = v; try { localStorage.setItem('tooberz:' + k, v ? '1' : '0'); } catch { /* session only */ } applyPrefs(); }
function applyPrefs() {
  if (view.ghost) view.ghost.on = pref.ghost; view.ghostOff = !pref.ghost; if (haunted) $('ghost').hidden = !pref.ghost && !trial?.best;
  view.shakeOn = pref.shake; view.flashOn = pref.flash; input.touch.mirror = pref.left;
  const c = document.body.classList; c.toggle('lefty', pref.left); c.toggle('large', pref.large); for (const t of THUMBS) c.toggle('thumbs-' + t, t === pref.thumbs);
  if (view.panes) view.panes.pref = pref.couch;
}
function option(act) {
  const next = v => LEVELS[(LEVELS.indexOf(v) + 1) % LEVELS.length];
  if (act === 'o-back') return show(optFrom);
  if (act === 'o-music') audio.setMusic(next(audio.musicVol));
  else if (act === 'o-sfx') { audio.setSfx(next(audio.sfxVol)); audio.event({ t: 'pickup' }); }
  else if (act === 'o-mute') audio.toggle();
  // turned on by hand, it gets a fresh chance before the slow-frame guard judges it again
  else if (act === 'o-post') { setPref('post', view.wantsPost = !view.post.on); view.ease = new Ease(view.phone); view._eased(); }
  else if (act === 'o-fill') fill();
  else if (act === 'o-shake') setPref('shake', !pref.shake);
  else if (act === 'o-flash') setPref('flash', !pref.flash);
  else if (act === 'o-ghost') setPref('ghost', !pref.ghost);
  else if (act === 'o-left') setPref('left', !pref.left);
  else if (act === 'o-large') setPref('large', !pref.large);
  else if (act === 'o-thumbs') { pref.thumbs = THUMBS[(THUMBS.indexOf(pref.thumbs) + 1) % THUMBS.length]; try { localStorage.setItem('tooberz:thumbs', pref.thumbs); } catch { /* session only */ } applyPrefs(); }
  else if (act === 'o-rumble') { input.rumbleOn = !input.rumbleOn; for (let i = 0; i < 4; i++) input.rumble('pad' + i, 160, .5); }
  else if (act === 'o-couch') {
    pref.couch = COUCH[(COUCH.indexOf(pref.couch) + 1) % COUCH.length];
    try { localStorage.setItem('tooberz:couch', pref.couch); } catch { /* session only */ }
    applyPrefs(); if (sim) { view.panes.begin(sim); couchHud.begin(view, sim, COLORS); }        // it changes behind the menu, mid-race too; in front of the ball there is nobody to split yet
  }
  drawMenu('options');
}

let grudge = new Grudge();
let hurry = false; const waiting = () => sim.phase === 'run' && !sim.last && seats.length > 0 && sim.tubers.every(t => t.bot || t.finished) && sim.tubers.some(t => !t.finished);
let got = null;                                    // who put you in the river last, alone on the couch
let ashore = false, bigUntil = 0, ready = 0;                  // the thumbs on this glass belong to somebody on the bank; and when the big word goes
const late = new Map(), tight = new Set();        // drain(): cups that break when they come off, and cords already heard
function newSim(players, countdown, seed = seedN) {
  late.clear(); tight.clear();
  R = selectedRiver(); shouts.begin(R.id, seed);
  landmarks = courseLandmarks(R);
  $('pace').classList.remove('release', 'bypass');
  if (sim) sim.free();
  sim = new Sim({ seed, players, countdown, river: R, rowdy: learning || raceType !== 'daily', last: raceType === 'last' && !learning && players.some(p => !p.bot), night: twistNow() });
  { const w = TWISTS[twistNow()]; $('twist').hidden = !w; if (w) $('twist').innerHTML = `<small>Round ${cup.round + 1} of ${heatsOf().length}</small><b>${w.name}</b><span>${w.say}</span>`; }
  // HOLD ON: in the canyon one button does everything a hand does
  const hands = !!sim.scuffle; $('tgrab').hidden = !sim.rowdy || hands; thumb(hands ? 'HANDS' : 'USE'); $('thop').textContent = 'HOP'; ashore = false; document.body.classList.remove('ashore'); document.body.classList.toggle('hands', hands);
  // alone, in a race of its own or the Daily Rush: this run is written down, and the best one there is comes along (ghost.js)
  const alone = players.filter(p => !p.bot).length === 1 && !learning && !cup && !sim.last, name = alone && (trial ? ghostName('daily', 'white', trial.day) : ghostName(R.id, R.pace || 'white'));
  taking = alone ? new Taking() : null; if (taking) taking.name = name; haunted = alone ? recall(name, R) : null; if (haunted) haunted.up = haunted.said = 0; view.ghostRun = haunted; view.ghostOff = !pref.ghost; $('ghost').hidden = !trial?.best && !(haunted && pref.ghost);
  fear = view.fear = new Fear(sim);
  try { view.setSim(sim); if (view.ghost) view.ghost.on = pref.ghost; }
  catch (error) {
    if (view.compatible) throw error;
    console.warn('Tooberz switched to compatible 3D:', error);
    compatibleGraphics();
  }
  acc = 0;
  $('labels').innerHTML = '';
  couchHud.begin(view, sim, COLORS);
  tags = sim.tubers.map((t, i) => {
    if (!devOf[i]) return null;
    const el = document.createElement('div');
    el.className = 'tag'; el.textContent = seats.length === 1 ? 'YOU' : t.name; el.style.background = COLORS[t.color % COLORS.length];
    $('labels').appendChild(el);
    return el;
  });
}
let tags = [];

const drawn = (river = selectedRiver()) => !view.lookReady || view.lookReady(river);

// ── the menus (front.js) and the ball behind them (globe.js) ───────────────
// While the ball is there nothing else steps or draws, and it lets go of everything it made when a race starts.
// No WebGL, or no ball for whatever reason: the menus stand in front of a river with four CPU tubers on it.
let bench = [], front = null, ballless = false, attract = false;
const flat = () => view.compatible || ballless;
function noFront() { if (!front) return; const had = front.ball; front.close(); front = null; if (had) view.resize(); }
function river() { attract = true; devOf = []; newSim([0, 1, 2, 3].map(color => ({ color, bot: true, name: 'CPU' })), 0); }
/** step: title, or for somebody who has just raced, where to go next */
function toLobby(step = open() ? 'where' : 'game') {
  if (cup && raceType === 'tour') CUPS.tour.again();
  trial = null; cup = null; going = false; attract = false; schoolOut();
  if (sim && !qs.has('seed')) seedN = nextSeed(seedN);
  noFront(); front = new Front({ input, host: couch, step }); $('graphics-mode').hidden = !view.compatible; $('labels').innerHTML = '';
  show('lobby'); if (flat()) river(); else hang();
}
// kept once it is here: on a machine that is busy drawing, even asking for it a second time can take seconds
let globe = null;
const theGlobe = async ms => globe ||= await Promise.race([import('./globe.js?v=58'), new Promise((_, no) => setTimeout(no, ms, Error('it never arrived')))]);
async function hang() {
  const mine = front;
  try {
    const { Ball } = await theGlobe(20000);
    if (front === mine && !flat()) front.hang(Ball, view);
  } catch (error) { if (front === mine) noBall(error); }
}
function noBall(error) { console.warn('Tooberz has no ball today:', error); ballless = true; front?.drop(); }

// what the menus may ask of the couch, and tell it
const TRIPS = {
  tour: () => ({ name: 'World Tour', brief: `${TOUR.length} rivers, a new way round every time, and the Big Falls to finish. Most points wins.`, marks: [] }),
  cup: () => ({ name: 'Float Night', brief: 'Five quick sprints, a new twist in every one. Most points wins.', marks: CUPS.cup.heats.map(h => TWISTS[h.twist].name) }),
  daily: () => { const best = bestToday(today()); return { name: 'Daily Rush', brief: best ? 'Chase the gold diamond to beat your ' + hundredths(best.time) + '.' : 'You and two CPUs down the Original River. Set the first time of the day.', marks: [today() + ' UTC'] }; },
};
const couch = {
  rivers: LIST.map(c => ({ id: c.id, no: TOUR.findIndex(l => l.id === c.id) + 1, name: c.name, brief: c.brief, marks: highlights(c.river) })), waters: SPEEDS.map(id => ({ id, name: PACES[id].name })),
  // a game for one sends the others to the bench, and the next game for more has them back
  get type() { return raceType; }, set type(t) { raceType = t; const all = seats.concat(bench.filter(d => !seats.includes(d) && (!d.startsWith('pad') || input.pads[+d.slice(3)]))); seats = all.slice(0, this.room); bench = all.slice(this.room); }, open,
  plays: t => t === 'classic' || t === 'last' || t === 'daily' || !!CUPS[t],
  get seats() { return seats; }, get room() { return raceType === 'daily' ? 1 : 4; },
  sit(d) { if (seats.includes(d) || seats.length >= this.room) return false; seats.push(d); return true; },
  leave(d) { seats = seats.filter(x => x !== d); },
  /** who is who, first the ones who are in. Nobody yet, or one alone: a friend sits in the pool too, except when it is about choosing */
  cast() { const worn = dress(); if (front?.step === 'who' || worn.length > 1) return worn; const me = worn[0] ?? (CREW[who.last] ? who.last : 0); return [me, [2, 6, 0].find(c => c !== me)]; },
  change: changeCrew, pick: pickCrew,
  get river() { return couchCourse.id; }, set river(id) { couchCourse = LIST.find(c => c.id === id).river; },
  get water() { return pace; }, set water(id) { pace = id; },
  get hasBots() { return raceType !== 'daily'; }, get bots() { return cpuCount(); },
  /** by: one more, one less, or 0 for the next number there is, round and round */
  count(by) {
    const c = cpuCount(), least = minBots(), most = maxBots(), n = by ? Math.max(least, Math.min(most, c + by)) : usual() >= most ? c === least ? most : c - 1 : c === most ? least : c + 1;
    if (raceType === 'last') crowd = n; else bots = n;
  },
  route: () => raceType === 'daily' ? [CLASSIC.id] : (raceType === 'cup' ? CUPS.cup : CUPS.tour).heats.map(h => h.river.id), trip: () => TRIPS[raceType](),
  medal, finest: id => finest(id, SPEEDS), tally: () => raceType === 'last' ? '' : `${medals()} of ${STOPS.length * SPEEDS.length} medals`,
  best(id, water) { try { const t = +localStorage.getItem(recordOf(LIST.find(c => c.id === id).river, water)); return t > 0 ? fmt2(t) : ''; } catch { return ''; } },
  /** the tube the first of you sits in, and what the next one takes */
  get tube() { if (view.compatible) return null; const n = medals(), t = tubeWorn(n), next = toCome(n), all = earned(n); return { name: t.name, svg: picture(t, COLORS[dress()[0] ?? 0]), many: all.length > 1, hint: next ? `${next.need - n} more medal${next.need - n > 1 ? 's' : ''}: ${next.name}` : 'Every tube is yours' }; },
  /** the first float: is it still new to them, and off to it */
  get fresh() { return !coach.knows.has('float') && !medals() && !view.compatible; },
  learn(d) { if (!seats.length) seats = [d]; learning = true; school(); },
  retube() { wear(nextTube(medals()).id); },
  fetch() { view.fetchLook?.(selectedRiver()); }, options: openOptions,
  say(what) { audio.event({ t: { step: 'plop', ready: 'mount', go: 'finish' }[what] || what }); },
};

// ── from one picture to another: the ring closes, the work is done behind it, and it opens again ──
let passage = null, opening = null, tipN = 0;         // passage: what waits for the ring to close · opening: what has to be there before it opens
const TIPS = ['Hold HANDS by somebody to grab them. Let go when a pink word like TIPPY! is over them.', 'HOP slips you out of a grip.', 'Lost your tube? Swim to somebody else’s and hold HANDS.', 'When a wave tips you, lean at the HIGH side.', 'Tap HANDS to use what you picked up.', 'HOP just as a wave throws you up. Land it flat and you shoot forward.', 'A rope over the water is there to be grabbed.', 'Behind? Fast water runs down the middle of the tongues.'];
// a tip names the thing you press: the button on the glass, or the key under this hand
const named = s => { const d = seats[0]; return !d || seats.includes('touch') ? s : s.replace('HANDS', input.name(d)).replace(/^HOP/, `HOP (${input.hopName(d)})`); };
function pass(then, { ready = () => true, up = () => true, ...o } = {}) { if (passage) return; passage = { then, ready, up, read: o.title ? .9 : 0 }; wipe.shut(o); }
const school = () => toRace(startLesson, { title: 'First Float', tip: 'One minute, five things.' });
const toMenus = step => pass(() => toLobby(step), { up: () => flat() || front?.ball?.shown > 1 });
// a Float Night says what the round is while its river is being drawn
const tonightSays = then => { const w = raceType === 'cup' && TWISTS[heatsOf()[cup ? cup.round + (then === nextCupHeat) : 0]?.twist]; return w ? { title: w.name, tip: w.say } : {}; };
const toRace = (then = startRun, o = {}) => pass(then, { title: sim && !front && !hop ? '' : selectedRiver().name, tip: named(TIPS[tipN++ % TIPS.length]), ready: () => drawn(), up: () => !view.cold && !view.warming, ...o, ...tonightSays(then) });
function passing(dt) {
  wipe.tick(dt);
  if (passage && wipe.shutNow && passage.ready()) { const { then, up, read } = passage; passage = null; opening = { up, read, t: 0, seen: 0 }; then(); }
  // two pictures of what is behind it, so that the slow first one is over, and the name of the place has been there long enough to read
  else if (opening && ((opening.t += dt) > 8 || opening.up() && ++opening.seen > 1 && opening.t > opening.read)) { opening = null; wipe.open(); }
}

// Everybody seated is somebody, and nobody is two people: whoever sat down first keeps theirs.
// `who.last` is the one player 1 picked last, so changing from keys to a pad does not change you.
function dress() {
  const worn = [], ok = c => Number.isInteger(c) && c >= 0 && c < CREW.length && !worn.includes(c);
  seats.forEach((d, i) => worn.push([who[d], i ? i : who.last, ...CREW.keys()].find(ok)));
  return worn;
}
function changeCrew(i, step) {
  const worn = dress(), n = CREW.length; let c = worn[i];
  do c = (c + step + n) % n; while (worn.includes(c) && c !== worn[i]);
  pickCrew(i, c);
}
function pickCrew(i, c) {
  const worn = dress(); if (worn.some((w, k) => w === c && k !== i)) return;
  seats.forEach((d, k) => { who[d] = k === i ? c : worn[k]; });   // the others are now sure of theirs too
  if (i === 0) who.last = c;
  try { localStorage.setItem('tooberz:who', JSON.stringify(who)); } catch { /* until the tab closes */ }
}

// THE FIRST FLOAT: a minute on flat water, from the menus. Whoever pressed is in it alone, with a friend who does not mind
function startLesson() {
  noFront(); attract = false; const worn = dress(), mate = [6, 2, 0].find(c => c !== worn[0]);
  devOf = seats.slice(0, 1); input.fresh(); splitUntil = resultsAt = 0; $('big').textContent = ''; $('ghost').hidden = true; trial = null;
  newSim([{ color: worn[0], name: 'P1', bot: false }, { color: mate, name: 'CPU', bot: true }], 1.2, 7); bigUntil = ready = 0; got = null; hurry = false; grudge = new Grudge();
  $('gates').innerHTML = ''; $('leave').textContent = 'Back to the menu'; lastCount = 9; freezeCool = freeze = slow = 0; prevRank = []; rankPopT = [];
  racers(); coach.begin(null); lesson = new Lesson(sim); taught = -1; document.body.classList.add('lesson'); $('lesson').hidden = false; show('play');
}
function schoolOut() { learning = false; lesson = null; document.body.classList.remove('lesson'); $('lesson').hidden = true; }
function teach() {
  if (!lesson) return;
  if (lesson.n !== taught) {
    const at = lesson.at, touch = devOf[0] === 'touch', how = typeof at.how === 'string' ? at.how : touch ? at.how.glass.replace('left', document.body.classList.contains('lefty') ? 'right' : 'left') : at.how.keys.replace('PADDLE', devOf[0].startsWith('pad') ? 'Left stick' : DOES[devOf[0]]?.[0] || 'Arrows');
    if (taught >= 0 && at.id !== 'swim') audio.event({ t: at.id === 'done' ? 'finish' : 'mount' }); taught = lesson.n;
    $('lesson-say').textContent = at.say; $('lesson-how').innerHTML = (touch ? how : how.replace('HANDS', input.name(devOf[0])).replace('HOP', input.hopName(devOf[0]))).replace(/HANDS|HOP|TIPPY!|SPACE|ENTER|RT|WASD|Arrows|Left stick/g, w => `<b>${w}</b>`);
    $('lesson-dots').innerHTML = [0, 1, 2, 3, 4].map(k => `<i class="${k < lesson.i ? 'on' : ''}"></i>`).join(''); $('lesson-skip').hidden = at.id === 'done'; const card = $('lesson').firstElementChild; card.classList.remove('new'); void card.offsetWidth; card.classList.add('new');
    document.body.dataset.teach = at.id;
  }
  if (lesson.over && !passage) { knowsAll(); toMenus('where'); }
}
const knowsAll = () => { coach.all(); };

// a card and a dot for everybody in the river
function racers() {
  document.body.classList.toggle('solo', sim.tubers.filter(t => !t.bot).length === 1); document.body.classList.toggle('crowd', sim.tubers.length > 6);
  $('cards').innerHTML = sim.tubers.map((t, i) =>
    `<div class="card${t.bot ? ' cpu' : ''}" id="cd${i}" style="border-top-color:${COLORS[t.color % COLORS.length]}"><small>${nameOf(t)}${cup ? ` <span class="cup-score"${cupTotal(i) ? '' : ' data-none'}>${cupTotal(i)} pt</span>` : ''}</small><b id="sc${i}">–</b><small class="it" id="it${i}"></small><small class="st" id="st${i}"></small><div class="pull"><i id="pl${i}"></i></div></div>`).join('');
  $('dots').innerHTML = sim.tubers.map((t, i) => `<i class="dot${t.bot ? '' : ' human'}" id="dt${i}" style="background:${COLORS[t.color % COLORS.length]}"></i>`).join('');
}

function startRun() {
  noFront(); attract = false;
  const worn = dress(), rest = [...CREW.keys()].filter(c => !worn.includes(c));
  const players = seats.map((d, i) => ({ color: worn[i], name: 'P' + (i + 1), bot: false }));
  devOf = seats.slice(); input.fresh();
  if (heatsOf() && !cup) cup = { round: 0, heats: [] };
  trial = raceType === 'daily' ? makeTrial() : null;
  splitUntil = resultsAt = 0;
  $('big').textContent = $('big').style.color = '';
  const nb = trial ? 2 : cpuCount();
  for (let i = 0; i < nb; i++) players.push({ color: rest[i], name: 'CPU', bot: true });
  const seed = cup ? seedN + cup.round : trial?.seed ?? seedN;
  view.skin = seats.length ? tubeWorn(medals()) : null;
  newSim(players, 3, seed); bigUntil = ready = 0; got = null; hurry = false; grudge = new Grudge();
  $('gates').innerHTML = (sim.last ? sim.last.arches.slice(0, -1).map(r => [r.s, 'arch']) : R.DROPS.map(([s]) => [s, ''])).map(([s, c]) => `<i class="${c}" style="left:${progress(s)}"></i>`).join('');
  $('leave').textContent = cup ? `Leave ${raceType === 'tour' ? 'the tour' : 'the night'} and clear points` : 'Back to the menu';
  lastCount = 9; freezeCool = freeze = slow = 0; prevRank = []; rankPopT = [];
  racers();
  coach.begin(seats.length === 1 ? seats[0] : null);
  show('play');
}

function nextCupHeat() {
  if (++cup.round === heatsOf().length) {
    cup = null;
    if (!qs.has('seed')) seedN = nextSeed(seedN);
  }
  startRun();
}

function showCup(rows) {
  const { round, heats } = cup, CUP = heatsOf(), { name } = CUPS[raceType];
  const last = round === CUP.length - 1;
  if (!last) view.fetchLook?.(CUP[round + 1].river);
  if (hopping()) theGlobe(60000).catch(() => {});
  heats[round] ??= sim.tubers.map(t => { const n = t.finished ? pointsFor(t.place) : 0; return raceType === 'cup' ? worth(CUP[round].twist, n, t) : n; });
  const board = sim.tubers.map(t => ({ t, total: cupTotal(t.id) })).sort((a, b) => b.total - a.total);
  const top = board[0].total;
  const leaders = board.filter(r => r.total === top);
  const champ = leaders[0].t; if (last && raceType === 'tour' && !champ.bot && leaders.length === 1) badge('round-the-world');
  const heatResult = rows[0].finished ? nameOf(rows[0]) + (rows[0].bot || seats.length > 1 ? ' wins' : ' win') : 'No finishers';
  $('res-title').style.color = '';
  if (!last) {
    $('res-title').textContent = `${raceType === 'tour' ? 'STOP' : 'ROUND'} ${round + 1} / ${CUP.length}`;
    $('res-team').textContent = heatResult + ' · Next: ' + (CUP[round + 1].twist ? TWISTS[CUP[round + 1].twist].name : CUP[round + 1].river.name);
  } else if (!top) {
    $('res-title').textContent = 'NO FINISHERS';
    $('res-team').textContent = `Finish a ${raceType === 'tour' ? 'stop' : 'round'} to win the ${raceType === 'tour' ? 'tour' : 'night'}`;
  } else if (leaders.length > 1) {
    $('res-title').textContent = raceType === 'tour' ? 'TOUR TIE!' : 'IT’S A TIE!';
    $('res-team').textContent = `Shared ${name} · ` + top + ' points each';
  } else {
    $('res-title').textContent = champ.bot || seats.length > 1 ? nameOf(champ).toUpperCase() + ' WINS!' : 'YOU WIN!';
    $('res-title').style.color = COLORS[champ.color % COLORS.length];
    $('res-team').textContent = `${name} champion · ` + top + ' points';
  }
  label('rematch', raceType === 'tour' ? last ? 'New tour' : 'Next stop' : last ? 'New night' : 'Next round', 'SPACE / A'); label('results-lobby', 'Menu', 'ESC / B');
  $('res-table').innerHTML = cupTable(board, { nameOf, heats, labels: CUP.map(h => h.label), round, title: raceType === 'tour' ? 'Tour' : 'Night' });
}

// what a button does, and what else does it: on glass there is nothing else
function label(id, text, keys) { $(id).textContent = text; if (id === 'results-next' || !seats.includes('touch')) { const k = document.createElement('small'); k.textContent = keys; $(id).append(k); } }
// how far off the next medal was: the time between you and whoever stood where it is
const short = (rows, me, got) => { const at = me && got && (got.now || 4) - 1, him = at > 0 && at < me.place && rows.find(t => t.place === at); return him && him.finishT > 0 ? me.finishT - him.finishT : 0; };
function showResults() {
  const rows = sim.standings(), win = rows[0], me = seats.length === 1 && sim.tubers.find(t => !t.bot);
  $('recap').hidden = !trial;
  // a medal for the best of the couch, on a World Tour river, tour or not
  const mine = rows.find(t => !t.bot && t.finished), toured = R.level && !trial && !sim.last && !sim.night, had = medals(), got = toured ? award(R.id, R.pace, mine?.place || 0, rows.filter(t => t.bot).length) : null, line = verdict(got, medals(), STOPS.length * SPEEDS.length, short(rows, mine, got));
  const fresh = earned(medals()).slice(earned(had).length).at(-1);
  $('res-medal').hidden = !line; $('res-medal').textContent = fresh ? line.replace(/ \d+ of \d+$/, '') + ` New tube: ${fresh.name}` : line; $('res-medal').dataset.m = got?.now || 0; $('res-medal').classList.toggle('won', !!got?.won);
  const next = after(); $('results-next').hidden = !next; if (next) label('results-next', 'Next river', next.short || next.name);
  $('results').classList.toggle('cup-results', !!cup); $('results').classList.toggle('long', heatsOf()?.length > 3);
  if (cup) { showCup(rows); show('results'); return; }
  label('results-lobby', open() ? 'Another river' : 'Menu', 'ESC / B');
  label('rematch', trial ? 'Try again' : 'Rematch', 'R / Y');
  $('res-title').style.color = '';
  if (trial) {
    const a = trial;
    $('res-title').textContent = a.fresh ? 'DAILY BEST!' : 'DAILY RUSH';
    $('res-team').textContent = a.time ? hundredths(a.time) + (a.best ? ' · ' + delta(a.time - a.best.time) + ' vs best' : '') : 'No finish · Try again!';
    $('recap').innerHTML = R.DROPS.map((_, i) => {
      const t = a.splits[i];
      return `<div>DROP ${i + 1}<b>${t ? hundredths(t) : '–'}</b>${a.best && t ? delta(t - a.best.splits[i]) : ''}</div>`;
    }).join('');
  } else {
    // the record of a river is the quickest anybody on this couch has been down it, whoever won today.
    // One for each river at each speed; Whitewater keeps the names it had before there were others
    const quick = rows.find(t => !t.bot && t.finishT > 0), record = recordOf(R, R.pace), water = R.pace === 'white' ? '' : PACES[R.pace].name + ' · ';
    let best = 0;
    try { best = +localStorage.getItem(record) || 0; } catch { /* storage disabled */ }
    const fresh = !sim.last && quick && (!best || quick.finishT < best);
    if (fresh) try { localStorage.setItem(record, quick.finishT.toFixed(2)); } catch { /* storage disabled */ }
    $('res-title').textContent = !me || !me.finished && !me.out ? nameOf(win).toUpperCase() + ' WINS!' : me === win ? 'YOU WIN!' : 'YOU CAME ' + ORD[me.place - 1].toUpperCase();
    $('res-title').style.color = COLORS[(me && (me.finished || me.out) ? me : win).color % COLORS.length];
    $('res-team').textContent = water + (sim.last ? 'Last one afloat of ' + rows.length : fresh ? `${best ? 'New river record' : 'First time down'}: ${fmt2(quick.finishT)}` : best ? 'River record ' + fmt2(best) + (taking?.beat < 0 ? ` · Your ghost beat you by ${(-taking.beat).toFixed(1)} s` : '') : 'Nobody on the couch got home');
  }
  $('res-table').innerHTML = table(rows, { nameOf, clock: sim.last ? fmt : hundredths, last: !!sim.last, says: t => grudge.says(t.id) });
  show('results');
}

const say = key => () => shouts.say(key);          // a word is only used up if it is really going to be seen
const STOPS = TOUR.map(l => l.id), medals = () => count(STOPS, SPEEDS);
const fmt2 = s => `${s / 60 | 0}:${(s % 60).toFixed(1).padStart(4, '0')}`;
const fmt = s => `${s / 60 | 0}:${String(s % 60 | 0).padStart(2, '0')}`;

// ── the way to the next stop of a World Tour: three seconds with the ball (globe.js) ──
let hop = null;
const recordOf = (river, water) => (river.id === CLASSIC.id ? 'tooberzBestTime' : 'tooberzBestTime:' + river.id) + (water === 'white' ? '' : ':' + water);
const hopping = () => raceType === 'tour' && !flat() && cup.round + 1 < heatsOf().length && !matchMedia('(prefers-reduced-motion: reduce)').matches;
async function openHop(next) {
  const from = heatsOf()[cup.round].river, mine = cup; let Hop;
  try { ({ Hop } = await theGlobe(4000)); } catch (error) { console.warn('Tooberz has no ball today:', error); }
  if (mode !== 'results' || cup !== mine) return; if (!Hop) return toRace(nextCupHeat, { title: next.name });
  const worn = dress(); pass(() => { hop = new Hop({ view, from: from.id, to: next.id, small: `STOP ${cup.round + 2} OF ${heatsOf().length}`, name: next.name, cast: [worn[0] ?? 0, ...worn.slice(1)], say: couch.say }); hop.next = next; show('map'); }, { up: () => !hop || hop.ball.shown > 1 });
}
function hopTurn(dt, act) {
  const live = !passage && !opening, any = live && (act || input.touch.tap || input.hit.size && !input.hit.has('KeyM') || input.padHit.some(h => Object.values(h).some(Boolean))), did = view.compatible ? 'failed' : hop.frame(dt, any), { next } = hop;
  audio.music('lobby', 0, next.id);
  if (!did || passage) return;
  const on = () => { hop.close(); hop = null; view.resize(); nextCupHeat(); }; if (did === 'failed') { ballless = true; opening = null; wipe.clear(); return on(); }
  hop.g?.dive(); const s = hop.g?.state; toRace(on, { title: next.name, ...(s?.cx ? { x: s.cx, y: s.cy } : null), ready: () => drawn(next) });
}

// ── things that float up off the river ─────────────────────────────────────
let pops = [];
function pop(text, e, cls = '') {
  if (cls === 'dim' && sim.tubers.length > 6) { const us = sim.tubers.filter(t => !t.bot); if (us.length && us.every(t => { const p = t.rider.translation(); return Math.hypot(p.x - e.x, p.z - e.z) > 9; })) return; }      // seven and eight: what the CPUs do to each other over there is their business
  let at = couchHud.spots(view, e.x, e.y + 1, e.z);
  if (!at) { view.toScreen(e.x, e.y + 1, e.z, scr); at = scr.on ? [{ x: scr.x, y: scr.y, host: $('labels') }] : []; }
  if (at.length && typeof text === 'function') text = text();
  for (const { x, y, host } of at) {
    const el = document.createElement('div');
    el.className = 'pop ' + cls; el.textContent = text;
    el.style.left = x + 'px'; el.style.top = y + 'px';
    host.appendChild(el);
    const w = el.offsetWidth, half = w / 2 + 8, wide = host.clientWidth || innerWidth, at = Math.max(half, Math.min(wide - half, x)), tall = el.offsetHeight * .86; el.style.left = at + 'px';      // never cut off at the side of a phone
    // two words are never on top of one another: the new one goes over the ones that are there, or is not said
    const now = performance.now(), over = [...host.querySelectorAll('.wob:not([hidden])')].map(d => ({ host, until: Infinity, x: parseFloat(d.style.left), y: parseFloat(d.style.top) - d.offsetHeight / 2, w: d.offsetWidth, h: d.offsetHeight }));
    const here = [...pops, ...over].filter(q => q.host === host && q.until > now && Math.abs(q.x - at) < (q.w + w) / 2); let top = y, n = 0;
    for (let again = true; again && n < 5;) { again = false; for (const q of here) if (Math.abs(q.y - top) < (q.h + tall) / 2) { top = q.y - (q.h + tall) / 2 - 1; again = true; n++; } }
    if (n && cls === 'dim' && (n > 2 || top < 90)) { el.remove(); continue; }
    el.style.top = top + 'px'; pops = pops.filter(q => q.until > now); pops.push({ host, x: at, y: top, w, h: tall, until: now + 600 });
    setTimeout(() => el.remove(), 950);
  }
}
function big(text, aside = false) {
  const b = $('big'); b.classList.toggle('aside', aside);
  b.textContent = text;
  b.classList.toggle('winner', /WINS?!$/.test(text));
  b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump');
}

// a beat of stillness on a big hit; never two in a row, or the river stutters
// how far from the nearest person on this couch: with eight on the river most of what happens is none of theirs, and a
// picture that stops for a shove round the bend is a picture that stutters
const by = e => Math.min(99, ...sim.tubers.filter(t => devOf[t.id]).map(t => { const p = t.rider.translation(); return Math.hypot(p.x - e.x, p.z - e.z); }));
// and most of what happens is not heard as if it were in your lap either. What is loud carries, and the end of a race is news
const CARRY = { boom: 34, honk: 34, dunk: 20, splash: 18 };
function loudness(e) {
  if (e.x === undefined || devOf[e.id] || devOf[e.by] || devOf[e.who] || devOf[e.to]) return 1;
  const k = Math.max(0, 1 - by(e) / (CARRY[e.t] || 15)); return Math.max(e.t === 'finish' || e.t === 'out' ? .4 : 0, k * (.45 + .55 * k));
}
function sideOf(e) {
  const m = view.camera?.matrixWorld?.elements; if (e.x === undefined || !m || !view.chasing || view.panes?.on) return 0;
  return Math.max(-.65, Math.min(.65, ((e.x - view.focus.x) * m[0] + (e.z - view.focus.z) * m[2]) / 11));
}
function hitStop(s) { if (freezeCool <= 0 && mode === 'play') { freeze = Math.max(freeze, s); freezeCool = 0.35; } }
// a blast near somebody on this couch: light round the edge of the picture, never a white screen, and not again for a second
let flashed = -9;
/** head first into the river, and the picture has been in it too: drops that run down the glass (one person at a time) */
function wet() { const w = $('wet'); w.classList.remove('go'); void w.offsetWidth; w.classList.add('go'); }
function flash(e) {
  const near = by(e); if (!pref.flash || !(near < 12) || sim.clock - flashed < 1 && sim.clock >= flashed) return;
  flashed = sim.clock; const f = $('flash'); f.style.setProperty('--k', (1 - near / 14).toFixed(2)); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go');
}
const nameOf = t => t.bot ? CREW[t.color % CREW.length].name : seats.length === 1 ? 'You' : t.name;      // the computers go by who they are

function drain() {
  for (let e of sim.events) {
    // a plunger's last cup holds on until it lets go: it breaks then, not when it stuck
    if (e.t === 'snapitem' && sim.tubers[e.id].line) { late.set(e.id, e); continue; }
    if (e.t === 'plungeoff' && late.has(e.id)) { e = { ...e, t: 'snapitem', kind: 'plunger' }; late.delete(e.id); }
    view.event(e);
    fear.event(e);
    if (mode === 'lobby') continue;        // the attract river is silent
    if (e.t !== 'danger' && e.t !== 'through' || devOf[e.id]) audio.event(e, loudness(e), sideOf(e));
    if (e.t === 'danger' && devOf[e.id]) input.rumble(devOf[e.id], 130, .6);
    else if (e.t === 'out') {
      const t = sim.tubers[e.id], solo = devOf[e.id] && seats.length === 1;
      if (devOf[e.id]) input.rumble(devOf[e.id], 420, 1);
      if (e.left > 1) { big(solo ? "YOU'RE OUT!" : nameOf(t).toUpperCase() + ' IS OUT!'); $('big').classList.add('winner'); $('big').style.color = COLORS[t.color % COLORS.length]; bigUntil = sim.time + 1.7; }
    }
    if (e.t === 'finish' && devOf[e.id]) gotHome(sim.tubers[e.id]);
    else if (e.t === 'trick' && e.what === 'land' && e.clean && e.n >= badges.RULE.trick && devOf[e.id]) badge('flat-spin');
    else if (e.t === 'boss' && e.what === 'beaten' && devOf[e.id]) badge('duck-off');
    let back = false;
    if (e.t === 'dunk' && seats.length === 1 && !sim.last && !trial) { const me = devOf.findIndex(Boolean), what = grudge.dunk(e, me); if (what === 'payback') { back = true; badge('payback'); pop(say('payback'), e, 'gold'); audio.event({ t: 'mend', id: me, x: e.x, y: e.y, z: e.z }); } if (e.id === me) got = what ? { id: me, who: nameOf(sim.tubers[e.by]).toUpperCase(), again: what === 'again', at: sim.time } : null; }
    if (e.t === 'dunk') { hitStop(devOf[e.id] || devOf[e.by] ? 0.09 : by(e) < 6 ? .035 : 0); if (devOf[e.id]) input.rumble(devOf[e.id], 220, 0.9); if (devOf[e.by]) { input.rumble(devOf[e.by], 90, 0.4); if (e.by !== e.id && !back) audio.event({ t: 'gotem' }); } if (devOf[e.id] && seats.length === 1) wet(); }
    else if (e.t === 'grab') { if (devOf[e.by]) grabbed = true; if (devOf[e.id]) input.rumble(devOf[e.id], 100, .55); }
    else if (e.t === 'toss' && !e.in && (devOf[e.id] || devOf[e.by])) { hitStop(.05); for (const i of [e.id, e.by]) if (devOf[i]) input.rumble(devOf[i], 150, .6); }
    else if (e.t === 'tell' && devOf[e.to]) input.rumble(devOf[e.to], 60, .3);
    else if (e.t === 'rim') { if (devOf[e.id]) input.rumble(devOf[e.id], 120, .5); if (devOf[e.by]) input.rumble(devOf[e.by], 60, .3); }
    else if (e.t === 'thunk' || e.t === 'yank') { if (devOf[e.id]) input.rumble(devOf[e.id], 110, .6); if (devOf[e.by]) input.rumble(devOf[e.by], 60, .35); }
    else if (e.t === 'snapitem' && devOf[e.id]) input.rumble(devOf[e.id], 90, .5);
    else if (e.t === 'stick') { for (const i of [e.id, e.by]) if (devOf[i]) input.rumble(devOf[i], 120, .5); }
    else if (e.t === 'block' && devOf[e.id]) input.rumble(devOf[e.id], 80, .4);
    else if (e.t === 'fizz' && devOf[e.id]) input.rumble(devOf[e.id], e.what === 'go' ? 1400 : 90, .25);
    else if (e.t === 'boom') { if (by(e) < 8) hitStop(0.08); flash(e); }
    else if (e.t === 'pileup' && devOf[e.id]) {
      if (e.hard) hitStop(.04+.035*(e.power??0));
      input.rumble(devOf[e.id], 115+((e.power??0)*85|0), .32+.55*(e.power??0));
    }
    else if (e.t === 'splash' && e.slam > .62 && devOf[e.id]) {
      input.rumble(devOf[e.id], 95 + (e.slam*65|0), .40+.40*e.slam);
    }
    else if (e.t === 'bump') { if (e.hard && (devOf[e.id] || devOf[e.by])) hitStop(0.05); if (devOf[e.id]) input.rumble(devOf[e.id], e.hard ? 160 : 60, e.hard ? 0.8 : 0.35); }
    // somebody else's win while anybody here is still racing is said small and high, out of the way
    else if (e.t === 'finish' && e.place === 1) { if (by(e) < 30) slow = 1.3; big(devOf[e.id] && seats.length === 1 ? 'YOU WIN!' : nameOf(sim.tubers[e.id]).toUpperCase() + ' WINS!', sim.tubers.some(t => devOf[t.id] && !t.finished && !t.out)); $('big').style.color = COLORS[sim.tubers[e.id].color % COLORS.length]; }
    if (e.t === 'low' && devOf[e.id]) { if (e.what === 'soon') pop(say('duck'), e, 'gold'); else if (e.what === 'bonk') { pop(say('bridge'), e); hitStop(.08); input.rumble(devOf[e.id], 220, .8); } }
    if (e.t === 'boss') { const mine = devOf[e.id]; if (e.what === 'up') pop(say('mama'), e, 'gold'); else if (e.what === 'aim' && mine) { pop(say('lookout'), sim.tubers[e.id].rider.translation(), 'gold'); input.rumble(mine, 300, .4); } else if (e.what === 'hit') pop(say('quack'), e, mine ? 'gold' : 'dim'); else if (e.what === 'beaten') pop(say('burst'), e, 'gold'); }
    if (e.t === 'leap' && devOf[e.id] && e.what !== 'plop') { pop(e.what === 'off' ? say('leap') : e.what === 'bull' ? say('bull') : say('flat'), e, 'gold'); input.rumble(devOf[e.id], e.what === 'off' ? 120 : 260, e.what === 'bull' ? .7 : .4); }
    if (e.t === 'bore' && e.what === 'near' && devOf[e.id]) { pop(say('bigone'), e, 'gold'); input.rumble(devOf[e.id], 420, .45); }
    if (e.t === 'trick') {
      const me = devOf[e.id];
      if (me && e.what === 'land') { pop(say(e.clean ? 'trick' + Math.min(4, e.n) : 'sloppy'), { ...e, y: e.y + .6 }, e.clean ? 'gold' : ''); input.rumble(me, 70 + 25 * e.n, .3 + .12 * e.n); }
      else if (me && e.what === 'lip') pop('HOP!', { ...e, y: e.y + .8 }, 'gold');
      else if (me) input.rumble(me, 50, .25);
    }
    if (e.t === 'pickup') pop(WEAPONS[e.kind].name.toUpperCase() + '!', e, devOf[e.id] ? 'gold' : 'dim');
    else if (e.t === 'grab') pop(say('grab'), e, devOf[e.id] || devOf[e.by] ? 'gold' : 'dim');
    else if (e.t === 'thunk' && e.id >= 0) pop(say('plunged'), { ...e, y: e.y + .9 }, devOf[e.id] || devOf[e.by] ? 'gold' : 'dim');
    else if (e.t === 'rimoff' && (e.why === 'hop' || e.why === 'hit')) pop(say('shaken'), e, devOf[e.id] || devOf[e.by] ? '' : 'dim');
    else if (e.t === 'yank' && !e.in) pop(say('yanked'), e, devOf[e.id] || devOf[e.by] ? '' : 'dim');
    else if (e.t === 'snapitem') pop(say(e.kind === 'brolly' ? 'brolly' : 'snap'), e, devOf[e.id] ? 'gold' : 'dim');
    else if (e.t === 'stick') pop(say('stuck'), e, devOf[e.id] || devOf[e.by] ? 'gold' : 'dim');
    else if (e.t === 'unstick') { const p = e.first >= 0 ? sim.tubers[e.first].rider.translation() : e; if (e.why !== 'lost') pop(say(e.why === 'hop' ? 'bye' : e.why === 'time' ? 'friends' : 'rip'), { x: p.x, y: p.y, z: p.z }, devOf[e.id] || devOf[e.by] ? 'gold' : 'dim'); }
    else if (e.t === 'fizz') { if (e.what !== 'shake') pop(say(e.what === 'go' ? 'fizz' : 'flat'), e, devOf[e.id] ? 'gold' : 'dim'); }
    else if (e.t === 'anvil') pop(say('anvil'), e, devOf[e.id] ? 'gold' : 'dim');
    else if (e.t === 'plug') { if (e.what === 'in' ? e.first : e.what === 'spit' && devOf[e.id]) pop(e.what === 'in' ? say('drain') : say('spat'), e, devOf[e.id] || devOf[e.by] ? 'gold' : 'dim'); }
    else if (e.t === 'beach') { if (e.what === 'bonk') { pop(say('beach'), e, devOf[e.id] || devOf[e.by] ? 'gold' : 'dim'); if (devOf[e.id]) input.rumble(devOf[e.id], 110, .5); } }
    else if (e.t === 'block') pop(say('block'), e, devOf[e.id] ? 'gold' : 'dim');
    else if (e.t === 'whisk') pop(say('whisk'), e, devOf[e.id] ? 'gold' : 'dim');
    else if (e.t === 'soak') { if (e.what === 'half' && devOf[e.by]) pop(say('wet'), e, 'gold'); if (e.what === 'start' && devOf[e.id]) input.rumble(devOf[e.id], 90, .35); }
    else if (e.t === 'mend' && devOf[e.id]) pop(say('mend'), e, 'gold');
    else if (e.t === 'slipgrip') pop(say('slipped'), e, devOf[e.id] || devOf[e.by] ? '' : 'dim');
    else if (e.t === 'armsout') pop(say('arms'), e, devOf[e.id] ? '' : 'dim');
    else if (e.t === 'pileup' && e.hard && (devOf[e.id] || devOf[e.by])) pop(say('pileup'), e, 'gold');
    else if (e.t === 'dunk' && !back) pop(say(SHOUTS['in:' + e.why] ? 'in:' + e.why : 'in:crash'), e, devOf[e.id] || devOf[e.by] ? '' : 'dim');
    else if (e.t === 'bubbled') pop(say('bubbled'), e, devOf[e.id] || devOf[e.by] ? '' : 'dim');
    else if (e.t === 'rope') { const mine = devOf[e.who]; if (e.what === 'near') { if (mine) pop('GRAB THE ROPE!', e, 'gold'); } else if (e.what === 'off' && e.good) pop(say('fling'), e, mine ? 'gold' : 'dim'); if (mine && e.what !== 'near') input.rumble(mine, 90, e.what === 'on' ? .5 : .35); }
    else if (e.t === 'party') { const mine = devOf[e.who]; if (e.what === 'fling' || e.what === 'out') pop(say('fling'), e, mine ? 'gold' : 'dim'); else if (e.what === 'up' && mine) pop('HOLD ON!', e); else if (e.what === 'prize') pop(say('loved'), e, mine ? 'gold' : 'dim'); else if (e.what === 'bounce' && mine) pop(say(e.deck ? 'up' : 'boing'), e, e.deck ? 'gold' : ''); if (mine) input.rumble(mine, 90, .5); }
    else if (e.t === 'piece' && e.what === 'gift') pop(say('cheers'), { x: e.fx, y: e.fy, z: e.fz }, devOf[e.who] ? 'gold' : 'dim');
    else if (e.t === 'piece' && e.what === 'five') { pop(say('five'), e, devOf[e.who] ? 'gold' : 'dim'); if (devOf[e.who]) input.rumble(devOf[e.who], 60, .4); }
    else if (e.t === 'piece' && e.what === 'scoop') { pop(say('scoop'), e, devOf[e.who] ? 'gold' : 'dim'); if (devOf[e.who]) input.rumble(devOf[e.who], 160, .7); }
    else if (e.t === 'piece' && e.what === 'bounced') { pop(say('boing'), e, devOf[e.who] ? 'gold' : 'dim'); if (devOf[e.who]) input.rumble(devOf[e.who], 90, .4); }
    else if (e.t === 'piece' && e.what === 'thrown') { pop(e.id === 'hippo' ? say('hippo') : say('geyser'), e, devOf[e.who] ? 'gold' : 'dim'); if (devOf[e.who]) input.rumble(devOf[e.who], 160, .7); }
    else if (e.t === 'piece' && e.what === 'jump') pop('BUNGEE!', e, 'dim');
    else if (e.t === 'piece' && e.what === 'call') pop('TIMBER!', e, 'dim');
    else if (e.t === 'piece' && e.what === 'cross') pop(say('oi'), { x: e.fx, y: e.fy, z: e.fz }, devOf[e.who] ? '' : 'dim');
    else if (e.t === 'piece' && e.what === 'bucket') { pop(say(e.who < 0 ? 'missed' : 'soaked'), e, devOf[e.who] ? '' : 'dim'); if (devOf[e.who]) input.rumble(devOf[e.who], 140, .6); }
    else if (e.t === 'rescue') pop(say('rescue'), e);
    else if (e.t === 'out') pop('OUT!', e, 'gold');
    else if (e.t === 'photo') pop(say('photo'), e);
    else if (e.t === 'through' && devOf[e.id]) pop('THROUGH!', e, 'gold');
    else if (e.t === 'finish') pop([sim.last ? 'LAST ONE AFLOAT!' : '1ST!', '2ND!', '3RD!', '4TH', '5TH', '6TH', '7TH', '8TH'][e.place - 1], e, 'gold');
    else if (e.t === 'go') { $('twist').hidden = true; $('big').style.color = ''; big('GO!'); setTimeout(() => { if ($('big').textContent === 'GO!') $('big').textContent = ''; }, 800); }
    else if (e.t === 'done') resultsAt = performance.now() + (cup ? 2600 : 4200) + homeLeft(sim) * 1000;    // long enough to see the podium
  }
  sim.events.length = 0;
  // a cord going tight is a sound and nothing else, so nobody says it
  if (sim.scuffle && mode !== 'lobby') for (const t of sim.tubers) { const on = t.line?.phase === 'stuck' && t.line.taut > .2; if (on && !tight.has(t.id)) audio.event({ t: 'taut' }); if (on) tight.add(t.id); else if (!(t.line?.phase === 'stuck')) tight.delete(t.id); }
}

function hud() {
  courseHud();
  document.body.classList.toggle('over', sim.phase === 'done');      // nothing left to press
  const css = document.body.classList, couch = css.contains('couch'), touch = css.contains('touch');      // on glass there is a GRAB button
  $('time').textContent = trial ? hundredths(trial.time || sim.time) : fmt(sim.time);
  const targetS = seats.length === 1 ? sim.tubers[0].s : sim.leadS;
  const thumbs = !!sim.tubers[devOf.indexOf('touch')]?.out;
  if (thumbs !== ashore) { ashore = thumbs; thumb('THROW'); $('thop').textContent = 'NEXT'; $('tgrab').hidden = true; document.body.classList.add('ashore'); }
  $('team').textContent = sim.phase === 'done' ? 'RACE OVER' : sim.last ? sim.last.afloat().length + ' AFLOAT' : `${Math.max(0, R.LENGTH - targetS) | 0} m TO GO`;
  const solo = css.contains('solo'), mine = sim.tubers[devOf.indexOf('touch')]; if (mine && !thumbs) thumb(sim.scuffle ? 'HANDS' : 'USE', mine.finished ? null : mine.item);
  sim.tubers.forEach((t, i) => {
    const at = t.finished ? t.place : t.rank, sc = $('sc' + i);
    if (solo && devOf[i] && at !== prevRank[i]) { $('cd' + i).dataset.place = at; $('cd' + i).dataset.of = '/' + sim.tubers.length; if (prevRank[i]) { sc.classList.remove('bump', 'drop'); void sc.offsetWidth; sc.classList.add(at < prevRank[i] ? 'bump' : 'drop'); } }
    sc.textContent = ORD[at - 1];
    // overtaking is the point of a race: say so over the head of whoever just did it
    if (devOf[i] && !t.finished && sim.time > 4 && t.rank < (prevRank[i] ?? 9) && sim.time - (rankPopT[i] ?? -9) > 1.5) {
      rankPopT[i] = sim.time;
      const p = t.rider.translation();
      pop(ORD[t.rank - 1].toUpperCase() + '!', { x: p.x, y: p.y + 0.6, z: p.z }, t.rank === 1 ? 'gold' : '');
    }
    prevRank[i] = t.rank;
    $('cd' + i).classList.toggle('lead', t.rank === 1); $('cd' + i).classList.toggle('danger', inDanger(sim, t)); $('cd' + i).classList.toggle('out', !!t.out);
    if (inDanger(sim, t)) $('sc' + i).textContent = 'LAST!';
    const it = t.item;
    // the marks are the part that changes: in a span of their own, so a long name can never push them out
    const held = $('it' + i), name = it && (couch && touch && SHORT[it.kind] || WEAPONS[it.kind].name), says = it && marks(it, WEAPONS[it.kind].hold);
    if (it) { if (held.said !== name + says || !held.firstElementChild) { held.said = name + says; held.innerHTML = `<span class="ic">${icon(it.kind)}</span><span class="nm">${name}</span> <span class="am">${says}</span>`; } }
    else held.textContent = t.finished ? '' : sim.rowdy ? (couch || solo && sim.scuffle ? grabbed || touch || coach.on ? '' : 'HOLD ' + input.name(devOf[i]) + ' = GRAB' : 'hold ' + input.name(devOf[i], sim.scuffle) + ' to grab') : 'no weapon';
    held.classList.toggle('none', !it);
    const raw = couch ? couchHud.word(t) : t.out ? bankWord(sim, t) : t.finished ? 'FINISHED' : t.bubbleT > 0 ? 'BUBBLED!' : urgent(sim, t) || sim.pieces?.swings?.word(t) || sim.pieces?.party?.word(t) || (t.grip ? (sim.scuffle ? sim.scuffle.card(t) : t.grip.brace >= .24 ? 'RELEASE TO TOSS!' : 'PADDLE AWAY') : t.grippedBy ? (sim.scuffle && t.hopCool > 0 ? 'HANG ON!' : 'HOP TO BREAK!') : !t.seated ? 'SWIMMING!' : t.climbT > 0 ? 'CLIMBING IN' : sim.scuffle?.ready(t) ? 'TIPPY!' : t.dizzyT > 0 ? 'DIZZY!' : t.surgeT > 0 ? 'SPLASH RIDE!' : t.wakeSurf > 0.1 ? 'WAKE SURF!' : '') || idle(sim, t);
    // what it says on the card: until they know, the key that throws; alone, TIPPY! stands over your own head already
    const st = $('st' + i), line = raw === 'THROW!' && t.out && devOf[i] && devOf[i] !== 'touch' && (t.stats.lobs || 0) < 2 ? input.name(devOf[i]) + ' THROWS'
      : raw === 'FINISHED' && solo && devOf[i] && waiting() ? hurry ? 'HERE THEY COME' : (devOf[i] === 'touch' ? 'TAP' : input.name(devOf[i])) + ' = SKIP AHEAD' : raw === 'TIPPY!' ? solo && devOf[i] ? '' : shouts.hold(t.id, 'tippy', t.tippyAt) : raw === 'SWIMMING!' && got && got.id === i && sim.time - got.at < 2 ? got.who + (got.again ? ' AGAIN!' : ' GOT YOU!') : raw === 'SWIMMING!' ? shouts.hold(t.id, 'swim', t.stats.swims) : raw;
    if (st.textContent !== line) st.textContent = line; if (solo && devOf[i]) st.classList.toggle('soft', SOFT.has(raw)); if (couch) st.classList.toggle('long', line.length > 12);
    $('pl' + i).style.width = (effort(t) * 100 | 0) + '%';
    $('dt' + i).style.left = progress(t.finished ? R.LENGTH : t.s);
  });
  // A CPU crossing first should not hide the rest of the race.
  if (sim.firstFinishT >= 0 && sim.time - sim.firstFinishT > 1.2) $('big').textContent = '';
  if (bigUntil && sim.time > bigUntil) { bigUntil = 0; $('big').textContent = ''; }
  if (sim.phase === 'count') {
    const c = Math.ceil(sim.countT);
    if (c !== lastCount && c > 0) { lastCount = c; big(String(c)); audio.event({ t: 'tick' }); }
  }
}

// how it is going, and nothing you have to do about it: said more quietly
const SOFT = new Set(['WAKE SURF!', 'SPLASH RIDE!', 'DIZZY!', 'SWIMMING!', 'CLIMBING IN', 'FINISHED', 'BUBBLED!', 'OUT']);
// the big button on the glass: what it does, and a picture of what is in your hand while there is something
let thumbSays = '';
function thumb(word, it = null) {
  const says = word + (it ? it.kind + marks(it, WEAPONS[it.kind].hold) : ''); if (says === thumbSays) return; thumbSays = says;
  $('tuse').innerHTML = it ? `<span class="ic">${icon(it.kind)}</span><span class="wd">${word}</span><span class="am">${marks(it, WEAPONS[it.kind].hold)}</span>` : word; $('tuse').classList.toggle('has', !!it);
}

// a rival close enough to do something about
const inReach = o => sim.tubers.some(t => devOf[t.id] && t.seated && !t.finished && Math.abs(t.s - o.s) < 6 && Math.abs(t.rider.translation().x - o.rider.translation().x) < 6);
let wobs = [], lastWob = null;
// one lens: the word stands over whoever a shove would put in, for as long as that is true
function wobbly() {
  const put = [], me = sim.tubers.find(t => devOf[t.id]); let head = null;
  if (sim.scuffle && me) { const o = sim.scuffle.pose(me); view.toScreen(o.hx + 1.05 * o.ux, o.hy + 1.05 * o.uy + .5, o.hz + 1.05 * o.uz, scr); if (scr.on) head = { x: scr.x, y: scr.y }; }
  const bad = !view.panes?.on && sim.last && sim.tubers[sim.last.danger];
  if (bad && inDanger(sim, bad)) {
    const d = lastWob ||= Object.assign(document.createElement('div'), { className: 'wob last', textContent: 'LAST!' }), q = bad.rider.translation(); if (!d.isConnected) $('labels').appendChild(d);
    view.toScreen(q.x, q.y + 1.3, q.z, scr); d.hidden = !scr.on; d.style.left = scr.x + 'px'; d.style.top = Math.max(150, scr.y) + 'px';
    if (!d.hidden) { put.push({ x: scr.x, y: scr.y, wide: 90 }); if (tags[bad.id]) tags[bad.id].style.display = 'none'; }
  } else if (lastWob) lastWob.hidden = true;
  for (const t of sim.tubers) {
    const on = sim.scuffle && !view.panes?.on && sim.phase === 'run' && sim.scuffle.ready(t) && (devOf[t.id] || inReach(t)), el = wobs[t.id];
    if (!on) { if (el) el.hidden = true; continue; }
    const d = el || (wobs[t.id] = Object.assign(document.createElement('div'), { className: 'wob' })), o = sim.scuffle.pose(t), word = shouts.hold(t.id, 'tippy', t.tippyAt);
    if (!d.isConnected) $('labels').appendChild(d); if (d.textContent !== word) { d.textContent = word; d.hidden = false; d.wide = d.offsetWidth || 120; }
    view.toScreen(o.hx + 1.05 * o.ux, o.hy + 1.05 * o.uy + .65, o.hz + 1.05 * o.uz, scr);
    // a rival's word on your own hat says it about you: out to their side of it, or not at all if they are right behind you
    if (head && t !== me && Math.abs(scr.x - head.x) < 100 && scr.y > head.y - 45 && scr.y < head.y + 150) { const side = scr.x - head.x; if (Math.abs(side) < 40) scr.on = false; else scr.x = head.x + Math.sign(side) * Math.max(105, d.wide / 2 + 50); }
    const half = d.wide / 2 + 6; scr.x = Math.max(half, Math.min(innerWidth - half, scr.x));
    d.hidden = !scr.on || put.some(o => Math.abs(o.x - scr.x) < Math.max(90, (o.wide + d.wide) / 2) && Math.abs(o.y - scr.y) < 52); d.style.left = scr.x + 'px'; d.style.top = scr.y + 'px';       // two on one spot are one word
    if (!d.hidden) put.push({ x: scr.x, y: scr.y, wide: d.wide }); if (tags[t.id]) tags[t.id].style.display = 'none';
  }
}
function placeTags() {
  couchHud.update(view, sim, id => $('cd' + id), $('hud'));
  sim.tubers.forEach((t, i) => {
    const el = tags[i];
    if (!el) return;
    const p = t.rider.translation();
    view.toScreen(p.x, p.y + 1.15 + (t.rim ? .75 : 0), p.z, scr);                    // on a rim, clear of the face over it
    el.style.display = scr.on && !view.panes?.on && sim.phase !== 'done' && !(view.chasing && devOf[i]) ? '' : 'none';     // the lens behind you is yours: nobody has to be told who that is
        // on the podium the drawing has left the body behind
    el.style.left = scr.x + 'px'; el.style.top = scr.y + 'px';
  });
  wobbly();
  behind.see(view, sim, mode === 'play' && seats.length === 1 && !flat() ? sim.tubers.find(t => !t.bot) : null, COLORS, grudge.owed);
}

// ── the loop ───────────────────────────────────────────────────────────────
function advance(steps) {
  for (let k = 0; k < steps; k++) {
    for (let i = 0; i < sim.tubers.length; i++) {
      const d = devOf[i];
      if (d) input.read(d, inputs[i] || (inputs[i] = noInput()));
      if (d && coach.on) { if (sim.phase === 'done' || sim.tubers[i].out) coach.end(); else coach.see(inputs[i], DT, sim.phase === 'run'); }     // here, because a tap is only there for one step
      // the solo camera turns with the river: UP on the stick is always away from the lens
      const yaw = view.panes?.yaw(i) ?? view.yaw;          // in a pane, the lens of your own
      if (d && yaw) { const n = inputs[i], c = Math.cos(yaw), q = Math.sin(yaw), x = n.mx, a = n.ax; n.mx = x * c - n.mz * q; n.mz = x * q + n.mz * c; n.ax = a * c - n.az * q; n.az = a * q + n.az * c; }
    }
    sim.step(inputs); lesson?.see(inputs[0], sim.events);
    if (trial && mode === 'play') trackRun();
    if (sim.phase === 'run' && mode === 'play') for (const t of sim.tubers) if (!t.bot && t.wasLast === undefined && t.s > R.LENGTH / 2) t.wasLast = sim.tubers.length > RIVALS && sim.tubers.every(o => o === t || o.s > t.s);
    if (taking && mode === 'play') written();
    drain();
    fear.step(DT);
  }
}

function frame(now) {
  requestAnimationFrame(frame);
  if (!beat.draw(now, mode === 'pause' || mode === 'options' && optFrom === 'pause' ? 'still' : mode === 'lobby' && !flat() ? 'ball' : 'race', !!(pendingAct || passage || opening || input.touch.tap || input.touch.pause || input.hit.size))) return; view.unhurried = beat.slow;
  try { turn(now); } finally { input.endFrame(); }     // whatever goes wrong in a picture, a pressed key is only pressed once
}
// the menus have a tune and the sound of nothing else
function quiet() { audio.music('lobby', 0, front?.step === 'where' && open() ? couchCourse.level?.id : null); audio.setRiver(null); audio.setCreak(0); audio.setHose(0); audio.setStorm(0); audio.setPlace(null, view.focus); }
function turn(now) {
  const real = (now - last) / 1000 || 0, dt = Math.min(0.1, real);
  last = now;
  input.poll();
  if (view.lost) { pendingAct = ''; return; }
  let vdt = dt;
  if (input.hit.size || input.padHit.some(h => Object.values(h).some(Boolean))) audio.wake();
  if (input.hit.has('KeyM')) { audio.toggle(); drawMenu(); }
  if (input.hit.has('KeyF') && canFill()) fill();

  passing(real); const live = !passage && !opening, act = live ? pendingAct : ''; pendingAct = '';      // nobody presses anything through a closed ring
  if (mode === 'map') return hopTurn(real, act);
  if (live && (mode === 'lobby' && front.step !== 'title' || mode === 'pause') && wantsOptions(act)) openOptions();
  else if (mode === 'lobby') {
    if (flat() && front.ball) front.drop();                  // the picture was lost, and there is no ball in the other one
    if (flat() && (!attract || R !== selectedRiver() && drawn())) river();
    front.page.root.classList.toggle('river', flat() && attract);
    const did = front.frame(real, act, live);
    if (did === 'failed') { ballless = true; river(); }
    if (did === 'go') { remember(); toRace(startRun, front.aim); }
    if (mode !== 'lobby') return;
    if (!flat()) return quiet();
    if (sim.phase === 'done') river();
  } else if (!live && mode !== 'play') {                       // the ring is closing on it
  } else if (mode === 'play') {
    if (act === 'learn-skip') { knowsAll(); toMenus('where'); }
    if (resultsAt && performance.now() >= resultsAt) showResults();
    else if (input.anyPressed('pause') || devOf.some(d => input.dropped.includes(d))) show('pause');   // a pad that drops out stops the river
  } else if (mode === 'pause') {
    const pick = menu('pause', act);
    if (pick === 'options') openOptions();
    else if (pick === 'resume' || input.anyPressed('pause') || input.padHit.some(h => h[1])) resume();
    else if (pick === 'restart' || input.hit.has('KeyR') || input.padHit.some(h => h[3])) learning ? school() : toRace();
    else if (pick === 'lobby') toMenus();
  } else if (mode === 'options') {
    if (optFrom === 'lobby' && !flat()) { front.frame(real, '', false); quiet(); }
    const pick = menu('options', act);
    if (pick) option(pick);
    else if (input.anyPressed('pause') || input.hit.has('Backspace') || input.padHit.some(h => h[1] || h[8])) option('o-back');
  } else if (mode === 'results') {
    // two buttons side by side: any stick or arrow steps between them, and the ordinary press takes the one that is lit
    const by = input.navStep() || input.devices().reduce((s, d) => s || (d === 'touch' ? 0 : input.sideStep(d)), 0), go = input.devices().some(d => d !== 'touch' && input.pressed(d, 'join'));
    if (by) { const on = REPLAY.map((id, k) => $(id).hidden ? -1 : k).filter(k => k >= 0); lit(on[Math.max(0, Math.min(on.length - 1, on.indexOf(sel.results) + by))]); audio.event({ t: 'plop' }); }
    const proceed = act === 'restart' || input.hit.has('KeyR') || input.padHit.some(h => h[3]) || go && !sel.results, leave = act === 'lobby' || input.hit.has('Escape') || input.hit.has('Backspace') || input.padHit.some(h => h[1]) || go && sel.results === 2, onward = after() && (act === 'next' || input.hit.has('KeyN') || go && sel.results === 1);
    if (cup) {
      if (leave) toMenus();
      else if (going ||= proceed) {
        const over = cup.round + 1 === heatsOf().length; if (over && raceType === 'tour') CUPS.tour.again();
        const next = heatsOf()[over ? 0 : cup.round + 1].river;
        going = false; if (hopping()) openHop(next); else toRace(nextCupHeat, { title: next.name, ready: () => drawn(next) });
      }
    } else if (proceed) toRace();
    else if (onward) { couchCourse = after().river; remember(); toRace(); }
    else if (leave) toMenus();
  }

  if ((mode === 'lobby' || mode === 'options' && optFrom === 'lobby') && !flat()) return;      // only the ball behind: nothing to step, on the way into the options or out of them
  if (mode === 'lobby' || mode === 'play' && !wipe.shutNow || mode === 'results') {
    freezeCool -= dt; slow -= dt;
    if (ready > 0 && mode === 'play') { vdt = 0; ready -= dt; }
    else if (freeze > 0 && mode === 'play') { freeze -= dt; vdt = 0; }
    else if (slow > 0 && mode === 'play') vdt = dt * 0.35;
    acc += vdt;
    let steps = Math.min(4, Math.floor(acc / DT));
    acc -= steps * DT;
    // you are home and they are not: a press runs the rest of it through quickly, every step of it
    if (mode === 'play' && waiting() && !hurry && (input.touch.tap || input.devices().some(d => d !== 'touch' && input.pressed(d, 'join')))) hurry = true;
    if (hurry && steps && waiting()) steps = 8;
    if (acc > DT * 2) acc = 0;
    advance(steps);
  }
  if (mode === 'play') { teach(); hud(); audio.setRiver(R.rapid(-view.focus.z)); }
  else audio.setRiver(null);
  // the canyon's weather; view.storm stays 0 everywhere else
  if (sim.scuffle || audio.creak) audio.setCreak(sim.scuffle && mode === 'play' ? Math.max(0, ...sim.tubers.map(t => t.grip && (devOf[t.id] || devOf[t.grip.other.id]) ? .15 + t.grip.brace / .6 * .85 : t.line?.phase === 'stuck' && t.line.taut > .1 && (devOf[t.id] || devOf[t.line.to?.id]) ? .1 + t.line.taut * .6 : 0)) : 0);
  audio.setStorm(mode === 'play' ? view.storm || 0 : 0);
  { let k = 0, hit = false; if (mode === 'play') for (const t of sim.tubers) if (t.squirting) { const p = t.rider.translation(), l = devOf[t.id] || devOf[t.jet?.hit?.id] ? 1 : .8 * loudness({ t: 'squirt', id: t.id, x: p.x, y: p.y, z: p.z }); if (l > k) { k = l; hit = !!t.jet?.hit; } } audio.setHose(k, hit); }
  audio.setPlace(mode === 'play' && R.level ? sim : null, view.focus);
  if (view.thunder && view.thunder.n !== heard) { if (mode === 'play' && view.thunder.n > heard) audio.thunder(view.thunder.near); heard = view.thunder.n; }
  // the score runs hotter in rough water and over the last 150 m
  const racing = !$('hud').hidden && sim.phase !== 'done' || mode === 'options' && optFrom === 'pause';
  const heat = racing ? Math.min(1, R.rapid(-view.focus.z) * 0.8 + Math.max(0, 1 - (R.LENGTH - sim.leadS) / 150) * 0.7) : 0;
  audio.music(racing ? 'race' : sim.phase === 'done' ? 'done' : 'lobby', heat, R.level?.id, -view.focus.z);
  placeTags();
  voices.update(fear, sim, view, i => !!devOf[i], mode === 'play');
  try { view.update(mode === 'pause' ? 0 : vdt); }
  catch (error) {
    if (view.compatible) throw error;
    console.warn('Tooberz switched to compatible 3D:', error);
    compatibleGraphics();
  }
}

// ── boot ───────────────────────────────────────────────────────────────────
function compatibleGraphics() {
  const prior = view;
  const fallback = new ViewCompatible($('world'));
  if (sim) { fallback.fear = fear; fallback.setSim(sim); fallback.update(.016); }
  view = fallback;
  applyPrefs();
  if (prior?.renderer) prior.renderer.dispose();
  if (sim) couchHud.begin(view, sim, COLORS);              // one picture now, so no corners
  $('recovery').hidden = true;
}
let lossTimer;
async function setup3D() {
  if (qs.get('graphics') === 'compatible' || qs.get('lite') === '1') { compatibleGraphics(); return; }
  let timeout;
  try {
    const { View } = await Promise.race([
      import('./view.js?v=58'),
      new Promise((_, reject) => { timeout = setTimeout(() => reject(Error('3D download timed out')), 6500); })
    ]);
    const active = view = new View($('world'));
    const canvas = active.renderer.domElement;
    canvas.addEventListener('webglcontextlost', () => {
      if (view !== active) return;
      if (mode === 'play') show('pause');
      audio.setRiver(null);
      $('recovery').hidden = false;
      clearTimeout(lossTimer);
      lossTimer = setTimeout(() => {
        if (view === active && active.lost) compatibleGraphics();
      }, active.phone ? 2200 : 4500);
    });
    canvas.addEventListener('webglcontextrestored', () => {
      if (view !== active) return;
      clearTimeout(lossTimer);
      $('recovery').hidden = true;
    });
  } catch (error) {
    console.warn('Tooberz is using compatible 3D:', error);
    compatibleGraphics();
  } finally { clearTimeout(timeout); }
}
const physics = initPhysics();                                  // on its own thread, while the picture is made here
await setup3D();
const dressed = Promise.resolve(view.fetchLook?.(selectedRiver())).catch(() => {}); if (flat()) await dressed;      // the ball does not need it, and a race waits for its own
await physics;
const beat = new Beat(!!view.phone);
addEventListener('resize', () => { view.resize(); makeRoom(); });
input.attachTouch({ zone: $('tzone'), miss: $('tmiss'), base: $('tbase'), knob: $('tknob'), use: $('tuse'), hop: $('thop'), grab: $('tgrab'), pause: $('tpause') });
// The touch help is longer than the keyboard's, so showing it moves the buttons. On the first touch
// ever that happened under the finger, and the click landed beside what was tapped: it waits for the click.
input.onTouch = () => {
  audio.wake(); const show = () => document.body.classList.add('touch');
  if (mode === 'play') return show();
  addEventListener('click', show, { once: true, capture: true });
  addEventListener('touchend', () => setTimeout(show, 700), { once: true, capture: true });
};
document.addEventListener('click', e => {
  const a = e.target instanceof Element && e.target.closest('[data-act]');
  if (!a) return;
  if (a.dataset.act === 'reload') { location.reload(); return; }
  if (a.dataset.act === 'compatible') { clearTimeout(lossTimer); compatibleGraphics(); return; }
  pendingAct = a.dataset.act; input.clicked = e.pointerType || (input.touch.seen ? 'touch' : 'mouse');
  a.blur();
  audio.wake();
});
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play') show('pause'); });
applyPrefs();
if (view.post) view.post.on = view.wantsPost = pref.post;
drawMenu();
toLobby('title');
if (qs.has('auto')) { bots = Math.max(1, Math.min(8, +qs.get('auto') || 4)); seats = []; devOf = []; }
requestAnimationFrame(t => { last = t; frame(t); });

// The seam the gates drive. `advance` steps the SIM, not the clock: a
// software-rendered frame takes most of a second, and a river cannot be
// tested at four frames a second.
setTimeout(badges.hand, 4000);
dressed.then(() => { window.__tz = {      // once the river is dressed: a test starts a race without waiting for anything
  VERSION, get R() { return front ? selectedRiver() : R; }, COLORS, input, audio,
  get sim() { return sim; }, get cup() { return cup; }, route: () => couch.route(), get fear() { return fear; }, voices, get view() { return view; }, get mode() { return mode; }, get stopped() { return { for: freeze, again: Math.max(0, freezeCool) }; }, get front() { return front; }, get hop() { return hop; }, wipe, get busy() { return !!(passage || opening || wipe.busy); }, get seats() { return seats; }, get crew() { return dress(); },
  debug: {
    start(humans = ['kb1'], nBots = 2, type = raceType, water = pace) { raceType = type; pace = water; seats = humans.slice(); bots = crowd = nBots; passage = opening = null; wipe.clear(); if (hop) { hop.close(); hop = null; } startRun(); },
    advance(n) { advance(n); },
    give(i, kind) { sim._give(sim.tubers[i], kind); sim.tubers[i].cool = 0; },
    lobby(step) { passage = opening = null; wipe.clear(); toLobby(step); },
    results: showResults,
  },
}; });
