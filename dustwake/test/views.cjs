// views.cjs — the bot plays a chapter once in each view, and the lens is watched at every step:
//   it is never in the ground, a rock, a wall, a barrel or a dredger;
//   what it shows is never one brown wall from edge to edge;
//   he is never out of sight for more than a moment.
// Changing view is tried too, at bad moments. Nothing is drawn, so this is quick.
// node dustwake/test/views.cjs [chapter[,chapter] | all] [third|first|high] [wide|upright]
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '../..'), ALL = ['breakdown', 'mainstreet', 'pumpline', 'boneyard', 'quarry', 'mother', 'holdout'], chapters = process.argv[2] === 'all' ? ALL : (process.argv[2] || 'breakdown,mainstreet').split(','), views = process.argv[3] ? [process.argv[3]] : ['third', 'first', 'high'], shapes = { wide: { width: 480, height: 270 }, upright: { width: 270, height: 585 } }, shape = shapes[process.argv[4]] || shapes.wide;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });

/** in the page: every step, put the lens where the game would and look round it */
function watch(view, shuffle) {
  const G = window.__dw, step = G.step, ph = G.physics, R = ph.RAPIER, W = ph.world, ball = new R.Ball(0.10), Q = { x: 0, y: 0, z: 0, w: 1 }, DT = 1 / 60, none = { x: 0, y: 0, used: false }, V = () => new G.THREE.Vector3(), o = V(), d = V(), c = G.camera, S = { n: 0, bad: {}, first: {}, hid: 0, hidMax: 0, hidAll: 0, hidAt: '', wall: 0, rays: 0, raysMax: 0, ms: 0, near: 99, jump: 0, jumpAt: '' }, last = V(), was = V(); let had = false, clock = 0, turnV = 0;
  G.setFp = () => {}; G.setView(view, true); G.cam.snap();
  const who = (h) => ph.owner.get(h.handle), solid = (h) => { const w = who(h); if (!w || w.kind === 'player' || w.kind === 'rag') return false; const T = w.thing; return !(T && (T.held || T.swallowed || T.gone)); }, big = (h) => { if (!solid(h)) return false; const w = who(h), T = w.thing; return w.kind !== 'post' && w.kind !== 'worm' && !(T && T.kind !== 'piece' && (T.r || 0) < 0.9) && !(G.view === 'high' && T && T.kind === 'piece'); };
  const seg = (a, b, f) => { d.subVectors(b, a); const L = d.length(); d.divideScalar(L); const h = W.castRay(new R.Ray(a, d), L, true, undefined, undefined, undefined, undefined, f); return h ? (h.timeOfImpact ?? h.toi) : Infinity; };
  const say = (k) => { S.bad[k] = (S.bad[k] || 0) + 1; const P = G.player; S.first[k] ||= `${P.x.toFixed(1)},${P.y.toFixed(1)},${P.z.toFixed(1)} lens ${c.position.x.toFixed(1)},${c.position.y.toFixed(1)},${c.position.z.toFixed(1)} t ${clock.toFixed(1)} ${G.view} k ${G.cam.k.toFixed(2)}`; };
  G.step = (n = 1, dt = DT) => { for (let i = 0; i < n; i++) { step(1, dt); if (!G.player || G.info().state !== 'play') { had = false; continue; } const P = G.player, t0 = performance.now(); clock += dt; if (shuffle && (turnV += dt) > 1.7) { turnV = 0; G.setView(['third', 'first', 'high'][(Math.random() * 3) | 0]); }
    G.cam.intro = null; G.cam.turn(none, dt, P); G.cam.place(1, dt, P, G.rig); S.ms += performance.now() - t0; S.n++; S.rays += G.cam.rays; S.raysMax = Math.max(S.raysMax, G.cam.rays); const p = c.position, fp = G.cam.view === 'first' && P.alive && !P.takenBy && !P.down;
    if (![p.x, p.y, p.z, c.quaternion.x, c.fov].every(Number.isFinite)) { say('not a number'); continue; }
    if (p.y < G.land.height(p.x, p.z) + 0.08) say('under the sand'); const hit = W.intersectionWithShape(p, Q, ball, undefined, undefined, undefined, undefined, solid); if (hit) { const w = who(hit); say(`in a ${w.thing ? w.thing.type || w.thing.kind : w.kind}`); }
    // nine looks through the frame: all of them ending at arm's length is a picture of nothing
    let far = 0; for (const x of [-0.8, 0, 0.8]) for (const y of [-0.7, 0, 0.7]) { o.set(x, y, 0.5).unproject(c); d.subVectors(o, p).normalize().multiplyScalar(1.3).add(p); if (seg(p, o.copy(d), solid) === Infinity) far++; } S.wall = far < 2 ? S.wall + dt : 0; if (S.wall > 0.25) say('a wall fills the picture');
    if (!fp && P.alive && !P.takenBy) { let see = 0; for (const h of [1.6, 1.1, 0.5]) { o.set(P.x, P.y + h * (P.sneaking ? 0.75 : 1) - P.sink * 0.8, P.z); const e = o.clone(); if (seg(p.clone(), e, big) >= p.distanceTo(e) - 0.4) see++; } S.near = Math.min(S.near, p.distanceTo(o)); S.hid = see ? 0 : S.hid + dt; if (!see) S.hidAll++; if (S.hid > S.hidMax) { S.hidMax = S.hid; S.hidAt = `${P.x.toFixed(1)},${P.y.toFixed(1)},${P.z.toFixed(1)} lens ${p.x.toFixed(1)},${p.y.toFixed(1)},${p.z.toFixed(1)}`; } } else S.hid = 0;
    if (had && G.cam.k >= 1 && !fp && P.alive && !P.takenBy && G.cam.boom) { const j = p.distanceTo(last); if (j > S.jump && was.distanceTo(P) < 0.5) { S.jump = j; S.jumpAt = `${P.x.toFixed(1)},${P.z.toFixed(1)}`; } } last.copy(p); was.set(P.x, P.y, P.z); had = true; } };
  window.SEEN = S;
}
let bad = 0; const ok = (yes, what) => { console.log(`${yes ? 'ok  ' : 'FAIL'}  ${what}`); if (!yes) bad++; };
(async () => {
  await new Promise((r) => server.listen(0, r)); const guess = ['/usr/bin/google-chrome', '/opt/pw-browsers/chromium'].find((p) => fs.existsSync(p) && fs.statSync(p).isFile()), exe = process.env.CHROMIUM || (fs.existsSync(chromium.executablePath()) ? undefined : guess), bot = fs.readFileSync(path.join(__dirname, 'bot.js'), 'utf8');
  const browser = await chromium.launch({ executablePath: exe, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const id of chapters) for (const view of [...views, ...(process.argv[3] ? [] : ['mixed'])]) {
    const c = await browser.newContext({ viewport: shape }), p = await c.newPage(), errors = []; p.on('pageerror', (e) => errors.push(e.message)); await p.goto(`http://127.0.0.1:${server.address().port}/dustwake/?debug&hold&quality=low&chapter=${id}`); await p.waitForFunction(() => window.__dw && window.__dw.ready, null, { timeout: 400000 }); await p.evaluate(bot);
    await p.evaluate(`(${watch})('${view === 'mixed' ? 'third' : view}', ${view === 'mixed'})`); const log = await p.evaluate((k) => PLAYS[k](), id).catch((e) => `threw ${e.message}`), S = await p.evaluate(() => SEEN); await c.close();
    const what = Object.entries(S.bad).map(([k, n]) => `${k} x${n} (${S.first[k]})`).join('; '), name = `${id}, ${view}`;
    ok(S.n > 600 && !errors.length && !/^threw/.test(log), `${name}: played ${(S.n / 60).toFixed(0)} s${errors.length ? ` ${errors[0]}` : ''}${/^threw/.test(log) ? log.slice(-200) : ''}`); ok(!what, `${name}: the lens is never inside anything ${what}`);
    if (view !== 'first') ok(S.hidMax < 0.8, `${name}: he is never lost for long (at most ${S.hidMax.toFixed(2)} s${S.hidMax ? ` at ${S.hidAt}` : ''}, ${(100 * S.hidAll / S.n).toFixed(1)}% in all)`); console.log(`        rays ${(S.rays / S.n).toFixed(1)} a picture, ${S.raysMax} at most; ${(S.ms / S.n).toFixed(3)} ms; nearest ${S.near.toFixed(2)} m; biggest step ${S.jump.toFixed(2)} m at ${S.jumpAt}`);
  }
  await browser.close(); server.close(); console.log(bad ? `\n${bad} failed` : '\nall good'); process.exitCode = bad ? 1 : 0;
})().catch((e) => { console.error(e); process.exit(1); });
