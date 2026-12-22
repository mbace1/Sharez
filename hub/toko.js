// TOKO on the TV. He sits on the title of whatever is on. Press him and the
// title turns into bricks, he is the ball, and what is behind the bricks is the
// game itself. Clear a title and the set changes channel: the next program's
// title is the next level, so every folder put on the disk is one more of them.
//
// launcher.js owns the channels and the keys; this file only asks it for the
// title, the next channel and the noises. Nothing is loaded until he is needed.

import { drawMasterBadge } from './toko-face.js?v=6';
import { letters, wrap } from './letters.js?v=6';

const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2;
// his own colours, in the order a run of bites goes through them
const FACES = [['#f0027f', '#fff'], ['#4cb7e2', '#fff'], ['#f5c400', '#fff'], ['#8dc21f', '#fff'], ['#f07d12', '#fff'], ['#7c1d96', '#fff'], ['#e0141b', '#fff'], ['#fff', '#000']];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const best = { get() { try { return +localStorage.getItem('sharezToko') || 0; } catch { return 0; } }, set(v) { try { localStorage.setItem('sharezToko', v); } catch { /* private mode */ } } };
export const spaced = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ' ');

/** The one on the title: a button that blinks, looks pleased, and hops when the channel changes. */
export function seat(onPress) {
  const b = $('toko'), c = b.firstElementChild, g = c.getContext('2d');
  let blink = 0, next = 2500, y = 0, vy = 0, squash = 1, last = 0, raf = 0, looked = false;
  function draw() {
    const k = Math.min(3, devicePixelRatio || 1), s = Math.round(56 * k);
    if (c.width !== s) c.width = c.height = s;
    g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, 56, 56);
    const w = 1 + (1 - squash) * .7;
    g.translate(28, 54); g.scale(w, squash); g.translate(0, -26);
    drawMasterBadge(g, 0, 0, 25, { ground: FACES[0][0], ink: FACES[0][1], squash: blink > 0 ? .12 : 1, grin: looked ? 1.06 : 1 });
  }
  function frame(t) {
    raf = 0;
    const dt = Math.min(.05, (t - last) / 1000 || 0); last = t;
    if (blink > 0) blink -= dt; else if ((next -= dt * 1000) < 0) { blink = .13; next = 1800 + Math.random() * 4200; if (Math.random() < .3 && !y) hop(170); }
    if (y > 0 || vy) { vy -= 1500 * dt; y += vy * dt; if (y <= 0) { y = 0; squash = clamp(1 - Math.abs(vy) / 1100, .6, 1); vy = vy < -260 ? -vy * .38 : 0; } }
    squash += (1 - squash) * Math.min(1, dt * 11);
    b.style.setProperty('--y', `${-y.toFixed(1)}px`); draw();
    go();
  }
  // no loop while nobody can see it
  const go = () => { if (!raf && !calm && !document.hidden && !document.body.classList.contains('playing')) raf = requestAnimationFrame(frame); };
  function hop(v = 420, from = 0) { if (calm) return; y = Math.max(y, from); vy = v; go(); }
  // on the far end of the title, feet on the letters
  function sit() {
    const t = $('title').getBoundingClientRect(), n = b.parentElement.getBoundingClientRect(), px = t.width / ($('title').width || 1);
    b.style.left = `${Math.round(clamp(t.right - n.left - 58, 0, innerWidth - n.left - 66))}px`; b.style.top = `${Math.round(t.top - n.top - 55 + px)}px`;
    b.hidden = false; draw(); go();
  }
  b.addEventListener('click', (e) => { e.stopPropagation(); onPress(); });
  b.addEventListener('pointerenter', () => { looked = true; if (!y) hop(200); }); b.addEventListener('pointerleave', () => { looked = false; });
  document.addEventListener('visibilitychange', () => { last = 0; go(); });
  return { sit, hop, go, get box() { return b.getBoundingClientRect(); } };
}

