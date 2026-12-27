// THE GLOBE'S SCENE: a beach ball with the world on it, in the pool of a float party. It is what is behind
// every menu, from the title until the race: seat() says which menu, and the camera and the pool go with it.
// Going to a stop rolls the ball round to you, that place blows up bigger and does the thing it is known for,
// and your own rider paddles a lap of the ball to get there. The eight you can be are all in the pool, and
// come and sit in a row when somebody is choosing.
//
// It borrows the river's renderer and finishing pass, gives both back as they were, and frees everything it
// made. Everything that moves is a function of its own clock: tick(dt) steps it, render() draws it.
import * as THREE from '../vendor/three.module.min.js';
import { View, printLabel } from './view.js?v=26';
import { OneDraw } from './one-draw.js?v=26';
import { REST } from './face.js?v=26';
import { COLORS, CREW } from './palette.js?v=26';
import { Kit, K, kitMat, U, NOISE, PI, TAU, clamp, mix, ease } from './globe-kit.js?v=26';
import { R, dir, buildBall, valve, ribbon, MAP, G, letGo } from './globe-ball.js?v=26';
import { STOPS, TOUR, WAY } from './globe-stops.js?v=26';

const SEA = -4.6, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** the stops in the order the ball turns: { id, no } by level id */
export const ORDER = STOPS.map(({ id, no }) => ({ id, no }));

// the clouds are drawn, not computed: heaps of circles with a flat bottom, three tones, one quarter of the sky and repeated
function heaps() {
  const W = 2048, H = 640, c = document.createElement('canvas'), o = document.createElement('canvas'); c.width = o.width = W; c.height = o.height = H; const g = c.getContext('2d'), q = o.getContext('2d'); let sd = 5; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  for (const [cx, base, w, h] of [[300, 440, 210, 190], [1420, 420, 260, 230], [860, 520, 170, 110], [1900, 540, 170, 120], [560, 590, 190, 80], [1130, 600, 210, 80], [1660, 610, 180, 70], [160, 622, 170, 60]]) {
    q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, W, H); const P = []; for (let i = 0; i < 26; i++) { const u = (i + .5) / 26 * 2 - 1, k = Math.sqrt(1 - u * u), r = (.16 + .16 * rnd()) * h * (.55 + .75 * k) + 12; P.push([cx + u * w * .92, base - r * .55 - rnd() * k ** 1.5 * (h - r * 1.6), r]); }
    const draw = (tone, dx, dy, s) => { q.fillStyle = `rgb(${tone},${tone},${tone})`; for (const off of [-W, 0, W]) for (const [x, y, r] of P) { q.beginPath(); q.arc(x + off + dx * r, y + dy * r, r * s, 0, 7); q.fill(); } };
    draw(40, 0, 0, 1); q.fillRect(cx - w * .8, base - 26, w * 1.6, 26); q.globalCompositeOperation = 'source-atop'; draw(150, -.10, -.20, .92); draw(255, -.20, -.40, .76); q.globalCompositeOperation = 'destination-out'; const f = q.createLinearGradient(0, base - 34, 0, base + 10); f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(1, '#000'); q.fillStyle = f; q.fillRect(0, base - 34, W, H); g.drawImage(o, 0, 0);
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
const SKY = `
uniform sampler2D uClouds; uniform vec3 uZen, uMid, uHor, uCloud, uSunC, uSunV; uniform float uPuff, uT, uPlate; uniform vec4 uDisc;
float fb(vec2 p){ return tn(p) * .55 + tn(p * 2.1 + 7.) * .28 + tn(p * 4.3 + 3.) * .17; }
vec3 skyAt(vec3 d, float detail){
  float h = max(0., d.y); vec3 c = mix(uHor, uMid, smoothstep(.0, .20, h)); c = mix(c, uZen, smoothstep(.12, .62, h));
  float s = max(0., dot(d, uSunV)); c += uSunC * (.10 * pow(s, 6.) + .30 * pow(s, 60.)) + uSunC * 1.6 * smoothstep(.9985, .9990, s);
  // the midnight sun: a flat pale plate standing just off the water, and what it does to the air round it
  float ang = uDisc.w > .01 ? distance(d, uDisc.xyz) : 9., open = uDisc.w * exp(-ang * ang * 90.); c = mix(c, vec3(1.35, .80, .30), uDisc.w * .62 * exp(-ang * 7.5)); 
  if (detail > .5) { float a = atan(d.x, -d.z) / 1.5708; for (int i = 0; i < 2; i++) { float f = float(i); vec2 q = vec2(a * (1. + f * .7) + uT * .0009 * (2. - f) + f * .37, h / (.37 - f * .19) / (.55 + .45 * uPuff)); if (q.y < 1.) {
      vec4 k = texture2D(uClouds, vec2(q.x, q.y)); vec3 cc = mix(mix(uMid, uHor, .55) * .93, uCloud * 1.06, k.r / max(k.a, .01)); c = mix(c, mix(cc, uHor, smoothstep(.15, .0, h) * (.70 - f * .2)), k.a * (.96 - f * .1) * (1. - .92 * open)); } } }
  return mix(c, mix(vec3(2.0, 1.62, .92), vec3(2.3, 2.1, 1.55), smoothstep(-.05, .06, d.y - uDisc.y)), uDisc.w * smoothstep(uPlate * 1.02, uPlate * mix(.35, .985, detail), ang)); }`;

/** everything the ball needs on the graphics card, and how to let go of it. `keep` is what the river still uses */
function free(scene, keep) {
  const mine = new Set(), add = o => { if (o && !keep.has(o)) mine.add(o); };
  scene.traverse(o => { if (o.geometry) add(o.geometry); for (const m of [o.material].flat()) if (m) { add(m); for (const v of Object.values(m)) if (v?.isTexture) add(v); for (const u of Object.values(m.uniforms || {})) if (u.value?.isTexture) add(u.value); } if (o.skeleton) o.skeleton.dispose(); if (o.isInstancedMesh || o.isLight) o.dispose(); });
  add(scene.environment); add(G.uLand.value); add(G.uPrint.value); for (const o of mine) o.dispose(); scene.clear(); scene.environment = null; letGo();
}
const holds = scene => { const s = new Set(); scene.traverse(o => { if (o.geometry) s.add(o.geometry); for (const m of [o.material].flat()) if (m) { s.add(m); for (const v of Object.values(m)) if (v?.isTexture) s.add(v); } }); return s; };

/** view: the river's. breathe(k): waits for the page between two pieces of work, and throws if nobody is waiting any more */
export async function makeGlobe(view, { still = false, cast = [0, 2], breathe }) {
const renderer = view.renderer, phone = view.phone, pass = view.post, stops = STOPS.map(s => ({ ...s })), scene = new THREE.Scene(), keep = holds(view.scene);
const was_ = { exposure: renderer.toneMappingExposure, ratio: renderer.getPixelRatio(), post: pass && Object.fromEntries(['uHeat', 'uRays', 'uDay', 'uVig', 'uFade', 'uBars', 'uDanger', 'uPunch', 'uWet'].map(k => [k, pass.U[k].value])) };
let done = false;
const dispose = () => { if (done) return; done = true; free(scene, keep); renderer.toneMappingExposure = was_.exposure; renderer.setPixelRatio(was_.ratio); if (pass) for (const k in was_.post) pass.U[k].value = was_.post[k]; };
try {
const camera = new THREE.PerspectiveCamera(38, 1, .5, 900), mat = kitMat();
const sun = new THREE.DirectionalLight('#fff', 3); sun.castShadow = !phone; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 80 }); sun.shadow.bias = -.0012; sun.shadow.normalBias = .035; scene.add(sun, sun.target);
const hemi = new THREE.HemisphereLight('#fff', '#888', 1.2); scene.add(hemi);
let W = 1, H = 1;

// ── the light: every stop brings its own, and it is mixed on the way over ──
const KEYS = ['sun', 'h1', 'h2', 'haze', 'w1', 'w2', 'cloud'], paint = L => ({ ...L, ...Object.fromEntries(KEYS.map(k => [k, new THREE.Color(L[k])])), sky: L.sky.map(c => new THREE.Color(c)), dir: V(...L.dir).normalize() });
const LIGHTS = stops.map(s => paint(s.light)), DAY = paint(TOUR), now = paint(TOUR);
const blend = (a, b, k, out) => { for (const q of KEYS) out[q].lerpColors(a[q], b[q], k); out.sky.forEach((c, i) => c.lerpColors(a.sky[i], b.sky[i], k)); for (const q of ['si', 'hi', 'puff', 'exp', 'disc']) out[q] = mix(a[q], b[q], k); out.dir.lerpVectors(a.dir, b.dir, k).normalize(); };

// ── sky ────────────────────────────────────────────────────────────────────
const AFLOAT = 9;      // how many things leave a ring on the water: you, a pal and seven toys. Not the number of places
const S = { uZen: { value: V() }, uMid: { value: V() }, uHor: { value: V() }, uCloud: { value: V() }, uPuff: { value: 1 }, uDisc: { value: new THREE.Vector4(0, 1, 0, 0) }, uPlate: { value: .062 }, uC: { value: V() }, uInv: { value: new THREE.Matrix3() }, uW1: { value: V() }, uW2: { value: V() }, uSea: { value: SEA }, uBoat: { value: new THREE.Vector4() }, uF: { value: Array.from({ length: AFLOAT }, () => new THREE.Vector3(0, 0, 0)) } };
S.uClouds = { value: heaps() };
const dome = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { ...S, ...U },
  vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `varying vec3 vD; ${NOISE}${SKY} void main(){ gl_FragColor = vec4(skyAt(normalize(vD), 1.), 1.); \n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }` })); dome.renderOrder = -5; scene.add(dome);

