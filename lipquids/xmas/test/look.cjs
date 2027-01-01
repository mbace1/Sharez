// Pictures of the level, on a clock of its own:
//   NODE_PATH=$(npm root -g) node lipquids/xmas/test/look.cjs <out folder> [--at 3,40,round:4+6,toast:3,end+3,title] [--size 1280x720|390x844|844x390] [--q high|low] [--lead markus] [--seed 11]
//   3         seconds into the level (a bot plays)
//   round:4+6 six seconds into round 4
//   toast:3   1.3 s into the toast after round 3 (toast:3+0.5 for another moment)
//   end+3     three seconds into the end        title   the title
// One PNG each, named after the moment. Prints page errors. Times it takes: about a second a picture plus skipping.
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '../../..'), a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; };
const out = a[0] && !a[0].startsWith('--') ? a[0] : '.', at = opt('at', 'title,8,round:3+8,round:5+10,toast:4,end+3').split(','), [W, H] = opt('size', '1280x720').split('x').map(Number);
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png' };
const s = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'text/plain' }); r.end(fs.readFileSync(f)); });
s.listen(0, async () => {
  fs.mkdirSync(out, { recursive: true }); const b = await chromium.launch(), p = await b.newPage({ viewport: { width: W, height: H }, hasTouch: H > W || H < 480 });
  p.on('pageerror', e => console.log('PAGE ERROR', e.message)); p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log(m.type(), m.text().slice(0, 300)); });
  await p.addInitScript(() => { window.__xmasHold = true; });
  await p.goto(`http://127.0.0.1:${s.address().port}/lipquids/xmas.html?q=${opt('q', 'high')}&seed=${opt('seed', '11')}`); await p.waitForFunction(() => window.__xmas, null, { timeout: 30000 });
  await p.evaluate(async () => { const { bot } = await import(new URL('xmas/js/rules.js?v=1', location.href).href); const X = window.__xmas; window.__play = (until, draws = 24) => { let n = 0; while (!until() && n++ < 60 * 400) { const b = bot(X.level); if (b.jump) X.level.jump(); X.advance(1 / 60, b.input, false); } for (let i = 0; i < draws; i++) { const b = bot(X.level); if (b.jump) X.level.jump(); X.advance(1 / 60, b.input, i === draws - 1); } }; });
  for (const w of at) {
    await p.evaluate(({ w, lead }) => {
      const X = window.__xmas, L = X.level.L, plus = +(w.split('+')[1] || 0), n = +((w.split(':')[1] || '').split('+')[0]);
      if (w === 'title') { const t = L.t; window.__play(() => L.t > t + 3); return; }
      if (L.mode !== 'play') X.begin(lead, 'key');
      if (w.startsWith('round')) { X.level.debug.round(n); const t = L.t; window.__play(() => L.t - t >= plus - .4 || L.mode !== 'play'); }
      else if (w.startsWith('toast')) { X.level.debug.round(n); X.level.debug.late(); const m = w.includes('+') ? plus : 1.3; window.__play(() => L.toast >= Math.max(0, (m - .4) / 3.4)); }
      else if (w.startsWith('end')) { X.level.debug.round(6); X.level.debug.late(); window.__play(() => L.end >= Math.max(0, plus - .4)); }
      else { X.begin(lead, 'key'); window.__play(() => L.played >= +w - .4 || L.mode === 'end'); }
    }, { w, lead: opt('lead', 'ari') });
    const f = path.join(out, `${w.replace(/[:+]/g, '-')}-${W}x${H}.png`); await p.screenshot({ path: f, animations: 'allow' }); console.log(f, await p.evaluate(() => { const L = __xmas.level.L; return `${L.mode} round ${L.round} t ${L.played.toFixed(1)} woozy ${L.woozy.toFixed(2)} drinks ${L.drinks}`; }));
  }
  await b.close(); s.close();
});
