# SANGE: the plan

What SANGE is, where it is going, and the order things get built in.
`VERSIONS.md` says what shipped. When the two disagree about the future, this
one wins.

## The target

The owner, 19 December 2026, on v6: *"Sange is not even close."* Asked to what:
**the motion and combat, the look, and the feel to play**. Asked for a name:
**Phantom Blade Zero**. That is a bar for motion, light and presence, not a
game to copy: the names, the story, the moves and the rules here are our own.

v7 answered part of the third one (movement, reading a blow, a night that ends).
It did not answer the first two. It still draws block figures, moves them with
code and hides them behind a low-resolution ink filter. v8 is about that.

**On 22 December, after seeing the ronin:** *"Bigger hat. No need to see face.
Assume it's a skeleton samurai face but we don't know. All enemies are undead.
Lots of foggy atmosphere."*

**In one line: faceless swordsmen, side by side, against the dead in the fog.**

How this plan reads that:

- **Nobody sees under the hat.** Not in a cut scene, not on the cover, not at the
  end. The game never answers it.
- **Every foe is dead**, bosses too. So they do not get tired, call out or run
  away; they stand still in the fog until you are near. v7's bandits, archers and
  swordsmen become the dead of the same trades: the outline and the attack stay,
  the living body goes. Petals still stand in for blood, and suit them better.
- **Fog is the place.** It is what you see first and what the foes come out of.

## What we learned from the ronin

A real one exists: `sange/art-src/ronin/` on the branch `claude/sange-ronin`,
built by script in Blender. One skinned mesh, 57 bones, a guard and three sword
moves, 4.9 MB. Tried in SANGE's own scene and its own three.js on 22 December:

1. **The filter has to go first.** Through v7's picture (360 lines, camera 8.7 m
   away) he is about 80 pixels tall and only the hat reads. At full resolution
   from 5 to 7 m, the same model carries the frame.
