// The trailer: 20 s, 1080x1920, 30 frames a second, filmed from the real game on a clock of its own.
//   NODE_PATH=$(npm root -g) node lipquids/xmas/test/film.cjs <out folder> [--draft] [--jobs 3] [--shots clink,wall] [--only shoot|sound|cut] [--fresh]
//   --draft   540x960, every second frame. Good enough to judge the cut
//   --shots   film only these again; the others keep the frames they have
//   --only    one stage: shoot (frames and events), sound (the mix), cut (join them, and the sheets)
//   --fresh   throw the old frames away first
//   --cover   film the cover only: cover.jpg
//   --still a:b,c   just these film frames (numbers, or from:to) as they stand, for a look
// Out: film.mp4 (or draft.mp4), sound.wav, sheet.png (twice a second), cuts.png (first and last frame of every shot).
//
// SHOTS is the picture, WORDS the lettering, MUSIC the band. All three count in film frames (30 a second).
// Each shot is a fresh page: the same seed and the same setup give the same shot, so they can be filmed in any order.
// The rig keeps its own lettering, counter and portraits (they follow film time) and hides the game's.
const http = require('http'), fs = require('fs'), path = require('path'), { spawnSync } = require('child_process'), { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '../../..'), argv = process.argv.slice(2), has = n => argv.includes('--' + n), opt = (n, d) => (has(n) ? argv[argv.indexOf('--' + n) + 1] : d);
const out = path.resolve(argv[0] && !argv[0].startsWith('--') ? argv[0] : 'film'), draft = has('draft'), FPS = 30, END = 600, EVERY = draft ? 2 : 1;
const dir = path.join(out, draft ? 'draft' : 'full'), [VW, VH, DSF] = draft ? [360, 640, 1.5] : [720, 1280, 1.5];       // 1.5 is the sharpest the game draws, so 720 wide comes out at exactly 1080

