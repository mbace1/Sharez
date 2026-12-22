# SANGE characters: handover

Written 22 Dec 2026 for whoever builds the game next. Nothing here is wired into the game.

**Horde only.** The owner told the "Samurai coop horde" session at 21:36: no duel, Horde mode only for now. Several undead
on screen means cheap ones matter more than one perfect one. The next work, in that session's order:
1. One basic undead: walk, one or two attacks, a hit, two or three deaths, getting up off the ground.
2. The hero: walk four ways, run, dodge back/left/right, block, parry, hit, fall, rise.
3. A second undead with a spear or a guard.

## What the owner has asked for, in their words
- "Bigger hat. No need to see face. Assume it's a skeleton samurai face but we don't know."
- "All enemies are undead. Lots of foggy atmosphere."
- "Animations need a huge overhaul, should be central to atmosphere too. Look can come slightly more from the
  Bushido Blade and Tenchu inspired."
- Earlier: "Sange is not even close" (motion and combat, the look, feel to play). Phantom Blade Zero was the named target.

They have seen the big-hatted ronin standing beside the undead (`look-dead.jpg`), not the captured motion. Keep the hero's face a mystery: never model it, never explain it.

## State
| piece | state |
|---|---|
| `ronin.glb` + `ronin.clips.json` | Ready to try. Big hat over a black void, wrapped hands, broader shoulders. Guard, Cut, Sweep, Thrust, all HAND-POSED |
| `motion.py` + `bvh.py` | Works. Captured human motion on our skeleton. Four test clips rendered (`look-capture.jpg`); no finished clip set yet |
| `dead.glb` (`dead.py`, `bones.py`), the undead foot soldier | FINISHED, made for the game: 15.7k triangles with both weapons in it, our 57 bones, no clips except his idle, `Guard`. See "The undead foot soldier" |
| Cheaper ronin | Not started. `build.py ronin --light` thins any character; give `ronin.py` a `LIGHT` table like the one in `dead.py` |
| Walk, dodge, parry, hit, death for the hero | Not started; takes picked below |

## The .glb
glTF Y up, facing +Z, metres, origin on the ground between the feet, 57 bones, 60 fps. `sword` is the grip, the blade
runs along it. Cloth is baked into the clips and the step forward is on the `root` bone, because the Horde session tested
the first ronin in the game's own three.js and found that works: cutting Cut short into Guard makes nothing jump. This
bigger-hatted file has not been tried in the game. `build.py --game` still makes the other kind (in place, cloth at rest).
`ronin.clips.json` gives, per attack: wind-up end, blade live from/to, peak, earliest cancel, metres forward, and the
forward curve at 10 fps. Live times are measured from blade speed; `cancelFrom` is only live end + 0.45 s, so tune it.
The game starts a player's attack late (Cut 1.22, Sweep 1.32, Thrust 1.24 s), so any re-timed clip must have the blade
fully loaded by then. The main cost is materials: each one is a draw, twice with its shadow. Merge them first.
About 80k triangles as three.js counts them WITH the shadow pass, 45 draws. Textures are still inside the file.

## The undead foot soldier
Picture: `look-dead.jpg`. A wide rusted iron hat hides the skull from the front; from his right and behind you see there is
only bone under it. Bent at the hips, one half of a breastplate, one shoulder guard, rags, a snapped sword he drags.

One file, parts switched by the start of the material name:
| prefix | what |
|---|---|
| `hat_` | the iron hat and its cord. Off: a bare skull with long hair |
| `plate_` | the breastplate and its two skirt flaps |
| `shoulder_` | the guard on his left arm |
| `rags_` | kimono, sleeves, wraps, skirt |
| `sword_` / `spear_` | the snapped sword, or a 2.35 m spear held .9 m from the butt. Both are on the `sword` bone: **hide one of them** |
| no prefix | bones, tendons, hair, sandals, rope, two dim embers in the eye sockets |

27 materials, at most 512 px each, and the parts share their pictures. The skirt is weighted to `tas*`, a trailing rag to
`slvL*`; his back hair is stuck to his back on purpose (on the hair chain it stood out like whiskers).
In `Guard` the spear's blade is under the ground: that clip is posed for the short sword, so a spearman needs his own guard.
Known faults: from dead ahead the dragged sword can read as a walking stick, so trail it behind him when he walks; the two
rusted skirt flaps hang straight in his stoop and swing out stiffly when he stands upright; deep falls and high overhead
swings have not been tried on the mesh; the jaw has no bone.
`build.py dead --light` makes this file; without `--light` you get the 40k one for close-ups. `drag(o, (x, y))` in `dead.py`
rests the broken tip on the ground at that spot.

## Rebuild
```
python3 -m venv v && v/bin/pip install bpy scipy pillow        # Python 3.13
v/bin/python build.py dead --light --out dead.glb                # the undead
v/bin/python build.py ronin --out ronin.glb                    # ~30 s. Add --game for ronin.clips.json, in place, cloth at rest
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
2. Stillness is the atmosphere, even with a crowd: fog, breath, a hat that dips. Most of the dead stand and wait.
3. Silhouettes first. At 6-9 m in fog only the hat, the red and the sword read, and red belongs to the hero alone.

## Credit that must ship with the game if captures are used
"The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF
EIA-0196217." CMU allows commercial use. Full text in `LICENSES.md`.
