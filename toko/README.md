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
| `assets/` | the badge (header mark), the face, the favicon and `logo-original.png` (the canon lockup, kept as an alternative) |

## Brand

From the read-only canon in `mbace1/Suds-Jack` (`toko/BRAND.md`, `toko/master/`,
at commit `0394a8d`). It is a snapshot: the face outlines come from `toko/js/master.js`
(the trace), drawn onto a magenta disc with the canon's badge placement. Magenta `#F0027F`
and black, white as the paper, page furniture from `palette.js` (coal, panel, line, smoke).
Magenta is a mark and large-display colour, never body copy. No photo: Toko is masked.
To refresh, copy again from the canon; never edit Suds-Jack.
The logotype typeface is licensed to Toko and not shipped: the site uses the system font.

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
(`toko@tokomidori.com`), only the Toko palette, magenta never body copy, 44px controls and mark,
no sideways scroll on a phone, relative paths only, and the DRAFT banner and noindex matching the gate.

Once merged to `main`, the deploy workflow publishes it with the rest of the repo:
https://mbace1.github.io/Sharez/toko/
