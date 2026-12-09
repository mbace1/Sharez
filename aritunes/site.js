// AriTunes sites: fills the credits and awards from content.json (and, on the
// client page, client/content.json) and shows the DRAFT banner until Toko gives the
// go-ahead (gates.toko_go_ahead). <body data-site="public|client"> picks which
// claims a page may show; a claim only appears where its "sites" names it.
const site = document.body.dataset.site;
// the shared file sits beside the public page; claims for the client page only
// live in client/content.json, so the public folder never serves them
const shared = new URL(site === 'client' ? '../content.json' : 'content.json', location.href);
const clientOnly = site === 'client' ? new URL('content.json', location.href) : null;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

(async () => {
  const get = async (u) => { const r = await fetch(u, { cache: 'no-cache' }); if (!r.ok) throw new Error(`${u} ${r.status}`); return r.json(); };
  const data = await get(shared);
  if (clientOnly) data.claims = data.claims.concat((await get(clientOnly)).claims);
  const live = data.gates && data.gates.toko_go_ahead === true;
  const banner = document.getElementById('draft');
  if (banner) banner.hidden = live;
  // only claims Toko has approved are ever rendered
  const mine = data.claims.filter((c) => c.approved === true && c.sites.includes(site));
  const credits = document.getElementById('credits');
  if (credits) credits.innerHTML = mine.filter((c) => c.kind === 'credit' || c.kind === 'role').map((c) =>
    `<li data-claim="${esc(c.id)}"><span class="t">${esc(c.title)}</span><span class="w">${esc(c.who)}</span><span class="d">${esc(c.detail)}</span></li>`).join('');
  const awards = document.getElementById('awards');
  if (awards) awards.innerHTML = mine.filter((c) => c.kind === 'award').map((c) =>
    `<div class="award" data-claim="${esc(c.id)}"><div class="w">${esc(c.who)}</div><div class="t">${esc(c.title)}</div><div class="d">${esc(c.detail)}</div></div>`).join('');
  const facts = document.getElementById('facts');
  const fact = (c) => c.kind === 'about' ? c.title : c.kind === 'role' ? `${c.detail.replace(/^Ari Pulkkinen, /, '')}, ${c.title} (${c.who})` : `${c.who.replace(/, (\d{4})$/, '')} ${c.title}, ${c.who.match(/\d{4}$/) || ''}`;
  if (facts) facts.innerHTML = mine.filter((c) => c.kind === 'about' || c.kind === 'role' || c.id === 'award-nordic-game-2026')
    .map((c) => `<li data-claim="${esc(c.id)}">${esc(fact(c))}</li>`).join('');
  document.documentElement.dataset.ready = '1';
})().catch((e) => { console.error('[aritunes] content.json', e); document.documentElement.dataset.ready = 'error'; });
