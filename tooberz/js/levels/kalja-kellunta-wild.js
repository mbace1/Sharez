// KALJA KELLUNTA, what grows, and two ways of drawing a great deal at once.
import * as THREE from '../../vendor/three.module.min.js';
import { Buf, limb, leafMat, U, UNI } from '../gorge.js?v=60';
const C = new THREE.Color(), V = new THREE.Vector3();

// ── trees of this country ──────────────────────────────────────────────────
export function birch(rnd, tall = 1, far = 0) {          // a white stem, thin dark twigs, and small light leaves hanging in curtains
  const b = new Buf(), white = new THREE.Color('#efeae0'), dark = new THREE.Color('#3b3633'), H = 6.6 * tall, lean = (rnd() - .5) * .5, at = f => [lean * f * f * 1.4, f * H, .12 * Math.sin(f * 4)];
  const N = far ? 4 : 9; for (let k = 0; k < N; k++) { const f = k / N, g = (k + 1) / N, r = .19 * (1 - f * .8), d = k < 1 && !far ? dark : white; limb(b, rnd, at(f), at(g), r, .19 * (1 - g * .8), d, far ? 4 : 6); if (!far && k > 0 && k < 7) { const p = at(f + .05), a = rnd() * 6; limb(b, rnd, [p[0] + Math.cos(a) * r * .35, p[1], p[2] + Math.sin(a) * r * .35], [p[0] + Math.cos(a) * r * .35, p[1] + .11, p[2] + Math.sin(a) * r * .35], r * .82, r * .8, dark, 5); } }
  const drop = (x, y, z, r, l) => { const n = 4, t = rnd() * 6, top = b.v(x, y + r * .55, z, l * 1.10, l * 1.10, l * .9), R0 = []; for (let i = 0; i < n; i++) { const a = t + i / n * 6.283; R0.push(b.v(x + Math.cos(a) * r * (.8 + rnd() * .45), y + (rnd() - .5) * r * .45, z + Math.sin(a) * r * (.8 + rnd() * .45), l * .92, l * .93, l * .8)); } const lo = b.v(x + (rnd() - .5) * .16, y - r * (1.5 + rnd() * 1.1), z + (rnd() - .5) * .16, l * .52, l * .56, l * .46); for (let i = 0; i < n; i++) { const j = (i + 1) % n; b.tri(top, R0[j], R0[i]); b.tri(lo, R0[i], R0[j]); } };
  for (let i = 0; i < 24; i += far ? 1.5 : 1) { const f = .36 + .64 * (i / 23), a = i * 2.4 + rnd() * .5, sp = (.35 + 1.45 * Math.sin(Math.min(1, (1.06 - f) * 1.75) * 1.57)) * (.55 + .5 * rnd()), p = at(Math.min(.98, f)), q = [p[0] + Math.cos(a) * sp, p[1] + .35 - sp * .10, p[2] + Math.sin(a) * sp];
    if (!far && i % 2 === 0) limb(b, rnd, [p[0], p[1] - .4, p[2]], q, .035, .012, dark, 3);
    for (let k = 0; k < (far ? 3 : 4); k++) { const g = 1.04 - k * (far ? .36 : .28) + rnd() * .1, c = a + (rnd() - .5) * 1.1; drop(p[0] + Math.cos(c) * sp * g, q[1] + (rnd() - .55) * .75, p[2] + Math.sin(c) * sp * g, (.17 + rnd() * .13) * (far ? 1.62 : 1.12), .58 + rnd() * .50); } }
  return b.geo();
}
export function reeds(rnd) {        // järviruoko: a stand of it, tall, bending one way, brown plumes on some
  const b = new Buf();
  for (let i = 0; i < 17; i++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * .85, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 1.25 + rnd() * .95, ln = .12 + rnd() * .3, w = .026 + rnd() * .012, t = rnd() * 3.14, cx = Math.cos(t) * w, cz = Math.sin(t) * w, l = .6 + rnd() * .5;
    const p0 = b.v(x - cx, -.4, z - cz, l * .5, l * .5, l * .4), p1 = b.v(x + cx, -.4, z + cz, l * .5, l * .5, l * .4), m0 = b.v(x - cx + ln * .35, h * .6, z - cz, l, l, l * .8), m1 = b.v(x + cx + ln * .35, h * .6, z + cz, l, l, l * .8), tp = b.v(x + ln, h, z, l * 1.2, l * 1.2, l * .9); b.tri(p0, p1, m0); b.tri(p1, m1, m0); b.tri(m0, m1, tp);
    if (i % 3 === 0) { const c = [.95, .62, .42]; const k = b.v(x + ln, h - .1, z, ...c), q = [b.v(x + ln - .05, h + .12, z, ...c), b.v(x + ln + .06, h + .14, z + .04, ...c), b.v(x + ln + .10, h + .42, z, ...c)]; b.tri(k, q[1], q[0]); b.tri(q[0], q[1], q[2]); }
    else { const s = rnd() < .5 ? 1 : -1, y = h * (.35 + rnd() * .3), q = [b.v(x + ln * .3, y, z, l, l, l * .8), b.v(x + ln * .3 + s * .3, y + .34, z + .1, l * 1.1, l * 1.1, l * .8), b.v(x + ln * .3 + s * .02, y + .1, z + .03, l, l, l * .8)]; b.tri(q[0], q[1], q[2]); } }
  return b.geo();
}
export function tuft(rnd) { const b = new Buf(); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28 + rnd(), l = .5 + rnd() * .5, w = .05, ca = Math.cos(a), sa = Math.sin(a), k = .55 + rnd() * .5; const p = [b.v(-sa * w, 0, ca * w, k * .5, k * .5, k * .4), b.v(sa * w, 0, -ca * w, k * .5, k * .5, k * .4), b.v(ca * l * .45, l * (.7 + rnd() * .3), sa * l * .45, k * 1.15, k * 1.15, k * .9)]; b.tri(p[0], p[1], p[2]); } return b.geo(); }
export function lupin(rnd, far) {        // the roadside flower of every Finnish midsummer
  const b = new Buf(); for (let i = 0; i < 5; i++) { const a = i * 1.3 + rnd(), r = i ? .28 + rnd() * .14 : 0, x = Math.cos(a) * r, z = Math.sin(a) * r, h = .55 + rnd() * .4, n = far ? 3 : 5; if (!far) limb(b, rnd, [x, 0, z], [x, h * .5, z], .02, .02, new THREE.Color('#4d7a35'), 3);
    let last = null; for (const [f, q] of far ? [[.42, .02], [.52, .115], [1.05, .01]] : [[.42, .02], [.5, .105], [.72, .085], [.9, .05], [1.05, .01]]) { const ring = []; for (let j = 0; j < n; j++) { const t = j / n * 6.283 + f * 4; const l = (j % 2 ? .75 : 1.1); ring.push(b.v(x + Math.cos(t) * q, h * f, z + Math.sin(t) * q, l, l, l)); } if (last) for (let j = 0; j < n; j++) { const k = (j + 1) % n; b.tri(last[j], ring[j], last[k]); b.tri(last[k], ring[j], ring[k]); } last = ring; } }
  for (let i = 0; i < 7; i++) { const a = i * .9, l = .34; const g = [.30, .52, .20]; const p = [b.v(0, .05, 0, ...g), b.v(Math.cos(a) * l, .26, Math.sin(a) * l, ...g), b.v(Math.cos(a + .5) * l * .8, .2, Math.sin(a + .5) * l * .8, ...g)]; b.tri(p[0], p[1], p[2]); }
  return b.geo();
}
export function pads(rnd) { const b = new Buf(); for (let i = 0; i < 9; i++) { const a = rnd() * 6.28, d = Math.sqrt(rnd()) * 1.3, x = Math.cos(a) * d, z = Math.sin(a) * d, r = .2 + rnd() * .16, n = 8, t = rnd() * 6, c = b.v(x, .035, z, .75, .8, .6), R0 = []; for (let k = 0; k < n; k++) { const q = t + .25 + k / (n - 1) * 5.8; R0.push(b.v(x + Math.cos(q) * r, .05, z + Math.sin(q) * r, 1, 1, .85)); } for (let k = 0; k < n - 1; k++) b.tri(c, R0[k + 1], R0[k]); if (i < 3) for (let k = 0; k < 6; k++) { const q = k / 6 * 6.28; const p = [b.v(x, .07, z, 1.6, 1.3, .5), b.v(x + Math.cos(q) * .14, .2, z + Math.sin(q) * .14, 2.3, 2.1, 1.9), b.v(x + Math.cos(q + .8) * .11, .13, z + Math.sin(q + .8) * .11, 2.2, 2, 1.8)]; b.tri(p[0], p[2], p[1]); } } return b.geo(); }

