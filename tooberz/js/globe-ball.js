// THE BALL — a beach ball with the world on it. Land is drawn once as outlines (longitude,
// latitude), blurred into a height, and the shader blows it up into vinyl patches.
import * as THREE from '../vendor/three.module.min.js';
import { U, NOISE, Kit, K, PI, TAU, clamp, mix, ease } from './globe-kit.js?v=26';

export const R = 10;                                   // the ball
export const dir = (lat, lon, out = new THREE.Vector3()) => { const a = lat * PI / 180, o = lon * PI / 180; return out.set(Math.cos(a) * Math.sin(o), Math.sin(a), Math.cos(a) * Math.cos(o)); };

// outlines by eye: a beach ball's idea of a coast
const LAND = [
  ['#ffc21f', [-168,66],[-156,71],[-141,70],[-128,70],[-115,68],[-108,68],[-95,70],[-85,69],[-82,67],[-87,64],[-94,60],[-93,57],[-85,55],[-82,52],[-79,52],[-79,56],[-77,60],[-73,62],[-68,58],[-64,60],[-60,55],[-56,52],[-60,50],[-66,50],[-64,47],[-61,46],[-66,44],[-70,43],[-71,41],[-74,40],[-76,36],[-81,32],[-80,26],[-82,25],[-83,29],[-89,30],[-94,29],[-97,26],[-97,21],[-94,18],[-91,19],[-87,21],[-88,16],[-84,15],[-83,10],[-79,9],[-82,8],[-86,11],[-93,15],[-100,17],[-106,21],[-109,25],[-113,31],[-114,31],[-110,24],[-112,26],[-117,33],[-121,35],[-124,40],[-124,47],[-130,54],[-138,59],[-147,61],[-152,59],[-160,56],[-157,59],[-165,61],[-165,64]],
  ['#fff3dc', [-73,78],[-60,82],[-35,83],[-20,80],[-20,74],[-24,70],[-32,68],[-42,61],[-46,60],[-52,63],[-54,69],[-60,75]],
  ['#fff3dc', [-24,65.5],[-16,67],[-13,65],[-19,63],[-24,64]],
  ['#ffc21f', [-82,73],[-68,70],[-61,66],[-66,62],[-74,65],[-89,70]], ['#ffc21f', [-118,73],[-101,73],[-102,69],[-117,70]], ['#fff3dc', [-90,82],[-62,82],[-76,77],[-90,77]],
  ['#ffc21f', [-85,22.5],[-75,20.6],[-74,19.6],[-84,21]],
  ['#62c94b', [-78,8],[-72,12],[-63,11],[-55,6],[-50,1],[-44,-2],[-35,-6],[-38,-13],[-40,-21],[-48,-27],[-53,-33],[-58,-38],[-65,-42],[-66,-48],[-69,-54],[-74,-52],[-75,-45],[-73,-38],[-71,-30],[-70,-19],[-76,-14],[-81,-6],[-80,0],[-78,3]],
  ['#ff8a2e', [-6,35.4],[3,37],[10,37],[11,33],[20,32],[25,32],[32,31],[34.5,27],[38,20],[43,12],[51,12],[47,4],[40,-4],[40,-14],[35,-20],[33,-27],[27,-34],[19,-35],[15,-27],[12,-17],[13,-8],[9,-1],[9,4],[3,6],[-8,4],[-14,9],[-17.5,15],[-16,21],[-10,29]],
  ['#ff8a2e', [49.5,-12],[50.5,-16],[47,-26],[43.5,-23],[44,-17]],
  ['#ff6f8f', [-9.5,37],[-9.5,43.5],[-2,43.5],[-1,46],[-5,48],[2,51],[7,53.5],[8,57],[11,56],[11,54],[14,54],[21,55],[24,59],[30,60],[22,60.5],[22,64],[25,65.5],[18,62],[17,58],[13,55.5],[11,59],[5,58.5],[5,62],[14,68],[25,71.5],[40,67],[33,66],[44,66],[46,68],[55,68.5],[68,69],[73,73],[80,73.5],[104,78],[113,74],[130,71],[140,72.5],[160,70],[180,69],[191,66],[180,63],[170,60],[163,56],[157,51],[156,58],[162,61],[150,59],[142,59],[136,55],[141,52],[136,44],[130,42],[129.5,35],[126,35],[125,39],[121,40],[118,38],[122.5,37],[120,33],[122,30],[117,24],[109,21],[106,19],[109.5,13],[105,8.5],[100,13],[104,2],[101,3],[98,9],[97,17],[91,22],[87,21],[80,15],[80,11],[77.5,7.5],[73,17],[72,21],[67,24],[57,26],[52,28],[49,30],[51,25],[56,25],[59.5,22],[55,17],[44,12.5],[39,21],[35.5,28],[35,33],[36,37],[28,36.5],[26.5,40],[33,42],[41,41.5],[38,45],[31,46],[28,42],[24,40.5],[23,36.5],[20,40],[14,45],[13,44],[18.5,40],[16,37.5],[12,42],[9,44],[3,42.5],[0,40],[-2,36.8],[-5,36.2]],
  ['#ff6f8f', [-5.5,50],[1.5,51],[0,53.5],[-2,56],[-3,59],[-6.5,57],[-3.5,54],[-5.5,52]], ['#ff6f8f', [-10.5,51.5],[-6,52],[-5.5,55],[-9.5,55]],
  ['#ff6f8f', [129.5,31],[136,33.5],[141.5,36],[142.5,40],[146,44],[141,46],[139.5,40],[135,36],[130,34.5]],
  ['#8f6bff', [95,6],[104.5,-1.5],[106.5,-6],[101,-2.5]], ['#8f6bff', [108.5,1.5],[117,7.5],[119,1],[116,-4.5],[110,-3.5]], ['#8f6bff', [105,-5.6],[115,-7.4],[115,-9.4],[106,-8]], ['#8f6bff', [130,-.4],[141,-2.4],[151,-10],[143,-9.6],[138,-8.6],[132,-4.4]], ['#8f6bff', [119.5,19],[122.5,18.5],[127,7],[121.5,8]],
  ['#8f6bff', [113.5,-22],[122,-17.6],[129,-14.6],[132,-11],[136.5,-12],[136,-15],[140,-17.5],[142.5,-10.5],[146,-19],[153.5,-26],[150,-37.5],[144,-39],[138,-34.5],[131,-31.5],[124,-33.5],[114.5,-35]],
  ['#8f6bff', [172.5,-34],[178.5,-38],[174.5,-42],[168.5,-47],[166.5,-46],[171.5,-41.5],[173.5,-39.5]],
  ['#fff3dc', ...Array.from({ length: 37 }, (_, i) => [-180 + i * 10, -70 - 3 * Math.sin(i * 1.7) - 2 * Math.sin(i * .9)]), [180, -90], [-180, -90]],
];

