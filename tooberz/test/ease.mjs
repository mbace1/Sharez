// The automatic picture detail (js/ease.js): who it helps, who it leaves alone, and that no step is a freeze in a race.
//   node test/ease.mjs
import { Ease, LADDER } from '../js/ease.js';
let bad = 0; const ok = (on, what) => { console.log((on ? '  ok   ' : '  FAIL ') + what); if (!on) bad++; };
const run = (cost, phone = false, races = 4) => { const e = new Ease(phone), out = []; let mid = false;
  for (let r = 0; r < races; r++) { if (r) e.begin(); const at = e.now.post; for (let t = 0; t < 90000;) { const ms = cost(e.now); t += ms; e.tick(ms); if (e.now.post !== at) mid = true; } out.push(e.level); }
  return { e, out, mid }; };
ok(run(() => 16).out.every(l => l === 0), 'a computer that keeps up is left alone');
ok(run(() => 33).out.every(l => l === 0), 'so is a screen that only shows thirty a second');
const weak = run(n => 10 + 20 * n.res * n.res + 6 * n.post); ok(weak.out[0] > 0 && weak.e.now.post === 1, `a weak one gets a plainer picture (step ${weak.out[0]})`);
const poor = run(n => 15 + 60 * n.res * n.res + 15 * n.post); ok(poor.e.now.post === 0, 'a very weak one ends up without the finishing passes');
ok(!poor.mid && !weak.mid, 'and never loses them in the middle of a race, which would make every shader over again');
const phone = run(n => 12 + 25 * n.res * n.res, true); ok(phone.out[0] > 0 && phone.out[0] < LADDER.phone.length, `a weak phone gets one too (step ${phone.out[0]})`);
process.exit(bad ? 1 : 0);
