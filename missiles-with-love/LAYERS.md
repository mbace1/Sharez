# Weather layers

There is one map (`js/map.js`, `js/flysim.js`). A layer is one entry in `js/layers.js`,
laid over it. It changes three things and nothing else:

| part | read by | what it holds |
|---|---|---|
| `rules` | `flysim.js` | wind, how fast fuel burns, what a tree costs, how much a home warms you |
| `look` | `world.js` | sky bands, haze, light, every ground and tree colour, what falls (`rain`, `snow`) |
| `home`, `homes`, `fisher` | `props.js`, the HUD | what stands at a home, and which fisherman |

| | summer | rain | snow |
|---|---|---|---|
| homes | red saunas | lake cottages, an umbrella | log cabins, a snowman |
| fisherman | in a boat | in a boat | on the ice, tent and snowmobile |
| camps, depots | olive | olive, wet light | white canvas, snowed over |
| flying | plain | gusts push you | fuel burns 18% faster, homes warm you more |
| sky | a sun that does not set | lightning | moon, stars, northern lights |

## Adding one

1. Copy an entry in `LAYERS`, give it an id and put the id in `ORDER`. The button, the best
   score and the little map follow by themselves.
2. A new kind of home is a function in `HOMES` (`props.js`), named in `homes`.
3. Give it one line in `js/radio.js` where rain and snow have theirs.
4. `node missiles-with-love/test/fly.mjs` flies it with every pilot.

## Could come next (not built)

- **Spring**: ice breaking up, floods over the roads, swans in the way.
- **Fog**: no lights to steer by until you are close; the radio gives you bearings.
- **Midsummer**: bonfires on every shore, boats everywhere, everybody waving.
