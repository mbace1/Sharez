# SANGE: the plan

What SANGE is, why v1–v6 did not work, and the order things get built in.
`VERSIONS.md` says what shipped; this file says where it is going. When the two
disagree about the future, this one wins.

## The game in one line

**A co-op samurai horde you can finish**: one to four players cut their way from
dusk to dawn, choosing the road and building a different sword every night.

## What was wrong (v3 and v6, both played and read)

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

| | what | state |
|---|---|---|
| 1 | One rule set: movement, petals, guard, three strikes, arcs that hit crowds | v7 |
| 2 | Picture: a fixed high camera, pale heroes on dark foes, ground marks, four HUD items | v7 |
| 3 | The run: seeded roads, objectives, three bosses, an ending | v7 |
| 4 | Blessings that change a button | v7 |
| 5 | Playtest with people: where they die, which road nobody takes, what they never press | next |
| 6 | Four characters that play differently (blade, spear, bow, bare hands), one per slot | after 5 |
| 7 | A second place to fight: a bridge or a town street, so the arena is not always a circle | after 5 |
| 8 | Co-op across the internet | not planned: needs a server, and the disk is static files |

## The numbers, and how to move them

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

- A first-time player clears stage 1 without reading anything.
- A run is lost to something the player can name.
- Two people on one sofa both know which figure is theirs, always.
- Somebody presses *Play again* without being asked.

The gate can prove none of these. `test/run.cjs` proves the run can be finished
through the real controls; a person has to say whether it is good.
