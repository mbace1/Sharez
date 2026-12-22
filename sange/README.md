# SANGE

A low-poly 3D samurai horde for one to four people on one screen, in the Sharez launcher. Keyboard, mouse, touch and standard gamepads all work.

- **The night**: twelve stages from dusk to dawn, three bosses, a choice of road and a blessing after each. Six or seven minutes of fighting. `?seed=ASH7` on the address plays a given night.
- **Duel**: one foe at a time, for as long as you last.
- **Four Watches**: four timed fights from afternoon to dawn, with separate solo and band records.

`PLAN.md` is where the game is going and why. `VERSIONS.md` is what shipped.

| | keys | gamepad |
|---|---|---|
| move | WASD or arrows | left stick |
| cut / sweep / thrust | J / K / L, or left / middle click for cut and sweep | X / Y / B |
| guard (tap as it lands to parry) | Space or right click | LB or LT |
| dodge | Shift or V | A |
| kiai | G or E | RB or RT |
| pause | Esc | START (hold it to leave for Sharez) |

## Files

| | |
|---|---|
| `main.js` | the game |
| `run.js` | the night as pure data: seeds, roads, crowds, blessings. No screen, no clock |
| `boot.js` | loads the game and keeps the menu honest if graphics fail |
| `pack.mjs` | one offline HTML file |

## Run locally

From the repository root, run `node tools/serve.mjs 8000`, then open `http://localhost:8000/sange/` from the Sharez launcher or directly. Use the **Graphics** link on the title screen to switch between the standard and lighter 3D render targets. Both require browser WebGL. If the context drops in a fight, the game pauses and resumes through its normal menu after recovery.

## Build a portable browser preview

```sh
npm install --no-save --no-package-lock esbuild@0.27.0 playwright@1.58.2
ESBUILD_BINARY="$PWD/node_modules/.bin/esbuild" node sange/pack.mjs Sange-v7.html
npx playwright install chromium
node sange/test/run.mjs
node sange/test/run.cjs
node sange/test/boot.cjs Sange-v7.html
node sange/test/watches.cjs
node sange/test/cast.cjs
node sange/test/motion.cjs
node sange/test/opening.cjs
```

Open the bundled HTML in a browser. It contains the game, CSS and the same vendored three.js, and does not fetch files or depend on GitHub Pages. Run the tests on the served and offline versions. Best scores stored by the preview are separate from Sharez. Local-file behavior can vary between mobile browsers.

### Nightfall motion direction

Use **Phantom Blade Zero** for the phrasing between strikes, not its combat
rules or pace. [S-Game's animation direction](https://blog.playstation.com/2023/05/24/phantom-blade-zero-a-new-beginning-in-a-long-journey/)
is a reference for hand-authored motion. Build and review new sequences on
the actual rig before adding meshes, moves, or effects. The title now stages
the same character, not a prerender. Reduced-motion mode holds the title pose.
