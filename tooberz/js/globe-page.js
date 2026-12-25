// THE GLOBE'S PAGE: the words and buttons round the ball. Made when the map opens, taken away when it
// closes, its style with it. Every button is a data-act, so a tap goes the same way as everywhere (main.js).

const TUBE = '<svg viewBox="0 0 10 10" aria-hidden="true"><circle cx="5" cy="5" r="3.2" fill="none" stroke="currentColor" stroke-width="2.7"/></svg>';
// the three rivers that are no stop of the tour have a sign where the others have a number: two waves, two walls, a dam
const signed = s => `<svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.9" stroke-linecap="round" stroke-linejoin="round">${s}</svg>`;
const SIGN = { classic: signed('<path d="M2.5 8q3.7-5 7.5 0t7.5 0M2.5 14.5q3.7-5 7.5 0t7.5 0"/>'), canyon: signed('<path d="M1.5 4H7v4.5h1.5V17h-7zM18.5 4H13v4.5h-1.5V17h7z" fill="currentColor" stroke-width="1"/>'), 'dam-break': signed('<path d="M2 3h3.6v2.2h2.6V3h3.6v2.2h2.6V3H18v7.5H2z" fill="currentColor" stroke-width="1"/><path d="M5 14v3M10 14v3M15 14v3" stroke-width="2.6"/>') };
const ARROW = d => `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="${d}" fill="#ff5fa2" stroke="#23314f" stroke-width="4" stroke-linejoin="round"/></svg>`;
const BALL = '<svg class="out" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="28" fill="#17b3aa"/><g stroke="#23314f" stroke-width="2.5" stroke-linejoin="round"><path d="M34 9c9-4 22 3 24 14l-4 10c-7 5-11-2-15 2-5 3-9-4-12-5-6-6-1-17 7-21z" fill="#ff5fa2"/><path d="M12 33c7-5 17-3 19 3 3 5-3 8-4 14-1 7-6 6-8 1-3-6-9-10-7-18z" fill="#ff8a2e"/></g><path d="M14 21c2-5 5-8 9-10" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><circle cx="32" cy="32" r="28" fill="none" stroke="#23314f" stroke-width="4.5"/></svg>';
const LENS = '<svg class="in" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="28" fill="#ffd23f" stroke="#23314f" stroke-width="4.5"/><path d="M36 36l12 12" stroke="#23314f" stroke-width="8" stroke-linecap="round"/><circle cx="27" cy="27" r="12" fill="#fffdf6" stroke="#23314f" stroke-width="5"/><path d="M27 21v12M21 27h12" stroke="#23314f" stroke-width="4" stroke-linecap="round"/></svg>';

