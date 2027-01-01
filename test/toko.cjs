// Toko Midori / Tomorrow House Oy site gate:  NODE_PATH=$(npm root -g) node test/toko.cjs
//
// Checks toko/ (six pages) on disk and rendered in Chromium, served under
// /Sharez/ the way Pages serves it. It fails if:
//   · a forbidden word appears anywhere in toko/: commercial terms (commission,
//     VAT, rates, fees, invoices), a client or brand Toko has not cleared, a
//     hidden name, or the team member while flags.show_markus is false (the
//     names are rot13 below, so this file does not carry them in plain text)
//   · the work list names anything but AriTunes and the two published games
//   · the DRAFT banner or noindex disagree with content.json's toko_go_ahead
//   · a placeholder on a page is not listed in content.json (or the reverse), or
//     the site goes live with any placeholder left
//   · a colour outside the Toko palette is painted, magenta is body copy, small text
//     sits on magenta (white on magenta is 4.0:1, so it must be large text), or a
//     gradient, shadow, photo or any motion but the hero face's blink appears
//   · the header logo is not the canon lockup
//   · a page has sideways scroll on a phone, a control under 44px, a mark under 44px,
//     a missing alt, a second email address, or a local link that goes nowhere
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const DIR = path.join(ROOT, 'toko');
const rot13 = (s) => s.replace(/[a-z]/gi, (c) => String.fromCharCode((c <= 'Z' ? 65 : 97) + (c.toLowerCase().charCodeAt(0) - 97 + 13) % 26));

// names and brands that must never appear (rot13)
const HIDDEN = ['fhcrefpnyr', 'fhcre fpnyr', 'irvxxnhf', 'xvaqerq', 'havorg', 'orgffba', 'yrbirtnf', 'argrag', 'lttqenfvy',
  "cynl'a tb", 'xnzov', 'firafxn fcry', 'abefx gvccvat', 'qnafxr fcvy', 'ribyhgvba tnzvat', 'fzvyr fvtany'].map(rot13);
const TEAM = rot13('znexhf');              // the team member: only behind flags.show_markus
// commercial terms and outreach words
const COMMERCIAL = ['commission', 'retainer', 'rate card', 'hourly', 'per hour', 'invoice', 'invoicing', 'markup', 'prospect', 'target list', 'pricing'];
const FORBIDDEN_RE = [/\bVAT\b/i, /\bALV\b/, /€|\bEUR\b|\$\s?\d/, /\d\s?%/, /\bPAF\b/];
const EMAIL = 'toko@tokomidori.com';
const WORK_TITLES = ['AriTunes', 'Bone Dust', 'Die by the Blade'];
const PAGES = ['', 'services/', 'work/', 'partners/', 'company/', 'contact/'];
const RGB = new Set(['rgb(0, 0, 0)', 'rgb(255, 255, 255)', 'rgb(240, 2, 127)', 'rgb(12, 12, 14)', 'rgb(21, 21, 24)', 'rgb(42, 42, 48)', 'rgb(154, 154, 162)', 'rgba(0, 0, 0, 0)']);
const MAGENTA = 'rgb(240, 2, 127)';

let pass = 0, fail = 0;
const ok = (name, cond, info = '') => { if (cond) { pass++; console.log('  ok  ', name); } else { fail++; console.log('  FAIL', name, info); } };
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const TEXT = /\.(html|css|js|json|svg|md|txt)$/;
const readJSON = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));

const content = readJSON(path.join(DIR, 'content.json'));
const live = content.gates && content.gates.toko_go_ahead === true;

console.log('content.json');
ok('one gate, toko_go_ahead, a boolean', Object.keys(content.gates || {}).join() === 'toko_go_ahead' && typeof content.gates.toko_go_ahead === 'boolean', JSON.stringify(content.gates));
ok('flags.show_markus is a boolean', content.flags && typeof content.flags.show_markus === 'boolean');
ok('work names only AriTunes and the two published games', content.work.map((w) => w.title).join('|') === WORK_TITLES.join('|'), content.work.map((w) => w.title).join('|'));
ok('every work item has an approved flag, a source and a unique id', content.work.every((w) => typeof w.approved === 'boolean' && w.sources && w.sources.length) && new Set(content.work.map((w) => w.id)).size === content.work.length);
ok('contact is toko@tokomidori.com', content.company.email === EMAIL);
ok('demos are labelled', content.demos.label === 'Interactive demos, not client work');
ok('the team member is a placeholder in content.json, not a real name', /PLACEHOLDER/.test(content.people.team_member.name));

