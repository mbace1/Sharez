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

They have seen the FIRST ronin (small hat, eyes visible, hand-posed moves). They have NOT yet seen the big hat, the
captured motion or anything undead. Keep the hero's face a mystery: never model it, never explain it.

## State
| piece | state |
|---|---|
| `ronin.glb` + `ronin.clips.json` | Ready to try. Big hat over a black void, wrapped hands, broader shoulders. Guard, Cut, Sweep, Thrust, all HAND-POSED |
| `motion.py` + `bvh.py` | Works. Captured human motion on our skeleton. Four test clips rendered (`look-capture.jpg`); no finished clip set yet |
| `dead.py`, `bones.py`, `dead.glb` (first undead) | HALF FINISHED snapshot: bare bones only, no armour, rags or moves yet. Still being built in the old session; the finished one will replace it here |
| `stage.js` (foggy shrine path) | Still being built in the old session. For parts only (fog shader, ground, trees): the game's own fog and light belong to the Horde session |
| Cheaper version: fewer materials, 12k triangles | Not started |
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

## Rebuild
```
python3 -m venv v && v/bin/pip install bpy scipy pillow        # Python 3.13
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

Every walk goes through `gait()` in `moves.py`: it loops the take, and `planted()` pins the ball of each foot for as long
as that foot is down and writes down when that is (`down` in the clip's header). The game reads it: `walks()` in `body.js`
measures how fast each body goes with it (short legs cover less ground), `gaitAt()` in `puppet.js` picks and mixes the
walks for a speed, and `stand()` in `body.js` keeps a foot where it was put. `test/motion.cjs` fails if one slides.
Hero jog `16_35`, run `09_06`; the dead's brisk walk and the giants' tread `136_09`.

## Moves made by hand, and falls made by weight
`moves.py` holds every move that is not a capture as a list of keys: a pose from `solve.py` (GUARD, SLUMP, PIKE, SAI, GAKI, HULK …)
and what differs from it at that second. `python moves.py Points Cracks` solves those two and packs all of them into `moves.bin`.
`beat=[…]` in a clip's options is when it makes a sound: the game calls `told.beat` in `main.js` at that moment.
The last swordsman's four are `Calls` (a mask answers him), `Frost` (blade into the ground), `Drinks` (the deer gives it back) and `Unmask`. A hat 34 cm
wide means a hand at the face has to stay under the brim: keep the head up in those.
`fall.py` drops a jointed body in MuJoCo and writes down what happened (`hits` when he meets the ground and how hard, `end` where he lies).
MuJoCo is only for making the file: nothing of it ships.
In `puppet.js`: `FALLS` and `fallOf` choose the fall, `Dropped` is the thing that left his hand, `STANDS`, `SHOWS` and `SMALL` are the habits,
`hitOf` is where he was hit, `VARY` the other ways to throw a blow, `BOTH` what is also played the other way round (only for empty hands: a sword stays in the right one).
A taunt is started in `ai()` with `shows0()`, one or two of them at a time, never by somebody who may strike.

## What is in his hands
In a clip the steel is one rotation, not two directions (`steel()` in `solve.py`): the short way round, and the edge comes with it.
`share()` gives the forearm half of what the hand is twisted, and none of it near half a turn, where the sign would flip.
`calm()` in `motion.py` takes the shake out of wrists and elbows and leaves fists and steel exactly where they were. `quick=1` stores a clip at 60 a second.
Between clips, in `body.js`: `lead()` takes the sword from the old move to the new one along one arc seen from his chest, `follow()` puts the
right arm on it, `grip()` puts the left palm back on the hilt at the very end, wherever the clip has it within 6 cm of the shaft.
`settle()` is told how long a big turn may take (`turn`) and how fast steel may come round at all when nobody is striking (`max`).
In `puppet.js`: `CARRY` says which walks carry the sword how; legs mix from a walk to a run by degrees, arms go over all at once.
Measure it with `node sange/test/steel.cjs`. Measure the palm, not the wrist: the wrist is 9 cm away from what it holds.

## His strikes, and his fingers (v17)
`strikes.py` holds everything the hero does with the sword; `moves.py` only packs it. `feet()` rows are the step under a blow, `lay()` puts
the hands on top of it as seen from where he stands, `end()` is where one leaves him, so that the next of a chain starts there.
Look at one with `moves.cjs` before you believe it, from the player's own camera too: behind him, a blow that stays in front of his chest cannot be seen.
`CONTACT` in `puppet.js` is the second at which each lands. Change a clip and measure it again: `test/rules.cjs` fails if the steel and the number disagree.
Fingers are not in the clips. `puppet.js` closes and opens them from what he is doing (gripping, letting go, holding a hand out).
`f.poise` is how much balance is left, `f.K.poise` how much there was; only the big ones have any. `ending()` in `main.js` is the last stroke, one for each button.
`forged()` in `body.js` is the same man with a longer or a wider blade and the scabbard to go with it, made once for each sword and kept.
`camp.js` has the things that stand about: `planted()` a sword in the ground, `buildWell()`, `broomOn()`, `Lamp`.
Two people who are not dead, `keeper` and `bearer`, are the same body in pale cloth. Their dyes are large numbers because the cloth they dye is nearly black.

Known faults:
- `warp`, `blend`, `inplace` and `mirror` are written but have never been run.
- Raw `02_07` wind-up puts the blade through the big hat. Move the hands aside with `arm()` and check with `hat_check`.
- `120_22` asks for legs up to 72 mm longer than ours, so its long steps get pulled short. Lower the hips a little.

## My advice
1. Time cuts with `warp`: over a second of wind-up, a hold, about 0.15 s of blade, then a long still finish.
2. Stillness is the atmosphere, even with a crowd: fog, breath, a hat that dips. Most of the dead stand and wait.
3. Silhouettes first. At 6-9 m in fog only the hat, the red and the sword read, and red belongs to the hero alone.

## Credit that must ship with the game if captures are used
"The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF
EIA-0196217." CMU allows commercial use. Full text in `LICENSES.md`.

## Outside tools worth trying

Tested 2026-12-29, details in `../../TOOLS.md`. **Mesh2Motion** has free (CC0) sword, spear,
bow and rising-dead clips. **Blender Skills**' `qa_check` on `ronin.glb` named 77
overlapping triangle pairs that can flicker and 31 hidden pairs that can go; its
"loose parts" are mostly the costume and may be right.
