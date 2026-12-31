// SHAREZ: the launcher. A TV (tv.js) showing each program's tape of real play,
// a DOS machine typed over it, and RUN.
//
// It knows about no program in particular: everything comes from
// hub/disk.json, which tools/disk.mjs GENERATES from every folder carrying a
// sharez.json (locally on every request by tools/serve.mjs, on GitHub by the
// deploy workflow). A folder's tape.mp4 / tape.jpg are the picture (made by
// tools/tape.cjs); its cover.js is its label in the row of channels, and the
// picture too if it has no tape.

import { drawCover } from './covers.js?v=7';
import { createTV } from './tv.js?v=7';
import { letters, wrap } from './letters.js?v=7';
import { sound } from './sound.js?v=7';
import { seat, createGame, spaced } from './toko.js?v=7';

const $ = (id) => document.getElementById(id);
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
  sget(k) { try { return sessionStorage.getItem(k); } catch { return null; } },
  sset(k, v) { try { sessionStorage.setItem(k, v); } catch { /* private mode */ } },
};
const local = /^(localhost|127\.|192\.168\.|10\.|\[::1)/.test(location.hostname);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const thrifty = !!(navigator.connection && navigator.connection.saveData);
const bytes = (n) => n.toLocaleString('en-US');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const stem = (g) => g.exe.split('.')[0];

let GAMES = [];
const versions = {};
// newest first, so the page opens on what somebody last worked on; the starter
// is there to be copied, not played, and goes last
const order = (a, b) => (!!a.starter - !!b.starter) || (b.version?.date || '').localeCompare(a.version?.date || '') || a.title.localeCompare(b.title);
let trouble = '';
async function loadDisk() {
  let list = null;
  for (const pause of [0, 500, 1800]) {                 // a phone on a train gets three tries
    await wait(pause);
    try { const r = await fetch('hub/disk.json', { cache: 'no-cache' }); if (!r.ok) throw new Error(r.status); list = (await r.json()).programs || []; break; } catch { /* again */ }
  }
  if (!list) trouble = local ? 'hub/disk.json is not there: run node tools/disk.mjs, or serve with node tools/serve.mjs' : 'Could not read the disk. Check your connection and try again.';
  else if (!list.length) trouble = 'There is nothing on this disk yet.';
  GAMES = (list || []).filter((g) => g && g.id && g.dir).map((g) => ({ ...g, title: g.title || g.id, exe: g.exe || `${g.id.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)}.EXE`, blurb: g.blurb || '', keys: g.keys || [] })).sort(order);
  for (const g of GAMES) if (g.version) versions[g.id] = { v: g.version.v, iso: g.version.date };
}

// "today", "yesterday", "5 days ago", then the date itself
function ago(iso) {
  const [y, m, d] = iso.split('-').map(Number), n = new Date();
  const days = Math.round((Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) - Date.UTC(y, m - 1, d)) / 864e5);
  return days <= 0 ? 'today' : days === 1 ? 'yesterday' : days < 14 ? `${days} days ago` : iso;
}

// ── what moved since you were last here ──
// Kept in this browser only. The comparison is fixed when a tab opens, so the
// marks are still there when you come back out of a program; running one clears
// its mark. A first visit marks nothing: everything would be new.
const marks = {};
function markNew() {
  const now = Object.fromEntries(GAMES.map((g) => [g.id, g.version ? g.version.v : '']));
  let since = store.sget('sharezSince');
  if (since === null) { since = store.get('sharezSeen') || ''; store.sset('sharezSince', since); }
  if (GAMES.length) store.set('sharezSeen', JSON.stringify(now));
  let old = null; try { old = JSON.parse(since); } catch { /* first visit */ }
  if (old) for (const g of GAMES) if (!(g.id in old)) marks[g.id] = 'NEW'; else if (old[g.id] !== now[g.id]) marks[g.id] = 'UPDATED';
}
function unmark(g) {
  if (!marks[g.id]) return;
  delete marks[g.id];
  try { store.sset('sharezSince', JSON.stringify({ ...JSON.parse(store.sget('sharezSince')), [g.id]: g.version ? g.version.v : '' })); } catch { /* private mode */ }
  // the page can come back from the browser's cache exactly as it was left
  const b = $(`item-${g.id}`);
  if (b) { b.querySelector('.mark').textContent = ''; b.setAttribute('aria-label', label(g)); }
}
const label = (g) => { const v = versions[g.id]; return `${g.title}${v ? `, version ${v.v}` : ''}${marks[g.id] ? `, ${marks[g.id].toLowerCase()} since your last visit` : ''}`; };
const seats = (p) => (!p ? '' : p === '1' ? '1 player' : `${p.replace('-', '–')} players`);

