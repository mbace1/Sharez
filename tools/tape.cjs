// node tools/tape.cjs <folder> [--draft] [--keep]
//
// Films a program for the launcher's TV: writes <folder>/tape.mp4 (what plays
// on the tube) and <folder>/tape.jpg (the still shown before it, and instead
// of it for people who have asked for less motion).
//
//   NODE_PATH=$(npm root -g) node tools/tape.cjs hello
//
// What to film is a small script, tools/tapes/<folder>.cjs:
//
//   module.exports = {
//     url: '?seed=6',                 // added to the program's address
//     async start(p) { ... },         // get past the menus (p: the helpers below)
//     shots: [                        // one after the other, cut hard
//       { frames: 90, async setup(p) {}, async frame(p, i) {} },
//     ],
//     still: 40,                      // which frame becomes tape.jpg
//   };
//
// The page runs on a fake clock: one filmed frame is exactly 1/30 s of the
// program's time however long it took to draw, so a slow machine still films
// smooth motion. The clock covers performance.now, Date, setTimeout,
// setInterval and requestAnimationFrame.
//
// Helpers: p.page (the Playwright page) · p.run(ms) let time pass unfilmed ·
// p.press(key, ms) · p.down(key) · p.up(key) · p.eval(fn, arg) ·
// p.pad({ a, b, x, y, lb, rb, lt, rt, start, axes: [lx, ly, rx, ry] }) holds a
// fake standard gamepad in that state (p.pad(null) unplugs it) ·
// p.hide('css selector') hides HUD that would be unreadable on the TV.
//
// Needs playwright and ffmpeg. --draft films every third frame, small and
// quick. --keep leaves the frames in the temp folder and prints where.

const http = require('node:http'), fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const args = process.argv.slice(2), id = (args.find((a) => !a.startsWith('--')) || '').replace(/\/$/, '');
const draft = args.includes('--draft'), keep = args.includes('--keep');
const W = 960, H = 540, FPS = 30, MAX = 1.3 * 1024 * 1024;
if (!id || !fs.existsSync(path.join(ROOT, 'tools/tapes', `${id}.cjs`))) { console.log('usage: node tools/tape.cjs <folder>   (needs tools/tapes/<folder>.cjs)'); process.exit(1); }
const tape = require(path.join(ROOT, 'tools/tapes', `${id}.cjs`));

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});

// runs before the program does: the clock, and a gamepad that can be set
function fake() {
  const real = { raf: window.requestAnimationFrame.bind(window), to: window.setTimeout.bind(window) };
  let now = 0, n = 0, held = false, t0 = performance.now();
  const wall0 = Date.now(), rnow = performance.now.bind(performance), queue = new Map(), frames = new Map();
  const time = () => (held ? now : rnow() - t0);
  performance.now = time;
  const RD = Date;
  window.Date = class extends RD { constructor(...a) { if (a.length) super(...a); else super(wall0 + time()); } static now() { return wall0 + time(); } };
  window.setTimeout = (fn, ms = 0, ...a) => { if (!held) return real.to(fn, ms, ...a); const k = 1e6 + ++n; queue.set(k, { at: now + Math.max(0, +ms || 0), fn, a }); return k; };
  window.setInterval = ((si) => (fn, ms = 0, ...a) => { if (!held) return si(fn, ms, ...a); const k = 1e6 + ++n; queue.set(k, { at: now + Math.max(1, +ms || 1), fn, a, every: Math.max(1, +ms || 1) }); return k; })(window.setInterval.bind(window));
  for (const c of ['clearTimeout', 'clearInterval']) { const o = window[c].bind(window); window[c] = (k) => { if (!queue.delete(k)) o(k); }; }
  // before the clock is held, callbacks run live but are remembered, so the
  // loop a program already started is picked up when time stops being real
  window.requestAnimationFrame = (fn) => { const k = 1e6 + ++n; frames.set(k, fn); if (!held) real.raf(() => { if (!held && frames.delete(k)) fn(time()); }); return k; };
  window.cancelAnimationFrame = (k) => { frames.delete(k); };
  window.__tape = {
    hold() { now = time(); held = true; },
    step(ms, raf = true) {
      const end = now + ms;
      for (;;) {
        let best = null, key;
        for (const [k, q] of queue) if (q.at <= end && (!best || q.at < best.at)) { best = q; key = k; }
        if (!best) break;
        now = Math.max(now, best.at);
        if (best.every) best.at += best.every; else queue.delete(key);
        if (typeof best.fn === 'function') best.fn(...best.a);
      }
      now = end;
      if (raf) { const go = [...frames.values()]; frames.clear(); for (const f of go) f(now); }
    },
  };
  let pad = null;
  window.__pad = (s) => {
    if (!s) { pad = null; return; }
    const names = ['a', 'b', 'x', 'y', 'lb', 'rb', 'lt', 'rt', 'select', 'start', 'ls', 'rs', 'up', 'down', 'left', 'right', 'home'];
    const fresh = !pad;
    pad = { id: 'Tape Pad (STANDARD GAMEPAD)', index: 0, connected: true, mapping: 'standard', timestamp: time(), axes: s.axes || [0, 0, 0, 0], buttons: names.map((k) => ({ pressed: !!s[k], touched: !!s[k], value: +(s[k] || 0) })) };
    if (fresh) { const e = new Event('gamepadconnected'); e.gamepad = pad; window.dispatchEvent(e); }
  };
  navigator.getGamepads = () => (pad ? [pad] : []);
}

