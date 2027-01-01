// The page: hands in, words out. The rules are run.js, the picture is view.js;
// this file stands between them and a person.
import { createInput } from '../../lib/input.js';
import { rumble } from '../../lib/rumble.js';
import { touch, goFull, keepAwake, buzz, createPacer } from '../../lib/phone.js';
import { Run } from './run.js?v=2';
import { CHARMS, DEALS, RARITY, ROUNDS, SYMBOLS, TICKETS, VAULTS } from './data.js?v=2';
import { View } from './view.js?v=2';
import { Kit, Conductor } from './sound.js?v=2';
import * as A from './art.js?v=2';

const $ = id => document.getElementById(id), q = new URLSearchParams(location.search), fmt = n => Math.round(n).toLocaleString('en-US'), short = n => (n < 1e5 ? fmt(n) : n < 1e6 ? `${(n / 1e3).toFixed(0)}K` : `${(n / 1e6).toFixed(n < 1e7 ? 2 : 1)}M`);
// v1 was called Coin Slayer: a run, a best score or a setting saved under that name moves over once
try { for (const k of Object.keys(localStorage)) if (k.startsWith('coinslayer.')) { const n = 'ball' + k.slice(4); if (localStorage.getItem(n) === null) localStorage.setItem(n, localStorage.getItem(k)); localStorage.removeItem(k); } } catch { /* private mode */ }
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('ballslayer.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('ballslayer.' + k, JSON.stringify(v)); } catch { /* private mode */ } } };
const calm = matchMedia('(prefers-reduced-motion: reduce)'), view = new View($('gl'), { low: q.get('q') === 'low' });
let run, at = 'title', slow = 1, slowT = 0, bumps = 0, shownPot = 0, later = [], muted = store.get('muted', false), paused = false;
const seed = () => (q.has('seed') ? +q.get('seed') : (Date.now() ^ (Math.random() * 1e9)) >>> 0);
view.calm = calm.matches; calm.addEventListener?.('change', () => { view.calm = calm.matches; });

// ── sound: made on the first touch ──
let kit = null, band = null;
function wake() { if (kit) { if (kit.ctx.state === 'suspended') kit.ctx.resume(); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; try { kit = new Kit(new AC()); band = new Conductor(kit); if (muted) kit.master.gain.value = 0; } catch { kit = null; } }
for (const e of ['pointerdown', 'keydown', 'touchend']) addEventListener(e, wake, { passive: true });
// in the hands: the flippers are coils, the nails are pins, the skull is heavy. The same names as the sounds
const FEEL = {
  fire: p => ['thud', .6 + (p || 0) * .8], load: () => ['tick', .8], flip: () => [[[0, .3, .6, 24, 'flat'], [24, .22, .1, 60, 'hit']]], shot: v => ['tap', (v || 60) / 110], nail: (x, v) => ['tick', (v || 10) / 40], knock: (x, v) => ['tick', (v || 20) / 45],
  bumper: () => ['hit', .8], sling: () => ['clash', .7], target: () => ['click', 1.1], lane: () => ['coin', .7], teeth: () => ['hit', 1.1], crown: () => ['swish'], over: () => ['rise', .8], spit: () => ['thud'], eaten: () => ['heavy', .7], spin: () => ['rattle', .5], stop: () => ['thud', .9],
  reach: () => ['rise', .7], match: () => ['heavy', 1.1], mult: () => ['good', 1.1], jaws: on => [on ? 'heavy' : 'thud'], jackpot: () => ['win', 1.3], curse: () => ['lose', .8], coin: () => ['tick', .5], drain: () => ['soft'], back: () => ['good', .7], buy: () => ['coin'], sell: () => ['tap'], no: () => ['soft'], pick: () => ['tick', .7],
  phone: () => ['rattle', .7], clunk: () => ['thud'], door: () => ['rails'], floor: () => ['heavy', 1.2],
};
const play = (n, ...a) => { const f = FEEL[n]?.(...a); if (f) rumble.play(...f); if (kit && !muted && kit.ctx.state === 'running') kit.play(n, kit.ctx.currentTime + 0.002, ...a); };
function mute(on = !muted) { muted = on; store.set('muted', on); if (kit) kit.master.gain.setTargetAtTime(on ? 0 : 0.72, kit.ctx.currentTime, 0.03); }
const after = (s, f) => later.push({ s, f });

// ── words ──
const popEls = Array.from({ length: 26 }, () => $('pops').appendChild(document.createElement('span'))); let popN = 0, popT = 0;
function pop(x, y, text, cls = '') { const e = popEls[popN = (popN + 1) % popEls.length], [px, py] = view.at(x, y); e.className = ''; e.textContent = text; e.style.transform = `translate(${px.toFixed(0)}px, ${py.toFixed(0)}px) translate(-50%, -50%)`; void e.offsetWidth; e.className = `go ${cls}`; }
let sayT = 0;
function say(big, small = '', cls = '', d = 1.3) { const now = performance.now(); if (now < sayT && d < 2) return; sayT = d >= 2 ? now + d * 900 : 0; const e = $('say'); e.className = ''; e.innerHTML = `${big}${small ? `<small>${small}</small>` : ''}`; e.style.setProperty('--d', `${d}s`); void e.offsetWidth; e.className = `go ${cls}`; }
const told = new Set(store.get('told', [])); let tipT = 0;
const TIPS = {
  fire: () => (touch ? 'Hold <b>FIRE</b>, let go to shoot. Soft or hard changes where it lands.' : `Hold <b>${input.device === 'pad' ? input.glyph('a') : 'SPACE'}</b>, let go to shoot. Soft or hard changes where it lands.`),
  flip: () => (touch ? 'Tap the <b>left</b> or <b>right</b> of the glass to flip.' : input.device === 'pad' ? `<b>${input.glyph('lb')}</b> and <b>${input.glyph('rb')}</b> are the flippers.` : '<b>←</b> and <b>→</b> are the flippers.'),
  more: () => 'Don’t wait. Several balls at once pay more.',
  crown: () => 'A ball in the <b>crown</b> spins the eyes. Three alike does something.',
  teeth: () => 'Knock on the <b>teeth</b> four times for another spin.',
  jaws: () => 'The jaws are open. <b>Shoot balls into the mouth.</b>',
};
function tip(id, s = 5) { if (told.has(id) || at !== 'play' || tipT > 0.6) return; told.add(id); store.set('told', [...told]); $('tip').innerHTML = TIPS[id](); $('tip').hidden = false; tipT = s; }

// ── what the room does about it ──
function hear(e) {
  switch (e.t) {
    case 'fire': play('fire', e.p); view.kick(0.12); buzz(12); if (run.fired === 1) after(1.1, () => tip('flip')); if (run.fired === 2) after(3, () => tip('more')); break;
    case 'flip': play('flip', e.side); break;
    case 'shot': play('shot', e.v); buzz(8); break;
    case 'nail': { play('nail', e.x, e.v); const i = view.L.pins.findIndex(p => p.x === e.x && p.y === e.y); if (i >= 0) view.nailHot[i] = 1; break; }
    case 'click': play('click', e.x, e.v); break; case 'knock': play('knock', e.x, e.v); break;
    case 'bumper': { const b = view.bumpers[e.id]; b.hot = 1; play('bumper', e.id, bumps++); view.ring(b.g.position.x, b.g.position.y, b.hue ? view.a : view.b, 5); view.hit.position.set(e.x, e.y, 7); view.hit.color.copy(b.hue ? view.a : view.b); view.hit.intensity = 1500; view.kick(0.1); buzz(6); break; }
    case 'sling': view.slings[e.id].lit = 1; play('sling', e.id); view.kick(0.06); break;
    case 'target': play('target', view.L && run.table.L.targets.filter(t => !t.up).length); view.ring(e.x, e.y, '#ffc52e', 3); break;
    case 'lane': play('lane', run.lit.filter(Boolean).length); break;
    case 'teeth': play('teeth', run.knock); view.kick(0.16); view.ring(e.x, 48.6, '#ff3b30', 3); if (run.knock === 1) tip('teeth'); break;
    case 'over': play('over'); pop(2, 92, 'OVER THE TOP', 'gold'); break;
    case 'crown': play('crown'); view.ring(0, 76, '#ffc52e', 4); tip('crown'); break;
    case 'eaten': play('eaten', run.hits.eaten % 7 | 0); view.kick(0.22); view.burst(0, 50, 7, 0.7); buzz(14); break;
    case 'spit': play('spit'); break; case 'drop': play('load'); break;
    case 'drain': play('drain'); break; case 'back': play('back'); pop(e.x, 6, 'COMES BACK', 'gold'); break; case 'twin': pop(e.x, e.y, 'TWINS', 'gold'); play('back'); break;
    case 'pay': { const now = performance.now(), big = e.v >= 60 * Math.max(1, run.d * 3) || e.v >= run.debt * 0.06; if (big || now - popT > 70) { popT = now; pop(e.x + (Math.random() - 0.5) * 3, e.y, `+${short(e.v)}`, big ? 'big' : e.gold ? 'gold' : ''); } if (big) view.burst(e.x, e.y, Math.min(16, 4 + e.v / run.debt * 80)); $('score').classList.add('hit'); break; }
    case 'spin': play('spin'); break;
    case 'stop': play('stop', e.i); view.eyes[e.i].hot = 1; view.kick(0.07); if (e.reach) { play('reach'); view.kick(0.2); } if (e.f === 'skull' && run.rule?.id === 'hungry') pop(0, 64, 'BITE'); break;
    case 'match': won(e.s); break;
    case 'mult': { const m = $('mult'); m.className = ''; void m.offsetWidth; m.className = 'up'; play('mult', e.mult); if (e.why === 'lanes') say(`×${e.mult}`, 'three lanes lit', 'cool', 0.9); view.flash = Math.max(view.flash, 0.4); break; }
    case 'jaws': play('jaws', e.on); view.kick(e.on ? 0.5 : 0.35); if (e.on) tip('jaws'); break;
    case 'slayer': say('SLAYER!', 'the jaws are open', '', 1.2); view.burst(0, 44, 30); play('match'); buzz([20, 30, 40]); break;
    case 'jackpot': slow = 0.3; slowT = 0.55; say('JACKPOT', `MULT +2 · 12 balls · everything pays double`, '', 2.2); play('jackpot'); view.fountain(COINFALL()); view.kick(1.1); view.flash = 1; buzz([60, 40, 60, 40, 260]); break;
    case 'lose': if (e.v > run.pot * 0.1) { say(`−${short(e.v)}`, 'the skull keeps it', 'bad', 1.5); view.kick(0.9); } break;
    case 'echo': pop(0, 66, 'ECHO', 'gold'); break;
    case 'tally': at = 'wait'; $('tip').hidden = true; after(0.7, tally); break;
    case 'lean': say('THE TABLE LEANS', 'steeper every second', 'bad', 1.6); play('floor'); view.kick(0.4); break;
  }
}
const COINFALL = () => (view.calm ? 60 : 400);
const WON = { coin: ['COINS', () => ''], bolt: ['MULTIBALL', () => 'four more balls'], eye: ['JAWS OPEN', () => 'shoot the mouth'], gem: ['DOUBLE', () => `MULT is now ×${run.mult}`], skull: ['CURSED', () => ''] };
function won(s) {
  for (const e of view.eyes) e.hot = 1.4; if (s === 'sword') return; play(s === 'skull' && !run.has('salt') ? 'curse' : 'match'); view.flash = 0.6; view.kick(0.5); buzz([24, 30, 60]);
  after(0.01, () => { if (s !== 'skull' || run.has('salt') || run.pot < 2) say(s === 'skull' && run.has('salt') ? 'SALTED' : WON[s][0], WON[s][1](), s === 'skull' && !run.has('salt') ? 'bad' : '', 1.2); }); if (s === 'coin') view.burst(0, 62, 34);
}

// ── panels ──
const card = $('card'); let focusBack = 0;
function panel(name, html, on = {}) {
  const fresh = at !== name; at = name; document.body.dataset.at = name; card.innerHTML = html; card.className = fresh ? 'card in' : 'card'; $('panel').className = 'on'; if (fresh) card.scrollTop = 0;
  for (const b of card.querySelectorAll('button')) b.addEventListener('click', () => { const [k, v] = b.dataset.do.split(':'); on[k]?.(v, b); });
  if (touch && input.device !== 'pad') return; const bs = buttons(); (fresh ? card.querySelector('[data-first]') : bs[Math.min(focusBack, bs.length - 1)])?.focus({ preventScroll: true });
}
const buttons = () => [...card.querySelectorAll('button:not([disabled])')].filter(b => b.offsetParent);
function closePanel() { $('panel').className = ''; }
function move(dx, dy) {
  const bs = buttons(), cur = document.activeElement, i = bs.indexOf(cur); if (i < 0) return bs[0]?.focus();
  const c = cur.getBoundingClientRect(), mid = r => [r.x + r.width / 2, r.y + r.height / 2], [cx, cy] = mid(c); let best = null, bd = 1e9;
  for (const b of bs) { if (b === cur) continue; const r = b.getBoundingClientRect(), [x, y] = mid(r), a = dx ? (x - cx) * dx : (y - cy) * dy, o = dx ? Math.abs(y - cy) * 3 : Math.max(0, Math.abs(x - cx) - (r.width + c.width) / 2) + Math.abs(x - cx) * 0.2; if (a > 4 && a + o < bd) { bd = a + o; best = b; } }
  if (best) { best.focus(); best.scrollIntoView({ block: 'nearest' }); play('pick'); }
}
const logoURL = (() => { const [c, g] = A.mk(1240, 620); A.logo(g, 620, 130, 21.5, { glow: '#ff2a7a' }); return c.toDataURL(); })();
const pic = s => { const [c, g] = A.mk(96, 96); A.symbol(g, s, 48, 48, 46); return c.toDataURL(); }, icon = id => A.charmIcon(id, CHARMS[id].r);
const charmRow = (id, act, right, cls = '') => `<button class="charm r${CHARMS[id].r} ${cls}" data-do="${act}:${id}"><img src="${icon(id)}" alt=""><span><b>${CHARMS[id].name}</b>${CHARMS[id].text}</span><span class="cost">${right}</span></button>`;

function title() {
  run = null; later.length = 0; slow = 1; slowT = 0; $('tip').hidden = true;   // a round left behind is over
  view.lens = 'title'; view.drop = 0; const s = store.get('run', null), best = store.get('best', 0);
  panel('title', `<img class="logo" src="${logoURL}" alt="Ball Slayer">
    <p class="sub">You are locked in with a hungry machine.<br>Feed it steel, take its coins, pay the door.</p>
    ${s ? `<button class="btn" data-first data-do="go">GO ON<small>Vault ${s.d + 1}, round ${s.r + 1}</small></button><button class="btn soft" data-do="fresh">START OVER</button>` : '<button class="btn" data-first data-do="fresh">PLAY</button>'}
    ${best ? `<p>Most coins in one round: <b style="color:var(--gold)">${fmt(best)}</b></p>` : ''}`, {
    go() { begin(new Run({ save: s })); }, fresh() { begin(new Run({ seed: seed() })); },
  });
}
function begin(r) { goFull(); keepAwake(true); wake(); run = r; bumps = 0; view.setVault(run.d); view.lens = 'play'; view.drop = 0; view.fadeTo = 1; doorT = null; run.phase === 'phone' ? phone() : (view.door = 0, shop()); }

let picked = null;
function shop() {
  view.lens = 'play'; store.set('run', run.save()); const early = run.canPayEarly, rule = run.rule, need = run.debt - run.bank, due = ROUNDS - run.r;
  panel('shop', `<div class="purse"><div class="${need > 0 ? 'bad' : 'good'}"><span>${due === 1 ? 'Debt, due now' : `Debt, ${due} rounds left`}</span><b>${short(run.debt)}</b></div><div><span>In the bank</span><b>${short(run.bank)}</b></div><div><span>Tickets</span><b>${run.tickets}</b></div></div>
    ${rule ? `<div class="rule"><b>${rule.name}</b><br>${rule.text}</div>` : ''}
    <div class="offer">${run.offer.map(id => (id ? charmRow(id, 'buy', `${CHARMS[id].cost}<small>tickets</small>`, run.tickets < CHARMS[id].cost || run.charms.length >= run.pockets ? 'poor' : '') : '<div class="charm gone"></div>')).join('')}</div>
    ${picked && run.has(picked) ? charmRow(picked, 'sell', `+${CHARMS[picked].cost >> 1}<small>SELL</small>`) : ''}
    <div class="mine" aria-label="Your charms">${run.charms.map(id => `<button data-do="look:${id}" class="${picked === id ? 'sel' : ''}" aria-label="${CHARMS[id].name}: ${CHARMS[id].text}"><img src="${icon(id)}" alt=""></button>`).join('')}${'<i></i>'.repeat(Math.max(0, run.pockets - run.charms.length))}</div>
    <div class="two"><button class="btn soft" data-do="roll" ${run.tickets < run.rollCost ? 'disabled' : ''}>NEW CHARMS<small>${run.rollCost} ticket${run.rollCost > 1 ? 's' : ''}</small></button>${early ? `<button class="btn gold" data-do="early">PAY NOW<small>+${TICKETS.early * due} tickets</small></button>` : `<button class="btn soft" data-do="menu">MENU<small>how it works</small></button>`}</div>
    <div class="two"><button class="btn" data-first data-do="play:0">${run.balls(false)} BALLS<small>+${TICKETS.full} tickets</small></button><button class="btn" data-do="play:1">${run.balls(true)} BALLS<small>+${TICKETS.half} tickets</small></button></div>`, {
    buy(id) { focusBack = buttons().indexOf(document.activeElement); if (run.buy(id)) { play('buy'); buzz(14); picked = null; } else { play('no'); if (run.charms.length >= run.pockets) say('POCKETS FULL', 'tap one of yours to sell it', 'bad', 1.3); } shop(); },
    look(id) { focusBack = buttons().indexOf(document.activeElement); picked = picked === id ? null : id; play('pick'); shop(); }, sell(id) { run.sell(id); picked = null; focusBack = 0; play('sell'); shop(); },
    roll() { focusBack = buttons().indexOf(document.activeElement); if (run.roll()) play('spin'); shop(); }, early() { run.payEarly(); paid(); }, menu() { pause(true); }, play(h) { round(h === '1'); },
  });
}
function round(half) {
  picked = null; run.play(half); view.setTable(run.table.mods); shownPot = 0; closePanel(); at = 'play'; document.body.dataset.at = 'play'; document.activeElement?.blur(); charge = 0; dress();
  const r = run.rule; say(r && r.id !== 'none' ? r.name : r ? 'LAST ROUND' : `ROUND ${run.r + 1}`, r ? r.text : `${short(run.debt)} due in ${ROUNDS - run.r} rounds`, r ? 'bad' : '', r ? 2.2 : 1.5); after(1.4, () => tip('fire', 7));
}
function tally() {
  const T = run.tally, best = store.get('best', 0); if (T.pot > best) store.set('best', T.pot); play('buy');
  panel('tally', `<h2>${T.pot > best && best ? 'NEW RECORD' : T.due ? (T.ok ? 'YOU CAN PAY' : 'NOT ENOUGH') : 'ALL BALLS GONE'}</h2><div class="lines"><div><span>This round</span><b>+${fmt(T.pot)}</b></div>${T.interest ? `<div><span>Interest</span><b>+${fmt(T.interest)}</b></div>` : ''}<div><span>Tickets</span><b>+${T.tickets}</b></div><div class="sum"><span>In the bank</span><b>${fmt(run.bank)}</b></div><div><span>${T.due ? 'The door wants' : `Due in ${ROUNDS - 1 - run.r} round${run.r === 1 ? '' : 's'}`}</span><b>${fmt(run.debt)}</b></div></div><button class="btn ${T.due && T.ok ? 'gold' : ''}" data-first data-do="on">${T.due ? (T.ok ? 'PAY THE DOOR' : 'FACE IT') : 'GO ON'}</button>`, {
    on() { const p = run.next(); if (p === 'shop') shop(); else if (p === 'dead') dead(); else paid(); },
  });
}
// the door takes the money, turns its wheel and swings
function paid() {
  run.drain(); const over = run.phase === 'free'; closePanel(); at = 'door'; document.body.dataset.at = 'door'; view.lens = 'door'; view.door = 0; view.doorTurn = 0; play('door'); doorT = 0; store.set('run', over ? null : run.save());
  after(2.0, () => { view.kick(0.5); view.flash = 0.5; say(over ? 'FREE' : 'PAID', over ? 'the last door is open' : `vault ${run.d + 1} of ${VAULTS.length}`, '', 1.7); });
  after(4.0, () => { doorT = null; if (over) return free(); view.lens = 'play'; phone(); });
}
let doorT = null, auto = null;
function phone() {
  store.set('run', run.save());
  play('phone'); buzz([80, 60, 80]);
  panel('phone', `<h2>THE PHONE RINGS</h2><p class="sub">“Well done. Take one. It lasts.”</p><div class="offer">${run.calls.map((id, i) => `<button class="charm r2" data-do="deal:${id}" ${i ? '' : 'data-first'}><span><b>${DEALS[id].name}</b>${DEALS[id].text}</span></button>`).join('')}</div>`, {
    deal(id) { run.deal(id); play('buy'); view.setVault(run.d); shop(); say(run.vault.name, run.d < VAULTS.length ? `the door wants ${short(run.debt)}` : `door ${run.d + 1}. No end to it now`, 'cool', 1.6); },
  });
}
function dead() {
  store.set('run', null); closePanel(); at = 'door'; document.body.dataset.at = 'door'; say('SHORT', `by ${fmt(run.debt - run.bank)}`, 'bad', 0.9); dropT = 0; after(0.5, () => { play('floor'); }); after(1, () => { buzz([40, 60, 400]); view.kick(1); }); after(2.35, () => { view.fadeTo = 0; });
  after(2.9, () => panel('dead', `<h2>THE FLOOR OPENS</h2><p class="sub">Vault ${run.d + 1}, <b>${run.vault.name}</b>. You were <b>${fmt(run.debt - run.bank)}</b> short.</p><div class="lines"><div><span>Coins taken</span><b>${fmt(run.earned)}</b></div><div><span>Best round</span><b>${fmt(run.best)}</b></div><div><span>Balls fired</span><b>${run.shots}</b></div></div><button class="btn" data-first data-do="again">AGAIN</button><button class="btn soft" data-do="menu">TITLE</button>`, { again() { rise(); begin(new Run({ seed: seed() })); }, menu() { rise(); title(); } }));
}
let dropT = null; const rise = () => { dropT = null; view.drop = 0; view.fadeTo = 1; };
function free() {
  store.set('escapes', store.get('escapes', 0) + 1); play('jackpot'); view.fountain(COINFALL());
  panel('free', `<h2>YOU ARE OUT</h2><p class="sub">Five doors, <b>${fmt(run.earned)}</b> coins, ${run.shots} balls.<br>The machine is still humming.</p><button class="btn" data-first data-do="more">STAY FOR MORE<small>every debt four times the last</small></button><button class="btn soft" data-do="menu">WALK AWAY</button>`, { more() { run.goOn(); view.lens = 'play'; phone(); }, menu() { title(); } });
}
let from = 'play';
function pause(shopping = false) {
  if (!shopping && at !== 'play') return; from = at; paused = true; for (const s of [0, 1]) run.hold(s, false); down.clear(); charge = chargeT = 0; held.fire = tapped = false;
  const rows = () => Object.entries(SYMBOLS).map(([s, d]) => `<img src="${pic(s)}" alt=""><span><b>THREE ${d.name}</b> ${s === 'sword' ? 'JACKPOT: 12 balls, MULT +2, jaws open, double pay' : d.does}</span>`).join('');
  panel('pause', `<h2>${shopping ? 'HOW IT WORKS' : 'PAUSED'}</h2><div class="how">${rows()}</div><p>${touch ? 'FIRE shoots. Tap left or right to flip.' : input.device === 'pad' ? `${input.glyph('a')} shoots. ${input.glyph('lb')} and ${input.glyph('rb')} flip.` : 'SPACE shoots. ← and → flip. P pauses, M mutes.'} Light the three lanes for MULT. Spell SLAYER to open the jaws.</p><button class="btn" data-first data-do="back">${shopping ? 'BACK' : 'GO ON'}</button><div class="two"><button class="btn soft" data-do="mute">SOUND: ${muted ? 'OFF' : 'ON'}</button>${input.device === 'pad' ? `<button class="btn soft" data-do="rumble">RUMBLE: ${rumble.isOn() ? 'ON' : 'OFF'}</button>` : ''}<button class="btn soft" data-do="quit">TITLE</button></div>`, {
    rumble(v, b) { rumble.setOn(!rumble.isOn()); b.textContent = `RUMBLE: ${rumble.isOn() ? 'ON' : 'OFF'}`; },
    back: unpause, mute(v, b) { mute(); b.textContent = `SOUND: ${muted ? 'OFF' : 'ON'}`; }, quit() { paused = false; title(); },
  });
}
function unpause() { paused = false; if (from === 'shop') return shop(); closePanel(); at = 'play'; document.body.dataset.at = 'play'; document.activeElement?.blur(); }
$('pause').addEventListener('click', () => pause());
addEventListener('visibilitychange', () => { if (document.hidden && at === 'play') pause(); if (kit) document.hidden ? kit.ctx.suspend() : kit.ctx.resume(); });

// ── hands ── the glass is two flippers; the button is the spring
const input = createInput({ keys: { lb: ['ArrowLeft', 'KeyA', 'KeyZ', 'ShiftLeft'], rb: ['ArrowRight', 'KeyD', 'Slash', 'ShiftRight'], left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'], up: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'], a: ['Space'], ls: ['Enter'], start: ['Escape', 'KeyP'], y: ['KeyM'], b: [], x: [], select: [] } });
const down = new Map(), held = { fire: false }; let charge = 0, chargeT = 0, lastP = store.get('power', 0.6), tapped = false, wasFire = false; const flick = [0, 0];   // a press always lasts a frame, however short
$('gl').addEventListener('pointerdown', e => { if (at !== 'play') return; e.preventDefault(); { const s = e.clientX < innerWidth / 2 ? 0 : 1; down.set(e.pointerId, s); flick[s] = 0.05; } try { $('gl').setPointerCapture(e.pointerId); } catch { /* the press still counts */ } });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { down.delete(e.pointerId); if (e.pointerId === held.id) { held.fire = false; held.id = null; } });
$('fire').addEventListener('pointerdown', e => { e.preventDefault(); held.fire = tapped = true; held.id = e.pointerId; });
for (const t of ['contextmenu', 'gesturestart', 'dblclick']) addEventListener(t, e => e.preventDefault());
for (const t of ['touchstart', 'touchmove']) document.addEventListener(t, e => { if (!e.target.closest('.card, a, #pause')) e.preventDefault(); }, { passive: false });
function hands(dt) {
  input.update(); if (input.pressed('y') && input.device === 'keyboard') mute();
  if (at !== 'play') { held.fire = false; for (const [b, x, y] of [['left', -1, 0], ['right', 1, 0], ['up', 0, -1], ['down', 0, 1]]) if (input.pressed(b)) move(x, y); if (input.pressed('a') || input.pressed('ls')) (document.activeElement?.closest('.card button') ?? card.querySelector('[data-first]'))?.click(); if (input.released('start') && at === 'pause') unpause(); wasFire = true; return; }
  if (input.released('start')) return pause(); if (auto) return auto(run, dt);
  const side = [...down.values()]; run.hold(0, side.includes(0) || flick[0] > 0 || input.down('lb') || input.down('lt') || input.down('left')); run.hold(1, side.includes(1) || flick[1] > 0 || input.down('rb') || input.down('rt') || input.down('right'));
  // hold to wind the spring, let go to fire; a tap fires like the last time
  flick[0] -= dt; flick[1] -= dt; const f = held.fire || tapped || input.down('a'); tapped = false; if (wasFire && !f) { if (charge > 0 || chargeT > 0) { const p = chargeT < 0.16 ? lastP : charge; if (run.fire(p)) { lastP = p; store.set('power', +p.toFixed(3)); } } charge = chargeT = 0; }
  if (f && (chargeT > 0 || !wasFire)) { chargeT += dt; const u = Math.max(0, chargeT - 0.16) / 0.95 % 2; charge = u < 1 ? u : 2 - u; } wasFire = f;
}

