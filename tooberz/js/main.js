// MAIN — the couch: who is sitting where, the lobby, the HUD, the loop.
// The only file that touches the DOM. The sim owns the rules, the view the look.

import { Sim, initPhysics, DT, noInput, seatsOn, WEAPONS } from './sim.js?v=25';
import { ViewCompatible } from './view-lite.js?v=25';
import { COLORS, CREW } from './palette.js?v=25';
import { Input } from './input.js?v=25';
import { Audio, LEVELS } from './audio.js?v=25';
import { Fear } from './fear.js?v=25';
import { Voices } from './voice.js?v=25';
import { CouchHud, SHORT } from './couch-hud.js?v=25';
import { bankWord, effort, idle, inDanger, marks, urgent } from './words.js?v=25';
import { homeLeft } from './homecoming.js?v=25';
import { CLASSIC, DAM_BREAK, PACES, WHITEWATER, atPace } from './river.js?v=25';
import { COURSES as LIST, TOUR } from './tour.js?v=25';

export const VERSION = 25;
const $ = id => document.getElementById(id);
const qs = new URLSearchParams(location.search);

const input = new Input(), audio = new Audio(), voices = new Voices(audio);
const couchHud = new CouchHud($('world'));   // panes, cards, tags and drop warnings for two or more in the canyon
let view, sim = null, mode = 'boot';     // lobby | play | pause | options | results | map
let fear = null;                         // how scared everybody is (fear.js); the faces and the voices read it
let seats = [];                          // device ids, in the order they sat down
let who = {};                            // device id → which of the crew it plays (their colour, face, temper and voice)
try { const w = JSON.parse(localStorage.getItem('tooberz:who')); if (w && typeof w === 'object' && !Array.isArray(w)) who = w; } catch { /* the first in line */ }
let bots = null, crowd = null;                 // CPU tubers filling the river, and LAST ONE AFLOAT, where more is better
let lobbyT = 0, seedN = +(qs.get('seed') || 0) || (Date.now() % 9973) + 1;
let devOf = [];                          // tuber id → device (or null for a bot)
let acc = 0, last = 0, lastCount = 9;
let freeze = 0, freezeCool = 0, slow = 0;   // hit-stop and the winner's slow motion: the LOOP's time, never the sim's
let prevRank = [], rankPopT = [];
const inputs = [];
let heard = 0;                            // the last thunder we played
let pendingAct = '';                     // a tapped menu line, handled on the next frame
let optFrom = 'lobby';                   // the screen the options go back to
const sel = { pause: 0, options: 0 };    // the highlighted line of each menu
const pref = { post: true, shake: true };
for (const k in pref) try { pref[k] = localStorage.getItem('tooberz:' + k) !== '0'; } catch { /* defaults */ }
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
const PICKS = { canyon: WHITEWATER, river: CLASSIC, dam: DAM_BREAK, ...Object.fromEntries(TOUR.map(l => [l.id, l.river])) };
$('course-pick').insertAdjacentHTML('beforeend', TOUR.map(l => `<button class="tour" data-act="${l.id}" aria-pressed="false" title="${l.place}">${l.short}</button>`).join(''));
let couchCourse = COURSES.find(c => c.id === qs.get('course')) || WHITEWATER;
let R = couchCourse;
// how fast the water runs, in a race and in LAST ONE AFLOAT. The clock and the points keep to Whitewater
const SPEEDS = Object.keys(PACES);
let pace = SPEEDS.includes(qs.get('water')) ? qs.get('water') : 'white';
let raceType = 'classic', trial = null, resultsAt = 0, splitUntil = 0, dayBest = null;
// A cup keeps the same seats (including CPU ids) across its heats: three for the Float Cup, and the
// WORLD TOUR is one too, down all of its rivers in order.
// Store each heat once, by racer id. Reopening the table never adds points.
const CUPS = {
  cup: { name: 'Float Cup', heats: [
    { river: DAM_BREAK, label: 'Dam I' },
    { river: CLASSIC, label: 'River' },
    { river: DAM_BREAK, label: 'Dam II' },
  ] },
  tour: { name: 'World Tour', heats: TOUR.map(l => ({ river: l.river, label: l.short === 'Dinosaurs' ? 'Dinos' : l.short.split(' ').pop(), short: l.short })) },
};
const heatsOf = () => CUPS[raceType]?.heats;                                // nothing unless a cup is on
// one for whoever is last, one more for each place, and two more for winning. Six or fewer always count from six: 8 5 4 3 2 1
const pointsFor = (place, n = sim.tubers.length) => Math.max(6, n) - place + 1 + (place === 1 ? 2 : 0);
const scale = n => Array.from({ length: Math.max(6, n) }, (_, i) => pointsFor(i + 1, n)).join('/');
let cup = null, going = false;           // going: on to the next river, as soon as it is drawn
const cupTotal = id => cup.heats.reduce((sum, heat) => sum + heat[id], 0);
const selectedRiver = () => raceType === 'cup' ? CUPS.cup.heats[cup?.round ?? 0].river : raceType === 'tour' ? atPace(CUPS.tour.heats[cup?.round ?? 0].river, pace) : raceType === 'daily' ? CLASSIC : atPace(couchCourse, pace);
const open = () => raceType === 'classic' || raceType === 'last';            // the two that go down any river
const paced = () => open() || raceType === 'tour';                           // and the ones that go at any speed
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
    const heat = cup ? `${raceType === 'tour' ? 'TOUR' : 'CUP'} ${cup.round + 1}/${heatsOf().length}` : '';
    pace.textContent = !status || end ? heat : status.open ? 'SURGE RIGHT' : 'BYPASS LEFT';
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