(async () => {
  await new Promise((r) => server.listen(0, r));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `tape-${id}-`));
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  page.on('pageerror', (e) => console.log('page error:', e.message.slice(0, 200)));
  await page.addInitScript(fake);
  await page.goto(`http://127.0.0.1:${server.address().port}/${id}/${tape.url || ''}`, { waitUntil: 'load' });
  const p = {
    page, W, H, FPS,
    eval: (fn, a) => page.evaluate(fn, a),
    run: async (ms) => { for (let t = 0; t < ms; t += 1000 / FPS) await page.evaluate((d) => __tape.step(d), 1000 / FPS); },
    down: (k) => page.keyboard.down(k), up: (k) => page.keyboard.up(k),
    press: async (k, ms = 100) => { await page.keyboard.down(k); await p.run(ms); await page.keyboard.up(k); },
    pad: (s) => page.evaluate((x) => __pad(x), s),
    hide: (css) => page.addStyleTag({ content: `${css} { visibility: hidden !important; }` }),
    hold: () => page.evaluate(() => __tape.hold()),
  };
  await p.hide('.arcade-home');
  if (tape.ready) await tape.ready(p);                    // real time still runs here: wait for loading
  await p.hold();
  if (tape.start) await tape.start(p);
  let n = 0; const every = draft ? 3 : 1, t0 = Date.now();
  for (const shot of tape.shots) {
    if (shot.setup) await shot.setup(p);
    for (let i = 0; i < shot.frames; i++) {
      if (shot.frame) await shot.frame(p, i);
      await page.evaluate((d) => __tape.step(d), (1000 / FPS) * (shot.speed || 1));
      if (n % every === 0) await page.screenshot({ path: path.join(dir, `${String(n / every).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 94 });
      n++;
    }
  }
  await browser.close(); server.close();
  console.log(`${n} frames, ${(n / FPS).toFixed(1)} s of tape, filmed in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  const out = path.join(dir, draft ? 'draft.mp4' : 'tape.mp4'), pic = path.join(dir, 'tape.jpg');
  const ff = (...a) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...a]);
  for (let crf = 27; ; crf += 2) {
    ff('-framerate', String(FPS / every), '-i', path.join(dir, '%05d.jpg'), '-c:v', 'libx264', '-preset', 'slow', '-crf', String(crf), '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', out);
    const size = fs.statSync(out).size;
    if (size <= MAX || crf >= 37) { console.log(`${path.basename(out)}  ${(size / 1024).toFixed(0)} KB (crf ${crf})`); break; }
  }
  if (!draft) {                                           // both files at once, and only when both are finished
    ff('-i', path.join(dir, `${String(Math.min(tape.still || 0, n - 1)).padStart(5, '0')}.jpg`), '-q:v', '5', pic);
    fs.copyFileSync(out, path.join(ROOT, id, 'tape.mp4')); fs.copyFileSync(pic, path.join(ROOT, id, 'tape.jpg'));
  }
  if (keep || draft) console.log(`frames: ${dir}`); else fs.rmSync(dir, { recursive: true, force: true });
})().catch((e) => { console.error(e); process.exit(1); });
