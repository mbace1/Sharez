# Missiles with Love

## v2 — 2026-12-30

You are the missile. Launch, lose contact over Lake Ladoga, and then nobody is flying you
but you: a third-person flight (or from the nose, with VIEW) over the whole of Finland,
with flowers for everybody. The first game is still here, behind *Defend Finland instead*.

- **The country is the same real map**, about six kilometres from end to end, standing up:
  forests, birches, fells, villages, a main road with traffic, moose, three ships.
- **24 places in four kinds.** Homes heat your fuel. Ammo depots go up as flowers and throw
  you forward. NATO camps pay double if you come in under the radar. Fishermen think you
  are a pike.
- **Weather is a layer** over that map: summer night, rain (gusts, autumn birches, lake
  cottages, lightning), snow (frozen lakes, log cabins, ice fishermen, northern lights).
  `LAYERS.md` is how they work and what could come next.
- **The radio is a small play.** Control is professional and has no idea. Finland calls,
  politely, and gets no answer. After a while control only apologises.
- **Finland's voice** is Suopuhe's Finnish voice *mv* (University of Helsinki and University
  of Joensuu; Nicholas Volk, Martti Vainio; LGPL) reading English spelled the Finnish way.
  Control is RHVoice's *Aleksandr*, as before. The recordings are in `audio/radio/`.
- three.js r167 (MIT) is in `vendor/`.
- `node missiles-with-love/test/fly.mjs` flies whole flights with seven pilots in each
  weather, and holds the radio to its script.

## v1 — 2026-12-29

First build. Missiles leave Russia for Europe, stop answering over Lake Ladoga, and
launch control rings Finland. Tap to send hearts. A week of new kinds (loopers, blue
ones that go home, ones that lose a part, quick ones, a big one), then it goes on until
Finland is out of saunas.

- **It is a satire.** Nobody is hurt: a sauna that is hit leaves its owner in the lake.
- **The voice** is synthesised: RHVoice's Russian voice *Aleksandr* (Artem Plaksin,
  Sergey Parshakov, Beka Gozalishvili, Aleksander Karlov; CC BY-SA 4.0) reading English,
  then put through a radio. The recordings in `audio/` are shared under the same licence.
- **The map** is real: coastlines from Natural Earth (public domain) by way of
  world-atlas; lakes from geo-maps (Simone Primarosa, MIT), © OpenStreetMap contributors,
  ODbL. Simplified in `js/map.js`.
- **The lettering** is Russo One by Jovanny Lemonad (SIL OFL 1.1, `font/OFL.txt`).
- The tune and every other sound are made in `js/sound.js`.

Covering one spot by the lake used to beat aiming, in testing. So a missile sparks for a
second and a half before a heart can reach it, and a heart that finds nobody is slow to
come back. `node missiles-with-love/test/core.mjs` plays whole games to keep it that way.
