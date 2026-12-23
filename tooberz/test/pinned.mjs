// The Original River and the Dam Break are finished rivers: people have records and ghosts on them.
//   node test/pinned.mjs
// These are four bots' exact paths over 40 s, taken from v18. Every canyon change shares sim.js,
// water.js and river.js with them, so a difference here means the canyon leaked into an old river.
// Only paste new numbers in when an old river was changed on purpose, and say so in VERSIONS.md.
// (The physics is WASM, so the numbers are the same on every machine.)
import { initPhysics, trace, CLASSIC, DAM_BREAK, suite } from './_game.mjs';

const V18 = [
  [CLASSIC, true, '027875c3f382'], [CLASSIC, false, '748bdd56f283'],
  [DAM_BREAK, true, '9f9f6ac5fa35'], [DAM_BREAK, false, 'cac048960c8b'],
];
const { ok, end } = suite('pinned');
await initPhysics();
for (const [river, rowdy, want] of V18) {
  const got = trace(river, rowdy);
  ok(got === want, `${river.name}, rowdy ${rowdy ? 'on' : 'off'}, replays v18 exactly (${got}, was ${want})`);
}
end();
