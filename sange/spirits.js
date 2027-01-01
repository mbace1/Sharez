// What the masks put into people, and what happens when two of them are put into one.
//
// A gift sits on one of your moves. Whoever that move touches carries the spirit off on him
// for a while. When he falls it does not stay in a dead body: it goes into the nearest one
// standing. And two cannot share a body: when the second gets in they both come out, and
// everybody near him has it from both. That is the whole of it, and it holds for all six.
import * as THREE from './vendor/three.module.min.js';
import { Motes, WHO, ground, reduceMotion } from './place.js?v=26';
import { HOME, MASKS, PAIRS, pairOf } from './run.js?v=26';

const V3 = THREE.Vector3, rand = (a, b) => a + Math.random() * (b - a);
export const HUE = Object.fromEntries(MASKS.map(m => { const c = new THREE.Color(m.hex); return [m.id, new V3(c.r, c.g, c.b)]; }));      // in the light the scene is drawn in
const HOLDS = 6, LEAP = 3.4, WIDE = 2.7;
const SLOW = [1, 0.62, 0.48, 0.34], STIFF = [1, 0.84, 0.76, 0.68];           // what the cold leaves of a man, and of something bigger than one
const BRUSH = `
  float bH(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float bN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(bH(i), bH(i + vec2(1, 0)), f.x), mix(bH(i + vec2(0, 1)), bH(i + vec2(1, 1)), f.x), f.y); }`;

// one stroke from one body to another: over in an arc, or straight there and broken if it is lightning
class Threads {
  constructor(scene, n) {
    const g = new THREE.PlaneGeometry(1, 1, 60, 1).translate(.5, 0, 0); this.i = 0;
    this.all = Array.from({ length: n }, () => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { a: { value: new V3() }, b: { value: new V3() }, c: { value: new V3() }, t: { value: 9 }, w: { value: .1 }, up: { value: 0 }, jag: { value: 0 }, seed: { value: 0 }, fork: { value: 0 } },
      vertexShader: `uniform vec3 a, b; uniform float w, up, jag, seed, t, fork; varying vec2 q; ${BRUSH}
        // lightning has corners, a thread has none
        float zN(float x, float s){ float i = floor(x); return mix(bH(vec2(i, s)), bH(vec2(i + 1., s)), x - i) - .5; } float zig(float x, float s){ return zN(x * 6., s) + .5 * zN(x * 15., s + 9.) + .24 * zN(x * 34., s + 17.); }
        vec3 at(float x){ vec3 p = mix(a, b, x) + vec3(0., up * 4. * x * (1. - x), 0.); float s = floor(t * 9.) * 7. + seed, k = jag * smoothstep(0., .12, x) * smoothstep(1., .88, x); return p + k * vec3(zig(x, s), zig(x, s + 40.), zig(x, s + 80.)) * 2.; }
        void main(){ q = vec2(position.x, position.y * 2.); vec4 p = viewMatrix * vec4(at(q.x), 1.), n = viewMatrix * vec4(at(q.x + .02), 1.); vec2 d = n.xy - p.xy; d = length(d) < .0001 ? vec2(1., 0.) : normalize(d); p.xy += vec2(-d.y, d.x) * q.y * w * (1. - fork * .8 * q.x); gl_Position = projectionMatrix * p; }`,
      fragmentShader: `uniform vec3 c; uniform float t, seed, jag; varying vec2 q; ${BRUSH}
        void main(){ if (jag > 0.) { float y = abs(q.y), hot = smoothstep(.30, .10, y), halo = pow(1. - min(1., y), 2.6), on = 1. - smoothstep(.45, 1., t); if (halo < .01) discard; gl_FragColor = vec4(mix(c * 1.7, vec3(4.2), hot), max(hot, halo * .5) * on); return; }
          float head = jag > 0. ? 1.3 : t * 2.6, tail = jag > 0. ? -1. : (t - .35) * 1.9, hair = bN(vec2(q.y * 7. + seed, q.x * 5.)) * .6 + bN(vec2(q.y * 21., q.x * 13. + seed)) * .4;
          float k = smoothstep(1., .5, abs(q.y)) * smoothstep(head, head - .10, q.x) * smoothstep(tail - .15, tail + .15, q.x) * smoothstep(t - .25, t + .1, hair + .25), core = smoothstep(.42, .0, abs(q.y)) * (1. - t); if (k < .01) discard; gl_FragColor = vec4(mix(c * 1.5, vec3(2.6), core * (jag > 0. ? .85 : .25)), k * (jag > 0. ? 1. : .55 + .45 * hair)); }` })); m.frustumCulled = false; m.visible = false; m.renderOrder = 5; scene.add(m); return m; });
  }
  put(a, b, c, { w = .07, up = .5, jag = 0, life = .34, fork = 0 } = {}) { const m = this.all[this.i++ % this.all.length], u = m.material.uniforms; m.visible = true; m.life = life; u.a.value.copy(a); u.b.value.copy(b); u.c.value.copy(c); u.t.value = 0; u.w.value = w; u.up.value = up; u.jag.value = jag; u.fork.value = fork; u.seed.value = Math.random() * 50; }
  update(dt) { for (const m of this.all) if (m.visible && (m.material.uniforms.t.value += dt / m.life) > 1) m.visible = false; }
}

