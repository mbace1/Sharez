// Who else is in the wood: crows on the path and along the gate, which leave when
// somebody comes; and what leaves the dead when they are put down.
import * as THREE from './vendor/three.module.min.js';
import { GLOWS, GATE, LIE, Motes, VIEW, ground, light3D, phone, reduceMotion, sky, scene, veil } from './place.js?v=24';

const rand = (a, b) => a + Math.random() * (b - a), N = light3D ? 6 : 12;
// ---------- crows ----------
// One bird drawn a dozen times; what each is doing is six numbers.
const bird = (() => {
  const P = [], W = [], tri = (a, b, c, w = [0, 0, 0]) => { P.push(...a, ...b, ...c); W.push(...w); };
  // body and head are one line drawn from the beak back: [height, along, half as wide, half as high]
  const line = [[.066, .262, .010, .008], [.071, .238, .019, .016], [.079, .212, .033, .030], [.080, .186, .038, .036], [.066, .152, .036, .038], [.040, .110, .050, .050], [.014, .050, .066, .064], [.002, -.020, .066, .060], [.004, -.090, .048, .042], [.012, -.150, .026, .018], [.013, -.185, .012, .007]], E = 10;
  const q = (n, j) => { const a = j / E * 6.2832, [y, z, w, h] = line[n]; return [Math.cos(a) * w, y + Math.sin(a) * h, z]; };
  for (let i = 0; i < line.length - 1; i++) for (let k = 0; k < E; k++) { tri(q(i, k), q(i, k + 1), q(i + 1, k)); tri(q(i, k + 1), q(i + 1, k + 1), q(i + 1, k)); }
  // the beak: heavy, and it comes down at the end
  for (const [y0, y1, z1] of [[.079, .058, .318], [.060, .054, .300]]) for (const s of [-1, 1]) { tri([0, y0 + .008, .244], [s * .013, y0 - .006, .240], [0, y1, z1]); tri([s * .013, y0 - .006, .240], [0, y0 - .014, .242], [0, y1, z1]); }
  // two legs, there only when he stands (w 9), with toes on them; and feathers down as far as the knee
  for (const s of [-1, 1]) { tri([s * .024, -.03, .045], [s * .044, -.03, .005], [s * .035, -.088, .022], [9, 9, 9]); tri([s * .031, -.07, .024], [s * .038, -.07, .024], [s * .034, -.150, .030], [9, 9, 9]); for (const t of [-.5, 0, .5]) tri([s * .034 - .004, -.150, .030], [s * .034 + .004, -.150, .030], [s * .034 + Math.sin(t) * .055, -.152, .030 + Math.cos(t) * .055], [9, 9, 9]); tri([s * .034 - .004, -.150, .030], [s * .034 + .004, -.150, .030], [s * .034, -.152, -.005], [9, 9, 9]); }
  // a tail of seven feathers, the middle ones longest
  for (let k = -3; k < 4; k++) { const a = k * .115, L = .158 - Math.abs(k) * .009, c = Math.sin(a), e = Math.cos(a), at = (d, w) => [c * d + e * w, .013 - Math.abs(k) * .002, -.150 - e * d + c * w]; tri(at(0, -.007), at(0, .007), at(L * .86, .013)); tri(at(0, -.007), at(L * .86, .013), at(L * .86, -.013)); tri(at(L * .86, -.013), at(L * .86, .013), at(L, 0)); }
  // a wing: shoulder, wrist, tip. w is how far along it, signed by side. The arm is one surface; behind it
  // hang the short feathers, each a little past the last, and off the hand five long ones like fingers
  for (const s of [-1, 1]) { const X = t => s * (t <= 1 ? Math.max(t, .03) : t), top = t => .085 + .020 * Math.sin(Math.min(t, 1) * 3.1) - (t > 1 ? (t - 1) * .085 : 0), back = t => -.020 - .012 * t;
    for (let i = 0; i < 6; i++) { const a = i / 4, b = (i + 1) / 4; tri([X(a), .03, top(a)], [X(b), .03, top(b)], [X(a), .03, back(a)], [s * a, s * b, s * a]); tri([X(b), .03, top(b)], [X(b), .03, back(b)], [X(a), .03, back(a)], [s * b, s * b, s * a]); }
    for (let i = 0; i < 9; i++) { const a = .02 + i * .125, b = a + .165, z = -.125 - .018 * Math.sin(i * .5); tri([X(a), .03, back(a) + .01], [X(b), .03, back(b) + .01], [X(a + .03), .028, z], [s * a, s * b, s * (a + .03)]); tri([X(b), .03, back(b) + .01], [X(b), .028, z + .006], [X(a + .03), .028, z], [s * b, s * b, s * (a + .03)]); }
    for (let i = 0; i < 5; i++) { const a = 1.12 + i * .095, t = 1.62 + i * .115 - (i === 4 ? .02 : 0), z0 = -.012 + i * .012, z1 = -.165 + i * .046; tri([X(a), .03, z0 + .012], [X(a + .10), .03, z0 + .016], [X(t), .03, z1], [s * a, s * (a + .10), s * t]); tri([X(a), .03, z0 + .012], [X(t), .03, z1], [X(t - .10), .03, z1 - .010], [s * a, s * t, s * (t - .10)]); } }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('w', new THREE.Float32BufferAttribute(W, 1)); g.instanceCount = N; return g;
})();
const at = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4), how = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); bird.setAttribute('at', at); bird.setAttribute('how', how);
const flock = new THREE.Mesh(bird, veil({ side: THREE.DoubleSide,
  vertexShader: `attribute float w; attribute vec4 at, how; varying vec3 W;                 // at: where, and facing.  how: beat, folded 0..1, nose up, roll
    void main(){ vec3 p = position; float s = sign(w), t = abs(w);
      bool leg = t > 5.; if (leg) p *= how.y;
      else if (t > 0.) { float a = sin(how.x) * .80 + .14, b = a + sin(how.x - 1.15) * .75 - .12; vec2 wrist = vec2(cos(a), sin(a)) * .20, tip = wrist + vec2(cos(b), sin(b)) * .26; vec2 o = t <= 1. ? wrist * t : mix(wrist, tip, t - 1.); vec3 open = vec3(s * (.03 + o.x), .03 + o.y, p.z - .05 * max(0., t - 1.)), shut = vec3(s * (.066 - .022 * t), .046 - .020 * t, p.z * .62 - .080 * t); p = mix(open, shut, how.y); }
      float c = cos(how.z), n = sin(how.z); if (!leg) p = vec3(p.x, p.y * c + p.z * n, p.z * c - p.y * n); c = cos(how.w); n = sin(how.w); p = vec3(p.x * c - p.y * n, p.x * n + p.y * c, p.z); c = cos(at.w); n = sin(at.w); W = at.xyz + 1.3 * vec3(p.x * c + p.z * n, p.y, p.z * c - p.x * n); gl_Position = projectionMatrix * viewMatrix * vec4(W, 1.); }`,
  fragment: 'vec3 c = vec3(.012, .012, .016);' })); flock.frustumCulled = false; scene.add(flock);

