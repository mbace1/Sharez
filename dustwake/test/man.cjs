// man.cjs — does he walk like a person? Four things that go wrong with borrowed motion, measured:
//   his boots slide while they are on the ground; they sink into it or hang over it;
//   his bones come apart; and the controls wait for the animation
// node dustwake/test/man.cjs      needs playwright; CHROMIUM=/path to use another browser
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '../..'), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); });
let bad = 0; const ok = (yes, what) => { console.log(`${yes ? 'ok  ' : 'FAIL'}  ${what}`); if (!yes) bad++; };

function measure() {
  const G = __dw, P = G.player, R = G.rig, out = {}; G.cam.intro = null; G.step(20); P.god = true; for (const w of G.worms) w.asleep = true;
  const floor = (x, z) => Math.max(G.land.height(x, z), G.world.footing(x, P.y + 0.6, z, -99)), at = (x, z, yaw = 0) => { P.place(x, floor(x, z) + 0.05, z, yaw); G.cam.yaw = yaw; };
  // the ball of each boot, out of the bones that are drawn
  const ball = (S) => { const t = R.T[R.IX['toe' + S]]; return [t.x, t.y, t.z]; }, len = (a, b) => R.T[R.IX[a]].distanceTo(R.T[R.IX[b]]);
  const ways = { creep: { my: 1, sneak: true }, walk: { my: 0.5 }, jog: { my: 0.61 }, run: { my: 1 }, 'run, turning': (i) => ({ my: 1, mx: 0.9 * Math.sin(i / 40) }), 'run on a slope': { mx: 1, z: 130 }, 'run over a rock shelf': { mx: 1 } };
  for (const [name, w] of Object.entries(ways)) {
    at(8, w.z || 104); G.auto = { mx: 0, my: 0 }; G.step(20); const go = typeof w === 'function' ? w : () => w; for (let i = 0; i < 40; i++) { G.auto = { mx: 0, my: 0, ...go(i) }; G.step(1); }
    let slide = 0, n = 0, worst = 0, hs = [], vs = [], bone = 0, both = 0; const was = [null, null];
    for (let i = 0; i < 150; i++) {
      G.auto = { mx: 0, my: 0, ...go(40 + i) }; G.step(1);
      ['L', 'R'].forEach((S, k) => { const F = R.feet[k], b = ball(S); if (F.down) { n++; if (was[k]) { const v = Math.hypot(b[0] - was[k][0], b[2] - was[k][2]) * 60; slide += v; vs.push(v); if (v > worst) worst = v; } const h = b[1] - 0.03 - floor(b[0], b[2]); hs.push(h); was[k] = b; } else { was[k] = null; both++; } });
      for (const [a, b, l] of [['legL', 'shinL', 0.425], ['shinL', 'footL', 0.415], ['legR', 'shinR', 0.425], ['shinR', 'footR', 0.415], ['armL', 'foreL', 0.265], ['armR', 'foreR', 0.265]]) bone = Math.max(bone, Math.abs(len(a, b) - l));
    }
    vs.sort((a, b) => a - b); const most = +vs[Math.floor(vs.length * 0.97)].toFixed(2); hs.sort((a, b) => a - b); const sink = Math.max(0, -hs[Math.floor(hs.length * 0.03)]), hang = Math.max(0, hs[Math.floor(hs.length * 0.97)]);          // the last few are the edge of a rock under one side of a boot
    out[name] = { v: +P.speed.toFixed(2), slide: +(slide / n).toFixed(3), most, worst: +worst.toFixed(2), sink: +sink.toFixed(3), hang: +hang.toFixed(3), bone: +bone.toFixed(4), down: +(n / 300).toFixed(2) };
  }
  // from the press to the push: he goes on the first step, whatever he was in the middle of
  const quick = {}; for (const [name, act] of [['standing', null], ['getting up', 'riseb'], ['skidding', 'skid'], ['landing hard', 'crash']]) { at(8, 112); G.auto = { mx: 0, my: 0 }; G.step(30); if (act) { R.act(act); G.step(4); } G.auto = { mx: 0, my: 1 }; let t = 0; while (P.speed < 5 && t < 90) { G.step(1); t++; } G.auto = { mx: 0, my: 1, jump: true }; G.step(2); quick[name] = [+(t / 60).toFixed(2), P.vel.y > 4]; }
  at(8, 112); G.auto = { mx: 0, my: 1 }; G.step(60); const z = P.z; G.auto = { mx: 0, my: 0 }; G.step(60); return { out, quick, stop: +(P.z - z).toFixed(2) };
}
(async () => {
  await new Promise((r) => server.listen(0, r)); const guess = ['/usr/bin/google-chrome', '/opt/pw-browsers/chromium'].find((p) => fs.existsSync(p) && fs.statSync(p).isFile()), exe = process.env.CHROMIUM || (fs.existsSync(chromium.executablePath()) ? undefined : guess);
  const b = await chromium.launch({ executablePath: exe, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 200, height: 120 } }), errors = []; p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(`http://127.0.0.1:${server.address().port}/dustwake/?debug&hold&quality=low&chapter=breakdown`); await p.waitForFunction(() => window.__dw && __dw.ready, null, { timeout: 90000 });
  const { out, quick, stop } = await p.evaluate(measure);
  for (const [n, r] of Object.entries(out)) { ok(r.slide < 0.05 && r.most < 0.35, `${n} at ${r.v} m/s: a boot that is down slides ${r.slide} m/s (97 of 100 frames under ${r.most}, one frame ${r.worst}), down ${r.down} of the time`); ok(r.sink < 0.09 && r.hang < (/shelf/.test(n) ? 0.3 : 0.09), `${n}: no more than ${r.sink} m into the sand and ${r.hang} m over it while down`); ok(r.bone < 0.002, `${n}: his bones keep their length`); }
  for (const [n, [t, j]] of Object.entries(quick)) ok(t <= 0.25 && j, `${n}: running in ${t} s, and jumps when told`);
  ok(stop < 1, `stops in ${stop} m`); ok(!errors.length, 'nothing threw'); if (errors.length) console.log(errors);
  await b.close(); server.close(); console.log(bad ? `\n${bad} failed` : '\nall good'); process.exitCode = bad ? 1 : 0;
})().catch((e) => { console.error(e); process.exit(1); });
