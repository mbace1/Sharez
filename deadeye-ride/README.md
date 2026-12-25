# Deadeye ride (a pitch, not a program)

A rough one-minute ride made to pitch the next Deadeye Express. It has no
`sharez.json`, so the launcher does not list it. The game on the disk is
`deadeye-express/`.

- `index.html` rides it. `?style=noon|titles|night|toys|cga` picks the look, `?quality=low` helps a slow machine.
- `js/game.js` holds the rules, `js/stage.js` the looks, `js/parts.js` the men, horses and cars.
- `photo.js` stages the stills: `?hold&photo=cut&style=noon`.
- The sand, sky, hero and worm are imported from `dustwake/`, and that folder is not changed.
- No pad support yet, and not yet measured on a real phone.