const birds = Array.from({ length: N }, () => ({ on: 0, x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, beat: 0, wait: 0, nod: 0, hop: 0, turn: 0 }));
export const crows = {
  up: 0,                                                    // how many left this frame, for the ear
  // they are there before you are: most on the path ahead, and a few along the gate
  settle(n = N) {
    birds.forEach((b, i) => { b.bold = false; b.on = i < n ? 1 : 0; b.beat = rand(0, 6); b.nod = rand(0, 5); b.wait = 0; b.vx = b.vy = b.vz = 0; b.turn = rand(-3, 3); b.yaw = rand(0, 6.28); if (!b.on) { b.y = -9; return; }
      if (i % 4 === 3 && Math.abs(Math.sin(VIEW.yaw)) < .1 && Math.cos(VIEW.yaw) < 0) { b.x = rand(-2.6, 2.6); b.z = GATE.z + rand(-.05, .1); b.y = ground(0, GATE.z) + 4.89 * GATE.s + .2 * Math.abs(b.x / 3.6) ** 3; b.high = true; b.yaw = rand(-.7, .7); return; }
      b.high = false; const a = VIEW.yaw + rand(-.62, .62), r = rand(4.2, 10.5); b.x = Math.sin(a) * r; b.z = Math.cos(a) * r; b.y = ground(b.x, b.z) + .19; });
  },
  // something frightened them: a man, a blow, a gust
  startle(x, z, r, slow) { for (const b of birds) if (b.on === 1 && !b.wait && !b.bold && Math.hypot(b.x - x, b.z - z) < r) b.wait = rand(.01, slow || .45); },
  // you are no trouble to them now: two come down beside you
  land(x, z) {
    [[1.05, .75, 1.1], [-.85, 1.7, 2.6]].forEach(([side, on, wait], i) => { const b = birds[i], c = Math.cos(VIEW.yaw), n = Math.sin(VIEW.yaw); b.tx = x + c * side * -1 + n * on; b.tz = z + n * side + c * on; b.ty = ground(b.tx, b.tz) + .19;
      const a = VIEW.yaw + (i ? .7 : -.9); b.fx = b.tx + Math.sin(a) * 7; b.fz = b.tz + Math.cos(a) * 7; b.fy = b.ty + 4.6; b.on = 3; b.t = -wait; b.wait = 0; b.high = false; b.bold = true; b.x = b.fx; b.z = b.fz; b.y = -9; b.yaw = Math.atan2(b.tx - b.fx, b.tz - b.fz); });
  },
  near: (x, z, r) => birds.filter(b => b.on === 1 && Math.hypot(b.x - x, b.z - z) < r).length,
  update(dt, people) {
    this.up = 0; if (dt <= 0) return;
    birds.forEach((b, i) => {
      if (b.on === 1) {
        if (!b.wait && !b.bold) for (const p of people) if (Math.hypot(b.x - p.pos.x, b.z - p.pos.z) < (b.high ? 0 : 2.6 + p.speedNow * .35)) { this.startle(b.x, b.z, 3.2); b.wait = b.wait || .01; break; }
        b.nod += dt; if (b.wait > 0 && (b.wait -= dt) <= 0) { b.on = 2; b.wait = 0; this.up++; const sun = Math.atan2(sky.x, sky.z), a = sun + rand(-.55, .75); b.go = a; b.vx = Math.sin(b.yaw) * 1.2; b.vz = Math.cos(b.yaw) * 1.2; b.vy = rand(2.2, 3.4); b.fast = rand(4.6, 6.4); b.t = 0; }
        else { const q = b.nod * .7 + i; if (!b.high && !b.bold && Math.sin(q * 1.3) > .96) { b.hop = 1; b.yaw += b.turn * dt * 2; b.x += Math.sin(b.yaw) * dt * .5; b.z += Math.cos(b.yaw) * dt * .5; } else b.hop *= Math.exp(-8 * dt); }
      } else if (b.on === 2) {
        b.t += dt; const k = 1 - Math.exp(-1.5 * dt), climb = b.t < 2.2 ? 1.9 : .55; b.vx += (Math.sin(b.go) * b.fast - b.vx) * k; b.vz += (Math.cos(b.go) * b.fast - b.vz) * k; b.vy += (climb - b.vy) * k; b.go += Math.sin(b.t * .8 + i) * .25 * dt;
        b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.yaw = Math.atan2(b.vx, b.vz); b.beat += dt * (b.t < .8 ? 26 : 15 + 3 * Math.sin(b.t + i)); if (b.t > 11 || Math.hypot(b.x, b.z) > 46) { b.on = 0; b.y = -9; }
      }
      else if (b.on === 3) {
        b.t += dt; const u = Math.max(0, Math.min(1, b.t / 2.1)), e = 1 - (1 - u) ** 1.7; if (b.t > 0) { b.x = b.fx + (b.tx - b.fx) * e; b.z = b.fz + (b.tz - b.fz) * e; b.y = b.ty + (b.fy - b.ty) * (1 - u) ** 1.35 + .34 * Math.sin(Math.min(1, u * 1.02) * 3.14) * (u > .6 ? 1 : 0) * (1 - u); b.beat += dt * (u < .45 ? 5 : 20); }          // long glide in, and a flurry at the bottom
        if (u > .55) { const side = VIEW.yaw + (i ? 1.25 : -1.25); b.yaw += Math.atan2(Math.sin(side - b.yaw), Math.cos(side - b.yaw)) * (1 - Math.exp(-6 * dt)); }          // side on, so it is a crow and not a stain
        if (u >= 1) { b.on = 1; b.nod = rand(0, 2); b.turn = rand(-2, 2); }
      }
      const fly = b.on > 1, peck = !fly && !b.high ? Math.max(0, Math.sin(b.nod * 2.1 + i * 2) - .55) * 2.1 * (.5 + .5 * Math.sin(b.nod * 9)) : 0;
      at.setXYZW(i, b.x, b.y + (b.hop > .1 ? Math.abs(Math.sin(b.nod * 14)) * .05 * b.hop : 0), b.z, b.yaw); how.setXYZW(i, b.beat, fly ? 0 : 1, b.on === 3 ? -.10 - .55 * Math.max(0, b.t / 2.1 - .6) : fly ? .12 : .30 - peck * 1.25, fly ? Math.sin(b.t * .8 + i) * .22 : 0);
    });
    at.needsUpdate = how.needsUpdate = true;
  },
  get left() { return birds.filter(b => b.on).length; },
};

