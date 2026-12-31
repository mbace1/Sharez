// THE MENUS' PAGE: everything you can read or press between the title and the race. One section that says
// which step it is at; front.js decides what is on it, the ball (globe-scene.js) is behind it all, and
// front.css has the look. Every button is a data-act, so a tap goes the same way as everywhere (main.js).
import { METALS } from './medals.js?v=58';
import { logo, ring, INK } from './logo.js?v=58';
import { portrait } from './portrait.js?v=58';
import { BADGES, count, have } from './badges.js?v=58';
import { COLORS, CREW } from './palette.js?v=58';

const icon = (s, x = '') => `<svg viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" ${x}>${s}</svg>`;
const BALL = icon('<circle cx="32" cy="32" r="27" fill="#17b3aa"/><path d="M34 10c9-4 21 3 23 14l-4 9c-7 5-11-2-15 2-5 3-9-4-12-5-6-6-1-16 8-20z" fill="#ff5fa2" stroke-width="3"/><path d="M9 34c7-5 19-3 21 3 3 5-3 8-4 13-1 6-6 5-8 1-3-6-10-9-9-17z" fill="#ff8a2e" stroke-width="3"/><path d="M14 21c2-5 5-8 9-10" stroke="#fff"/><circle cx="32" cy="32" r="27"/>');
const LENS = icon('<path d="M38 38l15 15" stroke-width="13"/><path d="M39 39l13 13" stroke="#ff5fa2" stroke-width="6"/><circle cx="26" cy="26" r="17" fill="#e6feff"/><path d="M26 19v14M19 26h14"/>');
const ICONS = {
  classic: icon('<path d="M14 8v49"/><path d="M14 11q11-6 21 0t21 0v24q-10 6-21 0t-21 0z" fill="#fff"/><path d="M14 11q5-3 10.5-3v12.5Q19 20.5 14 23zM35 11q-5-3-10.5-3v12.5Q30 20.5 35 23zM45.5 14q6 0 10.5-3v12q-5 3-10.5 2.5z" fill="' + INK + '" stroke="none"/><path d="M14 11q11-6 21 0t21 0v24q-10 6-21 0t-21 0z"/>'),
  tour: BALL,
  last: icon('<path d="M10 46L6 18l14 11L32 9l12 20 14-11-4 28z" fill="#ffd23f"/><path d="M10 55q5.5-6 11 0t11 0 11 0 11 0" stroke="#fff" stroke-width="10"/><path d="M10 55q5.5-6 11 0t11 0 11 0 11 0"/>'),
  daily: icon('<circle cx="32" cy="36" r="21" fill="#fff"/><path d="M32 23v13l8 6M26 7h12M32 7v8"/>'),
  cup: icon('<path d="M18 9h28v15a14 14 0 0 1-28 0zM18 14H8q0 14 12 15M46 14h10q0 14-12 15M32 38v10M21 55q0-7 11-7t11 7z" fill="#ffd23f"/>'),
  options: icon('<path d="M10 18h44M10 32h44M10 46h44"/><circle cx="24" cy="18" r="7" fill="#ffd23f"/><circle cx="42" cy="32" r="7" fill="#ff5fa2"/><circle cx="20" cy="46" r="7" fill="#35b6ff"/>'),
  help: icon('<circle cx="32" cy="32" r="26" fill="#fff"/><path d="M24 25q1-9 9-9t8 8q0 5-6 8-3 2-3 6M32 47v.2" stroke-width="6"/>'),
};
const ARROW = d => icon(`<path d="${d}" fill="#ff5fa2" stroke-width="6"/>`, 'class="arr"');
const LEFT = ARROW('M42 10 18 32l24 22z'), RIGHT = ARROW('M22 10l24 22-24 22z');
const CUP = icon('<path d="M18 9h28v15a14 14 0 0 1-28 0zM18 14H8q0 14 12 15M46 14h10q0 14-12 15M32 38v10M21 55q0-7 11-7t11 7z" fill="#ffd23f"/>');
const TUBE = (() => { const r = ring(37, 32, '#ff4f9a', '#fff8ec', 4, .4); return `<svg viewBox="-60 -60 120 120" aria-hidden="true">${r.back(12)}${r.front}</svg>`; })();
// the three rivers that are no stop of the tour have a sign where the others have a number: two waves, two walls, a dam
const signed = s => `<svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.9" stroke-linecap="round" stroke-linejoin="round">${s}</svg>`;
const SIGN = { classic: signed('<path d="M2.5 8q3.7-5 7.5 0t7.5 0M2.5 14.5q3.7-5 7.5 0t7.5 0"/>'), canyon: signed('<path d="M1.5 4H7v4.5h1.5V17h-7zM18.5 4H13v4.5h-1.5V17h7z" fill="currentColor" stroke-width="1"/>'), 'dam-break': signed('<path d="M2 3h3.6v2.2h2.600V3h3.600v2.200h2.600V3H18v7.5H2z" fill="currentColor" stroke-width="1"/><path d="M5 14v3M10 14v3M15 14v3" stroke-width="2.6"/>') };
const drops = n => `<span class="drops" aria-hidden="true">${[0, 1, 2].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>`;

