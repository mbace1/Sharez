# SHAREZ: the visual identity

**The source of truth is [`mbace1/Suds-Jack`](https://github.com/mbace1/Suds-Jack):
`toko/BRAND.md` (the Toko Midori brand guide) and `toko/master/` (the owner's
face artwork).** This file is a short summary of the rules that apply to the
SHAREZ launcher. Where it and Suds-Jack disagree, Suds-Jack wins, and the
owner's files win over any value derived from them. Suds-Jack is read-only from
here: copy from it, never write to it.

## What is in this folder

| | |
|---|---|
| `master/` | the owner's master artwork, **copied byte for byte** from Suds-Jack `toko/master/` (the five 700 × 700 face files, `logo-original.png`, and its README) |
| `master.js` | Suds-Jack's `toko/js/master.js`, the trace of the face, byte for byte. Used only by the brand check to confirm the file is still the drawing |
| `canon.json` | where each file came from (repo and commit) and its SHA-256. `test/brand.cjs` fails if any byte changes |
| `tokens.css` | the CSS tokens the launcher reads |
| `screenshots/` | the launcher before and after this identity, desktop and phone |

## The rules for SHAREZ

1. **The face is the master file, as-is.** The launcher shows
   `master/face-white-on-magenta.jpg`, the owner's own file, unaltered: a square
   file in a square box. Never squash, stretch, crop, round off, rotate, filter,
   re-trace, re-colour, upscale or re-threshold it, and never lay anything over
   it (the tube's scanlines sit underneath it). It is white on magenta because
   "when there is no reason to choose, Toko is white on magenta" (BRAND.md §2c).
2. **Ink is true black `#000000`, paper is true white `#ffffff`.** Not near
   black, not off-white, not a CGA grey.
3. **One identity colour: magenta `#f0027f`** (RGB 240, 2, 127; CMYK 0, 100, 0, 0).
   It is a mark and large-display colour: titles, the RUN button, the selection
   edge. **Never body copy** (BRAND.md §3). Body copy is white.
4. **No tints.** No shades, greys, alpha, gradients, glows, drop shadows,
   opacity or blend modes (BRAND.md §3, §7). The tube's iridescent sheen and
   vignette were tints and are gone; what is left of the tube is opt-in (F2)
   hard scanlines in pure ink.
5. **Minimum size: 44px** for the mark (BRAND.md §2 "Minimum size", §7). The
   header shows it at 88px on a desktop and 64px on a phone, and CSS floors it
   at 44px however narrow the page gets.
6. **Clear space** round the tile on every side (BRAND.md §2). The tile is a
   full-bleed carrier with its own ground, so nothing touches its edge.
7. **One face, one ground** (BRAND.md §2c, §7). No outline, shadow or second
   colour on or in the mark.
8. **Type.** The logotype face, Toko Grotesk, is the owner's licence and is not
   in this repo. Headings use the brand's stack (`--sharez-type`) and fall
   through to a stand-in, and the help screen says so (BRAND.md §4, §7: "Say when
   the typeface is substituted"). The DOS listing keeps VT323, SHAREZ's own
   text-mode face and the only webfont the disk loads.

**Not part of the launcher's palette:** each game's 160 × 100 cover is that
game's own art, in its four CGA colours, owned and checked by its folder
(`test/smoke.cjs`). The games themselves are untouched.

## The check

```sh
NODE_PATH=$(npm root -g) node test/brand.cjs     # --shots also saves screenshots
```

It is adapted from Suds-Jack's `toko/test/brand.cjs`. It fails on: a master file that differs by one byte; a face file
that no longer matches the trace; a mark not shown square (box, and the ink
measured off the rendered pixels); any crop (object-fit, radius, clip, mask,
an ancestor's overflow, or off the page); anything laid over the mark; a mark
under 44px at 1280, 390, 320 or 240px wide; tokens that are not `#000` /
`#fff` / `#f0027f`; and any colour, alpha, gradient, shadow, opacity, filter
or blend mode on the launcher outside those three.

**To run it in CI**, add this step to `.github/workflows/check.yml` after the
smoke test (it is not in yet: the token that opened this change cannot write
workflow files):

```yaml
      - name: Brand check (master face as-is, true ink, no tints, 44px, no crop)
        run: node test/brand.cjs
```

## Refreshing from Suds-Jack

Copy `toko/master/*` and `toko/js/master.js` again, unaltered, then rewrite
`canon.json` with the new commit and hashes. Never edit the files here.