// ── the picture ──────────────────────────────────────────────────────────────
// from: film frame. wave: the round. t: what the game's clock says on the first frame (it decides blinks, waves of the
// hand and who looks where). rate: game seconds to a film second. woozy: a number or a function of seconds into the shot.
// zoom and shift: a tighter crop, and where its middle is (hundredths, + is right and down). blur: how much of the woozy
// the lens gets (the faces always get all of it). far: how far down the bar, so that no two shots have the same houses.
// things: [kind, lane, seconds into the shot when it reaches them, height, thrown]. lane: where they steer, over time.
const front = (from, wave, woozy, more) => ({ from, wave, woozy, mode: 'toast', lead: 'markus', zoom: 1.3, blur: 0.5, ...more });
const SHOTS = [
  front(0, 1, 0, { id: 'clink', at: 0.6, rate: 0.95, t: 20.35, zoom: 1.2, shift: [0, -8] }),
  { id: 'one', from: 72, wave: 1, woozy: 0.03, drinks: 0, t: 30, far: 60, lane: s => 4 + Math.sin(s * 2.2) * 1.1, things: [['glogi', 4.4, 0.2], ['glogi', 5, 0.5], ['glogi', 4.7, 0.8], ['glogi', 3.6, 1.1], ['glogi', 3, 1.4], ['glogi', 3.4, 1.7], ['crawler', 6.4, 1.6], ['crawler', 1.6, 2.1]] },
  { id: 'burnt', from: 108, wave: 1, woozy: 0.05, drinks: 4, t: 41, far: 110, lane: () => 4.4, jump: [0.16], things: [['crawler', 4.4, 0.62], ['glogi', 4.4, 0.36, 1.6], ['glogi', 4.4, 0.95], ['glogi', 4.8, 1.2], ['crawler', 2, 1.3], ['crawler', 6.6, 1.7]] },
  { id: 'beer', from: 144, wave: 2, woozy: 0.2, drinks: 12, t: 52, far: 170, lane: s => 4 - Math.sin(s * 2.6) * 1.2, things: [['beer', 3.6, 0.15], ['beer', 3, 0.42], ['beer', 2.8, 0.7], ['beer', 3.4, 0.98], ['beer', 4.2, 1.3], ['crawler', 5.8, 0.9], ['spike', 6.2, 1.6]] },
  { id: 'duck', from: 176, wave: 2, woozy: 0.26, drinks: 18, t: 60, far: 230, lane: () => 4.6, things: [['boost', 4.6, 0.3], ['beer', 4.6, 0.55, 2.2], ['beer', 4.6, 0.75, 2.9], ['beer', 4.6, 0.95, 2.9], ['crawler', 4.6, 0.62], ['crawler', 3.4, 0.75], ['crawler', 5.6, 0.8]] },
  { id: 'wall', from: 208, wave: 2, woozy: 0.3, drinks: 24, t: 70, wall: 1.067, zoom: s => 1 + 0.42 * Math.max(0, Math.min(1, (s - 1.25) / 0.7)) ** 1.5, shift: s => [0, -4 * Math.max(0, Math.min(1, (s - 1.25) / 0.7))], lane: () => 4, things: [] },
  { id: 'shots', from: 294, wave: 4, woozy: 0.62, drinks: 47, t: 84, far: 290, lane: s => 4 + Math.sin(s * 3) * 0.8, things: [0.12, 0.42, 0.72, 1.02, 1.32].flatMap((s, i) => [2, 3, 4, 5, 6].map(l => [i === 2 ? 'bubbly' : 'shot', l, s])) },
  { id: 'hurt', from: 330, wave: 4, woozy: 0.72, drinks: 63, t: 95, far: 350, zoom: 1.5, shift: [0, 7], lane: s => 4 + s * 0.5, things: [['spike', 4.1, 0.3], ['shot', 2, 0.6], ['shot', 6, 1], ['spike', 1.4, 1.2]] },
  { id: 'mad', from: 366, wave: 5, woozy: 0.95, blur: 1, drinks: 88, more: 2, t: 107, far: 410, lane: s => 4 + Math.sin(s * 4) * 1.4, wild: 'parade', things: [0.05, 0.16, 0.27, 0.38, 0.49, 0.6].flatMap((s, i) => [['cocktail', 'shot', 'beer', 'bubbly', 'glogi', 'cocktail'][i], ['beer', 'glogi', 'cocktail', 'shot', 'bubbly', 'shot'][i]].map((k, j) => [k, 4 + Math.sin(s * 4) * 1.4 + (j ? 1.1 : -1.1), s])) },
  // four of the game's five toasts (the first joke, foam moustaches, opens the film), each cut round its joke: a hiccup duel,
  // every colour there is, a burp with full marks, and a weep, a nap and a song. Wide of the moon, so its note is not cut in half
  ...[[384, 0.2, 1.82, 1.3], [402, 0.42, 1.74, 1.25], [420, 0.66, 1.84, 1.15], [447, 1, 1.66, 1.32]].map(([from, w, at, rate], i) => front(from, i + 3, w, { id: 'toast' + (i + 2), at, rate, zoom: i ? 1.52 : 1.2, shift: i ? [-2.5, 9] : [0, -6], t: 20.35 })),
  { id: 'end', from: 474, wave: 6, woozy: 1, blur: 0.35, mode: 'end', lead: 'markus', at: 3.7, t: 113, zoom: s => { const u = Math.max(0, Math.min(1, (s - 1.3) / 0.7)); return 1.12 + 0.24 * u * u * (3 - 2 * u); }, shift: s => { const u = Math.max(0, Math.min(1, (s - 1.3) / 0.7)), k = u * u * (3 - 2 * u); return [-13 + 13 * k, -10 + 12 * k]; } },
];
if (has('cover')) SHOTS.push(front(END, 6, 1, { id: 'cover', at: 2.6, zoom: 1.24, shift: [-1, -7], t: 20.35 }));      // the still that stands for the film, behind the end card
SHOTS.forEach((s, i) => { s.to = SHOTS[i + 1] ? SHOTS[i + 1].from : s.from < END ? END : END + 1; });

// ── the lettering ────────────────────────────────────────────────────────────
// at: [x, y] of its middle, in hundredths of the frame. Keep it between 12 and 82 down, 12 and 88 across.
const WORDS = [
  { from: 3, to: 45, text: 'ARI', at: [22, 79], size: 11, ink: 'blue' }, { from: 12, to: 45, text: '& MARKUS', at: [64.5, 77.4], size: 11, ink: 'red' },
  { from: 46, to: 72, text: 'OUT FOR|ONE DRINK', at: [50, 77.5], size: 13 },
  { from: 146, to: 208, text: 'OK, TWO', at: [50, 29], size: 15 },
  { from: 296, to: 330, text: 'JUST ONE|MORE', at: [50, 32], size: 15 },
  { from: 343, to: 384, text: 'WHOSE IDEA|WAS THIS?', at: [50, 31], size: 12.5 },
  ...[['KIPPIS!', 384, 402], ['CHEERS!', 402, 420], ['SKÅL!', 420, 447], ['KIPPISH!', 447, 474]].map(([text, from, to]) => ({ from, to, text, at: [50, 73], size: 18, now: true })),
];
const COUNT = [[72, 384]], CARD = 528;                          // when the drinks are counted, and when the end card lands