// ── the glass round it ──
let hudKey = '';
function dress() { $('charms').innerHTML = run.charms.map(id => `<img src="${icon(id)}" alt="${CHARMS[id].name}" data-id="${id}">`).join(''); hudKey = ''; }
function hud() {
  const wide = innerWidth > innerHeight * 1.05; document.body.classList.toggle('wide', wide); const safe = parseFloat(getComputedStyle($('debt')).top) || 8, st = document.documentElement.style;
  view.insets(wide ? 10 : safe + 52, 0, wide ? 0 : 8, 0); if (!run) return; st.setProperty('--a', `#${view.a.getHexString()}`); st.setProperty('--b', `#${view.b.getHexString()}`);
  if (at !== 'play' && at !== 'wait') return;
  shownPot += (run.pot - shownPot) * 0.3; if (Math.abs(run.pot - shownPot) < 1) shownPot = run.pot; $('pot').textContent = short(shownPot);
  const [x, y] = view.at(2, 107.6, 16), [x0] = view.at(-28, 107, 16), [x1] = view.at(32, 107, 16), w = (x1 - x0) * 0.94, n = $('pot').textContent.length + 3; $('score').style.transform = `translate(${x}px, ${y}px)`; $('score').style.fontSize = `${Math.min(w / (n * 0.68), w * 0.17)}px`; view.sign.visible = false;
  const [qx, qy] = view.at(0, 56.4, 6); $('queue').style.transform = `translate(${qx}px, ${qy}px)`; $('fire').style.setProperty('--p', charge.toFixed(3)); $('fire').style.setProperty('--m', lastP); $('fire').style.setProperty('--mo', run.fired ? 1 : 0);
  const k = [wide, run.mult, run.mag, run.bank, Math.floor(run.pot), run.queue].join(); if (k === hudKey) { $('score').classList.remove('hit'); return; } hudKey = k;
  $('mult').textContent = `×${run.mult}`; $('left').textContent = run.mag; $('fire').classList.toggle('empty', !run.mag); $('queue').innerHTML = '<i></i>'.repeat(run.queue); const got = run.bank + run.pot, need = run.debt - got;
  $('where').textContent = `${run.vault.name.replace(/\B\w+/g, w => w.toLowerCase())} · ${wide ? `round ${run.r + 1} of ${ROUNDS}` : `${run.r + 1}/${ROUNDS}`}`; $('due').innerHTML = need > 0 ? `<b>${short(need)}</b> to go` : '<b>COVERED</b>'; $('due').classList.toggle('ok', need <= 0); $('fill').style.width = `${Math.min(100, run.bank / run.debt * 100)}%`; $('fill2').style.width = `${Math.min(100, got / run.debt * 100)}%`; $('fill').style.zIndex = 1;
}
const mood = () => (at === 'dead' || at === 'door' ? 'off' : at !== 'play' ? 'charge' : run.feverT > 0 ? 'avalanche' : run.spin?.reach && run.spin.n === 2 ? 'off' : run.mult >= 4 || run.table.jaws ? 'fever' : 'pour');

