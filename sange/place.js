// The place: an old shrine clearing in fog, the light in it, and the lens it is seen through.
//
// Fog is not a setting here, it is the set. It is one piece of shader that every
// material shares: a wall that closes about fifteen metres out, a low layer that
// rolls over the ground, and a glow where the light is. The sky is made of the same
// stuff, so nothing ever has an edge against it.
import * as THREE from './vendor/three.module.min.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';
import { LOOK } from './looks.js?v=26';
import { Fog } from './fog.js?v=26';
import { LEVELS, createTier, begin } from './tier.js?v=26';
import { touch, createPacer } from '../lib/phone.js';

const f3 = a => `vec3(${a.map(v => v.toFixed(4)).join(', ')})`;
const V3 = THREE.Vector3, $ = id => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rand = (a, b) => a + (b - a) * Math.random();
let seed = 41; const rnd = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }, R = (a = 0, b = 1) => a + (b - a) * rnd();   // the place is the same place every night
const asked = new URLSearchParams(location.search).get('graphics'); export const light3D = asked === 'compatible';          // `?graphics=full`: sharp whatever it costs, for filming on a slow machine
// a phone keeps the standard look (the bloom, the smooth edges, the full crowd) and pays for it
// with what a small glass cannot show: half the grass, a smaller shadow map, fewer pixels
// An iPad is not a phone: it has the whole wood in it. How finely that is drawn is found out on the
// machine itself, see tier.js. (It says it is a Mac.)
export const slate = touch && !light3D && Math.min(screen.width, screen.height) >= 700 && /iPad|Mac/.test(navigator.platform + navigator.userAgent);
export const phone = touch && !light3D && !slate, few = light3D || phone;
// the fog that flows wants floating point pictures and a second look at the depth. Without them, the old flat layer
const probe = document.createElement('canvas').getContext('webgl2'), thick = !light3D && !!probe && !!probe.getExtension('EXT_color_buffer_float'); if (probe) probe.getExtension('WEBGL_lose_context')?.loseContext();
export const airSoft = { value: thick ? 1 : 0 };          // whether a dot has samples to share out, see THIN
export const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
export const RING = 13.4;                                   // the edge of the clearing you may stand on

// ---------- the air ----------
// Plain objects on purpose: three.js copies vectors per material and shares these
const HOLES = new Float32Array(16);                          // where the low mist has been cut open: x, z, how wide, how much
const AIR = { sun: { x: 0, y: .4, z: -1 }, glow: { x: .5, y: .3, z: .2 }, low: { x: 1.5, y: .7, z: 0 }, cut: { x: 0, y: 0, z: 0 }, disc: { x: 0, y: 0, z: 0 }, orb: { x: 0, y: 0, z: 0 } };
// the weather: how hard it rains, and how many petals are coming down
const sky2 = { rain: LOOK.rain ? 1 : 0, fall: 1, wantRain: LOOK.rain ? 1 : 0, wantFall: 1, fog: 0, wantFog: 0, dull: 0, wantDull: 0, bolt: 9 }, CLOUD = new THREE.Color(0x6a7488), SOAK = { value: 0 }, BLOW = { value: new THREE.Vector2(.32, .10) };
export function setWeather({ rain = 0, fall = 1, fog = 0, dull = 0 } = {}, instant) { sky2.wantFog = fog; sky2.wantDull = dull; if (instant) { sky2.fog = fog; sky2.dull = dull; } sky2.wantRain = Math.max(LOOK.rain ? 1 : 0, rain); sky2.wantFall = fall; if (instant) { sky2.rain = sky2.wantRain; sky2.fall = fall; } }
// lightning somewhere behind the cloud: the mist lights up, and everything standing in it does not
export const sheet = () => { sky2.bolt = 0; AIR.cut.y = VIEW.yaw + (rnd() < .5 ? -1 : 1) * rand(.10, .42) * Math.min(1, cam.aspect); };
export const raining = () => sky2.rain;
const NOISE = `
  float aH(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float aN(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f);
    return mix(mix(mix(aH(i), aH(i+vec3(1,0,0)), f.x), mix(aH(i+vec3(0,1,0)), aH(i+vec3(1,1,0)), f.x), f.y), mix(mix(aH(i+vec3(0,0,1)), aH(i+vec3(1,0,1)), f.x), mix(aH(i+vec3(0,1,1)), aH(i+vec3(1,1,1)), f.x), f.y), f.z); }`;
const LAND = `
  float land(vec2 g){ float r = length(g), p = abs(g.x + sin(g.y * .16) * .7), lane = 1. - smoothstep(1.5, 3.6, p);
    float h = (.17 * sin(g.x * .41 + 1.1) * cos(g.y * .36 - .5) + .10 * sin(g.x * .74 - g.y * .52 + 2.) + .045 * sin(g.y * 1.2 + g.x * .5)) * (1. - .55 * lane);
    h += smoothstep(13.8, 22., r) * (1.25 + .55 * sin(g.x * .23 + g.y * .11) + .4 * cos(g.y * .27 - g.x * .16)) * smoothstep(2.4, 7., p);
    return mix(h, -.75, 1. - smoothstep(3.4, 6.6, length(vec2((g.x + 13.4) * .92, g.y + 12.7)))); }`;
// anything drawn flat on the ground goes through this, and follows it
export const LIE = LAND + ' vec4 lie(vec4 w, float up){ w.y = land(w.xz) + up; return w; }';
export function lying(m, up = .03) { m.onBeforeCompile = sh => { sh.vertexShader = LIE + '\n' + sh.vertexShader.replace('#include <project_vertex>', `vec4 mvPosition = viewMatrix * lie(modelMatrix * vec4(transformed, 1.), ${up.toFixed(3)}); gl_Position = projectionMatrix * mvPosition;`); }; m.customProgramCacheKey = () => 'lying' + up; return m; }
const AIRF = `uniform vec3 airSun, airGlow, airLow, airCut, airDisc, airOrb; uniform vec4 airHole[4]; ${NOISE} ${LAND}
  float shut(vec2 p){ float k = 1.; for (int i = 0; i < 4; i++) { vec2 d = p - airHole[i].xy; k *= 1. - airHole[i].w * exp(-dot(d, d) / (airHole[i].z * airHole[i].z + .01)); } return k; }
  // lightning: airCut.y is where, airCut.z how bright. It lights the cloud it is in, and what stands in front of that stays dark
  vec3 bolt(vec3 d){ float a = mod(atan(d.x, d.z) - airCut.y + 3.14159, 6.28318) - 3.14159, y = d.y * 9.; float cl = aN(vec3(d.x * 7. + airCut.y * 5., d.y * 13., d.z * 7.)) * .6 + aN(vec3(d.x * 17., d.y * 29., d.z * 17. + airCut.y)) * .4;
    float j = (aN(vec3(airCut.y * 41., y, 1.)) - .5) * .20 + (aN(vec3(airCut.y * 73., y * 4.3, 3.)) - .5) * .06, w = abs(a - j), w2 = abs(a - j - (d.y - .34) * .9 * step(d.y, .34) - .02);
    float line = exp(-w * 190.) * 2.2 + exp(-w * 26.) * .22 + exp(-w2 * 260.) * .8 * step(.12, d.y);
    return vec3(.60, .74, 1.06) * airCut.z * smoothstep(-.10, .14, d.y) * (exp(-a * a * 1.5) * (.12 + 1.5 * smoothstep(.30, .85, cl)) + line * smoothstep(-.02, .10, d.y) * step(.9, airCut.z * 1.6)); }
  vec3 airColor(vec3 base, vec3 dir){ float s = max(dot(dir, airSun), 0.); vec3 c = base * mix(1., .20, smoothstep(.02, .40, dir.y)) + airGlow * (pow(s, 3.) * .30 + pow(s, 14.) * .42); return airCut.z > .01 ? c + bolt(dir) : c; }
  // what hangs in the sky: one flat disc, with the mist lying across it in bands. The mist far off
  // carries it too ('k'), so a trunk that has gone to grey crosses it as a shadow and not as a hole
  vec3 shine(vec3 c, vec3 d, float k){ float s = dot(d, airSun); if (airOrb.x <= 0. || s < .8 || k < .02) return c;
    vec3 e = normalize(cross(vec3(0., 1., 0.), airSun)), n = cross(airSun, e); vec2 q = vec2(dot(d, e), dot(d, n)) / airOrb.x; float l = length(q);
    c += airDisc * (.050 * exp(-l * .55) + .10 * exp(-l * 1.6)) * (1. - .5 * airOrb.y) * k; if (l > 1.03) return c;
    float band = aN(vec3(d.x * 5. + airLow.z * .02, d.y * 34. - airLow.z * .015, d.z * 5.)) * .6 + aN(vec3(d.xz * 13., d.y * 80. + airLow.z * .03)) * .4;
    float thin = smoothstep(.22, .66, band + q.y * .16 + .10) * smoothstep(-.035, .055, d.y - airOrb.z);
    vec3 face = airDisc * mix(1., .72 + .42 * smoothstep(.35, .62, aN(vec3(q * 1.7 + 4., 2.)) * .65 + aN(vec3(q * 4.1, 7.)) * .35), airOrb.y) * (1. - .16 * l * l);
    return mix(c, face, smoothstep(1.02, .97, l) * mix(.12, 1., thin) * k); }`;
const C = THREE.ShaderChunk;
C.fog_pars_vertex = '#ifdef USE_FOG\n varying float vFogDepth; varying vec3 vFogW;\n#endif';
C.fog_vertex = '#ifdef USE_FOG\n vFogDepth = - mvPosition.z; vFogW = cameraPosition + mvPosition.xyz * mat3(viewMatrix);\n#endif';
C.fog_pars_fragment = `#ifdef USE_FOG
  uniform vec3 fogColor; varying float vFogDepth; varying vec3 vFogW; uniform float fogNear, fogFar; ${AIRF}
#endif`;
C.fog_fragment = `#ifdef USE_FOG
  { vec3 fd = vFogW - cameraPosition; float fl = length(fd); fd /= fl;
    float wall = 1. - exp(-pow(max(fl - fogNear, 0.) / (fogFar - fogNear) * 2.05, 1.5));
    ${thick ? 'float low = 0.;' : `float roll = aN(vec3(vFogW.x * .34 + airLow.z * .22, vFogW.y * .5 - airLow.z * .05, vFogW.z * .34 - airLow.z * .09)) * .7 + aN(vec3(vFogW.xz * .95 - airLow.z * .16, airLow.z * .11)) * .3;
    float low = exp(-max(vFogW.y, 0.) * airLow.x) * airLow.y * smoothstep(.30, .72, roll) * smoothstep(fogNear * .55, fogNear * 1.35, fl) * shut(vFogW.xz);`}
    // under the trees there is less of everything to see by
    gl_FragColor.rgb *= 1. - .62 * smoothstep(12.2, 19., length(vFogW.xz));
    float mist = 1. - (1. - wall) * (1. - low); gl_FragColor.rgb = mix(gl_FragColor.rgb, shine(airColor(fogColor, fd), fd, .92 * wall * wall * wall), mist);
    #if defined(OPAQUE) && !defined(SNIPPED)
    gl_FragColor.a = mist;                              // read back by a lens that has no depth to go by: shafts of light stand in the mist, not on whoever is near
    #endif
  }
#endif`;
// light that comes back off the ground: where the sun falls on it (one small soft picture, see `bounce`), it lights
// whatever stands over it from underneath, in the colour of moss and petals. Less of it the higher up you are
const BACK = { map: { value: null }, at: { value: { x: 0, y: 0, z: 1 } }, c: { value: { x: 0, y: 0, z: 0 } } };
C.lights_pars_begin += `
#if defined(STANDARD) && defined(USE_FOG)
  uniform sampler2D backMap; uniform vec3 backAt, backC;
  vec3 comeBack(vec3 n, vec3 w){ float h = max(w.y, 0.); vec2 p = (w.xz + n.xz * (.35 + h * .5) - backAt.xy) / backAt.z + .5; return backC * texture2D(backMap, p).r * (.5 - .5 * n.y) * exp(-h * .32); }
#endif`;
C.lights_fragment_maps += `
#if defined(RE_IndirectDiffuse) && defined(STANDARD) && defined(USE_FOG)
  irradiance += comeBack(inverseTransformDirection(normal, viewMatrix), vFogW);
#endif`;
for (const k in THREE.ShaderLib) { const u = THREE.ShaderLib[k].uniforms; if (u && u.fogColor) Object.assign(u, { airSun: { value: AIR.sun }, airGlow: { value: AIR.glow }, airLow: { value: AIR.low }, airCut: { value: AIR.cut }, airDisc: { value: AIR.disc }, airOrb: { value: AIR.orb }, airHole: { value: HOLES } }); }
{ const u = THREE.ShaderLib.standard.uniforms; u.backMap = BACK.map; u.backAt = BACK.at; u.backC = BACK.c; Object.assign(THREE.ShaderLib.physical.uniforms, { backMap: BACK.map, backAt: BACK.at, backC: BACK.c }); }

// a blow, a leap, a shout: the mist is pushed off the ground there, and comes back slowly
let hole = 0;
export const mist = { part(x, z, r, k = .9, vx = 0, vz = 0) { if (fog) { fog.stir(x, z, r, { push: 5.5 * k, eat: .50 * k, vx, vz, grip: vx || vz ? .8 : 0 }); return; } if (r < .6) return; const i = hole++ % 4 * 4; HOLES[i] = x; HOLES[i + 1] = z; HOLES[i + 2] = r; HOLES[i + 3] = k; }, update(dt) { for (let i = 0; i < 16; i += 4) if (HOLES[i + 3] > .004) { HOLES[i + 3] *= Math.exp(-.9 * dt); HOLES[i + 2] += .55 * dt * HOLES[i + 3]; } else HOLES[i + 3] = 0; } };
export const sky = AIR.sun;
// for anything drawn with its own shader that still stands in the mist. `W` is where it is
export const veil = ({ vertexShader, fragment, ...o }) => new THREE.ShaderMaterial({ ...o, uniforms: { fogColor: { value: scene.fog.color }, airSun: { value: AIR.sun }, airGlow: { value: AIR.glow }, airLow: { value: AIR.low }, airCut: { value: AIR.cut }, airDisc: { value: AIR.disc }, airOrb: { value: AIR.orb }, airHole: { value: HOLES }, near: nearU, far: farU }, vertexShader,
  fragmentShader: `uniform vec3 fogColor; uniform float near, far; varying vec3 W; ${AIRF} void main(){ ${fragment} vec3 v = W - cameraPosition; float l = length(v), wall = 1. - exp(-pow(max(l - near, 0.) / (far - near) * 2.05, 1.5)); gl_FragColor = vec4(mix(c, airColor(fogColor, v / l), wall), wall); }` });
const nearU = { value: 6 }, farU = { value: 20 };
// light added to the picture, and nothing else: what the picture keeps in its alpha is how much mist is there, and a glow is not mist
export const GLOWS = { blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }, STAINS = { ...GLOWS, blendDst: THREE.OneMinusSrcAlphaFactor };

// ---------- renderer and lens ----------
export const canvas = $('c');
export const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
// A glass that can show more colours than the web usually asks for (an iPad's can): the canvas is told so, and the last pass of the
// picture uses it. What is grey or skin or fog stays exactly what it was; only what is already strongly coloured goes further
export const wide = (() => { const gl = renderer.getContext(); if (light3D || LOOK.ink || !('drawingBufferColorSpace' in gl) || !(matchMedia('(color-gamut: p3)').matches || new URLSearchParams(location.search).has('p3'))) return false; try { gl.drawingBufferColorSpace = 'display-p3'; } catch { return false; } return gl.drawingBufferColorSpace === 'display-p3'; })();
renderer.setPixelRatio(1); renderer.shadowMap.enabled = true; renderer.shadowMap.type = few ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
export const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0x8f8b96, 6, 20);
export const cam = new THREE.PerspectiveCamera(42, 16 / 9, .1, 90);
const HDR = renderer.capabilities.isWebGL2 && renderer.extensions.has('EXT_color_buffer_float') ? THREE.HalfFloatType : THREE.UnsignedByteType;
const target = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: HDR, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, depthBuffer: false, ...o });
const main = target({ depthBuffer: true, samples: light3D ? 0 : 4, ...(thick ? { depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) } : {}) }), down = light3D ? [] : [0, 1, 2, 3].map(() => target()), up = light3D ? [] : [0, 1, 2].map(() => target());
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), flatS = new THREE.Scene(); quad.frustumCulled = false; flatS.add(quad);
const VS = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }', pass = (fs, un) => new THREE.ShaderMaterial({ uniforms: un, vertexShader: VS, fragmentShader: 'varying vec2 u;\n' + fs, depthTest: false, depthWrite: false });
const downM = pass(`uniform sampler2D t, vol; uniform vec2 px; uniform float first; void main(){ vec3 s = vec3(0.); float w = 0.;
  for (int y = 0; y < 2; y++) for (int x = 0; x < 2; x++) { vec2 at = u + (vec2(x, y) * 2. - 1.) * px; vec3 c = clamp(texture2D(t, at).rgb, 0., 24.); ${thick ? 'if (first > .5) { vec4 f = texture2D(vol, at); c = c * f.a + f.rgb; }' : ''} float k = first > .5 ? 1. / (1. + max(c.r, max(c.g, c.b))) : 1.; s += c * k; w += k; } gl_FragColor = vec4(s / w, 1.); }`, { t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 }, vol: { value: null } });
const upM = pass(`uniform sampler2D t, o; uniform vec2 px; void main(){ vec3 s = texture2D(t, u).rgb * 4.; for (int i = 0; i < 4; i++) { vec2 d = i < 2 ? vec2(i == 0 ? 1. : -1., 0.) : vec2(0., i == 2 ? 1. : -1.); s += texture2D(t, u + d * px).rgb * 2.; }
  s += texture2D(t, u + px).rgb + texture2D(t, u - px).rgb + texture2D(t, u + px * vec2(1., -1.)).rgb + texture2D(t, u + px * vec2(-1., 1.)).rgb; gl_FragColor = vec4(mix(texture2D(o, u).rgb, s / 16., .62), 1.); }`, { t: { value: null }, o: { value: null }, px: { value: new THREE.Vector2() } });