// ── the TV ──
// Three pictures stand behind every channel, best first: its tape, the tape's
// still, and its cover. The cover is always there at once, so the set never
// shows one program under another's name, however slow the line.
const deck = $('deck'), tv = createTV($('tv'), deck);
tv.still(calm);
let held = calm || thrifty;                    // SPACE; asked-for calm starts held
let refused = false;                           // the browser wants a touch before anything moves
const reels = new Map();                       // id → { cover, still, video, seen }
function reel(g) {
  let r = reels.get(g.id);
  if (!r) {
    const c = document.createElement('canvas');
    c.dataset.dir = g.dir; r = { cover: c, seen: 0 };
    drawCover(c, g.dir).then(() => tv.repaint());
    deck.appendChild(c); reels.set(g.id, r);
  }
  return r;
}
const here = (g) => GAMES[sel] === g;
function best(g) {
  const r = reel(g);
  if (r.video && r.video.ok) tv.show({ el: r.video }); else if (r.still && r.still.ok) tv.show({ el: r.still }); else tv.show({ el: r.cover, nearest: true });
}
function still(g, then) {
  const r = reel(g);
  if (!g.tape) return;
  if (r.still) { if (then) { if (r.still.ok) then(); else r.still.then = then; } return; }
  const img = new Image(); img.decoding = 'async'; img.alt = ''; img.then = then;
  if (then) img.fetchPriority = 'high';
  img.onload = () => { img.ok = true; if (here(g) && !(r.video && r.video.ok)) { tv.zap(.1); best(g); } if (img.then) img.then(); };
  img.onerror = () => { img.remove(); r.still = null; if (here(g)) osd('NO SIGNAL'); if (img.then) img.then(); };      // next visit tries again
  img.src = `${g.dir}tape.jpg`;
  deck.appendChild(img); r.still = img;
}
let dwell = 0, visit = 0;
function tune(g) {
  for (const r of reels.values()) if (r.video) r.video.pause();
  const r = reel(g), since = performance.now();
  r.seen = ++visit; best(g); clearTimeout(dwell);
  // the still first, then the tape, then the neighbours' stills; and somebody
  // flipping past does not download every tape
  still(g, () => {
    if (!here(g)) return;
    clearTimeout(dwell);
    dwell = setTimeout(() => { play(g); for (const d of [1, GAMES.length - 1]) still(GAMES[(sel + d) % GAMES.length]); }, r.video ? 0 : Math.max(0, 160 - (performance.now() - since)));
  });
}
const drop = (r) => { const v = r.video; r.video = null; if (v) { v.pause(); v.removeAttribute('src'); v.load(); v.remove(); } };
function play(g) {
  if (held || !here(g) || !g.tape) return;
  const r = reel(g);
  if (!r.video) {
    // three tapes in the machine at most: phones run out of decoders
    [...reels.values()].filter((o) => o.video).sort((a, b) => b.seen - a.seen).slice(2).forEach(drop);
    const v = document.createElement('video');
    v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto';
    v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
    v.addEventListener('playing', () => { if (v.ok) return; v.ok = true; if (here(g)) best(g); setTimeout(() => prefetch(g), 2500); });
    v.addEventListener('error', () => { if (r.video === v) { drop(r); if (here(g)) best(g); } });
    v.src = `${g.dir}tape.mp4`;
    deck.appendChild(v); r.video = v;
  }
  r.video.play().then(() => { refused = false; }, (e) => { if (e.name === 'NotAllowedError') refused = true; });
}
// no autoplay here (a phone saving power, a strict browser): the first touch starts it
for (const ev of ['pointerup', 'keydown']) addEventListener(ev, () => { if (refused && !held && GAMES[sel]) play(GAMES[sel]); }, true);
// somebody is watching this one: have its first page ready
function prefetch(g) {
  if (!here(g) || thrifty || g.fetched) return;
  g.fetched = true;
  const l = document.createElement('link'); l.rel = 'prefetch'; l.href = g.dir; document.head.appendChild(l);
}
function setHold(v) {
  held = v;
  const g = GAMES[sel], r = g && reel(g);
  if (held) { if (r && r.video) r.video.pause(); } else if (g) play(g);
  document.querySelector('[data-key="HOLD"]').setAttribute('aria-pressed', String(held));
}

// ── the channels ──
let sel = 0;
const items = [];

