// worm.js: Dustwake's sand worm, sent over the top of the train in one long arc.
import * as THREE from 'three';
import { mergeGeometries } from '../../dustwake/vendor/three/examples/jsm/utils/BufferGeometryUtils.js';
import { dress } from '../../dustwake/js/materials.js';
import { CAT, inkMat } from './stage.js';
const LEN = 24.4, uArc = { value: new THREE.Vector4(0, 12, 1, 0) };
const PARS = 'uniform vec4 uArc;', NRM = /* glsl */`float th = uArc.x + position.y * uArc.z / uArc.y; vec2 aT = vec2(sin(th), cos(th)), aN = vec2(-cos(th), sin(th)); objectNormal = vec3(aT * normal.y + aN * normal.x, normal.z);`,
  POS = /* glsl */`{ float th = uArc.x + position.y * uArc.z / uArc.y; vec2 aN = vec2(-cos(th), sin(th)); float sw = 1.0 + 0.05 * sin(position.y * 1.6 + uArc.w * 7.0); transformed = vec3(aN * (uArc.y + position.x * uArc.z * sw), position.z * uArc.z * sw); }`;
const bend = (m) => { const was = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { was && was.call(m, s, r); s.uniforms.uArc = uArc; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + PARS).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + NRM).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + POS); }; return m; };
export function createWorm(stage, files) {
  const paint = (g, m) => { g = g.clone(); const c = m.color, vc = g.attributes.color, n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r * (vc ? vc.getX(i) : 1); a[i * 3 + 1] = c.g * (vc ? vc.getY(i) : 1); a[i * 3 + 2] = c.b * (vc ? vc.getZ(i) : 1); } for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g.index ? g.toNonIndexed() : g; };
  const part = (n) => files.get('dredger', n), geo = mergeGeometries(['hide', 'plates', 'setae'].map((n) => paint(part(n).geometry, part(n).material)));
  const std = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.66 }), real = bend(dress(std(), { kind: 'hide', foot: 0, dust: 0.3, key: 'deworm' })); real.customProgramCacheKey = () => 'dewormbend';
  const body = new THREE.Mesh(geo, real), root = new THREE.Group(); body.frustumCulled = false; body.castShadow = body.receiveShadow = true;
  const dep = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); dep.onBeforeCompile = (s) => { s.uniforms.uArc = uArc; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + PARS).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + POS); }; body.customDepthMaterial = dep;
  const ink = inkMat(CAT.worm).clone(), base = inkMat(CAT.worm).onBeforeCompile; ink.onBeforeCompile = base; bend(ink); ink.customProgramCacheKey = () => 'inkworm'; const toy = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.3, clearcoat: 1 }); bend(toy); toy.customProgramCacheKey = () => 'toyworm';
  const head = new THREE.Group(), hm = dress(std(), { kind: 'chitin', foot: 0, dust: 0.2, key: 'dewormhead' }), jaws = []; head.add(new THREE.Mesh(mergeGeometries(['collar', 'tusks', 'teeth'].map((n) => paint(part(n).geometry, part(n).material))), hm));
  [90, 210, 330].forEach((a, i) => { const j = new THREE.Group(), src = part('jaw_' + i), r = a * Math.PI / 180, m = new THREE.Mesh(mergeGeometries(['jaw_', 'fangs_'].map((n) => paint(part(n + i).geometry, part(n + i).material))), hm); j.position.copy(src.position); j.add(m); j.userData.axis = new THREE.Vector3(-Math.sin(r), 0, -Math.cos(r)); head.add(j); jaws.push(j); }); head.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
  root.add(body, head); root.visible = false; stage.scene.add(root); stage.own(root, CAT.worm); const m4 = new THREE.Matrix4(), T = new THREE.Vector3(), N = new THREE.Vector3(), B = new THREE.Vector3(0, 0, 1);
  return { root, on: false, th: 0,
    /** th: how far round its circle the head is, 0 where it comes up, pi where it goes in */
    set(th, { R = 12, size = 1.5, open = 1, t = 0, dir = 1 } = {}) {
      this.th = th; uArc.value.set(th, R, size, t); const k = stage.kind; body.material = k === 'real' ? real : k === 'ink' ? ink : toy; root.scale.set(dir, 1, 1); T.set(Math.sin(th), Math.cos(th), 0); N.set(-Math.cos(th), Math.sin(th), 0); head.matrixAutoUpdate = true; head.quaternion.setFromRotationMatrix(m4.makeBasis(N, T, B.set(0, 0, -1))); head.position.copy(N).multiplyScalar(R); head.scale.setScalar(size); for (const j of jaws) j.quaternion.setFromAxisAngle(j.userData.axis, 0.10 + 0.85 * open);
    }, get lenAngle() { return (s, R) => LEN * s / R; } };
}
