import * as THREE from './vendor/three.module.min.js';

// ---------- utilities ----------
let seed = 1337;
const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const R = (a = 0, b = 1) => a + (b - a) * rnd();
const rand = (a, b) => a + (b - a) * Math.random();
const V3 = THREE.Vector3;
const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
const turn = (cur, tgt, max) => { const d = angDiff(tgt, cur); return cur + Math.max(-max, Math.min(max, d)); };
const $ = id => document.getElementById(id);
function vn(x, y, p, s) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const h = (a, b) => { a = ((a % p) + p) % p; b = ((b % p) + p) % p; let n = Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(s, 1442695) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return (h(xi, yi) * (1 - u) + h(xi + 1, yi) * u) * (1 - v) + (h(xi, yi + 1) * (1 - u) + h(xi + 1, yi + 1) * u) * v;
}

// ---------- renderer: low-res target + PS1 post ----------
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(1);
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const light3D = new URLSearchParams(location.search).get('graphics') === 'compatible';
const LH = light3D ? 252 : 360;
let LW = 426;
const rt = new THREE.WebGLRenderTarget(LW, LH, { type: !light3D && renderer.capabilities.isWebGL2 && renderer.extensions.has("EXT_color_buffer_float") ? THREE.HalfFloatType : THREE.UnsignedByteType, magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter, depthBuffer: true });
const SNAP = light3D ? 1.35 : 2.45; // how coarse the vertex grid is: lower shimmers more
const snapU = { value: new THREE.Vector2(LW * SNAP, LH * SNAP) };

const FOG = 0x7b8085;
const scene = new THREE.Scene();
scene.background = new THREE.Color(FOG);
scene.fog = new THREE.FogExp2(FOG, 0.036);
const cam = new THREE.PerspectiveCamera(52, 16 / 9, 0.1, 140);

const postMat = new THREE.ShaderMaterial({
  uniforms: { tD: { value: rt.texture }, res: { value: new THREE.Vector2(LW, LH) }, time: { value: 0 }, drama: { value: 0 }, flash: { value: 0 }, flashCol: { value: new THREE.Color(1, 0.96, 0.94) }, bars: { value: 0.06 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
  fragmentShader: `
    uniform sampler2D tD; uniform vec2 res; uniform float time, drama, flash, bars; uniform vec3 flashCol;
    varying vec2 vUv;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
    const float B[16] = float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
    void main(){
      vec2 px = floor(vUv*res);
      vec2 cuv = (px+0.5)/res;
      vec2 dir = cuv-0.5;
      float ca = (0.45+drama*2.0)/res.x;
      vec3 c;
      c.r = texture2D(tD, cuv+dir*ca*2.).r;
      c.g = texture2D(tD, cuv).g;
      c.b = texture2D(tD, cuv-dir*ca*2.).b;
      c = pow(max(c,0.), vec3(1./2.2));
      float l = dot(c, vec3(.299,.587,.114));
      float pink = clamp((c.r-c.g)*3.4, 0., 1.);
      c = mix(vec3(l), c, mix(0.64, 1.0, pink)*(1.-drama*0.75));
      c = mix(c*vec3(0.87,0.985,1.095), c, smoothstep(0.,0.55,l));
      c = (c-0.5)*1.045+0.5;
      float v = 1.0 - smoothstep(0.28, 0.95-drama*0.2, length(dir*vec2(1.0,0.8)));
      c *= mix(0.5, 1.0, v);
      c += (hash(px+fract(time)*91.7)-0.5)*0.016;
      c = mix(c, flashCol, flash);
      int i = int(mod(px.x,4.)) + int(mod(px.y,4.))*4;
      c = floor(c*47. + (B[i]/16.-0.5)*0.55 + 0.5)/47.;
      if (vUv.y < bars || vUv.y > 1.-bars) c = vec3(0.025);
      gl_FragColor = vec4(clamp(c,0.,1.), 1.);
    }`,
  depthTest: false, depthWrite: false
});
const postScene = new THREE.Scene();
const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMat));

function resize() {
  const w = innerWidth, h = innerHeight;
  const displayScale = Math.min(1, (light3D ? 1400 : 2190) / w, (light3D ? 925 : 1440) / h);
  renderer.setSize(w * displayScale, h * displayScale, false);
  LW = Math.max(160, Math.min(900, Math.round(LH * w / h)));
  rt.setSize(LW, LH);
  postMat.uniforms.res.value.set(LW, LH);
  snapU.value.set(LW * SNAP, LH * SNAP);
  cam.aspect = w / h; cam.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

// vertex snapping + affine texture warp, injected into Lambert materials
function ps1(mat) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uSnap = snapU;
    sh.vertexShader = 'uniform vec2 uSnap;\nvarying float vAffW;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 sp = gl_Position; sp.xyz /= sp.w; sp.xy = floor(sp.xy*uSnap+0.5)/uSnap; sp.xyz *= sp.w; gl_Position = sp;
      vAffW = gl_Position.w;
      #ifdef USE_MAP
      vMapUv *= vAffW;
      #endif`);
    sh.fragmentShader = 'varying float vAffW;\n' + sh.fragmentShader.replace('#include <map_fragment>', `
      #ifdef USE_MAP
      vec4 sampledDiffuseColor = texture2D(map, vMapUv / vAffW);
      diffuseColor *= sampledDiffuseColor;
      #endif`);
  };
  return mat;
}
const lam = (o) => ps1(new THREE.MeshLambertMaterial(o));

// ---------- procedural textures ----------
function mkTex(c, rep, linear) {
  const t = new THREE.CanvasTexture(c);
  t.magFilter = t.minFilter = linear ? THREE.LinearFilter : THREE.NearestFilter;
  t.generateMipmaps = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  if (rep) t.repeat.set(rep[0], rep[1]);
  return t;
}
function ptex(w, h, fn, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'), id = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const p = fn(x, y), i = (y * w + x) * 4;
    id.data[i] = p[0]; id.data[i + 1] = p[1]; id.data[i + 2] = p[2]; id.data[i + 3] = 255;
  }
  g.putImageData(id, 0, 0); return mkTex(c, rep);
}
const groundTex = ptex(64, 64, (x, y) => {
  const n = vn(x / 8, y / 8, 8, 3) * 30 + vn(x / 2, y / 2, 32, 9) * 14 + R(-6, 6);
  const v = 48 + n; const sp = rnd() < 0.012;
  return sp ? [196, 150, 162] : [v, v + 4, v - 3];
}, [52, 52]);
const barkTex = ptex(32, 128, (x, y) => {
  const n = vn(x / 4, y / 16, 8, 5) * 44 + vn(x / 2, y / 4, 16, 11) * 16 + R(-5, 5);
  const crack = vn(x / 3, y / 24, 11, 21) > 0.72 ? -30 : 0;
  const v = 70 + n + crack; return [v, v + 1, v + 3];
}, [2, 9]);
const sakBarkTex = ptex(32, 64, (x, y) => {
  const n = vn(x / 4, y / 6, 8, 2) * 36 + R(-6, 6); const ring = (y % 9 === 0) ? 18 : 0;
  const v = 44 + n + ring; return [v + 6, v - 2, v - 1];
}, [1, 2]);
const pinkTex = ptex(32, 32, (x, y) => {
  const n = vn(x / 4, y / 4, 8, 7), m = vn(x / 2, y / 2, 16, 4);
  if (rnd() < 0.05) return [250, 236, 240];
  return [214 + n * 30, 150 + n * 42 + m * 12, 170 + n * 34];
}, [1, 1]);
const stoneTex = ptex(32, 32, (x, y) => { const v = 92 + vn(x / 4, y / 4, 8, 13) * 46 + R(-8, 8); return [v, v + 2, v]; });
const strawTex = ptex(32, 16, (x, y) => { const v = 120 + vn(x / 1.5, y / 8, 21, 2) * 50 + R(-8, 8); return [v, v - 10, v - 38]; });
const woodTex = ptex(16, 64, (x, y) => { const v = 92 + vn(x / 2, y / 12, 8, 31) * 40 + R(-6, 6); return [v, v - 6, v - 12]; });
function softTex() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return mkTex(c, null, true);
}
function rayTex() {
  const c = document.createElement('canvas'); c.width = 4; c.height = 64; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, '#000'); gr.addColorStop(0.3, '#fff'); gr.addColorStop(0.75, '#777'); gr.addColorStop(1, '#000');
  g.fillStyle = gr; g.fillRect(0, 0, 4, 64); return mkTex(c, null, true);
}

// ---------- lights ----------
const hemiL = new THREE.HemisphereLight(0xc6ccd4, 0x34322f, 2.3); scene.add(hemiL);
let rayMatG = null, lanternL = null;
const sun = new THREE.DirectionalLight(0xe4e6ec, 1.7); sun.position.set(-8, 16, 5); scene.add(sun);

// ---------- world ----------
const COLS = [];
const TREEPTS = [];
// ground
{
  const g = new THREE.PlaneGeometry(170, 170, 80, 80); g.rotateX(-Math.PI / 2);
  const pa = g.attributes.position;
  for (let i = 0; i < pa.count; i++) {
    const x = pa.getX(i), z = pa.getZ(i), r = Math.hypot(x, z);
    const k = THREE.MathUtils.smoothstep(r, 17, 26);
    pa.setY(i, (Math.sin(x * 0.31) + Math.cos(z * 0.27) + Math.sin((x + z) * 0.13)) * 0.3 * k);
  }
  g.computeVertexNormals();
  scene.add(new THREE.Mesh(g, lam({ map: groundTex, color: 0xa3a39c })));
}
// The hall faces north between the two cherries. Across the clearing the
// smaller bell tower sits beside the torii, not on the same sight line.
const precincts = [
  { x: 0, z: 24.2, yaw: Math.PI, half: 7.2, tower: false },
  { x: -16.8, z: -16, yaw: 0.81, half: 4.3, tower: true }
];
// Coppice just the trees inside the precincts. Keep every stump and collider
// in place, and consume the same forest seed as the untouched grove.
function coppiced(x, z) {
  return precincts.some(s => {
    const dx = x - s.x, dz = z - s.z, c = Math.cos(s.yaw), k = Math.sin(s.yaw);
    const depth = dx * k + dz * c;
    return Math.abs(dx * c - dz * k) < s.half && depth > -4 && depth < 8;
  });
}
// grey forest
{
  const geo = new THREE.CylinderGeometry(0.5, 0.62, 1, 6, 6); geo.translate(0, 0.5, 0);
  const N = 300, inst = new THREE.InstancedMesh(geo, lam({ map: barkTex, color: 0xffffff }), N);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), col = new THREE.Color();
  const pts = [];
  for (let i = 0; i < N; i++) {
    let x, z, r, tries = 0;
    do { const a = R(0, Math.PI * 2); r = i < 60 ? R(16.5, 22) : R(18, 66); x = Math.sin(a) * r; z = Math.cos(a) * r; tries++; }
    while (tries < 20 && pts.some(p => Math.hypot(p[0] - x, p[1] - z) < 2.4));
    const stump = coppiced(x, z);
    pts.push([x, z, stump]);
    const rad = R(0.28, 0.78), h = R(24, 36);
    e.set(R(-0.04, 0.04), R(0, 6), R(-0.04, 0.04)); q.setFromEuler(e);
    m.compose(new V3(x, -0.3, z), q, new V3(rad * 2, stump ? 0.55 : h, rad * 2));
    inst.setMatrixAt(i, m); col.setScalar(R(0.62, 1.0)); inst.setColorAt(i, col);
    if (r < 34) COLS.push({ x, z, r: rad + 0.05 });
  }
  scene.add(inst);
  const standing = pts.filter(p => !p[2]);
  const tall = pts.map((p, i) => p[2] ? standing[i % standing.length] : p);
  // dead branches
  const bgeo = new THREE.BoxGeometry(0.09, 0.09, 1); bgeo.translate(0, 0, 0.5);
  const B = 260, bi = new THREE.InstancedMesh(bgeo, lam({ color: 0x5b5d5f }), B);
  for (let i = 0; i < B; i++) {
    const p = tall[(rnd() * tall.length) | 0], a = R(0, Math.PI * 2);
    e.set(R(-0.9, -0.2), a, 0, 'YXZ'); q.setFromEuler(e);
    m.compose(new V3(p[0] + Math.sin(a) * 0.3, R(3, 15), p[1] + Math.cos(a) * 0.3), q, new V3(R(0.6, 1.3), R(0.6, 1.3), R(0.8, 3.4)));
    bi.setMatrixAt(i, m);
  }
  scene.add(bi);
  // high grey foliage masses
  const fgeo = new THREE.IcosahedronGeometry(1, 0);
  const F = 120, fi = new THREE.InstancedMesh(fgeo, lam({ color: 0x55595c, flatShading: true }), F);
  for (let i = 0; i < F; i++) {
    const p = tall[(rnd() * tall.length) | 0];
    e.set(R(0, 3), R(0, 3), R(0, 3)); q.setFromEuler(e);
    m.compose(new V3(p[0] + R(-2, 2), R(10, 22), p[1] + R(-2, 2)), q, new V3(R(2, 4), R(1.2, 2.4), R(2, 4)));
    fi.setMatrixAt(i, m);
  }
  scene.add(fi);
  // rocks
  const rgeo = new THREE.DodecahedronGeometry(1, 0);
  const RK = 40, ri = new THREE.InstancedMesh(rgeo, lam({ map: stoneTex, color: 0x9a9c9c, flatShading: true }), RK);
  for (let i = 0; i < RK; i++) {
    const a = R(0, Math.PI * 2), r = i < 12 ? R(13, 16.5) : R(17, 45);
    e.set(R(0, 3), R(0, 3), R(0, 3)); q.setFromEuler(e); const s = R(0.25, 0.9);
    const x = Math.sin(a) * r, z = Math.cos(a) * r;
    // Keep decorative (non-colliding) boulders clear of the stair noses.
    const drift = coppiced(x, z) ? 1.8 : 1;
    m.compose(new V3(x * drift, s * 0.2, z * drift), q, new V3(s * R(1, 1.8), s * R(0.5, 0.9), s * R(1, 1.6)));
    ri.setMatrixAt(i, m);
  }
  scene.add(ri);
}
// cherry trees
const pinkMats = [lam({ map: pinkTex, color: 0xffffff, flatShading: true }), lam({ map: pinkTex, color: 0xf2d6dc, flatShading: true }), lam({ map: pinkTex, color: 0xe2b3bf, flatShading: true })];
const sakMat = lam({ map: sakBarkTex, color: 0xb8a8a4 });
const icoG = new THREE.IcosahedronGeometry(1, 0);
// One batch per taper per tree keeps frustum culling, instead of a draw per branch.
const strands = [], twigs = [], blooms = [];
function groveBatch(g, mat, nodes) {
  const mesh = new THREE.InstancedMesh(g, mat, nodes.length);
  nodes.forEach((m, i) => {
    m.updateMatrix(); mesh.setMatrixAt(i, m.matrix);
    if (m.userData.tint) mesh.setColorAt(i, m.userData.tint);
  });
  scene.add(mesh); return mesh;
}
function branchShape(taper) {
  const g = new THREE.CylinderGeometry(taper, 1, 1, 5);
  g.translate(0, 0.5, 0); g.rotateX(Math.PI / 2);
  return g;
}
const trunkShape = branchShape(0.8), twigShape = branchShape(0.65);
function seg(a, b, r0, r1) {
  const mm = new THREE.Object3D();
  mm.scale.set(r0, r0, a.distanceTo(b)); mm.position.copy(a); mm.lookAt(b);
  mm.userData.trunk = r1 > r0 * 0.7; twigs.push(mm);
}
function sakura(x, z, s, weeping) {
  let p = new V3(x, -0.1, z), r = 0.3 * s; const pts = [p];
  let dir = new V3(R(-0.25, 0.25), 1, R(-0.25, 0.25)).normalize();
  for (let k = 0; k < 4; k++) {
    const np = p.clone().addScaledVector(dir, R(1.0, 1.45) * s); seg(p, np, r, r * 0.8); r *= 0.8; p = np; pts.push(p);
    dir.add(new V3(R(-0.55, 0.55), 0.15, R(-0.55, 0.55))).normalize();
  }
  COLS.push({ x, z, r: 0.3 * s + 0.08 }); TREEPTS.push([x, z, s]);
  const tips = [p];
  for (let b = 0; b < 6; b++) {
    let q = pts[2 + (b % 3)].clone(), bd = new V3(R(-1, 1), R(0.25, 0.85), R(-1, 1)).normalize(), br = 0.16 * s;
    for (let j = 0; j < 2; j++) { const nq = q.clone().addScaledVector(bd, R(1.1, 1.9) * s); seg(q, nq, br, br * 0.65); br *= 0.65; q = nq; bd.y -= 0.3; bd.normalize(); }
    tips.push(q);
  }
  const blobs = [];
  for (const t of tips) for (let c = 0; c < 4; c++) {
    const mm = new THREE.Object3D(); mm.userData.tint = pinkMats[(rnd() * 3) | 0].color;
    mm.position.copy(t).add(new V3(R(-1, 1), R(-0.3, 0.8), R(-1, 1)).multiplyScalar(s));
    mm.scale.set(R(0.9, 1.6) * s, R(0.6, 1.1) * s, R(0.9, 1.6) * s); mm.rotation.set(R(0, 3), R(0, 3), R(0, 3));
    blooms.push(mm); blobs.push(mm.position);
  }
  groveBatch(icoG, pinkMats[0], blooms);
  groveBatch(trunkShape, sakMat, twigs.filter(m => m.userData.trunk));
  groveBatch(twigShape, sakMat, twigs.filter(m => !m.userData.trunk));
  blooms.length = twigs.length = 0;
  if (weeping) {
    for (let i = 0; i < 90; i++) {
      const o = blobs[(rnd() * blobs.length) | 0].clone().add(new V3(R(-1.2, 1.2), -0.3, R(-1.2, 1.2)));
      const len = Math.min(R(2, 4.6) * s, o.y - 0.5); if (len < 0.6) continue;
      const mm = new THREE.Object3D(); mm.position.copy(o); mm.scale.y = len;
      mm.userData.tint = pinkMats[(rnd() * 3) | 0].color; mm.userData.ph = R(0, 6);
      strands.push(mm);
    }
  }
}
[[9.5, -7.5, 1.05], [-10.5, -5.5, 1.0], [12.2, 4.5, 0.95], [-12, 6.8, 1.1], [5, 12.6, 1.0], [-5.6, 12.4, 0.92]].forEach(t => sakura(t[0], t[1], t[2], false));
sakura(0, -12.6, 1.5, true);
const tassels = groveBatch(new THREE.BoxGeometry(0.09, 1, 0.09).translate(0, -0.5, 0), pinkMats[0], strands);
tassels.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
tassels.computeBoundingSphere(); tassels.boundingSphere.radius += 0.55;

// stone lantern with a single warm light
{
  const st = lam({ map: stoneTex, color: 0xb0b0ac, flatShading: true }), x = 6.4, z = -12.2;
  const add = (g, y, ry = 0) => { const mm = new THREE.Mesh(g, st); mm.position.set(x, y, z); mm.rotation.y = ry; scene.add(mm); };
  add(new THREE.BoxGeometry(0.66, 0.16, 0.66), 0.08);
  add(new THREE.CylinderGeometry(0.12, 0.15, 0.82, 6), 0.57);
  add(new THREE.BoxGeometry(0.58, 0.1, 0.58), 1.02);
  add(new THREE.BoxGeometry(0.4, 0.34, 0.4), 1.24);
  add(new THREE.ConeGeometry(0.5, 0.34, 4), 1.58, Math.PI / 4);
  add(new THREE.SphereGeometry(0.08, 5, 4), 1.8);
  const glow = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.2), new THREE.MeshBasicMaterial({ color: 0xffb46a }));
  glow.position.set(x, 1.24, z); scene.add(glow);
  const glow2 = glow.clone(); glow2.rotation.y = Math.PI / 2; scene.add(glow2);
  const pl = lanternL = new THREE.PointLight(0xffa25a, 7, 9, 2); pl.position.set(x, 1.3, z); scene.add(pl);
  COLS.push({ x, z, r: 0.4 });
}
// grave planks
{
  const wm = lam({ map: woodTex, color: 0x9d9893 });
  for (let i = 0; i < 6; i++) {
    const h = R(1.3, 2.1), mm = new THREE.Mesh(new THREE.BoxGeometry(0.13, h, 0.025), wm);
    mm.position.set(-6.5 - i * 0.28, h / 2 - 0.05, -13.4 + i * 0.12); mm.rotation.set(R(-0.08, 0.08), 0.4, R(-0.1, 0.1)); scene.add(mm);
  }
  const sm = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.7, 0.3), lam({ map: stoneTex, color: 0x8f918f, flatShading: true }));
  sm.position.set(-8.6, 0.33, -12.6); sm.rotation.y = 0.5; scene.add(sm);
  COLS.push({ x: -7.3, z: -13.1, r: 0.9 });
}
// ground petals
{
  const g = new THREE.PlaneGeometry(0.075, 0.06); g.rotateX(-Math.PI / 2);
  const N = 3000, inst = new THREE.InstancedMesh(g, lam({ color: 0xffffff }), N);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color();
  for (let i = 0; i < N; i++) {
    let x, z;
    if (i < 2200) { const t = TREEPTS[i % TREEPTS.length], a = R(0, 7), r = Math.abs(R(0, 1) + R(0, 1) + R(0, 1) - 1.5) * 3.2 * t[2]; x = t[0] + Math.sin(a) * r; z = t[1] + Math.cos(a) * r; }
    else { const a = R(0, 7), r = Math.sqrt(R(0, 1)) * 15; x = Math.sin(a) * r; z = Math.cos(a) * r; }
    q.setFromEuler(new THREE.Euler(0, R(0, 6), 0));
    m.compose(new V3(x, 0.012 + R(0, 0.008), z), q, new V3(1, 1, 1)); inst.setMatrixAt(i, m);
    const k = rnd(); col.setRGB(0.72, k < 0.15 ? 0.45 : 0.55 + R(0, 0.08), k < 0.15 ? 0.46 : 0.6); if (k > 0.93) col.setRGB(0.55, 0.45, 0.42);
    inst.setColorAt(i, col);
  }
  scene.add(inst);
}
// god rays (modern flair)
{
  const mat = rayMatG = new THREE.MeshBasicMaterial({ map: rayTex(), color: 0xd9d3c9, transparent: true, opacity: 0.085, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  [[-3, -4, 1.2], [4, -1, 0.9], [-1, 5, 1.5], [7, -9, 1.0], [-8, 2, 0.8]].forEach(([x, z, w]) => {
    const mm = new THREE.Mesh(new THREE.CylinderGeometry(0.5 * w, 2.4 * w, 26, 10, 1, true), mat);
    mm.position.set(x - 3.2, 11, z + 1.6); mm.rotation.set(0.12, 0, 0.26); scene.add(mm);
  });
}
// drifting mist
const mists = [];
{
  const st = softTex();
  for (let i = 0; i < 20; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: st, color: 0xb2b7bc, transparent: true, opacity: R(0.1, 0.2), depthWrite: false }));
    const a = R(0, 7), r = R(5, 24); sp.position.set(Math.sin(a) * r, R(0.4, 2.2), Math.cos(a) * r);
    sp.scale.set(R(7, 14), R(2, 3.6), 1); sp.userData = { a, r, s: R(0.01, 0.03) * (rnd() < 0.5 ? -1 : 1) };
    scene.add(sp); mists.push(sp);
  }
}

