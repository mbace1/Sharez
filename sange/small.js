// ---------- small things ----------
// None of it matters to the fight, and nobody is told about it. A redwood drops its needles when
// something heavy lands beside it. In the burnt hollows something is watching, until you come too close.
// Moths go round the lanterns; there are fish in the black pond, and frogs that hear you first.
import * as THREE from './vendor/three.module.min.js';
import { GLOWS, HOLLOWS, Motes, PLUMES, POND, STAINS, GAPS, WATER, few, ground, homes, reduceMotion, scene } from './place.js?v=18';

const V3 = THREE.Vector3, rand = (a, b) => a + Math.random() * (b - a), some = p => Math.random() < p, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const cards = (n, put) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n; const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); if (put) for (let i = 0; i < n; i++) a.setXYZW(i, ...put(i)); g.setAttribute('a', a); return g; };
const show = (g, o) => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, ...o })); m.frustumCulled = false; m.renderOrder = 2; scene.add(m); return m; };

// ---- what the trees let go of
const needles = new Motes(few ? 160 : 320, { size: .05, color: [.085, .060, .032], grav: 1.5, drag: 2.2, life: 7, leaf: 1, soft: 0, lit: 1, wide: .10 });
const tops = new Motes(40, { size: .16, color: [.34, .28, .19], grav: 2.6, drag: 1.8, life: 6, leaf: 1, soft: 0, lit: 1, wide: .055 });
const fluff = new Motes(few ? 90 : 180, { size: .01, color: [.60, .54, .46], grav: .35, drag: 2.6, life: 4, leaf: 1, soft: 0, lit: 1, wide: .8 });
const breathM = new Motes(60, { size: .09, color: [.95, .97, 1.05], grav: -.05, drag: 2.6, life: 1.5, grow: 2.8, alpha: .22, lit: 1 }), drops = new Motes(90, { size: .008, color: [.55, .60, .68], grav: 9, drag: .4, life: .7, streak: .03, soft: 0, alpha: .7, lit: 1 });
export const litter = {
  fall(x, y, z, n, wide = .3) { for (let i = 0; i < n; i++) needles.throw(x + rand(-wide, wide), y + rand(-.3, .3), z + rand(-wide, wide), rand(-.5, .5), rand(-.4, .1), rand(-.5, .5), rand(4, 8), rand(.030, .062)); },
  // something heavy came down: it is felt in the crowns, and a moment later here
  shake(x, z, k = 1) { due.push({ t: .25, x, z, n: Math.round((few ? 26 : 60) * k) }); },
};
const due = [];

