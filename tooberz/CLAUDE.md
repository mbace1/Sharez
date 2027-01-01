# CLAUDE.md

## TOOBERZ — couch tube racing

**Owner's brief, 2026-12-05:** *"a tube rafting couch coop game where folks
tube around a river and use tiny weapons like sling shots. Full physics, water
rapids. Fun mayhem. Looks a bit like gang beasts or fall guys."*

**Then, same day, the design questions were answered and v2 is a RACE:**
rivals, first across wins, a dunk costs time only, weapons come only from
floating crates (clusters of 2–3, a few uses each, nobody starts armed), wild
ducks are rare mines, fast bumps wobble and can flip, and catch-up is mostly
better crates for whoever is behind. *"More graphics. Water physics."*

Up to four people (two halves of one keyboard, four gamepads, one touch screen) plus CPU tubers
race the 560 m Whitewater Canyon (the default), the 620 m Original River, the 370 m Dam Break course or one of the
seven WORLD TOUR rivers. Daily Rush is still timed on Original River. The game is the `tooberz/` folder on the SHAREZ disk (`sharez.json`,
`cover.js`, and `../hub/shell.js` for the way home); the disk's own `CLAUDE.md`
at the repo root has the disk's rules. Paths below are relative to `tooberz/`.
`VERSIONS.md` is the log; add a top entry for every game change and keep
`VERSION` in `js/main.js` equal to it (the core gate checks).

**Owner's direction, 2026-12-22 (newest wins).** *"Real 3d rafting type river
with whitewater feel"*; one great single run, bots as rivals; the river wins
first, then the characters, then betrayal. *"Close and fast is a cool base
feel"*: the low solo camera and the speed are the base every course keeps.
Style: *"C wilderness, slight poster stylings"*, light that changes along the
run. Faces: *"Less scared faces. More weird ones, range of subtlety."*
Next, in order: the trailer; couch play again (compare split screen, a closer
shared camera and a mix); *"'Fights' and items first, then the new river
portions (can be expanded to individual biomes later)"*. The fights are *"fun
drinking beer and picking fights"*: a loose, clumsy, friendly brawl on water.
That is a FEEL to reach (floppy bodies, grabs, slapstick), not a game to copy.
The drink is *"just a theme"* (2026-12-23): soda cans called **Fizzy Grande** (`printLabel` in
`view.js`, flavours in `palette.js`). It never changes play. The sim still calls the can `beer`.
The rivers are *"longer winding environments"*, built in portions.

