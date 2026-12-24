// look.mjs: stick figures of a take, to choose from. node look.mjs out.json cmu:127_06 [step] [a b]
import fs from 'node:fs';
import { take, joints, PARENT } from './take.mjs';
const [out, what, step = 0.1, a = 0, b = 1e9] = process.argv.slice(2), T = take(what, +a, +b, 60), k = Math.max(1, Math.round(step * 60)), F = [];
for (let f = 0; f < T.n; f += k) F.push({ t: +a + f / 60, p: joints(T, f).map((v) => [v.x, v.y, v.z]) });
fs.writeFileSync(out, JSON.stringify({ name: what, secs: T.secs, parent: PARENT, frames: F })); console.log(what, T.secs.toFixed(2) + 's');
