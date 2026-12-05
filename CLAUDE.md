# CLAUDE.md

## TOOBERZ — couch co-op tube rafting

**Owner's brief, 2026-12-05:** *"a tube rafting couch coop game where folks
tube around a river and use tiny weapons like sling shots. Full physics, water
rapids. Fun mayhem. Looks a bit like gang beasts or fall guys."*

Up to four people (two halves of one keyboard, four gamepads) plus CPU tubers
ride one 620 m river — three rapids, three drops, two whirlpools — popping
ducks for points and dunking each other. The game is the repo root.
`VERSIONS.md` is the log; add a top entry for every game change and keep
`VERSION` in `js/main.js` equal to it (the core gate checks).

**No build step.** Vanilla ES modules; three.js r185 and Rapier are vendored
under `vendor/` (Rapier with its wasm inlined). Module imports carry a `?v=N`
cache token — use ONE token per module everywhere it is imported, or the
browser instantiates the module twice and its state splits.

**Three modules, one direction of knowledge.**
- `js/river.js` — the river as PURE FUNCTIONS: surface height, waves, current,
  whirlpools, ground, and the seeded table of rocks/ducks/floats. No three.js,
  no physics, no DOM.
- `js/sim.js` — Rapier plus every rule, stepped at exactly 1/60 with no clock,
  so `test/core.mjs` runs whole bot runs in bare node.
- `js/view.js` — three.js; only READS the sim. The terrain collider and the
  drawn ground are the same grid (`terrainGrid()`), and the drawn water is
  rebuilt each frame from the same `waterY()` the buoyancy uses.
- `js/main.js` is the only file that touches the DOM: lobby, HUD, the loop.
  `js/input.js` reads every device; `js/audio.js` is synthesised, one master gain.

**What is physical and what is a rule.** A tube is a ring of eight balls, each
pushed up by its own depth and dragged by the current at its own position —
tilt, spin and being thrown off a drop are consequences, not animations. A
rider is a capsule on a ball joint with two jointed arms, held upright by a PD
torque (the one cheat: it does not react on the tube). Pebbles, ducks, barrels
and logs are bodies. RULES are: who is unseated (a full-pull shot, two bonks in
3.5 s, losing 7 m/s in one step, or a flipped tube), remounting ANY empty tube,
rescue (9 s overboard, 36 m behind the pack, stuck dry, or stalled 12 s),
scoring and the finish.

**Gameplay randomness is `sim.rnd`; the view uses `Math.random()`.** The gate
asserts a seed replays identically, and a particle draw on the sim's stream
would break that.

**Traps already paid for.** A tube is the same both ways up, so an empty one
floats inverted quite happily, and a swimmer who climbed into it was flipped
out on the next step — 146 dunks in one bot run; `_seat` turns an inverted
tube over. Beans the colour of their tubes, facing downstream, are invisible
to a camera that looks downstream: hence the white swim caps. And returning to
the lobby with seats still taken must restart the lobby countdown, or the next
run starts on the same frame.

**Testing.** `window.__tz` is the seam; `__tz.debug.advance(n)` steps the SIM,
not the clock — a software-rendered frame can take most of a second, so
nothing long is timed off the wall. Real key events cover the lobby, paddling,
the sling and pause. Run both gates before a commit that touches `js/`:

```
node test/core.mjs
NODE_PATH=$(npm root -g) node test/smoke.cjs
```

A gate certifies *works*, not *looks*: a look change ends in a screenshot.

**Honest state (v1).** Every number was tuned against bots; no real couch yet.
No touch controls, one river, one weapon.
