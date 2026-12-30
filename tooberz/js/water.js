// THE WATER — the river's pure functions, plus the three things that make it
// behave like water around THIS run: rocks, holes and splashes.
//
//   rocks     the current bends round a rock, piles up on its upstream face
//             (a pillow) and goes slack behind it (an eddy you can sit in)
//   holes     under every drop the surface water runs back upstream — a
//             stopper that holds a slow tube and spits out a fast one
//   ripples   anything that lands throws a ring wave that travels, lifts
//             what it passes under and shoves it outward
//   surge     canyon only: a live height field on top of all that (surge.js),
//             with waves that travel, bounce and break, and the foam they leave
//
// No three.js, no physics engine, no DOM. The sim floats bodies on height()
// and drags them with flow(); the view draws the same two functions, so what
// rocks your tube is what you saw coming.

import { CLASSIC } from './river.js?v=52';
import { Surge } from './surge.js?v=52';

const BUCKET = 8;
const MAX_RIPPLES = 40;
// Clip each ring to a moving annulus. Most mesh vertices and buoyancy
// samples are nowhere near it; do the radius/fade work once per tick.
const SPREAD = 0.8;
function updateRing(r) {
  r.radius = r.speed * r.age;
  r.outer2 = (r.radius + 3 * SPREAD) ** 2;
  r.inner2 = Math.max(0, r.radius - 3 * SPREAD) ** 2;
  const f = 1 - r.age / r.life;
  r.push = r.amp * f;
  r.lift = r.push * Math.sqrt(f);
}

const _p = { x: 0, z: 0 };

