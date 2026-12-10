// AriTunes sites gate:  NODE_PATH=$(npm root -g) node test/aritunes.cjs
//
// Checks aritunes/ (the public site) and aritunes/client/ (the client
// sales hub, plus client/sales-sheet.html), on disk and rendered in Chromium. It fails if:
//   · a hidden name appears anywhere (the list is rot13 below, so this file
//     does not carry the names in plain text)
//   · PAF appears on the public site, or near a hidden name anywhere
//   · a forbidden word appears: commission, VAT, rates, other brands, operators
//   · a colour outside the AriTunes brand is used
//   · the DRAFT banner or the public site's noindex disagree with toko_go_ahead
//     (the client sales hub and sales sheet are always noindex)
//   · the public site lacks its v2 sections, or embeds a reel not listed in content.json
//   · the client sales hub lacks a section, the verbatim cold email, or the placeholder labels
//   · a claim without approved: true is rendered (PAF shows only once approved)
//   · the demos are not labelled as not AriTunes client work
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const DIR = path.join(ROOT, 'aritunes');
const rot13 = (s) => s.replace(/[a-z]/gi, (c) => String.fromCharCode((c <= 'Z' ? 65 : 97) + (c.toLowerCase().charCodeAt(0) - 97 + 13) % 26));

// hidden everywhere
const HIDDEN = ['irvxxnhf'].map(rot13);
// forbidden words: commercial terms, other brands, gambling operators
const FORBIDDEN = ['pbzzvffvba', 'fhcrefpnyr', 'fhcre fpnyr', 'xvaqerq', 'havorg', 'orgffba', 'yrbirtnf', 'argrag', 'lttqenfvy',
  "cynl'a tb", 'xnzov', 'firafxn fcry', 'abefx gvccvat', 'qnafxr fcvy', 'ribyhgvba tnzvat', 'fzvyr fvtany', 'engr pneq', 'cre ubhe', 'cebfcrpg',
  'pbzrba', 'uvccbf', 'fhcreorg', 'fxvyybaarg', 'jvyqm', 'abeqcynl', 'oyvkk', 'fhbzvirgb', 'nzore ragregnvazrag', 'fhbzvxnfvab', 'ze terra', 'tenagheb', 'ghcynhf', 'ornmg', 'cynlbwb', 'xnahhan', 'pehapulebyy', 'unirev', 'gbzbeebj ubhfr',
  // the regulated-entertainment segment stays generic: no sector words, no regulatory or market dates
  'bcrengbe', 'tnzoyvat', 'pnfvab', 'orggvat', 'yvprafrq', 'why 2027', 'whyl 2027', 'enuncryv']
  .map(rot13).concat(HIDDEN);
const FORBIDDEN_RE = [/\bVAT\b/i, /\bALV\b/, /€|\bEUR\b/, /f0027f/i, /\bATG\b/, /\bEEG\b/];
// on the rendered pages only (CSS uses % freely): no percentages, so no rates or shares
const RENDER_RE = [/\d\s?%/];
const PAF = /\bPAF\b/;
const BRAND = new Set(['0047ff', '181614', 'fdfcf9', 'ffffff']);
const BRAND_RGB = new Set(['rgb(0, 71, 255)', 'rgb(24, 22, 20)', 'rgb(253, 252, 249)', 'rgb(255, 255, 255)', 'rgba(0, 0, 0, 0)']);

let pass = 0, fail = 0;
const ok = (name, cond, info = '') => { if (cond) { pass++; console.log('  ok  ', name); } else { fail++; console.log('  FAIL', name, info); } };
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const TEXT = /\.(html|css|js|json|svg|md|txt)$/;
const near = (s, a, b, span = 300) => { const re = new RegExp(a.source, 'gi'); let m; while ((m = re.exec(s))) { if (b.some((w) => s.slice(Math.max(0, m.index - span), m.index + span).toLowerCase().includes(w))) return true; } return false; };

const content = JSON.parse(fs.readFileSync(path.join(DIR, 'content.json'), 'utf8'));
const clientContent = JSON.parse(fs.readFileSync(path.join(DIR, 'client', 'content.json'), 'utf8'));
const allClaims = content.claims.concat(clientContent.claims);
const live = content.gates && content.gates.toko_go_ahead === true;
const EMAIL = 'toko@tokomidori.com';
// Toko's cold email, verbatim (line breaks and commas are not compared)
const COLD_EMAIL = "Hi [Name], hope you're well. / I saw [specific trigger] for [Game] and wanted to reach out. / I represent AriTunes, the Finnish studio led by Ari Pulkkinen (Angry Birds, Trine, Resogun) and audio lead on SAROS. They're taking on a small number of projects for [year] across music, sound design and audio direction. / No obligation. If audio is still open on [Game], I'd be happy to send a short reel and availability. / Best, Toko Midori, Sales representative, AriTunes";