console.log('\nthe files');
const files = walk(DIR).filter((f) => TEXT.test(f));
const rel = (f) => path.relative(DIR, f) || f;
let bad = [];
for (const f of files) {
  const s = fs.readFileSync(f, 'utf8'), low = s.toLowerCase();
  for (const w of HIDDEN.concat(COMMERCIAL)) if (low.includes(w)) bad.push(`${rel(f)}: "${w}"`);
  for (const re of FORBIDDEN_RE) if (re.test(s) && !(String(re) === String(/\d\s?%/) && /\.(css|js)$/.test(f))) bad.push(`${rel(f)}: ${re}`);
  if (content.flags.show_markus === false && low.replace(/show_markus/g, '').includes(TEAM)) bad.push(`${rel(f)}: team member named while the flag is off`);
}
ok('no hidden name, commercial term or uncleared brand anywhere in toko/', bad.length === 0, '\n      ' + bad.join('\n      '));
const mails = new Set(); for (const f of files) for (const m of fs.readFileSync(f, 'utf8').match(/[\w.+-]+@[\w-]+\.[\w.-]+/g) || []) mails.add(m);
ok('the only email address is toko@tokomidori.com', [...mails].join() === EMAIL, [...mails].join());
const svgs = files.filter((f) => f.endsWith('.svg'));
ok('brand SVGs use only magenta and white', svgs.every((f) => (fs.readFileSync(f, 'utf8').match(/#[0-9a-f]{6}/gi) || []).every((c) => ['#f0027f', '#ffffff'].includes(c.toLowerCase()))));
ok('no tracking, no third-party requests in the code', !files.filter((f) => /\.(html|js|css)$/.test(f)).some((f) => /(googletagmanager|google-analytics|gtag\(|fbq\(|hotjar|fonts\.googleapis|<form|<iframe|@import)/i.test(fs.readFileSync(f, 'utf8'))));

const placeholderIds = new Set(content.placeholders.map((p) => p.id));
const htmlIds = new Set();
for (const p of PAGES) {
  const file = path.join(DIR, p, 'index.html'), s = fs.readFileSync(file, 'utf8'), name = p || 'home';
  ok(`${name}: noindex ${live ? 'absent' : 'present'}`, live ? !/name="robots"/.test(s) : /<meta name="robots" content="noindex, nofollow">/.test(s));
  ok(`${name}: DRAFT banner ${live ? 'absent' : 'present'}`, live ? !/id="draft"/.test(s) : /<div class="draft" id="draft"/.test(s));
  ok(`${name}: one h1, a title, a description`, (s.match(/<h1[ >]/g) || []).length === 1 && /<title>[^<]+<\/title>/.test(s) && /<meta name="description" content="[^"]+">/.test(s));
  ok(`${name}: every img has alt text (empty only for decoration)`, (s.match(/<img\b[^>]*>/g) || []).every((t) => /\balt="/.test(t)));
  ok(`${name}: mailto links go to ${EMAIL}`, (s.match(/mailto:[^"]+/g) || []).every((m) => m === `mailto:${EMAIL}`));
  for (const m of s.matchAll(/data-ph="([^"]+)"/g)) htmlIds.add(m[1]);
  const broken = [];
  for (const m of s.matchAll(/(?:href|src)="([^"#]*)(?:#[^"]*)?"/g)) {
    const u = m[1]; if (!u || /^(https?:|mailto:)/.test(u)) continue;
    let t = path.resolve(path.join(DIR, p), u); if (u.endsWith('/') || !path.extname(t)) t = path.join(t, 'index.html');
    if (!fs.existsSync(t)) broken.push(u);
  }
  ok(`${name}: every local link and file exists`, broken.length === 0, broken.join());
}
ok('every placeholder on a page is listed in content.json, and every listed one is on a page', [...htmlIds].sort().join() === [...placeholderIds].sort().join(), `pages ${[...htmlIds].sort()} vs json ${[...placeholderIds].sort()}`);
ok('placeholders cleared before going live', !live || (htmlIds.size === 0 && !files.some((f) => /PLACEHOLDER/.test(fs.readFileSync(f, 'utf8')) && !f.endsWith('content.json'))));

// ---- rendered
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  let u = decodeURIComponent(req.url.split('?')[0]);
  if (!u.startsWith('/Sharez/')) { res.writeHead(404); return res.end(); }   // Pages serves the repo under /Sharez/
  let f = path.join(ROOT, u.slice('/Sharez/'.length));
  if (!f.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) { res.writeHead(404); return res.end('not found'); }
  res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});

(async () => {
  await new Promise((r) => server.listen(0, r));
  const base = `http://localhost:${server.address().port}/Sharez/toko/`;
  const browser = await chromium.launch();
  const sizes = [['desktop', { width: 1280, height: 800 }], ['phone', { width: 390, height: 844 }]];
  for (const [label, vp] of sizes) {
    for (const p of PAGES) {
      const name = `${label} ${p || 'home'}`;
      console.log(`\n${name}`);
      const ctx = await browser.newContext({ viewport: vp, hasTouch: label === 'phone' });
      const page = await ctx.newPage();
      const errors = []; page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
      const external = []; page.on('request', (r) => { if (!r.url().startsWith(`http://localhost:${server.address().port}`)) external.push(r.url()); });
      await page.goto(base + p, { waitUntil: 'load' });
      await page.waitForFunction(() => document.documentElement.dataset.ready, null, { timeout: 8000 }).catch(() => {});
      const r = await page.evaluate(([RGB, MAGENTA]) => {
        const allowed = new Set(RGB), bad = [], magentaText = [], small = [], smallOnMagenta = [], effects = [];
        for (const el of document.body.querySelectorAll('*')) {
          const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') continue;
          for (const k of ['color', 'backgroundColor']) if (!allowed.has(cs[k])) bad.push(`${el.tagName}.${el.className} ${k} ${cs[k]}`);
          for (const s of ['Top', 'Right', 'Bottom', 'Left']) if (parseFloat(cs['border' + s + 'Width']) > 0 && !allowed.has(cs['border' + s + 'Color'])) bad.push(`${el.tagName}.${el.className} border ${cs['border' + s + 'Color']}`);
          const own = !el.closest('svg') && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
          const px = parseFloat(cs.fontSize), bold = parseInt(cs.fontWeight, 10) >= 700, large = px >= 24 || (px >= 18.66 && bold);
          if (own && cs.color === MAGENTA && !large) magentaText.push(`${el.tagName} ${px}px "${el.textContent.trim().slice(0, 30)}"`);
          if (own && !large) { let a = el, bg = 'rgba(0, 0, 0, 0)'; while (a && a.nodeType === 1) { const c = getComputedStyle(a).backgroundColor; if (c !== 'rgba(0, 0, 0, 0)') { bg = c; break; } a = a.parentElement; }
            if (bg === MAGENTA) smallOnMagenta.push(`${el.tagName}.${el.className} ${px}px ${cs.fontWeight} "${el.textContent.trim().slice(0, 24)}"`); }
          for (const pe of [cs, getComputedStyle(el, '::before'), getComputedStyle(el, '::after')]) {
            if (pe.backgroundImage && pe.backgroundImage !== 'none') effects.push(`${el.tagName}.${el.className} background-image`);
            if (pe.boxShadow && pe.boxShadow !== 'none') effects.push(`${el.tagName}.${el.className} box-shadow`);
            if (pe.textShadow && pe.textShadow !== 'none') effects.push(`${el.tagName}.${el.className} text-shadow`);
          }
          if (el.matches('.nav a, .btn, .foot a, .card .links a, .kit figcaption a, .brand')) { const b = el.getBoundingClientRect(); if (b.height < 43.5 || b.width < 43.5) small.push(`${el.textContent.trim().slice(0, 20)} ${Math.round(b.width)}x${Math.round(b.height)}`); }
        }
        const mark = document.querySelector('.brand img').getBoundingClientRect();
        const anims = document.getAnimations().map((a) => [a.animationName, a.effect && a.effect.target && a.effect.target.getAttribute('class')]);
        const imgs = [...document.images].map((i) => i.getAttribute('src'));
        return { bad, magentaText, small, smallOnMagenta, effects, anims, imgs, logo: document.querySelector('.brand img').getAttribute('src'), mark: [mark.width, mark.height], over: document.documentElement.scrollWidth - innerWidth,
          ready: document.documentElement.dataset.ready, banner: !!document.getElementById('draft') && !document.getElementById('draft').hidden && getComputedStyle(document.getElementById('draft')).display !== 'none',
          text: document.body.innerText, cards: [...document.querySelectorAll('#work-list [data-work]')].map((e) => e.querySelector('h3').textContent),
          proof: [...document.querySelectorAll('[data-proof] [data-work] b')].map((e) => e.textContent), tile: [...document.querySelectorAll('[data-proof] .tile b')].map((e) => e.textContent).join(),
          aritunes: [...document.querySelectorAll('#work-list a')].map((a) => a.href).find((h) => /aritunes\/$/.test(h)),
          demo: document.querySelector('#demo-label') && document.querySelector('#demo-label').textContent,
          demoHref: document.querySelector('#demo-label') && [...document.querySelectorAll('a')].find((a) => /demo disk/i.test(a.textContent) && a.classList.contains('btn')).href,
          team: !!document.querySelector('[data-person]'), ph: document.querySelectorAll('.ph').length };
      }, [[...RGB], MAGENTA]);
      ok('content.json loaded', r.ready === '1', r.ready);
      ok(`DRAFT banner ${live ? 'hidden' : 'visible'}`, live ? !r.banner : r.banner);
      ok('only Toko palette colours are painted', r.bad.length === 0, '\n      ' + [...new Set(r.bad)].slice(0, 6).join('\n      '));
      ok('magenta is never body copy', r.magentaText.length === 0, r.magentaText.slice(0, 4).join(' | '));
      ok('controls are at least 44px', r.small.length === 0, r.small.join(' | '));
      ok('the header mark is at least 44px', r.mark[0] >= 44 && r.mark[1] >= 44, r.mark.join('x'));
      ok('the header logo is the canon lockup', /assets\/lockup(-reverse)?\.svg$/.test(r.logo), r.logo);
      ok('no small text on magenta', r.smallOnMagenta.length === 0, r.smallOnMagenta.slice(0, 4).join(' | '));
      ok('no gradients or shadows', r.effects.length === 0, [...new Set(r.effects)].slice(0, 4).join(' | '));
      ok('no photos: every image is a brand file', r.imgs.every((u) => /assets\/(lockup(-reverse)?|badge|face-[a-z]+)\.svg$|assets\/logo-original\.png$/.test(u)), r.imgs.join());
      ok('the blink is the only motion', r.anims.every(([n, c]) => n === 'blink' && /\beye\b/.test(c || '')) && (p === '' ? r.anims.length === 2 : r.anims.length === 0), JSON.stringify(r.anims));
      ok('no sideways scroll', r.over <= 0, `${r.over}px`);
      ok('no Markus on the page while the flag is off', !r.team && !r.text.toLowerCase().includes(TEAM));
      ok('no request leaves the site', external.length === 0, external.join(' '));
      ok('no errors', errors.length === 0, errors.join(' | '));
      if (p === '' || p === 'services/') ok('proof strip names the three cleared names, AriTunes on the magenta tile', r.proof.join('|') === WORK_TITLES.join('|') && r.tile === 'AriTunes', r.proof.join('|') + ' tile ' + r.tile);
      if (p === 'work/') {
        ok('work page shows AriTunes and the two published games, nothing else', r.cards.join('|') === WORK_TITLES.join('|'), r.cards.join('|'));
        ok('demos labelled "Interactive demos, not client work", linked to the Sharez launcher', r.demo === content.demos.label && r.demoHref === `http://localhost:${server.address().port}/Sharez/`, `${r.demo} ${r.demoHref}`);
        const res = await page.request.get(r.aritunes || base + 'nope'); ok('the AriTunes link resolves', res.ok(), r.aritunes);
      }
      const want = (fs.readFileSync(path.join(DIR, p, 'index.html'), 'utf8').match(/data-ph="/g) || []).length;
      if (live) ok('no placeholder left on a live page', r.ph === 0); else if (want) ok(`${want} placeholder(s) visibly labelled`, r.ph === want && /PLACEHOLDER · Toko to supply/i.test(r.text), String(r.ph));
      await ctx.close();
    }
  }
  // reduced motion: the blink stops too
  {
    const ctx = await browser.newContext({ viewport: sizes[0][1], reducedMotion: 'reduce' }), page = await ctx.newPage();
    await page.goto(base, { waitUntil: 'load' });
    const n = await page.evaluate(() => document.getAnimations().length);
    console.log('\nreduced motion');
    ok('no motion at all under prefers-reduced-motion', n === 0, String(n));
    await ctx.close();
  }
  // the Markus flag, flipped in the browser only: the card appears, labelled, and nothing else changes
  {
    const ctx = await browser.newContext({ viewport: sizes[0][1] }), page = await ctx.newPage();
    await page.route('**/toko/content.json', async (route) => { const j = readJSON(path.join(DIR, 'content.json')); j.flags.show_markus = true; await route.fulfill({ json: j }); });
    await page.goto(base + 'company/', { waitUntil: 'load' });
    await page.waitForFunction(() => document.documentElement.dataset.ready, null, { timeout: 8000 }).catch(() => {});
    const t = await page.evaluate(() => { const e = document.querySelector('[data-person="member"]'); return e ? e.innerText : ''; });
    console.log('\nflag test');
    ok('with show_markus true the team card shows, still marked PLACEHOLDER', /PLACEHOLDER/.test(t), t);
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log(`\n${pass}/${pass + fail} passed`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