// ---- something is looking
// A pair of eyes is two cards. They open, they blink, they are a little lower or higher than last time; and they shut before you are sure
const homesOf = [...HOLLOWS.map(h => ({ x: h.x + Math.sin(h.yaw) * h.r * .82, z: h.z + Math.cos(h.yaw) * h.r * .82, h: Math.min(1.5, h.h * .55), yaw: h.yaw })), ...GAPS];
export const PAIRS = few ? 3 : 6, eyes = Array.from({ length: PAIRS }, (_, i) => ({ k: 0, on: false, t: rand(1, 9) + i, blink: 2, x: 0, y: 0, z: 0, yaw: 0, s: 1, home: -1 })), eyeG = cards(PAIRS * 2), eyeK = new THREE.InstancedBufferAttribute(new Float32Array(PAIRS * 2), 1); eyeG.setAttribute('k', eyeK);
const eyeM = show(eyeG, { ...GLOWS, vertexShader: 'attribute vec4 a; attribute float k; varying vec2 q; varying float K; void main(){ q = position.xy; K = k; vec4 mv = viewMatrix * vec4(a.xyz, 1.); mv.xy += q * a.w * vec2(1.25, .9 * smoothstep(0., .6, k) + .05); gl_Position = projectionMatrix * mv; }', fragmentShader: 'varying vec2 q; varying float K; void main(){ float d = length(q); if (d > 1. || K < .02) discard; float c = smoothstep(.62, .40, d), g = pow(1. - d, 2.); gl_FragColor = vec4(vec3(.95, .92, .62) * (c * 1.1 + g * .30) * smoothstep(.0, .5, K), 1.); }' });
function watch(dt, players) {
  const A = eyeG.attributes.a; for (let i = 0; i < PAIRS; i++) { const e = eyes[i]; e.t -= dt; e.blink -= dt;
    const near = e.on && players.some(p => Math.hypot(p.pos.x - e.x, p.pos.z - e.z) < 5.6);
    if (e.on ? e.t <= 0 || near : e.t <= 0) { e.on = !e.on && !near; e.t = e.on ? rand(5, 14) : near ? rand(6, 14) : rand(2, 9);
      if (e.on) { let h = -1; for (let t = 0; t < 8; t++) { h = Math.random() * homesOf.length | 0; const o = homesOf[h]; if (!eyes.some(q => q !== e && q.home === h && q.on) && !players.some(p => Math.hypot(p.pos.x - o.x, p.pos.z - o.z) < 7.5)) break; h = -1; } if (h < 0) { e.on = false; e.t = 2; } else { const o = homesOf[h]; Object.assign(e, { home: h, s: rand(.8, 1.35), yaw: o.yaw + rand(-.4, .4), x: o.x, z: o.z, y: ground(o.x, o.z) + o.h * rand(.6, 1) }); } } }
    if (e.blink <= -.13) e.blink = some(.25) ? .12 : rand(1.5, 6); const to = e.on && e.blink > 0 ? 1 : 0; e.k += clamp(to - e.k, -dt * 16, dt * (e.blink > 0 && e.k < .05 ? 5 : 16));
    for (let s = 0; s < 2; s++) { const w = (s ? 1 : -1) * .046 * e.s; A.setXYZW(i * 2 + s, e.x + Math.cos(e.yaw) * w, e.y, e.z - Math.sin(e.yaw) * w, .036 * e.s); eyeK.setX(i * 2 + s, e.k); } }
  A.needsUpdate = eyeK.needsUpdate = true;
}

// ---- moths
let mothV; const MOTHS = few ? 2 : 5, mothM = show(cards(homes.length * MOTHS, i => { const h = homes[i / MOTHS | 0]; return [h.x, h.y, h.z, i * 1.618 % 1 + (i / MOTHS | 0) * 7]; }), { ...STAINS, uniforms: { t: { value: 0 } },
  vertexShader: 'attribute vec4 a; uniform float t; varying vec2 q; varying float lit; void main(){ q = position.xy; float s = fract(a.w) * 6.2832 + a.w, T = t * (1.5 + fract(a.w * 3.7)); float r = .20 + .26 * (.5 + .5 * sin(T * .73 + s * 3.)) + .06 * sin(T * 5.1 + s); vec3 c = a.xyz + vec3(sin(T * 1.9 + s) * r, .10 * sin(T * 2.7 + s * 2.) + .07 * sin(T * 6.3 + s) + .05, cos(T * 1.9 + s + .6 * sin(T * .9)) * r); lit = 1. / (1. + 9. * r * r); float f = .25 + .75 * abs(sin(t * 34. + s * 5.)); vec4 mv = viewMatrix * vec4(c, 1.); mv.z += .02; float an = sin(T * 2.3 + s) * .8; vec2 p = vec2(q.x * f, q.y * .72) * .026; mv.xy += vec2(p.x * cos(an) - p.y * sin(an), p.x * sin(an) + p.y * cos(an)); gl_Position = projectionMatrix * mv; }',
  fragmentShader: 'varying vec2 q; varying float lit; void main(){ float w = abs(q.x), k = smoothstep(1., .8, w + abs(q.y + .35 - w * .9) * 1.3) + smoothstep(.16, .08, w) * step(abs(q.y), .6); if (k < .3) discard; gl_FragColor = vec4(vec3(1.25, .74, .36) * lit * (.55 + .45 * w), .95); }' });

