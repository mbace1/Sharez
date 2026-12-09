// SHAREZ brand gate:  NODE_PATH=$(npm root -g) node test/brand.cjs
// (in CI, playwright is installed next to the repo and found without NODE_PATH)
//
// Adapted from mbace1/Suds-Jack toko/test/brand.cjs, the source of truth for
// the Toko Midori identity (brand/BRAND.md). It checks the things an earlier
// kit got wrong, because each of them is silent unless something looks:
//   · the face is the owner's master file, byte for byte (brand/canon.json),
//     and still the traced drawing (IoU against brand/master.js, ≥ 0.975)
//   · geometry: shown square, never squashed or stretched (box, and the ink
//     measured off the rendered pixels)
//   · no cropping: no object-fit crop, radius, clip, mask or overflow cut,
//     and the whole tile on screen
//   · the 44px minimum, at desktop, phone and a 320px phone
//   · true ink: the tokens are #000 / #fff (and #f0027f), and every colour the
//     launcher paints is one of those, fully opaque
//   · no tints: no alpha colours, gradients, shadows, opacity, filters or
//     blend modes in the launcher (the tube's hard ink scanlines excepted)
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const SHOTS = process.argv.includes('--shots');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.md': 'text/markdown', '.png': 'image/png', '.jpg': 'image/jpeg' };

const MARK_FILE = 'brand/master/face-white-on-magenta.jpg';
const MIN = 44;
const ALLOWED = ['rgb(0, 0, 0)', 'rgb(255, 255, 255)', 'rgb(240, 2, 127)'];
const TOKENS = { '--sharez-ink': '#000000', '--sharez-paper': '#ffffff', '--sharez-magenta': '#f0027f' };

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('404'); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});

let pass = 0, fail = 0;
const ok = (name, cond, info = '') => { if (cond) { pass++; console.log('  ok  ', name); } else { fail++; console.log('  FAIL', name, info); } };

