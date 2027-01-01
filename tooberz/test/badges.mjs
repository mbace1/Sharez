// THE BADGES (js/badges.js): what earns one, and that it stays. No browser.   node test/badges.mjs
import { load, suite } from './_game.mjs';
const box = new Map(); globalThis.localStorage = { getItem: k => box.get(k) ?? null, setItem: (k, v) => box.set(k, String(v)) };
const asked = []; let who = null; globalThis.patch = { has: f => f === 'achievements', getPlayer: async () => who, achievements: async () => [{ key: 'boo', unlockedAt: 1 }], unlock: async (id, o) => { asked.push([id, o.volume]); return true; } };
box.set('tooberz:badges', '{"have":["boo","nonsense",7,"boo"],"seen":"x"}');
const { BADGES, home, earn, have, count, been, hand, volume } = await load('badges'), { ok, end } = suite('badge'), race = o => home({ place: 4, swims: 1, dunks: 0, rivals: 7, last: false, ...o }).join(), rest = () => new Promise(r => setTimeout(r, 5));
ok(BADGES.length === 12 && new Set(BADGES.map(b => b.id)).size === 12 && BADGES.every(b => /^[a-z-]+$/.test(b.id) && b.name.length <= 16 && b.say.length <= 44 && b.art.startsWith('<svg')), 'twelve of them, each with a name, a line and a picture');
ok(count() === 1 && have('boo') && !have('nonsense'), 'rubbish in the drawer is thrown out, and what was earned is not');
ok(race({}) === 'got-there', 'getting there is worth something'); ok(race({ swims: 0 }) === 'got-there,bone-dry', 'so is staying dry'); ok(race({ swims: 6 }) === 'got-there,submarine', 'and so is the opposite');
ok(race({ place: 1 }) === 'got-there,top-can' && race({ place: 1, rivals: 2 }) === 'got-there', 'a win counts against three or more'); ok(race({ place: 1, last: true }) === 'got-there,top-can,comeback' && race({ last: true }) === 'got-there', 'a comeback is last and then first'); ok(race({ dunks: 5 }) === 'got-there,splash-damage', 'five in the water');
ok(earn('payback')?.name === 'Payback' && earn('payback') === null && earn('made-up') === null && count() === 2, 'each of them once'); ok(JSON.parse(box.get('tooberz:badges')).have.join() === 'boo,payback', 'and it is written down');
await rest(); ok(!asked.length, 'nobody signed in: the page is told nothing'); who = { id: 1 }; volume(() => .5); earn('duck-off'); await rest(); ok(asked.join() === 'duck-off,0.5', 'signed in: it is, as loud as the game is');
asked.length = 0; await hand(); ok(asked.map(a => a[0]).join() === 'payback,duck-off' && asked.every(a => a[1] === 0), 'what came before is handed over quietly, once');
ok(![1, 2, 3].map(i => been('r' + i, ['r1', 'r2', 'r3', 'r4'])).some(Boolean) && !been('r1', ['r1', 'r2', 'r3', 'r4']) && been('r4', ['r1', 'r2', 'r3', 'r4']), 'every river, in any order, some of them twice');
globalThis.patch = { has() { throw 1; } }; earn('flat-spin'); await rest(); globalThis.patch = undefined; earn('submarine'); await rest(); await hand(); ok(count() === 5, 'a page without a drawer, or with a broken one, makes no difference');
end();
