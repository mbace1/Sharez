// Who else is in the wood: crows on the path and along the gate, which leave when
// somebody comes; and what leaves the dead when they are put down.
import * as THREE from './vendor/three.module.min.js';
import { Motes, VIEW, ground, light3D, phone, reduceMotion, sky, scene, veil } from './place.js?v=9';

const rand = (a, b) => a + Math.random() * (b - a), N = light3D ? 6 : 12;
// ---------- crows ----------
// One bird drawn a dozen times; what each is doing is six numbers.
const bird = (() => {
  const P = [], W = [], tri = (a, b, c, w = [0, 0, 0]) => { P.push(...a, ...b, ...c); W.push(...w); };
  const ring = [[0, .012, .20], [0, .030, .13], [0, .006, -.02], [0, .012, -.16]], rad = [.018, .042, .056, .022];       // beak end to tail end
  for (let i = 0; i < 3; i++) for (let k = 0; k < 6; k++) { const q = (n, j) => { const a = j / 6 * 6.2832, [x, y, z] = ring[n]; return [x + Math.cos(a) * rad[n], y + Math.sin(a) * rad[n] * .9, z]; }; tri(q(i, k), q(i, k + 1), q(i + 1, k)); tri(q(i, k + 1), q(i + 1, k + 1), q(i + 1, k)); }
  tri([-.014, .012, .20], [.014, .012, .20], [0, .004, .275]); tri([-.02, .012, -.15], [.02, .012, -.15], [.05, .010, -.29]); tri([-.02, .012, -.15], [.05, .010, -.29], [-.05, .010, -.29]);
  // a wing: shoulder, wrist, tip. w is how far along it, signed by side
  for (const s of [-1, 1]) { const a = [s * .03, .03, .08], b = [s * .03, .03, -.09], c = [s, .03, .10], d = [s, .03, -.12]; tri(a, c, b, [0, s, 0]); tri(c, d, b, [s, s, 0]); tri(c, [s * 2, .03, .02], d, [s, s * 2, s]); tri(d, [s * 2, .03, .02], [s * 1.8, .03, -.13], [s, s * 2, s * 1.8]); }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('w', new THREE.Float32BufferAttribute(W, 1)); g.instanceCount = N; return g;
})();
const at = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4), how = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); bird.setAttribute('at', at); bird.setAttribute('how', how);
const flock = new THREE.Mesh(bird, veil({ side: THREE.DoubleSide,
  vertexShader: `attribute float w; attribute vec4 at, how; varying vec3 W;                 // at: where, and facing.  how: beat, folded 0..1, nose up, roll
    void main(){ vec3 p = position; float s = sign(w), t = abs(w);
      if (t > 0.) { float a = sin(how.x) * .80 + .14, b = a + sin(how.x - 1.15) * .75 - .12; vec2 wrist = vec2(cos(a), sin(a)) * .20, tip = wrist + vec2(cos(b), sin(b)) * .26; vec2 o = t <= 1. ? wrist * t : mix(wrist, tip, t - 1.); vec3 open = vec3(s * (.03 + o.x), .03 + o.y, p.z - .05 * max(0., t - 1.)), shut = vec3(s * (.052 - .018 * t), .040 - .012 * t, p.z * .7 - .085 * t); p = mix(open, shut, how.y); }
      float c = cos(how.z), n = sin(how.z); p = vec3(p.x, p.y * c + p.z * n, p.z * c - p.y * n); c = cos(how.w); n = sin(how.w); p = vec3(p.x * c - p.y * n, p.x * n + p.y * c, p.z); c = cos(at.w); n = sin(at.w); W = at.xyz + 1.6 * vec3(p.x * c + p.z * n, p.y, p.z * c - p.x * n); gl_Position = projectionMatrix * viewMatrix * vec4(W, 1.); }`,
  fragment: 'vec3 c = vec3(.012, .012, .016);' })); flock.frustumCulled = false; scene.add(flock);

