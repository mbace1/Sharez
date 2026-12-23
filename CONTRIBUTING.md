# Putting your build on the disk

SHAREZ is a shared disk: every folder is somebody's program, the launcher
lists them all, and every merge to `main` goes live for the whole crew within a
minute or two. This is how to get yours on it.

## 1. Get access

Ask the disk's keeper to add you as a collaborator (Settings → Collaborators),
then accept the invite in your email or at github.com/notifications.
No invite? Fork the repo and open your pull request from the fork; it works
the same.

```sh
git clone https://github.com/mbace1/Sharez.git
cd Sharez
```

You need **Node 18+** and nothing else: no install, no build.

## 2. Start a program

```sh
node tools/new-game.mjs plasma "Plasma Party" --author yourhandle
node tools/serve.mjs                 # http://localhost:8000/
```

That copies the starter (`hello/`) to `plasma/`. The starter is a working demo
that uses the whole shared library, so you start from something that runs, with
pad support, sound and a scaled pixel screen already in place. Open
`http://localhost:8000/#plasma` and hit ENTER.

Already have a game? Make a folder, put it in, and add a `sharez.json`, a
`cover.js` and the one line below to its `index.html`.

## 3. What a program folder needs

```
plasma/
  index.html      must load the way home (see below)
  sharez.json     who and what: the launcher's listing reads this
  cover.js        your 160×100 picture in the listing (optional; else a test card)
  VERSIONS.md     "## v1 — 2026-12-05" headings; the newest one is shown
  ...             anything else your program needs
```

**The way home.** One line in `index.html` gives your program the
◄ SHAREZ button and the pad's hold-START-to-leave:

```html
<script type="module" src="../hub/shell.js"></script>
```

**`sharez.json`:**

```json
{
  "title": "PLASMA PARTY",
  "exe": "PLASMA.EXE",
  "author": "yourhandle",
  "year": 2026,
  "genre": "DEMO",
  "players": "1-4",
  "line": "One line that makes somebody press RUN.",
  "blurb": "One or two sentences: what it is.",
  "keys": ["arrows move · Z fires", "pad: stick moves · A fires"],
  "log": "VERSIONS.md",
  "license": "CC0-1.0"
}
```

`exe` is an 8.3 DOS name in capitals and must be unique on the disk.
`players` is how many can play on one machine: `"1"`, `"2"`, `"1-4"`. Leave it
out and nothing is shown.
`line` (90 characters at most) stands under the title on the TV. Without it the
launcher uses the start of the blurb. The whole blurb and the keys are on the
INFO card.
`license` says what others may do with your folder: pick one, e.g. `CC0-1.0`,
`MIT`, `CC-BY-4.0`, or `All rights reserved`.

**`cover.js`:** four colours only (black `#000000`, cyan `#55ffff`, magenta
`#ff55ff`, white `#ffffff`) on 160×100, with dithering for anything in between.
That is the CGA's palette 1 and the look of the whole disk. The test fails on a
fifth colour.

```js
export default function cover(g, { W, H, CGA }) {
  g.fillStyle = CGA.k; g.fillRect(0, 0, W, H);
  g.fillStyle = CGA.m; g.fillRect(20, 40, 120, 20);
}
```

**The tape** (`tape.mp4` and `tape.jpg`): what plays on the launcher's TV when
somebody stops on your channel: seven to nine silent seconds of your program
being itself. Without one the TV shows your cover, blown up. Write what to film
in `tools/tapes/plasma.cjs` (start from `tools/tapes/hello.cjs`), then:

```sh
NODE_PATH=$(npm root -g) node tools/tape.cjs plasma --draft   # quick and small, to look at
NODE_PATH=$(npm root -g) node tools/tape.cjs plasma           # writes both files
```

It needs Playwright and ffmpeg. The page runs on a fake clock, so a slow machine
films smoothly. Film it again when your program changes how it looks. On a
desktop the words stand on the left and along the bottom, and a phone shows the
middle of the picture, so put what matters in the middle or right of it. You can
also make the two files any way you like: 960×540, 30 frames a second, no sound,
under 1.5 MB.

## 4. The shared library (`lib/`)

Use what you like; nothing is required.

| module | what it gives you |
|---|---|
| `lib/input.js` | keyboard + any gamepad + touch as ONE virtual pad: `pressed('a')`, `down('left')`, `stick()`, `trigger('rt')`, `rumble()`, `glyph('a')` (✕ on a PlayStation pad), on-screen touch controls |
| `lib/screen.js` | a low-res canvas scaled by whole pixels, CGA colours, a 5×7 bitmap font |
| `lib/loop.js` | a fixed-step 60 Hz loop, so a game plays the same at 60 and 144 Hz |
| `lib/phone.js` | whole screen on a tap, a screen that stays lit, a tick under the thumb, and a pacer that holds a heavy game at a steady 60 |
| `lib/audio.js` | synthesised blips and noise through one master gain, unlocked on first input, mute remembered |

Each file's header is its manual. `hello/main.js` uses all five.

**Pad rules everyone shares:** a tap of START is yours (pause, menu); a
**hold** of START (¾ s) goes home, so do not use a long hold for anything else.
Test with a pad if you have one; `hello/` shows every button live.

**Every program plays on a phone held upright.** That is 9:16 at the least and
9:20 on the phone most of us carry (a Pixel 10 Pro: about 410 × 914 points, three
pixels to a point). What the test asks of each one:

- it fills the glass, edge to edge, and never scrolls sideways;
- `viewport-fit=cover` in the viewport tag, and `env(safe-area-inset-top)` on
  whatever is at the top: the camera is a hole in the picture;
- the top-left 44 × 44 is ◄, the way home. It folds to that after four seconds.

And what it cannot test: everything can be reached by two thumbs, the fight is not
under them, and no words on the screen talk about keys. `lib/input.js` gives you a
stick and up to four buttons; `hello/` shows the lot.

## 5. Check, push, pull request

```sh
node tools/check.mjs plasma          # what breaks other people's evening
node test/phone.cjs plasma           # on an upright phone, at three sizes
git switch -c yourhandle/plasma
git add plasma
git commit -m "PLASMA.EXE v1: first build"
git push -u origin yourhandle/plasma
```

Then open a pull request on GitHub; the template has a short checklist. The
**check** job runs the checker and a browser smoke test against the whole disk.
When it is green and reviewed, merge, and the **deploy** job publishes it.

New folder? Add yourself to `.github/CODEOWNERS` in the same pull request, so
changes to your folder come to you for review.

## The rules of the disk

- **Your folder is yours.** Change other people's folders only by pull
  request, with them as reviewer.
- **Shared code** (`hub/`, `lib/`, `tools/`, `test/`, `.github/`) changes by
  pull request too, and says why. Other people's programs depend on it.
- **Relative paths only.** The site lives under `/Sharez/` on GitHub Pages, so
  `/assets/x.png` 404s there and works on your machine. The checker catches it.
- **Static files only.** Use any build tool you like at home, but commit what
  it builds: the disk serves files, it runs nothing.
- **Mind the size.** GitHub refuses files over 100 MB; the checker stops at 50 MB
  a file and 150 MB a program. Keep demos small; that is half the art.
- **Only share what you may share**: your own work, or assets whose licence
  allows it. Credit what you use in your folder's VERSIONS.md or README.
- **No tracking.** A program sends nothing about the player anywhere unless
  its blurb says so.
