// The whole minute as a vertical film with its sound, for cutting into clips.
//   NODE_PATH=$(npm root -g) node missiles-with-love/tools/film.cjs [summer|rain|snow|hold] [out.mp4] [clean]
// 1080x1920, 30 a second. `clean` leaves out the score and the time. The game's own pilot
// flies. The sound is recorded in real time first (a minute), then every frame is drawn
// from the same flight, so the two agree. Needs ffmpeg and Playwright.
const { chromium } = require('playwright'), { spawn, spawnSync } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const layer = process.argv[2] || 'summer', out = path.resolve(process.argv[3] || `missile-${layer}.mp4`), clean = process.argv.includes('clean'), hold = layer === 'hold';
const FPS = 30, SECS = 60, JOBS = Math.max(1, Math.min(4, os.cpus().length)), PORT = 8961, tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'film-'));

// one flight, stepped by hand: the same random numbers every time, the same hands on the stick
const rig = (silent) => { window.__film = true; let s = 7; Math.random = () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; localStorage.clear(); const real = window.requestAnimationFrame; window.__real = (f) => real.call(window, f); window.requestAnimationFrame = () => 0; if (silent) window.AudioContext = window.webkitAudioContext = undefined; };
const hands = () => {
  if (window.__hold) { window.__fly = __hold; const u = __hold.update; window.__fly = { ...__hold, get mode() { return __hold.mode; }, get F() { return __hold.F; }, pilot: (f) => __hold.pilot(f), update: u }; }
  const F = () => __fly.F, k = (code, on) => dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code })), age = new Map(); let n = 0;
  window.step = () => { if (__fly.mode === 'play') { const c = __fly.pilot(F(), { low: 30, wobble: 0.1 }); k('ArrowLeft', c.x < -0.15); k('ArrowRight', c.x > 0.15); k('ArrowUp', c.y > 0.2); k('ArrowDown', c.y < -0.2); } __fly.update(1 / 60); n++;
    for (const a of document.getAnimations()) { if (!age.has(a)) { age.set(a, n); a.pause(); } a.currentTime = (n - age.get(a)) * 1000 / 60; } };
};
(async () => {
  const web = spawn(process.execPath, [path.join(__dirname, '../../tools/serve.mjs'), String(PORT)], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 900));
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const open = async (silent) => {
    const p = await (await b.newContext({ viewport: { width: 540, height: 960 }, deviceScaleFactor: silent ? 2 : 0.25 })).newPage(); p.on('pageerror', (e) => console.log('page:', e.message));
    await p.addInitScript(rig, silent); await p.goto(`http://127.0.0.1:${PORT}/missiles-with-love/${hold ? 'hold.html' : `?layer=${layer}`}`); await p.waitForFunction(() => window.__fly || window.__hold, null, { polling: 100, timeout: 90000 }); await p.waitForTimeout(1500);
    await p.addStyleTag({ content: `.arcade-home, #pauseBtn, .pad, #map, #hint, #knob, #over button, #pointsum, #over a ${clean ? ', #hud, #pts, #mark' : ''} { display: none !important; } #over { padding-bottom: 130px !important; }` }); await p.evaluate(hands); return p;
  };
  try {
    const a = await open(false);
    const sound = await a.evaluate(async (secs) => {
      const { ctx, master } = __fly.snd.sfx, to = ctx.createMediaStreamDestination(), bits = []; await ctx.resume(); master.connect(to);
      const rec = new MediaRecorder(to.stream, { mimeType: 'audio/webm;codecs=opus', audioBitsPerSecond: 256000 }); rec.ondataavailable = (e) => bits.push(e.data);
      rec.start(); await new Promise((r) => { rec.onstart = r; }); const t0 = ctx.currentTime; let n = 0; __fly.start();
      await new Promise((r) => { const i = setInterval(() => { while (n < (ctx.currentTime - t0) * 60) { step(); n++; } if (n > secs * 60) { clearInterval(i); r(); } }, 6); });
      await new Promise((r) => { rec.onstop = r; rec.stop(); }); const u = new Uint8Array(await new Blob(bits).arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s);
    }, SECS);
    fs.writeFileSync(path.join(tmp, 'a.webm'), Buffer.from(sound, 'base64')); await a.context().close(); console.log('sound recorded');
    const total = FPS * SECS, each = Math.ceil(total / JOBS); let done = 0;
    await Promise.all([...Array(JOBS).keys()].map(async (j) => {
      const p = await open(true); await p.evaluate((n) => { __fly.start(); for (let i = 0; i < n; i++) step(); }, j * each * 2);
      for (let i = j * each; i < Math.min(total, (j + 1) * each); i++) {
        await p.evaluate(() => { step(); step(); __fly.draw(); });
        await p.screenshot({ path: path.join(tmp, `f${String(i).padStart(5, '0')}.jpg`), quality: 94, type: 'jpeg', animations: 'allow' }); if (++done % 100 === 0) console.log(`${done} / ${total}`);
      }
      await p.context().close();
    }));
    const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(FPS), '-i', path.join(tmp, 'f%05d.jpg'), '-i', path.join(tmp, 'a.webm'), '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-crf', '19', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', '-t', String(SECS), '-movflags', '+faststart', out], { stdio: 'inherit' });
    if (r.status) process.exitCode = 1; else console.log(out);
  } finally { await b.close(); web.kill(); fs.rmSync(tmp, { recursive: true, force: true }); }
})();
