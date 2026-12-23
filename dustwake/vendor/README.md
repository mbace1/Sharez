# vendor/

Everything the game loads at runtime lives in this folder. Nothing comes from a CDN.

## three.js r187 (`three@0.187.0`, MIT): `three/`

From `npm pack three@0.187.0`, at its upstream paths so relative imports resolve. The two
build files are the package's own `build/three.core.js` and `build/three.module.js`
minified with esbuild (names only; nothing changed or left out). The rest is unchanged.

| file | what |
| --- | --- |
| `three/build/three.module.min.js`, `three.core.min.js` | the renderer and the core |
| `three/examples/jsm/loaders/GLTFLoader.js` | loads the `.glb` models |
| `three/examples/jsm/utils/BufferGeometryUtils.js`, `SkeletonUtils.js` | imported by the loader, and used to merge and copy models |
| `three/examples/jsm/lights/SunLight.js`, `SunLightShadow.js` | sun shadows in two steps of distance |
| `three/LICENSE` | three.js MIT licence |

The bare name `three` is pointed at `three/build/three.module.min.js` by the import map in `index.html`.

## Rapier 0.21.0 (`@dimforge/rapier3d-compat`, Apache-2.0): `rapier/`

| file | what |
| --- | --- |
| `rapier/rapier.mjs` | the physics, with its WebAssembly inside the file |
| `rapier/LICENSE` | Apache 2.0 |

To update either: `npm pack` the new version, copy the same files, run `node dustwake/test/run.cjs`.
