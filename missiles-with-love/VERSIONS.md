# Missiles with Love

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