const pacer = createPacer({ name: 'ball-slayer', min: 0.6, onScale: s => view.resize(s) }); view.resize(pacer.scale);
addEventListener('resize', () => view.resize()); let last = performance.now();
const idle = new Run({ seed: 3 }); run = null;
function step(dt) {
  hands(dt); for (let i = later.length - 1; i >= 0; i--) if (!paused && (later[i].s -= dt) <= 0) { const [l] = later.splice(i, 1); l.f(); }
  if (slowT > 0) { slowT -= dt; if (slowT <= 0) slow = 1; } if (tipT > 0 && !paused && (tipT -= dt) <= 0) $('tip').hidden = true;
  if (run && !paused) { run.update(dt * slow); for (const e of run.drain()) hear(e); }
  if (doorT !== null) { doorT += dt; const e = x => x * x * (3 - 2 * x); view.doorTurn = e(Math.min(1, doorT / 1.8)); view.door = e(Math.max(0, Math.min(1, (doorT - 1.9) / 1.9))); }
  if (dropT !== null) { dropT += dt; view.drop = view.calm ? 0 : dropT; }
}
function frame(now) {
  requestAnimationFrame(frame); if (!pacer.due(now)) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; step(dt); view.sign.visible = !['play', 'wait', 'title'].includes(at); hud(); view.update(run ?? idle, paused ? 0 : dt * (slowT > 0 ? 0.5 : 1), charge); view.render();
  if (band && !muted && kit.ctx.state === 'running') band.tick(kit.ctx.currentTime, mood());
}
title(); requestAnimationFrame(frame);
window.__cs = { get run() { return run; }, get at() { return at; }, view, begin, Run, step, panel, skipTips() { for (const k in TIPS) told.add(k); }, get kit() { return kit; }, pacer, set auto(f) { auto = f; } };   // for the tests and the tape