// ---- the pond
const rings = Array.from({ length: 6 }, () => ({ t: 9, x: 0, z: 0, r: 1 })), ringM = show(cards(6), { ...GLOWS, vertexShader: 'attribute vec4 a; varying vec2 q; varying float t; void main(){ q = position.xy; t = a.w; float r = t * a.z; vec3 c = vec3(a.x + q.x * r, ' + (WATER + .012).toFixed(3) + ', a.y + q.y * r); if (t > 1.) c = vec3(0., -9., 0.); gl_Position = projectionMatrix * viewMatrix * vec4(c, 1.); }', fragmentShader: 'varying vec2 q; varying float t; void main(){ float d = length(q), k = smoothstep(.10, .0, abs(d - .92)) + .5 * smoothstep(.08, 0., abs(d - .62)) * step(.25, t); gl_FragColor = vec4(vec3(.26, .29, .36) * k * (1. - t) * (1. - t) * smoothstep(.02, .22, t), 1.); }' });
export const KOI = few ? 2 : 5, koi = Array.from({ length: KOI }, (_, i) => ({ a: i * 1.3, r: 1.2 + i * .42, v: (i % 2 ? 1 : -1) * rand(.10, .2), up: 0, t: rand(1, 9), tone: i })), koiG = cards(KOI), koiB = new THREE.InstancedBufferAttribute(new Float32Array(KOI * 3), 3); koiG.setAttribute('b', koiB);
const koiM = show(koiG, { ...STAINS, uniforms: { t: { value: 0 } }, vertexShader: 'attribute vec4 a; attribute vec3 b; uniform float t; varying vec2 q; varying vec3 B; void main(){ q = position.xy; B = b; vec2 d = vec2(sin(a.z), cos(a.z)); float bend = sin(t * 5. + b.y * 3. - q.y * 1.7) * .035 * (1.2 - q.y); vec2 p = a.xy + d * q.y * .27 + vec2(d.y, -d.x) * (q.x * .085 + bend); gl_Position = projectionMatrix * viewMatrix * vec4(p.x, ' + (WATER + .008).toFixed(3) + ', p.y, 1.); }',
  fragmentShader: 'varying vec2 q; varying vec3 B; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9, 78.2))) * 43758.5); } void main(){ float y = q.y, x = abs(q.x), w = y > -.42 ? .10 + .42 * sqrt(max(0., 1. - pow((y - .28) / .72, 2.))) * step(y, 1.) : .10 + 1.25 * max(0., -.52 - y), e = smoothstep(w, w - .12, x) * step(y, .97); if (y < -.70) e *= smoothstep(0., .10, x - (-.70 - y) * 1.1); e = max(e, .55 * smoothstep(1., .6, length((vec2(x, y) - vec2(.62 - (y - .42) * .5, .42)) / vec2(.26, .13)))); if (e < .02) discard; float spot = smoothstep(.42, .56, h(floor(vec2(q.x * 1.4 + 3., y * 2.6 + B.y * 7.)))); vec3 c = mix(vec3(.62, .55, .50), vec3(.70, .17, .05), spot); gl_FragColor = vec4(c * .34, e * min(1., B.x * 1.25)); }' });
