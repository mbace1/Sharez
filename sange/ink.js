// Three things drawn over the wood, all with the same brush: the ground a blow is
// about to land on, the path of a blade, and a life. Nothing here decides anything.
import * as THREE from './vendor/three.module.min.js';
import { GLOWS, LIE } from './place.js?v=25';

const V3 = THREE.Vector3;
const BRUSH = `
  float bH(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float bN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(bH(i), bH(i + vec2(1, 0)), f.x), mix(bH(i + vec2(0, 1)), bH(i + vec2(1, 1)), f.x), f.y); }`;
const flat = o => ({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, ...o });

// ---------- where a blow will land ----------
// Ink soaks into the ground in the shape of the blow, inside one thin red line. The red
// runs out from whoever is striking, and when it reaches the line, that is the moment.
const fans = {}, fan = arc => fans[arc.toFixed(2)] ||= new THREE.RingGeometry(0, 1, 28, 8, Math.PI / 2 - arc, arc * 2).rotateX(-Math.PI / 2).scale(1, 1, -1);
const strip = new THREE.PlaneGeometry(1, 1, 2, 18).rotateX(-Math.PI / 2).translate(0, 0, .5);
// for somebody who has never yet stepped out of one, it is red from the first moment and has a whole line round it
export const LOUD = { value: 0 };
const MARK = {
  vertexShader: LIE + 'uniform vec2 size; varying vec2 p; void main(){ p = position.xz * size; gl_Position = projectionMatrix * viewMatrix * lie(modelMatrix * vec4(position, 1.), .045); }',
  fragmentShader: `uniform vec2 size; uniform float arc, t, now, loud; varying vec2 p; ${BRUSH}
    void main(){
      float r = length(p), run, e;                                       // how far along the blow, and how far inside its edge, in metres
      if (arc < 0.) { run = p.y / size.y; e = min(size.x * .5 - abs(p.x), min(p.y + .02, size.y - p.y)); }
      else { run = r / size.x; e = size.x - r; if (arc < 3.) e = min(e, (arc - abs(atan(p.x, p.y))) * r); }
      // hairs of the brush run away from whoever strikes
      float across = arc < 0. ? p.x : atan(p.x, p.y) * 2.2, along = arc < 0. ? p.y : r;
      float hair = bN(vec2(across * 16., along * 1.3)) * .6 + bN(vec2(across * 41., along * 3.)) * .4, blot = bN(p * 2.6) * .6 + bN(p * 9.) * .4;
      float soak = smoothstep(-.01, .05, e - .15 * blot * hair) * (.66 + .34 * hair), pool = smoothstep(.34, .03, e) * .22;
      float lead = t + (hair - .5) * (.20 * (1. - t)) , d = (lead - run) * (arc < 0. ? size.y : size.x);          // metres behind the front of the red
      float red = smoothstep(0., .05, d) * (.42 + .58 * smoothstep(.95, 0., d)) * (.45 + .55 * hair);
      float thick = .012 + .034 * bN(p * 1.7 + 9.), line = smoothstep(.004, .014, e) * smoothstep(thick + .012, thick, e) * smoothstep(.16, .42, bN(vec2(across * 7., along * 7.)) + .25 * t);
      line = max(line, loud * smoothstep(.004, .014, e) * smoothstep(.062, .050, e)); float near = max(smoothstep(.55, 1., t), loud * .7);
      float a = soak * (mix(.30, .46, t) + pool); vec3 c = vec3(.014, .008, .012);
      float w = soak * clamp(red * (.34 + .40 * t) + now * .30 + loud * .40, 0., 1.); c = mix(c, vec3(.52, .018, .014) * (1. + .5 * near + .5 * now), w); a = max(a, w);
      float l = line * mix(.55, 1., near); c = mix(c, vec3(.80, .035, .025) * (1. + .35 * near + .4 * now), l); a = max(a, l);
      gl_FragColor = vec4(c, a * smoothstep(0., .08, t + now)); }`,
};
export class Marks {
  constructor(scene, n = 20) { this.all = Array.from({ length: n }, () => { const m = new THREE.Mesh(strip, new THREE.ShaderMaterial(flat({ ...MARK, uniforms: { size: { value: new THREE.Vector2(1, 1) }, arc: { value: -1 }, t: { value: 0 }, now: { value: 0 }, loud: LOUD } }))); m.visible = false; m.frustumCulled = false; m.renderOrder = 1; scene.add(m); return m; }); this.i = 0; }
  begin() { this.i = 0; }
  // a fan `arc` either side of `yaw` and `r` long; or, with no arc, a lane `wide` across
  put(x, z, yaw, r, arc, t, now = 0, wide = .85) {
    const m = this.all[this.i++]; if (!m) return; const lane = arc === undefined, u = m.material.uniforms;
    m.visible = true; m.geometry = lane ? strip : fan(arc); m.position.set(x, 0, z); m.rotation.y = yaw; m.scale.set(lane ? wide : r, 1, r); u.size.value.set(lane ? wide : r, r); u.arc.value = lane ? -1 : arc; u.t.value = t; u.now.value = now;
  }
  end() { for (let i = this.i; i < this.all.length; i++) this.all[i].visible = false; }
}

