// PLEASE HOLD: the call, in bare rules. Finland rings launch control about a missile and gets
// a phone menu; the missile is you, and the numbers hang in your way. Nothing here draws.
export const CUES = {
  hi: { who: 'iv', t: 3.86, cues: [[0.08, "Thank you for calling launch control."], [2.11, "Your missile is important to us."]] },
  m1: { who: 'iv', t: 4.37, cues: [[0.08, "If you have sent a missile, press 1."], [2.3, "If you have received a missile, press 2."]] },
  a1: { who: 'iv', t: 2.73, cues: [[0.08, "You have not sent a missile."], [1.81, "Please be honest."]] },
  a2: { who: 'iv', t: 1.93, cues: [[0.08, "Congratulations on your missile!"]] },
  a0: { who: 'iv', t: 3.08, cues: [[0.08, "You have pressed nothing."], [1.53, "That is also an answer."]] },
  q4: { who: 'iv', t: 1.68, cues: [[0.08, "You are number 4 in the queue."]] },
  m2: { who: 'iv', t: 4.77, cues: [[0.08, "To return the missile, press 1."], [1.74, "To keep the missile, press 2."], [3.13, "To hear this again, press 3."]] },
  b1: { who: 'iv', t: 3.89, cues: [[0.08, "Returns are accepted within 14 days."], [2.32, "In the original packaging."]] },
  b2: { who: 'iv', t: 1.79, cues: [[0.08, "Thank you for keeping the missile."]] },
  b3: { who: 'iv', t: 1.41, cues: [[0.08, "This."], [0.88, "Again."]] },
  b0: { who: 'iv', t: 2.56, cues: [[0.08, "You did not answer."], [1.37, "We also do that."]] },
  q5: { who: 'iv', t: 2.04, cues: [[0.08, "You are now number 5 in the queue."]] },
  ringing: { who: 'ru', t: 2.88, cues: [[0.08, "It is ringing."], [1.8, "It will stop."]] },
  hello: { who: 'ru', t: 2.23, cues: [[0.08, "Launch control."], [1.51, "Hello?"]] },
  which: { who: 'ru', t: 0.99, cues: [[0.08, "Which one?"]] },
  fhi: { who: 'fi', t: 3.42, cues: [[0.08, "Hello. This is Finland."], [1.87, "We have your missile."]] },
  fwait: { who: 'fi', t: 2.55, cues: [[0.08, "That is all right."], [1.47, "We can wait."]] },
  fabout: { who: 'fi', t: 2.8, cues: [[0.08, "Hello."], [0.94, "It is about the missile."]] },
};
export const NAME = { iv: 'LAUNCH CONTROL', ru: 'THE OFFICER', fi: 'FINLAND' };

export const END = 60, SPEED = 44;
/** what the camera is looking at, from when */
export const SHOTS = [[0, 'kitchen'], [6.5, 'summer'], [23.2, 'control'], [27.2, 'winter'], [41.8, 'kitchen'], [53.9, 'control'], [57, 'kitchen']];
export const shotAt = (t) => { let i = 0; while (i + 1 < SHOTS.length && SHOTS[i + 1][0] <= t) i++; return i; };
/** who says what, when. A function is an answer: it depends on what was pressed */
export const SCRIPT = [
  [0.9, 'fhi'], [4.6, 'hi'], [9.6, 'm1'], [16.1, (f) => `a${f.pressed[0]}`], [23.9, 'ringing'], [27.6, 'q4'], [30, 'm2'], [37.1, (f) => `b${f.pressed[1]}`],
  [42, 'q5'], [44.5, 'fwait'], [48.5, 'hello'], [51, 'fabout'], [54.7, 'which'],
];
/** when the tune is playing, and when somebody picks up */
export const HOLD = [[8.6, 48]], PICKUP = 48, HANGUP = 56.4;
export const GATES = [
  { t: 15.8, r: 6.4, at: [{ n: 1, x: -8, y: 13, word: 'SENT' }, { n: 2, x: 8, y: 13, word: 'RECEIVED' }] },
  { t: 36.8, r: 5.6, at: [{ n: 1, x: -8, y: 11.5, word: 'RETURN' }, { n: 2, x: 8, y: 11.5, word: 'KEEP' }, { n: 3, x: 0, y: 22.5, word: 'AGAIN' }] },
];
export const SAUNA = 21;
const START = { summer: SHOTS[1][0], winter: SHOTS[3][0] };
/** how far along the strip of country, in each flight */
export const along = (shot, t) => (t - START[shot]) * SPEED;
export const LEN = { summer: along('summer', SHOTS[2][0]), winter: along('winter', SHOTS[4][0]) };