// ── one draw for all of them ───────────────────────────────────────────────
// items: { geos: [near, far?], M, col, at, thin, end }. look(where the lens is) says which are there, and in which shape
const box = new THREE.Box3();
export function batch(add, mat, items, shade) {
  const ids = new Map(); let nv = 0, ni = 0; for (const q of items) for (const g of q.geos) if (!ids.has(g)) { ids.set(g, 0); nv += g.attributes.position.count; ni += g.index.count; }
  const B = new THREE.BatchedMesh(items.length, nv, ni, mat); for (const g of ids.keys()) { if (!g.boundingSphere) g.computeBoundingSphere(); ids.set(g, B.addGeometry(g)); }
  for (const q of items) { q.id = B.addInstance(ids.get(q.geos[0])); q.gid = q.geos.map(g => ids.get(g)); q.shape = 0; q.on = q.near = true; q.bs = q.geos[0].boundingSphere; B.setMatrixAt(q.id, q.M); if (q.col) B.setColorAt(q.id, C.set(q.col)); if (q.path) q.r = 12; else { q.r = q.bs.radius * q.M.getMaxScaleOnAxis(); q.s = -V.copy(q.bs.center).applyMatrix4(q.M).z; } const g = q.geos[0]; if (!g.boundingBox) g.computeBoundingBox(); q.fore = q.path ? q.r : Math.min(q.r, q.s + box.copy(g.boundingBox).applyMatrix4(q.M).max.z); }      // how far it comes towards you: its own length, not the ball round it
  B.frustumCulled = false; B.castShadow = B.receiveShadow = shade; add(B);
  const show = (q, on) => { if (q.on !== on) B.setVisibleAt(q.id, q.on = on); };
  return { mesh: B, items, show, look(cs, lo) { for (const q of items) { const d = q.s - cs; q.near = d + q.r > lo && d - q.fore < q.end && !(q.thin && d > q.thin); if (!q.path || !q.near) show(q, q.near); if (q.near && q.gid[1] !== undefined) { const k = d > q.at ? 1 : 0; if (k !== q.shape) B.setGeometryIdAt(q.id, q.gid[q.shape = k]); } } } };
}


