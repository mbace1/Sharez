// world.js — loads the Sculta-built models and sets the valley: cliffs, shelves,
// rocks, huts, the thumper, the fin, the mast. It also keeps the SOLID MAP: every
// rock and floor rasterised into a 25 cm height grid, so "what am I standing on"
// is one lookup and anything a route places is walkable without more code.

import * as THREE from 'three';
import { GLTFLoader } from '../vendor/three/examples/jsm/loaders/GLTFLoader.js';

const FILES = ['rocks', 'props', 'player', 'worm', 'truck', 'pump', 'mast', 'hut_adobe', 'hut_shack', 'water_tower'];

export async function loadAssets(onProgress) {
  const loader = new GLTFLoader(), out = {};
  let done = 0;
  await Promise.all(FILES.map(async (f) => {
    const g = await loader.loadAsync(new URL(`../models/${f}.glb`, import.meta.url).href);
    out[f] = g.scene;
    onProgress && onProgress(++done / FILES.length);
  }));
  return out;
}

// Sandstone and adobe get strata lines and a dusting of sand on anything that faces up.
function patchStone(mat, dust = 0.5) {
  if (mat.userData.patched) return mat;
  mat.userData.patched = true;
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vRockPos;\nvarying vec3 vRockN;')
      .replace('#include <begin_vertex>', /* glsl */`#include <begin_vertex>
        #ifdef USE_INSTANCING
          mat4 rockM = modelMatrix * instanceMatrix;
        #else
          mat4 rockM = modelMatrix;
        #endif
        vRockPos = (rockM * vec4(transformed, 1.0)).xyz;
        vRockN = normalize(mat3(rockM) * objectNormal);`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', /* glsl */`#include <common>
        varying vec3 vRockPos;
        varying vec3 vRockN;
        float rHash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float rNoise(vec2 p) {
          vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(rHash(i), rHash(i + vec2(1.0, 0.0)), f.x), mix(rHash(i + vec2(0.0, 1.0)), rHash(i + vec2(1.0, 1.0)), f.x), f.y);
        }`)
      .replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
        {
          float wob = rNoise(vRockPos.xz * 0.21) * 2.4 + rNoise(vRockPos.xz * 1.3) * 0.5;
          float band = 0.5 + 0.5 * sin(vRockPos.y * 5.2 + wob);
          float grain = rNoise(vec2(vRockPos.x + vRockPos.z, vRockPos.y * 9.0) * 0.8);
          diffuseColor.rgb *= (0.84 + 0.17 * band + 0.09 * (grain - 0.5)) * vec3(0.9, 0.76, 0.7);
          float up = smoothstep(0.7, 0.96, vRockN.y) * smoothstep(0.45, 0.75, rNoise(vRockPos.xz * 0.45));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.66, 0.41, 0.17), up * ${dust.toFixed(2)});
        }`);
  };
  mat.customProgramCacheKey = () => 'stone' + dust;
  return mat;
}

