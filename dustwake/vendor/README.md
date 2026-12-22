# vendor/

Everything the game loads at runtime lives in this folder. Nothing comes from a CDN.

## three.js r187 (`three@0.187.0`, MIT): `three/`

Plain ESM files from `npm pack three@0.187.0`, copied unchanged and kept at
their upstream paths so their relative imports resolve as shipped:

| file | what |
| --- | --- |
| `three/build/three.module.js` | the WebGL renderer build |
| `three/build/three.core.js` | core classes, imported by the file above |
| `three/examples/jsm/loaders/GLTFLoader.js` | loads the `.glb` models |
| `three/examples/jsm/utils/BufferGeometryUtils.js` | imported by the loader |
| `three/examples/jsm/utils/SkeletonUtils.js` | imported by the loader |
| `three/LICENSE` | three.js MIT licence |

The loader and its utils import the bare name `three`; the import map in
`index.html` points that at `three/build/three.module.js`.
