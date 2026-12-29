# BALL SLAYER: the plan for v2

Coin Slayer becomes Ball Slayer: pinball that pays out in steel balls, like
pachinko. **This is work in progress and not ready to merge.** The rules, seven
machines and five jackpot games are written and tested. `index.html` still draws
v1's picture against the new rules and does not run right until step 2 below.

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

## The machines (`js/table.js`)

| Machine | Locks → out | Jackpot game | Its own thing |
|---|---|---|---|
| JAWS | 3 → 5 | The Wall | teeth to knock open |
| HYDRA | 3 → 6 | The Plank | three heads, an upper flipper, splitters |
| SIX-GUN | 4 → 9 | The Green | a turning cylinder loaded from below |
| BONE WHEEL | 4 → 8 | The Drum | a wheel that pays the pocket's number |
| THE KING | 5 → 15 | any | four flippers, two rails |
| THE MOTH | V → 6 | The Drum | from hanemono: starters open the wings, a V starts a feast, a V in it keeps it going |
| WHIRLPOOL | 3 bowls → 10 | The Green | from croon machines (three bowls of three holes) and Black Hole (1981): the table falls upwards |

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

## Order

1. The owner plays the plan page and says what stays.
2. JAWS and THE WALL to finished art, on a phone. That look is approved before any other.
3. The other machines and games, two at a time.
4. Shop, cup of balls, vaults and debts retuned (debts in `VAULTS` are placeholders).
5. Sound, tape, `VERSIONS.md` v2, all gates. A stub at the old address so links keep working.