export class Water {
  constructor(rocks = [], river = CLASSIC) {
    this.river = river;
    this.t = 0;
    this.ripples = [];
    this.rocks = rocks;
    this.buckets = new Map();
    for (const k of rocks) {
      // Large boulders can cast an eddy beyond the adjacent bucket.
      const reach = 4.5 * k.r;
      for (let i = Math.floor((k.s - reach) / BUCKET); i <= Math.floor((k.s + reach) / BUCKET); i++) {
        if (!this.buckets.has(i)) this.buckets.set(i, []);
        this.buckets.get(i).push(k);
      }
    }
    // The grid is laid from the current at t = 0, whenever a row is first needed: the view may
    // look at far water before the race gets there, and that must not change the race.
    const calm = (x, z, out) => { const t = this.t; this.t = 0; this._flow(x, z, out); this.t = t; return out; };
    this.bore = null;                                    // the big one (bore.js), where there is one
    this.surge = river.canyon ? new Surge(river, rocks, calm) : null;
  }
  // which stretch of the river is worth simulating: from the last racer to the first
  focus(tail, lead) { if (this.surge) this.surge.focus(tail, lead); }
  // something afloat leans on the water at (x, z), moving at (vx, vz) over the ground
  press(x, z, k, vx, vz) {
    if (!this.surge) return;
    const f = this.flow(x, z, _p);
    this.surge.press(x, z, k, Math.max(-5, Math.min(5, vx - f.x)), Math.max(-5, Math.min(5, vz - f.z)));
  }
  // How white the water is, and how hard it is breaking this instant: 0..1. Canyon only.
  foamAt(x, z) { return this.surge ? this.surge.foamAt(x, z) : 0; }
  breakAt(x, z) { return this.surge ? this.surge.breakAt(x, z) : 0; }
  step(dt) {
    this.t += dt;
    if (this.surge) this.surge.step(dt);
    if (this.surge && this.river.SEA) for (const [, s, u, h] of this.river.breakersAt(this.t)) this.surge.crest(s, u, this.river.SEA.w, h, dt);
    if (this.bore?.on && this.surge) { const b = this.bore, w = this.river.halfW(b.s); for (const k of [-.66, 0, .66]) this.surge.crest(b.s + 1.4, k * w, w * .42, b.h * 1.1, dt); }
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      r.age += dt;
      if (r.age >= r.life) this.ripples.splice(i, 1);
      else updateRing(r);
    }
  }
  // a ring wave from (x, z): amp in metres at the source
  splash(x, z, amp = 0.4, speed = 4.5, life = 2.2) {
    if (this.surge) { this.surge.kick(x, z, amp); return; }        // a real wave, that bounces and breaks
    if (this.ripples.length >= MAX_RIPPLES) this.ripples.shift();
    const r = { x, z, amp, speed, life, age: 0 };
    updateRing(r);
    this.ripples.push(r);
  }
  // strength of the hole under each drop at (s, u): 0..1
  _hole(s, u) {
    let k = 0;
    for (const [d, h] of this.river.DROPS) {
      const a = s - (d + 2), L = 2.5 + h;
      if (a <= 0 || a >= L) continue;
      const hw = this.river.halfW(s), lat = Math.max(0, 1 - Math.abs(u) / (hw * 0.75));
      k = Math.max(k, Math.sin(Math.PI * a / L) * Math.min(1, h / 4) * Math.min(1, lat * 2.5));
    }
    return k;
  }
  height(x, z) {
    const s = -z, t = this.t;
    let h = this.river.waterY(x, z, t);
    const near = this.buckets.get(Math.floor(s / BUCKET));
    if (near) {
      const sp = this.river.speed(s) / 6;
      for (const k of near) {
        const dx = x - k.x, dz = z - k.z, d = Math.hypot(dx, dz);
        if (d > k.r * 3.2 || d < 1e-3) continue;
        const up = dz / d;                                   // +1 on the upstream face
        const ring = Math.exp(-(((d - k.r) / 0.7) ** 2));
        h += sp * ring * (up > 0 ? 0.32 * up : 0.2 * up) * Math.min(1.6, 0.6 + k.r * 0.4);    // pillow in front, trough behind: bigger on a boulder
      }
    }
    const hole = this._hole(s, x - this.river.cx(s));
    if (hole > 0) h += 0.42 * hole * (0.55 + 0.45 * Math.sin(x * 3.1 + t * 9) * Math.sin(s * 2.5 - t * 7));
    for (const r of this.ripples) {
      const dx = x - r.x, dz = z - r.z, d2 = dx * dx + dz * dz;
      if (d2 > r.outer2 || d2 < r.inner2) continue;
      const d = Math.hypot(dx, dz), q = (d - r.radius) / SPREAD;
      h += r.lift * Math.exp(-q * q) / (1 + 0.15 * d);
    }
    if (this.surge) h += this.surge.height(x, z);
    if (this.bore?.on) h += this.bore.height(x - this.river.cx(s), s);
    return h;
  }
  // Slope of the surface with the river's own fall taken out: what is left is
  // the faces of waves, pillows and holes — the part a floating thing slides
  // down. Clamped, because a foam pile is not a cliff.
  grad(x, z, h0, out) {
    const e = 0.3, s = -z, b0 = h0 - this.river.surfY(s);
    let gx = (this.height(x + e, z) - this.river.surfY(s) - b0) / e;
    let gz = (this.height(x, z + e) - this.river.surfY(s - e) - b0) / e;
    const m = Math.hypot(gx, gz);
    if (m > 0.9) { gx *= 0.9 / m; gz *= 0.9 / m; }
    out.x = gx; out.z = gz;
    return out;
  }
  flow(x, z, out) {
    this._flow(x, z, out);
    if (this.surge && (out.x !== 0 || out.z !== 0)) this.surge.push(x, z, out);
    if (this.bore?.on && (out.x !== 0 || out.z !== 0)) { const s = -z, k = this.bore.push(s); if (k) { out.x += k * this.river.dcx(s); out.z -= k; } }
    return out;
  }
  _flow(x, z, out) {
    this.river.flow(x, z, out, this.t);
    if (out.x === 0 && out.z === 0) return out;
    const s = -z;
    const near = this.buckets.get(Math.floor(s / BUCKET));
    if (near) {
      for (const k of near) {
        const dx = x - k.x, dz = z - k.z, d = Math.hypot(dx, dz);
        if (d > k.r * 4.5 || d < 1e-3) continue;
        const nx = dx / d, nz = dz / d;
        if (d < k.r * 3) {                                   // bend round it
          const toward = -(out.x * nx + out.z * nz);
          if (toward > 0) { const q = Math.min(1.3, (k.r / d) ** 2) * 1.2 * toward; out.x += nx * q; out.z += nz * q; }
        }
        if (dz < 0) {                                        // the eddy in its lee
          const e = Math.exp(-((dx / k.r) ** 2)) * Math.exp(-(((-dz - 1.6 * k.r) / (1.4 * k.r)) ** 2));
          out.x *= 1 - 0.9 * e; out.z *= 1 - 1.18 * e;        // a pool: the water behind a rock creeps back UP to it
        }
      }
    }
    const hole = this._hole(s, x - this.river.cx(s));
    // Past 0 the surface runs back upstream. Not in the canyon: BIG NOPE's reaches from wall to wall
    // in slow water, and it kept anybody who was not paddling for half a minute.
    if (hole > 0) out.z *= 1 - (this.surge ? .88 : 1.15) * hole;
    for (const r of this.ripples) {
      const dx = x - r.x, dz = z - r.z, d2 = dx * dx + dz * dz;
      if (d2 > r.outer2 || d2 < r.inner2 || d2 < 0.05 * 0.05) continue;
      const d = Math.hypot(dx, dz), q = (d - r.radius) / SPREAD;
      const p = r.push * Math.exp(-q * q) * 5 / (1 + 0.15 * d);
      out.x += dx / d * p; out.z += dz / d * p;
    }
    return out;
  }
}