const birds = Array.from({ length: N }, () => ({ on: 0, x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, beat: 0, wait: 0, nod: 0, hop: 0, turn: 0 }));
export const crows = {
  up: 0,                                                    // how many left this frame, for the ear
  // they are there before you are: most on the path ahead, and a few along the gate
  settle(n = N) {
    birds.forEach((b, i) => { b.on = i < n ? 1 : 0; b.beat = rand(0, 6); b.nod = rand(0, 5); b.wait = 0; b.vx = b.vy = b.vz = 0; b.turn = rand(-3, 3); b.yaw = rand(0, 6.28); if (!b.on) { b.y = -9; return; }
      if (i % 4 === 3 && Math.abs(Math.sin(VIEW.yaw)) < .1 && Math.cos(VIEW.yaw) < 0) { b.x = rand(-2.6, 2.6); b.z = -9.4 + rand(-.05, .1); b.y = ground(0, -9.4) + 4.76 + .2 * Math.abs(b.x / 3.6) ** 3; b.high = true; b.yaw = rand(-.7, .7); return; }
      b.high = false; const a = VIEW.yaw + rand(-.62, .62), r = rand(4.2, 10.5); b.x = Math.sin(a) * r; b.z = Math.cos(a) * r; b.y = ground(b.x, b.z) + .06; });
  },
  // something frightened them: a man, a blow, a gust
  startle(x, z, r, slow) { for (const b of birds) if (b.on === 1 && !b.wait && Math.hypot(b.x - x, b.z - z) < r) b.wait = rand(.01, slow || .45); },
  update(dt, people) {
    this.up = 0; if (dt <= 0) return;
    birds.forEach((b, i) => {
      if (b.on === 1) {
        if (!b.wait) for (const p of people) if (Math.hypot(b.x - p.pos.x, b.z - p.pos.z) < (b.high ? 0 : 2.6 + p.speedNow * .35)) { this.startle(b.x, b.z, 3.2); b.wait = b.wait || .01; break; }
        b.nod += dt; if (b.wait > 0 && (b.wait -= dt) <= 0) { b.on = 2; b.wait = 0; this.up++; const sun = Math.atan2(sky.x, sky.z), a = sun + rand(-.55, .75); b.go = a; b.vx = Math.sin(b.yaw) * 1.2; b.vz = Math.cos(b.yaw) * 1.2; b.vy = rand(2.2, 3.4); b.fast = rand(4.6, 6.4); b.t = 0; }
        else { const q = b.nod * .7 + i; if (!b.high && Math.sin(q * 1.3) > .96) { b.hop = 1; b.yaw += b.turn * dt * 2; b.x += Math.sin(b.yaw) * dt * .5; b.z += Math.cos(b.yaw) * dt * .5; } else b.hop *= Math.exp(-8 * dt); }
      } else if (b.on === 2) {
        b.t += dt; const k = 1 - Math.exp(-1.5 * dt), climb = b.t < 2.2 ? 1.9 : .55; b.vx += (Math.sin(b.go) * b.fast - b.vx) * k; b.vz += (Math.cos(b.go) * b.fast - b.vz) * k; b.vy += (climb - b.vy) * k; b.go += Math.sin(b.t * .8 + i) * .25 * dt;
        b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.yaw = Math.atan2(b.vx, b.vz); b.beat += dt * (b.t < .8 ? 26 : 15 + 3 * Math.sin(b.t + i)); if (b.t > 11 || Math.hypot(b.x, b.z) > 46) { b.on = 0; b.y = -9; }
      }
      const fly = b.on === 2, peck = !fly && !b.high ? Math.max(0, Math.sin(b.nod * 2.1 + i * 2) - .55) * 2.1 * (.5 + .5 * Math.sin(b.nod * 9)) : 0;
      at.setXYZW(i, b.x, b.y + (b.hop > .1 ? Math.abs(Math.sin(b.nod * 14)) * .05 * b.hop : 0), b.z, b.yaw); how.setXYZW(i, b.beat, fly ? 0 : 1, fly ? .12 : .42 - peck, fly ? Math.sin(b.t * .8 + i) * .22 : 0);
    });
    at.needsUpdate = how.needsUpdate = true;
  },
  get left() { return birds.filter(b => b.on).length; },
};

// ---------- what leaves them ----------
// A small cold light, let go of slowly. It goes up, and toward whatever is hanging in the sky.
const COLD = [[1.3, 1.1, .8], [2.6, .95, .62], [.55, 1.35, 2.5], [2.5, 1.7, .8]], soft = new Motes(light3D ? 90 : 260, { size: .07, color: [1, 1, 1], add: true, grav: -.35, drag: 2.2, life: .75, grow: -.55, alpha: .34 }), kept = [];
export const souls = {
  hue(hour) { soft.u.col.value.set(...COLD[hour]); },
  leave(x, z, s = 1) { if (kept.length < (light3D ? 5 : 12)) kept.push({ x, z, y: .5 * s, t: rand(-.5, -.15), s, w: rand(0, 6), yaw: Math.atan2(sky.x, sky.z) + rand(-.4, .4), n: 0 }); },
  update(dt) {
    for (let i = kept.length - 1; i >= 0; i--) {
      const k = kept[i]; if ((k.t += dt) < 0) continue; const T = k.t / 3.4; if (T >= 1) { kept.splice(i, 1); continue; }
      const rise = .35 + 1.5 * Math.min(1, k.t * .8); k.y += rise * dt; k.w += dt * 2.6; k.x += (Math.sin(k.yaw) * .7 * T + Math.cos(k.w) * .34) * dt; k.z += (Math.cos(k.yaw) * .7 * T + Math.sin(k.w * .8) * .34) * dt;
      for (k.n += dt * (phone || light3D ? 26 : 44) * (1 - T * .6); k.n > 1; k.n--) soft.throw(k.x + rand(-.02, .02), k.y, k.z + rand(-.02, .02), rand(-.1, .1), rand(-.1, .25), rand(-.1, .1), rand(.45, .9), .085 * k.s * (1 - T) * rand(.6, 1.2));
    }
  },
  clear() { kept.length = 0; },
};
