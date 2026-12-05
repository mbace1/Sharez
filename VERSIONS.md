# TOOBERZ

## v2 — 2026-12-05

**A race now, not a co-op score run** (owner's answers, same day: rivals,
first across wins, a dunk costs time only, weapons only from crates).

- **The race.** Everyone for themselves; the order is who is furthest down the
  river; first across wins and the race closes 20 s later. Score, ducks-for-
  points and the team total are gone. The river record (best winning time) is
  kept under `tooberzBestTime`.
- **Crates.** Clusters of two or three `?` crates every ~40 m, the first right
  after the start. Everybody starts empty-handed; a crate hands over one weapon
  with a few uses, and comes back 7 s later for whoever is next.
- **Nine weapons** (`WEAPONS` in `sim.js`): slingshot (3), water balloon (2,
  the pull is the range), paddle (4, dunks at arm's length), squirt gun (a tank,
  shoves and eventually soaks you off), duck mine (2, dropped behind), pool
  noodle (3, long sweep, spins the tube and scrambles the paddle), air horn (2,
  shoves everyone near, dunks nobody), bubble wand (1, lifts a tuber off the
  river for three seconds), homing duck (1, swims after the tuber ahead).
- **Wild ducks are mines**, and rarer than crates. A pebble sets one off from
  a distance; a blast chains to the next.
- **Bumping.** A closing speed past 2.6 m/s wobbles the tube that was hit; past
  5 it can flip it, and the rammer gets the dunk.
- **Catch-up.** Mostly the crate: `odds: [leading, trailing]` — the leader
  never draws a homing duck or a bubble, last place often does. Plus up to 30%
  more current for whoever is at the back. The airlift is now for 48 m behind,
  and sets you down 30 m behind the leader, not beside them.
- **Water physics** (`js/water.js`, new — the sim floats on it and the view
  draws it). The current bends round rocks, piles up on their upstream face
  and goes slack in the eddy behind; under each drop the surface runs back
  upstream (a hole that holds a slow tube); and every splash, blast, bump and
  honk throws a ring wave that lifts and shoves whatever it passes under.
- **Graphics.** The water is a finer smooth-shaded sheet with a shader that
  carries foam and glints along the real flow field, plus a fresnel rim;
  foam flecks ride the current off tubes and rocks; mist stands at the foot of
  every drop; shock rings; pines, bushes, reeds, flowers, bank stones, snowy
  hills, clouds, bunting, warning signs; an environment reflection on the
  vinyl; neutral tone mapping. Weapons are modelled in the hand, with a
  stream, a swoosh, a bubble and dizzy stars.
- The camera frames the people on the couch; CPU tubers may leave the frame.

Traps paid for: moving ONE body of a jointed tuber by hand tears the joints and
the tube lands 30 m upstream (`sim.teleport` is the seam); a mine's trigger
radius must be wider than the contact distance or the tube just pushes it
along forever; `_give` holds fire for a quarter second, which is right for the
game and made every weapon test a no-op; and a tube is far stiffer in tilt
than its inertia suggests — buoyancy is the spring — so the bump torque was
measured, not guessed. Under SwiftShader a frame is now too slow for a
Playwright screenshot to find a quiet moment: stub rAF and tick it by hand.

Not done: touch controls, a second river, tuning against a real couch.

## v1 — 2026-12-05

**The first river.** Couch co-op tube rafting: up to four players (two halves
of one keyboard, four gamepads) plus CPU tubers, one 620 m river with three
rapids, three drops and two whirlpools, slingshots, ducks worth points, and
friends worth dunking.

- **It is a real physics game.** Rapier (vendored, `vendor/rapier.mjs`) runs
  the bodies. A tube is a ring of eight balls, each pushed up by how deep it
  sits and dragged by the current where it is — so tilting on a wave, spinning
  in a shear and being thrown off a drop are consequences rather than
  animations. A rider is a capsule on a ball joint with two jointed arms.
  Pebbles, ducks, barrels and logs are bodies.
- **The river is one set of pure functions** (`js/river.js`): surface height,
  waves, current, whirlpools, ground. The buoyancy, the terrain collider, the
  drawn terrain and the drawn water all ask it, and the collider and the drawn
  ground are the same grid.
- **The sling.** Hold to pull, let go to fire. A full pull unseats a rider on
  its own; two weaker hits inside 3.5 s do too. Every shot kicks your own tube
  back. A flat fast pebble skips.
- **Overboard is a state, not a death.** A dunked rider floats, swims, and
  climbs into ANY empty tube they reach. Hitting a rock at speed or flipping
  dunks you too. Nine seconds in the water, or falling 36 m behind the pack,
  and you are dropped back in from above.
- **Scoring** is shared and personal at once: ducks 100, golden ducks 500,
  a dunk 50, finishing 300/200/150/100. The team total is the best score kept.

Gates: `node test/core.mjs` (bare node — whole bot runs on three
seeds) and `NODE_PATH=$(npm root -g) node test/smoke.cjs` (a browser).

**Found on the way.** A tube is the same both ways up, so an empty one floats
upside down quite happily — and a swimmer who climbed into it was flipped out
again on the next step. 146 dunks in one bot run were this loop; a tube found
inverted is turned over as it is mounted. And the first beans were the same
colour as their tubes and faced downstream, so from a camera that looks
downstream they were invisible: they wear a white swim cap now.

**Not in yet, on purpose.** Touch controls (this is a couch game first), more
than one river, weapons other than the slingshot, and any tuning from real
people on a real couch — every number here was set against bots.