function renderList() {
  const list = $('list');
  list.textContent = '';
  GAMES.forEach((g, i) => {
    const li = document.createElement('li');
    li.setAttribute('role', 'presentation');
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'item'; b.id = `item-${g.id}`; b.tabIndex = -1;
    b.setAttribute('role', 'option'); b.setAttribute('aria-label', label(g)); b.setAttribute('aria-description', g.line || short(g.blurb, 150));       // its own words: every cover used to be read with the chosen game's
    b.innerHTML = `<canvas></canvas><span class="item-name">${esc(stem(g))}</span><span class="mark">${marks[g.id] || ''}</span>`;
    const c = b.querySelector('canvas'); c.dataset.dir = g.dir; drawCover(c, g.dir);
    b.addEventListener('click', () => { if (i === sel) run(); else select(i); });        // the first tap tunes, the second one plays
    li.appendChild(b); list.appendChild(li);
    items[i] = b;
  });
  $('free').textContent = `${GAMES.length} program${GAMES.length === 1 ? '' : 's'} on the disk`;
}

// Picking a cover at the edge scrolls the row, so the second tap of a double
// tap would land on whatever slid under the finger. It means the first one.
// By when the finger touched the glass, from when the change was done: a slow
// machine gets round to the second tap late.
let slid = -1e9;
$('strip').addEventListener('click', (e) => { if (e.timeStamp - slid < 500) { e.preventDefault(); e.stopPropagation(); run(); } }, true);

// for a screen reader, when the change did not come with the focus
let sayOff = 0;
function say(text) { clearTimeout(sayOff); sayOff = setTimeout(() => { $('say').textContent = text; }, 300); }

let osdOff = 0;
function osd(text, ms = 1600) {
  const o = $('osd'); o.textContent = text; o.classList.add('up');
  clearTimeout(osdOff); osdOff = setTimeout(() => o.classList.remove('up'), ms);
}

function drawTitle(text) {
  const c = $('title'), side = innerHeight <= 460 && innerWidth > 560, upright = !side && innerWidth <= 760, big = innerWidth >= 1500 && innerHeight >= 850;
  const room = Math.min(innerWidth - 36, big ? innerHeight * .9 : 620);
  const tall = side ? 52 : upright ? parseFloat(getComputedStyle($('title').parentElement).height) || 95 : big ? innerHeight * .13 : innerHeight < 620 ? 70 : 110;
  // as large as the room allows, on one line or two, whichever comes out larger
  const size = (lines) => { letters(c, lines, { outline: true }); return Math.floor(Math.min(9 * (big ? innerHeight / 900 : 1), room / c.width, (lines.length > 1 ? tall * 1.15 : tall) / c.height) * 2) / 2; };
  const two = wrap(text, Math.max(8, Math.ceil(text.length / 2)));
  let k = size([text]);
  if (two.length > 1 && !side) { const k2 = size(two); if (k2 > k) k = k2; else size([text]); }
  c.style.width = `${c.width * Math.max(.5, k)}px`;
  if (GAMES.length) toko.sit();
}
// the first sentence or two, whole: a cut-off line reads as a broken page
function short(text, max) {
  if (text.length <= max) return text;
  const parts = text.match(/[^.!?]+[.!?]+(\s|$)/g) || [text];
  let out = '';
  for (const p of parts) { if ((out + p).length > max && out) break; out += p; }
  return out.trim().length > max * 1.5 ? `${text.slice(0, max).replace(/\s+\S*$/, '')}…` : out.trim();
}

function select(i, { focus = false, quiet = false } = {}) {
  if (!GAMES.length || running) return;
  if (!quiet) turned.at = -1e9;                 // a person chose this one
  const was = sel, first = !items.some((b) => b.getAttribute('aria-selected') === 'true');
  sel = (i + GAMES.length) % GAMES.length;
  const g = GAMES[sel], ver = versions[g.id], onList = document.activeElement && document.activeElement.closest('.item');
  items.forEach((b, j) => { b.setAttribute('aria-selected', String(j === sel)); b.tabIndex = j === sel ? 0 : -1; });
  // the focus goes where the selection goes, or two channels look chosen
  if (focus || (onList && onList !== items[sel])) { moving = true; items[sel].focus({ preventScroll: true }); moving = false; } else if (!first && !quiet && was !== sel) say(label(g));
  let slides = false; const strip = $('strip'), it = items[sel].getBoundingClientRect(), box = strip.getBoundingClientRect();
  if (it.left < box.left + 16 || it.right > box.right - 40) {
    const to = strip.scrollLeft; strip.scrollBy({ left: it.left - box.left - (box.width - it.width) / 2, behavior: calm ? 'auto' : 'smooth' });
    if (!first && strip.scrollWidth > strip.clientWidth && was !== sel && to >= 0) slides = true;
  }
  if (first || was !== sel) {
    if (!first) { tv.zap(.14); sound.flip(); toko.hop(300, 60); }
    tune(g);
    osd(`CH ${String(sel + 1).padStart(2, '0')}/${String(GAMES.length).padStart(2, '0')}${auto ? '\nAUTO' : ''}`);
  }
  $('name').textContent = g.title; drawTitle(g.title);
  $('mark').textContent = marks[g.id] || '';
  $('when').textContent = ver ? `v${ver.v} · ${ago(ver.iso)}` : '';
  $('meta').textContent = [g.genre, seats(g.players)].filter(Boolean).join(' · ');
  $('blurb').textContent = g.line || short(g.blurb, 150);
  $('run').href = g.dir; $('run').setAttribute('aria-label', `Run ${g.title}`);
  $('cmd').innerHTML = `C:\\&gt;${esc(stem(g))}<span class="cursor"></span>`;
  if (!quiet) history.replaceState(null, '', `#${g.id}`);
  measure();
  if (slides) slid = performance.now();
}
const flip = (d, o) => select(sel + d, o);