function createSolidMap() {
  const C = 0.25, X0 = -60, Z0 = -30, W = 480, H = 1880;
  const grid = new Float32Array(W * H).fill(-1e3);
  const v = new THREE.Vector3();
  return {
    /** the top of whatever solid thing is at (x, z); -1000 if nothing */
    at(x, z) {
      const cx = Math.floor((x - X0) / C), cz = Math.floor((z - Z0) / C);
      return cx < 0 || cz < 0 || cx >= W || cz >= H ? -1e3 : grid[cz * W + cx];
    },
    /** rasterise a geometry, placed by a world matrix, into the grid (max height wins) */
    add(geometry, matrix) {
      const pos = geometry.attributes.position, idx = geometry.index, n = pos.count;
      const w = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(matrix); w[i * 3] = v.x; w[i * 3 + 1] = v.y; w[i * 3 + 2] = v.z; }
      const tris = idx ? idx.count / 3 : n / 3;
      for (let t = 0; t < tris; t++) {
        const a = (idx ? idx.getX(t * 3) : t * 3) * 3, b = (idx ? idx.getX(t * 3 + 1) : t * 3 + 1) * 3, c = (idx ? idx.getX(t * 3 + 2) : t * 3 + 2) * 3;
        const ax = w[a], ay = w[a + 1], az = w[a + 2], bx = w[b], by = w[b + 1], bz = w[b + 2], cx = w[c], cy = w[c + 1], cz = w[c + 2];
        const den = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
        if (Math.abs(den) < 1e-5) continue;                          // a wall: no footprint
        const i0 = Math.max(0, Math.floor((Math.min(ax, bx, cx) - X0) / C)), i1 = Math.min(W - 1, Math.floor((Math.max(ax, bx, cx) - X0) / C));
        const j0 = Math.max(0, Math.floor((Math.min(az, bz, cz) - Z0) / C)), j1 = Math.min(H - 1, Math.floor((Math.max(az, bz, cz) - Z0) / C));
        for (let j = j0; j <= j1; j++) {
          const pz = Z0 + (j + 0.5) * C;
          for (let i = i0; i <= i1; i++) {
            const px = X0 + (i + 0.5) * C;
            const l0 = ((bz - cz) * (px - cx) + (cx - bx) * (pz - cz)) / den, l1 = ((cz - az) * (px - cx) + (ax - cx) * (pz - cz)) / den, l2 = 1 - l0 - l1;
            if (l0 < -0.02 || l1 < -0.02 || l2 < -0.02) continue;
            const y = l0 * ay + l1 * by + l2 * cy, k = j * W + i;
            if (y > grid[k]) grid[k] = y;
          }
        }
      }
    },
  };
}

