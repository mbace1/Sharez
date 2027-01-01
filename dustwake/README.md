# DUSTWAKE 2.6

Something under the sand is listening. Seven chapters and an endless mode, seen over
his shoulder, through his eyes or from above, upright on a phone and wide on a desktop or a TV. Three.js for the
picture, Rapier for the physics, no build step.

| | |
|---|---|
| **1 Breakdown** | the truck is dead. Stones, a pole vault, a radio thrown the other way, and a gate on a chain that you cannot open and something else can |
| **2 Main Street** | a town on stilts. Up is safe until it is not. A plank, a rifle, a bell and a water tower |
| **3 Pump Line** | night. Cold sand carries, so make a louder noise somewhere else. Then the ore cart |
| **4 The Boneyard** | a scrapyard with three holes in it and no bridges. The skyhook lifts anything loose: span a crack, raft a lake of quicksand on what floats, weigh a plank down with an engine and jump off the end, then cross live sand while the wind covers you |
| **5 The Mast** | moonrise. Dot sings through the horns so that you can walk, for fifteen seconds at a time. Up three shelves of rock, over a gully, to her door. Then the mast, nine ladders of it, and the one plug nobody ever pulled |
| **6 The Quarry** | two of them, one bell, a boulder with a wedge under it, a wrecking ball on a chain |
| **7 Old Mother** | she has heard dynamite before and gives it back. She pulls the rocks down |
| **Holdout** | the town after dark, a rifle, waves |

## Playing

| | touch | keys | pad |
|---|---|---|---|
| move | left thumb | WASD | left stick |
| look | drag anywhere else | mouse, or arrows | right stick |
| jump, climb, vault | JUMP | SPACE | A |
| grab, lay, use | GRAB / USE | E | X |
| throw what you hold, or fire | THROW / FIRE | left mouse | RT |
| dynamite | TNT, drag to aim, let go | G or right mouse | Y or LT |
| sneak | SNEAK | SHIFT (hold), C (toggle) | B |
| over the shoulder, his eyes, from above | the eye | V | SELECT |
| skyhook: lift, then fling | LIFT / FLING | left mouse | RT |
| skyhook: set it down | SET | E | X |
| skyhook: turn it | TURN | R | RB |
| skyhook: push out, pull in | the two arrows | wheel, or X and Z | up and down |
| on a dredger's back | stick steers, LEAP, RIP, JUMP gets off | WASD, left mouse, E, SPACE | stick, RT, X, A |
| skyhook or rifle | the round arrow | Q, or 1 and 2 | LB |
| reload, torch | by itself | R, F | RB, up |
| pause | II | ESC or P | START |

In a headset (PLAY IN VR, on the first page and on the pause page): left stick walks and its click sneaks, so does
crouching; right stick turns in steps; A jumps, B swaps rifle and skyhook, X reloads or turns what hangs, Y pauses; right
trigger fires, left trigger is dynamite, swung and let go; the grips take hold, and the left hand on the fore end steadies the
rifle. What is left is on the left wrist. Tried on an emulated headset only so far.

What there is to know: they hear, they do not see. Rock carries nothing. Anything
loud that is not you is a friend. Plates stop bullets, the mouth does not. Anything
one of them swallows is still going to go off. When the wind gets up they cannot hear a
boot. Wood floats in quicksand, an empty drum floats better, iron goes down. Whatever
hangs from the skyhook touches nothing, so nothing hears it.

`localStorage['dustwake2']` keeps best times, the last chapter and the options.

## Where things are