export const GAMES = [
  { id: 'classic', name: 'Race', say: 'First one home wins.', c: '#ff5fa2' },
  { id: 'tour', name: 'World Tour', say: 'Eight rivers, one winner.', c: '#19c3b5' },
  { id: 'last', name: 'Last One Afloat', say: 'Last to an arch is out.', c: '#ff8a2e' },
  { id: 'daily', name: 'Daily Rush', say: 'You against the clock.', c: '#35a6ff' },
  { id: 'cup', name: 'Float Night', say: 'Five rounds, five twists.', c: '#8f6bff' },
  { id: 'options', name: 'Options', c: '#fffdf6' }, { id: 'help', name: 'How to play', c: '#fffdf6' },
];

/** rivers: { id, name, no, brief, marks } in the order the arrows go · waters: { id, name } */
export function makePage({ rivers, waters }) {
  const root = document.createElement('section'), q = s => root.querySelector(s), all = s => [...root.querySelectorAll(s)], num = s => s.no ? String(s.no) : SIGN[s.id];
  root.id = 'front'; root.dataset.step = 'title'; root.className = 'flat'; root.setAttribute('aria-label', 'Tooberz');
  const game = (g, i) => `<button type="button" class="puff g-${g.id}" data-act="f:g-${g.id}" data-i="${i}" style="--c:${g.c}"><span class="ic">${ICONS[g.id]}</span><span class="tx"><b>${g.name}</b>${g.say ? `<small>${g.say}</small>` : ''}</span></button>`;
  root.innerHTML = `
<button type="button" id="f-any" data-act="f:on" aria-label="Play"></button>
<h1 id="f-logo">${logo()}</h1>
<p id="f-press"><span class="k">Press anything</span><span class="t">Tap to play</span></p>
<h2 id="f-head" class="inked" aria-live="polite"></h2>
<button type="button" id="f-learn" class="puff" data-act="f:learn"><b>New here?</b><span>Play the one minute first float</span><i>L / X</i></button>
<nav id="f-games" aria-label="What to play">${GAMES.slice(0, 3).map(game).join('')}<div class="pair">${GAMES.slice(3, 5).map((g, i) => game(g, i + 3)).join('')}</div><div class="pair slim">${GAMES.slice(5).map((g, i) => game(g, i + 5)).join('')}</div><i id="f-tube">${TUBE}</i></nav>
<div id="f-heads" role="group" aria-label="Who to be">${CREW.map((c, i) => `<button type="button" class="head" data-act="f:c-${i}" aria-label="${c.name}" style="--c:${COLORS[i]}" tabindex="-1"><span class="pic">${portrait(i)}</span><span class="chip" hidden></span><span class="nm">${c.name}</span></button>`).join('')}</div>
<div id="f-seats"></div>
<div id="f-cpu" role="group" aria-label="Computer riders"><span>CPU riders</span><button type="button" class="puff" data-act="f:less" aria-label="One less">−</button><b aria-live="polite"></b><button type="button" class="puff" data-act="f:more" aria-label="One more">+</button></div>
<button type="button" id="f-ring" class="puff" data-act="f:tube"><i></i><span><b></b><small></small></span></button>
<div id="f-flags" role="group" aria-label="Every river on the ball">${rivers.map((s, i) => `<button type="button" class="gflag" data-act="f:r-${i}" aria-label="${s.name}" tabindex="-1"><i>${num(s)}</i><span>${s.name.replace(/ (?=\S+$)/, ' <br>')}</span></button>`).join('')}</div>
<div id="f-river"><button type="button" class="puff arrow" data-act="f:prev" aria-label="The river before">${LEFT}</button><div class="mid"><h2 id="f-name" class="inked" aria-live="polite"></h2><p id="f-brief"></p><p id="f-marks"></p></div><button type="button" class="puff arrow" data-act="f:next" aria-label="The next river">${RIGHT}</button></div>
<div id="f-dots">${rivers.map((s, i) => `<button type="button" data-act="f:r-${i}" aria-label="${s.name}"${s.no === 1 ? ' class="first"' : ''}><i>${num(s)}</i><span>${s.name}</span></button>`).join('')}</div>
<div id="f-water" role="group" aria-label="How fast the water runs, and your best time on it">${waters.map((w, i) => `<button type="button" class="puff" data-act="f:w-${w.id}">${drops(i)}<span>${w.name}</span><em class="medal" hidden></em><b></b></button>`).join('')}</div>
<button type="button" id="f-go" class="puff" data-act="f:go"></button>
<div id="f-top"><button type="button" id="f-badges" class="puff" data-act="f:badges" aria-label="Your badges">${CUP}<span></span></button><button type="button" id="f-world" class="puff" data-act="f:world" aria-label="See the whole ball" aria-pressed="false">${BALL}${LENS}</button><button type="button" id="f-back" class="puff" data-act="f:back"><span class="ic">${LEFT}</span>Back</button></div>
<p id="f-keys" aria-hidden="true"></p>
<div id="f-help" role="dialog" aria-label="How to play"><div class="card"><h2>How to play</h2>
<dl><dt>Paddle</dt><dd><span class="k"><b>WASD</b> or <b>ARROWS</b>, or a stick.</span><span class="t">Drag anywhere on the left side of the screen.</span></dd>
<dt>Hands</dt><dd><span class="k"><b>SPACE</b> / <b>ENTER</b> / <b>RT</b>. </span><span class="t">The big <b>HANDS</b> button. </span><b>Hold</b> it to grab somebody. Pull away, let go at <b>TIPPY!</b> <b>Tap</b> it to use what you hold.</dd>
<dt>Hop</dt><dd><span class="k"><b>Q</b> / <b>.</b> / <b>A</b>. </span>Out of a grip, onto a deck. On a wave it is a <b>TRICK</b>.</dd>
<dt>Overboard?</dt><dd>Swim to any tube. Hold <b>HANDS</b>.</dd></dl>
<p class="old">On Original River and Dam Break, <b>USE</b> is for things and <b>GRAB</b> <span class="k">(<b>E</b> / <b>/</b> / <b>LT</b>) </span>is for people.</p><div class="two"><button type="button" class="puff" data-act="f:learn" style="--c:#ff5fa2">Try it</button><button type="button" class="puff" data-act="f:back" style="--c:#ffd23f">Got it</button></div></div></div>
<div id="f-album" role="dialog" aria-label="Badges"><div class="card"><h2>Badges</h2><ul></ul><button type="button" class="puff" data-act="f:back" style="--c:#ffd23f">Back</button></div></div>
<p id="graphics-mode" hidden>COMPATIBLE 3D</p>`;
  document.body.append(root);
  const games = all('#f-games .puff'), heads = all('.head'), flags = all('.gflag'), dots = all('#f-dots button'), speeds = all('#f-water button'), cls = root.classList, set = (e, t) => { if (e.textContent !== t) e.textContent = t; };
  let seatHtml = '';
  const page = {
    root,
    step(name) { root.dataset.step = name; if (name === 'game') set(q('#f-badges span'), `${count()}/${BADGES.length}`); },
    /** which card is up at the help step: how to play, or the album of badges */
    card(album) {
      root.dataset.card = album ? 'album' : 'help'; if (!album) return;
      set(q('#f-album h2'), `Badges ${count()} of ${BADGES.length}`); q('#f-album ul').innerHTML = BADGES.map(b => `<li class="${have(b.id) ? 'have' : ''}">${b.art}<p><b>${b.name}</b><span>${b.say}</span></p>${have(b.id) ? '<i>Got it</i>' : ''}</li>`).join('');
    },
    /** is there a ball to stand in front of. Without one there is a list of rivers and a row of faces */
    flat(on) { cls.toggle('flat', on); },
    fresh(on) { cls.toggle('fresh', on); },
    head(text) { set(q('#f-head'), text); },
    tally(text) { q('#f-water').dataset.tally = text; },
    keys(html) { const e = q('#f-keys'); if (e.dataset.h !== html) { e.dataset.h = html; e.innerHTML = html; } },
    game(sel) { games.forEach((b, i) => b.classList.toggle('sel', i === sel)); const b = games[sel], t = q('#f-tube'), n = q('#f-games').getBoundingClientRect(), r = b.getBoundingClientRect(); t.style.transform = `translate(${(r.left - n.left).toFixed(1)}px, ${(r.top - n.top + r.height / 2).toFixed(1)}px)`; },
    /** seats: [{ crew, ready, label, keys }] · open: how many more can sit down · bots: a number, or null where there is no choice */
    who({ seats, open, join, bots, go }) {
      const html = seats.map((s, i) => `<div class="seat in${s.ready ? ' ready' : ''}" style="--c:${COLORS[s.crew]}"><span class="pic">${portrait(s.crew, { bust: true })}</span><b>P${i + 1}</b><strong>${CREW[s.crew].name}</strong><small>${s.ready ? 'Ready!' : s.keys}</small></div>`).join('') + (open > 0 ? `<div class="seat open"><b>P${seats.length + 1}</b><small>${join}</small></div>` : '');
      if (html !== seatHtml) q('#f-seats').innerHTML = seatHtml = html;
      heads.forEach((h, c) => { const i = seats.findIndex(s => s.crew === c), chip = h.children[1]; h.classList.toggle('on', i >= 0); h.classList.toggle('ready', !!seats[i]?.ready); chip.hidden = i < 0; if (i >= 0) set(chip, seats[i].ready ? 'P' + (i + 1) + ' ✓' : 'P' + (i + 1)); h.setAttribute('aria-pressed', i >= 0); });
      q('#f-cpu').hidden = bots === null; if (bots !== null) set(q('#f-cpu b'), String(bots)); page.go(go);
    },
    go(text) { set(q('#f-go'), text); },
    /** the tube you have on: a picture, its name, and how many medals off the next one is */
    tube(t) { const e = q('#f-ring'); e.hidden = !t; if (!t) return; const { name, svg, hint, many } = t, i = e.firstChild; if (i.dataset.h !== name + svg) { i.dataset.h = name + svg; i.innerHTML = svg; } set(e.querySelector('b'), name + ' tube'); set(e.querySelector('small'), hint); e.classList.toggle('one', !many); e.setAttribute('aria-label', `Your tube: ${name}. ${many ? 'Change it. ' : ''}${hint}`); },
    /** pick: is there a river to choose · i: where the ball is · best: a time for each water, '' for none, null for no waters at all */
    where({ pick, i, route, name, brief, marks, best, water, go, raced, medals = [], here = [] }) {
      cls.toggle('pick', pick); set(q('#f-name'), name); set(q('#f-brief'), brief); page.go(go); q('#f-water').hidden = !best;
      q('#f-marks').replaceChildren(...marks.flatMap(m => { const e = document.createElement('span'); e.textContent = m; return [e, ' ']; }));
      if (best) speeds.forEach((b, k) => { set(b.lastChild, best[k] || (pick ? '–' : '')); b.setAttribute('aria-pressed', k === water); const m = here[k] || 0, e = b.querySelector('.medal'); e.hidden = !m; e.dataset.m = m; b.setAttribute('aria-label', `${waters[k].name}: ${m ? METALS[m] + ' medal, ' : ''}${best[k] ? 'your best is ' + best[k] : 'no time yet'}`); });
      // on a tour the numbers are the order you go in, which is a new one every time
      rivers.forEach((s, k) => { const n = route && s.no ? String(route.indexOf(s.id) + 1) : num(s); for (const e of [flags[k], dots[k]]) if (s.no) set(e.firstChild, n); });
      dots.forEach((d, k) => { d.setAttribute('aria-current', pick && k === i); d.classList.toggle('done', raced[k]); d.dataset.m = medals[k] || 0; }); flags.forEach((f, k) => { f.classList.toggle('here', pick && k === i); f.classList.toggle('done', raced[k]); f.dataset.m = medals[k] || 0; });
      page.fit();
    },
    // a long name on a narrow glass
    fit() { const e = q('#f-name'); if (!e.clientWidth) return; e.style.removeProperty('font-size'); const r = document.createRange(); r.selectNodeContents(e); const w = r.getBoundingClientRect().width / (e.getBoundingClientRect().width / e.offsetWidth || 1), room = e.clientWidth - 10; if (w > room) e.style.fontSize = parseFloat(getComputedStyle(e).fontSize) * room / w + 'px'; },
    /** once a picture: whatever stands on something in it. order: which of the ball's places each river is */
    place(g, order, wide) {
      const step = root.dataset.step;
      if (cls.contains('wide') !== wide) { cls.toggle('wide', wide); q('#f-world').setAttribute('aria-pressed', wide); q('#f-world').setAttribute('aria-label', wide ? 'Go in to this river' : 'See the whole ball'); page.fit(); }
      cls.toggle('moving', !!g.state.moving && g.state.t > 0 && g.state.t < 1);
      flags.forEach((f, i) => { const s = g.spots[order[i]], on = s.on && step === 'where'; if (f.on !== on) f.classList.toggle('on', f.on = on); if (on) f.style.transform = `translate(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px) scale(${s.k.toFixed(3)})`; });
      heads.forEach((h, i) => { const s = g.heads[i], on = s.on && step === 'who'; if (h.on !== on) h.classList.toggle('here', h.on = on); if (on) { h.style.transform = `translate(${(s.x - s.w / 2).toFixed(1)}px, ${s.y.toFixed(1)}px)`; h.style.width = s.w.toFixed(1) + 'px'; } });
    },
    close() { root.remove(); },
  };
  return page;
}