// ── Toko, on the title. Press him and break it (toko.js) ──
const toko = seat(() => playToko());
const game = createGame({
  sound,
  title: () => (GAMES[sel] ? GAMES[sel].title : 'SHAREZ'),
  next() { select(sel + 1, { quiet: true }); $('osd').classList.remove('up'); },
  quit: leaveToko,
  over(r) {
    leaveToko();
    $('result-say').textContent = r.beat ? (r.score > r.beat ? `You beat ${spaced(r.beat)}. Send it back.` : `${spaced(r.beat)} still stands.`) : r.record ? 'Your best yet.' : `Your best is ${spaced(r.best)}.`;
    letters($('result-n'), [spaced(r.score)], { outline: true }); $('result-n').setAttribute('aria-label', `${r.score} points`);
    $('result-more').textContent = r.level ? `${r.level} title${r.level > 1 ? 's' : ''} broken` : 'No title broken yet';
    $('dare').textContent = 'DARE A FRIEND'; $('dare').hidden = false; $('again').textContent = 'AGAIN'; dared = r; show($('result')); $('again').focus({ preventScroll: true });
  },
});
let dared = { score: 0, beat: 0 };
function playToko(beat = 0) {
  if (!GAMES.length || running || game.on) return;
  close(); auto = false; store.set('sharezMet', '1'); $('toko').classList.remove('asks');
  $('play').hidden = false; document.body.classList.add('playing'); if (!held) play(GAMES[sel]);
  game.start(beat); sound.run();
}
function leaveToko() { $('play').hidden = true; document.body.classList.remove('playing'); drawTitle(GAMES[sel].title); toko.go(); toko.hop(300, 40); history.replaceState(null, '', `#${GAMES[sel].id}`); measure(); poke(); }
$('again').addEventListener('click', () => playToko(Math.max(dared.beat, 0)));
// a link that opens on "beat this"
$('dare').addEventListener('click', async () => {
  const url = new URL(`#toko=${dared.score}`, location.href).href, text = `${spaced(dared.score)} on SHAREZ. Beat it.`;
  if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ text, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); $('dare').textContent = 'LINK COPIED'; say('Link copied'); } catch { $('dare').textContent = url; }
});
function dareFrom(h) {
  const m = /^#toko(?:=(\d{1,7}))?$/.exec(h); if (!m) return false;
  const n = +(m[1] || 0); dared = { score: 0, beat: n };
  $('result-say').textContent = n ? 'A friend broke titles for' : 'Break the title.'; letters($('result-n'), [n ? spaced(n) : 'TOKO'], { outline: true }); $('result-n').setAttribute('aria-label', n ? `${n} points` : 'Toko');
  $('result-more').textContent = n ? 'Beat it.' : 'Move with a finger, the mouse, the arrows or the stick.'; $('again').textContent = 'PLAY'; $('dare').hidden = true;
  show($('result')); $('again').focus({ preventScroll: true }); return true;
}