// the two of them coming out: one turn of two brushes, thrown wide
// (asked for less motion: the two colours, fainter, and no flash in the middle)
class Blooms {
  constructor(scene, n) {
    const g = new THREE.PlaneGeometry(2, 2); this.i = 0;
    this.all = Array.from({ length: n }, () => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: { a: { value: new V3() }, b: { value: new V3() }, t: { value: 9 }, seed: { value: 0 }, big: { value: 1 }, calm: { value: 0 }, who: { value: WHO } },
      // drawn over everything, and still nobody loses himself in his own: `h` is where each of the living is, in metres across this picture
      vertexShader: 'uniform float big; uniform vec4 who[4]; varying vec2 q, h[4], p; void main(){ q = position.xy; vec4 c = viewMatrix * vec4(modelMatrix[3].xyz, 1.); p = q * big * min(1., -c.z / 7.6); for (int i = 0; i < 4; i++) { vec4 w = viewMatrix * vec4(who[i].xyz, 1.); h[i] = who[i].w < .5 ? vec2(99.) : w.xy * (c.z / w.z) - c.xy; } c.xy += p; gl_Position = projectionMatrix * c; }',
      fragmentShader: `uniform vec3 a, b; uniform float t, seed, calm; varying vec2 q, h[4], p; ${BRUSH}
        void main(){ float r = length(q); if (r > 1.) discard; float own = 1.; for (int i = 0; i < 4; i++) own = min(own, length((p - h[i]) / vec2(.62, 1.15))); float an = atan(q.y, q.x), go = 1. - exp(-t * 6.), turn = an + seed + 2.6 * r - t * 1.8, side = smoothstep(-.18, .18, sin(turn) + .5 * (bN(vec2(an * 3. + seed, r * 6.)) - .5));
          float hair = bN(vec2(an * 13. + seed * 9., r * 3.2 - t * 2.)) * .62 + bN(vec2(an * 37. + seed, r * 9.)) * .38, q1 = fract(an / 6.2831853 + seed * .37), R = (.16 + .76 * go) * (1. + .07 * (bN(vec2(an * 2.2 + 9., seed)) - .5) + .05 * q1), strand = bN(vec2(an * 5. + seed, r * 34.)) * .6 + bN(vec2(an * 11., r * 80. + seed)) * .4;
          float ray = .72 * smoothstep(.50, .74, hair) * smoothstep(R, R - .10, r) * smoothstep(go * .82 - .22, go * .82 + .12, r), arm = smoothstep(.30, .0, abs(fract(turn / 3.14159) - .5) - .12 * (1. - r)) * smoothstep(R, R * .75, r) * smoothstep(t * 1.1, t * 1.1 + .25, hair + .22) * .62;
          float w = .105 * (1. - .8 * q1) * (1.15 - t), ring = smoothstep(w, w * .35, abs(r - R)) * smoothstep(.16 + .42 * q1 + t * .5, .40 + .42 * q1 + t * .5, strand + .16) * smoothstep(0., .03, q1), core = exp(-r * r * mix(120., 700., min(1., t * 2.5))) * (1. - calm);
          float k = clamp(ray + arm + ring + core, 0., 1.) * (1. - smoothstep(.55, 1., t)) * (1. - .55 * calm) * mix(.16, 1., smoothstep(.45, 1., own)); if (k < .01) discard; gl_FragColor = vec4(mix(mix(a, b, side) * (1.25 + .6 * ring), vec3(2.8), clamp(core * 1.4 + ring * .12 * (1. - t), 0., 1.)), k); }` })); m.frustumCulled = false; m.visible = false; m.renderOrder = 5; scene.add(m); return m; });
  }
  put(p, a, b, big) { const m = this.all[this.i++ % this.all.length], u = m.material.uniforms; m.position.copy(p); m.updateMatrixWorld(); m.visible = true; u.a.value.copy(a); u.b.value.copy(b); u.t.value = 0; u.calm.value = reduceMotion.matches ? 1 : 0; u.seed.value = Math.random() * 6.28; u.big.value = big; }
  update(dt) { for (const m of this.all) if (m.visible && (m.material.uniforms.t.value += dt / .52) > 1) m.visible = false; }
}