// ── the band ─────────────────────────────────────────────────────────────────
// Each section is the game's own arrangement for a round, from a bar of our choosing, at a tempo whose beats fall on
// frames: 200 a minute is 9 frames a beat, 225 is 8. The section starts with its bar on `from`.
const MUSIC = [
  { from: 0, wave: 1, bpm: 200, bar: 0, gain: 0.95 },                       // jingle bells, jingle bells (a clarinet by the fire)
  { from: 72, wave: 1, bpm: 200, bar: 10, gain: 1.15 },                     // jingle all the way (the whole band)
  { from: 144, wave: 2, bpm: 225, bar: 14, up: 240, next: 5, gain: 0.95 },  // humppa. up: thrown into the air, on the way to the key of `next`
  { from: 294, wave: 5, bpm: 200, bar: 8, gain: 0.95 },                     // everybody at once
  { from: 474, wave: 6, bpm: 200, bar: 13, end: CARD, gain: 1.25 },         // "...and a happy new" YEAR
];
const LATE = 0.04, CLINKS = SHOTS.filter(s => /^toast/.test(s.id)).map(s => s.from);        // the band goes through a tape and comes out this much later; and the five toasts are cut in after their clink, so it is put back on the cut
MUSIC.forEach((m, i) => { m.to = MUSIC[i + 1] ? MUSIC[i + 1].from : END; });