// ── RUN: type the command, the picture comes at you, the set goes dark, and go ──
let running = false, giveUp = 0;
function run(i = sel) {
  if (running || !GAMES.length) return;
  // the set flipped by itself under your thumb: you meant what you were looking at
  if (i === sel && performance.now() - turned.at < 900) i = turned.from;
  auto = false;
  if (i !== sel) select(i);
  const g = GAMES[i];
  running = true;
  unmark(g); store.sset('sharezLast', g.id); store.sset('sharezVia', new URL(g.dir, document.baseURI).pathname); sound.run();
  const go = () => { location.href = g.dir; clearTimeout(giveUp); giveUp = setTimeout(stay, 9000); };
  $('run').textContent = 'LOADING';
  if (calm) return go();
  document.body.classList.add('leaving');
  $('cmd').innerHTML = `Loading ${esc(g.exe)}<span class="cursor"></span>`;
  tv.push(1.35); setTimeout(() => { if (running) tv.power(0); }, 270);
  setTimeout(() => { if (running) go(); }, 440);
}
// still here: the page did not come, or somebody changed their mind
function stay() {
  clearTimeout(giveUp); running = false;
  document.body.classList.remove('leaving'); $('run').textContent = 'RUN';
  tv.push(1); tv.power(1);
  const g = GAMES[sel]; if (g) $('cmd').innerHTML = `C:\\&gt;${esc(stem(g))}<span class="cursor"></span>`;
}
$('run').addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); if (running) { window.stop(); stay(); } else run(); });
// the picture is the biggest button there is
$('screen').addEventListener('click', (e) => { if (!e.target.closest('.bar, .now, .strip, .fkeys') && !open && !running && !game.on && !(getSelection() + '')) run(); });
// coming back with the browser's Back button restores this page from the cache
// exactly as it was left; a fresh show puts it right
addEventListener('pageshow', (e) => {
  if (!e.persisted) return;
  stay(); padPrev = null; poke();
  if (GAMES[sel]) { select(sel); tune(GAMES[sel]); }
});
// a link to a channel, pasted into a tab that is already open
addEventListener('hashchange', () => { if (dareFrom(location.hash)) return; const i = GAMES.findIndex((g) => location.hash === `#${g.id}`); if (i >= 0 && i !== sel) { close(); select(i); } });

// ── the clock ──
function tick() {
  const d = new Date();
  $('clock').textContent = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

// ── the switches ──
function setTube(on) {
  document.documentElement.classList.toggle('flat', !on);
  tv.flat(!on); store.set('sharezTube', on ? '1' : '0');
  document.querySelector('[data-key="F2"]').setAttribute('aria-pressed', String(on));
}
function setSound(on) {
  sound.set(on); store.set('sharezSound', on ? '1' : '0');
  document.querySelector('[data-key="F4"]').setAttribute('aria-pressed', String(on));
}

// ── windows: help, and a program's card ──
let open = null, openFrom = null;
function show(w) { if (open) close(); openFrom = document.activeElement; open = w; w.hidden = false; w.querySelector('.win-text').scrollTop = 0; w.querySelector('.win').focus({ preventScroll: true }); tv.rest(true); sound.key(); }
function close() { if (!open) return; open.hidden = true; open = null; tv.rest(false); if (openFrom && openFrom.focus) openFrom.focus({ preventScroll: true }); }
function openCard() {
  const g = GAMES[sel]; if (!g) return;
  const ver = versions[g.id];
  $('card-title').textContent = g.exe; $('card-name').textContent = g.title;
  $('by').textContent = [g.author && `by ${g.author}`, g.genre, seats(g.players)].filter(Boolean).join(' · ');
  $('card-blurb').textContent = g.blurb;
  const keys = $('keys'); keys.textContent = '';
  for (const k of g.keys || []) { const li = document.createElement('li'); li.textContent = k; keys.appendChild(li); }
  $('fine').textContent = [ver && `v${ver.v}, ${ver.iso}`, `${bytes(g.size)} bytes`, g.license].filter(Boolean).join(' · ');
  $('copy').textContent = 'COPY LINK';
  show($('card'));
}
for (const w of [$('help'), $('card'), $('result')]) w.addEventListener('click', (e) => { if (e.target === w || w.id === 'help' || e.target.closest('[data-close]')) close(); });
$('info').addEventListener('click', openCard);
$('card-run').addEventListener('click', () => { close(); run(); });
$('copy').addEventListener('click', async () => {
  const link = new URL(`#${GAMES[sel].id}`, location.href).href;
  try { await navigator.clipboard.writeText(link); $('copy').textContent = 'COPIED'; say('Link copied'); } catch { $('copy').textContent = link; }
});

function press(key) {
  if (key === 'TOKO') { if (open === $('result')) close(); playToko(); }
  if (key === 'F1') { if (open === $('help')) close(); else show($('help')); }
  if (key === 'F2') { setTube(document.documentElement.classList.contains('flat')); osd(document.documentElement.classList.contains('flat') ? 'GLASS OFF' : 'GLASS ON', 900); }
  if (key === 'F3') { if (open === $('card')) close(); else openCard(); }
  if (key === 'F4') { setSound(!sound.on); sound.key(); osd(sound.on ? 'SOUND ON' : 'MUTE', 900); }
  if (key === 'HOLD') { setHold(refused && !held ? false : !held); osd(held ? 'HOLD' : 'HOLD OFF', 900); say(held ? 'Picture held' : 'Picture playing'); }
}
$('fkeys').addEventListener('click', (e) => { const b = e.target.closest('button[data-key]'); if (b) press(b.dataset.key); });

const F = /^F[1-4]$/;
addEventListener('keydown', (e) => {
  delete document.documentElement.dataset.pad;
  if (game.on) { if (e.metaKey || e.ctrlKey || e.altKey) return; if (e.key === 'F4') { e.preventDefault(); if (!e.repeat) press('F4'); return; } if (/^(Arrow|Page| |Enter|Tab|Home|End)/.test(e.key)) e.preventDefault(); if (!e.repeat) game.key(e, true); return; }
  if (!$('boot').hidden || e.metaKey || e.ctrlKey || e.altKey || /^(Shift|Control|Alt|Meta|CapsLock)$/.test(e.key)) return;     // the boot owns the keys while it runs
  // a key held a moment too long must not answer the next question as well
  if (e.repeat && !/^(Arrow|Page|Tab)/.test(e.key)) { if (/^(Enter| )$/.test(e.key) || F.test(e.key)) e.preventDefault(); return; }
  if (running) { if (e.key === 'Escape') { window.stop(); stay(); } return; }
  if (open) {
    if (F.test(e.key)) { e.preventDefault(); if (open === $('help')) close(); else press(e.key); return; }
    if (/^F\d+$/.test(e.key)) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key === 'Tab') {                                                 // a window keeps the focus inside it
      const f = [...open.querySelectorAll('button')], i = f.indexOf(document.activeElement);
      e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); return;
    }
    if (/^(Arrow(Up|Down)|Page|Home|End)/.test(e.key)) { const t = open.querySelector('.win-text'); if (t.scrollHeight > t.clientHeight + 2) { e.preventDefault(); t.scrollBy({ top: { ArrowUp: -60, ArrowDown: 60, PageUp: -300, PageDown: 300, Home: -9999, End: 9999 }[e.key] }); return; } }
    if (open === $('help')) { e.preventDefault(); close(); return; }
    if (e.key === 'Enter' && document.activeElement.tagName !== 'BUTTON') { e.preventDefault(); close(); run(); }
    return;
  }
  const on = document.activeElement, control = on && on.closest('.fkeys, .ghost, .slot');
  switch (e.key) {
    case 'ArrowRight': case 'ArrowDown': case 'PageDown': e.preventDefault(); flip(1, { focus: true }); break;
    case 'ArrowLeft': case 'ArrowUp': case 'PageUp': e.preventDefault(); flip(-1, { focus: true }); break;
    case 'Home': e.preventDefault(); select(0, { focus: true }); break;
    case 'End': e.preventDefault(); select(GAMES.length - 1, { focus: true }); break;
    case 'Enter': if (control) return; e.preventDefault(); run(); break;
    case ' ': if (control) return; e.preventDefault(); press('HOLD'); break;
    case 'F1': case 'F2': case 'F3': case 'F4': e.preventDefault(); if (!e.repeat) press(e.key); break;
    case 'i': case 'I': press('F3'); break;
    case 't': case 'T': press('TOKO'); break;
    default: if (/^[1-9]$/.test(e.key) && GAMES[e.key - 1]) select(e.key - 1, { focus: true });
  }
});