// ── screens ────────────────────────────────────────────────────────────────
function show(m) {
  noMap(); mode = m; input.play(m === 'play');
  $('lobby').hidden = m !== 'lobby';
  $('pause').hidden = m !== 'pause';
  $('results').hidden = m !== 'results';
  $('options').hidden = m !== 'options';
  // a line left focused would swallow the next Space, and Space is fire
  if (document.activeElement?.classList.contains('item')) document.activeElement.blur();
  if (m === 'pause' || m === 'options') { sel[m] = 0; drawMenu(m); }
  $('hud').hidden = $('cards').hidden = !(m === 'play' || m === 'pause');
  $('labels').hidden = m === 'map'; if (m === 'map') couchHud.root.hidden = true;      // the river's name tags are not the ball's (the couch's own come back by themselves)
  if (m !== 'play') {
    $('big').textContent = '';
    $('split').hidden = true;
    input.releaseTouch();
  }
  $('touch').hidden = !(m === 'play' && seats.includes('touch'));
  document.body.classList.toggle('touch', input.touch.seen);
}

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
  $('o-couch').textContent = (view.panes?.chosen || pref.couch).toUpperCase();
  $('o-couch').parentElement.hidden = !view.panes;
  // phones and Compatible 3D have no finishing pass, and Compatible 3D never shakes
  $('o-post').parentElement.hidden = !view.post;
  $('o-shake').parentElement.hidden = !!view.compatible;
  if (!(m in sel)) return;
  const items = lines(m);
  sel[m] = Math.min(sel[m], items.length - 1);
  items.forEach((el, i) => el.classList.toggle('sel', i === sel[m]));
  items[sel[m]].focus({ preventScroll: false });
}
// what was picked this frame, if anything. Enter and Space on the focused line arrive as a click.
function menu(m, act) {
  const items = lines(m), step = input.navStep();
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
  view.shakeOn = pref.shake;
  if (view.panes) view.panes.pref = pref.couch;
}
function option(act) {
  const next = v => LEVELS[(LEVELS.indexOf(v) + 1) % LEVELS.length];
  if (act === 'o-back') { show(optFrom); if (optFrom === 'lobby') lobbyT = 4; return; }
  if (act === 'o-music') audio.setMusic(next(audio.musicVol));
  else if (act === 'o-sfx') { audio.setSfx(next(audio.sfxVol)); audio.event({ t: 'pickup' }); }
  else if (act === 'o-mute') audio.toggle();
  // turned on by hand, it gets a fresh chance before the slow-frame guard judges it again
  else if (act === 'o-post') { setPref('post', view.post.on = !view.post.on); view.slowFrames = 0; }
  else if (act === 'o-shake') setPref('shake', !pref.shake);
  else if (act === 'o-couch') {
    pref.couch = COUCH[(COUCH.indexOf(pref.couch) + 1) % COUCH.length];
    try { localStorage.setItem('tooberz:couch', pref.couch); } catch { /* session only */ }
    applyPrefs(); view.panes.begin(sim); couchHud.begin(view, sim, COLORS);        // it changes behind the menu, mid-race too
  }
  drawMenu('options');
}

let ashore = false, bigUntil = 0;                  // the thumbs on this glass belong to somebody on the bank; and when the big word goes
const late = new Map(), tight = new Set();        // drain(): cups that break when they come off, and cords already heard
function newSim(players, countdown, seed = seedN) {
  late.clear(); tight.clear();
  R = selectedRiver();
  landmarks = courseLandmarks(R);
  $('pace').classList.remove('release', 'bypass');
  if (sim) sim.free();
  sim = new Sim({ seed, players, countdown, river: R, rowdy: raceType !== 'daily', last: raceType === 'last' && players.some(p => !p.bot) });
  // HOLD ON: in the canyon one button does everything a hand does
  const hands = !!sim.scuffle; $('tgrab').hidden = !sim.rowdy || hands; $('tuse').textContent = hands ? 'HANDS' : 'USE'; $('thop').textContent = 'HOP'; ashore = false; document.body.classList.remove('ashore'); document.body.classList.toggle('hands', hands);
  fear = view.fear = new Fear(sim);
  try { view.setSim(sim); }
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
    el.className = 'tag'; el.textContent = t.name; el.style.background = COLORS[t.color % COLORS.length];
    $('labels').appendChild(el);
    return el;
  });
}
let tags = [];

const drawn = () => !view.lookReady || view.lookReady(selectedRiver());
function toLobby() {
  devOf = [];
  trial = null;
  cup = null; going = false;
  if (sim && !qs.has('seed')) seedN = nextSeed(seedN);
  newSim([0, 1, 2, 3].map(i => ({ color: i, bot: true, name: 'CPU' })), 0);   // the attract river
  lobbyT = 5;                              // seats are kept between rivers; give the couch a breath
  show('lobby');
  drawLobby();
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
  seats.forEach((d, k) => { who[d] = k === i ? c : worn[k]; });   // the others are now sure of theirs too
  if (i === 0) who.last = c;
  try { localStorage.setItem('tooberz:who', JSON.stringify(who)); } catch { /* until the tab closes */ }
}

function drawLobby() {
  const daily = raceType === 'daily';
  document.querySelector('[data-act=classic]').textContent = seats.length === 1 ? 'Race' : 'Couch race';
  const html = [], worn = dress();
  for (let i = 0; i < (daily ? 1 : 4); i++) {
    const d = seats[i];
    html.push(d ? `<div class="seat in" style="background:${COLORS[worn[i]]}"><i class="half" role="button" data-act="who${i}-" aria-label="P${i + 1} is ${CREW[worn[i]].name}. The one before"></i><i class="half" role="button" data-act="who${i}+" aria-label="P${i + 1} is ${CREW[worn[i]].name}. The next one"></i><b>P${i + 1}</b> <span class="who"><i>‹</i>${CREW[worn[i]].name}<i>›</i></span> <small>${input.label(d)}</small></div>`
      : `<div class="seat"><b>P${i + 1}</b> Open</div>`);
  }
  $('seats').innerHTML = html.join('');
  for (const button of $('race-pick').querySelectorAll('button')) {
    button.setAttribute('aria-pressed', button.dataset.act === raceType);
  }
  document.querySelector('[data-act=daily]').disabled = seats.length > 1;
  $('course-pick').hidden = !open(); $('water').hidden = !paced(); $('open-map').hidden = !mapHere(); $('map-key').hidden = !(open() && mapHere());
  $('water').innerHTML = `<span class="wide">Water: </span><b>${PACES[pace].name}</b> ↻ <small>V / RB</small>`;
  const heats = heatsOf(); $('cup-route').hidden = !heats; $('cup-route').classList.toggle('long', heats?.length > 3);
  if (heats) $('cup-route').innerHTML = heats.map(({ river, short }, i) => `<li><b>${i + 1}</b> ${short || river.name}</li>`).join('');
  for (const [act, river] of Object.entries(PICKS)) document.querySelector(`[data-act=${act}]`).setAttribute('aria-pressed', couchCourse === river);
  const on = $('course-pick').querySelector('[aria-pressed=true]'); if (on) on.parentNode.scrollLeft = on.offsetLeft - on.parentNode.offsetLeft - (on.parentNode.clientWidth - on.offsetWidth) / 2;
  $('grip-help').hidden = raceType === 'daily';
  $('brief').textContent = raceType === 'last' ? 'LAST ONE AFLOAT · An arch for all but one of you. Last to each is out, and throws things from the bank.' : raceType === 'tour' ? `${TOUR.length} rivers, one after the other · ${scale(cpuCount() + Math.max(1, seats.length))} points by place · most points wins the tour` : raceType === 'cup' ? `3 heats · ${scale(6)} points by place · DNF 0` :
    daily ? 'Solo vs 2 CPU · Beat your time across three drops.' :
    couchCourse.level ? couchCourse.level.brief :
    couchCourse === WHITEWATER ? 'Whitewater between rock walls. When a wave tips you, lean at the HIGH side.' :
    couchCourse === DAM_BREAK ? 'Two spillways. Ride green on the right, or take the left bypass.' :
    '1–4 players · Fizzy Grandes, warm water, questionable steering.';
  $('bots').hidden = daily;
  $('daily-best').hidden = !daily;
  $('bots').innerHTML = `CPU<span class="wide"> tubers</span>: <b>${cpuCount()}</b> ↻ <small>B / Y</small>`;
  if (daily) {
    const day = today(), best = bestToday(day);
    $('daily-best').textContent = day + ' UTC · ' + (best ? 'Best ' + hundredths(best.time) : 'Set your first time');
    if (best) $('brief').textContent = 'Chase the gold diamond to beat your best.';
  }
  $('count').textContent = seats.length ? 'Start now' : raceType === 'tour' ? 'Join the tour' : raceType === 'cup' ? 'Join cup' : 'Join race';
}

