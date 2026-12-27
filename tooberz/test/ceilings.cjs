// js/ceilings.js is true: what hangs low over the middle of each tour river, measured off what is really drawn there.
//   NODE_PATH=$(npm root -g) node test/ceilings.cjs [river ...]      (--write to measure them all again, after a look changes)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), root = path.join(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
const ARGS = process.argv.slice(2).filter(a => a !== '--write'), WRITE = process.argv.includes('--write'), RIVERS = ARGS.length ? ARGS : ['kalja-kellunta', 'dinosaur-valley', 'the-nile', 'vang-vieng', 'west-coast', 'flooded-town', 'the-big-falls']; let bad = 0; const ok = (on, what) => { console.log((on ? '  ok   ' : '  FAIL ') + what); if (!on) bad++; };
(async () => {
  const server = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(e ? '' : d); }); });
  await new Promise(r => server.listen(0, r)); const base = `http://localhost:${server.address().port}/tooberz/`;
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const found = {};
  for (const river of RIVERS) {
    const p = await (await browser.newContext({ viewport: { width: 320, height: 180 }, deviceScaleFactor: 1 })).newPage(); p.setDefaultTimeout(60000);
    await p.goto(base + '?seed=3&course=' + river); await p.waitForFunction(() => window.__tz?.mode === 'lobby', null, { polling: 100 });
    await p.evaluate(() => __tz.debug.start(['kb1'], 7)); await p.waitForFunction(() => __tz.mode === 'play' && !__tz.view.warming, null, { polling: 100 });
    const now = found[river] = await p.evaluate(() => { const { view, sim, R } = __tz, low = new Map(), cell = new Map();  view.course.updateMatrixWorld(true); const v = view.camera.position.clone(), A = v.clone(), B = v.clone(), C = v.clone(), T = v.clone();
  view.course.traverse(o => { if (!o.isMesh || o.isSkinnedMesh || !o.geometry.attributes.position) return; const g = o.geometry, P = g.attributes.position, I = g.index, n = (I ? I.count : P.count) / 3, M = o.isInstancedMesh ? o.count : 1; if (P.usage === 35048) return; const m = o.matrixWorld.clone(), im = o.matrixWorld.clone();
   for (let q = 0; q < M; q++) { if (o.isInstancedMesh) { o.getMatrixAt(q, im); m.multiplyMatrices(o.matrixWorld, im); } for (let i = 0; i < n; i++) { const a = I ? I.getX(i * 3) : i * 3, b = I ? I.getX(i * 3 + 1) : i * 3 + 1, c = I ? I.getX(i * 3 + 2) : i * 3 + 2; A.fromBufferAttribute(P, a).applyMatrix4(m); B.fromBufferAttribute(P, b).applyMatrix4(m); C.fromBufferAttribute(P, c).applyMatrix4(m);
     if (Math.max(A.y, B.y, C.y) < R.surfY(-A.z) + .3) continue; for (const [x, y] of [[0, 0], [1, 0], [0, 1], [.33, .33], [.5, 0], [0, .5], [.5, .5]]) { T.set(A.x + (B.x - A.x) * x + (C.x - A.x) * y, A.y + (B.y - A.y) * x + (C.y - A.y) * y, A.z + (B.z - A.z) * x + (C.z - A.z) * y); const s = -T.z; if (s < 5 || s > R.LENGTH) continue; if (Math.abs(T.x - R.cx(s)) > R.halfW(s) * .55) continue; const h = T.y - R.surfY(s); if (h < .3 || h > 5.6) continue; const k = Math.round(s / 1.5) + ':' + Math.round(T.x - R.cx(s)); if (!(cell.get(k) <= h)) cell.set(k, h); } } } });
  for (const [k, h] of cell) if (h >= 2.7) { const at = Math.round(k.split(':')[0] * 1.5 / 6) * 6; if (!(low.get(at)?.[0] <= h)) low.set(at, [h]); }      // what stands in the water is not over it
      return [...low].sort((a, b) => a[0] - b[0]).map(([s, [h]]) => [s, Math.round(h * 10) / 10]); });
    if (!WRITE) { const was = await p.evaluate(async id => (await import('./js/ceilings.js?v=29')).CEILINGS[id] || [], river), H = l => new Map(l), a = H(was), b = H(now), off = [...new Set([...a.keys(), ...b.keys()])].filter(s => Math.abs((a.get(s) ?? 9) - (b.get(s) ?? 9)) > .35);
      ok(!off.length, `${river}: ${now.length} low places, as written down ${off.length ? '(not at ' + off.map(s => `${s}: ${a.get(s)} is ${b.get(s)}`).join(', ') + ')' : ''}`); }
    await p.context().close();
  }
  if (WRITE) fs.writeFileSync(path.join(__dirname, '..', 'js', 'ceilings.js'), `// WHAT HANGS LOW OVER THE MIDDLE OF A RIVER: [metres down it, metres over the water], every six metres. Measured, never
// typed: node test/ceilings.cjs --write. The lens stays under them (view.js, _chase).
export const CEILINGS = {
${Object.entries(found).map(([k, l]) => `  '${k}': ${JSON.stringify(l)},`).join('\n')}
};
const NEAR = 3.4, FAR = 9, CLEAR = .5;
/** how high over the water a lens may be at s, so that it passes under what is there and is on its way down before it */
export function ceiling(id, s) {
  let top = 99; for (const [at, h] of CEILINGS[id] || []) { const d = Math.abs(at - s); if (d < FAR) top = Math.min(top, h - CLEAR + Math.max(0, d - NEAR) * .8); } return top;
}
`);
  await browser.close(); server.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
