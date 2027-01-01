// POW (v49). A hit has to be seen in the picture it happens in: a drawn star, on for a sixth of a second, as big as the
// hit was. White in the middle, a colour round it for what did it, dark at the edge. All of them are one draw.
import * as THREE from '../vendor/three.module.min.js';
const N = 8, LIFE = .2, V = new THREE.Vector3(), Q = new THREE.Quaternion(), R = new THREE.Quaternion(), S = new THREE.Vector3(), M = new THREE.Matrix4(), Z = new THREE.Vector3(0, 0, 1), C = new THREE.Color();
export const POWS = { paddle: ['#ff9d2e', 1], noodle: ['#ff6fc4', .85], pebble: ['#ffe14d', .7], dunk: ['#ff4d6d', 1.25], toss: ['#ffb02e', 1.05], bump: ['#ffe14d', .7], thunk: ['#ff7a3c', .75], mama: ['#ffd21f', 2.6], anvil: ['#8fa6c8', 2.1], beach: ['#ff5d8f', 1.2] };
function star(points, out, inn, z, grey, P, K) { const at = i => { const a = i * Math.PI / points, r = (i % 2 ? inn : out) * (i % 2 ? 1 : 1 - .2 * ((i / 2 * 7) % 3) / 2); return [Math.cos(a) * r, Math.sin(a) * r]; }; for (let i = 0; i < points * 2; i++) { const a = at(i), b = at((i + 1) % (points * 2)); P.push(0, 0, z, a[0], a[1], z, b[0], b[1], z); for (let k = 0; k < 3; k++) K.push(grey); } }
export class Pow {
  constructor(scene) {
    const P = [], K = []; star(9, 1.16, .66, 0, 0, P, K); star(9, 1, .53, .01, 1, P, K); star(9, .6, .3, .02, 2, P, K);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('part', new THREE.Float32BufferAttribute(K, 1)); g.setAttribute('color', new THREE.Float32BufferAttribute(K.flatMap(k => k === 0 ? [0, 0, 0] : [1, 1, 1]), 3));
    const m = new THREE.MeshBasicMaterial({ vertexColors: true, depthTest: false, depthWrite: false, transparent: true, fog: false, toneMapped: false });
    // the middle stays white whatever the star's own colour is
    m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float part;').replace('#include <color_vertex>', '#include <color_vertex>\n if (part > 1.5) vColor.rgb = vec3(1.0); else if (part < .5) vColor.rgb = vec3(.07, .05, .12);'); };
    this.mesh = new THREE.InstancedMesh(g, m, N); this.mesh.frustumCulled = false; this.mesh.renderOrder = 9; this.mesh.count = 0; for (let i = 0; i < N; i++) this.mesh.setColorAt(i, C.set('#fff')); scene.add(this.mesh); this.list = [];
  }
  at(kind, x, y, z, k = 1) { const P = POWS[kind]; if (!P) return; if (this.list.length >= N) this.list.shift(); this.list.push({ x, y, z, col: P[0], r: P[1] * k, t: 0, a: (x * 7 + z * 3) % 6.28 }); }
  update(camera, dt) {
    this.list = this.list.filter(p => (p.t += dt) < LIFE); this.mesh.count = this.list.length; if (!this.list.length) return;
    this.list.forEach((p, i) => { const f = p.t / LIFE, k = f < .25 ? .55 + 2.2 * f : f < .6 ? 1.1 - .2 * (f - .25) : 1.03 * (1 - (f - .6) / .4) + .01; V.set(p.x, p.y, p.z); const d = V.distanceTo(camera.position); Q.copy(camera.quaternion).multiply(R.setFromAxisAngle(Z, p.a + f * .5)); V.lerp(camera.position, Math.min(.12, .8 / d)); this.mesh.setMatrixAt(i, M.compose(V, Q, S.setScalar(.58 * p.r * k * Math.min(1, d / 5)))); this.mesh.setColorAt(i, C.set(p.col)); });
    this.mesh.instanceMatrix.needsUpdate = this.mesh.instanceColor.needsUpdate = true;
  }
  dispose() { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.mesh.dispose(); }
}
