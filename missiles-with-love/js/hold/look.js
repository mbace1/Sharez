// The look: a small handmade world on a table. Felt, painted wood, clay, cotton, varnish;
// a warm lamp with soft shadows; and a lens close enough that only one thing is sharp.
import * as T from '../../vendor/three.module.min.js';
export { T };
const seed = (s) => () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export { seed };
const sheet = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
const wrap = (c, colour = true, rx = 1, ry = rx) => { const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; if (colour) t.colorSpace = T.SRGBColorSpace; return t; };
const grey = (v) => `rgb(${v},${v},${v})`;

const PAPER = {
  felt: sheet(256, 256, (g) => { const r = seed(1); g.fillStyle = grey(212); g.fillRect(0, 0, 256, 256); g.lineCap = 'round'; for (let i = 0; i < 5200; i++) { const x = r() * 256, y = r() * 256, a = r() * 7, l = 4 + r() * 13, v = 165 + r() * 90 | 0; g.strokeStyle = grey(v); g.globalAlpha = 0.5; g.lineWidth = 0.6 + r() * 0.9; for (const [ox, oy] of [[0, 0], [x > 240 ? -256 : 256, 0], [0, y > 240 ? -256 : 256]]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l, x + ox + Math.cos(a + 1.1) * l, y + oy + Math.sin(a + 1.1) * l); g.stroke(); } } }),
  wood: sheet(256, 256, (g) => { const r = seed(2); g.fillStyle = grey(226); g.fillRect(0, 0, 256, 256); for (let i = 0; i < 230; i++) { const y = r() * 256, v = 185 + r() * 70 | 0; g.strokeStyle = grey(v); g.globalAlpha = 0.45; g.lineWidth = 0.7 + r() * 3; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(80, y + r() * 6 - 3, 170, y + r() * 6 - 3, 256, y); g.stroke(); } g.globalAlpha = 0.8; for (let i = 0; i < 26; i++) { g.fillStyle = grey(150 + r() * 40 | 0); g.fillRect(r() * 256, r() * 256, 1 + r() * 5, 1 + r() * 2); } }),
  clay: sheet(256, 256, (g) => { const r = seed(3); g.fillStyle = grey(222); g.fillRect(0, 0, 256, 256); for (let i = 0; i < 240; i++) { g.globalAlpha = 0.14; g.fillStyle = grey(r() > 0.5 ? 255 : 178); g.beginPath(); g.ellipse(r() * 256, r() * 256, 8 + r() * 26, 5 + r() * 14, r() * 3, 0, 7); g.fill(); } g.globalAlpha = 0.34; g.lineWidth = 1.3; for (let i = 0; i < 6; i++) { const x = r() * 256, y = r() * 256, a = r() * 6; for (let k = 2; k < 11; k++) { g.strokeStyle = grey(182); g.beginPath(); g.ellipse(x, y, k * 2.9, k * 3.9, a, 0.4, 5.2); g.stroke(); } } }),
};
const maps = {}; const tex = (kind, rx, ry) => (maps[`${kind}${rx}/${ry}`] ??= { map: wrap(PAPER[kind], true, rx, ry), bump: wrap(PAPER[kind], false, rx, ry) });
const RECIPE = { felt: { rough: 1, bump: 2.2, fuzz: 0.55 }, wood: { rough: 0.62, bump: 0.7, fuzz: 0 }, clay: { rough: 0.58, bump: 1.2, fuzz: 0.1 }, cotton: { rough: 1, bump: 3, fuzz: 0.35 } };
/** a material: kind felt | wood | clay | cotton, colour, how many times the texture repeats */
export function stuff(kind, color, rep = 2, o = {}) {
  const r = RECIPE[kind], t = tex(kind === 'cotton' ? 'felt' : kind, ...(Array.isArray(rep) ? rep : [rep, rep])), { fuzz = r.fuzz, ...rest } = o;
  const m = new T.MeshStandardMaterial({ color, map: t.map, bumpMap: t.bump, bumpScale: r.bump, roughness: r.rough, metalness: 0, envMapIntensity: 0.55, ...rest });
  if (fuzz) { m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `float rim = pow(1. - clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0., 1.), 2.4); outgoingLight += diffuseColor.rgb * rim * ${fuzz.toFixed(2)};\n#include <opaque_fragment>`); }; m.customProgramCacheKey = () => `fuzz${fuzz}`; }
  return m;
}
export const shiny = (color, o = {}) => new T.MeshPhysicalMaterial({ color, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.1, ...o });
export const glow = (color, v = 1) => { const m = new T.MeshBasicMaterial({ color }); m.color.multiplyScalar(v); return m; };
/** a mesh that casts and catches shadow */
export function put(parent, geo, mat, x = 0, y = 0, z = 0, o = {}) { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); if (o.r) m.rotation.set(...o.r); if (o.s) Array.isArray(o.s) ? m.scale.set(...o.s) : m.scale.setScalar(o.s); m.castShadow = o.cast !== false; m.receiveShadow = o.catch !== false; parent.add(m); return m; }
/** nothing here is machine made: push a shape's points about a little */
export function lumpy(geo, amount, s = 1) { const p = geo.attributes.position, r = seed(s), a = r() * 9, b = r() * 9, c = r() * 9, v = new T.Vector3(); geo.computeBoundingSphere(); const k = 3.1 / geo.boundingSphere.radius; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = Math.sin(v.x * k + a) * Math.cos(v.y * k * 1.3 + b) + Math.sin(v.z * k * 1.1 + c) * 0.7; v.multiplyScalar(1 + n * amount); p.setXYZ(i, v.x, v.y, v.z); } geo.computeVertexNormals(); return geo; }
const boxes = {}; export const box = (w, h, d, soft = Math.min(w, h, d) * 0.14) => (boxes[[w, h, d, soft]] ??= (() => { const s = new T.Shape(), x = w / 2 - soft, y = h / 2 - soft; s.moveTo(-x, -h / 2); s.lineTo(x, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -y); s.lineTo(w / 2, y); s.quadraticCurveTo(w / 2, h / 2, x, h / 2); s.lineTo(-x, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, y); s.lineTo(-w / 2, -y); s.quadraticCurveTo(-w / 2, -h / 2, -x, -h / 2); const g = new T.ExtrudeGeometry(s, { depth: Math.max(0.01, d - soft * 2), bevelEnabled: true, bevelThickness: soft, bevelSize: 0.0001, bevelSegments: 2, curveSegments: 3 }); g.translate(0, 0, -(d - soft * 2) / 2); const p = g.attributes.position, u = g.attributes.uv, m = Math.max(w, h, d); for (let i = 0; i < p.count; i++) u.setXY(i, (p.getX(i) + p.getZ(i)) / m + 0.5, p.getY(i) / m + 0.5); return g; })());
export const ball = (r, d = 24) => new T.SphereGeometry(r, d, Math.round(d * 0.7));
export const tube = (pts, r, n = 24) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))), n, r, 7);
export const lathe = (pts, n = 28) => new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), n);
export function heart(r = 1, d = 0.5) { const s = new T.Shape(); s.moveTo(0, -r); s.bezierCurveTo(-r * 1.9, r * 0.1, -r * 0.8, r * 1.45, 0, r * 0.45); s.bezierCurveTo(r * 0.8, r * 1.45, r * 1.9, r * 0.1, 0, -r); const g = new T.ExtrudeGeometry(s, { depth: d * r, bevelEnabled: true, bevelThickness: 0.22 * r, bevelSize: 0.16 * r, bevelSegments: 4, curveSegments: 10 }); g.translate(0, 0, -d * r / 2); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / r / 2, u.getY(i) / r / 2); return g; }
/** a printed card */
export function card(w, h, draw, px = 96) { const c = sheet(Math.round(w * px), Math.round(h * px), draw), t = wrap(c); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; return new T.MeshStandardMaterial({ map: t, roughness: 0.9, envMapIntensity: 0.4 }); }

