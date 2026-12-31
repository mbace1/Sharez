// What every browser test here needs: the real page, held still. The game's own
// loop is stopped, and a test moves it by hand: tick(n, ms) steps without drawing,
// paint() draws one picture.
const path = require('node:path'), fs = require('node:fs');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '../..');
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png' };
const SEAM = `
window.__place = await import('./place.js?v=24');
{ const R = __place.renderer, real = R.render.bind(R); window.blind = false; window.airy = false; R.render = (s, c) => { if (!blind || s !== __place.scene && !c.isOrthographicCamera || airy && __place.fogOf() && s === __place.fogOf().scene && __place.fogOf().quad.material !== __place.fogOf().look) real(s, c); }; }          // airy: the fog goes on flowing while nothing is drawn
window.tick = (n, ms = 1000 / 30, act) => { blind = true; const fog = __place.fogOf(); if (fog) fog.hold = !airy; try { for (let i = 0; i < n; i++) { if (act) act(); frame(last + ms); } } finally { blind = false; if (fog) fog.hold = false; } };
window.paint = () => { const i = __place.renderer.info; i.autoReset = false; i.reset(); frame(last + 1); const r = { calls: i.render.calls, tris: i.render.triangles }; i.autoReset = true; return r; };
`;
const launch = () => chromium.launch({ executablePath: process.env.CHROMIUM_BINARY, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
async function open(b, { w = 640, h = 360, query = '', phone = false, tablet = false, dpr = 1, seam = '', seed = '' } = {}) {
  const p = await b.newPage(tablet ? { viewport: { width: w, height: h }, deviceScaleFactor: dpr, hasTouch: true, isMobile: true } : phone ? { viewport: { width: w < 500 || h < 500 ? w : 410, height: w < 500 || h < 500 ? h : 914 }, deviceScaleFactor: dpr, hasTouch: true, isMobile: true } : { viewport: { width: w, height: h } }); p.errors = [];
  p.on('pageerror', e => p.errors.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED/.test(m.text())) p.errors.push(m.text()); });
  await p.route('**/*', route => {
    const url = new URL(route.request().url()), file = path.resolve(root, url.pathname.slice('/Sharez/'.length));
    if (!url.pathname.startsWith('/Sharez/') || !file.startsWith(root + path.sep) || !fs.existsSync(file)) return route.abort();
    const contentType = TYPES[path.extname(file)] || 'application/octet-stream';
    if (file !== path.join(root, 'sange/main.js')) return route.fulfill({ path: file, contentType });
    return route.fulfill({ contentType, body: fs.readFileSync(file, 'utf8').replace('await warm();', '') + SEAM + seam });          // held still, there is nothing to warm up for; the launcher's own tests load the page as it is
  });
  if (tablet) await p.addInitScript(() => Object.defineProperty(navigator, 'platform', { get: () => 'MacIntel' }));          // what an iPad says it is
  await p.addInitScript(seed => {
    const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = cb => cb.name === 'loop' ? 1 : raf(cb); if (!seed) return;
    let a = [...seed].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261) >>> 0;      // the same dice every time
    Math.random = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }, seed);
  await p.goto('http://localhost/Sharez/sange/index.html' + query);
  const ready = p.waitForFunction(() => window.__sange && window.paint && document.querySelector('.sange-boot')?.hidden !== false, null, { polling: 50, timeout: 60000 }); let watch;
  // a page that has thrown on its way up is not going to come up: say what it said, and soon
  const broken = new Promise((_, no) => { let n = 0; watch = setInterval(() => { if (p.errors.length && ++n > 40) no(new Error('it did not start: ' + p.errors.join(' | '))); }, 200); }); ready.catch(() => {}); broken.catch(() => {});
  try { await Promise.race([ready, broken]); } finally { clearInterval(watch); }
  return p;
}
module.exports = { root, launch, open };