// ── in the page ──────────────────────────────────────────────────────────────
const CSS = `
#overlay,#banner,#pause,#sound,#touch,#hud,#faces,.hub-shell,#hub-shell{display:none!important} #gl{opacity:1!important;transition:none!important}
#pops{display:none!important}
#film{position:fixed;inset:0;z-index:50;pointer-events:none;overflow:hidden;font-weight:900}
#film .w{position:absolute;text-align:center;line-height:.86;letter-spacing:-.04em;font-style:italic;white-space:nowrap;color:#fff;-webkit-text-stroke:.1em #0a1238;paint-order:stroke fill}
#film .w span{display:block;text-shadow:0 .055em 0 var(--red),0 .11em 0 rgba(4,8,40,.75),0 0 .35em rgba(4,8,40,.55)} #film .w span+span,#film .w.blue span{text-shadow:0 .055em 0 var(--blue),0 .11em 0 rgba(4,8,40,.75),0 0 .35em rgba(4,8,40,.55)}
#f-hud{position:absolute;left:12vw;right:12vw;top:12.6vh;display:flex;justify-content:space-between;align-items:center}
#f-faces{display:flex;gap:2vw} #f-faces canvas{width:17vw;height:17vw;border-radius:50%;border:.9vw solid #fff;background:#0b1f5c;box-shadow:0 .8vw 0 rgba(4,8,40,.5)} #f-ari{border-color:var(--blue)!important} #f-markus{border-color:var(--red)!important}
#f-count{background:rgba(6,14,66,.82);border:.9vw solid var(--gold);border-radius:99vw;padding:1.6vw 4vw 1.6vw 3.4vw;display:flex;align-items:center;gap:3vw;color:var(--gold);font-size:11.4vw;line-height:1;font-variant-numeric:tabular-nums;letter-spacing:-.03em;font-style:italic;box-shadow:0 .8vw 0 rgba(4,8,40,.5)} #f-count svg{width:.82em;height:.82em} #f-count b{display:inline-block;transform-origin:100% 60%} #f-count.three{gap:2vw;font-size:10vw;padding-inline:2.8vw}
#f-card{position:absolute;inset:0} #f-card>*{position:absolute;left:0;right:0;text-align:center}
#f-shade{inset:0;background:linear-gradient(180deg,rgba(5,10,48,.98),rgba(5,10,48,.95) 30%,rgba(5,10,48,0) 43%,rgba(5,10,48,0) 60%,rgba(5,10,48,.82) 70%,rgba(5,10,48,.94))}
#f-logo{top:13.4vh} #f-logo h1{display:inline-block;text-align:left;font-size:17.4vw;line-height:.82;letter-spacing:-.05em;font-style:italic;font-weight:900;margin:0;transform:rotate(-3deg);text-shadow:0 .04em 0 var(--red),0 .08em 0 rgba(4,8,40,.6)} #f-logo h1 span{display:block;margin-left:.35em;text-shadow:0 .04em 0 var(--blue),0 .08em 0 rgba(4,8,40,.6)}
#f-sub{top:30.6vh;font-size:5.2vw;color:var(--gold);text-shadow:0 .1em 0 rgba(4,8,40,.8),0 0 .5em rgba(4,8,40,.8)}
#f-merry{top:65.2vh;font-size:6vw;line-height:.95;letter-spacing:-.03em;font-style:italic;text-shadow:0 .055em 0 var(--red),0 .11em 0 rgba(4,8,40,.7),0 0 .5em rgba(4,8,40,.6)} #f-mark{top:69.4vh} #f-mark img{height:12.4vh}
`;
function inPage(o) {                                             // runs in the page: X.film(n) puts film frame n on the screen
  const X = window.__xmas, level = X.level, L = level.L, pl = level.player, shot = o.shot, DT = 1 / 60, rate = shot.rate || 1, dt = DT * rate, W = (s => (typeof s === 'function' ? s : () => s))(shot.woozy), PD = 0.88, shift_ = shot.shift;
  const mine = new Set(), log = []; let s = -9, frame = shot.from, sub = 0, watch = false;
  const state = level.state; level.state = (d, q) => {
    const S = state(d, q); S.woozy = W(Math.max(0, s)); if (!shot.wall) S.rows = []; if (!shot.wild && !(shot.wall && S.player.flying)) S.things = S.things.filter(t => mine.has(t));
    if (shot.wild) { for (const t of S.things) if (!mine.has(t) && (t.kind === 'crawler' || t.kind === 'spike' || t.kind === 'dart')) t.alive = false; S.things = S.things.filter(t => t.alive); }
    if (watch) for (const e of S.events) log.push({ at: frame + sub / 2, e: { ...e } }); return S;
  };
  // the lens: a crop of the game's own picture, and less of the drink in it than in the faces
  const world = X.world, cam = world.camera, zoom = typeof shot.zoom === 'function' ? shot.zoom : () => shot.zoom || 1.2, shift = typeof shift_ === 'function' ? shift_ : () => shift_ || [0, 0], up = world.update; let glassy = shot.blur ?? 0.7;
  // the banners over the river cross the counter and the lettering, and would be read in halves: they stay down (the garland, higher up, hangs)
  const hung = []; world.scene.traverse(m => { const b = m.isInstancedMesh && m.geometry.boundingBox; if (b && b.max.x > 12.5 && b.min.x < -12.5 && b.max.y < 17) hung.push(m); }); if (hung.length !== 2) console.error('banners: ' + hung.length);
  world.update = S => { const w = S.woozy; S.woozy = w * glassy; cam.zoom = zoom(Math.max(0, s)); up(S); S.woozy = w; if (S.mode === 'play') for (const m of hung) m.visible = false; const [x, y] = shift(Math.max(0, s)); if (shot.shift) cam.setViewOffset(innerWidth, innerHeight, x / 100 * innerWidth, y / 100 * innerHeight, innerWidth, innerHeight); };
  const css = document.createElement('style'); css.textContent = o.css; document.head.append(css);
  const el = (tag, id, to, html) => { const e = document.createElement(tag); if (id) e.id = id; if (html) e.innerHTML = html; to.append(e); return e; };
  const film = el('div', 'film', document.body), hud = el('div', 'f-hud', film, '<div id="f-faces"><canvas id="f-ari" width="288" height="288"></canvas><canvas id="f-markus" width="288" height="288"></canvas></div><div id="f-count"></div>');
  const count = document.getElementById('f-count'); count.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 7h11v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM15 10h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-3" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><path d="M3 7c0-3 3-4 4-3 1-2 5-2 5 0 2-1 4 1 4 3z" fill="#fff"/></svg><b>0</b>'; const num = count.querySelector('b'); let was = -1, bump = 9;
  const words = o.words.map(w => { const d = el('div', '', film); d.className = 'w ' + (w.ink || ''); for (const t of w.text.split('|')) { const p = document.createElement('span'); p.textContent = t; d.append(p); } d.style.fontSize = w.size + 'vw'; d.style.left = w.at[0] + 'vw'; d.style.top = w.at[1] + 'vh'; return [w, d]; });
  const card = el('div', 'f-card', film, '<div id="f-shade"></div><div id="f-logo"><h1>PIKKU<span>JOULUT</span></h1></div><div id="f-sub">A LIPQUIDS Xmas level</div><div id="f-merry">Merry Christmas, friends</div><div id="f-mark"><img src="/aritunes/assets/logo_wordmark_white.svg"></div>');
  // a word lands: big, a touch too small, home
  const land = n => (n < 0 ? 0 : n < 5 ? 1.36 - 0.42 * (n + 1) / 5 : n < 8 ? 0.94 + 0.06 * (n - 4) / 3 : 1 + (n - 8) * 0.0006), show = (e, n) => { e.style.visibility = n < 0 ? 'hidden' : 'visible'; return land(n); };
  function lettering(n) {
    for (const [w, d] of words) { const on = n >= w.from && n < w.to, k = show(d, on ? (w.now ? n - w.from + 2 : n - w.from) : -1); d.style.transform = `translate(-50%,-50%) rotate(-3deg) scale(${k})`; }
    const c = n - o.card, q = (id, late, turn = '') => { const e = document.getElementById(id), k = show(e, c - late); e.style.transform = `${turn} scale(${k})`; return e; };
    card.style.display = c < 0 ? 'none' : ''; if (c >= 0) { document.getElementById('f-shade').style.opacity = Math.min(1, c / 6); q('f-logo', 0); q('f-sub', 9); q('f-merry', 18, 'rotate(-2deg)'); q('f-mark', 27).style.transform = 'none'; }
    if (n >= o.end) { document.getElementById('f-merry').style.display = 'none'; document.getElementById('f-shade').style.background = 'linear-gradient(180deg,rgba(5,10,48,.98),rgba(5,10,48,.95) 30%,rgba(5,10,48,0) 42%,rgba(5,10,48,0) 72%,rgba(5,10,48,.8) 86%,rgba(5,10,48,.9))'; document.getElementById('f-mark').style.top = '80vh'; document.querySelector('#f-mark img').style.height = '12vh'; }
    const counted = o.count.some(([a, b]) => n >= a && n < b); hud.style.visibility = counted ? 'visible' : 'hidden';
    if (counted) { if (L.drinks !== was) { if (was >= 0) bump = 0; was = L.drinks; num.textContent = was; count.className = was > 99 ? 'three' : ''; } num.style.transform = `scale(${1 + 0.16 * Math.max(0, 1 - bump / 6)})`; bump += o.every; for (const who of ['ari', 'markus']) X.friends.portrait(who, W(Math.max(0, s)), document.getElementById('f-' + who), L.t); }
  }
  // CSS animations keep film time
  const born = new WeakMap(); function css_(n) { for (const a of document.getAnimations()) { if (!born.has(a)) { born.set(a, n); a.pause(); } const at = (n - born.get(a)) / 30 * 1000, z = a.effect?.getComputedTiming().endTime ?? 1e9; if (at >= z) { try { a.finish(); } catch { a.cancel(); } } else a.currentTime = at; } }
  const jumps = [...(shot.jump || [])];
  function step(draw) {
    let input = 0; if (L.mode === 'play') { const to = shot.lane ? shot.lane(Math.max(0, s) + 0.08) : 4; input = Math.max(-1, Math.min(1, (to - pl.lane) * 3)); while (jumps.length && s >= jumps[0]) { jumps.shift(); level.jump(); } }
    X.advance(dt, input, draw); if (watch && shot.more && sub) L.drinks += shot.more; s += dt;
  }
  // before the camera: the round is dressed, everybody has settled, nothing is still swinging
  const lead = shot.lead || 'ari', PRE = shot.mode ? 0 : 3; X.begin(lead, 'key'); level.debug.round(shot.wave); level.debug.clear(); L.drinks = shot.drinks || 0; L.woozy = W(0); 
  const warm = (n, f) => { for (let i = 0; i < n; i++) { f && f(); step(false); } };
  const far = (shot.far || 0), going = () => { for (let i = 0; i < far; i++) { L.clock = 0; X.advance(0.05, 0, false); } level.debug.clear(); };
  if (shot.mode === 'toast') { const n = Math.round(shot.at / dt), pre = 150; L.t = shot.t - (n + pre) * dt; L.mode = 'toast'; L.toast = 0; warm(pre, () => { L.toast = 0; }); warm(n); s = 0; }
  else if (shot.mode === 'end') { const n = Math.round(shot.at / dt); L.t = shot.t - n * dt; L.mode = 'end'; L.end = 0; warm(n); s = 0; }
  else if (shot.wall) {                                           // the real wall, stopped so that it throws them on the right frame
    const snap = () => pl.vz > 0 && !pl.onGround && level.flight > 0; let n = 0; const dry = o.dry; L.t = shot.t - (dry ?? 0) * dt; level.debug.late();
    const skip = dry === undefined ? 1e9 : Math.round(dry - shot.wall / dt); s = -99; while (n < skip && !snap() && n < 3000) { step(false); n++; } if (dry === undefined) return { dry: n }; s = 0;
  } else {
    const n = Math.round(PRE / dt), v = o.speeds[shot.wave - 1]; L.t = shot.t - n * dt - far * 0.05; s = -PRE; going(); let id = 90000;
    for (const [kind, lane, at, up = 0] of shot.things || []) { const k = kind === 'dart' ? 1.22 : 1, th = { id: ++id, kind, up, fly: false, lit: false, lane, depth: PD - v * k * (at + PRE), alive: true, phase: (id * 1.7) % 12, speed: k }; mine.add(th); level.things.push(th); }
    warm(n); s = 0;
  }
  L.drinks = shot.drinks || 0; pl.invuln = 0; document.getElementById('pops').textContent = ''; watch = true;
  let done = 0; const per = [];
  X.film = n => {                                                  // two steps of the game to a frame, whether or not it is drawn
    for (; frame <= n; frame++) { const last = frame === n; if (frame > shot.from) { sub = 0; step(false); sub = 1; step(last); } else { X.advance(0, 0, true); } const S = level.L; per.push({ f: frame, woozy: W(Math.max(0, s)), speed: o.speeds[shot.wave - 1], ground: pl.onGround, lane: pl.lane }); css_(frame); }
    lettering(n); done = n;
  };
  X.filmLog = () => ({ log, per }); return {};
}