function startRun() {
  const worn = dress(), rest = [...CREW.keys()].filter(c => !worn.includes(c));
  const players = seats.map((d, i) => ({ color: worn[i], name: 'P' + (i + 1), bot: false }));
  devOf = seats.slice(); input.fresh();
  if (heatsOf() && !cup) cup = { round: 0, heats: [] };
  trial = raceType === 'daily' ? makeTrial() : null;
  splitUntil = resultsAt = 0;
  $('big').textContent = $('big').style.color = '';
  $('ghost').hidden = !trial?.best;
  const nb = trial ? 2 : cpuCount();
  for (let i = 0; i < nb; i++) players.push({ color: rest[i], name: 'CPU', bot: true });
  const seed = cup ? seedN + cup.round : trial?.seed ?? seedN;
  newSim(players, 3, seed); bigUntil = 0;
  $('gates').innerHTML = (sim.last ? sim.last.arches.slice(0, -1).map(r => [r.s, 'arch']) : R.DROPS.map(([s]) => [s, ''])).map(([s, c]) => `<i class="${c}" style="left:${progress(s)}"></i>`).join('');
  $('leave').textContent = cup ? `Leave ${raceType === 'tour' ? 'the tour' : 'cup'} and clear points` : 'Back to the lobby';
  lastCount = 9; freezeCool = freeze = slow = 0; prevRank = []; rankPopT = [];
  document.body.classList.toggle('solo', sim.tubers.filter(t => !t.bot).length === 1 && !cup); document.body.classList.toggle('crowd', sim.tubers.length > 6);
  $('cards').innerHTML = sim.tubers.map((t, i) =>
    `<div class="card${t.bot ? ' cpu' : ''}" id="cd${i}" style="border-top-color:${COLORS[t.color % COLORS.length]}"><small>${nameOf(t)}${cup ? ` <span class="cup-score">${cupTotal(i)} pt</span>` : ''}</small><b id="sc${i}">–</b><small class="it" id="it${i}"></small><small class="st" id="st${i}"></small><div class="pull"><i id="pl${i}"></i></div></div>`).join('');
  $('dots').innerHTML = sim.tubers.map((t, i) => `<i class="dot${t.bot ? '' : ' human'}" id="dt${i}" style="background:${COLORS[t.color % COLORS.length]}"></i>`).join('');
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
  if (hopping()) import('./globe.js?v=25').catch(() => {});
  heats[round] = sim.tubers.map(t => t.finished ? pointsFor(t.place) : 0);
  const board = sim.tubers.map(t => ({ t, total: cupTotal(t.id) })).sort((a, b) => b.total - a.total);
  const top = board[0].total;
  const leaders = board.filter(r => r.total === top);
  const champ = leaders[0].t;
  const heatResult = rows[0].finished ? nameOf(rows[0]) + ' wins' : 'No finishers';
  $('res-title').style.color = '';
  if (!last) {
    $('res-title').textContent = `${raceType === 'tour' ? 'STOP' : 'HEAT'} ${round + 1} / ${CUP.length}`;
    $('res-team').textContent = heatResult + ' · Next: ' + CUP[round + 1].river.name;
  } else if (!top) {
    $('res-title').textContent = 'NO FINISHERS';
    $('res-team').textContent = `Finish a heat to claim the ${raceType === 'tour' ? 'tour' : 'cup'}`;
  } else if (leaders.length > 1) {
    $('res-title').textContent = raceType === 'tour' ? 'TOUR TIE!' : 'CUP TIE!';
    $('res-team').textContent = `Shared ${name} · ` + top + ' points each';
  } else {
    $('res-title').textContent = nameOf(champ) + ' WINS!';
    $('res-title').style.color = COLORS[champ.color % COLORS.length];
    $('res-team').textContent = `${name} champion · ` + top + ' points';
  }
  const touch = seats.includes('touch');
  $('rematch').textContent = (raceType === 'tour' ? last ? 'New tour' : 'Next stop' : last ? 'New cup' : 'Next heat') + (touch ? '' : ' · SPACE / A');
  $('results-lobby').textContent = touch ? 'Lobby' : 'Lobby · ESC / B';
  const columns = CUP.map((heat, i) => `<th class="${i === round ? 'current' : ''}">${heat.label}</th>`).join('');
  $('res-table').innerHTML = `<tr><th>${raceType === 'tour' ? 'Tour' : 'Cup'}</th><th>Rider</th>` + columns + '<th>Total</th></tr>' +
    board.map(({ t, total }) => {
      const place = total ? ORD[board.findIndex(r => r.total === total)] : '–';
      const scores = CUP.map((_, i) => {
        const points = heats[i]?.[t.id];
        return `<td class="${i === round ? 'current' : ''}">${points == null ? '–' : points ? '+' + points : 'DNF'}</td>`;
      }).join('');
      return `<tr class="${total && total === top ? 'cup-leader' : ''}"><td>${place}</td><td><i style="background:${COLORS[t.color % COLORS.length]}"></i>${nameOf(t)}</td>${scores}<td><b>${total}</b></td></tr>`;
    }).join('');
}

