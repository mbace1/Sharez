# CLAUDE.md — SHAREZ

A **shared disk for a demo-scene crew** (owner, 2026-12-05): friends push their
builds here and everyone gets them through one lo-fi launcher. In the owner's
words: *"a shared repo for friends in the demo scene, allowing for
collaboration and pushing your builds to others. Should have basics and
controller supports, etc. All the relevant pieces from GitHub that allow
features to work."* The look: *"MS DOS but more visuals in that look and
style. Magenta a bit and more Cyan blue in addition to black background and
basic white. Iridescent tube tv filter."* **No Toko integration yet.**

**The visual identity** (owner, 2026-12-09) is the Toko Midori canon from
`mbace1/Suds-Jack` (`toko/BRAND.md`, `toko/master/`), summarised for this disk
in [`brand/BRAND.md`](brand/BRAND.md): the master face file as-is, true black
and white, magenta as the one identity colour, no tints, a 44px minimum. It
supersedes the CGA cyan, greys and iridescent sheen in the launcher's own UI
(game covers keep their four CGA colours). Suds-Jack is read-only: copy from it,
never write to it. `test/brand.cjs` gates it.

`README.md` is the map; `CONTRIBUTING.md` is what a friend reads. This file is
the rules.

## How the disk works

- **A program is a top-level folder with a `sharez.json`.** There is no central
  list: `tools/disk.mjs` GENERATES `hub/disk.json` from the folders (locally on
  every request by `tools/serve.mjs`, in CI and the deploy). It is gitignored.
  Never add a hand-kept catalogue back; that is the file every contributor
  would conflict on.
- **Covers live in their folder** (`cover.js`, `export default (g, {W, H, CGA})`),
  160×100, the four CGA palette-1 colours only, dither for anything else. The
  smoke test fails a fifth colour. No folder needs to touch `hub/`.
- **Every program loads `../hub/shell.js`** (the ◄ SHAREZ button + hold START
  to leave). `tools/check.mjs` fails a program that does not.
- **The launcher knows no program.** Everything comes from disk.json.

## Rules

- **No build step, no dependencies** in anything that ships. Vanilla ES
  modules, plain CSS. The only outside request is the VT323 webfont.
- **`lib/` is shared API** that other people's programs import. Change it
  backwards-compatibly; never rename or remove an export without moving every
  program that uses it in the same change. Each file's header is its manual.
- **Pad conventions are fixed:** button names follow the W3C standard gamepad
  mapping (`a b x y lb rb lt rt select start ls rs up down left right`); a
  START *tap* belongs to the program, a START *hold* (750 ms) is the way home.
- **Navigation home uses `pointerup` and `touchend`**, never only `click`:
  programs that `preventDefault` touches kill the synthesised click.
- **Relative paths only.** Pages serves the site under `/Sharez/`; the checker
  fails root-absolute `src`/`href`/`import`/`fetch`.
- **Programs are their authors'.** Do not edit someone's folder except to fix
  something the checker or smoke test flags, and say so in the commit.
- **Copied programs** (Toko Drop 2.0) are snapshots; `from` in `sharez.json`
  says where from. Refresh by copying again, never by editing here. Copy only
  what runs (no `test/`, `scripts/`, `tools/`, release bundles). Toko Drop 2.0
  from Suds-Jack:
  `git archive origin/gh-pages toko-drop-2/index.html toko-drop-2/js toko-drop-2/levels toko-drop-2/vendor toko-drop-2/VERSIONS.md toko-drop-2/DESIGN.md | tar -x`
  (keep its `sharez.json` and `cover.js`).
- 44px minimum on every launcher control, no sideways scroll on a phone, and
  `prefers-reduced-motion` stops the tube and boot animating.
- **Gates before every push:** `node tools/check.mjs` and
  `NODE_PATH=$(npm root -g) node test/smoke.cjs`, and for any change to the
  launcher's look `NODE_PATH=$(npm root -g) node test/brand.cjs`. CI runs the
  first two on every PR; the brand check joins them once its step is added to
  `.github/workflows/check.yml` (see brand/BRAND.md).
