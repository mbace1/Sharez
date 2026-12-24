// physics.js — the solid world, on Rapier (Rust compiled to WASM, vendor/rapier).
// It steps at a fixed 60 a second. Everything that can move is a Thing: a body, a
// picture that follows it, and a memory of how fast it was going a moment ago. When
// that changes suddenly it hit something, and that is where every crash, clang and
// thud in the game comes from, and what the dredgers hear.
//
//   GROUPS   who touches whom: G.GROUND, G.STONE, G.PROP, G.PLAYER, G.WORM, G.RAG, G.BIT
//   owner    what a collider belongs to: { kind, surface, thing | piece | ... }

import RAPIER from '../vendor/rapier/rapier.mjs';
import { clamp } from './util.js';

export { RAPIER };
export const GRAVITY = 17;               // heavier than life: things land with a thump instead of floating
const B = { GROUND: 1, STONE: 2, PROP: 4, PLAYER: 8, WORM: 16, RAG: 32, BIT: 64, SENSOR: 128, HEAVY: 256, LIMP: 512 };
const mk = (is, hits) => (is << 16) | hits;
const SOLID = B.GROUND | B.STONE | B.PROP | B.LIMP;
export const GROUPS = {
  GROUND: mk(B.GROUND, 0xffff ^ B.WORM), STONE: mk(B.STONE, 0xffff ^ B.WORM),
  PROP: mk(B.PROP, SOLID | B.PLAYER | B.WORM | B.RAG | B.BIT), PLAYER: mk(B.PLAYER, SOLID),
  WORM: mk(B.WORM, B.PROP | B.RAG | B.BIT), RAG: mk(B.RAG, SOLID | B.WORM), BIT: mk(B.BIT, SOLID | B.WORM),
  LIMP: mk(B.LIMP, B.GROUND | B.STONE | B.PROP | B.PLAYER | B.RAG | B.BIT),      // a dead one: solid to everything but the rest of itself
  HEAVY: mk(B.PROP | B.HEAVY, SOLID | B.PLAYER | B.WORM | B.RAG | B.BIT), JAWS: mk(B.WORM, B.HEAVY),      // what is too big to swallow meets the jaws as well as the body
  FLOAT: mk(B.PROP, SOLID | B.WORM | B.RAG | B.BIT),       // hung from the skyhook: it cannot be walked on or shoved
  CARRIED: mk(B.PROP, B.GROUND | B.STONE), GHOST: mk(B.PROP, 0),
  // for rays: what they can hit
  R_SOLID: mk(0xffff, SOLID), R_FIXED: mk(0xffff, B.GROUND | B.STONE), R_SHOT: mk(0xffff, SOLID | B.WORM | B.RAG), R_CAM: mk(0xffff, B.GROUND | B.STONE),
};

/** solver groups for what his body must not shove: he still cannot walk through it */
export const NOBODY = mk(0xffff, 0xffff ^ B.PLAYER);

let ready = null;
export const initPhysics = () => (ready ||= RAPIER.init());

/** What is left of a body once the thing is gone. Touching a body Rapier has already taken
 *  away stops the whole physics world for good, so afterwards everybody is handed this. */
const nothing = (p) => { const known = { translation: () => ({ ...p }), rotation: () => ({ x: 0, y: 0, z: 0, w: 1 }), linvel: () => ({ x: 0, y: 0, z: 0 }), angvel: () => ({ x: 0, y: 0, z: 0 }), mass: () => 0.1, isSleeping: () => true }; return new Proxy({}, { get: (_, k) => known[k] || (() => 0) }); };