function showResults() {
  const rows = sim.standings(), win = rows[0];
  $('recap').hidden = !trial;
  $('results').classList.toggle('cup-results', !!cup); $('results').classList.toggle('long', heatsOf()?.length > 3);
  if (cup) { showCup(rows); show('results'); return; }
  $('results-lobby').textContent = 'Lobby · SPACE / A';
  $('rematch').textContent = (trial ? 'Retry' : 'Rematch') + ' · R / Y';
  if (trial) {
    const a = trial;
    $('res-title').textContent = a.fresh ? 'DAILY BEST!' : 'DAILY RUSH';
    $('res-title').style.color = '';
    $('res-team').textContent = a.time ? 'P1 · ' + hundredths(a.time) + (a.best ? ' · ' + delta(a.time - a.best.time) + ' vs best' : '') : 'No finish · Try again!';
    $('recap').innerHTML = R.DROPS.map((_, i) => {
      const t = a.splits[i];
      return `<div>DROP ${i + 1}<b>${t ? hundredths(t) : '–'}</b>${a.best && t ? delta(t - a.best.splits[i]) : ''}</div>`;
    }).join('');
  } else {
    let best = 0;
    // one for each river at each speed; Whitewater keeps the names it had before there were others
    const record = recordOf(R, R.pace);
    try { best = +localStorage.getItem(record) || 0; } catch { /* storage disabled */ }
    const fresh = !sim.last && win.finishT > 0 && (!best || win.finishT < best);
    if (fresh) {
      best = win.finishT;
      try { localStorage.setItem(record, best.toFixed(2)); } catch { /* storage disabled */ }
    }
    $('res-title').textContent = nameOf(win) + ' WINS!';
    $('res-title').style.color = COLORS[win.color % COLORS.length];
    $('res-team').textContent = sim.last ? 'Last one afloat of ' + rows.length + (R.pace === 'white' ? '' : ' · ' + PACES[R.pace].name) : win.finishT > 0 ? (R.pace === 'white' ? '' : PACES[R.pace].name + ' · ') + fmt2(win.finishT) + (fresh ? ' — RIVER RECORD!' : ' · record ' + fmt2(best)) : '';
  }
  if (sim.last) $('res-table').innerHTML = '<tr><th></th><th></th><th>AFLOAT</th><th>DUNKS</th><th>SWIMS</th><th>BANK HITS</th></tr>' + rows.map(t =>
    `<tr><td><b>${ORD[t.place - 1] || ''}</b></td><td><i style="background:${COLORS[t.color % COLORS.length]}"></i>${nameOf(t)}</td><td>${fmt(t.out ? t.outT : t.finishT)}</td><td>${t.stats.dunks}</td><td>${t.stats.swims}</td><td>${t.out ? t.stats.hits - t.stats.before : '–'}</td></tr>`).join('');
  else $('res-table').innerHTML = '<tr><th></th><th></th><th>TIME</th><th>DUNKS</th><th>SWIMS</th><th>CRATES</th></tr>' + rows.map(t =>
    `<tr><td><b>${ORD[t.place - 1] || ''}</b></td><td><i style="background:${COLORS[t.color % COLORS.length]}"></i>${t.name}${t.bot ? ' ' + (t.id + 1 - seats.length) : ''}</td><td>${t.finishT > 0 ? hundredths(t.finishT) : 'DNF'}</td><td>${t.stats.dunks}</td><td>${t.stats.swims}</td><td>${t.stats.crates}</td></tr>`).join('');
  show('results');
}

const ORD = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];
const DUNK = { shot: 'DUNKED!', paddle: 'BONK!', squirt: 'SOAKED!', bucket: 'DRENCHED!', mine: 'QUACK-BOOM!', homing: 'QUACK-BOOM!', balloon: 'SPLOOSH!', noodle: 'NOODLED!', bump: 'RAMMED!', flip: 'FLIPPED!', crash: 'WIPEOUT!', toss: 'OVERBOARD!', steal: 'STOLEN!', brolly: 'BOUNCED!', bun: 'UNSTUCK!', yank: 'YANKED IN!', knockout: 'KNOCKED OUT!', recoil: 'BACKFIRED!', slip: 'BACKFIRED!' };
const fmt2 = s => `${s / 60 | 0}:${(s % 60).toFixed(1).padStart(4, '0')}`;
const fmt = s => `${s / 60 | 0}:${String(s % 60 | 0).padStart(2, '0')}`;

// ── the map (globe.js): fetched quietly once the lobby has settled, or when it is first wanted. While it is open nothing
// else steps or draws, and it lets go of everything it made when it closes. No WebGL, no map: the row of rivers in the lobby is enough
let chart = null, mapping = null, mapless = false, fetched = false;      // mapping: the opening we are waiting for, while the lobby's count stands still
const recordOf = (river, water) => (river.id === CLASSIC.id ? 'tooberzBestTime' : 'tooberzBestTime:' + river.id) + (water === 'white' ? '' : ':' + water);
const mapHere = () => !view.compatible && !mapless;
const hopping = () => raceType === 'tour' && mapHere() && cup.round + 1 < heatsOf().length && !matchMedia('(prefers-reduced-motion: reduce)').matches;
// whoever goes to another screen has stopped waiting for it
function noMap() { mapping = null; $('open-map').removeAttribute('aria-busy'); }
async function openMap(hop = null) {
  if (mapping || chart) return;
  const from = mode, me = mapping = {}; $('open-map').setAttribute('aria-busy', true);
  try {
    const { Chart } = await Promise.race([import('./globe.js?v=25'), new Promise((_, no) => setTimeout(no, hop ? 4000 : 20000, Error('it never arrived')))]);
    if (mapping !== me || mode !== from || !mapHere() || !hop && !open()) return;      // called off, or gone somewhere else meanwhile
    const worn = dress();
    chart = new Chart({
      view, hop: hop?.id, label: hop && `STOP ${cup.round + 2} OF ${heatsOf().length}`, at: hop ? heatsOf()[cup.round].river.id : couchCourse.id,
      rivers: LIST.map(c => ({ id: c.id, name: c.name, brief: c.brief, marks: highlights(c.river) })),
      waters: SPEEDS.map(id => ({ id, name: PACES[id].name })), water: pace, crew: [worn[0] ?? 0, worn[1] ?? [2, 0].find(c => c !== worn[0])],
      best(id, water) { try { const t = +localStorage.getItem(recordOf(LIST.find(c => c.id === id).river, water)); return t > 0 ? fmt2(t) : ''; } catch { return ''; } },
      say: () => audio.event({ t: 'plop' }),
    });
    show('map');
  } catch (error) { if (mapping !== me) return; console.warn('Tooberz has no map today:', error); mapless = true; if (hop) nextCupHeat(); else drawLobby(); }
  finally { if (mapping === me) noMap(); }
}
function mapTurn(dt, act) {
  const did = view.compatible ? 'failed' : chart.frame(dt, act, input), { id, water, hop, failed } = chart;
  audio.music('lobby', 0, TOUR.some(l => l.id === id) ? id : null);
  if (!did) return;
  chart.close(); chart = null; view.resize();
  if (did === 'failed') { mapless = true; console.warn('Tooberz has no map today:', failed); }
  if (hop !== null) return nextCupHeat();
  if (did === 'pick') { couchCourse = LIST.find(c => c.id === id).river; pace = water; }
  audio.event({ t: did === 'pick' ? 'join' : 'plop' });
  show('lobby'); lobbyT = 4; drawLobby();
}