export const frogs = Array.from({ length: few ? 1 : 3 }, (_, i) => ({ home: null, t: 0, jump: 0, i })), frogG = new THREE.SphereGeometry(.055, 7, 5).scale(1, .72, 1.25), frogMat = new THREE.MeshStandardMaterial({ color: 0x1c2415, roughness: .45 }), shore = [];
for (let i = 0; i < 60; i++) { const a = i / 60 * 6.283; for (let r = 2.5; r < 7.5; r += .1) { const x = POND.x + Math.sin(a) * r, z = POND.z + Math.cos(a) * r; if (ground(x, z) > WATER + .05) { if (Math.hypot(x, z) < 15.5) shore.push([x, z, a]); break; } } }
for (const f of frogs) { f.m = new THREE.Mesh(frogG, frogMat); f.m.castShadow = true; f.m.visible = false; scene.add(f.m); }
const ring = (x, z, r) => { const o = rings.reduce((m, q) => q.t > m.t ? q : m); Object.assign(o, { t: 0, x, z, r }); };
function pond(dt, t, players, say) {
  const by = players.reduce((m, p) => Math.min(m, Math.hypot(p.pos.x - POND.x, p.pos.z - POND.z)), 99), A = koiG.attributes.a, R = ringM.geometry.attributes.a; koiM.visible = ringM.visible = by < 24; if (!koiM.visible) return;
  koi.forEach((k, i) => { k.t -= dt; if (k.t <= 0) { k.rise = !k.rise; k.t = k.rise ? rand(1.8, 4) : rand(3, 10); if (k.rise && some(.6)) k.kiss = .9; } if (k.kiss > 0 && (k.kiss -= dt) <= 0) { ring(k.x, k.z, rand(.5, .9)); }
    k.up += clamp((k.rise ? .75 : by < 7 ? 0 : .12) - k.up, -dt * .9, dt * .5); k.a += k.v * dt * (1 + .5 * Math.sin(t * .7 + i * 2) + (by < 6.5 ? 2 : 0)); const r = k.r + .5 * Math.sin(k.a * 1.7 + i); k.x = POND.x + 1.3 + Math.sin(k.a) * r; k.z = POND.z + 1.1 + Math.cos(k.a) * r; A.setXYZW(i, k.x, k.z, k.a + (k.v > 0 ? 1 : -1) * 1.5708, 0); koiB.setXYZ(i, k.up, i, 0); });
  rings.forEach((o, i) => { o.t += dt / 1.7; R.setXYZW(i, o.x, o.z, o.r, Math.min(1.01, o.t)); }); A.needsUpdate = koiB.needsUpdate = R.needsUpdate = true; koiM.material.uniforms.t.value = t;
  for (const f of frogs) { if (!shore.length) break; f.t -= dt; const m = f.m;
    if (f.jump > 0) { f.jump += dt / .46; const u = Math.min(1, f.jump - 1e-3); m.position.set(f.x + Math.sin(f.to) * 1.1 * u, f.y + (WATER - f.y) * u + 1.5 * u * (1 - u) * .8, f.z + Math.cos(f.to) * 1.1 * u); m.rotation.x = -.8 + 1.7 * u; if (f.jump >= 1) { f.jump = 0; f.home = null; m.visible = false; f.t = rand(12, 26); ring(m.position.x, m.position.z, .9); say('plop'); } continue; }
    if (!f.home) { if (f.t <= 0) { const s = shore[Math.random() * shore.length | 0]; if (players.some(p => Math.hypot(p.pos.x - s[0], p.pos.z - s[1]) < 5)) { f.t = 3; continue; } f.home = s; f.x = s[0]; f.z = s[1]; f.y = ground(s[0], s[1]) + .03; f.to = s[2] + Math.PI + rand(-.4, .4); m.position.set(f.x, f.y, f.z); m.rotation.set(0, f.to, 0, 'YXZ'); m.visible = true; f.croak = rand(2, 9); } continue; }
    m.scale.y = 1 + .05 * Math.sin(t * 9 + f.i); if ((f.croak -= dt) <= 0) { f.croak = rand(5, 16); if (by < 14) say('croak'); }
    if (players.some(p => Math.hypot(p.pos.x - f.x, p.pos.z - f.z) < 2.7)) { f.jump = 1e-3; } }
}

