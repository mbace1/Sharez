// SHAREZ — the launcher: a DIR listing of the disk, an info window, and RUN.
// It knows about no program in particular: everything comes from
// hub/disk.json, which tools/disk.mjs GENERATES from every folder carrying a
// sharez.json (locally on every request by tools/serve.mjs, on GitHub by the
// deploy workflow). Covers come from each folder's own cover.js.

import { drawCover } from './covers.js?v=2';

const $ = (id) => document.getElementById(id);
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
  sget(k) { try { return sessionStorage.getItem(k); } catch { return null; } },
  sset(k, v) { try { sessionStorage.setItem(k, v); } catch { /* private mode */ } },
};
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const bytes = (n) => n.toLocaleString('en-US');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

let GAMES = [];
const versions = {};
async function loadDisk() {
  try {
    const r = await fetch('hub/disk.json', { cache: 'no-cache' });
    if (!r.ok) throw new Error(r.status);
    GAMES = (await r.json()).programs || [];
  } catch (e) {
    GAMES = [];
    $('free').textContent = 'hub/disk.json not found: run node tools/disk.mjs (or serve with node tools/serve.mjs)';
  }
  for (const g of GAMES) if (g.version) {
    const [y, mo, d] = g.version.date.split('-');
    versions[g.id] = { v: g.version.v, iso: g.version.date, date: `${mo}-${d}-${y.slice(2)}` };
  }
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

// ── the listing ──
let sel = 0;
const items = [];

function renderList() {
  const list = $('list');
  list.textContent = '';
  GAMES.forEach((g, i) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'item';
    b.id = `item-${g.id}`;
    b.setAttribute('role', 'option');
    const [name, ext] = g.exe.split('.');
    const ver = versions[g.id];
    b.innerHTML = `<span>${esc(name)}</span><span>${esc(ext || '')}</span><span class="mark">${marks[g.id] || ''}</span><span class="size">${bytes(g.size)}</span><span class="date">${ver ? ver.date : ''}</span>`;
    b.setAttribute('aria-label', label(g));
    b.addEventListener('click', () => { select(i); if (matchMedia('(max-width: 760px)').matches && $('name').getBoundingClientRect().bottom > innerHeight - 90) $('detail').scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' }); });
    b.addEventListener('dblclick', () => run(i));
    li.appendChild(b);
    list.appendChild(li);
    items[i] = b;
  });
  const total = GAMES.reduce((s, g) => s + g.size, 0);
  $('free').textContent = `${GAMES.length} file(s)  ${bytes(total)} bytes`;
  $('dirline').innerHTML = 'C:\\SHAREZ&gt; DIR /W';
}

function select(i, { focus = false } = {}) {
  if (!GAMES.length) return;
  sel = (i + GAMES.length) % GAMES.length;
  const g = GAMES[sel];
  items.forEach((b, j) => b.setAttribute('aria-selected', String(j === sel)));
  if (focus) items[sel].focus();
  $('cover').dataset.dir = g.dir; drawCover($('cover'), g.dir);
  const ver = versions[g.id];
  $('detail-title').textContent = g.exe;
  $('name').textContent = g.title;
  $('meta').textContent = [ver && `v${ver.v}`, ver && ver.iso, g.genre, seats(g.players), g.year].filter(Boolean).join(' · ');
  $('blurb').textContent = g.blurb;
  $('by').textContent = g.author ? `by ${g.author}` : '';
  const keys = $('keys');
  keys.textContent = '';
  for (const k of g.keys || []) { const li = document.createElement('li'); li.textContent = k; keys.appendChild(li); }
  $('run').href = g.dir;
  $('cmd').innerHTML = `C:\\SHAREZ&gt; ${g.exe.split('.')[0]}<span class="cursor"></span>`;
  history.replaceState(null, '', `#${g.id}`);
}

// ── RUN: type the command, then go ──
let running = false;
function run(i = sel) {
  if (running || !GAMES.length) return;
  running = true;
  const g = GAMES[i];
  unmark(g);
  if (calm) { location.href = g.dir; return; }
  const cmd = $('cmd');
  cmd.innerHTML = `C:\\SHAREZ&gt; ${g.exe.split('.')[0]}<br>Loading ${g.exe}...<span class="cursor"></span>`;
  setTimeout(() => { location.href = g.dir; }, 420);
}
$('run').addEventListener('click', (e) => { e.preventDefault(); run(); });
// coming back with the browser's Back button restores this page from the cache
// with `running` still set; a fresh show clears it
addEventListener('pageshow', () => { running = false; if (GAMES[sel]) select(sel); });

// ── the logo: SHAREZ in a 5×7 bitmap font, banded cyan → white → magenta,
// over a dark-blue shadow one row down (a sideways one doubled every stroke). A canvas rather than block characters, because
// block glyphs leave gaps between rows in most fonts and the word stops reading.
const FONT = {
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
};
function drawLogo(word = 'SHAREZ') {
  const c = $('logo'), g = c.getContext('2d');
  c.width = word.length * 6 - 1; c.height = 8;
  const band = ['#55ffff', '#55ffff', '#ffffff', '#ffffff', '#ff55ff', '#ff55ff', '#ff55ff'];
  for (const [ox, oy, col] of [[0, 1, '#0000aa'], [0, 0, null]]) {
    [...word].forEach((ch, i) => (FONT[ch] || []).forEach((row, y) => [...row].forEach((bit, x) => {
      if (bit !== '1') return;
      g.fillStyle = col || band[y];
      g.fillRect(i * 6 + x + ox, y + oy, 1, 1);
    })));
  }
}

// ── the clock ──
function tick() {
  const d = new Date();
  $('clock').textContent = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

// ── the tube switch ──
function setTube(on) {
  document.documentElement.classList.toggle('flat', !on);
  store.set('sharezTube', on ? '1' : '0');
}

// ── help ──
const help = $('help');
let helpFrom = null;
function openHelp() { helpFrom = document.activeElement; help.hidden = false; help.querySelector('.help-win').setAttribute('tabindex', '-1'); help.querySelector('.help-win').focus(); }
function closeHelp() { help.hidden = true; if (helpFrom && helpFrom.focus) helpFrom.focus(); }
help.addEventListener('click', closeHelp);

$('fkeys').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-key]');
  if (!b) return;
  if (b.dataset.key === 'F1') openHelp();
  if (b.dataset.key === 'F2') setTube(document.documentElement.classList.contains('flat'));
});