addEventListener('keyup', (e) => { if (game.on) game.key(e, false); });

// ── a thumb on the picture: swipe to change channel ──
let from = null;
addEventListener('touchstart', (e) => { from = !open && !game.on && e.touches.length === 1 && !e.target.closest('.strip, .fkeys, a, button') ? e.touches[0] : null; }, { passive: true });
addEventListener('touchend', (e) => {
  if (!from) return;
  const t = e.changedTouches[0], dx = t.clientX - from.clientX, dy = t.clientY - from.clientY; from = null;
  if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.5) flip(dx < 0 ? 1 : -1);
}, { passive: true });

// ── the wheel is the dial: one channel a notch, and one for a push on a trackpad ──
let wheelSeen = 0, wheelTurned = 0;
addEventListener('wheel', (e) => {
  if (open || game.on || e.ctrlKey || Math.abs(e.deltaY) < 8 || Math.abs(e.deltaY) < Math.abs(e.deltaX) || document.documentElement.scrollHeight > innerHeight + 2) return;
  const t = performance.now(), fresh = t - wheelSeen > 140; wheelSeen = t;
  if (fresh ? t - wheelTurned > 120 : t - wheelTurned > 700) { wheelTurned = t; flip(e.deltaY > 0 ? 1 : -1); }
}, { passive: true });

