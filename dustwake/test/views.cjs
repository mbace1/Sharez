// views.cjs — the bot plays a chapter once in each view, and the lens is watched at every step:
//   it is never in the ground, a rock, a wall, a barrel or a dredger;
//   what it shows is never one brown wall from edge to edge;
//   he is never out of sight for more than a moment.
// Changing view is tried too, at bad moments. Nothing is drawn, so this is quick.
// Then sixteen near misses to order, from every side: her head has to be IN the picture, through his own
//   eyes and from above, wide and upright, small one and big one; and he may not shrink to nothing for it.
// node dustwake/test/views.cjs [chapter[,chapter] | all | heads] [third|first|high] [wide|upright]
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '../..'), ALL = ['breakdown', 'mainstreet', 'pumpline', 'boneyard', 'mast', 'quarry', 'mother', 'holdout'], chapters = process.argv[2] === 'heads' ? [] : process.argv[2] === 'all' ? ALL : (process.argv[2] || 'breakdown,mainstreet').split(','), views = process.argv[3] ? [process.argv[3]] : ['third', 'first', 'high'], shapes = { wide: { width: 480, height: 270 }, upright: { width: 270, height: 585 } }, shape = shapes[process.argv[4]] || shapes.wide;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });

/** in the page: every step, put the lens where the game would and look round it */
function watch(view, shuffle) {
  const G = window.__dw, step = G.step, ph = G.physics, R = ph.RAPIER, W = ph.world, ball = new R.Ball(0.10), Q = { x: 0, y: 0, z: 0, w: 1 }, DT = 1 / 60, none = { x: 0, y: 0, used: false }, V = () => new G.THREE.Vector3(), o = V(), d = V(), c = G.camera, S = { n: 0, bad: {}, first: {}, hid: 0, hidMax: 0, hidAll: 0, hidAt: '', wall: 0, rays: 0, raysMax: 0, ms: 0, near: 99, jump: 0, jumpAt: '' }, last = V(), was = V(); let had = false, clock = 0, turnV = 0;
  G.setFp = () => {}; G.setView(view, true); G.cam.snap();
  const who = (h) => ph.owner.get(h.handle), solid = (h) => { const w = who(h); if (!w || w.kind === 'player' || w.kind === 'rag') return false; const T = w.thing; return !(T && (T.held || T.swallowed || T.gone)); }, big = (h) => { if (!solid(h)) return false; const w = who(h), T = w.thing; return w.kind !== 'post' && w.kind !== 'worm' && !(T && T.kind !== 'piece' && (T.r || 0) < 0.9) && !(G.view === 'high' && T && T.kind === 'piece'); };
  const seg = (a, b, f) => { d.subVectors(b, a); const L = d.length(); d.divideScalar(L); const h = W.castRay(new R.Ray(a, d), L, true, undefined, undefined, undefined, undefined, f); S.by = h ? who(h.collider) : null; return h ? (h.timeOfImpact ?? h.toi) : Infinity; };
  const say = (k) => { S.bad[k] = (S.bad[k] || 0) + 1; const P = G.player; S.first[k] ||= `${P.x.toFixed(1)},${P.y.toFixed(1)},${P.z.toFixed(1)} lens ${c.position.x.toFixed(1)},${c.position.y.toFixed(1)},${c.position.z.toFixed(1)} t ${clock.toFixed(1)} ${G.view} k ${G.cam.k.toFixed(2)}`; };
  G.step = (n = 1, dt = DT) => { for (let i = 0; i < n; i++) { step(1, dt); if (!G.player || G.info().state !== 'play') { had = false; continue; } { const L = G.level; if (G.view !== 'first' && L && ((L.moment && L.moment.on) || (L.end && L.end.phase))) { had = false; continue; } } /* a scene has a lens of its own */ const P = G.player, t0 = performance.now(); clock += dt; if (shuffle && (turnV += dt) > 1.7) { turnV = 0; G.setView(['third', 'first', 'high'][(Math.random() * 3) | 0]); }
    G.cam.intro = null; G.cam.turn(none, dt, P); G.cam.place(1, dt, P, G.rig); S.ms += performance.now() - t0; S.n++; S.rays += G.cam.rays; S.raysMax = Math.max(S.raysMax, G.cam.rays); const p = c.position, fp = G.cam.view === 'first' && P.alive && !P.takenBy && !P.down;
    if (![p.x, p.y, p.z, c.quaternion.x, c.fov].every(Number.isFinite)) { say('not a number'); continue; }
    if (p.y < G.land.height(p.x, p.z) + 0.08) say('under the sand'); const hit = W.intersectionWithShape(p, Q, ball, undefined, undefined, undefined, undefined, solid); S.inn = hit ? (S.inn || 0) + 1 : 0; if (hit && !(fp && who(hit).kind === 'worm' && W.intersectionWithShape({ x: P.x, y: P.y + 1, z: P.z }, Q, new R.Ball(0.5), undefined, undefined, undefined, undefined, (h) => who(h) && who(h).kind === 'worm')) && !(who(hit).thing && !who(hit).thing.fixed && S.inn < (fp ? 4 : 3))) { const w = who(hit); say(`in a ${w.thing ? w.thing.type || w.thing.kind : w.kind}`); }
    // (something that swings may touch the lens for two steps of sixty; through his own eyes a loose tin may brush his face for a blink, a dredger that is on top of him is in his eyes too, and he may stare at a wall if he likes)
    // nine looks through the frame: all of them ending at arm's length is a picture of nothing
    let far = 0; for (const x of [-0.8, 0, 0.8]) for (const y of [-0.7, 0, 0.7]) { o.set(x, y, 0.5).unproject(c); d.subVectors(o, p).normalize().multiplyScalar(1.3).add(p); if (seg(p, o.copy(d), solid) === Infinity) far++; } S.wall = far < 2 && !fp && G.cam.k >= 1 ? S.wall + dt : 0; if (S.wall > 0.25 && !fp) say('a wall fills the picture');
    if (!fp && P.alive && !P.takenBy) { let see = 0; for (const h of [1.6, 1.1, 0.5]) { o.set(P.x, P.y + h * (P.sneaking ? 0.75 : 1) - P.sink * 0.8, P.z); const e = o.clone(); if (seg(p.clone(), e, big) >= p.distanceTo(e) - 0.4) see++; } S.near = Math.min(S.near, p.distanceTo(o)); S.hid = see ? 0 : S.hid + dt; if (!see) S.hidAll++; if (S.hid > S.hidMax) { S.hidMax = S.hid; S.hidAt = `${S.by ? (S.by.thing ? S.by.thing.type || S.by.thing.kind : S.by.kind) : '?'}, man ${P.x.toFixed(1)},${P.y.toFixed(1)},${P.z.toFixed(1)} lens ${p.x.toFixed(1)},${p.y.toFixed(1)},${p.z.toFixed(1)}`; } } else S.hid = 0;
    if (had && G.cam.k >= 1 && !fp && P.alive && !P.takenBy && G.cam.boom) { const j = p.distanceTo(last); if (j > S.jump && was.distanceTo(P) < 0.5) { S.jump = j; S.jumpAt = `${P.x.toFixed(1)},${P.z.toFixed(1)} after ${clock.toFixed(1)} s, from ${last.x.toFixed(0)},${last.y.toFixed(0)},${last.z.toFixed(0)} to ${p.x.toFixed(0)},${p.y.toFixed(0)},${p.z.toFixed(0)}`; } } last.copy(p); was.set(P.x, P.y, P.z); had = true; } };
  window.SEEN = S;
}
/** in the page: sixteen near misses, the same ones every time, and what was in the frame for the 0.8 s after she broke the sand */
function heads(view) {
  const G = window.__dw, P = G.player, C = G.camera, L = G.land, W = G.world, V = () => new G.THREE.Vector3(), v = V(), a = V(), none = { x: 0, y: 0, used: false }, out = [];
  const dice = (n) => { let s = (n * 2654435761 + 12345) >>> 0; Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  // the widest piece of open sand there is
  let S = null, most = -1; const c = W.limit || { x0: -50, x1: 50, z0: 0, z1: 150 }; for (let x = c.x0 + 14; x < c.x1 - 14; x += 4) for (let z = c.z0 + 16; z < c.z1 - 20; z += 4) { const g = L.height(x, z); let k = 0; if (L.rockAt(x, z) > 0.1 || L.quickAt(x, z) > 0.05) continue; for (let r = 4; r <= 24; r += 2) { let free = W.clear(x, z, r); for (let q = 0; q < 6.3 && free; q += 0.785) { const px = x + Math.cos(q) * r, pz = z + Math.sin(q) * r; if (Math.abs(L.height(px, pz) - g) > 2.6 || G.build.houseAt(px, pz, 0.5) || L.quickAt(px, pz) > 0.05) free = false; } if (!free) break; k = r; } if (k > most) { most = k; S = { x, z }; } }
  const inn = (p) => { v.copy(p).project(C); return v.z < 1 && Math.abs(v.x) < 0.97 && Math.abs(v.y) < 0.97; }; G.setView(view, true);
  for (const side of [0, Math.PI / 2, -Math.PI / 2, Math.PI]) for (const run of [0, 1]) for (const across of [true, false]) {
    dice(7 + side * 3 + run); G.cam.intro = null; P.god = true; for (const w of G.worms) { w.script = null; w.asleep = true; w.act = null; w.hide(); } const w = G.worms.find((o) => o.kind !== 'pup') || G.worms[0];
    P.place(S.x, L.height(S.x, S.z) + 0.05, S.z, 0); G.cam.yaw = 0; G.cam.pitch = view === 'first' ? 0.02 : 0.1; G.cam.snap(); w.asleep = false; w.place(S.x + Math.sin(side) * 18, S.z + Math.cos(side) * 18, side + Math.PI); w.lose(); w.cool = 99; w.deaf = 99;
    const go = () => { G.auto = { mx: 0, my: run }; G.step(1); G.cam.turn(none, 1 / 60, P); G.cam.place(1, 1 / 60, P, G.rig); C.updateMatrixWorld(); }; for (let i = 0; i < 50; i++) go();
    const D = 2.25 * w.rule + 1; w.breach(P.x + P.vel.x * 0.85 + Math.sin(side) * D, P.z + P.vel.z * 0.85 + Math.cos(side) * D, { yaw: across ? side + Math.PI / 2 : side + Math.PI + 0.45, high: 1 }); w.act.near = false; let up = false, n = 0, h = 0, small = 1;
    for (let i = 0; i < 260 && n < 48; i++) { go(); if (w.act && w.act.out) up = true; if (!up) continue; n++; w.mouth(a); if (inn(w.H) || inn(a)) h++; v.set(P.x, P.y, P.z).project(C); const y = v.y; v.set(P.x, P.y + 1.8, P.z).project(C); small = Math.min(small, Math.abs(v.y - y) / 2); } out.push({ from: Math.round(side * 57.3), run, n, share: n ? h / n : 0, small });
  }
  return out;
}
let bad = 0; const ok = (yes, what) => { console.log(`${yes ? 'ok  ' : 'FAIL'}  ${what}`); if (!yes) bad++; };
(async () => {
  await new Promise((r) => server.listen(0, r)); const guess = ['/usr/bin/google-chrome', '/opt/pw-browsers/chromium'].find((p) => fs.existsSync(p) && fs.statSync(p).isFile()), exe = process.env.CHROMIUM || (fs.existsSync(chromium.executablePath()) ? undefined : guess), bot = fs.readFileSync(path.join(__dirname, 'bot.js'), 'utf8');
  const browser = await chromium.launch({ executablePath: exe, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const id of chapters) for (const view of [...views, ...(process.argv[3] ? [] : ['mixed'])]) {
    const c = await browser.newContext({ viewport: shape }), p = await c.newPage(), errors = []; p.on('pageerror', (e) => errors.push(e.message)); await p.goto(`http://127.0.0.1:${server.address().port}/dustwake/?debug&hold&quality=low&chapter=${id}`); await p.waitForFunction(() => window.__dw && window.__dw.ready, null, { timeout: 400000 }); await p.evaluate(bot);
    await p.evaluate(`(${watch})('${view === 'mixed' ? 'third' : view}', ${view === 'mixed'})`); const log = await p.evaluate((k) => PLAYS[k](), id).catch((e) => `threw ${e.message}`), S = await p.evaluate(() => SEEN); await c.close();
    const what = Object.entries(S.bad).map(([k, n]) => `${k} x${n} (${S.first[k]})`).join('; '), name = `${id}, ${view}`;
    ok(S.n > 600 && !errors.length && !/^threw/.test(log), `${name}: played ${(S.n / 60).toFixed(0)} s${errors.length ? ` ${errors[0]}` : ''}${/^threw/.test(log) ? log.split('\n').filter((l) => !/wasm:/.test(l)).join(' ').slice(0, 700) : ''}`); ok(!what, `${name}: the lens is never inside anything ${what}`);
    if (view !== 'first') ok(S.hidMax < 0.8, `${name}: he is never lost for long (at most ${S.hidMax.toFixed(2)} s${S.hidMax ? ` at ${S.hidAt}` : ''}, ${(100 * S.hidAll / S.n).toFixed(1)}% in all)`); console.log(`        rays ${(S.rays / S.n).toFixed(1)} a picture, ${S.raysMax} at most; ${(S.ms / S.n).toFixed(3)} ms; nearest ${S.near.toFixed(2)} m; biggest step ${S.jump.toFixed(2)} m at ${S.jumpAt}`);
  }
  if (!process.argv[2] || process.argv[2] === 'heads' || process.argv[2] === 'all') for (const id of ['breakdown', 'mother']) for (const [how, size] of Object.entries(shapes)) {
    const c = await browser.newContext({ viewport: size }), p = await c.newPage(); await p.goto(`http://127.0.0.1:${server.address().port}/dustwake/?debug&hold&quality=low&chapter=${id}`); await p.waitForFunction(() => window.__dw && window.__dw.ready, null, { timeout: 400000 });
    await p.evaluate(() => { if (__dw.level.moment) __dw.level.moment.over = true; });      // the chapter's own scene is not what is measured
    for (const view of ['first', 'high']) {
      const R = await p.evaluate(`(${heads})('${view}')`), seen = R.filter((r) => r.share * r.n >= 18).length, mean = R.reduce((s, r) => s + r.share, 0) / R.length, worst = R.reduce((a, r) => (r.share < a.share ? r : a)), small = Math.min(...R.map((r) => r.small)), want = view === 'first' ? [14, 0.72] : [16, how === 'wide' ? 0.93 : 0.84], name = `${id}, ${view}, ${how}: a near miss is seen`;
      ok(R.every((r) => r.n === 48) && seen >= want[0] && mean >= want[1], `${name}: her head in the picture in ${seen} of ${R.length} (${want[0]} wanted), ${(mean * 100).toFixed(0)} % of the time (${want[1] * 100} wanted); worst from ${worst.from} degrees${worst.run ? ', running' : ''}: ${(worst.share * 100).toFixed(0)} %`);
      if (view === 'high') ok(small > (how === 'wide' ? 0.030 : 0.022), `${id}, high, ${how}: and he is still somebody: never less than ${(small * 100).toFixed(1)} % of the picture's height`);
    } await c.close();
  }
  await browser.close(); server.close(); console.log(bad ? `\n${bad} failed` : '\nall good'); process.exitCode = bad ? 1 : 0;
})().catch((e) => { console.error(e); process.exit(1); });