// what hangs in the air round somebody who has one of them in him
const AIR = {
  fox: () => new Motes(150, { size: .040, color: [5.2, 2.5, .55], to: [2.0, .22, .03], add: true, grav: -3.4, drag: 2.4, life: .62, streak: .085, alpha: .95 }),
  tiger: () => new Motes(110, { size: .012, color: [3.4, 4.6, 11], add: true, grav: 1, drag: 5, life: .28, streak: .06 }),
  crane: () => new Motes(110, { size: .034, color: [1.25, 1.8, 2.2], grav: .5, drag: 3, life: 1.5, flake: 1, alpha: .95 }),
  hare: () => new Motes(110, { size: .055, color: [2.4, 2.1, 1.2], add: true, grav: -.25, drag: 3, life: 1, alpha: .6 }),
  crow: () => new Motes(110, { size: .062, color: [.075, .03, .12], grav: 1.4, drag: 2.6, life: 1.5, leaf: 1, soft: 0, wide: .30 }),
  deer: () => new Motes(110, { size: .036, color: [1.5, .42, .75], grav: 1.1, drag: 2.4, life: 1.7, leaf: 1, soft: 0 }),
};

export class Spirits {
  // `G` is the fight: who is in it and what can be done to them. See where main.js makes this
  constructor(scene, G, light) { this.G = G; this.threads = new Threads(scene, light ? 14 : 26); this.blooms = new Blooms(scene, light ? 3 : 5); this.air = {}; this.sap = 0; this.last = -9; this.n = 0; }
  // the gift on one of your moves, if there is one
  on(move) { const h = this.G.held; for (const m of MASKS) { const lv = h[`${m.id}:${move}`]; if (lv) return { id: m.id, lv }; } return null; }
  hue(move) { const g = this.on(move); return g ? HUE[g.id] : null; }
  puff(id, x, y, z, n, spd = .7, wide = .22) { const A = this.air[id] ||= AIR[id](); for (let i = 0; i < n; i++) A.throw(x + rand(-wide, wide), y + rand(-.45, .45), z + rand(-wide, wide), rand(-spd, spd), rand(-.2, 1) * spd, rand(-spd, spd), A.life * rand(.6, 1.2), A.size * rand(.6, 1.4)); }