/** The game. host: { title(), next(), quit(), over(result), sound, tv } */
export function createGame(host) {
  const box = $('play'), cv = $('play-c'), g = cv.getContext('2d');
  let W = 0, H = 0, k = 1, R = 24, raf = 0, last = 0, on = false, paused = false;
  let cells = [], grid = null, cell = 6, left = 0, whole = 1, gridX = 0, gridY = 0, cols = 0, rows = 0;
  let ball, pad, dust = [], pops = [], balls = 3, score = 0, level = 0, combo = 0, hits = 0, shake = 0, freeze = 0, fall = 0, time = 0, beat = 0, told = false;
  const held = { l: false, r: false }, stick = { x: 0 };

  function size() {
    const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return;
    const was = W; W = w; H = h; k = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(W * k); cv.height = Math.round(H * k);
    R = clamp(Math.min(W, H) * .052, 21, 44);
    if (!pad) return;
    pad.w = clamp(W * .24, 92, 260); pad.h = clamp(H * .02, 13, 22); pad.y = H - clamp(H * .13, 56, 150);
    pad.x = pad.to = clamp(was ? pad.x / was * W : W / 2, pad.w / 2, W - pad.w / 2);
    if (cells.length) { lay(); if (ball) { ball.x = clamp(ball.x / (was || W) * W, R, W - R); ball.y = clamp(ball.y, R, pad.y - R - 1); } }
  }

  // the title's own pixels, one brick each
  function bricks(text) {
    const c = letters(document.createElement('canvas'), [text]), wide = c.width;
    let lines = [text];
    if (W / wide < 11 && /\s/.test(text)) { const two = wrap(text, Math.max(6, Math.ceil(text.length / 2))); letters(c, two); if (c.width < wide) lines = two; }
    letters(c, lines);
    cols = c.width; rows = c.height;
    const d = c.getContext('2d').getImageData(0, 0, cols, rows).data; cells = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const i = (y * cols + x) * 4; if (d[i + 3] < 128 || (d[i] < 20 && d[i + 1] < 20)) continue;      // not the blue drop under the letters
      cells.push({ x, y, c: `rgb(${d[i]},${d[i + 1]},${d[i + 2]})`, up: true, fx: 0, fy: 0 });
    }
    grid = new Map(cells.map((b) => [b.y * cols + b.x, b]));
    // which letter a brick belongs to: what touches is one letter
    for (const b of cells) if (!b.of) { const of = { n: 0, up: 0, bits: [] }, todo = [b]; b.of = of; while (todo.length) { const q = todo.pop(); of.bits.push(q); of.n++; of.up++; for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) { const o = q.x + x >= 0 && q.x + x < cols && grid.get((q.y + y) * cols + q.x + x); if (o && !o.of) { o.of = of; todo.push(o); } } } }
    left = whole = cells.length; lay();
  }
  function lay() {
    cell = Math.max(3, Math.min((W * .88) / cols, (H * .27) / rows, 26));
    gridX = (W - cols * cell) / 2; gridY = clamp(H * .17, 74, 210);
  }

  function serve() { ball = { x: pad.x, y: pad.y - R - pad.h / 2, vx: 0, vy: 0, on: true, wait: 0, squash: 1, blink: 0, tilt: 0, trail: [] }; combo = 0; }
  const speed = () => (H * .62 + W * .13) * (1 + level * .07) * Math.min(1.55, 1 + hits * .016);
  function launch() { if (!ball || !ball.on) return; ball.on = false; const a = (Math.random() - .5) * .7; ball.vx = Math.sin(a) * speed(); ball.vy = -Math.cos(a) * speed(); host.sound.paddle(); told = true; }

  function pop(x, y, text, big = false) { pops.push({ x, y, text, big, t: 0 }); if (pops.length > 8) pops.shift(); }
  function bite(b, vx, vy) {
    b.up = false; b.of.up--; left--; grid.delete(b.y * cols + b.x);
    dust.push({ x: gridX + b.x * cell, y: gridY + b.y * cell, vx: vx * .25 + (Math.random() - .5) * 260, vy: vy * .2 - Math.random() * 220, c: b.c, s: cell, t: 0 });
  }
  function touchBricks() {
    if (fall) return;
    const x0 = Math.floor((ball.x - R - gridX) / cell), x1 = Math.floor((ball.x + R - gridX) / cell), y0 = Math.floor((ball.y - R - gridY) / cell), y1 = Math.floor((ball.y + R - gridY) / cell);
    if (x1 < 0 || y1 < 0 || x0 >= cols || y0 >= rows) return;
    let sx = 0, sy = 0, n = 0;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      if (!grid.has(y * cols + x) || x < 0 || x >= cols) continue;
      const dx = ball.x - (gridX + (x + .5) * cell), dy = ball.y - (gridY + (y + .5) * cell);
      if (dx * dx + dy * dy < R * R) { sx += dx; sy += dy; n++; }
    }
    if (!n) return;
    const reach = R + cell * 1.6, struck = new Set(); let got = 0;
    for (const b of cells) if (b.up) { const dx = ball.x - (gridX + (b.x + .5) * cell), dy = ball.y - (gridY + (b.y + .5) * cell); if (dx * dx + dy * dy < reach * reach) { bite(b, ball.vx, ball.vy); struck.add(b.of); got++; } }
    const l = Math.hypot(sx, sy) || 1, nx = sx / l, ny = sy / l, dot = ball.vx * nx + ball.vy * ny;
    if (dot < 0) { ball.vx -= 2 * dot * nx; ball.vy -= 2 * dot * ny; steady(); }
    combo++; const mult = Math.min(combo, FACES.length), won = got * 10 * mult; score += won;
    // a letter with half of it gone cannot stand
    for (const of of struck) if (of.up && of.up <= of.n * .52) { let x = 0; for (const b of of.bits) { x += b.x; if (b.up) bite(b, 0, 0); } const more = 100 * mult; score += more; pop(gridX + (x / of.n + .5) * cell, gridY + rows * cell * .5, `+${more}`, true); shake = 9; host.sound.crash(); }
    ball.squash = .72; ball.blink = .12; shake = Math.min(9, shake + 2 + got * .12); freeze = got > 9 ? .035 : .015;
    pop(ball.x, ball.y, mult > 1 ? `${won} X${mult}` : `${won}`, mult > 3);
    host.sound.bite(combo); if (!calm) navigator.vibrate?.(got > 9 ? 14 : 7);
    // the last few crumbs are a chore, not a game: they come down by themselves
    if (left <= whole * .14) clear();
  }
  // never so flat that it takes a week to come back
  function steady() { const s = speed(); let l = Math.hypot(ball.vx, ball.vy) || 1; ball.vx *= s / l; ball.vy *= s / l; if (Math.abs(ball.vy) < s * .34) { ball.vy = (ball.vy < 0 ? -1 : 1) * s * .34; ball.vx = Math.sign(ball.vx || 1) * Math.sqrt(s * s - ball.vy * ball.vy); } }

  function clear() {
    for (const b of cells) if (b.up) bite(b, 0, 0);
    level++; const won = 500 * level; score += won; fall = .001;
    pop(W / 2, gridY + rows * cell * .5, `CLEAR +${won}`, true); host.sound.clear(); shake = 10;
  }
  function nextLevel() { host.next(); bricks(host.title()); for (const b of cells) { b.fy = -(H * .5) - Math.random() * H * .3; b.fx = (Math.random() - .5) * 40; } fall = 0; hits = Math.floor(hits / 2); serve(); }

  function lose() {
    host.sound.lost(); if (!calm) navigator.vibrate?.(60);
    balls--; shake = 12; if (balls > 0) return serve();
    on = false; ball = null; const old = best.get(); if (score > old) best.set(score);
    draw(); host.over({ score, best: Math.max(old, score), record: score > old, level, beat });
  }

  function step(dt) {
    time += dt;
    for (const d of dust) { d.t += dt; d.vy += 1100 * dt; d.x += d.vx * dt; d.y += d.vy * dt; } dust = dust.filter((d) => d.y < H + 30 && d.t < 3);
    for (const p of pops) p.t += dt; pops = pops.filter((p) => p.t < .9);
    shake = Math.max(0, shake - dt * 34);
    for (const b of cells) if (b.fy || b.fx) { const e = 1 - Math.exp(-dt * 9); b.fy -= b.fy * e; b.fx -= b.fx * e; if (Math.abs(b.fy) < .3) b.fy = b.fx = 0; }
    const push = (held.r ? 1 : 0) - (held.l ? 1 : 0) || stick.x;
    if (push) pad.to = clamp(pad.x + push * W * dt * 1.5 + pad.v * .02, pad.w / 2, W - pad.w / 2);
    const px = pad.x; pad.x += (pad.to - pad.x) * Math.min(1, dt * (push ? 60 : 38)); pad.v = (pad.x - px) / (dt || 1);
    pad.hit = Math.max(0, pad.hit - dt * 5);
    if (!ball) return;
    ball.squash += (1 - ball.squash) * Math.min(1, dt * 10); ball.blink = Math.max(0, ball.blink - dt);
    ball.tilt += (clamp(ball.vx / (speed() || 1), -1, 1) * .35 - ball.tilt) * Math.min(1, dt * 8);
    if (fall) { fall += dt; if (fall > 1) nextLevel(); }
    if (ball.on) { ball.x = pad.x; ball.y = pad.y - R - pad.h / 2; ball.wait += dt; if (ball.wait > (level || balls < 3 ? 1.1 : 2.2)) launch(); return; }
    const n = Math.max(1, Math.ceil(Math.hypot(ball.vx, ball.vy) * dt / (R * .3)));
    for (let i = 0; i < n; i++) {
      ball.x += ball.vx * dt / n; ball.y += ball.vy * dt / n;
      if (ball.x < R) { ball.x = R; ball.vx = Math.abs(ball.vx); bump(); } else if (ball.x > W - R) { ball.x = W - R; ball.vx = -Math.abs(ball.vx); bump(); }
      if (ball.y < R) { ball.y = R; ball.vy = Math.abs(ball.vy); bump(); }
      if (ball.vy > 0 && ball.y + R > pad.y - pad.h / 2 && ball.y < pad.y + pad.h && Math.abs(ball.x - pad.x) < pad.w / 2 + R * .7) {
        const a = clamp((ball.x - pad.x) / (pad.w / 2 + R * .5), -1, 1) * 1.05 + clamp(pad.v / 4000, -.2, .2), s = speed();
        ball.vx = Math.sin(a) * s; ball.vy = -Math.cos(a) * s; ball.y = pad.y - pad.h / 2 - R;
        hits++; combo = 0; pad.hit = 1; ball.squash = .7; ball.blink = .1; host.sound.paddle(); break;
      }
      touchBricks(); if (!ball) return;
      if (ball.y > H + R * 1.5) { if (fall) { ball.y = H + R * 1.4; ball.vy = -Math.abs(ball.vy); } else return lose(); }
    }
    ball.trail.push(ball.x, ball.y); if (ball.trail.length > 14) ball.trail.splice(0, 2);
  }
  const bump = () => { ball.squash = .85; host.sound.wall(); };

  // the disk's own letters, kept once drawn
  const cache = new Map();
  function text(str, x, y, s, align = 0, alpha = 1) {
    let c = cache.get(str); if (!c) { c = letters(document.createElement('canvas'), [str], { outline: true }); if (cache.size > 90) cache.clear(); cache.set(str, c); }
    g.globalAlpha = alpha; g.drawImage(c, Math.round(x - c.width * s * align), Math.round(y), c.width * s, c.height * s); g.globalAlpha = 1;
  }
  function draw() {
    const jx = calm ? 0 : Math.round(Math.sin(time * 71) * shake), jy = calm ? 0 : Math.round(Math.cos(time * 93) * shake * .7);
    g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H); g.imageSmoothingEnabled = false;
    // the letters are a curtain: the picture comes up as they go
    const shut = left / whole; g.fillStyle = `rgba(0,0,8,${(.16 + shut * .42).toFixed(3)})`; g.fillRect(0, 0, W, H);
    g.translate(jx, jy);
    const s = Math.ceil(cell);
    g.fillStyle = '#0000aa'; for (const b of cells) if (b.up) g.fillRect(Math.round(gridX + b.x * cell + b.fx), Math.round(gridY + b.y * cell + b.fy + cell * .8), s, s);
    for (const b of cells) if (b.up) { g.fillStyle = b.c; g.fillRect(Math.round(gridX + b.x * cell + b.fx), Math.round(gridY + b.y * cell + b.fy), s, s); }
    for (const d of dust) { g.fillStyle = d.c; g.globalAlpha = d.t > 2 ? 3 - d.t : 1; g.fillRect(Math.round(d.x), Math.round(d.y), s, s); } g.globalAlpha = 1;
    // the paddle
    const y = Math.round(pad.y - pad.h / 2 + pad.hit * 5), x = Math.round(pad.x - pad.w / 2), w = Math.round(pad.w), h = Math.round(pad.h);
    g.fillStyle = '#0000aa'; g.fillRect(x + 5, y + 5, w, h); g.fillStyle = pad.hit > .5 ? '#fff' : '#55ffff'; g.fillRect(x, y, w, h);
    g.fillStyle = '#ff55ff'; g.fillRect(x, y, h, h); g.fillRect(x + w - h, y, h, h);
    if (ball) {
      const [ground, ink] = FACES[Math.min(combo, FACES.length) - 1] || FACES[0];
      if (!calm) for (let i = 0; i < ball.trail.length; i += 2) { g.globalAlpha = .05 + i * .018; g.fillStyle = ground; g.beginPath(); g.arc(ball.trail[i], ball.trail[i + 1], R * (.45 + i * .035), 0, TAU); g.fill(); } g.globalAlpha = 1;
      g.save(); g.translate(ball.x, ball.y); g.rotate(ball.tilt); g.scale(1 + (1 - ball.squash) * .6, ball.squash);
      drawMasterBadge(g, 0, 0, R, { ground, ink, squash: ball.blink > 0 ? .12 : 1, grin: 1 + Math.min(combo, 6) * .02 }); g.restore();
    }
    const t = Math.max(2, Math.min(4, Math.round(Math.min(W, H) / 210)));
    for (const p of pops) text(p.text, clamp(p.x, 60, W - 60), p.y - 20 - p.t * 60, p.big ? t + 1 : t, .5, p.t > .6 ? (0.9 - p.t) / .3 : 1);
    g.setTransform(k, 0, 0, k, 0, 0);
    text(spaced(score), 18, 16, t + 1);
    const top = beat && score < beat ? `BEAT ${spaced(beat)}` : best.get() ? `BEST ${spaced(Math.max(best.get(), score))}` : '';
    if (top) text(top, 19, 16 + 11 * (t + 1), t - (t > 2 ? 1 : 0));
    for (let i = 0; i < balls - (ball ? 1 : 0); i++) drawMasterBadge(g, 32 + i * 32, H - 28, 12, { ground: FACES[0][0], ink: '#fff' });
    if (ball && ball.on && !told) text(matchMedia('(pointer: coarse)').matches ? 'DRAG' : 'MOVE', W / 2, pad.y - R * 2 - 60, t + 1, .5, .6 + .4 * Math.sin(time * 9));
    if (paused) text('PAUSED', W / 2, H * .5, t + 3, .5);
  }
  function frame(t) {
    if (!on) return; raf = requestAnimationFrame(frame);
    let dt = Math.min(.05, (t - last) / 1000 || 0); last = t;
    if (paused) return;
    if (freeze > 0 && !calm) { freeze -= dt; return; }
    step(dt); if (on) draw();
  }

  // hands: a mouse points, a thumb drags from wherever it is, keys and the stick push
  let thumb = null;
  box.addEventListener('pointerdown', (e) => { if (!on || e.target.closest('button')) return; e.preventDefault(); if (paused) return api.pause(false); if (e.pointerType === 'mouse') pad.to = clamp(e.clientX, pad.w / 2, W - pad.w / 2); else if (!thumb) { thumb = { id: e.pointerId, x: e.clientX }; } box.setPointerCapture?.(e.pointerId); if (e.pointerType === 'mouse') launch(); });
  box.addEventListener('pointermove', (e) => {
    if (!on || paused) return;
    if (e.pointerType === 'mouse') pad.to = clamp(e.clientX, pad.w / 2, W - pad.w / 2);
    else if (thumb && thumb.id === e.pointerId) { pad.to = clamp(pad.to + (e.clientX - thumb.x) * 1.35, pad.w / 2, W - pad.w / 2); thumb.x = e.clientX; }
  });
  for (const ev of ['pointerup', 'pointercancel']) box.addEventListener(ev, (e) => { if (thumb && thumb.id === e.pointerId) { thumb = null; launch(); } });
  box.addEventListener('click', (e) => e.stopPropagation());
  $('play-x').addEventListener('click', () => api.stop());
  addEventListener('resize', () => { if (on) { size(); draw(); } });
  document.addEventListener('visibilitychange', () => { if (on && document.hidden) api.pause(true); });

  const api = {
    get on() { return on; }, get state() { return { score, balls, level, left, whole, combo, W, H, R, cell, time, ball: ball && { x: ball.x, y: ball.y, on: ball.on }, pad: pad && { x: pad.x, y: pad.y, w: pad.w } }; },
    start(target = 0) {
      on = true; paused = false; beat = target; balls = 3; score = level = combo = hits = 0; dust = []; pops = []; shake = freeze = fall = time = 0; held.l = held.r = false; stick.x = 0; thumb = null; told = false;
      pad = { x: 0, to: 0, y: 0, w: 0, h: 0, v: 0, hit: 0 }; cells = []; W = 0; size(); pad.x = pad.to = W / 2;
      bricks(host.title());
      // they come out of the title he was sitting on
      const r = $('title').getBoundingClientRect(), n = $('title').width, s = r.width / (n || 1);
      if (!calm && r.width) for (const b of cells) { b.fx = r.left + b.x * s - (gridX + b.x * cell); b.fy = r.top + b.y * s - (gridY + b.y * cell); }
      serve(); last = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
    },
    pause(v) { paused = v; held.l = held.r = false; last = 0; draw(); },
    stop() { if (!on) return; on = false; cancelAnimationFrame(raf); if (score > best.get()) best.set(score); host.quit(); },
    key(e, down) {
      const c = e.key.toLowerCase();
      if (c === 'arrowleft' || c === 'a') held.l = down; else if (c === 'arrowright' || c === 'd') held.r = down;
      else if (!down) return; else if (c === 'escape') return api.stop(); else if (c === 'p') return api.pause(!paused); else if (paused) return api.pause(false); else if (c === ' ' || c === 'enter' || c === 'arrowup') launch();
    },
    pad(x, a, b) { stick.x = Math.abs(x) > .2 ? x : 0; if (a) { if (paused) api.pause(false); else launch(); } if (b) api.stop(); },
    // for the tests and the tape: play by itself, a frame at a time
    step(dt) { cancelAnimationFrame(raf); if (on) step(dt); if (on) draw(); },
    aim(x) { pad.to = clamp(x, pad.w / 2, W - pad.w / 2); },
  };
  return api;
}
