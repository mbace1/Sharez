# SANGE

A 3D samurai horde for one to four people on one screen, in the Sharez launcher: the living against the dead in a misty cherry wood. Keyboard, mouse, standard gamepads and an upright phone all work.

- **The night**: twelve stages from dusk to dawn, three bosses, and a choice after each stage. Masks hang in the clearing: strike one and its spirit is on the move you struck it with. Then walk out by one of the gates. Two spirits cannot share a body, and the last swordsman wears the masks you left.
- **Between two nights**: a cherry tree, somebody who sweeps under it, four swords to choose from and an oath to swear. Your first night starts without it, and so does a seed you typed in.
- **Together**: up to four of you, straw, red, green and violet. Strike one body at the same moment and it is over for him; stand beside a fallen friend to raise them.
- **A night**: Six or seven minutes of fighting. `?seed=ASH7` on the address plays a given night.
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
| `place.js` | the wood: renderer, lens, ground, plants, wind, petals |
| `fog.js` | the fog: a small fluid lying over the ground, which bodies and blades push about |
| `looks.js` | the seasons |
| `puppet.js`, `body.js` | who wears what, and how they move |
| `models/` | the bodies and the moves, and the scripts that make them |
| `ink.js` | everything done with a brush: warnings on the ground, sword strokes, ink, petals of life |
| `wood.js` | what lives there: crows, souls, night fires |
| `ryu.js` | the dragon |
| `voices.js` | the sounds of each hour |
| `font/`, `font.py` | the brush typeface, cut down to the characters the game writes. Write a new one and run `font.py` again; `test/look.cjs` says if you forgot |
| `spirits.js` | what the masks put into people, and what happens when two of them are put into one |
| `faces.js` | the six masks, drawn |
| `offers.js` | what hangs in the wood between two fights: masks to strike, gates to walk through |
| `camp.js` | what stands between two nights and on two of the roads: swords in the ground, the young tree and its stones, a broom, a lamp, a well |
| `keep.js` | what is left when a night is over, as pure data: the stones, the second forms of the swords, the charms, the darker nights |
| `wrath.js` | the masks you left, on the face of the last swordsman |
| `score.js` | the music, as notes, and the instruments that play it |
| `small.js` | what nobody is told about: needles, eyes in the hollows, moths, fish, frogs |
| `run.js` | the night as pure data: seeds, roads, crowds, masks and what they give. No screen, no clock |
| `boot.js` | loads the game and keeps the menu honest if graphics fail |
| `pack.mjs` | one offline HTML file |

## Run locally

From the repository root, run `node tools/serve.mjs 8000`, then open `http://localhost:8000/sange/` from the Sharez launcher or directly. Use the **Graphics** link on the title screen to switch between the standard and lighter 3D render targets. Both require browser WebGL. If the context drops in a fight, the game pauses and resumes through its normal menu after recovery.

## Build a portable browser preview

```sh
npm install --no-save --no-package-lock esbuild@0.27.0 playwright@1.58.2
ESBUILD_BINARY="$PWD/node_modules/.bin/esbuild" node sange/pack.mjs Sange-v17.html
npx playwright install chromium
node sange/test/run.mjs
node sange/test/run.cjs
node sange/test/boot.cjs Sange-v17.html
node sange/test/watches.cjs
node sange/test/cast.cjs
node sange/test/motion.cjs
node sange/test/rules.cjs
node sange/test/steel.cjs
node sange/test/spirits.cjs
node sange/test/opening.cjs
node sange/test/phone.cjs
node sange/test/pad.cjs
node sange/test/read.cjs
node sange/test/look.cjs
node sange/test/offers.cjs
node sange/test/wrath.cjs
node sange/test/ending.cjs
node sange/test/camp.cjs
node sange/test/keep.cjs
node sange/test/pair.cjs
node sange/test/frame.cjs
node sange/test/score.cjs
```

Open the bundled HTML in a browser. It contains the game, CSS and the same vendored three.js, and does not fetch files or depend on GitHub Pages. Run the tests on the served and offline versions. Best scores stored by the preview are separate from Sharez. Local-file behavior can vary between mobile browsers.

## Credit

The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217. `models/LICENSES.md` has the rest. The brush typeface is Yuji Syuku, under the SIL Open Font License (`font/OFL.txt`).