// ---------- what leaves them ----------
// A small cold light, let go of slowly. It goes up, and toward whatever is hanging in the sky.
const COLD = [[1.3, 1.1, .8], [2.6, .95, .62], [.55, 1.35, 2.5], [2.5, 1.7, .8]], soft = new Motes(light3D ? 90 : 260, { size: .07, color: [1, 1, 1], add: true, grav: -.35, drag: 2.2, life: .75, grow: -.55, alpha: .34 }), kept = [];
const blush = new Motes(light3D ? 40 : 90, { size: .07, color: [2.6, .62, 1.0], add: true, grav: -.35, drag: 2.2, life: .75, grow: -.55, alpha: .4 }), HANGS = 6;
export const souls = {
  hue(hour) { soft.u.col.value.set(...COLD[hour]); },
  // `ki` and `pink`: what it is worth to whoever gets it. One that is worth something hangs there for a while; the rest only go. False: there are too many
  leave(x, z, s = 1, ki = 0, pink = 0, many = ki ? 1 : 0) { if (kept.length >= (light3D ? 8 : 20)) return false; kept.push({ x, z, y: ground(x, z) + .5 * s, t: rand(-.5, -.15), s, w: rand(0, 6), yaw: Math.atan2(sky.x, sky.z) + rand(-.4, .4), n: 0, ki, pink, many, hang: ki || pink || many ? HANGS + rand(0, 1) : 0, by: null, v: 0 }); return true; },
  // `palms`: the hands that are open, how far each reaches, and what to tell them
  update(dt, palms = []) {
    for (let i = kept.length - 1; i >= 0; i--) {
      const k = kept[i]; if ((k.t += dt) < 0) continue; const T = Math.max(0, k.t - k.hang) / 3.4; if (T >= 1 || !k.hang && T > .5 && fires.on && fires.keep(k)) { kept.splice(i, 1); continue; }
      let to = null; if (k.hang && k.t > .35) { let near = 1e9; for (const p of palms) { const d = Math.hypot(p.x - k.x, p.z - k.z); if (d < (k.v > 0 ? p.r + 3 : p.r) && d < near) { near = d; to = p; } } }
      if (to) {          // it comes round, not straight, and faster the nearer it is
        k.v = Math.min(11, k.v + (5 + k.v * 2.2) * dt); const dx = to.at.x - k.x, dy = to.at.y - k.y, dz = to.at.z - k.z, d = Math.hypot(dx, dy, dz) || 1, go = Math.min(d, k.v * dt), side = Math.min(.8, d * .35) * (k.w > 3 ? 1 : -1), c = Math.sin(k.t * 5) * .4; to.on(d);
        if (d < .13 + k.v * dt) { to.take(k.ki, k.pink, k.many); (k.pink ? blush : soft).throw(k.x, k.y, k.z, 0, .3, 0, .4, .16 * k.s); kept.splice(i, 1); continue; }
        k.x += (dx / d - dz / d * side) * go; k.y += (dy / d + c * side) * go; k.z += (dz / d + dx / d * side) * go;
      } else {
        k.v = Math.max(0, k.v - 6 * dt); const hang = k.hang && !T, rise = hang ? (ground(k.x, k.z) + 1.05 + .12 * Math.sin(k.t * 1.7 + k.w) - k.y) * 1.8 : .35 + 1.5 * Math.min(1, (k.hang ? T * 3 : k.t * .8)); k.y += rise * dt; k.w += dt * 2.6; const wide = hang ? .16 : .34;
        k.x += (Math.sin(k.yaw) * .7 * T + Math.cos(k.w) * wide) * dt; k.z += (Math.cos(k.yaw) * .7 * T + Math.sin(k.w * .8) * wide) * dt;
      }
      for (k.n += dt * (phone || light3D ? 22 : 38) * (1 - T * .6) * (to ? 1.8 : 1); k.n > 1; k.n--) (k.pink ? blush : soft).throw(k.x + rand(-.02, .02), k.y + rand(-.02, .02), k.z + rand(-.02, .02), rand(-.1, .1), rand(-.1, .25), rand(-.1, .1), to ? rand(.25, .5) : rand(.45, .9), .085 * k.s * (1 - T) * rand(.6, 1.2) * (k.hang ? 1.15 : 1));
    }
  },
  clear() { kept.length = 0; },
  get all() { return kept; },
};