/** gorge.js's leaves, with a sway of its own for every plant in a batch */
export function leaves(phone, time) {
  const m = leafMat(phone, time, 0), was = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => { was.call(m, sh, r); sh.vertexShader = sh.vertexShader.replace('uniform float uT, uSway, uGust;', 'uniform float uT, uSway, uGust;\n#ifdef USE_BATCHING\nattribute float aSway;\n#endif\n')
    .replace('#ifdef USE_INSTANCING\n  wp = (instanceMatrix', '#if defined(USE_BATCHING)\n  wp = (batchingMatrix * vec4(position, 1.)).xyz; float bend = position.y * position.y * aSway * uGust;\n#elif defined(USE_INSTANCING)\n  wp = (instanceMatrix'); };
  m.customProgramCacheKey = () => 'kellunta-leaves' + (phone ? 'p' : 'd'); return m;
}

// things that burst: buns, firewood, feathers and water, thrown once and pulled down again. q: { at, go, birth, life, col, r, floor }
const BITS = { bun: () => { const g = new THREE.IcosahedronGeometry(1, 1); g.scale(1, .72, 1); g.setAttribute('normal', g.attributes.position.clone()); return g; }, plank: () => new THREE.BoxGeometry(.62, 3.4, .34), drop: () => { const g = new THREE.IcosahedronGeometry(1, 0); g.setAttribute('normal', g.attributes.position.clone()); return g; }, log: () => new THREE.CylinderGeometry(1, 1, 5, 9), feather: () => { const g = new THREE.OctahedronGeometry(1, 1); g.scale(.42, 1.5, .10); return g; } };
export function bits(kind, list, clock) {
  const s = BITS[kind](), g = new THREE.InstancedBufferGeometry(); g.setIndex(s.index); g.setAttribute('position', s.attributes.position); g.setAttribute('normal', s.attributes.normal); const put = (name, k, f) => g.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(f)), k));
  put('aAt', 4, p => [...p.at, p.r]); put('aGo', 4, p => [...p.go, p.floor ?? -1e4]); put('aSz', 4, (p, i) => [p.birth, p.life, (i * 2.399) % 6.28, 5 + (i * 1.7) % 9]); put('aCo', 3, p => { C.set(p.col); return [C.r, C.g, C.b]; }); g.instanceCount = list.length;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uT: clock, uP: { value: list[0].every || 1e5 }, ...U },
    vertexShader: `uniform float uT, uP; attribute vec4 aAt, aGo, aSz; attribute vec3 aCo; varying vec3 vN, vC, vE; void main(){ float t = mod(uT - aSz.x, uP); if (t > aSz.y) { gl_Position = vec4(3., 3., 3., 1.); return; }
  float a = aSz.z + t * aSz.w * ${kind === 'drop' ? '0.' : '1.'}, c = cos(a), s = sin(a), d = aSz.z * 1.7 + t * aSz.w * .37, e = cos(d), f = sin(d); mat3 M = mat3(c, s, 0., -s, c, 0., 0., 0., 1.) * mat3(1., 0., 0., 0., e, f, 0., -f, e);
  vec3 p = ${kind === 'feather' ? 'aAt.xyz + aGo.xyz * (1. - exp(-3.2 * t)) / 3.2; p.x += .22 * sin(t * 4. + aSz.z); p.y = max(p.y - .75 * t, aGo.w);' : 'aAt.xyz + aGo.xyz * t; p.y = max(p.y - 4.9 * t * t, aGo.w);'} float k = aAt.w * smoothstep(0., .04, t) * (1. - smoothstep(.75, 1., t / aSz.y)); ${kind === 'drop' ? 'vec3 vv = aGo.xyz - vec3(0., 9.8 * t, 0.), vd = normalize(vv + 1e-4); vec3 q = position + vd * dot(position, vd) * min(1.6, length(vv) * .22); k *= smoothstep(1.2, 4., distance(cameraPosition, p));' : 'vec3 q = M * position;'} vN = ${kind === 'drop' ? 'normal' : 'M * normal'}; vC = aCo; vE = cameraPosition - p; gl_Position = projectionMatrix * viewMatrix * vec4(p + q * k, 1.); }`,
    fragmentShader: UNI + `varying vec3 vN, vC, vE; void main(){ vec3 N = normalize(vN), E = normalize(vE); float up = .5 + .5 * N.y, l = max(0., dot(N, uSunV)), h = pow(max(0., dot(N, normalize(E + uSunV))), 20.);
  gl_FragColor = vec4(vC * (uSkyC * mix(.55, 1., up) + uSunC * (.25 + .6 * l)) + vC * ${kind === 'bun' ? '.16' : '.10'} + uSunC * h * ${kind === 'plank' || kind === 'log' ? '.1' : '.55'}, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` })); m.frustumCulled = false; return m;
}

