# SANGE: the plan

What SANGE is, where it is going, and the order things get built in.
`VERSIONS.md` says what shipped. When the two disagree about the future, this
one wins.

## The target

The owner, 19 December 2026, on v6: *"Sange is not even close."* Asked to what:
**the motion and combat, the look, and the feel to play**. Asked for a name:
**Phantom Blade Zero**. That is a bar for motion, light and presence, not a
game to copy: the names, the story, the moves and the rules here are our own.

What they have said since, 22 December, in order:

- *"Bigger hat. No need to see face. Assume it's a skeleton samurai face but we
  don't know. All enemies are undead. Lots of foggy atmosphere."*
- *"Animations need a huge over haul, should be central to atmosphere too. Look can
  come slightly more from the Bushido blade and Tenchu inspired."*
- *"No duel. Horde mode only for now."*
- *"Sakura blossoms in the mist feel. Some more landscape changes, floor is too
  flat and plain."*
- *"Variety of enemies. Mountain troll, ninja with dual Sai, different shapes and
  weapons, all undead or similar."*
- *"Keep pitching variation visuals for direction and gameplay ideas."*
- *"You can replace Sange. Go all in on Sange, it's yours."*
- *"Mobile 9:16 version needed with onscreen controls and pixel 10 pro
  optimization."*
- 22 December, late: *"focus on refining Sange. Look, feel, design. What's the
  Tuesday Morning game. Use as reference"*, and then *"Keep working on look,
  animations, atmosphere."*
- 25 December, on v14: *"Looks great but can look better. Gameplay is good but can be
  better with innovation. Hades as a reference on many sides come to mind."*
- 28 December, on v16: *"Can we start adding better gameplay feel, like new onimusha, and
  content like Hades?"* and *"The hand and sword animations need a big push."*

**In one line: faceless swordsmen, side by side, against the dead, in falling
blossom and mist.**

- **Nobody sees under the hat.** Not in a cut scene, not on the cover, not at the
  end. The game never answers it.
- **Every foe is dead**, bosses too. They stand still in the mist until you are near.
- **Red belongs to the living.** The dead are bone, rust and indigo gone grey.
- **The place tells you things.** From *Ghost of Yōtei*: wind and grass point the
  way instead of an arrow on the screen. Ours points at whoever is coming.

## What v9 took from Tuesday Morning

Read about, not played, and no picture of it seen: a short, strict melee game for
PlayStation 5 with one arena, where you study the enemies and test what you
think you know. Four things came over, none of its content did:

- **Take things away.** Nothing on the screen that the wood can say itself: life
  is petals at your feet, an arrival is wind, a rising is a fire going into the
  ground, a warning is ink.
- **Nothing is explained.** Every kind of the dead has one thing it cannot meet,
  and the pause screen only asks the question until you have done it.
- **Hands know things.** A warning, a cut, a block and a parry each feel different.
- **Ceremony.** Putting the blade away is part of the fight.

**v13 went back to it for the fighting itself.** Its shop page speaks of one arena
where you work out for yourself what holds in a fight. Reviews of it say where that
goes wrong: when it is not clear why something worked or failed. So:

- **One rule, everybody.** If a guard stops your blade, yours stops theirs. If a club
  can hit you, it can hit the dead man beside you. No rule is written for one side.
- **The steel decides**, not a shape on the ground: who is hit, in which order, when.
- **The body says why.** A blow that was stopped goes back up. A blow that landed on
  raised arms leaves them empty. Nothing is told in numbers.
- **What happens to one happens to the next.** They stand close; they should pay for it.

`node sange/test/rules.cjs` sets each of these up by hand and fails if one bends.

**v14 is the sword itself**, because the owner named weapon handling as what kept
SANGE from standing beside other games. The moves were not the trouble so much as
what happened between them: nine joints each took their own short way, and what they
held went a long way round. Now the steel leads and the arms go with it.

**v15 looked at Hades**, because the owner named it. Nothing in it is copied: no
gods, no names, no story. What was taken is why people play one more night:

- **A gift changes a move, not a number.** You feel it on the next cut.
- **Two gifts are more than two gifts.** There it is a rare card. Here it is a rule
  of the wood that anybody can see happen: two spirits cannot share a body. Nobody
  has to be told which two go together, because all of them do, each its own way.
- **You choose who you meet.** The road says who hangs at the end of it.
- **Losing is part of the story.** You are there the next night, as you were.
- **They know you.** The masks say something about the last night, in one line.

`node sange/test/spirits.cjs` sets each of these up by hand and fails if one bends.

