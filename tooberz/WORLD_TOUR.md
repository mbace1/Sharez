# WORLD TOUR: where Tooberz goes next

A plan, not a promise. Nothing here is built unless it says so.

**Built in v24:** all six places as rivers you can race (2 to 4 and 6 to 8 below), each with its own drawing, tune and one big moving thing, rope swings, people with a temper, and the WORLD TOUR race type: the stops in order, points carried.

**Built in v25:** Vang Vieng (5 below) and with it the party kit: springboards, swinging decks and swing doors. A party pool on each of the other six, four toys of the tour's own, and eight racers with two new people.

Owner, 2026-12-24: *"More items and weapons? More environments or cooler things in the background? Maybe a dinosaur level where dinos walk though water and sweep down from the sky ... Maybe other rafters that are friendly or get annoyed. Maybe more racers. Maybe wider areas with parties and rope swings. Maybe a huge waterfall, or even famous water falls. Maybe a Nile level with Egyptian themes, pyramids and walking Sphinx. Maybe a world tour map of levels. Maybe 50cc. 100cc, 150cc type modes. Maybe last one standing where last one drops."*

Earlier, and still true: close and fast is the base feel. Fights first, then rivers. A feel, never a copy of another game's level, names or items.

## The order

Owner, 2026-12-24: *"Yes, Finland first, and call it Kalja Kellunta, then dinos, then Egypt, then west coast, and so on"*.

1. LAST ONE AFLOAT and THREE SPEEDS. **Built in v23**, on all three rivers.
   - Last one afloat: at every marker the last rider is out, until one is left. People who are out need something to do at once: throw things from the bank.
   - Speeds: LAZY RIVER, WHITEWATER (today's), FLASH FLOOD. The current changes, not the fight timings. Physics must stay under 25 m/s; the canyon already touches 24.
   - Measured with six CPUs. Winner's time, lazy / white / flood: canyon 117 / 92 / 68 s, Original River 125 / 106 / 80, Dam Break 66 / 56 / 46. Last one afloat in the canyon: 94 s, first one out at 31 s, 3 of 18 swims a race come from the bank, and three times in four the one who goes out was already last five seconds earlier.
   - Still a guess until people play it: whether being out is fun for a whole minute.
2. KALJA KELLUNTA: Finland, on the Vantaa river. That is its name in the game too. Owner, 2026-12-24: *"Finland Level is Vantaa river "Kalja Kellunta" with sauna boats and traditional Finnish things. Maybe a rally car jumping over the river. Maybe clash of clans and angry birds clones fighting on the sidelines"*. The home stop, and the place where the living river is built, because the real thing IS a crowd of strangers on silly rafts.
   - Light: midsummer, the sun low and gold all the way, never quite dark.
   - On the water: sauna boats. Drive through the steam and you cannot see; bump one and somebody throws a bucket. Paddling pools, sofas on pallets, a raft with a grill.
   - The big moving thing: a rally car that jumps the river over your heads. You hear it first, then see the lights in the trees.
   - On the banks: birch and spruce, red cottages, a dance pavilion, a midsummer bonfire, a sausage kiosk, a moose in the shallows, somebody running from the sauna to the river.
   - The sideline battle: a joke about two famous Finnish phone games, in OUR OWN drawing: a sauna village (elves with felt hats over their eyes, a stove that walks, a ladle catapult) against deadpan long-necked water birds, with a crane as referee. No bird, character, name or logo that belongs to anybody. The first drawings, round birds and helmeted villagers with a fort, read too much like the two games and were thrown out. Now and then a shot misses and lands in the river.
   - Toys: a birch whisk (vihta) that slaps, a bucket of cold water, a grilled sausage. The cans stay Fizzy Grande.
   - THE LIVING RIVER, a kit every place uses, built here first: other people on the water (happy ones wave and tow you, bumped ones get annoyed and hit back), wide party pools with rope swings, one big moving thing in the background of each place.
3. DINOSAUR VALLEY. Long-necks wade across, and you steer between the legs. Flying ones swoop, grab a rider and drop them further on. A tail that sweeps the river, always with a warning first.
4. EGYPT: THE NILE. Pyramids, reeds, market boats, a tomb tunnel in the dark, a Sphinx that gets up and walks along the bank.
5. VANG VIENG, LAOS. Owner, 2026-12-25: *"Let's add another level, Laos. vang vien tubing. With jungle and bamboo jumping and swinging platforms. Tons of small bars near the river. Ending up in asian wild west with mud streets an saloon doors like real Vang Vien"*.
   - Light: morning mist, a blazing noon among the bars, green dusk under the trees, a cloudburst, then a red evening and lamps.
   - The thing to play with: bamboo. Springboards throw you to the next one or up on a platform that swings out over everybody's heads.
   - The big moving things: the platforms, two buffalo wading up the high street, and saloon doors that swing back at whoever is behind you.
   - It is a place we like, not a joke about one: the people at the bars are from everywhere, the hosts run the show, the cans are Fizzy Grande, and no sign is a real bar's.
6. WEST COAST. Owner, same day: the third town look (small wooden town after the storm) *"could be last part of American West coast level with Redwoods, Golden Gate, etc"*. Redwoods with a trunk you ride through, out under the great red bridge in the fog, and the small town as the last stretch.
7. FLOODED TOWN. Owner, 2026-12-24: *"Sunny turning into neon"*. A sunny seaside high street; the storm comes in half way; the finish is neon in the rain.
8. THE BIG FALLS. One giant waterfall as the finale of the tour, a long fall you can fight in.
9. WORLD TOUR MAP, when there are four places to put on it. Before that it is a menu in front of two rivers.

## Rules for a place

- One thing nobody has seen in the others, that you play with and do not only look at.
- One big moving thing in the background, and light that changes along the run.
- Warnings before anything big hits you.
- Two or three toys of its own.

## Toys to try, each with one job

- LASSO DUCK RING: throw it over a leader and get towed.
- BUILT in v25: the umbrella (a shield, no sail), the fizz rocket, the sticky bun and the birch whisk. See FIGHTS.md, "The tour's own toys".
- BANANA RAFT: a decoy tube that tips whoever climbs aboard.
- BEES: a jar that follows the most crowded spot on the river.

## More racers

Eight, since v25, on the tour rivers (`seatsOn` in `sim.js`); six on the finished ones, whose races are pinned (`test/eight.mjs`). Measured with bots before the pools went in, six against eight: the winner is as fast (96 and 93 s on Whitewater), first to last is 40 m and 43 m, everybody always gets home, there is about one more neighbour around the middle racer all the way down, a third more trips in the bubble and a tenth more swims. Seven and eight start beside the back row, not ahead of anybody. A phone starts with six because nobody has timed eight on a real one.
