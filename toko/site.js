// Toko Midori / Tomorrow House Oy draft site. Reads content.json (beside the
// home page): shows the DRAFT banner until gates.toko_go_ahead is true, lists the
// cleared work, and shows the team-member card only when flags.show_markus is true.
// Page copy is plain HTML so the site reads without script; this fills the parts
// that come from data. Everything is relative to the site root.
const depth = Number(document.body.dataset.depth || 0);
const root = new URL('../'.repeat(depth) || './', location.href);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const href = (l) => (l.href_rel ? new URL(l.href_rel, root).href : l.href);
const ext = (u) => /^https?:/.test(u) && new URL(u).origin !== location.origin ? ' rel="noopener"' : '';

(async () => {
  const r = await fetch(new URL('content.json', root), { cache: 'no-cache' });
  if (!r.ok) throw new Error(`content.json ${r.status}`);
  const data = await r.json();
  const live = data.gates && data.gates.toko_go_ahead === true;
  const banner = document.getElementById('draft');
  if (banner) banner.hidden = live;

  const work = (data.work || []).filter((w) => w.approved === true);
    // the proof strip (Home, Services): AriTunes on the one magenta tile
  for (const el of document.querySelectorAll('[data-proof] .proof-list')) el.innerHTML = work.map((w) =>
    `<div data-work="${esc(w.id)}"${w.kind === 'client' ? ' class="tile"' : ''}><b>${esc(w.title)}</b><span>${esc(w.tag || '')}</span></div>`).join('');
  const list = document.getElementById('work-list');
  if (list) list.innerHTML = work.map((w) => `<article class="card" data-work="${esc(w.id)}">
    <p class="tag">${esc(w.tag || (w.kind === 'client' ? 'Client' : 'Game'))}</p>
    <h3>${esc(w.title)}</h3><p>${esc(w.line)}</p>
    ${(w.credits || []).length ? `<ul>${w.credits.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>` : ''}
    <div class="links">${(w.links || []).map((l) => { const u = href(l); return `<a href="${esc(u)}"${ext(u)}>${esc(l.label)}</a>`; }).join('')}</div>
  </article>`).join('');

  // The team member stays off the page until Toko flips the flag
  const slot = document.getElementById('team-slot');
  if (slot && data.flags && data.flags.show_markus === true) {
    const m = data.people.team_member;
    slot.innerHTML = `<article class="person" data-person="member"><img src="${new URL('assets/badge.svg', root).href}" alt="" width="96" height="96"><div><h3>${esc(m.name)}</h3><p>${esc(m.title)}</p>${m.email ? `<p>${esc(m.email)}</p>` : ''}</div></article>`;
  }
  document.documentElement.dataset.ready = '1';
})().catch((e) => { console.error('[toko] content.json', e); document.documentElement.dataset.ready = 'error'; });