// ── the sound ────────────────────────────────────────────────────────────────
// Each section is played by the game's own band from the top of its tune in a context of its own, and the bars we want
// are cut out on the beat; what happens in the picture is handed to it at the moment it is seen.
async function mix(o) {
  const { BAND, createSound } = await import('/lipquids/xmas/js/sound.js?v=1'), RATE = 48000, secs = o.end / 30, L = new Float32Array(secs * RATE), R = new Float32Array(L.length), quiet = new Set(['start', 'wave', 'toast', 'end', 'surge', 'full', 'teach', 'miss']);
  for (const m of o.music) {
    const band = BAND[m.wave], beats = band.song.spb / 4, barLen = beats * 60 / m.bpm; band.bpm = m.bpm;
    at = 0.08 + o.late + m.bar * barLen, from = m.from / 30, to = m.to / 30, tail = 0.3, zero = from - at, ends = m.to < o.end, long = ends ? (m.up ? 0.25 : 1.6) : 0;
    const play = async solo => {
    const ctx = new OfflineAudioContext(2, Math.ceil((at + to - from + (solo ? long : tail)) * RATE), RATE), snd = createSound({ ctx, solo }); snd.unlock();
    const cues = o.log.filter(x => x.at >= m.from && x.at < m.to && !quiet.has(x.e.type) && !(m.end && x.at < m.end && x.e.type === 'firework')).map(x => ({ t: x.at / 30 - zero, e: x.e }));
    if (m.up) { cues.push({ t: m.up / 30 - 2 - o.late - zero, e: { type: 'surge' } }, { t: m.up / 30 - o.late - zero, e: { type: 'wave' }, wave: m.next }); } if (m.end) cues.push({ t: m.end / 30 - o.late - zero, e: { type: 'end' } });
    cues.sort((a, b) => a.t - b.t); let wave = m.wave, ended = -1; const total = at + to - from + (solo ? long : tail);
    const say = (t, events, dt) => { const f = Math.round((t + zero) * 30), p = o.per[Math.max(m.from, Math.min(m.to - 1, f))] || {}; for (const e of events) if (e.wave) wave = e.wave; if (events.some(e => e.e.type === 'end')) ended = t;
      snd.update({ mode: ended >= 0 ? 'end' : 'play', t: 100 + t, audioTime: t, dt, wave, woozy: Math.min(p.woozy || 0, m.end ? 0.12 : 1) * (m.wave < 3 ? 0.8 : 0.7), speed: p.speed || 0.2, end: ended >= 0 ? t - ended : -1, events: events.map(e => e.e), player: { onGround: p.ground !== false, lane: p.lane ?? 4 } }); };
    let i = 0; for (let n = 0, t = 0; t < total; n++, t = n / 60) { while (i < cues.length && cues[i].t < t) { const c = [cues[i++]]; while (i < cues.length && cues[i].t === c[0].t) c.push(cues[i++]); say(c[0].t, c, 0.001); } say(t, [], 1 / 60); }
    return ctx.startRendering();
    };
    // the band stops on the beat; what is still ringing (glass, mostly) rings on over the next bars
    const buf = await play(''), rest = ends ? await play('fx') : null, a = Math.round(at * RATE), n = Math.round((to - from) * RATE), z = Math.round(from * RATE), pre = m.from ? Math.round(0.004 * RATE) : 0, post = ends ? Math.round(0.16 * RATE) : 0, ring = Math.round(long * RATE), gain = m.gain || 1;
    [L, R].forEach((d, c) => { const s = buf.getChannelData(c); for (let j = -pre; j < n + post; j++) { const g = j < 0 ? 1 + j / pre : j < n ? 1 : (1 - (j - n) / post) ** 2; if (z + j < d.length) d[z + j] += s[a + j] * g * gain; } if (rest) { const q = rest.getChannelData(c); for (let j = 0; j < ring && a + n + j < q.length; j++) if (z + n + j < d.length) d[z + n + j] += q[a + n + j] * (j < post ? 1 - (1 - j / post) ** 2 : 1) * (1 - j / ring) ** 1.5 * gain; } });
  }
  const k = Math.round(0.9 * RATE); for (let j = 0; j < k; j++) { const g = Math.cos(j / k * Math.PI / 2); L[L.length - k + j] *= g; R[R.length - k + j] *= g; }
  const all = new Float32Array(L.length * 2); for (let j = 0; j < L.length; j++) { all[j * 2] = L[j]; all[j * 2 + 1] = R[j]; }
  await fetch('/__wav', { method: 'POST', body: all.buffer });
}