const CSS = `
#globe { position: fixed; inset: 0; z-index: 4; overflow: clip; touch-action: none; -webkit-tap-highlight-color: transparent; --l: env(safe-area-inset-left); --r: env(safe-area-inset-right); --b: env(safe-area-inset-bottom); --t: env(safe-area-inset-top); }
#globe button { font: inherit; color: var(--ink); cursor: pointer; padding: 0; touch-action: none; }
#globe button:focus-visible { outline: 4px solid #fff; outline-offset: 3px; }
#globe .inked { color: #fff; -webkit-text-stroke: var(--w, 9px) var(--ink); paint-order: stroke fill; letter-spacing: -.01em; line-height: .95; margin: 0; white-space: nowrap; }
#globe-title { position: absolute; left: calc(var(--l) + 172px); top: calc(var(--t) + 12px); transform: rotate(-2deg); font-size: clamp(26px, 3.1vw, 42px); --w: 8px; color: var(--sun) !important; }
#globe-top { position: absolute; right: calc(var(--r) + 14px); top: calc(var(--t) + 12px); display: flex; gap: 12px; }
#globe-world { width: 58px; height: 58px; border: 0; border-radius: 50%; background: none; filter: drop-shadow(0 4px 0 var(--ink)); }
#globe-world svg { display: block; width: 100%; height: 100%; } #globe-world .in { display: none; } #globe-world[aria-pressed=true] .in { display: block; } #globe-world[aria-pressed=true] .out { display: none; }
#globe #globe-back { padding: 0 14px 2px; min-width: 92px; height: 54px; border: 4px solid var(--ink); border-radius: 18px; background: var(--paper); box-shadow: 0 4px 0 var(--ink); font-size: 18px !important; }
#globe button:active { translate: 0 3px; }
#globe-flags { position: absolute; inset: 0; pointer-events: none; }
.gflag { transform-origin: 50% 22px; position: absolute; left: -60px; top: -22px; width: 120px; min-height: 44px; padding: 5px 0 0 !important; border: 0; background: none; opacity: 0; transition: opacity .2s; display: flex; flex-direction: column; align-items: center; gap: 1px; }
.gflag.on { opacity: 1; pointer-events: auto; }
.gflag i, #globe-dots i { font-style: normal; display: grid; place-items: center; border-radius: 50%; border: 3px solid var(--ink); background: var(--paper); color: var(--ink); line-height: 1; }
.gflag i { width: 34px; height: 34px; font-size: 18px; } .gflag svg, #globe-dots svg { width: 68%; height: 68%; }
.gflag.done i, #globe-dots .done i { background: var(--sun); } .gflag.here i, #globe-dots [aria-current=true] i { background: var(--pink); color: #fff; } .gflag.done.here i, #globe-dots .done[aria-current=true] i { box-shadow: 0 0 0 3.5px var(--sun); }
.gflag span { display: none; color: #fff; font-size: 17px; line-height: 1; white-space: nowrap; text-transform: uppercase; -webkit-text-stroke: 5px var(--ink); paint-order: stroke fill; letter-spacing: .01em; } .gflag br { display: none; }
#globe.wide .gflag span { display: block; } #globe.wide .gflag.here { z-index: 2; } #globe.wide .gflag.here i { width: 42px; height: 42px; font-size: 23px; margin-top: -8px; } #globe.wide .gflag.here span { color: var(--sun); }
#globe-strip { position: absolute; left: 0; right: 0; bottom: 0; padding: 0 calc(var(--r) + 16px) calc(var(--b) + 16px) calc(var(--l) + 16px); display: grid; grid-template-columns: 84px minmax(0, 1fr) 84px; align-items: center; gap: 10px 14px; pointer-events: none; }
#globe-strip::before { content: ""; position: absolute; inset: -60px 0 0; background: linear-gradient(transparent, rgba(16, 30, 62, .62) 56%, rgba(16, 30, 62, .82)); z-index: -1; transition: opacity .22s; }
#globe-strip button { pointer-events: auto; }
#globe .arrow { width: 84px; height: 84px; border-radius: 24px; border: 5px solid var(--ink); background: var(--paper); box-shadow: 0 6px 0 var(--ink); display: grid; place-items: center; grid-row: 1 / span 2; }
#globe .arrow svg { width: 46px; height: 46px; } #globe .arrow + #globe-mid + .arrow { grid-column: 3; }
#globe-mid { text-align: center; min-width: 0; grid-column: 2; grid-row: 1; transform-origin: 50% 100%; transition: opacity .22s, transform .28s cubic-bezier(.3, 1.6, .5, 1); }
#globe-name { font-size: clamp(32px, min(5.6vw, 9.4vh), 78px) !important; text-transform: uppercase; --w: 13px; }
#globe-brief { margin: 5px 0 0; font-size: clamp(16px, 1.7vw, 24px); line-height: 1.15; color: #fff; text-shadow: 0 2px 0 var(--ink), 0 0 6px var(--ink); text-wrap: balance; }
#globe-marks { margin: 5px 0 0; font-size: clamp(12px, 1.05vw, 15px); letter-spacing: .05em; color: #ffe48f; text-shadow: 0 1px 0 var(--ink), 0 0 6px var(--ink); }
#globe-marks span { white-space: nowrap; } #globe-marks span:not(:last-of-type)::after { content: ' ·'; }
#globe-row { grid-column: 2; grid-row: 2; display: flex; align-items: stretch; justify-content: center; gap: 14px; }
#globe-go { white-space: nowrap; background: var(--sun); min-height: 66px; padding: 2px 34px 6px !important; font-size: clamp(26px, 2.9vw, 40px) !important; border-radius: 20px; border: 5px solid var(--ink); box-shadow: 0 7px 0 var(--ink); }
#globe-times { display: flex; gap: 6px; }
#globe-times button { min-width: 98px; min-height: 48px; border: 3px solid var(--ink); border-radius: 14px; background: #e6f4ff; font-size: 12px; line-height: 1.1; } #globe-times b { display: block; font-size: 19px; font-variant-numeric: tabular-nums; }
#globe-times [aria-pressed=true] { background: var(--ink); color: #fff !important; box-shadow: 0 4px 0 var(--pink); } #globe-times [aria-pressed=true] b { color: var(--sun); }
#globe-dots { position: absolute; left: 0; right: 0; bottom: 100%; margin-bottom: 4px; display: flex; justify-content: center; }
#globe-dots button { width: 44px; height: 44px; border: 0; background: none; display: grid; place-items: center; pointer-events: auto; } #globe-dots .first { margin-left: 14px; } #globe-dots i { width: 27px; height: 27px; font-size: 15px; } #globe-dots [aria-current=true] i { width: 34px; height: 34px; font-size: 19px; }
#globe.moving #globe-mid { transform: scale(.62); opacity: .85; } #globe.wide:not(.moving) #globe-mid { transform: scale(.78); }
#globe.wide :is(#globe-brief, #globe-marks) { display: none; }
#globe.wide #globe-dots { visibility: hidden; }
#globe-cover { position: absolute; inset: 0; display: grid; place-content: center; justify-items: center; gap: 20px; background: linear-gradient(#1f78d8, #6fc3ee 52%, #d8f4f2 60%, #2fe0cf 61%, #0787a6); font-size: 26px; color: #fff; -webkit-text-stroke: 6px var(--ink); paint-order: stroke fill; }
#globe-cover svg { width: 180px; height: 180px; scale: .2; transition: scale .25s cubic-bezier(.3, 1.6, .5, 1); }
#globe.up #globe-cover { opacity: 0; visibility: hidden; transition: opacity .25s, visibility 0s .25s; }
#globe:not(.up) > :not(#globe-cover):not(#globe-top) { visibility: hidden; }
#globe-hop { position: absolute; left: 0; right: 0; bottom: calc(var(--b) + 26px); text-align: center; pointer-events: none; text-shadow: 0 0 14px rgba(16, 30, 62, .5); } #globe-hop small { display: block; font-size: clamp(16px, 1.9vw, 26px); color: var(--sun); -webkit-text-stroke: 6px var(--ink); paint-order: stroke fill; margin-bottom: 4px; } #globe-hop b { font-size: clamp(34px, 7.6vw, 92px); text-transform: uppercase; --w: 12px; white-space: normal !important; }
@media (max-width: 640px) {
  #globe-strip { grid-template-columns: 62px minmax(0, 1fr) 62px; gap: 10px 8px; padding: 0 12px calc(var(--b) + 16px); }
  #globe-mid { grid-column: 1 / -1; grid-row: 1; } #globe-name { font-size: clamp(28px, 9.6vw, 48px) !important; --w: 10px; } #globe-brief { font-size: 15.5px; } #globe-marks { font-size: 11.5px; letter-spacing: .03em; text-wrap: balance; } #globe-marks span:nth-of-type(n+6) { display: none; } #globe-marks span:nth-of-type(5)::after { content: none !important; } #globe.wide #globe-brief { display: block; }
  #globe .arrow { width: 62px; height: 62px; border-radius: 18px; border-width: 4px; grid-row: 3; } #globe .arrow svg { width: 34px; height: 34px; }
  #globe-row { display: contents; } #globe-go { grid-column: 2; grid-row: 3; min-height: 62px; padding: 0 6px 4px !important; font-size: 27px !important; border-width: 4px; } #globe-times { grid-column: 1 / -1; grid-row: 2; } #globe-times button { flex: 1; min-width: 0; font-size: 12px; } #globe-times b { font-size: 18px; }
  /* ten thumbs' worth do not go in one row: the three signs, and the seven stops of the tour under them */
  #globe-dots { display: grid; grid-template-columns: repeat(7, 48px); margin-bottom: 0; } #globe-dots button { width: 48px; } #globe-dots button:first-child { grid-column: 3; } #globe-dots .first { grid-column: 1; margin: 0; } #globe-title { left: calc(var(--l) + 156px); top: calc(var(--t) + 22px); font-size: 22px; --w: 6px; }
  #globe-top { gap: 7px; right: calc(var(--r) + 10px); } #globe-world { width: 50px; height: 50px; } #globe #globe-back { padding: 0 8px 2px; min-width: 60px; height: 48px; font-size: 15px !important; border-width: 3px; border-radius: 14px; } #globe-back small { display: none; }
  .gflag { left: -45px; width: 90px; gap: 0; top: -14px; transform-origin: 50% 14px; } .gflag i { width: 27px; height: 27px; font-size: 15px; border-width: 2.5px; } .gflag span { font-size: 12.5px; line-height: .95; text-align: center; white-space: normal; -webkit-text-stroke-width: 4px; } .gflag br { display: inline; } .gflag.on { pointer-events: none; } .gflag.on :is(i, span) { pointer-events: auto; } #globe.wide .gflag.here i { width: 32px; height: 32px; font-size: 18px; margin-top: -5px; }
}
#globe-back small { font-size: 11px; opacity: .7; }
@media (max-width: 640px) and (max-height: 799px) { #globe-marks { display: none; } }
@media (max-width: 399px) { #globe-dots { display: none; } }
/* a low window: the name on the ball does the work of the big one, which would stand on the lowest places */
@media (max-height: 720px) and (min-width: 641px) { #globe.wide #globe-mid { display: none; } #globe.wide .gflag.here span { font-size: 23px; } }
@media (max-height: 520px) and (min-width: 641px) {
  .gflag br { display: inline; } .gflag span { text-align: center; line-height: .95; } #globe.wide .gflag.here span { font-size: 18px; }
  #globe-strip { gap: 6px 12px; padding-bottom: calc(var(--b) + 8px); grid-template-columns: 62px minmax(0, 1fr) 62px; } #globe .arrow { width: 62px; height: 62px; border-width: 4px; border-radius: 18px; }
  #globe-brief { font-size: 14px; margin-top: 3px; } #globe-marks { display: none; } #globe-go { min-height: 48px; font-size: 21px !important; padding: 0 18px 3px !important; border-width: 4px; border-radius: 15px; } #globe-times button { min-height: 44px; min-width: 88px; font-size: 11px; } #globe-times b { font-size: 16px; } #globe-dots { display: none; } #globe-top { top: calc(var(--t) + 8px); }
}
@media (prefers-reduced-motion: reduce) { #globe *, #globe *::before { transition: none !important; } }`;

