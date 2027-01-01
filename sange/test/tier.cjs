// The picture gives way when the machine cannot keep up, and quickly; and it does not go back and forth.
const assert = require('node:assert/strict'), path = require('node:path'), { launch, open } = require('./kit.cjs');
(async () => {
  const { createTier, begin, LEVELS } = await import(path.join(__dirname, '../tier.js')), fair = [100, 72, 55, 36, 20];          // how much each level costs, of a hundred
  // a machine that takes `full` ms for the whole picture, on a glass that shows one every 16.7 and never sooner
  const night = (full, at, secs, never = 0) => { const seen = [], t = createTier({ at, onStep: i => seen.push([+(now / 1000).toFixed(1), i]) }); let now = 0; while (now < secs * 1000) { const ms = Math.max(never, Math.ceil(full * fair[t.at] / 100 / 16.7) * 16.7); now += ms; t.feed(ms); } return { seen, at: t.at, locked: t.locked }; };
  const bad = night(66, 0, 200); console.log('four times too slow', JSON.stringify(bad)); assert(bad.at >= 3 && bad.seen[1][0] < 6, 'it comes down within six seconds'); assert(bad.seen.length <= 6, 'and does not hunt up and down');
  const good = night(9, 2, 200); console.log('quick', JSON.stringify(good)); assert.equal(good.at, 0);
  const low = night(9, 1, 60, 33.4); console.log('low power', JSON.stringify(low)); assert(low.locked && low.at === 2);
  for (const k in LEVELS) assert(begin(LEVELS[k], 2, 3) === 0 && begin(LEVELS[k], 2, 30) >= 3 && begin(LEVELS[k], 2, 200) === 4, k);
  // and on the page each level is really less picture
  const b = await launch(); try { const p = await open(b, { w: 1194, h: 834, dpr: 2, tablet: true, seam: `window.levels = () => { const R = __place.renderer, out = []; for (let i = 0; i < 5; i++) { tier.pick(i); const T = R.info; let ms = 0; const r = R.render; R.render = (s, c) => { if (s === __place.scene) ms = R.getRenderTarget().samples; }; __place.shoot(1); R.render = r; out.push([canvas.width * canvas.height, ms]); } return { out, slate: __place.slate }; };` });
    const r = await p.evaluate(() => levels()); console.log(JSON.stringify(r)); assert(r.slate); for (let i = 1; i < 5; i++) assert(r.out[i][0] < r.out[i - 1][0] * .8, 'fewer dots at ' + i); assert(r.out[0][0] < 3.1e6 && r.out[4][1] === 0);
    const w = await p.evaluate(() => { document.getElementById('picBtn').click(); const a = [document.getElementById('picBtn').textContent, canvasSize()]; return a; function canvasSize() { const c = document.querySelector('canvas'); return c.width * c.height; } }); console.log(JSON.stringify(w)); assert.equal(w[0], 'Picture: smooth'); assert.deepEqual(p.errors, []); } finally { await b.close(); }
  console.log('ok: a picture this machine can draw');
})().catch(e => { console.error(e); process.exit(1); });