// ── the pool ───────────────────────────────────────────────────────────────
const sea = new THREE.Mesh(new THREE.PlaneGeometry(900, 900).rotateX(-PI / 2), new THREE.ShaderMaterial({ uniforms: { ...S, ...U, ...G },
  vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `varying vec3 vW; uniform vec3 uC, uW1, uW2, uSkyC, uGndC; uniform mat3 uInv; uniform vec4 uBoat; uniform vec3 uF[${AFLOAT}]; ${NOISE}${SKY}${MAP}
float hh(vec2 p){ return tn(p * .55 + vec2(uT * .30, uT * .16)) * .60 + tn(p * 1.25 - vec2(uT * .34, -uT * .22)) * .28 + tn(p * 2.9 + vec2(uT * .5, uT * .4)) * .12; }
void main(){
  vec3 P = vW, E = normalize(cameraPosition - P); float far = length(P - cameraPosition), d = length(P.xz - uC.xz), calm = 1. / (1. + far * far * .00055), e = .09;
  float h = hh(P.xz), hx = hh(P.xz + vec2(e, 0.)) - h, hz = hh(P.xz + vec2(0., e)) - h; vec3 n = normalize(vec3(-hx / e * .34 * calm, 1., -hz / e * .34 * calm));
  float line = sqrt(max(0., 100. - (P.y - uC.y) * (P.y - uC.y)));                    // where the ball goes in
  float near = exp(-max(0., d - line) * .16);
  vec3 c = mix(uW2, uW1, clamp(.22 + near * .75 + (h - .42) * 1.0 * (.45 + .55 * calm), 0., 1.));
  // the ball stands in its own light
  float b = dot(P - uC, uSunV), q = b * b - dot(P - uC, P - uC) + 100., sh = smoothstep(-6., 10., q) * step(b, 4.); c *= 1. - .42 * sh; c = mix(c, uW2 * .55, .55 * smoothstep(1.6, .0, d - line));
  // light gathered into a net on the bottom of the pool
  float nt = abs(tn(P.xz * .62 + hx * 9. + uT * .15) - .5) + abs(tn(P.xz * .71 - vec2(uT * .17, 3.) + hz * 9.) - .5) * .8; c += uW1 * uSunC * .55 * smoothstep(.16, .02, nt) * calm * (1. - sh) * (.35 + .65 * near);
  vec3 Rf = reflect(-E, n); Rf.y = abs(Rf.y); float fr = .05 + .80 * pow(1. - max(0., dot(n, E)), 4.2); vec3 r = skyAt(Rf, 0.);
  float rb = dot(P - uC, Rf), rq = rb * rb - dot(P - uC, P - uC) + 100.; if (rq > 0. && rb < 0.) { vec3 H = normalize(P - uC + Rf * (-rb - sqrt(rq))); float land, seam; vec3 L = uInv * H; vec3 p = ballPaint(L, llUV(L), 4., land, seam); p *= mix(uGndC, uSkyC, .4) * .8 + uSunC * smoothstep(-.1, .6, dot(H, uSunV)) * .85; r = mix(r, p, smoothstep(0., 9., rq)); fr = max(fr, .30 * smoothstep(0., 9., rq)); }
  c = mix(c, r, fr);
  vec3 hv = normalize(E + uSunV); c += uSunC * (smoothstep(.988, .996, dot(n, hv)) * 1.1 + .25 * smoothstep(.95, .99, dot(n, hv))) * (1. - sh) * (.4 + .6 * calm);
  // foam: a collar round the ball, rings going out from everything afloat, and what the boat leaves behind it
  float w = tn(P.xz * 1.5 + uT * .2) * .6 + tn(P.xz * 3.7 - uT * .3) * .4, f = smoothstep(.50, .22, d - line - (w - .5) * .7); float o = d - line, k = fract(o * .30 - uT * .13); f = max(f, smoothstep(.40, .5, k) * smoothstep(.64, .52, k) * smoothstep(.40, .60, w) * exp(-o * .24) * .9);
  for (int i = 0; i < ${AFLOAT}; i++) { vec2 v = P.xz - uF[i].xy; float s = uF[i].z, l = length(v) - s; if (s > 0. && l < 6.) { f = max(f, smoothstep(.26, .06, abs(l - .08) + (w - .5) * .3) * .95); float g = fract(l * .55 - uT * .35 + float(i) * .37); f = max(f, smoothstep(.35, .5, g) * smoothstep(.65, .5, g) * smoothstep(3.4, .2, l) * step(0., l) * smoothstep(.35, .6, w) * .7); c *= 1. - .30 * smoothstep(.9, .0, l) * step(0., l); } }
  if (uBoat.w > .01) { float an = atan(P.x - uC.x, P.z - uC.z), be = mod((uBoat.x - an) * uBoat.y, 6.2831853), s = be * uBoat.z, l = d - uBoat.z; if (s < 26.) { float wd = .75 + s * .16, fade = exp(-s * .11) * uBoat.w; f = max(f, fade * (smoothstep(.5, .1, abs(abs(l) - wd)) * smoothstep(.25, .55, w + .1) + smoothstep(wd, .0, abs(l)) * smoothstep(.45, .7, w) * .9)); } }
  c = mix(c, vec3(.97, 1., .99) * (uSkyC * .55 + uSunC * .62 * (1. - sh * .7)), clamp(f, 0., 1.) * .95);
  c = mix(c, mix(uHor, uMid, .10), smoothstep(40., 260., far) * .94);
  gl_FragColor = vec4(c, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` })); sea.position.y = SEA; scene.add(sea);