const CALM = 14;
export function createPhysics() {
  const world = new RAPIER.World({ x: 0, y: -GRAVITY, z: 0 });
  world.timestep = 1 / 60;
  let stale = true;                      // solid things were added since the last step: rays cannot see them yet
  const owner = new Map(), things = new Set(), ray = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 });
  let onImpact = () => {};

  const api = {
    world, owner, things, RAPIER,
    set onImpact(f) { onImpact = f; },

    /** a collider that never moves. who = { kind, surface, ... } */
    fixed(desc, who, group = GROUPS.STONE) {
      desc.setCollisionGroups(group).setFriction(0.9);
      const c = world.createCollider(desc); owner.set(c.handle, who); stale = true; return c;
    },
    /** make rays see everything that has been put down so far */
    sync() { if (!stale) return; stale = false; world.timestep = 1e-5; world.step(); world.timestep = 1 / 60; },
    drop(c) { if (!c || c.dropped) return; c.dropped = true; owner.delete(c.handle); world.removeCollider(c, false); },

    /** a thing: shapes = [ColliderDesc...], obj = what is drawn (moved for you) */
    thing({ shapes, obj, x = 0, y = 0, z = 0, q = null, density = 200, mass = 0, friction = 0.75, bounce = 0.12, linDamp = 0.05, angDamp = 0.25, group = GROUPS.PROP, kind = 'prop', surface = 'wood', noise = 1, asleep = false, ccd = false, fixed = false, data = {} }) {
      const bd = (fixed ? RAPIER.RigidBodyDesc.fixed() : RAPIER.RigidBodyDesc.dynamic()).setTranslation(x, y, z).setLinearDamping(linDamp).setAngularDamping(angDamp).setCcdEnabled(ccd);
      if (q) bd.setRotation(q);
      let body = world.createRigidBody(bd);
      const T = {
        body, obj, kind, surface, noise, colliders: [], gone: false, held: false, hush: 0, bed: false,
        p: { x, y, z }, q: q ? { x: q.x, y: q.y, z: q.z, w: q.w } : { x: 0, y: 0, z: 0, w: 1 }, p0: { x, y, z }, q0: null, v: { x: 0, y: 0, z: 0 }, speed: 0, awake: true, ...data,
        wake() { body.wakeUp(); },
        /** set what it bumps into */
        group(g) { if (g === GROUPS.PROP && this.mass > 400) g = GROUPS.HEAVY; for (const c of this.colliders) c.setCollisionGroups(g); },
        release() { if (body.isFixed()) { body.setBodyType(RAPIER.RigidBodyType.Dynamic, true); this.awake = true; } },
        put(px, py, pz, pq) { if (this.calm) api.rouse(this); body.setTranslation({ x: px, y: py, z: pz }, true); if (pq) body.setRotation(pq, true); body.setLinvel({ x: 0, y: 0, z: 0 }, true); body.setAngvel({ x: 0, y: 0, z: 0 }, true); this.read(); this.p0 = { ...this.p }; this.q0 = { ...this.q }; this.v = { x: 0, y: 0, z: 0 }; this.show(1); },
        read() { const p = body.translation(), r = body.rotation(); this.p.x = p.x; this.p.y = p.y; this.p.z = p.z; this.q.x = r.x; this.q.y = r.y; this.q.z = r.z; this.q.w = r.w; },
        show(a) {
          const o = this.obj; if (!o) return;
          const p = this.p, u = this.p0, q = this.q, w = this.q0;
          o.position.set(u.x + (p.x - u.x) * a, u.y + (p.y - u.y) * a, u.z + (p.z - u.z) * a);
          const s = q.x * w.x + q.y * w.y + q.z * w.z + q.w * w.w < 0 ? -1 : 1, b = 1 - a;
          o.quaternion.set(w.x * b * s + q.x * a, w.y * b * s + q.y * a, w.z * b * s + q.z * a, w.w * b * s + q.w * a).normalize();
          if (o.commit) o.commit();
        },
        push(ix, iy, iz, at) { if (this.calm) api.rouse(this); body.wakeUp(); if (at) body.applyImpulseAtPoint({ x: ix, y: iy, z: iz }, at, true); else body.applyImpulse({ x: ix, y: iy, z: iz }, true); },
        remove() { if (this.gone) return; this.gone = true; for (const c of this.colliders) owner.delete(c.handle); this.colliders.length = 0; world.removeRigidBody(body); body = this.body = nothing(this.p); things.delete(this); if (this.obj && this.obj.parent) this.obj.parent.remove(this.obj); if (this.onGone) this.onGone(); },
      };
      T.q0 = { ...T.q };
      for (const s of shapes) {
        s.setCollisionGroups(group).setFriction(friction).setRestitution(bounce);
        if (mass) s.setMass(mass / shapes.length); else s.setDensity(density);
        const c = world.createCollider(s, body); T.colliders.push(c); owner.set(c.handle, { kind, surface, thing: T });
      }
      T.mass = Math.max(0.1, body.mass()); if (group === GROUPS.PROP) T.group(group);
      if (asleep) body.sleep();
      things.add(T); T.show(1); stale = true;
      return T;
    },

    /** the first solid thing along a ray, or null. fill = { t, x, y, z, nx, ny, nz, who, collider } */
    cast(ox, oy, oz, dx, dy, dz, max, groups = GROUPS.R_SOLID, skip = null) {
      const L = Math.hypot(dx, dy, dz) || 1;
      ray.origin.x = ox; ray.origin.y = oy; ray.origin.z = oz; ray.dir.x = dx / L; ray.dir.y = dy / L; ray.dir.z = dz / L;
      const h = world.castRayAndGetNormal(ray, max, true, undefined, groups, undefined, undefined, skip ? (c) => { const w = owner.get(c.handle); return !(w && w.thing && (w.thing === skip || (skip.has && skip.has(w.thing)))); } : undefined);
      if (!h) return null;
      const t = h.timeOfImpact ?? h.toi;
      return { t, x: ox + ray.dir.x * t, y: oy + ray.dir.y * t, z: oz + ray.dir.z * t, nx: h.normal.x, ny: h.normal.y, nz: h.normal.z, collider: h.collider, who: owner.get(h.collider.handle) || {} };
    },

    /** everything with a body within r of a point: f(thing, distance, dx, dy, dz) */
    near(x, y, z, r, f) { for (const T of [...things]) { if (T.gone) continue; const dx = T.p.x - x, dy = T.p.y - y, dz = T.p.z - z, d = Math.hypot(dx, dy, dz); if (d < r) f(T, d, dx, dy, dz); } },

    joint(data, a, b) { return world.createImpulseJoint(data, a, b, true); },
    unjoint(j) { if (j) try { world.removeImpulseJoint(j, true); } catch { /* its body went first */ } },

    step(dt) {
      for (const T of things) if (T.awake) { T.p0.x = T.p.x; T.p0.y = T.p.y; T.p0.z = T.p.z; T.q0.x = T.q.x; T.q0.y = T.q.y; T.q0.z = T.q.z; T.q0.w = T.q.w; }
      world.step(); stale = false;
      for (const T of [...things]) {
        if (T.gone) continue;
        const asleep = T.body.isSleeping() || T.body.isFixed();
        if (asleep && !T.awake) continue;
        T.awake = !asleep; T.read();
        if (T.body.isKinematic()) continue;
        const v = T.body.linvel(), dv = Math.hypot(v.x - T.v.x, v.y - T.v.y + GRAVITY * dt, v.z - T.v.z);
        T.v.x = v.x; T.v.y = v.y; T.v.z = v.z; T.speed = Math.hypot(v.x, v.y, v.z); T.hush -= dt;
        if (T.mass > 400 && v.y > 7) { T.body.setLinvel({ x: v.x, y: 7, z: v.z }, true); T.v.y = 7; }      // tons do not fly, however fast the thing under them came up
        if (dv > 1.7 && T.hush <= 0 && !T.held) { T.hush = 0.11; onImpact(T, dv, clamp(dv / 11, 0, 1)); }
        // things lying on rough ground shiver for ever if they are let. One that has gone nowhere for a while is steadied,
        // and once everything it touches is as steady, the whole pile is put to sleep together. (Never one of a pile by
        // itself: it stops holding the rest up, and they fall through it.)
        if (T.calm && (T.speed > 0.45 || T.float || T.held || T.wet > 0.02)) this.rouse(T);
        if (T.speed < 0.4 && !T.float && !T.held && !T.tied && !(T.wet > 0.02)) {
          if (!T.still) { T.still = 1e-6; T.r0 = { x: T.p.x, y: T.p.y, z: T.p.z, qx: T.q.x, qy: T.q.y, qz: T.q.z, qw: T.q.w }; } T.still += dt;
          if (T.still > 0.6) { const r = T.r0; if (Math.hypot(T.p.x - r.x, T.p.y - r.y, T.p.z - r.z) < 0.025 && Math.abs(r.qx * T.q.x + r.qy * T.q.y + r.qz * T.q.z + r.qw * T.q.w) > 0.9998) { if (T.calm) this.settle(T); else { T.calm = [T.body.linearDamping(), T.body.angularDamping()]; T.body.setLinearDamping(CALM); T.body.setAngularDamping(CALM); } } T.still = 0; }
        } else T.still = 0;
        if (T.p.y < -60) T.remove();
      }
    },
    /** put a thing and all it leans on to sleep, if all of it is still */
    settle(T) {
      const pile = new Set([T]); for (const t of pile) { if (pile.size > 40) return; let ok = true; for (const c of t.colliders) world.contactPairsWith(c, (o) => { const w = owner.get(o.handle), k = w && w.thing; if (k) { if (k.body.isFixed() || k.body.isKinematic()) { if (k.body.isKinematic()) ok = false; } else if (k.calm || k.body.isSleeping()) pile.add(k); else ok = false; } else if (!o.parent() ? false : !o.parent().isFixed()) ok = false; }); if (!ok) return; }
      for (const t of pile) { if (t.body.isSleeping()) continue; t.body.setLinvel({ x: 0, y: 0, z: 0 }, false); t.body.setAngvel({ x: 0, y: 0, z: 0 }, false); t.v.x = t.v.y = t.v.z = 0; t.speed = 0; t.body.sleep(); }
    },
    /** give a steadied thing its own weight back, before anything takes hold of it */
    rouse(T) { if (!T.calm) return; if (!T.gone) { T.body.setLinearDamping(T.calm[0]); T.body.setAngularDamping(T.calm[1]); } T.calm = null; T.still = 0; },
    /** a = how far between the last two steps this picture is */
    show(a) { for (const T of things) if (T.awake || T.lag) { T.show(a); T.lag = T.awake; } },
    dispose() { world.free(); things.clear(); owner.clear(); },
  };
  return api;
}
