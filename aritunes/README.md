# AriTunes sites

Two static pages in AriTunes branding only (blue #0047FF, ink #181614, paper
#FDFCF9, white; Geist and Geist Mono; the official wordmark and pixel-note icon).
No build step. They are not programs on the Sharez disk (no `sharez.json`), so
the launcher does not list them.

| | |
|---|---|
| `index.html` | the public AriTunes site: hero, services, selected work, about Ari, demos, contact |
| `client/index.html` | the client showcase, in Toko Midori's voice as AriTunes' sales representative |
| `content.json` | the gate, and every claim the public page may show (also shown on the client page where `sites` says so), each with `sources` and `approved` |
| `client/content.json` | claims for the client page only. They live under `client/` so the public folder never serves them |
| `site.css`, `site.js` | shared style; `site.js` renders the claims (the client page reads both files) and shows the DRAFT banner |
| `assets/` | AriTunes' wordmark, icon, favicon, og image and pixel-equaliser motif |

## Sign-off

Toko alone signs off on both sites. A claim is approved when Toko approves it
(`approved: true`). `gates.toko_go_ahead` is the one gate: while it is `false`
both pages show the DRAFT banner and carry `<meta name="robots" content="noindex, nofollow">`.
To go live: set `toko_go_ahead` to `true` **and** remove that meta tag and the
`<div class="draft" id="draft">` banner from both pages; `test/aritunes.cjs`
fails if they disagree. **Live since 2026-12-09** (Toko's go-ahead).

Only claims with `approved: true` are rendered on either page; an unapproved
claim stays in its file and never shows.

## Rules the test enforces

```sh
NODE_PATH=$(npm root -g) node test/aritunes.cjs
```

A hidden name never appears; client-only claims live only in `client/content.json`
and appear only on the client page, never near a hidden name, and nothing in the
public folder outside `client/` names them or carries the client contact email; no commercial terms, other brands or operator names; only the four brand colours; demos labelled *Interactive demos, not
AriTunes client work* and linked to the Sharez launcher (no game files copied).

Once merged to `main`, the deploy workflow publishes them with the rest of the
repo to `gh-pages`: https://mbace1.github.io/Sharez/aritunes/ and
https://mbace1.github.io/Sharez/aritunes/client/.
