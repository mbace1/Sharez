# Toko Midori · Tomorrow House Oy site (draft)

Six static pages for Toko's consulting, sales and publishing-help side:
Home, Services, Work, Partners (with the media kit), Company and Contact.
Plan: `plans/toko-th-site/PLAN.md`. Not a program on the Sharez disk (no
`sharez.json`), so the launcher does not list it. No build step, no
dependencies, no cookies, no forms, no third-party requests.

| | |
|---|---|
| `index.html`, `services/`, `work/`, `partners/`, `company/`, `contact/` | the pages; the copy is plain HTML so it reads without script |
| `content.json` | the gate, the flags, the cleared work list (each item with `sources` and `approved`) and the list of placeholders |
| `site.css`, `site.js` | the Toko palette; `site.js` shows the DRAFT banner, fills the work list and the team card |
| `assets/` | `lockup.svg` / `lockup-reverse.svg` (the canon lockup: the header logo), `badge.svg` (face on a disc), `face-magenta.svg` / `face-white.svg`, the favicon, `logo-original.png` (the owner's file) |
| `assets/fonts/` | Inter (SIL OFL 1.1, `OFL.txt`), a self-hosted Latin subset: no font request leaves the site |

## Art direction: "Remember This Face"

A full-bleed magenta hero (the traced face, white on magenta, "Remember this face."), black
Services and Work ("I open doors. The work walks through."), white Partners, Company and Contact.
The header logo is the canon lockup (face on a disc, three lines, the same height), reversed on the
magenta hero; Tomorrow House Oy sits in the footer strip. The hero face blinks every few seconds
(eyes close fast, dwell, open slower); that is the only motion, and it stops under
`prefers-reduced-motion`. No gradients, shadows or photos. White on magenta is 4.0:1, so every
word on the magenta carrier is large text.

## Brand

From the read-only canon in `mbace1/Suds-Jack` (`toko/BRAND.md`, `toko/master/`,
at commit `0394a8d`). It is a snapshot: the face outlines come from `toko/js/master.js`
(the trace), the lockup lettering from `toko/js/wordmark.js` (`svgBlock`, the owner's traced
logotype), placed as in `master/logo-original.png`. Magenta `#F0027F`
and black, white as the paper, page furniture from `palette.js` (coal, panel, line, smoke).
Magenta is a mark and large-display colour, never body copy. No photo: Toko is masked.
To refresh, copy again from the canon; never edit Suds-Jack.
The logotype is drawn from the trace, never typeset; its typeface is licensed to Toko and not shipped.
Body type is Inter, as on the tokomidori.com shop.

## Sign-off

Toko alone signs off. `gates.toko_go_ahead` is the one gate: while it is `false` every page
shows the DRAFT banner and carries `<meta name="robots" content="noindex, nofollow">`.
To go live: set it to `true` **and** remove that meta tag and the `<div class="draft" id="draft">`
banner from all six pages, and clear every placeholder. `test/toko.cjs` fails if any of this
disagrees. Work items render only with `approved: true`.

`flags.show_markus` (default `false`) shows a team-member card on Company. The details in
`people.team_member` are placeholders until Toko supplies them.

## Placeholders

Copy that has no source yet is marked **PLACEHOLDER · Toko to supply** on the page and listed in
`content.json` under `placeholders`. The test fails if a page and the list disagree, and refuses a
live site that still has one.

## Rules the test enforces

```sh
NODE_PATH=$(npm root -g) node test/toko.cjs
```

No commercial terms, no client or brand Toko has not cleared (the work list is AriTunes and the
two published games), no team member's name while the flag is off, one email address
(`toko@tokomidori.com`), only the Toko palette, magenta never body copy, no small text on magenta, no gradients, shadows
or photos, the blink as the only motion (none under reduced motion), the canon lockup in the header, 44px controls and mark,
no sideways scroll on a phone, relative paths only, and the DRAFT banner and noindex matching the gate.

Once merged to `main`, the deploy workflow publishes it with the rest of the repo:
https://mbace1.github.io/Sharez/toko/
