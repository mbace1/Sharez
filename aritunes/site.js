// AriTunes sites: fills the pages from content.json (and, on the client pages,
// client/content.json). <body data-site="public|client"> picks which claims a page
// may show; a claim only appears where its "sites" names it, and only once Toko has
// approved it (approved: true). The client sales hub also renders the plan data in
// client/content.json "hub"; items marked placeholder render with a PLACEHOLDER label.
const site = document.body.dataset.site;
// the shared file sits beside the public page; claims for the client pages only
// live in client/content.json, so the public folder never serves them
const shared = new URL(site === 'client' ? '../content.json' : 'content.json', location.href);
const clientOnly = site === 'client' ? new URL('content.json', location.href) : null;
const up = site === 'client' ? '../' : '';
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return u; } };
const ph = (x) => x && x.placeholder ? ' <span class="ph">Placeholder</span>' : '';
const fill = (id, html) => { const el = document.getElementById(id); if (el) el.innerHTML = html; return el; };

// client hub: one view at a time. A tab's href names a section; the view that
// holds it is shown. Without this script every view is simply visible.
const views = [...document.querySelectorAll('[data-view]')];
if (views.length) {
  const tabs = [...document.querySelectorAll('.tabs a[data-tab]')];
  const show = (scroll) => {
    const target = document.getElementById(decodeURIComponent(location.hash.slice(1)) || 'top');
    const view = (target && target.closest('[data-view]')) || (target && target.closest('.endcap') ? views.find((v) => !v.hidden) : null) || views[0];
    for (const v of views) v.hidden = v !== view;
    for (const t of tabs) { const on = t.dataset.tab === view.dataset.view; t.classList.toggle('on', on); if (on) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current'); }
    if (!scroll) return;
    if (target && target !== view.firstElementChild) target.scrollIntoView(); else scrollTo(0, 0);
  };
  // the chat is a public GitHub issue thread, read with the public API. It loads
  // only when its tab is opened, and re-reads every two minutes while it is open.
  const chat = document.getElementById('chat');
  let chatTimer = 0, chatBusy = false;
  const loadChat = async () => {
    if (chatBusy) return; chatBusy = true;
    const list = document.getElementById('chat-list'), note = document.getElementById('chat-note');
    const line = (cls, text) => { const li = document.createElement('li'); li.className = cls; li.textContent = text; return li; };
    try {
      const r = await fetch(`https://api.github.com/repos/${chat.dataset.repo}/issues/${chat.dataset.issue}/comments?per_page=100`, { headers: { accept: 'application/vnd.github+json' } });
      if (!r.ok) throw new Error(String(r.status));
      const msgs = await r.json();
      list.replaceChildren(...(msgs.length ? msgs.map((m) => {
        const li = document.createElement('li'), head = document.createElement('div'), body = document.createElement('p');
        const who = document.createElement('b'), when = document.createElement('time');
        who.textContent = (m.user && m.user.login) || 'someone';
        when.dateTime = m.created_at; when.textContent = new Date(m.created_at).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
        head.append(who, when); body.textContent = m.body || ''; li.append(head, body); return li;
      }) : [line('sys', 'No messages yet. Write the first one.')]));
      note.textContent = `Updated ${new Date().toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}. Messages are written on GitHub and show up here within a minute.`;
      list.scrollTop = list.scrollHeight;
    } catch {
      if (!list.querySelector('li:not(.sys)')) list.replaceChildren(line('sys', 'The messages could not be loaded just now. They are still on GitHub: use the button below.'));
      note.textContent = 'Could not refresh. Try again in a few minutes.';
    }
    chatBusy = false;
  };
  if (chat) {
    document.getElementById('chat-refresh').addEventListener('click', loadChat);
    addEventListener('hashchange', () => { clearInterval(chatTimer); chatTimer = 0; if (!chat.closest('[data-view]').hidden) { loadChat(); chatTimer = setInterval(() => { if (!document.hidden) loadChat(); }, 120000); } });
    addEventListener('load', () => { if (!chat.closest('[data-view]').hidden && location.hash === '#chat') { loadChat(); chatTimer = setInterval(() => { if (!document.hidden) loadChat(); }, 120000); } });
  }
  addEventListener('hashchange', () => show(true));
  show(location.hash.length > 1);
}

// public site: the pixel EQ band is live. Blocks only, brand blue only; it idles
// gently, lifts under the pointer, and holds still for reduced motion.
const eq = document.querySelector('canvas.eqlive');
if (eq) {
  const g = eq.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const CELL = 14, ROWS = 10; let cols = 0, lv = [], px = -1, raf = 0, seen = true;
  const size = () => { const w = eq.clientWidth; cols = Math.ceil(w / CELL); eq.width = cols * CELL; eq.height = ROWS * CELL; lv = Array.from({ length: cols }, (_, i) => lv[i] || 0); };
  const draw = (t) => {
    g.clearRect(0, 0, eq.width, eq.height);
    for (let i = 0; i < cols; i++) {
      const base = 0.34 + 0.3 * Math.sin(i * 0.21 + t * 0.9) * Math.sin(i * 0.057 - t * 0.5) + 0.16 * Math.sin(i * 0.83 + t * 2.3);
      const lift = px < 0 ? 0 : Math.max(0, 1 - Math.abs(i - px) / 9) * 0.55;
      const want = Math.max(0.08, Math.min(1, base + lift));
      lv[i] += (want - lv[i]) * (still ? 1 : 0.14);
      const h = Math.round(lv[i] * ROWS);
      for (let r = 0; r < h; r++) {
        g.globalAlpha = r === h - 1 ? 0.45 : 1;
        g.fillStyle = '#0047FF';
        g.fillRect(i * CELL + 1, eq.height - (r + 1) * CELL + 1, CELL - 2, CELL - 2);
      }
    }
    g.globalAlpha = 1;
  };
  const tick = (ms) => { draw(ms / 1000); raf = seen && !still ? requestAnimationFrame(tick) : 0; };
  size(); draw(0);
  addEventListener('resize', () => { size(); draw(performance.now() / 1000); });
  if (!still) {
    eq.addEventListener('pointermove', (e) => { px = (e.clientX - eq.getBoundingClientRect().left) / CELL; });
    eq.addEventListener('pointerleave', () => { px = -1; });
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !raf) raf = requestAnimationFrame(tick); }).observe(eq);
  }
}