// light coming through the mist between things: the bright part of the picture, drawn out
// away from where the sun or the moon stands. Whoever is in front of it throws a dark one
const ray = light3D ? null : target(), rayM = pass(`uniform sampler2D t; uniform vec2 c; uniform float jog, wide, r, cold; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  void main(){ vec2 d = (c - u) * ${(.92 / (few ? 12 : 20)).toFixed(4)}, p = u + d * h(gl_FragCoord.xy + jog); vec3 s = vec3(0.); float w = 1., n = 0.; for (int i = 0; i < ${few ? 12 : 20}; i++) { vec3 k = min(texture2D(t, p).rgb, 6.); float l = max(k.r, max(k.g, k.b)); s += k * smoothstep(.85, 1.9, l) * mix(1., smoothstep(1.2, .9, k.r / max(k.b, .01)), cold) * w * (1. - smoothstep(r * 1.05, r * 1.45, length((p - c) * vec2(wide, 1.)))); n += w; w *= .955; p += d; } gl_FragColor = vec4(s / n, 1.); }`, { t: { value: null }, c: { value: new THREE.Vector2() }, jog: { value: 0 }, wide: { value: 1 }, r: { value: .1 }, cold: { value: 0 } }); let shafts = 0;      // under a cold moon a warm lantern throws no shaft
const _p = new V3(), _v3 = new V3(), _s = new THREE.Color(); let fog = null;
export const lens = { flash: 0, drama: 0, bars: 0, paper: 0, back: 3, from: { x: .5, y: .5 } };
const lensM = pass(`uniform sampler2D t, b, y; ${thick ? `uniform sampler2D vol, Z; uniform vec2 vr; uniform vec3 zp;
  float zl(vec2 p){ return zp.x / (zp.y - texture2D(Z, p).r * zp.z); }
  // the fog is drawn small. It is put back edge by edge, so that it lies behind a shoulder and not on it
  vec4 fogAt(vec2 p){ vec2 g = p * vr - .5, i = floor(g), f = g - i; float z = zl(p), w = 0.; vec4 s = vec4(0.); for (int k = 0; k < 4; k++) { vec2 o = vec2(k & 1, k >> 1), q = (i + o + .5) / vr; float e = (o.x > .5 ? f.x : 1. - f.x) * (o.y > .5 ? f.y : 1. - f.y) + .02; e /= .02 + abs(zl(q) - z) / z; s += texture2D(vol, q) * e; w += e; } return s / w; }
  // how much of what is in this dot is the wood's own mist: the same sum as in the wood, from how far away it is
  uniform vec4 mz; float mistAt(vec2 p){ float l = zl(p) * length(vec3((p * 2. - 1.) * mz.zw, 1.)); return 1. - exp(-pow(max(l - mz.x, 0.) / (mz.y - mz.x) * 2.05, 1.5)); }` : 'float mistAt(vec2 p){ return clamp(texture2D(t, p).a, 0., 1.); }'} uniform float rays, time, drama, flash, bars, bloom, exposure, paper, air; uniform vec3 tint, orb; uniform vec2 res, from;
  float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float hn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
  vec3 aces(vec3 v){ v = mat3(.59719,.076,.0284, .35458,.90834,.13383, .04823,.01566,.83777) * v; vec3 a = v * (v + .0245786) - .000090537, c = v * (.983729 * v + .432951) + .238081; return clamp(mat3(1.60475,-.10208,-.00327, -.53108,1.10813,-.07276, -.07367,-.00605,1.07602) * (a / c), 0., 1.); }
  void main(){
    vec2 d = u - .5; float ca = drama * .006; vec3 c = drama > .02 ? vec3(texture2D(t, u + d * ca).r, texture2D(t, u).g, texture2D(t, u - d * ca).b) : texture2D(t, u).rgb;
    ${thick ? '{ vec4 f = fogAt(u); c = c * f.a + f.rgb; }' : ''}
    if (bloom > 0.) c = mix(c, texture2D(b, u).rgb, bloom);
    if (rays > 0.) { vec3 s = vec3(0.); for (int i = 0; i < 4; i++) s += texture2D(y, u + (vec2(i & 1, i >> 1) - .5) * 5. / res).rgb; c += s * .25 * rays * mix(.16, 1., mistAt(u)); }
    c = aces(c * exposure * tint); float l = dot(c, vec3(.2126, .7152, .0722));
    float red = clamp((c.r - max(c.g, c.b)) * 4., 0., 1.); c = mix(vec3(l), c, mix(.90, 1.12, red) * (1. - drama * .7 * (1. - red)));                       // red survives everything
    c = mix(c, c * c * (3. - 2. * c), .30 + drama * .3); c *= mix(vec3(.90, .97, 1.07), vec3(1.), smoothstep(0., .5, l));
    ${LOOK.ink ? `{ vec2 px = 1.6 / res; vec3 k = vec3(.33); float gx = dot(texture2D(t, u + vec2(px.x, 0.)).rgb - texture2D(t, u - vec2(px.x, 0.)).rgb, k), gy = dot(texture2D(t, u + vec2(0., px.y)).rgb - texture2D(t, u - vec2(0., px.y)).rgb, k);
      vec2 pp = u * res / res.y; float fib = h(floor(pp * vec2(420., 90.))) * .5 + h(floor(pp * vec2(110., 520.))) * .5, wash = sin(pp.x * 9. + sin(pp.y * 7.) * 2.) * sin(pp.y * 11. - pp.x * 3.);
      float v = l + (fib - .5) * .012 + wash * .014; v = mix(v, (floor(v * 6.) + smoothstep(.35, .65, fract(v * 6.))) / 6., .6); v = smoothstep(.06, .56, v) * (1. - .75 * smoothstep(.05, .22, length(vec2(gx, gy))));
      vec3 paper = vec3(.80, .755, .66) * (1. - .05 * fib), ink = mix(vec3(.012, .013, .018), paper, v); float rk = smoothstep(.50, .30, c.g / max(c.r, .001)) * smoothstep(.02, .06, c.r) * smoothstep(1.35, 1.1, c.g / max(c.b, .001)); c = mix(ink, vec3(.52, .018, .014) * (.45 + 1.5 * c.r), rk); l = dot(c, k); }` : ''}
    // for a breath, only ink and paper, and whatever is red. It spreads from the wound and dries the same way
    if (paper > .003) { vec2 q = (u - from) * vec2(res.x / res.y, 1.); float n = hn(q * 5. + 3.) * .55 + hn(q * 17.) * .3 + hn(q * vec2(6., 90.)) * .15, m = smoothstep(0., .22, paper * 1.75 - length(q) * .62 - n * .34);
      // black is for what is darker than the place it stands in, or as dark as a man. Ground that is only in shadow is a wash
      float dry = (hn(q * vec2(70., 9.)) - .5) * .11 * air, v = smoothstep(air * .13, air * .72, l + dry);
      if (bloom > 0.) { float lb = dot(aces(texture2D(b, u).rgb * exposure * tint), vec3(.2126, .7152, .0722)); v = smoothstep(air * .045, air * .30, l + dry * .45) * mix(.10, 1., smoothstep(.42, .94, (l + dry * .7) / max(lb, .01))) * mix(.80, 1., smoothstep(air * .2, air * .9, lb)); v = max(v, (.40 + .16 * hn(q * vec2(5., 34.))) * smoothstep(air * .026, air * .085, l + dry * .12) * smoothstep(.45, .95, l / max(lb, .004))); }
      else v = max(v, .40 * smoothstep(air * .03, air * .10, l + dry * .12));
      float rk = smoothstep(.46, .26, c.g / max(c.r, .001)) * smoothstep(.10, .24, c.r); rk = max(rk * (bloom > 0. ? .85 : 1.), smoothstep(orb.z, orb.z * .97, length((u - orb.xy) * vec2(res.x / res.y, 1.))) * smoothstep(.72, .96, mistAt(u))); vec3 k = mix(mix(vec3(.010, .009, .013), vec3(.72, .665, .575) * (.93 + .07 * hn(q * 240.)), v), vec3(.62, .022, .014), rk); c = mix(c, k, m); }
    c *= 1. - (.42 + drama * .3) * (1. - .7 * paper) * smoothstep(.30, .92, length(d * vec2(1.05, .92)));
    c = mix(c, vec3(1., .95, .92), flash); ${wide ? '{ vec3 n = mat3(.8225, .0332, .0171, .1774, .9669, .0724, 0., 0., .9108) * c; float hi = max(c.r, max(c.g, c.b)), s = 1. - min(c.r, min(c.g, c.b)) / max(hi, .001); c = mix(n, c, .85 * smoothstep(.45, .92, s)); }' : ''} c = mix(c * 12.92, 1.055 * pow(max(c, .0031308), vec3(1. / 2.4)) - .055, step(.0031308, c));
    c += (h(gl_FragCoord.xy + fract(time) * 91.7) - .5) * .020 * (1.2 - l); if (u.y < bars || u.y > 1. - bars) c = vec3(.012);
    gl_FragColor = vec4(c, 1.); }`, { vol: { value: null }, Z: { value: thick ? main.depthTexture : null }, vr: { value: new THREE.Vector2(1, 1) }, zp: { value: new V3() }, mz: { value: new THREE.Vector4(6, 20, 1, 1) }, t: { value: main.texture }, b: { value: light3D ? null : up[0].texture }, y: { value: ray ? ray.texture : null }, rays: { value: 0 }, time: { value: 0 }, drama: { value: 0 }, paper: { value: 0 }, air: { value: .4 }, orb: { value: new V3() }, from: { value: new THREE.Vector2(.5, .5) }, flash: { value: 0 }, bars: { value: 0 }, bloom: { value: light3D ? 0 : .13 }, exposure: { value: 1 }, tint: { value: new V3(1, 1, 1) }, res: { value: new THREE.Vector2() } });
// On a phone or a tablet it is held to a steady 60, whatever the glass can do. How much picture there is, is `tier`'s to say
export const pacer = createPacer({ min: 1 });
const kind = slate ? 'slate' : phone ? 'phone' : 'desk', levels = LEVELS[kind], KEEP = 'sange-level', kept = (() => { try { const m = /^(\w+):(\d)$/.exec(localStorage.getItem(KEEP) || ''); return m && m[1] === kind ? Math.min(levels.length - 1, +m[2]) : -1; } catch { return -1; } })();
let level = levels[0], turnN = 0; const thinning = [];          // `thinning`: what there is fewer of when there is less picture
export const tier = createTier({ at: asked === 'full' || light3D ? 0 : kept >= 0 ? kept : slate ? 2 : 0, last: levels.length - 1, onStep(i, why) { fit(i); if (why !== 'asked') try { localStorage.setItem(KEEP, kind + ':' + i); } catch { /* private mode */ } } });
export let fixed = asked === 'full' || light3D;
// 'auto', 'smooth' or 'sharp', from the pause: the last two are not argued with
export function picture(how) { fixed = asked === 'full' || light3D || how !== 'auto'; if (asked === 'full' || light3D) return; if (how !== 'auto') tier.pick(how === 'sharp' ? 1 : 3); }
function fit(i) { level = levels[i]; dress(); }
function dress() {
  const ms = coarse < 1 || light3D ? 0 : level.ms; if (main.samples !== ms) { main.samples = ms; main.dispose(); } airSoft.value = thick && ms ? 1 : 0; if (fog) { fog.k = level.fog; fog.turns = level.rest || few ? 8 : 12; }
  const sh = coarse < 1 ? 512 : light3D ? 1024 : level.sh; if (sun.shadow.mapSize.x !== sh) { sun.shadow.mapSize.setScalar(sh); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
  for (const m of thinning) m.count = Math.max(1, Math.round((m.full ||= m.count) * level.grass)); resize();
}
// A machine with no graphics card draws this in seconds, not milliseconds, and the pacer takes a
// gap that long for a tab coming back. Three of them running and the picture goes coarse at once.
// If it was only the start that was slow, it gets its sharpness back, once
let coarse = 1, crawl = 0, brisk = 0, forgiven = false;
export function crawling(ms) {
  if (document.hidden || asked === 'full') { crawl = 0; return; }
  if (coarse === 1 && !fixed) tier.feed(ms);
  if (coarse === 1) { crawl = ms > 280 ? crawl + (ms > 1000 ? 1.5 : 1) : 0; if (crawl >= 3) { crawl = brisk = 0; roughen(true); } }
  else if (!forgiven) { brisk = ms < 50 ? brisk + 1 : 0; if (brisk > 90) { forgiven = true; roughen(false); } }
}
function roughen(on) { coarse = on ? .36 : 1; dress(); }
export function resize() {
  const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, 2), most = light3D ? 1280 * 720 : level.px, k = Math.min(dpr, Math.sqrt(most / (w * h))) * coarse;
  const W = Math.max(160, Math.round(w * k)), H = Math.max(120, Math.round(h * k)); renderer.setSize(W, H, false); main.setSize(W, H); lensM.uniforms.res.value.set(W, H);
  down.forEach((t, i) => t.setSize(Math.max(2, W >> i + 2), Math.max(2, H >> i + 2))); up.forEach((t, i) => t.setSize(Math.max(2, W >> i + 2), Math.max(2, H >> i + 2))); if (ray) ray.setSize(Math.max(2, W >> 2), Math.max(2, H >> 2));
  if (fog) fog.size(W, H); cam.aspect = w / h; slideUp(raised, true, aside);
}
// two thumbs cover the foot of an upright phone, so the picture is slid up the glass: the
// fight stands above the buttons, and what is under them is only ground
let raised = 0, aside = 0;
export function slideUp(k, again, side = 0) { if (k === raised && side === aside && !again) return; raised = k; aside = side; const w = innerWidth, h = innerHeight, y = h > w * 1.2 || side ? k : 0; if (y || side) cam.setViewOffset(w, h, -Math.round(w * side), Math.round(h * y), w, h); else cam.clearViewOffset(); cam.updateProjectionMatrix(); }
const blit = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(flatS, flat); };
// a second picture, from under the water looking up. Only when the water is over everything
const mirror = LOOK.flood === null ? null : { of: null, rt: target({ depthBuffer: true }), cam: new THREE.PerspectiveCamera(), u: { seen: { value: null }, seenM: { value: new THREE.Matrix4() } } }; if (mirror) mirror.u.seen.value = mirror.rt.texture;
function reflect() {
  const m = mirror.cam, y = LOOK.flood, e = cam.matrixWorld.elements, d = new V3(-e[8], -e[9], -e[10]); if (mirror.rt.width !== main.width >> 1) mirror.rt.setSize(main.width >> 1, main.height >> 1);
  m.position.set(e[12], 2 * y - e[13], e[14]); m.up.set(e[4], -e[5], e[6]); m.lookAt(m.position.x + d.x, m.position.y - d.y, m.position.z + d.z); m.updateMatrixWorld(); m.projectionMatrix.copy(cam.projectionMatrix); m.projectionMatrixInverse.copy(cam.projectionMatrixInverse); mirror.u.seenM.value.multiplyMatrices(m.projectionMatrix, m.matrixWorldInverse);
  mirror.of.visible = false; renderer.setRenderTarget(mirror.rt); renderer.render(scene, m); mirror.of.visible = true;
}
const bounce = !few || thick ? new THREE.WebGLRenderTarget(64, 64, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }) : null, OVER = 26;
if (bounce) { const t = bounce.texture; t.isRenderTargetTexture = false; t.clone = () => t; BACK.map.value = t; }   // one picture for every material: it is not to be copied
const bounceM = bounce && pass(`uniform sampler2D sh; uniform mat4 shM; uniform vec3 at; ${LAND}
  float unpack4(vec4 v){ return dot(v, vec4(255. / 256. / (256. * 256. * 256.), 255. / 256. / (256. * 256.), 255. / 256. / 256., 255. / 256.)); }
  void main(){ float s = 0., w = 0.; vec2 c = at.xy + (u - .5) * at.z; for (int i = 0; i < 24; i++) { float a = float(i) * 2.39996, q = sqrt((float(i) + .5) / 24.), k = 1.2 - q; vec2 p = c + vec2(cos(a), sin(a)) * q * 1.3; vec4 o = shM * vec4(p.x, land(p) + .02, p.y, 1.); vec2 e = abs(o.xy - .5); s += k * (max(e.x, e.y) < .5 && o.z < 1. ? step(o.z - .003, unpack4(texture2D(sh, o.xy))) : .5); w += k; } gl_FragColor = vec4(s / w); }`, { sh: { value: null }, shM: { value: null }, at: { value: BACK.at.value } });
function comeBack() {
  const m = sun.shadow.map, a = BACK.at.value, c = BACK.c.value, T = sun.target.position; if (!m) return; a.x = T.x; a.y = T.z; a.z = OVER; bounceM.uniforms.sh.value = m.texture; bounceM.uniforms.shM.value = sun.shadow.matrix;
  const auto = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; blit(bounceM, bounce); renderer.shadowMap.autoUpdate = auto;
  const k = sun.intensity * _v3.copy(sun.position).sub(T).normalize().y * lens.back; c.x = sun.color.r * .46 * k; c.y = sun.color.g * .33 * k; c.z = sun.color.b * .30 * k;
}
export function shoot(now) {
  sort();
  if (bounce) comeBack();
  if (mirror) reflect();
  const u = lensM.uniforms, tall = Math.tan(cam.fov * Math.PI / 360) / (cam.zoom || 1); u.mz.value.set(scene.fog.near, scene.fog.far, tall * cam.aspect, tall); u.time.value = now; u.drama.value = lens.drama; u.flash.value = lens.flash; u.bars.value = lens.bars; u.paper.value = lens.paper; u.from.value.set(lens.from.x, lens.from.y); _p.set(AIR.sun.x, AIR.sun.y, AIR.sun.z).multiplyScalar(50).add(cam.position).project(cam); u.orb.value.set(_p.x * .5 + .5, _p.y * .5 + .5, _p.z < 1 ? AIR.orb.x * .5 / Math.tan(cam.fov * Math.PI / 360) : 0); u.air.value = [.5, .40, .075, .62][hour];
  if (level.rest && sun.shadow.map) { renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = !(turnN++ & 1); }          // the shadows every other picture
  renderer.setRenderTarget(main); renderer.render(scene, cam); renderer.shadowMap.autoUpdate = true; const auto = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
  if (fog) { const v = fog.draw(cam, main.depthTexture, { near: scene.fog.near, far: scene.fog.far, sunC: _s.setRGB(sun.color.r, sun.color.g, sun.color.b).multiplyScalar(sun.intensity * .085), sunD: _v3.copy(sun.position).sub(sun.target.position).normalize(), lamps }), n = cam.near, f = cam.far; downM.uniforms.vol.value = u.vol.value = v; u.vr.value.set(fog.rt.width, fog.rt.height); u.zp.value.set(n * f, f, f - n); }
  if (down.length) {
    let from = main; down.forEach((t, i) => { downM.uniforms.t.value = from.texture; downM.uniforms.px.value.set((i ? .5 : 1) / from.width, (i ? .5 : 1) / from.height); downM.uniforms.first.value = i ? 0 : 1; blit(downM, t); from = t; });
    for (let i = 2; i >= 0; i--) { upM.uniforms.t.value = from.texture; upM.uniforms.o.value = down[i].texture; upM.uniforms.px.value.set(1 / from.width, 1 / from.height); blit(upM, up[i]); from = up[i]; }
  }
  if (ray) { _p.set(AIR.sun.x, AIR.sun.y, AIR.sun.z).multiplyScalar(50).add(cam.position).project(cam); const off = Math.max(Math.abs(_p.x), Math.abs(_p.y)), k = _p.z < 1 ? shafts * Math.max(0, Math.min(1, (1.7 - off) / .7)) : 0; u.rays.value = k; if (k > .01) { rayM.uniforms.t.value = down[0].texture; rayM.uniforms.c.value.set(_p.x * .5 + .5, _p.y * .5 + .5); rayM.uniforms.wide.value = cam.aspect; rayM.uniforms.r.value = u.orb.value.z; rayM.uniforms.cold.value = AIR.orb.y; rayM.uniforms.jog.value = (now * 60 % 64) | 0; blit(rayM, ray); } }
  blit(lensM, null); renderer.shadowMap.autoUpdate = auto;
}

// Every material has to be built before it can be drawn, and all of them at once is one long frozen
// picture. So they are drawn a kind at a time, very small, behind the loading screen, and the page
// gets to breathe in between: the way home answers, and the first real frame has nothing left to build
export async function warm(say = () => {}) {
  const kinds = new Map(), dot = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false }), px = new Uint8Array(4), breath = () => new Promise(r => { requestAnimationFrame(r); setTimeout(r, 250); });
  renderer.setRenderTarget(dot); renderer.clear();          // it has to exist before it can be read
  // one plain full-size pass, timed: no graphics card, no sense in starting sharp
  let ms = 1e9; downM.uniforms.t.value = down.length ? down[0].texture : null; for (let i = 0; i < 3; i++) { const t = performance.now(); blit(downM, main); renderer.readRenderTargetPixels(dot, 0, 0, 1, 1, px); ms = Math.min(ms, performance.now() - t); } warm.ms = ms; if (ms > (touch ? 90 : 20) && asked !== 'full') roughen(true);          // (an iPad's graphics are still waking up at this point, and look slower than they are)
  await breath();
  scene.traverse(o => { if (!o.material || !o.geometry) return; const k = [].concat(o.material)[0].uuid + (o.isInstancedMesh ? 'i' : o.isSkinnedMesh ? 's' : '') + o.castShadow; if (!kinds.has(k)) kinds.set(k, []); kinds.get(k).push([o, o.layers.mask, o.frustumCulled, o.visible]); });
  const every = [...kinds.values()]; for (const k of every) for (const [o] of k) { o.layers.mask = 0; o.frustumCulled = false; }
  main.viewport.set(0, 0, 8, 8); let t = performance.now(), n = 0;
  for (const k of every) {
    for (const q of k) { q[0].layers.mask = q[1]; q[0].visible = true; } renderer.setRenderTarget(main); renderer.render(scene, cam);
    for (const q of k) { q[0].layers.mask = 0; q[0].visible = q[3]; } renderer.readRenderTargetPixels(dot, 0, 0, 1, 1, px); n++;          // reading one dot back waits until it is really done
    if (performance.now() - t > 24) { say(n / every.length); await breath(); t = performance.now(); }
  }
  // what comes in two has its other half built as well
  { const done = new Set(); for (const p of pairs) { const other = p.near ? p.sound : p.thin, k = other.uuid + !!p.o.isInstancedMesh; if (done.has(k)) continue; done.add(k); const was = p.o.material; p.o.material = other; p.o.layers.mask = 1; renderer.setRenderTarget(main); renderer.render(scene, cam); p.o.layers.mask = 0; p.o.material = was; renderer.readRenderTargetPixels(dot, 0, 0, 1, 1, px); if (performance.now() - t > 24) { await breath(); t = performance.now(); } }
    for (const w of woods.slice(0, 1)) { const v = w.few.visible; w.few.visible = true; w.few.count ||= 1; w.few.layers.mask = 1; renderer.setRenderTarget(main); renderer.render(scene, cam); w.few.layers.mask = 0; w.few.visible = v; w.key = '?'; } }
  for (const k of every) for (const [o, m, f] of k) { o.layers.mask = m; o.frustumCulled = f; }
  main.viewport.set(0, 0, main.width, main.height); if (fog) { fog.update(.1, { wind: _w2.set(0, 0, 0), gale: gale.value }); renderer.readRenderTargetPixels(dot, 0, 0, 1, 1, px); } 
  // and now the real picture, whole, a few times over: what it takes says how much of it this machine should be asked for
  if (!fixed && coarse === 1 && kept < 0 && touch) { const took = []; for (let i = 0; i < 9; i++) { const t = performance.now(); shoot(i / 60); renderer.readRenderTargetPixels(dot, 0, 0, 1, 1, px); took.push(performance.now() - t); if (i > 1 && took[i] > 60) break; if (i % 3 === 2) await breath(); } const late = took.slice(took.length > 5 ? 3 : 1).sort((a, b) => a - b), ms = late[late.length >> 1]; warm.took = ms; const i = begin(levels, tier.at, ms); tier.pick(i); }
  dot.dispose(); await breath();
}