// ---------- the fires over the grass ----------
// Only at night. What leaves the dead does not get far: it hangs over the grass and burns.
// When one of them goes into the ground, that is where the next of them gets up.
const F = phone || light3D ? 5 : 8, quad = new THREE.InstancedBufferGeometry(); quad.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); quad.setIndex([0, 1, 2, 0, 2, 3]); quad.instanceCount = F;
const fa = new THREE.InstancedBufferAttribute(new Float32Array(F * 4), 4), fb = new THREE.InstancedBufferAttribute(new Float32Array(F * 4), 4); quad.setAttribute('at', fa); quad.setAttribute('how', fb);         // at: where, and how big.  how: time, how bright, lean, kind
const glowing = o => { const m = new THREE.Mesh(quad, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, ...GLOWS, ...o })); m.frustumCulled = false; m.visible = false; scene.add(m); return m; };
const flames = glowing({
  vertexShader: `attribute vec4 at, how; varying vec2 p; varying vec3 h; void main(){ p = position.xy; vec4 v = viewMatrix * vec4(at.xyz, 1.); float up = p.y * .5 + .5; h = vec3(how.x, how.y * exp(.030 * v.z) * smoothstep(1.8, 4.6, -v.z), how.w); v.xy += vec2(p.x * 1.5 + how.z * up * up * 1.2, p.y * 1.5 + .45) * at.w; gl_Position = projectionMatrix * v; }`,
  fragmentShader: `varying vec2 p; varying vec3 h; float H(vec2 q){ return fract(sin(dot(q, vec2(41.3, 289.1))) * 43758.5); } float B(vec2 q){ vec2 i = floor(q), f = fract(q); f = f*f*(3.-2.*f); return mix(mix(H(i), H(i + vec2(1, 0)), f.x), mix(H(i + vec2(0, 1)), H(i + vec2(1, 1)), f.x), f.y); }
    void main(){ float y = p.y * .72 + .52, X = p.x * 1.65, a = B(vec2(X * 1.8 + h.z * 7., y * 2.6 - h.x * 1.9)) - .5, b = B(vec2(X * 4. - h.z * 3., y * 5.5 - h.x * 3.6)) - .5; vec2 q = vec2(X + (a * .9 + b * .35) * y * y * 1.7, y);
      float w = .40 * pow(max(0., 1. - q.y / .98), .60) * smoothstep(-.02, .24, q.y - .05), d = w - abs(q.x), body = smoothstep(-.05, .10, d) * smoothstep(1.02, .55, q.y + a * .5), core = smoothstep(.02, .20, d) * smoothstep(.72, .16, q.y);
      float r = length(vec2(p.x, p.y + .28) ) / .72, halo = pow(max(0., 1. - r), 2.2);
      gl_FragColor = vec4((vec3(.10, .40, 1.15) * body * .85 + vec3(.95, 1.35, 1.5) * core * .9 + vec3(.07, .19, .42) * halo) * h.y, 1.); }` });
