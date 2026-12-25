# Deadeye ride (a pitch, not a program)

A rough 80-second ride made to pitch the next Deadeye Express. It has no
`sharez.json`, so the launcher does not list it. The game on the disk is
`deadeye-express/`.

You run along the roofs of a train. On a phone the gun fires by itself and one
thumb does the rest: drag to move, flick aside to roll, up to jump, down to
slide. A controller or a mouse aims and fires by hand. Dodge a red bullet late
and Deadeye opens; dodge a gold one late and it goes back.

- `index.html` rides it. `?place=start|posse|tunnel|jack` picks the scene, `?quality=low` helps a slow machine, `?bot` lets it play itself, `?hold` stops the clock for tests.
- `js/script.js` is the whole ride as a list of times. Retime it there.
- `js/game.js` holds the rules, and `TUNE` at its top every number about feel.
- `js/hands.js` thumb, pad, keys and mouse. `js/hud.js` what is written on the glass.
- `js/props.js` trunks, beams, mail cranes, the tunnel and Iron Jack. `js/parts.js` men, horses and cars. `js/stage.js` the looks.
- `js/bot.js` plays the ride, for testing it.
- The sand, sky and hero are imported from `dustwake/`, and that folder is not changed.
- Not yet measured on a real phone.