// ── the map, as numbers ────────────────────────────────────────────────────
const W = 1024, H = 512;
let field = null;
function world(big) {
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const path = (g, w, h, P) => { for (const off of [-360, 0, 360]) { g.beginPath(); P.forEach(([lo, la], i) => { const x = (lo + off + 180) / 360 * w, y = (90 - la) / 180 * h; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); g.fill(); if (g.lineWidth > 1) g.stroke(); } };
  const m = cv(W, H), g = m.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; for (const [, ...P] of LAND) path(g, W, H, P);
  const px = g.getImageData(0, 0, W, H).data, src = new Float32Array(W * H); for (let i = 0; i < src.length; i++) src[i] = px[i * 4] / 255;
  // a blur that is the same width everywhere on the ball, so wider in the picture near the poles
  const blur = (a, deg) => { let b = a; for (let pass = 0; pass < 3; pass++) {
    const c = new Float32Array(W * H), rv = Math.max(1, Math.round(deg / 360 * W));
    for (let y = 0; y < H; y++) { const la = (y + .5) / H * PI, r = Math.min(W / 2 - 1, Math.max(1, Math.round(deg / 360 * W / Math.max(.02, Math.sin(la))))), o = y * W; let s = 0; for (let x = -r; x <= r; x++) s += b[o + (x + W) % W]; for (let x = 0; x < W; x++) { c[o + x] = s / (2 * r + 1); s += b[o + (x + r + 1) % W] - b[o + (x - r + W) % W]; } }
    const d = new Float32Array(W * H); for (let x = 0; x < W; x++) { let s = 0; const at = y => c[clamp(y, 0, H - 1) * W + x]; for (let y = -rv; y <= rv; y++) s += at(y); for (let y = 0; y < H; y++) { d[y * W + x] = s / (2 * rv + 1); s += at(y + rv + 1) - at(y - rv); } } b = d; } return b; };
  const edge = blur(src, .85), puff = blur(src, 3.4), data = new Float32Array(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const s = y * W + x, d = ((H - 1 - y) * W + x) * 4; data[d] = edge[s]; data[d + 1] = puff[s]; data[d + 3] = 1; }
  field = data;
  const half = new Uint16Array(data.length); for (let i = 0; i < half.length; i++) half[i] = THREE.DataUtils.toHalfFloat(data[i]);
  const tex = new THREE.DataTexture(half, W, H, THREE.RGBAFormat, THREE.HalfFloatType); tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.wrapS = THREE.RepeatWrapping; tex.needsUpdate = true;
  // the colours: each country of vinyl laid wide, so its edge is the height's and not the paint's
  const cw = big ? 4096 : 2048, c = cv(cw, cw / 2), q = c.getContext('2d'); q.lineJoin = 'round'; q.lineWidth = cw / 90; q.clearRect(0, 0, cw, cw / 2); for (const [col, ...P] of LAND) { q.fillStyle = q.strokeStyle = col; path(q, cw, cw / 2, P); }
  // and what the factory printed on it
  const print = (s, lat, lon, h, a, tilt = 0) => { q.save(); q.translate((lon + 180) / 360 * cw, (90 - lat) / 180 * cw / 2); q.rotate(tilt); q.scale(1 / Math.cos(lat * PI / 180), 1); const p = h / 360 * cw; q.font = `900 ${p}px ui-rounded, 'Arial Rounded MT Bold', 'Arial Black', system-ui, sans-serif`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = a; q.fillText(s, 0, 0); q.restore(); };
  print('FIZZY GRANDE', 21.5, 26, 1.7, '#b4521a'); print('POOL TOYS', 19.6, 26, 1.15, '#b4521a');      // the maker's mark, by the valve
  const ct = new THREE.CanvasTexture(c); ct.colorSpace = THREE.SRGBColorSpace; ct.wrapS = THREE.RepeatWrapping; ct.anisotropy = 8; ct.generateMipmaps = true;
  return { tex, ct };
}
const sample = (d, ch) => { const u = (Math.atan2(d.x, d.z) / TAU + .5) * W - .5, v = (Math.asin(clamp(d.y, -1, 1)) / PI + .5) * H - .5, x = Math.floor(u), y = clamp(Math.floor(v), 0, H - 2), a = u - x, b = v - y, g = (i, j) => field[((j) * W + ((i % W) + W) % W) * 4 + ch]; return mix(mix(g(x, y), g(x + 1, y), a), mix(g(x, y + 1), g(x + 1, y + 1), a), b); };
/** how far the vinyl stands out from the ball at this direction */
export const swell = d => { const e = sample(d, 0), p = sample(d, 1); return ease(.34, .62, e) * (.12 + .26 * ease(.25, .95, p)); };

/** the numbers under the map are a few megabytes: gone when the ball is */
export const letGo = () => { field = null; G.uLand.value = G.uPrint.value = null; };

const G = { uLand: { value: null }, uPrint: { value: null } };
const MAP = `
uniform sampler2D uLand, uPrint;
vec2 llUV(vec3 d){ return vec2(atan(d.x, d.z) / 6.2831853 + .5, asin(clamp(d.y, -1., 1.)) / 3.1415927 + .5); }
float swell(vec2 uv){ vec2 l = texture2D(uLand, uv).rg; return smoothstep(.34, .62, l.x) * (.12 + .26 * smoothstep(.25, .95, l.y)); }
// the bare ball: eight panels in two teals, a cap at each end
vec3 gores(vec3 d, out float seam){ float a = atan(d.x, d.z) / 6.2831853 * 8. + .28, f = fract(a), w = max(.02, length(d.xz)); float even = step(.5, fract(floor(a) * .5));
  seam = min(f, 1. - f) * w * 7.85; vec3 c = mix(vec3(.010,.33,.38), vec3(.030,.52,.50), even); float cap = abs(d.y); seam = min(seam, abs(cap - .972) * 40.); return mix(c, vec3(.96,.93,.84), smoothstep(.971, .973, cap)); }
vec3 ballPaint(vec3 d, vec2 uv, float bias, out float land, out float seam){
  vec2 l = texture2D(uLand, uv).rg; vec3 g = gores(d, seam); vec2 gx = dFdx(uv), gy = dFdy(uv); gx.x -= sign(gx.x) * step(.5, abs(gx.x)); gy.x -= sign(gy.x) * step(.5, abs(gy.x)); vec4 p = textureGrad(uPrint, uv, gx * bias, gy * bias); land = smoothstep(.44, .50, l.x);
  vec3 c = mix(g, p.rgb / max(p.a, .01), p.a * step(l.y, .0015) * .92); c = mix(c, c * .5 + vec3(.30,.44,.42), smoothstep(.10,.16, l.x) * (1. - land) * .55);     // the flange each patch is welded down by
  return mix(c, p.rgb / max(p.a, .01), land); }`;
export { MAP, G };

export function buildBall(big = true) {
  const { tex, ct } = world(big); G.uLand.value = tex; G.uPrint.value = ct;
  const g = new THREE.SphereGeometry(R, big ? 176 : 112, big ? 96 : 64), P = g.attributes.position, d = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) { d.fromBufferAttribute(P, i).normalize(); const r = R + swell(d); P.setXYZ(i, d.x * r, d.y * r, d.z * r); }
  g.computeBoundingSphere();
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, envMapIntensity: 0 });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U, G);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL, vW; varying mat3 vM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL = position; vW = (modelMatrix * vec4(position, 1.)).xyz; vM = mat3(modelMatrix);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL, vW; varying mat3 vM; uniform float uT, uFlash, uNear; uniform vec3 uSunC, uSkyC, uGndC, uHazeC, uSunV;' + NOISE + MAP)
      .replace('#include <color_fragment>', `
vec3 d = normalize(vL); vec2 uv = llUV(d); float land, seam; vec3 base = ballPaint(d, uv, 1., land, seam);
float weld = 1. - smoothstep(.035, .075, seam); float on = 1. - land;
base = mix(base, base * .45, weld * on); base = mix(base, base * 1.25 + .03, on * smoothstep(.075,.10, seam) * (1. - smoothstep(.12,.17, seam)));
float l0 = texture2D(uLand, uv).r; base *= mix(1., .62, smoothstep(.40,.47, l0) * (1. - smoothstep(.50,.60, l0)));       // the crease round a patch
diffuseColor.rgb = base;`)
      .replace('#include <normal_fragment_maps>', `
{ float c = max(.12, length(d.xz)), e = .0016; vec3 E3 = normalize(vec3(d.z, 0., -d.x) + 1e-5), N3 = cross(d, E3);
  float hx = (swell(uv + vec2(e / c, 0.)) - swell(uv - vec2(e / c, 0.))) / (2. * e * 62.83), hy = (swell(uv + vec2(0., e * 2.)) - swell(uv - vec2(0., e * 2.))) / (4. * e * 31.42);
  // a ball is never quite full: soft puckers run along the welds
  float a = atan(d.x, d.z), pk = exp(-seam * 1.6) * .10; hx += pk * sin(d.y * 46. + tn(vec2(a * 3., d.y * 4.)) * 7.) * on; float side = fract(a / 6.2831853 * 8. + .28) - .5; hx += (1. - smoothstep(.0,.42, seam)) * sign(side) * -.22 * on * step(abs(d.y), .97);
  vec3 n = normalize(d - (E3 * hx + N3 * hy) * .95); normal = normalize((viewMatrix * vec4(vM * n, 0.)).xyz); }`)
      .replace('#include <opaque_fragment>', `
{ vec3 wn = inverseTransformDirection(normal, viewMatrix), E = normalize(cameraPosition - vW);
  float k = dot(reflectedLight.directDiffuse, vec3(1.)) * PI / max(1e-4, dot(diffuseColor.rgb * uSunC, vec3(1.)) * PI), lit = smoothstep(.02,.34,k) * .6 + smoothstep(.36,.8,k) * .4;
  vec3 shade = mix(uGndC, uSkyC, smoothstep(-.75,.55,wn.y)) * .9, alb = diffuseColor.rgb, o = alb * shade * (1. - .30 * lit) + alb * uSunC * lit * .92;
  float e = 1. - max(0., dot(E, wn)); vec3 Rf = reflect(-E, wn);
  o += alb * uSunC * .16 * smoothstep(.2,1., e);                                            // light carried round inside the skin
  o += mix(uHazeC * .55, uSkyC, smoothstep(-.15,.55, Rf.y)) * (.035 + .50 * pow(e, 3.2));
  float s = dot(Rf, uSunV); o += uSunC * (smoothstep(.985,.991, s) * .8 * mix(smoothstep(.10, .55, seam), 1., land) + smoothstep(.80,.98, s) * .13) * smoothstep(.0,.08, k);
  vec3 sv = normalize(vNormal); vec2 sp = vec2(sv.x * -sign(uSunV.x + .001), sv.y); float ph = atan(sp.y, sp.x), rr = length(sp); o += (uSkyC * .34 + uSunC * .06) * smoothstep(.010,.0, abs(rr - .88) - .020 * sqrt(max(0., 1. - pow((ph - .42) / .40, 2.)))) * step(abs(ph - .42), .40);       // the long bright bar down its shoulder, as on any balloon
  float far = smoothstep(uNear + 6., uNear + 26., length(vW - cameraPosition)); outgoingLight = mix(o, uHazeC, far * .4); }
#include <opaque_fragment>`);
  };
  const ball = new THREE.Mesh(g, m); ball.receiveShadow = true; return ball;      // it throws no shadow: the places round its side are easier to read in the light, and it is a third of the triangles
}

