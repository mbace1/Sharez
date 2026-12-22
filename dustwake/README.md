# DUSTWAKE

Get across a desert valley where the sand listens. Third person, single player,
upright on a phone and wide on a desktop. Three.js, no build step.

Two routes, each with its own best time:

- **KELSO WELLS**, 430 m, late afternoon. From the dead truck to the radio mast,
  rock to rock: the problem is footing.
- **PUMP LINE**, 380 m, night. From the wells to a truck that answered. There is
  almost no rock, and even creeping carries: the problem is noise, and the
  answer is a louder one somewhere else.

## Playing

| | touch | keys | pad |
|---|---|---|---|
| move | left thumb | WASD | left stick |
| look | drag | mouse drag or arrows | right stick |
| sneak | SNEAK (toggle), or a light push on the stick | SHIFT (hold), C (toggle) | B, or a light push |
| dynamite | hold THROW, drag to aim, let go | hold SPACE, let go | hold A or RT |
| use | USE | E | X |
| pause | II | ENTER, ESC, P | START |
| pick a route (title) | tap a card | left, right | d-pad or stick |

While aiming, up and down set how far the throw goes.

The clock counts play only, and keeps running when you are taken and go back to
a checkpoint. The best run on each route is kept in this browser with its
splits (`localStorage`, `dustwake-best-<route>`).

## Where things are

```
index.html, style.css   the stage (9:16 to 9:21 upright, the whole window when wide), the HUD, the on-screen controls
js/main.js              boot, camera, game states: start here
js/sand.js              the desert floor: one height function, in JS and in GLSL
js/routes/*.js          the routes, as data: shelves, rocks, quicksand, crates, lines
js/routes/looks.js      times of day
js/level.js             the list of routes, what is in one, and painting it into the sand
js/world.js             models, the valley, the solid map, thumpers, fin, goal
js/player.js            the drifter         js/worm.js      the dredgers
js/dynamite.js          the tool            js/fx.js        sky, light, dust, marks
js/times.js             best times          js/menu.js      pause and end screens
js/controls.js, hud.js, sfx.js
js/post.js              the finishing pass: glow, sun rays, heat, grade, danger, punch
models/*.glb            what the game loads
models/src/*.sculta     what they are built from: sh models/build.sh
vendor/three/           three.js r187, unchanged
test/run.cjs, bot.js    the test, and the bot that plays the game for it
```

To change a route, edit its file in `js/routes/`: anything placed there is
walkable and safe (or not) without touching other code, because `world.js`
rasterises every rock into a height grid. To add one, write a file next to the
others and list it in `js/level.js`; the top of that file says what goes in it.
At most four dredgers to a route (`N_BULGE` in sand.js).

## Tuning and debug

Add `?debug` to the address: **1 to 6** warp to a checkpoint, **G** makes you
unkillable. Using either keeps that run off the board. `?route=wells` or
`?route=pumpline` picks a route. `window.__dustwake.info()` in the console
prints the state.
The numbers that set the feel are at the top of their files: `RUN`, `SNEAK`,
`STEP_UP` (player.js), `TELL` and the hunt speed (worm.js), `FUSE` (dynamite.js),
dune sizes and speeds (sand.js, in both the JS and the GLSL).
On PUMP LINE it is mostly how long each thumper runs (`run` on the pumps).

## Test

```
NODE_PATH=$(npm root -g) node dustwake/test/run.cjs
```

Needs Playwright with Chromium. It plays both routes from the title to the end
with real key presses, on a clock it moves itself (`?hold` boots the game without
starting its loop; `__dustwake.step(n)` plays n frames), then checks what the
dredgers hear, the best time, pausing, the pad and a phone. Run it after changing
a route: it is how you know the thing can still be finished. The bot's waypoints
are at the bottom of `test/bot.js`; move them when you move the rock.