// ---------- surfaces, painted once by the card itself ----------
const GL = `
  float H(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float N(vec2 p, float per){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(H(mod(i, per)), H(mod(i+vec2(1,0), per)), f.x), mix(H(mod(i+vec2(0,1), per)), H(mod(i+vec2(1,1), per)), f.x), f.y); }
  float N2(vec2 p, vec2 per){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(H(mod(i, per)), H(mod(i+vec2(1,0), per)), f.x), mix(H(mod(i+vec2(0,1), per)), H(mod(i+vec2(1,1), per)), f.x), f.y); }
  float F(vec2 p, float per){ float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * N(p, per); p = p * 2. + 17.; per *= 2.; a *= .5; } return s; }
  vec4 V(vec2 p, float per){ vec2 i = floor(p), f = fract(p), at = vec2(0.); float a = 9., b = 9., id = 0.; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 o = vec2(x, y), c = mod(i + o, per), r = o + vec2(H(c), H(c + 71.)) * .8 + .1 - f; float d = length(r); if (d < a) { b = a; a = d; at = r; id = H(c + 19.); } else if (d < b) b = d; } return vec4(a, b - a, id, atan(at.y, at.x)); }
  vec3 leaves(vec2 p, float per, float cut, vec3 under, inout float h, inout float r){ for (int k = 0; k < 3; k++) { vec4 v = V(p + float(k) * 7.37, per); float an = v.w - v.z * 40., d = v.x * sqrt(cos(an) * cos(an) + 6. * sin(an) * sin(an)); float l = smoothstep(.34, .29, d) * step(cut, fract(v.z * 5.3)); vec3 c = mix(vec3(.070, .036, .020), mix(vec3(.095, .068, .032), vec3(.075, .014, .010), step(.86, fract(v.z * 7.))), fract(v.z * 13.)); under = mix(under, c * (.6 + .6 * fract(v.z * 31.)) * (1. - .3 * smoothstep(.05, .0, abs(sin(an)) * v.x)), l); h = mix(h, h + .045, l); r = mix(r, .62, l); } return under; }`;
const SURF = {
  earth: `vec4 S(vec2 q, out float r){ float f = F(q * 6., 6.), g = F(q * 24. + 5., 24.); vec3 c = mix(vec3(.026, .021, .017), vec3(.078, .062, .046), g * .7 + f * .4); c = mix(c, vec3(.030, .040, .018) * (.6 + g), smoothstep(.50, .66, f)); float h = f * .30 + g * .30; r = .93;
    vec4 v = V(q * 30., 30.); float pa = v.w + v.z * 40., p = smoothstep(.40, .27, v.x * (1. + .45 * abs(sin(pa)) + .22 * sin(pa * 3. + v.z * 9.)) / (.45 + .75 * fract(v.z * 17.))) * step(.70, v.z); c = mix(c, vec3(.075, .072, .066) * (.4 + v.z * .8) * (.6 + g), p); h += p * .13; r = mix(r, .66, p); c = leaves(q * 58., 58., .45 + .4 * smoothstep(.62, .40, f), c, h, r); return vec4(c, h); }`,
  flag: `vec4 S(vec2 q, out float r){ vec2 w = q + (vec2(N(q * 8., 8.), N(q * 8. + 31., 8.)) - .5) * .035; vec4 v = V(w * 7., 7.); float e = smoothstep(.02, .10, v.y), g = F(q * 26., 26.), f = F(q * 7. + 3., 7.); vec3 s = mix(vec3(.060, .061, .064), vec3(.118, .116, .112), v.z) * (.45 + 1.0 * g); s = mix(s, vec3(.045, .058, .028), smoothstep(.54, .72, f) * .8);
    vec3 c = mix(mix(vec3(.022, .020, .015), vec3(.035, .046, .020), f) * (.5 + g), s, e); float h = e * (.55 + .16 * v.z) + g * .16; r = mix(.95, .60 + .2 * g, e); c = leaves(q * 52., 52., .62 + .5 * smoothstep(.60, .42, f), c, h, r); return vec4(c, h); }`,
  petals: `vec4 S(vec2 q, out float r){ vec3 c = vec3(0.); float h = 0.; r = .7; for (int k = 0; k < 4; k++) { float per = 46. + float(k) * 9.; vec4 v = V(q * per + float(k) * 7.37, per); float an = v.w - v.z * 40., s = sin(an), co = cos(an); vec2 e = vec2(co, s) * v.x; e.x += .06; float d = length(e * vec2(1., 1.75)) + .10 * smoothstep(.12, .26, e.x) * step(abs(e.y), .05); float l = smoothstep(.36, .32, d); if (l > .5) { float w = fract(v.z * 13.); c = mix(vec3(.62, .36, .41), vec3(.80, .60, .62), w) * (.72 + .5 * fract(v.z * 31.)) * (.75 + .6 * d); c = mix(c, vec3(.34, .15, .15), step(.88, fract(v.z * 7.7))); h = .5 + .5 * fract(v.z * 53.) + .10 * (1. - d); r = .06 + .94 * fract(v.z * 89.); } } if (h == 0.) r = 0.; return vec4(c, h); }`,          // which petal it is, for whoever wants only some of them
  // ropes of it, grown apart and together again, with the dark a hand deep between them
  redbark: `vec4 S(vec2 q, out float r){ float w = N2(q * vec2(4., 3.), vec2(4., 3.)) - .5, w2 = N2(q * vec2(9., 8.) + 3., vec2(9., 8.)) - .5; float a = abs(fract(q.x * 7. + w * 1.9 + w2 * .55) * 2. - 1.), b = abs(fract(q.x * 5. - w * 2.3 + w2 * .7 + .3) * 2. - 1.), f = N2(vec2(q.x * 90. + w * 14., q.y * 9.), vec2(90., 9.)), g = N2(vec2(q.x * 34. + w * 6., q.y * 22.), vec2(34., 22.));
    float rope = min(smoothstep(.02, .50, a), smoothstep(.0, .42, b) * .55 + .45), h = clamp(rope * (.72 + .28 * f) - .16 * smoothstep(.62, .9, g), 0., 1.); vec3 c = mix(vec3(.013, .006, .005), mix(vec3(.135, .042, .025), vec3(.215, .078, .046), f), smoothstep(.12, .85, h)); float old = smoothstep(.50, .72, F(q * 4. + 9., 4.)); c = mix(c, vec3(.112, .088, .078) * (.35 + .8 * h * f), old * .55); r = .96; return vec4(c, h); }`,
  bark: `vec4 S(vec2 q, out float r){ float w = N2(q * vec2(5., 7.), vec2(5., 7.)) * .5; float a = N2(vec2(q.x * 16. + w, q.y * 5.), vec2(16., 5.)), b = N2(vec2(q.x * 38. + w * 2., q.y * 13.), vec2(38., 13.)); float k = 1. - abs(a * 2. - 1.), g = 1. - abs(b * 2. - 1.); float h = 1. - pow(k, 3.) * .8 - pow(g, 4.) * .25; vec3 c = mix(vec3(.018, .014, .012), vec3(.095, .072, .056), h * h) * (.7 + .6 * b); c = mix(c, vec3(.05, .066, .034), smoothstep(.52, .75, F(q * 5., 5.)) * .55 * h); r = .95; return vec4(c, h); }`,
  stone: `vec4 S(vec2 q, out float r){ float f = F(q * 5., 5.), g = F(q * 28., 28.), s = H(floor(q * 300.)); vec3 c = mix(vec3(.070, .072, .074), vec3(.165, .160, .150), g) * (.8 + .35 * s); vec4 v = V(q * 9., 9.); float l = smoothstep(.42, .30, v.x + (g - .5) * .5) * step(.6, v.z); c = mix(c, vec3(.17, .175, .13), l * .6); c = mix(c, vec3(.028, .038, .018), smoothstep(.50, .70, f)); c *= .55 + .7 * N2(q * vec2(30., 2.), vec2(30., 2.)); r = .86; return vec4(c, g * .45 + l * .12 + f * .2); }`,
  wood: `vec4 S(vec2 q, out float r){ float w = N(q * 3., 3.) * .6; float a = N2(vec2(q.x * 22. + w, q.y * 2.), vec2(22., 2.)), b = N2(vec2(q.x * 70. + w * 3., q.y * 5.), vec2(70., 5.)); float k = pow(1. - abs(a * 2. - 1.), 9.); vec3 c = mix(vec3(.040, .032, .027), vec3(.105, .088, .074), b * .6 + a * .4) * (1. - .75 * k); r = .88; return vec4(c, b * .35 + .5 - k * .5); }`,
};
// which petal this is, off the four dots round about: at its edge half of them are nobody
const WHOSE = 'float whose(sampler2D t, vec2 p){ ivec2 n = textureSize(t, 0) - 1, i = ivec2(floor(p * vec2(n + 1) - .5)); return max(max(texelFetch(t, i & n, 0).b, texelFetch(t, i + ivec2(1, 0) & n, 0).b), max(texelFetch(t, i + ivec2(0, 1) & n, 0).b, texelFetch(t, i + 1 & n, 0).b)); }\n';
const made = {};
function surface(name, bump) {
  if (made[name]) return made[name]; const n = light3D ? 512 : 1024, out = [1, 0].map(col => {
    const t = new THREE.WebGLRenderTarget(n, n, { type: THREE.UnsignedByteType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }); t.texture.wrapS = t.texture.wrapT = THREE.RepeatWrapping; t.texture.anisotropy = light3D ? 2 : 8; if (col) t.texture.colorSpace = THREE.SRGBColorSpace;
    const m = pass(`${GL}\n${SURF[name]}\n void main(){ float r, z; vec4 s = S(u, r); ${col ? 'gl_FragColor = vec4(s.rgb, 1.);' : `float e = 1. / ${n}.; float x = S(u + vec2(e, 0.), z).a - S(u - vec2(e, 0.), z).a, y = S(u + vec2(0., e), z).a - S(u - vec2(0., e), z).a; vec3 k = normalize(vec3(-x * ${bump.toFixed(1)}, -y * ${bump.toFixed(1)}, 1.)); gl_FragColor = vec4(k.xy * .5 + .5, r, ${name === 'petals' ? 'step(.25, s.a)' : 's.a'});`} }`, {}); blit(m, t); m.dispose(); return t.texture;
  }); renderer.setRenderTarget(null); return made[name] = out;
}
// Whatever stands around the clearing is cut away, in a fine dither, when it comes
// between the lens and the fight
export const cut = AIR.cut;
// and nothing that grows may stand between the lens and a living man: where each of them is, and whether there is one
export const WHO = new Float32Array(16);
const DITHER = 'fract(dot(floor(mod(gl_FragCoord.xy, 4.)), vec2(.25, .5625)) + .03)';
// To see past something: `thin(k)` takes the share k of it away. Where a dot has four samples it is some of those, and what is
// left is a veil, a quarter of him at its thinnest; where it has one there is nothing for it but to leave out whole dots, in a pattern
export const THIN = `uniform float airSoft; float airThin = 1.; void thin(float k){ float o = ${DITHER}; if (airSoft > .5) { if (k > .95) discard; airThin = min(airThin, k <= 0. ? 1. : max(1. - k, .31) + (o - .5) * .1); } else if (o < k) discard; }\n`;
export function thinned(m, sh) { sh.uniforms.airSoft = airSoft; sh.fragmentShader = (thick ? '#define SNIPPED\n' : '') + THIN + (thick ? sh.fragmentShader.replace('#include <opaque_fragment>', `gl_FragColor = vec4(outgoingLight, ${m.alphaTest ? 'diffuseColor.a * ' : ''}airThin);`) : sh.fragmentShader); }
export const veiled = m => { m.alphaToCoverage = thick; return m; };
// A leaf cut out of a picture is there or it is not, and at the edge that is a staircase. Here the edge is one dot
// wide, whatever the distance, and the four samples each dot has are shared out over it
const SNIP = '{ float a = clamp((diffuseColor.a - alphaTest) / max(fwidth(diffuseColor.a), .0001) + .5, 0., 1.); if (a < .03) discard; diffuseColor.a = a; }', sheer = sh => { if (thick) sh.fragmentShader = sh.fragmentShader.replace('#include <alphatest_fragment>', SNIP); };
export function snipped(m) { m.alphaToCoverage = thick; m.onBeforeCompile = sh => { sheer(sh); thinned(m, sh); }; m.customProgramCacheKey = () => 'snipped'; return m; }
// A dot that might be left out has to be painted before anybody knows whether it hides what is behind it, and on a tablet or a
// phone that means the whole wood is painted, trunk behind trunk behind trunk. So everything solid comes in two: one that can be
// seen past, for when it stands close to the lens, and `sound`, which hides what it hides, for the rest of the time. See `sort`
function ofPlace(m, more, sound = false) {
  const whole = !!(more && more.whole); if (!sound && !whole && !m.alphaTest && !m.transparent) { m.sound = ofPlace(m.clone(), more, true); }
  if (!m.transparent && !whole && !sound) veiled(m); if (sound) m.alphaToCoverage = false;
  m.onBeforeCompile = sh => {
    sh.uniforms.airWho = { value: WHO }; sh.fragmentShader = 'uniform vec4 airWho[4];\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', whole || sound ? '' : `#include <clipping_planes_fragment>
      if (vFogW.y > land(vFogW.xz) + .25 && airCut.x > 0.) thin(clamp((airCut.x + 1.1 - vFogDepth) / 1.1, 0., 1.));
      if (vFogW.y > land(vFogW.xz) + .22) for (int i = 0; i < 4; i++) { if (airWho[i].w < .5) continue; vec3 to = airWho[i].xyz - cameraPosition, me = vFogW - cameraPosition; float L = length(to), al = dot(me, to) / L; if (al < L + .1) thin(clamp((1.08 - length((me - to * al / L) * vec3(1., .82, 1.))) / .62, 0., 1.)); }`)
      .replace('#include <roughnessmap_fragment>', m.normalMap ? 'vec4 nr = texture2D(normalMap, vNormalMapUv); float roughnessFactor = roughness * nr.z;' : 'float roughnessFactor = roughness;')
      .replace('vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;', '').replace('#include <normal_fragment_maps>', m.normalMap ? 'vec3 mapN = vec3(nr.xy * 2. - 1., 0.); mapN.z = sqrt(max(.05, 1. - dot(mapN.xy, mapN.xy))); normal = normalize(tbn * mapN);' : '');
    if (more) more(sh); if (m.alphaTest) sheer(sh); if (!whole && !sound) thinned(m, sh);
    if (LOOK.snow && !(more && more.whole)) sh.fragmentShader = sh.fragmentShader.replace('#include <lights_physical_fragment>', `{ float un = (vec4(normal, 0.) * viewMatrix).y; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.66, .70, .78), smoothstep(.42, .72, un + (aN(vFogW * 5.) - .5) * .5) * .94); }\n#include <lights_physical_fragment>`);
  }; m.customProgramCacheKey = () => (sound ? 'sound-' : '') + (m.normalMap ? 'place-n' : 'place') + (m.alphaTest ? '-cut' : '') + (more ? more.key : ''); return m;
}
const mat = (name, bump, o = {}, more) => { const [map, normalMap] = surface(name, bump); return ofPlace(new THREE.MeshStandardMaterial({ map, normalMap, roughness: 1, metalness: 0, ...o }), more); };
const plain = (o, more) => ofPlace(new THREE.MeshStandardMaterial({ roughness: .9, ...o }), more);

// ---------- light ----------
export const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1), sun = new THREE.DirectionalLight(0xffffff, 3), rim = new THREE.DirectionalLight(0xffffff, 1); scene.add(hemi, sun, sun.target, rim, rim.target);
sun.castShadow = true; sun.shadow.mapSize.setScalar(few ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 44 }); sun.shadow.bias = -.0007; sun.shadow.normalBias = .025; sun.shadow.radius = 2.2;
const lamps = [0, 1].map(() => { const l = new THREE.PointLight(0xff9448, 0, 9, 1.8); scene.add(l); return l; });
// The hours. Fog, the glow in it, sky, ground, key light, its height, how thick the low layer lies
const PHASES = [
  { fog: 0x8e9294, glow: [.34, .33, .31], sky: 0xb4bcc4, gnd: 0x453f3a, hemi: 1.0, sun: 0xfff0e2, sunI: 3.4, el: .74, az: .8, rim: 0xb8ccec, rimI: 1.0, low: .60, near: 6.4, far: 48, exp: 1.0, tint: [1, 1, 1], lamp: 6, disc: [2.1, 2.0, 1.9], size: .050, high: [.08, .08], ray: .3 },
  { fog: 0x6c5f68, glow: [.56, .25, .17], sky: 0xa08ca4, gnd: 0x3c2c2c, hemi: 1.0, sun: 0xffb07c, sunI: 6.0, el: .46, az: .72, rim: 0xa8b6ec, rimI: 1.5, low: .66, near: 6.0, far: 46, exp: 1.04, tint: [1.01, .99, .99], lamp: 15, disc: [1.75, .085, .055], size: .074, high: [.075, .005], ray: 1.15 },
  { fog: 0x2c3947, glow: [.20, .28, .40], sky: 0x6f86ac, gnd: 0x1c1e26, hemi: .95, sun: 0xc4d4f8, sunI: 4.8, el: .78, az: .62, rim: 0x90a8f0, rimI: 1.8, low: .70, near: 5.8, far: 44, exp: 1.22, tint: [.98, 1, 1.02], lamp: 30, disc: [1.75, 1.95, 2.25], size: .058, high: [.020, .085], ray: .85 },
  { fog: 0x8a7460, glow: [.80, .42, .16], sky: 0xc0ac98, gnd: 0x4a3a2c, hemi: .95, sun: 0xffbe72, sunI: 7.6, el: .38, az: .56, rim: 0xb8c8f4, rimI: 1.6, low: .60, near: 6.4, far: 48, exp: 1.0, tint: [1.02, 1, .97], lamp: 8, disc: [3.6, 1.18, .20], size: .080, high: [.020, .070], ray: 1.25 },
].map(p => ({ ...p, ...LOOK.air }));
const now = {}, col = k => now[k] ||= new THREE.Color(); let hour = 1, snap = true, high = .35;
export const VIEW = { yaw: Math.PI };
const VIEWS = [Math.PI, 0, 1.07, -2.33];                    // the gates, the hall, the graves, the bamboo
// `along` is how much of the act is behind you: the red sun goes down through the first, the
// moon climbs through the second, and in the third it gets light
export function setPhase(i, instant, along = .35) { hour = i; high = along; if (instant) snap = true; }
const BESIDE = [.03, .42, .10, .16]; let view = 0;           // so that it is never quite behind the roof
export function setView(i) { view = i % 4; VIEW.yaw = VIEWS[view]; snap = true; }
// something for steel and wet stone to look at: the fog, and the light in it
let pm = null, envRT = null, envFor = ''; const envS = new THREE.Scene(), envM = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { f: { value: new THREE.Color() }, s: { value: new V3() }, g: { value: new V3() } }, vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 p; uniform vec3 f, s, g; void main(){ vec3 d = normalize(p); float k = max(dot(d, normalize(s)), 0.); gl_FragColor = vec4(mix(f * .16, f * mix(1.15, .55, smoothstep(0., .9, d.y)), smoothstep(-.10, .06, d.y)) + g * (pow(k, 5.) * 1.3 + pow(k, 60.) * 9.), 1.); }' }); envS.add(new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), envM));
function relight() {
  const key = `${hour}/${VIEW.yaw}`; if (key === envFor) return; envFor = key; const P = PHASES[hour]; envM.uniforms.f.value.setHex(P.fog); envM.uniforms.g.value.set(...P.glow); envM.uniforms.s.value.set(AIR.sun.x, AIR.sun.y, AIR.sun.z);
  pm ||= new THREE.PMREMGenerator(renderer); const next = pm.fromScene(envS, .02); if (envRT) envRT.dispose(); envRT = next; scene.environment = next.texture;
}