// ── pads: the d-pad or stick changes channel, A or START runs, Y is the card, B closes ──
// The Gamepad API has no events for buttons, so this polls. Whatever was
// already down when the page opened (the START that brought you home, a thumb
// still on the stick) is ignored until it is let go.
let padPrev = null, padRepeat = 0, padStale = false, padStart = 0, padIds = '';
const lamps = new Set();
function pollPad(t) {
  requestAnimationFrame(pollPad);
  const pads = [...(navigator.getGamepads ? navigator.getGamepads() : [])].filter((p) => p && p.connected !== false), ids = pads.map((p) => p.index ?? 0).join();
  if (ids !== padIds) { padIds = ids; $('pads').textContent = ''; pads.forEach((p, i) => { const l = document.createElement('i'); l.textContent = `P${i + 1}`; $('pads').appendChild(l); }); $('pads').setAttribute('aria-label', pads.length ? `${pads.length} pad${pads.length > 1 ? 's' : ''}` : ''); }
  if (!pads.length) { padPrev = null; return; }
  const any = (n) => pads.some((p) => p.buttons[n]?.pressed), lean = padPrev && padPrev.dir ? .35 : .6, ax = (n, s) => pads.some((p) => (p.axes[n] || 0) * s > lean);
  const v = any(13) || ax(1, 1) ? 1 : any(12) || ax(1, -1) ? -1 : 0, h = any(15) || any(5) || ax(0, 1) ? 1 : any(14) || any(4) || ax(0, -1) ? -1 : 0;
  const s = { dir: h || v, a: any(0), b: any(1), x: any(2), y: any(3), st: any(9) };
  if (!padPrev) { padPrev = s; padStale = !!s.dir; padStart = s.st ? -1 : 0; return; }
  if (!s.dir) padStale = false;
  if (padStale) s.dir = 0;
  const hit = (k) => s[k] && !padPrev[k];
  if (game.on) {
    const push = any(15) ? 1 : any(14) ? -1 : pads.reduce((m, p) => (Math.abs(p.axes[0] || 0) > Math.abs(m) ? p.axes[0] : m), 0);
    if (Math.abs(push) > .2 || s.a) poke();
    game.pad(push, hit('a'), hit('b') || hit('st')); padPrev = s; padStart = -1; padStale = true; return;
  }
  const booting = !$('boot').hidden;
  if (s.dir || s.a || s.b || s.y || s.st) { poke(); document.documentElement.dataset.pad = ''; }
  // whose is this one? its lamp lights, and it gives a short buzz the first time
  pads.forEach((p, i) => {
    const down = p.buttons.some((b) => b.pressed), l = $('pads').children[i];
    if (l) l.classList.toggle('lit', down);
    if (down && !lamps.has(p.index)) { lamps.add(p.index); p.vibrationActuator?.playEffect?.('dual-rumble', { duration: 90, strongMagnitude: .5, weakMagnitude: .5 })?.catch?.(() => {}); }
  });
  if (booting) { if (hit('a') || hit('b') || hit('y') || hit('st')) endBoot(); padPrev = s; padStart = -1; return; }
  if (s.dir && (padPrev.dir !== s.dir || t > padRepeat)) {
    if (!open) flip(s.dir, { focus: true }); else if (v) open.querySelector('.win-text').scrollBy({ top: v * 60 });
    padRepeat = t + (padPrev.dir === s.dir ? 170 : 420);
  }
  if (hit('st')) padStart = t;
  if (!s.st && padPrev.st) { if (padStart > 0 && t - padStart < 1200 && !open) run(); padStart = 0; }
  if (hit('a')) { if (open === $('help')) close(); else if (open === $('result')) $('again').click(); else { close(); run(); } }
  if (hit('b')) { if (running) { window.stop(); stay(); } else close(); }
  if (hit('y') && open !== $('result')) press('F3');
  if (hit('x')) press('TOKO');
  padPrev = s;
}

// ── left alone, the set flips by itself, once round the disk ──
// Not on a touch screen (somebody is holding it, reading), and not soon after
// a person has chosen a channel.
let auto = false, idle = 0, chosen = false, moving = false, rounds = 0;
const turned = { at: -1e9, from: 0 }, TURN = 9000, rest = () => (chosen ? 90000 : 25000);
function poke(e) {
  if (moving) return;
  if (e && e.type !== 'pointermove' && e.type !== 'focusin') chosen = true;
  if (auto) { auto = false; osd(`CH ${String(sel + 1).padStart(2, '0')}`, 900); if (GAMES[sel]) history.replaceState(null, '', `#${GAMES[sel].id}`); }
  rounds = 0; clearTimeout(idle); idle = setTimeout(drift, rest());
}
function drift() {
  clearTimeout(idle);
  const busy = document.activeElement && document.activeElement.closest('.now, .fkeys, .slot');
  if (!(calm || held || open || running || game.on || busy || document.hidden || GAMES.length < 2 || !$('boot').hidden || matchMedia('(pointer: coarse)').matches) && rounds < GAMES.length) {
    auto = true; rounds++; turned.at = performance.now(); turned.from = sel;
    select(sel + 1, { quiet: true });
  }
  idle = setTimeout(drift, auto ? TURN : rest());
}
for (const ev of ['keydown', 'pointerdown', 'pointermove', 'wheel', 'touchstart', 'focusin']) addEventListener(ev, poke, { passive: true, capture: true });