(async () => {
  // ── the canon, on disk ──
  console.log('the canon (brand/canon.json)');
  const canon = JSON.parse(fs.readFileSync(path.join(ROOT, 'brand/canon.json'), 'utf8'));
  ok('the source of truth is mbace1/Suds-Jack', canon.source.repo === 'mbace1/Suds-Jack');
  for (const f of canon.files) {
    const p = path.join(ROOT, f.path);
    const have = fs.existsSync(p) ? crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex') : 'missing';
    ok(`${f.path} is the master, unaltered`, have === f.sha256, have);
  }
  ok('the launcher shows the master file', fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').includes(`src="${MARK_FILE}"`));

  console.log('\nthe tokens (brand/tokens.css)');
  const tok = fs.readFileSync(path.join(ROOT, 'brand/tokens.css'), 'utf8');
  for (const [k, v] of Object.entries(TOKENS)) ok(`${k} is ${v}`, new RegExp(`${k}:\\s*${v};`, 'i').test(tok));
  ok('44px is the minimum mark size', /--sharez-mark-min:\s*44px;/.test(tok));

  console.log('\nno tints in the stylesheets');
  const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');
  const css = strip(fs.readFileSync(path.join(ROOT, 'hub/launcher.css'), 'utf8'));
  const allCss = css + strip(tok);
  const hexes = [...new Set((allCss.match(/#[0-9a-f]{3,8}\b/gi) || []).map((h) => h.toLowerCase()))];
  ok('every hex is ink, paper or magenta', hexes.every((h) => ['#000000', '#ffffff', '#f0027f'].includes(h)), hexes.join(' '));
  ok('no alpha colours (rgba / hsla / hsl / 8-digit hex)', !/rgba?\(|hsla?\(|#[0-9a-f]{8}\b/i.test(allCss));
  ok('no shadows', !/(text|box)-shadow\s*:/i.test(css));
  ok('no opacity, filter or blend mode', !/(^|[;{\s])(opacity|filter|mix-blend-mode|backdrop-filter)\s*:/im.test(css));
  const grads = css.match(/[a-z-]*gradient\([^;]*/gi) || [];
  ok('the only gradient is the tube\'s hard ink scanline',
    grads.length <= 1 && grads.every((g) => /^repeating-linear-gradient\(to bottom, #000000 0 1px, transparent 1px 3px\)/.test(g)), grads.join(' | '));

  // ── in the browser ──
  const { writeDisk } = await import(pathToFileURL(path.join(ROOT, 'tools/disk.mjs')).href);
  writeDisk();
  await new Promise((r) => server.listen(0, r));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();

  const VIEWS = [
    ['desktop 1280', { viewport: { width: 1280, height: 860 }, deviceScaleFactor: 2 }],
    ['phone 390', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 }],
    ['phone 320', { viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 }],
  ];
  let first = true;
  for (const [label, opts] of VIEWS) {
    console.log(`\n${label}`);
    const page = await browser.newPage(opts);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript(() => { try { sessionStorage.setItem('sharezBooted', '1'); } catch {} });
    await page.goto(base, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__sharez && window.__sharez.ready);
    await page.evaluate(() => __sharez.ready);
    await page.waitForFunction(() => { const m = document.getElementById('mark'); return m && m.complete && m.naturalWidth > 0; });

    const geo = await page.evaluate(() => {
      const m = document.getElementById('mark'), r = m.getBoundingClientRect(), cs = getComputedStyle(m);
      // every ancestor that clips: the tile must sit wholly inside it
      const clips = [];
      for (let e = m.parentElement; e; e = e.parentElement) {
        const s = getComputedStyle(e);
        if (s.overflow !== 'visible' || s.clipPath !== 'none') {
          const a = e.getBoundingClientRect();
          if (e !== document.documentElement && e !== document.body && (r.left < a.left - .5 || r.top < a.top - .5 || r.right > a.right + .5 || r.bottom > a.bottom + .5)) clips.push(e.className || e.tagName);
        }
      }
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return {
        w: r.width, h: r.height, nw: m.naturalWidth, nh: m.naturalHeight,
        fit: cs.objectFit, pos: cs.objectPosition, radius: cs.borderTopLeftRadius + cs.borderBottomRightRadius,
        clip: cs.clipPath, mask: cs.maskImage || cs.webkitMaskImage || 'none', filter: cs.filter, opacity: cs.opacity,
        transform: cs.transform, clips, onTop: hit === m,
        onScreen: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= document.documentElement.scrollHeight,
      };
    });
    ok(`the face is ${geo.nw}×${geo.nh}, the master's size`, geo.nw === 700 && geo.nh === 700);
    ok('shown square (no squash or stretch)', Math.abs(geo.w / geo.h - geo.nw / geo.nh) < 0.001, `${geo.w}×${geo.h}`);
    ok(`at least ${MIN}px`, Math.min(geo.w, geo.h) >= MIN, `${geo.w}×${geo.h}`);
    ok('no object-fit crop', geo.fit === 'fill' || geo.fit === 'contain', geo.fit);
    ok('no radius, clip-path or mask', geo.radius === '0px0px' && geo.clip === 'none' && /none/.test(geo.mask), `${geo.radius} ${geo.clip} ${geo.mask}`);
    ok('no transform, filter or opacity on the mark', geo.transform === 'none' && geo.filter === 'none' && geo.opacity === '1', `${geo.transform} ${geo.filter} ${geo.opacity}`);
    ok('no ancestor cuts it', geo.clips.length === 0, geo.clips.join(', '));
    ok('the whole tile is on the page', geo.onScreen);
    ok('nothing is laid over it (above the tube)', geo.onTop);

    // the rendered ink, measured off real pixels: its box must have the
    // master's proportions (catches a squash the box check could miss)
    const shot = await page.locator('#mark').screenshot({ animations: 'disabled' });
    const ink = await page.evaluate(async ({ b64 }) => {
      const { MASTER, SHAPES, masterBounds } = await import('./brand/master.js');
      const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
      const inkBox = (img, w, h) => {
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        const g = c.getContext('2d'); g.drawImage(img, 0, 0, w, h);
        const d = g.getImageData(0, 0, w, h).data; let x0 = w, y0 = h, x1 = -1, y1 = -1;
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4;
          if (d[i + 1] > 128) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
        return { w: x1 - x0 + 1, h: y1 - y0 + 1, d };
      };
      const shotImg = await load('data:image/png;base64,' + b64);
      const r = inkBox(shotImg, shotImg.naturalWidth, shotImg.naturalHeight);
      const b = masterBounds();
      // IoU of the file against the trace, in the master's own 700 frame
      const file = await load(document.getElementById('mark').src);
      const f = inkBox(file, 700, 700);
      const c = document.createElement('canvas'); c.width = c.height = 700;
      const g = c.getContext('2d'); g.fillStyle = '#fff';
      for (const k of SHAPES) { const p = MASTER[k]; g.beginPath(); for (let i = 0; i < p.length; i += 2) i ? g.lineTo(p[i], p[i + 1]) : g.moveTo(p[i], p[i + 1]); g.closePath(); g.fill(); }
      const t = g.getImageData(0, 0, 700, 700).data; let and = 0, or = 0;
      for (let i = 0; i < t.length; i += 4) { const a = f.d[i + 1] > 128, bb = t[i] > 128; if (a && bb) and++; if (a || bb) or++; }
      return { px: shotImg.naturalWidth, aspect: r.w / r.h, master: b.w / b.h, inkW: r.w, iou: and / or };
    }, { b64: shot.toString('base64') });
    const tol = 2 / Math.min(ink.inkW, 1e9);   // ±1 device pixel at each edge
    ok(`the rendered ink keeps the master's proportions (${ink.aspect.toFixed(4)} vs ${ink.master.toFixed(4)}, ±${(tol * 100).toFixed(1)}%)`,
      Math.abs(ink.aspect / ink.master - 1) <= tol, `${ink.px}px shot`);
    // brand/master/README.md: the files read 0.986-0.997 against the trace with
    // the tracer's own rasteriser; a file reading well under 0.98 is a different
    // drawing. Chromium's antialiased fill reads the same file a little lower.
    if (first) ok(`the file is the traced face (IoU ${ink.iou.toFixed(4)} ≥ 0.975)`, ink.iou >= 0.975);

    // every colour the launcher paints, outside the face file and the covers
    const paint = await page.evaluate((allowed) => {
      const bad = [];
      const els = [...document.querySelectorAll('body, body *')].filter((e) => !e.closest('.cover-wrap') && e.id !== 'mark' && !e.closest('[hidden]'));
      for (const e of els) {
        for (const pseudo of [null, '::before', '::after']) {
          const s = getComputedStyle(e, pseudo);
          if (pseudo && (s.content === 'none' || s.content === 'normal')) continue;
          if (s.display === 'none') continue;
          const checks = [['color', s.color], ['background-color', s.backgroundColor]];
          for (const side of ['Top', 'Right', 'Bottom', 'Left']) if (parseFloat(s[`border${side}Width`]) > 0 && s[`border${side}Style`] !== 'none') checks.push([`border-${side}`, s[`border${side}Color`]]);
          if (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) checks.push(['outline', s.outlineColor]);
          for (const [k, v] of checks) if (!(allowed.includes(v) || (k === 'background-color' && v === 'rgba(0, 0, 0, 0)'))) bad.push(`${e.tagName.toLowerCase()}.${e.className || e.id}${pseudo || ''} ${k}: ${v}`);
          if (s.textShadow !== 'none') bad.push(`${e.tagName}.${e.className} text-shadow`);
          if (s.boxShadow !== 'none') bad.push(`${e.tagName}.${e.className} box-shadow`);
          if (s.opacity !== '1') bad.push(`${e.tagName}.${e.className} opacity ${s.opacity}`);
          if (s.filter !== 'none' || s.mixBlendMode !== 'normal') bad.push(`${e.tagName}.${e.className} filter/blend`);
          if (s.backgroundImage !== 'none' && !e.classList.contains('crt-scan')) bad.push(`${e.tagName}.${e.className} background-image`);
        }
      }
      // the SHAREZ wordmark: paper on nothing, one flat colour
      const c = document.getElementById('logo'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      const seen = new Set();
      for (let i = 0; i < d.length; i += 4) if (d[i + 3]) seen.add(`${d[i]},${d[i + 1]},${d[i + 2]},${d[i + 3]}`);
      return { bad, logo: [...seen] };
    }, ALLOWED);
    ok('every launcher colour is true ink, paper or magenta, fully opaque', paint.bad.length === 0, '\n      ' + paint.bad.slice(0, 12).join('\n      '));
    ok('the SHAREZ wordmark is one flat paper white', paint.logo.length === 1 && paint.logo[0] === '255,255,255,255', paint.logo.join(' '));
    ok('no page errors', errors.length === 0, errors.join(' | '));
    if (SHOTS) await page.screenshot({ path: path.join(ROOT, `brand/screenshots/check-${label.replace(/\s/g, '-')}.png`) });
    first = false;
    await page.close();
  }

  // with the tube on, the scanlines are pure ink and never cross the face
  console.log('\nthe tube (F2)');
  const tube = await browser.newPage({ viewport: { width: 1280, height: 860 } });
  await tube.addInitScript(() => { try { sessionStorage.setItem('sharezBooted', '1'); } catch {} });
  await tube.goto(base, { waitUntil: 'load' });
  await tube.waitForFunction(() => window.__sharez && window.__sharez.ready);
  const t = await tube.evaluate(() => { __sharez.setTube(true); const m = document.getElementById('mark'), r = m.getBoundingClientRect();
    const pts = [[.1, .1], [.5, .5], [.9, .9], [.2, .8]].map(([a, b]) => document.elementFromPoint(r.left + r.width * a, r.top + r.height * b) === m);
    return { on: !document.documentElement.classList.contains('flat'), clear: pts.every(Boolean) }; });
  ok('F2 turns the tube on', t.on);
  ok('...and the face stays above the scanlines', t.clear);
  await tube.close();

  // the mark must not drop under 44px however narrow the page gets
  console.log('\nthe floor');
  const tiny = await browser.newPage({ viewport: { width: 240, height: 480 } });
  await tiny.goto(base, { waitUntil: 'load' });
  const tw = await tiny.evaluate(() => { const r = document.getElementById('mark').getBoundingClientRect(); return [r.width, r.height]; });
  ok(`at 240px wide the mark is still at least ${MIN}px and square`, Math.min(...tw) >= MIN && tw[0] === tw[1], tw.join('×'));
  await tiny.close();

  await browser.close(); server.close();
  console.log(`\n${pass}/${pass + fail} passed`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