// ---------- the sky is the same fog ----------
const dome = new THREE.Mesh(new THREE.SphereGeometry(60, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { fogColor: { value: scene.fog.color }, airSun: { value: AIR.sun }, airGlow: { value: AIR.glow }, airLow: { value: AIR.low }, airCut: { value: AIR.cut }, airDisc: { value: AIR.disc }, airOrb: { value: AIR.orb } },
  vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `uniform vec3 fogColor; varying vec3 p; ${AIRF}
  void main(){ vec3 d = normalize(p); vec3 c = airColor(fogColor, d); c *= .94 + .12 * aN(vec3(d.xz * 3.2 / (.35 + abs(d.y)) + airLow.z * .05, airLow.z * .03));
    c = shine(c, d, 1.); gl_FragColor = vec4(c, 1.); }` })); dome.renderOrder = -5; dome.frustumCulled = false; scene.add(dome);

// ---------- the lie of the land ----------
// One small formula, written twice: here for whoever stands on it, and in the shaders
// for whatever falls on it. A hollow between low banks, a worn path, a pond.
const sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export function ground(x, z) {
  const r = Math.hypot(x, z), p = Math.abs(x + Math.sin(z * .16) * .7), lane = 1 - sm(1.5, 3.6, p);
  let h = (.17 * Math.sin(x * .41 + 1.1) * Math.cos(z * .36 - .5) + .10 * Math.sin(x * .74 - z * .52 + 2) + .045 * Math.sin(z * 1.2 + x * .5)) * (1 - .55 * lane);
  h += sm(13.8, 22, r) * (1.25 + .55 * Math.sin(x * .23 + z * .11) + .4 * Math.cos(z * .27 - x * .16)) * sm(2.4, 7, p);
  const k = 1 - sm(3.4, 6.6, Math.hypot((x + 13.4) * .92, z + 12.7)); return h + (-.75 - h) * k;
}
export const WATER = -.30, POND = { x: -13.4, z: -12.7 };