```
js/main.js        boot, the loop, the game states, and G, the object everything hangs from: start here
js/levels/*.js    the chapters as data and a little code: land, stones, things, zones, what Dot says
js/physics.js     Rapier: thing(), fixed(), cast(), near()     js/things.js   everything you can lift, break or tie
js/terrain.js     the sand: a height field you can dig, sink, plough and crater, and dunes that walk
js/build.js       houses out of loose pieces, and how they come down      js/machines.js  bell, tower, cart, gate, pump
js/hook.js        the skyhook: it steers the real body, so it swings, bumps and drags      js/soup.js   what floats in quicksand, and how much it carries
js/flex.js        long wood gives under him: worked out from where it rests, drawn by the graphics chip
js/weather.js     gusts (which cover footsteps), thunder, dust devils, the storm wall      js/cloth.js, birds.js   flags, washing, crows
js/worm.js        the dredgers: what they hear, what they decide, and the acts (breach, snap, rear, ram, chase...)
js/oldmother.js   what makes the last one herself: her crest, her scars, and everything stuck in her
js/mast.js, dot.js      the big mast, standing, falling and lying down; Dot, her porch and what is on her table
js/player.js      walking, climbing, vaulting, falling      js/rig.js   the hero's bones, his boots on the ground, reach, coat and rag doll
js/clips.js   recorded motion (baked by models/src/motion/bake.mjs)   js/motion.js   mixes it   js/wardrobe.js   what he wears, as data: a look is a list of parts
js/moment.js      a story moment: beats, what he looks at, and an outside lens for the other views      js/moments/   one file a chapter (Pump Line's is js/taken.js)
js/offers.js      "V  See it from above": another view offered where it helps. The places are in js/levels/
js/weapons.js     dynamite and the rifle   js/hands.js   first person arms   js/worn.js   the same tools seen from behind      js/offers.js   "V  Shoot through his eyes"      js/moment.js, js/moments/   the one big moment of each chapter      js/xr.js, js/xrboards.js   the headset      js/camera.js   three views (third, first, high), the sweep between them, cut scenes      js/cutaway.js  windows in roofs from above      js/sight.js   the rifle aimed from above
js/env.js, looks.js   sky, sun, times of day       js/materials.js   sand, wood, hide and rust      js/post.js   the finishing pass
js/hud.js, menu.js, controls.js, save.js, audio.js, quality.js, fx.js, prints.js
models/*.glb      what the game loads      models/src   what they are built from (Sculta sources and, for what he holds, Blender in Python): see models/build.sh
js/made/           what people made, drawn in code at start-up: houses, signs, cars, tools, town jokes
vendor/           three.js and Rapier, with their licences      fonts/   lettering, with its licences
test/run.cjs, bot.js   the test, and the bot that finishes every chapter for it      test/pad.cjs   a pretend gamepad, from the title to LEAVE
test/man.cjs      his boots hold the ground, his bones keep their length, the controls do not wait: measured
test/moments.js, truck.js   the story moment of each chapter: played, skipped, begun again, walked away from (part of `run.cjs`)
test/offers.cjs   the line that offers another view: in every place, on a phone both ways up, a desktop, and when it must be silent
test/solid.js     nothing goes through anything: measured in every chapter (`run.cjs solid`)
test/views.cjs    the bot plays a chapter in each view: the lens is never inside anything and never loses him, and a near miss is in the picture (`views.cjs heads`)
sw.js, app.webmanifest   so that an installed copy starts with no signal
```

To change a chapter edit its file in `js/levels/`; to add one, write a file beside
the others and list it in `js/levels/index.js`.

## Desktop and phone builds

The same files, packaged. `tools/bundle-dustwake.py` decides what goes in.

- **Steam / Windows**: `python desktop/dustwake/package.py --output dist/Dustwake`, see `desktop/dustwake/STEAM.md`.
- **Android / iPhone**: `mobile/dustwake/`, see `PHONE.md` there.

## Testing and debug

`NODE_PATH=$(npm root -g) node dustwake/test/run.cjs [chapter]`: the bot plays every
chapter to its end, then a phone-sized and a desktop page are driven by real taps and keys.

`?chapter=quarry` starts there · `?view=third|first|high` · `?quality=low|medium|high` ·
`?fps` shows how fast it is running, for a phone in the hand ·
`?debug` puts the game on `window.__dw` · `?hold` stops the clock, then
`__dw.step(60)` runs a second of it and `__dw.draw()` draws one picture ·
`__dw.warp(2)` goes to a checkpoint · `__dw.info()` says what is going on.

## Credits

- **How he moves**: recorded people. The data used in this project was obtained from
  [mocap.cs.cmu.edu](http://mocap.cs.cmu.edu). The database was created with funding from
  NSF EIA-0196217. A few more moves are from the Universal Animation Library by Quaternius (CC0 1.0).
- **three.js** (MIT) and **Rapier** (Apache 2.0): `vendor/README.md`.
- **Lettering**: Barlow and Bowlby One, both under the SIL Open Font License: `fonts/`.
- Everything else, the models, the pictures and every sound, was made for this game.

## Outside tools worth trying

Tested 2026-12-29, details in `../TOOLS.md`. **Mesh2Motion** has free (CC0) clips for the
rifle, a throw, a rope swing, a crouch walk, and a sidewinding snake; it needs its own
table of bone names in `models/src/motion/take.mjs`, next to `cmu:` and `ual:`. **Blender Skills**' `qa_check` finds
flickering and hidden faces in a `.glb`.
