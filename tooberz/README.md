# Sharez

Home of **TOOBERZ** — a couch tube-racing game. Grab a tube, race the rapids
against your friends, and use whatever the floating crates hand you: slingshot,
water balloon, paddle, squirt gun, duck mine, pool noodle, air horn, bubble
wand, homing duck. First across wins. The ducks are mines.

**Trailer:** [trailer.mp4](https://mbace1.github.io/Sharez/tooberz/trailer.mp4) (1280 x 960, 25 seconds, with sound) · **Still:** [trailer.jpg](https://mbace1.github.io/Sharez/tooberz/trailer.jpg)
**Play:** [in your browser](https://mbace1.github.io/Sharez/tooberz/) · [on Patch](https://patch.gg/games/toko-midori/tooberz)

## Last Call Float Club

Tooberz is a rowdy after-work float trip: eight regulars, faded life vests,
coolers drifting through the rapids and a Fizzy Grande in the spare hand, a soda
can far too big for them. The drinks and wobbly poses are visual only. Hard bumps
and grabs send cans spinning in a spray of foam. Paddling, tussles, items and the river decide the race. The look carries over to Compatible 3D on phones without WebGL.

## Grab, brace, toss

In **Couch Race** and **Float Night**, hold grab close to a rival. Paddle away
until the HUD says **Release to toss!** Letting go early just releases your
grip. A longer brace gives more lift; flick sideways as you release to sweep. If someone grabs you, hop to break free. Grabs are short and don't
target recently remounted riders. **Daily Rush** keeps its existing rules.

## Steal, plunge, fish

In Whitewater Canyon with friends. In the water, hold HANDS beside somebody's tube to
climb up and take it. They can hop to shake you off. Robbed? Grab their rim straight
back, or wait two seconds for a new tube. The plunger is a grip at nine metres: hold on
for a tow, pull away and let go to yank, or stick it to a boulder and swing. Paddle,
noodle, squirt gun and plunger stay with you when you fall in. Only somebody's hands (a throw, a yank, a stolen tube)
make you drop them; then they float, for anybody.

## Impact and recovery

A glancing hit spins a tube; a hard hit can carry through to another rider.
A pitched landing bites the low rim and throws you sideways. Flat landings
still skim. You keep steering during a wobble. Grab timing and the direction
you release affect the throw; the attacker feels the recoil too. These
changes are in Couch Race and Float Night only, not Daily Rush.

## Play

If the browser’s 3D driver won’t start, the game switches to Compatible 3D. Use `?graphics=compatible` to select it directly. The perspective, courses, physics and controls are retained.

[Play on the Sharez disk](https://mbace1.github.io/Sharez/#tooberz).
To run a local checkout, start at the Sharez repository root:

```
node tools/serve.mjs 8000   # then open http://localhost:8000/tooberz/
```

**Couch Race** has eleven rivers for up to four people. **Whitewater Canyon**
comes first: 560 m of rapids and drops, from dawn into a storm, with a close
camera and the fights (grab, lean back, wait for TIPPY!, let go). **Original River** is
the 620 m classic. **Dam Break** is a 370 m sprint with two timed spillways:
left is the steady bypass; on the right, a green lamp means the gate is
releasing a faster but rougher pulse. Amber means slack water on the right.
The **World Tour** is eight more, each a real place with one big thing that moves and
is solid where you see it: **Vang Vieng** (Laos), **West
Coast**, **Portofino** (`flooded-town`), **Kalja Kellunta** (Finland), **Dinosaur Valley**,
**The Nile**, **Venice** and **The Big Falls**.
**The menu is the world**: a beach ball with every river floating on it, behind three short steps. What to
play, who you are (everybody presses their own button to sit down, and again when they are ready), and
where you go: left and right for the river, up and down for the water, `G` / `Y` or a pinch for the whole ball.
`?course=canyon` preselects the canyon; also `dam-break`, `kalja-kellunta`,
`dinosaur-valley`, `the-nile`, `vang-vieng`, `west-coast`, `flooded-town`, `venice`, `the-big-falls`.
How a level is made: `js/tour.js` (the list), `js/levels/`, and `LOOKS.md`.
**World Tour**, as a race type, is all eight of its rivers, in a new order every time and the Big Falls last, with the same crew:
points by place carried from stop to stop, at the speed of water you picked.

**Float Night** is five sprints down the last stretch of five World Tour rivers, with one thing changed in each (`js/night.js`) and the last one worth double. The same crew throughout; points carry, not finishing scores zero, and tied leaders share the win.

**Last one afloat** (any river, 3 to 6 riders with the CPUs, up to 8 on the World Tour): an arch
hangs over the river for all but one of you, and whoever is last when the others are
through is out. LAST! says who it would be, at least a second and a half before it
counts. Whoever is out rides along the bank and throws: HANDS (or USE) throws, HOP
picks the next target, aiming at somebody picks them. The last one left wins.

**The water** has three speeds in Couch Race and Last one afloat: Lazy River,
Whitewater and Flash Flood (V, the pad's right bumper, or `?water=lazy`, `?water=flood`).
Records are kept for each.

**Daily Rush** is a solo race against two CPUs on the day's UTC seed, with
three split times and a personal best stored in this browser. You can retry
the same course as often as you like. `?seed=N` pins the Couch Race layout.

Follow a rival closely and paddle downstream to pick up speed in their wake.
Time a hop over a crest, not into the next wave: a level landing carries
speed, while catching the edge of your tube slows you and can tip you.

| | Keyboard 1 | Keyboard 2 | Gamepad (up to 4) | Touch |
|---|---|---|---|---|
| Join, ready, go | Space | Enter | A | Tap |
| Paddle | WASD | Arrows | Left stick | Drag on the left |
| Aim | where you paddle | where you paddle | Right stick | where you paddle |
| Use item (when empty-handed, hold to grab, not in Daily Rush) | Space | Enter | RT / RB / X | USE, called HANDS in the canyon |
| Grab (hold) | E | / | LT | GRAB, in the canyon HANDS |
| Hop | Q or Left Shift | . or Right Shift | A | HOP |

**Tricks:** hop just as a wave throws you up, and land it flat. It shoots you forward, and more so each time in a row.
Not on Original River, Dam Break or in the Daily Rush.

`B` / `Y` while you choose who you are changes the number of CPU tubers, `O` / Select opens the
options, `Esc` / Start pauses, `M` mutes.

## Standalone PC build

See [the Steam candidate notes](../desktop/tooberz/STEAM.md) for portable Windows packaging and tests. The standalone app does not load the Sharez hub or require internet access.

## Test

```
node test/core.mjs                              # the rules, bare node
node test/pinned.mjs                            # Original River and Dam Break still replay v18 exactly
node test/last.mjs                              # Last one afloat and the three speeds, about 90 s
node test/tour.mjs                              # the World Tour: every level, every speed, raced by bots (one level: add its id)
node test/folk.mjs                              # people on rafts: a present if you are gentle, a bucket if you are not
node test/fine.cjs                              # the mirror, the beams and the clouds: there on desktop, off when asked, no complaints from the GPU (browser)
node test/comers.mjs                            # surf, surfers, logs, bungee, geysers, hippos: fair warning, once each, and you can dodge
node test/swings.mjs                            # rope swings: up, over, down again, and worth reaching for
node test/sound.mjs                             # the tour's music and river sounds: in key, in time, no clicks
node test/canyon.mjs                            # the canyon: course, light, water, whole races
node test/canyon-ride.mjs                       # nothing traps you, and leaning keeps you in the tube
node test/fear.mjs                              # faces and voices
node test/rowdy.mjs                             # grappling physics and counterplay
node test/impact.mjs                            # contact chains and impact tuning
NODE_PATH=$(npm root -g) node test/rowdy.cjs      # keyboard and mobile grappling
NODE_PATH=$(npm root -g) node test/cup.cjs        # the Float Night and the World Tour, whole; [cup tour] runs a part
NODE_PATH=$(npm root -g) node test/smoke.cjs    # a browser (needs Playwright); [desk daily phone] runs a part
NODE_PATH=$(npm root -g) node test/menu.cjs     # the steps of the menu and the options, keyboard and pad
NODE_PATH=$(npm root -g) node test/globe.cjs    # the ball behind them; [desk names pad phone calm slow lite tour] runs a part
NODE_PATH=$(npm root -g) node test/last.cjs     # the same in a browser: menus, bank, couch, records
NODE_PATH=$(npm root -g) node test/canyon.cjs   # which river, who you are, solo camera, the finish, lost pad, phone, Compatible 3D
NODE_PATH=$(npm root -g) node test/context.cjs  # forced mobile WebGL context recovery
```

See `CLAUDE.md` for how it is put together and `VERSIONS.md` for what shipped.

For graphics recovery coverage, run `NODE_PATH=$(npm root -g) node test/startup.cjs`
from this folder. It checks delayed/failed startup, WebGL-disabled touch racing
and recovery from a graphics loss during a race.
