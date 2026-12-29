# COIN SLAYER

Pinball and pachinko, in the shape of a debt game.

**One round.** You have 8 balls (or 5, for more tickets). Fire them whenever you like; several alive at once pay more, and are harder to keep. Everything a ball touches pays coins, times MULT.

- **Nails and spring** are the pachinko half: how hard you shoot chooses which side a ball comes down.
- **Flippers, bumpers, slings** are the pinball half: a ball is yours for as long as you can keep it.
- **The skull** is the reason to aim. A ball in the crown, or four knocks on the teeth, turns its three eyes. Three alike does something: coins, four balls, open jaws, MULT doubled, a curse, or three swords for the jackpot. With the jaws open every ball in the mouth pays and is spat back out.
- **SLAYER** down all six targets opens the jaws. All three lanes lit raises MULT.

**One vault.** Three rounds, then the debt. The third round has a twist, printed in the shop in advance. **One run.** Five vaults. Tickets buy charms, coins pay the door, and the two never mix.

## Rules for working on it

- `js/run.js`, `js/table.js`, `js/data.js` and `js/rng.js` are pure: no page, no clock, no picture, the same run from the same seed. Tests and the balance bots play them in bare node.
- `js/view.js` only reads the run. It builds walls, nails and bumpers from the table's own shapes, so what is drawn is what a ball hits.
- Change a number, then measure: `node test/balance.mjs sharp|casual|clumsy|none [runs]`. A sharp hand should mostly get out, a casual one should mostly reach the third to fifth door.
- Clearances on the table are either wider than a ball or closed. Anything between is a trap: `test/core.mjs` plays forty rounds looking for one.
- Every internal import carries the same `?v=` number. Raise them together.
