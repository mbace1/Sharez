# BALL SLAYER: the plan for v3

Pinball that pays out in steel balls, like pachinko. What is live is v2: the old
game under its new name. **This is work in progress and not ready to merge.**
The rules, the main table, six older layouts and five jackpot games are written
and tested. `index.html` still draws the live game's picture against the new
rules and does not run right until step 2 below.

- Play it in plain shapes: serve the repo and open `ball-slayer/plan.html`.
- `node ball-slayer/test/core.mjs` is the gate; `node ball-slayer/test/games.mjs` measures the jackpot games.
- `DESIGN.md` still describes v1.

## The pay

One currency, the steel ball. Everything pays **times the balls on the table**
(locked balls count). Winnings go into the tray, a full tray of 100 tips into a
box, debts are paid in balls. Three bets:

1. **A ball.** Shot into the machine it is locked: it counts for pay but is off the flippers. Enough locks start the multiball.
2. **The multiball.** 30% of what it pays builds a jackpot. Shooting the machine takes it, and the machine keeps that ball. Down to one ball, it is lost.
3. **The tray.** Out of balls, four more cost 5% of the debt, then double each time.

Three jackpots in one multiball open that machine's jackpot game, once a round.
Three swords open it too.

## The tables

**Every table is a creature you play on**, in three storeys: pachinko nails at
the top, the creature in the middle, flippers at the bottom. Shots send balls
back up into the nails, and the nails hand balls down to the flippers.

**Five goals a table, all open at once**, one each for aim, flow, a crowd of
balls, luck and nerve. A finished goal breaks that part: it pays ×3 for the rest
of the vault (three rounds). THE GRATE buys all that is broken for 5, 15, 35 or
70% of the debt, and the creature heals: one knock asks, a second within ten
seconds sells. The fifth break wakes the finale, which pays 148% of the debt.
What is unsold at the end of the vault is lost.

The words and maps of all seven are in `js/maps.js` and on `plan.html`.

| Table | Built? |
|---|---|
| JAWS, the main table | yes: `which` 0 in `js/table.js`, goals in `GOALS` in `js/data.js` |
| HYDRA, SIX-GUN, BONE WHEEL, THE KING, THE MOTH, WHIRLPOOL | planned; what plays under these names is the older layout, without goals |

Measured on JAWS, 20 vaults, a machine player that never sells: missing 4 flips
in 10 it wakes the heart once and never kills it; 2 in 10, 9 and 4; 1 in 10, 17
and 14. Pay swings too much and is set with the debts, step 5.

## The jackpot games (`js/games.js`)

THE WALL (bricks), THE DRUM (a turning maze), THE PLANK (tilt a crowd home), THE
GREEN (mini-golf into a pack) and THE DROP (tip half the tray down the nails,
offered after a round). All are pure, take the balls that were rolling, and end
in a payout.

## The balls (`BALLS` in `js/data.js`)

steel, gold ×3, glass ×6 (breaks), ember (burning things pay double), volt
(jumps to the nearest ball), frost (slow), lead (heavy, ×2), pearl (lays balls).
Where they are bought is not built yet.

## The art

Isometric, full 3D, stylised HD. The rules do not change for it: `js/flat.js`
already draws the real heights through the real camera.

- **Camera.** Isometric at rest; pulls back on a multiball, leans in on the last ball, never loses the flippers. Moving cameras on three machines only: Whirlpool dives into the bowls and rolls over, the King rides the rail, the Moth closes in on the wings.
- **Look.** Chunky sculpted shapes, painted colour, hard rim light. Bone, brass, lacquer, wet steel. Two colours a vault.
- **One creature a machine**: breathes at rest, reacts to a hit, one huge move for its multiball.
- **Balls** are mirrors of the table and its lamps, told apart by effect as well as colour.
- **Payout** pours as real balls into a tray that tips into boxes.
- **Effects** thin out as the ball count grows, so twenty balls stay readable.
- **Budget to test against**: 60 fps on a mid-range phone, 150 draw calls, one shadow light, three quality steps that switch by themselves.

The jackpot games come after the tables and should be close to them in quality:
one sculpted set piece each, cut from its table, and the same balls, light and
effects.

`models/sculpt.mjs` carves the bone (skull, horns, teeth, jaw, claw foot, heart)
from distance functions into `models/jaws.bin`. A first pass, not in the game yet.

`js/deep.js` is the finished picture (three.js, JAWS only so far), drawn with the
lens in `js/flat.js` so touches land where they look; `flat.js` still draws the
other six and all the jackpot games. The three coasters are real rails in
`table.js`: two corkscrew round the horns, the grate feeds the long one, and the
fourth goes from under the skull, over its crown and round the ribs.

JAWS is the big size: 76 wide by 142 long (`W` 34, `lift` 42), about 45% more
floor than the first cut, with a second pair of flippers and a ball splitter.
Tables 2 to 7 get the same treatment when they are drawn. The camera stands
almost square on. Chrome looks up one picture of the table itself, walked to the
walls first so each part shows what is beside it; the floor has a mirrored pass
at half size. Shadows and mirror take turns, a frame each.
Quality drops by itself in four steps when frames run late (`Deep.draw`).

## Order

1. The owner plays JAWS and looks at the six other plans.
2. JAWS to finished art, on a phone. That look is approved before any other.
3. THE WALL, close to that quality.
4. The other six, built and measured in plain shapes first, then art two at a time.
5. Shop, cup of balls, vaults and debts retuned (debts in `VAULTS` are placeholders).
6. Sound, tape, `VERSIONS.md` v3, all gates.