console.log('content.json');
ok('one gate, toko_go_ahead, a boolean', Object.keys(content.gates || {}).join() === 'toko_go_ahead' && typeof content.gates.toko_go_ahead === 'boolean', JSON.stringify(content.gates));
ok('every claim has a boolean approved flag', allClaims.every((c) => typeof c.approved === 'boolean'));
ok('every claim names its sites and a source', allClaims.every((c) => Array.isArray(c.sites) && c.sites.length && c.sites.every((s) => s === 'public' || s === 'client') && c.sources && c.sources.length));
ok('client/content.json holds only client-only claims', clientContent.claims.every((c) => c.sites.length === 1 && c.sites[0] === 'client'));
ok('content.json (public folder) holds no client-only claim', content.claims.every((c) => c.sites.includes('public')), content.claims.filter((c) => !c.sites.includes('public')).map((c) => c.id).join());
const pafClaims = allClaims.filter((c) => PAF.test(JSON.stringify(c)));
ok('the PAF claim lives in client/content.json', pafClaims.length > 0 && pafClaims.every((c) => clientContent.claims.includes(c)));
const approvedIds = new Set(allClaims.filter((c) => c.approved === true).map((c) => c.id));
const pafApproved = pafClaims.some((c) => c.approved === true);
ok('one id per claim across both files', new Set(allClaims.map((c) => c.id)).size === allClaims.length);
ok('demos are labelled', content.demos.label === 'Interactive demos, not AriTunes client work');