// ── the rig ──────────────────────────────────────────────────────────────────
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png' }; let wavTo = null;
const srv = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  if (q.method === 'POST') { const a = []; q.on('data', d => a.push(d)); q.on('end', () => { fs.writeFileSync(wavTo, Buffer.concat(a)); r.end(); }); return; }
  if (u === '/__blank') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end('<p>'); }
  if (u.endsWith('/hub/shell.js')) { r.writeHead(200, { 'content-type': 'text/javascript' }); return r.end(''); }                 // no HUB button in a film
  const f = path.join(ROOT, u); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'text/plain' }); r.end(fs.readFileSync(f));
});
const ff = (...a) => { const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-y', ...a], { encoding: 'utf8' }); if (r.status) throw new Error(r.stderr.slice(-1500)); return r.stderr; };
const name = n => path.join(dir, 'frames', String(n).padStart(4, '0') + '.jpg');
let bad = 0; const still_ = has('still') || has('cover');
async function shoot(b, base, shot, frames) {
  const code = `(${inPage})({shot:${lit(shot)},css:${JSON.stringify(CSS)},words:${lit(WORDS)},count:${lit(COUNT)},card:${CARD},end:${END},every:${EVERY},speeds:${JSON.stringify(SPEEDS)},dry:DRY})`;
  const open = async () => {
    const p = await b.newPage({ viewport: { width: VW, height: VH }, deviceScaleFactor: DSF }); p.setDefaultTimeout(240000);
    p.on('pageerror', e => { bad++; console.log(shot.id, 'PAGE ERROR', e.message); }); p.on('console', m => { if (m.type() === 'error') { bad++; console.log(shot.id, m.text().slice(0, 300)); } });
    await p.addInitScript(() => { window.__xmasHold = true; let s = 12345; Math.random = () => (s = s * 16807 % 2147483647) / 2147483647; });
    await p.goto(`${base}/lipquids/xmas.html?q=high&seed=11`); await p.waitForFunction(() => window.__xmas); return p;
  };
  let p = await open(), dry; if (shot.wall) { dry = (await p.evaluate(code.replace('dry:DRY', 'dry:undefined'))).dry; await p.close(); p = await open(); }
  await p.evaluate(code.replace('dry:DRY', 'dry:' + dry)); await p.evaluate(() => Promise.all([...document.images].map(i => i.decode()))); const t0 = Date.now();
  for (const n of frames) { await p.evaluate(n => window.__xmas.film(n), n); await p.screenshot({ path: name(n), type: 'jpeg', quality: 95, animations: 'allow' }); }
  const last = shot.to - 1; if (frames[frames.length - 1] < last && !still_) await p.evaluate(n => window.__xmas.film(n), last);
  if (!still_) fs.writeFileSync(path.join(dir, 'log', shot.id + '.json'), JSON.stringify(await p.evaluate(() => window.__xmas.filmLog())));
  await p.close(); console.log(`${shot.id.padEnd(8)} ${shot.from}-${shot.to}  ${frames.length} frames, ${((Date.now() - t0) / frames.length / 1000).toFixed(2)} s each`);
}
const lit = v => (typeof v === 'function' ? `(${v})` : Array.isArray(v) ? `[${v.map(lit)}]` : v && typeof v === 'object' ? `{${Object.entries(v).map(([k, x]) => k + ':' + lit(x))}}` : v === undefined ? 'undefined' : JSON.stringify(v));       // functions and all
let SPEEDS = [];
const loud = f => { const t = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', f, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' }).stderr.split('Summary:')[1], g = k => +t.match(new RegExp(k + ':\\s+(-?[\\d.]+)'))[1]; return { lufs: g('I'), peak: g('Peak') }; };