/** build one route's valley. dispose() takes it down again, so the title can swap routes in place */
export function buildWorld({ scene, assets, sand, fx, route }) {
  const { shelves: SHELVES, ledge: LEDGE, fin: FIN, rocks: ROCKS, props: PROPS, crates: CRATES, decor: DECOR, poles: POLES, goal: GOAL } = route;
  const solid = createSolidMap();
  const colliders = [];                 // { x, z, r }: thin things you walk round
  const camBlock = [];                  // { x, z, r }: roofs the camera must not end up under
  const root = new THREE.Group(); root.name = 'world';
  scene.add(root);
  const base = (x, z) => sand.baseHeight(x, z);
  const proto = (file, name) => assets[file].getObjectByName(name);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  const shadow = (o, cast = true) => o.traverse((c) => { if (c.isMesh) { c.castShadow = cast; c.receiveShadow = true; } });

  const stone = patchStone(proto('rocks', 'mesa').material, 0.5);
  for (const f of ['hut_adobe']) assets[f].traverse((c) => { if (c.isMesh && c.material.name === 'adobe') patchStone(c.material, 0.3); });

  // ── instanced rock: [model, x, y, z, rotY, sx, sy, sz, solid] ──
  const batches = new Map();
  function rock(m, x, y, z, rot, sx, sy, sz, isSolid = true) {
    if (!batches.has(m)) batches.set(m, []);
    M.compose(P.set(x, y, z), Q.setFromAxisAngle(UP, rot), S.set(sx, sy, sz));
    batches.get(m).push(M.clone());
    if (isSolid) solid.add(proto('rocks', m).geometry, M);
  }

  // cliffs: both walls of the valley
  for (let k = 0; k < 16; k++) {
    for (const side of [-1, 1]) {
      const z = -76 + k * 40 + (side > 0 ? 17 : 0), x = side * (67.5 + 1.5 * Math.sin(k * 2.3 + side));
      const sy = 0.85 + 0.5 * Math.abs(Math.sin(k * 1.7 + side * 0.6)), sl = 0.95 + 0.2 * Math.abs(Math.cos(k * 0.9 + side));
      rock('cliff', x, base(x, z) - 3.2, z, -side * Math.PI / 2, sl, sy, 1.0, false);
    }
  }

  // shelves and the ledge
  const shelfTop = {};
  for (const s of SHELVES) {
    const y = base(s.x, s.z) - 0.02;
    rock('mesa', s.x, y, s.z, s.rot, s.sx, 0.3, s.sz);
    shelfTop[s.id] = y + 0.96;
  }
  if (LEDGE) rock('mesa', LEDGE.x, base(LEDGE.x, LEDGE.z) - 0.05, LEDGE.z, LEDGE.rot, LEDGE.sx, LEDGE.sy, LEDGE.sz);
  const ledgeTop = LEDGE ? base(LEDGE.x, LEDGE.z) - 0.05 + 3.2 * LEDGE.sy : Infinity;

  for (const r of ROCKS) {
    const s = Array.isArray(r.s) ? r.s : [r.s || 1, r.s || 1, r.s || 1];
    rock(r.m, r.x, base(r.x, r.z) + (r.y || 0), r.z, r.rot || 0, s[0], s[1], s[2], true);
    if (r.id) shelfTop[r.id] = solid.at(r.x, r.z);
  }
  if (FIN) rock('fin_stump', FIN.x, base(FIN.x, FIN.z) - 0.1, FIN.z + 0.15, 0.1, 1, 1, 1);

  for (const [m, list] of batches) {
    const p = proto('rocks', m);
    const im = new THREE.InstancedMesh(p.geometry, stone, list.length);
    list.forEach((mat, i) => im.setMatrixAt(i, mat));
    im.castShadow = m !== 'cliff'; im.receiveShadow = true; im.frustumCulled = false; im.name = m;
    root.add(im);
  }

  // ── buildings and machines ──
  const SOLID_PARTS = { hut_adobe: ['walls', 'roof', 'step'], hut_shack: ['planks'] };
  const groundY = (o) => (o.on ? shelfTop[o.on] : base(o.x, o.z)) + (o.lift || 0);
  const placed = {};
  for (const p of PROPS) {
    const g = assets[p.m].clone(true);
    for (const n of p.hide || []) g.getObjectByName(n).visible = false;
    g.position.set(p.x, groundY(p), p.z); g.rotation.y = p.rot || 0;
    shadow(g); root.add(g); g.updateMatrixWorld(true);
    (placed[p.m] ||= []).push(g);
    for (const name of SOLID_PARTS[p.m] || []) { const part = g.getObjectByName(name); if (part) solid.add(part.geometry, part.matrixWorld); }
    const at = (lx, lz, r) => { P.set(lx, 0, lz).applyAxisAngle(UP, p.rot || 0); colliders.push({ x: p.x + P.x, z: p.z + P.z, r }); };
    if (p.m === 'hut_adobe' || p.m === 'hut_shack') camBlock.push({ x: p.x, z: p.z, r: 4.2 });
    if (p.m === 'water_tower') camBlock.push({ x: p.x, z: p.z, r: 2.6 });
    if (p.m === 'truck') { at(0, -1.7, 1.2); at(0, 0, 1.2); at(0, 1.7, 1.2); }
    if (p.m === 'water_tower') at(0, 0, 2.3);
    if (p.m === 'pump') { at(-3.2, 0.3, 1.2); at(-1.6, 0, 1.0); at(0, 0, 1.0); at(1.6, 0, 1.0); at(2.6, 0, 0.7); at(1.2, 1.5, 0.3); }
    if (p.m === 'mast') { at(0, 0, 1.4); at(0, 1.9, 0.95); }
  }

  // ── small dressing ──
  const group = (names) => { const g = new THREE.Group(); for (const n of names) g.add(proto('props', n).clone()); return g; };
  const DEC = { sign: ['sign_post', 'sign_mark'], barrel: ['barrel'], fence: ['fence'], deadtree: ['deadtree'], ribs: ['ribs'] };
  for (const d of DECOR) {
    const g = group(DEC[d.m]);
    g.traverse((c) => { if (c.isMesh) c.position.set(0, 0, 0); });
    g.position.set(d.x, groundY(d) - (d.m === 'ribs' ? 0.12 : 0), d.z); g.rotation.y = d.rot || 0; g.scale.setScalar(d.s || 1);
    shadow(g); root.add(g);
    if (d.m === 'barrel') colliders.push({ x: d.x, z: d.z, r: 0.42 });
    if (d.m === 'deadtree') colliders.push({ x: d.x, z: d.z, r: 0.3 });
    if (d.m === 'sign') colliders.push({ x: d.x, z: d.z, r: 0.2 });
  }

  // ── the wire ──
  {
    const wood = proto('props', 'pole_wood'), caps = proto('props', 'pole_caps');
    const a = new THREE.InstancedMesh(wood.geometry, wood.material, POLES.length), b = new THREE.InstancedMesh(caps.geometry, caps.material, POLES.length);
    const pts = [];
    POLES.forEach((p, i) => {
      p.y = base(p.x, p.z) - 0.2; p.rot = 0.15 * Math.sin(i * 1.7);
      M.compose(P.set(p.x, p.y, p.z), Q.setFromAxisAngle(UP, p.rot), S.set(1, 1, 1));
      a.setMatrixAt(i, M); b.setMatrixAt(i, M);
      colliders.push({ x: p.x, z: p.z, r: 0.24 });
    });
    for (let i = 0; i + 1 < POLES.length; i++) for (const off of [-0.8, 0.8]) {
      const p0 = POLES[i], p1 = POLES[i + 1];
      for (let k = 0; k < 8; k++) for (const u of [k / 8, (k + 1) / 8]) {
        const sag = 1.1 * 4 * u * (1 - u);
        pts.push(p0.x + off + (p1.x - p0.x) * u, p0.y + 6.5 + (p1.y - p0.y) * u - sag, p0.z + (p1.z - p0.z) * u);
      }
    }
    const wire = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)),
      new THREE.LineBasicMaterial({ color: 0x1c1712 }));
    wire.frustumCulled = false;
    a.castShadow = true; a.frustumCulled = b.frustumCulled = false;
    root.add(a, b, wire);
  }

  // ── dynamite crates ──
  const crates = CRATES.map((c) => {
    const g = group(['crate_box', 'crate_tnt', 'crate_mark']);
    g.traverse((o) => { if (o.isMesh) o.position.set(0, 0, 0); });
    g.position.set(c.x, groundY(c), c.z); g.rotation.y = c.rot || 0; g.scale.setScalar(1.15);
    shadow(g); root.add(g);
    colliders.push({ x: c.x, z: c.z, r: 0.7 });
    const tnt = g.getObjectByName('crate_tnt');
    return { ...c, y: g.position.y, left: c.n, group: g, setLeft(n) { this.left = n; tnt.visible = n > 0; } };
  });

  // a light you can steer by: seen through the haze, blinking or steady
  function lamp(x, y, z, color, size, map = fx.glowTexture) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
    s.position.set(x, y, z); s.scale.setScalar(size); root.add(s);
    return s;
  }

  // ── the thumpers ──
  const makePump = (pumpP, pumpG) => ({
    x: pumpP.x, z: pumpP.z, name: pumpP.name || 'THE THUMPER', says: pumpP.says || route.lines.pump, on: false, used: false, t: 0, left: 0, beat: 0,
    lamp: route.look.lamps ? lamp(pumpP.x, groundY(pumpP) + 4.3, pumpP.z, 0xffa648, 5) : null,
    beam: pumpG.getObjectByName('beam'), crank: pumpG.getObjectByName('crank'), lever: pumpG.getObjectByName('lever'),
    sw: P.set(1.2, 0, 1.55).applyAxisAngle(UP, pumpP.rot).add(new THREE.Vector3(pumpP.x, 0, pumpP.z)).clone(),
    start() { this.on = this.used = true; this.left = pumpP.run; this.lever.rotation.z = -1.9; },
    stop() { this.on = this.used = false; this.left = 0; this.lever.rotation.z = 0; },
    update(dt, G) {
      if (this.lamp) {                                                  // idle it winks; pounding it burns, and gutters as the fuel goes
        const low = this.on && this.left < 6 && (this.left * 3) % 1 < 0.4;
        this.lamp.material.opacity = this.on ? (low ? 0.25 : 1) : (G.time + this.x) % 2.4 < 0.35 ? 0.75 : 0.10;
        this.lamp.scale.setScalar(this.on ? 11 : 6);
        if (this.on) fx.lamp(this.x, base(this.x, this.z) + 4.3, this.z, 0xffa648, low ? 25 : 70);
      }
      if (!this.on) return;
      this.left -= dt; this.t += dt * 5;
      this.crank.rotation.z = -this.t; this.beam.rotation.z = 0.2 * Math.sin(this.t);
      const beat = Math.floor(this.t / (Math.PI * 2));
      if (beat !== this.beat) {
        this.beat = beat;
        G.vibe(this.x, this.z, 3, 'pump');
        G.sfx.thump(G.listenerDist(this.x, this.z));
        fx.dust(this.x + 1.6, base(this.x, this.z) + 0.2, this.z + 1.2, 5, 0.9);
      }
      if (this.left <= 0) { this.on = false; this.lever.rotation.z = 0; if (!route.decoys || !G.hud.talking) G.hud.toast(`${pumpP.name || 'The thumper'} has run dry.`); }
    },
  });
  const pumps = PROPS.filter((p) => p.m === 'pump').map((p, i) => makePump(p, placed.pump[i]));

  // ── the fin ── (a route without one gets a stand-in that is nowhere and never moves)
  const fin = FIN ? makeFin() : { x: 1e6, z: 1e6, state: 'none', blast() {}, update() {} };
  function makeFin() {
    const finMesh = proto('rocks', 'fin').clone();
    finMesh.position.set(0, 0, 0); finMesh.castShadow = finMesh.receiveShadow = true;
    const finG = new THREE.Group();
    const finY = base(FIN.x, FIN.z);
    finG.position.set(FIN.x, finY - 0.3, FIN.z); finG.rotation.x = 0.07; finG.add(finMesh); root.add(finG);
    const finCol = [{ x: FIN.x - 0.9, z: FIN.z, r: 1.0 }, { x: FIN.x + 0.9, z: FIN.z, r: 1.0 }];
    colliders.push(...finCol);
    return {
      x: FIN.x, z: FIN.z, state: 'up', t: 0,
      blast(G) { if (this.state !== 'up') return; this.state = 'falling'; this.t = 0; for (const c of finCol) colliders.splice(colliders.indexOf(c), 1); G.hud.toast('The fin is going over.'); },
      update(dt, G) {
        if (this.state !== 'falling') return;
        this.t += dt;
        const k = Math.min(1, this.t / 1.7), e = k * k * k;
        finG.rotation.x = 0.07 + (Math.PI / 2 - 0.07) * e;
        finG.position.y = finY - 0.3 + 0.2 * e;
        if (k >= 1) {
          this.state = 'down';
          finG.updateMatrixWorld(true);
          solid.add(finMesh.geometry, finMesh.matrixWorld);
          for (const c of sand.craters) if (Math.hypot(c.x - FIN.x, c.z - FIN.z - 5) < 12) c.depth = c.d0 = 0;      // the rubble fills the blast hole
          for (let i = 0; i < 9; i++) fx.dust(FIN.x + (Math.random() - 0.5) * 3, finY, FIN.z + 1 + i * 1.3, 8, 1.6);
          G.shake(1.0); G.sfx.boom(G.listenerDist(FIN.x, FIN.z + 6), 0.7);
          G.vibe(FIN.x, FIN.z + 6, 7, 'fall');
          G.hud.toast('It went over. That is a bridge.');
        }
      },
    };
  }

  // ── the mast: a beacon to steer by ──
  const mastG = placed.mast[0], mastP = PROPS.find((p) => p.m === 'mast');
  const beaconMat = mastG.getObjectByName('beacon').material;
  const glow = lamp(mastP.x, mastG.position.y + 15.6, mastP.z, 0xff3018, 9, fx.softTexture);
  const beacon = (on) => { beaconMat.emissiveIntensity = on ? 3.2 : 0.15; glow.material.opacity = on ? 0.9 : 0.08; };

  // ── the goal: the thing you use to end the run. The lever on the mast, or the door of a truck with its lights on ──
  const goal = { ...GOAL, done: false };
  if (GOAL.kind === 'mast') {
    const lever = mastG.getObjectByName('lever');
    goal.use = P.set(0.52, 0, 2.6).applyAxisAngle(UP, Math.PI).add(new THREE.Vector3(mastP.x, 0, mastP.z)).clone();
    goal.reach = 2.8;
    goal.finish = () => { lever.rotation.x = 1.7; };
    goal.update = () => {};
  } else {
    const p = PROPS.find((q) => q.m === 'truck'), y = groundY(p) + 0.95;
    const at = (lx, lz) => P.set(lx, 0, lz).applyAxisAngle(UP, p.rot).add(new THREE.Vector3(p.x, y, p.z)).clone();
    goal.use = at(0, 0); goal.reach = 4.4;
    goal.finish = () => {};
    const eyes = [-0.62, 0.62].map((sx) => { const q = at(sx, 2.7); return lamp(q.x, q.y, q.z, 0xfff0cc, 7); });
    // the beam lies on the haze, pointing back down the line at you
    const shaft = new THREE.Mesh(new THREE.ConeGeometry(5.5, 46, 20, 1, true).translate(0, -23, 0).rotateX(-Math.PI / 2 - 0.02), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: 'varying float vK; varying vec3 vN; varying vec3 vV; void main() { vK = 1.0 - uv.y; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'varying float vK; varying vec3 vN; varying vec3 vV; void main() { float e = pow(abs(dot(normalize(vN), normalize(vV))), 1.5); gl_FragColor = vec4(vec3(1.0, 0.90, 0.70) * 0.20 * e * pow(1.0 - vK, 2.0), 1.0); }',
    }));
    const nose = at(0, 2.6); shaft.position.copy(nose); shaft.rotation.y = p.rot; shaft.frustumCulled = false; root.add(shaft);
    const pool = at(0, 9);
    goal.update = (t) => {
      const k = 0.92 + 0.08 * Math.sin(t * 31) * Math.sin(t * 7.3);              // a rough idle
      for (const e of eyes) e.material.opacity = k;
      fx.lamp(pool.x, y + 1.6, pool.z, 0xfff0cc, 60 * k);
    };
  }

  const checkpoints = [...SHELVES, ...ROCKS].filter((s) => s.cp)
    .map((s) => ({ id: s.id, name: s.name, x: s.cp[0], z: s.cp[1], y: shelfTop[s.id], r: s.m ? 6 : 9 * Math.max(s.sx, s.sz), cx: s.x, cz: s.z }))
    .sort((a, b) => a.cz - b.cz);

  return {
    route, root, solid, colliders, camBlock, crates, pumps, fin, goal, checkpoints, shelfTop, ledgeTop,
    /** what is underfoot at (x, z): y, whether it is rock, and how deep the sand lies over rock */
    ground(x, z, out = {}) {
      const s = sand.height(x, z), r = solid.at(x, z);
      out.sand = s; out.rockY = r;
      out.rock = r >= s - 0.03;
      out.y = out.rock ? r : s;
      out.cover = out.rock ? 0 : s - r;           // metres of sand over rock (huge on open sand)
      return out;
    },
    update(dt, G) {
      for (const p of pumps) p.update(dt, G);
      fin.update(dt, G);
      beacon((G.time % 1.6) < 0.5 || goal.done); goal.update(G.time);
    },
    dispose() {
      scene.remove(root);
      root.traverse((o) => { if (o.isInstancedMesh) o.dispose(); if (o.isSprite) o.material.dispose(); if (o.isLineSegments) { o.geometry.dispose(); o.material.dispose(); } });
    },
  };
}
