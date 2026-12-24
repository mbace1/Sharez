// cutaway.js — from above, a roof, a bone or a crane must not hide him. Whatever stands
// between the lens and the man is cut open in a round window with a ragged, dithered
// edge. It still throws its shadow, so a roof that is cut is still plainly a roof.
// He himself is lit along his edges up there, on rock and at night: he is forty pixels
// tall and wears brown. On bright sand he is a dark figure with a long shadow, and stays one.
import * as THREE from 'three';

const uCut = { value: new THREE.Vector4(0, 0, -10, 0) }, uCutR = { value: 2 }, uEdge = { value: new THREE.Color(0.18, 0.15, 0.11) }, uLift = { value: 0 };      // him, as the lens sees him, and how open the window is
const seen = new WeakSet();

/** let a material be cut. Must come before it is first drawn, or it is made again */
function open(mat) {
  if (seen.has(mat) || !mat.isMeshStandardMaterial) return; seen.add(mat); const was = mat.onBeforeCompile, key = mat.customProgramCacheKey;
  mat.onBeforeCompile = function (sh, r) {
    if (was) was.call(this, sh, r); sh.uniforms.uCut = uCut; sh.uniforms.uCutR = uCutR;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 uCut; uniform float uCutR;').replace('#include <clipping_planes_fragment>', /* glsl */`#include <clipping_planes_fragment>
      if (uCut.w > 0.01) { vec3 q = -vViewPosition; float L = length(uCut.xyz), a = dot(q, uCut.xyz) / L;
        if (a < L - 1.1) { float r = length(q - uCut.xyz * (a / L)) / (uCutR * uCut.w); vec2 c = floor(mod(gl_FragCoord.xy, 4.0)); float b = fract(dot(c, vec2(0.25, 0.5625)) + 0.5 * mod(c.x + c.y, 2.0));
          if (r < 0.72 + 0.28 * b) discard; } }`);
  };
  mat.customProgramCacheKey = function () { return `${key ? key.call(this) : ''}|cut`; }; mat.needsUpdate = true;
}

/** the man: a little light of his own, and a bright edge. Only from above */
function lit(mat) {
  if (seen.has(mat) || !mat.isMeshStandardMaterial) return; seen.add(mat); const was = mat.onBeforeCompile, key = mat.customProgramCacheKey;
  mat.onBeforeCompile = function (sh, r) {
    if (was) was.call(this, sh, r); sh.uniforms.uCut = uCut; sh.uniforms.uEdge = uEdge; sh.uniforms.uLift = uLift;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 uCut; uniform vec3 uEdge; uniform float uLift;').replace('#include <opaque_fragment>', /* glsl */`{ float e = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), dim = 1.0 - smoothstep(0.0, 0.16, dot(outgoingLight, vec3(0.33))); outgoingLight = outgoingLight * (1.0 + (0.12 + 0.5 * dim) * uLift) + uEdge * (0.04 + 1.4 * e * e) * (1.0 + 1.3 * dim) * uLift; }
      #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = function () { return `${key ? key.call(this) : ''}|edge`; }; mat.needsUpdate = true;
}

/** everything that stands about in rows: buildings, bones, poles, cactus, wrecks */
export function cuttable(scene) { scene.traverse((o) => { if (o.isInstancedMesh || o.isSkinnedMesh) for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (o.isSkinnedMesh) lit(m); else if (m.userData.dressed) open(m); }); }

const v = new THREE.Vector3(); let wait = 0;
/** each picture: where he is, how far the window is open, 0..1, and whether he needs the light */
export function cut(scene, camera, at, k, light = 1, r = 2) { uLift.value += (k * light - uLift.value) * 0.08; if (k > 0.01 && --wait < 0) { wait = 45; cuttable(scene); } uCut.value.w = k; if (k > 0.01) { v.copy(at).applyMatrix4(camera.matrixWorldInverse); uCut.value.set(v.x, v.y, v.z, k); uCutR.value = r; } }