srv.listen(0, async () => {
  const base = `http://127.0.0.1:${srv.address().port}`, only = opt('only', ''), T0 = Date.now(); let code = 0;
  try {
    if (has('fresh')) fs.rmSync(dir, { recursive: true, force: true }); for (const d of ['frames', 'log']) fs.mkdirSync(path.join(dir, d), { recursive: true });
    SPEEDS = (await import('file://' + path.join(ROOT, 'lipquids/xmas/js/rules.js'))).ROUNDS.map(r => r.speed);
    if (!only || only === 'shoot') {
      const want = opt('shots', ''), still = has('still') || has('cover') ? opt('still', String(END)).split(',').flatMap(s => { const [a, z = a] = s.split(':').map(Number); return Array.from({ length: z - a + 1 }, (_, i) => a + i); }) : null;
      const jobs = SHOTS.map(s => ({ s, f: still ? still.filter(n => n >= s.from && n < s.to) : Array.from({ length: s.to - s.from }, (_, i) => s.from + i).filter(n => n % EVERY === 0) })).filter(j => j.f.length && (!want || want.split(',').includes(j.s.id))).sort((a, b) => b.f.length - a.f.length);
      await Promise.all(Array.from({ length: Math.min(+opt('jobs', 1), jobs.length) }, async () => { const b = await chromium.launch(); try { let j; while ((j = jobs.shift())) await shoot(b, base, j.s, j.f); } finally { await b.close(); } }));
      if (still) { if (has('cover')) fs.copyFileSync(name(END), path.join(out, 'cover.jpg')); srv.close(); process.exit(bad ? 1 : 0); }
    }
    const wav = path.join(dir, 'sound.wav');
    if (!only || only === 'sound') {
      const logs = SHOTS.map(s => JSON.parse(fs.readFileSync(path.join(dir, 'log', s.id + '.json')))), per = []; for (const l of logs) for (const p of l.per) per[p.f] = p;
      wavTo = path.join(dir, 'mix.f32'); const b = await chromium.launch(), p = await b.newPage(); p.setDefaultTimeout(240000); p.on('pageerror', e => { bad++; console.log('SOUND', e.message); }); p.on('console', m => { if (m.type() !== 'log') console.log('sound:', m.text()); });
      await p.goto(base + '/__blank'); await p.evaluate(`(${mix})(${JSON.stringify({ music: MUSIC, end: END, per, late: LATE, log: [...logs.flatMap(l => l.log), ...CLINKS.map(at => ({ at, e: { type: 'clink' } }))] })})`); await b.close();
      // to -14 LUFS, with the peaks held under -1.5
      const raw = ['-f', 'f32le', '-ar', '48000', '-ac', '2', '-i', wavTo], first = path.join(dir, 'raw.wav'); ff(...raw, '-c:a', 'pcm_f32le', first); let gain = -14 - loud(first).lufs;
      for (let i = 0; i < 4; i++) { ff('-i', first, '-af', `volume=${gain.toFixed(2)}dB,aresample=192000,alimiter=limit=0.82:attack=2:release=60:level=false:latency=true,aresample=48000`, '-c:a', 'pcm_s24le', wav); const m = loud(wav); console.log(`sound ${m.lufs} LUFS, peak ${m.peak} dBTP`); if (Math.abs(m.lufs + 14) < 0.25) break; gain += -14 - m.lufs; }
    }
    if (!only || only === 'cut') {
      const film = path.join(out, draft ? 'draft.mp4' : 'film.mp4'), list = path.join(dir, 'list.txt'), all = []; for (let n = 0; n < END; n += EVERY) { if (!fs.existsSync(name(n))) throw new Error('no frame ' + n); all.push(n); }
      fs.writeFileSync(list, all.map(n => `file '${name(n)}'\nduration ${EVERY / FPS}`).join('\n'));
      const seq = path.join(dir, 'seq'); fs.rmSync(seq, { recursive: true, force: true }); fs.mkdirSync(seq); all.forEach((n, i) => fs.symlinkSync(name(n), path.join(seq, String(i).padStart(4, '0') + '.jpg')));
      ff('-framerate', String(FPS / EVERY), '-i', path.join(seq, '%04d.jpg'), '-i', wav, '-vf', 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-profile:v', 'high', '-preset', draft ? 'fast' : 'slow', '-crf', '20', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-r', String(FPS), '-c:a', 'aac', '-b:a', '256k', '-t', '20', '-movflags', '+faststart', film);
      const sheet = (ns, f, cols) => { const d = path.join(dir, 'pick'); fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d); ns.forEach((n, i) => fs.symlinkSync(name(Math.floor(n / EVERY) * EVERY), path.join(d, String(i).padStart(3, '0') + '.jpg'))); ff('-framerate', '1', '-i', path.join(d, '%03d.jpg'), '-vf', `scale=230:-1,tile=${cols}x${Math.ceil(ns.length / cols)}:padding=4`, '-frames:v', '1', f); };
      sheet(Array.from({ length: 40 }, (_, i) => i * 15), path.join(out, 'sheet.png'), 10); sheet(SHOTS.flatMap(s => [s.from + s.from % EVERY, s.to - 1]), path.join(out, 'cuts.png'), 10); console.log(film, (fs.statSync(film).size / 1e6).toFixed(1) + ' MB', loud(film));
    }
  } catch (e) { console.error(e); code = 1; }
  console.log(`${((Date.now() - T0) / 1000).toFixed(0)} s`); srv.close(); process.exit(code || (bad ? 1 : 0));
});