// ---------- the path of a blade ----------
// One pull of a wide brush: full where the steel is, broken into hairs where it has been.
// A strike can be over in three pictures, so the path between them is drawn as the arc it
// was, around the man, and not as the straight line between two places the tip was seen.
const HIST = 12, SUB = 8, ROWS = (HIST - 1) * SUB + 1, COLS = [0, .3, .62, .9, 1], K = COLS.length;
export class Stroke {
  constructor(scene, mine) {
    const g = this.g = new THREE.BufferGeometry(), idx = [], n = ROWS * K; this.scene = scene;
    this.P = new Float32Array(n * 3); this.A = new Float32Array(n * 3); g.setAttribute('position', new THREE.BufferAttribute(this.P, 3)); g.setAttribute('a', new THREE.BufferAttribute(this.A, 3));
    for (let i = 0; i < ROWS - 1; i++) for (let j = 0; j < K - 1; j++) { const a = i * K + j; idx.push(a, a + 1, a + K, a + 1, a + K + 1, a + K); } g.setIndex(idx);
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ink: { value: mine ? new V3(1.05, .92, .90) : new V3(.050, .028, .026) }, edge: { value: mine ? new V3(2.5, 2.15, 2.1) : new V3(.40, .13, .08) }, body: { value: mine ? .82 : .70 }, seed: { value: Math.random() * 50 } },
      vertexShader: 'attribute vec3 a; varying vec3 v; varying float off; void main(){ v = a; vec4 p = modelViewMatrix * vec4(position, 1.); off = -p.z; gl_Position = projectionMatrix * p; }',
      fragmentShader: `uniform vec3 ink, edge; uniform float body, seed; varying vec3 v; varying float off; ${BRUSH}
        void main(){ float u = v.x, w = v.y; float hair = bN(vec2(w * 30. + seed, u * 2.2)) * .65 + bN(vec2(w * 70., u * 5. + seed)) * .35;
          float dry = .36 + .72 * u - .42 * w * w, wet = smoothstep(dry - .07, dry + .13, hair) * smoothstep(1., .55, u), far = pow(w, 1.25) * smoothstep(1., .965, w);      // never a solid sheet: hairs, and fewer of them towards the hand
          wet = max(wet, smoothstep(.60, .80, w + .16 * (hair - .5)) * smoothstep(.66 + .3 * (hair - .5), .20, u) * .92);      // but the brush was full where the point went, and just now
          float rim = smoothstep(.90, .955, w) * smoothstep(1., .975, w) * smoothstep(.75, .1, u) * smoothstep(.34, .56, bN(vec2(w * 90. + seed, u * 7.))); vec3 c = mix(ink, edge, rim);
          gl_FragColor = vec4(c, smoothstep(0., .3, v.z * 1.3 - .95 * bN(vec2(w * 24. + seed, u * 3.))) * clamp(wet * far * body + rim * .8 * wet, 0., 1.) * smoothstep(1.2, 3.2, off)); }` })); this.m.frustumCulled = false; this.m.visible = false; this.m.renderOrder = 3; scene.add(this.m);
    this.h = Array.from({ length: HIST }, () => ({ a: new V3(), b: new V3(), v: 0 })); this.on = 0; this.fresh = true;
  }
  // null: his own ink again
  tint(hue) { if (this.hue === hue) return; this.hue = hue; const u = this.m.material.uniforms; this.own ||= [u.ink.value.clone(), u.edge.value.clone(), u.body.value]; const [i, e, b] = this.own; if (!hue) { u.ink.value.copy(i); u.edge.value.copy(e); u.body.value = b; return; } u.ink.value.copy(hue).multiplyScalar(1.7); u.edge.value.copy(hue).multiplyScalar(1.2).addScalar(1.5); u.body.value = 1; }
  step(dt, base, tip, want, cx, cz) {
    this.on += (want - this.on) * (1 - Math.exp(-(want ? 70 : 13) * dt)); if (this.on < .01 && !want) { this.m.visible = false; this.fresh = true; return; }
    const h = this.h; if (this.fresh) { for (const p of h) { p.a.copy(base); p.b.copy(tip); p.v = 0; } this.fresh = false; this.at = null; this.way = 0; if (want) this.m.material.uniforms.seed.value = Math.random() * 50; }
    if (dt > 0) {
      // the stroke is as long as the time it took, not as many pictures: when the steel stops in somebody, the ink stays in the air
      this.due = (this.due || 0) + dt; const p = this.due >= .0125 ? h.pop() : h.shift(); if (this.due >= .0125) this.due = Math.min(.0125, this.due - .0125); 
      // a brush lands on its point and widens with the pull. By the way it has gone, never by the clock: steel held still above his head paints nothing
      const way = this.at ? this.at.distanceTo(tip) : 0; (this.at ||= new V3()).copy(tip); this.way = !want || this.way === undefined ? 0 : way > 4 * dt ? this.way + way : this.way; const wide = Math.min(1, this.way / 1.5); p.a.copy(tip).lerp(base, .12 + .88 * wide * wide * (3 - 2 * wide)); p.b.copy(tip); p.v = want * Math.min(1, this.way / .7); h.unshift(p); }
    // round his shoulders: which way and how far, so that a cut that comes down over his head is as round as one that goes about him.
    // How fast it was going at each place counts for how it bends: places close together do not make a corner
    const N = HIST, cy = 1.2, D = this.D ||= new Float32Array(N * 8), G = this.G ||= new Float32Array(N * 8), S = this.S ||= new Float32Array(N), P = this.P, A = this.A, V = this.V ||= new Float32Array(8);
    for (let i = 0; i < N; i++) for (let j = 0; j < 2; j++) { const q = j ? h[i].b : h[i].a, x = q.x - cx, y = q.y - cy, z = q.z - cz, l = Math.hypot(x, y, z) || 1, o = i * 8 + j * 4; D[o] = x / l; D[o + 1] = y / l; D[o + 2] = z / l; D[o + 3] = l; }
    for (let i = 0; i < N - 1; i++) { const o = i * 8 + 4; S[i] = Math.max(.004, Math.acos(Math.max(-1, Math.min(1, D[o] * D[o + 8] + D[o + 1] * D[o + 9] + D[o + 2] * D[o + 10]))) + .5 * Math.abs(D[o + 3] - D[o + 11])); }
    for (let i = 0; i < N; i++) { const l = S[Math.max(0, i - 1)], n = S[Math.min(N - 2, i)], o = i * 8; for (let c = 0; c < 8; c++) { const p = i ? (D[o + c] - D[o + c - 8]) / l : 0, q = i < N - 1 ? (D[o + c + 8] - D[o + c]) / n : 0; G[o + c] = !i ? q : i === N - 1 ? p : (p * n + q * l) / (l + n); } }
    for (let r = 0; r < ROWS; r++) {
      const x = r / SUB, i = Math.min(N - 2, x | 0), t = x - i, t2 = t * t, t3 = t2 * t, o0 = i * 8, w0 = 2 * t3 - 3 * t2 + 1, w1 = 3 * t2 - 2 * t3, g0 = (t3 - 2 * t2 + t) * S[i], g1 = (t3 - t2) * S[i];
      for (let c = 0; c < 8; c++) V[c] = w0 * D[o0 + c] + w1 * D[o0 + 8 + c] + g0 * G[o0 + c] + g1 * G[o0 + 8 + c];
      const la = V[3] / (Math.hypot(V[0], V[1], V[2]) || 1), lb = V[7] / (Math.hypot(V[4], V[5], V[6]) || 1), ax = cx + V[0] * la, ay = cy + V[1] * la, az = cz + V[2] * la, bx = cx + V[4] * lb, by = cy + V[5] * lb, bz = cz + V[6] * lb, u = r / (ROWS - 1), live = this.on * (h[i].v + (h[i + 1].v - h[i].v) * t);
      for (let c = 0; c < K; c++) { const o = (r * K + c) * 3, k = COLS[c]; P[o] = ax + (bx - ax) * k; P[o + 1] = ay + (by - ay) * k; P[o + 2] = az + (bz - az) * k; A[o] = u; A[o + 1] = k; A[o + 2] = live; }
    }
    this.g.attributes.position.needsUpdate = this.g.attributes.a.needsUpdate = true; this.m.visible = true;
  }
  free() { this.scene.remove(this.m); this.g.dispose(); this.m.material.dispose(); }
}