  // a move with a gift on it has touched somebody
  touch(e, move, by) { const g = this.on(move); if (g) this.enter(e, g.id, by, g.lv, 1 + g.lv, move); }
  enter(e, id, by, lv, hops = 0, move = '') {
    if (!e || e.dead || e.gone || e.isPlayer) return;
    if (e.sp && e.sp.id !== id) return this.burst(e, e.sp, { id, lv, by });
    const was = e.sp; e.sp = { id, lv: Math.max(lv, was ? was.lv : 0), by, hops, t: HOLDS, n: was ? was.n : 0, home: move === HOME[id][0] }; e.cold = id === 'crane' ? (e.K.poise ? STIFF : SLOW)[e.sp.lv] : 1;
    this.puff(id, e.pos.x, 1.1 * e.S, e.pos.z, was ? 5 : 11, 1.1); if (!was) this.G.sound(id, .6);
    if (id === 'hare') { const S = e.S; this.G.after(.42, () => { if (e.dead || e.gone) return; this.G.slash(new V3(e.pos.x, 1.2 * S, e.pos.z), 1.25, HUE.hare); this.G.wound(e, lv, by, { mid: new V3(e.pos.x, 1.2 * S, e.pos.z), dirv: new V3(), push: 0 }); }); }
    if (move && move === HOME[id][0]) { if (id === 'crane') { e.stagger = Math.max(e.stagger, e.K.poise ? 1.8 : 2.4); } if (id === 'tiger') { this.G.after(rand(.05, .3), () => { if (!e.gone) this.strike(e, lv + 1, by); }); } }
  }
  leave(e) { e.sp = null; e.cold = 1; }
  // lightning, down out of the sky
  // out of the sky: one way down with two corners in it, and what splits off at each of them
  bolt(x, z) {
    const g = ground(x, z), P = [[1, rand(-1.8, 1.8), rand(-1.8, 1.8)], [.62, rand(-1.1, 1.1), rand(-1.1, 1.1)], [.28, rand(-.6, .6), rand(-.6, .6)], [0, 0, 0]].map(([u, a, b]) => new V3(x + a, g + u * 8.5, z + b)), o = { up: 0, jag: .25, life: .3 };
    for (let i = 0; i < 3; i++) this.threads.put(P[i], P[i + 1], HUE.tiger, { ...o, w: .17 });
    for (const [i, l] of [[1, 2.6], [1, 1.7], [2, 1.5]]) { const a = rand(0, 6.283); this.threads.put(P[i], new V3(P[i].x + Math.sin(a) * l * .7, P[i].y - l * rand(.5, .8), P[i].z + Math.cos(a) * l * .7), HUE.tiger, { ...o, w: .10, fork: 1 }); }
    this.puff('tiger', x, .9, z, 14, 5); this.G.sound('tiger', 1);
  }
  strike(e, n, by) { this.bolt(e.pos.x, e.pos.z); if (!e.dead) this.G.wound(e, n + (this.G.sky() === 'rain' ? 1 : 0), by, { mid: new V3(e.pos.x, 1.2, e.pos.z), dirv: new V3(), push: 0 }); }

  // somebody with one in him has been struck. Returns how much more it hurts
  struck(e, n, blade) {
    const s = e.sp; if (!s) return 0; if (s.id === 'crow') { this.puff('crow', e.pos.x, 1.2, e.pos.z, 6, 1.6); return s.lv; }
    if (s.id === 'tiger' && blade) { const o = this.near(e, 4.4); if (o) this.G.after(.05, () => { if (o.dead || o.gone) return; this.threads.put(this.chest(e), this.chest(o), HUE.tiger, { w: .10, up: .1, jag: .34, life: .22 }); this.puff('tiger', o.pos.x, 1.2, o.pos.z, 10, 4); this.G.sound('tiger', .7); this.G.wound(o, s.lv, s.by, { mid: new V3(o.pos.x, 1.2, o.pos.z), dirv: new V3(), push: 0 }); }); }
    return 0;
  }
  // a dead body cannot keep it
  fell(e) {
    const s = e.sp; if (!s) return; this.leave(e); const by = s.by, G = this.G;
    if (s.id === 'deer') { G.gainKi(by, 7 * s.lv); this.puff('deer', e.pos.x, 1.2, e.pos.z, 16, 1.8); if ((this.sap += s.lv * (s.home ? 2 : 1)) >= 20) { this.sap = 0; G.mend(1); } }
    if (s.hops <= 0) return;
    const all = s.id === 'fox' && s.home; for (const o of all ? G.foes().filter(o => this.can(o, e, LEAP)) : [this.near(e, LEAP)]) { if (!o) continue; this.threads.put(this.chest(e), this.chest(o), HUE[s.id], { w: .075, up: .55, life: .36 }); G.after(.17, () => this.enter(o, s.id, by, s.lv, all ? 0 : s.hops - 1)); }
  }
  can(o, e, r) { return o !== e && !o.dead && !o.gone && o.fade < .5 && !o.leaving && o.state !== 'rise' && Math.hypot(o.pos.x - e.pos.x, o.pos.z - e.pos.z) < r; }
  near(e, r) { let b = null, d = 9; for (const o of this.G.foes()) if (this.can(o, e, r)) { const q = Math.hypot(o.pos.x - e.pos.x, o.pos.z - e.pos.z); if (q < d) { d = q; b = o; } } return b; }
  chest(e) { return new V3(e.pos.x, ground(e.pos.x, e.pos.z) + (e.K.mid || 1.2) * e.S, e.pos.z); }