const rnd = (s) => () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
function hearts() { const l = [], add = (shot, a, b, x, y) => { for (let t = a; t < b; t += 0.32) l.push({ shot, t, s: along(shot, t), x: x(t), y: y(t), got: false }); };
  add('summer', 9.6, 13.6, (t) => Math.sin((t - 9.6) * 1.25) * 8, (t) => 13 + Math.sin(t * 1.7) * 3); add('summer', 17.2, 20, (t) => (20 - t) * 2.2 * Math.sin(t * 2), () => 9.5);
  add('winter', 28.6, 34, (t) => -Math.sin((t - 28.6) * 1.1) * 9, (t) => 13 + Math.cos(t * 1.3) * 3.5); add('winter', 38, 41, (t) => Math.sin((t - 38) * 2) * 7, (t) => 13 + (t - 38) * 1.6); return l; }

export function createCall() { return { t: 0, x: 0, y: 14, vx: 0, vy: 0, pressed: [0, 0], next: 0, gate: 0, hearts: hearts(), got: 0, events: [], over: false, rnd: rnd(5) }; }
export const flying = (f) => { const s = SHOTS[shotAt(f.t)][1]; return s === 'summer' || s === 'winter' ? s : null; };

/** one step. `input` is a stick: x right, y up, each -1..1. Everything that happened is in f.events */
export function step(f, dt, input = { x: 0, y: 0 }) {
  f.events.length = 0; if (f.over) return f; const was = f.t, shot0 = shotAt(was); f.t = Math.min(END, f.t + dt); const ev = (type, o = {}) => f.events.push({ type, ...o }), shot = shotAt(f.t);
  if (shot !== shot0) { ev('cut', { to: SHOTS[shot][1], i: shot }); if (flying(f)) { f.x = f.vx = f.vy = 0; f.y = 14; } }
  const fl = flying(f);
  if (fl) {
    let tx = Math.max(-1, Math.min(1, input.x)) * 21, ty = Math.max(-1, Math.min(1, input.y)) * 17;
    const g = GATES.find((q) => q.t > f.t && q.t - f.t < 1.3);                       // nearly through a ring is through a ring
    if (g) for (const o of g.at) { const dx = o.x - f.x, dy = o.y - f.y; if (Math.hypot(dx, dy) < g.r) { tx += dx * 2.2; ty += dy * 2.2; } }
    if (fl === 'summer' && f.t > SAUNA - 1.5 && f.t < SAUNA + 0.5) { const k = Math.min(1, (f.t - SAUNA + 1.5) / 0.7); tx = tx * (1 - k) - f.x * 7 * k; ty = ty * (1 - k) + (8.5 - f.y) * 7 * k; }  // there is one door
    const e = 1 - Math.exp(-6 * dt); f.vx += (tx - f.vx) * e; f.vy += (ty - f.vy) * e; f.x += f.vx * dt; f.y += f.vy * dt;
    if (Math.abs(f.x) > 15) { f.x = Math.sign(f.x) * 15; f.vx = 0; } if (f.y < 7) { f.y = 7; f.vy = Math.max(0, f.vy); } if (f.y > 25) { f.y = 25; f.vy = Math.min(0, f.vy); }
    for (const h of f.hearts) if (!h.got && h.shot === fl && h.t > was && h.t <= f.t && Math.hypot(h.x - f.x, h.y - f.y) < 4.2) { h.got = true; f.got++; ev('heart', { h }); }
  }
  const g = GATES[f.gate]; if (g && f.t >= g.t) { let best = null, d = g.r; for (const o of g.at) { const q = Math.hypot(o.x - f.x, o.y - f.y); if (q < d) { d = q; best = o; } } f.pressed[f.gate++] = best ? best.n : 0; ev('press', { n: best ? best.n : 0, o: best }); }
  const at = (t) => was < t && f.t >= t;
  if (at(SAUNA)) ev('sauna'); if (at(PICKUP)) ev('pickup'); if (at(HANGUP)) ev('hangup'); if (at(58.2)) ev('another'); for (const [a, b] of HOLD) { if (at(a)) ev('tune', { on: true }); if (at(b)) ev('tune', { on: false }); }
  while (SCRIPT[f.next] && f.t >= SCRIPT[f.next][0]) { const k = SCRIPT[f.next++][1]; ev('say', { k: typeof k === 'function' ? k(f) : k }); }
  if (f.t >= END) { f.over = true; ev('over'); }
  return f;
}
/** flies for the film and the tests: wants = the numbers to press */
export function pilot(f, wants = [2, 1]) {
  const g = GATES.find((q) => q.t > f.t && q.t - f.t < 2.4), o = g && g.at.find((q) => q.n === wants[GATES.indexOf(g)]), h = f.hearts.find((q) => q.shot === flying(f) && q.t > f.t + 0.12), a = o || (g ? { x: 0, y: 14 } : h) || { x: 0, y: 14 };
  return { x: Math.max(-1, Math.min(1, (a.x - f.x) * 0.3)), y: Math.max(-1, Math.min(1, (a.y - f.y) * 0.3)) };
}
/** what the end card says about your call */
export const verdict = (f) => { const [a, b] = f.pressed, say = (n) => (n ? `pressed ${n}` : 'pressed nothing'); return a === b ? (a ? `You pressed ${a}. Twice.` : 'You never pressed anything.') : `You ${say(a)}, then ${b && a ? b : say(b)}.`; };
