# Lipquids: the run along the bar

**The question, every second: which lane and which height gets the fruit I still
need?** Three lanes; under the liquid, on it, on top of a bottle, or in the air.

**What pays.** Three in the glass is a drink. Three alike or one of each is a
power and raises the multiplier; anything else is a shot, worth little. Good
riding without mixing pays much less, and doing nothing is over in seconds.
`node test/run.mjs --bots` prints what each habit is worth.

**The line (v10).** The second question: come down for the fruit, or stay up for
one more? Tricks without touching the liquid are worth their points times how
many there were (`link`, `bank`, `spill` in `run.js`). A line of five gives the
fruit you need, so tricks feed the glass. A rail or a bottle counts once a line:
counted every time, hopping on and off one rail paid ten times everything else.

**Places (v10).** Five, 25 seconds each, each about one height: `PLACES` has the
list, phrases tagged `in:` belong to one. The rules put a `gate` thing in the
course; the picture changes behind it as it comes, the light as you pass it.

**The bouncer is the only health there is.** Three steps behind you at the most.
A knock is a step, a bump is half, and he gains slowly all the time, faster as
the night goes on. Drinks, and in a small way everything you pick up, push him
back.

**The colour law.** What you want glows, is round and bobs. What hurts is brown
or red with a hard edge, and says what to do about it: a skull (jump it), an
arrow down (dive), a cross face (not this end). Blue chevrons are a way up.
Nothing that is only for show may cover the road ahead.

## Files

| file | is |
|---|---|
| `js/run.js` | the rules and the course. No DOM, no clock; `step(R, dt, input)` |
| `js/main.js` | the loop, keys, thumb, pad, the glass on screen, the pages |
| `js/course.js` | bottles, ramps, towels, fruit and the bouncer |
| `js/places.js` | what each place is furnished with, and the gate between them |
| `js/cast.js` | the rider and his tricks, bubbles, grime, broken glass, what flies when they burst |
| `js/world.js` | river, bar, sky, camera, bloom |
| `js/sound.js` | music and effects, all synthesised |
| `js/space.js` | where things are, and the palettes; the Xmas level shares it |
| `test/run.mjs` | the rules, a way through every phrase, and bots with habits |
| `test/touch.cjs` | real swipes on a phone screen |

**A new stretch of course** is one line in `PHRASES`. The test finds a clean way
through it, or fails.

`main.js` hands `world`, `cast`, `course` and `sound` one object `S` a frame and
they never change it. Distances in `run.js` are in the world's own units.
