// TUBES TO EARN (js/skins.js): what a medal is worth, and that nobody can wear what they have not got.   node test/skins.mjs
import { load, suite } from './_game.mjs';
const kept = new Map(); globalThis.localStorage = { getItem: k => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)) };
const { SKINS, after, earned, picture, toCome, wear, worn } = await load('skins'), { ok, part, end } = suite('skins');
await part('skins', () => {
  ok(earned(0).length === 1 && earned(21).length === SKINS.length && SKINS.every((s, i) => !i || s.need > SKINS[i - 1].need), 'nothing to begin with, and all of them for all twenty-one medals');
  ok(toCome(0).id === 'candy' && toCome(1).id === 'bee' && toCome(21) === null, 'the next one is always known');
  ok(worn(0).id === 'classic', 'classic until you choose'); wear('gold'); ok(worn(5).id === 'classic' && worn(21).id === 'gold', 'gold without the medals is classic'); wear('no-such-tube'); ok(worn(21).id === 'classic', 'and so is nonsense');
  const seen = new Set(); for (let i = 0; i < 4; i++) { const s = after(6); seen.add(s.id); wear(s.id); } ok(seen.size === earned(6).length && seen.size === 4, `round and round what you have (${[...seen]})`);
  ok(new Set(SKINS.map(s => picture(s, '#ff5fa2'))).size === SKINS.length && SKINS.every(s => !/undefined|NaN|null/.test(picture(s, '#ff5fa2'))), 'every one has a picture of its own');
});
end();