if (!phone) { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'), l = g.createLinearGradient(0, 0, 0, 128); [[0, '#6cb4ee'], [.36, '#c8ecfa'], [.49, '#fff6dc'], [.51, '#3cb8bc'], [1, '#0a5a74']].forEach(a => l.addColorStop(...a)); g.fillStyle = l; g.fillRect(0, 0, 256, 128); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(52, 34, 15, 11, 0, 0, 7); g.fill(); g.globalAlpha = .7; g.fillRect(150, 16, 34, 20); const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; scene.environment = t; scene.environmentIntensity = .42; }

// ── the ball ───────────────────────────────────────────────────────────────
await breathe(0);
const globe = new THREE.Group(); scene.add(globe); const ball = buildBall(!phone); globe.add(ball);
{ const k = new Kit(1); valve(k, 25, 7); ribbon(k, WAY); const m = k.mesh(mat, false); globe.add(m); }

// ── steam, smoke, spray, fog: round soft things in one draw ────────────────
const jets = []; let puffN = 0;
// ── the stops ──────────────────────────────────────────────────────────────
for (const [i, s] of stops.entries()) {
  await breathe((i + 1) / (stops.length + 2));
  const g = s.g = new THREE.Group(), n = s.n = dir(s.lat, s.lon), a = s.lat * PI / 180, o = s.lon * PI / 180, south = s.s = V(Math.sin(a) * Math.sin(o), -Math.cos(a), Math.sin(a) * Math.cos(o)), east = s.e = V().crossVectors(n, south);
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(east, n, south)); globe.add(g); s.sel = 0; s.h = 1.2 + i * .7;
  const add = (k, cast = 1, bones) => { const m = bones ? k.rig(mat, bones) : k.mesh(mat, !!cast); if (!cast) m.receiveShadow = false; g.add(m); return m; };
  Object.assign(s, s.build(add, (x, y, z, o) => { jets.push({ s, at: V(x, y, z), spread: [0, 0, 0], ...o, from: puffN }); puffN += o.n; }, m => g.add(m)));
}
await breathe(1);
const PG = new THREE.InstancedBufferGeometry(); { const q = new THREE.PlaneGeometry(2, 2); PG.index = q.index; PG.setAttribute('position', q.attributes.position); }
const pa = new THREE.InstancedBufferAttribute(new Float32Array(puffN * 4), 4), pb = new THREE.InstancedBufferAttribute(new Float32Array(puffN * 4), 4), pc = new THREE.InstancedBufferAttribute(new Float32Array(puffN), 1); PG.setAttribute('a', pa); PG.setAttribute('b', pb); PG.setAttribute('e', pc);
const puffs = new THREE.Mesh(PG, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U,
  vertexShader: 'attribute vec4 a, b; attribute float e; varying vec2 vQ; varying vec4 vB; varying float vE, vS; void main(){ vQ = position.xy; vB = b; vE = e; vS = a.x * 3.1 + a.w * 7.; vec4 m = viewMatrix * vec4(a.xyz, 1.); m.xy += position.xy * a.w; m.z += a.w * .4; gl_Position = projectionMatrix * m; }',
  fragmentShader: `varying vec2 vQ; varying vec4 vB; varying float vE, vS; uniform vec3 uSunC, uSkyC, uGndC, uSunV; ${NOISE} void main(){ float w = tn(vQ * 2.2 + vS) * .6 + tn(vQ * 4.6 + vS) * .4, r = length(vQ) + (w - .5) * .42; float a = smoothstep(.92, .62, r); if (a < .01) discard;
    vec3 n = normalize(vec3(vQ + (w - .5) * .5, sqrt(max(.05, 1. - dot(vQ, vQ))))), s = (viewMatrix * vec4(uSunV, 0.)).xyz; float l = smoothstep(-.1, .75, dot(n, s)); vec3 c = vB.rgb * (mix(uGndC, uSkyC, n.y * .5 + .5) * 1.05 + uSunC * l * .62) + vB.rgb * vE * .35; gl_FragColor = vec4(c, a * vB.a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` })); puffs.frustumCulled = false; puffs.renderOrder = 4; scene.add(puffs);
const drops = Array.from({ length: puffN }, () => ({ p: V(), r: 0, a: 0, c: null, e: 0, z: 0 })), hash = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
for (const j of jets) j.col = new THREE.Color(j.c);

