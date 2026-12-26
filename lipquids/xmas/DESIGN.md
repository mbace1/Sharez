# LIPQUIDS: PIKKUJOULUT — the Ari & Markus Xmas level

*(Owner, 23 Dec 2026: "a level version of Lipquids where there is Ari and
Markus in the game as main characters. Some Aritunes logos and logo colors in
the level. Xmas theme. More and more drinks the further you go. Also mood gets a bit
blurrier and character faces a bit sick and delirious. 2-3min level celebrating
friends and partying.")*

**One picture.** Christmas night on the giant bar. Two friends, Ari and Markus, ride one
sledge made of soap down the river, one steering, one behind with the mugs. Fairy lights,
snow, candles, glögi pots the size of houses, the blue AriTunes note in neon. The further
they get, the more drinks come at them, the softer and swimmier the picture, and the
greener their faces. It is warm and silly, never mean: they are having the best night of
the year and nobody loses. It ends in fireworks, arms round each other.

It is one fixed level of about 2:35, not an endless run. There are no lives: hit something
and you spill drinks and lose the chain, and your friend hauls you back on.

| round | name | drinks come as | woozy |
|---|---|---|---|
| 1 | HAPPY HOUR | glögi mugs, a few | 0 |
| 2 | BEER O'CLOCK | glögi, pints | .15 |
| 3 | BUBBLY | + champagne coupes | .35 |
| 4 | SHOTS? | + shots, in rows | .55 |
| 5 | WHOSE IDEA WAS THIS | everything, + cocktails, everywhere | .8 |
| 6 | LAST ORDER | only drinks, no hazards, fireworks | 1 |

Rounds 1 to 5: about 22 s of river (16 to 19 of drinks, then the wall comes), the wall of foam throws them over the bar (3.4 s),
they land, and a TOAST (3.4 s): the camera swings round IN FRONT of them, glasses clink,
"KIPPIS!", the round's name. This is where you see the faces. Round 6 runs 15 s and throws
them into the END: a front view, arms round each other, fireworks, then the card.

**Colour law** (Lipquids'): what you want is cold or bright and glows. What hurts is brown,
burnt, angular, and never glows. **AriTunes blue is #0047FF**, always that blue, with white.
It is the level's accent: neon, scarves, baubles, half the fairy lights. Xmas red `#e2283f`,
pine `#0f5a3c`, candle gold `#ffc65a`, snow `#f4fbff`.

**AriTunes marks**: use the official shapes only, from `../../aritunes/assets/` (seen from this folder)
(`icon.svg` the pixel note, `logo_wordmark.svg`, `logo_text.svg`, `motif_pixel_eq_*`), traced
from the SVG paths into geometry or painted to a canvas from the path data. Blue on light,
white on blue or dark, or blue neon. Never stretched, never redrawn by eye, no second colour in it.
No claims and no other brands anywhere (no game characters, no real drink labels).

**The two friends** are CARTOONS in this game's own drawing (see Jack in `../js/cast.js`:
black ink line, toon shading, big head, small body), drawn with affection. We have no
photographs, so they are told apart by clothes and by the NAME ON THE BACK of the sweater,
which is what you see most of the time. Everything about how they look sits in ONE table,
`LOOK` at the top of `js/friends.js`, so it takes a minute to change.
- **ARI**, the composer: AriTunes-blue knitted sweater, white pixel note on the chest, ARI on
  the back in white, big white-and-blue headphones over a blue bobble hat, conducts with a candy cane.
- **MARKUS**, the salesman: red Xmas jumper with white snowflakes, MARKUS on the back, loose
  blue tie, Santa hat, always a mug in the hand, hands out business cards when he falls off.

**Faces, six stages** (by `S.woozy`): 0 bright grin → rosy cheeks, one brow up → big laugh, red
nose → eyes pointing two ways, tongue out → pale green, spiral eyes, wobbly mouth, sweat →
delirious bliss: swirling eyes, green cheeks, huge crooked smile, tiny stars and notes circling
the head. No vomiting, nobody unconscious, nobody suffering. A glass of water brings the colour back.

## Files

| file | is | owner |
|---|---|---|
| `../xmas.html`, `style.css`, `js/main.js` | the page, input, HUD, screens, joins the parts | seam |
| `js/rules.js` | the whole level, pure, no DOM, seeded | seam |
| `js/world.js` | river, bar, sky, snow, signs, camera, bloom, the WOOZY pass | world |
| `js/friends.js` | Ari and Markus on the sledge, their faces, `portrait()` | friends |
| `js/cast.js` | drinks, water, hazards, duck, wall of foam, wake, splashes, confetti | cast |
| `js/sound.js` | the party: music and effects, synthesised | sound |
| `../../js/space.js` | (lane, depth, up) to world. Shared with Lipquids: import it, never edit it | — |

`world.js`, `cast.js` and `sound.js` began as copies of Lipquids' own. Change them as much as
the level needs; `../js/*`, `../game.js` and everything else in Lipquids stay as they are.
three.js is `three` and `three/addons/` by the page's import map. Import everything else with
`?v=1`, the same everywhere, or the module is loaded twice.

## The state every part is handed each frame (never changed by them)

```js
S = {
  mode,        // 'title' | 'play' | 'toast' | 'end'   (title: the river runs, they ride, no hazards)
  t, dt,       // seconds. All motion comes from these, never from the wall clock: the film rig steps them
  wave,        // the round, 1..6            (called wave because the copied code reads that)
  k,           // 0..1 through this round
  progress,    // 0..1 through the whole level
  woozy,       // 0..1, already smoothed. 0 = sober. Drives blur, sway, faces, wobbly music
  drinks,      // how many they have had
  toast,       // 0..1 through a toast, -1 when there is none
  end,         // seconds since the end began, -1 before
  lead,        // 'ari' | 'markus': who sits in front and steers
  speed, travel, rows, things, mult, chain, suds, events, quality,     // as in ../DESIGN.md
  player,      // { lane, up, vz, onGround, floating, input (-1..1), invuln, boosting, flying }
}
things: { id, kind, lane, depth, up, phase, lit }
  drinks   'glogi' 'beer' 'bubbly' 'shot' 'cocktail'      (one at a time is lit: gold ring, the only one that builds the chain)
  'water'  a glass of cold water: sobers them for a few seconds. Must read as plain, clean, blue-white
  'boost'  the rubber duck, dressed as a reindeer
  hazards  'crawler' a burnt gingerbread man, cross, waddling (can be stomped)
           'spike'   a burnt joulutorttu: the Finnish star tart, a pinwheel standing on edge, spinning
           'dart'    a champagne cork, flying at head height
events: { type, lane, depth, up, kind, points, big, via }
  'start' 'jump' 'peakjump' 'land' 'collect' 'lit' 'miss' 'water' 'boost' 'stomp' 'near' 'hurt'
  'surge' (the wall is two seconds off) 'wave' (a new round begins, thrown into the air) 'full' 'wash'
  'toast' (a toast begins) 'clink' (glasses meet, 0.9 s in) 'end' (the last one) 'firework' (lane, depth, up)
```

Every part exports one maker: `createWorld({canvas, quality})`, `createFriends({scene, quality, camera})`,
`createCast({scene, quality})`, each with `update(S)` and `setQuality(q)`; the world also
`scene, camera, resize(w, h), punch(type), render()`. `createSound({ctx} = {})` has `update(S)`, `unlock()`,
`setMuted(b)`, `muted`, `duck(b)`, and must work on an `OfflineAudioContext` passed in (the film rig renders the
sound that way): use `ctx.currentTime`, never a timer. `friends.portrait(who, woozy, canvas, t)` paints a
head-and-shoulders face into a small 2D canvas for the HUD.

**Phones matter as much as desktops**, upright and sideways: at 390×844 the friends stay fully in the picture,
and the front view in a toast frames both faces. `quality: 'low'` must stay cheap. Reduced motion
(`matchMedia('(prefers-reduced-motion: reduce)')`): no sway and no double vision, a gentle blur only.
The middle of the picture, where you read what is coming, stays readable at woozy 1.

`node lipquids/xmas/test/look.cjs` takes pictures (see its header). `node lipquids/xmas/test/rules.mjs` is the gate for the rules.