console.log('\nthe files');
const files = walk(DIR).filter((f) => TEXT.test(f));
// everything the public folder serves, outside client/ (content.json and README included)
const publicFiles = walk(DIR).filter((f) => !f.startsWith(path.join(DIR, 'client') + path.sep));
for (const f of files) {
  const rel = path.relative(ROOT, f), s = fs.readFileSync(f, 'utf8'), low = s.toLowerCase();
  const words = FORBIDDEN.filter((w) => low.includes(w)), pats = FORBIDDEN_RE.filter((r) => r.test(s)).map(String);
  ok(`${rel}: no hidden or forbidden words`, words.length + pats.length === 0, [...words.map((w) => rot13(w) + ' (rot13)'), ...pats].join(', '));
  ok(`${rel}: PAF never near a hidden name`, !near(s, PAF, HIDDEN));
  if (/\.(css|html|js|svg)$/.test(f)) {
    const hex = [...new Set((s.match(/#[0-9a-f]{3,8}\b/gi) || []).map((h) => h.slice(1).toLowerCase()))]
      .map((h) => h.length === 3 ? h.split('').map((c) => c + c).join('') : h);
    const bad = hex.filter((h) => !BRAND.has(h)).concat(/\b(rgba?|hsla?)\(/i.test(s) ? ['rgb()/hsl()'] : []);
    ok(`${rel}: only brand colours`, bad.length === 0, bad.join(' '));
  }
}
for (const f of publicFiles) {
  const s = fs.readFileSync(f, TEXT.test(f) ? 'utf8' : 'latin1');
  ok(`${path.relative(ROOT, f)}: no PAF in the public folder`, !PAF.test(s));
}
{
  const s = fs.readFileSync(path.join(DIR, 'client', 'index.html'), 'utf8');
  ok(`client page: ${EMAIL} as a mailto link in the hero CTA and the contact section`,
    /<header[\s\S]*href="mailto:toko@tokomidori\.com"[\s\S]*<\/header>/.test(s) && /id="contact"[\s\S]*href="mailto:toko@tokomidori\.com"/.test(s));
  ok('client page keeps the aritunes.com link', s.includes('href="https://aritunes.com/"'));
  ok('client page: the cold email is sent from Toko\'s own address', /never from a client's/.test(s));
}
{
  const s = fs.readFileSync(path.join(DIR, 'index.html'), 'utf8');
  ok(`public site: the contact CTA names Toko with a mailto to ${EMAIL}`, /id="contact"[\s\S]*Toko Midori[\s\S]*href="mailto:toko@tokomidori\.com"/.test(s));
}
ok('reels: real YouTube ids, each with a local thumbnail', (content.reels || []).length > 0 && content.reels.every((v) => /^[\w-]{11}$/.test(v.id) && fs.existsSync(path.join(DIR, v.thumb))));
for (const f of ['aritunes/index.html', 'aritunes/client/index.html', 'aritunes/client/sales-sheet.html']) {
  const s = fs.readFileSync(path.join(ROOT, f), 'utf8');
  const noindex = /<meta name="robots" content="noindex/.test(s);
  if (f.includes('/client/')) ok(`${f}: noindex (the sales hub is not for search engines)`, noindex);
  else ok(`${f}: noindex ${live ? 'removed (go-ahead given)' : 'on while the draft is'}`, live ? !noindex : noindex);
  const banner = /id="draft"/.test(s);
  ok(`${f}: DRAFT banner ${live ? 'removed' : 'in place'}`, live ? !banner : banner);
}
const assets = fs.readdirSync(path.join(DIR, 'assets'));
ok('no Toko artwork among the assets', !assets.some((a) => /face|toko|smile/i.test(a)), assets.join(' '));

// ── rendered ──
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('404'); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});

(async () => {
  await new Promise((r) => server.listen(0, r));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  for (const [name, url, isClient, isSheet] of [['public site', 'aritunes/', false], ['client sales hub', 'aritunes/client/', true], ['sales sheet', 'aritunes/client/sales-sheet.html', true, true], ['pitch deck', 'aritunes/client/deck.html', true, true],
    ...['plan', 'targets', 'materials', 'outreach', 'chat'].map((v) => [`client sales hub, ${v} view`, `aritunes/client/#${v}`, true])]) {
    for (const [vw, opts] of [['desktop', { viewport: { width: 1280, height: 860 } }], ['phone', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]]) {
      console.log(`\n${name}, ${vw}`);
      const page = await browser.newPage(opts);
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => { if (m.type() === 'error' && !/fonts\.(googleapis|gstatic)/.test(m.text())) errors.push(m.text()); });
      await page.goto(base + url, { waitUntil: 'load' });
      await page.waitForFunction(() => document.documentElement.dataset.ready);
      const r = await page.evaluate((allowed) => {
        const text = document.body.innerText;
        const bad = [];
        for (const e of document.querySelectorAll('body, body *')) {
          const s = getComputedStyle(e);
          if (s.display === 'none') continue;
          for (const [k, v] of [['color', s.color], ['background', s.backgroundColor], ['border', s.borderTopWidth !== '0px' ? s.borderTopColor : null]]) if (v && !allowed.includes(v)) bad.push(`${e.tagName.toLowerCase()}.${e.className} ${k} ${v}`);
        }
        const banner = document.getElementById('draft');
        const demo = [...document.querySelectorAll('#demos a')].map((a) => a.getAttribute('href'));
        return { text, bad, ready: document.documentElement.dataset.ready, banner: banner && !banner.hidden && banner.getBoundingClientRect().height > 0,
          demoLabel: document.querySelector('#demos .demo-note')?.innerText.trim(), demo, credits: document.querySelectorAll('#credits [data-claim], #work-cards [data-claim]').length,
          sections: [...document.querySelectorAll('section[id]')].map((e) => e.id), services: document.querySelectorAll('#services .service').length,
          awards: document.querySelectorAll('#awards [data-claim]').length, press: document.querySelectorAll('#press a').length, steps: document.querySelectorAll('#process .steps li').length,
          reels: [...document.querySelectorAll('[data-yt]')].map((b) => b.dataset.yt), iframes: document.querySelectorAll('iframe').length,
          ytLinks: [...document.querySelectorAll('a[href*="youtube.com/watch"]')].map((a) => new URL(a.href).searchParams.get('v')),
          email: document.getElementById('email-template')?.innerText || '', ph: document.querySelectorAll('.ph').length,
          deckPh: !!document.querySelector('#materials .ph'), targets: [...document.querySelectorAll('#target-list li')].map((e) => e.innerText),
          milestones: document.querySelectorAll('#milestones .row').length, goals: document.querySelectorAll('#goals .card').length,
          shown: [...document.querySelectorAll('[data-claim]')].map((e) => e.dataset.claim),
          chatWarn: document.querySelector('#chat .chat-warn')?.textContent || '', views: [...document.querySelectorAll('[data-view]')].filter((v) => !v.hidden).length, stages: document.querySelectorAll('#pipeline li').length,
          over: document.documentElement.scrollWidth - innerWidth };
      }, [...BRAND_RGB]);
      ok('content.json loaded and rendered', r.ready === '1' && r.credits > 0, `${r.ready} ${r.credits}`);
      const low = r.text.toLowerCase();
      ok('no hidden or forbidden words on the page', !FORBIDDEN.some((w) => low.includes(w)) && !FORBIDDEN_RE.concat(RENDER_RE).some((re) => re.test(r.text)),
        [...FORBIDDEN.filter((w) => low.includes(w)).map(rot13), ...FORBIDDEN_RE.concat(RENDER_RE).filter((re) => re.test(r.text)).map(String)].join());
      ok('only approved claims are rendered', r.shown.every((id) => approvedIds.has(id)), r.shown.filter((id) => !approvedIds.has(id)).join());
      ok(isClient && pafApproved ? 'PAF credit shown, without any qualifier' : 'no PAF on the page', isClient && pafApproved ? PAF.test(r.text) && !/unverified/i.test(r.text) : !PAF.test(r.text));
      ok('the email is on the page', r.text.includes(EMAIL));
      ok('PAF never near a hidden name', !near(r.text, PAF, HIDDEN));
      ok(`DRAFT banner ${live ? 'hidden' : 'visible'}`, live ? !r.banner : r.banner);
      const reelIds = new Set((content.reels || []).map((v) => v.id));
      ok('reels: only the listed YouTube videos, and no player until someone presses play', r.reels.length > 0 && r.reels.every((id) => reelIds.has(id)) && r.ytLinks.every((id) => reelIds.has(id)) && r.iframes === 0, `${r.reels} ${r.iframes}`);
      if (!isSheet) {
        ok('demos labelled "Interactive demos, not AriTunes client work"', /interactive demos, not aritunes client work/i.test(r.demoLabel || ''), r.demoLabel);
        ok('demos go to the Sharez launcher, relative', r.demo.length > 0 && r.demo.every((h) => h === (isClient ? '../../' : '../')), r.demo.join(' '));
      }
      if (!isClient) {
        const need = ['work', 'services', 'awards-section', 'about', 'process', 'demos', 'contact'];
        ok('public sections: ' + need.join(', '), need.every((id) => r.sections.includes(id)), r.sections.join());
        ok('four service sections (music, sound design, audio direction, brand audio)', r.services === 4 && /Music[\s\S]*Sound design[\s\S]*Audio direction[\s\S]*Brand audio/.test(r.text));
        ok('work cards, awards with press, and a how-we-work process', r.credits > 0 && r.awards > 0 && r.press > 0 && r.steps >= 4, `${r.credits} ${r.awards} ${r.press} ${r.steps}`);
        ok('contact names Toko as the sales contact', /Toko Midori is the AriTunes sales contact/.test(r.text));
      } else if (!isSheet) {
        const need = ['plan', 'schedule', 'targets', 'materials', 'credits-section', 'outreach', 'brand-kit', 'next', 'chat', 'contact'];
        ok('the chat says it is public', /this chat is public/i.test(r.chatWarn));
        ok('hub sections: ' + need.join(', '), need.every((id) => r.sections.includes(id)), r.sections.join());
        ok('goals and milestones rendered from client/content.json', r.goals > 0 && r.milestones > 0, `${r.goals} ${r.milestones}`);
        const norm = (t) => t.replace(/[\s,/]+/g, ' ').trim();
        ok('the cold email template, verbatim', norm(r.email) === norm(COLD_EMAIL), r.email);
        ok('placeholders and drafts are labelled (pitch deck included)', r.ph > 0 && r.deckPh);
        ok('one view at a time, and the pipeline meter is drawn', r.views === 1 && r.stages === 6, `${r.views} ${r.stages}`);
        ok('public-safe target list: names only, no addresses or numbers', r.targets.every((t) => !/@|\+?\d{3,}|https?:/.test(t)));
      }
      ok('every painted colour is an AriTunes brand colour', r.bad.length === 0, '\n      ' + r.bad.slice(0, 8).join('\n      '));
      ok('no sideways scroll', r.over <= 0, `${r.over}px`);
      ok('no errors', errors.length === 0, errors.join(' | '));
      await page.close();
    }
  }
  await browser.close(); server.close();
  console.log(`\n${pass}/${pass + fail} passed`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
