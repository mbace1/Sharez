// The game's own modules, at the token the game itself uses. A test that typed its own
// ?v= would load a SECOND copy of river.js and water.js beside the sim's, and test that one.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

export const TOKEN = /river\.js(\?v=\d+)/.exec(readFileSync(new URL('../js/sim.js', import.meta.url), 'utf8'))[1];
export const load = name => import(`../js/${name}.js${TOKEN}`);

export const { Sim, initPhysics, DT, noInput, TUNE, WEAPONS, WEAPON_IDS } = await load('sim');
export const { Water } = await load('water');
export const River = await load('river');
export const { CLASSIC, DAM_BREAK, WHITEWATER } = River;
export const { Fear, MOODS } = await load('fear');
export const { daylight } = await load('daylight');
export const { notes, LOOP } = await load('music');

// node test/x.mjs [section...]: all of it, or only the named parts while you work on one
export function suite(name) {
  const only = process.argv.slice(2);
  let fails = 0, n = 0;
  return {
    ok(c, msg) { n++; if (!c) { fails++; console.log('  FAIL ' + msg); } },
    async part(id, f) { if (!only.length || only.includes(id)) { const t = performance.now(); await f(); console.log(`  ${id} ${((performance.now() - t) / 1000).toFixed(1)} s`); } },
    end() { console.log(fails ? `\n${fails} of ${n} FAILED` : `\nall ${n} ${name} checks passed`); process.exit(fails ? 1 : 0); },
  };
}

export const bots = n => Array.from({ length: n }, () => ({ bot: true }));

// 40 seconds of four bots, as one short string: every rider's exact place, three times a second
export function trace(river, rowdy) {
  const s = new Sim({ seed: 7, players: bots(4), countdown: 0, river, rowdy }), h = createHash('sha1');
  for (let k = 0; k < 2400; k++) {
    s.step(); s.events.length = 0;
    if (k % 20 === 0) for (const t of s.tubers) { const p = t.rider.translation(); h.update(`${p.x},${p.y},${p.z};`); }
  }
  s.free();
  return h.digest('hex').slice(0, 12);
}