2. **His moves already fit the game's clock.** The blade is live from 1.42 s into
   a 3.7 s cut, which is far too slow for a button. Entered at 1.22 s, with the
   blade already raised, it lands 0.20 s after the press (v7's cut: 0.26 s) and
   can be cancelled at 1.95 s. So one clip does two jobs: **a foe plays the whole
   wind-up, and that is the warning; a player comes in late, and that is the
   speed.**
3. **Cutting a clip short is safe.** Entering late and leaving early moved the
   baked coat, scarf and hair no faster than playing the clip through.
4. **Bones are cheap, draws are not.** Moving one figure costs 0.04 ms on the
   test machine. But he is 37,000 triangles in 22 materials, so 22 draws, and as
   many again for his shadow.
5. **Once he is in it, the wood is the weak part**: flat-sided blossom, a blocky
   floor. **Fog fixes most of that.** In thick fog (clear to 3.4 m, gone by 17 m)
   the same wood holds up, and figures standing back in it are the best thing in
   the frame. What is left to make is the floor and whatever stands within 8 m.

Nothing here has run on a phone or a real graphics card yet.

## What changes in v8

| | v7 | v8 |
|---|---|---|
| picture | 360 lines, ink outline | full resolution, real shadows, thick fog with one low warm light in it |
| camera | 8.7 m, high | 5 to 7 m, lower; pulls back only as far as the band spreads |
| bodies | blocks, moved by code | Blender models, moved by hand-posed clips |
| foes | the living and the dead | the dead, all of them |
| a fight | a crowd, one blow each | three to five at a time, each worth fighting; more of them standing back in the fog, waiting |
| a kill | a fall and petals | the last cut is its own move: a held frame, then petals |

**What stays:** the stick is the camera; five petals; cut, sweep, thrust, guard,
parry, dodge; the shape on the ground (fainter, because the body now says it);
the twelve stages, roads, bosses, blessings and seeds; one to four players on
one screen; every test in `test/`.

**Two new rules.** Nobody strikes from off the screen: a close camera is only
fair if whoever is about to hit you is in the picture. And **nobody strikes out of
the fog**: anyone who may attack has first walked to where you can see them
clearly. The fog hides who is coming, never what is about to happen.

## Why v7 replaced v1 to v6

1. **Two games in one.** A one-hit-death duel sim (three stances, a table of
   which strike lands where, wounds, thirst, blade wear, cloth wraps, bowing)
   was standing inside a horde. Each half made the other worse: a rule that is
   tense against one man is just unfair against eight.
2. **The stick lied.** Movement was relative to the nearest foe while the camera
   turned on its own, so "left" changed meaning whenever the target did.
3. **It was slow.** Foes walked in from 18 m, most then stood waiting for a
   turn, and you walked at 1.9 m/s with running rationed by a water meter.
4. **A crowd did not feel like one.** Cuts hit one person.
5. **You could not read it.** Dark figures on dark ground, small in frame,
   seven meters and four lines of text on top, a sword trail like a white sail.
6. **Nothing carried forward.** Every run was wave 1, 2, 3 until you died.

## The rules now

- **The stick is the camera.** Push up, go up the screen. Strikes go where you
  push; a strike with somebody near that line steps in and finds them.
- **Petals are your life.** Five. A blow takes one. 散華 means scattering
  flowers, so the health bar is the title.
- **Three strikes, three jobs.** *Cut* is quick and chains. *Sweep* is slow,
  wide and breaks a guard. *Thrust* crosses ground and goes through a line.
  Everything in the arc is hit.
- **Guard is a hold, parry is its first instant.** Dodge goes where you push and
  passes through blows. Both cancel a recovery.
- **Foes say what they are about to do**: a mark on the ground in the shape of
  the blow, filling as it comes. Only a few may strike at once; that number is
  the difficulty.
- **No upkeep.** Thirst, blade wear, wraps, water, wounds, bows and stances are
  gone from every mode.

## The run

Three acts of four stages: **夕 dusk → 夜 night → 暁 dawn**, the last stage of
each a boss. Between stages you choose one of two roads, each marked with what
it is and what it pays. A run is six or seven minutes of
fighting (measured with the bot in `test/run.cjs`) and it *ends*.

| road | what you do | pays |
|---|---|---|
| 戦 rout | cut down everyone | a blessing |
| 鐘 the bell | hold out until it stops ringing | a blessing, a petal back |
| 仇 the marked one | the dead keep coming until the named swordsman falls | a rare blessing |
| 社 the shrine | nobody to fight | all petals back, or one more for good |

**Blessings** are chosen one from three. Common ones move a number; rare ones
change what a button does (the third cut throws a crescent, a parry rings, a
dodge cuts). A build is two or three rare ones that feed each other.

**The seed is the run.** Roads, foes and blessings come from it, so a seed typed
into the address (`?seed=ASH7`) gives a friend the same night.

## Order of work

Each step ends with something the owner can look at or play. **No cast is built
before step 2 has a yes**: a wrong direction should cost one character, not ten.

| | what | done when | who |
|---|---|---|---|
| 0 | v7 live: it is better than the v6 that is up now, and the night in it is what v8 keeps | PR #73 merged | owner |
| 1 | The ronin, with the bigger hat and no face, and **one** of the dead for him to fight | the owner says both look and move right | Blender session, under way |
| 2 | **The slice**: him against that one, one minute, in the fog. New picture, close camera, clips, one finishing cut. Real controls, one or two players | the owner plays it and says yes. Also the first run on a real phone | game here, clips in Blender |
| 3 | Three more of the dead (a crawler or shambler, a spear, a heavy) and the first boss, on the same skeleton and sharing its clips | a stage of the night plays with no block figure in it | both |
| 4 | The wood: the floor, and the trunks, lanterns and gate you come close to; fog and light for dusk, night and dawn | every part of the arena is as good as the slice | both |
| 5 | The night: twelve stages retuned for small fights, measured with the bot | `test/run.cjs` reaches dawn, and the three skills spread as they do today | here |
| 6 | The band: four faceless heroes told apart by hat, cloth and weapon; camera for four | four pads on one sofa | both |
| 7 | The other bosses, and v7's code figures removed | nothing is drawn the old way | both |

After that: four heroes that *play* differently, then a second arena. Playing
with other people starts at step 2 and never stops. Not planned: co-op across
the internet, which needs a server the disk does not have.

**If step 2 gets a no**, stop and ask what is wrong before drawing anything
else. The likely reasons, and what each would mean: *he moves like a puppet* (hand
posing has reached its limit; motion capture needs buying or a licence); *it is
slow* (enter the clips later, shorten the holds); *I could not see* (less fog, or
more light in it); *too plain* (step 4 comes forward).

## Two sessions, one game

- **Blender** owns `sange/art-src/**`: the scripts, the skeleton, the clips.
- **This one** owns everything else in `sange/`, and copies finished models to
  `sange/models/`, which is what the game loads.
- One skeleton for everybody. Bone names do not change.

**What a model file must be.** As the ronin is now: glTF, Y up, facing +Z, in
metres, standing on the origin; the step forward on the `root` bone only, which
the game takes off and applies itself; cloth baked. Plus:

- the times each strike needs, in a small JSON beside it: `load` (blade back, a
  player comes in here), `live` from and to, `cancel` (earliest way out), `travel`;
- as few materials as the look allows: 22 draws a figure is too many for six;
- a second size near 12,000 triangles for phones and for four players.

| ronin | load | live | cancel | travel |
|---|---|---|---|---|
| Cut | 1.22 | 1.42 to 1.58 | 1.95 | 0.46 m |
| Sweep | 1.32 | 1.53 to 1.80 | 2.08 | 0.43 m |
| Thrust | 1.24 | 1.43 to 1.66 | 2.00 | 0.57 m |

**Clips the slice still needs, in this order:** walk in four directions and run;
dodge back and to each side; block and parry; hit and fall; the finishing cut and
the one who takes it. Fourteen in all. Everybody shares them.

## v7's numbers, and how to move them

`node sange/test/run.cjs --measure 8 good` plays eight nights through the real
keys and prints how far each got. Skills are `new` (hardly ever dodges), `ok`
and `good`. At v7, on four to six nights each: `new` falls at
the first boss every time, `ok` reached the last stage in three of four and won
one, `good` won three of four. Those are a bot's nights on a handful of seeds:
use them to see which way a change pushed, not to say the game is fair.

The levers, in the order to reach for them: `strikers` in `run.js` (how many may
strike at once), `quickness` (how fast hands get as the night goes on), `KIND`
(life, wind-up and rest for each foe), `TOUGH` (extra life by act). The
backquote key opens the same dials in the game.

## How to tell if it is working

- Somebody who sees one still picture asks what game it is.
- A first-time player clears stage 1 without reading anything.
- A run is lost to something the player can name.
- Two people on one sofa both know which figure is theirs, always.
- Somebody presses *Play again* without being asked.

The gate can prove none of these. `test/run.cjs` proves the run can be finished
through the real controls; a person has to say whether it is good.
