// A sheet of moments:  node moves.cjs out.jpg [cols] "Cut 90" "Cut:1.2,1.4,1.5 0" "dead/Shamble1 90"
// "Clip deg" draws it evenly spread; "Clip:t,t,t deg" at those seconds. body/ in front picks body.glb; body@name/ dresses it as WEAR[name].
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const [out, ...rest] = process.argv.slice(2), cols = /^\d+$/.test(rest[0]) ? +rest.shift() : 8, root = path.join(__dirname, '..'), WEAR = JSON.parse(process.env.WEAR || '{}'), W = +process.env.W || 230, H = +process.env.H || 260;
const type = { '.html': 'text/html', '.js': 'text/javascript', '.glb': 'model/gltf-binary' };
(async () => {
  const srv = http.createServer((q, s) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(root) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': type[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s); }).listen(0);
  const b = await chromium.launch(), p = await b.newPage(); p.on('console', m => m.type() === 'error' && console.log(m.text())); p.on('pageerror', e => console.log(e.message));
  try {
    await p.goto(`http://localhost:${srv.address().port}/models/moves.html`); await p.waitForFunction('window.ready', null, { timeout: 40000 }); const info = await p.evaluate('info()'), cells = [];
    for (const r of rest) { const [what, deg = 90, dist = 5.2, y = .9] = r.split(' '), [name, ts] = what.split(':'), [clip, who = 'ronin'] = name.split('/').reverse(), [body, as] = who.split('@'), T = info[clip].sec; for (const t of ts ? ts.split(',').map(Number) : Array.from({ length: cols }, (_, i) => T * i / (info[clip].loop ? cols : cols - 1))) cells.push([`${clip} ${t.toFixed(2)}`, await p.evaluate(o => shot(o), { body, clip, t, deg: +deg, dist: +dist, y: +y, w: W, h: H, opts: as ? WEAR[as] : undefined })]); }
    const q = await b.newPage({ viewport: { width: cols * W, height: Math.ceil(cells.length / cols) * H } }); await q.setContent(`<style>body{margin:0;display:grid;grid-template-columns:repeat(${cols},${W}px);font:12px sans-serif;color:#fff}div{position:relative;height:${H}px}span{position:absolute;left:6px;top:4px;text-shadow:0 0 3px #000}img{display:block}</style>` + cells.map(c => `<div><span>${c[0]}</span><img src="${c[1]}"></div>`).join('')); await q.screenshot({ path: out, type: 'jpeg', quality: 88 }); console.log(out, cells.length);
  } finally { await b.close(); srv.close(); }
})().catch(e => { console.error(e.message); process.exit(1); });
