# Sange

A low-poly 3D samurai game in the Sharez launcher. Horde and Duel support up to four people on one screen. Keyboard, touch and standard browser gamepads are supported.

**Four Watches** is a short co-op gauntlet from afternoon to dawn. Each watch starts with one ward per fighter and gives a different enemy pairing to read. The run times active encounters, not rests; there are separate local solo and band bests. Select it from the title, or press W then Enter.

## Run locally

From the repository root, run `node tools/serve.mjs 8000`, then open `http://localhost:8000/sange/` from the Sharez launcher or directly. Use the **Graphics** link on the title screen to switch between the standard and lighter 3D render targets. Both require browser WebGL. If the context drops in a fight, the game pauses and resumes through its normal menu after recovery.

## Build a portable browser preview

```sh
npm install --no-save --no-package-lock esbuild@0.27.0 playwright@1.58.2
ESBUILD_BINARY="$PWD/node_modules/.bin/esbuild" node sange/pack.mjs Sange-v6.html
npx playwright install chromium
node sange/test/boot.cjs Sange-v6.html
node sange/test/watches.cjs
node sange/test/cast.cjs
node sange/test/motion.cjs
node sange/test/opening.cjs
```

Open the bundled HTML in a browser. It contains the game, CSS and the same vendored three.js, and does not fetch files or depend on GitHub Pages. Run the tests on the served and offline versions. Best scores stored by the preview are separate from Sharez. Local-file behavior can vary between mobile browsers.

### Nightfall motion direction

Use **Bushido Blade** for spacing and the consequence of a clean opening.
Use **Phantom Blade Zero** for the phrasing between strikes, not its combat
rules or pace. [S-Game's animation direction](https://blog.playstation.com/2023/05/24/phantom-blade-zero-a-new-beginning-in-a-long-journey/)
is a reference for hand-authored motion. Build and review new sequences on
the actual rig before adding meshes, moves, or effects. The title now stages
the same character, not a prerender. Reduced-motion mode holds the title pose.
