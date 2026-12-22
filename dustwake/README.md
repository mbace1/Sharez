# DUSTWAKE

A first demo: get from the dead truck (A) to the radio mast at Kelso Wells (B)
across a desert valley where the sand listens. Third person, portrait 9:16,
single player. Three.js, no build step.

## Playing

| | touch | keys | pad |
|---|---|---|---|
| move | left thumb | WASD | left stick |
| look | drag | mouse drag or arrows | right stick |
| sneak | SNEAK (toggle), or a light push on the stick | SHIFT (hold), C (toggle) | B, or a light push |
| dynamite | hold THROW, drag to aim, let go | hold SPACE, let go | hold A or RT |
| use | USE | E | X |
| pause | II | ENTER, ESC, P | START |

While aiming, up and down set how far the throw goes.

## Where things are

```
index.html, style.css   the 9:16 stage, the HUD, the on-screen controls
js/main.js              boot, camera, game states: start here
js/sand.js              the desert floor: one height function, in JS and in GLSL
js/level.js             the run, as data: shelves, rocks, quicksand, crates, lines
js/world.js             models, the valley, the solid map, thumper, fin, mast
js/player.js            the drifter         js/worm.js      the dredgers
js/dynamite.js          the tool            js/fx.js        sky, light, dust, marks
js/controls.js, hud.js, sfx.js
js/post.js              the finishing pass: glow, sun rays, heat, grade, danger, punch
models/*.glb            what the game loads
models/src/*.sculta     what they are built from: sh models/build.sh
vendor/three/           three.js r187, unchanged
```

To change the run, edit `js/level.js`: anything placed there is walkable and
safe (or not) without touching other code, because `world.js` rasterises every
rock into a height grid.

## Tuning and debug

Add `?debug` to the address: **1 to 6** warp to a checkpoint, **G** makes you
unkillable. `window.__dustwake.info()` in the console prints the state.
The numbers that set the feel are at the top of their files: `RUN`, `SNEAK`,
`STEP_UP` (player.js), `TELL` and the hunt speed (worm.js), `FUSE` (dynamite.js),
dune sizes and speeds (sand.js, in both the JS and the GLSL).
