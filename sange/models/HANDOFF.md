# SANGE characters: handover

Written 22 Dec 2026 for whoever builds the game next. Nothing here is wired into the game.

## What the owner has asked for, in their words
- "Bigger hat. No need to see face. Assume it's a skeleton samurai face but we don't know."
- "All enemies are undead. Lots of foggy atmosphere."
- "Animations need a huge overhaul, should be central to atmosphere too. Look can come slightly more from the
  Bushido Blade and Tenchu inspired."
- Earlier: "Sange is not even close" (motion and combat, the look, feel to play). Phantom Blade Zero was the named target.

They have seen the FIRST ronin (small hat, eyes visible, hand-posed moves). They have NOT yet seen the big hat, the
captured motion or anything undead. Keep the hero's face a mystery: never model it, never explain it.

## State
| piece | state |
|---|---|
| `ronin.glb` + `ronin.clips.json` | Ready to try. Big hat over a black void, wrapped hands, broader shoulders. Guard, Cut, Sweep, Thrust, all HAND-POSED |
| `motion.py` + `bvh.py` | Works. Captured human motion on our skeleton. Four test clips rendered (`look-capture.jpg`); no finished clip set yet |
| `dead.py`, `bones.py` (first undead) | Being built in the old session; will be pushed to this branch when done |
| `stage.js` (foggy shrine path) | Same |
| 12k-triangle version, separate textures | Not started |
| Walk, dodge, parry, hit, death for the hero | Not started; takes picked below |

## The .glb
glTF Y up, facing +Z, metres, origin on the ground between the feet, 57 bones. `sword` is the grip, the blade runs along
it. Clips are in place, 60 fps, and leave the cloth bones alone (cA-cF coat, hair, scL/scR scarf, slvL/slvR, tas*): run
those as springs. `solve.py` class `Cloth` is a working spring model to port, including the leg and torso capsules.
`ronin.clips.json` gives, per attack: wind-up end, blade live from/to, peak, earliest cancel, metres forward, and the
forward curve at 10 fps. Live times are measured from blade speed; `cancelFrom` is only live end + 0.45 s, so tune it.
About 80k triangles as three.js counts them WITH the shadow pass, 45 draws. Textures are still inside the file.

## Rebuild
```
python3 -m venv v && v/bin/pip install bpy scipy pillow        # Python 3.13
v/bin/python build.py ronin --game --out ronin.glb             # ~30 s. Without --game: cloth and travel baked, for films
ln -s ../../dustwake/vendor/three three                        # for the viewer
NODE_PATH=$(npm root -g) node shot.cjs out.jpg 4 420 640 plain m=ronin.glb "Guard,1,24,4.4,1.25,.95"
```
`BRIEF.md` explains the files and how a character module is written. `ronin.py` is the example.
`python ronin.py` reports how deep blade or arms ever go into the hat (now: Cut 9 mm, Thrust 5 mm).

## Captured motion
`./fetch_capture.sh`, then `python capture_make.py cut` (also walk, rise, shamble), then `build.py capture_test`.
The tools: `take` reads and plants the feet, `warp` re-times (slow wind-up, hold, snap), `blend` joins to the guard,
`carry` keeps the sword in guard while walking, `hilt` puts the left hand on, `loop`, `inplace`, `mirror`.

Takes I picked by eye:
- **Hero** cuts: `02_07` (4.2-6.5 overhead, 9.0-10.3 heavier, 14.3-17.6 diagonal). Low coil to rising one-hand slash,
  like a draw cut: `02_09` 5.4-6.8. Low stalking walk: `136_09`. Tenchu-style creep: `17_03`. Bow: `113_02`.
- **Dead** walk: `120_22`, `91_25` (drags a leg), `137_33` (bent double). Getting up: `140_01`, `139_16` (face down),
  `139_18` (on the back). Collapse: play `139_16` backwards and faster; thrown back: `90_18`.

Known faults:
- `warp`, `blend`, `inplace` and `mirror` are written but have never been run.
- Raw `02_07` wind-up puts the blade through the big hat. Move the hands aside with `arm()` and check with `hat_check`.
- Foot planting barely triggers on `136_09` (left 16%, right 0% of frames), so that walk will slide. The ground height
  or speed limit in `take` needs tuning for it.
- `120_22` asks for legs up to 72 mm longer than ours, so its long steps get pulled short. Lower the hips a little.

## My advice
1. Time cuts with `warp`: over a second of wind-up, a hold, about 0.15 s of blade, then a long still finish.
2. One hit kills, both ways. Stillness is the atmosphere: fog, breath, a hat that dips. Nobody bounces.
3. Silhouettes first. At 6-9 m in fog only the hat, the red and the sword read, and red belongs to the hero alone.

## Credit that must ship with the game if captures are used
"The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF
EIA-0196217." CMU allows commercial use.