// ---- the pale grass, cut
export const reap = { any: false,
  // `x`, `z`, `y`: where the edge is; `y` above the ground
  at(x, y, z) { const P = PLUMES.at, C = PLUMES.cut; let n = 0; if (!C || x * x + z * z < 70) return 0; for (let i = 0, k = 0; i < P.length; i += 4, k++) { const dx = P[i] - x, dz = P[i + 2] - z; if (dx * dx + dz * dz > .16) continue; const h = clamp((y - .05 + rand(-.08, .08)) / P[i + 3], .22, 1.2); if (C.array[k] <= h + .1) continue; C.array[k] = h; n++; this.any = true;
      for (let j = 0; j < 4; j++) tops.throw(P[i] + rand(-.12, .12), h * P[i + 3] + rand(.05, .5), P[i + 2] + rand(-.12, .12), rand(-.9, .9), rand(.5, 1.6), rand(-.9, .9), rand(4, 7), rand(.08, .17)); for (let j = 0; j < 7; j++) fluff.throw(P[i] + rand(-.10, .10), P[i + 3] * rand(h, 1.5), P[i + 2] + rand(-.10, .10), rand(-.5, .5), rand(0, .8), rand(-.5, .5), rand(2.5, 5), rand(.006, .013)); }
    if (n) C.needsUpdate = true; return n; },
  // and by the next place it has grown
  grow() { if (this.any) { PLUMES.cut.array.fill(9); PLUMES.cut.needsUpdate = true; this.any = false; } } };

// ---- the living breathe, and it can be seen that they do
const mouth = new V3();
export function living(p, dt, rain) {
  if (!p.pup || !p.pup.body) return; const work = p.pup.nerves ? p.pup.nerves.work : 0; p.airT = (p.airT ?? rand(0, 2)) - dt * (1 + 1.6 * work);
  if (p.airT <= .55) { if (p.airT <= 0) p.airT = 3.1; else if (some(20 * dt)) { p.pup.bone('head').getWorldPosition(mouth); const s = Math.sin(p.yaw), c = Math.cos(p.yaw); breathM.throw(mouth.x + s * .16, mouth.y + .03 - ground(mouth.x, mouth.z), mouth.z + c * .16, s * .55 + rand(-.08, .08), -.05, c * .55 + rand(-.08, .08), rand(.9, 1.5), rand(.05, .085)); } }
  if (rain > .15 && some(9 * rain * dt)) { p.pup.bone('head').getWorldPosition(mouth); const a = rand(0, 6.283); drops.throw(mouth.x + Math.sin(a) * .30, mouth.y + .06 - ground(mouth.x, mouth.z), mouth.z + Math.cos(a) * .30, 0, 0, 0, .55, .007); }
}

let sift = 0;
export function smallThings(dt, t, players, rain, say) {
  if (dt <= 0) return; const calm = reduceMotion.matches;
  for (let i = due.length - 1; i >= 0; i--) { const d = due[i]; if ((d.t -= dt) > 0) continue; due.splice(i, 1); for (let k = 0; k < d.n; k++) { const a = rand(0, 6.283), r = 5.5 * Math.sqrt(Math.random()); needles.throw(d.x + Math.sin(a) * r, rand(3, 7), d.z + Math.cos(a) * r, rand(-.3, .3), rand(-.6, 0), rand(-.3, .3), rand(5, 9), rand(.030, .060)); } }
  // and all the time, a few, out at the edge where the trees are
  sift += dt * (calm ? .5 : few ? 2 : 5); for (; sift > 1; sift--) { const a = rand(0, 6.283), r = rand(10.5, 16); needles.throw(Math.sin(a) * r, rand(3, 7), Math.cos(a) * r, rand(-.2, .2), 0, rand(-.2, .2), rand(6, 9), rand(.028, .055)); }
  watch(dt, players); mothM.material.uniforms.t.value = calm ? t * .4 : t; if (homes.v !== mothV) { mothV = homes.v; const a = mothM.geometry.attributes.a; for (let i = 0; i < a.count; i++) { const h = homes[i / MOTHS | 0]; a.setY(i, h.y - (h.out ? 60 : 0)); } a.needsUpdate = true; } pond(dt, t, players, say); for (const p of players) if (!p.dead) living(p, dt, rain);
}
