# CLAUDE.md — SHAREZ

A lo-fi game launcher (owner, 2026-12-05: *"a similar system for all the
projects … a redesigned lo-fi page where games can be started from. No toko
integration yet. … MS DOS but more visuals in that look and style. Magenta a
bit and more Cyan blue in addition to black background and basic white.
Iridescent tube tv filter. Only add Toko Drop 2.0 copied for now."*).
`README.md` has how it is built; this file has the rules.

## Rules

- **No build step, no dependencies.** Vanilla ES modules, plain CSS. The only
  outside request is the VT323 webfont, with monospace as the fallback.
- **No Toko integration yet**: no Toko brand, signature, counter or sting. The
  copied game carries none (Toko Drop 2.0's only outside request is
  `../hub/shell.js`, which `hub/shell.js` here answers). Do not add Toko
  until the owner asks.
- **The look is CGA mode 4, palette 1**: black, cyan, magenta, white, with
  CGA blue for the selection bar and the help window. Covers are 160×100, use
  those four colours only (dither for anything in between), and are drawn in
  code. No image assets for the launcher. The gate checks cover colours.
- **The tube may do nothing.** It is CSS overlays with pointer events off. F2
  turns it off (persisted, `sharezTube`), and `prefers-reduced-motion` stops it
  moving.
- **The launcher knows no game.** Everything comes from `hub/games.js`.
- **Games are COPIED, not linked.** A game folder here is a snapshot of
  another repo; its `from` field in `games.js` says where it came from.
  Refresh it by copying again from the same source, never by editing it here.
  Copy only what runs: no `test/`, `scripts/`, `tools/` or release bundles
  (Toko Drop 2.0's `itch/` alone is 14 MB).
- **Copying Toko Drop 2.0** from Suds-Jack's live site:
  `git archive origin/gh-pages toko-drop-2/index.html toko-drop-2/js toko-drop-2/levels toko-drop-2/vendor toko-drop-2/VERSIONS.md toko-drop-2/DESIGN.md | tar -x`,
  then update `size` in `games.js` (`du -sb toko-drop-2`).
- **Navigation home uses `pointerup` and `touchend`, never only `click`**:
  games that `preventDefault` touches kill the synthesised click.
- 44px minimum on every control, no sideways scroll on a phone.
- Gate before every push: `NODE_PATH=$(npm root -g) node test/smoke.cjs`.