// ── you, and who else is in the pool ───────────────────────────────────────
// the map has a crew and no race: whatever `_tube` and `_rider` in view.js ask of a view has to be here, or be asked with a ?.
const crew = { phone, geo: {}, sim: { scuffle: null, water: { height: () => 0 }, tubers: CREW }, box: null, riders: [], burst() {}, vcMat: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .35 }), bubMat: new THREE.MeshBasicMaterial({ transparent: true, opacity: 0 }) };
crew.crewMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .48 });
crew.crewMat.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `float edge = 1. - max(0., dot(normal, normalize(vViewPosition))), key = smoothstep(-.3,.8,normal.y - normal.x * .38); outgoingLight += vec3(1.,.51,.19) * key * edge * edge * .47 + diffuseColor.rgb * .095;\n#include <opaque_fragment>`); };
for (const k of ['mine', 'balloon', 'homing', 'skull', 'slick', 'whirl']) crew.geo[k] = new THREE.BufferGeometry(); crew.geo = new Proxy(crew.geo, { get: (t, k) => t[k] || (t[k] = new THREE.BufferGeometry()) });
const SIZE = 1.75, LEGS = .28;
function boater(who) {
  const g = new THREE.Group(), add = o => (g.add(o), o), p = CREW[who], col = COLORS[who], tube = View.prototype._tube.call(crew, add, col), v = View.prototype._rider.call(crew, add, col, p);
  for (const k of ['rip', 'wake']) if (tube[k]) tube[k].visible = false; for (const k of ['band', 'pouch', 'arrow', 'stream', 'swoosh', 'bubble', 'stars']) v[k].visible = false; for (const k in v.held) v.held[k].visible = false;
  v.legs.position.y += .24; v.legs.position.z += .36;      // knees over the front of the tube, heels in the water
  g.scale.setScalar(SIZE); scene.add(g); crew.riders.push(v); v.g.position.y = .40; const i = crew.riders.length - 1; return { g, v, tube, i, k: 0, up: 0, tu: { id: i, seated: true, reelT: 0, tippy: 0, swingT: 0, charge: 0, move: { x: 0, y: 0 } }, f: { ...REST, look: { k: 'ahead' } } };
}
// where the second, third and fourth of you wait: [x, z up close, x, z when the whole ball is there], on a wide glass and on one held upright
const HERE = [[[12.5, .6, 16.5, 1.5], [4.4, 11.4, 6, 13.5]], [[-16.5, -3.5, -19, -3], [-6.6, 8.6, -8.6, 10]], [[17.5, -5, 20, -5], [9.6, 4, 11, 5]]]; let sure = [];
// all eight of them, in two draws like on the river
const folk = []; for (const i of CREW.keys()) { await breathe(1); folk.push(boater(i)); }
{ const all = new OneDraw(THREE, crew.crewMat).take(...folk.map(b => b.v.solid)).mesh(), rings = new OneDraw(THREE, folk[0].tube.ring.material, { receive: true }).take(...folk.map(b => b.tube.ring)).mesh(); for (const m of [all, rings]) { m.castShadow = !phone; scene.add(m); } }
// an arm is a stick on a pin: `lift` is how far up it points, `out` how far to the side. The pin never leaves the vest.
const PIN = [.40, .24, .05], DOWN = V(0, -1, 0), aim = V();
const reach = (arm, side, y0, lift, out) => { aim.set(side * Math.sin(out) * Math.cos(lift), Math.sin(lift), Math.cos(out) * Math.cos(lift)); arm.quaternion.setFromUnitVectors(DOWN, aim); arm.scale.y = 1; arm.position.set(side * PIN[0], y0 + PIN[1], PIN[2]).addScaledVector(aim, .24); };
function sit(b, t, dt, cheer, look) {
  const { v } = b, i = b.i, w = t + i * 2.3, br = Math.sin(w * 2.1) * .5 + .5; v.bean.rotation.set(-.16 + .05 * Math.cos(w * 1.7), 0, .10 * Math.sin(w * 2.1)); v.bean.scale.set(1.08, 1.13 * (1 + .012 * br), 1.07); v.legs.rotation.x = LEGS + Math.sin(w * 3) * .06;
  b.f.look = look || { k: 'ahead' }; try { v.face.cheer = cheer > .5; v.face.pose(v, b.tu, b.f, { t, dt, cam: camera.position, seen: true, view: crew }); } catch (e) { if (!b.err) { b.err = 1; console.warn('face', e.message); } }
  // up by way of the front, so half way through a cheer is a man reaching for the ball and not a scarecrow
  const c = ease(0, 1, cheer), wag = Math.sin(w * 9) * c, y0 = v.g.position.y; v.arms.forEach((a, k) => reach(a, k ? 1 : -1, y0, mix(k ? -.78 : -.22, 1.12 + .10 * wag * (k ? 1 : -1), c), mix(k ? .95 : .72, .62 + .22 * wag, c)));
  aim.set(0, -.34, 0).applyQuaternion(v.arms[0].quaternion); v.handAt.copy(v.arms[0].position).add(aim); v.cup.position.set(v.handAt.x, v.handAt.y + .12, v.handAt.z + .10); v.cup.rotation.set(.08, PI / 2 + .3 * Math.sin(w * .7), .12 * Math.sin(w * 2.1) + .15 * c);
}
// the party's leftovers
const flot = []; const float_ = (o, x, z, r, h, tilt = [0, 0, 0]) => { scene.add(o); flot.push({ o, x, z, r, h, tilt, near: z > 5, ph: x * 1.3 + z }); return o; };
const metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .28, metalness: .55, envMapIntensity: 1.6 });
function can(who, s) { const p = CREW[who], g = new THREE.Group(), w = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 3.1, 36, 1, true), new THREE.MeshStandardMaterial({ map: printLabel(p.cup, p.fizz), roughness: .26, metalness: .12, envMapIntensity: 1.5 })), k = new Kit(1); k.lathe([[.001, -1.66], [.60, -1.66], [.72, -1.74], [.80, -1.74], [1, -1.52]], 30, '#d2d6d8', K.SOFT); k.lathe([[1, 1.52], [.86, 1.68], [.88, 1.74], [.82, 1.76], [.78, 1.66], [.001, 1.66]], 30, '#e4e8ea', K.SOFT); k.egg(0, 1.67, .34, .24, .015, .30, '#2a2a33', K.SOFT, 12, 4); k.egg(0, 1.71, -.12, .16, .03, .30, '#c2c8cc', K.SOFT, 10, 4); const m = new THREE.Mesh(k.geo(), metal); g.add(w, m); w.castShadow = m.castShadow = false; g.scale.setScalar(s); return g; }
float_(can(0, 1.15), 12.6, 8.2, 1.35, -.15, [.95, .6, -.55]); float_(can(2, 1.15), -20, -11, 1.35, .3, [.45, .5, .5]); float_(can(3, 1.25), 21, -13, 1.45, .3, [.4, -.5, -.45]); if (!phone) float_(can(1, 1.0), -31, -26, 1.1, 0, [1.15, -.4, .5]);
const ring_ = (cols, s) => { const k = new Kit(1); k.ring(1.0, .42, cols, 5, 12); k.ring(1.42, .025, ['#2a2029'], 40, 5); const m = k.mesh(mat, false); m.scale.setScalar(s); return m; };
float_(ring_(['#35b6ff', '#fff8dc', '#35b6ff', '#fff8dc', '#35b6ff', '#fff8dc', '#35b6ff', '#fff8dc'], 1.2), 15.8, -11, 1.7, .12, [.16, 0, .06]); float_(ring_(['#ffd23f', '#ff5fa2', '#ffd23f', '#ff5fa2', '#ffd23f', '#ff5fa2'], 1.1), -15.6, -15, 1.55, .12, [.18, 1, .05]); if (!phone) float_(ring_(['#5fe08a', '#fff8dc', '#5fe08a', '#fff8dc', '#5fe08a', '#fff8dc'], 1.2), 3.5, -16, 1.7, .12, [0, 0, 0]);