  // the second one got in
  burst(e, a, b) {
    const G = this.G, two = [a.id, b.id], is = id => two.includes(id), lv = a.lv + b.lv, by = b.by || a.by, x = e.pos.x, z = e.pos.z, at = this.chest(e), n = 2 + Math.floor(lv / 2), R = WIDE + .12 * lv, key = pairOf(...two); this.leave(e); this.n++;
    // the crow pulls them in before it opens
    if (is('crow')) for (const o of G.foes()) if (this.can(o, e, 5) && !o.K.poise) { const d = Math.hypot(o.pos.x - x, o.pos.z - z) || 1; o.kv.x += (x - o.pos.x) / d * 7; o.kv.z += (z - o.pos.z) / d * 7; this.threads.put(this.chest(o), at, HUE.crow, { w: .05, up: .2, life: .3 }); }
    const go = (k, first) => {
      this.blooms.put(at, HUE[two[0]], HUE[two[1]], R * (first ? 1.05 : .85)); G.wave(x, z, R, HUE[two[0]]); G.wave(x, z, R * .72, HUE[two[1]]); for (const id of two) this.puff(id, x, 1.1, z, 26, 3.4, .4); G.boom(x, z, first);
      for (const o of [...G.foes()]) {
        if (o.dead || o.gone) continue; const dx = o.pos.x - x, dz = o.pos.z - z, d = Math.hypot(dx, dz); if (o !== e && d > R) continue;
        if (is('crane')) o.stagger = Math.max(o.stagger, o.K.poise ? .7 : 1.4);
        if (!o.sp && first && (is('fox') || is('crane'))) { const id = is('fox') ? 'fox' : 'crane'; o.sp = { id, lv: is('fox') ? a.id === 'fox' ? a.lv : b.lv : 1, by, hops: 0, t: 2.6, n: 0 }; if (id === 'crane') o.cold = (o.K.poise ? STIFF : SLOW)[1]; }
        G.wound(o, k, by, { mid: this.chest(o).setY((o.K.mid || 1.2) * o.S), dirv: new V3(dx / (d || 1), 0, dz / (d || 1)), push: is('crow') ? 1 : 4.5 });
      }
    };
    G.after(is('crow') ? .17 : .02, () => go(n, true)); if (is('hare')) G.after(.6, () => go(Math.max(1, n - 1), false));
    if (is('tiger')) { const far = G.foes().filter(o => this.can(o, e, 8)).sort((p, q) => q.pos.distanceTo(e.pos) - p.pos.distanceTo(e.pos)).slice(0, 2 + (lv >> 1)); far.forEach((o, i) => G.after(.12 + i * .09, () => { if (!o.gone) this.strike(o, 2, by); })); }
    if (is('deer')) { G.gainKi(by, 9); if ((this.sap += 3) >= 20) { this.sap = 0; G.mend(1); } }
    G.met(key, e, PAIRS[key]);
  }

  // every frame, for everybody who has one in him
  tick(e, dt) {
    const s = e.sp; if (!s || e.dead) return; if ((s.t -= dt) <= 0) return this.leave(e);
    if (Math.random() < 15 * dt) this.puff(s.id, e.pos.x, rand(.5, 1.6) * e.S, e.pos.z, s.id === 'fox' ? 2 : 1, .5);
    if (s.id === 'fox' && (s.n += dt * s.lv * (this.G.sky() === 'rain' ? .5 : 1)) >= .6) { s.n -= .6; this.G.wound(e, .5, s.by, { mid: new V3(e.pos.x, 1.1, e.pos.z), dirv: new V3(), push: 0 }); }
  }
  update(dt) { this.threads.update(dt); this.blooms.update(dt); }
  clear() { for (const m of [...this.threads.all, ...this.blooms.all]) m.visible = false; }
}