addEventListener('keydown', (e) => {
  if (!$('boot').hidden) return;                    // the boot owns the keys while it runs
  if (!help.hidden) { e.preventDefault(); closeHelp(); return; }
  switch (e.key) {
    case 'ArrowDown': e.preventDefault(); select(sel + 1, { focus: true }); break;
    case 'ArrowUp': e.preventDefault(); select(sel - 1, { focus: true }); break;
    case 'Home': e.preventDefault(); select(0, { focus: true }); break;
    case 'End': e.preventDefault(); select(GAMES.length - 1, { focus: true }); break;
    case 'Enter':
      if (document.activeElement && document.activeElement.closest('.fkeys')) return;
      e.preventDefault(); run(); break;
    case 'F1': e.preventDefault(); openHelp(); break;
    case 'F2': e.preventDefault(); setTube(document.documentElement.classList.contains('flat')); break;
  }
});

// ── a pad: the d-pad or stick picks, A runs ──
// The Gamepad API has no events, so this polls, and only while a pad is there.
let padPrev = {}, padRepeat = 0;
function pollPad(t) {
  const pad = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(Boolean);
  if (pad) {
    const y = pad.axes[1] || 0;
    const up = pad.buttons[12]?.pressed || y < -0.5, down = pad.buttons[13]?.pressed || y > 0.5;
    const a = pad.buttons[0]?.pressed;
    const dir = up ? -1 : down ? 1 : 0;
    if (dir && (padPrev.dir !== dir || t > padRepeat)) {
      if ($('boot').hidden && help.hidden) select(sel + dir, { focus: true });
      padRepeat = t + (padPrev.dir === dir ? 140 : 380);
    }
    if (a && !padPrev.a) { if (!help.hidden) closeHelp(); else if ($('boot').hidden) run(); }
    padPrev = { dir, a };
  }
  requestAnimationFrame(pollPad);
}

// ── boot: once per tab, never in front of a deep link, skippable from frame one ──
function boot(deep) {
  return new Promise((done) => {
    if (calm || deep || store.sget('sharezBooted')) return done();
    store.sset('sharezBooted', '1');
    const el = $('boot'), out = $('boot-text');
    el.hidden = false;
    const lines = [
      'SHAREZ BIOS v1.0   (C) 2026',
      'CGA adapter, palette 1 ........ cyan / magenta / white',
      'Memory test: ',
      '',
      'C: SHAREZ  ' + GAMES.length + ' program(s)',
      'Starting SHAREZ.EXE ...',
    ];
    let line = 0, kb = 0, stopped = false;
    const finish = () => {
      if (stopped) return; stopped = true;
      el.hidden = true;
      removeEventListener('keydown', finish, true); removeEventListener('pointerdown', finish, true);
      done();
    };
    addEventListener('keydown', finish, true); addEventListener('pointerdown', finish, true);
    const step = () => {
      if (stopped) return;
      if (line === 2 && kb < 640) { kb = Math.min(640, kb + 64); out.textContent = lines.slice(0, 2).join('\n') + '\n' + lines[2] + kb + 'K'; return setTimeout(step, 30); }
      if (line === 2) { lines[2] += '640K OK'; }
      line++;
      out.textContent = lines.slice(0, line).join('\n');
      if (line < lines.length) setTimeout(step, line === 1 ? 160 : 140);
      else setTimeout(finish, 380);
    };
    step();
  });
}

// ── go ──
setTube(store.get('sharezTube') !== '0');
drawLogo();
tick(); setInterval(tick, 20000);
const hash = location.hash;                 // read BEFORE select() writes its own
window.__sharez = { get GAMES() { return GAMES; }, select: (i, o) => select(i, o), run: (i) => run(i), versions, setTube, ready: null };
window.__sharez.ready = (async () => {
  await loadDisk();
  markNew();
  renderList();
  const linked = GAMES.findIndex((g) => hash === `#${g.id}`);
  if (GAMES.length) select(Math.max(0, linked));
  await boot(linked >= 0);
  if (GAMES.length && matchMedia('(pointer: fine)').matches) items[sel].focus({ preventScroll: true });
})();
requestAnimationFrame(pollPad);