(async () => {
  const get = async (u) => { const r = await fetch(u, { cache: 'no-cache' }); if (!r.ok) throw new Error(`${u} ${r.status}`); return r.json(); };
  const data = await get(shared);
  const extra = clientOnly ? await get(clientOnly) : null;
  if (extra) data.claims = data.claims.concat(extra.claims);
  const live = data.gates && data.gates.toko_go_ahead === true;
  const banner = document.getElementById('draft');
  if (banner) banner.hidden = live;

  // only claims Toko has approved are ever rendered
  const mine = data.claims.filter((c) => c.approved === true && c.sites.includes(site));
  const work = mine.filter((c) => c.kind === 'credit' || c.kind === 'role');
  const creditsEl = document.getElementById('credits');
  const awardOf = (c) => mine.filter((a) => a.kind === 'award' && a.detail === c.title).map((a) => a.who.replace(/ Music/, '').replace(/, (\d{4})$/, ' $1')).join(' · ');
  if (creditsEl && creditsEl.classList.contains('worktable')) creditsEl.innerHTML = work.map((c) => {
    const src = c.sources && c.sources[0];
    return `<li data-claim="${esc(c.id)}"><span class="w">${esc(c.who)}</span><span class="t">${esc(c.title)}<small>${esc(c.detail)}</small></span><span class="y">${esc(awardOf(c) || (c.kind === 'role' ? 'Audio lead' : c.detail.split(',')[0]))}${src ? ` · <a href="${esc(src)}" rel="noopener">source</a>` : ''}</span></li>`;
  }).join('');
  else if (creditsEl) creditsEl.innerHTML = work.map((c) =>
    `<li data-claim="${esc(c.id)}"><span class="t">${esc(c.title)}</span><span class="w">${esc(c.who)}</span><span class="d">${esc(c.detail)}</span></li>`).join('');
  fill('side-credits', work.filter((c) => c.kind === 'credit').map((c) => `<li data-claim="${esc(c.id)}">${esc(c.title)}</li>`).join(''));
  fill('side-awards', mine.filter((c) => c.kind === 'award').map((c) => `<li data-claim="${esc(c.id)}">${esc(c.who.replace(/, (\d{4})$/, ''))}: ${esc(c.title)} ${esc((c.who.match(/\d{4}$/) || [''])[0])}</li>`).join(''));
  fill('work-cards', work.map((c, i) => {
    const art = c.art ? `<img src="${esc(up + c.art)}" alt="" width="480" height="270">`
      : `<div class="tile${i % 2 ? ' ink' : ''}"><span>${esc(c.title)}</span></div>`;
    const src = c.sources && c.sources[0];
    return `<article class="work" data-claim="${esc(c.id)}"><div class="art">${art}</div><div class="body"><div class="w">${esc(c.who)}</div><h3>${esc(c.title)}</h3><p>${esc(c.detail)}</p>${src ? `<a href="${esc(src)}" rel="noopener">Source: ${esc(host(src))}</a>` : ''}</div></article>`;
  }).join(''));
  fill('awards', mine.filter((c) => c.kind === 'award').map((c) =>
    `<div class="award" data-claim="${esc(c.id)}"><div class="w">${esc(c.who)}</div><div class="t">${esc(c.title)}</div><div class="d">${esc(c.detail)}</div>${(c.sources || []).filter((s) => !/linkedin\.com/.test(s)).slice(0, 2).map((s) => `<a class="src" href="${esc(s)}" rel="noopener">${esc(host(s))}</a>`).join('')}</div>`).join(''));
  const fact = (c) => c.kind === 'about' ? c.title : c.kind === 'role' ? `${c.detail.replace(/^Ari Pulkkinen, /, '')}, ${c.title} (${c.who})` : `${c.who.replace(/, (\d{4})$/, '')} ${c.title}, ${c.who.match(/\d{4}$/) || ''}`;
  fill('facts', mine.filter((c) => c.kind === 'about' || c.kind === 'role' || c.id === 'award-nordic-game-2026')
    .map((c) => `<li data-claim="${esc(c.id)}">${esc(fact(c))}</li>`).join(''));

  // press: the published articles behind the approved claims (not aritunes.com or LinkedIn)
  const PRESS = { 'fmq.fi': 'Music Finland (FMQ): conversation with Ari Pulkkinen', 'blog.playstation.com': 'PlayStation Blog: Resogun soundtrack release',
    'gamingbolt.com': 'GamingBolt: Resogun dev diary', 'newgamenetwork.com': 'New Game Network: Nordic Game Awards 2026 winners', 'humak.fi': 'Humak: games music meetup with Ari Pulkkinen' };
  const press = [...new Set(mine.flatMap((c) => c.sources || []))].filter((u) => PRESS[host(u)]);
  fill('press', press.map((u) => `<li><a href="${esc(u)}" rel="noopener">${esc(PRESS[host(u)])}</a></li>`).join(''));
  // hero proof points, each one an approved claim
  const stat = { 'studio-leadership': (c) => ['Since 2008', c.title.replace(/, since 2008$/, '')], 'ari-since-2003': (c) => ['2003', `Ari Pulkkinen, ${c.title.toLowerCase()}`],
    'saros': (c) => [c.title, `${c.detail}, ${c.who}`], 'award-nordic-game-2026': (c) => [c.title, `${c.who}, ${c.detail}`] };
  fill('stats', mine.filter((c) => stat[c.id]).map((c) => { const [b, t] = stat[c.id](c); return `<li data-claim="${esc(c.id)}"><b>${esc(b)}</b>${esc(t)}</li>`; }).join(''));

  // reels: thumbnail first; the YouTube player loads only when a visitor presses play
  const reels = fill('reels-list', (data.reels || []).map((v) =>
    `<figure class="reel"><button type="button" data-yt="${esc(v.id)}" aria-label="Play ${esc(v.title)}"><img src="${esc(up + v.thumb)}" alt="" width="480" height="270"><span class="play" aria-hidden="true"></span></button><figcaption>${esc(v.title)} · <a href="https://www.youtube.com/watch?v=${esc(v.id)}" rel="noopener">YouTube</a></figcaption></figure>`).join(''));
  if (reels) reels.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-yt]'); if (!b) return;
    const f = document.createElement('iframe');
    f.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(b.dataset.yt)}?autoplay=1`;
    f.title = b.getAttribute('aria-label').replace(/^Play /, '');
    f.allow = 'autoplay; encrypted-media; picture-in-picture'; f.allowFullscreen = true;
    b.replaceWith(f);
  });

  // client sales hub: Toko's plan data
  const hub = extra && extra.hub;
  if (hub) {
    const srcNote = (x) => x.source ? `<span class="srcnote">Source: ${esc(x.source)}</span>` : '';
    fill('goals', hub.goals.map((g) => `<div class="card"><span class="n">${esc(g.status)}</span><h3>${esc(g.title)}${ph(g)}</h3><p>${esc(g.detail)}</p>${srcNote(g)}</div>`).join(''));
    fill('phases', hub.phases.map((p, i) => `<li${i === 0 ? ' class="on"' : ''}><span>${i === 0 ? 'Now' : 'Next'}</span><h3>${esc(p.title)}</h3><p>${esc(p.detail)}</p></li>`).join(''));
    const BLOCKS = 6;
    fill('pipeline', (hub.pipeline || []).map((s) => `<li><div class="col" aria-hidden="true">${Array.from({ length: BLOCKS }, (_, i) => `<i${BLOCKS - i <= s.n ? ' class="f"' : ''}></i>`).join('')}</div><b>${esc(s.n)}</b><span>${esc(s.k)}</span></li>`).join(''));
    fill('pipeline-note', esc(hub.pipeline_note || ''));
    fill('sequence', (hub.sequence || []).map((s) => `<li><span>${esc(s.when)}</span><h3>${esc(s.what)}</h3><p>${esc(s.detail)}</p></li>`).join(''));
    const axis = hub.axis || [], n = axis.length || 1, pct = (x) => `${(x / n * 100).toFixed(2)}%`;
    const cells = axis.map(() => '<div></div>').join('');
    fill('milestones', `<div class="row hd"><div class="lab">Workstream</div><div class="track">${axis.map((m) => `<div>${esc(m)}</div>`).join('')}</div></div>` +
      hub.milestones.map((m) => `<div class="row"><div class="lab"><span>${esc(m.what)}${ph(m)}</span><s>${esc(m.when)} · ${esc(m.status)}</s></div><div class="track">${cells}` +
        (m.bar ? `<span class="gbar ${esc(m.style || 'solid')}" style="left:${pct(m.bar[0])};width:${pct(m.bar[1] - m.bar[0])}"></span>` : '') +
        (m.note && m.bar ? `<span class="gnote" style="left:calc(${pct(m.bar[1])} + 8px)">→ ${esc(m.note)}</span>` : '') + `</div></div>`).join(''));
    fill('week', (hub.week || []).map((w) => `<li><span>${esc(w.what)}</span><s>${esc(w.when)}</s></li>`).join(''));
    fill('tiles', (hub.tiles || []).map((t) => `<div class="t${t.blue ? ' b' : ''}"><div class="k">${esc(t.k)}</div><div class="v">${esc(t.v)}</div><div class="d">${esc(t.d)}</div></div>`).join(''));
    fill('segments', hub.segments.map((s, i) => `<div class="card"><span class="n">${String(i + 1).padStart(2, '0')}</span><h3>${esc(s.title)}</h3><p>${esc(s.detail)}</p>${srcNote(s)}</div>`).join(''));
    fill('targets-note', esc(hub.targets_note));
    fill('target-list', hub.targets.map((t) => `<li>${esc(t.name)}${ph(t)}</li>`).join(''));
    fill('outreach-steps', hub.outreach.map((o) => `<li><div>${esc(o)}${/to set\.?$/i.test(o) ? ' <span class="ph">Placeholder</span>' : /to confirm\.?$/i.test(o) ? ' <span class="ph">Draft</span>' : ''}</div></li>`).join(''));
    fill('next-steps', hub.next.map((n) => `<li><div><h3>${esc(n.what)}${ph(n)}</h3><p>${esc(n.when)}</p></div></li>`).join(''));
    fill('reporting', hub.reporting.map((r) => `<li><h3>${esc(r.what)}</h3><span>${esc(r.when)}</span><p>${esc(r.detail)}</p></li>`).join(''));
  }
  for (const copy of document.querySelectorAll('button.copy[data-copy]')) copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(document.getElementById(copy.dataset.copy).innerText); copy.textContent = 'Copied'; } catch { copy.textContent = 'Select and copy the text'; }
  });
  document.documentElement.dataset.ready = '1';
})().catch((e) => { console.error('[aritunes] content.json', e); document.documentElement.dataset.ready = 'error'; });