// ---------- a point ----------
// A thrust has no arc to draw, so it gets the other thing a brush does: one line, drawn fast
export class Needles {
  constructor(scene, n = 5) {
    const g = new THREE.PlaneGeometry(1, 1, 12, 2).translate(.5, 0, 0); this.i = 0;
    this.all = Array.from({ length: n }, () => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { a: { value: new V3() }, b: { value: new V3() }, t: { value: 9 }, w: { value: .1 }, seed: { value: 0 }, ink: { value: new V3() } },
      vertexShader: 'uniform vec3 a, b; uniform float w; varying vec2 q; void main(){ q = vec2(position.x, position.y * 2.); vec4 A = viewMatrix * vec4(a, 1.), B = viewMatrix * vec4(b, 1.); vec2 d = B.xy - A.xy * (B.z / A.z); d = length(d) < .001 ? vec2(0., 1.) : normalize(d); vec4 c = mix(A, B, q.x); c.xy += vec2(-d.y, d.x) * q.y * w; gl_Position = projectionMatrix * c; }',
      fragmentShader: `uniform float t, seed; uniform vec3 ink; varying vec2 q; ${BRUSH} void main(){ float hair = bN(vec2(q.y * 9. + seed, q.x * 3.)) * .6 + bN(vec2(q.y * 27., q.x * 9. + seed)) * .4, head = smoothstep(0., .16, t) * 1.15, tail = smoothstep(.10, 1., t) * 1.1;
        float shape = smoothstep(1., .55, abs(q.y) / (.18 + .82 * sin(3.1416 * pow(clamp(q.x, 0., 1.), .62)))), k = shape * smoothstep(head, head - .08, q.x) * smoothstep(tail - .22, tail + .10, q.x + (hair - .5) * .5) * smoothstep(t * .9 - .15, t * .9 + .1, hair + .15);
        float core = smoothstep(.22, .0, abs(q.y)) * smoothstep(.25, .9, q.x) * (1. - t); if (k < .01) discard; gl_FragColor = vec4(ink * (1. + 1.5 * core), k * (.55 + .45 * core)); }` })); m.frustumCulled = false; m.visible = false; m.renderOrder = 3; scene.add(m); return m; });
  }
  from(p, w, mine, hue = null) { const m = this.all[this.i++ % this.all.length], u = m.material.uniforms; m.visible = true; u.a.value.copy(p); u.b.value.copy(p); u.t.value = .15; u.w.value = w; u.seed.value = Math.random() * 40; hue ? u.ink.value.copy(hue).multiplyScalar(1.6) : mine ? u.ink.value.set(1.15, .98, .96) : u.ink.value.set(.62, .38, .28); return { b: u.b, t: u.t }; }
  update(dt) { for (const m of this.all) if (m.visible && (m.material.uniforms.t.value += dt / .26) > 1) m.visible = false; }
}