const pools = glowing({ polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
  vertexShader: LIE + `attribute vec4 at, how; varying vec2 p; varying float k; void main(){ p = position.xy; float up = 1., s = 1.9; k = how.y * 1.5 / (1. + up * up * .8); vec4 w = lie(vec4(at.x + p.x * s, 0., at.z + p.y * s, 1.), .03); vec4 v = viewMatrix * w; k *= exp(.030 * v.z); gl_Position = projectionMatrix * v; }`,
  fragmentShader: 'varying vec2 p; varying float k; void main(){ float d = max(0., 1. - length(p)); gl_FragColor = vec4(vec3(.05, .17, .42) * d * d * k, 1.); }' });
const lit = Array.from({ length: F }, (_, i) => ({ x: 0, y: 1, z: 0, vx: 0, vz: 0, k: 0, want: 0, wait: 0, a: i * 2.4, t: i * 3.7, down: 0, lean: 0 }));
export const fires = {
  on: false,
  place(f) { const wide = innerWidth < innerHeight ? .36 : .75, a = VIEW.yaw + rand(-wide, wide), r = rand(6.5, 13); f.x = Math.sin(a) * r; f.z = Math.cos(a) * r; f.high = rand(.55, 1.5); f.y = f.high; f.vx = f.vz = 0; f.k = 0; f.want = rand(.65, 1); f.s = rand(.34, .56); f.down = 0; f.wait = 0; },
  settle(on) { this.on = flames.visible = pools.visible = on; for (const f of lit) { this.place(f); f.k = f.want; } },
  // one that was put down stays: if there is a gap, it burns here
  keep(k) { const f = lit.find(f => f.wait > 0); if (!f) return false; this.place(f); f.x = k.x; f.z = k.z; f.y = k.y - ground(k.x, k.z); return true; },
  // somebody is about to get up at x, z
  call(x, z) { if (!this.on) return; let b = null, n = 1e9; for (const f of lit) if (!f.wait && !f.down) { const d = Math.hypot(f.x - x, f.z - z); if (d < n) { n = d; b = f; } } if (b && n < 14) { b.down = .001; b.tx = x; b.tz = z; b.fx = b.x; b.fz = b.z; b.fy = b.y; b.take = .45 + n * .045; } },
  update(dt, people) {
    if (!this.on || dt <= 0) return; const calm = reduceMotion.matches ? .3 : 1;
    lit.forEach((f, i) => {
      f.t += dt; const ox = f.x, oz = f.z;
      if (f.wait > 0) { if ((f.wait -= dt) <= 0) this.place(f); }
      else if (f.down) { f.down += dt; const u = Math.min(1, f.down / f.take), e = u * u * (3 - 2 * u); f.x = f.fx + (f.tx - f.fx) * e; f.z = f.fz + (f.tz - f.fz) * e; f.y = f.fy * (1 - e) + Math.sin(u * 3.14) * .35 - .25 * Math.max(0, u - .8) * 5; f.k += ((u < .9 ? 1.5 : 0) - f.k) * (1 - Math.exp(-(u < .9 ? 6 : 14) * dt)); if (f.down > f.take + .3) { f.wait = rand(5, 9); f.k = 0; f.down = 0; } }
      else {
        f.a += (Math.sin(f.t * .23 + i * 2) * .5 + .12) * dt; let ax = Math.sin(f.a) * .34, az = Math.cos(f.a) * .34; const R = Math.hypot(f.x, f.z); if (R > 12) { ax -= f.x / R * .5; az -= f.z / R * .5; }
        for (const p of people) { const dx = f.x - p.pos.x, dz = f.z - p.pos.z, d = Math.hypot(dx, dz); if (d < 3.4) { const q = (3.4 - d) * 1.5 / (d || 1); ax += dx * q; az += dz * q; } }                       // shy of the living
        const k = 1 - Math.exp(-1.4 * dt); f.vx += (ax * calm - f.vx) * k; f.vz += (az * calm - f.vz) * k; f.x += f.vx * dt; f.z += f.vz * dt; f.y = f.high + .16 * Math.sin(f.t * .9 + i) * calm; f.k += (f.want * (.84 + .16 * Math.sin(f.t * 5.3 + i) * Math.sin(f.t * 2.1)) - f.k) * (1 - Math.exp(-1.6 * dt));
      }
      const sx = ((f.x - ox) * Math.cos(VIEW.yaw) - (f.z - oz) * Math.sin(VIEW.yaw)) / dt; f.lean += (Math.max(-.7, Math.min(.7, sx * .30)) - f.lean) * (1 - Math.exp(-5 * dt));
      fa.setXYZW(i, f.x, ground(f.x, f.z) + f.y, f.z, f.s || .4); fb.setXYZW(i, f.t, f.wait > 0 ? 0 : f.k, f.lean, i * .37);
    });
    fa.needsUpdate = fb.needsUpdate = true;
  },
};