// ---------- falling petals ----------
const petals = (() => {
  const N = 650, g = new THREE.PlaneGeometry(0.07, 0.05);
  const mesh = new THREE.InstancedMesh(g, lam({ color: 0xf3c9d3, emissive: 0x3a2328, side: THREE.DoubleSide }), N);
  mesh.frustumCulled = false; scene.add(mesh);
  const P = [];
  const reset = (p, top) => { const a = Math.random() * 7, r = Math.sqrt(Math.random()) * 18; p.x = Math.sin(a) * r; p.z = Math.cos(a) * r; p.y = top ? rand(5, 9.5) : rand(0, 9); p.vx = 0; p.vy = -rand(0.35, 0.8); p.vz = 0; p.ph = rand(0, 7); p.rest = 0; p.burst = false; };
  for (let i = 0; i < N; i++) { const p = {}; reset(p, false); P.push(p); }
  const d = new THREE.Object3D(); let bi = 0;
  return {
    update(dt, t) {
      const wx = Math.sin(t * 0.13) * 0.5 + 0.35, wz = Math.cos(t * 0.09) * 0.3;
      for (let i = 0; i < N; i++) {
        const p = P[i];
        if (p.rest > 0) { p.rest -= dt; if (p.rest <= 0) reset(p, true); }
        else {
          if (p.burst) { p.vy -= 3.2 * dt; p.vx *= 1 - 1.6 * dt; p.vz *= 1 - 1.6 * dt; if (p.vy < -0.7) { p.vy = -0.7; p.burst = false; } }
          p.x += (p.vx + wx + Math.sin(t * 1.3 + p.ph) * 0.35) * dt; p.y += p.vy * dt; p.z += (p.vz + wz + Math.cos(t * 1.1 + p.ph) * 0.35) * dt;
          if (p.y < 0.015) { p.y = 0.015; p.rest = rand(2, 7); }
        }
        d.position.set(p.x, p.y, p.z);
        if (p.rest > 0) d.rotation.set(-Math.PI / 2, 0, p.ph); else d.rotation.set(t * 2.1 + p.ph, t * 1.7 + p.ph * 2, p.ph);
        d.updateMatrix(); mesh.setMatrixAt(i, d.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
    burst(x, y, z, n) {
      for (let k = 0; k < n; k++) { const p = P[bi++ % N]; p.x = x + rand(-0.3, 0.3); p.y = y + rand(-0.3, 0.5); p.z = z + rand(-0.3, 0.3); p.vx = rand(-2.5, 2.5); p.vy = rand(0.5, 3); p.vz = rand(-2.5, 2.5); p.rest = 0; p.burst = true; }
    }
  };
})();

// Beyond the arena: the old mountain approach. Broken flagstones are flush
// with the clearing; all vertical silhouettes lie outside the play radius.
const approach = (() => {
  const ash = 0x26202a, oxblood = 0xa53c28, seal = 0x77231f, brass = 0xbb8150;
  const beams = [], posts = [], shades = [], stones = [], charms = [];
  const glow = new THREE.SpriteMaterial({ map: softTex(), color: 0xff7f30, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false });
  const lamp = new THREE.MeshBasicMaterial({ color: 0xffaf55 });
  const gate = (x, z, yaw, s) => {
    const root = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, 0, z).scale(new V3(s, s, s));
    function piece(set, tint, u, v, w, width, height, depth, roll = 0, turn = 0) {
      const o = new THREE.Object3D();
      o.position.set(u, v, w); o.rotation.set(0, turn, roll); o.scale.set(width, height, depth);
      o.applyMatrix4(root); o.userData.tint = new THREE.Color(tint); set.push(o); return o;
    }
    for (const d of [-1, 1]) {
      piece(posts, oxblood, d * 2.15, 2.12, 0, 0.22, 4.55, 0.22, d * 0.037);
      piece(posts, ash, d * 2.21, 0.23, 0, 0.26, 0.74, 0.26);
      piece(posts, brass, d * 2.21, 0.61, 0, 0.254, 0.055, 0.254);
      piece(beams, ash, d * 2.08, 4.05, 0, 0.65, 0.14, 0.65);
      piece(beams, seal, d * 2.93, 4.32, 0, 1.22, 0.31, 0.54, d * 0.135);
      piece(beams, ash, d * 3.03, 4.57, 0, 1.48, 0.18, 0.78, d * 0.135);
      // Twisted straw rope and folded paper streamers
      piece(beams, brass, d * 1.04, 2.93, 0.16, 2.2, 0.075, 0.08, d * 0.19);
      for (let i = 0; i < 2; i++) {
        const u = d * (0.32 + i * 0.64);
        const tag = piece(charms, 0xe9dacc, u, 2.8 + Math.abs(u) * 0.19, 0.16, 0.105, 0.38, 0.036, d * 0.13);
        tag.userData.phase = u * 2 + x;
      }
      // A chain of lanterns receding into the fog
      for (let i = 0; i < 3; i++) {
        const u = d * (i ? 2 : 1.59), v = i ? 1.49 : 2.48, w = -i * 3.4;
        if (i) piece(posts, ash, u, 0.55, w, 0.075, 1.55, 0.075);
        else piece(posts, ash, u, 3.06, w, 0.018, 0.68, 0.018);
        const l = piece(shades, 0xffffff, u, v, w, 0.19, 0.54, 0.19);
        for (const top of [-1, 1]) piece(posts, ash, u, v + top * 0.28, w, 0.16, 0.055, 0.16);
        piece(posts, seal, u, v, w, 0.2, 0.035, 0.2);
        if (!i) {
          const halo = new THREE.Sprite(glow); halo.position.copy(l.position); halo.scale.setScalar(2.15 * s); scene.add(halo);
        }
      }
    }
    piece(beams, oxblood, 0, 4.24, 0, 4.74, 0.31, 0.54);
    piece(beams, ash, 0, 4.47, 0, 4.69, 0.18, 0.78);
    piece(beams, oxblood, 0, 3.44, 0, 5.84, 0.21, 0.28);
    piece(beams, brass, 0, 3.87, 0.19, 0.56, 0.88, 0.19);
    piece(beams, ash, 0, 3.87, 0.25, 0.49, 0.8, 0.12);
    piece(beams, brass, 0, 3.87, 0.32, 0.16, 0.16, 0.03, Math.PI / 4);
    // Stagger the seams along the approach, with gaps where the path wears away.
    for (let row = 0; row < 27; row++) for (let col = -1; col <= 1; col++) {
      const n = Math.sin(row * 78 + col * 16 + x);
      if (row > 11 && n * 9 + row > 24) continue;
      piece(stones, n > 0 ? 0xb5adaa : 0x968e8d, col * 1.13 + n * 0.04, -0.024, row * 0.73, 1.04 + n * 0.06, 0.066, 0.66 + n * 0.032, 0, 0.035 * n);
    }
  };
  gate(-8.5, -16.4, 0.48, 1);
  gate(15.8, 8.6, -2.07, 0.88);
  const wood = lam({ flatShading: true });
  groveBatch(new THREE.BoxGeometry(), wood, beams);
  groveBatch(new THREE.CylinderGeometry(0.94, 1, 1, 8), wood, posts);
  groveBatch(new THREE.CylinderGeometry(1, 1, 1, 8), lamp, shades);
  groveBatch(new THREE.BoxGeometry(), lam({ map: stoneTex }), stones);
  const tags = groveBatch(new THREE.BoxGeometry().translate(0, -0.5, 0), wood, charms);
  return t => {
    glow.opacity = (0.29 + ENV.moon * 0.24) * (1 + 0.065 * Math.sin(t * 11));
    lamp.color.setRGB(1, 0.36 + Math.sin(t * 8) * 0.035, 0.08);
    for (let i = 0; i < charms.length; i++) {
      const tag = charms[i];
      tag.rotation.z = Math.sin(t * 2.3 + tag.userData.phase) * 0.26 + Math.sin(t * 1.4) * 0.31;
      tag.updateMatrix(); tags.setMatrixAt(i, tag.matrix);
    }
    tags.instanceMatrix.needsUpdate = true;
  };
})();

// The two sanctuaries. Bake the joinery, steps and flared roofs into one
// vertex-coloured mesh per site, plus one for the lit screens. No extra lights.
const shrineLight = (() => {
  const patina = ptex(32, 32, (x, y) => {
    const v = 186 + vn(x / 8, y / 4, 8, 41) * 42 + vn(x, y, 32, 73) * 26;
    return [v, v, v];
  });
  const shell = lam({ vertexColors: true, flatShading: true, map: patina, side: THREE.DoubleSide });
  const paper = ps1(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  const halo = new THREE.MeshBasicMaterial({ color: 0xff6a24, map: softTex(), transparent: true,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true });
  const shoulder = new THREE.CylinderGeometry(0.25, 0.5, 1, 8);
  const cube = new THREE.BoxGeometry(), drum = new THREE.CylinderGeometry(0.5, 0.5, 1, 8);
  const c = new THREE.Color(), p = new V3(), mat = new THREE.Matrix4();
  const ink = 0x211c27, wood = 0x4f322d, red = 0x963c31, gold = 0xd79c59;
  function build(site) {
    const { tower } = site, lights = [];
    const solid = { xyz: [], uv: [], rgb: [] }, lit = { xyz: [], uv: [], rgb: [] };
    function point(dst, x, y, z, u, v) {
      dst.xyz.push(x, y, z); dst.uv.push(u, v); dst.rgb.push(c.r, c.g, c.b);
    }
    function block(tint, x, y, z, w, h, d, shape = cube, pitch = 0, dst = solid) {
      mat.makeRotationX(pitch).scale(p.set(w, h, d)).setPosition(x, y, z);
      const { position, uv } = shape.attributes;
      c.setHex(tint);
      for (const i of shape.index.array) {
        p.fromBufferAttribute(position, i).applyMatrix4(mat);
        point(dst, p.x, p.y, p.z, uv.getX(i), uv.getY(i));
      }
    }
    function glow(x, y, z, w, h, d, tint, shape = cube) {
      block(tint, x, y, z, w, h, d, shape, 0, lit);
    }
    function panel(tint, a, b, d, e = null) {
      c.setHex(tint);
      point(solid, ...a, 0, 0); point(solid, ...b, 1, 0); point(solid, ...d, 1, 1);
      if (!e) return;
      point(solid, ...a, 0, 0); point(solid, ...d, 1, 1); point(solid, ...e, 0, 1);
    }
    // A broad hipped roof. The lower pitches turn back up at the corners.
    // Share each seam exactly; offset strips would flicker on the PS1 grid.
    function roof(y, w, d, rise) {
      const ridge = w * 0.43;
      const edge = (u, t, side, end) => {
        const lift = 0.61 * t * t * Math.pow(Math.abs(u), 4);
        const x = (1 - t) * ridge + w * t;
        return [side ? x * end : x * u, y + rise * (1 - t) ** 2 + lift, d * t * (side ? u : end)];
      };
      for (const side of [true, false]) for (const end of [-1, 1]) {
        const n = side ? 8 : 16;
        for (let i = 0; i < n; i++) {
          const u = i * 2 / n - 1, v = (i + 1) * 2 / n - 1;
          let a = edge(u, 0, side, end), b = edge(v, 0, side, end);
          for (const t of [0.28, 0.64, 1]) {
            const l = edge(u, t, side, end), r = edge(v, t, side, end);
            const slate = i % 2 ? 0x3e3d4b : 0x30303d;
            if (side && t === 0.28) panel(slate, a, r, l);
            else panel(slate, a, b, r, l);
            a = l; b = r;
          }
          for (const [thick, tint] of [[0.15, ink], [0.075, gold], [0.17, red]]) {
            const l = [a[0], a[1] - thick, a[2]], r = [b[0], b[1] - thick, b[2]];
            panel(tint, a, b, r, l); a = l; b = r;
          }
          panel(wood, a, b, [0, y - 0.08, 0]);
        }
      }
      block(ink, 0, y + rise, 0, ridge * 2 + 0.48, 0.23, 0.34);
      for (const s of [-1, 1]) {
        block(gold, s * (ridge + 0.12), y + rise + 0.06, 0, 0.12, 0.4, 0.37);
        for (const f of [-1, 1]) block(gold, s * w, y + 0.54, f * d, 0.18, 0.38, 0.18, drum);
      }
    }
    function lantern(x, y, z) {
      lights.push([x, y, z + 0.28]);
      glow(x, y, z, 0.45, 0.72, 0.45, 0xffa455, drum);
      if (y > 3) block(wood, x, 4.38, z, 0.054, 0.65, 0.054);
      for (const s of [-1, 1]) block(ink, x, y + s * 0.36, z, 0.4, 0.11, 0.4, drum);
      block(red, x, y, z, 0.48, 0.085, 0.48, drum);
    }
    function screens(w, y, h, z, bays) {
      for (let i = 0; i < bays; i++) {
        const step = w * 2 / bays, x = -w + (i + 0.5) * step;
        glow(x, y, z, step - 0.12, h, 0.12, [0xd17846, 0xffc28d, 0xe59a57][i % 3]);
        block(ink, x, y, z + 0.07, 0.065, h, 0.11);
      }
      for (const v of [-0.27, 0.27]) block(wood, 0, y + v * h, z + 0.09, w * 2, 0.08, 0.11);
    }
    // The front steps stop outside radius 16, beyond the playable ring.
    const width = tower ? 3.45 : 6.35, lip = tower ? 2.7 : 3.8;
    const stair = tower ? 1.5 : 2.18;
    block(0x656570, 0, 0.18, 0, width * 2, 2.2, lip * 2);
    block(0x99938c, 0, 1.34, 0, width * 2 + 0.3, 0.22, lip * 2 + 0.24);
    for (let i = 0; i < 8; i++) {
      const z = lip + 0.25 + i * 0.49, y = 1.39 - i * 0.172;
      block(i % 2 ? 0x938e8b : 0xa39a93, 0, y - 0.61, z, stair * 2, 1.22, 0.505);
      for (const s of [-1, 1]) {
        const x = s * (stair + 0.19);
        block(i % 2 ? 0x6a686a : 0x797673, x, y - 0.54, z, 0.4, 1.52, 0.5);
        if (i % 4 === 3) {
          block(ink, x, y + 0.58, z, 0.145, 0.83, 0.145);
          lantern(x, y + 1.32, z);
        }
      }
    }
    for (const s of [-1, 1]) {
      block(wood, s * (stair + 0.19), 1.71, lip + 1.98, 0.13, 0.15, 4.3, cube, 0.337);
      for (const f of [-1, 1]) {
        const x = (width - 0.87) * s, z = (lip - 0.76) * f;
        block(red, x, 3.01, z, 0.36, 3.25, 0.36, drum);
        block(ink, x, 1.76, z, 0.48, 0.65, 0.48, drum);
        block(gold, x, 2.09, z, 0.46, 0.11, 0.46, drum);
        block(wood, x, 4.21, z, 0.82, 0.38, 0.84);
        block(red, x, 4.47, z, 1.24, 0.2, 1.18);
      }
      block(red, 0, 4.38, s * (lip - 0.76), 2 * width, 0.31, 0.35);
      for (const height of [1.73, 2.13]) {
        block(red, s * (width + stair) / 2, height, lip, width - stair, 0.11, 0.14);
        block(red, s * width, height, 0, 0.14, 0.11, lip * 2);
      }
      for (let i = 0; i <= 4; i++) {
        const x = s * (stair + (width - stair) * i / 4);
        block(wood, x, 1.81, lip, 0.13, 0.92, 0.14);
      }
      lantern(s * (width - 1.22), 3.76, lip);
    }
    if (tower) {
      // Open belfry: bronze shoulder, flared lip, and clasp.
      block(ink, 0, 4.24, 0, 0.22, 0.9, 0.22);
      block(0xb19360, 0, 3.76, 0, 1.48, 0.48, 1.48, shoulder);
      block(0x586153, 0, 3.05, 0, 1.58, 1.28, 1.58, drum);
      for (const v of [3.51, 2.83, 2.47]) block(gold, 0, v, 0, 1.65, 0.09, 1.65, drum);
      block(0x424337, 0, 2.34, 0, 1.88, 0.22, 1.88, drum);
      // Tied rope and folded paper under the beam, just above the bell lip.
      block(gold, -0.75, 3.15, 0.69, 0.095, 2.45, 0.095);
      block(red, -0.75, 2.1, 0.69, 0.19, 0.16, 0.19, drum);
      block(0xe0b989, -0.75, 1.88, 0.69, 0.24, 0.32, 0.24, shoulder);
      roof(4.79, 4.3, 3.72, 1.61);
    } else {
      block(wood, 0, 3.04, -0.5, 10.1, 3.24, 5);
      screens(4.92, 3.03, 1.85, 2.05, 8);
      block(ink, 0, 2.82, 2.2, 2.57, 2.82, 0.25);
      for (const s of [-1, 1]) {
        block(0x76332d, s * 0.58, 2.77, 2.35, 1.09, 2.51, 0.14);
        block(gold, s * 0.23, 2.79, 2.46, 0.21, 0.21, 0.06);
        block(red, s * 1.55, 3.01, 3.02, 0.31, 3.25, 0.31);
        lantern(s * 2.04, 3.76, 3.39);
      }
      // Moon seal over the lintel and stepped brackets under the eaves.
      block(gold, 0, 4.14, 3.3, 1.28, 0.68, 0.12);
      block(ink, 0, 4.14, 3.39, 1.19, 0.59, 0.12);
      block(gold, 0, 4.14, 3.46, 0.43, 0.045, 0.43, drum, Math.PI / 2);
      block(ink, 0.1, 4.21, 3.49, 0.32, 0.045, 0.32, drum, Math.PI / 2);
      for (let i = -4; i <= 4; i++) block(red, i * 1.39, 4.31, 3.52, 0.18, 0.24, 1.39);
      roof(4.8, 7.15, 4.44, 1.76);
      block(ink, 0, 6.55, -0.18, 7.35, 2.84, 4.1);
      screens(3.35, 6.96, 1.04, 1.94, 6);
      block(red, 0, 7.59, 2.1, 7.78, 0.26, 0.41);
      roof(7.98, 5.38, 3.27, 1.66);
    }
    const halos = new THREE.InstancedMesh(new THREE.PlaneGeometry(2.4, 2.4), halo, lights.length);
    lights.forEach((v, i) => halos.setMatrixAt(i, mat.makeTranslation(...v)));
    halos.position.set(site.x, 0, site.z); halos.rotation.y = site.yaw;
    scene.add(halos);
    for (const dst of [solid, lit]) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(dst.xyz, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(dst.rgb, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(dst.uv, 2));
      g.computeVertexNormals();
      const mesh = new THREE.Mesh(g, dst === lit ? paper : shell);
      mesh.position.set(site.x, 0, site.z); mesh.rotation.y = site.yaw;
      scene.add(mesh);
    }
  }
  precincts.forEach(build);
  return t => {
    // Paper warms as the watch lamps come on. Avoid a light per window.
    const k = 0.52 + ENV.lamp * 0.047 + Math.sin(t * 5.7) * 0.025;
    paper.color.setRGB(k, k * 0.9, k * 0.82);
    halo.opacity = (0.11 + 0.17 * ENV.moon) * (1 + 0.055 * Math.sin(t * 7));
  };
})();

// ---------- watches: time of day across the run ----------
const PHASES = [
  { k: '昼', name: 'the grey afternoon', fog: 0x83969e, den: 0.032, sky: 0xc1d4e4, gnd: 0x4c3a3b, hemi: 2.45, sun: 0xffe6c6, sunI: 2.35, sunP: [-10, 14, 5], ray: 0.085, mist: 0xb2b7bc, lamp: 7, fly: 0, moon: 0 },
  { k: '夕', name: 'dusk', fog: 0xa17c76, den: 0.036, sky: 0xe2c3ad, gnd: 0x42343e, hemi: 2.25, sun: 0xff9a62, sunI: 2.85, sunP: [-14, 6, 4], ray: 0.12, mist: 0xb8a69c, lamp: 10, fly: 0.35, moon: 0 },
  { k: '夜', name: 'the night watch', fog: 0x30435e, den: 0.043, sky: 0x829dc0, gnd: 0x352c36, hemi: 1.95, sun: 0xbbd8ff, sunI: 1.95, sunP: [6, 14, -8], ray: 0.045, mist: 0x46506a, lamp: 20, fly: 1, moon: 1 },
  { k: '暁', name: 'dawn', fog: 0xba969f, den: 0.038, sky: 0xe8c6cc, gnd: 0x36302f, hemi: 2.45, sun: 0xffcab3, sunI: 2.35, sunP: [12, 5, -6], ray: 0.13, mist: 0xd2c0c4, lamp: 5, fly: 0.15, moon: 0.25 },
];
const BLACKWOOD = { k:'夜', name:'the grey wood after dark', fog:0x263645, den:.048,
  sky:0x8eacc8, gnd:0x4c3538, hemi:1.75, sun:0xaecfff, sunI:2.55, sunP:[-7,10,-12],
  ray:.10, mist:0x64879a, lamp:25, fly:.78, moon:1 };
const ENV = (() => { const p = BLACKWOOD; return { fog: new THREE.Color(p.fog), den: p.den, sky: new THREE.Color(p.sky), gnd: new THREE.Color(p.gnd), hemi: p.hemi, sun: new THREE.Color(p.sun), sunI: p.sunI, sunP: new V3(...p.sunP), ray: p.ray, mist: new THREE.Color(p.mist), lamp: p.lamp, fly: p.fly, moon: p.moon }; })();
let phaseI = 0, envSnap = false;
function setPhase(i, instant) { phaseI = i; if (instant) envSnap = true; }
const fireflies = (() => {
  const N = 80, pos = new Float32Array(N * 3), ph = [];
  for (let i = 0; i < N; i++) { const a = Math.random() * 7, r = Math.sqrt(Math.random()) * 15; ph.push({ a, r, y: rand(0.3, 2.6), s: rand(0.2, 0.6), o: rand(0, 7) }); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({ color: 0xdfffb0, size: 2, sizeAttenuation: false, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; scene.add(pts);
  return { m, update(t) { for (let i = 0; i < N; i++) { const q = ph[i]; pos[i * 3] = Math.sin(q.a + t * q.s * 0.2) * q.r + Math.sin(t * 0.7 + q.o) * 0.4; pos[i * 3 + 1] = q.y + Math.sin(t * 0.9 + q.o) * 0.3; pos[i * 3 + 2] = Math.cos(q.a + t * q.s * 0.2) * q.r + Math.cos(t * 0.5 + q.o) * 0.4; } g.attributes.position.needsUpdate = true; } };
})();
const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color: 0xe4ebf6, transparent: true, opacity: 0, depthWrite: false, fog: false }));
moon.position.set(34, 30, -52); moon.scale.setScalar(14); scene.add(moon);
function updateEnv(rdt, t) {
  const P = mode==='title' || !watchRun ? BLACKWOOD : PHASES[phaseI], k = envSnap ? 1 : 1 - Math.exp(-0.45 * rdt); envSnap = false;
  ENV.fog.lerp(_cE.setHex(P.fog), k); ENV.sky.lerp(_cE.setHex(P.sky), k); ENV.gnd.lerp(_cE.setHex(P.gnd), k); ENV.sun.lerp(_cE.setHex(P.sun), k); ENV.mist.lerp(_cE.setHex(P.mist), k);
  ENV.sunP.lerp(_vE.set(...P.sunP), k);
  for (const key of ['den', 'hemi', 'sunI', 'ray', 'lamp', 'fly', 'moon']) ENV[key] += (P[key] - ENV[key]) * k;
  scene.fog.color.copy(ENV.fog); scene.background.copy(ENV.fog); scene.fog.density = ENV.den;
  hemiL.color.copy(ENV.sky); hemiL.groundColor.copy(ENV.gnd); hemiL.intensity = ENV.hemi;
  sun.color.copy(ENV.sun); sun.intensity = ENV.sunI; sun.position.copy(ENV.sunP);
  if (rayMatG) rayMatG.opacity = ENV.ray;
  if (lanternL) lanternL.intensity = ENV.lamp * (0.92 + Math.sin(t * 13) * 0.04 + Math.sin(t * 7.3) * 0.04);
  for (const m of mists) m.material.color.copy(ENV.mist);
  fireflies.m.opacity = ENV.fly * (0.6 + Math.sin(t * 3) * 0.25); fireflies.update(t);
  moon.material.opacity = ENV.moon * 0.75; approach(t); shrineLight(t);
  const ember=.93+.045*Math.sin(t*8.2)+.025*Math.cos(t*17);
  const titleLight=mode==='title';
  openingLantern.visible = titleLight && !light3D;
  openingLantern.intensity = titleLight ? 18*ember : 0;
  if (light3D && lanternL) {
    lanternL.position.set(titleLight ? 2.45 : 6.4,titleLight ? 1.5 : 1.3,titleLight ? -5.48 : -12.2);
    if(titleLight) lanternL.intensity=18*ember;
  }
  openingFlame.visible = openingPost.visible = openingCap.visible = openingHalo.visible = titleLight;
  openingHalo.material.opacity = (.19+.12*ENV.moon)*ember;
  if(groundHaze){
    const u=groundHaze.material.uniforms;
    u.t.value=t; u.strength.value=mode==='title' ? .38 : .16+.19*ENV.moon;
    u.shade.value.copy(ENV.mist).multiplyScalar(1.17);
  }
}
const _cE = new THREE.Color(), _vE = new V3();
const openingLantern = new THREE.PointLight(0xff9a52,0,7.5,2);
openingLantern.position.set(2.45,1.5,-5.48); scene.add(openingLantern);
const openingFlame = new THREE.Mesh(
  new THREE.CylinderGeometry(.095,.075,.29,5),
  new THREE.MeshBasicMaterial({color:0xffbd73}));
openingFlame.position.set(2.64,.98,-6.25); scene.add(openingFlame);
const openingPost = new THREE.Mesh(new THREE.CylinderGeometry(.075,.12,.87,5),lam({color:0x473633}));
openingPost.position.set(2.64,.44,-6.25); scene.add(openingPost);
const openingCap = new THREE.Mesh(new THREE.ConeGeometry(.20,.17,4),lam({color:0x473633}));
openingCap.position.set(2.64,1.19,-6.25); openingCap.rotation.y=.78; scene.add(openingCap);
const openingHalo = new THREE.Sprite(new THREE.SpriteMaterial({
  map:softTex(),color:0xff9c4c,transparent:true,opacity:.22,blending:THREE.AdditiveBlending,depthWrite:false
}));
openingHalo.position.copy(openingFlame.position); openingHalo.scale.set(1.85,1.45,1);
scene.add(openingHalo);
// Two textured strata over the gravel, fading before the camera and
// below waist height. Standard only; Light keeps the existing mist sprites.
const groundHaze = !light3D && new THREE.Mesh(new THREE.PlaneGeometry(74,74).rotateX(-Math.PI/2),new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,side:THREE.DoubleSide,
  uniforms:{t:{value:0}, shade:{value:new THREE.Color()}, strength:{value:0}},
  vertexShader:`varying vec3 wp; void main(){ vec4 w=modelMatrix*vec4(position,1.); wp=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader:`
    varying vec3 wp; uniform float t,strength; uniform vec3 shade;
    float h(vec2 p){return fract(sin(dot(p,vec2(23.13,71.81)))*7301.39);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
      return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
    void main(){
      vec2 p=wp.xz*vec2(.34,.67)+vec2(t*.31,-t*.07);
      float a=smoothstep(.35,.78,n(p)*.69+n(p*2.35-t*.06)*.31);
      float d=distance(wp,cameraPosition);
      gl_FragColor=vec4(shade,a*strength*smoothstep(3.,10.,d)*(1.-smoothstep(24.,36.,d)));
    }`
}));
if(groundHaze){ groundHaze.position.y=.30; scene.add(groundHaze); }

// ---------- particles: blood + sparks ----------
class Parts {
  constructor(n, color, size, additive, gravity, life) {
    this.n = n; this.g = gravity; this.life0 = life; this.i = 0;
    this.p = new Float32Array(n * 3).fill(-100); this.v = new Float32Array(n * 3); this.l = new Float32Array(n);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(this.p, 3));
    this.pts = new THREE.Points(geo, new THREE.PointsMaterial({ color, size, sizeAttenuation: false, transparent: additive, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: !additive }));
    this.pts.frustumCulled = false; scene.add(this.pts);
  }
  emit(o, count, spd, dirv, up) {
    for (let k = 0; k < count; k++) {
      const j = (this.i++ % this.n) * 3;
      this.p[j] = o.x; this.p[j + 1] = o.y; this.p[j + 2] = o.z;
      this.v[j] = rand(-1, 1) * spd + (dirv ? dirv.x * spd * 1.5 : 0); this.v[j + 1] = rand(-0.3, 1) * spd + up; this.v[j + 2] = rand(-1, 1) * spd + (dirv ? dirv.z * spd * 1.5 : 0);
      this.l[j / 3] = this.life0 * rand(0.6, 1.2);
    }
  }
  update(dt) {
    for (let i = 0; i < this.n; i++) {
      if (this.l[i] <= 0) continue; const j = i * 3;
      this.l[i] -= dt;
      if (this.p[j + 1] > 0.02) { this.v[j + 1] -= this.g * dt; this.p[j] += this.v[j] * dt; this.p[j + 1] += this.v[j + 1] * dt; this.p[j + 2] += this.v[j + 2] * dt; if (this.p[j + 1] < 0.02) this.p[j + 1] = 0.02; }
      if (this.l[i] <= 0) this.p[j + 1] = -100;
    }
    this.pts.geometry.attributes.position.needsUpdate = true;
  }
}
const blood = new Parts(500, 0x5e0d12, 2, false, 9, 10);
const sparks = new Parts(120, 0xfff0c8, 2, true, 6, 0.35);

// ---------- audio ----------
let AC = null, master = null, NOISE = null;
function initAudio() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  master = AC.createGain(); master.gain.value = 0.8; master.connect(AC.destination);
  NOISE = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); const d = NOISE.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const src = AC.createBufferSource(); src.buffer = NOISE; src.loop = true;
  const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 380;
  const wg = AC.createGain(); wg.gain.value = 0.09; src.connect(lp).connect(wg).connect(master); src.start();
  const lfo = AC.createOscillator(); lfo.frequency.value = 0.07; const lg = AC.createGain(); lg.gain.value = 230; lfo.connect(lg).connect(lp.frequency); lfo.start();
  for (const f of [55, 82.4, 110.2]) { const o = AC.createOscillator(); o.frequency.value = f; const g = AC.createGain(); g.gain.value = 0.016; o.connect(g).connect(master); o.start(); }
}
function nz(dur, type, f0, f1, q, vol, delay = 0) {
  if (!AC) return; const t = AC.currentTime + delay;
  const s = AC.createBufferSource(); s.buffer = NOISE; const f = AC.createBiquadFilter(); f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = AC.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.2); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(master); s.start(t, Math.random()); s.stop(t + dur + 0.05);
}
function tone(f, dur, vol, type = 'sine', delay = 0, f1) {
  if (!AC) return; const t = AC.currentTime + delay;
  const o = AC.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = AC.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.05);
}
const SFX = {
  swing: () => nz(0.26, 'bandpass', 500, 2800, 1.3, 0.32),
  dodge: () => { nz(0.22, 'lowpass', 1400, 300, 0.7, 0.22); nz(0.1, 'bandpass', 700, 300, 1, 0.12, 0.12); },
  clash: () => { [1320, 1987, 2710, 3530, 4410].forEach((f, i) => tone(f * rand(0.97, 1.03), 0.9 - i * 0.13, 0.07, 'triangle')); nz(0.08, 'highpass', 3000, 6000, 0.7, 0.4); },
  block: () => { [880, 1510, 2390].forEach((f, i) => tone(f * rand(0.98, 1.02), 0.5 - i * 0.1, 0.06, 'triangle')); nz(0.06, 'bandpass', 2400, 1400, 1, 0.3); },
  cut: () => { nz(0.35, 'lowpass', 2600, 280, 0.8, 0.6); tone(120, 0.32, 0.35, 'sine', 0, 42); },
  kill: () => { SFX.cut(); tone(55, 1.8, 0.25, 'sine', 0.05, 33); nz(1.6, 'lowpass', 900, 110, 0.5, 0.18, 0.1); },
  bell: () => { tone(392, 3.4, 0.07); tone(588.5, 2.8, 0.045); tone(790, 2.0, 0.025); },
  stance: () => nz(0.09, 'bandpass', 1800, 900, 3, 0.07),
  rise: () => { nz(0.9, 'lowpass', 500, 120, 0.6, 0.25); tone(70, 0.9, 0.15, 'sawtooth', 0.1, 45); },
  roar: (v = 1) => { nz(1.6, 'bandpass', 300, 120, 0.8, 0.5 * v); tone(90, 1.5, 0.22 * v, 'sawtooth', 0, 55); tone(134, 1.3, 0.12 * v, 'sawtooth', 0.05, 70); },
  fire: () => { nz(1.6, 'lowpass', 2200, 600, 0.5, 0.45); nz(1.4, 'bandpass', 900, 400, 0.6, 0.25, 0.1); },
  draw: () => { tone(180, 0.7, 0.05, 'sawtooth', 0, 320); nz(0.5, 'bandpass', 900, 1600, 6, 0.05); },
  loose: () => { nz(0.16, 'bandpass', 1800, 500, 1.2, 0.35); tone(240, 0.25, 0.12, 'triangle', 0, 110); },
  slam: () => { nz(0.5, 'lowpass', 500, 60, 0.6, 0.9); tone(70, 0.6, 0.5, 'sine', 0, 28); },
  kiai: () => { tone(220, 0.5, 0.18, 'sawtooth', 0, 520); nz(0.5, 'bandpass', 700, 3600, 1.1, 0.5, 0.05); tone(60, 1.2, 0.3, 'sine', 0.12, 30); },
  smoke: () => { nz(0.35, 'lowpass', 1800, 200, 0.6, 0.3); tone(520, 0.12, 0.05, 'triangle', 0, 180); },
  boon: () => { tone(523, 1.4, 0.06); tone(784, 1.6, 0.05, 'sine', 0.12); tone(1046, 1.8, 0.035, 'sine', 0.24); },
  raise: () => { tone(294, 1.6, 0.07); tone(440, 1.8, 0.06, 'sine', 0.15); tone(587, 2.0, 0.05, 'sine', 0.3); },
};

// ---------- live tuning ----------
const TUNE_DEF = [
  ['atkSpeed', 'Attack tempo (×, lower is faster)', 0.6, 1.6, 0.01, 1], ['reach', 'Blade reach (×)', 0.7, 1.3, 0.01, 1], ['lunge', 'Lunge distance (×)', 0, 2, 0.05, 1],
  ['parryWin', 'Parry window (s)', 0.08, 0.4, 0.01, 0.22], ['blockSettle', 'Stance settle before it guards (s)', 0, 0.4, 0.01, 0.15],
  ['walk', 'Walk speed (m/s)', 1, 3, 0.05, 1.9], ['run', 'Run speed (m/s)', 3, 8, 0.1, 5.2],
  ['dodgeSpeed', 'Sidestep speed (m/s)', 3, 10, 0.1, 6.5], ['dodgeTime', 'Sidestep duration (s)', 0.15, 0.5, 0.01, 0.3], ['dodgeCD', 'Sidestep recovery (s)', 0, 1, 0.01, 0.35],
  ['aiAggr', 'Enemy aggression (×)', 0.3, 2.5, 0.05, 1], ['aiSkill', 'Enemy defence (×)', 0, 2, 0.05, 1], ['slowmo', 'Kill slow-motion (s)', 0, 2.5, 0.05, 1.1]];
const TUNE = Object.fromEntries(TUNE_DEF.map(d => [d[0], d[5]]));
try { Object.assign(TUNE, JSON.parse(localStorage.getItem('sange-tune') || '{}')); } catch (e) {}
// where each attack lands, by the stance it starts from (0 head, 1 body, 2 legs)
const TGT = { cut: [0, 0, 1], sweep: [1, 1, 2], thrust: [0, 1, 1], claw: [1, 1, 1], smash: [1, 1, 1], kiai: [1, 1, 1], pike: [0, 1, 2] };
const PART = ['head', 'body', 'legs'];

// ---------- fighters ----------
const _c3 = new THREE.Color();
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = u => u * u * (3 - 2 * u);
const rgb = h => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const PK = ['hx', 'hy', 'hz', 'rx', 'ry', 'rz', 'lean', 'tw', 'roll', 'hipY', 'hipZ', 'hipP', 'hipT', 'head'];
const P = (hx, hy, hz, rx, ry = 0, rz = 0, lean = 0, tw = 0, o = {}) => ({ hx, hy, hz, rx, ry, rz, lean, tw, roll: o.roll || 0, hipY: o.hipY || 0, hipZ: o.hipZ || 0, hipP: o.hipP || 0, hipT: o.hipT || 0, head: o.head || 0 });
const lp = (A, B, t) => { const o = {}; for (const k of PK) o[k] = A[k] + (B[k] - A[k]) * t; return o; };
const STANCES = [
  P(0.02, 0.84, 0.12, -0.5, 0, 0.1, -0.06, 0.12, { head: 0.05 }),
  P(0, 0.22, 0.36, 1.12, 0, 0, 0.05, 0.06, { hipY: -0.03 }),
  P(0, 0.06, 0.33, 2.1, 0, 0, 0.14, 0.05, { hipY: -0.08, head: 0.1 }),
];
const RUNP = P(-0.2, 0.12, 0.02, -2.45, 0.35, 0, 0.32, 0, { hipY: -0.05 });
const BOW = P(0.16, 0.1, 0.22, 2.9, 0, 0, 0.2, 0, { hipP: 0.55, head: 0.35 });
const DRINK = P(-0.2, 0.14, 0.14, 2.75, 0, 0, -0.08, -0.1, { head: -0.4 });
const BIND = P(-0.18, 0.02, 0.28, 2.8, 0, 0, 0.5, 0.2, { hipY: -0.28, head: 0.45 });
const PARRY = P(-0.14, 0.53, 0.43, 0.92, 0.75, -0.22, 0.06, 0.25, { hipY: -0.1, hipT: 0.14 });
const mir = p => ({ ...p, hx: -p.hx, ry: -p.ry, rz: -p.rz, tw: -p.tw, roll: -p.roll, hipT: -p.hipT });
const STAG = P(0.2, 0.55, 0.08, -0.3, 0.6, 0.5, -0.3, 0.35, { hipZ: -0.1, hipY: 0.02, head: -0.35 });
const DEATHK = [
  [0, P(0, 0.4, 0.3, 1.0, 0, 0, -0.35, 0, { hipY: 0.01, hipZ: -0.07, head: -0.45 })],
  [0.32, P(0.1, 0.3, 0.3, 1.4, 0, 0, -0.1, 0, { hipY: -0.25, hipZ: 0.02, head: -0.2 })],
  [0.8, P(0.1, 0.25, 0.3, 1.4, 0, 0, 0.25, 0, { hipY: -0.52, hipZ: 0.1, hipP: 0.15, head: 0.4 })],
  [1.1, P(0.1, 0.25, 0.3, 1.4, 0, 0, 0.3, 0, { hipY: -0.54, hipZ: 0.12, hipP: 0.2, head: 0.5 })],
  [1.75, P(0.1, 0.25, 0.3, 1.4, 0, 0, 0.3, 0, { hipY: -0.66, hipZ: 0.32, hipP: 1.25, head: 0.3 })],
];
// falling backwards off a thrust, and spinning down off a sweep
const DEATHB = [
  [0, P(0.2, 0.6, 0.1, -0.3, 0.6, 0.5, -0.45, 0.3, { hipZ: -0.12, head: -0.5 })],
  [0.3, P(0.25, 0.5, 0.1, -0.6, 0.6, 0.5, -0.7, 0.3, { hipY: -0.2, hipZ: -0.25, hipP: -0.3, head: -0.4 })],
  [0.7, P(0.3, 0.3, 0.1, -1.0, 0.6, 0.5, -0.5, 0.2, { hipY: -0.62, hipZ: -0.4, hipP: -1.0, head: -0.2 })],
  [1.0, P(0.3, 0.25, 0.1, -1.2, 0.6, 0.5, -0.3, 0.1, { hipY: -0.72, hipZ: -0.45, hipP: -1.3, head: 0.1 })],
];
const DEATHS = [
  [0, P(0.1, 0.5, 0.25, 0.8, 0.4, 0.3, -0.1, 0.5, { hipT: 0.4, head: -0.2 })],
  [0.35, P(0.2, 0.35, 0.2, 1.2, 0.8, 0.3, 0.15, 1.0, { hipT: 1.0, hipY: -0.2, roll: 0.3 })],
  [0.8, P(0.2, 0.25, 0.2, 1.4, 0.8, 0.3, 0.3, 1.2, { hipT: 1.5, hipY: -0.55, roll: 0.9, hipZ: 0.05 })],
  [1.15, P(0.2, 0.2, 0.2, 1.4, 0.8, 0.3, 0.35, 1.2, { hipT: 1.6, hipY: -0.7, roll: 1.3, hipP: 0.5, hipZ: 0.1 })],
];
// down but not dead: on one knee, leaning on the blade
const DOWNP = P(0.08, 0.46, 0.3, 2.95, 0, 0, 0.5, 0, { hipY: -0.2, hipP: 0.15, head: 0.55 });
// chiburi: the flick that clears the blade when a wave is done
const FLOURISH = [
  [0, STANCES[1]],
  [0.17, P(-0.2, 0.31, 0.27, 1.14, -0.55, 0.4, 0.16, -0.48, { hipY: -0.09, hipT: -0.25, head: 0.09 })],
  [0.33, P(0.26, 0.79, 0.14, -0.94, 0.42, -0.56, -0.14, 0.32, { hipY: 0.02, roll: -0.09 })],
  [0.46, P(0.45, 0.11, 0.19, 2.24, 0.56, -0.88, 0.18, 0.59, { hipY: -0.12, hipT: 0.18, roll: 0.14 })],
  [0.58, P(0.46, 0.08, 0.13, 2.31, 0.64, -0.92, 0.14, 0.61, { hipY: -0.085, hipT: 0.21, head: 0.14 })],
  [0.92, P(0.4, 0.14, 0.18, 2.13, 0.55, -0.78, 0.02, 0.46, { hipT: 0.16, head: 0.05 })],
  [1.25, STANCES[1]]
];
const ONIP = P(0.16, 0.5, 0.1, -1.95, 0.3, 0, 0.12, 0.1, { hipY: -0.05, head: 0.1 });
const BOWP = P(0.16, 0.2, 0.36, 0.25, 0.3, 0, 0.04, -0.25);
const DRAWP = P(0.2, 0.44, 0.42, 0, 0.6, 0, -0.04, -0.6, { hipT: -0.1 });
const ATK = {
  cut: { w: 0.26, a: 0.11, r: 0.36, reach: 2.0, arc: 0.6, lunge: 0.45 },
  sweep: { w: 0.34, a: 0.14, r: 0.42, reach: 2.1, arc: 1.25, lunge: 0.25 },
  thrust: { w: 0.28, a: 0.10, r: 0.4, reach: 2.45, arc: 0.32, lunge: 0.8 },
  claw: { w: 0.42, a: 0.14, r: 0.55, reach: 1.4, arc: 0.9, lunge: 0.25 },
  smash: { w: 0.78, a: 0.16, r: 0.95, reach: 2.6, arc: 0.8, lunge: 0.45 },
  kiai: { w: 0.34, a: 0.24, r: 0.55, reach: 3.3, arc: 4, lunge: 0 },
  pike: { w: 0.62, a: 0.12, r: 0.75, reach: 3.45, arc: 0.2, lunge: 0.55 },
};
const ZPOSE = P(0.05, 0.42, 0.5, 1.57, 0, 0, 0.32, 0.1, { hipY: -0.06, head: 0.25 });
// a running strike leaves the ground: gathered high in the air, landed low and long
const DASHP = {
  cut: [P(0.06, 1.04, -0.1, -1.55, 0, 0.2, -0.3, -0.15, { hipY: 0.16, hipT: -0.1, head: -0.1 }), P(-0.1, 0.14, 0.56, 1.9, 0, -0.3, 0.52, 0.2, { hipY: -0.26, hipZ: 0.14, head: 0.2 })],
  thrust: [P(0.08, 0.5, -0.14, 1.5, 0, 0, -0.2, -0.4, { hipY: 0.12, hipZ: -0.08, hipT: -0.25 }), P(0, 0.34, 0.72, 1.57, 0, 0, 0.5, 0.1, { hipY: -0.22, hipZ: 0.18 })] };
function atkPoses(type, st, ch = 0) {
  if (type === 'pike') { const hy = [0.56, 0.3, 0.1][st], rx = [1.4, 1.57, 1.85][st]; return [P(0.1, hy, -0.26, rx, 0, 0, -0.16, -0.5, { hipZ: -0.1, hipT: -0.3, hipY: -0.04 }), P(0, hy, 0.7, rx, 0, 0, 0.4, 0.1, { hipY: -0.16 - st * 0.03, hipZ: 0.14 })]; }
  if (type === 'smash') return [P(0.05, 1.02, -0.12, -1.7, 0, 0, -0.32, 0, { hipY: 0.03, head: -0.15 }), P(0, 0.08, 0.55, 1.95, 0, 0, 0.62, 0, { hipY: -0.26, hipZ: 0.1, head: 0.3 })];
  if (type === 'kiai') return [P(-0.3, 0.12, 0.02, 2.5, -0.9, 0, 0.3, -0.75, { hipY: -0.26, hipT: -0.45, head: 0.2 }), P(0.42, 0.34, 0.25, 1.57, 1.5, 0, 0.08, 0.8, { hipT: 0.4, hipY: -0.14 })];
  // a chain: the second cut comes back the other way, the third commits everything
  if (ch === 1) return atkPoses(type, type === 'cut' && st === 1 ? 0 : st).map(mir);
  if (ch === 2) {
    const [W, S] = atkPoses(type, st);
    if (type === 'cut') return [P(0, 1.02, -0.04, -1.5, 0, 0, -0.26, 0, { hipY: 0.05, head: -0.1 }), P(0, 0.16, 0.52, 1.85, 0, 0, 0.48, 0, { hipY: -0.22, hipZ: 0.1, head: 0.2 })];
    if (type === 'sweep') return [{ ...W, tw: W.tw - 0.25, hipT: W.hipT - 0.2, hipY: W.hipY - 0.06 }, { ...S, lean: S.lean + 0.1, hipY: S.hipY - 0.08 }];
    return [{ ...W, hz: W.hz - 0.1, lean: W.lean - 0.08, tw: W.tw - 0.15, hipT: W.hipT - 0.1 }, { ...S, hz: S.hz + 0.1, lean: S.lean + 0.12, hipY: S.hipY - 0.07, hipZ: S.hipZ + 0.06 }];
  }
  if (type === 'claw') return [P(0.25, 0.72, 0.12, 0.3, 0, 0, -0.2, -0.45, { hipY: 0.02 }), P(-0.18, 0.22, 0.58, 1.7, 0, 0, 0.45, 0.45, { hipZ: 0.08, hipY: -0.08 })];
  if (type === 'cut') return [
    // high: kesa-giri, diagonal down through the collarbone
    [P(0.12, 0.95, 0.0, -1.0, 0, 0.5, -0.15, -0.3, { hipT: -0.15, head: 0.1 }), P(-0.25, 0.22, 0.48, 1.7, 0, -0.6, 0.35, 0.35, { hipY: -0.12, hipZ: 0.06, hipT: 0.2 })],
    // middle: men, straight down onto the head
    [P(0, 0.92, 0.04, -1.15, 0, 0, -0.16, 0, { hipY: 0.02, head: 0.1 }), P(0, 0.36, 0.5, 1.45, 0, 0, 0.3, 0, { hipY: -0.1, hipZ: 0.06 })],
    // low: kiriage, rising from the ground into the body
    [P(0.22, 0.02, 0.18, 3.5, 0, 0.3, 0.3, -0.35, { hipY: -0.14 }), P(-0.12, 0.62, 0.42, 0.55, 0, -0.3, -0.05, 0.3, { hipY: -0.02, hipZ: 0.06 })]][st];
  if (type === 'sweep') return [
    [P(-0.3, 0.7, 0.08, 1.2, -1.8, 0, -0.05, -0.6, { hipT: -0.3 }), P(0.34, 0.25, 0.3, 1.6, 1.4, 0, 0.18, 0.7, { hipT: 0.35, hipY: -0.1 })],
    [P(-0.3, 0.24, 0.12, 1.57, -1.95, 0, 0, -0.65, { hipT: -0.3, hipY: -0.04 }), P(0.32, 0.24, 0.3, 1.57, 1.45, 0, 0.15, 0.7, { hipT: 0.35, hipY: -0.08 })],
    [P(-0.3, 0.04, 0.12, 1.95, -1.95, 0, 0.1, -0.65, { hipT: -0.3, hipY: -0.1 }), P(0.32, 0.04, 0.3, 1.95, 1.45, 0, 0.35, 0.7, { hipT: 0.35, hipY: -0.2 })]][st];
  return [
    [P(0.04, 0.6, -0.02, 1.4, 0, 0, -0.12, -0.25, { hipZ: -0.06, hipT: -0.15 }), P(0, 0.52, 0.62, 1.5, 0, 0, 0.3, 0.05, { hipY: -0.1, hipZ: 0.1 })],
    [P(0.04, 0.22, 0.0, 1.57, 0, 0, -0.1, -0.25, { hipZ: -0.06, hipT: -0.15 }), P(0, 0.24, 0.6, 1.57, 0, 0, 0.34, 0.05, { hipY: -0.13, hipZ: 0.1 })],
    [P(0.04, 0.02, 0.02, 1.95, 0, 0, -0.05, -0.25, { hipZ: -0.06, hipT: -0.15, hipY: -0.08 }), P(0, 0.22, 0.62, 1.45, 0, 0, 0.36, 0.05, { hipY: -0.17, hipZ: 0.1 })]][st];
}
function atkKeys(a) {
  const st = a.type === 'claw' ? ZPOSE : a.type === 'smash' ? ONIP : STANCES[a.st], [W, S] = a.poses;
  const A = lp(st, W, 0.55); A.hipY += 0.03; A.lean -= 0.04;
  const O = { ...S }; for (const k of ['hx', 'hy', 'hz', 'rx', 'ry', 'rz']) O[k] = S[k] + (S[k] - W[k]) * 0.12; O.lean += 0.06; O.hipY -= 0.02;
  // Compress and release the silhouette around the existing action keys.
  // W, S, and their timestamps stay intact, even on a shortened recovery.
  const t2 = a.dw + a.da;
  const dir = a.ch === 1 ? -1 : 1;
  A.hipY -= a.dash ? 0.02 : 0.11; A.hipZ -= 0.07; A.roll -= 0.12 * dir; A.tw -= 0.24 * dir;
  O.roll += 0.13 * dir; O.hipY -= 0.045; O.hipT += 0.095 * dir;
  const settle = lp(O, st, 0.38);
  settle.hipY -= 0.035; settle.head += 0.15; settle.tw += 0.08 * dir;
  return [[0, st], [a.dw * 0.48, A], [a.dw, W], [t2, S],
    [t2 + Math.min(0.07, a.dr * 0.21), O], [t2 + a.dr * 0.5, settle], [t2 + a.dr, st]];
}
// Follow the phase clock, not total elapsed time. tick() can consume a
// partial frame at both boundaries. The visual endpoints remain W and S
// even at 20 Hz, a shortened riposte or a buffered second swing.
const beat = (t, from, to) => ease(clamp((t-from)/(to-from), 0, 1));
// Curves carry the sword through a joined phrase, rather than asking
// the rig to catch up with a series of static poses.
function windPhrase(a,u) {
  const p = sampleKeys(a.keys,a.t);
  const k = 1-beat(u,0,.68);
  const decay = Math.exp(-6*u);
  for (const key of PK) {
    const angular = key==='rx' || key==='ry' || key==='rz';
    const delta = angular ? angDiff(a.entry[key],a.keys[0][1][key]) : a.entry[key]-a.keys[0][1][key];
    p[key] += k*(delta + a.entryV[key]*a.dw*u*decay);
  }
  return p;
}
function strikePose(a) {
  const dir = a.ch === 1 ? -1 : 1, big = a.ch === 2 || a.type === 'smash';
  const low = a.st === 2, turn = a.type === 'sweep' || a.type === 'kiai';
  const drive = a.type === 'thrust' || a.type === 'pike';
  if (a.phase === 'w') {
    const u = clamp(a.t/a.dw,0,1), p = windPhrase(a,u);
    const coil = Math.sin(Math.PI*u), release = Math.sin(Math.PI*beat(u,.48,1));
    p.hipT -= dir*(turn ? .28 : .13)*coil;
    p.hipY -= (big ? .075 : .036)*coil;
    p.hipZ -= (drive ? .07 : .025)*coil;
    p.tw += dir*.14*release;
    p.head += .11*release;
    p.hz -= .07*coil;
    p.hx += dir*(turn ? -.07 : .06)*coil;
    return p;
  }
  if (a.phase === 'a') {
    const [W,S] = a.poses, u = clamp(a.t/a.da,0,1);
    // Steel gets fastest through the centre, where both fighters can read
    // it; the lead leg and hips have already put weight behind the edge.
    const v = u*u*(2.45-1.45*u), arc = Math.sin(Math.PI*u);
    // Hips lead the shoulders, the hands follow, then the wrists uncurl.
    const p = lp(W,S,v);
    p.hipT += .25*arc*(S.hipT-W.hipT);
    p.hipZ += .24*arc*(S.hipZ-W.hipZ);
    p.hipY -= (turn || big ? .095 : .04)*arc;
    p.tw += .11*arc*(S.tw-W.tw);
    p.lean += (drive ? .1 : .05)*arc;
    p.roll += dir*(turn ? .19 : -.10)*arc;
    p.hz += (turn ? .22 : drive ? .07 : .14)*arc;
    p.hy += (low ? -.04 : drive ? 0 : .085)*arc;
    p.rx -= .115*arc*(S.rx-W.rx);
    p.ry -= .115*arc*(S.ry-W.ry);
    return p;
  }
  const u = clamp(a.t/a.dr,0,1), p = sampleKeys(a.keys,a.dw+a.da+a.t);
  const land = Math.sin(Math.PI*beat(u,0,.43)), reset = Math.sin(Math.PI*beat(u,.35,1));
  p.hipY -= (big || a.dash ? .075 : .035)*land;
  p.hipZ += (drive ? .05 : .025)*land;
  p.hipT += dir*(turn ? .18 : .08)*land;
  p.lean -= .09*reset;
  p.hx += dir*(turn ? .12 : -.085)*reset;
  p.head += (big ? .2 : .1)*land;
  return p;
}

// A recoil is not a guard pose held until the stun clock runs out.
// Snap back, fold into a catch step, find the opponent again.
const RECOIL = [
  [0, STAG],
  [.18, P(.29,.64,.04,-.66,.68,.78,-.46,.56,{hipZ:-.15,hipT:.17,hipY:-.04,roll:-.23,head:-.43})],
  [.48, P(.31,.18,.28,1.66,.85,.58,.21,.23,{hipZ:-.11,hipT:-.21,hipY:-.25,roll:.32,head:.42})],
  [.73, P(.19,.12,.29,1.96,.6,.3,.28,-.15,{hipY:-.18,hipT:-.15,roll:.17,head:.16})],
  [1, STANCES[1]]
];

function sampleKeys(K, t, accel = -1) {
  if (t <= K[0][0]) return { ...K[0][1] };
  for (let i = 0; i < K.length - 1; i++) {
    const t0 = K[i][0], t1 = K[i + 1][0];
    if (t < t1) { let u = (t - t0) / Math.max(1e-4, t1 - t0); u = i === accel ? u * u : ease(u); return lp(K[i][1], K[i + 1][1], u); }
  }
  return { ...K[K.length - 1][1] };
}

// --- geometry / texture kit ---
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
function limbGeo(r0, r1, len, sides = 6) { const g = new THREE.CylinderGeometry(r1, r0, len, sides, 2); g.translate(0, len / 2, 0); return g; }
function bladeGeo(L) {
  const sh = new THREE.Shape(), W = 0.03, N = 8, c = y => -0.035 * (y / L) ** 2;
  sh.moveTo(W / 2 + c(0), 0);
  for (let i = 1; i <= N; i++) { const y = L * 0.93 * i / N, w = W * (1 - 0.25 * i / N); sh.lineTo(w / 2 + c(y), y); }
  sh.lineTo(c(L) - W * 0.3, L);
  for (let i = N; i >= 0; i--) { const y = L * 0.93 * i / N, w = W * (1 - 0.25 * i / N); sh.lineTo(-w / 2 + c(y), y); }
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.007, bevelEnabled: false }); g.translate(0, 0, -0.0035); g.rotateY(-Math.PI / 2); return g;
}
const _x = new V3(), _y = new V3(), _z = new V3(), _ia = new V3(), _ib = new V3(), _m4 = new THREE.Matrix4();
function orient(mesh, a, b, pole) {
  _y.subVectors(b, a); if (_y.lengthSq() < 1e-10) _y.set(0, 1, 0); _y.normalize();
  _z.copy(pole).addScaledVector(_y, -pole.dot(_y)); if (_z.lengthSq() < 1e-8) _z.set(1, 0, 0).addScaledVector(_y, -_y.x); _z.normalize();
  _x.crossVectors(_y, _z); _m4.makeBasis(_x, _y, _z); mesh.quaternion.setFromRotationMatrix(_m4); mesh.position.copy(a);
}
function ik2(a, t, l1, l2, pole, mid, end) {
  _ia.subVectors(t, a); let d = _ia.length(); _ia.divideScalar(d || 1); d = clamp(d, Math.abs(l1 - l2) + 0.02, l1 + l2 - 0.002);
  const ca = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), sa = Math.sqrt(1 - ca * ca);
  _ib.copy(pole).addScaledVector(_ia, -pole.dot(_ia)); if (_ib.lengthSq() < 1e-8) _ib.set(0, 1, 0); _ib.normalize();
  mid.copy(a).addScaledVector(_ia, ca * l1).addScaledVector(_ib, sa * l1);
  end.copy(a).addScaledVector(_ia, d);
}
function robeTex(hex, pat, collar) {
  const [r, g, b] = rgb(hex), s = Math.random() * 999 | 0, w = 64, h = 64;
  return ptex(w, h, (x, y) => {
    const n = vn(x / 4, y / 4, 16, s) * 18 - 9 + (Math.random() * 8 - 4); let k = 1;
    if (pat === 1 && ((x + (y >> 3) * 4) % 12 < 2) && (y % 8 < 3)) k = 1.4;
    if (pat === 2 && Math.hypot((x % 16) - 8, (y % 16) - 8) < 2.6) k = 1.45;
    let c = [r * k + n, g * k + n, b * k + n];
    if (collar && y < h * 0.93) { const off = (1 - y / h) * 13 + 1, dx = Math.min(Math.abs(x - off), Math.abs(x - (w - off))); if (dx < 2.2) c = [26, 24, 24]; else if (dx < 3.4) c = [214, 209, 199]; }
    return c;
  });
}
// Painted facets. Bake each rigid panel into its joint, not a draw per rivet.
// Local +Z faces forward; profiles are rows [height, radiusX, radiusZ, z, x].
const inkMat = lam({ vertexColors: true, flatShading: true, side: THREE.DoubleSide });
const dye = (col, k) => new THREE.Color(col).multiplyScalar(k).getHex();
class Facets {
  constructor() { this.pos = []; this.col = []; this.tint = new THREE.Color(); }
  tri(t, a, b, c) {
    this.pos.push(...a, ...b, ...c);
    const { r, g, b: blue } = this.tint.setHex(t);
    for (let i = 0; i < 3; i++) this.col.push(r, g, blue);
  }
  quad(t, a, b, c, d) { this.tri(t, a, b, c); this.tri(t, c, d, a); }
  shape(t, rows, n = 8, closed = true) {
    let last;
    for (const [y, a, b, z = 0, x = 0] of rows) {
      const ring = Array.from({ length:n }, (_, i) => {
        const phi = i * Math.PI * 2 / n;
        return [x + a * Math.sin(phi), y, z + b * Math.cos(phi)];
      });
      if (last) for (let i = 0; i < n; i++) {
        const j = (i + 1) % n; this.quad(t, last[i], last[j], ring[j], ring[i]);
      }
      if (closed && (!last || y === rows[rows.length - 1][0])) {
        for (let i = 2; i < n; i++) this.tri(t, ring[0], ring[i - 1], ring[i]);
      }
      last = ring;
    }
  }
  block(t, x, y, z, w, h, d, roll = 0, turn = 0) {
    const c = Math.cos(roll), s = Math.sin(roll), u = Math.cos(turn), v = Math.sin(turn);
    const pts = [];
    for (let i = 0; i < 8; i++) {
      const a = i & 1 ? w / 2 : -w / 2, b = i & 2 ? h / 2 : -h / 2, f = i & 4 ? d / 2 : -d / 2;
      const r = a * c - b * s;
      pts.push([x + r * u + f * v, y + a * s + b * c, z - r * v + f * u]);
    }
    for (const [a,b,c,d] of [[4,5,7,6],[1,0,2,3],[0,4,6,2],[5,1,3,7],[2,6,7,3],[0,1,5,4]]) this.quad(t, pts[a], pts[b], pts[c], pts[d]);
  }
  mesh(mat = inkMat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.computeVertexNormals();
    return new THREE.Mesh(g, mat);
  }
}

const iron = 0x252631, gilt = 0xe9b86b, soot = 0x141219, braid = 0xa23d36;
function portrait(hg, o) {
  const b = new Facets(), skin = o.skin, shade = dye(skin, 0.62);
  const demon = o.horns, hood = o.kind === 'shinobi', ghost = o.kind === 'zombie';
  // Broad cheekbones, narrower temples, a recessed chin, deep-set eyes.
  b.shape(skin, [[-0.048,0.036,0.042,0.044],[-0.014,0.075,0.068,0.026],
    [0.063,0.1,0.098,0.004],[0.103,0.098,0.096],[0.156,0.09,0.09],[0.19,0.062,0.063]], 10);
  const eye = demon ? 0xffc457 : ghost ? 0xb9c496 : 0xe4d8c6;
  for (const s of [-1, 1]) {
    const ear = s * 0.1;
    b.shape(shade, [[0.022,0.009,0.01,0,ear],[0.067,0.018,0.022,0,ear],[0.093,0.01,0.018,0,ear]], 5);
    b.tri(shade, [s*0.018,0.054,0.104], [s*0.079,0.07,0.07], [s*0.054,0.024,0.087]);
    // Taper both lids into the temple. Wider angles on the oni.
    const lid = (x, y, depth = 0) => [s*x, y, 0.111 - x*0.37 + depth];
    b.quad(soot, lid(0.013,0.077),lid(0.035,0.084),lid(0.075,0.087),lid(0.036,0.064));
    b.quad(eye, lid(0.021,0.075,0.002),lid(0.033,0.08,0.002),lid(0.062,0.082,0.002),lid(0.037,0.069,0.002));
    if (!ghost && !demon) b.block(soot, s*0.037,0.076,0.101, 0.011,0.012,0.003, 0,s*0.37);
    b.quad(soot,lid(0.01,0.086,0.004),lid(0.014,0.096,0.004),
      lid(0.077,demon ? 0.129 : 0.108,0.004),lid(0.057,0.098,0.004));
    b.tri(shade, [0,0.092,0.104], [0,0.039,0.131], [s*0.02,0.028,0.103]);
    b.tri(skin, [0,0.092,0.104], [s*0.009,0.041,0.125], [0,0.039,0.131]);
    b.tri(soot, [s*0.018,0.035,0.108], [0,0.032,0.123], [0,0.028,0.107]);
    if (o.beard) b.block(soot, s*0.021,0.017,0.1, 0.05,0.012,0.012, -s*0.29,s*0.27);
    if (demon) {
      b.shape(0xffdf98, [[-0.013,0.015,0.015,0.105,s*0.039],[0.046,0.002,0.002,0.135,s*0.058]], 5);
      b.shape(0xe9c687, [[0.127,0.042,0.041,0.052,s*0.077],[0.227,0.031,0.029,0.047,s*0.139],
        [0.323,0.014,0.012,0.02,s*0.164],[0.383,0.002,0.002,0.021,s*0.158]], 6);
    }
    if (!hood) {
      b.shape(soot, [[o.hair === 'ronin' ? -0.035 : 0.034,0.009,0.014,0.029,s*0.092],
        [0.109,0.019,0.047,0.016,s*0.09],[0.167,0.018,0.051,-0.01,s*0.076]], 5);
      if (demon || o.hair === 'ronin') for (let i=0;i<3;i++) {
        const x = s*(0.059+0.026*i);
        b.shape(i%2 ? 0x30252c : soot, [[-0.122+i*0.022,0.002,0.002,-0.084,x*1.65],
          [0.045,0.052,0.043,-0.087,x],[0.161,0.035,0.041,-0.056,x*0.66]], 5);
      }
    }
  }
  b.block(0x371c22,0,0.004,0.096, demon ? 0.098 : 0.053, demon ? 0.032 : 0.005,0.011,-0.032);
  if (!o.beard && !o.mask) b.tri(shade,[-0.021,-0.006,0.096],[0.021,-0.006,0.096],[0,-0.014,0.095]);
  if (o.beard) b.shape(soot, [[-0.077,0.02,0.019,0.052],[-0.026,0.064,0.051,0.046],
    [-0.008,0.079,0.059,0.037]], 8);
  if (o.mask) {
    b.shape(hood ? 0x262537 : 0x72232b, [[-0.066,0.081,0.075,0.019],[0.013,0.105,0.128,0.018],[0.058,0.109,0.133,0.009]], 10);
    b.shape(soot, [[0.018,0.107,0.13,0.019],[0.026,0.109,0.135,0.016]], 10,false);
  }
  b.shape(hood ? 0x262537 : soot, [[0.118,0.105,0.115,-0.01],[0.178,0.105,0.112,-0.02],[0.214,0.056,0.065,-0.03]], 10);
  b.shape(soot, [[0.008,0.079,0.066,-0.056],[0.14,0.106,0.095,-0.041]], 9);
  if (o.band) {
    b.shape(o.band, [[0.119,0.113,0.121,-0.008],[0.154,0.114,0.126,-0.008]],12,false);
    b.block(hood ? iron : braid,0,0.136,0.119,0.023,0.023,0.006,0.79);
  }
  if (!o.hat && o.hair === 'knot' && !hood) {
    b.shape(soot, [[0.198,0.028,0.032,-0.04],[0.251,0.035,0.058,-0.044],[0.272,0.026,0.049,-0.035]],7);
    b.shape(gilt, [[0.212,0.033,0.043,-0.04],[0.222,0.034,0.046,-0.04]],7,false);
  }
  hg.add(b.mesh());
  if (!o.hat) return null;
  const h = new Facets();
  if (o.spear) {
    h.shape(iron, [[-0.023,0.194,0.19],[0.033,0.154,0.153],[0.11,0.089,0.091]],10);
    h.shape(gilt,[[-0.027,0.196,0.191],[-0.014,0.192,0.189]],10,false);
    for (const s of [-1,1]) {
      h.tri(gilt,[0,0.036,0.172],[s*0.064,0.038,0.16],[s*0.158,0.183,0.113]);
      for(let i=0;i<3;i++) h.block(i===1 ? braid : iron, s*(0.123+i*0.015),-0.049-i*0.043,-0.037,0.039,0.056,0.186,s*0.26);
    }
  } else {
    h.shape(0xa98252,[[-0.006,0.365,0.365],[0.049,0.31,0.31],[0.156,0.055,0.055]],14);
    h.shape(0x493932,[[-0.018,0.369,0.369],[0,0.365,0.365]],14,false);
    h.shape(0x6d5237,[[0.124,0.14,0.14],[0.14,0.103,0.103]],14,false);
  }
  const hat = h.mesh(); hat.position.y = 0.192; hat.rotation.x = o.spear ? 0 : -0.095;
  hg.add(hat); return hat;
}

// The base costume stays visible under the lacquer: indigo lacing and a
// three-petal family crest on the player; brass, oxblood and iron on elites.
function costume(o, H, C) {
  const b = new Facets(), h = new Facets();
  const hero = !!o.tasuki, oni = o.horns, hood = o.kind === 'shinobi';
  const armored = o.armour || hero, trim = hero ? o.tasuki : o.spear ? 0xb17332 : braid;
  const plate = hero ? (o.robe === 0xcfc8bb ? 0x6a6560 : dye(o.robe,1.52)) : o.armour ? dye(o.armour,1.75) : o.robe;
  const lining = hero ? 0xe7d9bb : hood ? 0x4c4561 : 0xb9a682;
  b.shape(o.skin, [[0.501,0.07,0.063],[0.645,0.058,0.059]], 8);
  b.shape(hood ? 0x372c43 : o.robe, [[0.418,0.164,0.124],[0.549,0.149,0.113],[0.576,0.092,0.093]],10);
  b.shape(hood ? braid : lining, [[0.556,0.126,0.116],[0.581,0.105,0.102]],10,false);
  h.shape(o.obi || 0x44333a,[[0.038,0.192,0.151],[0.168,0.185,0.144]],10);
  h.shape(trim,[[0.087,0.197,0.155],[0.116,0.197,0.155]],10,false);
  h.block(gilt,0,0.102,0.159,0.055,0.055,0.016,0.785);
  h.block(trim,0,0.111,-0.151,0.135,0.07,0.059,-0.14);
  if (armored) {
    for (let i=0;i<5;i++) {
      const y = 0.156 + i*0.074, r = (oni ? 0.217 : 0.18)+i*0.009;
      b.shape(i%2 ? plate : dye(plate,0.72),[[y,r,0.141+i*0.006],[y+0.081,r-0.007,0.134+i*0.006]],10,false);
      b.shape(i===0 || i===4 ? gilt : trim,[[y,r+0.003,0.144+i*0.006],[y+0.012,r+0.002,0.143+i*0.006]],10,false);
    }
    for (let i = 0; i < 7; i++) {
      const a = i * Math.PI*2/7;
      h.block(plate,Math.sin(a)*0.209,-0.021,Math.cos(a)*0.182,0.158,0.184,0.034,0,a);
      h.block(trim,Math.sin(a)*0.211,-0.092,Math.cos(a)*0.184,0.154,0.018,0.036,0,a);
    }
  }
  for (const s of [-1,1]) {
    b.block(lining,s*0.043,0.495,armored ? 0.154 : 0.123,0.049,0.229,0.023,-s*0.55,s*0.29);
    b.block(soot,s*0.055,0.494,armored ? 0.158 : 0.127,0.036,0.233,0.026,-s*0.55,s*0.29);
    if (armored) {
      // Sode hang from the yoke, independent of elbow roll.
      const breadth = oni ? 0.072 : 0, drop = oni ? 5 : 4;
      for (let i=0; i<drop; i++) {
        const x = s*(0.237 + i*0.024 + breadth), y = 0.543 - i*0.057;
        b.block(i%2 ? dye(plate,0.72) : plate,x,y,0,0.123,0.083,0.252,s*0.34);
        b.block(i === 0 ? gilt : trim,x+s*0.008,y-0.022,0,0.129,0.014,0.258,s*0.34);
      }
      b.block(plate,s*(0.222+breadth*0.6),0.558,0,0.202+breadth,0.081,0.247,-s*0.09);
      b.block(iron,s*(0.224+breadth*0.6),0.596,0,0.186+breadth,0.026,0.233,-s*0.09);
      for (const z of [-0.08,0.08]) b.block(trim,s*(0.225+breadth*0.6),0.609,z,0.174+breadth,0.019,0.029,-s*0.09);
      b.block(gilt,s*(0.277+breadth),0.554,0.129,0.032,0.032,0.018,0.78);
      b.block(trim,s*0.114,0.351,0.136,0.022,0.349,0.019,-s*0.16,s*0.44);
      if (oni) for (let i=0;i<3;i++) {
        const x = s*(0.315-i*0.063);
        b.shape(0xc9a461, [[0.593,0.038,0.033,0,x],[0.723-i*0.019,0.003,0.003,0,x+s*0.074]],5);
      }
    }
    if (o.kataginu) b.block(o.kataginu,s*0.251,0.588,0,0.255,0.047,0.253,s*0.26);
    if (hero) {
      b.block(trim,0,0.356,-0.161,0.041,0.54,0.019,s*0.654);
      if (s === 1) for (const back of [-1,1]) for (let i=0;i<3;i++) {
        const a = i * 2.094, x = Math.sin(a)*0.026;
        b.block(gilt,x,0.345+Math.cos(a)*0.026,back*0.182,0.028,0.028,0.01,0.785-a);
      }
    }
    if (hood) {
      b.block(0x302b39,0,0.348,0.122,0.066,0.517,0.026,s*0.59);
      b.block(0x753038,0,0.573,-0.02,0.286,0.063,0.24,s*0.19);
    }
  }
  if (o.bow) {
    b.block(0x634633,-0.155,0.382,-0.17,0.14,0.421,0.101,0.34);
    b.block(0xc7a169,0,0.346,0.128,0.048,0.578,0.021,-0.68);
    for(let i=0;i<4;i++) {
      const x=-0.221-i*0.03;
      b.block(0xa98258,x,0.633,-0.168,0.009,0.363,0.009,0.34);
      b.block(lining,x-0.05,0.772+i*0.017,-0.168,0.023,0.104,0.019,0.34);
    }
  }
  C.add(b.mesh()); H.add(h.mesh());
}

const ITO = ptex(16, 32, (x, y) => { const d = Math.abs((x % 8) - 4) + Math.abs((y % 8) - 4); return d < 2 ? [205, 198, 186] : [30, 26, 28]; }, [1, 3]);
const hakTex = (hex, trim) => ptex(64, 32, (x, y) => {
  const [r,g,b] = rgb(hex), fold = x%8, pl = fold === 0 ? -24 : fold < 3 ? 17 : 1;
  const n = vn(x/3,y/3,21,7)*14-7+pl;
  if (trim && (y === 29 || (y === 27 && x%8 < 3))) return rgb(trim).map(v => v*0.84 + n);
  return [r+n,g+n,b+n];
});
// --- verlet cloth (hakama, haori) ---
class Cloth {
  constructor(anchor, o) {
    Object.assign(this, o); this.anchor = anchor;
    const R = o.rings, S = o.sides, n = R * S; this.R = R; this.S = S;
    this.rest = new Float32Array(n * 3); this.p = new Float32Array(n * 3); this.q = new Float32Array(n * 3);
    for (let i = 0; i < R; i++) for (let j = 0; j < S; j++) {
      const ang = o.open ? 0.45 + (Math.PI * 2 - 0.9) * j / (S - 1) : Math.PI * 2 * j / S;
      const r = o.r0 + o.flare * Math.pow(i / (R - 1), 0.8), k = (i * S + j) * 3;
      if (o.worldFn) { const w = o.worldFn(i, j, ang); anchor.worldToLocal(w); this.rest[k] = w.x; this.rest[k + 1] = w.y; this.rest[k + 2] = w.z; }
      else { this.rest[k] = Math.sin(ang) * r; this.rest[k + 1] = o.y - o.len * i / (R - 1); this.rest[k + 2] = Math.cos(ang) * r * o.zs; }
    }
    const C = [], id = (i, j) => i * S + j, rs = this.rest;
    const add = (a, b, s) => { const ka = a * 3, kb = b * 3; C.push(a, b, Math.hypot(rs[ka] - rs[kb], rs[ka + 1] - rs[kb + 1], rs[ka + 2] - rs[kb + 2]), s); };
    for (let i = 0; i < R; i++) for (let j = 0; j < S; j++) {
      if (i < R - 1) add(id(i, j), id(i + 1, j), 1);
      if (i < R - 2) add(id(i, j), id(i + 2, j), 0.5);
      if (j + 1 < S || !o.open) { const jj = (j + 1) % S; add(id(i, j), id(i, jj), 0.6); if (i < R - 1) add(id(i, j), id(i + 1, jj), 0.3); }
    }
    this.C = new Float32Array(C);
    const cols = o.open ? S : S + 1; this.cols = cols;
    const pos = new Float32Array(R * cols * 3), uv = [], idx = [];
    for (let i = 0; i < R; i++) for (let c = 0; c < cols; c++) uv.push(c / (cols - 1) * (o.uRep || 1), 1 - i / (R - 1));
    for (let i = 0; i < R - 1; i++) for (let c = 0; c < cols - 1; c++) { const a = i * cols + c, b = a + 1, d = a + cols, e = d + 1; idx.push(a, d, b, b, d, e); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, o.mat); this.mesh.frustumCulled = false; scene.add(this.mesh); this.inited = false;
  }
  step(dt, caps) {
    const S = this.S, n = this.R * S, p = this.p, q = this.q, rs = this.rest, m = this.anchor.matrixWorld.elements, t = [0, 0, 0];
    const T = (k) => { const x = rs[k], y = rs[k + 1], z = rs[k + 2]; t[0] = m[0] * x + m[4] * y + m[8] * z + m[12]; t[1] = m[1] * x + m[5] * y + m[9] * z + m[13]; t[2] = m[2] * x + m[6] * y + m[10] * z + m[14]; };
    if (!this.inited) { for (let k = 0; k < n; k++) { T(k * 3); p.set(t, k * 3); q.set(t, k * 3); } this.inited = true; }
    if (dt <= 0) return;
    const sub = dt > 0.02 ? 2 : 1, h = dt / sub, C = this.C;
    for (let s = 0; s < sub; s++) {
      for (let k = S; k < n; k++) {
        const i = k * 3, vx = (p[i] - q[i]) * 0.95, vy = (p[i + 1] - q[i + 1]) * 0.95, vz = (p[i + 2] - q[i + 2]) * 0.95;
        q[i] = p[i]; q[i + 1] = p[i + 1]; q[i + 2] = p[i + 2];
        p[i] += vx; p[i + 1] += vy - 9.8 * h * h; p[i + 2] += vz;
        T(i); const pl = this.pull * (1 - (Math.floor(k / S) / (this.R - 1)) * 0.6);
        p[i] += (t[0] - p[i]) * pl; p[i + 1] += (t[1] - p[i + 1]) * pl; p[i + 2] += (t[2] - p[i + 2]) * pl;
      }
      for (let k = 0; k < S; k++) { T(k * 3); p.set(t, k * 3); q.set(t, k * 3); }
      for (let it = 0; it < 3; it++) {
        for (let c = 0; c < C.length; c += 4) {
          const ia = C[c], ib = C[c + 1], a = ia * 3, b = ib * 3, wa = ia < S ? 0 : 1, wb = ib < S ? 0 : 1, tot = wa + wb; if (!tot) continue;
          const dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
          const f = (d - C[c + 2]) / d * C[c + 3] / tot;
          p[a] += dx * f * wa; p[a + 1] += dy * f * wa; p[a + 2] += dz * f * wa; p[b] -= dx * f * wb; p[b + 1] -= dy * f * wb; p[b + 2] -= dz * f * wb;
        }
        for (let k = S; k < n; k++) {
          const i = k * 3;
          for (const cp of caps) {
            const ax = cp.a.x, ay = cp.a.y, az = cp.a.z, bx = cp.b.x - ax, by = cp.b.y - ay, bz = cp.b.z - az;
            const ll = bx * bx + by * by + bz * bz || 1e-6, u = clamp(((p[i] - ax) * bx + (p[i + 1] - ay) * by + (p[i + 2] - az) * bz) / ll, 0, 1);
            const ox = p[i] - (ax + bx * u), oy = p[i + 1] - (ay + by * u), oz = p[i + 2] - (az + bz * u), od = Math.sqrt(ox * ox + oy * oy + oz * oz);
            if (od < cp.r && od > 1e-5) { const f = cp.r / od; p[i] = ax + bx * u + ox * f; p[i + 1] = ay + by * u + oy * f; p[i + 2] = az + bz * u + oz * f; }
          }
          if (p[i + 1] < 0.02) p[i + 1] = 0.02;
        }
      }
    }
    const pos = this.mesh.geometry.attributes.position.array, cols = this.cols;
    for (let i = 0; i < this.R; i++) for (let c = 0; c < cols; c++) { const k = (i * S + (c % S)) * 3, o = (i * cols + c) * 3; pos[o] = p[k]; pos[o + 1] = p[k + 1]; pos[o + 2] = p[k + 2]; }
    this.mesh.geometry.attributes.position.needsUpdate = true; this.mesh.geometry.computeVertexNormals();
  }
}
// --- verlet chains (hair, headband tails) ---
class Chain {
  constructor(n, seg, r, mat, anchorFn) {
    this.n = n; this.seg = seg; this.af = anchorFn; this.p = []; this.q = []; this.m = []; this.inited = false;
    for (let i = 0; i <= n; i++) { this.p.push(new V3()); this.q.push(new V3()); }
    for (let i = 0; i < n; i++) { const mm = new THREE.Mesh(limbGeo(r * (1 - i * 0.15), r * (1 - (i + 1) * 0.15), seg, 4), mat); scene.add(mm); this.m.push(mm); }
  }
  step(dt) {
    const a = this.af(), p = this.p, q = this.q;
    if (!this.inited) { for (let i = 0; i <= this.n; i++) { p[i].copy(a).add(new V3(0, -i * this.seg, -i * 0.01)); q[i].copy(p[i]); } this.inited = true; }
    p[0].copy(a);
    if (dt > 0) for (let i = 1; i <= this.n; i++) { const v = _x.subVectors(p[i], q[i]).multiplyScalar(0.92); q[i].copy(p[i]); p[i].add(v); p[i].y -= 9.8 * dt * dt; }
    for (let it = 0; it < 2; it++) for (let i = 1; i <= this.n; i++) {
      const d = _x.subVectors(p[i], p[i - 1]), l = d.length() || 1e-6; p[i].copy(p[i - 1]).addScaledVector(d, this.seg / l); if (p[i].y < 0.02) p[i].y = 0.02;
    }
    for (let i = 0; i < this.n; i++) orient(this.m[i], p[i], p[i + 1], _z.set(0, 0, 1));
  }
}

const shadowGeo = new THREE.CircleGeometry(0.5, 12);
const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.38, depthWrite: false });
const TN = 10;
// One small transient batch per player. World-space petals lag behind the
// foot, unlike the glint which follows the pose. No random calls per frame.
const petalShard = new THREE.PlaneGeometry(0.081, 0.041);
const petalInk = new THREE.MeshBasicMaterial({ color: 0xffc7c7, side: THREE.DoubleSide });
const edgeSpark = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'); g.translate(32, 32); g.rotate(-0.2); g.fillStyle = '#fff';
  g.beginPath(); g.moveTo(-32, 0);
  for (const [x, y] of [[-3, -2], [0, -19], [2, -2], [32, 0], [3, 2], [0, 19], [-2, 2]]) g.lineTo(x, y);
  g.fill();
  return new THREE.SpriteMaterial({ map: mkTex(c, null, true), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
})();
class MotionInk {
  constructor() {
    this.petals = new THREE.InstancedMesh(petalShard, petalInk, 21);
    this.petals.frustumCulled = false; this.petals.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.light = new THREE.Sprite(edgeSpark);
    this.node = new THREE.Object3D(); this.origin = new V3(); this.age = 1; this.lastEv = 0;
    this.petals.visible = this.light.visible = false;
    scene.add(this.petals, this.light);
  }
  step(f, dt, glint) {
    this.light.visible = glint > 0.03 && !f.dead && !f.down;
    if (this.light.visible) {
      this.light.position.lerpVectors(tv1, tv2, 0.88);
      this.light.scale.setScalar(1.05 * glint);
    }
    if (f.evT > this.lastEv) { this.origin.copy(f.pos); this.age = 0; }
    this.lastEv = f.evT; this.age += dt;
    const u = this.age / 0.52;
    this.petals.visible = u < 1;
    if (!this.petals.visible) return;
    const n = this.node;
    for (let i = 0; i < this.petals.count; i++) {
      const ph = i * 2.4 + u * 2.5, r = 0.18 + (i % 7 + 1) * 0.15 * u;
      n.position.lerpVectors(this.origin, f.pos, (i % 5) * 0.18);
      n.position.x += Math.cos(ph) * r; n.position.z += Math.sin(ph) * r;
      n.position.y += 0.085 + Math.sin(u * Math.PI) * (0.15 + (i % 6) * 0.12);
      n.rotation.set(ph, i - u * 7, u * 12 - i); n.scale.setScalar(Math.min(1.25, 4 * (1 - u)));
      n.updateMatrix(); this.petals.setMatrixAt(i, n.matrix);
    }
    this.petals.instanceMatrix.needsUpdate = true;
  }
  remove() { scene.remove(this.petals, this.light); this.petals.dispose(); }
}
const tv1 = new V3(), tv2 = new V3();
const _w = [...Array(14)].map(() => new V3());

class Fighter {
  constructor(o) {
    Object.assign(this, { isPlayer: !!o.isPlayer, name: o.name || '', blade: o.blade || 1, pos: new V3(o.x || 0, 0, o.z || 0), yaw: o.yaw || 0,
      stance: 1, stanceT: 1, state: 'fight', atk: null, wounds: { leg: false, arm: false }, dead: false, deadT: 0, parryT: 9, stagger: 0,
      speedNow: 0, buffer: null, bowT: 0, running: false, kneel: 0, bound: !!o.isPlayer, trailA: 0, spd: o.spd || 1,
      cd: 1, think: 0, strafe: 0, ideal: 2, dodge: 0, react: null, wantParry: false, sharp: 100, broken: false, bladeLen: o.blade || 1, water: 100,
      busyPose: null, onDone: null, cur: { ...STANCES[1] }, vel: new V3(), lastPos: null, bob: 0, flinch: 0, runPh: 0,
      impP: new V3(), impV: new V3(), dRoll: rand(-0.4, 0.4), swordFall: null, swordGiven: false, dropItem: null, feetInit: false, dripT: 0, kind: o.kind || 'ronin', riseT: 0, evT: 0, evCD: 0, evDir: 'back', evTot: 0.3 });
    Object.assign(this, { S: o.S || 1, hp: o.hp || 0, chain: 0, chainT: 9, kv: new V3(), down: false, downT: 0, mercy: 0, ki: 0, killsN: 0, spin: 0, deathK: DEATHK,
      limp: this.kind === 'zombie' && Math.random() < 0.6, guards: this.kind === 'ronin', drawT: 0, stagSide: 1, riposteT: 0, mail: 0, dashT: 0, dv: new V3(), wantStep: false, seenAtk: null, busyKeys: null, busyT: 0, gait: 0, swayX: 0, hat: null });
    this.feet = [1, -1].map(side => ({ side, p: new V3(), from: new V3(), des: new V3(), u: 1, yaw: 0, yFrom: 0, desYaw: 0 }));
    this.caps = [0, 1, 2, 3].map(() => ({ a: new V3(), b: new V3(), r: 0.1 }));
    this.build(o);
  }
  build(o) {
    const M = (c, map, ex = {}) => lam({ color: c, map: map || null, ...ex });
    const robeM = M(0xffffff, robeTex(o.robe, o.pat || 0, true)), sleeveM = M(0xffffff, robeTex(o.robe, o.pat || 0, false));
    const dark = M(0x161514), hairM = M(0x181615);
    this.kyM = ps1(inkMat.clone()); this.kyBase = this.kyM.color.clone();
    this.foreM = ps1(inkMat.clone()); this.foreBase = this.foreM.color.clone();
    const steel = lam({ color: 0xd9dee3, emissive: 0x3e454f });
    this.look = o;
    const g = this.root = new THREE.Group(); scene.add(g);
    this.parts = []; const W = (mesh) => { scene.add(mesh); this.parts.push(mesh); return mesh; };
    const H = this.hipsG = new THREE.Group(); g.add(H);
    const C = this.chestG = new THREE.Group(); H.add(C);
    // obi + blades at the hip
    costume(o, H, C);
    const sayaM = M(0x121113, null, { emissive: 0x070707 });
    [[1.03, 0, 0, false], [0.62, 0.035, 0.12, true]].forEach(([len, off, yr, hilt]) => {
      const sg = new THREE.Group(); sg.position.set(0.15 + off, 0.11, 0.07); sg.rotation.set(-1.95, yr + 0.15, 0.2);
      const s = new THREE.Mesh(limbGeo(0.019, 0.015, len, 6), sayaM); s.scale.z = 1.5; sg.add(s);
      if (hilt) { const hh = new THREE.Mesh(limbGeo(0.016, 0.017, 0.2, 6), M(0xffffff, ITO)); hh.rotation.x = Math.PI; sg.add(hh); const ts = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.008, 8), dark); ts.position.y = -0.004; sg.add(ts); }
      H.add(sg);
    });
    // torso
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.178, 0.152, 0.46, 16, 3), robeM); body.scale.z = 0.7; body.position.y = 0.3; C.add(body);
    const yoke = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.19, 0.09, 10), sleeveM); yoke.scale.set(1.12, 1, 0.64); yoke.position.y = 0.52; C.add(yoke);
    const hg = this.headG = new THREE.Group(); hg.position.y = 0.62; C.add(hg);
    this.hat = portrait(hg, o);
    // sword (origin = right-hand grip)
    this.hands = new THREE.Group(); this.hands.rotation.order = 'YXZ'; C.add(this.hands);
    const bl = this.bl = new THREE.Mesh(bladeGeo(this.blade), steel); bl.position.y = 0.075; this.hands.add(bl); this.steel = steel;
    const hab = new THREE.Mesh(box(0.022, 0.03, 0.038), M(0x9a7a3a)); hab.position.y = 0.065; this.hands.add(hab);
    const tsuba = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.009, 8), dark); tsuba.position.y = 0.048; this.hands.add(tsuba);
    const tsuka = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.25, 6), M(0xffffff, ITO)); tsuka.scale.z = 1.3; tsuka.position.y = -0.08; this.hands.add(tsuka);
    const kash = new THREE.Mesh(box(0.03, 0.02, 0.04), dark); kash.position.y = -0.21; this.hands.add(kash);
    this.tipL = new V3(0, 0.075 + this.blade, -0.03); this.baseL = new V3(0, 0.15, 0);
    this.swordBits = [bl, hab, tsuba, tsuka, kash];
    this.gripL = [new V3(0, -0.15, 0), new V3(0, 0, 0)]; // left hand (pommel), right hand (tsuba)
    // limbs, world placed
    // Overlapping profiles close each moving joint without a separate sphere.
    // Upper-arm pieces follow the existing IK; wrists and shins keep wound tint.
    const sleeves = new Facets(), cuffs = new Facets(), trim = o.tasuki || (o.horns ? braid : 0x726057);
    const armCol = o.tekko ? 0x373848 : o.skin;
    sleeves.shape(o.robe,[[-0.077,0.038,0.038],[0,0.094,0.094],[0.12,0.088,0.098],[0.235,0.12,0.124],[0.285,0.084,0.096]],9);
    sleeves.shape(trim,[[0.208,0.118,0.123],[0.229,0.125,0.129]],9,false);
    sleeves.shape(iron,[[0.251,0.113,0.117],[0.288,0.086,0.098]],9,false);
    cuffs.shape(armCol,[[-0.061,0.035,0.035],[0,0.065,0.065],[0.068,0.057,0.057],[0.238,0.041,0.041],[0.283,0.036,0.036]],8);
    if(o.tekko) for(let i=0;i<4;i++) {
      const r=0.061-i*0.0045, y=0.068+i*0.052;
      cuffs.shape(i===3 ? gilt : trim,[[y,r,r],[y+0.014,r,r]],8,false);
    }
    const pair = mesh => [W(mesh), W(mesh.clone())];
    this.uArm = pair(sleeves.mesh());
    this.fArm = pair(cuffs.mesh(this.foreM));
    this.fist = [1,-1].map(s => {
      const b = new Facets();
      b.shape(o.skin,[[-0.013,0.036,0.034],[0.047,0.043,0.042],[0.084,0.032,0.03]],7);
      b.block(o.skin,s*0.036,0.042,0.017,0.026,0.052,0.029,-s*0.34);
      for(let i=0;i<4;i++) b.block(i%2 ? dye(o.skin,0.81) : o.skin,0.03-i*0.02,0.062,0.029,0.018,0.036,0.025);
      return W(b.mesh());
    });
    this.gourd = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 4), M(0x6b4f36)); this.gourd.position.set(0, 0.1, 0.03); this.gourd.visible = false; this.fist[0].add(this.gourd);
    this.cloth = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.12, 6), M(0xd9d2c3)); this.cloth.position.y = 0.06; this.cloth.visible = false; this.fist[0].add(this.cloth);
    const thighs = new Facets(), shins = new Facets(), shoes = new Facets();
    const shinCol = o.shinCol || 0xb9b2a6, tabi = o.tabi || 0xd8d4cc;
    thighs.shape(o.hakama,[[-0.064,0.046,0.047],[0.052,0.095,0.098],[0.436,0.076,0.081],[0.479,0.057,0.055]]);
    shins.shape(shinCol,[[-0.05,0.043,0.043],[0.009,0.072,0.071],[0.129,0.069,0.069],[0.456,0.044,0.044]]);
    for(let i=0;i<4;i++) {
      const y=0.093+i*0.092, r=0.075-i*0.007;
      shins.shape(i===0 ? trim : dye(shinCol,0.45),[[y,r,r],[y+0.024,r-0.002,r-0.002]],8,false);
    }
    shoes.shape(tabi,[[0.014,0.054,0.119,0.051],[0.056,0.052,0.113,0.051],[0.106,0.043,0.054,0]]);
    shoes.block(0x85694b,0,0.009,0.05,0.108,0.018,0.25);
    for(const s of [-1,1]) shoes.block(iron,0.022*s,0.071,0.1,0.013,0.015,0.081,0,-0.41*s);
    this.thigh = pair(thighs.mesh());
    this.shin = pair(shins.mesh(this.kyM));
    this.footM = pair(shoes.mesh());
    // cloth
    this.hak = new Cloth(H, { y: 0.1, len: 0.86, r0: 0.168, flare: o.kind === 'shinobi' ? 0.064 : o.horns ? 0.21 : 0.165, rings: 6, sides: 12, zs: 0.78, mat: M(0xffffff, hakTex(o.hakama, o.tasuki || (o.horns ? braid : null)), { side: THREE.DoubleSide }), pull: 0.02, uRep: 2 });
    this.haori = o.haori ? new Cloth(C, { y: 0.5, len: 0.74, r0: 0.205, flare: 0.1, rings: 5, sides: 11, zs: 0.76, open: true, mat: M(0xffffff, robeTex(o.haori, 2, false), { side: THREE.DoubleSide }), pull: 0.03 }) : null;
    this.chains = [];
    if (o.band) {
      const bm = M(o.band);
      for (const sx of [-1, 1]) this.chains.push(new Chain(4, 0.065, 0.012, bm, () => hg.localToWorld(_w[13].set(sx * 0.02, 0.12, -0.1))));
    }
    if (!o.hat && o.hair === 'ronin') this.chains.push(new Chain(3, 0.07, 0.025, hairM, () => hg.localToWorld(_w[12].set(0, 0.13, -0.1))));
    this.shadow = new THREE.Mesh(shadowGeo, shadowMat); this.shadow.rotation.x = -Math.PI / 2; scene.add(this.shadow);
    const tg = new THREE.BufferGeometry();
    this.tPos = new Float32Array(TN * 9); this.tCol = new Float32Array(TN * 9);
    this.ink = this.isPlayer ? new MotionInk() : null;
    tg.setAttribute('position', new THREE.BufferAttribute(this.tPos, 3)); tg.setAttribute('color', new THREE.BufferAttribute(this.tCol, 3));
    const idx = [];
    for (let i = 0; i < TN - 1; i++) for (let j = 0; j < 2; j++) {
      const a = i * 3 + j; idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3);
    }
    tg.setIndex(idx);
    this.trail = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    this.trail.frustumCulled = false; scene.add(this.trail); this.trailInit = false;
    this.setBlade(this.bladeLen, o.sharp ?? 100, false);
    if (o.club) { // the oni's kanabo: an iron-studded club where the blade would be
      const cm = M(0x2c2622, null, { flatShading: true }), g = new THREE.CylinderGeometry(0.085, 0.04, this.blade, 6); g.translate(0, this.blade / 2, 0);
      this.bl.geometry.dispose(); this.bl.geometry = g; this.bl.material = cm; hab.visible = tsuba.visible = false;
      for (let i = 0; i < 10; i++) { const st = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.06, 4), M(0x8d8a86)); const a = i * 2.2, y = this.blade * (0.45 + 0.5 * i / 10); st.position.set(Math.sin(a) * 0.075, y, Math.cos(a) * 0.075); st.rotation.set(Math.cos(a) * 1.57, 0, -Math.sin(a) * 1.57); this.bl.add(st); }
    }
    if (o.spear) { // a yari: shaft through the hands, a short leaf of steel at the end
      const g = new THREE.CylinderGeometry(0.018, 0.022, this.blade + 0.9, 5); g.translate(0, (this.blade - 0.9) / 2, 0);
      this.bl.geometry.dispose(); this.bl.geometry = g; this.bl.material = M(0x4a3a2a, null, { flatShading: true }); hab.visible = tsuba.visible = false;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.34, 4), M(0xd0d4d8)); tip.position.y = this.blade + 0.1; tip.scale.z = 0.4; this.bl.add(tip);
    }
    if (o.bow) { // a yumi held in the left hand, string to the right
      for (const m of this.swordBits) m.visible = false;
      const R = 1.0, th = 0.36 * Math.PI, bg = new THREE.TorusGeometry(R, 0.013, 4, 10, th); bg.rotateZ(-th / 2); bg.rotateY(-Math.PI / 2); bg.translate(0, 0, -R);
      this.hands.add(new THREE.Mesh(bg, M(0x3a2c22)));
      this.bowTip = [new V3(0, R * Math.sin(th / 2), R * Math.cos(th / 2) - R), new V3(0, -R * Math.sin(th / 2), R * Math.cos(th / 2) - R)];
      const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
      this.bowStr = new THREE.Line(sg, new THREE.LineBasicMaterial({ color: 0xd8d2c6 })); this.bowStr.frustumCulled = false; this.hands.add(this.bowStr);
      this.nock = new THREE.Mesh(box(0.014, 0.014, 0.74), M(0xd8cfb8)); this.nock.visible = false; this.hands.add(this.nock);
      this.gripL = [new V3(0, 0, 0), new V3(0, 0, this.bowTip[0].z)];
    }
    if (this.S !== 1) { for (const m of this.parts) m.scale.setScalar(this.S); this.hipsG.scale.setScalar(this.S); this.shadow.scale.setScalar(this.S); }
  }
  setBlade(len, sharp, broken) {
    this.bladeLen = len; this.sharp = sharp; this.broken = !!broken;
    if (this.look.club || this.look.bow || this.look.spear) { this.blade = len; this.tipL.set(0, 0.075 + len, 0); return; }
    const L = broken ? len * 0.32 : len; this.blade = L;
    this.bl.geometry.dispose(); this.bl.geometry = bladeGeo(L); this.tipL.set(0, 0.075 + L, -0.035 * (broken ? 0.1 : 1));
    this.tintBlade();
  }
  tintBlade() { const k = this.broken ? 0 : this.sharp / 100; this.steel.color.setRGB(0.55 + 0.3 * k, 0.55 + 0.32 * k, 0.56 + 0.33 * k); this.steel.emissive.setRGB(0.04 + 0.15 * k, 0.04 + 0.16 * k, 0.05 + 0.18 * k); }
  remove() {
    scene.remove(this.root, this.shadow, this.trail, this.hak.mesh, ...this.parts);
    if (this.ink) this.ink.remove();
    this.trail.geometry.dispose(); this.trail.material.dispose();
    if (this.haori) scene.remove(this.haori.mesh);
    for (const c of this.chains) scene.remove(...c.m);
    if (this.ring) scene.remove(this.ring);
    if (!this.swordGiven && this.hands.parent === scene) scene.remove(this.hands);
  }
  evade(dir) {
    if (this.dead || this.down || this.atk || this.stagger > 0 || this.state !== 'fight' || this.evT > 0 || this.evCD > 0 || this.wounds.leg) return false;
    dust.emit(_w[0].set(this.pos.x, 0.08, this.pos.z), 8, 0.9, null, 0.5);
    this.evDir = dir; this.evTot = this.evT = TUNE.dodgeTime; this.evCD = TUNE.dodgeTime + TUNE.dodgeCD * (this.isPlayer ? 0.65 ** lvl('wind') : 1); this.running = false;
    if (this.isPlayer) this.water = Math.max(0, this.water - 2);
    SFX.dodge(); return true;
  }
  kick(x, y, z) { this.impV.x += x; this.impV.y += y; this.impV.z += z; }
  setStance(s) { s = Math.max(0, Math.min(2, s)); if (s !== this.stance) { this.stance = s; this.stanceT = 0; if (this.isPlayer) SFX.stance(); } }
  attack(type) {
    if (this.dead || this.down || this.state !== 'fight' || this.stagger > 0 || this.evT > 0.1) return false;
    if (this.atk) { if (this.atk.phase === 'r' && type !== 'kiai') this.buffer = { type, t: 0.5 }; return false; }
    const fl = this.isPlayer ? lvl('flow') : 0;
    const s = ATK[type], m = (this.wounds.arm ? 1.45 : 1) * this.spd * TUNE.atkSpeed * (1 - 0.07 * fl), basic = type === 'cut' || type === 'sweep' || type === 'thrust';
    // riposte: the strike that answers a parry has no windup to speak of and no guard can meet it
    const rip = this.isPlayer && basic && this.riposteT > 0, dash = this.isPlayer && !rip && this.running && this.speedNow > 3 && (type === 'cut' || type === 'thrust');
    const ch = this.chain = basic && !dash && this.chainT < 0.42 + 0.12 * fl ? (this.chain + 1) % 3 : 0, spin = type === 'kiai' || (type === 'sweep' && ch === 2);
    const a = this.atk = { type, h: TGT[type][this.stance], st: this.stance, ch, spin, rip, dash, phase: 'w', t: 0, T: 0, dw: s.w * m * (ch ? 0.7 : 1) * (rip ? 0.32 : dash ? 0.8 : 1), da: (spin ? 0.24 : dash ? 0.16 : s.a) * (this.wounds.arm ? 1.2 : 1), dr: s.r * m * (ch === 2 || dash ? 1.3 : 1),
      poses: dash ? DASHP[type] : atkPoses(type, this.stance, ch), hit: false, spec: s, lunge: dash ? 2.3 : rip ? 1.5 : s.lunge * (ch === 2 ? 1.5 : 1), arc: s.arc + (ch === 2 ? 0.25 : 0) + (dash ? 0.15 : 0), reachB: (ch === 2 ? 0.2 : 0) + (dash ? 0.25 : 0) };
    a.keys = atkKeys(a);
    a.entry = { ...this.cur }; a.entryV = {};
    for (const key of PK) a.entryV[key] = clamp(this.poseV?.[key] || 0,-12,12);
    if (rip) { this.riposteT = 0; sparks.emit(_w[0].set(this.pos.x, 1.2, this.pos.z), 10, 1.6, null, 0.8); }
    if (dash) dust.emit(_w[0].set(this.pos.x, 0.08, this.pos.z), 14, 1.4, null, 0.6);
    this.running = false;
    if (this.isPlayer) { onPlayerAttack(this); this.water = Math.max(0, this.water - 1.2); }
    return true;
  }
  move(dx, dz) {
    this.pos.x += dx; this.pos.z += dz;
    for (const c of COLS) {
      const ox = this.pos.x - c.x, oz = this.pos.z - c.z, d = Math.hypot(ox, oz), m = c.r + 0.3;
      if (d < m && d > 1e-4) { this.pos.x = c.x + ox / d * m; this.pos.z = c.z + oz / d * m; }
    }
    if (this.bound) { const r = Math.hypot(this.pos.x, this.pos.z); if (r > 15.5) { this.pos.x *= 15.5 / r; this.pos.z *= 15.5 / r; } }
  }
  tick(dt) {
    if (this.kv.lengthSq() > 1e-3) { this.move(this.kv.x * dt, this.kv.z * dt); this.kv.multiplyScalar(Math.exp(-7 * dt)); }
    if (this.dead) { this.deadT += dt; return; }
    this.parryT += dt; this.stanceT += dt; this.chainT += dt; if (this.riposteT > 0) this.riposteT -= dt; this.busyT += dt; if (this.stagger > 0) this.stagger -= dt; if (this.mercy > 0) this.mercy -= dt;
    if (this.down) { this.downT -= dt; this.speedNow = 0; if (this.downT <= 0) bleedOut(this); return; }
    if (this.evCD > 0) this.evCD -= dt;
    if (this.evT > 0) {
      this.evT -= dt; const opp = foeOf(this);
      let fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
      if (opp && opp !== this && !opp.dead) { fx = opp.pos.x - this.pos.x; fz = opp.pos.z - this.pos.z; const l = Math.hypot(fx, fz) || 1; fx /= l; fz /= l; }
      const u = Math.max(0, this.evT / this.evTot), sp = TUNE.dodgeSpeed * (0.3 + 0.7 * u);
      let vx, vz; if (this.evDir === 'back') { vx = -fx; vz = -fz; } else { const sd = this.evDir === 'right' ? 1 : -1; vx = -fz * sd - fx * 0.15; vz = fx * sd - fz * 0.15; }
      this.move(vx * sp * dt, vz * sp * dt); this.speedNow = sp;
    }
    if (this.buffer) { this.buffer.t -= dt; if (this.buffer.t <= 0) this.buffer = null; }
    if ((this.state === 'bow' || this.state === 'busy') && this.isPlayer) { this.bowT -= dt; if (this.bowT <= 0) { const f = this.onDone; this.state = 'fight'; this.onDone = null; if (f) f(); } }
    const a = this.atk; if (!a) { this.spin = 0; return; }
    a.t += dt; a.T += dt;
    if (a.phase === 'w' && a.t >= a.dw) { a.phase = 'a'; a.t = 0; if (!this.display) SFX.swing(); this.feet[0].u = Math.min(this.feet[0].u, 1); this.lungeStep = true; }
    else if (a.phase === 'a') {
      const l = a.lunge * TUNE.lunge * (this.wounds.leg ? 0.4 : 1) / a.da * dt;
      if (a.spin) this.spin = Math.PI * 2 * ease(Math.min(1, a.t / a.da));
      this.move(Math.sin(this.yaw) * l, Math.cos(this.yaw) * l);
      if (!this.display) checkHit(this, a);
      if (this.atk === a && a.t >= a.da) { a.phase = 'r'; a.t = 0; this.spin = 0; }
    } else if (a.phase === 'r' && (a.t >= a.dr || (this.buffer && this.isPlayer && a.ch < 2 && a.t >= a.dr * 0.5))) {   // a queued strike cuts the recovery short: that is the chain
      this.atk = null; this.chainT = 0;
      if (this.buffer) { const b = this.buffer; this.buffer = null; this.attack(b.type); }
    }
  }
  // Pose-driven footsteps for attacks, pivots, dodges, recoil and falls.
  // Cache a world anchor at the start of each beat; a planted sole never
  // inherits the body's velocity. Only a swinging foot follows the root.
  actionFeet(a) {
    const dead = this.dead, stagger = !dead && !a && this.stagger > 0;
    const mode = dead ? 'fall' : a ? a.phase : stagger ? 'catch' : 'evade';
    const start = mode !== this.footBeat || a !== this.footAttack;
    this.footBeat = mode; this.footAttack = a; this.lungeStep = false;
    const S = this.S, sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
    const u = a ? clamp(a.t/(mode==='w' ? a.dw : mode==='a' ? a.da : a.dr),0,1)
      : dead ? this.deadT : stagger ? this.recoilU : 1-this.evT/this.evTot;
    const side = this.evDir==='right' ? -1 : this.evDir==='left' ? 1 : 0;
    for (const f of this.feet) {
      if (start) { f.from.copy(f.p); f.yFrom = f.yaw; }
      const s = f.side, lead = s > 0;
      let lx = s*(this.stance===2 ? .16 : .125), lz = lead ? .15 : -.17;
      let yaw = this.yaw + (lead ? -.12 : .5), k=0, lift=0, pitch=0;
      if (dead) {
        const back = this.deathK === DEATHB, twist = this.deathK === DEATHS;
        k = beat(u,lead ? .08 : .19, back ? .78 : twist ? .88 : 1.33);
        lx = s*(twist ? .36 : .23);
        lz = back ? (lead ? .47 : .28) : twist ? -.08-s*.22 : (lead ? -.36 : -.48);
        yaw += (twist ? 1.24 : s*.32)*k;
        lift = (back ? .31 : twist ? .19 : .08)*Math.sin(Math.PI*k);
        pitch = (back ? -.65 : .62)*k;
      } else if (stagger) {
        const catchFoot = s===this.stagSide;
        k = beat(u,catchFoot ? .04 : .34,catchFoot ? .44 : .76);
        lx += s*.08; lz = catchFoot ? -.32 : .15;
        lift = .115*Math.sin(Math.PI*k);
      } else if (!a) {
        const first = side ? s===side : !lead;
        k = beat(u,first ? 0 : .16,first ? .66 : .96);
        lx += side*(first ? .17 : -.04); lz += side ? -.06 : first ? -.19 : .02;
        yaw -= side*(first ? .36 : .18);
        lift = (first ? .19 : .135)*Math.sin(Math.PI*k);
        pitch = Math.sin(2*Math.PI*k)*.4;
      } else if (mode==='w') {
        k = beat(u,lead ? .38 : 0,lead ? 1 : .65);
        if (lead) {
          lz -= a.dash ? .23 : .075; lift = k*(a.dash ? .38 : a.spin ? .19 : .11);
          pitch = k*.26;
        } else {
          lz -= .055; lx -= .045; lift = .055*Math.sin(Math.PI*k);
          yaw += a.spin ? -.45 : .16;
          if (a.dash) lift += .26*beat(u,.48,1);
        }
      } else if (mode==='a') {
        // The rear leg drives off its original contact until the lunge
        // actually takes the pelvis past it. Long dashes have a flight.
        const reach = ((this.pos.x-f.from.x)*sy + (this.pos.z-f.from.z)*cy)/S;
        k = lead || a.spin || a.dash ? u : beat(reach,.35,.76);
        lx += s*(a.spin ? .11 : .04);
        lz = lead ? (a.dash ? .46 : .34) : -.36;
        if (a.spin) {
          const ang = this.spin, cs = Math.cos(ang), sn = Math.sin(ang);
          const z = lz*cs-lx*sn; lx = lx*cs+lz*sn; lz = z;
          yaw += ang; k = beat(u,0,.26);
          lift = (lead ? .19 : .065)*Math.sin(Math.PI*u);
        } else {
          lift = (lead ? .105 : .12)*Math.sin(Math.PI*k);
          if (!lead && a.dash) lift += .15*u;
          pitch = (lead ? -.25 : .45)*Math.sin(Math.PI*k);
        }
      } else {
        k = beat(u,lead ? .5 : .02,lead ? .92 : .49);
        lift = (lead ? .055 : .13)*Math.sin(Math.PI*k);
        pitch = (lead ? .16 : .32)*Math.sin(2*Math.PI*k);
      }
      f.des.set(this.pos.x+S*(lx*cy+lz*sy),0,this.pos.z+S*(lz*cy-lx*sy));
      f.p.lerpVectors(f.from,f.des,k);
      f.p.y += lift*S;
      f.pitch = pitch;
      f.yaw = f.yFrom + angDiff(yaw,f.yFrom)*k;
      f.u = f.p.y < .001 ? 1 : k*.999;
    }
  }
  feetUpdate(dt) {
    const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw), spd = Math.hypot(this.vel.x, this.vel.z);
    const run = this.running && this.strideSpeed > 2.5, k = this.kneel, wide = this.stance === 2 ? 0.04 : 0;
    const lead = run ? .071 : .095;
    const vx = run ? this.strideX : this.vel.x, vz = run ? this.strideZ : this.vel.z;
    for (const f of this.feet) {
      let lx = f.side * (0.11 + wide), lz = f.side > 0 ? 0.15 : -0.17;
      if (k > 0.5 || this.down) lz = f.side > 0 ? 0.3 : -0.32;
      if (run) { lx = f.side * 0.08; lz = 0; }
      if (this.state === 'bow' || (this.state === 'busy' && this.busyPose === DRINK)) { lx = f.side * 0.1; lz = 0; }
      lx *= this.S; lz *= this.S;
      f.des.set(this.pos.x + lx * cy + lz * sy + vx * lead, 0, this.pos.z - lx * sy + lz * cy + vz * lead);
      f.desYaw = this.yaw + (run ? 0 : (f.side > 0 ? -0.12 : 0.5));
    }
    if (!this.feetInit) { for (const f of this.feet) { f.p.copy(f.des); f.yaw = f.desYaw; f.u = 1; } this.feetInit = true; }
    this.bob = 0;
    if (this.dead || (!this.down && this.state==='fight' && (this.atk || this.stagger>0 || this.evT>0))) {
      this.actionFeet(this.dead ? null : this.atk);
      return;
    }
    if (this.footBeat) {
      this.footBeat = this.footAttack = null;
      for (const f of this.feet) {
        if (f.p.y>.003) {
          f.u=0; f.from.copy(f.p); f.yFrom=f.yaw; f.span=.12;
        } else { f.u=1; f.pitch=0; }
      }
    }
    // A swing has a fixed duration and always gives the other foot its
    // support interval. Predict the root only over the remaining flight.
    const dur = run ? clamp(.78*this.S/this.strideSpeed,.09,.16) : .21;
    const thr = (run ? .085 : .135)*this.S;
    if (!this.feet.some(f => f.u < 1)) {
      let best = null, be = 0;
      for (const f of this.feet) {
        const err = Math.hypot(f.des.x-f.p.x,f.des.z-f.p.z)+Math.abs(angDiff(f.desYaw,f.yaw))*.15;
        const priority = err + (spd>1 && f.side!==this.lastStep ? .4*this.S : 0);
        if (err > thr && priority>be) { best=f; be=priority; }
      }
      if (best) {
        this.lastStep=best.side; best.u=0; best.from.copy(best.p); best.yFrom=best.yaw;
        const support = this.feet[best.side>0 ? 1 : 0].p;
        const leadDist = ((support.x-this.pos.x)*vx+(support.z-this.pos.z)*vz)/Math.max(this.strideSpeed,1);
        best.span = run ? clamp((leadDist+.5*this.S)/this.strideSpeed+dt,.065,dur) : dur;
      }
    }
    for (const f of this.feet) {
      if (f.u>=1) { f.p.y=0; f.pitch=0; continue; }
      const lame = this.limp && f.side<0, span = f.span*(lame ? 1.65 : 1);
      const u = f.u = Math.min(1,f.u+dt/span), arc = Math.sin(Math.PI*u);
      const remain = span*(1-u);
      f.des.x += vx*remain;
      f.des.z += vz*remain;
      f.p.lerpVectors(f.from,f.des,ease(u));
      f.p.y += this.S*arc*(lame ? .026 : run ? .215 : .089)*(1.2-.4*u);
      f.yaw = f.yFrom+angDiff(f.desYaw,f.yFrom)*ease(u);
      f.pitch = Math.sin(Math.PI*2*u)*(run ? .61 : .32);
      this.bob = this.S*((run ? .069 : .038)*arc - (run ? .055 : .022));
      if (u>=1 && (run || this.kind==='oni')) {
        dust.emit(_w[0].set(f.p.x,.05,f.p.z),this.kind==='oni' ? 7 : 2,.5,null,.4);
        if (this.kind==='oni') shake=Math.max(shake,.05);
      }
    }
  }
  // arms follow the game's stance and strike poses on top of the captured body motion
  updatePose(dt, now) {
    let D, kk = 11; const a = this.atk;
    if (this.stagger > (this.prevStagger || 0)) this.recoilLength = this.stagger + dt;
    this.prevStagger = this.stagger;
    this.recoilU = clamp(1-this.stagger/(this.recoilLength || 1),0,1);
    if (this.dead) { D = sampleKeys(this.deathK, this.deadT); D.roll += this.dRoll * clamp((this.deadT - 0.8) / 0.9, 0, 1); kk = 16; }
    else if (this.down) D = { ...DOWNP }, kk = 6;
    else if (this.state === 'bow') D = { ...BOW }, kk = 5;
    else if (this.state === 'busy') { if (this.busyKeys) { D = sampleKeys(this.busyKeys, this.busyT); kk = 26; } else D = { ...this.busyPose }, kk = 7; }
    else if (a) { D = strikePose(a); kk = 27; }
    else if (this.stagger > 0) {
      D = sampleKeys(RECOIL,this.recoilU);
      if (this.stagSide<0) D=mir(D);
      D = lp(D,STANCES[this.stance],beat(this.recoilU,.72,1));
      kk = 25;
    }
    else if (this.parryT < TUNE.parryWin) {
      // A low catch and a short spring back into guard.
      const u = this.parryT / TUNE.parryWin, snap = Math.sin(Math.PI * u);
      D = { ...PARRY }; kk = 36;
      D.hy += 0.16 * u; D.hx += 0.21 * (u - 0.5); D.rz -= 0.38 * snap;
      D.roll += 0.23 * snap; D.tw += 0.34 * (u - 0.5); D.hipY -= 0.095 * snap;
    }
    else if (this.kind === 'zombie') {
      const zp = this.dripT * 9 + this.dRoll * 20; D = { ...ZPOSE }; D.hx += Math.sin(now * 1.3 + zp) * 0.07; D.hy += Math.sin(now * 2.1 + zp) * 0.06; D.roll = Math.sin(now * 0.9 + zp) * 0.14; D.tw += Math.sin(now * 1.1 + zp) * 0.2; D.head += Math.sin(now * 0.7 + zp) * 0.22;
      if (this.state === 'rise') { const u = clamp(this.riseT / 1.8, 0, 1); D.hipY -= 0.7 * u; D.lean += 0.8 * u; D.hy -= 0.4 * u; kk = 6; }
    }
    else if (this.kind === 'archer') { const u = ease(clamp(this.drawT / 0.8, 0, 1)); D = lp(BOWP, DRAWP, u); D.hy += Math.sin(now * 2 + this.yaw) * 0.01; kk = 9; }
    else if (this.kind === 'oni') { D = { ...ONIP }; D.lean += Math.sin(now * 1.4) * 0.03; D.hy += Math.sin(now * 1.4) * 0.02; }
    else if (this.evT > 0) {
      const u = 1 - this.evT / this.evTot, dip = Math.sin(Math.PI * Math.sqrt(u));
      const sd = this.evDir === 'right' ? -1 : this.evDir === 'left' ? 1 : 0;
      D = { ...STANCES[this.stance] }; kk = 26;
      const land = Math.sin(Math.PI*beat(u,.51,1));
      D.hipY -= (sd ? .2 : .105)*dip + .18*land;
      D.hipT -= sd*(.37*dip-.33*land); D.hipZ += sd ? .04*land : -.14*dip;
      D.roll += sd*.23*land; D.head += .22*land;
      D.lean += (sd ? .14 : .45)*land;
      D.hz += sd ? -.14*dip : .12*dip;
      D.lean += (sd ? 0.27 : -0.38) * dip; D.roll -= sd * 0.44 * dip;
      D.tw += sd * 0.65 * dip; D.head += 0.14 * dip;
      D.hx -= sd * 0.22 * dip; D.rz += sd * 0.61 * dip;
      D.hy += (0.36 - D.hy) * dip; D.rx -= (sd ? 0.45 : 0.88) * dip;
    }
    else if (this.running) {
      D = { ...RUNP };
      D.hipY += .03; D.tw += this.gait*.55; D.hx -= this.gait*.24;
      D.hz += this.gait*.28; D.roll -= this.gait*.29;
    }
    else {
      D = { ...STANCES[this.stance] };
      const breath = Math.sin(now * 2 + this.yaw), ready = clamp(this.riposteT * 2, 0, 1);
      D.hy += breath * 0.027 + ready * 0.09; D.ry += Math.sin(now * 0.8 + this.yaw * 2) * 0.06;
      D.hipY -= 0.016 * breath + 0.08 * ready; D.tw += 0.052 * breath - 0.29 * ready;
      D.head += 0.045 * Math.cos(now * 2 + this.yaw); D.hz -= 0.14 * ready;
    }
    // the body leans into where it is going
    if (!this.dead && !this.down && !a && this.state === 'fight') {
      const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw), fwd = this.vel.x * sy + this.vel.z * cy, side = this.vel.x * cy - this.vel.z * sy;
      D.lean += clamp(fwd, -3, 5.5) * 0.032; D.roll -= clamp(side, -3, 3) * 0.045; D.hipY -= Math.min(0.05, Math.abs(side) * 0.02);
    }
    // a damped spring on every pose channel: the body arrives with a little weight behind it and settles,
    // where a plain blend only ever slows down. Stiff during a cut so the edge is still where the game says
    const w = kk * 1.9, zeta = a && a.phase === 'a' ? 1 : this.dead ? 0.9 : 0.74, n = Math.max(1, Math.ceil(w * dt / 0.45)), h = dt / n, pv = this.poseV || (this.poseV = {});
    for (const key of PK) {
      let x = this.cur[key], v = pv[key] || 0; const t = D[key];
      for (let i = 0; i < n; i++) { v += (w * w * (t - x) - 2 * zeta * w * v) * h; x += v * h; }
      // Damped transitions at entry and exit, exact authored keys across
      // the active window. Never advance the visual clock during hit stop.
      if (a && dt>0 && !this.dead && !this.down && this.state==='fight') {
        const lock = a.phase!=='r' ? 1 : 1-beat(a.t/a.dr,.58,.94);
        x += (t-x)*lock;
        // Buffered attacks can inherit the actual last pose velocity.
        v += ((t-this.cur[key])/dt-v)*lock;
      }
      this.cur[key] = x; pv[key] = v;
    }
  }
  visual(dt) {
    const now = this.motionTime = (this.motionTime || 0) + dt;
    const S = this.S;
    this.root.position.copy(this.pos); this.root.rotation.y = this.yaw + this.spin;
    if (!this.lastPos) this.lastPos = this.pos.clone();
    if (dt > 0) {
      const v = _w[0].subVectors(this.pos, this.lastPos).divideScalar(dt);
      this.strideX=clamp(v.x,-8,8); this.strideZ=clamp(v.z,-8,8); this.strideSpeed=Math.hypot(this.strideX,this.strideZ);
      this.vel.lerp(v,1-Math.exp(-10*dt));
    }
    this.lastPos.copy(this.pos);
    const a = this.atk;
    this.updatePose(dt, now);
    const c = this.cur;
    this.kneel += (((this.wounds.leg || this.down) && !this.dead ? 1 : 0) - this.kneel) * (1 - Math.exp(-5 * dt));
    this.flinch *= Math.exp(-5 * dt);
    // impact spring on the blade
    this.impV.addScaledVector(this.impP, -260 * dt).multiplyScalar(Math.exp(-14 * dt)); this.impP.addScaledVector(this.impV, dt);
    this.feetUpdate(dt);
    const sway = this.dead ? 0 : Math.sin(now * 0.6 + this.yaw * 3) * 0.012 * (1 - this.kneel);
    // weight rides over the planted feet, and the pelvis turns with the stride while the chest answers it
    const f0 = this.feet[0].p, f1 = this.feet[1].p, sy0 = Math.sin(this.yaw), cy0 = Math.cos(this.yaw), mx = (f0.x + f1.x) / 2 - this.pos.x, mz = (f0.z + f1.z) / 2 - this.pos.z;
    const kf = 1 - Math.exp(-12 * dt), live = this.dead ? 0 : 1;
    const support = clamp((f1.y-f0.y)/S*5,-1,1);
    const shift = (mx*cy0-mz*sy0)*.35 + support*.09*S;
    this.swayX += (clamp(shift,-.13*S,.13*S)*live-this.swayX)*kf;
    const stride = ((f0.x - f1.x) * sy0 + (f0.z - f1.z) * cy0) / S - 0.32;
    this.gait += (clamp(stride * 0.55, -0.3, 0.3) * live * (this.atk ? 0.3 : 1) - this.gait) * kf;
    this.hipsG.position.set(sway + this.swayX, (0.88 + c.hipY - 0.3 * this.kneel + this.bob) * S, (c.hipZ + 0.04 * this.kneel) * S);
    this.hipsG.rotation.set(c.hipP, c.hipT - this.gait, -.085*support*live);
    // Keep contacts reachable by yielding at the pelvis, never lengthening
    // the shin or dragging a planted ankle across the ground.
    if (!this.dead) {
      const pelvis = this.hipsG.position, root = this.root.quaternion;
      let limit = pelvis.y;
      for (const f of this.feet) {
        const h = _w[0].set(f.side*.095*S,-.02*S,0).applyQuaternion(this.hipsG.quaternion);
        const y = h.y;
        h.add(pelvis).applyQuaternion(root).add(this.pos);
        const room = (.885*S)**2 - (h.x-f.p.x)**2 - (h.z-f.p.z)**2;
        limit = Math.min(limit,f.p.y+.07*S-y+Math.sqrt(Math.max(0,room)));
      }
      pelvis.y = Math.max(pelvis.y-.18*S,limit);
    }
    const breath = this.dead ? 0 : Math.sin(now * 1.7 + this.yaw) * 0.012;
    if (!this.velS) { this.velS = this.vel.clone(); this.dragF = 0; this.dragS = 0; this.dragVF = 0; this.dragVS = 0; this.headY = 0; this.headYV = 0; }
    { const ax = this.vel.x - this.velS.x, az = this.vel.z - this.velS.z; this.velS.lerp(this.vel, 1 - Math.exp(-7 * dt));
      const tf = clamp((ax * sy0 + az * cy0) * -0.05, -0.16, 0.16) * live, ts = clamp((ax * cy0 - az * sy0) * 0.05, -0.14, 0.14) * live, h2 = Math.min(dt, 0.033);
      this.dragVF += (190 * (tf - this.dragF) - 15 * this.dragVF) * h2; this.dragF += this.dragVF * h2;
      this.dragVS += (190 * (ts - this.dragS) - 15 * this.dragVS) * h2; this.dragS += this.dragVS * h2; }
    const dF = this.dragF, dS = this.dragS;
    this.chestG.rotation.set(c.lean - this.flinch * 0.3 + breath + dF, c.tw + this.gait * 1.5, c.roll + this.flinch * 0.1 * this.stagSide + dS);
    if (!this.swordFall) {
      this.hands.position.set(c.hx + this.impP.x * 0.08, c.hy + this.impP.y * 0.08, c.hz + this.impP.z * 0.08);
      this.hands.rotation.set(c.rx + this.impP.y * 0.25, c.ry + this.impP.x * 0.25, c.rz);
      // The grips share a single rigid transform. Project that transform
      // into the overlap of the two reach spheres (including the palms),
      // instead of letting an unreachable target leave the fists behind.
      if (!this.bowStr && !this.dead) {
        for (let pass=0;pass<2;pass++) for (let i=0;i<2;i++) {
          if (!i && (this.running || this.state==='busy')) continue;
          const d = _w[1].copy(this.gripL[i]).applyQuaternion(this.hands.quaternion).add(this.hands.position);
          d.x -= i ? -.185 : .185; d.y -= .5;
          const len = d.length();
          if (len>.569) this.hands.position.addScaledVector(d,.569/len-1);
        }
      }
    }
    let hy = 0; const opp = foeOf(this);
    if (opp && opp !== this && !this.dead) hy = clamp(angDiff(Math.atan2(opp.pos.x - this.pos.x, opp.pos.z - this.pos.z), this.yaw + c.hipT + c.tw), -0.8, 0.8);
    { const h2 = Math.min(dt, 0.033); this.headYV += (120 * (hy - this.headY) - 17 * this.headYV) * h2; this.headY += this.headYV * h2; }
    this.headG.rotation.set(c.head - (this.dead ? 0 : (c.lean + c.hipP) * 0.5) - dF * 1.3, this.headY - (this.dead ? 0 : this.gait * 0.5), -dS * 1.2);
    this.root.updateMatrixWorld(true);
    // ---- legs (IK to planted feet)
    for (let i = 0; i < 2; i++) {
      const ft = this.feet[i], side = ft.side;
      const hip = this.hipsG.localToWorld(_w[1].set(side * 0.095, -0.02, 0));
      const ank = _w[2].set(ft.p.x, ft.p.y + 0.07 * S, ft.p.z);
      const pole = _w[3].set(Math.sin(ft.yaw) + side * 0.15 * Math.cos(ft.yaw), 0.05, Math.cos(ft.yaw) - side * 0.15 * Math.sin(ft.yaw));
      const knee = _w[4], end = _w[5];
      ik2(hip, ank, 0.45 * S, 0.44 * S, pole, knee, end);
      orient(this.thigh[i], hip, knee, pole); orient(this.shin[i], knee, end, pole);
      const ground = Math.sin(ft.pitch || 0)*(ft.pitch>0 ? .175 : -.075)*S;
      this.footM[i].position.set(end.x, Math.max(ground, end.y - 0.07 * S), end.z); this.footM[i].rotation.set(ft.pitch || 0, ft.yaw, 0, 'YXZ');
      this.caps[i * 2].a.copy(hip); this.caps[i * 2].b.copy(knee); this.caps[i * 2].r = 0.1 * S;
      this.caps[i * 2 + 1].a.copy(knee); this.caps[i * 2 + 1].b.copy(end); this.caps[i * 2 + 1].r = 0.085 * S;
      if (i === 0) this.shinMid = (this.shinMid || new V3()).copy(knee).add(end).multiplyScalar(0.5);
    }
    // ---- arms (IK to the grip)
    const swordFree = !!this.swordFall;
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? 1 : -1; // 0 = left, 1 = right
      const sh = this.chestG.localToWorld(_w[6].set(side * 0.185, 0.5, 0));
      const pd = _w[7].set(side * 0.7, -0.6, -0.35).transformDirection(this.chestG.matrixWorld);
      let tgt;
      if (swordFree || this.dead) { tgt = this.chestG.localToWorld(_w[8].set(side * 0.26, 0.2, 0.32)); if (tgt.y < 0.05) tgt.y = 0.05; }
      else if (i === 0 && this.state === 'busy' && this.busyPose === DRINK) tgt = this.headG.localToWorld(_w[8].set(0.03, 0.0, 0.14));
      else if (i === 0 && this.state === 'busy' && this.busyPose === BIND) {
        tgt = _w[8].copy(this.wounds.leg && this.shinMid ? this.shinMid : this.fArm[1].position);
        tgt.x += Math.sin(now * 9) * 0.05; tgt.z += Math.cos(now * 9) * 0.05; tgt.y += 0.04;
      } else if (i === 0 && this.running) { tgt = this.chestG.localToWorld(_w[8].set(.27,.21 + Math.abs(this.gait)*.44,-.92*this.gait)); }
      else tgt = this.hands.localToWorld(_w[8].copy(this.gripL[i]));
      const el = _w[9], wr = _w[10];
      ik2(sh, tgt, 0.27 * S, 0.26 * S, pd, el, wr);
      orient(this.uArm[i], sh, el, pd); orient(this.fArm[i], el, wr, pd);
      _w[11].subVectors(wr, el).normalize().add(wr);
      orient(this.fist[i], wr, _w[11], pd);
    }
    if (this.bowStr) { // the string follows the draw, and the arrow sits on it
      const u = ease(clamp(this.drawT / 0.8, 0, 1)), nz0 = this.bowTip[0].z - 0.42 * u, sp = this.bowStr.geometry.attributes.position;
      this.gripL[1].z = nz0; sp.setXYZ(0, 0, this.bowTip[0].y, this.bowTip[0].z); sp.setXYZ(1, 0, 0, nz0); sp.setXYZ(2, 0, this.bowTip[1].y, this.bowTip[1].z); sp.needsUpdate = true;
      this.nock.visible = this.drawT > 0.15 && !this.dead; this.nock.position.z = nz0 + 0.37;
    }
    if (this.ring) { this.ring.visible = this.down; if (this.down) { this.ring.position.set(this.pos.x, 0.03, this.pos.z); this.ring.scale.setScalar(0.35 + 0.65 * clamp(this.downT / DOWN_T, 0, 1)); this.ring.material.opacity = 0.5 + 0.3 * Math.sin(now * 6); } }
    this.gourd.visible = this.state === 'busy' && this.busyPose === DRINK;
    this.cloth.visible = this.state === 'busy' && this.busyPose === BIND;
    // ---- cloth + chains
    this.hak.step(dt, this.caps);
    if (this.haori) this.haori.step(dt, this.caps);
    for (const ch of this.chains) ch.step(dt);
    // ---- wounds
    this.kyM.color.copy(this.kyBase); if (this.wounds.leg) this.kyM.color.lerp(_c3.setHex(0x7a2226), 0.55);
    this.foreM.color.copy(this.foreBase); if (this.wounds.arm) this.foreM.color.lerp(_c3.setHex(0x7a2226), 0.5);
    if (!this.dead && (this.wounds.leg || this.wounds.arm)) {
      this.dripT -= dt;
      if (this.dripT <= 0) { this.dripT = rand(0.25, 0.6); blood.emit(this.wounds.leg && this.shinMid ? this.shinMid : this.fArm[1].position, 1, 0.1, null, 0); }
    }
    this.post(dt, a);
  }
  post(dt, a) {
    // ---- sword release on death
    if (this.dead && !this.swordFall && this.deadT > 0.22) {
      scene.attach(this.hands); this.swordFall = { v: new V3(rand(-0.8, 0.8), 1.2, rand(-0.8, 0.8)), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, rand(0, 6), 0, 'YXZ')), landed: 0 };
    }
    if (this.swordFall && !this.swordGiven) {
      const sf = this.swordFall, hp = this.hands.position;
      if (hp.y > 0.035) { sf.v.y -= 9.8 * dt; hp.addScaledVector(sf.v, dt); if (hp.y <= 0.035) { hp.y = 0.035; SFX.block(); } }
      else { sf.landed += dt; }
      this.hands.quaternion.slerp(sf.q, 1 - Math.exp(-7 * dt));
      if (sf.landed > 0.35 && this.dropItem) {
        const mid = this.hands.localToWorld(_w[0].set(0, this.blade * 0.45, 0));
        makeItem('sword', mid.x, mid.z, this.dropItem, this.hands); this.swordGiven = true; this.dropItem = null;
      }
    }
    // ---- trail
    if (!this.swordFall) {
      this.hands.localToWorld(tv1.copy(this.baseL)); this.hands.localToWorld(tv2.copy(this.tipL));
      // A thin silver rim and a translucent wash, both bound to the actual pose.
      this.tPos.copyWithin(9, 0, (TN - 1) * 9);
      tv1.toArray(this.tPos, 0); tv2.toArray(this.tPos, 6);
      _w[0].lerpVectors(tv1, tv2, 0.87).toArray(this.tPos, 3);
      if (!this.trailInit) {
        for (let i = 1; i < TN; i++) this.tPos.copyWithin(i * 9, 0, 9);
        this.trailInit = true;
      }
    }
    const cut = a && (a.phase === 'a' || (a.phase === 'r' && a.t < 0.05));
    const flick = this.state === 'busy' && this.busyKeys === FLOURISH && this.busyT > 0.32 && this.busyT < 0.51;
    const catchLight = !a && this.state === 'fight' && this.parryT < TUNE.parryWin;
    const pulse = catchLight ? Math.sin(Math.PI * this.parryT / TUNE.parryWin) : 0;
    const want = cut ? 0.96 : flick ? 0.66 : 0.47 * pulse;
    this.trailA += (want - this.trailA) * (1 - Math.exp(-(want ? 40 : 11) * dt));
    this.trail.material.visible = this.trailA > 0.015;
    if (this.trail.material.visible) {
      const col = this.tCol;
      for (let i = 0; i < TN; i++) {
        const v = this.trailA * (1 - i / (TN - 1)) ** 1.6, k = i * 9;
        col[k] = col[k + 1] = col[k + 2] = 0;
        col[k + 3] = v * 0.28; col[k + 4] = v * 0.33; col[k + 5] = v * 0.43;
        col[k + 6] = v * 1.2; col[k + 7] = v * 1.16; col[k + 8] = v * 1.06;
      }
      this.trail.geometry.attributes.position.needsUpdate = true; this.trail.geometry.attributes.color.needsUpdate = true;
    }
    if (this.ink) this.ink.step(this, dt, pulse || (flick ? 0.65 : cut ? 0.42 : 0));
    this.hipsG.getWorldPosition(_w[0]); this.shadow.position.set(_w[0].x, 0.02, _w[0].z);
  }
  zombieAI(dt, p) {
    const e = this;
    if (e.state === 'rise') { e.riseT -= dt; e.speedNow = 0; if (e.riseT <= 0) e.state = 'fight'; return; }
    const dx = p.pos.x - e.pos.x, dz = p.pos.z - e.pos.z, d = Math.max(0.01, Math.hypot(dx, dz));
    e.yaw = turn(e.yaw, Math.atan2(dx, dz), (e.atk ? 1.2 : 3) * dt);
    e.cd -= dt;
    if (!alive(p) || e.atk || e.stagger > 0) { e.speedNow = 0; return; }
    if (d < 1.3 && e.cd <= 0) { e.attack('claw'); e.cd = rand(1.1, 2.0); return; }
    const sp = (e.wounds.leg ? 0.35 : 0.85) * (e.zspd || 1);
    if (d > 1.0) { e.move(dx / d * sp * dt, dz / d * sp * dt); e.speedNow = sp; } else e.speedNow = 0;
  }
  // the oni: slow, does not guard, and its club comes down on a patch of ground rather than on a stance
  oniAI(dt, p) {
    const e = this, dx = p.pos.x - e.pos.x, dz = p.pos.z - e.pos.z, d = Math.max(0.01, Math.hypot(dx, dz));
    if (Math.hypot(e.pos.x, e.pos.z) < 15) e.bound = true;
    e.yaw = turn(e.yaw, Math.atan2(dx, dz), (e.atk ? (e.atk.phase === 'w' ? 1.5 : 0) : 2.6) * dt);
    e.cd -= dt;
    if (!alive(p) || e.atk || e.stagger > 0) { e.speedNow = 0; return; }
    if (d < 2.6 && e.cd <= 0) { e.attack('smash'); e.cd = rand(1.4, 2.4); SFX.roar(0.3); return; }
    const sp = e.wounds.leg ? 0.6 : 1.3;
    if (d > 1.9) { e.move(dx / d * sp * dt, dz / d * sp * dt); e.speedNow = sp; } else e.speedNow = 0;
  }
  // the spearman: owns the three metres in front of him and nothing to either side
  spearAI(dt, p) {
    const e = this, dx = p.pos.x - e.pos.x, dz = p.pos.z - e.pos.z, d = Math.max(0.01, Math.hypot(dx, dz)), face = Math.atan2(dx, dz);
    if (Math.hypot(e.pos.x, e.pos.z) < 15) e.bound = true;
    e.yaw = turn(e.yaw, face, (e.atk ? (e.atk.phase === 'w' && e.atk.t < e.atk.dw * 0.6 ? 2.2 : 0) : 4.5) * dt);
    e.cd -= dt; e.think -= dt;
    if (!alive(p) || e.atk || e.stagger > 0) { e.speedNow = 0; return; }
    if (e.think <= 0) { e.think = rand(1, 2.2); e.strafe = Math.random() < 0.5 ? 0 : (Math.random() < 0.5 ? -1 : 1); e.setStance(Math.random() * 3 | 0); }
    if (d < 3.3 && d > 1.3 && e.cd <= 0 && Math.abs(angDiff(face, e.yaw)) < 0.3) { e.attack('pike'); e.cd = rand(1.5, 2.5) * (e.tempo || 1); return; }
    const fx = dx / d, fz = dz / d, radial = d > 3.0 ? 1 : d < 2.2 ? -1 : 0, sp = e.wounds.leg ? 0.6 : radial < 0 ? 1.35 : 1.75;
    e.move((fx * radial - fz * e.strafe * 0.5) * sp * dt, (fz * radial + fx * e.strafe * 0.5) * sp * dt); e.speedNow = radial || e.strafe ? sp : 0;
  }
  // the shinobi: never where the last cut left him. Strikes once, then is behind someone else
  shinobiAI(dt, p) {
    const e = this, dx = p.pos.x - e.pos.x, dz = p.pos.z - e.pos.z, d = Math.max(0.01, Math.hypot(dx, dz));
    if (Math.hypot(e.pos.x, e.pos.z) < 15) e.bound = true;
    if (e.dashT > 0) { e.dashT -= dt; e.move(e.dv.x * dt, e.dv.z * dt); e.speedNow = 5; e.yaw = turn(e.yaw, Math.atan2(e.dv.x, e.dv.z), 14 * dt); if (e.dashT <= 0) dust.emit(_w[0].set(e.pos.x, 0.6, e.pos.z), 26, 1.2, null, 1.2); return; }
    e.yaw = turn(e.yaw, Math.atan2(dx, dz), (e.atk ? 3 : 9) * dt);
    e.cd -= dt; e.think -= dt;
    if (!alive(p) || e.stagger > 0) { e.speedNow = 0; return; }
    if (e.evT > 0) return;
    if (e.atk) { e.speedNow = 0; return; }
    if (e.wantStep && !e.wounds.leg) {
      e.wantStep = false; const live = players.filter(alive), q = live[Math.random() * live.length | 0] || p, an = q.yaw + Math.PI + rand(-0.9, 0.9);
      let tx = q.pos.x + Math.sin(an) * 2.5, tz = q.pos.z + Math.cos(an) * 2.5; const tr = Math.hypot(tx, tz); if (tr > 14) { tx *= 14 / tr; tz *= 14 / tr; }
      e.dv.set(tx - e.pos.x, 0, tz - e.pos.z); const l = e.dv.length(); e.dashT = clamp(l / 13, 0.18, 0.6); e.dv.multiplyScalar(1 / Math.max(e.dashT, 0.01)); e.lock = q; e.cd = Math.max(e.cd, 0.45);
      dust.emit(_w[0].set(e.pos.x, 0.6, e.pos.z), 34, 1.4, null, 1.4); SFX.smoke(); return;
    }
    // a swing he can see coming is a swing he is usually not there for
    if (p.atk && p.atk !== e.seenAtk && d < 3.2) { e.seenAtk = p.atk; if (p.atk.type !== 'kiai' && !p.atk.rip && Math.random() < 0.55 && e.evade(Math.random() < 0.5 ? 'back' : Math.random() < 0.5 ? 'left' : 'right')) return; }
    if (e.think <= 0) { e.think = rand(0.5, 1.2); e.strafe = Math.random() < 0.5 ? -1 : 1; e.setStance(Math.random() * 3 | 0); }
    if (d < 1.95 && e.cd <= 0) { e.attack(Math.random() < 0.6 ? 'cut' : 'sweep'); e.cd = rand(1.4, 2.4) * (e.tempo || 1); e.wantStep = true; return; }
    const fx = dx / d, fz = dz / d, radial = d > 1.8 ? 1 : d < 1.2 ? -1 : 0, sp = e.wounds.leg ? 1.1 : 3.4, k = d < 4 ? 0.7 : 0.15;
    e.move((fx * radial - fz * e.strafe * k) * sp * dt, (fz * radial + fx * e.strafe * k) * sp * dt); e.speedNow = sp;
  }
  // the archer: holds a range, draws for a long breath, and has nothing to answer a blade with
  archerAI(dt, p) {
    const e = this, dx = p.pos.x - e.pos.x, dz = p.pos.z - e.pos.z, d = Math.max(0.01, Math.hypot(dx, dz));
    if (Math.hypot(e.pos.x, e.pos.z) < 14.5) e.bound = true;
    e.yaw = turn(e.yaw, Math.atan2(dx, dz), 5 * dt);
    if (e.stagger > 0 || !alive(p)) { e.drawT = 0; e.speedNow = 0; return; }
    if (e.evT > 0) return;
    if (e.drawT > 0) {
      e.drawT += dt; e.speedNow = 0;
      if (d < 2.6) { e.drawT = 0; e.cd = 1; e.evade('back'); return; }
      if (e.drawT > 1.2) { loose(e, p); e.drawT = 0; e.cd = rand(2.4, 4) * (e.tempo || 1); e.kick(0, 0.4, -1.5); }
      return;
    }
    e.cd -= dt; e.think -= dt;
    if (e.think <= 0) { e.think = rand(0.8, 1.8); e.strafe = Math.random() < 0.3 ? 0 : (Math.random() < 0.5 ? -1 : 1); }
    if (d < 3.4 && e.evCD <= 0 && Math.random() < 3 * dt) e.evade('back');
    const fx = dx / d, fz = dz / d, radial = !e.bound ? 1 : d > 11.5 ? 1 : d < 7 ? -1 : 0, sp = radial < 0 ? 2.1 : 1.5;
    e.move((fx * radial - fz * e.strafe * 0.6) * sp * dt, (fz * radial + fx * e.strafe * 0.6) * sp * dt); e.speedNow = sp * (radial || e.strafe ? 1 : 0);
    if (e.cd <= 0 && e.bound && d < 15 && d > 3) { e.drawT = 0.001; SFX.draw(); }
  }
  ai(dt) {
    const e = this; if (e.dead) return;
    const p = foeOf(e) || players[0]; if (!p) return;
    if (e.kind === 'zombie') return e.zombieAI(dt, p);
    if (e.kind === 'oni') return e.oniAI(dt, p);
    if (e.kind === 'archer') return e.archerAI(dt, p);
    if (e.kind === 'spear') return e.spearAI(dt, p);
    if (e.kind === 'shinobi') return e.shinobiAI(dt, p);
    const dx = p.pos.x - e.pos.x, dz = p.pos.z - e.pos.z, d = Math.max(0.01, Math.hypot(dx, dz)), face = Math.atan2(dx, dz);
    if (Math.hypot(e.pos.x, e.pos.z) < 15) e.bound = true;
    if (e.state === 'flee') {
      e.yaw = turn(e.yaw, Math.atan2(-dx, -dz), 5 * dt); if (e.stagger > 0) { e.speedNow = 0; return; }
      e.bound = false; e.running = !e.wounds.leg; const sp = e.wounds.leg ? 1.1 : 4.2;
      e.move(-dx / d * sp * dt, -dz / d * sp * dt); e.speedNow = sp;
      if (Math.hypot(e.pos.x, e.pos.z) > 21) { rivals.push({ opts: e.opts, name: e.name, grudge: favMove(), at: kills }); e.remove(); removeEnemy(e); if (gameMode === 'duel') spawnT = 2.5; }
      return;
    }
    if (e.state === 'enter') {
      e.yaw = turn(e.yaw, face, 4 * dt); const s = 1.45; e.move(dx / d * s * dt, dz / d * s * dt); e.speedNow = s;
      if (d < 6.2 && e.bound) { e.state = 'bow'; e.bowT = 1.8; e.speedNow = 0; SFX.bell(); }
      return;
    }
    if (e.state === 'bow') { e.speedNow = 0; e.yaw = turn(e.yaw, face, 4 * dt); e.bowT -= dt; if (e.bowT <= 0) { e.state = 'fight'; e.cd = rand(0.6, 1.2); } return; }
    e.yaw = turn(e.yaw, face, (e.atk ? 2.5 : 6) * dt);
    if (!alive(p)) { e.speedNow = 0; return; }
    e.cd -= dt;
    if (e.rival && !e.atk && e.evT <= 0 && Math.random() < dt * 0.7) { const [gt, gs] = e.rival.grudge.split('_'); e.setStance(TGT[gt][+gs]); }
    if (e.react) {
      e.react.t -= dt;
      if (e.react.t <= 0) {
        const r = Math.random(), h = e.react.h, ty = e.react.type, sk = Math.min(0.95, e.skill * TUNE.aiSkill + (e.rival && e.rival.grudge.startsWith(ty) ? 0.3 : 0)); e.react = null;
        if (!e.atk && e.stagger <= 0) {
          const side = Math.random() < 0.5 ? 'left' : 'right';
          if (r < sk * 0.3) e.wantParry = true;
          else if (r < sk * 0.55) e.evade(ty === 'thrust' ? side : ty === 'sweep' ? 'back' : (Math.random() < 0.5 ? side : 'back'));
          else if (r < sk) e.setStance(h);
          else if (r < sk + 0.12) e.evade('back');
        }
      }
    }
    if (!p.atk) e.wantParry = false;
    if (e.wantParry && p.atk && p.atk.phase === 'w' && p.atk.dw - p.atk.t < 0.1) { e.parryT = 0; e.wantParry = false; }
    if (e.atk || e.stagger > 0 || e.evT > 0) { if (e.evT <= 0) e.speedNow = 0; return; }
    const fx = dx / d, fz = dz / d, rx = -fz, rz = fx; let vx = 0, vz = 0;
    if (e.dodge > 0) { e.dodge -= dt; vx = -fx * 4; vz = -fz * 4; }
    else {
      e.think -= dt;
      if (e.think <= 0) {
        e.think = rand(0.35, 0.95) * e.tempo;
        e.strafe = Math.random() < 0.35 ? 0 : (Math.random() < 0.5 ? -1 : 1);
        e.ideal = rand(1.7, 2.7);
        if (d < 3 && Math.random() < 0.12 * e.skill * TUNE.aiSkill) e.evade(Math.random() < 0.5 ? 'left' : 'right');
        if (Math.random() < 0.45) e.setStance(Math.random() < e.smart ? (p.stance + 1 + (Math.random() * 2 | 0)) % 3 : (Math.random() * 3 | 0));
      }
      if (e.target !== p) { e.target = p; e.engaged = false; }
      if (!e.engaged && enemies.filter(o => o !== e && !o.dead && o.target === p && o.engaged).length < 2) e.engaged = true;
      if (!e.engaged) { e.ideal = 3.8; e.cd = Math.max(e.cd, 0.5); }
      const sp = e.wounds.leg ? 0.6 : 1.6;
      const radial = d > e.ideal + 0.25 ? 1 : (d < e.ideal - 0.35 ? -0.8 : 0);
      vx = (fx * radial + rx * e.strafe * 0.7) * sp; vz = (fz * radial + rz * e.strafe * 0.7) * sp;
      if (e.cd <= 0 && e.stanceT > 0.22) {
        const T3 = ['cut', 'sweep', 'thrust']; let t = T3[Math.random() * 3 | 0];
        if (Math.random() < e.smart) { const good = T3.filter(x => TGT[x][e.stance] !== p.stance); if (good.length) t = good[Math.random() * good.length | 0]; }
        if (d > 2.0 + (e.blade - 1)) t = 'thrust';
        const reach = (ATK[t].reach + (e.blade - 1)) * TUNE.reach;
        if (d < reach - 0.1 && Math.random() < e.aggr * TUNE.aiAggr * dt) { e.attack(t); e.cd = rand(0.7, 1.6) * e.tempo; }
      }
    }
    e.move(vx * dt, vz * dt); e.speedNow = Math.hypot(vx, vz);
  }
}

// ---------- combat resolution ----------
function checkHit(att, a) {
  const reach = (a.spec.reach + (att.kind === 'ronin' ? att.blade - 1 : 0) + a.reachB + (att.isPlayer ? 0.2 * lvl('reach') : 0)) * TUNE.reach;
  if (att.isPlayer && dragon && !dragon.dead && !a.dragonHit) dragon.tryHit(att, a, reach);
  if (a.hit) return;
  if (a.type === 'smash') return smash(att, a);
  if (a.type === 'kiai') { if (a.t >= a.da * 0.3) kiaiBurst(att, a, reach); return; }
  const pool = att.isPlayer ? enemies : players, hits = [];
  for (const def of pool) {
    if (def.dead || def.down || def === att) continue;
    const dx = def.pos.x - att.pos.x, dz = def.pos.z - att.pos.z, d = Math.hypot(dx, dz);
    if (d > reach + (def.S - 1) * 0.5 || Math.abs(angDiff(Math.atan2(dx, dz), att.yaw + att.spin)) > a.arc) continue;
    hits.push([d, def]);
  }
  if (!hits.length) return;
  a.hit = true; hits.sort((x, y) => x[0] - y[0]);
  for (const [d, def] of (a.type === 'sweep' ? hits.slice(0, a.ch === 2 ? 5 : 3) : hits.slice(0, 1))) { if (att.atk !== a) break; resolveHit(att, a, def, d, reach); }
  if (a.ch === 2) shake = Math.max(shake, 0.22);
}
// the club lands on a place, not a person: get out of the place, or turn it with a parry
function smash(att, a) {
  a.hit = true;
  const fx = Math.sin(att.yaw), fz = Math.cos(att.yaw), ip = new V3(att.pos.x + fx * 1.9, 0.1, att.pos.z + fz * 1.9);
  dust.emit(ip, 70, 2.4, null, 1.8); sparks.emit(ip, 10, 2, null, 1); SFX.slam(); shake = Math.max(shake, 0.4); hitStop = 0.05;
  const near = players.filter(p => alive(p) && (Math.hypot(p.pos.x - ip.x, p.pos.z - ip.z) < 1.75 || Math.hypot(p.pos.x - att.pos.x, p.pos.z - att.pos.z) < 1.1));
  const turned = near.find(p => p.evT <= 0 && p.parryT < TUNE.parryWin && !p.atk && Math.abs(angDiff(Math.atan2(att.pos.x - p.pos.x, att.pos.z - p.pos.z), p.yaw)) < 1.2);
  if (turned) {
    sparks.emit(ip.clone().setY(1.2), 40, 2.8, null, 1.4); SFX.clash(); hitStop = 0.12; att.atk = null; att.stagger = 1.5; att.stagSide = 1; att.kick(-2.5, 2.4, -2);
    turned.kick(1.2, -1.2, -1.6); turned.riposteT = 1.4; gainKi(turned, 18); wear(turned, rand(6, 10)); say('弾', 'the club is turned — strike now'); return;
  }
  for (const p of near) {
    if (p.evT > 0) { say('避', 'under the club'); gainKi(p, 6); continue; }
    const k = new V3(p.pos.x - att.pos.x, 0, p.pos.z - att.pos.z).normalize(); p.kv.addScaledVector(k, 7); harm(p, 'smash', att.pos);
  }
}
// kiai: one drawn-out cut that goes all the way round
function kiaiBurst(att, a, reach) {
  a.hit = true; att.ki = 0;
  const at = new V3(att.pos.x, 1.1, att.pos.z); let n = 0;
  petals.burst(at.x, 1.2, at.z, 140); sparks.emit(at, 40, 4, null, 1); SFX.kiai(); flash = 0.5; shake = 0.45; hitStop = 0.1; slowT = Math.max(slowT, 0.55);
  for (const e of [...enemies]) {
    if (e.dead) continue; const dx = e.pos.x - att.pos.x, dz = e.pos.z - att.pos.z, d = Math.hypot(dx, dz) || 1;
    if (d > reach + 2.4) continue;
    const dirv = new V3(dx / d, 0, dz / d), mid = new V3(e.pos.x, 1.2, e.pos.z);
    if (d > reach || e.state === 'rise') { e.atk = null; e.drawT = 0; e.stagger = Math.max(e.stagger, 0.9); e.stagSide = Math.random() < 0.5 ? 1 : -1; e.kv.addScaledVector(dirv, 5); continue; }
    n++;
    if (e.kind === 'oni') { hurtOni(e, att, 2, mid, dirv); e.kv.addScaledVector(dirv, 3); }
    else { e.kv.addScaledVector(dirv, 4); die(e, att, mid, dirv); }
  }
  say('気', n > 1 ? `${n} fall to one cut` : 'kiai');
}
function hurtOni(def, att, dmg, mid, dirv) {
  def.hp -= dmg; def.flinch = 1; def.stagSide = Math.random() < 0.5 ? 1 : -1;
  blood.emit(mid, 40, 1.6, dirv, 1.2); SFX.cut(); hitStop = Math.max(hitStop, 0.07); shake = Math.max(shake, 0.18);
  if (!def.atk) def.stagger = Math.max(def.stagger, 0.4);
  if (def.hp <= 0) return die(def, att, mid, dirv);
  if (att.isPlayer) say('鬼', def.hp <= 1 ? 'the oni staggers — once more' : 'the oni bleeds');
}
const gainKi = (p, n) => { if (!p.isPlayer) return; const was = p.ki; p.ki = Math.min(100, p.ki + n * (1 + 0.5 * lvl('spirit'))); if (was < 100 && p.ki >= 100) { SFX.bell(); if (p === player || players.length > 1) say('気', `${pName(p) === 'you' ? 'your' : pName(p) + '’s'} kiai is ready`); } };
// ---------- blessings: one chosen by the band between waves ----------
const BOONS = [
  { id: 'edge', k: '研', name: 'Whetstone', desc: 'blades dull half as fast', max: 3 },
  { id: 'spirit', k: '気', name: 'Spirit', desc: 'the kiai fills half again as fast', max: 3 },
  { id: 'reach', k: '刃', name: 'Long edge', desc: 'every strike reaches further', max: 2 },
  { id: 'flow', k: '連', name: 'Flow', desc: 'faster strikes, a longer chain window', max: 3 },
  { id: 'wind', k: '風', name: 'Wind step', desc: 'faster on your feet, sidestep sooner', max: 3 },
  { id: 'mail', k: '鎧', name: 'Mail', desc: 'the first blow each wave is turned', max: 2 },
  { id: 'spring', k: '泉', name: 'Spring', desc: 'thirst comes slower · a water skin', max: 2 },
  { id: 'breath', k: '息', name: 'Long breath', desc: 'the fallen last longer and rise faster', max: 2, coop: true },
  { id: 'heal', k: '癒', name: 'Healer', desc: 'all wounds bound now · two wraps', max: 99 },
];
const boons = {}, lvl = id => boons[id] || 0;
function offerBoons() {
  const pool = BOONS.filter(b => lvl(b.id) < b.max && (!b.coop || players.length > 1));
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [pool[i], pool[j]] = [pool[j], pool[i]]; }
  horde.pick = pool.slice(0, 3);
  $('boonList').innerHTML = horde.pick.map((b, i) => `<button data-i="${i}"><b>${b.k}</b><span>${b.name}${lvl(b.id) ? ' ' + '+'.repeat(lvl(b.id)) : ''}</span><small>${b.desc}</small><em>${['J · A', 'K · X', 'L · Y'][i]}</em></button>`).join('');
  $('boons').classList.remove('hide');
}
function takeBoon(i, by) {
  const b = horde.pick && horde.pick[i]; if (!b) return;
  horde.pick = null; $('boons').classList.add('hide'); boons[b.id] = lvl(b.id) + 1; SFX.boon();
  if (b.id === 'heal') { for (const p of players) { p.wounds.leg = p.wounds.arm = false; } inv.wrap += 2; updateWounds(); }
  if (b.id === 'spring') { inv.water++; for (const p of players) p.water = 100; }
  if (b.id === 'mail') for (const p of players) p.mail = lvl('mail');
  say(b.k, `${b.name} — ${b.desc}`); renderBoons();
  if (horde.rest > 2.5) horde.rest = 2.5;
}
function renderBoons() { $('boonStrip').textContent = BOONS.filter(b => lvl(b.id) && b.id !== 'heal').map(b => b.k + (lvl(b.id) > 1 ? lvl(b.id) : '')).join(' '); }
function clearBoons() { for (const k in boons) delete boons[k]; horde.pick = null; $('boons').classList.add('hide'); renderBoons(); }
$('boonList').addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (b) { e.preventDefault(); e.stopPropagation(); takeBoon(+b.dataset.i); } });
function turnedByMail(def, mid) {
  if (!def.isPlayer || def.mail <= 0) return false;
  def.mail--; def.mercy = 0.7; def.stagger = 0.3; def.atk = null; def.kick(0, -1, -2);
  sparks.emit(mid, 26, 2.2, null, 1); SFX.block(); shake = Math.max(shake, 0.15); say('鎧', `the mail turns it${players.length > 1 ? ' — ' + pName(def) : ''}`); return true;
}
function resolveHit(att, a, def, d, reach) {
  if (def.mercy > 0) return;
  const dx = def.pos.x - att.pos.x, dz = def.pos.z - att.pos.z;
  const facing = Math.abs(angDiff(Math.atan2(-dx, -dz), def.yaw)) < 1.2;
  const mid = tv1.set((att.pos.x + def.pos.x) / 2, [1.6, 1.2, 0.6][a.h], (att.pos.z + def.pos.z) / 2).clone();
  if (def.atk && def.atk.phase === 'a') { // blades meet
    sparks.emit(mid, 24, 2.2, null, 1); SFX.clash(); hitStop = 0.08; shake = 0.12;
    att.kick(rand(-1, 1), 1.6, -2.2); def.kick(rand(-1, 1), 1.6, -2.2);
    for (const f of [att, def]) { f.atk = null; f.stagger = 0.32; f.stagSide = Math.random() < 0.5 ? 1 : -1; wear(f, rand(7, 12)); if (!f.isPlayer && !f.broken && Math.random() < 0.1) wear(f, 999); }
    push(att, def, 0.5); say('鍔', 'blades meet'); return;
  }
  if (facing && !def.atk && def.stagger <= 0 && def.state === 'fight' && def.evT <= 0 && def.guards && !a.rip) {
    if (def.parryT < TUNE.parryWin) {
      sparks.emit(mid, 30, 2.6, null, 1.2); SFX.clash(); hitStop = 0.1; shake = 0.15;
      att.kick(-2.5, 2.4, -2); def.kick(1.2, 0.6, 0.8);
      att.atk = null; att.stagger = 0.75; att.stagSide = 1; push(att, def, 0.3); wear(att, rand(6, 10)); wear(def, rand(2, 4)); gainKi(def, 15);
      if (def.isPlayer) def.riposteT = 1.2;
      say('弾', def.isPlayer ? 'parried — strike now' : 'parried'); return;
    }
    if (def.stance === a.h && def.stanceT > TUNE.blockSettle && !def.running) {
      sparks.emit(mid, 12, 1.6, null, 0.8); SFX.block(); hitStop = 0.05; shake = 0.06;
      att.kick(0, 1.4, -2.2); def.kick(0, -0.9, -1.4);
      att.atk = null; att.stagger = 0.35; att.stagSide = -1; push(att, def, 0.45); wear(att, rand(5, 9)); wear(def, rand(3, 6)); gainKi(def, 5);
      if (def.isPlayer || att.isPlayer) say('受', 'turned aside'); return;
    }
  }
  if (turnedByMail(def, mid)) return;
  if (a.rip) say('返', 'riposte');
  let kill = false, part = null;
  const dull = att.kind === 'ronin' && (att.broken ? a.type !== 'thrust' : att.sharp < 30);
  if (a.type === 'claw') part = Math.random() < 0.5 ? 'arm' : 'leg';
  else if (a.h === 2) part = 'leg'; else if ((a.type === 'sweep' && d > reach * 0.8) || dull) part = 'arm'; else kill = true;
  if (dull && part === 'arm' && att.isPlayer && !def.wounds.arm) setTimeout(() => say('鈍', att.broken ? 'a broken blade only wounds — thrust, or take another' : 'your dull blade only wounds'), 500);
  wear(att, def.kind === 'oni' ? rand(4, 7) : rand(2, 4));
  if (def.state === 'busy') { def.state = 'fight'; def.onDone = null; }
  const dirv = new V3(Math.sin(att.yaw), 0, Math.cos(att.yaw));
  def.stagSide = angDiff(Math.atan2(dx, dz), att.yaw) > 0 ? 1 : -1; def.drawT = 0;
  if (def.kind === 'oni') return hurtOni(def, att, (dull ? 0.5 : 1) + (a.ch === 2 || a.dash ? 0.5 : 0) + (a.rip ? 1 : 0), mid, dirv);
  def.kv.addScaledVector(dirv, a.dash ? 4.2 : a.type === 'thrust' || a.type === 'pike' ? 3.2 : a.ch === 2 ? 3 : 1.6);
  if (part) {
    if (def.wounds[part]) kill = true;
    else {
      def.wounds[part] = true; def.atk = null; def.stagger = 0.55; def.flinch = 1;
      if (!def.isPlayer && gameMode === 'duel' && def.kind === 'ronin' && !def.rival && def.opts && def.bladeLen < 1.3 && Math.random() < 0.4) { def.state = 'flee'; setTimeout(() => say('逃', 'they break and flee — they will be back'), 700); }
      blood.emit(mid, 30, 1.4, dirv, 1.2); SFX.cut(); hitStop = 0.07; shake = 0.15; flash = 0.25;
      if (def.isPlayer || gameMode === 'duel') say(part === 'leg' ? '脚' : '腕', (def.isPlayer ? pName(def) + ' — ' : '') + (part === 'leg' ? 'leg is cut' : 'arm is cut'));
      if (def.isPlayer) updateWounds();
    }
  }
  if (kill) die(def, att, mid, dirv);
}
function wear(f, amt) {
  if (f.broken || f.dead || f.kind !== 'ronin') return;
  if (f.isPlayer) amt *= 0.5 ** lvl('edge');
  f.sharp -= amt;
  if (f.sharp <= 0) {
    f.hands.localToWorld(tv2.copy(f.tipL).multiplyScalar(0.4));
    f.setBlade(f.bladeLen, 0, true); sparks.emit(tv2.clone(), 34, 2.4, null, 1.4); SFX.clash(); shake = Math.max(shake, 0.15);
    say('折', f.isPlayer ? 'your blade snaps' : 'their blade snaps');
  } else f.tintBlade();
}
function push(a, b, amt) {
  const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, d = Math.hypot(dx, dz) || 1;
  a.move(-dx / d * amt, -dz / d * amt); b.move(dx / d * amt * 0.4, dz / d * amt * 0.4);
}
const DOWN_T = 22;
const alive = p => !!p && !p.dead && !p.down;
// with a friend still standing a killing blow only puts you down: they have until the ring closes to reach you
function goDown(def, mid, dirv) {
  def.down = true; def.downT = DOWN_T + 8 * lvl('breath'); def.atk = null; def.buffer = null; def.stagger = 0; def.evT = 0; def.state = 'fight'; def.onDone = null; def.running = false;
  blood.emit(mid, 90, 2, dirv, 1.4); SFX.cut(); tone(98, 1.4, 0.2, 'sine', 0.05, 49); hitStop = 0.1; shake = 0.3; flash = 0.4; streak = 0;
  say('伏', `${pName(def)} is down — stand beside them and bind (R)`); updateWounds();
}
function raise(q, by) {
  if (!q.down) return;
  q.down = false; q.wounds.leg = q.wounds.arm = false; q.mercy = 2.2; q.water = Math.max(q.water, 45); q.stagger = 0;
  petals.burst(q.pos.x, 1, q.pos.z, 50); SFX.raise(); say('起', `${pName(q)} rises${by ? ' — ' + pName(by) + ' bound the wound' : ''}`); updateWounds();
}
function bleedOut(p) { p.down = false; die(p, { pos: p.pos.clone() }, new V3(p.pos.x, 0.6, p.pos.z), new V3(0, 0, 1), true); }
const debris = [];
function updateDebris(dt) {
  for (let i = debris.length - 1; i >= 0; i--) {
    const d = debris[i], p = d.m.position; d.t += dt;
    if (p.y > 0.06 || d.v.y > 0) { d.v.y -= 9.8 * dt; p.addScaledVector(d.v, dt); d.m.rotation.x += d.w.x * dt; d.m.rotation.z += d.w.z * dt; if (p.y <= 0.06) { p.y = 0.06; d.m.rotation.set(0, d.m.rotation.y, 0); d.v.set(0, 0, 0); } }
    if (d.t > 9) { scene.remove(d.m); debris.splice(i, 1); }
  }
}
function die(def, att, mid, dirv, final) {
  if (def.isPlayer && !final && players.some(p => p !== def && alive(p))) return goDown(def, mid, dirv);
  def.dead = true; def.down = false; def.atk = null; def.deadT = 0; def.speedNow = 0; def.spin = 0; def.drawT = 0;
  const a0 = att.atk; def.deathK = a0 && (a0.type === 'thrust' || a0.ch === 2 || a0.type === 'kiai') ? DEATHB : a0 && a0.type === 'sweep' ? DEATHS : (Math.random() < 0.25 ? DEATHB : DEATHK);
  if (def.kind === 'zombie' || def.kind === 'oni') def.deathK = Math.random() < 0.5 ? DEATHB : DEATHK;
  if (def.hat) { const h = def.hat; def.hat = null; scene.attach(h); debris.push({ m: h, t: 0, v: new V3(dirv.x * 2.2 + rand(-1, 1), rand(3, 4.5), dirv.z * 2.2 + rand(-1, 1)), w: new V3(rand(-7, 7), 0, rand(-7, 7)) }); }
  blood.emit(mid, 140, 2.2, dirv, 1.6);
  setTimeout(() => blood.emit(new V3(def.pos.x, 1.1, def.pos.z), 60, 1.0, dirv, 0.6), 250);
  petals.burst(mid.x, mid.y + 0.5, mid.z, 70);
  const big = def.isPlayer || gameMode === 'duel' || def.kind === 'oni' || (!enemies.some(o => o !== def && !o.dead) && horde.toSpawn === 0);
  if (big && TUNE.slowmo > 0.3 && players.length <= 1) killCam = { t: TUNE.slowmo + 0.35, at: def.pos.clone(), from: att.pos.clone(), side: Math.random() < 0.5 ? 1 : -1 };
  SFX.kill(); hitStop = big ? 0.12 : 0.05; if (big) slowT = TUNE.slowmo; shake = big ? 0.3 : 0.15; flash = big ? 0.55 : 0.2;
  if (def.isPlayer) {
    say('倒', `${pName(def)} falls`); updateWounds();
    if (!players.some(alive)) { for (const q of players) if (q.down) { q.down = false; q.dead = true; q.deadT = 0; } const run = runId; setTimeout(() => { if (run === runId) gameOver(); }, 2400); }
  } else {
    kills += def.kind === 'oni' ? 3 : 1; $('kills').textContent = kills; if (gameMode === 'duel') say('斬', ''); corpses.push(def); removeEnemy(def);
    streak++; streakT = 4.5;
    if (att.isPlayer) { att.killsN++; if (a0 && a0.type !== 'kiai') gainKi(att, (def.kind === 'oni' ? 30 : 10) + Math.min(streak, 6) * 2); }
    if (def.kind === 'oni') { say('鬼', 'the oni falls'); makeItem('wrap', def.pos.x + rand(-0.8, 0.8), def.pos.z + rand(-0.8, 0.8)); makeItem('water', def.pos.x + rand(-0.8, 0.8), def.pos.z + rand(-0.8, 0.8)); }
    const ox = def.pos.x + Math.sin(def.yaw) * 1.1, oz = def.pos.z + Math.cos(def.yaw) * 1.1;
    if (def.kind === 'ronin' && !def.broken && Math.random() < (gameMode === 'horde' ? 0.3 : 0.65)) def.dropItem = { len: def.bladeLen, sharp: def.sharp };
    if (Math.random() < (gameMode === 'horde' ? 0.18 : 0.45)) makeItem('wrap', def.pos.x + rand(-0.8, 0.8), def.pos.z + rand(-0.8, 0.8));
    if (Math.random() < (gameMode === 'horde' ? 0.15 : 0.38)) makeItem('water', def.pos.x + rand(-0.8, 0.8), def.pos.z + rand(-0.8, 0.8));
    while (corpses.length > (gameMode === 'horde' ? 10 : 4)) corpses.shift().remove();
    if (gameMode === 'duel') { spawnT = 3.2; if (kills % 5 === 0) { spawnT = 7; advanceWatch('you catch your breath'); } }
  }
}
function advanceWatch(note) {
  const run = runId;
  watchN++; setPhase(watchN % 4);
  for (const p of players) p.water = Math.min(100, p.water + 25);
  setTimeout(() => {
    if (mode !== 'play' || run !== runId) return;
    SFX.bell(); showCard(PHASES[watchN % 4].k, PHASES[watchN % 4].name, (watchN >= 4 ? `day ${Math.floor(watchN / 4) + 1} · ` : '') + note);
    reviveFallen();
  }, 1800);
}
function onPlayerAttack(p) {
  if (TGT[p.atk.type] && p.atk.type !== 'kiai') { const uk = p.atk.type + '_' + p.atk.st; usage[uk] = (usage[uk] || 0) + 1; }
  for (const e of enemies) {
    if (e.dead) continue; const d = p.pos.distanceTo(e.pos);
    if ((e.state === 'bow' || e.state === 'enter') && d < 8 && gameMode === 'duel' && !e.dishonoured) { e.dishonoured = true; dis++; $('dis').textContent = dis; say('卑', 'struck during the bow'); }
    if (e.state === 'fight' && d < 4.2 && e.guards && p.atk.type !== 'kiai') e.react = { t: e.reactT, h: p.atk.h, type: p.atk.type };
  }
}

// ---------- game state ----------
let streak = 0, streakT = 0, runId = 0, paused = false;
let mode = 'title', gameMode = 'horde', players = [], enemies = [], corpses = [], kills = 0, hon = 0, dis = 0, spawnT = 0, overT = 0;
let player = null; // the first player: the HUD follows them
const PNAMES = ['一', '二', '三', '四'], PCOLS = ['#8fa3d6', '#d9737c', '#9cc48a', '#e3d9c6'];
const pName = p => players.length > 1 ? `${PNAMES[p.slot]}` : 'you';
function removeEnemy(e) { const i = enemies.indexOf(e); if (i >= 0) enemies.splice(i, 1); }
function foeOf(f) {
  if (!f) return null;
  const pool = f.isPlayer ? enemies : players; let best = null, bd = 1e9;
  for (const o of pool) { if (o.dead || o.down || o === f) continue; const d = (o.pos.x - f.pos.x) ** 2 + (o.pos.z - f.pos.z) ** 2; if (d < bd) { bd = d; best = o; } }
  // keep the current lock unless something is clearly closer
  if (f.lock && f.lock !== best && !f.lock.dead && !f.lock.down && pool.includes(f.lock)) { const dl = (f.lock.pos.x - f.pos.x) ** 2 + (f.lock.pos.z - f.pos.z) ** 2; if (dl < bd * 1.7) best = f.lock; }
  if (f.isPlayer && best && bd > 900) best = null;
  f.lock = best; return best;
}
function centroid() { const l0 = players.filter(alive), l = l0.length ? l0 : players.filter(p => !p.dead), g = l.length ? l : players, c = new V3(); for (const p of g) c.add(p.pos); return g.length ? c.divideScalar(g.length) : c; }
const inv = { wrap: 0, water: 0 }; let thirstWarned = false;
const items = [];
const glintMat = new THREE.SpriteMaterial({ map: softTex(), color: 0xfff1e0, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending });
const ITEM_MATS = { steel: lam({ color: 0xd0d4d8, emissive: 0x202328 }), grip: lam({ color: 0x2b2420, flatShading: true }), cloth: lam({ color: 0xd9d2c3, flatShading: true }), skin: lam({ color: 0x6b4f36, flatShading: true }) };
function makeItem(type, x, z, data = {}, custom) {
  const g = custom || new THREE.Group(); if (!custom) g.position.set(x, 0, z);
  if (custom) {} else if (type === 'sword') {
    const s = new THREE.Group(); s.rotation.set(-Math.PI / 2, 0, data.yaw || 0); s.position.y = 0.03; g.add(s);
    const b = new THREE.Mesh(box(0.034, data.len, 0.01), ITEM_MATS.steel); b.position.y = 0.12 + data.len / 2; s.add(b);
    const h = new THREE.Mesh(box(0.045, 0.3, 0.045), ITEM_MATS.grip); h.position.y = -0.05; s.add(h);
  } else if (type === 'wrap') {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.24, 6), ITEM_MATS.cloth); c.rotation.z = Math.PI / 2; c.position.y = 0.09; g.add(c);
    const t = new THREE.Mesh(box(0.06, 0.012, 0.3), ITEM_MATS.cloth); t.position.set(0.05, 0.01, 0.16); t.rotation.y = 0.4; g.add(t);
  } else {
    const a = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 4), ITEM_MATS.skin); a.position.y = 0.12; a.scale.set(1, 0.8, 1.2); g.add(a);
    const n = new THREE.Mesh(new THREE.SphereGeometry(0.08, 5, 4), ITEM_MATS.skin); n.position.set(0, 0.25, 0.05); g.add(n);
    const k = new THREE.Mesh(box(0.04, 0.06, 0.04), ITEM_MATS.grip); k.position.set(0, 0.34, 0.05); g.add(k);
  }
  const sp = new THREE.Sprite(glintMat.clone()); sp.scale.setScalar(custom ? 1.4 : 0.7); if (custom) sp.position.set(0, 0.5, 0); else sp.position.y = 0.3; g.add(sp);
  scene.add(g); items.push({ type, g, x, z, data, sp, ph: rand(0, 6) });
}
function removeItem(it) { scene.remove(it.g); items.splice(items.indexOf(it), 1); }
function nearSword(p) { let best = null, bd = 1.3; if (!p) return null; for (const it of items) if (it.type === 'sword') { const d = Math.hypot(it.x - p.pos.x, it.z - p.pos.z); if (d < bd) { bd = d; best = it; } } return best; }
const bladeName = len => len > 1.2 ? 'nodachi' : 'katana';
function updateItems(dt) {
  for (const it of [...items]) {
    it.sp.material.opacity = 0.25 + 0.25 * Math.sin(time * 3 + it.ph);
    if (mode !== 'play' || it.type === 'sword') continue;
    if (players.some(p => alive(p) && Math.hypot(it.x - p.pos.x, it.z - p.pos.z) < 0.85)) {
      inv[it.type]++; removeItem(it);
      say(it.type === 'wrap' ? '布' : '水', it.type === 'wrap' ? 'cloth wrap — R binds a wound, or raises a friend' : 'water skin — T to drink');
    }
  }
}
function takeBlade(p) {
  const it = nearSword(p); if (!it || p.atk || p.state !== 'fight') return;
  if (!p.broken) makeItem('sword', p.pos.x + rand(-0.3, 0.3), p.pos.z + rand(-0.3, 0.3), { len: p.bladeLen, sharp: p.sharp, yaw: rand(0, 6) });
  p.setBlade(it.data.len, it.data.sharp, false); removeItem(it); SFX.stance();
  say('取', `you take the ${bladeName(it.data.len)}`);
}
function busy(p, t, pose, done, keys) { p.state = 'busy'; p.bowT = t; p.busyPose = pose; p.onDone = done; p.busyKeys = keys || null; p.busyT = 0; }
let hitStop = 0, slowT = 0, shake = 0, flash = 0, drama = 0, time = 0;
const TITLES = ['Ronin', 'Wanderer', 'Masterless Blade', 'Mountain Monk', 'Executioner', 'Pilgrim', 'Swordsman', 'Exile', 'Bell Keeper'];
const PLACES = ['of the Ash Road', 'of Hollow Pine', 'of the Grey Shrine', 'of Late Snow', 'of the Fallen Gate', 'of Nine Graves', 'of the Quiet River', 'of the Cold Bell'];
const ROBES = [0x3a3d42, 0x2e3440, 0x5b5753, 0x4a3f3a, 0x6e6a66, 0x1f2226, 0x3c4a52];
const SKINS = [0xb49a86, 0xa88a72, 0xc4a892, 0x9c7d66];
const HAKAMA = [0x24262a, 0x1b1d22, 0x3a3633, 0x2b2f36, 0x46423e];
const pick = a => a[Math.random() * a.length | 0];
function kn(n) { const d = '〇一二三四五六七八九'; if (n < 10) return d[n]; if (n === 10) return '十'; if (n < 20) return '十' + d[n - 10]; if (n < 100) { const t = n / 10 | 0, o = n % 10; return d[t] + '十' + (o ? d[o] : ''); } return String(n); }

let watchN = 0, rivals = [], usage = {};
let BEST = { kills: 0, watch: 0 }; try { BEST = Object.assign(BEST, JSON.parse(localStorage.getItem('sange-best') || '{}')); } catch (e) {}
const moveName = g => { const [t, st] = g.split('_'); return `${['high', 'middle', 'low'][+st]} ${t}`; };
const favMove = () => { let best = 'cut_1', n = 0; for (const k in usage) if (usage[k] > n) { n = usage[k]; best = k; } return best; };
const watchLabel = w => `${PHASES[w % 4].k} ${PHASES[w % 4].name}${w >= 4 ? ` · day ${Math.floor(w / 4) + 1}` : ''}`;
function showCard(n, t, h) { $('cardN').textContent = n; $('cardT').textContent = t; $('cardH').textContent = h; $('card').classList.add('on'); clearTimeout(showCard.tm); showCard.tm = setTimeout(() => $('card').classList.remove('on'), 3600); }
function pickRival() { const i = rivals.findIndex(r => kills - r.at >= 2); if (i < 0 || Math.random() > 0.5) return null; return rivals.splice(i, 1)[0]; }
function renderBest() {
  if (selMode === 'watches') {
    const scores = Object.entries(watchBests).filter(([, t]) => t).map(([group, t]) => group + ' ' + clock(t));
    $('best').textContent = scores.length ? 'Four Watches · ' + scores.join(' · ') : 'Clear four encounters before dawn · only active time counts';
    return;
  }
  $('best').textContent = BEST.kills ? `Best run: ${BEST.kills} fell before you · reached ${watchLabel(BEST.watch)}${BEST.wave ? ` · wave ${BEST.wave}` : ''}` : '';
}
function spawnPos(r) { const c = centroid(), a = Math.atan2(c.x, c.z) + Math.PI + rand(-1.4, 1.4); return [Math.sin(a) * r, Math.cos(a) * r, a + Math.PI]; }
function roninOpts(L, x, z, yaw) {
  const n = L + 1, elite = n % 5 === 0, master = n % 10 === 0;
  return {
    x, z, yaw,
    robe: master ? 0xc9c3b8 : elite ? 0x5a2026 : pick(ROBES), pat: Math.random() * 3 | 0, hakama: master ? 0x26282d : pick(HAKAMA),
    skin: pick(SKINS), hat: !master && Math.random() < 0.4, hair: Math.random() < 0.5 ? 'ronin' : 'knot', beard: Math.random() < 0.55,
    band: Math.random() < 0.3 ? pick([0xd8d2c6, 0x7a2328]) : 0, armour: elite ? pick([0x2a2626, 0x3a2d22]) : 0, kataginu: master ? 0x2f3136 : 0,
    haori: master ? 0x34363b : (Math.random() < 0.3 ? pick(ROBES) : 0), mask: elite, tekko: Math.random() < 0.5, tabi: pick([0xd8d4cc, 0x2a2a2c]), blade: master ? 1.4 : 1, spd: Math.max(0.78, 1 - L * 0.012) * (master ? 1.12 : 1),
    sharp: Math.random() < 0.3 ? rand(35, 70) : rand(80, 100),
    name: master ? 'Nodachi Master' : (elite ? 'Crimson ' : '') + pick(TITLES) + ' ' + pick(PLACES)
  };
}
function skill(e, L) {
  e.skill = Math.min(0.8, 0.2 + L * 0.04); e.smart = Math.min(0.85, 0.3 + L * 0.04); e.aggr = Math.min(3.5, 1.0 + L * 0.12);
  e.tempo = Math.max(0.55, 1 - L * 0.025); e.reactT = Math.max(0.09, 0.3 - L * 0.012);
}
function spawn() {
  const L = kills, n = L + 1, [x, z, yaw] = spawnPos(22);
  const rv = pickRival();
  const opts = rv ? { ...rv.opts, x, z, yaw, sharp: rand(85, 100) } : roninOpts(L, x, z, yaw);
  const e = new Fighter(opts); e.opts = opts;
  e.state = 'enter'; skill(e, L);
  if (rv) { e.rival = rv; e.skill = Math.min(0.92, e.skill + 0.2); e.smart = Math.min(0.95, e.smart + 0.2); e.aggr *= 1.2; }
  enemies.push(e);
  if (rv) showCard('仇', `${e.name} returns`, `they remember your ${moveName(rv.grudge)}`);
  else showCard(`第${kn(n)}人`, e.name, 'they will bow — answer with B');
}
const PLAYER_LOOK = { robe: 0x2b3446, pat: 1, hakama: 0x1c1d22, skin: 0xb49a86, hair: 'knot', band: 0xdcd6ca, tasuki: 0x8c2a2e, tekko: true };
const PLAYER_LOOKS = [PLAYER_LOOK,
  { robe: 0x6a2228, pat: 2, hakama: 0x241c1c, skin: 0xa88a72, hair: 'ronin', band: 0xdcd6ca, tasuki: 0x1c1d22, tekko: true },
  { robe: 0x3c4a36, pat: 1, hakama: 0x1e221c, skin: 0xc4a892, hair: 'knot', band: 0x8c2a2e, tasuki: 0xdcd6ca, tekko: false },
  { robe: 0xcfc8bb, pat: 0, hakama: 0x2a2c30, skin: 0x9c7d66, hair: 'ronin', band: 0x2b3446, tasuki: 0x8c2a2e, tekko: true }];
let titleF = null, roster = [];
let openerTime = 0, openerCue = 0;
// Title performs with the actual playable rig, without sparks, music,
// hit detection, or input lockout. One in-engine take, no movie download.
const OPENING_CUES = [
  [1.32, f=>f.setStance(0)],
  [2.28, f=>f.attack('cut')],
  [2.78, f=>f.attack('sweep')],
  [3.51, f=>f.setStance(2)],
  [4.23, f=>f.attack('thrust')],
  [5.50, f=>f.setStance(1)],
];
function opening(dt) {
  if (!titleF) {
    titleF = new Fighter({ x: .6, z: -6.8, yaw: .36, ...PLAYER_LOOK });
    titleF.display = true;
    openerTime = openerCue = 0;
  }
  const f = titleF;
  if (!titleF.display) { titleF.tick(dt); titleF.visual(dt); return; }
  const prev = openerTime, next = prev + (reduceMotion.matches ? 0 : dt);
  const walk = t => .94*beat(t,0,1.3)-.94*beat(t,6.1,7.8);
  const dz = walk(next)-walk(prev);
  f.pos.x += dz*.34; f.pos.z += dz*.94;
  // Motion and the small camera drift share a loop with a quiet hold at
  // both ends. Recenter only while the swordsman is already moving.
  if (next>6.1 && next<7.8) {
    const a=beat(prev,6.1,7.8), b=beat(next,6.1,7.8), r=(b-a)/Math.max(.0001,1-a);
    f.pos.lerp(_w[0].set(.6+walk(next)*.34,0,-6.8+walk(next)*.94),r);
  }
  while (openerCue<OPENING_CUES.length && OPENING_CUES[openerCue][0]<=next) OPENING_CUES[openerCue++][1](f);
  if (next>=8.25) { openerTime=0; openerCue=0; f.chainT=9; }
  else openerTime=next;
  if(reduceMotion.matches) f.visual(0);
  else { f.tick(dt); f.visual(dt); }
  const drift = reduceMotion.matches ? 0 : Math.sin(Math.PI*prev/8.25)**2;
  const wide = innerWidth>730;
  camPos.set(-.86+.44*drift,1.46+.16*drift,-1.62-.63*drift);
  camLook.set(wide ? -.68 : .86,wide ? 1.18 : .47,-6.1);
}
function makeTag(slot) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d');
  g.fillStyle = PCOLS[slot]; g.font = '800 44px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(PNAMES[slot], 32, 34);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, depthTest: false, fog: false })); sp.scale.setScalar(0.42); scene.add(sp); return sp;
}
function makePlayer(slot, input, x, z) {
  const f = new Fighter({ isPlayer: true, x, z, yaw: Math.PI, ...PLAYER_LOOKS[slot] });
  f.slot = slot; f.input = input; f.acts = []; f.pad = { x: 0, z: 0, run: false }; f.thirstWarned = false;
  f.tag = makeTag(slot);
  f.ring = new THREE.Mesh(new THREE.RingGeometry(0.82, 0.95, 28), new THREE.MeshBasicMaterial({ color: 0xe7aebd, transparent: true, opacity: 0.7, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  f.ring.rotation.x = -Math.PI / 2; f.ring.visible = false; scene.add(f.ring);
  return f;
}
function dropPlayer(p) { p.remove(); if (p.tag) scene.remove(p.tag); }
function joinPlayer(input) {
  if (watchRun && (watchRun.splits.length === WATCHES.length || !players.some(alive))) return;
  if (players.length >= 4 || roster.some(r => r.kind === input.kind && r.index === input.index)) return;
  const slot = [0, 1, 2, 3].find(i => !players.some(p => p.slot === i)), c = centroid();
  roster.push(input);
  const p = makePlayer(slot, input, c.x + rand(-1.2, 1.2), c.z + rand(0.5, 1.5)); players.push(p);
  if (watchRun) p.mail = 1;
  SFX.bell(); say(PNAMES[slot], 'joins the fight');
}
function reviveFallen() {
  for (const p of players) if (p.down) raise(p);
  const live = players.filter(p => !p.dead); if (!live.length) return;
  players.forEach((p, i) => {
    if (!p.dead) return;
    const host = live[i % live.length], np = makePlayer(p.slot, p.input, host.pos.x + rand(-1, 1), host.pos.z + rand(-1, 1));
    np.killsN = p.killsN; np.ki = p.ki * 0.5; np.mercy = 2;
    corpses.push(p); if (p.tag) scene.remove(p.tag); if (p.ring) scene.remove(p.ring); players[i] = np; say(PNAMES[p.slot], 'rises again');
  });
  player = players[0];
}
// Four Watches: a short, repeatable route through the existing time-of-day
// cycle. Only active encounters count; the bell, menus and rests are free.
const WATCHES = [
  { title: 'The restless', foes: [spawnZombie, spawnZombie], hint: 'One ward each · clear the glade before dusk' },
  { title: 'Falling leaves', foes: [spawnZombie, spawnArcher], hint: 'Middle stance · step aside when the archer draws' },
  { title: 'Twin shadows', foes: [spawnSpear, spawnShinobi], hint: 'Watch the stance mark · listen for the shinobi' },
  { title: 'The last bell', foes: [spawnOni], hint: 'Last watch · the oni takes three hits' }
];
let watchRun = null;
const watchBests = { solo: 0, band: 0 };
try {
  const saved = JSON.parse(localStorage.getItem('sange-watches') || '{}');
  for (const k of Object.keys(watchBests)) if (Number.isFinite(saved[k]) && saved[k] > 0) watchBests[k] = saved[k];
} catch { /* Session records still work without storage. */ }
function clock(t) {
  const tenths = Math.round(t * 10);
  return Math.floor(tenths / 600) + ':' + String(Math.floor(tenths / 10) % 60).padStart(2, '0') + '.' + tenths % 10;
}
function prepareWatch() {
  const w = watchRun, stage = WATCHES[watchN];
  w.wait = 2.8;
  setPhase(watchN);
  reviveFallen();
  for (const p of players) {
    p.wounds.arm = p.wounds.leg = false;
    p.mail = 1; p.water = 100; p.thirstWarned = false;
    p.setBlade(1, 100);
  }
  updateWounds();
  SFX.bell();
  showCard(PHASES[watchN].k, stage.title, stage.hint);
  clearTimeout(showCard.tm); // let the game clock dismiss the card, even across a pause
}
function watchUpdate(dt, rdt) {
  const w = watchRun;
  if (w.wait > 0) {
    w.wait = Math.max(0, w.wait - rdt);
    if (w.wait) return;
    if (w.splits.length === WATCHES.length) { gameOver(); return; }
    $('card').classList.remove('on');
    // Keep every encounter within the clearing, facing back toward centre
    // if the band ended the previous watch at the edge.
    const c = centroid(), heading = c.length() > 2 ? Math.atan2(-c.x, -c.z) : Math.PI;
    const foes = WATCHES[watchN].foes;
    foes.forEach((spawnFoe, i) => {
      const angle = heading + (i - (foes.length - 1) / 2) * 0.8;
      const radius = spawnFoe === spawnArcher ? 9 : 6;
      spawnFoe(c.x + Math.sin(angle) * radius, c.z + Math.cos(angle) * radius);
    });
    return;
  }
  w.elapsed += dt;
  if (enemies.length) return;
  // No projectile from the previous watch may cross a rest.
  for (const a of arrows) scene.remove(a.m);
  arrows.length = 0;
  w.splits.push(w.elapsed);
  if (w.splits.length === WATCHES.length) { SFX.bell(); w.wait = 1.3; }
  else { watchN++; prepareWatch(); }
}
function watchResults() {
  const { splits, elapsed } = watchRun;
  const cleared = splits.length === WATCHES.length, group = players.length > 1 ? 'band' : 'solo';
  const record = watchBests[group], fresh = cleared && (!record || elapsed < record);
  if (fresh) {
    watchBests[group] = elapsed;
    try { localStorage.setItem('sange-watches', JSON.stringify(watchBests)); } catch { /* session only */ }
  }
  $('overStat').textContent = cleared ? 'Dawn breaks · all four watches held' : 'Fallen at ' + WATCHES[watchN].title + ' · ' + splits.length + ' / 4 held';
  $('overStat2').textContent = clock(elapsed) + ' active · ' + group + (fresh ? ' best!' : record ? ' best ' + clock(record) : '');
  $('watchSplits').innerHTML = PHASES.map((phase, i) =>
    `<div><b>${phase.k}</b>${splits[i] ? clock(splits[i] - (splits[i - 1] || 0)) : '—'}</div>`).join('');
}

function start(input, gm) {
  if (titleF) { titleF.remove(); titleF = null; }
  if (gm) gameMode = gm;
  watchRun = gameMode === 'watches' ? { elapsed: 0, wait: 0, splits: [] } : null;
  $('hud').classList.toggle('watches', !!watchRun);
  $('watchSplits').hidden = !watchRun;
  clearTimeout(showCard.tm); $('card').classList.remove('on'); $('msg').classList.remove('pop');
  $('tune').classList.add('hide');
  groupDir.set(0, 0, -1);
  for (const c of corpses) c.remove(); corpses = [];
  for (const p of players) dropPlayer(p); for (const e of enemies) e.remove();
  if (dragon) { dragon.remove(); dragon = null; }
  players = []; enemies = [];
  if (input) roster = [input]; if (!roster.length) roster = [{ kind: 'kb' }];
  killCam = null; kills = 0; hon = 0; dis = 0; watchN = 0; rivals = []; usage = {}; setPhase(0, true);
  horde.wave = 0; horde.toSpawn = 0; horde.rest = 0; horde.queue = [];
  runId++; streak = 0; streakT = 0; setPause(false); hitStop = 0; slowT = 0; clearBoons();
  for (const a of arrows) scene.remove(a.m); arrows.length = 0; for (const d of debris) scene.remove(d.m); debris.length = 0;
  $('kills').textContent = 0; $('hon').textContent = 0; $('dis').textContent = 0;
  roster.forEach((inp, i) => players.push(makePlayer(i, inp, (i - (roster.length - 1) / 2) * 1.4, 3)));
  player = players[0];
  for (const it of [...items]) removeItem(it);
  inv.wrap = 0; inv.water = 0;
  makeItem('wrap', -6.0, -11.6); makeItem('water', 5.5, -11.0);
  updateWounds();
  mode = 'play'; spawnT = gameMode === 'duel' ? 1.2 : 0; overT = 0;
  if (gameMode === 'horde') horde.rest = 1.5;
  if (watchRun) prepareWatch();
  $('title').classList.add('hide'); $('over').classList.add('hide'); $('hud').classList.add('on');
  $('touch').classList.remove('title-hide'); $('tuneBtn').classList.remove('hide');
  $('tr').style.display = gameMode === 'duel' ? '' : 'none';
  camPos.set(0, 1.8, 7); camLook.set(0, 1.1, 0);
}
function gameOver() {
  mode = 'over'; overT = 0; setPause(false);
  $('touch').classList.add('title-hide'); $('tuneBtn').classList.add('hide'); $('tune').classList.add('hide');
  $('card').classList.remove('on');
  const co = players.length > 1;
  if (watchRun) watchResults();
  else {
    $('overStat').textContent = gameMode === 'horde' ? `${co ? 'All fell' : 'You fell'} in the ${ordinal(Math.max(1, horde.wave))} wave.` : `${co ? 'All fell' : 'You fell'} to the ${ordinal(kills + 1)} who came.`;
    const nb = kills > BEST.kills; if (nb) { BEST = { kills, watch: watchN, wave: gameMode === 'horde' ? horde.wave : 0 }; try { localStorage.setItem('sange-best', JSON.stringify(BEST)); } catch (e) {} }
    $('overStat2').textContent = `${kills} fell before ${co ? 'your band' : 'you'} · reached ${watchLabel(watchN)}${gameMode === 'duel' ? ` · 礼 ${hon} · 卑 ${dis}` : ''}${nb ? ' · a new best' : ''}`;
  }
  $('overTally').textContent = co ? players.map(p => `${PNAMES[p.slot]} ${p.killsN}`).join('  ·  ') + '  felled' : '';
  renderBest(); $('boss').classList.remove('on'); $('chain').classList.remove('on'); horde.pick = null; $('boons').classList.add('hide');
  $('over').classList.remove('hide'); $('hud').classList.remove('on');
}
const ordinal = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
let sayTimer = 0;
function say(g, s) {
  if (!g) return; const m = $('msg'); $('msgG').textContent = g; $('msgS').textContent = s;
  m.classList.remove('pop'); void m.offsetWidth; m.classList.add('pop');
}
function updateWounds() {
  if (!player) return; const w = []; if (player.down) w.push('伏 you are down — a friend must bind you'); if (player.wounds.leg) w.push('脚 leg cut — you fight kneeling'); if (player.wounds.arm) w.push('腕 arm cut — your blade is slow');
  $('wounds').innerHTML = w.map(x => `<div>${x}</div>`).join('');
}

// ---------- horde mode ----------
const horde = { wave: 0, toSpawn: 0, spawnT: 0, rest: 0, boss: false, queue: [] };
function hordeUpdate(dt) {
  if (horde.rest > 0) { horde.rest -= dt; if (horde.pick && horde.rest < 2.5) takeBoon(Math.random() * horde.pick.length | 0); if (horde.rest <= 0) startWave(); return; }
  if (horde.toSpawn > 0) {
    horde.spawnT -= dt;
    if (horde.spawnT <= 0 && enemies.length < 7 + players.length * 2) { spawnHordeOne(); horde.toSpawn = horde.queue.length; horde.spawnT = rand(0.5, 1.4) / (1 + players.length * 0.25); }
    return;
  }
  if (!enemies.length && !(dragon && !dragon.dead)) {
    horde.rest = 12; offerBoons(); advanceWatch(`wave ${horde.wave} cleared · blades honed · catch your breath`);
    // chiburi: shake the blade clean, and the rest between waves puts an edge back on it
    for (const p of players) { if (!alive(p)) continue; if (!p.broken) p.sharp = Math.min(100, p.sharp + 30); if (!p.atk && p.state === 'fight' && p.stagger <= 0) busy(p, 1.25, FLOURISH[FLOURISH.length - 1][1], null, FLOURISH); }
    SFX.stance();
  }
}
function startWave() {
  if (dragon && dragon.dead) { dragon.remove(); dragon = null; }
  horde.wave++; const n = horde.wave, np = players.length;
  horde.boss = n % 5 === 0;
  const total = Math.round((horde.boss ? 1 + n : 3 + n * 2) * (1 + 0.45 * (np - 1))), q = horde.queue = [];
  const oni = horde.boss ? 0 : n < 3 ? 0 : Math.min(3, 1 + Math.floor((n - 3) / 3) + (np > 2 ? 1 : 0)), arch = horde.boss ? (n >= 10 ? 2 : 0) : n < 2 ? 0 : Math.min(4, 1 + Math.floor((n - 2) / 2));
  const spear = horde.boss || n < 4 ? 0 : Math.min(3, 1 + Math.floor((n - 4) / 2)), shin = horde.boss ? (n >= 10 ? 1 : 0) : n < 6 ? 0 : Math.min(3, 1 + Math.floor((n - 6) / 3));
  for (const p of players) p.mail = lvl('mail');
  for (let i = 0; i < oni; i++) q.push('oni'); for (let i = 0; i < arch; i++) q.push('archer'); for (let i = 0; i < spear; i++) q.push('spear'); for (let i = 0; i < shin; i++) q.push('shinobi');
  while (q.length < total) q.push(Math.random() < Math.min(0.7, 0.3 + n * 0.06) ? 'zombie' : 'ronin');
  for (let i = q.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [q[i], q[j]] = [q[j], q[i]]; }
  if (oni) { q.splice(q.indexOf('oni'), 1); q.splice(Math.min(q.length, 2), 0, 'oni'); }
  horde.toSpawn = q.length;
  horde.spawnT = horde.boss ? 6 : 0.8;
  if (horde.boss) spawnDragon();
  else {
    SFX.bell();
    const hint = n === 1 ? 'hold together · the dead do not guard' : n === 2 ? 'archers — sidestep, hold the middle guard, or parry the arrow' : n === 3 ? 'an oni — leave the ground its club falls on, or parry it · three cuts' : n === 4 ? 'spearmen — step off the line of the thrust, then close' : n === 6 ? 'shinobi — strike when they strike; they do not stay' : n % 5 === 4 ? 'something stirs above the trees' : oni > 1 ? `${oni} oni among them` : '';
    showCard(`第${kn(n)}波`, n === 1 ? 'they come from the fog' : `${horde.toSpawn} come`, hint);
  }
}
function spawnHordeOne() {
  const n = horde.wave; let k = horde.queue.shift() || 'zombie';
  if (k === 'archer' && enemies.filter(e => e.kind === 'archer').length >= 3) { horde.queue.push(k); k = 'zombie'; horde.queue.splice(horde.queue.indexOf('zombie') >= 0 ? horde.queue.indexOf('zombie') : horde.queue.length, 1); }
  if (k === 'zombie') return spawnZombie();
  if (k === 'oni') return spawnOni();
  if (k === 'archer') return spawnArcher();
  if (k === 'spear') return spawnSpear();
  if (k === 'shinobi') return spawnShinobi();
  const [x, z, yaw] = spawnPos(17), L = Math.min(12, n * 1.2);
  const o = roninOpts(L, x, z, yaw); o.name = pick(TITLES);
  const e = new Fighter(o); e.opts = o;
  e.state = 'fight'; skill(e, L); e.skill *= 0.7; e.reactT += 0.08; enemies.push(e);
}

// ---------- the oni and the archers ----------
function spawnOni(x, z) {
  const [sx, sz, yaw] = spawnPos(18); if (x === undefined) { x = sx; z = sz; }
  const o = { x, z, yaw, kind: 'oni', S: 1.32, hp: 3 + (players.length > 2 ? 1 : 0), club: true, horns: true, name: 'an oni of the grey wood',
    robe: pick([0x2c2a2e, 0x3a2f26]), pat: 0, hakama: 0x1c1b1e, skin: pick([0x9a3a30, 0x8a2f38, 0x3f5f7a]), hair: 'ronin', beard: true, armour: pick([0x2a2626, 0x3a2d22]), tekko: true, tabi: 0x2a2a2c, shinCol: 0x2a2626 };
  const e = new Fighter(o); e.opts = o; e.state = 'fight'; e.cd = 1.2; e.trail.visible = false; enemies.push(e); SFX.roar(0.5); shake = Math.max(shake, 0.2);
  return e;
}
function spawnArcher(x, z) {
  const [sx, sz, yaw] = spawnPos(18); if (x === undefined) { x = sx; z = sz; }
  const o = { x, z, yaw, kind: 'archer', bow: true, name: 'an archer',
    robe: pick([0x4a5240, 0x5a4a3a, 0x3f4650]), pat: 0, hakama: pick(HAKAMA), skin: pick(SKINS), hat: true, hair: 'knot', beard: Math.random() < 0.3, tekko: true, tabi: 0x2a2a2c, kataginu: Math.random() < 0.4 ? 0x2f3136 : 0 };
  const e = new Fighter(o); e.opts = o; e.state = 'fight'; e.cd = rand(1.2, 2.4); e.tempo = Math.max(0.6, 1 - horde.wave * 0.03); e.trail.visible = false; enemies.push(e);
  return e;
}

function spawnSpear(x, z) {
  const [sx, sz, yaw] = spawnPos(18); if (x === undefined) { x = sx; z = sz; }
  const o = { x, z, yaw, kind: 'spear', spear: true, blade: 1.75, name: 'a spearman',
    robe: pick([0x4c4a44, 0x3e4a4e, 0x56463a]), pat: 0, hakama: pick(HAKAMA), skin: pick(SKINS), hat: true, hair: 'knot', beard: Math.random() < 0.5, armour: pick([0x2a2626, 0x3a2d22]), tekko: true, tabi: 0x2a2a2c };
  const e = new Fighter(o); e.opts = o; e.state = 'fight'; e.cd = rand(0.8, 1.6); e.tempo = Math.max(0.6, 1 - horde.wave * 0.025); e.trail.visible = false; enemies.push(e);
  return e;
}
function spawnShinobi(x, z) {
  const [sx, sz, yaw] = spawnPos(18); if (x === undefined) { x = sx; z = sz; }
  const o = { x, z, yaw, kind: 'shinobi', S: 0.94, blade: 0.72, spd: 0.72, name: 'a shinobi',
    robe: 0x1b1c22, pat: 0, hakama: 0x15161a, skin: pick(SKINS), hair: 'knot', mask: true, band: 0x7a2328, tekko: true, tabi: 0x1a1a1c, shinCol: 0x1b1c22 };
  const e = new Fighter(o); e.opts = o; e.state = 'fight'; e.cd = rand(0.6, 1.2); e.tempo = Math.max(0.6, 1 - horde.wave * 0.02); enemies.push(e);
  dust.emit(new V3(x, 0.6, z), 30, 1.3, null, 1.3); SFX.smoke();
  return e;
}

// ---------- the restless dead ----------
const ZOMBIE_LOOK = () => ({ robe: pick([0x4a4f44, 0x3d3a34, 0x55524a, 0x463c38]), pat: 0, hakama: pick([0x2a2a26, 0x33302a]), skin: pick([0x7f8a6c, 0x8a8f78, 0x6f7a62]),
  hair: 'ronin', beard: Math.random() < 0.5, tekko: false, tabi: 0x3a3833, shinCol: 0x6d6a60 });
function spawnZombie(x, z) {
  if (x === undefined) {
    const c = centroid(), a = rand(0, 7), r = rand(6.5, 11); x = c.x + Math.sin(a) * r; z = c.z + Math.cos(a) * r;
    const rr = Math.hypot(x, z); if (rr > 14.5) { x *= 14.5 / rr; z *= 14.5 / rr; }
  }
  const o = { ...ZOMBIE_LOOK(), x, z, yaw: rand(0, 7), kind: 'zombie', name: 'the restless dead' };
  const e = new Fighter(o); e.opts = o; e.bound = true; e.hands.visible = false; e.trail.visible = false;
  e.zspd = rand(0.8, 1.25) * (1 + horde.wave * 0.03);
  e.state = 'rise'; e.riseT = 1.8; e.cd = rand(0.4, 1.4);
  dust.emit(new V3(x, 0.15, z), 40, 1.3, null, 1.4); SFX.rise();
  enemies.push(e); return e;
}

// ---------- the dragon ----------
let dragon = null; const DS = 1.8;
const fire = new Parts(320, 0xff8a3a, 3, true, -1.2, 0.75);
const dust = new Parts(200, 0x4e463e, 2, false, 3.2, 1.6);
const arrows = [], arrowGeo = box(0.016, 0.016, 0.74), arrowMat = lam({ color: 0xe6dcc4, emissive: 0x2a2620 });
function loose(e, p) {
  const o = e.hands.localToWorld(new V3(0, 0, 0.3)), v = new V3(p.pos.x - o.x, 0, p.pos.z - o.z).normalize(), m = new THREE.Mesh(arrowGeo, arrowMat);
  m.position.copy(o); m.lookAt(o.clone().add(v)); scene.add(m); arrows.push({ m, v, t: 0 }); SFX.loose();
}
function updateArrows(dt) {
  for (let i = arrows.length - 1; i >= 0; i--) {
    const a = arrows[i], p = a.m.position; a.t += dt; p.addScaledVector(a.v, 17 * dt); p.y += (1.15 - p.y) * (1 - Math.exp(-3 * dt));
    let gone = a.t > 2.2 || COLS.some(c => Math.hypot(c.x - p.x, c.z - p.z) < c.r);
    if (!gone) for (const q of players) {
      if (!alive(q) || Math.hypot(q.pos.x - p.x, q.pos.z - p.z) > 0.5 || q.evT > 0) continue;
      const front = Math.abs(angDiff(Math.atan2(-a.v.x, -a.v.z), q.yaw)) < 1.3; gone = true;
      if (q.parryT < 0.3) { sparks.emit(p, 14, 2, null, 1); SFX.block(); gainKi(q, 10); q.riposteT = 1.2; say('斬', 'the arrow is cut from the air'); }
      else if (front && q.stance === 1 && q.stanceT > TUNE.blockSettle && !q.atk && !q.running && q.state === 'fight' && q.stagger <= 0) { sparks.emit(p, 8, 1.4, null, 0.6); SFX.block(); q.kick(0, -0.6, -1.2); }
      else if (q.mercy <= 0) harm(q, 'arrow', p.clone().addScaledVector(a.v, -2));
      break;
    }
    if (gone) { scene.remove(a.m); arrows.splice(i, 1); }
  }
}
function harm(p, kind, from) {
  if (!alive(p) || p.mercy > 0) return;
  if (kind !== 'fire' && turnedByMail(p, new V3(p.pos.x, 1.2, p.pos.z))) return;
  const part = kind === 'swoop' ? 'leg' : kind === 'arrow' ? 'arm' : (Math.random() < 0.5 ? 'arm' : 'leg');
  const mid = new V3(p.pos.x, 1.1, p.pos.z), dirv = new V3(p.pos.x - from.x, 0, p.pos.z - from.z).normalize();
  if (p.wounds[part]) { die(p, { pos: from.clone() }, mid, dirv); return; }
  p.wounds[part] = true; p.atk = null; p.stagger = 0.7; p.flinch = 1; p.stagSide = Math.random() < 0.5 ? 1 : -1; if (p.state === 'busy') { p.state = 'fight'; p.onDone = null; }
  p.move(dirv.x * 0.8, dirv.z * 0.8);
  blood.emit(mid, 30, 1.4, dirv, 1.2); SFX.cut(); shake = 0.25; flash = 0.25;
  say({ fire: '炎', arrow: '矢', smash: '鬼' }[kind] || '龍', `${pName(p)} ${{ fire: 'burned', arrow: 'shot', smash: 'crushed' }[kind] || 'struck down'} — ${part} wounded`); updateWounds();
}
class Dragon {
  constructor() {
    const N = this.N = 28; this.segs = []; this.radii = []; this.hist = [];
    this.hp = this.maxHp = 10 + 5 * (players.length - 1);
    const scaleTex = ptex(32, 32, (x, y) => { const off = ((y >> 3) % 2) * 4, c = Math.abs(((x + off) % 8) - 4) + (y % 8) * 0.45, v = 60 + vn(x / 3, y / 3, 11, 5) * 22 - (c < 2 ? 16 : 0); return [v - 8, v + 10, v + 2]; }, [3, 1]);
    const bodyM = lam({ map: scaleTex, color: 0xa9c0b4, flatShading: true }), bellyM = lam({ color: 0xb59a62, flatShading: true });
    const finM = lam({ color: 0x8c2a22, flatShading: true, side: THREE.DoubleSide }), hornM = lam({ color: 0xd8cfb8, flatShading: true });
    this.eyeM = new THREE.MeshBasicMaterial({ color: 0xff5a2a });
    this.group = new THREE.Group(); scene.add(this.group);
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1), r = 0.58 * (1 - u * 0.84);
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.94, 0.95, 7, 1), bodyM); body.rotation.x = Math.PI / 2; g.add(body);
      const belly = new THREE.Mesh(box(r * 1.1, r * 0.34, 0.85), bellyM); belly.position.y = -r * 0.74; g.add(belly);
      if (i % 2 === 0) { const fin = new THREE.Mesh(new THREE.ConeGeometry(r * 0.32, r * 1.2, 3), finM); fin.position.y = r * 1.18; fin.rotation.x = -0.55; g.add(fin); }
      if (i === 4 || i === 15) for (const sx of [-1, 1]) {
        const leg = new THREE.Mesh(limbGeo(r * 0.3, r * 0.18, r * 2.3, 5), bodyM); leg.position.set(sx * r * 0.8, -r * 0.3, 0); leg.rotation.set(0.6, 0, sx * 2.3); g.add(leg);
        for (let k = -1; k <= 1; k++) { const cl = new THREE.Mesh(new THREE.ConeGeometry(r * 0.08, r * 0.5, 4), hornM); cl.position.set(sx * r * 2.35, -r * 1.25, r * 0.55 + k * r * 0.18); cl.rotation.x = 1.3; g.add(cl); }
      }
      if (i === N - 1) { const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.1, 5), finM); tuft.rotation.x = -Math.PI / 2; tuft.position.z = -0.6; g.add(tuft); }
      g.scale.setScalar(DS); this.group.add(g); this.segs.push(g); this.radii.push(r * DS);
    }
    const h = this.head = new THREE.Group(); h.scale.setScalar(DS); this.group.add(h);
    const skull = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45, 1), bodyM); skull.scale.set(0.95, 0.72, 1.05); skull.position.z = 0.02; h.add(skull);
    const sg = new THREE.CylinderGeometry(0.17, 0.3, 0.95, 6); sg.rotateX(Math.PI / 2);
    const snout = new THREE.Mesh(sg, bodyM); snout.scale.y = 0.72; snout.position.set(0, 0.0, 0.72); h.add(snout);
    const nose = new THREE.Mesh(new THREE.IcosahedronGeometry(0.13, 0), bellyM); nose.scale.set(1.3, 0.7, 1); nose.position.set(0, 0.05, 1.18); h.add(nose);
    for (const sx of [-1, 1]) { const brow = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.42, 3), finM); brow.position.set(sx * 0.22, 0.27, 0.42); brow.rotation.set(-1.25, 0, sx * 0.35); h.add(brow); }
    this.jaw = new THREE.Group(); this.jaw.position.set(0, -0.18, 0.22); h.add(this.jaw);
    const jg = new THREE.CylinderGeometry(0.12, 0.24, 0.9, 6); jg.rotateX(Math.PI / 2);
    const jaw = new THREE.Mesh(jg, bellyM); jaw.scale.y = 0.45; jaw.position.z = 0.45; this.jaw.add(jaw);
    for (const sx of [-1, 1]) {
      for (let k = 0; k < 3; k++) { const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.12, 3), hornM); tooth.position.set(sx * 0.2, 0.1, 0.55 + k * 0.14); this.jaw.add(tooth); }
      const eye = new THREE.Mesh(box(0.1, 0.06, 0.08), this.eyeM); eye.position.set(sx * 0.26, 0.15, 0.5); h.add(eye);
      const horn = new THREE.Mesh(limbGeo(0.07, 0.02, 1.0, 5), hornM); horn.position.set(sx * 0.25, 0.28, -0.1); horn.rotation.set(-2.2, 0, sx * -0.35); h.add(horn);
      const tine = new THREE.Mesh(limbGeo(0.04, 0.015, 0.4, 4), hornM); tine.position.set(sx * 0.33, 0.6, -0.5); tine.rotation.set(-1.0, 0, sx * -0.7); h.add(tine);
      for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.55, 3), finM); m.position.set(sx * (0.2 + k * 0.12), 0.05 - k * 0.12, -0.42); m.rotation.set(-1.9, 0, sx * (0.6 + k * 0.3)); h.add(m); }
    }
    this.whiskers = [-1, 1].map(sx => new Chain(6, 0.22, 0.02, hornM, () => h.localToWorld(new V3(sx * 0.3, -0.08, 1.15))));
    this.shadow = new THREE.Mesh(shadowGeo, shadowMat.clone()); this.shadow.rotation.x = -Math.PI / 2; this.shadow.scale.setScalar(3.6); scene.add(this.shadow);
    this.ring = new THREE.Mesh(new THREE.RingGeometry(1.95, 2.25, 32), new THREE.MeshBasicMaterial({ color: 0xff5a2a, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    this.ring.rotation.x = -Math.PI / 2; scene.add(this.ring);
    this.hp0 = new V3(0, 16, -58); this.vel = new V3(0, 0, 8); this.state = 'arrive'; this.stT = 0; this.ang = 0; this.cycle = 0; this.dead = false; this.deadT = 0;
    for (let i = 0; i < N * 11 + 8; i++) this.hist.push(this.hp0.clone().add(new V3(0, 0, -i * 0.15)));
    h.position.copy(this.hp0);
  }
  remove() { scene.remove(this.group, this.shadow, this.ring); for (const w of this.whiskers) scene.remove(...w.m); }
  pickTarget() { const l = players.filter(alive); return l.length ? l[Math.random() * l.length | 0] : null; }
  setState(s) { this.state = s; this.stT = 0; }
  tryHit(att, a, reach) {
    if (this.dead || this.state === 'arrive') return;
    const hp = this.head.position; if (hp.y > 3.0) return;
    const dx = hp.x - att.pos.x, dz = hp.z - att.pos.z, d = Math.hypot(dx, dz);
    if (d > reach + 0.7 || Math.abs(angDiff(Math.atan2(dx, dz), att.yaw)) > a.spec.arc + 0.25) return;
    a.dragonHit = true;
    const dmg = this.state === 'rest' ? (a.type === 'thrust' ? 2 : 1.5) : 1;
    this.hp -= dmg; const at = hp.clone();
    sparks.emit(at, 20, 2, null, 1); blood.emit(at, 30, 1.6, new V3(dx, 0, dz).normalize(), 1); SFX.cut(); hitStop = 0.06; shake = 0.2;
    this.vel.add(new V3(dx, 0.4, dz).normalize().multiplyScalar(5)); this.flinch = 1;
    say('龍', this.hp > 0 ? (this.state === 'rest' ? 'a deep cut' : 'the blade bites') : '');
    if (this.hp <= 0) this.kill(att);
  }
  kill(att) {
    this.dead = true; this.deadT = 0; this.ring.material.opacity = 0;
    const hp = this.head.position.clone();
    petals.burst(hp.x, hp.y + 0.5, hp.z, 200); blood.emit(hp, 160, 2.6, null, 2);
    killCam = { t: 2.2, at: hp.clone().setY(0), from: att.pos.clone(), side: 1 };
    SFX.kill(); SFX.roar(0.6); hitStop = 0.15; slowT = 1.6; shake = 0.5; flash = 0.7;
    kills += 5; $('kills').textContent = kills;
    showCard('龍', 'the dragon falls', 'the grey wood is quiet a while');
    this.fallY = this.segs.map(g => g.position.y);
  }
  update(dt) {
    const h = this.head, hp = h.position, t = (this.t = (this.t || 0) + dt);
    if (this.dead) {
      this.deadT += dt; const u = Math.min(1, this.deadT / 1.8);
      this.segs.forEach((g, i) => { g.position.y = THREE.MathUtils.lerp(this.fallY[i], this.radii[i] * 0.9, u * u); });
      hp.y = THREE.MathUtils.lerp(hp.y, 0.45, u * 0.2); this.eyeM.color.setHex(0x222222);
      for (const w of this.whiskers) w.step(dt);
      return;
    }
    this.stT += dt; this.flinch = (this.flinch || 0) * Math.exp(-6 * dt);
    let T = null, speed = 7, look = null;
    if (this.state === 'arrive') { T = new V3(0, 9, 0); speed = 10; if (hp.distanceTo(T) < 6) { this.setState('circle'); SFX.roar(); } }
    else if (this.state === 'circle') {
      this.ang += dt * 0.5; T = new V3(Math.sin(this.ang) * 14, 8 + Math.sin(t * 0.7) * 2, Math.cos(this.ang) * 14);
      if (this.stT > rand(5, 7.5)) { this.target = this.pickTarget(); if (this.target) { this.cycle++; this.setState(this.cycle % 2 ? 'breathe' : 'swoop'); this.hitSet = new Set(); SFX.roar(); } else this.stT = 0; }
    } else if (this.state === 'swoop') {
      const tp = this.target;
      if (!this.aim) { const dir = new V3(tp.pos.x - hp.x, 0, tp.pos.z - hp.z).normalize(); this.aim = tp.pos.clone().setY(1.15); this.exit = tp.pos.clone().addScaledVector(dir, 15).setY(7); this.leg = 0; }
      T = this.leg === 0 ? this.aim : this.exit; speed = 12.5;
      if (this.leg === 0 && (hp.distanceTo(this.aim) < 1.6 || this.stT > 4)) this.leg = 1;
      if (this.leg === 1 && (hp.distanceTo(this.exit) < 2 || this.stT > 7)) { this.aim = null; this.setState('circle'); }
      // contact
      for (const p of players) {
        if (!alive(p) || this.hitSet.has(p)) continue;
        for (let i = 0; i < this.segs.length; i += 2) {
          const sp = i === 0 ? hp : this.segs[i].position; if (sp.y > 2.3) continue;
          if (Math.hypot(sp.x - p.pos.x, sp.z - p.pos.z) < 0.85 + this.radii[i]) { this.hitSet.add(p); harm(p, 'swoop', sp); break; }
        }
      }
    } else if (this.state === 'breathe') {
      const tp = this.target;
      if (!this.spot) { this.spot = tp.pos.clone().setY(0.03); const away = new V3(hp.x - tp.pos.x, 0, hp.z - tp.pos.z).normalize(); this.land = this.spot.clone().addScaledVector(away, 7.5).setY(2.8); this.phase = 'fly'; }
      T = this.land; speed = 8; look = this.spot;
      if (this.phase === 'fly' && (hp.distanceTo(this.land) < 1.2 || this.stT > 5)) { this.phase = 'warn'; this.pT = 0; }
      if (this.phase !== 'fly') {
        this.pT += dt; this.ring.position.copy(this.spot);
        if (this.phase === 'warn') { this.ring.material.opacity = 0.35 + 0.35 * Math.sin(this.pT * 18); if (this.pT > 1.15) { this.phase = 'fire'; this.pT = 0; SFX.fire(); } }
        else {
          this.ring.material.opacity = 0.75;
          const mouth = h.localToWorld(new V3(0, -0.2, 1.3)), dir = this.spot.clone().setY(0.3).sub(mouth).normalize();
          fire.emit(mouth, 9, 4.2, dir, 0);
          for (const p of players) if (alive(p) && !this.hitSet.has(p) && Math.hypot(p.pos.x - this.spot.x, p.pos.z - this.spot.z) < 2.2 && this.pT > 0.25) { this.hitSet.add(p); harm(p, 'fire', mouth); }
          if (this.pT > 1.4) { this.ring.material.opacity = 0; this.spot = null; this.setState('rest'); }
        }
      }
    } else if (this.state === 'rest') {
      T = new V3(hp.x + Math.sin(this.stT) * 0.05, 1.15, hp.z); speed = 2.5;
      if (this.stT < 0.2) say('龍', 'the dragon rests its head — strike now');
      if (this.stT > 3.4) { this.setState('circle'); SFX.roar(); }
    }
    // steer
    const want = T.clone().sub(hp); const dist = want.length();
    want.normalize().multiplyScalar(Math.min(speed, dist * 2.2));
    this.vel.lerp(want, 1 - Math.exp(-(this.state === 'swoop' ? 2.6 : 1.8) * dt));
    hp.addScaledVector(this.vel, dt);
    // follow-the-leader body
    while (hp.distanceTo(this.hist[0]) > 0.15) { const d = hp.clone().sub(this.hist[0]).normalize().multiplyScalar(0.15).add(this.hist[0]); this.hist.unshift(d); this.hist.pop(); }
    for (let i = 0; i < this.segs.length; i++) {
      const g = this.segs[i], a = this.hist[Math.min(this.hist.length - 1, 6 + i * 11)], b = this.hist[Math.min(this.hist.length - 1, 6 + i * 11 - 4)];
      g.position.copy(a); g.position.y += Math.sin(t * 2.4 - i * 0.45) * 0.12; g.lookAt(b);
    }
    const lk = look ? look.clone().setY(Math.min(hp.y, look.y + 0.5)) : hp.clone().add(this.vel.lengthSq() > 0.01 ? this.vel : new V3(0, 0, 1));
    h.lookAt(lk); h.rotateX(-this.flinch * 0.5);
    this.jaw.rotation.x = this.state === 'breathe' && this.phase === 'fire' ? 0.55 : this.state === 'rest' ? 0.25 + Math.sin(t * 2) * 0.05 : 0.08 + Math.sin(t * 1.3) * 0.05;
    this.eyeM.color.setHex(this.state === 'rest' ? 0x7a3a2a : 0xff5a2a);
    for (const w of this.whiskers) w.step(dt);
    this.shadow.position.set(hp.x, 0.03, hp.z); this.shadow.material.opacity = 0.4 * clamp(1 - hp.y / 12, 0.1, 1);
  }
}
function spawnDragon() {
  if (dragon) dragon.remove();
  dragon = new Dragon(); SFX.roar(); SFX.bell();
  showCard('龍', 'Ryū of the grey wood', 'dodge the dive · leave the burning ring · strike the head when it rests');
}

// ---------- input: keyboard + touch drive one player, each gamepad drives its own ----------
const keys = new Set(), lastTap = { c: '', t: 0 };
const inp = { tx: 0, tz: 0, touchRun: false };
const KEYMAP = { KeyJ: 'cut', KeyK: 'sweep', KeyL: 'thrust', KeyQ: 'up', KeyE: 'down', Space: 'parry', KeyB: 'bow', KeyV: 'dodge', KeyF: 'take', KeyR: 'bind', KeyT: 'drink', KeyZ: 'cut', KeyX: 'sweep', KeyC: 'thrust', KeyG: 'kiai' };
const kbPlayer = () => players.find(p => p.input.kind === 'kb');
const actions = { push(a) { const p = kbPlayer(); if (p) p.acts.push(a); } };
function anyStart(input, gm) {
  initAudio();
  if (mode === 'title') start(input || { kind: 'kb' }, gm || selMode);
  else if (mode === 'over' && overT > 1.2) start(null, gm);
}
let selMode = 'horde';
function setPause(on) {
  if (on && mode !== 'play') return;
  if (!on && document.activeElement?.closest('button')) document.activeElement.blur();
  paused = on; $('pause').classList.toggle('hide', !on);
  if (on) {
    keys.clear(); inp.tx = inp.tz = 0; inp.touchRun = false;
    $('runBtn').classList.remove('on'); $('knob').style.transform = '';
  }
  $('touch').classList.toggle('title-hide', on || mode !== 'play');
}
function toTitle() {
  setPause(false); runId++; mode = 'title'; envSnap = true; clearBoons();
  watchRun = null; $('card').classList.remove('on'); $('msg').classList.remove('pop'); renderBest();
  for (const c of corpses) c.remove(); corpses = []; for (const p of players) dropPlayer(p); for (const e of enemies) e.remove(); players = []; enemies = []; player = null; roster = [];
  if (dragon) { dragon.remove(); dragon = null; } for (const it of [...items]) removeItem(it);
  for (const a of arrows) scene.remove(a.m); arrows.length = 0; for (const d of debris) scene.remove(d.m); debris.length = 0;
  $('title').classList.remove('hide'); $('over').classList.add('hide'); $('hud').classList.remove('on'); $('boss').classList.remove('on'); $('touch').classList.add('title-hide'); $('tuneBtn').classList.add('hide'); $('tune').classList.add('hide');
}
$('resumeBtn').addEventListener('click', () => setPause(false));
$('restartBtn').addEventListener('click', () => start(null, gameMode));
$('titleBtn').addEventListener('click', toTitle);
$('againBtn').addEventListener('click', () => start(null, gameMode));
$('overTitleBtn').addEventListener('click', toTitle);
function pickMode(m) {
  selMode = m;
  document.querySelectorAll('.modeBtn').forEach(b => {
    b.classList.toggle('on', b.dataset.m === m);
    b.setAttribute('aria-pressed', b.dataset.m === m);
  });
  renderBest();
}
addEventListener('keydown', e => {
  if (e.repeat) return;
  if (!e.target?.closest?.('button, summary') && ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  keys.add(e.code);
  if (mode === 'over' && e.code === 'Escape') { toTitle(); return; }
  if (e.code === 'Escape' || (e.code === 'KeyP' && mode === 'play')) { if (mode === 'play') setPause(!paused); return; }
  if (paused) { if (e.code === 'Enter') setPause(false); return; }
  if (mode === 'title') { if (e.target?.closest?.('button, summary') && (e.code==='Enter'||e.code==='Space')) return; if (e.code === 'KeyH') { pickMode('horde'); return; } if (e.code === 'KeyU') { pickMode('duel'); return; } if (e.code === 'KeyW') { pickMode('watches'); return; } anyStart({ kind: 'kb' }); return; }
  if (mode !== 'play') { anyStart(); return; }
  initAudio();
  if (!kbPlayer()) { if (e.code === 'Enter' || e.code === 'Space') joinPlayer({ kind: 'kb' }); return; }
  if (KEYMAP[e.code]) actions.push(KEYMAP[e.code]);
  const TAP = { KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', KeyS: 'back', ArrowDown: 'back' }, tnow = performance.now();
  if (TAP[e.code]) { if (lastTap.c === e.code && tnow - lastTap.t < 260) { actions.push('dodge_' + TAP[e.code]); lastTap.t = 0; } else { lastTap.c = e.code; lastTap.t = tnow; } }
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => keys.clear());
for (const id of ['title', 'over']) $(id).addEventListener('pointerdown', e => { if (!e.target.closest('button, details')) anyStart({ kind: 'kb' }); });
canvas.addEventListener('pointerdown', () => { if (mode !== 'play') anyStart({ kind: 'kb' }); });
document.querySelectorAll('.modeBtn').forEach(b => {
  b.addEventListener('pointerdown', e => e.stopPropagation());
  b.addEventListener('click', e => { e.stopPropagation(); pickMode(b.dataset.m); anyStart({ kind: 'kb' }, b.dataset.m); });
});
if ('ontouchstart' in window || navigator.maxTouchPoints > 0) document.body.classList.add('touch');
// touch stick
{
  const st = $('stick'), kb = $('knob'); let id = null, cx = 0, cy = 0;
  st.addEventListener('pointerdown', e => { id = e.pointerId; st.setPointerCapture(id); const r = st.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; mv(e); initAudio(); });
  const mv = e => { if (e.pointerId !== id) return; let x = (e.clientX - cx) / 50, y = (e.clientY - cy) / 50; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } inp.tx = x; inp.tz = -y; kb.style.transform = `translate(${x * 40}px,${y * 40}px)`; };
  st.addEventListener('pointermove', mv);
  const up = e => { if (e.pointerId !== id) return; id = null; inp.tx = inp.tz = 0; kb.style.transform = ''; };
  st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
  for (const b of document.querySelectorAll('#btns button')) {
    const a = b.dataset.a;
    b.addEventListener('pointerdown', e => { e.preventDefault(); initAudio(); if (a === 'run') { inp.touchRun = true; b.classList.add('on'); } else if (a === 'pause') setPause(!paused); else if (mode === 'play' && !paused) actions.push(a); });
    const off = () => { if (a === 'run') { inp.touchRun = false; b.classList.remove('on'); } };
    b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('pointerleave', off);
  }
}
const padPrev = {};
const PADMAP = { 0: 'cut', 2: 'sweep', 3: 'thrust', 1: 'parry', 4: 'up', 5: 'down', 6: 'dodge', 10: 'kiai', 11: 'kiai', 13: 'bow', 12: 'take', 14: 'bind', 15: 'drink' };
function pollPads() {
  const pads = navigator.getGamepads ? [...navigator.getGamepads()] : [];
  for (const gp of pads) {
    if (!gp) continue;
    const prev = padPrev[gp.index] || (padPrev[gp.index] = []), me = players.find(p => p.input.kind === 'pad' && p.input.index === gp.index);
    gp.buttons.forEach((b, i) => {
      const down = b.pressed && !prev[i]; prev[i] = b.pressed; if (!down) return;
      initAudio();
      if (mode === 'title') { if (i === 8 || i === 9) return; if (i === 3) pickMode('horde'); else if (i === 2) pickMode('duel'); else if (i === 1) pickMode('watches'); else anyStart({ kind: 'pad', index: gp.index }); return; }
      if (mode === 'over') { if (i === 1) toTitle(); else if (i !== 8 && i !== 9) anyStart(); return; }
      if (mode !== 'play') return;
      // a START tap is ours (pause); holding it is the shell's way home. SELECT is left to the shell entirely
      if (i === 9) { setPause(!paused); return; }
      if (paused) { if (i === 0) setPause(false); else if (i === 1) toTitle(); return; }
      if (i === 8) return;
      if (!me) { if (i === 0) joinPlayer({ kind: 'pad', index: gp.index }); return; }
      if (PADMAP[i]) me.acts.push(PADMAP[i]);
    });
    if (me) { let x = gp.axes[0] || 0, z = -(gp.axes[1] || 0); if (Math.hypot(x, z) < 0.2) x = z = 0; me.pad.x = x; me.pad.z = z; me.pad.run = !!gp.buttons[7]?.pressed; }
  }
}

// ---------- tuning panel ----------
{
  const list = $('tuneList');
  const render = () => { list.innerHTML = TUNE_DEF.map(([k, label, mn, mx, st]) => `<label class="srow"><span>${label}</span><input type="range" min="${mn}" max="${mx}" step="${st}" data-t="${k}" value="${TUNE[k]}"><output id="to-${k}">${(+TUNE[k]).toFixed(2)}</output></label>`).join(''); };
  const save = () => { try { localStorage.setItem('sange-tune', JSON.stringify(TUNE)); } catch (e) {} };
  const toggle = (on) => { $('tune').classList.toggle('hide', !on); if (on) render(); };
  list.addEventListener('input', e => { const k = e.target.dataset.t; if (!k) return; TUNE[k] = +e.target.value; $('to-' + k).textContent = TUNE[k].toFixed(2); save(); });
  $('tuneBtn').addEventListener('click', () => toggle($('tune').classList.contains('hide')));
  $('tuneClose').addEventListener('click', () => toggle(false));
  $('tuneReset').addEventListener('click', () => { for (const d of TUNE_DEF) TUNE[d[0]] = d[5]; save(); render(); });
  $('tuneCopy').addEventListener('click', () => {
    const txt = JSON.stringify(TUNE); $('tuneOut').value = txt;
    try { navigator.clipboard.writeText(txt).then(() => { $('tuneCopy').textContent = 'Copied'; setTimeout(() => $('tuneCopy').textContent = 'Copy values', 1500); }, () => $('tuneOut').select()); } catch (e) { $('tuneOut').select(); }
  });
  addEventListener('keydown', e => { if (e.code === 'Backquote' && (mode === 'play' || mode === 'over')) toggle($('tune').classList.contains('hide')); });
}

// ---------- per-frame ----------
const camPos = new V3(0, 2.5, 9), camLook = new V3(0, 1.2, 0), desired = new V3(), look = new V3(), groupDir = new V3(0, 0, -1);
function playerControl(p, dt) {
  let mx, mz, run;
  if (p.input.kind === 'kb') {
    const kx = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
    const kz = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
    mx = kx + inp.tx; mz = kz + inp.tz; run = keys.has('ShiftLeft') || keys.has('ShiftRight') || inp.touchRun;
  } else { mx = p.pad.x; mz = p.pad.z; run = p.pad.run; }
  if (p.dead || p.down) { p.acts.length = 0; p.running = false; return; }
  const e = foeOf(p); if (e) p.lastFoe = e;
  for (const a of p.acts) {
    if (horde.pick && (a === 'cut' || a === 'sweep' || a === 'thrust')) { takeBoon({ cut: 0, sweep: 1, thrust: 2 }[a], p); continue; }
    if (a === 'up') p.setStance(p.stance - 1);
    else if (a === 'down') p.setStance(p.stance + 1);
    else if (a === 'dodge' || a.startsWith('dodge_')) p.evade(a.startsWith('dodge_') ? a.slice(6) : (Math.abs(mx) > 0.3 ? (mx > 0 ? 'right' : 'left') : 'back'));
    else if (a === 'parry') { if (!p.atk && p.stagger <= 0 && p.state === 'fight') p.parryT = 0; }
    else if (a === 'bow') {
      if (!p.atk && p.state === 'fight') {
        p.state = 'bow'; p.bowT = 1.3;
        const b = enemies.find(o => !o.dead && (o.state === 'bow' || o.state === 'enter') && !o.honoured && !o.dishonoured && o.pos.distanceTo(p.pos) < 9);
        if (b) { b.honoured = true; hon++; $('hon').textContent = hon; say('礼', 'the bow is returned'); }
      }
    } else if (a === 'take') takeBlade(p);
    else if (a === 'drink') {
      if (inv.water > 0 && !p.atk && p.state === 'fight' && p.stagger <= 0) { inv.water--; busy(p, 0.9, DRINK, () => { p.water = Math.min(100, p.water + 65); p.thirstWarned = false; say('水', `${pName(p)} drink${players.length > 1 ? 's' : ''}`); }); }
      else if (!inv.water) say('水', 'no water skin');
    } else if (a === 'kiai') {
      if (p.ki >= 100) p.attack('kiai'); else if (p === player) say('気', 'the kiai is not ready — kills, parries and chains fill it');
    } else if (a === 'bind') {
      const q = players.find(o => o !== p && o.down && Math.hypot(o.pos.x - p.pos.x, o.pos.z - p.pos.z) < 1.9);
      if (q) { if (!p.atk && p.state === 'fight' && p.stagger <= 0) { p.yaw = Math.atan2(q.pos.x - p.pos.x, q.pos.z - p.pos.z); busy(p, lvl('breath') ? 1.1 : 2.0, BIND, () => raise(q, p)); p.raising = q; } }
      else if (inv.wrap > 0 && (p.wounds.leg || p.wounds.arm) && !p.atk && p.state === 'fight' && p.stagger <= 0) {
        busy(p, 1.8, BIND, () => { inv.wrap--; const part = p.wounds.leg ? 'leg' : 'arm'; p.wounds[part] = false; updateWounds(); say('布', `${players.length > 1 ? pName(p) + '’s' : 'your'} ${part} is bound`); });
      } else if (!inv.wrap) say('布', 'no cloth to bind with'); else if (!p.wounds.leg && !p.wounds.arm) say('布', 'not wounded');
    } else p.attack(a);
  }
  p.acts.length = 0;
  const len = Math.hypot(mx, mz); if (len > 1) { mx /= len; mz /= len; }
  let fx, fz;
  if (e) { fx = e.pos.x - p.pos.x; fz = e.pos.z - p.pos.z; const l = Math.hypot(fx, fz) || 1; fx /= l; fz /= l; }
  else { fx = camLook.x - cam.position.x; fz = camLook.z - cam.position.z; const l = Math.hypot(fx, fz) || 1; fx /= l; fz /= l; }
  const rx = -fz, rz = fx;
  const vx = fx * mz + rx * mx, vz = fz * mz + rz * mx;
  const isBusy = p.atk || p.stagger > 0 || p.state !== 'fight' || p.evT > 0;
  p.running = run && !p.wounds.leg && !isBusy && len > 0.2 && p.water > 0;
  p.water = Math.max(0, p.water - dt * (0.45 + (p.running ? 2.4 : 0)) * 0.6 ** lvl('spring'));
  p.spd = p.water < 25 ? 1.25 : 1;
  if (p.water < 25 && !p.thirstWarned) { p.thirstWarned = true; say('渇', `thirst slows ${players.length > 1 ? pName(p) : 'your blade'}`); }
  let sp = (p.running ? TUNE.run : (p.wounds.leg ? 0.7 : TUNE.walk)) * (1 + 0.08 * lvl('wind'));
  if (p.atk && p.atk.dash) sp = 0;
  if (p.atk) sp *= 0.15; if (p.stagger > 0 || p.state !== 'fight' || p.evT > 0) sp = 0;
  p.move(vx * sp * dt, vz * sp * dt); if (p.evT <= 0) p.speedNow = Math.min(1, len) * sp;
  const ty = p.running ? Math.atan2(vx, vz) : (e ? Math.atan2(fx, fz) : (len > 0.2 ? Math.atan2(vx, vz) : p.yaw));
  p.yaw = turn(p.yaw, ty, (p.atk ? 3 : 9) * dt);
}
function separate() {
  const all = [...players, ...enemies].filter(f => !f.dead && !f.down && f.state !== 'rise');
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
    const a = all[i], b = all[j], dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, d = Math.hypot(dx, dz);
    if (d < 0.8 && d > 1e-4) { const k = (0.8 - d) / 2; b.move(dx / d * k, dz / d * k); a.move(-dx / d * k, -dz / d * k); }
  }
}
let killCam = null;
function camFollow(dt) {
  if (killCam) {
    killCam.t -= dt / (slowT > 0 ? 0.3 : 1);
    if (killCam.t <= 0) killCam = null;
    else {
      const m = killCam.at.clone().add(killCam.from).multiplyScalar(0.5), dx = killCam.at.x - killCam.from.x, dz = killCam.at.z - killCam.from.z, l = Math.hypot(dx, dz) || 1;
      desired.set(m.x - dz / l * 2.6 * killCam.side, 0.55, m.z + dx / l * 2.6 * killCam.side); look.set(m.x, 0.9, m.z);
      camPos.lerp(desired, 1 - Math.exp(-6 * dt / 0.3)); camLook.lerp(look, 1 - Math.exp(-8 * dt / 0.3)); return;
    }
  }
  if (players.length > 1 || gameMode !== 'duel') return groupCam(dt);
  const p = player, e = p.lastFoe && (!p.lastFoe.dead || p.lastFoe.deadT < 4) ? p.lastFoe : null;
  let fx, fz;
  if (e) { fx = e.pos.x - p.pos.x; fz = e.pos.z - p.pos.z; const l = Math.hypot(fx, fz) || 1; fx /= l; fz /= l; }
  else { fx = Math.sin(p.yaw); fz = Math.cos(p.yaw); }
  const rx = -fz, rz = fx;
  const dist = e ? Math.min(Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z), 9) : 2;
  const back = 3.7 + dist * 0.15;
  desired.set(p.pos.x - fx * back + rx * 1.35, 1.7 + dist * 0.03, p.pos.z - fz * back + rz * 1.35);
  if (e) look.set(p.pos.x + (e.pos.x - p.pos.x) * 0.5, 1.1, p.pos.z + (e.pos.z - p.pos.z) * 0.5);
  else look.set(p.pos.x + fx * 3, 1.1, p.pos.z + fz * 3);
  camPos.lerp(desired, 1 - Math.exp(-3.5 * dt)); camLook.lerp(look, 1 - Math.exp(-5 * dt));
}
// shared camera: frames the whole band, looking from behind them toward the nearest threats
function groupCam(dt) {
  const c = centroid(), live = players.filter(p => !p.dead), g = live.length ? live : players;
  let R = 0; for (const p of g) R = Math.max(R, Math.hypot(p.pos.x - c.x, p.pos.z - c.z));
  const t = new V3(); let n = 0;
  for (const e of enemies) { if (e.dead) continue; const d = Math.hypot(e.pos.x - c.x, e.pos.z - c.z); if (d < 12) { const w = 1 / (1 + d); t.x += (e.pos.x - c.x) / (d || 1) * w; t.z += (e.pos.z - c.z) / (d || 1) * w; n += w; } }
  if (dragon && !dragon.dead && dragon.head.position.y < 4) { t.x += (dragon.head.position.x - c.x) * 0.05; t.z += (dragon.head.position.z - c.z) * 0.05; n += 0.3; }
  if (n > 0.05) { t.y = 0; t.normalize(); groupDir.lerp(t, 1 - Math.exp(-0.9 * dt)).normalize(); }
  const back = 5.2 + R * 1.15, up = 2.6 + R * 0.5 + (dragon && !dragon.dead ? 1.2 : 0);
  const sky = dragon && !dragon.dead && dragon.head.position.y > 4 ? 1 : 0;
  desired.set(c.x - groupDir.x * back, up, c.z - groupDir.z * back); look.set(c.x + groupDir.x * 1.6, 1.0 + sky * 2.2, c.z + groupDir.z * 1.6);
  camPos.lerp(desired, 1 - Math.exp(-2.5 * dt)); camLook.lerp(look, 1 - Math.exp(-4 * dt));
}
function updateHud() {
  if (watchRun) {
    $('watch').textContent = PHASES[watchN].k + ' ' + (watchN + 1) + '/4 · ' + clock(watchRun.elapsed);
    $('watchStatus').textContent = watchRun.wait ? (watchRun.splits.length === WATCHES.length ? 'Dawn' : 'Ready · ' + Math.ceil(watchRun.wait)) :
      enemies.length + ' left · ' + (player.mail ? 'ward intact' : 'ward spent');
  } else $('watch').textContent = gameMode === 'horde' ? `第${kn(Math.max(1, horde.wave))}波 wave ${horde.wave} · ${watchLabel(watchN)}` : watchLabel(watchN);
  const p = player; if (!p) return;
  $('sharpBar').style.width = (p.broken ? 0 : p.sharp) + '%'; $('sharpBar').classList.toggle('low', p.broken || p.sharp < 30);
  $('sharpTxt').textContent = p.broken ? 'broken' : `${bladeName(p.bladeLen)} ${Math.round(p.sharp)}%`;
  $('waterBar').style.width = p.water + '%'; $('waterBar').classList.toggle('low', p.water < 25);
  $('nWrap').textContent = inv.wrap; $('nWater').textContent = inv.water;
  $('kiBar').style.width = p.ki + '%'; $('kiBar').classList.toggle('full', p.ki >= 100); $('kiTxt').textContent = p.ki >= 100 ? 'kiai ready · G' : '';
  if (streakT > 0 && streak >= 3) { $('chainN').textContent = streak; $('chain').classList.add('on'); } else $('chain').classList.remove('on');
  const it = alive(p) && nearSword(p), dn = alive(p) && players.find(o => o !== p && o.down && Math.hypot(o.pos.x - p.pos.x, o.pos.z - p.pos.z) < 1.9);
  $('prompt').textContent = p.down ? `down — ${Math.ceil(p.downT)} · a friend must reach you` : p.state === 'busy' ? (p.busyKeys ? '' : p.busyPose === BIND ? (p.raising && p.raising.down ? 'raising a friend…' : 'binding the wound…') : 'drinking…')
    : dn ? `R · raise ${PNAMES[dn.slot]}` : it ? `F · take the ${bladeName(it.data.len)} (${Math.round(it.data.sharp)}%)` : '';
  const si = document.querySelectorAll('#stance i'); si.forEach((el, i) => el.classList.toggle('on', i === p.stance));
  const e = p.lastFoe && !p.lastFoe.dead ? p.lastFoe : null, foe = $('foe');
  $('threat').textContent = `cut → ${PART[TGT.cut[p.stance]]} · sweep → ${PART[TGT.sweep[p.stance]]} · thrust → ${PART[TGT.thrust[p.stance]]}`;
  if (p.riposteT > 0 && alive(p)) foe.textContent = '返 riposte — strike now';
  else if (e && e.kind === 'spear') foe.textContent = `the spear is aimed ${['high', 'at the body', 'low'][e.stance]} — match it${e.atk ? ' or step aside' : ''}`;
  else if (e && e.kind === 'shinobi') foe.textContent = e.dashT > 0 ? 'the shinobi is gone' : 'a shinobi — it will not stand still';
  else if (e && e.kind === 'oni') foe.textContent = e.atk ? 'the club is rising — move, or parry' : `the oni does not guard · ${Math.max(1, Math.ceil(e.hp))} more`;
  else if (e && e.kind === 'archer') foe.textContent = e.drawT > 0 ? 'the archer draws — sidestep or hold middle' : 'an archer — close the distance';
  else if (e && e.kind === 'zombie') foe.textContent = e.state === 'rise' ? 'the dead rise' : 'the dead do not guard';
  else if (e && e.state === 'fight') { const th = [...new Set(['cut', 'sweep', 'thrust'].map(t => PART[TGT[t][e.stance]]))]; foe.textContent = `foe holds ${['上段 high', '中段 middle', '下段 low'][e.stance]} — threatens ${th.join(' and ')}`; }
  else if (e) foe.textContent = e.state === 'bow' ? 'the foe bows' : e.state === 'flee' ? 'the foe flees into the fog' : 'someone walks from the fog';
  else foe.textContent = '';
  // party strip
  const party = players.length > 1 ? players.map(q => `<span style="color:${PCOLS[q.slot]}">${PNAMES[q.slot]}</span> ${q.dead ? '倒' : q.down ? `<span class="dn">伏 ${Math.ceil(q.downT)}</span>` : ['上', '中', '下'][q.stance] + (q.wounds.leg || q.wounds.arm ? ' 傷' : '') + (q.ki >= 100 ? ' 気' : '')}`).join('  ·  ') : '';
  const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean).length : 0;
  const hint = players.length < 4 && (pads > players.filter(q => q.input.kind === 'pad').length || !kbPlayer()) ? `<span class="join">press A${kbPlayer() ? '' : ' or Enter'} to join</span>` : '';
  if ($('party').dataset.v !== party + hint) { $('party').innerHTML = party + (party && hint ? '  ·  ' : '') + hint; $('party').dataset.v = party + hint; }
  if (dragon && !dragon.dead) { $('boss').classList.add('on'); $('bossBar').style.width = Math.max(0, dragon.hp / dragon.maxHp * 100) + '%'; } else $('boss').classList.remove('on');
}

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const rdt = Math.min(0.05, (now - last) / 1000); last = now;
  if (paused) { pollPads(); renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(null); renderer.render(postScene, postCam); return; }
  let ts = 1; if (hitStop > 0) { hitStop -= rdt; ts = 0.03; } else if (slowT > 0) { slowT -= rdt; ts = 0.3; }
  const dt = rdt * ts; time += dt;
  updateEnv(rdt, now / 1000);
  petals.update(dt, time); blood.update(dt); sparks.update(dt); fire.update(dt); dust.update(dt); updateItems(dt);
  for (let i = 0; i < strands.length; i++) {
    const s = strands[i], ph = s.userData.ph;
    s.rotation.set(Math.sin(time * 0.7 + ph) * 0.05, 0, Math.cos(time * 0.55 + ph) * 0.05 + Math.sin(time * 1.4) * 0.035);
    s.updateMatrix(); tassels.setMatrixAt(i, s.matrix);
  }
  tassels.instanceMatrix.needsUpdate = true;
  for (const m of mists) { m.userData.a += m.userData.s * dt; m.position.x = Math.sin(m.userData.a) * m.userData.r; m.position.z = Math.cos(m.userData.a) * m.userData.r; }
  pollPads();
  if (mode === 'title') {
    opening(dt);
  } else {
    if (mode === 'over') overT += rdt;
    if (mode === 'play') for (const p of players) {
      if (watchRun?.wait) { p.acts.length = 0; p.running = false; p.speedNow = 0; }
      else playerControl(p, dt);
    }
    for (const e of [...enemies]) e.ai(dt);
    for (const f of [...players, ...enemies]) f.tick(dt);
    if (dragon) dragon.update(dt);
    updateArrows(dt); updateDebris(dt); if (streakT > 0) { streakT -= dt; if (streakT <= 0) streak = 0; }
    separate();
    for (const f of [...players, ...enemies]) f.visual(dt);
    for (const c of corpses) if (!enemies.includes(c) && !players.includes(c) && c.deadT < 3) { c.tick(dt); c.visual(dt); }
    for (const p of players) if (p.tag) { p.tag.visible = players.length > 1 && !p.dead; p.tag.position.set(p.pos.x, 2.25, p.pos.z); }
    if (players.some(alive) && mode === 'play') {
      if (gameMode === 'duel') { if (spawnT > 0) { spawnT -= dt; if (spawnT <= 0 && !enemies.length) spawn(); } }
      else if (watchRun) watchUpdate(dt, rdt);
      else hordeUpdate(dt);
    }
    camFollow(dt);
    updateHud();
  }
  shake *= Math.exp(-8 * rdt); flash *= Math.exp(-6 * rdt);
  drama += ((slowT > 0 || (players.length && players.every(p => p.dead)) ? 1 : 0) - drama) * (1 - Math.exp(-4 * rdt));
  if (window.__camO) { camPos.fromArray(window.__camO.p); camLook.fromArray(window.__camO.l); }
  cam.position.copy(camPos).add(tv2.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(shake * 0.3));
  cam.lookAt(camLook);
  postMat.uniforms.time.value = now / 1000; postMat.uniforms.drama.value = drama; postMat.uniforms.flash.value = flash; postMat.uniforms.bars.value = 0.06 + drama * 0.05;
  renderer.setRenderTarget(rt); renderer.render(scene, cam);
  renderer.setRenderTarget(null); renderer.render(postScene, postCam);
}
renderBest();
requestAnimationFrame(frame);
// a seam for the console and the test: state out, and the few spawns worth calling by hand
window.__sange = { get s() { return { mode, gameMode, paused, players, enemies, horde, watchRun, kills, streak, arrows, dragon }; }, start, setPause, spawnOni, spawnArcher, spawnZombie, spawnSpear, spawnShinobi, boons, offerBoons, takeBoon, harm, die, raise, gainKi, V3 };

