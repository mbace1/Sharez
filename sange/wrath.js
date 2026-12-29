// ---------- what you left hanging ----------
// Every mask you walked past at a fork saw which way you went. The last swordsman has picked up as
// many of them as he can carry: they hang in the air behind him, he puts on one after another, and
// for as long as he wears it he does with it what you would have done. A share of his life belongs
// to each. When it is gone, that one comes off his face for good.
import * as THREE from './vendor/three.module.min.js';
import { ground, scene } from './place.js?v=18';
import { maskOf } from './run.js?v=18';
import { faceMesh, halo } from './offers.js?v=18';

const V3 = THREE.Vector3, rand = (a, b) => a + Math.random() * (b - a), at = new V3(), to = new V3();
export class Wrath {
  constructor(api) { this.api = api; this.e = null; this.ids = []; this.faces = []; this.shed = []; this.i = -1; }
  clear() { for (const f of [...this.faces, ...this.shed]) { scene.remove(f.m); f.h && f.h.material.dispose(); } this.faces = []; this.shed = []; this.e = null; this.ids = []; this.i = -1; this.now = ''; this.drink = 0; }
  wear(e, ids) {
    this.clear(); this.e = e; this.ids = ids; this.t = 1.6; this.i = -1; this.now = '';
    this.faces = ids.map(id => { const m = faceMesh(id), h = halo(maskOf(id).hex, 1.7, .40); m.add(h); h.position.z = -.12; scene.add(m); m.position.set(e.pos.x, 5, e.pos.z); return { id, m, h, k: 0 }; });
  }
  // how much life he has when number i comes off
  floor(i) { return this.e.maxHp * (1 - (i + 1) / (this.ids.length + 1)); }
  get left() { return this.e ? this.ids.length - Math.max(0, this.i) : 0; }
  don() { const f = this.faces[++this.i], e = this.e; if (!f) { this.now = ''; e.mask = ''; return; } this.now = e.mask = f.id; f.on = true; this.t = 2.2; this.api.worn(e, f.id, this.i); }
  crack() {
    const f = this.faces[this.i], e = this.e, s = Math.sin(e.yaw), c = Math.cos(e.yaw); this.now = e.mask = ''; e.hid = 0; this.drink = 0; f.on = false; f.v = new V3(s * 2.2 + rand(-.8, .8), 3.6, c * 2.2 + rand(-.8, .8)); f.w = new V3(rand(-7, 7), rand(-4, 4), rand(-6, 6)); this.shed.push(f); f.h.visible = false;
    e.atk = null; e.plan.length = 0; e.tok = false; e.stagger = Math.max(e.stagger, 1.7); e.poise = e.K.poise; e.unmasked = true; this.t = 2.4; this.off = true; this.api.broken(e, f.id, f.m.position);
  }
  // what each of them does on his behalf. All of it is on the ground before it can hurt
  act(e, p) {
    const A = this.api, id = this.now, dx = p.pos.x - e.pos.x, dz = p.pos.z - e.pos.z, d = Math.hypot(dx, dz) || 1, fx = dx / d, fz = dz / d, face = Math.atan2(dx, dz); A.voice(id, .7); A.puff(id, e.pos.x, 1.5, e.pos.z, 24, 1.8, .5);
    if (id === 'fox') { A.cast(e, 1.2, 'Calls'); for (let i = 0; i < 4; i++) A.omen(id, e.pos.x + fx * (1.9 + i * 2.1), e.pos.z + fz * (1.9 + i * 2.1), { t: -.17 * i }); }
    else if (id === 'tiger') { A.cast(e, 1.35, 'Calls'); for (let i = 0; i < 3; i++) A.after(i * .55, () => { const q = A.foe(e); if (this.now === id && q) A.omen(id, q.pos.x, q.pos.z, { T: .95 }); }); }
    else if (id === 'crane') { A.cast(e, 1.95, 'Frost'); A.omen(id, e.pos.x, e.pos.z, { r: 4.5, T: 1.4 }); A.after(2, () => { if (this.now === id) e.cd = 0; }); }
    else if (id === 'hare') { A.cast(e, 1.15, 'Calls'); for (const k of [-.42, 0, .42]) A.omen(id, e.pos.x, e.pos.z, { yaw: face + k, r: 9, T: .85 }); }
    else if (id === 'crow') { const s = Math.random() < .5 ? -1 : 1, an = p.yaw + Math.PI + s * .7; let x = p.pos.x + Math.sin(an) * 1.35, z = p.pos.z + Math.cos(an) * 1.35; const l = Math.hypot(x, z); if (l > 12.4) { x *= 12.4 / l; z *= 12.4 / l; } e.hid = 1.1; e.atk = null; A.omen(id, x, z, { r: 1.75, T: 1.1, then: () => { if (e.dead) return; e.pos.set(x, 0, z); e.move(0, 0); e.hid = 0; const q = A.foe(e); if (q) e.yaw = Math.atan2(q.pos.x - x, q.pos.z - z); e.cd = .9; } }); }
    else if (id === 'deer') { A.cast(e, 2.75, 'Drinks'); this.drink = 2.4; this.sip = 0; this.hp = e.hp; A.thirst(e); }
    this.t = rand(4.6, 6.4);
  }
  update(dt, time) {
    const e = this.e, A = this.api; for (const f of this.shed) { if (f.v.lengthSq() === 0) continue; f.v.y -= 9.8 * dt; f.m.position.addScaledVector(f.v, dt); f.m.rotation.x += f.w.x * dt; f.m.rotation.y += f.w.y * dt; f.m.rotation.z += f.w.z * dt; const y = ground(f.m.position.x, f.m.position.z) + .07; if (f.m.position.y < y) { f.m.position.y = y; if (f.v.y < -1.6) { A.knock(-f.v.y / 6); f.v.set(f.v.x * .4, -f.v.y * .28, f.v.z * .4); f.w.multiplyScalar(.4); } else { f.v.set(0, 0, 0); f.m.rotation.set(-Math.PI / 2 + .12, 0, f.m.rotation.y); } } }
    if (!e) return; if (e.dead) { for (const f of this.faces) if (!this.shed.includes(f)) { f.v = new V3(rand(-1, 1), 1, rand(-1, 1)); f.w = new V3(rand(-4, 4), 0, rand(-4, 4)); f.h.visible = false; this.shed.push(f); } this.e = null; e.mask = ''; return; }
    // where they are: tied to the front of his hat, where everybody can see it, or waiting over his shoulders
    const s = Math.sin(e.yaw), c = Math.cos(e.yaw), wait = this.faces.filter(f => !f.on && !this.shed.includes(f)), m = wait.length;
    for (const f of this.faces) { if (this.shed.includes(f)) continue; let size;
      if (f.on) { e.pup.bone('head').getWorldPosition(to); to.x += s * .30 * e.S; to.z += c * .30 * e.S; to.y += .235 * e.S; size = .50; f.m.visible = e.fade < .5; }
      else { const j = wait.indexOf(f) - (m - 1) / 2; to.set(e.pos.x - s * .85 + c * j * .95, ground(e.pos.x, e.pos.z) + 2.75 - Math.abs(j) * .20 + .07 * Math.sin(time * 1.4 + j * 2), e.pos.z - c * .85 - s * j * .95); size = .62; }
      f.k += (size - f.k) * (1 - Math.exp(-7 * dt)); f.m.position.lerp(to, 1 - Math.exp(-(f.on ? 30 : 5) * dt)); f.m.scale.setScalar(Math.max(.01, f.k)); f.m.rotation.set(f.on ? -.62 : 0, e.yaw + (f.on ? 0 : .12 * Math.sin(time + f.k * 9)), 0, 'YXZ'); f.h.material.opacity = (f.on ? .55 : .34) + .10 * Math.sin(time * 5); }
    if (this.now && e.hp <= this.floor(this.i)) return this.crack();
    if (this.drink > 0) { this.drink -= dt; if (e.hp < this.hp - .5) { this.drink = 0; e.showT = 0; e.stagger = Math.max(e.stagger, 1.2); A.spilt(e); } else { e.hp = Math.min(e.maxHp * (1 - this.i / (this.ids.length + 1)), e.hp + e.maxHp * .038 * dt); if ((this.sip -= dt) <= 0) { this.sip = .06; const a = rand(0, 6.283), r = rand(.6, 3); A.puff('deer', e.pos.x + Math.sin(a) * r, rand(.1, 1.8), e.pos.z + Math.cos(a) * r, 1, .5, 1.1); } } this.hp = e.hp; }
    if ((this.t -= dt) > 0 || e.state !== 'fight') return;
    if (!this.now) { if (this.i < this.ids.length) this.don(); return; }
    const p = A.foe(e); if (!p || e.atk || e.stagger > 0 || e.evT > 0 || e.showT > 0 || e.hid > 0) return; this.act(e, p);
  }
}
