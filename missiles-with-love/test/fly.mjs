// node missiles-with-love/test/fly.mjs — the flight, by itself and with three pilots
import { createFlight, fly, pilot as auto, under, at, tree, TOWNS, SPOTS } from '../js/flysim.js?v=1';
import { createRadio, nextLine, CUES, clearance } from '../js/radio.js?v=1';
import { ORDER, LAYERS } from '../js/layers.js?v=1';
let ok = 0, bad = 0; const is = (n, c, i = '') => { c ? ok++ : bad++; console.log(c ? '  ok  ' : '  FAIL', n, c ? '' : i); };
const u = (lon, lat) => under(...at(lon, lat)), D = 1 / 60;
is('Ladoga is a lake, Lahti is Finland, Umea is not, the Gulf is sea', u(31.5, 60.9) === 4 && u(25.9, 60.95) === 1 && u(19.5, 64.2) === 3 && u(26, 59.9) === 0 && u(35, 60.5) === 2, [u(31.5, 60.9), u(25.9, 60.95), u(19.5, 64.2), u(26, 59.9), u(35, 60.5)].join());
is('every town stands on Finnish ground', TOWNS.every(([, a, b]) => u(a, b) === 1), TOWNS.filter(([, a, b]) => u(a, b) !== 1).join(' | '));
let n = 0; for (let i = -40; i < 40; i++) for (let j = -40; j < 40; j++) if (tree(i, j)) n++; is('there are woods', n > 1200 && n < 4000, n);

const f0 = createFlight(); is('every fisherman is on water, every camp and depot on land', f0.places.every((s) => s.kind === 'fisher' ? under(s.x, s.z) === 4 : [1, 2].includes(under(s.x, s.z))), f0.places.filter((s) => s.kind === 'fisher' ? under(s.x, s.z) !== 4 : ![1, 2].includes(under(s.x, s.z))).map((s) => s.name + under(s.x, s.z)).join(' | '));
is('no two places stand on each other', f0.places.every((a, i) => f0.places.every((b, j) => i === j || Math.hypot(a.x - b.x, a.z - b.z) > 95)), f0.places.flatMap((a, i) => f0.places.filter((b, j) => j > i && Math.hypot(a.x - b.x, a.z - b.z) <= 95).map((b) => a.name + '/' + b.name)).join(' | '));

function pilot(o = {}, layer = 'summer') {
  const f = createFlight({ layer }); let lost = 0, trees = 0; const kinds = {}, late = [];
  for (let k = 0; k < 60 * 600 && f.mode !== 'over'; k++) {
    late.push(o.idle ? {} : auto(f, o)); fly(f, D, late.length > (o.late || 0) ? late.shift() : {}); if (![f.x, f.y, f.z, f.h, f.p].every(Number.isFinite)) throw new Error('not a number');
    for (const e of f.events) { if (e.type === 'lost') lost = f.t; if (e.type === 'tree') trees++; if (e.type === 'place') kinds[e.s.kind] = (kinds[e.s.kind] || 0) + 1; }
  }
  return { mode: f.mode, end: f.end, got: f.got, score: f.score, secs: Math.round(f.t), lost: +lost.toFixed(1), trees, friends: f.best - 1, ...kinds };
}
const hands = { asleep: { idle: true }, wobbly: { wobble: 0.6 }, fair: { wobble: 0.3 }, clumsy: { wobble: 0.7, low: 44, late: 20, gain: 1.1 }, low: { low: 15 }, sharp: { boost: true }, home: { home: true } }, all = {};
for (const l of ORDER) { const T = all[l] = Object.fromEntries(Object.entries(hands).map(([k, o]) => [k, pilot(o, l)])); console.log(LAYERS[l].name); console.table(T); }
const every = (fn) => ORDER.every((l) => fn(all[l]));
is('it stops answering over Ladoga, soon', every((T) => T.fair.lost > 4 && T.fair.lost < 7));
is('nobody flies for more than a minute', every((T) => Object.values(T).every((t) => t.secs <= 53)));
is('every flight ends', every((T) => Object.values(T).every((t) => t.mode === 'over')));
is('doing nothing delivers next to nothing', every((T) => T.asleep.got <= 3));
is('a clumsy pilot still delivers something, a fair one far more', every((T) => T.clumsy.got >= 2 && T.clumsy.got <= 20 && T.fair.got > T.clumsy.got));
is('it can go home', every((T) => T.home.end === 'home'));
is('flying low means trees', every((T) => T.low.trees > 0));
{ const { existsSync } = await import('node:fs'); is('every line has its recording', Object.keys(CUES).every((k) => existsSync(new URL(`../audio/radio/${k}.mp3`, import.meta.url))));
  for (const l of ORDER) { const r = createRadio(l), said = []; let t = 2.4; while (t < 32) { const k = nextLine(r, t, t > 18 ? ['camp', 'depot'] : []); if (k) said.push([k, t]); t += k ? CUES[k].t + (CUES[k].who === 'fi' ? 2 : 0.35) : 0.1; } const names = said.map((x) => x[0]), sorry = names.findIndex((k) => k.startsWith('sorry'));
    is(`${l}: Finland asks twice, then control only apologises, and all of it fits`, sorry >= 2 && names.slice(0, sorry).every((k) => k.startsWith('fi')) && names.slice(sorry).every((k) => k.startsWith('sorry')) && names.at(-1) === 'sorry4' && said.every(([k, t]) => t + CUES[k].t <= 32.6), said.map(([k, t]) => `${k}@${t.toFixed(1)}`).join(' ')); }
  is('they stop counting after twelve', clearance(12) === 'clear12' && clearance(13) === 'clearmany' && [7, 8, 9, 10, 11, 12, 13].every((n) => CUES[clearance(n)])); }
console.log(`${ok} ok, ${bad} failed`); process.exit(bad ? 1 : 0);
