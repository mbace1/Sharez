// Renders the level's sound to a file, on the rules' own clock, with the bot at the wheel:
//   NODE_PATH=$(npm root -g) node lipquids/xmas/test/sound.cjs [out folder, or a temporary one] [--secs 178] [--from round] [--solo music|fx] [--seed 11] [--ahead] [--water 6] [--digest] [--live 20]
//   writes full.wav and notes.json (what was played, and the rules' events), and prints loudness and peak a section.
//   --ahead   every update before rendering starts, in one go (the other way is a second at a time)
//   --water n a glass of water n seconds in: the wobble and the fog should lift for five
//   --digest  also cuts party.wav, sixty seconds with a piece of every round, from full.wav
//   --live n  instead plays n seconds in a real AudioContext and prints what it costs
const http = require('http'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'), { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '../../..'), a = process.argv.slice(2), has = n => a.includes('--' + n), opt = (n, d) => (has(n) ? a[a.indexOf('--' + n) + 1] : d);
const out = a[0] && !a[0].startsWith('--') ? a[0] : fs.mkdtempSync(path.join(require('os').tmpdir(), 'xmas-')), secs = +opt('secs', 178), wav = path.join(out, 'full.wav');
let file = null;
const srv = http.createServer((q, r) => {
  if (q.method === 'POST') { q.on('data', d => fs.writeSync(file, d)); q.on('end', () => { r.writeHead(200); r.end(); }); return; }
  if (q.url === '/') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end('<button>go</button>'); }
  const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': 'text/javascript' }); r.end(fs.readFileSync(f));
});
const ff = args => execFileSync('ffmpeg', ['-hide_banner', '-nostats', ...args], { stdio: ['ignore', 'pipe', 'pipe'] });
function measure(f, from, len) {
  const log = require('child_process').spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-ss', String(from), '-t', String(len), '-i', f, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' }).stderr.split('Summary:')[1] || '';
  const g = k => +((log.match(new RegExp(k + ':\\s+(-?[\\d.]+|-inf)')) || [])[1]); return { lufs: g('I'), peak: g('Peak'), range: g('LRA') };
}
srv.listen(0, async () => {
  fs.mkdirSync(out, { recursive: true }); const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), p = await b.newPage(); let bad = 0;
  p.on('pageerror', e => { bad++; console.log('PAGE ERROR', e.message); }); p.on('console', m => { if (m.type() !== 'log') { bad++; console.log(m.type(), m.text()); } });
  await p.goto(`http://127.0.0.1:${srv.address().port}/`);
  const o = { secs, from: +opt('from', 0), solo: opt('solo', ''), seed: +opt('seed', 11), ahead: has('ahead'), water: +opt('water', 0), live: +opt('live', 0) };
  if (!o.live) file = fs.openSync(wav, 'w');
  const res = await p.evaluate(async o => {
    const { createLevel, bot } = await import('/lipquids/xmas/js/rules.js?v=1'), { createSound } = await import('/lipquids/xmas/js/sound.js?v=1');
    const L = createLevel({ seed: o.seed }), log = [], marks = [], FPS = 60; let frames = 0;
    if (o.live) {
      const snd = createSound(), a = performance.now(); let made = 0; for (; snd.left; made++) { snd.update({ t: 0 }); if (made > 5000) break; } const drawn = performance.now() - a;
      const cs = AudioBufferSourceNode.prototype.start; let n = 0; AudioBufferSourceNode.prototype.start = function (...x) { n++; return cs.apply(this, x); };
      snd.unlock(); if (o.from) { L.start('ari'); L.debug.round(o.from); } else L.start('ari'); let last = performance.now(), cost = 0, worst = 0, f = 0; const end = last + o.live * 1000;
      while (performance.now() < end) { await new Promise(requestAnimationFrame); const t = performance.now(), dt = Math.min(0.05, (t - last) / 1000); last = t; const q = bot(L); if (q.jump) L.jump(); L.step(dt, q.input); const S = L.state(dt), c = performance.now(); snd.update(S); const d = performance.now() - c; cost += d; worst = Math.max(worst, d); f++; }
      return { drawn, made, perFrame: cost / f, worst, voicesASecond: n / o.live, frames: f };
    }
    const RATE = 48000, ctx = new OfflineAudioContext(2, Math.floor(o.secs * RATE), RATE), snd = createSound({ ctx, log, solo: o.solo }); const a = performance.now(); snd.unlock(); const drawn = performance.now() - a;
    L.start('ari'); if (o.from) L.debug.round(o.from);
    const upTo = t => { while (frames / FPS < t) { const q = bot(L); if (q.jump) L.jump(); L.step(1 / FPS, q.input); if (o.water && frames === Math.round(o.water * FPS)) { L.L.sober = 5; L.say('water', { points: 1 }); } const S = L.state(1 / FPS); for (const e of S.events) marks.push({ t: frames / FPS, type: e.type, wave: S.wave, kind: e.kind, chain: e.chain }); snd.update(S); frames++; } };
    if (o.ahead) upTo(o.secs); else { upTo(1.2); for (let k = 1; k < o.secs; k++) ctx.suspend(k).then(() => { upTo(k + 1.2); ctx.resume(); }); }
    const r0 = performance.now(), buf = await ctx.startRendering(), took = performance.now() - r0, l = buf.getChannelData(0), r = buf.getChannelData(1), n = l.length;
    const h = new DataView(new ArrayBuffer(44)), w = (i, s) => [...s].forEach((c, j) => h.setUint8(i + j, c.charCodeAt(0))); w(0, 'RIFF'); h.setUint32(4, 36 + n * 4, true); w(8, 'WAVEfmt '); h.setUint32(16, 16, true); h.setUint16(20, 1, true); h.setUint16(22, 2, true); h.setUint32(24, RATE, true); h.setUint32(28, RATE * 4, true); h.setUint16(32, 4, true); h.setUint16(34, 16, true); w(36, 'data'); h.setUint32(40, n * 4, true);
    await fetch('/', { method: 'POST', body: h.buffer }); let over = 0;
    for (let i = 0; i < n; i += 480000) { const m = Math.min(n, i + 480000), d = new Int16Array((m - i) * 2); for (let j = i; j < m; j++) { over = Math.max(over, Math.abs(l[j]), Math.abs(r[j])); d[(j - i) * 2] = Math.max(-1, Math.min(1, l[j])) * 32767; d[(j - i) * 2 + 1] = Math.max(-1, Math.min(1, r[j])) * 32767; } await fetch('/', { method: 'POST', body: d.buffer }); }
    return { drawn, took, over, log, marks };
  }, o);
  await b.close(); srv.close();
  if (o.live) { console.log(res); process.exit(bad ? 1 : 0); }
  fs.closeSync(file); fs.writeFileSync(path.join(out, 'notes.json'), JSON.stringify({ log: res.log, marks: res.marks }));
  console.log(`instruments drawn in ${res.drawn.toFixed(0)} ms, ${secs} s rendered in ${(res.took / 1000).toFixed(1)} s, sample peak ${(20 * Math.log10(res.over)).toFixed(2)} dBFS, ${res.log.length} notes`);
  const M = res.marks, at = (t, w) => M.find(m => m.type === t && (!w || m.wave === w))?.t, cuts = [];
  for (let w = 1; w <= 6; w++) { const from = w === 1 ? 0 : at('toast', w) + 3.4, to = w === 6 ? at('end') : at('wave', w + 1); if (from >= 0 && to) { cuts.push([`round ${w}`, from, to - from]); if (w < 6) { cuts.push([`flight ${w + 1}`, to, 3.4]); cuts.push([`toast ${w + 1}`, to + 3.4, 2.8]); } } }
  if (at('end')) cuts.push(['big end', at('end'), 6], ['last verse', at('end') + 7, Math.min(12, secs - at('end') - 7)]); cuts.push(['all of it', 0, secs]);
  for (const [n, f, l] of cuts) if (l > 0.5) { const m = measure(wav, f, l); console.log(`${n.padEnd(11)} ${f.toFixed(1).padStart(6)} s  ${l.toFixed(1).padStart(5)} s  ${String(m.lufs).padStart(6)} LUFS  peak ${m.peak} dBTP`); }
  if (has('digest')) {                                 // the end of each round, the flight, the toast and a taste of the next, joined at bar lines
    const T = w => at('toast', w), e = at('end'), W = [[0, 7], [T(2) + 0.8, 7.5], [T(3) - 3.4, 9.6], [T(4) + 0.8, 7], [T(5) + 0.8, 7.2], [T(6) + 0.8, 8], [e - 3, 9], [e + 6.4, 5.5]];
    let sum = W.reduce((x, y) => x + y[1], 0) - (W.length - 1) * 0.12; W[W.length - 1][1] += 60 - sum;
    const f = []; let last = '[0]'; for (let i = 1; i < W.length; i++) { f.push(`${last}[${i}]acrossfade=d=0.12:c1=qsin:c2=qsin[x${i}]`); last = `[x${i}]`; }
    ff(['-y', ...W.flatMap(([s, l]) => ['-ss', s.toFixed(3), '-t', l.toFixed(3), '-i', wav]), '-filter_complex', f.join(';') + `;${last}afade=t=out:st=58:d=2[o]`, '-map', '[o]', path.join(out, 'party.wav')]); console.log('party.wav', measure(path.join(out, 'party.wav'), 0, 60));
  }
  process.exit(bad ? 1 : 0);
});