/** stops: { name, no, brief, marks } in the ball's own order. hop: only the way from one place to the next */
export function makePage({ stops, waters, hop }) {
  const root = document.createElement('section'), style = document.createElement('style'), q = s => root.querySelector(s);
  style.textContent = CSS; root.id = 'globe'; root.setAttribute('aria-label', hop ? 'On the way to the next river' : 'The map: pick a river');
  const num = s => s.no ? String(s.no) : SIGN[s.id] || TUBE;
  root.innerHTML = '<div id="globe-cover" role="status">' + BALL + '<span>Blowing up the ball</span></div>' + (hop ? `<p id="globe-hop"><small>${hop.small}</small><b class="inked">${hop.big}</b></p>` : `
<h1 id="globe-title" class="inked">THE MAP</h1>
<div id="globe-flags" role="group" aria-label="Every river on the ball">${stops.map((s, i) => `<button type="button" class="gflag" data-act="g:${i}" aria-label="${s.name}" tabindex="-1"><i>${num(s)}</i><span>${s.name.replace(/ (?=\S+$)/, ' <br>')}</span></button>`).join('')}</div>
<div id="globe-top"><button type="button" id="globe-world" data-act="g:world" aria-label="See the whole ball" aria-pressed="false">${BALL + LENS}</button><button type="button" id="globe-back" data-act="g:back">Back <small>ESC / B</small></button></div>
<nav id="globe-strip" aria-label="Rivers">
  <button type="button" class="arrow" data-act="g:less" aria-label="The river before">${ARROW('M27 6 11 20l16 14z')}</button>
  <div id="globe-mid"><h2 id="globe-name" class="inked" aria-live="polite"></h2><p id="globe-brief"></p><p id="globe-marks"></p></div>
  <button type="button" class="arrow" data-act="g:more" aria-label="The next river">${ARROW('M13 6l16 14-16 14z')}</button>
  <div id="globe-row"><button type="button" id="globe-go" data-act="g:go">THIS ONE</button><div id="globe-times" role="group" aria-label="Water, and your best time on it">${waters.map(w => `<button type="button" data-act="g:w-${w.id}">${w.name}<b></b></button>`).join('')}</div></div>
  <div id="globe-dots">${stops.map((s, i) => `<button type="button" data-act="g:${i}" aria-label="${s.name}"${s.no === 1 ? ' class="first"' : ''}><i>${num(s)}</i></button>`).join('')}</div>
</nav>`);
  document.head.append(style); document.body.append(root);
  const flags = [...root.querySelectorAll('.gflag')], dots = [...root.querySelectorAll('#globe-dots button')], times = [...root.querySelectorAll('#globe-times button')], cls = root.classList;
  const page = {
    root,
    /** 0..1: how blown up the ball is */
    air(k) { q('#globe-cover svg').style.scale = .2 + .8 * k; },
    up() { cls.add('up'); },
    /** the place you are at, and the best times there: one for each water, '' for none */
    stop(i, best, on) {
      if (hop) return; const s = stops[i];
      q('#globe-name').textContent = s.name; q('#globe-brief').textContent = s.brief; q('#globe-marks').replaceChildren(...s.marks.flatMap(m => { const e = document.createElement('span'); e.textContent = m; return [e, ' ']; })); page.fit();
      times.forEach((b, k) => { b.lastChild.textContent = best[k] || '–'; b.setAttribute('aria-pressed', k === on); b.setAttribute('aria-label', `${waters[k].name}: ${best[k] ? 'your best is ' + best[k] : 'no time yet'}`); });
      dots.forEach((d, k) => d.setAttribute('aria-current', k === i)); flags.forEach((f, k) => f.classList.toggle('here', k === i));
    },
    /** which places you have a time on */
    raced(list) { list.forEach((on, i) => { flags[i]?.classList.toggle('done', on); dots[i]?.classList.toggle('done', on); }); },
    // a long name on a narrow glass
    fit() { const e = q('#globe-name'); if (!e?.clientWidth) return; e.style.removeProperty('font-size'); const r = document.createRange(); r.selectNodeContents(e); const w = r.getBoundingClientRect().width / (e.getBoundingClientRect().width / e.offsetWidth || 1), room = e.clientWidth - 14; if (w > room) e.style.setProperty('font-size', parseFloat(getComputedStyle(e).fontSize) * room / w + 'px', 'important'); },
    /** once a picture: the numbers on the places */
    place(spots, wide, moving) {
      if (hop) return; if (cls.contains('wide') !== wide) { cls.toggle('wide', wide); q('#globe-world').setAttribute('aria-pressed', wide); q('#globe-world').setAttribute('aria-label', wide ? 'Go in to this river' : 'See the whole ball'); page.fit(); } cls.toggle('moving', moving);
      spots.forEach((s, i) => { const f = flags[i]; if (f.on !== s.on) f.classList.toggle('on', f.on = s.on); if (s.on) f.style.transform = `translate(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px) scale(${s.k.toFixed(3)})`; });
    },
    close() { root.remove(); style.remove(); },
  };
  return page;
}