// ---------- steel on steel ----------
// Two hot lines crossing where the blades met, and one turn of the brush thrown off them
// ---------- somebody is open ----------
// A crack in him, and light in the crack. It closes from both ends, and when it is shut it is too late
export class Seams {
  constructor(scene, n = 4) {
    const g = new THREE.PlaneGeometry(2, 2); this.all = Array.from({ length: n }, () => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, ...GLOWS, uniforms: { k: { value: 0 }, t: { value: 0 }, big: { value: 1 } },
      vertexShader: 'uniform float big; varying vec2 q; void main(){ q = position.xy; vec4 c = viewMatrix * vec4(modelMatrix[3].xyz, 1.); c.xy += vec2(q.x * .62, q.y) * big; gl_Position = projectionMatrix * c; }',
      fragmentShader: `uniform float k, t; varying vec2 q; void main(){ float a = .30, c = cos(a), s = sin(a); vec2 p = vec2(q.x * .62 * c - q.y * s, q.x * .62 * s + q.y * c); p.x += .035 * sin(p.y * 13. + 1.) + .02 * sin(p.y * 31.); float L = .82 * k + .02, y = abs(p.y) / L, w = .042 * (1. - y * y) * (.8 + .2 * sin(t * 26.));
        float line = y < 1. ? smoothstep(w, w * .15, abs(p.x)) : 0., halo = exp(-abs(p.x) * 11.) * smoothstep(1.15, .1, y) * .42 + exp(-dot(p, p) * 9.) * .22; gl_FragColor = vec4((vec3(2.6, 2.1, 1.3) * line + vec3(1.2, .46, .16) * halo * .7) * smoothstep(0., .12, k), 1.); }` })); m.visible = false; m.frustumCulled = false; m.renderOrder = 4; scene.add(m); return m; }); this.i = 0;
  }
  begin() { this.i = 0; }
  put(p, k, big, t) { const m = this.all[this.i++]; if (!m) return; m.visible = true; m.position.copy(p); const u = m.material.uniforms; u.k.value = k; u.t.value = t; u.big.value = big; }
  end() { for (let i = this.i; i < this.all.length; i++) this.all[i].visible = false; }
}
export class Flares {
  constructor(scene, n = 5) {
    const g = new THREE.PlaneGeometry(2, 2); this.i = 0;
    this.all = Array.from({ length: n }, () => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, ...GLOWS, uniforms: { t: { value: 9 }, seed: { value: 0 }, big: { value: 1 }, ring: { value: 1 } },
      vertexShader: 'uniform float big; varying vec2 q; void main(){ q = position.xy; vec4 c = viewMatrix * vec4(modelMatrix[3].xyz, 1.); c.xy += q * big; gl_Position = projectionMatrix * c; }',
      fragmentShader: `uniform float t, seed, ring; varying vec2 q; ${BRUSH}
        float beam(vec2 p, float an, float L, float w){ vec2 d = vec2(cos(an), sin(an)); float x = abs(dot(p, d)) / L, y = abs(dot(p, vec2(-d.y, d.x))); return x > 1. ? 0. : smoothstep(w * (1. - x) + .001, 0., y) * (1. - x * x); }
        void main(){ float r = length(q), an = atan(q.y, q.x), go = 1. - exp(-t * 7.), fade = 1. - smoothstep(.35, 1., t), a0 = seed; if (r > 1.) discard;
          float k = beam(q, a0, .95 * (1. - .55 * t), .050 * (1. - t)) + beam(q, a0 + 1.9, .62 * (1. - .7 * t), .034 * (1. - t)) + .55 * exp(-r * r * mix(46., 160., min(1., t * 3.))) * (1. - smoothstep(.0, .45, t));
          float R = .12 + .80 * go, hair = bN(vec2(an * 5. + seed * 9., r * 14.)) * .6 + bN(vec2(an * 19., r * 40. + seed)) * .4, w = .085 * (1. - .75 * t) * (.35 + .65 * fract(an / 6.2831853 + seed));
          k += ring * smoothstep(w, w * .3, abs(r - R)) * smoothstep(t * .8 + .10, t * .8 + .34, hair + .22 * fract(an / 6.2831853 + seed)) * .55;
          k *= fade; if (k < .004) discard; gl_FragColor = vec4(mix(vec3(1.5, .52, .22), vec3(2.2, 1.9, 1.65), clamp(k * 1.3, 0., 1.)) * k, 1.); }` })); m.frustumCulled = false; m.visible = false; m.renderOrder = 6; scene.add(m); return m; });
  }
  at(p, y, big = 1, ring = 1) { const m = this.all[this.i++ % this.all.length], u = m.material.uniforms; m.position.set(p.x, y, p.z); m.updateMatrixWorld(); m.visible = true; u.t.value = 0; u.seed.value = Math.random() * 3.1; u.big.value = big; u.ring.value = ring; }
  update(dt) { for (const m of this.all) if (m.visible && (m.material.uniforms.t.value += dt / .34) > 1) m.visible = false; }
}