/** the valve, its cap on a strap, and the two ends of the ball */
export function valve(k, lat, lon) {
  const n = dir(lat, lon), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
  k.push(new THREE.Matrix4().compose(n.clone().multiplyScalar(R - .02), q, new THREE.Vector3(1.25, 1.25, 1.25)));
  k.lathe([[.95, -.05], [.95, .05], [.88, .09], [.42, .10], [.36, .16], [.30, .55], [.36, .60], [.36, .74], [.28, .78], [.20, .78], [.20, .5]], 20, '#f7fbff', K.VINYL);
  k.sweep([[.34, .3, 0], [.8, .42, .1], [1.15, .25, .3], [1.3, .18, .55]], .07, 6, '#e9f4f8', K.VINYL, true, [1.6, .7]); k.in(1.35, .12, .9, .6, k => { k.lathe([[.34, 0], [.36, .06], [.30, .12], [.22, .14], [.20, .38], [.001, .42]], 16, '#ff5fa2', K.VINYL); });
  k.pop();
}

/** the painted river that joins the stops. way: [lat, lon] in order */
export function ribbon(k, way, wide = .36) {
  const P = way.map(([a, b]) => dir(a, b)), pts = [], q = new THREE.Vector3(), hook = (a, b, c, d, t, out) => { const f = (x, y, z, w) => .5 * (2 * y + (z - x) * t + (2 * x - 5 * y + 4 * z - w) * t * t + (3 * y - 3 * z + w - x) * t * t * t); return out.set(f(a.x, b.x, c.x, d.x), f(a.y, b.y, c.y, d.y), f(a.z, b.z, c.z, d.z)).normalize(); };
  for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], d = P[Math.min(P.length - 1, i + 2)], n = Math.max(3, Math.round(P[i].angleTo(P[i + 1]) * R / .14)); for (let j = 0; j < n; j++) pts.push(hook(a, P[i], P[i + 1], d, j / n, q).clone()); } pts.push(P.at(-1).clone());
  const at = k.n, T = new THREE.Vector3(), S = new THREE.Vector3(), prof = [[-1.52, -.06, 0], [-1.30, .10, 0], [-.92, .15, 0], [-.88, .15, 1], [0, .19, 1], [.88, .15, 1], [.92, .15, 0], [1.30, .10, 0], [1.52, -.06, 0]]; let l = 0;
  // it goes up on to a country by a ramp, not a step: the highest ground near each point, then smoothed along its length
  const side = (i, u, w) => { T.copy(pts[Math.min(pts.length - 1, i + 1)]).sub(pts[Math.max(0, i - 1)]).normalize(); S.crossVectors(T, pts[i]).normalize(); return swell(q.copy(pts[i]).multiplyScalar(R).addScaledVector(S, u * w).normalize()); };
  const run = (a, n, f) => a.map((_, i) => { let v = 0, c = 0; for (let j = -n; j <= n; j++) { const e = a[clamp(i + j, 0, a.length - 1)]; if (f) v = f(v, e); else { v += e; c++; } } return f ? v : v / c; });
  const lie = run(run(run(pts.map((_, i) => Math.max(...[-1.3, -.6, 0, .6, 1.3].map(u => side(i, u, wide)))), 3, Math.max), 4), 4);
  pts.forEach((p, i) => { T.copy(pts[Math.min(pts.length - 1, i + 1)]).sub(pts[Math.max(0, i - 1)]).normalize(); S.crossVectors(T, p).normalize(); if (i) l += p.distanceTo(pts[i - 1]) * R; const w = wide * (1 + .16 * Math.sin(l * .9));
    for (const [u, h, blue] of prof) { q.copy(p).multiplyScalar(R).addScaledVector(S, u * w); const s = Math.abs(u) > 1.4 ? swell(T.copy(q).normalize()) : lie[i]; q.setLength(R + s + h); const n = p.clone().addScaledVector(S, u * .5).normalize(); k.col(blue ? '#2a8dff' : '#fffaf0'); k.v(q.x, q.y, q.z, n.x, n.y, n.z, blue ? K.WATER : K.VINYL, l * 1.2, u * .62); } });
  const m = prof.length; for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < m - 1; j++) { if (j === 2 || j === 5) continue; const a = at + i * m + j, b = a + m; k.i.push(a, b, b + 1, a, b + 1, a + 1); }
}
