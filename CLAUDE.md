# CLAUDE.md — SHAREZ

A **shared disk for a demo-scene crew** (owner, 2026-12-05): friends push their
builds here and everyone gets them through one lo-fi launcher. In the owner's
words: *"a shared repo for friends in the demo scene, allowing for
collaboration and pushing your builds to others. Should have basics and
controller supports, etc. All the relevant pieces from GitHub that allow
features to work."* The look: *"MS DOS but more visuals in that look and
style. Magenta a bit and more Cyan blue in addition to black background and
basic white. Iridescent tube tv filter."* **No Toko integration yet.**

`README.md` is the map; `CONTRIBUTING.md` is what a friend reads.
`TOOLS.md` says which outside 3D tools were tested and for which game. This file is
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
- **The launcher is a TV** (owner, 2026-12-22: show the games, redesign for the
  best experience). `hub/tv.js` draws each folder's `tape.mp4` / `tape.jpg`,
  7-9 s of real play filmed by `tools/tape.cjs` from `tools/tapes/<folder>.cjs`,
  on curved glass; a folder with no tape shows its cover. **Film it again when a
  program's look changes.** Everything typed over the picture stands on black, so
  it reads over any game. RUN must be on the first screen at every size, and the
  picture must be the program itself, never a render or a mock-up.
- **The picture never lies:** until a tape or still has arrived the set shows
  that program's own cover, never the last channel's picture.
- **Toko sits on the title** (`hub/toko.js`, face in `hub/toko-face.js`, a copy
  of the brand's trace: re-copy it, never edit it). Press him, T, or X on a pad:
  the title is bricks, he is the ball, and clearing it turns to the next
  channel, so every new program is one more level with nothing to do for it.
  One mini game is enough (owner: "less is more"); improve this one.
- **SANGE stays as it is** (owner, 2026-12-22: "Don't replace Sange"). A new
  version of it that is really another game needs a folder of its own.
- **Order:** newest version date first, `"starter": true` last.
- **Every `hub/` module is loaded with one `?v=N`**, the same in `index.html` and
  `launcher.js`; move them together when any of them changes.
- **Every program loads `../hub/shell.js`** (the ◄ SHAREZ button + hold START
  to leave). `tools/check.mjs` fails a program that does not.
- **The launcher knows no program.** Everything comes from disk.json.

## Rules

- **No build step, no dependencies** in anything that ships. Vanilla ES
  modules, plain CSS. The launcher makes no outside request (VT323 is in `hub/font/`).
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
  says where from. Refresh by copying again, never by editing here. **`tape.mp4`,
  `tape.jpg`, `cover.js` and `sharez.json` are the disk's own and are not in the
  game's repo: keep them** (a refresh that replaced the folder took Toko Drop
  2.0 off the TV for a day). Copy only
  what runs (no `test/`, `scripts/`, `tools/`, release bundles). Toko Drop 2.0
  from Suds-Jack:
  `git archive origin/gh-pages toko-drop-2/index.html toko-drop-2/js toko-drop-2/levels toko-drop-2/vendor toko-drop-2/VERSIONS.md toko-drop-2/DESIGN.md | tar -x`
  (keep its `sharez.json` and `cover.js`).
  Construction Karts from Suds-Jack:
  `git archive <ref> construction-karts/{index.html,style.css,js,assets,vendor,VERSIONS.md,DESIGN.md} | tar -x`,
  then take the Toko badge out of its page (there is no `toko/` here):
  `sed -i '/^<script type="module">$/,/^<\/script>$/d' construction-karts/index.html`.
  Its tape script names the game's `?v=`: move that with it.
- **Every program plays on a phone held upright** (owner, 2026-12-22: *"Mobile
  9:16 version needed (for all games in Sharez) with onscreen controls and pixel
  10 pro optimization"*). 9:16 at least, 9:20 on a Pixel 10 Pro; fill the glass,
  keep the play above the thumbs, stay clear of `env(safe-area-inset-*)`. The kit
  is `lib/phone.js` and `input.touchControls()`; `test/phone.cjs` is the gate.
- 44px minimum on every launcher control, no sideways scroll on a phone, and
  `prefers-reduced-motion` stops the tape, the static, the drift and the boot.
- **Gates before every push:** `node tools/check.mjs`, and with
  `NODE_PATH=$(npm root -g)`: `node test/smoke.cjs`, `node test/launcher.cjs` and
  `node test/phone.cjs` (side by side is fine). CI runs all four on every PR.