// ---------- where he was ----------
// Somebody quick leaves the ink of himself standing a moment, and the wind of his going takes it apart
export class Shades {
  constructor(scene, n = 4) { this.scene = scene; this.n = n; this.sets = new Map(); }
  leave(body, vx, vz, k = 1) {
    const src = body.mesh, key = body.model; let s = this.sets.get(key);
    if (!s) { s = { i: 0, all: Array.from({ length: this.n }, () => {
      const m = new THREE.SkinnedMesh(src.geometry, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uDye: { value: null }, t: { value: 1 }, k: { value: 1 }, away: { value: new V3() }, ink: { value: new V3(.05, .04, .055) }, edge: { value: new V3(.95, .80, .82) } },
        vertexShader: `uniform vec3 uDye[${body.u.uDye.value.length}], away; uniform float t; attribute float layer; varying vec3 vN, vV, vR; ${BRUSH}
          #include <common>
          #include <skinning_pars_vertex>
          void main(){
            #include <beginnormal_vertex>
            #include <skinbase_vertex>
            #include <skinnormal_vertex>
            #include <defaultnormal_vertex>
            #include <begin_vertex>
            vR = position; if (uDye[int(layer + .5)].x < 0.) transformed = vec3(0., .9, 0.);
            #include <skinning_vertex>
            transformed += away * t * (.15 + 1.1 * bN(vR.xy * 7. + vR.z * 5.)) + vec3(0., .16 * t * t, 0.);
            vec4 mv = modelViewMatrix * vec4(transformed, 1.); vN = transformedNormal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `uniform float t, k; uniform vec3 ink, edge; varying vec3 vN, vV, vR; ${BRUSH}
          void main(){ float e = pow(1. - abs(dot(normalize(vN), normalize(vV))), 1.7), hair = bN(vec2(vR.y * 34., vR.x * 5. + vR.z * 4.)) * .6 + bN(vR.xy * 15. + vR.z * 9.) * .4;
            float a = (.20 + .58 * e) * smoothstep(t * 1.15 - .18, t * 1.15 + .10, hair) * (1. - t) * k; if (a < .01) discard; gl_FragColor = vec4(mix(ink, edge, e * e * .7), a); }` }));
      const sk = new THREE.Skeleton(src.skeleton.bones, src.skeleton.boneInverses); sk.update = () => {}; m.bind(sk, src.bindMatrix); m.frustumCulled = false; m.visible = false; m.renderOrder = 2; this.scene.add(m);
      // only the side of him that faces you: first where he is, then what is left of him. Without it you see through every sleeve, and it is glass
      const pre = m.pre = new THREE.SkinnedMesh(src.geometry, m.material.clone()); pre.material.uniforms = m.material.uniforms; pre.material.colorWrite = false; pre.material.depthWrite = true; pre.bind(sk, src.bindMatrix); pre.frustumCulled = false; pre.renderOrder = 1.5; m.add(pre); return m; }) }; this.sets.set(key, s); }
    const m = s.all[s.i++ % s.all.length], u = m.material.uniforms; m.geometry = m.pre.geometry = src.geometry; src.skeleton.update(); m.skeleton.boneMatrices.set(src.skeleton.boneMatrices.subarray(0, m.skeleton.boneMatrices.length)); if (m.skeleton.boneTexture) m.skeleton.boneTexture.needsUpdate = true;
    u.uDye.value = body.u.uDye.value; u.t.value = 0; u.k.value = k; u.away.value.set(vx, 0, vz); m.visible = true;
  }
  update(dt) { for (const s of this.sets.values()) for (const m of s.all) if (m.visible && (m.material.uniforms.t.value += dt / .42) > 1) m.visible = false; }
  clear() { for (const s of this.sets.values()) for (const m of s.all) m.visible = false; }
}

// ---------- a life ----------
// A twig lies on the ground at your feet, on the side you look from. Each blossom on it is
// a blow you can take; the bark lights from one end as the kiai comes, and burns when it is there.
const twig = (() => { const g = new THREE.PlaneGeometry(1, 1, 40, 3); return g; })();
export class Twig {
  constructor(scene, color, own) {          // `own`: the first of them has cherry blossom, the others petals of their own colour
    this.scene = scene; this.lost = 9; this.hp = -1; this.bark = 0;
    this.m = new THREE.Mesh(twig, new THREE.ShaderMaterial(flat({ uniforms: { n: { value: 5 }, most: { value: 5 }, ki: { value: 0 }, full: { value: 0 }, gone: { value: 9 }, back: { value: 0 }, see: { value: 1 }, tint: { value: new THREE.Color(color) }, own: { value: own ? 1 : 0 } },
      vertexShader: LIE + 'varying vec2 q; void main(){ q = vec2(position.x * 2., position.y * 2.); float a = q.x * 1.18, r = .66 + q.y * .17; gl_Position = projectionMatrix * viewMatrix * lie(modelMatrix * vec4(sin(a) * r, 0., cos(a) * r, 1.), .05); }',
      fragmentShader: `uniform float n, most, ki, full, gone, back, see, own; uniform vec3 tint; varying vec2 q; ${BRUSH}
        float five(vec2 p, float s){ float a = atan(p.y, p.x), r = length(p) / s, k = abs(cos(a * 2.5)); return smoothstep(1., .86, r / (.52 + .48 * sqrt(k)) ); }
        void main(){
          vec2 p = vec2(q.x * .78, q.y * .17);                                // metres along the twig, and across it
          float y = p.y - .012 * sin(q.x * 7.) - .008 * sin(q.x * 17.), w = mix(.0045, .010, bN(vec2(q.x * 9., 1.)));
          float bark = smoothstep(w + .004, w, abs(y)) * smoothstep(1., .93, abs(q.x)) * smoothstep(.12, .4, bN(vec2(q.x * 26., q.y * 5.)) + .25);
          float lit = step(q.x * .5 + .5, ki); vec3 c = mix(vec3(.035, .025, .025), tint * (1. + 1.8 * full), lit); float al = bark * mix(.55, .95, lit);
          for (float i = 0.; i < 12.; i++) { if (i >= most) break;
            float on = step(i, n - .5), x = ((i + .5) / most * 2. - 1.) * .80, s = .062; if (abs(i - n) < .5) s *= mix(1., 1.9, clamp(gone * 2.2, 0., 1.)); if (on > .5 && abs(i - n + 1.) < .5) s *= 1. + .5 * exp(-back * 5.) ;
            vec2 d = p - vec2(x, (mod(i, 2.) - .5) * .045); float an = i * 1.7; d = mat2(cos(an), -sin(an), sin(an), cos(an)) * d;
            float f = five(d, s), eye = smoothstep(.014, .006, length(d)), going = abs(i - n) < .5 ? clamp(1. - gone * 2.2, 0., 1.) : 0., k = max(on, going);
            vec3 pet = mix(mix(vec3(1.35, .74, .86), tint * 1.1, own), mix(vec3(1.7, 1.25, 1.3), tint * 2.1, own), smoothstep(.0, s, length(d))); pet = mix(pet, vec3(.55, .05, .07), eye); if (on < .5) pet = mix(vec3(1.6, .1, .08), pet, going * .3);
            c = mix(c, pet, f * k); al = max(al, f * k); float bud = smoothstep(.013, .009, length(d)) * (1. - k); c = mix(c, vec3(.05, .03, .035), bud); al = max(al, bud * .8); }
          gl_FragColor = vec4(c, al * see); }` }))); this.m.frustumCulled = false; this.m.renderOrder = 2; scene.add(this.m);
  }
  update(dt, f, max, yaw, show) {
    const u = this.m.material.uniforms, hp = Math.max(0, f.hp); if (hp < this.hp) this.lost = 0; else if (hp > this.hp) this.back = 0; this.hp = hp; this.lost += dt; this.back = (this.back || 0) + dt; this.bark += (f.ki / 100 - this.bark) * (1 - Math.exp(-8 * dt));
    this.m.visible = show; if (!show) return; this.m.position.set(f.pos.x, 0, f.pos.z); this.m.rotation.y = yaw + Math.PI;
    u.n.value = hp; u.most.value = max; u.gone.value = this.lost; u.back.value = this.back; u.ki.value = this.bark; u.full.value = f.ki >= 100 ? 1 : 0;
  }
  free() { this.scene.remove(this.m); this.m.material.dispose(); }
}

// ---------- what leaves a body ----------
// One throw of a loaded brush, from the wound outward along the cut: long hairs, then drops,
// then it sags and dries away. Black out of the dead. Red is only ever yours.
const spray = new THREE.PlaneGeometry(1, 1);
export class Splash {
  constructor(scene, n = 8) {
    this.i = 0; this.all = Array.from({ length: n }, () => {
      const m = new THREE.Mesh(spray, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 9 }, seed: { value: 0 }, ax: { value: new V3() }, ink: { value: new V3() }, wide: { value: .5 }, big: { value: 1 } },
        vertexShader: 'uniform vec3 ax; uniform float big, t; varying vec2 q, g; void main(){ q = vec2(position.x + .5, position.y) * vec2(2.2, 2.2); vec4 c = viewMatrix * vec4(modelMatrix[3].xyz, 1.); vec2 d = (viewMatrix * vec4(ax, 0.)).xy; d = length(d) < .02 ? vec2(0., 1.) : normalize(d); vec2 p = vec2(q.x - .12, q.y) * big; float fall = t * t; g = vec2(-d.y, -d.x) * fall * 1.5; c.xy += d * p.x + vec2(-d.y, d.x) * p.y; c.y -= fall * 1.1; c.z += .25; gl_Position = projectionMatrix * c; }',
        fragmentShader: `uniform float t, seed, wide; uniform vec3 ink; varying vec2 q, g; ${BRUSH}
          void main(){
            vec2 p = q - vec2(.12, 0.); p -= g * min(1.6, length(p)); float out1 = max(.03, 1. - exp(-t * 13.)), dry = smoothstep(.40, .66, t), k = 0.; if (length(p) > 1.95) discard;
            p += (vec2(bN(p * 5. + seed), bN(p * 5. - seed)) - .5) * .07 + (vec2(bN(p * 21. + seed), bN(p * 21. - seed)) - .5) * .022;           // nothing wet has a straight edge
            for (float i = 0.; i < 9.; i++) {                                                   // threads of it, each to its own length, each heavier at its far end and pulled apart on the way
              float h1 = bH(vec2(i, seed)), h2 = bH(vec2(i + 31., seed)), h3 = bH(vec2(i + 67., seed)), an = (i / 8. - .5) * 2.7 * wide + (h1 - .5) * .5, L = (.28 + 1.45 * h2 * h2) * out1;
              vec2 d = vec2(cos(an), sin(an)); float x = dot(p, d), y = dot(p, vec2(-d.y, d.x)) + (h3 - .5) * .55 * x * x, u = clamp(x / max(L, .01), 0., 1.);
              float w = (.010 + .022 * h3) * (.55 + 1.5 * u * u) * smoothstep(1.03, .93, u) + .030 * (1. - smoothstep(0., .22, u)) * h1 + .0015, torn = smoothstep(0., .12, bN(vec2(x * 7. + h1 * 40., i * 3. + seed)) - 2.6 * max(0., t - .05) * (.35 + .65 * (1. - u)) + .06);
              k = max(k, smoothstep(w, w * .5, abs(y)) * step(-.03, x) * step(x, L) * torn);
              float bead = .002 + (.016 + .040 * h1 * h1) * smoothstep(.02, .16, t); k = max(k, smoothstep(bead, bead * .65, length((vec2(x, y) - vec2(L, 0.)) * vec2(.55, 1.))));                              // each ends in a drop
              for (float n = 0.; n < 3.; n++) { float g1 = bH(vec2(i + 9. * n, seed + 3.)), g2 = bH(vec2(i + 5. * n, seed + 8.)), s2 = .005 + .017 * g1 * g1; k = max(k, smoothstep(s2, s2 * .5, length((vec2(x, y) - vec2(L * (1.06 + .55 * g2), (g1 - .5) * .22)) * vec2(.5, 1.)))); } }          // and throws a few ahead
            k = max(k, smoothstep(.10 * out1, .03 * out1, length(p * vec2(.6, 1.)) + .06 * (bN(p * 14. + seed) - .5)) * (1. - smoothstep(.06, .22, t)));
            float hair = bN(vec2(p.y * 46. + seed, p.x * 5.)); k *= 1. - dry;
            if (k < .02) discard; gl_FragColor = vec4(ink * (.75 + .6 * hair), k * .94); }` })); m.frustumCulled = false; m.visible = false; m.renderOrder = 4; m.scale.setScalar(1); scene.add(m); return m; });
  }
  // `ax`: which way it goes, in the world
  at(p, ax, { red = false, big = 1, wide = .5 } = {}) { const m = this.all[this.i++ % this.all.length], u = m.material.uniforms; m.position.copy(p); m.updateMatrixWorld(); m.visible = true; u.t.value = 0; u.seed.value = Math.random() * 60; u.ax.value.copy(ax); u.big.value = big; u.wide.value = wide; red ? u.ink.value.set(.62, .018, .012) : u.ink.value.set(.016, .013, .016); }
  update(dt) { for (const m of this.all) if (m.visible && (m.material.uniforms.t.value += dt) > .66) m.visible = false; }
  clear() { for (const m of this.all) m.visible = false; }
}

// ---------- a bell, a shout, a stone coming down ----------
// One turn of a loaded brush, thrown wide: wet where it starts, split into hairs by the time it comes round
const hoop = new THREE.RingGeometry(.5, 1, 72, 3).rotateX(-Math.PI / 2);
// ---------- a cut that leaves the blade ----------
// The sickle of a moon, lying flat and going away: thin and white along the front, and behind it only what the brush had left
export const sickleG = new THREE.PlaneGeometry(3.0, 2.2, 1, 1).rotateX(-Math.PI / 2);
export const sickle = mine => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, body: { value: mine ? new THREE.Color(1.5, 1.15, 1.25) : new THREE.Color(1.15, .13, .06) }, edge: { value: mine ? new THREE.Color(3, 2.7, 2.8) : new THREE.Color(3.4, 1.35, .75) } },
  vertexShader: 'varying vec2 p; void main(){ p = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform float t; uniform vec3 body, edge; varying vec2 p; ${BRUSH}
    void main(){ float o = 1.34 - length(p - vec2(0., -.42)), i = length(p - vec2(0., -.98)) - 1.30; if (o < 0. || i < 0.) discard;
      float a = atan(p.x, p.y + .42), w = i / (i + o), h = bN(vec2(w * 13. + t * 5., a * 3.)) * .6 + bN(vec2(w * 34., a * 9. + 7.)) * .4, tip = smoothstep(0., .22, i + o), lip = smoothstep(.085, .02, o) * tip, hair = smoothstep(.60 - .62 * w, .86 - .50 * w, h);
      gl_FragColor = vec4(mix(body, edge, lip), clamp(hair * .80 + lip, 0., 1.) * tip * smoothstep(0., .12, t)); }` });

// ---------- the ground itself ----------
// Something too heavy came down, and what it did to the earth is on its way to you. A ring as wide as an
// arm, running outwards: you go through it, you do not outrun it
const ringG = (() => { const n = 120, p = [], ix = []; for (let i = 0; i <= n; i++) for (let j = 0; j < 4; j++) p.push(i / n * Math.PI * 2, j / 3, 0); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const a = i * 4 + j; ix.push(a, a + 1, a + 4, a + 1, a + 5, a + 4); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g; })();
export class Quakes {
  constructor(scene, n = 4) { this.list = []; this.all = Array.from({ length: n }, () => { const m = new THREE.Mesh(ringG, new THREE.ShaderMaterial(flat({ side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Vector2() }, r: { value: 1 }, k: { value: 1 }, seed: { value: 0 } },
    vertexShader: LIE + 'uniform vec2 c; uniform float r; varying vec2 v; void main(){ float a = position.x, R = r - .95 + 1.05 * position.y; v = vec2(a, position.y); vec4 w = vec4(c.x + sin(a) * max(0., R), 0., c.y + cos(a) * max(0., R), 1.); gl_Position = projectionMatrix * viewMatrix * lie(w, .07); }',
    fragmentShader: `uniform float k, seed, r; varying vec2 v; ${BRUSH}
      void main(){ float u = v.x * r, h = bN(vec2(v.y * 9. + seed, u * .9)) * .6 + bN(vec2(v.y * 26., u * 3.1 + seed)) * .4, front = smoothstep(1., .93, v.y), body = smoothstep(.30 + .5 * (1. - v.y), .75, h + v.y * .42), lip = smoothstep(.74, .90, v.y) * front;
        gl_FragColor = vec4(mix(vec3(.42, .022, .012), vec3(1.5, .30, .12), lip * (.55 + .45 * h)), clamp(body * front * .85 + lip * .9, 0., 1.) * k); }` }))); m.visible = false; m.frustumCulled = false; m.renderOrder = 2; scene.add(m); return m; }); }
  put(x, z, r, R, sp, by) { this.list.push({ x, z, r, R, sp, by, done: new Set(), seed: Math.random() * 40 }); if (this.list.length > this.all.length) this.list.shift(); }
  clear() { this.list.length = 0; for (const m of this.all) m.visible = false; }
  update(dt, cross) {
    for (let i = this.list.length - 1; i >= 0; i--) { const q = this.list[i]; q.r += q.sp * dt; if (q.r > q.R || q.by.dead) { this.list.splice(i, 1); continue; } cross(q); }
    this.all.forEach((m, i) => { const q = this.list[i]; m.visible = !!q; if (!q) return; const u = m.material.uniforms; u.c.value.set(q.x, q.z); u.r.value = q.r; u.k.value = Math.min(1, (q.R - q.r) / 1.4); u.seed.value = q.seed; });
  }
}
export class Ripples {
  constructor(scene, n = 8) { this.i = 0; this.all = Array.from({ length: n }, () => { const m = new THREE.Mesh(hoop, new THREE.ShaderMaterial(flat({ uniforms: { t: { value: 1 }, seed: { value: 0 }, wide: { value: .2 }, color: { value: new THREE.Color() } },
    vertexShader: LIE + 'varying vec2 p; void main(){ p = position.xz; gl_Position = projectionMatrix * viewMatrix * lie(modelMatrix * vec4(position, 1.), .055); }',
    fragmentShader: `uniform float t, seed, wide; uniform vec3 color; varying vec2 p; ${BRUSH}
      void main(){
        float q = fract(atan(p.y, p.x) / 6.2831853 + seed), r = length(p) + .012 * sin(q * 19. + seed * 40.);
        float w = wide * mix(1., .38, q) * (1. - .55 * t) * (.8 + .4 * bN(vec2(q * 9., seed * 30.))), v = (.985 - r) / w; if (v < 0. || v > 1.) discard;
        float hair = bN(vec2(v * 15. + seed * 70., q * 8.)) * .62 + bN(vec2(v * 43., q * 23. + seed * 9.)) * .38, dry = .30 + q * .46 + t * .50 + .26 * abs(v - .3);
        float a = smoothstep(dry - .16, dry + .12, hair + .20) * smoothstep(0., .10, v) * smoothstep(1., .72, v) * smoothstep(0., .012, q) * smoothstep(1., .93, q);
        gl_FragColor = vec4(color, a * (1. - t * t) * .92);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }))); m.visible = false; m.frustumCulled = false; m.renderOrder = 3; scene.add(m); return { m, u: m.material.uniforms, t: 1, r: 1, d: 1 }; }); }
  put(x, z, r, color) { const w = this.all[this.i = (this.i + 1) % this.all.length], u = w.u; w.t = 0; w.r = r; w.d = .40 + .055 * r; w.m.position.set(x, .06, z); w.m.visible = true; u.seed.value = Math.random(); u.wide.value = Math.min(.34, .42 / r + .10); color.isVector3 ? u.color.value.setRGB(color.x, color.y, color.z).lerp(_white, .12) : u.color.value.setHex(color).lerp(_white, .35); u.t.value = 0; w.m.scale.setScalar(.25); }
  update(dt) { for (const w of this.all) if (w.m.visible) { w.t += dt / w.d; w.m.visible = w.t < 1; w.u.t.value = Math.min(1, w.t); w.m.scale.setScalar(.25 + w.r * (1 - (1 - Math.min(1, w.t)) ** 3)); } }
  clear() { for (const w of this.all) w.m.visible = false; }
}
const _white = new THREE.Color(0xfff6ea);