document.addEventListener('visibilitychange', () => {
  const g = GAMES[sel], v = g && reel(g).video;
  if (v && document.hidden) v.pause(); else if (g && !document.hidden) play(g);
});

// on an upright phone the set ends where the words begin
function measure() {
  const top = $('detail').getBoundingClientRect().top + scrollY;
  document.documentElement.style.setProperty('--tv-h', `${Math.round(top + 6)}px`);
}
addEventListener('resize', () => { drawTitle(GAMES[sel] ? GAMES[sel].title : $('name').textContent || ' '); measure(); });

// ── boot: once per tab, never in front of a deep link, skippable from frame one ──
// It runs WHILE the disk is read, not after. Whatever skips it is swallowed:
// the key or tap must not also press what is underneath.
let endBoot = () => {};
function boot(disk) {
  return new Promise((done) => {
    const el = $('boot'), out = $('boot-text');
    if (el.hidden) return done();
    store.sset('sharezBooted', '1');
    const lines = ['SHAREZ BIOS v2.0   (C) 2026', 'CGA adapter, palette 1 ........ cyan / magenta / white', 'Memory test: ', '', 'Starting SHAREZ.EXE'];
    let line = 0, kb = 0, stopped = false, ready = false;
    disk.then(() => { ready = true; lines[3] = `TV tuner ...................... ${GAMES.length} channel${GAMES.length === 1 ? '' : 's'}`; });
    const eat = (e) => { if (/^(Shift|Control|Alt|Meta)$/.test(e.key || '')) return; e.preventDefault(); e.stopImmediatePropagation(); endBoot(); };
    endBoot = () => {
      if (stopped) return; stopped = true;
      el.hidden = true; removeEventListener('keydown', eat, true); el.removeEventListener('click', eat);
      done();
    };
    addEventListener('keydown', eat, true); el.addEventListener('click', eat);
    const step = () => {
      if (stopped) return;
      if (line === 2 && kb < 640) { kb = Math.min(640, kb + 80); out.textContent = lines.slice(0, 2).join('\n') + '\n' + lines[2] + kb + 'K'; return setTimeout(step, 28); }
      if (line === 2) lines[2] += '640K OK';
      if (line === 3 && !ready) return setTimeout(step, 60);
      line++;
      out.textContent = lines.slice(0, line).join('\n');
      if (line < lines.length) setTimeout(step, 110); else setTimeout(endBoot, 260);
    };
    step();
  });
}

// ── go ──
setTube(store.get('sharezTube') !== '0'); setSound(store.get('sharezSound') === '1'); setHold(held);
letters($('logo'), ['SHAREZ'], { outline: true });
tick(); setInterval(tick, 20000);
const hash = location.hash;                 // read BEFORE select() writes its own
window.__sharez = { game, get GAMES() { return GAMES; }, get sel() { return sel; }, get auto() { return auto; }, get held() { return held; }, select: (i, o) => select(i, o), stay, letters, run: (i) => run(i), press, drift, tv, reels, versions, setTube, ready: null };
window.__sharez.ready = (async () => {
  const disk = loadDisk(), booted = boot(disk);
  try {
    await disk;
    if (GAMES.length) {
      $('screen').classList.remove('empty');
      markNew(); renderList();
      const linked = GAMES.findIndex((g) => hash === `#${g.id}`), last = GAMES.findIndex((g) => g.id === store.sget('sharezLast'));
      select(Math.max(0, linked >= 0 ? linked : last), { quiet: linked < 0 });
      if (!store.get('sharezMet')) $('toko').classList.add('asks');
    } else {
      $('name').textContent = 'NO DISK'; drawTitle('NO DISK'); $('blurb').textContent = trouble;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'run'; b.id = 'retry'; b.textContent = 'RETRY'; b.style.cssText = 'margin-top:16px';
      b.addEventListener('click', () => location.reload()); $('detail').appendChild(b);
    }
    measure(); document.fonts?.ready.then(measure);
  } catch (e) { console.error('[sharez]', e); }
  await booted;
  tv.power(1);
  if (GAMES.length && matchMedia('(pointer: fine)').matches && (!document.activeElement || document.activeElement === document.body)) { moving = true; items[sel].focus({ preventScroll: true }); moving = false; }
  poke(); if (GAMES.length) dareFrom(hash);
})();
requestAnimationFrame(pollPad);
