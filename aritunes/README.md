# AriTunes sites

Two static pages in AriTunes branding only (blue #0047FF, ink #181614, paper
#FDFCF9, white; Geist and Geist Mono; the official wordmark and pixel-note icon).
No build step. They are not programs on the Sharez disk (no `sharez.json`), so
the launcher does not list them.

| | |
|---|---|
| `index.html` | the public AriTunes site: hero with proof points, four service sections (music, sound design, audio direction, brand audio), selected-work cards, YouTube reels, awards and press, about Ari, how we work, demos, contact (Toko as the sales contact) |
| `client/index.html` | the AriTunes sales hub, in Toko Midori's voice: plan and goals, schedule, target segments and a public-safe target list, pitch deck and sales sheet, credits, reels, outreach and the cold email template, brand kit, next steps and reporting, contact |
| `client/deck.html` | the pitch deck (nine slides, a draft until Toko has been through it), filled from the same approved claims; `client/aritunes-pitch-deck.pdf` is its print |
| `client/sales-sheet.html`, `client/aritunes-sales-sheet.pdf` | the one-page sales sheet (approved claims only); the PDF is printed from the HTML page (see below) |
| `content.json` | the gate, every claim the public page may show (also shown on the client pages where `sites` says so), each with `sources` and `approved`, and `reels` (real video ids from AriTunes' YouTube channel) |
| `client/content.json` | claims for the client pages only, plus `hub`: Toko's plan, schedule, segments, outreach, next steps and reporting. Items with `placeholder: true` render with a PLACEHOLDER label. No target names, contacts or commercial terms: the file is served publicly |
| `site.css`, `site.js` | shared style; `site.js` renders the claims (the client page reads both files) and shows the DRAFT banner |
| `assets/` | AriTunes' wordmark, icon, favicon, og image and pixel-equaliser motif |

## Sign-off

Toko alone signs off on both sites. A claim is approved when Toko approves it
(`approved: true`). `gates.toko_go_ahead` is the one gate: while it is `false`
both pages show the DRAFT banner and carry `<meta name="robots" content="noindex, nofollow">`.
To go live: set `toko_go_ahead` to `true` **and** remove that meta tag and the
`<div class="draft" id="draft">` banner from both pages; `test/aritunes.cjs`
fails if they disagree. **Live since 2026-12-09** (Toko's go-ahead). The client
sales hub and the sales sheet keep `noindex` always: they are working pages, not
for search engines.

The `hub` plan items are Toko's own plan (from the Team Plan & Schedule sheet,
the AriTunes info board and her calendar), not claims about AriTunes, so they
carry a `source` instead of an `approved` flag. Reels load the YouTube player
only when a visitor presses play. To refresh the sales-sheet PDF, print
`client/sales-sheet.html` to A4 with backgrounds on (Chromium `page.pdf`).

Only claims with `approved: true` are rendered on either page; an unapproved
claim stays in its file and never shows.

## Rules the test enforces

```sh
NODE_PATH=$(npm root -g) node test/aritunes.cjs
```

A hidden name never appears; client-only claims live only in `client/content.json`
and appear only on the client page, never near a hidden name, and nothing in the
public folder outside `client/` names them; no commercial terms, percentages, other brands, or target names; the regulated-entertainment segment stays generic; only the four brand colours; demos labelled *Interactive demos, not
AriTunes client work* and linked to the Sharez launcher (no game files copied);
the public site's v2 sections and Toko's mailto; only listed reels; the hub's
sections, the verbatim cold email and the placeholder labels.

Once merged to `main`, the deploy workflow publishes them with the rest of the
repo to `gh-pages`: https://mbace1.github.io/Sharez/aritunes/ and
https://mbace1.github.io/Sharez/aritunes/client/.

## v3 (10 Dec 2026, on branch `claude/aritunes-v3`, not live)

The sales hub shows one view at a time (Overview, Plan, Targets, Materials, Outreach) instead of one long page, with a pipeline meter fed by `hub.pipeline` in `client/content.json`. New: the pitch deck, a brand first-email draft, a follow-up draft and a proposed three-touch sequence, each labelled Draft. The public site gets a live pixel EQ, a sticky nav and shorter services and process sections. Regenerate the deck PDF by printing `client/deck.html` (it sets its own page size).