// ── where everything is ────────────────────────────────────────────────────
const state = { i: 3, t: 1, t0: 0, dir: 1, wide: 0, wideTo: 0, seat: 'where', crew: 0, sx: 0, sy: 0, spin: 0, dive: 0, diving: false, clock: 0, a: 0, a0: 0, a1: 0, trip: 0, intro: 0 }, base = new THREE.Quaternion(), was = paint(TOUR), lit = paint(TOUR), LONG = 2.3, HOME = -1.30, _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _a = V(), _b = V(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qg = new THREE.Quaternion();
const pose = (s, tilt, out) => { const N = _a.set(0, Math.cos(tilt), Math.sin(tilt)), Z = _b.set(0, -Math.sin(tilt), Math.cos(tilt)); const A = _m.makeBasis(V(1, 0, 0), N, Z), B = new THREE.Matrix4().makeBasis(s.e, s.n, s.s).transpose(); return out.setFromRotationMatrix(A.multiply(B)); };
// the map: the ball seen from over the north of it, which is the one side that has every stop on it at once
const NEAR = .70, FLOAT = 3.6, map = new THREE.Quaternion(), mq = new THREE.Quaternion(); { const a = 62 * PI / 180, o = -14 * PI / 180, n = dir(62, -14), s = V(Math.sin(a) * Math.sin(o), -Math.cos(a), Math.sin(a) * Math.cos(o)); pose({ n, s, e: V().crossVectors(n, s) }, 1.17, map); }
// how far along a trip is. A held button (run) starts each one already rolling, or the ball would stand still under the names going by
const part = f => { const a = f(state.t0); return (f(state.t) - a) / (1 - a); };
const up3 = V(), to3 = V(), Nw = V(), Uw = V(), Zw = V(), Xw = V(), gi = new THREE.Quaternion();
function go(i, o = {}) {
  if (!o.keep) state.intro = 0; const n = stops.length; i = (i % n + n) % n; if ('wide' in o) world(o.wide);
  if (i !== state.i) { state.dir = o.dir || ((i - state.i + n) % n <= n / 2 ? 1 : -1); state.i = i; state.t = state.t0 = o.run ? .3 : 0; stops[i].h = 0;      // a trip starts from wherever everything is, so a second press half way round is not a jump
    qg.copy(base); blend(lit, lit, 0, was); state.a0 = state.a; state.a1 = (state.dir > 0 ? Math.ceil((state.a + PI) / TAU) : Math.floor((state.a - PI) / TAU)) * TAU; }
  if (o.snap) settle();
  if (o.snap || still) { state.t = 1; state.trip = 0; state.a = 0; state.wide = state.wideTo; for (const s of stops) { s.up = s === stops[i] ? 1 : 0; s.shy = s.low = null; } } return i;
}
// ── which menu it is behind ────────────────────────────────────────────────
// where the middle of the ball is on the glass (-1 to 1, right and up), for a wide one and for one held upright
const SEATS = { title: [[0, -.25], [0, -.16]], game: [[.34, 0], [0, .30]], who: [[0, 0], [0, .07]], where: [[-.08, .035], [0, 0]] };
const upright = () => camera.aspect < 1.05;
/** name: title | game | who | where. The riders in `cast` (their numbers in CREW, player one first) are the ones who are in */
function seat(name, o = {}) { state.seat = name; if (o.cast) cast = o.cast.slice(); if (o.sure) sure = o.sure.slice(); if (o.snap || still) settle(); }
function settle() { const [sx, sy] = SEATS[state.seat][+upright()]; Object.assign(state, { crew: +(state.seat === 'who'), sx, sy }); }
/** into the place it is at: the last thing you see of the ball */
function dive() { state.diving = true; }
// the eight in a row, or in two of four on a narrow glass: [x, z] on the water, and how far away you have to be to see them all
const row = () => upright() ? { n: 4, gap: 3.5, back: 9, z: 28.6, wide: 14.8 } : { n: 8, gap: 3.35, back: 0, z: 25, wide: 30.4 };
const berth = i => { const r = row(), c = i % r.n - (r.n - 1) / 2; return [c * r.gap, r.z - Math.floor(i / r.n) * r.back + (r.n > 4 ? .085 * c * c : .3 * c * c)]; };
function tick(dt) {
  state.clock += dt; const t = state.clock, s = stops[state.i]; U.uT.value = t; state.t = Math.min(1, state.t + dt / (still ? .6 : LONG)); state.wide += clamp(state.wideTo - state.wide, -dt / 1.3, dt / 1.3);
  if (state.intro > 0 && (state.intro -= dt) <= 0) world(0);
  const k = part(t => ease(0, 1, ease(.02, .92, t))), wd = ease(0, 1, state.wide);
  const near = (a, b, r) => a + (b - a) * (1 - Math.exp(-dt * r)); state.crew = clamp(state.crew + clamp((state.seat === 'who') - state.crew, -dt / 1.05, dt / 1.05), 0, 1); const cw = ease(0, 1, state.crew);
  { const [sx, sy] = SEATS[state.seat][+upright()]; state.sx = near(state.sx, sx, 3.4); state.sy = near(state.sy, sy, 3.4); if (state.diving) state.dive = Math.min(1, state.dive + dt / .8); const round = (state.seat === 'title' || state.seat === 'who' || state.seat === 'game' && state.wideTo === 1) && !still; state.pace = near(state.pace || 0, round ? .15 : 0, 2); state.spin = round ? state.spin + dt * state.pace : near(state.spin, Math.round(state.spin / TAU) * TAU, 2.6); }
  blend(was, LIGHTS[state.i], k, lit); blend(lit, DAY, wd * .88, now);
  // the ball. On the map it only leans a little toward the stop you are on, so all of them stay in sight
  const bob = still ? 0 : 1; pose(s, NEAR, qb); base.slerpQuaternions(qg, qb, k); mq.copy(map).premultiply(_q.setFromAxisAngle(up3.set(0, 1, 0), state.spin)); if (state.intro > 0) mq.premultiply(_q.setFromAxisAngle(up3.set(0, 1, 0), -.42 * ease(0, 1.9, state.intro))); const off = mq.angleTo(base); globe.quaternion.slerpQuaternions(base, mq, wd * (1 - Math.min(.2, .075 / Math.max(.01, off))));
  _q.setFromEuler(new THREE.Euler(.018 * Math.sin(t * .8) * bob, .03 * Math.sin(t * .5) * bob, .022 * Math.sin(t * .67) * bob)); globe.quaternion.premultiply(_q); globe.position.set(0, mix(mix(-4.2, FLOAT, wd), upright() ? 1.6 : -.4, cw) + .13 * Math.sin(t * 1.1) * bob, 0); globe.updateMatrixWorld();
  // the lens: near for a place, back for the world, and back a little on every trip
  state.trip += ((state.t < .62 ? 1 : 0) - state.trip) * (1 - Math.exp(-dt * 3.2)); const tall = clamp((1.05 - camera.aspect) / .6, 0, 1), away = state.trip * .5 * (1 - wd);
  const eye = V(mix(.8, 0, wd), mix(mix(5.4, 7.6, away), 14, wd), mix(mix(34.5, 36, away), 49, wd)).lerp(V(mix(.8, 0, wd), mix(mix(8.6, 11, away), 22, wd), mix(mix(50, 58, away), 95, wd)), tall), at = V(-wd * mix(1.0, .5, tall), mix(mix(mix(1.5, .6, away), 3, wd), mix(mix(-1.0, -1.2, away), .6, wd), tall), 0); eye.x += .5 * Math.sin(t * .21) * bob - wd * mix(1.0, .5, tall); eye.y += .25 * Math.sin(t * .27) * bob; 
  if (cw > 0) { const r = row(), far = r.wide / 2 / (Math.tan(camera.fov * PI / 360) * camera.aspect), two = r.n < 8; eye.lerp(Uw.set(0, SEA + (two ? 14.5 + .07 * far : 4.6 + .05 * far), r.z + far), cw); at.lerp(Uw.set(0, SEA + (two ? 3.2 : 2.9), r.z - 4), cw); }
  if (state.dive > 0) { const d = state.dive ** 2.2; to3.setFromMatrixPosition(s.g.matrixWorld).addScaledVector(up3.set(0, 1, 0), 1.2); at.lerp(to3, ease(0, .7, state.dive)); eye.lerp(Uw.copy(to3).lerp(eye, .16), d); }
  camera.position.copy(eye); camera.lookAt(at); camera.updateMatrixWorld(); camera.updateProjectionMatrix(); { const m = camera.projectionMatrix, free_ = 1 - ease(0, .6, state.dive); m.elements[8] = -state.sx * free_; m.elements[9] = -state.sy * free_; camera.projectionMatrixInverse.copy(m).invert(); } U.uNear.value = mix(eye.distanceTo(at), camera.position.distanceTo(globe.position) + 2, cw) - 7;
  U.uFlash.value = 0; up3.setFromMatrixColumn(camera.matrixWorld, 1); gi.copy(globe.quaternion).invert();
  for (const q of stops) { q.up = clamp((q.up || 0) + (q === s ? state.t > .45 ? dt / 1.1 : 0 : -dt / .85), 0, 1); const on = q.sel = ease(0, 1, q.up), shy = q === s ? 0 : ease(1.25, .55, q.n.angleTo(s.n)); q.shy = q.shy == null ? shy : q.shy + (shy - q.shy) * (1 - Math.exp(-dt * 2.6)); const close = q.shy; q.h += dt;      // its clock never stops, it only starts again when you arrive
    const pop = q === s ? 1 + .10 * Math.sin(ease(.4, 1, q.up) * PI) : 1; let sc = q.k * mix(mix(mix(.86, 1.02, wd), .66, close * (1 - wd)), mix(1.66 * (q.fit || 1), 1.16 * mix(1, q.fit || 1, .6), wd) / Math.max(.8, q.k) * Math.max(.8, q.k), on) * (q.k < 1 ? mix(1, 1.18, on) : 1) * pop;
    // every place turns its open side to you, and on the map it also stands up, the way a picture book does
    Nw.copy(q.n).applyQuaternion(globe.quaternion); const far = Math.acos(clamp(Nw.dot(up3), -1, 1)), lean = Math.min(1.56, .78 * far) * mix((1 - on) * .92, 1, wd), high = mix(.02 + (q.out || 0) * wd, mix(1.05, .30 + (q.out || 0), wd), on) + Math.max(0, Math.sin(lean) * 2.5 * sc - .35);
    Uw.copy(Nw).applyAxisAngle(Xw.crossVectors(Nw, up3).normalize(), lean); q.g.position.copy(q.n).multiplyScalar(R + high); to3.copy(Nw).multiplyScalar(R + high).add(globe.position); q.dry = ease(.6, 2.3, to3.y - SEA); _b.copy(to3).project(camera); { const low = q === s ? 1 : mix(ease(-.55, -.42, _b.y), 1, wd); q.low = q.low == null ? low : q.low + (low - q.low) * (1 - Math.exp(-dt * 5)); q.dry *= q.low; } sc *= q.dry;       // and lets its air out before it goes under, or behind the writing
    Zw.copy(camera.position).sub(to3).normalize().addScaledVector(up3, -.6); Zw.addScaledVector(Uw, -Zw.dot(Uw)).normalize(); Xw.crossVectors(Uw, Zw); q.g.quaternion.setFromRotationMatrix(_m.makeBasis(Xw, Uw, Zw)).premultiply(gi); q.g.scale.setScalar(Math.max(.001, sc)); q.g.updateMatrixWorld();
    q.g.visible = q.dry > .02 && (Nw.z > -.62 || Nw.y > .45); if (q.g.visible) q.tick(q.h, on, wd); if (q.flash) U.uFlash.value = still ? 0 : q.flash * (1 - wd * .6); }
  // light
  const L = now; sun.color.copy(L.sun); sun.intensity = L.si * (1 + (U.uFlash.value || 0) * .5); sun.target.position.set(0, 2 + 1.6 * wd, 2); sun.position.copy(L.dir).multiplyScalar(40).add(sun.target.position); hemi.color.copy(L.h1); hemi.groundColor.copy(L.h2); hemi.intensity = L.hi * 1.25;
  const set = (u, c, m = 1) => u.value.set(c.r * m, c.g * m, c.b * m); set(U.uSunC, L.sun, L.si / PI); set(U.uSkyC, L.h1, .62 * L.hi); set(U.uGndC, L.h2, .50 * L.hi); set(U.uHazeC, L.haze, .9); U.uSunV.value.copy(L.dir); set(S.uZen, L.sky[0]); set(S.uMid, L.sky[1]); set(S.uHor, L.sky[2]); set(S.uCloud, L.cloud); S.uPuff.value = L.puff; { const e = mix(.105, .062, tall), z = -mix(.290, .088, tall); S.uPlate.value = mix(.062, .043, tall); S.uDisc.value.set(z, e, -1, 0).normalize(); S.uDisc.value.w = clamp(L.disc, 0, 1) * (1 - ease(.1, .8, wd)); } set(S.uW1, L.w1); set(S.uW2, L.w2); S.uC.value.copy(globe.position); S.uInv.value.setFromMatrix4(_m.makeRotationFromQuaternion(_q.copy(globe.quaternion).invert())); renderer.toneMappingExposure = 1.06 * L.exp;
  // you: once round the ball, the way you asked for. Whoever else is in sits about in the pool, and all eight come in a row to be chosen from
  const run = part(t => ease(.0, .96, t)), v = state.t < 1 ? 30 * state.t ** 2 * (1 - state.t) ** 2 / 1.875 : 0, rad = mix(12.4, mix(16, 13, tall), wd) + 1.2 * Math.sin(run * PI), A = mix(mix(HOME, -.20, tall), mix(-1.10, -.42, tall), wd) + (state.a = state.t < 1 ? mix(state.a0, state.a1, run) : 0) + .03 * Math.sin(t * .4), going = clamp(v, 0, 1);
  state.moving = state.t < .74; S.uBoat.value.set(A, state.dir, rad, clamp(v * .9, 0, 1) * (1 - cw));
  const there = _b.copy(s.n).applyQuaternion(globe.quaternion).multiplyScalar(R + 2).add(globe.position), seen = (s.h % 7) < 4.2, turn = (b, to, r) => b.yaw = b.yaw === undefined ? to : b.yaw + Math.atan2(Math.sin(to - b.yaw), Math.cos(to - b.yaw)) * (1 - Math.exp(-dt * r));
  for (const b of folk) {
    const n = cast.indexOf(b.i), size = n < 0 ? cw : n && phone && !(cw > 0) && tall > .5 && n > 1 ? 0 : 1; b.g.visible = size > .02; const up = b.up = clamp(b.up + (n >= 0 ? dt : -dt) / .32, 0, 1); if (!b.g.visible) continue;
    let x, z, yaw, hop = .10 * Math.sin(t * 2.2 + b.i * 1.9), lift = 0, rate = 5;
    if (n > 0) { const q = tall > .5 ? HERE[n - 1][1] : HERE[n - 1][0]; x = mix(q[0], q[2], wd) + .2 * Math.sin(t * .3 + n); z = mix(q[1], q[3], wd) + .3 * Math.sin(t * .23 + n); yaw = -Math.sign(x) * .75 + .1 * Math.sin(t * .6); }
    else { x = Math.sin(A) * rad; z = Math.cos(A) * rad; hop += .22 * v * Math.abs(Math.sin(t * 9)); const rowing = Math.abs(v) > .02 && state.t < .9; yaw = rowing ? A + state.dir * PI / 2 : .30; rate = 7; }
    if (cw > 0) { const [bx, bz] = berth(b.i), fwd = ease(0, 1, up); x = mix(x, bx, cw); z = mix(z, bz + 1.1 * fwd, cw); yaw = cw > .5 ? -bx * .018 : yaw; lift = cw * .9 * Math.sin(up * PI) * (n >= 0 ? 1 : 0); }
    const mine = n === 0 ? 1 - cw : 0; b.g.position.set(x, SEA + .30 + hop + lift, z); b.g.scale.setScalar(SIZE * size * (1 + .15 * cw * ease(0, 1, up)));
    b.g.rotation.set(.06 * Math.sin(t * 1.9 + b.i) - .16 * going * mine, turn(b, yaw, rate), .07 * Math.sin(t * 1.5 + b.i * 2) - state.dir * .22 * going * mine, 'YXZ');
    const glad = cw > .5 ? n < 0 ? ease(.75, .98, Math.sin(t * .7 + b.i * 2.1)) * .6 : sure[n] ? 1 : .55 + .2 * Math.sin(t * 3) : n === 0 ? Math.max(ease(.5, 1, v), ease(.9, 1, state.t) * ease(3.4, 2.6, s.h)) : ease(.55, .9, Math.sin(t * .5 + n));
    b.glad = (b.glad || 0) + (glad - (b.glad || 0)) * (1 - Math.exp(-dt * 9)); sit(b, t + b.i * 3, dt, b.glad, n >= 0 && cw > .5 || n === 0 && state.t > .9 && !seen ? { k: 'lens' } : n === 0 && state.t >= 1 ? { k: 'point', x: there.x, y: there.y, z: there.z } : null);
  }
  flot.forEach(f => { f.o.position.set(f.x + .3 * Math.sin(t * .3 + f.ph), SEA + f.h + .13 * Math.sin(t * 1.4 + f.ph), f.z + .3 * Math.cos(t * .27 + f.ph)); f.o.rotation.set(f.tilt[0] + .08 * Math.sin(t * 1.2 + f.ph), f.tilt[1] + .12 * Math.sin(t * .22 + f.ph), f.tilt[2] + .09 * Math.cos(t * 1.05 + f.ph)); if (f.near) f.o.visible = cw < .3; });
  { const F = S.uF.value, wet = [...folk.filter(b => b.g.visible && b.g.scale.x > .6).map(b => [b.g.position, b.g.scale.x]), ...flot.filter(f => f.o.visible).map(f => [f.o.position, f.r])]; F.forEach((f, i) => wet[i] ? f.set(wet[i][0].x, wet[i][0].z, wet[i][1]) : f.set(0, 0, 0)); }
  // what drifts
  let live = 0; for (const j of jets) { if (!j.s.g.visible) continue; const M = j.s.g.matrixWorld, sc = j.s.g.scale.x; for (let n = 0; n < j.n; n++) { const id = j.from + n, u = j.T ? ((j.s.h - j.t0 - n / j.n * j.dur) % j.T + j.T) % j.T / j.life : ((j.s.h + 40) / j.life + n / j.n + hash(id) * .05) % 1; if (u >= 1) continue; const cyc = j.T ? 0 : Math.floor((j.s.h + 40) / j.life + n / j.n + hash(id) * .05), h1 = hash(id * 3.1 + cyc * 1.7) - .5, h2 = hash(id * 5.3 + cyc * 2.3) - .5, h3 = hash(id * 7.7 + cyc * 3.1) - .5, T = u * j.life, d = drops[live++], wob = Math.sin(T * 1.6 + id) * .06 * T;
    d.p.set(j.at.x + h1 * 2 * j.spread[0] + j.v[0] * T + wob, j.at.y + h2 * 2 * j.spread[1] + j.v[1] * T * (1 - u * .25), j.at.z + h3 * 2 * j.spread[2] + j.v[2] * T).applyMatrix4(M); d.r = mix(j.r[0], j.r[1], Math.sqrt(u)) * sc * (.85 + .3 * hash(id * 9.1)); d.a = j.a * (j.fade ? ease(0, .2, u) * ease(1, .75, u) : ease(0, .06, u) * ease(1, .45, u)); d.c = j.col; d.e = j.e || 0; d.z = d.p.distanceToSquared(camera.position); } }
  const list = drops.slice(0, live).filter(d => d.a > .01).sort((a, b) => b.z - a.z); list.forEach((d, i) => { pa.setXYZW(i, d.p.x, d.p.y, d.p.z, d.r); pb.setXYZW(i, d.c.r, d.c.g, d.c.b, d.a); pc.setX(i, d.e); }); PG.instanceCount = list.length; pa.needsUpdate = pb.needsUpdate = pc.needsUpdate = true;
  plates(s, wd);
}


// ── where the numbers go ───────────────────────────────────────────────────
// a number at the foot of every place, and its name too when you are looking at the whole ball. The page draws them
const heads = folk.map(() => ({ x: 0, y: 0, w: 0, on: false })), spots = stops.map(() => ({ x: 0, y: 0, on: false, k: 1 })), P3 = V(), D3 = V();
function plates(s, wd) {
  const w = W, h = H, C = P3.set(0, 1.3, 0).applyMatrix4(s.g.matrixWorld).project(camera), cx = (C.x * .5 + .5) * w, cy = (.5 - C.y * .5) * h, cr = 3.7 * s.g.scale.x * h / (2 * Math.tan(camera.fov * PI / 360) * camera.position.length()), size_ = phone ? clamp(Math.min(w / 412, h / 520), .75, 1.3) : clamp(h / 960, .75, 2.4);
  Object.assign(state, { cx, cy, cr });
  // over the hat of each of the eight, and how wide they are on the glass
  folk.forEach((b, i) => { const p = P3.set(0, 2.05, 0).applyMatrix4(b.g.matrixWorld), z = p.distanceTo(camera.position); p.project(camera); Object.assign(heads[i], { x: (p.x * .5 + .5) * w, y: (.5 - p.y * .5) * h, w: 3.1 * h / (2 * Math.tan(camera.fov * PI / 360) * z), on: state.crew > .9 && state.seat === 'who' }); });
  const scr = stops.map(q => { const c = V(0, 1.1, 0).applyMatrix4(q.g.matrixWorld), z = c.distanceTo(camera.position); c.project(camera); return { q, x: (c.x * .5 + .5) * w, y: (.5 - c.y * .5) * h, z, r: 2.9 * q.g.scale.x * h / (2 * Math.tan(camera.fov * PI / 360) * z) }; }), behind = (q, x, y, L) => wd < .5 && scr.some(o => o.q !== q && o.q.g.visible && o.q.dry > .3 && o.z < L && Math.hypot(x - o.x, y - o.y) < o.r);      // a number never sits on somebody else's place
  stops.forEach((q, i) => { const p = P3.set(0, -.15, 3.05).applyMatrix4(q.g.matrixWorld), d = D3.copy(p).sub(camera.position), L = d.length(); d.divideScalar(L); const m = to3.copy(globe.position).sub(camera.position), b = m.dot(d), hid = b < L && m.lengthSq() - b * b < 96; p.project(camera);
    const x = (p.x * .5 + .5) * w, y = (.5 - p.y * .5) * h, on = !behind(q, x, y, L) && q.g.visible && q.dry > .6 && !hid && (wd > .5 || state.crew < .02 && state.wideTo === 0 && wd < .2 && state.t > .75 && q !== s && Math.hypot(x - cx, y - cy) > cr && y < h * (camera.aspect < 1 ? .64 : .74) && x > 24 && x < w - 24); Object.assign(spots[i], { x, y, on, k: size_ }); });
}

// ── the picture ────────────────────────────────────────────────────────────
const world = on => { state.intro = 0; state.wideTo = on ? 1 : 0; if (still) state.wide = state.wideTo; };
const least = phone ? .9 : .7; let ratio = Math.min(devicePixelRatio || 1, 1.5), slow = 0;
function size() { W = view.host.clientWidth || innerWidth; H = view.host.clientHeight || innerHeight; renderer.setPixelRatio(ratio); renderer.setSize(W, H); camera.aspect = W / H; camera.updateProjectionMatrix(); pass?.resize(); }
size();
/** ms: how long the last picture took. A machine that cannot keep up gets fewer pixels, not fewer pictures */
function render(ms = 0) {
  if (W !== (view.host.clientWidth || innerWidth) || H !== (view.host.clientHeight || innerHeight)) size();
  slow = ms > 24 ? slow + 1 : Math.max(0, slow - 1); if (slow > 45 && ratio > least) { ratio = Math.max(least, ratio * .82); slow = 0; size(); }
  if (pass?.on) { const P = pass.U; P.uDay.value = P.uFade.value = P.uRays.value = 1; P.uVig.value = .7; P.uHeat.value = P.uBars.value = P.uDanger.value = P.uPunch.value = P.uWet.value = 0; pass.render(scene, camera, 1 / 60, now.dir); }
  else { renderer.setRenderTarget(null); renderer.render(scene, camera); }
}
function info() { const r = renderer.info, a = r.autoReset; r.autoReset = false; r.reset(); render(); const o = { calls: r.render.calls, triangles: r.render.triangles }; r.autoReset = a; return o; }
return { stops, spots, heads, state, go, world, seat, dive, tick, render, info, dispose, get ratio() { return ratio; }, get rows() { return upright() ? 2 : 1; } };
} catch (e) { dispose(); throw e; }
}