**v16 took the menus out and put the choices in the place.** A list of three cards
stops the night; a mask on a string does not. Two things follow from it:

- **What you do is the answer.** The blow that takes the mask is the move that keeps
  it, and the gate you walk under is the road.
- **A choice has another side.** What you leave is not gone. It is on the face of the
  last man you meet, so walking past the same mask three times is a decision too.

A beginner alone fell at the first boss in eleven nights of sixteen, so most people never
saw the rest. The boss stays as he is: instead each lost night lends a petal to the next,
and dawn takes them back.

`node sange/test/offers.cjs` and `node sange/test/wrath.cjs` hold it to this. The
music in `score.js` is written as notes and made as it plays, so nothing is loaded;
`node sange/test/score.cjs` checks that it is in tune, never too loud and never late.

**v17 is the hand, the sword and the hour between two nights.** Three things were asked for
and they turned out to be one: a stroke that has weight, a fight that is decided and not
worn away, and a reason to begin again. From reading about the new *Onimusha* came one idea,
that a strong man is beaten twice, first off his feet and then for good; from *Hades* another,
that the place you come back to is where the story lives. Nothing else of either is in here.

- **The end is a choice.** Which button ends him decides what happens to the ones beside him.
- **A sword is a way of playing, not a number.** Each is better at one thing and worse at
  another, and the same hands hold all four.
- **Everything good has a price**, said on the board in red before you swear.
- **He never says who you are.** The one who sweeps knows how you fell and nothing about why.

Then: *"Hades gameplay and metagame?"* What outlives a night is all in `keep.js`, and it follows
five rules.

- **Two verbs and no menu.** A cut takes the thing, a sweep turns it over. That holds for a
  stone, a sword, a charm, an oath and the lanterns, so whoever has learned one knows them all.
- **Nothing is only more.** Every stone has two sides and one is face down. What was given is in
  the stone and not in the side, so trying the other costs nothing and nobody is punished for
  having chosen.
- **You see it.** No bar fills. The tree is taller, there are more blossoms on it, and small
  flames stand at the foot of a stone.
- **A sword is earned by using it**, and each second form changes what a move does.
- **Harder is offered, never imposed.** One step at a time after the first dawn, each step the
  same for everybody, and paid for in what they leave.

A typed seed knows nothing of any of it: it is the same night for everybody.

| lanterns out | what gets worse |
| --- | --- |
| 1 | two more of them may strike at once |
| 2 | everybody who can wear armour does, from the first road |
| 3 | their blows come a fifth sooner |
| 4 | no petal back after a road |
| 5 | marked men wear iron or bring a brother, and the bosses begin the way they used to finish |
| 6 | two petals fewer |
| 7 | the last of them has three masks, whatever you took |
| 8 | three petals to begin with, whatever has grown |

`node sange/test/ending.cjs`, `node sange/test/camp.cjs` and `node sange/test/keep.cjs` hold it to this.

## What v8 taught

1. **A filter was hiding the figures.** At 360 lines only the hat read. At full
   resolution the same model carries the frame.
2. **One clip does two jobs.** A foe plays the whole wind-up, and that is the
   warning; a player comes in late, and that is the speed.
3. **Captured people beat posed ones.** The free Carnegie Mellon library, put on
   our skeleton and edited for weapons, is where the weight comes from.
4. **One wardrobe, many dead.** All bodies share a skeleton and one set of
   textures, and a foe is a choice of parts. About 75 draws for a full fight.
5. **Fog and ground do more than figures.** The wood looked cheap until the floor
   had stones, wet and mounds in it.

## An upright phone

Measured on nothing real yet: this machine has no graphics card. What is known is
the work asked of one: about 77 draws, 0.7 million triangles and 1.25 million
pixels a frame. The pause screen prints how sharp the picture is and how many
frames a second it holds, so one look at it on the phone answers the question.

The rules: the fight sits above the thumbs (the picture is slid 15% up the glass);
the camera is wider and further than on a desk because the glass is narrow, and
whoever is outside it shows as a petal at the edge; nothing important within 44
points of the top, where the camera hole is.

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
- **A raised guard stops a cut or a thrust and sends it back**, whoever holds it.
  Sweep it, go round it, or make them commit first.
- **Guard is a hold, parry is its first instant.** Dodge goes where you push and
  passes through blows. Both cancel a recovery.
- **Foes say what they are about to do**: a mark on the ground in the shape of
  the blow, filling as it comes. Only a few may strike at once; that number is
  the difficulty.