/** low forest, a long way back on both sides: Finland has hills, but it does not go on about them */
export function ridges(R) {
  const b = new Buf(), rnd = R.mulberry(5);
  for (const [off, lift, tall, c0, c1] of [[120, 4, 17, .30, .05], [74, 2, 13, .62, .25]]) for (const side of [-1, 1]) {
    let last = null; for (let s = -60; s < R.LENGTH + 260; s += 2.1) {
      const q = Math.max(0, Math.min(R.LENGTH + 40, s)), surf = R.surfY(q), e = s > R.LENGTH + 60 ? (s - R.LENGTH - 60) / 200 : 0, h = lift + tall * (.5 + .3 * Math.sin(s * .043 + off + side) + .2 * Math.sin(s * .11 + side * 2)) + (rnd() < .5 ? 3.4 : .3) * rnd();
      const x = R.cx(q) + side * off * (1 - e) + 7 * Math.sin(s * .05 + off), v = [b.v(x, surf - 22, -s, c1, 0, 0), b.v(x, surf + h * .55, -s, c0 * .6 + c1 * .4, 0, 0), b.v(x, surf + h, -s, c0, 0, 0)];
      if (last) for (let k = 0; k < 2; k++) { b.tri(last[k], v[k], last[k + 1]); b.tri(v[k], v[k + 1], last[k + 1]); b.tri(last[k], last[k + 1], v[k]); b.tri(v[k], last[k + 1], v[k + 1]); }
      last = v;
    }
  }
  return b.geo();
}