/** the shared lamp-lit studio every set stands in */
export function lit(scene, { key = 0xffe2b8, power = 3.2, from = [-8, 14, 10], sky = 0xcfe4f2, floor = 0x8a6a4c, fill = 1.1, span = 14, size = 1024, far = 60 } = {}) {
  const h = new T.HemisphereLight(sky, floor, fill), k = new T.DirectionalLight(key, power); k.position.set(...from); k.castShadow = true; k.shadow.mapSize.set(size, size); k.shadow.radius = 5; k.shadow.bias = -0.0006; k.shadow.normalBias = span * 0.0035; const c = k.shadow.camera; c.left = c.bottom = -span; c.right = c.top = span; c.near = 1; c.far = far; scene.add(h, k, k.target); return { h, k };
}

const LENS = `uniform sampler2D pic; uniform sampler2D deep; uniform vec2 px; uniform vec2 nf; uniform float focus, blur, night, t, flash; varying vec2 v;
float z(vec2 p) { float d = texture2D(deep, p).r; return nf.x * nf.y / (nf.y - d * (nf.y - nf.x)); }
float coc(float d) { return clamp((1. - focus / d) * blur, -1., 1.); }
vec3 film(vec3 c) { c *= .82; return clamp((c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14), 0., 1.); }
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main() {
  float c0 = coc(z(v)); vec3 sum = min(texture2D(pic, v).rgb, vec3(8.)); float w = 1.; vec2 r = px * 15.;
  for (int i = 1; i < 34; i++) { float f = float(i), a = f * 2.39996, q = sqrt(f / 34.); vec2 p = v + vec2(cos(a), sin(a)) * q * r; float c = coc(z(p)); float reach = c > c0 ? min(abs(c), max(abs(c0), .0)) : abs(c); float k = smoothstep(q - .12, q + .06, reach); vec3 s = min(texture2D(pic, p).rgb, vec3(8.)); k *= 1. + dot(s, vec3(.12)); sum += s * k; w += k; }
  vec3 c = film(sum / w); float l = dot(c, vec3(.3, .59, .11)); c = mix(c, c * mix(vec3(1.04, 1., .93), vec3(.86, .96, 1.14), night), .7); c = mix(vec3(l), c, 1.1); c = mix(c, c * c * (3. - 2. * c), .28);
  vec2 q = v - .5; c *= 1. - dot(q, q) * .62; c = pow(max(c, 0.), vec3(1. / 2.2)); c += (hash(v * 700. + floor(t * 12.) * .37) - .5) * .035; c = mix(c, vec3(1., .97, .9), flash);
  gl_FragColor = vec4(c, 1.); }`;