// ── things that float up off the river ─────────────────────────────────────
function pop(text, e, cls = '') {
  if (cls === 'dim' && sim.tubers.length > 6) { const us = sim.tubers.filter(t => !t.bot); if (us.length && us.every(t => { const p = t.rider.translation(); return Math.hypot(p.x - e.x, p.z - e.z) > 9; })) return; }      // seven and eight: what the CPUs do to each other over there is their business
  let at = couchHud.spots(view, e.x, e.y + 1, e.z);
  if (!at) { view.toScreen(e.x, e.y + 1, e.z, scr); at = scr.on ? [{ x: scr.x, y: scr.y, host: $('labels') }] : []; }
  for (const { x, y, host } of at) {
    const el = document.createElement('div');
    el.className = 'pop ' + cls; el.textContent = text;
    el.style.left = x + 'px'; el.style.top = y + 'px';
    host.appendChild(el);
    const half = el.offsetWidth / 2 + 8, wide = host.clientWidth || innerWidth; el.style.left = Math.max(half, Math.min(wide - half, x)) + 'px';      // never cut off at the side of a phone
    setTimeout(() => el.remove(), 950);
  }
}
function big(text) {
  const b = $('big');
  b.textContent = text;
  b.classList.toggle('winner', text.endsWith('WINS!'));
  b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump');
}