// ---------- building ----------
const GROVE = Array.from({ length: 8 }, () => new V3()); let planted = 0;      // where the cherry trees stand, and how far each one drops: the petals lie thickest there
export const COLS = []; const TRUNKS = [0, 19.4, 2.4];                                     // round things nobody can walk through
// what stands together is drawn together: the middle, and six ways out from it
const quarters = l => { const out = Array.from({ length: 7 }, () => []); for (const g of l) { g.computeBoundingBox(); const b = g.boundingBox, x = (b.min.x + b.max.x) / 2, z = (b.min.z + b.max.z) / 2; out[Math.hypot(x, z) < 5 ? 6 : Math.min(5, (Math.atan2(x, z) / 6.2832 + .5) * 6 | 0)].push(g); } return out.filter(a => a.length); };
const heaps = new Map(), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), EU = new THREE.Euler(), ONE = new V3(1, 1, 1); let lift = 0; const stand = (x, z) => { lift = ground(x, z); };
function place(m, g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = ONE) { if (g.index) g = g.toNonIndexed(); g.applyMatrix4(M4.compose(new V3(x, y + lift, z), Q.setFromEuler(EU.set(rx, ry, rz, 'YXZ')), s)); if (!heaps.has(m)) heaps.set(m, []); heaps.get(m).push(g); return g; }
// a box whose picture is the right size on every side
function slab(w, h, d, k = .7, bend) { const g = new THREE.BoxGeometry(w, h, d, bend ? 14 : 1, 1, 1), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, o = R(0, 3); for (let i = 0; i < p.count; i++) { if (bend) p.setY(i, p.getY(i) + bend(p.getX(i) / w * 2)); const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), a = Math.abs(n.getX(i)) > .5 ? [Z, Y] : Math.abs(n.getY(i)) > .5 ? [Z, X] : [X, Y]; u.setXY(i, a[0] * k + o, a[1] * k + o); } if (bend) g.computeVertexNormals(); return g; }
function pole(r0, r1, h, n = 10, k = .5, rows = 3, knob = 0) { const g = new THREE.CylinderGeometry(r1, r0, h, n, rows).translate(0, h / 2, 0), p = g.attributes.position, u = g.attributes.uv, o = R(0, 3), round = Math.max(1, Math.round(r0 * 6.3 * k)); if (knob) { for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), f = 1 + knob * Math.sin(a * 3 + p.getY(i) * 2 + o); p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f); } g.computeVertexNormals(); } for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * round, u.getY(i) * h * k + o); return g; }
// wood that grew: a tube through points, thick here and thin there
export function limb(P, rad, n = 6, k = .5) {
  const pos = [], nor = [], uv = [], idx = [], t = new V3(), a = new V3(), b = new V3(), up = new V3(.3, .2, 1).normalize(), o = R(0, 3), wrap = Math.max(1, Math.round(rad[0] * 6.3 * k)); let run = 0;
  P.forEach((p, i) => { t.subVectors(P[Math.min(i + 1, P.length - 1)], P[Math.max(i - 1, 0)]).normalize(); a.crossVectors(t, up).normalize(); b.crossVectors(t, a); if (i) run += p.distanceTo(P[i - 1]);
    for (let j = 0; j <= n; j++) { const w = j / n * 6.2832, c = Math.cos(w), s = Math.sin(w), r = rad[i] * (1 + .13 * Math.sin(w * 3 + i * 1.7 + o)); pos.push(p.x + (a.x * c + b.x * s) * r, p.y + (a.y * c + b.y * s) * r, p.z + (a.z * c + b.z * s) * r); nor.push(a.x * c + b.x * s, a.y * c + b.y * s, a.z * c + b.z * s); uv.push(j / n * wrap, run * k + o); if (i && j) { const q = (i - 1) * (n + 1) + j - 1; idx.push(q, q + 1, q + n + 1, q + 1, q + n + 2, q + n + 1); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
const stone = mat('stone', 26), wood = mat('wood', 20), old = mat('wood', 20, { color: 0xc4574a }), bark = mat('bark', 26, { color: 0xd8c8c4 }), BARK = bark, flame = new THREE.MeshBasicMaterial({ color: new THREE.Color(5.5, 2.3, .75), fog: false }), paper = plain({ color: 0xb9b2a4, side: THREE.DoubleSide }, Object.assign(sh => { sh.uniforms.sway = sway; sh.uniforms.gale = gale; sh.vertexShader = `uniform float sway; uniform vec4 gale; ${BEND}\n` + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float d = uv.y * .115, w = front(position.xz), a = sin(sway * 1.8 + position.x * 1.3 + position.z * .9 - uv.y * .5) + .45 * sin(sway * 4.7 + position.x * 3. - uv.y * .9); transformed.xz += vec2(.7, .45) * a * d * .20 + gale.xy * w * d * 1.5; transformed.y += w * d * .5; }'); }, { key: 'shide' })), straw = mat('wood', 20, { color: 0xffe2a8 }), steel = plain({ color: 0x6d6a68, metalness: .8, roughness: .5 }), rag = plain({ color: 0x5a1613, side: THREE.DoubleSide });

{ // ---- the ground: earth, moss where it is damp, water where it dips, and petals over all of it
  const rings = [], n = few ? 96 : 144; for (let r = 0; r < 16; r += few ? .42 : .28) rings.push(r); for (let r = 16; r < 60; r *= 1.07) rings.push(r);
  const pos = [], uv = [], idx = [], at = (r, a) => { const x = Math.sin(a) * r, z = Math.cos(a) * r, lump = (Math.sin(x * 3.1 + z * 1.7) * Math.sin(z * 2.7 - x * 1.3) * .022 + Math.sin(x * 6.3) * Math.sin(z * 5.7) * .010); pos.push(x, ground(x, z) + lump - .012, z); uv.push(x / 5.2, z / 5.2); };
  rings.forEach((r, i) => { for (let j = 0; j < n; j++) at(r, (j + (i % 2) * .5) / n * Math.PI * 2); if (i) for (let j = 0; j < n; j++) { const a = (i - 1) * n + j, b = (i - 1) * n + (j + 1) % n, c = i * n + j, d = i * n + (j + 1) % n; if (i % 2) idx.push(a, c, b, b, c, d); else idx.push(a, c, d, a, d, b); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); { const N = g.attributes.normal; if (N.getY(5000) < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]; g.setIndex(idx); g.computeVertexNormals(); } }
  const [petC, petN] = surface('petals', 14), wet = sh => {
    Object.assign(sh.uniforms, { petC: { value: petC }, petN: { value: petN }, soak: SOAK, grove: { value: GROVE } });
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', `${WHOSE} uniform sampler2D petC, petN; uniform vec3 grove[8]; uniform float soak; float gWet, gPool; vec4 gNr;
      void main() { vec2 gw = vFogW.xz; float gy = vFogW.y, gr = length(gw), lane = 1. - smoothstep(1.3, 2.9, abs(gw.x + sin(gw.y * .16) * .7));`)
      .replace('#include <map_fragment>', `vec4 eC = texture2D(map, vMapUv), eN = texture2D(normalMap, vNormalMapUv); vec2 pu = vMapUv * 1.31 + .37; vec4 pC = texture2D(petC, pu), pN = texture2D(petN, pu); vec4 qC = texture2D(petC, vMapUv.yx * .83 + .11); float who = whose(petN, pu), qm = smoothstep(.0, .15, qC.r);
        float big = aN(vec3(gw * .21, 7.)), mid = aN(vec3(gw * .62, 2.)), fine = aN(vec3(gw * 2.3, 4.));
        // moss off the path, bare earth on it
        float moss = smoothstep(.40, .62, mid * .55 + big * .45 + .16 * smoothstep(10., 15., gr) - lane * .30); diffuseColor.rgb *= mix(eC.rgb * (.75 + .5 * big), vec3(.030, .046, .014) * (.55 + 1.3 * fine) * (.6 + 8. * eC.g), moss * .82); gNr = eN; gNr.z = mix(gNr.z, .96, moss);
        // rain stands in the hollows
        gWet = smoothstep(-.02, -.17, gy + (fine - .5) * .05) * (1. - moss * .5) * smoothstep(-.29, -.24, gy); // water lies level: its edge follows the lie of the ground and not every grain of it, and is never finer than the picture
        float bed = texture2D(normalMap, vNormalMapUv, 3.).a - gWet * .62, brim = fwidth(bed) * 1.6; float pool = smoothstep(.13 + brim, .03 - brim, bed); diffuseColor.rgb *= 1. - .5 * gWet; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.012, .013, .013), pool); float shore = smoothstep(.10, -.10, gy + .16); diffuseColor.rgb *= 1. - .45 * shore * smoothstep(12., 13., gr);
        // petals lie where the wind leaves them: in long drifts, thick under the trees, trodden thin on the path
        float drift = aN(vec3(gw.x * .34 + gw.y * .12, gw.y * .75 - gw.x * .2, 3.)) * .6 + mid * .25 + fine * .15 + .14 * smoothstep(8., 14., gr) - .13 * lane + .10 * smoothstep(.0, -.12, gy); float under = 0.; for (int i = 0; i < 8; i++) under = max(under, step(.1, grove[i].z) * (1. - smoothstep(.25, 1.1, distance(gw, grove[i].xy) / max(grove[i].z, .1) + (mid - .5) * .5))); drift += .24 * under; float dust = smoothstep(.40, .72, drift), few = smoothstep(.20, .60, drift);
        ${LOOK.snow ? 'float sn = smoothstep(.22, .46, drift + .22 - .10 * lane + (fine - .5) * .3) * (1. - pool); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.60, .65, .74) * (.82 + .30 * fine), sn); gNr.xy = mix(gNr.xy, vec2(.5) + (vec2(aN(vec3(gw * 6., 1.)), aN(vec3(gw * 6., 9.))) - .5) * .12, sn); gNr.z = mix(gNr.z, .80, sn); few *= .55; dust *= smoothstep(.50, .70, drift);' : ''}
        ${LOOK.ink ? 'diffuseColor.rgb = mix(vec3(.50), diffuseColor.rgb, .10 + .35 * smoothstep(.55, .75, big)); pool *= .6;' : ''}
        if (soak > .01) { pool = max(pool, smoothstep(.42, .16, eN.a) * .8 * soak); gWet = max(gWet, .55 * soak); diffuseColor.rgb *= 1. - .38 * soak; }
        // a petal is there or it is not, all of it, and its edge is as fine as the picture. (A random number read off a blurred picture is a different one at every dot of the edge: that was the glitter)
        float shows = smoothstep(-.02, .02, few * .75 - 1. + who), lies = max(pN.a, qm * smoothstep(.02, .25, dust)), pet = max(pN.a * shows, lies * dust * smoothstep(.28, .52, pN.a * (.35 + .35 * who) + dust * .55)); vec3 pk = mix(pC.rgb, qC.rgb + pC.rgb * .3, dust * .45) / max(lies, .22);
        // further off they are too small to count: there it is a colour, and not a thousand dots of it
        vec2 pfx = dFdx(pu), pfy = dFdy(pu); float many = smoothstep(.20, .85, sqrt(max(dot(pfx, pfx), dot(pfy, pfy))) * 62.); pet = mix(pet, clamp(.86 * dust + .30 * few, 0., .92) * (.72 + .5 * fine), many); pk = mix(pk, vec3(.50, .31, .35) * (.72 + .55 * mid), many * .9);${LOOK.fallen ? ` pk = dot(pk, vec3(.42)) * ${f3(LOOK.fallen)} * (.6 + .8 * fract(who * 9.7)) * mix(vec3(1.), vec3(1.05, 1.9, 1.2), step(.72, fract(who * 3.3)) * ${LOOK.leaf ? '1.' : '0.'});` : ''}
        diffuseColor.rgb = mix(diffuseColor.rgb, pk * (1. - .35 * gWet) * (.7 + .5 * big), pet * .94); gNr.xy = mix(gNr.xy, mix(pN.xy, vec2(.5), many * .85), pet * .8); gNr.z = mix(gNr.z, .70, pet); gPool = pool * (1. - pet); gWet = max(gWet * .4, pool) * (1. - pet);`)
      .replace('vec4 nr = texture2D(normalMap, vNormalMapUv); float roughnessFactor = roughness * nr.z;', 'vec4 nr = gNr; nr.xy = mix(nr.xy, vec2(.5), max(smoothstep(.35, .9, gWet), smoothstep(0., .2, gPool))); float roughnessFactor = mix(nr.z, .06, max(smoothstep(.2, .85, gWet), smoothstep(0., .2, gPool)));')
      // what the water shows is as bright as there is water in the dot
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n{ float k = mix(1., gPool, smoothstep(0., .02, gPool)); reflectedLight.directSpecular *= k; reflectedLight.indirectSpecular *= k; }');
  }; wet.key = 'wet'; wet.whole = true;
  const m = new THREE.Mesh(g, mat('earth', 22, {}, wet)); m.receiveShadow = true; scene.add(m);
  // ---- the pond: still, black, and paler with every petal that lands on it
  const pond = new THREE.Mesh(LOOK.flood === null ? new THREE.CircleGeometry(8.5, 48).rotateX(-Math.PI / 2).translate(-13.4, WATER, -12.7) : new THREE.CircleGeometry(30, 64).rotateX(-Math.PI / 2).translate(0, LOOK.flood, 0), ofPlace(new THREE.MeshStandardMaterial({ color: 0x0b0e0e, roughness: .05, metalness: 0, envMapIntensity: 1.6 }), Object.assign(sh => { sh.uniforms.petC = { value: petC }; sh.uniforms.petN = { value: petN };
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', WHOSE + 'uniform sampler2D petC, petN; float raft;\nvoid main() { vec2 gw = vFogW.xz; ').replace('#include <map_fragment>', `vec2 fl = gw + vec2(aN(vec3(gw * .3, airLow.z * .02)), aN(vec3(gw * .3 + 9., airLow.z * .02))) * 1.6; vec2 pu = fl * .30; vec4 pC = texture2D(petC, pu), pN = texture2D(petN, pu); float who = whose(petN, pu); pC.rgb /= max(pN.a, .22); float dr = aN(vec3(fl * vec2(.42, .75), airLow.z * .012)) * .75 + aN(vec3(fl * 1.7, 1.)) * .25 + ${LOOK.flood === null ? '.22 * smoothstep(3.6, 6.2, length(gw + vec2(13.4, 12.7)))' : '.06 * smoothstep(7., 13., length(gw)) - .15'}; raft = smoothstep(.2, .8, pN.a) * smoothstep(-.02, .02, smoothstep(.30, .66, dr) - 1. + who + .02); diffuseColor.rgb = mix(diffuseColor.rgb, ${LOOK.fallen ? `dot(pC.rgb, vec3(.42)) * ${f3(LOOK.fallen)}` : 'pC.rgb * 1.1'}, raft);`)
      .replace('float roughnessFactor = roughness;', 'float roughnessFactor = mix(roughness, .7, raft);').replace('#include <normal_fragment_maps>', 'normal = normalize(normal + mat3(viewMatrix) * vec3(aN(vec3(gw * 2.1, airLow.z * .35)) - .5, 0., aN(vec3(gw * 2.1 + 7., airLow.z * .35)) - .5) * .05 * (1. - raft));');
    if (mirror) { Object.assign(sh.uniforms, mirror.u); sh.fragmentShader = 'uniform sampler2D seen; uniform mat4 seenM;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', 'vec3 wn = normalize((vec4(normal, 0.) * viewMatrix).xyz), sv = normalize(cameraPosition - vFogW); vec4 sp = seenM * vec4(vFogW, 1.); vec3 im = texture2D(seen, sp.xy / sp.w * .5 + .5 + wn.xz * .55).rgb; totalEmissiveRadiance += im * mix(.42, .95, pow(1. - max(sv.y, 0.), 3.)) * (1. - raft); diffuseColor.rgb *= mix(.25, 1., raft);'); }
  }, { key: 'pond', whole: true }))); pond.receiveShadow = true; scene.add(pond); if (mirror) mirror.of = pond;
}
{ // ---- worn stones, set by hand and heaved by roots since. Each is a thing with an edge
  const got = []; const flag = (x, z, r, sink) => {
    const n = 5 + (rnd() * 4 | 0), a0 = R(0, 6.3), P = Array.from({ length: n }, (_, i) => { const a = a0 + (i + R(-.26, .26)) / n * 6.283, q = r * R(.80, 1.08); return [Math.sin(a) * q, Math.cos(a) * q]; }), pos = [], uv = [], u0 = R(0, 5), v0 = R(0, 5), k = .55, T = (...v) => { for (const p of v) { pos.push(...p); uv.push(p[0] * k + u0, p[2] * k + v0 + p[1]); } };
    for (let i = 0; i < n; i++) { const p = P[i], q = P[(i + 1) % n], s = .90, e = .018; const A = [p[0] * s, 0, p[1] * s], B = [q[0] * s, 0, q[1] * s], C0 = [p[0], -e, p[1]], D = [q[0], -e, q[1]], E = [p[0] * 1.03, -.13, p[1] * 1.03], F = [q[0] * 1.03, -.13, q[1] * 1.03]; T([0, .004, 0], A, B, A, C0, D, A, D, B, C0, E, F, C0, F, D); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    stand(x, z); const e = .3, gx = (ground(x + e, z) - ground(x - e, z)) / (2 * e), gz = (ground(x, z + e) - ground(x, z - e)) / (2 * e); place(stone, g, x, .022 - sink, z, Math.atan(gz) + R(-.035, .035), 0, -Math.atan(gx) + R(-.035, .035)); };
  const lay = (x, z, keep) => { const r = R(.24, .50); if (got.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] + r * .92)) return; if (rnd() > keep) return; got.push([x, z, r]); flag(x, z, r, rnd() < .2 ? R(.01, .035) : 0); };
  for (let i = 0; i < 5200; i++) { const z = R(-30, 15), w = R(-1.75, 1.75); lay(w - Math.sin(z * .16) * .7, z, 1 - .55 * Math.abs(w) / 1.75 - (Math.abs(z) < 8 ? .12 : 0)); }
  for (let i = 0; i < 900; i++) { const a = R(0, 6.283), r = 5.4 * Math.sqrt(rnd()); lay(Math.sin(a) * r, Math.cos(a) * r, .34); }
}
function rock(x, z, s, flat = .62, sink = .2) { const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position, u = g.attributes.uv, o = R(0, 9), v = new V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const f = 1 + .20 * Math.sin(v.x * 2.3 + o) * Math.sin(v.y * 2.9 + o * 2) + .13 * Math.sin(v.z * 4.1 - o) * Math.cos(v.x * 3.7 + o) + .05 * Math.sin(v.y * 9 + v.x * 7 + o); p.setXYZ(i, v.x * f, v.y * f * flat, v.z * f * .85); u.setXY(i, (v.x + v.z * .4) * s * .7 + o, (v.y + v.z * .7) * s * .7); } g.computeVertexNormals(); stand(x, z); place(stone, g, x, s * (flat - sink) * .55, z, R(-.1, .1), R(0, 6), R(-.1, .1), new V3(s, s, s)); }
for (const [x, z, s] of [[7.6, -8.4, .62], [8.5, -8.0, .36], [-6.6, 9.6, .55], [-11.4, 2.9, .7], [-11.9, 3.9, .4], [11.7, -2.6, .55], [5.9, 11.2, .5]]) { rock(x, z, s); COLS.push({ x, z, r: s * .95 }); }
for (let i = 0; i < 60; i++) { const a = R(0, 6.283), r = R(14.6, 24), x = Math.sin(a) * r, z = Math.cos(a) * r; if (Math.abs(x) < 3.2 || z > 13 && Math.abs(x) < 9) continue; rock(x, z, R(.25, 1.15), R(.5, .8)); }
for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283 + R(-.1, .1), r = R(4.9, 5.7); rock(-13.4 + Math.sin(a) * r / .92, -12.7 + Math.cos(a) * r, R(.2, .6), R(.5, .75), .1); }

export const homes = [], HOLLOWS = [], GAPS = [], PLUMES = { at: [], cut: null };                                            // where a lantern burns
function lantern(x, z, s = 1, lit = true, yaw = R(-.15, .15)) {
  stand(x, z); const tilt = R(-.035, .035), at = (g, y, ry = 0) => place(stone, g, x - tilt * y * s, y * s, z, 0, yaw + ry, tilt, new V3(s, s, s));
  at(new THREE.CylinderGeometry(.34, .42, .30, 6), .03); at(new THREE.CylinderGeometry(.24, .33, .12, 6), .22); at(pole(.125, .105, .72, 10, 1), .26); at(new THREE.CylinderGeometry(.27, .15, .14, 6), 1.04);
  for (let i = 0; i < 6; i++) { const a = yaw + (i + .5) * Math.PI / 3; place(stone, slab(.055, .27, .055), x + Math.sin(a) * .185 * s, 1.24 * s, z + Math.cos(a) * .185 * s, 0, a, 0, new V3(s, s, s)); }
  const roof = new THREE.CylinderGeometry(.07, .40, .26, 6, 3), p = roof.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / .26 + .5, k = Math.hypot(p.getX(i), p.getZ(i)); p.setY(i, p.getY(i) + (k > .3 ? .05 : 0)); const f = 1 - .22 * Math.sin(y * Math.PI); p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f); } roof.computeVertexNormals(); at(roof, 1.52); at(new THREE.SphereGeometry(.075, 8, 6).scale(1, 1.35, 1), 1.71);
  if (lit) homes.push(Object.assign(new V3(x, lift + 1.26 * s, z), { s }));
  COLS.push({ x, z, r: .36 * s });
}
for (const [x, z, s, lit] of [[-3.3, -10.9, 1.06, 1], [3.3, -10.9, 1.06, 1], [-2.7, -17.6, 1.1, 1], [2.9, -21.4, 1.1, 1], [-2.7, 12.3, 1.12, 1], [2.7, 12.3, 1.12, 1], [11.0, 6.9, .95, 1], [12.6, 2.6, .9, 0], [-10.4, -6.6, 1, 1], [-12.6, 6.6, .95, 0]]) lantern(x, z, s, !!lit);

// folded paper, hung where something should not cross
export const GATE = { z: -12.7, s: 1.14 };                    // the only one there is, where the path goes in under the trees
const strip = (i, s) => { const g = new THREE.PlaneGeometry(.10 * s, .13 * s), u = g.attributes.uv; for (let k = 0; k < u.count; k++) u.setY(k, (i + 1.1 - u.getY(k)) * s); return g; };      // each strip knows how far down it hangs
function shide(p, yaw, s = 1) { for (let i = 0; i < 4; i++) place(paper, strip(i, s), p.x + Math.cos(yaw) * (i % 2 ? .035 : -.035) * s, p.y - (.13 + i * .115) * s, p.z - Math.sin(yaw) * (i % 2 ? .035 : -.035) * s, i % 2 ? .35 : -.35, yaw, .05); }
{ // ---- the gates down the path, old paint gone to rust
  const gate = (z, s, lean = 0) => { const w = 2.5 * s, h = 4.3 * s; stand(0, z); for (const k of [-1, 1]) { place(old, pole(.20 * s, .165 * s, h + .3, 14, .5), k * w, -.3, z, 0, 0, k * .035 + lean); place(stone, new THREE.CylinderGeometry(.27 * s, .34 * s, .5 * s, 10), k * w, .12 * s, z); COLS.push({ x: k * w, z, r: .32 * s }); }
    const up = x => .20 * s * x * x * Math.abs(x); place(old, slab(w * 2 + 2.0 * s, .30 * s, .38 * s, .5, up), 0, h + .12 * s, z, 0, 0, lean); place(wood, slab(w * 2 + 2.3 * s, .12 * s, .52 * s, .5, up), 0, h + .34 * s, z, 0, 0, lean); place(old, slab(w * 2 + .9 * s, .20 * s, .17 * s, .5), 0, h - .72 * s, z, 0, 0, lean); place(old, slab(.24 * s, .62 * s, .14 * s, .5), 0, h - .32 * s, z, 0, 0, lean);
    const c = new THREE.CatmullRomCurve3(Array.from({ length: 7 }, (_, i) => { const u = i / 6; return new V3(-w + 2 * w * u, h - .78 * s - .34 * Math.sin(u * Math.PI), z); })); place(straw, new THREE.TubeGeometry(c, 20, .075 * s, 7)); for (const u of [.25, .5, .75]) shide(c.getPoint(u), 0); };
  gate(GATE.z, GATE.s, .008);
}
{ // ---- the graves, up the bank
  for (let i = 0; i < 26; i++) { const a = 1.07 + R(-.46, .46), r = R(14.4, 19.5), x = Math.sin(a) * r, z = Math.cos(a) * r, h = R(.55, 1.15), t = R(-.12, .12), ry = a + Math.PI + R(-.3, .3); stand(x, z); place(stone, slab(.56, .3, .5), x, .02, z, 0, ry, 0); place(stone, slab(.40, .14, .36), x, .23, z, 0, ry, 0); place(stone, slab(.25, h, .23), x, .3 + h / 2, z, t, ry, t * .7); if (rnd() < .55) for (let k = 0; k < 1 + rnd() * 3; k++) place(wood, slab(.075, R(1.2, 1.9), .014), x + Math.sin(ry + 3.1) * .3 + R(-.16, .16), .75, z + Math.cos(ry + 3.1) * .3, R(-.12, .12), ry, R(-.12, .12)); }
  // ---- small stone figures with a red cloth each, watching from beside the water
  for (let i = 0; i < 8; i++) { const a = -1.42 + (i - 4) * .082, r = 14.95 + (i % 2) * .25, x = Math.sin(a) * r, z = Math.cos(a) * r, s = R(.8, 1.1), y = a + Math.PI; stand(x, z); place(stone, new THREE.CylinderGeometry(.13 * s, .19 * s, .5 * s, 10), x, .33 * s, z); place(stone, new THREE.SphereGeometry(.125 * s, 12, 10), x, .68 * s, z); place(stone, slab(.44 * s, .2 * s, .4 * s), x, .02 * s, z, 0, y, 0); place(rag, new THREE.CylinderGeometry(.10 * s, .185 * s, .17 * s, 10, 1, true, -1.3, 2.6), x, .52 * s, z, .12, y, 0); }
  // ---- swords left where their owners were
  for (let i = 0; i < 26; i++) { const a = R(0, 6.28), r = i < 9 ? R(9, 12.8) : R(14.6, 18), x = Math.sin(a) * r, z = Math.cos(a) * r; if (Math.abs(x) < 2.4 || ground(x, z) < -.2) continue; stand(x, z); const e = [R(-.28, .28), R(0, 6), R(-.28, .28)], up = new V3(0, 1, 0).applyEuler(EU.set(...e, 'YXZ')), at = d => [x + up.x * d, up.y * d, z + up.z * d]; place(steel, slab(.026, .62, .006), ...at(.30), ...e); place(steel, new THREE.CylinderGeometry(.038, .038, .008, 10), ...at(.62), ...e); place(wood, new THREE.CylinderGeometry(.013, .015, .24, 7), ...at(.745), ...e); if (rnd() < .5) place(rag, new THREE.PlaneGeometry(.10, R(.2, .34), 1, 3), ...at(.60), e[0] + .15, e[1] + R(-1, 1), e[2]); }
}
{ // ---- one that came down across the water a long time ago, and nobody moved it
  lift = 0; const P = [[-20.2, .55, -8.6], [-17.6, .34, -10.6], [-15.0, .22, -12.5], [-12.4, .24, -14.3], [-9.9, .52, -16.2], [-8.2, .86, -17.6]].map(q => new V3(...q)); place(mat('redbark', 30), limb(P, [.66, .62, .57, .52, .46, .40], 14, .32));
  for (const [i, dx, dy, dz, r] of [[1, -.5, 1.5, 1.0, .09], [2, .9, 1.1, .7, .08], [3, .2, 1.9, .5, .07], [4, 1.0, .9, 1.1, .06]]) { const a = P[i]; place(bark, limb([a, new V3(a.x + dx * .5, a.y + dy * .6, a.z + dz * .5), new V3(a.x + dx, a.y + dy, a.z + dz)], [r, r * .7, r * .25], 6)); }
}

export { BARK };
// ---------- the cherry trees ----------
// They stand in the clearing with you: five of them, forked high enough to fight under,
// and the only thing here that is not black. `rise` is how tall the trunk is before it forks.
// Blossom is a few thousand small cards that take the light through them.
const bloom = [], tips = new V3(), lerp3 = (a, b) => a * .62 + b * .38;
function sakura(x, z, s, weep = 0, lean = .5, rise = 2.5) {
  GROVE[planted++ % 8].set(x, z, 2.9 * s); TRUNKS.push(x, z, .34 * s); COLS.push({ x, z, r: .36 * s, bloom: s });
  stand(x, z); const base = new V3(x, lift - .15, z), home = Math.atan2(-x, -z), top = new V3(x + Math.sin(home) * .7 * s, lift + (rise + 1.7) * s, z + Math.cos(home) * .7 * s), save = lift; lift = 0;
  // a puff is round, thick in the middle and loose outside; each has its own light and dark
  const puff = (p, n, spread) => { for (let i = 0; i < n; i++) { const a = R(0, 6.283), h = R(-1, 1), k = spread * 1.25 * rnd() ** .55, w = Math.sqrt(1 - h * h), q = new V3(p.x + Math.sin(a) * w * k, p.y + h * k * .85 + .06, p.z + Math.cos(a) * w * k); bloom.push([q.x, q.y, q.z, R(.13, .27) * (1.15 - .4 * k / (spread * 1.25)) * Math.min(1.15, s), lerp3(p.x, top.x), lerp3(p.y - .25, top.y - .8), lerp3(p.z, top.z)]); } };
  const grow = (p, d, len, r, depth) => {
    const P = [p.clone()], rad = [r], n = depth ? 5 : 6, q = d.clone(), at = p.clone(); let bend = R(-.5, .5);
    for (let i = 1; i <= n; i++) { const u = i / n; q.x += R(-.16, .16) + Math.cos(home) * bend * .12; q.z += R(-.16, .16) - Math.sin(home) * bend * .12; q.y += depth === 0 ? .10 : depth === 1 ? -.03 : -.05 - weep * .14; q.normalize(); at.addScaledVector(q, len / n); P.push(at.clone()); rad.push(r * (1 - (depth === 0 ? .38 : .58) * u)); if (depth >= 2 && (i > 1 || depth === 3)) puff(at, few ? depth === 3 ? 5 : 4 : depth === 3 ? 15 : 11, R(.24, .46) * s); }
    place(bark, limb(P, rad, depth === 0 ? 10 : depth === 1 ? 7 : 5)); const end = P[n];
    if (depth === 3 || depth === 2 && weep) { if (weep && depth >= 2) for (let k = 0; k < (few ? 2 : 4); k++) { const a = P[1 + (rnd() * n | 0)], L = Math.min(R(1.1, 3.0) * s, a.y - ground(a.x, a.z) - .7), w = R(0, 6); for (let j = 0; j < L / .19; j++) { const y = j * .19; bloom.push([a.x + Math.sin(w + y) * .06 * y, a.y - y, a.z + Math.cos(w + y * .8) * .06 * y, R(.10, .17), top.x, top.y - 1.5, top.z]); } } if (depth === 3) return; }
    const kids = depth === 0 ? 4 : 3; for (let k = 0; k < kids; k++) { const a = depth === 0 ? home + (k - 1.5) * 1.35 + R(-.3, .3) : Math.atan2(q.x, q.z) + (k - 1) * R(.5, .95) + R(-.2, .2), rise = depth === 0 ? R(.55, 1.0) : depth === 1 ? R(.05, .5) : R(-.25, .35), from = P[Math.max(2, n - (k % 2 ? 1 : 0) - (depth ? (k === 1 ? 0 : 1) : 0))], toward = depth === 0 ? 1 + .45 * Math.cos(a - home) : 1; grow(from, new V3(Math.sin(a), rise, Math.cos(a)).normalize(), [0, 2.0, 1.6, 1.0][depth + 1] * s * toward * R(.85, 1.15), rad[n] * (depth === 0 ? .66 : .62), depth + 1); }
  };
  grow(base, new V3(Math.sin(home) * lean * .5 + R(-.2, .2), 1, Math.cos(home) * lean * .5 + R(-.2, .2)).normalize(), rise * s, .30 * s, 0);
  for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283 + R(-.3, .3), L = R(.9, 2.1) * s, P = [], rad = []; for (let i = 0; i < 6; i++) { const u = i / 5, w = a + Math.sin(u * 3 + k) * .35, X = x + Math.sin(w) * (.12 + L * u), Z = z + Math.cos(w) * (.12 + L * u); P.push(new V3(X, ground(X, Z) + (1 - u) ** 2.2 * .42 * s - .03 - .06 * u, Z)); rad.push(.15 * s * (1 - u * .8)); } place(bark, limb(P, rad, 6)); }
  lift = save;
}
for (const t of [[5.9, -9.2, 1.25, 0, .25, 2.9], [-9.8, -2.6, 1.12, 1, .5, 2.6], [10.2, -.2, 1.15, 0, .3, 2.8], [-5.4, 9.3, 1.25, 0, .25, 2.9], [-10.6, 5.8, .95, 1, .5, 2.6]]) sakura(...t);

// ---- many of one thing
// The flames. There are eight of them, and each can be put out: first the far ones on the path, last the two at the gate
let halos; const flames = many(new THREE.CylinderGeometry(.075, .085, .17, 7), flame, homes.length, (d, i) => { d.position.copy(homes[i]); d.position.y -= .02 * homes[i].s; d.scale.setScalar(homes[i].s); }, false), SNUFF = [3, 2, 6, 7, 5, 4, 1, 0];
export function snuff(n) {
  const d = new THREE.Object3D(); homes.forEach((h, i) => { h.out = SNUFF.indexOf(i) < n; d.position.copy(h); d.position.y -= .02 * h.s; d.scale.setScalar(h.out ? 0 : h.s); d.updateMatrix(); flames.setMatrixAt(i, d.matrix); halos.geometry.attributes.a.setY(i, h.y - (h.out ? 60 : 0)); });
  homes.v = (homes.v || 0) + 1; flames.instanceMatrix.needsUpdate = halos.geometry.attributes.a.needsUpdate = true;
}
function many(g, m, n, put, cast = true) { const mesh = new THREE.InstancedMesh(g, m, n), d = new THREE.Object3D(); let k = 0; for (let i = 0; i < n; i++) { d.position.set(0, 0, 0); d.rotation.set(0, 0, 0, 'YXZ'); d.scale.setScalar(1); if (put(d, i, mesh, k) === false) continue; d.updateMatrix(); mesh.setMatrixAt(k++, d.matrix); } mesh.count = k; mesh.castShadow = cast; mesh.receiveShadow = true; mesh.frustumCulled = false; scene.add(mesh); return mesh; }
// everything that comes in two: [mesh, its middle, how far it reaches], and the trees, of which only the nearest few are the kind you can see past
const pairs = [], woods = []; let reach = 0;
const paired = o => { if (!o.material.sound) return o; if (o.isInstancedMesh) o.boundingSphere || o.computeBoundingSphere(); else o.geometry.computeBoundingSphere(); const b = o.boundingSphere || o.geometry.boundingSphere; pairs.push({ o, c: b.center.clone(), r: b.radius, thin: o.material, sound: o.material.sound, near: true }); return o; };
function forest(o, wide) {
  const n = o.count, all = Array.from({ length: n }, (_, i) => { const m = new THREE.Matrix4(); o.getMatrixAt(i, m); return m; }), few = new THREE.InstancedMesh(o.geometry, o.material, n); few.castShadow = o.castShadow; few.receiveShadow = true; few.frustumCulled = false; few.count = 0; few.visible = false; scene.add(few);
  o.material = o.material.sound; woods.push({ o, few, all, r: all.map(m => wide * Math.hypot(m.elements[0], m.elements[2])), key: '' }); return o;
}
// once a picture, before it is drawn: how near is near enough to be in the way
function sort() {
  const C = cam.position; reach = cut.x > 0 ? cut.x + 1.1 : 0; for (let i = 0; i < 16; i += 4) if (WHO[i + 3] > .5) reach = Math.max(reach, Math.hypot(WHO[i] - C.x, WHO[i + 1] - C.y, WHO[i + 2] - C.z) + .2); reach += .4; if (C.y > 7 && !WHO[3]) reach = 0;
  for (const p of pairs) { const near = Math.hypot(p.c.x - C.x, p.c.y - C.y, p.c.z - C.z) - p.r < reach; if (near !== p.near) { p.near = near; p.o.material = near ? p.thin : p.sound; } }
  for (const w of woods) { let key = ''; w.all.forEach((m, i) => { if (Math.hypot(m.elements[12] - C.x, m.elements[14] - C.z) - w.r[i] < reach) key += i + ','; }); if (key === w.key) continue; w.key = key; const near = new Set(key.split(',').filter(Boolean).map(Number)); let a = 0, b = 0; w.all.forEach((m, i) => near.has(i) ? w.few.setMatrixAt(b++, m) : w.o.setMatrixAt(a++, m)); w.o.count = a; w.few.count = b; w.few.visible = b > 0; w.o.instanceMatrix.needsUpdate = w.few.instanceMatrix.needsUpdate = true; }
}
const sway = { value: 0 };
// the same, all the way round the wood, in slices: what is behind you is not drawn
function ringed(g, m, n, put, cast, tile = 0) { const all = Array.from({ length: tile ? 36 : few ? 5 : 8 }, () => []), cell = q => clamp(Math.floor(q / tile) + 3, 0, 5);          // `tile`: in squares that size instead, for what grows all over the ground
  { const d = new THREE.Object3D(); for (let i = 0; i < n; i++) { d.position.set(0, 0, 0); d.rotation.set(0, 0, 0, 'YXZ'); d.scale.setScalar(1); if (put(d, i) === false) continue; d.updateMatrix(); all[tile ? cell(d.position.x) * 6 + cell(d.position.z) : Math.min(all.length - 1, (Math.atan2(d.position.x, d.position.z) / 6.2832 + .5) * all.length | 0)].push(d.matrix.clone()); } }
  for (const l of all) if (l.length) { const mesh = new THREE.InstancedMesh(g, m, l.length); l.forEach((q, i) => mesh.setMatrixAt(i, q)); mesh.castShadow = cast; mesh.receiveShadow = true; mesh.computeBoundingSphere(); mesh.boundingSphere.radius += 1; scene.add(mesh); paired(mesh); if (tile) thinning.push(mesh); } }
// `crown` makes blossom out of a list: where, how big, and from where it opens outward. There is one more tree that needs it
export let crown;
{ // ---- blossom: one spray of it, painted here, and then everywhere
  const c = document.createElement('canvas'), W = c.width = c.height = 256, g = c.getContext('2d');
  const [HA, HB, HC] = LOOK.flower, tn = LOOK.spread, hsl = (q, t) => `hsl(${q[0] + t * tn[0]},${q[1] + t * tn[1]}%,${q[2] + t * tn[2]}%)`;
  const flower = (x, y, r, tone) => { const a0 = R(0, 6.3), f = R(.6, 1); g.save(); g.translate(x, y); g.rotate(a0); g.scale(1, f); for (let i = 0; i < 5; i++) { g.save(); g.rotate(i * 1.2566); const q = g.createLinearGradient(0, 0, 0, -r); q.addColorStop(0, hsl(HA, tone)); q.addColorStop(.5, hsl(HB, tone)); q.addColorStop(1, hsl(HC, tone)); g.fillStyle = q; g.beginPath(); g.moveTo(0, 0); if (LOOK.leaf) { const l = i === 4 ? .7 : 1; g.lineTo(-r * .30, -r * .42 * l); g.lineTo(-r * .16, -r * .50 * l); g.lineTo(0, -r * 1.12 * l); g.lineTo(r * .16, -r * .50 * l); g.lineTo(r * .30, -r * .42 * l); g.fill(); g.restore(); continue; } g.bezierCurveTo(-r * .62, -r * .35, -r * .52, -r * .98, -r * .12, -r); g.lineTo(0, -r * .86); g.lineTo(r * .12, -r); g.bezierCurveTo(r * .52, -r * .98, r * .62, -r * .35, 0, 0); g.fill(); g.restore(); } g.fillStyle = LOOK.core; g.beginPath(); g.arc(0, 0, r * .10, 0, 7); g.fill(); g.restore(); };
  g.strokeStyle = '#2a1512'; g.lineCap = 'round'; const knots = Array.from({ length: 9 }, (_, i) => { const a = i * 2.4 + R(-.4, .4), r = W * (i < 2 ? .10 : R(.20, .36)); return [W / 2 + Math.sin(a) * r, W / 2 + Math.cos(a) * r]; });
  for (const [x, y] of knots) { g.lineWidth = R(2, 3.5); g.beginPath(); g.moveTo(W / 2, W / 2); g.quadraticCurveTo(W / 2 + R(-24, 24), W / 2 + R(-24, 24), x, y); g.stroke(); }
  for (let i = 0; i < 74; i++) { const [x, y] = knots[i % 9], a = R(0, 6.3), r = 30 * Math.sqrt(rnd()); flower(x + Math.sin(a) * r, y + Math.cos(a) * r, R(10, 17), i / 74); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const lit = sh => { sh.uniforms.sway = sway; sh.vertexShader = 'uniform float sway; attribute vec3 aOut;\n' + sh.vertexShader.replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal = normalize(normalMatrix * aOut);').replace('#include <project_vertex>', 'vec4 mvPosition = instanceMatrix * vec4(transformed, 1.); mvPosition.xyz += vec3(sin(sway * 1.1 + mvPosition.x * .6) * .05 + sin(sway * 3.7 + mvPosition.y * 5.) * .012, sin(sway * 1.7 + mvPosition.z) * .02, cos(sway * .9 + mvPosition.z * .5) * .05); mvPosition = modelViewMatrix * mvPosition; gl_Position = projectionMatrix * mvPosition;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;').replace('#include <emissivemap_fragment>', 'vec3 ed = normalize(vFogW - cameraPosition); float thr = max(dot(ed, airSun), 0.); vec3 bn = (vec4(normal, 0.) * viewMatrix).xyz; float lump = smoothstep(-.85, .95, bn.y * .8 + dot(bn.xz, airSun.xz) * .35); diffuseColor.rgb *= mix(vec3(.32, .23, .28), vec3(1.26, 1.22, 1.20), lump) * (1. + .38 * smoothstep(.25, .95, bn.y)); totalEmissiveRadiance += diffuseColor.rgb * (vec3(dot(fogColor, vec3(.4))) * vec3(1.85, 1.70, 1.82) + airGlow * (.06 + .60 * pow(thr, 3.)));').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse *= vec3(.46, .60, .74);'); }; lit.key = 'bloom';
  const spray = ofPlace(new THREE.MeshStandardMaterial({ map: t, color: LOOK.crown, alphaTest: .42, side: THREE.DoubleSide, roughness: .8 }), lit);
  crown = list => { const N = new Float32Array(list.length * 3), m = many(new THREE.PlaneGeometry(1, 1), spray, list.length, (d, i) => { const [x, y, z, s, a, b, e] = list[i]; d.position.set(x, y, z); d.rotation.set(R(-1.2, 1.2), R(0, 6.3), R(0, 6.3)); d.scale.setScalar(s * 2); tips.set(x - a, y - b, z - e).normalize().toArray(N, i * 3); }); m.geometry.setAttribute('aOut', new THREE.InstancedBufferAttribute(N, 3)); return m; }; crown(bloom);
}
// The wind. It is always there a little; a gale() is a front that crosses the clearing in
// about three seconds, and everything that can bend bends as it goes by
const gale = { value: new THREE.Vector4(1, 0, -99, 0) };      // which way, how far along, how hard
const BEND = `float front(vec2 p){ float d = gale.z - dot(p, gale.xy); return gale.w * smoothstep(-2.2, .6, d) * exp(-max(d, 0.) * .20); }`;
{ // ---- and round it the forest: redwoods, older than the road, straight up and out of the picture
  // A redwood is not a big tree, it is a wall that stops being one. What there is to see from here is
  // the foot of it: roots as thick as a man coming out from under, bark in ropes a hand deep, and on
  // some of them a hollow where a fire was. No branch until far overhead
  // the air has light in it, and it comes round the side of a trunk: that is all that tells a trunk forty metres off from a strip of card
  const round = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', `#include <fog_fragment>
      { vec3 rn = normalize(vNormal), rv = normalize(vViewPosition); float side = 1. - abs(dot(rn, rv)), far = smoothstep(10., 34., length(vFogW - cameraPosition)); vec3 sv = (viewMatrix * vec4(airSun, 0.)).xyz; float to = clamp(dot(normalize(rn.xy + 1e-4), normalize(sv.xy + 1e-4)) * .5 + .5, 0., 1.); vec3 dd = normalize(vFogW - cameraPosition);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, airColor(fogColor, dd), smoothstep(.10, 1., side) * (.10 + .62 * far) * (.35 + .65 * to)); gl_FragColor.rgb += diffuseColor.rgb * airGlow * pow(side, 2.) * to * 1.6 * (1. - far); }`); }; round.key = 'round';
  const skin = mat('redbark', 34, { vertexColors: true, color: LOOK.bark || 0xffffff }, round), H = 34, turn = a => Math.atan2(Math.sin(a), Math.cos(a));
  const redwood = (r, seg, rows, roots, cave = 0) => {
    const L = Array.from({ length: roots }, (_, i) => [(i + R(-.28, .28)) / roots * 6.283, R(.45, 1), R(.20, .36)]), o = R(0, 9), way = R(-.02, .02), hot = 0, pos = [], uv = [], col = [], idx = [], wide = Math.max(2, Math.round(r * 6.283 / 1.7));
    // how far out the bark is, at this height and on this side of it
    const at = (a, y) => { let f = 1 - .34 * y / H + .30 * Math.exp(-y * 1.5); for (const [b, k, w] of L) { const d = turn(a + y * way - b) / w; f += Math.exp(-d * d) * k * (.95 * Math.exp(-y * .80) + .10 * Math.exp(-y * .05)); }
      f += .020 * Math.sin(a * 11 + Math.sin(y * .5 + o) * 1.6) + .012 * Math.sin(a * 23 + y * .35 + o); if (cave) { const d = Math.abs(turn(a - hot)) / (.40 * (1 - .75 * clamp(y / cave, 0, 1))), k = sm(1.15, .55, d) * sm(cave, cave * .80, y); f *= 1 - .60 * k; } return r * f; };
    for (let i = 0; i <= rows; i++) { const y = H * (i / rows) ** 2.3; for (let j = 0; j <= seg; j++) { const a = j / seg * 6.283185, q = at(a, y); pos.push(Math.sin(a) * q, y, Math.cos(a) * q); uv.push(j / seg * wide, y / 4.6 + o);
      const d = cave ? Math.abs(turn(a - hot)) : 9, hole = cave ? sm(1.2, .6, d / (.40 * (1 - .75 * clamp(y / cave, 0, 1)))) * sm(cave * 1.05, cave * .8, y) : 0, char = cave ? sm(.62, .1, d) * sm(cave * 2.6, cave * .7, y) : 0, damp = Math.exp(-y * .7) * (.55 + .45 * Math.sin(a + o)), age = sm(3, 16, y) * .35, k = (1 - .93 * hole) * (1 - .66 * char) * (.80 + .20 * sm(0, 1.6, y));
      col.push(k * (1 - .42 * damp - .10 * age), k * (1 + .28 * damp + .20 * age), k * (1 - .30 * damp + .30 * age)); if (i && j) { const n = seg + 1, q = (i - 1) * n + j - 1; idx.push(q, q + 1, q + n, q + 1, q + n + 1, q + n); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    { const N = g.attributes.normal, A = new V3(), B = new V3(); for (let i = 0; i <= rows; i++) { const p = i * (seg + 1), q = p + seg; A.fromBufferAttribute(N, p).add(B.fromBufferAttribute(N, q)).normalize(); N.setXYZ(p, A.x, A.y, A.z); N.setXYZ(q, A.x, A.y, A.z); } } g.reach = at; return g; };
  // where they may stand: not on the path, not in the water, not on the dead
  const GRAVES = 1.07, MOON = [Math.sin(-2.49), Math.cos(-2.49)], away = (x, z, r) => Math.abs(x + Math.sin(z * .16) * .7) > (z < 0 ? 2.1 + r * 1.5 : 0) && ground(x, z) > -.05 && Math.hypot(x, z - 19.4) > 3.6 + r * 1.6 && !(Math.hypot(x, z) < 20.6 && Math.abs(turn(Math.atan2(x, z) - GRAVES)) < .46 + r * .06) && !(x * MOON[0] + z * MOON[1] > 9 && Math.abs(x * MOON[1] - z * MOON[0]) < 1.9 + r) && !(Math.hypot(x, z) < 15.4 + r * 1.7 && Math.abs(turn(Math.atan2(x, z) + 1.44)) < .36 + r * .08);
  // the ones at the edge are set by hand, near enough: a giant, a gap you could be watched from, a slim one leaning on nobody
  const edge = [], spots = [], N = 16; for (let i = 0; i < N; i++) { const a = (i + R(-.20, .20)) / N * 6.283, r = i % 3 === 1 ? R(.62, .85) : R(1.05, 1.62); let far = 14.1 + r * 1.55 + R(0, .7), ok = false; for (let t = 0; t < 8 && !(ok = away(Math.sin(a) * far, Math.cos(a) * far, r)); t++) far += .8; edge.push(ok && far < 21.5 ? [Math.sin(a) * far, Math.cos(a) * far, r, a] : null); } for (const e of edge) if (e) spots.push(e);
  const deep = [], grow = (n, r0, r1, a0, a1) => { for (let i = 0; i < n; i++) for (let t = 0; t < 16; t++) { const a = R(0, 6.283), d = r0 + (r1 - r0) * rnd(), x = Math.sin(a) * d, z = Math.cos(a) * d, r = a0 + (a1 - a0) * rnd() ** 1.6; if (!away(x, z, r) || spots.some(q => Math.hypot(q[0] - x, q[1] - z) < (q[2] + r) * 1.35 + .7)) continue; const q = [x, z, r, a]; spots.push(q); deep.push(q); break; } };
  grow(few ? 26 : 32, 19.5, 27, .55, 1.6); grow(few ? 44 : 78, 27, 42, .6, 1.9);
  const kinds = [[1.32, 5, 2.5], [1.30, 7, 0], [.74, 5, 0], [1.40, 6, 1.7]].map(([r, n, c]) => ({ r, c, g: redwood(r, few ? 30 : 54, few ? 16 : 26, n, c), of: [] })), slim = redwood(1, few ? 11 : 16, few ? 7 : 11, 5);
  edge.forEach((e, i) => { if (e) kinds[e[2] < .9 ? 2 : [0, 1, 3][i % 3]].of.push(e); }); const put = (l, r, cave) => (d, i) => { const q = l[i], s = q[2] / r; d.position.set(q[0], ground(q[0], q[1]) - .22, q[1]); d.rotation.set(R(-.012, .012), q[3] + Math.PI + R(-.55, .55), R(-.012, .012)); d.scale.set(s, R(.95, 1.1), s); if (cave) HOLLOWS.push({ x: q[0], z: q[1], r: q[2], yaw: d.rotation.y, h: cave * d.scale.y }); };
  for (const k of kinds) if (k.of.length) forest(many(k.g, skin, k.of.length, put(k.of, k.r, k.c)), k.r * 2.2); forest(many(slim, skin, deep.length, put(deep, 1)), 2.2); for (const q of spots) TRUNKS.push(q[0], q[1], q[2] * 1.2);
  edge.forEach((e, i) => { const q = edge[(i + 1) % N]; if (!e || !q) return; const a = Math.atan2(e[0] + q[0], e[1] + q[1]), x = Math.sin(a) * 17.6, z = Math.cos(a) * 17.6; if (away(x, z, .3) && !spots.some(o => Math.hypot(o[0] - x, o[1] - z) < o[2] * 1.5)) GAPS.push({ x, z, h: 2.3, yaw: a + Math.PI }); });
  // the one they were all here before. It has a rope round it
  { const g = redwood(2.05, few ? 44 : 84, few ? 18 : 32, 8), y0 = ground(0, 19.4) - .3; g.translate(0, y0, 19.4); const m = new THREE.Mesh(g, skin); m.castShadow = m.receiveShadow = true; scene.add(m); paired(m);
    const ring = new THREE.CatmullRomCurve3(Array.from({ length: 26 }, (_, i) => { const a = i / 26 * 6.283, y = 2.45 - .12 * Math.cos(a); let q = 0; for (let k = -2; k < 3; k++) q = Math.max(q, g.reach(a + k * .14, y)); return new V3(Math.sin(a) * (q + .09), y0 + y, 19.4 + Math.cos(a) * (q + .09)); }), true), rope = new THREE.Mesh(new THREE.TubeGeometry(ring, 96, .17, 8, true), straw); rope.castShadow = true; scene.add(rope); }
  // straw rope from trunk to trunk: past here it is not yours to walk
  lift = 0; edge.forEach((e, i) => { const q = edge[(i + 1) % N]; if (!e || !q || Math.hypot(e[0] - q[0], e[1] - q[1]) > 9.5) return; const on = (s, o) => { const u = new V3(o[0] - s[0], 0, o[1] - s[1]).normalize(), c = new V3(-s[0], 0, -s[1]).normalize(), w = u.multiplyScalar(.75).add(c.multiplyScalar(.75)).normalize().multiplyScalar(s[2] * 1.24); return new V3(s[0] + w.x, ground(s[0], s[1]) + 1.42, s[1] + w.z); }, A = on(e, q), B = on(q, e);
    const sag = A.distanceTo(B) * .10, c = new THREE.CatmullRomCurve3([0, .25, .5, .75, 1].map(u => new V3().lerpVectors(A, B, u).setY(A.y + (B.y - A.y) * u - sag * Math.sin(u * Math.PI)))); place(straw, new THREE.TubeGeometry(c, 14, .034, 5)); const yaw = Math.atan2(B.x - A.x, B.z - A.z) + Math.PI / 2; for (const u of [.2, .5, .8]) shide(c.getPoint(u), yaw, .9); });
  // what is up there: boughs, with every needle on them a thing of its own. They hang, they do not reach
  const v = [], n = [], col = [], uv = [], SOLID = [.01, .5, .01, .5, .01, .5], tri = (A, B, C, a, b, c, t = SOLID) => { v.push(...A, ...B, ...C); uv.push(...t); col.push(...a, ...b, ...c); const e = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], f = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], q = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = (Math.hypot(...q) || 1) * (q[1] < 0 ? -1 : 1); for (let i = 0; i < 3; i++) n.push(q[0] / l * .6, .5 + q[1] / l * .5, q[2] / l * .6); };
  // A bough forks, and what comes off it forks again, no two of a length: that is what keeps it from being a palm leaf.
  // At the end of all that are flat sprays with needles down both sides, and the whole of it hangs by its own weight
  { const wood = [.026, .015, .011], dark = [.007, .016, .010], tip = [.017, .036, .019], rust = [.050, .026, .013];
    const stick = (a, b, w, q) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[2]) || 1, x = -d[2] / l, z = d[0] / l; for (const [i, j, k] of few && w < .02 ? [[x * .7, .7, z * .7]] : [[x, 0, z], [0, 1, 0]]) { const A = s => [a[0] + i * w * s, a[1] + j * w * s, a[2] + k * w * s], B = s => [b[0] + i * q * s, b[1] + j * q * s, b[2] + k * q * s]; tri(A(-1), A(1), B(1), wood, wood, wood); tri(A(-1), B(1), B(-1), wood, wood, wood); } };
    const spray = (o, yaw, len, fall) => { const M = few ? 1 : 2, dx = Math.cos(yaw), dz = Math.sin(yaw), old = rnd() < .09, c0 = old ? rust : dark.map(x => x * 1.4), c1 = old ? rust : tip, roll = R(-.5, .5), w = len * R(.27, .37), P = (q, s) => [o[0] + dx * len * q - dz * w * s, o[1] + .05 * len * q - fall * len * q * q - w * (.25 - roll * s) * Math.abs(s), o[2] + dz * len * q + dx * w * s];
      for (let j = 0; j < M; j++) { const q = j / M, q2 = (j + 1) / M, u = .04 + .96 * q, u2 = .04 + .96 * q2, a = P(q, -1), b = P(q, 1), c = P(q2, 1), d = P(q2, -1), k0 = q ? c1 : c0; tri(a, b, c, k0, k0, c1, [u, 0, u, 1, u2, 1]); tri(a, c, d, k0, c1, c1, [u, 0, u2, 1, u2, 0]); } };
    const arm = (o, yaw, len, fall, depth) => { const n = depth ? few ? 3 : 5 : 8, w0 = (depth ? .016 : .050) * (depth ? len : 1); let a = o, y = yaw, dip = depth ? R(-.1, .35) : -.12;
      for (let i = 1; i <= n; i++) { const u = i / n; y += R(-.16, .16); dip += fall / n * (depth || u < .72 ? 1 : -.9); const c = Math.cos(dip) * len / n, b = [a[0] + Math.cos(y) * c, a[1] - Math.sin(dip) * len / n, a[2] + Math.sin(y) * c]; stick(a, b, w0 * (1.08 - u + 1 / n), w0 * (1.08 - u));
        if (!depth) { if (i > 1) for (const s of [-1, 1]) if (rnd() < .90) arm(b, y + s * R(.55, 1.25), R(.35, 1.15) * (1.2 - .62 * u), R(.5, 1.3), 1); if (i === n) arm(b, y, R(.5, .8), .9, 1); }
        else for (const s of [-1, 1]) for (let j = few ? 1 : 0; j < 2; j++) { const k = few ? R(0, 1) : (j + rnd()) / 2; if (i > 1 || rnd() < .5) spray([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k], y + s * R(.5, 1.15), R(few ? .38 : .22, few ? .60 : .42) * (1.15 - .4 * u), R(.4, 1.2)); }
        a = b; }
      if (depth) spray(a, y, .30, .6); };
    arm([0, 0, 0], 0, 3.1, 1.0, 0); }
  const twig = new THREE.BufferGeometry(); for (const [k, q] of [['position', v], ['normal', n], ['color', col]]) twig.setAttribute(k, new THREE.Float32BufferAttribute(q, 3)); twig.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  // one flat spray of needles, drawn here: a rib, and needles down both sides of it, longest a third of the way along
  const pane = document.createElement('canvas'), pw = pane.width = 512, ph = pane.height = 192; { const g = pane.getContext('2d'), N = 27; g.fillStyle = '#fff'; g.fillRect(0, 0, 14, ph); for (let i = 0; i < N; i++) for (const s of [-1, 1]) { const q = (i + .5 + R(-.25, .25)) / N, x = 20 + 456 * q, l = 92 * Math.min(1, .45 + q * 3) * (1 - .74 * q ** 1.7) * R(.80, 1.03), w = R(4.2, 5.6), k = g.createLinearGradient(x, 96, x + l * .4, 96 + s * l), t = R(.62, 1) * 255 | 0; k.addColorStop(0, `rgb(${t * .28 | 0},${t * .28 | 0},${t * .28 | 0})`); k.addColorStop(.8, `rgb(${t},${t},${t})`); g.fillStyle = k; g.beginPath(); g.moveTo(x - w * .5, 96); g.quadraticCurveTo(x + l * .22 - w, 96 + s * l * .5, x + l * .42, 96 + s * l); g.quadraticCurveTo(x + l * .22 + w, 96 + s * l * .42, x + w * .5, 96); g.fill(); } g.strokeStyle = '#4b3c32'; g.lineWidth = 6; g.beginPath(); g.moveTo(14, 96); g.lineTo(486, 96); g.stroke(); }
  const needles = new THREE.CanvasTexture(pane); needles.anisotropy = 4;
  const stir = sh => { sh.uniforms.sway = sway; sh.uniforms.gale = gale; sh.vertexShader = `uniform float sway; uniform vec4 gale; ${BEND}\n` + sh.vertexShader.replace('#include <project_vertex>', 'vec4 mvPosition = instanceMatrix * vec4(transformed, 1.); { float b = position.x * position.x * .012, w = front(mvPosition.xz); mvPosition.y += b * (sin(sway * .9 + mvPosition.x * .5 + mvPosition.z * .3) + .35 * sin(sway * 2.7 + mvPosition.z) - 3. * w); mvPosition.xz += b * gale.xy * w * 5.; } mvPosition = modelViewMatrix * mvPosition; gl_Position = projectionMatrix * mvPosition;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;').replace('#include <emissivemap_fragment>', 'vec3 ed = normalize(vFogW - cameraPosition); float thr = max(dot(ed, airSun), 0.); totalEmissiveRadiance += diffuseColor.rgb * (fogColor * .10 + airGlow * (.03 + .30 * pow(thr, 3.)));').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse *= vec3(.55, .72, .72) * (.35 + 1.1 * smoothstep(.05, .8, dot(sampledDiffuseColor.rgb, vec3(.34)))); reflectedLight.directSpecular *= .55 * sampledDiffuseColor.g * sampledDiffuseColor.g; reflectedLight.indirectSpecular *= .2;'); }; stir.key = 'bough';
  // most of them high up, a few far enough down to hang into the picture, and here and there a shoot straight out of the bark
  const from = edge.filter(Boolean), B = few ? 210 : 460; ringed(twig, plain({ map: needles, alphaTest: .32, vertexColors: true, side: THREE.DoubleSide, roughness: .85 }, stir), B, (d, i) => { const near = i % 5 < 3, e = near ? from[i % from.length] : deep[i % Math.min(deep.length, few ? 30 : 46)], shoot = near && i % 15 === 0, a = near && rnd() < .5 ? e[3] + Math.PI + R(-1.3, 1.3) : R(0, 6.283), y = shoot ? R(1.2, 4.2) : near ? 5.6 + 13 * rnd() ** 1.25 : 5 + 14 * rnd(), q = e[2] * (1.02 - .34 * y / H), s = shoot ? R(.16, .30) : R(.72, 1.35) * (y > 9 ? 1.2 : 1); d.position.set(e[0] + Math.sin(a) * q, ground(e[0], e[1]) + y, e[1] + Math.cos(a) * q); d.rotation.set(R(-.35, .35), a - Math.PI / 2, shoot ? R(.1, .7) : R(-.30, .10)); d.scale.setScalar(s); }, false);
  // and ferns round their feet, where nothing else will grow
  { const v = [], n = [], col = []; for (let f = 0; f < 8; f++) { const a = f * .785 + R(-.25, .25), L = R(.45, .80), h = R(.26, .46), sx = Math.sin(a), sz = Math.cos(a), at = (u, w) => [sx * L * u + sz * w, h * Math.sin(u * 2.35) * 1.25, sz * L * u - sx * w], tri = (A, B, C, b) => { v.push(...A, ...B, ...C); for (let i = 0; i < 3; i++) { n.push(sx * .3, 1, sz * .3); col.push(.034 * b, .060 * b, .026 * b); } }; for (let j = 0; j < 7; j++) { const u = .16 + j * .118, w = .15 * Math.sin((u + .1) * 2.7), b = .5 + u; tri(at(u, 0), at(u + .09, 0), at(u + .13, w), b); tri(at(u + .09, 0), at(u, 0), at(u + .13, -w), b); } }
  const fern = new THREE.BufferGeometry(); for (const [k, q] of [['position', v], ['normal', n], ['color', col]]) fern.setAttribute(k, new THREE.Float32BufferAttribute(q, 3));
  ringed(fern, plain({ vertexColors: true, side: THREE.DoubleSide, roughness: .8 }), few ? 320 : 900, (d, i) => { const e = from[i % from.length], foot = i % 5 < 3, a = R(0, 6.283), r = foot ? e[2] * R(1.5, 2.1) + R(0, .7) : 12.9 + 12 * rnd() ** 1.5, x = Math.sin(a) * r + (foot ? e[0] : 0), z = Math.cos(a) * r + (foot ? e[1] : 0), y = ground(x, z); if (Math.abs(x + Math.sin(z * .16) * .7) < 2.3 || y < -.14 || Math.hypot(x, z) < 12.6 || !foot && Math.sin(x * .7 + z * .3) * Math.cos(z * .6) < R(-.8, .3)) return false; d.position.set(x, y - .03, z); d.rotation.y = R(0, 6.3); d.scale.setScalar(R(.8, 1.9)); }, false, few ? 16 : 8); }
}
for (const [m, all] of heaps) for (const l of quarters(all)) { const g = mergeGeometries(l.map(q => { for (const k in q.attributes) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k); return q; })), mesh = new THREE.Mesh(g, m); mesh.castShadow = m !== flame; mesh.receiveShadow = m !== flame; scene.add(mesh); paired(mesh); }
heaps.clear(); lift = 0;
const blowing = (stiff, lit) => { const f = sh => { sh.uniforms.sway = sway; sh.uniforms.gale = gale; sh.vertexShader = `uniform float sway; uniform vec4 gale; ${BEND}\n` + sh.vertexShader.replace('#include <project_vertex>', `vec4 mvPosition = vec4(transformed, 1.); mvPosition = instanceMatrix * mvPosition; { float b = position.y * position.y * ${stiff.toFixed(3)}, w = front(mvPosition.xz); vec2 to = vec2(.35 + sin(sway * 1.7 + mvPosition.x * .7 + mvPosition.z * .4) * .45 + sin(sway * 4.1 + mvPosition.z * 2.) * .12, cos(sway * 1.3 + mvPosition.x * .5) * .3) * (1. - .5 * w) + gale.xy * w * (1.7 + .5 * sin(sway * 9. + mvPosition.x * 3. + mvPosition.z * 2.)); mvPosition.xz += b * to; mvPosition.y -= b * dot(to, to) * .16; } mvPosition = modelViewMatrix * mvPosition; gl_Position = projectionMatrix * mvPosition;`);
  if (lit) sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;').replace('#include <emissivemap_fragment>', `vec3 ed = normalize(vFogW - cameraPosition); float thr = max(dot(ed, airSun), 0.); totalEmissiveRadiance += diffuseColor.rgb * (fogColor * ${lit[0]} + airGlow * (${lit[1]} + ${lit[2]} * pow(thr, 3.)));`); }; f.key = 'blow' + stiff + (lit || ''); return f; };
const blow = blowing(1.9);
{ // ---- grass, thickest where nobody walks
  const v = [], c = [], n = []; for (let i = 0; i < 11; i++) { const a = R(0, 6.3), r = R(0, .12), h = R(.16, .46), w = R(.006, .012), l = R(.05, .20), x = Math.sin(a) * r, z = Math.cos(a) * r, dx = Math.cos(a) * w, dz = -Math.sin(a) * w, tx = x + Math.sin(a) * l, tz = z + Math.cos(a) * l, mx = x + Math.sin(a) * l * .3, mz = z + Math.cos(a) * l * .3, k = R(.7, 1.3), at = (X, Y, Z, s) => { v.push(X, Y, Z); c.push(.13 * k * s * LOOK.grass[0], .155 * k * s * LOOK.grass[1], .075 * s * LOOK.grass[2]); n.push(Math.sin(a) * .3, 1, Math.cos(a) * .3); };
    at(x - dx, 0, z - dz, .3); at(x + dx, 0, z + dz, .3); at(mx + dx * .8, h * .6, mz + dz * .8, .8); at(x - dx, 0, z - dz, .3); at(mx + dx * .8, h * .6, mz + dz * .8, .8); at(mx - dx * .8, h * .6, mz - dz * .8, .8); at(mx - dx * .8, h * .6, mz - dz * .8, .8); at(mx + dx * .8, h * .6, mz + dz * .8, .8); at(tx, h, tz, 1.5); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  ringed(g, plain({ vertexColors: true, side: THREE.DoubleSide, roughness: .8 }, blow), few ? 1800 : 6500, d => { const a = R(0, 6.283), r = 24 * Math.sqrt(rnd()), x = Math.sin(a) * r, z = Math.cos(a) * r, y = ground(x, z), bare = Math.max(1 - Math.max(0, Math.abs(x + Math.sin(z * .16) * .7) - 1.7) / 1.4, 1 - Math.max(0, r - 3.5) / 5); if (y < WATER - .12 || rnd() < bare * 1.05 || Math.sin(x * .9) * Math.cos(z * .8) < R(-.9, .5) && r < 14) return false; const s = R(.6, 1.35) * (r > 13.6 ? 1.6 : 1) * (y < -.12 ? 1.7 : 1); d.position.set(x, y - .02, z); d.rotation.y = R(0, 6.3); d.scale.set(s * 1.3, s, s * 1.3); }, false, few ? 16 : 8);
}

{ // ---- susuki: the pale plumes that stand round the edge of everything, and take the light
  const v = [], c = [], n = [], tri = (A, B, C, a, b, d) => { v.push(...A, ...B, ...C); c.push(...a, ...b, ...d); for (let i = 0; i < 3; i++) n.push(0, 1, .25); }, tint = c => c.map((v, i) => v * LOOK.plume[i]), straw = tint([.20, .165, .09]), pale = tint([.50, .42, .34]), tip = tint([.62, .55, .47]);
  for (let i = 0; i < 6; i++) {
    const a = R(0, 6.3), r = R(0, .16), h = R(1.15, 1.75), l = R(.16, .34), sx = Math.sin(a), sz = Math.cos(a), x = sx * r, z = sz * r, px = sz * .006, pz = -sx * .006, X = u => x + sx * l * u * u, Z = u => z + sz * l * u * u;
    tri([x - px, 0, z - pz], [x + px, 0, z + pz], [X(.8), h * .8, Z(.8)], straw.map(q => q * .3), straw.map(q => q * .3), straw);
    for (let k = 0; k < 9; k++) { const u = .72 + .28 * k / 9, b = a + R(-1.1, 1.1), w = R(.10, .19) * (1.25 - k * .06), y0 = h * u, o = [X(u), y0, Z(u)], e = [o[0] + Math.sin(b) * w, y0 + R(.02, .11), o[2] + Math.cos(b) * w], g = R(.012, .020); tri(o, [(o[0] + e[0]) / 2 + Math.cos(b) * g, (o[1] + e[1]) / 2 + .035, (o[2] + e[2]) / 2 - Math.sin(b) * g], e, pale.map(q => q * .6), pale, tip); tri(o, e, [(o[0] + e[0]) / 2 - Math.cos(b) * g, (o[1] + e[1]) / 2 + .015, (o[2] + e[2]) / 2 + Math.sin(b) * g], pale.map(q => q * .6), tip, pale); }
    const f = a + R(1, 5), fl = R(.35, .6), fh = R(.45, .8), q = .008; tri([x + Math.cos(f) * q, 0, z - Math.sin(f) * q], [x - Math.cos(f) * q, 0, z + Math.sin(f) * q], [x + Math.sin(f) * fl * .4, fh, z + Math.cos(f) * fl * .4], [.03, .04, .02], [.03, .04, .02], [.11, .13, .06]);
  }
  const g = new THREE.BufferGeometry(); for (const [k, q] of [['position', v], ['color', c], ['normal', n]]) g.setAttribute(k, new THREE.Float32BufferAttribute(q, 3));
  // it grows in beds, not everywhere: a pale bank here and there for somebody to be standing in
  // steel goes through it: each one knows how high up it has been cut
  const bent = blowing(.20, ['.12', '.10', '.8']), short = sh => { bent(sh); sh.vertexShader = 'attribute float aCut;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nif (position.y > aCut) transformed *= aCut / position.y;'); }; short.key = 'plume';
  const beds = many(g, plain({ vertexColors: true, side: THREE.DoubleSide, roughness: .85 }, short), few ? 220 : 560, d => { const a = R(0, 6.283), r = 9.6 + 5 * rnd() ** 1.1, x = Math.sin(a) * r, z = Math.cos(a) * r, y = ground(x, z); if (y < WATER - .02 || Math.abs(x + Math.sin(z * .16) * .7) < 2.6 || Math.sin(x * .42 + 1.3) * Math.cos(z * .38 - .6) + .22 * Math.sin(x * 1.3 + z) < R(.12, .42)) return false; const s = R(.72, 1.15); d.position.set(x, y - .03, z); d.rotation.y = R(0, 6.3); d.scale.setScalar(s); }, false);
  g.setAttribute('aCut', PLUMES.cut = new THREE.InstancedBufferAttribute(new Float32Array(beds.count).fill(9), 1)); { const m = new THREE.Matrix4(), e = m.elements; for (let i = 0; i < beds.count; i++) { beds.getMatrixAt(i, m); PLUMES.at.push(e[12], e[13], e[14], Math.hypot(e[4], e[5], e[6])); } }
}
{ // ---- the red ones that come up where somebody is buried
  const v = [], c = [], n = [], tri = (A, B, C, k) => { v.push(...A, ...B, ...C); for (const q of k) c.push(...q); for (let i = 0; i < 3; i++) n.push(0, 1, .2); }, red = [.24, .012, .018], hot = [.40, .030, .034], stem = [.05, .07, .03];
  for (let f = 0; f < 3; f++) {
    const a = R(0, 6.3), r = f * .07, h = R(.34, .50), X = Math.sin(a) * r, Z = Math.cos(a) * r, tX = X + R(-.05, .05), tZ = Z + R(-.05, .05), P = (b, o, y) => [tX + Math.sin(b) * o, h + y, tZ + Math.cos(b) * o]; tri([X - .006, 0, Z], [X + .006, 0, Z], [tX, h, tZ], [stem, stem, stem]);
    for (let k = 0; k < 7; k++) { const b = k * .898 + R(-.15, .15), w = .16; tri(P(b, .008, 0), P(b - w, .055, .050), P(b + w, .055, .050), [red, hot, hot]); tri(P(b - w, .055, .050), P(b, .098, .022), P(b + w, .055, .050), [hot, red, hot]); }
    for (let k = 0; k < 8; k++) { const b = k * .785 + .3, w = .035; tri(P(b - w, .02, .01), P(b + w, .02, .01), P(b, .125, .040), [red, red, hot]); tri(P(b - w * .5, .120, .036), P(b + w * .5, .120, .036), P(b, .150, .105), [hot, hot, hot]); }
  }
  const g = new THREE.BufferGeometry(); for (const [k, q] of [['position', v], ['color', c], ['normal', n]]) g.setAttribute(k, new THREE.Float32BufferAttribute(q, 3));
  const beds = [[Math.sin(1.07) * 14.5, Math.cos(1.07) * 14.5, 4.2], [-6.9, -6.3, 1.5], [6.6, -7.2, 1.4], [-7.4, 5.4, 1.4], [7.9, 2.0, 1.3], [5.4, 7.6, 1.3]];
  many(g, plain({ vertexColors: true, side: THREE.DoubleSide, roughness: .7 }, blowing(1.1, ['.16', '.10', '.55'])), few ? 170 : 420, (d, i) => { const [bx, bz, w] = beds[i % 12 < 7 ? 0 : i % 12 - 6], a = R(0, 6.3), r = w * Math.sqrt(rnd()), x = bx + Math.sin(a) * r, z = bz + Math.cos(a) * r, y = ground(x, z); if (y < WATER || Math.hypot(x, z) < 6.5) return false; d.position.set(x, y - .02, z); d.rotation.y = R(0, 6.3); d.scale.setScalar(R(.95, 1.45)); }, false);
}

// ---------- things in the air ----------
// Every loose thing is thrown once and then falls by arithmetic on the card: a
// burst writes a few numbers and is never touched again.
export class Motes {
  constructor(n, { size = .02, color = [1, 1, 1], add = false, grav = 9, drag = 1.2, life = 1, grow = 0, streak = 0, soft = 1, alpha = 1, lit = 0, leaf = 0, wide = .62, to = null, flake = 0 }) {          // `to`: the colour it goes out as. `flake`: six arms, and it turns
    this.n = n; this.i = 0; this.life = life; this.t = this.till = 0; this.size = size;
    const g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n;
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.b = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.c = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); this.a.array.fill(-99); g.setAttribute('a', this.a); g.setAttribute('b', this.b); g.setAttribute('c', this.c);
    this.u = { blow: BLOW, t: { value: 0 }, col: { value: new V3(...color) }, k: { value: new THREE.Vector4(grav, drag, grow, streak) }, fogColor: { value: scene.fog.color }, amb: { value: new V3(1, 1, 1) }, airSun: { value: AIR.sun }, airGlow: { value: AIR.glow }, airLow: { value: AIR.low }, airCut: { value: AIR.cut }, airDisc: { value: AIR.disc }, airOrb: { value: AIR.orb }, near: { value: 6 }, far: { value: 20 } };
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide, ...(add ? GLOWS : STAINS),
      vertexShader: LAND + `attribute vec4 a, b; attribute vec2 c; uniform float t; uniform vec2 blow; uniform vec4 k; varying vec2 q; varying float age, dim; varying vec3 W;
        void main(){ float T = t - a.w; age = T / b.w; q = position.xy; dim = 1.; if (T < 0. || age > 1.) { gl_Position = vec4(2., 2., 2., 1.); return; }
          float f = (1. - exp(-k.y * T)) / k.y; vec3 p = a.xyz + b.xyz * f + vec3(0., ${leaf ? '-k.x * max(0., T - f) ' : '-.5 * k.x * T * T '}, 0.); vec3 v = b.xyz * exp(-k.y * T) + vec3(0., -k.x * T, 0.);
          ${leaf ? 'p.xz += vec2(sin(T * 2.1 + c.y * 9.), cos(T * 1.7 + c.y * 7.)) * .22 * min(1., T) + blow * T;' : ''}
          float gy = land(p.xz) + .02, down = step(p.y, gy); p.y = max(p.y, gy); v *= 1. - down; float s = c.x * (1. + k.z * age); s *= min(1., -(viewMatrix * vec4(p, 1.)).z / 3.4);
          ${leaf ? `float r = c.y * 40. + (1. - down) * T * (2. + c.y * 3.); vec3 e1 = vec3(cos(r), 0., sin(r)), e2 = mix(normalize(vec3(-sin(r) * .5, sin(r * 1.7 + c.y * 5.), cos(r) * .5) + .001), vec3(-sin(r), 0., cos(r)), down); vec4 mv = viewMatrix * vec4(p + (e1 * q.x * ${wide} + e2 * q.y) * s, 1.); dim = .75 + .25 * sin(r * 1.7);`
            : 'vec4 mv = viewMatrix * vec4(p, 1.); vec3 vv = mat3(viewMatrix) * v; vec2 d = vv.xy; float l = length(d); d = l > .01 ? d / l : vec2(1., 0.); float w = c.y * 6.28; vec2 o = k.w > 0. ? d * q.x * (s + min(l * k.w, .5)) * (1. - down * .5) + vec2(-d.y, d.x) * q.y * s : vec2(cos(w) * q.x - sin(w) * q.y, sin(w) * q.x + cos(w) * q.y) * s; mv.xy += o; dim = smoothstep(.6, 2.2, -mv.z);'}
          W = p; ${leaf ? 'dim *= smoothstep(.5, 1.6, -mv.z); if (-mv.z < 1.) { gl_Position = vec4(2., 2., 2., 1.); return; } ' : ''}gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform vec3 col, amb, fogColor; uniform float near, far; varying vec2 q; varying float age, dim; varying vec3 W; ${AIRF}
        void main(){ ${leaf ? 'float hw = .96 * sqrt(max(0., 1. - q.y * q.y)) * (.70 + .30 * q.y); if (abs(q.x) > hw || q.y - abs(q.x) * 1.2 > .70) discard; float al = 1.;' : `float d = length(q); if (d > 1.) discard; float al = ${flake ? 'max(smoothstep(.34, .10, d), smoothstep(.20, .05, abs(sin(atan(q.y, q.x) * 3.)) * d) * smoothstep(1., .8, d))' : soft ? 'pow(1. - d, 1.6)' : 'smoothstep(1., .75, d)'} * dim;`} al *= ${alpha.toFixed(3)} * ${leaf ? 'smoothstep(1., .85, age)' : grow ? '(1. - age) * smoothstep(0., .08, age)' : 'smoothstep(1., .7, age)'}; vec3 c = ${to ? `mix(col, vec3(${to.map(v => v.toFixed(3))}), smoothstep(.05, .75, age))` : 'col'} ${leaf ? '* dim' : ''}${lit ? leaf ? ' * mix(amb, vec3(dot(amb, vec3(.34))), .45) * (.82 + .30 * smoothstep(-.9, .5, q.y))' : ' * amb' : ''};
          vec3 fd = W - cameraPosition; float fl = length(fd); ${leaf ? 'c += col * airGlow * pow(max(dot(fd / fl, airSun), 0.), 6.) * .9;' : ''} float wall = 1. - exp(-pow(max(fl - near, 0.) / (far - near) * 2.05, 1.5)); ${add ? 'al *= 1. - wall * .8;' : 'c = mix(c, airColor(fogColor, fd / fl), wall);'} gl_FragColor = vec4(c, al); }` })); this.m.frustumCulled = false; this.m.renderOrder = 2; scene.add(this.m); all.push(this);
  }
  throw(x, y, z, vx, vy, vz, life, size) {                // y is above the ground, wherever that is
    const i = this.i++ % this.n; this.a.setXYZW(i, x, y + ground(x, z), z, this.t); this.b.setXYZW(i, vx, vy, vz, life); this.c.setXY(i, size, Math.random()); this.dirty = true; this.till = Math.max(this.till, this.t + life); }
  emit(o, count, spd, dirv, up) { const s = dirv ? spd * 1.5 : 0; for (let k = 0; k < count; k++) this.throw(o.x, o.y, o.z, rand(-1, 1) * spd + (dirv ? dirv.x * s : 0), rand(-.3, 1) * spd + up, rand(-1, 1) * spd + (dirv ? dirv.z * s : 0), this.life * rand(.6, 1.2), this.size * rand(.5, 1.5)); }
  update(dt) { this.t += dt; if (!(this.m.visible = this.t < this.till)) return; const u = this.u; u.t.value = this.t; u.near.value = scene.fog.near; u.far.value = scene.fog.far; u.amb.value.copy(lit); if (this.dirty) { this.a.needsUpdate = this.b.needsUpdate = this.c.needsUpdate = true; this.dirty = false; } }
}
const all = [], lit = new V3(1, 1, 1);
export const blood = new Motes(420, { size: .015, color: [.10, .006, .005], grav: 9.5, drag: 1.4, life: 6, streak: .018, soft: 0, alpha: .92, lit: 1 });
export const chips = new Motes(260, { size: .014, color: [.30, .27, .22], grav: 9.8, drag: .9, life: 5, soft: 0, leaf: 0, lit: 1, streak: .004 });
export const sparks = new Motes(220, { size: .009, color: [9, 5.2, 2.2], add: true, grav: 7, drag: 2.2, life: .5, streak: .05 });
export const fire = new Motes(320, { size: .22, color: [3.4, 1.1, .28], add: true, grav: -1.4, drag: 2, life: .7, grow: 1.2, alpha: .5 });
export const dust = new Motes(160, { size: .34, color: [.30, .27, .25], grav: -.05, drag: 2.6, life: 1.7, grow: 1.8, alpha: .20, lit: 1 });
const flakes = new Motes(light3D ? 500 : phone ? 850 : 1100, { size: .024, color: LOOK.flake.color, grav: LOOK.flake.grav, drag: 2.4, life: 7, leaf: 1, soft: 0, lit: 1 });
let drift = 0;
// `yaw` is the way it blows. Whoever calls it is saying something: see runUpdate in main.js
export const wind = { x: 1, z: 0, s: 99, hard: 0, now: new V3(.5, 0, .2), push: new V3(), full: 0,          // `now` is what is seen, and calmer for whoever asked for less motion; `push` is what it does to a fight, the same for everybody
  gale(yaw, hard = 1) { this.x = Math.sin(yaw); this.z = Math.cos(yaw); this.s = -17; this.full = hard; this.hard = reduceMotion.matches ? hard * .35 : hard; if (fog) fog.pour(yaw + Math.PI, 1, 4); },
  update(dt, at, t) {
    if (this.s < 24) { this.s += 10.5 * dt; petals.sweep(at, dt); } const d = this.s - (at.x * this.x + at.z * this.z), here = this.s < 24 && d > -2 ? this.hard * Math.exp(-Math.max(0, d) * .2) * Math.min(1, (d + 2) / 2.6) : 0;
    gale.value.set(this.x, this.z, this.s, this.s < 24 ? this.hard : 0); this.now.set(.45 + Math.sin(t * .5) * .3 + Math.sin(t * 1.9) * .16 + this.x * here * 5.5, 0, .18 + Math.cos(t * .37) * .25 + this.z * here * 5.5); const k = this.hard > 0 ? here * this.full / this.hard * 5.5 : 0; this.push.set(this.x * k, 0, this.z * k); return here; } };
export const petals = { burst(x, y, z, n) { for (let i = 0; i < n * .55; i++) flakes.throw(x + rand(-.15, .15), y + rand(-.2, .2), z + rand(-.15, .15), rand(-2.6, 2.6), rand(.4, 3.4), rand(-2.6, 2.6), rand(3, 7), rand(.018, .034)); },
  // they come down all the time, and now and then the wind takes a tree at once
  update(dt, focus, t) { const gust = Math.max(0, Math.sin(t * .23) * Math.sin(t * .61 + 1)) ** 2, storm = clamp(sky2.fall - 1.4, 0, 2) / 2, c = Math.cos(VIEW.yaw), s = Math.sin(VIEW.yaw), W = .32 + storm * 2.0; BLOW.value.set(-c * W + s * W * .25, s * W + c * W * .25);
    drift += dt * (reduceMotion.matches ? 5 : (few ? 22 : 48) * LOOK.flake.rate * (sky2.fall + storm * 2) * (1 + 2.2 * gust));
    // in a storm they come in from one side and are gone out of the other, close by as well as far off
    for (; drift > 1; drift--) { const r = rand(-9, 9), f = rand(-5, 11) * (1 - storm * .25), lead = storm * rand(2, 7); flakes.throw(focus.x - c * (r - lead) + s * f, rand(storm > .2 ? .3 : 2.2, 5.5), focus.z + s * (r - lead) + c * f, rand(-.3, .7) + gust * 2, rand(-.2, .1) + storm * rand(0, .9), rand(-.3, .4) + gust, rand(6, 10) * (1 - storm * .45), rand(.016, .030) * LOOK.flake.size * (1 + storm * .7)); } },
  // the front of a gale: petals off the ground and out of the trees, all going one way
  sweep(at, dt) { const w = wind, n = (few ? 60 : 150) * dt * w.hard + rnd(); for (let i = 0; i < n; i++) { const s = rand(-10, 10), k = w.s + rand(-1.6, .4), x = w.x * k - w.z * s, z = w.z * k + w.x * s; if (Math.hypot(x - at.x, z - at.z) > 13) continue; const v = rand(9, 17) * w.hard; flakes.throw(x, rand(.02, 1) ** 2 * 2.4, z, w.x * v + rand(-1, 1), rand(.2, 2.2), w.z * v + rand(-1, 1), rand(2.2, 4.5), rand(.016, .030)); } },
  // what lies there lifts again when somebody comes through it
  stir(x, z, n, vx = 0, vz = 0) { for (let i = 0; i < n; i++) flakes.throw(x + rand(-.4, .4), .04, z + rand(-.4, .4), vx * rand(.1, .4) + rand(-.6, .6), rand(.6, 1.9), vz * rand(.1, .4) + rand(-.6, .6), rand(2, 4.5), rand(.016, .028)); } };
// ---- banks of fog that move through, in front of some and behind others
const banks = thick ? null : (() => { const n = light3D ? 14 : phone ? 22 : 34, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n; const a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set([rnd(), rnd(), rnd(), rnd()], i * 4); g.setAttribute('a', new THREE.InstancedBufferAttribute(a, 4));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { airHole: { value: HOLES }, fogColor: { value: scene.fog.color }, at: { value: new V3() }, amt: { value: 1 }, airSun: { value: AIR.sun }, airGlow: { value: AIR.glow }, airLow: { value: AIR.low }, airCut: { value: AIR.cut }, airDisc: { value: AIR.disc }, airOrb: { value: AIR.orb } },
    vertexShader: 'attribute vec4 a; uniform vec3 at, airLow; varying vec2 q; varying vec3 W; varying float s, him; void main(){ q = position.xy; s = a.w; him = distance(at + vec3(0., .9, 0.), cameraPosition); vec2 p = (fract(a.xy + airLow.z * vec2(.011 + a.z * .010, .004 * (a.w - .5)) - at.xz / 34.) - .5) * 34. + at.xz; vec3 c = vec3(p.x, .55 + a.z * 1.0, p.y); vec3 r = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]); W = c + r * q.x * (3.4 + a.w * 2.6) + vec3(0., q.y * (.9 + a.z * .8), 0.); gl_Position = projectionMatrix * viewMatrix * vec4(W, 1.); }',
    fragmentShader: `uniform vec3 fogColor; uniform float amt; varying vec2 q; varying vec3 W; varying float s, him; ${AIRF} void main(){ float d = length(q); if (d > 1.) discard; vec3 v = W - cameraPosition; float l = length(v), n = aN(vec3(W.xy * .8 + s * 30., airLow.z * .16 + W.z * .3)) * .65 + aN(vec3(W.xy * 2.1 - airLow.z * .1, s * 20.)) * .35; float k = pow(1. - d, 1.3) * smoothstep(.28, .78, n) * smoothstep(3.2, 7.5, l) * smoothstep(0., .5, W.y) * shut(W.xz) * smoothstep(.55, 2.3, abs(l - him)) * mix(.6, 1., step(him, l)); gl_FragColor = vec4(airColor(fogColor, v / l) * 1.06, k * .62 * amt); }` })); m.frustumCulled = false; m.renderOrder = 1; scene.add(m); return m; })();
// ---- rain: every drop is a line that falls, and starts again somewhere else
const rain = (() => { const n = few ? 700 : 1700, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n; const a = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) a[i] = rnd(); g.setAttribute('a', new THREE.InstancedBufferAttribute(a, 4));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, ...GLOWS, uniforms: { at: { value: new V3() }, t: { value: 0 }, lit: { value: lit }, hard: { value: 0 } }, vertexShader: 'attribute vec4 a; uniform vec3 at; uniform float t; varying float k; void main(){ vec2 w = vec2(-.16, .07); vec2 p = (fract(a.xy - at.xz / 18.) - .5) * 18. + at.xz; float y = 7. * (1. - fract(a.z + t * (1.5 + a.w * .5))); vec3 c = vec3(p.x + w.x * (7. - y), y, p.y + w.y * (7. - y)) + vec3(-w.x, 1., -w.y) * position.y * (.34 + a.w * .3); vec4 mv = viewMatrix * vec4(c, 1.); k = (.25 + .5 * a.w) * smoothstep(.8, 2.5, -mv.z) * (1. - position.y * .7); mv.x += position.x * (.0028 - mv.z * .00042); gl_Position = projectionMatrix * mv; }', fragmentShader: 'varying float k; uniform vec3 lit; uniform float hard; void main(){ gl_FragColor = vec4(lit * .9, k * .55 * hard); }' })); m.frustumCulled = false; m.renderOrder = 3; m.visible = false; scene.add(m); return m; })();
// ---- and where each one lands: a ring that opens and is gone
const drips = (() => { const n = few ? 130 : 340, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -1, -1, 0, 1, 1, 0, 1, 1, 0, -1], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n; const a = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) a[i] = rnd(); g.setAttribute('a', new THREE.InstancedBufferAttribute(a, 3));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, ...GLOWS, uniforms: rain.material.uniforms, vertexShader: LIE + 'attribute vec3 a; uniform vec3 at; uniform float t; varying vec2 q; varying float u; float hh(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 9871.3); } void main(){ q = position.xz; float s = t * (2.2 + a.z) + a.x * 7., n = floor(s); u = s - n; vec2 p = at.xz + (vec2(hh(a.xy + n), hh(a.yz + n * 1.7)) - .5) * 15.; vec4 w = lie(vec4(p.x + q.x * .16, 0., p.y + q.y * .16, 1.), .035); u += step(-.22, -w.y) * 0.; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: 'varying vec2 q; varying float u; uniform vec3 lit; uniform float hard; void main(){ float d = length(q), r = .12 + .8 * u, w = .05 + .08 * u; float k = smoothstep(w, 0., abs(d - r)) * (1. - u) + smoothstep(.22, .0, d) * smoothstep(.22, .0, u); gl_FragColor = vec4(lit * .8, k * .42 * hard); }' })); m.frustumCulled = false; m.renderOrder = 2; m.visible = false; scene.add(m); return m; })();
// ---- the glow round a flame, seen through fog
halos = (() => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = homes.length; g.setAttribute('a', new THREE.InstancedBufferAttribute(new Float32Array(homes.flatMap(h => [h.x, h.y, h.z])), 3));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, ...GLOWS, uniforms: { k: { value: 1 }, t: { value: 0 }, airCut: { value: AIR.cut }, airDisc: { value: AIR.disc }, airOrb: { value: AIR.orb } }, vertexShader: 'attribute vec3 a; uniform vec3 airCut; varying vec2 q; varying float f; void main(){ q = position.xy; vec4 mv = viewMatrix * vec4(a, 1.); float l = -mv.z; f = exp(-l * .055) * smoothstep(airCut.x, airCut.x + 1.5, l); mv.z += .35; mv.xy += q * (1.5 + l * .06); gl_Position = projectionMatrix * mv; }', fragmentShader: 'varying vec2 q; varying float f; uniform float k, t; void main(){ float d = length(q); if (d > 1.) discard; float g = pow(1. - d, 2.6) * .55 + pow(1. - d, 9.) * 1.4; gl_FragColor = vec4(vec3(1.35, .55, .19) * g * f * k * (.92 + .05 * sin(t * 9.) + .03 * sin(t * 23.)), 1.); }' })); m.frustumCulled = false; m.renderOrder = 2; scene.add(m); return m; })();

// ---------- every frame ----------
const _c = new THREE.Color(), _v = new V3(), _w2 = new V3(); let air = 0;
if (thick) fog = new Fog({ renderer, few, rnd, ground, trunks: TRUNKS, pond: [-13.4, -12.7], sun, AIRF, air: { fogColor: { value: scene.fog.color }, airSun: { value: AIR.sun }, airGlow: { value: AIR.glow }, airLow: { value: AIR.low }, airCut: { value: AIR.cut }, airDisc: { value: AIR.disc }, airOrb: { value: AIR.orb }, airHole: { value: HOLES } } });
export const fogOf = () => fog, wade = (list, dt) => { if (fog) fog.wade(list, dt); };
// `pall.k`: the mist closing on you, between one place and the next
export const pall = { k: 0 }, gutter = { k: 0 };      // and a breath strong enough to lay every flame here flat
// `at` is where the fight is, `far` how far the lens stands from it, `title` the opening shot
export function breathe(rdt, dt, t, at, far, title) {
  const P = PHASES[hour], k = snap ? 1 : 1 - Math.exp(-.45 * rdt), F = scene.fog; air += dt;
  const mix = (n, v) => now[n] = snap || now[n] === undefined ? v : now[n] + (v - now[n]) * k, hue = (n, h) => { snap ? col(n).setHex(h) : col(n).lerp(_c.setHex(h), k); return now[n]; };
  F.color.copy(hue('fog', P.fog)); hemi.color.copy(hue('sky', P.sky)); hemi.groundColor.copy(hue('gnd', P.gnd)); hemi.intensity = mix('hemi', P.hemi); sun.color.copy(hue('sunC', P.sun)); sun.intensity = mix('sunI', P.sunI); rim.color.copy(hue('rimC', P.rim)); rim.intensity = mix('rimI', P.rimI);
  if (sky2.dull > .01) { const q = sky2.dull; F.color.lerp(CLOUD, .5 * q); hemi.color.lerp(CLOUD, .45 * q); sun.color.lerp(CLOUD, .35 * q); sun.intensity *= 1 - .45 * q; rim.intensity *= 1 + .5 * q; }          // cloud over it
  P.glow.forEach((v, i) => { AIR.glow['xyz'[i]] = mix('g' + i, v); }); if (sky2.dull > .01) { AIR.glow.x *= 1 - .72 * sky2.dull; AIR.glow.y *= 1 - .45 * sky2.dull; AIR.glow.z *= 1 - .2 * sky2.dull; } P.tint.forEach((v, i) => lensM.uniforms.tint.value.setComponent(i, mix('t' + i, v))); lensM.uniforms.exposure.value = mix('exp', P.exp);
  // the light always comes over their shoulders and into your eyes: that is what makes a shape in fog
  const a = VIEW.yaw + mix('az', P.az), e = mix('el', P.el); _v.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
  // and what you see hanging there is lower than the light that comes from it, so that it is in the picture
  // an upright phone looks down more steeply: there it hangs lower, or it would be off the top of the glass
  const tall = cam.aspect < .8, D = P.disc, da = VIEW.yaw - (title ? tall ? -.115 : .10 : tall ? BESIDE[view] * .55 : BESIDE[view]), de = mix('de', P.high[0] + (P.high[1] - P.high[0]) * high) + (title ? tall ? .05 : .035 : tall ? -.165 : 0); AIR.sun.x = Math.sin(da) * Math.cos(de); AIR.sun.y = Math.sin(de); AIR.sun.z = Math.cos(da) * Math.cos(de);
  Object.assign(AIR.disc, { x: mix('d0', D[0]) * (1 - .8 * sky2.dull), y: mix('d1', D[1]) * (1 - .7 * sky2.dull), z: mix('d2', D[2]) * (1 - .6 * sky2.dull) }); Object.assign(AIR.orb, { x: mix('ds', P.size), y: mix('dm', hour === 2 ? 1 : 0), z: tall && !title ? -.19 : 0 }); shafts = mix('ray', P.ray);
  const g = 22 / (few ? 1024 : 2048) * 8, sx = Math.round(at.x / g) * g, sz = Math.round(at.z / g) * g; sun.target.position.set(sx, 0, sz); sun.position.set(sx, 0, sz).addScaledVector(_v, 22); rim.target.position.copy(at); rim.position.set(at.x + Math.sin(VIEW.yaw - .9) * 6, 4.2, at.z + Math.cos(VIEW.yaw - .9) * 6);
  F.near = Math.max(1.5, far * .92 + mix('near', P.near) - 5.6); F.far = far + mix('far', P.far) - 6.4; if (sky2.fog > .01) { F.near += (Math.max(1.5, far - 2.6) - F.near) * sky2.fog * .85; F.far += (far + 7.5 - F.far) * sky2.fog * .9; } if (pall.k > 0) { const q = 1 - (1 - pall.k) ** 2; F.near += (.6 - F.near) * q; F.far += (far + .8 - F.far) * q; } AIR.low.x = 1.25; AIR.low.y = mix('low', P.low); AIR.low.z = air; nearU.value = F.near; farU.value = F.far; mist.update(dt); sway.value = air * (reduceMotion.matches ? .3 : 1); if (banks) { banks.material.uniforms.at.value.copy(at); banks.material.uniforms.amt.value = title ? 1 : .78; }
  lit.set(F.color.r + sun.color.r * .5, F.color.g + sun.color.g * .5, F.color.b + sun.color.b * .5).multiplyScalar(1.15);
  const burn = mix('lamp', P.lamp); halos.material.uniforms.k.value = .35 + burn * .045; halos.material.uniforms.t.value = t; flame.color.setRGB(5.5, 2.3, .75).multiplyScalar((.5 + burn * .045) * (1 - .75 * gutter.k));
  const near = homes.map(h => [h, h.distanceToSquared(at) + (h.out ? 1e6 : 0)]).sort((x, y) => x[1] - y[1]); gutter.k = Math.max(0, gutter.k - dt * .8); lamps.forEach((l, i) => { l.position.copy(near[i][0]); l.position.y += .05; l.intensity = near[i][0].out ? 0 : burn * (1 - .8 * gutter.k) * (.92 + Math.sin(t * 13 + i) * .04 + Math.sin(t * 7.3) * .04); });
  const wk = 1 - Math.exp(-.5 * dt); sky2.rain += (sky2.wantRain - sky2.rain) * wk; sky2.fall += (sky2.wantFall - sky2.fall) * wk; sky2.fog += (sky2.wantFog - sky2.fog) * wk; sky2.dull += (sky2.wantDull - sky2.dull) * wk; SOAK.value = sky2.rain; rain.visible = drips.visible = sky2.rain > .02; if (rain.visible) { rain.material.uniforms.at.value.copy(at); rain.material.uniforms.t.value = air; rain.material.uniforms.hard.value = Math.min(1, sky2.rain); rain.geometry.instanceCount = Math.ceil((few ? 700 : 1700) * Math.min(1, .25 + sky2.rain)); }
  sky2.bolt += dt; { const b = sky2.bolt, L = b < 1.6 && !reduceMotion.matches ? Math.max(Math.exp(-b * 8) * .62, b > .20 ? Math.exp(-(b - .20) * 3.2) : 0) : 0; AIR.cut.z = L > .01 ? L : 0; if (L > .01) { rim.intensity += 7 * L; hemi.intensity += .5 * L; } }
  if (fog) fog.update(dt, { wind: _w2.set(Math.sin(t * .043) * .34, 0, Math.cos(t * .031) * .30), gale: gale.value, pall: pall.k, calm: reduceMotion.matches ? .45 : 1 });
  relight(); snap = false; wind.update(dt, at, t); petals.update(dt, at, t); for (const m of all) m.update(dt); dome.position.copy(cam.position);
}
addEventListener('resize', resize); fit(tier.at);