export function createStudio(canvas) {
  const R = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.outputColorSpace = T.LinearSRGBColorSpace;
  // a window and a lamp for the varnish to reflect
  const es = new T.Scene(), eb = (c, v, x, y, z, w, h) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(v), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); es.add(m); }; es.background = new T.Color(0x6f7f88); eb(0xffe0b0, 9, -5, 5, 3, 4, 4); eb(0xd8ecff, 4, 5, 3, -4, 5, 4); eb(0x6b4a30, 0.8, 0, -6, 0, 20, 20);
  const pm = new T.PMREMGenerator(R), env = pm.fromScene(es, 0.03).texture; pm.dispose();
  const rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4, depthTexture: new T.DepthTexture(4, 4, T.UnsignedIntType) });
  const u = { pic: { value: rt.texture }, deep: { value: rt.depthTexture }, px: { value: new T.Vector2() }, nf: { value: new T.Vector2() }, focus: { value: 10 }, blur: { value: 1 }, night: { value: 0 }, t: { value: 0 }, flash: { value: 0 } };
  const quad = new T.Scene(), qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.add(new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: LENS, depthTest: false, depthWrite: false })));
  const cam = new T.PerspectiveCamera(45, 1, 0.5, 900);
  return { R, env, cam, u, size(w, h, pr) { R.setPixelRatio(pr); R.setSize(w, h, false); const W = Math.max(2, Math.floor(w * pr)), H = Math.max(2, Math.floor(h * pr)); rt.setSize(W, H); const k = Math.min(W, H * 0.8) / 540; u.px.value.set(k / W, k / H); cam.aspect = w / h; cam.updateProjectionMatrix(); },
    draw(scene, focus, blur, t) { scene.environment = env; u.focus.value = focus; u.blur.value = blur; u.t.value = t; u.nf.value.set(cam.near, cam.far); R.setRenderTarget(rt); R.render(scene, cam); R.setRenderTarget(null); R.render(quad, qc); } };
}
