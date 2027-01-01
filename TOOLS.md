# Outside 3D tools: what was tested, and who can use it

Twenty open-source 3D projects the owner asked about (2026-12-29: *"Check if these
can be helpful for any project, distribute"*). **Tested** means run in a cloud session
on our own files, not read about. The same list for the Suds Jack games is `TOOLS.md`
in that repository.

## Use now

| Tool | What it gives | Who |
|---|---|---|
| **Mesh2Motion** (Mesh2Motion/mesh2motion-app; code MIT, models and moves CC0) | 249 ready human clips and rigged animals, each a small `.glb` in `static/assets/` | Dustwake, Sange, Tooberz, HOPE |
| **Blender Skills** (EL4CTEO/blender-skills, MIT) | 28 how-tos and 45 tools for Blender without a window; the mesh check is the useful one | anything that ships a `.glb` |

**Mesh2Motion, tested:** eighteen clips on five animals and two people, all played in
three.js r180 with no missing bones. The files are meshopt-packed, so the loader needs
`setMeshoptDecoder`. The human skeleton has Unreal's bone names (`pelvis`, `spine_01`,
`upperarm_l`), 65 bones and a root. Not yet done: moving a clip onto one of our bodies.
- **Tooberz**: `drunk-walk`, `punch-jab`, `melee-hook`, `kick-roundhouse`,
  `kick-breach`, `attack-ground-pound`, `throw-ball`, `insult`, four dances, `victory`.
- **Sange**: `sword-regular-combo`, `sword-block`, `sword-dash-rm`, `polearm-idle`,
  `spear-thrust`, `bow-pull` / `bow-release`, `zombie-rise` and `zombie-walk-2` for the
  dead, `death-c`, `death-d`. CMU and motion.py stay the base; these are for gaps.
- **Dustwake**: `rifle-run`, `rifle-walk`, `pistol-reload-2`, `grenade-throw` for TNT,
  `rope-swing` and `rope-pull` for the skyhook, `crouch-walk`, `walk-injured`, a
  `horse`, a `snake` that sidewinds. `models/src/motion/take.mjs` already reads two
  libraries by a table of bone names (`cmu:`, `ual:`); this would be a third table.
- **HOPE**: `sitting-idle`, `sitting-talking`, `guitar-playing`, `clapping`, `greeting`.

**Blender Skills, tested** with the `bpy` module (no Blender window). `qa_check` on
Sange's `ronin.glb` (40,090 triangles) named 77 overlapping triangle pairs that can
flicker, 31 hidden back-to-back pairs that can be deleted, and six loose parts. Loose
parts can be right on a layered costume: look before fixing. In Claude Code:
`/plugin marketplace add EL4CTEO/blender-skills`.

## For one job

| Tool | Verdict |
|---|---|
| **Three Geospatial** (takram, MIT) | A real sky: right colours at every sun height, haze that eats distance. **Tested** without React: works in plain modules, 0.67 MB zipped with three.js. A frame cost twice a plain one in software. It thinks in whole-Earth coordinates, wants its own effect chain, and its first set-up is heavy (93 s with no graphics card). On three r188 it warns that `LightProbe` is gone. **Dustwake**: a reference for dawn and dusk colours before it is a dependency. |
| **MeshLab** (GPL-3, a tool, so nothing we ship is affected) | **Tested** as `pymeshlab`: `dustwake/models/stone.glb` from 44,104 to 15,436 triangles in 0.4 s. It lost the split into parts and could not open an Eeri model with packed textures. Fine for a raw scan; use Blender for our own models. |
| **Spark** (MIT) | Draws scanned real places inside three.js, needs r180 or newer. **Tested**: 60,000 points with a box standing correctly in front of them. About 1.4 MB zipped with three.js. Only worth it for a game set in a place somebody has filmed. |
| **Blender MCP** (GPL-3) | Lets Claude work in a Blender that is open on **your own computer**. It runs whatever code it is sent, so save first. Not testable here. |
| **Poly Haven add-on** (GPL-3, the assets CC0) | The assets are already allowed. The add-on is for working by hand in Blender; its download host is closed to cloud sessions. |
| **TripoSG** (MIT) | One picture to a 3D shape, no textures. Needs an 8 GB NVIDIA card. The one to try first on a home PC. |
| **TRELLIS.2** (MIT) | The better picture-to-model tool, with materials, but needs a 24 GB NVIDIA card. |
| **Kimodo** (code Apache-2.0, NVIDIA model licence) | Moves from a written line. About 17 GB of graphics memory. Mesh2Motion covers most of what we need today. |

## Skip

- **HunyuanWorld**: its licence says it does not apply in the European Union.
- **VGGT**: many photos to a point cloud; the version allowed for commercial use is a
  separate download.
- **Infinigen**: whole generated landscapes, far too heavy for a browser game.
- **Blosm**: real cities from OpenStreetMap into Blender. No game on this disk has one.
- **MoonRay** (film rendering), **Filament** (native apps), **Babylon.js** (we have
  three.js), **Dream Textures** (AI pictures inside Blender).
- **Open 3D Skills** (Moh4696): how-tos for animated web pages, not games. Worth a look
  for a sales page.
- **Depth Anything 3**: depth from one picture. Very good, but it is painted games that
  need it, and those are on the Suds Jack side.
