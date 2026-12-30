// The call, in bare node: it always lasts a minute, nobody talks over anybody, every answer exists.
import { readFileSync, existsSync } from 'node:fs';
import { CUES, SCRIPT, GATES, END, SHOTS, createCall, step, pilot, verdict, flying } from '../js/hold/call.js';
let ok = 0, bad = 0; const is = (n, c, i = '') => { c ? ok++ : bad++; console.log(c ? '  ok  ' : '  FAIL', n, c ? '' : i); };
const play = (wants, hands = pilot) => { const f = createCall(), said = [], ev = []; let n = 0; while (!f.over && n++ < 9999) { step(f, 1 / 60, hands(f, wants)); for (const e of f.events) { ev.push(e.type); if (e.type === 'say') said.push([f.t, e.k]); } } return { f, said, ev }; };
for (const a of [0, 1, 2]) for (const b of [0, 1, 2, 3]) {
  const { f, said } = play([a, b]); is(`${a} then ${b}: gets what it pressed, and lasts a minute`, f.pressed.join() === `${a},${b}` && f.t === END, f.pressed.join());
  const over = said.filter(([t, k], i) => said[i + 1] && t + CUES[k].t > said[i + 1][0] + 0.05); is(`${a} then ${b}: nobody talks over anybody`, !over.length && said.length === SCRIPT.length, over.join(' '));
}
const still = play([0, 0], () => ({ x: 0, y: 0 })); is('hands off presses nothing', still.f.pressed.join() === '0,0', still.f.pressed.join());
for (const [x, y] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { const { f } = play([], () => ({ x, y })); is(`held in a corner (${x}, ${y}) it still ends`, f.over); }
is('through the sauna door whatever you do', [[1, 1], [-1, 1]].every(([x, y]) => { const f = createCall(); while (f.t < 21) step(f, 1 / 60, { x, y }); return Math.abs(f.x) < 1.5 && Math.abs(f.y - 8.5) < 1.5; }));
is('some hearts for a pilot', play([2, 1]).f.got > 20, play([2, 1]).f.got);
is('every line has its recording', Object.keys(CUES).every((k) => existsSync(new URL(`../audio/hold/${k}.mp3`, import.meta.url))));
is('the rings can be reached', GATES.every((g) => g.at.every((o) => Math.abs(o.x) < 15 && o.y > 7 && o.y < 25)));
is('it ends on the question', SCRIPT.at(-1)[1] === 'which' && SHOTS.at(-1)[1] === 'kitchen');
is('the verdict reads', verdict({ pressed: [2, 1] }) === 'You pressed 2, then 1.' && verdict({ pressed: [0, 3] }) === 'You pressed nothing, then pressed 3.' && verdict({ pressed: [1, 0] }) === 'You pressed 1, then pressed nothing.');
console.log(`${ok} ok, ${bad} failed`); process.exit(bad ? 1 : 0);