// a beat of stillness on a big hit; never two in a row, or the river stutters
function hitStop(s) { if (freezeCool <= 0 && mode === 'play') { freeze = Math.max(freeze, s); freezeCool = 0.35; } }
function flash() { const f = $('flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }
const nameOf = t => t.name + (t.bot ? ' ' + (t.id + 1 - seats.length) : '');

function drain() {
  for (let e of sim.events) {
    // a plunger's last cup holds on until it lets go: it breaks then, not when it stuck
    if (e.t === 'snapitem' && sim.tubers[e.id].line) { late.set(e.id, e); continue; }
    if (e.t === 'plungeoff' && late.has(e.id)) { e = { ...e, t: 'snapitem', kind: 'plunger' }; late.delete(e.id); }
    view.event(e);
    fear.event(e);
    if (mode === 'lobby') continue;        // the attract river is silent
    if (e.t !== 'danger' && e.t !== 'through' || devOf[e.id]) audio.event(e);
    if (e.t === 'danger' && devOf[e.id]) input.rumble(devOf[e.id], 130, .6);
    else if (e.t === 'out') {
      const t = sim.tubers[e.id], solo = devOf[e.id] && seats.length === 1;
      if (devOf[e.id]) input.rumble(devOf[e.id], 420, 1);
      if (e.left > 1) { big(solo ? "YOU'RE OUT!" : nameOf(t) + ' IS OUT!'); $('big').classList.add('winner'); $('big').style.color = COLORS[t.color % COLORS.length]; bigUntil = sim.time + 1.7; }
    }
    if (e.t === 'dunk') { hitStop(devOf[e.id] || devOf[e.by] ? 0.09 : 0.05); if (devOf[e.id]) input.rumble(devOf[e.id], 220, 0.9); if (devOf[e.by]) input.rumble(devOf[e.by], 90, 0.4); }
    else if (e.t === 'grab') { if (devOf[e.by]) grabbed = true; if (devOf[e.id]) input.rumble(devOf[e.id], 100, .55); }
    else if (e.t === 'toss' && !e.in && (devOf[e.id] || devOf[e.by])) { hitStop(.05); for (const i of [e.id, e.by]) if (devOf[i]) input.rumble(devOf[i], 150, .6); }
    else if (e.t === 'tell' && devOf[e.to]) input.rumble(devOf[e.to], 60, .3);
    else if (e.t === 'rim') { if (devOf[e.id]) input.rumble(devOf[e.id], 120, .5); if (devOf[e.by]) input.rumble(devOf[e.by], 60, .3); }
    else if (e.t === 'thunk' || e.t === 'yank') { if (devOf[e.id]) input.rumble(devOf[e.id], 110, .6); if (devOf[e.by]) input.rumble(devOf[e.by], 60, .35); }
    else if (e.t === 'snapitem' && devOf[e.id]) input.rumble(devOf[e.id], 90, .5);
    else if (e.t === 'stick') { for (const i of [e.id, e.by]) if (devOf[i]) input.rumble(devOf[i], 120, .5); }
    else if (e.t === 'block' && devOf[e.id]) input.rumble(devOf[e.id], 80, .4);
    else if (e.t === 'fizz' && devOf[e.id]) input.rumble(devOf[e.id], e.what === 'go' ? 1400 : 90, .25);
    else if (e.t === 'boom') { hitStop(0.08); flash(); }
    else if (e.t === 'pileup' && devOf[e.id]) {
      if (e.hard) hitStop(.04+.035*(e.power??0));
      input.rumble(devOf[e.id], 115+((e.power??0)*85|0), .32+.55*(e.power??0));
    }
    else if (e.t === 'splash' && e.slam > .62 && devOf[e.id]) {
      input.rumble(devOf[e.id], 95 + (e.slam*65|0), .40+.40*e.slam);
    }
    else if (e.t === 'bump') { if (e.hard) hitStop(0.05); if (devOf[e.id]) input.rumble(devOf[e.id], e.hard ? 160 : 60, e.hard ? 0.8 : 0.35); }
    else if (e.t === 'finish' && e.place === 1) { slow = 1.3; big(nameOf(sim.tubers[e.id]) + ' WINS!'); $('big').style.color = COLORS[sim.tubers[e.id].color % COLORS.length]; }
    if (e.t === 'pickup') pop(WEAPONS[e.kind].name.toUpperCase() + '!', e, devOf[e.id] ? 'gold' : 'dim');
    else if (e.t === 'grab') pop('GRABBED!', e, devOf[e.id] || devOf[e.by] ? 'gold' : 'dim');
    else if (e.t === 'thunk' && e.id >= 0) pop('PLUNGED!', { ...e, y: e.y + .9 }, devOf[e.id] || devOf[e.by] ? 'gold' : 'dim');
    else if (e.t === 'rimoff' && (e.why === 'hop' || e.why === 'hit')) pop('SHAKEN OFF!', e, devOf[e.id] || devOf[e.by] ? '' : 'dim');
    else if (e.t === 'yank' && !e.in) pop('YANKED!', e, devOf[e.id] || devOf[e.by] ? '' : 'dim');
    else if (e.t === 'snapitem') pop(e.kind === 'brolly' ? 'INSIDE OUT!' : 'SNAP!', e, devOf[e.id] ? 'gold' : 'dim');
    else if (e.t === 'stick') pop('STUCK!', e, devOf[e.id] || devOf[e.by] ? 'gold' : 'dim');
    else if (e.t === 'unstick') { const p = e.first >= 0 ? sim.tubers[e.first].rider.translation() : e; if (e.why !== 'lost') pop(e.why === 'hop' ? 'SEE YA!' : e.why === 'time' ? 'BEST FRIENDS!' : 'RIP!', { x: p.x, y: p.y, z: p.z }, devOf[e.id] || devOf[e.by] ? 'gold' : 'dim'); }
    else if (e.t === 'fizz') { if (e.what !== 'shake') pop(e.what === 'go' ? 'PSSSHHH!' : 'FIZZLED OUT!', e, devOf[e.id] ? 'gold' : 'dim'); }
    else if (e.t === 'block') pop('BOING!', e, devOf[e.id] ? 'gold' : 'dim');
    else if (e.t === 'whisk') pop('AAAH!', e, devOf[e.id] ? 'gold' : 'dim');
    else if (e.t === 'mend' && devOf[e.id]) pop('MENDED!', e, 'gold');
    else if (e.t === 'slipgrip') pop('SLIPPED FREE!', e, devOf[e.id] || devOf[e.by] ? '' : 'dim');
    else if (e.t === 'armsout') pop('ARMS GAVE OUT!', e);
    else if (e.t === 'pileup' && e.hard && (devOf[e.id] || devOf[e.by])) pop('PILE-UP!', e, 'gold');
    else if (e.t === 'dunk') pop(DUNK[e.why] || 'WIPEOUT!', e);
    else if (e.t === 'bubbled') pop('BUBBLED!', e);
    else if (e.t === 'rope') { const mine = devOf[e.who]; if (e.what === 'near') { if (mine) pop('GRAB THE ROPE!', e, 'gold'); } else if (e.what === 'off' && e.good) pop('WHEEEE!', e, mine ? 'gold' : 'dim'); if (mine && e.what !== 'near') input.rumble(mine, 90, e.what === 'on' ? .5 : .35); }
    else if (e.t === 'party') { const mine = devOf[e.who]; if (e.what === 'fling' || e.what === 'out') pop('WHEEEE!', e, mine ? 'gold' : 'dim'); else if (e.what === 'up' && mine) pop('HOLD ON!', e); else if (e.what === 'prize') pop('THEY LOVED THAT!', e, mine ? 'gold' : 'dim'); else if (e.what === 'bounce' && mine) pop(e.deck ? 'UP YOU GO!' : 'BOING!', e, e.deck ? 'gold' : ''); if (mine) input.rumble(mine, 90, .5); }
    else if (e.t === 'piece' && e.what === 'gift') pop('CHEERS!', { x: e.fx, y: e.fy, z: e.fz }, devOf[e.who] ? 'gold' : 'dim');
    else if (e.t === 'piece' && e.what === 'cross') pop('OI!', { x: e.fx, y: e.fy, z: e.fz }, devOf[e.who] ? '' : 'dim');
    else if (e.t === 'piece' && e.what === 'bucket') { pop(e.who < 0 ? 'MISSED!' : 'SOAKED!', e, devOf[e.who] ? '' : 'dim'); if (devOf[e.who]) input.rumble(devOf[e.who], 140, .6); }
    else if (e.t === 'rescue') pop('AIRLIFT', e);
    else if (e.t === 'out') pop('OUT!', e, 'gold');
    else if (e.t === 'photo') pop('TOO CLOSE!', e);
    else if (e.t === 'through' && devOf[e.id]) pop('THROUGH!', e, 'gold');
    else if (e.t === 'finish') pop([sim.last ? 'LAST ONE AFLOAT!' : '1ST!', '2ND!', '3RD!', '4TH', '5TH', '6TH', '7TH', '8TH'][e.place - 1], e, 'gold');
    else if (e.t === 'go') { $('big').style.color = ''; big('GO!'); setTimeout(() => { if ($('big').textContent === 'GO!') $('big').textContent = ''; }, 800); }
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
  if (thumbs !== ashore) { ashore = thumbs; $('tuse').textContent = 'THROW'; $('thop').textContent = 'NEXT'; $('tgrab').hidden = true; document.body.classList.add('ashore'); }
  $('team').textContent = sim.phase === 'done' ? 'RACE OVER' : sim.last ? sim.last.afloat().length + ' AFLOAT' : `${Math.max(0, R.LENGTH - targetS) | 0} m TO GO`;
  sim.tubers.forEach((t, i) => {
    $('sc' + i).textContent = ORD[(t.finished ? t.place : t.rank) - 1];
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
    if (it) { if (held.said !== name + says || !held.firstElementChild) { held.said = name + says; held.innerHTML = `<span>${name}</span> <span class="am">${says}</span>`; } }
    else held.textContent = t.finished ? '' : sim.rowdy ? (couch ? grabbed || touch ? '' : 'HOLD ' + input.name(devOf[i]) + ' = GRAB' : 'hold ' + input.name(devOf[i], sim.scuffle) + ' to grab') : 'no weapon';
    held.classList.toggle('none', !it);
    $('st' + i).textContent = couch ? couchHud.word(t) : t.out ? bankWord(sim, t) : t.finished ? 'FINISHED' : t.bubbleT > 0 ? 'BUBBLED!' : urgent(sim, t) || sim.pieces?.swings?.word(t) || sim.pieces?.party?.word(t) || (t.grip ? (sim.scuffle ? sim.scuffle.card(t) : t.grip.brace >= .24 ? 'RELEASE TO TOSS!' : 'PADDLE AWAY') : t.grippedBy ? (sim.scuffle && t.hopCool > 0 ? 'HANG ON!' : 'HOP TO BREAK!') : !t.seated ? 'SWIMMING!' : t.climbT > 0 ? 'CLIMBING IN' : sim.scuffle?.ready(t) ? 'TIPPY!' : t.dizzyT > 0 ? 'DIZZY!' : t.surgeT > 0 ? 'SPLASH RIDE!' : t.wakeSurf > 0.1 ? 'WAKE SURF!' : '') || idle(sim, t);
    if (t.out && devOf[i] && devOf[i] !== 'touch' && (t.stats.lobs || 0) < 2 && $('st' + i).textContent === 'THROW!') $('st' + i).textContent = input.name(devOf[i]) + ' THROWS';      // until they know
    if (couch) $('st' + i).classList.toggle('long', $('st' + i).textContent.length > 12);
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
    if (!d.hidden) { put.push({ x: scr.x, y: scr.y }); if (tags[bad.id]) tags[bad.id].style.display = 'none'; }
  } else if (lastWob) lastWob.hidden = true;
  for (const t of sim.tubers) {
    const on = sim.scuffle && !view.panes?.on && sim.phase === 'run' && sim.scuffle.ready(t) && (devOf[t.id] || inReach(t)), el = wobs[t.id];
    if (!on) { if (el) el.hidden = true; continue; }
    const d = el || (wobs[t.id] = Object.assign(document.createElement('div'), { className: 'wob', textContent: 'TIPPY!' })), o = sim.scuffle.pose(t);
    if (!d.isConnected) $('labels').appendChild(d);
    view.toScreen(o.hx + 1.05 * o.ux, o.hy + 1.05 * o.uy + .65, o.hz + 1.05 * o.uz, scr);
    // a rival's word on your own hat says it about you: out to their side of it, or not at all if they are right behind you
    if (head && t !== me && Math.abs(scr.x - head.x) < 100 && scr.y > head.y - 45 && scr.y < head.y + 150) { const side = scr.x - head.x; if (Math.abs(side) < 40) scr.on = false; else scr.x = head.x + Math.sign(side) * 105; }
    d.hidden = !scr.on || put.some(o => Math.abs(o.x - scr.x) < 90 && Math.abs(o.y - scr.y) < 52); d.style.left = scr.x + 'px'; d.style.top = scr.y + 'px';       // two on one spot are one word
    if (!d.hidden) put.push({ x: scr.x, y: scr.y }); if (tags[t.id]) tags[t.id].style.display = 'none';
  }
}
function placeTags() {
  couchHud.update(view, sim, id => $('cd' + id), $('hud'));
  sim.tubers.forEach((t, i) => {
    const el = tags[i];
    if (!el) return;
    const p = t.rider.translation();
    view.toScreen(p.x, p.y + 1.15 + (t.rim ? .75 : 0), p.z, scr);                    // on a rim, clear of the face over it
    el.style.display = scr.on && !view.panes?.on && sim.phase !== 'done' ? '' : 'none';     // on the podium the drawing has left the body behind
    el.style.left = scr.x + 'px'; el.style.top = scr.y + 'px';
  });
  wobbly();
}

// ── the loop ───────────────────────────────────────────────────────────────
function advance(steps) {
  for (let k = 0; k < steps; k++) {
    for (let i = 0; i < sim.tubers.length; i++) {
      const d = devOf[i];
      if (d) input.read(d, inputs[i] || (inputs[i] = noInput()));
      // the solo camera turns with the river: UP on the stick is always away from the lens
      const yaw = view.panes?.yaw(i) ?? view.yaw;          // in a pane, the lens of your own
      if (d && yaw) { const n = inputs[i], c = Math.cos(yaw), q = Math.sin(yaw), x = n.mx, a = n.ax; n.mx = x * c - n.mz * q; n.mz = x * q + n.mz * c; n.ax = a * c - n.az * q; n.az = a * q + n.az * c; }
    }
    sim.step(inputs);
    if (trial && mode === 'play') trackRun();
    drain();
    fear.step(DT);
  }
}

function frame(now) {
  requestAnimationFrame(frame);
  try { turn(now); } finally { input.endFrame(); }     // whatever goes wrong in a picture, a pressed key is only pressed once
}
function turn(now) {
  const real = (now - last) / 1000 || 0, dt = Math.min(0.1, real);
  last = now;
  input.poll();
  if (view.lost) { pendingAct = ''; return; }
  let vdt = dt;
  if (input.hit.size || input.padHit.some(h => Object.values(h).some(Boolean))) audio.wake();
  if (input.hit.has('KeyM')) { audio.toggle(); drawMenu(); }

  const act = pendingAct; pendingAct = '';
  if (mode === 'map') return mapTurn(real, act);
  if ((mode === 'lobby' || mode === 'pause') && wantsOptions(act)) openOptions();
  else if (mode === 'lobby') {
    let changed = false;
    const before = R;
    if (paced() && (act === 'water' || input.hit.has('KeyV') || input.padHit.some(h => h[5]))) { pace = SPEEDS[(SPEEDS.indexOf(pace) + 1) % SPEEDS.length]; changed = true; audio.event({ t: 'plop' }); }
    if (open() && (PICKS[act] || input.hit.has('KeyC') || input.padHit.some(h => h[4]))) {
      couchCourse = PICKS[act] || COURSES[(COURSES.indexOf(couchCourse) + 1) % COURSES.length];
      changed = true;
    }
    // back, while the map is still on its way, calls the map off and nobody loses a seat
    const off = mapping && (['Escape', 'Backspace', 'Delete'].some(k => input.hit.has(k)) || input.padHit.some(h => h[1])); if (off) { noMap(); audio.event({ t: 'plop' }); }
    if (open() && mapHere() && (act === 'map' || input.hit.has('KeyG') || input.padHit.some(h => h[6]))) openMap();
    if (!fetched && sim.time > 3 && open() && mapHere()) { fetched = true; import('./globe.js?v=25').catch(() => {}); }
    const choices = seats.length < 2 ? ['classic', 'last', 'tour', 'daily', 'cup'] : ['classic', 'last', 'tour', 'cup'];
    if (choices.includes(act) || input.hit.has('KeyR') || (input.hit.has('KeyD') && !seats.includes('kb1')) || input.padHit.some(h => h[2])) {
      raceType = choices.includes(act) ? act : choices[(choices.indexOf(raceType) + 1) % choices.length];
      changed = true;
    }
    const daily = raceType === 'daily';
    if (!daily && (act === 'bots' || input.anyPressed('bot'))) {
      const c = cpuCount(), n = usual() >= maxBots() ? c === minBots() ? maxBots() : c - 1 : c === maxBots() ? minBots() : c + 1; if (raceType === 'last') crowd = n; else bots = n;
      changed = true;
    }
    const sat = seats.slice();
    const clickJoin = act === 'join' && !seats.length ? (input.touch.seen ? 'touch' : 'kb1') : null;
    for (const d of input.devices()) {
      if ((d === clickJoin || input.pressed(d, 'join')) && !seats.includes(d) && seats.length < (daily ? 1 : 4)) {
        seats.push(d); changed = true; audio.event({ t: 'join' });
      } else if (!off && input.pressed(d, 'back') && seats.includes(d)) { seats = seats.filter(x => x !== d); changed = true; }
    }
    // left and right change who you are. Alone on a keyboard, either half will do
    seats.forEach((d, i) => {
      const step = act === `who${i}-` ? -1 : act === `who${i}+` ? 1 : sat.includes(d) ? input.sideStep(d) || (seats.length === 1 && d === 'kb1' ? input.sideStep('kb2') : 0) : 0;
      if (step) { changeCrew(i, step); changed = true; audio.event({ t: 'join' }); }
    });
    // the next river waits for its own drawing, and nobody starts before it
    if (selectedRiver() !== before && drawn()) newSim([0, 1, 2, 3].map(color => ({ color, bot: true, name: 'CPU' })), 0);
    if (changed) { lobbyT = 4; drawLobby(); }
    if (seats.length) {
      if (!mapping) lobbyT -= dt;
      $('count').textContent = 'Start now' + (mapping ? '' : ` · ${Math.max(1, Math.ceil(lobbyT))}`);
      if (act === 'join' && !clickJoin) lobbyT = 0;
      if (lobbyT <= 0 && drawn()) startRun();
    }
    if (sim.phase === 'done') toLobby();
  } else if (mode === 'play') {
    if (resultsAt && performance.now() >= resultsAt) showResults();
    else if (input.anyPressed('pause') || devOf.some(d => input.dropped.includes(d))) show('pause');   // a pad that drops out stops the river
  } else if (mode === 'pause') {
    const pick = menu('pause', act);
    if (pick === 'options') openOptions();
    else if (pick === 'resume' || input.anyPressed('pause') || input.padHit.some(h => h[1])) show('play');
    else if (pick === 'restart' || input.hit.has('KeyR') || input.padHit.some(h => h[3])) startRun();
    else if (pick === 'lobby') toLobby();
  } else if (mode === 'options') {
    const pick = menu('options', act);
    if (pick) option(pick);
    else if (input.anyPressed('pause') || input.hit.has('Backspace') || input.padHit.some(h => h[1] || h[8])) option('o-back');
  } else if (mode === 'results') {
    const proceed = act === 'restart' || input.hit.has('KeyR') || input.padHit.some(h => h[3]);
    if (cup) {
      if (act === 'lobby' || input.hit.has('Escape') || input.padHit.some(h => h[1])) toLobby();
      else if (going ||= proceed || input.devices().some(d => d !== 'touch' && input.pressed(d, 'join'))) {
        const next = heatsOf()[(cup.round + 1) % heatsOf().length].river;
        if (!view.lookReady || view.lookReady(next)) { going = false; if (hopping()) openMap(next); else nextCupHeat(); } else $('rematch').textContent = 'On the way ...';
      }
    } else if (proceed) startRun();
    else if (act === 'lobby' || input.anyPressed('join')) toLobby();
  }

  if (mode === 'lobby' || mode === 'play' || mode === 'results') {
    freezeCool -= dt; slow -= dt;
    if (freeze > 0 && mode === 'play') { freeze -= dt; vdt = 0; }
    else if (slow > 0 && mode === 'play') vdt = dt * 0.35;
    acc += vdt;
    const steps = Math.min(4, Math.floor(acc / DT));
    acc -= steps * DT;
    if (acc > DT * 2) acc = 0;
    advance(steps);
  }
  if (mode === 'play') { hud(); audio.setRiver(R.rapid(-view.focus.z)); }
  else audio.setRiver(null);
  // the canyon's weather; view.storm stays 0 everywhere else
  if (sim.scuffle || audio.creak) audio.setCreak(sim.scuffle && mode === 'play' ? Math.max(0, ...sim.tubers.map(t => t.grip && (devOf[t.id] || devOf[t.grip.other.id]) ? .15 + t.grip.brace / .6 * .85 : t.line?.phase === 'stuck' && t.line.taut > .1 && (devOf[t.id] || devOf[t.line.to?.id]) ? .1 + t.line.taut * .6 : 0)) : 0);
  audio.setStorm(mode === 'play' ? view.storm || 0 : 0);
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
  $('graphics-mode').hidden = false;
  $('recovery').hidden = true;
}
let lossTimer;
async function setup3D() {
  if (qs.get('graphics') === 'compatible' || qs.get('lite') === '1') { compatibleGraphics(); return; }
  let timeout;
  try {
    const { View } = await Promise.race([
      import('./view.js?v=25'),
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
await initPhysics();
await setup3D();
await view.fetchLook?.(selectedRiver());
addEventListener('resize', () => view.resize());
input.attachTouch({ zone: $('tzone'), base: $('tbase'), knob: $('tknob'), use: $('tuse'), hop: $('thop'), grab: $('tgrab'), pause: $('tpause') });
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
  pendingAct = a.dataset.act;
  a.blur();
  audio.wake();
});
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play') show('pause'); });
applyPrefs();
if (view.post) view.post.on = pref.post;
drawMenu();
toLobby();
if (qs.has('auto')) { bots = Math.max(1, Math.min(8, +qs.get('auto') || 4)); seats = []; devOf = []; }
requestAnimationFrame(t => { last = t; frame(t); });

// The seam the gates drive. `advance` steps the SIM, not the clock: a
// software-rendered frame takes most of a second, and a river cannot be
// tested at four frames a second.
window.__tz = {
  VERSION, get R() { return R; }, COLORS, input, audio,
  get sim() { return sim; }, get fear() { return fear; }, voices, get view() { return view; }, get mode() { return mode; }, get map() { return chart; }, get seats() { return seats; }, get crew() { return dress(); },
  debug: {
    start(humans = ['kb1'], nBots = 2, type = raceType, water = pace) { raceType = type; pace = water; seats = humans.slice(); bots = crowd = nBots; startRun(); },
    advance(n) { advance(n); },
    give(i, kind) { sim._give(sim.tubers[i], kind); sim.tubers[i].cool = 0; },
    lobby: toLobby,
    results: showResults,
  },
};