**The World Tour (v24).** `js/tour.js` is the one list of rivers; the menus, the speeds, the cup and the ball read it.
A level is `js/levels/<id>.js`: a course for `river.js`, a light table for `daylight.js`, simple parts (`parts.js`) that are
BOTH the colliders and the plain drawing (`level-look.js`, `level-lite.js`), and set pieces (`pieces.js`: moving bodies on the
sim's clock, rafts, posts). Its real drawing is `js/levels/<id>-look.js`, loaded only when that river is picked and built from
`look-kit.js`: read `LOOKS.md` before you touch one. If a look fails, the plain drawing shows and the console says why, so
**read the console**. Tunes and places: `music.js`, `level-sound.js`. The race type `tour` is a cup of them all (`CUPS` in
`main.js`). A raft with `folk: 1` has a crew with a temper (`folk.js`, `test/folk.mjs`); `ropes: [...]` hangs rope swings (`swings.js`, `test/swings.mjs`); `pads`, `decks` and `doors` are the PARTY KIT (`party.js`: springboards, swinging platforms, saloon doors), which any river may use. A new level is a file and a line in `tour.js`; `node test/tour.mjs <id>` is its gate.
**The tour's own toys** (`tour-toys.js`, `tour-box.js`, `lite-tour-toys.js`, `test/tour-toys.mjs`): rocket, brolly, bun, whisk. `sim.scuffle.extra` is the flag, null off the tour. A toy is a row in `MORE`.
**What comes at you** (`test/comers.mjs`, and it is the promise: a warning of a second or more, once each, and steering away works). `lifters.js` is a row of things on the river bed that go up under somebody (the geysers, the hippos): a level puts `lifters(R, { id, at, ... })` in its `moving` list, and the file's header is the manual. `course.breakers` is surf that comes UP the river (`THE SEA` in `river.js`, `west-coast.js`); it is in `wave()`, so everything floats on it and nothing else has to know. The surfers, the log chutes and the bungee crew are the West Coast's own. **Nothing may be a wall**: whatever crosses the river lets you off somewhere. The Big Falls' boat knocked in 25 of 40 riders until its `act` bounced them along the hull (`t.softT` is what says a knock cannot dunk you).
**Party pools** (`pool.js` rules, `pool-look.js` drawing, `test/pool.mjs`): `level.pool`, one a river except Vang Vieng, which is one long party already. LOOKS.md says how to dress one.
**Eight or six**: tour rivers take eight (`seatsOn` in `sim.js`), the finished rivers six, and those are pinned (`test/eight.mjs`). A new person is a row in COLORS, CREW, TEMPER, CAST, MANNERS and FLOP; a new hat a row in
IDLE, TWIST, AIM and EDGE (`face.js`). The dressing room is `_rider` in `view.js` and its plain twin in `view-lite.js`.
**The crew is one draw** (`one-draw.js`). Every stiff piece of every rider is a bone of one mesh; the pieces stay in the scene and are moved and hidden as before, but draw nothing
themselves. A new stiff piece on a rider goes into the `solid` list at the end of `_rider` in `view.js`. On a phone, small round shapes in a look get two thirds of the corners (`few` in `look-kit.js`).
**Tricks** (v26, owner: *"Tuning how it feels to play. Gameplay focus."* `js/tricks.js`, `sim.tricks`, `test/tricks.mjs`): null in the Daily and on the
two old rivers. `lipT` is how long ago the water threw somebody (rising faster than `TRICK.lift`); a hop inside that window is a trick, and only a FLAT landing pays.
The dials were set by one rider ALONE on a river for 45 s, six seeds, three hands: holding forward, hopping whenever it can (must not gain), and hopping
0.1 to 0.25 s into the lip (about 10% further). Never judge riding by race times: the river helps whoever is behind by up to 30%, which hid a hidden speed boost
in the first version and then hid that a trick cost more than it paid. Air is slow (the river is not under you), so a trick must come DOWN fast (`drop`).
`drive()` is the steering, and only ever pushes ACROSS the river. CPUs do neither in the canyon, which is what keeps its pins.
**The menus** (owner, 2026-12-25: *"Make the globe a central UI, after similar to Mario Kart Choices, but can keep globe visual on screen until
start of round"*). `front.js` is what a press means at each step (title → game → who → where → go), `front-page.js` and `front.css` what is written
over the picture, and `couch` in `main.js` everything they may ask about seats, rivers and records. One thing to choose at a time, the big button always
goes on, back is one step. Without a ball (Compatible, or it failed) the same steps stand `flat` over a river with CPUs on it. `sim` is NULL
while the ball is there: anything a menu can reach has to live with that.
**The ball** (`globe.js`: `Ball` behind the menus, `Hop` between tour stops; `globe-scene.js` has the seats `SEATS` it takes for each step; `test/globe.cjs`)
borrows the river's own renderer and frees everything when a race starts. A new level needs its pool in `globe-stops.js`. Names on the whole ball must
keep clear of the writing at every window size, and the test looks.
**The ring** (`wipe.js`, `pass()` in `main.js`): it closes, the heavy work is done behind it, it opens when there are two pictures of what is next.
`__tz.busy` is true until it is gone, and nobody presses anything through it. The logo is drawn (`logo.js`), the faces on the cards too (`portrait.js`).
Tests walk the menus with `test/_menu.cjs`.

**The end of a race** (v27: `js/results.js` writes the card, `showResults`/`showCup`/`makeRoom` in `main.js`, `test/results.mjs` and `test/results.cjs`):
the card never covers the podium. `view.beside` says how much of the screen it leaves free (the left of it, or the top on an upright phone) and the lens
puts the three of them in that, from far enough away. `view.cheer` runs 0 to 1 once they are up there: the weather blends to `won()` (`daylight.js`), which is
sun from the lens's side, or they are three dark shapes against the storm. A name in `FAMOUS` has to be true: the most of anybody in the race.
`#results` measures itself in `--q`, one line of the table, so eight riders fit a 360 px phone and a sideways one.

**The race display** (v28: `hud()` in `main.js`, the ONE PLAYER block in `style.css`, `icons.js`, `coach.js`, `test/hud.cjs`): one player has no card, a couch still does (`couch-hud.js`).
Sizes hang off `--h`, the height of the place. A new weapon needs a drawing in `icons.js` (64 x 64, the menus' line). A new hint is a word in `words.js`: urgent ones are pink, and those in `SOFT` are only news.
**Nothing is made ready in a race** (`warm()` and `_shades()` in `view.js`, `test/warm.cjs`): every material that can turn up on a river has to be in the scene when it starts, hidden is fine. One built later is a
freeze on a real machine. `toRace` keeps the ring shut while `view.warming`.

**Only what is near you is felt** (v29: `by()`, `loudness()`, `sideOf()` in `main.js`, `View.event`, `test/near.cjs`): with eight on the river most of what happens is none of yours. A new event stops the
picture, shakes it or lights it by how far it is from the nearest PERSON, and is as loud as it is near. Give it `x`, `y`, `z` and `id`/`by`, or it counts as yours. Words that go up off the water make room for one another in `pop()`.
**The lens goes under things** (`ceilings.js`): what hangs low over each river is MEASURED off what is drawn. Move or hang anything over a river and run `node test/ceilings.cjs --write`; without `--write` it is a test.
**How hard the computers are**: `_behind()` in `sim.js` has them paddle as hard as a person for as long as one is in front, on tour rivers and not on a lazy one. Holding forward should finish about third, playing well about second. **How far a lens keeps from the bank is `keep(id, s)` in `js/ceilings.js`** (.8 m on an open river, more where houses or walls stand in the water): use it for any new lens. A racer thrown out of a tube on a tour river leaves at 16 m/s at most (`_unseat`); the test for it is 'nobody over 25 m/s' in `tour.mjs`. **Check syntax as a module** (`node --input-type=module --check < file`): plain `node --check` passed a `main.js` that no browser could start.

**What gets shouted is `js/shouts.js`** (v30, `test/shouts.mjs`): a REACTION has a bag of words per race, `shouts.say(key)`, plus `LOCAL` ones for a river; what is true for a while keeps its word with `shouts.hold(who, key, time)`. The plain word always comes first in a race. A word that says what to PRESS is not in there and never varies. A new river adds a row to `LOCAL`, a new event a key to `SHOUTS`; 16 letters at most. The view picks them and no rule reads them, so rules and tests keep comparing the plain ones (`'TIPPY!'`, `'SWIMMING!'`) that `couchHud.word` and `main.js` start from.

**No build step.** Vanilla ES modules; three.js r185 and Rapier are vendored
under `vendor/` (Rapier with its wasm inlined). Module imports carry a `?v=N`
cache token — use ONE token per module everywhere it is imported, or the
browser instantiates the module twice and its state splits.

**Four modules, one direction of knowledge.**
- `js/river.js` — immutable course definitions with separate flow tables; river as PURE FUNCTIONS: surface height, waves, current,
  whirlpools, ground, and the seeded table of rocks/mines/floats/crates. No three.js,
  no physics, no DOM.
- A RAPID IS FEATURES: `TRAINS` (standing wave trains, the fast rough line),
  `HOLES` (hump, trough, a foam pile running back upstream), `LEDGES` (a
  river-wide hole with one gap) and `BOILS` live in `river.js`, each in a
  place with a line past it. `thal(s)` is the fast line, which swings bank to
  bank; boulders (big rocks) get a pillow and a pool from `water.js`. Add or move one there and
  the physics, the drawn water, the spray and the bots all follow.
- `js/water.js` — what the water does around THIS run, on top of river.js:
  flow bending round rocks with a pillow and an eddy, the reversed surface
  under a drop, and ring waves from splashes. Pure; owned by the sim
  (`sim.water`). **The sim floats on `height()`/`flow()` and the view draws the
  same two calls** — never read `R.waterY` directly for anything on the water.
- `js/sim.js` — Rapier plus every rule (`WEAPONS` is the weapon table), stepped at exactly 1/60 with no clock,
  so `test/core.mjs` runs whole bot runs in bare node.
- `js/view.js` — three.js; only READS the sim. The terrain collider and the
  drawn ground are the same grid (`terrainGrid()`), and the drawn water is
  rebuilt each frame from the same `sim.water` the buoyancy uses.
- `js/homecoming.js` — canyon, one player: about 3 s of lens and face for whoever crosses the line,
  in any place, before the view watches the others. `HOLD` also delays the results.
- `js/main.js` has the couch, the HUD and the loop. Only it, `front-page.js`, `wipe.js`, `globe.js` and `couch-hud.js` touch the DOM.
  A player IS a `CREW` index: `color` picks tube, body, temper and voice. `dress()` deals them out,
  never two humans the same; `localStorage tooberz:who` remembers one per device.
  `js/input.js` reads every device; `js/audio.js` is synthesised, one master gain.

**What is physical and what is a rule.** A tube is a ring of eight balls, each
pushed up by its own depth and dragged by the current at its own position —
tilt, spin and being thrown off a drop are consequences, not animations. A
rider is a capsule on a ball joint with two jointed arms, held upright by a PD
torque (the one cheat: it does not react on the tube). Pebbles, duck mines,
barrels, logs, beach balls and buoy lines (jointed, from a fixed post) are bodies; balloons, bubbles and homing ducks are simple
points the sim integrates. RULES are: the race order, what a crate hands you
(`_roll`, weighted by rank), what each weapon does, who is unseated (a
full-pull shot, two bonks in 3.5 s, a paddle, a blast, a soaking, losing 7 m/s
in one step, or a flipped tube), remounting ANY empty tube, rescue (9 s
overboard, 60 m behind the leader, stuck dry, or stalled 12 s) and the finish.
A tube tipped by a bump flips through the physics; the rule only credits it.

**The surface pushes.** `_float` adds two forces to buoyancy and drag: a slide
down the local slope (`water.grad`, `TUNE.slide`) and the heave of water
climbing a standing wave (`TUNE.heave`). And the tube's self-righting spring
must stay well damped (`TUNE.keelD`): under-damped, it flips tubes in a wave
train by itself, and a STRONGER spring makes that worse.

The view PINCHES wave crests (vertices lean uphill) for looks only — the sim
floats on `water.height()`, never on the drawn mesh.

**Music and menus (v18).** `js/music.js`: `notes(step, mood, heat)` is the score
as data, tested in bare node; `Score` schedules it 0.2 s ahead. Every effect
goes to `audio.sfx`, music to `audio.mus`, never straight to the master. A menu
line is a `.item` button with a `data-act`; the highlighted one holds real focus
and `show()` blurs it, because `input.js` ignores Space and Enter on a focused
button and Space is fire. `STEAM_PARITY.md` is the list of what is left.

**Hit-stop and slow motion belong to the loop** (`freeze`/`slow` in `main.js`
scale the time fed to the accumulator). The sim never knows; do not put either
inside `sim.step`.

**Gameplay randomness is `sim.rnd`; the view uses `Math.random()`.** The gate
asserts a seed replays identically, and a particle draw on the sim's stream
would break that.

**Traps already paid for.** Never move one body of a seated tuber by hand —
the joints tear; use `sim.teleport(t, x, z)`. A picked-up weapon cannot fire
for 0.25 s (tests use `debug.give`, which clears that). A tube is the same both ways up, so an empty one
floats inverted quite happily, and a swimmer who climbed into it was flipped
out on the next step — 146 dunks in one bot run; `_seat` turns an inverted
tube over. Beans the colour of their tubes, facing downstream, are invisible
to a camera that looks downstream: hence the white swim caps.

**HOLD ON** (`js/scuffle.js`, `sim.scuffle`: canyon with friends only, null on the old rivers and
the Daily). Steady people wobble, wobbly people swim: every knock goes through `scuffle.knock`,
never straight to `_unseat`; only a duck mine skips it. Wobbly is `t.reelT` or
`t.risky` (from `t.tippy`), and the pose, the word TIPPY! and the rule all read that one state:
never let the rule use something that is not drawn. Its dice are its own stream. HANDS is one
button (`hands()` tells tap from hold); bots start fights only through its referee (`_fair`). The
stretched arm and the solo lens in a grip are `js/holding.js`: it slides and backs off, never turns.
`FIGHTS.md` has the plan, what changed from it and the measurements; `test/hold.mjs` holds the rules.

**LAST ONE AFLOAT** (`js/last.js`, `sim.last`: null in every other race; the pictures are
`js/last-view.js`). One arch fewer than riders. `danger` is who would go out now, and nobody goes
who has not been it for `LAST.told` seconds or by less than `LAST.hair` metres. An out rider is
`finished` AND `out`, sits in a tube with `tube.perch`, and is moved by `carry()` with speeds, never by
the river: a loop over tubers that touches bodies must skip them. An airlift stops short of whoever is
next, so any new rescue goes through `last.lift` (a target moved after it once meant a rescue every
frame). CPUs on the bank aim at the front and spare the one in danger. A lens on the bank looks
UPRIVER, so its water sheet is laid from `eye.sheet`, not from the camera.
**Speeds** are `PACES` in `js/river.js`: `atPace(river, 'white')` is the same object, not a copy. Change
the current there, never fight timings. Flash Flood alone has a 24 m/s governor.

**Couch cameras** (`js/panes.js`, `js/couch-hud.js`, canyon only). Two players
share one close lens until 13 m apart, then get a pane each; three and four have
fixed corners, and with three the spare corner films whatever is going on. A lens
slides sideways or up to keep its owner in sight and turns the last blocker to
glass. It never turns in a grip, because the stick means what the lens sees.
No split or join in a grip or near a drop. A player's colour belongs to the
PERSON (card, frame, tag, ring on the water): tubes get swapped. Slow frames
step the panes down, never back up mid-race. `?couch=split|shared|mix|classic`
beats the Options line; Original River and Dam Break keep the high camera.

**Testing.** `window.__tz` is the seam; `__tz.debug.advance(n)` steps the SIM,
not the clock — a software-rendered frame can take most of a second, so
nothing long is timed off the wall. `test/smoke.cjs` serves the whole disk so the shell resolves. Real key events cover the menus, paddling,
the sling and pause. Run both gates before a commit that touches `js/`:

```
node test/core.mjs
node test/eight.mjs                              # eight on the tour, six on the finished rivers exactly as they were
node test/tricks.mjs                             # hop on the lip, land it flat, and where it is not allowed
node test/pool.mjs [level] [--seeds 6]           # the party pools
NODE_PATH=$(npm root -g) node test/smoke.cjs
NODE_PATH=$(npm root -g) node test/menu.cjs     # the menus and the options, keyboard and pad
NODE_PATH=$(npm root -g) node test/globe.cjs    # the ball behind them, what it costs, and the tour's hops
node test/results.mjs                            # what the end of a race says
NODE_PATH=$(npm root -g) node test/results.cjs  # and that the card and the podium are both seen, on five sizes of screen
NODE_PATH=$(npm root -g) node test/hud.cjs      # what one player reads while racing, on the same five
NODE_PATH=$(npm root -g) node test/warm.cjs     # every shader there before the start, on every river
NODE_PATH=$(npm root -g) node test/budget.cjs   # what a phone has to draw on every tour river (name one to do only that)
```

A gate certifies *works*, not *looks*: a look change ends in a screenshot.

**Deployed** as a cabinet in the Suds-Jack arcade (like Kindling): live at
`https://mbace1.github.io/Suds-Jack/tooberz/`, listed on
`https://mbace1.github.io/Suds-Jack/#tooberz`. A deploy is a copy of
`index.html style.css front.css font/ VERSIONS.md README.md js/ vendor/` (no `test/`) into
Suds-Jack's `gh-pages` at `tooberz/`. Its index.html already loads `../hub/shell.js` (the SHAREZ way home); on Suds-Jack
add `?v=N` to it, N being the shell token the other cabinets use — plus that cabinet's row in
`hub/versions.json` and, when the tagline or note changes, its entry in
`hub/games.js` (spliced, never overwritten: the site's catalogue holds other
games). Bump `sw.js`'s VERSION there when the catalogue changes, then check
the "pages build and deployment" run concludes `success`.

**Honest state (v19).** Every number was tuned against bots; no real couch yet,
and the touch layout, real graphics cards, real pads and the sound have never been tried by a person here. Stills need rAF stubbed and ticked by hand:
a software frame is too slow for a screenshot to wait on.

**v35, new files.** `js/hose.js` (the water gun's rules on the tour) and `js/jet.js` (its water, a slow high arc because a flat one hides
behind your own head) · `js/rivals.js` (**the difficulty**: the two leading computers get more of the current until they are just ahead of you,
everybody out in front of you gets less; one table, `RIVAL`; measured, a decent hand comes 1st 18%, 2nd 29%, 3rd 18%) · `js/medals.js`
(`tooberz:medals`, local only) · `js/ease.js` (one lens' automatic picture detail; `panes.js` has its own for two or more) · `js/foley.js`
(every effect, made sample by sample, pure) and `js/cues.js` (which event is which sounds; a new event needs a row, `test/foley.mjs` says so).
A crate always swaps what you hold on the tour. `flooded-town` is **Portofino** to players; the id stays, because best times are saved under it.
All of it is behind `scuffle.extra`: Original River, Dam Break and the canyon are bit-identical (`test/pinned.mjs`, `test/eight.mjs`).
