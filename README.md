# SHAREZ

A lo-fi launcher for browser games: an MS-DOS program manager in CGA
palette 1 (black, cyan, magenta, white) behind an iridescent tube. Every game
on the disk starts from one page, and every game gets a way back.

**On the disk:** `TODROP2.EXE`: Toko Drop 2.0 (v165), copied from
`mbace1/Suds-Jack`.

## Run it

No build step. Serve the folder and open it:

```sh
python3 -m http.server 8000     # then http://localhost:8000/
```

Keys: **↑ ↓** pick, **ENTER** (or double click, or `[ RUN ]`) starts, **F1**
help, **F2** switches the tube off and on. A pad works too: d-pad or stick
picks, **A** runs. Inside a game, **◄ SHAREZ** top-left (or holding START /
BACK on a pad) comes home.

## How it is put together

```
index.html          the launcher page
hub/
  games.js          THE CATALOGUE: one entry per program
  covers.js         a 160×100 CGA picture per program, drawn in code
  launcher.js       the listing, the info window, RUN, boot, keys, pad
  launcher.css      the DOS look and the tube (scanlines, sheen, vignette)
  shell.js          the ◄ SHAREZ button a game loads to get home
toko-drop-2/        a game, copied whole
test/smoke.cjs      the gate
```

**Adding a game is two edits:**

1. Copy its folder in at the root (`mygame/`), and have its `index.html`
   load the way home:
   `<script type="module" src="../hub/shell.js"></script>`.
2. Add an entry to `hub/games.js` and a cover function to `hub/covers.js`.

The launcher reads the version off the game's own `VERSIONS.md` (its first
`## vN — YYYY-MM-DD` heading), so the number on screen is always the one in
the folder.

**The cover rule:** four colours (`#000000 #55ffff #ff55ff #ffffff`) on a
160×100 grid, with dithering for anything in between. The gate fails a cover
that uses a fifth colour.

## The gate

```sh
NODE_PATH=$(npm root -g) node test/smoke.cjs
```

16 checks in Chromium: one entry per catalogue program, every game folder
answering, versions read, covers painted and CGA-only, keys, F1/F2, no
sideways scroll and 44px targets on a phone, RUN into a game and ◄ SHAREZ
back out, no console errors.
