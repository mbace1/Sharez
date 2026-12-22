# SANGE 2.0

A 3D samurai horde for one to four people on one screen, in the Sharez launcher: the living against the dead in a misty cherry wood. Keyboard, mouse, standard gamepads and an upright phone all work. The first SANGE stays beside it on the disk, in `../sange/`.

- **The night**: twelve stages from dusk to dawn, three bosses, a choice of road and a blessing after each. Six or seven minutes of fighting. `?seed=ASH7` on the address plays a given night.
- **Resting**: Duel and Four Watches still work behind `?modes=all`.
- **Seasons to look at**: `?look=maple`, `snow`, `moon`, `storm`, `ink`.

`PLAN.md` is where the game is going and why. `VERSIONS.md` is what shipped.

| | keys | gamepad |
|---|---|---|
| move | WASD or arrows | left stick |
| cut / sweep / thrust | J / K / L, or left / middle click for cut and sweep | X / Y / B |
| guard (tap as it lands to parry) | Space or right click | LB or LT |
| dodge | Shift or V | A |
| kiai | G or E | RB or RT |
| pause | Esc | START (hold it to leave for Sharez) |

On a phone: the left thumb is a stick wherever it lands; the right one has the cut in the corner with the other five round it, and can roll from one to the next.

## Files

| | |
|---|---|
| `main.js` | the game |
| `place.js` | the wood: renderer, lens, ground, plants, fog, wind, petals |
| `looks.js` | the seasons |
| `puppet.js`, `body.js` | who wears what, and how they move |
| `models/` | the bodies and the moves, and the scripts that make them |
| `run.js` | the night as pure data: seeds, roads, crowds, blessings. No screen, no clock |
| `boot.js` | loads the game and keeps the menu honest if graphics fail |
| `pack.mjs` | one offline HTML file |

## Run locally

From the repository root, run `node tools/serve.mjs 8000`, then open `http://localhost:8000/sange-2/` from the Sharez launcher or directly. Use the **Graphics** link on the title screen to switch between the standard and lighter 3D render targets. Both require browser WebGL. If the context drops in a fight, the game pauses and resumes through its normal menu after recovery.

## Build a portable browser preview

```sh
npm install --no-save --no-package-lock esbuild@0.27.0 playwright@1.58.2
ESBUILD_BINARY="$PWD/node_modules/.bin/esbuild" node sange-2/pack.mjs Sange-v8.html
npx playwright install chromium
node sange-2/test/run.mjs
node sange-2/test/run.cjs
node sange-2/test/boot.cjs Sange-v8.html
node sange-2/test/watches.cjs
node sange-2/test/cast.cjs
node sange-2/test/motion.cjs
node sange-2/test/opening.cjs
node sange-2/test/phone.cjs
```

Open the bundled HTML in a browser. It contains the game, CSS and the same vendored three.js, and does not fetch files or depend on GitHub Pages. Run the tests on the served and offline versions. Best scores stored by the preview are separate from Sharez. Local-file behavior can vary between mobile browsers.

## Credit

The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217. `models/LICENSES.md` has the rest.