- **No upkeep.** Thirst, blade wear, wraps, water, wounds, bows and stances are
  gone from every mode.

## The run

Three acts of four stages: **夕 dusk → 夜 night → 暁 dawn**, the last stage of
each a boss. Between stages you walk through one of two gates, each marked with
what is behind it and what it pays. A run is six or seven minutes of
fighting (measured with the bot in `test/run.cjs`) and it *ends*.

| road | what you do | pays |
|---|---|---|
| 戦 rout | cut down everyone | a blessing |
| 鐘 the bell | hold out until it stops ringing | a blessing, a petal back |
| 仇 the marked one | the dead keep coming until the named swordsman falls | a rare blessing |
| 灯 the lamp bearer | see her across before her light goes out | a deep blessing, or a plain one if it did |
| 社 the shrine | nobody to fight | all petals back, or one more for good |
| 井 the well | nobody to fight | something deeper, for a petal or a mask you have |

**Blessings** hang in the clearing, three of them, and you strike the one you want. Common ones move a number; rare ones
change what a button does (the third cut throws a crescent, a parry rings, a
dodge cuts). A build is two or three rare ones that feed each other.

**The seed is the run.** Roads, foes and blessings come from it, so a seed typed
into the address (`?seed=ASH7`) gives a friend the same night.

## Order of work

| | what | done when |
|---|---|---|
| 1 | v11: simulated falls, the dead's habits, the redwoods and what lives in them | the owner has said to put it live |
| 2 | Played on a phone, and by two people on one sofa | we know what is slow, unclear or dull |
| 3 | A look for each act, from the pitch board | the owner has picked |
| 4 | One new idea from the board, built and measured | it is fun with the plain dead, before any boss uses it |
| 5 | Four heroes told apart by hat, cloth and weapon, then by how they play | both players always know which is theirs |
| 6 | A second place to fight | |

Pitches go on a board first, staged in the game itself, before anything is built.
Not planned: co-op across the internet, which needs a server the disk does not have.

**One session owns `sange/`**, models and scripts included, since 22 December.
`models/HANDOFF.md` says how the bodies and the moves are made.

## The numbers, and how to move them

`node sange/test/run.cjs --measure 8 good` plays eight nights through the real
keys and prints how far each got. Skills are `new` (hardly ever dodges), `ok`
and `good`. On the same 24 nights `good` saw dawn in 14 at v8, in 11 at v9 and
in 15 at v10, with trees standing in the ring and everyone walking at the pace of
their own legs: gaps chance alone could make, so they neither show nor rule out a
small change either way. (Eight nights had said seven and two: eight is too few to compare with.) The same six nights gave `ok` one dawn at v10 and two at v11. At v9 `ok` saw dawn in one of six, and `new` in
none of six, every one of them stopped by the first boss. Those are a
bot's nights on a handful of seeds: use them to see which way a change pushed, not
to say the game is fair.

At v17 a bot that is only `ok` had come to see dawn in six nights of eight, and none of the levers
below moved it. Counting what felled them said why: the kiai went off every six seconds in the last
act. So: **count before you turn a dial.** `run.cjs --measure` prints the petals lost and won back, stage
by stage, and `KEEP='{"nights":9,"roots":{…},"dark":4}'` in front of it plays with a tree and in the
dark. After it was put right, eight nights each, dawns out of eight:

| | new | ok | good |
| --- | --- | --- | --- |
| nothing grown | 0 (half of them got past the oni) | 5 | 7 |
| the tree full | 0 (half of them got to the seventh) | 8 | |
| full, 4 lanterns out | | 8 | |
| full, 7 out | | 5 | |
| full, 8 out | | 0 | 1 |

The bot reads a blow by how much of it is left and not in tenths of a second, so it hardly notices
anybody being quicker. A person does. Expect the dark to be harder than it says here.

The levers, in the order to reach for them: `cladding` in `run.js` (how many of them come in
armour), `strikers` next to it (how many may strike at once), `quickness` (how fast hands get as
the night goes on), `KIND` (life, wind-up and rest for each foe), `TOUGH` (extra life by act). The
backquote key opens the same dials in the game.

## How to tell if it is working

- Somebody who sees one still picture asks what game it is.
- A first-time player clears stage 1 without reading anything.
- A run is lost to something the player can name.
- Two people on one sofa both know which figure is theirs, always.
- Somebody presses *Play again* without being asked.

The gate can prove none of these. `test/run.cjs` proves the run can be finished
through the real controls; a person has to say whether it is good.
